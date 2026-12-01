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
    'inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-[14px] font-bold text-[0.98rem] border-2 transition-transform active:scale-[0.97] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[var(--green-btn)] hover:bg-[var(--green-btn-hover)] text-white border-transparent shadow-[0_4px_0_var(--green-deep)]',
    secondary:
      'bg-[var(--card)] hover:bg-[var(--card-muted)] text-[var(--ink)] border-[var(--slate)]',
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
