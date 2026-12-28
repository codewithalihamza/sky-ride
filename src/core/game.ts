import { LEVELS, type RideCheckpoint } from '../gameplay/levels';
import { claimDailyGift } from '../storage/save';
import { resolveFrameRate } from '../config/controls';
import { App } from '@capacitor/app';
import { BOARD_COLORS, BOARD_COSTS } from '../config/game';
import { World } from '../engine/world';
import {
  loadSave,
  saveSave,
  resetSave,
  applyRun,
  claimDaily,
  claimAchievement,
  unlockItem,
  refreshChallenges,
  type SaveData,
} from '../storage/save';
import {
  configureFeedback,
  configureMusic,
  configureAmbient,
  startAudio,
  pauseAudio,
  resumeAudio,
  setGameplayAudio,
  feedback,
} from '../services/feedback';
import {
  RideVitals,
  nextLane,
  runScore,
  runSpeed,
  unlock,
  advanceMotion,
  createMotionState,
  requestDuck,
  requestJump,
  switchGravity,
  canSwitchGravity,
  FIXED_STEP,
  advancePowerUpsInPlace,
  collectPowerUp,
  consumeShield,
  createPowerUpTimers,
  scoreWithCombo,
} from '../gameplay/rules';
import { bindInput, type Action } from '../input/gestures';

import type {
  PowerUpTimers,
  Progress,
  RunStatus,
  Side,
  Snapshot,
  TrackItem,
} from '../types/game';
import { Screen } from '../ui/screen';
import { environmentConfig } from '../environments/config';
import type { RiderAnimation } from '../animations/motion';
import { PerformanceOverlay } from '../ui/performance';

