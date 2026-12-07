import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

for (const [locale, timezoneId, today] of [
  ['de-DE', 'Europe/Berlin', '2026-01-01'],
  ['en-US', 'America/Los_Angeles', '2025-12-31'],
  ['tr-TR', 'Europe/Istanbul', '2026-01-01'],
] as const) {
  test.describe(locale, () => {
    test.use({ locale, timezoneId });

    test('Demo behält Suchsemantik und nutzt den lokalen Kalendertag', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.clock.setFixedTime(new Date('2026-01-01T00:30:00Z'));
      await page.goto('https://127.0.0.1:4179');
      const filter = page.getByRole('button', { name: 'Filter', exact: true });
      await filter.click();
      await page.getByRole('button', { name: 'Dieses Jahr' }).click();
      await expect(page.getByLabel('Von', { exact: true })).toHaveValue(
        today.slice(0, 4) + '-01-01',
      );
      await expect(page.getByLabel('Bis', { exact: true })).toHaveValue(today);
      await page.getByRole('button', { name: '12 Monate' }).click();
      await expect(page.getByLabel('Von', { exact: true })).toHaveValue(
        String(Number(today.slice(0, 4)) - 1) + today.slice(4),
      );
      await expect(page.getByLabel('Bis', { exact: true })).toHaveValue(today);
      await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
      await filter.click();

      const pdf = await readFile(
        resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf'),
      );
      await page.getByLabel('PDF-Dateien hochladen').setInputFiles({
        name: 'ΟΣ Früh ISTANBUL.pdf',
        mimeType: 'application/pdf',
        buffer: pdf,
      });
      const report = page.getByRole('region', { name: 'Importbericht' });
      await expect(report).toContainText('1 PDF importiert');
      await report.getByRole('button', { name: 'Importbericht schließen' }).click();
      await page.getByRole('searchbox', { name: 'Dokumente suchen' }).fill('ος FRUH istanbul');
      const document = page.locator('[data-document-id]').filter({
        has: page.getByRole('checkbox', { name: /ΟΣ Früh ISTANBUL.* auswählen/ }),
      });
      await expect(document).toBeVisible();
      await expect(document.locator('mark')).toContainText(['ΟΣ', 'Früh', 'ISTANBUL']);
      expect(errors).toEqual([]);
    });
  });
}
