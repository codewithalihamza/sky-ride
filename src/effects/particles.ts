import * as THREE from 'three';
import { glow, mesh } from '../rendering/materials';
export function createTrail(
  scene: THREE.Scene,
): (x: number, y: number, dt: number) => void {
  const puffs: { object: THREE.Mesh; life: number }[] = [];
  let timer = 0;
  return (x, y, dt) => {
    timer += dt;
    if (timer > 0.045 && puffs.length < 24) {
      timer = 0;
      const object = mesh(
        new THREE.SphereGeometry(0.12, 5, 4),
        glow(0x87fff5),
        scene,
        x,
        y,
        0.7,
      );
      puffs.push({ object, life: 0.36 });
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const puff = puffs[i];
      puff.life -= dt;
      puff.object.position.z += dt * 8;
      puff.object.scale.setScalar(Math.max(0.02, puff.life * 2));
      if (puff.life <= 0) {
        scene.remove(puff.object);
        puff.object.geometry.dispose();
        puffs.splice(i, 1);
      }
    }
  };
}
