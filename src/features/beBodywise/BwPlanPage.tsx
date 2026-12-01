import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Clock, Moon, Printer, Sparkles, Sun } from 'lucide-react';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, Notice } from '@/ui';
import { Avatar3D } from './Avatar3D';

type TimeFilter = 'all' | 'am' | 'pm';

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
  const gender = useBeBodywiseStore((s) => s.gender);
  const name = useBeBodywiseStore((s) => s.name);
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState<TimeFilter>('all');

  if (!plan || !profile) {
    return (
      <Card className="max-w-[600px] mx-auto text-center space-y-3">
        <h1 className="text-2xl font-extrabold m-0">No Be Bodywise plan yet</h1>
        <p className="text-sm text-[var(--ink-muted)] m-0">
          Complete the quick Skin or Hair quiz to generate your draft protocol.
        </p>
        <Link to="/be-bodywise/start" className="inline-block">
          <Button type="button">Start Be Bodywise quiz</Button>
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

  const ownedCount = plan.items.filter((i) => i.ownedOnShelf).length;
  const visibleItems = plan.items.filter((item) => {
    if (filter === 'all') return true;
    const slot = getTimeSlot(item.schedule);
    return slot === 'both' || slot === filter;
  });

  return (
    <div className="max-w-[780px] mx-auto space-y-6">
      {/* Editorial Hero Header */}
      <Card className="p-6 sm:p-8 space-y-5 relative overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {gender && <Avatar3D variant={gender} selected size={54} />}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone="green">
                  {plan.tier} tier · {profile.track === 'skin' ? 'Skin' : 'Hair'}
                </Chip>
                {name && (
                  <span className="text-xs font-semibold text-[var(--ink-muted)]">
                    Built for {name}
                  </span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] m-0">
                Your draft routine
              </h1>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => window.print()}
            className="no-print"
          >
            <Printer className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Print plan
          </Button>
        </div>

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
          {ownedCount > 0 ? ` · ${ownedCount} already on shelf` : ''}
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

      {/* Routine Step Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleItems.map((item, idx) => {
          const slot = getTimeSlot(item.schedule);
          return (
            <motion.div
              key={item.product.id}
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
                        On shelf
                      </span>
                    ) : (
                      <Chip>{item.product.priceLabel}</Chip>
                    )}
                  </div>

                  <h2 className="text-lg font-extrabold tracking-tight m-0">{item.product.name}</h2>

                  <p className="text-sm text-[var(--ink-muted)] m-0 leading-relaxed">
                    {item.reason}
                  </p>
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
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Kit Summary & Action Dock */}
      <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Estimated kit total
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-[var(--ink)]">
              ₹{plan.cartTotal}
            </span>
            <span className="text-xs text-[var(--ink-muted)]">
              {ownedCount > 0 ? 'excluding shelf items' : 'placeholder pricing'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button type="button" variant="secondary" onClick={() => navigate('/be-bodywise/shelf')}>
            I already own some of these
          </Button>
          <Button type="button" onClick={() => navigate('/be-bodywise/today')}>
            Start daily routine
          </Button>
        </div>
      </Card>
    </div>
  );
}
