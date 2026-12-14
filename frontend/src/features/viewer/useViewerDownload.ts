import { operationText } from '../localization/operationText';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { readDocumentPdf } from '../documents/documentArchiveDownload';
import type { DocumentSummary } from '../documents/document.types';

interface DownloadLifetime {
  controller: AbortController | null;
  urls: Map<string, number>;
}

/** Download work and local URLs belong to one viewer document and workspace. */
export function useViewerDownload(document: DocumentSummary | undefined, scope?: AbortSignal) {
  const id = document?.id;
  const key = useMemo(() => ({ id, scope }), [id, scope]);
  const active = useRef<DownloadLifetime | null>(null);
  const [status, setStatus] = useState<{ key: typeof key; busy: boolean; error: string } | null>(
    null,
  );

  useLayoutEffect(() => {
    const lifetime: DownloadLifetime = { controller: null, urls: new Map() };
    active.current = lifetime;
    const dispose = () => {
      if (active.current === lifetime) active.current = null;
      lifetime.controller?.abort();
      for (const [url, timer] of lifetime.urls) {
        window.clearTimeout(timer);
        URL.revokeObjectURL(url);
      }
      lifetime.urls.clear();
    };
    const scopeAborted = () => {
      dispose();
      setStatus((previous) => (previous?.key === key ? null : previous));
    };
    scope?.addEventListener('abort', scopeAborted, { once: true });
    return () => {
      scope?.removeEventListener('abort', scopeAborted);
      dispose();
    };
  }, [key, scope]);

  async function download() {
    const lifetime = active.current;
    if (!document?.fileName || scope?.aborted || !lifetime || lifetime.controller) return;
    const controller = new AbortController();
    lifetime.controller = controller;
    setStatus({ key, busy: true, error: '' });
    let error = '';
    try {
      const pdf = await readDocumentPdf(document, controller.signal);
      if (controller.signal.aborted || active.current !== lifetime) return;
      const url = URL.createObjectURL(pdf);
      lifetime.urls.set(
        url,
        window.setTimeout(() => {
          lifetime.urls.delete(url);
          URL.revokeObjectURL(url);
        }, 0),
      );
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.fileName;
      link.click();
    } catch (failure) {
      error = failure instanceof Error ? failure.message : operationText('operation.pdf_download_failed');
    } finally {
      if (active.current === lifetime) {
        lifetime.controller = null;
        setStatus({ key, busy: false, error });
      }
    }
  }

  return {
    download,
    busy: !scope?.aborted && status?.key === key && status.busy,
    error: !scope?.aborted && status?.key === key ? status.error : '',
  };
}
