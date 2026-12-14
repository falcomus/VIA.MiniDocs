import { formatUi, type MessageKey } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { DocumentSummary } from '../documents/document.types';
import { findTranscriptMatches, countReplaceMatches } from '../documents/transcriptOperations';
import type { TranscriptMatch, TranscriptOperation } from '../documents/transcriptOperations';
import { Icon } from '../../components/Icon';
import styles from './TranscriptPane.module.css';
import type { PersistentTranscript } from './usePersistentTranscript';
export function TranscriptPane({
  document,
  page,
  onPageChange,
  onEdit,
  editorRef,
  followPage = true,
  syncControl,
  persistent,
}: {
  readonly document: DocumentSummary;
  readonly persistent?: PersistentTranscript;
  readonly page: number;
  readonly onPageChange: (page: number) => void;
  readonly onEdit: (operation: TranscriptOperation) => void;
  readonly editorRef?: React.RefObject<HTMLTextAreaElement | null>;
  readonly followPage?: boolean;
  readonly syncControl?: {
    readonly checked: boolean;
    readonly onChange: (checked: boolean) => void;
  };
}) {
  const { t } = useLocale();
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [cursor, setCursor] = useState(-1);
  const [selection, setSelection] = useState<TranscriptMatch | null>(null);
  const [notice, setNotice] = useState<{ key: MessageKey; count?: number } | null>(null);
  const fallbackInput = useRef<HTMLTextAreaElement>(null);
  const input = editorRef ?? fallbackInput;
  const matches = useMemo(() => findTranscriptMatches(document, query), [document, query]);
  const current = cursor >= 0 && cursor < matches.length ? cursor : -1;
  const texts = useMemo(
    () => new Map(document.transcript?.pages.map((part) => [part.page, part.text])),
    [document.transcript],
  );
  const activeCard = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (followPage && !activeCard.current?.contains(window.document.activeElement))
      activeCard.current?.scrollIntoView?.({ block: 'nearest' });
  }, [page, followPage]);
  useLayoutEffect(() => {
    if (selection && selection.page === page) {
      input.current?.focus();
      input.current?.setSelectionRange(selection.start, selection.end);
    }
  }, [input, page, selection]);
  function go(offset: number) {
    if (!matches.length) return;
    const index =
      current < 0
        ? offset > 0
          ? 0
          : matches.length - 1
        : (current + offset + matches.length) % matches.length;
    setCursor(index);
    setSelection(matches[index]);
    onPageChange(matches[index].page);
  }
  const editDisabled = Boolean(persistent && (!persistent.ready || persistent.busy));
  const singlePage = (document.pages ?? 1) === 1;
  function replaceOne() {
    if (editDisabled) return;
    const match = matches[current < 0 ? 0 : current];
    if (!match) return;
    input.current?.focus();
    onEdit({ kind: 'replace-one', match, query, replacement });
    setSelection(null);
    setCursor(-1);
    if (!persistent) setNotice({ key: 'viewer.match_replaced_if_the_text_changed' });
  }
  function replaceAll() {
    if (editDisabled || persistent?.dirty) return;
    const count = countReplaceMatches(document, query);
    if (!count) {
      setNotice({ key: 'viewer.no_exact_matches_to_replace' });
      return;
    }
    input.current?.focus();
    onEdit({ kind: 'replace-all', query, replacement });
    setSelection(null);
    setCursor(-1);
    if (!persistent) setNotice({ key: count === 1 ? 'viewer.replace_count_one' : 'viewer.replace_count_many', count });
  }
  return (
    <section className={styles.pane} aria-label={t('workspace.transcript')}>
      <header className={styles.heading}>
        <h2>{formatUi(t('viewer.transcript_page_heading'), { page })}</h2>
        <span>
          {document.transcript
            ? document.transcript.edited
              ? persistent
                ? t('viewer.edited')
                : t('viewer.edited_this_session_only')
              : t('viewer.available')
            : persistent && document.transcript === undefined
              ? t('workspace.transcript_status_not_loaded_yet')
              : t('workspace.no_transcript_yet')}
        </span>
      </header>
      <div className={styles.search}>
        <div className={styles.group} role="group" aria-label={t('viewer.search_transcript')}>
          <input
            value={query}
            aria-label={t('viewer.search')}
            placeholder={t('viewer.search')}
            aria-describedby="transcript-search-help"
            onChange={(event) => {
              setQuery(event.target.value);
              setCursor(-1);
              setSelection(null);
              setNotice(null);
            }}
          />
          <button
            className={styles.iconButton}
            aria-label={t('viewer.previous_match')}
            title={t('viewer.previous_match')}
            disabled={!matches.length}
            onClick={() => go(-1)}
          >
            <Icon name="chevron" className={styles.previousIcon} />
          </button>
          <button
            className={styles.iconButton}
            aria-label={t('viewer.next_match')}
            title={t('viewer.next_match')}
            disabled={!matches.length}
            onClick={() => go(1)}
          >
            <Icon name="chevron" />
          </button>
          {query && <span className={styles.count}>{matches.length}{' '}{t('viewer.matches')}</span>}
        </div>
        <div
          className={`${styles.group} ${styles.replaceGroup}`}
          role="group"
          aria-label={t('viewer.replace_transcript_text')}
        >
          <input
            aria-label={t('viewer.replace_with')}
            placeholder={t('viewer.replace_with')}
            value={replacement}
            onChange={(event) => setReplacement(event.target.value)}
          />
          <button disabled={!matches.length || editDisabled} onClick={replaceOne}>
            {t('viewer.replace')}
          </button>
          <button
            disabled={!matches.length || editDisabled || persistent?.dirty}
            onClick={replaceAll}
          >
            {t('viewer.replace_all')}
          </button>
        </div>
        {persistent && (
          <div className={styles.group} role="group" aria-label={t('viewer.save_transcript')}>
            <button type="button" disabled={persistent.busy} onClick={persistent.reload}>
              {t('workspace.reload')}
            </button>
            <button
              className={styles.saveButton}
              type="button"
              disabled={!persistent.canSave}
              onClick={persistent.save}
            >
              {t('viewer.save')}
            </button>
          </div>
        )}
        {syncControl && (
          <label className={styles.syncScroll}>
            <input
              type="checkbox"
              checked={syncControl.checked}
              onChange={(event) => syncControl.onChange(event.target.checked)}
            />
            {t('viewer.synchronize_scrolling')}
          </label>
        )}
      </div>
      <span className={styles.srOnly} id="transcript-search-help">
        {t('viewer.search_ignores_accents_replace_all_respects_them')}
      </span>
      <span role="status" className={styles.notice}>
        {notice && formatUi(t(notice.key), { count: notice.count ?? 0 })}
      </span>
      {persistent && (
        <p role={persistent.error ? 'alert' : 'status'}>
          {persistent.error ||
            (persistent.busy
              ? t('viewer.saving_transcript')
              : persistent.dirty
                ? t('viewer.unsaved_changes_please_save_or_reload')
                : persistent.ready
                  ? persistent.notice || t('viewer.server_version_loaded')
                  : t('viewer.loading_transcript'))}
        </p>
      )}
      {persistent &&
        Array.from(persistent.drafts ?? [])
          .filter(([number]) => number > (document.pages ?? 1))
          .map(([number, text]) => (
            <section key={number} className={styles.card} aria-label={formatUi(t('viewer.draft_page'), { page: number })}>
              <p>
                {formatUi(t('viewer.draft_missing_page'), { page: number })}
              </p>
              <textarea
                aria-label={formatUi(t('viewer.unsaved_draft_page'), { page: number })}
                value={text}
                readOnly
              />
            </section>
          ))}
      <div className={`${styles.cards} ${singlePage ? styles.singlePage : ''}`}>
        {Array.from({ length: document.pages ?? 1 }, (_, index) => {
          const number = index + 1;
          const text = texts.get(number) ?? '';
          return (
            <section
              key={number}
              ref={number === page ? activeCard : undefined}
              className={`${styles.card} ${number === page ? styles.active : ''}`}
              aria-label={formatUi(t('viewer.transcript_card'), { page: number })}
            >
              <div className={styles.cardHeader}>
                <button
                  type="button"
                  onClick={() => onPageChange(number)}
                  aria-current={number === page ? 'true' : undefined}
                >
                  {formatUi(t('viewer.page_number'), { page: number })}
                </button>
                <span>{formatUi(t('viewer.character_count'), { count: text.length })}</span>
              </div>
              <textarea
                ref={number === page ? input : undefined}
                aria-label={formatUi(t('viewer.transcript_page'), { page: number })}
                value={text}
                rows={Math.min(12, Math.max(3, text.split('\n').length + 1))}
                placeholder={t('workspace.no_transcript_yet')}
                onFocus={() => {
                  if (number !== page) onPageChange(number);
                }}
                onChange={(event) => {
                  onEdit({ kind: 'set', page: number, text: event.target.value });
                  setSelection(null);
                  setCursor(-1);
                }}
                readOnly={editDisabled}
                spellCheck
              />
            </section>
          );
        })}
      </div>
      {!persistent && (
        <p>{t('viewer.changes_take_effect_in_memory_immediately_and_are_lost_on_reload')}</p>
      )}
    </section>
  );
}
