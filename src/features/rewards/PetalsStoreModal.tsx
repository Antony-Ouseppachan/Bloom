import { useEffect, useState } from 'react';
import { Check, Copy, Gift, ShoppingBag, Tag, Ticket, X } from 'lucide-react';
import { BRAND } from '@/brand/constants';
import { STORE_REWARDS, usePetalsStore, type StoreRewardItem } from '@/store/usePetalsStore';
import { Card } from '@/ui';

interface PetalsStoreModalProps {
  open: boolean;
  onClose: () => void;
  totalEarnedPetals: number;
}

export function PetalsStoreModal({ open, onClose, totalEarnedPetals }: PetalsStoreModalProps) {
  const spentPetals = usePetalsStore((s) => s.spentPetals);
  const redeemed = usePetalsStore((s) => s.redeemed);
  const redeemReward = usePetalsStore((s) => s.redeemReward);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [justRedeemed, setJustRedeemed] = useState<string | null>(null);

  const availablePetals = Math.max(0, totalEarnedPetals - spentPetals);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleRedeem = (reward: StoreRewardItem) => {
    const ok = redeemReward(reward, totalEarnedPetals);
    if (ok) {
      setJustRedeemed(reward.title);
      window.setTimeout(() => setJustRedeemed(null), 2500);
    }
  };

  const handleCopy = (code: string, id: string) => {
    void navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="petals-store-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print"
    >
      <button
        type="button"
        aria-label="Close rewards store backdrop"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-sm cursor-default"
      />

      <Card className="relative z-10 w-full max-w-[560px] max-h-[85vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-[var(--shadow-lifted)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[var(--green-soft)] text-[var(--green-btn)] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="petals-store-title" className="text-lg font-extrabold m-0">
                Petals Rewards Store
              </h2>
              <p className="text-xs text-[var(--ink-muted)] m-0">
                Exchange your {BRAND.currency.plural} for coupons, vouchers &amp; free minis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--green-soft)] border border-[var(--green)]/35 text-xs font-extrabold text-[var(--green-btn)] dark:text-[var(--green-light)]">
              🌸 {availablePetals} {BRAND.currency.plural}
            </span>
            <button
              type="button"
              aria-label="Close rewards store"
              onClick={onClose}
              className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--card-muted)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--green)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {justRedeemed && (
          <div className="rounded-xl bg-[var(--green-soft)] border border-[var(--green-btn)]/30 px-3.5 py-2.5 text-xs font-bold text-[var(--green-btn)] flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Redeemed {justRedeemed}! Your voucher code is below.</span>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {STORE_REWARDS.map((reward) => {
            const canAfford = availablePetals >= reward.cost;
            const Icon =
              reward.id === 'free-mini' ? Gift : reward.id === 'coupon-15' ? Tag : Ticket;
            return (
              <div
                key={reward.id}
                className="rounded-[16px] border border-[var(--border)] bg-[var(--card-muted)]/60 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[var(--green-btn)] dark:text-[var(--green-light)]">
                      🌸 {reward.cost} {BRAND.currency.plural}
                    </span>
                    <span className="w-7 h-7 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-[var(--ink)]">
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold m-0">{reward.title}</h3>
                  <p className="text-xs text-[var(--ink-muted)] m-0 leading-relaxed">
                    {reward.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleRedeem(reward)}
                  className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    canAfford
                      ? 'bg-[var(--green-btn)] hover:bg-[var(--green-btn-hover)] text-white cursor-pointer'
                      : 'bg-[var(--card)] border border-[var(--border)] text-[var(--ink-muted)] opacity-60 cursor-not-allowed'
                  }`}
                >
                  {canAfford ? 'Redeem reward' : `Need ${reward.cost - availablePetals} more`}
                </button>
              </div>
            );
          })}
        </div>

        {redeemed.length > 0 && (
          <div className="space-y-2 pt-1 border-t border-[var(--border)]">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-muted)] m-0">
              Your claimed coupons &amp; vouchers
            </h3>
            <div className="space-y-2">
              {redeemed.map((item, idx) => {
                const key = `${item.id}-${idx}`;
                const isCopied = copiedId === key;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--card-muted)]/50"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold m-0 truncate">{item.title}</p>
                      <p className="text-[11px] text-[var(--ink-muted)] m-0">
                        Code: <strong className="text-[var(--ink)]">{item.code}</strong> ·{' '}
                        {item.redeemedAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.code, key)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:border-[var(--green-btn)] text-xs font-bold shrink-0 cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--green-btn)]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
