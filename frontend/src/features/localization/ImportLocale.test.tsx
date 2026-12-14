import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ImportReport } from '../documents/ImportReport';
import { TranscriptImportGuide } from '../documents/TranscriptImportGuide';
import { TrashView } from '../documents/TrashView';
import { parseTranscriptImport } from '../documents/transcriptImport';
import { LANGUAGE_KEY } from './language';
import { LanguageSelector } from './LanguageSelector';
import { LocaleProvider } from './LocaleProvider';

const originalLang = document.documentElement.lang;
beforeEach(() => localStorage.removeItem(LANGUAGE_KEY));
afterEach(() => {
  cleanup();
  localStorage.removeItem(LANGUAGE_KEY);
  document.documentElement.lang = originalLang;
});

it('wechselt Importbericht und Papierkorb ohne Daten oder Auswahl zu verändern', () => {
  const onPurge = vi.fn();
  const noop = () => {};
  render(
    <LocaleProvider>
      <LanguageSelector />
      <ImportReport results={[{ name: 'Meine Datei.pdf', source: 'Meine Datei.pdf', status: 'success', kind: 'pdf' }]} onClose={noop} />
      <TrashView rows={[{ id: '1', title: 'Meine Datei.pdf' }]} selected={['1']} eligibleCount={1} confirm={false}
        onSelect={noop} onConfirm={noop} onClose={noop} onRestore={noop} onPurge={onPurge} />
    </LocaleProvider>,
  );
  const trash = screen.getByRole('region', { name: 'Papierkorb' });
  const selected = within(trash).getByRole('checkbox', { name: 'Meine Datei.pdf' });
  expect(selected).toBeChecked();
  fireEvent.change(screen.getByRole('combobox', { name: 'Sprache' }), { target: { value: 'en' } });
  expect(screen.getByRole('region', { name: 'Trash' })).toBe(trash);
  expect(within(trash).getByRole('checkbox', { name: 'Meine Datei.pdf' })).toBe(selected);
  expect(selected).toBeChecked();
  expect(within(trash).getByRole('button', { name: 'Delete permanently' })).toBeEnabled();
  expect(screen.getByRole('heading', { name: 'Import complete' })).toBeVisible();
  expect(screen.getByRole('region', { name: 'Import report' })).toHaveTextContent('1 PDF imported');
  expect(onPurge).not.toHaveBeenCalled();
});

it('liefert eine einlesbare englische Transkriptvorlage mit englischen Formatkennungen', () => {
  localStorage.setItem(LANGUAGE_KEY, 'en');
  render(<LocaleProvider><TranscriptImportGuide /></LocaleProvider>);
  const link = screen.getByRole('link', { name: 'Download template' });
  expect(link).toHaveAttribute('download', 'Transcript_Template.md');
  const template = decodeURIComponent(link.getAttribute('href')!.split(',')[1]);
  expect(template).toContain('## Page 1');
  const [entry] = parseTranscriptImport(template, 'Transcript_Template.md');
  expect(entry.fileName).toBe('Meeting.pdf');
  expect(entry.meta).toEqual({ date: '2026-12-03', title: 'Meeting', topic: null, tags: 'Project' });
  expect(entry.pages).toEqual([{ page: 1, text: 'Notes for the first page.' }, { page: 2, text: 'Notes for the second page.' }]);
});
