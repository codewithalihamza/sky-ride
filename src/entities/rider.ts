import * as THREE from 'three';
import { BOARD_COLORS } from '../config/game';
import { mat, mesh, glow } from '../rendering/materials';

export function createRider(boardIndex: number): {
  group: THREE.Group;
  board: THREE.Mesh;
} {
  const group = new THREE.Group();
  const board = mesh(
    new THREE.BoxGeometry(1.65, 0.16, 0.72),
    mat(BOARD_COLORS[boardIndex] ?? BOARD_COLORS[0], 0.25, 0.2),
    group,
    0,
    0,
    0,
  );
  board.geometry.translate(0, 0, 0);
  mesh(
    new THREE.BoxGeometry(1.45, 0.035, 0.55),
    glow(0x102f41),
    group,
    0,
    0.105,
    0,
  );
  for (const x of [-0.58, 0.58]) {
    const jet = mesh(
      new THREE.CylinderGeometry(0.12, 0.18, 0.29, 8),
      glow(0x63fff1),
      group,
      x,
      -0.17,
      0.13,
    );
    jet.rotation.x = Math.PI / 2;
  }
  const legs = mat(0x323a69);
  for (const x of [-0.2, 0.2])
    mesh(new THREE.CapsuleGeometry(0.105, 0.38, 4, 8), legs, group, x, 0.43, 0);
  mesh(
    new THREE.CapsuleGeometry(0.28, 0.42, 5, 10),
    mat(0xff9f60),
    group,
    0,
    1.08,
    0,
  );
  mesh(
    new THREE.BoxGeometry(0.62, 0.48, 0.34),
    mat(0x463e8e),
    group,
    0,
    1.02,
    0.06,
  );
  mesh(new THREE.SphereGeometry(0.28, 12, 8), mat(0xffc68e), group, 0, 1.62, 0);
  mesh(
    new THREE.SphereGeometry(0.3, 12, 8),
    mat(0x352d64),
    group,
    0,
    1.79,
    -0.06,
  );
  mesh(
    new THREE.BoxGeometry(0.62, 0.16, 0.15),
    glow(0x6de9fc),
    group,
    0,
    1.65,
    0.25,
  );
  for (const x of [-0.42, 0.42]) {
    const arm = mesh(
      new THREE.CapsuleGeometry(0.09, 0.36, 4, 8),
      mat(0xffb77b),
      group,
      x,
      1.05,
      0.02,
    );
    arm.rotation.z = x > 0 ? -0.38 : 0.38;
  }
  return { group, board };
}
