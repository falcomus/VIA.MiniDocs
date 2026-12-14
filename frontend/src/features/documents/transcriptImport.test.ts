import { describe, expect, it } from 'vitest';
import { parseTranscriptImport } from './transcriptImport';

describe('KU-Transkriptdatei', () => {
  it('liest die versionierte Erweiterung ohne Verlust von Leerraum und Steuerzeilen', () => {
    const text =
      '<!-- VIA.MiniDocs transcript-format: 1 -->\n# Beispiel.pdf\n{"date":null,"topic":"Thema","title":"Titel","tags":"A; B"}\n## Seite 1\n"  Inhalt\\n# Überschrift\\n  "';
    const result = parseTranscriptImport(text, 'Transkripte.md');
    expect(result[0].pages).toEqual([{ page: 1, text: '  Inhalt\n# Überschrift\n  ' }]);
    expect(result[0].meta.topic).toBe('Thema');
  });
  it('verweigert unbekannte Versionen und fehlerhafte Metadaten', () => {
    expect(() =>
      parseTranscriptImport(
        '<!-- VIA.MiniDocs transcript-format: 2 -->\n# A.pdf\n## Seite 1\nText',
        'x.md',
      ),
    ).toThrow();
    expect(() =>
      parseTranscriptImport(
        '<!-- VIA.MiniDocs transcript-format: 1 -->\n# A.pdf\n{"date":null,"topic":null,"title":null,"tags":null,"extra":1}\n## Seite 1\n"Text"',
        'x.md',
      ),
    ).toThrow();
  });
  it('weist doppelte JSON-Schlüssel und nicht gepaarte Surrogatzeichen zurück', () => {
    expect(() =>
      parseTranscriptImport(
        '<!-- VIA.MiniDocs transcript-format: 1 -->\n# A.pdf\n{"date":null,"topic":null,"title":null,"tags":null,"tags":"x"}\n## Seite 1\n"Text"',
        'x.md',
      ),
    ).toThrow();
    expect(() =>
      parseTranscriptImport(
        '<!-- VIA.MiniDocs transcript-format: 1 -->\n# A.pdf\n{"date":null,"topic":null,"title":null,"tags":null}\n## Seite 1\n"\\ud800"',
        'x.md',
      ),
    ).toThrow();
  });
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

it('accepts English and German KU headings without changing metadata or page content', () => {
  const [entry] = parseTranscriptImport(
    '# Meeting.pdf\nDate: 2026-12-14\nTopic: Büro\nTitle: Meeting\nTags: Projekt\n## Page 1\nText\n## Seite 2\nInhalt',
    'English.md',
  );
  expect(entry.meta).toEqual({ date: '2026-12-14', topic: 'Büro', title: 'Meeting', tags: 'Projekt' });
  expect(entry.pages).toEqual([{ page: 1, text: 'Text' }, { page: 2, text: 'Inhalt' }]);
  expect(() => parseTranscriptImport('# A.pdf\n## Seite 1\nA\n## Page 1\nB', 'x.md')).toThrow();
  expect(() => parseTranscriptImport('# A.pdf\n## Page 0\nA', 'x.md')).toThrow();
});
