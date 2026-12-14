import { formatUi, type MessageKey } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
import { useEffect, useReducer, useRef, useState } from 'react';
import { documentReducer } from '../documents/documentOperations';
import type { DocumentAction, DocumentState } from '../documents/documentOperations';
import { initialDocuments, initialTags, initialTopics } from '../documents/demoDataset';
import type { DocumentSummary } from '../documents/document.types';
import type { TagDefinition } from '../documents/tags';
import type { Topic } from '../topics/topic.types';
import { useTheme } from '../settings/useTheme';
import { DocumentViewer } from './DocumentViewer';
import { Icon } from '../../components/Icon';
import styles from './DocumentViewer.module.css';
import { channelName, matchesResponse } from './pdfTransfer';
import type { PdfResponse } from './pdfTransfer';
import type { TranscriptOperation } from '../documents/transcriptOperations';
import type { DocumentMetadataChange } from '../documents/documentMetadata';

/** A received Blob belongs to this tab; no continued connection or opener is needed. */
export function StandaloneViewer() {
  const { t } = useLocale();
  useTheme();
  const params = new URLSearchParams(window.location.search);
  const id = params.get('document') ?? '';
  const isViewer = params.get('viewer') === 'tab';
  const owner = params.get('owner') ?? '';
  const rawPage = params.get('page');
  const page = rawPage === null ? 1 : Number(rawPage);
  const demo = initialDocuments.find((item) => item.id === id);
  const [transfer, setTransfer] = useState<PdfResponse | 'missing' | null>(null);
  const [pending, setPending] = useState(0);
  const [message, setMessage] = useState<MessageKey | ''>('');
  const [topicState, setTopicState] = useState<{
    documentId: string;
    topicId: string;
    topics: readonly Topic[];
  } | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const pendingIds = useRef(new Set<string>());
  const metadataRequest = useRef<{ id: string; complete: (confirmed: boolean) => void } | null>(null);
  const returnRequested = useRef(false);
  const closeAfterAck = () => {
    window.close();
    setMessage('viewer.return_to_overview_tab');
  };
  useEffect(() => {
    if (!pending) return;
    const timeout = window.setTimeout(() => {
      setMessage(
        'viewer.no_overview_ack',
      );
    }, 5000);
    return () => window.clearTimeout(timeout);
  }, [pending]);
  useEffect(() => {
    if ((demo && !owner) || !isViewer || !id) return;
    if (typeof BroadcastChannel === 'undefined') return;
    const requestId = crypto.randomUUID();
    const channel = new BroadcastChannel(channelName);
    channelRef.current = channel;
    const timeout = window.setTimeout(() => {
      channel.close();
      setTransfer('missing');
    }, 5000);
    channel.onmessage = (event: MessageEvent<unknown>) => {
      const data = event.data as Record<string, unknown> | null;
      if (
        owner &&
        data?.kind === 'document-unavailable' &&
        data.owner === owner &&
        (data.documentId === undefined || data.documentId === id)
      ) {
        window.clearTimeout(timeout);
        pendingIds.current.clear();
        metadataRequest.current?.complete(false);
        setPending(0);
        channel.close();
        channelRef.current = null;
        setTransfer('missing');
        return;
      }
      if (owner && data?.kind === 'metadata-result' && data.owner === owner &&
          metadataRequest.current && data.requestId === metadataRequest.current.id) {
        metadataRequest.current.complete(data.confirmed === true);
        return;
      }
      if (
        owner &&
        data?.kind === 'transcript-ack' &&
        data.owner === owner &&
        typeof data.requestId === 'string' &&
        pendingIds.current.delete(data.requestId)
      ) {
        setPending(pendingIds.current.size);
        if (returnRequested.current && pendingIds.current.size === 0) closeAfterAck();
        return;
      }
      if (
        data?.kind === 'topic-state' &&
        data.owner === owner &&
        data.documentId === id &&
        typeof data.topicId === 'string' &&
        Array.isArray(data.topics)
      ) {
        setTopicState({ documentId: id, topicId: data.topicId, topics: data.topics as Topic[] });
        return;
      }
      if (!matchesResponse(event.data, requestId, id)) return;
      window.clearTimeout(timeout);
      if (!owner) channel.close();
      setTransfer(event.data);
    };
    channel.postMessage({
      kind: 'request',
      requestId,
      documentId: id,
      ...(owner ? { owner } : {}),
    });
    return () => {
      window.clearTimeout(timeout);
      channel.close();
      channelRef.current = null;
      metadataRequest.current?.complete(false);
    };
  }, [demo, id, isViewer, owner]);
  if (
    !isViewer ||
    !id ||
    !Number.isInteger(page) ||
    page < 1 ||
    (demo && demo.pages !== null && page > demo.pages)
  )
    return <Unavailable />;
  if ((!demo || owner) && typeof BroadcastChannel === 'undefined') return <Unavailable />;
  if ((!demo || owner) && !transfer)
    return <main role="status">{t('viewer.requesting_document_from_the_overview_tab')}</main>;
  if ((!demo || owner) && transfer === 'missing') return <Unavailable />;
  const received = transfer && transfer !== 'missing' ? transfer : null;
  const doc = received?.document ?? demo;
  if (!doc) return <Unavailable />;
  return (
    <>
      {message && <p role="status">{t(message)}</p>}
      <StandaloneDocument
        key={doc.id}
        doc={doc}
        page={page}
        term={params.get('term') ?? ''}
        topics={topicState?.topics ?? received?.topics ?? initialTopics}
        topicState={topicState}
        tags={received?.tags ?? initialTags}
        owner={owner}
        onSaveMetadata={owner ? (change) => {
          const channel = channelRef.current;
          if (!channel || metadataRequest.current) return Promise.resolve(false);
          const requestId = crypto.randomUUID();
          return new Promise<boolean>((resolve) => {
            const timeout = window.setTimeout(() => complete(false), 5000);
            function complete(confirmed: boolean) {
              window.clearTimeout(timeout);
              if (metadataRequest.current?.id === requestId) metadataRequest.current = null;
              resolve(confirmed);
            }
            metadataRequest.current = { id: requestId, complete };
            try {
              channel.postMessage({ kind: 'metadata-update', owner, requestId, change });
            } catch { complete(false); }
          });
        } : undefined}
        onMove={(documentId, topicId) => {
          if (!owner || !channelRef.current) return;
          const requestId = crypto.randomUUID();
          pendingIds.current.add(requestId);
          setPending(pendingIds.current.size);
          channelRef.current.postMessage({
            kind: 'topic-update',
            owner,
            requestId,
            documentId,
            topicId,
          });
        }}
        onEdit={(documentId, operation) => {
          if (!owner || !channelRef.current) return;
          const requestId = crypto.randomUUID();
          pendingIds.current.add(requestId);
          setPending(pendingIds.current.size);
          channelRef.current.postMessage({
            kind: 'transcript-update',
            owner,
            requestId,
            documentId,
            operation,
          });
        }}
        onReturn={
          owner
            ? () => {
                if (pendingIds.current.size) {
                  returnRequested.current = true;
                  setMessage('viewer.changes_are_still_being_sent_to_the_document_overview');
                } else closeAfterAck();
              }
            : undefined
        }
      />
      {pending > 0 && <p role="status">{formatUi(t('viewer.pending_changes'), { count: pending })}</p>}
    </>
  );
}
function Unavailable() {
  const { t } = useLocale();
  return (
    <main className={styles.unavailable}>
      <Icon name="file" className={styles.unavailableIcon} />
      <h1>{t('viewer.document_unavailable')}</h1>
      <p>
        {t('viewer.the_document_could_not_be_retrieved_from_the_overview_tab_open_it_again_there_local_pdfs_are_lost_on_reload')}
      </p>
      <a className={styles.actionButton} href={window.location.pathname}>
        {t('viewer.back_to_document_overview')}
      </a>
    </main>
  );
}
function StandaloneDocument({
  doc,
  page,
  term,
  topics,
  tags,
  owner,
  onEdit,
  onSaveMetadata,
  onMove,
  topicState,
  onReturn,
}: {
  readonly doc: DocumentSummary;
  readonly page: number;
  readonly term: string;
  readonly topics: readonly Topic[];
  readonly tags: readonly TagDefinition[];
  readonly owner: string;
  readonly onEdit: (id: string, operation: TranscriptOperation) => void;
  readonly onSaveMetadata?: (change: DocumentMetadataChange) => Promise<boolean>;
  readonly onMove: (id: string, topicId: string) => void;
  readonly topicState: { documentId: string; topicId: string; topics: readonly Topic[] } | null;
  readonly onReturn?: () => void;
}) {
  const { language } = useLocale();
  const [state, dispatch] = useReducer(
    (state: DocumentState, action: DocumentAction) => documentReducer(state, action, language),
    {
      documents: [doc],
      selected: [],
      anchor: null,
      undo: null,
      message: '',
    },
  );
  useEffect(() => {
    if (topicState?.documentId === doc.id)
      dispatch({
        type: 'move',
        ids: [doc.id],
        target: topicState.topicId,
        topics: topicState.topics,
      });
  }, [topicState, doc.id]);
  return (
    <DocumentViewer
      owner={owner}
      onSaveMetadata={onSaveMetadata ? async (change) => {
        if (!(await onSaveMetadata(change))) return false;
        dispatch({ type: 'metadata', change });
        return true;
      } : undefined}
      onReturnOverview={onReturn}
      onPdfPages={(id, blob, pages) => dispatch({ type: 'pdf-pages', id, blob, pages })}
      getSource={(id) => {
        const current = state.documents.find((item) => item.id === id);
        return current
          ? (current.source ?? (current.demoUrl ? { kind: 'pdf', blob: null } : { kind: 'demo' }))
          : undefined;
      }}
      session={{ id: doc.id, ids: [doc.id], hits: { [doc.id]: { page, term } } }}
      initialPage={page}
      documents={state.documents}
      onMoveTopic={(id, topicId) => {
        onMove(id, topicId);
        dispatch({ type: 'move', ids: [id], target: topicId, topics });
      }}
      onEditTranscript={(id, operation) => {
        onEdit(id, operation);
        dispatch({
          type: 'transcript',
          id,
          operation,
          visibleIds: (documents) => documents.map((document) => document.id),
        });
      }}
      topics={topics}
      tags={tags}
    />
  );
}
