// @vitest-environment node
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { expect, it } from 'vitest';
import type { DocumentSummary } from './document.types';
import { createDemoPdf } from './demoPdfExport';

const demo: DocumentSummary = {
  id: 'demo',
  title: 'Ärger (Test) €',
  topicId: 'inbox',
  date: null,
  pages: 2,
  kind: 'Notiz',
  transcript: {
    edited: true,
    pages: [
      { page: 1, text: 'Grüße aus Köln\nPreis 5 €' },
      { page: 2, text: 'Zweite Seite' },
    ],
  },
  demoInk: { head: 'Demo', pages: [['Nicht verwenden'], ['Nicht verwenden']] },
};

it('erzeugt ein mit PDF.js lesbares gekennzeichnetes Demo-PDF mit Umlauten und Eurozeichen', async () => {
  const task = getDocument({
    data: createDemoPdf(demo),
    useSystemFonts: true,
    disableFontFace: true,
  });
  const pdf = await task.promise;
  try {
    expect(pdf.numPages).toBe(2);
    const first = await (await pdf.getPage(1)).getTextContent();
    const strings = first.items
      .flatMap((item) => ('str' in item ? [item.str] : []))
      .join(' ')
      .replace(/\s+/g, ' ');
    expect(strings).toContain('Ärger (Test) €');
    expect(strings).toContain('Grüße aus Köln');
    expect(strings).toContain('Preis 5 €');
    expect(strings).toContain('Demo-PDF');
    expect(strings).not.toContain('Nicht verwenden');
  } finally {
    await pdf.destroy();
  }
});

it('weist Originale, nicht darstellbare Zeichen und überlange Seiten zurück', () => {
  expect(() => createDemoPdf({ ...demo, demoUrl: '/original.pdf' })).toThrow();
  expect(() => createDemoPdf({ ...demo, title: '🧪' })).toThrow();
  expect(() =>
    createDemoPdf({
      ...demo,
      transcript: { edited: false, pages: [{ page: 1, text: 'Zeile\n'.repeat(60) }] },
    }),
  ).toThrow();
});
