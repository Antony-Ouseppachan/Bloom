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
      className={`border-[1.5px] border-[var(--border)] shadow-[var(--shadow-card)] transition-shadow duration-200 ${
        muted ? 'bg-[var(--card-muted)]' : 'bg-[var(--card)]'
      } ${compact ? 'rounded-[18px] p-4' : 'rounded-[26px] p-6'} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
