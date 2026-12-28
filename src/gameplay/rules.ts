import { BOARD_COSTS, MAX_SPEED, START_SPEED } from '../config/game';
import type {
  ObstacleKind,
  PowerUpKind,
  PowerUpTimers,
  Progress,
  Side,
  TrackItem,
} from '../types/game';
import type { GravityZone } from '../types/game';
import { clamp } from '../utils/math';

export const FIXED_STEP = 1 / 60;
export const JUMP_VELOCITY = 7.2;
export const GRAVITY_ACCELERATION = 20;
export const DUCK_DURATION = 0.65;
export const GRAVITY_COOLDOWN = 1.25;
export const GRAVITY_SCORE_BONUS = 40;
export const POWERUP_DURATION: Record<PowerUpKind, number> = {
  magnet: 8,
  shield: 1,
  speed: 5,
  'double-score': 7,
};
export const createPowerUpTimers = (): PowerUpTimers => ({
  magnet: 0,
  shield: 0,
  speed: 0,
  'double-score': 0,
});
export function collectPowerUp(
  timers: PowerUpTimers,
  kind: PowerUpKind,
): PowerUpTimers {
  return {
    ...timers,
    [kind]:
      kind === 'shield' ? 1 : Math.max(timers[kind], POWERUP_DURATION[kind]),
  };
}
export function advancePowerUps(
  timers: PowerUpTimers,
  dt: number,
): PowerUpTimers {
  return {
    magnet: Math.max(0, timers.magnet - dt),
    shield: timers.shield,
    speed: Math.max(0, timers.speed - dt),
    'double-score': Math.max(0, timers['double-score'] - dt),
  };
}
export function advancePowerUpsInPlace(
  timers: PowerUpTimers,
  dt: number,
): void {
  timers.magnet = Math.max(0, timers.magnet - dt);
  timers.speed = Math.max(0, timers.speed - dt);
  timers['double-score'] = Math.max(0, timers['double-score'] - dt);
}
export const magnetCollects = (
  itemLane: number,
  playerLane: number,
  z: number,
): boolean => Math.abs(itemLane - playerLane) <= 1 && Math.abs(z) <= 2.4;
export function consumeShield(timers: PowerUpTimers): {
  timers: PowerUpTimers;
  blocked: boolean;
} {
  if (timers.shield <= 0) return { timers, blocked: false };
  return { timers: { ...timers, shield: 0 }, blocked: true };
}
export function scoreWithCombo(
  base: number,
  combo: number,
  doubleScore: boolean,
): number {
  return Math.floor(base * Math.max(1, combo) * (doubleScore ? 2 : 1));
}
export const defaultProgress = (): Progress => ({
  best: 0,
  coins: 0,
  board: 0,
  unlocked: [0],
});
export const nextLane = (lane: number, direction: number): number =>
  clamp(lane + Math.sign(direction), -1, 1);
export const switchSide = (side: Side): Side => (side === 1 ? -1 : 1);
export const runSpeed = (distance: number): number =>
  Math.min(MAX_SPEED, START_SPEED + distance / 125);
export const runScore = (distance: number, coins: number): number =>
  Math.floor(distance * 2) + coins * 25;
export const collides = (item: TrackItem, lane: number, side: Side): boolean =>
  !item.hit &&
  item.lane === lane &&
  item.side === side &&
  Math.abs(item.z) < 0.75;
export const canUnlock = (progress: Progress, index: number): boolean =>
  index >= 0 &&
  index < BOARD_COSTS.length &&
  !progress.unlocked.includes(index) &&
  progress.coins >= BOARD_COSTS[index];
export const unlock = (progress: Progress, index: number): Progress =>
  canUnlock(progress, index)
    ? {
        ...progress,
        coins: progress.coins - BOARD_COSTS[index],
        board: index,
        unlocked: [...progress.unlocked, index],
      }
    : progress;

