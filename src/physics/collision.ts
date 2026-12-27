import type { Side, TrackItem } from '../types/game';
import { collides } from '../gameplay/rules';
export function checkTrackItem(
  item: TrackItem,
  worldZ: number,
  lane: number,
  side: Side,
): boolean {
  return collides({ ...item, z: worldZ }, lane, side);
}
