import { documentKindKey } from './documentKindLabel';
import { formatUi } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
import { Highlight } from '../search/Highlight';
import { topicDisplayName } from '../topics/topicDisplayName';
import { topicPath } from '../topics/topicUtils';
import { demoTags } from './tags';
import { TagChips } from './TagChips';
import { documentSelectionProps } from './documentInteractions';
import { Icon } from '../../components/Icon';
import type { DocumentItemsProps } from './DocumentList';
import { DemoPreview, DocumentActions, TranscriptStatus } from './DocumentSummary';
import { hasRedundantPdfFilename } from './documentDisplay';
import { formatDocumentDate } from './documentDate';
import styles from './DocumentGrid.module.css';
export function DocumentGrid({
  documents,
  tags = demoTags,
  onTags,
  onOpen,
  onDownload,
  topics = [],
  folders,
  folderCounts,
  onNavigate,
  workspace,
  documentDrag,
}: DocumentItemsProps) {
  const { t, language } = useLocale();
  return (
    <ul
      className={styles.grid}
      style={{ '--tile': `${workspace?.zoom ?? 190}px` } as React.CSSProperties}
      aria-label={t('workspace.grid_view')}
    >
      {folders.map((folder) => (
        <li
          key={folder.id}
          data-document-drop-target={documentDrag ? true : undefined}
          className={`${styles.tile} ${documentDrag?.target === folder.id ? styles.drop : ''}`}
          onDragOver={(event) => {
            if (documentDrag?.over(folder.id)) {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
            }
          }}
          onDragLeave={(event) => documentDrag?.leave(folder.id, event)}
          onDrop={(event) => {
            event.preventDefault();
            event.stopPropagation();
            documentDrag?.drop(folder.id, event.dataTransfer);
          }}
        >
          <button className={styles.folder} onClick={() => onNavigate(folder.id)}>
            <span className={`${styles.thumb} ${styles.folderThumb}`}>
              <Icon name="folder" />
            </span>
            <span className={styles.meta}>
              <span className={styles.title}>{folder.name}</span>
              <span className={styles.sub}>
                {folderCounts.get(folder.id) ?? 0}{' '}
                {(folderCounts.get(folder.id) ?? 0) === 1 ? t('workspace.document') : t('workspace.documents')}
              </span>
            </span>
          </button>
        </li>
      ))}
      {documents.map((document) => (
        <li
          key={document.id}
          className={`${styles.tile} ${workspace?.selected.includes(document.id) ? styles.selected : ''}`}
          {...(workspace && documentDrag
            ? documentSelectionProps(document.id, workspace, documentDrag, onOpen)
            : {})}
        >
          <div className={styles.actionRow}>
            <label className={styles.check}>
              <input
                type="checkbox"
                aria-label={formatUi(t('workspace.select_document'), { name: document.title })}
                checked={workspace?.selected.includes(document.id) ?? false}
                disabled={!workspace}
                onChange={() => workspace?.select(document.id, {}, true)}
              />
            </label>
            <DocumentActions
              document={document}
              onTags={onTags ? () => onTags(document.id) : undefined}
              onDownload={onDownload ? () => onDownload(document.id) : undefined}
              onOpenTab={onOpen ? () => onOpen(document.id, true) : undefined}
            />
          </div>
          <div className={`${styles.thumb} ${styles.documentThumb}`}>
            <DemoPreview document={document} />
          </div>
          <div className={`${styles.meta} ${styles.documentMeta}`}>
            <div className={styles.title} title={document.title}>
              <Highlight
                text={document.title}
                terms={workspace?.results.get(document.id)?.terms ?? []}
              />
            </div>
            <div className={styles.sub} title={document.fileName}>
              <span>{formatDocumentDate(document.date, language)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {document.pages === null
                  ? t('workspace.page_count_unknown')
                  : formatUi(t('workspace.page_short'), { count: document.pages })}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t(documentKindKey(document.kind))}</span>
            </div>
            <div className={styles.sub}>
              <TranscriptStatus document={document} />
              {workspace?.results.get(document.id)?.hit && (
                <span>{t('workspace.hit_p')}{' '}{workspace.results.get(document.id)?.hit?.page}</span>
              )}
            </div>
            {document.fileName && (!hasRedundantPdfFilename(document) || workspace?.searchActive) && (
              <div className={styles.detail}>
                <Highlight
                  text={document.fileName}
                  terms={workspace?.results.get(document.id)?.terms ?? []}
                />
              </div>
            )}
            {workspace?.searchActive && (
              <div className={styles.detail}>
                {topicPath(topics, document.topicId)
                  .map((topic) => topicDisplayName(topic, [document.topicId], language))
                  .join(' / ')}
              </div>
            )}
            <div className={styles.tags}>
              <TagChips ids={document.tagIds} tags={tags} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
