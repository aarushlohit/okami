export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  isSuperAdmin: boolean;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
}

export interface Role {
  id: string;
  name: string;
  permissions: string[];
}

export interface MembershipSummary {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  roleId: string;
}

export interface AuthData {
  user: User;
  organization: Organization;
  role: Role;
  memberships: MembershipSummary[];
}

export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'CLOSED_UNQUALIFIED';

export interface Lead {
  id: string;
  organizationId: string;
  ownerId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  companyName: string;
  source?: string;
  status: LeadStatus;
  estimatedValue?: number;
  convertedContactId?: string;
  convertedCompanyId?: string;
  convertedDealId?: string;
  convertedAt?: string;
  convertedById?: string;
  createdAt: string;
  updatedAt: string;
}

export type CompanyTier = 'TIER_1' | 'TIER_2' | 'TIER_3';

export interface Company {
  id: string;
  organizationId: string;
  name: string;
  domain?: string;
  industry?: string;
  annualRevenue?: number;
  tier: CompanyTier;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  organizationId: string;
  companyId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  jobTitle?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PipelineStage {
  id: string;
  name: string;
  order: number;
  probability: number;
  slaDays?: number;
}

export interface Pipeline {
  id: string;
  organizationId: string;
  name: string;
  isDefault: boolean;
  stages: PipelineStage[];
  createdAt: string;
  updatedAt: string;
}

export type DealStatus = 'OPEN' | 'WON' | 'LOST';
export type DealApprovalStatus = 'NOT_REQUIRED' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Deal {
  id: string;
  organizationId?: string;
  ownerId?: string;
  title: string;
  amount: number;
  status: DealStatus;
  approvalStatus: DealApprovalStatus;
  approvedById?: string;
  companyId?: string;
  pipelineId?: string;
  stageId?: string;
}

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketStatus =
  'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'PENDING' | 'RESOLVED' | 'CLOSED' | 'ESCALATED';

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderType: 'USER' | 'CUSTOMER' | 'SYSTEM';
  body: string;
  isInternalNote: boolean;
  createdAt: string;
}

export interface Ticket {
  id: string;
  organizationId: string;
  ticketNumber: number;
  title: string;
  description: string;
  requesterContactId: string;
  companyId?: string;
  assignedUserId?: string;
  teamId?: string;
  priority: TicketPriority;
  status: TicketStatus;
  category: string;
  slaDeadline: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
  messages?: TicketMessage[];
}

export type ActivityType = 'CALL' | 'MEETING' | 'NOTE' | 'TASK' | 'STATUS_CHANGE';

