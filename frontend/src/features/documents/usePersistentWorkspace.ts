import { useLocale } from '../localization/useLocale';
import { formatUi, type MessageKey } from '../localization/messages';
import { operationText, operationLanguage } from '../localization/operationText';
import { autoAssignPending } from './autoAssignPending';
import { assignImportedPending } from './assignImportedPending';
import { documentBatchErrorKey, documentActionLimit } from './documentBatchPolicy';
import type { ImportOutcome } from './importResult';
import { pendingUpload, uploadScope } from './uploadRecovery';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, errorMessage, errorMessageKey } from '../auth/api';
import type { ApiClient } from '../auth/api';
import type { DocumentSummary } from './document.types';
import { metadataError, type DocumentMetadataChange } from './documentMetadata';
import type { Topic } from '../topics/topic.types';
import type { TagDefinition } from './tags';
import type { components, paths } from '../../../../backend/contracts/fixture.generated';
import { usePersistentUploads } from './usePersistentUploads';
import { documentSummaryFromApi } from './documentSummaryFromApi';
import type { TranscriptImport } from './transcriptImport';
import type { SearchSource } from '../search/usePersistentSearch';

type TopicItem = components['schemas']['TopicItem'];
type TagItem = components['schemas']['TagItem'];
type DocumentItem = components['schemas']['DocumentItem'];
interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
type Move =
  paths['/api/v1/documents/batch-move']['post']['requestBody']['content']['application/json']['items'][number];
interface Snapshot {
  topics: TopicItem[];
  tags: TagItem[];
  documents: DocumentItem[];
}

