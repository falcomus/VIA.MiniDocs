import { ZipReader, ZipWriter } from '@zip.js/zip.js';
import { archiveLimits } from '../src/features/documents/archivePolicy';
import { ImportStructureError } from '../src/features/documents/importResult';
import {
  createDocumentArchive,
  expandDocumentArchives,
  type ArchiveExportSource,
} from '../src/features/documents/documentArchive';

const MiB = 1024 * 1024;
const signal = () => new AbortController().signal;
let fixture: Blob | undefined;

function sources(sizes: readonly number[]): ArchiveExportSource[] {
  return sizes.map((size, index) => ({
    fileName: `Messprobe-${index + 1}.pdf`,
    pdfBytes: size,
    async read() {
      const bytes = new Uint8Array(size);
      bytes.set(new TextEncoder().encode('%PDF-1.7\n'));
      bytes[size - 1] = index;
      return { pdf: new Blob([bytes], { type: 'application/pdf' }) };
    },
  }));
}

export async function exportFixture(size: 'klein' | 'grenznah') {
  const started = performance.now();
  const sizes = size === 'klein' ? [32 * 1024] : [25 * MiB, 25 * MiB, 25 * MiB, 24 * MiB];
  fixture = (await createDocumentArchive(sources(sizes))).blob;
  return {
    pdfBytes: sizes.reduce((sum, item) => sum + item, 0),
    zipBytes: fixture.size,
    ms: performance.now() - started,
  };
}

export async function importFixture() {
  if (!fixture) throw new Error('Messarchiv fehlt');
  const started = performance.now();
  const input = new File([fixture], 'Messprobe.zip');
  const result = await expandDocumentArchives([input], signal(), true);
  return {
    zipBytes: input.size,
    pdfBytes: result.pdfs.reduce((sum, file) => sum + file.size, 0),
    pdfCount: result.pdfs.length,
    ms: performance.now() - started,
  };
}

async function rejection(operation: Promise<unknown>) {
  try {
    await operation;
  } catch (failure) {
    if (failure instanceof Error)
      return {
        name: failure.name,
        message: failure.message,
        structureSource: failure instanceof ImportStructureError ? failure.source : undefined,
      };
    throw failure;
  }
  throw new Error('Archivvorgang hätte scheitern müssen');
}

export async function checkLimitsAndCleanup() {
  if (!fixture) throw new Error('Messarchiv fehlt');
  const readerClose = ZipReader.prototype.close;
  const writerClose = ZipWriter.prototype.close;
  let closedReaders = 0;
  let writerCloseAttempts = 0;
  ZipReader.prototype.close = async function (...args) {
    await readerClose.apply(this, args);
    closedReaders++;
  };
  ZipWriter.prototype.close = async function (...args) {
    writerCloseAttempts++;
    return writerClose.apply(this, args);
  };
  try {
    const invalid = await rejection(
      expandDocumentArchives([new File(['defekt'], 'Defekt.zip')], signal(), true),
    );
    const oversized = new File([fixture, new Uint8Array(2 * MiB)], 'Zu-gross.zip');
    const oversizedImport = await rejection(expandDocumentArchives([oversized], signal(), true));
    const oversizedExport = await rejection(
      createDocumentArchive(
        sources([
          archiveLimits.pdfBytes,
          archiveLimits.pdfBytes,
          archiveLimits.pdfBytes,
          archiveLimits.pdfBytes,
          4096,
        ]),
      ),
    );

    const abortImport = new AbortController();
    const input = new File([fixture], 'Abbruch.zip');
    class AbortingSlice extends Blob {
      override async arrayBuffer() {
        const bytes = await super.arrayBuffer();
        abortImport.abort();
        return bytes;
      }
    }
    input.slice = (start, end, type) =>
      new AbortingSlice([Blob.prototype.slice.call(input, start, end, type)]);
    const importAbort = await rejection(expandDocumentArchives([input], abortImport.signal, true));

    const abortExport = new AbortController();
    const [first, second] = sources([4096, 4096]);
    const exportAbort = await rejection(
      createDocumentArchive(
        [
          first,
          {
            ...second,
            async read(remaining) {
              abortExport.abort();
              return second.read(remaining);
            },
          },
        ],
        abortExport.signal,
      ),
    );
    const readersAfterRejection = closedReaders;
    const writersAfterRejection = writerCloseAttempts;

    fixture = undefined;
    const retry = await exportFixture('klein');
    const restored = await importFixture();
    return {
      invalid,
      oversizedImport,
      oversizedExport,
      importAbort,
      exportAbort,
      oversizedBytes: oversized.size,
      readersAfterRejection,
      writersAfterRejection,
      retryBytes: retry.zipBytes,
      restored: restored.pdfCount,
    };
  } finally {
    fixture = undefined;
    ZipReader.prototype.close = readerClose;
    ZipWriter.prototype.close = writerClose;
  }
}

let resumeRead: (() => void) | undefined;
let closedRead: Promise<void> | undefined;

function checkpoint() {
  let resolve!: () => void;
  const promise = new Promise<void>((complete) => {
    resolve = complete;
  });
  return { promise, resolve };
}

export async function startPausedArchiveDrop() {
  const blob = (await createDocumentArchive(sources([4096]))).blob;
  const name = 'Vor-Reset.zip';
  const release = checkpoint();
  const entered = checkpoint();
  const closed = checkpoint();
  const slice = Blob.prototype.slice;
  const close = ZipReader.prototype.close;
  Blob.prototype.slice = function (...args) {
    const piece = slice.apply(this, args);
    if (!(this instanceof File) || this.name !== name) return piece;
    piece.arrayBuffer = async function () {
      entered.resolve();
      await release.promise;
      return Blob.prototype.arrayBuffer.call(this);
    };
    return piece;
  };
  ZipReader.prototype.close = async function (...args) {
    try {
      await close.apply(this, args);
    } finally {
      Blob.prototype.slice = slice;
      ZipReader.prototype.close = close;
      closed.resolve();
    }
  };
  resumeRead = release.resolve;
  closedRead = closed.promise;
  const data = new DataTransfer();
  data.items.add(new File([blob], name, { type: 'application/zip' }));
  window.dispatchEvent(
    new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }),
  );
  await entered.promise;
}

export async function finishPausedArchiveDrop() {
  resumeRead?.();
  await closedRead;
  resumeRead = undefined;
  closedRead = undefined;
}
