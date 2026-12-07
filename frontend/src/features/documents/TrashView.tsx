import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/Icon';
import { trashActionLimit, trashLimitMessage } from './trashPolicy';
import styles from './TrashPanel.module.css';

export interface TrashRow {
  id: string;
  title: string;
  status?: string;
  /** A local receipt without a corresponding document in the confirmed trash list. */
  recoveryOnly?: boolean;
}

export function TrashView({
  rows,
  selected,
  eligibleCount,
  busy = false,
  loading = false,
  confirm,
  error,
  notice,
  onSelect,
  onConfirm,
  onClose,
  onRestore,
  onPurge,
  onStatus,
  onReload,
}: {
  rows: readonly TrashRow[] | null;
  selected: readonly string[];
  eligibleCount: number;
  busy?: boolean;
  loading?: boolean;
  confirm: boolean;
  error?: string;
  notice?: string;
  onSelect: (ids: string[]) => void;
  onConfirm: (open: boolean) => void;
  onClose: () => void;
  onRestore: () => void;
  onPurge: () => void;
  onStatus?: () => void;
  onReload?: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const confirmationWasOpen = useRef(false);
  useEffect(() => {
    if (confirm) {
      const target = busy ? dialog.current : (cancelButton.current ?? dialog.current);
      target?.focus();
    } else if (confirmationWasOpen.current) {
      const trigger = confirmButton.current;
      if (trigger && !trigger.disabled) trigger.focus();
      else backButton.current?.focus();
    }
    confirmationWasOpen.current = confirm;
  }, [confirm, busy]);
  const tooMany = selected.length > trashActionLimit;
  const blocked = busy || loading;
  const disabled = blocked || tooMany || eligibleCount === 0;
  const recoveryCount = rows?.filter((row) => row.recoveryOnly).length ?? 0;
  const documentCount = (rows?.length ?? 0) - recoveryCount;
  const recoveryLabel =
    recoveryCount === 1 ? '1 ungeklärter Löschvorgang' : `${recoveryCount} ungeklärte Löschvorgänge`;
  return (
    <section aria-label="Papierkorb" className={styles.panel}>
      <header className={styles.header}>
        <h1>
          <Icon name="trash" className={styles.headingIcon} /> Papierkorb
        </h1>
        <button ref={backButton} type="button" disabled={busy} onClick={onClose}>
          Zurück zu Dokumenten
        </button>
      </header>
      <p className={styles.intro}>
        Dokumente bleiben bis zur ausdrücklichen endgültigen Löschung erhalten.
      </p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}{' '}
          {onReload && (
            <button type="button" disabled={blocked} onClick={onReload}>
              Neu laden
            </button>
          )}
        </p>
      )}
      {notice && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}
      {tooMany && <p role="alert">{trashLimitMessage}</p>}
      {!loading && !tooMany && selected.length > 0 && eligibleCount !== selected.length && (
        <p role="status">
          {eligibleCount} von {selected.length} ausgewählten Dokumenten können wiederhergestellt
          oder endgültig gelöscht werden.
        </p>
      )}
      {loading && <p role="status">Papierkorb wird aktualisiert …</p>}
      {!loading && rows && (
        <p role="status">
          {documentCount} Dokument{documentCount === 1 ? '' : 'e'} im Papierkorb ·{' '}
          {selected.length} ausgewählt
          {recoveryCount > 0 && ` · ${recoveryLabel} ohne Dokument`}
        </p>
      )}
      {!rows ? (
        !loading && <p role="status">Papierkorb konnte nicht geladen werden.</p>
      ) : !rows.length ? (
        !loading && (
          <p role="status" className={styles.empty}>
            <Icon name="check" className={styles.successIcon} /> Der Papierkorb ist leer.
          </p>
        )
      ) : (
        <>
          <div className={styles.actions}>
            <button
              type="button"
              disabled={blocked}
              onClick={() => onSelect(rows.map(({ id }) => id))}
            >
              <Icon name="check" /> Alle auswählen
            </button>
            <button type="button" disabled={disabled} onClick={onRestore}>
              <Icon name="check" className={styles.successIcon} /> Wiederherstellen
            </button>
            {onStatus && (
              <button
                type="button"
                disabled={blocked || tooMany || !selected.length}
                onClick={onStatus}
              >
                <Icon name="search" /> Löschstatus prüfen
              </button>
            )}
            <button
              ref={confirmButton}
              className={styles.destructive}
              type="button"
              disabled={disabled}
              onClick={() => onConfirm(true)}
            >
              <Icon name="trash" /> Endgültig löschen
            </button>
          </div>
          <ul className={styles.list}>
            {rows.map(({ id, title, status }) => (
              <li key={id}>
                <label>
                  <input
                    type="checkbox"
                    checked={selected.includes(id)}
                    disabled={blocked}
                    onChange={(event) =>
                      onSelect(
                        event.target.checked
                          ? [...selected, id]
                          : selected.filter((item) => item !== id),
                      )
                    }
                  />{' '}
                  {title}
                </label>
                {status && <span role="status"> {status}</span>}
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
              aria-describedby="purge-description"
              tabIndex={-1}
              ref={dialog}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !busy) {
                  event.preventDefault();
                  event.stopPropagation();
                  onConfirm(false);
                }
                if (event.key !== 'Tab') return;
                const buttons = Array.from(
                  event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
                );
                if (!buttons.length) {
                  event.preventDefault();
                  dialog.current?.focus();
                  return;
                }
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
              }}
            >
              <div className={styles.dialogHeading}>
                <span className={styles.warningIcon}>
                  <Icon name="trash" />
                </span>
                <h2 id="purge-title">Endgültig löschen?</h2>
              </div>
              <p id="purge-description" className={styles.dialogDescription}>
                {eligibleCount === 1
                  ? 'Das ausgewählte Dokument wird dauerhaft gelöscht und kann nicht wiederhergestellt werden.'
                  : `${eligibleCount} ausgewählte Dokumente werden einzeln dauerhaft gelöscht und können nicht wiederhergestellt werden.`}
                <strong>Diese Aktion ist unwiderruflich.</strong>
              </p>
              <div className={`${styles.actions} ${styles.dialogActions}`}>
                <button
                  ref={cancelButton}
                  type="button"
                  disabled={busy}
                  onClick={() => onConfirm(false)}
                >
                  Abbrechen
                </button>
                <button
                  className={styles.destructive}
                  type="button"
                  disabled={disabled}
                  onClick={onPurge}
                >
                  <Icon name="trash" /> Endgültig löschen
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
