import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

test('Demo: Suchmarkierungen und Dokumentansicht überstehen ersetzte Textknoten', async ({ page }) => {
  const failures: string[] = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && /NotFoundError|Rendering failed|removeChild|insertBefore/.test(message.text()))
      failures.push(message.text());
  });
  await page.goto('https://127.0.0.1:4179');
  await page.getByRole('navigation', { name: 'Themen' })
    .getByRole('button', { name: /^(Nicht zugeordnet|Alle zugeordnet)$/ }).click();
  const pdf = await readFile(resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf'));
  await page.getByLabel('PDF-Dateien hochladen').setInputFiles({
    name: 'Alpha Beta.pdf', mimeType: 'application/pdf', buffer: pdf,
  });
  const report = page.getByRole('region', { name: 'Importbericht' });
  await expect(report).toContainText('1 PDF importiert');
  await report.getByRole('button', { name: 'Importbericht schließen' }).click();
  const search = page.getByRole('searchbox', { name: 'Dokumente suchen' });
  const overview = page.getByRole('region', { name: 'Dokumentübersicht' });
  const item = overview.locator('[data-document-id]').filter({
    has: page.getByRole('checkbox', { name: /^Alpha Beta.* auswählen$/ }),
  });
  for (const [view, titleSelector] of [
    ['Listenansicht', 'strong'],
    ['Kachelansicht', '[title="Alpha Beta"]'],
  ] as const) {
    await page.getByRole('button', { name: view }).click();
    await search.fill('alpha');
    const title = item.locator(titleSelector);
    await expect(title.locator('mark')).toHaveText('Alpha');
    const replaced = await title.evaluate((element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const nodes: Node[] = [];
      while (walker.nextNode()) {
        if (walker.currentNode.textContent?.trim()) nodes.push(walker.currentNode);
      }
      for (const node of nodes) {
        const wrapper = document.createElement('font');
        wrapper.textContent = node.textContent;
        node.parentNode!.replaceChild(wrapper, node);
      }
      return nodes.length;
    });
    expect(replaced).toBeGreaterThan(0);
    await search.fill('beta');
    await expect(title.locator('mark')).toHaveText('Beta');
    await expect(title).toHaveText('Alpha Beta');
    await search.fill('');
    await expect(title).toHaveText('Alpha Beta');
    await expect(title.locator('mark')).toHaveCount(0);
    await expect(overview).toBeVisible();
  }
  expect(failures).toEqual([]);
});
