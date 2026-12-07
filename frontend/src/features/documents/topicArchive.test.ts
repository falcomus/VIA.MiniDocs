// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiClient } from '../auth/api';
import type { Topic } from '../topics/topic.types';
import type { DocumentSummary } from './document.types';
import {
  archiveDownloadName,
  collectDemoTopicArchive,
  collectPersistentTopicArchive,
} from './topicArchive';

type DocumentItem = components['schemas']['DocumentItem'];
const topics: Topic[] = [
  { id: 'root', name: 'Kunde / A', parentId: null },
  { id: 'child', name: 'Projekt', parentId: 'root' },
  { id: 'grandchild', name: 'Details', parentId: 'child' },
  { id: 'other', name: 'Andere', parentId: null },
];

function row(id: string, topicId: string): DocumentItem {
  return {
    etag: '"1"',
    document: {
      id,
      title: id,
      topicId,
      fileName: `${id}.pdf`,
      documentDate: null,
      pageCount: 1,
      tagIds: [],
      kind: 'note',
      availability: 'available',
      deletedAt: null,
      transcriptStatus: 'missing',
    },
  };
}
function demo(id: string, topicId: string): DocumentSummary {
  return { id, topicId, title: id, date: null, pages: 1, kind: 'Notiz' };
}
function page(items: DocumentItem[], nextCursor: string | null = null) {
  return Response.json({ items, nextCursor });
}
function topicResponse() {
  return Response.json(
    topics.map((topic) => ({ topic: { ...topic, isSystem: false }, etag: '"1"' })),
  );
}
function signal() {
  return new AbortController().signal;
}
afterEach(() => vi.unstubAllGlobals());

it('erfasst im Demo-Modus null, ein oder mehrere Dokumente im gesamten Unterbaum', () => {
  const documents = [demo('a', 'root'), demo('b', 'child'), demo('c', 'grandchild')];
  expect(collectDemoTopicArchive(topics, documents, 'other').documents).toEqual([]);
  expect(collectDemoTopicArchive(topics, documents, 'grandchild').documents).toEqual([
    documents[2],
  ]);
  expect(
    collectDemoTopicArchive(topics, [...documents, demo('d', 'other')], 'root').documents,
  ).toEqual(documents);
});

it('liest jedes Unterthema und alle Cursor unabhängig von der sichtbaren Suche', async () => {
  const first = Array.from({ length: 50 }, (_, index) => row(`r${index}`, 'root'));
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(topicResponse())
    .mockResolvedValueOnce(page(first, 'weiter+/='))
    .mockResolvedValueOnce(page([row('last', 'root')]))
    .mockResolvedValueOnce(page([row('child-pdf', 'child')]))
    .mockResolvedValueOnce(page([row('deep-pdf', 'grandchild')]));
  vi.stubGlobal('fetch', fetcher);
  const result = await collectPersistentTopicArchive(new ApiClient(), 'root', signal());
  expect(result.documents).toHaveLength(53);
  expect(result.documents.map((document) => document.id)).toContain('deep-pdf');
  expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
    '/api/v1/topics',
    '/api/v1/documents?topicId=root&limit=50',
    '/api/v1/documents?topicId=root&limit=50&cursor=weiter%2B%2F%3D',
    '/api/v1/documents?topicId=child&limit=50',
    '/api/v1/documents?topicId=grandchild&limit=50',
  ]);
});

it('liefert für leere und einzelne produktive Themen die korrekten Dokumentzahlen', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(topicResponse())
    .mockResolvedValueOnce(page([]))
    .mockResolvedValueOnce(topicResponse())
    .mockResolvedValueOnce(page([row('one', 'other')]));
  vi.stubGlobal('fetch', fetcher);
  expect(
    (await collectPersistentTopicArchive(new ApiClient(), 'other', signal())).documents,
  ).toEqual([]);
  expect(
    (await collectPersistentTopicArchive(new ApiClient(), 'other', signal())).documents,
  ).toHaveLength(1);
});

it('bricht beim 101. Dokument vor weiteren Themen- oder PDF-Anfragen ab', async () => {
  const rows = Array.from({ length: 101 }, (_, index) => row(`r${index}`, 'root'));
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(topicResponse())
    .mockResolvedValueOnce(page(rows.slice(0, 50), 'next1'))
    .mockResolvedValueOnce(page(rows.slice(50, 100), 'next2'))
    .mockResolvedValueOnce(page(rows.slice(100)));
  vi.stubGlobal('fetch', fetcher);
  await expect(collectPersistentTopicArchive(new ApiClient(), 'root', signal())).rejects.toThrow(
    /höchstens 100/,
  );
  expect(fetcher).toHaveBeenCalledTimes(4);
});

it.each([
  row('foreign-topic', 'other'),
  {
    ...row('trash', 'root'),
    document: { ...row('trash', 'root').document, deletedAt: '2026-12-01T00:00:00Z' },
  },
])('verwirft widersprüchliche oder gelöschte Dokumente: $document.id', async (item) => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(topicResponse())
    .mockResolvedValueOnce(page([item]));
  vi.stubGlobal('fetch', fetcher);
  await expect(collectPersistentTopicArchive(new ApiClient(), 'root', signal())).rejects.toThrow(
    /widersprüchlich/,
  );
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('verwirft eine leere Seite mit fortlaufendem Cursor', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValueOnce(topicResponse()).mockResolvedValueOnce(page([], 'next')),
  );
  await expect(collectPersistentTopicArchive(new ApiClient(), 'root', signal())).rejects.toThrow(
    /Dokumentseitenfolge/,
  );
});

it('beendet einen Sessionabbruch vor weiteren Anfragen', async () => {
  const controller = new AbortController();
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(topicResponse())
    .mockImplementationOnce(async () => {
      controller.abort();
      return page([]);
    });
  vi.stubGlobal('fetch', fetcher);
  await expect(
    collectPersistentTopicArchive(new ApiClient(), 'root', controller.signal),
  ).rejects.toThrow();
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('erzeugt sichere Themen- und Auswahlnamen nach dem KU-Muster', () => {
  const date = new Date(2026, 11, 3);
  expect(archiveDownloadName('Kunde / A', date)).toBe('MiniDoc_Kunde _ A_2026-12-03.zip');
  expect(archiveDownloadName('Auswahl', date)).toBe('MiniDoc_Auswahl_2026-12-03.zip');
});
