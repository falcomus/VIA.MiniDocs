import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { App } from '../../App';
import { formatDocumentDate } from '../documents/documentDate';
import { LANGUAGE_KEY } from './language';
import { LocaleProvider } from './LocaleProvider';
import { formatUi, translate } from './messages';

const originalLang = document.documentElement.lang;
beforeEach(() => localStorage.removeItem(LANGUAGE_KEY));
afterEach(() => {
  cleanup();
  localStorage.removeItem(LANGUAGE_KEY);
  document.documentElement.lang = originalLang;
});

it('wechselt die Dokumentübersicht ohne Verlust der Dokumentauswahl und Benutzerdaten', () => {
  render(<LocaleProvider><App /></LocaleProvider>);
  const title = 'Besprechungsnotizen – Eingang';
  const checkbox = screen.getByRole('checkbox', { name: `${title} auswählen` });
  fireEvent.click(checkbox);
  expect(checkbox).toBeChecked();
  const topic = screen.getByRole('button', { name: 'Nicht zugeordnet' });
  const grid = screen.getByRole('button', { name: 'Kachelansicht' });
  const settings = screen.getByRole('button', { name: 'Einstellungen' });
  fireEvent.click(settings);
  fireEvent.change(screen.getByRole('combobox', { name: 'Sprache' }), {
    target: { value: 'en' },
  });
  expect(screen.getByRole('button', { name: 'Unassigned' })).toBe(topic);
  expect(screen.getByRole('button', { name: 'Grid view' })).toBe(grid);
  expect(grid).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('checkbox', { name: `Select ${title}` })).toBe(checkbox);
  expect(checkbox).toBeChecked();
  expect(screen.getByRole('searchbox', { name: 'Search documents' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Upload' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Move to …' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Kunde Beta' })).toBeVisible();
  expect(document.documentElement.lang).toBe('en');
  fireEvent.click(settings);
  fireEvent.click(screen.getByRole('button', { name: 'Move to …' }));
  expect(screen.getByRole('dialog', { name: 'Move 1 document to …' })).toBeVisible();
  expect(screen.getByRole('combobox', { name: 'Target topic' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  fireEvent.click(settings);
  fireEvent.change(screen.getByRole('combobox', { name: 'Language' }), {
    target: { value: 'de' },
  });
  expect(screen.getByRole('checkbox', { name: `${title} auswählen` })).toBe(checkbox);
  expect(checkbox).toBeChecked();
});

it('formatiert Kalendertage ohne Zeitzonenverschiebung und bewahrt eingesetzte Benutzerdaten', () => {
  expect(formatDocumentDate('2024-02-29', 'de')).toBe('29.02.2024');
  expect(formatDocumentDate('2024-02-29', 'en')).toBe('29/02/2024');
  expect(formatDocumentDate(null, 'en')).toBe('no date');
  const name = 'Mein {count} Dokument';
  expect(formatUi(translate('en', 'workspace.select_document'), { name })).toBe(`Select ${name}`);
});


it('übersetzt Dokumenttypen, Viewer, Transkript und Tagdialog ohne Benutzerdaten umzuschreiben', () => {
  localStorage.setItem(LANGUAGE_KEY, 'en');
  render(<LocaleProvider><App /></LocaleProvider>);
  const card = document.querySelector<HTMLElement>('[data-document-id="demo-1"]')!;
  expect(within(card).getByText('Meeting', { exact: true })).toBeVisible();
  fireEvent.doubleClick(card);
  const viewer = within(screen.getByRole('dialog'));
  expect(viewer.getByRole('heading', { name: 'Besprechungsnotizen – Eingang' })).toBeVisible();
  expect(viewer.getByRole('heading', { name: 'Transcript · page 1' })).toBeVisible();
  expect(viewer.getByRole('textbox', { name: 'Transcript page 1' })).toHaveValue('Projektstart: Nächste Schritte festlegen.');
  fireEvent.click(viewer.getByRole('button', { name: 'Next page' }));
  expect(viewer.getByRole('heading', { name: 'Transcript · page 2' })).toBeVisible();
  fireEvent.click(viewer.getByRole('button', { name: 'Close' }));
  fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
  fireEvent.click(screen.getByRole('button', { name: 'Manage tags' }));
  const tags = within(screen.getByRole('dialog'));
  expect(tags.getByRole('button', { name: 'Edit Projekt' })).toBeVisible();
  fireEvent.click(tags.getByRole('button', { name: 'New tag' }));
  expect(tags.getByRole('button', { name: 'Green' })).toBeVisible();
  fireEvent.click(tags.getByRole('button', { name: 'Save' }));
  expect(tags.getByRole('alert')).toHaveTextContent('Enter a name.');
});
