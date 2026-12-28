import type { RideVitals } from '../gameplay/rules';
import { feedback } from '../services/feedback';
import { RIDERS } from '../config/riders';
import { Minimap } from './minimap';
import { LEVELS } from '../gameplay/levels';
import { localDate } from '../storage/save';
import appLogo from '../assets/sky-ride-logo.png';
import { DEFAULT_CONTROLS } from '../config/controls';
import {
  BOARD_COSTS,
  BOARD_NAMES,
  CHARACTER_COSTS,
  CHARACTER_NAMES as characters,
  ENVIRONMENT_COSTS,
} from '../config/game';
import type { PowerUpTimers, Snapshot } from '../types/game';
import { bindInput, type Action } from '../input/gestures';
import { freshProfile, type Profile } from '../storage/profile';
import { ENVIRONMENTS } from '../environments/config';
export type Page =
  | 'home'
  | 'levels'
  | 'characters'
  | 'boards'
  | 'environments'
  | 'settings'
  | 'achievements'
  | 'daily'
  | 'statistics'
  | 'tutorial';
const environments = ENVIRONMENTS.map((environment) => environment.name);
const ICONS: Record<string, string> = {
  settings:
    '<path d="M4 7h16M4 12h16M4 17h16"/><path d="M8 5v4m7 1v4m-5 1v4"/>',
  boards:
    '<path d="m3 14 12-8c3-2 7 0 5 3L9 18c-3 2-7 0-6-4Z"/><path d="m8 17 2 2m7-10 2 2"/>',
  characters:
    '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  daily:
    '<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v5m8-5v5M4 11h16m-11 5 2 2 4-4"/>',
  achievements:
    '<path d="M8 4h8v6a4 4 0 0 1-8 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 1h8"/>',
  statistics: '<path d="M4 20h16M7 17v-5m5 5V8m5 9V4"/>',
  tutorial: '<path d="M8 4v16M4 8l4-4 4 4m4 12V4m-4 12 4 4 4-4"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
};
function icon(id: string): string {
  return ICONS[id]
    ? `<svg class="button-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`
    : '';
}
const button = (id: string, label: string, primary = false): string =>
  `<button id="${id}" class="${primary ? 'primary' : 'secondary'}">${icon(id)}${label}</button>`;
