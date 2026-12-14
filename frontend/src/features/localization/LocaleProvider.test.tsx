import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AdminPanel } from '../auth/AdminPanel';
import { AuthApp } from '../auth/AuthApp';
import { ApiClient, ApiError, errorMessage, errorMessageKey } from '../auth/api';
import { SettingsMenu } from '../settings/SettingsMenu';
import { LANGUAGE_KEY, readLanguage } from './language';
import { LanguageSelector } from './LanguageSelector';
import { LocaleProvider } from './LocaleProvider';
import { messages, translate } from './messages';

const originalLang = document.documentElement.lang;
beforeEach(() => {
  localStorage.removeItem(LANGUAGE_KEY);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.removeItem(LANGUAGE_KEY);
  document.documentElement.lang = originalLang;
  window.history.replaceState(null, '', '/');
});

function response(status: number, body: unknown = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    headers: new Headers(),
  } as Response;
}

it('keeps German as the default and rejects unknown stored languages', () => {
  expect(readLanguage()).toBe('de');
  localStorage.setItem(LANGUAGE_KEY, 'fr');
  expect(readLanguage()).toBe('de');
  localStorage.setItem(LANGUAGE_KEY, 'en');
  expect(readLanguage()).toBe('en');
});

it('persists language, updates the document language, and restores the preference on mount', () => {
  const view = render(
    <LocaleProvider>
      <LanguageSelector />
    </LocaleProvider>,
  );
  const select = screen.getByRole('combobox', { name: 'Sprache' });
  expect(select).toHaveValue('de');
  expect(document.documentElement.lang).toBe('de');
  fireEvent.change(select, { target: { value: 'en' } });
  expect(screen.getByRole('combobox', { name: 'Language' })).toBe(select);
  expect(document.documentElement.lang).toBe('en');
  expect(localStorage.getItem(LANGUAGE_KEY)).toBe('en');
  view.unmount();
  render(
    <LocaleProvider>
      <LanguageSelector />
    </LocaleProvider>,
  );
  expect(screen.getByRole('combobox', { name: 'Language' })).toHaveValue('en');
});

it('supports switching even when browser storage is blocked', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  render(
    <LocaleProvider>
      <LanguageSelector />
    </LocaleProvider>,
  );
  fireEvent.change(screen.getByRole('combobox', { name: 'Sprache' }), {
    target: { value: 'en' },
  });
  expect(screen.getByRole('combobox', { name: 'Language' })).toHaveValue('en');
  expect(document.documentElement.lang).toBe('en');
});

it('translates a registration form and existing error without clearing its input or reading the session again', async () => {
  const fetcher = vi.fn(async () => response(401));
  vi.stubGlobal('fetch', fetcher);
  window.history.replaceState(null, '', '/#/register?invite=invalid-test-token');
  render(
    <LocaleProvider>
      <AuthApp />
    </LocaleProvider>,
  );
  await screen.findByRole('heading', { name: 'Mit Einladung registrieren' });
  expect(screen.getByRole('alert')).toHaveTextContent('Der Einladungslink ist ungültig.');
  const userName = screen.getByLabelText('Benutzername');
  const password = screen.getByLabelText('Passwort');
  fireEvent.change(userName, { target: { value: 'Clara' } });
  fireEvent.change(password, { target: { value: 'local-test-password' } });
  const requestCount = fetcher.mock.calls.length;
  fireEvent.change(screen.getByRole('combobox', { name: 'Sprache' }), {
    target: { value: 'en' },
  });
  expect(screen.getByRole('heading', { name: 'Register with an invitation' })).toBeVisible();
  expect(screen.getByRole('alert')).toHaveTextContent('The invitation link is invalid.');
  expect(screen.getByLabelText('Username')).toBe(userName);
  expect(screen.getByLabelText('Password')).toBe(password);
  expect(userName).toHaveValue('Clara');
  expect(password).toHaveValue('local-test-password');
  expect(window.location.hash).toBe('');
  expect(fetcher).toHaveBeenCalledTimes(requestCount);
});

it('translates an already displayed admin conflict without retrying the write or changing user data', async () => {
  const user = {
    id: 'user-id',
    userName: 'Benutzerkonto',
    isDisabled: false,
    accountKind: 'regular',
    roles: [],
    etag: '"v1"',
  };
  const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    if (path.endsWith('/antiforgery')) return response(200, { requestToken: 'csrf' });
    if (init?.method === 'PATCH') return response(412, { code: 'version_mismatch' });
    return response(200, { items: path.endsWith('/users') ? [user] : [], nextCursor: null });
  });
  vi.stubGlobal('fetch', fetcher);
  render(
    <LocaleProvider>
      <LanguageSelector />
      <AdminPanel api={new ApiClient()} onUnauthorized={vi.fn()} />
    </LocaleProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Deaktivieren' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('zwischenzeitlich geändert');
  const requestCount = fetcher.mock.calls.length;
  fireEvent.change(screen.getByRole('combobox', { name: 'Sprache' }), {
    target: { value: 'en' },
  });
  expect(screen.getByRole('alert')).toHaveTextContent('changed in the meantime');
  expect(screen.getByRole('button', { name: 'Disable' })).toBeVisible();
  expect(screen.getByText('Benutzerkonto', { exact: true })).toBeVisible();
  expect(fetcher).toHaveBeenCalledTimes(requestCount);
  expect(fetcher.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(1);
});

it('switches settings in place without calling document or opening-mode actions', async () => {
  const manage = vi.fn();
  const opening = vi.fn();
  render(
    <LocaleProvider>
      <SettingsMenu onManageTags={manage} openingMode="overlay" onOpeningModeChange={opening} />
    </LocaleProvider>,
  );
  const gear = screen.getByRole('button', { name: 'Einstellungen' });
  fireEvent.click(gear);
  fireEvent.change(screen.getByRole('combobox', { name: 'Sprache' }), {
    target: { value: 'en' },
  });
  expect(screen.getByRole('button', { name: 'Settings' })).toBe(gear);
  expect(gear).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('radio', { name: 'In overlay' })).toBeChecked();
  expect(screen.getByRole('button', { name: 'Manage tags' })).toBeVisible();
  expect(manage).not.toHaveBeenCalled();
  expect(opening).not.toHaveBeenCalled();
  await waitFor(() => expect(document.documentElement.lang).toBe('en'));
});

it('provides both languages for every key and preserves the previous German API error contract', () => {
  for (const pair of Object.values(messages)) {
    expect(pair.de.trim()).not.toBe('');
    expect(pair.en.trim()).not.toBe('');
  }
  const error = new ApiError(410, 'untrusted-server-detail');
  expect(errorMessage(error)).toBe('Die Einladung ist nicht mehr gültig.');
  expect(translate('en', errorMessageKey(error))).toBe('The invitation is no longer valid.');
});
