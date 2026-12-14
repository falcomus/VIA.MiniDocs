import { formatUi, type MessageKey } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
import styles from './ImportReport.module.css';
import type { ImportResult, ImportStatus } from './importResult';

const labels: Record<ImportStatus, MessageKey> = {
  success: 'imports.confirmed_successful',
  warning: 'imports.confirmed_with_warning',
  pending: 'imports.awaiting_assignment',
  failed: 'imports.failed',
  skipped: 'imports.skipped',
  aborted: 'imports.aborted',
  unconfirmed: 'imports.unconfirmed',
  'not-started': 'imports.not_started',
};
const reportMessages = {
  unconfirmed: [
    '?',
    'imports.import_not_fully_confirmed',
    'imports.check_the_current_document_collection_before_restarting_the_import',
  ],
  failed: [
    '×',
    'imports.errors_occurred_during_import',
    'imports.check_the_affected_files_and_reimport_only_those_files',
  ],
  aborted: [
    '■',
    'imports.import_aborted',
    'imports.confirmed_results_are_retained_check_which_files_are_still_missing',
  ],
  'not-started': [
    '■',
    'imports.import_not_fully_completed',
    'imports.check_which_files_still_need_to_be_processed',
  ],
  pending: [
    '⚠',
    'imports.transcripts_require_assignment',
    'imports.review_the_pending_assignments_if_a_pdf_is_missing_import_it_from_the_document_overview',
  ],
  warning: ['⚠', 'imports.import_with_notices', 'imports.review_the_notices_for_the_affected_files'],
  skipped: [
    '⚠',
    'imports.files_were_skipped',
    'imports.check_the_file_formats_and_reimport_missing_content',
  ],
  success: [
    '✓',
    'imports.import_complete',
    'imports.confirmed_content_is_available_in_the_document_collection',
  ],
} as const;
const priority = [
  'unconfirmed',
  'failed',
  'aborted',
  'not-started',
  'pending',
  'warning',
  'skipped',
] as const;

export function ImportReport({
  results,
  onClose,
  onReview,
}: {
  readonly results: readonly ImportResult[];
  readonly onReview?: () => void;
  readonly onClose: () => void;
}) {
  const { t } = useLocale();
  if (!results.length) return null;
  const confirmed = (kind: ImportResult['kind']) =>
    results.filter(
      (row) => row.kind === kind && (row.status === 'success' || row.status === 'warning'),
    ).length;
  const pending = results.filter(
    (row) => row.kind === 'transcript' && row.status === 'pending',
  ).length;
  const count = (status: ImportStatus) => results.filter((row) => row.status === status).length;
  const errors = count('failed');
  const pdfs = confirmed('pdf');
  const transcripts = confirmed('transcript');
  const status = priority.find((value) => count(value)) ?? 'success';
  const highlights = (['unconfirmed', 'failed', 'warning', 'skipped'] as const).flatMap((value) => {
    const row = results.find((result) => result.status === value && result.reason);
    return row ? [{ status: value, reason: row.reason }] : [];
  });
  const wordOnly = results.every(
    ({ name, status }) => status === 'skipped' && /\.docx?$/i.test(name),
  );
  const [reportIcon, headingKey, adviceKey] = reportMessages[status];
  const [icon, heading, advice] = wordOnly
    ? [
        '⚠',
        results.length === 1
          ? t('imports.word_file_was_not_imported')
          : t('imports.word_files_were_not_imported'),
        t('imports.export_the_documents_as_pdfs_first'),
      ]
    : [reportIcon, t(headingKey), t(adviceKey)];
  return (
    <section aria-label={t('imports.import_report')} className={styles.report}>
      <header className={styles.header}>
        <div>
          <h2 className={styles.heading} data-status={status}>
            <span aria-hidden="true">{icon}</span> {heading}
          </h2>
          <p className={styles.advice}>{advice}</p>
          <p role="status" className={styles.counts}>
            {formatUi(t(pdfs === 1 ? 'imports.pdf_one' : 'imports.pdf_many'), { count: pdfs })} ·{' '}
            {formatUi(t(transcripts === 1 ? 'imports.assigned_one' : 'imports.assigned_many'), { count: transcripts })} ·{' '}
            {formatUi(t(pending === 1 ? 'imports.pending_one' : 'imports.pending_many'), { count: pending })} ·{' '}
            {formatUi(t(errors === 1 ? 'imports.error_one' : 'imports.error_many'), { count: errors })}
            {count('skipped') > 0 && formatUi(t(count('skipped') === 1 ? 'imports.skipped_one' : 'imports.skipped_many'), { count: count('skipped') })}
            {wordOnly && t('imports.no_changes_to_the_document_collection')}
          </p>
        </div>
        {onReview &&
          results.some(
            (row) => row.kind === 'transcript' && row.status === 'pending' && row.transcriptId,
          ) && (
            <button type="button" onClick={onReview}>
              {t('imports.review_pending_assignments')}
            </button>
          )}
        <button type="button" onClick={onClose}>
          {t('imports.close_import_report')}
        </button>
      </header>
      {!wordOnly &&
        highlights.map(({ status, reason }) => (
          <p key={status} className={styles.advice}>
            {reason}
          </p>
        ))}
      <details>
        <summary>Details ({results.length})</summary>
        <ul aria-label={t('imports.import_results')}>
          {results.map(({ source, name, status, reason }, index) => (
            <li key={index}>
              {source === name || name.startsWith(source + ' → ') ? name : `${source} → ${name}`} ·{' '}
              {t(labels[status])}
              {reason && ` · ${reason}`}
            </li>
          ))}
        </ul>
      </details>
      {results.some(({ requestId }) => requestId) && (
        <details className={styles.diagnostics}>
          <summary>{t('imports.technical_diagnostics')}</summary>
          <ul>
            {results
              .filter(({ requestId }) => requestId)
              .map(({ name, requestId }, index) => (
                <li key={index}>
                  {name} {t('imports.request_label')}{' '}<code>{requestId}</code>
                </li>
              ))}
          </ul>
        </details>
      )}
    </section>
  );
}
