import { Button, Card, Chip, PlantIllustration } from '@/ui';

export function App() {
  return (
    <main className="max-w-[1100px] mx-auto px-4 py-8">
      <Card className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-3">
          <Chip tone="green">Pick a goal. Get a plan. Stay consistent. See the change.</Chip>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Building habits <span className="text-[var(--green-btn)]">that show.</span>
          </h1>
          <p className="text-[var(--ink-muted)] max-w-prose">
            Mosaic Journeys scaffold is live. Domain logic, stores, and feature routes are next.
          </p>
          <Button type="button">Get started</Button>
        </div>
        <PlantIllustration stage="sprout" size={140} />
      </Card>
    </main>
  );
}
