import type { ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-[14px] font-bold text-[0.96rem] tracking-[-0.01em] border-[1.5px] transition-all active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[var(--green-btn)] hover:bg-[var(--green-btn-hover)] text-white border-transparent shadow-[0_6px_18px_-4px_rgba(20,92,50,0.45)]',
    secondary:
      'bg-[var(--card)] hover:bg-[var(--card-muted)] text-[var(--ink)] border-[var(--border)] shadow-[0_2px_8px_rgba(9,26,17,0.04)]',
    danger: 'bg-[var(--berry)] text-white border-transparent'
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
