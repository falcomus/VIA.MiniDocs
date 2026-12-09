import { parseTranscriptImport } from './transcriptImport';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '../../App';
import { THEME_KEY } from '../settings/theme';

function resetPreferences() {
  localStorage.removeItem(THEME_KEY);
  localStorage.removeItem('via.minidocs.opening-mode');
}

beforeEach(resetPreferences);
afterEach(() => {
  cleanup();
  resetPreferences();
  delete document.documentElement.dataset.theme;
});

it('trägt den Demo-Import atomar in Übersicht, Suche und Viewer weiter', async () => {
  const file = new File(
    [
      '# Demo-Notizen-2.pdf\n',
      'Datum: 2026-12-01\n',
      'Tags: Projekt\n',
      '## Seite 1\n',
      'AP02SuchmarkerNachImport',
    ],
    'import.md',
    { type: 'text/markdown' },
  );
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () =>
      new TextEncoder().encode(
        '# Demo-Notizen-2.pdf\nDatum: 2026-12-01\nTags: Projekt\n## Seite 1\nAP02SuchmarkerNachImport',
      ).buffer,
  });
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Transkripte importieren' }));
  fireEvent.change(screen.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: { files: [file] },
  });
  expect(await screen.findByText(/1 Transkript zugeordnet/)).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const search = screen.getByRole('searchbox', { name: 'Dokumente suchen' });
  fireEvent.change(search, { target: { value: 'AP02SuchmarkerNachImport' } });
  await waitFor(() =>
    expect(screen.getByTitle('Offene Punkte – Entwurf')).toHaveTextContent('Offene Punkte – Entwurf'),
  );
  const overview = screen.getByRole('list', { name: 'Kachelansicht' });
  expect(within(overview).getByText('Treffer S. 1')).toBeInTheDocument();
  expect(within(overview).getByLabelText('Transkript vorhanden (bearbeitet)')).toBeInTheDocument();

  const documentTile = document.querySelector('[data-document-id="demo-2"]');
  expect(documentTile).not.toBeNull();
  fireEvent.doubleClick(documentTile!);
  expect(await screen.findByRole('dialog')).toHaveAttribute('aria-labelledby', 'viewer-title');
  expect(screen.getByLabelText('Transkript Seite 1')).toHaveValue('AP02SuchmarkerNachImport');
});

it.each(['Picker', 'Drop'])(
  'weist weitere Drops ab und gibt den Fokus nach Escape zurück (%s)',
  async (entry) => {
    render(<App />);
    const trigger = screen.getByRole('button', {
      name: entry === 'Picker' ? 'Transkripte importieren' : 'Hochladen',
    });
    trigger.focus();
    const drop = (name: string) =>
      fireEvent.drop(window, {
        dataTransfer: { types: ['Files'], files: [readableTranscript(name)] },
      });
    if (entry === 'Picker') {
      fireEvent.click(trigger);
      fireEvent.change(screen.getByLabelText('Dateien (.md, .markdown, .txt)'), {
        target: { files: [readableTranscript('erste.md')] },
      });
    } else drop('erste.md');
    const dialog = await screen.findByRole('dialog', { name: 'Offene Transkriptzuordnungen' });
    drop('zweite.md');
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Weitere Dateien wurden nicht übernommen',
    );
    {
      expect(within(dialog).getByRole('list', { name: 'Importergebnisse' })).toHaveTextContent(
        'erste.md',
      );
      expect(
        within(dialog).queryByRole('button', { name: 'Dateien auswählen' }),
      ).not.toBeInTheDocument();
    }
    expect(within(dialog).queryByText('zweite.md')).not.toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  },
);

it('gibt einem Drop ohne Ausgangsfokus nach Escape einen erreichbaren Fokus', async () => {
  render(<App />);
  expect(document.body).toHaveFocus();
  fireEvent.drop(window, {
    dataTransfer: { types: ['Files'], files: [readableTranscript('import.md')] },
  });
  fireEvent.keyDown(await screen.findByRole('dialog'), { key: 'Escape' });
  expect(screen.getByRole('button', { name: 'Nicht zugeordnet' })).toHaveFocus();
});

