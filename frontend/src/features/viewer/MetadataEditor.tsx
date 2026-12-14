import { useLocale } from '../localization/useLocale';
import type { DocumentMetadataFields } from '../documents/documentMetadata';
import styles from './DocumentViewer.module.css';

export function MetadataEditor({ fields, busy, error, leaving, onChange, onSave, onDiscard, onContinue }: {
  readonly fields: DocumentMetadataFields;
  readonly busy: boolean;
  readonly error: string;
  readonly leaving: boolean;
  readonly onChange: (fields: DocumentMetadataFields) => void;
  readonly onSave: () => void;
  readonly onDiscard: () => void;
  readonly onContinue: () => void;
}) {
  const { t } = useLocale();
  return (
    <form className={styles.metadataEditor} aria-label={t('viewer.edit_document_metadata')}
      onSubmit={(event) => { event.preventDefault(); onSave(); }}>
      <label>{t('workspace.title')}
        <input autoFocus value={fields.title} disabled={busy}
          onChange={(event) => onChange({ ...fields, title: event.target.value })} />
      </label>
      <label>{t('viewer.document_date')}
        <input type="date" value={fields.date ?? ''} disabled={busy}
          onChange={(event) => onChange({ ...fields, date: event.target.value || null })} />
      </label>
      {leaving && <p role="status">{t('viewer.unsaved_changes_save_discard_or_cancel_before_navigating')}</p>}
      {error && <p role="alert">{error}</p>}
      <button type="button" className={styles.actionButton} disabled={busy} onClick={onDiscard}>{t('viewer.discard')}</button>
      {leaving && <button type="button" className={styles.actionButton} disabled={busy} onClick={onContinue}>{t('workspace.cancel')}</button>}
      <button type="submit" className={`${styles.actionButton} ${styles.saveMetadata}`} disabled={busy}>{busy ? t('viewer.saving') : t('viewer.save')}</button>
    </form>
  );
}
