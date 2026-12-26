import type { CourseDef, CourseId } from "./types";

export const COURSES: Record<CourseId, CourseDef> = {
  1: {
    id: 1,
    name: "Penguin Bay",
    theme: "wooden",
    themeName: "Wooden Gear",
    finishZ: 220,
    skyTop: 0x8fd4f2,
    skyBottom: 0xe8f6ff,
    fogColor: 0xc5e7f5,
    snowColor: 0xf4fbff,
    iceColor: 0x9ad7ea,
    ramps: [
      { z: 48, width: 10, height: 3.4, length: 16 },
      { z: 96, width: 11, height: 4.2, length: 18 },
      { z: 150, width: 12, height: 3.8, length: 16 },
    ],
    rings: [
      { x: 0, y: 11, z: 58, radius: 3.4 },
      { x: -3.5, y: 13, z: 108, radius: 3.4 },
      { x: 3.2, y: 12.5, z: 162, radius: 3.4 },
      { x: 0, y: 10.5, z: 198, radius: 3.6 },
    ],
    obstacles: [
      { x: -6.5, z: 72, radius: 2.1, height: 4.2, kind: "iceberg" },
      { x: 6.2, z: 88, radius: 1.5, height: 3.1, kind: "snowman" },
      { x: -5.4, z: 128, radius: 2.3, height: 4.6, kind: "iceberg" },
      { x: 5.8, z: 142, radius: 1.5, height: 3.1, kind: "snowman" },
      { x: 0.2, z: 176, radius: 1.6, height: 3.2, kind: "snowman" },
      { x: -7.2, z: 188, radius: 2.4, height: 4.8, kind: "iceberg" },
    ],
  },
  2: {
    id: 2,
    name: "Glacier Ridge",
    theme: "aviator",
    themeName: "Aviator Penguin",
    finishZ: 320,
    skyTop: 0x6eb7dc,
    skyBottom: 0xd7eef8,
    fogColor: 0xb7d8e8,
    snowColor: 0xeef7fb,
    iceColor: 0x7ec4dc,
    ramps: [
      { z: 54, width: 10, height: 4.0, length: 18 },
      { z: 118, width: 11, height: 5.0, length: 20 },
      { z: 186, width: 12, height: 4.6, length: 18 },
      { z: 248, width: 12, height: 5.2, length: 20 },
    ],
    rings: [
      { x: 2.4, y: 13, z: 66, radius: 3.3 },
      { x: -3.8, y: 15, z: 132, radius: 3.3 },
      { x: 3.6, y: 14.5, z: 200, radius: 3.3 },
      { x: -2.2, y: 13.5, z: 262, radius: 3.4 },
      { x: 0, y: 12, z: 298, radius: 3.6 },
    ],
    obstacles: [
      { x: -6.8, z: 84, radius: 2.3, height: 5.0, kind: "iceberg" },
      { x: 6.4, z: 102, radius: 1.6, height: 3.3, kind: "snowman" },
      { x: 5.6, z: 150, radius: 2.5, height: 5.2, kind: "iceberg" },
      { x: -5.8, z: 168, radius: 1.6, height: 3.3, kind: "snowman" },
      { x: -6.4, z: 220, radius: 2.4, height: 5.0, kind: "iceberg" },
      { x: 6.8, z: 236, radius: 1.6, height: 3.3, kind: "snowman" },
      { x: 0.4, z: 280, radius: 1.7, height: 3.4, kind: "snowman" },
    ],
  },
  3: {
    id: 3,
    name: "Aurora Peaks",
    theme: "turbo",
    themeName: "Turbo Polar Penguin",
    finishZ: 420,
    skyTop: 0x1b2a58,
    skyBottom: 0x6a4d8c,
    fogColor: 0x3d4d78,
    snowColor: 0xe7f0ff,
    iceColor: 0x8fd0ea,
    ramps: [
      { z: 60, width: 10, height: 4.4, length: 18 },
      { z: 130, width: 11, height: 5.4, length: 20 },
      { z: 210, width: 12, height: 5.0, length: 20 },
      { z: 286, width: 12, height: 5.6, length: 22 },
      { z: 352, width: 12, height: 4.8, length: 18 },
    ],
    rings: [
      { x: -2.6, y: 14, z: 74, radius: 3.2 },
      { x: 3.4, y: 16, z: 146, radius: 3.2 },
      { x: -3.6, y: 15.5, z: 226, radius: 3.2 },
      { x: 2.8, y: 14.5, z: 302, radius: 3.3 },
      { x: -1.8, y: 13.5, z: 368, radius: 3.4 },
      { x: 0, y: 12.5, z: 400, radius: 3.6 },
    ],
    obstacles: [
      { x: 6.6, z: 92, radius: 2.4, height: 5.2, kind: "iceberg" },
      { x: -6.2, z: 112, radius: 1.6, height: 3.4, kind: "snowman" },
      { x: -6.8, z: 168, radius: 2.6, height: 5.4, kind: "iceberg" },
      { x: 6.0, z: 188, radius: 1.6, height: 3.4, kind: "snowman" },
      { x: 6.4, z: 248, radius: 2.5, height: 5.3, kind: "iceberg" },
      { x: -6.6, z: 268, radius: 1.7, height: 3.4, kind: "snowman" },
      { x: -5.8, z: 328, radius: 2.4, height: 5.1, kind: "iceberg" },
      { x: 6.2, z: 344, radius: 1.7, height: 3.5, kind: "snowman" },
      { x: 0.3, z: 388, radius: 1.7, height: 3.5, kind: "snowman" },
    ],
  },
};

export function getCourse(id: CourseId): CourseDef {
  return COURSES[id];
}

export function nextCourseId(id: CourseId): CourseId | null {
  if (id === 1) return 2;
  if (id === 2) return 3;
  return null;
}

export function terrainHeight(x: number, z: number, course: CourseDef): number {
  const valley = 0.022 * x * x;
  const hills =
    1.55 * Math.sin(z * 0.042) * Math.cos(x * 0.07) +
    0.85 * Math.sin(z * 0.1 + 1.15) +
    0.35 * Math.sin(x * 0.18 + z * 0.03);
  const downhill = -0.01 * z;
  let height = 2.4 + valley + hills + downhill;

  for (const ramp of course.ramps) {
    const dz = z - ramp.z;
    if (dz >= 0 && dz <= ramp.length && Math.abs(x) <= ramp.width) {
      const t = dz / ramp.length;
      const across = 1 - Math.abs(x) / ramp.width;
      height += ramp.height * Math.sin(t * Math.PI) * (0.55 + 0.45 * across);
    }
  }

  if (z < 10) {
    const pad = 6.8 - z * 0.12;
    height = Math.max(height, pad);
  }

  return height;
}

export function terrainSlope(
  x: number,
  z: number,
  course: CourseDef,
): { dx: number; dz: number } {
  const e = 0.45;
  const dx = (terrainHeight(x + e, z, course) - terrainHeight(x - e, z, course)) / (2 * e);
  const dz = (terrainHeight(x, z + e, course) - terrainHeight(x, z - e, course)) / (2 * e);
  return { dx, dz };
}
