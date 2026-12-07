import { PersistentApp } from './PersistentApp';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClient } from '../auth/api';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { importPdfs } from './pdfImport';
import { usePersistentWorkspace } from './usePersistentWorkspace';
import {
  clearUploadRecovery,
  pendingUpload,
  uploadScope,
  rememberUpload,
  markNotSent,
  markObserved,
  hasNotSentEvidence,
  inspectUpload,
} from './uploadRecovery';

vi.mock('./pdfImport', () => ({
  importPdfs: vi.fn(async (files: File[]) => ({
    documents: files.map((file) => ({ title: file.name.replace(/\.pdf$/, ''), pages: 3 })),
    errors: [],
    outcomes: files.map(({ name }) => ({ name, status: 'success' as const })),
  })),
}));

afterEach(() => {
  cleanup();
  clearUploadRecovery();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const scope = uploadScope('user', 'workspace');
const file = (name = 'first.pdf') => new File(['%PDF-'], name, { type: 'application/pdf' });
function reply(body: unknown, status = 200, headers?: Record<string, string>) {
  return new Response(JSON.stringify(body), { status, headers });
}
function statusReply(id: string, state: string) {
  return {
    requestId: id,
    operation: null,
    documentId: state === 'completed' ? 'document-id' : null,
    state,
  };
}
function pendingReply(id: string) {
  return reply(statusReply(id, 'in_flight'), 202, {
    Location: `/api/v1/upload-requests/${id}`,
    'Retry-After': '0',
  });
}

function setup(
  options: {
    upload?: (id: string, index: number) => Response | Promise<Response> | undefined;
    status?: (id: string, signal: AbortSignal) => Response | Promise<Response>;
    pageStatus?: number;
    discover?: (signal: AbortSignal) => Response | Promise<Response>;
    pending?: components['schemas']['PendingTranscriptDto'];
  } = {},
) {
  const writes: { body: FormData; requestId: string }[] = [];
  const statuses: string[] = [];
  const pageWrites: { body: unknown; etag: string | null }[] = [];
  const assignments: { body: unknown; headers: Headers }[] = [];
  const document = {
    id: 'document-id',
    title: 'PDF',
    fileName: options.pending?.fileName ?? 'file.pdf',
    kind: 'note',
    documentDate: null,
    topicId: 'inbox',
    tagIds: [],
    pageCount: null as number | null,
    availability: 'available',
    deletedAt: null,
    transcriptStatus: 'missing',
  };
  let etag = '"1"';
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path.endsWith('/antiforgery')) return reply({ requestToken: 'csrf' });
    if (path.endsWith('/topics'))
      return reply([
        {
          topic: { id: 'inbox', name: 'Nicht zugeordnet', parentId: null, isSystem: true },
          etag: '"1"',
        },
      ]);
    if (path.endsWith('/tags')) return reply({ items: [], nextCursor: null });
    if (path.endsWith('/documents'))
      return reply({ items: [{ document, etag }], nextCursor: null });
    if (path.endsWith('/documents/document-id')) return reply({ document, etag });
    if (path.endsWith('/uploads')) {
      const requestId = new Headers(init!.headers).get('X-Request-ID')!;
      expect(pendingUpload(scope)).toBe(requestId);
      writes.push({ body: init!.body as FormData, requestId });
      return options.upload?.(requestId, writes.length) ?? reply({ document, etag }, 201);
    }
    if (path === '/api/v1/upload-requests/recovery') {
      expect(init?.method).toBe('GET');
      return options.discover?.(init!.signal!) ?? reply({ requestId: null });
    }
    if (path.startsWith('/api/v1/upload-requests/')) {
      expect(init?.method).toBe('GET');
      const id = path.split('/').at(-1)!;
      statuses.push(id);
      if (!options.status) throw new Error('Unexpected status request');
      return options.status(id, init!.signal!);
    }
    if (path === '/api/v1/pending-transcripts?limit=50')
      return reply({ items: options.pending ? [options.pending] : [], nextCursor: null });
    if (options.pending && path === '/api/v1/documents/document-id/transcript')
      return reply({ present: false }, 200, { ETag: '"19"' });
    if (options.pending && path === `/api/v1/pending-transcripts/${options.pending.id}/assign`) {
      assignments.push({
        body: JSON.parse(String(init?.body)),
        headers: new Headers(init?.headers),
      });
      return reply({
        pending: { ...options.pending, status: 'matched' },
        document: { document, etag },
        warnings: [],
      });
    }
    if (path.endsWith('/page-count')) {
      expect(init?.method).toBe('PUT');
      const body = JSON.parse(String(init?.body)) as { pageCount: number };
      pageWrites.push({ body, etag: new Headers(init?.headers).get('If-Match') });
      if (options.pageStatus && options.pageStatus !== 200)
        return reply({ code: 'version_mismatch' }, options.pageStatus);
      document.pageCount = body.pageCount;
      etag = '"2"';
      return reply({ document, etag });
    }
    throw new Error(`Unexpected request ${path}`);
  });
  vi.stubGlobal('fetch', fetcher);
  const api = new ApiClient();
  const onSessionChanged = vi.fn();
  function mount(workspace = 'workspace', user = 'user') {
    return renderHook(() => usePersistentWorkspace(api, workspace, onSessionChanged, 0, user));
  }
  return { api, mount, writes, statuses, pageWrites, document, assignments };
}

