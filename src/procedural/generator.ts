import {
  LANE_SPACING,
  MAX_SPEED,
  SEGMENT_LENGTH,
  START_SPEED,
} from '../config/game';
import type {
  GravityZone,
  ObstacleKind,
  PowerUpKind,
  Side,
  TrackItem,
} from '../types/game';

export type SegmentTemplate =
  | 'straight'
  | 'curve-left'
  | 'curve-right'
  | 'uphill'
  | 'downhill'
  | 'cinematic-ramp'
  | 'narrow-bridge'
  | 'broken-bridge'
  | 'moving-platform'
  | 'gravity-switch'
  | 'alternative-route'
  | 'speed-boost'
  | 'coin-path';
export interface Transform {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
export interface SpawnPoint {
  lane: number;
  side: Side;
  z: number;
  kind:
    | 'coin'
    | 'hazard'
    | 'crystal'
    | 'powerup'
    | 'reward-box'
    | 'decoration'
    | 'boost'
    | 'platform';
}
export interface SegmentPlan {
  index: number;
  seed: number;
  template: SegmentTemplate;
  entry: Transform;
  exit: Transform;
  lanes: { index: number; offset: number; width: number }[];
  collisionSurfaces: { lane: number; side: Side; from: number; to: number }[];
  obstacleSpawnPoints: SpawnPoint[];
  collectibleSpawnPoints: SpawnPoint[];
  decorationPoints: SpawnPoint[];
  supportedGravity: Side[];
  difficulty: number;
  minimumReactionDistance: number;
  safeLanes: number[];
  items: TrackItem[];
  arch: boolean;
  gravityZone?: GravityZone;
}

const TEMPLATES: SegmentTemplate[] = [
  'straight',
  'straight',
  'curve-left',
  'curve-right',
  'uphill',
  'downhill',
  'cinematic-ramp',
  'narrow-bridge',
  'broken-bridge',
  'moving-platform',
  'gravity-switch',
  'alternative-route',
  'speed-boost',
  'coin-path',
];
const reactionSeconds = 0.48 + 0.19 + 0.58 + 1.25;

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0 || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class TrackGenerator {
  private random: () => number;
  private priorTemplate: SegmentTemplate | undefined;
  private priorPriorTemplate: SegmentTemplate | undefined;
  private nextIndex = 0;
  private progression = 0;
  private cursor: Transform = { x: 0, y: 0, z: 0, yaw: 0 };
  constructor(seed = 0x51a7e) {
    this.random = seededRandom(seed);
  }
  setProgression(value: number): void {
    this.progression = Math.max(0, Math.min(1, value));
  }
  generate(): SegmentPlan {
    const index = this.nextIndex++;
    const difficulty = Math.min(1, index / 85 + this.progression * 0.18);
    let available = TEMPLATES.filter(
      (template) =>
        template !== this.priorTemplate && template !== this.priorPriorTemplate,
    );

    let template =
      available[Math.floor(this.random() * available.length)] ?? 'straight';
    if (index < 5) template = index % 2 ? 'coin-path' : 'straight';
    else if (index % 7 === 4) template = 'gravity-switch';
    if ([5, 8, 11, 14].includes(index) && template === 'moving-platform')
      template = 'straight';
    if (template === 'broken-bridge' && index % 3 !== 2) template = 'straight';
    const plan = createSegmentPlan(
      index,
      this.random,
      template,
      difficulty,
      this.cursor,
    );
    this.cursor = plan.exit;
    this.priorPriorTemplate = this.priorTemplate;
    this.priorTemplate = template;
    return plan;
  }
}

export function createSegmentPlan(
  index: number,
  random: () => number = seededRandom(index + 1),
  template?: SegmentTemplate,
  difficulty = Math.max(0, Math.min(1, index / 85)),
  entry: Transform = { x: 0, y: 0, z: index * SEGMENT_LENGTH, yaw: 0 },
): SegmentPlan {
  const selected =
    template ?? TEMPLATES[Math.floor(random() * TEMPLATES.length)];
  const items: TrackItem[] = [];
  const obstacles: SpawnPoint[] = [];
  const collectibles: SpawnPoint[] = [];
  const decorations: SpawnPoint[] = [];
  const lanes = [-1, 0, 1].map((lane) => ({
    index: lane,
    offset: lane * LANE_SPACING,
    width: selected === 'narrow-bridge' ? 1.4 : 2.15,
  }));
  const speed = START_SPEED + (MAX_SPEED - START_SPEED) * difficulty;
  const minReact = speed * reactionSeconds;
  // Teach one side at a time before mixing lanes. At maximum boost,
  // three segments still give just over one second between hazards.
  const opening = index <= 14;
  const spawn = random() < 0.44 + difficulty * 0.48 || opening;
  if (
    spawn &&
    index >= 5 &&
    index % 3 === 2 &&
    selected !== 'broken-bridge' &&
    selected !== 'moving-platform'
  ) {
    const hazardLane = opening
      ? index < 11
        ? -1
        : 1
      : random() < 0.5
        ? -1
        : 1;
    const obstacleKinds: ObstacleKind[] = [
      'van',
      'loader',
      'boulder',
      'low-barrier',
      'high-barrier',
      'log',
    ];
    const item = {
      kind: 'hazard' as const,
      lane: hazardLane,
      side: 1 as Side,
      z: 1,
      hit: false,
      obstacle: obstacleKinds[Math.floor(random() * obstacleKinds.length)],
    };
    items.push(item);
    obstacles.push({ lane: hazardLane, side: 1, z: 1, kind: 'hazard' });
  }
  const safeLanes = [-1, 0, 1].filter(
    (lane) =>
      (selected !== 'broken-bridge' || lane !== 1) &&
      !items.some(
        (item) =>
          item.kind === 'hazard' && item.lane === lane && item.side === 1,
      ),
  );
  const gravityZone: GravityZone | undefined =
    selected === 'gravity-switch'
      ? {
          start: -4.4,
          end: 4.4,
          upperLanes: safeLanes,
          safe: safeLanes.length > 0,
          route: index % 2 ? 'upper' : 'lower',
        }
      : undefined;
  if (
    selected === 'coin-path' ||
    selected === 'alternative-route' ||
    gravityZone ||
    random() > 0.52
  ) {
    const lane =
      index < 5 ? 0 : (safeLanes[Math.floor(random() * safeLanes.length)] ?? 0);
    const side: Side = gravityZone?.route === 'upper' ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const z = -3.4 + i * 2.45;
      items.push({ kind: 'coin', lane, side, z, hit: false });
      collectibles.push({ lane, side, z, kind: 'coin' });
    }
  }
  if (random() < 0.055) {
    const lane = safeLanes[Math.floor(random() * safeLanes.length)] ?? 0;
    items.push({
      kind: 'crystal',
      lane,
      side: 1,
      z: -1.8,
      hit: false,
      value: 5,
    });
    collectibles.push({ lane, side: 1, z: -1.8, kind: 'crystal' });
  }
  const powerUps: PowerUpKind[] = ['magnet', 'shield', 'speed', 'double-score'];
  if (random() < 0.085) {
    const lane = safeLanes[Math.floor(random() * safeLanes.length)] ?? 0;
    const powerUp = powerUps[Math.floor(random() * powerUps.length)];
    items.push({ kind: 'powerup', lane, side: 1, z: -2, hit: false, powerUp });
    collectibles.push({ lane, side: 1, z: -2, kind: 'powerup' });
  }
  if (index > 4 && index % 14 === 8 && !gravityZone) {
    const lane = safeLanes.find((lane) => lane !== 0) ?? safeLanes[0] ?? 0;
    const z = 4.8;
    items.push({ kind: 'reward-box', lane, side: 1, z, hit: false, value: 8 });
    collectibles.push({ kind: 'reward-box', lane, side: 1, z });
  }
  const boost = selected === 'speed-boost';
  if (boost) decorations.push({ lane: 0, side: 1, z: 0, kind: 'boost' });
  if (selected === 'moving-platform')
    decorations.push({ lane: 0, side: 1, z: 0, kind: 'platform' });
  for (let lane = -1; lane <= 1; lane++)
    decorations.push({
      lane,
      side: 1,
      z: -5 + random() * 2.5,
      kind: 'decoration',
    });
  const curve =
    selected === 'curve-left' ? -0.75 : selected === 'curve-right' ? 0.75 : 0;
  const rise =
    selected === 'uphill' || selected === 'cinematic-ramp'
      ? 1.2
      : selected === 'downhill'
        ? -0.8
        : 0;
  const supportedGravity: Side[] =
    selected === 'gravity-switch' || selected === 'alternative-route'
      ? [1, -1]
      : [1];
  const collisionSurfaces = supportedGravity.flatMap((side) =>
    [-1, 0, 1].map((lane) => ({ lane, side, from: 0, to: SEGMENT_LENGTH })),
  );
  const arch = selected === 'gravity-switch' || selected === 'cinematic-ramp';
  if (selected === 'broken-bridge') {
    items.push({
      kind: 'hazard',
      lane: 1,
      side: 1,
      z: 0,
      hit: false,
      obstacle: 'bridge-gap',
    });
    obstacles.push({ lane: 1, side: 1, z: 0, kind: 'hazard' });
  }
  const finalSafe = [-1, 0, 1].filter(
    (lane) =>
      !items.some(
        (item) =>
          item.kind === 'hazard' && item.lane === lane && item.side === 1,
      ),
  );
  return {
    index,
    seed: index,
    template: selected,
    entry: { ...entry },
    exit: {
      x: entry.x + curve * 1.2,
      y: entry.y + rise,
      z: entry.z + SEGMENT_LENGTH,
      yaw: entry.yaw + curve * 0.05,
    },
    lanes,
    collisionSurfaces,
    obstacleSpawnPoints: obstacles,
    collectibleSpawnPoints: collectibles,
    decorationPoints: decorations,
    supportedGravity,
    difficulty,
    minimumReactionDistance: minReact,
    safeLanes: finalSafe.length ? finalSafe : [-1, 1],
    items,
    arch,
    gravityZone,
  };
}
