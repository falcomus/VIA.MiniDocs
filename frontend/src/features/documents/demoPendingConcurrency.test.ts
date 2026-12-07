import { registerLocalTranscript } from './importResult';
import { expect, it } from 'vitest';
import { searchDocuments } from '../search/search';
import { collectDemoTopicArchive } from './topicArchive';
import type { Topic } from '../topics/topic.types';
import { documentReducer } from './documentOperations';
import type { DocumentState } from './documentOperations';
import type { DocumentSummary } from './document.types';
import type { TagDefinition } from './tags';
import type { TranscriptImport } from './transcriptImport';

const tags: readonly TagDefinition[] = [
  { id: 'project', name: 'Projekt', description: '', color: '' },
];

const topics: readonly Topic[] = [
  { id: 'unassigned', name: 'Nicht zugeordnet', parentId: null, systemKey: 'UNASSIGNED' },
  { id: 'projects', name: 'Projekte', parentId: null },
  { id: 'planning', name: 'Planung', parentId: 'projects' },
];

function makeDocument(overrides: Partial<DocumentSummary> = {}): DocumentSummary {
  return {
    id: 'a',
    title: 'a',
    fileName: 'a.pdf',
    topicId: 'unassigned',
    date: null,
    pages: 2,
    kind: 'Notiz',
    ...overrides,
  };
}

function makeEntry(overrides: Partial<TranscriptImport> = {}): TranscriptImport {
  return {
    fileName: 'a.pdf',
    sourceName: 'a.md',
    meta: { date: null, title: null, topic: null, tags: null },
    pages: [{ page: 1, text: 'Neue Aussage' }],
    ...overrides,
  };
}

function makeState(
  documents: readonly DocumentSummary[],
  pendingTranscripts: readonly TranscriptImport[] = [],
): DocumentState {
  return {
    documents,
    pendingTranscripts,
    pendingNotice: '',
    selected: [],
    anchor: null,
    undo: null,
    message: '',
  };
}

function addPending(state: DocumentState, entries: readonly TranscriptImport[]) {
  return documentReducer(state, { type: 'pending-add', entries, tags });
}

it('verwendet Papierkorbdokumente nicht als Pending-Ziel und stellt exakt dieselbe PDF-Quelle wieder her', () => {
  const blob = new Blob(['%PDF-1.7'], { type: 'application/pdf' });
  const original = makeDocument({
    source: { kind: 'pdf', blob },
    tagIds: ['project'],
    date: '2026-12-03',
    transcript: { edited: true, pages: [{ page: 1, text: 'Original' }] },
  });
  const entry = makeEntry();
  const state = {
    ...makeState([original]),
    selected: ['a'],
    anchor: 'a',
    undo: new Map([['a', 'planning']]),
  };
  const moved = documentReducer(state, { type: 'demo-trash', ids: ['a', 'a', 'missing'] });
  expect(moved.documents).toEqual([]);
  expect(moved.selected).toEqual([]);
  expect(moved.anchor).toBeNull();
  expect(moved.undo).toBeNull();
  expect(moved.trashed).toEqual([original]);
  expect(collectDemoTopicArchive(topics, moved.documents, 'unassigned').documents).toEqual([]);
  const pending = addPending(moved, [entry]);
  expect(pending.pendingTranscripts).toEqual([entry]);
  const restored = documentReducer(pending, { type: 'demo-restore', ids: ['a'] });
  expect(restored.documents[0]).toBe(original);
  expect(restored.pendingTranscripts).toEqual([entry]);
  expect(documentReducer(restored, { type: 'demo-purge', ids: ['a'] })).toBe(restored);
  const purged = documentReducer(moved, { type: 'demo-purge', ids: ['a'] });
  expect(purged.trashed).toEqual([]);
  expect(purged.documents).toEqual([]);
  const reset = documentReducer(moved, { type: 'workspace-reset', documents: [] });
  expect(reset.trashed).toEqual([]);
});

