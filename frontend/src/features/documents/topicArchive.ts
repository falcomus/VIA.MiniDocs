import { operationText } from '../localization/operationText';
import type { components } from '../../../../backend/contracts/fixture.generated';
import type { ApiClient } from '../auth/api';
import type { Topic, TopicId } from '../topics/topic.types';
import { descendantIds } from '../topics/topicUtils';
import { archiveLimits } from './archivePolicy';
import type { DocumentSummary } from './document.types';
import { documentSummaryFromApi } from './documentSummaryFromApi';

type TopicItem = components['schemas']['TopicItem'];
type DocumentPage = components['schemas']['PageOfDocumentItem'];
const pageSize = 50;

function scope(topics: readonly Topic[], id: TopicId) {
  const topic = topics.find((item) => item.id === id);
  if (!topic) throw new Error(operationText('operation.the_topic_is_no_longer_available'));
  return { topic, ids: descendantIds(topics, id) };
}

function checkCount(count: number) {
  if (count > archiveLimits.pdfs)
    throw new RangeError(operationText('operation.a_zip_export_may_contain_at_most_100_documents'));
}

/** Demo has a complete local document set, independent of the visible search results. */
export function collectDemoTopicArchive(
  topics: readonly Topic[],
  documents: readonly DocumentSummary[],
  id: TopicId,
) {
  const { topic, ids } = scope(topics, id);
  const selected: DocumentSummary[] = [];
  for (const document of documents) {
    if (!ids.has(document.topicId)) continue;
    checkCount(selected.length + 1);
    selected.push(document);
  }
  return { topic, topics, documents: selected };
}

/** Uses fresh authorized topics and the exact-topic keyset API, not the global overview/search. */
export async function collectPersistentTopicArchive(
  api: ApiClient,
  id: TopicId,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const { data: rows } = await api.request<TopicItem[]>(
    '/api/v1/topics',
    'GET',
    undefined,
    undefined,
    signal,
  );
  signal.throwIfAborted();
  const topics = rows.map(({ topic, etag }): Topic => ({
    id: topic.id,
    name: topic.name,
    parentId: topic.parentId,
    etag,
    ...(topic.isSystem ? { systemKey: 'UNASSIGNED' } : {}),
  }));
  const { topic, ids } = scope(topics, id);
  const documents: DocumentSummary[] = [];
  const seenDocuments = new Set<string>();
  for (const topicId of ids) {
    const cursors = new Set<string>();
    let cursor: string | null = null;
    do {
      signal.throwIfAborted();
      const query = new URLSearchParams({ topicId, limit: String(pageSize) });
      if (cursor) query.set('cursor', cursor);
      const { data }: { data: DocumentPage } = await api.request<DocumentPage>(
        `/api/v1/documents?${query}`,
        'GET',
        undefined,
        undefined,
        signal,
      );
      signal.throwIfAborted();
      if (
        data.items.length > pageSize ||
        (data.nextCursor !== null && data.items.length !== pageSize)
      )
        throw new Error(operationText('operation.invalid_document_page_sequence'));
      checkCount(documents.length + data.items.length);
      for (const item of data.items) {
        const document = item.document;
        if (
          document.topicId !== topicId ||
          document.deletedAt !== null ||
          seenDocuments.has(document.id)
        )
          throw new Error(
            operationText('operation.the_topic_contents_have_changed_or_are_inconsistent_export_again'),
          );
        seenDocuments.add(document.id);
        documents.push(documentSummaryFromApi(item));
      }
      cursor = data.nextCursor;
      if (cursor !== null) {
        if (!cursor || cursor.length > 2048 || cursors.has(cursor))
          throw new Error(operationText('operation.invalid_or_repeated_document_page_sequence'));
        cursors.add(cursor);
      }
    } while (cursor !== null);
  }
  return { topic, topics, documents };
}

export function archiveDownloadName(label: string, date = new Date()): string {
  const cleaned = label
    .normalize('NFC')
    .replace(/[<>:"/\\|?*\x00-\x1f\x7f-\x9f]/g, '_')
    .trim();
  const safe =
    [...cleaned]
      .slice(0, 100)
      .join('')
      .replace(/[. ]+$/, '') || 'Thema';
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
  return `MiniDoc_${safe}_${day}.zip`;
}
