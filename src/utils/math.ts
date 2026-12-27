export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));
export const smooth = (
  current: number,
  target: number,
  rate: number,
  dt: number,
): number => current + (target - current) * (1 - Math.exp(-rate * dt));
