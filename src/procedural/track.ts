import * as THREE from 'three';
import { LANE_SPACING, SEGMENT_LENGTH, TRACK_WIDTH } from '../config/game';
import { createSegmentPlan } from './generator';
import { glow, mat, mesh } from '../rendering/materials';
import type { TrackItem } from '../types/game';

export interface Segment {
  group: THREE.Group;
  items: { data: TrackItem; mesh: THREE.Object3D }[];
}
const road = mat(0x3ed8d4, 0.55);
const edge = mat(0xbb7955);
const stripe = glow(0x9af6ec);
const gold = mat(0xffd768, 0.2, 0.65);
const purple = mat(0xff648d, 0.28, 0.2);
const center = mat(0xffab48);
export function createTrackSegment(index: number): Segment {
  const plan = createSegmentPlan(index);
  const group = new THREE.Group();
  group.position.z = -index * SEGMENT_LENGTH;
  mesh(
    new THREE.BoxGeometry(TRACK_WIDTH, 0.65, SEGMENT_LENGTH + 0.08),
    road,
    group,
    0,
    -1.38,
    0,
  );
  mesh(
    new THREE.BoxGeometry(1.3, 0.025, SEGMENT_LENGTH - 0.08),
    center,
    group,
    0,
    -1.03,
    0,
  );
  mesh(
    new THREE.BoxGeometry(0.12, 0.028, SEGMENT_LENGTH - 0.08),
    stripe,
    group,
    0,
    -1.005,
    0,
  );
  for (const x of [-TRACK_WIDTH / 2, TRACK_WIDTH / 2]) {
    mesh(
      new THREE.BoxGeometry(0.28, 0.55, SEGMENT_LENGTH),
      edge,
      group,
      x,
      -0.83,
      0,
    );
    mesh(
      new THREE.BoxGeometry(0.09, 0.055, SEGMENT_LENGTH - 0.3),
      stripe,
      group,
      x,
      -0.52,
      0,
    );
  }
  for (const x of [-LANE_SPACING / 2, LANE_SPACING / 2])
    for (let z = -4; z <= 4; z += 3)
      mesh(
        new THREE.BoxGeometry(0.055, 0.025, 1.2),
        stripe,
        group,
        x,
        -1.04,
        z,
      );
  for (let z = -5; z <= 5; z += 2.5) {
    mesh(
      new THREE.BoxGeometry(0.45, 0.12, 0.28),
      glow(0x68e8ed),
      group,
      -3.46,
      -0.74,
      z,
    );
    mesh(
      new THREE.BoxGeometry(0.45, 0.12, 0.28),
      glow(0x68e8ed),
      group,
      3.46,
      -0.74,
      z,
    );
  }
  if (plan.arch) {
    for (const x of [-4.2, 4.2])
      mesh(
        new THREE.BoxGeometry(0.36, 5.3, 0.38),
        mat(0xbec5ed),
        group,
        x,
        1.52,
        0,
      );
    mesh(
      new THREE.BoxGeometry(8.7, 0.38, 0.38),
      mat(0xbec5ed),
      group,
      0,
      4.2,
      0,
    );
    mesh(new THREE.BoxGeometry(8, 0.1, 0.1), stripe, group, 0, 3.95, 0);
  }
  const items = plan.items.map((data) => {
    const item = new THREE.Group();
    item.position.set(
      data.lane * LANE_SPACING,
      data.side === 1 ? -0.05 : -2.67,
      data.z,
    );
    if (data.kind === 'coin') {
      const coin = mesh(new THREE.TorusGeometry(0.35, 0.11, 7, 12), gold, item);
      coin.rotation.y = Math.PI / 2;
      mesh(new THREE.SphereGeometry(0.13, 8, 6), glow(0xffefaa), item);
    } else {
      const crystal = mesh(new THREE.OctahedronGeometry(0.62, 0), purple, item);
      crystal.scale.y = 1.34;
      mesh(
        new THREE.SphereGeometry(0.2, 8, 6),
        glow(0xffafce),
        item,
        0,
        0.55,
        0,
      );
    }
    group.add(item);
    return { data, mesh: item };
  });
  return { group, items };
}
