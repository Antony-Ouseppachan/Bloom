import type { StateStorage } from 'zustand/middleware';
import { BRAND } from '@/brand/constants';
import { migrateLegacyStorageKey } from '@/store/persist';

export const safeLocalStorage: StateStorage = {
  getItem: (name: string): string | null => {
    try {
      if (name === BRAND.storageKey) {
        migrateLegacyStorageKey(window.localStorage);
      }
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore storage quota or private-browsing errors gracefully
    }
  },
  removeItem: (name: string): void => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore
    }
  }
};
