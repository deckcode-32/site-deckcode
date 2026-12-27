import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { DECKCODE_MARK_PATHS } from '@/data/brand';
import { EASES } from '@/motion/eases';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { gyroController } from '@/motion/gyroscopeController';
import { notifyWorldChange, worldState } from '@/motion/worldState';

interface PreloaderScreenProps {
  assetProgress: number; // 0..1
  onComplete: () => void;
}

/**
 * Exact 1:1 replica of orchestrated.nl's SitePreloader (`tw`, `tv`, `tu`, `ta`):
 * - Layout: fullscreen #000000, padding 40px desktop / 60px 60px 92px mobile
 * - Emblem (.logo): anchored at top 43.2%, height 17%, pure solid #FFFFFF (NO glow during load).
 *   Inner motion layer starts at yPercent: 40, scale: 0.55 (visually dead-center at 50% Y).
 * - Progress row (.loading): "LOADING" left, tabular-nums counter right (15px, muted-white).
 * - Sound prompt (.soundLine): 12px rgba(255,255,255,0.45), 4px white dot, 14px gap; fades out
 *   immediately (0.3s power2.out) when clicking anywhere on the preloader.
 * - Exact build-up shake & launch pop transition:
 *   * Phase A (0.00 -> 0.40s): accelerating jitter 2Hz -> 15Hz (quintic envelope p^5),
 *     x/y shake + 2deg tilt, swell scale 0.55 -> 0.583.
 *   * Phase B (0.40 -> 0.52s, power2.in): zeroes shake, launches emblem upward
 *     yPercent: 40 -> 0 (50% -> 43.2%) & scale: 0.583 -> 1.0.
 *   * Phase C (0.504s): fires audioEngine.trigger('intro') + releases 3D WebGL Hero intro
 *     (which starts with the 3D flip-in + 1.0 bloom spike!).
 *   * Wrapper fades out over 0.2s (`jorisOut`).
 */
