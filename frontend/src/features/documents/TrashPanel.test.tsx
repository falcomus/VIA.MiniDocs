import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiClient } from '../auth/api';
import { TrashPanel } from './TrashPanel';
import { pendingDeletes, rememberDelete } from './trashRecovery';
import { PersistentApp } from './PersistentApp';

const id = 'c0bf4783-9410-42dd-9b41-4a14af1b71d2';
const scope = '["user","workspace"]';
const item = { document: { id, title: 'Testdokument', availability: 'available' }, etag: '"1"' };

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

it('verlangt eine ausdrückliche Bestätigung und speichert den Löschbeleg vor dem Versand', async () => {
  const methods: string[] = [];
  const changed = vi.fn(async () => {});
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
      if (init?.method === 'DELETE') {
        methods.push('DELETE');
        expect(pendingDeletes(scope)).toHaveLength(1);
        throw new TypeError('connection lost');
      }
      return Response.json({ items: [item], nextCursor: null });
    }),
  );
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={changed}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  fireEvent.click(await screen.findByRole('checkbox', { name: /Testdokument/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Endgültig löschen' }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'Abbrechen' })).toHaveFocus();
  expect(dialog).toHaveAccessibleDescription(/Das ausgewählte Dokument wird dauerhaft gelöscht/);
  expect(methods).toEqual([]);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Abbrechen' }));
  expect(methods).toEqual([]);
  expect(screen.getByRole('button', { name: 'Endgültig löschen' })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Endgültig löschen' }));
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Endgültig löschen' }),
  );
  await waitFor(() => expect(methods).toEqual(['DELETE']));
  await screen.findByText(/nicht bestätigt/);
  await waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
  expect(pendingDeletes(scope)).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Wiederherstellen' }));
  expect(screen.getByRole('button', { name: 'Wiederherstellen' })).toBeDisabled();
  expect(methods).toEqual(['DELETE']);
});

it('stellt ausgewählte Dokumente mit dem angezeigten ETag wieder her', async () => {
  const requests: { method: string; etag: string | null }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
      if (init?.method === 'POST') {
        requests.push({ method: init.method, etag: new Headers(init.headers).get('If-Match') });
        return Response.json(item);
      }
      return Response.json({ items: [item], nextCursor: null });
    }),
  );
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  fireEvent.click(await screen.findByRole('checkbox', { name: /Testdokument/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Wiederherstellen' }));
  await waitFor(() => expect(requests).toEqual([{ method: 'POST', etag: '"1"' }]));
});

it('behält eine ungeklärte Korrelation bei Status-404 und sendet kein zweites DELETE', async () => {
  rememberDelete(scope, id, '9a1f3782-9497-4ab1-ad98-bb75d74355f5');
  const methods: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      methods.push(init?.method ?? 'GET');
      if (path.includes('/operations/'))
        return Response.json({ code: 'operation_not_found' }, { status: 404 });
      return Response.json({ items: [item], nextCursor: null });
    }),
  );
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  fireEvent.click(await screen.findByRole('checkbox', { name: /Testdokument/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Löschstatus prüfen' }));
  await screen.findByText(/nicht bestätigt/);
  expect(pendingDeletes(scope)).toHaveLength(1);
  expect(methods).not.toContain('DELETE');
});

it('meldet Teilfehler bei Mehrfachwiederherstellung und wiederholt keinen Konflikt', async () => {
  const secondId = 'c0bf4783-9410-42dd-9b41-4a14af1b71d3';
  const rows = [
    item,
    { document: { ...item.document, id: secondId, title: 'Zweites Dokument' }, etag: '"2"' },
  ];
  const requests: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
      if (init?.method === 'POST') {
        requests.push(path);
        return path.includes(secondId)
          ? Response.json({ code: 'version_mismatch' }, { status: 412 })
          : Response.json(item);
      }
      return Response.json({ items: rows, nextCursor: null });
    }),
  );
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  await screen.findByRole('checkbox', { name: /Testdokument/ });
  fireEvent.click(screen.getByRole('button', { name: 'Alle auswählen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Wiederherstellen' }));
  await screen.findByText(/1 nicht bestätigt/);
  expect(requests).toEqual([`/api/v1/trash/${id}/restore`, `/api/v1/trash/${secondId}/restore`]);
});

