import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiClient } from '../auth/api';
import { PersistentApp } from './PersistentApp';

type Pending = components['schemas']['PendingTranscriptDto'];
type DocumentItem = components['schemas']['DocumentItem'];
const endpoint = '/api/v1/pending-transcripts';
const meta = { date: null, topic: 'Quelle', title: 'Quelltitel', tags: 'Projekt' };
const row: Pending = {
  id: 'pending-1',
  fileName: 'A.pdf',
  sourceName: 'Quelle.md',
  meta,
  status: 'pending',
  importedAt: '2026-11-30T12:00:00Z',
  candidateDocumentIds: ['first', 'second'],
  etag: '"7"',
};
function item(id: string): DocumentItem {
  return {
    document: {
      id,
      title: id,
      fileName: 'A.pdf',
      kind: 'note',
      documentDate: null,
      topicId: 'inbox',
      tagIds: [],
      pageCount: 2,
      availability: 'missing',
      deletedAt: null,
    },
    etag: '"2"',
  };
}
function reply(data: unknown, status = 200, etag?: string) {
  return new Response(JSON.stringify(data), { status, headers: etag ? { ETag: etag } : {} });
}
function textFile(name: string, text: string) {
  const bytes = new TextEncoder().encode(text);
  const file = new File([text], name);
  Object.defineProperty(file, 'arrayBuffer', { value: async () => bytes.buffer });
  return file;
}
afterEach(() => vi.unstubAllGlobals());

