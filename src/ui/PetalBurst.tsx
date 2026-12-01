import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface PetalBurstProps {
  triggerKey: number;
}

const BURST_PETALS = [
  { id: 1, x: -46, y: -42, rot: -35, color: '#6fd67f' },
  { id: 2, x: 48, y: -38, rot: 40, color: '#2fb34a' },
  { id: 3, x: -24, y: -58, rot: -18, color: '#4ec764' },
  { id: 4, x: 26, y: -54, rot: 22, color: '#1e8a37' },
  { id: 5, x: 0, y: -64, rot: 8, color: '#6fd67f' }
] as const;

export function PetalBurst({ triggerKey }: PetalBurstProps) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced || triggerKey === 0) return null;

  return (
    <div
      key={triggerKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
    >
      <AnimatePresence>
        {BURST_PETALS.map((p, idx) => (
          <motion.span
            key={p.id}
            initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.6, rotate: 0 }}
            animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.1, rotate: p.rot }}
            transition={{ duration: 0.8, delay: idx * 0.04, ease: [0.2, 0.8, 0.2, 1] }}
            className="absolute w-3 h-4 rounded-[4px]"
            style={{ backgroundColor: p.color }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
