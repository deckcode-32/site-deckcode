import { useEffect, useRef, useState } from 'react';
import { subscribeWorld, worldState } from '@/motion/worldState';

/**
 * Minimalist custom circular ring cursor matching orchestrated.nl (`CustomCursor`, z-index 9999).
 * Renders only on pointer:fine devices and smoothly expands when hovering interactive elements or cloth cards.
 */
export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState(worldState.cursorMode);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) return;

    const unsub = subscribeWorld(() => {
      setMode(worldState.cursorMode);
    });

    let rafId = 0;
    let rx = worldState.cursorX;
    let ry = worldState.cursorY;

    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(0.008, (now - (worldState.lastPointerMoveMs || now - 16)) / 1000);
      const dx = e.clientX - worldState.cursorX;
      const dy = e.clientY - worldState.cursorY;
      const dist = Math.hypot(dx, dy);
      const instSpeed = Math.min(1, dist / (dt * 1450));

      worldState.cursorX = e.clientX;
      worldState.cursorY = e.clientY;
      worldState.cursorNx = e.clientX / Math.max(1, window.innerWidth);
      worldState.cursorNy = e.clientY / Math.max(1, window.innerHeight);
      worldState.cursorSpeed += (instSpeed - worldState.cursorSpeed) * 0.35;
      worldState.lastPointerMoveMs = now;
      worldState.pointerInside = true;
      setVisible(true);
    };

    const onLeave = () => {
      worldState.pointerInside = false;
      setVisible(false);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    const loop = () => {
      // Decay cursor speed smoothly when stationary
      if (performance.now() - worldState.lastPointerMoveMs > 45) {
        worldState.cursorSpeed *= 0.86;
        if (worldState.cursorSpeed < 0.001) worldState.cursorSpeed = 0;
      }

      rx += (worldState.cursorX - rx) * 0.22;
      ry += (worldState.cursorY - ry) * 0.22;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${worldState.cursorX}px, ${worldState.cursorY}px, 0) translate(-50%, -50%)`;
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      unsub();
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!visible || mode === 'hidden') return null;

  const isExpanded = mode === 'ring' || mode === 'case' || worldState.clothIn > 0.2;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] hidden md:block">
      <div
        ref={ringRef}
        className="fixed top-0 left-0 rounded-full border border-white/80 transition-[width,height,border-color,background-color] duration-200 ease-out"
        style={{
          width: isExpanded ? 42 : 22,
          height: isExpanded ? 42 : 22,
          borderColor: isExpanded ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.42)',
          backgroundColor: mode === 'case' ? 'rgba(255,255,255,0.06)' : 'transparent',
          mixBlendMode: 'difference',
        }}
      />
      <div
        ref={dotRef}
        className="fixed top-0 left-0 h-1.5 w-1.5 rounded-full bg-white"
        style={{ mixBlendMode: 'difference' }}
      />
    </div>
  );
}
