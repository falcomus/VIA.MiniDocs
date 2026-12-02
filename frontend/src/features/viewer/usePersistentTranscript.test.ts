import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiClient } from '../auth/api';
import type { DocumentSummary } from '../documents/document.types';
import type { TranscriptSource } from './usePersistentTranscript';
import { usePersistentTranscript } from './usePersistentTranscript';

type Transcript = components['schemas']['TranscriptDto'];
const document: DocumentSummary = {
  id: 'doc',
  title: 'Notiz',
  topicId: 'inbox',
  date: null,
  pages: 3,
  kind: 'Notiz',
  metadataOnly: true,
  etag: '"metadata"',
};
const initial: Transcript = {
  present: true,
  edited: false,
  pages: [
    { page: 1, text: 'Original' },
    { page: 2, text: 'Zweite Seite' },
  ],
};
function source(): TranscriptSource {
  const api = new ApiClient();
  return { api, session: api.sessionSignal, onSessionChanged: vi.fn() };
}
function reply(data: unknown, etag?: string, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: etag ? { ETag: etag } : {} });
}
function pageText(doc: DocumentSummary | undefined, page: number) {
  return doc?.transcript?.pages.find((part) => part.page === page)?.text;
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('lädt Transkriptseiten und speichert mehrere Entwürfe mit aufeinanderfolgenden Aggregat-ETags', async () => {
  const apiSource = source();
  let server = initial;
  let revision = 1;
  const writes: { page: number; etag: string | null; text: string }[] = [];
  const changed = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/v1/antiforgery') return reply({ requestToken: 'csrf' });
      if (path.endsWith('/transcript')) return reply(server, `"${revision}"`);
      if (init?.method !== 'PUT') throw new Error('Unexpected request');
      const page = Number(path.split('/').at(-1));
      const text = JSON.parse(String(init.body)).text as string;
      writes.push({ page, etag: new Headers(init.headers).get('If-Match'), text });
      server = {
        ...server,
        edited: true,
        pages: [...server.pages.filter((p) => p.page !== page), { page, text }],
      };
      return reply(server, `"${++revision}"`);
    }),
  );
  const hook = renderHook(() => usePersistentTranscript(apiSource, document.id, document, changed));
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  expect(pageText(hook.result.current.document, 1)).toBe('Original');
  act(() => {
    hook.result.current.edit({ kind: 'set', page: 1, text: 'Änderung A' });
    hook.result.current.edit({ kind: 'set', page: 2, text: 'Änderung B' });
  });
  expect(hook.result.current.dirty).toBe(true);
  expect(writes).toEqual([]);
  act(() => {
    hook.result.current.save();
    hook.result.current.save();
  });
  await waitFor(() => expect(hook.result.current.notice).toBe('Transkript gespeichert.'));
  expect(writes).toEqual([
    { page: 1, etag: '"1"', text: 'Änderung A' },
    { page: 2, etag: '"2"', text: 'Änderung B' },
  ]);
  expect(changed).toHaveBeenCalledOnce();
  expect(hook.result.current.dirty).toBe(false);
  hook.unmount();
  const reopened = renderHook(() => usePersistentTranscript(apiSource, document.id, document));
  await waitFor(() => expect(pageText(reopened.result.current.document, 2)).toBe('Änderung B'));
});

it('behält nach einem Teilerfolg und HTTP 412 die unbestätigten Entwürfe ohne automatische Wiederholung', async () => {
  const apiSource = source();
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/v1/antiforgery') return reply({ requestToken: 'csrf' });
      if (path.endsWith('/transcript')) return reply(initial, '"1"');
      calls.push(path);
      if (path.endsWith('/1'))
        return reply({ ...initial, pages: [{ page: 1, text: 'A' }, initial.pages[1]] }, '"2"');
      expect(new Headers(init?.headers).get('If-Match')).toBe('"2"');
      return reply({ code: 'version_mismatch' }, undefined, 412);
    }),
  );
  const hook = renderHook(() => usePersistentTranscript(apiSource, document.id, document));
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  act(() => {
    hook.result.current.edit({ kind: 'set', page: 1, text: 'A' });
    hook.result.current.edit({ kind: 'set', page: 2, text: 'B' });
  });
  act(() => hook.result.current.save());
  await waitFor(() => expect(hook.result.current.error).toContain('zwischenzeitlich geändert'));
  expect(hook.result.current.ready).toBe(false);
  expect(hook.result.current.drafts).toEqual(new Map([[2, 'B']]));
  expect(pageText(hook.result.current.document, 1)).toBe('A');
  expect(pageText(hook.result.current.document, 2)).toBe('B');
  act(() => hook.result.current.save());
  expect(calls).toHaveLength(2);
  vi.spyOn(window, 'confirm').mockReturnValue(false);
  act(() => hook.result.current.reload());
  expect(hook.result.current.dirty).toBe(true);
  vi.mocked(window.confirm).mockReturnValue(true);
  act(() => hook.result.current.reload());
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  expect(hook.result.current.dirty).toBe(false);
});

