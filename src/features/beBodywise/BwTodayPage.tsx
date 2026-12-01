import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { BRAND } from '@/brand/constants';
import { computeStreak } from '@/domain/streak/streakEngine';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { AnimatedNumber, Button, Card, Chip, Notice, PetalBurst, PlantIllustration } from '@/ui';

export function BwTodayPage() {
  const navigate = useNavigate();
  const plan = useBeBodywiseStore((s) => s.plan);
  const startDate = useBeBodywiseStore((s) => s.startDate);
  const log = useBeBodywiseStore((s) => s.log);
  const checkups = useBeBodywiseStore((s) => s.checkups);
  const petals = useBeBodywiseStore((s) => s.petals);
  const logDoneToday = useBeBodywiseStore((s) => s.logDoneToday);
  const logRestDay = useBeBodywiseStore((s) => s.logRestDay);

  const [burstKey, setBurstKey] = useState(0);
  const stats = computeStreak(startDate, log);
  const currentWeek = Math.floor(stats.totalDaysSinceStart / 7);
  const weeklyCount = checkups.filter((c) => c.kind !== 'snap').length;
  const weeklyDue = weeklyCount <= currentWeek;

  if (!plan || plan.safetyGate.blocked) {
    return (
      <Card className="max-w-[600px] mx-auto text-center space-y-3">
        <h1 className="text-2xl font-extrabold m-0">Start your Be Bodywise routine</h1>
        <Link to="/be-bodywise/start" className="inline-block">
          <Button type="button">Begin onboarding</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold m-0">Today’s routine</h1>
        <Chip tone="green" className="text-base px-4 py-2">
          🌸 <AnimatedNumber value={petals} /> {BRAND.currency.plural}
        </Chip>
      </div>

      {weeklyDue && (
        <Notice tone="warn">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Week {currentWeek} photo check-in is due</strong> (mandatory weekly check-in).
            </span>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/be-bodywise/progress')}
            >
              Log weekly photo
            </Button>
          </div>
        </Notice>
      )}

      {stats.paused && (
        <Notice tone="warn">
          <strong>{BRAND.pausedMessage}</strong> Missed days only pause your bloom — never reset.
        </Notice>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="text-center flex flex-col items-center relative">
          <PetalBurst triggerKey={burstKey} />
          <PlantIllustration stage={stats.stage} paused={stats.paused} size={168} />
          <h2 className="text-xl font-extrabold mt-2 mb-1">{stats.stageLabel} stage</h2>
          <p className="text-sm text-[var(--ink-muted)] mb-4">
            {stats.doneCount} days completed · {stats.consistencyPct}% consistency
          </p>
          <div className="w-full space-y-2.5">
            <Button
              type="button"
              fullWidth
              disabled={stats.doneToday}
              onClick={() => {
                logDoneToday();
                setBurstKey((k) => k + 1);
              }}
            >
              {stats.doneToday ? '✓ Done for today' : '✓ Done today (+10 Petals)'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={stats.doneToday || stats.restUsedThisWeek}
              onClick={() => logRestDay()}
            >
              {stats.restUsedThisWeek
                ? 'Free rest day used this week'
                : 'Take 1 free rest day this week'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => navigate('/be-bodywise/progress')}
            >
              <Camera className="w-4 h-4 mr-1.5" aria-hidden="true" />
              {weeklyDue ? `Log Week ${currentWeek} photo` : 'Snap a photo anytime'}
            </Button>
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold m-0">Your steps today</h2>
          <div className="space-y-2">
            {plan.items.map((item) => (
              <div
                key={item.product.id}
                className="p-3 rounded-[14px] bg-[var(--card-muted)] border border-[var(--border)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-sm">{item.product.name}</div>
                  <div className="text-xs text-[var(--ink-muted)]">{item.schedule}</div>
                </div>
                <Chip tone="green">{item.product.when}</Chip>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
