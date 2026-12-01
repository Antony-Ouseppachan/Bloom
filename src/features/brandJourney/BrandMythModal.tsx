import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Sparkles, X } from 'lucide-react';
import { BRAND_JOURNEY_CONFIGS, type JourneyBrandId } from '@/data/brands/brandConfigs';
import { todayLocalISO } from '@/lib/date';
import { getMythLevelAndBadges } from '@/store/useBeBodywiseStore';
import { useBrandStore } from '@/store/useBrandStore';
import { Button, Card, Chip, Notice, ProgressBar } from '@/ui';

interface BrandMythModalProps {
  brandId: JourneyBrandId;
  open: boolean;
  onClose: () => void;
}

export function BrandMythModal({ brandId, open, onClose }: BrandMythModalProps) {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  const slice = useBrandStore((s) => s.brands[brandId]);
  const answerDailyMyth = useBrandStore((s) => s.answerDailyMyth);

  const [lastAnswer, setLastAnswer] = useState<{
    mythId: string;
    correct: boolean;
    isFact: boolean;
    explanation: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const today = todayLocalISO();
  const answeredToday = slice.mythDailyDate === today ? slice.mythDailyAnsweredIds : [];
  const dailyPool = cfg.myths.slice(0, 5);
  const remaining = dailyPool.filter((m) => !answeredToday.includes(m.id));
  const current = remaining[0] ?? null;

  const { level, badges } = getMythLevelAndBadges(
    slice.mythPoints,
    slice.mythCorrectCount,
    answeredToday.length
  );

  const handleGuess = (guess: boolean) => {
    if (!current || lastAnswer) return;
    const correct = guess === current.isFact;
    answerDailyMyth(brandId, current.id, correct);
    setLastAnswer({
      mythId: current.id,
      correct,
      isFact: current.isFact,
      explanation: current.explanation
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="brand-myth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs no-print"
    >
      <button
        type="button"
        aria-label="Close Myth or fact backdrop"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 w-full h-full cursor-default"
      />

      <Card className="relative z-10 max-w-[520px] w-full p-6 space-y-5 shadow-[var(--shadow-lifted)]">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id="brand-myth-modal-title" className="text-xl font-extrabold m-0">
              {cfg.name} · Daily Myth or Fact
            </h2>
            <p className="text-xs text-[var(--ink-muted)] m-0">
              Lv {level.num} · {level.title} · <strong>{slice.mythPoints} pts</strong>
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Myth or fact"
            onClick={onClose}
            className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--card-muted)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--green)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[var(--ink-muted)]">
              Daily challenge ({Math.min(5, answeredToday.length)}/5)
            </span>
            {level.nextAt !== null && (
              <span className="text-[var(--green-btn)] dark:text-[var(--green-light)]">
                {level.nextAt - slice.mythPoints} pts to Lv {level.num + 1}
              </span>
            )}
          </div>
          <ProgressBar
            value={Math.min(100, Math.round((answeredToday.length / 5) * 100))}
            label="Daily Myth or Fact progress"
          />

          {badges.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {badges.map((b) => (
                <Chip key={b} tone="green">
                  <Award className="w-3 h-3 mr-1 inline" aria-hidden="true" />
                  {b}
                </Chip>
              ))}
            </div>
          )}
        </div>

        {lastAnswer ? (
          <div className="space-y-4">
            <Notice tone={lastAnswer.correct ? 'sky' : 'warn'}>
              <div className="space-y-1">
                <div className="font-bold">
                  {lastAnswer.isFact ? 'Fact!' : 'Myth!'}{' '}
                  {lastAnswer.correct ? 'Spot on (+15 pts · +5 Petals)' : 'Good to know (+5 pts)'}
                </div>
                <p className="m-0 text-xs leading-relaxed">{lastAnswer.explanation}</p>
              </div>
            </Notice>
            <div className="flex justify-end gap-2">
              {remaining.length > 0 ? (
                <Button type="button" onClick={() => setLastAnswer(null)}>
                  Next question →
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => {
                    setLastAnswer(null);
                    onClose();
                  }}
                >
                  Done for today
                </Button>
              )}
            </div>
          </div>
        ) : current ? (
          <div className="space-y-4">
            <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card-muted)]/70 p-4 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Question {answeredToday.length + 1} of 5
              </span>
              <p className="text-base font-bold text-[var(--ink)] m-0 leading-snug">
                {current.statement}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button type="button" variant="secondary" onClick={() => handleGuess(false)}>
                Myth
              </Button>
              <Button type="button" onClick={() => handleGuess(true)}>
                Fact
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-[18px] border border-[var(--green-btn)]/40 bg-[var(--green-soft)]/50 p-5 text-center space-y-3">
            <CheckCircle2
              className="w-8 h-8 mx-auto text-[var(--green-btn)] dark:text-[var(--green-light)]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3 className="text-base font-extrabold m-0">Today’s 5/5 complete!</h3>
              <p className="text-xs text-[var(--ink-muted)] m-0">
                Come back tomorrow for 5 fresh questions to level up your profile.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-[var(--green-btn)] dark:text-[var(--green-light)]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Lv {level.num} · {level.title} ({slice.mythPoints} pts)
              </span>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
