import { beforeEach, expect, it } from 'vitest';
import { pendingDeletes, rememberDelete, forgetDelete } from './trashRecovery';

const scope = '["user","workspace"]';
const documentId = 'c0bf4783-9410-42dd-9b41-4a14af1b71d2';
const requestId = '9a1f3782-9497-4ab1-ad98-bb75d74355f5';

beforeEach(() => sessionStorage.clear());

it('bindet den gespeicherten Löschversuch an Benutzer, Workspace und Dokument', () => {
  rememberDelete(scope, documentId, requestId);
  expect(pendingDeletes(scope)).toEqual([{ documentId, requestId }]);
  expect(pendingDeletes('["other","workspace"]')).toEqual([]);
  expect(() => rememberDelete(scope, documentId, crypto.randomUUID())).toThrow();
});

it('entfernt nur den bestätigten passenden Löschversuch', () => {
  rememberDelete(scope, documentId, requestId);
  forgetDelete(scope, documentId, crypto.randomUUID());
  expect(pendingDeletes(scope)).toHaveLength(1);
  forgetDelete(scope, documentId, requestId);
  expect(pendingDeletes(scope)).toEqual([]);
});

it('lehnt einen beschädigten Recovery-Kontext fehlersicher ab', () => {
  sessionStorage.setItem('minidocs-delete-recovery-v1', '{invalid');
  expect(() => pendingDeletes(scope)).toThrow();
  expect(() => rememberDelete(scope, documentId, requestId)).toThrow();
});
