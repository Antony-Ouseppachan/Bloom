import { Link, useNavigate } from 'react-router-dom';
import { getBrandById } from '@/data';
import type { BrandConfig } from '@/data/schemas';
import { BrandCardMotif, Button, Card, Chip } from '@/ui';

export function BrandDetailPage({ brandId }: { brandId: BrandConfig['id'] }) {
  const brand = getBrandById(brandId);
  const navigate = useNavigate();

  if (!brand) return null;

  if (brand.comingSoon) {
    return (
      <div className="max-w-[620px] mx-auto my-6">
        <Card className="text-center space-y-4 overflow-hidden">
          <div className="flex justify-center">
            <BrandCardMotif brandId={brand.id} accent={brand.accent} />
          </div>
          <Chip>Coming soon</Chip>
          <h1 className="text-3xl font-extrabold m-0">{brand.name}</h1>
          <p className="text-lg text-[var(--ink-muted)] m-0">
            This journey is growing. Check back soon.
          </p>
          <div className="pt-2">
            <Link to="/">
              <Button type="button" variant="secondary">
                Back to the cube
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section
        className="rounded-[24px] p-6 sm:p-8 text-white relative overflow-hidden border-2 border-white/15"
        style={{
          background: `linear-gradient(135deg, ${brand.accent} 0%, #0f2a1b 100%)`
        }}
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/15 border border-white/25">
              {brand.name}
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold m-0">Choose your goal</h1>
            <p className="text-white/85 m-0">{brand.tagline}</p>
          </div>
          <BrandCardMotif brandId={brand.id} accent="#ffffff" />
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {brand.goals.map((g) => (
          <Card key={g.id} className="flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="text-xl font-extrabold m-0">{g.title}</h2>
                {g.sensitive && <Chip tone="warn">Doctor-first</Chip>}
              </div>
              <p className="text-sm text-[var(--ink-muted)] m-0">{g.desc}</p>
            </div>
            <Button
              type="button"
              fullWidth
              onClick={() => navigate(`/quiz?brand=${brand.id}&goal=${g.id}`)}
            >
              Start this journey
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