it('importiert einzeln mit Workspace-Thema und liefert nur den lokalen Inhaltspfad', async () => {
  const test = setup();
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  expect(hook.result.current.documents[0].demoUrl).toBe('/api/v1/documents/document-id/content');
  await act(async () => {
    const result = await hook.result.current.importFiles([file()]);
    expect(result).toEqual({
      count: 1,
      errors: [],
      blocked: false,
      outcomes: [
        {
          name: 'first.pdf',
          status: 'success',
          requestId: expect.any(String),
          reason: undefined,
          documentId: 'document-id',
        },
      ],
    });
  });
  expect(test.writes).toHaveLength(1);
  expect(test.writes[0].requestId).toMatch(/^[0-9a-f-]{36}$/);
  expect(JSON.parse(String(test.writes[0].body.get('metadata')))).toEqual({
    title: 'first',
    kind: 'note',
    topicId: 'inbox',
  });
  expect(test.pageWrites).toEqual([{ body: { pageCount: 3, source: 'pdf_import' }, etag: '"1"' }]);
  expect(hook.result.current.documents[0].pages).toBe(3);
  expect(pendingUpload(scope)).toBeNull();
});

it('klärt HTTP 202 mit derselben Request-ID und speichert die Seitenzahl', async () => {
  let reads = 0;
  const test = setup({
    upload: pendingReply,
    status: (id) =>
      reply(statusReply(id, ++reads === 1 ? 'remote_known' : 'completed'), 200, {
        'Retry-After': '0',
      }),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    expect(await hook.result.current.importFiles([file()])).toEqual({
      count: 1,
      errors: [],
      blocked: false,
      outcomes: [
        {
          name: 'first.pdf',
          status: 'success',
          requestId: expect.any(String),
          reason: undefined,
          documentId: 'document-id',
        },
      ],
    });
  });
  expect(test.writes).toHaveLength(1);
  expect(test.statuses).toEqual([test.writes[0].requestId, test.writes[0].requestId]);
  expect(test.pageWrites).toHaveLength(1);
  expect(pendingUpload(scope)).toBeNull();
});

it('klärt eine verlorene erfolgreiche Antwort ohne erneuten Upload', async () => {
  const test = setup({
    upload: () => {
      throw new TypeError('Connection lost');
    },
    status: (id) => reply(statusReply(id, 'completed')),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    expect(await hook.result.current.importFiles([file()])).toEqual({
      count: 1,
      errors: [],
      blocked: false,
      outcomes: [
        {
          name: 'first.pdf',
          status: 'success',
          requestId: expect.any(String),
          reason: undefined,
          documentId: 'document-id',
        },
      ],
    });
  });
  expect(test.writes).toHaveLength(1);
  expect(test.statuses).toEqual([test.writes[0].requestId]);
  expect(test.pageWrites).toHaveLength(1);
});

