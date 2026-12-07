import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { BlobReader, BlobWriter, TextReader, ZipWriter } from '@zip.js/zip.js';
import { expect, test } from '@playwright/test';

test('Demo-Papierkorb stellt Originale wieder her und löscht erst nach Bestätigung', async ({
  page,
}) => {
  await page.goto('https://127.0.0.1:4179');
  const pdf = await readFile(resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf'));
  const upload = page.getByLabel('PDF-Dateien hochladen');
  const report = page.getByRole('region', { name: 'Importbericht' });
  const trashButton = page.getByRole('button', { name: 'Papierkorb', exact: true });
  const trash = page.getByRole('region', { name: 'Papierkorb', exact: true });
  const row = (title: string) =>
    page.locator('[data-document-id]').filter({
      has: page.getByRole('checkbox', { name: title + ' auswählen', exact: true }),
    });
  const file = (name: string) => ({
    name: name + '.pdf',
    mimeType: 'application/pdf',
    buffer: pdf,
  });
  await upload.setInputFiles([
    file('Papierkorb A'),
    file('Papierkorb B'),
    {
      name: 'seiten.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from(
        '# Papierkorb A.pdf\nTags: Abnahme\n## Seite 1\nGesicherter Papierkorbinhalt',
      ),
    },
  ]);
  await expect(report).toContainText('2 PDFs importiert · 1 Transkript zugeordnet');
  await report.getByRole('button', { name: 'Importbericht schließen' }).click();
  await page.getByRole('button', { name: 'Listenansicht' }).click();
  const popup = page.waitForEvent('popup');
  await row('Papierkorb A').getByRole('button', { name: 'In neuem Tab öffnen' }).click();
  const tab = await popup;
  await expect(tab.getByRole('heading', { name: 'Papierkorb A', exact: true })).toBeVisible();
  await page.bringToFront();
  await row('Papierkorb A').dragTo(trashButton);
  await expect(row('Papierkorb A')).toHaveCount(0);
  await expect(tab.getByRole('heading', { name: 'Dokument nicht verfügbar' })).toBeVisible();
  await tab.close();
  await row('Papierkorb B').getByRole('checkbox').check();
  await page.getByRole('button', { name: 'In den Papierkorb' }).click();

  await page.getByRole('searchbox').fill('Papierkorb A');
  await expect(row('Papierkorb A')).toHaveCount(0);
  await page.getByRole('searchbox').clear();
  await trashButton.click();
  await expect(trash.getByRole('checkbox')).toHaveCount(2);
  await upload.setInputFiles({
    name: 'Hinweis.docx',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('Word'),
  });
  await expect(report).toContainText('Word-Datei wurde nicht importiert');
  await expect(trash).toBeVisible();
  await trash.getByRole('button', { name: 'Alle auswählen' }).click();
  await trash.getByRole('button', { name: 'Wiederherstellen' }).click();
  await expect(trash.getByText('Der Papierkorb ist leer.')).toBeVisible();
  await trash.getByRole('button', { name: 'Zurück zu Dokumenten' }).click();
  await expect(row('Papierkorb A')).toContainText('Abnahme');
  const download = page.waitForEvent('download');
  await row('Papierkorb A').getByRole('button', { name: 'Herunterladen', exact: true }).click();
  expect(await readFile((await (await download).path())!)).toEqual(pdf);
  await row('Papierkorb A').dblclick();
  const viewer = page.getByRole('dialog');
  await expect(
    viewer.getByRole('textbox', { name: 'Transkript Seite 1', exact: true }),
  ).toHaveValue('Gesicherter Papierkorbinhalt');
  await viewer.getByRole('button', { name: 'Schließen', exact: true }).click();
  for (const title of ['Papierkorb A', 'Papierkorb B'])
    await row(title).getByRole('checkbox').check();
  await page.getByRole('button', { name: 'In den Papierkorb' }).click();
  await trashButton.click();
  await trash.getByRole('button', { name: 'Alle auswählen' }).click();
  await trash.getByRole('button', { name: 'Endgültig löschen' }).click();
  const confirmation = page.getByRole('dialog', { name: 'Endgültig löschen?' });
  await confirmation.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(trash.getByRole('checkbox')).toHaveCount(2);
  await trash.getByRole('button', { name: 'Endgültig löschen' }).click();
  await confirmation.getByRole('button', { name: 'Endgültig löschen' }).click();
  await expect(trash.getByText('Der Papierkorb ist leer.')).toBeVisible();
});

