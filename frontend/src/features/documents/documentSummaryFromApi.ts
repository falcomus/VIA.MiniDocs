import type { components } from '../../../../backend/contracts/fixture.generated';
import type { DocumentSummary } from './document.types';

type DocumentItem = components['schemas']['DocumentItem'];

export function documentSummaryFromApi({ document, etag }: DocumentItem): DocumentSummary {
  return {
    id: document.id,
    etag,
    title: document.title,
    fileName: document.fileName ?? undefined,
    kind: document.kind === 'meeting' ? 'Besprechung' : 'Notiz',
    date: document.documentDate,
    topicId: document.topicId,
    tagIds: document.tagIds,
    pages: document.pageCount === null ? null : Number(document.pageCount),
    metadataOnly: true,
    transcriptStatus: document.transcriptStatus,
    ...(document.availability === 'available'
      ? { demoUrl: `/api/v1/documents/${document.id}/content` }
      : {}),
  };
}
