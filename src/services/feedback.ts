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
let soundEnabled = true,
  musicEnabled = true,
  hapticsEnabled = true,
  started = false,
  enginePlaying = false;
let ambientVolume = 0.23;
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
}
export function configureMusic(enabled: boolean): void {
  musicEnabled = enabled;
  if (enabled && started) {
    music.play();
    music.fade(0, ambientVolume, 650);
  } else {
    music.fade(music.volume(), 0, 300);
    window.setTimeout(() => {
      if (!musicEnabled) music.pause();
    }, 330);
  }
}
export function configureAmbient(config: EnvironmentConfig): void {
  ambientVolume = config.ambientAudio.volume;
  music.rate(config.ambientAudio.rate);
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
  enginePlaying = false;
}
export function setGameplayAudio(active: boolean, speed: number): void {
  void speed;
  if (!active || !soundEnabled) {
    if (enginePlaying) effects.stop();
    enginePlaying = false;
    return;
  }
  if (!enginePlaying) {
    effects.play('engine');
    enginePlaying = true;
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
    | 'speed'
    | 'menu',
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
    menu: undefined,
  };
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
    ].includes(kind)
  )
    void Haptics.impact({ style }).catch(() => undefined);
}
