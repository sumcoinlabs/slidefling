import type { CourseId, GearPiece, ThemeId } from "./types";

export const MAX_GEAR = 4;

export const GEAR_ORDER: readonly GearPiece[] = ["sled", "leftWing", "rightWing", "jet"];

export const GEAR_LABELS: Record<GearPiece, string> = {
  sled: "Belly Sled / Ice Skis",
  leftWing: "Left Flipper Glider Wing",
  rightWing: "Right Flipper Glider Wing",
  jet: "Snow-Jet Pack",
};

export const THEME_BY_COURSE: Record<CourseId, ThemeId> = {
  1: "wooden",
  2: "aviator",
  3: "turbo",
};

export const THEME_NAMES: Record<ThemeId, string> = {
  wooden: "Wooden Gear",
  aviator: "Aviator Penguin",
  turbo: "Turbo Polar Penguin",
};

export interface GearLoadout {
  sled: boolean;
  leftWing: boolean;
  rightWing: boolean;
  jet: boolean;
  count: number;
}

export function clampGear(count: number): number {
  if (!Number.isFinite(count)) return 0;
  return Math.max(0, Math.min(MAX_GEAR, Math.floor(count)));
}

export function gearLoadout(count: number): GearLoadout {
  const n = clampGear(count);
  return {
    sled: n >= 1,
    leftWing: n >= 2,
    rightWing: n >= 3,
    jet: n >= 4,
    count: n,
  };
}

export function nextGearPiece(count: number): GearPiece | null {
  const n = clampGear(count);
  return n >= MAX_GEAR ? null : GEAR_ORDER[n];
}

export function nextGearLabel(count: number): string {
  const piece = nextGearPiece(count);
  return piece ? GEAR_LABELS[piece] : "Fully evolved";
}

export function attachedGearLabels(count: number): string[] {
  return GEAR_ORDER.slice(0, clampGear(count)).map((piece) => GEAR_LABELS[piece]);
}

export function themeForCourse(course: CourseId): ThemeId {
  return THEME_BY_COURSE[course];
}

export function startsBare(_course: CourseId): number {
  return 0;
}
