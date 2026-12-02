import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiError, errorMessage } from '../auth/api';
import type { ApiClient } from '../auth/api';
import { forgetDelete, pendingDeletes, rememberDelete } from './trashRecovery';
import styles from './TrashPanel.module.css';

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
  onSessionChanged,
  onConfirmChange,
  onBusyChange,
}: {
  readonly api: ApiClient;
  readonly scope: string;
  readonly onClose: () => void;
  readonly onChanged: () => Promise<void>;
  readonly onSessionChanged: () => void;
  readonly onConfirmChange: (open: boolean) => void;
  readonly onBusyChange?: (busy: boolean) => void;
}) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [markers, setMarkers] = useState<{ documentId: string; requestId: string }[]>([]);
  const [states, setStates] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const lock = useRef(false);
  const lifetime = useRef<AbortController | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const confirmationWasOpen = useRef(false);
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
      const revision = ++loadRevision.current;
      try {
        const local = pendingDeletes(scope);
        const rows: Item[] = [];
        const seen = new Set<string>();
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
          rows.push(...data.items);
          cursor = data.nextCursor;
          if (cursor && seen.has(cursor)) throw new Error('Ungültige Seitenfolge.');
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
          setError(errorMessage(failure));
        }
      }
    },
    [api, scope, onSessionChanged],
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

  useEffect(() => {
    if (confirm) dialog.current?.focus();
    else if (confirmationWasOpen.current) confirmButton.current?.focus();
    confirmationWasOpen.current = confirm;
  }, [confirm]);

  async function act(action: 'restore' | 'purge' | 'status') {
    const current = lifetime.current;
    if (!current || lock.current || selected.length === 0) return;
    if (selected.length > 100) {
      setError('Bitte höchstens 100 Dokumente auswählen.');
      return;
    }
    lock.current = true;
    onBusyChange?.(true);
    setBusy(true);
    setError('');
    setNotice('');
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
        setNotice(
          `${done} Anfragen bearbeitet. ${failed ? `${failed} nicht bestätigt; bitte Status und aktuelle Daten prüfen.` : ''}`,
        );
        await load(signal);
      }
    } catch {
      if (!signal.aborted)
        setError('Der Vorgang konnte nicht sicher abgeschlossen werden. Bitte den Status prüfen.');
    } finally {
      if ((mutationAttempted || action === 'status') && !session.aborted) {
        try {
          await onChanged();
        } catch {
          if (!signal.aborted)
            setError('Aktualisierung fehlgeschlagen. Bitte die Daten neu laden.');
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

  return (
    <section aria-label="Papierkorb" className={styles.panel}>
      <header className={styles.header}>
        <h1>Papierkorb</h1>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (!lock.current) onClose();
          }}
        >
          Zurück zu Dokumenten
        </button>
      </header>
      <p>Dokumente bleiben bis zur ausdrücklichen endgültigen Löschung erhalten.</p>
      {error && (
        <p role="alert">
          {error}{' '}
          <button
            type="button"
            onClick={() => {
              const s = lifetime.current?.signal;
              if (s) void load(s);
            }}
          >
            Neu laden
          </button>
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {selected.length > 100 && <p role="alert">Bitte höchstens 100 Dokumente auswählen.</p>}
      {selected.length > 0 && selected.length <= 100 && eligible.length !== selected.length && (
        <p role="status">
          {eligible.length} von {selected.length} ausgewählten Dokumenten können wiederhergestellt
          oder endgültig gelöscht werden.
        </p>
      )}
      {!items ? (
        <p role="status">Papierkorb wird geladen …</p>
      ) : items.length === 0 && markers.length === 0 ? (
        <p role="status">Der Papierkorb ist leer.</p>
      ) : (
        <>
          <div className={styles.actions}>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setSelected([
                  ...new Set([
                    ...items.map((item) => item.document.id),
                    ...markers.map((entry) => entry.documentId),
                  ]),
                ])
              }
            >
              Alle auswählen
            </button>
            <button
              type="button"
              disabled={busy || selected.length > 100 || eligible.length === 0}
              onClick={() => void act('restore')}
            >
              Wiederherstellen
            </button>
            <button
              type="button"
              disabled={busy || selected.length > 100 || !selected.length}
              onClick={() => void act('status')}
            >
              Löschstatus prüfen
            </button>
            <button
              ref={confirmButton}
              type="button"
              disabled={busy || selected.length > 100 || eligible.length === 0}
              onClick={() => {
                if (lock.current || selected.length > 100 || eligible.length === 0) return;
                setConfirm(true);
                onConfirmChange(true);
              }}
            >
              Endgültig löschen
            </button>
          </div>
          <ul className={styles.list}>
            {items.map(({ document }) => {
              const pending = markers.some((marker) => marker.documentId === document.id);
              const state = states[document.id];
              return (
                <li key={document.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={selected.includes(document.id)}
                      disabled={busy}
                      onChange={(event) =>
                        setSelected((previous) =>
                          event.target.checked
                            ? [...previous, document.id]
                            : previous.filter((id) => id !== document.id),
                        )
                      }
                    />{' '}
                    {document.title}
                  </label>
                  {(pending || document.availability === 'delete_pending') && (
                    <span role="status">
                      {' '}
                      {state === 'delete_in_flight'
                        ? 'Löschung läuft'
                        : state === 'failed'
                          ? 'Löschung fehlgeschlagen; Status prüfen'
                          : 'Löschung ungeklärt'}
                    </span>
                  )}
                </li>
              );
            })}
            {markers
              .filter((entry) => !items.some((item) => item.document.id === entry.documentId))
              .map((entry) => (
                <li key={entry.documentId}>
                  <label>
                    <input
                      type="checkbox"
                      checked={selected.includes(entry.documentId)}
                      disabled={busy}
                      onChange={(event) =>
                        setSelected((previous) =>
                          event.target.checked
                            ? [...previous, entry.documentId]
                            : previous.filter((id) => id !== entry.documentId),
                        )
                      }
                    />
                    Löschvorgang {entry.documentId}: Status ungeklärt
                  </label>
                </li>
              ))}
          </ul>
        </>
      )}
      {confirm &&
        createPortal(
          <div className={styles.backdrop}>
            <div
              className={styles.dialog}
              role="dialog"
              aria-modal="true"
              aria-labelledby="purge-title"
              tabIndex={-1}
              ref={dialog}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !busy) {
                  setConfirm(false);
                  onConfirmChange(false);
                }
                if (event.key === 'Tab') {
                  const buttons = Array.from(
                    event.currentTarget.querySelectorAll<HTMLButtonElement>(
                      'button:not(:disabled)',
                    ),
                  );
                  if (
                    buttons.length &&
                    event.shiftKey &&
                    (document.activeElement === buttons[0] ||
                      document.activeElement === dialog.current)
                  ) {
                    event.preventDefault();
                    buttons.at(-1)?.focus();
                  } else if (
                    buttons.length &&
                    !event.shiftKey &&
                    document.activeElement === buttons.at(-1)
                  ) {
                    event.preventDefault();
                    buttons[0].focus();
                  }
                }
              }}
            >
              <h2 id="purge-title">Endgültig löschen?</h2>
              <p>
                Diese Aktion ist unwiderruflich. {eligible.length} Dokumente werden einzeln
                gelöscht.
              </p>
              <div className={styles.actions}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setConfirm(false);
                    onConfirmChange(false);
                  }}
                >
                  Abbrechen
                </button>
                <button type="button" disabled={busy} onClick={() => void act('purge')}>
                  Endgültig löschen
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
