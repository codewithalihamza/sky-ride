export interface ControlSettings {
  controlMode: 'swipe' | 'buttons';
  swipeSensitivity: 'low' | 'medium' | 'high';
  buttonOpacity: number;
  buttonSize: number;
  frameRate: 'auto' | '30' | '60';
}
export const DEFAULT_CONTROLS: ControlSettings = {
  controlMode: 'swipe',
  swipeSensitivity: 'medium',
  buttonOpacity: 0.7,
  buttonSize: 56,
  frameRate: 'auto',
};
export function normalizeControls(
  raw: Partial<Record<keyof ControlSettings, unknown>>,
): ControlSettings {
  return {
    controlMode: raw.controlMode === 'buttons' ? 'buttons' : 'swipe',
    swipeSensitivity:
      raw.swipeSensitivity === 'low' || raw.swipeSensitivity === 'high'
        ? raw.swipeSensitivity
        : 'medium',
    buttonOpacity:
      typeof raw.buttonOpacity === 'number' &&
      Number.isFinite(raw.buttonOpacity)
        ? Math.max(0.3, Math.min(1, raw.buttonOpacity))
        : 0.7,
    buttonSize:
      typeof raw.buttonSize === 'number' && Number.isFinite(raw.buttonSize)
        ? Math.max(48, Math.min(72, raw.buttonSize))
        : 56,
    frameRate:
      raw.frameRate === '30' || raw.frameRate === '60' ? raw.frameRate : 'auto',
  };
}

export function resolveFrameRate(
  setting: ControlSettings['frameRate'],
  cores = 8,
  memoryGb = 8,
): 30 | 60 {
  if (setting === '30') return 30;
  if (setting === '60') return 60;
  return cores <= 4 || memoryGb <= 2 ? 30 : 60;
}
