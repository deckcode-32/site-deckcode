import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ShaderSurface } from '@/components/shader/ShaderSurface';
import { DeckCodeMark } from '@/components/ui/DeckCodeLogo';
import { CLIENT_MARKS } from '@/data/projects';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Seção Clientes replicada 1:1 da Referência 2 ("Нам доверяют лидеры рынка"):
 * - Cortina de vidro canelado de alto contraste (lâminas largas + corte diagonal preto + fita ciano viva)
 * - Eyebrow minimalista sem pill + headline limpa em 1 ÚNICA LINHA
 * - Matriz 5 colunas full-width com vidro ultra-translúcido (bg-black/22) deixando a luz viva brilhar por trás dos logos!
 */
export function ClientsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;
      gsap.fromTo(
        '.client-matrix-cell',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.04,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
            once: true,
          },
        },
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      ref={sectionRef}
      id="clientes"
      className="relative flex min-h-[700px] flex-col justify-between overflow-hidden bg-[#040609] py-16 md:min-h-[760px] md:py-20"
    >
      {/* Photorealistic high-contrast fluted architectural glass wall shader matching Reference 2 */}
      <ShaderSurface preset="flutedGlassCurtain" pointerScope="window" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1760px] flex-1 flex-col justify-between px-5 md:px-10">
        {/* Centered Eyebrow (no pill) + Single-Line Crisp Regular Headline */}
        <div className="mx-auto w-full max-w-4xl pt-2 text-center">
          <div className="inline-flex items-center gap-2 text-[10px] font-medium tracking-[0.2em] text-white/85 uppercase">
            <DeckCodeMark size={13} />
            <span>Nossos clientes</span>
          </div>

          <h2 className="mt-4 text-[clamp(1.7rem,3.0vw,2.75rem)] font-light leading-tight tracking-[-0.02em] text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.55)] md:whitespace-nowrap">
            Marcas líderes confiam no nosso código
          </h2>
        </div>

        {/* Full-Width Smoked Crystal Glass Logo Matrix: preserves crisp white logo contrast while letting fluted light ribs pass right through! */}
        <div className="mt-32 grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-2.5 lg:mt-48 lg:grid-cols-5">
          {CLIENT_MARKS.map((mark) => (
            <Link
              key={mark.id}
              to={`/portfolio/${mark.projectSlug}`}
              className="client-matrix-cell group flex h-[78px] items-center justify-center rounded-[7px] border border-white/14 bg-[#05080D]/46 px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.09)] backdrop-blur-[3px] transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#38BDF8]/80 hover:bg-[#05080D]/68"
              title={`Ver case ${mark.name}`}
            >
              {mark.logoUrl ? (
                <div className="flex h-9 w-full items-center justify-center gap-2.5">
                  <img
                    src={mark.logoUrl}
                    alt={`Logo ${mark.name}`}
                    loading="eager"
                    className={`object-contain opacity-95 brightness-0 invert drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] transition-all duration-200 group-hover:scale-105 group-hover:opacity-100 ${
                      mark.id === 'cine-ema'
                        ? 'h-8 w-8 shrink-0'
                        : 'h-7 w-full max-w-[138px]'
                    }`}
                  />
                  {mark.id === 'cine-ema' && (
                    <span className="text-xs font-semibold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)]">
                      Cine.Ema
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-xs font-medium tracking-wide text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] sm:text-sm">
                  {mark.name}
                </span>
              )}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