it('behält unbekannte Uploads über Reload, ohne weitere Dateien zu versenden', async () => {
  let resolved = false;
  const test = setup({
    upload: pendingReply,
    status: (id) => reply(statusReply(id, resolved ? 'completed' : 'unknown')),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    const result = await hook.result.current.importFiles([file(), file('second.pdf')]);
    expect(result?.count).toBe(0);
    expect(result?.errors.join(' ')).toContain('weitere PDF-Dateien wurden nicht gestartet');
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
  });
  const id = test.writes[0].requestId;
  expect(test.writes).toHaveLength(1);
  expect(pendingUpload(scope)).toBe(id);
  expect(sessionStorage.getItem('minidocs-upload-recovery-v1')).not.toContain('first.pdf');
  hook.unmount();
  resolved = true;
  const reloaded = test.mount();
  await waitFor(() => expect(pendingUpload(scope)).toBeNull());
  await waitFor(() => expect(reloaded.result.current.ready).toBe(true));
  expect(test.statuses).toEqual([id, id]);
  expect(test.writes).toHaveLength(1);
  // No PDF bytes or page count survive the reload; the viewer remains a valid source.
  expect(test.pageWrites).toHaveLength(0);
});

it('wertet einen fehlenden Status nach Transportfehler nicht als Nichtversand', async () => {
  const test = setup({
    upload: () => {
      throw new TypeError('Connection lost');
    },
    status: () => reply({ code: 'operation_not_found' }, 404),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
  });
  expect(test.writes).toHaveLength(1);
  expect(pendingUpload(scope)).toBe(test.writes[0].requestId);
});

it.each(['upload_capacity_unavailable', 'upload_prerequisite_unavailable'])(
  'behaelt %s ueber einen Statusausfall und klaert erst mit bestaetigtem 404',
  async (code) => {
    let attempts = 0;
    const test = setup({
      upload: (_id, index) => (index === 1 ? reply({ code }, 503) : undefined),
      status: () =>
        ++attempts === 1
          ? reply({ code: 'dependency_unavailable' }, 503)
          : reply({ code: 'operation_not_found' }, 404),
    });
    const hook = test.mount();
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    await act(async () => {
      await hook.result.current.importFiles([file()]);
    });
    const original = test.writes[0].requestId;
    expect(pendingUpload(scope)).toBe(original);
    expect(test.writes).toHaveLength(1);
    hook.unmount();
    const reopened = test.mount();
    await waitFor(() => expect(pendingUpload(scope)).toBeNull());
    expect(test.writes).toHaveLength(1);
    await waitFor(() => expect(reopened.result.current.ready).toBe(true));
    await act(async () => {
      expect(await reopened.result.current.importFiles([file()])).toMatchObject({ count: 1 });
    });
    expect(test.writes).toHaveLength(2);
    expect(test.writes[1].requestId).not.toBe(original);
  },
);

it.each([
  [415, 'unsupported_media_type'],
  [409, 'state_conflict'],
] as const)(
  'behaelt den Nichtversandbeleg fuer %s %s nach Statusausfall',
  async (code, problem) => {
    let reads = 0;
    const test = setup({
      upload: (_id, index) => (index === 1 ? reply({ code: problem }, code) : undefined),
      status: () =>
        ++reads === 1
          ? reply({ code: 'dependency_unavailable' }, 503)
          : reply({ code: 'operation_not_found' }, 404),
    });
    const hook = test.mount();
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    await act(async () => {
      await hook.result.current.importFiles([file()]);
    });
    const id = test.writes[0].requestId;
    expect(pendingUpload(scope)).toBe(id);
    hook.unmount();
    const reopened = test.mount();
    await waitFor(() => expect(pendingUpload(scope)).toBeNull());
    expect(test.writes).toHaveLength(1);
    await waitFor(() => expect(reopened.result.current.ready).toBe(true));
    await act(async () => {
      expect(await reopened.result.current.importFiles([file()])).toMatchObject({ count: 1 });
    });
    expect(test.writes).toHaveLength(2);
    expect(test.writes[1].requestId).not.toBe(id);
  },
);

