import * as THREE from 'three';
import { smooth } from '../utils/math';
import { MAX_SPEED, START_SPEED } from '../config/game';
let smoothedSpeedRatio = 0;
let shakeSeed = 0;
export function updateCamera(
  camera: THREE.PerspectiveCamera,
  riderX: number,
  riderY: number,
  dt: number,
  speed = START_SPEED,
  elapsed = 0,
  impact = 0,
  side = 1,
): void {
  const ratio = THREE.MathUtils.clamp(
    (speed - START_SPEED) / (MAX_SPEED - START_SPEED),
    0,
    1,
  );
  smoothedSpeedRatio = smooth(smoothedSpeedRatio, ratio, 2.5, dt);
  shakeSeed += dt;
  const shake = impact * 0.12;
  const nextFov = smooth(camera.fov, 57 + smoothedSpeedRatio * 7, 2.5, dt);
  if (Math.abs(nextFov - camera.fov) > 0.02) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
  camera.position.x = smooth(
    camera.position.x,
    riderX * 0.55 + Math.sin(shakeSeed * 31) * shake,
    4,
    dt,
  );
  camera.position.y = smooth(
    camera.position.y,
    riderY +
      side * 4.8 +
      Math.sin(elapsed * 4.4) * 0.08 +
      Math.sin(shakeSeed * 27) * shake,
    4,
    dt,
  );
  camera.position.z = smooth(
    camera.position.z,
    13.8 - smoothedSpeedRatio * 0.6,
    3,
    dt,
  );
  camera.lookAt(
    riderX * 0.6,
    riderY + side * 0.9,
    -22 - smoothedSpeedRatio * 2.5,
  );
}
