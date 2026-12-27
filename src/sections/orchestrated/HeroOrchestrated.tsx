import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { EASES } from '@/motion/eases';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode, subscribeWorld, worldState } from '@/motion/worldState';

interface HeroOrchestratedProps {
  ready: boolean;
  onOpenShowreel: () => void;
}

const HORIZON_WORDS = ['DECKCODE', 'WEB', 'EXPERIENCE', '3D'];

/**
 * Section 1 — Hero Banner (`100svh`) matching orchestrated.nl 1:1:
 * - ZERO ugly dark rectangular HTML box over the 3D logo! The reel video plays directly inside
 *   the 3D WebGL scene (`HoverVideoQuad` with 8-sample IGN radial godray blur & oval feathering)
 * - Clean transparent hover/click hitbox over the glowing 3D DeckCode emblem triggers the +10%
 *   3D spring scale, godray flare, and reveals crisp ethereal "PLAY ▶ REEL" typography
 * - Four spaced uppercase split-character horizon words glowing white on hover
 * - Bottom-center animated vertical wave "Scroll" indicator canvas (32x45)
 */
export function HeroOrchestrated({ ready, onOpenShowreel }: HeroOrchestratedProps) {
  const pinnedRef = useRef<HTMLDivElement | null>(null);
  const scrollWaveRef = useRef<HTMLCanvasElement | null>(null);
  const wordsWrapRef = useRef<HTMLDivElement | null>(null);
  const reelBtnRef = useRef<HTMLButtonElement | null>(null);
  const [overlayActive, setOverlayActive] = useState(false);

  useEffect(() => {
    return subscribeWorld(() => {
      setOverlayActive(worldState.overlay !== null);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (wordsWrapRef.current) {
      const chars = wordsWrapRef.current.querySelectorAll('.hero-split-char');
      gsap.fromTo(
        chars,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.022,
          ease: EASES.copyReveal,
          delay: 0.22,
        },
      );
    }
    // Exact orchestrated.nl PLAY ▷ REEL staggered entrance: PLAY (-10px), circle (scale 0.6, +0.04s), REEL (+10px, +0.08s)
    if (reelBtnRef.current) {
      const playEl = reelBtnRef.current.querySelector('[data-reel-play]');
      const circleEl = reelBtnRef.current.querySelector('[data-reel-circle]');
      const reelEl = reelBtnRef.current.querySelector('[data-reel-word]');
      gsap.fromTo(
        reelBtnRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.25, delay: 0.62, ease: 'power2.out' },
      );
      if (playEl) {
        gsap.fromTo(playEl, { x: -10, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, delay: 0.62, ease: EASES.jorisOut });
      }
      if (circleEl) {
        gsap.fromTo(circleEl, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, delay: 0.66, ease: EASES.jorisOut });
      }
      if (reelEl) {
        gsap.fromTo(reelEl, { x: 10, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, delay: 0.70, ease: EASES.jorisOut });
      }
    }
  }, [ready]);

  // Smooth pinned opacity fade on scroll + vertical Scroll indicator wave canvas (`32x45`)
  useEffect(() => {
    const canvas = scrollWaveRef.current;
    const ctx = canvas?.getContext('2d') ?? null;

    if (canvas && ctx) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = 32 * dpr;
      canvas.height = 45 * dpr;
      ctx.scale(dpr, dpr);
    }

    let rafId = 0;
    let t = 0;

    const draw = () => {
      t += 0.045;
      const opacity = worldState.overlay ? 0 : Math.max(0, 1 - worldState.heroProgress * 3.8);

      if (pinnedRef.current) {
        pinnedRef.current.style.opacity = String(opacity);
        pinnedRef.current.style.pointerEvents = opacity > 0.15 ? 'auto' : 'none';
      }

      // Subtle GPU foreground counter-parallax on mobile gyroscope
      if (worldState.gyroActive && opacity > 0.02) {
        const gx = worldState.gyroX;
        const gy = worldState.gyroY;
        if (reelBtnRef.current) {
          reelBtnRef.current.style.transform = `translate3d(${(-gx * 10).toFixed(2)}px, ${(gy * 7).toFixed(2)}px, 0)`;
        }
        if (wordsWrapRef.current) {
          wordsWrapRef.current.style.transform = `translate3d(${(-gx * 14).toFixed(2)}px, ${(gy * 5).toFixed(2)}px, 0)`;
        }
      } else {
        if (reelBtnRef.current && reelBtnRef.current.style.transform) {
          reelBtnRef.current.style.transform = '';
        }
        if (wordsWrapRef.current && wordsWrapRef.current.style.transform) {
          wordsWrapRef.current.style.transform = '';
        }
      }

      if (ctx) {
        ctx.clearRect(0, 0, 32, 45);
        if (opacity > 0.02) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.62 * opacity})`;
          ctx.lineWidth = 1.25;
          ctx.lineCap = 'round';
          for (let y = 0; y <= 45; y++) {
            const n = y / 45;
            const x = 16 + Math.sin(n * Math.PI * 2.2 - t) * 2.2 * Math.sin(n * Math.PI);
            if (y === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <section
      className="relative z-10 h-[100svh] w-full select-none"
      aria-label="DeckCode Hero 3D"
    >
      {/* Pinned hero interactive layer — fades smoothly while 3D camera pitches 90° down onto rocky floor */}
      <div
        ref={pinnedRef}
        className={`fixed inset-0 z-20 flex h-[100svh] w-full flex-col items-center justify-center px-6 transition-opacity duration-300 ${
          overlayActive ? 'pointer-events-none opacity-0' : ''
        }`}
      >
        {/* Pure ethereal transparent hitbox over the 3D DeckCode Logo + 3D HoverVideoQuad (NO ugly box!) */}
        <button
          ref={reelBtnRef}
          type="button"
          onClick={() => {
            audioEngine.unlock();
            onOpenShowreel();
          }}
          onPointerEnter={() => {
            worldState.logoHovered = true;
            setCursorMode('ring');
            audioEngine.trigger('hover', 0.5);
          }}
          onPointerLeave={() => {
            worldState.logoHovered = false;
            setCursorMode('default');
            audioEngine.trigger('hoverOut', 0.5);
          }}
          className="group relative mt-[-4.5vh] flex h-[28svh] w-[42svh] max-w-[82vw] cursor-pointer items-center justify-center rounded-full bg-transparent transition-transform duration-500"
          aria-label="Assistir Showreel DeckCode"
        >
          <span className="flex items-center gap-4 text-white drop-shadow-[0_1px_12px_rgba(0,0,0,0.92)] transition-all duration-400 group-hover:scale-105">
            <span data-reel-play className="ui-micro tracking-[0.18em] text-white/95">PLAY</span>
            <span data-reel-circle className="flex h-9 w-9 items-center justify-center rounded-full border border-white/75 bg-black/35 backdrop-blur-[4px] transition-all duration-300 group-hover:scale-110 group-hover:border-white group-hover:bg-black/50">
              <svg viewBox="0 0 12 14" className="ml-0.5 h-3 w-3 fill-white" aria-hidden="true">
                <path d="M1 1.2L11 7L1 12.8V1.2Z" />
              </svg>
            </span>
            <span data-reel-word className="ui-micro tracking-[0.18em] text-white/95">REEL</span>
          </span>
        </button>

        {/* Four spaced split-character horizon words matching ORCHESTRATED | IMMERSIVE | MOTION | DESIGN */}
        <div
          ref={wordsWrapRef}
          className="pointer-events-auto absolute inset-x-0 bottom-[22svh] mx-auto flex w-full max-w-[1160px] items-center justify-between gap-2 px-4 sm:px-6 md:px-14"
        >
          {HORIZON_WORDS.map((word) => (
            <span
              key={word}
              className="group/word cursor-default text-[9.5px] font-medium tracking-[0.08em] uppercase sm:text-[13px] sm:tracking-[0.14em] md:text-[14px]"
            >
              {word.split('').map((ch, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="hero-split-char group-hover/word:text-white/75"
                  onPointerEnter={() => audioEngine.trigger('hover', 0.35 + idx * 0.04)}
                >
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </div>

        {/* Bottom-center Scroll indicator */}
        <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1.5">
          <span className="text-[12px] font-medium tracking-[0.04em] text-white/65">Scroll</span>
          <canvas ref={scrollWaveRef} className="h-[45px] w-[32px]" />
        </div>
      </div>
    </section>
  );
}
