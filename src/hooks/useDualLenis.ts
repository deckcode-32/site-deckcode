import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { worldState } from '@/motion/worldState';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';

let mainLenisInstance: Lenis | null = null;
let caseLenisInstance: Lenis | null = null;

export function getMainLenis(): Lenis | null {
  return mainLenisInstance;
}

export function getCaseLenis(): Lenis | null {
  return caseLenisInstance;
}

export function setCaseLenis(instance: Lenis | null): void {
  caseLenisInstance = instance;
}

/**
 * Main page smooth scroll (Lenis) synced with GSAP ScrollTrigger, worldState, and AudioEngine.
 * Mirrors orchestrated.nl's dual Lenis + reactive world loop.
 */
export function useMainLenis(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    // Reset world scroll state cleanly when returning from /ferramentas to /
    window.scrollTo(0, 0);
    worldState.scrollY = 0;
    worldState.scrollVel = 0;
    worldState.smoothScrollVel = 0;
    worldState.scrollProgress = 0;
    worldState.heroProgress = 0;
    worldState.dispersed = false;
    worldState.zone = 'hero';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = new Lenis({
      lerp: reducedMotion ? 1 : 0.1,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.4,
      smoothWheel: !reducedMotion,
    });
    mainLenisInstance = lenis;

    lenis.on('scroll', ({ scroll, velocity, progress }: { scroll: number; velocity: number; progress: number }) => {
      worldState.scrollY = scroll;
      worldState.scrollVel = Math.max(-15000, Math.min(15000, velocity * 60));
      worldState.scrollProgress = progress;

      const vh = window.innerHeight || 900;
      // Exact 100vh hero camera pitch transition (matching orchestrated.nl ScrollTrigger 0 -> 100vh)
      worldState.heroProgress = Math.max(0, Math.min(1, scroll / vh));

      const prevDispersed = worldState.dispersed;
      const nextDispersed = worldState.heroProgress >= 0.35;
      if (nextDispersed !== prevDispersed) {
        worldState.dispersed = nextDispersed;
        audioEngine.trigger(nextDispersed ? 'disperse' : 'gather');
      }

      if (scroll < vh * 0.72) {
        worldState.zone = 'hero';
      } else if (progress > 0.8) {
        worldState.zone = 'contact';
      } else if (scroll > vh * 1.95) {
        worldState.zone = 'work';
      } else {
        worldState.zone = 'content';
      }

      ScrollTrigger.update();
    });

    let prevTime = performance.now();
    const tick = (time: number) => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      if (!worldState.caseOpen && !worldState.overlay) {
        lenis.raf(time * 1000);
      }

      // Exponentially smooth scroll velocity (exact orchestrated.nl behavior)
      worldState.smoothScrollVel += (worldState.scrollVel - worldState.smoothScrollVel) * Math.min(1, dt * 8);
      worldState.scrollVel *= Math.pow(0.08, dt);

      audioEngine.tick(dt);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      if (mainLenisInstance === lenis) mainLenisInstance = null;
    };
  }, [enabled]);
}
