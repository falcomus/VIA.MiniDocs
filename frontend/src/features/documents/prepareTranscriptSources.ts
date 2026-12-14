import { operationText } from '../localization/operationText';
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
      operationText('operation.the_import_exceeds_the_total_limit_for_transcript_files_10_mib'),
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
          throw new RangeError(operationText('operation.invalid_pdf_filename_in_the_transcript'));
      }
    } catch (failure) {
      signal.throwIfAborted();
      sources.push({
        file,
        failure: failure instanceof Error ? failure.message : operationText('operation.transcript_unreadable'),
      });
      continue;
    }
    signal.throwIfAborted();
    for (const entry of entries) {
      const key = archiveNameKey(entry.fileName);
      if (uniqueNames && names.has(key))
        throw new RangeError(operationText('operation.several_transcript_blocks_reference_the_same_pdf_filename'));
      names.add(key);
      pageCount += entry.pages.length;
      if (pageCount > archiveLimits.pages)
        throw new RangeError(operationText('operation.the_import_contains_more_than_10_000_transcript_pages'));
    }
    sources.push({ file, entries });
  }
  return sources;
}
