import { operationText } from '../localization/operationText';
import type { ImportOutcome } from './importResult';
import type { DocumentSummary } from './document.types';
import { readPdfPageCount } from '../pdf/pdfDocument';

/** Header and MIME checks are plausibility checks, not a full PDF parser. */
export async function importPdfs(
  files: readonly File[],
): Promise<{ documents: DocumentSummary[]; errors: string[]; outcomes: ImportOutcome[] }> {
  const documents: DocumentSummary[] = [];
  const errors: string[] = [];
  const outcomes: ImportOutcome[] = [];
  for (const file of files) {
    try {
      if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf'))
        throw new Error(operationText('operation.file_type_is_not_pdf'));
      const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
      if (String.fromCharCode(...header) !== '%PDF-') throw new Error(operationText('operation.invalid_pdf_signature'));
      const tail = new TextDecoder().decode(await file.slice(-2048).arrayBuffer());
      if (!tail.includes('%%EOF')) throw new Error(operationText('operation.pdf_end_marker_is_missing_or_unreadable'));
      const blob =
        file.type === 'application/pdf' ? file : new Blob([file], { type: 'application/pdf' });
      let pages: number;
      try {
        pages = await readPdfPageCount(blob);
      } catch {
        throw new Error(operationText('operation.the_pdf_is_damaged_encrypted_or_unreadable'));
      }
      const id = `pdf-${crypto.randomUUID()}`;
      documents.push({
        id,
        title: file.name.replace(/\.pdf$/i, ''),
        fileName: file.name,
        topicId: 'unassigned',
        date: null,
        pages,
        kind: 'Notiz',
        tagIds: [],
        transcript: null,
        source: { kind: 'pdf', blob },
      });
      outcomes.push({ name: file.name, status: 'success', documentId: id });
    } catch (error) {
      outcomes.push({
        name: file.name,
        status: 'failed',
        reason: error instanceof Error ? error.message : operationText('operation.the_file_could_not_be_read'),
      });
      errors.push(
        `${file.name}: ${error instanceof Error ? error.message : operationText('operation.the_file_could_not_be_read')}`,
      );
    }
  }
  return { documents, errors, outcomes };
}
