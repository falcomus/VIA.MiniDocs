import { translate } from '../localization/messages';
import type { Language } from '../localization/language';
import type { Topic, TopicId } from './topic.types';
/** The system topic keeps its identity; only its label reflects direct document assignments. */
export function topicDisplayName(topic: Topic, documentTopicIds: readonly TopicId[], language: Language = 'de'): string {
  return topic.systemKey === 'UNASSIGNED' && !documentTopicIds.includes(topic.id)
    ? translate(language, 'workspace.all_assigned')
    : topic.systemKey === 'UNASSIGNED' && language === 'en'
      ? translate(language, 'workspace.unassigned')
      : topic.name;
}
