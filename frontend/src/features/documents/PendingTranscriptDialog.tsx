import { topicPath } from '../topics/topicUtils';
import type { PersistentWorkspace } from './usePersistentWorkspace';
import { usePendingTranscriptDialog } from './usePendingTranscriptDialog';
import styles from './PendingTranscriptDialog.module.css';

/** A pending import is never inferred to belong to a PDF by the client. */
export function PendingTranscriptDialog({
  workspace,
  initialFiles,
  initialProcessing = false,
  onClose,
}: {
  readonly workspace: PersistentWorkspace;
  readonly initialFiles: readonly File[];
  readonly initialProcessing?: boolean;
  readonly onClose: () => void;
}) {
  const {
    invalidated,
    ref,
    files,
    setFiles,
    blocked,
    state,
    selected,
    documentId,
    confirmed,
    discarding,
    failure,
    notice,
    importSelected,
    selectEntry,
    selectDocument,
    checkAssignment,
    assign,
    cancelAssignment,
    startDiscard,
    discardSelected,
    cancelDiscard,
    refresh,
    nextPage,
  } = usePendingTranscriptDialog(workspace, initialFiles, initialProcessing);
  if (invalidated) return null;
  const candidates = workspace.documents.filter((doc) =>
    selected?.candidateDocumentIds.includes(doc.id),
  );
  return (
    <div className={styles.backdrop}>
      <div
        className={styles.dialog}
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pending-title"
        aria-busy={blocked}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            if (!blocked) onClose();
          }
          if (event.key === 'Tab') {
            const controls = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                'button:not(:disabled), input:not(:disabled), select:not(:disabled)',
              ),
            );
            if (!controls.length) {
              event.preventDefault();
              return;
            }
            if (
              event.shiftKey &&
              (document.activeElement === controls[0] || document.activeElement === ref.current)
            ) {
              event.preventDefault();
              controls.at(-1)?.focus();
            } else if (!event.shiftKey && document.activeElement === controls.at(-1)) {
              event.preventDefault();
              controls[0]?.focus();
            }
          }
        }}
      >
        <h2 id="pending-title">Transkripte importieren</h2>
        {initialProcessing && <p role="status">PDF-Import läuft …</p>}
        <fieldset disabled={blocked} className={styles.section}>
          <legend>Neue Transkriptdateien</legend>
          <label htmlFor="pending-files">Dateien (.md, .markdown, .txt)</label>
          <input
            id="pending-files"
            type="file"
            multiple
            accept=".md,.markdown,.txt"
            onChange={(event) => {
              setFiles(Array.from(event.target.files ?? []));
              event.target.value = '';
            }}
          />
          {files.length > 0 && <p>{files.map((file) => file.name).join(', ')}</p>}
          <button type="button" disabled={!files.length} onClick={importSelected}>
            Importieren
          </button>
        </fieldset>
        <fieldset disabled={blocked || !state?.page} className={styles.section}>
          <legend>Wartende Transkripte</legend>
          {!state && <p role="status">Importe werden geladen …</p>}
          {state?.page?.items.length === 0 && <p>Keine wartenden Transkripte.</p>}
          {!!state?.page?.items.length && (
            <>
              <label htmlFor="pending-entry">Import auswählen</label>
              <select
                id="pending-entry"
                value={selected?.id ?? ''}
                onChange={(event) => selectEntry(event.target.value)}
              >
                <option value="">Bitte auswählen</option>
                {state.page.items.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.fileName} · {row.sourceName ?? 'Import'} ·{' '}
                    {new Date(row.importedAt).toLocaleString('de-DE')} · {row.id}
                  </option>
                ))}
              </select>
            </>
          )}
          {selected && (
            <>
              <dl className={styles.metadata}>
                {Object.entries({
                  Titel: selected.meta.title,
                  Datum: selected.meta.date,
                  Thema: selected.meta.topic,
                  Tags: selected.meta.tags,
                }).map(
                  ([label, value]) =>
                    value && (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ),
                )}
              </dl>
              {candidates.length === 0 ? (
                <p>
                  Kein passendes PDF in der aktuellen Übersicht verfügbar. Der Import bleibt
                  erhalten.
                </p>
              ) : (
                <>
                  {candidates.length > 1 && (
                    <p>
                      Mehrere gleichnamige PDFs. Bitte entscheide, welches Dokument gemeint ist.
                    </p>
                  )}
                  <label htmlFor="pending-document">Passendes PDF</label>
                  <select
                    id="pending-document"
                    value={documentId}
                    onChange={(event) => selectDocument(event.target.value)}
                  >
                    <option value="">Bitte auswählen</option>
                    {candidates.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.title} ·{' '}
                        {topicPath(workspace.topics, doc.topicId)
                          .map((topic) => topic.name)
                          .join(' / ')}{' '}
                        · {doc.date ?? 'ohne Datum'} · {doc.id}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!candidates.some((doc) => doc.id === documentId)}
                    onClick={checkAssignment}
                  >
                    Zuordnung prüfen
                  </button>
                  {confirmed && (
                    <div className={styles.confirm}>
                      <p>
                        {confirmed.present
                          ? 'Das PDF besitzt bereits ein Transkript. Beim Ersetzen gehen dessen bisherigen Transkriptseiten verloren.'
                          : 'Das Transkript wird dem ausgewählten PDF zugeordnet.'}
                      </p>
                      <button type="button" onClick={assign}>
                        {confirmed.present
                          ? 'Vorhandenes Transkript ersetzen'
                          : 'Zuordnung bestätigen'}
                      </button>
                      <button type="button" onClick={cancelAssignment}>
                        Abbrechen
                      </button>
                    </div>
                  )}
                </>
              )}
              {!discarding ? (
                <button type="button" onClick={startDiscard}>
                  Import verwerfen …
                </button>
              ) : (
                <div className={styles.confirm}>
                  <p>Die gespeicherten Importseiten werden endgültig verworfen.</p>
                  <button type="button" onClick={discardSelected}>
                    Verwerfen bestätigen
                  </button>
                  <button type="button" onClick={cancelDiscard}>
                    Abbrechen
                  </button>
                </div>
              )}
            </>
          )}
        </fieldset>
        {state?.error && <p role="alert">{state.error}</p>}
        {failure && <p role="alert">{failure}</p>}
        {workspace.error && <p role="alert">{workspace.error}</p>}
        {notice && <p role="status">{notice}</p>}
        <div className={styles.actions}>
          <button type="button" disabled={blocked} onClick={refresh}>
            Neu laden
          </button>
          {state?.page?.nextCursor && (
            <button type="button" disabled={blocked} onClick={nextPage}>
              Weitere Importe
            </button>
          )}
          <button type="button" disabled={blocked} onClick={onClose}>
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}
