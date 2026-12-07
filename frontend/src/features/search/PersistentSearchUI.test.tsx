import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiClient } from '../auth/api';
import { PersistentApp } from '../documents/PersistentApp';

function item(id: string, title: string, etag: string): components['schemas']['DocumentItem'] {
  return {
    document: {
      id,
      title,
      fileName: `${id}.pdf`,
      kind: 'note',
      documentDate: null,
      topicId: 'inbox',
      tagIds: [],
      pageCount: 3,
      availability: 'missing',
      deletedAt: null,
      transcriptStatus: 'missing',
    },
    etag,
  };
}
function reply(data: unknown) {
  return new Response(JSON.stringify(data));
}
function ids() {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-document-id]')).map(
    (row) => row.dataset.documentId,
  );
}
afterEach(() => vi.unstubAllGlobals());

it('zeigt ausschließlich serverseitige Treffer in Serverreihenfolge und verwendet deren ETags', async () => {
  const first = item('first', 'Alpha', '"7"');
  const second = item('second', 'Zulu', '"8"');
  const third = item('third', 'Weitere Seite', '"9"');
  const searchRequests: URLSearchParams[] = [];
  const writes: unknown[] = [];
  const result = (row: components['schemas']['DocumentItem'], page: number) => ({
    ...row,
    score: 1,
    terms: ['wort'],
    hit: { page, term: 'wort' },
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/v1/topics')
        return reply([
          {
            topic: { id: 'inbox', name: 'Nicht zugeordnet', parentId: null, isSystem: true },
            etag: '"1"',
          },
        ]);
      if (path === '/api/v1/tags')
        return reply({
          items: [
            {
              tag: { id: 'tag-1', name: 'Projekt', description: '', color: '#225b79' },
              etag: '"1"',
            },
          ],
          nextCursor: null,
        });
      if (path === '/api/v1/documents')
        return reply({
          items: [item('first', 'Alter Stand', '"1"'), item('local-only', 'wort', '"1"')],
          nextCursor: null,
        });
      if (path === '/api/v1/upload-requests/recovery') return reply({ requestId: null });
      if (path === '/api/v1/antiforgery') return reply({ requestToken: 'csrf' });
      if (path === '/api/v1/documents/batch-tags') {
        writes.push(JSON.parse(String(init?.body)));
        return reply({});
      }
      if (path.startsWith('/api/v1/search?')) {
        const query = new URL(path, 'https://localhost').searchParams;
        searchRequests.push(query);
        return query.has('cursor')
          ? reply({ items: [result(third, 3)], nextCursor: null })
          : reply({ items: [result(second, 2), result(first, 1)], nextCursor: 'next+page' });
      }
      throw new Error(`Unexpected request ${path}`);
    }),
  );
  render(
    <PersistentApp
      api={new ApiClient()}
      userId="user"
      workspaceId="workspace-search"
      revalidation={0}
      onSessionChanged={vi.fn()}
      actions={null}
    />,
  );
  const input = await screen.findByRole('searchbox', { name: 'Dokumente suchen' });
  fireEvent.change(input, { target: { value: 'wort' } });
  await waitFor(() => expect(ids()).toEqual(['second', 'first']));
  expect(screen.getByText('Treffer S. 2')).toBeInTheDocument();
  expect(searchRequests[0].get('sort')).toBe('relevance');
  expect(searchRequests[0].get('limit')).toBe('50');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Zulu auswählen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Nächste Trefferseite' }));
  await waitFor(() => expect(ids()).toEqual(['third']));
  expect(searchRequests.at(-1)?.get('cursor')).toBe('next+page');
  expect(screen.queryByText('1 Dokument ausgewählt')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Vorherige Trefferseite' }));
  await waitFor(() => expect(ids()).toEqual(['second', 'first']));
  expect(screen.getByRole('checkbox', { name: 'Zulu auswählen' })).not.toBeChecked();
  fireEvent.change(screen.getByRole('combobox', { name: 'Sortierung' }), {
    target: { value: 'title' },
  });
  await waitFor(() => expect(searchRequests.at(-1)?.get('sort')).toBe('title'));
  await waitFor(() => expect(ids()).toEqual(['second', 'first']));
  const row = document.querySelector<HTMLElement>('[data-document-id="first"]')!;
  fireEvent.click(within(row).getByRole('button', { name: 'Tags zuweisen' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('checkbox', { name: 'Projekt' }));
  await waitFor(() =>
    expect(writes).toEqual([{ items: [{ id: 'first', etag: '"7"' }], tagId: 'tag-1', on: true }]),
  );
});