it('stellt Demo-Transkript, Themen, Suche und Pending in derselben App wieder her', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    render(<App />);
    const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
    const reset = () => {
      click('Einstellungen');
      click('Demo-Daten neu laden');
    };
    const input = screen.getByRole('searchbox');
    click('Neues Thema auf oberster Ebene');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Nur lokal' } });
    click('OK');
    click('Transkripte importieren');
    const text = '# Demo-Notizen-2.pdf\n## Seite 1\nResetmarker\n# fehlt.pdf\n## Seite 1\nWartet';
    const file = new File([text], 'reset.md');
    Object.defineProperty(file, 'arrayBuffer', {
      value: async () => new TextEncoder().encode(text).buffer,
    });
    fireEvent.change(screen.getByLabelText('Dateien (.md, .markdown, .txt)'), {
      target: { files: [file] },
    });
    await screen.findByRole('option', { name: /fehlt.pdf/ });
    click('Schließen');
    click('Einstellungen');
    fireEvent.click(screen.getByRole('radio', { name: 'Dunkel' }));
    fireEvent.click(screen.getByRole('radio', { name: 'In neuem Tab' }));
    click('Tags verwalten');
    click('Neuer Tag');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Nur lokaler Tag' } });
    click('Speichern');
    const tagTable = screen.getByRole('table', { name: 'Tags verwalten' });
    expect(within(tagTable).getByText('Nur lokaler Tag', { selector: 'td' })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    click('Listenansicht');
    fireEvent.change(input, { target: { value: 'Resetmarker' } });
    await screen.findByText('Treffer S. 1');
    reset();
    expect(input).toHaveValue('Resetmarker');
    expect(screen.getByRole('button', { name: 'Nur lokal' })).toBeInTheDocument();

    confirm.mockReturnValue(true);
    reset();
    reset();
    expect(screen.getByRole('searchbox')).toBe(input);
    expect(input).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Nur lokal' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(3);
    click('Einstellungen');
    expect(screen.getByRole('radio', { name: 'Dunkel' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'In neuem Tab' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'System' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Im Overlay' }));
    click('Tags verwalten');
    expect(screen.queryAllByText('Nur lokaler Tag')).toHaveLength(0);
    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Projekt bearbeiten' }),
    ).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    fireEvent.change(input, { target: { value: 'Resetmarker' } });
    await screen.findByText('Keine Treffer');
    click('Transkripte importieren');
    expect(screen.queryByLabelText('Import auswählen')).not.toBeInTheDocument();
  } finally {
    confirm.mockRestore();
  }
}, 15000);

it('verwirft ein nach Dialogschluss und Demo-Reset eintreffendes Transkript', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  try {
    render(<App />);
    const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
    let finish!: (value: ArrayBuffer) => void;
    const file = new File([], 'spaet.md');
    Object.defineProperty(file, 'arrayBuffer', {
      value: () =>
        new Promise<ArrayBuffer>((resolve) => {
          finish = resolve;
        }),
    });
    click('Transkripte importieren');
    fireEvent.change(screen.getByLabelText('Dateien (.md, .markdown, .txt)'), {
      target: { files: [file] },
    });
    await waitFor(() => expect(finish).toBeTypeOf('function'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const input = screen.getByRole('searchbox');
    click('Einstellungen');
    click('Demo-Daten neu laden');
    await act(async () =>
      finish(new TextEncoder().encode('# spaet.pdf\n## Seite 1\nSpaet').buffer),
    );
    expect(screen.getByRole('searchbox')).toBe(input);
    click('Transkripte importieren');
    expect(screen.queryByLabelText('Import auswählen')).not.toBeInTheDocument();
  } finally {
    confirm.mockRestore();
  }
});

it('liefert eine lesbare KU-Vorlage und nimmt Transkriptdateien per Dialog-Drop an', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Transkripte importieren' }));
  const dialog = screen.getByRole('dialog');
  const template = within(dialog).getByRole('link', { name: 'Vorlage herunterladen' });
  expect(template).toHaveAttribute('download', 'Transkripte_Vorlage.md');
  const contents = decodeURIComponent(template.getAttribute('href')!.split(',')[1]);
  expect(parseTranscriptImport(contents, 'Transkripte_Vorlage.md')[0]).toMatchObject({
    fileName: 'Besprechung.pdf',
    pages: [
      { page: 1, text: 'Notizen zur ersten Seite.' },
      { page: 2, text: 'Notizen zur zweiten Seite.' },
    ],
  });
  const file = new File([], 'drop.md');
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () => new TextEncoder().encode('# spaeter.pdf\n## Seite 1\nText').buffer,
  });
  fireEvent.drop(dialog, { dataTransfer: { files: [file], types: ['Files'] } });
  const resolution = within(
    await screen.findByRole('dialog', { name: 'Offene Transkriptzuordnungen' }),
  );
  expect(await resolution.findByRole('option', { name: /spaeter.pdf/ })).toBeInTheDocument();
  expect(resolution.getByRole('list', { name: 'Importergebnisse' })).toHaveTextContent('drop.md');
});

it('lädt ein einzelnes Demo-Dokument aus Übersicht und Viewer als PDF herunter', async () => {
  const blobUrl = vi.fn(() => 'blob:export-test');
  vi.stubGlobal(
    'URL',
    Object.assign(class extends URL {}, {
      createObjectURL: blobUrl,
      revokeObjectURL: vi.fn(),
    }),
  );
  const names: string[] = [];
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  try {
    const { container } = render(<App />);
    const row = container.querySelector<HTMLElement>('[data-document-id="demo-1"]')!;
    fireEvent.click(within(row).getByRole('button', { name: 'Herunterladen' }));
    await waitFor(() => expect(names).toHaveLength(1));
    fireEvent.doubleClick(row);
    fireEvent.click(screen.getByRole('button', { name: 'PDF herunterladen' }));
    await waitFor(() => expect(names).toHaveLength(2));
    expect(names[0]).toMatch(/\.pdf$/i);
    expect(names[1]).toBe(names[0]);
    expect(blobUrl).toHaveBeenCalledWith(expect.objectContaining({ type: 'application/pdf' }));
  } finally {
    click.mockRestore();
    vi.unstubAllGlobals();
  }
});

function readableTranscript(name: string) {
  const file = new File([], name);
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () => new TextEncoder().encode('# spaeter.pdf\n## Seite 1\nText').buffer,
  });
  return file;
}

it.each(['deaktiviert', 'entfernt', 'nicht fokussierbar'])(
  'verwendet Ersatzfokus, wenn der Importauslöser %s ist',
  (mode) => {
    render(<App />);
    const trigger = screen.getByRole('button', { name: 'Transkripte importieren' });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog');
    const focus = vi.spyOn(trigger, 'focus');
    try {
      if (mode === 'deaktiviert') (trigger as HTMLButtonElement).disabled = true;
      if (mode === 'entfernt') trigger.remove();
      if (mode === 'nicht fokussierbar') focus.mockImplementation(() => {});
      fireEvent.keyDown(dialog, { key: 'Escape' });
      expect(screen.getByRole('button', { name: 'Nicht zugeordnet' })).toHaveFocus();
    } finally {
      focus.mockRestore();
    }
  },
);
