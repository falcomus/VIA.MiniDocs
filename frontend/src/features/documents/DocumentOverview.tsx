import type { TagDefinition } from './tags';
import type { DocumentWorkspace } from './useDocumentWorkspace';
import type { DocumentDrag } from './useDocumentDrag';
import type { Topic, TopicId } from '../topics/topic.types';
import { descendantIds } from '../topics/topicUtils';
import type { DocumentView } from './document.types';
import { DocumentList } from './DocumentList';
import { DocumentGrid } from './DocumentGrid';
import styles from './DocumentOverview.module.css';
/** Both views derive their direct children from the same source; recursive counts include descendants. */
export function DocumentOverview({
  workspace,
  tags,
  onTags,
  onOpen,
  onDownload,
  documentDrag,
  topics,
  selectedTopicId,
  view,
  onNavigate,
}: {
  readonly tags: readonly TagDefinition[];
  readonly onTags: (id: string) => void;
  readonly onDownload?: (id: string) => void;
  readonly onOpen: (id: string, forceTab: boolean) => void;
  readonly workspace: DocumentWorkspace;
  readonly documentDrag: DocumentDrag;
  readonly topics: readonly Topic[];
  readonly selectedTopicId: TopicId;
  readonly view: DocumentView;
  readonly onNavigate: (id: TopicId) => void;
}) {
  const folders = workspace.searchActive
    ? []
    : topics.filter((topic) => topic.parentId === selectedTopicId);
  const visible = workspace.visible;
  const counts = new Map(
    folders.map((folder) => {
      const ids = descendantIds(topics, folder.id);
      return [
        folder.id,
        workspace.documents.filter((document) => ids.has(document.topicId)).length,
      ] as const;
    }),
  );
  if (workspace.remoteSearch?.loading || workspace.remoteSearch?.error) return null;
  if (!folders.length && !visible.length)
    return (
      <div className={styles.empty} role="status">
        <strong>
          {workspace.searchActive ? 'Keine Treffer' : 'Keine Dokumente in diesem Thema'}
        </strong>
        <p>
          {workspace.searchActive
            ? 'Andere Suchbegriffe versuchen oder Filter anpassen.'
            : 'Lade PDF-Dateien hoch, um dein Archiv zu füllen. Vorhandene Dokumente kannst du über den Verschiebedialog diesem Thema zuordnen.'}
        </p>
      </div>
    );
  const View = view === 'list' ? DocumentList : DocumentGrid;
  return (
    <View
      tags={tags}
      onTags={onTags}
      onOpen={onOpen}
      onDownload={onDownload}
      workspace={workspace}
      documentDrag={documentDrag}
      documents={visible}
      folders={folders}
      folderCounts={counts}
      topics={topics}
      onNavigate={onNavigate}
    />
  );
}
