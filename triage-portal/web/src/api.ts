import { ApiResponse, AuthUser } from './types';

const TOKEN_KEY = 'triage_token';
export const getToken = (): string | null => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t: string | null) => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
};

export const UNAUTHORIZED_EVENT = 'triage:unauthorized';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(endpoint, { ...options, headers: { ...headers, ...(options.headers as Record<string, string>) } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Network connection failed';
    return { success: false, error: { code: 'NETWORK_ERROR', message: `Unable to reach the triage server (${msg}).` } };
  }

  const raw = await res.text();
  let json: ApiResponse<T> | null = null;
  if (raw.trim()) {
    try { json = JSON.parse(raw); } catch {
      return { success: false, error: { code: `HTTP_${res.status}`, message: `Unexpected response from server (HTTP ${res.status}).` } };
    }
  }
  if (res.status === 401 && !/\/auth\/(login|register|me)/.test(endpoint)) {
    setToken(null);
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
  // A banned account is signed out wherever it is; the login page explains why.
  if (res.status === 403 && json && json.error && json.error.code === 'ACCOUNT_BANNED') {
    setToken(null);
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail: json.error.message }));
  }
  if (!res.ok) {
    return json && json.error ? json : { success: false, error: { code: `HTTP_${res.status}`, message: `Request failed (HTTP ${res.status}).` } };
  }
  return json ?? { success: true, data: undefined as unknown as T };
}

export const authApi = {
  login: (username: string, password: string) =>
    request<{ token: string; user: AuthUser }>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  register: (input: { username: string; password: string; firstName: string; lastName: string }) =>
    request<{ token: string; user: AuthUser }>('/api/v1/auth/register', { method: 'POST', body: JSON.stringify(input) }),
  me: () => request<{ user: AuthUser }>('/api/v1/auth/me'),
};

export const triageApi = {
  me: () => request<import('./types').TriageMe>('/api/v1/triage/me'),

  stats: () => request<import('./types').TriageStats>('/api/v1/triage/stats'),

  guide: () => request<import('./types').TriageGuide>('/api/v1/triage/guide'),

  controls: () =>
    request<{ controls: import('./types').TriageControl[] }>('/api/v1/triage/security-controls'),

  listReports: (params?: { status?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return request<import('./types').TriageListResponse>(
      `/api/v1/triage/reports${query ? `?${query}` : ''}`,
    );
  },

  getReport: (id: string) =>
    request<import('./types').TriageReportEnvelope>(`/api/v1/triage/reports/${id}`),

  createReport: (input: import('./types').TriageCreateInput) =>
    request<{ report: import('./types').TriageReport; quality: import('./types').TriageQuality }>(
      '/api/v1/triage/reports',
      { method: 'POST', body: JSON.stringify(input) },
    ),

  updateReport: (id: string, input: Partial<import('./types').TriageCreateInput> & { resubmit?: boolean }) =>
    request<{ report: import('./types').TriageReport; quality: import('./types').TriageQuality }>(
      `/api/v1/triage/reports/${id}`,
      { method: 'PATCH', body: JSON.stringify(input) },
    ),

  comment: (id: string, body: string) =>
    request<{ comment: import('./types').TriageComment }>(`/api/v1/triage/reports/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  queue: (params?: { status?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return request<import('./types').TriageListResponse>(
      `/api/v1/triage/queue${query ? `?${query}` : ''}`,
    );
  },

  decide: (id: string, input: import('./types').TriageDecisionInput) =>
    request<import('./types').TriageDecisionResult>(`/api/v1/triage/queue/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  adminUsers: () => request<{ users: import('./types').AdminUserRow[]; strikeLimit: number }>('/api/v1/triage/admin/users'),
  setRole: (id: string, role: 'analyst' | 'student') =>
    request<{ id: string; role: string }>(`/api/v1/triage/admin/users/${encodeURIComponent(id)}/role`, { method: 'POST', body: JSON.stringify({ role }) }),
  unbanUser: (id: string) => request<{ id: string; banned: boolean }>(`/api/v1/triage/admin/users/${encodeURIComponent(id)}/unban`, { method: 'POST' }),

  uploadImage: (file: Blob) =>
    request<{ id: string; url: string; markdown: string }>('/api/v1/triage/attachments', {
      method: 'POST',
      body: file,
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
    }),

  programs: () => request<{ programs: import('./types').ProgramSummary[] }>('/api/v1/triage/programs'),

  program: (id: string) => request<import('./types').ProgramDetail>(`/api/v1/triage/programs/${encodeURIComponent(id)}`),

  setAutoFix: (id: string, autoFix: boolean) =>
    request<{ settings: { autoFix: boolean } }>(`/api/v1/triage/programs/${encodeURIComponent(id)}/settings`, {
      method: 'PATCH',
      body: JSON.stringify({ autoFix }),
    }),

  publish: (id: string) =>
    request<{ report: import('./types').TriageReport }>(`/api/v1/triage/reports/${encodeURIComponent(id)}/publish`, { method: 'POST' }),

  unpublish: (id: string) =>
    request<{ report: import('./types').TriageReport }>(`/api/v1/triage/reports/${encodeURIComponent(id)}/unpublish`, { method: 'POST' }),

  hacktivity: (page = 1) =>
    request<{ reports: import('./types').PublicReport[]; meta: { page: number; totalPages: number; total: number } }>(
      `/api/v1/triage/hacktivity?page=${page}&limit=20`,
    ),

  hacktivityReport: (id: string) =>
    request<{ report: import('./types').PublicReport }>(`/api/v1/triage/hacktivity/${encodeURIComponent(id)}`),

  profile: (username: string) =>
    request<{ profile: import('./types').UserProfile }>(`/api/v1/triage/users/${encodeURIComponent(username)}/profile`),

  leaderboard: () =>
    request<{ leaderboard: import('./types').TriageLeaderboardRow[]; total: number }>(
      '/api/v1/triage/leaderboard',
    ),
};

export const publicApi = {
  overview: () => request<import('./types').PublicOverview>('/api/v1/public/overview'),
};
