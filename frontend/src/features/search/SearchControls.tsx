import { useLocale } from '../localization/useLocale';
import { useEffect, useRef } from 'react';
import { Icon } from '../../components/Icon';
import type { TagDefinition } from '../documents/tags';
import { datePreset } from './search';
import { localToday } from './useSearchState';
import type { SearchControlsState, SearchState } from './useSearchState';
import styles from './SearchControls.module.css';
export function SearchControls({
  search,
  onChange,
  tags,
}: {
  readonly tags: readonly TagDefinition[];
  readonly search: SearchControlsState;
  readonly onChange: (next: SearchState) => void;
}) {
  const { t } = useLocale();
  const input = useRef<HTMLInputElement>(null);
  const filterButton = useRef<HTMLButtonElement>(null);
  const { criteria } = search;
  const filtersActive = !!(
    criteria.from || criteria.to || criteria.tagIds.length || criteria.scope === 'topic'
  );
  const update = (patch: Partial<SearchState>) => onChange({ ...criteria, ...patch });
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        event.key === '/' &&
        !(
          target instanceof HTMLElement &&
          (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
        ) &&
        !document.querySelector('[aria-modal="true"]')
      ) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);
  return (
    <>
      <div className={styles.container}>
        <div className={styles.search}>
          <div className={styles.searchBox}>
            <Icon name="search" />
            <input
              ref={input}
              type="search"
              aria-label={t('workspace.search_documents')}
              placeholder={t('workspace.search_placeholder')}
              value={criteria.query}
              onChange={(event) => update({ query: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation();
                  update({ query: '' });
                  event.currentTarget.blur();
                }
              }}
            />
            {criteria.query && (
              <button
                type="button"
                className={styles.clear}
                aria-label={t('workspace.clear_search_text')}
                onClick={() => {
                  update({ query: '' });
                  input.current?.focus();
                }}
              >
                <Icon name="x" />
              </button>
            )}
            <div className={styles.segment} aria-label={t('workspace.search_mode')}>
              <button
                type="button"
                aria-pressed={criteria.mode === 'title'}
                className={criteria.mode === 'title' ? styles.active : undefined}
                onClick={() => update({ mode: 'title' })}
              >
                {t('workspace.title_only')}
              </button>
              <button
                type="button"
                aria-pressed={criteria.mode === 'full'}
                className={criteria.mode === 'full' ? styles.active : undefined}
                onClick={() => update({ mode: 'full' })}
              >
                {t('workspace.full_text')}
              </button>
            </div>
          </div>
          <button
            ref={filterButton}
            className={styles.button}
            aria-label="Filter"
            aria-description={filtersActive ? t('workspace.filter_active') : undefined}
            aria-expanded={search.filterOpen}
            aria-controls="search-filter"
            onClick={() => search.setFilterOpen(!search.filterOpen)}
          >
            <Icon name="filter" />
            Filter
            {filtersActive && (
              <span className={styles.filterIndicator} aria-hidden="true">
                {t('workspace.active')}
              </span>
            )}
          </button>
        </div>
      </div>
      {search.filterOpen && (
        <div
          id="search-filter"
          className={styles.filter}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              search.setFilterOpen(false);
              filterButton.current?.focus();
            }
          }}
        >
          <div className={styles.group}>
            <span className={styles.groupTitle}>{t('workspace.date_range')}</span>
            <label>
              {t('workspace.from')}{' '}
              <input
                type="date"
                value={criteria.from}
                onChange={(event) => update({ from: event.target.value })}
              />
            </label>
            <label>
              {t('workspace.to')}{' '}
              <input
                type="date"
                value={criteria.to}
                onChange={(event) => update({ to: event.target.value })}
              />
            </label>
            <button
              className={styles.filterAction}
              onClick={() => update(datePreset('12m', localToday(new Date())))}
            >
              {t('workspace.12_months')}
            </button>
            <button
              className={styles.filterAction}
              onClick={() => update(datePreset('year', localToday(new Date())))}
            >
              {t('workspace.this_year')}
            </button>
          </div>
          <fieldset className={styles.tagGroup}>
            <legend className={styles.srOnly}>{t('workspace.tags_all_must_match')}</legend>
            <div className={styles.tagChoices}>
              <span className={styles.groupTitle} aria-hidden="true">
                {t('workspace.tags_all_must_match')}
              </span>
              {tags.map((tag) => (
                <label key={tag.id} className={styles.tagChoice}>
                  <input
                    type="checkbox"
                    checked={criteria.tagIds.includes(tag.id)}
                    onChange={(event) =>
                      update({
                        tagIds: event.target.checked
                          ? [...criteria.tagIds, tag.id]
                          : criteria.tagIds.filter((id) => id !== tag.id),
                      })
                    }
                  />
                  <span
                    className={styles.tagDot}
                    style={{ backgroundColor: tag.color }}
                    aria-hidden="true"
                  />
                  {tag.name}
                  <Icon name="check" className={styles.tagCheck} />
                </label>
              ))}
            </div>
          </fieldset>
          <div className={styles.group}>
            <label>
              <span className={styles.groupTitle}>{t('workspace.scope')}</span>
              <select
                value={criteria.scope}
                onChange={(event) =>
                  update({ scope: event.target.value === 'topic' ? 'topic' : 'all' })
                }
              >
                <option value="all">{t('workspace.all_topics')}</option>
                <option value="topic">{t('workspace.current_topic_scope')}</option>
              </select>
            </label>
            <button
              className={`${styles.filterAction} ${styles.resetAction}`}
              onClick={() => update({ from: '', to: '', tagIds: [], scope: 'all' })}
            >
              <Icon name="x" />{' '}{t('workspace.reset_filters')}
            </button>
          </div>
          {criteria.from && criteria.to && criteria.from > criteria.to && (
            <span className={styles.filterError} role="alert">
              {t('workspace.the_start_date_is_after_the_end_date')}
            </span>
          )}
        </div>
      )}
    </>
  );
}
