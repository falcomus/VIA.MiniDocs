import { expect, test, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import type { components } from '../../backend/contracts/fixture.generated';
import { parseTranscriptImport } from '../src/features/documents/transcriptImport';
import { serializeTranscripts } from '../src/features/documents/transcriptExport';
import {
  BlobReader,
  BlobWriter,
  TextReader,
  TextWriter,
  Uint8ArrayWriter,
  ZipReader,
  ZipWriter,
} from '@zip.js/zip.js';

function waitForResponses(
  page: Page,
  count: number,
  predicate: (response: import('@playwright/test').Response) => boolean,
) {
  return new Promise<import('@playwright/test').Response[]>((resolve) => {
    const matches: import('@playwright/test').Response[] = [];
    const listener = (response: import('@playwright/test').Response) => {
      if (!predicate(response)) return;
      matches.push(response);
      if (matches.length < count) return;
      page.off('response', listener);
      resolve(matches);
    };
    page.on('response', listener);
  });
}

test('importiert und exportiert ein ZIP mit bytegetreuen PDFs und Transkripten', async ({
  page,
}) => {
  const origin = process.env.MINIDOCS_E2E_ORIGIN!;
  await page.goto(origin);
  await loginWorkspace(page, origin, 'browser-ap01');
  const pdf = await readFile(resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf'));
  const suffix = randomUUID();
  const names = Array.from({ length: 5 }, (_, i) => `AP02-${suffix}-${i + 1}.pdf`);
  const sink = new BlobWriter('application/zip');
  const writer = new ZipWriter(sink, { level: 0, useUnicodeFileNames: true });
  for (const name of names) await writer.add(name, new BlobReader(new Blob([pdf])), { level: 0 });
  const transcript = names
    .map(
      (name) =>
        `# ${name}\nDatum: 2026-12-02\nTitel: AP02-Test\n## Seite 1\nAP02-Transkript ${name}`,
    )
    .join('\n');
  await writer.add('Transkripte.md', new TextReader(transcript), { level: 6 });
  await writer.close();
  const archive = await sink.getData();
  const uploads = waitForResponses(
    page,
    names.length,
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith('/api/v1/documents/uploads'),
  );
  const pending = waitForResponses(
    page,
    names.length,
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith('/api/v1/pending-transcripts'),
  );
  await page.getByLabel('PDF-Dateien hochladen').setInputFiles([
    {
      name: 'AP02-Import.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from(await archive.arrayBuffer()),
    },
    { name: 'NurHinweis.docx', mimeType: 'application/octet-stream', buffer: Buffer.from('Word') },
  ]);
  expect((await uploads).map((response) => response.status())).toEqual(names.map(() => 201));
  expect((await pending).map((response) => response.status())).toEqual(names.map(() => 201));
  await expect(page.getByRole('region', { name: 'Importbericht' })).toContainText(
    '5 PDFs importiert · 5 Transkripte zugeordnet · 0 offene Zuordnungen',
  );
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByText(/^Details \(/).click();
  await expect(page.getByRole('list', { name: 'Importergebnisse' })).toContainText('Word-Dateien');
  const sourceIds = new Set(
    await Promise.all(
      (await uploads).map(
        async (response) =>
          ((await response.json()) as components['schemas']['DocumentItem']).document.id,
      ),
    ),
  );

  const firstDocument = page
    .locator('[data-document-id]')
    .filter({ hasText: names[0].replace(/\.pdf$/i, '') });
  const singleStarted = page.waitForEvent('download');
  await firstDocument.getByRole('button', { name: 'Herunterladen', exact: true }).click();
  const single = await singleStarted;
  expect(single.suggestedFilename()).toBe(names[0]);
  expect(await readFile((await single.path())!)).toEqual(pdf);

  for (const name of names) {
    const document = page
      .locator('[data-document-id]')
      .filter({ hasText: name.replace(/\.pdf$/i, '') });
    await expect(document).toBeVisible();
    await document.getByRole('checkbox').check();
  }
  const downloadStarted = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Als ZIP herunterladen' }).click();
  const download = await downloadStarted;
  const downloaded = await readFile((await download.path())!);
  const reader = new ZipReader(
    new BlobReader(
      new Blob([
        downloaded.buffer.slice(
          downloaded.byteOffset,
          downloaded.byteOffset + downloaded.byteLength,
        ) as ArrayBuffer,
      ]),
    ),
  );
  try {
    const entries = await reader.getEntries({ strictness: 'strict' });
    expect(
      entries
        .filter((entry) => !entry.directory)
        .map((entry) => entry.filename)
        .sort(),
    ).toEqual([...names, 'Transkripte.md'].sort());
    for (const name of names) {
      const entry = entries.find((item) => item.filename === name);
      expect(entry?.directory).toBe(false);
      const bytes = await (entry as import('@zip.js/zip.js').FileEntry).getData(
        new Uint8ArrayWriter(),
        {
          checkCrc32: true,
        },
      );
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(
        createHash('sha256').update(pdf).digest('hex'),
      );
    }
    const transcriptEntry = entries.find((entry) => entry.filename === 'Transkripte.md');
    expect(transcriptEntry?.directory).toBe(false);
    const transcriptText = await (transcriptEntry as import('@zip.js/zip.js').FileEntry).getData(
      new TextWriter(),
      { checkCrc32: true },
    );
    for (const name of names) expect(transcriptText).toContain(`AP02-Transkript ${name}`);
  } finally {
    await reader.close();
  }

  await page.getByRole('button', { name: 'Abmelden', exact: true }).click();
  await loginWorkspace(page, origin, 'browser-d7');
  const existingUpload = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith('/api/v1/documents/uploads'),
  );
  await page.getByLabel('PDF-Dateien hochladen').setInputFiles({
    name: names[0],
    mimeType: 'application/pdf',
    buffer: pdf,
  });
  const existing = (await (await existingUpload).json()) as components['schemas']['DocumentItem'];
  await expect(page.getByRole('region', { name: 'Importbericht' })).toContainText(
    '1 PDF importiert',
  );

  const reuploads = waitForResponses(
    page,
    names.length,
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith('/api/v1/documents/uploads'),
  );
  const recreated = waitForResponses(
    page,
    names.length,
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith('/api/v1/pending-transcripts'),
  );
  const assignments = waitForResponses(
    page,
    names.length,
    (response) => response.request().method() === 'POST' && response.url().endsWith('/assign'),
  );
  await page.getByRole('button', { name: 'Papierkorb', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Papierkorb' })).toBeVisible();
  await dropZip(page, downloaded);
  expect((await reuploads).map((response) => response.status())).toEqual(names.map(() => 201));
  expect((await recreated).map((response) => response.status())).toEqual(names.map(() => 201));
  const restored = await Promise.all(
    (await assignments).map(async (response) => {
      expect(response.status()).toBe(200);
      expect(response.request().postDataJSON().conflictAction).toBe('cancel');
      expect(response.request().headers()['if-match']).toBeTruthy();
      expect(response.request().headers()['x-transcript-if-match']).toBeTruthy();
      return (await response.json()) as components['schemas']['PendingAssignmentResult'];
    }),
  );
  expect(restored.map(({ pending }) => pending.fileName).sort()).toEqual([...names].sort());
  const report = page.getByRole('region', { name: 'Importbericht' });
  await expect(report).toBeInViewport();
  await expect(report.getByRole('status')).toHaveText(
    '5 PDFs importiert · 5 Transkripte zugeordnet · 0 offene Zuordnungen · 0 Fehler',
  );
  await report.getByRole('button', { name: 'Importbericht schließen' }).click();
  await expect(report).toHaveCount(0);
  await page.getByRole('button', { name: 'Zurück zu Dokumenten' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const old = await page.request.get(
    origin + '/api/v1/documents/' + existing.document.id + '/transcript',
  );
  expect(await old.json()).toMatchObject({ present: false });
  for (const entry of restored) {
    const id = entry.document.document.id;
    expect(sourceIds.has(id)).toBe(false);
    expect(id).not.toBe(existing.document.id);
    const stored = await page.request.get(origin + '/api/v1/documents/' + id + '/transcript');
    expect(await stored.json()).toMatchObject({
      present: true,
      pages: [{ page: 1, text: 'AP02-Transkript ' + entry.pending.fileName }],
    });
    const document = page.locator('[data-document-id="' + id + '"]');
    const started = page.waitForEvent('download');
    await document.getByRole('button', { name: 'Herunterladen', exact: true }).click();
    const downloaded = await started;
    expect(downloaded.suggestedFilename()).toBe(entry.pending.fileName);
    expect(await readFile((await downloaded.path())!)).toEqual(pdf);
  }
});

test('exportiert gleichnamige Originale mit getrennten Transkripten und reimportiert sie im anderen Workspace', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const origin = process.env.MINIDOCS_E2E_ORIGIN!;
  await page.goto(origin);
  await loginWorkspace(page, origin, 'browser-ap01');
  const fileName = `Ärger-${randomUUID()}.pdf`;
  const firstPdf = await readFile(
    resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf'),
  );
  const secondPdf = Buffer.concat([firstPdf, Buffer.from('\n')]);
  const texts = ['Gleiche Datei – erste Fassung', 'Zweite Fassung\r\n## Seite 99\n'];
  const originals = new Map<string, Buffer>();
  const report = page.getByRole('region', { name: 'Importbericht' });
  for (const [index, pdf] of [firstPdf, secondPdf].entries()) {
    const markdown = serializeTranscripts([
      {
        fileName,
        sourceName: 'Transkripte.md',
        meta: {
          date: '2026-12-02',
          topic: 'Nur informativ',
          title: 'Rundlauf ' + index,
          tags: 'Rundlauftest',
        },
        pages: [{ page: 1, text: texts[index] }],
      },
    ]).text;
    const writer = new ZipWriter(new BlobWriter('application/zip'), { level: 0 });
    await writer.add(fileName, new BlobReader(new Blob([pdf])));
    await writer.add('Transkripte.md', new TextReader(markdown));
    const source = await writer.close();
    const assigned = page.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().endsWith('/assign'),
    );
    await dropZip(page, Buffer.from(await source.arrayBuffer()));
    const result = await assigned;
    expect(result.status()).toBe(200);
    const { document } = (await result.json()) as components['schemas']['PendingAssignmentResult'];
    expect(document.document.fileName).toBe(fileName);
    originals.set(document.document.id, pdf);
    await expect(report).toContainText('1 PDF importiert · 1 Transkript zugeordnet');
    await report.getByRole('button', { name: 'Importbericht schließen' }).click();
  }
  for (const id of originals.keys()) {
    const row = page.locator(`[data-document-id="${id}"]`);
    await expect(row).toContainText(fileName);
    await row.getByRole('checkbox').check();
  }
  const started = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Als ZIP herunterladen' }).click();
  const saved = await started;
  const downloaded = await readFile((await saved.path())!);
  const reader = new ZipReader(new BlobReader(new Blob([downloaded])));
  const exported = new Map<string, { bytes: Buffer; index: number }>();
  try {
    const entries = await reader.getEntries({ strictness: 'strict' });
    expect(entries).toHaveLength(3);
    expect(entries.every((entry) => entry.compressionMethod === 0)).toBe(true);
    const markdown = entries.find((entry) => entry.filename === 'Transkripte.md')!;
    const contents = await (markdown as import('@zip.js/zip.js').FileEntry).getData(
      new TextWriter(),
      { checkCrc32: true },
    );
    const parsed = parseTranscriptImport(contents, 'Transkripte.md');
    expect(parsed).toHaveLength(2);
    expect(parsed.map((entry) => entry.fileName).sort()).toEqual(
      [fileName, fileName.replace(/\.pdf$/, '_2.pdf')].sort(),
    );
    for (const block of parsed) {
      const index = texts.indexOf(block.pages[0].text);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(block.meta).toMatchObject({
        date: '2026-12-02',
        title: 'Rundlauf ' + index,
        tags: 'Rundlauftest',
      });
      const entry = entries.find((item) => item.filename === block.fileName)!;
      const bytes = await (entry as import('@zip.js/zip.js').FileEntry).getData(
        new Uint8ArrayWriter(),
        { checkCrc32: true },
      );
      expect(Buffer.from(bytes)).toEqual(index === 0 ? firstPdf : secondPdf);
      exported.set(block.fileName, { bytes: Buffer.from(bytes), index });
    }
  } finally {
    await reader.close();
  }
  await page.getByRole('button', { name: 'Abmelden', exact: true }).click();
  await loginWorkspace(page, origin, 'browser-d7');
  const completed = waitForResponses(
    page,
    2,
    (response) => response.request().method() === 'POST' && response.url().endsWith('/assign'),
  );
  await dropZip(page, downloaded);
  await expect(report).toContainText(
    '2 PDFs importiert · 2 Transkripte zugeordnet · 0 offene Zuordnungen',
  );
  for (const response of await completed) {
    expect(response.status()).toBe(200);
    const { document, pending } =
      (await response.json()) as components['schemas']['PendingAssignmentResult'];
    const expected = exported.get(pending.fileName)!;
    expect(originals.has(document.document.id)).toBe(false);
    expect(document.document).toMatchObject({
      fileName: pending.fileName,
      documentDate: '2026-12-02',
      title: 'Rundlauf ' + expected.index,
    });
    expect(document.document.tagIds).toHaveLength(1);
    const resource = `${origin}/api/v1/documents/${document.document.id}`;
    const transcript = await page.request.get(resource + '/transcript');
    expect(await transcript.json()).toMatchObject({
      pages: [{ page: 1, text: texts[expected.index] }],
    });
    const pdf = await page.request.get(resource + '/content');
    expect(pdf.ok()).toBe(true);
    expect(await pdf.body()).toEqual(expected.bytes);
  }
});

test('zieht mehrere persistent ausgewählte Dokumente in den Papierkorb', async ({ page }) => {
  const origin = process.env.MINIDOCS_E2E_ORIGIN!;
  await page.goto(origin);
  await loginWorkspace(page, origin, 'browser-ap01');
  const pdf = await readFile(resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf'));
  await page.getByLabel('PDF-Dateien hochladen').setInputFiles([
    { name: 'AP01-Drag-A.pdf', mimeType: 'application/pdf', buffer: pdf },
    { name: 'AP01-Drag-B.pdf', mimeType: 'application/pdf', buffer: pdf },
  ]);
  const first = page.locator('[data-document-id]').filter({ hasText: 'AP01-Drag-A' });
  const second = page.locator('[data-document-id]').filter({ hasText: 'AP01-Drag-B' });
  await expect(first).toBeVisible();
  await expect(second).toBeVisible();
  const firstId = await first.getAttribute('data-document-id');
  const secondId = await second.getAttribute('data-document-id');
  await first.getByRole('checkbox').check();
  await second.getByRole('checkbox').check();
  const firstTrash = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith(`/documents/${firstId}/trash`),
  );
  const secondTrash = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith(`/documents/${secondId}/trash`),
  );
  await first.dragTo(page.getByRole('button', { name: 'Papierkorb', exact: true }));
  expect((await firstTrash).status()).toBe(200);
  expect((await secondTrash).status()).toBe(200);
  await expect(first).toHaveCount(0);
  await expect(second).toHaveCount(0);
  await page.getByRole('button', { name: 'Papierkorb', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: /AP01-Drag-A/ })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /AP01-Drag-B/ })).toBeVisible();
  await page.getByRole('button', { name: 'Alle auswählen' }).click();
  await page.getByRole('button', { name: 'Wiederherstellen' }).click();
  await expect(page.getByText('Der Papierkorb ist leer.')).toBeVisible();
});

