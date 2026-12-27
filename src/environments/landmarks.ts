import * as THREE from 'three';
import { mat, mesh } from '../rendering/materials';

const moss = mat(0x7aaf67, 1);

function mountainGeometry(
  height: number,
  radius: number,
  seed: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const rings = 5;
  const sides = 9;
  for (let r = 0; r < rings; r++) {
    const t = r / (rings - 1);
    const width = radius * Math.pow(1 - t, 1.25) + 0.18;
    for (let s = 0; s < sides; s++) {
      const angle = (s / sides) * Math.PI * 2;
      const jag = 0.82 + 0.22 * Math.sin(s * 7.2 + seed * 3.4 + r * 2.3);
      positions.push(
        Math.cos(angle) * width * jag + Math.sin(t * 3 + seed) * t * 0.8,
        t * height + Math.sin(s * 3.7 + seed) * 0.25,
        Math.sin(angle) * width * jag,
      );
      const green =
        (r === 3 && s % 5 === 0) || (r === 2 && (s + seed) % 7 === 0);
      const color = new THREE.Color(
        green ? 0x8eae75 : [0xb8b8aa, 0x889d9d, 0xd4c8b8][(s + r + seed) % 3],
      );
      colors.push(color.r, color.g, color.b);
    }
  }
  for (let r = 0; r < rings - 1; r++)
    for (let s = 0; s < sides; s++) {
      const a = r * sides + s,
        b = r * sides + ((s + 1) % sides),
        c = (r + 1) * sides + s,
        d = (r + 1) * sides + ((s + 1) % sides);
      indices.push(a, b, c, b, d, c);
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

export function createMountains(parent: THREE.Group): void {
  const mountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.94,
  });
  const points = [
    [-14, -49, 25, 8],
    [15, -55, 29, 9],
    [-28, -96, 35, 12],
    [28, -103, 37, 12],
    [-11, -120, 19, 6],
    [11, -137, 22, 7],
    [-34, -34, 24, 10],
    [36, -40, 26, 11],
  ];
  points.forEach(([x, z, height, radius], index) => {
    const mountain = mesh(
      mountainGeometry(height, radius, index),
      mountainMat,
      parent,
      x,
      -15,
      z,
    );
    mountain.castShadow = false;
    if (index < 4 || index > 5) {
      const ledge = mesh(
        new THREE.IcosahedronGeometry(1.3, 0),
        moss,
        parent,
        x + radius * 0.4,
        -3 + index * 0.2,
        z + radius * 0.6,
      );
      ledge.scale.set(2.5, 0.7, 1.5);
      for (let j = 0; j < 3; j++) {
        const patch = mesh(
          new THREE.IcosahedronGeometry(1.1, 0),
          moss,
          parent,
          x + Math.sin(j * 2.5 + index) * radius * 0.53,
          -10 + j * 4.2,
          z + Math.cos(j * 2.5 + index) * radius * 0.56,
        );
        patch.scale.set(1.3, 0.38, 1.1);
      }
    }
  });
}

export function createSkyline(parent: THREE.Group): void {
  const stone = mat(0xa2b5b1, 0.7, 0.14);
  const aqua = new THREE.MeshStandardMaterial({
    color: 0x49e8e5,
    emissive: 0x0a969d,
    emissiveIntensity: 0.6,
    roughness: 0.26,
  });
  for (let i = 0; i < 13; i++) {
    const district = new THREE.Group();
    district.userData.qualityMinRatio = i % 2 === 0 ? 0.4 : 0.65;
    parent.add(district);
    const x = (i - 6) * 3.9 + Math.sin(i * 13) * 1.2;
    const h = 13 + ((i * 11) % 19);
    const z = -116 - (i % 3) * 9;
    const tower = mesh(
      new THREE.CylinderGeometry(
        0.7 + (i % 3) * 0.18,
        1.35 + (i % 3) * 0.2,
        h,
        5,
      ),
      stone,
      district,
      x,
      -12 + h / 2,
      z,
    );
    tower.rotation.y = i;
    mesh(
      new THREE.BoxGeometry(0.18, h * 0.75, 0.1),
      aqua,
      district,
      x + 0.78,
      -11 + h / 2,
      z + 0.5,
    );
    mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 0.18, 5),
      aqua,
      district,
      x,
      -12 + h,
      z,
    );
  }
  for (const x of [-28, 28]) {
    mesh(
      new THREE.CylinderGeometry(0.12, 0.17, 28, 7),
      aqua,
      parent,
      x,
      -0.5,
      -111,
    );
    mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 0.24, 8),
      stone,
      parent,
      x,
      13.6,
      -111,
    );
  }
}
