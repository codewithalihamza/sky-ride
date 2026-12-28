import { mergeStaticMeshes } from '../rendering/batch';
import * as THREE from 'three';
import { BOARD_COLORS } from '../config/game';
import { glow, mat, mesh } from '../rendering/materials';

export interface RiderRig {
  group: THREE.Group;
  board: THREE.Mesh;
  boardRoot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  jacket: THREE.MeshPhysicalMaterial;
  hairMaterial: THREE.MeshPhysicalMaterial;
  skin: THREE.MeshStandardMaterial;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hair: THREE.Group;
  core: THREE.Mesh;
  trails: THREE.Mesh[];
}

function ellipsoid(
  parent: THREE.Object3D,
  material: THREE.Material,
  position: THREE.Vector3,
  scale: THREE.Vector3,
): THREE.Mesh {
  const part = mesh(
    new THREE.SphereGeometry(1, 16, 12),
    material,
    parent,
    position.x,
    position.y,
    position.z,
  );
  part.scale.copy(scale);
  return part;
}

function limb(
  parent: THREE.Group,
  material: THREE.Material,
  x: number,
  y: number,
  length: number,
  radius: number,
  lean = 0,
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  parent.add(pivot);
  const upper = mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius, length * 0.58, 10),
    material,
    pivot,
    0,
    -length * 0.29,
    0,
  );
  upper.rotation.z = lean;
  ellipsoid(
    pivot,
    material,
    new THREE.Vector3(0, -length * 0.57, 0),
    new THREE.Vector3(radius * 0.92, radius * 0.95, radius),
  );
  mesh(
    new THREE.CylinderGeometry(radius * 0.75, radius * 0.9, length * 0.43, 10),
    material,
    pivot,
    Math.sin(lean) * length * 0.45,
    -length * 0.8,
    0,
  );
  return pivot;
}

function boardGeometry(): THREE.BufferGeometry {
  const outline = [
    [-0.48, -1.18],
    [-0.72, -0.94],
    [-0.76, -0.5],
    [-0.68, 0.28],
    [-0.52, 0.88],
    [-0.3, 1.2],
    [0, 1.34],
    [0.3, 1.2],
    [0.52, 0.88],
    [0.68, 0.28],
    [0.76, -0.5],
    [0.72, -0.94],
    [0.48, -1.18],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(outline[0][0], outline[0][1]);
  for (const [x, y] of outline.slice(1)) shape.lineTo(x, y);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.07,
    bevelThickness: 0.05,
    curveSegments: 5,
  });
  geometry.translate(0, 0, -0.07);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function makeSweptHair(parent: THREE.Group, blue: THREE.Material): THREE.Group {
  const hair = new THREE.Group();
  hair.position.set(0, 0.22, -0.015);
  parent.add(hair);
  ellipsoid(
    hair,
    blue,
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.36, 0.26, 0.32),
  );
  const locks = [
    { p: [-0.22, 0.08, -0.05], s: [0.22, 0.2, 0.36], r: [-0.35, 0, -0.25] },
    { p: [0.05, 0.12, -0.05], s: [0.21, 0.19, 0.4], r: [-0.32, 0, 0.06] },
    { p: [0.27, 0.03, -0.04], s: [0.18, 0.16, 0.36], r: [-0.18, 0, 0.4] },
    { p: [-0.28, -0.11, -0.14], s: [0.16, 0.15, 0.4], r: [0.05, 0, -0.45] },
  ];
  for (const lock of locks) {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.08),
      new THREE.Vector3(0, 0.21, -0.13),
      new THREE.Vector3(0.03, 0.13, -0.43),
      new THREE.Vector3(0.08, 0.05, -0.58),
    ]);
    const geometry = new THREE.TubeGeometry(path, 10, 0.17, 8, false);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const ring = Math.floor(i / 9);
      const center = path.getPointAt(ring / 10);
      const taper = Math.max(0.015, 1 - Math.pow(ring / 10, 1.4));
      positions.setXYZ(
        i,
        center.x + (positions.getX(i) - center.x) * taper,
        center.y + (positions.getY(i) - center.y) * taper,
        center.z + (positions.getZ(i) - center.z) * taper,
      );
    }
    geometry.computeVertexNormals();
    const tuft = mesh(geometry, blue, hair, lock.p[0], lock.p[1], lock.p[2]);
    tuft.rotation.set(lock.r[0], lock.r[1], lock.r[2]);
  }
  return hair;
}

