import styles from './PendingTranscriptDialog.module.css';

interface SelectionRow {
  readonly id: string;
  readonly name: string;
  readonly detail: string;
  readonly hasCandidates: boolean;
}

/** Selection is limited to the currently displayed imports, not hidden server pages. */
export function PendingTranscriptSelection({
  rows,
  selected,
  onChange,
  onReview,
  onDiscard,
}: {
  rows: readonly SelectionRow[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  onReview: () => void;
  onDiscard: () => void;
}) {
  if (!rows.length) return null;
  const canReview = rows.some((row) => selected.includes(row.id) && row.hasCandidates);
  return (
    <div className={styles.selection}>
      <div className={styles.toolbar}>
        <strong>
          {rows.length === 1 ? '1 wartendes Transkript' : `${rows.length} wartende Transkripte`}
        </strong>
        <span>{selected.length} ausgewählt</span>
        <button type="button" onClick={() => onChange(rows.map((row) => row.id))}>
          Alle auswählen
        </button>
        <button type="button" disabled={!selected.length} onClick={() => onChange([])}>
          Auswahl aufheben
        </button>
      </div>
      <ul className={styles.pendingList} aria-label="Wartende Transkripte">
        {rows.map((row) => (
          <li key={row.id}>
            <label className={styles.pendingRow} data-selected={selected.includes(row.id)}>
              <input
                type="checkbox"
                aria-label={`Auswählen: ${row.name}`}
                checked={selected.includes(row.id)}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...new Set([...selected, row.id])]
                      : selected.filter((id) => id !== row.id),
                  )
                }
              />
              <span>
                <strong>{row.name}</strong>
                <small data-state={row.hasCandidates ? 'candidate' : 'waiting'}>{row.detail}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className={styles.toolbar}>
        <button type="button" className={styles.primary} disabled={!canReview} onClick={onReview}>
          Sichere Auswahl zuordnen
        </button>
        <button
          type="button"
          className={styles.dangerAction}
          disabled={!selected.length}
          onClick={onDiscard}
        >
          Auswahl verwerfen …
        </button>
      </div>
      {selected.length > 0 && !canReview && (
        <p className={styles.hint}>
          Kein passendes PDF in der Auswahl. Die Importe bleiben erhalten.
        </p>
      )}
    </div>
  );
}
