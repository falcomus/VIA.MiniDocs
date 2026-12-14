import { operationText } from '../localization/operationText';
import { formatUi, type MessageKey } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
import { useCallback, useEffect, useRef, useState } from 'react';
import { TrashView, type TrashRow } from './TrashView';
import { trashActionLimit } from './trashPolicy';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiError, errorMessageKey } from '../auth/api';
import type { ApiClient } from '../auth/api';
import { forgetDelete, pendingDeletes, rememberDelete } from './trashRecovery';

type Item = components['schemas']['DocumentItem'];
type Operation = components['schemas']['LocalFileOperation'];
type Page = components['schemas']['PageOfDocumentItem'];
type DeleteStatus = components['schemas']['TrashDeleteStatus'];

/** Displays only the authenticated workspace's trash and preserves delete correlations before dispatch. */
export function TrashPanel({
  api,
  scope,
  onClose,
  onChanged,
  onCountChange,
  onSessionChanged,
  onConfirmChange,
  onBusyChange,
}: {
  readonly api: ApiClient;
  readonly scope: string;
  readonly onClose: () => void;
  readonly onChanged: () => Promise<void>;
  readonly onCountChange?: (count: number | null) => void;
  readonly onSessionChanged: () => void;
  readonly onConfirmChange: (open: boolean) => void;
  readonly onBusyChange?: (busy: boolean) => void;
}) {
  const { t } = useLocale();
  const [items, setItems] = useState<Item[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [markers, setMarkers] = useState<{ documentId: string; requestId: string }[]>([]);
  const [states, setStates] = useState<Record<string, string>>({});
  const [error, setError] = useState<MessageKey | ''>('');
  const [notice, setNotice] = useState<{ done: number; failed: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const lock = useRef(false);
  const lifetime = useRef<AbortController | null>(null);
  const loadRevision = useRef(0);
  const eligible = selected.filter((id) => {
    const row = items?.find((item) => item.document.id === id);
    const state = states[id];
    return (
      row &&
      row.document.availability !== 'delete_pending' &&
      !markers.some((marker) => marker.documentId === id) &&
      (state === undefined || state === 'completed')
    );
  });

  const load = useCallback(
    async (signal: AbortSignal) => {
      if (signal.aborted || api.sessionSignal.aborted) return;
      const revision = ++loadRevision.current;
      onCountChange?.(null);
      setLoading(true);
      setError('');
      try {
        const local = pendingDeletes(scope);
        const rows: Item[] = [];
        const seen = new Set<string>();
        const documentIds = new Set<string>();
        let cursor: string | null = null;
        do {
          const path: string =
            '/api/v1/trash' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : '');
          const { data }: { data: Page } = await api.request<Page>(
            path,
            'GET',
            undefined,
            undefined,
            signal,
          );
          for (const row of data.items) {
            if (documentIds.has(row.document.id)) throw new Error(operationText('operation.invalid_page_sequence'));
            documentIds.add(row.document.id);
            rows.push(row);
          }
          cursor = data.nextCursor;
          if (cursor && seen.has(cursor)) throw new Error(operationText('operation.invalid_page_sequence'));
          if (cursor) seen.add(cursor);
        } while (cursor);
        const discovered: Record<string, string> = {};
        for (const row of rows) {
          if (row.document.availability !== 'delete_pending') continue;
          signal.throwIfAborted();
          try {
            const { data } = await api.request<DeleteStatus>(
              `/api/v1/trash/${row.document.id}/delete-status`,
              'GET',
              undefined,
              undefined,
              signal,
            );
            discovered[row.document.id] = data.state ?? 'delete_unknown';
          } catch (failure) {
            if (
              signal.aborted ||
              (failure instanceof ApiError && (failure.status === 401 || failure.status === 403))
            )
              throw failure;
            discovered[row.document.id] = 'delete_unknown';
          }
        }
        signal.throwIfAborted();
        if (revision !== loadRevision.current) return;
        setMarkers(local);
        setItems(rows);
        onCountChange?.(rows.length);
        setStates(discovered);
        setSelected((previous) =>
          previous.filter(
            (id) =>
              rows.some((row) => row.document.id === id) ||
              local.some((entry) => entry.documentId === id),
          ),
        );
        setError('');
      } catch (failure) {
        if (!signal.aborted && revision === loadRevision.current) {
          if (failure instanceof ApiError && (failure.status === 401 || failure.status === 403))
            onSessionChanged();
          // A failed refresh must not leave the previous list authorized for writes.
          setItems(null);
          setError(errorMessageKey(failure));
        }
      } finally {
        if (!signal.aborted && revision === loadRevision.current) setLoading(false);
      }
    },
    [api, scope, onSessionChanged, onCountChange],
  );

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    const signal = AbortSignal.any([controller.signal, api.sessionSignal]);
    void Promise.resolve().then(() => load(signal));
    return () => {
      controller.abort();
      lifetime.current = null;
    };
  }, [api, load]);

  async function act(action: 'restore' | 'purge' | 'status') {
    const current = lifetime.current;
    if (!current || lock.current || loading || !items || selected.length === 0) return;
    if (selected.length > trashActionLimit) {
      setError('workspace.selection_limit');
      return;
    }
    lock.current = true;
    onBusyChange?.(true);
    setBusy(true);
    if (action !== 'status') onCountChange?.(null);
    setError('');
    setNotice(null);
    const session = api.sessionSignal;
    const signal = AbortSignal.any([current.signal, session]);
    let done = 0;
    let failed = 0;
    let mutationAttempted = false;
    try {
      for (const id of action === 'status' ? selected : eligible) {
        signal.throwIfAborted();
        const row = items?.find((item) => item.document.id === id);
        if (!row && action !== 'status') {
          failed++;
          continue;
        }
        const marker = pendingDeletes(scope).find((entry) => entry.documentId === id);
        try {
          if (action === 'status') {
            if (row?.document.availability === 'delete_pending') {
              const { data } = await api.request<DeleteStatus>(
                `/api/v1/trash/${id}/delete-status`,
                'GET',
                undefined,
                undefined,
                signal,
              );
              setStates((previous) => ({ ...previous, [id]: data.state ?? 'delete_unknown' }));
            } else if (!marker) {
              failed++;
              continue;
            } else {
              const { data } = await api.request<Operation>(
                `/api/v1/trash/${id}/operations/${marker.requestId}`,
                'GET',
                undefined,
                undefined,
                signal,
              );
              setStates((previous) => ({ ...previous, [id]: data.state }));
              if (data.state === 'completed') forgetDelete(scope, id, marker.requestId);
            }
          } else if (action === 'restore') {
            if (marker || !row || row.document.availability === 'delete_pending') {
              failed++;
              continue;
            }
            mutationAttempted = true;
            await api.request(
              `/api/v1/trash/${id}/restore`,
              'POST',
              undefined,
              { 'If-Match': row.etag },
              signal,
            );
          } else {
            if (marker || !row || row.document.availability === 'delete_pending') {
              failed++;
              continue;
            }
            const requestId = crypto.randomUUID();
            rememberDelete(scope, id, requestId);
            try {
              mutationAttempted = true;
              const { data } = await api.request<Operation>(
                `/api/v1/trash/${id}`,
                'DELETE',
                undefined,
                { 'If-Match': row.etag, 'X-Request-ID': requestId },
                signal,
              );
              setStates((previous) => ({ ...previous, [id]: data.state }));
              if (data.state === 'completed') forgetDelete(scope, id, requestId);
            } catch (failure) {
              // A precondition failure proves that the operation was not admitted; all ambiguous outcomes remain correlated.
              if (failure instanceof ApiError && failure.status === 412)
                forgetDelete(scope, id, requestId);
              throw failure;
            }
          }
          done++;
        } catch (failure) {
          if (signal.aborted) throw failure;
          failed++;
          if (failure instanceof ApiError && (failure.status === 401 || failure.status === 403)) {
            onSessionChanged();
            break;
          }
        }
      }
      if (!signal.aborted) {
        setNotice({ done, failed });
        await load(signal);
      }
    } catch {
      if (!signal.aborted)
        setError('imports.the_operation_could_not_be_completed_safely_check_its_status');
    } finally {
      if ((mutationAttempted || action === 'status') && !session.aborted) {
        try {
          await onChanged();
        } catch {
          if (!signal.aborted)
            setError('imports.update_failed_reload_the_data');
        }
      }
      lock.current = false;
      onBusyChange?.(false);
      if (!signal.aborted) {
        setBusy(false);
        setConfirm(false);
        onConfirmChange(false);
      }
    }
  }

  const rows: TrashRow[] | null = items && [
    ...items.map(({ document }) => {
      const pending = markers.some((marker) => marker.documentId === document.id);
      const state = states[document.id];
      return {
        id: document.id,
        title: document.title,
        status:
          pending || document.availability === 'delete_pending'
            ? state === 'delete_in_flight'
              ? t('imports.deletion_in_progress')
              : state === 'failed'
                ? t('imports.deletion_failed_check_status')
                : t('imports.deletion_unconfirmed')
            : undefined,
      };
    }),
    ...markers
      .filter((entry) => !items.some((item) => item.document.id === entry.documentId))
      .map(({ documentId }) => ({
        id: documentId,
        title: formatUi(t('imports.recovery_title'), { id: documentId }),
        recoveryOnly: true,
      })),
  ];
  return (
    <TrashView
      rows={rows}
      selected={selected}
      eligibleCount={eligible.length}
      busy={busy}
      loading={loading}
      confirm={confirm}
      error={error ? formatUi(t(error), { count: trashActionLimit }) : ''}
      notice={notice ? formatUi(t('imports.requests_processed'), { count: notice.done }) + (notice.failed ? formatUi(t('imports.requests_unconfirmed'), { count: notice.failed }) : '') : ''}
      onSelect={setSelected}
      onConfirm={(open) => {
        if (lock.current) return;
        setConfirm(open);
        onConfirmChange(open);
      }}
      onClose={() => {
        if (!lock.current) onClose();
      }}
      onRestore={() => void act('restore')}
      onStatus={() => void act('status')}
      onPurge={() => void act('purge')}
      onReload={() => {
        const signal = lifetime.current?.signal;
        if (signal && !lock.current && !loading)
          void load(AbortSignal.any([signal, api.sessionSignal]));
      }}
    />
  );
}
