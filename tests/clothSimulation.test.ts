import { describe, expect, it } from 'vitest';
import { CLOTH_PARAMS, ClothSimulation } from '@/webgl/cloth/ClothSimulation';

describe('ClothSimulation (GPU 32xRows PDE Physics)', () => {
  it('computes exact grid dimensions bounded to [12..40] rows for any aspect ratio', () => {
    const landscape = new ClothSimulation(16 / 9);
    expect(landscape.cols).toBe(32);
    expect(landscape.rows).toBe(18);
    landscape.dispose();

    const portrait = new ClothSimulation(0.8);
    expect(portrait.rows).toBe(40);
    portrait.dispose();

    const ultrawide = new ClothSimulation(3.0);
    expect(ultrawide.rows).toBe(12);
    ultrawide.dispose();
  });

  it('stays numerically stable under extreme pointer velocity and decays to rest cleanly', () => {
    const sim = new ClothSimulation(16 / 9);
    sim.setPointer(0.2, 0.2, true);
    sim.step(1 / 60);
    sim.setPointer(0.95, 0.85, true);
    for (let i = 0; i < 15; i++) {
      sim.step(1 / 60);
    }

    expect(sim.getEnergy()).toBeGreaterThan(0);
    expect(Number.isFinite(sim.getEnergy())).toBe(true);
    expect(sim.getEnergy()).toBeLessThan(1.0);

    // Release pointer and let damping settle below threshold
    sim.setPointer(0.95, 0.85, false);
    for (let i = 0; i < 240; i++) {
      sim.step(1 / 60);
    }

    expect(sim.isActive()).toBe(false);
    expect(CLOTH_PARAMS.maxDisplacement).toBeCloseTo(0.105, 5);
    sim.dispose();
  });
});
