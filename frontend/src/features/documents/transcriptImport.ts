import { operationText } from '../localization/operationText';
const maximumImportBytes = 10 * 1024 * 1024;
const maximumPageBytes = 1024 * 1024;
const maximumPages = 10_000;

export interface TranscriptImport {
  readonly fileName: string;
  readonly sourceName: string;
  readonly meta: {
    readonly date: string | null;
    readonly topic: string | null;
    readonly title: string | null;
    readonly tags: string | null;
  };
  readonly pages: readonly { readonly page: number; readonly text: string }[];
}

function hasUnpairedSurrogate(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!Number.isInteger(next) || next < 0xdc00 || next > 0xdfff) return true;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return true;
  }
  return false;
}

type MutableImport = {
  fileName: string;
  meta: { date: string | null; topic: string | null; title: string | null; tags: string | null };
  pages: { page: number; lines: string[] }[];
  loose: string[];
};

/** Parses the KU markdown/text format without associating imports with documents. */
export function parseTranscriptImport(text: string, sourceName: string): TranscriptImport[] {
  const utf8 = new TextEncoder();
  if (
    text.includes('\0') ||
    sourceName.includes('\0') ||
    hasUnpairedSurrogate(text) ||
    hasUnpairedSurrogate(sourceName)
  )
    throw new RangeError(operationText('operation.invalid_unicode_characters_in_the_transcript'));
  if (utf8.encode(text).length > maximumImportBytes)
    throw new RangeError(operationText('operation.transcript_file_too_large'));
  if (text.startsWith('<!-- VIA.MiniDocs transcript-format:')) {
    return parseVersioned(text, sourceName, utf8);
  }
  const blocks: MutableImport[] = [];
  let current: MutableImport | undefined;
  let page: MutableImport['pages'][number] | undefined;
  let count = 0;
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (/^#\s+/.test(line)) {
      const raw = line.replace(/^#\s+/, '').trim().replace(/^`|`$/g, '');
      const fileName = /\.pdf$/i.test(raw) ? raw : `${raw}.pdf`;
      if (!raw || [...fileName].length > 255) throw new RangeError(operationText('operation.invalid_pdf_filename'));
      current = {
        fileName,
        meta: { date: null, topic: null, title: null, tags: null },
        pages: [],
        loose: [],
      };
      blocks.push(current);
      page = undefined;
      continue;
    }
    if (!current) continue;
    const heading = /^##\s*(?:Seite|Page)\s+(\d+)/i.exec(line);
    if (heading) {
      const number = Number(heading[1]);
      if (
        !Number.isSafeInteger(number) ||
        number < 1 ||
        current.pages.some((p) => p.page === number)
      )
        throw new RangeError(operationText('operation.invalid_or_duplicate_page_number'));
      if (++count > maximumPages) throw new RangeError(operationText('operation.too_many_transcript_pages'));
      page = { page: number, lines: [] };
      current.pages.push(page);
      continue;
    }
    if (page) page.lines.push(line);
    else {
      const meta = /^(Datum|Date|Thema|Topic|Titel|Title|Tags)\s*:\s*(.+)$/i.exec(line);
      if (meta) {
        const keys = { datum: 'date', date: 'date', thema: 'topic', topic: 'topic', titel: 'title', title: 'title', tags: 'tags' } as const;
        const key = keys[meta[1].toLowerCase() as keyof typeof keys];
        current.meta[key] = meta[2].trim();
      } else if (line.trim()) current.loose.push(line);
    }
  }
  return blocks.flatMap((block) => {
    if (!block.pages.length && block.loose.length) {
      if (++count > maximumPages) throw new RangeError(operationText('operation.too_many_transcript_pages'));
      block.pages.push({ page: 1, lines: block.loose });
    }
    if (!block.pages.length) return [];
    const pages = block.pages.map(({ page: number, lines }) => {
      const value = lines.join('\n').trim();
      if (utf8.encode(value).length > maximumPageBytes)
        throw new RangeError(operationText('operation.transcript_page_too_large'));
      return { page: number, text: value };
    });
    return [{ fileName: block.fileName, sourceName, meta: block.meta, pages }];
  });
}

