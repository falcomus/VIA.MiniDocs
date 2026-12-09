import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { DocumentWorkspace } from './useDocumentWorkspace';
import { useDocumentDrag } from './useDocumentDrag';
import { ApiClient } from '../auth/api';
import { PersistentApp } from './PersistentApp';

afterEach(() => vi.unstubAllGlobals());

function transfer(files: File[] = []) {
  const values = new Map<string, string>();
  return {
    files,
    setData: (type: string, value: string) => values.set(type, value),
    getData: (type: string) => values.get(type) ?? '',
    get types() {
      return [...values.keys(), ...(files.length ? ['Files'] : [])];
    },
    effectAllowed: 'all',
  } as unknown as DataTransfer;
}
function setup(count = 2, selected = true, persistent = true) {
  const docs = Array.from({ length: count }, (_, i) => ({
    id: `d${i}`,
    etag: persistent ? `"${i}"` : '',
    topicId: 'inbox',
  }));
  const workspace = {
    documents: docs,
    visible: docs,
    selected: selected ? docs.map((d) => d.id) : [],
    select: vi.fn(),
    setMessage: vi.fn(),
    moveBlockReason: () => '',
    move: vi.fn(),
  } as unknown as DocumentWorkspace;
  const hook = renderHook(() =>
    useDocumentDrag(workspace, [], vi.fn(), vi.fn(), undefined, persistent),
  );
  return { ...hook, workspace, docs };
}
it('verwendet die Drag-Session und ursprünglichen ETags für die Papierkorbauswahl', () => {
  const { result, docs } = setup();
  const data = transfer();
  const trash = vi.fn();
  act(() => result.current.start('d0', data));
  docs[0].etag = '"changed-after-start"';
  act(() => expect(result.current.overTrash(data, true)).toBe(true));
  expect(result.current.trashTarget).toBe(true);
  act(() => result.current.dropTrash(data, true, trash));
  expect(trash).toHaveBeenCalledWith([
    { id: 'd0', etag: '"0"' },
    { id: 'd1', etag: '"1"' },
  ]);
  expect(result.current.trashTarget).toBe(false);
  act(() => result.current.dropTrash(data, true, trash));
  expect(trash).toHaveBeenCalledTimes(1);
});
it('zieht ein einzelnes nicht vorab ausgewähltes Dokument mit seinem ETag', () => {
  const { result } = setup(2, false);
  const data = transfer();
  const trash = vi.fn();
  act(() => result.current.start('d0', data));
  act(() => result.current.dropTrash(data, true, trash));
  expect(trash).toHaveBeenCalledWith([{ id: 'd0', etag: '"0"' }]);
});
it('akzeptiert lokal einen verzögerten Drop ohne ETag', () => {
  const { result } = setup(2, false, false);
  const data = transfer();
  const trash = vi.fn();
  act(() => result.current.start('d0', data));
  act(() => expect(result.current.overTrash(data, true)).toBe(true));
  act(() => expect(result.current.dropTrash(data, true, trash)).toBe(true));
  expect(trash).toHaveBeenCalledWith([{ id: 'd0', etag: undefined }]);
});
it('akzeptiert genau 100 Dokumente als eine Auswahl', () => {
  const { result } = setup(100);
  const data = transfer();
  const trash = vi.fn();
  act(() => result.current.start('d0', data));
  act(() => result.current.dropTrash(data, true, trash));
  expect(trash).toHaveBeenCalledOnce();
  expect(trash.mock.calls[0][0]).toHaveLength(100);
});
it.each(['missing', 'changed', 'topic', 'files', 'busy', 'limit'])(
  'weist unzulässigen Drop ab: %s',
  (reason) => {
    const { result } = setup(reason === 'limit' ? 101 : 2);
    const data = transfer();
    const trash = vi.fn();
    if (reason !== 'missing') act(() => result.current.start('d0', data));
    if (reason === 'changed') data.setData('application/x-minidoc-docs', '["foreign"]');
    if (reason === 'topic') data.setData('application/x-minidoc-topic', 'inbox');
    if (reason === 'files') data.setData('Files', 'external');
    act(() => result.current.dropTrash(data, reason !== 'busy', trash));
    expect(trash).not.toHaveBeenCalled();
  },
);

it('importiert externe Dateien nicht beim Drop auf den Papierkorb', async () => {
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/v1/topics')
      return Response.json([
        {
          topic: { id: 'inbox', name: 'Nicht zugeordnet', parentId: null, isSystem: true },
          etag: '"1"',
        },
      ]);
    if (path === '/api/v1/upload-requests/recovery') return Response.json({ requestId: null });
    if (path === '/api/v1/tags' || path === '/api/v1/documents')
      return Response.json({ items: [], nextCursor: null });
    throw new Error(`Unexpected ${init?.method ?? 'GET'} ${path}`);
  });
  vi.stubGlobal('fetch', fetcher);
  render(
    <PersistentApp
      api={new ApiClient()}
      userId="user"
      workspaceId="workspace"
      revalidation={0}
      onSessionChanged={vi.fn()}
      actions={null}
    />,
  );
  const trash = await screen.findByRole('button', { name: 'Papierkorb' });
  await act(async () => {
    fireEvent.drop(trash, {
      dataTransfer: {
        types: ['Files'],
        files: [new File(['%PDF'], 'extern.pdf', { type: 'application/pdf' })],
      },
    });
  });
  expect(fetcher.mock.calls.every(([, init]) => !init || init.method === 'GET')).toBe(true);
});

