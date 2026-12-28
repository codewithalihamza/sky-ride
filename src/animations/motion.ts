import * as THREE from 'three';
import type { RiderRig } from '../entities/rider';
import { poseDeckLeg } from './deckStance';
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
  boosted = false,
): void {
  const {
    group,
    boardRoot,
    torso,
    head,
    leftArm,
    rightArm,
    legs,
    hair,
    core,
    trails,
  } = rig;
  group.position.x = targetX;
  group.position.y = smooth(
    group.position.y,
    targetY + Math.sin(elapsed * 8.5) * 0.035,
    action === 'jumping' || action === 'landing' ? 34 : 12,
    dt,
  );
  const signature = rig.personality;
  const blinkPhase = (elapsed + signature * 0.31) % 4.7;
  rig.eyes.scale.y = Math.max(
    0.08,
    Math.min(1, Math.abs(blinkPhase - 3.6) * 17),
  );
  rig.eyes.position.x = smooth(
    rig.eyes.position.x,
    action === 'idle' ? 0.014 * Math.sin(elapsed * 1.56) : 0,
    7,
    dt,
  );
  head.rotation.z = smooth(
    head.rotation.z,
    action === 'idle'
      ? 0.065 * Math.sin(elapsed * 1.7)
      : action === 'collision'
        ? 0.18
        : 0,
    9,
    dt,
  );
  const turnLean =
    action === 'lean-left' ? 0.12 : action === 'lean-right' ? -0.12 : 0;
  const leanTarget = THREE.MathUtils.clamp(
    -laneDelta * 0.15 + turnLean,
    -0.38,
    0.38,
  );
  group.rotation.z = smooth(
    group.rotation.z,
    (side === 1 ? 0 : Math.PI) + leanTarget,
    7,
    dt,
  );
  group.rotation.x = smooth(group.rotation.x, 0, 8, dt);
  const airborne =
    action === 'jumping' ? 0.65 : action === 'landing' ? -1.1 : 0;
  const coasting = action === 'hoverboarding';
  const idle = action === 'idle';
  const balance =
    coasting || idle
      ? Math.sin(elapsed * (1.65 + signature * 0.09) + signature) * 0.055
      : 0;
  const celebrating = action === 'victory';
  const salute = celebrating
    ? 1.25 + Math.sin(elapsed * 6 + signature) * 0.26
    : 0;
  const lead = signature % 2 === 0 ? 1 : -1;
  const running = action === 'running' ? Math.sin(elapsed * 12) * 0.46 : 0;
  const duck =
    action === 'ducking'
      ? -0.59
      : action === 'collision'
        ? -0.28
        : boosted
          ? -0.13
          : 0;
  torso.position.y = smooth(
    torso.position.y,
    1.7 + duck * 0.85 + airborne * 0.1 - (coasting ? 0.16 : 0),
    15,
    dt,
  );
  torso.rotation.x = smooth(
    torso.rotation.x,
    -duck * 0.8 - airborne * 0.25 + (coasting ? 0.23 : 0),
    12,
    dt,
  );
  torso.rotation.z = smooth(
    torso.rotation.z,
    -leanTarget * 0.36 + balance,
    7,
    dt,
  );
  torso.position.z = smooth(torso.position.z, coasting ? 0.07 : 0, 8, dt);
  head.position.y = smooth(
    head.position.y,
    2.54 + duck * 1.65 + airborne * 0.1 - (coasting ? 0.16 : 0),
    16,
    dt,
  );
  head.position.z = smooth(
    head.position.z,
    0.015 - duck * 1.12 + (coasting ? 0.25 : 0),
    12,
    dt,
  );
  leftArm.rotation.x = smooth(
    leftArm.rotation.x,
    airborne * 0.55 +
      duck +
      running -
      salute * (lead < 0 ? 0.4 : 0.7) +
      (coasting ? 0.17 + balance : 0),
    10,
    dt,
  );
  rightArm.rotation.x = smooth(
    rightArm.rotation.x,
    -airborne * 0.55 +
      duck -
      running -
      salute * (lead > 0 ? 0.4 : 0.7) -
      (coasting ? 0.21 - balance : 0),
    10,
    dt,
  );
  boardRoot.position.y = smooth(
    boardRoot.position.y,
    0.025 + Math.sin(elapsed * 5.5) * 0.035,
    12,
    dt,
  );
  boardRoot.rotation.z = smooth(boardRoot.rotation.z, -leanTarget * 0.5, 8, dt);
  leftArm.rotation.z = smooth(
    leftArm.rotation.z,
    -0.5 - leanTarget * 0.7 - duck - balance - salute * (lead < 0 ? 1 : 0.35),
    7,
    dt,
  );
  rightArm.rotation.z = smooth(
    rightArm.rotation.z,
    0.5 - leanTarget * 0.7 + duck - balance + salute * (lead > 0 ? 1 : 0.35),
    7,
    dt,
  );
  for (const leg of legs) {
    poseDeckLeg(
      leg,
      torso.position.y - boardRoot.position.y - 0.47,
      torso.position.z - 0.105,
    );
  }
  head.rotation.y = smooth(
    head.rotation.y,
    -leanTarget * 0.9 + lead * balance * 2,
    9,
    dt,
  );
  head.rotation.x = smooth(head.rotation.x, duck * 0.25 - salute * 0.08, 9, dt);
  group.rotation.y = smooth(group.rotation.y, Math.PI, 12, dt);
  hair.rotation.z = smooth(hair.rotation.z, -leanTarget * 0.2, 6, dt);
  const boost = boosted
    ? 2.7
    : action === 'victory'
      ? 1.4
      : action === 'gravity-switch'
        ? 1.6
        : 1;
  core.rotation.y += dt * 2.5;
  core.scale.setScalar(0.9 + Math.sin(elapsed * 12) * 0.13);
  for (const trail of trails) {
    trail.scale.y = boost * (0.8 + (Math.sin(elapsed * 15) + 1) * 0.18);
    (trail.material as THREE.MeshBasicMaterial).opacity =
      action === 'collision'
        ? 0.08
        : boosted
          ? 0.85
          : 0.42 + Math.sin(elapsed * 10) * 0.14;
  }
}
