import { useLocale } from './useLocale';
import styles from './LanguageSelector.module.css';

/** Native selection with endonyms keeps the control recognizable in either language. */
export function LanguageSelector() {
  const { language, setLanguage, t } = useLocale();
  if (!setLanguage) return null;
  return (
    <label className={styles.language}>
      <span>{t('common.language')}</span>
      <select
        value={language}
        onChange={(event) => {
          const value = event.target.value;
          if (value === 'de' || value === 'en') setLanguage(value);
        }}
      >
        <option value="de" lang="de">
          Deutsch
        </option>
        <option value="en" lang="en">
          English
        </option>
      </select>
    </label>
  );
}
