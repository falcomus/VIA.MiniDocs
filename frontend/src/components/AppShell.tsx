import { formatUi } from '../features/localization/messages';
import type { OpeningMode } from '../features/viewer/openingMode';
import { SettingsMenu } from '../features/settings/SettingsMenu';
import type { TagDefinition } from '../features/documents/tags';
import { SearchControls } from '../features/search/SearchControls';
import type { SearchControlsState, SearchState } from '../features/search/useSearchState';
import type { DocumentSort } from '../features/documents/documentOperations';
import type { DocumentView } from '../features/documents/document.types';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import type { Topic, TopicId } from '../features/topics/topic.types';
import type { TopicDrag } from '../features/topics/useTopicDrag';
import { Icon } from './Icon';
import { AppHeader } from './AppHeader';
import { useLocale } from '../features/localization/useLocale';
import styles from './AppShell.module.css';

export function AppShell({
  sidebar,
  children,
  modal,
  search,
  onSearchChange,
  tags,
  onManageTags,
  onDemoReset,
  openingMode,
  onOpeningModeChange,
  onImport,
  onTranscriptImport,
  showPrototype,
  accountActions,
  nestedModalOpen,
}: {
  readonly onImport?: (files: FileList) => void;
  readonly onTranscriptImport?: () => void;
  readonly showPrototype?: boolean;
  readonly accountActions?: ReactNode;
  readonly nestedModalOpen?: boolean;
  readonly tags: readonly TagDefinition[];
  readonly onDemoReset?: () => void;
  readonly onManageTags: () => void;
  readonly openingMode: OpeningMode;
  readonly onOpeningModeChange: (mode: OpeningMode) => void;
  readonly search: SearchControlsState;
  readonly onSearchChange: (state: SearchState) => void;
  readonly sidebar: ReactNode;
  readonly children: ReactNode;
  readonly modal?: ReactNode;
}) {
  return (
    <div className={styles.app}>
      <div className={styles.shell} inert={!!modal || nestedModalOpen}>
        <Header
          search={search}
          onSearchChange={onSearchChange}
          tags={tags}
          onManageTags={onManageTags}
          onDemoReset={onDemoReset}
          openingMode={openingMode}
          onOpeningModeChange={onOpeningModeChange}
          onImport={onImport}
          onTranscriptImport={onTranscriptImport}
          showPrototype={showPrototype}
          accountActions={accountActions}
        />
        <div className={styles.layout}>
          <aside className={styles.sidebar}>{sidebar}</aside>
          <main className={styles.main}>{children}</main>
        </div>
      </div>
      {modal}
    </div>
  );
}

