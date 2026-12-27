import { useEffect, useState } from 'react';
import { DeckCodeWordmark } from '@/components/ui/DeckCodeLogo';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { getMainLenis } from '@/hooks/useDualLenis';
import { setCursorMode, subscribeWorld, worldState } from '@/motion/worldState';

interface TopChromeProps {
  onOpenCredits: () => void;
}

/**
 * Persistent top chrome:
 * - Top-left (Hero): Pure white official "deckCode" wordmark (no icon)
 * - Top-right (Floating across entire site): Frosted-glass Hamburger menu button opening the Bento Menu
 */
export function TopChrome({ onOpenCredits }: TopChromeProps) {
  const [pastHero, setPastHero] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState(worldState.overlay);

  useEffect(() => {
    const checkScroll = () => {
      const vh = window.innerHeight || 900;
      setPastHero(worldState.scrollY > vh * 0.34);
    };
    const unsub = subscribeWorld(() => {
      setActiveOverlay(worldState.overlay);
    });
    let rafId = 0;
    const poll = () => {
      checkScroll();
      rafId = requestAnimationFrame(poll);
    };
    rafId = requestAnimationFrame(poll);
    return () => {
      unsub();
      cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToTop = () => {
    audioEngine.trigger('hover', 0.15);
    getMainLenis()?.scrollTo(0, { duration: 1.4 });
  };

  const overlayOpen = activeOverlay !== null;
  const showLeftLogo = !pastHero && !overlayOpen;

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-[9150] flex items-center justify-between px-6 py-6 md:px-10 md:py-8"
      aria-label="Navegação principal"
    >
      {/* Top-left Pure White Official "deckCode" Wordmark (no icon, visible in Hero) */}
      <button
        type="button"
        onClick={scrollToTop}
        onPointerEnter={() => {
          setCursorMode('ring');
          audioEngine.trigger('hover', 0.15);
        }}
        onPointerLeave={() => {
          setCursorMode('default');
          audioEngine.trigger('hoverOut', 0.15);
        }}
        className={`pointer-events-auto flex cursor-pointer items-center text-white transition-all duration-500 hover:opacity-85 ${
          showLeftLogo
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
        aria-label="deckCode — voltar ao topo"
      >
        <DeckCodeWordmark height={17} className="h-[14px] md:h-[16px]" />
      </button>

      {/* Top-right: Persistent floating hamburger menu button across the entire site */}
      <button
        type="button"
        onClick={() => {
          audioEngine.unlock();
          onOpenCredits();
        }}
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
          overlayOpen ? 'pointer-events-none scale-90 opacity-0' : 'opacity-100'
        }`}
      >
        <span className="h-[1.5px] w-4 rounded-full bg-white transition-transform duration-300 group-hover:translate-x-[1px]" />
        <span className="h-[1.5px] w-4 rounded-full bg-white/85 transition-transform duration-300 group-hover:-translate-x-[1px]" />
        <span className="h-[1.5px] w-4 rounded-full bg-white transition-transform duration-300 group-hover:translate-x-[1px]" />
      </button>
    </header>
  );
}
