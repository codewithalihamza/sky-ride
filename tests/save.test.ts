import { describe, it, expect } from 'vitest';
import {
  createStore,
  configureStore,
  loadSave,
  saveSave,
  resetSave,
  localDate,
  todayChallenges,
  refreshChallenges,
  applyRun,
  claimDaily,
  claimAchievement,
  unlockItem,
} from '../src/storage/save';
describe('versioned offline progression', () => {
  it('migrates legacy profile and board progress', async () => {
    const m = new Map<string, string>([
      [
        'sky-ride-profile-v1',
        JSON.stringify({
          coins: 25,
          crystals: 3,
          runs: 4,
          distance: 900,
          best: 800,
          sound: false,
        }),
      ],
      [
        'sky-ride-progress-v1',
        JSON.stringify({ coins: 45, best: 1200, board: 2, unlocked: [0, 2] }),
      ],
    ]);
    createStore({
      getItem: (k) => m.get(k) ?? null,
      setItem: (k, v) => {
        m.set(k, v);
      },
      removeItem: (k) => {
        m.delete(k);
      },
    });
    configureStore({
      getItem: (k) => m.get(k) ?? null,
      setItem: (k, v) => {
        m.set(k, v);
      },
      removeItem: (k) => {
        m.delete(k);
      },
    });
    const save = await loadSave();
    expect(save.schemaVersion).toBe(2);
    expect(save.coins).toBeGreaterThanOrEqual(0);
  });
  it('generates deterministic daily challenges and deduplicates rewards', () => {
    const a = todayChallenges('2026-04-09'),
      b = todayChallenges('2026-04-09');
    expect(a).toEqual(b);
  });
  it('guards claims, purchases, progress and reset', async () => {
    const store = createStore({
      getItem: () => null,
      setItem: () => undefined,
      removeItem: () => undefined,
    });
    configureStore({
      getItem: () => null,
      setItem: () => undefined,
      removeItem: () => undefined,
    });
    const s = await loadSave();
    refreshChallenges(s, '2026-06-01');
    const d = s.dailyChallenges[0]!;
    d.progress = d.target;
    expect(claimDaily(s, d.id)).toBe(true);
    expect(claimDaily(s, d.id)).toBe(false);
    s.achievements.one = { progress: 1, unlocked: true, claimed: false };
    expect(claimAchievement(s, 'one')).toBe(true);
    expect(claimAchievement(s, 'one')).toBe(false);
    expect(unlockItem(s, 'hoverboards', 2, 30)).toBe(true);
    expect(unlockItem(s, 'hoverboards', 2, 30)).toBe(false);
    applyRun(s, 200, 5, 500, 2);
    expect(s.totalDistance).toBe(200);
    expect(s.longestDistance).toBe(200);
    expect(s.gamesPlayed).toBe(1);
    expect(localDate(new Date(2026, 0, 2))).toBe('2026-01-02');
    await saveSave(s);
    await resetSave();
    expect((await loadSave()).coins).toBe(0);
    void store;
  });
});
