import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Multi-layer animated atmospheric texture backdrop rendered above `GroundRaymarchEngine`
 * across all DeckCode utility routes (`/ferramentas/*` & `404`):
 * 1. Drifting moonlit steel-blue (`#17345A`) + warm champagne-peach (`#FFE3D6`) volumetric glow orbs
 * 2. Slow traveling diagonal light sheen across an ultra-fine architectural dot grid
 * 3. Live stepped analog film grain using `/assets/webgl/blueNoise.webp`
 * 4. Soft studio edge vignette keeping frosted obsidian cards razor sharp
 *
 * Automatically pauses ambient animation under `prefers-reduced-motion: reduce` and keeps pointer
 * parallax restricted to `pointer: fine` devices for rock-solid mobile performance.
 */
export function TextureBackdropLayers() {
  const moonOrbRef = useRef<HTMLDivElement | null>(null);
  const peachOrbRef = useRef<HTMLDivElement | null>(null);
  const parallaxGroupRef = useRef<HTMLDivElement | null>(null);
  const dotGridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      if (moonOrbRef.current) {
        gsap.to(moonOrbRef.current, {
          x: 74,
          y: 44,
          scale: 1.14,
          opacity: 0.78,
          duration: 13,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }

      if (peachOrbRef.current) {
        gsap.to(peachOrbRef.current, {
          x: -68,
          y: -48,
          scale: 1.18,
          opacity: 0.56,
          duration: 11,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 0.8,
        });
      }

      if (dotGridRef.current) {
        gsap.to(dotGridRef.current, {
          backgroundPosition: '28px 28px',
          duration: 24,
          repeat: -1,
          ease: 'none',
        });
      }
    });

    const isFine = window.matchMedia('(pointer: fine)').matches;
    if (!isFine || !parallaxGroupRef.current) {
      return () => ctx.revert();
    }

    const qx = gsap.quickTo(parallaxGroupRef.current, 'x', { duration: 1.15, ease: 'power3.out' });
    const qy = gsap.quickTo(parallaxGroupRef.current, 'y', { duration: 1.15, ease: 'power3.out' });

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      qx(nx * -44);
      qy(ny * -32);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      ctx.revert();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
    >
      {/* 1. Animated Volumetric Glow Orbs (Moonlit Steel-Blue + Champagne-Peach) */}
      <div ref={parallaxGroupRef} className="absolute inset-0 will-change-transform">
        <div
          ref={moonOrbRef}
          className="absolute -top-[14%] -left-[10%] h-[560px] w-[680px] rounded-full opacity-55 blur-[130px] will-change-transform"
          style={{
            background:
              'radial-gradient(circle, rgba(23, 52, 90, 0.86) 0%, rgba(28, 66, 114, 0.34) 46%, rgba(0, 0, 0, 0) 76%)',
          }}
        />
        <div
          ref={peachOrbRef}
          className="absolute right-[-6%] bottom-[-12%] h-[500px] w-[580px] rounded-full opacity-42 blur-[135px] will-change-transform"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 227, 214, 0.32) 0%, rgba(23, 52, 90, 0.42) 48%, rgba(0, 0, 0, 0) 78%)',
          }}
        />
      </div>

      {/* 2. Ultra-fine Drifting Architectural Dot Matrix + Sweeping Light Sheen */}
      <div
        ref={dotGridRef}
        className="dc-dot-grid-layer absolute inset-0 opacity-45"
      />
      <div
        className="dc-grid-sheen absolute -inset-[35%] will-change-transform"
        style={{
          background:
            'linear-gradient(115deg, transparent 36%, rgba(255, 227, 214, 0.045) 48%, rgba(126, 200, 255, 0.035) 54%, transparent 66%)',
        }}
      />

      {/* 3. Animated Analog Blue-Noise Film Grain Texture */}
      <div className="dc-noise-overlay absolute inset-0" />

      {/* 4. Soft Obsidian Vignette framing center content */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 84% 78% at 50% 46%, rgba(5, 7, 10, 0.08) 0%, rgba(4, 5, 8, 0.62) 100%)',
        }}
      />
    </div>
  );
}
