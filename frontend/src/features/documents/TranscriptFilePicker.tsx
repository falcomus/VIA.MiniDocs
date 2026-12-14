import { useLocale } from '../localization/useLocale';
import { useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import styles from './PendingTranscriptDialog.module.css';

export function TranscriptFilePicker({
  files,
  blocked,
  onChoose,
  onImport,
}: {
  files: readonly File[];
  blocked: boolean;
  onChoose: (files: readonly File[]) => void;
  onImport?: () => void;
}) {
  const { t } = useLocale();
  const input = useRef<HTMLInputElement>(null);
  const [dragDepth, setDragDepth] = useState(0);
  return (
    <fieldset
      className={styles.fileSection}
      disabled={blocked}
      data-drag-active={!blocked && dragDepth > 0}
      onDragEnter={(event) => {
        if (!blocked && Array.from(event.dataTransfer.types).includes('Files')) {
          setDragDepth((depth) => depth + 1);
        }
      }}
      onDragLeave={() => setDragDepth((depth) => Math.max(0, depth - 1))}
      onDragEnd={() => setDragDepth(0)}
      onDrop={() => setDragDepth(0)}
    >
      <legend>{onImport ? t('imports.new_transcript_files') : t('imports.new_import_files')}</legend>
      <p>
        {onImport
          ? t('imports.drop_or_select_files_here_md_markdown_txt')
          : t('imports.drop_or_select_files_here_pdf_zip_md_markdown_txt')}
      </p>
      <input
        ref={input}
        className={styles.hiddenPicker}
        aria-label={t('imports.files_md_markdown_txt')}
        tabIndex={-1}
        type="file"
        multiple
        accept={onImport ? '.md,.markdown,.txt' : '.pdf,.zip,.md,.markdown,.txt,.doc,.docx'}
        onChange={(event) => {
          onChoose(Array.from(event.target.files ?? []));
          event.target.value = '';
        }}
      />
      {files.length > 0 && <p>{files.map((file) => file.name).join(', ')}</p>}
      <div className={styles.toolbar}>
        <button
          className={onImport ? undefined : styles.primary}
          type="button"
          onClick={() => input.current?.click()}
        >
          <Icon name="file" />{' '}{t('imports.select_files')}
        </button>
        {onImport && (
          <button
            className={styles.primary}
            type="button"
            disabled={!files.length}
            onClick={onImport}
          >
            {t('imports.import')}
          </button>
        )}
      </div>
    </fieldset>
  );
}
