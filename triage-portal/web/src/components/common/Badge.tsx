import React from 'react';

type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'yellow';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

// Red and white only. The deeper the red, the more serious or final the state.
const VARIANT_STYLES: Record<BadgeVariant, { bg: string; text: string; border: string; mark: string }> = {
  default: { bg: '#ffffff', text: '#8e0b1c', border: '#f0b8be', mark: '#f08a93' },
  primary: { bg: '#fdeef0', text: '#8e0b1c', border: '#f0b8be', mark: '#c8102e' },
  success: { bg: '#c8102e', text: '#ffffff', border: '#c8102e', mark: '#ffffff' },
  warning: { bg: '#fdeef0', text: '#7d0a1a', border: '#e0525f', mark: '#c8102e' },
  yellow: { bg: '#fdeef0', text: '#8e0b1c', border: '#f0a8b0', mark: '#e0525f' },
  danger: { bg: '#7d0a1a', text: '#ffffff', border: '#7d0a1a', mark: '#ffffff' },
  info: { bg: '#ffffff', text: '#a8404f', border: '#f1cfd3', mark: '#f8c6cb' },
  purple: { bg: '#fadadd', text: '#7d0a1a', border: '#f0a8b0', mark: '#7d0a1a' },
};

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'default', size = 'sm' }) => {
  const s = VARIANT_STYLES[variant];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem',
        backgroundColor: s.bg,
        color: s.text,
        border: `1px solid ${s.border}`,
        borderRadius: '2px',
        padding: size === 'sm' ? '0.1rem 0.5rem 0.1rem 0.4rem' : '0.22rem 0.7rem 0.22rem 0.55rem',
        fontSize: size === 'sm' ? '0.78rem' : '0.84rem',
        fontWeight: 600,
        lineHeight: 1.3,
      }}
    >
      <i style={{ width: 8, height: 8, background: s.mark, display: 'inline-block', flex: 'none' }} />
      {children}
    </span>
  );
};
