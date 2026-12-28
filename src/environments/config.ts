import * as THREE from 'three';

export interface EnvironmentConfig {
  id: number;
  name: string;
  description: string;
  cost: number;
  sky: [number, number, number];
  horizon: [number, number, number];
  fog: number;
  fogDensity: number;
  ambient: number;
  hemisphereSky: number;
  hemisphereGround: number;
  hemisphereIntensity: number;
  keyColor: number;
  keyIntensity: number;
  fillColor: number;
  fillIntensity: number;
  track: { edge: number; center: number; deck: number; glow: number };
  decorations:
    | 'cloud-kingdom'
    | 'neon-city'
    | 'sunset-valley'
    | 'frozen-heights'
    | 'sky-forest';
  particles: {
    kind: 'cloud-drift' | 'city-glints' | 'sunset-haze' | 'snow';
    color: number;
    count: number;
  };
  ambientAudio: { volume: number; rate: number };
}

export const ENVIRONMENTS: readonly EnvironmentConfig[] = [
  {
    id: 0,
    name: 'Cloud Kingdom',
    description: 'Floating gardens above a luminous sea of clouds.',
    cost: 0,
    sky: [0.26, 0.62, 0.84],
    horizon: [0.76, 0.88, 0.85],
    fog: 0x90c5cd,
    fogDensity: 0.0052,
    ambient: 0xe5f2ec,
    hemisphereSky: 0xc6f1fa,
    hemisphereGround: 0x816b5e,
    hemisphereIntensity: 1.25,
    keyColor: 0xffdfa8,
    keyIntensity: 2.1,
    fillColor: 0x8ee9f6,
    fillIntensity: 0.55,
    track: { edge: 0x29c5c6, center: 0xff862e, deck: 0x896850, glow: 0x54f9f0 },
    decorations: 'cloud-kingdom',
    particles: { kind: 'cloud-drift', color: 0xeafcff, count: 0 },
    ambientAudio: { volume: 0.23, rate: 1 },
  },
  {
    id: 1,
    name: 'Neon City',
    description: 'Race between sky towers and bright holographic avenues.',
    cost: 140,
    sky: [0.035, 0.015, 0.16],
    horizon: [0.21, 0.045, 0.34],
    fog: 0x29194d,
    fogDensity: 0.006,
    ambient: 0x583d90,
    hemisphereSky: 0x6f48bb,
    hemisphereGround: 0x171127,
    hemisphereIntensity: 0.72,
    keyColor: 0xe15cff,
    keyIntensity: 1.55,
    fillColor: 0x39f4ff,
    fillIntensity: 1.1,
    track: { edge: 0x36f4ff, center: 0xd83bff, deck: 0x161a38, glow: 0x53f7ff },
    decorations: 'neon-city',
    particles: { kind: 'city-glints', color: 0x72eaff, count: 48 },
    ambientAudio: { volume: 0.25, rate: 1.04 },
  },
  {
    id: 2,
    name: 'Sunset Valley',
    description: 'Golden light spills across the last floating peaks.',
    cost: 220,
    sky: [0.16, 0.055, 0.26],
    horizon: [0.95, 0.3, 0.19],
    fog: 0xa95e68,
    fogDensity: 0.0068,
    ambient: 0xffb18a,
    hemisphereSky: 0xff8c70,
    hemisphereGround: 0x493053,
    hemisphereIntensity: 0.88,
    keyColor: 0xffba57,
    keyIntensity: 2.5,
    fillColor: 0x9b5dcb,
    fillIntensity: 0.52,
    track: { edge: 0xff8755, center: 0xffd26b, deck: 0x59404c, glow: 0xffa453 },
    decorations: 'sunset-valley',
    particles: { kind: 'sunset-haze', color: 0xffb17d, count: 36 },
    ambientAudio: { volume: 0.22, rate: 0.96 },
  },
  {
    id: 3,
    name: 'Frozen Heights',
    description: 'Glide over crystal bridges and frozen falls.',
    cost: 300,
    sky: [0.055, 0.2, 0.42],
    horizon: [0.38, 0.76, 0.9],
    fog: 0x8ccde0,
    fogDensity: 0.0058,
    ambient: 0xc9efff,
    hemisphereSky: 0xa6e8ff,
    hemisphereGround: 0x354c75,
    hemisphereIntensity: 1.05,
    keyColor: 0xb4eaff,
    keyIntensity: 1.9,
    fillColor: 0x55dfff,
    fillIntensity: 0.9,
    track: { edge: 0x7cecff, center: 0xa5caff, deck: 0x395c80, glow: 0x73efff },
    decorations: 'frozen-heights',
    particles: { kind: 'snow', color: 0xe5faff, count: 180 },
    ambientAudio: { volume: 0.2, rate: 0.9 },
  },
  {
    id: 4,
    name: 'Sky Forest',
    description: 'Cedar groves and floating cascades.',
    cost: 380,
    sky: [0.035, 0.26, 0.28],
    horizon: [0.57, 0.82, 0.53],
    fog: 0x77a98d,
    fogDensity: 0.008,
    ambient: 0xc4eee0,
    hemisphereSky: 0xbeedc6,
    hemisphereGround: 0x3c6056,
    hemisphereIntensity: 1.05,
    keyColor: 0xffdc92,
    keyIntensity: 2.3,
    fillColor: 0x56cdb6,
    fillIntensity: 0.72,
    track: { edge: 0x21bea0, center: 0xdda34c, deck: 0x365d4c, glow: 0x8bffd5 },
    decorations: 'sky-forest',
    particles: { kind: 'sunset-haze', color: 0xe7ff88, count: 48 },
    ambientAudio: { volume: 0.22, rate: 0.94 },
  },
] as const;

export function environmentConfig(id: number): EnvironmentConfig {
  return ENVIRONMENTS[id] ?? ENVIRONMENTS[0]!;
}

export function skyColor(value: [number, number, number]): THREE.Vector3 {
  return new THREE.Vector3(...value);
}
