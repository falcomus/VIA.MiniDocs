import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useTheme } from '../settings/useTheme';
import { AdminPanel } from './AdminPanel';
import { ApiClient, ApiError, errorMessageKey } from './api';
import { useLocale } from '../localization/useLocale';
import { LanguageSelector } from '../localization/LanguageSelector';
import type { MessageKey } from '../localization/messages';
import type { Login, Registration, Session } from './api';
import { AppHeader } from '../../components/AppHeader';
import { Icon } from '../../components/Icon';
import styles from './AuthApp.module.css';
import { clearUploadRecovery, uploadScope } from '../documents/uploadRecovery';

const PersistentApp = lazy(() =>
  import('../documents/PersistentApp').then(({ PersistentApp }) => ({ default: PersistentApp })),
);

export function AuthApp() {
  const { t } = useLocale();
  const [api] = useState(() => new ApiClient());
  const [sessionView, updateSession] = useState<{ session: Session; generation: number } | null>(
    null,
  );
  const confirmedSession = useRef<Session | null>(null);
  const setSession = useCallback((view: { session: Session; generation: number } | null) => {
    if (view?.session.workspaceStatus === 'active' && view.session.workspaceId)
      clearUploadRecovery(uploadScope(view.session.userId, view.session.workspaceId));
    else if (view) clearUploadRecovery();
    confirmedSession.current = view?.session ?? null;
    updateSession(view);
  }, []);
  const session = sessionView?.session;
  const [loading, setLoading] = useState(true);
  const [workspaceRevalidation, setWorkspaceRevalidation] = useState(0);
  const [register, setRegister] = useState(false);
  const [linkToken, setLinkToken] = useState('');
  const inviteDuringSessionCheck = useRef(false);
  const [error, setError] = useState<MessageKey | ''>('');
  const [message, setMessage] = useState<MessageKey | ''>('');
  const [showAdministration, setShowAdministration] = useState(false);
  const [busy, setBusy] = useState(false);
  const [logoutUnknown, setLogoutUnknown] = useState(false);
  const epoch = useRef(0);
  const sessionRead = useRef<number | null>(null);
  const submission = useRef(false);
  const deferredRefresh = useRef<number | null>(null);
  const logoutLocked = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const initialInput = useRef<HTMLInputElement>(null);
  const { mode, setMode } = useTheme();

  useEffect(() => {
    if (!loading && !session && !logoutUnknown) initialInput.current?.focus();
  }, [loading, session, register, logoutUnknown, linkToken]);

  useEffect(() => {
    function consumeInvite() {
      const prefix = '#/register?';
      if (!window.location.hash.startsWith(prefix)) return;
      const token = new URLSearchParams(window.location.hash.slice(prefix.length)).get('invite');
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search,
      );
      if (session) {
        setMessage('auth.alreadySignedIn');
        return;
      }
      if (submission.current || logoutLocked.current) return;
      inviteDuringSessionCheck.current = true;
      const valid = !!token && /^[A-Za-z0-9_-]{43}$/.test(token);
      setRegister(true);
      setLinkToken(valid ? token : '');
      setMessage('');
      setError(valid ? '' : 'auth.invalidInvite');
    }
    consumeInvite();
    window.addEventListener('hashchange', consumeInvite);
    return () => window.removeEventListener('hashchange', consumeInvite);
  }, [session]);

  const invalidate = useCallback(() => {
    epoch.current++;
    api.reset();
  }, [api]);

  const clear = useCallback(
    (preserveUploadRecovery = false) => {
      if (!preserveUploadRecovery) clearUploadRecovery();
      invalidate();
      setSession(null);
      setShowAdministration(false);
      setError('');
      setMessage('');
      setBusy(false);
      setLogoutUnknown(false);
    },
    [invalidate, setSession],
  );

  const refresh = useCallback(
    async (preserveWorkspace = false, pendingPoll = false) => {
      if (logoutLocked.current || submission.current) return;
      const generation = epoch.current;
      if (sessionRead.current === generation) return;
      sessionRead.current = generation;
      if (!pendingPoll) setLoading(true);
      try {
        const result = await api.request<Session>('/api/v1/session');
        if (generation === epoch.current && !logoutLocked.current) {
          const previous = confirmedSession.current;
          if (pendingPoll && previous) {
            if (
              previous.userId !== result.data.userId ||
              previous.workspaceId !== result.data.workspaceId
            ) {
              api.reset();
              setShowAdministration(false);
              setMessage('');
            }
            setError('');
          }
          if (preserveWorkspace && previous) {
            const sameWorkspace =
              previous.userId === result.data.userId &&
              previous.workspaceId === result.data.workspaceId &&
              result.data.workspaceStatus === 'active';
            if (sameWorkspace) setWorkspaceRevalidation((value) => value + 1);
            else {
              api.reset();
              setShowAdministration(false);
              setMessage('');
              setError('');
            }
            if (!result.data.roles.includes('ADMINISTRATOR')) setShowAdministration(false);
          }
          if (inviteDuringSessionCheck.current) setMessage('auth.alreadySignedIn');
          setLinkToken('');
          setRegister(false);
          setSession({ session: result.data, generation });
        }
      } catch (failure) {
        if (generation !== epoch.current || logoutLocked.current) return;
        if (
          pendingPoll &&
          !(failure instanceof ApiError && (failure.status === 401 || failure.status === 403))
        ) {
          setError('auth.statusUnavailable');
          return;
        }
        if (preserveWorkspace || pendingPoll) {
          api.reset();
          setShowAdministration(false);
          setMessage('');
        }
        if (failure instanceof ApiError && failure.status === 401) clearUploadRecovery();
        else setError(errorMessageKey(failure));
        setSession(null);
      } finally {
        if (generation === epoch.current) inviteDuringSessionCheck.current = false;
        if (sessionRead.current === generation) sessionRead.current = null;
        if (generation === epoch.current) setLoading(false);
      }
    },
    [api, setSession],
  );

  useEffect(() => {
    let disposed = false;
    void Promise.resolve().then(() => {
      if (!disposed) return refresh();
    });
    if (typeof BroadcastChannel !== 'undefined') {
      channel.current = new BroadcastChannel('minidocs-session-v1');
      channel.current.onmessage = () => {
        if (logoutLocked.current) return;
        if (submission.current) {
          deferredRefresh.current = epoch.current;
          return;
        }
        clear();
        void refresh();
      };
    }
    const visibility = () => {
      if (logoutLocked.current) return;
      if (submission.current) {
        if (document.visibilityState === 'visible') deferredRefresh.current = epoch.current;
        return;
      }
      if (confirmedSession.current?.workspaceStatus === 'active') {
        if (document.visibilityState === 'visible') void refresh(true);
        return;
      }
      clear(true);
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      disposed = true;
      invalidate();
      document.removeEventListener('visibilitychange', visibility);
      channel.current?.close();
      channel.current = null;
    };
  }, [clear, invalidate, refresh]);

  // Only pending customers need polling. Never replay a registration or login request.
  const waitingForWorkspace =
    session?.workspaceStatus === 'pending' && !session.roles.includes('ADMINISTRATOR');
  useEffect(() => {
    if (!waitingForWorkspace) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      if (disposed) return;
      if (document.visibilityState === 'visible') await refresh(false, true);
      if (!disposed) timer = setTimeout(() => void check(), 5000);
    }
    timer = setTimeout(() => void check(), 5000);
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [session?.userId, session?.workspaceId, waitingForWorkspace, refresh]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submission.current || sessionRead.current === epoch.current) return;
    submission.current = true;
    const form = event.currentTarget;
    const data = new FormData(form);
    const generation = epoch.current;
    setBusy(true);
    setError('');
    try {
      const login: Login = {
        userName: String(data.get('userName')),
        password: String(data.get('password')),
      };
      if (register) {
        const input: Registration = {
          ...login,
          token: linkToken || String(data.get('token')).trim(),
        };
        await api.request('/api/v1/registration', 'POST', input);
        if (generation !== epoch.current) return;
        api.reset();
        setLinkToken('');
        setRegister(false);
        setMessage('auth.registered');
      } else {
        const result = await api.request<Session>('/api/v1/session/login', 'POST', login);
        if (generation !== epoch.current) return;
        api.reset();
        clearUploadRecovery();
        // Only a confirmed, current login may release an uncertain logout.
        logoutLocked.current = false;
        setSession({ session: result.data, generation });
        setMessage('');
        channel.current?.postMessage('changed');
      }
    } catch (failure) {
      if (generation === epoch.current) {
        if (register && failure instanceof ApiError && failure.status === 410) setLinkToken('');
        setError(
          register &&
            failure instanceof ApiError &&
            failure.status === 400 &&
            failure.code === 'validation_failed'
            ? 'auth.registrationRejected'
            : !(failure instanceof ApiError)
              ? 'auth.backendUnavailable'
              : errorMessageKey(failure),
        );
      }
    } finally {
      submission.current = false;
      form.reset();
      const revalidate = deferredRefresh.current === generation;
      deferredRefresh.current = null;
      if (generation === epoch.current) {
        setBusy(false);
        if (revalidate && !logoutLocked.current) {
          clearUploadRecovery();
          invalidate();
          setSession(null);
          void refresh();
        }
      }
    }
  }

  async function logout() {
    const generation = epoch.current;
    logoutLocked.current = true;
    clearUploadRecovery();
    api.reset();
    setBusy(true);
    setError('');
    setSession(null);
    setLogoutUnknown(true);
    try {
      await api.request('/api/v1/session', 'DELETE');
      if (generation !== epoch.current) return;
      logoutLocked.current = false;
      clear();
      channel.current?.postMessage('changed');
    } catch (failure) {
      if (generation !== epoch.current) return;
      if (failure instanceof ApiError && failure.status === 401) {
        logoutLocked.current = false;
        clear();
        channel.current?.postMessage('changed');
      } else {
        clear();
        setLogoutUnknown(true);
        setError(errorMessageKey(failure));
      }
    } finally {
      if (generation === epoch.current) setBusy(false);
    }
  }

  const invalidated = useCallback(() => {
    clear();
    channel.current?.postMessage('changed');
  }, [clear]);

  const forbidden = useCallback(() => {
    clear();
    void refresh();
  }, [clear, refresh]);

  if (
    sessionView &&
    session?.workspaceStatus === 'active' &&
    session.workspaceId &&
    !showAdministration
  ) {
    const actions = (
      <div className={styles.headerAccount}>
        {session.roles.includes('ADMINISTRATOR') && (
          <button type="button" onClick={() => setShowAdministration(true)}>
            {t('common.administration')}
          </button>
        )}
        <span className={styles.accountName}>
          <Icon name="user" />
          {session.displayName}
        </span>
        <button className={styles.logout} type="button" disabled={busy} onClick={() => void logout()}>
          <Icon name="logout" /> {t('common.logout')}
        </button>
      </div>
    );
    return (
      <>
        {loading && <p role="status">{t('auth.sessionChecking')}</p>}
        {!loading && message && <p role="status">{t(message)}</p>}
        <div hidden={loading} style={loading ? undefined : { display: 'contents' }}>
          <Suspense
            fallback={
              <p role="status">{t('auth.workspaceLoading')}</p>
            }
          >
            <PersistentApp
              key={`${session.userId}:${session.workspaceId}:${sessionView.generation}`}
              api={api}
              userId={session.userId}
              workspaceId={session.workspaceId}
              revalidation={workspaceRevalidation}
              onSessionChanged={forbidden}
              actions={actions}
            />
          </Suspense>
        </div>
      </>
    );
  }

  return (
    <main className={styles.page}>
      <AppHeader subtitle={t('common.archive')}>
        <label className={styles.theme}>
          {t('common.appearance')}{' '}
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
            <option value="system">{t('common.system')}</option>
            <option value="light">{t('common.light')}</option>
            <option value="dark">{t('common.dark')}</option>
          </select>
        </label>
        <LanguageSelector />
      </AppHeader>
      <div className={`${styles.content}${session ? '' : ` ${styles.authContent}`}`}>
        {!session && <AuthArtwork />}
        {loading ? (
          <p role="status">{t('auth.sessionChecking')}</p>
        ) : logoutUnknown ? (
          <section className={`${styles.card} ${styles.loginCard}`}>
            <AuthBrand />
            <h1>{t('auth.logoutChecking')}</h1>
            <p>{t('auth.logoutUnconfirmed')}</p>
            {error && (
              <p role="alert" className={styles.error}>
                {t(error)}
              </p>
            )}
            <button
              disabled={busy}
              onClick={() => {
                clear();
                setRegister(false);
              }}
            >
              {t('auth.signInAgain')}
            </button>
          </section>
        ) : session ? (
          <>
            <section className={styles.card}>
              <div className={styles.row}>
                <h1>{t('auth.welcome')} {session.displayName}</h1>
                <button disabled={busy} onClick={() => void logout()}>
                  {t('common.logout')}
                </button>
              </div>
              {session.workspaceStatus === 'pending' && (
                <>
                  <p role="status">
                    {t('auth.workspacePending')}
                  </p>
                  <p className={styles.hint}>
                    {t('auth.workspacePendingHint')}
                  </p>
                </>
              )}
              {session.workspaceStatus === 'suspended' && (
                <p>{t('auth.workspaceSuspended')}</p>
              )}
              {session.workspaceStatus === 'active' && (
                <button type="button" onClick={() => setShowAdministration(false)}>
                  {t('auth.documentOverview')}
                </button>
              )}
              {session.workspaceId === null && (
                <p>{t('auth.adminOnly')}</p>
              )}
            </section>
            {error && (
              <p role="alert" className={styles.error}>
                {t(error)}
              </p>
            )}
            {message && <p role="status">{t(message)}</p>}
            {sessionView && session.roles.includes('ADMINISTRATOR') && (
              <AdminPanel
                key={`${session.userId}:${sessionView.generation}`}
                api={api}
                onUnauthorized={invalidated}
                onForbidden={forbidden}
              />
            )}
          </>
        ) : (
          <section className={`${styles.card} ${styles.loginCard}`}>
            <AuthBrand />
            <div className={styles.authIntro}>
              <h1>{register ? t('auth.registerWithInvite') : t('common.login')}</h1>
              <p>
                {register
                  ? t('auth.registrationIntro')
                  : t('auth.loginIntro')}
              </p>
            </div>
            {error && (
              <p role="alert" className={styles.error}>
                {t(error)}
              </p>
            )}
            {message && <p role="status">{t(message)}</p>}
            <form
              key={register ? 'register' : 'login'}
              onSubmit={(e) => void submit(e)}
              className={styles.form}
            >
              {register && !linkToken && (
                <label>
                  {t('auth.inviteToken')}
                  <input
                    ref={initialInput}
                    name="token"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-describedby="registration-token-hint"
                    required
                  />
                </label>
              )}
              {register && !linkToken && (
                <p id="registration-token-hint" className={styles.hint}>
                  {t('auth.inviteHint')}
                </p>
              )}
              <label>
                {t('common.userName')}
                <input
                  ref={register && !linkToken ? undefined : initialInput}
                  name="userName"
                  autoComplete="username"
                  maxLength={256}
                  required
                />
              </label>
              <label>
                {t('common.password')}
                <input
                  name="password"
                  type="password"
                  autoComplete={register ? 'new-password' : 'current-password'}
                  minLength={register ? 12 : undefined}
                  maxLength={register ? 128 : 1024}
                  aria-describedby={register ? 'registration-password-hint' : undefined}
                  required
                />
              </label>
              {register && (
                <p id="registration-password-hint" className={styles.hint}>
                  {t('auth.passwordHint')}
                </p>
              )}
              <button className={styles.primary} disabled={busy}>
                {register ? t('auth.register') : t('common.login')}
              </button>
            </form>
            <button
              className={styles.secondary}
              onClick={() => {
                epoch.current++;
                setRegister(!register);
                setLinkToken('');
                setBusy(false);
                setError('');
                setMessage('');
                api.reset();
              }}
            >
              {register ? t('auth.backToLogin') : t('auth.registerWithInvite')}
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

/** The familiar MiniDoc mark is repeated at a readable scale on the authentication card. */
function AuthBrand() {
  return (
    <div className={styles.authBrand}>
      <span className={styles.authLogo} aria-hidden="true">
        MD
      </span>
      <span>VIA.MiniDocs</span>
    </div>
  );
}

/** Decorative, theme-aware artwork; no external image requests or interactive elements. */
function AuthArtwork() {
  return (
    <svg
      className={styles.authArtwork}
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <g transform="translate(100 190) rotate(-13 160 210)">
          <rect x="0" y="22" width="270" height="354" rx="18" />
          <rect x="22" y="0" width="270" height="354" rx="18" fill="var(--panel)" />
          <path d="M220 0v72h72M55 108h160M55 132h202M55 156h136M55 205h202M55 229h174M55 253h202M55 277h94" />
          <rect x="55" y="54" width="110" height="22" rx="5" fill="currentColor" />
        </g>
        <g transform="translate(1055 410) rotate(12 140 180)">
          <rect x="22" y="22" width="265" height="350" rx="18" />
          <rect width="265" height="350" rx="18" fill="var(--panel)" />
          <path d="M195 0v70h70M34 102h194M34 126h144M34 150h194M34 208h194M34 232h168M34 256h194M34 280h110" />
          <rect x="34" y="52" width="100" height="22" rx="5" fill="currentColor" />
        </g>
        <path
          d="M-30 715C260 605 370 780 575 850M930 95C1120 180 1320 90 1470 160"
          strokeDasharray="5 12"
        />
        <circle cx="390" cy="125" r="7" />
        <circle cx="1090" cy="170" r="11" />
        <circle cx="1010" cy="740" r="5" />
        <circle cx="240" cy="748" r="9" />
      </g>
    </svg>
  );
}
