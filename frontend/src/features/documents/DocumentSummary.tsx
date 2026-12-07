import { Icon } from '../../components/Icon';
import type { DocumentSummary } from './document.types';
import styles from './DocumentSummary.module.css';
import { PdfThumbnail } from './PdfThumbnail';
import { DemoPdfThumbnail } from './DemoPdfThumbnail';
import { DemoInkPage } from './DemoInkPage';
import { useContext, useEffect, useRef, useState } from 'react';
import { PrivatePreviewSession } from './privatePreviewSession';
export function TranscriptStatus({ document }: { readonly document: DocumentSummary }) {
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
      ? 'Transkriptstatus noch nicht geladen'
      : status === 'missing'
        ? 'Noch kein Transkript'
        : status === 'edited'
          ? 'Transkript vorhanden (bearbeitet)'
          : 'Transkript vorhanden';
  return (
    <span
      className={`${styles.status} ${styles[status]}`}
      aria-label={label}
      title={label}
    >
      <Icon name={status === 'edited' ? 'check' : 'text'} />
      {status === 'unknown'
        ? 'Unbekannt'
        : status === 'missing'
          ? 'Transkript fehlt'
          : status === 'edited'
            ? 'Transkript bearbeitet'
            : 'Transkript vorhanden'}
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
  return (
    <div className={styles.actions}>
      <button
        type="button"
        disabled={!onTags}
        onClick={onTags}
        aria-label="Tags zuweisen"
        title="Tags zuweisen"
      >
        <Icon name="tag" />
      </button>
      <button
        type="button"
        disabled={!onOpenTab}
        onClick={onOpenTab}
        aria-label="In neuem Tab öffnen"
        title="In neuem Tab öffnen"
      >
        <Icon name="external" />
      </button>
      {onDownload ? (
        <button
          type="button"
          onClick={onDownload}
          aria-label="Herunterladen"
          title="Herunterladen"
        >
          <Icon name="download" />
        </button>
      ) : document?.demoUrl ? (
        <a
          href={document.demoUrl}
          download={document.fileName}
          aria-label="Herunterladen"
          title="Herunterladen"
          onClick={(event) => event.stopPropagation()}
        >
          <Icon name="download" />
        </a>
      ) : (
        <button type="button" disabled aria-label="Herunterladen" title="Herunterladen nicht verfügbar">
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
          alt="PDF-Vorschau, erste Seite"
          draggable={false}
          loading="lazy"
          onError={() => setResult({ session, url: null })}
        />
      ) : (
        <span>{current === null ? 'Vorschau nicht verfügbar' : 'Vorschau wird geladen …'}</span>
      )}
    </div>
  );
}

/** Reale PDF-Quellen werden bedarfsgerecht als Miniatur dargestellt. */
export function DemoPreview({ document }: { readonly document: DocumentSummary }) {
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
  return <DemoInkPage document={document} page={1} label="Synthetische Demovorschau" />;
}
