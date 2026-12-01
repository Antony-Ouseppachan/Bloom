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
    <div className="space-y-6 max-w-[820px] mx-auto">
      <section
        className="rounded-[28px] p-7 sm:p-10 text-white border border-white/15 relative overflow-hidden shadow-[var(--shadow-lifted)]"
        style={{
          background:
            'radial-gradient(circle at 85% 15%, rgba(111, 214, 155, 0.25), transparent 45%), linear-gradient(135deg, #215794 0%, #0d2b1c 75%, #07170f 100%)'
        }}
      >
        <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-white/15 backdrop-blur-md border border-white/25 mb-4">
          be bodywise · skin &amp; hair
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.06] mb-3">
          A routine you can actually tell is working.
        </h1>
        <p className="text-white/85 max-w-prose m-0 text-base">
          Answer a 2-minute check, bring what you already own on your shelf, and track weekly
          progress privately on your device.
        </p>
      </section>

      <Notice tone="sky">
        <strong>Privacy promise:</strong> No names, phone numbers, or emails. Your photos never
        leave this device.
      </Notice>

      {isAdult === null ? (
        <Card className="space-y-4">
          <h2 className="text-xl font-extrabold m-0">First, a quick age check</h2>
          <p className="text-sm text-[var(--ink-muted)] m-0">
            Personalised skin and hair routines are designed for adults (18+).
          </p>
          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={() => setAdult(true)}>
              I’m 18 or older
            </Button>
            <Button type="button" variant="secondary" onClick={() => setAdult(false)}>
              I’m under 18
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {profile && (
            <Notice>
              You already have an active <strong>{profile.track}</strong> plan.{' '}
              <button
                type="button"
                onClick={() => navigate('/be-bodywise/today')}
                className="underline font-bold cursor-pointer"
              >
                Jump to Today →
              </button>
            </Notice>
          )}

          <h2 className="text-2xl font-extrabold m-0">Choose your track</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="flex flex-col justify-between gap-4">
              <div>
                <Chip tone="green" className="mb-2">
                  Skin
                </Chip>
                <h3 className="text-xl font-extrabold mb-1">Skin clarity &amp; barrier</h3>
                <p className="text-sm text-[var(--ink-muted)] m-0">
                  Acne and marks, dullness and uneven tone, or dryness and sensitivity.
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

            <Card className="flex flex-col justify-between gap-4">
              <div>
                <Chip tone="green" className="mb-2">
                  Hair
                </Chip>
                <h3 className="text-xl font-extrabold mb-1">Hair fall &amp; scalp calm</h3>
                <p className="text-sm text-[var(--ink-muted)] m-0">
                  Hair fall, thinning along the parting, or flaky dandruff.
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

          <Notice tone="warn">
            <strong>PCOS, cycle care, intimate care, or pregnancy?</strong> Those are out of scope
            for self-guided plans — talk to a doctor first.
          </Notice>
        </div>
      )}
    </div>
  );
}
