import type { TranscriptOperation } from './transcriptOperations';
import { setDocumentTags } from './tagOperations';
import { searchDocuments, sortByRelevance } from '../search/search';
import type { SearchControlsState } from '../search/useSearchState';
import { useMemo, useReducer, useState } from 'react';
import type { Topic } from '../topics/topic.types';
import type { DocumentSummary } from './document.types';
import { documentReducer, sortDocuments } from './documentOperations';
import type { DocumentSort } from './documentOperations';
import type { PersistentWorkspace } from './usePersistentWorkspace';
import { searchPath, usePersistentSearch } from '../search/usePersistentSearch';
import { documentSummaryFromApi } from './documentSummaryFromApi';
/** Keeps selection by stable ID; range selection uses the same sorted sequence as rendering. */
export function useDocumentWorkspace(
  initial: readonly DocumentSummary[],
  topics: readonly Topic[],
  topicId: string,
  search: SearchControlsState,
  persistent?: PersistentWorkspace,
) {
  const [state, dispatch] = useReducer(documentReducer, {
    documents: initial,
    selected: [],
    anchor: null,
    undo: null,
    message: '',
  });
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
    importDocuments: (documents: readonly DocumentSummary[]) =>
      dispatch({ type: 'import', documents }),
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
      const allowed = ids.filter((id) => visibleIds.includes(id));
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
    move: (ids: readonly string[], target: string, versions?: ReadonlyMap<string, string>) =>
      persistent
        ? persistent.move(
            ids,
            target,
            versions ?? new Map(documents.map((doc) => [doc.id, doc.etag ?? ''])),
          )
        : dispatch({ type: 'move', ids, target, topics }),
    undoMove: () => (persistent ? void persistent.undoMove() : dispatch({ type: 'undo', topics })),
  };
}
export type DocumentWorkspace = ReturnType<typeof useDocumentWorkspace>;
