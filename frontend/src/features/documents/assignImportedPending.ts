import type { components } from '../../../../backend/contracts/fixture.generated';
import { errorMessage, type ApiClient } from '../auth/api';
import { autoAssignPending } from './autoAssignPending';
import type { ImportResult } from './importResult';

type Page = components['schemas']['PageOfPendingTranscriptDto'];

/**
 * Scan the authenticated import queue after confirmed PDF uploads. Only fresh document identities
 * can trigger a write. The existing atomic only_unique assignment rechecks both versions, all
 * candidates and competing pending sources. At most one attempt per imported document is made.
 */
export async function assignImportedPending(
  api: ApiClient,
  documentIds: ReadonlySet<string>,
  signal: AbortSignal,
  reportFailure: (failure: unknown) => void,
): Promise<ImportResult[]> {
  const remaining = new Set(documentIds);
  const results: ImportResult[] = [];
  const cursors = new Set<string>();
  let cursor: string | null = null;
  try {
    while (remaining.size && !signal.aborted) {
      const { data }: { data: Page } = await api.request<Page>(
        '/api/v1/pending-transcripts?limit=50' +
          (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''),
        'GET',
        undefined,
        undefined,
        signal,
      );
      if (data.nextCursor && cursors.has(data.nextCursor))
        throw new Error('Ungültige Seitenfolge im Importeingang.');
      for (const row of data.items) {
        if (signal.aborted) return results;
        const matchingIds = row.candidateDocumentIds.filter((id) => remaining.has(id));
        if (!matchingIds.length || row.status !== 'pending') continue;
        // Multiple candidates are deliberately not resolved by selecting the newly uploaded one.
        for (const id of matchingIds) remaining.delete(id);
        const outcome = await autoAssignPending(api, row, undefined, signal, reportFailure);
        const source = row.sourceName ?? row.fileName;
        results.push({
          ...outcome,
          source,
          kind: 'transcript',
          name: source === row.fileName ? row.fileName : `${source} → ${row.fileName}`,
        });
        if (outcome.stop) return results;
      }
      if (!data.nextCursor) break;
      cursors.add(data.nextCursor);
      cursor = data.nextCursor;
    }
  } catch (failure) {
    if (!signal.aborted) {
      reportFailure(failure);
      results.push({
        name: 'Vorgemerkte Transkripte',
        source: 'Importprüfung',
        status: 'failed',
        reason: `Weitere Zuordnungen konnten nicht geprüft werden: ${errorMessage(failure)}`,
      });
    }
  }
  return results;
}
