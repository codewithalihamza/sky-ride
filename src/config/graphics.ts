export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';

export type EffectsTier = 0 | 1 | 2;

export interface GraphicsPreset {
  effects: EffectsTier;
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  instanceRatio: number;
  activeSegments: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPreset> = {
  auto: {
    effects: 1,
    pixelRatio: 1.25,
    shadows: true,
    shadowMapSize: 512,
    instanceRatio: 0.72,
    activeSegments: 8,
  },
  low: {
    effects: 0,
    pixelRatio: 1,
    shadows: false,
    shadowMapSize: 256,
    instanceRatio: 0.45,
    activeSegments: 8,
  },
  medium: {
    effects: 1,
    pixelRatio: 1.25,
    shadows: true,
    shadowMapSize: 512,
    instanceRatio: 0.72,
    activeSegments: 12,
  },
  high: {
    effects: 2,
    pixelRatio: 2,
    shadows: true,
    shadowMapSize: 1024,
    instanceRatio: 1,
    activeSegments: 16,
  },
};

export function qualityLabel(quality: GraphicsQuality): string {
  return quality === 'auto'
    ? 'Auto'
    : `${quality[0]!.toUpperCase()}${quality.slice(1)}`;
}
