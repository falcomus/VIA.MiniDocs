import { translate, type MessageKey } from '../localization/messages';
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
export function metadataErrorKey(fields: DocumentMetadataFields): MessageKey | '' {
  const title = fields.title.trim();
  if (!title || [...title].length > 255 || title.includes('\0'))
    return 'viewer.title_invalid';
  if (fields.date !== null) {
    const value = fields.date;
    if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return 'viewer.date_invalid';
    const time = Date.parse(value + 'T00:00:00Z');
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value)
      return 'viewer.date_invalid';
  }
  return '';
}
export function metadataError(fields: DocumentMetadataFields): string {
  const key = metadataErrorKey(fields);
  return key ? translate('de', key) : '';
}
export function sameMetadata(left: DocumentMetadataFields, right: DocumentMetadataFields): boolean {
  return left.title === right.title && left.date === right.date;
}
export function canChangeMetadata(document: DocumentSummary, change: DocumentMetadataChange): boolean {
  return document.id === change.id && sameMetadata(document, change.expected) &&
    change.fields.title === change.fields.title.trim() && !metadataError(change.fields);
}
