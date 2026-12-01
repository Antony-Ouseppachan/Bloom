import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BRAND_JOURNEY_CONFIGS,
  type BrandProduct,
  type JourneyBrandId
} from '@/data/brands/brandConfigs';
import { resolveProductMedia } from '@/data/productMedia';
import { useBrandStore } from '@/store/useBrandStore';
import { Button, Card, Chip, ProductThumb } from '@/ui';

export function BrandShelfPage({ brandId }: { brandId: JourneyBrandId }) {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  const navigate = useNavigate();
  const slice = useBrandStore((s) => s.brands[brandId]);
  const toggleCatalogOnShelf = useBrandStore((s) => s.toggleCatalogOnShelf);
  const addCustomShelfItem = useBrandStore((s) => s.addCustomShelfItem);
  const removeShelfItem = useBrandStore((s) => s.removeShelfItem);

  const [customName, setCustomName] = useState('');
  const [customStep, setCustomStep] = useState<BrandProduct['step']>('cleanse');

  const track = slice.profile?.track ?? slice.track ?? cfg.tracks[0].id;
  const trackCatalog = cfg.catalog.filter((p) => p.track === track);

  const handleAddCustom = (e: FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    addCustomShelfItem(brandId, customName, customStep);
    setCustomName('');
  };

  return (
    <div className="space-y-4 max-w-[780px] mx-auto">
      <Card className="space-y-3">
        <Chip tone="green">Your shelf</Chip>
        <h1 className="text-2xl font-extrabold m-0">What you already own</h1>
        <p className="text-sm text-[var(--ink-muted)] m-0">
          Mark products you already have at home so your plan updates automatically.
        </p>

        <div className="grid gap-3 sm:grid-cols-2 pt-2">
          {trackCatalog.map((product) => {
            const onShelf = slice.shelf.some((i) => i.catalogId === product.id);
            const media = resolveProductMedia(product.id, product.name, product.imageUrl);
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => toggleCatalogOnShelf(brandId, product)}
                className={`text-left rounded-[16px] p-4 border-2 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                  onShelf
                    ? 'border-[var(--green)] bg-[var(--green-soft)]'
                    : 'border-[var(--border)] bg-[var(--card)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ProductThumb name={media.name} imageUrl={media.imageUrl} size="sm" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{media.name}</div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      {product.step} · {product.priceLabel}
                    </div>
                  </div>
                </div>
                <Chip tone={onShelf ? 'green' : 'default'}>{onShelf ? 'On shelf' : 'Add'}</Chip>
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-extrabold m-0">Add another product you own</h2>
        <form onSubmit={handleAddCustom} className="flex flex-wrap gap-2.5 items-end">
          <label className="flex-1 min-w-[200px] flex flex-col gap-1 text-xs font-bold">
            <span>Product name</span>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g. Existing daily cleanser"
              className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>Step</span>
            <select
              value={customStep}
              onChange={(e) => setCustomStep(e.target.value as BrandProduct['step'])}
              className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] text-sm"
            >
              <option value="cleanse">Cleanse</option>
              <option value="treat">Treat</option>
              <option value="protect">Protect</option>
              <option value="nourish">Nourish</option>
            </select>
          </label>
          <Button type="submit">Add to shelf</Button>
        </form>

        {slice.shelf.length > 0 && (
          <div className="space-y-2 pt-2">
            {slice.shelf.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] bg-[var(--card-muted)] border border-[var(--border)] text-sm"
              >
                <span>
                  <strong>{item.name}</strong> ({item.step})
                </span>
                <button
                  type="button"
                  onClick={() => removeShelfItem(brandId, item.id)}
                  className="text-xs font-bold text-[#c92a2a] cursor-pointer min-h-[36px] px-2"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => navigate(`${cfg.basePath}/plan`)}>
          Back to updated plan
        </Button>
        <Button type="button" variant="secondary" onClick={() => navigate(`${cfg.basePath}/today`)}>
          Go to Today’s routine
        </Button>
      </div>
    </div>
  );
}
