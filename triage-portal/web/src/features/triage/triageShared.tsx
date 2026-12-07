import React from 'react';
import { Badge } from '../../components/common/Badge';
import { TriageSeverity, TriageStatus, TriageQuality, TriageScope } from '../../types';

export const C = {
  bg: '#ffffff',
  card: '#ffffff',
  border: '#f1cfd3',
  text: '#7d0a1a',
  muted: '#a8404f',
  faint: '#b0626d',
  brand: '#c8102e',
  brandDark: '#a30d25',
  brandSoft: '#fdeef0',
  blue: '#c8102e',
  amber: '#8e0b1c',
};

export const statusLabel: Record<TriageStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  NEEDS_MORE_INFO: 'Needs More Info',
  TRIAGE_IN_PROGRESS: 'In Triage',
  TRIAGED: 'Triaged',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  INFORMATIVE: 'Informative',
  DUPLICATE: 'Duplicate',
  NOT_APPLICABLE: 'Not Applicable',
};

export function statusBadge(status: TriageStatus | string): React.ReactNode {
  switch (status) {
    case 'DRAFT':
      return <Badge variant="default">Draft</Badge>;
    case 'SUBMITTED':
      return <Badge variant="primary">Submitted</Badge>;
    case 'NEEDS_MORE_INFO':
      return <Badge variant="warning">Needs Info</Badge>;
    case 'TRIAGE_IN_PROGRESS':
      return <Badge variant="purple">In Triage</Badge>;
    case 'TRIAGED':
      return <Badge variant="warning">Triaged</Badge>;
    case 'RESOLVED':
      return <Badge variant="success">Resolved</Badge>;
    case 'CLOSED':
      return <Badge variant="danger">Closed</Badge>;
    case 'INFORMATIVE':
      return <Badge variant="info">Informative</Badge>;
    case 'DUPLICATE':
      return <Badge variant="default">Duplicate</Badge>;
    case 'NOT_APPLICABLE':
      return <Badge variant="danger">N/A</Badge>;
    default:
      return <Badge variant="default">{String(status)}</Badge>;
  }
}

export function severityBadge(severity: TriageSeverity | null | undefined): React.ReactNode {
  switch (severity) {
    case 'critical':
      return <Badge variant="danger">Critical</Badge>;
    case 'high':
      return <Badge variant="warning">High</Badge>;
    case 'medium':
      return <Badge variant="yellow">Medium</Badge>;
    case 'low':
      return <Badge variant="success">Low</Badge>;
    case 'informative':
      return <Badge variant="info">Info</Badge>;
    default:
      return <Badge variant="default">—</Badge>;
  }
}

export const SEVERITY_POINTS: Record<TriageSeverity, number> = {
  critical: 100,
  high: 50,
  medium: 25,
  low: 10,
  informative: 5,
};

export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Client-side mirror of the server quality scoring, so the student
// gets live feedback while typing instead of after submission.
export function scoreLocally(input: {
  title?: string;
  description?: string;
  steps?: string;
  impact?: string;
  remediation?: string;
  assetUrl?: string;
}): TriageQuality {
  const checks = [
    { key: 'title', label: 'Specific, descriptive title', pass: (input.title || '').length >= 20 },
    {
      key: 'description',
      label: 'Clear description of the issue',
      pass: (input.description || '').length >= 80,
    },
    {
      key: 'steps',
      label: 'Step-by-step reproduction steps',
      pass: (input.steps || '').length >= 80,
    },
    {
      key: 'impact',
      label: 'Explained business/security impact',
      pass: (input.impact || '').length >= 50,
    },
    {
      key: 'remediation',
      label: 'Suggested fix or remediation',
      pass: (input.remediation || '').length >= 30,
    },
    { key: 'assetUrl', label: 'Affected asset URL provided', pass: !!input.assetUrl },
  ];
  const passed = checks.filter((c) => c.pass).length;
  return { score: Math.round((passed / checks.length) * 100), passed, total: checks.length, checks };
}

export const cardStyle: React.CSSProperties = {
  backgroundColor: C.card,
  border: `1px solid ${C.border}`,
  borderRadius: '3px',
  padding: '1.25rem',
};

export const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  border: `1px solid ${C.border}`,
  borderRadius: '3px',
  padding: '0.55rem 0.7rem',
  fontSize: '0.875rem',
  color: C.text,
  backgroundColor: '#ffffff',
  outline: 'none',
  fontFamily: 'inherit',
};

export const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 600,
  color: C.text,
  marginBottom: '0.35rem',
};

export const hintStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: C.muted,
  marginTop: '0.3rem',
  lineHeight: 1.5,
};

export const btnPrimary: React.CSSProperties = {
  backgroundColor: '#c8102e',
  color: '#ffffff',
  border: '2px solid #7d0a1a',
  borderRadius: '3px',
  padding: '0.5rem 1rem',
  fontSize: '0.875rem',
  fontWeight: 600,
  cursor: 'pointer',
};

export const btnGhost: React.CSSProperties = {
  backgroundColor: 'transparent',
  color: '#7d0a1a',
  border: '2px solid #7d0a1a',
  borderRadius: '3px',
  padding: '0.5rem 1rem',
  fontSize: '0.875rem',
  fontWeight: 600,
  cursor: 'pointer',
};

export const SEVERITY_OPTIONS: TriageSeverity[] = ['critical', 'high', 'medium', 'low', 'informative'];
export const ASSET_OPTIONS = ['web', 'api', 'mobile', 'network', 'other'] as const;
export const STATUS_OPTIONS: TriageStatus[] = [
  'SUBMITTED',
  'NEEDS_MORE_INFO',
  'TRIAGE_IN_PROGRESS',
  'TRIAGED',
  'RESOLVED',
  'CLOSED',
  'INFORMATIVE',
  'DUPLICATE',
  'NOT_APPLICABLE',
];

export const SCOPE_LABEL: Record<TriageScope, string> = {
  in_scope: 'In scope',
  out_of_scope: 'Out of scope',
  unassigned: 'Scope not set',
};

export function scopeBadge(scope: TriageScope | undefined): React.ReactNode {
  if (scope === 'in_scope') return <Badge variant="primary">In scope</Badge>;
  if (scope === 'out_of_scope') return <Badge variant="danger">Out of scope</Badge>;
  return <Badge variant="default">Scope not set</Badge>;
}

export const SCOPE_OPTIONS: TriageScope[] = ['unassigned', 'in_scope', 'out_of_scope'];
export const DECISION_ACTIONS: TriageStatus[] = [
  'TRIAGE_IN_PROGRESS',
  'NEEDS_MORE_INFO',
  'TRIAGED',
  'RESOLVED',
  'CLOSED',
  'INFORMATIVE',
  'DUPLICATE',
  'NOT_APPLICABLE',
];
