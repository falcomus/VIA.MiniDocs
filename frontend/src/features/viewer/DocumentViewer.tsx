import { documentKindKey } from '../documents/documentKindLabel';
import { formatUi, type MessageKey } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
import { useViewerDownload } from './useViewerDownload';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { DocumentSummary } from '../documents/document.types';
import { metadataErrorKey, sameMetadata, type DocumentMetadataChange } from '../documents/documentMetadata';
import { MetadataEditor } from './MetadataEditor';
import type { Topic } from '../topics/topic.types';
import type { TagDefinition } from '../documents/tags';
import { TagChips } from '../documents/TagChips';
import { TranscriptStatus } from '../documents/DocumentSummary';
import { formatDocumentDate } from '../documents/documentDate';
import { openViewerTab, startPage } from './viewerModel';
import type { ViewerSession } from './viewerModel';
import { TranscriptPane } from './TranscriptPane';
import type { TranscriptOperation } from '../documents/transcriptOperations';
import { DocumentPagePane } from './DocumentPagePane';
import type { DocumentPageSourceResolver } from './DocumentPagePane';
import { Icon } from '../../components/Icon';
import styles from './DocumentViewer.module.css';
import { usePersistentTranscript } from './usePersistentTranscript';
import type { TranscriptSource } from './usePersistentTranscript';
export function DocumentViewer({
  session,
  documents,
  topics,
  tags,
  onClose,
  downloadScope,
  initialPage,
  onEditTranscript,
  onMoveTopic,
  onPdfPages,
  getSource,
  owner,
  onReturnOverview,
  transcriptSource,
  onTranscriptChanged,
  onSaveMetadata,
  metadataSaveError,
  metadataUnavailable,
}: {
  readonly session: ViewerSession;
  readonly documents: readonly DocumentSummary[];
  readonly topics: readonly Topic[];
  readonly tags: readonly TagDefinition[];
  readonly downloadScope?: AbortSignal;
  readonly onClose?: () => void;
  readonly initialPage?: number;
  readonly getSource: DocumentPageSourceResolver;
  readonly owner?: string;
  readonly onReturnOverview?: () => void;
  readonly transcriptSource?: TranscriptSource;
  readonly onTranscriptChanged?: () => void;
  readonly onSaveMetadata?: (change: DocumentMetadataChange) => Promise<boolean>;
  readonly metadataSaveError?: string;
  readonly metadataUnavailable?: boolean;
  readonly onEditTranscript: (id: string, operation: TranscriptOperation) => void;
  readonly onMoveTopic: (id: string, topicId: string) => void;
  readonly onPdfPages?: (id: string, blob: Blob, pages: number) => void;
}) {
  const { t, language } = useLocale();
  const [id, setId] = useState(session.id);
  const metadata = documents.find((doc) => doc.id === id);
  const transcript = usePersistentTranscript(transcriptSource, id, metadata, onTranscriptChanged);
  const current = transcriptSource ? transcript.document : metadata;
  const pdfDownload = useViewerDownload(current, downloadScope ?? transcriptSource?.session);
  const transcriptBlocked = Boolean(transcriptSource && (transcript.dirty || transcript.busy));
  const [draft, setDraft] = useState<DocumentMetadataChange | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<MessageKey | ''>('');
  type Destination = 'previous' | 'next' | 'close' | 'return' | 'tab';
  const [destination, setDestination] = useState<Destination | null>(null);
  const savingRef = useRef(false);
  const metadataButton = useRef<HTMLButtonElement>(null);
  const restoreMetadataFocus = useRef(false);
  const dirty = Boolean(draft && !sameMetadata(draft.expected, draft.fields));
  const blocked = transcriptBlocked || saving;
  const scope = downloadScope ?? transcriptSource?.session;
  useEffect(() => {
    if (!dirty && !saving) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, saving]);
  useLayoutEffect(() => {
    if (!draft && restoreMetadataFocus.current) {
      restoreMetadataFocus.current = false;
      metadataButton.current?.focus();
    }
  }, [draft]);
  const source = getSource(id) ?? { kind: 'pdf', blob: null };
  const [page, setPage] = useState(() =>
    current ? (initialPage ?? startPage(current, session.hits[id])) : 1,
  );
  const [zoom, setZoom] = useState(100);
  const [navigation, setNavigation] = useState(0);
  const navigateToPage = (next: number) => {
    setPage(next);
    setNavigation((value) => value + 1);
  };
  const [tabError, setTabError] = useState<MessageKey | ''>('');
  const [split, setSplit] = useState(56);
  const [syncScroll, setSyncScroll] = useState(true);
  const body = useRef<HTMLDivElement>(null);
  const splitter = useRef<HTMLDivElement>(null);
  const pageSelect = useRef<HTMLSelectElement>(null);
  const dragPointer = useRef<number | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const previousPage = useRef<HTMLButtonElement>(null);
  const nextPage = useRef<HTMLButtonElement>(null);
  const previousDocument = useRef<HTMLButtonElement>(null);
  const nextDocument = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<React.RefObject<HTMLButtonElement | null> | null>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }, []);
  useEffect(() => {
    function handleResize() {
      const element = splitter.current;
      if (!element || getComputedStyle(element).display !== 'none') return;
      if (dragPointer.current !== null && element.hasPointerCapture(dragPointer.current))
        element.releasePointerCapture(dragPointer.current);
      dragPointer.current = null;
      if (document.activeElement === element) pageSelect.current?.focus();
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  useLayoutEffect(() => {
    pendingFocus.current?.current?.focus();
    pendingFocus.current = null;
  }, [page, id]);
  const ids = session.ids.filter((item) => documents.some((doc) => doc.id === item));
  const index = ids.indexOf(id);
  const step = (offset: number) => {
    const next = documents.find((doc) => doc.id === ids[index + offset]);
    if (next) {
      if (
        offset > 0 &&
        index + offset === ids.length - 1 &&
        document.activeElement === nextDocument.current
      )
        pendingFocus.current = previousDocument;
      if (offset < 0 && index + offset === 0 && document.activeElement === previousDocument.current)
        pendingFocus.current = nextDocument;
      setId(next.id);
      navigateToPage(startPage(next, session.hits[next.id]));
    }
  };
  const pages =
    current?.pages && Number.isInteger(current.pages) && current.pages > 0 ? current.pages : 1;
  const validPage = Math.max(1, Math.min(page, pages));
  function navigate(destination: Destination) {
    if (destination === 'previous' || destination === 'next') step(destination === 'previous' ? -1 : 1);
    else if (destination === 'close') onClose?.();
    else if (destination === 'return') {
      if (onReturnOverview) onReturnOverview();
      else window.location.assign(window.location.pathname);
    } else if (current && !openViewerTab(current.id, validPage, undefined, owner))
      setTabError('viewer.the_document_tab_could_not_be_opened');
  }
  function endEdit(next: Destination | null) {
    restoreMetadataFocus.current = !next;
    setDraft(null);
    setDestination(null);
    setSaveError('');
    if (next) navigate(next);
  }
  function requestNavigation(next: Destination) {
    if (blocked || savingRef.current) return;
    if (dirty) setDestination(next);
    else endEdit(next);
  }
  async function saveMetadata() {
    if (!draft || !onSaveMetadata || savingRef.current || scope?.aborted) return;
    const fields = { ...draft.fields, title: draft.fields.title.trim() };
    const problem = metadataErrorKey(fields);
    if (problem) { setSaveError(problem); return; }
    if (!metadata || metadata.id !== draft.id || !sameMetadata(metadata, draft.expected) ||
        metadata.etag !== draft.etag) {
      setSaveError('viewer.the_document_version_changed_copy_or_discard_your_draft_and_reopen_the_editor');
      return;
    }
    if (sameMetadata(fields, draft.expected)) { endEdit(destination); return; }
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    try {
      const confirmed = await onSaveMetadata({ ...draft, fields });
      if (scope?.aborted) return;
      if (confirmed) endEdit(destination);
      else setSaveError('viewer.save_not_confirmed_your_draft_is_retained_check_the_current_version_before_saving_again');
    } catch {
      if (!scope?.aborted) setSaveError('viewer.save_not_confirmed_your_draft_is_retained');
    } finally {
      savingRef.current = false;
      if (!scope?.aborted) setSaving(false);
    }
  }
  const topicOptions: { topic: Topic; depth: number }[] = [];
  const walk = (parentId: string | null, depth: number) => {
    topics
      .filter((topic) => topic.parentId === parentId)
      .sort(
        (a, b) =>
          Number(!!b.systemKey) - Number(!!a.systemKey) || a.name.localeCompare(b.name, 'de'),
      )
      .forEach((topic) => {
        topicOptions.push({ topic, depth });
        walk(topic.id, depth + 1);
      });
  };
  walk(null, 0);
  const fileDetails = current
    ? `${current.fileName ?? '—'} · ${t(documentKindKey(current.kind))} · ${
        current.pages === null ? t('workspace.page_count_unknown') : formatUi(t('viewer.pages_count'), { count: current.pages })
      }`
    : '';
  return (
    <div className={onClose ? styles.backdrop : styles.standalone}>
      <div
        ref={ref}
        className={styles.viewer}
        role={onClose ? 'dialog' : undefined}
        aria-modal={onClose ? 'true' : undefined}
        aria-labelledby="viewer-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && onClose) {
            event.stopPropagation();
            requestNavigation('close');
            return;
          }
          if (event.key === 'Tab' && onClose) {
            const controls = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                'button:not(:disabled), select:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href], [role=separator][tabindex="0"]',
              ),
            ).filter((control) => !control.closest('[inert]'));
            if (event.shiftKey && document.activeElement === controls[0]) {
              event.preventDefault();
              controls.at(-1)?.focus();
            } else if (!event.shiftKey && document.activeElement === controls.at(-1)) {
              event.preventDefault();
              controls[0]?.focus();
            }
          }
          if (
            (event.target as HTMLElement).closest(
              'input,select,textarea,[role=separator],[contenteditable="true"]',
            )
          )
            return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            event.stopPropagation();
            requestNavigation(event.key === 'ArrowLeft' ? 'previous' : 'next');
          }
        }}
      >
        <header className={styles.header}>
          <nav className={styles.documentNavigation} aria-label={t('viewer.document_navigation')}>
            <button
              ref={previousDocument}
              className={styles.iconButton}
              type="button"
              aria-label={t('viewer.previous_document')}
              title={t('viewer.previous_document')}
              disabled={blocked || index <= 0}
              onClick={() => requestNavigation('previous')}
            >
              <Icon name="chevron" className={styles.previousIcon} />
            </button>
            {index >= 0 && ids.length > 1 && (
              <span
                className={styles.documentCounter}
                aria-label={formatUi(t('viewer.document_counter'), { index: index + 1, count: ids.length })}
              >
                {index + 1} / {ids.length}
              </span>
            )}
            <button
              ref={nextDocument}
              className={styles.iconButton}
              type="button"
              aria-label={t('viewer.next_document')}
              title={t('viewer.next_document')}
              disabled={blocked || index < 0 || index >= ids.length - 1}
              onClick={() => requestNavigation('next')}
            >
              <Icon name="chevron" />
            </button>
          </nav>
          <h1 id="viewer-title" title={current?.title}>
            {current?.title ?? t('viewer.document_not_found')}
          </h1>
          <div className={styles.headerActions}>
            <button
              className={`${styles.actionButton} ${styles.downloadButton}`}
              type="button"
              disabled={!current?.fileName || pdfDownload.busy}
              onClick={() => void pdfDownload.download()}
            >
              <Icon name="download" />{' '}{t('viewer.download_pdf')}
            </button>
            {current && onClose && (
              <button
                className={`${styles.actionButton} ${styles.newTabButton}`}
                type="button"
                disabled={blocked}
                aria-label={t('workspace.open_in_new_tab')}
                onClick={() => requestNavigation('tab')}
              >
                <Icon name="external" />{' '}{t('viewer.new_tab')}
              </button>
            )}
            {onClose ? (
              <button
                className={`${styles.iconButton} ${styles.closeButton}`}
                type="button"
                aria-label={t('common.close')}
                title={t('viewer.close_escape')}
                disabled={blocked}
                onClick={() => requestNavigation('close')}
              >
                <Icon name="x" />
              </button>
            ) : onReturnOverview ? (
              <button
                className={styles.actionButton}
                type="button"
                disabled={blocked}
                onClick={() => requestNavigation('return')}
              >
                {t('viewer.back_to_document_overview')}
              </button>
            ) : (
              <a
                className={styles.actionButton}
                href={window.location.pathname}
                onClick={(event) => {
                  if (blocked || draft) {
                    event.preventDefault();
                    requestNavigation('return');
                  }
                }}
              >
                {t('viewer.back_to_document_overview')}
              </a>
            )}
          </div>
        </header>
        {pdfDownload.error && <p role="alert">{pdfDownload.error}</p>}
        {tabError && <p role="alert">{t(tabError)}</p>}
        {draft && <MetadataEditor fields={draft.fields} busy={saving}
          error={saveError ? [t(saveError), metadataSaveError].filter(Boolean).join(' ') : ''}
          leaving={destination !== null}
          onChange={(fields) => { setDraft({ ...draft, fields }); setSaveError(''); }}
          onSave={() => void saveMetadata()}
          onDiscard={() => endEdit(destination)}
          onContinue={() => setDestination(null)} />}
        {current ? (
          <>
            <div className={styles.meta}>
              <span className={styles.metaLabel}>{t('workspace.date')}</span>
              <span className={styles.metaValue}>{formatDocumentDate(current.date, language)}</span>
              {onSaveMetadata && <button type="button" className={styles.actionButton}
                ref={metadataButton} disabled={Boolean(draft) || blocked || metadataUnavailable}
                onClick={() => {
                  const expected = { title: current.title, date: current.date };
                  setDraft({ id: current.id, etag: current.etag, expected, fields: expected });
                }}>{t('viewer.edit_title_and_date')}</button>}
              <label className={styles.metaLabel}>
                {t('workspace.topic')}
                <select
                  className={styles.topicSelect}
                  value={current.topicId}
                  disabled={Boolean(draft)}
                  onChange={(event) => onMoveTopic(current.id, event.target.value)}
                >
                  {topicOptions.map(({ topic, depth }) => (
                    <option key={topic.id} value={topic.id}>
                      {'\u00a0'.repeat(depth * 3)}
                      {topic.systemKey === 'UNASSIGNED' ? t('workspace.unassigned') : topic.name}
                    </option>
                  ))}
                </select>
              </label>
              <span className={styles.metaLabel}>{t('viewer.tags')}</span>
              <TagChips ids={current.tagIds} tags={tags} />
              <TranscriptStatus document={current} />
              {session.hits[id]?.term && startPage(current, session.hits[id]) === validPage && (
                <span className={styles.searchHit}>{formatUi(t('viewer.search_match_value'), { term: session.hits[id]?.term ?? '' })}</span>
              )}
              <span className={styles.fileInfo} title={fileDetails}>
                {fileDetails}
              </span>
              {!onClose && !transcriptSource && (
                <span className={styles.tabNotice}>
                  {owner
                    ? t('viewer.changes_are_sent_to_the_open_document_overview_they_are_not_saved_permanently')
                    : t('viewer.changes_from_other_tabs_are_not_applied_and_are_not_saved_permanently')}
                </span>
              )}
            </div>
            <div
              ref={body}
              className={styles.body}
              inert={Boolean(draft)}
              style={{ '--split': split + '%' } as React.CSSProperties}
            >
              <div
                id="viewer-document-pane"
                className={styles.pages}
                tabIndex={0}
                aria-label={t('viewer.document_pane')}
                onScroll={(event) => {
                  if (!syncScroll || source.kind !== 'demo' || !editor.current) return;
                  const origin = event.currentTarget;
                  const max = origin.scrollHeight - origin.clientHeight;
                  const target = editor.current;
                  if (max > 0)
                    target.scrollTop =
                      (origin.scrollTop / max) *
                      Math.max(0, target.scrollHeight - target.clientHeight);
                }}
              >
                <div className={styles.pageControls} role="toolbar" aria-label={t('viewer.document_view')}>
                  {(source.kind === 'demo' || source.blob || current?.demoUrl) && (
                    <div className={styles.zoomControls}>
                      <button
                        className={styles.toolbarButton}
                        type="button"
                        aria-label={t('viewer.zoom_out')}
                        title={t('viewer.zoom_out')}
                        disabled={zoom <= 50}
                        onClick={() => setZoom((value) => Math.max(50, value - 10))}
                      >
                        −
                      </button>
                      <input
                        className={styles.zoomSlider}
                        type="range"
                        aria-label={t('viewer.viewer_zoom')}
                        min="50"
                        max="200"
                        step="10"
                        value={zoom}
                        onChange={(event) => setZoom(Number(event.target.value))}
                      />
                      <button
                        className={styles.toolbarButton}
                        type="button"
                        aria-label={t('viewer.zoom_in')}
                        title={t('viewer.zoom_in')}
                        disabled={zoom >= 200}
                        onClick={() => setZoom((value) => Math.min(200, value + 10))}
                      >
                        <Icon name="plus" />
                      </button>
                      <span className={styles.zoomValue}>{zoom} %</span>
                    </div>
                  )}
                  {current.pages === null ? (
                    <span className={styles.pageLoading}>
                      {t('viewer.loading_pdf_the_page_count_is_not_known_yet')}
                    </span>
                  ) : (
                    <div className={styles.pageNavigation}>
                      <button
                        ref={previousPage}
                        className={styles.toolbarButton}
                        type="button"
                        aria-label={t('viewer.previous_page')}
                        title={t('viewer.previous_page')}
                        disabled={validPage <= 1}
                        onClick={() => {
                          if (validPage === 2) pendingFocus.current = nextPage;
                          navigateToPage(validPage - 1);
                        }}
                      >
                        <Icon name="chevron" className={styles.previousIcon} />
                      </button>
                      <label className={styles.pagePicker}>
                        {t('viewer.page')}
                        <select
                          ref={pageSelect}
                          aria-label={t('viewer.page')}
                          value={validPage}
                          onChange={(event) => navigateToPage(Number(event.target.value))}
                        >
                          {Array.from({ length: pages }, (_, i) => (
                            <option key={i + 1} value={i + 1}>
                              {i + 1}
                            </option>
                          ))}
                        </select>
                        {t('viewer.of')} {pages}
                      </label>
                      <button
                        ref={nextPage}
                        className={styles.toolbarButton}
                        type="button"
                        aria-label={t('viewer.next_page')}
                        title={t('viewer.next_page')}
                        disabled={validPage >= pages}
                        onClick={() => {
                          if (validPage + 1 === pages) pendingFocus.current = previousPage;
                          navigateToPage(validPage + 1);
                        }}
                      >
                        <Icon name="chevron" />
                      </button>
                    </div>
                  )}
                </div>
                <div className={styles.pageViewport}>
                  <DocumentPagePane
                    source={source}
                    document={current}
                    page={validPage}
                    zoom={zoom}
                    navigation={navigation}
                    onVisiblePage={setPage}
                    onPdfLoaded={(blob, count) => {
                      onPdfPages?.(current.id, blob, count);
                      setPage((previous) => Math.max(1, Math.min(previous, count)));
                    }}
                  />
                </div>
              </div>
              <div
                ref={splitter}
                className={styles.splitter}
                role="separator"
                aria-label={t('viewer.document_pane_width')}
                aria-controls="viewer-document-pane"
                aria-orientation="vertical"
                aria-valuemin={25}
                aria-valuemax={75}
                aria-valuenow={split}
                tabIndex={0}
                onKeyDown={(event) => {
                  const value =
                    event.key === 'Home'
                      ? 25
                      : event.key === 'End'
                        ? 75
                        : event.key === 'ArrowLeft'
                          ? split - (event.shiftKey ? 10 : 1)
                          : event.key === 'ArrowRight'
                            ? split + (event.shiftKey ? 10 : 1)
                            : null;
                  if (value !== null) {
                    event.preventDefault();
                    event.stopPropagation();
                    setSplit(Math.max(25, Math.min(75, value)));
                  }
                }}
                onPointerDown={(event) => {
                  if (event.button !== 0 || dragPointer.current !== null) return;
                  event.preventDefault();
                  event.currentTarget.focus();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  dragPointer.current = event.pointerId;
                }}
                onPointerMove={(event) => {
                  if (
                    dragPointer.current !== event.pointerId ||
                    !event.currentTarget.hasPointerCapture(event.pointerId) ||
                    !body.current
                  )
                    return;
                  const rect = body.current.getBoundingClientRect();
                  if (rect.width > 0)
                    setSplit(
                      Math.max(
                        25,
                        Math.min(75, Math.round(((event.clientX - rect.left) / rect.width) * 100)),
                      ),
                    );
                }}
                onPointerUp={(event) => {
                  if (dragPointer.current !== event.pointerId) return;
                  if (event.currentTarget.hasPointerCapture(event.pointerId))
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  dragPointer.current = null;
                }}
                onPointerCancel={(event) => {
                  if (dragPointer.current !== event.pointerId) return;
                  if (event.currentTarget.hasPointerCapture(event.pointerId))
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  dragPointer.current = null;
                }}
                onLostPointerCapture={(event) => {
                  if (dragPointer.current === event.pointerId) dragPointer.current = null;
                }}
              />
              <TranscriptPane
                key={current.id}
                document={current}
                page={validPage}
                editorRef={editor}
                onPageChange={navigateToPage}
                syncControl={
                  source.kind === 'demo' || source.blob || current.demoUrl
                    ? { checked: syncScroll, onChange: setSyncScroll }
                    : undefined
                }
                followPage={source.kind === 'demo' || syncScroll}
                persistent={transcriptSource ? transcript : undefined}
                onEdit={
                  transcriptSource
                    ? transcript.edit
                    : (operation) => onEditTranscript(current.id, operation)
                }
              />
            </div>
          </>
        ) : (
          <div>
            <p role="alert">{t('viewer.the_requested_document_is_unavailable')}</p>
            {transcriptBlocked && (
              <>
                <p>
                  {t('viewer.copy_any_unconfirmed_drafts_before_reloading_the_server_version')}
                </p>
                {Array.from(transcript.drafts ?? [], ([number, text]) => (
                  <textarea
                    key={number}
                    aria-label={formatUi(t('viewer.unsaved_draft_page'), { page: number })}
                    value={text}
                    readOnly
                  />
                ))}
                <button type="button" disabled={transcript.busy} onClick={transcript.reload}>
                  {t('workspace.reload')}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
