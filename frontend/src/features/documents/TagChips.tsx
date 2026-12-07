import type { CSSProperties } from 'react';
import type { TagDefinition, TagId } from './tags';
import styles from './TagChips.module.css';
export function TagChips({
  ids,
  tags,
}: {
  readonly ids?: readonly TagId[];
  readonly tags: readonly TagDefinition[];
}) {
  const assigned = tags.filter((tag) => ids?.includes(tag.id));
  return assigned.length ? (
    <span className={styles.chips}>
      {assigned.map((tag) => (
        <span
          className={styles.chip}
          key={tag.id}
          title={tag.description}
          style={{ '--tag-color': tag.color } as CSSProperties}
        >
          <span className={styles.dot} style={{ backgroundColor: tag.color }} aria-hidden="true" />
          {tag.name}
        </span>
      ))}
    </span>
  ) : null;
}
