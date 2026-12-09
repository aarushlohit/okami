import {
  ApiResponse,
  AuthData,
  Lead,
  Company,
  Contact,
  Pipeline,
  Deal,
  Ticket,
  TicketMessage,
  Activity,
  CRMDocument,
  PipelineStage,
  PipelineMetrics,
  ConversionMetrics,
  SupportMetrics,
  Task,
  TaskStatus,
  TaskPriority,
  CreateTaskInput,
  UpdateTaskInput,
} from './types';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const defaultHeaders: HeadersInit = {
    Accept: 'application/json',
  };

  // Attach the session token. Without this every authenticated call
  // 401s and the CRM views render empty.
  let token: string | null = null;
  try {
    token = localStorage.getItem('bm_token');
  } catch {
    token = null;
  }
  if (token) {
    (defaultHeaders as Record<string, string>).Authorization = `Bearer ${token}`;
  }

  if (options.body && !(options.body instanceof FormData)) {
    (defaultHeaders as Record<string, string>)['Content-Type'] = 'application/json';
  }

  let res: Response;
  try {
    res = await fetch(endpoint, {
      ...options,
      credentials: 'include',
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });
  } catch (networkErr: unknown) {
    const message = networkErr instanceof Error ? networkErr.message : 'Network connection failed';
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: `Unable to connect to BlueMoon server (${message}). Please verify the backend API is running.`,
      },
    };
  }

  const rawText = await res.text();
  let json: ApiResponse<T> | null = null;

  if (rawText && rawText.trim().length > 0) {
    try {
      json = JSON.parse(rawText);
    } catch {
      return {
        success: false,
        error: {
          code: `HTTP_${res.status}`,
          message:
            res.status >= 500
              ? `Backend service error (HTTP ${res.status}). Server returned non-JSON output.`
              : `Unexpected response format from server (HTTP ${res.status}).`,
        },
      };
    }
  }

  if (!res.ok) {
    // A 401 on an authenticated call means the session is no longer
    // valid. Drop it so the router sends the user back to login
    // instead of leaving them on views that can never load data.
    const isAuthCall = /\/auth\/(login|register|forgot-password|reset-password)/.test(endpoint);
    if (res.status === 401 && !isAuthCall) {
      try {
        localStorage.removeItem('bm_session');
        localStorage.removeItem('bm_token');
      } catch {
        /* storage unavailable */
      }
    }
    if (json && json.error) {
      return json;
    }
    const fallbackMessages: Record<number, string> = {
      400: 'Invalid request data. Please check your inputs.',
      401: 'Invalid email or password. Please check your credentials.',
      403: 'Access denied: you do not have permission for this resource.',
      404: 'The requested resource was not found.',
      409: 'Conflict: the requested resource already exists or state is conflicting.',
      422: 'Validation error: please check required parameters.',
      429: 'Too many requests. Please slow down and try again shortly.',
      500: 'Internal server error. Please try again.',
      502: 'API Gateway connection error (502 Bad Gateway).',
      503: 'Service temporarily unavailable.',
    };
    return {
      success: false,
      error: {
        code: `HTTP_${res.status}`,
        message: fallbackMessages[res.status] || `Request failed with status ${res.status}`,
      },
    };
  }

  if (!json) {
    return {
      success: true,
      data: undefined as unknown as T,
    };
  }

  return json;
}

// The CRM list endpoints wrap their payload in a named key
// ({ leads: [...] }) while the views are typed against a bare array.
// Normalise both shapes here so a wrapper change cannot silently turn
// every table into `undefined.filter(...)`.
async function listRequest<T>(
  endpoint: string,
  key: string,
  options: RequestInit = {},
): Promise<ApiResponse<T[]>> {
  const res = await request<unknown>(endpoint, options);
  if (!res.success) {
    return { success: false, error: res.error } as ApiResponse<T[]>;
  }
  const data = res.data;
  if (Array.isArray(data)) {
    return { success: true, data: data as T[] };
  }
  if (data && typeof data === 'object') {
    const wrapped = (data as Record<string, unknown>)[key];
    if (Array.isArray(wrapped)) {
      return { success: true, data: wrapped as T[] };
    }
  }
  // A 200 with an unrecognised payload: surface an empty list rather
  // than handing views something they will crash on.
  return { success: true, data: [] };
}

