import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { BlobReader, ZipReader } from '@zip.js/zip.js';
import type * as Probe from './archiveBrowserProbe';

const demoOrigin = 'https://127.0.0.1:4179';
const probeUrl = '/e2e/archiveBrowserProbe.ts';

test('misst Archivressourcen und prüft Ablehnung, Abbruch und Wiederanlauf in Chromium', async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(60_000);
  await page.goto(demoOrigin);
  await page.evaluate(async (url) => {
    await import(url);
  }, probeUrl);
  const cdp = await page.context().newCDPSession(page);
  const samples = [];
  async function measure<T>(operation: () => Promise<T>) {
    const before = await cdp.send('Runtime.getHeapUsage');
    let js = before.usedSize;
    let backing = before.backingStorageSize;
    let count = 0;
    async function sample() {
      const current = await cdp.send('Runtime.getHeapUsage');
      js = Math.max(js, current.usedSize);
      backing = Math.max(backing, current.backingStorageSize);
      count++;
    }
    let pending = Promise.resolve();
    const timer = setInterval(() => {
      pending = pending.then(sample);
    }, 20);
    try {
      const result = await operation();
      clearInterval(timer);
      await pending;
      await sample();
      return { result, samples: count, before, peakUsedBytes: js, peakBackingBytes: backing };
    } finally {
      clearInterval(timer);
      await pending;
    }
  }
  try {
    for (const size of ['klein', 'grenznah'] as const) {
      const exported = await measure(() =>
        page.evaluate(
          async ({ url, size }) => {
            const probe: typeof Probe = await import(url);
            return probe.exportFixture(size);
          },
          { url: probeUrl, size },
        ),
      );
      const imported = await measure(() =>
        page.evaluate(async (url) => {
          const probe: typeof Probe = await import(url);
          return probe.importFixture();
        }, probeUrl),
      );
      expect(imported.result.pdfBytes).toBe(exported.result.pdfBytes);
      expect(imported.result.zipBytes).toBe(exported.result.zipBytes);
      expect(imported.result.pdfCount).toBe(size === 'klein' ? 1 : 4);
      samples.push({ size, exported, imported });
    }
    const errors = await measure(() =>
      page.evaluate(async (url) => {
        const probe: typeof Probe = await import(url);
        return probe.checkLimitsAndCleanup();
      }, probeUrl),
    );
    expect(errors.result.invalid.structureSource).toBe('Defekt.zip');
    expect(errors.result.oversizedImport.message).toContain('100 MiB');
    expect(errors.result.oversizedExport.message).toContain('100 MiB');
    expect(errors.result.importAbort.message).toMatch(/abort|abgebrochen/i);
    expect(errors.result.exportAbort.name).toBe('AbortError');
    expect(errors.result.readersAfterRejection).toBe(2);
    expect(errors.result.writersAfterRejection).toBe(1);
    expect(errors.result.restored).toBe(1);
    const measurement = {
      browser: browser.version(),
      viewport: page.viewportSize(),
      samples,
      errors,
    };
    console.info('AP02_BROWSER_RESOURCES ' + JSON.stringify(measurement));
    await testInfo.attach('ap02-browser-resources.json', {
      body: JSON.stringify(measurement, null, 2),
      contentType: 'application/json',
    });
  } finally {
    await cdp.detach();
  }
});

test('verwirft ein pausiertes Archiv nach Demo-Reset und gibt Download-URLs beim erneuten Themenexport frei', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const create = URL.createObjectURL;
    const revoke = URL.revokeObjectURL;
    const zipUrls = new Set<string>();
    let created = 0;
    URL.createObjectURL = (blob) => {
      const url = create(blob);
      if (blob instanceof Blob && blob.type === 'application/zip') {
        zipUrls.add(url);
        document.documentElement.dataset.zipUrlsCreated = String(++created);
        document.documentElement.dataset.zipUrlsActive = String(zipUrls.size);
      }
      return url;
    };
    URL.revokeObjectURL = (url) => {
      revoke(url);
      if (zipUrls.delete(url))
        document.documentElement.dataset.zipUrlsActive = String(zipUrls.size);
    };
  });
  await page.goto(demoOrigin);
  const upload = page.getByLabel('PDF-Dateien hochladen');
  await expect(upload).toBeAttached();
  const transcriptImport = page.getByRole('button', {
    name: 'Transkripte importieren',
    exact: true,
  });
  await transcriptImport.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Transkripte importieren' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(transcriptImport).toBeFocused();
  await page.evaluate(async (url) => {
    const probe: typeof Probe = await import(url);
    await probe.startPausedArchiveDrop();
  }, probeUrl);
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Demo-Daten neu laden' }).click();
  await page.evaluate(async (url) => {
    const probe: typeof Probe = await import(url);
    await probe.finishPausedArchiveDrop();
  }, probeUrl);
  const report = page.getByRole('region', { name: 'Importbericht' });
  await expect(report).toHaveCount(0);
  await expect(page.getByText('Messprobe-1', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Neues Thema auf oberster Ebene' }).click();
  const create = page.getByRole('dialog');
  await create.getByLabel('Name', { exact: true }).fill('Archivmessung');
  await create.locator('button[type=submit]').click();
  const topic = page.getByRole('button', { name: 'Archivmessung', exact: true });
  await page.getByRole('button', { name: 'Listenansicht' }).click();
  await topic.click();
  const exportTopic = async () => {
    await topic.click({ button: 'right' });
    await page.getByText('Alle Dokumente als ZIP (inkl. Unterthemen)', { exact: true }).click();
  };
  await exportTopic();
  await expect(page.getByText(/Dieses Thema .* enthält keine Dokumente/)).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-zip-urls-created', /.+/);
  const pdf = await readFile(resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf'));
  for (const count of [1, 2]) {
    await upload.setInputFiles({
      name: `Messung-${count}.pdf`,
      mimeType: 'application/pdf',
      buffer: pdf,
    });
    await expect(report).toContainText('1 PDF importiert');
    await report.getByRole('button', { name: 'Importbericht schließen' }).click();
    const row = page.locator('[data-document-id]').filter({
      has: page.getByRole('checkbox', { name: `Messung-${count} auswählen` }),
    });
    await row.dragTo(topic);
    await topic.click();
    await expect(row).toBeVisible();
    const started = page.waitForEvent('download');
    await exportTopic();
    const download = await started;
    expect(download.suggestedFilename()).toMatch(/^MiniDoc_Archivmessung_\d{4}-\d{2}-\d{2}\.zip$/);
    const bytes = await readFile((await download.path())!);
    const reader = new ZipReader(new BlobReader(new Blob([bytes])));
    try {
      const entries = await reader.getEntries();
      expect(entries.filter((entry) => entry.filename.endsWith('.pdf'))).toHaveLength(count);
    } finally {
      await reader.close();
    }
    await expect(page.locator('html')).toHaveAttribute('data-zip-urls-created', String(count));
    await expect(page.locator('html')).toHaveAttribute('data-zip-urls-active', '0');
  }
});
