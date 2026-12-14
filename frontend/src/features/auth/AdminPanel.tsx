import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, errorMessageKey } from './api';
import { useLocale } from '../localization/useLocale';
import type { MessageKey } from '../localization/messages';
import type {
  ApiClient,
  Invite,
  InviteCreate,
  Provisioning,
  Recovery,
  TechnicalInvitation,
  UserPatch,
} from './api';
import type { components } from '../../../../backend/contracts/fixture.generated';
import { Icon } from '../../components/Icon';
import styles from './AuthApp.module.css';

const stateMessageKey: Record<Provisioning['state'], MessageKey> = {
  pending_invitation: 'admin.statePending',
  ready: 'admin.stateReady',
  registering: 'admin.stateRegistering',
  recovery_required: 'admin.stateRecovery',
  active: 'admin.stateActive',
  cancelled: 'admin.stateCancelled',
};

type ProvisioningPage = components['schemas']['PageOfProvisioning'];

function isAuthorityFailure(failure: unknown) {
  return (
    failure instanceof ApiError &&
    (failure.status === 401 || (failure.status === 403 && failure.code === 'forbidden'))
  );
}
type ProvisioningView = {
  page: ProvisioningPage;
  revisions: ReadonlyMap<string, number>;
};

// Request order, not response arrival order, determines which observation is current.
function mergeProvisioningPage(
  previous: ProvisioningView | null,
  page: ProvisioningPage,
  revision: number,
): ProvisioningView {
  const revisions = new Map<string, number>();
  const items = page.items.map((item) => {
    const priorRevision = previous?.revisions.get(item.workspaceId) ?? 0;
    if (priorRevision > revision) {
      const prior = previous?.page.items.find((row) => row.workspaceId === item.workspaceId);
      if (prior) {
        revisions.set(item.workspaceId, priorRevision);
        return prior;
      }
    }
    revisions.set(item.workspaceId, revision);
    return item;
  });
  return { page: { ...page, items }, revisions };
}

/** The token and its copy status exist only for the current one-time display. */
function InvitationToken({ token, onClose }: { token: string; onClose: () => void }) {
  const { t } = useLocale();
  const [copyStatus, setCopyStatus] = useState<MessageKey | ''>('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(token);
      setCopyStatus('admin.tokenCopied');
    } catch {
      setCopyStatus('admin.copyFailed');
    }
  }
  async function copyLink() {
    const link = new URL('/', window.location.origin);
    link.hash = '/register?' + new URLSearchParams({ invite: token });
    try {
      await navigator.clipboard.writeText(link.href);
      setCopyStatus('admin.linkCopied');
    } catch {
      setCopyStatus('admin.linkCopyFailed');
    }
  }
  return (
    <div className={styles.tokenPanel}>
      <strong>{t('admin.oneTimeToken')}</strong>
      <p className={styles.hint}>{t('admin.tokenHint')}</p>
      <output className={styles.token}>{token}</output>
      <div className={styles.actions}>
        <button type="button" onClick={() => void copy()}>
          {t('admin.copyToken')}
        </button>
        <button type="button" onClick={() => void copyLink()}>
          {t('admin.copyLink')}
        </button>
        <button type="button" className={styles.primary} onClick={onClose}>
          {t('common.close')}
        </button>
      </div>
      <span role="status">{copyStatus && t(copyStatus)}</span>
    </div>
  );
}

