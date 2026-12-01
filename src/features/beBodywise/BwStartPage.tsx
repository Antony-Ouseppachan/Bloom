import { useNavigate } from 'react-router-dom';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, Notice } from '@/ui';

export function BwStartPage() {
  const isAdult = useBeBodywiseStore((s) => s.isAdult);
  const setAdult = useBeBodywiseStore((s) => s.setAdult);
  const startTrack = useBeBodywiseStore((s) => s.startTrack);
  const profile = useBeBodywiseStore((s) => s.profile);
  const navigate = useNavigate();

  if (isAdult === false) {
    return (
      <Card className="max-w-[640px] mx-auto space-y-4">
        <Chip tone="warn">18+ only</Chip>
        <h1 className="text-3xl font-extrabold m-0">General care tips for under 18</h1>
        <p className="text-[var(--ink-muted)] m-0">
          Personalised product plans are built for adults (18+). For younger skin and hair, gentle
          basics work best:
        </p>
        <ul className="list-disc pl-5 text-sm space-y-1.5 text-[var(--ink)]">
          <li>Use a mild, fragrance-free wash and avoid layering strong exfoliating acids.</li>
          <li>Wear daily sunscreen when outdoors.</li>
          <li>Ask a parent or dermatologist before starting active treatments.</li>
        </ul>
        <Button type="button" variant="secondary" onClick={() => setAdult(true)}>
          I am 18 or older
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-8 max-w-[680px] mx-auto pt-2">
      <header className="space-y-3">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)]">
          be bodywise · skin &amp; hair
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.06] m-0">
          A routine you can actually tell is working.
        </h1>
        <p className="text-[var(--ink-muted)] max-w-prose m-0 text-base">
          A 2-minute check for a tailored skin or hair routine.
        </p>
      </header>

      {isAdult === null ? (
        <Card className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold m-0">Are you 18 or older?</h2>
            <p className="text-sm text-[var(--ink-muted)] m-0">
              Personalised plans are for adults (18+).
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button type="button" onClick={() => setAdult(true)}>
              I’m 18 or older
            </Button>
            <Button type="button" variant="secondary" onClick={() => setAdult(false)}>
              I’m under 18
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-5">
          {profile && (
            <Notice>
              Active <strong>{profile.track}</strong> plan.{' '}
              <button
                type="button"
                onClick={() => navigate('/be-bodywise/today')}
                className="underline font-bold cursor-pointer"
              >
                Jump to Today →
              </button>
            </Notice>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="flex flex-col justify-between gap-5">
              <div className="space-y-1.5">
                <Chip tone="green">Skin</Chip>
                <h2 className="text-xl font-bold m-0 pt-1">Skin clarity &amp; barrier</h2>
                <p className="text-sm text-[var(--ink-muted)] m-0">
                  Acne, marks, dullness, or sensitivity.
                </p>
              </div>
              <Button
                type="button"
                fullWidth
                onClick={() => {
                  startTrack('skin');
                  navigate('/be-bodywise/quiz');
                }}
              >
                Start Skin quiz
              </Button>
            </Card>

            <Card className="flex flex-col justify-between gap-5">
              <div className="space-y-1.5">
                <Chip tone="green">Hair</Chip>
                <h2 className="text-xl font-bold m-0 pt-1">Hair fall &amp; scalp calm</h2>
                <p className="text-sm text-[var(--ink-muted)] m-0">
                  Hair fall, thinning, or dandruff.
                </p>
              </div>
              <Button
                type="button"
                fullWidth
                onClick={() => {
                  startTrack('hair');
                  navigate('/be-bodywise/quiz');
                }}
              >
                Start Hair quiz
              </Button>
            </Card>
          </div>

          <p className="text-xs text-[var(--ink-muted)] m-0">
            PCOS, cycle care, intimate care, or pregnancy are out of scope — talk to a doctor first.
          </p>
        </div>
      )}
    </div>
  );
}
