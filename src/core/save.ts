import { STARTING_COINS } from "./upgrades";
import { clampGear } from "./evolution";
import type { AgeGroup, CourseId, SaveData } from "./types";

export const SAVE_KEY = "slidefling-save-v1";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultSave(): SaveData {
  return {
    version: 1,
    coins: STARTING_COINS,
    slingshotLevel: 0,
    incomeLevel: 0,
    penguinGear: { 1: 0, 2: 0, 3: 0 },
    bestDistance: 0,
    bestByCourse: { 1: 0, 2: 0, 3: 0 },
    unlockedCourses: [1],
    currentCourse: 1,
    mute: false,
    ageGroup: null,
    fishTurboLevel: 0,
    removeAds: false,
    starterPackOwned: false,
  };
}

function asCourseId(value: unknown, fallback: CourseId): CourseId {
  return value === 1 || value === 2 || value === 3 ? value : fallback;
}

function asAge(value: unknown): AgeGroup | null {
  // Saves written by the old Under 13 / 13+ gate are carried over to the 16+ checkbox.
  if (value === "under16" || value === "under13") return "under16";
  if (value === "16plus" || value === "13plus") return "16plus";
  return null;
}

function asFinite(value: unknown, fallback: number, min = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(min, value) : fallback;
}

export function sanitizeSave(raw: unknown): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  const data = raw as Record<string, unknown>;
  const gearRaw = (data.penguinGear ?? {}) as Record<string, unknown>;
  const bestRaw = (data.bestByCourse ?? {}) as Record<string, unknown>;
  const unlocked = Array.isArray(data.unlockedCourses)
    ? data.unlockedCourses.filter((id): id is CourseId => id === 1 || id === 2 || id === 3)
    : [1];
  if (!unlocked.includes(1)) unlocked.unshift(1);

  const current = asCourseId(data.currentCourse, 1);
  const safeCurrent = unlocked.includes(current) ? current : 1;

  return {
    version: 1,
    coins: Math.floor(asFinite(data.coins, base.coins)),
    slingshotLevel: Math.floor(asFinite(data.slingshotLevel, 0)),
    incomeLevel: Math.floor(asFinite(data.incomeLevel, 0)),
    penguinGear: {
      1: clampGear(asFinite(gearRaw["1"] ?? gearRaw[1], 0)),
      2: clampGear(asFinite(gearRaw["2"] ?? gearRaw[2], 0)),
      3: clampGear(asFinite(gearRaw["3"] ?? gearRaw[3], 0)),
    },
    bestDistance: asFinite(data.bestDistance, 0),
    bestByCourse: {
      1: asFinite(bestRaw["1"] ?? bestRaw[1], 0),
      2: asFinite(bestRaw["2"] ?? bestRaw[2], 0),
      3: asFinite(bestRaw["3"] ?? bestRaw[3], 0),
    },
    unlockedCourses: [...new Set(unlocked)].sort() as CourseId[],
    currentCourse: safeCurrent,
    mute: Boolean(data.mute),
    ageGroup: asAge(data.ageGroup),
    fishTurboLevel: Math.floor(asFinite(data.fishTurboLevel, 0)),
    removeAds: Boolean(data.removeAds),
    starterPackOwned: Boolean(data.starterPackOwned),
  };
}

export function loadSave(storage: StorageLike): SaveData {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    return sanitizeSave(JSON.parse(raw) as unknown);
  } catch {
    return defaultSave();
  }
}

export function writeSave(storage: StorageLike, save: SaveData): void {
  storage.setItem(SAVE_KEY, JSON.stringify(sanitizeSave(save)));
}

export function unlockCourse(save: SaveData, course: CourseId): SaveData {
  if (save.unlockedCourses.includes(course)) return save;
  return {
    ...save,
    unlockedCourses: [...save.unlockedCourses, course].sort() as CourseId[],
  };
}

export function recordDistance(save: SaveData, course: CourseId, distance: number): SaveData {
  const bestByCourse = {
    ...save.bestByCourse,
    [course]: Math.max(save.bestByCourse[course] ?? 0, distance),
  };
  return {
    ...save,
    bestByCourse,
    bestDistance: Math.max(save.bestDistance, distance),
  };
}
