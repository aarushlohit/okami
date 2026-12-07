import React from 'react';

export const Skeleton: React.FC<{
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  style?: React.CSSProperties;
}> = ({ width = '100%', height = '1rem', borderRadius = '6px', style }) => {
  return (
    <div
      className="bm-skeleton"
      style={{
        width,
        height,
        borderRadius,
        ...style,
      }}
    />
  );
};

export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({
  rows = 5,
  columns = 4,
}) => {
  return (
    <div
      style={{
        width: '100%',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: '1rem',
          padding: '1rem 1.25rem',
          backgroundColor: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} height="14px" width={`${100 / columns}%`} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          style={{
            display: 'flex',
            gap: '1rem',
            padding: '1.25rem',
            borderBottom: r === rows - 1 ? 'none' : '1px solid #f1f5f9',
          }}
        >
          {Array.from({ length: columns }).map((_, c) => (
            <Skeleton key={c} height="16px" width={`${100 / columns}%`} />
          ))}
        </div>
      ))}
    </div>
  );
};
