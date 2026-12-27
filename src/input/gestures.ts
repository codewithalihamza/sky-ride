export type Action = 'left' | 'right' | 'flip' | 'pause';
export function bindInput(
  element: HTMLElement,
  onAction: (action: Action) => void,
): () => void {
  let startX = 0,
    startY = 0;
  const down = (event: PointerEvent) => {
    startX = event.clientX;
    startY = event.clientY;
  };
  const up = (event: PointerEvent) => {
    const dx = event.clientX - startX,
      dy = event.clientY - startY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    onAction(
      Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : 'flip',
    );
  };
  const key = (event: KeyboardEvent) => {
    const action: Action | undefined = (
      {
        ArrowLeft: 'left',
        KeyA: 'left',
        ArrowRight: 'right',
        KeyD: 'right',
        ArrowUp: 'flip',
        ArrowDown: 'flip',
        KeyW: 'flip',
        KeyS: 'flip',
        Space: 'flip',
        Escape: 'pause',
      } as Record<string, Action>
    )[event.code];
    if (action) {
      event.preventDefault();
      onAction(action);
    }
  };
  element.addEventListener('pointerdown', down);
  element.addEventListener('pointerup', up);
  window.addEventListener('keydown', key);
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointerup', up);
    window.removeEventListener('keydown', key);
  };
}
