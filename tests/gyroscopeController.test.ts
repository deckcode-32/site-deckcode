import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  gyroController,
  mapOrientationToAxes,
  shortestAngleDelta,
  softNormalizeTilt,
} from '@/motion/gyroscopeController';
import { worldState } from '@/motion/worldState';

function mockMatchMedia({ coarse = true, reduced = false } = {}) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => {
      let matches = false;
      if (query.includes('pointer: coarse') || query.includes('hover: none')) {
        matches = coarse;
      } else if (query.includes('prefers-reduced-motion: reduce')) {
        matches = reduced;
      }
      return {
        matches,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      };
    }),
  });
}

function setScreenAngle(angle: number) {
  Object.defineProperty(window, 'screen', {
    configurable: true,
    value: { orientation: { angle } },
  });
}

function dispatchOrientation(beta: number | null, gamma: number | null) {
  const event = new Event('deviceorientation') as DeviceOrientationEvent;
  Object.defineProperty(event, 'beta', { value: beta });
  Object.defineProperty(event, 'gamma', { value: gamma });
  window.dispatchEvent(event);
}

describe('gyroscopeController pure helpers', () => {
  it('maps orientation axes across 0, 90, 270/-90, and 180 degrees', () => {
    expect(mapOrientationToAxes(40, 15, 0)).toEqual({ x: 15, y: 40 });
    expect(mapOrientationToAxes(40, 15, 90)).toEqual({ x: 40, y: -15 });
    expect(mapOrientationToAxes(40, 15, -90)).toEqual({ x: -40, y: 15 });
    expect(mapOrientationToAxes(40, 15, 270)).toEqual({ x: -40, y: 15 });
    expect(mapOrientationToAxes(40, 15, 180)).toEqual({ x: -15, y: -40 });
  });

  it('computes shortest angle delta across ±180 wrap-around', () => {
    expect(shortestAngleDelta(10, 0)).toBe(10);
    expect(shortestAngleDelta(-170, 170)).toBe(20);
    expect(shortestAngleDelta(170, -170)).toBe(-20);
    expect(shortestAngleDelta(48, 48)).toBe(0);
  });

  it('normalizes tilt symmetrically and keeps values strictly in (-1, 1)', () => {
    expect(softNormalizeTilt(0, 20)).toBe(0);
    expect(softNormalizeTilt(20, 20)).toBeCloseTo(-softNormalizeTilt(-20, 20), 6);
    expect(softNormalizeTilt(15, 20)).toBeGreaterThan(softNormalizeTilt(5, 20));
    expect(softNormalizeTilt(1000, 20)).toBeLessThanOrEqual(1);
    expect(softNormalizeTilt(-1000, 20)).toBeGreaterThanOrEqual(-1);
  });
});

