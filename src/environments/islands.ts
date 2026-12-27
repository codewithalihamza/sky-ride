import * as THREE from 'three';
import { mat, mesh } from '../rendering/materials';
import { grassTexture } from './textures';
import { mergeStaticMeshes } from '../procedural/track';

const soil = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.94,
  flatShading: true,
});
const turf = mat(0x86c750, 0.95);
const turfLight = mat(0xa8d764, 1);
const grassTop = new THREE.MeshStandardMaterial({
  map: grassTexture(),
  roughness: 0.96,
  side: THREE.DoubleSide,
});
const bark = mat(0x796049, 0.95);
const leaves = [mat(0x5ba669, 0.9), mat(0x70bd65, 0.9), mat(0x8fc56b, 0.9)];
const waterMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: { uTime: { value: 0 } },
  vertexShader:
    'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `varying vec2 vUv;uniform float uTime;
    void main(){float flow=sin(vUv.x*36.+vUv.y*15.-uTime*5.)*.15+sin(vUv.x*68.-vUv.y*24.+uTime*7.)*.09;
    float edge=smoothstep(0.,.16,vUv.x)*smoothstep(0.,.16,1.-vUv.x);
    float streak=smoothstep(.62,.86,fract(vUv.x*9.+sin(vUv.y*5.-uTime*2.)*.17));
    vec3 c=mix(vec3(.08,.64,.72),vec3(.68,1.,.97),.35+flow+streak*.25);
    gl_FragColor=vec4(c,edge*(.8+streak*.18));}`,
});

function foundation(radius: number, seed: number): THREE.BufferGeometry {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const sides = 10,
    levels = [0, -0.26, -1.15, -2.1, -2.45];
  for (let level = 0; level < levels.length; level++)
    for (let s = 0; s < sides; s++) {
      const angle = (s / sides) * Math.PI * 2;
      const irregular = 0.93 + Math.sin(s * 4.7 + seed * 2.1) * 0.09;
      const taper = level > 2 ? 1 - (level - 2) * 0.17 : 1;
      positions.push(
        Math.cos(angle) * radius * irregular * taper,
        levels[level] + Math.sin(s * 2.8 + seed) * 0.06,
        Math.sin(angle) * radius * irregular * taper,
      );
      const c = new THREE.Color(
        level === 0
          ? 0x6b9b47
          : [0xb7784e, 0xa96649, 0xc4895c, 0x875d49][(s + level + seed) % 4],
      );
      colors.push(c.r, c.g, c.b);
    }
  for (let level = 0; level < levels.length - 1; level++)
    for (let s = 0; s < sides; s++) {
      const a = level * sides + s,
        b = level * sides + ((s + 1) % sides),
        c = (level + 1) * sides + s,
        d = (level + 1) * sides + ((s + 1) % sides);
      indices.push(a, c, b, b, c, d);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function tree(
  parent: THREE.Object3D,
  x: number,
  z: number,
  size: number,
  seed: number,
): void {
  const trunk = mesh(
    new THREE.CylinderGeometry(0.1 * size, 0.17 * size, 1.5 * size, 6),
    bark,
    parent,
    x,
    0.75 * size,
    z,
  );
  trunk.rotation.z = Math.sin(seed * 4) * 0.15;
  const canopyGeometry = new THREE.IcosahedronGeometry(0.62 * size, 1);
  for (let j = 0; j < 4; j++) {
    const crown = mesh(
      canopyGeometry,
      leaves[(seed + j) % leaves.length],
      parent,
      x + (j - 1.5) * 0.38 * size,
      (1.65 + Math.sin(j * 2.1) * 0.22) * size,
      z + Math.sin(j * 3) * 0.24 * size,
    );
    crown.scale.set(1.2, 0.78, 1.08);
  }
}

function island(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  radius: number,
  seed: number,
  waterfall: boolean,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  mesh(foundation(radius, seed), soil, group);
  const stones = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.42, 0),
    mat(0x9a6b50, 0.92),
    9,
  );
  const stone = new THREE.Object3D();
  for (let i = 0; i < 9; i++) {
    const angle = (i * Math.PI * 2) / 9 + seed;
    stone.position.set(
      Math.cos(angle) * radius * 0.86,
      -0.7 - (i % 3) * 0.37,
      Math.sin(angle) * radius * 0.85,
    );
    stone.scale.set(0.75 + (i % 3) * 0.23, 0.48 + (i % 4) * 0.1, 0.72);
    stone.rotation.set(i * 0.7, angle, 0);
    stone.updateMatrix();
    stones.setMatrixAt(i, stone.matrix);
  }
  stones.instanceMatrix.needsUpdate = true;
  group.add(stones);
  const cap = mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 0.96, 0.21, 10),
    turf,
    group,
    0,
    0.08,
    0,
  );
  cap.rotation.y = seed * 0.4;
  const texturedTop = mesh(
    new THREE.CircleGeometry(radius * 0.91, 10),
    grassTop,
    group,
    0,
    0.196,
    0,
  );
  texturedTop.rotation.x = -Math.PI / 2;
  const grass = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.075, 0.28, 3),
    turfLight,
    54,
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 54; i++) {
    const a = i * 2.39996 + seed;
    const r = radius * Math.sqrt((i + 0.5) / 56) * 0.86;
    dummy.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
    const scale = 0.65 + (i % 5) * 0.12;
    dummy.scale.setScalar(scale);
    dummy.rotation.y = a;
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  grass.instanceMatrix.needsUpdate = true;
  grass.castShadow = false;
  group.add(grass);
  if (radius > 2.6) {
    tree(group, -radius * 0.2, -radius * 0.25, 0.8 + radius * 0.1, seed);
    for (let i = 0; i < 4; i++) {
      const bush = mesh(
        new THREE.IcosahedronGeometry(0.38, 0),
        leaves[(i + seed) % 3],
        group,
        Math.sin(i * 4 + seed) * radius * 0.6,
        0.3,
        Math.cos(i * 4 + seed) * radius * 0.55,
      );
      bush.scale.set(1.3, 0.65, 1);
    }
  }
  if (waterfall) {
    const width = Math.min(1.5, radius * 0.5);
    const fallLength = Math.max(12, y + 11);
    const fall = new THREE.Mesh(
      new THREE.PlaneGeometry(width, fallLength),
      waterMat,
    );
    fall.position.set(radius * 0.36, -fallLength / 2, radius * 0.82);
    group.add(fall);
    const lip = mesh(
      new THREE.BoxGeometry(width + 0.16, 0.045, 0.42),
      mat(0x8afaf4, 0.24),
      group,
      radius * 0.36,
      0.2,
      radius * 0.77,
    );
    lip.rotation.y = 0.1;
  }
  mergeStaticMeshes(group);
  return group;
}

export function createIslands(
  parent: THREE.Group,
): (time: number, distance: number, animate?: boolean) => void {
  const locations: [number, number, number, number, boolean][] = [
    [-7.7, -3.8, -25, 3.0, true],
    [8.1, -4.2, -30, 3.3, true],
    [-10.5, -4.4, -15, 3.5, true],
    [11.3, -4.5, -18, 3.7, true],
    [-25, -5.0, -23, 5.2, true],
    [26, -5.2, -26, 5.0, true],
    [-17, 7.3, -44, 2.7, true],
    [18, 8.8, -57, 2.7, true],
    [-10, 10.5, -83, 1.7, true],
    [11, 9.8, -92, 1.8, true],
    [-11.5, -4.4, -47, 4.2, false],
    [12.9, -5.2, -54, 3.7, true],
    [-6.4, -2.8, -67, 2.2, true],
    [8.4, -4.3, -76, 2.6, false],
    [-17, -3.4, -88, 4.1, true],
    [18, -4.7, -95, 4.4, true],
    [-8, -1.3, -115, 1.6, false],
    [7.2, -0.9, -125, 1.8, true],
  ];
  const islands = locations.map(([x, y, z, radius, water], i) => ({
    z,
    group: island(parent, x, y, z, radius, i, water),
  }));
  islands.forEach((entry, index) => {
    entry.group.userData.qualityMinRatio = index % 2 === 0 ? 0.4 : 0.65;
  });
  return (time, distance, animate = true) => {
    if (animate) waterMat.uniforms.uTime.value = time;
    for (const entry of islands) {
      const position = entry.z + distance * 0.58 + 140;
      entry.group.position.z = (((position % 160) + 160) % 160) - 140;
    }
  };
}
