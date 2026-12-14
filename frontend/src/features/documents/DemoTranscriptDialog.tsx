import { formatDocumentDate } from './documentDate';
import { formatUi } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
import { archiveNameKey } from './archivePolicy';
import { useState as useSelectionNotice } from 'react';
import { importSkipReason, registerLocalTranscript } from './importResult';
import type { ReactNode } from 'react';
import { prepareTranscriptSources } from './prepareTranscriptSources';
import type { ImportOutcome, ReportTranscriptImport } from './importResult';
import { TranscriptImportGuide } from './TranscriptImportGuide';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { DocumentSummary } from './document.types';
import { isTranscriptFile, type TranscriptImport } from './transcriptImport';
import styles from './PendingTranscriptDialog.module.css';
import { PendingTranscriptSelection } from './PendingTranscriptSelection';
import { TranscriptFilePicker } from './TranscriptFilePicker';
import { transcriptDialogControls } from './transcriptDialogFocus';
import { hasLocalTranscript } from './documentOperations';
import { TranscriptConfirmation } from './TranscriptConfirmation';

/** Local pending imports never invoke the authenticated API. */
export function DemoTranscriptDialog({
  documents,
  initialFiles,
  resolutionOnly = false,
  pending,
  addPending,
  removePending,
  pendingNotice,
  assignPending,
  scopeKey,
  rejection,
  onClose,
  onProcessFiles,
  onImportResult,
  report,
}: {
  documents: readonly DocumentSummary[];
  initialFiles: readonly File[];
  resolutionOnly?: boolean;
  pending: readonly TranscriptImport[];
  addPending: (items: readonly TranscriptImport[]) => void;
  removePending: (entry: TranscriptImport) => void;
  pendingNotice: string;
  assignPending: (entry: TranscriptImport, doc: DocumentSummary, replace: boolean) => void;
  scopeKey: string | AbortSignal;
  rejection?: string;
  report?: ReactNode;
  onImportResult?: ReportTranscriptImport;
  onProcessFiles?: (files: readonly File[]) => void;
  onClose: () => void;
}) {
  const { t, language } = useLocale();
  const [selectionNotice, setSelectionNotice] = useSelectionNotice('');
  const [fileSelection, setFileSelection] = useState({ scope: scopeKey, files: initialFiles });
  const files = fileSelection.scope === scopeKey ? fileSelection.files : [];
  const [selected, setSelected] = useState<TranscriptImport | null>(null);
  const [batch, setBatch] = useState<{
    scope: typeof scopeKey;
    items: readonly TranscriptImport[];
  }>({ scope: scopeKey, items: [] });
  const batchItems =
    batch.scope === scopeKey ? pending.filter((entry) => batch.items.includes(entry)) : [];
  const [documentId, setDocumentId] = useState('');
  const [confirmedTarget, setConfirmedTarget] = useState<DocumentSummary | null>(null);
  const [discardItems, setDiscardItems] = useState<readonly TranscriptImport[]>([]);
  const [message, setMessage] = useState('');
  const [busyScope, setBusyScope] = useState<string | AbortSignal | null>(null);
  const busy = busyScope === scopeKey;
  const alive = useRef(true);
  const active = useRef<string | AbortSignal | null>(null);
  const activeScope = useRef(scopeKey);
  const dialogRef = useRef<HTMLDivElement>(null);
  const addPendingRef = useRef(addPending);
  const item = selected && pending.includes(selected) ? selected : undefined;
  const selectedIndex = item ? pending.indexOf(item) : -1;
  useEffect(() => {
    alive.current = true;
    dialogRef.current?.focus();
    return () => {
      alive.current = false;
    };
  }, []);
  useLayoutEffect(() => {
    activeScope.current = scopeKey;
  }, [scopeKey]);
  useLayoutEffect(() => {
    addPendingRef.current = addPending;
  }, [addPending]);
  const matches = item
    ? documents.filter(
        (doc) =>
          doc.fileName?.normalize('NFC').toLowerCase() ===
          item.fileName.normalize('NFC').toLowerCase(),
      )
    : [];
  const target = matches.find(
    (doc) => doc.id === (documentId || (matches.length === 1 ? matches[0].id : '')),
  );
  async function load() {
    if (active.current === scopeKey) return;
    const loadScope = scopeKey;
    active.current = loadScope;
    setBusyScope(loadScope);
    const finish = () => {
      if (active.current !== loadScope) return;
      active.current = null;
      setBusyScope(null);
    };
    const added: TranscriptImport[] = [];
    const errors: string[] = [];
    const outcomes = new Map<File, ImportOutcome[]>();
    const signal = typeof loadScope === 'string' ? new AbortController().signal : loadScope;
    try {
      const sources = await prepareTranscriptSources(files, signal);
      for (const source of sources) {
        if ('failure' in source) {
          outcomes.set(source.file, [
            { name: source.file.name, status: 'failed', reason: source.failure },
          ]);
          errors.push(source.file.name + ': ' + source.failure);
        } else {
          added.push(...source.entries);
          outcomes.set(
            source.file,
            source.entries.map((transcript) => ({
              name: transcript.fileName,
              status: 'pending',
              transcriptId: registerLocalTranscript(transcript),
            })),
          );
        }
      }
    } catch (failure) {
      const reason = failure instanceof Error ? failure.message : t('imports.import_failed');
      errors.push(reason);
      for (const file of files)
        outcomes.set(file, [{ name: file.name, status: 'not-started', reason }]);
    }
    if (!alive.current) return;
    if (activeScope.current !== loadScope || (typeof loadScope !== 'string' && loadScope.aborted)) {
      finish();
      return;
    }
    if (added.length) addPendingRef.current(added);
    for (const [file, entries] of outcomes) onImportResult?.(file, entries);
    setFileSelection({ scope: loadScope, files: [] });
    setMessage(
      [formatUi(t(added.length === 1 ? 'imports.read_one' : 'imports.read_many'), { count: added.length }), ...errors].join(
        ' ',
      ),
    );
    finish();
  }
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
    if (accepted.length)
      setFileSelection({ scope: scopeKey, files: append ? [...files, ...accepted] : accepted });
  }
  function selectItem(entry: TranscriptImport | null) {
    setSelected(entry);
    setDocumentId('');
    setConfirmedTarget(null);
    setMessage('');
  }
  function assignBatch() {
    const remaining: TranscriptImport[] = [];
    const used = new Set<string>();
    for (const entry of batchItems) {
      const matches = documents.filter(
        (doc) => doc.fileName && archiveNameKey(doc.fileName) === archiveNameKey(entry.fileName),
      );
      const candidate = matches.length === 1 ? matches[0] : undefined;
      if (
        !candidate ||
        hasLocalTranscript(candidate) ||
        used.has(candidate.id) ||
        entry.pages.some(({ page }) => page > (candidate.pages ?? 1))
      ) {
        remaining.push(entry);
        continue;
      }
      used.add(candidate.id);
      assignPending(entry, candidate, false);
    }
    setBatch({ scope: scopeKey, items: remaining });
    selectItem(remaining[0] ?? null);
  }

  function discardBatch() {
    if (busy) return;
    for (const entry of discardItems) if (pending.includes(entry)) removePending(entry);
    setDiscardItems([]);
    setBatch({ scope: scopeKey, items: [] });
    selectItem(null);
  }
  function assign() {
    if (!item || !target) return;
    if (
      item.pages.some((page) =>
        target.pages === null ? page.page !== 1 : page.page > target.pages,
      )
    ) {
      setMessage(t('imports.the_transcript_contains_pages_outside_the_document'));
      return;
    }
    if (hasLocalTranscript(target) && confirmedTarget !== target) {
      setConfirmedTarget(target);
      return;
    }
    assignPending(item, target, confirmedTarget === target);
    setMessage('');
    setConfirmedTarget(null);
    if (batchItems.includes(item)) {
      selectItem(batchItems.find((entry) => entry !== item) ?? null);
      setBatch({ scope: scopeKey, items: batchItems.filter((entry) => entry !== item) });
    }
  }
  return (
    <div className={styles.backdrop}>
      <div
        className={styles.dialog}
        ref={dialogRef}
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
          if (busy) {
            setSelectionNotice(
              t('imports.additional_files_were_not_accepted_an_import_is_already_running'),
            );
            return;
          }
          chooseFiles(Array.from(event.dataTransfer.files), true);
        }}
        role="dialog"
        aria-modal="true"
        aria-label={resolutionOnly ? t('imports.pending_transcript_assignments') : t('workspace.import_transcripts')}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            onClose();
          }
          if (event.key !== 'Tab') return;
          const controls = transcriptDialogControls(event.currentTarget);
          if (!controls.length) {
            event.preventDefault();
            return;
          }
          if (
            event.shiftKey &&
            (document.activeElement === controls[0] || document.activeElement === dialogRef.current)
          ) {
            event.preventDefault();
            controls.at(-1)?.focus();
          } else if (!event.shiftKey && document.activeElement === controls.at(-1)) {
            event.preventDefault();
            controls[0].focus();
          }
        }}
      >
        <h2>{resolutionOnly ? t('imports.pending_transcript_assignments') : t('workspace.import_transcripts')}</h2>
        {selectionNotice && <p role="alert">{selectionNotice}</p>}
        {resolutionOnly ? (
          <p>
            {t('imports.the_files_have_already_been_read_if_a_matching_pdf_is_missing_close_this_dialog_and_upload_it_in_the_document_overview_pending_transcripts_are_retained')}
          </p>
        ) : (
          <>
            <TranscriptFilePicker
              files={files}
              blocked={busy}
              onChoose={(incoming) => chooseFiles(incoming, false)}
              onImport={onProcessFiles ? undefined : () => void load()}
            />
            <TranscriptImportGuide />
          </>
        )}
        <fieldset className={styles.section} disabled={busy}>
          <legend>{t('imports.pending_transcripts')}</legend>
          {pending.length === 0 && (
            <p className={styles.emptyState}>
              <span aria-hidden="true">✓</span>{' '}{t('imports.no_pending_transcripts')}
            </p>
          )}
          {(pending.length > 1 || !item) && (
            <PendingTranscriptSelection
              rows={pending.map((entry, index) => {
                const candidates = documents.filter(
                  (doc) =>
                    doc.fileName && archiveNameKey(doc.fileName) === archiveNameKey(entry.fileName),
                );
                return {
                  id: String(index),
                  name: entry.fileName,
                  hasCandidates: candidates.length > 0,
                  detail:
                    candidates.length === 1
                      ? t('imports.pdf_suggestion_prefix') +
                        candidates[0].title +
                        (hasLocalTranscript(candidates[0]) ? t('imports.replace_confirmation_suffix') : '')
                      : candidates.length
                        ? t('imports.multiple_matching_pdfs_please_select_one')
                        : t('imports.no_matching_pdf_available_waiting_for_pdf_import'),
                };
              })}
              selected={batchItems.map((entry) => String(pending.indexOf(entry)))}
              onChange={(ids) =>
                setBatch({
                  scope: scopeKey,
                  items: pending.filter((_, index) => ids.includes(String(index))),
                })
              }
              onReview={assignBatch}
              onDiscard={() => setDiscardItems(batchItems)}
            />
          )}
          {pending.length > 0 && (
            <label className={styles.singleChoice}>
              {t('imports.select_import')}
              <select
                value={selectedIndex < 0 ? '' : String(selectedIndex)}
                onChange={(event) => {
                  selectItem(
                    event.target.value ? (pending[Number(event.target.value)] ?? null) : null,
                  );
                }}
              >
                <option value="">{t('admin.pleaseChoose')}</option>
                {pending.map((entry, i) => (
                  <option key={i} value={i}>
                    {entry.fileName} · {entry.sourceName}
                  </option>
                ))}
              </select>
            </label>
          )}
          {item && (
            <>
              <label>
                {t('imports.matching_pdf')}
                <select
                  value={target?.id ?? ''}
                  disabled={!matches.length}
                  onChange={(event) => {
                    setDocumentId(event.target.value);
                    setConfirmedTarget(null);
                  }}
                >
                  <option value="">{t('admin.pleaseChoose')}</option>
                  {matches.map((doc, index) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.title} · {language === 'en' ? formatDocumentDate(doc.date, language) : (doc.date ?? t('workspace.no_date'))} · {doc.pages ?? '?'} {t('imports.pages_short')}
                      {matches.length > 1 && formatUi(t('imports.match_number'), { number: index + 1 })}
                    </option>
                  ))}
                </select>
              </label>
              {matches.length > 1 && (
                <p>{t('imports.multiple_pdfs_have_the_same_name_select_the_correct_document')}</p>
              )}
              {matches.length === 0 && (
                <p className={styles.waitingHint}>
                  {t('imports.no_matching_pdf_available_the_import_remains_pending')}
                </p>
              )}
              {target && confirmedTarget === target && hasLocalTranscript(target) ? (
                <TranscriptConfirmation
                  text={t('imports.the_pdf_already_has_a_transcript_replacing_it_removes_its_existing_pages')}
                  action={t('imports.replace_existing_transcript')}
                  confirm={assign}
                  cancel={() => setConfirmedTarget(null)}
                />
              ) : (
                <button
                  type="button"
                  className={styles.primary}
                  disabled={!target}
                  onClick={assign}
                >
                  {t('imports.confirm_assignment')}
                </button>
              )}
              <button
                type="button"
                className={styles.dangerAction}
                onClick={() => {
                  setConfirmedTarget(null);
                  setDiscardItems([item]);
                }}
              >
                {t('imports.discard_import')}
              </button>
            </>
          )}
          {discardItems.length > 0 && (
            <TranscriptConfirmation
              text={t('imports.the_selected_imported_pages_will_be_permanently_discarded')}
              action={t('imports.confirm_discard')}
              confirm={discardBatch}
              cancel={() => setDiscardItems([])}
            />
          )}
        </fieldset>
        {report}
        {rejection && <p role="alert">{rejection}</p>}
        {message && <p role="status">{message}</p>}
        {pendingNotice && <p role="status">{pendingNotice}</p>}
        <div className={styles.actions}>
          <button className={styles.primary} type="button" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
