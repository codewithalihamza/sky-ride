import {
  DEFAULT_CONTROLS,
  type ControlSettings,
  normalizeControls,
} from '../config/controls';
import { LEVELS } from '../gameplay/levels';
import { ENVIRONMENTS } from '../environments/config';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { GraphicsQuality } from '../config/graphics';
export interface Settings extends ControlSettings {
  music: boolean;
  sound: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  graphicsQuality: GraphicsQuality;
}
export interface DailyChallenge {
  id: string;
  date: string;
  kind: 'distance' | 'coins' | 'gravity' | 'runs';
  target: number;
  rewardCoins: number;
  rewardCrystals: number;
  progress: number;
  claimed: boolean;
}
export interface SaveData {
  schemaVersion: 2;
  completedLevels: number;
  dailyGiftDate: string;
  coins: number;
  crystals: number;
  bestScore: number;
  longestDistance: number;
  totalDistance: number;
  gamesPlayed: number;
  unlockedCharacters: number[];
  unlockedHoverboards: number[];
  unlockedEnvironments: number[];
  selectedCharacter: number;
  selectedHoverboard: number;
  selectedEnvironment: number;
  achievements: Record<
    string,
    { progress: number; unlocked: boolean; claimed: boolean }
  >;
  dailyChallenges: DailyChallenge[];
  tutorialCompleted: boolean;
  settings: Settings;
  dailyDate: string;
  claimedRewards: string[];
  totalCoinsEarned: number;
  gravitySwitches: number;
}
const PREFIX = 'CapacitorStorage.';
const KEY = `${PREFIX}sky-ride-save-v2`,
  LEGACY_PROFILE = `${PREFIX}sky-ride-profile-v1`,
  LEGACY_PROGRESS = `${PREFIX}sky-ride-progress-v1`;
const initial = (): SaveData => ({
  schemaVersion: 2,
  completedLevels: 0,
  dailyGiftDate: '',
  coins: 0,
  crystals: 0,
  bestScore: 0,
  longestDistance: 0,
  totalDistance: 0,
  gamesPlayed: 0,
  unlockedCharacters: [0],
  unlockedHoverboards: [0],
  unlockedEnvironments: [0],
  selectedCharacter: 0,
  selectedHoverboard: 0,
  selectedEnvironment: 0,
  achievements: {},
  dailyChallenges: [],
  tutorialCompleted: false,
  settings: {
    music: true,
    sound: true,
    haptics: true,
    reducedMotion: false,
    graphicsQuality: 'auto',
    ...DEFAULT_CONTROLS,
  },
  dailyDate: localDate(),
  claimedRewards: [],
  totalCoinsEarned: 0,
  gravitySwitches: 0,
});
export const localDate = (date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
type Store = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<void>;
  remove: (key: string) => Promise<void>;
};
export function createStore(
  storage:
    | Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
    | undefined = typeof localStorage === 'undefined'
    ? undefined
    : localStorage,
): Store {
  if (Capacitor.isNativePlatform())
    return {
      get: async (k) => (await Preferences.get({ key: k })).value,
      set: async (k, v) => {
        await Preferences.set({ key: k, value: v });
      },
      remove: async (k) => {
        await Preferences.remove({ key: k });
      },
    };
  if (storage)
    return {
      get: async (k) => storage.getItem(k),
      set: async (k, v) => storage.setItem(k, v),
      remove: async (k) => storage.removeItem(k),
    };
  if (typeof window === 'undefined')
    return {
      get: async () => null,
      set: async () => undefined,
      remove: async () => undefined,
    };
  if (typeof window !== 'undefined') return createStore(window.localStorage);
  return {
    get: async () => null,
    set: async () => undefined,
    remove: async () => undefined,
  };
}
const browserStore = createStore(
  typeof localStorage === 'undefined' ? undefined : localStorage,
);
let store = browserStore;
let writes = Promise.resolve();
export function configureStore(
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
): void {
  store = createStore(storage);
  writes = Promise.resolve();
}
const num = (v: unknown, d = 0) =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, 1e12) : d;
const ids = (v: unknown, max: number) =>
  Array.isArray(v)
    ? [
        ...new Set(
          v.filter(
            (x): x is number =>
              Number.isInteger(x) && Number(x) >= 0 && Number(x) < max,
          ),
        ),
      ]
    : [];
