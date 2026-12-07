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
        ? 'Mehrere mögliche PDFs. Bitte prüfe die Zuordnung.'
        : 'Kein passendes PDF verfügbar.',
    };
  if (row.status !== 'pending' || !version.test(row.etag))
    return { ...pending, reason: 'Die Version des Imports ist nicht bestätigt.' };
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
          ? 'Das PDF enthält bereits ein Transkript.'
          : 'Die Transkriptversion ist nicht bestätigt.',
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
      throw new Error('Die Zuordnung wurde nicht eindeutig bestätigt.');
    return {
      ...pending,
      status: assigned.warnings.length ? 'warning' : 'success',
      reason: assigned.warnings.length
        ? 'Zugeordnet. Einzelne Quellmetadaten wurden nicht übernommen.'
        : 'Automatisch zugeordnet.',
    };
  } catch (failure) {
    if (failure instanceof ApiError && (failure.status === 401 || failure.status === 403))
      onAuthorizationFailure?.(failure);
    if (failure instanceof ApiError && [400, 404, 409, 412, 428].includes(failure.status))
      return {
        ...pending,
        reason: 'PDF, Zuordnung oder Version hat sich geändert. Bitte prüfe den Importeingang.',
      };
    if (!writing)
      return { ...pending, reason: 'Die Zuordnung konnte nicht geprüft werden.', stop: true };
    return {
      ...pending,
      status: 'unconfirmed',
      reason: 'Zuordnung unbestätigt. Bitte prüfe den Importeingang.',
      stop: true,
    };
  }
}