it.each([
  [400, 'validation_failed'],
  [409, 'operation_uncertain'],
] as const)('haelt %s %s auch nach sofortigem bestaetigtem 404 gesperrt', async (code, problem) => {
  const test = setup({
    upload: () => reply({ code: problem }, code),
    status: () => reply({ code: 'operation_not_found' }, 404),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    await hook.result.current.importFiles([file()]);
    await hook.result.current.importFiles([file()]);
  });
  expect(test.writes).toHaveLength(1);
  expect(pendingUpload(scope)).toBe(test.writes[0].requestId);
});

it.each([
  [415, 'unsupported_media_type'],
  [409, 'state_conflict'],
  [400, 'validation_failed'],
  [409, 'operation_uncertain'],
] as const)(
  'laesst beobachtete Vorgaenge bei %s %s nach Reload gesperrt',
  async (code, problem) => {
    let reads = 0;
    const test = setup({
      upload: () => reply({ code: problem }, code),
      status: (id) =>
        ++reads === 1
          ? reply(statusReply(id, 'remote_known'), 200, { 'Retry-After': '0' })
          : reads === 2
            ? reply({ code: 'dependency_unavailable' }, 503)
            : reply({ code: 'operation_not_found' }, 404),
    });
    const hook = test.mount();
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    await act(async () => {
      await hook.result.current.importFiles([file()]);
    });
    const id = test.writes[0].requestId;
    hook.unmount();
    const reopened = test.mount();
    await waitFor(() => expect(reopened.result.current.ready).toBe(true));
    await waitFor(() => expect(test.statuses.length).toBeGreaterThanOrEqual(3));
    expect(pendingUpload(scope)).toBe(id);
    expect(test.writes).toHaveLength(1);
  },
);

it('verwirft den Nichtversandbeleg beim beobachteten Vorgang auch nach Statusfehler und Reload', async () => {
  let attempts = 0;
  const test = setup({
    upload: () => reply({ code: 'upload_capacity_unavailable' }, 503),
    status: (id) =>
      ++attempts === 1
        ? reply(statusReply(id, 'remote_known'), 200, { 'Retry-After': '0' })
        : attempts === 2
          ? reply({ code: 'dependency_unavailable' }, 503)
          : reply({ code: 'operation_not_found' }, 404),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    await hook.result.current.importFiles([file()]);
  });
  const original = test.writes[0].requestId;
  expect(pendingUpload(scope)).toBe(original);
  hook.unmount();
  const reopened = test.mount();
  await waitFor(() => expect(reopened.result.current.ready).toBe(true));
  await waitFor(() => expect(test.statuses.length).toBeGreaterThanOrEqual(3));
  expect(pendingUpload(scope)).toBe(original);
  expect(test.writes).toHaveLength(1);
});

it.each(['generic503', 'lostResponse'])(
  'haelt %s nach Statusausfall und spaeterem bestaetigtem 404 gesperrt',
  async (mode) => {
    let reads = 0;
    const test = setup({
      upload: () => {
        if (mode === 'lostResponse') throw new TypeError('connection lost');
        return reply({ code: 'dependency_unavailable' }, 503);
      },
      status: () =>
        ++reads === 1
          ? reply({ code: 'dependency_unavailable' }, 503)
          : reply({ code: 'operation_not_found' }, 404),
    });
    const hook = test.mount();
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    await act(async () => {
      await hook.result.current.importFiles([file()]);
    });
    const original = test.writes[0].requestId;
    hook.unmount();
    const reopened = test.mount();
    await waitFor(() => expect(reopened.result.current.ready).toBe(true));
    await waitFor(() => expect(test.statuses.length).toBeGreaterThanOrEqual(2));
    expect(pendingUpload(scope)).toBe(original);
    expect(test.writes).toHaveLength(1);
  },
);

it('bewahrt einen alten Marker ohne Beleg bei bestaetigtem 404', async () => {
  const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  sessionStorage.setItem('minidocs-upload-recovery-v1', JSON.stringify({ scope, requestId: id }));
  const test = setup({ status: () => reply({ code: 'operation_not_found' }, 404) });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await waitFor(() => expect(test.statuses).toEqual([id]));
  expect(pendingUpload(scope)).toBe(id);
  expect(test.writes).toHaveLength(0);
});