function migrate(raw: unknown): SaveData {
  const base = initial();
  if (!raw || typeof raw !== 'object') return base;
  const d = raw as Record<string, unknown>;
  if (d.schemaVersion === 2) {
    const settings =
      d.settings && typeof d.settings === 'object'
        ? (d.settings as Record<string, unknown>)
        : {};
    const ach =
      d.achievements && typeof d.achievements === 'object'
        ? (d.achievements as Record<string, unknown>)
        : {};
    return {
      ...base,
      completedLevels: Math.min(
        LEVELS.length,
        Math.floor(num(d.completedLevels)),
      ),
      dailyGiftDate: typeof d.dailyGiftDate === 'string' ? d.dailyGiftDate : '',
      coins: num(d.coins),
      crystals: num(d.crystals),
      bestScore: num(d.bestScore),
      longestDistance: num(d.longestDistance),
      totalDistance: num(d.totalDistance),
      gamesPlayed: num(d.gamesPlayed),
      unlockedCharacters: ids(d.unlockedCharacters, 16)
        .concat(0)
        .filter((id, index, array) => array.indexOf(id) === index),
      unlockedHoverboards: ids(d.unlockedHoverboards, 16)
        .concat(0)
        .filter((id, index, array) => array.indexOf(id) === index),
      unlockedEnvironments: ids(d.unlockedEnvironments, 8)
        .concat(0)
        .filter((id, index, array) => array.indexOf(id) === index),
      selectedCharacter: num(d.selectedCharacter),
      selectedHoverboard: num(d.selectedHoverboard),
      selectedEnvironment: Math.min(
        ENVIRONMENTS.length - 1,
        Math.floor(num(d.selectedEnvironment)),
      ),
      achievements: Object.fromEntries(
        Object.entries(ach)
          .filter(([, v]) => v && typeof v === 'object')
          .map(([k, v]) => {
            const a = v as Record<string, unknown>;
            return [
              k,
              {
                progress: num(a.progress),
                unlocked: a.unlocked === true,
                claimed: a.claimed === true,
              },
            ];
          }),
      ),
      dailyChallenges: Array.isArray(d.dailyChallenges)
        ? d.dailyChallenges
            .filter(
              (x): x is DailyChallenge =>
                !!x &&
                typeof x === 'object' &&
                typeof (x as DailyChallenge).id === 'string' &&
                typeof (x as DailyChallenge).date === 'string' &&
                ['distance', 'coins', 'gravity', 'runs'].includes(
                  (x as DailyChallenge).kind,
                ),
            )
            .slice(0, 8)
        : [],
      tutorialCompleted: d.tutorialCompleted === true,
      settings: {
        ...normalizeControls(settings),
        music: settings.music !== false,
        sound: settings.sound !== false,
        haptics: settings.haptics !== false,
        reducedMotion: settings.reducedMotion === true,
        graphicsQuality: ['auto', 'low', 'medium', 'high'].includes(
          String(settings.graphicsQuality),
        )
          ? (settings.graphicsQuality as Settings['graphicsQuality'])
          : 'auto',
      },
      dailyDate: typeof d.dailyDate === 'string' ? d.dailyDate : localDate(),
      claimedRewards: Array.isArray(d.claimedRewards)
        ? d.claimedRewards
            .filter((x): x is string => typeof x === 'string')
            .slice(-256)
        : [],
      totalCoinsEarned: num(d.totalCoinsEarned),
      gravitySwitches: num(d.gravitySwitches),
    };
  }
  // Migrate v1 profile and legacy board progress without losing either wallet or best score.
  const profile =
    d.profile && typeof d.profile === 'object'
      ? (d.profile as Record<string, unknown>)
      : d;
  const progress =
    d.progress && typeof d.progress === 'object'
      ? (d.progress as Record<string, unknown>)
      : d;
  base.coins = Math.max(num(profile.coins), num(progress.coins));
  base.crystals = num(profile.crystals);
  base.bestScore = Math.max(num(profile.bestScore), num(progress.best));
  base.totalDistance = num(profile.distance);
  base.longestDistance = num(profile.longestDistance);
  base.gamesPlayed = num(profile.runs);
  base.selectedCharacter = num(profile.character);
  base.selectedEnvironment = Math.min(
    ENVIRONMENTS.length - 1,
    Math.floor(num(profile.environment)),
  );
  base.selectedHoverboard = num(progress.board);
  base.unlockedHoverboards = ids(progress.unlocked, 16).concat(0);
  base.unlockedCharacters = ids(profile.unlockedCharacters, 16).concat(0);
  base.unlockedEnvironments = ids(profile.unlockedEnvironments, 8).concat(0);
  base.tutorialCompleted = profile.tutorialCompleted === true;
  base.dailyDate = typeof profile.day === 'string' ? profile.day : localDate();
  base.claimedRewards = Array.isArray(profile.claimed)
    ? profile.claimed.filter((x): x is string => typeof x === 'string')
    : [];
  base.totalCoinsEarned = num(profile.totalCoinsEarned, base.coins);
  base.settings = {
    ...base.settings,
    music: profile.music !== false,
    sound: profile.sound !== false,
    haptics: profile.haptics !== false,
    reducedMotion: profile.reducedMotion === true,
  };
  return base;
}
export async function loadSave(): Promise<SaveData> {
  try {
    const raw = await store.get(KEY);
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      const save = migrate(parsed);
      if (JSON.stringify(parsed) !== JSON.stringify(save)) await saveSave(save);
      return save;
    }
    const [profileRaw, progressRaw] = await Promise.all([
      store.get(LEGACY_PROFILE),
      store.get(LEGACY_PROGRESS),
    ]);
    if (profileRaw !== null || progressRaw !== null) {
      const migrated = migrate({
        profile: profileRaw ? JSON.parse(profileRaw) : {},
        progress: progressRaw ? JSON.parse(progressRaw) : {},
      });
      await saveSave(migrated);
      return migrated;
    }
    return initial();
  } catch {
    try {
      const bad = await store.get(KEY);
      if (bad !== null) await store.set(`${KEY}.corrupt.${Date.now()}`, bad);
    } catch {
      /* keep recovery local */
    }
    return initial();
  }
}
export function saveSave(save: SaveData): Promise<void> {
  const payload = JSON.stringify({ ...save, schemaVersion: 2 });
  writes = writes.then(() => store.set(KEY, payload)).catch(() => undefined);
  return writes;
}
export async function resetSave(): Promise<SaveData> {
  const next = initial();
  await saveSave(next);
  await Promise.all([
    store.remove(LEGACY_PROFILE),
    store.remove(LEGACY_PROGRESS),
  ]);
  return next;
}
export function todayChallenges(date = localDate()): DailyChallenge[] {
  let seed = 0;
  for (const c of date) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const kinds = ['distance', 'coins', 'gravity', 'runs'] as const;
  const values = [
    350 + (seed % 251),
    12 + (seed % 14),
    3 + (seed % 4),
    2 + (seed % 3),
  ];
  return kinds.map((kind, i) => ({
    id: `${date}:${kind}`,
    date,
    kind,
    target: values[i],
    rewardCoins: [35, 30, 40, 25][i],
    rewardCrystals: [1, 1, 2, 1][i],
    progress: 0,
    claimed: false,
  }));
}
export function refreshChallenges(save: SaveData, date = localDate()): void {
  if (save.dailyDate === date && save.dailyChallenges.length) return;
  save.dailyDate = date;
  save.dailyChallenges = todayChallenges(date);
}
export function applyRun(
  save: SaveData,
  distance: number,
  coins: number,
  score: number,
  gravity: number,
): void {
  if (
    ![distance, coins, score, gravity].every(Number.isFinite) ||
    distance < 0 ||
    coins < 0 ||
    score < 0 ||
    gravity < 0
  )
    return;
  save.gamesPlayed++;
  save.totalDistance += distance;
  save.longestDistance = Math.max(save.longestDistance, distance);
  save.bestScore = Math.max(save.bestScore, score);
  save.coins += coins;
  save.totalCoinsEarned += coins;
  save.gravitySwitches += gravity;
  refreshChallenges(save);
  for (const c of save.dailyChallenges) {
    if (c.claimed) continue;
    if (c.kind === 'distance')
      c.progress = Math.min(c.target, c.progress + distance);
    if (c.kind === 'coins') c.progress = Math.min(c.target, c.progress + coins);
    if (c.kind === 'gravity')
      c.progress = Math.min(c.target, c.progress + gravity);
    if (c.kind === 'runs') c.progress = Math.min(c.target, c.progress + 1);
  }
  for (const [id, progress, target] of [
    ['distance-1k', save.longestDistance, 1000],
    ['distance-10k', save.totalDistance, 10000],
    ['coins-100', save.totalCoinsEarned, 100],
    ['gravity-25', save.gravitySwitches, 25],
    ['runs-10', save.gamesPlayed, 10],
    ['score-5k', save.bestScore, 5000],
  ] as const) {
    const old = save.achievements[id] ?? {
      progress: 0,
      unlocked: false,
      claimed: false,
    };
    old.progress = Math.max(old.progress, progress);
    if (old.progress >= target) old.unlocked = true;
    save.achievements[id] = old;
  }
}
export function claimDailyGift(save: SaveData, date = localDate()): boolean {
  if (save.dailyGiftDate >= date) return false;
  save.dailyGiftDate = date;
  save.coins += 15;
  save.crystals++;
  return true;
}
export function claimDaily(save: SaveData, id: string): boolean {
  const c = save.dailyChallenges.find((x) => x.id === id);
  if (!c || c.claimed || c.progress < c.target) return false;
  c.claimed = true;
  save.coins += c.rewardCoins;
  save.crystals += c.rewardCrystals;
  return true;
}
export function claimAchievement(save: SaveData, id: string): boolean {
  const a = save.achievements[id];
  if (!a?.unlocked || a.claimed) return false;
  a.claimed = true;
  save.crystals += 3;
  return true;
}
export function unlockItem(
  save: SaveData,
  kind: 'characters' | 'hoverboards' | 'environments',
  id: number,
  cost: number,
): boolean {
  const owned =
    kind === 'characters'
      ? save.unlockedCharacters
      : kind === 'hoverboards'
        ? save.unlockedHoverboards
        : save.unlockedEnvironments;
  if (
    !Number.isInteger(id) ||
    id < 0 ||
    id >= 16 ||
    !Number.isInteger(cost) ||
    cost < 0 ||
    owned.includes(id) ||
    save.coins < cost
  )
    return false;
  save.coins -= cost;
  owned.push(id);
  if (kind === 'characters') save.selectedCharacter = id;
  if (kind === 'hoverboards') save.selectedHoverboard = id;
  if (kind === 'environments') save.selectedEnvironment = id;
  return true;
}
