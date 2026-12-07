import { archiveLimits, archiveNameKey, validateArchiveName } from './archivePolicy';
import { readTranscriptFile, type TranscriptImport } from './transcriptImport';

type PreparedTranscriptSource =
  { file: File; entries: readonly TranscriptImport[] } | { file: File; failure: string };

/** Check the whole selection before any write, while preserving readable files after a parse error. */
export async function prepareTranscriptSources(
  files: readonly File[],
  signal: AbortSignal,
  uniqueNames = false,
): Promise<PreparedTranscriptSource[]> {
  signal.throwIfAborted();
  if (
    files.length > archiveLimits.entries ||
    files.reduce((total, file) => total + file.size, 0) > archiveLimits.textBytes
  )
    throw new RangeError(
      'Der Import überschreitet die Gesamtgrenze für Transkriptdateien (10 MiB).',
    );

  const sources: PreparedTranscriptSource[] = [];
  const names = new Set<string>();
  let pageCount = 0;
  for (const file of files) {
    signal.throwIfAborted();
    let entries;
    try {
      entries = await readTranscriptFile(file);
      for (const entry of entries) {
        if (
          validateArchiveName(entry.fileName) !== entry.fileName ||
          !/\.pdf$/i.test(entry.fileName)
        )
          throw new RangeError('Ungültiger PDF-Dateiname im Transkript.');
      }
    } catch (failure) {
      signal.throwIfAborted();
      sources.push({
        file,
        failure: failure instanceof Error ? failure.message : 'Transkript nicht lesbar.',
      });
      continue;
    }
    signal.throwIfAborted();
    for (const entry of entries) {
      const key = archiveNameKey(entry.fileName);
      if (uniqueNames && names.has(key))
        throw new RangeError('Mehrere Transkriptblöcke verweisen auf denselben PDF-Dateinamen.');
      names.add(key);
      pageCount += entry.pages.length;
      if (pageCount > archiveLimits.pages)
        throw new RangeError('Der Import enthält mehr als 10.000 Transkriptseiten.');
    }
    sources.push({ file, entries });
  }
  return sources;
}
