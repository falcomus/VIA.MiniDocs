import { Component, type ContextType, type ReactNode } from 'react';
import { LocaleContext } from '../features/localization/useLocale';
import styles from './AppErrorBoundary.module.css';

type Props = {
  readonly children: ReactNode;
  readonly onReload: () => void;
};

/** A last-resort rendering fallback. Reload reads the server state; it never replays writes. */
export class AppErrorBoundary extends Component<Props, { failed: boolean }> {
  static contextType = LocaleContext;
  declare context: ContextType<typeof LocaleContext>;
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const { t, setLanguage } = this.context;
    return (
      <main className={styles.page} translate="no">
        <section className={styles.panel} aria-labelledby="render-error-title">
          <h1 id="render-error-title">MiniDocs</h1>
          <div role="alert">
            {setLanguage ? (
              <p>{t('operation.render_failed')}</p>
            ) : (
              <>
                <p>Bei der Darstellung ist ein Fehler aufgetreten. Bitte lade die Anwendung neu.</p>
                <p lang="en">An unexpected display error occurred. Please reload the application.</p>
              </>
            )}
          </div>
          <button type="button" className={styles.reload} onClick={this.props.onReload}>
            {setLanguage ? t('workspace.reload') : <>Neu laden / <span lang="en">Reload</span></>}
          </button>
        </section>
      </main>
    );
  }
}
