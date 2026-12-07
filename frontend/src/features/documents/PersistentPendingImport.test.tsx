import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { ApiClient } from '../auth/api';
import { PersistentApp } from './PersistentApp';

type Pending = components['schemas']['PendingTranscriptDto'];
type DocumentItem = components['schemas']['DocumentItem'];
const endpoint = '/api/v1/pending-transcripts';
const meta = { date: null, topic: 'Quelle', title: 'Quelltitel', tags: 'Projekt' };
const row: Pending = {
  id: 'pending-1',
  fileName: 'A.pdf',
  sourceName: 'Quelle.md',
  meta,
  status: 'pending',
  importedAt: '2026-11-30T12:00:00Z',
  candidateDocumentIds: ['first', 'second'],
  etag: '"7"',
};
function item(id: string): DocumentItem {
  return {
    document: {
      id,
      title: id,
      fileName: 'A.pdf',
      kind: 'note',
      documentDate: null,
      topicId: 'inbox',
      tagIds: [],
      pageCount: 2,
      availability: 'missing',
      deletedAt: null,
      transcriptStatus: 'missing',
    },
    etag: '"2"',
  };
}
function reply(data: unknown, status = 200, etag?: string) {
  return new Response(JSON.stringify(data), { status, headers: etag ? { ETag: etag } : {} });
}
function textFile(name: string, text: string) {
  const bytes = new TextEncoder().encode(text);
  const file = new File([text], name);
  Object.defineProperty(file, 'arrayBuffer', { value: async () => bytes.buffer });
  return file;
}
afterEach(() => vi.unstubAllGlobals());

