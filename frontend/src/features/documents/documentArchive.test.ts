// @vitest-environment node
import { BlobReader, BlobWriter, ZipReader, ZipWriter } from '@zip.js/zip.js';
import { expect, it, vi } from 'vitest';
import { archiveTargetId, createDocumentArchive, expandDocumentArchives } from './documentArchive';
import { registerLocalTranscript } from './importResult';
import type { ArchiveExportSource } from './documentArchive';
import { archiveLimits } from './archivePolicy';
import { readTranscriptFile } from './transcriptImport';
import { prepareTranscriptSources } from './prepareTranscriptSources';
import { documentReducer } from './documentOperations';
import type { DocumentSummary } from './document.types';
import type { TranscriptImport } from './transcriptImport';

const pdfBytes = new TextEncoder().encode('%PDF-1.4\nDemo content\n%%EOF');

async function zip(
  entries: readonly {
    name: string;
    blob: Blob;
    directory?: boolean;
    level?: number;
    compressionMethod?: number;
  }[],
) {
  const sink = new BlobWriter('application/zip');
  const writer = new ZipWriter(sink, { level: 0, useUnicodeFileNames: true });
  for (const entry of entries)
    await writer.add(entry.name, new BlobReader(entry.blob), {
      level: entry.level ?? 0,
      compressionMethod: entry.compressionMethod ?? 0,
      directory: entry.directory,
    });
  await writer.close();
  return sink.getData();
}

function file(blob: Blob, name = 'import.zip') {
  return new File([blob], name, { type: 'application/zip' });
}

const transcript: TranscriptImport = {
  fileName: 'Bericht.pdf',
  sourceName: 'MiniDocs-Export',
  meta: { date: '2026-12-01', topic: 'Projekte', title: 'Bericht', tags: 'Projekt' },
  pages: [{ page: 1, text: 'Zeile eins\n# Überschrift\n  Ende  €' }],
};

function source(fileName: string, pdf: Blob, transcript?: TranscriptImport): ArchiveExportSource {
  return { fileName, pdfBytes: pdf.size, read: async () => ({ pdf, transcript }) };
}

it('exportiert PDFs bytegetreu und importierbare Transkripte, auch bei Formatsteuerzeilen', async () => {
  const { blob: archive } = await createDocumentArchive([
    source('Bericht.pdf', new Blob([pdfBytes]), transcript),
  ]);
  const expanded = await expandDocumentArchives([file(archive)], new AbortController().signal);
  expect(new Uint8Array(await expanded.pdfs[0].arrayBuffer())).toEqual(pdfBytes);
  expect(expanded.transcripts).toHaveLength(1);
  expect(await readTranscriptFile(expanded.transcripts[0])).toMatchObject([
    { fileName: 'Bericht.pdf', meta: transcript.meta, pages: transcript.pages },
  ]);
});

it('exportiert eine leere Begleitdatei mit Store und importiert sie ohne Transkript', async () => {
  const { blob: archive } = await createDocumentArchive([
    source('Bericht.pdf', new Blob([pdfBytes])),
  ]);
  const reader = new ZipReader(new BlobReader(archive));
  try {
    const entries = await reader.getEntries();
    const entry = entries.find((item) => item.filename === 'Transkripte.md');
    expect(entry?.uncompressedSize).toBe(0);
    expect(entry?.compressionMethod).toBe(0);
  } finally {
    await reader.close();
  }
  const expanded = await expandDocumentArchives([file(archive)], new AbortController().signal);
  expect(expanded.pdfs).toHaveLength(1);
  expect(expanded.transcripts).toHaveLength(0);
});

it('prüft Verzeichnisse und übersprungene Mac-Metadaten vor der Extraktion', async () => {
  const archive = await zip([
    { name: 'dokumente/', blob: new Blob(), directory: true },
    { name: 'dokumente/bericht.pdf', blob: new Blob([pdfBytes]) },
    { name: '__MACOSX/', blob: new Blob(), directory: true },
    { name: '__MACOSX/._bericht.pdf', blob: new Blob(['Metadaten']) },
  ]);
  const expanded = await expandDocumentArchives([file(archive)], new AbortController().signal);
  expect(expanded.pdfs.map(({ name }) => name)).toEqual(['bericht.pdf']);
  expect(expanded.transcripts).toHaveLength(0);
});