it('ordnet nach späterem PDF-Import ohne Ersetzabfrage zu und legt fehlende Tags einmal an', () => {
  const entry = makeEntry({
    meta: { date: '2026-12-03', title: 'Neuer Titel', topic: 'Planung', tags: 'Projekt; PROJEKT' },
  });
  const staged = addPending({ ...makeState([]), demoTags: [] }, [entry]);
  expect(staged.demoTags).toEqual([]);
  const placeholder = makeDocument({
    transcript: { edited: false, pages: [{ page: 1, text: '' }] },
  });
  const imported = documentReducer(staged, { type: 'import', documents: [placeholder], tags: [] });
  expect(imported.pendingTranscripts).toEqual([]);
  expect(imported.demoTags?.map(({ name }) => name)).toEqual(['Projekt']);
  expect(imported.documents[0]).toMatchObject({
    title: 'Neuer Titel',
    date: '2026-12-03',
    topicId: 'unassigned',
    transcript: { pages: entry.pages },
    tagIds: [imported.demoTags![0].id],
  });
  const explicitEmpty = makeDocument({
    transcript: { edited: true, pages: [{ page: 1, text: '' }] },
  });
  const conflict = documentReducer(staged, {
    type: 'import',
    documents: [explicitEmpty],
    tags: [],
  });
  expect(conflict.pendingTranscripts).toEqual([entry]);
  expect(conflict.documents[0]).toBe(explicitEmpty);
});

function assignAction(entry: TranscriptImport, expected: DocumentSummary, replace = false) {
  return {
    type: 'pending-assign' as const,
    entry,
    documentId: expected.id,
    expected,
    replace,
    tags,
  };
}

it('ordnet einen eindeutig passenden Import samt Metadaten und Seitenstruktur automatisch zu', () => {
  const entry = makeEntry({
    meta: {
      date: '2026-12-01',
      title: 'Besprechung',
      topic: 'Projekte / Planung',
      tags: 'Projekt',
    },
    pages: [
      { page: 2, text: 'Zweite Seite mit einer Suchaussage' },
      { page: 1, text: 'Erste Seite' },
    ],
  });
  const document = makeDocument({ source: { kind: 'pdf', blob: new Blob(['pdf']) } });
  const assigned = addPending(makeState([document]), [entry]);
  const result = assigned.documents[0];

  expect(assigned.pendingTranscripts).toEqual([]);
  expect(result).toMatchObject({
    title: 'Besprechung',
    date: '2026-12-01',
    topicId: 'unassigned',
    tagIds: ['project'],
    transcript: { edited: true, pages: entry.pages },
  });
  expect(result.source).toBe(document.source);
  expect(
    searchDocuments(assigned.documents, topics, {
      query: 'Suchaussage',
      mode: 'full',
      scope: { kind: 'all' },
      tagIds: ['project'],
    }),
  ).toMatchObject([{ documentId: 'a', hit: { page: 2 } }]);
});

it('ordnet ein vorgemerktes Transkript zu, wenn später das eindeutige PDF importiert wird', () => {
  const entry = makeEntry();
  const pending = addPending(makeState([]), [entry]);
  expect(pending.pendingTranscripts).toEqual([entry]);
  const document = makeDocument({ fileName: 'A.PDF' });
  const afterUpload = documentReducer(pending, {
    type: 'import',
    documents: [document],
    tags,
  });
  expect(afterUpload.pendingTranscripts).toEqual([]);
  expect(afterUpload.documents[0].transcript?.pages).toEqual(entry.pages);
  expect(afterUpload.pendingNotice).toContain('eindeutig zugeordnet');
});

it('behält Einträge bei mehrdeutigen PDFs oder doppelten Importköpfen vorgemerkt', () => {
  const entry = makeEntry();
  const first = makeDocument();
  const ambiguous = addPending(makeState([first, { ...first, id: 'b' }]), [entry]);
  expect(ambiguous.pendingTranscripts).toEqual([entry]);
  expect(ambiguous.documents.every((document) => !document.transcript)).toBe(true);

  const duplicateImports = addPending(makeState([first]), [
    entry,
    { ...entry, sourceName: 'b.md' },
  ]);
  expect(duplicateImports.pendingTranscripts).toHaveLength(2);
  expect(duplicateImports.documents[0].transcript).toBeUndefined();
});

