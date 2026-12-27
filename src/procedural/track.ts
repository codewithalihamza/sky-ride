import * as THREE from 'three';
import { LANE_SPACING, SEGMENT_LENGTH, TRACK_WIDTH } from '../config/game';
import { createSegmentPlan, type SegmentPlan } from './generator';
import { segmentDistance, trackCenterAt, trackHeightAt } from './path';
import { glow, mat, mesh } from '../rendering/materials';
import type { GravityZone, TrackItem } from '../types/game';
import type { EnvironmentConfig } from '../environments/config';

export interface Segment {
  group: THREE.Group;
  items: { data: TrackItem; mesh: THREE.Object3D }[];
  gravityZone?: GravityZone;
}

const gold = mat(0xffd768, 0.2, 0.65);
const purple = mat(0xff648d, 0.28, 0.2);

function ribbon(
  index: number,
  left: number,
  right: number,
  yOffset: number,
  material: THREE.Material,
  parent: THREE.Group,
  zStart = -SEGMENT_LENGTH / 2,
  zEnd = SEGMENT_LENGTH / 2,
): void {
  const steps = Math.max(2, Math.round((zEnd - zStart) / 0.75));
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const z = zStart + ((zEnd - zStart) * i) / steps;
    const y = trackHeightAt(segmentDistance(index, z)) - 1.03 + yOffset;
    const center = trackCenterAt(segmentDistance(index, z));
    positions.push(left + center, y, z, right + center, y, z);
    if (i < steps) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const surface = mesh(geometry, material, parent);
  surface.receiveShadow = true;
}

