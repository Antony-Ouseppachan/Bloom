import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import { BRAND_JOURNEY_CONFIGS, type JourneyBrandId } from '@/data/brands/brandConfigs';
import { Avatar3D, FullAvatar3D } from '@/features/beBodywise/Avatar3D';
import type { BwGender } from '@/store/useBeBodywiseStore';
import { useBrandStore } from '@/store/useBrandStore';
import { Button, Card, Chip, Notice } from '@/ui';

type StartStep = 'gender' | 'age' | 'name' | 'track';

const GENDER_OPTIONS: { id: BwGender; label: string; hint: string }[] = [
  { id: 'female', label: 'Woman', hint: 'Hormonal & barrier focus' },
  { id: 'male', label: 'Man', hint: 'Scalp & oil balance focus' },
  { id: 'non-binary', label: 'Non-binary', hint: 'Balanced care focus' }
];

const KID_AVATAR_OPTIONS: { id: BwGender; label: string; hint: string }[] = [
  { id: 'female', label: 'Girl', hint: 'Playful growth & immunity' },
  { id: 'male', label: 'Boy', hint: 'Active energy & nutrition' },
  { id: 'non-binary', label: 'Baby', hint: 'Gentle everyday care' }
];

const AGE_PRESETS: { label: string; value: number }[] = [
  { label: 'Under 18', value: 16 },
  { label: '18–24', value: 21 },
  { label: '25–34', value: 29 },
  { label: '35–44', value: 39 },
  { label: '45+', value: 48 }
];

const KID_AGE_PRESETS: { label: string; value: number }[] = [
  { label: '2–4 yrs', value: 3 },
  { label: '5–7 yrs', value: 6 },
  { label: '8–10 yrs', value: 9 },
  { label: '11–14 yrs', value: 12 }
];

const BABY_AGE_PRESETS: { label: string; value: number }[] = [
  { label: '0–6 mo', value: 4 },
  { label: '6–12 mo', value: 9 },
  { label: '12–18 mo', value: 15 },
  { label: '18–24 mo', value: 21 }
];