export class Game {
  private readonly screen: Screen;
  private world!: World;
  private progress!: Progress;
  private save!: SaveData;
  private status: RunStatus = 'menu';
  private levelIndex: number | undefined;
  private checkpoint: RideCheckpoint | undefined;
  private retryOrigin?: RideCheckpoint;
  private lane = 0;
  private side: Side = 1;
  private distance = 0;
  private runCoins = 0;
  private lastTime = 0;
  private backgrounded = false;
  private animationRemaining = 0;
  private animation: RiderAnimation = 'idle';
  private vitals = new RideVitals();
  private motion = createMotionState();
  private powerups: PowerUpTimers = createPowerUpTimers();
  private bonusScore = 0;
  private combo = 1;
  private comboRemaining = 0;
  private accumulator = 0;
  private runCrystals = 0;
  private tutorialBusy = false;
  private speedBoostActive = false;
  private frameHandle: number | null = null;
  private hudTime = 0;
  private lastRendered = 0;
  private slowFrameTime = 0;
  private targetFps: 30 | 60 = 60;
  private performanceOverlay?: PerformanceOverlay;
  private readonly togglePerformanceOverlay = (event: KeyboardEvent): void => {
    if (event.code === 'F3' && import.meta.env.DEV) {
      event.preventDefault();
      this.performanceOverlay?.toggle();
    }
  };
  private readonly cinematicPreview = new URLSearchParams(
    window.location.search,
  ).has('preview');
  constructor(root: HTMLElement) {
    this.screen = new Screen(root);
  }
  async init(): Promise<void> {
    this.save = await loadSave();
    this.progress = {
      best: this.save.bestScore,
      coins: this.save.coins,
      board: this.save.selectedHoverboard,
      unlocked: this.save.unlockedHoverboards,
    };
    this.screen.profile = Object.assign(this.screen.profile, {
      ...this.save.settings,
      crystals: this.save.crystals,
      character: this.save.selectedCharacter,
      environment: this.save.selectedEnvironment,
      music: this.save.settings.music,
      sound: this.save.settings.sound,
      haptics: this.save.settings.haptics,
      reducedMotion: this.save.settings.reducedMotion,
      graphicsQuality: this.save.settings.graphicsQuality,
    });
    refreshChallenges(this.save);
    this.screen.saveData = this.save;
    this.screen.coinBalance = this.save.coins;
    this.screen.crystalBalance = this.save.crystals;
    this.world = new World(
      this.screen.worldElement,
      this.progress.board,
      this.save.selectedEnvironment,
      this.save.settings.graphicsQuality,
    );
    this.world.onContextChange = (available) => {
      if (!available) {
        this.backgrounded = true;
        this.stopFrame();
        this.pause();
      } else {
        this.backgrounded = document.hidden;
        this.lastTime = performance.now();
        this.scheduleFrame();
      }
      this.performanceOverlay?.update(performance.now(), 1 / 60, true);
    };
    if (import.meta.env.DEV) {
      this.performanceOverlay = new PerformanceOverlay(this.screen.root, () =>
        this.world.getPerformanceStats(),
      );
      (window as Window & { __skyRidePerf?: () => unknown }).__skyRidePerf =
        () => this.performanceOverlay?.getDiagnostics();
      window.addEventListener('keydown', this.togglePerformanceOverlay);
    }
    if (this.cinematicPreview) {
      this.screen.root.classList.add('cinematic-preview');
      this.screen.worldElement.addEventListener('click', () => {
        if (this.status === 'menu') this.start();
      });
    }
    this.screen.onChange = () => {
      const p = this.screen.profile;
      configureFeedback(p.sound, p.haptics);
      configureMusic(p.music);
      configureAmbient(
        environmentConfig(
          this.status === 'paused'
            ? (this.level?.environment ?? p.environment)
            : p.environment,
        ),
      );
      this.screen.saveData = this.save;
      this.screen.coinBalance = this.save.coins;
      this.screen.crystalBalance = this.save.crystals;
      this.save.settings = {
        ...this.save.settings,
        controlMode: p.controlMode,
        swipeSensitivity: p.swipeSensitivity,
        buttonOpacity: p.buttonOpacity,
        buttonSize: p.buttonSize,
        frameRate: p.frameRate,
        music: p.music,
        sound: p.sound,
        haptics: p.haptics,
        reducedMotion: p.reducedMotion,
        graphicsQuality: p.graphicsQuality,
      };
      this.save.selectedCharacter = p.character;
      this.save.selectedEnvironment = p.environment;
      this.persist();
      this.screen.applyControls();
      this.targetFps = resolveFrameRate(
        p.frameRate,
        navigator.hardwareConcurrency || 8,
        (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8,
      );
      this.slowFrameTime = 0;
      this.world.targetFrameMs = 1000 / this.targetFps;
      this.world.configure(
        p.character,
        this.status === 'paused'
          ? (this.level?.environment ?? p.environment)
          : p.environment,
        p.reducedMotion,
        p.graphicsQuality,
      );
      this.screen.root.classList.toggle('reduce-motion', p.reducedMotion);
    };
    this.screen.onChange();
    this.screen.onPreviewCharacter = (index) => this.world.setCharacter(index);
    this.screen.onPreviewBoard = (index) =>
      this.world.setBoard(BOARD_COLORS[index]);
    this.screen.onPreviewEnvironment = (index) =>
      this.world.configure(
        this.screen.profile.character,
        index,
        this.screen.profile.reducedMotion,
        this.screen.profile.graphicsQuality,
      );
    this.screen.onRotate = (amount) => {
      this.world.previewRotation += amount;
    };
    this.screen.onPage = (page) => {
      this.world.previewMode =
        page === 'boards'
          ? 'board'
          : page === 'environments'
            ? 'environment'
            : 'rider';
      if (page !== 'environments')
        this.world.configure(
          this.screen.profile.character,
          this.status === 'paused'
            ? (this.level?.environment ?? this.screen.profile.environment)
            : this.screen.profile.environment,
          this.screen.profile.reducedMotion,
          this.screen.profile.graphicsQuality,
        );
      if (page === 'tutorial') this.world.reset();
    };
    this.screen.onClaim = (id) => {
      if (
        id === 'gift'
          ? claimDailyGift(this.save)
          : id.startsWith('daily:')
            ? claimDaily(this.save, id.slice(6))
            : claimAchievement(this.save, id.replace(/^achievement:/, ''))
      ) {
        this.syncSave();
        this.persist();
      }
    };
    this.screen.onHome = () => {
      this.lastRendered = 0;
      this.status = 'menu';
      this.distance = 0;
      this.world.configure(
        this.screen.profile.character,
        this.screen.profile.environment,
        this.screen.profile.reducedMotion,
        this.screen.profile.graphicsQuality,
      );
      this.world.reset();
      this.screen.page = 'home';
      this.world.previewMode = 'rider';
      this.screen.update(this.snapshot());
    };
    this.screen.onReset = () => {
      void this.resetProgress();
    };
    this.screen.onBoost = () => {
      if (this.status === 'running' && this.vitals.boost(this.powerups))
        this.screen.vitals(this.vitals, this.powerups.speed);
    };
    this.screen.onFinish = () => {
      if (this.status !== 'continue') return;
      this.end('crashed');
    };
    this.screen.onRevive = () => {
      if (this.status !== 'continue' || !this.vitals.revive(this.save)) return;
      this.syncSave();
      this.persist();
      this.motion.lane = this.motion.lanePosition = this.lane = 0;
      this.motion.side = this.side = 1;
      this.motion.verticalVelocity =
        this.motion.verticalPosition =
        this.motion.duckRemaining =
          0;
      this.animation = 'hoverboarding';
      this.animationRemaining = 0;
      this.status = 'running';
      this.lastRendered = 0;
      this.accumulator = 0;
      this.screen.vitals(this.vitals, this.powerups.speed);
      this.screen.update(this.snapshot());
      resumeAudio();
      feedback('shield');
    };
    this.screen.onEnd = () => this.end();
    this.screen.onStart = () => this.start();
    this.screen.onLevel = (index) => {
      if (index <= this.save.completedLevels && LEVELS[index])
        this.start(index);
    };
    this.screen.onRetry = (resume) =>
      this.start(this.levelIndex, resume ? this.checkpoint : undefined);
    this.screen.onTutorialComplete = () => {
      this.save.tutorialCompleted = true;
      this.persist();
    };
    this.screen.onNavigate = () => feedback('menu');
    this.screen.onResume = () => {
      this.lastRendered = 0;
      if (this.status === 'over') this.status = 'menu';
      else this.status = 'running';
      resumeAudio();
      this.screen.update(this.snapshot());
    };
    this.screen.onPause = () => this.pause();
    this.screen.onGravity = () => this.handle('gravity');
    this.screen.onAction = (action) => this.handle(action);
    this.screen.onEquip = (kind, id) => {
      if (kind === 'characters') {
        if (!this.save.unlockedCharacters.includes(id)) return;
        this.save.selectedCharacter = id;
        this.screen.profile.character = id;
      } else {
        if (!this.save.unlockedEnvironments.includes(id)) return;
        this.save.selectedEnvironment = id;
        this.screen.profile.environment = id;
      }
      this.screen.onChange();
      this.screen.refresh();
    };
    this.screen.onUnlock = (kind, id, cost) => {
      if (!unlockItem(this.save, kind, id, cost)) return;
      this.syncSave();
      if (kind === 'characters') this.screen.profile.character = id;
      if (kind === 'environments') this.screen.profile.environment = id;
      this.persist();
      this.screen.refresh();
    };
    this.screen.onBoard = (index) => {
      if (
        !this.progress.unlocked.includes(index) &&
        !unlockItem(this.save, 'hoverboards', index, BOARD_COSTS[index] ?? 0)
      )
        return;
      if (this.progress.unlocked.includes(index))
        this.progress = { ...this.progress, board: index };
      else this.progress = unlock(this.progress, index);
      this.world.setBoard(BOARD_COLORS[this.progress.board]);
      this.save.selectedHoverboard = this.progress.board;
      this.syncSave();
      this.persist();
      this.screen.update(this.snapshot());
      this.screen.refresh();
    };
    void App.addListener('backButton', () => this.screen.back());
    bindInput(
      this.screen.worldElement,
      (action) => this.handle(action),
      () => ({
        ...this.screen.profile,
        enabled: this.status === 'running' || this.screen.page === 'tutorial',
      }),
    );
    document.addEventListener('visibilitychange', () => {
      this.backgrounded = document.hidden;
      if (document.hidden) {
        this.pause();
        this.lastTime = 0;
        this.stopFrame();
      } else {
        this.lastTime = performance.now();
        this.scheduleFrame();
      }
    });
    void App.addListener('appStateChange', ({ isActive }) => {
      this.backgrounded = !isActive || document.hidden;
      if (!isActive) {
        this.pause();
        this.lastTime = 0;
        this.stopFrame();
      } else {
        this.lastTime = performance.now();
        this.scheduleFrame();
      }
    });
    this.screen.update(this.snapshot());
    this.screen.ready();
    this.scheduleFrame();
  }
  private scheduleFrame(): void {
    if (
      !this.backgrounded &&
      this.world.contextAvailable &&
      this.frameHandle === null
    )
      this.frameHandle = requestAnimationFrame(this.frame);
  }
  private stopFrame(): void {
    if (this.frameHandle === null) return;
    cancelAnimationFrame(this.frameHandle);
    this.frameHandle = null;
  }
  private snapshot(): Snapshot {
    return {
      status: this.status,
      distance: this.distance,
      score:
        runScore(this.distance, this.runCoins) +
        this.motion.gravityBonus +
        this.bonusScore,
      runCoins: this.runCoins,
      lane: this.lane,
      side: this.side,
      speed: runSpeed(this.distance),
      progress: this.progress,
    };
  }
  private get level() {
    return this.levelIndex === undefined ? undefined : LEVELS[this.levelIndex];
  }
  private start(levelIndex?: number, checkpoint?: RideCheckpoint): void {
    this.levelIndex = levelIndex;
    this.checkpoint = checkpoint;
    this.retryOrigin = checkpoint;
    this.screen.levelIndex = levelIndex;
    this.screen.checkpointDistance = checkpoint?.distance ?? 0;
    this.screen.levelReward = undefined;
    this.screen.crashed = false;
    const environment =
      this.level?.environment ?? this.screen.profile.environment;
    this.world.configure(
      this.screen.profile.character,
      environment,
      this.screen.profile.reducedMotion,
      this.screen.profile.graphicsQuality,
    );
    configureAmbient(environmentConfig(environment));
    this.lastRendered = 0;
    this.screen.root.classList.remove('cinematic-preview');
    this.world.previewMode = 'rider';
    this.world.setBoard(BOARD_COLORS[this.progress.board]);
    this.world.showRider();
    const fromTutorial = this.screen.page === 'tutorial';
    this.screen.page = 'home';
    this.world.reset(
      levelIndex === undefined ? undefined : 0x5a17c0de + levelIndex,
      checkpoint?.distance,
      (levelIndex ?? 0) / 4,
      this.level?.distance,
    );
    this.status = 'running';
    if (
      !this.save.tutorialCompleted &&
      this.screen.profile.controlMode === 'swipe'
    ) {
      this.screen.showGestureGuide();
      this.save.tutorialCompleted = true;
      this.persist();
    }
    startAudio();
    if (fromTutorial) {
      this.save.tutorialCompleted = true;
      this.persist();
    }
    this.lane = 0;
    this.side = 1;
    this.animation = 'hoverboarding';
    this.animationRemaining = 0;
    this.distance = checkpoint?.distance ?? 0;
    this.runCoins = checkpoint?.coins ?? 0;
    this.runCrystals = checkpoint?.crystals ?? 0;
    this.vitals = new RideVitals();
    this.screen.vitals(this.vitals, 0);
    this.motion = createMotionState();
    this.motion.distance = this.distance;
    this.motion.gravityBonus = checkpoint?.gravityBonus ?? 0;
    this.powerups = createPowerUpTimers();
    this.bonusScore = checkpoint?.bonus ?? 0;
    this.speedBoostActive = false;
    this.hudTime = 0;
    this.screen.setPowerups(this.powerups, 1);
    this.screen.setGravityState(false, 0, 1);
    this.combo = 1;
    this.comboRemaining = 0;
    this.accumulator = 0;
    this.screen.update(this.snapshot());
  }
  private pause(): void {
    if (this.status === 'running') {
      this.status = 'paused';
      this.lastRendered = 0;
      pauseAudio();
      this.screen.update(this.snapshot());
    }
  }
  private handle(action: Action): void {
    if (action === 'pause') {
      this.screen.back();
      return;
    }
    if (this.screen.page === 'tutorial') {
      const expected: Action[] = ['left', 'right', 'jump', 'duck', 'gravity'];
      if (this.tutorialBusy || action !== expected[this.screen.tutorialStep])
        return;
      this.tutorialBusy = true;
      this.world.practice(action);
      window.setTimeout(() => {
        this.tutorialBusy = false;
        if (this.screen.page === 'tutorial') {
          this.screen.tutorialStep++;
          this.screen.refresh();
        }
      }, 650);
      return;
    }
    if (this.status !== 'running') return;
    if (action === 'gravity') {
      const { zone, obstacles } = this.world.getGravityWindow(
        this.distance,
        this.lane,
        this.side,
      );
      if (!switchGravity(this.motion, zone, obstacles)) return;
      this.side = this.motion.side;
      this.animation = 'gravity-switch';
      this.world.gravityBurst();
      feedback('flip');
      this.animationRemaining = 0.42;
      return;
    }
    if (action === 'left' || action === 'right') {
      this.motion.lane = nextLane(
        this.motion.lane,
        (action === 'left' ? -1 : 1) * this.side,
      );
      this.lane = this.motion.lane;
      this.animation = action === 'left' ? 'lean-left' : 'lean-right';
      this.animationRemaining = 0.32;
    } else if (action === 'jump') {
      if (requestJump(this.motion)) {
        this.animation = 'jumping';
        this.animationRemaining = 0;
        feedback('jump');
      }
    } else if (action === 'duck') {
      requestDuck(this.motion);
      feedback('slide');
      this.animation = 'ducking';
      this.animationRemaining = 0.65;
    }
    this.screen.update(this.snapshot());
  }
  private end(outcome: 'stopped' | 'crashed' | 'finished' = 'stopped'): void {
    if (
      this.status !== 'running' &&
      this.status !== 'paused' &&
      this.status !== 'continue'
    )
      return;
    this.status = 'over';
    this.screen.page = 'home';
    this.animation = outcome === 'finished' ? 'victory' : 'collision';
    this.animationRemaining = outcome === 'finished' ? 2.4 : 0;
    this.screen.crashed = outcome === 'crashed';
    const banked = outcome === 'crashed' ? this.checkpoint : undefined;
    if (banked) {
      this.runCoins = banked.coins;
      this.runCrystals = banked.crystals;
      this.bonusScore = banked.bonus;
      this.motion.gravityBonus = banked.gravityBonus;
    }
    if (outcome === 'finished' && this.level && this.levelIndex !== undefined) {
      const firstClear = this.levelIndex === this.save.completedLevels;
      const missionComplete = this.runCoins >= this.level.coins;
      const coins = firstClear
        ? this.level.reward
        : Math.floor(this.level.reward / 4);
      const crystals = Number(firstClear) + Number(missionComplete);
      if (firstClear) this.save.completedLevels++;
      this.save.coins += coins;
      this.save.crystals += crystals;
      this.screen.levelReward = { coins, crystals, missionComplete };
    }
    pauseAudio();
    const score =
      runScore(this.distance, this.runCoins) +
      this.motion.gravityBonus +
      this.bonusScore;
    this.screen.newRecord = score > this.progress.best;
    applyRun(
      this.save,
      (banked?.distance ?? this.distance) - (this.retryOrigin?.distance ?? 0),
      this.runCoins - (this.retryOrigin?.coins ?? 0),
      score,
      (this.motion.gravityBonus - (this.retryOrigin?.gravityBonus ?? 0)) / 40,
    );

    this.save.crystals += this.runCrystals - (this.retryOrigin?.crystals ?? 0);
    this.save.achievements['distance-1k'] ??= {
      progress: 0,
      unlocked: false,
      claimed: false,
    };
    this.screen.profile.runs = this.save.gamesPlayed;
    this.screen.profile.distance = this.save.totalDistance;
    this.screen.profile.coins = this.save.coins;
    this.screen.profile.scores = [...this.screen.profile.scores, score]
      .sort((a, b) => b - a)
      .slice(0, 5);
    this.screen.profile.claimed = this.save.claimedRewards;
    this.screen.saveData = this.save;
    this.syncSave();
    this.persist();
    if (outcome === 'finished') feedback('crystal');
    this.screen.update(this.snapshot());
  }
  private syncSave(): void {
    this.progress = {
      best: this.save.bestScore,
      coins: this.save.coins,
      board: this.save.selectedHoverboard,
      unlocked: this.save.unlockedHoverboards,
    };
    this.screen.profile.crystals = this.save.crystals;
    this.screen.saveData = this.save;
    this.screen.coinBalance = this.save.coins;
    this.screen.crystalBalance = this.save.crystals;
  }
  private persist(): void {
    void saveSave(this.save);
  }
  private async resetProgress(): Promise<void> {
    this.save = await resetSave();
    this.screen.profile.runs = 0;
    this.screen.profile.distance = 0;
    this.screen.profile.coins = 0;
    this.screen.profile.scores = [];
    this.screen.profile.claimed = [];
    this.syncSave();
    this.screen.profile.character = 0;
    this.screen.profile.environment = 0;
    this.screen.profile.music = true;
    this.screen.profile.sound = true;
    this.screen.profile.haptics = true;
    this.screen.profile.reducedMotion = false;
    Object.assign(this.screen.profile, this.save.settings);
    this.screen.page = 'home';
    this.screen.saveData = this.save;
    this.screen.coinBalance = 0;
    this.screen.crystalBalance = 0;
    this.screen.onChange();
    this.screen.update(this.snapshot());
    this.screen.refresh();
  }
  private readonly handleWorldItem = (
    item: TrackItem,
    nearMiss: boolean,
    collision = false,
  ): void => {
    if (this.status !== 'running') return;
    if (item.kind === 'crystal') this.runCrystals++;
    if (
      item.kind === 'coin' ||
      item.kind === 'crystal' ||
      item.kind === 'reward-box'
    ) {
      const value = item.value ?? 1;
      this.runCoins += value;
      this.bonusScore +=
        scoreWithCombo(
          value * 25,
          this.combo,
          this.powerups['double-score'] > 0,
        ) -
        value * 25;
      this.combo = Math.min(8, this.combo + 1);
      this.comboRemaining = 2.8;
      feedback(
        item.kind === 'reward-box'
          ? 'reward'
          : item.kind === 'crystal'
            ? 'crystal'
            : 'coin',
      );
    } else if (item.kind === 'powerup' && item.powerUp) {
      this.powerups = collectPowerUp(this.powerups, item.powerUp);
      feedback('powerup');
    } else if (item.kind === 'hazard') {
      if (collision) {
        if (this.vitals.immunity > 0) return;
        const shield = consumeShield(this.powerups);
        this.powerups = shield.timers;
        if (shield.blocked) {
          this.bonusScore += 100;
          feedback('shield');
        } else if (this.vitals.hit()) {
          this.animation = 'collision';
          this.animationRemaining = 0.32;
          this.screen.vitals(this.vitals, this.powerups.speed);
          if (!this.vitals.hearts) {
            if (this.vitals.revived) this.end('crashed');
            else {
              this.status = 'continue';
              pauseAudio();
              this.screen.update(this.snapshot());
            }
          }
          feedback('crash');
        }
      } else if (nearMiss) {
        this.bonusScore += scoreWithCombo(
          40,
          this.combo,
          this.powerups['double-score'] > 0,
        );
        this.combo = Math.min(8, this.combo + 1);
        this.comboRemaining = 2.8;
        feedback('nearMiss');
      }
    }
  };
  private readonly frame = (time: number): void => {
    this.frameHandle = null;
    const dt = Math.min((time - (this.lastTime || time)) / 1000, 0.05);
    this.lastTime = time;
    if (!this.backgrounded) {
      if (this.status === 'running') {
        if (this.screen.profile.frameRate === 'auto' && this.targetFps === 60) {
          this.slowFrameTime =
            dt > 0.024
              ? this.slowFrameTime + dt
              : Math.max(0, this.slowFrameTime - dt * 0.5);
          if (this.slowFrameTime > 3) {
            this.targetFps = 30;
            this.world.targetFrameMs = 1000 / 30;
          }
        }
        setGameplayAudio(true, this.motion.forwardSpeed);
        this.accumulator += Math.min(dt, 0.1);
        let steps = 0;
        while (
          this.status === 'running' &&
          this.accumulator >= FIXED_STEP &&
          steps < 6
        ) {
          if (this.animationRemaining > 0) {
            this.animationRemaining = Math.max(
              0,
              this.animationRemaining - FIXED_STEP,
            );
            if (this.animationRemaining === 0) this.animation = 'hoverboarding';
          }
          this.vitals.tick(FIXED_STEP);
          advancePowerUpsInPlace(this.powerups, FIXED_STEP);
          this.comboRemaining = Math.max(0, this.comboRemaining - FIXED_STEP);
          if (this.comboRemaining === 0) this.combo = 1;
          const wasAirborne = this.motion.verticalPosition > 0;
          advanceMotion(
            this.motion,
            FIXED_STEP,
            this.powerups.speed > 0 ? 1.35 : 1,
          );
          if (wasAirborne && this.motion.verticalPosition === 0) {
            this.animation =
              this.motion.duckRemaining > 0 ? 'ducking' : 'landing';
            this.animationRemaining = 0.16;
            this.world.landingBurst();
            feedback('land');
          }
          this.distance = this.motion.distance;
          this.lane = this.motion.lane;
          this.side = this.motion.side;
          this.world.step(
            FIXED_STEP,
            this.motion.forwardSpeed,
            this.lane,
            this.side,
            this.distance,
            this.animation,
            this.motion,
            this.powerups,
            this.vitals.immunity > 0,
            this.handleWorldItem,
          );
          if (this.status === 'running' && this.level) {
            const marker = this.level.distance / 2;
            if (this.distance >= this.level.distance) this.end('finished');
            else if (!this.checkpoint && this.distance >= marker) {
              this.checkpoint = {
                distance: marker,
                coins: this.runCoins,
                crystals: this.runCrystals,
                bonus: this.bonusScore,
                gravityBonus: this.motion.gravityBonus,
              };
              this.screen.checkpointDistance = marker;
              feedback('shield');
            }
          }
          const boostNow = this.powerups.speed > 0;
          if (boostNow && !this.speedBoostActive) feedback('speed');
          this.speedBoostActive = boostNow;
          this.accumulator -= FIXED_STEP;
          steps++;
        }

        this.hudTime += dt;
        if (this.hudTime >= 0.1) {
          this.hudTime %= 0.1;
          this.screen.vitals(this.vitals, this.powerups.speed);
          this.screen.update(this.snapshot());
          this.screen.setPowerups(this.powerups, this.combo);
          this.screen.minimap.draw(
            this.world.segments,
            this.distance,
            this.motion.lanePosition,
            this.side,
            this.screen.levelIndex === undefined
              ? undefined
              : LEVELS[this.screen.levelIndex]?.distance,
          );
          const { zone, obstacles } = this.world.getGravityWindow(
            this.distance,
            this.lane,
            this.side,
          );
          this.screen.setGravityState(
            canSwitchGravity(
              this.motion,
              zone,
              obstacles,
              this.lane,
              this.distance + 2,
            ),
            this.motion.gravityCooldown,
            this.side,
          );
        }
      }
      if (this.status !== 'running') setGameplayAudio(false, 0);
      const celebrating =
        this.status === 'over' &&
        this.animation === 'victory' &&
        this.animationRemaining > 0;
      if (celebrating) this.animationRemaining -= dt;
      if (
        this.status === 'running' ||
        celebrating ||
        (this.status === 'menu' &&
          ['home', 'characters', 'boards', 'environments', 'tutorial'].includes(
            this.screen.page,
          ))
      ) {
        const interval = 1000 / this.targetFps;
        if (time - this.lastRendered >= interval - 1) {
          this.world.render(
            Math.min((time - (this.lastRendered || time)) / 1000, 0.1),
            this.status === 'menu',
            this.distance,
            celebrating ? this.side : undefined,
          );
          this.performanceOverlay?.update(
            time,
            (time - (this.lastRendered || time)) / 1000,
          );
          this.lastRendered = time;
        }
      }
    }
    this.scheduleFrame();
  };
}
