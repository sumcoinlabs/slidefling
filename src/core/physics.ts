import { terrainHeight, terrainSlope } from "./levels";
import type { BodyState, CourseDef, FlightInput, FlightStats, ObstacleDef, RingDef } from "./types";

export const GRAVITY = 18;
export const PENGUIN_RADIUS = 0.62;
export const STOP_SPEED = 1.35;
export const MAX_PULL = 1;
export const MAX_SPEED = 62;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function speedOf(body: BodyState): number {
  return Math.hypot(body.vx, body.vy, body.vz);
}

export function createBody(course: CourseDef): BodyState {
  const z = 0;
  const y = terrainHeight(0, z, course) + PENGUIN_RADIUS + 1.15;
  return {
    x: 0,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    pitch: 0.18,
    yaw: 0,
    roll: 0,
    grounded: true,
    stopped: true,
    distance: 0,
    airTime: 0,
    boostLeft: 0,
  };
}

export function applySlingshotPose(body: BodyState, course: CourseDef, pull: number, lateral: number): void {
  const p = clamp(pull, 0, MAX_PULL);
  body.z = -p * 5.4;
  body.x = clamp(lateral, -1.4, 1.4) * p;
  body.y = terrainHeight(body.x, Math.max(0, body.z), course) + PENGUIN_RADIUS + 1.15 + p * 0.25;
  body.pitch = 0.16 + p * 0.12;
  body.yaw = 0;
  body.roll = 0;
  body.vx = 0;
  body.vy = 0;
  body.vz = 0;
  body.grounded = true;
  body.stopped = true;
}

export function launchFromSlingshot(body: BodyState, stats: FlightStats, pull: number): void {
  const p = clamp(pull, 0.12, MAX_PULL);
  const speed = stats.launchSpeed * (0.42 + 0.58 * p);
  const pitch = 0.32 + p * 0.06;
  body.pitch = pitch;
  body.yaw = 0;
  body.vx = 0;
  body.vy = Math.sin(pitch) * speed + 2.4;
  body.vz = Math.cos(pitch) * speed;
  body.grounded = false;
  body.stopped = false;
  body.airTime = 0;
  body.distance = Math.max(0, body.z);
  body.y += 0.35;
}

function heading(body: BodyState): { fx: number; fy: number; fz: number } {
  const cp = Math.cos(body.pitch);
  return {
    fx: Math.sin(body.yaw) * cp,
    fy: Math.sin(body.pitch),
    fz: Math.cos(body.yaw) * cp,
  };
}

function integrateAir(body: BodyState, input: FlightInput, stats: FlightStats, dt: number): void {
  const pitchCmd = clamp(input.pitch, -1, 1);
  const steerCmd = clamp(input.steer, -1, 1);
  const targetPitch = pitchCmd * 0.7;
  body.pitch += (targetPitch - body.pitch) * clamp(stats.pitchRate * dt, 0, 1);
  body.yaw += steerCmd * stats.steerRate * dt;
  body.yaw = clamp(body.yaw, -0.9, 0.9);
  body.roll += (-steerCmd * 0.6 - body.roll) * clamp(7 * dt, 0, 1);

  let speed = Math.max(0.4, speedOf(body));

  if (pitchCmd < -0.05) {
    speed += -pitchCmd * 11 * dt;
  } else if (pitchCmd > 0.05) {
    speed -= pitchCmd * (8.2 - stats.lift * 3.4) * dt;
  }

  speed += stats.thrust * 0.55 * dt;
  if (input.boost && body.boostLeft > 0 && stats.turboPower > 0) {
    speed += stats.turboPower * 0.8 * dt;
    body.boostLeft = Math.max(0, body.boostLeft - dt);
  }

  speed -= stats.drag * speed * 0.62 * dt;
  speed = clamp(speed, 0.4, MAX_SPEED);

  const { fx, fy, fz } = heading(body);
  const glideSpeed = clamp((speed - 8) / 22, 0, 1);
  const liftSupport = clamp(stats.lift * glideSpeed, 0, 0.88);
  body.vx = fx * speed;
  body.vz = fz * speed;
  body.vy = fy * speed - GRAVITY * (1 - liftSupport) * dt * 8.2;

  body.x += body.vx * dt;
  body.y += body.vy * dt;
  body.z += body.vz * dt;
  body.airTime += dt;
}