it('sperrt Wiederherstellung und erneutes Löschen bei bereits laufendem Löschvorgang', async () => {
  const requests: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      requests.push(`${init?.method ?? 'GET'} ${path}`);
      return Response.json({
        items: [{ ...item, document: { ...item.document, availability: 'delete_pending' } }],
        nextCursor: null,
      });
    }),
  );
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  fireEvent.click(await screen.findByRole('checkbox', { name: /Testdokument/ }));
  expect(screen.getByRole('button', { name: 'Wiederherstellen' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Endgültig löschen' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Löschstatus prüfen' })).toBeEnabled();
  expect(requests.every((request) => request.startsWith('GET '))).toBe(true);
});

it.each([99, 100, 101])(
  'begrenzt die Bestätigung bei %i ausgewählten Dokumenten',
  async (count) => {
    const rows = Array.from({ length: count }, (_, index) => ({
      document: {
        ...item.document,
        id: `c0bf4783-9410-42dd-9b41-${index.toString(16).padStart(12, '0')}`,
        title: `Dokument ${index}`,
      },
      etag: '"1"',
    }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ items: rows, nextCursor: null })),
    );
    render(
      <TrashPanel
        api={new ApiClient()}
        scope={scope}
        onClose={vi.fn()}
        onChanged={async () => {}}
        onSessionChanged={vi.fn()}
        onConfirmChange={vi.fn()}
      />,
    );
    await screen.findByRole('checkbox', { name: 'Dokument 0' });
    fireEvent.click(screen.getByRole('button', { name: 'Alle auswählen' }));
    const button = screen.getByRole('button', { name: 'Endgültig löschen' });
    if (count > 100) {
      expect(button).toBeDisabled();
      expect(screen.getByText(/höchstens 100/)).toBeVisible();
      fireEvent.click(button);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    } else {
      expect(button).toBeEnabled();
      fireEvent.click(button);
      expect(screen.getByRole('dialog')).toBeVisible();
    }
  },
);

it('zeigt bei gemischter Auswahl den ausführbaren Umfang und ungeklärten Status', async () => {
  const blockedId = 'c0bf4783-9410-42dd-9b41-4a14af1b71d3';
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) =>
      path.endsWith('/delete-status')
        ? Response.json({ state: 'delete_unknown', operationId: id })
        : Response.json({
            items: [
              item,
              {
                document: {
                  ...item.document,
                  id: blockedId,
                  title: 'Blockiert',
                  availability: 'delete_pending',
                },
                etag: '"2"',
              },
            ],
            nextCursor: null,
          }),
    ),
  );
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  await screen.findByText('Löschung ungeklärt');
  fireEvent.click(screen.getByRole('button', { name: 'Alle auswählen' }));
  expect(screen.getByText(/1 von 2.*wiederhergestellt/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Wiederherstellen' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Endgültig löschen' })).toBeEnabled();
});

