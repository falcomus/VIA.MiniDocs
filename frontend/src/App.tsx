import { formatUi } from './features/localization/messages';
import { ImportReport } from './features/documents/ImportReport';
import {
  ImportStructureError,
  localTranscriptId,
  registerLocalTranscript,
  type ImportOutcome,
  type ImportResult,
  type ReportTranscriptImport,
} from './features/documents/importResult';
import { archiveNameKey } from './features/documents/archivePolicy';
import { prepareTranscriptSources } from './features/documents/prepareTranscriptSources';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppShell, Content, Sidebar, Toolbar } from './components/AppShell';
import { Icon } from './components/Icon';
import trashStyles from './features/documents/TrashPanel.module.css';
import { useLocale } from './features/localization/useLocale';
import { topicDisplayName } from './features/topics/topicDisplayName';
import { TopicTree } from './features/topics/TopicTree';
import { useTopicDrag } from './features/topics/useTopicDrag';
import { TopicDialog } from './features/topics/TopicDialog';
import type { TopicDialogState } from './features/topics/TopicDialog';
import {
  canMoveTopic,
  deleteEmptyTopic,
  topicDeleteBlockReason,
  topicPath,
  topicNameError,
} from './features/topics/topicUtils';
import type { Topic, TopicId } from './features/topics/topic.types';
import { initialDocuments, initialTopics, initialTags } from './features/documents/demoDataset';
import { DocumentOverview } from './features/documents/DocumentOverview';
import type { DocumentSummary, DocumentView } from './features/documents/document.types';
import {
  prepareArchiveExportSources,
  readDocumentPdf,
} from './features/documents/documentArchiveDownload';
import {
  archiveDownloadName,
  collectDemoTopicArchive,
  collectPersistentTopicArchive,
} from './features/documents/topicArchive';
import styles from './App.module.css';
import { useDocumentWorkspace } from './features/documents/useDocumentWorkspace';
import { useDocumentDrag } from './features/documents/useDocumentDrag';
import { useSearchState, emptySearch } from './features/search/useSearchState';
import type { SearchState } from './features/search/useSearchState';
import { useOpeningMode } from './features/viewer/openingMode';
import { DocumentViewer } from './features/viewer/DocumentViewer';
import { openViewerTab, startPage } from './features/viewer/viewerModel';
import { PendingTranscriptDialog } from './features/documents/PendingTranscriptDialog';
import { DemoTranscriptDialog } from './features/documents/DemoTranscriptDialog';
import type { TranscriptImport } from './features/documents/transcriptImport';
import { importPdfs } from './features/documents/pdfImport';
import {
  channelName,
  isRequest,
  isMetadataUpdate,
  isTranscriptUpdate,
  isTopicUpdate,
} from './features/viewer/pdfTransfer';
import type { MetadataUpdate, PdfRequest } from './features/viewer/pdfTransfer';
import { canChangeMetadata, sameMetadata } from './features/documents/documentMetadata';
import type { ViewerSession } from './features/viewer/viewerModel';
import { SelectionBar } from './features/documents/SelectionBar';
import { TagDialog } from './features/documents/TagDialog';
import { TrashPanel } from './features/documents/TrashPanel';
import { trashActionLimit } from './features/documents/trashPolicy';
import { documentBatchError, documentActionLimit } from './features/documents/documentBatchPolicy';
import { DemoTrashPanel } from './features/documents/DemoTrashPanel';
import type { TagDialogState } from './features/documents/TagDialog';
import type { PersistentWorkspace } from './features/documents/usePersistentWorkspace';
import type { ReactNode } from 'react';

