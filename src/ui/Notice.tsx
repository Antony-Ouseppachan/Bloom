import type { HTMLAttributes } from 'react';

export interface NoticeProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'default' | 'warn' | 'berry' | 'sky';
}

export function Notice({ tone = 'default', className = '', children, ...rest }: NoticeProps) {
  const tones: Record<NonNullable<NoticeProps['tone']>, string> = {
    default: 'bg-[var(--card-muted)] border-[var(--border)] text-[var(--ink)]',
    warn: 'bg-[var(--warn-bg)] border-[var(--warn-border)] text-[var(--warn-ink)]',
    berry: 'bg-[var(--berry-soft)] border-[var(--berry)] text-[var(--ink)]',
    sky: 'bg-[var(--sky-soft)] border-[var(--sky)] text-[var(--ink)]'
  };

  return (
    <div
      className={`rounded-[14px] px-4 py-3.5 border-2 text-[0.92rem] ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
