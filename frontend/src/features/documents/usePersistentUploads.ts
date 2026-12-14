import { useLocale } from '../localization/useLocale';
import type { MessageKey } from '../localization/messages';
import { operationText, operationLanguage } from '../localization/operationText';
import type { ImportOutcome } from './importResult';
import { useCallback, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { ApiError, errorMessage } from '../auth/api';
import type { ApiClient } from '../auth/api';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { importPdfs } from './pdfImport';
import {
  discoverUpload,
  forgetUpload,
  inspectUpload,
  isTerminalUpload,
  hasNotSentEvidence,
  markNotSent,
  markObserved,
  pendingUpload,
  rememberUpload,
  uploadScope,
  uploadStatusPath,
} from './uploadRecovery';

type DocumentItem = components['schemas']['DocumentItem'];
type UploadStatus = components['schemas']['UploadRequestStatus'];
const maximumUploadBytes = 25 * 1024 * 1024;
const pendingKey = 'operation.an_upload_is_still_being_checked_refresh_its_status_before_importing_again';
const unknownKey = 'operation.the_upload_status_is_unresolved_resolve_the_operation_first';
const pendingMessage = () => operationText(pendingKey);
const unknownMessage = () => operationText(unknownKey);

function uploadMessageKey(status: UploadStatus | null): MessageKey {
  if (!status || status.state === 'unknown') return unknownKey;
  if (status.state === 'failed')
    return 'operation.the_upload_was_not_sent_you_can_try_again';
  if (status.state === 'retired') return 'operation.the_previous_upload_request_id_can_no_longer_be_used';
  return pendingKey;
}

function uploadMessage(status: UploadStatus | null) {
  return operationText(uploadMessageKey(status));
}

// These codes describe this invocation only, not the history of the request ID.
function rejectionBeforeDispatch(failure: unknown) {
  return (
    failure instanceof ApiError &&
    ((failure.status === 503 &&
      ['upload_capacity_unavailable', 'upload_prerequisite_unavailable'].includes(failure.code)) ||
      (failure.status === 415 && failure.code === 'unsupported_media_type') ||
      (failure.status === 409 && failure.code === 'state_conflict'))
  );
}

async function persistImportPages(
  api: ApiClient,
  row: DocumentItem,
  pages: number | null,
  signal: AbortSignal,
  report: (failure: unknown, signal: AbortSignal) => void,
): Promise<{ reason: string; uncertain?: boolean } | null> {
  if (pages === null || !Number.isInteger(pages) || pages < 1 || pages > 100000)
    return { reason: operationText('operation.the_page_count_could_not_be_saved') };
  // Keep a value already established by another authorized path.
  if (row.document.pageCount !== null) return null;
  try {
    await api.request(
      `/api/v1/documents/${row.document.id}/page-count`,
      'PUT',
      { pageCount: pages, source: 'pdf_import' },
      { 'If-Match': row.etag },
      signal,
    );
    return null;
  } catch (failure) {
    if (signal.aborted) throw failure;
    if (failure instanceof ApiError && (failure.status === 401 || failure.code === 'forbidden'))
      report(failure, signal);
    const uncertain = !(failure instanceof ApiError) || failure.status >= 500;
    return {
      reason: operationText(uncertain ? 'operation.page_count_unconfirmed' : 'operation.page_count_unsaved', { detail: errorMessage(failure, operationLanguage()) }),
      uncertain,
    };
  }
}

interface UploadContext {
  api: ApiClient;
  userId: string;
  workspaceId: string;
  current: RefObject<AbortController | null>;
  topicId: string | undefined;
  run: <T>(mutate: (signal: AbortSignal) => Promise<T>) => Promise<T | null>;
  report: (failure: unknown, signal: AbortSignal) => void;
  refreshAfterRecovery: (signal: AbortSignal) => Promise<void>;
}

/** Owns persistent imports and read-only recovery, using the existing workspace write boundary. */
export function usePersistentUploads({
  api,
  userId,
  workspaceId,
  current,
  topicId,
  run,
  report,
  refreshAfterRecovery,
}: UploadContext) {
  const scopeKey = uploadScope(userId, workspaceId);
  const { t } = useLocale();
  const [recoveryError, setRecoveryError] = useState<MessageKey | ''>('');
  const importing = useRef<AbortSignal | null>(null);
  const recovering = useRef<{ signal: AbortSignal; task: Promise<boolean> } | null>(null);

  const reconcileStored = useCallback(
    (signal: AbortSignal, forImport = false): Promise<boolean> => {
      if (signal.aborted) return Promise.resolve(false);
      if (recovering.current?.signal === signal) return recovering.current.task;
      if (!forImport && importing.current === signal) return Promise.resolve(false);
      // Coalesce mount/revalidation and an import preflight within this authentication epoch.
      const task = Promise.resolve().then(async () => {
        try {
          signal.throwIfAborted();
          let id = pendingUpload(scopeKey);
          if (!id) {
            id = await discoverUpload(api, signal);
            signal.throwIfAborted();
            if (!id) {
              setRecoveryError('');
              return true;
            }
            rememberUpload(scopeKey, id);
          }
          setRecoveryError(pendingKey);
          const status = await inspectUpload(api, id, signal, undefined, () =>
            markObserved(scopeKey, id),
          );
          if (signal.aborted || pendingUpload(scopeKey) !== id) return false;
          if (status === 'not_found' && hasNotSentEvidence(scopeKey, id)) {
            forgetUpload(scopeKey, id);
            setRecoveryError('');
          } else if (status && status !== 'not_found' && isTerminalUpload(status)) {
            forgetUpload(scopeKey, id);
            setRecoveryError(status.state === 'completed' ? '' : uploadMessageKey(status));
            await refreshAfterRecovery(signal);
          } else setRecoveryError(uploadMessageKey(status === 'not_found' ? null : status));
          // A recovered operation never authorizes an automatic new import of the selected file.
          return false;
        } catch (failure) {
          if (!signal.aborted) {
            setRecoveryError(unknownKey);
            report(failure, signal);
          }
          return false;
        } finally {
          if (recovering.current?.signal === signal) recovering.current = null;
        }
      });
      recovering.current = { signal, task };
      return task;
    },
    [api, scopeKey, refreshAfterRecovery, report],
  );

  async function importFiles(files: readonly File[], stop?: AbortSignal) {
    const signal = current.current?.signal;
    if (!signal || signal.aborted || !topicId || importing.current === signal) return null;
    importing.current = signal;
    const errors: string[] = [];
    const outcomes: ImportOutcome[] = [];
    const finish = (blocked: boolean, messages = errors) => ({
      count,
      errors: messages,
      blocked,
      outcomes: [
        ...outcomes,
        ...files.slice(outcomes.length).map((file): ImportOutcome => ({
          name: file.name,
          status: stop?.aborted ? 'aborted' : 'not-started',
          reason: stop?.aborted
            ? operationText('operation.import_cancelled')
            : blocked
              ? operationText('operation.a_previous_upload_must_be_resolved')
              : operationText('operation.stopped'),
        })),
      ],
    });
    let count = 0;
    let processed = 0;
    try {
      if (pendingUpload(scopeKey)) return finish(true, [unknownMessage()]);
      const clear = await reconcileStored(signal, true);
      if (signal.aborted) return null;
      if (stop?.aborted) return finish(!clear);
      if (!clear || pendingUpload(scopeKey)) return finish(true, [pendingMessage()]);
      setRecoveryError('');
      for (const file of files) {
        if (signal.aborted) return null;
        if (stop?.aborted) break;
        processed++;
        if (file.size > maximumUploadBytes) {
          outcomes.push({ name: file.name, status: 'failed', reason: operationText('operation.pdf_larger_than_25_mib') });
          errors.push(operationText('operation.name_the_pdf_exceeds_25_mib', { name: file.name }));
          continue;
        }
        const parsed = await importPdfs([file]);
        if (signal.aborted) return null;
        if (stop?.aborted) break;
        errors.push(...parsed.errors);
        const imported = parsed.documents[0];
        if (!imported) {
          outcomes.push(...parsed.outcomes);
          continue;
        }
        const requestId = crypto.randomUUID();
        const outcome = (status: ImportOutcome['status'], reason?: string, documentId?: string) =>
          outcomes.push({ name: file.name, status, reason, requestId, documentId });
        const form = new FormData();
        form.append('metadata', JSON.stringify({ title: imported.title, kind: 'note', topicId }));
        form.append(
          'file',
          file.type === 'application/pdf' ? file : new Blob([file], { type: 'application/pdf' }),
          file.name,
        );
        const result = await run(async (writeSignal) => {
          if (stop?.aborted) return { kind: 'aborted' as const };
          // Write the correlation before any possible POST, never recover by sending the file again.
          rememberUpload(scopeKey, requestId);
          try {
            const response = await api.request<DocumentItem | UploadStatus>(
              '/api/v1/documents/uploads',
              'POST',
              form,
              { 'X-Request-ID': requestId },
              writeSignal,
            );
            if (response.response.status === 201 && 'document' in response.data) {
              const row = response.data;
              if (!row.document.id || !row.etag) throw new Error(operationText('operation.incomplete_upload_response'));
              forgetUpload(scopeKey, requestId);
              const pageError = stop?.aborted
                ? { reason: operationText('operation.the_page_count_was_not_sent_because_the_operation_was_cancelled') }
                : await persistImportPages(api, row, imported.pages, writeSignal, report);
              return { kind: 'completed' as const, pageError, documentId: row.document.id };
            }
            if (response.response.status === 202 && 'requestId' in response.data) {
              const location = response.response.headers.get('Location');
              if (
                response.data.requestId !== requestId ||
                (location !== null && location !== uploadStatusPath(requestId))
              )
                throw new Error(operationText('operation.upload_status_does_not_match'));
              return {
                kind: 'pending' as const,
                retryAfter: response.response.headers.get('Retry-After'),
                failure: undefined,
              };
            }
            throw new Error(operationText('operation.incomplete_upload_response'));
          } catch (failure) {
            if (!writeSignal.aborted && rejectionBeforeDispatch(failure))
              markNotSent(scopeKey, requestId);
            return { kind: 'pending' as const, retryAfter: undefined, failure };
          }
        });
        if (signal.aborted) return null;
        if (!result) {
          outcome(pendingUpload(scopeKey) ? 'unconfirmed' : 'not-started', unknownMessage());
          if (pendingUpload(scopeKey)) setRecoveryError(unknownKey);
          errors.push(operationText('operation.name_the_import_could_not_be_started_or_confirmed', { name: file.name }));
          break;
        }
        if (result.kind === 'aborted') {
          outcome('aborted');
          break;
        }
        if (result.kind === 'completed') {
          count++;
          outcome(
            result.pageError ? 'warning' : 'success',
            result.pageError?.reason,
            result.documentId,
          );
          if (result.pageError) errors.push(`${file.name}: ${result.pageError.reason}`);
          if (result.pageError?.uncertain) return finish(true);
          continue;
        }
        // Poll outside the write lock so independent metadata operations stay available.
        if (pendingUpload(scopeKey) !== requestId) return null;
        setRecoveryError(pendingKey);
        if (
          result.failure instanceof ApiError &&
          (result.failure.status === 401 || result.failure.status === 403)
        ) {
          // Authentication and CSRF middleware reject before the upload handler.
          if (
            ['authentication_required', 'antiforgery_invalid', 'forbidden'].includes(
              result.failure.code,
            )
          ) {
            forgetUpload(scopeKey, requestId);
            setRecoveryError('');
          }
          outcome(pendingUpload(scopeKey) ? 'unconfirmed' : 'failed', errorMessage(result.failure, operationLanguage()));
          report(result.failure, signal);
          errors.push(`${file.name}: ${errorMessage(result.failure, operationLanguage())}`);
          break;
        }
        let status: UploadStatus | 'not_found' | null;
        try {
          status = await inspectUpload(api, requestId, signal, result.retryAfter, () =>
            markObserved(scopeKey, requestId),
          );
        } catch (failure) {
          if (signal.aborted) return null;
          report(failure, signal);
          outcome('unconfirmed', unknownMessage());
          setRecoveryError(unknownKey);
          errors.push(`${file.name}: ${unknownMessage()}`);
          break;
        }
        if (signal.aborted || pendingUpload(scopeKey) !== requestId) return null;
        if (status === 'not_found' && hasNotSentEvidence(scopeKey, requestId)) {
          forgetUpload(scopeKey, requestId);
          setRecoveryError('');
          errors.push(
            operationText('operation.name_the_upload_could_not_be_started_try_again_later', { name: file.name }),
          );
          outcome('failed', operationText('operation.the_upload_was_not_sent'));
          // Do not immediately consume another upload slot for the rest of the batch.
          break;
        }
        if (!status || status === 'not_found' || !isTerminalUpload(status)) {
          const unresolved = status === 'not_found' ? null : status;
          outcome('unconfirmed', uploadMessage(unresolved));
          setRecoveryError(uploadMessageKey(unresolved));
          errors.push(`${file.name}: ${uploadMessage(unresolved)}`);
          break;
        }
        forgetUpload(scopeKey, requestId);
        setRecoveryError('');
        if (status.state === 'completed' && status.documentId) {
          count++;
          const id = status.documentId;
          if (stop?.aborted) {
            outcome(
              'warning',
              operationText('operation.upload_confirmed_the_page_count_was_not_sent_because_the_operation_was_cancelled'),
            );
            return finish(false);
          }
          const pages = await run(async (writeSignal) => {
            const { data } = await api.request<DocumentItem>(
              `/api/v1/documents/${id}`,
              'GET',
              undefined,
              undefined,
              writeSignal,
            );
            if (data.document.id !== id) throw new Error(operationText('operation.document_does_not_match'));
            return {
              error: stop?.aborted
                ? { reason: operationText('operation.the_page_count_was_not_sent_because_the_operation_was_cancelled') }
                : await persistImportPages(api, data, imported.pages, writeSignal, report),
            };
          });
          outcome(!pages || pages.error ? 'warning' : 'success', pages?.error?.reason, id);
          if (!pages || pages.error)
            errors.push(
              `${file.name}: ${pages?.error?.reason ?? operationText('operation.the_page_count_could_not_be_saved')}`,
            );
          if (!pages || pages.error?.uncertain) return finish(true);
        } else {
          outcome('failed', uploadMessage(status));
          errors.push(`${file.name}: ${uploadMessage(status)}`);
        }
        await refreshAfterRecovery(signal);
      }
    } catch (failure) {
      if (signal.aborted) return null;
      report(failure, signal);
      errors.push(errorMessage(failure, operationLanguage()));
    } finally {
      if (importing.current === signal) importing.current = null;
    }
    if (processed < files.length)
      errors.push(operationText('operation.count_more_pdf_files_were_not_started', { count: files.length - processed }));
    return finish(Boolean(pendingUpload(scopeKey)));
  }

  return { recoveryError: recoveryError ? t(recoveryError) : '', importFiles, reconcileStored };
}
