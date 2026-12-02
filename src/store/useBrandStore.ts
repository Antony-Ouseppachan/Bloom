import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  BRAND_JOURNEY_CONFIGS,
  type BrandProduct,
  type BrandQuizQuestion,
  type JourneyBrandId
} from '@/data/brands/brandConfigs';
import { earnSeeds } from '@/domain/rewards/rewardsEngine';
import { updateReferenceGallery, type FaceReferenceEntry } from '@/domain/face/match';
import { restDayRule } from '@/domain/streak/streakEngine';
import type { CheckupRecord, LogEntry, SamePersonStatus } from '@/domain/types';
import type { ShelfPrescription } from '@/features/brandJourney/PrescriptionSection';
import { systemClock, todayLocalISO, type Clock } from '@/lib/date';
import { safeLocalStorage } from '@/lib/storage/localStorageAdapter';
import {
  clearAllFaceData,
  clearAllPhotos,
  deletePhotoByKey,
  getFaceGallery,
  saveFaceAvatar,
  saveFaceGallery,
  savePhoto
} from '@/lib/storage/photoStore';
import type { BwGender } from './useBeBodywiseStore';

export interface BrandShelfItem {
  id: string;
  name: string;
  step: BrandProduct['step'];
  catalogId?: string;
}

export interface BrandPlanItem {
  product: BrandProduct;
  reason: string;
  schedule: string;
  ownedOnShelf: boolean;
}

export interface BrandPlanResult {
  safetyGate: {
    blocked: boolean;
    reasons: string[];
  };
  tier: 'Minimal' | 'Complete';
  items: BrandPlanItem[];
  cartTotal: number;
  whyRule: string;
  timeline: string;
}

export interface BrandProfile {
  track: string;
  answers: Record<string, string>;
  flags: string[];
}

export interface BrandSliceState {
  gender: BwGender | null;
  age: number | null;
  name: string;
  isAdult: boolean | null;
  track: string | null;
  quizStep: number;
  quizAnswers: Record<string, string>;
  profile: BrandProfile | null;
  plan: BrandPlanResult | null;
  shelf: BrandShelfItem[];
  startDate: string | null;
  log: LogEntry[];
  completedStepsDate: string | null;
  completedStepIds: string[];
  petals: number;
  mythPoints: number;
  mythDailyDate: string | null;
  mythDailyAnsweredIds: string[];
  mythCorrectCount: number;
  checkups: CheckupRecord[];
  prescriptions: ShelfPrescription[];
  faceCheckConsent?: 'unset' | 'granted' | 'skipped';
  hasFaceReference?: boolean;
  hasFaceAvatar?: boolean;
  avatarUpdatedAt?: number;
}

export function createInitialBrandSlice(): BrandSliceState {
  return {
    gender: null,
    age: null,
    name: '',
    isAdult: null,
    track: null,
    quizStep: 0,
    quizAnswers: {},
    profile: null,
    plan: null,
    shelf: [],
    startDate: null,
    log: [],
    completedStepsDate: null,
    completedStepIds: [],
    petals: 0,
    mythPoints: 0,
    mythDailyDate: null,
    mythDailyAnsweredIds: [],
    mythCorrectCount: 0,
    checkups: [],
    prescriptions: [],
    faceCheckConsent: 'unset',
    hasFaceReference: false,
    hasFaceAvatar: false,
    avatarUpdatedAt: 0
  };
}

export function getBrandQuestions(brandId: JourneyBrandId, track: string): BrandQuizQuestion[] {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  return cfg.questions.filter((q) => q.track === track || q.track === 'both');
}

function buildBrandPlan(
  brandId: JourneyBrandId,
  track: string,
  answers: Record<string, string>,
  shelf: BrandShelfItem[]
): { profile: BrandProfile; plan: BrandPlanResult } {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  const questions = getBrandQuestions(brandId, track);
  const flags: string[] = [];

  for (const q of questions) {
    const val = answers[q.id];
    if (!val) continue;
    const opt = q.options.find((o) => o.value === val);
    if (opt?.isRedFlag) {
      flags.push(opt.flagLabel ?? opt.label);
    }
  }

  const profile: BrandProfile = { track, answers, flags };

  if (flags.length > 0) {
    return {
      profile,
      plan: {
        safetyGate: { blocked: true, reasons: flags },
        tier: 'Minimal',
        items: [],
        cartTotal: 0,
        whyRule: 'Safety check triggered before product recommendations.',
        timeline: 'Consult a clinician first'
      }
    };
  }

  const isMinimal = answers.preference === 'minimal';
  const trackProducts = cfg.catalog.filter((p) => p.track === track);
  const selected = isMinimal ? trackProducts.slice(0, 2) : trackProducts;

  const items: BrandPlanItem[] = selected.map((product) => {
    const owned = shelf.some((s) => s.catalogId === product.id || s.step === product.step);
    return {
      product,
      reason: `Tailored for your ${track.replace('-', ' & ')} focus.`,
      schedule: product.scheduleDefault,
      ownedOnShelf: owned
    };
  });

  const cartTotal = items.reduce((sum, i) => (i.ownedOnShelf ? sum : sum + i.product.price), 0);

  return {
    profile,
    plan: {
      safetyGate: { blocked: false, reasons: [] },
      tier: isMinimal ? 'Minimal' : 'Complete',
      items,
      cartTotal,
      whyRule: `${cfg.name} ${isMinimal ? 'minimal' : 'complete'} protocol tailored to your check-in.`,
      timeline: '6–12 weeks with steady daily tracking'
    }
  };
}

