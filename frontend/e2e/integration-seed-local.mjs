import { chromium, expect } from '@playwright/test';

const origin = 'https://localhost:5173';
const admin = process.env.MINIDOCS_LOCAL_ADMIN_PASSWORD;
const passwords = [process.env.MINIDOCS_LOCAL_USER_A, process.env.MINIDOCS_LOCAL_USER_B];
if (!admin || passwords.some((value) => !value)) throw new Error('Local credentials are unavailable.');
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
await context.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.protocol === 'https:' && url.hostname === 'localhost' && url.port === '5173')
    return route.continue();
  return route.abort();
});
const page = await context.newPage();
async function login(name, password) {
  await page.getByLabel('Benutzername').fill(name);
  await page.getByLabel('Passwort').fill(password);
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
}
async function logout() {
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible();
}
try {
  await page.goto(origin);
  for (let i = 0; i < passwords.length; i++) {
    await login('integration.admin', admin);
    await expect(page.getByRole('heading', { name: 'Administration' })).toBeVisible();
    await page.getByRole('button', { name: 'Einladung erstellen' }).click();
    const output = page.locator('output');
    await expect(output).toHaveText(/^[\w-]{43}$/);
    const token = await output.innerText();
    await logout();
    await page.getByRole('button', { name: 'Mit Einladung registrieren' }).click();
    await page.getByLabel('Einladungstoken').fill(token);
    await page.getByLabel('Benutzername').fill(`integration.user${i + 1}`);
    await page.getByLabel('Passwort').fill(passwords[i]);
    await page.getByRole('button', { name: 'Registrieren', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Registrierung abgeschlossen');
    await login(`integration.user${i + 1}`, passwords[i]);
    await expect(page.getByText(/Workspace wird eingerichtet/)).toBeVisible();
    await logout();
  }
  console.log('PASS: separate local users registered through invitations; both workspaces pending.');
} finally {
  await context.close();
  await browser.close();
}
