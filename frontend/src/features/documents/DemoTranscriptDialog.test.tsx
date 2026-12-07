import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { DocumentSummary } from './document.types';
import { DemoTranscriptDialog } from './DemoTranscriptDialog';
import type { TranscriptImport } from './transcriptImport';

const importEntry: TranscriptImport = {
  fileName: 'a.pdf',
  sourceName: 'quelle',
  meta: { date: null, title: null, topic: null, tags: null },
  pages: [{ page: 1, text: 'Neu' }],
};

const baseDocument: DocumentSummary = {
  id: 'a',
  title: 'A',
  fileName: 'a.pdf',
  topicId: 'unassigned',
  date: null,
  pages: 1,
  kind: 'Notiz',
};

function renderDialog({
  documents = [],
  pending = [],
  initialFiles = [],
  addPending = vi.fn(),
  removePending = vi.fn(),
  assignPending = vi.fn(),
  scopeKey = 'demo',
}: {
  documents?: readonly DocumentSummary[];
  pending?: readonly TranscriptImport[];
  initialFiles?: readonly File[];
  addPending?: (items: readonly TranscriptImport[]) => void;
  removePending?: (entry: TranscriptImport) => void;
  assignPending?: (entry: TranscriptImport, doc: DocumentSummary, replace: boolean) => void;
  scopeKey?: string;
} = {}) {
  const props = {
    documents,
    pending,
    initialFiles,
    addPending,
    removePending,
    pendingNotice: '',
    assignPending,
    scopeKey,
    onClose: vi.fn(),
  };
  return { ...render(<DemoTranscriptDialog {...props} />), props };
}

it('verlangt eine Bestätigung vor dem Ersetzen und verwirft vorgemerkte Importe', () => {
  const pending = [{ ...importEntry, pages: [{ page: 1, text: 'Neu' }] }];
  const document = {
    ...baseDocument,
    transcript: { edited: true, pages: [{ page: 1, text: 'Alt' }] },
  };
  const assignPending = vi.fn();
  const removePending = vi.fn();
  renderDialog({ documents: [document], pending, assignPending, removePending });
  fireEvent.change(screen.getByLabelText('Import auswählen'), { target: { value: '0' } });
  fireEvent.change(screen.getByLabelText('Passendes PDF'), { target: { value: 'a' } });
  fireEvent.click(screen.getByRole('button', { name: 'Zuordnung bestätigen' }));
  expect(assignPending).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Zuordnung bestätigen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vorhandenes Transkript ersetzen' }));
  expect(assignPending).toHaveBeenCalledWith(pending[0], document, true);
  fireEvent.click(screen.getByRole('button', { name: 'Import verwerfen' }));
  expect(removePending).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Verwerfen bestätigen' }));
  expect(removePending).toHaveBeenCalledWith(pending[0]);
});

it('verlangt eine neue Ersetzbestätigung, wenn sich das Dokument zwischenzeitlich ändert', () => {
  const pending = [importEntry];
  const original = {
    ...baseDocument,
    transcript: { edited: true, pages: [{ page: 1, text: 'Alt' }] },
  };
  const changed = {
    ...original,
    transcript: { edited: true, pages: [{ page: 1, text: 'Zwischenzeitlich geändert' }] },
  };
  const assignPending = vi.fn();
  const view = renderDialog({ documents: [original], pending, assignPending });
  fireEvent.change(screen.getByLabelText('Import auswählen'), { target: { value: '0' } });
  fireEvent.change(screen.getByLabelText('Passendes PDF'), { target: { value: 'a' } });
  fireEvent.click(screen.getByRole('button', { name: 'Zuordnung bestätigen' }));
  view.rerender(<DemoTranscriptDialog {...view.props} documents={[changed]} />);

  fireEvent.click(screen.getByRole('button', { name: 'Zuordnung bestätigen' }));
  expect(assignPending).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Vorhandenes Transkript ersetzen' })).toBeEnabled();
});

it('erklärt fehlende PDFs und sperrt nur die Sammelzuordnung', () => {
  const assignPending = vi.fn();
  renderDialog({ pending: [importEntry], assignPending });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Auswählen: a.pdf' }));
  expect(screen.getByRole('button', { name: 'Sichere Auswahl zuordnen' })).toBeDisabled();
  expect(screen.getByText(/Kein passendes PDF in der Auswahl/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Auswahl verwerfen …' })).toBeEnabled();
  expect(assignPending).not.toHaveBeenCalled();
});

it('wählt einen später verfügbaren eindeutigen Kandidaten für die manuelle Zuordnung', () => {
  const pending = [
    {
      ...importEntry,
      meta: { date: '2026-12-01', title: 'Neuer Titel', topic: null, tags: 'Projekt' },
    },
  ];
  const assignPending = vi.fn();
  const view = renderDialog({ pending, assignPending });
  fireEvent.change(screen.getByLabelText('Import auswählen'), { target: { value: '0' } });
  expect(screen.getByText(/Kein passendes PDF vorhanden/)).toBeInTheDocument();
  view.rerender(
    <DemoTranscriptDialog {...view.props} documents={[{ ...baseDocument, fileName: 'A.PDF' }]} />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Zuordnung bestätigen' }));
  expect(assignPending).toHaveBeenCalledWith(
    pending[0],
    expect.objectContaining({ id: 'a' }),
    false,
  );
});

it('verlangt manuelle Auswahl bei mehreren passenden PDFs', () => {
  const document = { ...baseDocument, fileName: 'a.pdf' };
  renderDialog({ documents: [document, { ...document, id: 'b' }], pending: [importEntry] });
  fireEvent.change(screen.getByLabelText('Import auswählen'), { target: { value: '0' } });
  expect(screen.getByRole('button', { name: 'Zuordnung bestätigen' })).toBeDisabled();
});

it('verwirft ein nach dem Schließen fertig gelesenes Transkript', async () => {
  let resolve!: (value: ArrayBuffer) => void;
  const file = new File([''], 'a.md');
  Object.defineProperty(file, 'arrayBuffer', {
    value: () =>
      new Promise<ArrayBuffer>((done) => {
        resolve = done;
      }),
  });
  const addPending = vi.fn();
  const view = renderDialog({ initialFiles: [file], addPending });
  fireEvent.click(screen.getByRole('button', { name: 'Importieren' }));
  view.unmount();
  await act(async () => {
    resolve(new TextEncoder().encode('# a.pdf\n## Seite 1\nText').buffer);
  });
  expect(addPending).not.toHaveBeenCalled();
});

it('meldet ungültige Dateien und behält vorhandene vorgemerkte Einträge', async () => {
  const file = new File([''], 'kaputt.md');
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () => new TextEncoder().encode('ungültig').buffer,
  });
  const addPending = vi.fn();
  renderDialog({ pending: [importEntry], initialFiles: [file], addPending });
  fireEvent.click(screen.getByRole('button', { name: 'Importieren' }));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('kaputt.md'));
  expect(addPending).not.toHaveBeenCalled();
});

