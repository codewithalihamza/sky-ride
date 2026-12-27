export type Side = 1 | -1;
export type RunStatus = 'menu' | 'running' | 'paused' | 'over';
export type ItemKind = 'coin' | 'hazard';
export interface TrackItem {
  kind: ItemKind;
  lane: number;
  side: Side;
  z: number;
  hit: boolean;
}
export interface GravityZone { start: number; end: number; upperLanes: number[]; safe: boolean; route: 'upper' | 'lower'; }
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