function setup({
  present = true,
  unknownCreate = false,
  unknownAssign = false,
  assignConflict = false,
  candidates = row.candidateDocumentIds,
  additionalRows = [],
  discardFailure = false,
}: {
  present?: boolean;
  unknownCreate?: boolean;
  unknownAssign?: boolean;
  assignConflict?: boolean;
  candidates?: string[];
  additionalRows?: Pending[];
  discardFailure?: boolean;
} = {}) {
  let pending = [{ ...row, candidateDocumentIds: candidates }, ...additionalRows];
  const writes: { path: string; method: string; headers: Headers; body: unknown }[] = [];
  const api = new ApiClient();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      if (path === '/api/v1/topics')
        return reply([
          {
            topic: { id: 'inbox', name: 'Nicht zugeordnet', parentId: null, isSystem: true },
            etag: '"1"',
          },
        ]);
      if (path === '/api/v1/documents')
        return reply({ items: [item('first'), item('second')], nextCursor: null });
      if (path === '/api/v1/tags') return reply({ items: [], nextCursor: null });
      if (path === '/api/v1/upload-requests/recovery') return reply({ requestId: null });
      if (path === '/api/v1/antiforgery') return reply({ requestToken: 'csrf' });
      if (method === 'GET' && path.startsWith(endpoint))
        return reply({ items: pending, nextCursor: null });
      if (path.endsWith('/transcript'))
        return reply({ present, edited: false, pages: [] }, 200, '"19"');
      const body = init?.body ? (JSON.parse(String(init.body)) as unknown) : undefined;
      writes.push({ path, method, headers: new Headers(init?.headers), body });
      if (path === endpoint && method === 'POST') {
        if (unknownCreate) throw new TypeError('connection lost');
        const fileName = (body as { fileName: string }).fileName;
        return reply(
          { ...row, fileName, candidateDocumentIds: fileName === 'A.pdf' ? candidates : [] },
          201,
          '"7"',
        );
      }
      if (path.endsWith('/assign')) {
        if (unknownAssign) throw new TypeError('connection lost');
        if (assignConflict) return reply({ code: 'version_mismatch' }, 412);
        pending = [];
        return reply({
          pending: { ...row, status: 'matched' },
          document: item('second'),
          transcriptEtag: '"20"',
          sourceMeta: meta,
          sourceName: 'Quelle.md',
          warnings: ['topic_not_applied'],
        });
      }
      if (method === 'DELETE') {
        if (discardFailure) throw new TypeError('connection lost');
        pending = pending.filter((entry) => path !== `${endpoint}/${entry.id}`);
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request ${path}`);
    }),
  );
  render(
    <PersistentApp
      api={api}
      userId="user"
      workspaceId="workspace-pending"
      revalidation={0}
      onSessionChanged={vi.fn()}
      actions={null}
    />,
  );
  return { writes, api };
}
async function open() {
  const trigger = await screen.findByRole('button', { name: 'Transkripte importieren' });
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = within(screen.getByRole('dialog'));
  await dialog.findByRole('option', { name: /A.pdf/ });
  return { dialog, trigger };
}
function choose(dialog: ReturnType<typeof within>) {
  fireEvent.change(dialog.getByLabelText('Import auswählen'), { target: { value: row.id } });
}

it('verlangt eine PDF-Entscheidung und die ausdrückliche Ersetzbestätigung mit beiden ETags', async () => {
  const { writes } = setup();
  const { dialog } = await open();
  choose(dialog);
  expect(dialog.getByText(/Mehrere gleichnamige PDFs/)).toBeInTheDocument();
  expect(dialog.getByRole('button', { name: 'Zuordnung prüfen' })).toBeDisabled();
  fireEvent.change(dialog.getByLabelText('Passendes PDF'), { target: { value: 'second' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Zuordnung prüfen' }));
  const replace = await dialog.findByRole('button', { name: 'Vorhandenes Transkript ersetzen' });
  expect(writes).toHaveLength(0);
  fireEvent.click(replace);
  await dialog.findByText(/Transkript zugeordnet/);
  expect(writes).toHaveLength(1);
  expect(writes[0].path).toBe(`${endpoint}/${row.id}/assign`);
  expect(writes[0].body).toEqual({ documentId: 'second', conflictAction: 'replace' });
  expect(writes[0].headers.get('If-Match')).toBe('"7"');
  expect(writes[0].headers.get('X-Transcript-If-Match')).toBe('"19"');
  expect(dialog.getByText(/Quellthema nicht übernommen/)).toBeInTheDocument();
});

it('sperrt die Sammelzuordnung ohne PDF-Kandidaten, aber nicht das Verwerfen', async () => {
  const { writes } = setup({ candidates: [] });
  const { dialog } = await open();
  fireEvent.click(dialog.getByRole('checkbox', { name: 'Auswählen: A.pdf' }));
  expect(dialog.getByRole('button', { name: 'Sichere Auswahl zuordnen' })).toBeDisabled();
  expect(dialog.getByText(/Kein passendes PDF in der Auswahl/)).toBeInTheDocument();
  expect(dialog.getByRole('button', { name: 'Auswahl verwerfen …' })).toBeEnabled();
  expect(writes).toHaveLength(0);
});

it('lässt einen Import ohne PDF stehen und verwirft ihn nur nach Bestätigung', async () => {
  const { writes } = setup({ candidates: [] });
  const { dialog, trigger } = await open();
  choose(dialog);
  expect(dialog.getByText(/Kein passendes PDF in der aktuellen Übersicht/)).toBeInTheDocument();
  expect(writes).toHaveLength(0);
  fireEvent.click(dialog.getByRole('button', { name: 'Import verwerfen …' }));
  expect(writes).toHaveLength(0);
  fireEvent.click(dialog.getByRole('button', { name: 'Verwerfen bestätigen' }));
  await dialog.findByText('Transkriptimport verworfen.');
  expect(writes).toHaveLength(1);
  expect(writes[0].method).toBe('DELETE');
  expect(writes[0].headers.get('If-Match')).toBe('"7"');
  fireEvent.click(dialog.getByRole('button', { name: 'Schließen' }));
  expect(trigger).toHaveFocus();
});

it('importiert KU-Blöcke nacheinander und meldet ungültige Dateien ohne POST', async () => {
  const { writes } = setup();
  const { dialog } = await open();
  fireEvent.change(dialog.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: {
      files: [
        textFile('fehler.txt', 'kein Block'),
        textFile(
          'Quelle.markdown',
          '# A.pdf\nTitel: Alpha\n## Seite 1\nText\n# B.pdf\n## Seite 1\nZwei',
        ),
      ],
    },
  });
  fireEvent.click(await screen.findByText(/^Details \(/));
  const report = await screen.findByRole('list', { name: 'Importergebnisse' });
  expect(report).toHaveTextContent(
    /Quelle.markdown.*A.pdf.*Wartet auf Zuordnung.*B.pdf.*Wartet auf Zuordnung/,
  );
  expect(writes).toHaveLength(2);
  expect(writes[0].body).toEqual({
    fileName: 'A.pdf',
    sourceName: 'Quelle.markdown',
    meta: { date: null, topic: null, title: 'Alpha', tags: null },
    pages: [{ page: 1, text: 'Text' }],
  });
  expect(report).toHaveTextContent(/fehler.txt.*Keine Transkriptblöcke/);
});

it('stoppt bei verlorener POST-Antwort ohne automatischen Wiederholungsversuch', async () => {
  const { writes } = setup({ unknownCreate: true });
  const { dialog } = await open();
  fireEvent.change(dialog.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: {
      files: [textFile('Quelle.md', '# A.pdf\n## Seite 1\nText\n# B.pdf\n## Seite 1\nZwei')],
    },
  });
  fireEvent.click(await screen.findByText(/^Details \(/));
  const report = await screen.findByRole('list', { name: 'Importergebnisse' });
  expect(report).toHaveTextContent(/A.pdf.*Unbestätigt.*B.pdf.*Nicht gestartet/);
  expect(writes).toHaveLength(1);
  expect(dialog.queryByRole('button', { name: 'Importieren' })).not.toBeInTheDocument();
});

it('sendet für ein leeres Zieltranskript keine Ersetzfreigabe', async () => {
  const { writes } = setup({ present: false });
  const { dialog } = await open();
  choose(dialog);
  fireEvent.change(dialog.getByLabelText('Passendes PDF'), { target: { value: 'second' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Zuordnung prüfen' }));
  fireEvent.click(await dialog.findByRole('button', { name: 'Zuordnung bestätigen' }));
  await dialog.findByText(/Transkript zugeordnet/);
  expect(writes[0].body).toEqual({ documentId: 'second', conflictAction: 'cancel' });
});

it('behält den wartenden Import bei einem Versionskonflikt und wiederholt den POST nicht', async () => {
  const { writes } = setup({ assignConflict: true });
  const { dialog } = await open();
  choose(dialog);
  fireEvent.change(dialog.getByLabelText('Passendes PDF'), { target: { value: 'second' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Zuordnung prüfen' }));
  fireEvent.click(await dialog.findByRole('button', { name: 'Vorhandenes Transkript ersetzen' }));
  await dialog.findByText(/Zuordnung nicht bestätigt/);
  await waitFor(() => expect(dialog.getByRole('option', { name: /A.pdf/ })).toBeInTheDocument());
  expect(
    dialog.queryByRole('button', { name: 'Vorhandenes Transkript ersetzen' }),
  ).not.toBeInTheDocument();
  expect(writes).toHaveLength(1);
});

it('liest gedroppte Transkripte direkt ein, ohne eine PDF-Zuordnung oder Ersetzung auszulösen', async () => {
  const { writes } = setup();
  await screen.findByRole('button', { name: 'Transkripte importieren' });
  // The global file-drop listeners are installed by a passive effect after rendering.
  await waitFor(() => {
    expect(fireEvent.dragOver(window, { dataTransfer: { types: ['Files'] } })).toBe(false);
  });
  expect(
    fireEvent.drop(window, {
      dataTransfer: {
        types: ['Files'],
        files: [textFile('Drop.txt', '# A.pdf\n## Seite 1\nText')],
      },
    }),
  ).toBe(false);
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Offene Transkriptzuordnungen' }),
  );
  await dialog.findByRole('option', { name: /A.pdf/ });
  expect(dialog.getByRole('list', { name: 'Importergebnisse' })).toHaveTextContent(
    /Drop.txt.*A.pdf.*Wartet auf Zuordnung/,
  );
  expect(dialog.queryByRole('button', { name: 'Importieren' })).not.toBeInTheDocument();
  expect(dialog.queryByLabelText('Dateien (.md, .markdown, .txt)')).not.toBeInTheDocument();
  expect(writes).toHaveLength(1);
  expect(writes[0].method).toBe('POST');
  expect(writes[0].path).toBe(endpoint);
  expect(writes[0].body).toEqual({
    fileName: 'A.pdf',
    sourceName: 'Drop.txt',
    meta: { date: null, topic: null, title: null, tags: null },
    pages: [{ page: 1, text: 'Text' }],
  });
  choose(dialog);
  expect(dialog.getByRole('button', { name: 'Zuordnung prüfen' })).toBeDisabled();
  expect(writes).toHaveLength(1);
});

it('bietet den lokalen Demo-Reset im persistenten Workspace nicht an', async () => {
  const { writes } = setup();
  fireEvent.click(await screen.findByRole('button', { name: 'Einstellungen' }));
  expect(screen.queryByRole('button', { name: 'Demo-Daten neu laden' })).not.toBeInTheDocument();
  expect(writes).toHaveLength(0);
});

it('zeigt die Importvorlage und übernimmt einen Drop in den persistenten Picker', async () => {
  const { writes } = setup();
  const { dialog } = await open();
  expect(dialog.getByRole('link', { name: 'Vorlage herunterladen' })).toHaveAttribute(
    'download',
    'Transkripte_Vorlage.md',
  );
  fireEvent.drop(screen.getByRole('dialog'), {
    dataTransfer: {
      types: ['Files'],
      files: [textFile('ergaenzung.txt', '# A.pdf\n## Seite 1\nText')],
    },
  });
  expect(await screen.findByRole('list', { name: 'Importergebnisse' })).toHaveTextContent(
    'ergaenzung.txt',
  );
  expect(writes).toHaveLength(1);
});

it.each(['Picker', 'Drop'])(
  'meldet unzulässige Transkriptdateien ohne Write (%s)',
  async (method) => {
    const { writes } = setup();
    const { dialog } = await open();
    const files = [new File(['x'], 'Brief.doc'), new File(['x'], 'Daten.bin')];
    if (method === 'Picker') {
      fireEvent.change(dialog.getByLabelText('Dateien (.md, .markdown, .txt)'), {
        target: { files },
      });
    } else {
      fireEvent.drop(screen.getByRole('dialog'), { dataTransfer: { types: ['Files'], files } });
    }
    expect(dialog.getByRole('alert')).toHaveTextContent(
      /Brief.doc.*Word-Dateien.*Daten.bin.*Dateityp/,
    );
    expect(dialog.queryByRole('button', { name: 'Importieren' })).not.toBeInTheDocument();
    expect(writes).toHaveLength(0);
  },
);

it.each([false, true])(
  'verwirft eine Mehrfachauswahl versioniert und stoppt bei ungeklärtem Write (%s)',
  async (discardFailure) => {
    const second = { ...row, id: 'pending-2', fileName: 'B.pdf', etag: '"8"' };
    const { writes } = setup({ additionalRows: [second], discardFailure });
    const { dialog } = await open();
    fireEvent.click(dialog.getByRole('button', { name: 'Alle auswählen' }));
    fireEvent.click(dialog.getByRole('button', { name: 'Auswahl verwerfen …' }));
    expect(writes).toHaveLength(0);
    fireEvent.click(dialog.getByRole('button', { name: 'Abbrechen' }));
    expect(writes).toHaveLength(0);
    fireEvent.click(dialog.getByRole('button', { name: 'Auswahl verwerfen …' }));
    fireEvent.click(dialog.getByRole('button', { name: 'Verwerfen bestätigen' }));
    await dialog.findByText(
      discardFailure ? /Weitere Importe wurden nicht verworfen/ : /2 Transkriptimporte verworfen/,
    );
    expect(writes.map((write) => [write.path, write.headers.get('If-Match')])).toEqual(
      discardFailure
        ? [[`${endpoint}/${row.id}`, '"7"']]
        : [
            [`${endpoint}/${row.id}`, '"7"'],
            [`${endpoint}/${second.id}`, '"8"'],
          ],
    );
  },
);

it('ordnet ein eindeutiges separates Transkript beim Picker direkt mit beiden ETags zu', async () => {
  const { writes } = setup({ present: false, candidates: ['second'] });
  const { dialog } = await open();
  fireEvent.change(dialog.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: { files: [textFile('Quelle.md', '# A.pdf\n## Seite 1\nText')] },
  });
  fireEvent.click(await screen.findByText(/^Details \(/));
  const report = await screen.findByRole('list', { name: 'Importergebnisse' });
  expect(report).toHaveTextContent(/A.pdf.*Bestätigt mit Warnung/);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(writes.map(({ path }) => path)).toEqual([endpoint, endpoint + '/' + row.id + '/assign']);
  expect(writes[1].body).toEqual({ documentId: 'second', conflictAction: 'only_unique' });
  expect(writes[1].headers.get('If-Match')).toBe('"7"');
  expect(writes[1].headers.get('X-Transcript-If-Match')).toBe('"19"');
});

it('behält nach automatisch festgestelltem Versionskonflikt den Import offen und wiederholt den Write nicht', async () => {
  const { writes } = setup({ present: false, candidates: ['second'], assignConflict: true });
  const { dialog } = await open();
  fireEvent.change(dialog.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: { files: [textFile('Quelle.md', '# A.pdf\n## Seite 1\nText')] },
  });
  const pending = within(
    await screen.findByRole('dialog', { name: 'Offene Transkriptzuordnungen' }),
  );
  expect(pending.getByRole('list', { name: 'Importergebnisse' })).toHaveTextContent(
    /Version hat sich geändert/,
  );
  expect(writes).toHaveLength(2);
});

it('lässt ein vorhandenes Zieltranskript unangetastet und öffnet die Einzelentscheidung', async () => {
  const { writes } = setup({ present: true, candidates: ['second'] });
  const { dialog } = await open();
  fireEvent.change(dialog.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: { files: [textFile('Quelle.md', '# A.pdf\n## Seite 1\nNeu')] },
  });
  const pending = within(
    await screen.findByRole('dialog', { name: 'Offene Transkriptzuordnungen' }),
  );
  expect(pending.getByRole('list', { name: 'Importergebnisse' })).toHaveTextContent(
    'Das PDF enthält bereits ein Transkript.',
  );
  expect(writes.map(({ path }) => path)).toEqual([endpoint]);
});

it('stoppt nach einer unbestätigten automatischen Zuordnung vor dem nächsten Transkriptwrite', async () => {
  const { writes } = setup({ present: false, candidates: ['second'], unknownAssign: true });
  const { dialog } = await open();
  fireEvent.change(dialog.getByLabelText('Dateien (.md, .markdown, .txt)'), {
    target: {
      files: [textFile('Quelle.md', '# A.pdf\n## Seite 1\nEins\n# B.pdf\n## Seite 1\nZwei')],
    },
  });
  fireEvent.click(await screen.findByText(/^Details \(/));
  const report = await screen.findByRole('list', { name: 'Importergebnisse' });
  expect(report).toHaveTextContent(/A.pdf.*Unbestätigt.*B.pdf.*Nicht gestartet/);
  expect(writes.map(({ path }) => path)).toEqual([endpoint, endpoint + '/' + row.id + '/assign']);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('verarbeitet eine ausgewählte sichere Zuordnung gemeinsam ohne Ersetzfreigabe', async () => {
  const { writes } = setup({ present: false, candidates: ['second'] });
  const { dialog } = await open();
  fireEvent.click(dialog.getByRole('checkbox', { name: 'Auswählen: A.pdf' }));
  fireEvent.click(dialog.getByRole('button', { name: 'Sichere Auswahl zuordnen' }));
  expect(await dialog.findByText(/1 Transkript zugeordnet/)).toBeInTheDocument();
  expect(writes).toHaveLength(1);
  expect(writes[0].body).toEqual({ documentId: 'second', conflictAction: 'only_unique' });
});
