import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BRAND_JOURNEY_CONFIGS, type JourneyBrandId } from '@/data/brands/brandConfigs';
import { getBrandQuestions, useBrandStore } from '@/store/useBrandStore';
import { Button, Card, Chip, Notice, ProgressBar } from '@/ui';

export function BrandQuizPage({ brandId }: { brandId: JourneyBrandId }) {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  const navigate = useNavigate();
  const slice = useBrandStore((s) => s.brands[brandId]);
  const setQuizAnswer = useBrandStore((s) => s.setQuizAnswer);
  const setQuizStep = useBrandStore((s) => s.setQuizStep);
  const submitQuiz = useBrandStore((s) => s.submitQuiz);

  const track = slice.track ?? cfg.tracks[0].id;
  const questions = getBrandQuestions(brandId, track);
  const step = slice.quizStep;
  const current = questions[step] ?? questions[0]!;
  const selected = slice.quizAnswers[current.id];

  const trackMyths = cfg.myths.filter((m) => m.track === track);
  const [mythMomentIdx, setMythMomentIdx] = useState<number | null>(null);
  const [mythGuess, setMythGuess] = useState<boolean | null>(null);

  const pct = Math.round(((step + 1) / questions.length) * 100);

  if (mythMomentIdx !== null) {
    const myth = trackMyths[mythMomentIdx % trackMyths.length];
    if (myth) {
      return (
        <div className="max-w-[640px] mx-auto space-y-4">
          <Chip tone="green">5-second Myth or fact?</Chip>
          <Card className="space-y-4">
            <h1 className="text-2xl font-extrabold m-0">{myth.statement}</h1>
            {mythGuess === null ? (
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="secondary" onClick={() => setMythGuess(false)}>
                  Myth
                </Button>
                <Button type="button" variant="secondary" onClick={() => setMythGuess(true)}>
                  Fact
                </Button>
              </div>
            ) : (
              <Notice tone={mythGuess === myth.isFact ? 'sky' : 'warn'}>
                <strong>
                  {myth.isFact ? 'Fact!' : 'Myth!'}{' '}
                  {mythGuess === myth.isFact ? 'Spot on.' : 'Good to know.'}
                </strong>{' '}
                {myth.explanation}
              </Notice>
            )}
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={() => {
                  setMythMomentIdx(null);
                  setMythGuess(null);
                  setQuizStep(brandId, step + 1);
                }}
              >
                {mythGuess === null ? 'Skip' : 'Continue quiz'}
              </Button>
            </div>
          </Card>
        </div>
      );
    }
  }

  const handleNext = () => {
    if (step < questions.length - 1) {
      if ((step + 1) % 3 === 0 && trackMyths.length > 0) {
        setMythMomentIdx(Math.floor(step / 3));
        setMythGuess(null);
      } else {
        setQuizStep(brandId, step + 1);
      }
    } else {
      const plan = submitQuiz(brandId);
      if (plan.safetyGate.blocked) {
        navigate(`${cfg.basePath}/plan`);
      } else {
        navigate(`${cfg.basePath}/baseline`);
      }
    }
  };

  return (
    <div className="max-w-[640px] mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Chip tone="green">{cfg.name} quiz</Chip>
        <span className="text-sm text-[var(--ink-muted)]">
          Question {step + 1} of {questions.length}
        </span>
      </div>

      <ProgressBar value={pct} label={`${cfg.name} quiz progress`} />

      <Card className="space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold m-0">{current.prompt}</h1>
          {current.helper && (
            <p className="text-sm text-[var(--ink-muted)] mt-1 mb-0">{current.helper}</p>
          )}
        </div>

        {current.type === 'text' ? (
          <textarea
            rows={4}
            value={selected ?? ''}
            onChange={(e) => setQuizAnswer(brandId, current.id, e.target.value)}
            placeholder={current.placeholder ?? 'Describe your issue or situation...'}
            aria-label={current.prompt}
            maxLength={500}
            className="w-full rounded-[18px] border-[1.5px] border-[var(--border)] bg-[var(--card-muted)] p-4 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--green-btn)] transition-colors resize-y"
          />
        ) : (
          <div className="space-y-2.5">
            {current.options.map((opt) => {
              const isSelected = selected === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setQuizAnswer(brandId, current.id, opt.value)}
                  className={`w-full text-left rounded-[20px] px-5 py-4 min-h-[54px] border-[1.5px] font-semibold flex items-center justify-between gap-3 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[var(--green)] bg-[var(--green-soft)] shadow-[0_0_0_3px_rgba(42,157,92,0.18)]'
                      : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--card-muted)] hover:border-[var(--green-light)]'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span aria-hidden="true">{isSelected ? '✓' : '→'}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            variant="secondary"
            disabled={step === 0}
            onClick={() => setQuizStep(brandId, Math.max(0, step - 1))}
          >
            Back
          </Button>
          <Button
            type="button"
            disabled={current.type !== 'text' && !selected}
            onClick={handleNext}
          >
            {step === questions.length - 1 ? 'Continue' : 'Next'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