it('verwirft ein ausstehendes Leseergebnis nach einem Workspace- oder Sessionwechsel', async () => {
  let resolve!: (value: ArrayBuffer) => void;
  const file = new File([''], 'a.md');
  Object.defineProperty(file, 'arrayBuffer', {
    value: () =>
      new Promise<ArrayBuffer>((done) => {
        resolve = done;
      }),
  });
  const addPending = vi.fn();
  const view = renderDialog({ initialFiles: [file], addPending, scopeKey: 'session-a' });
  fireEvent.click(screen.getByRole('button', { name: 'Importieren' }));
  view.rerender(<DemoTranscriptDialog {...view.props} scopeKey="session-b" />);
  await act(async () => {
    resolve(new TextEncoder().encode('# a.pdf\n## Seite 1\nText').buffer);
  });
  expect(addPending).not.toHaveBeenCalled();
});

it.each(['Picker', 'Drop'])('meldet Word und unbekannte Dateien ohne Import (%s)', (method) => {
  const view = renderDialog();
  const files = [new File(['word'], 'Notiz.docx'), new File(['x'], 'unbekannt.bin')];
  if (method === 'Picker') {
    fireEvent.change(screen.getByLabelText('Dateien (.md, .markdown, .txt)'), {
      target: { files },
    });
  } else {
    fireEvent.drop(screen.getByRole('dialog'), { dataTransfer: { types: ['Files'], files } });
  }
  expect(screen.getByRole('alert')).toHaveTextContent(
    /Notiz.docx.*Word-Dateien.*unbekannt.bin.*Dateityp/,
  );
  expect(screen.getByRole('button', { name: 'Importieren' })).toBeDisabled();
  expect(view.props.addPending).not.toHaveBeenCalled();
  expect(
    screen.getByText(/KU-Original unterstützt diese Erweiterung möglicherweise nicht/),
  ).toBeInTheDocument();
});

it('wählt mehrere wartende Importe und verwirft sie erst nach Bestätigung', () => {
  const second = { ...importEntry, fileName: 'b.pdf' };
  const removePending = vi.fn();
  renderDialog({ pending: [importEntry, second], removePending });
  fireEvent.click(screen.getByRole('button', { name: 'Alle auswählen' }));
  expect(screen.getByRole('checkbox', { name: 'Auswählen: a.pdf' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Auswählen: b.pdf' })).toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'Auswahl verwerfen …' }));
  expect(removePending).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Abbrechen' })).toHaveFocus();
  fireEvent.keyDown(screen.getByRole('button', { name: 'Abbrechen' }), { key: 'Escape' });
  expect(removePending).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Auswahl verwerfen …' }));
  fireEvent.click(screen.getByRole('button', { name: 'Verwerfen bestätigen' }));
  expect(removePending.mock.calls).toEqual([[importEntry], [second]]);
});

it('ordnet sichere Auswahl gemeinsam zu und verlangt für einen Konflikt eine Einzelentscheidung', () => {
  const second = { ...importEntry, fileName: 'b.pdf' };
  const assignPending = vi.fn();
  renderDialog({
    pending: [importEntry, second],
    documents: [
      baseDocument,
      {
        ...baseDocument,
        id: 'b',
        fileName: 'b.pdf',
        transcript: { pages: importEntry.pages, edited: false },
      },
    ],
    assignPending,
  });
  fireEvent.click(screen.getByRole('button', { name: 'Alle auswählen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sichere Auswahl zuordnen' }));
  expect(assignPending).toHaveBeenCalledTimes(1);
  expect(assignPending).toHaveBeenCalledWith(importEntry, baseDocument, false);
  expect(screen.getByLabelText('Import auswählen')).toHaveValue('1');
  fireEvent.change(screen.getByLabelText('Passendes PDF'), { target: { value: 'b' } });
  fireEvent.click(screen.getByRole('button', { name: 'Zuordnung bestätigen' }));
  expect(assignPending).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Vorhandenes Transkript ersetzen' }));
  expect(assignPending.mock.calls.map(([entry]) => entry)).toEqual([importEntry, second]);
});
