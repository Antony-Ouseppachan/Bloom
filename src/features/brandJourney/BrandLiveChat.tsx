import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Headset, ImagePlus, Loader2, Send, Sparkles, X } from 'lucide-react';
import { BRAND_JOURNEY_CONFIGS, type JourneyBrandId } from '@/data/brands/brandConfigs';
import { useBrandStore } from '@/store/useBrandStore';
import { SpecialistEmblem } from './SpecialistEmblem';

interface ChatMessage {
  id: string;
  sender: 'specialist' | 'user';
  text: string;
  imageUrl?: string;
  time: string;
}

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getQuickPrompts(brandId: JourneyBrandId): string[] {
  if (brandId === 'little-joys') {
    return [
      "Review child's routine",
      'Pediatrician notes',
      'Picky eater tips',
      'Next weekly check-in?'
    ];
  }
  if (brandId === 'root-labs') {
    return ['Review my routine', 'Check my prescriptions', 'Sleep & stress tips', 'Next weekly photo?'];
  }
  return ['Review my routine', 'Check my prescriptions', 'Scalp or skin help', 'Next weekly photo?'];
}

function buildBrandSpecialistReply(
  brandId: JourneyBrandId,
  query: string,
  ctx: {
    name: string | null;
    track?: string;
    routineSteps: string[];
    prescriptionsCount: number;
    shelfCount: number;
    checkupCount: number;
  }
): string {
  const q = query.toLowerCase();
  const greeting = ctx.name ? `${ctx.name}, ` : '';
  const isChild = brandId === 'little-joys';

  if (/prescrip|pediatric|doctor|med|note|supplement/.test(q)) {
    if (ctx.prescriptionsCount > 0) {
      return isChild
        ? `${greeting}I see ${ctx.prescriptionsCount} pediatrician note${ctx.prescriptionsCount > 1 ? 's' : ''} saved on your Shelf. Always follow your pediatrician's exact dosing and timing alongside daily nutrition.`
        : `${greeting}I see ${ctx.prescriptionsCount} prescription${ctx.prescriptionsCount > 1 ? 's' : ''} saved on your Shelf. Keep active treatments spaced as directed and follow your clinician's exact schedule.`;
    }
    return isChild
      ? `${greeting}you haven't added any pediatrician notes on your Shelf yet. If your child has any prescribed vitamins or medicines, log them under Shelf → Medical prescriptions so the daily routine stays safe.`
      : `${greeting}you haven't added any prescriptions on your Shelf yet. If a clinician prescribed a treatment, add it under Shelf → Medical prescriptions so your routine stays safe around it.`;
  }

  if (isChild && /picky|eat|meal|tummy|appetite|gumm|sleep|bedtime/.test(q)) {
    return `${greeting}pairing chewables or drink mixes with a consistent meal or bedtime story helps kids stick to their routine without fuss. Stick to the age-appropriate serving on the pack and check with your pediatrician for any dietary allergies.`;
  }

  if (/irritat|red|burn|sting|rash|peel|itch|allergy/.test(q)) {
    return isChild
      ? `${greeting}if your child shows any rash, tummy upset, or sensitivity, pause the product right away and consult your pediatrician before restarting.`
      : `${greeting}if you're noticing irritation or redness, pause active topicals right away, stick to a gentle cleanser/moisturizer, and consult a dermatologist if it persists.`;
  }

  if (/sleep|stress|energy|vitality|recovery/.test(q)) {
    return `${greeting}keeping evening wind-down and supplement timing consistent at the same hour daily helps recovery and steady daytime energy over 4–6 weeks.`;
  }

  if (/photo|week|progress|camera|check/.test(q)) {
    return isChild
      ? `${greeting}you have ${ctx.checkupCount} check-in photo${ctx.checkupCount === 1 ? '' : 's'} saved. Any check-in 7+ days after your last weekly log counts as your next Weekly milestone; anything sooner is saved as a Progress snap.`
      : `${greeting}you have ${ctx.checkupCount} check-in photo${ctx.checkupCount === 1 ? '' : 's'} saved. Any photo taken 7+ days after your last weekly check-in counts as your next Weekly photo; anything sooner is saved as a Progress photo.`;
  }

  if (/routine|plan|product|shelf|step/.test(q)) {
    const steps =
      ctx.routineSteps.length > 0 ? ctx.routineSteps.join(' → ') : 'Morning → Evening daily steps';
    return isChild
      ? `${greeting}your child's current ${ctx.track || 'Little Joys'} routine is ${steps}, with ${ctx.shelfCount} item${ctx.shelfCount === 1 ? '' : 's'} on the Shelf. Gentle daily consistency matters most!`
      : `${greeting}your current ${ctx.track || BRAND_JOURNEY_CONFIGS[brandId].name} routine is ${steps}, with ${ctx.shelfCount} item${ctx.shelfCount === 1 ? '' : 's'} on your Shelf. Steady daily consistency over 4–6 weeks drives results.`;
  }

  return isChild
    ? `${greeting}thanks for reaching out! Based on your child's ${ctx.track || 'Little Joys'} plan (${ctx.shelfCount} shelf item${ctx.shelfCount === 1 ? '' : 's'}, ${ctx.checkupCount} check-in${ctx.checkupCount === 1 ? '' : 's'}), ask me about daily gummies/mixes, picky-eating tips, pediatrician notes, or weekly check-ins anytime.`
    : `${greeting}thanks for reaching out! Based on your ${ctx.track || BRAND_JOURNEY_CONFIGS[brandId].name} plan (${ctx.shelfCount} shelf item${ctx.shelfCount === 1 ? '' : 's'}, ${ctx.checkupCount} photo${ctx.checkupCount === 1 ? '' : 's'}), ask me about your routine, prescriptions, or weekly check-ins anytime.`;
}

