import { describe, expect, it } from 'vitest';
import { RenderBudget } from '../src/rendering/budget';

describe('adaptive graphics budget', () => {
  it('drops effect tiers before reducing resolution, then restores with hysteresis', () => {
    const budget = new RenderBudget(2);
    const target = 1 / 60;
    const advance = (dt: number, frames: number) =>
      Array.from({ length: frames }, () => budget.update(dt, target)).filter(
        Boolean,
      );

    expect(advance(0.4, 30)).toEqual([]);
    expect(advance(1 / 40, 210)).toEqual([
      { tier: 1, scaleStep: 0 },
      { tier: 0, scaleStep: 0 },
      { tier: 0, scaleStep: -0.12 },
    ]);
    expect(advance(target, 100)).toEqual([]);
    const recovery = advance(target, 650);
    expect(recovery).toContainEqual({ tier: 1, scaleStep: 0.065 });
    expect(recovery).toContainEqual({ tier: 2, scaleStep: 0.065 });
  });
});
