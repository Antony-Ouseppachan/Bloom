import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, Send, Sparkles } from 'lucide-react';
import { resolveProductMedia } from '@/data/productMedia';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, ProductThumb } from '@/ui';

type ChatStage = 'intro' | 'ask-owned' | 'enter-serial' | 'summary';

function getSerialCode(index: number) {
  return `BW-${101 + index}`;
}

function TypingBubble() {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? undefined : { opacity: 0, y: 6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduced ? undefined : { opacity: 0, scale: 0.94 }}
      className="flex items-end gap-2"
      aria-label="Specialist is typing"
    >
      <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
        BB
      </span>
      <div className="rounded-[18px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3 flex items-center gap-1.5">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            className="w-2 h-2 rounded-full bg-[var(--ink-muted)]"
            animate={reduced ? undefined : { y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
            transition={{
              duration: 0.85,
              repeat: Infinity,
              delay: dot * 0.15,
              ease: 'easeInOut'
            }}
          />
        ))}
      </div>
    </motion.div>
  );
}

export function BwSpecialistPage() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const plan = useBeBodywiseStore((s) => s.plan);
  const profile = useBeBodywiseStore((s) => s.profile);
  const name = useBeBodywiseStore((s) => s.name);
  const prescriptions = useBeBodywiseStore((s) => s.prescriptions ?? []);
  const toggleCatalogOnShelf = useBeBodywiseStore((s) => s.toggleCatalogOnShelf);

  const [stage, setStage] = useState<ChatStage>('intro');
  const [isTyping, setIsTyping] = useState<boolean>(!reduced);
  const [userChoice, setUserChoice] = useState<'own-some' | 'need-all' | null>(null);
  const [serialInput, setSerialInput] = useState('');
  const [serialError, setSerialError] = useState<string | null>(null);
  const [verifiedLabels, setVerifiedLabels] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [customMessages, setCustomMessages] = useState<
    { id: string; sender: 'user' | 'specialist'; text: string }[]
  >([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (stage !== 'intro') return;
    if (reduced) {
      setIsTyping(false);
      setStage('ask-owned');
      return;
    }
    const timer = window.setTimeout(() => {
      setIsTyping(false);
      setStage('ask-owned');
    }, 550);
    return () => window.clearTimeout(timer);
  }, [stage, reduced]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' });
  }, [stage, isTyping, verifiedLabels.length, customMessages.length, reduced]);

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

  const triggerSpecialistReply = (nextStage: ChatStage, delayMs = 450) => {
    if (reduced) {
      setIsTyping(false);
      setStage(nextStage);
      return;
    }
    setIsTyping(true);
    window.setTimeout(() => {
      setIsTyping(false);
      setStage(nextStage);
    }, delayMs);
  };

  const handleChooseOwnSome = () => {
    setUserChoice('own-some');
    triggerSpecialistReply('enter-serial', 420);
  };

  const handleChooseNeedAll = () => {
    setUserChoice('need-all');
    triggerSpecialistReply('summary', 420);
  };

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
    triggerSpecialistReply('summary', 450);
  };

  const handleSendCustomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;
    const userId = `u-${Date.now()}`;
    setCustomMessages((prev) => [...prev, { id: userId, sender: 'user', text: trimmed }]);
    setCustomInput('');

    const lower = trimmed.toLowerCase();
    let reply = `Got it — I’ve noted “${trimmed}” on your ${profile.track} protocol.`;
    if (lower.includes('price') || lower.includes('cost') || lower.includes('cart')) {
      const remaining = plan.items.filter((i) => !i.ownedOnShelf).length;
      reply = `Your current cart total is ₹${plan.cartTotal} across ${remaining} item(s).`;
    } else if (
      lower.includes('routine') ||
      lower.includes('how') ||
      lower.includes('schedule') ||
      lower.includes('use')
    ) {
      reply = `Your routine has ${plan.items.length} steps: ${plan.items
        .map((i) => `${i.product.name} (${i.schedule})`)
        .join(', ')}.`;
    } else if (lower.includes('serial') || lower.includes('own')) {
      reply =
        'Tap “Yes, I own some” or “Enter serial number” to verify packs like BW-101 and update your cart.';
    }

    const botId = `b-${Date.now() + 1}`;
    if (reduced) {
      setCustomMessages((prev) => [...prev, { id: botId, sender: 'specialist', text: reply }]);
      return;
    }
    setIsTyping(true);
    window.setTimeout(() => {
      setIsTyping(false);
      setCustomMessages((prev) => [...prev, { id: botId, sender: 'specialist', text: reply }]);
    }, 380);
  };

  return (
    <div className="max-w-[720px] mx-auto h-[calc(100dvh-112px)] min-h-[460px] max-h-[820px] flex flex-col">
      <Card className="p-0 overflow-hidden flex flex-col flex-1 min-h-0">
        {/* Chat Top Bar */}
        <header className="shrink-0 px-5 py-3 border-b border-[var(--border)] bg-[var(--card-muted)]/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="w-10 h-10 rounded-full bg-[var(--green-btn)] text-white text-xs font-extrabold flex items-center justify-center">
                BB
              </span>
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22c55e] border-2 border-[var(--card)]"
              />
            </div>
            <div>
              <h1 className="text-base font-extrabold m-0 leading-tight">Be Bodywise Specialist</h1>
              <p className="text-xs text-[var(--ink-muted)] m-0">
                {isTyping ? 'typing...' : 'Online · Routine & shelf check'}
              </p>
            </div>
          </div>
        </header>

        {/* Chat Thread */}
        <div
          className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[var(--card)]"
          aria-live="polite"
        >
          {/* Message 1: Preset product set */}
          <motion.div
            initial={reduced ? undefined : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="flex items-end gap-2"
          >
            <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
              BB
            </span>
            <div className="max-w-[88%] rounded-[20px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] p-4 space-y-3">
              <p className="text-sm text-[var(--ink)] m-0 leading-relaxed">
                Hey <strong>{name || 'there'}</strong>, I’ve reviewed your{' '}
                <strong>{profile.track}</strong> check and Week 0 photo
                {profile.answers.additionalInfo?.trim()
                  ? ` (and noted: “${profile.answers.additionalInfo.trim()}”)`
                  : ''}
                {prescriptions.length > 0
                  ? ` I also see your doctor prescription(s): ${prescriptions.map((p) => p.medication).join(', ')}.`
                  : ''}
                . Here’s the preset routine I recommend:
              </p>

              <div className="space-y-2">
                {plan.items.map((item, idx) => {
                  const media = resolveProductMedia(
                    item.product.id,
                    item.product.name,
                    item.product.imageUrl
                  );
                  return (
                    <div
                      key={item.product.id}
                      className="rounded-[14px] bg-[var(--card)] border border-[var(--border)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ProductThumb name={media.name} imageUrl={media.imageUrl} size="sm" />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[var(--ink)] truncate">
                            {media.name}
                          </div>
                          <div className="text-[var(--ink-muted)]">
                            Serial:{' '}
                            <code className="font-mono font-bold">{getSerialCode(idx)}</code> ·{' '}
                            {item.schedule}
                          </div>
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
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Message 2: Ask if user owns any products */}
          {stage !== 'intro' && (
            <motion.div
              initial={reduced ? undefined : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className="flex items-end gap-2"
            >
              <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                BB
              </span>
              <div className="max-w-[85%] rounded-[20px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3">
                <p className="text-sm font-semibold text-[var(--ink)] m-0">
                  Do you already own any of these products?
                </p>
              </div>
            </motion.div>
          )}

          {/* User bubble */}
          {userChoice && (
            <motion.div
              initial={reduced ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="flex justify-end"
            >
              <span className="rounded-[20px] rounded-br-sm bg-[var(--green-btn)] text-white text-sm font-semibold px-4 py-2.5 shadow-sm">
                {userChoice === 'own-some' ? 'Yes, I own some' : 'No, I need all of them'}
              </span>
            </motion.div>
          )}

          {/* Message 3: Ask for serial numbers */}
          {(stage === 'enter-serial' || (stage === 'summary' && verifiedLabels.length > 0)) && (
            <motion.div
              initial={reduced ? undefined : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-end gap-2"
            >
              <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                BB
              </span>
              <div className="max-w-[85%] rounded-[20px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3">
                <p className="text-sm text-[var(--ink)] m-0">
                  Enter the <strong>serial number(s)</strong> on your pack (e.g. <code>BW-101</code>
                  ) and I’ll remove them from your cart.
                </p>
              </div>
            </motion.div>
          )}

          {/* User verified serials bubble */}
          {verifiedLabels.length > 0 && (
            <motion.div
              initial={reduced ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="flex justify-end"
            >
              <span className="rounded-[20px] rounded-br-sm bg-[var(--green-btn)] text-white text-sm font-semibold px-4 py-2.5 shadow-sm">
                Verified: {verifiedLabels.join(', ')}
              </span>
            </motion.div>
          )}

          {/* Message 4: Processed cart summary */}
          {stage === 'summary' && !isTyping && (
            <motion.div
              initial={reduced ? undefined : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-end gap-2"
            >
              <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                BB
              </span>
              <div className="max-w-[88%] rounded-[20px] rounded-bl-sm bg-[var(--green-soft)]/55 border border-[var(--green-btn)]/40 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--green-btn)] dark:text-[var(--green-light)]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cart &amp; routine updated</span>
                </div>
                {userChoice === 'need-all' ? (
                  <p className="text-sm text-[var(--ink)] m-0">
                    Got it — your full routine kit is ready (<strong>₹{plan.cartTotal}</strong>).
                  </p>
                ) : allOwned ? (
                  <p className="text-sm font-semibold text-[var(--ink)] m-0">
                    All recommended products already exist on your shelf — your cart total is{' '}
                    <strong>₹0</strong>. You’re ready to start!
                  </p>
                ) : (
                  <p className="text-sm text-[var(--ink)] m-0">
                    Modified cart total: <strong>₹{plan.cartTotal}</strong>. Review your kit or skip
                    buying and start your routine right away.
                  </p>
                )}
              </div>
            </motion.div>
          )}

          {customMessages.map((msg) =>
            msg.sender === 'user' ? (
              <motion.div
                key={msg.id}
                initial={reduced ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="flex justify-end"
              >
                <span className="max-w-[82%] rounded-[20px] rounded-br-sm bg-[var(--green-btn)] text-white text-sm font-medium px-4 py-2.5 shadow-sm">
                  {msg.text}
                </span>
              </motion.div>
            ) : (
              <motion.div
                key={msg.id}
                initial={reduced ? undefined : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-end gap-2"
              >
                <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                  BB
                </span>
                <div className="max-w-[85%] rounded-[20px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3">
                  <p className="text-sm text-[var(--ink)] m-0">{msg.text}</p>
                </div>
              </motion.div>
            )
          )}

          <AnimatePresence>{isTyping && <TypingBubble />}</AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {/* Bottom Interactive Composer / Quick Replies */}
        <footer className="shrink-0 px-4 sm:px-5 py-3.5 border-t border-[var(--border)] bg-[var(--card-muted)]/50 space-y-2.5">
          {stage === 'ask-owned' && !isTyping && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={handleChooseOwnSome}>
                Yes, I own some
              </Button>
              <Button type="button" variant="secondary" onClick={handleChooseNeedAll}>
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

          {stage === 'enter-serial' && !isTyping && (
            <div className="space-y-2.5">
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
          )}

          {stage === 'summary' && !isTyping && (
            <div className="flex flex-wrap gap-2.5">
              {userChoice === 'need-all' ? (
                <Button type="button" onClick={() => navigate('/be-bodywise/plan')}>
                  View plan &amp; cart (₹{plan.cartTotal})
                  <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                </Button>
              ) : (
                <>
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
                </>
              )}
            </div>
          )}
          {stage !== 'enter-serial' && (
            <form onSubmit={handleSendCustomMessage} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Ask the specialist or type a custom message..."
                aria-label="Message specialist"
                maxLength={240}
                className="flex-1 min-h-[42px] rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--green-btn)]"
              />
              <Button type="submit" disabled={!customInput.trim()}>
                <Send className="w-4 h-4" aria-hidden="true" />
                <span className="sr-only">Send message</span>
              </Button>
            </form>
          )}
        </footer>
      </Card>
    </div>
  );
}
