import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { BRAND } from '@/data/brand';
import { DeckCodeWordmark } from '@/components/ui/DeckCodeLogo';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { FloatingWhatsAppButton } from '@/components/ui/FloatingWhatsAppButton';
import { SoundToggleWave } from '@/components/audio/SoundToggleWave';
import { TextureBackdropLayers } from '@/components/ui/TextureBackdropLayers';
import { CreditsModal } from '@/components/overlays/CreditsModal';
import { TransitionLink } from '@/components/chrome/RouteTransitionProvider';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { gyroController } from '@/motion/gyroscopeController';
import { notifyWorldChange, setCursorMode, worldState } from '@/motion/worldState';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import { GroundRaymarchEngine } from '@/webgl/ground/GroundRaymarchEngine';

interface LayoutProps {
  children: ReactNode;
}

const FOOTER_WHATSAPP_URL = buildWhatsAppUrl(
  'Olá Caio! Estava usando as ferramentas gratuitas da DeckCode e gostaria de conversar sobre um projeto.',
);

/**
 * Unified Shell Layout:
 * - Starts global gyroscope controller, Web Audio first-gesture unlock, CustomCursor,
 *   and persistent bottom-right SoundToggleWave across ALL routes.
 * - On "/" and "/portfolio/*": renders immersive obsidian canvas handled by HomePage.
 * - On "/ferramentas/*" and utility routes: mounts living animated volcanic rock texture
 *   (`GroundRaymarchEngine` with `ambientMotion: true`) + multi-layer `TextureBackdropLayers`
 *   + identical floating DeckCode chrome (`deckCode` wordmark + floating frosted hamburger `☰`
 *   opening the fullscreen GSAP `CreditsModal` Bento menu).
 */
