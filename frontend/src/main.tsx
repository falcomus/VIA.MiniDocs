import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthApp } from './features/auth/AuthApp';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { buildInfo } from './buildInfo';
import './styles/global.css';

const DemoApp = lazy(() => import('./App').then(({ App }) => ({ default: App })));
const DemoViewer = lazy(() =>
  import('./features/viewer/StandaloneViewer').then(({ StandaloneViewer }) => ({
    default: StandaloneViewer,
  })),
);
const container = document.getElementById('root');

if (!container) {
  throw new Error('Der Anwendungs-Container #root wurde nicht gefunden.');
}

createRoot(container, {
  onCaughtError(error) {
    // Do not log arbitrary messages, stacks or workspace data into a shareable diagnostic.
    console.error('[MiniDocs] Rendering failed', {
      buildId: buildInfo.buildId,
      category:
        error instanceof DOMException && error.name === 'NotFoundError'
          ? 'NotFoundError'
          : 'render-error',
    });
  },
}).render(
  <StrictMode>
    <AppErrorBoundary onReload={() => window.location.reload()}>
      {import.meta.env.MODE !== 'demo' ? (
        <AuthApp />
      ) : (
        <Suspense fallback={<p role="status">Demo wird geladen …</p>}>
          {new URLSearchParams(window.location.search).has('viewer') ||
          new URLSearchParams(window.location.search).has('document') ? (
            <DemoViewer />
          ) : (
            <DemoApp />
          )}
        </Suspense>
      )}
    </AppErrorBoundary>
  </StrictMode>,
);