test('Papierkorb: Wiederherstellen und bestätigtes endgültiges Löschen', async ({ page }) => {
  const origin = process.env.MINIDOCS_E2E_ORIGIN!;
  await page.goto(origin);
  await loginWorkspace(page, origin, 'browser-ap01');
  const upload = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith('/api/v1/documents/uploads'),
  );
  await page.getByLabel('PDF-Dateien hochladen').setInputFiles({
    name: 'AP01-Papierkorb.pdf',
    mimeType: 'application/pdf',
    buffer: await readFile(resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf')),
  });
  const response = await upload;
  expect(response.status()).toBe(201);
  const { document } = (await response.json()) as components['schemas']['DocumentItem'];
  const card = page.locator(`[data-document-id="${document.id}"]`);
  await expect(card).toBeVisible();
  await card.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'In den Papierkorb' }).click();
  await expect(card).toHaveCount(0);
  // Simulate an existing server-side purge in a fresh tab without client correlation.
  await page.route('**/api/v1/trash', async (route) => {
    const response = await route.fetch();
    const data = (await response.json()) as {
      items: { document: { id: string; availability: string } }[];
    };
    for (const entry of data.items)
      if (entry.document.id === document.id) entry.document.availability = 'delete_pending';
    await route.fulfill({ response, json: data });
  });
  await page.route(`**/api/v1/trash/${document.id}/delete-status`, async (route) => {
    await route.fulfill({
      status: 200,
      json: { state: 'delete_in_flight', operationId: document.id },
    });
  });
  await page.evaluate(() => sessionStorage.removeItem('minidocs-delete-recovery-v1'));
  await page.getByRole('button', { name: 'Papierkorb', exact: true }).click();
  await expect(page.getByText('Löschung läuft')).toBeVisible();
  const secondTab = await page.context().newPage();
  await secondTab.goto('about:blank');
  await secondTab.bringToFront();
  await page.bringToFront();
  await expect(page.getByText('Löschung läuft')).toBeVisible();
  await secondTab.close();
  await page.unroute('**/api/v1/trash');
  await page.unroute(`**/api/v1/trash/${document.id}/delete-status`);
  await page.getByRole('button', { name: 'Zurück zu Dokumenten' }).click();
  await page.getByRole('button', { name: 'Papierkorb', exact: true }).click();
  await page.getByRole('checkbox', { name: /AP01-Papierkorb/ }).check();
  await page.getByRole('button', { name: 'Wiederherstellen' }).click();
  await expect(page.getByText('Der Papierkorb ist leer.')).toBeVisible();
  await page.getByRole('button', { name: 'Zurück zu Dokumenten' }).click();
  await expect(card).toBeVisible();
  await card.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'In den Papierkorb' }).click();
  await page.getByRole('button', { name: 'Papierkorb', exact: true }).click();
  await page.getByRole('checkbox', { name: /AP01-Papierkorb/ }).check();
  await page.getByRole('button', { name: 'Endgültig löschen' }).click();
  const dialog = page.getByRole('dialog', { name: 'Endgültig löschen?' });
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(page.getByRole('checkbox', { name: /AP01-Papierkorb/ })).toBeVisible();
  await page.getByRole('button', { name: 'Endgültig löschen' }).click();
  const purge = page.waitForResponse(
    (reply) =>
      reply.request().method() === 'DELETE' && reply.url().endsWith(`/api/v1/trash/${document.id}`),
  );
  await page
    .getByRole('dialog', { name: 'Endgültig löschen?' })
    .getByRole('button', { name: 'Endgültig löschen' })
    .click();
  expect((await purge).status()).toBe(202);
  await expect(page.getByRole('checkbox', { name: /AP01-Papierkorb/ })).toHaveCount(0);
});