it('lehnt Pfadtraversierung, doppelte flache Namen und unbekannte Dateitypen ab', async () => {
  const unsafe = await zip([{ name: '../bericht.pdf', blob: new Blob([pdfBytes]) }]);
  const duplicate = await zip([
    { name: 'eins/bericht.pdf', blob: new Blob([pdfBytes]) },
    { name: 'zwei/BERICHT.PDF', blob: new Blob([pdfBytes]) },
  ]);
  const unsupported = await zip([{ name: 'programm.exe', blob: new Blob(['no']) }]);
  await expect(
    expandDocumentArchives([file(unsafe)], new AbortController().signal),
  ).rejects.toThrow();
  await expect(
    expandDocumentArchives([file(duplicate)], new AbortController().signal),
  ).rejects.toThrow(/doppelte Dateinamen/i);
  await expect(
    expandDocumentArchives([file(unsupported)], new AbortController().signal),
  ).rejects.toThrow(/Nicht unterstützter ZIP-Eintrag/i);
});

it('weist überschrittene Kompressionsverhältnisse und beschädigte CRCs zurück', async () => {
  const bomb = await zip([
    {
      name: 'gross.pdf',
      blob: new Blob(['A'.repeat(20_000)]),
      level: 9,
      compressionMethod: 8,
    },
  ]);
  await expect(expandDocumentArchives([file(bomb)], new AbortController().signal)).rejects.toThrow(
    /Kompressionsverhältnis/i,
  );

  const valid = await zip([{ name: 'bericht.pdf', blob: new Blob([pdfBytes]) }]);
  const bytes = new Uint8Array(await valid.arrayBuffer());
  const marker = new TextEncoder().encode('Demo content');
  const offset = bytes.findIndex((_, index) =>
    marker.every((value, part) => bytes[index + part] === value),
  );
  expect(offset).toBeGreaterThan(-1);
  bytes[offset] ^= 1;
  await expect(
    expandDocumentArchives([file(new Blob([bytes]))], new AbortController().signal),
  ).rejects.toThrow();
});

it('prüft übersprungene Metadaten strukturell, ohne ihre Nutzdaten zu extrahieren', async () => {
  const archive = await zip([
    { name: '__MACOSX/bericht.pdf', blob: new Blob(['Mac metadata']) },
    { name: 'bericht.pdf', blob: new Blob([pdfBytes]) },
  ]);
  const bytes = new Uint8Array(await archive.arrayBuffer());
  const marker = new TextEncoder().encode('Mac metadata');
  const offset = bytes.findIndex((_, index) =>
    marker.every((value, part) => bytes[index + part] === value),
  );
  expect(offset).toBeGreaterThan(-1);
  bytes[offset] ^= 1;
  // Skipped payload CRC is deliberately not checked; the real PDF remains byte-identical.
  const result = await expandDocumentArchives(
    [file(new Blob([bytes]))],
    new AbortController().signal,
  );
  expect(result.pdfs.map(({ name }) => name)).toEqual(['bericht.pdf']);
  expect(new Uint8Array(await result.pdfs[0].arrayBuffer())).toEqual(pdfBytes);
  const localName = new TextEncoder().encode('__MACOSX/bericht.pdf');
  const nameOffset = bytes.findIndex((_, index) =>
    localName.every((value, part) => bytes[index + part] === value),
  );
  expect(nameOffset).toBeGreaterThan(-1);
  bytes[nameOffset] ^= 1;
  await expect(
    expandDocumentArchives([file(new Blob([bytes]))], new AbortController().signal),
  ).rejects.toThrow();
});

it('lehnt ein Archiv mit ausschließlich übersprungenen Metadaten weiterhin ab', async () => {
  const archive = await zip([{ name: '__MACOSX/._bericht.pdf', blob: new Blob(['Mac metadata']) }]);
  await expect(
    expandDocumentArchives([file(archive)], new AbortController().signal),
  ).rejects.toThrow(/keine unterstützten PDF- oder Transkriptdateien/i);
});

it('begrenzt ZIP-Einträge auch über mehrere Archive hinweg', async () => {
  const archive = await zip([
    ...Array.from({ length: archiveLimits.entries - 1 }, (_, index) => ({
      name: `ordner${index}/`,
      blob: new Blob(),
      directory: true,
    })),
    { name: 'bericht.pdf', blob: new Blob([pdfBytes]) },
  ]);
  const second = await zip([{ name: 'zweiter.pdf', blob: new Blob([pdfBytes]) }]);
  const signal = new AbortController().signal;
  const result = await expandDocumentArchives([file(archive)], signal);
  expect(result.pdfs.map(({ name }) => name)).toEqual(['bericht.pdf']);
  await expect(
    expandDocumentArchives([file(archive), file(second, 'zwei.zip')], signal),
  ).rejects.toThrow(/Dateigrenze/);
});

