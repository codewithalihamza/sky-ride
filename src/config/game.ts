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
export const CHARACTER_COSTS = [0, 120, 180, 240, 320] as const;
export const ENVIRONMENT_COSTS = [0, 140, 220, 300, 380] as const;
export const CHARACTER_NAMES = [
  'Zephyr',
  'Zephyr - Solar',
  'Zephyr - Violet',
  'Aster',
  'Aster - Aurora',
] as const;
export const ENVIRONMENT_NAMES = [
  'Cloud Kingdom',
  'Neon City',
  'Sunset Valley',
  'Frozen Heights',
  'Sky Forest',
] as const;
