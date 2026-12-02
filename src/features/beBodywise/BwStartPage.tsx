import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Minus, Plus, Upload } from 'lucide-react';
import { ConsentScreen } from '@/features/checkup/face/ConsentScreen';
import { EnrolFlow } from '@/features/checkup/face/EnrolFlow';
import { ProfileAvatar } from '@/features/checkup/face/ProfileAvatar';
import { processPhotoOnDevice } from '@/lib/image/processPhoto';
import { useBeBodywiseStore, type BwGender } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, Notice } from '@/ui';
import { Avatar3D, FullAvatar3D } from './Avatar3D';

type StartStep = 'gender' | 'age' | 'name' | 'photo' | 'track';

const GENDER_OPTIONS: { id: BwGender; label: string; hint: string }[] = [
  { id: 'female', label: 'Woman', hint: 'Hormonal & barrier focus' },
  { id: 'male', label: 'Man', hint: 'Scalp & oil balance focus' },
  { id: 'non-binary', label: 'Non-binary', hint: 'Balanced skin & hair care' }
];

const AGE_PRESETS: { label: string; value: number }[] = [
  { label: 'Under 18', value: 16 },
  { label: '18–24', value: 21 },
  { label: '25–34', value: 29 },
  { label: '35–44', value: 39 },
  { label: '45+', value: 48 }
];

