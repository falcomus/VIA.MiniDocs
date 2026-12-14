import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { persistLanguage, readLanguage, type Language } from './language';
import { translate, type MessageKey } from './messages';
import { LocaleContext } from './useLocale';
import { bindOperationLanguage } from './operationText';

/** Language changes only presentation; the existing React tree and session stay mounted. */
export function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const [language, updateLanguage] = useState(readLanguage);
  const setLanguage = useCallback((value: Language) => {
    updateLanguage(value);
    persistLanguage(value);
  }, []);
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.title = 'VIA.MiniDocs';
    return bindOperationLanguage(language);
  }, [language]);
  const value = useMemo(
    () => ({ language, setLanguage, t: (key: MessageKey) => translate(language, key) }),
    [language, setLanguage],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