export function BrandStartPage({ brandId }: { brandId: JourneyBrandId }) {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  const slice = useBrandStore((s) => s.brands[brandId]);
  const setGender = useBrandStore((s) => s.setGender);
  const setAge = useBrandStore((s) => s.setAge);
  const setName = useBrandStore((s) => s.setName);
  const setAdult = useBrandStore((s) => s.setAdult);
  const startTrack = useBrandStore((s) => s.startTrack);
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const isKids = brandId === 'little-joys';
  const [step, setStep] = useState<StartStep>(() =>
    slice.isAdult === true && slice.gender ? 'track' : 'gender'
  );
  const [genderDraft, setGenderDraft] = useState<BwGender>(slice.gender ?? cfg.defaultGender);
  const isBaby = isKids && (slice.gender ?? genderDraft) === 'non-binary';
  const [ageDraft, setAgeDraft] = useState<number>(slice.age ?? (isBaby ? 8 : isKids ? 6 : 26));
  const [nameDraft, setNameDraft] = useState<string>(slice.name);

  if (!isKids && slice.isAdult === false) {
    return (
      <Card className="max-w-[600px] mx-auto space-y-4">
        <Chip tone="warn">18+ only</Chip>
        <h1 className="text-3xl font-extrabold m-0">General care tips for under 18</h1>
        <p className="text-[var(--ink-muted)] m-0">
          Personalised product plans are built for adults (18+). Gentle basics work best for younger
          routines:
        </p>
        <ul className="list-disc pl-5 text-sm space-y-1.5 text-[var(--ink)]">
          <li>Stick to mild daily cleansing, balanced meals, and steady sleep.</li>
          <li>Ask a parent or clinician before starting targeted actives or supplements.</li>
        </ul>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setAdult(brandId, true);
            setAge(brandId, Math.max(18, ageDraft));
            setStep('name');
          }}
        >
          I am 18 or older
        </Button>
      </Card>
    );
  }

  const stepIndex = ['gender', 'age', 'name', 'track'].indexOf(step);

  return (
    <div className="space-y-8 max-w-[680px] mx-auto pt-2">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] leading-[1.08] m-0">
            {cfg.name}
          </h1>
          <p className="text-sm text-[var(--ink-muted)] m-0 mt-1">Let’s prep you.</p>
        </div>
        <div
          className="flex items-center gap-1.5 shrink-0"
          aria-label={`Step ${stepIndex + 1} of 4`}
        >
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx <= stepIndex ? 'w-5 bg-[var(--green-btn)]' : 'w-2 bg-[var(--border)]'
              }`}
            />
          ))}
        </div>
      </header>

      <AnimatePresence mode="wait">
        {step === 'gender' && (
          <motion.section
            key="step-gender"
            initial={reduced ? undefined : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
          >
            <Card className="p-5 sm:p-7 overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-[1.05fr_0.95fr] gap-6 items-center">
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold m-0">
                      {isKids ? 'Who is this routine for?' : 'Who are we building this for?'}
                    </h2>
                    <p className="text-sm text-[var(--ink-muted)] m-0">
                      {isKids
                        ? 'Parent-guided kids wellness · pick an avatar.'
                        : 'Select an option to preview your avatar.'}
                    </p>
                  </div>

                  <div role="radiogroup" aria-label="Gender" className="flex flex-col gap-2.5">
                    {(isKids ? KID_AVATAR_OPTIONS : GENDER_OPTIONS).map((opt) => {
                      const active = genderDraft === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setGenderDraft(opt.id)}
                          className={`relative w-full text-left px-4 py-3.5 rounded-[18px] border-[1.5px] transition-colors cursor-pointer ${
                            active
                              ? 'border-[var(--green-btn)] bg-[var(--green-soft)]/55 text-[var(--ink)]'
                              : 'border-[var(--border)] bg-[var(--card-muted)]/60 text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <span className="block font-bold text-sm text-[var(--ink)]">
                                {opt.label}
                              </span>
                              <span className="block text-xs text-[var(--ink-muted)]">
                                {opt.hint}
                              </span>
                            </div>
                            <span
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                active
                                  ? 'border-[var(--green-btn)] bg-[var(--green-btn)]'
                                  : 'border-[var(--border)]'
                              }`}
                            >
                              {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <Button
                    type="button"
                    fullWidth
                    onClick={() => {
                      setGender(brandId, genderDraft);
                      if (isKids) {
                        setAgeDraft(genderDraft === 'non-binary' ? 8 : 6);
                      }
                      setStep('age');
                    }}
                  >
                    Continue
                    <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                  </Button>
                </div>

                <div className="relative rounded-[24px] border border-[var(--border)] bg-[var(--card-muted)]/60 min-h-[268px] flex flex-col items-center justify-center p-4 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <FullAvatar3D key={genderDraft} variant={genderDraft} kid={isKids} />
                  </AnimatePresence>
                </div>
              </div>
            </Card>
          </motion.section>
        )}

        {step === 'age' && (
          <motion.section
            key="step-age"
            initial={reduced ? undefined : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
          >
            <Card className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold m-0">
                    {isKids ? 'How old is your little one?' : 'How old are you?'}
                  </h2>
                  <p className="text-sm text-[var(--ink-muted)] m-0">
                    {isKids
                      ? 'Tailors serving size and daily nutrition.'
                      : 'Helps calibrate routine pace and strength.'}
                  </p>
                </div>
                {slice.gender && <Avatar3D variant={slice.gender} selected size={60} />}
              </div>

              <div className="flex items-center justify-center gap-5 py-2">
                <button
                  type="button"
                  aria-label="Decrease age"
                  onClick={() => setAgeDraft((a) => Math.max(isBaby ? 1 : isKids ? 2 : 13, a - 1))}
                  className="w-11 h-11 rounded-full border border-[var(--border)] bg-[var(--card-muted)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--green-btn)] cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <div className="text-center min-w-[110px]">
                  <span className="text-5xl font-extrabold tracking-tight tabular-nums text-[var(--ink)]">
                    {ageDraft}
                  </span>
                  <span className="block text-xs font-semibold text-[var(--ink-muted)] mt-0.5">
                    {isBaby
                      ? ageDraft === 12
                        ? 'months (1 yr)'
                        : ageDraft === 24
                          ? 'months (2 yrs)'
                          : 'months'
                      : 'years'}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Increase age"
                  onClick={() =>
                    setAgeDraft((a) => Math.min(isBaby ? 24 : isKids ? 14 : 80, a + 1))
                  }
                  className="w-11 h-11 rounded-full border border-[var(--border)] bg-[var(--card-muted)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--green-btn)] cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <input
                type="range"
                min={isBaby ? 1 : isKids ? 2 : 13}
                max={isBaby ? 24 : isKids ? 14 : 80}
                value={ageDraft}
                aria-label="Your age"
                onChange={(e) => setAgeDraft(Number(e.target.value))}
                className="w-full accent-[var(--green-btn)] cursor-pointer"
              />

              <div className="flex flex-wrap gap-2">
                {(isBaby ? BABY_AGE_PRESETS : isKids ? KID_AGE_PRESETS : AGE_PRESETS).map(
                  (preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setAgeDraft(preset.value)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        isBaby
                          ? Math.abs(ageDraft - preset.value) <= 2
                            ? 'border-[var(--green-btn)] bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)]'
                            : 'border-[var(--border)] bg-[var(--card-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          : isKids
                            ? Math.abs(ageDraft - preset.value) <= 1
                              ? 'border-[var(--green-btn)] bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)]'
                              : 'border-[var(--border)] bg-[var(--card-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                            : (preset.value < 18 && ageDraft < 18) ||
                                (preset.value >= 18 && Math.abs(ageDraft - preset.value) <= 4)
                              ? 'border-[var(--green-btn)] bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)]'
                              : 'border-[var(--border)] bg-[var(--card-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <Button type="button" variant="secondary" onClick={() => setStep('gender')}>
                  <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setAge(brandId, ageDraft);
                    if (isKids) {
                      setAdult(brandId, true);
                      setStep('name');
                    } else if (ageDraft >= 18) {
                      setStep('name');
                    }
                  }}
                >
                  Continue
                  <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                </Button>
              </div>
            </Card>
          </motion.section>
        )}

        {step === 'name' && (
          <motion.section
            key="step-name"
            initial={reduced ? undefined : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
          >
            <Card>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setName(brandId, nameDraft);
                  setStep('track');
                }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold m-0">
                      {isKids ? 'What’s your little one’s name?' : 'How do I call you?'}
                    </h2>
                    <p className="text-sm text-[var(--ink-muted)] m-0">
                      Just a first name or nickname works.
                    </p>
                  </div>
                  {slice.gender && <Avatar3D variant={slice.gender} selected size={60} />}
                </div>

                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Type your name..."
                  aria-label="How do I call you?"
                  maxLength={32}
                  className="w-full rounded-[18px] border-[1.5px] border-[var(--border)] bg-[var(--card-muted)] px-4 py-3.5 text-lg font-semibold text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--green-btn)]"
                />

                <div className="flex items-center justify-between gap-3 pt-1">
                  <Button type="button" variant="secondary" onClick={() => setStep('age')}>
                    <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
                    Back
                  </Button>
                  <Button type="submit">
                    {nameDraft.trim() ? 'Continue' : 'Skip for now'}
                    <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                  </Button>
                </div>
              </form>
            </Card>
          </motion.section>
        )}

        {step === 'track' && (
          <motion.section
            key="step-track"
            initial={reduced ? undefined : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            {slice.profile && (
              <Notice>
                Active plan ready.{' '}
                <button
                  type="button"
                  onClick={() => navigate(`${cfg.basePath}/today`)}
                  className="underline font-bold cursor-pointer"
                >
                  Jump to Today →
                </button>
              </Notice>
            )}

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {slice.gender && <Avatar3D variant={slice.gender} selected size={48} />}
                <div>
                  <h2 className="text-xl font-bold m-0">
                    {slice.name ? `What’s the focus, ${slice.name}?` : 'Choose your focus'}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)] m-0">5-question quick check</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep('gender')}
                className="text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] underline cursor-pointer"
              >
                Edit profile
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {cfg.tracks.map((track) => (
                <Card key={track.id} className="flex flex-col justify-between gap-5">
                  <div className="space-y-1.5">
                    <Chip tone="green">{track.chip}</Chip>
                    <h3 className="text-xl font-bold m-0 pt-1">{track.title}</h3>
                    <p className="text-sm text-[var(--ink-muted)] m-0">{track.description}</p>
                  </div>
                  <Button
                    type="button"
                    fullWidth
                    onClick={() => {
                      startTrack(brandId, track.id);
                      navigate(`${cfg.basePath}/quiz`);
                    }}
                  >
                    {track.cta}
                  </Button>
                </Card>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
