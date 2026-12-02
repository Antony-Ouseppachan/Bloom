import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, Headset, ImagePlus, Loader2, Send, Sparkles } from 'lucide-react';
import { BRAND_JOURNEY_CONFIGS, type JourneyBrandId } from '@/data/brands/brandConfigs';
import { resolveProductMedia } from '@/data/productMedia';
import { useBrandStore } from '@/store/useBrandStore';
import { Button, Card, Chip, ProductThumb } from '@/ui';

type ChatStage = 'intro' | 'ask-owned' | 'enter-serial' | 'summary';

function TypingBubble({ initials }: { initials: string }) {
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
        {initials}
      </span>
      <div className="rounded-[18px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3 flex items-center gap-1.5">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            className="w-2 h-2 rounded-full bg-[var(--ink-muted)]"
            animate={reduced ? undefined : { y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.85, repeat: Infinity, delay: dot * 0.15, ease: 'easeInOut' }}
          />
        ))}
      </div>
    </motion.div>
  );
}

export function BrandSpecialistPage({ brandId }: { brandId: JourneyBrandId }) {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const slice = useBrandStore((s) => s.brands[brandId]);
  const toggleCatalogOnShelf = useBrandStore((s) => s.toggleCatalogOnShelf);

  const [stage, setStage] = useState<ChatStage>('intro');
  const [isTyping, setIsTyping] = useState<boolean>(!reduced);
  const [userChoice, setUserChoice] = useState<'own-some' | 'need-all' | null>(null);
  const [serialInput, setSerialInput] = useState('');
  const [serialError, setSerialError] = useState<string | null>(null);
  const [verifiedLabels, setVerifiedLabels] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [humanStatus, setHumanStatus] = useState<'none' | 'connecting' | 'busy'>('none');
  const [customMessages, setCustomMessages] = useState<
    { id: string; sender: 'user' | 'specialist'; text: string; imageUrl?: string }[]
  >([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const blobUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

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
    }, 500);
    return () => window.clearTimeout(timer);
  }, [stage, reduced]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' });
  }, [stage, isTyping, verifiedLabels.length, customMessages.length, reduced]);

  const plan = slice.plan;
  const profile = slice.profile;
  if (!plan || !profile || plan.safetyGate.blocked) {
    return (
      <Card className="max-w-[600px] mx-auto text-center space-y-3">
        <h1 className="text-2xl font-extrabold m-0">Complete your quiz first</h1>
        <Link to={`${cfg.basePath}/start`} className="inline-block">
          <Button type="button">Go to {cfg.name}</Button>
        </Link>
      </Card>
    );
  }

  const getSerialCode = (idx: number) => `${cfg.serialPrefix}-${101 + idx}`;
  const allOwned = plan.items.every((item) => item.ownedOnShelf);

  const triggerReply = (next: ChatStage, ms = 420) => {
    if (reduced) {
      setIsTyping(false);
      setStage(next);
      return;
    }
    setIsTyping(true);
    window.setTimeout(() => {
      setIsTyping(false);
      setStage(next);
    }, ms);
  };

  const handleVerifySerials = (e: React.FormEvent) => {
    e.preventDefault();
    setSerialError(null);
    const tokens = serialInput
      .split(/[\s,]+/)
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean);
    if (tokens.length === 0) {
      setSerialError(`Enter at least one serial number (e.g. ${getSerialCode(0)}).`);
      return;
    }
    const matchAll = tokens.includes('ALL');
    const matched = plan.items.filter((item, idx) => {
      const code = getSerialCode(idx);
      return matchAll || tokens.includes(code) || tokens.includes(item.product.id.toUpperCase());
    });
    if (matched.length === 0) {
      setSerialError(
        `No matching product found. Try ${plan.items.map((_, i) => getSerialCode(i)).join(', ')}, or ALL.`
      );
      return;
    }
    const newlyVerified: string[] = [];
    for (const item of matched) {
      if (!item.ownedOnShelf) toggleCatalogOnShelf(brandId, item.product);
      newlyVerified.push(item.product.name);
    }
    setVerifiedLabels((prev) => Array.from(new Set([...prev, ...newlyVerified])));
    setSerialInput('');
    triggerReply('summary', 450);
  };

  const handleConnectHuman = () => {
    if (humanStatus === 'connecting' || isTyping) return;
    setCustomMessages((prev) => [
      ...prev,
      { id: `u-human-${Date.now()}`, sender: 'user', text: 'Connect me with a human representative' }
    ]);
    setHumanStatus('connecting');
    setIsTyping(true);

    const busyReply =
      brandId === 'little-joys'
        ? "All specialists are busy right now. Please try again in a little while, or keep chatting here for instant guidance on your child's routine and pediatrician notes."
        : 'All specialists are busy right now. Please try again in a little while, or keep chatting here for instant guidance on your routine and prescriptions.';

    window.setTimeout(() => {
      setHumanStatus('busy');
      setCustomMessages((prev) => [
        ...prev,
        { id: `b-human-${Date.now()}`, sender: 'specialist', text: busyReply }
      ]);
      setIsTyping(false);
    }, 2000);
  };

  const sendCustom = (text: string, imageUrl?: string) => {
    const trimmed = text.trim();
    if ((!trimmed && !imageUrl) || isTyping) return;
    if (!imageUrl && /\b(human|representative|agent|real person)\b/i.test(trimmed)) {
      setCustomInput('');
      handleConnectHuman();
      return;
    }
    setCustomMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed || 'Shared a photo', imageUrl }
    ]);
    setCustomInput('');
    const reply = imageUrl
      ? brandId === 'little-joys'
        ? `Thanks for sharing that photo! I've noted it alongside your child's ${cfg.name} plan—if it's a product label or pediatrician note, you can also log it on your Shelf.`
        : `Thanks for sharing that photo! I've noted it on your ${cfg.name} protocol—if it's a prescription or product label, you can also log it on your Shelf.`
      : `Got it — I’ve noted “${trimmed}” on your ${cfg.name} protocol.`;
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

  const handleSendCustomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    sendCustom(customInput);
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.push(url);
    sendCustom(customInput, url);
    e.target.value = '';
  };

  return (
    <div className="max-w-[720px] mx-auto h-[calc(100dvh-112px)] min-h-[460px] max-h-[820px] flex flex-col">
      <Card className="p-0 overflow-hidden flex flex-col flex-1 min-h-0">
        <header className="shrink-0 px-5 py-3 border-b border-[var(--border)] bg-[var(--card-muted)]/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="w-10 h-10 rounded-full bg-[var(--green-btn)] text-white text-xs font-extrabold flex items-center justify-center">
                {cfg.specialistInitials}
              </span>
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22c55e] border-2 border-[var(--card)]"
              />
            </div>
            <div>
              <h1 className="text-base font-extrabold m-0 leading-tight">{cfg.specialistName}</h1>
              <p className="text-xs text-[var(--ink-muted)] m-0">
                {humanStatus === 'connecting'
                  ? 'Connecting to representative…'
                  : isTyping
                    ? 'typing...'
                    : brandId === 'little-joys'
                      ? 'Online · Parent & child guide'
                      : 'Online · Routine & shelf check'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={humanStatus === 'connecting'}
            onClick={handleConnectHuman}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--green-btn)]/40 bg-[var(--green-soft)] hover:border-[var(--green-btn)] disabled:opacity-50 text-[var(--green-btn)] text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <Headset className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Talk to a human</span>
          </button>
        </header>

        <div
          className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[var(--card)]"
          aria-live="polite"
        >
          <div className="flex items-end gap-2">
            <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
              {cfg.specialistInitials}
            </span>
            <div className="max-w-[88%] rounded-[20px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] p-4 space-y-3">
              <p className="text-sm text-[var(--ink)] m-0 leading-relaxed">
                {brandId === 'little-joys' ? (
                  <>
                    Hey! I’ve reviewed{' '}
                    <strong>{slice.name ? `${slice.name}’s` : 'your little one’s'}</strong> check-in
                    and Week 0 photo
                  </>
                ) : (
                  <>
                    Hey <strong>{slice.name || 'there'}</strong>, I’ve reviewed your check-in and
                    Week 0 photo
                  </>
                )}
                {profile.answers.additionalInfo?.trim()
                  ? ` (and noted: “${profile.answers.additionalInfo.trim()}”)`
                  : ''}
                {(slice.prescriptions ?? []).length > 0
                  ? ` I also see your doctor prescription(s): ${(slice.prescriptions ?? []).map((p) => p.medication).join(', ')}.`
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
          </div>

          {stage !== 'intro' && (
            <div className="flex items-end gap-2">
              <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                {cfg.specialistInitials}
              </span>
              <div className="max-w-[85%] rounded-[20px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3">
                <p className="text-sm font-semibold text-[var(--ink)] m-0">
                  Do you already own any of these products?
                </p>
              </div>
            </div>
          )}

          {userChoice && (
            <div className="flex justify-end">
              <span className="rounded-[20px] rounded-br-sm bg-[var(--green-btn)] text-white text-sm font-semibold px-4 py-2.5 shadow-sm">
                {userChoice === 'own-some' ? 'Yes, I own some' : 'No, I need all of them'}
              </span>
            </div>
          )}

          {(stage === 'enter-serial' || (stage === 'summary' && verifiedLabels.length > 0)) && (
            <div className="flex items-end gap-2">
              <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                {cfg.specialistInitials}
              </span>
              <div className="max-w-[85%] rounded-[20px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3">
                <p className="text-sm text-[var(--ink)] m-0">
                  Enter the <strong>serial number(s)</strong> on your pack (e.g.{' '}
                  <code>{getSerialCode(0)}</code>) and I’ll remove them from your cart.
                </p>
              </div>
            </div>
          )}

          {verifiedLabels.length > 0 && (
            <div className="flex justify-end">
              <span className="rounded-[20px] rounded-br-sm bg-[var(--green-btn)] text-white text-sm font-semibold px-4 py-2.5 shadow-sm">
                Verified: {verifiedLabels.join(', ')}
              </span>
            </div>
          )}

          {stage === 'summary' && !isTyping && (
            <div className="flex items-end gap-2">
              <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                {cfg.specialistInitials}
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
            </div>
          )}

          {customMessages.map((msg) =>
            msg.sender === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[82%] rounded-[20px] rounded-br-sm bg-[var(--green-btn)] text-white text-sm font-medium px-4 py-2.5 shadow-sm">
                  {msg.imageUrl && (
                    <img
                      src={msg.imageUrl}
                      alt="Uploaded in chat"
                      className="w-full max-h-[180px] object-cover rounded-[12px] mb-1.5"
                    />
                  )}
                  {msg.text}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex items-end gap-2">
                <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                  {cfg.specialistInitials}
                </span>
                <div className="max-w-[85%] rounded-[20px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3">
                  <p className="text-sm text-[var(--ink)] m-0">{msg.text}</p>
                </div>
              </div>
            )
          )}

          {isTyping && humanStatus === 'connecting' && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-[16px] bg-[var(--card-muted)] border border-[var(--border)] w-fit text-xs font-semibold text-[var(--ink-muted)]">
              <Loader2
                className="w-3.5 h-3.5 animate-spin text-[var(--green-btn)]"
                aria-hidden="true"
              />
              <span>Connecting to a human representative…</span>
            </div>
          )}

          <AnimatePresence>
            {isTyping && humanStatus !== 'connecting' && (
              <TypingBubble initials={cfg.specialistInitials} />
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>

        <footer className="shrink-0 px-4 sm:px-5 py-3.5 border-t border-[var(--border)] bg-[var(--card-muted)]/50 space-y-2.5">
          {stage === 'ask-owned' && !isTyping && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => {
                  setUserChoice('own-some');
                  triggerReply('enter-serial', 420);
                }}
              >
                Yes, I own some
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setUserChoice('need-all');
                  triggerReply('summary', 420);
                }}
              >
                No, I need all of them
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate(`${cfg.basePath}/today`)}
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
                      className="px-2.5 py-1 rounded-full text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--green-btn)] cursor-pointer"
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
                  placeholder={`Enter serial e.g. ${getSerialCode(0)}`}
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
                <Button type="button" onClick={() => navigate(`${cfg.basePath}/plan`)}>
                  View plan &amp; cart (₹{plan.cartTotal})
                  <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                </Button>
              ) : (
                <>
                  {!allOwned && (
                    <Button type="button" onClick={() => navigate(`${cfg.basePath}/plan`)}>
                      View plan &amp; cart (₹{plan.cartTotal})
                      <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant={allOwned ? 'primary' : 'secondary'}
                    onClick={() => navigate(`${cfg.basePath}/today`)}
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
              <label
                aria-label="Upload image"
                className="w-[42px] h-[42px] rounded-full border border-[var(--border)] bg-[var(--card)] hover:border-[var(--green-btn)] text-[var(--ink)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                <input
                  type="file"
                  accept="image/*"
                  disabled={isTyping}
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder={
                  brandId === 'little-joys'
                    ? "Ask about your child's plan or upload a photo..."
                    : 'Ask the specialist or type a custom message...'
                }
                aria-label="Message specialist"
                maxLength={240}
                className="flex-1 min-h-[42px] rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--green-btn)]"
              />
              <Button type="submit" disabled={!customInput.trim() || isTyping}>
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
