import { useLocale } from '../localization/useLocale';
import type { ReactNode } from 'react';
import { App } from '../../App';
import type { ApiClient } from '../auth/api';
import { usePersistentWorkspace } from './usePersistentWorkspace';
import { PrivatePreviewSession } from './privatePreviewSession';

export function PersistentApp({
  api,
  userId,
  workspaceId,
  revalidation,
  onSessionChanged,
  actions,
}: {
  readonly api: ApiClient;
  readonly userId: string;
  readonly workspaceId: string;
  readonly revalidation: number;
  readonly onSessionChanged: () => void;
  readonly actions: ReactNode;
}) {
  const { t } = useLocale();
  const workspace = usePersistentWorkspace(
    api,
    workspaceId,
    onSessionChanged,
    revalidation,
    userId,
  );
  return workspace.ready ? (
    <PrivatePreviewSession.Provider value={api.sessionSignal}>
      <App persistent={workspace} accountActions={actions} />
    </PrivatePreviewSession.Provider>
  ) : (
    <section>
      <p role="status">{t('auth.workspaceLoading')}</p>
      {workspace.error && (
        <p role="alert">
          {workspace.error} <button onClick={() => void workspace.reload()}>{t('workspace.reload')}</button>
        </p>
      )}
      {actions}
    </section>
  );
}
