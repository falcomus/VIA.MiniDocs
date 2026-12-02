import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const origin = process.env.MINIDOCS_ACCEPTANCE_ORIGIN;
const password = process.env.MINIDOCS_ACCEPTANCE_PASSWORD;
if (!origin || !password || !/^https:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw new Error('Invalid local test environment');
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ ignoreHTTPSErrors: true });
const page = await context.newPage();
async function login(name) {
  await page.getByLabel('Benutzername').fill(name);
  await page.getByLabel('Passwort').fill(password);
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
  await page.getByLabel('PDF-Dateien hochladen').waitFor({ state: 'attached' });
}
try {
  await page.goto(origin);
  await login('acceptance-a');
  const path = resolve('demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf');
  const uploaded = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/api/v1/documents/uploads'));
  await page.getByLabel('PDF-Dateien hochladen').setInputFiles(path);
  if ((await uploaded).status() !== 201) throw new Error('Upload failed');
  const documents = page.locator('[data-document-id]').filter({ hasText: '30_Archivhandbuch_Wellenhain' });
  const document = documents.first();
  await document.waitFor({ state: 'visible' });
  await page.reload();
  await document.waitFor({ state: 'visible' });
  const pending = page.waitForEvent('download');
  await document.getByRole('link', { name: 'Herunterladen' }).click();
  const download = await pending;
  const digest = async p => createHash('sha256').update(await readFile(p)).digest('hex');
  if (await digest(path) !== await digest(await download.path())) throw new Error('Download hash differs');
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await login('acceptance-b');
  if (await documents.count()) throw new Error('Foreign document visible');
  console.log('PASS: login A/B, upload, reload, download SHA-256, workspace isolation');
} finally {
  await context.close();
  await browser.close();
}
