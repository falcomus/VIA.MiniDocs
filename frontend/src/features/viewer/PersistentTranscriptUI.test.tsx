import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClient } from '../auth/api';
import type { DocumentSummary } from '../documents/document.types';
import { DocumentViewer } from './DocumentViewer';
import { demoDocumentSource } from './viewerModel';

function reply(data: unknown, etag?: string) {
  return new Response(JSON.stringify(data), { headers: etag ? { ETag: etag } : {} });
}
afterEach(() => vi.unstubAllGlobals());

it('zeigt den geladenen Servertext und verhindert Schließen und Dokumentwechsel bis zur bestätigten Speicherung', async () => {
  const api = new ApiClient();
  const close = vi.fn();
  const changed = vi.fn();
  const document: DocumentSummary = {
    id: 'first',
    title: 'Erstes Dokument',
    topicId: 'inbox',
    date: null,
    pages: 2,
    kind: 'Notiz',
    metadataOnly: true,
  };
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/v1/antiforgery') return reply({ requestToken: 'csrf' });
    if (init?.method === 'PUT') {
      expect(new Headers(init.headers).get('If-Match')).toBe('"1"');
      return reply(
        { present: true, edited: true, pages: [{ page: 1, text: 'Bearbeitet' }] },
        '"2"',
      );
    }
    if (path.endsWith('/transcript'))
      return reply(
        { present: true, edited: false, pages: [{ page: 1, text: 'Servertext' }] },
        '"1"',
      );
    throw new Error('Unexpected request');
  });
  vi.stubGlobal('fetch', fetcher);
  render(
    <DocumentViewer
      session={{ id: document.id, ids: ['first', 'second'], hits: {} }}
      documents={[document, { ...document, id: 'second', title: 'Zweites Dokument' }]}
      topics={[]}
      tags={[]}
      getSource={demoDocumentSource}
      onClose={close}
      onEditTranscript={vi.fn()}
      onMoveTopic={vi.fn()}
      transcriptSource={{
        api,
        session: api.sessionSignal,
        onSessionChanged: vi.fn(),
      }}
      onTranscriptChanged={changed}
    />,
  );
  const dialog = within(screen.getByRole('dialog'));
  const editor = dialog.getByRole('textbox', { name: 'Transkript Seite 1' });
  await waitFor(() => expect(editor).toHaveValue('Servertext'));
  fireEvent.change(editor, { target: { value: 'Bearbeitet' } });
  expect(editor).toHaveValue('Bearbeitet');
  expect(dialog.getByRole('button', { name: 'Schließen' })).toBeDisabled();
  expect(dialog.getByRole('button', { name: 'Nächstes Dokument' })).toBeDisabled();
  fireEvent.keyDown(editor, { key: 'Escape' });
  expect(close).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByRole('button', { name: 'Speichern' }));
  await waitFor(() => expect(dialog.getByText('Transkript gespeichert.')).toBeInTheDocument());
  expect(changed).toHaveBeenCalledOnce();
  expect(dialog.getByRole('button', { name: 'Nächstes Dokument' })).toBeEnabled();
  fireEvent.click(dialog.getByRole('button', { name: 'Schließen' }));
  expect(close).toHaveBeenCalledOnce();
});