it('gibt einen Beleg bei generischem 404 auch nach Reload nicht frei', async () => {
  const test = setup({
    upload: () => reply({ code: 'upload_capacity_unavailable' }, 503),
    status: () => reply({ code: 'request_failed' }, 404),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    await hook.result.current.importFiles([file()]);
  });
  const id = test.writes[0].requestId;
  hook.unmount();
  const reopened = test.mount();
  await waitFor(() => expect(reopened.result.current.ready).toBe(true));
  await waitFor(() => expect(test.statuses.length).toBeGreaterThanOrEqual(2));
  expect(pendingUpload(scope)).toBe(id);
  expect(test.writes).toHaveLength(1);
});

it('bindet Belege an Scope und Request und laesst beobachtete Vorgänge nicht wieder freigeben', () => {
  const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const other = uploadScope('other-user', 'other-workspace');
  rememberUpload(scope, id);
  markNotSent(other, id);
  markNotSent(scope, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
  expect(hasNotSentEvidence(scope, id)).toBe(false);
  markNotSent(scope, id);
  expect(hasNotSentEvidence(scope, id)).toBe(true);
  markObserved(scope, id);
  markNotSent(scope, id);
  expect(hasNotSentEvidence(scope, id)).toBe(false);
  expect(hasNotSentEvidence(other, id)).toBe(false);
  clearUploadRecovery();
  markNotSent(scope, id);
  expect(pendingUpload(scope)).toBeNull();
});

it('verwendet ein erschoepftes Pollingbudget nicht als bestaetigtes 404', async () => {
  const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  rememberUpload(scope, id);
  markNotSent(scope, id);
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  expect(await inspectUpload(new ApiClient(), id, new AbortController().signal, '31')).toBeNull();
  expect(hasNotSentEvidence(scope, id)).toBe(true);
  expect(pendingUpload(scope)).toBe(id);
  expect(fetcher).not.toHaveBeenCalled();
});

it.each(['upload_capacity_unavailable', 'upload_prerequisite_unavailable'])(
  'gibt nach %s und fehlender Operation nur den lokalen Import frei',
  async (code) => {
    const test = setup({
      upload: (_id, index) => (index === 1 ? reply({ code }, 503) : undefined),
      status: () => reply({ code: 'operation_not_found' }, 404),
    });
    const hook = test.mount();
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    await act(async () => {
      const result = await hook.result.current.importFiles([file(), file('second.pdf')]);
      expect(result?.count).toBe(0);
      expect(result?.errors.join(' ')).toContain('nicht gestartet');
      expect(test.writes).toHaveLength(1);
      expect(pendingUpload(scope)).toBeNull();
      expect(await hook.result.current.importFiles([file()])).toEqual({
        count: 1,
        errors: [],
        blocked: false,
        outcomes: [
          {
            name: 'first.pdf',
            status: 'success',
            requestId: expect.any(String),
            reason: undefined,
            documentId: 'document-id',
          },
        ],
      });
    });
    expect(test.writes).toHaveLength(2);
    expect(test.statuses).toEqual([test.writes[0].requestId]);
    expect(test.writes[0].requestId).not.toBe(test.writes[1].requestId);
    expect(pendingUpload(scope)).toBeNull();
  },
);

it('behaelt die Korrelation bei generischem 503 ohne Operation', async () => {
  const test = setup({
    upload: () => reply({ code: 'dependency_unavailable' }, 503),
    status: () => reply({ code: 'operation_not_found' }, 404),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
  });
  expect(test.writes).toHaveLength(1);
  expect(pendingUpload(scope)).toBe(test.writes[0].requestId);
});

it('gibt einen generischen 503 nur bei terminalem fehlgeschlagenem Vorgang frei', async () => {
  const test = setup({
    upload: (_id, index) =>
      index === 1 ? reply({ code: 'dependency_unavailable' }, 503) : undefined,
    status: (id) => reply(statusReply(id, 'failed')),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    const result = await hook.result.current.importFiles([file()]);
    expect(result?.count).toBe(0);
    expect(result?.errors.join(' ')).toContain('nicht versandt');
    expect(pendingUpload(scope)).toBeNull();
    expect(await hook.result.current.importFiles([file()])).toEqual({
      count: 1,
      errors: [],
      blocked: false,
      outcomes: [
        {
          name: 'first.pdf',
          status: 'success',
          requestId: expect.any(String),
          reason: undefined,
          documentId: 'document-id',
        },
      ],
    });
  });
  expect(test.writes).toHaveLength(2);
  expect(test.writes[0].requestId).not.toBe(test.writes[1].requestId);
});

it('behaelt die Korrelation bei bereits beobachteter Operation trotz spaeterem 404', async () => {
  let reads = 0;
  const test = setup({
    upload: () => reply({ code: 'upload_capacity_unavailable' }, 503),
    status: (id) =>
      ++reads === 1
        ? reply(statusReply(id, 'remote_known'), 200, { 'Retry-After': '0' })
        : reply({ code: 'operation_not_found' }, 404),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
  });
  expect(test.writes).toHaveLength(1);
  expect(test.statuses).toEqual([test.writes[0].requestId, test.writes[0].requestId]);
  expect(pendingUpload(scope)).toBe(test.writes[0].requestId);
});

it('vertraut bei Kapazitaetsablehnung keinem generischen 404', async () => {
  const test = setup({
    upload: () => reply({ code: 'upload_capacity_unavailable' }, 503),
    status: () => reply({ code: 'request_failed' }, 404),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
  });
  expect(test.writes).toHaveLength(1);
  expect(pendingUpload(scope)).toBe(test.writes[0].requestId);
});

it('setzt eine Mehrfachauswahl nach belegtem Nichtversand mit neuer Request-ID fort', async () => {
  const test = setup({
    upload: (id, index) => (index === 1 ? pendingReply(id) : undefined),
    status: (id) => reply(statusReply(id, 'failed')),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    const result = await hook.result.current.importFiles([file(), file('second.pdf')]);
    expect(result?.count).toBe(1);
    expect(result?.errors.join(' ')).toContain('nicht versandt');
  });
  expect(test.writes).toHaveLength(2);
  expect(test.writes[0].requestId).not.toBe(test.writes[1].requestId);
  expect(pendingUpload(scope)).toBeNull();
});

it('meldet einen belegten lokalen Konflikt und erlaubt eine neue Anfrage', async () => {
  const test = setup({
    upload: (_id, index) => (index === 1 ? reply({ code: 'state_conflict' }, 409) : undefined),
    status: () => reply({ code: 'operation_not_found' }, 404),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
    expect(pendingUpload(scope)).toBeNull();
    expect(await hook.result.current.importFiles([file()])).toEqual({
      count: 1,
      errors: [],
      blocked: false,
      outcomes: [
        {
          name: 'first.pdf',
          status: 'success',
          requestId: expect.any(String),
          reason: undefined,
          documentId: 'document-id',
        },
      ],
    });
  });
  expect(test.writes).toHaveLength(2);
  expect(test.writes[0].requestId).not.toBe(test.writes[1].requestId);
});

it('verarbeitet keine übergroße PDF vor der Größenprüfung', async () => {
  const test = setup();
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  const oversized = file();
  Object.defineProperty(oversized, 'size', { value: 25 * 1024 * 1024 + 1 });
  await act(async () => {
    const result = await hook.result.current.importFiles([oversized]);
    expect(result?.count).toBe(0);
    expect(result?.errors.join(' ')).toContain('25 MiB');
  });
  expect(importPdfs).not.toHaveBeenCalled();
  expect(test.writes).toHaveLength(0);
});

it('meldet einen Seitenzahlkonflikt ohne Wiederholung des erfolgreichen Uploads', async () => {
  const test = setup({ pageStatus: 412 });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    const result = await hook.result.current.importFiles([file()]);
    expect(result?.count).toBe(1);
    expect(result?.errors.join(' ')).toContain('Seitenzahl nicht gespeichert');
  });
  expect(test.writes).toHaveLength(1);
  expect(test.pageWrites).toHaveLength(1);
  expect(pendingUpload(scope)).toBeNull();
});

