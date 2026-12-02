import { expect, test, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import type { components } from '../../backend/contracts/fixture.generated';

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
  await document.getByRole('link', { name: 'Herunterladen' }).click();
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
  await importDialog.getByLabel('Dateien (.md, .markdown, .txt)').setInputFiles({
    name: 'D7-Browser.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(`# ${fileName}\n## Seite 1\nEinleitung\n## Seite 2\n${original}\n`, 'utf8'),
  });
  const created = page.waitForResponse(
    (reply) => reply.request().method() === 'POST' && reply.url() === pendingPath,
  );
  await importDialog.getByRole('button', { name: 'Importieren', exact: true }).click();
  const imported = await created;
  expect(imported.status()).toBe(201);
  const pending = (await imported.json()) as components['schemas']['PendingTranscriptDto'];
  expect(pending).toMatchObject({
    fileName,
    status: 'pending',
    candidateDocumentIds: [documentId],
  });
  await expect(
    importDialog.getByText('1 Transkriptimporte bestätigt.', { exact: true }),
  ).toBeVisible();
  await importDialog.getByRole('button', { name: 'Schließen', exact: true }).click();
  await logout();
  await login();

  // Even an unambiguous import remains pending across sessions until explicitly assigned.
  await openImport();
  const pendingEntry = importDialog.getByLabel('Import auswählen');
  await expect(pendingEntry.locator(`option[value="${pending.id}"]`)).toHaveCount(1);
  await pendingEntry.selectOption(pending.id);
  const candidate = importDialog.getByLabel('Passendes PDF');
  await expect(candidate).toHaveValue('');
  await expect(importDialog.getByRole('button', { name: 'Zuordnung prüfen' })).toBeDisabled();
  await candidate.selectOption(documentId);
  const checked = page.waitForResponse(
    (reply) => reply.request().method() === 'GET' && reply.url() === transcriptPath,
  );
  await importDialog.getByRole('button', { name: 'Zuordnung prüfen' }).click();
  const before = await checked;
  expect(before.status()).toBe(200);
  expect(await before.json()).toMatchObject({ present: false });
  const assigned = page.waitForResponse(
    (reply) =>
      reply.request().method() === 'POST' && reply.url() === `${pendingPath}/${pending.id}/assign`,
  );
  await importDialog.getByRole('button', { name: 'Zuordnung bestätigen' }).click();
  const assignment = await assigned;
  expect(assignment.status()).toBe(200);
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
  await expect(
    importDialog.getByText('Keine wartenden Transkripte.', { exact: true }),
  ).toBeVisible();
  await importDialog.getByRole('button', { name: 'Schließen', exact: true }).click();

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
