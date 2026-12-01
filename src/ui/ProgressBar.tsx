export interface ProgressBarProps {
  value: number;
  label?: string;
}

export function ProgressBar({ value, label = 'Progress' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className="w-full h-2.5 bg-[var(--card-muted)] rounded-full overflow-hidden border border-[var(--border)]"
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width] duration-250 ease-out"
        style={{
          width: `${clamped}%`,
          background: 'linear-gradient(90deg, var(--green), var(--green-light))'
        }}
      />
    </div>
  );
}
