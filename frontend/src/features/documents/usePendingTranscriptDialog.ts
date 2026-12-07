import type { ReportTranscriptImport, ResolveTranscriptImport } from './importResult';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiError, errorMessage } from '../auth/api';
import { prepareTranscriptSources } from './prepareTranscriptSources';
import type { PersistentWorkspace } from './usePersistentWorkspace';

type Page = components['schemas']['PageOfPendingTranscriptDto'];
type Transcript = components['schemas']['TranscriptDto'];
const endpoint = '/api/v1/pending-transcripts';
const warningLabels: Record<string, string> = {
  topic_not_applied: 'Quellthema nicht übernommen.',
  date_not_applied: 'Quelldatum nicht übernommen.',
  title_not_applied: 'Quelltitel nicht übernommen.',
};

/** Owns the versioned import workflow; all writes use the workspace write boundary. */
export function usePendingTranscriptDialog(
  workspace: PersistentWorkspace,
  initialFiles: readonly File[],
  initialProcessing: boolean,
  onImportResult?: ReportTranscriptImport,
  onImportResolved?: ResolveTranscriptImport,
  preferredTargets?: ReadonlyMap<string, string>,
) {
  const { api, session, revision, onSessionChanged } = workspace.searchSource;
  const [files, setFiles] = useState(initialFiles);
  const [attempt, setAttempt] = useState(0);
  const [navigation, setNavigation] = useState<{ revision: object | null; cursor: string | null }>({
    revision,
    cursor: null,
  });
  const cursor = navigation.revision === revision ? navigation.cursor : null;
  const scope = useMemo(
    () => ({ api, session, revision, cursor, attempt }),
    [api, session, revision, cursor, attempt],
  );
  const [loaded, setLoaded] = useState<{
    scope: typeof scope;
    page: Page | null;
    error: string;
  } | null>(null);
  const state = !session.aborted && loaded?.scope === scope ? loaded : null;
  const [selectedId, setSelectedId] = useState('');
  const [batch, setBatch] = useState<{ session: AbortSignal; ids: readonly string[] }>({
    session,
    ids: [],
  });
  const batchIds =
    batch.session === session
      ? (state?.page?.items ?? []).filter((row) => batch.ids.includes(row.id)).map((row) => row.id)
      : [];
  function changeBatch(ids: readonly string[]) {
    setBatch({ session, ids });
  }
  const selected = state?.page?.items.find((row) => row.id === selectedId);
  const [documentChoice, setDocumentChoice] = useState<string | null>(null);
  const proposedId = selected ? preferredTargets?.get(selected.id) : undefined;
  const preferredId =
    proposedId && selected?.candidateDocumentIds.includes(proposedId) ? proposedId : '';
  const documentId = documentChoice ?? preferredId;
  const [confirmation, setConfirmation] = useState<{
    scope: typeof scope;
    id: string;
    etag: string;
    documentId: string;
    transcriptEtag: string;
    present: boolean;
  } | null>(null);
  const confirmed =
    confirmation?.scope === scope &&
    confirmation.id === selected?.id &&
    confirmation.etag === selected?.etag &&
    confirmation.documentId === documentId
      ? confirmation
      : null;
  const [discard, setDiscard] = useState<{ scope: typeof scope; id: string; etag: string } | null>(
    null,
  );
  const discarding =
    discard?.scope === scope && discard.id === selected?.id && discard.etag === selected?.etag;
  const [batchDiscard, setBatchDiscard] = useState<{
    scope: typeof scope;
    ids: readonly string[];
  } | null>(null);
  const discardingBatch = batchDiscard?.scope === scope;
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  const lifetime = useRef<AbortController | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const blocked = busy || workspace.busy || initialProcessing;

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    ref.current?.focus();
    const invalidate = () => {
      controller.abort();
      setFiles([]);
      setLoaded(null);
      setConfirmation(null);
      setNotice('');
      setFailure('');
    };
    if (session.aborted) controller.abort();
    else session.addEventListener('abort', invalidate, { once: true });
    return () => {
      controller.abort();
      session.removeEventListener('abort', invalidate);
      lifetime.current = null;
    };
  }, [session]);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, session]);
    const path = endpoint + '?limit=50' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
    void api.request<Page>(path, 'GET', undefined, undefined, signal).then(
      ({ data }) => {
        if (!signal.aborted) setLoaded({ scope, page: data, error: '' });
      },
      (error: unknown) => {
        if (signal.aborted) return;
        setLoaded({ scope, page: null, error: errorMessage(error) });
        if (error instanceof ApiError && (error.status === 401 || error.code === 'forbidden'))
          onSessionChanged();
      },
    );
    return () => controller.abort();
  }, [api, session, scope, cursor, onSessionChanged]);

  function reload(nextId = '') {
    setNavigation({ revision, cursor: null });
    setAttempt((value) => value + 1);
    setSelectedId(nextId);
    setDocumentChoice(null);
    setConfirmation(null);
    setDiscard(null);
  }

  async function operate(action: (signal: AbortSignal) => Promise<void>) {
    const signal = lifetime.current?.signal;
    if (!signal || signal.aborted || active.current || workspace.busy || initialProcessing) return;
    active.current = true;
    setBusy(true);
    setFailure('');
    setNotice('');
    ref.current?.focus();
    try {
      await action(signal);
    } catch (error) {
      if (!signal.aborted) {
        setFailure(errorMessage(error));
        if (error instanceof ApiError && (error.status === 401 || error.code === 'forbidden'))
          onSessionChanged();
      }
    } finally {
      active.current = false;
      if (!signal.aborted) setBusy(false);
    }
  }

  function importSelected() {
    void operate(async (signal) => {
      setFiles([]);
      const errors: string[] = [];
      let count = 0;
      let sources;
      try {
        sources = await prepareTranscriptSources(files, signal);
      } catch (error) {
        if (signal.aborted) return;
        for (const file of files)
          onImportResult?.(file, [
            { name: file.name, status: 'not-started', reason: errorMessage(error) },
          ]);
        throw error;
      }
      for (const [index, source] of sources.entries()) {
        const { file } = source;
        if ('failure' in source) {
          onImportResult?.(file, [{ name: file.name, status: 'failed', reason: source.failure }]);
          errors.push(file.name + ': ' + source.failure);
          continue;
        }
        if (signal.aborted) return;
        const imports = source.entries;
        const result = await workspace.createPendingTranscripts(imports);
        if (signal.aborted) return;
        count += result?.count ?? 0;
        onImportResult?.(file, result?.outcomes ?? [{ name: file.name, status: 'not-started' }]);
        if (!result || result.unconfirmed) {
          for (const later of files.slice(index + 1))
            onImportResult?.(later, [
              {
                name: later.name,
                status: 'not-started',
                reason: 'Der vorherige Import muss geklärt werden.',
              },
            ]);
          setFailure(
            `${result?.unconfirmed ?? file.name}: Import nicht bestätigt. Bitte prüfe den Importeingang vor einem erneuten Import. Weitere Blöcke wurden nicht gesendet.`,
          );
          setNotice([`${count} Transkriptimporte bestätigt.`, ...errors].join(' '));
          reload();
          return;
        }
      }
      setNotice([`${count} Transkriptimporte bestätigt.`, ...errors].join(' '));
      reload();
    });
  }

  function checkAssignment() {
    if (!selected?.candidateDocumentIds.includes(documentId)) return;
    setConfirmation(null);
    setDiscard(null);
    void operate(async (signal) => {
      const { data, response } = await api.request<Transcript>(
        `/api/v1/documents/${encodeURIComponent(documentId)}/transcript`,
        'GET',
        undefined,
        undefined,
        signal,
      );
      if (signal.aborted) return;
      const tag = response.headers.get('ETag');
      if (!tag || !/^"[^"]+"$/.test(tag)) throw new Error('Missing transcript version');
      setConfirmation({
        scope,
        id: selected.id,
        etag: selected.etag,
        documentId,
        transcriptEtag: tag,
        present: data.present,
      });
    });
  }

  function assign() {
    if (!confirmed) return;
    void operate(async (signal) => {
      const result = await workspace.assignPendingTranscript(
        confirmed.id,
        confirmed.etag,
        confirmed.documentId,
        confirmed.transcriptEtag,
        confirmed.present,
      );
      if (signal.aborted) return;
      const reason = result
        ? [
            'Transkript zugeordnet.',
            ...result.warnings.map(
              (warning) =>
                warningLabels[warning] ?? 'Weitere Quellmetadaten wurden nicht übernommen.',
            ),
          ].join(' ')
        : 'Zuordnung nicht bestätigt. Bitte prüfe den aktualisierten Importeingang und das PDF.';
      const inReport = onImportResolved?.(
        confirmed.id,
        result ? (result.warnings.length ? 'warning' : 'success') : 'unconfirmed',
        reason,
      );
      if (result && !inReport) setNotice(reason);
      if (!result && !inReport) setFailure(reason);
      if (result && batchIds.includes(confirmed.id)) {
        const remaining = batchIds.filter((id) => id !== confirmed.id);
        changeBatch(remaining);
        reload(remaining[0] ?? '');
      } else {
        if (!result) changeBatch([]);
        reload();
      }
    });
  }

  function assignBatch() {
    if (!state?.page) return;
    const rows = state.page.items.filter((row) => batchIds.includes(row.id));
    if (!rows.length) return;
    void operate(async (signal) => {
      const outcomes = await workspace.assignSafePendingTranscripts(rows, preferredTargets);
      if (signal.aborted) return;
      const completed = new Set(
        (outcomes ?? [])
          .filter(({ status }) => status === 'success' || status === 'warning')
          .map(({ transcriptId }) => transcriptId),
      );
      let standaloneCount = completed.size;
      for (const result of outcomes ?? []) {
        if (result.transcriptId)
          if (
            onImportResolved?.(result.transcriptId, result.status, result.reason ?? '') &&
            completed.has(result.transcriptId)
          )
            standaloneCount--;
      }
      const remaining = rows.filter(({ id }) => !completed.has(id)).map(({ id }) => id);
      changeBatch(remaining);
      const unconfirmed = outcomes?.some(({ status }) => status === 'unconfirmed');
      if (!outcomes || unconfirmed)
        setFailure('Zuordnung nicht bestätigt. Bitte prüfe den Importeingang.');
      else if (standaloneCount > 0 || remaining.length)
        setNotice(
          [
            standaloneCount > 0
              ? `${standaloneCount} Transkript${standaloneCount === 1 ? '' : 'e'} zugeordnet.`
              : '',
            remaining.length ? 'Ein Teil der Auswahl benötigt noch eine Entscheidung.' : '',
          ]
            .filter(Boolean)
            .join(' '),
        );
      reload(unconfirmed ? '' : (remaining[0] ?? ''));
    });
  }

  function discardBatch() {
    if (blocked || !state?.page) return;
    if (!discardingBatch) return;
    const rows = state.page.items.filter((row) => batchDiscard.ids.includes(row.id));
    if (!rows.length) return;
    setBatchDiscard(null);
    void operate(async (signal) => {
      let count = 0;
      for (const row of rows) {
        if (signal.aborted) return;
        const result = await workspace.discardPendingTranscript(row.id, row.etag);
        if (signal.aborted) return;
        onImportResolved?.(
          row.id,
          result ? 'skipped' : 'unconfirmed',
          result ? 'Transkript verworfen.' : 'Verwerfen nicht bestätigt.',
        );
        if (!result) {
          setFailure(
            'Verwerfen nicht bestätigt. Weitere Importe wurden nicht verworfen. Bitte prüfe den aktualisierten Importeingang.',
          );
          break;
        }
        count++;
      }
      setNotice(`${count} Transkriptimporte verworfen.`);
      changeBatch([]);
      reload();
    });
  }

  function discardSelected() {
    if (!selected || !discarding) return;
    void operate(async (signal) => {
      const result = await workspace.discardPendingTranscript(selected.id, selected.etag);
      if (signal.aborted) return;
      if (result) setNotice('Transkriptimport verworfen.');
      else setFailure('Verwerfen nicht bestätigt. Bitte prüfe den aktualisierten Importeingang.');
      onImportResolved?.(
        selected.id,
        result ? 'skipped' : 'unconfirmed',
        result ? 'Transkript verworfen.' : 'Verwerfen nicht bestätigt.',
      );
      reload();
    });
  }

  function selectEntry(id: string) {
    setSelectedId(id);
    setDocumentChoice(null);
    setConfirmation(null);
    setDiscard(null);
  }
  function selectDocument(id: string) {
    setDocumentChoice(id);
    setConfirmation(null);
    setDiscard(null);
  }
  function startDiscard() {
    if (!selected) return;
    setConfirmation(null);
    setDiscard({ scope, id: selected.id, etag: selected.etag });
  }
  function refresh() {
    changeBatch([]);
    void operate(async (signal) => {
      await workspace.reload();
      if (!signal.aborted) reload();
    });
  }
  function nextPage() {
    const next = state?.page?.nextCursor;
    if (!next) return;
    setNavigation({ revision, cursor: next });
    changeBatch([]);
    selectEntry('');
  }
  return {
    invalidated: session.aborted,
    ref,
    files,
    setFiles,
    blocked,
    state,
    selected,
    batchIds,
    changeBatch,
    discardBatch,
    discardingBatch,
    startDiscardBatch: () => setBatchDiscard({ scope, ids: batchIds }),
    cancelDiscardBatch: () => setBatchDiscard(null),
    assignBatch,
    documentId,
    preferredId,
    confirmed,
    discarding,
    failure,
    notice,
    importSelected,
    selectEntry,
    selectDocument,
    checkAssignment,
    assign,
    cancelAssignment: () => setConfirmation(null),
    startDiscard,
    discardSelected,
    cancelDiscard: () => setDiscard(null),
    refresh,
    nextPage,
  };
}
