import { formatUi } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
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
  const { t } = useLocale();
  if (!rows.length) return null;
  const canReview = rows.some((row) => selected.includes(row.id) && row.hasCandidates);
  return (
    <div className={styles.selection}>
      <div className={styles.toolbar}>
        <strong>
          {rows.length === 1 ? t('imports.one_pending') : formatUi(t('imports.many_pending'), { count: rows.length })}
        </strong>
        <span>{formatUi(t('imports.selection_count'), { count: selected.length })}</span>
        <button type="button" onClick={() => onChange(rows.map((row) => row.id))}>
          {t('workspace.select_all')}
        </button>
        <button type="button" disabled={!selected.length} onClick={() => onChange([])}>
          {t('workspace.clear_selection')}
        </button>
      </div>
      <ul className={styles.pendingList} aria-label={t('imports.pending_transcripts')}>
        {rows.map((row) => (
          <li key={row.id}>
            <label className={styles.pendingRow} data-selected={selected.includes(row.id)}>
              <input
                type="checkbox"
                aria-label={formatUi(t('imports.select_import_name'), { name: row.name })}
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
          {t('imports.assign_safe_selection')}
        </button>
        <button
          type="button"
          className={styles.dangerAction}
          disabled={!selected.length}
          onClick={onDiscard}
        >
          {t('imports.discard_selection')}
        </button>
      </div>
      {selected.length > 0 && !canReview && (
        <p className={styles.hint}>
          {t('imports.no_matching_pdf_in_the_selection_the_imports_are_retained')}
        </p>
      )}
    </div>
  );
}
