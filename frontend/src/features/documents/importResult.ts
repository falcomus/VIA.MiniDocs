import type { TranscriptImport } from './transcriptImport';
export type ImportStatus =
  | 'success'
  | 'warning'
  | 'pending'
  | 'failed'
  | 'skipped'
  | 'aborted'
  | 'unconfirmed'
  | 'not-started';

export interface ImportOutcome {
  readonly name: string;
  readonly status: ImportStatus;
  readonly reason?: string;
  readonly requestId?: string;
  readonly transcriptId?: string;
  readonly documentId?: string;
}

export interface ImportResult extends ImportOutcome {
  readonly source: string;
  readonly kind?: 'pdf' | 'transcript';
  readonly awaitingConfirmation?: boolean;
}

export function importSkipReason(name: string) {
  return /\.docx?$/i.test(name)
    ? 'Word-Dateien werden nicht importiert. Bitte als PDF exportieren.'
    : 'Dieser Dateityp wird nicht unterstützt.';
}

export type ResolveTranscriptImport = (
  id: string,
  status: ImportStatus,
  reason: string,
) => boolean | void;

export type ReportTranscriptImport = (file: File, outcomes: readonly ImportOutcome[]) => void;

export class ImportStructureError extends Error {
  constructor(
    readonly source: string,
    cause: unknown,
    readonly entries: readonly ImportResult[] = [],
  ) {
    super(cause instanceof Error ? cause.message : 'Das Archiv ist strukturell ungültig.', {
      cause,
    });
  }
}

const localTranscriptIds = new WeakMap<TranscriptImport, string>();

export function registerLocalTranscript(entry: TranscriptImport): string {
  const existing = localTranscriptIds.get(entry);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localTranscriptIds.set(entry, id);
  return id;
}

export function localTranscriptId(entry: TranscriptImport): string | undefined {
  return localTranscriptIds.get(entry);
}
