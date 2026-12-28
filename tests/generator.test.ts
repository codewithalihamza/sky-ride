import { describe, expect, it } from 'vitest';
import { MAX_SPEED, START_SPEED } from '../src/config/game';
import { createSegmentPlan, TrackGenerator } from '../src/procedural/generator';
import { ObjectPool } from '../src/procedural/pool';

describe('deterministic endless track generation', () => {
  it('produces identical seeded plans', () => {
    const a = new TrackGenerator(712);
    const b = new TrackGenerator(712);
    expect(Array.from({ length: 45 }, () => a.generate())).toEqual(
      Array.from({ length: 45 }, () => b.generate()),
    );
  });
  it('connects every generated entry to the previous exit', () => {
    const generator = new TrackGenerator(98);
    let previous = generator.generate();
    for (let i = 0; i < 60; i++) {
      const next = generator.generate();
      expect(next.entry).toEqual(previous.exit);
      previous = next;
    }
  });
  it('preserves a reachable safe lane and adequate reaction distance', () => {
    const generator = new TrackGenerator(1234);
    for (let i = 0; i < 120; i++) {
      const segment = generator.generate();
      expect(segment.safeLanes.length).toBeGreaterThan(0);
      for (const lane of segment.safeLanes) {
        expect(
          segment.items.some(
            (item) =>
              item.kind === 'hazard' && item.lane === lane && item.side === 1,
          ),
        ).toBe(false);
      }
      expect(segment.minimumReactionDistance).toBeGreaterThanOrEqual(
        (START_SPEED + (MAX_SPEED - START_SPEED) * segment.difficulty) * 2.5,
      );
    }
  });
  it('raises difficulty with distance and progression', () => {
    expect(createSegmentPlan(80).difficulty).toBeGreaterThan(
      createSegmentPlan(5).difficulty,
    );
    const generator = new TrackGenerator(4);
    generator.setProgression(1);
    expect(generator.generate().difficulty).toBeGreaterThan(0.17);
  });
  it('supports reusable track templates and object recycling', () => {
    const generator = new TrackGenerator(6);
    const templates = Array.from(
      { length: 80 },
      () => generator.generate().template,
    );
    expect(templates).toContain('gravity-switch');
    const pool = new ObjectPool<object>(18);
    const segment = {};
    expect(pool.release(segment)).toBe(true);
    expect(pool.acquire(() => ({}))).toBe(segment);
    for (let i = 0; i < 30; i++) pool.release({});
    expect(pool.size).toBe(18);
  });
  it('keeps the declared safe route clear on both gravity surfaces across seeds', () => {
    for (const seed of [0, 1, 2, 17, 712, 0xdeadbeef, 0xffffffff]) {
      const generator = new TrackGenerator(seed);
      for (let i = 0; i < 240; i++) {
        const segment = generator.generate();
        expect(
          segment.safeLanes.length,
          `seed ${seed}, segment ${i}`,
        ).toBeGreaterThan(0);
        for (const lane of segment.safeLanes) {
          expect([-1, 0, 1]).toContain(lane);
          expect(
            segment.items.some(
              (item) =>
                item.kind === 'hazard' && item.lane === lane && item.side === 1,
            ),
          ).toBe(false);
        }
        if (segment.gravityZone?.route === 'upper') {
          expect(segment.gravityZone.safe).toBe(true);
          expect(segment.gravityZone.upperLanes.length).toBeGreaterThan(0);
          for (const lane of segment.gravityZone.upperLanes)
            expect(
              segment.items.some(
                (item) =>
                  item.kind === 'hazard' &&
                  item.lane === lane &&
                  item.side === -1,
              ),
            ).toBe(false);
        }
        expect(
          segment.items.filter((item) => item.kind === 'powerup').length,
        ).toBeLessThanOrEqual(1);
        expect(segment.collectibleSpawnPoints.length).toBe(
          segment.items.filter(
            (item) =>
              item.kind === 'coin' ||
              item.kind === 'crystal' ||
              item.kind === 'powerup',
          ).length,
        );
      }
    }
  });
  it('holds a bounded active template history during long seeded runs', () => {
    for (let seed = 0; seed < 25; seed++) {
      const generator = new TrackGenerator(seed);
      let previous: ReturnType<TrackGenerator['generate']> | undefined;
      for (let i = 0; i < 2000; i++) {
        const segment = generator.generate();
        if (previous) expect(segment.entry).toEqual(previous.exit);
        expect(segment.items.length).toBeLessThanOrEqual(8);
        previous = segment;
      }
    }
  }, 20_000);
});

it('provides a hazard-free launch and a continuous center line at every difficulty', () => {
  for (let seed = 0; seed < 20; seed++) {
    const generator = new TrackGenerator(seed);
    generator.setProgression(1);
    let lastHazard = -3;
    for (let index = 0; index < 150; index++) {
      const plan = generator.generate();
      const hazards = plan.items.filter((item) => item.kind === 'hazard');
      expect(plan.safeLanes).toContain(0);
      if (index < 5) expect(hazards).toHaveLength(0);
      if (hazards.length) {
        expect(index - lastHazard).toBeGreaterThanOrEqual(3);
        lastHazard = index;
      }
    }
  }
});
