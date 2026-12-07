import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';

for (const mode of ['Demo', 'Persistent'] as const) {
  test(`${mode}: zieht PDF-Vorschauen einzeln und gemeinsam auf Themen und erlaubt Undo`, async ({
    page,
    browserName,
  }) => {
    await page.goto(mode === 'Demo' ? 'https://127.0.0.1:4179' : process.env.MINIDOCS_E2E_ORIGIN!);
    if (mode === 'Persistent') {
      // The local VIA.Docs double returns a fallback for previews. Keep real workspace writes
      // and supply only the image response needed to exercise a browser-native image drag.
      await page.route('**/api/v1/documents/*/preview', (route) =>
        route.fulfill({
          contentType: 'image/png',
          body: Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aCJ8AAAAASUVORK5CYII=',
            'base64',
          ),
        }),
      );
      await page.getByLabel('Benutzername').fill('browser-d6');
      await page.getByLabel('Passwort').fill(process.env.MINIDOCS_E2E_ADMIN_PASSWORD!);
      await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
    }

    const topics = page.getByRole('navigation', { name: 'Themen' });
    const overview = page.getByRole('region', { name: 'Dokumentübersicht' });
    await expect(overview).toBeVisible();
    await page.getByRole('button', { name: 'Neues Thema auf oberster Ebene' }).click();
    await saveTopic(page, 'Drag-Ziel');
    const target = topics.getByRole('button', { name: 'Drag-Ziel', exact: true });
    await target.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Neues Unterthema' }).click();
    await saveTopic(page, 'Drag-Unterthema');
    const child = topics.getByRole('button', { name: 'Drag-Unterthema', exact: true });
    const expand = topics.getByRole('button', { name: 'Drag-Ziel: Unterthemen aufklappen' });
    if (await expand.isVisible()) await expand.click();

    const inbox = topics.getByRole('button', { name: /^(Nicht zugeordnet|Alle zugeordnet)$/ });
    await inbox.click();
    const pdf = await readFile(resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf'));
    await page.getByLabel('PDF-Dateien hochladen').setInputFiles(
      ['Drag-Beispiel-A.pdf', 'Drag-Beispiel-B.pdf'].map((name) => ({
        name,
        mimeType: 'application/pdf',
        buffer: pdf,
      })),
    );
    const report = page.getByRole('region', { name: 'Importbericht' });
    await expect(report).toContainText('2 PDFs importiert');
    await report.getByRole('button', { name: 'Importbericht schließen' }).click();
    const first = overview.locator('[data-document-id]').filter({ hasText: 'Drag-Beispiel-A' });
    const second = overview.locator('[data-document-id]').filter({ hasText: 'Drag-Beispiel-B' });
    const undo = page.getByRole('button', { name: 'Rückgängig' });

    await page.getByRole('button', { name: 'Kachelansicht' }).click();
    await dragPreview(
      page,
      first.getByRole('img', { name: 'PDF-Vorschau, erste Seite' }),
      target,
      browserName,
    );
    await expect(target).toHaveAttribute('aria-current', 'page');
    await expect(first).toBeVisible();
    await expect(second).toHaveCount(0);
    await expect(page.getByText(/^1 Dokument verschoben\.?$/)).toBeVisible();
    await undo.click();
    await expect(first).toHaveCount(0);
    await inbox.click();

    await page.getByRole('button', { name: 'Listenansicht' }).click();
    await first.getByRole('checkbox').check();
    await second.getByRole('checkbox').check();
    await dragPreview(
      page,
      first.getByRole('img', { name: 'PDF-Vorschau, erste Seite' }),
      child,
      browserName,
    );
    await expect(child).toHaveAttribute('aria-current', 'page');
    await expect(first).toBeVisible();
    await expect(second).toBeVisible();
    await expect(page.getByText(/^2 Dokumente verschoben\.?$/)).toBeVisible();
    await undo.click();
    await expect(first).toHaveCount(0);
    await expect(second).toHaveCount(0);
    await inbox.click();
    await expect(first).toBeVisible();
    await expect(second).toBeVisible();
  });
}

async function saveTopic(page: Page, name: string) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill(name);
  await dialog.locator('button[type=submit]').click();
  await expect(dialog).toHaveCount(0);
}

async function dragPreview(page: Page, source: Locator, target: Locator, browserName: string) {
  const drop = await page.evaluateHandle(() => {
    const observed = { types: [] as string[] };
    window.addEventListener(
      'drop',
      (event) => {
        observed.types = Array.from(event.dataTransfer?.types ?? []);
      },
      { capture: true, once: true },
    );
    return observed;
  });
  try {
    await mouseDrag(page, source, target, browserName);
    await expect
      .poll(() => drop.evaluate(({ types }) => types))
      .toContain('application/x-minidoc-docs');
    expect(await drop.evaluate(({ types }) => types)).not.toContain('Files');
  } finally {
    await drop.dispose();
  }
}

async function mouseDrag(page: Page, source: Locator, target: Locator, browserName: string) {
  await source.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      source.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  await target.scrollIntoViewIfNeeded();
  const start = (await source.boundingBox())!;
  const end = (await target.boundingBox())!;
  const x = end.x + end.width / 2;
  const y = end.y + end.height / 2;
  const startX = start.x + start.width / 2;
  const startY = start.y + start.height / 2;
  if (browserName === 'chromium') {
    // Playwright's Chromium drag interception can strip native file items from an image drag.
    // Send mouse input directly so Chromium owns dragstart, dragover and drop.
    const cdp = await page.context().newCDPSession(page);
    try {
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: startX, y: startY });
      await cdp.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        button: 'left',
        buttons: 1,
        clickCount: 1,
        x: startX,
        y: startY,
      });
      for (let step = 1; step <= 15; step++) {
        await cdp.send('Input.dispatchMouseEvent', {
          type: 'mouseMoved',
          button: 'left',
          buttons: 1,
          x: startX + ((x - startX) * step) / 15,
          y: startY + ((y - startY) * step) / 15,
        });
      }
      await cdp.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        button: 'left',
        buttons: 1,
        x: x + 2,
        y,
      });
      await cdp.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        button: 'left',
        x: x + 2,
        y,
      });
    } finally {
      await cdp.detach();
    }
    return;
  }
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  try {
    await page.mouse.move(x, y, { steps: 15 });
    // A second mouse move inside the target ensures a native dragover across engines.
    await page.mouse.move(x + 2, y);
  } finally {
    await page.mouse.up();
  }
}
