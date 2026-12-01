import { Link, useNavigate } from 'react-router-dom';
import { getBrandById } from '@/data';
import { resolveProductMedia } from '@/data/productMedia';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import { Button, Card, Chip, Notice, ProductThumb } from '@/ui';

export function PlanPage() {
  const active = useActiveJourney();
  const addPlanToCart = useJourneyStore((s) => s.addPlanToCart);
  const showToast = useJourneyStore((s) => s.showToast);
  const navigate = useNavigate();

  if (!active.plan) {
    return (
      <Card className="max-w-[600px] mx-auto my-5 text-center space-y-3">
        <h1 className="text-2xl font-extrabold">No plan generated yet</h1>
        <p className="text-[var(--ink-muted)]">
          Answer 4–5 quick questions to get a clear, explainable daily plan.
        </p>
        <Link to="/quiz" className="inline-block">
          <Button type="button">Start goal check</Button>
        </Link>
      </Card>
    );
  }

  if (active.plan.blocked) {
    const brandId = active.profile?.brand ?? 'brands';
    return (
      <Card className="max-w-[640px] mx-auto space-y-4">
        <Chip tone="berry">Safety check</Chip>
        <h1 className="text-3xl font-extrabold">Talk to a doctor first</h1>
        <p className="text-[var(--ink-muted)]">
          Because of what you shared, we didn’t build a product cart. A qualified clinician should
          guide your next step.
        </p>
        <Notice tone="berry">
          <strong>What triggered this check:</strong>
          <ul className="list-disc pl-5 mt-1.5 mb-0">
            {active.plan.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Notice>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={() => showToast('Demo consult request noted. No personal data was collected.')}
          >
            Book a demo doctor consult
          </Button>
          <Link to={`/${brandId}`}>
            <Button type="button" variant="secondary">
              Choose another goal
            </Button>
          </Link>
        </div>
        <p className="text-sm text-[var(--ink-muted)] m-0">
          Sample safety gate for fellowship concept — not medical advice.
        </p>
      </Card>
    );
  }

  const plan = active.plan;
  const brand = getBrandById(plan.brandId);
  const goal = brand?.goals.find((g) => g.id === plan.goalId);
  const total = plan.items.reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="space-y-4">
      <Notice tone="warn">
        <strong>Draft protocol: to be validated by Mosaic doctors.</strong> Sample protocols and
        placeholder prices only — not medical advice.
      </Notice>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Chip tone="green" className="mb-2">
              {active.plan.tier} tier · {brand?.name}
            </Chip>
            <h1 className="text-3xl font-extrabold m-0">Your {goal?.title ?? ''} plan</h1>
          </div>
          <Button
            type="button"
            variant="secondary"
            className="no-print"
            onClick={() => window.print()}
          >
            Print plan
          </Button>
        </div>
        <p className="text-[var(--ink-muted)] m-0">
          <strong>Timeline:</strong> {active.plan.timeline}
        </p>
        <Notice tone="sky">
          <strong>Why this plan?</strong> {active.plan.whyRule}
        </Notice>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {active.plan.items.map((item) => {
          const media = resolveProductMedia(item.id, item.name, item.imageUrl);
          return (
            <Card key={item.id} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <ProductThumb name={media.name} imageUrl={media.imageUrl} size="md" />
                  <h2 className="text-lg font-bold m-0">{media.name}</h2>
                </div>
                <Chip>{item.priceLabel}</Chip>
              </div>
              <p className="text-sm m-0">
                <strong>Why it’s in your plan:</strong>{' '}
                {!active.plan?.blocked
                  ? (active.plan?.reasons[item.id] ?? 'Supports your daily routine.')
                  : ''}
              </p>
              <p className="text-sm text-[var(--ink-muted)] m-0">
                <strong>Schedule:</strong>{' '}
                {!active.plan?.blocked
                  ? (active.plan?.schedule[item.id] ?? 'Daily as directed')
                  : ''}
              </p>
            </Card>
          );
        })}
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-bold m-0">Estimated monthly demo total: ₹{total}</h2>
          <p className="text-sm text-[var(--ink-muted)] m-0">
            Placeholder prices. You can remove items in the demo cart.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={() => {
              addPlanToCart();
              navigate('/cart');
            }}
          >
            Add plan to cart
          </Button>
          <Link to="/journey">
            <Button type="button" variant="secondary">
              Start tracking in Journey
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
