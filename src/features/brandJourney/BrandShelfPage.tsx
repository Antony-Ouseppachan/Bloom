import { useNavigate } from 'react-router-dom';
import { BRAND_JOURNEY_CONFIGS, type JourneyBrandId } from '@/data/brands/brandConfigs';
import { resolveProductMedia } from '@/data/productMedia';
import { PhysicalProductAdder } from '@/features/brandJourney/PhysicalProductAdder';
import { PrescriptionSection } from '@/features/brandJourney/PrescriptionSection';
import { useBrandStore } from '@/store/useBrandStore';
import { Button, Card, Chip, ProductThumb } from '@/ui';

export function BrandShelfPage({ brandId }: { brandId: JourneyBrandId }) {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  const navigate = useNavigate();
  const slice = useBrandStore((s) => s.brands[brandId]);
  const toggleCatalogOnShelf = useBrandStore((s) => s.toggleCatalogOnShelf);
  const addCustomShelfItem = useBrandStore((s) => s.addCustomShelfItem);
  const removeShelfItem = useBrandStore((s) => s.removeShelfItem);
  const addPrescription = useBrandStore((s) => s.addPrescription);
  const removePrescription = useBrandStore((s) => s.removePrescription);

  const track = slice.profile?.track ?? slice.track ?? cfg.tracks[0].id;
  const trackCatalog = cfg.catalog.filter((p) => p.track === track);
  const ownedIds = new Set(
    slice.shelf.map((i) => i.catalogId).filter((id): id is string => Boolean(id))
  );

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
            const onShelf = ownedIds.has(product.id);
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
        <PhysicalProductAdder
          brandName={cfg.name}
          serialPrefix={cfg.serialPrefix}
          catalog={cfg.catalog}
          ownedCatalogIds={ownedIds}
          onAddCatalogProduct={(productId) => {
            const product = cfg.catalog.find((p) => p.id === productId);
            if (product && !ownedIds.has(product.id)) {
              toggleCatalogOnShelf(brandId, product);
            }
          }}
          onAddUnmatchedBarcode={(label, step) => addCustomShelfItem(brandId, label, step)}
        />

        {slice.shelf.length > 0 && (
          <div className="space-y-2 pt-2">
            {slice.shelf.map((item) => {
              const media = item.catalogId
                ? resolveProductMedia(item.catalogId, item.name)
                : { name: item.name, imageUrl: undefined };
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] bg-[var(--card-muted)] border border-[var(--border)] text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductThumb name={media.name} imageUrl={media.imageUrl} size="xs" />
                    <span className="truncate">
                      <strong>{media.name}</strong> ({item.step})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeShelfItem(brandId, item.id)}
                    className="text-xs font-bold text-[#c92a2a] cursor-pointer min-h-[36px] px-2 shrink-0"
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <PrescriptionSection
        prescriptions={slice.prescriptions ?? []}
        specialistTitle={cfg.specialistName}
        onAdd={(entry) => addPrescription(brandId, entry)}
        onRemove={(id) => removePrescription(brandId, id)}
      />

      <div className="flex justify-end">
        <Button type="button" onClick={() => navigate(`${cfg.basePath}/plan`)}>
          View updated plan
        </Button>
      </div>
    </div>
  );
}
