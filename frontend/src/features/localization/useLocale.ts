import { createContext, useContext } from 'react';
import { DEFAULT_LANGUAGE, type Language } from './language';
import { translate, type MessageKey } from './messages';

type Locale = {
  readonly language: Language;
  readonly t: (key: MessageKey) => string;
  readonly setLanguage?: (language: Language) => void;
};

// Standalone component tests and isolated renders retain the original German presentation.
const defaultLocale: Locale = {
  language: DEFAULT_LANGUAGE,
  t: (key) => translate(DEFAULT_LANGUAGE, key),
};
export const LocaleContext = createContext<Locale>(defaultLocale);

export function useLocale(): Locale {
  return useContext(LocaleContext);
}