it('sperrt das Verlassen während Wiederherstellung und gleicht danach die Dokumente ab', async () => {
  let release: ((response: Response) => void) | undefined;
  const delayed = new Promise<Response>((resolve) => {
    release = resolve;
  });
  const changed = vi.fn(async () => {});
  const closed = vi.fn();
  const busy = vi.fn();
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
    if (init?.method === 'POST') return delayed;
    return Response.json({ items: [item], nextCursor: null });
  });
  vi.stubGlobal('fetch', fetcher);
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={closed}
      onChanged={changed}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
      onBusyChange={busy}
    />,
  );
  fireEvent.click(await screen.findByRole('checkbox', { name: /Testdokument/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Wiederherstellen' }));
  await waitFor(() =>
    expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true),
  );
  expect(screen.getByRole('button', { name: 'Zurück zu Dokumenten' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Zurück zu Dokumenten' }));
  expect(closed).not.toHaveBeenCalled();
  expect(busy).toHaveBeenCalledWith(true);
  await act(async () => {
    release!(Response.json(item));
  });
  await waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
  expect(busy).toHaveBeenLastCalledWith(false);
  expect(screen.getByRole('button', { name: 'Zurück zu Dokumenten' })).toBeEnabled();
});

it('veranlasst nach möglichem Versand auch bei Unmount einen Abgleich derselben Sitzung', async () => {
  let release: ((response: Response) => void) | undefined;
  const delayed = new Promise<Response>((resolve) => {
    release = resolve;
  });
  const changed = vi.fn(async () => {});
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
    if (init?.method === 'POST') return delayed;
    return Response.json({ items: [item], nextCursor: null });
  });
  vi.stubGlobal('fetch', fetcher);
  const view = render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={changed}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  fireEvent.click(await screen.findByRole('checkbox', { name: /Testdokument/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Wiederherstellen' }));
  await waitFor(() =>
    expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true),
  );
  view.unmount();
  await act(async () => {
    release!(Response.json(item));
  });
  expect(changed).toHaveBeenCalledTimes(1);
});

it('stößt nach einem Sitzungswechsel keinen Abgleich für die alte Sitzung an', async () => {
  let release: ((response: Response) => void) | undefined;
  const delayed = new Promise<Response>((resolve) => {
    release = resolve;
  });
  const changed = vi.fn(async () => {});
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
    if (init?.method === 'POST') return delayed;
    return Response.json({ items: [item], nextCursor: null });
  });
  vi.stubGlobal('fetch', fetcher);
  const api = new ApiClient();
  render(
    <TrashPanel
      api={api}
      scope={scope}
      onClose={vi.fn()}
      onChanged={changed}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  fireEvent.click(await screen.findByRole('checkbox', { name: /Testdokument/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Wiederherstellen' }));
  await waitFor(() =>
    expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true),
  );
  api.reset();
  await act(async () => {
    release!(Response.json(item));
  });
  expect(changed).not.toHaveBeenCalled();
});

it('verhindert Themennavigation während Restore und zeigt nach Abgleich das wiederhergestellte Dokument', async () => {
  let release: ((response: Response) => void) | undefined;
  const delayed = new Promise<Response>((resolve) => {
    release = resolve;
  });
  let restored = false;
  const document = {
    ...item.document,
    topicId: 'inbox',
    fileName: 'Test.pdf',
    kind: 'note',
    documentDate: null,
    tagIds: [],
    pageCount: 1,
    deletedAt: null,
    transcriptStatus: 'missing',
  };
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/v1/antiforgery') return Response.json({ requestToken: 'csrf' });
    if (path === '/api/v1/topics')
      return Response.json([
        {
          topic: { id: 'inbox', name: 'Nicht zugeordnet', parentId: null, isSystem: true },
          etag: '"1"',
        },
      ]);
    if (path === '/api/v1/tags') return Response.json({ items: [], nextCursor: null });
    if (path === '/api/v1/upload-requests/recovery') return Response.json({ requestId: null });
    if (path === '/api/v1/documents')
      return Response.json({
        items: restored ? [{ document, etag: '"2"' }] : [],
        nextCursor: null,
      });
    if (path === '/api/v1/trash')
      return Response.json({ items: restored ? [] : [item], nextCursor: null });
    if (init?.method === 'POST' && path.endsWith('/restore')) {
      const response = await delayed;
      restored = true;
      return response;
    }
    throw new Error(`Unexpected request ${path}`);
  });
  vi.stubGlobal('fetch', fetcher);
  render(
    <PersistentApp
      api={new ApiClient()}
      userId="user"
      workspaceId="workspace"
      revalidation={0}
      onSessionChanged={vi.fn()}
      actions={null}
    />,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Papierkorb' }));
  fireEvent.click(await screen.findByRole('checkbox', { name: /Testdokument/ }));
  expect(screen.getByRole('button', { name: 'Papierkorb' })).toHaveAccessibleDescription(
    '1 Dokument im Papierkorb',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Wiederherstellen' }));
  await waitFor(() =>
    expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true),
  );
  const topicButton =
    globalThis.document.querySelector<HTMLButtonElement>('[data-topic-id="inbox"]');
  expect(topicButton).not.toBeNull();
  expect(topicButton!.closest('[inert]')).not.toBeNull();
  fireEvent.click(topicButton!);
  expect(screen.getByRole('region', { name: 'Papierkorb' })).toBeVisible();
  await act(async () => {
    release!(Response.json({ document, etag: '"2"' }));
  });
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Zurück zu Dokumenten' })).toBeEnabled(),
  );
  expect(screen.getByRole('button', { name: 'Papierkorb' })).toHaveAccessibleDescription(
    '0 Dokumente im Papierkorb',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Nicht zugeordnet' }));
  expect(await screen.findByText('Testdokument')).toBeVisible();
});

it('ermittelt den Löschstatus ohne tablokale Request-ID nur für betroffene Dokumente', async () => {
  const secondId = 'c0bf4783-9410-42dd-9b41-4a14af1b71d3';
  const requests: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      requests.push(path);
      if (path.endsWith('/delete-status'))
        return Response.json({ state: 'delete_in_flight', operationId: id });
      return Response.json({
        items: [
          { ...item, document: { ...item.document, availability: 'delete_pending' } },
          { ...item, document: { ...item.document, id: secondId, title: 'Regulär' } },
        ],
        nextCursor: null,
      });
    }),
  );
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  await screen.findByText(/Löschung läuft/);
  expect(requests.filter((path) => path.endsWith('/delete-status'))).toEqual([
    `/api/v1/trash/${id}/delete-status`,
  ]);
  expect(pendingDeletes(scope)).toEqual([]);
});

