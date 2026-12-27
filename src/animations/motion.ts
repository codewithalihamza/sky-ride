import * as THREE from 'three';
import type { RiderRig } from '../entities/rider';
import { smooth } from '../utils/math';

export type RiderAnimation =
  | 'idle'
  | 'hoverboarding'
  | 'running'
  | 'lean-left'
  | 'lean-right'
  | 'jumping'
  | 'landing'
  | 'ducking'
  | 'gravity-switch'
  | 'collision'
  | 'victory';

export function animateRider(
  rig: RiderRig,
  targetX: number,
  targetY: number,
  side: number,
  elapsed: number,
  dt: number,
  laneDelta: number,
  action: RiderAnimation,
): void {
  const {
    group,
    boardRoot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hair,
    core,
    trails,
  } = rig;
  group.position.x = smooth(group.position.x, targetX, 8, dt);
  group.position.y = smooth(
    group.position.y,
    targetY + Math.sin(elapsed * 8.5) * 0.045,
    8,
    dt,
  );
  const turnLean =
    action === 'lean-left' ? 0.12 : action === 'lean-right' ? -0.12 : 0;
  const leanTarget = THREE.MathUtils.clamp(
    -laneDelta * 0.15 + turnLean,
    -0.38,
    0.38,
  );
  group.rotation.z = smooth(group.rotation.z, leanTarget, 7, dt);
  group.rotation.x = smooth(group.rotation.x, side === 1 ? 0 : Math.PI, 8, dt);
  const airborne =
    action === 'jumping' ? 0.65 : action === 'landing' ? -0.14 : 0;
  const duck = action === 'ducking' ? -0.48 : 0;
  boardRoot.position.y = 0.025 + Math.sin(elapsed * 5.5) * 0.055 + airborne;
  boardRoot.rotation.z = smooth(boardRoot.rotation.z, -leanTarget * 0.5, 8, dt);
  leftArm.rotation.z = smooth(
    leftArm.rotation.z,
    -0.5 - leanTarget * 0.7 - duck,
    7,
    dt,
  );
  rightArm.rotation.z = smooth(
    rightArm.rotation.z,
    0.5 - leanTarget * 0.7 + duck,
    7,
    dt,
  );
  leftLeg.rotation.x = smooth(
    leftLeg.rotation.x,
    action === 'running' ? Math.sin(elapsed * 12) * 0.55 : airborne * 0.55,
    9,
    dt,
  );
  rightLeg.rotation.x = smooth(
    rightLeg.rotation.x,
    action === 'running' ? -Math.sin(elapsed * 12) * 0.55 : -airborne * 0.55,
    9,
    dt,
  );
  group.position.y += duck;
  hair.rotation.z = smooth(hair.rotation.z, -leanTarget * 0.2, 6, dt);
  const boost =
    action === 'victory' ? 1.4 : action === 'gravity-switch' ? 1.6 : 1;
  core.rotation.y += dt * 2.5;
  core.scale.setScalar(0.9 + Math.sin(elapsed * 12) * 0.13);
  for (const trail of trails) {
    trail.scale.y = boost * (0.8 + (Math.sin(elapsed * 15) + 1) * 0.18);
    (trail.material as THREE.MeshBasicMaterial).opacity =
      action === 'collision' ? 0.08 : 0.42 + Math.sin(elapsed * 10) * 0.14;
  }
}
