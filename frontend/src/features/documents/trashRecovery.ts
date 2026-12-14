import { operationText } from '../localization/operationText';
const key = 'minidocs-delete-recovery-v1';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface DeleteMarker {
  scope: string;
  documentId: string;
  requestId: string;
}

function read(): DeleteMarker[] {
  const raw = sessionStorage.getItem(key);
  if (raw === null) return [];
  const value: unknown = JSON.parse(raw);
  if (
    !Array.isArray(value) ||
    value.some(
      (item: unknown) =>
        typeof item !== 'object' ||
        item === null ||
        !('scope' in item) ||
        typeof item.scope !== 'string' ||
        !('documentId' in item) ||
        typeof item.documentId !== 'string' ||
        !uuid.test(item.documentId) ||
        !('requestId' in item) ||
        typeof item.requestId !== 'string' ||
        !uuid.test(item.requestId),
    )
  )
    throw new Error(operationText('operation.invalid_local_deletion_context'));
  return value as DeleteMarker[];
}

/** Correlation is tab-local and never grants authority or establishes that a request was sent. */
export function pendingDeletes(scope: string): { documentId: string; requestId: string }[] {
  return read()
    .filter((entry) => entry.scope === scope)
    .map(({ documentId, requestId }) => ({ documentId, requestId }));
}

/** Persist the correlation before a DELETE; storage failure must prevent dispatch. */
export function rememberDelete(scope: string, documentId: string, requestId: string): void {
  const entries = read();
  if (!uuid.test(documentId) || !uuid.test(requestId)) throw new Error(operationText('operation.invalid_identifier'));
  if (entries.some((entry) => entry.scope === scope && entry.documentId === documentId))
    throw new Error(operationText('operation.a_deletion_must_be_resolved_first'));
  sessionStorage.setItem(key, JSON.stringify([...entries, { scope, documentId, requestId }]));
}

export function forgetDelete(scope: string, documentId: string, requestId: string): void {
  const entries = read();
  const remaining = entries.filter(
    (entry) =>
      entry.scope !== scope || entry.documentId !== documentId || entry.requestId !== requestId,
  );
  if (remaining.length) sessionStorage.setItem(key, JSON.stringify(remaining));
  else sessionStorage.removeItem(key);
}
