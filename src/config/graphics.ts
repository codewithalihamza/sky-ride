export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';

export interface GraphicsPreset {
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  instanceRatio: number;
  activeSegments: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPreset> = {
  auto: {
    pixelRatio: 1.25,
    shadows: true,
    shadowMapSize: 512,
    instanceRatio: 0.72,
    activeSegments: 8,
  },
  low: {
    pixelRatio: 1,
    shadows: false,
    shadowMapSize: 256,
    instanceRatio: 0.45,
    activeSegments: 8,
  },
  medium: {
    pixelRatio: 1.25,
    shadows: true,
    shadowMapSize: 512,
    instanceRatio: 0.72,
    activeSegments: 12,
  },
  high: {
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
