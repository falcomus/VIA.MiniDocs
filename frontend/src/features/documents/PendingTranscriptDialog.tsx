import { useState as useSelectionNotice } from 'react';
import { importSkipReason } from './importResult';
import type { ReactNode } from 'react';
import type { ReportTranscriptImport, ResolveTranscriptImport } from './importResult';
import { isTranscriptFile } from './transcriptImport';
import { TranscriptImportGuide } from './TranscriptImportGuide';
import { topicPath } from '../topics/topicUtils';
import type { PersistentWorkspace } from './usePersistentWorkspace';
import { usePendingTranscriptDialog } from './usePendingTranscriptDialog';
import styles from './PendingTranscriptDialog.module.css';
import { PendingTranscriptSelection } from './PendingTranscriptSelection';
import { TranscriptConfirmation } from './TranscriptConfirmation';
import { TranscriptFilePicker } from './TranscriptFilePicker';
import { transcriptDialogControls } from './transcriptDialogFocus';

/** Archive-local suggestions still require the existing versioned assignment decision. */
export function PendingTranscriptDialog({
  workspace,
  preferredTargets,
  initialFiles,
  resolutionOnly = false,
  initialProcessing = false,
  onClose,
  onProcessFiles,
  onImportResult,
  onImportResolved,
  report,
  rejection,
}: {
  readonly workspace: PersistentWorkspace;
  readonly preferredTargets?: ReadonlyMap<string, string>;
  readonly initialFiles: readonly File[];
  readonly resolutionOnly?: boolean;
  readonly initialProcessing?: boolean;
  readonly report?: ReactNode;
  readonly rejection?: string;
  readonly onImportResolved?: ResolveTranscriptImport;
  readonly onImportResult?: ReportTranscriptImport;
  onProcessFiles?: (files: readonly File[]) => void;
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
    batchIds,
    changeBatch,
    discardBatch,
    discardingBatch,
    startDiscardBatch,
    cancelDiscardBatch,
    assignBatch,
    documentId,
    preferredId,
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
  } = usePendingTranscriptDialog(
    workspace,
    initialFiles,
    initialProcessing,
    onImportResult,
    onImportResolved,
    preferredTargets,
  );
  const [selectionNotice, setSelectionNotice] = useSelectionNotice('');
  if (invalidated) return null;
  const candidates = workspace.documents.filter((doc) =>
    selected?.candidateDocumentIds.includes(doc.id),
  );
  function chooseFiles(incoming: readonly File[], append: boolean) {
    const accepted = incoming.filter(isTranscriptFile);
    const rejected = incoming.filter((file) => !isTranscriptFile(file));
    setSelectionNotice(
      rejected.map((file) => file.name + ': ' + importSkipReason(file.name)).join(' '),
    );
    if (
      onProcessFiles &&
      incoming.some((file) => isTranscriptFile(file) || /\.(pdf|zip)$/i.test(file.name))
    ) {
      onProcessFiles(incoming);
      return;
    }
    if (accepted.length) setFiles(append ? [...files, ...accepted] : accepted);
  }
  return (
    <div className={styles.backdrop}>
      <div
        className={styles.dialog}
        ref={ref}
        tabIndex={-1}
        data-transcript-drop
        onDragOver={(event) => {
          if (Array.from(event.dataTransfer.types).includes('Files')) event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (resolutionOnly) {
            setSelectionNotice(
              'Bitte zuerst die offenen Zuordnungen abschließen oder den Dialog schließen und Dateien in die Übersicht ziehen.',
            );
            return;
          }
          if (blocked) {
            setSelectionNotice(
              'Weitere Dateien wurden nicht übernommen. Ein Import läuft bereits.',
            );
            return;
          }
          chooseFiles(Array.from(event.dataTransfer.files), true);
        }}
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
            const controls = transcriptDialogControls(event.currentTarget);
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
        <h2 id="pending-title">
          {resolutionOnly ? 'Offene Transkriptzuordnungen' : 'Transkripte importieren'}
        </h2>
        {selectionNotice && <p role="alert">{selectionNotice}</p>}
        {rejection && <p role="alert">{rejection}</p>}
        {initialProcessing && <p role="status">PDF-Import läuft …</p>}
        {resolutionOnly ? (
          <p>
            Die Dateien wurden bereits eingelesen. Fehlt ein passendes PDF, schließe diesen Dialog
            und lade es in der Dokumentübersicht hoch. Wartende Transkripte bleiben vorgemerkt.
          </p>
        ) : (
          <>
            <TranscriptFilePicker
              files={files}
              blocked={blocked}
              onChoose={(incoming) => chooseFiles(incoming, false)}
              onImport={onProcessFiles ? undefined : importSelected}
            />
            <TranscriptImportGuide />
          </>
        )}
        <fieldset disabled={blocked || !state?.page} className={styles.section}>
          <legend>Wartende Transkripte</legend>
          {!state && <p role="status">Importe werden geladen …</p>}
          {state?.page?.items.length === 0 && (
            <p className={styles.emptyState}>
              <span aria-hidden="true">✓</span> Keine wartenden Transkripte.
            </p>
          )}
          {!!state?.page?.items.length && (
            <>
              {(state.page.items.length > 1 || !selected) && (
                <PendingTranscriptSelection
                  rows={state.page.items.map((row) => ({
                    id: row.id,
                    name: row.fileName,
                    hasCandidates: row.candidateDocumentIds.length > 0,
                    detail: (() => {
                      const preferred = preferredTargets?.get(row.id);
                      const id =
                        preferred && row.candidateDocumentIds.includes(preferred)
                          ? preferred
                          : row.candidateDocumentIds.length === 1
                            ? row.candidateDocumentIds[0]
                            : undefined;
                      const candidate = workspace.documents.find((item) => item.id === id);
                      return candidate
                        ? 'PDF-Vorschlag: ' + candidate.title
                        : row.candidateDocumentIds.length > 1
                          ? 'Mehrere passende PDFs. Bitte auswählen.'
                          : row.candidateDocumentIds.length === 1
                            ? 'PDF-Kandidat vorhanden. Bitte Zuordnung prüfen.'
                            : 'Kein passendes PDF verfügbar. Wartet auf PDF-Import.';
                    })(),
                  }))}
                  selected={batchIds}
                  onChange={changeBatch}
                  onReview={assignBatch}
                  onDiscard={startDiscardBatch}
                />
              )}
              {discardingBatch && (
                <TranscriptConfirmation
                  text="Die ausgewählten Importseiten werden endgültig verworfen."
                  action="Verwerfen bestätigen"
                  confirm={discardBatch}
                  cancel={cancelDiscardBatch}
                />
              )}
              <label htmlFor="pending-entry" className={styles.singleChoice}>
                Import auswählen
              </label>
              <p className={styles.hint}>Für die Einzelzuordnung oder zum Prüfen der Details.</p>
              <select
                id="pending-entry"
                value={selected?.id ?? ''}
                onChange={(event) => selectEntry(event.target.value)}
              >
                <option value="">Bitte auswählen</option>
                {state.page.items.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.fileName} · {row.sourceName ?? 'Import'} ·{' '}
                    {new Date(row.importedAt).toLocaleString('de-DE')}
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
                <p className={styles.waitingHint}>
                  Kein passendes PDF in der aktuellen Übersicht verfügbar. Der Import bleibt
                  erhalten.
                </p>
              ) : (
                <>
                  {preferredId && candidates.some((doc) => doc.id === preferredId) && (
                    <p>
                      Vorschlag: neu importiertes PDF aus demselben ZIP. Die Zuordnung muss
                      bestätigt werden.
                    </p>
                  )}
                  {candidates.length > 1 && !preferredId && (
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
                    {candidates.map((doc, index) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.title} ·{' '}
                        {topicPath(workspace.topics, doc.topicId)
                          .map((topic) => topic.name)
                          .join(' / ')}{' '}
                        · {doc.date ?? 'ohne Datum'} · {doc.pages ?? '?'} S.
                        {candidates.length > 1 && ` · Treffer ${index + 1}`}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={styles.primary}
                    disabled={!candidates.some((doc) => doc.id === documentId)}
                    onClick={checkAssignment}
                  >
                    Zuordnung prüfen
                  </button>
                  {confirmed?.present ? (
                    <TranscriptConfirmation
                      text="Das PDF besitzt bereits ein Transkript. Beim Ersetzen gehen dessen bisherige Seiten verloren."
                      action="Vorhandenes Transkript ersetzen"
                      confirm={assign}
                      cancel={cancelAssignment}
                    />
                  ) : (
                    confirmed && (
                      <div className={styles.confirm}>
                        <p>
                          {confirmed.present
                            ? 'Das PDF besitzt bereits ein Transkript. Beim Ersetzen gehen dessen bisherigen Transkriptseiten verloren.'
                            : 'Das Transkript wird dem ausgewählten PDF zugeordnet.'}
                        </p>
                        <button type="button" onClick={cancelAssignment}>
                          Abbrechen
                        </button>
                        <button type="button" className={styles.primary} onClick={assign}>
                          {confirmed.present
                            ? 'Vorhandenes Transkript ersetzen'
                            : 'Zuordnung bestätigen'}
                        </button>
                      </div>
                    )
                  )}
                </>
              )}
              {!discarding ? (
                <button type="button" className={styles.dangerAction} onClick={startDiscard}>
                  Import verwerfen …
                </button>
              ) : (
                <TranscriptConfirmation
                  text="Die gespeicherten Importseiten werden endgültig verworfen."
                  action="Verwerfen bestätigen"
                  confirm={discardSelected}
                  cancel={cancelDiscard}
                />
              )}
            </>
          )}
        </fieldset>
        {report}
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
          <button className={styles.primary} type="button" disabled={blocked} onClick={onClose}>
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}
