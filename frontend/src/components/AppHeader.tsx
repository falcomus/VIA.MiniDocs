import type { ReactNode } from 'react';
import { localizedBuildIdentification, buildInfo, buildLabel } from '../buildInfo';
import styles from './AppHeader.module.css';
import { useLocale } from '../features/localization/useLocale';

/** Shared product header; it has no dependency on document or session data. */
export function AppHeader({
  subtitle,
  children,
}: {
  readonly subtitle: string;
  readonly children: ReactNode;
}) {
  const { language } = useLocale();
  return (
    <header className={styles.topbar}>
      <div className={styles.brand}>
        <span className={styles.logo}>MD</span>
        <div>
          <b>VIA.MiniDocs</b>
          <small>{subtitle}</small>
          <small title={localizedBuildIdentification(language)}>
            v{buildInfo.version} · {buildLabel} {buildInfo.buildId.slice(0, 8)}
          </small>
        </div>
      </div>
      {children}
    </header>
  );
}
