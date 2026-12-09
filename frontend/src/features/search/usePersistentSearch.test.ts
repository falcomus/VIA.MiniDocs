import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClient } from '../auth/api';
import { emptySearch } from './useSearchState';
import { searchPath, usePersistentSearch } from './usePersistentSearch';
import type { SearchSource } from './usePersistentSearch';

function source(): SearchSource {
  const api = new ApiClient();
  return { api, session: api.sessionSignal, revision: {}, onSessionChanged: vi.fn() };
}
function response(id: string, nextCursor: string | null = null) {
  return new Response(JSON.stringify({ items: [{ document: { id } }], nextCursor }));
}
afterEach(() => vi.unstubAllGlobals());

it('überträgt Suchkriterien und wiederholte Tagparameter ohne eigene Suchsemantik', () => {
  const path = searchPath(
    {
      ...emptySearch,
      query: 'Öl & "Plan"',
      scope: 'topic',
      tagIds: ['b', 'a', 'b'],
      from: '2026-01-01',
    },
    'date-asc',
    'topic-1',
  );
  const query = new URL(path, 'https://localhost').searchParams;
  expect(query.get('q')).toBe('Öl & "Plan"');
  expect(query.get('sort')).toBe('date-asc');
  expect(query.get('topicId')).toBe('topic-1');
  expect(query.get('from')).toBe('2026-01-01');
  expect(query.getAll('tagIds')).toEqual(['a', 'b']);
});

it('verwendet den Servercursor unverändert und setzt ihn bei neuen Kriterien zurück', async () => {
  const paths: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      paths.push(path);
      return path.includes('cursor=') ? response('second') : response('first', 'cursor+/?=');
    }),
  );
  const apiSource = source();
  const hook = renderHook(({ path }) => usePersistentSearch(apiSource, path), {
    initialProps: { path: '/api/v1/search?q=first' },
  });
  await waitFor(() => expect(hook.result.current.hasNext).toBe(true));
  act(() => hook.result.current.next());
  await waitFor(() => expect(hook.result.current.items[0]?.document.id).toBe('second'));
  expect(paths[1]).toContain('&cursor=cursor%2B%2F%3F%3D');
  expect(hook.result.current.pageNumber).toBe(2);
  act(() => hook.result.current.previous());
  await waitFor(() => expect(hook.result.current.items[0]?.document.id).toBe('first'));
  hook.rerender({ path: '/api/v1/search?q=changed' });
  expect(hook.result.current.items).toEqual([]);
  await waitFor(() => expect(paths.at(-1)).toBe('/api/v1/search?q=changed'));
  expect(hook.result.current.pageNumber).toBe(1);
  hook.rerender({ path: '/api/v1/search?q=first' });
  expect(hook.result.current.items).toEqual([]);
  expect(hook.result.current.pageNumber).toBe(1);
  await waitFor(() => expect(hook.result.current.hasNext).toBe(true));
});

it('ignoriert verspätete Antworten nach Kriterien- und Sitzungswechsel', async () => {
  let finish: (value: Response) => void = () => undefined;
  const delayed = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  const fetcher = vi.fn((path: string) =>
    path.endsWith('old') ? delayed : Promise.resolve(response('new')),
  );
  vi.stubGlobal('fetch', fetcher);
  const first = source();
  const second = source();
  const hook = renderHook(({ current, path }) => usePersistentSearch(current, path), {
    initialProps: { current: first, path: '/api/v1/search?q=old' },
  });
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
  first.api.reset();
  hook.rerender({ current: second, path: '/api/v1/search?q=new' });
  await waitFor(() => expect(hook.result.current.items[0]?.document.id).toBe('new'));
  await act(async () => {
    finish(response('old'));
  });
  expect(hook.result.current.items[0]?.document.id).toBe('new');
});

it('verwirft überholte Antworten auch bei A → B → A innerhalb derselben Sitzung', async () => {
  const requests: { path: string; resolve: (value: Response) => void }[] = [];
  const fetcher = vi.fn((path: string) => new Promise<Response>((resolve) => {
    requests.push({ path, resolve });
  }));
  vi.stubGlobal('fetch', fetcher);
  const apiSource = source();
  const a = '/api/v1/search?q=A';
  const b = '/api/v1/search?q=B';
  const hook = renderHook(({ path }) => usePersistentSearch(apiSource, path), {
    initialProps: { path: a },
  });
  try {
    await waitFor(() => expect(requests).toHaveLength(1));
    hook.rerender({ path: b });
    await waitFor(() => expect(requests).toHaveLength(2));
    hook.rerender({ path: a });
    await waitFor(() => expect(requests).toHaveLength(3));
    expect(requests.map(({ path }) => path)).toEqual([a, b, a]);
    await act(async () => { requests[2].resolve(response('current-a')); });
    await waitFor(() => expect(hook.result.current.items[0]?.document.id).toBe('current-a'));
    await act(async () => { requests[0].resolve(response('old-a')); });
    expect(hook.result.current.items[0]?.document.id).toBe('current-a');
    await act(async () => { requests[1].resolve(response('old-b')); });
    expect(hook.result.current.items[0]?.document.id).toBe('current-a');
    expect(hook.result.current.error).toBe('');
    expect(fetcher).toHaveBeenCalledTimes(3);
  } finally {
    hook.unmount();
    for (const request of requests) request.resolve(response('cleanup'));
  }
});

it('zeigt Fehler ohne lokale Ersatzsuche und erlaubt einen expliziten erneuten GET', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ code: 'dependency_unavailable' }), { status: 503 }),
    )
    .mockResolvedValueOnce(response('recovered'));
  vi.stubGlobal('fetch', fetcher);
  const apiSource = source();
  const hook = renderHook(() => usePersistentSearch(apiSource, '/api/v1/search?q=one'));
  await waitFor(() => expect(hook.result.current.error).toContain('Dienst ist nicht verfügbar'));
  expect(hook.result.current.items).toEqual([]);
  act(() => hook.result.current.retry());
  await waitFor(() => expect(hook.result.current.items[0]?.document.id).toBe('recovered'));
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('startet nach Abbruch der Sitzung keine verzögerte Anfrage mehr', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  const apiSource = source();
  renderHook(() => usePersistentSearch(apiSource, '/api/v1/search?q=one'));
  apiSource.api.reset();
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 250));
  });
  expect(fetcher).not.toHaveBeenCalled();
});
