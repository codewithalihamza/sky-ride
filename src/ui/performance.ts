export interface PerformanceStats {
  calls: number;
  triangles: number;
  objects: number;
  geometries: number;
  textures: number;
  pixelRatio: number;
  effects: string;
  contextAvailable: boolean;
}

interface ExtendedPerformance extends Performance {
  memory?: {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  };
}
interface ExtendedNavigator extends Navigator {
  deviceMemory?: number;
}

export class PerformanceOverlay {
  readonly element = document.createElement('output');
  private visible: boolean;
  private frames = 0;
  private frameSeconds = 0;
  private lastUpdate = 0;
  private readonly samples: {
    fps: number;
    frameMs: number;
    geometries: number;
    heapMb?: number;
  }[] = [];

  constructor(
    host: HTMLElement,
    private readonly readStats: () => PerformanceStats,
  ) {
    this.element.className = 'performance-overlay';
    this.element.setAttribute('aria-label', 'Development performance metrics');
    this.visible = new URLSearchParams(window.location.search).has('perf');
    this.element.hidden = !this.visible;
    host.appendChild(this.element);
  }

  toggle(): void {
    this.visible = !this.visible;
    this.element.hidden = !this.visible;
  }

  update(time: number, frameSeconds: number, force = false): void {
    if (!this.visible || frameSeconds <= 0) return;
    this.frames++;
    this.frameSeconds += frameSeconds;
    if (!force && time - this.lastUpdate < 500) return;
    const stats = this.readStats();
    const memory = (performance as ExtendedPerformance).memory;
    const fps = this.frameSeconds > 0 ? this.frames / this.frameSeconds : 0;
    const milliseconds = this.frames
      ? (this.frameSeconds / this.frames) * 1000
      : 0;
    const heap = memory
      ? `${(memory.usedJSHeapSize / 1048576).toFixed(0)} / ${(memory.jsHeapSizeLimit / 1048576).toFixed(0)} MB`
      : `${(navigator as ExtendedNavigator).deviceMemory ?? 'unavailable'} GB device RAM`;
    this.samples.push({
      fps,
      frameMs: milliseconds,
      geometries: stats.geometries,
      ...(memory ? { heapMb: memory.usedJSHeapSize / 1048576 } : {}),
    });
    if (this.samples.length > 120) this.samples.shift();
    this.element.textContent = [
      `SKY RIDE DEV  ${stats.contextAvailable ? 'WEBGL OK' : 'WEBGL LOST'}`,
      `${fps.toFixed(0)} FPS  ${milliseconds.toFixed(1)} ms`,
      `${stats.calls} draw calls  ${stats.triangles.toLocaleString()} tris`,
      `${stats.objects} objects  ${stats.geometries} geometries  ${stats.textures} textures`,
      `DPR ${stats.pixelRatio.toFixed(2)}  JS heap ${heap}`,
      stats.effects,
    ].join('\n');
    this.frames = 0;
    this.frameSeconds = 0;
    this.lastUpdate = time;
  }

  getDiagnostics(): {
    samples: number;
    minFps: number;
    averageFps: number;
    maxFrameMs: number;
    geometryDrift: number;
    heapDriftMb?: number;
  } {
    const first = this.samples[0];
    const last = this.samples.at(-1);
    return {
      samples: this.samples.length,
      minFps: this.samples.length
        ? Math.min(...this.samples.map((sample) => sample.fps))
        : 0,
      averageFps: this.samples.length
        ? this.samples.reduce((sum, sample) => sum + sample.fps, 0) /
          this.samples.length
        : 0,
      maxFrameMs: this.samples.length
        ? Math.max(...this.samples.map((sample) => sample.frameMs))
        : 0,
      geometryDrift: first && last ? last.geometries - first.geometries : 0,
      ...(first?.heapMb !== undefined && last?.heapMb !== undefined
        ? { heapDriftMb: last.heapMb - first.heapMb }
        : {}),
    };
  }

  dispose(): void {
    this.element.remove();
  }
}