it('verwirft eine verspätete Statusantwort nach Wechsel der Sitzung', async () => {
  let release: ((response: Response) => void) | undefined;
  const delayed = new Promise<Response>((resolve) => {
    release = resolve;
  });
  const fetcher = vi.fn(async (path: string) => {
    if (path.endsWith('/delete-status')) return delayed;
    return Response.json({
      items: [{ ...item, document: { ...item.document, availability: 'delete_pending' } }],
      nextCursor: null,
    });
  });
  vi.stubGlobal('fetch', fetcher);
  const api = new ApiClient();
  render(
    <TrashPanel
      api={api}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  await waitFor(() =>
    expect(fetcher.mock.calls.some(([path]) => path.endsWith('/delete-status'))).toBe(true),
  );
  api.reset();
  await act(async () => {
    release!(Response.json({ state: 'delete_in_flight', operationId: id }));
  });
  expect(screen.queryByText(/Löschung läuft/)).not.toBeInTheDocument();
  expect(screen.queryByText('Testdokument')).not.toBeInTheDocument();
});

it('löscht mehrere Dokumente einzeln und meldet unbestätigte Teilergebnisse', async () => {
  const secondId = 'c0bf4783-9410-42dd-9b41-4a14af1b71d3';
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path.endsWith('/antiforgery')) return Response.json({ requestToken: 'csrf' });
      if (init?.method === 'DELETE') {
        calls.push(path);
        return path.endsWith(secondId)
          ? Response.json({ code: 'dependency_unavailable' }, { status: 503 })
          : Response.json(
              { id, kind: 'delete', state: 'completed', updatedAt: '2026-01-01T00:00:00Z' },
              { status: 202 },
            );
      }
      return Response.json({
        items: [
          item,
          { document: { ...item.document, id: secondId, title: 'Zweites Dokument' }, etag: '"2"' },
        ],
        nextCursor: null,
      });
    }),
  );
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  await screen.findByRole('checkbox', { name: /Testdokument/ });
  fireEvent.click(screen.getByRole('button', { name: 'Alle auswählen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Endgültig löschen' }));
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Endgültig löschen' }),
  );
  await screen.findByText(/1 nicht bestätigt/);
  expect(calls).toEqual([`/api/v1/trash/${id}`, `/api/v1/trash/${secondId}`]);
  expect(pendingDeletes(scope)).toHaveLength(1);
  expect(pendingDeletes(scope)[0].documentId).toBe(secondId);
});

it('zählt nur bestätigte Dokumente, nicht verwaiste Löschbelege', async () => {
  const recoveryId = 'c0bf4783-9410-42dd-9b41-4a14af1b71d3';
  rememberDelete(scope, recoveryId, '9a1f3782-9497-4ab1-ad98-bb75d74355f5');
  const onCountChange = vi.fn();
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ items: [item], nextCursor: null })));
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onCountChange={onCountChange}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  await screen.findByText(/1 ungeklärter Löschvorgang ohne Dokument/);
  expect(onCountChange).toHaveBeenLastCalledWith(1);
  fireEvent.click(screen.getByRole('button', { name: 'Alle auswählen' }));
  expect(screen.getByText(/1 Dokument im Papierkorb · 2 ausgewählt/)).toBeVisible();
  expect(screen.getByText(/1 von 2.*wiederhergestellt/)).toBeVisible();
});

it('verwirft doppelte IDs in der Seitenfolge und meldet keinen falschen Zähler', async () => {
  const onCountChange = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) =>
      Response.json({ items: [item], nextCursor: path.includes('?cursor=') ? null : 'next' }),
    ),
  );
  render(
    <TrashPanel
      api={new ApiClient()}
      scope={scope}
      onClose={vi.fn()}
      onChanged={async () => {}}
      onCountChange={onCountChange}
      onSessionChanged={vi.fn()}
      onConfirmChange={vi.fn()}
    />,
  );
  await screen.findByText('Papierkorb konnte nicht geladen werden.');
  expect(onCountChange).toHaveBeenLastCalledWith(null);
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Wiederherstellen' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Neu laden' })).toBeEnabled();
});
