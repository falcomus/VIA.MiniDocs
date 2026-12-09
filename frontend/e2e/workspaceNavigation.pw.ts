import { expect, test, type Page } from '@playwright/test';

test('Persistenter Workspace bleibt bei Themen-, Such- und Filterwechseln sichtbar', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  const origin = process.env.MINIDOCS_E2E_ORIGIN!;
  const diagnostics = monitor(page);
  let fixturePreviewPath = '';
  await page.addInitScript(() => {
    const state = { rejections: [] as string[], emptyRoot: 0 };
    Object.defineProperty(window, 'minidocsNavigationProbe', { value: state });
    window.addEventListener('unhandledrejection', (event) => {
      state.rejections.push(
        event.reason instanceof Error ? event.reason.message : String(event.reason),
      );
    });
  });

  try {
    await page.goto(origin);
    await page.getByLabel('Benutzername').fill('browser-navigation');
    await page.getByLabel('Passwort').fill(process.env.MINIDOCS_E2E_ADMIN_PASSWORD!);
    await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
    const overview = page.getByRole('region', { name: 'Dokumentübersicht' });
    const search = page.getByRole('searchbox', { name: 'Dokumente suchen' });
    const topics = page.getByRole('navigation', { name: 'Themen' });
    const filter = page.getByRole('button', { name: 'Filter', exact: true });
    const inbox = topics.getByRole('button', { name: /^(Nicht zugeordnet|Alle zugeordnet)$/ });
    const doc = overview.getByRole('checkbox', { name: 'Persistentes Testdokument auswählen' });
    await expect(overview).toBeVisible();
    await inbox.click();
    await expect(inbox).toHaveAttribute('aria-current', 'page');
    await expect(doc).toBeVisible();
    const seed = overview.locator('[data-document-id]').filter({
      has: page.getByRole('checkbox', { name: 'Persistentes Testdokument auswählen' }),
    });
    await expect(seed).toHaveCount(1);
    const seedId = await seed.getAttribute('data-document-id');
    expect(seedId).toBeTruthy();
    fixturePreviewPath = `/api/v1/documents/${seedId}/preview`;
    await page.evaluate(() => {
      const root = document.getElementById('root')!;
      const state = Reflect.get(window, 'minidocsNavigationProbe') as { emptyRoot: number };
      new MutationObserver(() => {
        if (!root.isConnected || root.childElementCount === 0) state.emptyRoot++;
      }).observe(document.body, { childList: true, subtree: true });
    });

    await page.getByRole('button', { name: 'Neues Thema auf oberster Ebene' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name', { exact: true }).fill('Browser-Navigationsziel');
    await dialog.locator('button[type=submit]').click();
    await expect(dialog).toHaveCount(0);
    const target = topics.getByRole('button', { name: 'Browser-Navigationsziel', exact: true });
    const result = page.getByRole('status').filter({ hasText: /Treffer auf Seite/ });

    await test.step('Zwölf schnelle Wechsel zwischen Themen, Suchtext und Datumsfiltern', async () => {
      for (let attempt = 0; attempt < 12; attempt++) {
        await target.click();
        await expect(target).toHaveAttribute('aria-current', 'page');
        await expect(doc).toHaveCount(0);
        await search.fill('Persistentes');
        await filter.click();
        await page.getByRole('button', { name: attempt % 2 ? 'Dieses Jahr' : '12 Monate' }).click();
        await search.fill('Kein Browser-Navigationstreffer');
        await page.getByLabel('Bereich').selectOption('topic');
        await inbox.click();
        await expect(inbox).toHaveAttribute('aria-current', 'page');
        await expect(overview).toBeVisible();
        await filter.click();
        await search.fill('Persistentes Testdokument');
        await expect(result).toHaveText('1 Treffer auf Seite 1');
        await expect(doc).toBeVisible();
      }
    });

    await test.step('Antwort einer inzwischen verlassenen Suche trifft verspätet ein', async () => {
      let markHeld!: () => void;
      let release!: () => void;
      const held = new Promise<void>((resolve) => {
        markHeld = resolve;
      });
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      const latePath = /\/api\/v1\/search\?q=Verspaeteter/;
      await page.route(latePath, async (route) => {
        const upstream = await route.fetch();
        markHeld();
        await released;
        await route.fulfill({ response: upstream });
      });
      try {
        await search.fill('Verspaeteter Browser-Navigationstreffer');
        await held;
        await target.click();
        await search.fill('Persistentes Testdokument');
        await expect(result).toHaveText('1 Treffer auf Seite 1');
        await expect(doc).toBeVisible();
      } finally {
        release();
        await page.unrouteAll({ behavior: 'wait' });
      }
      await expect(doc).toBeVisible();
      await expect(result).toHaveText('1 Treffer auf Seite 1');
      await expect(seed.getByText('Vorschau nicht verfügbar', { exact: true })).toBeVisible();
    });
  } finally {
    const state = await page
      .evaluate(
        () =>
          Reflect.get(window, 'minidocsNavigationProbe') as
            { rejections: string[]; emptyRoot: number } | undefined,
      )
      .catch(() => undefined);
    await testInfo.attach('workspace-navigation-diagnostics', {
      body: JSON.stringify({ ...diagnostics, ...state }, null, 2),
      contentType: 'application/json',
    });
    console.log(
      'Navigation:',
      JSON.stringify({
        searchResponses: diagnostics.searchResponses,
        canceledRequests: diagnostics.failedRequests.length,
        consoleErrors: diagnostics.consoleErrors.length,
        consoleWarnings: diagnostics.consoleWarnings.length,
        fixturePreview404s: diagnostics.httpErrors.filter(
          ({ path, status }) => path === fixturePreviewPath && status === 404,
        ).length,
        pageErrors: diagnostics.pageErrors,
        crashes: diagnostics.crashes,
        ...state,
      }),
    );
  }
  const state = await page.evaluate(() => Reflect.get(window, 'minidocsNavigationProbe'));
  expect(state).toEqual({ rejections: [], emptyRoot: 0 });
  expect(diagnostics.pageErrors).toEqual([]);
  expect(diagnostics.crashes).toEqual([]);
  // The isolated fixture has metadata but no corresponding original in the VIA.Docs double.
  // Keep the preview fallback, initial login probe and browser's optional favicon in diagnostics.
  const optionalImage = (path: string) => path === fixturePreviewPath || path === '/favicon.ico';
  expect(
    diagnostics.httpErrors.filter(
      ({ path, status, authenticated }) =>
        !(optionalImage(path) && status === 404) &&
        !(path === '/api/v1/session' && status === 401 && !authenticated),
    ),
  ).toEqual([]);
  expect(
    diagnostics.consoleErrors.filter(
      ({ path, message }) =>
        !(optionalImage(path) && /\b404\b/.test(message)) &&
        !(path === '/api/v1/session' && /\b401\b/.test(message)),
    ),
  ).toEqual([]);
  expect(
    diagnostics.failedRequests.filter(
      ({ path, failure }) =>
        ![fixturePreviewPath, '/api/v1/search'].includes(path) ||
        !/ERR_ABORTED|NS_BINDING_ABORTED/.test(failure),
    ),
  ).toEqual([]);
  expect(diagnostics.searchResponses).toBeGreaterThanOrEqual(13);
});

function monitor(page: Page) {
  const events = {
    pageErrors: [] as string[],
    consoleErrors: [] as { path: string; message: string }[],
    consoleWarnings: [] as string[],
    crashes: [] as string[],
    failedRequests: [] as { path: string; failure: string }[],
    httpErrors: [] as { path: string; status: number; authenticated: boolean }[],
    searchResponses: 0,
  };
  let authenticated = false;
  page.on('pageerror', (error) => events.pageErrors.push(error.message));
  page.on('crash', () => events.crashes.push('Browserseite abgestürzt'));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      const { url } = message.location();
      events.consoleErrors.push({
        path: URL.canParse(url) ? new URL(url).pathname : '',
        message: message.text(),
      });
    }
    if (message.type() === 'warning') events.consoleWarnings.push(message.text());
  });
  page.on('requestfailed', (request) =>
    events.failedRequests.push({
      path: new URL(request.url()).pathname,
      failure: request.failure()?.errorText ?? 'unbekannt',
    }),
  );
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path === '/api/v1/session/login' && response.ok()) authenticated = true;
    if (response.status() >= 400)
      events.httpErrors.push({ path, status: response.status(), authenticated });
    if (path === '/api/v1/search' && response.ok()) events.searchResponses++;
  });
  return events;
}
