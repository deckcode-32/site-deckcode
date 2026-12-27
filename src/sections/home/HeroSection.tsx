import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ShaderSurface } from '@/components/shader/ShaderSurface';
import { DeckCodeWave3D } from '@/components/three/DeckCodeWave3D';
import { BRAND } from '@/data/brand';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(useGSAP);

/**
 * Hero Banner replicado 1:1 da Referência WMT AI na paleta oficial DeckCode:
 * - Full-bleed edge-to-edge sem margens laterais vazias (inclusive em monitores 1920px+)
 * - Tipografia gigante "DECK CODE" esticada de ponta a ponta no topo (~90% totalmente legível!)
 * - Escultura 3D oficial da logo em onda dupla em metal grafite acetinado + reflexo ciano suave
 *   posicionada na metade inferior (tocando apenas a base das letras, sem engolir a palavra!)
 * - Caixa compacta de vidro fosco leitoso sem borda grossa/divisor flutuando sobre a base da escultura
 */
export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;
      gsap.fromTo(
        '.hero-wordmark-ref',
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', delay: 0.05 },
      );
      gsap.fromTo(
        '.hero-caption-ref',
        { opacity: 0, y: 22 },
        { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: 0.35 },
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      ref={sectionRef}
      className="relative flex h-[100dvh] min-h-[680px] max-h-[1080px] w-full flex-col justify-between overflow-hidden bg-[#040507]"
    >
      {/* Velvety cinematic studio cyan haze shader + integrated architectural grid lines */}
      <ShaderSurface preset="heroVolumetricGrid" pointerScope="window" />

      {/* Full-viewport-width monumental DECK CODE wordmark (edge-to-edge exactly like WMT AI!) */}
      <div className="hero-wordmark-ref pointer-events-none relative z-10 w-full select-none px-3 pt-16 text-center sm:px-6 md:pt-[72px]">
        <div
          aria-hidden="true"
          className="w-full whitespace-nowrap bg-gradient-to-b from-[#EEF1F9] via-[#BAC0DD]/82 to-[#BAC0DD]/22 bg-clip-text text-[clamp(3.6rem,16.8vw,21rem)] font-semibold leading-[0.86] tracking-[-0.03em] text-transparent"
        >
          DECK CODE
        </div>
      </div>

      {/* Satin Machined 3D Official DeckCode Dual-Wave Monument anchored cleanly in lower 62% */}
      <div className="pointer-events-none absolute inset-0 z-20 h-full w-full">
        <DeckCodeWave3D variant="hero" className="h-full w-full" />
      </div>

      {/* Exact Reference 1 Smoked Translucent Frosted Glass Box (clean, borderless feel, zero divider line!) */}
      <div className="relative z-30 mx-auto mb-7 flex w-full justify-center px-5 sm:mb-10">
        <a
          href={buildWhatsAppUrl(
            'Olá Caio! Vi o site da DeckCode e quero dar vida ao meu projeto.',
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Entrar em contato com a DeckCode via WhatsApp"
          className="hero-caption-ref group block w-full max-w-[335px] rounded-[14px] border border-white/12 bg-[#BAC0DD]/14 px-5 py-4 backdrop-blur-xl transition-[background-color,border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-[#38BDF8]/55 hover:bg-[#0086BA]/22"
        >
          <h1 className="sr-only">
            DeckCode — {BRAND.tagline}
          </h1>
          <p className="text-[13px] font-light leading-[1.38] text-[#E6EAF6]/92 sm:text-[14px]">
            <span className="block">Ajudamos empresas e marcas</span>
            <span className="block pl-5">a dar vida às suas ideias</span>
            <span className="block pl-8">com sites únicos e modernos</span>
            <span className="block pl-12 font-semibold text-white">
              e obter impacto mensurável
            </span>
          </p>
        </a>
      </div>
    </section>
  );
}
