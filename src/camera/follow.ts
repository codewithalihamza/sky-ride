import * as THREE from 'three';
import { smooth } from '../utils/math';
import { MAX_SPEED, START_SPEED } from '../config/game';
const speedRatios = new WeakMap<THREE.PerspectiveCamera, number>();
export function updateCamera(
  camera: THREE.PerspectiveCamera,
  riderX: number,
  riderY: number,
  dt: number,
  speed = START_SPEED,
  side = 1,
  upcomingCenter = 0,
  riseAhead = 0,
): void {
  const ratio = THREE.MathUtils.clamp(
    (speed - START_SPEED) / (MAX_SPEED - START_SPEED),
    0,
    1,
  );
  const speedRatio = smooth(speedRatios.get(camera) ?? 0, ratio, 2.5, dt);
  speedRatios.set(camera, speedRatio);
  const targetFov = camera.aspect < 0.58 ? 59 : 55;
  const nextFov = smooth(camera.fov, targetFov + speedRatio * 4.5, 2.5, dt);
  if (Math.abs(nextFov - camera.fov) > 0.02) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
  camera.position.x = smooth(
    camera.position.x,
    riderX * 0.48 + upcomingCenter * 0.22,
    4,
    dt,
  );
  camera.position.y = smooth(
    camera.position.y,
    riderY + side * (5.69 + Math.max(0, side * riseAhead) * 0.55),
    4,
    dt,
  );
  camera.position.z = smooth(camera.position.z, 12.9 + speedRatio * 0.8, 3, dt);
  camera.lookAt(
    riderX * 0.23 + upcomingCenter * 0.7,
    riderY + side * 0.48 + riseAhead * 0.44,
    -20 - speedRatio * 4,
  );
}
