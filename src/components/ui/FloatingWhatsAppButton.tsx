import { useEffect, useState } from 'react';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode, subscribeWorld, worldState } from '@/motion/worldState';

const FLOATING_WHATSAPP_URL = buildWhatsAppUrl(
  'Olá Caio! Estava navegando pelo site da DeckCode e gostaria de conversar sobre um projeto.',
);

/**
 * Floating WhatsApp button matching DeckCode's obsidian frosted-glass chrome (`orc-glass`):
 * - Anchored bottom-left mirroring the circular hamburger button (`h-11 w-11 md:h-12 md:w-12`)
 * - Crisp monochrome white WhatsApp glyph with subtle live emerald status dot
 * - Fades out gracefully whenever a fullscreen overlay (Bento Menu, Case Modal, Showreel) is open
 */
export function FloatingWhatsAppButton() {
  const [overlayOpen, setOverlayOpen] = useState(() => worldState.overlay !== null);

  useEffect(() => {
    const sync = () => {
      setOverlayOpen(worldState.overlay !== null);
    };
    sync();
    return subscribeWorld(sync);
  }, []);

  return (
    <a
      href={FLOATING_WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Conversar no WhatsApp com a DeckCode"
      title="Fale no WhatsApp"
      onClick={() => {
        audioEngine.unlock();
        audioEngine.trigger('confirm', 0.6);
      }}
      onPointerEnter={() => {
        setCursorMode('ring');
        audioEngine.trigger('hover', 0.55);
      }}
      onPointerLeave={() => {
        setCursorMode('default');
        audioEngine.trigger('hoverOut', 0.4);
      }}
      className={`orc-glass group fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-4 z-[9500] flex h-11 w-11 items-center justify-center rounded-full text-white/90 shadow-[0_10px_32px_rgba(0,0,0,0.45)] transition-all duration-300 hover:scale-[1.06] hover:text-white md:bottom-6 md:left-9 md:h-12 md:w-12 ${
        overlayOpen ? 'pointer-events-none scale-90 opacity-0' : 'opacity-100'
      }`}
    >
      {/* Official monochrome WhatsApp glyph */}
      <svg
        viewBox="0 0 24 24"
        className="h-[19px] w-[19px] fill-current transition-transform duration-300 group-hover:scale-105 md:h-[20px] md:w-[20px]"
        aria-hidden="true"
      >
        <path d="M12.04 2C6.52 2 2.04 6.48 2.04 12c0 1.77.46 3.5 1.34 5.02L2 22l5.12-1.34A9.94 9.94 0 0 0 12.04 22c5.52 0 10-4.48 10-10S17.56 2 12.04 2Zm5.84 14.22c-.25.7-1.44 1.34-2 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.38-5.16-4.58-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.69.53.25.6.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.12 1.35 2.42 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.84 2.07.99.3.15.5.22.58.35.08.13.08.73-.17 1.43Z" />
      </svg>

      {/* Subtle emerald live availability dot matching DeckCode status token */}
      <span
        aria-hidden="true"
        className="emerald-dot-pulse absolute top-0.5 right-0.5 h-2 w-2 rounded-full ring-2 ring-[#0A0A0A]"
      />
    </a>
  );
}