interface MultiBrandStore {
  brands: Record<JourneyBrandId, BrandSliceState>;
  setGender: (brandId: JourneyBrandId, gender: BwGender) => void;
  setAge: (brandId: JourneyBrandId, age: number) => void;
  setName: (brandId: JourneyBrandId, name: string) => void;
  setAdult: (brandId: JourneyBrandId, isAdult: boolean) => void;
  startTrack: (brandId: JourneyBrandId, track: string) => void;
  setQuizAnswer: (brandId: JourneyBrandId, qid: string, value: string) => void;
  setQuizStep: (brandId: JourneyBrandId, step: number) => void;
  submitQuiz: (brandId: JourneyBrandId, clock?: Clock) => BrandPlanResult;
  toggleCatalogOnShelf: (brandId: JourneyBrandId, product: BrandProduct) => void;
  addCustomShelfItem: (brandId: JourneyBrandId, name: string, step: BrandProduct['step']) => void;
  removeShelfItem: (brandId: JourneyBrandId, id: string) => void;
  toggleTodayStep: (brandId: JourneyBrandId, productId: string, clock?: Clock) => boolean;
  logRestDay: (brandId: JourneyBrandId, clock?: Clock) => void;
  addWeeklyPhoto: (
    brandId: JourneyBrandId,
    blob: Blob,
    rating: number,
    note?: string,
    clock?: Clock,
    kind?: 'weekly' | 'snap',
    samePersonStatus?: SamePersonStatus
  ) => Promise<void>;
  setFaceConsent: (brandId: JourneyBrandId, consent: 'unset' | 'granted' | 'skipped') => void;
  saveFaceEnrolment: (
    brandId: JourneyBrandId,
    gallery: FaceReferenceEntry[],
    avatarBlob: Blob | null
  ) => Promise<void>;
  updateProfileAvatar: (brandId: JourneyBrandId, avatarBlob: Blob) => Promise<void>;
  updateRollingFaceGallery: (
    brandId: JourneyBrandId,
    embedding: number[],
    score: number,
    goodQuality: boolean,
    clock?: Clock
  ) => Promise<void>;
  deleteMyFaceData: (brandId: JourneyBrandId) => Promise<void>;
  deletePhoto: (brandId: JourneyBrandId, photoKey: string) => Promise<void>;
  deleteAllPhotos: (brandId: JourneyBrandId) => Promise<void>;
  answerDailyMyth: (
    brandId: JourneyBrandId,
    mythId: string,
    correct: boolean,
    clock?: Clock
  ) => void;
  resetBrand: (brandId: JourneyBrandId) => Promise<void>;
  addPrescription: (
    brandId: JourneyBrandId,
    entry: Omit<ShelfPrescription, 'id' | 'addedOn'>,
    clock?: Clock
  ) => void;
  removePrescription: (brandId: JourneyBrandId, id: string) => void;
}

const INITIAL_BRANDS: Record<JourneyBrandId, BrandSliceState> = {
  'man-matters': createInitialBrandSlice(),
  'little-joys': createInitialBrandSlice(),
  'root-labs': createInitialBrandSlice()
};

function updateSlice(
  brands: Record<JourneyBrandId, BrandSliceState>,
  brandId: JourneyBrandId,
  patch: Partial<BrandSliceState>
): Record<JourneyBrandId, BrandSliceState> {
  return {
    ...brands,
    [brandId]: { ...brands[brandId], ...patch }
  };
}

