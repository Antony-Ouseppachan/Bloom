import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { BRAND } from '@/brand/constants';
import { BRANDS } from '@/data';
import { computeStreak } from '@/domain/streak/streakEngine';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import { BrandCardMotif, Button, Card, Chip, LivingBloom } from '@/ui';
import { ScrollStory } from './ScrollStory';

export function HomePage() {
  const active = useActiveJourney();
  const loadSampleJourney = useJourneyStore((s) => s.loadSampleJourney);
  const stats = computeStreak(active.profile?.startDate, active.log);

  return (
    <div className="space-y-8">
      <section className="grid gap-6 md:grid-cols-[1.25fr_0.75fr] items-center py-2">
        <div>
          <Chip tone="green" className="mb-3.5">
            {BRAND.tagline}
          </Chip>
          <h1 className="text-[clamp(2.85rem,6.5vw,5.25rem)] font-extrabold leading-[1.04] tracking-[-0.03em] mb-4">
            Building habits{' '}
            <span className="text-[var(--green-btn)] dark:text-[var(--green-light)]">
              that show.
            </span>
          </h1>
          <p className="text-[var(--ink-muted)] text-[1.05rem] max-w-[52ch] mb-5">
            Most wellness products fail because you can’t tell if they’re working — or stick with
            them long enough to find out. Start with your goal, follow a simple plan, and see real
            progress over 90 days.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/quiz">
              <Button type="button">Start a 60-second goal check</Button>
            </Link>
            {active.profile ? (
              <Link to="/journey">
                <Button type="button" variant="secondary">
                  Open my journey
                </Button>
              </Link>
            ) : (
              <Button type="button" variant="secondary" onClick={() => loadSampleJourney()}>
                Try a 45-day sample
              </Button>
            )}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-[22px] border-2 border-[var(--border)] p-5 text-center flex flex-col items-center justify-center"
          style={{
            background: 'linear-gradient(160deg, var(--green-soft) 0%, var(--card) 100%)'
          }}
        >
          <LivingBloom stage={stats.stage} paused={stats.paused} />
          <h2 className="text-lg font-bold mt-2.5 mb-1">
            {active.profile ? `${stats.stageLabel} stage · ${stats.doneCount} days` : 'Your bloom'}
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mb-2.5">
            {active.profile
              ? stats.paused
                ? BRAND.pausedMessage
                : `Next milestone: ${stats.nextMilestone} days`
              : 'Grows from seed to full bloom as you stay consistent. Rest days never hurt it.'}
          </p>
          <Link
            to="/journey"
            className="text-sm font-bold text-[var(--green-btn)] dark:text-[var(--green-light)]"
          >
            See {BRAND.bloomNoun} →
          </Link>
        </motion.div>
      </section>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <h2 className="text-2xl font-extrabold">Choose a goal by brand</h2>
          <Link
            to="/brands"
            className="text-sm font-bold text-[var(--green-btn)] dark:text-[var(--green-light)]"
          >
            View all brands →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {BRANDS.map((b) => (
            <motion.div
              key={b.id}
              whileHover={{ y: -3, rotateX: 1.5, rotateY: -1.5 }}
              transition={{ duration: 0.2 }}
              style={{ transformPerspective: 900 }}
            >
              <Card className="flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div
                        className="h-1.5 w-12 rounded-full mb-3"
                        style={{ backgroundColor: b.accent }}
                      />
                      <div className="flex items-center gap-2 mb-1.5">
                        <Chip style={{ borderColor: b.accent }}>{b.name}</Chip>
                        {b.comingSoon && <Chip>Coming soon</Chip>}
                      </div>
                    </div>
                    <BrandCardMotif brandId={b.id} accent={b.accent} />
                  </div>
                  <h3 className="text-xl font-extrabold mt-2 mb-1">{b.leadGoal}</h3>
                  <p className="text-sm text-[var(--ink-muted)] mb-4">{b.tagline}</p>
                </div>
                <Link to={`/${b.id}`}>
                  <Button type="button" variant={b.comingSoon ? 'secondary' : 'primary'} fullWidth>
                    {b.comingSoon ? 'Preview Root Labs' : `Explore ${b.name} goals`}
                  </Button>
                </Link>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.section>

      <ScrollStory />

      <Card>
        <h2 className="text-xl font-extrabold mb-3.5">How {BRAND.name} works</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Card muted compact>
            <Chip tone="green" className="mb-2">
              Step 1
            </Chip>
            <h3 className="font-bold mb-1">Pick a goal, get a clear plan</h3>
            <p className="text-sm text-[var(--ink-muted)] m-0">
              Answer 4–5 quick questions. See why each item is in your plan, when to use it, and
              when to expect results.
            </p>
          </Card>
          <Card muted compact>
            <Chip tone="green" className="mb-2">
              Step 2
            </Chip>
            <h3 className="font-bold mb-1">Tap “Done today”</h3>
            <p className="text-sm text-[var(--ink-muted)] m-0">
              Grow {BRAND.bloomNoun} with kind rules: 1 free rest day a week, and a missed day only
              pauses — never resets.
            </p>
          </Card>
          <Card muted compact>
            <Chip tone="green" className="mb-2">
              Step 3
            </Chip>
            <h3 className="font-bold mb-1">Monthly on-device check-up</h3>
            <p className="text-sm text-[var(--ink-muted)] m-0">
              Compare month 0 vs. today with a private photo slider (or parent check-in). Your
              photos never leave your device.
            </p>
          </Card>
        </div>
      </Card>
    </div>
  );
}
