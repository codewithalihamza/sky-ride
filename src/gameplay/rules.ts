import { BOARD_COSTS, MAX_SPEED, START_SPEED } from '../config/game';
import type { Progress, Side, TrackItem } from '../types/game';
import { clamp } from '../utils/math';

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