export function createRider(boardIndex: number): RiderRig {
  const group = new THREE.Group();
  const jacket = new THREE.MeshPhysicalMaterial({
    color: 0x151d2e,
    roughness: 0.32,
    metalness: 0.16,
    clearcoat: 0.7,
  });
  const dark = mat(0x101724, 0.38, 0.2);
  const orange = new THREE.MeshPhysicalMaterial({
    color: 0xf17a36,
    roughness: 0.3,
    clearcoat: 0.6,
  });
  const blue = new THREE.MeshPhysicalMaterial({
    color: 0x0967c2,
    roughness: 0.26,
    metalness: 0.17,
    clearcoat: 1,
  });
  const skin = mat(0xd99770, 0.63);
  const glove = new THREE.MeshPhysicalMaterial({
    color: 0xf2eee1,
    roughness: 0.34,
    clearcoat: 0.6,
  });
  const shoeWhite = mat(0xf5f0e3, 0.3);
  const visor = new THREE.MeshPhysicalMaterial({
    color: 0x092333,
    metalness: 0.42,
    roughness: 0.13,
    clearcoat: 1,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffb04c,
    metalness: 0.72,
    roughness: 0.24,
    emissive: 0x52220a,
    emissiveIntensity: 0.35,
  });

  const boardRoot = new THREE.Group();
  group.add(boardRoot);
  const board = mesh(
    boardGeometry(),
    mat(BOARD_COLORS[boardIndex] ?? BOARD_COLORS[0], 0.23, 0.45),
    boardRoot,
    0,
    0,
    0,
  );
  board.rotation.x = 0;
  board.scale.set(0.9, 0.57, 1);
  const deckTop = mesh(
    new THREE.BoxGeometry(1.12, 0.075, 0.5),
    dark,
    boardRoot,
    0,
    0.18,
    0,
  );
  deckTop.rotation.z = 0;
  for (const x of [-0.62, 0.62]) {
    mesh(
      new THREE.TorusGeometry(0.24, 0.075, 8, 16),
      gold,
      boardRoot,
      x,
      -0.13,
      0.06,
    ).rotation.y = Math.PI / 2;
    mesh(
      new THREE.CylinderGeometry(0.145, 0.145, 0.08, 12),
      glow(0xff923f),
      boardRoot,
      x,
      -0.13,
      0.06,
    ).rotation.z = Math.PI / 2;
  }
  const core = mesh(
    new THREE.OctahedronGeometry(0.21, 1),
    glow(0x6efff2),
    boardRoot,
    0,
    -0.2,
    -0.08,
  );
  const trails = [-0.45, 0.45].map((x) => {
    const trail = mesh(
      new THREE.ConeGeometry(0.14, 1.55, 7),
      glow(0x4cf3f1),
      boardRoot,
      x,
      -0.17,
      0.9,
    );
    trail.rotation.x = -Math.PI / 2;
    trail.material = (trail.material as THREE.MeshBasicMaterial).clone();
    (trail.material as THREE.MeshBasicMaterial).transparent = true;
    (trail.material as THREE.MeshBasicMaterial).opacity = 0.68;
    return trail;
  });
  ellipsoid(
    group,
    dark,
    new THREE.Vector3(0, 1.13, 0),
    new THREE.Vector3(0.34, 0.25, 0.23),
  );
  const feet = new THREE.Group();
  feet.position.y = 0.17;
  group.add(feet);
  const leftLeg = limb(feet, dark, -0.22, 0.94, 0.64, 0.15, -0.12);
  const rightLeg = limb(feet, dark, 0.22, 0.94, 0.64, 0.15, 0.12);
  for (const [x, leg] of [
    [-0.22, leftLeg],
    [0.22, rightLeg],
  ] as const) {
    mesh(
      new THREE.BoxGeometry(0.34, 0.2, 0.5),
      shoeWhite,
      leg,
      x * 0.08,
      -0.77,
      0.19,
    );
    mesh(
      new THREE.BoxGeometry(0.35, 0.055, 0.5),
      orange,
      leg,
      x * 0.08,
      -0.87,
      0.18,
    );
    mesh(
      new THREE.BoxGeometry(0.3, 0.055, 0.06),
      dark,
      leg,
      x * 0.08,
      -0.66,
      0.445,
    );
  }

  const torso = new THREE.Group();
  torso.position.y = 1.7;
  group.add(torso);
  ellipsoid(
    torso,
    jacket,
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.42, 0.59, 0.29),
  );
  ellipsoid(
    torso,
    orange,
    new THREE.Vector3(0, 0.03, 0.248),
    new THREE.Vector3(0.075, 0.39, 0.042),
  );
  for (const side of [-1, 1]) {
    const panel = mesh(
      new THREE.BoxGeometry(0.12, 0.4, 0.04),
      orange,
      torso,
      side * 0.27,
      -0.07,
      0.2,
    );
    panel.rotation.z = side * -0.23;
    mesh(
      new THREE.TorusGeometry(0.1, 0.027, 6, 12),
      gold,
      torso,
      side * 0.32,
      0.33,
      0.04,
    );
  }
  mesh(new THREE.BoxGeometry(0.36, 0.15, 0.045), dark, torso, 0, -0.39, 0.22);
  for (let i = 0; i < 3; i++)
    mesh(
      new THREE.BoxGeometry(0.065, 0.035, 0.025),
      gold,
      torso,
      -0.08 + i * 0.08,
      -0.39,
      0.26,
    );

  const backplate = ellipsoid(
    torso,
    dark,
    new THREE.Vector3(0, 0.04, -0.26),
    new THREE.Vector3(0.31, 0.42, 0.095),
  );
  backplate.rotation.x = -0.1;
  const flightStripe = mesh(
    new THREE.BoxGeometry(0.34, 0.06, 0.06),
    glow(0x80fff2),
    torso,
    0,
    0.1,
    -0.35,
  );
  flightStripe.rotation.z = -0.15;
  const leftArm = limb(torso, jacket, -0.39, 0.28, 0.75, 0.145, -0.36);
  const rightArm = limb(torso, jacket, 0.39, 0.28, 0.75, 0.145, 0.36);
  for (const [side, arm] of [
    [-1, leftArm],
    [1, rightArm],
  ] as const) {
    const cuff = mesh(
      new THREE.TorusGeometry(0.14, 0.055, 7, 12),
      orange,
      arm,
      side * 0.06,
      -0.61,
      0,
    );
    cuff.rotation.z = Math.PI / 2;
    ellipsoid(
      arm,
      glove,
      new THREE.Vector3(side * 0.1, -0.78, 0.02),
      new THREE.Vector3(0.16, 0.19, 0.14),
    );
    for (let i = 0; i < 3; i++) {
      const finger = mesh(
        new THREE.CapsuleGeometry(0.035, 0.11, 3, 5),
        glove,
        arm,
        side * (0.035 + i * 0.06),
        -0.94,
        0.1,
      );
      finger.rotation.x = 0.3;
    }
  }

  const head = new THREE.Group();
  head.position.set(0, 2.54, 0.015);
  group.add(head);
  ellipsoid(
    head,
    skin,
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.34, 0.39, 0.3),
  );
  const goggleFrame = ellipsoid(
    head,
    gold,
    new THREE.Vector3(0, 0.065, 0.238),
    new THREE.Vector3(0.327, 0.146, 0.115),
  );
  goggleFrame.rotation.x = -0.09;
  ellipsoid(
    head,
    visor,
    new THREE.Vector3(0, 0.073, 0.263),
    new THREE.Vector3(0.304, 0.12, 0.105),
  );
  const visorHighlight = ellipsoid(
    head,
    glow(0x8fffe8),
    new THREE.Vector3(-0.088, 0.113, 0.357),
    new THREE.Vector3(0.125, 0.013, 0.008),
  );
  visorHighlight.rotation.z = 0.11;
  ellipsoid(
    head,
    skin,
    new THREE.Vector3(0, -0.113, 0.277),
    new THREE.Vector3(0.058, 0.042, 0.048),
  );
  const smile = mesh(
    new THREE.TorusGeometry(0.062, 0.009, 5, 10, Math.PI * 0.7),
    dark,
    head,
    0.012,
    -0.168,
    0.277,
  );
  smile.rotation.z = Math.PI * 1.17;
  const hair = makeSweptHair(head, blue);
  for (const x of [-0.322, 0.322]) {
    ellipsoid(
      head,
      dark,
      new THREE.Vector3(x, -0.025, 0.006),
      new THREE.Vector3(0.077, 0.144, 0.125),
    );
    ellipsoid(
      head,
      gold,
      new THREE.Vector3(x * 1.17, -0.025, 0.006),
      new THREE.Vector3(0.033, 0.081, 0.085),
    );
  }

  // Preserve animated pivots and the board material used by the garage.
  board.userData.noMerge = true;
  core.userData.noMerge = true;
  for (const trail of trails) trail.userData.noMerge = true;
  for (const pivot of [
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hair,
    head,
    torso,
    boardRoot,
  ])
    mergeStaticMeshes(pivot);
  return {
    group,
    board,
    boardRoot,
    torso,
    head,
    jacket,
    hairMaterial: blue,
    skin,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hair,
    core,
    trails,
  };
}
