import {
  ImportStructureError,
  importSkipReason,
  type ImportResult,
  type ImportOutcome,
} from './importResult';
import { BlobReader, ZipReader, ZipWriter } from '@zip.js/zip.js';
import type { Entry, FileEntry } from '@zip.js/zip.js';
import {
  archiveLimits,
  archiveNameKey,
  isArchiveMetadataPath,
  validateArchiveName,
} from './archivePolicy';
import { isTranscriptFile, readTranscriptFile } from './transcriptImport';
import type { TranscriptImport } from './transcriptImport';
import { serializeTranscripts } from './transcriptExport';

export interface ArchiveExportSource {
  readonly fileName: string;
  readonly pdfBytes?: number;
  read(maxPdfBytes: number): Promise<{ pdf: Blob; transcript?: TranscriptImport }>;
}

export interface ArchiveExportResult {
  readonly blob: Blob;
  readonly renames: readonly { original: string; exported: string }[];
}

export interface ArchiveImport {
  readonly origins?: ReadonlyMap<File, { source: string; name: string }>;
  readonly archiveMembers?: ReadonlyMap<File, File>;
  readonly results?: readonly ImportResult[];
  readonly pdfs: readonly File[];
  readonly transcripts: readonly File[];
}

/** Only a confirmed PDF from the exact same input archive can be a scoped target. */
export function archiveTargetId(
  expanded: ArchiveImport,
  transcriptFile: File,
  entry: TranscriptImport,
  outcomes: readonly ImportOutcome[],
): string | undefined {
  const archive = expanded.archiveMembers?.get(transcriptFile);
  if (!archive) return undefined;
  const indices = expanded.pdfs.flatMap((pdf, index) =>
    expanded.archiveMembers?.get(pdf) === archive &&
    archiveNameKey(pdf.name) === archiveNameKey(entry.fileName)
      ? [index]
      : [],
  );
  if (indices.length !== 1) return undefined;
  const index = indices[0];
  const outcome = outcomes[index];
  return outcome?.name === expanded.pdfs[index].name &&
    (outcome.status === 'success' || outcome.status === 'warning')
    ? outcome.documentId
    : undefined;
}

let activeArchiveJob = false;

async function withArchiveJob<T>(operation: () => Promise<T>): Promise<T> {
  if (activeArchiveJob) throw new Error('Ein Archivvorgang läuft bereits.');
  activeArchiveJob = true;
  try {
    return await operation();
  } finally {
    activeArchiveJob = false;
  }
}

function abortIfNeeded(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Abgebrochen', 'AbortError');
}

function safeArchiveOutputName(fileName: string): string {
  const base = validateArchiveName(fileName);
  if (base !== fileName || !/\.pdf$/i.test(base) || isArchiveMetadataPath(base))
    throw new RangeError('Der PDF-Dateiname kann nicht sicher archiviert werden.');
  return base;
}

/** Reserve original names first so a generated suffix never takes another document's name. */
function planExportNames(sources: readonly ArchiveExportSource[]): string[] {
  const originals = sources.map(({ fileName }) => safeArchiveOutputName(fileName));
  const reserved = new Set(originals.map(archiveNameKey));
  const used = new Set<string>();
  return originals.map((original) => {
    let name = original;
    if (used.has(archiveNameKey(name))) {
      const stem = [...original.slice(0, -4)];
      const extension = original.slice(-4);
      for (let index = 2; ; index++) {
        const suffix = `_${index}${extension}`;
        name = `${stem.slice(0, archiveLimits.nameCodePoints - suffix.length).join('')}${suffix}`;
        const key = archiveNameKey(name);
        if (!reserved.has(key) && !used.has(key)) break;
      }
    }
    used.add(archiveNameKey(name));
    return name;
  });
}