test('persistenter PDF-Import, Viewer und Reload verwenden dieselbe Datei', async ({ page }) => {
  const origin = process.env.MINIDOCS_E2E_ORIGIN!;
  await page.goto(origin);
  await loginWorkspace(page, origin, 'browser-d6');
  const file = resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf');
  const uploaded = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith('/api/v1/documents/uploads'),
  );
  const pagesSaved = page.waitForResponse(
    (response) => response.request().method() === 'PUT' && response.url().endsWith('/page-count'),
  );
  await page.getByLabel('PDF-Dateien hochladen').setInputFiles(file);
  expect((await uploaded).status()).toBe(201);
  const pageCountResponse = await pagesSaved;
  expect(pageCountResponse.status()).toBe(200);
  expect(pageCountResponse.request().postDataJSON()).toMatchObject({ source: 'pdf_import' });
  const pageCount = (await pageCountResponse.json()).document.pageCount as number;
  expect(pageCount).toBeGreaterThan(0);
  const document = page
    .locator('[data-document-id]')
    .filter({ hasText: '30_Archivhandbuch_Wellenhain' });
  await expect(document).toBeVisible();
  await page.reload();
  await expect(document).toBeVisible();
  const documentId = await document.getAttribute('data-document-id');
  const persisted = await page.request.get(`${origin}/api/v1/documents/${documentId}`);
  expect(persisted.ok()).toBe(true);
  expect((await persisted.json()).document.pageCount).toBe(pageCount);
  const downloadStarted = page.waitForEvent('download');
  await document.getByRole('button', { name: 'Herunterladen', exact: true }).click();
  const download = await downloadStarted;
  const downloadedPath = await download.path();
  expect(downloadedPath).not.toBeNull();
  const digest = (data: Buffer) => createHash('sha256').update(data).digest('hex');
  expect(digest(await readFile(downloadedPath!))).toBe(digest(await readFile(file)));
  await document.dblclick();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Schließen' })).toBeVisible();
  await expect(page.getByRole('dialog').locator('canvas').first()).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).click();
  const opened = page.waitForEvent('popup');
  await document.getByRole('button', { name: 'In neuem Tab öffnen' }).click();
  const tab = await opened;
  try {
    await expect(tab.getByRole('dialog').locator('canvas').first()).toBeVisible();
    const tabDownload = tab.waitForEvent('download');
    await tab.getByRole('button', { name: 'PDF herunterladen' }).click();
    const savedFromTab = await tabDownload;
    expect(digest(await readFile((await savedFromTab.path())!))).toBe(digest(await readFile(file)));
    await page.getByRole('button', { name: 'Abmelden' }).click();
    await tab.bringToFront();
    await tab.evaluate(() => globalThis.document.dispatchEvent(new Event('visibilitychange')));
    await expect(tab.getByRole('heading', { name: 'Anmelden' })).toBeVisible();
    await expect(tab.getByRole('dialog')).toHaveCount(0);
  } finally {
    await tab.close();
  }
});

