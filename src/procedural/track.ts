import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeStaticMeshes } from '../rendering/batch';
export { mergeStaticMeshes } from '../rendering/batch';
import { LANE_SPACING, SEGMENT_LENGTH, TRACK_WIDTH } from '../config/game';
import { createSegmentPlan, type SegmentPlan } from './generator';
import { segmentDistance, trackCenterAt, trackHeightAt } from './path';
import { mesh } from '../rendering/materials';
import type { GravityZone, TrackItem } from '../types/game';
import type { EnvironmentConfig } from '../environments/config';

export interface Segment {
  index: number;
  group: THREE.Group;
  items: {
    data: TrackItem;
    mesh: THREE.Object3D;
    batch: THREE.InstancedMesh;
    instanceIndex: number;
  }[];
  movingMeshes: THREE.Mesh[];
  gravityItems: { source: TrackItem; relative: TrackItem }[];
  gravityZone?: GravityZone;
}

const materialCache = new Map<string, THREE.Material>();
const geometryCache = new Map<string, THREE.BufferGeometry>();
function sharedGeometry<T extends THREE.BufferGeometry>(
  key: string,
  create: () => T,
): T {
  let geometry = geometryCache.get(key);
  if (!geometry) {
    geometry = create();
    geometry.userData.sharedTrackGeometry = true;
    geometryCache.set(key, geometry);
  }
  return geometry as T;
}
function cachedMaterial<T extends THREE.Material>(
  key: string,
  create: () => T,
): T {
  let material = materialCache.get(key);
  if (!material) {
    material = create();
    materialCache.set(key, material);
  }
  return material as T;
}
function standard(
  color: number,
  roughness = 0.55,
  metalness = 0.05,
): THREE.MeshStandardMaterial {
  return cachedMaterial(
    `standard:${color}:${roughness}:${metalness}`,
    () => new THREE.MeshStandardMaterial({ color, roughness, metalness }),
  );
}
function basic(
  color: number,
  opacity = 1,
  wireframe = false,
): THREE.MeshBasicMaterial {
  return cachedMaterial(
    `basic:${color}:${opacity}:${wireframe}`,
    () =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        wireframe,
        depthWrite: opacity === 1,
      }),
  );
}
export function disposeTrackResources(): void {
  for (const material of materialCache.values()) material.dispose();
  materialCache.clear();
  for (const geometry of geometryCache.values()) geometry.dispose();
  geometryCache.clear();
}

