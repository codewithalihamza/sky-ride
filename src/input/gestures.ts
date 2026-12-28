import { DEFAULT_CONTROLS, type ControlSettings } from '../config/controls';
export type Action = 'left' | 'right' | 'jump' | 'duck' | 'gravity' | 'pause';

export function bindInput(
  element: HTMLElement,
  onAction: (action: Action) => void,
  options: () => ControlSettings & {
    enabled?: boolean;
    keyboard?: boolean;
  } = () => DEFAULT_CONTROLS,
): () => void {
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let fired = false;
  let downTime = 0;
  let lastTap = 0;
  let tapX = 0;
  let tapY = 0;
  const enabled = () => options().enabled !== false;
  const gestures = () => enabled() && options().controlMode === 'swipe';
  const down = (event: PointerEvent) => {
    if (
      !gestures() ||
      pointerId !== null ||
      event.button !== 0 ||
      !event.isPrimary
    )
      return;
    downTime = performance.now();
    element.setPointerCapture(event.pointerId);
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    fired = false;
  };
  const move = (event: PointerEvent) => {
    if (event.pointerId !== pointerId || fired || !gestures()) return;
    const threshold = { low: 64, medium: 42, high: 24 }[
      options().swipeSensitivity
    ];
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
    fired = true;
    lastTap = 0;
    if (Math.abs(dx) >= Math.abs(dy)) onAction(dx < 0 ? 'left' : 'right');
    else onAction(dy < 0 ? 'jump' : 'duck');
  };
  const up = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    if (
      !fired &&
      gestures() &&
      performance.now() - downTime < 230 &&
      Math.hypot(event.clientX - startX, event.clientY - startY) < 18
    ) {
      const now = performance.now();
      if (
        lastTap > 0 &&
        now - lastTap < 300 &&
        Math.hypot(event.clientX - tapX, event.clientY - tapY) < 36
      ) {
        onAction('gravity');
        lastTap = 0;
      } else {
        lastTap = now;
        tapX = event.clientX;
        tapY = event.clientY;
      }
    } else lastTap = 0;
    pointerId = null;
  };
  const cancel = (event: PointerEvent) => {
    if (event.pointerId === pointerId) {
      pointerId = null;
      lastTap = 0;
    }
  };
  const key = (event: KeyboardEvent) => {
    if (event.repeat || options().keyboard === false) return;
    if (
      event.code !== 'Escape' &&
      event.target instanceof HTMLElement &&
      event.target.closest('button, input, select, textarea')
    )
      return;
    const action: Action | undefined = (
      {
        ArrowLeft: 'left',
        KeyA: 'left',
        ArrowRight: 'right',
        KeyD: 'right',
        Space: 'jump',
        ArrowUp: 'jump',
        KeyW: 'jump',
        ArrowDown: 'duck',
        KeyS: 'duck',
        KeyG: 'gravity',
        Escape: 'pause',
      } as Record<string, Action>
    )[event.code];
    if (action && (enabled() || action === 'pause')) {
      event.preventDefault();
      onAction(action);
    }
  };
  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', key);
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointermove', move);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', key);
  };
}
