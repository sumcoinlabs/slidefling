export type AgeGroup = "under16" | "16plus";

export type CourseId = 1 | 2 | 3;

export type ThemeId = "wooden" | "aviator" | "turbo";

export type GearPiece = "sled" | "leftWing" | "rightWing" | "jet";

export type GamePhase = "boot" | "aim" | "drag" | "flight" | "result";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface FlightInput {
  pitch: number;
  steer: number;
  boost: boolean;
}

export interface FlightStats {
  launchSpeed: number;
  drag: number;
  lift: number;
  friction: number;
  bounce: number;
  thrust: number;
  pitchRate: number;
  steerRate: number;
  turboPower: number;
}

export interface BodyState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  pitch: number;
  yaw: number;
  roll: number;
  grounded: boolean;
  stopped: boolean;
  distance: number;
  airTime: number;
  boostLeft: number;
}

export interface RingDef {
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface ObstacleDef {
  x: number;
  z: number;
  radius: number;
  height: number;
  kind: "iceberg" | "snowman";
}

export interface RampDef {
  z: number;
  width: number;
  height: number;
  length: number;
}

export interface CourseDef {
  id: CourseId;
  name: string;
  theme: ThemeId;
  themeName: string;
  finishZ: number;
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  snowColor: number;
  iceColor: number;
  rings: RingDef[];
  obstacles: ObstacleDef[];
  ramps: RampDef[];
}

export interface SaveData {
  version: 1;
  coins: number;
  slingshotLevel: number;
  incomeLevel: number;
  penguinGear: Record<CourseId, number>;
  bestDistance: number;
  bestByCourse: Record<CourseId, number>;
  unlockedCourses: CourseId[];
  currentCourse: CourseId;
  mute: boolean;
  ageGroup: AgeGroup | null;
  fishTurboLevel: number;
  removeAds: boolean;
  starterPackOwned: boolean;
}

export interface UpgradeQuote {
  kind: "slingshot" | "penguin" | "income";
  level: number;
  maxed: boolean;
  cost: number;
  label: string;
}
