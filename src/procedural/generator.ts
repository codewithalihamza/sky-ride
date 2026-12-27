import type { GravityZone, Side, TrackItem } from '../types/game';
export interface SegmentPlan {
  index: number;
  items: TrackItem[];
  arch: boolean;
  gravityZone?: GravityZone;
}
export function createSegmentPlan(
  index: number,
  random: () => number = Math.random,
): SegmentPlan {
  const items: TrackItem[] = [];
  const gravityZone: GravityZone | undefined = index >= 0 && index % 4 === 1
    ? { start: -4.2, end: 4.2, upperLanes: [-1, 0, 1], safe: true, route: index % 8 === 1 ? 'upper' : 'lower' }
    : undefined;
  if (gravityZone) {
    const lane = index % 3 - 1;
    for (let i = 0; i < 3; i++) items.push({ kind: 'coin', lane, side: gravityZone.route === 'upper' ? -1 : 1, z: -3.2 + i * 2.2, hit: false });
  }
  if (index > 1) {
    const lane = Math.floor(random() * 3) - 1;
    const side: Side = random() < 0.5 ? 1 : -1;
    items.push({ kind: 'coin', lane, side, z: -3, hit: false });
    if (random() > 0.38)
      items.push({ kind: 'coin', lane, side, z: -5, hit: false });
    if (index > 3 && random() > 0.32) {
      const hazardLane = ((lane + 1 + Math.floor(random() * 2)) % 3) - 1;
      items.push({
        kind: 'hazard',
        lane: hazardLane,
        side: random() < 0.35 ? (-side as Side) : side,
        z: 2,
        hit: false,
      });
    }
  }
  return { index, items, arch: index % 4 === 0 && index > 0, gravityZone };
}
