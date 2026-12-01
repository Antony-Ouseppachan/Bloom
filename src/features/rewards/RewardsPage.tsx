import { motion } from 'motion/react';
import { BRAND } from '@/brand/constants';
import { REWARDS_CATALOG } from '@/data';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import { AnimatedNumber, Button, Card, Chip, Notice } from '@/ui';

export function RewardsPage() {
  const active = useActiveJourney();
  const redeem = useJourneyStore((s) => s.redeem);
  const redeemedMap = new Map(active.seeds.redeemed.map((r) => [r.id, r]));

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold mb-1">Consistency Rewards</h1>
          <p className="text-[var(--ink-muted)] m-0">
            You earn {BRAND.currency.plural} by showing up — never for buying more or taking more
            than directed.
          </p>
        </div>
        <Chip tone="green" className="text-base px-4 py-2">
          🌸 <AnimatedNumber value={active.seeds.balance} /> {BRAND.currency.plural}
        </Chip>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {REWARDS_CATALOG.map((r) => {
          const redeemed = redeemedMap.get(r.id);
          const canRedeem = !redeemed && active.seeds.balance >= r.cost;

          return (
            <Card key={r.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Chip>{r.days}-day milestone</Chip>
                  <Chip tone="green">
                    {r.cost} {BRAND.currency.plural}
                  </Chip>
                </div>
                <h2 className="text-lg font-bold mb-1">{r.title}</h2>
                <p className="text-sm text-[var(--ink-muted)] m-0">{r.desc}</p>
              </div>

              {redeemed ? (
                <motion.div
                  initial={{ scaleY: 0.75, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ duration: 0.25 }}
                >
                  <Notice tone="sky" className="border-dashed">
                    <strong>Single-use demo ticket:</strong> <code>{redeemed.code}</code>
                  </Notice>
                </motion.div>
              ) : (
                <Button
                  type="button"
                  variant={canRedeem ? 'primary' : 'secondary'}
                  disabled={!canRedeem}
                  onClick={() => redeem(r.id)}
                >
                  {canRedeem
                    ? `Redeem for ${r.cost} ${BRAND.currency.plural}`
                    : `Need ${r.cost - active.seeds.balance} more ${BRAND.currency.plural}`}
                </Button>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
