import { describe, expect, it } from 'vitest';
import {
  getArcPose,
  getCircularOffset,
  getSliderPose,
  interpolatePose,
} from '@/hooks/usePortfolioChoreography';

describe('usePortfolioChoreography', () => {
  it('positions arc cards symmetrically with center card upright', () => {
    const left = getArcPose(0, 10, 480, 7);
    const center = getArcPose(3, 10, 480, 7);
    const right = getArcPose(6, 10, 480, 7);

    expect(Math.round(center.x)).toBe(0);
    expect(Math.round(center.rotation)).toBe(0);
    expect(left.x).toBeLessThan(0);
    expect(right.x).toBeCloseTo(-left.x, 2);
    expect(left.rotation).toBeLessThan(0);
    expect(right.rotation).toBeCloseTo(-left.rotation, 2);
  });

  it('hides overflow cards beyond maxVisibleInArc in arrival stage', () => {
    const hidden = getArcPose(8, 10, 480, 7);
    expect(hidden.opacity).toBe(0);
  });

  it('scales active slider card larger than flanking neighbors with zero rotation', () => {
    const active = getSliderPose(2, 2, 330, 28);
    const next = getSliderPose(3, 2, 330, 28);
    const prev = getSliderPose(1, 2, 330, 28);

    expect(active.x).toBe(0);
    expect(active.rotation).toBe(0);
    expect(active.scale).toBeGreaterThan(next.scale);
    expect(next.x).toBe(358);
    expect(prev.x).toBe(-358);
  });

  it('wraps circular offsets symmetrically around index 0 so both sides have neighbors', () => {
    expect(getCircularOffset(9, 0, 10)).toBe(-1);
    expect(getCircularOffset(1, 0, 10)).toBe(1);
    expect(getCircularOffset(0, 9, 10)).toBe(1);
  });

  it('interpolates cleanly from arc (0) to slider (1)', () => {
    const arc = getArcPose(0, 10, 480, 7);
    const slider = getSliderPose(0, 0, 330, 28);

    const start = interpolatePose(arc, slider, 0);
    const mid = interpolatePose(arc, slider, 0.5);
    const end = interpolatePose(arc, slider, 1);

    expect(start.rotation).toBe(arc.rotation);
    expect(end.rotation).toBe(0);
    expect(end.scale).toBe(slider.scale);
    expect(mid.x).toBeCloseTo((arc.x + slider.x) / 2, 4);
  });
});
