import { expect, it } from 'vitest';
import { demoTopics } from '../topics/demoTopics';
import { demoDocuments } from './demoDocuments';
import { documentReducer, sortDocuments } from './documentOperations';
import type { DocumentState } from './documentOperations';
import { defaultTagColor, tagPalette } from './tags';
const initial: DocumentState = {
  documents: demoDocuments,
  selected: [],
  anchor: null,
  undo: null,
  message: '',
};
it('sortiert stabil ohne Eingabemutation und behandelt fehlende/ungültige Daten deterministisch', () => {
  const docs = [
    { ...demoDocuments[0], id: 'a', date: null },
    { ...demoDocuments[0], id: 'b', date: '2026-02-30' },
    { ...demoDocuments[0], id: 'c', date: '2024-02-29' },
    { ...demoDocuments[0], id: 'd', date: '2024-02-29' },
  ];
  expect(sortDocuments(docs, 'date-desc').map((d) => d.id)).toEqual(['c', 'd', 'a', 'b']);
  expect(sortDocuments(docs, 'date-asc').map((d) => d.id)).toEqual(['a', 'b', 'c', 'd']);
  expect(sortDocuments(docs, 'title').map((d) => d.id)).toEqual(['a', 'b', 'c', 'd']);
  expect(docs.map((d) => d.id)).toEqual(['a', 'b', 'c', 'd']);
});
it('verwendet beim Shift-Bereich den ID-Anker in der neuen Sortierung', () => {
  let state = documentReducer(initial, {
    type: 'select',
    id: 'demo-1',
    visible: ['demo-1', 'demo-2', 'demo-3'],
    toggle: false,
    range: false,
  });
  state = documentReducer(state, {
    type: 'select',
    id: 'demo-3',
    visible: ['demo-2', 'demo-1', 'demo-3'],
    toggle: false,
    range: true,
  });
  expect(state.selected).toEqual(['demo-1', 'demo-3']);
  expect(state.anchor).toBe('demo-1');
});
it('stellt beim Undo unterschiedliche Ursprünge wieder her und verliert keine Dokumente', () => {
  const moved = documentReducer(initial, {
    type: 'move',
    ids: ['demo-1', 'demo-3'],
    target: 'beta',
    topics: demoTopics,
  });
  expect(
    moved.documents.filter((d) => ['demo-1', 'demo-3'].includes(d.id)).map((d) => d.topicId),
  ).toEqual(['beta', 'beta']);
  const undone = documentReducer(moved, { type: 'undo', topics: demoTopics });
  expect(undone.documents).toEqual(demoDocuments);
  expect(undone.undo).toBeNull();
  expect(initial.documents).toEqual(demoDocuments);
});
it('macht bei aufeinanderfolgenden Verschiebungen nur die letzte erfolgreiche Aktion rückgängig', () => {
  const a = documentReducer(initial, {
    type: 'move',
    ids: ['demo-1'],
    target: 'beta',
    topics: demoTopics,
  });
  const b = documentReducer(a, {
    type: 'move',
    ids: ['demo-1', 'demo-3'],
    target: 'ideas',
    topics: demoTopics,
  });
  const undo = documentReducer(b, { type: 'undo', topics: demoTopics });
  expect(undo.documents.find((d) => d.id === 'demo-1')?.topicId).toBe('beta');
  expect(undo.documents.find((d) => d.id === 'demo-3')?.topicId).toBe('alpha-steering');
});
it.each([
  { ids: ['missing'], target: 'beta' },
  { ids: ['demo-1', 'demo-1'], target: 'beta' },
  { ids: ['demo-1'], target: 'missing' },
  { ids: [], target: 'beta' },
])('weist ungültige Verschiebung %j atomar ab', ({ ids, target }) => {
  const result = documentReducer(initial, { type: 'move', ids, target, topics: demoTopics });
  expect(result.documents).toBe(initial.documents);
  expect(result.undo).toBeNull();
  if (ids.length === 0) {
    expect(result.message).toBe('Bitte mindestens ein Dokument auswählen.');
  } else {
    expect(result.message).toContain('nicht dorthin');
  }
});
it('nutzt bei nachfolgenden Aktionen den aktuellen Dokumentzustand', () => {
  const a = documentReducer(initial, {
    type: 'move',
    ids: ['demo-1'],
    target: 'beta',
    topics: demoTopics,
  });
  const b = documentReducer(a, {
    type: 'move',
    ids: ['demo-1'],
    target: 'ideas',
    topics: demoTopics,
  });
  expect(b.undo?.get('demo-1')).toBe('beta');
});

