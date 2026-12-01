import type { HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  muted?: boolean;
  compact?: boolean;
}

export function Card({
  muted = false,
  compact = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`border-2 border-[var(--border)] shadow-[var(--shadow-card)] ${
        muted ? 'bg-[var(--card-muted)]' : 'bg-[var(--card)]'
      } ${compact ? 'rounded-[14px] p-4' : 'rounded-[22px] p-5'} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
