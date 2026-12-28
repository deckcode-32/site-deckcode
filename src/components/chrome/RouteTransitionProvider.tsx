import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Link, useLocation, useNavigate, type LinkProps } from 'react-router-dom';
import gsap from 'gsap';
import { EASES } from '@/motion/eases';
import {
  getRouteTransitionMeta,
  normalizePathname,
  type RouteTransitionMeta,
} from '@/motion/routeTransitions';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { getMainLenis } from '@/hooks/useDualLenis';
import {
  RouteTransitionContext,
  useRouteTransition,
  type NavigateTransitionOptions,
  type RouteTransitionContextValue,
} from '@/hooks/useRouteTransition';
import { setCursorMode } from '@/motion/worldState';

/**
 * Full-app GSAP cinematic curtain transition provider:
 * - Covers the viewport smoothly with an obsidian shutter (`#030406`), route-specific accent beam,
 *   and tracked micro-label while swapping lazy-loaded routes behind the veil.
 * - Lifts cleanly in sync with `usePageEntrance` so every route has its own signature reveal.
 * - Respects `prefers-reduced-motion: reduce` and preserves browser Back/Forward + Ctrl/Cmd-click.
 */
export function RouteTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();

  const curtainRef = useRef<HTMLDivElement | null>(null);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const busyRef = useRef(false);
  const waitingRevealRef = useRef(false);
  const pendingScrollSelectorRef = useRef<string | null>(null);

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [revealSeq, setRevealSeq] = useState(0);
  const [meta, setMeta] = useState<RouteTransitionMeta>(() =>
    getRouteTransitionMeta(location.pathname),
  );

  const liftCurtain = useCallback(() => {
    const curtain = curtainRef.current;
    const beam = beamRef.current;
    const label = labelRef.current;

    setRevealSeq((s) => s + 1);

    if (!curtain) {
      busyRef.current = false;
      waitingRevealRef.current = false;
      setIsTransitioning(false);
      return;
    }

    audioEngine.trigger('confirm', 0.25);

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(curtain, { display: 'none', yPercent: 100 });
        busyRef.current = false;
        waitingRevealRef.current = false;
        setIsTransitioning(false);

        const scrollSelector = pendingScrollSelectorRef.current;
        pendingScrollSelectorRef.current = null;
        if (scrollSelector) {
          window.setTimeout(() => {
            getMainLenis()?.scrollTo(scrollSelector, { duration: 1.25 });
          }, 120);
        }
      },
    });

    if (label) {
      tl.to(label, { y: -12, opacity: 0, duration: 0.22, ease: 'power2.in' }, 0);
    }
    if (beam) {
      tl.to(beam, { scaleX: 0.35, opacity: 0, duration: 0.24, ease: 'power2.in' }, 0);
    }
    tl.to(
      curtain,
      {
        yPercent: -100,
        duration: 0.52,
        ease: EASES.vinnieInOut,
      },
      0.06,
    );
  }, []);

  // Once React Router commits the new pathname while curtain is down, lift it after DOM settles
  useEffect(() => {
    if (!waitingRevealRef.current) return;

    let raf1 = 0;
    let raf2 = 0;
    let timer = 0;

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        timer = window.setTimeout(() => {
          liftCurtain();
        }, 70);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [location.pathname, liftCurtain]);

  const navigateWithTransition = useCallback(
    (to: string, options?: NavigateTransitionOptions) => {
      const targetNorm = normalizePathname(to);
      const currentNorm = normalizePathname(location.pathname);

      if (targetNorm === currentNorm) {
        if (options?.scrollToSelector) {
          getMainLenis()?.scrollTo(options.scrollToSelector, { duration: 1.2 });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      if (busyRef.current) return;

      const reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduced || !curtainRef.current) {
        navigate(to);
        if (options?.scrollToSelector) {
          window.setTimeout(() => {
            getMainLenis()?.scrollTo(options.scrollToSelector!, { duration: 0.6 });
          }, 120);
        }
        return;
      }

      busyRef.current = true;
      setIsTransitioning(true);
      setCursorMode('default');
      pendingScrollSelectorRef.current = options?.scrollToSelector ?? null;

      const nextMeta = getRouteTransitionMeta(to);
      setMeta(nextMeta);
      audioEngine.trigger('hover', 0.45);

      const curtain = curtainRef.current;
      const beam = beamRef.current;
      const label = labelRef.current;

      gsap.killTweensOf([curtain, beam, label]);
      gsap.set(curtain, { display: 'flex', yPercent: 100 });
      if (beam) gsap.set(beam, { scaleX: 0.15, opacity: 0 });
      if (label) gsap.set(label, { y: 14, opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          waitingRevealRef.current = true;
          delete document.documentElement.dataset.overlayOpen;
          delete document.documentElement.dataset.caseOpen;
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          navigate(to);
        },
      });

      tl.to(curtain, {
        yPercent: 0,
        duration: 0.36,
        ease: EASES.jorisOut,
      });

      if (beam) {
        tl.to(
          beam,
          { scaleX: 1, opacity: 1, duration: 0.32, ease: EASES.copyReveal },
          0.12,
        );
      }
      if (label) {
        tl.to(
          label,
          { y: 0, opacity: 1, duration: 0.28, ease: EASES.copyReveal },
          0.14,
        );
      }
    },
    [location.pathname, navigate],
  );

  const value = useMemo<RouteTransitionContextValue>(
    () => ({ navigateWithTransition, isTransitioning, revealSeq }),
    [navigateWithTransition, isTransitioning, revealSeq],
  );

  return (
    <RouteTransitionContext.Provider value={value}>
      {children}

      {/* Fullscreen Obsidian GSAP Route Transition Curtain */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        style={{ display: 'none' }}
        className="pointer-events-none fixed inset-0 z-[9700] flex-col items-center justify-center overflow-hidden bg-[#030406] text-white will-change-transform"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            background:
              'radial-gradient(ellipse 68% 54% at 50% 48%, rgba(23, 52, 90, 0.34), rgba(3, 4, 6, 0) 74%)',
          }}
        />
        <div
          ref={labelRef}
          className="relative z-10 flex flex-col items-center gap-2.5 text-center"
        >
          <span className="ui-micro tracking-[0.22em] text-white/45">{meta.eyebrow}</span>
          <span className="text-[clamp(1.25rem,2.4vw,2rem)] font-medium tracking-[-0.04em] text-white">
            {meta.label}
          </span>
        </div>
        <div
          ref={beamRef}
          className="relative z-10 mt-5 h-[1px] w-[min(320px,62vw)] origin-center"
          style={{ background: meta.accentGradient }}
        />
      </div>
    </RouteTransitionContext.Provider>
  );
}

/**
 * Drop-in React Router Link replacement that triggers the GSAP curtain transition
 * while preserving normal browser modifier clicks (Ctrl/Cmd/Shift/Middle click).
 */
export function TransitionLink({
  to,
  onClick,
  onPointerEnter,
  onPointerLeave,
  ...rest
}: LinkProps) {
  const { navigateWithTransition } = useRouteTransition();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === '_blank'
    ) {
      return;
    }
    if (typeof to === 'string') {
      e.preventDefault();
      navigateWithTransition(to);
    }
  };

  return (
    <Link
      to={to}
      onClick={handleClick}
      onPointerEnter={(e) => {
        setCursorMode('ring');
        audioEngine.trigger('hover', 0.35);
        onPointerEnter?.(e);
      }}
      onPointerLeave={(e) => {
        setCursorMode('default');
        onPointerLeave?.(e);
      }}
      {...rest}
    />
  );
}
