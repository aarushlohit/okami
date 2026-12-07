import React from 'react';

// SVG filters that make lines wobble like a pen and give stamps a worn-ink edge.
export const HandDefs: React.FC = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
    <defs>
      <filter id="wob" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="t" />
        <feDisplacementMap in="SourceGraphic" in2="t" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9" result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.2 0 0 0 2.35" result="m" />
        <feComposite in="SourceGraphic" in2="m" operator="in" />
      </filter>
    </defs>
  </svg>
);

export const Check: React.FC<{ size?: number; color?: string }> = ({ size = 22, color = 'var(--ink)' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
    <path d="M3 12.5 L9 18.5 L21.5 4" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" filter="url(#wob)" />
  </svg>
);

// A hand-drawn loop to circle a number.
export const Loop: React.FC<{ on?: boolean; color?: string }> = ({ on = true, color = 'var(--red)' }) => (
  <svg viewBox="0 0 150 80" className="loop" aria-hidden="true" preserveAspectRatio="none">
    <path
      className={`draw ${on ? 'on' : ''}`}
      pathLength={1}
      d="M20 46 C 8 24, 52 6, 98 10 C 138 14, 150 44, 112 62 C 78 77, 22 72, 14 44 C 11 30, 30 20, 58 16"
      fill="none"
      stroke={color}
      strokeWidth="2.6"
      strokeLinecap="round"
      filter="url(#wob)"
    />
  </svg>
);

export const Arrow: React.FC<{ color?: string }> = ({ color = 'var(--ink2)' }) => (
  <svg viewBox="0 0 80 60" width="80" height="60" aria-hidden="true">
    <path d="M6 8 C 30 4, 58 20, 60 46" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" filter="url(#wob)" />
    <path d="M49 38 L60 48 L68 34" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" filter="url(#wob)" />
  </svg>
);

// Cyanotype-style crescent with hatching and a few stars, drawn in white line.
export const MoonDrawing: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 360 360" className={className} aria-hidden="true" fill="none" stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round">
    <g filter="url(#wob)" strokeWidth="2.4">
      <path d="M232 36 C 138 40, 66 118, 74 214 C 82 306, 168 350, 256 322 C 190 316, 142 262, 148 190 C 154 120, 192 66, 232 36 Z" />
      <path d="M232 36 C 290 86, 306 180, 256 322" strokeDasharray="2 9" />
    </g>
    <g filter="url(#wob)" strokeWidth="1.4" opacity=".75">
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <path key={i} d={`M${108 - i * 2} ${108 + i * 20} C ${128 + i * 3} ${118 + i * 20}, ${140 + i * 2} ${128 + i * 20}, ${150 - i * 2} ${150 + i * 18}`} />
      ))}
    </g>
    <g filter="url(#wob)" strokeWidth="2">
      <path d="M290 70 v18 M281 79 h18" />
      <path d="M320 150 v12 M314 156 h12" />
      <path d="M44 62 v10 M39 67 h10" />
      <path d="M300 250 v10 M295 255 h10" />
    </g>
  </svg>
);
