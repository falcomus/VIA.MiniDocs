import { useEffect, useMemo, useRef, useState } from 'react';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiError, errorMessage } from '../auth/api';
import { readTranscriptFile } from './transcriptImport';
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
  const selected = state?.page?.items.find((row) => row.id === selectedId);
  const [documentId, setDocumentId] = useState('');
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

  function reload() {
    setNavigation({ revision, cursor: null });
    setAttempt((value) => value + 1);
    setSelectedId('');
    setDocumentId('');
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
      for (const file of files) {
        let imports;
        try {
          imports = await readTranscriptFile(file);
        } catch (error) {
          if (signal.aborted) return;
          errors.push(
            `${file.name}: ${error instanceof RangeError ? error.message : 'Datei konnte nicht gelesen werden.'}`,
          );
          continue;
        }
        if (signal.aborted) return;
        const result = await workspace.createPendingTranscripts(imports);
        if (signal.aborted) return;
        count += result?.count ?? 0;
        if (!result || result.unconfirmed) {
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
      if (result)
        setNotice(
          [
            'Transkript zugeordnet.',
            ...result.warnings.map(
              (warning) =>
                warningLabels[warning] ?? 'Weitere Quellmetadaten wurden nicht übernommen.',
            ),
          ].join(' '),
        );
      else
        setFailure(
          'Zuordnung nicht bestätigt. Bitte prüfe den aktualisierten Importeingang und das PDF.',
        );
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
      reload();
    });
  }

  function selectEntry(id: string) {
    setSelectedId(id);
    setDocumentId('');
    setConfirmation(null);
    setDiscard(null);
  }
  function selectDocument(id: string) {
    setDocumentId(id);
    setConfirmation(null);
    setDiscard(null);
  }
  function startDiscard() {
    if (!selected) return;
    setConfirmation(null);
    setDiscard({ scope, id: selected.id, etag: selected.etag });
  }
  function refresh() {
    void operate(async (signal) => {
      await workspace.reload();
      if (!signal.aborted) reload();
    });
  }
  function nextPage() {
    const next = state?.page?.nextCursor;
    if (!next) return;
    setNavigation({ revision, cursor: next });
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
    documentId,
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
