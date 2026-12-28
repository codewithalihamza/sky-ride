import {
  LEG_LENGTH,
  poseDeckLeg,
  type DeckLeg,
} from '../animations/deckStance';
import { mergeStaticMeshes } from '../rendering/batch';
import * as THREE from 'three';
import { RIDERS } from '../config/riders';
import { BOARD_COLORS } from '../config/game';
import { glow, mat, mesh } from '../rendering/materials';

export interface RiderRig {
  group: THREE.Group;
  board: THREE.Mesh;
  boardRoot: THREE.Group;
  torso: THREE.Bone;
  head: THREE.Bone;
  setDesign: (index: number) => void;
  eyes: THREE.Group;
  leftArm: THREE.Bone;
  rightArm: THREE.Bone;
  legs: DeckLeg[];
  stance: THREE.Group;
  personality: number;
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
  parent: THREE.Object3D,
  material: THREE.Material,
  x: number,
  y: number,
  length: number,
  radius: number,
  lean = 0,
): THREE.Bone {
  const pivot = new THREE.Bone();
  pivot.position.set(x, y, 0);
  parent.add(pivot);
  // Rounded raglan sleeves taper into the ribbed cuffs.
  const sleeve = mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, -length),
        new THREE.Vector2(radius * 0.81, -length * 0.89),
        new THREE.Vector2(radius * 0.92, -length * 0.61),
        new THREE.Vector2(radius * 1.1, -length * 0.55),
        new THREE.Vector2(radius * 0.97, -length * 0.49),
        new THREE.Vector2(radius * 1.19, -length * 0.23),
        new THREE.Vector2(radius, 0.01),
        new THREE.Vector2(radius * 0.58, 0.095),
        new THREE.Vector2(0.01, 0.12),
      ],
      12,
    ),
    material,
    pivot,
    0,
    0,
    0,
  );
  sleeve.rotation.z = lean * 0.34;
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