export interface Activity {
  id: string;
  organizationId: string;
  userId: string;
  type: ActivityType;
  summary: string;
  targetResourceType: 'Lead' | 'Contact' | 'Company' | 'Deal' | 'Ticket';
  targetResourceId: string;
  details?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface Task {
  id: string;
  organizationId: string;
  creatorId: string;
  assignedTo?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  targetResourceType?: string;
  targetResourceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  assignedTo?: string;
  targetResourceType?: string;
  targetResourceId?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  assignedTo?: string;
  targetResourceType?: string;
  targetResourceId?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export type ApiResponse<T = unknown> =
  | {
      success: true;
      data: T;
      meta?: PaginationMeta;
      error?: never;
    }
  | {
      success: false;
      data?: never;
      meta?: PaginationMeta;
      error: {
        code: string;
        message: string;
        details?: unknown;
      };
    };

export interface CRMDocument {
  id: string;
  organizationId: string;
  ownerId: string;
  uploadedBy: string;
  originalFilename: string;
  storageKey: string;
  mimeType: string;
  size: number;
  checksum: string;
  status: 'PENDING_UPLOAD' | 'AVAILABLE' | 'QUARANTINED' | 'ARCHIVED' | 'DELETED';
  resourceType: 'LEAD' | 'CONTACT' | 'COMPANY' | 'DEAL' | 'TICKET' | 'GENERAL';
  resourceId?: string;
  visibility: 'PRIVATE' | 'SHARED' | 'TENANT';
  sharedWith: Array<{
    userId?: string;
    roleId?: string;
    permissions?: string[];
    expiresAt?: string;
  }>;
  expiresAt?: string;
  archivedAt?: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type FindingSeverity = 'INFORMATIONAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type StudentFindingStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ACCEPTED'
  | 'INFORMATIVE'
  | 'NOT_ACCEPTED'
  | 'CLARIFICATION_REQUESTED'
  | 'REJECTED'
  | 'DUPLICATE';

export interface FindingEvidence {
  type: 'REQUEST' | 'RESPONSE' | 'SCREENSHOT' | 'LOG_ENTRY' | 'OTHER';
  description: string;
  content: string;
}

export interface FindingRevision {
  revisionNumber: number;
  revisedAt: string;
  reproductionSteps?: string[];
  evidence?: FindingEvidence[];
  impact?: string;
  remediation?: string;
  notes?: string;
}

export interface StudentFinding {
  id?: string;
  _id?: string;
  organizationId: string;
  scenarioId?: string;
  submittedBy: string;
  findingTitle: string;
  severity: FindingSeverity;
  affectedAsset: string;
  endpoint?: string;
  category: string;
  cwe?: string;
  owaspMapping?: string;
  description: string;
  prerequisites: string[];
  reproductionSteps: string[];
  evidence: FindingEvidence[];
  impact: string;
  remediation?: string;
  status: StudentFindingStatus;
  facultyNotes?: string;
  facultyFeedback?: string;
  clarificationRequest?: string;
  revisions?: FindingRevision[];
  score?: number;
  reviewedBy?: string;
  reviewedAt?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LabTarget {
  host: string;
  ports?: number[];
  protocols?: string[];
  paths?: string[];
  notes?: string;
}

export interface LabEnvironmentInfo {
  id?: string;
  _id?: string;
  name: string;
  type: 'LAB' | 'STAGING' | 'PRODUCTION';
  baseUrl: string;
  apiBaseUrl?: string;
  scopeStatus: 'IN_SCOPE' | 'OUT_OF_SCOPE' | 'LIMITED';
  scopeRationale?: string;
  allowedTargets: LabTarget[];
  explicitlyOutOfScope: string[];
}

export interface ScopeResponse {
  rulesOfEngagement: {
    authorizedTestingOnly: boolean;
    prohibitedActions: string[];
  };
  environments: LabEnvironmentInfo[];
}

export interface RoeResponse {
  version: string;
  labName: string;
  lastUpdated: string;
  contract: {
    effectiveDate: string;
    status: string;
    scopeRules: string[];
  };
  authorizedTesting: string[];
  prohibitedActions: string[];
  evidenceRules: string[];
  reportingRules: string[];
  facultyAuthority: string;
}

export interface FacultyScenario {
  id?: string;
  _id?: string;
  scenarioId: string;
  title: string;
  category: string;
  severity: FindingSeverity;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  state: 'DRAFT' | 'ENGINEERED' | 'VALIDATING' | 'VALIDATED' | 'ENABLED' | 'RETIRED';
  affectedFeature: string;
  targetEndpoints: string[];
  cwe: string;
  owaspCategory: string;
  description: string;
  prerequisites: string[];
  impactStatement: string;
  remediationGuidance?: string;
  tags: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface FacultyCoverage {
  summary: {
    totalScenarios: number;
    enabledScenarios: number;
    validatedScenarios: number;
    draftScenarios: number;
    totalSubmitted: number;
    acceptedCount: number;
    informativeCount: number;
    rejectedCount: number;
    acceptanceRate: number;
  };
  byCategory: Record<string, number>;
  bySeverity: Record<string, number>;
  byOwasp: Record<string, number>;
  owaspCoverageList: Array<{
    code: string;
    name: string;
    covered: boolean;
    scenarioCount: number;
  }>;
  frameworks: Record<string, string>;
}

export interface FacultyLabStatus {
  environmentStatus: string;
  activeStudents: number;
  totalFindings: number;
  enabledScenarios: number;
  activeEnvironmentsCount: number;
  environments: Array<{
    id: string;
    name: string;
    type: string;
    baseUrl: string;
    scopeStatus: string;
  }>;
  lastResetAt: string;
  facultyDbProtected: boolean;
}

export interface PipelineMetrics {
  overview: {
    totalDeals: number;
    totalValue: number;
    wonCount: number;
    wonValue: number;
    lostCount: number;
    lostValue: number;
    openCount: number;
    openValue: number;
  };
  stageBreakdown: Array<{ _id: string; count: number; value: number }>;
  ownerPerformance: Array<{
    ownerId: string;
    ownerName: string;
    totalDeals: number;
    wonDeals: number;
    totalWonValue: number;
  }>;
}

export interface ConversionMetrics {
  overview: {
    totalLeads: number;
    convertedLeads: number;
    conversionRate: number;
    statusCounts: Record<string, number>;
  };
  sourceBreakdown: Array<{ _id: string; total: number; converted: number }>;
  velocity: {
    avgDurationHours: number | null;
    minDurationHours: number | null;
    maxDurationHours: number | null;
  };
}

export interface SupportMetrics {
  overview: {
    totalTickets: number;
    statusCounts: Record<string, number>;
    priorityCounts: Record<string, number>;
    categoryCounts: Record<string, number>;
    breachedActiveCount: number;
  };
  slaCompliance: {
    resolvedTickets: number;
    slaMetCount: number;
    slaMetRate: number;
    avgResolutionHours: number | null;
  };
}

export interface AppNotification {
  id: string;
  organizationId: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface LabAssignment {
  _id?: string;
  id?: string;
  title: string;
  cohortName: string;
  description?: string;
  assignedScenarios: string[];
  studentEmails: string[];
  startDate: string;
  dueDate: string;
  timeLimitMinutes?: number;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  allowLateSubmissions: boolean;
  settings?: {
    maxAttempts?: number;
    randomizedScenarios?: boolean;
    requireProofOfExploit?: boolean;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface LabAssignmentStats {
  assignmentId: string;
  cohortName: string;
  totalStudents: number;
  totalScenarios: number;
  expectedSubmissions: number;
  actualSubmissions: number;
  acceptedCount: number;
  pendingCount: number;
  completionRate: number;
}
