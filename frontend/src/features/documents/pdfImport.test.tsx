import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../../App';
import { importPdfs } from './pdfImport';
import { readPdfPageCount } from '../pdf/pdfDocument';

vi.mock('../pdf/pdfDocument', () => ({ readPdfPageCount: vi.fn().mockResolvedValue(7) }));
const cancelThumbnail = vi.hoisted(() => vi.fn());
vi.mock('../pdf/pdfThumbnail', () => ({ requestPdfThumbnail: () => cancelThumbnail }));

function file(name: string, header = '%PDF-', tail = '%%EOF', type = 'application/pdf') {
  const value = new File(['content'], name, { type });
  vi.spyOn(value, 'slice').mockImplementation(
    (start) =>
      ({
        arrayBuffer: async () => new TextEncoder().encode(start === 0 ? header : tail).buffer,
      }) as Blob,
  );
  return value;
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it('importiert mehrere gleichnamige Dateien mit eindeutigen IDs und meldet Teilfehler', async () => {
  const result = await importPdfs([
    file('Gleich.pdf'),
    file('Gleich.pdf'),
    file('kaputt.pdf', 'wrong'),
    file('bild.jpg'),
  ]);
  expect(result.documents).toHaveLength(2);
  expect(result.documents[0].id).not.toBe(result.documents[1].id);
  expect(result.documents[0]).toMatchObject({
    title: 'Gleich',
    topicId: 'unassigned',
    pages: 7,
    source: { kind: 'pdf' },
  });
  expect(result.errors).toHaveLength(2);
  expect(result.errors.join(' ')).toContain('kaputt.pdf');
});
it('lehnt fehlendes PDF-Ende und Lesefehler ab', async () => {
  const broken = file('fehler.pdf');
  vi.mocked(broken.slice).mockImplementation(() => {
    throw new Error('Lesefehler');
  });
  const result = await importPdfs([file('ende.pdf', '%PDF-', 'unvollständig'), broken]);
  expect(result.documents).toHaveLength(0);
  expect(result.errors.join(' ')).toMatch(/Dateiende.*Lesefehler/);
});
it('behält Teilerfolge bei Parserfehlern und meldet unlesbare PDFs', async () => {
  vi.mocked(readPdfPageCount).mockRejectedValueOnce(new Error('PasswordException'));
  const result = await importPdfs([file('geschuetzt.pdf'), file('lesbar.pdf')]);
  expect(result.documents).toHaveLength(1);
  expect(result.documents[0].pages).toBe(7);
  expect(result.errors[0]).toMatch(/geschuetzt\.pdf.*verschlüsselt/);
});
it('integriert importierte Dokumente in Übersicht, Suche und Auswahl', async () => {
  const { container } = render(<App />);
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  fireEvent.change(input, {
    target: { files: [file('Spezialprobe.pdf'), file('fehler.pdf', 'wrong')] },
  });
  expect(await screen.findByText('Spezialprobe')).toBeInTheDocument();
  const summary = screen.getByRole('region', { name: 'Importbericht' });
  expect(within(summary).getByRole('status')).toHaveTextContent(/1 PDF importiert.*1 Fehler/);
  fireEvent.click(within(summary).getByText(/^Details \(/));
  expect(within(summary).getByRole('list')).toHaveTextContent(/fehler.pdf · Fehlgeschlagen/);
  expect(screen.getByRole('region', { name: 'Dokumentübersicht' })).not.toContainElement(summary);
  expect(screen.getByText(/7 S\./)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Listenansicht' }));
  const importedRow = screen.getByText('Spezialprobe').closest('tr');
  expect(importedRow).not.toBeNull();
  expect(within(importedRow!).getByText('7')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Kachelansicht' }));
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Spezialprobe' } });
  await waitFor(() => expect(screen.getByText('1 Treffer')).toBeInTheDocument());
  fireEvent.click(screen.getByRole('checkbox', { name: 'Spezialprobe auswählen' }));
  expect(screen.getByText('1 Dokument ausgewählt')).toBeInTheDocument();
});

it('ordnet ein vorgemerktes Transkript nach einem späteren PDF-Upload automatisch zu', async () => {
  const { container } = render(<App />);
  const transcript = new File(
    ['# Nachtrag.pdf\nTags: AP02-Nachtrag\n## Seite 1\nNachtraeglichSuchmarker'],
    'nachtrag.md',
    { type: 'text/markdown' },
  );
  Object.defineProperty(transcript, 'arrayBuffer', {
    value: async () =>
      new TextEncoder().encode(
        '# Nachtrag.pdf\nTags: AP02-Nachtrag\n## Seite 1\nNachtraeglichSuchmarker',
      ).buffer,
  });

  fireEvent.click(screen.getByRole('button', { name: 'Transkripte importieren' }));
  fireEvent.change(screen.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: { files: [transcript] },
  });
  await screen.findByRole('dialog', { name: 'Offene Transkriptzuordnungen' });
  expect(within(screen.getByLabelText('Import auswählen')).getAllByRole('option')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Schließen' }));

  const pdfInput = container.querySelector<HTMLInputElement>(
    'input[aria-label="PDF-Dateien hochladen"]',
  );
  expect(pdfInput).not.toBeNull();
  fireEvent.change(pdfInput!, { target: { files: [file('Nachtrag.pdf')] } });
  await screen.findByText('Nachtrag');
  expect(screen.getByText('AP02-Nachtrag', { exact: true })).toBeVisible();
  expect(
    within(screen.getByRole('region', { name: 'Importbericht' })).getByRole('status'),
  ).toHaveTextContent('1 PDF importiert · 1 Transkript zugeordnet · 0 offene Zuordnungen');

  fireEvent.click(screen.getByRole('button', { name: 'Transkripte importieren' }));
  expect(await screen.findByText('1 Transkript eindeutig zugeordnet.')).toBeInTheDocument();
  expect(screen.queryByLabelText('Import auswählen')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Schließen' }));

  fireEvent.change(screen.getByRole('searchbox', { name: 'Dokumente suchen' }), {
    target: { value: 'NachtraeglichSuchmarker' },
  });
  await screen.findByText('Treffer S. 1');
  const documentTile = document.querySelector(`[data-document-id^="pdf-"]`);
  expect(documentTile).not.toBeNull();
  fireEvent.doubleClick(documentTile!);
  expect(await screen.findByLabelText('Transkript Seite 1')).toHaveValue('NachtraeglichSuchmarker');
});

it('zeigt nach PDF-Laden dieselbe Seite in Darstellung und Transkript und bewahrt sie beim Zoom', async () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(640);
  const { container } = render(<App />);
  fireEvent.change(container.querySelector<HTMLInputElement>('input[type=file]')!, {
    target: { files: [file('Sieben.pdf')] },
  });
  await screen.findByText('Sieben');
  fireEvent.doubleClick(screen.getByText('Sieben'));
  expect(await screen.findByRole('img', { name: 'PDF-Seite 1' })).toBeInTheDocument();
  expect(await screen.findByText(/7 Seiten/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Nächste Seite' }));
  expect(screen.getByRole('img', { name: 'PDF-Seite 2' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Transkript Seite 2' })).toBeInTheDocument();
  fireEvent.change(screen.getByRole('slider', { name: /Viewer-Zoom/ }), {
    target: { value: '150' },
  });
  expect(screen.getByRole('img', { name: 'PDF-Seite 2' })).toHaveAttribute('data-scale', '1.5');
  expect(screen.getByRole('textbox', { name: 'Transkript Seite 2' })).toBeInTheDocument();
});

it('aktiviert beim PDF-Scrollen die zugehörige Transkriptkarte und navigiert über deren Seitenaktion', async () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(640);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.getAttribute('role') === 'toolbar' ? 0 : 500;
  });
  const rect = (top: number, bottom: number): DOMRect => ({
    top,
    bottom,
    left: 0,
    right: 640,
    width: 640,
    height: bottom - top,
    x: 0,
    y: top,
    toJSON: () => ({}),
  });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const container = document.getElementById('viewer-document-pane');
    const number = Number(this.dataset.pdfPage);
    return number
      ? rect(
          (number - 1) * 500 - (container?.scrollTop ?? 0),
          number * 500 - (container?.scrollTop ?? 0),
        )
      : rect(0, 500);
  });
  const { container } = render(<App />);
  fireEvent.change(container.querySelector<HTMLInputElement>('input[type=file]')!, {
    target: { files: [file('Scroll.pdf')] },
  });
  await screen.findByText('Scroll');
  fireEvent.doubleClick(screen.getByText('Scroll'));
  await screen.findByRole('img', { name: 'PDF-Seite 1' });
  const pane = document.getElementById('viewer-document-pane')!;
  pane.scrollTop = 650;
  fireEvent.scroll(pane);
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Seite 2' })).toHaveAttribute('aria-current', 'true'),
  );
  expect(screen.getByRole('combobox', { name: 'Seite' })).toHaveValue('2');
  fireEvent.click(screen.getByRole('button', { name: 'Seite 4' }));
  expect(screen.getByRole('combobox', { name: 'Seite' })).toHaveValue('4');
  expect(pane.scrollTop).not.toBe(650);
});

it('wartet bei einem Mischimport auf das zweite gleichnamige PDF und lässt das Transkript vorgemerkt', async () => {
  let complete!: (pages: number) => void;
  const { container } = render(<App />);
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  fireEvent.change(input, { target: { files: [file('Gleich.pdf')] } });
  await screen.findByText('Gleich');
  vi.mocked(readPdfPageCount).mockImplementationOnce(
    () =>
      new Promise<number>((resolve) => {
        complete = resolve;
      }),
  );
  const transcript = new File([], 'gleich.md');
  Object.defineProperty(transcript, 'arrayBuffer', {
    value: async () => new TextEncoder().encode('# Gleich.pdf\n## Seite 1\nNeu').buffer,
  });
  fireEvent.change(input, { target: { files: [file('Gleich.pdf'), transcript] } });
  await waitFor(() => expect(complete).toBeTypeOf('function'));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  complete(7);
  const imports = await screen.findByLabelText('Import auswählen');
  expect(screen.queryByRole('button', { name: /^Importieren$/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Dateien auswählen' })).not.toBeInTheDocument();
  await within(imports).findByRole('option', { name: /gleich.md/ });
  fireEvent.change(imports, { target: { value: '0' } });
  expect(within(screen.getByLabelText('Passendes PDF')).getAllByRole('option')).toHaveLength(3);
  expect(screen.getByRole('button', { name: 'Zuordnung bestätigen' })).toBeDisabled();
});

it('ignoriert verspätete PDFs und Transkriptdateien nach Reset in derselben App', async () => {
  let complete!: (pages: number) => void;
  vi.mocked(readPdfPageCount).mockImplementationOnce(
    () =>
      new Promise<number>((resolve) => {
        complete = resolve;
      }),
  );
  const view = render(<App />);
  fireEvent.change(view.container.querySelector<HTMLInputElement>('input[type=file]')!, {
    target: { files: [file('Spaet.pdf'), new File([], 'spaet.md')] },
  });
  await waitFor(() => expect(complete).toBeTypeOf('function'));
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  const search = screen.getByRole('searchbox');
  fireEvent.click(screen.getByRole('button', { name: 'Einstellungen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Demo-Daten neu laden' }));
  expect(screen.getByRole('searchbox')).toBe(search);
  await act(async () => complete(7));
  expect(screen.queryByText('Spaet')).not.toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('entfernt importierte PDFs, beendet ihre Vorschau und kann erneut zurücksetzen', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  const { container } = render(<App />);
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  fireEvent.change(input, { target: { files: [file('Resetprobe.pdf')] } });
  await screen.findByText('Resetprobe');
  cancelThumbnail.mockClear();
  const reset = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Einstellungen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Demo-Daten neu laden' }));
  };
  reset();
  expect(screen.queryByText('Resetprobe')).not.toBeInTheDocument();
  expect(cancelThumbnail).toHaveBeenCalledOnce();
  reset();
  expect(cancelThumbnail).toHaveBeenCalledOnce();
  expect(confirm).toHaveBeenCalledTimes(2);
});

it('beendet die Vorschau beim Verschieben und verwirft den Demo-Papierkorb beim Reset', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  const { container } = render(<App />);
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  fireEvent.change(input, { target: { files: [file('Papierkorb-PDF.pdf')] } });
  await screen.findByText('Papierkorb-PDF');
  cancelThumbnail.mockClear();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Papierkorb-PDF auswählen' }));
  fireEvent.click(screen.getByRole('button', { name: 'In den Papierkorb' }));
  expect(cancelThumbnail).toHaveBeenCalledOnce();
  const getTrashButton = () => screen.getByRole('button', { name: 'Papierkorb' });
  expect(getTrashButton()).toHaveAccessibleDescription('1 Dokument im Papierkorb');
  fireEvent.click(getTrashButton());
  expect(screen.getByRole('checkbox', { name: 'Papierkorb-PDF' })).toBeVisible();
  expect(getTrashButton()).toHaveAttribute('aria-current', 'page');
  fireEvent.click(screen.getByRole('button', { name: 'Einstellungen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Demo-Daten neu laden' }));
  expect(screen.queryByRole('region', { name: 'Papierkorb' })).not.toBeInTheDocument();
  expect(getTrashButton()).toHaveAccessibleDescription('0 Dokumente im Papierkorb');
  fireEvent.click(getTrashButton());
  expect(screen.getByText('Der Papierkorb ist leer.')).toBeVisible();
  expect(cancelThumbnail).toHaveBeenCalledOnce();
});

it('ordnet nach einem fehlgeschlagenen Mischimport kein Transkript dem gleichnamigen Bestand zu', async () => {
  const { container } = render(<App />);
  const source = '# Demo-Notizen-2.pdf\n## Seite 1\nFalscherBestandstreffer';
  const transcript = new File([source], 'bericht.markdown');
  Object.defineProperty(transcript, 'arrayBuffer', {
    value: async () => new TextEncoder().encode(source).buffer,
  });
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  fireEvent.change(input, {
    target: {
      files: [
        file('Demo-Notizen-2.pdf', 'wrong'),
        file('Teil.pdf'),
        transcript,
        new File(['word'], 'Hinweis.docx'),
        new File(['unknown'], 'unbekannt.bin'),
      ],
    },
  });
  fireEvent.click(await screen.findByText(/^Details \(/));
  const report = await screen.findByRole('list', { name: 'Importergebnisse' });
  const summary = screen.getByRole('region', { name: 'Importbericht' });
  expect(within(summary).getByRole('status')).toHaveTextContent(
    '1 PDF importiert · 0 Transkripte zugeordnet · 1 offene Zuordnung · 1 Fehler',
  );
  expect(report).toHaveTextContent(/Demo-Notizen-2.pdf · Fehlgeschlagen/);
  expect(report).toHaveTextContent(/Teil.pdf · Bestätigt erfolgreich/);
  expect(report).toHaveTextContent(/bericht.markdown → Demo-Notizen-2.pdf · Wartet auf Zuordnung/);
  expect(report).toHaveTextContent(/Hinweis.docx · Übersprungen.*Word-Dateien/);
  expect(report).toHaveTextContent(/unbekannt.bin · Übersprungen.*Dateityp/);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByText('Teil')).toBeInTheDocument();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'FalscherBestandstreffer' } });
  expect(await screen.findByText('Keine Treffer')).toBeInTheDocument();
});

it('beginnt bei einem ungültigen ZIP auch für ein loses PDF keinen Import', async () => {
  const { container } = render(<App />);
  fireEvent.change(container.querySelector<HTMLInputElement>('input[type=file]')!, {
    target: { files: [file('NichtStarten.pdf'), new File(['broken'], 'kaputt.zip')] },
  });
  fireEvent.click(await screen.findByText(/^Details \(/));
  const report = await screen.findByRole('list', { name: 'Importergebnisse' });
  expect(report).toHaveTextContent(/kaputt.zip · Fehlgeschlagen/);
  expect(report).toHaveTextContent(/NichtStarten.pdf · Nicht gestartet/);
  expect(screen.queryByText('NichtStarten')).not.toBeInTheDocument();
});

it('bricht einen laufenden lokalen Import ab und verwirft dessen verspätetes Ergebnis', async () => {
  let complete!: (pages: number) => void;
  vi.mocked(readPdfPageCount).mockImplementationOnce(
    () =>
      new Promise<number>((resolve) => {
        complete = resolve;
      }),
  );
  const { container } = render(<App />);
  fireEvent.change(container.querySelector<HTMLInputElement>('input[type=file]')!, {
    target: { files: [file('Abbruchprobe.pdf')] },
  });
  await waitFor(() => expect(complete).toBeTypeOf('function'));
  fireEvent.click(screen.getByRole('button', { name: 'Import abbrechen' }));
  await act(async () => complete(1));
  expect(await screen.findByRole('list', { name: 'Importergebnisse' })).toHaveTextContent(
    'Abbruchprobe.pdf · Abgebrochen',
  );
  expect(screen.queryByText('Abbruchprobe')).not.toBeInTheDocument();
});

it('verarbeitet einen gemischten Drop mit PDF und allen drei Textendungen nur einmal', async () => {
  const sources = ['md', 'markdown', 'txt'].map((extension, index) => {
    const transcript = new File([], 'transkript.' + extension);
    const read = vi.fn(
      async () =>
        new TextEncoder().encode('# Bereitsname-' + index + '.pdf\n## Seite 1\nImporttext').buffer,
    );
    Object.defineProperty(transcript, 'arrayBuffer', { value: read });
    return { transcript, read };
  });
  render(<App />);
  fireEvent.drop(window, {
    dataTransfer: {
      types: ['Files'],
      files: [file('Bereitsname-0.pdf'), ...sources.map(({ transcript }) => transcript)],
    },
  });
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.queryByRole('button', { name: /^Importieren$/ })).not.toBeInTheDocument();
  expect(await dialog.findByRole('option', { name: /Bereitsname-1.pdf/ })).toBeInTheDocument();
  expect(dialog.getByRole('option', { name: /Bereitsname-2.pdf/ })).toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: 'Schließen' }));
  fireEvent.click(await screen.findByText(/^Details \(/));
  const report = screen.getByRole('list', { name: 'Importergebnisse' });
  expect(report).toHaveTextContent('transkript.md → Bereitsname-0.pdf · Bestätigt erfolgreich');
  expect(report).toHaveTextContent(
    'transkript.markdown → Bereitsname-1.pdf · Wartet auf Zuordnung',
  );
  for (const { read } of sources) expect(read).toHaveBeenCalledOnce();
});

