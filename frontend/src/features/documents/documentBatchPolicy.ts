import type { Language } from '../localization/language';
import { formatUi, translate, type MessageKey } from '../localization/messages';

/** One explicit document operation must never silently truncate a selection. */
export const documentActionLimit = 100;
export const documentLimitMessage = `Bitte höchstens ${documentActionLimit} Dokumente auswählen.`;
export function documentBatchErrorKey(count: number): MessageKey | '' {
  if (count < 1) return 'viewer.selection_required';
  return count > documentActionLimit ? 'workspace.selection_limit' : '';
}
export function documentBatchError(count: number, language: Language = 'de'): string {
  const key = documentBatchErrorKey(count);
  return key ? formatUi(translate(language, key), { count: documentActionLimit }) : '';
}
