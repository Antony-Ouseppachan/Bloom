import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, MessageCircle, Send, Sparkles } from 'lucide-react';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip } from '@/ui';

type ChatStage = 'ask-owned' | 'enter-serial' | 'summary';

function getSerialCode(index: number) {
  return `BW-${101 + index}`;
}

export function BwSpecialistPage() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const plan = useBeBodywiseStore((s) => s.plan);
  const profile = useBeBodywiseStore((s) => s.profile);
  const name = useBeBodywiseStore((s) => s.name);
  const toggleCatalogOnShelf = useBeBodywiseStore((s) => s.toggleCatalogOnShelf);

  const [stage, setStage] = useState<ChatStage>('ask-owned');
  const [serialInput, setSerialInput] = useState('');
  const [serialError, setSerialError] = useState<string | null>(null);
  const [verifiedLabels, setVerifiedLabels] = useState<string[]>([]);

  if (!plan || !profile || plan.safetyGate.blocked) {
    return (
      <Card className="max-w-[600px] mx-auto text-center space-y-3">
        <h1 className="text-2xl font-extrabold m-0">Complete your quiz first</h1>
        <Link to="/be-bodywise/start" className="inline-block">
          <Button type="button">Go to Be Bodywise</Button>
        </Link>
      </Card>
    );
  }

  const allOwned = plan.items.every((item) => item.ownedOnShelf);

  const handleVerifySerials = (e: React.FormEvent) => {
    e.preventDefault();
    setSerialError(null);
    const tokens = serialInput
      .split(/[\s,]+/)
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean);

    if (tokens.length === 0) {
      setSerialError('Enter at least one serial number (e.g. BW-101).');
      return;
    }

    const matchAll = tokens.includes('ALL');
    const matched: typeof plan.items = [];

    plan.items.forEach((item, idx) => {
      const code = getSerialCode(idx);
      const idUpper = item.product.id.toUpperCase();
      if (matchAll || tokens.includes(code) || tokens.includes(idUpper)) {
        matched.push(item);
      }
    });

    if (matched.length === 0) {
      setSerialError(
        `No matching product found. Try ${plan.items.map((_, i) => getSerialCode(i)).join(', ')}, or ALL.`
      );
      return;
    }

    const newlyVerified: string[] = [];
    for (const item of matched) {
      if (!item.ownedOnShelf) {
        toggleCatalogOnShelf(item.product);
      }
      newlyVerified.push(item.product.name);
    }

    setVerifiedLabels((prev) => Array.from(new Set([...prev, ...newlyVerified])));
    setSerialInput('');
    setStage('summary');
  };

  return (
    <div className="max-w-[680px] mx-auto space-y-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-full bg-[var(--green-btn)] text-white flex items-center justify-center shrink-0">
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold m-0">Be Bodywise Specialist</h1>
            <p className="text-xs text-[var(--ink-muted)] m-0">
              Routine check &amp; shelf verification
            </p>
          </div>
        </div>
      </div>

      <Card className="p-5 sm:p-6 space-y-5">
        {/* Preset specialist message with recommended product set */}
        <motion.div
          initial={reduced ? undefined : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <div className="rounded-[20px] rounded-tl-md bg-[var(--card-muted)] border border-[var(--border)] p-4 space-y-3">
            <p className="text-sm text-[var(--ink)] m-0 leading-relaxed">
              Hey <strong>{name || 'there'}</strong>, I’ve reviewed your{' '}
              <strong>{profile.track}</strong> check and Week 0 photo. Here’s the preset routine I
              recommend:
            </p>

            <div className="space-y-2">
              {plan.items.map((item, idx) => (
                <div
                  key={item.product.id}
                  className="rounded-[14px] bg-[var(--card)] border border-[var(--border)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[var(--ink)] truncate">
                      {item.product.name}
                    </div>
                    <div className="text-[var(--ink-muted)]">
                      Serial: <code className="font-mono font-bold">{getSerialCode(idx)}</code> ·{' '}
                      {item.schedule}
                    </div>
                  </div>
                  {item.ownedOnShelf ? (
                    <Chip tone="green">
                      <Check className="w-3 h-3 mr-1 inline" aria-hidden="true" />
                      Owned
                    </Chip>
                  ) : (
                    <Chip>{item.product.priceLabel}</Chip>
                  )}
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Specialist Question: Do you own any products? */}
        <div className="rounded-[20px] rounded-tl-md bg-[var(--card-muted)] border border-[var(--border)] p-4 space-y-3">
          <p className="text-sm font-semibold text-[var(--ink)] m-0">
            Do you already own any of these products?
          </p>

          {stage === 'ask-owned' && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => setStage('enter-serial')}>
                Yes, I own some
              </Button>
              <Button type="button" variant="secondary" onClick={() => setStage('summary')}>
                No, I need all of them
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/be-bodywise/today')}
              >
                Skip buying &amp; start routine
              </Button>
            </div>
          )}
        </div>

        {/* Serial Number Verification Step */}
        {stage === 'enter-serial' && (
          <motion.div
            initial={reduced ? undefined : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            <div className="flex justify-end">
              <span className="rounded-[18px] rounded-tr-md bg-[var(--green-btn)] text-white text-sm font-semibold px-4 py-2">
                Yes, I own some
              </span>
            </div>

            <div className="rounded-[20px] rounded-tl-md bg-[var(--card-muted)] border border-[var(--border)] p-4 space-y-3">
              <p className="text-sm text-[var(--ink)] m-0">
                Please enter the <strong>serial number(s)</strong> on your pack to remove them from
                your cart (e.g. <code>BW-101</code>, or tap a code below):
              </p>

              <div className="flex flex-wrap gap-1.5">
                {plan.items.map((item, idx) => {
                  const code = getSerialCode(idx);
                  return (
                    <button
                      key={item.product.id}
                      type="button"
                      onClick={() => setSerialInput((prev) => (prev ? `${prev}, ${code}` : code))}
                      className="px-2.5 py-1 rounded-full text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--green-btn)] transition-colors cursor-pointer"
                    >
                      + {code}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleVerifySerials} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={serialInput}
                  onChange={(e) => setSerialInput(e.target.value)}
                  placeholder="Enter serial e.g. BW-101, BW-102"
                  aria-label="Product serial number"
                  className="flex-1 min-w-[200px] min-h-[44px] rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-sm font-medium text-[var(--ink)] focus:outline-none focus:border-[var(--green-btn)]"
                />
                <Button type="submit">
                  <Send className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Verify &amp; update cart
                </Button>
              </form>

              {serialError && (
                <p className="text-xs font-semibold text-[#c92a2a] m-0">{serialError}</p>
              )}
            </div>
          </motion.div>
        )}

        {/* Processed Summary & Modified Cart / Skip Buying */}
        {stage === 'summary' && (
          <motion.div
            initial={reduced ? undefined : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            <div className="rounded-[20px] rounded-tl-md bg-[var(--green-soft)]/50 border border-[var(--green-btn)]/40 p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--green-btn)] dark:text-[var(--green-light)]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cart &amp; routine updated</span>
              </div>

              {verifiedLabels.length > 0 && (
                <p className="text-sm text-[var(--ink)] m-0">
                  Verified serials for <strong>{verifiedLabels.join(', ')}</strong>.
                </p>
              )}

              {allOwned ? (
                <p className="text-sm font-semibold text-[var(--ink)] m-0">
                  All recommended products already exist on your shelf — your cart total is{' '}
                  <strong>₹0</strong>. You’re ready to start!
                </p>
              ) : (
                <p className="text-sm text-[var(--ink)] m-0">
                  Modified cart total: <strong>₹{plan.cartTotal}</strong>. You can review your
                  updated kit or skip buying and start your routine right away.
                </p>
              )}

              <div className="flex flex-wrap gap-2.5 pt-1">
                {!allOwned && (
                  <Button type="button" onClick={() => navigate('/be-bodywise/plan')}>
                    View plan &amp; cart (₹{plan.cartTotal})
                    <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant={allOwned ? 'primary' : 'secondary'}
                  onClick={() => navigate('/be-bodywise/today')}
                >
                  {allOwned ? 'Start daily routine' : 'Skip buying & start routine'}
                  <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                </Button>
                {!allOwned && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setStage('enter-serial')}
                  >
                    Enter serial number
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </Card>
    </div>
  );
}
