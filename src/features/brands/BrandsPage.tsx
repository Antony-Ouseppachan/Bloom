import { Link, useNavigate } from 'react-router-dom';
import { BRANDS, getBrandById } from '@/data';
import type { BrandConfig } from '@/data/schemas';
import { Button, Card, Chip } from '@/ui';

export function BrandsHubPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-extrabold mb-1">Start with your goal</h1>
        <p className="text-[var(--ink-muted)]">
          Every brand leads with what you want to change — not a wall of bottles.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {BRANDS.map((b) => (
          <Card key={b.id} className="flex flex-col justify-between">
            <div>
              <div className="h-1.5 w-12 rounded-full mb-3" style={{ backgroundColor: b.accent }} />
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <Chip style={{ borderColor: b.accent }}>{b.name}</Chip>
                {b.comingSoon && <Chip>Coming soon</Chip>}
              </div>
              <h2 className="text-xl font-extrabold mt-2 mb-1">{b.leadGoal}</h2>
              <p className="text-sm text-[var(--ink-muted)] mb-4">{b.tagline}</p>
            </div>
            <Link to={`/${b.id}`}>
              <Button type="button" variant={b.comingSoon ? 'secondary' : 'primary'} fullWidth>
                {b.comingSoon ? 'Preview Root Labs' : `Explore ${b.name} goals`}
              </Button>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function BrandDetailPage({ brandId }: { brandId: BrandConfig['id'] }) {
  const brand = getBrandById(brandId);
  const navigate = useNavigate();

  if (!brand) return <BrandsHubPage />;

  if (brand.comingSoon) {
    return (
      <Card className="max-w-[620px] mx-auto my-5 text-center space-y-3">
        <div
          className="h-1.5 w-12 rounded-full mx-auto"
          style={{ backgroundColor: brand.accent }}
        />
        <Chip>Coming soon</Chip>
        <h1 className="text-3xl font-extrabold">{brand.name}</h1>
        <p className="text-[var(--ink-muted)]">{brand.tagline}</p>
        <Link to="/brands" className="inline-block">
          <Button type="button" variant="secondary">
            Back to all brands
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="h-1.5 w-12 rounded-full mb-3" style={{ backgroundColor: brand.accent }} />
        <Chip style={{ borderColor: brand.accent }} className="mb-2.5">
          {brand.name}
        </Chip>
        <h1 className="text-3xl font-extrabold mb-1">Pick your {brand.name} goal</h1>
        <p className="text-[var(--ink-muted)] m-0">{brand.tagline}</p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {brand.goals.map((g) => (
          <Card key={g.id} className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="text-lg font-bold">{g.title}</h2>
                {g.sensitive && <Chip tone="warn">Doctor-first</Chip>}
              </div>
              <p className="text-sm text-[var(--ink-muted)] mb-4">{g.desc}</p>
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