export function PreloaderScreen({ assetProgress, onComplete }: PreloaderScreenProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);
  const logoMotionRef = useRef<HTMLDivElement | null>(null);
  const logoShakeRef = useRef<HTMLDivElement | null>(null);
  const loadingRowRef = useRef<HTMLDivElement | null>(null);
  const soundLineRef = useRef<HTMLButtonElement | null>(null);

  const [displayPct, setDisplayPct] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const manualRef = useRef(0);
  const actualRef = useRef(0);
  const finishedRef = useRef(false);
  const soundHiddenRef = useRef(false);
  const isTouch =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  // Keep latest actual asset progress
  useEffect(() => {
    actualRef.current = Math.max(actualRef.current, Math.min(1, assetProgress));
    setDisplayPct(Math.round(manualRef.current * actualRef.current * 100));
  }, [assetProgress]);

  // Exact mount reveal sequence + minimum 0.8s linear manual ramp
  useEffect(() => {
    const logo = logoRef.current;
    const row = loadingRowRef.current;
    const soundLine = soundLineRef.current;

    if (logo) {
      gsap.to(logo, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' });
    }
    if (row) {
      gsap.to(row, { autoAlpha: 1, duration: 0.5, delay: 0.1, ease: 'power2.out' });
    }
    if (soundLine && !soundHiddenRef.current) {
      gsap.to(soundLine, { autoAlpha: 1, duration: 0.5, delay: 0.3, ease: 'power2.out' });
    }

    const rampObj = { x: 0 };
    const rampTween = gsap.to(rampObj, {
      x: 1,
      duration: 0.8,
      ease: 'none',
      onUpdate: () => {
        manualRef.current = rampObj.x;
        setDisplayPct(Math.round(manualRef.current * actualRef.current * 100));
      },
    });

    return () => {
      rampTween.kill();
    };
  }, []);

  // Trigger exact shake + launch pop -> 3D WebGL handoff when assets reach 100% (safety cap 2.6s)
  useEffect(() => {
    const runExitSequence = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      actualRef.current = 1;
      manualRef.current = 1;
      setDisplayPct(100);

      // Hide sound prompt cleanly if still visible
      if (soundLineRef.current && !soundHiddenRef.current) {
        soundHiddenRef.current = true;
        gsap.to(soundLineRef.current, {
          autoAlpha: 0,
          duration: 0.3,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      }

      // Fade out LOADING + counter row over 0.4s (`12 / 30` frames, jorisOut)
      if (loadingRowRef.current) {
        gsap.to(loadingRowRef.current, {
          autoAlpha: 0,
          duration: 0.4,
          ease: EASES.jorisOut,
          overwrite: 'auto',
        });
      }

      const reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const releaseTo3D = () => {
        worldState.preloaderDone = true;
        worldState.introProgress = 1;
        notifyWorldChange();
        audioEngine.trigger('intro');

        // Instant swap: hide 2D SVG emblem right as 3D WebGL logo takes over with bloom spike
        if (logoRef.current) {
          gsap.set(logoRef.current, { autoAlpha: 0, overwrite: 'auto' });
        }

        // Wrapper fades out over 0.2s (`6 / 30` frames, jorisOut)
        if (rootRef.current) {
          gsap.to(rootRef.current, {
            autoAlpha: 0,
            duration: 0.2,
            ease: EASES.jorisOut,
            onComplete: () => {
              setDismissed(true);
              onComplete();
            },
          });
        } else {
          setDismissed(true);
          onComplete();
        }
      };

      if (reduced || !logoMotionRef.current || !logoShakeRef.current) {
        if (logoMotionRef.current) {
          gsap.set(logoMotionRef.current, { yPercent: 0, y: 0, scale: 1 });
        }
        releaseTo3D();
        return;
      }

      const motionEl = logoMotionRef.current;
      const shakeEl = logoShakeRef.current;

      // Exact constants from orchestrated.nl (`ta` in _app.js)
      const startScale = 0.55;
      const shakeDuration = 0.4;
      const shakeAmount = 0.05;
      const shakeRotation = 2;
      const shakeFreqStart = 2;
      const shakeFreqEnd = 15;
      const shakeSwell = 0.06;
      const popDuration = 0.12;
      const launchLead = 0.016;

      let phase = 0;
      let prevTime = performance.now();
      let shakeRaf = 0;
      const startTime = prevTime;

      const tickShake = () => {
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;
        const p = Math.min(1, (now - startTime) / (shakeDuration * 1000));

        // Linear frequency sweep 2 Hz -> 15 Hz with quintic amplitude ramp p^5
        const freq = shakeFreqStart + (shakeFreqEnd - shakeFreqStart) * p;
        phase += Math.PI * 2 * freq * dt;
        const c = Math.pow(p, 5);
        const d = c * shakeAmount * (motionEl.offsetHeight || 120);

        const sx = d * Math.sin(phase);
        const sy = 0.7 * d * Math.sin(1.37 * phase + 1.7);
        const rot = c * shakeRotation * Math.sin(0.83 * phase + 0.4);
        const swScale = startScale * (1 + shakeSwell * c);

        shakeEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) rotate(${rot}deg)`;
        motionEl.style.transform = `translateY(40%) scale(${swScale})`;

        if (p < 1) {
          shakeRaf = requestAnimationFrame(tickShake);
        } else {
          // Phase B — Launch Pop (0.12s power2.in): zero shake, launch yPercent 40% -> 0% & scale 0.583 -> 1.0
          shakeEl.style.transform = 'translate3d(0px, 0px, 0) rotate(0deg)';
          gsap.fromTo(
            motionEl,
            { yPercent: 40, scale: startScale * (1 + shakeSwell) },
            {
              yPercent: 0,
              scale: 1,
              duration: popDuration,
              ease: 'power2.in',
              overwrite: 'auto',
            },
          );
          // Phase C — Release 3D WebGL & intro audio 16ms before pop completes
          window.setTimeout(releaseTo3D, Math.max(0, (popDuration - launchLead) * 1000));
        }
      };

      shakeRaf = requestAnimationFrame(tickShake);
      return () => cancelAnimationFrame(shakeRaf);
    };

    if (assetProgress >= 0.99) {
      const id = window.setTimeout(runExitSequence, 820);
      return () => window.clearTimeout(id);
    }
    const safetyId = window.setTimeout(runExitSequence, 2500);
    return () => window.clearTimeout(safetyId);
  }, [assetProgress, onComplete]);

  if (dismissed) return null;

  const handleEnableSound = () => {
    audioEngine.unlock();
    audioEngine.setMuted(false);
    if (worldState.gyroNeedsPermission && worldState.gyroPermission === 'prompt') {
      void gyroController.requestPermission();
    }
    if (!soundHiddenRef.current && soundLineRef.current) {
      soundHiddenRef.current = true;
      gsap.to(soundLineRef.current, {
        autoAlpha: 0,
        duration: 0.3,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  };

  const floorPct = Math.floor(displayPct / 10) * 10;

  return (
    <div
      ref={rootRef}
      onClick={handleEnableSound}
      className="fixed inset-0 z-[9800] grid h-[100svh] w-screen cursor-pointer place-items-center bg-black px-[60px] pt-[60px] pb-[92px] text-white select-none md:p-[40px]"
      role="status"
      aria-live="polite"
      aria-label="Carregando experiência DeckCode"
    >
      {/* Screen-reader progress semantics matching orchestrated.nl */}
      <div className="sr-only">
        <progress aria-label="Carregando o site" aria-busy={floorPct < 100} max={100} value={floorPct} />
        <p aria-live="polite">{floorPct < 100 ? `${floorPct}%` : 'Carregamento concluído'}</p>
      </div>

      {/* Centered Emblem Frame anchored at top: 43.2%, height: 17% (yPercent: 40 puts it dead center at 50%) */}
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <div
          ref={logoRef}
          className="invisible absolute top-[43.2%] left-1/2 h-[17%] -translate-x-1/2 -translate-y-1/2 opacity-0"
          style={{ aspectRatio: '106 / 121' }}
        >
          <div
            ref={logoMotionRef}
            className="h-full w-full will-change-transform"
            style={{ transform: 'translateY(40%) scale(0.55)' }}
          >
            <div ref={logoShakeRef} className="h-full w-full will-change-transform">
              <svg
                viewBox={DECKCODE_MARK_PATHS.viewBox}
                className="block h-full w-full"
                fill="none"
              >
                <path d={DECKCODE_MARK_PATHS.cyanWave} fill="#FFFFFF" />
                <path d={DECKCODE_MARK_PATHS.silverWave} fill="#FFFFFF" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Exact Sound Prompt matching .SitePreloader_soundLine */}
      <button
        ref={soundLineRef}
        type="button"
        className="invisible fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] left-1/2 z-[1] flex -translate-x-[calc(50%+9px)] cursor-pointer items-center gap-[14px] border-0 bg-none px-3 py-2 text-[11px] font-normal tracking-[0.01em] whitespace-nowrap text-white/45 opacity-0 md:text-[12px]"
      >
        <span className="h-[4px] w-[4px] shrink-0 rounded-full bg-white" aria-hidden="true" />
        <span>{isTouch ? 'Toque para ativar o som' : 'Clique para ativar o som'}</span>
      </button>

      {/* Loading Label + Counter Row matching .SitePreloader_loading */}
      <div
        ref={loadingRowRef}
        className="invisible relative flex h-full w-full flex-col items-center justify-between opacity-0 md:flex-row"
      >
        <span className="text-[15px] font-medium tracking-[0.06em] text-[#818181] uppercase">
          LOADING
        </span>
        <span className="tabular-nums text-[clamp(2rem,4vw,3.125rem)] font-medium leading-[1.2] text-white md:text-[15px]">
          {displayPct}
        </span>
      </div>
    </div>
  );
}
