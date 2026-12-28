import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { EASES } from '@/motion/eases';
import type { RouteTransitionKind } from '@/motion/routeTransitions';
import { useRouteTransition } from '@/hooks/useRouteTransition';

/**
 * Per-route GSAP entrance choreography synchronized with the route transition curtain.
 * Runs cleanly on direct loads, browser Back/Forward, and curtain transitions while honoring
 * `prefers-reduced-motion: reduce`.
 */
export function usePageEntrance(
  containerRef: RefObject<HTMLElement | null>,
  kind: RouteTransitionKind,
) {
  const { isTransitioning } = useRouteTransition();
  const initialDelayRef = useRef(isTransitioning ? 0.16 : 0.04);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || typeof window === 'undefined') return;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const d = initialDelayRef.current;

    const ctx = gsap.context(() => {
      const heroEls = root.querySelectorAll('[data-reveal-hero]');
      if (heroEls.length > 0) {
        gsap.fromTo(
          heroEls,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            stagger: 0.06,
            ease: EASES.copyReveal,
            delay: d,
            clearProps: 'transform',
          },
        );
      }

      if (kind === 'hub') {
        const cards = root.querySelectorAll('[data-reveal-card]');
        const art = root.querySelectorAll('[data-art-layer], [data-fan-layer]');
        const cta = root.querySelectorAll('[data-reveal-cta]');

        if (cards.length > 0) {
          gsap.fromTo(
            cards,
            { y: 36, scale: 0.97, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.78,
              stagger: 0.085,
              ease: EASES.copyReveal,
              delay: d + 0.09,
              clearProps: 'transform',
            },
          );
        }
        if (art.length > 0) {
          gsap.fromTo(
            art,
            { x: 18, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.84,
              stagger: 0.03,
              ease: EASES.copyReveal,
              delay: d + 0.22,
              clearProps: 'transform',
            },
          );
        }
        if (cta.length > 0) {
          gsap.fromTo(
            cta,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.72,
              ease: EASES.copyReveal,
              delay: d + 0.28,
              clearProps: 'transform',
            },
          );
        }
        return;
      }

      if (kind === 'clock') {
        const stage = root.querySelectorAll('[data-reveal-stage]');
        const table = root.querySelectorAll('[data-reveal-table]');

        if (stage.length > 0) {
          gsap.fromTo(
            stage,
            { y: 28, scale: 0.955, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.82,
              ease: EASES.copyReveal,
              delay: d + 0.09,
              clearProps: 'transform',
            },
          );
        }
        if (table.length > 0) {
          gsap.fromTo(
            table,
            { y: 28, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              ease: EASES.copyReveal,
              delay: d + 0.21,
              clearProps: 'transform',
            },
          );
        }
        return;
      }

      if (kind === 'prompts') {
        const config = root.querySelectorAll('[data-reveal-config]');
        const cards = root.querySelectorAll('[data-reveal-card]');

        if (config.length > 0) {
          gsap.fromTo(
            config,
            { y: 26, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.72,
              ease: EASES.copyReveal,
              delay: d + 0.08,
              clearProps: 'transform',
            },
          );
        }
        if (cards.length > 0) {
          gsap.fromTo(
            cards,
            { x: -16, y: 26, opacity: 0 },
            {
              x: 0,
              y: 0,
              opacity: 1,
              duration: 0.72,
              stagger: 0.06,
              ease: EASES.copyReveal,
              delay: d + 0.17,
              clearProps: 'transform',
            },
          );
        }
        return;
      }

      if (kind === 'qr') {
        const left = root.querySelectorAll('[data-reveal-left]');
        const right = root.querySelectorAll('[data-reveal-right]');

        if (left.length > 0) {
          gsap.fromTo(
            left,
            { x: -24, y: 16, opacity: 0 },
            {
              x: 0,
              y: 0,
              opacity: 1,
              duration: 0.78,
              ease: EASES.copyReveal,
              delay: d + 0.09,
              clearProps: 'transform',
            },
          );
        }
        if (right.length > 0) {
          gsap.fromTo(
            right,
            { x: 24, y: 16, opacity: 0 },
            {
              x: 0,
              y: 0,
              opacity: 1,
              duration: 0.78,
              ease: EASES.copyReveal,
              delay: d + 0.15,
              clearProps: 'transform',
            },
          );
        }
      }
    }, root);

    return () => ctx.revert();
  }, [containerRef, kind]);
}
