import { SEGMENT_LENGTH } from '../config/game';
import { segmentDistance, trackCenterAt } from '../procedural/path';
import type { Segment } from '../procedural/track';
import type { Side } from '../types/game';

export const MAP_RANGE = 76;

export class Minimap {
  private readonly context: CanvasRenderingContext2D | null;

  constructor(canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d');
  }

  draw(
    segments: readonly Segment[],
    distance: number,
    lane: number,
    side: Side,
    finish?: number,
  ): void {
    const ctx = this.context;
    if (!ctx) return;
    const bottom = 104;
    const span = 93;
    const startCenter = trackCenterAt(distance);
    const y = (ahead: number): number => bottom - (ahead / MAP_RANGE) * span;
    const x = (ahead: number, offset = 0): number =>
      54 +
      side *
        ((trackCenterAt(distance + ahead) - startCenter) * 3.5 + offset * 17);
    ctx.clearRect(0, 0, 108, 120);
    for (const trackLane of [-1, 0, 1]) {
      ctx.strokeStyle = trackLane === 0 ? '#52bcb9' : '#43758b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let ahead = 0; ahead <= MAP_RANGE; ahead += 4)
        if (ahead === 0) ctx.moveTo(x(ahead, trackLane), y(ahead));
        else ctx.lineTo(x(ahead, trackLane), y(ahead));
      ctx.stroke();
    }

    for (const segment of segments) {
      const boundary = segment.index * SEGMENT_LENGTH - distance;
      if (boundary >= 0 && boundary <= MAP_RANGE) {
        ctx.fillStyle = '#c3ebfa75';
        ctx.fillRect(x(boundary) - 24, y(boundary), 48, 1);
      }
      for (const { data } of segment.items) {
        if (data.hit || data.side !== side) continue;
        const ahead = segmentDistance(segment.index, data.z) - distance;
        if (ahead < 1 || ahead > MAP_RANGE) continue;
        const px = x(ahead, data.lane);
        const py = y(ahead);
        if (data.kind === 'hazard') {
          ctx.fillStyle =
            data.obstacle === 'bridge-gap' ? '#172645' : '#ff815e';
          ctx.strokeStyle = '#ffb078';
          ctx.lineWidth = 1.6;
          if (data.obstacle === 'bridge-gap') {
            ctx.fillRect(px - 5, py - 4, 10, 8);
            ctx.strokeRect(px - 5, py - 4, 10, 8);
          } else {
            ctx.beginPath();
            ctx.moveTo(px, py - 4);
            ctx.lineTo(px + 5, py + 3);
            ctx.lineTo(px - 5, py + 3);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = data.kind === 'coin' ? '#ffcf63' : '#87f5ef';
          const radius = data.kind === 'coin' ? 1.5 : 3;
          ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
        }
      }
    }
    const finishAhead = (finish ?? Infinity) - distance;
    if (finishAhead >= 0 && finishAhead <= MAP_RANGE) {
      ctx.fillStyle = '#fff2a8';
      ctx.fillRect(x(finishAhead) - 25, y(finishAhead) - 1, 50, 3);
    }
    const player = x(0, lane);
    ctx.beginPath();
    ctx.moveTo(player, bottom - 7);
    ctx.lineTo(player + 6, bottom + 5);
    ctx.lineTo(player, bottom + 2);
    ctx.lineTo(player - 6, bottom + 5);
    ctx.closePath();
    ctx.fillStyle = '#eafffd';
    ctx.fill();
  }
}
