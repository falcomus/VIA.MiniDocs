import { useLocale } from '../localization/useLocale';
import type { TranscriptOperation } from './transcriptOperations';
import { setDocumentTags } from './tagOperations';
import { searchDocuments, sortByRelevance } from '../search/search';
import type { SearchControlsState } from '../search/useSearchState';
import { useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Topic } from '../topics/topic.types';
import type { DocumentSummary } from './document.types';
import type { TranscriptImport } from './transcriptImport';
import type { TagDefinition } from './tags';
import { documentReducer, sortDocuments } from './documentOperations';
import type { DocumentAction, DocumentSort, DocumentState } from './documentOperations';
import type { PersistentWorkspace } from './usePersistentWorkspace';
import { searchPath, usePersistentSearch } from '../search/usePersistentSearch';
import { documentSummaryFromApi } from './documentSummaryFromApi';
import { canChangeMetadata, type DocumentMetadataChange } from './documentMetadata';
import { documentBatchError } from './documentBatchPolicy';
/** Keeps selection by stable ID; range selection uses the same sorted sequence as rendering. */
export function useDocumentWorkspace(
  initial: readonly DocumentSummary[],
  topics: readonly Topic[],
  initialTags: readonly TagDefinition[],
  topicId: string,
  search: SearchControlsState,
  persistent: PersistentWorkspace | undefined,
  sessionScope: AbortSignal,
) {
  const { language, t } = useLocale();
  const [state, dispatch] = useReducer(
    (state: DocumentState, action: DocumentAction) => documentReducer(state, action, language),
    {
      documents: initial,
      selected: [],
      anchor: null,
      undo: null,
      message: '',
      pendingTranscripts: [],
      pendingNotice: '',
      demoTags: initialTags,
    },
  );
  const tags = persistent?.tags ?? state.demoTags ?? initialTags;
  const previousScope = useRef(sessionScope);
  useLayoutEffect(() => {
    if (previousScope.current === sessionScope) return;
    previousScope.current = sessionScope;
    dispatch({ type: 'workspace-reset', documents: initial, tags: initialTags });
  }, [initial, initialTags, sessionScope]);
  const [sort, setSort] = useState<DocumentSort>('date-desc');
  const [searchSort, setSearchSort] = useState<DocumentSort | 'relevance'>('relevance');
  const [zoom, setZoom] = useState(190);
  const effectiveSort =
    search.active && search.criteria.query.trim()
      ? searchSort
      : search.active && searchSort !== 'relevance'
        ? searchSort
        : sort;
  const remote = usePersistentSearch(
    persistent?.searchSource,
    persistent && search.active ? searchPath(search.criteria, effectiveSort, topicId) : null,
  );
  const snapshot = persistent?.documents ?? state.documents;
  const remoteDocuments = useMemo(() => remote.items.map(documentSummaryFromApi), [remote.items]);
  // Search metadata can be newer than the overview. Preserve the displayed versions for writes.
  const documents = useMemo(() => {
    if (!remoteDocuments.length) return snapshot;
    const merged = new Map(snapshot.map((document) => [document.id, document]));
    for (const document of remoteDocuments) merged.set(document.id, document);
    return [...merged.values()];
  }, [snapshot, remoteDocuments]);
  const results = !search.active
    ? []
    : persistent
      ? remote.items.map(({ document, score, terms, hit }) => ({
          documentId: document.id,
          score,
          terms,
          hit,
        }))
      : searchDocuments(documents, topics, {
          ...search.criteria,
          scope: search.criteria.scope === 'topic' ? { kind: 'topic', topicId } : { kind: 'all' },
        });
  const resultMap = new Map(results.map((result) => [result.documentId, result]));
  const base = search.active
    ? persistent
      ? remoteDocuments
      : documents.filter((doc) => resultMap.has(doc.id))
    : documents.filter((doc) => doc.topicId === topicId);
  const byId = new Map(base.map((document) => [document.id, document]));
  const visible =
    persistent && search.active
      ? remoteDocuments
      : effectiveSort === 'relevance'
        ? sortByRelevance(results).flatMap((result) => {
            const document = byId.get(result.documentId);
            return document ? [document] : [];
          })
        : sortDocuments(base, effectiveSort);
  const visibleIds = visible.map((doc) => doc.id);
  const selected = state.selected.filter((id) => visibleIds.includes(id));
  return {
    ...state,
    changeDemoTrash: (
      type: 'demo-trash' | 'demo-restore' | 'demo-purge',
      ids: readonly string[],
    ) => {
      if (!persistent && !sessionScope.aborted) dispatch({ type, ids });
    },
    tags,
    saveLocalTag: (tag: TagDefinition) => dispatch({ type: 'demo-tag-save', tag }),
    deleteLocalTag: (id: string) => dispatch({ type: 'demo-tag-delete', id }),
    documents,
    undo: persistent ? persistent.undo : state.undo,
    selected,
    visible,
    searchActive: search.active,
    remoteSearch: persistent && search.active ? remote : null,
    results: resultMap,
    sort: effectiveSort,
    setSort: (next: DocumentSort | 'relevance') => {
      if (search.active) {
        if (persistent) dispatch({ type: 'clear' });
        setSearchSort(next);
      } else if (next !== 'relevance') setSort(next);
    },
    zoom,
    setZoom: (value: number) => setZoom(Math.max(110, Math.min(380, Math.round(value / 10) * 10))),
    setMessage: (value: string) => dispatch({ type: 'message', value }),
    importDocuments: (
      documents: readonly DocumentSummary[],
      entries: readonly TranscriptImport[],
      archiveTargets: ReadonlyMap<TranscriptImport, string>,
    ) => dispatch({ type: 'import-batch', documents, entries, archiveTargets, tags }),
    addPendingTranscripts: (entries: readonly TranscriptImport[]) =>
      dispatch({ type: 'pending-add', entries, tags }),
    removePendingTranscript: (entry: TranscriptImport) =>
      dispatch({ type: 'pending-remove', entry }),
    assignPendingTranscript: (
      entry: TranscriptImport,
      expected: DocumentSummary,
      replace: boolean,
    ) =>
      dispatch({
        type: 'pending-assign',
        entry,
        documentId: expected.id,
        expected,
        replace,
        tags,
      }),
    setPdfPages: (id: string, blob: Blob, pages: number) =>
      dispatch({ type: 'pdf-pages', id, blob, pages }),
    clear: () => dispatch({ type: 'clear' }),
    all: (checked: boolean) => dispatch({ type: 'all', ids: checked ? visibleIds : [] }),
    select: (
      id: string,
      event: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean },
      checkbox = false,
    ) =>
      dispatch({
        type: 'select',
        id,
        visible: visibleIds,
        toggle: checkbox || !!event.ctrlKey || !!event.metaKey,
        range: !checkbox && !!event.shiftKey,
      }),
    saveMetadata: async (change: DocumentMetadataChange) => {
      if (sessionScope.aborted) return false;
      if (persistent) return persistent.saveMetadata(change);
      const current = state.documents.find((doc) => doc.id === change.id);
      if (!current || !canChangeMetadata(current, change)) return false;
      dispatch({ type: 'metadata', change });
      return true;
    },
    editTranscript: (id: string, operation: TranscriptOperation) =>
      dispatch({
        type: 'transcript',
        id,
        operation,
        visibleIds: (documents) =>
          search.active
            ? searchDocuments(documents, topics, {
                ...search.criteria,
                scope:
                  search.criteria.scope === 'topic' ? { kind: 'topic', topicId } : { kind: 'all' },
              }).map((result) => result.documentId)
            : documents
                .filter((document) => document.topicId === topicId)
                .map((document) => document.id),
      }),
    setTag: (ids: readonly string[], tagId: string, on: boolean) => {
      const problem = documentBatchError(ids.length, language);
      if (problem) {
        dispatch({ type: 'message', value: problem });
        return Promise.resolve(false);
      }
      const allowed = ids.filter((id) => visibleIds.includes(id));
      if (!allowed.length) return Promise.resolve(false);
      if (persistent) {
        return allowed.length
          ? persistent.setTag(
              allowed,
              tagId,
              on,
              new Map(visible.map((doc) => [doc.id, doc.etag ?? ''])),
            )
          : Promise.resolve(false);
      }
      const changed = setDocumentTags(state.documents, allowed, tagId, on);
      const visibleAfter = search.active
        ? searchDocuments(changed, topics, {
            ...search.criteria,
            scope: search.criteria.scope === 'topic' ? { kind: 'topic', topicId } : { kind: 'all' },
          }).map((result) => result.documentId)
        : changed.filter((doc) => doc.topicId === topicId).map((doc) => doc.id);
      dispatch({ type: 'tags', ids: allowed, tagId, on, visibleAfter });
    },
    removeTag: (tagId: string) =>
      dispatch({
        type: 'tags',
        ids: state.documents.map((doc) => doc.id),
        tagId,
        on: false,
        visibleAfter: state.documents.map((doc) => doc.id),
      }),
    update: (update: (documents: readonly DocumentSummary[]) => readonly DocumentSummary[]) =>
      dispatch({ type: 'update', update }),
    moveBlockReason: () =>
      sessionScope.aborted
        ? t('operation.the_workspace_session_is_no_longer_active')
        : (persistent?.moveBlockReason() ?? ''),
    move: (ids: readonly string[], target: string, versions?: ReadonlyMap<string, string>) => {
      const problem = documentBatchError(ids.length, language);
      if (problem) {
        dispatch({ type: 'message', value: problem });
        return Promise.resolve(false);
      }
      return persistent
        ? persistent.move(
            ids,
            target,
            versions ?? new Map(documents.map((doc) => [doc.id, doc.etag ?? ''])),
          )
        : dispatch({ type: 'move', ids, target, topics });
    },
    undoMove: () => (persistent ? void persistent.undoMove() : dispatch({ type: 'undo', topics })),
  };
}
export type DocumentWorkspace = ReturnType<typeof useDocumentWorkspace>;
