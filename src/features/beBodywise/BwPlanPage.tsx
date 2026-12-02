import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeftRight, Check, Clock, Moon, Printer, Sparkles, Sun } from 'lucide-react';
import { BW_CATALOG, BW_RULES } from '@/data/beBodywise';
import { resolveProductMedia } from '@/data/productMedia';
import type { IntentMode } from '@/data/beBodywise/schemas';
import {
  computePlanDiff,
  recommendBwPlan,
  type BwPlanItem
} from '@/domain/beBodywise/specialistEngine';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { ProfileAvatar } from '@/features/checkup/face/ProfileAvatar';
import { Button, Card, Chip, Notice, ProductThumb } from '@/ui';

type TimeFilter = 'all' | 'am' | 'pm';

const INTENT_OPTIONS: { id: IntentMode; label: string; desc: string }[] = [
  { id: 'plan', label: 'Build me a plan', desc: 'Full tailored kit minus what you already own.' },
  {
    id: 'have',
    label: 'I already have products',
    desc: 'Owned-first routine with optional gap ideas.'
  },
  { id: 'mix', label: 'Mix', desc: 'Use what you own, plus up to one idea per gap.' },
  {
    id: 'track',
    label: 'Just track my routine',
    desc: 'Consistency & streak only. Zero product pitches.'
  }
];

function getTimeSlot(schedule: string): 'am' | 'pm' | 'both' {
  const s = schedule.toLowerCase();
  const hasAm = s.includes('am') || s.includes('morning');
  const hasPm = s.includes('pm') || s.includes('night') || s.includes('evening');
  if (hasAm && hasPm) return 'both';
  if (hasPm) return 'pm';
  return 'am';
}

