import { describe, expect, it } from 'vitest';
import {
  RideVitals,
  canUnlock,
  collides,
  collidesWithObstacle,
  canSwitchGravity,
  advanceMotion,
  createMotionState,
  defaultProgress,
  nextLane,
  requestDuck,
  requestJump,
  runScore,
  runSpeed,
  switchGravity,
  switchSide,
  unlock,
  FIXED_STEP,
  advancePowerUps,
  advancePowerUpsInPlace,
  collectPowerUp,
  consumeShield,
  createPowerUpTimers,
  magnetCollects,
  scoreWithCombo,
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
    one.lane = 1;
    two.lane = 1;
    for (let i = 0; i < 60; i++) advanceMotion(one, FIXED_STEP);
    for (let i = 0; i < 30; i++) {
      advanceMotion(two, FIXED_STEP * 2);
    }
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
  it('uses jump and duck requirements for distinct obstacle profiles', () => {
    expect(
      collidesWithObstacle(0, 0, 0, false, false, 0.55, 'low-barrier'),
    ).toBe(true);
    expect(
      collidesWithObstacle(0, 0, 0, false, true, 0.55, 'low-barrier'),
    ).toBe(false);
    expect(
      collidesWithObstacle(0, 0, 0, false, false, 0.55, 'high-barrier'),
    ).toBe(true);
    expect(
      collidesWithObstacle(0, 0, 0, true, false, 0.55, 'high-barrier'),
    ).toBe(false);
  });
  it('refreshes timed power-ups, expires them and consumes shield once', () => {
    let timers = collectPowerUp(createPowerUpTimers(), 'magnet');
    timers = advancePowerUps(timers, 2);
    expect(timers.magnet).toBe(6);
    timers = collectPowerUp(timers, 'magnet');
    expect(timers.magnet).toBe(8);
    expect(advancePowerUps(timers, 9).magnet).toBe(0);
    timers = collectPowerUp(timers, 'shield');
    const blocked = consumeShield(timers);
    expect(blocked.blocked).toBe(true);
    expect(consumeShield(blocked.timers).blocked).toBe(false);
  });
  it('advances timers in place for the fixed update loop', () => {
    const timers = { magnet: 2, shield: 1, speed: 3, 'double-score': 4 };
    advancePowerUpsInPlace(timers, 0.5);
    expect(timers).toEqual({
      magnet: 1.5,
      shield: 1,
      speed: 2.5,
      'double-score': 3.5,
    });
  });
  it('applies magnet reach and combo score multipliers', () => {
    expect(magnetCollects(1, 0, 2)).toBe(true);
    expect(magnetCollects(-1, 1, 1)).toBe(false);
    expect(scoreWithCombo(25, 3, true)).toBe(150);
  });
  it('switches only in safe gravity zones and enforces cooldown', () => {
    const state = createMotionState();
    const zone = {
      start: -1,
      end: 8,
      upperLanes: [0, 1],
      safe: true,
      route: 'upper' as const,
    };
    expect(canSwitchGravity(state, undefined, [], 0, 2)).toBe(false);
    expect(canSwitchGravity(state, { ...zone, safe: false }, [], 0, 2)).toBe(
      false,
    );
    expect(canSwitchGravity(state, zone, [], -1, 2)).toBe(false);
    expect(switchGravity(state, zone)).toBe(true);
    expect(state.side).toBe(-1);
    expect(state.gravityCooldown).toBeGreaterThan(1);
    expect(state.gravityBonus).toBeGreaterThan(0);
    expect(switchGravity(state, zone)).toBe(false);
  });
  it('rejects a gravity gate with an unsafe destination lane', () => {
    const state = createMotionState();
    const zone = {
      start: -1,
      end: 8,
      upperLanes: [0],
      safe: true,
      route: 'upper' as const,
    };
    const hazard = {
      kind: 'hazard' as const,
      lane: 0,
      side: -1 as const,
      z: 1,
      hit: false,
    };
    expect(canSwitchGravity(state, zone, [hazard], 0, 2)).toBe(false);
    expect(switchGravity(state, zone, [hazard])).toBe(false);
    expect(state.side).toBe(1);
  });
});

describe('ride survival', () => {
  it('absorbs clustered impacts, charges once and protects the resumed rider', () => {
    const v = new RideVitals(),
      wallet = { crystals: 0 };
    expect(v.hit()).toBe(true);
    v.tick(1);
    expect(v.hit()).toBe(false);
    expect(v.hearts).toBe(1);
    v.tick(0.76);
    expect(v.hit()).toBe(true);
    expect(v.revive(wallet)).toBe(false);
    wallet.crystals = 2;
    expect(v.revive(wallet)).toBe(true);
    v.tick(2.99);
    expect(v.hit()).toBe(false);
    v.tick(0.02);
    expect(v.hit()).toBe(true);
    expect(v.revive(wallet)).toBe(false);
    expect(wallet.crystals).toBe(1);
  });
  it('recharges separately from pickup duration', () => {
    const v = new RideVitals(),
      powers = createPowerUpTimers();
    expect(v.boost(powers)).toBe(true);
    expect(powers.speed).toBe(5);
    advancePowerUpsInPlace(powers, 5);
    v.tick(5);
    expect(v.boost(powers)).toBe(false);
    v.tick(10);
    expect(v.boost(powers)).toBe(true);
  });
  it('clears logs but not vans on a jump', () => {
    expect(collidesWithObstacle(0.2, 1, 0.8, false, true, 0.55, 'log')).toBe(
      false,
    );
    expect(collidesWithObstacle(1, 1, 0.8, false, true, 1.25, 'van')).toBe(
      true,
    );
  });
});