export function BwStartPage() {
  const gender = useBeBodywiseStore((s) => s.gender);
  const storedAge = useBeBodywiseStore((s) => s.age);
  const storedName = useBeBodywiseStore((s) => s.name);
  const isAdult = useBeBodywiseStore((s) => s.isAdult);
  const setGender = useBeBodywiseStore((s) => s.setGender);
  const setAge = useBeBodywiseStore((s) => s.setAge);
  const setName = useBeBodywiseStore((s) => s.setName);
  const setAdult = useBeBodywiseStore((s) => s.setAdult);
  const startTrack = useBeBodywiseStore((s) => s.startTrack);
  const profile = useBeBodywiseStore((s) => s.profile);
  const faceCheckConsent = useBeBodywiseStore((s) => s.faceCheckConsent);
  const hasFaceReference = useBeBodywiseStore((s) => s.hasFaceReference);
  const hasFaceAvatar = useBeBodywiseStore((s) => s.hasFaceAvatar);
  const checkups = useBeBodywiseStore((s) => s.checkups);
  const setFaceConsent = useBeBodywiseStore((s) => s.setFaceConsent);
  const saveFaceEnrolment = useBeBodywiseStore((s) => s.saveFaceEnrolment);
  const addWeeklyPhoto = useBeBodywiseStore((s) => s.addWeeklyPhoto);
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const [step, setStep] = useState<StartStep>(() =>
    isAdult === true && gender ? 'track' : 'gender'
  );
  const [genderDraft, setGenderDraft] = useState<BwGender>(gender ?? 'female');
  const [ageDraft, setAgeDraft] = useState<number>(storedAge ?? 24);
  const [nameDraft, setNameDraft] = useState<string>(storedName);
  const [photoError, setPhotoError] = useState<string | null>(null);

  if (isAdult === false) {
    return (
      <Card className="max-w-[600px] mx-auto space-y-4">
        <Chip tone="warn">18+ only</Chip>
        <h1 className="text-3xl font-extrabold m-0">General care tips for under 18</h1>
        <p className="text-[var(--ink-muted)] m-0">
          Personalised product plans are built for adults (18+). Gentle basics work best for younger
          skin and hair:
        </p>
        <ul className="list-disc pl-5 text-sm space-y-1.5 text-[var(--ink)]">
          <li>Use a mild, fragrance-free wash and avoid layering strong exfoliating acids.</li>
          <li>Wear daily sunscreen when outdoors.</li>
          <li>Ask a parent or dermatologist before starting active treatments.</li>
        </ul>
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setAdult(true);
              setAge(Math.max(18, ageDraft));
              setStep('name');
            }}
          >
            I am 18 or older
          </Button>
        </div>
      </Card>
    );
  }

  const stepIndex = ['gender', 'age', 'name', 'photo', 'track'].indexOf(step);

  const handleConfirmGender = () => {
    setGender(genderDraft);
    setStep('age');
  };

  const handleConfirmAge = () => {
    setAge(ageDraft);
    if (ageDraft >= 18) {
      setStep('name');
    }
  };

  const handleConfirmName = (e?: React.FormEvent) => {
    e?.preventDefault();
    setName(nameDraft);
    setStep('photo');
  };

  const handleSimpleWeek0Upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const processed = await processPhotoOnDevice(file);
      await addWeeklyPhoto(
        processed.blob,
        3,
        'Week 0 baseline',
        undefined,
        'weekly',
        'skipped',
        false
      );
      URL.revokeObjectURL(processed.previewUrl);
      setStep('track');
    } catch {
      setPhotoError('Could not process that photo. Please try a JPEG or PNG.');
    }
  };

  return (
    <div className="space-y-8 max-w-[680px] mx-auto pt-2">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] leading-[1.08] m-0">
          Let’s prep you.
        </h1>
        <div
          className="flex items-center gap-1.5 shrink-0"
          aria-label={`Step ${stepIndex + 1} of 5`}
        >
          {[0, 1, 2, 3, 4].map((idx) => (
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
                {/* Left: Vertical option selection */}
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold m-0">Who are we building this for?</h2>
                    <p className="text-sm text-[var(--ink-muted)] m-0">
                      Select an option to preview your avatar.
                    </p>
                  </div>

                  <div role="radiogroup" aria-label="Gender" className="flex flex-col gap-2.5">
                    {GENDER_OPTIONS.map((opt) => {
                      const active = genderDraft === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setGenderDraft(opt.id)}
                          className={`relative w-full text-left px-4 py-3.5 rounded-[18px] border-[1.5px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--green-btn)] ${
                            active
                              ? 'border-[var(--green-btn)] bg-[var(--green-soft)]/55 text-[var(--ink)]'
                              : 'border-[var(--border)] bg-[var(--card-muted)]/60 text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--green-btn)]/50'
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
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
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

                  <Button type="button" fullWidth onClick={handleConfirmGender}>
                    Continue
                    <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                  </Button>
                </div>

                {/* Right: Single stage frame with live morphing full-body 3D avatar */}
                <div className="relative rounded-[24px] border border-[var(--border)] bg-[var(--card-muted)]/60 min-h-[268px] flex flex-col items-center justify-center p-4 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <FullAvatar3D key={genderDraft} variant={genderDraft} />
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
                  <h2 className="text-xl font-bold m-0">How old are you?</h2>
                  <p className="text-sm text-[var(--ink-muted)] m-0">
                    Helps calibrate active strength and routine pace.
                  </p>
                </div>
                {gender && <Avatar3D variant={gender} selected size={60} />}
              </div>

              <div className="flex items-center justify-center gap-5 py-2">
                <button
                  type="button"
                  aria-label="Decrease age"
                  onClick={() => setAgeDraft((a) => Math.max(13, a - 1))}
                  className="w-11 h-11 rounded-full border border-[var(--border)] bg-[var(--card-muted)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--green-btn)] transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <div className="text-center min-w-[96px]">
                  <span className="text-5xl font-extrabold tracking-tight tabular-nums text-[var(--ink)]">
                    {ageDraft}
                  </span>
                  <span className="block text-xs font-semibold text-[var(--ink-muted)] mt-0.5">
                    years
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Increase age"
                  onClick={() => setAgeDraft((a) => Math.min(80, a + 1))}
                  className="w-11 h-11 rounded-full border border-[var(--border)] bg-[var(--card-muted)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--green-btn)] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <input
                type="range"
                min={13}
                max={80}
                value={ageDraft}
                aria-label="Your age"
                onChange={(e) => setAgeDraft(Number(e.target.value))}
                className="w-full accent-[var(--green-btn)] cursor-pointer"
              />

              <div className="flex flex-wrap gap-2">
                {AGE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setAgeDraft(preset.value)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      (preset.value < 18 && ageDraft < 18) ||
                      (preset.value >= 18 && Math.abs(ageDraft - preset.value) <= 4)
                        ? 'border-[var(--green-btn)] bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)]'
                        : 'border-[var(--border)] bg-[var(--card-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <Button type="button" variant="secondary" onClick={() => setStep('gender')}>
                  <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
                  Back
                </Button>
                <Button type="button" onClick={handleConfirmAge}>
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
              <form onSubmit={handleConfirmName} className="space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold m-0">How do I call you?</h2>
                    <p className="text-sm text-[var(--ink-muted)] m-0">
                      Just a first name or nickname works.
                    </p>
                  </div>
                  {gender && <Avatar3D variant={gender} selected size={60} />}
                </div>

                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Type your name..."
                    aria-label="How do I call you?"
                    maxLength={32}
                    className="w-full rounded-[18px] border-[1.5px] border-[var(--border)] bg-[var(--card-muted)] px-4 py-3.5 text-lg font-semibold text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--green-btn)] transition-colors"
                  />
                  {nameDraft.trim() && (
                    <p className="text-xs font-semibold text-[var(--green-btn)] dark:text-[var(--green-light)] m-0 px-1">
                      Hey {nameDraft.trim()}, let’s build your routine.
                    </p>
                  )}
                </div>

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

        {step === 'photo' && (
          <motion.section
            key="step-photo"
            initial={reduced ? undefined : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            {faceCheckConsent === 'unset' ? (
              <ConsentScreen
                onConsent={() => setFaceConsent('granted')}
                onSkip={() => setFaceConsent('skipped')}
              />
            ) : faceCheckConsent === 'granted' && !hasFaceReference ? (
              <EnrolFlow
                onComplete={async (gallery, avatarBlob, baselineBlob) => {
                  await saveFaceEnrolment(gallery, avatarBlob);
                  await addWeeklyPhoto(
                    baselineBlob,
                    3,
                    'Week 0 baseline',
                    undefined,
                    'weekly',
                    'match',
                    false
                  );
                  setStep('track');
                }}
                onCancel={() => {
                  setFaceConsent('skipped');
                  setStep('track');
                }}
              />
            ) : (
              <Card className="p-6 space-y-4">
                <Chip tone="green">Week 0 baseline photo</Chip>
                <h2 className="text-xl font-extrabold m-0">
                  {checkups.length > 0 ? 'Week 0 photo saved' : 'Add your Week 0 photo (optional)'}
                </h2>
                <p className="text-sm text-[var(--ink-muted)] m-0">
                  Your Week 0 photo stays on this device and gives you a clear starting point for
                  your weekly progress.
                </p>
                {photoError && <Notice tone="warn">{photoError}</Notice>}
                <div className="flex flex-wrap gap-2.5">
                  <label className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full border border-[var(--border)] bg-[var(--card-muted)] text-sm font-bold cursor-pointer hover:border-[var(--green-btn)]">
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>Upload Week 0 photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      aria-label="Take or upload Week 0 photo"
                      onChange={(e) => void handleSimpleWeek0Upload(e)}
                      className="sr-only"
                    />
                  </label>
                  <Button type="button" onClick={() => setStep('track')}>
                    Continue to focus
                    <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                  </Button>
                </div>
                <div className="pt-1">
                  <Button type="button" variant="secondary" onClick={() => setStep('name')}>
                    <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
                    Back
                  </Button>
                </div>
              </Card>
            )}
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
            {profile && (
              <Notice>
                Active <strong>{profile.track}</strong> plan.{' '}
                <button
                  type="button"
                  onClick={() => navigate('/be-bodywise/today')}
                  className="underline font-bold cursor-pointer"
                >
                  Jump to Today →
                </button>
              </Notice>
            )}

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ProfileAvatar hasFaceAvatar={hasFaceAvatar} fallbackGender={gender} size={48} />
                <div>
                  <h2 className="text-xl font-bold m-0">
                    {storedName ? `What’s the focus, ${storedName}?` : 'Choose your focus'}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)] m-0">
                    2-minute check · personalised protocol
                  </p>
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
              <Card className="flex flex-col justify-between gap-5">
                <div className="space-y-1.5">
                  <Chip tone="green">Skin</Chip>
                  <h3 className="text-xl font-bold m-0 pt-1">Skin clarity &amp; barrier</h3>
                  <p className="text-sm text-[var(--ink-muted)] m-0">
                    Acne, marks, dullness, or sensitivity.
                  </p>
                </div>
                <Button
                  type="button"
                  fullWidth
                  onClick={() => {
                    startTrack('skin');
                    navigate('/be-bodywise/quiz');
                  }}
                >
                  Start Skin quiz
                </Button>
              </Card>

              <Card className="flex flex-col justify-between gap-5">
                <div className="space-y-1.5">
                  <Chip tone="green">Hair</Chip>
                  <h3 className="text-xl font-bold m-0 pt-1">Hair fall &amp; scalp calm</h3>
                  <p className="text-sm text-[var(--ink-muted)] m-0">
                    Hair fall, thinning, or dandruff.
                  </p>
                </div>
                <Button
                  type="button"
                  fullWidth
                  onClick={() => {
                    startTrack('hair');
                    navigate('/be-bodywise/quiz');
                  }}
                >
                  Start Hair quiz
                </Button>
              </Card>
            </div>

            <p className="text-xs text-[var(--ink-muted)] m-0">
              PCOS, cycle care, intimate care, or pregnancy are out of scope — talk to a doctor
              first.
            </p>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