it('prüft die gepackte ZIP-Gesamtgröße vor dem Öffnen eines Archivs', async () => {
  const first = new File(['invalid'], 'eins.zip');
  const second = new File(['invalid'], 'zwei.zip');
  // Simulate file sizes without allocating 100 MiB in a unit test.
  Object.defineProperty(first, 'size', { value: archiveLimits.zipBytes });
  Object.defineProperty(second, 'size', { value: 1 });
  await expect(
    expandDocumentArchives([first, second], new AbortController().signal),
  ).rejects.toThrow(/zusammen 100 MiB/);
});

it('schließt ZIP-Leser auch bei einem ungültigen Import wieder', async () => {
  const archive = await zip([{ name: 'bericht.pdf', blob: new Blob([pdfBytes]) }]);
  const reader = new ZipReader(new BlobReader(archive));
  await reader.getEntries();
  await reader.close();
  await expect(
    expandDocumentArchives([new File(['bad'], 'invalid.zip')], new AbortController().signal),
  ).rejects.toThrow();
});

it('reserviert Originalnamen und benennt kollidierende PDF- und Transkriptköpfe gemeinsam um', async () => {
  const first = new Blob([pdfBytes, 'first']);
  const second = new Blob([pdfBytes, 'second']);
  const third = new Blob([pdfBytes, 'third']);
  const inputs = [
    source('Ä.pdf', first, { ...transcript, pages: [{ page: 1, text: 'Erster Text' }] }),
    source('A\u0308.PDF', second, { ...transcript, pages: [{ page: 1, text: 'Zweiter Text' }] }),
    source('Ä_2.pdf', third),
  ];
  const { blob, renames } = await createDocumentArchive(inputs);
  expect(inputs.map(({ fileName }) => fileName)).toEqual(['Ä.pdf', 'A\u0308.PDF', 'Ä_2.pdf']);
  expect(renames).toEqual([{ original: 'A\u0308.PDF', exported: 'A\u0308_3.PDF' }]);
  const expanded = await expandDocumentArchives([file(blob)], new AbortController().signal);
  const expectedNames = ['Ä.pdf', 'A\u0308_3.PDF', 'Ä_2.pdf'];
  expect(expanded.pdfs.map(({ name }) => name)).toEqual(expectedNames);
  for (const [index, original] of [first, second, third].entries())
    expect(await expanded.pdfs[index].arrayBuffer()).toEqual(await original.arrayBuffer());
  const transcripts = await readTranscriptFile(expanded.transcripts[0]);
  expect(transcripts).toMatchObject([
    { fileName: expectedNames[0], pages: [{ page: 1, text: 'Erster Text' }] },
    { fileName: expectedNames[1], pages: [{ page: 1, text: 'Zweiter Text' }] },
  ]);
  const targetDocuments = expanded.pdfs.map((pdf, i): DocumentSummary => ({
    id: 'target-' + i,
    title: pdf.name,
    fileName: pdf.name,
    kind: 'Notiz',
    topicId: 'unassigned',
    date: null,
    pages: 1,
    source: { kind: 'pdf', blob: pdf },
  }));
  const target = documentReducer(
    { documents: targetDocuments, selected: [], anchor: null, undo: null, message: '' },
    { type: 'pending-add', entries: transcripts, tags: [] },
  );
  expect(target.pendingTranscripts).toEqual([]);
  expect(target.documents.map((doc) => doc.transcript?.pages[0].text)).toEqual([
    'Erster Text',
    'Zweiter Text',
    undefined,
  ]);
});

it('weist eine bereits anhand bekannter PDF-Größen zu große Auswahl ohne Download zurück', async () => {
  const read = vi.fn(async () => ({ pdf: new Blob([pdfBytes]) }));
  const sources = Array.from({ length: 5 }, (_, index) => ({
    fileName: `${index}.pdf`,
    pdfBytes: archiveLimits.pdfBytes,
    read,
  }));
  await expect(createDocumentArchive(sources)).rejects.toThrow(/100 MiB/);
  expect(read).not.toHaveBeenCalled();
});