export function usePersistentWorkspace(
  api: ApiClient,
  workspaceId: string,
  recheckSession: () => void,
  revalidation: number,
  userId: string,
) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const { t } = useLocale();
  const [error, setError] = useState<MessageKey | ''>('');
  const [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState<Move[] | null>(null);
  const current = useRef<AbortController | null>(null);
  const inFlight = useRef(false);
  const notification = useRef<BroadcastChannel | null>(null);
  const needsReload = useRef(false);
  const revision = useRef(0);
  const lastRevalidation = useRef(revalidation);
  // A failed or superseded read must not authorize further writes.
  const writable = useRef(false);
  const report = useCallback(
    (failure: unknown, signal: AbortSignal) => {
      if (signal.aborted) return;
      if (failure instanceof ApiError && (failure.status === 401 || failure.code === 'forbidden'))
        recheckSession();
      else if (failure instanceof ApiError && failure.status === 412)
        setError('operation.the_item_has_changed_in_the_meantime_reopen_the_editor');
      else if (failure instanceof ApiError && failure.status === 404)
        setError('operation.the_item_is_no_longer_available_check_the_updated_list');
      else if (failure instanceof ApiError && failure.code === 'topic_name_conflict')
        setError('operation.a_topic_with_this_name_already_exists_at_this_level');
      else if (failure instanceof ApiError && failure.code === 'topic_name_reserved')
        setError('operation.this_topic_name_is_reserved_at_the_root_level');
      else setError(errorMessageKey(failure));
    },
    [recheckSession],
  );
  const load = useCallback(
    async (signal: AbortSignal, clearError = true) => {
      const read = ++revision.current;
      writable.current = false;
      try {
        const data = await readSnapshot(api, signal);
        if (signal.aborted || read !== revision.current) return false;
        writable.current = true;
        setSnapshot(data);
        if (clearError) setError('');
        return true;
      } catch (failure) {
        if (read === revision.current) report(failure, signal);
        return false;
      }
    },
    [api, report],
  );

  const refreshAfterRecovery = useCallback(
    async (signal: AbortSignal) => {
      if (signal.aborted) return;
      notification.current?.postMessage('changed');
      if (inFlight.current) needsReload.current = true;
      else await load(signal, false);
    },
    [load],
  );

  const { recoveryError, importFiles, reconcileStored } = usePersistentUploads({
    api,
    workspaceId,
    userId,
    current,
    topicId: snapshot?.topics.find(({ topic }) => topic.isSystem)?.topic.id,
    run,
    report,
    refreshAfterRecovery,
  });

  useEffect(() => {
    const scope = new AbortController();
    const sessionSignal = api.sessionSignal;
    const invalidateScope = () => scope.abort();
    if (sessionSignal.aborted) invalidateScope();
    else sessionSignal.addEventListener('abort', invalidateScope, { once: true });
    current.current = scope;
    writable.current = false;
    const channel =
      typeof BroadcastChannel === 'undefined'
        ? null
        : new BroadcastChannel('minidocs-metadata-v1:' + workspaceId);
    notification.current = channel;
    function refresh() {
      if (inFlight.current) needsReload.current = true;
      else void load(scope.signal);
    }
    if (channel) channel.onmessage = refresh;
    refresh();
    void Promise.resolve().then(() => reconcileStored(scope.signal));
    return () => {
      sessionSignal.removeEventListener('abort', invalidateScope);
      scope.abort();
      current.current = null;
      writable.current = false;
      channel?.close();
    };
  }, [api, workspaceId, load, reconcileStored]);

  useEffect(() => {
    if (lastRevalidation.current === revalidation) return;
    lastRevalidation.current = revalidation;
    const signal = current.current?.signal;
    if (!signal) return;
    if (inFlight.current) needsReload.current = true;
    else void load(signal);
    void Promise.resolve().then(() => reconcileStored(signal));
  }, [load, revalidation, reconcileStored]);

  async function run<T>(mutate: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
    const signal = current.current?.signal;
    if (!signal || signal.aborted || inFlight.current) return null;
    if (!writable.current) {
      setError('operation.the_data_is_not_up_to_date_reload_first');
      return null;
    }
    inFlight.current = true;
    revision.current++;
    setBusy(true);
    setError('');
    try {
      const result = await mutate(signal);
      if (signal.aborted) return null;
      notification.current?.postMessage('changed');
      if (!(await load(signal)) && !signal.aborted)
        setError('operation.change_saved_reload_failed_reload_first');
      return signal.aborted ? null : result;
    } catch (failure) {
      if (signal.aborted) return null;
      report(failure, signal);
      // A transport failure may hide a committed write. Refresh, never retry it automatically.
      await load(signal, false);
      return null;
    } finally {
      while (!signal.aborted && needsReload.current) {
        needsReload.current = false;
        await load(signal, false);
      }
      inFlight.current = false;
      if (!signal.aborted) setBusy(false);
    }
  }

  // Refreshes invalidate the search cursor as well as the metadata snapshot.
  const searchSource = useMemo<SearchSource>(
    () => ({
      api,
      session: api.sessionSignal,
      revision: snapshot,
      onSessionChanged: recheckSession,
    }),
    [api, snapshot, recheckSession],
  );

  const documents = useMemo(
    () => snapshot?.documents.map(documentSummaryFromApi) ?? [],
    [snapshot],
  );

  function etag(items: readonly DocumentItem[], id: string) {
    return items.find((row) => row.document.id === id)?.etag;
  }
  function batchAllowed(count: number) {
    const problem = documentBatchErrorKey(count);
    if (problem) setError(problem);
    return !problem;
  }
  /** Read the same synchronous write guards used by run, including between renders. */
  function moveBlockReason() {
    const signal = current.current?.signal;
    if (!signal || signal.aborted) return operationText('operation.the_workspace_session_is_no_longer_active');
    if (inFlight.current) return operationText('operation.cannot_move_a_change_is_already_in_progress');
    if (!writable.current) return operationText('operation.the_data_is_not_up_to_date_reload_first');
    return '';
  }
  function applyMoves(items: Move[]) {
    if (!batchAllowed(items.length)) return Promise.resolve(null);
    return run(async (signal) => {
      if (items.some((item) => !item.etag)) throw new ApiError(428, 'version_required');
      const { data } = await api.request<{ items: (DocumentItem & { previousTopicId: string })[] }>(
        '/api/v1/documents/batch-move',
        'POST',
        { items },
        undefined,
        signal,
      );
      return data.items;
    });
  }

  async function assignTag(
    items: { id: string; etag?: string }[],
    tagId: string,
    on: boolean,
    signal: AbortSignal,
  ) {
    await api.request(
      '/api/v1/documents/batch-tags',
      'POST',
      { items, tagId, on },
      undefined,
      signal,
    );
  }

  return {
    ready: snapshot !== null,
    searchSource,
    trashScope: JSON.stringify([userId, workspaceId]),
    trashDocuments: (items: readonly { id: string; etag?: string }[]) => {
      if (!batchAllowed(items.length)) return Promise.resolve(null);
      return run(async (signal) => {
        if (items.some((item) => !item.etag)) throw new ApiError(428, 'version_required');
        let changed = 0;
        const trashed = new Set<string>();
        const failed: string[] = [];
        for (const item of items) {
          signal.throwIfAborted();
          try {
            await api.request(
              `/api/v1/documents/${encodeURIComponent(item.id)}/trash`,
              'POST',
              undefined,
              { 'If-Match': item.etag! },
              signal,
            );
            changed++;
            trashed.add(item.id);
          } catch (failure) {
            if (signal.aborted) throw failure;
            if (failure instanceof ApiError && (failure.status === 401 || failure.status === 403))
              throw failure;
            failed.push(item.id);
          }
        }
        if (changed)
          setUndo((previous) => {
            const remaining = previous?.filter((entry) => !trashed.has(entry.id));
            return remaining?.length ? remaining : null;
          });
        return { changed, failed };
      });
    },
    transcriptChanged: () => {
      const signal = current.current?.signal;
      if (signal && !signal.aborted) void refreshAfterRecovery(signal);
    },
    error: error ? formatUi(t(error), { count: documentActionLimit }) : recoveryError,
    busy,
    moveBlockReason,
    topics:
      snapshot?.topics.map(({ topic, etag }): Topic => ({
        etag,
        id: topic.id,
        name: topic.name,
        parentId: topic.parentId,
        ...(topic.isSystem ? { systemKey: 'UNASSIGNED' } : {}),
      })) ?? [],
    tags: snapshot?.tags.map(({ tag, etag }) => ({ ...tag, etag })) ?? [],
    documents,
    importFiles,
    // One workspace refresh per source file, not per imported PDF block.
    createPendingTranscripts: (
      inputs: readonly TranscriptImport[],
      operationSignal?: AbortSignal,
      automaticTargets?: ReadonlyMap<TranscriptImport, string>,
    ) =>
      run(async (signal) => {
        const requestSignal = operationSignal ? AbortSignal.any([signal, operationSignal]) : signal;
        let count = 0;
        const outcomes: ImportOutcome[] = [];
        if (pendingUpload(uploadScope(userId, workspaceId)))
          return {
            count,
            unconfirmed: inputs[0]?.fileName ?? null,
            outcomes: inputs.map((input): ImportOutcome => ({
              name: input.fileName,
              status: 'not-started',
              reason: operationText('operation.a_pdf_upload_is_unresolved'),
            })),
          };
        for (const input of inputs) {
          signal.throwIfAborted();
          if (requestSignal.aborted)
            return {
              count,
              unconfirmed: null,
              outcomes: [
                ...outcomes,
                ...inputs.slice(outcomes.length).map((remaining): ImportOutcome => ({
                  name: remaining.fileName,
                  status: 'not-started',
                  reason: operationText('operation.import_cancelled'),
                })),
              ],
            };
          try {
            const { data } = await api.request<components['schemas']['PendingTranscriptDto']>(
              '/api/v1/pending-transcripts',
              'POST',
              input,
              undefined,
              requestSignal,
            );
            count++;
            const outcome = automaticTargets
              ? await autoAssignPending(
                  api,
                  data,
                  automaticTargets.get(input),
                  requestSignal,
                  (failure) => report(failure, requestSignal),
                )
              : { name: input.fileName, status: 'pending' as const, transcriptId: data.id };
            outcomes.push(outcome);
            if (('stop' in outcome && outcome.stop) || !writable.current)
              return {
                count,
                unconfirmed: input.fileName,
                outcomes: [
                  ...outcomes,
                  ...inputs.slice(outcomes.length).map((entry): ImportOutcome => ({
                    name: entry.fileName,
                    status: 'not-started',
                  })),
                ],
              };
          } catch (failure) {
            if (signal.aborted) throw failure;
            if (!requestSignal.aborted) report(failure, signal);
            const rejected =
              !requestSignal.aborted &&
              failure instanceof ApiError &&
              [400, 409, 412, 413, 415, 422].includes(failure.status);
            outcomes.push({
              name: input.fileName,
              status: rejected ? 'failed' : 'unconfirmed',
              reason: errorMessage(failure, operationLanguage()),
            });
            if (rejected) continue;
            return {
              count,
              unconfirmed: input.fileName,
              outcomes: [
                ...outcomes,
                ...inputs.slice(outcomes.length).map((remaining): ImportOutcome => ({
                  name: remaining.fileName,
                  status: 'not-started',
                })),
              ],
            };
          }
        }
        return { count, unconfirmed: null, outcomes };
      }),
    assignPendingForImportedPdfs: (
      documentIds: ReadonlySet<string>,
      operationSignal: AbortSignal,
    ) =>
      run(async (signal) => {
        const requestSignal = AbortSignal.any([signal, operationSignal]);
        if (pendingUpload(uploadScope(userId, workspaceId))) return null;
        return assignImportedPending(api, documentIds, requestSignal, (failure) =>
          report(failure, requestSignal),
        );
      }),
    assignSafePendingTranscripts: (
      rows: readonly components['schemas']['PendingTranscriptDto'][],
      preferredTargets?: ReadonlyMap<string, string>,
    ) =>
      run(async (signal) => {
        const outcomes: ImportOutcome[] = [];
        if (pendingUpload(uploadScope(userId, workspaceId))) return outcomes;
        for (const row of rows) {
          signal.throwIfAborted();
          const result = await autoAssignPending(
            api,
            row,
            preferredTargets?.get(row.id),
            signal,
            (failure) => report(failure, signal),
          );
          outcomes.push(result);
          if (result.stop) break;
        }
        return outcomes;
      }),
    assignPendingTranscript: (
      id: string,
      pendingEtag: string,
      documentId: string,
      transcriptEtag: string,
      replace: boolean,
    ) =>
      run(
        async (signal) =>
          (
            await api.request<components['schemas']['PendingAssignmentResult']>(
              `/api/v1/pending-transcripts/${encodeURIComponent(id)}/assign`,
              'POST',
              { documentId, conflictAction: replace ? 'replace' : 'cancel' },
              { 'If-Match': pendingEtag, 'X-Transcript-If-Match': transcriptEtag },
              signal,
            )
          ).data,
      ),
    discardPendingTranscript: (id: string, etag: string) =>
      run(async (signal) => {
        await api.request(
          `/api/v1/pending-transcripts/${encodeURIComponent(id)}`,
          'DELETE',
          undefined,
          { 'If-Match': etag },
          signal,
        );
        return true;
      }),
    saveMetadata: async (change: DocumentMetadataChange) => {
      const result = await run(async (signal) => {
        if (!change.etag) throw new ApiError(428, 'version_required');
        if (metadataError(change.fields)) throw new Error('Invalid document metadata');
        await api.request<DocumentItem>(
          `/api/v1/documents/${encodeURIComponent(change.id)}`,
          'PATCH',
          { title: change.fields.title, documentDate: change.fields.date },
          { 'If-Match': change.etag },
          signal,
        );
        return true;
      });
      return result === true;
    },
    updatePages: (id: string, pages: number) => {
      const row = snapshot?.documents.find(({ document }) => document.id === id);
      if (!row || row.document.pageCount === pages || !Number.isInteger(pages) || pages < 1) return;
      void run(async (signal) => {
        await api.request(
          `/api/v1/documents/${id}/page-count`,
          'PUT',
          { pageCount: pages, source: 'viewer' },
          { 'If-Match': row.etag },
          signal,
        );
      });
    },
    undo: undo ? new Map(undo.map(({ id, targetTopicId }) => [id, targetTopicId])) : null,
    reload: async () => {
      const signal = current.current?.signal;
      if (!signal) return;
      if (inFlight.current) {
        needsReload.current = true;
        return;
      }
      await load(signal);
      await reconcileStored(signal);
    },
    saveTopic: (
      id: string | null,
      fields: { name?: string; parentId?: string | null },
      expectedEtag?: string,
    ) =>
      run(async (signal) => {
        if (id && !expectedEtag) throw new ApiError(428, 'version_required');
        return (
          await api.request<TopicItem['topic']>(
            '/api/v1/topics' + (id ? '/' + id : ''),
            id ? 'PATCH' : 'POST',
            fields,
            id ? { 'If-Match': expectedEtag ?? '' } : undefined,
            signal,
          )
        ).data;
      }),
    deleteTopic: (id: string, expectedEtag?: string) =>
      run(async (signal) => {
        if (!expectedEtag) throw new ApiError(428, 'version_required');
        await api.request(
          '/api/v1/topics/' + id,
          'DELETE',
          undefined,
          { 'If-Match': expectedEtag ?? '' },
          signal,
        );
        return true;
      }),
    saveTag: async (
      tag: TagDefinition,
      mode: 'create' | 'update',
      selected?: readonly DocumentSummary[],
    ) => {
      if (selected && !batchAllowed(selected.length)) return null;
      const result = await run(async (signal) => {
        const updating = mode === 'update';
        if (updating && !tag.etag) throw new ApiError(428, 'version_required');
        const { name, description, color } = tag;
        const items = selected?.map(({ id, etag }) => ({ id, etag }));
        if (items?.some((item) => !item.etag)) throw new ApiError(428, 'version_required');
        const { data } = await api.request<components['schemas']['TagDto']>(
          '/api/v1/tags' + (updating ? '/' + tag.id : ''),
          updating ? 'PATCH' : 'POST',
          { name, description, color },
          updating ? { 'If-Match': tag.etag! } : undefined,
          signal,
        );
        if (items?.length && !signal.aborted) {
          try {
            await assignTag(items, data.id, true, signal);
          } catch (failure) {
            return { assignment: failure };
          }
        }
        return {};
      });
      if (!result) return null;
      if ('assignment' in result) {
        const signal = current.current?.signal;
        if (!signal || signal.aborted) return null;
        report(result.assignment, signal);
        return 'assignment_unconfirmed' as const;
      }
      return true;
    },
    deleteTag: (id: string, expectedEtag?: string) =>
      run(async (signal) => {
        if (!expectedEtag) throw new ApiError(428, 'version_required');
        await api.request(
          '/api/v1/tags/' + id,
          'DELETE',
          undefined,
          { 'If-Match': expectedEtag ?? '' },
          signal,
        );
        return true;
      }),
    setTag: (
      ids: readonly string[],
      tagId: string,
      on: boolean,
      versions?: ReadonlyMap<string, string>,
    ) => {
      if (!batchAllowed(ids.length)) return Promise.resolve(null);
      return run(async (signal) => {
        const items = ids.map((id) => ({
          id,
          etag: versions ? versions.get(id) : etag(snapshot?.documents ?? [], id),
        }));
        if (items.some((item) => !item.etag)) throw new ApiError(428, 'version_required');
        await assignTag(items, tagId, on, signal);
        return true;
      });
    },
    move: async (
      ids: readonly string[],
      targetTopicId: string,
      versions?: ReadonlyMap<string, string>,
    ) => {
      if (!snapshot || !batchAllowed(ids.length)) return false;
      const items = ids.map((id) => ({
        id,
        targetTopicId,
        etag: (versions ? versions.get(id) : etag(snapshot.documents, id)) ?? '',
      }));
      const changed = await applyMoves(items);
      if (!changed) return false;
      const reverse = changed
        .filter((row) => row.previousTopicId !== row.document.topicId)
        .map((row) => ({
          id: row.document.id,
          targetTopicId: row.previousTopicId,
          etag: row.etag,
        }));
      setUndo(reverse.length ? reverse : null);
      return true;
    },
    undoMove: async () => {
      if (!undo?.length || !snapshot) return;
      const topics = new Set(snapshot.topics.map(({ topic }) => topic.id));
      const inbox = snapshot.topics.find(({ topic }) => topic.isSystem)?.topic.id;
      const items = undo.map((entry) => ({
        ...entry,
        targetTopicId: topics.has(entry.targetTopicId)
          ? entry.targetTopicId
          : (inbox ?? entry.targetTopicId),
      }));
      if (await applyMoves(items)) setUndo(null);
    },
  };
}

async function readSnapshot(api: ApiClient, signal: AbortSignal): Promise<Snapshot> {
  async function pages<T>(path: string) {
    const rows: T[] = [];
    let cursor: string | null = null;
    const seen = new Set<string>();
    do {
      const { data }: { data: Page<T> } = await api.request<Page<T>>(
        path + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''),
        'GET',
        undefined,
        undefined,
        signal,
      );
      rows.push(...data.items);
      cursor = data.nextCursor;
      if (cursor && seen.has(cursor)) throw new Error(operationText('operation.page_sequence_repeated'));
      if (cursor) seen.add(cursor);
    } while (cursor);
    return rows;
  }
  const [topics, tags, documents] = await Promise.all([
    api.request<TopicItem[]>('/api/v1/topics', 'GET', undefined, undefined, signal),
    pages<TagItem>('/api/v1/tags'),
    pages<DocumentItem>('/api/v1/documents'),
  ]);
  return { topics: topics.data, tags, documents };
}

export type PersistentWorkspace = ReturnType<typeof usePersistentWorkspace>;