it('bricht die Statusabfrage beim Verlassen des Workspace ab', async () => {
  let statusSignal: AbortSignal | undefined;
  const test = setup({
    upload: pendingReply,
    status: (_id, signal) => {
      statusSignal = signal;
      return new Promise<Response>((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    },
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  let task: ReturnType<typeof hook.result.current.importFiles> | undefined;
  act(() => {
    task = hook.result.current.importFiles([file()]);
  });
  await waitFor(() => expect(statusSignal).toBeDefined());
  test.api.reset();
  expect(statusSignal?.aborted).toBe(true);
  await act(async () => {
    await task;
  });
  hook.unmount();
  expect(test.writes).toHaveLength(1);
  const switched = test.mount('other-workspace', 'other-user');
  await waitFor(() => expect(switched.result.current.ready).toBe(true));
  expect(test.statuses).toHaveLength(1);
});

it('speichert eine noch fehlende Seitenzahl aus dem vorhandenen Viewer-Pfad', async () => {
  const test = setup();
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  act(() => hook.result.current.updatePages('document-id', 3));
  await waitFor(() => expect(hook.result.current.documents[0].pages).toBe(3));
  expect(test.pageWrites).toEqual([{ body: { pageCount: 3, source: 'viewer' }, etag: '"1"' }]);
  expect(test.writes).toHaveLength(0);
});

it('findet einen ungeklärten Upload ohne lokalen Marker und wiederholt keinen POST', async () => {
  const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  let candidate: string | null = id;
  let resolved = false;
  const test = setup({
    discover: () => reply({ requestId: candidate }),
    status: (requestId) => {
      expect(requestId).toBe(id);
      if (resolved) candidate = null;
      return reply(statusReply(id, resolved ? 'completed' : 'unknown'));
    },
  });
  const hook = test.mount();
  await waitFor(() => expect(pendingUpload(scope)).toBe(id));
  await waitFor(() => expect(test.statuses).toEqual([id]));
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
  });
  expect(test.writes).toHaveLength(0);
  hook.unmount();
  clearUploadRecovery();
  expect(pendingUpload(scope)).toBeNull();
  resolved = true;
  const reopened = test.mount();
  await waitFor(() => expect(test.statuses).toEqual([id, id]));
  await waitFor(() => expect(pendingUpload(scope)).toBeNull());
  await waitFor(() => expect(reopened.result.current.ready).toBe(true));
  expect(test.writes).toHaveLength(0);
  expect(test.pageWrites).toHaveLength(0);
});

it('verhindert einen Import bei fehlgeschlagener serverseitiger Wiederauffindbarkeit', async () => {
  let unavailable = true;
  const test = setup({
    discover: () =>
      unavailable ? reply({ code: 'dependency_unavailable' }, 503) : reply({ requestId: null }),
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    expect(await hook.result.current.importFiles([file()])).toMatchObject({ count: 0 });
  });
  expect(test.writes).toHaveLength(0);
  expect(pendingUpload(scope)).toBeNull();
  unavailable = false;
  await act(async () => {
    await hook.result.current.reload();
    expect(await hook.result.current.importFiles([file()])).toEqual({
      count: 1,
      errors: [],
      blocked: false,
      outcomes: [
        {
          name: 'first.pdf',
          status: 'success',
          requestId: expect.any(String),
          reason: undefined,
          documentId: 'document-id',
        },
      ],
    });
  });
  expect(test.writes).toHaveLength(1);
});

it('verwirft eine verspätete Discovery-Antwort aus einer beendeten Sitzung', async () => {
  const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  let complete: ((response: Response) => void) | undefined;
  const test = setup({
    discover: () =>
      new Promise<Response>((resolve) => {
        complete = resolve;
      }),
  });
  const hook = test.mount();
  await waitFor(() => expect(complete).toBeDefined());
  test.api.reset();
  hook.unmount();
  clearUploadRecovery();
  await act(async () => complete!(reply({ requestId: id })));
  expect(pendingUpload(scope)).toBeNull();
  expect(test.statuses).toHaveLength(0);
  expect(test.writes).toHaveLength(0);
});

it('meldet unbestätigten Remote-Upload und startet weder Folge-PDF noch Transkriptwrite', async () => {
  const test = setup({
    upload: (id) => pendingReply(id),
    status: (id) => reply(statusReply(id, 'unknown')),
  });
  const { container } = render(
    <PersistentApp
      api={test.api}
      userId="user"
      workspaceId="workspace"
      revalidation={0}
      actions={null}
      onSessionChanged={vi.fn()}
    />,
  );
  await screen.findByRole('button', { name: 'Hochladen' });
  const source = '# first.pdf\n## Seite 1\nText';
  const transcript = new File([source], 'bericht.txt');
  Object.defineProperty(transcript, 'arrayBuffer', {
    value: async () => new TextEncoder().encode(source).buffer,
  });
  fireEvent.change(container.querySelector<HTMLInputElement>('input[type=file]')!, {
    target: { files: [file(), file('second.pdf'), transcript] },
  });
  fireEvent.click(await screen.findByText(/^Details \(/));
  const report = await screen.findByRole('list', { name: 'Importergebnisse' });
  expect(report).toHaveTextContent(/first.pdf · Unbestätigt/);
  expect(report).not.toHaveTextContent(test.writes[0].requestId);
  fireEvent.click(screen.getByText('Technische Diagnose'));
  expect(screen.getByText(test.writes[0].requestId)).toBeVisible();
  expect(report).toHaveTextContent(/second.pdf · Nicht gestartet/);
  expect(report).toHaveTextContent(/bericht.txt · Nicht gestartet/);
  expect(test.writes).toHaveLength(1);
  expect(
    vi
      .mocked(fetch)
      .mock.calls.some(
        ([path, init]) => String(path).endsWith('/pending-transcripts') && init?.method === 'POST',
      ),
  ).toBe(false);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('behält beim Abbruch eine bestätigte PDF und startet keine weitere Datei', async () => {
  const stop = new AbortController();
  const test = setup({
    upload: (_id, index) => {
      if (index === 1) stop.abort();
      return undefined;
    },
  });
  const hook = test.mount();
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => {
    const result = await hook.result.current.importFiles([file(), file('second.pdf')], stop.signal);
    expect(result?.outcomes).toMatchObject([
      { name: 'first.pdf', status: 'warning', requestId: test.writes[0].requestId },
      { name: 'second.pdf', status: 'aborted' },
    ]);
    expect(result?.count).toBe(1);
  });
  expect(test.writes).toHaveLength(1);
  expect(test.pageWrites).toHaveLength(0);
});

it('ordnet ein früher vorgemerktes Transkript nach einem separaten PDF-Import zu', async () => {
  const test = setup({
    pending: {
      id: 'pending-older',
      fileName: 'first.pdf',
      sourceName: 'Quelle.md',
      meta: { date: null, title: null, topic: null, tags: null },
      status: 'pending',
      importedAt: '2026-12-01T00:00:00Z',
      candidateDocumentIds: ['document-id'],
      etag: '"7"',
    },
  });
  const { container } = render(
    <PersistentApp
      api={test.api}
      userId="user"
      workspaceId="workspace"
      revalidation={0}
      actions={null}
      onSessionChanged={vi.fn()}
    />,
  );
  await screen.findByRole('button', { name: 'Hochladen' });
  fireEvent.change(container.querySelector<HTMLInputElement>('input[type=file]')!, {
    target: { files: [file()] },
  });
  await screen.findByText(/1 PDF importiert · 1 Transkript zugeordnet · 0 offene Zuordnungen/);
  expect(test.writes).toHaveLength(1);
  expect(test.assignments).toHaveLength(1);
  expect(test.assignments[0].body).toEqual({
    documentId: 'document-id',
    conflictAction: 'only_unique',
  });
  expect(test.assignments[0].headers.get('If-Match')).toBe('"7"');
  expect(test.assignments[0].headers.get('X-Transcript-If-Match')).toBe('"19"');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
