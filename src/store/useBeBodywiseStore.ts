import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { BW_CATALOG, BW_RULES, getQuizForTrack } from '@/data/beBodywise';
import type {
  BwProduct,
  BwProfile,
  IntentMode,
  ShelfLevel,
  ShelfUsage,
  SuggestionsPref,
  Track
} from '@/data/beBodywise/schemas';
import {
  buildBwProfile,
  recommendBwPlan,
  type BwPlanResult,
  type ShelfItem
} from '@/domain/beBodywise/specialistEngine';
import { earnSeeds } from '@/domain/rewards/rewardsEngine';
import { restDayRule } from '@/domain/streak/streakEngine';
import type { CheckupRecord, LogEntry, SamePersonStatus } from '@/domain/types';
import { updateReferenceGallery, type FaceReferenceEntry } from '@/domain/face/match';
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

export type BwGender = 'female' | 'male' | 'non-binary';

export interface ChatHistoryEntry {
  nodeId: string;
  answer: string;
  label: string;
  writes?: string;
}

export interface BeBodywiseChatState {
  nodeId: string;
  history: ChatHistoryEntry[];
}

export interface BeBodywiseState {
  gender: BwGender | null;
  age: number | null;
  name: string;
  isAdult: boolean | null;
  track: Track | null;
  quizStep: number;
  quizAnswers: Record<string, string>;
  chat: BeBodywiseChatState;
  profile: BwProfile | null;
  plan: BwPlanResult | null;
  shelf: ShelfItem[];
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
  dismissedRunwayIds: string[];
  lastSuggestionDismissedAt: string | null;
  prescriptions: ShelfPrescription[];
  faceCheckConsent: 'unset' | 'granted' | 'skipped';
  hasFaceReference: boolean;
  hasFaceAvatar: boolean;
  avatarUpdatedAt: number;

  setGender: (gender: BwGender) => void;
  setAge: (age: number) => void;
  setName: (name: string) => void;
  setAdult: (isAdult: boolean) => void;
  startTrack: (track: Track) => void;
  setQuizAnswer: (qid: string, value: string) => void;
  setQuizStep: (step: number) => void;
  setChatState: (nodeId: string, history: ChatHistoryEntry[]) => void;
  setIntent: (intent: IntentMode) => void;
  setSuggestions: (suggestions: SuggestionsPref) => void;
  submitQuiz: (clock?: Clock) => BwPlanResult | null;

  toggleCatalogOnShelf: (product: BwProduct) => void;
  addCustomShelfItem: (
    name: string,
    step: BwProduct['step'],
    meta?: { usage?: ShelfUsage; level?: ShelfLevel; sizeMl?: number; openedOn?: string }
  ) => void;
  removeShelfItem: (id: string) => void;
  retireShelfItem: (id: string) => void;
  dismissRunwayItem: (id: string) => void;
  dismissWeeklySuggestion: (clock?: Clock) => void;
  addPrescription: (entry: Omit<ShelfPrescription, 'id' | 'addedOn'>, clock?: Clock) => void;
  removePrescription: (id: string) => void;

  toggleTodayStep: (productId: string, clock?: Clock) => boolean;
  logDoneToday: (clock?: Clock) => void;
  logRestDay: (clock?: Clock) => void;
  answerDailyMyth: (mythId: string, correct: boolean, clock?: Clock) => void;
  addWeeklyPhoto: (
    blob: Blob,
    rating: number,
    note?: string,
    clock?: Clock,
    kind?: 'weekly' | 'snap',
    samePersonStatus?: SamePersonStatus,
    lowConfidence?: boolean
  ) => Promise<void>;
  setFaceConsent: (consent: 'unset' | 'granted' | 'skipped') => void;
  saveFaceEnrolment: (gallery: FaceReferenceEntry[], avatarBlob: Blob | null) => Promise<void>;
  updateProfileAvatar: (avatarBlob: Blob) => Promise<void>;
  updateRollingFaceGallery: (
    embedding: number[],
    score: number,
    goodQuality: boolean,
    clock?: Clock
  ) => Promise<void>;
  deleteMyFaceData: () => Promise<void>;
  deleteBwPhoto: (photoKey: string) => Promise<void>;
  deleteAllBwPhotos: () => Promise<void>;
  resetBeBodywise: () => Promise<void>;
}

