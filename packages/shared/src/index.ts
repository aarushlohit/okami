export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponseMeta {
  requestId?: string;
  timestamp?: string;
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNext?: boolean;
  hasPrev?: boolean;
  [key: string]: unknown;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  requestId?: string;
  details?: unknown[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiErrorPayload;
  meta?: ApiResponseMeta;
}

export interface TenantContext {
  readonly organizationId: string;
  readonly userId: string;
  readonly roleId: string;
  readonly role?: string;
  readonly teamIds: readonly string[];
  readonly permissions: ReadonlySet<string>;
  readonly jwtToken?: string;
  readonly labEnvironmentId?: string;
}

export interface FacultyContext {
  readonly facultyUserId: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly role: 'INSTRUCTOR' | 'ADMIN';
}

export enum UserRole {
  PLATFORM_ADMIN = 'PLATFORM_ADMIN',
  ORG_ADMIN = 'ORG_ADMIN',
  SALES_MANAGER = 'SALES_MANAGER',
  SALES_REP = 'SALES_REP',
  SUPPORT_MANAGER = 'SUPPORT_MANAGER',
  SUPPORT_AGENT = 'SUPPORT_AGENT',
  ANALYST = 'ANALYST',
  CUSTOMER = 'CUSTOMER',
  AUDITOR = 'AUDITOR',
}

export enum DataScope {
  GLOBAL = 'GLOBAL',
  TENANT_SCOPED = 'TENANT_SCOPED',
  USER_SCOPED = 'USER_SCOPED',
  FACULTY_SCOPED = 'FACULTY_SCOPED',
}

export function getTenantCacheKey(
  organizationId: string,
  resourceType: string,
  id: string,
): string {
  return `tenant:${organizationId}:${resourceType}:${id}`;
}

export function getTenantStorageKey(
  organizationId: string,
  resourceType: string,
  fileId: string,
): string {
  return `tenants/${organizationId}/${resourceType}/${fileId}`;
}

export function getTenantRoom(organizationId: string, channel?: string): string {
  return `tenant:${organizationId}${channel ? `:${channel}` : ''}`;
}

export interface TenantJobPayload<T = unknown> {
  readonly jobId: string;
  readonly organizationId: string;
  readonly actorId: string;
  readonly resourceId?: string;
  readonly action: string;
  readonly payload: T;
  readonly queuedAt: string;
}

export interface AITenantExecutionContext {
  readonly organizationId: string;
  readonly actorId: string;
  readonly allowedResourceTypes: readonly string[];
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown[];

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown[]) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class TenantIsolationError extends AppError {
  constructor(message = 'Tenant isolation boundary violation') {
    super(message, 403, 'TENANT_ISOLATION_ERROR');
  }
}

export class PolicyForbiddenError extends AppError {
  constructor(message = 'Access denied by security policy') {
    super(message, 403, 'POLICY_FORBIDDEN');
  }
}

export class ResourceNotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404, 'RESOURCE_NOT_FOUND');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required', code = 'UNAUTHORIZED') {
    super(message, 401, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Access forbidden', code = 'FORBIDDEN') {
    super(message, 403, code);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details?: unknown[]) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export type { Database } from './supabase.types.js';
