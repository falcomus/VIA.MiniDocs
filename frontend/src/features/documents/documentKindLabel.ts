import type { DocumentSummary } from './document.types';
import type { MessageKey } from '../localization/messages';

/** Translate the fixed UI classification, not stored content or API values. */
export function documentKindKey(kind: DocumentSummary['kind']): MessageKey {
  return kind === 'Besprechung' ? 'workspace.kind_meeting' : 'workspace.kind_note';
}
