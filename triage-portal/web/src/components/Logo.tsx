import React from 'react';

export const LogoMark: React.FC<{ size?: number; ink?: string; paper?: string }> = ({
  size = 30,
  ink = 'var(--red)',
  paper = '#ffffff',
}) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" fill={ink} />
    <path d="M21 6.5a10 10 0 1 0 0 19 8 8 0 0 1 0-19z" fill={paper} />
  </svg>
);

export const Brand: React.FC<{ onClick?: () => void; inverted?: boolean }> = ({ onClick, inverted }) => (
  <a
    className={`brand ${inverted ? 'inv' : ''}`}
    href="/"
    onClick={(e) => {
      if (onClick) {
        e.preventDefault();
        onClick();
      }
    }}
  >
    <LogoMark ink={inverted ? '#ffffff' : 'var(--red)'} paper={inverted ? 'var(--red)' : '#ffffff'} />
    <span>Blue Moon</span>
    <em>crowd triage</em>
  </a>
);
