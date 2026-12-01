import { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';
import { BRAND } from '@/brand/constants';
import { AnimatedNumber, Button, Card } from '@/ui';

interface PetalsBalanceModalProps {
  open: boolean;
  onClose: () => void;
  brandName: string;
  petals: number;
  doneCount: number;
  mythCorrectCount: number;
  stageLabel: string;
}

export function PetalsBalanceModal({
  open,
  onClose,
  brandName,
  petals,
  doneCount,
  mythCorrectCount,
  stageLabel
}: PetalsBalanceModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const routinePetals = doneCount * 10;
  const mythPetals = mythCorrectCount * 5;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="petals-balance-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs no-print"
    >
      <button
        type="button"
        aria-label="Close Petals balance backdrop"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 w-full h-full cursor-default"
      />

      <Card className="relative z-10 max-w-[420px] w-full p-6 space-y-5 shadow-[var(--shadow-lifted)]">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-[var(--ink-muted)]">{brandName}</span>
            <h2 id="petals-balance-title" className="text-xl font-extrabold m-0">
              Your {BRAND.currency.plural} balance
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Petals balance"
            onClick={onClose}
            className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--card-muted)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--green)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-[20px] border border-[var(--green-btn)]/40 bg-[var(--green-soft)]/55 p-5 text-center space-y-1">
          <div className="text-4xl font-extrabold tracking-tight text-[var(--ink)]">
            🌸 <AnimatedNumber value={petals} />
          </div>
          <div className="text-xs font-bold text-[var(--green-btn)] dark:text-[var(--green-light)] flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {BRAND.currency.plural} · {stageLabel} stage
            </span>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[14px] bg-[var(--card-muted)] border border-[var(--border)]">
            <span className="text-[var(--ink-muted)]">Daily routines ({doneCount}d)</span>
            <span className="font-bold text-[var(--ink)]">+{routinePetals} Petals</span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[14px] bg-[var(--card-muted)] border border-[var(--border)]">
            <span className="text-[var(--ink-muted)]">
              Myth or Fact ({mythCorrectCount} correct)
            </span>
            <span className="font-bold text-[var(--ink)]">+{mythPetals} Petals</span>
          </div>
        </div>

        <Button type="button" fullWidth variant="secondary" onClick={onClose}>
          Close
        </Button>
      </Card>
    </div>
  );
}
