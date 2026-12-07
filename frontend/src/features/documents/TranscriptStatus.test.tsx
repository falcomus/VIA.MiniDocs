import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { documentSummaryFromApi } from './documentSummaryFromApi';
import { TranscriptStatus } from './DocumentSummary';

type Item = components['schemas']['DocumentItem'];
const base: Item = { etag: '"1"', document: { id: 'pdf', title: 'PDF', fileName: 'pdf.pdf',
  kind: 'note', documentDate: null, topicId: 'inbox', tagIds: [], pageCount: 2,
  availability: 'available', deletedAt: null, transcriptStatus: 'missing' } };
it('zeigt alle bestätigten Serverzustände ohne geladene Transkriptseiten und aktualisiert nach Refresh', () => {
  const missing = documentSummaryFromApi(base);
  expect(missing.transcript).toBeUndefined();
  const view = render(<TranscriptStatus document={missing} />);
  expect(screen.getByLabelText('Noch kein Transkript')).toBeInTheDocument();
  const available = documentSummaryFromApi({ ...base, document: { ...base.document, transcriptStatus: 'available' } });
  view.rerender(<TranscriptStatus document={available} />);
  expect(screen.getByLabelText('Transkript vorhanden')).toBeInTheDocument();
  expect(available.transcript).toBeUndefined();
  const edited = documentSummaryFromApi({ ...base, document: { ...base.document, transcriptStatus: 'edited' } });
  view.rerender(<TranscriptStatus document={edited} />);
  expect(screen.getByLabelText('Transkript vorhanden (bearbeitet)')).toBeInTheDocument();
  expect(screen.getByText('Transkript bearbeitet')).toBeInTheDocument();
  view.rerender(<TranscriptStatus document={{ ...edited, transcript: null }} />);
  expect(screen.getByLabelText('Noch kein Transkript')).toBeInTheDocument();
  view.rerender(<TranscriptStatus document={{ ...edited, transcriptStatus: undefined }} />);
  expect(screen.getByLabelText('Transkriptstatus noch nicht geladen')).toHaveTextContent('Unbekannt');
});