it('startet nach Abbruch eines PDF-Lesevorgangs keine weitere Quelle', async () => {
  const controller = new AbortController();
  const next = vi.fn(async () => ({ pdf: new Blob([pdfBytes]) }));
  await expect(
    createDocumentArchive(
      [
        {
          fileName: 'eins.pdf',
          async read() {
            controller.abort();
            return { pdf: new Blob([pdfBytes]) };
          },
        },
        { fileName: 'zwei.pdf', read: next },
      ],
      controller.signal,
    ),
  ).rejects.toThrow();
  expect(next).not.toHaveBeenCalled();
  const { blob } = await createDocumentArchive([source('neu.pdf', new Blob([pdfBytes]))]);
  expect(blob.size).toBeGreaterThan(pdfBytes.byteLength);
});

it('exportiert stark komprimierbare Transkripte als Store und liest sie vollständig zurück', async () => {
  const pages = [{ page: 1, text: 'A'.repeat(20_000) }];
  const { blob } = await createDocumentArchive([
    source('Bericht.pdf', new Blob([pdfBytes]), { ...transcript, pages }),
  ]);
  const expanded = await expandDocumentArchives([file(blob)], new AbortController().signal);
  expect(await readTranscriptFile(expanded.transcripts[0])).toMatchObject([{ pages }]);
});

it('meldet Word, unbekannte Einträge und macOS-Metadaten mit Archivpfad im Bericht', async () => {
  const blob = await zip([
    { name: '__MACOSX/._A.pdf', blob: new Blob(['Metadaten']) },
    { name: 'ordner/', blob: new Blob(), directory: true },
    { name: 'ordner/Hinweis.docx', blob: new Blob(['Word']) },
    { name: 'ordner/unbekannt.bin', blob: new Blob(['unbekannt']) },
    { name: 'ordner/A.pdf', blob: new Blob([pdfBytes]) },
  ]);
  const result = await expandDocumentArchives(
    [file(blob), new File(['Word'], 'lose.doc')],
    new AbortController().signal,
    true,
  );
  expect(result.pdfs.map(({ name }) => name)).toEqual(['A.pdf']);
  expect(result.origins?.get(result.pdfs[0])).toEqual({
    source: 'import.zip',
    name: 'ordner/A.pdf',
  });
  expect(result.results).toEqual([
    expect.objectContaining({
      name: '__MACOSX/._A.pdf',
      status: 'skipped',
      reason: 'macOS-Metadaten.',
    }),
    expect.objectContaining({ name: 'ordner/', status: 'skipped' }),
    expect.objectContaining({
      name: 'ordner/Hinweis.docx',
      status: 'skipped',
      reason: expect.stringContaining('Word'),
    }),
    expect.objectContaining({
      name: 'ordner/unbekannt.bin',
      status: 'skipped',
      reason: expect.stringContaining('Dateityp'),
    }),
    expect.objectContaining({ source: 'import.zip', name: 'import.zip', status: 'success' }),
    expect.objectContaining({
      source: 'lose.doc',
      status: 'skipped',
      reason: expect.stringContaining('Word'),
    }),
  ]);
});

it('zählt lose PDFs und Archiv-PDFs für dieselbe Vorgangsgrenze', async () => {
  const blob = await zip([{ name: 'aus-zip.pdf', blob: new Blob([pdfBytes]) }]);
  const loose = Array.from(
    { length: archiveLimits.pdfs },
    (_, i) => new File([pdfBytes], i + '.pdf'),
  );
  await expect(
    expandDocumentArchives([...loose, file(blob)], new AbortController().signal, true),
  ).rejects.toThrow(/PDF-Dateigrenze/);
});

