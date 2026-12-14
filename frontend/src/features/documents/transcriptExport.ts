import { operationText } from '../localization/operationText';
import { parseTranscriptImport } from './transcriptImport';
import type { TranscriptImport } from './transcriptImport';

const marker = '<!-- VIA.MiniDocs transcript-format: 1 -->';
const invalidUnicode = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u;
const encoder = new TextEncoder();

/** Prefer readable KU syntax only when its existing parser preserves every exported value. */
export function serializeTranscripts(inputs: readonly TranscriptImport[]): {
  text: string;
  extended: boolean;
} {
  if (!inputs.length) return { text: '', extended: false };
  let pages = 0;
  for (const input of inputs) {
    if (
      !input.fileName ||
      [...input.fileName].length > 255 ||
      !/\.pdf$/i.test(input.fileName) ||
      /[\\/\x00-\x1f\x7f]/.test(input.fileName) ||
      invalidUnicode.test(input.fileName)
    )
      throw new RangeError(operationText('operation.invalid_pdf_filename_in_the_transcript_export'));
    if (
      Object.values(input.meta).some(
        (value) => value !== null && (value.includes('\0') || invalidUnicode.test(value)),
      )
    )
      throw new RangeError(operationText('operation.invalid_transcript_metadata'));
    const numbers = new Set<number>();
    if (!input.pages.length) throw new RangeError(operationText('operation.transcript_has_no_pages'));
    for (const page of input.pages) {
      if (
        !Number.isSafeInteger(page.page) ||
        page.page < 1 ||
        numbers.has(page.page) ||
        ++pages > 10_000 ||
        page.text.includes('\0') ||
        invalidUnicode.test(page.text) ||
        encoder.encode(page.text).length > 1024 * 1024
      )
        throw new RangeError(operationText('operation.invalid_transcript_page'));
      numbers.add(page.page);
    }
  }
  const normal = inputs
    .map((input) => {
      const meta = (
        [
          ['Datum', input.meta.date],
          ['Thema', input.meta.topic],
          ['Titel', input.meta.title],
          ['Tags', input.meta.tags],
        ] as const
      )
        .filter((entry) => entry[1] !== null)
        .map(([key, value]) => `${key}: ${value}`);
      return [
        `# ${input.fileName}`,
        ...meta,
        ...input.pages.flatMap((page) => [`## Seite ${page.page}`, page.text]),
      ].join('\n');
    })
    .join('\n');
  const expected = inputs.map(({ fileName, meta, pages }) => ({ fileName, meta, pages }));
  let normalSafe = false;
  try {
    const decoded = parseTranscriptImport(normal, '').map(({ fileName, meta, pages }) => ({
      fileName,
      meta,
      pages,
    }));
    normalSafe = JSON.stringify(decoded) === JSON.stringify(expected);
  } catch {
    /* The versioned representation is used instead. */
  }
  const text = normalSafe
    ? normal
    : [
        marker,
        ...inputs.flatMap((input) => [
          `# ${input.fileName}`,
          JSON.stringify(input.meta),
          ...input.pages.flatMap((page) => [`## Seite ${page.page}`, JSON.stringify(page.text)]),
        ]),
      ].join('\n');
  if (encoder.encode(text).length > 10 * 1024 * 1024)
    throw new RangeError(operationText('operation.the_transcript_export_is_too_large'));
  return { text, extended: !normalSafe };
}
