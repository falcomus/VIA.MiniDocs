import type { Language } from '../localization/language';
import { translate, formatUi } from '../localization/messages';
import { localTranscriptId, type ImportStatus } from './importResult';
import { applyTranscriptOperation } from './transcriptOperations';
import type { TranscriptOperation } from './transcriptOperations';
import { setDocumentTags } from './tagOperations';
import { canChangeMetadata, type DocumentMetadataChange } from './documentMetadata';
import { trashActionLimit } from './trashPolicy';
import { documentBatchError } from './documentBatchPolicy';
import type { DocumentSummary } from './document.types';
import type { Topic } from '../topics/topic.types';
import type { TranscriptImport } from './transcriptImport';
import { defaultTagColor, type TagDefinition } from './tags';
export type DocumentSort = 'date-desc' | 'date-asc' | 'title';
/** Calendar validation is shared by display and sorting, including leap-day normalization. */
export function calendarValue(value: string | null): number | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : null;
}
/** Stable ties retain input order; undated items sort first ascending, last descending, as in KU. */
export function sortDocuments(documents: readonly DocumentSummary[], sort: DocumentSort) {
  return [...documents].sort((a, b) => {
    if (sort === 'title') return a.title.localeCompare(b.title, 'de');
    const first = calendarValue(a.date),
      second = calendarValue(b.date);
    if (first === second) return 0;
    const order = first === null ? -1 : second === null ? 1 : first < second ? -1 : 1;
    return sort === 'date-desc' ? -order : order;
  });
}
/** Documents may target any existing topic, including the inbox, but never the topic-tree root. */
export function canMoveDocuments(
  documents: readonly DocumentSummary[],
  topics: readonly Topic[],
  ids: readonly string[],
  target: string,
) {
  return (
    !documentBatchError(ids.length) &&
    new Set(ids).size === ids.length &&
    ids.every((id) => documents.some((doc) => doc.id === id)) &&
    topics.some((topic) => topic.id === target)
  );
}
export interface DocumentState {
  readonly documents: readonly DocumentSummary[];
  readonly trashed?: readonly DocumentSummary[];
  readonly selected: readonly string[];
  readonly anchor: string | null;
  readonly undo: ReadonlyMap<string, string> | null;
  readonly message: string;
  readonly pendingTranscripts?: readonly TranscriptImport[];
  readonly pendingNotice?: string;
  readonly demoTags?: readonly TagDefinition[];
  readonly transcriptImportStatuses?: ReadonlyMap<
    string,
    { status: ImportStatus; reason?: string }
  >;
}
export type DocumentAction =
  | { type: 'demo-trash' | 'demo-restore' | 'demo-purge'; ids: readonly string[] }
  | { type: 'demo-tag-save'; tag: TagDefinition }
  | { type: 'demo-tag-delete'; id: string }
  | {
      type: 'pending-add';
      entries: readonly TranscriptImport[];
      tags: readonly TagDefinition[];
    }
  | { type: 'pending-remove'; entry: TranscriptImport }
  | {
      type: 'pending-assign';
      entry: TranscriptImport;
      documentId: string;
      expected: DocumentSummary;
      replace: boolean;
      tags: readonly TagDefinition[];
    }
  | {
      type: 'import';
      documents: readonly DocumentSummary[];
      tags: readonly TagDefinition[];
    }
  | {
      type: 'import-batch';
      documents: readonly DocumentSummary[];
      entries: readonly TranscriptImport[];
      archiveTargets: ReadonlyMap<TranscriptImport, string>;
      tags: readonly TagDefinition[];
    }
  | {
      type: 'workspace-reset';
      documents: readonly DocumentSummary[];
      tags?: readonly TagDefinition[];
    }
  | { type: 'pdf-pages'; id: string; blob: Blob; pages: number }
  | { type: 'metadata'; change: DocumentMetadataChange }
  | {
      type: 'transcript';
      id: string;
      operation: TranscriptOperation;
      visibleIds: (documents: readonly DocumentSummary[]) => readonly string[];
    }
  | { type: 'select'; id: string; visible: readonly string[]; toggle: boolean; range: boolean }
  | { type: 'all'; ids: readonly string[] }
  | { type: 'clear' }
  | { type: 'message'; value: string }
  | {
      type: 'update';
      update: (documents: readonly DocumentSummary[]) => readonly DocumentSummary[];
    }
  | { type: 'move'; ids: readonly string[]; target: string; topics: readonly Topic[] }
  | { type: 'undo'; topics: readonly Topic[] }
  | {
      type: 'tags';
      ids: readonly string[];
      tagId: string;
      on: boolean;
      visibleAfter: readonly string[];
    };