it('ersetzt dokumentweit ausschließlich über den atomaren Serverbefehl und übernimmt dessen Ergebnis', async () => {
  const apiSource = source();
  const writes: unknown[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/v1/antiforgery') return reply({ requestToken: 'csrf' });
      if (path.endsWith('/transcript')) return reply(initial, '"1"');
      writes.push({
        path,
        method: init?.method,
        etag: new Headers(init?.headers).get('If-Match'),
        body: JSON.parse(String(init?.body)),
      });
      return reply(
        {
          transcript: { ...initial, edited: true, pages: [{ page: 1, text: 'Servertext' }] },
          replacements: 1,
        },
        '"2"',
      );
    }),
  );
  const hook = renderHook(() => usePersistentTranscript(apiSource, document.id, document));
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  act(() => hook.result.current.edit({ kind: 'set', page: 1, text: 'Entwurf' }));
  act(() =>
    hook.result.current.edit({ kind: 'replace-all', query: 'Original', replacement: 'Neu' }),
  );
  expect(writes).toEqual([]);
  act(() => hook.result.current.edit({ kind: 'set', page: 1, text: 'Original' }));
  act(() =>
    hook.result.current.edit({ kind: 'replace-all', query: 'Original', replacement: 'Neu' }),
  );
  await waitFor(() => expect(hook.result.current.notice).toContain('ersetzt und gespeichert'));
  expect(writes).toEqual([
    {
      path: '/api/v1/documents/doc/transcript/replace-all',
      method: 'POST',
      etag: '"1"',
      body: { query: 'Original', replacement: 'Neu' },
    },
  ]);
  expect(pageText(hook.result.current.document, 1)).toBe('Servertext');
});

it('sendet ohne gültiges ETag keine Änderung', async () => {
  const apiSource = source();
  const fetcher = vi.fn(async () => reply(initial));
  vi.stubGlobal('fetch', fetcher);
  const hook = renderHook(() => usePersistentTranscript(apiSource, document.id, document));
  await waitFor(() => expect(hook.result.current.error).toContain('gültige Version'));
  act(() => {
    hook.result.current.edit({ kind: 'set', page: 1, text: 'A' });
    hook.result.current.save();
  });
  expect(fetcher).toHaveBeenCalledOnce();
  expect(hook.result.current.dirty).toBe(false);
});

it('verwirft verspätete Leseantworten nach Dokument- und Sitzungswechsel', async () => {
  const apiSource = source();
  let finish: (value: Response) => void = () => undefined;
  const delayed = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string) =>
      path.includes('/doc/')
        ? delayed
        : Promise.resolve(
            reply({ ...initial, pages: [{ page: 1, text: 'Neues Dokument' }] }, '"1"'),
          ),
    ),
  );
  const hook = renderHook(({ current, doc }) => usePersistentTranscript(current, doc.id, doc), {
    initialProps: { current: apiSource, doc: document },
  });
  act(() => apiSource.api.reset());
  const next = { ...apiSource, session: apiSource.api.sessionSignal };
  hook.rerender({ current: next, doc: { ...document, id: 'other' } });
  await waitFor(() => expect(pageText(hook.result.current.document, 1)).toBe('Neues Dokument'));
  await act(async () => {
    finish(reply(initial, '"1"'));
    await delayed;
  });
  expect(pageText(hook.result.current.document, 1)).toBe('Neues Dokument');
});
