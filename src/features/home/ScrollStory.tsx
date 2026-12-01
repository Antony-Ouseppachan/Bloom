import { useState } from 'react';
import type { PlantStage } from '@/domain/types';
import { Card, Chip, PlantIllustration } from '@/ui';

const BEATS: readonly {
  id: string;
  title: string;
  body: string;
  stage: PlantStage;
}[] = [
  {
    id: 'goal',
    title: 'Pick a goal',
    body: 'Start with what you want to change — hair fall, clear skin, or a calmer routine for your child. No cluttered product shelves.',
    stage: 'seed'
  },
  {
    id: 'plan',
    title: 'Get your plan',
    body: 'Answer 4–5 quick questions for an explainable daily schedule, per-item reasons, and a clear 3-month timeline.',
    stage: 'sprout'
  },
  {
    id: 'daily',
    title: 'Show up daily',
    body: 'Tap “Done today” to grow your bloom and earn Petals. Take 1 free rest day a week — missed days only pause, never reset.',
    stage: 'opening'
  },
  {
    id: 'change',
    title: 'See the change',
    body: 'Compare Month 0 vs. today with a private on-device photo slider (or parent check-in) and an honest progress verdict.',
    stage: 'full-bloom'
  }
];

export function ScrollStory() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = BEATS[activeIdx] ?? BEATS[0]!;

  return (
    <Card className="grid gap-6 md:grid-cols-[0.85fr_1.15fr] items-center">
      <div className="md:sticky md:top-24 flex flex-col items-center text-center p-4 rounded-[18px] bg-[var(--card-muted)] border border-[var(--border)]">
        <PlantIllustration stage={current.stage} size={156} />
        <Chip tone="green" className="mt-3">
          {current.title}
        </Chip>
      </div>

      <div className="space-y-3">
        <h2 className="text-2xl font-extrabold m-0">
          Four calm beats from{' '}
          <span className="text-[var(--green-btn)] dark:text-[var(--green-light)]">
            doubt to proof.
          </span>
        </h2>
        <div className="space-y-2.5">
          {BEATS.map((beat, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={beat.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`w-full text-left p-4 rounded-[16px] border-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--green)] bg-[var(--green-soft)]'
                    : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--card-muted)]'
                }`}
              >
                <div className="font-bold text-base mb-1">{beat.title}</div>
                <p className="text-sm text-[var(--ink-muted)] m-0">{beat.body}</p>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
