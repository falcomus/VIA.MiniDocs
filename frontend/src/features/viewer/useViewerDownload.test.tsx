import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useViewerDownload } from './useViewerDownload';
import type { DocumentSummary } from '../documents/document.types';
import { readDocumentPdf } from '../documents/documentArchiveDownload';

vi.mock('../documents/documentArchiveDownload', () => ({ readDocumentPdf: vi.fn() }));
const doc: DocumentSummary = {
  id: 'a',
  title: 'A',
  fileName: 'A.pdf',
  date: null,
  pages: 1,
  topicId: 'unassigned',
  kind: 'Notiz',
};

it('trennt Fehler, Download und Object-URL von Dokument und Sitzung', async () => {
  vi.useFakeTimers();
  const create = vi.fn(() => 'blob:download');
  const revoke = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.stubGlobal(
    'URL',
    Object.assign(class extends URL {}, { createObjectURL: create, revokeObjectURL: revoke }),
  );
  try {
    const scope = new AbortController();
    const view = renderHook(({ document, signal }) => useViewerDownload(document, signal), {
      initialProps: { document: doc, signal: scope.signal },
    });
    vi.mocked(readDocumentPdf).mockRejectedValueOnce(new Error('Alte Fehlermeldung'));
    await act(async () => view.result.current.download());
    expect(view.result.current.error).toBe('Alte Fehlermeldung');

    let finish!: (pdf: Blob) => void;
    vi.mocked(readDocumentPdf).mockImplementationOnce(
      () =>
        new Promise<Blob>((resolve) => {
          finish = resolve;
        }),
    );
    act(() => {
      void view.result.current.download();
    });
    expect(view.result.current.busy).toBe(true);
    const oldSignal = vi.mocked(readDocumentPdf).mock.calls.at(-1)![1];
    view.rerender({ document: { ...doc, id: 'b' }, signal: scope.signal });
    expect(oldSignal.aborted).toBe(true);
    expect(view.result.current).toMatchObject({ busy: false, error: '' });
    await act(async () => finish(new Blob(['alt'])));
    expect(create).not.toHaveBeenCalled();
    expect(click).not.toHaveBeenCalled();

    const pdf = new Blob(['original'], { type: 'application/pdf' });
    vi.mocked(readDocumentPdf).mockResolvedValueOnce(pdf);
    await act(async () => view.result.current.download());
    expect(create).toHaveBeenCalledWith(pdf);
    expect(click).toHaveBeenCalledOnce();
    act(() => scope.abort());
    expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:download');
    view.unmount();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledOnce();
  } finally {
    click.mockRestore();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
