// Types for the standalone Blue Moon Crowd Triage site.
export type ApiResponse<T = unknown> =
  | { success: true; data: T; meta?: unknown; error?: never }
  | { success: false; data?: never; meta?: unknown; error: { code: string; message: string; details?: unknown } };

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export type TriageStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'NEEDS_MORE_INFO'
  | 'TRIAGE_IN_PROGRESS'
  | 'TRIAGED'
  | 'RESOLVED'
  | 'CLOSED'
  | 'INFORMATIVE'
  | 'DUPLICATE'
  | 'NOT_APPLICABLE';

export type TriageScope = 'in_scope' | 'out_of_scope' | 'unassigned';

export interface TriageAutoFix {
  status: 'applied' | 'already' | 'failed' | 'unmapped';
  fixes: string[];
  at: string;
  message: string;
}

export type TriageSeverity = 'critical' | 'high' | 'medium' | 'low' | 'informative';

export interface TriageCheck {
  key: string;
  label: string;
  pass: boolean;
}

export interface TriageQuality {
  score: number;
  passed: number;
  total: number;
  checks: TriageCheck[];
}

export interface TriageTimelineEntry {
  at: string;
  by: string;
  action: string;
  note: string;
}

export interface TriageReport {
  id: string;
  title: string;
  vrtId: string;
  vrtName: string;
  claimedSeverity: TriageSeverity;
  ratedSeverity: TriageSeverity | null;
  points: number;
  status: TriageStatus;
  assetUrl: string;
  assetType: 'web' | 'api' | 'mobile' | 'network' | 'other';
  description: string;
  steps: string;
  impact: string;
  remediation: string;
  reporterId: string;
  reporterEmail: string;
  reporterUsername: string;
  reporterName: string;
  program: string;
  programName: string;
  pocUrl: string;
  scope: TriageScope;
  published: boolean;
  publishedAt: string | null;
  autoFix: TriageAutoFix | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  timeline: TriageTimelineEntry[];
  qualityScore: number;
  quality?: TriageQuality;
}

export interface TriageComment {
  id: string;
  reportId: string;
  authorId: string;
  authorRole: string;
  body: string;
  internal: boolean;
  createdAt: string;
}

export interface TriageMe {
  id: string;
  email: string;
  role: string;
  isAnalyst: boolean;
  strikes: number;
  strikeLimit: number;
  permissions: string[];
}

export interface AdminUserRow {
  id: string;
  role: 'student' | 'analyst';
  username: string;
  name: string;
  banned: boolean;
  bannedAt: string | null;
  banReason: string | null;
  strikes: number;
  outOfScope: number;
  reports: number;
  points: number;
}

export interface TriageDecisionResult {
  report: TriageReport;
  reporterBanned: boolean;
  reporterStrikes: number;
  strikeLimit: number;
}

export interface TriageStats {
  myReports: number;
  myPoints: number;
  strikes: number;
  strikeLimit: number;
  byStatus: Record<string, number>;
  queueDepth: number;
  totalReports: number;
}

export interface TriageGuideSection {
  name: string;
  hint: string;
}

export interface TriageGuideExample {
  title: string;
  body: string | string[];
  why: string[];
}

export interface TriageSeverityGuide {
  severity: TriageSeverity;
  points: number;
  definition: string;
}

export interface TriageGuide {
  template: { title: string; sections: TriageGuideSection[] };
  examples: { weak: TriageGuideExample; strong: TriageGuideExample };
  checklist: string[];
  severityGuide: TriageSeverityGuide[];
}

export interface TriageControl {
  id: string;
  name: string;
  detail: string;
}

export interface TriageLeaderboardRow {
  rank: number;
  reporterId: string;
  username: string;
  name: string;
  points: number;
  accepted: number;
}

export interface TriageReportEnvelope {
  report: TriageReport;
  comments?: TriageComment[];
  quality?: TriageQuality | null;
}

export interface TriageListResponse {
  reports: TriageReport[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface TriageDecisionInput {
  action: string;
  ratedSeverity?: TriageSeverity;
  scope?: TriageScope;
  autoFix?: boolean;
  note?: string;
  internalNote?: string;
}

export interface TriageCreateInput {
  programId: string;
  pocUrl: string;
  title: string;
  vrtId?: string;
  vrtName?: string;
  claimedSeverity: TriageSeverity;
  assetType: 'web' | 'api' | 'mobile' | 'network' | 'other';
  assetUrl: string;
  description: string;
  steps: string;
  impact: string;
  remediation?: string;
  status?: 'DRAFT' | 'SUBMITTED';
}

export interface PublicOverview {
  totalReports: number;
  acceptedReports: number;
  pointsAwarded: number;
  researchers: number;
  bySeverity: Record<string, number>;
  top: { rank: number; handle: string; points: number; accepted: number }[];
}

export interface ScopeItem {
  asset: string;
  note: string;
}

export interface ProgramSummary {
  id: string;
  name: string;
  tagline: string;
  reports: number;
  accepted: number;
  researchers: number;
  pointsAwarded: number;
}

export interface HallOfFameFinding {
  vrtName: string;
  severity: TriageSeverity | null;
  at: string;
  title: string | null;
  hacktivityId: string | null;
}

export interface HallOfFameEntry {
  rank: number;
  username: string;
  name: string;
  points: number;
  accepted: number;
  topSeverity: TriageSeverity | null;
  findings: HallOfFameFinding[];
}

export interface ProgramDetail {
  program: ProgramSummary & { description: string; inScope: ScopeItem[]; outOfScope: ScopeItem[] };
  rewards: { severity: TriageSeverity; points: number }[];
  hallOfFame: HallOfFameEntry[];
  settings: { autoFix: boolean } | null;
}

export interface PublicReport {
  id: string;
  title: string;
  program: string;
  programName: string;
  pocUrl: string;
  vrtName: string;
  ratedSeverity: TriageSeverity | null;
  claimedSeverity: TriageSeverity;
  points: number;
  status: TriageStatus;
  scope: TriageScope;
  assetUrl: string;
  assetType: string;
  description: string;
  steps: string;
  impact: string;
  remediation: string;
  reporterUsername: string;
  reporterName: string;
  publishedAt: string;
  submittedAt: string;
  fixed: boolean;
}

export interface UserProfile {
  username: string;
  name: string;
  role: 'analyst' | 'reporter';
  joinedAt: string | null;
  points: number;
  rank: number | null;
  totalResearchers: number;
  reportsFiled: number;
  reportsAccepted: number;
  bySeverity: Record<string, number>;
  hallOfFame: boolean;
  findings: { program: string; vrtName: string; severity: TriageSeverity | null; points: number; at: string; title: string | null; hacktivityId: string | null }[];
  published: { id: string; title: string; severity: TriageSeverity | null; points: number; publishedAt: string }[];
}
