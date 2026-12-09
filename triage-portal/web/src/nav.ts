export type NavView =
  | 'triage'
  | 'triage-programs'
  | 'triage-program'
  | 'triage-submit'
  | 'triage-reports'
  | 'triage-report'
  | 'triage-queue'
  | 'triage-hacktivity'
  | 'triage-hacktivity-report'
  | 'triage-leaderboard'
  | 'triage-profile'
  | 'triage-guide'
  | 'triage-admin';

export interface NavParams {
  reportId?: string;
  username?: string;
  programId?: string;
}

const enc = encodeURIComponent;

export const viewToPath = (view: NavView, p?: NavParams): string => {
  switch (view) {
    case 'triage-programs': return '/programs';
    case 'triage-program': return `/programs/${enc(p?.programId || 'bluemoon-crm')}`;
    case 'triage-submit': return '/new';
    case 'triage-reports': return '/reports';
    case 'triage-report': return p?.reportId ? `/reports/${enc(p.reportId)}` : '/reports';
    case 'triage-queue': return '/queue';
    case 'triage-hacktivity': return '/hacktivity';
    case 'triage-hacktivity-report': return p?.reportId ? `/hacktivity/${enc(p.reportId)}` : '/hacktivity';
    case 'triage-leaderboard': return '/leaderboard';
    case 'triage-profile': return p?.username ? `/u/${enc(p.username)}` : '/leaderboard';
    case 'triage-guide': return '/guide';
    case 'triage-admin': return '/admin';
    default: return '/';
  }
};

export const pathToView = (pathname: string): { view: NavView; params: NavParams } => {
  const p = pathname.replace(/\/$/, '') || '/';
  const dec = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
  if (p === '/programs') return { view: 'triage-programs', params: {} };
  if (p.startsWith('/programs/')) return { view: 'triage-program', params: { programId: dec(p.slice(10)) } };
  if (p === '/new') return { view: 'triage-submit', params: {} };
  if (p === '/reports') return { view: 'triage-reports', params: {} };
  if (p.startsWith('/reports/')) return { view: 'triage-report', params: { reportId: dec(p.slice(9)) } };
  if (p === '/queue') return { view: 'triage-queue', params: {} };
  if (p === '/hacktivity') return { view: 'triage-hacktivity', params: {} };
  if (p.startsWith('/hacktivity/')) return { view: 'triage-hacktivity-report', params: { reportId: dec(p.slice(12)) } };
  if (p === '/leaderboard') return { view: 'triage-leaderboard', params: {} };
  if (p.startsWith('/u/')) return { view: 'triage-profile', params: { username: dec(p.slice(3)) } };
  if (p === '/guide') return { view: 'triage-guide', params: {} };
  if (p === '/admin') return { view: 'triage-admin', params: {} };
  return { view: 'triage', params: {} };
};
