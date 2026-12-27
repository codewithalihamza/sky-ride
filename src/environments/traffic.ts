import * as THREE from 'three';
import { mat, mesh } from '../rendering/materials';
import { mergeStaticMeshes } from '../procedural/track';

interface Flyer {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  phase: number;
  jets: THREE.Mesh[];
}

function vehicle(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  color: number,
  phase: number,
): Flyer {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = phase % 2 ? -0.24 : 0.2;
  parent.add(group);
  const shell = new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.48,
    roughness: 0.24,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x153f57,
    metalness: 0.4,
    roughness: 0.13,
    transparent: true,
    opacity: 0.9,
  });
  const rim = mat(0x4c585c, 0.3, 0.65);
  const hot = new THREE.MeshBasicMaterial({ color: 0xffad43 });
  const cold = new THREE.MeshBasicMaterial({
    color: 0x7af8ff,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
  });
  const body = mesh(new THREE.SphereGeometry(1, 14, 9), shell, group);
  body.scale.set(1.75, 0.36, 0.72);
  const cockpit = mesh(
    new THREE.SphereGeometry(1, 12, 8),
    glass,
    group,
    0.1,
    0.26,
    -0.2,
  );
  cockpit.scale.set(0.84, 0.29, 0.46);
  for (const side of [-1, 1]) {
    const wing = mesh(
      new THREE.ConeGeometry(0.45, 1.4, 3),
      shell,
      group,
      side * 1.22,
      -0.06,
      0.15,
    );
    wing.rotation.z = side * 1.15;
    wing.rotation.x = Math.PI / 2;
    const ring = mesh(
      new THREE.TorusGeometry(0.27, 0.075, 6, 12),
      rim,
      group,
      side * 1.12,
      -0.12,
      0.48,
    );
    ring.rotation.y = side * 0.12;
    const core = mesh(
      new THREE.CircleGeometry(0.23, 12),
      hot,
      group,
      side * 1.12,
      -0.12,
      0.5,
    );
    core.rotation.y = side * 0.12;
    mesh(
      new THREE.TorusGeometry(0.18, 0.025, 5, 12),
      cold,
      group,
      side * 1.12,
      -0.12,
      0.52,
    );
    mesh(
      new THREE.BoxGeometry(0.2, 0.07, 0.76),
      cold,
      group,
      side * 0.87,
      0,
      -0.42,
    );
  }
  const jets: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const jet = mesh(
      new THREE.ConeGeometry(0.18, 1.45, 9),
      cold,
      group,
      side * 1.12,
      -0.12,
      1.12,
    );
    jet.userData.noMerge = true;
    jet.rotation.x = Math.PI / 2;
    jets.push(jet);
  }
  mergeStaticMeshes(group);
  return { group, baseX: x, baseY: y, phase, jets };
}

export function createTraffic(parent: THREE.Group): (time: number) => void {
  const flyers = [
    vehicle(parent, -6.2, 8.2, -23, 0x20b7bb, 0),
    vehicle(parent, 8.8, 9.1, -49, 0xc4d5cf, 1),
    vehicle(parent, -13, 7.2, -87, 0xf4b56a, 2),
  ];
  flyers.forEach((flyer, index) => {
    flyer.group.userData.qualityMinRatio = index === 0 ? 0.4 : 0.65;
  });
  return (time) => {
    for (const flyer of flyers) {
      flyer.group.position.x =
        flyer.baseX + Math.sin(time * 0.28 + flyer.phase * 2) * 1.2;
      flyer.group.position.y =
        flyer.baseY + Math.sin(time * 1.3 + flyer.phase) * 0.18;
      flyer.group.rotation.z = Math.sin(time * 0.7 + flyer.phase) * 0.04;
      for (const jet of flyer.jets)
        jet.scale.y = 0.8 + Math.sin(time * 17 + flyer.phase) * 0.19;
    }
  };
}
