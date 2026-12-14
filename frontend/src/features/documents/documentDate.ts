import { calendarValue } from './documentOperations';
import type { Language } from '../localization/language';
import { translate } from '../localization/messages';
const options: Intl.DateTimeFormatOptions = {
  timeZone: 'UTC',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
};
const formatters = {
  de: new Intl.DateTimeFormat('de-DE', options),
  en: new Intl.DateTimeFormat('en-GB', options),
};
/** Returns KU's missing-date label for absent or invalid calendar input. */
export function formatDocumentDate(value: string | null, language: Language = 'de'): string {
  const time = calendarValue(value);
  return time === null ? translate(language, 'workspace.no_date') : formatters[language].format(new Date(time));
}
