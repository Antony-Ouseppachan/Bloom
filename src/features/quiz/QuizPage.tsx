import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getBrandById } from '@/data';
import type { BrandConfig } from '@/data/schemas';
import type { QuizAnswers } from '@/domain/types';
import { useJourneyStore } from '@/store/useJourneyStore';
import { Button, Card, Chip, Notice, ProgressBar } from '@/ui';

export function QuizPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const completeQuiz = useJourneyStore((s) => s.completeQuiz);

  const brandParam = (searchParams.get('brand') ?? 'man-matters') as BrandConfig['id'];
  const brand = getBrandById(brandParam) ?? getBrandById('man-matters')!;
  const goalParam = searchParams.get('goal') ?? brand.goals[0]?.id ?? 'hair-loss';
  const goal = brand.goals.find((g) => g.id === goalParam) ?? brand.goals[0];

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({});

  if (goal?.sensitive) {
    return (
      <Card className="max-w-[640px] mx-auto space-y-4">
        <Chip tone="berry">Safety check</Chip>
        <h1 className="text-3xl font-extrabold">Talk to a doctor first</h1>
        <p className="text-[var(--ink-muted)]">
          Because “{goal.title}” is a sensitive routine, we didn’t build a product cart. A qualified
          clinician should guide your next step.
        </p>
        <Notice tone="berry">
          <strong>Reason:</strong> Sensitive goal gated behind clinician guidance.
        </Notice>
        <div className="flex flex-wrap gap-3">
          <Link to={`/${brand.id}`}>
            <Button type="button" variant="secondary">
              Choose another goal
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const questions = brand.quizQuestions;
  const current = questions[step];
  if (!current) return null;

  const selectedVal = answers[current.id];
  const pct = Math.round(((step + 1) / questions.length) * 100);

  const handleNext = () => {
    if (step < questions.length - 1) {
      setStep((s) => s + 1);
    } else {
      completeQuiz(brand.id, goal?.id ?? '', answers);
      navigate('/plan');
    }
  };

  return (
    <div className="max-w-[640px] mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Chip style={{ borderColor: brand.accent }}>
          {brand.name} · {goal?.title}
        </Chip>
        <span className="text-sm text-[var(--ink-muted)]">
          Question {step + 1} of {questions.length}
        </span>
      </div>

      <ProgressBar value={pct} label="Quiz progress" />

      <Card className="space-y-4">
        <h1 className="text-2xl font-extrabold">{current.prompt}</h1>
        <div className="space-y-2.5">
          {current.options.map((opt) => {
            const isSelected = selectedVal === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: opt.value }))}
                className={`w-full text-left rounded-[16px] px-4 py-3.5 min-h-[52px] border-2 font-semibold flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-[var(--green)] bg-[var(--green-soft)]'
                    : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--card-muted)]'
                }`}
              >
                <span>{opt.label}</span>
                <span aria-hidden="true">{isSelected ? '✓' : '→'}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            variant="secondary"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Back
          </Button>
          <Button type="button" disabled={!selectedVal} onClick={handleNext}>
            {step === questions.length - 1 ? 'See my plan' : 'Next'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
