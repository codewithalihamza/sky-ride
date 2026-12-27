import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Howl } from 'howler';

function tone(frequency: number): string {
  const sampleRate = 11025;
  const count = 2205;
  const bytes = new Uint8Array(44 + count * 2);
  const view = new DataView(bytes.buffer);
  for (const [offset, value] of [
    [0, 'RIFF'],
    [8, 'WAVE'],
    [12, 'fmt '],
    [36, 'data'],
  ] as const)
    for (let i = 0; i < value.length; i++)
      bytes[offset + i] = value.charCodeAt(i);
  view.setUint32(4, 36 + count * 2, true);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++)
    view.setInt16(
      44 + i * 2,
      Math.sin((i * frequency * Math.PI * 2) / sampleRate) *
        Math.exp(-i / 620) *
        10000,
      true,
    );
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:audio/wav;base64,${btoa(binary)}`;
}
const coin = new Howl({ src: [tone(880)], volume: 0.22 });
const flip = new Howl({ src: [tone(420)], volume: 0.18 });
const crash = new Howl({ src: [tone(110)], volume: 0.36 });
const reward = new Howl({ src: [tone(1120)], volume: 0.24 });
const impact = new Howl({ src: [tone(240)], volume: 0.2 });
let soundEnabled = true;
let hapticsEnabled = true;
export function configureFeedback(sound: boolean, haptics: boolean): void {
  soundEnabled = sound;
  hapticsEnabled = haptics;
}
export function feedback(
  kind:
    'coin' | 'flip' | 'crash' | 'crystal' | 'powerup' | 'shield' | 'nearMiss',
): void {
  const sound =
    kind === 'coin'
      ? coin
      : kind === 'flip'
        ? flip
        : kind === 'crash'
          ? crash
          : kind === 'nearMiss'
            ? impact
            : reward;
  if (soundEnabled) sound.play();
  if (hapticsEnabled)
    void Haptics.impact({
      style:
        kind === 'crash'
          ? ImpactStyle.Heavy
          : kind === 'powerup' || kind === 'crystal'
            ? ImpactStyle.Medium
            : ImpactStyle.Light,
    }).catch(() => undefined);
}
