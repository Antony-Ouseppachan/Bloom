import { useState, type FormEvent } from 'react';
import { BW_CATALOG } from '@/data/beBodywise';
import { resolveProductMedia } from '@/data/productMedia';
import type { BwProduct } from '@/data/beBodywise/schemas';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, Notice, ProductThumb } from '@/ui';

export function BwShelfPage() {
  const track = useBeBodywiseStore((s) => s.track) ?? 'skin';
  const shelf = useBeBodywiseStore((s) => s.shelf);
  const toggleCatalogOnShelf = useBeBodywiseStore((s) => s.toggleCatalogOnShelf);
  const addCustomShelfItem = useBeBodywiseStore((s) => s.addCustomShelfItem);
  const removeShelfItem = useBeBodywiseStore((s) => s.removeShelfItem);

  const [customName, setCustomName] = useState('');
  const [customStep, setCustomStep] = useState<BwProduct['step']>('cleanse');

  const trackProducts = BW_CATALOG.filter((p) => p.track === track);
  const ownedIds = new Set(shelf.map((s) => s.catalogId).filter(Boolean));

  const handleAddCustom = (e: FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    addCustomShelfItem(customName, customStep);
    setCustomName('');
  };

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
        <h2 className="text-lg font-extrabold m-0">Add another offline product you own</h2>
        <form onSubmit={handleAddCustom} className="flex flex-wrap gap-2.5 items-end">
          <label className="flex-1 min-w-[180px] flex flex-col gap-1">
            <span className="text-xs font-bold">Product name</span>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g. My gentle face wash"
              className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold">Routine step</span>
            <select
              value={customStep}
              onChange={(e) => setCustomStep(e.target.value as BwProduct['step'])}
              className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)]"
            >
              <option value="cleanse">Cleanse</option>
              <option value="treat">Treat</option>
              <option value="nourish">Nourish / Moisturise</option>
              <option value="protect">Protect / SPF</option>
            </select>
          </label>
          <Button type="submit">Add to shelf</Button>
        </form>

        {shelf.length > 0 ? (
          <div className="space-y-2 pt-2">
            {shelf.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] bg-[var(--card-muted)] text-sm"
              >
                <span>
                  <strong>{item.name}</strong> ({item.step})
                </span>
                <button
                  type="button"
                  onClick={() => removeShelfItem(item.id)}
                  className="text-xs font-bold underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <Notice>No items on your shelf yet.</Notice>
        )}
      </Card>
    </div>
  );
}
