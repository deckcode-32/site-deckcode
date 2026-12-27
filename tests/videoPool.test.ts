import { describe, expect, it } from 'vitest';
import { shouldUseMobileVideo } from '@/webgl/cloth/FrameSyncedVideoPool';

describe('FrameSyncedVideoPool chooseSource()', () => {
  it('selects desktop 1280x720 source on >=768px standard connection', () => {
    expect(shouldUseMobileVideo(1280, { saveData: false, effectiveType: '4g' })).toBe(false);
    expect(shouldUseMobileVideo(768)).toBe(false);
  });

  it('selects mobile 720x406 source on narrow screens (<768px), saveData, or 2g', () => {
    expect(shouldUseMobileVideo(767, { saveData: false, effectiveType: '4g' })).toBe(true);
    expect(shouldUseMobileVideo(1440, { saveData: true, effectiveType: '4g' })).toBe(true);
    expect(shouldUseMobileVideo(1440, { saveData: false, effectiveType: '2g' })).toBe(true);
    expect(shouldUseMobileVideo(1440, { saveData: false, effectiveType: 'slow-2g' })).toBe(true);
  });
});