describe('GyroscopeController lifecycle', () => {
  const originalDeviceOrientation = (window as unknown as { DeviceOrientationEvent?: unknown })
    .DeviceOrientationEvent;
  const originalRaf = window.requestAnimationFrame;
  const originalCaf = window.cancelAnimationFrame;

  beforeEach(() => {
    gyroController.stop();
    worldState.gyroSupported = false;
    worldState.gyroNeedsPermission = false;
    worldState.gyroPermission = 'idle';
    worldState.gyroActive = false;
    worldState.gyroX = 0;
    worldState.gyroY = 0;
    worldState.gyroVel = 0;
    setScreenAngle(0);

    // Stub RAF queue so tests can step smoothing deterministically without infinite loops
    let nextId = 1;
    window.requestAnimationFrame = vi.fn(() => nextId++);
    window.cancelAnimationFrame = vi.fn();

    Object.defineProperty(window, 'DeviceOrientationEvent', {
      configurable: true,
      writable: true,
      value: class MockDeviceOrientationEvent extends Event {},
    });
  });

  afterEach(() => {
    gyroController.stop();
    Object.defineProperty(window, 'DeviceOrientationEvent', {
      configurable: true,
      writable: true,
      value: originalDeviceOrientation,
    });
    window.requestAnimationFrame = originalRaf;
    window.cancelAnimationFrame = originalCaf;
  });

  it('blocks sensor activation when prefers-reduced-motion is reduce', () => {
    mockMatchMedia({ coarse: true, reduced: true });
    gyroController.start();
    expect(worldState.gyroPermission).toBe('unsupported');
    expect(worldState.gyroActive).toBe(false);
    expect(worldState.gyroSupported).toBe(false);
  });

  it('ignores null orientation events and activates baseline calibration on first valid reading', () => {
    mockMatchMedia({ coarse: true, reduced: false });
    const rafCallbacks: FrameRequestCallback[] = [];
    window.requestAnimationFrame = vi.fn((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });

    // Step smoothing tick deterministically by advancing performance.now() 32ms per frame
    let fakeNow = 1000;
    const nowSpy = vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);

    gyroController.start();
    expect(worldState.gyroSupported).toBe(true);
    expect(worldState.gyroPermission).toBe('granted');
    expect(worldState.gyroActive).toBe(false);

    // Empty Android/desktop first event and synthetic all-zero reading
    dispatchOrientation(null, null);
    expect(worldState.gyroActive).toBe(false);
    dispatchOrientation(0, 0);
    expect(worldState.gyroActive).toBe(false);

    // Resting posture (user holding phone at beta = 48°)
    dispatchOrientation(48, 0);
    expect(worldState.gyroActive).toBe(true);

    // Tilt right (+22° gamma) and down/back (+18° beta)
    dispatchOrientation(66, 22);
    expect(worldState.gyroVel).toBeGreaterThan(0);

    for (let i = 1; i <= 12; i++) {
      fakeNow += 32;
      const cb = rafCallbacks.pop();
      if (cb) cb(fakeNow);
    }

    nowSpy.mockRestore();

    expect(worldState.gyroX).toBeGreaterThan(0.55);
    expect(worldState.gyroY).toBeGreaterThan(0.55);
    expect(worldState.gyroX).toBeLessThan(1);
    expect(worldState.gyroY).toBeLessThan(1);
  });

  it('retains tilt strength across high-frequency events using time-based baseline drift', () => {
    mockMatchMedia({ coarse: true, reduced: false });
    const rafCallbacks: FrameRequestCallback[] = [];
    window.requestAnimationFrame = vi.fn((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });

    let fakeNow = 2000;
    const nowSpy = vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);

    gyroController.start();
    dispatchOrientation(45, 0);

    // Simulate 120Hz sensor firing 120 events over 1 second while holding tilt at gamma = 22°
    for (let i = 0; i < 60; i++) {
      dispatchOrientation(45, 22);
      dispatchOrientation(45, 22);
      fakeNow += 16.6;
      const cb = rafCallbacks.pop();
      if (cb) cb(fakeNow);
    }

    nowSpy.mockRestore();

    // Old per-event drift (0.004/event) would lose ~38%+ of tilt at 120Hz; time-based drift keeps > 0.68
    expect(worldState.gyroX).toBeGreaterThan(0.68);
  });

  it('handles iOS requestPermission granted and denied flows', async () => {
    mockMatchMedia({ coarse: true, reduced: false });
    const requestPermission = vi.fn().mockResolvedValueOnce('granted').mockResolvedValueOnce('denied');

    Object.defineProperty(window, 'DeviceOrientationEvent', {
      configurable: true,
      writable: true,
      value: Object.assign(class IOSDeviceOrientationEvent extends Event {}, {
        requestPermission,
      }),
    });

    gyroController.start();
    expect(worldState.gyroNeedsPermission).toBe(true);
    expect(worldState.gyroPermission).toBe('prompt');

    const granted = await gyroController.requestPermission();
    expect(granted).toBe(true);
    expect(worldState.gyroNeedsPermission).toBe(false);
    expect(worldState.gyroPermission).toBe('granted');

    // Simulate denied flow
    gyroController.stop();
    gyroController.start();
    const denied = await gyroController.requestPermission();
    expect(denied).toBe(false);
    expect(worldState.gyroNeedsPermission).toBe(false);
    expect(worldState.gyroPermission).toBe('denied');
  });
});