export function BrandLiveChat({ brandId }: { brandId: JourneyBrandId }) {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  const isChild = brandId === 'little-joys';
  const slice = useBrandStore((s) => s.brands[brandId]);
  const { name, profile, plan, shelf, prescriptions = [], checkups } = slice;

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [humanStatus, setHumanStatus] = useState<'none' | 'connecting' | 'busy'>('none');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'specialist',
      text: isChild
        ? `Hi${name ? ` ${name}` : ''}! I'm your ${cfg.specialistName}. Ask me anything about your child's daily routine, shelf products, pediatrician notes, or weekly check-ins.`
        : `Hi${name ? ` ${name}` : ''}! I'm your ${cfg.specialistName}. Ask me anything about your routine, shelf products, prescriptions, or photo check-ins.`,
      time: nowTime()
    }
  ]);

  const listRef = useRef<HTMLDivElement | null>(null);
  const blobUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, typing]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleConnectHuman = () => {
    if (humanStatus === 'connecting' || typing) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `u-human-${Date.now()}`,
        sender: 'user',
        text: 'Connect me with a human representative',
        time: nowTime()
      }
    ]);
    setHumanStatus('connecting');
    setTyping(true);

    window.setTimeout(() => {
      setHumanStatus('busy');
      setMessages((prev) => [
        ...prev,
        {
          id: `s-human-${Date.now()}`,
          sender: 'specialist',
          text: isChild
            ? "All specialists are busy right now. Please try again in a little while, or keep chatting here for instant guidance on your child's routine and pediatrician notes."
            : 'All specialists are busy right now. Please try again in a little while, or keep chatting here for instant guidance on your routine and prescriptions.',
          time: nowTime()
        }
      ]);
      setTyping(false);
    }, 2000);
  };

  const sendMessage = (text: string, imageUrl?: string) => {
    const trimmed = text.trim();
    if ((!trimmed && !imageUrl) || typing) return;
    if (!imageUrl && /\b(human|representative|agent|real person)\b/i.test(trimmed)) {
      setInput('');
      handleConnectHuman();
      return;
    }
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed || 'Shared a photo',
      imageUrl,
      time: nowTime()
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    window.setTimeout(() => {
      const reply = imageUrl
        ? isChild
          ? `${name ? `${name}, ` : ''}thanks for sharing that photo! If it's a product label or pediatrician note, you can also log it on your Shelf so your child's routine stays safe.`
          : `${name ? `${name}, ` : ''}thanks for sharing that photo! If you're showing redness or irritation, pause actives right away; if it's a prescription or product label, you can also log it on your Shelf so your routine stays safe.`
        : buildBrandSpecialistReply(brandId, trimmed, {
            name,
            track: profile?.track,
            routineSteps: plan?.items.map((i) => i.product.name) ?? [],
            prescriptionsCount: prescriptions.length,
            shelfCount: shelf.length,
            checkupCount: checkups.length
          });
      setMessages((prev) => [
        ...prev,
        { id: `s-${Date.now()}`, sender: 'specialist', text: reply, time: nowTime() }
      ]);
      setTyping(false);
    }, 450);
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.push(url);
    sendMessage(input, url);
    e.target.value = '';
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const quickPrompts = getQuickPrompts(brandId);

  return (
    <div className="no-print">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Live chat with ${cfg.specialistName}`}
          className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40 group inline-flex items-center gap-2.5 h-[52px] pl-2 pr-4 rounded-full bg-gradient-to-br from-[#1b5e3b] via-[var(--green-btn)] to-[#114228] text-white shadow-[0_14px_34px_-6px_rgba(14,68,39,0.55)] ring-1 ring-white/25 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-6px_rgba(14,68,39,0.68)] transition-all cursor-pointer"
        >
          <span className="relative w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0">
            <SpecialistEmblem
              size={20}
              className="transition-transform duration-200 group-hover:scale-110"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#69db7c] ring-2 ring-[#144c2e]"
            />
          </span>
          <span className="flex flex-col items-start text-left">
            <span className="text-[12.5px] font-extrabold tracking-[-0.01em] leading-tight">
              Ask Specialist
            </span>
            <span className="text-[10px] font-medium text-white/80 leading-tight">
              {isChild ? "Child's routine help" : 'Instant AI & routine help'}
            </span>
          </span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={`${cfg.name} live specialist chat`}
          className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2rem)] max-w-[380px] rounded-[26px] border border-[var(--border)] bg-[var(--card)] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.38)] overflow-hidden flex flex-col"
        >
          <div className="px-4 py-3.5 bg-gradient-to-r from-[#164b2f] via-[var(--green-btn)] to-[#1f6b43] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="relative w-9 h-9 rounded-full bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <SpecialistEmblem size={19} />
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#195636] ${
                    humanStatus === 'connecting' ? 'bg-[#ffd43b] animate-pulse' : 'bg-[#69db7c]'
                  }`}
                />
              </span>
              <div className="min-w-0">
                <p className="m-0 text-[13px] font-extrabold tracking-[-0.01em] truncate">
                  {cfg.specialistName}
                </p>
                <p className="m-0 text-[11px] text-white/80 truncate">
                  {humanStatus === 'connecting'
                    ? 'Connecting to representative…'
                    : isChild
                      ? 'AI Specialist · Parent & child guide'
                      : 'AI Specialist · Instant care guide'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={humanStatus === 'connecting'}
                onClick={handleConnectHuman}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-white/14 hover:bg-white/24 border border-white/20 disabled:opacity-50 text-white text-[11px] font-bold transition-colors cursor-pointer"
              >
                <Headset className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Human</span>
              </button>
              <button
                type="button"
                aria-label="Close live chat"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            ref={listRef}
            className="p-4 space-y-3 max-h-[320px] overflow-y-auto bg-[var(--bg)]/55"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-[18px] px-3.5 py-2.5 text-[12.5px] leading-relaxed shadow-xs ${
                    m.sender === 'user'
                      ? 'bg-[var(--green-btn)] text-white rounded-br-[4px]'
                      : 'bg-[var(--card)] border border-[var(--border)] text-[var(--ink)] rounded-bl-[4px]'
                  }`}
                >
                  {m.imageUrl && (
                    <img
                      src={m.imageUrl}
                      alt="Uploaded in chat"
                      className="w-full max-h-[160px] object-cover rounded-[12px] mb-1.5"
                    />
                  )}
                  {m.text}
                </div>
                <span className="text-[10px] text-[var(--ink-muted)] mt-1 px-1">{m.time}</span>
              </div>
            ))}
            {typing && (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-[16px] bg-[var(--card)] border border-[var(--border)] w-fit text-xs text-[var(--ink-muted)] shadow-xs">
                {humanStatus === 'connecting' ? (
                  <>
                    <Loader2
                      className="w-3.5 h-3.5 animate-spin text-[var(--green-btn)]"
                      aria-hidden="true"
                    />
                    <span>Connecting to a specialist…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[var(--green-btn)] animate-pulse" aria-hidden="true" />
                    <span>Specialist is typing…</span>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="px-3.5 pt-2.5 pb-1.5 flex flex-wrap gap-1.5 border-t border-[var(--border)] bg-[var(--card)]">
            <button
              type="button"
              disabled={humanStatus === 'connecting'}
              onClick={handleConnectHuman}
              className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border border-[var(--green-btn)]/40 bg-[var(--green-soft)] hover:border-[var(--green-btn)] disabled:opacity-50 text-[var(--green-btn)] transition-colors cursor-pointer"
            >
              <Headset className="w-3 h-3" aria-hidden="true" />
              <span>Talk to a human</span>
            </button>
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--card-muted)]/70 hover:border-[var(--green-btn)] hover:bg-[var(--card-muted)] text-[var(--ink)] transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-[var(--border)] bg-[var(--card)]"
          >
            <div className="flex items-center gap-1.5 p-1 rounded-full border border-[var(--border)] bg-[var(--card-muted)]/80 focus-within:border-[var(--green-btn)] focus-within:ring-2 focus-within:ring-[var(--green-btn)]/15 transition-all">
              <label
                aria-label="Upload image"
                className="w-8 h-8 rounded-full hover:bg-[var(--card)] text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                <input
                  type="file"
                  accept="image/*"
                  disabled={typing}
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isChild ? "Ask about your child's plan..." : 'Ask your specialist...'}
                aria-label="Message specialist"
                className="flex-1 min-w-0 bg-transparent px-1.5 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={!input.trim() || typing}
                className="w-8 h-8 rounded-full bg-[var(--green-btn)] hover:bg-[var(--green-btn-hover)] disabled:opacity-35 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
