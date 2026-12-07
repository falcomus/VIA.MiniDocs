import { expect, it } from 'vitest';
import { parseTranscriptImport } from './transcriptImport';
import { serializeTranscripts } from './transcriptExport';
import type { TranscriptImport } from './transcriptImport';

const source: TranscriptImport = {
  fileName: 'A.pdf',
  sourceName: 'x.md',
  meta: { date: null, topic: null, title: null, tags: null },
  pages: [{ page: 1, text: 'Einfach' }],
};

it('verwendet das lesbare KU-Format, wenn es verlustfrei lesbar ist', () => {
  const result = serializeTranscripts([source]);
  expect(result.extended).toBe(false);
  expect(parseTranscriptImport(result.text, 'x.md')).toEqual([source]);
});

it('verwendet die versionierte Form für Leerraum und Markdown-Steuerzeilen', () => {
  const input = { ...source, pages: [{ page: 1, text: '  Ä\n# Kapitel\n## Seite 2\n  ' }] };
  const result = serializeTranscripts([input]);
  expect(result.extended).toBe(true);
  expect(parseTranscriptImport(result.text, 'x.md')).toEqual([input]);
});

it('verweigert ungültige Unicodewerte und überschrittene Grenzen', () => {
  expect(() =>
    serializeTranscripts([{ ...source, pages: [{ page: 1, text: '\ud800' }] }]),
  ).toThrow();
  expect(() => serializeTranscripts([{ ...source, pages: [{ page: 1, text: '\0' }] }])).toThrow();
  expect(() =>
    serializeTranscripts([{ ...source, pages: [{ page: 1, text: 'ä'.repeat(524289) }] }]),
  ).toThrow();
});