test('Demo erstellt und benennt ein Thema um, verschiebt und öffnet ein Dokument', async ({
  page,
}) => {
  await page.goto('https://127.0.0.1:4179');
  const topics = page.getByRole('navigation', { name: 'Themen' });
  await page.getByRole('button', { name: 'Neues Thema auf oberster Ebene' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Browserprüfung');
  await dialog.locator('button[type=submit]').click();
  await topics.getByText('Browserprüfung', { exact: true }).click({ button: 'right' });
  await page.getByText('Umbenennen', { exact: true }).click();
  await dialog.getByLabel('Name', { exact: true }).fill('Browserziel');
  await dialog.locator('button[type=submit]').click();
  await topics.getByRole('button', { name: 'Finanzen: Unterthemen aufklappen' }).click();
  await topics.getByRole('button', { name: 'Rechnungen', exact: true }).click();
  await page.getByRole('button', { name: 'Listenansicht' }).click();
  const document = page.locator('tr[draggable=true]').first();
  await expect(document).toBeVisible();
  const title = (await document.getByRole('checkbox').getAttribute('aria-label'))!.replace(
    / auswählen$/,
    '',
  );
  await document.dragTo(topics.getByText('Browserziel', { exact: true }));
  await topics.getByText('Browserziel', { exact: true }).click();
  const moved = page.getByRole('row').filter({
    has: page.getByRole('checkbox', { name: title + ' auswählen', exact: true }),
  });
  await expect(moved).toBeVisible();
  await moved.press('Enter');
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Schließen' })).toBeVisible();
});

test('zeigt Word-Hinweis und eingeklappte Details in Hell und Dunkel', async ({ page }) => {
  await page.goto('https://127.0.0.1:4179');
  for (const [label, mode] of [
    ['Hell', 'light'],
    ['Dunkel', 'dark'],
  ] as const) {
    await page.getByRole('button', { name: 'Einstellungen' }).click();
    await page.getByRole('radio', { name: label }).check();
    await page.keyboard.press('Escape');
    await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
    await page.getByLabel('PDF-Dateien hochladen').setInputFiles({
      name: 'Hinweis.docx',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('Word-Testinhalt'),
    });
    const report = page.getByRole('region', { name: 'Importbericht' });
    await expect(
      report.getByRole('heading', { name: 'Word-Datei wurde nicht importiert' }),
    ).toBeVisible();
    await expect(
      report.getByText('Bitte exportiere die Dokumente zunächst als PDF.'),
    ).toBeVisible();
    await expect(report.getByRole('status')).toContainText('1 Datei übersprungen');
    await expect(report.getByRole('list', { name: 'Importergebnisse' })).toBeHidden();
    await report.getByText(/^Details \(/).press('Enter');
    await expect(report.getByRole('list', { name: 'Importergebnisse' })).toContainText(
      'Hinweis.docx',
    );
    await report.getByRole('button', { name: 'Importbericht schließen' }).click();
  }
});

test('Demo schränkt Ergebnisse über Suche und Datumsfilter ein', async ({ page }) => {
  await page.goto('https://127.0.0.1:4179');
  await page.getByRole('button', { name: 'Listenansicht' }).click();
  await page.getByRole('button', { name: 'Nur Titel' }).click();
  const documents = page.locator('tr[draggable=true]');
  await expect(documents.first()).toBeVisible();
  const title = (await documents.first().getByRole('checkbox').getAttribute('aria-label'))!.replace(
    / auswählen$/,
    '',
  );
  const before = await documents.count();
  await page.getByRole('searchbox', { name: 'Dokumente suchen' }).fill(title);
  await expect.poll(() => documents.count()).toBeLessThan(before);
  await expect(documents.first()).toBeVisible();
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  await page.getByLabel('Bis', { exact: true }).fill('1900-01-01');
  await expect(documents).toHaveCount(0);
  await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
  await expect(documents.first()).toBeVisible();
});

test('Demo ordnet fünf Transkripte aus einem ZIP-Drop anhand der neuen PDF-Identitäten zu', async ({
  page,
}) => {
  await page.goto('https://127.0.0.1:4179');
  const pdf = await readFile(resolve('../demo-data/ui-demo-30/30_Archivhandbuch_Wellenhain.pdf'));
  const names = Array.from({ length: 5 }, (_, i) => 'Demo-Rundlauf-' + (i + 1) + '.pdf');
  await page.getByLabel('PDF-Dateien hochladen').setInputFiles({
    name: names[0],
    mimeType: 'application/pdf',
    buffer: pdf,
  });
  const report = page.getByRole('region', { name: 'Importbericht' });
  await expect(report).toContainText('1 PDF importiert');
  const previous = await page
    .locator('[data-document-id]')
    .filter({ hasText: 'Demo-Rundlauf-1' })
    .getAttribute('data-document-id');
  const writer = new ZipWriter(new BlobWriter('application/zip'), { level: 0 });
  for (const name of names) await writer.add(name, new BlobReader(new Blob([pdf])));
  const text = names
    .map((name, i) => '# ' + name + '\n## Seite 1\nK1ZwölfSuchmarker ' + (i + 1))
    .join('\n');
  await writer.add('Transkripte.md', new TextReader(text));
  const zip = await writer.close();
  await page.evaluate(
    (base64) => {
      const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([bytes], 'Demo-Rundlauf.zip', { type: 'application/zip' }));
      window.dispatchEvent(
        new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }),
      );
    },
    Buffer.from(await zip.arrayBuffer()).toString('base64'),
  );
  await expect(report).toBeInViewport();
  await expect(report.getByRole('status')).toHaveText(
    '5 PDFs importiert · 5 Transkripte zugeordnet · 0 offene Zuordnungen · 0 Fehler',
  );
  const details = report.getByText(/^Details \(/);
  await expect(report.getByRole('list', { name: 'Importergebnisse' })).toBeHidden();
  await details.click();
  await expect(report.getByRole('list', { name: 'Importergebnisse' })).toBeVisible();
  await report.getByRole('button', { name: 'Importbericht schließen' }).click();
  await expect(report).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('searchbox').fill('K1ZwölfSuchmarker');
  await expect(page.locator('[data-document-id]')).toHaveCount(5);
  await expect(page.locator('[data-document-id="' + previous + '"]')).toHaveCount(0);
  for (const [i, name] of names.entries()) {
    const row = page.locator('[data-document-id]').filter({ hasText: name.replace(/\.pdf$/, '') });
    const save = page.waitForEvent('download');
    await row.getByRole('button', { name: 'Herunterladen', exact: true }).click();
    expect(await readFile((await (await save).path())!)).toEqual(pdf);
    await row.dblclick();
    const viewer = page.getByRole('dialog');
    await expect(
      viewer.getByRole('textbox', { name: 'Transkript Seite 1', exact: true }),
    ).toHaveValue('K1ZwölfSuchmarker ' + (i + 1));
    await viewer.getByRole('button', { name: 'Schließen', exact: true }).click();
  }
});