const INITIAL_BW_STATE = {
  gender: null as BwGender | null,
  age: null as number | null,
  name: '',
  isAdult: null as boolean | null,
  track: null as Track | null,
  quizStep: 0,
  quizAnswers: {} as Record<string, string>,
  chat: { nodeId: 'ageGate', history: [] } as BeBodywiseChatState,
  profile: null as BwProfile | null,
  plan: null as BwPlanResult | null,
  shelf: [] as ShelfItem[],
  startDate: null as string | null,
  log: [] as LogEntry[],
  completedStepsDate: null as string | null,
  completedStepIds: [] as string[],
  petals: 0,
  mythPoints: 0,
  mythDailyDate: null as string | null,
  mythDailyAnsweredIds: [] as string[],
  mythCorrectCount: 0,
  checkups: [] as CheckupRecord[],
  dismissedRunwayIds: [] as string[],
  lastSuggestionDismissedAt: null as string | null,
  prescriptions: [] as ShelfPrescription[],
  faceCheckConsent: 'unset' as 'unset' | 'granted' | 'skipped',
  hasFaceReference: false,
  hasFaceAvatar: false,
  avatarUpdatedAt: 0
};

export function getMythLevelAndBadges(
  points: number,
  correctCount: number,
  dailyDoneCount: number
) {
  const level =
    points >= 250
      ? { num: 4, title: 'Routine Master', nextAt: null }
      : points >= 120
        ? { num: 3, title: 'Active Decoder', nextAt: 250 }
        : points >= 50
          ? { num: 2, title: 'Barrier Scout', nextAt: 120 }
          : { num: 1, title: 'Label Reader', nextAt: 50 };

  const badges: string[] = [];
  if (correctCount >= 1) badges.push('First Fact');
  if (dailyDoneCount >= 5) badges.push('Daily 5');
  if (correctCount >= 5) badges.push('Myth Buster');
  if (correctCount >= 10) badges.push('Sharp Eye');

  return { level, badges };
}

