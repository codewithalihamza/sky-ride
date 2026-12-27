import * as THREE from 'three';
import { createSky, type SkyEnvironment } from '../environments/sky';
import { createRider } from '../entities/rider';
import type { RiderRig } from '../entities/rider';
import { createTrackSegment, type Segment } from '../procedural/track';
import { animateRider } from '../animations/motion';
import { updateCamera } from '../camera/follow';
import { createBursts, createTrail } from '../effects/particles';
import { LANE_SPACING, SEGMENT_LENGTH } from '../config/game';
import type { PowerUpTimers, Side, TrackItem } from '../types/game';
import { trackCenterAt, trackHeightAt } from '../procedural/path';
import { smooth } from '../utils/math';
import type { RiderAnimation } from '../animations/motion';
import { loadCharacterModel } from '../entities/model';
import type { MotionState } from '../gameplay/rules';
import type { GravityZone } from '../types/game';
import { TrackGenerator } from '../procedural/generator';
import { ObjectPool } from '../procedural/pool';
import { environmentConfig } from '../environments/config';

export class World {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 500);
  readonly segments: Segment[] = [];
  private readonly segmentPool = new ObjectPool<THREE.Group>(18);
  private generator = new TrackGenerator(0x5a17c0de);
  readonly rider: THREE.Group;
  private readonly rig: RiderRig;
  private readonly trail: (x: number, y: number, dt: number) => void;
  private readonly bursts: (
    x: number,
    y: number,
    z: number,
    color: number,
    dt: number,
  ) => void;
  private sky: SkyEnvironment;
  private environment = 0;
  previewMode: 'rider' | 'board' = 'rider';
  shieldActive = false;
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
  constructor(container: HTMLElement, boardIndex: number) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);
    this.sky = createSky(this.scene);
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
      new THREE.BoxGeometry(0.018, 0.018, 1),
      new THREE.MeshBasicMaterial({
        color: 0xb7fff8,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
      28,
    );
    this.speedLines.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.speedLines);
    this.landRing.rotation.x = -Math.PI / 2;
    this.landRing.visible = false;
    this.scene.add(this.landRing);
    this.scene.add(this.rider);
    void loadCharacterModel().then((loaded) => {
      if (!loaded) return;
      loaded.scene.scale.setScalar(1);
      loaded.scene.position.y = -0.02;
      this.rider.add(loaded.scene);
    });
    this.trail = createTrail(this.scene);
    this.bursts = createBursts(this.scene);
    this.camera.position.set(0, 4, 10);
    this.resize();
    window.addEventListener('resize', this.resize);
    this.reset();
  }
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
  setBoard(color: number): void {
    (this.rig.board.material as THREE.MeshStandardMaterial).color.setHex(color);
  }
  configure(character: number, environment: number, reduced: boolean): void {
    this.reducedMotion =
      reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.effectsEnabled = !this.reducedMotion;
    const selectedEnvironment = Math.max(
      0,
      Math.min(3, Math.floor(environment)),
    );
    if (selectedEnvironment !== this.environment) {
      this.sky.dispose();
      this.environment = selectedEnvironment;
      this.sky = createSky(this.scene, selectedEnvironment);
      this.sky.setMotion(this.effectsEnabled);
      this.reset();
    } else this.sky.setMotion(this.effectsEnabled);
    this.rider.traverse((object) => {
      if (
        object instanceof THREE.Mesh &&
        object.material instanceof THREE.MeshPhysicalMaterial &&
        object.material.clearcoat === 0.7
      )
        object.material.color.setHex(
          [0x151d2e, 0xc75116, 0x632ab1][character] ?? 0x151d2e,
        );
    });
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
    const active = this.segments.find(
      (segment) =>
        segment.gravityZone &&
        Math.abs(
          segment.group.position.z +
            (segment.gravityZone.start + segment.gravityZone.end) * 0.5,
        ) < 3.8,
    );
    const obstacles: TrackItem[] = [];
    for (const segment of this.segments)
      for (const item of segment.items) {
        const relativeZ = segment.group.position.z + item.data.z;
        if (
          item.data.kind === 'hazard' &&
          !item.data.hit &&
          item.data.side === (side === 1 ? -1 : 1) &&
          Math.abs(relativeZ) < 4
        )
          obstacles.push({ ...item.data, z: relativeZ });
      }
    const zone = active?.gravityZone;
    return {
      zone: zone
        ? {
            ...zone,
            start: distance - 1,
            end: distance + 4,
            safe: !obstacles.some((item) => item.lane === lane && item.z > 0),
          }
        : undefined,
      obstacles,
    };
  }
  reset(): void {
    for (const segment of this.segments) this.removeSegment(segment);
    this.segments.length = 0;
    this.generator = new TrackGenerator(0x5a17c0de);
    this.nextIndex = 0;
    this.elapsed = 0;
    this.rider.scale.setScalar(1);
    this.rider.position.set(0, trackHeightAt(0) - 0.05, 0);
    this.rider.rotation.set(0, 0, 0);
    for (let i = 0; i < 18; i++) this.addSegment();
  }
  private addSegment(): void {
    const previous = this.segments.at(-1);
    this.generator.setProgression(this.nextIndex / 700);
    const plan = this.generator.generate();
    this.nextIndex++;
    const segment = createTrackSegment(
      plan,
      this.segmentPool.acquire(() => new THREE.Group()),
      environmentConfig(this.environment).track,
    );
    if (previous)
      segment.group.position.z = previous.group.position.z - SEGMENT_LENGTH;
    this.segments.push(segment);
    this.scene.add(segment.group);
  }
  private removeSegment(segment: Segment): void {
    this.scene.remove(segment.group);
    segment.group.position.set(0, 0, 0);
    segment.group.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        if (Array.isArray(object.material))
          object.material.forEach((material) => material.dispose());
        else object.material.dispose();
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
    onItem: (item: TrackItem, nearMiss: boolean) => void,
  ): void {
    this.elapsed += dt;
    this.shieldActive = powerups.shield > 0;
    this.bursts(0, 0, 0, 0, dt);
    for (const segment of this.segments) {
      segment.group.position.z += speed * dt;
      segment.group.traverse((object) => {
        if (
          object instanceof THREE.Mesh &&
          typeof object.userData.baseY === 'number'
        )
          object.position.y =
            object.userData.baseY +
            Math.sin(this.elapsed * 2.4 + object.userData.motionPhase) * 0.32;
      });
      for (const item of segment.items) {
        if (item.data.hit) continue;
        const z = segment.group.position.z + item.data.z;
        item.mesh.rotation.y += dt * (item.data.kind === 'hazard' ? 1.7 : 2.3);
        if (item.data.obstacle === 'rotating-gate')
          item.mesh.rotation.z += dt * 1.8;
        if (item.data.obstacle === 'floating-rock')
          item.mesh.rotation.x += dt * 0.45;
        if (item.mesh.userData.sway)
          item.mesh.position.x =
            Math.sin(this.elapsed * 2.1 + item.data.z) * 0.18;
        const sameSide = item.data.side === side;
        const magnetized =
          powerups.magnet > 0 &&
          item.data.kind !== 'hazard' &&
          Math.abs(z) < 2.4 &&
          Math.abs(item.data.lane - lane) <= 1;
        if (
          sameSide &&
          item.data.kind !== 'hazard' &&
          (magnetized || (Math.abs(z) < 0.8 && item.data.lane === lane))
        ) {
          item.data.hit = true;
          item.mesh.visible = false;
          const position = item.mesh.getWorldPosition(new THREE.Vector3());
          this.bursts(
            position.x,
            position.y,
            position.z,
            item.data.kind === 'coin'
              ? 0
              : item.data.kind === 'crystal'
                ? 1
                : 2,
            -1,
          );
          onItem(item.data, false);
        } else if (
          item.data.kind === 'hazard' &&
          sameSide &&
          Math.abs(z) < 0.8
        ) {
          item.data.hit = true;
          item.mesh.visible = false;
          const position = item.mesh.getWorldPosition(new THREE.Vector3());
          this.bursts(position.x, position.y, position.z, 3, -1);
          onItem(
            item.data,
            item.data.lane !== lane && Math.abs(item.data.lane - lane) === 1,
          );
        }
      }
    }
    while (this.segments[0]?.group.position.z > SEGMENT_LENGTH * 3) {
      const old = this.segments.shift()!;
      this.removeSegment(old);
      this.addSegment();
    }
    const jump = motion.verticalPosition;
    const duck = motion.duckRemaining > 0;
    const targetY =
      trackHeightAt(distance) + (side === 1 ? -0.05 : -1.58) + side * jump;
    animateRider(
      this.rig,
      trackCenterAt(distance) + lane * LANE_SPACING,
      targetY,
      side,
      this.elapsed,
      dt,
      lane * LANE_SPACING + trackCenterAt(distance) - this.rider.position.x,
      duck ? 'ducking' : jump > 0.08 ? 'jumping' : action,
    );
    updateCamera(
      this.camera,
      this.rider.position.x,
      this.rider.position.y,
      dt,
      speed,
      this.elapsed,
    );
    const desiredRoll = side === 1 ? 0 : Math.PI;
    this.gravityRoll = this.reducedMotion
      ? desiredRoll
      : this.gravityRoll +
        (desiredRoll - this.gravityRoll) * (1 - Math.exp(-5 * dt));
    this.camera.rotateZ(this.gravityRoll);
    this.trail(this.rider.position.x, this.rider.position.y - side * 0.25, dt);
    if (this.landPulse > 0) this.landPulse = Math.max(0, this.landPulse - dt);
    this.landRing.visible = this.effectsEnabled && this.landPulse > 0;
    this.landRing.position.set(
      this.rider.position.x,
      trackHeightAt(distance) + 0.08,
      0,
    );
    this.landRing.scale.setScalar(1 + (0.3 - this.landPulse) * 3);
    if (this.ringPulse > 0) this.ringPulse = Math.max(0, this.ringPulse - dt);
    this.energyRing.visible =
      this.effectsEnabled && (this.shieldActive || this.ringPulse > 0);
    this.energyRing.position.copy(this.rider.position);
    this.energyRing.position.y += 1.35;
    this.energyRing.scale.setScalar(
      this.shieldActive ? 1 : 0.7 + (0.42 - this.ringPulse) * 2.2,
    );
    if (this.effectsEnabled && speed > 20) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 28; i++) {
        dummy.position.set(
          (((i * 17) % 23) - 11) * 0.7,
          (((i * 13) % 17) - 8) * 0.55,
          -3 - (i % 7) * 2,
        );
        dummy.scale.set(1, 1, 0.5 + (speed - 20) * 0.12);
        dummy.updateMatrix();
        this.speedLines.setMatrixAt(i, dummy.matrix);
      }
      this.speedLines.visible = true;
      this.speedLines.instanceMatrix.needsUpdate = true;
    } else this.speedLines.visible = false;
  }
  render(dt = 0, preview = false, distance = 0): void {
    this.resize();
    if (!this.reducedMotion || this.ambienceTime < this.practiceUntil)
      this.ambienceTime += dt;
    this.sky.update(this.ambienceTime, distance);
    if (preview) {
      animateRider(
        this.rig,
        0,
        trackHeightAt(0) - 0.05,
        1,
        this.ambienceTime,
        dt,
        0,
        this.ambienceTime < this.practiceUntil
          ? this.practiceAction
          : 'hoverboarding',
      );
      this.rig.group.position.y =
        0.1 + Math.sin(this.ambienceTime * 1.25) * 0.12;
      this.rig.group.rotation.y =
        Math.sin(this.ambienceTime * 0.32) * 0.36 + Math.PI / 2;
      this.rig.boardRoot.rotation.z = Math.sin(this.ambienceTime * 1.4) * 0.07;
      this.rig.leftArm.rotation.z =
        -0.42 + Math.sin(this.ambienceTime * 1.6) * 0.12;
      this.rig.rightArm.rotation.z =
        0.42 - Math.sin(this.ambienceTime * 1.6) * 0.12;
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
      if (!this.cinematic) {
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
    this.renderer.render(this.scene, this.camera);
  }
  destroy(): void {
    window.removeEventListener('resize', this.resize);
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