function parseVersioned(text: string, sourceName: string, utf8: TextEncoder): TranscriptImport[] {
  if (/\r(?!\n)/.test(text)) throw new RangeError(operationText('operation.invalid_line_break_in_the_transcript'));
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines.shift() !== '<!-- VIA.MiniDocs transcript-format: 1 -->')
    throw new RangeError(operationText('operation.unknown_transcript_format_version'));
  const result: TranscriptImport[] = [];
  let index = 0;
  let pageCount = 0;
  while (index < lines.length) {
    if (index === lines.length - 1 && lines[index] === '') break;
    const header = /^# ([^\r\n]+\.pdf)$/i.exec(lines[index++]);
    if (!header || [...header[1]].length > 255 || /[\\/\x00-\x1f\x7f]/.test(header[1]))
      throw new RangeError(operationText('operation.invalid_document_header_in_the_transcript'));
    const meta = parseVersionedMetadata(lines[index++]);
    const pages: { page: number; text: string }[] = [];
    const numbers = new Set<number>();
    while (index < lines.length && !lines[index].startsWith('# ')) {
      if (index === lines.length - 1 && lines[index] === '') {
        index++;
        break;
      }
      const heading = /^## Seite ([1-9]\d*)$/.exec(lines[index++]);
      const page = heading ? Number(heading[1]) : NaN;
      if (!Number.isSafeInteger(page) || numbers.has(page) || ++pageCount > maximumPages)
        throw new RangeError(operationText('operation.invalid_or_duplicate_page_number'));
      let pageText: unknown;
      try {
        pageText = JSON.parse(lines[index++]);
      } catch {
        throw new RangeError(operationText('operation.invalid_transcript_page_text'));
      }
      if (
        typeof pageText !== 'string' ||
        pageText.includes('\0') ||
        hasUnpairedSurrogate(pageText) ||
        utf8.encode(pageText).length > maximumPageBytes
      )
        throw new RangeError(operationText('operation.invalid_transcript_page_text'));
      numbers.add(page);
      pages.push({ page, text: pageText });
    }
    if (!pages.length) throw new RangeError(operationText('operation.transcript_has_no_pages'));
    result.push({
      fileName: header[1],
      sourceName,
      meta,
      pages,
    });
  }
  return result;
}

type TranscriptMetadata = TranscriptImport['meta'];

function readJsonString(line: string, start: number): { value: string; next: number } {
  if (line[start] !== '"') throw new RangeError(operationText('operation.invalid_json_in_the_transcript'));
  let end = start + 1;
  while (end < line.length) {
    const char = line[end];
    if (char === '\\') {
      end += 2;
      continue;
    }
    if (char === '"') break;
    if (char.charCodeAt(0) < 0x20) throw new RangeError(operationText('operation.invalid_json_in_the_transcript'));
    end++;
  }
  if (end >= line.length) throw new RangeError(operationText('operation.invalid_json_in_the_transcript'));
  let value: unknown;
  try {
    value = JSON.parse(line.slice(start, end + 1));
  } catch {
    throw new RangeError(operationText('operation.invalid_json_in_the_transcript'));
  }
  if (typeof value !== 'string' || hasUnpairedSurrogate(value) || value.includes('\0'))
    throw new RangeError(operationText('operation.invalid_text_in_the_transcript'));
  return { value, next: end + 1 };
}

function parseVersionedMetadata(line: string): TranscriptMetadata {
  const result: {
    date: string | null;
    topic: string | null;
    title: string | null;
    tags: string | null;
  } = {
    date: null,
    topic: null,
    title: null,
    tags: null,
  };
  const allowed = new Set(['date', 'topic', 'title', 'tags']);
  const seen = new Set<string>();
  let cursor = 0;
  const whitespace = () => {
    while (/\s/.test(line[cursor] ?? '')) cursor++;
  };
  const expect = (char: string) => {
    whitespace();
    if (line[cursor++] !== char) throw new RangeError(operationText('operation.invalid_transcript_metadata'));
  };
  try {
    expect('{');
    whitespace();
    while (line[cursor] !== '}') {
      const keyToken = readJsonString(line, cursor);
      cursor = keyToken.next;
      if (!allowed.has(keyToken.value) || seen.has(keyToken.value))
        throw new RangeError(operationText('operation.invalid_transcript_metadata'));
      seen.add(keyToken.value);
      expect(':');
      whitespace();
      let value: string | null;
      if (line.startsWith('null', cursor)) {
        value = null;
        cursor += 4;
      } else {
        const text = readJsonString(line, cursor);
        value = text.value;
        cursor = text.next;
      }
      result[keyToken.value as keyof TranscriptMetadata] = value;
      whitespace();
      if (line[cursor] === '}') break;
      expect(',');
    }
    expect('}');
    whitespace();
    if (cursor !== line.length || seen.size !== allowed.size)
      throw new RangeError(operationText('operation.invalid_transcript_metadata'));
  } catch {
    throw new RangeError(operationText('operation.invalid_transcript_metadata'));
  }
  return result;
}

/** Only the documented KU text formats are accepted, independently of MIME claims. */
export function isTranscriptFile(file: File): boolean {
  return /\.(md|markdown|txt)$/i.test(file.name);
}

const prepared = new WeakMap<File, readonly TranscriptImport[]>();

export function rememberPreparedTranscript(file: File, entries: readonly TranscriptImport[]) {
  prepared.set(file, entries);
}

export async function readTranscriptFile(file: File): Promise<TranscriptImport[]> {
  const cached = prepared.get(file);
  if (cached) return [...cached];
  if (!isTranscriptFile(file)) throw new RangeError(operationText('operation.unsupported_transcript_format'));
  if (file.size > maximumImportBytes) throw new RangeError(operationText('operation.transcript_file_too_large'));
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw new RangeError(operationText('operation.the_transcript_file_is_not_readable_as_utf_8'));
  }
  const imports = parseTranscriptImport(text, file.name);
  if (!imports.length) throw new RangeError(operationText('operation.no_transcript_blocks_found'));
  return imports;
}
