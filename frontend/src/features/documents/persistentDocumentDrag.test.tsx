import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClient } from '../auth/api';
import { useSearchState } from '../search/useSearchState';
import { useDocumentDrag } from './useDocumentDrag';
import { useDocumentWorkspace } from './useDocumentWorkspace';
import { usePersistentWorkspace } from './usePersistentWorkspace';
import type { components } from '../../../../backend/contracts/fixture.generated';

afterEach(() => vi.unstubAllGlobals());

function transfer() {
  const values = new Map<string, string>();
  return {
    setData: (type: string, value: string) => values.set(type, value),
    getData: (type: string) => values.get(type) ?? '',
    get types() { return [...values.keys()]; },
    effectAllowed: 'all',
  } as unknown as DataTransfer;
}

function setup(options: { defer?: boolean; failReload?: boolean; conflict?: boolean } = {}) {
  const document: components['schemas']['DocumentDto'] = {
    id: 'doc', title: 'Testdokument', fileName: null, kind: 'note', documentDate: null,
    topicId: 'inbox', tagIds: [], pageCount: null, availability: 'missing', deletedAt: null,
    transcriptStatus: 'missing',
  };
  let etag = '"1"';
  let readsFail = false;
  let finish: () => void = () => undefined;
  const barrier = new Promise<void>((resolve) => { finish = resolve; });
  const writes: unknown[] = [];
  const tag = { id: 'tag', name: 'Test', color: '#225b79', description: '', etag: '"1"' };
  vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
    if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
    if (path.endsWith('/upload-requests/recovery')) return Response.json({ requestId: null });
    if (path.endsWith('/topics')) return Response.json([
      { topic: { id: 'inbox', name: 'Nicht zugeordnet', parentId: null, isSystem: true }, etag: '"1"' },
      { topic: { id: 'target', name: 'Ziel', parentId: null, isSystem: false }, etag: '"1"' },
    ]);
    if (path === '/api/v1/tags' && init?.method === 'GET') return Response.json({ items: [], nextCursor: null });
    if (path === '/api/v1/documents') return readsFail
      ? Response.json({ code: 'dependency_unavailable' }, { status: 503 })
      : Response.json({ items: [{ document, etag }], nextCursor: null });
    if (path === '/api/v1/tags/tag' && init?.method === 'PATCH') {
      writes.push('tag');
      await barrier;
      return Response.json(tag);
    }
    if (path === '/api/v1/documents/batch-move' && init?.method === 'POST') {
      const body = JSON.parse(String(init.body)) as { items: { id: string; targetTopicId: string; etag: string }[] };
      writes.push(body);
      if (options.defer) await barrier;
      if (options.conflict) return Response.json({ code: 'version_mismatch' }, { status: 412 });
      const previousTopicId = document.topicId;
      document.topicId = body.items[0].targetTopicId;
      etag = '"2"';
      if (options.failReload) readsFail = true;
      return Response.json({ items: [{ document, etag, previousTopicId }] });
    }
    throw new Error(`Unexpected request: ${path}`);
  }));
  const api = new ApiClient();
  const onMoved = vi.fn();
  const revision = { current: 0 };
  const sessionChanged = vi.fn();
  const cancelTopicDrag = vi.fn();
  const session = api.sessionSignal;
  const hook = renderHook(() => {
    const persistent = usePersistentWorkspace(api, 'drag-workspace', sessionChanged, 0, 'user');
    const search = useSearchState();
    const workspace = useDocumentWorkspace([], persistent.topics, [], 'inbox', search, persistent, session);
    const drag = useDocumentDrag(workspace, persistent.topics, cancelTopicDrag, onMoved, revision);
    return { persistent, workspace, drag };
  });
  return { ...hook, writes, document, onMoved, revision, finish, tag, restoreReads: () => { readsFail = false; } };
}

