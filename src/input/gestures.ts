export type Action = 'left' | 'right' | 'jump' | 'duck' | 'gravity' | 'pause';

export function bindInput(
  element: HTMLElement,
  onAction: (action: Action) => void,
): () => void {
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let fired = false;
  const threshold = 42;
  const down = (event: PointerEvent) => {
    if (pointerId !== null || event.button !== 0) return;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    fired = false;
  };
  const move = (event: PointerEvent) => {
    if (event.pointerId !== pointerId || fired) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
    fired = true;
    if (Math.abs(dx) >= Math.abs(dy)) onAction(dx < 0 ? 'left' : 'right');
    else onAction(dy < 0 ? 'jump' : 'duck');
  };
  const up = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
  };
  const cancel = (event: PointerEvent) => {
    if (event.pointerId === pointerId) pointerId = null;
  };
  const key = (event: KeyboardEvent) => {
    if (event.repeat) return;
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
    if (action) {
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