it.each([0, 1, 100, 101])('begrenzt Demo-Papierkorbaktionen bei %i Dokumenten atomar', (count) => {
  const documents = Array.from({ length: 101 }, (_, index) => ({
    ...demoDocuments[0],
    id: `trash-${index}`,
  }));
  const ids = documents.slice(0, count).map(({ id }) => id);
  const start = { ...initial, documents };
  const trashed = documentReducer(start, { type: 'demo-trash', ids });
  const expected = count > 100 ? 0 : count;
  expect(trashed.documents).toHaveLength(documents.length - expected);
  expect(trashed.trashed ?? []).toHaveLength(expected);
  if (count > 100) expect(trashed.message).toContain('höchstens 100');
  const allTrashed = { ...initial, documents: [], trashed: documents };
  const restored = documentReducer(allTrashed, { type: 'demo-restore', ids });
  expect(restored.documents).toHaveLength(expected);
  expect(restored.trashed).toHaveLength(documents.length - expected);
  const purged = documentReducer(allTrashed, { type: 'demo-purge', ids });
  expect(purged.trashed).toHaveLength(documents.length - expected);
  expect(allTrashed.trashed).toHaveLength(101);
});

it('vergibt zwölf Importfarben zyklisch und behält bestehende individuelle Farben', () => {
  const existing = { id: 'existing', name: 'Bestand', description: '', color: '#123456' };
  const doc = { ...demoDocuments[0], fileName: 'palette.pdf', transcript: null, pages: 1 };
  const names = Array.from({ length: 13 }, (_, index) => `Import ${index}`);
  const entry = {
    fileName: doc.fileName,
    sourceName: 'palette.md',
    meta: { date: null, title: null, topic: null, tags: ['Bestand', ...names].join('; ') },
    pages: [{ page: 1, text: 'Transkript' }],
  };
  const result = documentReducer(
    { ...initial, documents: [doc], demoTags: [existing] },
    { type: 'pending-add', entries: [entry], tags: [existing] },
  );
  expect(new Set(tagPalette.map(({ color }) => color)).size).toBe(12);
  expect(result.demoTags).toHaveLength(14);
  expect(result.demoTags?.[0]).toBe(existing);
  expect(result.demoTags?.slice(1).map(({ color }) => color)).toEqual(
    names.map((_, index) => defaultTagColor(index + 1)),
  );
  expect(defaultTagColor(12)).toBe(defaultTagColor(0));
  expect(result.documents[0].tagIds).toContain(existing.id);
});

it.each([0, 1, 100, 101])('verschiebt und revidiert %i Dokumente ohne Teilbatch', (count) => {
  const documents = Array.from({ length: count }, (_, i) => ({
    ...demoDocuments[0], id: `batch-${i}`, topicId: 'unassigned',
  }));
  const original = { ...initial, documents, selected: documents.map((doc) => doc.id) };
  const moved = documentReducer(original, {
    type: 'move', ids: original.selected, target: 'beta', topics: demoTopics,
  });
  if (count === 0 || count > 100) {
    expect(moved.documents).toBe(documents);
    expect(moved.undo).toBeNull();
    expect(moved.message).toMatch(/Bitte/);
  } else {
    expect(moved.documents.every((doc) => doc.topicId === 'beta')).toBe(true);
    expect(moved.undo?.size).toBe(count);
    expect(documentReducer(moved, { type: 'undo', topics: demoTopics }).documents).toEqual(documents);
  }
});