function normalizedText(value: string): string {
  return value.normalize('NFC').toLowerCase();
}

export function hasLocalTranscript(document: DocumentSummary): boolean {
  const transcript = document.transcript;
  return (
    !!transcript?.pages.length &&
    (transcript.edited || transcript.pages.some(({ text }) => text.length > 0))
  );
}

function importTags(tags: readonly TagDefinition[], entry: TranscriptImport) {
  const next = new Map(tags.map((tag) => [normalizedText(tag.name), tag]));
  for (const raw of (entry.meta.tags ?? '').split(/[,;]/).slice(0, 100)) {
    const name = raw.trim();
    const key = normalizedText(name);
    if (!name || [...name].length > 100 || next.has(key)) continue;
    next.set(key, {
      id: 'import-tag:' + name,
      name,
      description: 'Beim Transkript-Import angelegt',
      color: defaultTagColor(next.size),
    });
  }
  return [...tags, ...[...next.values()].filter((tag) => !tags.includes(tag))];
}

function transcriptFitsDocument(entry: TranscriptImport, document: DocumentSummary): boolean {
  return (
    entry.pages.length > 0 &&
    entry.pages.every(
      ({ page }) =>
        Number.isSafeInteger(page) &&
        page > 0 &&
        (document.pages === null ? page === 1 : page <= document.pages),
    )
  );
}

/** Applies known D7 metadata without discarding local values the import cannot resolve. */
export function applyTranscriptImport(
  document: DocumentSummary,
  entry: TranscriptImport,
  tags: readonly TagDefinition[],
): DocumentSummary {
  const importedTagIds = tags
    .filter((tag) =>
      (entry.meta.tags ?? '')
        .split(/[,;]/)
        .some((name) => normalizedText(name.trim()) === normalizedText(tag.name)),
    )
    .map((tag) => tag.id);
  const importedDate =
    entry.meta.date && calendarValue(entry.meta.date) !== null ? entry.meta.date : null;
  const defaultTitle = document.fileName?.replace(/\.pdf$/i, '') ?? '';
  return {
    ...document,
    title:
      entry.meta.title?.trim() && normalizedText(document.title) === normalizedText(defaultTitle)
        ? entry.meta.title.trim()
        : document.title,
    date: document.date ?? importedDate,
    tagIds: [...new Set([...(document.tagIds ?? []), ...importedTagIds])],
    transcript: { edited: true, pages: entry.pages },
  };
}

function autoAssignUniquePending(
  state: DocumentState,
  tags: readonly TagDefinition[],
  names?: ReadonlySet<string>,
  language: Language = 'de',
): DocumentState {
  const pending = state.pendingTranscripts ?? [];
  if (!pending.length) return state;
  const pendingNames = new Map<string, number>();
  for (const entry of pending) {
    const key = normalizedText(entry.fileName);
    pendingNames.set(key, (pendingNames.get(key) ?? 0) + 1);
  }
  let documents = state.documents;
  let catalogue = state.demoTags ?? tags;
  const remaining: TranscriptImport[] = [];
  let assigned = 0;
  const statuses = new Map(state.transcriptImportStatuses);
  for (const entry of pending) {
    if (
      (names && !names.has(normalizedText(entry.fileName))) ||
      pendingNames.get(normalizedText(entry.fileName)) !== 1
    ) {
      remaining.push(entry);
      continue;
    }
    const candidates = documents.filter(
      (document) =>
        document.fileName && normalizedText(document.fileName) === normalizedText(entry.fileName),
    );
    const document = candidates.length === 1 ? candidates[0] : undefined;
    if (!document || hasLocalTranscript(document) || !transcriptFitsDocument(entry, document)) {
      remaining.push(entry);
      continue;
    }
    catalogue = state.demoTags ? importTags(catalogue, entry) : catalogue;
    documents = documents.map((item) =>
      item === document ? applyTranscriptImport(item, entry, catalogue) : item,
    );
    const id = localTranscriptId(entry);
    if (id) statuses.set(id, { status: 'success', reason: translate(language, 'operation.unambiguously_assigned') });
    assigned++;
  }
  return {
    ...state,
    documents,
    demoTags: state.demoTags ? catalogue : undefined,
    pendingTranscripts: remaining,
    transcriptImportStatuses: statuses,
    pendingNotice: assigned
      ? formatUi(translate(language, assigned === 1 ? 'operation.auto_assign_one' : 'operation.auto_assign_many'), { count: assigned })
      : state.pendingNotice,
  };
}

