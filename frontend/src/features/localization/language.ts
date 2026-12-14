export type Language = 'de' | 'en';
export const LANGUAGE_KEY = 'via.minidocs.language';
export const DEFAULT_LANGUAGE: Language = 'de';

/** Existing installations keep German until a user explicitly chooses another language. */
export function readLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_KEY);
    return stored === 'de' || stored === 'en' ? stored : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function persistLanguage(language: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // Storage is optional; the current language still works.
  }
}
