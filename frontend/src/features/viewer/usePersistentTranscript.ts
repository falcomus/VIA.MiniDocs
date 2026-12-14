import { useLocale } from '../localization/useLocale';
import { formatUi, type MessageKey } from '../localization/messages';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiError, errorMessageKey } from '../auth/api';
import type { ApiClient } from '../auth/api';
import type { DocumentSummary } from '../documents/document.types';
import { applyTranscriptOperation } from '../documents/transcriptOperations';
import type { TranscriptOperation } from '../documents/transcriptOperations';

type Transcript = components['schemas']['TranscriptDto'];
type ReplaceResult = components['schemas']['TranscriptReplaceResult'];
type Drafts = ReadonlyMap<number, string>;

export interface TranscriptSource {
  readonly api: ApiClient;
  readonly session: AbortSignal;
  readonly onSessionChanged: () => void;
}

function version(response: Response) {
  const tag = response.headers.get('ETag');
  if (!tag || tag.startsWith('W/')) throw new Error('Missing transcript version');
  return tag;
}

function asDocument(document: DocumentSummary, transcript: Transcript): DocumentSummary {
  return {
    ...document,
    transcript: transcript.present
      ? {
          edited: transcript.edited,
          pages: transcript.pages.map(({ page, text }) => ({ page: Number(page), text })),
        }
      : null,
  };
}

