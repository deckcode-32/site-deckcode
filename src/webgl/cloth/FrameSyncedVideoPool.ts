import * as THREE from 'three';

export interface PooledVideoEntry {
  id: string;
  video: HTMLVideoElement;
  texture: THREE.VideoTexture;
  srcDesktop: string;
  srcMobile: string;
  srcChosen: boolean;
  userState: 'auto' | 'playing' | 'paused';
  lastDecodedFrames: number;
  lastVideoTime: number;
  readyMix: number; // 0 = poster, 1 = live video crossfaded in
}

export function shouldUseMobileVideo(
  viewportWidth: number,
  connection?: { saveData?: boolean; effectiveType?: string },
): boolean {
  if (connection?.saveData) return true;
  if (connection?.effectiveType && /(^|-)2g$/.test(connection.effectiveType)) return true;
  return viewportWidth < 768;
}

/**
 * Exact frame-synced video streaming manager matching orchestrated.nl (`index.js` + module `7310`):
 * - No IntersectionObserver overhead: driven directly by viewport rects each frame
 * - Mounts videos with preload="none", promotes to preload="auto" within [-vh, +2*vh]
 * - Chooses desktop (1280x720) vs mobile (720x406) source via chooseSource()
 * - Tracks decoded frames via getVideoPlaybackQuality().totalVideoFrames so WebGL only uploads
 *   texImage2D when a genuinely new decoded frame arrives (rock-solid 60fps!).
 */
export class FrameSyncedVideoPool {
  private entries = new Map<string, PooledVideoEntry>();
  private reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  public register(id: string, srcDesktop: string, srcMobile: string): PooledVideoEntry {
    const existing = this.entries.get(id);
    if (existing) return existing;

    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'none';
    video.crossOrigin = 'anonymous';
    video.setAttribute('playsinline', '');
    video.setAttribute('muted', '');

    const texture = new THREE.VideoTexture(video);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    // Prevent Three.js from uploading texImage2D blindly every RAF; we flip needsUpdate manually on new frames!
    texture.update = () => {};

    const entry: PooledVideoEntry = {
      id,
      video,
      texture,
      srcDesktop,
      srcMobile,
      srcChosen: false,
      userState: 'auto',
      lastDecodedFrames: -1,
      lastVideoTime: -1,
      readyMix: 0,
    };

    this.entries.set(id, entry);
    return entry;
  }

  public get(id: string): PooledVideoEntry | undefined {
    return this.entries.get(id);
  }

  public toggleUserPlay(id: string): boolean {
    const entry = this.entries.get(id);
    if (!entry) return false;
    if (entry.video.paused) {
      entry.userState = 'playing';
      this.ensureSource(entry);
      entry.video.play().catch(() => {});
      return true;
    }
    entry.userState = 'paused';
    entry.video.pause();
    return false;
  }

  public isPaused(id: string): boolean {
    const entry = this.entries.get(id);
    if (!entry) return true;
    return entry.userState === 'paused' || entry.video.paused;
  }

  public getProgress(id: string): number {
    const entry = this.entries.get(id);
    if (!entry || !entry.video.duration || !Number.isFinite(entry.video.duration)) return 0;
    return Math.max(0, Math.min(1, entry.video.currentTime / entry.video.duration));
  }

  private ensureSource(entry: PooledVideoEntry): void {
    if (entry.srcChosen) return;
    entry.srcChosen = true;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
    const useMob = shouldUseMobileVideo(window.innerWidth, nav.connection);
    entry.video.src = useMob ? entry.srcMobile : entry.srcDesktop;
    entry.video.preload = 'auto';
  }

  /**
   * Called once per visible media item per RAF frame with its current screen rect.
   * `allowAutoPlay` lets mobile cap concurrent hardware video decoders to the most centered card.
   */
  public syncItem(
    id: string,
    top: number,
    bottom: number,
    viewportH: number,
    dt: number,
    allowAutoPlay = true,
  ): void {
    const entry = this.entries.get(id);
    if (!entry) return;

    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth < 768 || window.matchMedia?.('(pointer: coarse)').matches);
    const inPreloadWindow = isMobile
      ? top < viewportH * 1.15 && bottom > -viewportH * 0.25
      : top < viewportH * 2 && bottom > -viewportH;
    const onScreen = top < viewportH + 40 && bottom > -40;

    if (inPreloadWindow && allowAutoPlay && !entry.srcChosen && entry.userState !== 'paused') {
      this.ensureSource(entry);
    }

    const shouldPlay =
      !document.hidden &&
      onScreen &&
      (entry.userState === 'playing' || (allowAutoPlay && entry.userState !== 'paused' && !this.reducedMotion));

    if (shouldPlay) {
      if (entry.srcChosen && entry.video.paused) {
        entry.video.play().catch(() => {});
      }
    } else {
      if (!entry.video.paused) {
        entry.video.pause();
      }
      if (!inPreloadWindow && entry.userState === 'playing') {
        entry.userState = 'auto';
      }
    }

    // Upload GPU texture ONLY when a newly decoded frame is ready (readyState >= 2)
    if (entry.video.readyState >= 2) {
      const q = entry.video.getVideoPlaybackQuality?.();
      const frames = q ? q.totalVideoFrames : -1;
      const timeChanged = Math.abs(entry.video.currentTime - entry.lastVideoTime) > 0.008;
      if ((frames >= 0 && frames !== entry.lastDecodedFrames) || (frames < 0 && timeChanged)) {
        entry.lastDecodedFrames = frames;
        entry.lastVideoTime = entry.video.currentTime;
        entry.texture.needsUpdate = true;
      }
      entry.readyMix = Math.min(1, entry.readyMix + dt * 4.5);
    }
  }

  public dispose(): void {
    this.entries.forEach((entry) => {
      entry.video.pause();
      entry.video.removeAttribute('src');
      entry.video.load();
      entry.texture.dispose();
    });
    this.entries.clear();
  }
}
