export type Side = 1 | -1;
export type RunStatus = 'menu' | 'running' | 'paused' | 'over';
export type ItemKind = 'coin' | 'hazard';
export type PowerUpKind = 'magnet' | 'shield' | 'speed' | 'double-score';
export type ObstacleKind =
  | 'energy-barrier'
  | 'rotating-gate'
  | 'floating-rock'
  | 'low-barrier'
  | 'high-barrier'
  | 'gravity-obstacle'
  | 'bridge-gap';
export interface TrackItem {
  kind: ItemKind | 'crystal' | 'powerup' | 'reward-box';
  lane: number;
  side: Side;
  z: number;
  hit: boolean;
  powerUp?: PowerUpKind;
  obstacle?: ObstacleKind;
  value?: number;
}
export type PowerUpTimers = Record<PowerUpKind, number>;
export interface GravityZone {
  start: number;
  end: number;
  upperLanes: number[];
  safe: boolean;
  route: 'upper' | 'lower';
}
export interface Progress {
  best: number;
  coins: number;
  board: number;
  unlocked: number[];
}
export interface Snapshot {
  status: RunStatus;
  distance: number;
  score: number;
  runCoins: number;
  lane: number;
  side: Side;
  speed: number;
  progress: Progress;
}
