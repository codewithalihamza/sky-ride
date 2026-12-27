import {
  BOARD_COSTS,
  BOARD_NAMES,
  CHARACTER_COSTS,
  ENVIRONMENT_COSTS,
} from '../config/game';
import type { PowerUpTimers, Snapshot } from '../types/game';
import type { Action } from '../input/gestures';
import { freshProfile, type Profile } from '../storage/profile';
import { ENVIRONMENTS } from '../environments/config';
export type Page =
  | 'home'
  | 'characters'
  | 'boards'
  | 'environments'
  | 'settings'
  | 'achievements'
  | 'daily'
  | 'statistics'
  | 'tutorial';
const characters = ['Zephyr', 'Zephyr · Solar', 'Zephyr · Violet'];
const environments = ENVIRONMENTS.map((environment) => environment.name);
const button = (id: string, label: string, primary = false): string =>
  `<button id="${id}" class="${primary ? 'primary' : 'secondary'}">${label}</button>`;
export class Screen {
  readonly root: HTMLElement;
  private readonly panel: HTMLElement;
  private snapshot?: Snapshot;
  private lastStatus = '';
  page: Page = 'home';
  coinBalance = 0;
  crystalBalance = 0;
  profile: Profile = freshProfile();
  newRecord = false;
  tutorialStep = 0;
  private previewBoard = 0;
  private previewItem = 0;
  private powerupMarkup = '';
  onPreviewBoard: (index: number) => void = () => undefined;
  onPreviewEnvironment: (index: number) => void = () => undefined;
  onNavigate: () => void = () => undefined;
  onStart = (): void => undefined;
  onResume = (): void => undefined;
  onPause = (): void => undefined;
  onHome = (): void => undefined;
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
    root.innerHTML = `<div class="game-frame"><div class="world" id="world"></div><div class="vignette"></div><div id="play-ui" hidden><div class="hud"><div><small>SCORE</small><strong id="score">0</strong></div><div><small>DISTANCE</small><strong id="distance">0 m</strong></div><div><small>COINS</small><strong id="coins">0</strong></div><button id="pause" aria-label="Pause game">Ⅱ</button></div><div id="powerups" class="powerup-hud"></div><div id="side" class="side-badge"></div><div class="touch-actions"><button id="jump" aria-label="Jump">↑<small>JUMP</small></button><button id="duck" aria-label="Duck">↓<small>DUCK</small></button><button id="gravity" aria-label="Switch gravity">⇅<small>GRAVITY</small></button></div><div class="bottom-hint">SWIPE TO STEER · ↑ JUMP · ↓ DUCK</div></div><section id="panel" class="panel"></section><div id="splash" role="status"><div class="logo">SKY<br><em>RIDE</em></div><p>RIDE THE SKY. DEFY GRAVITY.</p><div class="loading-track"></div><small>ENTERING CLOUD KINGDOM</small></div></div>`;
    this.panel = root.querySelector('#panel')!;
    this.bind('#pause', () => this.onPause(), root);
    this.bind('#jump', () => this.onAction('jump'), root);
    this.bind('#duck', () => this.onAction('duck'), root);
    this.bind('#gravity', () => this.onGravity(), root);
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
        .filter(([, value]) => value > 0)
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
    this.root.querySelector('#score')!.textContent = s.score.toLocaleString();
    this.root.querySelector('#distance')!.textContent =
      `${Math.floor(s.distance)} m`;
    this.root.querySelector('#coins')!.textContent = `● ${s.runCoins}`;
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
    const s = this.snapshot!;
    const p = this.profile;
    this.panel.className = `panel page-${this.page} status-${s.status}`;
    const header = (title: string) =>
      `<header>${button('back', '‹ Back')}<h2 tabindex="-1">${title}</h2><span class="crystals">◆ ${p.crystals}</span></header>`;
    const stats = (entries: [string, string | number][]) =>
      `<div class="stats-grid">${entries.map(([name, value]) => `<div><small>${name}</small><strong>${value}</strong></div>`).join('')}</div>`;
    if (this.page === 'home' && s.status === 'paused') {
      this.panel.innerHTML = `<div class="modal"><p class="eyebrow">TAKE A BREATH</p><h2 tabindex="-1">PAUSED</h2><p>The sky can wait.</p>${button('resume', 'CONTINUE RIDE', true)}${button('settings', 'Settings')}${button('restart', 'Restart ride')}${button('end', 'End ride')}${button('home', 'Home')}</div>`;
    } else if (this.page === 'home' && s.status === 'over') {
      this.panel.innerHTML = `<div class="modal"><p class="eyebrow ${this.newRecord ? 'record' : ''}">${this.newRecord ? '★ NEW RECORD ★' : 'RIDE COMPLETE'}</p><h2 tabindex="-1">SKY LEGEND</h2><div class="final-score">${s.score.toLocaleString()}</div>${stats(
        [
          ['BEST SCORE', s.progress.best],
          ['DISTANCE', `${Math.floor(s.distance)} m`],
          ['COINS EARNED', s.runCoins],
        ],
      )}${button('restart', 'RIDE AGAIN', true)}${button('home', 'Home')}</div>`;
    } else if (this.page === 'home') {
      this.panel.innerHTML = `<div class="menu-top"><span class="balance">● ${this.coinBalance} <i>◆ ${this.crystalBalance}</i></span>${button('settings', '⚙ Settings')}</div><div class="home-title"><p class="eyebrow">AN ENDLESS SKY ADVENTURE</p><h1 class="logo" tabindex="-1">SKY <em>RIDE</em></h1><p>Ride the Sky. Defy Gravity.</p></div><div class="hero-space" aria-label="Animated Zephyr and hoverboard preview"></div><div class="home-bottom"><p class="pilot-label">${characters[p.character]} <span> / ${BOARD_NAMES[s.progress.board]}</span></p>${button('start', 'PLAY · START RIDE', true)}${button('environments', `${environments[p.environment]} ›`)}<nav class="menu-grid">${button('boards', '◈ Garage')}${button('characters', '◇ Riders')}${button('daily', '◷ Daily challenges')}${button('achievements', '★ Achievements')}${button('statistics', '↗ Statistics')}${button('tutorial', '⇅ Tutorial')}</nav><p class="offline">OFFLINE ADVENTURE · BEST ${s.progress.best.toLocaleString()}</p></div>`;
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
      this.panel.innerHTML = `${header(board ? 'HOVERBOARD GARAGE' : environment ? 'CHOOSE YOUR WORLD' : 'CHOOSE YOUR RIDER')}<div class="preview-stage" role="region" aria-label="Rotatable 3D preview" tabindex="0"><span>DRAG TO ROTATE · ← →</span></div><div class="selection-bottom"><div class="rotation">${button('rotate-left', '↶ Rotate left')}${button('rotate-right', 'Rotate right ↷')}</div><p class="eyebrow">${board ? 'SCULPTED FOR THE SKY' : 'ZEPHYR COLLECTION · SAME SKILL, NEW STYLE'}</p><div class="choices">${(board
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
        )}</div><p class="muted">${board ? `Coin balance: ${this.coinBalance} · Earn coins on your next ride.` : 'Original Zephyr rider. All three suit finishes included.'}</p></div>`;
      this.panel.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach(
        (b) =>
          (b.onclick = () => {
            const i = Number(b.dataset.choice);
            this.previewItem = i;
            if (board) {
              this.previewBoard = i;
              this.onPreviewBoard(i);
            } else if (environment) this.onPreviewEnvironment(i);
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
      this.panel.innerHTML = `${header('SETTINGS')}<div class="content"><p class="eyebrow">MAKE IT YOUR RIDE</p>${(['music', 'sound', 'haptics', 'reducedMotion'] as const).map((key) => `<button class="setting" role="switch" aria-checked="${p[key]}" data-setting="${key}"><span>${{ music: 'Background music', sound: 'Sound effects', haptics: 'Haptic feedback', reducedMotion: 'Reduced motion' }[key]}</span><b>${p[key] ? 'ON' : 'OFF'}</b></button>`).join('')}<p class="muted">Saved on this device. No account. No connection required.</p>${s.status === 'menu' ? button('tutorial', 'Open interactive tutorial') : ''}${button('reset-progress', 'Reset progress')}</div>`;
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
      this.panel.innerHTML = `${header(daily ? 'DAILY FLIGHTS' : 'ACHIEVEMENTS')}<div class="content"><p class="eyebrow">${daily ? (this.saveData?.dailyDate ?? 'LOCAL DAILY CHALLENGES') : 'COINS, DISTANCE, GRAVITY & SCORE'}</p>${cards || '<p class="muted">Complete a flight to start earning rewards.</p>'}</div>`;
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
      this.panel.innerHTML = `${header('FLIGHT SCHOOL')}<div class="preview-stage tutorial-stage"></div><div class="selection-bottom"><p class="eyebrow">SAFE PRACTICE · ${Math.min(this.tutorialStep + 1, 5)} / 5</p><h3>${instructions[this.tutorialStep] ?? 'Ready to ride!'}</h3><p>${this.tutorialStep < 5 ? 'Use the control below or your keyboard. Practice without losing a run.' : 'Swipe left/right to steer, up to jump, down to duck. Gravity activates at glowing gates.'}</p>${this.tutorialStep < 5 ? button('practice', ['← Move left', 'Move right →', '↑ Jump', '↓ Duck', '⇅ Switch gravity'][this.tutorialStep], true) : button('start', 'PLAY · START RIDE', true)}</div>`;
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
    this.bind('#start', () => {
      this.page = 'home';
      this.onStart();
    });
    this.bind('#restart', () => this.onStart());
    this.bind('#resume', () => this.onResume());
    this.bind('#home', () => this.onHome());
    this.bind('#end', () => this.onEnd());
    for (const page of [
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
