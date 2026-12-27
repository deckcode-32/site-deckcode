import { describe, expect, it } from 'vitest';
import {
  computeRustleFreq,
  computeRustleGain,
  computeRustleQ,
  RUSTLE_CONFIG,
} from '@/audio/DeckCodeAudioEngine';

describe('DeckCodeAudioEngine Leaf/Cloth Rustle Formulas (orchestrated.nl parity)', () => {
  it('computes rustle gain with exact speed^0.508 curve and 2.5x touch multiplier', () => {
    expect(computeRustleGain(0.55, 1, 0, 1, false)).toBe(0);
    const desktopMid = computeRustleGain(0.55, 1, 0.5, 1, false);
    expect(desktopMid).toBeCloseTo(0.55 * Math.pow(0.5, RUSTLE_CONFIG.curve), 5);

    const touchMid = computeRustleGain(0.55, 1, 0.5, 1, true);
    expect(touchMid).toBeCloseTo(desktopMid * 2.5, 5);
  });

  it('opens bandpass brightness from 239.35 Hz up to 1.8x with cursor speed', () => {
    expect(computeRustleFreq(0)).toBeCloseTo(239.35, 2);
    expect(computeRustleFreq(1)).toBeCloseTo(239.35 * 1.8, 2);
    expect(computeRustleFreq(2.5)).toBeCloseTo(239.35 * 1.8, 2); // clamped
  });

  it('modulates bandpass Q cleanly between 0.9 and 2.0 by vertical pointer position', () => {
    expect(computeRustleQ(0)).toBeCloseTo(0.9, 4);
    expect(computeRustleQ(1)).toBeCloseTo(2.0, 4);
    expect(computeRustleQ(0.5)).toBeCloseTo(1.45, 4);
  });
});