it('startet bei 101 ausgewählten Dokumenten keine Drag-Session und meldet das Limit', () => {
  const { result, workspace } = setup(101);
  const data = transfer();
  act(() => { expect(result.current.start('d0', data)).toBe(false); });
  expect(data.types).toEqual([]);
  expect(result.current.handles(data)).toBe(false);
  expect(workspace.setMessage).toHaveBeenCalledWith('Bitte höchstens 100 Dokumente auswählen.');
  expect(workspace.move).not.toHaveBeenCalled();
});

it('verschiebt einen gültigen Mischtransfer persistent genau einmal ohne Dateiimport', async () => {
  const doc = {
    id: 'doc',
    title: 'Testdokument',
    fileName: null,
    kind: 'note',
    documentDate: null,
    topicId: 'inbox',
    tagIds: [],
    pageCount: null,
    availability: 'missing',
    deletedAt: null,
    transcriptStatus: 'missing',
  };
  let etag = '"1"';
  const writes: unknown[] = [];
  let documentReads = 0;
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
    if (path === '/api/v1/upload-requests/recovery') return Response.json({ requestId: null });
    if (path === '/api/v1/topics')
      return Response.json([
        {
          topic: { id: 'inbox', name: 'Nicht zugeordnet', parentId: null, isSystem: true },
          etag: '"1"',
        },
        {
          topic: { id: 'target', name: 'Ziel', parentId: null, isSystem: false },
          etag: '"1"',
        },
      ]);
    if (path === '/api/v1/tags') return Response.json({ items: [], nextCursor: null });
    if (path === '/api/v1/documents') {
      documentReads++;
      return Response.json({ items: [{ document: doc, etag }], nextCursor: null });
    }
    if (path === '/api/v1/documents/batch-move' && init?.method === 'POST') {
      const body = JSON.parse(String(init.body)) as { items: { targetTopicId: string }[] };
      writes.push(body);
      const previousTopicId = doc.topicId;
      doc.topicId = body.items[0].targetTopicId;
      etag = '"2"';
      return Response.json({ items: [{ document: doc, etag, previousTopicId }] });
    }
    throw new Error(`Unexpected ${init?.method ?? 'GET'} ${path}`);
  });
  vi.stubGlobal('fetch', fetcher);
  const api = new ApiClient();
  const app = () => (
    <PersistentApp
      api={api}
      userId="user"
      workspaceId="workspace"
      revalidation={0}
      onSessionChanged={vi.fn()}
      actions={null}
    />
  );
  const mounted = render(app());
  await screen.findByRole('checkbox', { name: 'Testdokument auswählen' });
  const source = document.querySelector<HTMLElement>('[data-document-id="doc"]')!;
  const target = screen.getByRole('button', { name: 'Ziel' }).parentElement!;
  const dataTransfer = transfer([new File(['ignored'], 'unexpected.bin')]);
  const readsBefore = documentReads;
  fireEvent.dragStart(source, { dataTransfer });
  fireEvent.dragOver(target, { dataTransfer });
  fireEvent.drop(target, { dataTransfer });
  await screen.findByRole('heading', { name: 'Ziel' });
  expect(screen.getByRole('checkbox', { name: 'Testdokument auswählen' })).toBeInTheDocument();
  expect(writes).toEqual([{ items: [{ id: 'doc', targetTopicId: 'target', etag: '"1"' }] }]);
  expect(documentReads).toBeGreaterThan(readsBefore);
  expect(screen.queryByRole('region', { name: 'Importbericht' })).not.toBeInTheDocument();
  const unexpectedWrites = () =>
    fetcher.mock.calls.filter(
      ([path, init]) =>
        init?.method &&
        init.method !== 'GET' &&
        !path.endsWith('/antiforgery') &&
        !path.endsWith('/batch-move'),
    );
  expect(unexpectedWrites()).toEqual([]);
  mounted.unmount();
  render(app());
  await screen.findByRole('button', { name: 'Ziel' });
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: 'Alle zugeordnet' })).toBeInTheDocument(),
  );
  expect(screen.queryByRole('checkbox', { name: 'Testdokument auswählen' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Ziel' }));
  expect(screen.getByRole('checkbox', { name: 'Testdokument auswählen' })).toBeInTheDocument();
  expect(writes).toHaveLength(1);
  expect(unexpectedWrites()).toEqual([]);
});
