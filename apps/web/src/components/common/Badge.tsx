import React from 'react';

type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'purple';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

const VARIANT_STYLES: Record<BadgeVariant, { bg: string; text: string; border: string }> = {
  default: { bg: '#f1f5f9', text: '#475569', border: '#e2e8f0' },
  primary: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  success: { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' },
  warning: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  danger: { bg: '#fef2f2', text: '#b91c1c', border: '#fecaca' },
  info: { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
  purple: { bg: '#f5f3ff', text: '#6d28d9', border: '#ddd6fe' },
};

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'default', size = 'sm' }) => {
  const styles = VARIANT_STYLES[variant];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        backgroundColor: styles.bg,
        color: styles.text,
        border: `1px solid ${styles.border}`,
        borderRadius: '9999px',
        padding: size === 'sm' ? '0.125rem 0.5rem' : '0.25rem 0.75rem',
        fontSize: size === 'sm' ? '0.75rem' : '0.8125rem',
        fontWeight: 600,
        lineHeight: 1.25,
        textTransform: 'uppercase',
        letterSpacing: '0.025em',
      }}
    >
      {children}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  switch (status) {
    case 'NEW':
      return <Badge variant="primary">New</Badge>;
    case 'CONTACTED':
      return <Badge variant="purple">Contacted</Badge>;
    case 'QUALIFIED':
      return <Badge variant="success">Qualified</Badge>;
    case 'CONVERTED':
      return <Badge variant="info">Converted</Badge>;
    case 'CLOSED_UNQUALIFIED':
      return <Badge variant="default">Disqualified</Badge>;
    case 'OPEN':
      return <Badge variant="primary">Open</Badge>;
    case 'WON':
      return <Badge variant="success">Won</Badge>;
    case 'LOST':
      return <Badge variant="danger">Lost</Badge>;
    case 'PENDING':
      return <Badge variant="warning">Pending Approval</Badge>;
    case 'APPROVED':
      return <Badge variant="success">Approved</Badge>;
    case 'REJECTED':
      return <Badge variant="danger">Rejected</Badge>;
    case 'LOW':
      return <Badge variant="default">Low</Badge>;
    case 'MEDIUM':
      return <Badge variant="primary">Medium</Badge>;
    case 'HIGH':
      return <Badge variant="warning">High</Badge>;
    case 'URGENT':
      return <Badge variant="danger">Urgent</Badge>;
    case 'TIER_1':
      return <Badge variant="purple">Tier 1 (Enterprise)</Badge>;
    case 'TIER_2':
      return <Badge variant="primary">Tier 2 (Mid-Market)</Badge>;
    case 'TIER_3':
      return <Badge variant="default">Tier 3 (SMB)</Badge>;
    default:
      return <Badge variant="default">{status}</Badge>;
  }
};