it('meldet einen konkurrierenden Drop sichtbar und sendet keinen zweiten Write', async () => {
  const test = setup();
  await waitFor(() => expect(test.result.current.persistent.ready).toBe(true));
  const data = transfer();
  act(() => { expect(test.result.current.drag.start('doc', data)).toBe(true); });
  let pending!: Promise<unknown>;
  let hovered = true;
  let dropped = true;
  let started = true;
  let notice = '';
  const next = transfer();
  try {
    // Start the competing write and attempt the drop before React can render busy=true.
    act(() => {
      pending = test.result.current.persistent.saveTag(test.tag, 'update');
      hovered = test.result.current.drag.over('target');
      dropped = test.result.current.drag.drop('target', data);
    });
    notice = test.result.current.workspace.message;
    await waitFor(() => expect(test.writes).toEqual(['tag']));
    act(() => { started = test.result.current.drag.start('doc', next); });
  } finally {
    await act(async () => { test.finish(); await pending; });
  }
  expect(hovered).toBe(false);
  expect(test.result.current.drag.target).toBeNull();
  expect(dropped).toBe(false);
  expect(notice).toContain('Eine Änderung läuft bereits');
  expect(started).toBe(false);
  expect(next.types).toEqual([]);
  expect(test.writes).toEqual(['tag']);
  expect(test.onMoved).not.toHaveBeenCalled();
  expect(test.document.topicId).toBe('inbox');
});

it('verschiebt persistent mit ursprünglichem ETag und navigiert erst nach bestätigtem Reload', async () => {
  const test = setup();
  await waitFor(() => expect(test.result.current.persistent.ready).toBe(true));
  const data = transfer();
  await act(async () => {
    test.result.current.drag.start('doc', data);
    test.result.current.drag.drop('target', data);
  });
  await waitFor(() => expect(test.onMoved).toHaveBeenCalledExactlyOnceWith('target'));
  expect(test.writes).toEqual([{ items: [{ id: 'doc', targetTopicId: 'target', etag: '"1"' }] }]);
  expect(test.result.current.persistent.documents[0].topicId).toBe('target');
  expect(test.result.current.persistent.undo?.get('doc')).toBe('inbox');
});

it('bewahrt bestätigte Persistierung bei fehlgeschlagenem Reload ohne falsche Navigation oder erneuten Write', async () => {
  const test = setup({ failReload: true });
  await waitFor(() => expect(test.result.current.persistent.ready).toBe(true));
  const data = transfer();
  await act(async () => {
    test.result.current.drag.start('doc', data);
    test.result.current.drag.drop('target', data);
  });
  await waitFor(() => expect(test.result.current.persistent.error).toContain('Änderung gespeichert'));
  expect(test.document.topicId).toBe('target');
  expect(test.result.current.persistent.documents[0].topicId).toBe('inbox');
  const navigated = test.onMoved.mock.calls.length;
  let started = true;
  act(() => { started = test.result.current.drag.start('doc', transfer()); });
  const notice = test.result.current.workspace.message;
  test.restoreReads();
  await act(async () => { await test.result.current.persistent.reload(); });
  expect(test.result.current.persistent.documents[0].topicId).toBe('target');
  expect(test.writes).toHaveLength(1);
  expect(navigated).toBe(0);
  expect(started).toBe(false);
  expect(notice).toContain('Daten sind nicht aktuell');
});

it('unterdrückt eine verspätete Drop-Navigation nach einem zwischenzeitlichen Themenwechsel', async () => {
  const test = setup({ defer: true });
  await waitFor(() => expect(test.result.current.persistent.ready).toBe(true));
  const data = transfer();
  try {
    act(() => {
      test.result.current.drag.start('doc', data);
      test.result.current.drag.drop('target', data);
    });
    await waitFor(() => expect(test.writes).toHaveLength(1));
    test.revision.current++;
  } finally {
    await act(async () => { test.finish(); });
  }
  await waitFor(() => expect(test.result.current.persistent.busy).toBe(false));
  expect(test.document.topicId).toBe('target');
  expect(test.onMoved).not.toHaveBeenCalled();
});

it('meldet einen Versionskonflikt ohne Wiederholung oder falsche Navigation', async () => {
  const test = setup({ conflict: true });
  await waitFor(() => expect(test.result.current.persistent.ready).toBe(true));
  const data = transfer();
  await act(async () => {
    test.result.current.drag.start('doc', data);
    test.result.current.drag.drop('target', data);
  });
  await waitFor(() => expect(test.result.current.persistent.busy).toBe(false));
  expect(test.result.current.persistent.error).toContain('zwischenzeitlich geändert');
  expect(test.writes).toHaveLength(1);
  expect(test.document.topicId).toBe('inbox');
  expect(test.onMoved).not.toHaveBeenCalled();
});
