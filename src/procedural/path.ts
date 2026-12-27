import { SEGMENT_LENGTH } from '../config/game';

/** Continuous road elevation in world units, including a broad launch ramp. */
export function trackHeightAt(distance: number): number {
  const wave =
    0.65 * Math.sin(distance * 0.024) + 0.2 * Math.sin(distance * 0.071);
  const cycle = ((distance % 240) + 240) % 240;
  const rise = smoothstep(42, 103, cycle);
  const fall = smoothstep(124, 169, cycle);
  const ramp = (rise - fall) * 7.5;
  return wave + ramp;
}

export function trackCenterAt(distance: number): number {
  const ease = smoothstep(28, 85, distance);
  return (
    ease *
    (1.65 * Math.sin(distance * 0.017) + 0.5 * Math.sin(distance * 0.047))
  );
}

function smoothstep(a: number, b: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function segmentDistance(index: number, localZ: number): number {
  return index * SEGMENT_LENGTH - localZ;
}
