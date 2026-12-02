import { chromium, expect } from '@playwright/test';

const origin = 'https://localhost:5173';
const passwords = [process.env.MINIDOCS_LOCAL_USER_A, process.env.MINIDOCS_LOCAL_USER_B];
if (passwords.some((value) => !value)) throw new Error('Local credentials unavailable.');
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
await context.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.protocol === 'https:' && url.hostname === 'localhost' && url.port === '5173')
    return route.continue();
  return route.abort();
});
const page = await context.newPage();
try {
  await page.goto(origin);
  const workspaces = [];
  for (let i = 0; i < passwords.length; i++) {
    await page.getByLabel('Benutzername').fill(`integration.user${i + 1}`);
    await page.getByLabel('Passwort').fill(passwords[i]);
    await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
    await expect(page.getByText(/Workspace wird eingerichtet/)).toBeVisible();
    const session = await page.evaluate(async () => {
      const response = await fetch('/api/v1/session', { credentials: 'same-origin' });
      if (!response.ok) throw new Error('Local session verification failed.');
      return response.json();
    });
    if (!session.workspaceId) throw new Error('Missing workspace.');
    workspaces.push(session.workspaceId);
    await page.getByRole('button', { name: 'Abmelden' }).click();
    await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible();
  }
  if (workspaces[0] === workspaces[1]) throw new Error('Workspaces must be distinct.');
  console.log('PASS: both local user logins and distinct pending workspaces survived restart.');
} finally {
  await context.close();
  await browser.close();
}
