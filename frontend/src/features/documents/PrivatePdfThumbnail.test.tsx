import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DemoPreview } from './DocumentSummary';
import { PrivatePreviewSession } from './privatePreviewSession';
import type { DocumentSummary } from './document.types';

const document: DocumentSummary = {
  id: 'example-id',
  title: 'PDF',
  topicId: 'topic',
  date: null,
  pages: null,
  kind: 'Notiz',
  metadataOnly: true,
  demoUrl: '/api/v1/documents/example-id/content',
};

const pending = (seconds = '1') =>
  new Response('{}', { status: 202, headers: { 'Retry-After': seconds } });
const png = () =>
  new Response(new Uint8Array([137, 80, 78, 71]), { headers: { 'Content-Type': 'image/png' } });
const label = 'PDF-Vorschau, erste Seite';
const fallback = 'Vorschau nicht verfügbar';

function setup() {
  vi.useFakeTimers();
  vi.stubGlobal('IntersectionObserver', undefined);
  const fetcher = vi.fn<(path: string, init?: RequestInit) => Promise<Response>>();
  const create = vi.fn(() => 'blob:private-preview');
  const revoke = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  vi.stubGlobal(
    'URL',
    Object.assign(class extends URL {}, { createObjectURL: create, revokeObjectURL: revoke }),
  );
  return { fetcher, create, revoke };
}

async function tick(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('verwendet die private Vorschau und zeigt bei fehlender PNG-Antwort den vorhandenen Fallback', async () => {
  const { fetcher } = setup();
  fetcher.mockResolvedValueOnce(png());
  render(<DemoPreview document={document} />);
  await tick();
  expect(fetcher).toHaveBeenCalledWith(
    '/api/v1/documents/example-id/preview',
    expect.objectContaining({ credentials: 'same-origin', cache: 'no-store', redirect: 'error' }),
  );
  const image = screen.getByAltText(label);
  expect(image).toHaveAttribute('src', 'blob:private-preview');
  fireEvent.error(image);
  expect(screen.getByText(fallback)).toBeInTheDocument();
});

it('zeigt eine verzögerte PNG ohne Remount und respektiert Retry-After', async () => {
  const { fetcher, revoke } = setup();
  fetcher.mockResolvedValueOnce(pending()).mockResolvedValueOnce(png());
  const view = render(<DemoPreview document={document} />);
  await tick();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Vorschau wird geladen …')).toBeInTheDocument();
  await tick(999);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await tick(1);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(screen.getByAltText(label)).toHaveAttribute('src', 'blob:private-preview');
  view.unmount();
  expect(revoke).toHaveBeenCalledWith('blob:private-preview');
});

it('beendet die Abfrage bei terminalem Fehler nach Pending', async () => {
  const { fetcher } = setup();
  fetcher
    .mockResolvedValueOnce(pending())
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  render(<DemoPreview document={document} />);
  await tick();
  await tick(1000);
  expect(screen.getByText(fallback)).toBeInTheDocument();
  await tick(60000);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it.each([401, 403])('wiederholt keine private Vorschau bei HTTP %s', async (status) => {
  const { fetcher, create } = setup();
  fetcher.mockResolvedValueOnce(new Response(null, { status }));
  render(<DemoPreview document={document} />);
  await tick();
  await tick(60000);
  expect(screen.getByText(fallback)).toBeInTheDocument();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(create).not.toHaveBeenCalled();
});

it('begrenzt wiederholte Pending-Antworten auf vier Abrufe', async () => {
  const { fetcher } = setup();
  fetcher.mockImplementation(async () => pending());
  render(<DemoPreview document={document} />);
  await tick();
  await tick(60000);
  expect(fetcher).toHaveBeenCalledTimes(4);
  expect(screen.getByText(fallback)).toBeInTheDocument();
});

it('bricht den alten Abruf bei Dokumentwechsel ab und ignoriert dessen späte Antwort', async () => {
  const { fetcher, create } = setup();
  let finish!: (response: Response) => void;
  fetcher
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValueOnce(png());
  const view = render(<DemoPreview document={document} />);
  const oldSignal = fetcher.mock.calls[0][1]!.signal!;
  view.rerender(
    <DemoPreview
      document={{ ...document, id: 'next-id', demoUrl: '/api/v1/documents/next-id/content' }}
    />,
  );
  expect(oldSignal.aborted).toBe(true);
  await tick();
  expect(screen.getByAltText(label)).toBeInTheDocument();
  await act(async () => {
    finish(png());
  });
  expect(create).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[1][0]).toBe('/api/v1/documents/next-id/preview');
});

it('stoppt ausstehende Wiederholungen beim Entfernen', async () => {
  const { fetcher } = setup();
  fetcher.mockResolvedValueOnce(pending());
  const view = render(<DemoPreview document={document} />);
  await tick();
  view.unmount();
  await tick(60000);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('stoppt Pending-Abfragen beim Ende der Authentifizierungsepoche', async () => {
  const { fetcher } = setup();
  const session = new AbortController();
  fetcher.mockResolvedValueOnce(pending());
  render(
    <PrivatePreviewSession.Provider value={session.signal}>
      <DemoPreview document={document} />
    </PrivatePreviewSession.Provider>,
  );
  await tick();
  act(() => session.abort());
  await tick(60000);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(screen.getByText(fallback)).toBeInTheDocument();
});

it('gibt eine bereits geladene private Bild-URL bei Sitzungsende frei', async () => {
  const { fetcher, revoke } = setup();
  const session = new AbortController();
  fetcher.mockResolvedValueOnce(png());
  render(
    <PrivatePreviewSession.Provider value={session.signal}>
      <DemoPreview document={document} />
    </PrivatePreviewSession.Provider>,
  );
  await tick();
  expect(screen.getByAltText(label)).toBeInTheDocument();
  act(() => session.abort());
  expect(screen.queryByAltText(label)).not.toBeInTheDocument();
  expect(revoke).toHaveBeenCalledWith('blob:private-preview');
});

it('zeigt für eine SVG-Ersatzantwort den vorhandenen sicheren Fallback', async () => {
  const { fetcher, create } = setup();
  fetcher.mockResolvedValueOnce(
    new Response('<svg/>', { headers: { 'Content-Type': 'image/svg+xml' } }),
  );
  render(<DemoPreview document={document} />);
  await tick();
  expect(screen.getByText(fallback)).toBeInTheDocument();
  expect(create).not.toHaveBeenCalled();
});

it('lädt private Vorschauen erst bei Sichtbarkeit', async () => {
  const { fetcher } = setup();
  let notify!: IntersectionObserverCallback;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        notify = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  fetcher.mockResolvedValueOnce(png());
  render(<DemoPreview document={document} />);
  expect(fetcher).not.toHaveBeenCalled();
  notify([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
  await tick();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(screen.getByAltText(label)).toBeInTheDocument();
});
