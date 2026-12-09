import React, { useCallback, useEffect, useState } from 'react';
import { authApi, getToken, setToken, UNAUTHORIZED_EVENT } from './api';
import { AuthUser } from './types';
import { NavView, NavParams, pathToView, viewToPath } from './nav';
import { Brand } from './components/Logo';
import { HandDefs } from './components/Hand';
import { Landing } from './features/landing/Landing';
import { AuthPage } from './features/auth/AuthPage';
import { TriageHomeView } from './features/triage/TriageHomeView';
import { TriageSubmitView } from './features/triage/TriageSubmitView';
import { TriageReportsView } from './features/triage/TriageReportsView';
import { TriageReportDetailView } from './features/triage/TriageReportDetailView';
import { TriageQueueView } from './features/triage/TriageQueueView';
import { TriageLeaderboardView } from './features/triage/TriageLeaderboardView';
import { TriageGuideView } from './features/triage/TriageGuideView';
import { TriageProgramView } from './features/triage/TriageProgramView';
import { TriageHacktivityView, TriageHacktivityReportView } from './features/triage/TriageHacktivityView';
import { TriageProfileView } from './features/triage/TriageProfileView';
import { AdminUsersView } from './features/triage/AdminUsersView';

const ANALYST_ROLES = ['super_admin', 'analyst'];

const NAV: { view: NavView; label: string; analystOnly?: boolean; adminOnly?: boolean; also?: NavView[] }[] = [
  { view: 'triage', label: 'Overview' },
  { view: 'triage-programs', label: 'Programs', also: ['triage-program'] },
  { view: 'triage-submit', label: 'New report' },
  { view: 'triage-reports', label: 'My reports', also: ['triage-report'] },
  { view: 'triage-queue', label: 'Triage queue', analystOnly: true },
  { view: 'triage-hacktivity', label: 'Hacktivity', also: ['triage-hacktivity-report'] },
  { view: 'triage-leaderboard', label: 'Leaderboard', also: ['triage-profile'] },
  { view: 'triage-guide', label: 'Reporting guide' },
  { view: 'triage-admin', label: 'Users', adminOnly: true },
];

type PublicRoute = 'landing' | 'login' | 'signup';
const publicRoute = (p: string): PublicRoute => (p === '/login' ? 'login' : p === '/signup' ? 'signup' : 'landing');

export const App: React.FC = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState<boolean>(!!getToken());
  const initial = pathToView(window.location.pathname);
  const [view, setView] = useState<NavView>(initial.view);
  const [params, setParams] = useState<NavParams>(initial.params);
  const [pub, setPub] = useState<PublicRoute>(publicRoute(window.location.pathname));
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) return;
    authApi.me().then((res) => {
      if (res.success && res.data) setUser(res.data.user);
      else setToken(null);
      setChecking(false);
    });
  }, []);

  useEffect(() => {
    const out = (e: Event) => { setNotice((e as CustomEvent<string | undefined>).detail || null); setUser(null); setPub('login'); window.history.replaceState({}, '', '/login'); };
    const pop = () => {
      const path = window.location.pathname;
      const p = pathToView(path);
      setView(p.view);
      setParams(p.params);
      setPub(publicRoute(path));
    };
    window.addEventListener(UNAUTHORIZED_EVENT, out);
    window.addEventListener('popstate', pop);
    return () => { window.removeEventListener(UNAUTHORIZED_EVENT, out); window.removeEventListener('popstate', pop); };
  }, []);

  const goPublic = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setPub(publicRoute(path));
    window.scrollTo(0, 0);
  }, []);

  const navigate = useCallback((v: NavView, p?: NavParams) => {
    window.history.pushState({}, '', viewToPath(v, p));
    setView(v);
    setParams(p || {});
    window.scrollTo(0, 0);
  }, []);

  const authed = (u: AuthUser) => {
    window.history.pushState({}, '', '/');
    setView('triage');
    setUser(u);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    goPublic('/');
  };

  if (checking) return <div style={{ padding: 32, color: '#a8404f' }}>Loading…</div>;

  if (!user) {
    return (
      <>
        <HandDefs />
        {pub === 'login' || pub === 'signup' ? <AuthPage mode={pub} go={goPublic} onAuthed={authed} notice={notice} /> : <Landing go={goPublic} />}
      </>
    );
  }

  const analyst = ANALYST_ROLES.includes(user.role);

  return (
    <>
      <HandDefs />
      <header className="app-top">
        <div className="row">
          <Brand onClick={() => navigate('triage')} />
          <nav className="app-tabs" aria-label="Main">
            {NAV.filter((n) => (!n.analystOnly || analyst) && (!n.adminOnly || user.role === 'super_admin')).map((n) => {
              const on = view === n.view || !!n.also?.includes(view);
              return (
                <button key={n.view} className={on ? 'on' : ''} onClick={() => navigate(n.view)} aria-current={on ? 'page' : undefined}>
                  {n.label}
                </button>
              );
            })}
          </nav>
          <div className="app-who">
            <span><b>{user.email.split('@')[0]}</b><small>{analyst ? 'analyst' : 'reporter'}</small></span>
            <button className="link" onClick={logout}>Sign out</button>
          </div>
        </div>
      </header>
      <main className="app-main">
        {view === 'triage' && <TriageHomeView onNavigate={navigate} />}
        {view === 'triage-programs' && <TriageProgramView programId="bluemoon-crm" onNavigate={navigate} />}
        {view === 'triage-program' && <TriageProgramView programId={params.programId} onNavigate={navigate} />}
        {view === 'triage-submit' && <TriageSubmitView onNavigate={navigate} />}
        {view === 'triage-reports' && <TriageReportsView onNavigate={navigate} />}
        {view === 'triage-report' && <TriageReportDetailView reportId={params.reportId} onNavigate={navigate} />}
        {view === 'triage-queue' && <TriageQueueView onNavigate={navigate} />}
        {view === 'triage-hacktivity' && <TriageHacktivityView onNavigate={navigate} />}
        {view === 'triage-hacktivity-report' && <TriageHacktivityReportView reportId={params.reportId} onNavigate={navigate} />}
        {view === 'triage-leaderboard' && <TriageLeaderboardView onNavigate={navigate} />}
        {view === 'triage-profile' && <TriageProfileView username={params.username} onNavigate={navigate} />}
        {view === 'triage-guide' && <TriageGuideView onNavigate={navigate} />}
        {view === 'triage-admin' && <AdminUsersView onNavigate={navigate} />}
      </main>
    </>
  );
};
