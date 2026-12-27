import { describe, expect, it } from 'vitest';
import { SEGMENT_LENGTH } from '../src/config/game';
import {
  segmentDistance,
  trackCenterAt,
  trackHeightAt,
} from '../src/procedural/path';

describe('procedural track surface', () => {
  it('meets exactly at segment boundaries', () => {
    for (let index = 0; index < 20; index++) {
      const end = segmentDistance(index, -SEGMENT_LENGTH / 2);
      const start = segmentDistance(index + 1, SEGMENT_LENGTH / 2);
      expect(end).toBe(start);
      expect(trackHeightAt(end)).toBe(trackHeightAt(start));
      expect(trackCenterAt(end)).toBe(trackCenterAt(start));
    }
  });
  it('has a real ramp and gradual lateral bends', () => {
    expect(trackHeightAt(105)).toBeGreaterThan(trackHeightAt(20) + 5);
    expect(Math.abs(trackCenterAt(140))).toBeGreaterThan(0.5);
  });
});
