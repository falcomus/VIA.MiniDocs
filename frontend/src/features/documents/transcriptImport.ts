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

type MutableImport = {
  fileName: string;
  meta: { date: string | null; topic: string | null; title: string | null; tags: string | null };
  pages: { page: number; lines: string[] }[];
  loose: string[];
};

/** Parses the KU markdown/text format without associating imports with documents. */
export function parseTranscriptImport(text: string, sourceName: string): TranscriptImport[] {
  const utf8 = new TextEncoder();
  if (text.includes('\0') || sourceName.includes('\0'))
    throw new RangeError('Nullzeichen sind im Transkript nicht zulässig.');
  if (utf8.encode(text).length > maximumImportBytes)
    throw new RangeError('Transkriptdatei zu groß.');
  const blocks: MutableImport[] = [];
  let current: MutableImport | undefined;
  let page: MutableImport['pages'][number] | undefined;
  let count = 0;
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (/^#\s+/.test(line)) {
      const raw = line.replace(/^#\s+/, '').trim().replace(/^`|`$/g, '');
      const fileName = /\.pdf$/i.test(raw) ? raw : `${raw}.pdf`;
      if (!raw || [...fileName].length > 255) throw new RangeError('Ungültiger PDF-Dateiname.');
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
    const heading = /^##\s*Seite\s+(\d+)/i.exec(line);
    if (heading) {
      const number = Number(heading[1]);
      if (
        !Number.isSafeInteger(number) ||
        number < 1 ||
        current.pages.some((p) => p.page === number)
      )
        throw new RangeError('Ungültige oder doppelte Seitennummer.');
      if (++count > maximumPages) throw new RangeError('Zu viele Transkriptseiten.');
      page = { page: number, lines: [] };
      current.pages.push(page);
      continue;
    }
    if (page) page.lines.push(line);
    else {
      const meta = /^(Datum|Thema|Titel|Tags)\s*:\s*(.+)$/i.exec(line);
      if (meta) {
        const keys = { datum: 'date', thema: 'topic', titel: 'title', tags: 'tags' } as const;
        const key = keys[meta[1].toLowerCase() as keyof typeof keys];
        current.meta[key] = meta[2].trim();
      } else if (line.trim()) current.loose.push(line);
    }
  }
  return blocks.flatMap((block) => {
    if (!block.pages.length && block.loose.length) {
      if (++count > maximumPages) throw new RangeError('Zu viele Transkriptseiten.');
      block.pages.push({ page: 1, lines: block.loose });
    }
    if (!block.pages.length) return [];
    const pages = block.pages.map(({ page: number, lines }) => {
      const value = lines.join('\n').trim();
      if (utf8.encode(value).length > maximumPageBytes)
        throw new RangeError('Transkriptseite zu groß.');
      return { page: number, text: value };
    });
    return [{ fileName: block.fileName, sourceName, meta: block.meta, pages }];
  });
}

/** Only the documented KU text formats are accepted, independently of MIME claims. */
export function isTranscriptFile(file: File): boolean {
  return /\.(md|markdown|txt)$/i.test(file.name);
}

export async function readTranscriptFile(file: File): Promise<TranscriptImport[]> {
  if (!isTranscriptFile(file)) throw new RangeError('Nicht unterstütztes Transkriptformat.');
  if (file.size > maximumImportBytes) throw new RangeError('Transkriptdatei zu groß.');
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw new RangeError('Die Transkriptdatei ist nicht als UTF-8 lesbar.');
  }
  const imports = parseTranscriptImport(text, file.name);
  if (!imports.length) throw new RangeError('Keine Transkriptblöcke gefunden.');
  return imports;
}
