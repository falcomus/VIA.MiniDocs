// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { DocumentSummary } from './document.types';
import { prepareArchiveExportSources, readDocumentPdf } from './documentArchiveDownload';

const document: DocumentSummary = {
  id: 'pdf-id',
  title: 'Bericht',
  fileName: 'Bericht.pdf',
  topicId: 'unassigned',
  date: null,
  pages: 1,
  kind: 'Notiz',
  demoUrl: '/__demo_pdf/Bericht.pdf',
};

const signal = () => new AbortController().signal;

beforeEach(() => {
  vi.stubGlobal('window', { location: { origin: 'http://localhost' } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it('liest Originalbytes über einen begrenzten Stream', async () => {
  const bytes = new Uint8Array([37, 80, 68, 70]);
  const fetcher = vi.fn(
    async () =>
      new Response(bytes, {
        headers: { 'Content-Type': 'application/pdf', 'Content-Length': '4' },
      }),
  );
  vi.stubGlobal('fetch', fetcher);
  const blob = await readDocumentPdf(document, signal(), 4);
  expect(blob.size).toBe(4);
  expect(new Uint8Array(await blob.arrayBuffer())).toEqual(bytes);
  expect(fetcher).toHaveBeenCalledWith(
    expect.any(URL),
    expect.objectContaining({ credentials: 'same-origin', cache: 'no-store', redirect: 'error' }),
  );
});

it('verwirft eine deklarierte Größe oberhalb des Restbudgets und beendet den Stream', async () => {
  const cancel = vi.fn();
  const stream = new ReadableStream<Uint8Array>({ cancel });
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(stream, {
          headers: { 'Content-Type': 'application/pdf', 'Content-Length': '5' },
        }),
    ),
  );
  await expect(readDocumentPdf(document, signal(), 4)).rejects.toThrow(/Größenlimit/);
  expect(cancel).toHaveBeenCalledOnce();
});

it('bricht auch ohne Content-Length bei tatsächlicher Größenüberschreitung ab', async () => {
  const cancel = vi.fn();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2, 3]));
      controller.enqueue(new Uint8Array([4, 5]));
    },
    cancel,
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(stream, { headers: { 'Content-Type': 'application/pdf' } })),
  );
  await expect(readDocumentPdf(document, signal(), 4)).rejects.toThrow(/Größenlimit/);
  expect(cancel).toHaveBeenCalledOnce();
});

it('verwirft einen unvollständigen PDF-Stream mit falscher deklarierter Länge', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(new Uint8Array([1, 2, 3]), {
          headers: { 'Content-Type': 'application/pdf', 'Content-Length': '4' },
        }),
    ),
  );
  await expect(readDocumentPdf(document, signal(), 4)).rejects.toThrow(/stimmt nicht/);
});

it('beendet auch einen wartenden PDF-Stream nach Sessionabbruch', async () => {
  const controller = new AbortController();
  const cancel = vi.fn();
  const stream = new ReadableStream<Uint8Array>({ cancel });
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(stream, { headers: { 'Content-Type': 'application/pdf' } })),
  );
  const pending = readDocumentPdf(document, controller.signal, 4);
  const check = expect(pending).rejects.toThrow();
  await Promise.resolve();
  controller.abort();
  await check;
  expect(cancel).toHaveBeenCalledOnce();
});

it('plant ZIP-Quellen in stabiler ID-Reihenfolge ohne PDF-Lesezugriff', () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  const planned = prepareArchiveExportSources(
    [
      { ...document, id: 'z', fileName: 'Z.pdf' },
      { ...document, id: 'a', fileName: 'A.pdf' },
    ],
    [],
    [],
    undefined,
    signal(),
  );
  expect(planned.map(({ fileName }) => fileName)).toEqual(['A.pdf', 'Z.pdf']);
  expect(fetcher).not.toHaveBeenCalled();
});

it('lehnt nicht verlustfrei darstellbare Tags ab', async () => {
  const planned = prepareArchiveExportSources(
    [
      {
        ...document,
        demoUrl: undefined,
        source: { kind: 'pdf', blob: new Blob(['%PDF']) },
        tagIds: ['tag'],
        transcript: { edited: true, pages: [{ page: 1, text: 'Text' }] },
      },
    ],
    [],
    [{ id: 'tag', name: 'A; B', color: '#123456', description: '' }],
    undefined,
    signal(),
  );
  await expect(planned[0].read(100)).rejects.toThrow(/Tags/);
});