/** Builds one bounded ZIP, reading and writing only one PDF source at a time. */
export function createDocumentArchive(
  sources: readonly ArchiveExportSource[],
  signal?: AbortSignal,
): Promise<ArchiveExportResult> {
  return withArchiveJob(async () => {
    abortIfNeeded(signal);
    if (!sources.length || sources.length > archiveLimits.pdfs)
      throw new RangeError('Die Auswahl enthält zu viele PDF-Dateien.');
    const names = planExportNames(sources);
    const renames = sources.flatMap(({ fileName }, index) =>
      fileName === names[index] ? [] : [{ original: fileName, exported: names[index] }],
    );
    let knownBytes = 0;
    for (const source of sources) {
      if (source.pdfBytes === undefined) continue;
      if (
        !Number.isSafeInteger(source.pdfBytes) ||
        source.pdfBytes < 0 ||
        source.pdfBytes > archiveLimits.pdfBytes
      )
        throw new RangeError(`${source.fileName}: Ungültige PDF-Größe oder mehr als 25 MiB.`);
      knownBytes += source.pdfBytes;
    }
    if (knownBytes > archiveLimits.zipBytes)
      throw new RangeError('Das ZIP-Archiv überschreitet 100 MiB.');

    const transcriptInputs: TranscriptImport[] = [];
    const encoder = new TextEncoder();
    let transcriptBytes = 0;
    let transcriptPages = 0;
    let totalBytes = 0;
    const chunks: BlobPart[] = [];
    let outputBytes = 0;
    const sink = new WritableStream<Uint8Array>({
      write(chunk) {
        abortIfNeeded(signal);
        outputBytes += chunk.byteLength;
        if (outputBytes > archiveLimits.zipBytes)
          throw new RangeError('Das ZIP-Archiv überschreitet 100 MiB.');
        chunks.push(chunk.slice().buffer as ArrayBuffer);
      },
    });
    const writer = new ZipWriter(sink, { level: 0, useUnicodeFileNames: true });
    try {
      for (const [index, source] of sources.entries()) {
        abortIfNeeded(signal);
        // Store compression makes the remaining ZIP budget a hard upper bound for raw PDF bytes.
        const remaining = Math.min(
          archiveLimits.pdfBytes,
          archiveLimits.zipBytes - Math.max(outputBytes, totalBytes) - transcriptBytes,
          archiveLimits.uncompressedBytes - totalBytes,
        );
        if (remaining <= 0 || (source.pdfBytes !== undefined && source.pdfBytes > remaining))
          throw new RangeError('Das ZIP-Archiv überschreitet die Gesamtgrößengrenze.');
        const { pdf, transcript } = await source.read(remaining);
        abortIfNeeded(signal);
        const fileName = names[index];
        if (pdf.size > remaining)
          throw new RangeError(`${fileName}: Die PDF-Datei überschreitet das verbleibende Limit.`);
        totalBytes += pdf.size;
        if (transcript) {
          const values = [fileName, ...Object.values(transcript.meta)];
          for (const value of values) {
            if (value !== null) transcriptBytes += encoder.encode(value).byteLength;
          }
          for (const page of transcript.pages) {
            transcriptPages++;
            const size = encoder.encode(page.text).byteLength;
            if (size > archiveLimits.pageBytes) throw new RangeError('Transkriptseite zu groß.');
            transcriptBytes += size;
            if (transcriptPages > archiveLimits.pages || transcriptBytes > archiveLimits.textBytes)
              throw new RangeError('Der Transkriptexport überschreitet die Gesamtgrenze.');
          }
          if (transcriptBytes > archiveLimits.textBytes)
            throw new RangeError('Der Transkriptexport überschreitet 10 MiB.');
          transcriptInputs.push({ ...transcript, fileName });
        }
        await writer.add(fileName, new BlobReader(pdf), { level: 0, signal });
      }
      abortIfNeeded(signal);
      const transcriptText = serializeTranscripts(transcriptInputs).text;
      const transcriptBlob = new Blob([transcriptText]);
      if (
        totalBytes + transcriptBlob.size > archiveLimits.uncompressedBytes ||
        outputBytes + transcriptBlob.size > archiveLimits.zipBytes
      )
        throw new RangeError('Das ZIP-Archiv überschreitet die Gesamtgrößengrenze.');
      await writer.add('Transkripte.md', new BlobReader(transcriptBlob), { level: 0, signal });
      await writer.close();
      abortIfNeeded(signal);
      return { blob: new Blob(chunks, { type: 'application/zip' }), renames };
    } catch (failure) {
      await writer.close().catch(() => undefined);
      throw failure;
    }
  });
}

