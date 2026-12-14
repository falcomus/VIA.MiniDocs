import { useLocale } from '../localization/useLocale';
import { Icon } from '../../components/Icon';
import type { DocumentSummary } from './document.types';
import styles from './DocumentSummary.module.css';
import { PdfThumbnail } from './PdfThumbnail';
import { DemoPdfThumbnail } from './DemoPdfThumbnail';
import { DemoInkPage } from './DemoInkPage';
import { useContext, useEffect, useRef, useState } from 'react';
import { PrivatePreviewSession } from './privatePreviewSession';
export function TranscriptStatus({ document }: { readonly document: DocumentSummary }) {
  const { t } = useLocale();
  const status =
    document.metadataOnly && document.transcript === undefined
      ? (document.transcriptStatus ?? 'unknown')
      : !document.transcript
        ? 'missing'
        : document.transcript.edited
          ? 'edited'
          : 'available';
  const label =
    status === 'unknown'
      ? t('workspace.transcript_status_not_loaded_yet')
      : status === 'missing'
        ? t('workspace.no_transcript_yet')
        : status === 'edited'
          ? t('workspace.transcript_available_edited')
          : t('workspace.transcript_available');
  return (
    <span
      className={`${styles.status} ${styles[status]}`}
      aria-label={label}
      title={label}
    >
      <Icon name={status === 'edited' ? 'check' : 'text'} />
      {status === 'unknown'
        ? t('workspace.unknown')
        : status === 'missing'
          ? t('workspace.transcript_missing')
          : status === 'edited'
            ? t('workspace.transcript_edited')
            : t('workspace.transcript_available')}
    </span>
  );
}
export function DocumentActions({
  onTags,
  onOpenTab,
  onDownload,
  document,
}: {
  readonly onTags?: () => void;
  readonly onDownload?: () => void;
  readonly onOpenTab?: () => void;
  readonly document?: DocumentSummary;
}) {
  const { t } = useLocale();
  return (
    <div className={styles.actions}>
      <button
        type="button"
        disabled={!onTags}
        onClick={onTags}
        aria-label={t('workspace.assign_tags')}
        title={t('workspace.assign_tags')}
      >
        <Icon name="tag" />
      </button>
      <button
        type="button"
        disabled={!onOpenTab}
        onClick={onOpenTab}
        aria-label={t('workspace.open_in_new_tab')}
        title={t('workspace.open_in_new_tab')}
      >
        <Icon name="external" />
      </button>
      {onDownload ? (
        <button
          type="button"
          onClick={onDownload}
          aria-label={t('workspace.download')}
          title={t('workspace.download')}
        >
          <Icon name="download" />
        </button>
      ) : document?.demoUrl ? (
        <a
          href={document.demoUrl}
          download={document.fileName}
          aria-label={t('workspace.download')}
          title={t('workspace.download')}
          onClick={(event) => event.stopPropagation()}
        >
          <Icon name="download" />
        </a>
      ) : (
        <button type="button" disabled aria-label={t('workspace.download')} title={t('workspace.download_unavailable')}>
          <Icon name="download" />
        </button>
      )}
    </div>
  );
}
function previewRetryDelay(value: string | null): number {
  if (value === null) return 3000;
  if (/^\d+$/.test(value)) return Math.max(1000, Number(value) * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(1000, date - Date.now()) : 3000;
}

/** Loads private PNGs only near the visible area. Pending is not a terminal image error. */
function PrivatePreview({ id }: { readonly id: string }) {
  const { t } = useLocale();
  const element = useRef<HTMLDivElement>(null);
  const session = useContext(PrivatePreviewSession);
  const [result, setResult] = useState<{
    session: AbortSignal | undefined;
    url: string | null;
  } | null>(null);
  useEffect(() => {
    const target = element.current;
    if (!target || session?.aborted) return;
    const controller = new AbortController();
    const signal = controller.signal;
    let observer: IntersectionObserver | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let imageUrl: string | undefined;
    let started = false;
    const release = () => {
      controller.abort();
      observer?.disconnect();
      if (timer !== undefined) clearTimeout(timer);
      if (imageUrl !== undefined) URL.revokeObjectURL(imageUrl);
      imageUrl = undefined;
    };
    const invalidate = () => {
      release();
      setResult({ session, url: null });
    };
    session?.addEventListener('abort', invalidate, { once: true });
    async function load(attempt: number) {
      if (signal.aborted) return;
      try {
        const response = await fetch(`/api/v1/documents/${encodeURIComponent(id)}/preview`, {
          credentials: 'same-origin',
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
        });
        if (signal.aborted) return;
        if (response.status === 202) {
          const delay = previewRetryDelay(response.headers.get('Retry-After'));
          await response.body?.cancel();
          if (signal.aborted) return;
          if (attempt < 4 && delay <= 30000) {
            timer = setTimeout(() => void load(attempt + 1), delay);
            return;
          }
        } else if (
          response.status === 200 &&
          response.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() === 'image/png'
        ) {
          const blob = await response.blob();
          if (signal.aborted) return;
          imageUrl = URL.createObjectURL(blob);
          setResult({ session, url: imageUrl });
          return;
        } else {
          await response.body?.cancel();
        }
        if (!signal.aborted) setResult({ session, url: null });
      } catch {
        if (!signal.aborted) setResult({ session, url: null });
      }
    }
    const start = () => {
      if (started || signal.aborted) return;
      started = true;
      observer?.disconnect();
      void load(1);
    };
    if (typeof IntersectionObserver === 'undefined') start();
    else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) start();
        },
        { rootMargin: '100px' },
      );
      observer.observe(target);
    }
    return () => {
      session?.removeEventListener('abort', invalidate);
      release();
    };
  }, [id, session]);
  const current = session?.aborted ? null : result?.session === session ? result?.url : undefined;
  return (
    <div ref={element} className={styles.pdfPreview}>
      {current ? (
        <img
          src={current}
          alt={t('workspace.pdf_preview_first_page')}
          draggable={false}
          loading="lazy"
          onError={() => setResult({ session, url: null })}
        />
      ) : (
        <span>{current === null ? t('workspace.preview_unavailable') : t('workspace.loading_preview')}</span>
      )}
    </div>
  );
}

/** Reale PDF-Quellen werden bedarfsgerecht als Miniatur dargestellt. */
export function DemoPreview({ document }: { readonly document: DocumentSummary }) {
  const { t } = useLocale();
  if (document.metadataOnly)
    return document.demoUrl ? (
      <PrivatePreview key={JSON.stringify([document.id, document.demoUrl])} id={document.id} />
    ) : (
      <Icon name="file" />
    );
  if (document.demoUrl) return <DemoPdfThumbnail url={document.demoUrl} />;
  if (document.source?.kind === 'pdf') {
    return <PdfThumbnail blob={document.source.blob} />;
  }
  return <DemoInkPage document={document} page={1} label={t('workspace.synthetic_demo_preview')} />;
}