export interface MotionState {
  lane: number;
  lanePosition: number;
  forwardSpeed: number;
  distance: number;
  verticalPosition: number;
  verticalVelocity: number;
  duckRemaining: number;
  side: Side;
  gravityCooldown: number;
  gravityBonus: number;
}
export function createMotionState(): MotionState {
  return {
    lane: 0,
    lanePosition: 0,
    forwardSpeed: START_SPEED,
    distance: 0,
    verticalPosition: 0,
    verticalVelocity: 0,
    duckRemaining: 0,
    side: 1,
    gravityCooldown: 0,
    gravityBonus: 0,
  };
}
export function requestJump(state: MotionState): boolean {
  if (state.verticalPosition > 0.001 || state.verticalVelocity > 0)
    return false;
  state.duckRemaining = 0;
  state.verticalVelocity = JUMP_VELOCITY;
  return true;
}
export function requestDuck(state: MotionState): void {
  if (state.verticalPosition > 0)
    state.verticalVelocity = Math.min(-6, state.verticalVelocity);
  state.duckRemaining = DUCK_DURATION;
}
export function canSwitchGravity(
  state: MotionState,
  zone: GravityZone | undefined,
  obstacles: TrackItem[],
  lane: number,
  landingDistance: number,
): boolean {
  if (
    !zone ||
    !zone.safe ||
    state.gravityCooldown > 0 ||
    state.verticalPosition > 0.2 ||
    state.duckRemaining > 0
  )
    return false;
  if (
    landingDistance < zone.start ||
    landingDistance > zone.end ||
    (zone.route === 'upper' && !zone.upperLanes.includes(lane))
  )
    return false;
  return !obstacles.some(
    (item) =>
      !item.hit &&
      item.kind === 'hazard' &&
      item.side === switchSide(state.side) &&
      item.lane === lane &&
      item.z >= 0 &&
      item.z <= 4,
  );
}
export function switchGravity(
  state: MotionState,
  zone?: GravityZone,
  obstacles: TrackItem[] = [],
): boolean {
  if (!canSwitchGravity(state, zone, obstacles, state.lane, state.distance + 2))
    return false;
  state.side = switchSide(state.side);
  state.verticalPosition = 0;
  state.verticalVelocity = 0;
  state.gravityCooldown = GRAVITY_COOLDOWN;
  state.gravityBonus += GRAVITY_SCORE_BONUS;
  return true;
}
export function advanceMotion(
  state: MotionState,
  dt: number,
  speedMultiplier = 1,
): void {
  const uncappedDistance =
    (state.distance + START_SPEED * 125) * Math.exp(dt / 125) -
    START_SPEED * 125;
  const capped = Math.min(uncappedDistance, state.distance + MAX_SPEED * dt);
  state.distance += (capped - state.distance) * speedMultiplier;
  state.forwardSpeed = runSpeed(state.distance) * speedMultiplier;
  state.lanePosition +=
    (state.lane - state.lanePosition) * (1 - Math.exp(-13 * dt));
  if (state.verticalPosition > 0 || state.verticalVelocity > 0) {
    state.verticalVelocity -= GRAVITY_ACCELERATION * dt;
    state.verticalPosition += state.verticalVelocity * dt;
    if (state.verticalPosition < 0) {
      state.verticalPosition = 0;
      state.verticalVelocity = 0;
    }
  }
  state.duckRemaining = Math.max(0, state.duckRemaining - dt);
  state.gravityCooldown = Math.max(0, state.gravityCooldown - dt);
}
export function collidesWithObstacle(
  z: number,
  obstacleLane: number,
  playerLane: number,
  ducking: boolean,
  jumping: boolean,
  halfDepth = 0.55,
  obstacle?: ObstacleKind,
): boolean {
  if (Math.abs(obstacleLane - playerLane) > 0.51 || Math.abs(z) > halfDepth)
    return false;
  if (obstacle === 'bridge-gap') return !jumping;
  if (obstacle === 'low-barrier' || obstacle === 'log') return !jumping;
  if (obstacle === 'high-barrier') return !ducking || jumping;
  if (obstacle) return true;
  return !ducking && !jumping;
}

export class RideVitals {
  hearts = 2;
  immunity = 0;
  recharge = 0;
  revived = false;
  tick(dt: number) {
    this.immunity = Math.max(0, this.immunity - dt);
    this.recharge = Math.max(0, this.recharge - dt);
  }
  boost(timers: PowerUpTimers) {
    if (this.recharge > 0 || timers.speed > 0 || !this.hearts) return false;
    timers.speed = POWERUP_DURATION.speed;
    this.recharge = timers.speed + 10;
    return true;
  }
  hit() {
    if (this.immunity > 0 || !this.hearts) return false;
    this.hearts--;
    this.immunity = this.hearts ? 1.75 : 0;
    return true;
  }
  revive(wallet: { crystals: number }) {
    if (this.hearts || this.revived || wallet.crystals < 1) return false;
    wallet.crystals--;
    this.revived = true;
    this.hearts = 1;
    this.immunity = 3;
    return true;
  }
}
