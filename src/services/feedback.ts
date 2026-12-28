import worldsUrl from '../assets/sky-ride-worlds.wav';
import { Howl } from 'howler';
import ambientUrl from '../assets/sky-ride-ambient.wav';
import fxUrl from '../assets/sky-ride-fx.wav';
import type { EnvironmentConfig } from '../environments/config';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
const music = new Howl({
  src: [ambientUrl],
  format: ['wav'],
  loop: true,
  volume: 0.23,
  html5: false,
  preload: true,
});
const effects = new Howl({
  src: [fxUrl],
  format: ['wav'],
  volume: 0.6,
  html5: false,
  preload: true,
  pool: 5,
  sprite: {
    coin: [0, 1050],
    jump: [1200, 1050],
    land: [2400, 1050],
    gravity: [3600, 1150],
    engine: [4900, 1100],
    boost: [6100, 1100],
    shield: [7300, 1200],
    crash: [8600, 1400],
  },
});
const worldSounds = new Howl({
  src: [worldsUrl],
  format: ['wav'],
  html5: false,
  sprite: {
    cloud: [0, 6000, true],
    neon: [6000, 6000, true],
    river: [12000, 6000, true],
    snow: [18000, 6000, true],
    forest: [24000, 6000, true],
    city: [30000, 6000, true],
    desert: [36000, 6000, true],
    jungle: [42000, 6000, true],
    menu: [48000, 500],
    reward: [48500, 500],
  },
});
const worldCues = [
  'cloud',
  'neon',
  'river',
  'snow',
  'forest',
  'city',
  'desert',
  'jungle',
];
let worldCue = worldCues[0];
let worldSoundId: number | undefined;
let worldVolume = 0.7;

function updateWorldSound(active: boolean): void {
  if (!active || !soundEnabled) {
    if (worldSoundId !== undefined) worldSounds.stop(worldSoundId);
    worldSoundId = undefined;
    return;
  }
  if (worldSoundId !== undefined) return;
  worldSoundId = worldSounds.play(worldCue);
  worldSounds.volume(worldVolume, worldSoundId);
}
let soundEnabled = true,
  musicEnabled = true,
  hapticsEnabled = true,
  started = false;
let ambientVolume = 0.23;
let gameplayActive = false;
let engineId: number | undefined;
let engineRate = 0;
const play = (id: string): void => {
  if (soundEnabled)
    effects.play(
      id as
        | 'coin'
        | 'jump'
        | 'land'
        | 'gravity'
        | 'engine'
        | 'boost'
        | 'shield'
        | 'crash',
    );
};
export function configureFeedback(sound: boolean, haptics: boolean): void {
  soundEnabled = sound;
  hapticsEnabled = haptics;
  effects.mute(!sound);
  worldSounds.mute(!sound);
  updateWorldSound(gameplayActive);
}
export function configureMusic(enabled: boolean): void {
  musicEnabled = enabled;
  if (enabled && started && !music.playing()) {
    music.play();
    music.fade(0, ambientVolume, 650);
  } else if (!enabled) {
    music.fade(music.volume(), 0, 300);
    window.setTimeout(() => {
      if (!musicEnabled) music.pause();
    }, 330);
  }
}
export function configureAmbient(config: EnvironmentConfig): void {
  ambientVolume = config.ambientAudio.volume;
  const cue = worldCues[config.id] ?? worldCues[0];
  worldVolume = 0.65 + (config.ambientAudio.rate - 0.9) * 1.2;
  if (worldCue !== cue) {
    updateWorldSound(false);
    worldCue = cue;
    updateWorldSound(gameplayActive);
  }
  if (music.playing()) music.fade(music.volume(), ambientVolume, 350);
}
export function startAudio(): void {
  started = true;
  if (musicEnabled && !music.playing()) {
    music.volume(0);
    music.play();
    music.fade(0, ambientVolume, 850);
  }
}
export function resumeAudio(): void {
  startAudio();
}
export function pauseAudio(): void {
  music.pause();
  effects.stop();
  engineId = undefined;
  updateWorldSound(false);
}
export function setGameplayAudio(active: boolean, speed: number): void {
  gameplayActive = active;
  updateWorldSound(active);
  if (!active || !soundEnabled) {
    if (engineId !== undefined) effects.stop(engineId);
    engineId = undefined;
    return;
  }
  if (engineId === undefined) {
    engineId = effects.play('engine');
    effects.volume(0.1, engineId);
    effects.loop(true, engineId);
    engineRate = 0;
  }
  const nextRate = 0.85 + Math.min(speed, 35) / 75;
  if (Math.abs(nextRate - engineRate) > 0.02) {
    engineRate = nextRate;
    effects.rate(engineRate, engineId);
  }
}
export function feedback(
  kind:
    | 'coin'
    | 'flip'
    | 'crash'
    | 'crystal'
    | 'powerup'
    | 'shield'
    | 'nearMiss'
    | 'jump'
    | 'land'
    | 'slide'
    | 'speed'
    | 'menu'
    | 'reward',
): void {
  const audio: Record<typeof kind, string | undefined> = {
    coin: 'coin',
    flip: 'gravity',
    crash: 'crash',
    crystal: 'coin',
    powerup: 'shield',
    shield: 'shield',
    nearMiss: undefined,
    jump: 'jump',
    land: 'land',
    speed: 'boost',
    slide: undefined,
    menu: undefined,
    reward: undefined,
  };
  if (soundEnabled && (kind === 'menu' || kind === 'reward')) {
    const cue = worldSounds.play(kind);
    worldSounds.volume(kind === 'menu' ? 0.35 : 0.65, cue);
  }
  if (soundEnabled && kind === 'slide') {
    const cue = effects.play('land');
    effects.rate(1.55, cue);
    effects.volume(0.25, cue);
  }
  if (audio[kind]) play(audio[kind]!);
  if (!hapticsEnabled) return;
  const style =
    kind === 'crash'
      ? ImpactStyle.Heavy
      : kind === 'powerup' || kind === 'crystal'
        ? ImpactStyle.Medium
        : ImpactStyle.Light;
  if (
    [
      'crash',
      'coin',
      'crystal',
      'flip',
      'powerup',
      'shield',
      'jump',
      'land',
      'speed',
    ].includes(kind)
  )
    void Haptics.impact({ style }).catch(() => undefined);
}
