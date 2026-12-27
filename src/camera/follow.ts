import * as THREE from 'three';
import { smooth } from '../utils/math';
export function updateCamera(
  camera: THREE.PerspectiveCamera,
  riderX: number,
  riderY: number,
  dt: number,
): void {
  camera.position.x = smooth(camera.position.x, riderX * 0.24, 2.5, dt);
  camera.position.y = smooth(camera.position.y, riderY + 3.9, 2.6, dt);
  camera.lookAt(riderX * 0.28, riderY + 0.35, -15);
}
