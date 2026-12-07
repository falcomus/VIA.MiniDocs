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
  return (
    <form className={styles.metadataEditor} aria-label="Dokumentmetadaten bearbeiten"
      onSubmit={(event) => { event.preventDefault(); onSave(); }}>
      <label>Titel
        <input autoFocus value={fields.title} disabled={busy}
          onChange={(event) => onChange({ ...fields, title: event.target.value })} />
      </label>
      <label>Dokumentdatum
        <input type="date" value={fields.date ?? ''} disabled={busy}
          onChange={(event) => onChange({ ...fields, date: event.target.value || null })} />
      </label>
      {leaving && <p role="status">Nicht gespeicherte Änderungen: vor dem Wechsel speichern, verwerfen oder abbrechen.</p>}
      {error && <p role="alert">{error}</p>}
      <button type="button" className={styles.actionButton} disabled={busy} onClick={onDiscard}>Verwerfen</button>
      {leaving && <button type="button" className={styles.actionButton} disabled={busy} onClick={onContinue}>Abbrechen</button>}
      <button type="submit" className={`${styles.actionButton} ${styles.saveMetadata}`} disabled={busy}>{busy ? 'Speichert …' : 'Speichern'}</button>
    </form>
  );
}
