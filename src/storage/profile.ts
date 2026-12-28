import {
  DEFAULT_CONTROLS,
  normalizeControls,
  type ControlSettings,
} from '../config/controls';
import { Preferences } from '@capacitor/preferences';
import type { GraphicsQuality } from '../config/graphics';
export interface Profile extends ControlSettings {
  crystals: number;
  character: number;
  environment: number;
  sound: boolean;
  music: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  graphicsQuality: GraphicsQuality;
  runs: number;
  distance: number;
  coins: number;
  scores: number[];
  day: string;
  dailyDistance: number;
  dailyCoins: number;
  claimed: string[];
}
export const today = (): string => new Date().toLocaleDateString('en-CA');
export const freshProfile = (): Profile => ({
  crystals: 0,
  character: 0,
  environment: 0,
  sound: true,
  music: true,
  haptics: true,
  reducedMotion: false,
  graphicsQuality: 'auto',
  ...DEFAULT_CONTROLS,
  runs: 0,
  distance: 0,
  coins: 0,
  scores: [],
  day: today(),
  dailyDistance: 0,
  dailyCoins: 0,
  claimed: [],
});
export function refreshDay(p: Profile): void {
  if (p.day !== today()) {
    p.day = today();
    p.dailyDistance = 0;
    p.dailyCoins = 0;
    p.claimed = p.claimed.filter((k) => !k.startsWith('daily'));
  }
}
export async function loadProfile(): Promise<Profile> {
  const p = freshProfile();
  try {
    const { value } = await Preferences.get({ key: 'sky-ride-profile-v1' });
    const data = JSON.parse(value ?? '{}') as Record<string, unknown>;
    for (const key of Object.keys(p) as (keyof Profile)[]) {
      const v = data[key];
      if (
        typeof v === typeof p[key] &&
        !Array.isArray(p[key]) &&
        (typeof v !== 'number' || (Number.isFinite(v) && v >= 0))
      )
        Object.assign(p, { [key]: v });
    }
    Object.assign(p, normalizeControls(data));
    p.graphicsQuality = ['auto', 'low', 'medium', 'high'].includes(
      String(data.graphicsQuality),
    )
      ? (data.graphicsQuality as GraphicsQuality)
      : 'auto';
    p.scores = Array.isArray(data.scores)
      ? data.scores
          .filter(
            (v): v is number =>
              typeof v === 'number' && Number.isFinite(v) && v >= 0,
          )
          .slice(0, 5)
      : [];
    p.claimed = Array.isArray(data.claimed)
      ? data.claimed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    /* Offline defaults remain playable. */
  }
  p.character = Math.min(4, Math.floor(p.character));
  p.environment = Math.min(4, Math.floor(p.environment));
  refreshDay(p);
  return p;
}
let writes = Promise.resolve();
export function saveProfile(p: Profile): void {
  const value = JSON.stringify(p);
  writes = writes
    .then(() => Preferences.set({ key: 'sky-ride-profile-v1', value }))
    .catch(() => undefined);
}
export function recordRun(
  p: Profile,
  distance: number,
  coins: number,
  crystals: number,
  score: number,
): void {
  refreshDay(p);
  p.runs++;
  p.distance += distance;
  p.coins += coins;
  p.crystals += crystals;
  p.dailyDistance += distance;
  p.dailyCoins += coins;
  p.scores = [...p.scores, score].sort((a, b) => b - a).slice(0, 5);
}
export function rewards(
  p: Profile,
  daily: boolean,
): {
  id: string;
  name: string;
  value: number;
  target: number;
  reward: number;
}[] {
  refreshDay(p);
  return daily
    ? [
        {
          id: 'daily-distance',
          name: 'Cloud commuter',
          value: p.dailyDistance,
          target: 500,
          reward: 5,
        },
        {
          id: 'daily-coins',
          name: 'Golden route',
          value: p.dailyCoins,
          target: 25,
          reward: 3,
        },
      ]
    : [
        {
          id: 'first',
          name: 'First flight',
          value: p.runs,
          target: 1,
          reward: 2,
        },
        {
          id: 'explorer',
          name: 'Sky explorer',
          value: p.distance,
          target: 5000,
          reward: 10,
        },
        {
          id: 'collector',
          name: 'Gold collector',
          value: p.coins,
          target: 250,
          reward: 10,
        },
      ];
}
export function claimReward(p: Profile, id: string): boolean {
  const reward = [...rewards(p, false), ...rewards(p, true)].find(
    (r) => r.id === id,
  );
  if (!reward || reward.value < reward.target || p.claimed.includes(id))
    return false;
  p.claimed.push(id);
  p.crystals += reward.reward;
  return true;
}
