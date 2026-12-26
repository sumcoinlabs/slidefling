import { describe, expect, it } from "vitest";
import {
  GEAR_ORDER,
  attachedGearLabels,
  gearLoadout,
  nextGearLabel,
  nextGearPiece,
  startsBare,
  themeForCourse,
} from "../src/core/evolution";
import { defaultSave } from "../src/core/save";
import { applyPenguin } from "../src/core/upgrades";

describe("4-part penguin evolution", () => {
  it("starts every course as a bare penguin", () => {
    expect(startsBare(1)).toBe(0);
    expect(startsBare(2)).toBe(0);
    expect(startsBare(3)).toBe(0);
    expect(gearLoadout(0)).toEqual({
      sled: false,
      leftWing: false,
      rightWing: false,
      jet: false,
      count: 0,
    });
  });

  it("attaches gear pieces in the required order", () => {
    expect(GEAR_ORDER).toEqual(["sled", "leftWing", "rightWing", "jet"]);
    expect(nextGearPiece(0)).toBe("sled");
    expect(nextGearPiece(1)).toBe("leftWing");
    expect(nextGearPiece(2)).toBe("rightWing");
    expect(nextGearPiece(3)).toBe("jet");
    expect(nextGearPiece(4)).toBeNull();
    expect(gearLoadout(1).sled).toBe(true);
    expect(gearLoadout(1).leftWing).toBe(false);
    expect(gearLoadout(2).leftWing).toBe(true);
    expect(gearLoadout(2).rightWing).toBe(false);
    expect(gearLoadout(3).rightWing).toBe(true);
    expect(gearLoadout(3).jet).toBe(false);
    expect(gearLoadout(4).jet).toBe(true);
    expect(attachedGearLabels(4)).toHaveLength(4);
    expect(nextGearLabel(4)).toBe("Fully evolved");
  });

  it("uses a new gear theme for each course", () => {
    expect(themeForCourse(1)).toBe("wooden");
    expect(themeForCourse(2)).toBe("aviator");
    expect(themeForCourse(3)).toBe("turbo");
  });

  it("evolves only the current course penguin one piece at a time", () => {
    let save = { ...defaultSave(), coins: 2000 };
    save = applyPenguin(save);
    save = applyPenguin(save);
    expect(save.penguinGear[1]).toBe(2);
    expect(save.penguinGear[2]).toBe(0);
    save = { ...save, currentCourse: 2 };
    save = applyPenguin(save);
    expect(save.penguinGear[2]).toBe(1);
    expect(save.penguinGear[1]).toBe(2);
  });
});
