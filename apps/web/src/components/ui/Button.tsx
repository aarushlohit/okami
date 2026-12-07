import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  disabled,
  style,
  ...props
}) => {
  const getPadding = () => {
    switch (size) {
      case 'sm':
        return '0.375rem 0.75rem';
      case 'lg':
        return '0.75rem 1.5rem';
      case 'md':
      default:
        return '0.5rem 1rem';
    }
  };

  const getFontSize = () => {
    switch (size) {
      case 'sm':
        return '0.75rem';
      case 'lg':
        return '1rem';
      case 'md':
      default:
        return '0.875rem';
    }
  };

  const getVariantStyles = (): React.CSSProperties => {
    switch (variant) {
      case 'secondary':
        return {
          backgroundColor: '#f1f5f9',
          color: '#334155',
          border: '1px solid #cbd5e1',
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          color: '#2563eb',
          border: '1px solid #bfdbfe',
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          color: '#64748b',
          border: '1px solid transparent',
        };
      case 'danger':
        return {
          backgroundColor: '#ef4444',
          color: '#ffffff',
          border: '1px solid #dc2626',
        };
      case 'primary':
      default:
        return {
          backgroundColor: '#2563eb',
          color: '#ffffff',
          border: '1px solid #1d4ed8',
        };
    }
  };

  return (
    <button
      disabled={disabled || loading}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.5rem',
        padding: getPadding(),
        fontSize: getFontSize(),
        fontWeight: 600,
        borderRadius: '8px',
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled || loading ? 0.65 : 1,
        transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
        outline: 'none',
        ...getVariantStyles(),
        ...style,
      }}
      onMouseEnter={(e) => {
        if (!disabled && !loading) {
          if (variant === 'primary') e.currentTarget.style.backgroundColor = '#1d4ed8';
          if (variant === 'secondary') e.currentTarget.style.backgroundColor = '#e2e8f0';
          if (variant === 'outline') e.currentTarget.style.backgroundColor = '#eff6ff';
          if (variant === 'ghost') e.currentTarget.style.backgroundColor = '#f1f5f9';
          if (variant === 'danger') e.currentTarget.style.backgroundColor = '#dc2626';
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled && !loading) {
          const defaultStyles = getVariantStyles();
          e.currentTarget.style.backgroundColor = defaultStyles.backgroundColor as string;
        }
      }}
      {...props}
    >
      {loading ? (
        <span
          style={{
            width: '14px',
            height: '14px',
            border: '2px solid currentColor',
            borderTopColor: 'transparent',
            borderRadius: '50%',
            display: 'inline-block',
            animation: 'spin 0.6s linear infinite',
          }}
        />
      ) : (
        icon
      )}
      {children}
    </button>
  );
};
