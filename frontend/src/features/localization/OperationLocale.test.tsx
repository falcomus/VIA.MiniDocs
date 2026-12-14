import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiClient } from '../auth/api';
import { validateArchiveName } from '../documents/archivePolicy';
import { documentBatchError } from '../documents/documentBatchPolicy';
import { documentReducer, type DocumentState } from '../documents/documentOperations';
import { parseTranscriptImport } from '../documents/transcriptImport';
import { usePersistentSearch, type SearchSource } from '../search/usePersistentSearch';
import { topicDeleteBlockReason } from '../topics/topicUtils';
import { AppErrorBoundary } from '../../components/AppErrorBoundary';
import { LANGUAGE_KEY } from './language';
import { LanguageSelector } from './LanguageSelector';
import { LocaleProvider } from './LocaleProvider';
import { messages, translate } from './messages';

const originalLang = document.documentElement.lang;
const originalTitle = document.title;
beforeEach(() => localStorage.removeItem(LANGUAGE_KEY));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.removeItem(LANGUAGE_KEY);
  document.documentElement.lang = originalLang;
  document.title = originalTitle;
});

it('localizes rejected archive and transcript inputs even with blocked storage', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
  render(<LocaleProvider><LanguageSelector /></LocaleProvider>);
  expect(() => validateArchiveName('../unsafe.pdf')).toThrow('Der ZIP-Dateiname ist ungültig oder unsicher.');
  fireEvent.change(screen.getByRole('combobox', { name: 'Sprache' }), { target: { value: 'en' } });
  expect(() => validateArchiveName('../unsafe.pdf')).toThrow('The ZIP filename is invalid or unsafe.');
  expect(() => parseTranscriptImport('# a.pdf\n## Page 0\ninvalid', 'a.md')).toThrow('Invalid or duplicate page number.');
  expect(parseTranscriptImport('# a.pdf\n## Page 1\nDeutscher Inhalt', 'a.md')[0].pages[0].text).toBe('Deutscher Inhalt');
});

it('keeps domain state stable and translates validation and reducer feedback with an explicit locale', () => {
  const state: DocumentState = { documents: [], selected: [], anchor: null, undo: null, message: '' };
  expect(documentBatchError(101, 'en')).toBe('Select no more than 100 documents.');
  expect(topicDeleteBlockReason([], [], 'missing', 'en')).toBe('This topic no longer exists.');
  const action = { type: 'move', ids: ['missing'], target: 'missing', topics: [] } as const;
  const next = documentReducer(state, action, 'en');
  expect(next.message).toBe('Documents cannot be moved there.');
  expect(next.documents).toBe(state.documents);
  expect(next.selected).toBe(state.selected);
});

it('translates an already displayed search error without issuing another request', async () => {
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ code: 'dependency_unavailable' }), { status: 503 }));
  vi.stubGlobal('fetch', fetcher);
  const api = new ApiClient();
  const source: SearchSource = { api, session: api.sessionSignal, revision: {}, onSessionChanged: vi.fn() };
  function SearchFeedback() {
    const result = usePersistentSearch(source, '/api/v1/search?q=one');
    return <p role="alert">{result.error}</p>;
  }
  render(<LocaleProvider><LanguageSelector /><SearchFeedback /></LocaleProvider>);
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(translate('de', 'api.unavailable')));
  fireEvent.change(screen.getByRole('combobox', { name: 'Sprache' }), { target: { value: 'en' } });
  expect(screen.getByRole('alert')).toHaveTextContent(translate('en', 'api.unavailable'));
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('uses English in the application render-error fallback', () => {
  localStorage.setItem(LANGUAGE_KEY, 'en');
  function FailingChild(): never { throw new Error('test rendering failure'); }
  const reload = vi.fn();
  render(<LocaleProvider><AppErrorBoundary onReload={reload}><FailingChild /></AppErrorBoundary></LocaleProvider>, { onCaughtError: vi.fn() });
  expect(screen.getByRole('alert')).toHaveTextContent('An unexpected display error occurred.');
  expect(screen.getByRole('alert')).not.toHaveTextContent('Bei der Darstellung');
  fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
  expect(reload).toHaveBeenCalledTimes(1);
});

it('has identical placeholders in both languages for every catalog entry', () => {
  const placeholders = (message: string) => [...message.matchAll(/\{([a-zA-Z]+)\}/g)].map((match) => match[1]).sort();
  for (const pair of Object.values(messages)) expect(placeholders(pair.de)).toEqual(placeholders(pair.en));
});