function transcriptStatus(
  state: DocumentState,
  entry: TranscriptImport,
  status: ImportStatus,
  reason: string,
) {
  const id = localTranscriptId(entry);
  return id
    ? new Map(state.transcriptImportStatuses).set(id, { status, reason })
    : state.transcriptImportStatuses;
}

/** Move and its per-document undo snapshot are committed atomically against current reducer data. */
export function documentReducer(
  state: DocumentState,
  action: DocumentAction,
  language: Language = 'de',
): DocumentState {
  switch (action.type) {
    case 'demo-trash': {
      if (action.ids.length > trashActionLimit) return { ...state, message: documentBatchError(action.ids.length, language) };
      const ids = new Set(action.ids);
      const moved = state.documents.filter(({ id }) => ids.has(id));
      if (!moved.length) return state;
      const undo = new Map(state.undo);
      for (const { id } of moved) undo.delete(id);
      return {
        ...state,
        documents: state.documents.filter(({ id }) => !ids.has(id)),
        trashed: [...(state.trashed ?? []), ...moved],
        selected: state.selected.filter((id) => !ids.has(id)),
        anchor: state.anchor && !ids.has(state.anchor) ? state.anchor : null,
        undo: undo.size ? undo : null,
        message:
          moved.length === 1
            ? translate(language, 'operation.1_document_in_the_trash')
            : formatUi(translate(language, 'operation.count_documents_in_the_trash'), { count: moved.length }),
      };
    }
    case 'demo-restore':
    case 'demo-purge': {
      const trashed = state.trashed ?? [];
      const ids = new Set(action.ids);
      const affected = trashed.filter(({ id }) => ids.has(id));
      if (action.ids.length > trashActionLimit) return { ...state, message: documentBatchError(action.ids.length, language) };
      if (!affected.length) return state;
      return {
        ...state,
        documents:
          action.type === 'demo-restore' ? [...state.documents, ...affected] : state.documents,
        trashed: trashed.filter(({ id }) => !ids.has(id)),
      };
    }
    case 'import-batch': {
      // Resolve archive-local pairs before any inventory-wide matching of older pending entries.
      // Only IDs created by this batch are eligible, and never overwrite an existing transcript.
      const reservedNames = new Set(
        [...action.archiveTargets.keys()].map((entry) => normalizedText(entry.fileName)),
      );
      const targetCounts = new Map<string, number>();
      for (const id of action.archiveTargets.values())
        targetCounts.set(id, (targetCounts.get(id) ?? 0) + 1);
      const fresh = new Map(action.documents.map((doc) => [doc.id, doc]));
      const remaining: TranscriptImport[] = [];
      const statuses = new Map(state.transcriptImportStatuses);
      let assigned = 0;
      let catalogue = state.demoTags ?? action.tags;
      for (const entry of action.entries) {
        const id = action.archiveTargets.get(entry);
        const target = id ? fresh.get(id) : undefined;
        if (
          target &&
          targetCounts.get(target.id) === 1 &&
          !state.documents.some((doc) => doc.id === target.id) &&
          target.fileName &&
          normalizedText(target.fileName) === normalizedText(entry.fileName) &&
          !hasLocalTranscript(target) &&
          transcriptFitsDocument(entry, target)
        ) {
          catalogue = state.demoTags ? importTags(catalogue, entry) : catalogue;
          fresh.set(target.id, applyTranscriptImport(target, entry, catalogue));
          const transcriptId = localTranscriptId(entry);
          if (transcriptId)
            statuses.set(transcriptId, {
              status: 'success',
              reason: translate(language, 'operation.pdf_and_transcript_from_the_same_zip_unambiguously_assigned'),
            });
          assigned++;
        } else {
          remaining.push(entry);
          if (id) {
            const transcriptId = localTranscriptId(entry);
            if (transcriptId)
              statuses.set(transcriptId, {
                status: 'pending',
                reason:
                  translate(language, 'operation.the_archive_assignment_cannot_be_made_safely_check_the_pdf_and_transcript_pages'),
              });
          }
        }
      }
      const imported = autoAssignUniquePending(
        {
          ...state,
          demoTags: state.demoTags ? catalogue : undefined,
          documents: [...state.documents, ...fresh.values()],
          transcriptImportStatuses: statuses,
          pendingNotice: assigned
            ? formatUi(translate(language, assigned === 1 ? 'operation.zip_assign_one' : 'operation.zip_assign_many'), { count: assigned })
            : action.entries.length
              ? ''
              : state.pendingNotice,
        },
        action.tags,
        new Set(
          action.documents.flatMap(({ fileName }) =>
            fileName && !reservedNames.has(normalizedText(fileName))
              ? [normalizedText(fileName)]
              : [],
          ),
        ),
        language,
      );
      if (!remaining.length) return imported;
      return autoAssignUniquePending(
        {
          ...imported,
          pendingTranscripts: [...(imported.pendingTranscripts ?? []), ...remaining],
        },
        action.tags,
        new Set(
          remaining.flatMap(({ fileName }) =>
            !reservedNames.has(normalizedText(fileName)) ? [normalizedText(fileName)] : [],
          ),
        ),
        language,
      );
    }
    case 'pending-add': {
      const current = state.pendingTranscripts ?? [];
      const entries = action.entries.filter((entry) => !current.includes(entry));
      if (!entries.length) return state;
      const next = autoAssignUniquePending(
        { ...state, pendingTranscripts: [...current, ...entries], pendingNotice: '' },
        action.tags,
        new Set(entries.map(({ fileName }) => normalizedText(fileName))),
        language,
      );
      return next;
    }
    case 'pending-remove': {
      const pending = state.pendingTranscripts ?? [];
      const index = pending.indexOf(action.entry);
      if (index < 0) return state;
      return {
        ...state,
        pendingTranscripts: pending.filter((_, itemIndex) => itemIndex !== index),
        pendingNotice: translate(language, 'operation.import_discarded'),
        transcriptImportStatuses: transcriptStatus(
          state,
          action.entry,
          'skipped',
          translate(language, 'operation.import_discarded'),
        ),
      };
    }
    case 'pending-assign': {
      const pending = state.pendingTranscripts ?? [];
      const index = pending.indexOf(action.entry);
      const doc = state.documents.find((item) => item.id === action.documentId);
      if (index < 0)
        return {
          ...state,
          pendingNotice: translate(language, 'operation.the_import_is_no_longer_pending_check_pending_imports'),
        };
      if (!doc || doc !== action.expected)
        return {
          ...state,
          pendingNotice: translate(language, 'operation.the_document_has_changed_in_the_meantime_the_import_remains_pending'),
        };
      if (hasLocalTranscript(doc) && !action.replace)
        return {
          ...state,
          pendingNotice:
            translate(language, 'operation.a_transcript_already_exists_confirm_replacement_the_import_remains_pending'),
        };
      if (!transcriptFitsDocument(action.entry, doc))
        return {
          ...state,
          pendingNotice:
            translate(language, 'operation.the_transcript_contains_pages_outside_the_document_the_import_remains_pending'),
        };
      const catalogue = state.demoTags ? importTags(state.demoTags, action.entry) : action.tags;
      return {
        ...state,
        demoTags: state.demoTags ? catalogue : undefined,
        documents: state.documents.map((item) =>
          item === doc ? applyTranscriptImport(item, action.entry, catalogue) : item,
        ),
        pendingTranscripts: pending.filter((_, i) => i !== index),
        pendingNotice: translate(language, 'imports.transcript_assigned'),
        transcriptImportStatuses: transcriptStatus(
          state,
          action.entry,
          'success',
          translate(language, 'operation.manually_assigned'),
        ),
      };
    }
    case 'import':
      return autoAssignUniquePending(
        { ...state, documents: [...state.documents, ...action.documents] },
        action.tags,
        new Set(
          action.documents.flatMap(({ fileName }) => (fileName ? [normalizedText(fileName)] : [])),
        ),
        language,
      );
    case 'workspace-reset':
      return {
        ...state,
        documents: action.documents,
        trashed: [],
        demoTags: action.tags,
        pendingTranscripts: [],
        transcriptImportStatuses: undefined,
        pendingNotice: '',
        selected: [],
        anchor: null,
        undo: null,
        message: '',
      };
    case 'demo-tag-save':
      return {
        ...state,
        demoTags: state.demoTags?.some(({ id }) => id === action.tag.id)
          ? state.demoTags.map((tag) => (tag.id === action.tag.id ? action.tag : tag))
          : [...(state.demoTags ?? []), action.tag],
      };
    case 'demo-tag-delete':
      return {
        ...state,
        demoTags: state.demoTags?.filter(({ id }) => id !== action.id),
        trashed: state.trashed?.map((doc) =>
          doc.tagIds?.includes(action.id)
            ? { ...doc, tagIds: doc.tagIds.filter((id) => id !== action.id) }
            : doc,
        ),
      };
    case 'pdf-pages': {
      if (!Number.isSafeInteger(action.pages) || action.pages < 1) return state;
      const doc = state.documents.find((item) => item.id === action.id);
      if (!doc || doc.source?.blob !== action.blob || doc.pages === action.pages) return state;
      return {
        ...state,
        documents: state.documents.map((item) =>
          item === doc ? { ...item, pages: action.pages } : item,
        ),
      };
    }
    case 'message':
      return { ...state, message: action.value };
    case 'clear':
      return { ...state, selected: [], anchor: null };
    case 'all':
      return {
        ...state,
        selected: action.ids.filter((id) => state.documents.some((doc) => doc.id === id)),
        anchor: null,
      };
    case 'select': {
      if (!action.visible.includes(action.id)) return state;
      const selected = new Set(
        action.toggle ? state.selected.filter((id) => action.visible.includes(id)) : [],
      );
      const anchor = state.anchor && action.visible.includes(state.anchor) ? state.anchor : null;
      if (action.range && anchor) {
        const a = action.visible.indexOf(anchor),
          b = action.visible.indexOf(action.id);
        action.visible.slice(Math.min(a, b), Math.max(a, b) + 1).forEach((id) => selected.add(id));
      } else if (action.toggle && selected.has(action.id)) selected.delete(action.id);
      else selected.add(action.id);
      return {
        ...state,
        selected: [...selected],
        anchor: action.range && anchor ? anchor : action.id,
      };
    }
    case 'metadata': {
      const current = state.documents.find((doc) => doc.id === action.change.id);
      if (!current || !canChangeMetadata(current, action.change)) return state;
      return {
        ...state,
        documents: state.documents.map((doc) =>
          doc.id === current.id
            ? { ...doc, title: action.change.fields.title.trim(), date: action.change.fields.date }
            : doc,
        ),
      };
    }
    case 'update':
      return {
        ...state,
        documents: action.update(state.documents),
        selected: [],
        anchor: null,
        undo: null,
        message: '',
      };
    case 'transcript': {
      let changed = false;
      const documents = state.documents.map((doc) => {
        if (doc.id !== action.id) return doc;
        const next = applyTranscriptOperation(doc, action.operation);
        changed = changed || next !== doc;
        return next;
      });
      if (!changed) return state;
      const visible = new Set(action.visibleIds(documents));
      return {
        ...state,
        documents,
        selected: state.selected.filter((id) => visible.has(id)),
        anchor: state.anchor && visible.has(state.anchor) ? state.anchor : null,
      };
    }
    case 'tags': {
      const visible = new Set(action.visibleAfter);
      return {
        ...state,
        documents: setDocumentTags(state.documents, action.ids, action.tagId, action.on),
        selected: state.selected.filter((id) => visible.has(id)),
        anchor: state.anchor && visible.has(state.anchor) ? state.anchor : null,
        message: translate(language, 'viewer.tag_assignment_updated'),
      };
    }
    case 'move': {
      const problem = documentBatchError(action.ids.length, language);
      if (problem) return { ...state, message: problem };
      if (!canMoveDocuments(state.documents, action.topics, action.ids, action.target))
        return { ...state, message: translate(language, 'operation.documents_cannot_be_moved_there') };
      const ids = new Set(action.ids);
      const moved = state.documents.filter(
        (doc) => ids.has(doc.id) && doc.topicId !== action.target,
      );
      if (!moved.length)
        return {
          ...state,
          selected: [],
          anchor: null,
          message: translate(language, 'operation.the_documents_are_already_assigned_to_this_topic'),
        };
      const undo = new Map(moved.map((doc) => [doc.id, doc.topicId]));
      return {
        ...state,
        documents: state.documents.map((doc) =>
          undo.has(doc.id) ? { ...doc, topicId: action.target } : doc,
        ),
        selected: [],
        anchor: null,
        undo,
        message: formatUi(translate(language, moved.length === 1 ? 'operation.move_one' : 'operation.move_many'), { count: moved.length }),
      };
    }
    case 'undo': {
      if (!state.undo) return state;
      const problem = documentBatchError(state.undo.size, language);
      if (problem) return { ...state, message: problem };
      // If a former topic was removed, preserve the documents in the system inbox.
      return {
        ...state,
        documents: state.documents.map((doc) => {
          const previous = state.undo?.get(doc.id);
          return previous
            ? {
                ...doc,
                topicId: action.topics.some((topic) => topic.id === previous)
                  ? previous
                  : 'unassigned',
              }
            : doc;
        }),
        undo: null,
        selected: [],
        anchor: null,
        message: translate(language, 'operation.move_undone'),
      };
    }
  }
}