it('führt versetzt gelesene Dateien zusammen, ohne neuere Pending-Einträge zu ersetzen', () => {
  const first = makeEntry();
  const second = makeEntry({ fileName: 'b.pdf', sourceName: 'b.md' });
  const afterFirst = addPending(makeState([]), [first]);
  const afterSecond = addPending(afterFirst, [second]);
  expect(afterSecond.pendingTranscripts).toEqual([first, second]);
});

it('überschreibt bestehende Transkripte oder Seitenzahlen nie automatisch', () => {
  const entry = makeEntry();
  const existing = makeDocument({
    transcript: { edited: true, pages: [{ page: 1, text: 'Vorhanden' }] },
  });
  const conflict = addPending(makeState([existing]), [entry]);
  expect(conflict.pendingTranscripts).toEqual([entry]);
  expect(conflict.documents[0].transcript?.pages[0].text).toBe('Vorhanden');

  const tooManyPages = makeEntry({ pages: [{ page: 3, text: 'außerhalb' }] });
  const outOfRange = addPending(makeState([makeDocument()]), [tooManyPages]);
  expect(outOfRange.pendingTranscripts).toEqual([tooManyPages]);
  expect(outOfRange.documents[0].transcript).toBeUndefined();
});

it('behält Pending bei konkurrierender Änderung und wendet eine Zuordnung nur einmal an', () => {
  const entry = makeEntry();
  const document = makeDocument();
  const initial = makeState([document], [entry]);
  const changedDocument = { ...document, title: 'Zwischenzeitlich geändert' };
  const concurrent = { ...initial, documents: [changedDocument] };
  const stale = documentReducer(concurrent, assignAction(entry, document));
  expect(stale.pendingTranscripts).toEqual([entry]);
  expect(stale.documents[0]).toBe(changedDocument);
  expect(stale.pendingNotice).toContain('bleibt vorgemerkt');

  const assigned = documentReducer(initial, assignAction(entry, document));
  expect(assigned.pendingTranscripts).toEqual([]);
  const duplicate = documentReducer(assigned, assignAction(entry, document));
  expect(duplicate.documents[0]).toBe(assigned.documents[0]);
  expect(duplicate.documents[0].transcript?.pages).toEqual(entry.pages);
});

it('verlangt Ersetzfreigabe und entfernt Pending erst nach erfolgreichem Ersetzen', () => {
  const entry = makeEntry();
  const document = makeDocument({
    transcript: { edited: true, pages: [{ page: 1, text: 'Alt' }] },
  });
  const initial = makeState([document], [entry]);
  const rejected = documentReducer(initial, assignAction(entry, document));
  expect(rejected.documents[0].transcript?.pages[0].text).toBe('Alt');
  expect(rejected.pendingTranscripts).toEqual([entry]);
  expect(rejected.pendingNotice).toContain('Bestätige das Ersetzen');

  const replaced = documentReducer(initial, assignAction(entry, document, true));
  expect(replaced.pendingTranscripts).toEqual([]);
  expect(replaced.documents[0].transcript?.pages).toEqual(entry.pages);
});

it('setzt Pending und lokale Dokumente beim Wechsel des Workspace-Scopes zurück', () => {
  const entry = makeEntry();
  const previous = makeState([makeDocument()], [entry]);
  const reset = documentReducer(previous, { type: 'workspace-reset', documents: [] });
  expect(reset.pendingTranscripts).toEqual([]);
  expect(reset.documents).toEqual([]);
  expect(reset.pendingNotice).toBe('');
});

it('speichert Zuordnung und Verwerfen mit kompakten IDs und ohne Transkriptobjekte im Bericht', () => {
  const entry = makeEntry();
  const discarded = makeEntry({ fileName: 'b.pdf' });
  const id = registerLocalTranscript(entry);
  const discardedId = registerLocalTranscript(discarded);
  const doc = makeDocument();
  const pending = addPending(makeState([]), [entry, discarded]);
  const assigned = documentReducer(pending, { type: 'import', documents: [doc], tags });
  const closed = documentReducer(assigned, { type: 'pending-remove', entry: discarded });
  expect(closed.pendingTranscripts).toEqual([]);
  expect([...closed.transcriptImportStatuses!]).toEqual([
    [id, { status: 'success', reason: 'Eindeutig zugeordnet.' }],
    [discardedId, { status: 'skipped', reason: 'Import verworfen.' }],
  ]);
});
