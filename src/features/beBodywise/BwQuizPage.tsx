import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { RotateCcw, Send, Sparkles } from 'lucide-react';
import { BW_CATALOG } from '@/data/beBodywise';
import { resolveProductMedia } from '@/data/productMedia';
import type {
  BwProduct,
  IntentMode,
  ShelfLevel,
  ShelfUsage,
  Track
} from '@/data/beBodywise/schemas';
import {
  BW_INTAKE_GRAPH,
  parseFreeTextAnswer,
  resolveNextNodeId
} from '@/domain/beBodywise/intakeGraph';
import { useBeBodywiseStore, type ChatHistoryEntry } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, Notice, ProductThumb, ProgressBar } from '@/ui';

function TypingBubble() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div className="flex items-end gap-2" aria-label="Assistant is typing">
      <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
        BB
      </span>
      <div className="rounded-[18px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3 flex items-center gap-1.5">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            className="w-2 h-2 rounded-full bg-[var(--ink-muted)]"
            animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.85, repeat: Infinity, delay: dot * 0.15, ease: 'easeInOut' }}
          />
        ))}
      </div>
    </div>
  );
}

export function BwQuizPage() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const isAdult = useBeBodywiseStore((s) => s.isAdult);
  const track = useBeBodywiseStore((s) => s.track);
  const answers = useBeBodywiseStore((s) => s.quizAnswers);
  const shelf = useBeBodywiseStore((s) => s.shelf);
  const chat = useBeBodywiseStore((s) => s.chat);
  const checkups = useBeBodywiseStore((s) => s.checkups);

  const setAdult = useBeBodywiseStore((s) => s.setAdult);
  const setQuizAnswer = useBeBodywiseStore((s) => s.setQuizAnswer);
  const setChatState = useBeBodywiseStore((s) => s.setChatState);
  const addCustomShelfItem = useBeBodywiseStore((s) => s.addCustomShelfItem);
  const toggleCatalogOnShelf = useBeBodywiseStore((s) => s.toggleCatalogOnShelf);
  const submitQuiz = useBeBodywiseStore((s) => s.submitQuiz);

  const initialNodeId =
    chat.history.length > 0
      ? chat.nodeId
      : isAdult === true && track
        ? track === 'hair'
          ? 'hairConcern'
          : 'skinConcern'
        : 'ageGate';

  const [nodeId, setNodeId] = useState<string>(initialNodeId);
  const [history, setHistory] = useState<ChatHistoryEntry[]>(chat.history);
  const [freeText, setFreeText] = useState('');
  const [confirmHint, setConfirmHint] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);

  // Inline shelf-add form state
  const [shelfName, setShelfName] = useState('');
  const [shelfStep, setShelfStep] = useState<BwProduct['step']>('cleanse');
  const [shelfUsage, setShelfUsage] = useState<ShelfUsage>('both');
  const [shelfLevel, setShelfLevel] = useState<ShelfLevel>('full');
  const [shelfSizeMl, setShelfSizeMl] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const node = BW_INTAKE_GRAPH.nodes[nodeId] ?? BW_INTAKE_GRAPH.nodes.ageGate!;

  useEffect(() => {
    setChatState(nodeId, history);
  }, [nodeId, history, setChatState]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' });
  }, [nodeId, history.length, isTyping, shelf.length, reduced]);

  const activeTrack: Track = (answers.track as Track | undefined) ?? track ?? 'skin';
  const activeIntent: IntentMode = (answers.intent as IntentMode | undefined) ?? 'mix';
  const pct = Math.min(100, Math.round(((history.length + 1) / 8) * 100));

  const advanceWithAnswer = (value: string, label: string) => {
    setConfirmHint(null);
    if (node.writes === 'isAdult') {
      setAdult(value === 'yes');
    } else if (node.writes) {
      setQuizAnswer(node.writes, value);
    }

    const nextHistory: ChatHistoryEntry[] = [
      ...history,
      { nodeId: node.id, answer: value, label, writes: node.writes }
    ];

    const nextTrack = node.writes === 'track' ? (value as Track) : activeTrack;
    const nextIntent = node.writes === 'intent' ? (value as IntentMode) : activeIntent;

    const nextId = resolveNextNodeId(node, value, {
      track: nextTrack,
      intent: nextIntent
    });

    if (!nextId || nextId === 'summary') {
      const plan = submitQuiz();
      if (plan?.safetyGate.blocked) {
        navigate('/be-bodywise/plan');
      } else if (checkups.length > 0) {
        navigate('/be-bodywise/specialist');
      } else {
        navigate('/be-bodywise/baseline');
      }
      return;
    }

    setHistory(nextHistory);
    if (reduced) {
      setNodeId(nextId);
      return;
    }
    setIsTyping(true);
    window.setTimeout(() => {
      setIsTyping(false);
      setNodeId(nextId);
    }, 240);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1]!;
    setConfirmHint(null);
    setHistory(history.slice(0, -1));
    setNodeId(prev.nodeId);
  };

  const handleFreeTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = freeText.trim();
    if (!trimmed) return;

    if (node.expects === 'text') {
      setFreeText('');
      advanceWithAnswer(trimmed, trimmed);
      return;
    }

    const parsed = parseFreeTextAnswer(node.id, trimmed);
    if (parsed.unsure) {
      setConfirmHint(
        'I want to make sure I got that right — tap one of the options above to confirm.'
      );
      return;
    }

    for (const [k, v] of Object.entries(parsed.matched)) {
      setQuizAnswer(k, v);
    }
    const primaryVal =
      (node.writes && parsed.matched[node.writes]) || Object.values(parsed.matched)[0]!;
    setFreeText('');
    advanceWithAnswer(primaryVal, trimmed);
  };

  const handleAddShelfItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shelfName.trim()) return;
    const ml = Number(shelfSizeMl);
    addCustomShelfItem(shelfName, shelfStep, {
      usage: shelfUsage,
      level: shelfLevel,
      sizeMl: Number.isFinite(ml) && ml > 0 ? ml : undefined
    });
    setShelfName('');
    setShelfSizeMl('');
  };

  const trackCatalog = BW_CATALOG.filter((p) => p.track === activeTrack);

  return (
    <div className="max-w-[680px] mx-auto space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <Chip tone="green">Be Bodywise intake</Chip>
          <span className="text-xs font-semibold text-[var(--ink-muted)]">About 2 minutes</span>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Undo
          </button>
        )}
      </div>

      <ProgressBar value={pct} label="Conversational intake progress" />

      <Card className="p-0 overflow-hidden flex flex-col">
        <div
          className="p-4 sm:p-5 space-y-3 max-h-[54vh] overflow-y-auto bg-[var(--card)]"
          aria-live="polite"
        >
          {/* Past turns */}
          {history.map((entry, idx) => {
            const pastNode = BW_INTAKE_GRAPH.nodes[entry.nodeId];
            return (
              <div key={`${entry.nodeId}-${idx}`} className="space-y-2">
                {pastNode?.say.map((line, i) => (
                  <div key={i} className="flex items-end gap-2">
                    <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      BB
                    </span>
                    <div className="max-w-[85%] rounded-[18px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--ink)]">
                      {line}
                    </div>
                  </div>
                ))}
                <div className="flex justify-end">
                  <span className="rounded-[18px] rounded-br-sm bg-[var(--green-btn)] text-white text-sm font-semibold px-4 py-2">
                    {entry.label}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Current assistant prompt */}
          {!isTyping && (
            <motion.div
              key={node.id}
              initial={reduced ? undefined : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-2"
            >
              {node.say.map((line, i) => (
                <div key={i} className="flex items-end gap-2">
                  <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                    BB
                  </span>
                  <div className="max-w-[85%] rounded-[18px] rounded-bl-sm bg-[var(--card-muted)] border border-[var(--border)] px-4 py-3 text-sm font-medium text-[var(--ink)]">
                    {line}
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {/* Shelf-add inline summary */}
          {node.expects === 'shelf-add' && shelf.length > 0 && (
            <div className="flex items-end gap-2">
              <span className="w-7 h-7 rounded-full bg-[var(--green-btn)] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                BB
              </span>
              <div className="max-w-[88%] rounded-[18px] rounded-bl-sm bg-[var(--green-soft)]/55 border border-[var(--green-btn)]/40 p-3.5 text-xs space-y-1">
                <div className="font-bold text-[var(--green-btn)] dark:text-[var(--green-light)] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    You added {shelf.length} item{shelf.length === 1 ? '' : 's'}:{' '}
                    {shelf.map((s) => s.name).join(', ')}.
                  </span>
                </div>
                <p className="m-0 text-[var(--ink-muted)]">
                  Here’s how they’ll fit into your routine next.
                </p>
              </div>
            </div>
          )}

          <AnimatePresence>{isTyping && <TypingBubble />}</AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {/* Interactive Reply Area */}
        <footer className="px-4 sm:px-5 py-4 border-t border-[var(--border)] bg-[var(--card-muted)]/50 space-y-3">
          {confirmHint && <Notice tone="warn">{confirmHint}</Notice>}

          {node.expects === 'shelf-add' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {trackCatalog.map((prod) => {
                  const owned = shelf.some((s) => s.catalogId === prod.id);
                  const media = resolveProductMedia(prod.id, prod.name, prod.imageUrl);
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => toggleCatalogOnShelf(prod)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        owned
                          ? 'border-[var(--green-btn)] bg-[var(--green-soft)] text-[var(--green-btn)]'
                          : 'border-[var(--border)] bg-[var(--card)]'
                      }`}
                    >
                      <ProductThumb name={media.name} imageUrl={media.imageUrl} size="xs" />
                      <span>{owned ? `✓ ${media.name}` : `+ ${media.name}`}</span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAddShelfItem} className="grid gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  value={shelfName}
                  onChange={(e) => setShelfName(e.target.value)}
                  placeholder="Or type product name..."
                  aria-label="Owned product name"
                  className="sm:col-span-2 min-h-[40px] rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 text-xs"
                />
                <select
                  value={shelfStep}
                  aria-label="Product step"
                  onChange={(e) => setShelfStep(e.target.value as BwProduct['step'])}
                  className="min-h-[40px] rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-xs"
                >
                  <option value="cleanse">Cleanse</option>
                  <option value="treat">Treat</option>
                  <option value="protect">Protect (SPF)</option>
                  <option value="nourish">Nourish</option>
                </select>
                <select
                  value={shelfUsage}
                  aria-label="Usage frequency"
                  onChange={(e) => setShelfUsage(e.target.value as ShelfUsage)}
                  className="min-h-[40px] rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-xs"
                >
                  <option value="both">AM + PM</option>
                  <option value="am">AM daily</option>
                  <option value="pm">PM daily</option>
                  <option value="sometimes">Sometimes</option>
                </select>
                <select
                  value={shelfLevel}
                  aria-label="How much is left"
                  onChange={(e) => setShelfLevel(e.target.value as ShelfLevel)}
                  className="min-h-[40px] rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-xs"
                >
                  <option value="full">Full</option>
                  <option value="half">Half left</option>
                  <option value="low">Nearly empty</option>
                </select>
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={shelfSizeMl}
                  onChange={(e) => setShelfSizeMl(e.target.value)}
                  placeholder="Size ml (opt)"
                  aria-label="Bottle size in ml"
                  className="min-h-[40px] rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 text-xs"
                />
                <Button type="submit" variant="secondary" className="sm:col-span-2">
                  Add to shelf
                </Button>
              </form>

              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() =>
                    advanceWithAnswer(
                      'done',
                      shelf.length > 0 ? `Added ${shelf.length} item(s)` : 'That’s all'
                    )
                  }
                >
                  That’s all →
                </Button>
              </div>
            </div>
          ) : (
            <>
              {node.options.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {node.options.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => advanceWithAnswer(opt.value, opt.label)}
                      className="rounded-full px-4 py-2.5 min-h-[42px] border-[1.5px] border-[var(--border)] bg-[var(--card)] hover:border-[var(--green-btn)] hover:bg-[var(--green-soft)]/50 text-xs sm:text-sm font-semibold text-[var(--ink)] transition-colors cursor-pointer"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleFreeTextSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={freeText}
                  onChange={(e) => setFreeText(e.target.value)}
                  placeholder={
                    node.expects === 'text'
                      ? 'Optional — share any notes...'
                      : 'Or type in your own words...'
                  }
                  aria-label="Type your reply"
                  maxLength={240}
                  className="flex-1 min-h-[42px] rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--green-btn)]"
                />
                {node.expects === 'text' && !freeText.trim() ? (
                  <Button type="button" onClick={() => advanceWithAnswer('', 'Skipped')}>
                    Continue →
                  </Button>
                ) : (
                  <Button type="submit" disabled={!freeText.trim()}>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span className="sr-only">Send reply</span>
                  </Button>
                )}
              </form>
            </>
          )}
        </footer>
      </Card>
    </div>
  );
}
