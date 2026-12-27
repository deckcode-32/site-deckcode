import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BRAND } from '@/data/brand';
import { DeckCodeWordmark } from '@/components/ui/DeckCodeLogo';
import { GyroPermissionPill } from '@/components/ui/GyroPermissionPill';
import { gyroController } from '@/motion/gyroscopeController';
import { worldState } from '@/motion/worldState';
import { GroundRaymarchEngine } from '@/webgl/ground/GroundRaymarchEngine';

interface LayoutProps {
  children: ReactNode;
}

/**
 * Shell Layout:
 * - Starts global gyroscope controller across ALL routes (mobile only; desktop unaffected)
 * - On "/" and "/portfolio/*" routes: renders immersive zero-chrome obsidian canvas (handled by HomePage / orchestrated chrome).
 * - On "/ferramentas/*" and utility routes: mounts persistent textured GroundRaymarchEngine + sleek minimal header.
 */
export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const utilityGroundCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isImmersiveHome =
    location.pathname === '/' || location.pathname.startsWith('/portfolio');

  useEffect(() => {
    gyroController.start();
    return () => {
      gyroController.stop();
    };
  }, []);

  useEffect(() => {
    if (!isImmersiveHome) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [location.pathname, isImmersiveHome]);

  useEffect(() => {
    if (isImmersiveHome) return;
    const canvas = utilityGroundCanvasRef.current;
    if (!canvas) return;

    const engine = new GroundRaymarchEngine(canvas, {
      alwaysVisible: true,
      presenceLevel: 0.72,
    });

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(0.008, (now - (worldState.lastPointerMoveMs || now - 16)) / 1000);
      const dist = Math.hypot(e.clientX - worldState.cursorX, e.clientY - worldState.cursorY);
      const instSpeed = Math.min(1, dist / (dt * 1450));
      worldState.cursorX = e.clientX;
      worldState.cursorY = e.clientY;
      worldState.cursorNx = e.clientX / Math.max(1, window.innerWidth);
      worldState.cursorNy = e.clientY / Math.max(1, window.innerHeight);
      worldState.cursorSpeed += (instSpeed - worldState.cursorSpeed) * 0.35;
      worldState.lastPointerMoveMs = now;
      worldState.pointerInside = true;
    };

    const onPointerLeave = () => {
      worldState.pointerInside = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      engine.dispose();
    };
  }, [isImmersiveHome]);

  if (isImmersiveHome) {
    return (
      <div className="relative min-h-screen bg-[#0A0A0A] text-white">
        <main id="conteudo-principal">{children}</main>
        <GyroPermissionPill />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#0A0A0A] text-white">
      <canvas
        ref={utilityGroundCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />

      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0A0A0A]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center transition-opacity hover:opacity-80" aria-label="DeckCode — início">
            <DeckCodeWordmark height={15} />
          </Link>

          <nav className="flex items-center gap-5">
            <Link to="/ferramentas" className="ui-micro text-white/70 transition-colors hover:text-white">
              FERRAMENTAS
            </Link>
            <Link
              to="/"
              className="orc-glass ui-micro rounded-full px-4 py-2 text-white/90 hover:text-white"
            >
              ← VOLTAR AO SITE
            </Link>
          </nav>
        </div>
      </header>

      <main id="conteudo-principal" className="relative z-10 flex-1">
        {children}
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-[#0A0A0A]/55 px-6 py-8 text-center text-[12px] text-[#818181] backdrop-blur-sm">
        © {new Date().getFullYear()} {BRAND.name} · {BRAND.location}
      </footer>

      <GyroPermissionPill />
    </div>
  );
}
