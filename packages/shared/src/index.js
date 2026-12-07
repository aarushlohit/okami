export var UserRole;
(function (UserRole) {
  UserRole['PLATFORM_ADMIN'] = 'PLATFORM_ADMIN';
  UserRole['ORG_ADMIN'] = 'ORG_ADMIN';
  UserRole['SALES_MANAGER'] = 'SALES_MANAGER';
  UserRole['SALES_REP'] = 'SALES_REP';
  UserRole['SUPPORT_MANAGER'] = 'SUPPORT_MANAGER';
  UserRole['SUPPORT_AGENT'] = 'SUPPORT_AGENT';
  UserRole['ANALYST'] = 'ANALYST';
  UserRole['CUSTOMER'] = 'CUSTOMER';
  UserRole['AUDITOR'] = 'AUDITOR';
})(UserRole || (UserRole = {}));
export class AppError extends Error {
  statusCode;
  code;
  details;
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details) {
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
//# sourceMappingURL=index.js.map
