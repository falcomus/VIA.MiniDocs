import { useLocale } from '../localization/useLocale';
import styles from './TranscriptImportGuide.module.css';

const germanTemplate = [
  '# Besprechung.pdf',
  'Datum: 2026-12-03',
  'Titel: Besprechung',
  'Tags: Projekt',
  '',
  '## Seite 1',
  'Notizen zur ersten Seite.',
  '',
  '## Seite 2',
  'Notizen zur zweiten Seite.',
  '',
].join('\n');

const englishTemplate = [
  '# Meeting.pdf',
  'Date: 2026-12-03',
  'Title: Meeting',
  'Tags: Project',
  '',
  '## Page 1',
  'Notes for the first page.',
  '',
  '## Page 2',
  'Notes for the second page.',
  '',
].join('\n');

export function TranscriptImportGuide() {
  const { t, language } = useLocale();
  const template = language === 'en' ? englishTemplate : germanTemplate;
  return (
    <section className={styles.guide} aria-label={t('imports.transcript_formats')}>
      <details>
        <summary>{t('imports.format_help')}</summary>
        <p>
          {t('imports.ku_intro')}{' '}<code>{language === 'en' ? '# Filename.pdf' : '# Dateiname.pdf'}</code>{' '}
          {t('imports.ku_document')}{' '}<code>{language === 'en' ? '## Page n' : '## Seite n'}</code>{' '}
          {t('imports.ku_page')}
        </p>
        <p>
          {t('imports.versioned_format')}
        </p>
        <pre className={styles.example}>{template}</pre>
      </details>
      <a
        href={`data:text/markdown;charset=utf-8,${encodeURIComponent(template)}`}
        download={language === 'en' ? 'Transcript_Template.md' : 'Transkripte_Vorlage.md'}
      >
        {t('imports.download_template')}
      </a>
    </section>
  );
}
