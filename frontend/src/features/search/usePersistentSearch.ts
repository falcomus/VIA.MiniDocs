import { useLocale } from '../localization/useLocale';
import { useEffect, useState } from 'react';
import type { components, paths } from '../../../../backend/contracts/fixture.generated';
import type { MessageKey } from '../localization/messages';
import { ApiError, errorMessageKey } from '../auth/api';
import type { ApiClient } from '../auth/api';
import type { SearchState } from './useSearchState';

type Query = NonNullable<paths['/api/v1/search']['get']['parameters']['query']>;
type Page = components['schemas']['PageOfSearchResultDto'];
const emptyItems: readonly Page['items'][number][] = [];
export interface SearchSource {
  readonly api: ApiClient;
  readonly session: AbortSignal;
  readonly revision: object | null;
  readonly onSessionChanged: () => void;
}

/** A cursor is only valid for the exact filters and sort that produced it. */
export function searchPath(
  criteria: SearchState,
  sort: NonNullable<Query['sort']>,
  topicId: string,
) {
  const query = new URLSearchParams({ q: criteria.query, mode: criteria.mode, sort, limit: '50' });
  if (criteria.scope === 'topic') query.set('topicId', topicId);
  if (criteria.from) query.set('from', criteria.from);
  if (criteria.to) query.set('to', criteria.to);
  for (const id of [...new Set(criteria.tagIds)].sort()) query.append('tagIds', id);
  return '/api/v1/search?' + query.toString();
}

interface Navigation {
  readonly source: SearchSource | undefined;
  readonly path: string | null;
  readonly cursors: readonly string[];
  readonly attempt: number;
}
interface ReadResult {
  readonly source: SearchSource;
  readonly path: string;
  readonly cursor: string;
  readonly attempt: number;
  readonly page: Page | null;
  readonly error: MessageKey | '';
}

/** One server-ordered page at a time; superseded requests cannot populate a new query or session. */
export function usePersistentSearch(source: SearchSource | undefined, path: string | null) {
  const { t } = useLocale();
  const [navigation, setNavigation] = useState<Navigation>(() => ({
    source,
    path,
    cursors: [],
    attempt: 0,
  }));
  const [read, setRead] = useState<ReadResult | null>(null);
  // Reset even when criteria return to a previously used value (A → B → A).
  const changed = navigation.source !== source || navigation.path !== path;
  const current = changed
    ? { source, path, cursors: [], attempt: navigation.attempt + 1 }
    : navigation;
  if (changed) setNavigation(current);
  const { cursors, attempt } = current;
  const cursor = cursors.at(-1) ?? '';
  useEffect(() => {
    if (!source || !path || source.session.aborted) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, source.session]);
    const request = cursor ? path + '&cursor=' + encodeURIComponent(cursor) : path;
    const timer = setTimeout(
      () => {
        if (signal.aborted) return;
        void source.api.request<Page>(request, 'GET', undefined, undefined, signal).then(
          ({ data }) => {
            if (!signal.aborted && !source.session.aborted)
              setRead({ source, path, cursor, attempt, page: data, error: '' });
          },
          (failure: unknown) => {
            if (signal.aborted || source.session.aborted) return;
            setRead({ source, path, cursor, attempt, page: null, error: errorMessageKey(failure) });
            if (
              failure instanceof ApiError &&
              (failure.status === 401 || failure.code === 'forbidden')
            ) {
              source.onSessionChanged();
            }
          },
        );
      },
      cursor ? 0 : 200,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [source, path, cursor, attempt]);

  const active = !!source && !!path && !source.session.aborted;
  const result =
    active &&
    read &&
    read.source === source &&
    read.path === path &&
    read.cursor === cursor &&
    read.attempt === attempt
      ? read
      : null;
  const nextCursor = result?.page?.nextCursor;
  const repeated = !!nextCursor && cursors.includes(nextCursor);
  function go(next: readonly string[]) {
    if (!source || !path || source.session.aborted) return;
    setNavigation({ source, path, cursors: next, attempt: attempt + 1 });
  }
  return {
    active,
    loading: active && !result,
    error: repeated ? t('operation.the_search_page_sequence_repeats') : (result?.error ? t(result.error) : ''),
    items: repeated ? emptyItems : (result?.page?.items ?? emptyItems),
    pageNumber: cursors.length + 1,
    hasNext: !!nextCursor && !repeated,
    hasPrevious: active && cursors.length > 0,
    next: () => {
      if (nextCursor && !repeated) go([...cursors, nextCursor]);
    },
    previous: () => {
      if (cursors.length) go(cursors.slice(0, -1));
    },
    retry: () => go([]),
  };
}
