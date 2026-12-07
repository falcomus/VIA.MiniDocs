import type { DocumentSummary } from './document.types';

/** A PDF filename equal to the displayed title adds no information outside search. */
export function hasRedundantPdfFilename(document: DocumentSummary): boolean {
  return (
    !!document.fileName &&
    /\.pdf$/i.test(document.fileName) &&
    document.fileName.replace(/\.pdf$/i, '') === document.title
  );
}