export const useBeBodywiseStore = create<BeBodywiseState>()(
  persist(
    (set, get) => ({
      ...INITIAL_BW_STATE,

      setGender: (gender) => set({ gender }),
      setAge: (age) => set({ age, isAdult: age >= 18 }),
      setName: (name) => set({ name: name.trim() }),
      setAdult: (isAdult) => set({ isAdult }),

      startTrack: (track) =>
        set({
          track,
          quizStep: 0,
          quizAnswers: {},
          profile: null,
          plan: null
        }),

      setQuizAnswer: (qid, value) =>
        set((s) => ({
          quizAnswers: { ...s.quizAnswers, [qid]: value }
        })),

      setQuizStep: (step) => set({ quizStep: step }),

      setChatState: (nodeId, history) => set({ chat: { nodeId, history } }),

      setIntent: (intent) => {
        const s = get();
        if (!s.profile) return;
        const nextProfile: BwProfile = { ...s.profile, intent };
        const nextPlan = recommendBwPlan(nextProfile, BW_CATALOG, BW_RULES, s.shelf, intent);
        set({
          profile: nextProfile,
          plan: nextPlan,
          quizAnswers: { ...s.quizAnswers, intent }
        });
      },

      setSuggestions: (suggestions) => {
        const s = get();
        if (!s.profile) return;
        set({ profile: { ...s.profile, suggestions } });
      },

      submitQuiz: (clock = systemClock) => {
        const s = get();
        const track = s.track ?? 'skin';
        const questions = getQuizForTrack(track);
        const profile = buildBwProfile(track, questions, s.quizAnswers);
        const plan = recommendBwPlan(profile, BW_CATALOG, BW_RULES, s.shelf);
        set({
          profile,
          plan,
          startDate: s.startDate ?? todayLocalISO(clock)
        });
        return plan;
      },

      toggleCatalogOnShelf: (product) => {
        const s = get();
        const exists = s.shelf.some((item) => item.catalogId === product.id);
        const nextShelf = exists
          ? s.shelf.filter((item) => item.catalogId !== product.id)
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
          ? recommendBwPlan(s.profile, BW_CATALOG, BW_RULES, nextShelf)
          : s.plan;
        set({ shelf: nextShelf, plan: nextPlan });
      },

      addCustomShelfItem: (name, step, meta) => {
        const clean = name.trim();
        if (!clean) return;
        const s = get();
        const nextShelf: ShelfItem[] = [
          ...s.shelf,
          {
            id: `custom-${Date.now()}`,
            name: clean,
            step,
            usage: meta?.usage ?? 'both',
            level: meta?.level ?? 'full',
            sizeMl: meta?.sizeMl,
            openedOn: meta?.openedOn
          }
        ];
        const nextPlan = s.profile
          ? recommendBwPlan(s.profile, BW_CATALOG, BW_RULES, nextShelf)
          : s.plan;
        set({ shelf: nextShelf, plan: nextPlan });
      },

      removeShelfItem: (id) => {
        const s = get();
        const nextShelf = s.shelf.filter((item) => item.id !== id);
        const nextPlan = s.profile
          ? recommendBwPlan(s.profile, BW_CATALOG, BW_RULES, nextShelf)
          : s.plan;
        set({ shelf: nextShelf, plan: nextPlan });
      },

      retireShelfItem: (id) => {
        const s = get();
        const nextShelf = s.shelf.filter((item) => item.id !== id && item.catalogId !== id);
        const nextPlan = s.profile
          ? recommendBwPlan(s.profile, BW_CATALOG, BW_RULES, nextShelf)
          : s.plan;
        set({
          shelf: nextShelf,
          plan: nextPlan,
          dismissedRunwayIds: s.dismissedRunwayIds.filter((d) => d !== id)
        });
      },

      dismissRunwayItem: (id) =>
        set((s) => ({
          dismissedRunwayIds: Array.from(new Set([...s.dismissedRunwayIds, id]))
        })),

      dismissWeeklySuggestion: (clock = systemClock) =>
        set({ lastSuggestionDismissedAt: todayLocalISO(clock) }),

      addPrescription: (entry, clock = systemClock) =>
        set((s) => ({
          prescriptions: [
            ...(s.prescriptions ?? []),
            {
              ...entry,
              id: `rx-${Date.now()}`,
              addedOn: todayLocalISO(clock)
            }
          ]
        })),

      removePrescription: (id) =>
        set((s) => ({
          prescriptions: (s.prescriptions ?? []).filter((p) => p.id !== id)
        })),

      toggleTodayStep: (productId, clock = systemClock) => {
        const s = get();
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
          set({
            completedStepsDate: today,
            completedStepIds: nextIds,
            log: nextLog,
            petals: balance
          });
          return true;
        }

        set({
          completedStepsDate: today,
          completedStepIds: nextIds
        });
        return false;
      },

      logDoneToday: (clock = systemClock) => {
        const s = get();
        const today = todayLocalISO(clock);
        if (s.log.some((e) => e.date === today)) return;
        const nextLog = [...s.log, { date: today, done: true, rest: false }];
        const doneCount = nextLog.filter((e) => e.done).length;
        const { balance } = earnSeeds(s.petals, doneCount);
        set({ log: nextLog, petals: balance });
      },

      logRestDay: (clock = systemClock) => {
        const s = get();
        const today = todayLocalISO(clock);
        if (s.log.some((e) => e.date === today) || restDayRule(s.log, clock)) return;
        set({ log: [...s.log, { date: today, done: false, rest: true }] });
      },

      answerDailyMyth: (mythId, correct, clock = systemClock) => {
        const s = get();
        const today = todayLocalISO(clock);
        const currentIds = s.mythDailyDate === today ? s.mythDailyAnsweredIds : [];
        if (currentIds.includes(mythId) || currentIds.length >= 5) return;
        const ptsDelta = correct ? 15 : 5;
        const petalDelta = correct ? 5 : 0;
        set({
          mythDailyDate: today,
          mythDailyAnsweredIds: [...currentIds, mythId],
          mythPoints: s.mythPoints + ptsDelta,
          mythCorrectCount: s.mythCorrectCount + (correct ? 1 : 0),
          petals: s.petals + petalDelta
        });
      },

      addWeeklyPhoto: async (
        blob,
        rating,
        note = '',
        clock = systemClock,
        kind = 'weekly',
        samePersonStatus = 'skipped',
        lowConfidence = false
      ) => {
        const s = get();
        const weekIndex = s.checkups.length;
        const key = `bw-${kind}-${weekIndex}-${Date.now()}`;
        await savePhoto(key, blob, weekIndex);
        set({
          checkups: [
            ...s.checkups,
            {
              month: weekIndex,
              date: todayLocalISO(clock),
              photoKey: key,
              rating,
              note: note.trim(),
              kind,
              samePersonStatus,
              lowConfidence
            }
          ]
        });
      },

      setFaceConsent: (consent) => set({ faceCheckConsent: consent }),

      saveFaceEnrolment: async (gallery, avatarBlob) => {
        await saveFaceGallery(gallery);
        if (avatarBlob) {
          await saveFaceAvatar(avatarBlob);
        }
        set({
          faceCheckConsent: 'granted',
          hasFaceReference: gallery.length > 0,
          hasFaceAvatar: Boolean(avatarBlob),
          avatarUpdatedAt: avatarBlob ? Date.now() : 0
        });
      },

      updateProfileAvatar: async (avatarBlob) => {
        await saveFaceAvatar(avatarBlob);
        set({
          hasFaceAvatar: true,
          avatarUpdatedAt: Date.now()
        });
      },

      updateRollingFaceGallery: async (embedding, score, goodQuality, clock = systemClock) => {
        const current = await getFaceGallery();
        if (current.length === 0) return;
        const next = updateReferenceGallery(current, {
          id: `match-${Date.now()}`,
          embedding,
          score,
          goodQuality,
          createdAt: todayLocalISO(clock)
        });
        if (
          next.length !== current.length ||
          next[next.length - 1]?.id !== current[current.length - 1]?.id
        ) {
          await saveFaceGallery(next);
        }
      },

      deleteMyFaceData: async () => {
        await clearAllFaceData();
        set({
          checkups: [],
          faceCheckConsent: 'unset',
          hasFaceReference: false,
          hasFaceAvatar: false,
          avatarUpdatedAt: 0
        });
      },

      deleteBwPhoto: async (photoKey) => {
        const current = get().checkups;
        if (!photoKey || current[0]?.photoKey === photoKey) return;
        await deletePhotoByKey(photoKey);
        set({ checkups: current.filter((c) => c.photoKey !== photoKey) });
      },

      deleteAllBwPhotos: async () => {
        await clearAllPhotos();
        set({ checkups: [] });
      },

      resetBeBodywise: async () => {
        await clearAllFaceData();
        set(INITIAL_BW_STATE);
      }
    }),
    {
      name: 'bloom-be-bodywise-v1',
      version: 4,
      storage: createJSONStorage(() => safeLocalStorage),
      migrate: (persisted: unknown) => {
        const raw = (persisted ?? {}) as Partial<BeBodywiseState>;
        const shelf = (raw.shelf ?? []).map((item) => ({
          ...item,
          usage: item.usage ?? 'both',
          level: item.level ?? 'full'
        }));
        const profile = raw.profile
          ? {
              ...raw.profile,
              intent: raw.profile.intent ?? 'mix',
              suggestions: raw.profile.suggestions ?? 'on'
            }
          : null;
        const plan = raw.plan
          ? {
              ...raw.plan,
              intent: raw.plan.intent ?? profile?.intent ?? 'mix',
              ownedItems: raw.plan.ownedItems ?? raw.plan.items.filter((i) => i.ownedOnShelf),
              suggestedItems:
                raw.plan.suggestedItems ?? raw.plan.items.filter((i) => !i.ownedOnShelf),
              noNewProductsNeeded:
                raw.plan.noNewProductsNeeded ?? raw.plan.items.every((i) => i.ownedOnShelf)
            }
          : null;
        return {
          ...INITIAL_BW_STATE,
          ...raw,
          shelf,
          profile,
          plan,
          chat: raw.chat ?? { nodeId: 'ageGate', history: [] },
          dismissedRunwayIds: raw.dismissedRunwayIds ?? [],
          lastSuggestionDismissedAt: raw.lastSuggestionDismissedAt ?? null,
          prescriptions: raw.prescriptions ?? [],
          faceCheckConsent: raw.faceCheckConsent ?? 'unset',
          hasFaceReference: raw.hasFaceReference ?? false,
          hasFaceAvatar: raw.hasFaceAvatar ?? false
        };
      }
    }
  )
);
