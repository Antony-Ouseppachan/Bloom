import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { BRAND } from '@/brand/constants';
import { getBrandById } from '@/data';
import { computeStreak } from '@/domain/streak/streakEngine';
import { addDaysLocalISO, todayLocalISO } from '@/lib/date';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import {
  AnimatedNumber,
  Button,
  Card,
  Chip,
  Notice,
  PetalBurst,
  PlantIllustration,
  ProgressBar
} from '@/ui';

export function JourneyPage() {
  const active = useActiveJourney();
  const logDoneToday = useJourneyStore((s) => s.logDoneToday);
  const logRestDay = useJourneyStore((s) => s.logRestDay);
  const loadSampleJourney = useJourneyStore((s) => s.loadSampleJourney);
  const [burstKey, setBurstKey] = useState(0);

  if (!active.profile) {
    return (
      <Card className="max-w-[600px] mx-auto my-5 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Your streak garden is waiting</h1>
        <p className="text-[var(--ink-muted)]">
          Pick a goal or load our 45-day sample journey to see how daily check-ins grow your plant.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/quiz">
            <Button type="button">Start a journey</Button>
          </Link>
          <Button type="button" variant="secondary" onClick={() => loadSampleJourney()}>
            Try 45-day sample
          </Button>
        </div>
      </Card>
    );
  }

  const brand = getBrandById(active.profile.brand);
  const goal = brand?.goals.find((g) => g.id === active.profile?.goal);
  const isKids = brand?.id === 'little-joys';
  const stats = computeStreak(active.profile.startDate, active.log);
  const pct = Math.min(100, Math.round((stats.doneCount / 90) * 100));

  const today = todayLocalISO();
  const logMap = new Map(active.log.map((e) => [e.date, e]));
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = addDaysLocalISO(today, i - 13);
    return { date: d, entry: logMap.get(d) };
  });

  const handleDone = () => {
    logDoneToday();
    setBurstKey((k) => k + 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Chip style={{ borderColor: brand?.accent }} className="mb-1.5">
            {brand?.name} · {goal?.title}
          </Chip>
          <h1 className="text-3xl font-extrabold m-0">Your daily journey</h1>
        </div>
        <Chip tone="green" className="text-base px-4 py-2">
          🌸 <AnimatedNumber value={active.seeds.balance} /> {BRAND.currency.plural}
        </Chip>
      </div>

      {isKids && (
        <Notice tone="sky">
          <strong>Parent-controlled mode:</strong> Your child never sees streaks or{' '}
          {BRAND.currency.lowerPlural}. You confirm the single daily dose below.
        </Notice>
      )}

      {stats.paused && (
        <Notice tone="warn">
          <strong>{BRAND.pausedMessage}</strong> A missed day only pauses growth — it never resets
          your progress.
        </Notice>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="text-center flex flex-col items-center relative">
          <PetalBurst triggerKey={burstKey} />
          <motion.div
            key={stats.stage}
            initial={{ scale: 0.94, opacity: 0.85 }}
            animate={burstKey > 0 ? { scale: [1, 1.07, 1], opacity: 1 } : { scale: 1, opacity: 1 }}
            transition={{ duration: 0.45 }}
          >
            <PlantIllustration stage={stats.stage} paused={stats.paused} size={176} />
          </motion.div>
          <h2 className="text-2xl font-extrabold mt-2 mb-1">{stats.stageLabel} stage</h2>
          <p className="text-sm text-[var(--ink-muted)] mb-4">
            {stats.doneCount} days completed · {stats.consistencyPct}% consistency
          </p>

          <div className="w-full space-y-2.5">
            <Button type="button" fullWidth disabled={stats.doneToday} onClick={handleDone}>
              {stats.doneToday
                ? '✓ Logged for today'
                : isKids
                  ? '✓ Parent confirms today’s dose'
                  : '✓ Done today (+10 Petals)'}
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
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-lg font-bold m-0">90-day consistency timeline</h2>
          <ProgressBar value={pct} label="90-day consistency progress" />
          <p className="text-sm text-[var(--ink-muted)] m-0">
            Day {stats.totalDaysSinceStart} of 90 · Next milestone at {stats.nextMilestone} days
          </p>

          <Notice>
            <strong>Next monthly check-up:</strong> {stats.nextCheckupDate}
            <div className="mt-2">
              <Link
                to="/checkup"
                className="text-sm font-bold text-[var(--green-btn)] dark:text-[var(--green-light)]"
              >
                Open check-up →
              </Link>
            </div>
          </Notice>

          <div>
            <h3 className="text-base font-bold mb-2">Last 14 days</h3>
            <div className="grid grid-cols-7 gap-1.5">
              {last14.map((item) => {
                const bg = item.entry?.done
                  ? 'bg-[var(--green-btn)] text-white'
                  : item.entry?.rest
                    ? 'bg-[var(--sky)] text-white'
                    : 'bg-[var(--card-muted)] text-[var(--ink-muted)]';
                const status = item.entry?.done ? 'Done' : item.entry?.rest ? 'Rest' : 'Open';
                return (
                  <div
                    key={item.date}
                    title={`${item.date}: ${status}`}
                    className={`${bg} rounded-[10px] py-2 px-1 text-center text-xs font-bold border border-[var(--border)]`}
                  >
                    {item.date.slice(8)}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