it('prüft das exakte UTF-8-Textbudget über lose Datei und ZIP gemeinsam', async () => {
  const signal = new AbortController().signal;
  const head = '# Archiv.pdf\n## Seite 1\nText\n';
  const loose = new File(['# Lose.pdf\n## Seite 1\n€'], 'lose.md');
  const paddingSize = archiveLimits.textBytes - loose.size - head.length - 1;
  const padding = '€'.repeat(Math.floor(paddingSize / 3)) + ' '.repeat(paddingSize % 3);
  const archive = async (tail: string) =>
    file(await zip([{ name: 'archiv.md', blob: new Blob([padding, '\n', head, tail]) }]));
  const expanded = await expandDocumentArchives([loose, await archive('')], signal, true);
  expect(expanded.transcripts.reduce((bytes, entry) => bytes + entry.size, 0)).toBe(
    archiveLimits.textBytes,
  );
  expect(await prepareTranscriptSources(expanded.transcripts, signal, true)).toEqual([
    expect.objectContaining({ entries: [expect.objectContaining({ fileName: 'Lose.pdf' })] }),
    expect.objectContaining({ entries: [expect.objectContaining({ fileName: 'Archiv.pdf' })] }),
  ]);
  await expect(expandDocumentArchives([loose, await archive('x')], signal, true)).rejects.toThrow(
    /zusammen 10 MiB/,
  );
  await expect(
    prepareTranscriptSources([...expanded.transcripts, new File(['x'], 'extra.txt')], signal),
  ).rejects.toThrow(/Gesamtgrenze/);
});

it('prüft UTF-8-Bytes und Seiten an den exakten Quelldateigrenzen', async () => {
  const head = '# Seite.pdf\n## Seite 1\n';
  const page = 'é'.repeat(archiveLimits.pageBytes / 2);
  const pad = ' '.repeat(archiveLimits.textBytes - archiveLimits.pageBytes - head.length - 1);
  expect(
    (await readTranscriptFile(new File([pad, '\n', head, page], 'exakt.md')))[0].pages[0].text,
  ).toBe(page);
  await expect(
    readTranscriptFile(new File([pad, '\n', head, page, 'x'], 'zu-gross.md')),
  ).rejects.toThrow(/Transkriptdatei zu groß/);
  await expect(readTranscriptFile(new File([head, page, 'x'], 'seite.md'))).rejects.toThrow(
    /Transkriptseite zu groß/,
  );

  const blocks = (count: number, prefix: string) =>
    Array.from(
      { length: count },
      (_, index) => `# ${prefix}-${index}.pdf\n## Seite 1\nText\n`,
    ).join('');
  const source = (count: number, prefix: string) =>
    new File([blocks(count, prefix)], `${prefix}.md`);
  expect(await readTranscriptFile(source(10_000, 'einzel'))).toHaveLength(10_000);
  await expect(readTranscriptFile(source(10_001, 'einzel'))).rejects.toThrow(
    /viele Transkriptseiten/,
  );
  const signal = new AbortController().signal;
  const exact = await prepareTranscriptSources([source(5_000, 'A'), source(5_000, 'B')], signal);
  expect(exact.map((entry) => ('entries' in entry ? entry.entries.length : 0))).toEqual([
    5_000, 5_000,
  ]);
  await expect(
    prepareTranscriptSources([source(5_000, 'A'), source(5_001, 'B')], signal),
  ).rejects.toThrow(/10\.000 Transkriptseiten/);
});

it('meldet eine ausschließlich unbekannte Auswahl ohne Extraktion beschädigter Nutzdaten', async () => {
  const marker = 'Unbekannter Payload für die CRC-Probe';
  const archive = await zip([{ name: 'unbekannt.bin', blob: new Blob([marker]) }]);
  const bytes = new Uint8Array(await archive.arrayBuffer());
  const offset = Buffer.from(bytes).indexOf(marker);
  expect(offset).toBeGreaterThan(-1);
  bytes[offset] ^= 1;
  const result = await expandDocumentArchives(
    [file(new Blob([bytes])), new File(['unbekannt'], 'lose.bin')],
    new AbortController().signal,
    true,
  );
  expect(result.pdfs).toEqual([]);
  expect(result.transcripts).toEqual([]);
  expect(result.results?.filter((row) => row.status === 'skipped')).toEqual([
    expect.objectContaining({ name: 'unbekannt.bin', reason: expect.stringContaining('Dateityp') }),
    expect.objectContaining({ name: 'lose.bin', reason: expect.stringContaining('Dateityp') }),
  ]);
});

it('unterscheidet ein gültiges Archiv mit unlesbarem Transkript von einem Strukturfehler', async () => {
  const blob = await zip([
    { name: 'lesbar.pdf', blob: new Blob([pdfBytes]) },
    { name: 'kaputt.txt', blob: new Blob(['ohne Dokumentkopf']) },
    { name: 'gut.md', blob: new Blob(['# lesbar.pdf\n## Seite 1\nText']) },
  ]);
  const signal = new AbortController().signal;
  const expanded = await expandDocumentArchives([file(blob)], signal, true);
  expect(expanded.pdfs.map(({ name }) => name)).toEqual(['lesbar.pdf']);
  const sources = await prepareTranscriptSources(expanded.transcripts, signal);
  expect(sources).toMatchObject([
    { file: { name: 'kaputt.txt' }, failure: expect.any(String) },
    { file: { name: 'gut.md' }, entries: [{ fileName: 'lesbar.pdf' }] },
  ]);
});

