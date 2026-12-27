import { BOARD_COLORS, BOARD_COSTS, BOARD_NAMES } from '../config/game';
import type { PowerUpTimers, Snapshot } from '../types/game';
import type { Action } from '../input/gestures';

export class Screen {
  readonly root: HTMLElement;
  private readonly hud: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly score: HTMLElement;
  private readonly coins: HTMLElement;
  private readonly side: HTMLElement;
  private lastStatus = '';
  onStart = (): void => undefined;
  onResume = (): void => undefined;
  onPause = (): void => undefined;
  onGravity = (): void => undefined;
  onTutorial = (): void => undefined;
  onAction: (action: Action) => void = () => undefined;
  onBoard: (index: number) => void = () => undefined;
  constructor(root: HTMLElement) {
    this.root = root;
    root.innerHTML = `<div class="game-frame"><div class="world" id="world"></div><div class="vignette"></div><div class="topbar"><div class="brand">SKY <span>RIDE</span><small>RIDE THE SKY. DEFY GRAVITY.</small></div><button class="icon-btn" id="pause" aria-label="Pause game">Ⅱ</button></div><div class="hud" id="hud"><div class="hud-pill"><small>SCORE</small><strong id="score">0</strong></div><div class="hud-pill"><small>ORBS</small><strong id="coins">✦ 0</strong></div></div><div class="powerup-hud" id="powerups"></div><div class="side-badge" id="side">↑ SKY SIDE</div><div class="touch-actions" id="touch-actions"><button id="jump" aria-label="Jump">↑<small>JUMP</small></button><button id="duck" aria-label="Duck">↓<small>DUCK</small></button><button id="gravity" aria-label="Switch gravity">↕<small>FLIP</small></button></div><div class="bottom-hint" id="hint">SWIPE ◀ ▶ TO STEER <span>•</span> ↑ JUMP <span>•</span> ↓ DUCK</div><div class="panel" id="panel"></div></div>`;
    this.hud = root.querySelector('#hud')!;
    this.panel = root.querySelector('#panel')!;
    this.score = root.querySelector('#score')!;
    this.coins = root.querySelector('#coins')!;
    this.side = root.querySelector('#side')!;
    root
      .querySelector('#pause')!
      .addEventListener('click', () => this.onPause());
    root
      .querySelector('#jump')!
      .addEventListener('click', () => this.onAction('jump'));
    root
      .querySelector('#duck')!
      .addEventListener('pointerdown', () => this.onAction('duck'));
    root
      .querySelector('#gravity')!
      .addEventListener('click', () => this.onGravity());
    root
      .querySelector('#tutorial')
      ?.addEventListener('click', () => this.onTutorial());
  }
  get worldElement(): HTMLElement {
    return this.root.querySelector('#world')!;
  }
  setGravityState(available: boolean, cooldown: number, side: number): void {
    const button = this.root.querySelector<HTMLButtonElement>('#gravity');
    if (button) {
      button.disabled = !available;
      button.title = available
        ? 'Switch to the other track surface'
        : cooldown > 0
          ? `Gravity charging ${cooldown.toFixed(1)}s`
          : 'Wait for a glowing gravity gate';
      button.classList.toggle('gravity-ready', available);
    }
    this.side.textContent =
      side === 1
        ? available
          ? '✦ FLIP ROUTE READY'
          : '↑ SKY SURFACE'
        : available
          ? '✦ RETURN GATE READY'
          : '↓ UNDERSIDE';
  }
  setPowerups(timers: PowerUpTimers, combo: number): void {
    const labels: [keyof PowerUpTimers, string][] = [['magnet', 'MAGNET'], ['shield', 'SHIELD'], ['speed', 'BOOST'], ['double-score', '2× SCORE']];
    const active = labels.filter(([key]) => timers[key] > 0).map(([key, name]) => `<span>${name} ${key === 'shield' ? 'READY' : `${timers[key].toFixed(1)}s`}</span>`);
    const target = this.root.querySelector<HTMLElement>('#powerups');
    if (target) target.innerHTML = `${active.join('')}<span class="combo">${combo > 1 ? `×${combo} COMBO` : ''}</span>`;
  }
  update(snapshot: Snapshot): void {
    this.score.textContent = snapshot.score.toLocaleString();
    this.coins.textContent = `✦ ${snapshot.runCoins}`;
    this.side.textContent =
      snapshot.side === 1 ? '↑ SKY SIDE' : '↓ GRAVITY FLIPPED';
    this.hud.classList.toggle(
      'visible',
      snapshot.status === 'running' || snapshot.status === 'paused',
    );
    this.side.classList.toggle('visible', snapshot.status === 'running');
    this.root
      .querySelector('#pause')!
      .classList.toggle('visible', snapshot.status === 'running');
    this.root
      .querySelector('#touch-actions')!
      .classList.toggle('visible', snapshot.status === 'running');
    this.root
      .querySelector('#hint')!
      .classList.toggle('visible', snapshot.status === 'running');
    if (snapshot.status === this.lastStatus && snapshot.status === 'running')
      return;
    this.lastStatus = snapshot.status;
    if (snapshot.status === 'running') {
      this.panel.classList.remove('visible');
      return;
    }
    this.panel.classList.add('visible');
    if (snapshot.status === 'menu') {
      this.panel.innerHTML = `<div class="hero-mark">✦</div><p class="eyebrow">AN ENDLESS SKY ADVENTURE</p><h1>SKY<br><em>RIDE</em></h1><p class="tagline">Ride the Sky. Defy Gravity.</p><button class="primary" id="start">START RIDE <span>→</span></button><div class="menu-meta"><span>BEST <b>${snapshot.progress.best.toLocaleString()}</b></span><span>ORB BANK <b>✦ ${snapshot.progress.coins}</b></span></div><div class="garage"><div class="garage-title">HOVERBOARD GARAGE</div><div class="boards">${BOARD_NAMES.map((name, index) => `<button class="board ${snapshot.progress.board === index ? 'selected' : ''}" data-board="${index}" aria-label="${name}${snapshot.progress.unlocked.includes(index) ? '' : `, unlock for ${BOARD_COSTS[index]} orbs`}"><i style="background:#${BOARD_COLORS[index].toString(16).padStart(6, '0')}"></i><span>${name}</span><small>${snapshot.progress.unlocked.includes(index) ? (snapshot.progress.board === index ? 'EQUIPPED' : 'SELECT') : `✦ ${BOARD_COSTS[index]}`}</small></button>`).join('')}</div></div><p class="offline">◉ OFFLINE • SINGLE PLAYER</p>`;
      this.panel
        .querySelector('#start')!
        .addEventListener('click', () => this.onStart());
      this.panel
        .querySelectorAll<HTMLButtonElement>('[data-board]')
        .forEach((button) =>
          button.addEventListener('click', () =>
            this.onBoard(Number(button.dataset.board)),
          ),
        );
    } else if (snapshot.status === 'paused') {
      this.panel.innerHTML = `<p class="eyebrow">TAKE A BREATH</p><h2>PAUSED</h2><p class="tagline">The sky can wait.</p><button class="primary" id="resume">CONTINUE RIDE <span>→</span></button><button class="secondary" id="quit">END RIDE</button>`;
      this.panel
        .querySelector('#resume')!
        .addEventListener('click', () => this.onResume());
      this.panel
        .querySelector('#quit')!
        .addEventListener('click', () => this.onStart());
    } else {
      this.panel.innerHTML = `<p class="eyebrow">RIDE COMPLETE</p><h2>SKY<br><em>FALL</em></h2><div class="result"><span>SCORE <b>${snapshot.score.toLocaleString()}</b></span><span>ORBS <b>✦ ${snapshot.runCoins}</b></span><span>BEST <b>${snapshot.progress.best.toLocaleString()}</b></span></div><button class="primary" id="retry">RIDE AGAIN <span>→</span></button><button class="secondary" id="menu">GARAGE & MENU</button>`;
      this.panel
        .querySelector('#retry')!
        .addEventListener('click', () => this.onStart());
      this.panel.querySelector('#menu')!.addEventListener('click', () => {
        this.lastStatus = '';
        this.onResume();
      });
    }
  }
  refresh(): void {
    this.lastStatus = '';
  }
}
