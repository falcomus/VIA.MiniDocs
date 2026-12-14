import { formatDocumentDate } from './documentDate';
import { formatUi } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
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
  const { t, language } = useLocale();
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
      rejected.map((file) => file.name + ': ' + importSkipReason(file.name, language)).join(' '),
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
              t('imports.first_complete_the_pending_assignments_or_close_the_dialog_and_drag_files_into_the_overview'),
            );
            return;
          }
          if (blocked) {
            setSelectionNotice(
              t('imports.additional_files_were_not_accepted_an_import_is_already_running'),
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
          {resolutionOnly ? t('imports.pending_transcript_assignments') : t('workspace.import_transcripts')}
        </h2>
        {selectionNotice && <p role="alert">{selectionNotice}</p>}
        {rejection && <p role="alert">{rejection}</p>}
        {initialProcessing && <p role="status">{t('imports.pdf_import_in_progress')}</p>}
        {resolutionOnly ? (
          <p>
            {t('imports.the_files_have_already_been_read_if_a_matching_pdf_is_missing_close_this_dialog_and_upload_it_in_the_document_overview_pending_transcripts_are_retained')}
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
          <legend>{t('imports.pending_transcripts')}</legend>
          {!state && <p role="status">{t('imports.loading_imports')}</p>}
          {state?.page?.items.length === 0 && (
            <p className={styles.emptyState}>
              <span aria-hidden="true">✓</span>{' '}{t('imports.no_pending_transcripts')}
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
                        ? t('imports.pdf_suggestion_prefix') + candidate.title
                        : row.candidateDocumentIds.length > 1
                          ? t('imports.multiple_matching_pdfs_please_select_one')
                          : row.candidateDocumentIds.length === 1
                            ? t('imports.a_candidate_pdf_is_available_review_the_assignment')
                            : t('imports.no_matching_pdf_available_waiting_for_pdf_import');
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
                  text={t('imports.the_selected_imported_pages_will_be_permanently_discarded')}
                  action={t('imports.confirm_discard')}
                  confirm={discardBatch}
                  cancel={cancelDiscardBatch}
                />
              )}
              <label htmlFor="pending-entry" className={styles.singleChoice}>
                {t('imports.select_import')}
              </label>
              <p className={styles.hint}>{t('imports.for_individual_assignment_or_reviewing_details')}</p>
              <select
                id="pending-entry"
                value={selected?.id ?? ''}
                onChange={(event) => selectEntry(event.target.value)}
              >
                <option value="">{t('admin.pleaseChoose')}</option>
                {state.page.items.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.fileName} · {row.sourceName ?? 'Import'} ·{' '}
                    {new Date(row.importedAt).toLocaleString(language === 'en' ? 'en-GB' : 'de-DE')}
                  </option>
                ))}
              </select>
            </>
          )}
          {selected && (
            <>
              <dl className={styles.metadata}>
                {Object.entries({
                  [t('workspace.title')]: selected.meta.title,
                  [t('workspace.date')]: selected.meta.date,
                  [t('workspace.topic')]: selected.meta.topic,
                  [t('viewer.tags')]: selected.meta.tags,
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
                  {t('imports.no_matching_pdf_is_available_in_the_current_overview_the_import_is_retained')}
                </p>
              ) : (
                <>
                  {preferredId && candidates.some((doc) => doc.id === preferredId) && (
                    <p>
                      {t('imports.suggestion_newly_imported_pdf_from_the_same_zip_the_assignment_must_be_confirmed')}
                    </p>
                  )}
                  {candidates.length > 1 && !preferredId && (
                    <p>
                      {t('imports.multiple_pdfs_have_the_same_name_choose_the_intended_document')}
                    </p>
                  )}
                  <label htmlFor="pending-document">{t('imports.matching_pdf')}</label>
                  <select
                    id="pending-document"
                    value={documentId}
                    onChange={(event) => selectDocument(event.target.value)}
                  >
                    <option value="">{t('admin.pleaseChoose')}</option>
                    {candidates.map((doc, index) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.title} ·{' '}
                        {topicPath(workspace.topics, doc.topicId)
                          .map((topic) => topic.name)
                          .join(' / ')}{' '}
                        · {language === 'en' ? formatDocumentDate(doc.date, language) : (doc.date ?? t('workspace.no_date'))} · {doc.pages ?? '?'} {t('imports.pages_short')}
                        {candidates.length > 1 && formatUi(t('imports.match_number'), { number: index + 1 })}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={styles.primary}
                    disabled={!candidates.some((doc) => doc.id === documentId)}
                    onClick={checkAssignment}
                  >
                    {t('imports.review_assignment')}
                  </button>
                  {confirmed?.present ? (
                    <TranscriptConfirmation
                      text={t('imports.the_pdf_already_has_a_transcript_replacing_it_removes_its_existing_pages')}
                      action={t('imports.replace_existing_transcript')}
                      confirm={assign}
                      cancel={cancelAssignment}
                    />
                  ) : (
                    confirmed && (
                      <div className={styles.confirm}>
                        <p>
                          {confirmed.present
                            ? t('imports.the_pdf_already_has_a_transcript_replacing_it_removes_the_existing_transcript_pages')
                            : t('imports.the_transcript_will_be_assigned_to_the_selected_pdf')}
                        </p>
                        <button type="button" onClick={cancelAssignment}>
                          {t('workspace.cancel')}
                        </button>
                        <button type="button" className={styles.primary} onClick={assign}>
                          {confirmed.present
                            ? t('imports.replace_existing_transcript')
                            : t('imports.confirm_assignment')}
                        </button>
                      </div>
                    )
                  )}
                </>
              )}
              {!discarding ? (
                <button type="button" className={styles.dangerAction} onClick={startDiscard}>
                  {t('imports.discard_import_ellipsis')}
                </button>
              ) : (
                <TranscriptConfirmation
                  text={t('imports.the_saved_imported_pages_will_be_permanently_discarded')}
                  action={t('imports.confirm_discard')}
                  confirm={discardSelected}
                  cancel={cancelDiscard}
                />
              )}
            </>
          )}
        </fieldset>
        {report}
        {state?.error && <p role="alert">{t(state.error)}</p>}
        {failure && <p role="alert">{failure}</p>}
        {workspace.error && <p role="alert">{workspace.error}</p>}
        {notice && <p role="status">{notice}</p>}
        <div className={styles.actions}>
          <button type="button" disabled={blocked} onClick={refresh}>
            {t('workspace.reload')}
          </button>
          {state?.page?.nextCursor && (
            <button type="button" disabled={blocked} onClick={nextPage}>
              {t('imports.more_imports')}
            </button>
          )}
          <button className={styles.primary} type="button" disabled={blocked} onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
