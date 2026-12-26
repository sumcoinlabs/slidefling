import { describe, expect, it } from "vitest";
import {
  SAVE_KEY,
  defaultSave,
  loadSave,
  recordDistance,
  sanitizeSave,
  unlockCourse,
  writeSave,
  type StorageLike,
} from "../src/core/save";

class MemoryStorage implements StorageLike {
  private data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

describe("save logic", () => {
  it("returns defaults when storage is empty or corrupt", () => {
    const storage = new MemoryStorage();
    expect(loadSave(storage)).toEqual(defaultSave());
    storage.setItem(SAVE_KEY, "{not json");
    expect(loadSave(storage).coins).toBe(defaultSave().coins);
  });

  it("round-trips coins, upgrades, best distance, courses, mute, and age", () => {
    const storage = new MemoryStorage();
    const save = {
      ...defaultSave(),
      coins: 321,
      slingshotLevel: 4,
      incomeLevel: 3,
      penguinGear: { 1: 2, 2: 1, 3: 0 },
      bestDistance: 188.5,
      bestByCourse: { 1: 188.5, 2: 40, 3: 0 },
      unlockedCourses: [1, 2] as Array<1 | 2 | 3>,
      currentCourse: 2 as const,
      mute: true,
      ageGroup: "under16" as const,
      fishTurboLevel: 2,
      removeAds: true,
      starterPackOwned: true,
    };
    writeSave(storage, save);
    expect(loadSave(storage)).toEqual(save);
  });

  it("sanitizes invalid values and keeps course 1 unlocked", () => {
    const clean = sanitizeSave({
      coins: -12,
      slingshotLevel: "nope",
      penguinGear: { 1: 9, 2: -3 },
      unlockedCourses: [2, 99],
      currentCourse: 3,
      ageGroup: "adult",
      mute: 1,
    });
    expect(clean.coins).toBe(0);
    expect(clean.slingshotLevel).toBe(0);
    expect(clean.penguinGear[1]).toBe(4);
    expect(clean.penguinGear[2]).toBe(0);
    expect(clean.unlockedCourses).toContain(1);
    expect(clean.currentCourse).toBe(1);
    expect(clean.ageGroup).toBeNull();
    expect(clean.mute).toBe(true);
  });

  it("records best distance and unlocks later courses", () => {
    let save = defaultSave();
    save = recordDistance(save, 1, 96);
    save = recordDistance(save, 1, 40);
    save = unlockCourse(save, 2);
    expect(save.bestDistance).toBe(96);
    expect(save.bestByCourse[1]).toBe(96);
    expect(save.unlockedCourses).toEqual([1, 2]);
  });

  it("carries old Under 13 / 13+ answers over to the 16+ checkbox", () => {
    expect(sanitizeSave({ ageGroup: "under13" }).ageGroup).toBe("under16");
    expect(sanitizeSave({ ageGroup: "13plus" }).ageGroup).toBe("16plus");
    expect(sanitizeSave({ ageGroup: "16plus" }).ageGroup).toBe("16plus");
    expect(sanitizeSave({ ageGroup: "under16" }).ageGroup).toBe("under16");
  });
});