it('meldet einen rein unbekannten Fenster-Drop als übersprungen', async () => {
  render(<App />);
  fireEvent.drop(window, {
    dataTransfer: {
      types: ['Files'],
      files: [new File(['unbekannt'], 'unbekannt.bin')],
    },
  });
  const report = await screen.findByRole('region', { name: 'Importbericht' });
  expect(report).toHaveTextContent('0 Fehler');
  expect(report).toHaveTextContent('unbekannt.bin · Übersprungen');
  expect(report).toHaveTextContent('Dieser Dateityp wird nicht unterstützt.');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('importiert einen eindeutigen Mischimport ohne zweiten Dialog oder Klick', async () => {
  const transcript = new File([], 'direkt.md');
  Object.defineProperty(transcript, 'arrayBuffer', {
    value: async () => new TextEncoder().encode('# Direkt.pdf\n## Seite 1\nDirektmarker').buffer,
  });
  const { container } = render(<App />);
  fireEvent.change(container.querySelector<HTMLInputElement>('input[type=file]')!, {
    target: { files: [file('Direkt.pdf'), transcript] },
  });
  fireEvent.click(await screen.findByText(/^Details \(/));
  const report = await screen.findByRole('list', { name: 'Importergebnisse' });
  await waitFor(() =>
    expect(report).toHaveTextContent('direkt.md → Direkt.pdf · Bestätigt erfolgreich'),
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('ordnet den ZIP-Import trotz eines gleichnamigen Bestands-PDFs direkt dem neuen Dokument zu', async () => {
  const { container } = render(<App />);
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  fireEvent.change(input, { target: { files: [file('Archivprobe.pdf')] } });
  await screen.findByText('Archivprobe');
  const originalId = container
    .querySelector('[data-document-id^="pdf-"]')
    ?.getAttribute('data-document-id');
  expect(originalId).toBeTruthy();
  const archive = new File([], 'Archiv.zip');
  const pdf = file('Archivprobe.pdf');
  const transcript = new File([], 'Transkripte.md');
  Object.defineProperty(transcript, 'arrayBuffer', {
    value: async () =>
      new TextEncoder().encode('# Archivprobe.pdf\n## Seite 1\nArchivzuordnungsmarker').buffer,
  });
  const archiveModule = await import('./documentArchive');
  vi.spyOn(archiveModule, 'expandDocumentArchives').mockResolvedValueOnce({
    pdfs: [pdf],
    transcripts: [transcript],
    origins: new Map([
      [pdf, { source: archive.name, name: pdf.name }],
      [transcript, { source: archive.name, name: transcript.name }],
    ]),
    archiveMembers: new Map([
      [pdf, archive],
      [transcript, archive],
    ]),
  });
  fireEvent.change(input, { target: { files: [archive] } });
  await waitFor(() =>
    expect(screen.getByRole('list', { name: 'Importergebnisse' })).toHaveTextContent(
      'Transkripte.md → Archivprobe.pdf · Bestätigt erfolgreich',
    ),
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Archivzuordnungsmarker' } });
  await screen.findByText('Treffer S. 1');
  const matches = container.querySelectorAll('[data-document-id^="pdf-"]');
  expect(matches).toHaveLength(1);
  expect(matches[0].getAttribute('data-document-id')).not.toBe(originalId);
  fireEvent.doubleClick(matches[0]);
  expect(await screen.findByLabelText('Transkript Seite 1')).toHaveValue('Archivzuordnungsmarker');
});
