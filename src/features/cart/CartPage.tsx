import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { resolveProductMedia } from '@/data/productMedia';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import { Button, Card, Notice, ProductThumb } from '@/ui';

export function CartPage() {
  const active = useActiveJourney();
  const removeFromCart = useJourneyStore((s) => s.removeFromCart);
  const clearCart = useJourneyStore((s) => s.clearCart);
  const navigate = useNavigate();

  const total = active.cart.reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="max-w-[680px] mx-auto space-y-4">
      <Notice tone="warn">
        <strong>Demo cart only.</strong> No payments, no real checkout, and placeholder prices only.
      </Notice>

      <Card className="space-y-4">
        <h1 className="text-3xl font-extrabold m-0">Your plan cart</h1>

        {active.cart.length === 0 ? (
          <div className="space-y-3">
            <p className="text-[var(--ink-muted)] m-0">
              Your demo cart is empty. Generate a plan first and tap “Add plan to cart”.
            </p>
            <Link to="/plan" className="inline-block">
              <Button type="button">View my plan</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2.5">
              {active.cart.map((item, idx) => {
                const media = resolveProductMedia(item.id, item.name, item.imageUrl);
                return (
                  <motion.div
                    key={`${item.id}-${idx}`}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Card
                      muted
                      compact
                      className="flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <ProductThumb name={media.name} imageUrl={media.imageUrl} size="sm" />
                        <div>
                          <div className="font-bold">{media.name}</div>
                          <div className="text-sm text-[var(--ink-muted)]">{item.priceLabel}</div>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => removeFromCart(idx)}
                        className="min-h-[44px] py-2 px-3.5"
                      >
                        Remove
                      </Button>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-[var(--border)]">
              <strong className="text-lg">Demo Total: ₹{total}</strong>
              <Button
                type="button"
                onClick={() => {
                  clearCart();
                  navigate('/journey');
                }}
              >
                Complete demo order
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