export function App({
  persistent,
  accountActions,
}: {
  readonly persistent?: PersistentWorkspace;
  readonly accountActions?: ReactNode;
} = {}) {
  const { t, language } = useLocale();
  const isPersistent = persistent !== undefined;
  const [demoSession, setDemoSession] = useState(() => new AbortController());
  const workspaceScope = persistent?.searchSource.session ?? demoSession.signal;
  const workspaceScopeRef = useRef(workspaceScope);
  const [trashOpen, setTrashOpen] = useState(false);
  const [persistentTrashCount, setPersistentTrashCount] = useState<number | null>(null);
  const [trashBusy, setTrashBusy] = useState(false);
  const trashBusyRef = useRef(false);
  const [trashConfirmation, setTrashConfirmation] = useState(false);
  const [view, setView] = useState<DocumentView>('grid');
  const [demoTopics, setTopics] = useState<readonly Topic[]>(() =>
    isPersistent ? [] : initialTopics,
  );
  const topics = persistent?.topics ?? demoTopics;
  const [topicSelection, setSelectedTopicId] = useState<TopicId>(
    persistent
      ? (persistent.topics.find((topic) => topic.systemKey)?.id ?? '')
      : (initialDocuments[0]?.topicId ?? 'unassigned'),
  );
  const selectedTopicId =
    isPersistent && !topics.some((topic) => topic.id === topicSelection)
      ? (topics.find((topic) => topic.systemKey)?.id ?? '')
      : topicSelection;
  const opening = useOpeningMode();
  const [viewer, setViewer] = useState<ViewerSession | null>(() => {
    if (!persistent) return null;
    const query = new URLSearchParams(window.location.search);
    const id = query.get('document');
    return query.get('viewer') === 'tab' &&
      id &&
      persistent.documents.some((doc) => doc.id === id && doc.demoUrl)
      ? { id, ids: [id], hits: {} }
      : null;
  });
  const search = useSearchState(persistent?.tags.map((tag) => tag.id));
  const [pendingImport, setPendingImport] = useState<{
    readonly scope: AbortSignal | undefined;
    readonly files: readonly File[];
    readonly resolutionOnly?: boolean;
    readonly preferredTargets?: ReadonlyMap<string, string>;
  } | null>(null);
  const [demoReview, setDemoReview] = useState<{
    scope: AbortSignal;
    ids: ReadonlySet<string>;
    focus: HTMLElement | null;
  } | null>(null);
  const pendingImportFiles =
    pendingImport && pendingImport.scope === workspaceScope ? pendingImport.files : null;
  const setPendingImportFiles = (files: readonly File[] | null) => {
    setPendingImport(files ? { scope: workspaceScope, files } : null);
  };
  const [importRejection, setImportRejection] = useState('');
  const [importController, setImportController] = useState<AbortController | null>(null);
  const [importPreferredTargets, setImportPreferredTargets] = useState<ReadonlyMap<string, string>>(
    new Map(),
  );
  const [importResults, setImportResults] = useState<readonly ImportResult[]>([]);
  const importOrigins = useRef(new WeakMap<File, { source: string; name: string }>());
  const [archiveBusy, setArchiveBusy] = useState(false);
  const archiveBusyRef = useRef(false);
  const downloadUrls = useRef(new Map<string, number>());
  const archiveController = useRef<AbortController | null>(null);
  const previousWorkspaceScope = useRef(workspaceScope);
  const [pendingImportFocus, setPendingImportFocus] = useState<HTMLElement | null>(null);
  const [tagDialog, setTagDialog] = useState<TagDialogState | null>(null);
  const workspace = useDocumentWorkspace(
    persistent ? [] : initialDocuments,
    topics,
    initialTags,
    selectedTopicId,
    search,
    persistent,
    workspaceScope,
  );
  const tags = workspace.tags;
  // Consume the review request once, against the reducer's updated snapshot.
  // Adjust this component before committing, rather than opening a dialog in an effect.
  if (demoReview !== null) {
    setDemoReview(null);
    if (
      demoReview.scope === workspaceScope &&
      !workspaceScope.aborted &&
      workspace.pendingTranscripts?.some((entry) => {
        const id = localTranscriptId(entry);
        return id !== undefined && demoReview.ids.has(id);
      })
    ) {
      setPendingImportFocus(demoReview.focus);
      setImportRejection('');
      setPendingImport({ scope: workspaceScope, files: [], resolutionOnly: true });
    }
  }
  useEffect(() => () => archiveController.current?.abort(), []);
  useLayoutEffect(() => {
    const urls = downloadUrls.current;
    return () => {
      for (const [url, timer] of urls) {
        window.clearTimeout(timer);
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, [workspaceScope]);
  useLayoutEffect(() => {
    workspaceScopeRef.current = workspaceScope;
    if (previousWorkspaceScope.current === workspaceScope) return;
    previousWorkspaceScope.current = workspaceScope;
    archiveController.current?.abort();
    archiveController.current = null;
    archiveBusyRef.current = false;
    setArchiveBusy(false);
    setImportController(null);
    setImportResults([]);
    setImportPreferredTargets(new Map());
    importOrigins.current = new WeakMap();
    setPendingImport(null);
    setDemoReview(null);
    setPendingImportFocus(null);
    setPersistentTrashCount(null);
  }, [workspaceScope]);
  const [owner, setOwner] = useState(() => crypto.randomUUID());
  const pendingAcks = useRef<string[]>([]);
  const pendingMetadata = useRef<MetadataUpdate[]>([]);
  const saveMetadata = useRef(workspace.saveMetadata);
  const pendingRequests = useRef<PdfRequest[]>([]);
  const transferChannel = useRef<BroadcastChannel | null>(null);
  const [ackSequence, setAckSequence] = useState(0);
  const editTranscript = useRef(workspace.editTranscript);
  const moveDocument = useRef(workspace.move);
  const previousTopics = useRef(new Map<string, string>());
  const previousTopicList = useRef(topics);
  useEffect(() => {
    editTranscript.current = workspace.editTranscript;
    saveMetadata.current = workspace.saveMetadata;
    moveDocument.current = workspace.move;
  }, [workspace.editTranscript, workspace.move, workspace.saveMetadata]);
  const navigationRevision = useRef(0);
  function changeSearch(next: SearchState) {
    navigationRevision.current++;
    workspace.clear();
    search.setCriteria(next);
  }
  const { documents } = workspace;
  const demoTrash = workspace.trashed ?? [];
  const trashCount = persistent ? persistentTrashCount : demoTrash.length;
  const trashCountLabel =
    trashCount === null
      ? t('workspace.trash_count_not_yet_confirmed')
      : formatUi(t('workspace.trash_count'), {
          count: trashCount,
          documents: t(trashCount === 1 ? 'workspace.document' : 'workspace.documents'),
        });
  const transferData = useRef({ documents, topics, tags });
  // The channel must see the committed snapshot before the new UI can receive requests.
  useLayoutEffect(() => {
    transferData.current = { documents, topics, tags };
  }, [documents, topics, tags]);
  useEffect(() => {
    for (const document of documents) {
      const previous = previousTopics.current.get(document.id);
      if (
        previous !== undefined &&
        (previous !== document.topicId || previousTopicList.current !== topics)
      )
        transferChannel.current?.postMessage({
          kind: 'topic-state',
          owner,
          documentId: document.id,
          topicId: document.topicId,
          topics,
        });
    }
    previousTopics.current = new Map(documents.map((document) => [document.id, document.topicId]));
    previousTopicList.current = topics;
    for (const update of pendingMetadata.current.splice(0)) {
      const document = documents.find((doc) => doc.id === update.change.id);
      transferChannel.current?.postMessage({
        kind: 'metadata-result', owner, requestId: update.requestId,
        confirmed: !!document && sameMetadata(document, update.change.fields),
      });
    }
    for (const requestId of pendingAcks.current.splice(0))
      transferChannel.current?.postMessage({ kind: 'transcript-ack', owner, requestId });
    for (const request of pendingRequests.current.splice(0)) {
      const document = documents.find((item) => item.id === request.documentId);
      if (document && (request.owner || document.source))
        transferChannel.current?.postMessage({
          kind: 'response',
          requestId: request.requestId,
          documentId: document.id,
          document,
          topics,
          tags,
        });
    }
  }, [documents, topics, tags, ackSequence, owner]);
  useEffect(() => {
    if (isPersistent || typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(channelName);
    transferChannel.current = channel;
    channel.onmessage = (event: MessageEvent<unknown>) => {
      if (workspaceScope.aborted) return;
      if (isMetadataUpdate(event.data)) {
        const update = event.data;
        if (update.owner !== owner) return;
        const current = transferData.current.documents.find((doc) => doc.id === update.change.id);
        if (!current || !canChangeMetadata(current, update.change) ||
            pendingMetadata.current.some((item) => item.change.id === update.change.id)) {
          channel.postMessage({ kind: 'metadata-result', owner, requestId: update.requestId, confirmed: false });
          return;
        }
        pendingMetadata.current.push(update);
        void saveMetadata.current(update.change);
        setAckSequence((value) => value + 1);
        return;
      }
      if (isTopicUpdate(event.data)) {
        const update = event.data;
        if (
          update.owner !== owner ||
          !transferData.current.documents.some((doc) => doc.id === update.documentId) ||
          !transferData.current.topics.some((topic) => topic.id === update.topicId)
        )
          return;
        moveDocument.current([update.documentId], update.topicId);
        pendingAcks.current.push(update.requestId);
        setAckSequence((value) => value + 1);
        return;
      }
      if (isTranscriptUpdate(event.data)) {
        const update = event.data;
        if (
          update.owner !== owner ||
          !transferData.current.documents.some((doc) => doc.id === update.documentId)
        )
          return;
        editTranscript.current(update.documentId, update.operation);
        pendingAcks.current.push(update.requestId);
        setAckSequence((value) => value + 1);
        return;
      }
      if (!isRequest(event.data)) return;
      const request = event.data;
      if (request.owner && request.owner !== owner) return;
      if (pendingAcks.current.length || pendingMetadata.current.length) {
        pendingRequests.current.push(request);
        return;
      }
      const document = transferData.current.documents.find(
        (item) => item.id === request.documentId,
      );
      if (!document || (!request.owner && !document.source)) return;
      channel.postMessage({
        kind: 'response',
        requestId: request.requestId,
        documentId: document.id,
        document,
        topics: transferData.current.topics,
        tags: transferData.current.tags,
      });
    };
    return () => {
      transferChannel.current = null;
      channel.close();
    };
  }, [owner, isPersistent, workspaceScope]);
  const [dialog, setDialog] = useState<
    (TopicDialogState & { etag?: string; documentVersions?: ReadonlyMap<string, string> }) | null
  >(null);
  const [dialogError, setDialogError] = useState('');
  const importRef = useRef<(files: File[]) => void>(() => {});
  const cancelDropRef = useRef<(keepDocument: boolean) => void>(() => {});

  function showDownloadedBlob(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.hidden = true;
    window.document.body.append(link);
    link.click();
    link.remove();
    downloadUrls.current.set(
      url,
      window.setTimeout(() => {
        downloadUrls.current.delete(url);
        URL.revokeObjectURL(url);
      }, 0),
    );
  }

  async function importFiles(files: readonly File[], fromPicker = false) {
    if (pendingImportFiles && !fromPicker) {
      setImportRejection(
        t('operation.no_further_files_were_accepted_close_the_import_dialog_first'),
      );
      return;
    }
    if (archiveBusyRef.current || viewer || dialog || tagDialog) {
      workspace.setMessage(t('operation.close_the_open_dialog_or_wait_for_the_current_operation_to_finish'));
      return;
    }
    const focus = fromPicker
      ? pendingImportFocus
      : document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (fromPicker) setPendingImport(null);
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, workspaceScope]);
    const sameScope = () => !workspaceScope.aborted && workspaceScopeRef.current === workspaceScope;
    const current = () => {
      if (!sameScope()) return false;
      signal.throwIfAborted();
      return true;
    };
    archiveController.current = controller;
    archiveBusyRef.current = true;
    setArchiveBusy(true);
    setImportController(controller);
    workspace.setMessage('');
    setImportResults([]);
    const results: ImportResult[] = importResults.filter(
      (row) =>
        row.status === 'pending' &&
        row.transcriptId &&
        (workspace.transcriptImportStatuses?.get(row.transcriptId)?.status ?? 'pending') ===
          'pending',
    );
    let pendingSources: readonly { source: string; name: string }[] = files.map(({ name }) => ({
      source: name,
      name,
    }));
    try {
      const { expandDocumentArchives, archiveTargetId } =
        await import('./features/documents/documentArchive');
      const expanded = await expandDocumentArchives(files, signal, true);
      if (!current()) return;
      results.push(...(expanded.results ?? []));
      importOrigins.current = new WeakMap(expanded.origins);
      const origin = (file: File) =>
        expanded.origins?.get(file) ?? { source: file.name, name: file.name };
      pendingSources = [...expanded.pdfs, ...expanded.transcripts].map(origin);
      const record = (
        file: File,
        status: ImportOutcome['status'],
        reason?: string,
        requestId?: string,
      ) =>
        results.push({
          ...origin(file),
          status,
          reason,
          requestId,
          kind: /\.pdf$/i.test(file.name) ? 'pdf' : 'transcript',
        });
      const sources = await prepareTranscriptSources(expanded.transcripts, signal, true);
      if (!current()) return;
      const prepared = sources.flatMap((source) => {
        if ('entries' in source) return [source];
        record(source.file, 'failed', source.failure);
        return [];
      });
      const pdfs = expanded.pdfs;
      let outcomes: readonly ImportOutcome[] = [];
      let localDocuments: readonly DocumentSummary[] = [];
      const archiveTargets = new Map<TranscriptImport, string>();
      const preferredTargets = new Map<string, string>();
      let blocked = false;
      if (persistent) {
        if (pdfs.length) {
          const result = await persistent.importFiles(pdfs, controller.signal);
          if (!sameScope()) return;
          blocked = !result || result.blocked;
          outcomes = result?.outcomes ?? [];
        }
      } else if (pdfs.length) {
        const parsed = await importPdfs(pdfs);
        if (!current()) return;
        outcomes = parsed.outcomes;
        if (parsed.documents.length) {
          localDocuments = parsed.documents;
          setSelectedTopicId('unassigned');
          search.setCriteria({ ...emptySearch, mode: search.criteria.mode });
        }
      }
      const failedNames = new Set<string>();
      pdfs.forEach((file, index) => {
        const result = outcomes[index];
        const status = result?.status ?? 'not-started';
        if (status !== 'success' && status !== 'warning')
          failedNames.add(archiveNameKey(file.name));
        record(file, status, result?.reason, result?.requestId);
      });
      const localEntries: TranscriptImport[] = [];
      const localIds = new Set<string>();
      let needsReview = false;
      let blockedByTranscript = false;
      for (const { file, entries } of prepared) {
        if (controller.signal.aborted) {
          record(file, 'aborted', t('operation.import_cancelled'));
          continue;
        }
        if (blocked) {
          record(
            file,
            'not-started',
            blockedByTranscript
              ? t('operation.the_previous_transcript_import_must_be_resolved')
              : t('operation.a_pdf_upload_is_unresolved_or_could_not_be_started'),
          );
          continue;
        }
        const safe = entries.filter((entry) => !failedNames.has(archiveNameKey(entry.fileName)));
        for (const entry of entries) {
          if (!safe.includes(entry))
            results.push({
              ...origin(file),
              kind: 'transcript',
              name: origin(file).name + ' → ' + entry.fileName,
              status: 'pending',
              reason:
                t('operation.the_accompanying_pdf_was_not_imported_successfully_check_the_file_and_import_it_again_with_the_transcript'),
            });
        }
        if (!safe.length) continue;
        if (persistent) {
          const targets = new Map<TranscriptImport, string>();
          for (const entry of safe) {
            const target = archiveTargetId(expanded, file, entry, outcomes);
            if (target) targets.set(entry, target);
          }
          const result = await persistent.createPendingTranscripts(
            safe,
            controller.signal,
            targets,
          );
          if (!sameScope()) return;
          for (const outcome of result?.outcomes ??
            safe.map((entry): ImportOutcome => ({
              name: entry.fileName,
              status: 'not-started',
              reason: t('operation.the_transcript_import_could_not_be_confirmed'),
            }))) {
            results.push({
              ...outcome,
              source: origin(file).source,
              kind: 'transcript',
              name: origin(file).name + ' → ' + outcome.name,
            });
            if (outcome.status === 'pending' && outcome.transcriptId) {
              const entry = safe.find(({ fileName }) => fileName === outcome.name);
              const target = entry && archiveTargetId(expanded, file, entry, outcomes);
              if (target) preferredTargets.set(outcome.transcriptId, target);
            }
            if (outcome.status === 'pending') needsReview = true;
          }
          if (!result || result.unconfirmed) {
            blocked = true;
            blockedByTranscript = true;
          }
        } else {
          for (const entry of safe) {
            const transcriptId = registerLocalTranscript(entry);
            localEntries.push(entry);
            const target = archiveTargetId(expanded, file, entry, outcomes);
            if (target) archiveTargets.set(entry, target);
            localIds.add(transcriptId);
            results.push({
              ...origin(file),
              kind: 'transcript',
              name: origin(file).name + ' → ' + entry.fileName,
              status: 'pending',
              transcriptId,
            });
          }
        }
      }
      if (!sameScope()) return;
      if (persistent && !blocked && !signal.aborted) {
        // Current sources and archive-local pairs have priority over older waiting imports.
        const suppliedNames = new Set(
          prepared.flatMap(({ entries }) => entries.map((entry) => archiveNameKey(entry.fileName))),
        );
        const confirmedPdfIds = new Set(
          outcomes.flatMap(({ name, status, documentId }) =>
            documentId &&
            (status === 'success' || status === 'warning') &&
            !suppliedNames.has(archiveNameKey(name)) &&
            !failedNames.has(archiveNameKey(name))
              ? [documentId]
              : [],
          ),
        );
        if (confirmedPdfIds.size) {
          const assigned = await persistent.assignPendingForImportedPdfs(
            confirmedPdfIds,
            controller.signal,
          );
          if (!sameScope()) return;
          for (const result of assigned ?? []) {
            const previous = result.transcriptId
              ? results.findIndex((row) => row.transcriptId === result.transcriptId)
              : -1;
            if (previous < 0) results.push(result);
            else {
              // Retain the source/name of an earlier report, updating its outcome exactly once.
              results[previous] = {
                ...results[previous],
                status: result.status,
                reason: result.reason,
              };
            }
            if (result.status === 'pending') needsReview = true;
          }
          if (!assigned && !signal.aborted)
            results.push({
              name: t('operation.pending_transcripts'),
              source: t('operation.import_review'),
              status: 'unconfirmed',
              reason: t('operation.the_review_could_not_be_confirmed_check_pending_imports'),
            });
        }
      }
      setImportResults(
        results.length
          ? results
          : files.map(({ name }) => ({
              source: name,
              name,
              status: 'skipped',
              reason: t('operation.no_importable_content_found'),
            })),
      );
      setImportPreferredTargets(preferredTargets);
      if (
        !persistent &&
        !controller.signal.aborted &&
        (localDocuments.length || localEntries.length)
      ) {
        workspace.importDocuments(localDocuments, localEntries, archiveTargets);
        if (localEntries.length) setDemoReview({ scope: workspaceScope, ids: localIds, focus });
      }
      if (needsReview && !controller.signal.aborted) {
        setPendingImportFocus(focus);
        setImportRejection('');
        setPendingImport({
          scope: workspaceScope,
          files: [],
          resolutionOnly: true,
          preferredTargets,
        });
      }
    } catch (failure) {
      if (!sameScope()) return;
      const unfinished = (status: 'aborted' | 'not-started') =>
        pendingSources
          .filter(
            (entry) =>
              !results.some((row) => row.source === entry.source && row.name === entry.name),
          )
          .map((entry): ImportResult => ({ ...entry, status }));
      if (controller.signal.aborted) {
        setImportResults([...results, ...unfinished('aborted')]);
        return;
      }
      const reason =
        failure instanceof Error ? failure.message : t('operation.the_import_could_not_be_prepared');
      const source = failure instanceof ImportStructureError ? failure.source : t('operation.import_review');
      setImportResults([
        { source, name: source, status: 'failed', reason },
        ...results,
        ...(failure instanceof ImportStructureError ? failure.entries : []),
        ...unfinished('not-started').filter((entry) => entry.source !== source),
      ]);
    } finally {
      if (archiveController.current === controller) {
        setImportController(null);
        archiveController.current = null;
        archiveBusyRef.current = false;
        setArchiveBusy(false);
      }
    }
  }

  const reportTranscriptImport: ReportTranscriptImport = (file, outcomes) => {
    if (workspaceScope.aborted || workspaceScopeRef.current !== workspaceScope) return;
    const origin = importOrigins.current.get(file) ?? { source: file.name, name: file.name };
    setImportResults((previous) => [
      ...previous.filter(
        (row) =>
          !(row.source === origin.source && row.name === origin.name && row.awaitingConfirmation),
      ),
      ...outcomes.map((outcome): ImportResult => ({
        ...outcome,
        source: origin.source,
        name: outcome.name === file.name ? origin.name : origin.name + ' → ' + outcome.name,
      })),
    ]);
  };

  function resolveTranscriptImport(id: string, status: ImportOutcome['status'], reason: string) {
    if (workspaceScope.aborted || workspaceScopeRef.current !== workspaceScope) return;
    setImportResults((rows) =>
      rows.map((row) => (row.transcriptId === id ? { ...row, status, reason } : row)),
    );
    return importResults.some((row) => row.transcriptId === id);
  }

  function closeTranscriptImport() {
    setPendingImportFocus(null);
    setImportRejection('');
    setPendingImportFiles(null);
    setImportResults((rows) =>
      rows.map((row) =>
        row.awaitingConfirmation
          ? {
              ...row,
              status: 'aborted',
              reason: t('operation.the_dialog_was_closed_before_import'),
              awaitingConfirmation: false,
            }
          : row,
      ),
    );
  }

  async function downloadDocuments(topicId?: TopicId, documentId?: string) {
    if (archiveBusyRef.current) {
      workspace.setMessage(t('operation.an_import_or_download_is_already_being_processed'));
      return;
    }
    const selected = workspace.visible.filter((item) =>
      documentId ? item.id === documentId : workspace.selected.includes(item.id),
    );
    if (topicId === undefined && !selected.length) return;
    if (topicId === undefined && selected.length > documentActionLimit) {
      workspace.setMessage(t('operation.a_zip_export_may_contain_at_most_100_documents'));
      return;
    }
    const controller = new AbortController();
    archiveController.current = controller;
    archiveBusyRef.current = true;
    setArchiveBusy(true);
    const signal = persistent
      ? AbortSignal.any([controller.signal, persistent.searchSource.session])
      : controller.signal;
    try {
      signal.throwIfAborted();
      const topicArchive =
        topicId === undefined
          ? null
          : persistent
            ? await collectPersistentTopicArchive(persistent.searchSource.api, topicId, signal)
            : collectDemoTopicArchive(topics, workspace.documents, topicId);
      const exportDocuments = topicArchive?.documents ?? selected;
      if (!exportDocuments.length) {
        workspace.setMessage(
          t('operation.this_topic_and_its_subtopics_contain_no_documents'),
        );
        return;
      }
      if (!topicArchive && exportDocuments.length === 1) {
        const document = exportDocuments[0];
        if (!document.fileName)
          throw new Error(t('operation.the_selected_document_has_no_filename'));
        const pdf = await readDocumentPdf(document, signal);
        signal.throwIfAborted();
        showDownloadedBlob(pdf, document.fileName);
        workspace.setMessage(t('operation.pdf_download_prepared'));
      } else {
        const { createDocumentArchive } = await import('./features/documents/documentArchive');
        const sources = prepareArchiveExportSources(
          exportDocuments,
          topicArchive?.topics ?? topics,
          tags,
          persistent ? { api: persistent.searchSource.api } : undefined,
          signal,
        );
        const { blob, renames } = await createDocumentArchive(sources, signal);
        signal.throwIfAborted();
        showDownloadedBlob(blob, archiveDownloadName(topicArchive?.topic.name ?? 'Auswahl'));
        workspace.setMessage(
          [
            t('operation.zip_export_prepared'),
            ...renames.map(({ original, exported }) => `${original} → ${exported}`),
          ].join(' '),
        );
      }
    } catch (failure) {
      if (!signal.aborted)
        workspace.setMessage(
          failure instanceof Error
            ? failure.message
            : t('operation.the_download_could_not_be_prepared'),
        );
    } finally {
      if (archiveController.current === controller) {
        archiveController.current = null;
        archiveBusyRef.current = false;
        setArchiveBusy(false);
      }
    }
  }

  useLayoutEffect(() => {
    importRef.current = (files) => {
      if (files.length) void importFiles(files);
    };
  });
  useEffect(() => {
    function classify(event: DragEvent) {
      const types = Array.from(event.dataTransfer?.types ?? []);
      const files = types.includes('Files');
      const documents = types.includes('application/x-minidoc-docs');
      const topics = types.includes('application/x-minidoc-topic');
      const target = event.target instanceof Element ? event.target : null;
      const special = target?.closest('[data-transcript-drop], [data-trash-drop-target]');
      // A MIME type is routing information, not authorization. Only the document
      // target may validate and consume a matching internal session and payload.
      const mixed = (documents && topics) || (files && (documents || topics));
      const forward =
        mixed && documents && !topics && !special &&
        !!target?.closest('[data-document-drop-target]');
      return { files, mixed, forward, target };
    }
    function over(event: DragEvent) {
      const { files, mixed, forward } = classify(event);
      if (mixed) {
        // Prevent file navigation without advertising a valid move. A valid
        // document target overrides 'none' only after its existing hover guards.
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
        if (!forward) event.stopPropagation();
        return;
      }
      if (files) event.preventDefault();
    }
    function drop(event: DragEvent) {
      const { files, mixed, forward, target } = classify(event);
      if (mixed) {
        event.preventDefault();
        cancelDropRef.current(forward);
        if (!forward) event.stopPropagation();
        return;
      }
      if (!files) return;
      if (target?.closest('[data-transcript-drop]')) return;
      event.preventDefault();
      event.stopPropagation();
      if (target?.closest('[data-trash-drop-target]')) return;
      importRef.current(Array.from(event.dataTransfer?.files ?? []));
    }
    window.addEventListener('dragover', over, true);
    window.addEventListener('drop', drop, true);
    return () => {
      window.removeEventListener('dragover', over, true);
      window.removeEventListener('drop', drop, true);
    };
  }, [isPersistent]);
  const drag = useTopicDrag(topics, moveTopic, rejectMove);
  const [dropNavigation, setDropNavigation] = useState<{ id: TopicId } | null>(null);
  const documentDrag = useDocumentDrag(
    workspace,
    topics,
    drag.cancel,
    (id) => {
      setSelectedTopicId(id);
      setDropNavigation({ id });
    },
    navigationRevision,
    isPersistent,
  );
  useLayoutEffect(() => {
    cancelDropRef.current = (keepDocument) => {
      drag.cancel();
      if (!keepDocument) documentDrag.cancel();
    };
  });
  function moveToTrash(items: { id: string; etag?: string }[]) {
    if (persistent?.busy || trashBusyRef.current || workspaceScope.aborted) return;
    if (items.length > trashActionLimit) {
      workspace.setMessage(documentBatchError(items.length, language));
      return;
    }
    if (!persistent) {
      const ids = items.map(({ id }) => id);
      if (!ids.some((id) => documents.some((doc) => doc.id === id))) return;
      for (const id of ids)
        transferChannel.current?.postMessage({
          kind: 'document-unavailable',
          owner,
          documentId: id,
        });
      if (viewer && ids.includes(viewer.id)) setViewer(null);
      // Stop an in-progress export from publishing a previously captured document.
      if (!importController) archiveController.current?.abort();
      workspace.changeDemoTrash('demo-trash', ids);
      return;
    }
    setPersistentTrashCount(null);
    void persistent.trashDocuments(items).then((result) => {
      if (!result) return;
      workspace.clear();
      workspace.setMessage(
        formatUi(t('operation.count_documents_in_the_trash_suffix'), { count: result.changed, suffix: result.failed.length ? ' ' + formatUi(t('operation.not_confirmed_count'), { count: result.failed.length }) : '' }),
      );
    });
  }
  function resetDemo() {
    if (
      persistent ||
      !window.confirm(t('operation.reload_demo_data_local_changes_and_imports_will_be_lost'))
    )
      return;
    transferChannel.current?.postMessage({ kind: 'document-unavailable', owner });
    demoSession.abort();
    archiveController.current?.abort();
    pendingAcks.current = [];
    pendingRequests.current = [];
    pendingMetadata.current = [];
    previousTopics.current.clear();
    setOwner(crypto.randomUUID());
    setDemoSession(new AbortController());
    navigationRevision.current++;
    drag.cancel();
    documentDrag.cancel();
    setDropNavigation(null);
    setTopics(initialTopics);
    setSelectedTopicId(initialDocuments[0]?.topicId ?? 'unassigned');
    search.setCriteria(emptySearch);
    search.setFilterOpen(false);
    setViewer(null);
    setTrashOpen(false);
    setTrashConfirmation(false);
    setDialog(null);
    setDialogError('');
    setTagDialog(null);
    setImportRejection('');
  }
  function navigate(id: TopicId) {
    navigationRevision.current++;
    workspace.clear();
    search.setCriteria({ ...emptySearch, mode: search.criteria.mode });
    workspace.setMessage('');
    setSelectedTopicId(id);
  }
  const returnFocus = useRef<HTMLElement | null>(null);
  const fallbackFocus = useRef<TopicId>('unassigned');
  const restoreFocus = useRef(false);
  const documentTopicIds = documents.map((document) => document.topicId);
  const path = topicPath(topics, selectedTopicId);
  const dialogTopic =
    dialog && 'id' in dialog ? topics.find((topic) => topic.id === dialog.id) : undefined;
  const deleteReason =
    dialog?.kind === 'delete'
      ? topicDeleteBlockReason(topics, [...documents, ...demoTrash], dialog.id, language)
      : null;

  function openDocument(id: string, forceTab = false) {
    const doc = workspace.visible.find((item) => item.id === id);
    if (!doc) return;
    if (persistent && !doc.demoUrl) {
      workspace.setMessage(t('operation.pdf_files_are_not_yet_available_in_this_version'));
      return;
    }
    const hits = Object.fromEntries(
      workspace.visible.map((item) => [item.id, workspace.results.get(item.id)?.hit ?? null]),
    );
    const hit = hits[id];
    if (forceTab || opening.mode === 'tab') {
      if (!openViewerTab(id, startPage(doc, hit), hit?.term, owner))
        workspace.setMessage(t('viewer.the_document_tab_could_not_be_opened'));
      return;
    }
    const active = document.activeElement;
    returnFocus.current =
      active instanceof HTMLElement && active !== document.body
        ? active
        : (Array.from(document.querySelectorAll<HTMLElement>('[data-document-id]')).find(
            (item) => item.dataset.documentId === id,
          ) ?? null);
    fallbackFocus.current = selectedTopicId;
    setViewer({ id, ids: workspace.visible.map((item) => item.id), hits });
  }
  function openTags(next: TagDialogState) {
    const problem = next.kind === 'picker' ? documentBatchError(next.ids.length, language) : '';
    if (problem) {
      workspace.setMessage(problem);
      return;
    }
    navigationRevision.current++;
    returnFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    fallbackFocus.current = selectedTopicId;
    setTagDialog(next);
  }
  function closeTags() {
    restoreFocus.current = true;
    setTagDialog(null);
  }
  function openDialog(next: TopicDialogState) {
    const problem = next.kind === 'documents' ? documentBatchError(next.ids.length, language) : '';
    if (problem) {
      workspace.setMessage(problem);
      return;
    }
    navigationRevision.current++;
    setDialogError('');
    returnFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    fallbackFocus.current = selectedTopicId;
    setDialog({
      ...next,
      etag: 'id' in next ? topics.find((topic) => topic.id === next.id)?.etag : undefined,
      documentVersions:
        next.kind === 'documents'
          ? new Map(
              documents
                .filter((doc) => next.ids.includes(doc.id))
                .map((doc) => [doc.id, doc.etag ?? '']),
            )
          : undefined,
    });
  }
  function closeDialog() {
    restoreFocus.current = true;
    setDialog(null);
  }

  // Restore only after React has committed deletion/movement and removed the inert background.
  useLayoutEffect(() => {
    if (dialog || tagDialog || viewer || pendingImportFiles || !restoreFocus.current) return;
    restoreFocus.current = false;
    const previous = returnFocus.current;
    if (
      previous !== document.body &&
      previous?.isConnected &&
      !previous.matches(':disabled') &&
      !previous.closest('[inert]')
    ) {
      previous.focus();
      if (document.activeElement === previous) return;
    }
    const target = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-topic-id]')).find(
      (item) => item.dataset.topicId === fallbackFocus.current,
    );
    (
      target ??
      document.querySelector<HTMLButtonElement>('[data-new-root-topic]')
    )?.focus();
  }, [dialog, tagDialog, viewer, pendingImportFiles, documents, workspace.selected.length]);

  function rejectMove() {
    const problem = t('operation.a_topic_cannot_be_moved_there');
    setDialogError(problem);
    workspace.setMessage(problem);
  }
  function moveTopic(id: TopicId, parentId: TopicId | null, expectedEtag?: string): boolean {
    if (!canMoveTopic(topics, id, parentId)) {
      rejectMove();
      return false;
    }
    if (persistent) {
      if (persistent.busy) return false;
      void persistent.saveTopic(id, { parentId }, expectedEtag);
      return true;
    }
    const source = topics.find((topic) => topic.id === id)!;
    const problem = topicNameError(topics, source.name, parentId, id, language);
    if (problem) {
      setDialogError(problem);
      workspace.setMessage(problem);
      return false;
    }
    setTopics((previous) =>
      previous.map((topic) => (topic.id === id ? { ...topic, parentId } : topic)),
    );
    workspace.setMessage(t('operation.topic_moved'));
    return true;
  }
  function submit(value: string) {
    if (!dialog) return;
    const problem = dialog.kind === 'documents' ? documentBatchError(dialog.ids.length, language) : '';
    if (problem) {
      setDialogError(problem);
      return;
    }
    if (persistent) {
      if (persistent.busy) return;
      const action = dialog;
      const inbox = topics.find((topic) => topic.systemKey)?.id ?? '';
      void (async () => {
        if (action.kind === 'documents') {
          if (!(await persistent.move(action.ids, value, action.documentVersions))) return;
        } else if (action.kind === 'delete') {
          if (!(await persistent.deleteTopic(action.id, action.etag))) return;
          if (selectedTopicId === action.id) navigate(dialogTopic?.parentId ?? inbox);
        } else if (action.kind === 'new') {
          const topic = await persistent.saveTopic(null, {
            name: value,
            parentId: action.parentId,
          });
          if (!topic) return;
          navigate(topic.id);
        } else if (
          !(await persistent.saveTopic(
            action.id,
            action.kind === 'rename' ? { name: value } : { parentId: value || null },
            action.etag,
          ))
        )
          return;
        closeDialog();
      })();
      return;
    }
    if (dialog.kind === 'documents') {
      if (!topics.some((topic) => topic.id === value)) {
        setDialogError(t('operation.the_selected_destination_is_not_allowed'));
        return;
      }
      workspace.move(dialog.ids, value);
    } else if (dialog.kind === 'new') {
      const parent = dialog.parentId && topics.find((topic) => topic.id === dialog.parentId);
      if (!value.trim() || (dialog.parentId !== null && (!parent || parent.systemKey))) return;
      const problem = topicNameError(topics, value, dialog.parentId, undefined, language);
      if (problem) {
        setDialogError(problem);
        return;
      }
      const id = `topic-${crypto.randomUUID()}`;
      setTopics((previous) => [...previous, { id, parentId: dialog.parentId, name: value.trim() }]);
      navigate(id);
    } else if (dialog.kind === 'rename') {
      if (!dialogTopic || dialogTopic.systemKey || !value.trim()) return;
      const problem = topicNameError(topics, value, dialogTopic.parentId, dialog.id, language);
      if (problem) {
        setDialogError(problem);
        return;
      }
      setTopics((previous) =>
        previous.map((topic) =>
          topic.id === dialog.id ? { ...topic, name: value.trim() } : topic,
        ),
      );
    } else if (dialog.kind === 'move') {
      if (!moveTopic(dialog.id, value || null)) return;
      fallbackFocus.current = value || 'unassigned';
    } else {
      const reason = topicDeleteBlockReason(topics, [...documents, ...demoTrash], dialog.id, language);
      if (reason || !dialogTopic) {
        setDialogError(reason ?? t('operation.this_topic_no_longer_exists'));
        return;
      }
      fallbackFocus.current = dialogTopic.parentId ?? 'unassigned';
      setTopics((previous) => deleteEmptyTopic(previous, documents, dialog.id));
      if (selectedTopicId === dialog.id) navigate(dialogTopic.parentId ?? 'unassigned');
    }
    closeDialog();
  }
  const topicModal = dialog && (
    <TopicDialog
      dialog={dialog}
      topics={topics}
      deleteReason={deleteReason}
      error={persistent?.error || dialogError}
      busy={persistent?.busy}
      onCancel={closeDialog}
      onSubmit={submit}
    />
  );
  const tagModal = tagDialog && (
    <TagDialog
      key={tagDialog.kind}
      dialog={tagDialog}
      tags={tags}
      documents={documents}
      visibleIds={workspace.visible.map((doc) => doc.id)}
      onAssign={(ids, id, on) => workspace.setTag(ids, id, on)}
      onSave={(tag, mode, selected) => {
        const problem = selected ? documentBatchError(selected.length, language) : '';
        if (problem) {
          workspace.setMessage(problem);
          return Promise.resolve(false);
        }
        if (persistent) {
          return persistent.saveTag(tag, mode, selected);
        }
        workspace.saveLocalTag(tag);
        if (selected)
          workspace.setTag(
            selected.map(({ id }) => id),
            tag.id,
            true,
          );
        else workspace.setMessage(t('viewer.tag_saved'));
      }}
      onDelete={(id, expectedEtag) => {
        if (persistent) {
          return persistent.deleteTag(id, expectedEtag).then((deleted) => {
            if (deleted)
              search.setCriteria((previous) => ({
                ...previous,
                tagIds: previous.tagIds.filter((item) => item !== id),
              }));
            return deleted;
          });
        }
        workspace.deleteLocalTag(id);
        workspace.removeTag(id);
        search.setCriteria((previous) => ({
          ...previous,
          tagIds: previous.tagIds.filter((item) => item !== id),
        }));
      }}
      onManage={() => setTagDialog({ kind: 'manage' })}
      onClose={closeTags}
      mutationError={persistent?.error}
      onReload={persistent?.reload}
    />
  );
  const movedCount = workspace.undo?.size ?? 0;
  const moveNotice =
    movedCount === 1 ? t('operation.1_document_moved') : formatUi(t('operation.count_documents_moved'), { count: movedCount });
  const importReport =
    importResults.length > 0 ? (
      <ImportReport
        onClose={() => setImportResults([])}
        onReview={
          pendingImportFiles
            ? undefined
            : () => {
                if (archiveBusyRef.current) return;
                setPendingImportFocus(
                  document.activeElement instanceof HTMLElement ? document.activeElement : null,
                );
                setPendingImport({
                  scope: workspaceScope,
                  files: [],
                  resolutionOnly: true,
                  preferredTargets: importPreferredTargets,
                });
              }
        }
        results={importResults.map((row) =>
          row.transcriptId
            ? { ...row, ...workspace.transcriptImportStatuses?.get(row.transcriptId) }
            : row,
        )}
      />
    ) : null;
  return (
    <AppShell
      nestedModalOpen={trashConfirmation}
      onImport={(files) => importRef.current(Array.from(files))}
      onTranscriptImport={() => {
        if (archiveBusyRef.current) {
          workspace.setMessage(t('operation.wait_until_the_pdfs_have_been_processed'));
          return;
        }
        setImportRejection('');
        setPendingImportFocus(
          document.activeElement instanceof HTMLElement ? document.activeElement : null,
        );
        setPendingImportFiles([]);
      }}
      onDemoReset={persistent ? undefined : resetDemo}
      showPrototype={!persistent}
      accountActions={accountActions}
      tags={tags}
      onManageTags={() => openTags({ kind: 'manage' })}
      modal={
        topicModal ||
        tagModal ||
        (persistent && pendingImportFiles && (
          <PendingTranscriptDialog
            workspace={persistent}
            preferredTargets={pendingImport?.preferredTargets ?? importPreferredTargets}
            onImportResolved={resolveTranscriptImport}
            rejection={importRejection}
            initialFiles={pendingImportFiles}
            resolutionOnly={pendingImport?.resolutionOnly ?? false}
            report={importReport}
            onImportResult={reportTranscriptImport}
            onProcessFiles={(files) => {
              returnFocus.current = pendingImportFocus;
              fallbackFocus.current = selectedTopicId;
              restoreFocus.current = true;
              void importFiles(files, true);
            }}
            onClose={() => {
              returnFocus.current = pendingImportFocus;
              fallbackFocus.current = selectedTopicId;
              restoreFocus.current = true;
              closeTranscriptImport();
            }}
          />
        )) ||
        (!persistent && pendingImportFiles && (
          <DemoTranscriptDialog
            documents={documents}
            initialFiles={pendingImportFiles}
            resolutionOnly={pendingImport?.resolutionOnly ?? false}
            pending={workspace.pendingTranscripts ?? []}
            addPending={workspace.addPendingTranscripts}
            removePending={workspace.removePendingTranscript}
            pendingNotice={workspace.pendingNotice ?? ''}
            assignPending={workspace.assignPendingTranscript}
            scopeKey={workspaceScope}
            rejection={importRejection}
            report={importReport}
            onImportResult={reportTranscriptImport}
            onProcessFiles={(files) => {
              returnFocus.current = pendingImportFocus;
              fallbackFocus.current = selectedTopicId;
              restoreFocus.current = true;
              void importFiles(files, true);
            }}
            onClose={() => {
              returnFocus.current = pendingImportFocus;
              fallbackFocus.current = selectedTopicId;
              restoreFocus.current = true;
              closeTranscriptImport();
            }}
          />
        )) ||
        (viewer && (
          <DocumentViewer
            downloadScope={workspaceScope}
            owner={owner}
            initialPage={
              persistent && new URLSearchParams(window.location.search).get('viewer') === 'tab'
                ? Math.max(
                    1,
                    Number.parseInt(
                      new URLSearchParams(window.location.search).get('page') ?? '1',
                      10,
                    ) || 1,
                  )
                : undefined
            }
            onPdfPages={
              persistent
                ? (id, _blob, pages) => persistent.updatePages(id, pages)
                : workspace.setPdfPages
            }
            getSource={(id) => {
              const doc = documents.find((item) => item.id === id);
              return doc
                ? (doc.source ??
                    (doc.demoUrl || persistent ? { kind: 'pdf', blob: null } : { kind: 'demo' }))
                : undefined;
            }}
            transcriptSource={persistent?.searchSource}
            onTranscriptChanged={persistent?.transcriptChanged}
            onEditTranscript={workspace.editTranscript}
            onSaveMetadata={workspace.saveMetadata}
            metadataSaveError={persistent?.error}
            metadataUnavailable={persistent?.busy}
            onMoveTopic={(id, topicId) => workspace.move([id], topicId)}
            session={viewer}
            documents={documents}
            topics={topics}
            tags={tags}
            onClose={() => {
              restoreFocus.current = true;
              setViewer(null);
            }}
          />
        ))
      }
      openingMode={opening.mode}
      onOpeningModeChange={opening.setMode}
      search={search}
      onSearchChange={changeSearch}
      sidebar={
        <Sidebar
          documentCount={documents.length}
          pageCount={documents.reduce((sum, document) => sum + (document.pages ?? 0), 0)}
          unknownPageCount={documents.filter((document) => document.pages === null).length}
          onAdd={() => openDialog({ kind: 'new', parentId: null })}
          drag={drag}
          persistent={!!persistent}
        >
          <div inert={trashBusy}>
            <TopicTree
              topics={topics}
              selectedTopicId={trashOpen ? '' : selectedTopicId}
              onSelect={(id) => {
                if (trashBusyRef.current) return;
                setTrashOpen(false);
                if (!trashOpen || id !== selectedTopicId) navigate(id);
                else navigationRevision.current++;
              }}
              documentTopicIds={documentTopicIds}
              onNew={(id) => openDialog({ kind: 'new', parentId: id })}
              onRename={(id) => openDialog({ kind: 'rename', id })}
              onDelete={(id) => openDialog({ kind: 'delete', id })}
              onMoveDialog={(id) => openDialog({ kind: 'move', id })}
              onDownload={(id) => void downloadDocuments(id)}
              downloadBusy={archiveBusy || persistent?.busy}
              documentDrag={documentDrag}
              dropNavigation={dropNavigation}
              drag={drag}
            />
            <button
              type="button"
              data-trash-drop-target
              className={trashStyles.navigation}
              aria-label={t('workspace.trash')}
              aria-describedby="trash-navigation-count"
              aria-current={trashOpen ? 'page' : undefined}
              data-filled={trashCount !== null && trashCount > 0}
              data-drop-active={documentDrag.trashTarget}
              title={
                persistent && trashCount !== null && !trashOpen
                  ? formatUi(t('workspace.last_confirmed'), { label: trashCountLabel })
                  : trashCountLabel
              }
              onDragOver={(event) => {
                if (
                  documentDrag.overTrash(
                    event.dataTransfer,
                    !persistent?.busy && !trashBusyRef.current && !trashOpen,
                  )
                ) {
                  event.preventDefault();
                  event.stopPropagation();
                  event.dataTransfer.dropEffect = 'move';
                }
              }}
              onDragLeave={documentDrag.leaveTrash}
              onDrop={(event) => {
                event.preventDefault();
                event.stopPropagation();
                documentDrag.dropTrash(
                  event.dataTransfer,
                  !persistent?.busy && !trashBusyRef.current && !trashOpen,
                  moveToTrash,
                );
              }}
              onClick={() => {
                navigationRevision.current++;
                setTrashOpen(true);
              }}
            >
              <Icon name="trash" />
              <span>{t('workspace.trash')}</span>
              <span className={trashStyles.navigationCount} aria-hidden="true">
                {trashCount ?? '?'}
              </span>
              <span id="trash-navigation-count" className={trashStyles.visuallyHidden}>
                {persistent && trashCount !== null && !trashOpen
                  ? formatUi(t('workspace.last_confirmed'), { label: trashCountLabel })
                  : trashCountLabel}
              </span>
            </button>
          </div>
        </Sidebar>
      }
    >
      {!pendingImportFiles && importReport}
      {trashOpen && persistent ? (
        <TrashPanel
          api={persistent.searchSource.api}
          scope={persistent.trashScope}
          onClose={() => {
            if (!trashBusyRef.current) setTrashOpen(false);
          }}
          onChanged={persistent.reload}
          onCountChange={setPersistentTrashCount}
          onSessionChanged={persistent.searchSource.onSessionChanged}
          onConfirmChange={setTrashConfirmation}
          onBusyChange={(value) => {
            trashBusyRef.current = value;
            setTrashBusy(value);
          }}
        />
      ) : trashOpen ? (
        <DemoTrashPanel
          documents={demoTrash}
          onClose={() => setTrashOpen(false)}
          onConfirmChange={setTrashConfirmation}
          onRestore={(ids) => workspace.changeDemoTrash('demo-restore', ids)}
          onPurge={(ids) => workspace.changeDemoTrash('demo-purge', ids)}
        />
      ) : (
        <>
          <Toolbar
            searchActive={search.active}
            queryActive={!!search.criteria.query.trim()}
            sort={workspace.sort}
            onSortChange={workspace.setSort}
            zoom={workspace.zoom}
            onZoomChange={workspace.setZoom}
            view={view}
            onViewChange={setView}
            title={
              path.at(-1)
                ? topicDisplayName(path.at(-1)!, documentTopicIds, language)
                : t('workspace.unknown_topic')
            }
            ancestors={path
              .slice(0, -1)
              .map((topic) => ({
                ...topic,
                name: topicDisplayName(topic, documentTopicIds, language),
              }))}
            onNavigate={navigate}
            onSelectAll={
              !workspace.selected.length && workspace.visible.length > 0
                ? () => workspace.all(true)
                : undefined
            }
          />
          {search.active && (
            <div className={styles.searchResults}>
              {workspace.remoteSearch ? (
                <>
                  <strong role="status">
                    {workspace.remoteSearch.loading
                      ? t('workspace.searching')
                      : workspace.remoteSearch.error
                        ? t('workspace.search_failed')
                        : formatUi(t('workspace.result_page'), {
                            count: workspace.visible.length,
                            page: workspace.remoteSearch.pageNumber,
                          })}
                  </strong>
                  <button
                    type="button"
                    aria-label={t('workspace.previous_results_page')}
                    disabled={!workspace.remoteSearch.hasPrevious || workspace.remoteSearch.loading}
                    onClick={() => {
                      navigationRevision.current++;
                      workspace.clear();
                      workspace.remoteSearch?.previous();
                    }}
                  >
                    {t('workspace.back')}
                  </button>
                  <button
                    type="button"
                    aria-label={t('workspace.next_results_page')}
                    disabled={!workspace.remoteSearch.hasNext || workspace.remoteSearch.loading}
                    onClick={() => {
                      navigationRevision.current++;
                      workspace.clear();
                      workspace.remoteSearch?.next();
                    }}
                  >
                    {t('workspace.next')}
                  </button>
                </>
              ) : (
                <strong>
                  {workspace.visible.length} {t('workspace.results')}
                </strong>
              )}
              <button onClick={() => changeSearch({ ...emptySearch, mode: search.criteria.mode })}>
                {t('workspace.end_search')}
              </button>
            </div>
          )}
          <SelectionBar
            count={workspace.selected.length}
            onDownload={() => void downloadDocuments()}
            downloadBusy={archiveBusy}
            download={(() => {
              const doc = documents.find((item) => item.id === workspace.selected[0]);
              return workspace.selected.length === 1 && doc?.demoUrl && doc.fileName
                ? { url: doc.demoUrl, fileName: doc.fileName }
                : undefined;
            })()}
            hasDocuments={workspace.visible.length > 0}
            onClear={() => {
              returnFocus.current = null;
              fallbackFocus.current = selectedTopicId;
              restoreFocus.current = true;
              workspace.clear();
            }}
            onOpen={() => {
              if (workspace.selected.length === 1) openDocument(workspace.selected[0]);
            }}
            onTags={() => openTags({ kind: 'picker', ids: workspace.selected })}
            onMove={() => openDialog({ kind: 'documents', ids: workspace.selected })}
            onTrash={
              !persistent?.busy
                ? () =>
                    moveToTrash(
                      workspace.visible
                        .filter((doc) => workspace.selected.includes(doc.id))
                        .map(({ id, etag }) => ({ id, etag })),
                    )
                : undefined
            }
          />
          <div className={styles.statusBar}>
            {importController && (
              <button
                type="button"
                onClick={() => {
                  importController.abort();
                  setImportController(null);
                }}
              >
                {t('workspace.cancel_import')}
              </button>
            )}
            <span role="status" aria-label={t('workspace.status_message')} className={styles.notice}>
              {workspace.message}
            </span>

            {workspace.remoteSearch?.error && (
              <p role="alert">
                {workspace.remoteSearch.error}{' '}
                <button
                  onClick={() => {
                    navigationRevision.current++;
                    workspace.clear();
                    workspace.remoteSearch?.retry();
                  }}
                >
                  {t('workspace.retry_search')}
                </button>
              </p>
            )}
            {persistent?.error && (
              <p role="alert">
                {persistent.error}{' '}
                <button onClick={() => void persistent.reload()}>{t('workspace.reload')}</button>
              </p>
            )}
            {movedCount > 0 && (
              <div className={styles.undoStatus}>
                <span role="status">
                  {workspace.message === moveNotice + '.' ? '' : moveNotice}
                </span>
                <button
                  className={styles.undoButton}
                  type="button"
                  onClick={() => {
                    returnFocus.current = null;
                    fallbackFocus.current = selectedTopicId;
                    restoreFocus.current = true;
                    workspace.undoMove();
                  }}
                >
                  {t('workspace.undo')}
                </button>
              </div>
            )}
          </div>
          <Content>
            <section
              aria-label={t('workspace.document_overview')}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
                  event.preventDefault();
                  workspace.all(true);
                } else if (event.key === 'Escape') workspace.clear();
              }}
            >
              <DocumentOverview
                topics={topics}
                onOpen={openDocument}
                onDownload={(id) => void downloadDocuments(undefined, id)}
                tags={tags}
                onTags={(id) =>
                  openTags({
                    kind: 'picker',
                    ids: workspace.selected.includes(id) ? workspace.selected : [id],
                  })
                }
                workspace={workspace}
                documentDrag={documentDrag}
                selectedTopicId={selectedTopicId}
                view={view}
                onNavigate={navigate}
              />
            </section>
          </Content>
        </>
      )}
    </AppShell>
  );
}