/** Each PUT consumes the last confirmed aggregate ETag. Failed/uncertain writes are never retried. */
export function usePersistentTranscript(
  source: TranscriptSource | undefined,
  id: string,
  document: DocumentSummary | undefined,
  onChanged?: () => void,
) {
  const { t } = useLocale();
  const [attempt, setAttempt] = useState(0);
  const api = source?.api;
  const session = source?.session;
  const onSessionChanged = source?.onSessionChanged;
  const scope = useMemo(() => ({ api, session, id, attempt }), [api, session, id, attempt]);
  type State = {
    scope: typeof scope;
    transcript: Transcript | null;
    etag: string;
    drafts: Drafts;
    busy: boolean;
    error: MessageKey | '';
    uncertain?: boolean;
    notice: MessageKey | '';
    replacementCount?: ReplaceResult['replacements'];
  };
  const [stored, setStored] = useState<State | null>(null);
  const request = useRef<{ scope: typeof scope; signal: AbortSignal } | null>(null);
  const writing = useRef<typeof scope | null>(null);
  const state = !session?.aborted && stored?.scope === scope ? stored : null;
  const path = `/api/v1/documents/${encodeURIComponent(id)}/transcript`;
  useEffect(() => {
    if (!api || !session || session.aborted) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, session]);
    request.current = { scope, signal };
    const invalidate = () => setStored(null);
    session.addEventListener('abort', invalidate, { once: true });
    const base: State = {
      scope,
      transcript: null,
      etag: '',
      drafts: new Map(),
      busy: false,
      error: '',
      notice: '',
    };
    void api.request<Transcript>(path, 'GET', undefined, undefined, signal).then(
      ({ data, response }) => {
        if (signal.aborted) return;
        try {
          setStored({ ...base, transcript: data, etag: version(response) });
        } catch {
          setStored({
            ...base,
            error: 'viewer.transcript_version_invalid',
          });
        }
      },
      (failure: unknown) => {
        if (signal.aborted) return;
        setStored({ ...base, error: errorMessageKey(failure) });
        if (failure instanceof ApiError && (failure.status === 401 || failure.code === 'forbidden'))
          onSessionChanged?.();
      },
    );
    return () => {
      session.removeEventListener('abort', invalidate);
      controller.abort();
      request.current = null;
    };
  }, [api, session, scope, path, onSessionChanged]);

  const dirty = Boolean(state?.drafts.size);
  const busy = Boolean(state?.busy);
  useEffect(() => {
    if (!dirty && !busy) return;
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty, busy]);

  const confirmed =
    document && state?.transcript ? asDocument(document, state.transcript) : document;
  // Retain every draft even if a concurrent page-count update makes that page invalid.
  const edited =
    confirmed && state?.drafts.size
      ? {
          ...confirmed,
          transcript: {
            edited: true,
            pages: [
              ...(confirmed.transcript?.pages ?? []).filter((page) => !state.drafts.has(page.page)),
              ...Array.from(state.drafts, ([page, text]) => ({ page, text })),
            ].sort((a, b) => a.page - b.page),
          },
        }
      : confirmed;
  const ready = Boolean(document && state?.transcript && state.etag && !state.error);
  const invalidDraft = Boolean(
    state && [...state.drafts.keys()].some((page) => page > (document?.pages ?? 1)),
  );
  const canSave = ready && dirty && !busy && !invalidDraft;
  function activeSignal() {
    const active = request.current;
    return active?.scope === scope && !active.signal.aborted ? active.signal : undefined;
  }
  function changePage(page: number, text: string) {
    if (!state?.transcript || !ready || busy || writing.current === scope || !activeSignal())
      return;
    setStored((previous) => {
      if (previous?.scope !== scope || !previous.transcript || previous.busy || previous.error)
        return previous;
      const drafts = new Map(previous.drafts);
      const original =
        previous.transcript.pages.find((part) => Number(part.page) === page)?.text ?? '';
      if (original === text) drafts.delete(page);
      else drafts.set(page, text);
      return { ...previous, drafts, notice: '' };
    });
  }
  async function write(replace?: Extract<TranscriptOperation, { kind: 'replace-all' }>) {
    const signal = activeSignal();
    if (!api || !signal || !state?.transcript || !ready || writing.current === scope || busy)
      return;
    if (replace ? dirty : !canSave) return;
    writing.current = scope;
    let next: State = { ...state, busy: true, notice: '' };
    setStored(next);
    try {
      if (replace) {
        const { data, response } = await api.request<ReplaceResult>(
          path + '/replace-all',
          'POST',
          { query: replace.query, replacement: replace.replacement },
          { 'If-Match': next.etag },
          signal,
        );
        if (signal.aborted) return;
        next = {
          ...next,
          transcript: data.transcript,
          etag: version(response),
          notice: 'viewer.transcript_replaced_saved',
          replacementCount: data.replacements,
        };
      } else {
        for (const [page, text] of state.drafts) {
          const { data, response } = await api.request<Transcript>(
            `${path}/pages/${page}`,
            'PUT',
            { text },
            { 'If-Match': next.etag },
            signal,
          );
          if (signal.aborted) return;
          const etag = version(response);
          const remaining = new Map(next.drafts);
          remaining.delete(page);
          next = { ...next, transcript: data, etag, drafts: remaining };
          setStored(next);
        }
        next = { ...next, notice: 'viewer.transcript_saved' };
      }
    } catch (failure) {
      if (signal.aborted) return;
      next = {
        ...next,
        error: errorMessageKey(failure),
        uncertain: true,
      };
      if (failure instanceof ApiError && (failure.status === 401 || failure.code === 'forbidden'))
        onSessionChanged?.();
    } finally {
      if (writing.current === scope) writing.current = null;
      if (!signal.aborted) {
        setStored({ ...next, busy: false });
        // Refresh overview/search and notify sibling tabs even if the write outcome is uncertain.
        onChanged?.();
      }
    }
  }
  function edit(operation: TranscriptOperation) {
    if (!ready || busy || writing.current === scope || !edited) return;
    if (operation.kind === 'set') changePage(operation.page, operation.text);
    else if (operation.kind === 'replace-one') {
      const updated = applyTranscriptOperation(edited, operation);
      const text = updated.transcript?.pages.find(
        (page) => page.page === operation.match.page,
      )?.text;
      if (updated !== edited && text !== undefined) changePage(operation.match.page, text);
    } else void write(operation);
  }
  return {
    document: edited,
    drafts: state?.drafts,
    ready,
    canSave,
    dirty,
    busy,
    error: state?.error ? t(state.error) + (state.uncertain ? ' ' + t('viewer.transcript_uncertain') : '') : '',
    notice: state?.notice ? formatUi(t(state.notice), { count: state.replacementCount ?? 0 }) : '',
    edit,
    save: () => void write(),
    reload: () => {
      if (writing.current === scope || busy) return;
      if (
        dirty &&
        !window.confirm(t('viewer.transcript_reload_confirm'))
      )
        return;
      setAttempt((value) => value + 1);
    },
  };
}
export type PersistentTranscript = ReturnType<typeof usePersistentTranscript>;