export const useBrandStore = create<MultiBrandStore>()(
  persist(
    (set, get) => ({
      brands: INITIAL_BRANDS,

      setGender: (brandId, gender) =>
        set((s) => ({ brands: updateSlice(s.brands, brandId, { gender }) })),

      setAge: (brandId, age) =>
        set((s) => ({ brands: updateSlice(s.brands, brandId, { age, isAdult: age >= 18 }) })),

      setName: (brandId, name) =>
        set((s) => ({ brands: updateSlice(s.brands, brandId, { name: name.trim() }) })),

      setAdult: (brandId, isAdult) =>
        set((s) => ({ brands: updateSlice(s.brands, brandId, { isAdult }) })),

      startTrack: (brandId, track) =>
        set((s) => ({
          brands: updateSlice(s.brands, brandId, {
            track,
            quizStep: 0,
            quizAnswers: {},
            profile: null,
            plan: null
          })
        })),

      setQuizAnswer: (brandId, qid, value) =>
        set((s) => {
          const cur = s.brands[brandId];
          return {
            brands: updateSlice(s.brands, brandId, {
              quizAnswers: { ...cur.quizAnswers, [qid]: value }
            })
          };
        }),

      setQuizStep: (brandId, step) =>
        set((s) => ({ brands: updateSlice(s.brands, brandId, { quizStep: step }) })),

      submitQuiz: (brandId, clock = systemClock) => {
        const s = get().brands[brandId];
        const track = s.track ?? BRAND_JOURNEY_CONFIGS[brandId].tracks[0].id;
        const { profile, plan } = buildBrandPlan(brandId, track, s.quizAnswers, s.shelf);
        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            profile,
            plan,
            startDate: s.startDate ?? todayLocalISO(clock)
          })
        }));
        return plan;
      },

      toggleCatalogOnShelf: (brandId, product) => {
        const s = get().brands[brandId];
        const exists = s.shelf.some((i) => i.catalogId === product.id);
        const nextShelf = exists
          ? s.shelf.filter((i) => i.catalogId !== product.id)
          : [
              ...s.shelf,
              {
                id: `shelf-${product.id}`,
                name: product.name,
                step: product.step,
                catalogId: product.id
              }
            ];
        const nextPlan = s.profile
          ? buildBrandPlan(brandId, s.profile.track, s.profile.answers, nextShelf).plan
          : s.plan;
        set((state) => ({
          brands: updateSlice(state.brands, brandId, { shelf: nextShelf, plan: nextPlan })
        }));
      },

      addCustomShelfItem: (brandId, name, step) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const s = get().brands[brandId];
        const nextShelf: BrandShelfItem[] = [
          ...s.shelf,
          { id: `custom-${Date.now()}`, name: trimmed, step }
        ];
        const nextPlan = s.profile
          ? buildBrandPlan(brandId, s.profile.track, s.profile.answers, nextShelf).plan
          : s.plan;
        set((state) => ({
          brands: updateSlice(state.brands, brandId, { shelf: nextShelf, plan: nextPlan })
        }));
      },

      removeShelfItem: (brandId, id) => {
        const s = get().brands[brandId];
        const nextShelf = s.shelf.filter((i) => i.id !== id);
        const nextPlan = s.profile
          ? buildBrandPlan(brandId, s.profile.track, s.profile.answers, nextShelf).plan
          : s.plan;
        set((state) => ({
          brands: updateSlice(state.brands, brandId, { shelf: nextShelf, plan: nextPlan })
        }));
      },

      addPrescription: (brandId, entry, clock = systemClock) => {
        const s = get().brands[brandId];
        const nextPrescriptions: ShelfPrescription[] = [
          ...(s.prescriptions ?? []),
          {
            ...entry,
            id: `rx-${Date.now()}`,
            addedOn: todayLocalISO(clock)
          }
        ];
        set((state) => ({
          brands: updateSlice(state.brands, brandId, { prescriptions: nextPrescriptions })
        }));
      },

      removePrescription: (brandId, id) => {
        const s = get().brands[brandId];
        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            prescriptions: (s.prescriptions ?? []).filter((p) => p.id !== id)
          })
        }));
      },

      toggleTodayStep: (brandId, productId, clock = systemClock) => {
        const s = get().brands[brandId];
        const today = todayLocalISO(clock);
        if (s.log.some((e) => e.date === today)) return false;
        const currentIds = s.completedStepsDate === today ? s.completedStepIds : [];
        const exists = currentIds.includes(productId);
        const nextIds = exists
          ? currentIds.filter((id) => id !== productId)
          : [...currentIds, productId];

        const planItems = s.plan?.items ?? [];
        const allDone =
          planItems.length > 0 && planItems.every((item) => nextIds.includes(item.product.id));

        if (allDone) {
          const nextLog = [...s.log, { date: today, done: true, rest: false }];
          const doneCount = nextLog.filter((e) => e.done).length;
          const { balance } = earnSeeds(s.petals, doneCount);
          set((state) => ({
            brands: updateSlice(state.brands, brandId, {
              completedStepsDate: today,
              completedStepIds: nextIds,
              log: nextLog,
              petals: balance
            })
          }));
          return true;
        }

        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            completedStepsDate: today,
            completedStepIds: nextIds
          })
        }));
        return false;
      },

      logRestDay: (brandId, clock = systemClock) => {
        const s = get().brands[brandId];
        const today = todayLocalISO(clock);
        if (s.log.some((e) => e.date === today) || restDayRule(s.log, clock)) return;
        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            log: [...s.log, { date: today, done: false, rest: true }]
          })
        }));
      },

      addWeeklyPhoto: async (
        brandId,
        blob,
        rating,
        note = '',
        clock = systemClock,
        kind = 'weekly',
        samePersonStatus
      ) => {
        const s = get().brands[brandId];
        const weekIndex = s.checkups.length;
        const key = `${brandId}-${kind}-${weekIndex}-${Date.now()}`;
        await savePhoto(key, blob, weekIndex);
        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            checkups: [
              ...s.checkups,
              {
                month: weekIndex,
                date: todayLocalISO(clock),
                photoKey: key,
                rating,
                note: note.trim(),
                kind,
                ...(samePersonStatus ? { samePersonStatus } : {})
              }
            ]
          })
        }));
      },

      setFaceConsent: (brandId, consent) =>
        set((state) => ({
          brands: updateSlice(state.brands, brandId, { faceCheckConsent: consent })
        })),

      saveFaceEnrolment: async (brandId, gallery, avatarBlob) => {
        await saveFaceGallery(gallery);
        if (avatarBlob) {
          await saveFaceAvatar(avatarBlob);
        }
        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            faceCheckConsent: 'granted',
            hasFaceReference: gallery.length > 0,
            hasFaceAvatar: Boolean(avatarBlob),
            avatarUpdatedAt: avatarBlob ? Date.now() : 0
          })
        }));
      },

      updateProfileAvatar: async (brandId, avatarBlob) => {
        await saveFaceAvatar(avatarBlob);
        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            hasFaceAvatar: true,
            avatarUpdatedAt: Date.now()
          })
        }));
      },

      updateRollingFaceGallery: async (
        brandId,
        embedding,
        score,
        goodQuality,
        clock = systemClock
      ) => {
        const current = await getFaceGallery();
        if (current.length === 0) return;
        const next = updateReferenceGallery(current, {
          id: `match-${Date.now()}`,
          embedding,
          score,
          goodQuality,
          createdAt: todayLocalISO(clock)
        });
        if (next !== current) {
          await saveFaceGallery(next);
          set((state) => ({
            brands: updateSlice(state.brands, brandId, { hasFaceReference: next.length > 0 })
          }));
        }
      },

      deleteMyFaceData: async (brandId) => {
        await clearAllFaceData();
        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            checkups: [],
            faceCheckConsent: 'unset',
            hasFaceReference: false,
            hasFaceAvatar: false,
            avatarUpdatedAt: 0
          })
        }));
      },

      deletePhoto: async (brandId, photoKey) => {
        const s = get().brands[brandId];
        if (!photoKey || s.checkups[0]?.photoKey === photoKey) return;
        await deletePhotoByKey(photoKey);
        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            checkups: s.checkups.filter((c) => c.photoKey !== photoKey)
          })
        }));
      },

      deleteAllPhotos: async (brandId) => {
        await clearAllPhotos();
        set((state) => ({
          brands: updateSlice(state.brands, brandId, { checkups: [] })
        }));
      },

      answerDailyMyth: (brandId, mythId, correct, clock = systemClock) => {
        const s = get().brands[brandId];
        const today = todayLocalISO(clock);
        const currentIds = s.mythDailyDate === today ? s.mythDailyAnsweredIds : [];
        if (currentIds.includes(mythId) || currentIds.length >= 5) return;
        const ptsDelta = correct ? 15 : 5;
        const petalDelta = correct ? 5 : 0;
        set((state) => ({
          brands: updateSlice(state.brands, brandId, {
            mythDailyDate: today,
            mythDailyAnsweredIds: [...currentIds, mythId],
            mythPoints: s.mythPoints + ptsDelta,
            mythCorrectCount: s.mythCorrectCount + (correct ? 1 : 0),
            petals: s.petals + petalDelta
          })
        }));
      },

      resetBrand: async (brandId) => {
        await clearAllPhotos();
        set((state) => ({
          brands: { ...state.brands, [brandId]: createInitialBrandSlice() }
        }));
      }
    }),
    {
      name: 'bloom-brands-v1',
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage)
    }
  )
);
