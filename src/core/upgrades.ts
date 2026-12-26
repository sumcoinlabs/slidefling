import { MAX_GEAR, clampGear, nextGearLabel } from "./evolution";
import type { CourseId, FlightStats, SaveData, UpgradeQuote } from "./types";

export const STARTING_COINS = 20;

export function slingshotCost(level: number): number {
  return Math.round(25 * Math.pow(1.22, Math.max(0, level)));
}

export function incomeCost(level: number): number {
  return Math.round(28 * Math.pow(1.24, Math.max(0, level)));
}

export function penguinCost(gear: number, course: CourseId): number {
  const n = clampGear(gear);
  const base = [30, 70, 130, 210][n] ?? 9999;
  const themeScale = course === 1 ? 1 : course === 2 ? 1.35 : 1.7;
  return Math.round(base * themeScale);
}

export function incomeMultiplier(level: number): number {
  return 1 + Math.max(0, level) * 0.28;
}

export function coinsForRun(distance: number, rings: number, incomeLevel: number): number {
  const meters = Math.max(0, distance);
  const fromDistance = meters * 0.85 * incomeMultiplier(incomeLevel);
  const fromRings = rings * 12 * incomeMultiplier(incomeLevel);
  return Math.max(1, Math.round(fromDistance + fromRings));
}

export function quoteSlingshot(save: SaveData): UpgradeQuote {
  return {
    kind: "slingshot",
    level: save.slingshotLevel,
    maxed: save.slingshotLevel >= 40,
    cost: slingshotCost(save.slingshotLevel),
    label: `Lv ${save.slingshotLevel}`,
  };
}

export function quoteIncome(save: SaveData): UpgradeQuote {
  return {
    kind: "income",
    level: save.incomeLevel,
    maxed: save.incomeLevel >= 40,
    cost: incomeCost(save.incomeLevel),
    label: `Lv ${save.incomeLevel}`,
  };
}

export function quotePenguin(save: SaveData): UpgradeQuote {
  const gear = clampGear(save.penguinGear[save.currentCourse] ?? 0);
  return {
    kind: "penguin",
    level: gear,
    maxed: gear >= MAX_GEAR,
    cost: penguinCost(gear, save.currentCourse),
    label: gear === 0 ? "Bare" : `${gear}/4`,
  };
}

export function penguinButtonHint(save: SaveData): string {
  const gear = clampGear(save.penguinGear[save.currentCourse] ?? 0);
  return nextGearLabel(gear);
}

export function canAfford(save: SaveData, cost: number): boolean {
  return save.coins >= cost;
}

export function applySlingshot(save: SaveData): SaveData {
  const quote = quoteSlingshot(save);
  if (quote.maxed || !canAfford(save, quote.cost)) return save;
  return {
    ...save,
    coins: save.coins - quote.cost,
    slingshotLevel: save.slingshotLevel + 1,
  };
}

export function applyIncome(save: SaveData): SaveData {
  const quote = quoteIncome(save);
  if (quote.maxed || !canAfford(save, quote.cost)) return save;
  return {
    ...save,
    coins: save.coins - quote.cost,
    incomeLevel: save.incomeLevel + 1,
  };
}

export function applyPenguin(save: SaveData): SaveData {
  const quote = quotePenguin(save);
  if (quote.maxed || !canAfford(save, quote.cost)) return save;
  const course = save.currentCourse;
  return {
    ...save,
    coins: save.coins - quote.cost,
    penguinGear: {
      ...save.penguinGear,
      [course]: clampGear((save.penguinGear[course] ?? 0) + 1),
    },
  };
}

export function computeFlightStats(
  slingshotLevel: number,
  gearCount: number,
  course: CourseId,
  fishTurboLevel: number,
): FlightStats {
  const gear = clampGear(gearCount);
  const themeBoost = course === 1 ? 1 : course === 2 ? 1.12 : 1.24;
  const sling = Math.max(0, slingshotLevel);

  let drag = 0.78;
  let lift = 0.03;
  let friction = 1.7;
  let bounce = 0.1;
  let thrust = 0;

  if (gear >= 1) {
    friction = 0.26;
    bounce = 0.4;
    drag = 0.52;
  }
  if (gear >= 2) {
    lift = 0.5;
    drag = 0.42;
  }
  if (gear >= 3) {
    lift = 0.8;
    drag = 0.32;
    bounce = 0.46;
  }
  if (gear >= 4) {
    thrust = 6.4 * themeBoost;
    drag = 0.28;
    lift += 0.05;
  }

  return {
    launchSpeed: (20.5 + sling * 1.7) * (gear === 0 ? 0.74 : 1),
    drag,
    lift: lift * themeBoost,
    friction,
    bounce,
    thrust,
    pitchRate: 2.1 + gear * 0.15,
    steerRate: 1.45 + gear * 0.1,
    turboPower: fishTurboLevel <= 0 ? 0 : 12 + fishTurboLevel * 3.2,
  };
}

export function turboCharges(fishTurboLevel: number): number {
  if (fishTurboLevel <= 0) return 0;
  return 2 + Math.min(4, fishTurboLevel);
}
