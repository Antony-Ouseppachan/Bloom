import { create } from 'zustand';
import type { CubeFaceId } from '@/data/cube';

export interface CubeUIState {
  introSeen: boolean;
  activeFace: CubeFaceId;
  divingFace: CubeFaceId | null;
  yaw: number;
  pitch: number;

  setIntroSeen: (seen: boolean) => void;
  setOrientation: (yaw: number, pitch: number, activeFace: CubeFaceId) => void;
  startDive: (faceId: CubeFaceId) => void;
  clearDive: () => void;
}

const SESSION_INTRO_KEY = 'bloom-intro-seen';

export function readIntroSeenSession(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_INTRO_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeIntroSeenSession(): void {
  try {
    window.sessionStorage.setItem(SESSION_INTRO_KEY, '1');
  } catch {
    // Ignore storage restriction
  }
}

export const useCubeUIStore = create<CubeUIState>((set) => ({
  introSeen: false,
  activeFace: 'man-matters',
  divingFace: null,
  yaw: -14,
  pitch: -10,

  setIntroSeen: (seen) => {
    if (seen) writeIntroSeenSession();
    set({ introSeen: seen });
  },
  setOrientation: (yaw, pitch, activeFace) => set({ yaw, pitch, activeFace }),
  startDive: (faceId) => set({ divingFace: faceId }),
  clearDive: () => set({ divingFace: null })
}));