function integrateGround(body: BodyState, input: FlightInput, stats: FlightStats, course: CourseDef, dt: number): void {
  const slope = terrainSlope(body.x, body.z, course);
  const steerCmd = clamp(input.steer, -1, 1);
  body.vz += -slope.dz * GRAVITY * 0.55 * dt;
  body.vx += -slope.dx * GRAVITY * 0.5 * dt;
  body.yaw += steerCmd * stats.steerRate * 0.75 * dt;
  body.vx += Math.sin(body.yaw) * 8 * steerCmd * dt;
  body.pitch += (0.02 - body.pitch) * clamp(5 * dt, 0, 1);
  body.roll += (0 - body.roll) * clamp(6 * dt, 0, 1);

  if (stats.thrust > 0) body.vz += stats.thrust * 0.18 * dt;
  if (input.boost && body.boostLeft > 0 && stats.turboPower > 0) {
    body.vz += stats.turboPower * 0.8 * dt;
    body.boostLeft = Math.max(0, body.boostLeft - dt);
  }

  if (input.pitch < -0.2) {
    body.vz += 6 * dt;
  }

  const friction = Math.exp(-stats.friction * dt);
  body.vx *= friction;
  body.vz *= friction;

  body.x += body.vx * dt;
  body.z += body.vz * dt;

  const ground = terrainHeight(body.x, body.z, course) + PENGUIN_RADIUS;
  const ahead = terrainHeight(body.x, body.z + 1.6, course) + PENGUIN_RADIUS;
  const climbing = ahead - ground;
  const planar = Math.hypot(body.vx, body.vz);

  if ((climbing > 0.22 && planar > 4.4) || (input.pitch > 0.45 && planar > 8 && stats.lift > 0.15)) {
    body.grounded = false;
    body.vy = Math.max(3.6, planar * 0.28 + stats.bounce * 5.5);
    body.pitch = Math.max(body.pitch, 0.2);
    body.y = ground + 0.08;
  } else {
    body.y = ground;
    body.vy = 0;
  }

  if (planar < STOP_SPEED) {
    body.vx *= 0.4;
    body.vz *= 0.4;
    if (planar < 0.55) {
      body.vx = 0;
      body.vz = 0;
      body.stopped = true;
    }
  }
}

export function stepBody(
  body: BodyState,
  input: FlightInput,
  stats: FlightStats,
  course: CourseDef,
  dt: number,
): void {
  if (body.stopped) return;
  const step = clamp(dt, 0, 0.033);

  if (!body.grounded) {
    integrateAir(body, input, stats, step);
    const ground = terrainHeight(body.x, body.z, course) + PENGUIN_RADIUS;
    if (body.y <= ground && body.airTime > 0.08) {
      const impact = -body.vy;
      body.y = ground;
      const canBounce = stats.bounce >= 0.28 && impact > 4.2 && speedOf(body) > 8;
      if (canBounce) {
        body.vy = impact * stats.bounce + 1.4;
        body.vz *= 0.98;
        body.grounded = false;
        body.pitch = Math.max(body.pitch, 0.12);
      } else {
        body.vy = 0;
        body.grounded = true;
        body.vz *= 0.94;
      }
    }
  } else {
    integrateGround(body, input, stats, course, step);
  }

  if (Math.abs(body.x) > 15.5) {
    body.x = clamp(body.x, -15.5, 15.5);
    body.vx *= -0.25;
    body.vz *= 0.86;
  }
  body.distance = Math.max(body.distance, Math.max(0, body.z));
}

export function collectRings(body: BodyState, rings: RingDef[], collected: Set<number>): number[] {
  const gained: number[] = [];
  rings.forEach((ring, index) => {
    if (collected.has(index)) return;
    const dist = Math.hypot(body.x - ring.x, body.y - ring.y, body.z - ring.z);
    if (dist <= ring.radius + 0.85) {
      collected.add(index);
      gained.push(index);
      body.vz += 3.2;
      body.vy += 1.1;
    }
  });
  return gained;
}

export function hitObstacles(body: BodyState, obstacles: ObstacleDef[], course: CourseDef): boolean {
  let hit = false;
  for (const obstacle of obstacles) {
    const ground = terrainHeight(obstacle.x, obstacle.z, course);
    const dx = body.x - obstacle.x;
    const dz = body.z - obstacle.z;
    const planar = Math.hypot(dx, dz);
    if (planar < obstacle.radius + 0.55 && body.y < ground + obstacle.height + 0.4) {
      hit = true;
      const nx = planar > 0.001 ? dx / planar : 1;
      const nz = planar > 0.001 ? dz / planar : 0;
      body.x = obstacle.x + nx * (obstacle.radius + 0.6);
      body.z = obstacle.z + nz * (obstacle.radius + 0.6);
      body.vx = nx * 4;
      body.vz *= 0.42;
      body.vy = Math.max(body.vy, 1.2);
      body.grounded = false;
    }
  }
  return hit;
}

export function reachedFinish(body: BodyState, course: CourseDef): boolean {
  return body.z >= course.finishZ && Math.abs(body.x) < 8 && body.y < terrainHeight(body.x, course.finishZ, course) + 18;
}

export function simulateRun(options: {
  course: CourseDef;
  stats: FlightStats;
  pull?: number;
  seconds?: number;
  inputAt?: (time: number, body: BodyState) => FlightInput;
}): { distance: number; time: number; maxY: number; body: BodyState } {
  const body = createBody(options.course);
  applySlingshotPose(body, options.course, options.pull ?? 1, 0);
  launchFromSlingshot(body, options.stats, options.pull ?? 1);
  const dt = 1 / 60;
  const limit = options.seconds ?? 22;
  let time = 0;
  let maxY = body.y;
  while (time < limit && !body.stopped) {
    const input = options.inputAt?.(time, body) ?? { pitch: 0, steer: 0, boost: false };
    stepBody(body, input, options.stats, options.course, dt);
    maxY = Math.max(maxY, body.y);
    time += dt;
  }
  return { distance: body.distance, time, maxY, body };
}