function Header({
  search,
  onSearchChange,
  tags,
  onManageTags,
  onDemoReset,
  openingMode,
  onOpeningModeChange,
  onImport,
  onTranscriptImport,
  showPrototype,
  accountActions,
}: {
  readonly onImport?: (files: FileList) => void;
  readonly onTranscriptImport?: () => void;
  readonly showPrototype?: boolean;
  readonly accountActions?: ReactNode;
  readonly openingMode: OpeningMode;
  readonly onOpeningModeChange: (mode: OpeningMode) => void;
  readonly tags: readonly TagDefinition[];
  readonly onDemoReset?: () => void;
  readonly onManageTags: () => void;
  readonly search: SearchControlsState;
  readonly onSearchChange: (state: SearchState) => void;
}) {
  const { t } = useLocale();
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <AppHeader
      subtitle={t((showPrototype ?? !!onImport) ? 'common.prototype' : 'common.archive')}
    >
      <SearchControls search={search} onChange={onSearchChange} tags={tags} />
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.button}
          disabled={!onTranscriptImport}
          onClick={onTranscriptImport}
        >
          <Icon name="text" />
          {t('workspace.import_transcripts')}
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.primary}`}
          disabled={!onImport}
          title={t('workspace.import_files_hint')}
          onClick={() => fileInput.current?.click()}
        >
          <Icon name="upload" />
          {t('workspace.upload')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".pdf,application/pdf,.zip,application/zip,.md,.markdown,.txt,text/plain,.doc,.docx"
          multiple
          aria-label={t('workspace.upload_pdf_files')}
          hidden
          onChange={(event) => {
            if (event.target.files?.length) onImport?.(event.target.files);
            event.target.value = '';
          }}
        />
        <SettingsMenu
          onManageTags={onManageTags}
          onDemoReset={onDemoReset}
          openingMode={openingMode}
          onOpeningModeChange={onOpeningModeChange}
        />
        {accountActions}
      </div>
    </AppHeader>
  );
}

export function Sidebar({
  children,
  documentCount,
  pageCount,
  unknownPageCount,
  onAdd,
  drag,
  persistent,
}: {
  readonly persistent?: boolean;
  readonly children: ReactNode;
  readonly documentCount: number;
  readonly pageCount: number;
  readonly unknownPageCount: number;
  readonly onAdd: () => void;
  readonly drag: TopicDrag;
}) {
  const { t } = useLocale();
  return (
    <>
      <div
        className={styles.sidebarHeading}
        onDragOver={(event) => {
          if (Array.from(event.dataTransfer.types ?? []).includes('application/x-minidoc-docs'))
            return;
          if (drag.over(null)) {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
          }
        }}
        onDrop={(event) => {
          if (Array.from(event.dataTransfer.types ?? []).includes('application/x-minidoc-docs'))
            return;
          event.preventDefault();
          event.stopPropagation();
          drag.drop(null, event.dataTransfer);
        }}
      >
        <span>{t('workspace.topics')}</span>
        <button
          type="button"
          className={styles.add}
          data-new-root-topic
          aria-label={t('workspace.new_top_level_topic')}
          onClick={onAdd}
        >
          <Icon name="plus" />
        </button>
      </div>
      <div className={styles.tree}>{children}</div>
      <div className={styles.sidebarFoot}>
        <b>{documentCount}</b>{' '}{t('workspace.documents_label')}{' '}<b>{pageCount}</b>{' '}
        {unknownPageCount ? t('workspace.known_pages') : t('workspace.page_count_label')}{' '}
        {unknownPageCount > 0 && <span>· {unknownPageCount}{' '}{t('workspace.unknown_lower')}</span>}
        <br />
        {!persistent && <span>{t('workspace.demo_storage_hint')}</span>}
      </div>
    </>
  );
}

export function Toolbar({
  searchActive,
  queryActive,
  sort,
  onSortChange,
  zoom,
  onZoomChange,
  view,
  onViewChange,
  title,
  ancestors,
  onNavigate,
  onSelectAll,
}: {
  readonly searchActive: boolean;
  readonly queryActive: boolean;
  readonly sort: DocumentSort | 'relevance';
  readonly onSortChange: (sort: DocumentSort | 'relevance') => void;
  readonly zoom: number;
  readonly onZoomChange: (zoom: number) => void;
  readonly view: DocumentView;
  readonly onViewChange: (view: DocumentView) => void;
  readonly title: string;
  readonly ancestors: readonly Topic[];
  readonly onNavigate: (id: TopicId) => void;
  readonly onSelectAll?: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className={styles.toolbar}>
      <div className={styles.crumbs}>
        {!searchActive &&
          ancestors.map((topic) => (
            <span className={styles.crumb} key={topic.id}>
              <button type="button" onClick={() => onNavigate(topic.id)}>
                {topic.name}
              </button>
              <Icon name="chevron" />
            </span>
          ))}
        <h1>{searchActive ? t('workspace.search_results') : title}</h1>
      </div>
      <div className={styles.tools} role="group" aria-label={t('workspace.view_controls')}>
        <select
          className={styles.select}
          aria-label={t('workspace.sort_order')}
          value={sort}
          onChange={(event) => onSortChange(event.target.value as DocumentSort | 'relevance')}
        >
          {searchActive && queryActive && <option value="relevance">{t('workspace.relevance')}</option>}
          <option value="date-desc">{t('workspace.date_newest_first')}</option>
          <option value="date-asc">{t('workspace.date_oldest_first')}</option>
          <option value="title">{t('workspace.title_a_z')}</option>
        </select>
        <div className={`${styles.segment} ${styles.square}`} role="group" aria-label={t('workspace.view')}>
          <button
            className={view === 'list' ? styles.active : undefined}
            type="button"
            title={t('workspace.list_view')}
            aria-label={t('workspace.list_view')}
            aria-pressed={view === 'list'}
            onClick={() => onViewChange('list')}
          >
            <Icon name="list" />
          </button>
          <button
            className={view === 'grid' ? styles.active : undefined}
            type="button"
            title={t('workspace.grid_view')}
            aria-label={t('workspace.grid_view')}
            aria-pressed={view === 'grid'}
            onClick={() => onViewChange('grid')}
          >
            <Icon name="grid" />
          </button>
        </div>
        <label className={styles.zoom}>
          Zoom{' '}
          <input
            type="range"
            min="110"
            max="380"
            step="10"
            value={zoom}
            aria-label="Zoom"
            aria-valuetext={formatUi(t('workspace.tile_width'), { width: zoom })}
            disabled={view === 'list'}
            onChange={(event) => onZoomChange(Number(event.target.value))}
          />
        </label>
        {onSelectAll && (
          <button type="button" className={styles.button} onClick={onSelectAll}>
            <Icon name="check" />{' '}{t('workspace.select_all')}
          </button>
        )}
      </div>
    </div>
  );
}

export function Content({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <div className={styles.content}>{children}</div>
    </>
  );
}