export class Screen {
  readonly root: HTMLElement;
  private readonly panel: HTMLElement;
  private snapshot?: Snapshot;
  readonly minimap: Minimap;
  private lastStatus = '';
  page: Page = 'home';
  coinBalance = 0;
  crystalBalance = 0;
  profile: Profile = freshProfile();
  newRecord = false;
  crashed = false;
  levelIndex?: number;
  checkpointDistance = 0;
  levelReward?: { coins: number; crystals: number; missionComplete: boolean };
  onLevel: (index: number) => void = () => undefined;
  onRetry: (checkpoint: boolean) => void = () => undefined;
  tutorialStep = 0;
  private previewBoard = 0;
  private previewItem = 0;
  private unbindPractice?: () => void;
  private powerupMarkup = '';
  onPreviewCharacter: (index: number) => void = () => undefined;
  onPreviewBoard: (index: number) => void = () => undefined;
  onPreviewEnvironment: (index: number) => void = () => undefined;
  onNavigate: () => void = () => undefined;
  onStart = (): void => undefined;
  onResume = (): void => undefined;
  onPause = (): void => undefined;
  onHome = (): void => undefined;
  onBoost = (): void => undefined;
  onFinish = (): void => undefined;
  onRevive = (): void => undefined;
  vitals(v: RideVitals, speed: number) {
    const hearts = this.root.querySelector<HTMLElement>('#hearts')!;
    hearts.dataset.hp = String(v.hearts);
    hearts.setAttribute('aria-label', v.hearts + ' of 2 hearts');
    hearts.classList.toggle('protected', v.immunity > 0);
    const boost = this.root.querySelector<HTMLButtonElement>('#boost')!;
    boost.disabled = speed > 0 || v.recharge > 0;
    boost.classList.toggle('active', speed > 0);
    boost.style.setProperty(
      '--charge',
      (speed ? speed / 5 : 1 - Math.min(1, v.recharge / 10)) * 360 + 'deg',
    );
    boost.querySelector('small')!.textContent = speed
      ? speed.toFixed(1) + 's'
      : v.recharge
        ? Math.ceil(v.recharge) + 's'
        : '';
  }
  onEnd = (): void => undefined;
  onGravity = (): void => undefined;
  onAction: (action: Action) => void = () => undefined;
  onBoard: (index: number) => void = () => undefined;
  onChange: () => void = () => undefined;
  onPage: (page: Page) => void = () => undefined;
  onRotate: (amount: number) => void = () => undefined;
  onClaim: (id: string) => void = () => undefined;
  onReset: () => void = () => undefined;
  onTutorialComplete: () => void = () => undefined;
  onUnlock: (
    kind: 'characters' | 'hoverboards' | 'environments',
    id: number,
    cost: number,
  ) => void = () => undefined;
  onEquip: (kind: 'characters' | 'environments', id: number) => void = () =>
    undefined;
  saveData: import('../storage/save').SaveData | undefined;
  constructor(root: HTMLElement) {
    this.root = root;
    root.innerHTML = `<div class="game-frame"><div class="world" id="world"></div><div class="vignette"></div><div id="play-ui" hidden><div class="hud"><div><small>SCORE</small><strong id="score">0</strong></div><div><small>DISTANCE</small><strong id="distance">0 m</strong></div><div><small>COINS</small><strong id="coins">0</strong></div><button id="pause" aria-label="Pause game">${icon('pause')}</button><canvas id="minimap" width="108" height="120" role="img" aria-label="Upcoming track, pickups and hazards"></canvas></div><button id="boost" aria-label="Speed boost"><svg viewBox="0 0 32 36"><path fill="#fff48e" stroke="#ffae36" stroke-width="2" d="M15 2h13L18 15h9L6 34l6-15H5Z"/></svg><small></small></button><div class="flight-readouts"><div id="hearts" role="img"><i>&#9829;</i><i>&#9829;</i></div><div id="level-mission" hidden></div><div id="side" class="side-badge"></div><div id="powerups" class="powerup-hud"></div></div><div class="touch-actions"><button id="left" aria-label="Move left">&#8592;<small>LEFT</small></button><button id="right" aria-label="Move right">&#8594;<small>RIGHT</small></button><button id="jump" aria-label="Jump">↑<small>JUMP</small></button><button id="duck" aria-label="Duck">↓<small>DUCK</small></button><button id="gravity" aria-label="Switch gravity">⇅<small>GRAVITY</small></button></div><div class="bottom-hint">SWIPE TO STEER · ↑ JUMP · ↓ DUCK</div></div><section id="panel" class="panel"></section><div id="splash" role="status"><img class="splash-app-logo" src="${appLogo}" alt="Sky Ride" width="280" height="280"><p>RIDE THE SKY. DEFY GRAVITY.</p><div class="loading-track"></div><small>ENTERING CLOUD KINGDOM</small></div></div>`;
    this.minimap = new Minimap(
      root.querySelector<HTMLCanvasElement>('#minimap')!,
    );
    root.addEventListener('click', (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest(
          'button:not(:disabled):not(#boost):not(#jump):not(#duck):not(#gravity)',
        )
      )
        feedback('menu');
    });
    this.panel = root.querySelector('#panel')!;
    this.bind(
      '#boost',
      () => {
        root.querySelector<HTMLButtonElement>('#boost')!.blur();
        this.onBoost();
      },
      root,
    );
    this.bind('#pause', () => this.onPause(), root);
    this.bind('#left', () => this.onAction('left'), root);
    this.bind('#right', () => this.onAction('right'), root);
    this.bind('#jump', () => this.onAction('jump'), root);
    this.bind('#duck', () => this.onAction('duck'), root);
    this.bind('#gravity', () => this.onGravity(), root);
  }
  applyControls(): void {
    const p = this.profile;
    this.root.dataset.controls = p.controlMode;
    this.root.style.setProperty('--control-opacity', String(p.buttonOpacity));
    this.root.style.setProperty('--control-size', `${p.buttonSize}px`);
    this.root.querySelector<HTMLElement>('.touch-actions')!.hidden =
      p.controlMode !== 'buttons';
    const hint = this.root.querySelector<HTMLElement>('.bottom-hint')!;
    if (!hint.classList.contains('gesture-guide') || p.controlMode !== 'swipe')
      hint.hidden = true;
  }
  showGestureGuide(): void {
    const hint = this.root.querySelector<HTMLElement>('.bottom-hint')!;
    hint.textContent = 'SWIPE: STEER / JUMP / DUCK · DOUBLE TAP: GRAVITY';
    hint.classList.add('gesture-guide');
    hint.hidden = false;
    window.setTimeout(() => {
      hint.hidden = true;
      hint.classList.remove('gesture-guide');
    }, 6500);
  }
  ready(): void {
    window.setTimeout(() => this.root.querySelector('#splash')?.remove(), 900);
  }
  get worldElement(): HTMLElement {
    return this.root.querySelector('#world')!;
  }
  private bind(
    selector: string,
    handler: () => void,
    parent: HTMLElement = this.panel,
  ): void {
    parent.querySelector(selector)?.addEventListener('click', handler);
  }
  navigate(page: Page): void {
    this.onNavigate();
    this.page = page;
    this.previewBoard =
      this.page === 'boards'
        ? (this.saveData?.selectedHoverboard ??
          this.snapshot?.progress.board ??
          0)
        : (this.snapshot?.progress.board ?? 0);
    this.previewItem =
      page === 'environments'
        ? (this.saveData?.selectedEnvironment ?? 0)
        : page === 'characters'
          ? (this.saveData?.selectedCharacter ?? 0)
          : this.previewBoard;
    this.onPreviewBoard(this.previewBoard);
    if (page === 'environments') this.onPreviewEnvironment(this.previewItem);
    this.onPage(page);
    this.refresh();
    if (
      !this.profile.reducedMotion &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      this.panel.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 180, easing: 'ease-out' },
      );
    }
    this.panel
      .querySelector<HTMLElement>('h1, h2')
      ?.focus({ preventScroll: true });
  }
  back(): void {
    if (this.page !== 'home') {
      this.navigate('home');
      return;
    }
    if (this.snapshot?.status === 'running') this.onPause();
    else if (this.snapshot?.status === 'paused') this.onResume();
    else if (this.snapshot?.status === 'continue') this.onFinish();
    else if (this.snapshot?.status === 'over') this.onHome();
  }
  setGravityState(available: boolean, cooldown: number, side: number): void {
    const b = this.root.querySelector<HTMLButtonElement>('#gravity')!;
    b.disabled = !available;
    b.title = available
      ? 'Switch gravity'
      : cooldown > 0
        ? `Charging ${cooldown.toFixed(1)}s`
        : 'Available at glowing gravity gates';
    this.root.querySelector('#side')!.textContent = available
      ? '⇅ GRAVITY GATE READY'
      : side === 1
        ? '↑ SKY SURFACE'
        : '↓ UNDERSIDE';
  }
  setPowerups(timers: PowerUpTimers, combo: number): void {
    const markup =
      Object.entries(timers)
        .filter(([key, value]) => key !== 'speed' && value > 0)
        .map(
          ([key, value]) =>
            `<span>${key.toUpperCase()} ${key === 'shield' ? 'READY' : `${value.toFixed(0)}s`}</span>`,
        )
        .join('') + (combo > 1 ? `<span>×${combo} COMBO</span>` : '');
    if (markup !== this.powerupMarkup) {
      this.root.querySelector('#powerups')!.innerHTML = markup;
      this.powerupMarkup = markup;
    }
  }
  update(s: Snapshot): void {
    this.snapshot = s;
    if (s.status === 'running') {
      this.root
        .querySelector('#minimap')
        ?.setAttribute(
          'aria-label',
          `Upcoming track and hazards. Travelled ${Math.floor(s.distance)} metres.`,
        );
    }
    const level =
      this.levelIndex === undefined ? undefined : LEVELS[this.levelIndex];
    const mission = this.root.querySelector<HTMLElement>('#level-mission')!;
    mission.hidden = !level;
    if (level)
      mission.textContent = `${level.name} | ${Math.floor(s.distance)}/${level.distance} m | Bonus ${Math.min(s.runCoins, level.coins)}/${level.coins} coins${this.checkpointDistance ? ' | Checkpoint saved' : ''}`;
    this.applyControls();
    this.root.querySelector('#score')!.textContent = s.score.toLocaleString();
    this.root.querySelector('#distance')!.textContent =
      `${Math.floor(s.distance)} m`;
    const counter = this.root.querySelector('#coins')!;
    if (
      s.status === 'running' &&
      s.runCoins &&
      !counter.textContent?.endsWith(' ' + s.runCoins) &&
      !this.profile.reducedMotion
    )
      counter.animate([{ transform: 'scale(1.24)', color: '#fff' }, {}], 230);
    counter.textContent = `● ${s.runCoins}`;
    this.root.querySelector<HTMLElement>('#play-ui')!.hidden =
      s.status !== 'running';
    this.panel.hidden = s.status === 'running';
    if (s.status === this.lastStatus) return;
    this.lastStatus = s.status;
    if (s.status !== 'running') this.draw();
  }
  refresh(): void {
    if (this.snapshot) this.draw();
  }
  private draw(): void {
    this.unbindPractice?.();
    this.unbindPractice = undefined;
    const s = this.snapshot!;
    const p = this.profile;
    this.panel.className = `panel page-${this.page} status-${s.status}`;
    const header = (title: string) =>
      `<header>${button('back', '‹ Back')}<h2 tabindex="-1">${title}</h2><span class="crystals">◆ ${p.crystals}</span></header>`;
    const stats = (entries: [string, string | number][]) =>
      `<div class="stats-grid">${entries.map(([name, value]) => `<div><small>${name}</small><strong>${value}</strong></div>`).join('')}</div>`;
    if (s.status === 'continue') {
      this.panel.innerHTML = `<div class="modal"><p class="eyebrow">ONE REVIVAL PER RIDE</p><h2 tabindex="-1">CONTINUE?</h2><div class="final-score">${s.score.toLocaleString()}</div><p>${Math.floor(s.distance)} m &middot; ${s.runCoins} coins</p><p>Keep your ride with one heart and 3s protection.</p><p>Saved diamonds &#9670; ${this.crystalBalance}</p>${button('revive', 'Continue &nbsp; &#9670; 1', true)}${button('finish', 'End ride')}</div>`;
      this.panel.querySelector<HTMLButtonElement>('#revive')!.disabled =
        this.crystalBalance < 1;
    } else if (this.page === 'home' && s.status === 'paused') {
      this.panel.innerHTML = `<div class="modal"><p class="eyebrow">TAKE A BREATH</p><h2 tabindex="-1">PAUSED</h2><p>The sky can wait.</p>${button('resume', 'CONTINUE RIDE', true)}${button('settings', 'Settings')}${button('restart', 'Restart ride')}${button('end', 'End ride')}${button('home', 'Home')}</div>`;
    } else if (this.page === 'home' && s.status === 'over') {
      this.panel.innerHTML = `<div class="modal"><p class="eyebrow ${this.newRecord && !this.levelReward ? 'record' : ''}">${this.levelReward ? 'MISSION RESULTS' : this.crashed ? 'COLLISION' : this.newRecord ? 'NEW RECORD' : 'RIDE COMPLETE'}</p><h2 tabindex="-1">${this.levelReward ? 'LEVEL COMPLETE' : this.crashed ? 'RIDE ENDED' : 'SKY LEGEND'}</h2><div class="final-score">${s.score.toLocaleString()}</div>${stats(
        [
          ['BEST SCORE', s.progress.best],
          ['DISTANCE', `${Math.floor(s.distance)} m`],
          ['COINS EARNED', s.runCoins],
        ],
      )}${this.levelReward ? `<p>${this.levelReward.coins} reward coins, ${this.levelReward.crystals} crystals</p><p>${this.levelReward.missionComplete ? 'Bonus mission complete' : 'Bonus mission available on replay'}</p>` : ''}${this.crashed && this.checkpointDistance ? button('checkpoint', 'Retry from checkpoint', true) : ''}${this.levelReward && (this.levelIndex ?? 0) + 1 < LEVELS.length ? button('next-level', 'Next level', true) : ''}${button('restart', 'RIDE AGAIN', !this.levelReward)}${button('home', 'Home')}</div>`;
    } else if (this.page === 'home') {
      this.panel.innerHTML = `<div class="menu-top"><span class="balance">● ${this.coinBalance} <i>◆ ${this.crystalBalance}</i></span>${button('settings', 'Settings')}</div><div class="home-title"><p class="eyebrow">SKY HOVERBOARD ADVENTURE</p><h1 class="logo" tabindex="-1"><img class="menu-app-logo" src="${appLogo}" alt="" width="48" height="48">SKY <em>RIDE</em></h1><p>Ride the Sky. Defy Gravity.</p></div><div class="hero-space" aria-label="Animated rider and hoverboard preview"></div><div class="home-bottom"><p class="pilot-label">${characters[p.character]} <span> / ${BOARD_NAMES[s.progress.board]}</span></p>${button('start', 'PLAY · START RIDE', true)}${button('levels', 'Level mode')}${button('environments', `${environments[p.environment]} ›`)}<nav class="menu-grid">${button('boards', 'Garage')}${button('characters', 'Riders')}${button('daily', 'Daily challenges')}${button('achievements', 'Achievements')}${button('statistics', 'Statistics')}${button('tutorial', 'Tutorial')}</nav><p class="offline">OFFLINE ADVENTURE · BEST ${s.progress.best.toLocaleString()}</p></div>`;
    } else if (this.page === 'levels') {
      const completed = this.saveData?.completedLevels ?? 0;
      this.panel.innerHTML = `${header('LEVEL MODE')}<div class="content">${LEVELS.map(
        (level, index) =>
          `<article class="reward"><div><h3>${level.name}</h3><span>${environments[level.environment]}, ${level.distance} m</span></div><p>Bonus mission: earn ${level.coins} coins.</p><button data-level="${index}" ${index > completed ? 'disabled' : ''}>${index < completed ? 'Replay' : index === completed ? 'Start level' : 'Locked'}</button></article>`,
      ).join('')}</div>`;
      this.panel
        .querySelectorAll<HTMLButtonElement>('[data-level]')
        .forEach((entry) => {
          entry.onclick = () => this.onLevel(Number(entry.dataset.level));
        });
    } else if (
      this.page === 'characters' ||
      this.page === 'boards' ||
      this.page === 'environments'
    ) {
      const board = this.page === 'boards';
      const environment = this.page === 'environments';
      const kind = board
        ? 'hoverboards'
        : environment
          ? 'environments'
          : 'characters';
      const items = board
        ? BOARD_NAMES
        : environment
          ? environments
          : characters;
      const costs = board
        ? BOARD_COSTS
        : environment
          ? ENVIRONMENT_COSTS
          : CHARACTER_COSTS;
      const ownedIds = board
        ? (this.saveData?.unlockedHoverboards ?? s.progress.unlocked)
        : environment
          ? (this.saveData?.unlockedEnvironments ?? [0])
          : (this.saveData?.unlockedCharacters ?? [0]);
      const equippedId = board
        ? (this.saveData?.selectedHoverboard ?? s.progress.board)
        : environment
          ? (this.saveData?.selectedEnvironment ?? 0)
          : (this.saveData?.selectedCharacter ?? 0);
      this.panel.innerHTML = `${header(board ? 'HOVERBOARD GARAGE' : environment ? 'CHOOSE YOUR WORLD' : 'CHOOSE YOUR RIDER')}<div class="preview-stage" role="region" aria-label="Rotatable 3D preview" tabindex="0"><span>DRAG TO ROTATE · ← →</span></div><div class="selection-bottom"><div class="rotation">${button('rotate-left', '↶ Rotate left')}${button('rotate-right', 'Rotate right ↷')}</div><p class="eyebrow">${board ? 'SCULPTED FOR THE SKY' : environment ? 'FLIGHT ROUTES' : 'RIDER ROSTER'}</p><div class="choices">${(board
        ? items
        : items
      )
        .map((name, i) => {
          const selected = this.previewItem === i,
            owned = ownedIds.includes(i);
          return `<button data-choice="${i}" aria-pressed="${selected}"><strong>${name}</strong><small>${equippedId === i ? 'EQUIPPED' : owned ? 'OWNED - SELECT' : `UNLOCK - ${costs[i]} COINS`}</small></button>`;
        })
        .join(
          '',
        )}</div><p class="muted">${board ? `Coin balance: ${this.coinBalance} · Earn coins on your next ride.` : environment ? ENVIRONMENTS[this.previewItem]?.description : RIDERS[this.previewItem]?.bio}</p></div>`;
      const choices = this.panel.querySelector<HTMLElement>('.choices')!;
      const current = choices.querySelector<HTMLElement>(
        '[aria-pressed="true"]',
      );
      if (current)
        choices.scrollLeft =
          current.offsetLeft -
          choices.offsetLeft -
          (choices.clientWidth - current.offsetWidth) / 2;
      this.panel.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach(
        (b) =>
          (b.onclick = () => {
            const i = Number(b.dataset.choice);
            this.previewItem = i;
            if (board) {
              this.previewBoard = i;
              this.onPreviewBoard(i);
            } else if (environment) this.onPreviewEnvironment(i);
            else this.onPreviewCharacter(i);
            this.refresh();
          }),
      );
      {
        const equip = document.createElement('button');
        equip.className = 'primary';
        equip.id = 'equip-item';
        const index = this.previewItem;
        const selected = equippedId === index;
        const owned = ownedIds.includes(index);
        equip.disabled =
          selected || (!owned && this.coinBalance < costs[index]);
        equip.textContent = selected
          ? 'EQUIPPED'
          : owned
            ? 'EQUIP SELECTED'
            : `UNLOCK FOR ${costs[index]} COINS`;
        equip.onclick = () => {
          if (!owned) this.onUnlock(kind, index, costs[index]);
          else if (board) this.onBoard(index);
          else this.onEquip(kind as 'characters' | 'environments', index);
        };
        this.panel.querySelector('.selection-bottom')!.append(equip);
      }
      const stage = this.panel.querySelector<HTMLElement>('.preview-stage')!;
      let x: number | undefined;
      stage.onpointerdown = (e) => {
        x = e.clientX;
        stage.setPointerCapture(e.pointerId);
      };
      stage.onpointermove = (e) => {
        if (x !== undefined) {
          this.onRotate((e.clientX - x) * 0.012);
          x = e.clientX;
        }
      };
      stage.onpointerup = stage.onpointercancel = () => {
        x = undefined;
      };
      stage.onkeydown = (e) => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault();
          this.onRotate(e.key === 'ArrowLeft' ? -0.3 : 0.3);
        }
      };
      this.bind('#rotate-left', () => this.onRotate(-0.4));
      this.bind('#rotate-right', () => this.onRotate(0.4));
    } else if (this.page === 'settings') {
      this.panel.innerHTML = `${header('SETTINGS')}<div class="content"><p class="eyebrow">MAKE IT YOUR RIDE</p>${(['music', 'sound', 'reducedMotion'] as const).map((key) => `<button class="setting" role="switch" aria-checked="${p[key]}" data-setting="${key}"><span>${{ music: 'Background music', sound: 'Sound effects', haptics: 'Haptic feedback', reducedMotion: 'Reduced motion' }[key]}</span><b>${p[key] ? 'ON' : 'OFF'}</b></button>`).join('')}<p class="muted">Saved on this device. No account. No connection required.</p>${s.status === 'menu' ? button('tutorial', 'Open interactive tutorial') : ''}${button('reset-progress', 'Reset progress')}</div>`;
      const quality = document.createElement('label');
      quality.className = 'setting';
      quality.innerHTML = `<span>Graphics quality</span><select aria-label="Graphics quality" id="graphics-quality">${(['auto', 'low', 'medium', 'high'] as const).map((value) => `<option value="${value}" ${p.graphicsQuality === value ? 'selected' : ''}>${value === 'auto' ? 'Auto' : `${value[0]!.toUpperCase()}${value.slice(1)}`}</option>`).join('')}</select>`;
      this.panel.querySelector('.content .muted')?.before(quality);
      this.panel
        .querySelector<HTMLSelectElement>('#graphics-quality')
        ?.addEventListener('change', (event) => {
          p.graphicsQuality = (event.currentTarget as HTMLSelectElement)
            .value as Profile['graphicsQuality'];
          this.onChange();
          this.refresh();
        });
      const controls = document.createElement('section');
      controls.className = 'control-settings';
      const select = (
        id: string,
        label: string,
        values: string[],
        current: string,
      ) =>
        `<label class="setting"><span>${label}</span><select id="${id}" aria-label="${label}">${values.map((value) => `<option value="${value}" ${value === current ? 'selected' : ''}>${value[0]!.toUpperCase()}${value.slice(1)}</option>`).join('')}</select></label>`;
      controls.innerHTML = `<h3>CONTROLS</h3><button class="setting" role="switch" aria-checked="${p.haptics}" data-setting="haptics"><span>Vibration / haptic feedback</span><b>${p.haptics ? 'ON' : 'OFF'}</b></button>${select('controlMode', 'Control mode', ['swipe', 'buttons'], p.controlMode)}${p.controlMode === 'swipe' ? select('swipeSensitivity', 'Swipe sensitivity', ['low', 'medium', 'high'], p.swipeSensitivity) : `<label class="setting"><span>Button opacity</span><input id="buttonOpacity" aria-label="Button opacity" type="range" min="0.3" max="1" step="0.05" value="${p.buttonOpacity}"></label><label class="setting"><span>Button size</span><input id="buttonSize" aria-label="Button size" type="range" min="48" max="72" step="4" value="${p.buttonSize}"></label>`}<p class="muted">${p.controlMode === 'swipe' ? 'Swipe to steer, jump and duck. Double tap to switch gravity at gates.' : 'Use the five thumb controls. Gameplay gestures are disabled.'}</p>${button('reset-controls', 'Reset controls to default')}<h3>DISPLAY</h3>${select('frameRate', 'Frame rate', ['auto', '30', '60'], p.frameRate)}`;
      this.panel.querySelector('.content .muted')!.before(controls);
      controls.querySelectorAll<HTMLSelectElement>('select').forEach(
        (input) =>
          (input.onchange = () => {
            Object.assign(p, { [input.id]: input.value });
            this.onChange();
            this.refresh();
          }),
      );
      controls.querySelectorAll<HTMLInputElement>('input').forEach(
        (input) =>
          (input.oninput = () => {
            Object.assign(p, { [input.id]: Number(input.value) });
            this.onChange();
          }),
      );
      this.bind('#reset-controls', () => {
        const frameRate = p.frameRate;
        Object.assign(p, DEFAULT_CONTROLS, { frameRate });
        p.haptics = true;
        this.onChange();
        this.refresh();
      });
      this.panel.querySelectorAll<HTMLButtonElement>('[data-setting]').forEach(
        (b) =>
          (b.onclick = () => {
            const key = b.dataset.setting as
              'sound' | 'music' | 'haptics' | 'reducedMotion';
            p[key] = !p[key];
            this.onChange();
            this.refresh();
            this.panel
              .querySelector<HTMLButtonElement>(`[data-setting="${key}"]`)
              ?.focus();
          }),
      );
    } else if (this.page === 'daily' || this.page === 'achievements') {
      const daily = this.page === 'daily';
      const challenges = this.saveData?.dailyChallenges ?? [];
      const achievements = Object.entries(this.saveData?.achievements ?? {});
      const cards = daily
        ? challenges
            .map(
              (c) =>
                `<article class="reward"><div><h3>${c.kind.toUpperCase()} RUN</h3><span>? ${c.rewardCoins} ? ? ${c.rewardCrystals}</span></div><progress value="${Math.min(c.progress, c.target)}" max="${c.target}"></progress><small>${Math.floor(c.progress)} / ${c.target}</small><button data-claim="daily:${c.id}" ${c.progress < c.target || c.claimed ? 'disabled' : ''}>${c.claimed ? 'CLAIMED' : 'CLAIM REWARD'}</button></article>`,
            )
            .join('')
        : achievements
            .map(
              ([id, a]) =>
                `<article class="reward"><div><h3>${id.replaceAll('-', ' ').toUpperCase()}</h3><span>${a.unlocked ? 'ACHIEVED' : 'IN PROGRESS'}</span></div><progress value="${a.unlocked ? 1 : 0}" max="1"></progress><button data-claim="achievement:${id}" ${!a.unlocked || a.claimed ? 'disabled' : ''}>${a.claimed ? 'CLAIMED' : a.unlocked ? 'CLAIM ? 3 ?' : 'LOCKED'}</button></article>`,
            )
            .join('');
      this.panel.innerHTML = `${header(daily ? 'DAILY FLIGHTS' : 'ACHIEVEMENTS')}<div class="content"><p class="eyebrow">${daily ? (this.saveData?.dailyDate ?? 'LOCAL DAILY CHALLENGES') : 'COINS, DISTANCE, GRAVITY & SCORE'}</p>${daily ? `<article class="reward"><div><h3>DAILY GIFT</h3><span>15 coins and 1 crystal</span></div><button data-claim="gift" ${(this.saveData?.dailyGiftDate ?? '') >= localDate() ? 'disabled' : ''}>Claim daily gift</button></article>` : ''}${cards || '<p class="muted">Complete a flight to start earning rewards.</p>'}</div>`;
      this.panel.querySelectorAll<HTMLButtonElement>('[data-claim]').forEach(
        (b) =>
          (b.onclick = () => {
            this.onClaim(b.dataset.claim!);
            this.refresh();
          }),
      );
    } else if (this.page === 'statistics') {
      this.panel.innerHTML = `${header('FLIGHT LOG')}<div class="content">${stats(
        [
          ['BEST SCORE', s.progress.best],
          ['RIDES', this.saveData?.gamesPlayed ?? p.runs],
          [
            'TOTAL DISTANCE',
            `${Math.floor(this.saveData?.totalDistance ?? p.distance)} m`,
          ],
          ['COINS COLLECTED', this.saveData?.totalCoinsEarned ?? p.coins],
        ],
      )}<h3>PERSONAL HIGH SCORES</h3>${p.scores.length ? p.scores.map((v, i) => `<div class="leader-row"><span>0${i + 1}</span><strong>${v.toLocaleString()}</strong></div>`).join('') : '<p class="muted">Finish your first ride to set a score.</p>'}</div>`;
    } else {
      const instructions = [
        'Move left into the next lane',
        'Move right into the next lane',
        'Jump over a barrier',
        'Duck below an obstacle',
        'Switch to the underside at a gravity gate',
      ];
      const actions: Action[] = ['left', 'right', 'jump', 'duck', 'gravity'];
      this.panel.innerHTML = `${header('FLIGHT SCHOOL')}<div class="preview-stage tutorial-stage"></div><div class="selection-bottom"><p class="eyebrow">SAFE PRACTICE · ${Math.min(this.tutorialStep + 1, 5)} / 5</p><h3>${instructions[this.tutorialStep] ?? 'Ready to ride!'}</h3><p>${this.tutorialStep < 5 ? (p.controlMode === 'swipe' ? ['Swipe left on the rider preview.', 'Swipe right on the rider preview.', 'Swipe up on the rider preview.', 'Swipe down on the rider preview.', 'Double tap the rider preview.'][this.tutorialStep] + ' Or use the practice button.' : 'Use the practice button or your keyboard. Gameplay gestures are disabled.') : 'Swipe left/right to steer, up to jump, down to duck. Gravity activates at glowing gates.'}</p>${this.tutorialStep < 5 ? button('practice', ['← Move left', 'Move right →', '↑ Jump', '↓ Duck', '⇅ Switch gravity'][this.tutorialStep], true) : button('start', 'PLAY · START RIDE', true)}</div>`;
      this.unbindPractice = bindInput(
        this.panel.querySelector<HTMLElement>('.tutorial-stage')!,
        (action) => this.onAction(action),
        () => ({ ...p, enabled: this.page === 'tutorial', keyboard: false }),
      );
      this.bind('#practice', () => this.onAction(actions[this.tutorialStep]));
    }
    this.bind('#back', () => this.navigate('home'));
    this.bind('#reset-progress', () => {
      if (
        window.confirm(
          'Reset all Sky Ride progress, unlocks, achievements and settings? This cannot be undone.',
        )
      )
        this.onReset();
    });
    this.bind('#start', () => this.onStart());
    this.bind('#restart', () => this.onRetry(false));
    this.bind('#checkpoint', () => this.onRetry(true));
    this.bind('#next-level', () => this.onLevel((this.levelIndex ?? 0) + 1));
    this.bind('#resume', () => this.onResume());
    this.bind('#home', () => this.onHome());
    this.bind('#finish', () => this.onFinish());
    this.bind('#revive', () => this.onRevive());
    this.bind('#end', () => this.onEnd());
    for (const page of [
      'levels',
      'boards',
      'characters',
      'environments',
      'settings',
      'achievements',
      'daily',
      'statistics',
      'tutorial',
    ] as Page[])
      this.bind(`#${page}`, () => {
        if (page === 'tutorial') this.tutorialStep = 0;
        this.navigate(page);
      });
  }
}
