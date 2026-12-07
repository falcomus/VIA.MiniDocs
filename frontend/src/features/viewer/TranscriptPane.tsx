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
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [cursor, setCursor] = useState(-1);
  const [selection, setSelection] = useState<TranscriptMatch | null>(null);
  const [notice, setNotice] = useState('');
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
    if (!persistent) setNotice('Treffer ersetzt, sofern sich der Text geändert hat.');
  }
  function replaceAll() {
    if (editDisabled || persistent?.dirty) return;
    const count = countReplaceMatches(document, query);
    if (!count) {
      setNotice('Keine wörtlichen Treffer zum Ersetzen.');
      return;
    }
    input.current?.focus();
    onEdit({ kind: 'replace-all', query, replacement });
    setSelection(null);
    setCursor(-1);
    if (!persistent) setNotice(`${count} ${count === 1 ? 'Stelle' : 'Stellen'} ersetzt.`);
  }
  return (
    <section className={styles.pane} aria-label="Transkript">
      <header className={styles.heading}>
        <h2>Transkript · Seite {page}</h2>
        <span>
          {document.transcript
            ? document.transcript.edited
              ? persistent
                ? 'Bearbeitet'
                : 'Bearbeitet · nur in dieser Sitzung'
              : 'Vorhanden'
            : persistent && document.transcript === undefined
              ? 'Transkriptstatus noch nicht geladen'
              : 'Noch kein Transkript'}
        </span>
      </header>
      <div className={styles.search}>
        <div className={styles.group} role="group" aria-label="Transkript durchsuchen">
          <input
            value={query}
            aria-label="Suchen"
            placeholder="Suchen"
            aria-describedby="transcript-search-help"
            onChange={(event) => {
              setQuery(event.target.value);
              setCursor(-1);
              setSelection(null);
              setNotice('');
            }}
          />
          <button
            className={styles.iconButton}
            aria-label="Vorheriger Treffer"
            title="Vorheriger Treffer"
            disabled={!matches.length}
            onClick={() => go(-1)}
          >
            <Icon name="chevron" className={styles.previousIcon} />
          </button>
          <button
            className={styles.iconButton}
            aria-label="Nächster Treffer"
            title="Nächster Treffer"
            disabled={!matches.length}
            onClick={() => go(1)}
          >
            <Icon name="chevron" />
          </button>
          {query && <span className={styles.count}>{matches.length} Treffer</span>}
        </div>
        <div
          className={`${styles.group} ${styles.replaceGroup}`}
          role="group"
          aria-label="Transkript ersetzen"
        >
          <input
            aria-label="Ersetzen durch"
            placeholder="Ersetzen durch"
            value={replacement}
            onChange={(event) => setReplacement(event.target.value)}
          />
          <button disabled={!matches.length || editDisabled} onClick={replaceOne}>
            Ersetzen
          </button>
          <button
            disabled={!matches.length || editDisabled || persistent?.dirty}
            onClick={replaceAll}
          >
            Alle ersetzen
          </button>
        </div>
        {persistent && (
          <div className={styles.group} role="group" aria-label="Transkript speichern">
            <button type="button" disabled={persistent.busy} onClick={persistent.reload}>
              Neu laden
            </button>
            <button
              className={styles.saveButton}
              type="button"
              disabled={!persistent.canSave}
              onClick={persistent.save}
            >
              Speichern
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
            Synchron scrollen
          </label>
        )}
      </div>
      <span className={styles.srOnly} id="transcript-search-help">
        Die Suche ignoriert Akzente; „Alle ersetzen“ beachtet sie.
      </span>
      <span role="status" className={styles.notice}>
        {notice}
      </span>
      {persistent && (
        <p role={persistent.error ? 'alert' : 'status'}>
          {persistent.error ||
            (persistent.busy
              ? 'Transkript wird gespeichert …'
              : persistent.dirty
                ? 'Nicht gespeicherte Änderungen – bitte speichern oder neu laden.'
                : persistent.ready
                  ? persistent.notice || 'Serverstand geladen.'
                  : 'Transkript wird geladen …')}
        </p>
      )}
      {persistent &&
        Array.from(persistent.drafts ?? [])
          .filter(([number]) => number > (document.pages ?? 1))
          .map(([number, text]) => (
            <section key={number} className={styles.card} aria-label={`Entwurf Seite ${number}`}>
              <p>
                Seite {number} ist im aktuellen PDF nicht verfügbar. Bitte sichere den Entwurf durch
                Kopieren.
              </p>
              <textarea
                aria-label={`Nicht gespeicherter Entwurf Seite ${number}`}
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
              aria-label={`Transkriptkarte Seite ${number}`}
            >
              <div className={styles.cardHeader}>
                <button
                  type="button"
                  onClick={() => onPageChange(number)}
                  aria-current={number === page ? 'true' : undefined}
                >
                  Seite {number}
                </button>
                <span>{text.length} Zeichen</span>
              </div>
              <textarea
                ref={number === page ? input : undefined}
                aria-label={`Transkript Seite ${number}`}
                value={text}
                rows={Math.min(12, Math.max(3, text.split('\n').length + 1))}
                placeholder="Noch kein Transkript"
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
        <p>Änderungen gelten sofort im Arbeitsspeicher und gehen beim Neuladen verloren.</p>
      )}
    </section>
  );
}