export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const utilityGroundCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [utilityMenuOpen, setUtilityMenuOpen] = useState(false);

  const isImmersiveHome =
    location.pathname === '/' || location.pathname.startsWith('/portfolio');

  // Global gyroscope & first-gesture Web Audio unlock across the entire app
  useEffect(() => {
    gyroController.start();

    const unlockOnce = () => {
      audioEngine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    return () => {
      gyroController.stop();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Close utility Bento menu automatically when navigating to another route
  useEffect(() => {
    setUtilityMenuOpen(false);
    if (!isImmersiveHome) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [location.pathname, isImmersiveHome]);

  // Keep worldState.overlay + HTML scroll lock synchronized on utility routes
  useEffect(() => {
    if (isImmersiveHome) return;
    worldState.overlay = utilityMenuOpen ? 'credits' : null;
    if (utilityMenuOpen) {
      document.documentElement.dataset.overlayOpen = 'true';
    } else {
      delete document.documentElement.dataset.overlayOpen;
    }
    notifyWorldChange();

    return () => {
      delete document.documentElement.dataset.overlayOpen;
      worldState.overlay = null;
      notifyWorldChange();
    };
  }, [utilityMenuOpen, isImmersiveHome]);

  // Mount living animated volcanic rocky relief on all utility / tools routes
  useEffect(() => {
    if (isImmersiveHome) return;
    const canvas = utilityGroundCanvasRef.current;
    if (!canvas) return;

    const engine = new GroundRaymarchEngine(canvas, {
      alwaysVisible: true,
      presenceLevel: 0.92,
      ambientMotion: true,
    });

    return () => {
      engine.dispose();
    };
  }, [isImmersiveHome]);

  const handleOpenUtilityMenu = useCallback(() => {
    audioEngine.unlock();
    audioEngine.trigger('creditsIn');
    setUtilityMenuOpen(true);
  }, []);

  const handleCloseUtilityMenu = useCallback(() => {
    audioEngine.trigger('creditsOut');
    setUtilityMenuOpen(false);
  }, []);

  if (isImmersiveHome) {
    return (
      <div className="relative min-h-screen bg-[#0A0A0A] text-white">
        <main id="conteudo-principal">{children}</main>
        <FloatingWhatsAppButton />
        <SoundToggleWave />
        <CustomCursor />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#0A0A0A] text-white">
      {/* 1. Living WebGL2 Volcanic Rock Relief with Ambient Drift & Cursor Lantern */}
      <canvas
        ref={utilityGroundCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />

      {/* 2. Animated Atmospheric Volumetric Glows + Dot Matrix Sheen + Analog Film Grain */}
      <TextureBackdropLayers />

      {/* 3. Persistent Floating DeckCode Chrome (matching HomePage 1:1) */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-[9150] flex items-center justify-between px-6 py-6 md:px-10 md:py-8"
        aria-label="Navegação principal"
      >
        <TransitionLink
          to="/"
          aria-label="deckCode — voltar ao início"
          className={`pointer-events-auto flex items-center text-white transition-all duration-300 hover:opacity-85 ${
            utilityMenuOpen
              ? 'pointer-events-none -translate-y-2 opacity-0'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <DeckCodeWordmark height={17} className="h-[14px] md:h-[16px]" />
        </TransitionLink>

        <button
          type="button"
          onClick={handleOpenUtilityMenu}
          onPointerEnter={() => {
            setCursorMode('ring');
            audioEngine.trigger('hover', 0.85);
          }}
          onPointerLeave={() => {
            setCursorMode('default');
            audioEngine.trigger('hoverOut', 0.85);
          }}
          aria-label="Abrir menu"
          className={`orc-glass group pointer-events-auto flex h-11 w-11 cursor-pointer flex-col items-center justify-center gap-[5px] rounded-full text-white transition-all duration-300 hover:scale-[1.06] md:h-12 md:w-12 ${
            utilityMenuOpen ? 'pointer-events-none scale-90 opacity-0' : 'opacity-100'
          }`}
        >
          <span className="h-[1.5px] w-4 rounded-full bg-white transition-transform duration-300 group-hover:translate-x-[1px]" />
          <span className="h-[1.5px] w-4 rounded-full bg-white/85 transition-transform duration-300 group-hover:-translate-x-[1px]" />
          <span className="h-[1.5px] w-4 rounded-full bg-white transition-transform duration-300 group-hover:translate-x-[1px]" />
        </button>
      </header>

      {/* 4. Page Content */}
      <main id="conteudo-principal" className="relative z-10 flex-1">
        {children}
      </main>

      {/* 5. Minimalist Studio Footer (keeps safe right/bottom clearance for floating MUTE wave) */}
      <footer className="relative z-10 mt-12 border-t border-white/10 bg-[#050608]/45 px-6 pt-7 pb-20 backdrop-blur-md md:py-7">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center justify-between gap-4 text-[12px] text-white/45 sm:flex-row md:pr-32">
          <span>
            © {new Date().getFullYear()} {BRAND.name} · {BRAND.location}
          </span>
          <nav className="flex items-center gap-5" aria-label="Links do rodapé">
            <TransitionLink
              to="/"
              className="ui-micro text-white/55 transition-colors hover:text-white"
            >
              Início
            </TransitionLink>
            <TransitionLink
              to="/ferramentas"
              className="ui-micro text-white/55 transition-colors hover:text-white"
            >
              Ferramentas
            </TransitionLink>
            <a
              href={FOOTER_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onPointerEnter={() => {
                setCursorMode('ring');
                audioEngine.trigger('hover', 0.45);
              }}
              onPointerLeave={() => setCursorMode('default')}
              className="ui-micro text-white/55 transition-colors hover:text-[#FFE3D6]"
            >
              WhatsApp
            </a>
          </nav>
        </div>
      </footer>

      {/* 6. Fullscreen GSAP Bento Menu + Floating WhatsApp + Global Sound Wave + Custom Cursor */}
      <CreditsModal open={utilityMenuOpen} onClose={handleCloseUtilityMenu} />
      <FloatingWhatsAppButton />
      <SoundToggleWave />
      <CustomCursor />
    </div>
  );
}
