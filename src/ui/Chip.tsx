import type { HTMLAttributes } from 'react';

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'default' | 'green' | 'warn' | 'berry';
}

export function Chip({ tone = 'default', className = '', children, ...rest }: ChipProps) {
  const tones: Record<NonNullable<ChipProps['tone']>, string> = {
    default: 'bg-[var(--card-muted)] text-[var(--ink)] border-[var(--border)]',
    green:
      'bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)] border-[var(--green)]',
    warn: 'bg-[var(--warn-bg)] text-[var(--warn-ink)] border-[var(--warn-border)]',
    berry: 'bg-[var(--berry-soft)] text-[var(--berry)] border-[var(--berry)]'
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[0.82rem] font-bold border-[1.5px] ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </span>
  );
}
