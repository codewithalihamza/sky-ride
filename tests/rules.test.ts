import { describe, expect, it } from 'vitest';
import {
  canUnlock,
  collides,
  collidesWithObstacle,
  advanceMotion,
  createMotionState,
  defaultProgress,
  nextLane,
  requestDuck,
  requestJump,
  runScore,
  runSpeed,
  switchSide,
  unlock,
  FIXED_STEP,
} from '../src/gameplay/rules';
import { createSegmentPlan } from '../src/procedural/generator';

describe('run rules', () => {
  it('keeps lane changes within the track and switches gravity', () => {
    expect(nextLane(-1, -1)).toBe(-1);
    expect(nextLane(1, 1)).toBe(1);
    expect(nextLane(0, -1)).toBe(-1);
    expect(switchSide(1)).toBe(-1);
    expect(switchSide(-1)).toBe(1);
  });
  it('increases score and caps speed', () => {
    expect(runScore(10.9, 2)).toBe(71);
    expect(runSpeed(0)).toBe(13);
    expect(runSpeed(10000)).toBe(26);
  });
  it('only collides in the matching lane and side', () => {
    const item = {
      kind: 'hazard' as const,
      lane: 1,
      side: -1 as const,
      z: 0.2,
      hit: false,
    };
    expect(collides(item, 1, -1)).toBe(true);
    expect(collides(item, 1, 1)).toBe(false);
    expect(collides(item, 0, -1)).toBe(false);
    item.hit = true;
    expect(collides(item, 1, -1)).toBe(false);
  });
  it('spends earned orbs on unlocks', () => {
    const progress = { ...defaultProgress(), coins: 35 };
    expect(canUnlock(progress, 1)).toBe(true);
    expect(unlock(progress, 1)).toEqual({
      ...progress,
      coins: 5,
      board: 1,
      unlocked: [0, 1],
    });
    expect(unlock(progress, 2)).toBe(progress);
  });
  it('generates accessible items on later segments', () => {
    const plan = createSegmentPlan(5, () => 0.9);
    expect(plan.items.some((item) => item.kind === 'coin')).toBe(true);
    expect(plan.items.every((item) => item.lane >= -1 && item.lane <= 1)).toBe(
      true,
    );
  });
  it('moves smoothly and consistently at fixed simulation steps', () => {
    const one = createMotionState();
    const two = createMotionState();
    one.lane = 1; two.lane = 1;
    for (let i = 0; i < 60; i++) advanceMotion(one, FIXED_STEP);
    for (let i = 0; i < 30; i++) { advanceMotion(two, FIXED_STEP * 2); }
    expect(one.distance).toBeCloseTo(two.distance, 5);
    expect(one.lanePosition).toBeCloseTo(two.lanePosition, 3);
    expect(one.lanePosition).toBeGreaterThan(0.99);
  });
  it('supports one jump until landing and timed ducking', () => {
    const state = createMotionState();
    expect(requestJump(state)).toBe(true);
    expect(requestJump(state)).toBe(false);
    for (let i = 0; i < 60; i++) advanceMotion(state, FIXED_STEP);
    expect(state.verticalPosition).toBe(0);
    requestDuck(state);
    expect(state.duckRemaining).toBeGreaterThan(0);
    for (let i = 0; i < 45; i++) advanceMotion(state, FIXED_STEP);
    expect(state.duckRemaining).toBe(0);
  });
  it('collides in the matching lane unless jumping or ducking', () => {
    expect(collidesWithObstacle(0, 1, 1, false, false)).toBe(true);
    expect(collidesWithObstacle(0, 1, 0, false, false)).toBe(false);
    expect(collidesWithObstacle(0, 1, 1, false, true)).toBe(false);
    expect(collidesWithObstacle(0, 1, 1, true, false)).toBe(false);
    expect(collidesWithObstacle(2, 1, 1, false, false)).toBe(false);
  });
});
