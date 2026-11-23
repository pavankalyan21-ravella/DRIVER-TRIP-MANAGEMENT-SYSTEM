import { createSeedData } from '../data/seedData';
import { AppDataset } from '../types';

const STORAGE_KEY = 'dtas_app_data_v1';
const AUTH_USER_KEY = 'dtas_current_user_id_v1';

export function loadDataset(): AppDataset {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveDataset(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as AppDataset;
    if (!parsed || !Array.isArray(parsed.drivers) || !Array.isArray(parsed.trips)) {
      const seed = createSeedData();
      saveDataset(seed);
      return seed;
    }
    // Backfill phone numbers for previously cached seeded users
    const seed = createSeedData();
    let migrated = false;
    parsed.users = (parsed.users || []).map((u) => {
      if (!u.phone) {
        const seedMatch = seed.users.find((su) => su.id === u.id || su.username === u.username);
        if (seedMatch?.phone) {
          migrated = true;
          return { ...u, phone: seedMatch.phone };
        }
      }
      return u;
    });
    if (migrated) {
      saveDataset(parsed);
    }
    return parsed;
  } catch {
    const seed = createSeedData();
    saveDataset(seed);
    return seed;
  }
}

export function saveDataset(data: AppDataset): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetDataset(): AppDataset {
  const seed = createSeedData();
  saveDataset(seed);
  return seed;
}

export function loadSavedUserId(): string | null {
  try {
    return localStorage.getItem(AUTH_USER_KEY);
  } catch {
    return null;
  }
}

export function saveCurrentUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(AUTH_USER_KEY, userId);
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
