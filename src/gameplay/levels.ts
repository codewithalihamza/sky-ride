export const LEVELS = [
  { name: 'First Flight', environment: 0, distance: 120, coins: 5, reward: 35 },
  { name: 'Neon Circuit', environment: 1, distance: 192, coins: 9, reward: 55 },
  {
    name: 'Golden Descent',
    environment: 2,
    distance: 264,
    coins: 12,
    reward: 75,
  },
  { name: 'Glacier Run', environment: 3, distance: 336, coins: 15, reward: 95 },
  {
    name: 'Canopy Rush',
    environment: 4,
    distance: 408,
    coins: 18,
    reward: 120,
  },
] as const;

export interface RideCheckpoint {
  distance: number;
  coins: number;
  crystals: number;
  bonus: number;
  gravityBonus: number;
}
