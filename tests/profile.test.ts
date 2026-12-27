import { describe, it, expect } from 'vitest';
import {
  freshProfile,
  recordRun,
  claimReward,
  refreshDay,
} from '../src/storage/profile';
describe('offline flight log and rewards', () => {
  it('records runs and bounds sorted scores', () => {
    const p = freshProfile();
    for (let i = 0; i < 8; i++) recordRun(p, 100, 5, 1, i * 10);
    expect(p.scores).toEqual([70, 60, 50, 40, 30]);
    expect(p.runs).toBe(8);
    expect(p.distance).toBe(800);
    expect(p.crystals).toBe(8);
  });
  it('claims only earned rewards and prevents duplicate claims', () => {
    const p = freshProfile();
    expect(claimReward(p, 'first')).toBe(false);
    recordRun(p, 600, 30, 1, 1000);
    expect(claimReward(p, 'first')).toBe(true);
    expect(claimReward(p, 'first')).toBe(false);
    expect(claimReward(p, 'daily-distance')).toBe(true);
    expect(p.crystals).toBe(8);
  });
  it('resets daily progress without removing lifetime rewards', () => {
    const p = freshProfile();
    recordRun(p, 600, 30, 0, 1000);
    claimReward(p, 'first');
    claimReward(p, 'daily-distance');
    p.day = '2000-01-01';
    refreshDay(p);
    expect(p.dailyDistance).toBe(0);
    expect(p.dailyCoins).toBe(0);
    expect(p.claimed).toEqual(['first']);
    expect(p.distance).toBe(600);
  });
});
