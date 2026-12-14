import type { Language } from '../localization/language';
import { translate } from '../localization/messages';
import type { Topic, TopicId } from './topic.types';

/** Returns the source ID and all descendants, visiting each ID once even in cyclic input. */
export function descendantIds(topics: readonly Topic[], id: TopicId): Set<TopicId> {
  const result = new Set<TopicId>();
  const visit = (current: TopicId) => {
    if (result.has(current)) return;
    result.add(current);
    topics.filter((topic) => topic.parentId === current).forEach((topic) => visit(topic.id));
  };
  visit(id);
  return result;
}

/** Returns the known ancestor path; stops at missing parents or a repeated ID. */
export function topicPath(topics: readonly Topic[], id: TopicId): Topic[] {
  const path: Topic[] = [];
  const visited = new Set<TopicId>();
  let current = topics.find((topic) => topic.id === id);
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    path.unshift(current);
    current = topics.find((topic) => topic.id === current?.parentId);
  }
  return path;
}

/** Allows root or existing non-system parents; rejects missing sources, system nodes and cycles. */
export function canMoveTopic(
  topics: readonly Topic[],
  id: TopicId,
  parentId: TopicId | null,
): boolean {
  const topic = topics.find((item) => item.id === id);
  const parent = parentId === null ? null : topics.find((item) => item.id === parentId);
  return (
    !!topic &&
    !topic.systemKey &&
    (parentId === null ||
      (!!parent && !parent.systemKey && !descendantIds(topics, id).has(parentId)))
  );
}

/** Returns a user-facing reason unless the existing, non-system topic has no direct content. */
export function topicDeleteBlockReason(
  topics: readonly Topic[],
  documents: readonly { readonly topicId: TopicId }[],
  id: TopicId,
  language: Language = 'de',
): string | null {
  const topic = topics.find((item) => item.id === id);
  if (!topic) return translate(language, 'operation.this_topic_no_longer_exists');
  if (topic.systemKey) return translate(language, 'operation.system_topics_cannot_be_deleted');
  const hasDocuments = documents.some((document) => document.topicId === id);
  const hasChildren = topics.some((item) => item.parentId === id);
  if (hasDocuments && hasChildren)
    return translate(language, 'operation.this_topic_contains_documents_and_subtopics_move_the_documents_and_remove_the_subtopics_first');
  if (hasDocuments)
    return translate(language, 'operation.this_topic_contains_documents_move_the_documents_first');
  if (hasChildren)
    return translate(language, 'operation.this_topic_contains_subtopics_remove_the_subtopics_first');
  return null;
}

/** Rechecks current contents at mutation time and removes only the requested node. */
export function deleteEmptyTopic(
  topics: readonly Topic[],
  documents: readonly { readonly topicId: TopicId }[],
  id: TopicId,
): readonly Topic[] {
  return topicDeleteBlockReason(topics, documents, id)
    ? topics
    : topics.filter((topic) => topic.id !== id);
}

/** Checks the proposed final name in the demo's sibling scope. */
export function topicNameError(
  topics: readonly Topic[],
  name: string,
  parentId: TopicId | null,
  id?: TopicId,
  language: Language = 'de',
): string | undefined {
  const key = name.trim().toLocaleLowerCase('de-DE');
  if (parentId === null && (key === 'nicht zugeordnet' || key === 'alle zugeordnet'))
    return translate(language, 'operation.this_topic_name_is_reserved_at_the_root_level');
  if (
    topics.some(
      (topic) =>
        topic.id !== id &&
        topic.parentId === parentId &&
        topic.name.trim().toLocaleLowerCase('de-DE') === key,
    )
  )
    return translate(language, 'operation.a_topic_with_this_name_already_exists_at_this_level');
}
