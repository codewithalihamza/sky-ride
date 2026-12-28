export const SEGMENT_LENGTH = 12;
export const LANE_SPACING = 2.15;
export const TRACK_WIDTH = 7.7;
export const START_SPEED = 13;
export const MAX_SPEED = 26;
export const BOARD_COSTS = [0, 30, 90, 180] as const;
export const BOARD_COLORS = [0x23e9cf, 0xff70ae, 0xffd368, 0x8e8aff] as const;
export const BOARD_NAMES = [
  'Aero Mint',
  'Sunset Flash',
  'Solar Gold',
  'Nebula',
] as const;
export { CHARACTER_COSTS, CHARACTER_NAMES } from './riders';
export const ENVIRONMENT_COSTS = [
  0, 140, 220, 300, 380, 420, 460, 500,
] as const;