test('persistenter D7-Ablauf: Import, Zuordnung, Bearbeitung und Suche nach Neuanmeldung', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const origin = process.env.MINIDOCS_E2E_ORIGIN!;
  const title = 'D7-Browser-Transkript';
  const fileName = `${title}.pdf`;
  const original = 'Ursprünglicher Transkripttext';
  const searchTerm = 'D7SuchankerWellenhain';
  const edited = `Überarbeitet: ${searchTerm}`;
  const login = async () => {
    await loginWorkspace(page, origin, 'browser-d7');
  };
  const logout = async () => {
    await page.getByRole('button', { name: 'Abmelden', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Anmelden', exact: true })).toBeVisible();
  };

  await page.goto(origin);
  await login();
  // Reuse the real multipage fixture under a distinct filename in the disposable workspace.
  const upload = page.waitForResponse(
    (reply) =>
      reply.request().method() === 'POST' && reply.url() === `${origin}/api/v1/documents/uploads`,
  );
  const pagesSaved = page.waitForResponse(
    (reply) => reply.request().method() === 'PUT' && reply.url().endsWith('/page-count'),
  );
  await page.getByLabel('PDF-Dateien hochladen').setInputFiles({
    name: fileName,
    mimeType: 'application/pdf',
    buffer: await readFile(resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf')),
  });
  const uploaded = await upload;
  expect(uploaded.status()).toBe(201);
  const { document: uploadedDocument } =
    (await uploaded.json()) as components['schemas']['DocumentItem'];
  const documentId = uploadedDocument.id;
  const document = page.locator(`[data-document-id="${documentId}"]`);
  const counted = await pagesSaved;
  expect(counted.status()).toBe(200);
  expect(counted.url()).toContain(`/documents/${documentId}/`);
  const countedDocument = (await counted.json()) as components['schemas']['DocumentItem'];
  expect(Number(countedDocument.document.pageCount)).toBeGreaterThanOrEqual(2);
  await expect(document).toBeVisible();

  const pendingPath = `${origin}/api/v1/pending-transcripts`;
  const transcriptPath = `${origin}/api/v1/documents/${documentId}/transcript`;
  const importDialog = page.getByRole('dialog', { name: 'Transkripte importieren' });
  const openImport = () => page.getByRole('button', { name: 'Transkripte importieren' }).click();
  await openImport();
  const created = page.waitForResponse(
    (reply) => reply.request().method() === 'POST' && reply.url() === pendingPath,
  );
  const checked = page.waitForResponse(
    (reply) => reply.request().method() === 'GET' && reply.url() === transcriptPath,
  );
  const assigned = page.waitForResponse(
    (reply) => reply.request().method() === 'POST' && reply.url().endsWith('/assign'),
  );
  await importDialog.getByLabel('Dateien (.md, .markdown, .txt)').setInputFiles({
    name: 'D7-Browser.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('# ' + fileName + '\n## Seite 1\nEinleitung\n## Seite 2\n' + original),
  });
  const imported = await created;
  expect(imported.status()).toBe(201);
  const pending = (await imported.json()) as components['schemas']['PendingTranscriptDto'];
  expect(pending).toMatchObject({
    fileName,
    status: 'pending',
    candidateDocumentIds: [documentId],
  });
  const before = await checked;
  expect(await before.json()).toMatchObject({ present: false });
  const assignment = await assigned;
  expect(assignment.status()).toBe(200);
  expect(assignment.request().postDataJSON().conflictAction).toBe('only_unique');
  expect(assignment.request().headers()['if-match']).toBe(pending.etag);
  expect(assignment.request().headers()['x-transcript-if-match']).toBe(
    await before.headerValue('etag'),
  );
  const assignmentResult =
    (await assignment.json()) as components['schemas']['PendingAssignmentResult'];
  expect(assignmentResult).toMatchObject({
    pending: { id: pending.id, status: 'matched' },
    document: { document: { id: documentId } },
  });
  await expect(page.getByRole('region', { name: 'Importbericht' })).toContainText(
    '1 Transkript zugeordnet',
  );
  await expect(importDialog).toHaveCount(0);
  await logout();
  await login();

  await document.dblclick();
  const viewer = page.getByRole('dialog');
  const editor = viewer.getByRole('textbox', { name: 'Transkript Seite 2', exact: true });
  await expect(editor).toHaveValue(original);
  await editor.fill(edited);
  await expect(viewer.getByRole('button', { name: 'Schließen', exact: true })).toBeDisabled();
  const saved = page.waitForResponse(
    (reply) => reply.request().method() === 'PUT' && reply.url() === `${transcriptPath}/pages/2`,
  );
  await viewer.getByRole('button', { name: 'Speichern', exact: true }).click();
  const stored = await saved;
  expect(stored.status()).toBe(200);
  expect(stored.request().headers()['if-match']).toBe(assignmentResult.transcriptEtag);
  expect(await stored.json()).toMatchObject({
    present: true,
    edited: true,
    pages: [
      { page: 1, text: 'Einleitung' },
      { page: 2, text: edited },
    ],
  });
  await expect(viewer.getByText('Transkript gespeichert.', { exact: true })).toBeVisible();
  await viewer.getByRole('button', { name: 'Schließen', exact: true }).click();
  await logout();
  await login();

  // The token is unique to page 2 and absent from the filename and title.
  await page.getByRole('button', { name: 'Volltext inkl. Transkripte', exact: true }).click();
  const searched = page.waitForResponse((reply) => {
    const url = new URL(reply.url());
    return (
      reply.request().method() === 'GET' &&
      url.origin === origin &&
      url.pathname === '/api/v1/search' &&
      url.searchParams.get('q') === searchTerm &&
      url.searchParams.get('mode') === 'full'
    );
  });
  await page.getByRole('searchbox', { name: 'Dokumente suchen' }).fill(searchTerm);
  const found = await searched;
  expect(found.status()).toBe(200);
  const results = (await found.json()) as components['schemas']['PageOfSearchResultDto'];
  expect(results.items).toHaveLength(1);
  expect(results.items[0]).toMatchObject({ document: { id: documentId }, hit: { page: 2 } });
  await expect(document.getByText('Treffer S. 2', { exact: true })).toBeVisible();
  await document.dblclick();
  await expect(editor).toHaveValue(edited);
  await expect(viewer.locator('[data-pdf-page="2"] canvas')).toBeVisible();
  await expect(viewer.getByLabel('Seite', { exact: true })).toHaveValue('2');
  await expect(viewer.getByRole('button', { name: 'Seite 2', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await viewer.getByRole('button', { name: 'Schließen', exact: true }).click();
});

async function loginWorkspace(page: Page, origin: string, userName: string) {
  await page.getByLabel('Benutzername').fill(userName);
  await page.getByLabel('Passwort').fill(process.env.MINIDOCS_E2E_ADMIN_PASSWORD!);
  const login = page.waitForResponse(
    (reply) =>
      reply.request().method() === 'POST' && reply.url() === `${origin}/api/v1/session/login`,
  );
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
  expect((await login).status(), `Login ${userName}: HTTP-Status`).toBe(200);
  await expect(page.getByRole('region', { name: 'Dokumentübersicht' })).toBeVisible();
}

async function dropZip(page: Page, zip: Buffer) {
  await page.evaluate((base64) => {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([bytes], 'AP02-Reimport.zip', { type: 'application/zip' }));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
  }, zip.toString('base64'));
}
