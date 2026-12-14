import { operationText } from '../localization/operationText';
import type { DocumentSummary } from './document.types';

const special: Readonly<Record<string, number>> = {
  '€': 0x80,
  '‚': 0x82,
  ƒ: 0x83,
  '„': 0x84,
  '…': 0x85,
  '†': 0x86,
  '‡': 0x87,
  ˆ: 0x88,
  '‰': 0x89,
  Š: 0x8a,
  '‹': 0x8b,
  Œ: 0x8c,
  Ž: 0x8e,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '•': 0x95,
  '–': 0x96,
  '—': 0x97,
  '˜': 0x98,
  '™': 0x99,
  š: 0x9a,
  '›': 0x9b,
  œ: 0x9c,
  ž: 0x9e,
  Ÿ: 0x9f,
};

// Every emitted character is ASCII; PDF byte offsets and stream lengths therefore equal string lengths.
function pdfString(text: string): string {
  let encoded = '';
  for (const char of text) {
    const code = special[char] ?? char.codePointAt(0)!;
    if (code < 32 || (code >= 127 && code < 160 && special[char] === undefined) || code > 255)
      throw new RangeError(operationText('operation.the_demo_pdf_contains_unsupported_characters'));
    if (char === '(' || char === ')' || char === '\\') encoded += `\\${char}`;
    else if (code > 126) encoded += `\\${code.toString(8).padStart(3, '0')}`;
    else encoded += char;
  }
  return `(${encoded})`;
}

/** Creates only a marked text representation of synthetic demo data, never a substitute for an original PDF. */
export function createDemoPdf(document: DocumentSummary): Uint8Array {
  if (document.source || document.demoUrl || document.metadataOnly || !document.demoInk)
    throw new Error(operationText('operation.the_document_has_no_valid_synthetic_demo_source'));
  const pageCount = document.pages ?? document.demoInk.pages.length;
  if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 10_000)
    throw new RangeError(operationText('operation.invalid_page_count_for_the_demo_pdf'));
  if (document.demoInk.pages.length > pageCount)
    throw new RangeError(operationText('operation.the_demo_source_contains_more_pages_than_the_document'));
  if ([...document.title].length > 120)
    throw new RangeError(operationText('operation.the_document_title_is_too_long_for_the_demo_pdf'));
  const transcript = document.transcript
    ? new Map(document.transcript.pages.map((p) => [p.page, p.text]))
    : null;
  if (
    transcript &&
    (transcript.size !== document.transcript!.pages.length ||
      [...transcript.keys()].some((p) => p < 1 || p > pageCount || !Number.isInteger(p)))
  )
    throw new RangeError(operationText('operation.invalid_transcript_pages_for_the_demo_pdf'));
  const objects: string[] = ['', '', '', ''];
  const children: number[] = [];
  let objectBytes = 0;
  function add(value: string) {
    objectBytes += value.length + 32;
    if (objectBytes > 25 * 1024 * 1024)
      throw new RangeError(operationText('operation.the_demo_pdf_exceeds_the_file_size_limit'));
    objects.push(value);
    return objects.length;
  }
  for (let page = 1; page <= pageCount; page++) {
    const content = transcript
      ? (transcript.get(page) ?? '')
      : (document.demoInk.pages[page - 1] ?? []).join('\n');
    const lines = content.replace(/\r\n?/g, '\n').split('\n');
    const wrapped = lines.flatMap((line) => {
      const chars = [...line];
      if (!chars.length) return [''];
      const parts: string[] = [];
      // Courier is used below so the fixed character width stays inside the page margins.
      for (let index = 0; index < chars.length; index += 70)
        parts.push(chars.slice(index, index + 70).join(''));
      return parts;
    });
    if (wrapped.length > 40)
      throw new RangeError(operationText('operation.page_page_contains_too_much_text_for_the_demo_pdf', { page: page }));
    const titleLines = [...document.title].reduce<string[]>((result, char, index) => {
      const lineIndex = Math.floor(index / 60);
      result[lineIndex] = (result[lineIndex] ?? '') + char;
      return result;
    }, []);
    let stream = `BT /F2 13 Tf 56 790 Td 16 TL ${titleLines.map((line) => `${pdfString(line)} Tj T* `).join('')}/F1 9 Tf ${pdfString(`Seite ${page} von ${pageCount} · Generiertes Demo-PDF`)} Tj T* T* /F1 11 Tf `;
    for (const line of wrapped) stream += `${pdfString(line)} Tj T* `;
    stream += 'ET';
    const contentId = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    children.push(
      add(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`,
      ),
    );
  }
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${children.map((id) => `${id} 0 R`).join(' ')}] /Count ${children.length} >>`;
  objects[2] = '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>';
  objects[3] =
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>';
  let output = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((value, index) => {
    offsets.push(output.length);
    output += `${index + 1} 0 obj\n${value}\nendobj\n`;
  });
  const xref = output.length;
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  if (output.length > 25 * 1024 * 1024)
    throw new RangeError(operationText('operation.the_demo_pdf_exceeds_the_file_size_limit'));
  return new TextEncoder().encode(output);
}
