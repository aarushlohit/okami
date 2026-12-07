export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: ApiErrorPayload;
    meta?: PaginationMeta;
}
export interface ApiErrorPayload {
    code: string;
    message: string;
    requestId?: string;
    details?: unknown[];
}
export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}
export interface TenantContext {
    readonly organizationId: string;
    readonly userId: string;
    readonly roleId: string;
    readonly role?: string;
    readonly teamIds: readonly string[];
    readonly permissions: ReadonlySet<string>;
}
export declare enum UserRole {
    PLATFORM_ADMIN = "PLATFORM_ADMIN",
    ORG_ADMIN = "ORG_ADMIN",
    SALES_MANAGER = "SALES_MANAGER",
    SALES_REP = "SALES_REP",
    SUPPORT_MANAGER = "SUPPORT_MANAGER",
    SUPPORT_AGENT = "SUPPORT_AGENT",
    ANALYST = "ANALYST",
    CUSTOMER = "CUSTOMER",
    AUDITOR = "AUDITOR"
}
export declare class AppError extends Error {
    readonly statusCode: number;
    readonly code: string;
    readonly details?: unknown[];
    constructor(message: string, statusCode?: number, code?: string, details?: unknown[]);
}
export declare class TenantIsolationError extends AppError {
    constructor(message?: string);
}
export declare class PolicyForbiddenError extends AppError {
    constructor(message?: string);
}
export declare class ResourceNotFoundError extends AppError {
    constructor(resource?: string);
}
//# sourceMappingURL=index.d.ts.map