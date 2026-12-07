import { Icon } from '../../components/Icon';
import styles from './SelectionBar.module.css';
import { documentActionLimit, documentLimitMessage } from './documentBatchPolicy';
export function SelectionBar({
  count,
  hasDocuments,
  onAll,
  onClear,
  onMove,
  onTags,
  onOpen,
  download,
  onTrash,
  onDownload,
  downloadBusy,
}: {
  readonly count: number;
  readonly hasDocuments: boolean;
  /** Optional for hosts that place the select-all action outside the selection bar. */
  readonly onAll?: () => void;
  readonly onClear: () => void;
  readonly onMove: () => void;
  readonly onTags: () => void;
  readonly onOpen: () => void;
  readonly download?: { readonly url: string; readonly fileName: string };
  readonly onTrash?: () => void;
  readonly onDownload?: () => void;
  readonly downloadBusy?: boolean;
}) {
  const tooMany = count > documentActionLimit;
  return (
    <div
      className={`${styles.bar} ${count ? styles.active : styles.hint}`}
      aria-label="Dokumentauswahl"
    >
      {count ? (
        <>
          <b aria-live="polite">
            {count} {count === 1 ? 'Dokument' : 'Dokumente'} ausgewählt
          </b>
          {tooMany && <span role="alert">{documentLimitMessage}</span>}
          <span className={styles.spacer} />
          {count === 1 && (
            <button onClick={onOpen}>
              <Icon name="open" /> Öffnen
            </button>
          )}
          <button onClick={onTags} disabled={tooMany}>
            <Icon name="tag" /> Tags zuweisen
          </button>
          <button onClick={onMove} disabled={tooMany}>
            <Icon name="move" /> Verschieben nach …
          </button>
          {onTrash && (
            <button className={styles.trash} onClick={onTrash} disabled={tooMany}>
              <Icon name="trash" /> In den Papierkorb
            </button>
          )}
          {onDownload ? (
            <button type="button" onClick={onDownload} disabled={downloadBusy || tooMany}>
              <Icon name="download" />
              {downloadBusy
                ? 'Wird vorbereitet …'
                : count === 1
                  ? 'Herunterladen'
                  : 'Als ZIP herunterladen'}
            </button>
          ) : count === 1 && download ? (
            <a href={download.url} download={download.fileName}>
              <Icon name="download" /> Herunterladen
            </a>
          ) : (
            <button disabled>
              <Icon name="download" /> {count === 1 ? 'Herunterladen' : 'Als ZIP herunterladen'}
            </button>
          )}
          <button onClick={onClear}>
            <Icon name="x" />
            Auswahl aufheben
          </button>
        </>
      ) : (
        <>
          Klick wählt aus · Strg/⇧-Klick für Mehrfachauswahl · Auswahl auf ein Thema links ziehen
          ordnet zu
          <span className={styles.spacer} />
          {hasDocuments && onAll && <button type="button" onClick={onAll}>Alle auswählen</button>}
        </>
      )}
    </div>
  );
}
