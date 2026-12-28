import { collidesWithObstacle } from '../gameplay/rules';
import * as THREE from 'three';
import { createSky, type SkyEnvironment } from '../environments/sky';
import { createRider } from '../entities/rider';
import type { RiderRig } from '../entities/rider';
import { createTrackSegment, type Segment } from '../procedural/track';
import { animateRider } from '../animations/motion';
import { updateCamera } from '../camera/follow';
import {
  createBursts,
  createTrail,
  type BurstSystem,
  type TrailSystem,
} from '../effects/particles';
import { disposeTrackResources } from '../procedural/track';
import { LANE_SPACING, SEGMENT_LENGTH } from '../config/game';
import type { PowerUpTimers, Side, TrackItem } from '../types/game';
import { trackCenterAt, trackHeightAt } from '../procedural/path';
import { smooth } from '../utils/math';
import type { RiderAnimation } from '../animations/motion';
import { hasLocalCharacterModel, loadCharacterModel } from '../entities/model';
import type { MotionState } from '../gameplay/rules';
import type { GravityZone } from '../types/game';
import { TrackGenerator } from '../procedural/generator';
import { ObjectPool } from '../procedural/pool';
import { environmentConfig } from '../environments/config';
import { SurfaceMaps } from '../rendering/surfaces';
import { CinematicFinish } from '../rendering/finish';
import { RenderBudget } from '../rendering/budget';
import { createContactShadow } from '../rendering/lighting';
import {
  GRAPHICS_PRESETS,
  type EffectsTier,
  type GraphicsQuality,
} from '../config/graphics';

