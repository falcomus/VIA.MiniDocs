import styles from './TranscriptImportGuide.module.css';

const template = [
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

export function TranscriptImportGuide() {
  return (
    <section className={styles.guide} aria-label="Transkriptformate">
      <details>
        <summary>Formathilfe anzeigen</summary>
        <p>
          Im KU-Format beginnt <code># Dateiname.pdf</code> ein Dokument und <code>## Seite n</code>{' '}
          eine Seite. Datum, Titel, Tags und Thema können vor der ersten Seite stehen. Eine Datei
          kann mehrere Dokumente enthalten.
        </p>
        <p>
          Das versionierte MiniDocs-Format beginnt mit einer Formatkennung und speichert Metadaten
          und Seitentexte als JSON. Verwende dafür den MiniDocs-Export, damit auch Leerzeilen und
          Markdown-Überschriften im Seitentext erhalten bleiben. Das KU-Original unterstützt diese
          Erweiterung möglicherweise nicht. Verwende für KU die Vorlage unten.
        </p>
        <pre className={styles.example}>{template}</pre>
      </details>
      <a
        href={`data:text/markdown;charset=utf-8,${encodeURIComponent(template)}`}
        download="Transkripte_Vorlage.md"
      >
        Vorlage herunterladen
      </a>
    </section>
  );
}
