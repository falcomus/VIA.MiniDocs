import styles from './ImportReport.module.css';
import type { ImportResult, ImportStatus } from './importResult';

const labels: Record<ImportStatus, string> = {
  success: 'Bestätigt erfolgreich',
  warning: 'Bestätigt mit Warnung',
  pending: 'Wartet auf Zuordnung',
  failed: 'Fehlgeschlagen',
  skipped: 'Übersprungen',
  aborted: 'Abgebrochen',
  unconfirmed: 'Unbestätigt',
  'not-started': 'Nicht gestartet',
};
const messages = {
  unconfirmed: [
    '?',
    'Import nicht vollständig bestätigt',
    'Prüfe den aktuellen Bestand, bevor du den Import erneut startest.',
  ],
  failed: [
    '×',
    'Beim Import sind Fehler aufgetreten',
    'Prüfe die betroffenen Dateien und importiere nur diese erneut.',
  ],
  aborted: [
    '■',
    'Import abgebrochen',
    'Bestätigte Ergebnisse bleiben erhalten. Prüfe, welche Dateien noch fehlen.',
  ],
  'not-started': [
    '■',
    'Import nicht vollständig ausgeführt',
    'Prüfe, welche Dateien noch verarbeitet werden müssen.',
  ],
  pending: [
    '⚠',
    'Transkripte brauchen eine Zuordnung',
    'Prüfe die offenen Zuordnungen. Fehlt ein PDF, importiere es über die Dokumentübersicht.',
  ],
  warning: ['⚠', 'Import mit Hinweisen', 'Prüfe die Hinweise zu den betroffenen Dateien.'],
  skipped: [
    '⚠',
    'Dateien wurden übersprungen',
    'Prüfe die Dateiformate und importiere fehlende Inhalte erneut.',
  ],
  success: [
    '✓',
    'Import abgeschlossen',
    'Die bestätigten Inhalte stehen im Dokumentbestand bereit.',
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
  const [icon, heading, advice] = wordOnly
    ? [
        '⚠',
        results.length === 1
          ? 'Word-Datei wurde nicht importiert'
          : 'Word-Dateien wurden nicht importiert',
        'Bitte exportiere die Dokumente zunächst als PDF.',
      ]
    : messages[status];
  return (
    <section aria-label="Importbericht" className={styles.report}>
      <header className={styles.header}>
        <div>
          <h2 className={styles.heading} data-status={status}>
            <span aria-hidden="true">{icon}</span> {heading}
          </h2>
          <p className={styles.advice}>{advice}</p>
          <p role="status" className={styles.counts}>
            {pdfs} PDF{pdfs === 1 ? '' : 's'} importiert · {transcripts} Transkript
            {transcripts === 1 ? '' : 'e'} zugeordnet · {pending} offene Zuordnung
            {pending === 1 ? '' : 'en'} · {errors} Fehler
            {count('skipped') > 0 &&
              ` · ${count('skipped')} Datei${count('skipped') === 1 ? '' : 'en'} übersprungen`}
            {wordOnly && ' · Keine Änderungen am Dokumentbestand'}
          </p>
        </div>
        {onReview &&
          results.some(
            (row) => row.kind === 'transcript' && row.status === 'pending' && row.transcriptId,
          ) && (
            <button type="button" onClick={onReview}>
              Offene Zuordnungen prüfen
            </button>
          )}
        <button type="button" onClick={onClose}>
          Importbericht schließen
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
        <ul aria-label="Importergebnisse">
          {results.map(({ source, name, status, reason }, index) => (
            <li key={index}>
              {source === name || name.startsWith(source + ' → ') ? name : `${source} → ${name}`} ·{' '}
              {labels[status]}
              {reason && ` · ${reason}`}
            </li>
          ))}
        </ul>
      </details>
      {results.some(({ requestId }) => requestId) && (
        <details className={styles.diagnostics}>
          <summary>Technische Diagnose</summary>
          <ul>
            {results
              .filter(({ requestId }) => requestId)
              .map(({ name, requestId }, index) => (
                <li key={index}>
                  {name} · Vorgang <code>{requestId}</code>
                </li>
              ))}
          </ul>
        </details>
      )}
    </section>
  );
}
