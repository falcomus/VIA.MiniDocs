import type { ReactNode } from 'react';
import { buildIdentification, buildInfo, buildLabel } from '../buildInfo';
import styles from './AppHeader.module.css';

/** Shared product header; it has no dependency on document or session data. */
export function AppHeader({
  subtitle,
  children,
}: {
  readonly subtitle: string;
  readonly children: ReactNode;
}) {
  return (
    <header className={styles.topbar}>
      <div className={styles.brand}>
        <span className={styles.logo}>MD</span>
        <div>
          <b>VIA.MiniDocs</b>
          <small>{subtitle}</small>
          <small title={buildIdentification}>
            v{buildInfo.version} · {buildLabel} {buildInfo.buildId.slice(0, 8)}
          </small>
        </div>
      </div>
      {children}
    </header>
  );
}
