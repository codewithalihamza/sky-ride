import * as THREE from 'three';
import { mesh } from '../rendering/materials';

export function createForest(parent: THREE.Group): void {
  const bark = new THREE.MeshStandardMaterial({ color: 0x59433b });
  const foliage = [0x24795c, 0x39966b, 0x67b475].map(
    (color) => new THREE.MeshStandardMaterial({ color, flatShading: true }),
  );
  const trunk = new THREE.CylinderGeometry(0.18, 0.58, 1, 7);
  const crown = new THREE.ConeGeometry(1, 1, 8);
  for (let grove = 0; grove < 12; grove++) {
    const side = grove % 2 ? 1 : -1;
    for (let tree = 0; tree < 4; tree++) {
      const x = side * (8 + (grove % 3) * 2.8 + tree * 0.9);
      const z = -16 - grove * 8 - tree * 1.7;
      const height = 5 + ((grove * 3 + tree * 7) % 7) * 0.8;
      mesh(trunk, bark, parent, x, -5 + height / 2, z).scale.y = height;
      for (let layer = 0; layer < 3; layer++) {
        const radius = height * (0.37 - layer * 0.072);
        mesh(
          crown,
          foliage[layer],
          parent,
          x,
          -5 + height * (0.58 + layer * 0.19),
          z,
        ).scale.set(radius, height * 0.52, radius);
      }
    }
  }
}