export function BwPlanPage() {
  const plan = useBeBodywiseStore((s) => s.plan);
  const profile = useBeBodywiseStore((s) => s.profile);
  const shelf = useBeBodywiseStore((s) => s.shelf);
  const setIntent = useBeBodywiseStore((s) => s.setIntent);
  const gender = useBeBodywiseStore((s) => s.gender);
  const hasFaceAvatar = useBeBodywiseStore((s) => s.hasFaceAvatar);
  const name = useBeBodywiseStore((s) => s.name);
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState<TimeFilter>('all');
  const [changingMode, setChangingMode] = useState(false);
  const [pendingIntent, setPendingIntent] = useState<IntentMode | null>(null);
  const [cartAdded, setCartAdded] = useState(false);

  const previewDiff = useMemo(() => {
    if (!plan || !profile || !pendingIntent || pendingIntent === plan.intent) return null;
    const nextPlan = recommendBwPlan(profile, BW_CATALOG, BW_RULES, shelf, pendingIntent);
    return {
      nextPlan,
      diff: computePlanDiff(plan, nextPlan)
    };
  }, [plan, profile, shelf, pendingIntent]);

  if (!plan || !profile) {
    return (
      <Card className="max-w-[600px] mx-auto text-center space-y-3">
        <h1 className="text-2xl font-extrabold m-0">No Be Bodywise plan yet</h1>
        <p className="text-sm text-[var(--ink-muted)] m-0">
          Complete the quick Skin or Hair intake to generate your draft protocol.
        </p>
        <Link to="/be-bodywise/start" className="inline-block">
          <Button type="button">Start Be Bodywise intake</Button>
        </Link>
      </Card>
    );
  }

  if (plan.safetyGate.blocked) {
    return (
      <Card className="max-w-[640px] mx-auto space-y-4">
        <Chip tone="berry">Safety check</Chip>
        <h1 className="text-3xl font-extrabold m-0">Talk to a doctor first</h1>
        <p className="text-[var(--ink-muted)] m-0">
          Because of what you shared, we didn’t assemble a product cart. A qualified clinician
          should guide your next step.
        </p>
        <Notice tone="berry">
          <strong>What triggered this check:</strong>
          <ul className="list-disc pl-5 mt-1 mb-0">
            {plan.safetyGate.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Notice>
        <p className="text-xs text-[var(--ink-muted)] m-0">
          Draft protocol, to be validated by Be Bodywise specialists. Not medical advice.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={() => navigate('/be-bodywise/learn')}>
            Read Myth or Fact while you wait
          </Button>
          <Button type="button" variant="secondary" onClick={() => navigate('/be-bodywise/start')}>
            Start over
          </Button>
        </div>
      </Card>
    );
  }

  const filterItem = (item: BwPlanItem) => {
    if (filter === 'all') return true;
    const slot = getTimeSlot(item.schedule);
    return slot === 'both' || slot === filter;
  };

  const ownedItems = plan.ownedItems ?? plan.items.filter((i) => i.ownedOnShelf);
  const suggestedItems = plan.suggestedItems ?? plan.items.filter((i) => !i.ownedOnShelf);
  const currentIntent = plan.intent ?? profile.intent ?? 'mix';
  const visibleOwned = ownedItems.filter(filterItem);
  const visibleSuggested = currentIntent === 'track' ? [] : suggestedItems.filter(filterItem);
  const isTrackOnly = currentIntent === 'track';

  const handleApplyIntent = () => {
    if (!pendingIntent) return;
    setIntent(pendingIntent);
    setPendingIntent(null);
    setChangingMode(false);
    setCartAdded(false);
  };

  const handleTrackStreakOnly = () => {
    if (plan.intent !== 'track') {
      setIntent('track');
    }
    navigate('/be-bodywise/today');
  };

  const renderStepCard = (item: BwPlanItem, idx: number, isOptional: boolean) => {
    const slot = getTimeSlot(item.schedule);
    const media = resolveProductMedia(item.product.id, item.product.name, item.product.imageUrl);
    return (
      <motion.div
        key={`${item.product.id}-${isOptional ? 'opt' : 'own'}`}
        initial={reduced ? undefined : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: reduced ? 0 : idx * 0.04 }}
      >
        <Card className="h-full flex flex-col justify-between gap-4 hover:shadow-[var(--shadow-lifted)]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-extrabold bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  {item.product.step}
                </span>
              </div>

              {item.ownedOnShelf ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)]">
                  <Check className="w-3 h-3" aria-hidden="true" />
                  You have this
                </span>
              ) : isOptional ? (
                <Chip>
                  {item.product.priceLabel ? `Optional · ${item.product.priceLabel}` : 'Optional'}
                </Chip>
              ) : null}
            </div>

            <div className="flex items-center gap-3">
              <ProductThumb name={media.name} imageUrl={media.imageUrl} size="md" />
              <h2 className="text-lg font-extrabold tracking-tight m-0">{media.name}</h2>
            </div>

            <p className="text-sm text-[var(--ink-muted)] m-0 leading-relaxed">{item.reason}</p>
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
              {slot === 'pm' ? (
                <Moon className="w-3.5 h-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
              )}
              {item.schedule}
            </span>
            {isOptional && (
              <span className="text-[var(--ink-muted)] font-medium">Skip it anytime</span>
            )}
          </div>
        </Card>
      </motion.div>
    );
  };

  return (
    <div className="max-w-[780px] mx-auto space-y-6">
      {/* Editorial Hero Header */}
      <Card className="p-6 sm:p-8 space-y-5 relative overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ProfileAvatar hasFaceAvatar={hasFaceAvatar} fallbackGender={gender} size={54} />
            <div className="space-y-0.5">
              {name && (
                <span className="block text-xs font-semibold text-[var(--ink-muted)]">
                  Built for {name}
                </span>
              )}
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] m-0">
                Your draft routine
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setChangingMode((v) => !v);
                setPendingIntent(plan.intent);
              }}
            >
              <ArrowLeftRight className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Change my mind
            </Button>
            <Button type="button" variant="secondary" onClick={() => window.print()}>
              <Printer className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Print plan
            </Button>
          </div>
        </div>

        {/* Mode Switcher with live diff preview */}
        {changingMode && (
          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card-muted)]/60 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Switch journey mode
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                No pressure to buy. Your streak counts the same either way.
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {INTENT_OPTIONS.map((opt) => {
                const selected = (pendingIntent ?? plan.intent) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPendingIntent(opt.id)}
                    className={`text-left p-3 rounded-[14px] border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--green-btn)] bg-[var(--green-soft)]/50'
                        : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--ink-muted)]'
                    }`}
                  >
                    <div className="text-sm font-bold text-[var(--ink)]">{opt.label}</div>
                    <div className="text-xs text-[var(--ink-muted)] mt-0.5">{opt.desc}</div>
                  </button>
                );
              })}
            </div>

            {previewDiff && (
              <Notice tone="sky">
                <div className="space-y-1 text-xs">
                  <strong>Preview changes before applying:</strong>
                  {previewDiff.diff.addedNames.length > 0 && (
                    <div>Added: {previewDiff.diff.addedNames.join(', ')}</div>
                  )}
                  {previewDiff.diff.removedNames.length > 0 && (
                    <div>Removed: {previewDiff.diff.removedNames.join(', ')}</div>
                  )}
                  {previewDiff.diff.addedNames.length === 0 &&
                    previewDiff.diff.removedNames.length === 0 && (
                      <div>Your routine steps stay the same; only suggestions change.</div>
                    )}
                  <div>
                    Cart change:{' '}
                    {previewDiff.diff.cartDelta === 0
                      ? 'No change'
                      : previewDiff.diff.cartDelta > 0
                        ? `+₹${previewDiff.diff.cartDelta}`
                        : `-₹${Math.abs(previewDiff.diff.cartDelta)}`}
                  </div>
                </div>
              </Notice>
            )}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={!pendingIntent || pendingIntent === plan.intent}
                onClick={handleApplyIntent}
              >
                Apply mode change
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setChangingMode(false);
                  setPendingIntent(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Rationale & Timeline strip */}
        <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card-muted)]/60 p-4 border-l-4 border-l-[var(--green-btn)]">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--green-btn)] dark:text-[var(--green-light)] mb-1">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Why this protocol</span>
            </div>
            <p className="text-sm text-[var(--ink)] m-0 leading-relaxed">{plan.whyRule}</p>
          </div>

          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card-muted)]/60 p-4 flex flex-col justify-center">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink-muted)] mb-1">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Expected cadence</span>
            </div>
            <p className="text-sm font-semibold text-[var(--ink)] m-0">{plan.timeline}</p>
          </div>
        </div>

        {plan.noNewProductsNeeded && !isTrackOnly && (
          <Notice tone="sky">
            <strong>That’s a great base. You may not need anything new.</strong> Your shelf already
            covers what your profile needs.
          </Notice>
        )}

        {plan.warnings.length > 0 && (
          <Notice tone="warn">
            <strong>Gentle note:</strong> {plan.warnings.join(' ')}
          </Notice>
        )}
      </Card>

      {/* Interactive AM / PM Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <span className="text-sm font-bold text-[var(--ink)]">
          {plan.items.length} tailored steps
          {ownedItems.length > 0 ? ` · ${ownedItems.length} already on shelf` : ''}
        </span>

        <div
          role="tablist"
          aria-label="Filter routine by time of day"
          className="inline-flex items-center p-1 rounded-full border border-[var(--border)] bg-[var(--card)]"
        >
          {(
            [
              { id: 'all', label: 'All steps', icon: null },
              { id: 'am', label: 'Morning', icon: Sun },
              { id: 'pm', label: 'Night', icon: Moon }
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--green-btn)] text-white'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* What You Have */}
      {visibleOwned.length > 0 && (
        <section aria-label="What you have" className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--ink-muted)] px-1 m-0">
            What you have
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {visibleOwned.map((item, idx) => renderStepCard(item, idx, false))}
          </div>
        </section>
      )}

      {/* Could Add (Optional) — never shown in track mode */}
      {visibleSuggested.length > 0 && (
        <section aria-label="Could add" className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--ink-muted)] px-1 m-0">
            {plan.intent === 'plan' ? 'Recommended steps' : 'Could add (Optional)'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {visibleSuggested.map((item, idx) =>
              renderStepCard(item, visibleOwned.length + idx, plan.intent !== 'plan')
            )}
          </div>
        </section>
      )}

      {/* Plan-End Action Dock */}
      <Card className="p-6 space-y-4">
        {!isTrackOnly && visibleSuggested.length > 0 && (
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--border)]">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              Optional suggested items total
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
                ₹{plan.cartTotal}
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                {ownedItems.length > 0 ? 'excluding what you already own' : 'demo estimate'}
              </span>
            </div>
          </div>
        )}

        {cartAdded && (
          <Notice tone="sky">
            Suggested items added to your demo cart. You can still start or adjust anytime.
          </Notice>
        )}

        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant={plan.intent === 'plan' ? 'secondary' : 'primary'}
            onClick={() => navigate('/be-bodywise/today')}
          >
            Start my routine with what I have
          </Button>

          {!isTrackOnly && visibleSuggested.length > 0 && (
            <Button
              type="button"
              variant={plan.intent === 'plan' ? 'primary' : 'secondary'}
              onClick={() => setCartAdded(true)}
            >
              Add the suggested items to my cart
            </Button>
          )}

          <Button type="button" variant="secondary" onClick={handleTrackStreakOnly}>
            Just track my streak
          </Button>
        </div>

        <p className="text-xs text-[var(--ink-muted)] m-0">
          Draft protocol, to be validated by Be Bodywise specialists. Not medical advice.
        </p>
      </Card>
    </div>
  );
}