export function AdminPanel({
  api,
  onUnauthorized,
  onForbidden,
}: {
  api: ApiClient;
  onUnauthorized: () => void;
  onForbidden?: () => void;
}) {
  const { language, t } = useLocale();
  const [users, setUsers] = useState<components['schemas']['PageOfAdminUser'] | null>(null);
  const [invitations, setInvitations] = useState<components['schemas']['PageOfInvite'] | null>(
    null,
  );
  const [provisioningView, setProvisioning] = useState<ProvisioningView | null>(null);
  const provisioning = provisioningView?.page;
  const [token, setToken] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [observedAt, setObservedAt] = useState(() => Date.now());
  const [showTechnical, setShowTechnical] = useState(false);
  const visibleInvitations =
    invitations?.items.filter(
      (item) =>
        showHistory ||
        (!item.revokedAt && !item.redeemedAt && new Date(item.expiresAt).getTime() > observedAt),
    ) ?? [];
  const [error, setError] = useState<MessageKey | ''>('');
  const [notice, setNotice] = useState<MessageKey | ''>('');
  const [busy, setBusy] = useState(false);
  const [workspace, setWorkspace] = useState('');
  const [technicalToken, setTechnicalToken] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const eligibleWorkspaces =
    provisioning?.items.filter(
      (item) => item.state === 'pending_invitation' || item.state === 'ready',
    ) ?? [];
  const selectedWorkspace = eligibleWorkspaces.some((item) => item.workspaceId === workspace);
  const validTechnicalToken = /^[0-9a-fA-F]{64}$/.test(technicalToken.trim());
  const mounted = useRef(true);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const scope = useRef(new AbortController());
  const sequence = useRef(0);
  const listRevisions = useRef({ users: 0, invitations: 0, provisioning: 0 });
  const statusRevisions = useRef(new Map<string, number>());
  const provisioningCursor = useRef<string | undefined>(undefined);
  const provisioningRead = useRef<number | null>(null);

  const request = useCallback(
    <T,>(path: string, method = 'GET', body?: unknown, headers?: Record<string, string>) =>
      api.request<T>(path, method, body, headers, scope.current.signal),
    [api],
  );

  const report = useCallback(
    (failure: unknown) => {
      if (!mounted.current || (failure instanceof DOMException && failure.name === 'AbortError'))
        return;
      if (failure instanceof ApiError && failure.status === 401) onUnauthorized();
      else if (
        failure instanceof ApiError &&
        failure.status === 403 &&
        failure.code === 'forbidden'
      ) {
        mounted.current = false;
        scope.current.abort();
        onForbidden?.();
      } else setError(errorMessageKey(failure));
    },
    [onUnauthorized, onForbidden],
  );

  const load = useCallback(
    async (kind: 'users' | 'invitations' | 'provisioning', cursor?: string) => {
      const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
      const revision = ++sequence.current;
      listRevisions.current[kind] = revision;
      if (kind === 'provisioning') {
        provisioningCursor.current = cursor;
        provisioningRead.current = revision;
      }
      const isCurrent = () => mounted.current && listRevisions.current[kind] === revision;
      try {
        if (kind === 'users') {
          const result = await request<components['schemas']['PageOfAdminUser']>(
            `/api/v1/admin/users${query}`,
          );
          if (isCurrent()) setUsers(result.data);
        } else if (kind === 'invitations') {
          const result = await request<components['schemas']['PageOfInvite']>(
            `/api/v1/admin/invitations${query}`,
          );
          if (isCurrent()) {
            setObservedAt(Date.now());
            setInvitations(result.data);
          }
        } else {
          const result = await request<ProvisioningPage>(`/api/v1/admin/provisioning${query}`);
          if (isCurrent())
            setProvisioning((previous) => mergeProvisioningPage(previous, result.data, revision));
        }
      } catch (failure) {
        if (isCurrent() || isAuthorityFailure(failure)) report(failure);
      } finally {
        if (kind === 'provisioning' && provisioningRead.current === revision)
          provisioningRead.current = null;
      }
    },
    [request, report],
  );

  useEffect(() => {
    let disposed = false;
    const pendingTimers = timers.current;
    const pendingStatuses = statusRevisions.current;
    scope.current = new AbortController();
    mounted.current = true;
    void Promise.resolve().then(() => {
      if (disposed) return;
      void load('users');
      void load('invitations');
      void load('provisioning');
    });
    return () => {
      disposed = true;
      scope.current.abort();
      mounted.current = false;
      for (const timer of pendingTimers.values()) clearTimeout(timer);
      pendingTimers.clear();
      pendingStatuses.clear();
    };
  }, [load]);

  // The worker is independent of the browser. Refresh only the currently viewed page.
  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      if (disposed || !mounted.current) return;
      if (document.visibilityState === 'visible' && provisioningRead.current === null) {
        setObservedAt(Date.now());
        await load('provisioning', provisioningCursor.current);
      }
      if (!disposed && mounted.current) timer = setTimeout(() => void check(), 10000);
    }
    timer = setTimeout(() => void check(), 10000);
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [load]);

  async function action(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await work();
    } catch (failure) {
      report(failure);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  function updateStatus(item: Provisioning, revision: number) {
    setProvisioning((previous) => {
      if (
        !previous ||
        (previous.revisions.get(item.workspaceId) ?? 0) > revision ||
        !previous.page.items.some((row) => row.workspaceId === item.workspaceId)
      )
        return previous;
      const revisions = new Map(previous.revisions);
      revisions.set(item.workspaceId, revision);
      return {
        page: {
          ...previous.page,
          items: previous.page.items.map((row) =>
            row.workspaceId === item.workspaceId ? item : row,
          ),
        },
        revisions,
      };
    });
  }

  function supersedeStatus(workspaceId: string) {
    const timer = timers.current.get(workspaceId);
    if (timer !== undefined) clearTimeout(timer);
    timers.current.delete(workspaceId);
    const revision = ++sequence.current;
    statusRevisions.current.set(workspaceId, revision);
    return revision;
  }

  function scheduleStatus(response: Response, workspaceId: string, revision: number) {
    const location = response.headers.get('Location');
    const retry = Number(response.headers.get('Retry-After'));
    if (
      !location ||
      !location.startsWith('/api/v1/admin/provisioning?') ||
      !Number.isFinite(retry) ||
      retry < 0 ||
      retry > 2_147_483 ||
      !/^\d+$/.test(response.headers.get('Retry-After') ?? '')
    )
      return false;
    const url = new URL(location, window.location.origin);
    if (
      url.origin !== window.location.origin ||
      url.pathname !== '/api/v1/admin/provisioning' ||
      [...url.searchParams.keys()].length !== 1 ||
      url.searchParams.get('workspaceId') !== workspaceId
    )
      return false;
    timers.current.set(
      workspaceId,
      setTimeout(
        () => {
          timers.current.delete(workspaceId);
          if (statusRevisions.current.get(workspaceId) !== revision) return;
          const readRevision = ++sequence.current;
          statusRevisions.current.set(workspaceId, readRevision);
          void request<ProvisioningPage>(location)
            .then((result) => {
              if (!mounted.current || statusRevisions.current.get(workspaceId) !== readRevision)
                return;
              const item = result.data.items.find((fresh) => fresh.workspaceId === workspaceId);
              if (item) updateStatus(item, readRevision);
            })
            .catch((failure: unknown) => {
              if (
                statusRevisions.current.get(workspaceId) === readRevision ||
                isAuthorityFailure(failure)
              )
                report(failure);
            })
            .finally(() => {
              if (statusRevisions.current.get(workspaceId) === readRevision)
                statusRevisions.current.delete(workspaceId);
            });
        },
        Math.max(1, retry) * 1000,
      ),
    );
    return true;
  }

  async function provision(id: string, recovery?: Recovery['action']) {
    const target = `/api/v1/admin/workspaces/${encodeURIComponent(id)}/${recovery ? 'recovery' : 'technical-invitation'}`;
    const body: Recovery | TechnicalInvitation = recovery
      ? { action: recovery }
      : { token: technicalToken.trim() };
    setTechnicalToken('');
    setConfirmed(false);
    const revision = supersedeStatus(id);
    let scheduled = false;
    try {
      const result = await request<Provisioning>(target, 'POST', body);
      if (!mounted.current || statusRevisions.current.get(id) !== revision) return;
      // The reply describes the POST, even when a later observation arrived first.
      if (result.data.workspaceId === id) updateStatus(result.data, revision);
      setNotice('admin.processingAccepted');
      scheduled = scheduleStatus(result.response, id, revision);
    } finally {
      if (!scheduled && statusRevisions.current.get(id) === revision)
        statusRevisions.current.delete(id);
    }
  }

  return (
    <section className={styles.adminLayout} aria-label={t('common.administration')}>
      <nav className={styles.adminNav} aria-label={t('admin.sections')}>
        <h2>{t('common.administration')}</h2>
        <a href="#admin-invitations">
          <Icon name="tag" /> {t('admin.invitations')}
        </a>
        <a href="#admin-users">
          <Icon name="list" /> {t('admin.users')}
        </a>
        <a href="#admin-provisioning">
          <Icon name="gear" /> {t('admin.provisioning')}
        </a>
      </nav>
      <div className={styles.adminContent}>
        {error && (
          <p role="alert" className={styles.error}>
            {t(error)}
          </p>
        )}
        {notice && <p role="status">{t(notice)}</p>}
        <section
          id="admin-invitations"
          className={styles.card}
          aria-labelledby="admin-invitations-heading"
        >
          <div className={styles.row}>
            <h3 id="admin-invitations-heading">{t('admin.invitations')}</h3>
            <button
              className={styles.primary}
              disabled={busy}
              onClick={() =>
                void action(async () => {
                  setToken('');
                  const input: InviteCreate = {};
                  const result = await request<Invite>('/api/v1/admin/invitations', 'POST', input);
                  setToken(result.data.token ?? '');
                  await load('invitations');
                })
              }
            >
              <Icon name="plus" /> {t('admin.createInvitation')}
            </button>
          </div>
          <p className={styles.hint}>{t('admin.inviteHint')}</p>
          {token && <InvitationToken key={token} token={token} onClose={() => setToken('')} />}
          <label className={styles.historyToggle}>
            <input
              type="checkbox"
              checked={showHistory}
              onChange={(event) => setShowHistory(event.target.checked)}
            />
            {t('admin.showHistory')}
          </label>
          <ul className={styles.records}>
            {visibleInvitations.map((item) => (
              <li key={item.id}>
                <div className={styles.recordText}>
                  <span>{item.id}</span>
                  <small>
                    {item.revokedAt
                      ? t('admin.revoked')
                      : item.redeemedAt
                        ? t('admin.redeemed')
                        : new Date(item.expiresAt).getTime() <= observedAt
                          ? t('admin.expired')
                          : `${t('admin.validUntil')} ${new Date(item.expiresAt).toLocaleString(language === 'de' ? 'de-DE' : 'en-GB')}`}
                  </small>
                </div>
                {!item.revokedAt &&
                  !item.redeemedAt &&
                  !(new Date(item.expiresAt).getTime() <= observedAt) && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        void action(async () => {
                          await request(`/api/v1/admin/invitations/${item.id}`, 'DELETE');
                          await load('invitations');
                        })
                      }
                    >
                      {t('admin.revoke')}
                    </button>
                  )}
              </li>
            ))}
          </ul>
          {invitations && visibleInvitations.length === 0 && (
            <p>{t('admin.noInvitations')}</p>
          )}
          {invitations?.nextCursor && (
            <button onClick={() => void load('invitations', invitations.nextCursor!)}>
              {t('admin.moreInvitations')}
            </button>
          )}
        </section>
        <section id="admin-users" className={styles.card} aria-labelledby="admin-users-heading">
          <h3 id="admin-users-heading">{t('admin.users')}</h3>
          <p className={styles.hint}>{t('admin.lastAdmin')}</p>
          <ul className={styles.records}>
            {users?.items.map((user) => (
              <li key={user.id}>
                <div className={styles.recordText}>
                  <span>{user.userName ?? user.id}</span>
                  <small>
                    {user.isDisabled ? t('admin.disabled') : t('admin.active')} ·{' '}
                    {user.accountKind === 'admin_only'
                      ? t('admin.adminAccount')
                      : t('admin.userAccount')}
                  </small>
                </div>
                <button
                  disabled={busy}
                  onClick={() =>
                    void action(async () => {
                      const patch: UserPatch = { isDisabled: !user.isDisabled };
                      await request(`/api/v1/admin/users/${user.id}`, 'PATCH', patch, {
                        'If-Match': user.etag,
                      });
                      await load('users');
                    })
                  }
                >
                  {user.isDisabled ? t('admin.enable') : t('admin.disable')}
                </button>
              </li>
            ))}
          </ul>
          {users && users.items.length === 0 && <p>{t('admin.noUsers')}</p>}
          <button onClick={() => void load('users')}>{t('admin.refreshUsers')}</button>
          {users?.nextCursor && (
            <button onClick={() => void load('users', users.nextCursor!)}>
              {t('admin.moreUsers')}
            </button>
          )}
        </section>
        <section
          id="admin-provisioning"
          className={styles.card}
          aria-labelledby="admin-provisioning-heading"
        >
          <h3 id="admin-provisioning-heading">{t('admin.provisioning')}</h3>
          <p className={styles.hint}>{t('admin.provisioningHint')}</p>
          <button
            type="button"
            aria-expanded={showTechnical}
            aria-controls="technical-fallback"
            onClick={() => {
              setShowTechnical(!showTechnical);
              setWorkspace('');
              setTechnicalToken('');
              setConfirmed(false);
            }}
          >
            {showTechnical ? t('admin.closeTechnical') : t('admin.technicalOptions')}
          </button>
          {showTechnical && (
            <form
              id="technical-fallback"
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                if (!selectedWorkspace || !confirmed || !validTechnicalToken) return;
                void action(() => provision(workspace));
              }}
            >
              <p className={styles.hint}>{t('admin.exceptionHint')}</p>
              <label>
                {t('admin.chooseUser')}
                <select
                  value={selectedWorkspace ? workspace : ''}
                  onChange={(event) => {
                    setWorkspace(event.target.value);
                    setTechnicalToken('');
                    setConfirmed(false);
                  }}
                  required
                >
                  <option value="">{t('admin.pleaseChoose')}</option>
                  {eligibleWorkspaces.map((item) => (
                    <option key={item.workspaceId} value={item.workspaceId}>
                      {item.userName ?? item.workspaceId}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('admin.technicalInvitation')}
                <input
                  type="password"
                  autoComplete="off"
                  value={technicalToken}
                  onChange={(event) => {
                    setTechnicalToken(event.target.value);
                    setConfirmed(false);
                  }}
                  aria-describedby="technical-invitation-hint"
                  required
                />
              </label>
              <p id="technical-invitation-hint" className={styles.hint}>
                {t('admin.technicalHint')}
              </p>
              {technicalToken && !validTechnicalToken && (
                <p role="alert" className={styles.error}>
                  {t('admin.invalidTechnical')}
                </p>
              )}
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  required
                />
                {t('admin.confirmTechnical')}
              </label>
              <div className={styles.actions}>
                <button
                  type="button"
                  onClick={() => {
                    setTechnicalToken('');
                    setConfirmed(false);
                  }}
                >
                  {t('admin.discardInput')}
                </button>
                <button
                  className={styles.primary}
                  disabled={busy || !confirmed || !selectedWorkspace || !validTechnicalToken}
                >
                  {t('admin.submitInvitation')}
                </button>
              </div>
            </form>
          )}
          <ul className={styles.records}>
            {provisioning?.items.map((item) => (
              <li key={item.workspaceId}>
                <span className={styles.recordText}>
                  {item.userName ?? item.workspaceId} · {t(stateMessageKey[item.state])}
                </span>
                {item.state === 'ready' && (
                  <button
                    disabled={busy}
                    onClick={() => void action(() => provision(item.workspaceId, 'retry_if_safe'))}
                  >
                    {t('admin.confirmProcessing')}
                  </button>
                )}
                {item.state === 'recovery_required' && (
                  <button
                    disabled={busy}
                    onClick={() => void action(() => provision(item.workspaceId, 'verify'))}
                  >
                    {t('admin.confirmVerification')}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {provisioning && provisioning.items.length === 0 && (
            <p>{t('admin.noProvisioning')}</p>
          )}
          {provisioning?.nextCursor && (
            <button onClick={() => void load('provisioning', provisioning.nextCursor!)}>
              {t('admin.moreProvisioning')}
            </button>
          )}
          <button onClick={() => void load('provisioning')}>{t('admin.refreshStatus')}</button>
        </section>
      </div>
    </section>
  );
}
