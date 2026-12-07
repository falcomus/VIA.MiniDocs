import { expect, it } from 'vitest';
import { metadataError, sameMetadata } from './documentMetadata';

it('prüft Titel nach Unicode-Zeichen und Datum nach Kalender einschließlich leerem Datum', () => {
  expect(metadataError({ title: '😀'.repeat(255), date: '2024-02-29' })).toBe('');
  expect(metadataError({ title: '😀'.repeat(256), date: null })).not.toBe('');
  expect(metadataError({ title: '   ', date: null })).not.toBe('');
  expect(metadataError({ title: 'Titel', date: '2026-02-29' })).not.toBe('');
  expect(metadataError({ title: 'Titel', date: '0000-01-01' })).not.toBe('');
  expect(metadataError({ title: 'Titel', date: null })).toBe('');
  expect(sameMetadata({ title: 'Titel', date: null }, { title: 'Titel', date: null })).toBe(true);
});