function setup({
  present = true,
  unknownCreate = false,
  assignConflict = false,
  candidates = row.candidateDocumentIds,
}: {
  present?: boolean;
  unknownCreate?: boolean;
  assignConflict?: boolean;
  candidates?: string[];
} = {}) {
  let pending = [{ ...row, candidateDocumentIds: candidates }];
  const writes: { path: string; method: string; headers: Headers; body: unknown }[] = [];
  const api = new ApiClient();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      if (path === '/api/v1/topics')
        return reply([
          {
            topic: { id: 'inbox', name: 'Nicht zugeordnet', parentId: null, isSystem: true },
            etag: '"1"',
          },
        ]);
      if (path === '/api/v1/documents')
        return reply({ items: [item('first'), item('second')], nextCursor: null });
      if (path === '/api/v1/tags') return reply({ items: [], nextCursor: null });
      if (path === '/api/v1/upload-requests/recovery') return reply({ requestId: null });
      if (path === '/api/v1/antiforgery') return reply({ requestToken: 'csrf' });
      if (method === 'GET' && path.startsWith(endpoint))
        return reply({ items: pending, nextCursor: null });
      if (path.endsWith('/transcript'))
        return reply({ present, edited: false, pages: [] }, 200, '"19"');
      const body = init?.body ? (JSON.parse(String(init.body)) as unknown) : undefined;
      writes.push({ path, method, headers: new Headers(init?.headers), body });
      if (path === endpoint && method === 'POST') {
        if (unknownCreate) throw new TypeError('connection lost');
        return reply(row, 201, '"7"');
      }
      if (path.endsWith('/assign')) {
        if (assignConflict) return reply({ code: 'version_mismatch' }, 412);
        pending = [];
        return reply({
          pending: { ...row, status: 'matched' },
          document: item('second'),
          transcriptEtag: '"20"',
          sourceMeta: meta,
          sourceName: 'Quelle.md',
          warnings: ['topic_not_applied'],
        });
      }
      if (method === 'DELETE') {
        pending = [];
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request ${path}`);
    }),
  );
  render(
    <PersistentApp
      api={api}
      userId="user"
      workspaceId="workspace-pending"
      revalidation={0}
      onSessionChanged={vi.fn()}
      actions={null}
    />,
  );
  return { writes, api };
}
async function open() {
  const trigger = await screen.findByRole('button', { name: 'Transkripte importieren' });
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = within(screen.getByRole('dialog'));
  await dialog.findByRole('option', { name: /A.pdf/ });
  return { dialog, trigger };
}
function choose(dialog: ReturnType<typeof within>) {
  fireEvent.change(dialog.getByLabelText('Import auswählen'), { target: { value: row.id } });
}

it('verlangt eine PDF-Entscheidung und die ausdrückliche Ersetzbestätigung mit beiden ETags', async () => {
  const { writes } = setup();
  const { dialog } = await open();
  choose(dialog);
  expect(dialog.getByText(/Mehrere gleichnamige PDFs/)).toBeInTheDocument();
  expect(dialog.getByRole('button', { name: 'Zuordnung prüfen' })).toBeDisabled();
  fireEvent.change(dialog.getByLabelText('Passendes PDF'), { target: { value: 'second' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Zuordnung prüfen' }));
  const replace = await dialog.findByRole('button', { name: 'Vorhandenes Transkript ersetzen' });
  expect(writes).toHaveLength(0);
  fireEvent.click(replace);
  await dialog.findByText(/Transkript zugeordnet/);
  expect(writes).toHaveLength(1);
  expect(writes[0].path).toBe(`${endpoint}/${row.id}/assign`);
  expect(writes[0].body).toEqual({ documentId: 'second', conflictAction: 'replace' });
  expect(writes[0].headers.get('If-Match')).toBe('"7"');
  expect(writes[0].headers.get('X-Transcript-If-Match')).toBe('"19"');
  expect(dialog.getByText(/Quellthema nicht übernommen/)).toBeInTheDocument();
});

it('lässt einen Import ohne PDF stehen und verwirft ihn nur nach Bestätigung', async () => {
  const { writes } = setup({ candidates: [] });
  const { dialog, trigger } = await open();
  choose(dialog);
  expect(dialog.getByText(/Kein passendes PDF/)).toBeInTheDocument();
  expect(writes).toHaveLength(0);
  fireEvent.click(dialog.getByRole('button', { name: 'Import verwerfen …' }));
  expect(writes).toHaveLength(0);
  fireEvent.click(dialog.getByRole('button', { name: 'Verwerfen bestätigen' }));
  await dialog.findByText('Transkriptimport verworfen.');
  expect(writes).toHaveLength(1);
  expect(writes[0].method).toBe('DELETE');
  expect(writes[0].headers.get('If-Match')).toBe('"7"');
  fireEvent.click(dialog.getByRole('button', { name: 'Schließen' }));
  expect(trigger).toHaveFocus();
});

it('importiert KU-Blöcke nacheinander und meldet ungültige Dateien ohne POST', async () => {
  const { writes } = setup();
  const { dialog } = await open();
  fireEvent.change(dialog.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: {
      files: [
        textFile('fehler.txt', 'kein Block'),
        textFile(
          'Quelle.markdown',
          '# A.pdf\nTitel: Alpha\n## Seite 1\nText\n# B.pdf\n## Seite 1\nZwei',
        ),
      ],
    },
  });
  fireEvent.click(dialog.getByRole('button', { name: 'Importieren' }));
  await dialog.findByText(/2 Transkriptimporte bestätigt/);
  expect(writes).toHaveLength(2);
  expect(writes[0].body).toEqual({
    fileName: 'A.pdf',
    sourceName: 'Quelle.markdown',
    meta: { date: null, topic: null, title: 'Alpha', tags: null },
    pages: [{ page: 1, text: 'Text' }],
  });
  expect(dialog.getByText(/fehler.txt: Keine Transkriptblöcke/)).toBeInTheDocument();
});

it('stoppt bei verlorener POST-Antwort ohne automatischen Wiederholungsversuch', async () => {
  const { writes } = setup({ unknownCreate: true });
  const { dialog } = await open();
  fireEvent.change(dialog.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: {
      files: [textFile('Quelle.md', '# A.pdf\n## Seite 1\nText\n# B.pdf\n## Seite 1\nZwei')],
    },
  });
  fireEvent.click(dialog.getByRole('button', { name: 'Importieren' }));
  await dialog.findByText(/Import nicht bestätigt/);
  expect(writes).toHaveLength(1);
  expect(dialog.getByRole('button', { name: 'Importieren' })).toBeDisabled();
});

it('sendet für ein leeres Zieltranskript keine Ersetzfreigabe', async () => {
  const { writes } = setup({ present: false });
  const { dialog } = await open();
  choose(dialog);
  fireEvent.change(dialog.getByLabelText('Passendes PDF'), { target: { value: 'second' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Zuordnung prüfen' }));
  fireEvent.click(await dialog.findByRole('button', { name: 'Zuordnung bestätigen' }));
  await dialog.findByText(/Transkript zugeordnet/);
  expect(writes[0].body).toEqual({ documentId: 'second', conflictAction: 'cancel' });
});

it('behält den wartenden Import bei einem Versionskonflikt und wiederholt den POST nicht', async () => {
  const { writes } = setup({ assignConflict: true });
  const { dialog } = await open();
  choose(dialog);
  fireEvent.change(dialog.getByLabelText('Passendes PDF'), { target: { value: 'second' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Zuordnung prüfen' }));
  fireEvent.click(await dialog.findByRole('button', { name: 'Vorhandenes Transkript ersetzen' }));
  await dialog.findByText(/Zuordnung nicht bestätigt/);
  await waitFor(() => expect(dialog.getByRole('option', { name: /A.pdf/ })).toBeInTheDocument());
  expect(
    dialog.queryByRole('button', { name: 'Vorhandenes Transkript ersetzen' }),
  ).not.toBeInTheDocument();
  expect(writes).toHaveLength(1);
});

it('übernimmt per Datei-Drop ausgewählte Transkriptdateien in den Importdialog, ohne sofort zu schreiben', async () => {
  const { writes } = setup();
  await screen.findByRole('button', { name: 'Transkripte importieren' });
  // The global file-drop listeners are installed by a passive effect after rendering.
  await waitFor(() => {
    expect(fireEvent.dragOver(window, { dataTransfer: { types: ['Files'] } })).toBe(false);
  });
  expect(
    fireEvent.drop(window, {
      dataTransfer: {
        types: ['Files'],
        files: [textFile('Drop.txt', '# A.pdf\n## Seite 1\nText')],
      },
    }),
  ).toBe(false);
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByText('Drop.txt')).toBeInTheDocument();
  expect(writes).toHaveLength(0);
  fireEvent.click(dialog.getByRole('button', { name: 'Importieren' }));
  await dialog.findByText(/1 Transkriptimporte bestätigt/);
  expect(writes).toHaveLength(1);
});
