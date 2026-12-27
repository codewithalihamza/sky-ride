import * as THREE from 'three';
import { smooth } from '../utils/math';
export function animateRider(
  rider: THREE.Group,
  targetX: number,
  targetY: number,
  side: number,
  elapsed: number,
  dt: number,
): void {
  rider.position.x = smooth(rider.position.x, targetX, 10, dt);
  rider.position.y = smooth(
    rider.position.y,
    targetY + Math.sin(elapsed * 11) * 0.045,
    8,
    dt,
  );
  rider.rotation.z = smooth(
    rider.rotation.z,
    -(targetX - rider.position.x) * 0.15,
    8,
    dt,
  );
  rider.rotation.x = smooth(rider.rotation.x, side === 1 ? 0 : Math.PI, 8, dt);
}