it('prüft das gepackte Limit über mehrere ZIP-Quellen vor der Extraktion', async () => {
  const zipFile = (name: string) => {
    const source = new File([], name);
    Object.defineProperty(source, 'size', { value: archiveLimits.zipBytes / 2 + 1 });
    return source;
  };
  await expect(
    expandDocumentArchives(
      [zipFile('a.zip'), zipFile('b.zip')],
      new AbortController().signal,
      true,
    ),
  ).rejects.toThrow(/zusammen 100 MiB/);
});

it('lehnt ein verschachteltes ZIP auch im Berichtsmodus strukturell ab', async () => {
  const nested = await zip([{ name: 'Innen.pdf', blob: new Blob([pdfBytes]) }]);
  const outer = await zip([
    { name: 'Aussen.pdf', blob: new Blob([pdfBytes]) },
    { name: 'ordner/innen.ZIP', blob: nested },
  ]);
  await expect(
    expandDocumentArchives([file(outer)], new AbortController().signal, true),
  ).rejects.toThrow(/Verschachtelte ZIP/);
});

it('bindet ZIP-Transkripte an die neu importierten PDFs statt an gleichnamige Bestandsdokumente', async () => {
  const { blob } = await createDocumentArchive([
    source('Bericht.pdf', new Blob([pdfBytes]), transcript),
  ]);
  const archive = file(blob);
  const expanded = await expandDocumentArchives([archive], new AbortController().signal, true);
  const entries = await readTranscriptFile(expanded.transcripts[0]);
  const entry = entries[0];
  const id = registerLocalTranscript(entry);
  const original: DocumentSummary = {
    id: 'old',
    title: 'Bericht',
    fileName: 'Bericht.pdf',
    topicId: 'unassigned',
    date: null,
    pages: 1,
    kind: 'Notiz',
    transcript: { edited: true, pages: [{ page: 1, text: 'Original' }] },
  };
  const imported: DocumentSummary = { ...original, id: 'new', transcript: null };
  const previous = { ...entry, sourceName: 'frueher.md' };
  const outcomes = [{ name: 'Bericht.pdf', status: 'success' as const, documentId: imported.id }];
  const target = archiveTargetId(expanded, expanded.transcripts[0], entry, outcomes);
  expect(target).toBe(imported.id);
  expect(
    archiveTargetId(expanded, new File([], 'Transkripte.md'), entry, outcomes),
  ).toBeUndefined();
  const differentArchive = {
    ...expanded,
    archiveMembers: new Map([
      [expanded.pdfs[0], new File([], archive.name)],
      [expanded.transcripts[0], archive],
    ]),
  };
  expect(
    archiveTargetId(differentArchive, expanded.transcripts[0], entry, outcomes),
  ).toBeUndefined();
  expect(
    archiveTargetId(expanded, expanded.transcripts[0], entry, [
      { ...outcomes[0], status: 'failed' },
    ]),
  ).toBeUndefined();
  const state = {
    documents: [original],
    pendingTranscripts: [previous],
    selected: [],
    anchor: null,
    undo: null,
    message: '',
  };
  const result = documentReducer(state, {
    type: 'import-batch',
    documents: [imported],
    entries,
    archiveTargets: new Map([[entry, target!]]),
    tags: [],
  });
  expect(result.documents[0]).toBe(original);
  expect(result.documents[1].transcript?.pages).toEqual(entry.pages);
  expect(result.pendingTranscripts).toEqual([previous]);
  expect(result.transcriptImportStatuses?.get(id)?.status).toBe('success');
  const invalid = { ...entry, pages: [{ page: 2, text: 'Zu viele Seiten' }] };
  const invalidResult = documentReducer(state, {
    type: 'import-batch',
    documents: [imported],
    entries: [invalid],
    archiveTargets: new Map([[invalid, imported.id]]),
    tags: [],
  });
  expect(invalidResult.documents[0]).toBe(original);
  expect(invalidResult.documents[1].transcript).toBeNull();
  expect(invalidResult.pendingTranscripts).toEqual([previous, invalid]);
});