export function createTrackSegment(
  index: number | SegmentPlan,
  reusable?: THREE.Group,
  appearance?: EnvironmentConfig['track'],
): Segment {
  const plan = typeof index === 'number' ? createSegmentPlan(index) : index;
  const segmentIndex = plan.index;
  const palette = appearance ?? {
    edge: 0x29c5c6,
    center: 0xffae4d,
    deck: 0x896850,
    glow: 0x54f9f0,
  };
  const laneSurface = [
    mat(palette.edge, 0.38, 0.08),
    mat(palette.center, 0.49),
    mat(palette.edge, 0.38, 0.08),
  ];
  const white = new THREE.MeshStandardMaterial({
    color: 0xf6faff,
    roughness: 0.38,
    emissive: palette.glow,
    emissiveIntensity: 0.14,
  });
  const deck = mat(palette.deck);
  const borderMaterials = [
    mat(palette.deck),
    mat(palette.center),
    mat(palette.deck),
  ];
  const metal = mat(palette.deck, 0.3, 0.55);
  const energy = new THREE.MeshBasicMaterial({ color: palette.glow });
  const zoneMaterial = new THREE.MeshBasicMaterial({
    color: palette.glow,
    transparent: true,
    opacity: 0.8,
  });
  const group = reusable ?? new THREE.Group();
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        if (Array.isArray(object.material))
          object.material.forEach((material) => material.dispose());
        else object.material.dispose();
      }
    });
  }
  group.position.z = -segmentIndex * SEGMENT_LENGTH;
  const bounds = [-TRACK_WIDTH / 2, -1.13, 1.13, TRACK_WIDTH / 2];
  for (let lane = 0; lane < 3; lane++) {
    if (plan.template === 'broken-bridge' && lane === 1) {
      ribbon(
        segmentIndex,
        bounds[lane],
        bounds[lane + 1],
        0.045,
        laneSurface[lane],
        group,
        -SEGMENT_LENGTH / 2,
        -1.4,
      );
      ribbon(
        segmentIndex,
        bounds[lane],
        bounds[lane + 1],
        0.045,
        laneSurface[lane],
        group,
        1.4,
        SEGMENT_LENGTH / 2,
      );
      continue;
    }
    ribbon(
      segmentIndex,
      bounds[lane],
      bounds[lane + 1],
      0.045,
      laneSurface[lane],
      group,
    );
  }
  if (plan.template === 'moving-platform') {
    for (const lane of [-1, 0, 1]) {
      const platform = mesh(
        new THREE.BoxGeometry(2.1, 0.22, 4),
        mat(0x647c9c, 0.32, 0.45),
        group,
        lane * LANE_SPACING,
        trackHeightAt(segmentIndex * SEGMENT_LENGTH) - 0.82,
        0,
      );
      platform.userData.motionPhase = lane * 1.2;
      platform.userData.baseY = platform.position.y;
    }
  }
  if (plan.template === 'speed-boost') {
    for (let z = -4; z <= 4; z += 1.6)
      ribbon(
        segmentIndex,
        -3.15,
        3.15,
        0.085,
        energy,
        group,
        z - 0.08,
        z + 0.08,
      );
  }
  if (plan.template === 'alternative-route') {
    for (const lane of [-1, 1]) {
      const branch = mesh(
        new THREE.BoxGeometry(0.18, 0.2, 9),
        metal,
        group,
        lane * 4.5,
        trackHeightAt(segmentIndex * SEGMENT_LENGTH) - 0.48,
        -1,
      );
      branch.rotation.y = lane * 0.2;
    }
  }
  if (plan.template === 'narrow-bridge') {
    for (const x of [-2.45, 2.45]) {
      ribbon(segmentIndex, x - 0.06, x + 0.06, 0.31, energy, group);
      mesh(
        new THREE.CylinderGeometry(0.07, 0.12, 0.72, 7),
        metal,
        group,
        x,
        0.1,
        -4.8,
      );
      mesh(
        new THREE.CylinderGeometry(0.07, 0.12, 0.72, 7),
        metal,
        group,
        x,
        0.1,
        4.8,
      );
    }
  }
  ribbon(segmentIndex, -TRACK_WIDTH / 2, TRACK_WIDTH / 2, -0.54, deck, group);
  if (plan.gravityZone) {
    for (const z of [-4.3, 4.3]) {
      ribbon(
        segmentIndex,
        -3.7,
        -3.52,
        0.24,
        zoneMaterial,
        group,
        z - 0.15,
        z + 0.15,
      );
      ribbon(
        segmentIndex,
        3.52,
        3.7,
        0.24,
        zoneMaterial,
        group,
        z - 0.15,
        z + 0.15,
      );
      const hoop = mesh(
        new THREE.TorusGeometry(2.2, 0.045, 6, 28),
        glow(0x75fff1),
        group,
        trackCenterAt(segmentIndex * SEGMENT_LENGTH + z),
        trackHeightAt(segmentIndex * SEGMENT_LENGTH + z) - 0.72,
        z,
      );
      hoop.scale.set(1.72, 0.38, 1);
      hoop.rotation.x = Math.PI / 2;
    }
  }
  for (const x of [-TRACK_WIDTH / 2, TRACK_WIDTH / 2]) {
    ribbon(segmentIndex, x - 0.11, x + 0.11, 0.17, metal, group);
    ribbon(segmentIndex, x - 0.055, x + 0.055, 0.2, energy, group);
  }
  for (const x of [-1.13, 1.13, -3.28, 3.28])
    ribbon(segmentIndex, x - 0.055, x + 0.055, 0.072, white, group);
  const borderGeometry = new THREE.BoxGeometry(0.72, 0.62, 0.84);
  const boltGeometry = new THREE.CylinderGeometry(0.055, 0.055, 0.025, 6);
  const borderInstances = borderMaterials.map(
    (material) => new THREE.InstancedMesh(borderGeometry, material, 10),
  );
  const boltInstances = new THREE.InstancedMesh(boltGeometry, metal, 26);
  const counts = [0, 0, 0];
  let boltCount = 0;
  const dummy = new THREE.Object3D();
  for (let z = -5.5, n = 0; z < 6; z += 0.92, n++) {
    for (const side of [-1, 1]) {
      const h0 = trackHeightAt(segmentDistance(segmentIndex, z - 0.41));
      const h1 = trackHeightAt(segmentDistance(segmentIndex, z + 0.41));
      dummy.position.set(
        side * 4.21 + trackCenterAt(segmentDistance(segmentIndex, z)),
        (h0 + h1) / 2 - 0.19,
        z,
      );
      dummy.rotation.set(-Math.atan2(h1 - h0, 0.82), 0, 0);
      dummy.updateMatrix();
      borderInstances[n % 3].setMatrixAt(counts[n % 3]++, dummy.matrix);
      dummy.position.set(
        side * 4.21 + trackCenterAt(segmentDistance(segmentIndex, z)),
        trackHeightAt(segmentDistance(segmentIndex, z)) + 0.14,
        z,
      );
      dummy.rotation.set(0, 0, Math.PI / 2);
      dummy.updateMatrix();
      boltInstances.setMatrixAt(boltCount++, dummy.matrix);
    }
  }
  borderInstances.forEach((instances, materialIndex) => {
    instances.count = counts[materialIndex];
    instances.instanceMatrix.needsUpdate = true;
    group.add(instances);
  });
  boltInstances.count = boltCount;
  boltInstances.instanceMatrix.needsUpdate = true;
  group.add(boltInstances);
  if (plan.arch) {
    const h = trackHeightAt(segmentIndex * SEGMENT_LENGTH);
    for (const x of [-4.6, 4.6]) {
      mesh(
        new THREE.CylinderGeometry(0.14, 0.22, 3.6, 8),
        metal,
        group,
        x + trackCenterAt(segmentIndex * SEGMENT_LENGTH),
        h + 0.9,
        0,
      );
      mesh(
        new THREE.SphereGeometry(0.24, 8, 6),
        energy,
        group,
        x + trackCenterAt(segmentIndex * SEGMENT_LENGTH),
        h + 2.7,
        0,
      );
    }
    mesh(
      new THREE.BoxGeometry(9.1, 0.16, 0.18),
      metal,
      group,
      trackCenterAt(segmentIndex * SEGMENT_LENGTH),
      h + 2.7,
      0,
    );
  }
  const items = plan.items.map((data) => {
    const item = new THREE.Group();
    item.position.set(
      data.lane * LANE_SPACING +
        trackCenterAt(segmentDistance(segmentIndex, data.z)),
      trackHeightAt(segmentDistance(segmentIndex, data.z)) +
        (data.side === 1 ? -0.05 : -1.58),
      data.z,
    );
    if (data.kind === 'coin') {
      const coin = mesh(new THREE.TorusGeometry(0.35, 0.11, 7, 12), gold, item);
      coin.rotation.y = Math.PI / 2;
      mesh(new THREE.SphereGeometry(0.13, 8, 6), glow(0xffefaa), item);
    } else if (data.kind === 'crystal') {
      const crystal = mesh(
        new THREE.IcosahedronGeometry(0.38, 1),
        glow(0x73fff3),
        item,
      );
      crystal.scale.set(0.85, 1.3, 0.85);
      mesh(new THREE.OctahedronGeometry(0.58, 0), glow(0x31c9e6), item);
    } else if (data.kind === 'powerup') {
      const colors = {
        magnet: 0xff6db3,
        shield: 0x75fff1,
        speed: 0xffa53b,
        'double-score': 0xffe26e,
      };
      const color = colors[data.powerUp ?? 'shield'];
      mesh(
        new THREE.IcosahedronGeometry(0.48, 1),
        new THREE.MeshBasicMaterial({ color, wireframe: true }),
        item,
      );
      mesh(new THREE.SphereGeometry(0.2, 10, 8), glow(color), item);
    } else {
      const obstacle = data.obstacle ?? 'energy-barrier';
      if (obstacle === 'rotating-gate') {
        const ring = mesh(
          new THREE.TorusGeometry(0.66, 0.14, 8, 18),
          purple,
          item,
        );
        ring.rotation.y = Math.PI / 2;
        mesh(new THREE.TorusGeometry(0.48, 0.045, 6, 16), glow(0xff9fca), item);
      } else if (obstacle === 'floating-rock') {
        const rock = mesh(
          new THREE.DodecahedronGeometry(0.72, 1),
          mat(0x866f73, 0.9),
          item,
        );
        rock.scale.set(1, 0.9, 0.8);
      } else {
        const height =
          obstacle === 'high-barrier'
            ? 1.4
            : obstacle === 'low-barrier'
              ? 0.42
              : 0.82;
        const color = obstacle === 'gravity-obstacle' ? 0xc879ff : 0xff648d;
        mesh(
          new THREE.BoxGeometry(1.45, 0.2, 0.35),
          mat(color, 0.24, 0.4),
          item,
          0,
          height,
          0,
        );
        for (const x of [-0.67, 0.67])
          mesh(
            new THREE.CylinderGeometry(0.08, 0.12, height + 0.25, 8),
            glow(color),
            item,
            x,
            height * 0.5,
            0,
          );
        if (obstacle === 'energy-barrier') item.userData.sway = 1;
      }
    }
    group.add(item);
    return { data, mesh: item };
  });
  return { group, items, gravityZone: plan.gravityZone };
}
