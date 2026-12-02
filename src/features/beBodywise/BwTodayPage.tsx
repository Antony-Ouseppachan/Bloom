import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, Check } from 'lucide-react';
import { BRAND } from '@/brand/constants';
import { resolveProductMedia } from '@/data/productMedia';
import { adaptBwPlan } from '@/domain/beBodywise/specialistEngine';
import { canShowWeeklySuggestion, estimateRunway } from '@/domain/shelf/runway';
import { computeStreak } from '@/domain/streak/streakEngine';
import { todayLocalISO } from '@/lib/date';
import { PetalsBalanceModal } from '@/features/brandJourney/PetalsBalanceModal';
import { ProfileAvatar } from '@/features/checkup/face/ProfileAvatar';
import { getMythLevelAndBadges, useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import {
  AnimatedNumber,
  Button,
  Card,
  Chip,
  Notice,
  PetalBurst,
  PlantIllustration,
  ProductThumb
} from '@/ui';

export function BwTodayPage() {
  const navigate = useNavigate();
  const plan = useBeBodywiseStore((s) => s.plan);
  const profile = useBeBodywiseStore((s) => s.profile);
  const gender = useBeBodywiseStore((s) => s.gender);
  const hasFaceAvatar = useBeBodywiseStore((s) => s.hasFaceAvatar);
  const shelf = useBeBodywiseStore((s) => s.shelf);
  const dismissedRunwayIds = useBeBodywiseStore((s) => s.dismissedRunwayIds);
  const lastSuggestionDismissedAt = useBeBodywiseStore((s) => s.lastSuggestionDismissedAt);
  const startDate = useBeBodywiseStore((s) => s.startDate);
  const log = useBeBodywiseStore((s) => s.log);
  const checkups = useBeBodywiseStore((s) => s.checkups);
  const completedStepsDate = useBeBodywiseStore((s) => s.completedStepsDate);
  const completedStepIds = useBeBodywiseStore((s) => s.completedStepIds);
  const petals = useBeBodywiseStore((s) => s.petals);
  const mythPoints = useBeBodywiseStore((s) => s.mythPoints);
  const mythDailyDate = useBeBodywiseStore((s) => s.mythDailyDate);
  const mythDailyAnsweredIds = useBeBodywiseStore((s) => s.mythDailyAnsweredIds);
  const mythCorrectCount = useBeBodywiseStore((s) => s.mythCorrectCount);
  const toggleTodayStep = useBeBodywiseStore((s) => s.toggleTodayStep);
  const logRestDay = useBeBodywiseStore((s) => s.logRestDay);
  const retireShelfItem = useBeBodywiseStore((s) => s.retireShelfItem);
  const dismissRunwayItem = useBeBodywiseStore((s) => s.dismissRunwayItem);
  const dismissWeeklySuggestion = useBeBodywiseStore((s) => s.dismissWeeklySuggestion);
  const setSuggestions = useBeBodywiseStore((s) => s.setSuggestions);

  const [burstKey, setBurstKey] = useState(0);
  const [petalsOpen, setPetalsOpen] = useState(false);
  const stats = computeStreak(startDate, log);
  const today = todayLocalISO();
  const dailyDoneCount = mythDailyDate === today ? mythDailyAnsweredIds.length : 0;
  const { level: mythLevel, badges: mythBadges } = getMythLevelAndBadges(
    mythPoints,
    mythCorrectCount,
    dailyDoneCount
  );
  const activeStepIds = completedStepsDate === today ? completedStepIds : [];
  const currentWeek = Math.floor(stats.totalDaysSinceStart / 7);
  const weeklyCount = checkups.filter((c) => c.kind !== 'snap').length;
  const weeklyDue = weeklyCount <= currentWeek;

  if (!plan || plan.safetyGate.blocked) {
    return (
      <Card className="max-w-[600px] mx-auto text-center space-y-3">
        <h1 className="text-2xl font-extrabold m-0">Start your Be Bodywise routine</h1>
        <Link to="/be-bodywise/start" className="inline-block">
          <Button type="button">Begin onboarding</Button>
        </Link>
      </Card>
    );
  }

  const totalSteps = plan.items.length;
  const tickedCount = stats.doneToday
    ? totalSteps
    : plan.items.filter((item) => activeStepIds.includes(item.product.id)).length;
  const latestRating = checkups[checkups.length - 1]?.rating ?? null;
  const coachNote = adaptBwPlan(latestRating, stats.consistencyPct, profile?.intent);
  const lowShelfMatch = (shelf ?? [])
    .filter((item) => !(dismissedRunwayIds ?? []).includes(item.id))
    .map((item) => ({ item, runway: estimateRunway(item) }))
    .find(({ runway }) => runway.isLow);
  const suggestedItems = plan.suggestedItems ?? plan.items.filter((i) => !i.ownedOnShelf);
  const showWeeklySuggestion =
    Boolean(profile) &&
    profile?.intent !== 'track' &&
    !plan.noNewProductsNeeded &&
    suggestedItems.length > 0 &&
    !lowShelfMatch &&
    canShowWeeklySuggestion(profile?.suggestions ?? 'on', lastSuggestionDismissedAt ?? null, today);
  const topSuggestion = showWeeklySuggestion ? suggestedItems[0] : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ProfileAvatar hasFaceAvatar={hasFaceAvatar} fallbackGender={gender} size={44} />
          <h1 className="text-3xl font-extrabold m-0">Today’s routine</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {mythPoints > 0 && (
            <Chip className="text-xs px-3 py-1.5">
              Lv {mythLevel.num} · {mythLevel.title} · {mythPoints} pts
              {mythBadges.length > 0 ? ` · ${mythBadges.length} badge(s)` : ''}
            </Chip>
          )}
          <button
            type="button"
            aria-label={`${petals} ${BRAND.currency.plural} — View Petals balance`}
            onClick={() => setPetalsOpen(true)}
            className="cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--green-btn)]"
          >
            <Chip tone="green" className="text-base px-4 py-2 hover:opacity-90 transition-opacity">
              🌸 <AnimatedNumber value={petals} /> {BRAND.currency.plural}
            </Chip>
          </button>
        </div>
      </div>

      {weeklyDue && (
        <Notice tone="warn">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Week {currentWeek} photo check-in is due</strong> (mandatory weekly check-in).
            </span>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/be-bodywise/progress')}
            >
              Log weekly photo
            </Button>
          </div>
        </Notice>
      )}

      {stats.paused && (
        <Notice tone="warn">
          <strong>{BRAND.pausedMessage}</strong> Missed days only pause your bloom — never reset.
        </Notice>
      )}

      {lowShelfMatch && (
        <Notice tone="sky">
          <div className="space-y-2.5">
            <p className="text-sm m-0">
              Your <strong>{lowShelfMatch.item.name}</strong> may run out in about{' '}
              {lowShelfMatch.runway.avgDays} days ({lowShelfMatch.runway.label}). Want to plan a
              refill?
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => dismissRunwayItem(lowShelfMatch.item.id)}
              >
                Remind me later
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => retireShelfItem(lowShelfMatch.item.id)}
              >
                I’m done with this product
              </Button>
              {profile?.suggestions !== 'off' && (
                <Button type="button" onClick={() => navigate('/be-bodywise/plan')}>
                  Show options
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/be-bodywise/shelf')}
              >
                Switch to something I already own
              </Button>
            </div>
          </div>
        </Notice>
      )}

      {topSuggestion &&
        (() => {
          const suggestionMedia = resolveProductMedia(
            topSuggestion.product.id,
            topSuggestion.product.name,
            topSuggestion.product.imageUrl
          );
          return (
            <Notice tone="sky">
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <ProductThumb
                    name={suggestionMedia.name}
                    imageUrl={suggestionMedia.imageUrl}
                    size="sm"
                  />
                  <p className="text-sm m-0">
                    <strong>Optional idea:</strong> {suggestionMedia.name} — {topSuggestion.reason}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      dismissWeeklySuggestion();
                      navigate('/be-bodywise/plan');
                    }}
                  >
                    View in plan
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => dismissWeeklySuggestion()}
                  >
                    Remind next week
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setSuggestions('off')}>
                    Don’t show product ideas
                  </Button>
                </div>
              </div>
            </Notice>
          );
        })()}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="text-center flex flex-col items-center relative">
          <PetalBurst triggerKey={burstKey} />
          <PlantIllustration stage={stats.stage} paused={stats.paused} size={168} />
          <h2 className="text-xl font-extrabold mt-2 mb-1">{stats.stageLabel} stage</h2>
          <p className="text-sm text-[var(--ink-muted)] mb-4">
            {stats.doneCount} days completed · {stats.consistencyPct}% consistency
          </p>
          <div className="w-full space-y-2.5">
            <Button type="button" fullWidth disabled>
              {stats.doneToday
                ? '✓ Done for today'
                : `Tick all steps to complete (${tickedCount}/${totalSteps})`}
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={stats.doneToday || stats.restUsedThisWeek}
              onClick={() => logRestDay()}
            >
              {stats.restUsedThisWeek
                ? 'Free rest day used this week'
                : 'Take 1 free rest day this week'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => navigate('/be-bodywise/progress')}
            >
              <Camera className="w-4 h-4 mr-1.5" aria-hidden="true" />
              {weeklyDue ? `Log Week ${currentWeek} photo` : 'Snap a photo anytime'}
            </Button>
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold m-0">Your steps today</h2>
            <span className="text-xs font-bold text-[var(--ink-muted)]">
              {tickedCount}/{totalSteps} ticked
            </span>
          </div>
          <div className="space-y-2">
            {plan.items.map((item) => {
              const checked = stats.doneToday || activeStepIds.includes(item.product.id);
              const media = resolveProductMedia(
                item.product.id,
                item.product.name,
                item.product.imageUrl
              );
              return (
                <button
                  key={item.product.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  disabled={stats.doneToday}
                  onClick={() => {
                    const completedNow = toggleTodayStep(item.product.id);
                    if (completedNow) {
                      setBurstKey((k) => k + 1);
                    }
                  }}
                  className={`w-full text-left p-3 rounded-[16px] border-[1.5px] flex items-center justify-between gap-3 transition-colors ${
                    stats.doneToday ? 'cursor-default' : 'cursor-pointer'
                  } ${
                    checked
                      ? 'border-[var(--green-btn)] bg-[var(--green-soft)]/55'
                      : 'border-[var(--border)] bg-[var(--card-muted)] hover:border-[var(--green-btn)]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'border-[var(--green-btn)] bg-[var(--green-btn)] text-white'
                          : 'border-[var(--border)] bg-[var(--card)]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </span>
                    <ProductThumb name={media.name} imageUrl={media.imageUrl} size="sm" />
                    <div className="min-w-0">
                      <div
                        className={`font-bold text-sm truncate ${
                          checked ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'
                        }`}
                      >
                        {media.name}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">{item.schedule}</div>
                    </div>
                  </div>
                  <Chip tone="green">{item.product.when}</Chip>
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <p className="text-sm text-[var(--ink)] m-0">
          <strong>Coach note:</strong> {coachNote}
        </p>
      </Card>

      <PetalsBalanceModal
        open={petalsOpen}
        onClose={() => setPetalsOpen(false)}
        brandName="Be Bodywise"
        petals={petals}
        doneCount={stats.doneCount}
        mythCorrectCount={mythCorrectCount}
        stageLabel={stats.stageLabel}
      />
    </div>
  );
}
