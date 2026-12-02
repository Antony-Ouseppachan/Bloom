import { Link } from 'react-router-dom';
import { Award, Flame, Gift, Tag, Ticket } from 'lucide-react';
import { ScrollStory } from '@/features/home/ScrollStory';
import { Button, Card, Chip } from '@/ui';

const STREAK_REWARDS = [
  {
    days: '7-day streak',
    title: '₹150 off voucher',
    detail: 'Unlocked after your first full week of daily check-ins.',
    icon: Ticket
  },
  {
    days: '14-day streak',
    title: '15% off coupon',
    detail: 'Applies to refills and routine essentials across your active brand.',
    icon: Tag
  },
  {
    days: '30-day streak',
    title: 'Free travel-size product',
    detail: 'Claim a complimentary mini product as your routine hits 1 month.',
    icon: Gift
  },
  {
    days: '60-day streak',
    title: 'Full-size product reward',
    detail: 'Win a hero product voucher plus priority specialist review.',
    icon: Award
  }
];

export function HowItWorksPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold m-0">How Bloom works</h1>
          <p className="text-[var(--ink-muted)] m-0">
            Pick a goal, show up daily, and see real change over 90 days.
          </p>
        </div>
        <Link to="/">
          <Button type="button" variant="secondary">
            Back to Home
          </Button>
        </Link>
      </div>

      <ScrollStory />

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[var(--green-soft)] text-[var(--green-btn)] flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold m-0">Why your streak matters</h2>
              <p className="text-xs text-[var(--ink-muted)] m-0">
                Complete your daily routine to keep your streak alive and unlock vouchers, coupons,
                and free products.
              </p>
            </div>
          </div>
          <Chip tone="green">Streak perks</Chip>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STREAK_REWARDS.map((reward) => {
            const Icon = reward.icon;
            return (
              <div
                key={reward.days}
                className="rounded-[16px] border border-[var(--border)] bg-[var(--card-muted)]/60 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--green-btn)]">
                    {reward.days}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-[var(--ink)]">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="text-sm font-extrabold m-0">{reward.title}</h3>
                <p className="text-xs text-[var(--ink-muted)] m-0 leading-relaxed">
                  {reward.detail}
                </p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
