import { operationText } from '../localization/operationText';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiError, type ApiClient } from '../auth/api';
import type { ImportOutcome } from './importResult';

type Pending = components['schemas']['PendingTranscriptDto'];
const version = /^"[^"]+"$/;

/** Reuse D7's atomic assignment, with a unique-candidate guard for unpinned imports. */
export async function autoAssignPending(
  api: ApiClient,
  row: Pending,
  preferred: string | undefined,
  signal: AbortSignal,
  onAuthorizationFailure?: (failure: ApiError) => void,
): Promise<ImportOutcome & { stop?: boolean }> {
  const pending: ImportOutcome = { name: row.fileName, status: 'pending', transcriptId: row.id };
  const target =
    preferred ?? (row.candidateDocumentIds.length === 1 ? row.candidateDocumentIds[0] : undefined);
  if (!target || !row.candidateDocumentIds.includes(target))
    return {
      ...pending,
      reason: row.candidateDocumentIds.length
        ? operationText('operation.several_possible_pdfs_review_the_assignment')
        : operationText('operation.no_matching_pdf_available'),
    };
  if (row.status !== 'pending' || !version.test(row.etag))
    return { ...pending, reason: operationText('operation.the_import_version_is_not_confirmed') };
  let writing = false;
  try {
    const { data: transcript, response } = await api.request<
      components['schemas']['TranscriptDto']
    >(
      '/api/v1/documents/' + encodeURIComponent(target) + '/transcript',
      'GET',
      undefined,
      undefined,
      signal,
    );
    const etag = response.headers.get('ETag');
    if (transcript.present || !etag || !version.test(etag))
      return {
        ...pending,
        reason: transcript.present
          ? operationText('operation.the_pdf_already_contains_a_transcript')
          : operationText('operation.the_transcript_version_is_not_confirmed'),
      };
    signal.throwIfAborted();
    writing = true;
    const { data: assigned } = await api.request<components['schemas']['PendingAssignmentResult']>(
      '/api/v1/pending-transcripts/' + encodeURIComponent(row.id) + '/assign',
      'POST',
      { documentId: target, conflictAction: preferred ? 'cancel' : 'only_unique' },
      { 'If-Match': row.etag, 'X-Transcript-If-Match': etag },
      signal,
    );
    if (
      assigned.pending.status !== 'matched' ||
      assigned.pending.id !== row.id ||
      assigned.document.document.id !== target
    )
      throw new Error(operationText('operation.the_assignment_was_not_conclusively_confirmed'));
    return {
      ...pending,
      status: assigned.warnings.length ? 'warning' : 'success',
      reason: assigned.warnings.length
        ? operationText('operation.assigned_some_source_metadata_was_not_applied')
        : operationText('operation.automatically_assigned'),
    };
  } catch (failure) {
    if (failure instanceof ApiError && (failure.status === 401 || failure.status === 403))
      onAuthorizationFailure?.(failure);
    if (failure instanceof ApiError && [400, 404, 409, 412, 428].includes(failure.status))
      return {
        ...pending,
        reason: operationText('operation.the_pdf_assignment_or_version_has_changed_check_pending_imports'),
      };
    if (!writing)
      return { ...pending, reason: operationText('operation.the_assignment_could_not_be_checked'), stop: true };
    return {
      ...pending,
      status: 'unconfirmed',
      reason: operationText('operation.assignment_unconfirmed_check_pending_imports'),
      stop: true,
    };
  }
}
