import { Link, useNavigate } from 'react-router-dom';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, Notice } from '@/ui';

export function BwPlanPage() {
  const plan = useBeBodywiseStore((s) => s.plan);
  const profile = useBeBodywiseStore((s) => s.profile);
  const navigate = useNavigate();

  if (!plan || !profile) {
    return (
      <Card className="max-w-[600px] mx-auto text-center space-y-3">
        <h1 className="text-2xl font-extrabold m-0">No Be Bodywise plan yet</h1>
        <p className="text-sm text-[var(--ink-muted)] m-0">
          Complete the quick Skin or Hair quiz to generate your draft protocol.
        </p>
        <Link to="/be-bodywise/start" className="inline-block">
          <Button type="button">Start Be Bodywise quiz</Button>
        </Link>
      </Card>
    );
  }

  if (plan.safetyGate.blocked) {
    return (
      <Card className="max-w-[640px] mx-auto space-y-4">
        <Chip tone="berry">Safety check</Chip>
        <h1 className="text-3xl font-extrabold m-0">Talk to a doctor first</h1>
        <p className="text-[var(--ink-muted)] m-0">
          Because of what you shared, we didn’t assemble a product cart. A qualified clinician
          should guide your next step.
        </p>
        <Notice tone="berry">
          <strong>What triggered this check:</strong>
          <ul className="list-disc pl-5 mt-1 mb-0">
            {plan.safetyGate.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Notice>
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={() => navigate('/be-bodywise/learn')}>
            Read Myth or Fact while you wait
          </Button>
          <Button type="button" variant="secondary" onClick={() => navigate('/be-bodywise/start')}>
            Start over
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Chip tone="green">
            {plan.tier} tier · {profile.track === 'skin' ? 'Skin' : 'Hair'}
          </Chip>
          <Button type="button" variant="secondary" onClick={() => window.print()}>
            Print plan
          </Button>
        </div>
        <h1 className="text-3xl font-extrabold m-0">Your draft routine</h1>
        <p className="text-sm text-[var(--ink-muted)] m-0">
          <strong>Timeline:</strong> {plan.timeline}
        </p>
        <Notice tone="sky">
          <strong>Why this plan?</strong> {plan.whyRule}
        </Notice>
        {plan.warnings.length > 0 && (
          <Notice tone="warn">
            <strong>Gentle note:</strong> {plan.warnings.join(' ')}
          </Notice>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {plan.items.map((item) => (
          <Card key={item.product.id} className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold m-0">{item.product.name}</h2>
              {item.ownedOnShelf ? (
                <Chip tone="green">Owned on shelf</Chip>
              ) : (
                <Chip>{item.product.priceLabel}</Chip>
              )}
            </div>
            <p className="text-sm m-0">
              <strong>Why it’s in your plan:</strong> {item.reason}
            </p>
            <p className="text-xs text-[var(--ink-muted)] m-0">
              <strong>Schedule:</strong> {item.schedule}
            </p>
          </Card>
        ))}
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold m-0">
            Estimated kit total (excluding shelf items): ₹{plan.cartTotal}
          </h2>
          <p className="text-xs text-[var(--ink-muted)] m-0">
            Placeholder prices only. Already own some of these? Mark them on your Shelf.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button type="button" variant="secondary" onClick={() => navigate('/be-bodywise/shelf')}>
            I already own some of these
          </Button>
          <Button type="button" onClick={() => navigate('/be-bodywise/today')}>
            Start daily routine
          </Button>
        </div>
      </Card>
    </div>
  );
}
