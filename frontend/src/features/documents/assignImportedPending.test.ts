import { afterEach, expect, it, vi } from 'vitest';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiClient } from '../auth/api';
import { assignImportedPending } from './assignImportedPending';

type Pending = components['schemas']['PendingTranscriptDto'];
const endpoint = '/api/v1/pending-transcripts?limit=50';
const row = (id: string, candidates: string[]): Pending => ({
  id,
  candidateDocumentIds: candidates,
  fileName: `${id}.pdf`,
  sourceName: 'Quelle.md',
  meta: { date: null, title: null, topic: null, tags: null },
  status: 'pending',
  importedAt: '2026-12-01T00:00:00Z',
  etag: '"7"',
});
function matched(id: string, documentId: string) {
  return Response.json({
    pending: { id, status: 'matched' },
    document: { document: { id: documentId } },
    warnings: [],
  });
}

afterEach(() => vi.unstubAllGlobals());

it('prüft Seitenfolge, neue PDF-IDs und beide ETags', async () => {
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === endpoint)
      return Response.json({ items: [row('unrelated', ['old'])], nextCursor: 'next' });
    if (path === endpoint + '&cursor=next')
      return Response.json({ items: [row('pending', ['fresh'])], nextCursor: null });
    if (path === '/api/v1/documents/fresh/transcript')
      return Response.json({ present: false }, { headers: { ETag: '"19"' } });
    if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
    if (path === '/api/v1/pending-transcripts/pending/assign') {
      expect(init?.method).toBe('POST');
      expect(JSON.parse(String(init?.body))).toEqual({
        documentId: 'fresh',
        conflictAction: 'only_unique',
      });
      expect(new Headers(init?.headers).get('If-Match')).toBe('"7"');
      expect(new Headers(init?.headers).get('X-Transcript-If-Match')).toBe('"19"');
      return matched('pending', 'fresh');
    }
    throw new Error(`Unexpected request ${path}`);
  });
  vi.stubGlobal('fetch', fetcher);
  const reportFailure = vi.fn();
  const results = await assignImportedPending(
    new ApiClient(),
    new Set(['fresh']),
    new AbortController().signal,
    reportFailure,
  );
  expect(results).toMatchObject([
    { transcriptId: 'pending', source: 'Quelle.md', status: 'success', kind: 'transcript' },
  ]);
  expect(fetcher.mock.calls.map(([path]) => path)).toEqual([
    endpoint,
    endpoint + '&cursor=next',
    '/api/v1/documents/fresh/transcript',
    '/api/v1/antiforgery',
    '/api/v1/pending-transcripts/pending/assign',
  ]);
  expect(reportFailure).not.toHaveBeenCalled();
});

it('lässt mehrdeutige und bereits transkribierte PDFs ohne Schreibzugriff offen', async () => {
  const fetcher = vi.fn(async (path: string) => {
    if (path === endpoint)
      return Response.json({
        items: [row('ambiguous', ['fresh1', 'old']), row('present', ['fresh2'])],
        nextCursor: null,
      });
    if (path === '/api/v1/documents/fresh2/transcript')
      return Response.json({ present: true }, { headers: { ETag: '"19"' } });
    throw new Error(`Unexpected request ${path}`);
  });
  vi.stubGlobal('fetch', fetcher);
  const results = await assignImportedPending(
    new ApiClient(),
    new Set(['fresh1', 'fresh2']),
    new AbortController().signal,
    vi.fn(),
  );
  expect(results).toMatchObject([
    { transcriptId: 'ambiguous', status: 'pending', reason: expect.stringContaining('Mehrere') },
    { transcriptId: 'present', status: 'pending', reason: expect.stringContaining('bereits') },
  ]);
  expect(fetcher.mock.calls.map(([path]) => path)).toEqual([
    endpoint,
    '/api/v1/documents/fresh2/transcript',
  ]);
});

it('stoppt nach einer unbestätigten Zuordnung ohne Wiederholung', async () => {
  const fetcher = vi.fn(async (path: string) => {
    if (path === endpoint)
      return Response.json({
        items: [row('first', ['fresh1']), row('second', ['fresh2'])],
        nextCursor: 'next',
      });
    if (path.endsWith('/fresh1/transcript'))
      return Response.json({ present: false }, { headers: { ETag: '"19"' } });
    if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
    if (path.endsWith('/first/assign')) throw new TypeError('connection lost');
    throw new Error(`Unexpected request ${path}`);
  });
  vi.stubGlobal('fetch', fetcher);
  const results = await assignImportedPending(
    new ApiClient(),
    new Set(['fresh1', 'fresh2']),
    new AbortController().signal,
    vi.fn(),
  );
  expect(results).toMatchObject([{ transcriptId: 'first', status: 'unconfirmed' }]);
  expect(fetcher.mock.calls.map(([path]) => path)).toEqual([
    endpoint,
    '/api/v1/documents/fresh1/transcript',
    '/api/v1/antiforgery',
    '/api/v1/pending-transcripts/first/assign',
  ]);
});

it('startet bei beendetem Scope keine Abfrage', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  const controller = new AbortController();
  controller.abort();
  expect(
    await assignImportedPending(new ApiClient(), new Set(['fresh']), controller.signal, vi.fn()),
  ).toEqual([]);
  expect(fetcher).not.toHaveBeenCalled();
});

it('bricht eine wiederholte Cursorfolge ab, bevor weitere Zuordnungen starten', async () => {
  const fetcher = vi.fn(async (path: string) =>
    Response.json({
      items: path === endpoint ? [] : [row('pending', ['fresh'])],
      nextCursor: 'repeat',
    }),
  );
  vi.stubGlobal('fetch', fetcher);
  const reportFailure = vi.fn();
  expect(
    await assignImportedPending(
      new ApiClient(),
      new Set(['fresh']),
      new AbortController().signal,
      reportFailure,
    ),
  ).toMatchObject([{ name: 'Vorgemerkte Transkripte', status: 'failed' }]);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(reportFailure).toHaveBeenCalledTimes(1);
});
