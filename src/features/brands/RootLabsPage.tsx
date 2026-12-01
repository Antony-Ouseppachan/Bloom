import { Link } from 'react-router-dom';
import { Button } from '@/ui';

export function RootLabsPage() {
  return (
    <section
      aria-label="Root Labs curated canvas"
      className="min-h-[72vh] rounded-[28px] border-[1.5px] border-white/15 p-8 flex flex-col justify-between text-[#edf5ef]"
      style={{
        background: 'radial-gradient(circle at 20% 20%, #1e5b3a 0%, #091c12 75%)'
      }}
    >
      <div className="space-y-2">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/20">
          Root Labs · Coming soon
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight m-0">Root Labs</h1>
        <p className="text-base text-[#b9d1c3] m-0">This journey is growing. Check back soon.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link to="/root-labs/start">
          <Button type="button">Start Root Labs journey →</Button>
        </Link>
        <Link to="/">
          <Button type="button" variant="secondary">
            Back to the cube
          </Button>
        </Link>
      </div>
    </section>
  );
}
