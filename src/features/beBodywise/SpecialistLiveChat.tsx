import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Headset, ImagePlus, Loader2, Send, Sparkles, X } from 'lucide-react';
import { SpecialistEmblem } from '@/features/brandJourney/SpecialistEmblem';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';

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

function buildSpecialistReply(
  query: string,
  ctx: {
    name: string | null;
    concern?: string;
    routineSteps: string[];
    prescriptionsCount: number;
    shelfCount: number;
    checkupCount: number;
  }
): string {
  const q = query.toLowerCase();
  const greeting = ctx.name ? `${ctx.name}, ` : '';

  if (/prescrip|doctor|med|retinoid|tretinoin|antibiotic/.test(q)) {
    if (ctx.prescriptionsCount > 0) {
      return `${greeting}I see ${ctx.prescriptionsCount} prescription${ctx.prescriptionsCount > 1 ? 's' : ''} saved on your Shelf. Keep active prescription treatments on alternate nights from exfoliating acids, and always follow your dermatologist's exact directions.`;
    }
    return `${greeting}you haven't added any prescriptions on your Shelf yet. If a doctor prescribed a treatment, add it under Shelf → Medical prescriptions so your routine stays safe around it.`;
  }

  if (/irritat|red|burn|sting|rash|peel|itch/.test(q)) {
    return `${greeting}if you're feeling stinging or redness, pause all actives right away and stick to a gentle cleanser, plain moisturizer, and broad-spectrum SPF for 3–5 days. Stop any product that burns and check with a dermatologist if it persists.`;
  }

  if (/photo|week|progress|camera|check/.test(q)) {
    return `${greeting}you have ${ctx.checkupCount} check-in photo${ctx.checkupCount === 1 ? '' : 's'} saved. Any photo taken 7+ days after your last weekly check-in counts as your next Weekly photo; anything sooner is saved as a Progress photo so you can track day-to-day changes.`;
  }

  if (/routine|plan|product|shelf|step/.test(q)) {
    const steps =
      ctx.routineSteps.length > 0 ? ctx.routineSteps.join(' → ') : 'Cleanse → Treat → Protect';
    return `${greeting}your current ${ctx.concern || 'care'} routine is ${steps}, with ${ctx.shelfCount} item${ctx.shelfCount === 1 ? '' : 's'} on your Shelf. Consistency over 4–6 weeks matters most—stick to gentle, steady daily steps.`;
  }

  return `${greeting}thanks for reaching out! Based on your ${ctx.concern || 'Be Bodywise'} plan (${ctx.shelfCount} shelf item${ctx.shelfCount === 1 ? '' : 's'}, ${ctx.checkupCount} photo${ctx.checkupCount === 1 ? '' : 's'}), stay consistent with your core steps and SPF. Ask me about your routine, prescriptions, irritation, or weekly photos anytime.`;
}

const QUICK_PROMPTS = [
  'Review my routine',
  'Check my prescriptions',
  'Skin irritation help',
  'Next weekly photo?'
];

export function SpecialistLiveChat() {
  const name = useBeBodywiseStore((s) => s.name);
  const profile = useBeBodywiseStore((s) => s.profile);
  const plan = useBeBodywiseStore((s) => s.plan);
  const shelf = useBeBodywiseStore((s) => s.shelf);
  const prescriptions = useBeBodywiseStore((s) => s.prescriptions ?? []);
  const checkups = useBeBodywiseStore((s) => s.checkups);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [humanStatus, setHumanStatus] = useState<'none' | 'connecting' | 'busy'>('none');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'specialist',
      text: `Hi${name ? ` ${name}` : ''}! I'm your Be Bodywise specialist. Ask me anything about your routine, shelf products, prescriptions, or photo check-ins.`,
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
          text: 'All specialists are busy right now. Please try again in a little while, or keep chatting here for instant guidance on your routine and prescriptions.',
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
        ? `${name ? `${name}, ` : ''}thanks for sharing that photo! If you're showing redness or irritation, pause actives and stick to cleanser + moisturizer + SPF; if it's a prescription or product label, you can also log it on your Shelf so your routine stays safe.`
        : buildSpecialistReply(trimmed, {
            name,
            concern: profile?.concerns?.[0],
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

  return (
    <div className="no-print">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Live chat with specialist"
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
              Instant AI &amp; routine help
            </span>
          </span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Live specialist chat"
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
                  Be Bodywise Specialist
                </p>
                <p className="m-0 text-[11px] text-white/80 truncate">
                  {humanStatus === 'connecting'
                    ? 'Connecting to representative…'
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
            {QUICK_PROMPTS.map((prompt) => (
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
                placeholder="Ask your specialist..."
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
