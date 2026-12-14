import { formatUi } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
import { Icon } from '../../components/Icon';
import styles from './SelectionBar.module.css';
import { documentActionLimit } from './documentBatchPolicy';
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
  const { t } = useLocale();
  const tooMany = count > documentActionLimit;
  return (
    <div
      className={`${styles.bar} ${count ? styles.active : styles.hint}`}
      aria-label={t('workspace.document_selection')}
    >
      {count ? (
        <>
          <b aria-live="polite">
            {formatUi(t(count === 1 ? 'workspace.one_selected' : 'workspace.many_selected'), { count })}
          </b>
          {tooMany && (
            <span role="alert">
              {formatUi(t('workspace.selection_limit'), { count: documentActionLimit })}
            </span>
          )}
          <span className={styles.spacer} />
          {count === 1 && (
            <button onClick={onOpen}>
              <Icon name="open" />{' '}{t('workspace.open')}
            </button>
          )}
          <button onClick={onTags} disabled={tooMany}>
            <Icon name="tag" />{' '}{t('workspace.assign_tags')}
          </button>
          <button onClick={onMove} disabled={tooMany}>
            <Icon name="move" />{' '}{t('workspace.move_to')}
          </button>
          {onTrash && (
            <button className={styles.trash} onClick={onTrash} disabled={tooMany}>
              <Icon name="trash" />{' '}{t('workspace.move_to_trash')}
            </button>
          )}
          {onDownload ? (
            <button type="button" onClick={onDownload} disabled={downloadBusy || tooMany}>
              <Icon name="download" />
              {downloadBusy
                ? t('workspace.preparing')
                : count === 1
                  ? t('workspace.download')
                  : t('workspace.download_as_zip')}
            </button>
          ) : count === 1 && download ? (
            <a href={download.url} download={download.fileName}>
              <Icon name="download" />{' '}{t('workspace.download')}
            </a>
          ) : (
            <button disabled>
              <Icon name="download" /> {count === 1 ? t('workspace.download') : t('workspace.download_as_zip')}
            </button>
          )}
          <button onClick={onClear}>
            <Icon name="x" />
            {t('workspace.clear_selection')}
          </button>
        </>
      ) : (
        <>
          {t('workspace.selection_hint')}
          <span className={styles.spacer} />
          {hasDocuments && onAll && (
            <button type="button" onClick={onAll}>{t('workspace.select_all')}</button>
          )}
        </>
      )}
    </div>
  );
}
