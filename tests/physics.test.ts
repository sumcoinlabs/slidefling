import { describe, expect, it } from "vitest";
import { getCourse } from "../src/core/levels";
import {
  applySlingshotPose,
  createBody,
  launchFromSlingshot,
  reachedFinish,
  simulateRun,
  speedOf,
  stepBody,
} from "../src/core/physics";
import { computeFlightStats } from "../src/core/upgrades";

describe("slide and glide physics", () => {
  const course = getCourse(1);

  it("launches forward from the slingshot with more pull giving more speed", () => {
    const stats = computeFlightStats(0, 0, 1, 0);
    const weak = createBody(course);
    const strong = createBody(course);
    applySlingshotPose(weak, course, 0.3, 0);
    applySlingshotPose(strong, course, 1, 0);
    launchFromSlingshot(weak, stats, 0.3);
    launchFromSlingshot(strong, stats, 1);
    expect(strong.vz).toBeGreaterThan(weak.vz);
    expect(strong.vz).toBeGreaterThan(8);
    expect(strong.grounded).toBe(false);
  });

  it("lets a bare penguin hop only a short first-launch distance", () => {
    const stats = computeFlightStats(0, 0, 1, 0);
    const run = simulateRun({ course, stats, pull: 1, seconds: 20 });
    expect(run.body.stopped).toBe(true);
    expect(run.distance).toBeGreaterThan(8);
    expect(run.distance).toBeLessThan(70);
    expect(run.distance).toBeLessThan(course.finishZ * 0.4);
  });

  it("lets upgraded gear travel farther than a bare penguin", () => {
    const bare = simulateRun({
      course,
      stats: computeFlightStats(0, 0, 1, 0),
      pull: 1,
      seconds: 30,
    });
    const geared = simulateRun({
      course,
      stats: computeFlightStats(0, 4, 1, 0),
      pull: 1,
      seconds: 40,
    });
    expect(geared.distance).toBeGreaterThan(bare.distance + 80);
  });

  it("builds speed when dipping and can bounce or climb with sled gear", () => {
    const stats = computeFlightStats(2, 1, 1, 0);
    const body = createBody(course);
    applySlingshotPose(body, course, 1, 0);
    launchFromSlingshot(body, stats, 1);
    for (let i = 0; i < 40; i++) {
      stepBody(body, { pitch: -0.8, steer: 0, boost: false }, stats, course, 1 / 60);
    }
    const diveSpeed = speedOf(body);
    const climb = createBody(course);
    applySlingshotPose(climb, course, 1, 0);
    launchFromSlingshot(climb, stats, 1);
    for (let i = 0; i < 40; i++) {
      stepBody(climb, { pitch: 0.8, steer: 0, boost: false }, stats, course, 1 / 60);
    }
    expect(diveSpeed).toBeGreaterThan(speedOf(climb) - 0.5);
  });

  it("detects the finish arch only after the course distance", () => {
    const body = createBody(course);
    body.z = course.finishZ - 2;
    body.x = 0;
    expect(reachedFinish(body, course)).toBe(false);
    body.z = course.finishZ + 0.2;
    expect(reachedFinish(body, course)).toBe(true);
  });
});
