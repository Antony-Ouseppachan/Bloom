import { BW_CATALOG } from '@/data/beBodywise';
import { resolveProductMedia } from '@/data/productMedia';
import { PhysicalProductAdder } from '@/features/brandJourney/PhysicalProductAdder';
import { PrescriptionSection } from '@/features/brandJourney/PrescriptionSection';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Card, Chip, Notice, ProductThumb } from '@/ui';

export function BwShelfPage() {
  const track = useBeBodywiseStore((s) => s.track) ?? 'skin';
  const shelf = useBeBodywiseStore((s) => s.shelf);
  const toggleCatalogOnShelf = useBeBodywiseStore((s) => s.toggleCatalogOnShelf);
  const addCustomShelfItem = useBeBodywiseStore((s) => s.addCustomShelfItem);
  const removeShelfItem = useBeBodywiseStore((s) => s.removeShelfItem);
  const prescriptions = useBeBodywiseStore((s) => s.prescriptions ?? []);
  const addPrescription = useBeBodywiseStore((s) => s.addPrescription);
  const removePrescription = useBeBodywiseStore((s) => s.removePrescription);

  const trackProducts = BW_CATALOG.filter((p) => p.track === track);
  const ownedIds = new Set(shelf.map((s) => s.catalogId).filter((id): id is string => Boolean(id)));

  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <h1 className="text-2xl font-extrabold m-0">I already own some of these</h1>
        <p className="text-sm text-[var(--ink-muted)] m-0">
          Check off steps you already have at home. Your plan updates automatically so you never
          stack duplicates or buy what you don’t need.
        </p>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {trackProducts.map((product) => {
          const owned = ownedIds.has(product.id);
          const media = resolveProductMedia(product.id, product.name, product.imageUrl);
          return (
            <button
              key={product.id}
              type="button"
              onClick={() => toggleCatalogOnShelf(product)}
              className={`text-left p-4 rounded-[18px] border-2 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                owned
                  ? 'border-[var(--green)] bg-[var(--green-soft)]'
                  : 'border-[var(--border)] bg-[var(--card)]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <ProductThumb name={media.name} imageUrl={media.imageUrl} size="sm" />
                <div className="min-w-0">
                  <div className="font-bold truncate">{media.name}</div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    Step: {product.step} · {product.priceLabel}
                  </div>
                </div>
              </div>
              <Chip tone={owned ? 'green' : 'default'}>{owned ? 'On my shelf' : 'Add'}</Chip>
            </button>
          );
        })}
      </div>

      <Card className="space-y-3">
        <PhysicalProductAdder
          brandName="Be Bodywise"
          serialPrefix="BW"
          catalog={BW_CATALOG}
          ownedCatalogIds={ownedIds}
          onAddCatalogProduct={(productId) => {
            const product = BW_CATALOG.find((p) => p.id === productId);
            if (product && !ownedIds.has(product.id)) {
              toggleCatalogOnShelf(product);
            }
          }}
          onAddUnmatchedBarcode={(label, step) => addCustomShelfItem(label, step)}
        />

        {shelf.length > 0 ? (
          <div className="space-y-2 pt-2">
            {shelf.map((item) => {
              const media = item.catalogId
                ? resolveProductMedia(item.catalogId, item.name)
                : { name: item.name, imageUrl: undefined };
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] bg-[var(--card-muted)] text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductThumb name={media.name} imageUrl={media.imageUrl} size="xs" />
                    <span className="truncate">
                      <strong>{media.name}</strong> ({item.step})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeShelfItem(item.id)}
                    className="text-xs font-bold underline cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <Notice>No items on your shelf yet.</Notice>
        )}
      </Card>

      <PrescriptionSection
        prescriptions={prescriptions}
        specialistTitle="Be Bodywise specialist"
        onAdd={(entry) => addPrescription(entry)}
        onRemove={removePrescription}
      />
    </div>
  );
}
