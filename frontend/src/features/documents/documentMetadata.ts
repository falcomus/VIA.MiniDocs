import type { DocumentSummary } from './document.types';

export interface DocumentMetadataFields {
  readonly title: string;
  readonly date: string | null;
}
export interface DocumentMetadataChange {
  readonly id: string;
  readonly expected: DocumentMetadataFields;
  readonly fields: DocumentMetadataFields;
  readonly etag?: string;
}

/** Matches the server's Unicode-code-point title limit and DateOnly range. */
export function metadataError(fields: DocumentMetadataFields): string {
  const title = fields.title.trim();
  if (!title || [...title].length > 255 || title.includes('\0'))
    return 'Der Titel muss 1 bis 255 Zeichen enthalten.';
  if (fields.date !== null) {
    const value = fields.date;
    if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return 'Bitte ein gültiges Datum eingeben.';
    const time = Date.parse(value + 'T00:00:00Z');
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value)
      return 'Bitte ein gültiges Datum eingeben.';
  }
  return '';
}
export function sameMetadata(left: DocumentMetadataFields, right: DocumentMetadataFields): boolean {
  return left.title === right.title && left.date === right.date;
}
export function canChangeMetadata(document: DocumentSummary, change: DocumentMetadataChange): boolean {
  return document.id === change.id && sameMetadata(document, change.expected) &&
    change.fields.title === change.fields.title.trim() && !metadataError(change.fields);
}
