import { describe, expect, it } from 'vitest';
import { parseTranscriptImport } from './transcriptImport';

describe('KU-Transkriptdatei', () => {
  it('liest mehrere PDF-Blöcke, Metadaten und Seiten mit normalisierten Zeilenumbrüchen', () => {
    expect(
      parseTranscriptImport(
        '# `A.pdf`\r\nDatum: 2026-11-30\r\nThema: Büro\r\nTitel: Notiz\r\nTags: A, B\r\n## Seite 1\r\nErste Zeile\r\nzweite Zeile\r\n## Seite 3\r\nDrei\r\n# B\r\n## Seite 1\r\nAndere',
        'Transkripte.md',
      ),
    ).toEqual([
      {
        fileName: 'A.pdf',
        sourceName: 'Transkripte.md',
        meta: { date: '2026-11-30', topic: 'Büro', title: 'Notiz', tags: 'A, B' },
        pages: [
          { page: 1, text: 'Erste Zeile\nzweite Zeile' },
          { page: 3, text: 'Drei' },
        ],
      },
      {
        fileName: 'B.pdf',
        sourceName: 'Transkripte.md',
        meta: { date: null, topic: null, title: null, tags: null },
        pages: [{ page: 1, text: 'Andere' }],
      },
    ]);
  });

  it('übernimmt freien Text ohne Seitenüberschrift als erste Seite', () => {
    const result = parseTranscriptImport('# Notiz.pdf\n\nEin freier Text', 'Quelle.txt');
    expect(result[0].pages).toEqual([{ page: 1, text: 'Ein freier Text' }]);
  });

  it.each(['# A.pdf\n## Seite 0\nText', '# A.pdf\n## Seite 1\nA\n## Seite 1\nB'])(
    'lehnt ungültige und doppelte Seitennummern ab',
    (text) => expect(() => parseTranscriptImport(text, 'Quelle.md')).toThrow(),
  );

  it('begrenzt die tatsächlichen UTF-8-Bytes statt nur die Zeichenanzahl', () => {
    expect(() =>
      parseTranscriptImport(`# A.pdf\n## Seite 1\n${'ä'.repeat(524289)}`, 'Quelle.md'),
    ).toThrow();
  });

  it.each(['# A\u0000.pdf\n## Seite 1\nText', '# A.pdf\n## Seite 1\nText\u0000'])(
    'weist PostgreSQL-inkompatible Nullzeichen vor dem Import ab',
    (text) => expect(() => parseTranscriptImport(text, 'Quelle.md')).toThrow(),
  );
});