const gold = standard(0xffd768, 0.2, 0.65);
const purple = standard(0xff648d, 0.28, 0.2);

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
  marker?: 'checkpoint' | 'finish',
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
    standard(palette.edge, 0.38, 0.08),
    standard(palette.center, 0.49),
    standard(palette.edge, 0.38, 0.08),
  ];
  const white = cachedMaterial(
    `lane-white:${palette.glow}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xf6faff,
        roughness: 0.38,
        emissive: palette.glow,
        emissiveIntensity: 0.14,
      }),
  );
  const deck = standard(palette.deck);
  const borderMaterials = [
    standard(palette.deck),
    standard(palette.center),
    standard(palette.deck),
  ];
  const metal = standard(palette.deck, 0.3, 0.55);
  const energy = basic(palette.glow);
  const zoneMaterial = basic(palette.glow, 0.8);
  const group = reusable ?? new THREE.Group();
  const movingMeshes: THREE.Mesh[] = [];
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        if (!object.geometry.userData.sharedTrackGeometry)
          object.geometry.dispose();
      }
    });
  }
  group.position.z = -segmentIndex * SEGMENT_LENGTH;
  const bounds = [-TRACK_WIDTH / 2, -1.13, 1.13, TRACK_WIDTH / 2];
  for (let lane = 0; lane < 3; lane++) {
    if (plan.template === 'broken-bridge' && lane === 2) {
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
        standard(0x647c9c, 0.32, 0.45),
        group,
        lane * LANE_SPACING,
        trackHeightAt(segmentIndex * SEGMENT_LENGTH) - 0.82,
        0,
      );
      platform.userData.motionPhase = lane * 1.2;
      platform.userData.baseY = platform.position.y;
      movingMeshes.push(platform);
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
        basic(0x75fff1),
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
  if (marker) {
    const center = trackCenterAt(segmentIndex * SEGMENT_LENGTH);
    const height = trackHeightAt(segmentIndex * SEGMENT_LENGTH);
    const trim = basic(marker === 'finish' ? 0xffd369 : 0x8affdd);
    for (const offset of [-4.08, 4.08]) {
      mesh(
        new THREE.BoxGeometry(0.38, 4.3, 0.62),
        metal,
        group,
        center + offset,
        height + 2.1,
        0,
      );
      mesh(
        new THREE.BoxGeometry(0.15, 3.5, 0.06),
        trim,
        group,
        center + offset,
        height + 2.1,
        0.34,
      );
    }
    for (const offset of [-4.08, 4.08]) {
      const sign = mesh(
        new THREE.BoxGeometry(0.47, 0.47, 0.15),
        trim,
        group,
        center + offset,
        height + 4.28,
        0.26,
      );
      sign.rotation.z = Math.PI / 4;
    }
    for (let stripe = 0; stripe < 12; stripe++) {
      const left = -3.72 + stripe * 0.62;
      const z = marker === 'finish' && stripe % 2 ? -0.22 : 0.08;
      ribbon(
        segmentIndex,
        left,
        left + 0.48,
        0.076,
        trim,
        group,
        z - 0.15,
        z + 0.15,
      );
    }
  } else if (plan.arch) {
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
  const pendingItems: {
    data: TrackItem;
    mesh: THREE.Group;
    batchKey: string;
    instanceIndex: number;
  }[] = [];
  const itemBatches = new Map<
    string,
    {
      geometry: THREE.BufferGeometry;
      material: THREE.Material;
      entries: number[];
      instances?: THREE.InstancedMesh;
    }
  >();
  plan.items.forEach((data) => {
    const item = new THREE.Group();
    item.position.set(
      data.lane * LANE_SPACING +
        trackCenterAt(segmentDistance(segmentIndex, data.z)),
      trackHeightAt(segmentDistance(segmentIndex, data.z)) +
        (data.side === 1 ? -0.05 : -1.58),
      data.z,
    );
    let geometry: THREE.BufferGeometry;
    let material: THREE.Material;
    let key: string;
    if (data.kind === 'coin') {
      key = 'coin';
      geometry = sharedGeometry(
        key,
        () => new THREE.TorusGeometry(0.35, 0.11, 7, 12),
      );
      material = gold;
      item.rotation.y = Math.PI / 2;
    } else if (data.kind === 'crystal') {
      key = 'crystal';
      geometry = sharedGeometry(
        key,
        () => new THREE.IcosahedronGeometry(0.38, 1),
      );
      material = basic(0x73fff3);
      item.scale.set(0.85, 1.3, 0.85);
    } else if (data.kind === 'powerup') {
      const colors = {
        magnet: 0xff6db3,
        shield: 0x75fff1,
        speed: 0xffa53b,
        'double-score': 0xffe26e,
      };
      const color = colors[data.powerUp ?? 'shield'];
      key = `powerup:${color}`;
      geometry = sharedGeometry(
        key,
        () => new THREE.IcosahedronGeometry(0.48, 1),
      );
      material = basic(color, 1, true);
    } else {
      const obstacle = data.obstacle ?? 'energy-barrier';
      if (obstacle === 'rotating-gate') {
        key = 'rotating-gate';
        geometry = sharedGeometry(key, () => {
          const rim = new THREE.TorusGeometry(0.66, 0.14, 8, 18);
          const spoke = new THREE.BoxGeometry(1.35, 0.14, 0.19);
          const merged = mergeGeometries([rim, spoke])!;
          rim.dispose();
          spoke.dispose();
          return merged;
        });
        material = purple;
        item.position.y += 0.92;
      } else if (obstacle === 'floating-rock') {
        key = 'floating-rock';
        geometry = sharedGeometry(
          key,
          () => new THREE.DodecahedronGeometry(0.72, 1),
        );
        material = standard(0x866f73, 0.9);
        item.position.y += 0.65;
        item.scale.set(1, 0.9, 0.8);
      } else {
        const height =
          obstacle === 'high-barrier'
            ? 2.14
            : obstacle === 'low-barrier'
              ? 0.42
              : 0.82;
        const color = obstacle === 'gravity-obstacle' ? 0xc879ff : 0xff648d;
        key = `barrier:${height}:${color}`;
        if (obstacle === 'bridge-gap') {
          key = 'gap-beacons';
          geometry = sharedGeometry(key, () => {
            const near = new THREE.BoxGeometry(1.65, 0.11, 0.23).translate(
              0,
              0.12,
              1.5,
            );
            const far = near.clone().translate(0, 0, -3);
            const merged = mergeGeometries([near, far])!;
            near.dispose();
            far.dispose();
            return merged;
          });
          material = basic(0xffb847);
        } else {
          geometry = sharedGeometry(key, () => {
            const parts = [
              new THREE.BoxGeometry(1.68, 0.23, 0.32).translate(0, height, 0),
              ...[-0.78, 0.78].map((x) =>
                new THREE.BoxGeometry(0.15, height, 0.22).translate(
                  x,
                  height / 2,
                  0,
                ),
              ),
            ];
            const merged = mergeGeometries(parts)!;
            for (const part of parts) part.dispose();
            return merged;
          });
          material = standard(color, 0.29, 0.35);
        }
      }
    }
    const batchKey = `${key}:${material.id}`;
    let batch = itemBatches.get(batchKey);
    if (!batch) {
      batch = { geometry, material, entries: [] };
      itemBatches.set(batchKey, batch);
    }
    const instanceIndex = batch.entries.length;
    batch.entries.push(pendingItems.length);
    pendingItems.push({ data, mesh: item, batchKey, instanceIndex });
  });
  for (const batch of itemBatches.values()) {
    const instances = new THREE.InstancedMesh(
      batch.geometry,
      batch.material,
      batch.entries.length,
    );
    instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let index = 0; index < batch.entries.length; index++) {
      const item = pendingItems[batch.entries[index]!]!;
      item.mesh.updateMatrix();
      instances.setMatrixAt(index, item.mesh.matrix);
    }
    instances.instanceMatrix.needsUpdate = true;
    batch.instances = instances;
    group.add(instances);
  }
  const items = pendingItems.map((entry) => ({
    data: entry.data,
    mesh: entry.mesh,
    batch: itemBatches.get(entry.batchKey)!.instances!,
    instanceIndex: entry.instanceIndex,
  }));
  const gravityItems = items
    .filter(({ data }) => data.kind === 'hazard')
    .map(({ data }) => ({
      source: data,
      relative: { ...data },
    }));
  mergeStaticMeshes(group);
  return {
    index: segmentIndex,
    group,
    items,
    movingMeshes,
    gravityItems,
    gravityZone: plan.gravityZone,
  };
}