export class World {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 500);
  readonly segments: Segment[] = [];
  private readonly segmentPool = new ObjectPool<THREE.Group>(18);
  private generator = new TrackGenerator(0x5a17c0de);
  readonly rider: THREE.Group;
  private readonly rig: RiderRig;
  private readonly trail: TrailSystem;
  private readonly bursts: BurstSystem;
  private sky: SkyEnvironment;
  private environment = 0;
  private graphicsQuality: GraphicsQuality = 'auto';
  private segmentLimit = 14;
  private devicePixelRatio = 1;
  targetFrameMs = 1000 / 60;
  private readonly surfaces = new SurfaceMaps();
  private finish?: CinematicFinish;
  private readonly contact = createContactShadow();
  private budget = new RenderBudget(1);
  private effectsTier: EffectsTier = 1;
  private shadowFrames = 0;
  private readonly hdrAvailable: boolean;
  private readonly hiddenInstanceMatrix = new THREE.Matrix4().makeScale(
    0,
    0,
    0,
  );
  private readonly dirtyItemBatches = new Set<THREE.InstancedMesh>();
  private readonly speedLineDummy = new THREE.Object3D();
  private readonly gravityObstacles: TrackItem[] = [];
  private readonly gravityResult = {
    zone: undefined as GravityZone | undefined,
    obstacles: this.gravityObstacles,
  };
  private readonly gravityZoneResult: GravityZone = {
    start: 0,
    end: 0,
    upperLanes: [],
    safe: false,
    route: 'upper',
  };
  contextAvailable = true;
  onContextChange: (available: boolean) => void = () => undefined;
  previewMode: 'rider' | 'board' | 'environment' = 'rider';

  private effectsEnabled = true;
  private readonly energyRing: THREE.Mesh;
  private readonly speedLines: THREE.InstancedMesh;
  previewRotation = 0;
  private practiceAction: RiderAnimation = 'hoverboarding';
  private practiceUntil = 0;
  private readonly cinematic = new URLSearchParams(window.location.search).has(
    'preview',
  );
  private nextIndex = 0;
  private elapsed = 0;
  private ambienceTime = 0;
  private width = 0;
  private height = 0;
  private gravityRoll = 0;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    .matches;
  constructor(
    container: HTMLElement,
    boardIndex: number,
    environment = 0,
    quality: GraphicsQuality = 'auto',
  ) {
    this.environment = environment;
    this.graphicsQuality = quality;
    this.effectsTier = GRAPHICS_PRESETS[quality].effects;
    this.budget = new RenderBudget(this.effectsTier);
    this.surfaces.setDetail(this.effectsTier > 0);
    this.segmentLimit = GRAPHICS_PRESETS[quality].activeSegments;
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.hdrAvailable = this.renderer.extensions.has('EXT_color_buffer_float');
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.autoUpdate = false;
    this.devicePixelRatio = Math.max(1, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(this.pixelRatioForQuality(quality));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    container.appendChild(this.renderer.domElement);
    this.sky = createSky(this.scene, environment, this.surfaces);
    this.sky.setQuality(quality);
    this.applyEffects(this.effectsTier);
    this.scene.add(this.contact);
    const rider = createRider(boardIndex);
    this.rig = rider;
    this.rider = rider.group;
    this.rider.position.y = -0.05;
    this.energyRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.035, 8, 48),
      new THREE.MeshBasicMaterial({
        color: 0x54fff0,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    this.energyRing.visible = false;
    this.scene.add(this.energyRing);
    this.speedLines = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.026, 0.026, 1),
      new THREE.MeshBasicMaterial({
        color: 0xb7fff8,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
      28,
    );
    this.speedLines.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 28; i++) {
      this.speedLineDummy.position.set(
        (((i * 17) % 23) - 11) * 0.7,
        (((i * 13) % 17) - 8) * 0.55,
        -3 - (i % 7) * 2,
      );
      this.speedLineDummy.scale.set(1, 1, 0.5);
      this.speedLineDummy.updateMatrix();
      this.speedLines.setMatrixAt(i, this.speedLineDummy.matrix);
    }
    this.speedLines.instanceMatrix.needsUpdate = true;
    this.scene.add(this.speedLines);
    this.landRing.rotation.x = -Math.PI / 2;
    this.landRing.visible = false;
    this.scene.add(this.landRing);
    this.scene.add(this.rider);
    if (hasLocalCharacterModel()) {
      const idleWindow = window as Window & {
        requestIdleCallback?: (
          callback: () => void,
          options?: { timeout: number },
        ) => number;
      };
      const loadOptionalModel = (): void => {
        void loadCharacterModel().then((loaded) => {
          if (!loaded) return;
          loaded.scene.scale.setScalar(1);
          loaded.scene.position.y = -0.02;
          this.rider.add(loaded.scene);
        });
      };
      if (idleWindow.requestIdleCallback)
        idleWindow.requestIdleCallback(loadOptionalModel, { timeout: 2500 });
      else window.setTimeout(loadOptionalModel, 1200);
    }
    this.trail = createTrail(this.scene);
    this.bursts = createBursts(this.scene);
    this.trail.setQuality(GRAPHICS_PRESETS[quality].instanceRatio);
    this.bursts.setQuality(GRAPHICS_PRESETS[quality].instanceRatio);
    this.segmentLimit = GRAPHICS_PRESETS[quality].activeSegments;
    while (this.segments.length > this.segmentLimit) {
      const segment = this.segments.pop();
      if (segment) this.removeSegment(segment);
    }
    while (this.segments.length < this.segmentLimit) this.addSegment(0);
    this.camera.position.set(0, 4, 10);
    this.resize();
    window.addEventListener('resize', this.resize);
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLost,
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    );
    this.reset();
  }
  private pixelRatioForQuality(quality: GraphicsQuality): number {
    return Math.min(
      this.devicePixelRatio,
      quality === 'auto'
        ? Math.min(GRAPHICS_PRESETS.auto.pixelRatio, 1.5)
        : GRAPHICS_PRESETS[quality].pixelRatio,
    );
  }
  private configureShadows(quality: GraphicsQuality): void {
    const preset = GRAPHICS_PRESETS[quality];
    this.renderer.shadowMap.enabled = preset.shadows && this.effectsTier > 0;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.needsUpdate = this.renderer.shadowMap.enabled;
    const mapSize =
      this.effectsTier === 2
        ? preset.shadowMapSize
        : Math.min(512, preset.shadowMapSize);
    for (const object of this.scene.children)
      if (object instanceof THREE.DirectionalLight) {
        if (
          !object.shadow.mapSize.equals({
            x: mapSize,
            y: mapSize,
          })
        ) {
          object.shadow.map?.dispose();
          object.shadow.map = null;
        }
        object.shadow.mapSize.set(mapSize, mapSize);
        object.shadow.needsUpdate = true;
      }
  }
  private applyEffects(tier: EffectsTier): void {
    this.effectsTier = tier;
    this.surfaces.setDetail(tier > 0);
    this.sky.setOptionalEffects(this.hdrAvailable ? tier : Math.min(1, tier));
    this.configureShadows(this.graphicsQuality);
    // Drop HDR targets completely when using direct rendering.
    if (tier === 2 && this.hdrAvailable)
      this.finish ??= new CinematicFinish(this.renderer);
    else {
      this.finish?.dispose();
      this.finish = undefined;
    }
    const grade = environmentConfig(this.environment);
    const neutral = [1.04, 0.97, 1.06, 0.99, 1.035, 1.01, 1.045, 1.01];
    this.renderer.toneMappingExposure = neutral[grade.id] ?? 1.03;
    this.finish?.grade(
      grade.decorations === 'neon-city' ? 1.11 : 1.055,
      grade.decorations === 'frozen-heights' ? 1.0 : 1.025,
    );
  }
  private applyQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    const tier = GRAPHICS_PRESETS[quality].effects;
    this.budget = new RenderBudget(tier);
    this.applyEffects(tier);
    this.trail.setQuality(GRAPHICS_PRESETS[quality].instanceRatio);
    this.bursts.setQuality(GRAPHICS_PRESETS[quality].instanceRatio);
    this.sky.setQuality(quality);
    const ratio = this.pixelRatioForQuality(quality);
    if (Math.abs(this.renderer.getPixelRatio() - ratio) > 0.01) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(this.width, this.height, false);
    }
  }
  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault();
    this.contextAvailable = false;
    this.onContextChange(false);
  };
  private readonly handleContextRestored = (): void => {
    this.contextAvailable = true;
    this.renderer.resetState();
    this.applyQuality(this.graphicsQuality);
    this.onContextChange(true);
  };
  readonly resize = (): void => {
    const width =
      this.renderer.domElement.parentElement?.clientWidth || window.innerWidth;
    const height =
      this.renderer.domElement.parentElement?.clientHeight ||
      window.innerHeight;
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };
  getPerformanceStats(): {
    calls: number;
    triangles: number;
    objects: number;
    geometries: number;
    textures: number;
    pixelRatio: number;
    effects: string;
    contextAvailable: boolean;
  } {
    let objects = 0;
    this.scene.traverse((object) => {
      if (object.visible) objects++;
    });
    return {
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      objects,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      pixelRatio: this.renderer.getPixelRatio(),
      effects: this.finish
        ? this.environment === 2 || this.environment === 7
          ? 'HDR bloom + planar water'
          : 'HDR bloom'
        : this.effectsTier === 1
          ? 'PBR + atmosphere'
          : 'Base materials',
      contextAvailable: this.contextAvailable,
    };
  }
  private adaptResolution(dt: number): void {
    if (this.graphicsQuality === 'low') return;
    const selected = this.budget.update(dt, this.targetFrameMs / 1000);
    if (!selected) return;
    if (selected.tier !== this.effectsTier) this.applyEffects(selected.tier);
    const current = this.renderer.getPixelRatio();
    const max = this.pixelRatioForQuality(this.graphicsQuality);
    const next = Math.max(0.8, Math.min(max, current + selected.scaleStep));
    if (Math.abs(next - current) < 0.01) return;
    this.renderer.setPixelRatio(next);
    this.renderer.setSize(this.width, this.height, false);
  }
  setBoard(color: number): void {
    (this.rig.board.material as THREE.MeshStandardMaterial).color.setHex(color);
  }
  configure(
    character: number,
    environment: number,
    reduced: boolean,
    quality: GraphicsQuality = this.graphicsQuality,
  ): void {
    this.reducedMotion =
      reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.effectsEnabled = !this.reducedMotion;
    if (quality !== this.graphicsQuality) this.applyQuality(quality);
    const selectedEnvironment = Math.max(0, environmentConfig(environment).id);
    if (selectedEnvironment !== this.environment) {
      this.sky.dispose();
      this.environment = selectedEnvironment;
      this.sky = createSky(this.scene, selectedEnvironment, this.surfaces);
      this.sky.setMotion(this.effectsEnabled);
      this.sky.setQuality(this.graphicsQuality);
      this.applyEffects(this.effectsTier);
      this.reset();
    } else this.sky.setMotion(this.effectsEnabled);
    this.setCharacter(character);
  }
  setCharacter(character: number): void {
    this.rig.setDesign(character);
  }
  showRider(): void {
    for (const child of this.rider.children) child.visible = true;
  }
  practice(action: string): void {
    this.practiceAction =
      action === 'jump'
        ? 'jumping'
        : action === 'duck'
          ? 'ducking'
          : action === 'gravity'
            ? 'gravity-switch'
            : action === 'left'
              ? 'lean-left'
              : 'lean-right';
    this.practiceUntil = this.ambienceTime + 0.65;
  }
  landingBurst(): void {
    if (!this.effectsEnabled) return;
    this.bursts(this.rider.position.x, this.rider.position.y - 0.3, 0, 0, -1);
    this.landPulse = 0.3;
  }
  gravityBurst(): void {
    if (!this.effectsEnabled) return;
    this.bursts(this.rider.position.x, this.rider.position.y + 0.8, 0, 1, -1);
    this.ringPulse = 0.42;
  }
  private ringPulse = 0;
  private readonly landRing = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.34, 24),
    new THREE.MeshBasicMaterial({
      color: 0x71fff1,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  private landPulse = 0;
  getGravityWindow(
    distance: number,
    lane: number,
    side: Side,
  ): { zone?: GravityZone; obstacles: TrackItem[] } {
    const obstacles = this.gravityObstacles;
    obstacles.length = 0;
    let active: Segment | undefined;
    for (const segment of this.segments) {
      if (
        segment.gravityZone &&
        Math.abs(
          segment.group.position.z +
            (segment.gravityZone.start + segment.gravityZone.end) * 0.5,
        ) < 3.8
      )
        active = segment;
      for (const hazard of segment.gravityItems) {
        const relativeZ = segment.group.position.z + hazard.source.z;
        if (
          !hazard.source.hit &&
          hazard.source.side === (side === 1 ? -1 : 1) &&
          relativeZ > -4 &&
          relativeZ < 4
        ) {
          hazard.relative.z = relativeZ;
          hazard.relative.hit = hazard.source.hit;
          obstacles.push(hazard.relative);
        }
      }
    }
    const zone = active?.gravityZone;
    if (zone) {
      this.gravityZoneResult.start = distance - 1;
      this.gravityZoneResult.end = distance + 4;
      this.gravityZoneResult.upperLanes = zone.upperLanes;
      this.gravityZoneResult.route = zone.route;
      this.gravityZoneResult.safe = true;
      for (const obstacle of obstacles)
        if (obstacle.lane === lane && obstacle.z > 0)
          this.gravityZoneResult.safe = false;
      this.gravityResult.zone = this.gravityZoneResult;
    } else this.gravityResult.zone = undefined;
    return this.gravityResult;
  }
  reset(
    seed = 0x5a17c0de,
    distance = 0,
    difficulty = 0,
    finishDistance?: number,
  ): void {
    for (const segment of this.segments) this.removeSegment(segment);
    this.segments.length = 0;
    this.generator = new TrackGenerator(seed);
    this.levelDifficulty = difficulty;
    this.finishDistance = finishDistance;
    this.segmentLimit = GRAPHICS_PRESETS[this.graphicsQuality].activeSegments;
    this.nextIndex = Math.max(0, Math.floor(distance / SEGMENT_LENGTH) - 2);
    for (let i = 0; i < this.nextIndex; i++) {
      this.generator.setProgression(this.levelDifficulty + i / 700);
      this.generator.generate();
    }
    this.elapsed = 0;
    this.rider.scale.setScalar(1);
    this.gravityRoll = 0;
    this.rider.position.set(
      trackCenterAt(distance),
      trackHeightAt(distance) - 0.05,
      0,
    );
    this.rider.rotation.set(0, Math.PI, 0);
    for (let i = 0; i < this.segmentLimit; i++) this.addSegment(distance);
  }
  private levelDifficulty = 0;
  private finishDistance?: number;
  private addSegment(distance: number): void {
    this.generator.setProgression(this.levelDifficulty + this.nextIndex / 700);
    const plan = this.generator.generate();
    this.nextIndex++;
    const segment = createTrackSegment(
      plan,
      this.segmentPool.acquire(() => new THREE.Group()),
      environmentConfig(this.environment),
      this.finishDistance === plan.index * SEGMENT_LENGTH
        ? 'finish'
        : this.finishDistance === plan.index * SEGMENT_LENGTH * 2
          ? 'checkpoint'
          : undefined,
      this.surfaces,
    );
    segment.group.position.z = distance - plan.index * SEGMENT_LENGTH;
    this.segments.push(segment);
    this.scene.add(segment.group);
  }
  private removeSegment(segment: Segment): void {
    this.scene.remove(segment.group);
    segment.group.position.set(0, 0, 0);
    segment.group.traverse((object) => {
      if (object instanceof THREE.InstancedMesh) object.dispose();
      if (object instanceof THREE.Mesh) {
        if (!object.geometry.userData.sharedTrackGeometry)
          object.geometry.dispose();
      }
    });
    segment.group.clear();
    this.segmentPool.release(segment.group);
  }
  get trackSegmentCount(): number {
    return this.segments.length;
  }
  get pooledSegmentCount(): number {
    return this.segmentPool.size;
  }
  step(
    dt: number,
    speed: number,
    lane: number,
    side: Side,
    distance: number,
    action: RiderAnimation,
    motion: MotionState,
    powerups: PowerUpTimers,
    protectedRide: boolean,
    onItem: (item: TrackItem, nearMiss: boolean, collision?: boolean) => void,
  ): void {
    this.elapsed += dt;
    const shieldActive = protectedRide || powerups.shield > 0;
    this.bursts(0, 0, 0, 0, dt);
    for (const segment of this.segments) {
      segment.group.position.z = distance - segment.index * SEGMENT_LENGTH;
      if (segment.group.position.z < -30 || segment.group.position.z > 7.5)
        continue;
      for (const object of segment.movingMeshes)
        object.position.y =
          object.userData.baseY +
          Math.sin(this.elapsed * 2.4 + object.userData.motionPhase) * 0.32;
      for (const item of segment.items) {
        if (item.data.hit) continue;
        const z = segment.group.position.z + item.data.z;
        if (z < -24 || z > 1.5) continue;
        if (item.data.kind !== 'hazard') {
          item.mesh.rotation.y += dt * 2.3;
          item.mesh.updateMatrix();
          item.batch.setMatrixAt(item.instanceIndex, item.mesh.matrix);
          this.dirtyItemBatches.add(item.batch);
        }
        const sameSide = item.data.side === side;
        const magnetized =
          powerups.magnet > 0 &&
          item.data.kind !== 'hazard' &&
          Math.abs(z) < 2.4 &&
          Math.abs(item.data.lane - lane) <= 1;
        if (
          sameSide &&
          item.data.kind !== 'hazard' &&
          (magnetized ||
            (Math.abs(z) < 0.8 &&
              Math.abs(item.data.lane - motion.lanePosition) < 0.45))
        ) {
          item.data.hit = true;
          item.mesh.visible = false;
          item.batch.setMatrixAt(item.instanceIndex, this.hiddenInstanceMatrix);
          this.dirtyItemBatches.add(item.batch);
          const x = item.mesh.position.x;
          const y = item.mesh.position.y;
          const z = segment.group.position.z + item.data.z;
          this.bursts(
            x,
            y,
            z,
            item.data.kind === 'coin'
              ? 0
              : item.data.kind === 'crystal'
                ? 1
                : 2,
            -1,
          );
          onItem(item.data, false);
        } else if (item.data.kind === 'hazard' && sameSide) {
          const kind = item.data.obstacle;
          const gap = kind === 'bridge-gap';
          const depth = gap
            ? 1.4
            : kind === 'van' || kind === 'loader'
              ? 1.25
              : kind === 'boulder'
                ? 0.84
                : 0.55;
          const collision = collidesWithObstacle(
            z,
            item.data.lane,
            motion.lanePosition,
            motion.duckRemaining > 0,
            motion.verticalPosition > (gap ? 0.18 : 0.48),
            depth,
            item.data.obstacle,
          );
          if (!collision && z < depth) continue;
          item.data.hit = true;
          if (collision)
            this.bursts(item.mesh.position.x, item.mesh.position.y, z, 3, -1);
          onItem(
            item.data,
            !collision && Math.abs(item.data.lane - motion.lanePosition) < 1.12,
            collision,
          );
        }
      }
    }
    for (const batch of this.dirtyItemBatches)
      batch.instanceMatrix.needsUpdate = true;
    this.dirtyItemBatches.clear();
    while (this.segments[0]?.group.position.z > SEGMENT_LENGTH * 3) {
      const old = this.segments.shift()!;
      this.removeSegment(old);
      this.addSegment(distance);
    }
    const jump = motion.verticalPosition;
    const duck = motion.duckRemaining > 0;
    const targetY =
      trackHeightAt(distance) + (side === 1 ? -0.05 : -1.58) + side * jump;
    animateRider(
      this.rig,
      trackCenterAt(distance) + motion.lanePosition * LANE_SPACING,
      targetY,
      side,
      this.reducedMotion ? 0 : this.elapsed,
      dt,
      lane * LANE_SPACING + trackCenterAt(distance) - this.rider.position.x,
      duck ? 'ducking' : jump > 0.08 ? 'jumping' : action,
      powerups.speed > 0 && !this.reducedMotion,
    );
    updateCamera(
      this.camera,
      this.rider.position.x,
      trackHeightAt(distance) +
        (side === 1 ? -0.05 : -1.58) +
        side * jump * 0.22,
      dt,
      this.reducedMotion ? 14 : speed,
      side,
      trackCenterAt(distance + 23),
      THREE.MathUtils.clamp(
        trackHeightAt(distance + 20) - trackHeightAt(distance),
        -3,
        3,
      ),
    );
    const desiredRoll = side === 1 ? 0 : Math.PI;
    this.gravityRoll = this.reducedMotion
      ? desiredRoll
      : this.gravityRoll +
        (desiredRoll - this.gravityRoll) * (1 - Math.exp(-5 * dt));
    this.camera.rotateZ(this.gravityRoll);
    if (this.effectsEnabled)
      this.trail(
        this.rider.position.x,
        this.rider.position.y - side * 0.25,
        dt,
        powerups.speed > 0,
      );
    if (this.landPulse > 0) this.landPulse = Math.max(0, this.landPulse - dt);
    this.landRing.visible = this.effectsEnabled && this.landPulse > 0;
    this.landRing.position.set(
      this.rider.position.x,
      trackHeightAt(distance) - 0.935,
      0,
    );
    this.landRing.scale.setScalar(1 + (0.3 - this.landPulse) * 3);
    if (this.ringPulse > 0) this.ringPulse = Math.max(0, this.ringPulse - dt);
    this.energyRing.visible =
      this.effectsEnabled && (shieldActive || this.ringPulse > 0);
    this.energyRing.position.copy(this.rider.position);
    this.energyRing.position.y += side * 1.35;
    this.energyRing.scale.setScalar(
      shieldActive ? 1 : 0.7 + (0.42 - this.ringPulse) * 2.2,
    );
    if (
      this.graphicsQuality !== 'low' &&
      this.effectsEnabled &&
      !this.reducedMotion &&
      (speed > 20 || powerups.speed > 0)
    ) {
      this.speedLines.scale.z = 1 + Math.max(0, speed - 20) * 0.06;
      this.speedLines.position.z =
        powerups.speed > 0 ? (this.elapsed * 19) % 8 : 0;
      (this.speedLines.material as THREE.MeshBasicMaterial).opacity =
        powerups.speed > 0 ? 0.62 : 0.24;
      this.speedLines.visible = true;
    } else {
      this.speedLines.visible = false;
      this.speedLines.scale.z = 1;
    }
  }
  render(
    dt = 0,
    preview = false,
    distance = 0,
    celebrationSide?: number,
  ): void {
    this.resize();
    if (!this.contextAvailable) return;
    this.adaptResolution(dt);
    if (!this.reducedMotion || this.ambienceTime < this.practiceUntil)
      this.ambienceTime += dt;
    this.sky.update(this.ambienceTime, distance);
    if (celebrationSide !== undefined) {
      animateRider(
        this.rig,
        this.rider.position.x,
        trackHeightAt(distance) + (celebrationSide === 1 ? -0.05 : -1.58),
        celebrationSide,
        this.reducedMotion ? 0 : this.ambienceTime,
        dt,
        0,
        'victory',
      );
    }
    this.rig.stance.visible =
      !preview || this.cinematic || this.previewMode !== 'board';
    if (preview) {
      for (const child of this.rider.children)
        child.visible = this.previewMode !== 'environment';
      animateRider(
        this.rig,
        0,
        trackHeightAt(0) - 0.05,
        1,
        this.ambienceTime,
        dt,
        0,
        this.ambienceTime < this.practiceUntil ? this.practiceAction : 'idle',
      );
      this.rig.group.position.y =
        0.1 + Math.sin(this.ambienceTime * 1.25) * 0.12;
      this.rig.group.rotation.y =
        Math.sin(this.ambienceTime * 0.32) * 0.36 + Math.PI / 2;
      this.camera.position.x = smooth(
        this.camera.position.x,
        Math.sin(this.ambienceTime * 0.2) * 0.65,
        1.3,
        dt,
      );
      const portrait = this.camera.aspect < 0.7;
      this.camera.position.y = smooth(
        this.camera.position.y,
        portrait ? 8.4 : 7.4,
        1.3,
        dt,
      );
      this.camera.position.z = smooth(
        this.camera.position.z,
        portrait ? 23.5 : 18.0,
        1.3,
        dt,
      );
      this.camera.lookAt(0, 0.7, -22);
      if (this.previewMode === 'environment') {
        const sweep = Math.sin(
          this.previewRotation +
            (this.reducedMotion ? 0 : this.ambienceTime * 0.26),
        );
        this.camera.position.set(sweep * 5.4, 7.9, 13.5);
        this.camera.lookAt(sweep * 3, -0.15, -30);
      }
      if (!this.cinematic && this.previewMode !== 'environment') {
        for (const child of this.rider.children)
          child.visible =
            this.previewMode !== 'board' || child === this.rig.boardRoot;
        this.rider.rotation.y =
          this.previewRotation +
          (this.reducedMotion
            ? 0.25
            : Math.sin(this.ambienceTime * 0.3) * 0.2 + 0.25);
        this.camera.position.set(
          0,
          this.previewMode === 'board' ? 2.4 : 3.2,
          this.previewMode === 'board' ? 5.4 : 8.6,
        );
        this.camera.lookAt(0, this.previewMode === 'board' ? 0 : 1.6, 0);
        if (this.ambienceTime < this.practiceUntil) {
          if (this.practiceAction === 'gravity-switch')
            this.rider.rotation.z = Math.PI;
          if (this.practiceAction === 'jumping') this.rider.position.y += 0.7;
          if (this.practiceAction === 'ducking') this.rider.scale.y = 0.7;
          if (this.practiceAction === 'lean-left') this.rider.position.x = -1;
          if (this.practiceAction === 'lean-right') this.rider.position.x = 1;
        } else this.rider.scale.y = 1;
      }
    }
    const ground = trackHeightAt(distance);
    this.contact.visible =
      !preview &&
      this.camera.position.y > ground &&
      this.rider.position.y < ground + 1.45;
    if (this.contact.visible) {
      this.contact.position.set(this.rider.position.x, ground - 0.958, 0.14);
      this.contact.rotation.x =
        -Math.PI / 2 -
        Math.atan(
          (trackHeightAt(distance + 1) - trackHeightAt(distance - 1)) * 0.5,
        );
    }
    const shadowPeriod = this.effectsTier === 2 ? 2 : 3;
    if (
      this.renderer.shadowMap.enabled &&
      this.shadowFrames++ % shadowPeriod === 0
    )
      this.renderer.shadowMap.needsUpdate = true;
    this.renderer.info.reset();
    if (this.finish) this.finish.render(this.renderer, this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
  }
  destroy(): void {
    window.removeEventListener('resize', this.resize);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost,
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    );
    this.sky.dispose();
    for (const segment of this.segments) this.removeSegment(segment);
    this.segments.length = 0;
    this.trail.dispose();
    this.bursts.dispose();
    disposeTrackResources();
    this.finish?.dispose();
    this.surfaces.dispose();
    this.contact.geometry.dispose();
    (this.contact.material as THREE.Material).dispose();
    const riderGeometries = new Set<THREE.BufferGeometry>();
    const riderMaterials = new Set<THREE.Material>();
    this.rider.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      riderGeometries.add(object.geometry);
      for (const material of Array.isArray(object.material)
        ? object.material
        : [object.material])
        riderMaterials.add(material);
    });
    for (const geometry of riderGeometries) geometry.dispose();
    for (const material of riderMaterials) material.dispose();
    this.renderer.dispose();
    this.landRing.geometry.dispose();
    (this.landRing.material as THREE.Material).dispose();
    this.energyRing.geometry.dispose();
    (this.energyRing.material as THREE.Material).dispose();
    this.speedLines.geometry.dispose();
    (this.speedLines.material as THREE.Material).dispose();
    this.renderer.domElement.remove();
  }
}