function fileEntry(entry: Entry): FileEntry {
  const candidate = entry as FileEntry;
  if (typeof candidate.getData !== 'function')
    throw new Error('ZIP-Eintrag kann nicht sicher geprüft werden.');
  return candidate;
}

function compressionRatio(entry: Entry): number {
  if (entry.compressedSize === 0) return entry.uncompressedSize === 0 ? 1 : Infinity;
  return entry.uncompressedSize / entry.compressedSize;
}

function validateEntry(entry: Entry): { readonly baseName: string; readonly skipped: boolean } {
  const baseName = validateArchiveName(entry.filename);
  if (entry.symlink || entry.encrypted || entry.diskNumberStart !== 0)
    throw new RangeError(
      'Verschlüsselte, verknüpfte oder mehrteilige ZIP-Einträge sind nicht zulässig.',
    );
  if (entry.compressionMethod !== 0 && entry.compressionMethod !== 8)
    throw new RangeError('Die ZIP-Datei verwendet ein nicht unterstütztes Kompressionsverfahren.');
  if (
    !Number.isSafeInteger(entry.compressedSize) ||
    !Number.isSafeInteger(entry.uncompressedSize) ||
    entry.compressedSize < 0 ||
    entry.uncompressedSize < 0
  )
    throw new RangeError('Ein ZIP-Eintrag überschreitet ein Sicherheitslimit.');
  if (compressionRatio(entry) > archiveLimits.compressionRatio)
    throw new RangeError('Ein ZIP-Eintrag überschreitet das Kompressionsverhältnis.');
  if (entry.directory && (entry.uncompressedSize !== 0 || entry.compressedSize !== 0))
    throw new RangeError('Ein ZIP-Verzeichnis enthält unerwartete Daten.');
  return { baseName, skipped: isArchiveMetadataPath(entry.filename) };
}

async function verifyLocalHeader(entry: Entry, signal: AbortSignal): Promise<void> {
  abortIfNeeded(signal);
  await fileEntry(entry).getData(new WritableStream<Uint8Array>({ write() {} }), {
    strictness: 'strict',
    checkLocalDirectory: true,
    checkLocalFilename: true,
    checkOverlappingEntryOnly: true,
    signal,
  });
  if (entry.warnings?.length)
    throw new RangeError('Ein ZIP-Eintrag besitzt einen widersprüchlichen lokalen Header.');
}

async function extractEntry(entry: Entry, signal: AbortSignal): Promise<Blob> {
  const chunks: BlobPart[] = [];
  let bytes = 0;
  const writer = new WritableStream<Uint8Array>({
    write(chunk) {
      abortIfNeeded(signal);
      bytes += chunk.byteLength;
      if (bytes > entry.uncompressedSize)
        throw new RangeError('Ein ZIP-Eintrag überschreitet seine deklarierte Größe.');
      chunks.push(chunk.slice().buffer as ArrayBuffer);
    },
  });
  await fileEntry(entry).getData(writer, {
    strictness: 'strict',
    checkLocalDirectory: true,
    checkLocalFilename: true,
    checkOverlappingEntry: true,
    checkCrc32: true,
    signal,
  });
  if (bytes !== entry.uncompressedSize || entry.warnings?.length)
    throw new RangeError('ZIP-Eintrag ist unvollständig oder fehlerhaft.');
  return new Blob(chunks);
}

