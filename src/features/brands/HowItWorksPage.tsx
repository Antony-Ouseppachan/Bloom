import { Link } from 'react-router-dom';
import { ScrollStory } from '@/features/home/ScrollStory';
import { Button } from '@/ui';

export function HowItWorksPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold m-0">How Bloom works</h1>
          <p className="text-[var(--ink-muted)] m-0">
            Pick a goal, show up daily, and see real change over 90 days.
          </p>
        </div>
        <Link to="/">
          <Button type="button" variant="secondary">
            Back to cube
          </Button>
        </Link>
      </div>

      <ScrollStory />
    </div>
  );
}