export const authApi = {
  getMe: () => request<AuthData>('/api/v1/auth/me'),

  login: (credentials: { email: string; password: string; organizationId?: string }) =>
    request<AuthData>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  logout: () =>
    request<void>('/api/v1/auth/logout', {
      method: 'POST',
    }),

  switchOrg: (organizationId: string) =>
    request<AuthData>('/api/v1/auth/switch-org', {
      method: 'POST',
      body: JSON.stringify({ organizationId }),
    }),

  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    request<{ message: string }>('/api/v1/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export const leadsApi = {
  list: (params?: { status?: string; search?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') searchParams.append('status', params.status);
    if (params?.search) searchParams.append('search', params.search);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return listRequest<Lead>(`/api/v1/leads${query ? `?${query}` : ''}`, 'leads');
  },

  get: (id: string) => request<Lead>(`/api/v1/leads/${id}`),

  create: (input: {
    firstName: string;
    lastName: string;
    email: string;
    companyName: string;
    phone?: string;
    source?: string;
    estimatedValue?: number;
  }) =>
    request<Lead>('/api/v1/leads', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  update: (id: string, input: Partial<Lead>) =>
    request<Lead>(`/api/v1/leads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  convert: (id: string, input: { createDeal?: boolean; dealAmount?: number; dealTitle?: string }) =>
    request<{
      lead: Lead;
      contact: Contact;
      company: Company;
      deal?: Deal;
    }>(`/api/v1/leads/${id}/convert`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export const companiesApi = {
  list: (params?: { tier?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.tier && params.tier !== 'ALL') searchParams.append('tier', params.tier);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return listRequest<Company>(`/api/v1/companies${query ? `?${query}` : ''}`, 'companies');
  },

  create: (input: {
    name: string;
    domain?: string;
    industry?: string;
    annualRevenue?: number;
    tier?: string;
  }) =>
    request<Company>('/api/v1/companies', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export const contactsApi = {
  list: (params?: { companyId?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.companyId) searchParams.append('companyId', params.companyId);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return listRequest<Contact>(`/api/v1/contacts${query ? `?${query}` : ''}`, 'contacts');
  },

  create: (input: {
    firstName: string;
    lastName: string;
    email: string;
    companyId?: string;
    phone?: string;
    jobTitle?: string;
  }) =>
    request<Contact>('/api/v1/contacts', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export const pipelinesApi = {
  list: () => listRequest<Pipeline>('/api/v1/pipelines', 'pipelines'),
  get: (id: string) => request<Pipeline>(`/api/v1/pipelines/${id}`),
  create: (input: { name: string; isDefault?: boolean; stages: PipelineStage[] }) =>
    request<Pipeline>('/api/v1/pipelines', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (id: string, input: { name?: string; isDefault?: boolean; stages?: PipelineStage[] }) =>
    request<Pipeline>(`/api/v1/pipelines/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
};

export const analyticsApi = {
  getPipelineMetrics: (params?: { startDate?: string; endDate?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.startDate) searchParams.append('startDate', params.startDate);
    if (params?.endDate) searchParams.append('endDate', params.endDate);
    const query = searchParams.toString();
    return request<PipelineMetrics>(`/api/v1/analytics/pipeline${query ? `?${query}` : ''}`);
  },

  getConversionMetrics: (params?: { startDate?: string; endDate?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.startDate) searchParams.append('startDate', params.startDate);
    if (params?.endDate) searchParams.append('endDate', params.endDate);
    const query = searchParams.toString();
    return request<ConversionMetrics>(`/api/v1/analytics/conversions${query ? `?${query}` : ''}`);
  },

  getSupportMetrics: (params?: { startDate?: string; endDate?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.startDate) searchParams.append('startDate', params.startDate);
    if (params?.endDate) searchParams.append('endDate', params.endDate);
    const query = searchParams.toString();
    return request<SupportMetrics>(`/api/v1/analytics/support${query ? `?${query}` : ''}`);
  },

  exportReport: (input: { type: string; format: string; startDate?: string; endDate?: string }) =>
    request<{ jobId: string; status: string }>('/api/v1/analytics/export', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export const dealsApi = {
  list: () => listRequest<Deal>('/api/v1/deals', 'deals'),

  create: (input: {
    title: string;
    amount: number;
    companyId?: string;
    pipelineId?: string;
    stageId?: string;
    approvalStatus?: string;
  }) =>
    request<Deal>('/api/v1/deals', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  update: (
    id: string,
    input: { title?: string; amount?: number; status?: string; stageId?: string },
  ) =>
    request<Deal>(`/api/v1/deals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  approve: (id: string, comment?: string) =>
    request<Deal>(`/api/v1/deals/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ comment }),
    }),
};

export const ticketsApi = {
  list: (params?: {
    priority?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.priority && params.priority !== 'ALL')
      searchParams.append('priority', params.priority);
    if (params?.status && params.status !== 'ALL') searchParams.append('status', params.status);
    if (params?.search) searchParams.append('search', params.search);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return listRequest<Ticket>(`/api/v1/tickets${query ? `?${query}` : ''}`, 'tickets');
  },

  get: (id: string) => request<Ticket>(`/api/v1/tickets/${id}`),

  create: (input: {
    title: string;
    description: string;
    priority?: string;
    category?: string;
    companyId?: string;
  }) =>
    request<Ticket>('/api/v1/tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  update: (id: string, input: { status?: string; priority?: string; assignedUserId?: string }) =>
    request<Ticket>(`/api/v1/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  addMessage: (ticketId: string, input: { body: string; isInternalNote?: boolean }) =>
    request<TicketMessage>(`/api/v1/tickets/${ticketId}/messages`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export const activitiesApi = {
  list: (params?: { targetResourceType?: string; targetResourceId?: string; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.targetResourceType)
      searchParams.append('targetResourceType', params.targetResourceType);
    if (params?.targetResourceId) searchParams.append('targetResourceId', params.targetResourceId);
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return listRequest<Activity>(`/api/v1/activities${query ? `?${query}` : ''}`, 'activities');
  },

  create: (input: {
    type: string;
    summary: string;
    targetResourceType: string;
    targetResourceId: string;
    details?: Record<string, unknown>;
  }) =>
    request<Activity>('/api/v1/activities', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export const documentsApi = {
  list: (params?: {
    resourceType?: string;
    isArchived?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.resourceType) searchParams.append('resourceType', params.resourceType);
    if (params?.isArchived !== undefined)
      searchParams.append('isArchived', String(params.isArchived));
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return listRequest<CRMDocument>(`/api/v1/documents${query ? `?${query}` : ''}`, 'documents');
  },

  get: (id: string) => request<CRMDocument>(`/api/v1/documents/${id}`),

  upload: (formData: FormData) =>
    request<CRMDocument>('/api/v1/documents/upload', {
      method: 'POST',
      body: formData,
    }),

  share: (
    id: string,
    input: { sharedWith: Array<{ userId?: string; roleId?: string; permissions?: string[] }> },
  ) =>
    request<CRMDocument>(`/api/v1/documents/${id}/share`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  archive: (id: string) =>
    request<CRMDocument>(`/api/v1/documents/${id}/archive`, {
      method: 'POST',
    }),

  delete: (id: string) =>
    request<{ message: string }>(`/api/v1/documents/${id}`, {
      method: 'DELETE',
    }),
};

export interface AiQueryResult {
  requiresConfirmation: boolean;
  tool: string | null;
  confirmationToken?: string;
  description?: string;
  payload?: Record<string, unknown>;
  data?: unknown;
  response: string;
}

export interface AiConfirmResult {
  success: boolean;
  message: string;
  result: unknown;
}

export const aiApi = {
  query: (input: { prompt: string; tool?: string; toolArguments?: Record<string, unknown> }) =>
    request<AiQueryResult>('/api/v1/ai/query', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  confirm: (input: { confirmationToken: string }) =>
    request<AiConfirmResult>('/api/v1/ai/confirm', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export const securityLabApi = {
  getScope: () => request<import('./types').ScopeResponse>('/api/v1/security-lab/scope'),

  getRoe: () => request<import('./types').RoeResponse>('/api/v1/security-lab/roe'),

  listFindings: () => request<import('./types').StudentFinding[]>('/api/v1/security-lab/findings'),

  getFinding: (id: string) =>
    request<import('./types').StudentFinding>(`/api/v1/security-lab/findings/${id}`),

  createFinding: (input: Partial<import('./types').StudentFinding> & { isDraft?: boolean }) =>
    request<import('./types').StudentFinding>('/api/v1/security-lab/findings', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updateFinding: (id: string, input: Partial<import('./types').StudentFinding>) =>
    request<import('./types').StudentFinding>(`/api/v1/security-lab/findings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  submitDraft: (id: string) =>
    request<import('./types').StudentFinding>(`/api/v1/security-lab/findings/${id}/submit`, {
      method: 'POST',
    }),

  reviseFinding: (
    id: string,
    input: {
      reproductionSteps?: string[];
      evidence?: import('./types').FindingEvidence[];
      impact?: string;
      remediation?: string;
      notes?: string;
    },
  ) =>
    request<import('./types').StudentFinding>(`/api/v1/security-lab/findings/${id}/revise`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export const tasksApi = {
  list: (params?: {
    status?: TaskStatus;
    priority?: TaskPriority;
    assignedTo?: string;
    targetResourceType?: string;
    targetResourceId?: string;
    page?: number;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.priority) searchParams.append('priority', params.priority);
    if (params?.assignedTo) searchParams.append('assignedTo', params.assignedTo);
    if (params?.targetResourceType)
      searchParams.append('targetResourceType', params.targetResourceType);
    if (params?.targetResourceId) searchParams.append('targetResourceId', params.targetResourceId);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return request<{ tasks: Task[]; meta: import('./types').PaginationMeta }>(
      `/api/v1/tasks${query ? `?${query}` : ''}`,
    );
  },

  getById: (id: string) => request<Task>(`/api/v1/tasks/${id}`),

  create: (input: CreateTaskInput) =>
    request<Task>('/api/v1/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  update: (id: string, input: UpdateTaskInput) =>
    request<Task>(`/api/v1/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  delete: (id: string) =>
    request<{ success: boolean }>(`/api/v1/tasks/${id}`, {
      method: 'DELETE',
    }),
};

export const notificationsApi = {
  list: (params?: { isRead?: boolean; type?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.isRead !== undefined) searchParams.append('isRead', String(params.isRead));
    if (params?.type) searchParams.append('type', params.type);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    const query = searchParams.toString();
    return listRequest<import('./types').AppNotification>(
      `/api/v1/notifications${query ? `?${query}` : ''}`,
      'notifications',
    );
  },

  markAsRead: (id: string) =>
    request<import('./types').AppNotification>(`/api/v1/notifications/${id}/read`, {
      method: 'PATCH',
    }),

  markAllAsRead: () =>
    request<{ success: boolean }>('/api/v1/notifications/mark-all-read', {
      method: 'POST',
    }),

  create: (input: {
    title: string;
    body: string;
    type?: string;
    userId?: string;
    metadata?: Record<string, unknown>;
  }) =>
    request<import('./types').AppNotification>('/api/v1/notifications', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};
