import { motion, useReducedMotion } from 'motion/react';

export interface LogoMarkProps {
  size?: number;
  animated?: boolean;
  tone?: 'color' | 'mono';
  className?: string;
}

const PETALS = [
  { angle: 4, color: '#6fd67f', opacity: 0.65 },
  { angle: 64, color: '#4ec764', opacity: 0.78 },
  { angle: 124, color: '#2fb34a', opacity: 0.9 },
  { angle: 184, color: '#259e3f', opacity: 0.95 },
  { angle: 244, color: '#1e8a37', opacity: 1 },
  { angle: 304, color: '#3dc057', opacity: 0.82 }
] as const;

export function LogoMark({
  size = 28,
  animated = false,
  tone = 'color',
  className = ''
}: LogoMarkProps) {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animated && !prefersReduced;

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      animate={shouldAnimate ? { scale: [1, 1.03, 1] } : undefined}
      transition={
        shouldAnimate ? { duration: 4.5, repeat: Infinity, ease: 'easeInOut' } : undefined
      }
    >
      <g transform="translate(12 12)">
        {PETALS.map((p, idx) =>
          shouldAnimate ? (
            <motion.rect
              key={p.angle}
              x="-2.4"
              y="-10.2"
              width="4.8"
              height="6.4"
              rx="1.6"
              fill={tone === 'mono' ? 'currentColor' : p.color}
              fillOpacity={tone === 'mono' ? p.opacity : 1}
              initial={{ scale: 0.4, opacity: 0, rotate: p.angle - 18 }}
              animate={{ scale: 1, opacity: 1, rotate: p.angle }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 22,
                delay: idx * 0.045
              }}
            />
          ) : (
            <rect
              key={p.angle}
              x="-2.4"
              y="-10.2"
              width="4.8"
              height="6.4"
              rx="1.6"
              fill={tone === 'mono' ? 'currentColor' : p.color}
              fillOpacity={tone === 'mono' ? p.opacity : 1}
              transform={`rotate(${p.angle})`}
            />
          )
        )}
        <circle
          cx="0"
          cy="0"
          r="2.1"
          fill={tone === 'mono' ? 'currentColor' : 'var(--green-deep)'}
        />
      </g>
    </motion.svg>
  );
}

export interface LogoProps {
  variant?: 'horizontal' | 'stacked' | 'mark';
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  tone?: 'color' | 'mono';
  className?: string;
}

const SIZE_MAP = {
  sm: { mark: 22, text: 'text-[1rem]' },
  md: { mark: 28, text: 'text-[1.22rem]' },
  lg: { mark: 40, text: 'text-[1.6rem]' }
} as const;

export function Logo({
  variant = 'horizontal',
  size = 'md',
  animated = false,
  tone = 'color',
  className = ''
}: LogoProps) {
  const dims = SIZE_MAP[size];

  if (variant === 'mark') {
    return <LogoMark size={dims.mark} animated={animated} tone={tone} className={className} />;
  }

  return (
    <span
      className={`inline-flex ${
        variant === 'stacked' ? 'flex-col items-center gap-1.5' : 'items-center gap-2.5'
      } font-extrabold tracking-[-0.02em] leading-none text-[var(--ink)] ${dims.text} ${className}`}
    >
      <LogoMark size={dims.mark} animated={animated} tone={tone} />
      <span>
        bloo<span className="relative inline-block">m</span>
      </span>
    </span>
  );
}