/** Validates every archive structure before returning any extracted file to the import flow. */
export function expandDocumentArchives(
  inputFiles: readonly File[],
  signal: AbortSignal,
  reporting = false,
): Promise<ArchiveImport> {
  return withArchiveJob(async () => {
    abortIfNeeded(signal);
    if (inputFiles.length > archiveLimits.entries)
      throw new RangeError('Der Import überschreitet die Dateigrenze.');
    let packedBytes = 0;
    for (const file of inputFiles) {
      if (!/\.zip$/i.test(file.name)) continue;
      packedBytes += file.size;
      if (!file.size || packedBytes > archiveLimits.zipBytes)
        throw new RangeError('Die ZIP-Archive überschreiten zusammen 100 MiB oder sind leer.');
    }
    const origins = new Map<File, { source: string; name: string }>();
    const archiveMembers = new Map<File, File>();
    const results: ImportResult[] = [];
    const pdfs: File[] = [];
    const transcripts: File[] = [];
    const outputNames = new Set<string>();
    let entryCount = 0;
    let pdfCount = 0;
    let totalUncompressed = 0;
    let totalTranscriptBytes = 0;
    let totalPages = 0;
    const transcriptNames = new Set<string>();

    const countTranscriptBlocks = (parsed: readonly TranscriptImport[]) => {
      for (const item of parsed) {
        const baseName = validateArchiveName(item.fileName);
        if (baseName !== item.fileName || !/\.pdf$/i.test(baseName))
          throw new RangeError('Ungültiger PDF-Dateiname im Transkript.');
        const key = archiveNameKey(item.fileName);
        if (transcriptNames.has(key))
          throw new RangeError('Mehrere Transkriptdateien verweisen auf denselben PDF-Dateinamen.');
        transcriptNames.add(key);
      }
    };

    const append = (
      file: File,
      kind: 'pdf' | 'transcript',
      countsEntry = true,
      countsBytes = true,
    ) => {
      const key = archiveNameKey(file.name);
      if (outputNames.has(key)) throw new RangeError('Der Import enthält doppelte Dateinamen.');
      outputNames.add(key);
      if (countsBytes) totalUncompressed += file.size;
      if (countsEntry) entryCount++;
      if (entryCount > archiveLimits.entries || totalUncompressed > archiveLimits.uncompressedBytes)
        throw new RangeError('Der Import überschreitet die Datei- oder Gesamtgrößengrenze.');
      if (kind === 'pdf') {
        if (++pdfCount > archiveLimits.pdfs || file.size > archiveLimits.pdfBytes)
          throw new RangeError('Der Import überschreitet die PDF-Dateigrenze.');
        pdfs.push(file);
      } else {
        if (countsBytes) totalTranscriptBytes += file.size;
        if (totalTranscriptBytes > archiveLimits.textBytes)
          throw new RangeError('Transkripte überschreiten zusammen 10 MiB.');
        transcripts.push(file);
      }
    };

    for (const file of inputFiles) {
      abortIfNeeded(signal);
      if (/\.zip$/i.test(file.name)) {
        const reader = new ZipReader(new BlobReader(file), {
          strictness: 'strict',
          filenameValidation: 'strict',
          extractPrependedData: true,
          extractAppendedData: true,
          signal,
        });
        const discovered = new Set<string>();
        try {
          const planned: {
            readonly entry: Entry;
            readonly name: string;
            readonly skipped: boolean;
          }[] = [];
          const paths = new Set<string>();
          const baseNames = new Set<string>();
          let archiveCompressedBytes = 0;
          let archiveUncompressedBytes = 0;
          let archivePdfCount = 0;
          let archiveTranscriptBytes = 0;
          let archiveTranscriptCount = 0;
          const pathKinds = new Map<string, boolean>();
          for await (const entry of reader.getEntriesGenerator({
            strictness: 'strict',
            filenameValidation: 'strict',
          })) {
            abortIfNeeded(signal);
            if (++entryCount > archiveLimits.entries)
              throw new RangeError('Der Import überschreitet die Dateigrenze.');
            const { baseName, skipped } = validateEntry(entry);
            if (reporting) discovered.add(entry.filename);
            const normalizedPath = archiveNameKey(entry.filename);
            if (paths.has(normalizedPath))
              throw new RangeError('Das ZIP-Archiv enthält doppelte Pfade.');
            paths.add(normalizedPath);
            archiveCompressedBytes += entry.compressedSize;
            archiveUncompressedBytes += entry.uncompressedSize;
            if (archiveCompressedBytes > archiveLimits.zipBytes)
              throw new RangeError('Die komprimierten ZIP-Einträge überschreiten 100 MiB.');
            if (archiveUncompressedBytes + totalUncompressed > archiveLimits.uncompressedBytes)
              throw new RangeError('Der Import überschreitet 200 MiB entpackte Daten.');
            const segments = normalizedPath.split('/').filter(Boolean);
            for (let index = 1; index < segments.length; index++) {
              if (pathKinds.get(segments.slice(0, index).join('/')) === false)
                throw new RangeError('Ein ZIP-Dateipfad kollidiert mit einem Verzeichnis.');
            }
            const pathKey = normalizedPath.replace(/\/$/, '');
            const existingKind = pathKinds.get(pathKey);
            if (existingKind !== undefined && existingKind !== entry.directory)
              throw new RangeError(
                'Ein ZIP-Pfad wird zugleich als Datei und Verzeichnis verwendet.',
              );
            if (
              !entry.directory &&
              [...pathKinds.keys()].some((path) => path.startsWith(`${pathKey}/`))
            )
              throw new RangeError('Ein ZIP-Dateipfad enthält bereits ein Unterverzeichnis.');
            pathKinds.set(pathKey, entry.directory);
            if (entry.directory) {
              planned.push({ entry, name: baseName, skipped: true });
              continue;
            }
            if (!skipped && /\.zip$/i.test(baseName))
              throw new RangeError('Verschachtelte ZIP-Archive sind nicht zulässig.');
            const normalizedBase = archiveNameKey(baseName);
            if (!skipped) {
              if (baseNames.has(normalizedBase))
                throw new RangeError('Das ZIP-Archiv enthält doppelte Dateinamen.');
              baseNames.add(normalizedBase);
              if (/\.pdf$/i.test(baseName)) {
                if (
                  entry.uncompressedSize > archiveLimits.pdfBytes ||
                  ++archivePdfCount + pdfCount > archiveLimits.pdfs
                )
                  throw new RangeError('Der Import überschreitet die PDF-Dateigrenze.');
              } else if (/\.(md|markdown|txt)$/i.test(baseName)) {
                if (entry.uncompressedSize > archiveLimits.textBytes)
                  throw new RangeError('Ein Transkript überschreitet 10 MiB.');
                archiveTranscriptBytes += entry.uncompressedSize;
                archiveTranscriptCount++;
                if (archiveTranscriptBytes + totalTranscriptBytes > archiveLimits.textBytes)
                  throw new RangeError('Transkripte überschreiten zusammen 10 MiB.');
              } else {
                if (!reporting)
                  throw new RangeError(`Nicht unterstützter ZIP-Eintrag: ${baseName}`);
              }
            }
            planned.push({ entry, name: baseName, skipped });
          }
          if (
            !planned.length ||
            reader.warnings?.length ||
            reader.prependedData?.byteLength ||
            reader.appendedData?.byteLength
          )
            throw new RangeError('Das ZIP-Archiv ist leer oder strukturell nicht eindeutig.');
          // Validate every local header and its overlap before extracting any content.
          for (const { entry } of planned) await verifyLocalHeader(entry, signal);
          const extracted: { readonly name: string; readonly path: string; readonly blob: Blob }[] =
            [];
          for (const item of planned) {
            abortIfNeeded(signal);
            // Metadata is structurally validated above, never decompressed or CRC-checked.
            if (
              item.entry.directory ||
              item.skipped ||
              !/\.(pdf|md|markdown|txt)$/i.test(item.name)
            ) {
              if (reporting)
                results.push({
                  source: file.name,
                  name: item.entry.filename,
                  status: 'skipped',
                  reason: item.entry.directory
                    ? 'Verzeichnis.'
                    : item.skipped
                      ? 'macOS-Metadaten.'
                      : importSkipReason(item.name),
                });
              continue;
            }
            const blob = await extractEntry(item.entry, signal);
            extracted.push({ name: item.name, path: item.entry.filename, blob });
          }
          for (const item of extracted) {
            if (item.name === 'Transkripte.md' && item.blob.size === 0) {
              if (reporting)
                results.push({
                  source: file.name,
                  name: item.path,
                  status: 'skipped',
                  reason: 'Leere Begleitdatei.',
                });
              continue;
            }
            const output = new File([item.blob], item.name, { lastModified: Date.now() });
            origins.set(output, { source: file.name, name: item.path });
            archiveMembers.set(output, file);
            if (/\.pdf$/i.test(item.name)) append(output, 'pdf', false, false);
            else append(output, 'transcript', false, false);
          }
          if (reporting)
            results.push({
              source: file.name,
              name: file.name,
              status: 'success',
              reason: 'ZIP-Struktur geprüft. Dateiergebnisse stehen bei den Einträgen.',
            });
          totalUncompressed += archiveUncompressedBytes;
          totalTranscriptBytes += archiveTranscriptBytes;
          if (archiveTranscriptCount && !reporting) {
            const texts = await Promise.all(
              extracted
                .filter(
                  (item) =>
                    /\.(md|markdown|txt)$/i.test(item.name) &&
                    !(item.name === 'Transkripte.md' && item.blob.size === 0),
                )
                .map(async (item) => {
                  const file = new File([item.blob], item.name);
                  const parsed = await readTranscriptFile(file);
                  countTranscriptBlocks(parsed);
                  totalPages += parsed.reduce((sum, block) => sum + block.pages.length, 0);
                  return parsed;
                }),
            );
            if (totalPages > archiveLimits.pages)
              throw new RangeError('Der Import enthält mehr als 10.000 Transkriptseiten.');
            if (texts.length && texts.flat().length === 0)
              throw new RangeError('Das Transkriptarchiv enthält keine lesbaren Transkriptblöcke.');
          }
        } catch (failure) {
          if (!reporting || signal.aborted) throw failure;
          const known = [
            ...results,
            ...[...pdfs, ...transcripts].map((output): ImportResult => ({
              ...(origins.get(output) ?? { source: output.name, name: output.name }),
              status: 'not-started',
            })),
          ];
          throw new ImportStructureError(file.name, failure, [
            ...known,
            ...[...discovered]
              .filter((name) => !known.some((row) => row.source === file.name && row.name === name))
              .map((name): ImportResult => ({ source: file.name, name, status: 'not-started' })),
          ]);
        } finally {
          await reader.close();
        }
      } else if (/\.pdf$/i.test(file.name)) {
        if (file.size > archiveLimits.pdfBytes)
          throw new RangeError(`${file.name}: PDF größer als 25 MiB.`);
        append(file, 'pdf');
      } else if (isTranscriptFile(file)) {
        if (file.size > archiveLimits.textBytes)
          throw new RangeError(`${file.name}: Transkript größer als 10 MiB.`);
        if (!reporting) {
          const parsed = await readTranscriptFile(file);
          countTranscriptBlocks(parsed);
          totalPages += parsed.reduce((sum, block) => sum + block.pages.length, 0);
        }
        if (totalPages > archiveLimits.pages)
          throw new RangeError('Der Import enthält zu viele Transkriptseiten.');
        append(file, 'transcript');
      } else if (reporting) {
        if (
          ++entryCount > archiveLimits.entries ||
          (totalUncompressed += file.size) > archiveLimits.uncompressedBytes
        )
          throw new RangeError('Der Import überschreitet die Datei- oder Gesamtgrößengrenze.');
        results.push({
          source: file.name,
          name: file.name,
          status: 'skipped',
          reason: isArchiveMetadataPath(file.name)
            ? 'macOS-Metadaten.'
            : importSkipReason(file.name),
        });
      } else {
        throw new RangeError(`${file.name}: Nur PDF-, Text- und ZIP-Dateien werden unterstützt.`);
      }
    }
    abortIfNeeded(signal);
    if (!reporting && !pdfs.length && !transcripts.length)
      throw new RangeError('Der Import enthält keine unterstützten PDF- oder Transkriptdateien.');
    return reporting
      ? { pdfs, transcripts, origins, archiveMembers, results }
      : { pdfs, transcripts };
  });
}
