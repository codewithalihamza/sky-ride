import * as THREE from 'three';

export interface DeckLeg {
  hip: THREE.Object3D;
  knee: THREE.Object3D;
  ankle: THREE.Object3D;
  deckX: number;
  deckZ: number;
}

export const LEG_LENGTH = 0.5;
const ANKLE_HEIGHT = 0.36;

export function poseDeckLeg(leg: DeckLeg, height: number, depth: number): void {
  const reach = Math.hypot(height - ANKLE_HEIGHT, leg.deckZ - depth);
  const distance = Math.min(2 * LEG_LENGTH - 0.005, Math.max(0.15, reach));
  const direction = Math.atan2(depth - leg.deckZ, height - ANKLE_HEIGHT);
  const bend = Math.acos(distance / (2 * LEG_LENGTH));

  leg.hip.position.set(
    leg.deckX,
    ANKLE_HEIGHT + Math.cos(direction) * distance,
    leg.deckZ + Math.sin(direction) * distance,
  );
  leg.hip.rotation.x = direction - bend;
  leg.knee.rotation.x = 2 * bend;
  leg.ankle.rotation.x = -direction - bend;
}
