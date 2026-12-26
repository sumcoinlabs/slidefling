import { describe, expect, it } from "vitest";
import { defaultSave } from "../src/core/save";
import {
  applyIncome,
  applyPenguin,
  applySlingshot,
  coinsForRun,
  computeFlightStats,
  incomeCost,
  incomeMultiplier,
  penguinCost,
  slingshotCost,
} from "../src/core/upgrades";

describe("upgrade math", () => {
  it("raises slingshot, penguin, and income costs with level", () => {
    expect(slingshotCost(1)).toBeGreaterThan(slingshotCost(0));
    expect(incomeCost(2)).toBeGreaterThan(incomeCost(1));
    expect(penguinCost(1, 1)).toBeGreaterThan(penguinCost(0, 1));
    expect(penguinCost(0, 3)).toBeGreaterThan(penguinCost(0, 1));
  });

  it("spends coins and increases the matching upgrade", () => {
    let save = { ...defaultSave(), coins: 500 };
    save = applySlingshot(save);
    save = applyIncome(save);
    save = applyPenguin(save);
    expect(save.slingshotLevel).toBe(1);
    expect(save.incomeLevel).toBe(1);
    expect(save.penguinGear[1]).toBe(1);
    expect(save.coins).toBeLessThan(500);
  });

  it("refuses purchases the player cannot afford", () => {
    const save = { ...defaultSave(), coins: 0 };
    expect(applySlingshot(save)).toEqual(save);
    expect(applyPenguin(save)).toEqual(save);
    expect(applyIncome(save)).toEqual(save);
  });

  it("scales run income with distance, rings, and the income multiplier", () => {
    expect(incomeMultiplier(0)).toBe(1);
    expect(incomeMultiplier(2)).toBeGreaterThan(1);
    const low = coinsForRun(40, 0, 0);
    const high = coinsForRun(40, 0, 4);
    const rings = coinsForRun(40, 2, 0);
    expect(high).toBeGreaterThan(low);
    expect(rings).toBeGreaterThan(low);
  });

  it("improves flight stats as slingshot and gear increase", () => {
    const bare = computeFlightStats(0, 0, 1, 0);
    const sling = computeFlightStats(5, 0, 1, 0);
    const full = computeFlightStats(5, 4, 1, 2);
    expect(sling.launchSpeed).toBeGreaterThan(bare.launchSpeed);
    expect(full.lift).toBeGreaterThan(bare.lift);
    expect(full.thrust).toBeGreaterThan(0);
    expect(full.turboPower).toBeGreaterThan(0);
    expect(bare.turboPower).toBe(0);
  });
});
