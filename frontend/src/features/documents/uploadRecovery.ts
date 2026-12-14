import { operationText } from '../localization/operationText';
import { ApiError } from '../auth/api';
import type { ApiClient } from '../auth/api';
import type { components } from '../../../../backend/contracts/fixture.generated';

type UploadStatus = components['schemas']['UploadRequestStatus'];
const storageKey = 'minidocs-upload-recovery-v1';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PendingUpload {
  scope: string;
  requestId: string;
  evidence?: 'not_sent' | 'observed';
}

export function uploadScope(userId: string, workspaceId: string): string {
  return JSON.stringify([userId, workspaceId]);
}

function read(): PendingUpload | null {
  const raw = sessionStorage.getItem(storageKey);
  if (raw === null) return null;
  const value: unknown = JSON.parse(raw);
  if (
    typeof value !== 'object' ||
    value === null ||
    !('scope' in value) ||
    typeof value.scope !== 'string' ||
    !('requestId' in value) ||
    typeof value.requestId !== 'string' ||
    !uuid.test(value.requestId) ||
    ('evidence' in value && value.evidence !== 'not_sent' && value.evidence !== 'observed')
  )
    throw new Error(operationText('operation.invalid_local_upload_context'));
  return {
    scope: value.scope,
    requestId: value.requestId,
    ...('evidence' in value ? { evidence: value.evidence as PendingUpload['evidence'] } : {}),
  };
}

export function markNotSent(scope: string, requestId: string) {
  const value = read();
  if (value?.scope === scope && value.requestId === requestId && value.evidence !== 'observed')
    sessionStorage.setItem(storageKey, JSON.stringify({ ...value, evidence: 'not_sent' }));
}

export function markObserved(scope: string, requestId: string) {
  const value = read();
  if (value?.scope === scope && value.requestId === requestId && value.evidence !== 'observed')
    sessionStorage.setItem(storageKey, JSON.stringify({ ...value, evidence: 'observed' }));
}

export function hasNotSentEvidence(scope: string, requestId: string): boolean {
  const value = read();
  return value?.scope === scope && value.requestId === requestId && value.evidence === 'not_sent';
}

/** Tab-local correlation only; never a credential or permission to write. */
export function pendingUpload(scope: string): string | null {
  const value = read();
  return value?.scope === scope ? value.requestId : null;
}

export function rememberUpload(scope: string, requestId: string) {
  if (pendingUpload(scope)) throw new Error(operationText('operation.an_upload_must_be_resolved_first'));
  sessionStorage.setItem(storageKey, JSON.stringify({ scope, requestId }));
}

export function forgetUpload(scope: string, requestId: string) {
  if (pendingUpload(scope) === requestId) sessionStorage.removeItem(storageKey);
}

/** Called on explicit login/logout or a confirmed change of authenticated identity. */
export function clearUploadRecovery(scope?: string) {
  try {
    if (scope === undefined || read()?.scope !== scope) sessionStorage.removeItem(storageKey);
  } catch {
    // Do not discard an unreadable correlation during a routine session recheck.
    if (scope !== undefined) return;
    // Storage may be disabled. Starting a new upload will fail closed before POST.
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // There is no usable recovery storage in this tab.
    }
  }
}

export const uploadStatusPath = (requestId: string) => `/api/v1/upload-requests/${requestId}`;

/** Read only the next unresolved correlation from the authenticated workspace. */
export async function discoverUpload(api: ApiClient, signal: AbortSignal): Promise<string | null> {
  const { data } = await api.request<components['schemas']['UploadRecoveryCandidate']>(
    '/api/v1/upload-requests/recovery',
    'GET',
    undefined,
    undefined,
    AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  );
  signal.throwIfAborted();
  if (data?.requestId === null) return null;
  if (typeof data?.requestId !== 'string' || !uuid.test(data.requestId))
    throw new Error(operationText('operation.invalid_upload_recovery_status'));
  return data.requestId;
}

export function isTerminalUpload(status: UploadStatus) {
  return (
    status.state === 'failed' ||
    status.state === 'retired' ||
    (status.state === 'completed' && !!status.documentId)
  );
}

function retryDelay(value: string | null): number {
  return value !== null && /^\d+$/.test(value) ? Number(value) * 1000 : 2000;
}

async function wait(ms: number, signal: AbortSignal) {
  signal.throwIfAborted();
  if (ms === 0) return;
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, ms);
    function abort() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener('abort', abort, { once: true });
  });
}

/** Bounded, read-only recovery. A missing operation is not proof of non-dispatch. */
export async function inspectUpload(
  api: ApiClient,
  requestId: string,
  signal: AbortSignal,
  initialRetryAfter?: string | null,
  onObserved?: () => void,
): Promise<UploadStatus | 'not_found' | null> {
  let delay = initialRetryAfter === undefined ? 0 : retryDelay(initialRetryAfter);
  let latest: UploadStatus | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (delay > 30000) return latest;
    await wait(delay, signal);
    try {
      const { data, response } = await api.request<UploadStatus>(
        uploadStatusPath(requestId),
        'GET',
        undefined,
        undefined,
        AbortSignal.any([signal, AbortSignal.timeout(15000)]),
      );
      if (data.requestId !== requestId) throw new Error(operationText('operation.upload_status_does_not_match'));
      signal.throwIfAborted();
      onObserved?.();
      latest = data;
      if (isTerminalUpload(data) || data.state === 'unknown') return data;
      if (!['prepared', 'in_flight', 'remote_known'].includes(data.state))
        throw new Error(operationText('operation.unknown_upload_status'));
      delay = retryDelay(response.headers.get('Retry-After'));
    } catch (failure) {
      if (
        failure instanceof ApiError &&
        failure.status === 404 &&
        failure.code === 'operation_not_found'
      ) {
        // Once a matching operation was observed, a later 404 cannot erase that evidence.
        return latest ?? 'not_found';
      }
      throw failure;
    }
  }
  return latest;
}
