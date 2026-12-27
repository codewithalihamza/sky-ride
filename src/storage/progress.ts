import { Preferences } from '@capacitor/preferences';
import { defaultProgress } from '../gameplay/rules';
import type { Progress } from '../types/game';
const KEY = 'sky-ride-progress-v1';
export async function loadProgress(): Promise<Progress> {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (!value) return defaultProgress();
    const saved: unknown = JSON.parse(value);
    if (typeof saved !== 'object' || saved === null) return defaultProgress();
    const data = saved as Partial<Progress>;
    return {
      best: Number.isFinite(data.best) ? data.best! : 0,
      coins: Number.isFinite(data.coins) ? data.coins! : 0,
      board: Number.isInteger(data.board) ? data.board! : 0,
      unlocked: Array.isArray(data.unlocked)
        ? data.unlocked.filter((n): n is number => Number.isInteger(n))
        : [0],
    };
  } catch {
    return defaultProgress();
  }
}
export async function saveProgress(progress: Progress): Promise<void> {
  try {
    await Preferences.set({ key: KEY, value: JSON.stringify(progress) });
  } catch {
    /* gameplay remains available if storage fails */
  }
}