function makeSweptHair(
  parent: THREE.Object3D,
  blue: THREE.Material,
): THREE.Group {
  const hair = new THREE.Group();
  hair.position.set(0, 0.22, -0.015);
  parent.add(hair);
  ellipsoid(
    hair,
    blue,
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.365, 0.243, 0.288),
  );
  // Side part with a swept fringe and short sideburns.
  for (const side of [-1, 1]) {
    ellipsoid(
      hair,
      blue,
      new THREE.Vector3(side * 0.305, -0.069, -0.008),
      new THREE.Vector3(0.067, 0.146, 0.143),
    );
  }
  ellipsoid(
    hair,
    blue,
    new THREE.Vector3(-0.095, 0.029, 0.214),
    new THREE.Vector3(0.255, 0.097, 0.11),
  ).rotation.z = 0.35;
  ellipsoid(
    hair,
    blue,
    new THREE.Vector3(0.208, 0.005, 0.171),
    new THREE.Vector3(0.146, 0.084, 0.123),
  ).rotation.z = -0.52;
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
    roughness: 0.49,
    metalness: 0.025,
    clearcoat: 0.16,
  });
  const skin = mat(0xd99770, 0.63);
  const glove = new THREE.MeshPhysicalMaterial({
    color: 0xf2eee1,
    roughness: 0.34,
    clearcoat: 0.6,
  });
  const shoeWhite = mat(0xf5f0e3, 0.3);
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
      glow(0xff923f, 2.25),
      boardRoot,
      x,
      -0.13,
      0.06,
    ).rotation.z = Math.PI / 2;
  }
  const core = mesh(
    new THREE.OctahedronGeometry(0.21, 1),
    glow(0x6efff2, 2.75),
    boardRoot,
    0,
    -0.2,
    -0.08,
  );
  const trails = [-0.45, 0.45].map((x) => {
    const trail = mesh(
      new THREE.ConeGeometry(0.14, 1.55, 7),
      glow(0x4cf3f1, 2.38),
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
  const pelvis = new THREE.Group();
  const stance = new THREE.Group();
  boardRoot.add(stance);
  const legs = [-1, 1].map((side): DeckLeg => {
    const hip = new THREE.Bone();
    const knee = new THREE.Bone();
    const ankle = new THREE.Bone();
    stance.add(hip);
    hip.add(knee);
    knee.add(ankle);
    knee.position.y = -LEG_LENGTH;
    ankle.position.y = -LEG_LENGTH;

    // Continuous tapered contours meet underneath the padded knee.
    const trouser = (
      parent: THREE.Object3D,
      top: number,
      bottom: number,
      overlap: number,
    ): void => {
      const profile = [
        new THREE.Vector2(top * 0.65, overlap),
        new THREE.Vector2(top, 0.025),
        new THREE.Vector2(top * 1.04, -0.12),
        new THREE.Vector2(bottom * 1.03, -0.33),
        new THREE.Vector2(bottom, -LEG_LENGTH - 0.055),
      ];
      mesh(
        new THREE.LatheGeometry(profile.reverse(), 12),
        dark,
        parent,
        0,
        0,
        0,
      );
    };
    trouser(hip, 0.164, 0.128, 0.065);
    trouser(knee, 0.148, 0.096, 0.145);

    const upper = [
      new THREE.Vector2(0.02, 0.13),
      new THREE.Vector2(0.11, 0.11),
      new THREE.Vector2(0.149, 0.015),
      new THREE.Vector2(0.158, -0.064),
      new THREE.Vector2(0.145, -0.11),
      new THREE.Vector2(0.014, -0.11),
    ];
    mesh(
      new THREE.LatheGeometry(upper.reverse(), 16),
      shoeWhite,
      ankle,
      0,
      0,
      0.078,
    ).scale.z = 1.53;
    mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.01, -0.106),
          new THREE.Vector2(0.151, -0.106),
          new THREE.Vector2(0.158, -0.12),
          new THREE.Vector2(0.14, -0.142),
          new THREE.Vector2(0.01, -0.142),
        ],
        16,
      ),
      orange,
      ankle,
      0,
      0,
      0.078,
    ).scale.z = 1.53;
    const leg = { hip, knee, ankle, deckX: side * 0.245, deckZ: side * 0.115 };
    poseDeckLeg(leg, 1.21, -0.05);
    return leg;
  });

  const torso = new THREE.Bone();
  torso.position.y = 1.7;
  group.add(torso);
  torso.add(pelvis);
  ellipsoid(
    pelvis,
    dark,
    new THREE.Vector3(0, -0.43, -0.025),
    new THREE.Vector3(0.345, 0.22, 0.236),
  );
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

  // Folded hood and twin embroidered chevrons on the back.
  ellipsoid(
    torso,
    jacket,
    new THREE.Vector3(0, 0.31, -0.21),
    new THREE.Vector3(0.385, 0.235, 0.21),
  );
  const piping = mesh(
    new THREE.TorusGeometry(0.318, 0.041, 6, 24),
    orange,
    torso,
    0,
    0.42,
    -0.094,
  );
  piping.rotation.x = 1.29;
  for (const side of [-1, 1]) {
    for (const y of [-0.06, -0.16])
      mesh(
        new THREE.BoxGeometry(0.216, 0.045, 0.032),
        shoeWhite,
        torso,
        side * 0.092,
        y,
        -0.274,
      ).rotation.z = side * 0.43;
  }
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
    cuff.rotation.x = Math.PI / 2;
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

  const head = new THREE.Bone();
  head.position.set(0, 2.54, 0.015);
  group.add(head);
  ellipsoid(
    head,
    skin,
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.352, 0.395, 0.3),
  );
  const eyes = new THREE.Group();
  eyes.position.set(0, 0.065, 0.245);
  head.add(eyes);
  const blush = mat(0xe67c69);
  const iris = mat(0x31939a, 0.34);
  const round = (
    parent: THREE.Object3D,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ): THREE.Mesh =>
    ellipsoid(
      parent,
      material,
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(sx, sy, sz),
    );
  for (const side of [-1, 1]) {
    const x = side * 0.129;
    round(eyes, shoeWhite, x, 0, 0.015, 0.097, 0.099, 0.052);
    round(eyes, iris, x + 0.013, -0.003, 0.061, 0.054, 0.072, 0.017);
    round(eyes, dark, x + 0.017, -0.004, 0.075, 0.03, 0.049, 0.011);
    round(eyes, glove, x - 0.003, 0.025, 0.083, 0.014, 0.017, 0.006);
    round(eyes, shoeWhite, x + 0.038, -0.029, 0.083, 0.008, 0.009, 0.006);
    round(
      head,
      blush,
      side * 0.212,
      -0.074,
      0.235,
      0.047,
      0.021,
      0.014,
    ).rotation.y = side * 0.58;
    round(head, blush, side * 0.357, -0.014, 0.079, 0.037, 0.063, 0.024);
    round(head, blue, x, 0.182, 0.284, 0.091, 0.018, 0.026).rotation.z =
      side * 0.14;
    round(head, skin, side * 0.321, -0.018, 0.028, 0.079, 0.106, 0.08);
  }
  ellipsoid(
    head,
    skin,
    new THREE.Vector3(0, -0.113, 0.277),
    new THREE.Vector3(0.058, 0.042, 0.048),
  );
  const smile = mesh(
    new THREE.TorusGeometry(0.081, 0.012, 5, 10, Math.PI * 0.7),
    dark,
    head,
    0.012,
    -0.168,
    0.277,
  );
  smile.rotation.z = Math.PI * 1.17;
  const hair = new THREE.Group();
  hair.position.y = 0.2;
  head.add(hair);
  const cuts = new Map<string, THREE.Group>();
  const outfits = new Map<string, THREE.Group>();
  const capShapes = {
    braids: [0.37, 0.21, 0.32],
    curls: [0.33, 0.21, 0.29],
    cap: [0.37, 0.21, 0.33],
    topknot: [0.35, 0.2, 0.32],
    bob: [0.37, 0.24, 0.33],
    mohawk: [0.33, 0.15, 0.29],
    beanie: [0.36, 0.23, 0.34],
    puffs: [0.34, 0.17, 0.31],
    quiff: [0.36, 0.23, 0.31],
  } as const;
  for (const design of RIDERS) {
    if (!cuts.has(design.cut)) {
      const cut = new THREE.Group();
      cuts.set(design.cut, cut);
      hair.add(cut);
      if (design.cut === 'swept') {
        const swept = makeSweptHair(cut, blue);
        swept.position.y = 0;
        mergeStaticMeshes(swept);
      } else {
        const fabric =
          design.cut === 'cap' || design.cut === 'beanie' ? orange : blue;
        const [width, height, depth] = capShapes[design.cut];
        round(cut, fabric, 0, 0.02, -0.034, width, height, depth);
        switch (design.cut) {
          case 'braids':
            for (const side of [-1, 1]) {
              for (let i = 0; i < 5; i++)
                round(
                  cut,
                  blue,
                  side * (0.29 + 0.022 * i),
                  -0.06 - i * 0.1,
                  -0.16 - i * 0.018,
                  0.113 - i * 0.008,
                  0.096,
                  0.104 - i * 0.007,
                );
              round(
                cut,
                orange,
                side * 0.382,
                -0.42,
                -0.231,
                0.086,
                0.033,
                0.085,
              );
            }
            break;
          case 'curls':
            for (let i = 0; i < 12; i++) {
              const angle = (i * Math.PI) / 6;
              round(
                cut,
                blue,
                Math.cos(angle) * 0.279,
                0.13 + Math.sin(i * 2) * 0.048,
                Math.sin(angle) * 0.238,
                0.132,
                0.139,
                0.133,
              );
            }
            break;
          case 'cap':
            round(cut, jacket, 0, -0.012, 0.255, 0.343, 0.041, 0.242);
            round(cut, glove, 0, 0.1, 0.247, 0.061, 0.052, 0.028);
            break;
          case 'topknot':
            round(cut, orange, 0, 0.22, -0.13, 0.135, 0.048, 0.139);
            round(cut, blue, 0, 0.33, -0.15, 0.165, 0.15, 0.179);
            break;
          case 'bob':
            for (const side of [-1, 1])
              round(
                cut,
                blue,
                side * 0.278,
                -0.16,
                -0.089,
                0.116,
                0.28,
                0.226,
              ).rotation.z = side * 0.12;
            round(cut, gold, 0.264, 0.029, 0.245, 0.058, 0.021, 0.024);
            break;
          case 'mohawk':
            for (let i = 0; i < 5; i++)
              round(
                cut,
                blue,
                0.03,
                0.19 + Math.sin(i) * 0.13,
                0.16 - i * 0.1,
                0.109,
                0.179,
                0.102,
              ).rotation.x = -0.32;
            break;
          case 'beanie':
            round(cut, jacket, 0, -0.002, -0.028, 0.37, 0.052, 0.342);
            round(cut, glove, 0.06, 0.258, -0.073, 0.106, 0.099, 0.104);
            break;
          case 'puffs':
            for (const side of [-1, 1]) {
              round(cut, blue, side * 0.329, 0.176, -0.09, 0.205, 0.193, 0.184);
              round(
                cut,
                orange,
                side * 0.285,
                0.101,
                -0.017,
                0.075,
                0.06,
                0.104,
              );
            }
            break;
          case 'quiff':
            round(
              cut,
              blue,
              -0.032,
              0.136,
              0.148,
              0.306,
              0.136,
              0.198,
            ).rotation.z = 0.4;
            round(
              cut,
              blue,
              -0.151,
              0.249,
              0.153,
              0.183,
              0.099,
              0.149,
            ).rotation.z = 0.55;
            break;
        }
      }
      mergeStaticMeshes(cut);
    }
    if (!outfits.has(design.gear)) {
      const gear = new THREE.Group();
      outfits.set(design.gear, gear);
      torso.add(gear);
      if (design.gear === 'pack') {
        round(gear, orange, 0, 0.04, -0.37, 0.28, 0.34, 0.176);
        round(gear, jacket, 0, -0.035, -0.512, 0.209, 0.166, 0.052);
        for (const side of [-1, 1])
          round(gear, dark, side * 0.234, 0.095, 0.205, 0.041, 0.365, 0.067);
      } else if (design.gear === 'scarf' || design.gear === 'hood') {
        round(gear, orange, 0, 0.48, 0.014, 0.359, 0.134, 0.305);
        round(gear, orange, 0.08, 0.2, -0.343, 0.183, 0.295, 0.092).rotation.z =
          0.28;
      } else if (design.gear === 'vest') {
        round(gear, orange, 0, 0.012, -0.246, 0.368, 0.438, 0.114);
        for (const side of [-1, 1])
          round(gear, gold, side * 0.217, 0.054, 0.24, 0.09, 0.07, 0.046);
      } else {
        mesh(
          new THREE.TorusGeometry(0.1, 0.031, 8, 16),
          gold,
          gear,
          -0.193,
          0.22,
          0.252,
        );
        round(gear, orange, 0, -0.05, -0.345, 0.25, 0.16, 0.062);
      }
      mergeStaticMeshes(gear);
    }
  }

  function setDesign(index: number): void {
    const design = RIDERS[index] ?? RIDERS[0];
    rig.personality = RIDERS.findIndex((rider) => rider.cut === design.cut);
    iris.color.setHex([0x167883, 0x69379e, 0x347549, 0x96512f][index % 4]);
    head.scale.setScalar(1.105 + (index % 3) * 0.021);
    jacket.color.setHex(design.jacket);
    orange.color.setHex(design.trim);
    blue.color.setHex(design.hair);
    skin.color.setHex(design.skin);
    for (const [cut, object] of cuts) object.visible = cut === design.cut;
    for (const [gear, object] of outfits) object.visible = gear === design.gear;
  }

  // Preserve animated pivots and the board material used by the garage.
  board.userData.noMerge = true;
  core.userData.noMerge = true;
  for (const trail of trails) trail.userData.noMerge = true;
  for (const pivot of [leftArm, rightArm, hair, head, torso, boardRoot])
    mergeStaticMeshes(pivot);
  const rig: RiderRig = {
    group,
    board,
    boardRoot,
    torso,
    head,
    setDesign,
    eyes,
    leftArm,
    rightArm,
    legs,
    stance,
    personality: 0,
    hair,
    core,
    trails,
  };
  setDesign(0);
  return rig;
}
