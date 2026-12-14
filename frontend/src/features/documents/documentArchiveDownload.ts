import { operationText } from '../localization/operationText';
import type { components } from '../../../../backend/contracts/fixture.generated';
import type { ApiClient } from '../auth/api';
import { createDemoPdf } from './demoPdfExport';
import type { DocumentSummary } from './document.types';
import type { TagDefinition } from './tags';
import { tagNames } from './tags';
import type { Topic } from '../topics/topic.types';
import { topicPath } from '../topics/topicUtils';
import type { ArchiveExportSource } from './documentArchive';
import { archiveLimits } from './archivePolicy';
import type { TranscriptImport } from './transcriptImport';

type TranscriptDto = components['schemas']['TranscriptDto'];

export interface ArchiveTranscriptSource {
  readonly api: ApiClient;
}

function exportMetadata(
  document: DocumentSummary,
  topics: readonly Topic[],
  tags: readonly TagDefinition[],
) {
  const names = tagNames(document.tagIds, tags);
  if (
    names.length !== (document.tagIds?.length ?? 0) ||
    names.some((name) => !name || name !== name.trim() || /[,;]/.test(name))
  )
    throw new Error(operationText('operation.the_tags_cannot_be_exported_as_transcript_metadata_without_loss'));
  return {
    date: document.date,
    topic: topics.find((topic) => topic.id === document.topicId)?.systemKey
      ? null
      : topicPath(topics, document.topicId)
          .map((topic) => topic.name)
          .join(' / ') || null,
    title: document.title,
    tags: names.join(', ') || null,
  };
}

/** Reads only a same-origin source or an explicitly synthetic demo representation. */
export async function readDocumentPdf(
  document: DocumentSummary,
  signal: AbortSignal,
  maxPdfBytes: number = archiveLimits.pdfBytes,
): Promise<Blob> {
  signal.throwIfAborted();
  const limit = Math.min(maxPdfBytes, archiveLimits.pdfBytes);
  if (!Number.isSafeInteger(limit) || limit <= 0)
    throw new RangeError(operationText('operation.the_remaining_pdf_size_limit_has_been_reached'));
  const checkSize = (size: number) => {
    if (size > limit)
      throw new RangeError(operationText('operation.the_pdf_exceeds_the_allowed_size_limit_maximum_25_mib'));
  };
  if (document.source?.kind === 'pdf') {
    checkSize(document.source.blob.size);
    return document.source.blob;
  }
  if (document.demoUrl) {
    const url = new URL(
      document.metadataOnly
        ? `/api/v1/documents/${encodeURIComponent(document.id)}/content`
        : document.demoUrl,
      window.location.origin,
    );
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/'))
      throw new Error(operationText('operation.the_pdf_source_is_not_a_local_minidocs_address'));
    const response = await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      signal,
    });
    const declared = response.headers.get('content-length');
    const body = response.body;
    try {
      if (!response.ok || response.status !== 200)
        throw new Error(operationText('operation.name_pdf_download_failed', { name: document.fileName ?? operationText('operation.document') }));
      if (!/^application\/pdf(?:\s*;|$)/i.test(response.headers.get('content-type') ?? ''))
        throw new Error(operationText('operation.the_response_is_not_a_pdf_file'));
      if (declared !== null) {
        if (!/^\d+$/.test(declared) || !Number.isSafeInteger(Number(declared)))
          throw new RangeError(operationText('operation.invalid_declared_pdf_size'));
        checkSize(Number(declared));
      }
      if (!body) throw new Error(operationText('operation.the_pdf_data_stream_is_missing'));
      signal.throwIfAborted();
    } catch (failure) {
      await body?.cancel().catch(() => undefined);
      throw failure;
    }
    const reader = body.getReader();
    const cancel = () => {
      void reader.cancel().catch(() => undefined);
    };
    signal.addEventListener('abort', cancel, { once: true });
    const chunks: BlobPart[] = [];
    let size = 0;
    try {
      for (;;) {
        signal.throwIfAborted();
        const { done, value } = await reader.read();
        signal.throwIfAborted();
        if (done) break;
        size += value.byteLength;
        checkSize(size);
        chunks.push(value.slice().buffer as ArrayBuffer);
      }
    } finally {
      signal.removeEventListener('abort', cancel);
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }
    signal.throwIfAborted();
    const encoding = response.headers.get('content-encoding');
    if (declared !== null && (!encoding || encoding === 'identity') && size !== Number(declared))
      throw new Error(operationText('operation.the_actual_pdf_size_does_not_match_the_response'));
    return new Blob(chunks, { type: 'application/pdf' });
  }
  if (document.demoInk) {
    const bytes = createDemoPdf(document);
    const pdf = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    checkSize(pdf.size);
    signal.throwIfAborted();
    return pdf;
  }
  throw new Error(operationText('operation.name_no_exportable_pdf_source_available', { name: document.fileName ?? operationText('operation.document') }));
}

/** Plans sources without fetching bytes; the ZIP writer calls each source once, sequentially. */
export function prepareArchiveExportSources(
  documents: readonly DocumentSummary[],
  topics: readonly Topic[],
  tags: readonly TagDefinition[],
  source: ArchiveTranscriptSource | undefined,
  signal: AbortSignal,
): ArchiveExportSource[] {
  signal.throwIfAborted();
  // Stable document-ID order makes duplicate-name ownership independent of UI sorting.
  return [...documents]
    .sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0))
    .map((document) => {
      const fileName = document.fileName;
      if (!fileName) throw new Error(operationText('operation.a_document_has_no_filename'));
      return {
        fileName,
        pdfBytes: document.source?.blob.size ?? document.sizeBytes,
        async read(maxPdfBytes) {
          signal.throwIfAborted();
          const pdf = await readDocumentPdf(document, signal, maxPdfBytes);
          let transcript: TranscriptImport | undefined;
          if (source) {
            const { data, response } = await source.api.request<TranscriptDto>(
              `/api/v1/documents/${encodeURIComponent(document.id)}/transcript`,
              'GET',
              undefined,
              undefined,
              signal,
            );
            const etag = response.headers.get('ETag');
            if (!etag || !/^"[^"]+"$/.test(etag))
              throw new Error(operationText('operation.name_the_transcript_version_is_not_confirmed', { name: fileName }));
            if (data.present && !data.pages.length)
              throw new Error(operationText('operation.name_the_transcript_is_incomplete', { name: fileName }));
            if (!data.present && data.pages.length)
              throw new Error(operationText('operation.name_transcript_status_and_pages_are_inconsistent', { name: fileName }));
            if (data.present)
              transcript = {
                fileName,
                sourceName: 'MiniDocs-Export',
                meta: exportMetadata(document, topics, tags),
                pages: data.pages.map(({ page, text }) => ({ page: Number(page), text })),
              };
          } else if (document.transcript?.pages.length) {
            transcript = {
              fileName,
              sourceName: 'MiniDocs-Export',
              meta: exportMetadata(document, topics, tags),
              pages: document.transcript.pages,
            };
          }
          signal.throwIfAborted();
          return { pdf, transcript };
        },
      };
    });
}
