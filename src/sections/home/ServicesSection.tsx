import { useMemo, useRef, useState } from 'react';
import { ArrowUpRight, UserRound, Settings, Check } from 'lucide-react';
import { SERVICES } from '@/data/services';
import { DeckCodeMark } from '@/components/ui/DeckCodeLogo';
import { ShaderSurface } from '@/components/shader/ShaderSurface';
import { ServiceIcons3DStage } from '@/components/three/ServiceIcons3DStage';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const FALLBACK_ICONS = {
  arrow: ArrowUpRight,
  user: UserRound,
  gear: Settings,
  check: Check,
} as const;

/**
 * Seção Serviços replicada 1:1 da Referência 3 ("Обучение готовит команду..."):
 * - Fundo pitch-black com shader ciano sangrando no canto superior direito atrás do subtítulo
 * - Cabeçalho 3 colunas: eyebrow limpo (esq), headline regular 2 linhas (centro), parágrafo (dir)
 * - Cadência escalonada SIGNATURE (Baixo – Alto – Baixo – Alto):
 *   Cards 1 & 3 mais baixos (lg:mt-16) com pedestal escuro para o ícone 3D + texto limpo abaixo;
 *   Card 2 mais alto (lg:mt-0) com pedestal escuro;
 *   Card 4 mais alto (lg:mt-0) com shader radiante ciano-gelo no topo descendo para preto absoluto no texto!
 */
export function ServicesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const reducedMotion = useReducedMotion();

  const variants = useMemo(() => SERVICES.map((s) => s.iconVariant), []);

  return (
    <section
      ref={sectionRef}
      id="servicos"
      className="relative overflow-hidden bg-[#05070A] py-20 md:py-28"
    >
      {/* Top-right sweeping cyan corner shader exact to Reference 3 */}
      <ShaderSurface preset="sectionCornerGlow" pointerScope="window" />

      {/* Shared single WebGL scissor canvas rendering all 4 obsidian-chrome 3D icons */}
      <ServiceIcons3DStage
        sectionRef={sectionRef}
        slotRefs={slotRefs}
        variants={variants}
        hoveredIndex={hoveredIdx}
      />

      <div className="relative z-10 mx-auto max-w-[1360px] px-5 md:px-10">
        {/* 3-Column Reference Header */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="flex items-center gap-2 pt-1 text-[10px] font-medium tracking-[0.18em] text-[#BAC0DD]/90 uppercase lg:col-span-3">
            <DeckCodeMark size={13} />
            <span>Soluções</span>
          </div>

          <div className="lg:col-span-5">
            <h2 className="text-2xl font-normal leading-[1.18] tracking-[-0.02em] text-white sm:text-3xl md:text-[34px]">
              Soluções digitais preparadas
              <span className="block">para escalar sua marca</span>
            </h2>
          </div>

          <p className="text-xs leading-[1.55] text-[#E6EAF6]/85 sm:text-[13px] lg:col-span-4 lg:pl-6 lg:pt-1">
            Cada projeto é construído individualmente para os objetivos, processos
            e momento digital da sua empresa, unindo estética autoral e código limpo.
          </p>
        </div>

        {/* Exact Reference 3 Stepped Low–High–Low–High 4-Card Layout */}
        <div className="mt-12 grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
          {SERVICES.map((service, idx) => {
            const FallbackIcon = FALLBACK_ICONS[service.iconVariant];
            const isHighlighted = Boolean(service.highlighted);
            const isSteppedLow = idx === 0 || idx === 2;

            // Card 4: Full-height glowing top-to-black-bottom card (exact Reference 3 right card!)
            if (isHighlighted) {
              return (
                <div
                  key={service.id}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="group relative flex min-h-[430px] flex-col justify-between overflow-hidden rounded-[10px] border border-[#38BDF8]/35 bg-[#070A0F] p-6 transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-[#00C2FF]/70"
                >
                  <ShaderSurface preset="radialPulseCard" pointerScope="local" />

                  <div
                    ref={(el) => {
                      slotRefs.current[idx] = el;
                    }}
                    className="relative z-10 flex h-[220px] w-full items-center justify-center"
                  >
                    {reducedMotion && (
                      <FallbackIcon className="h-16 w-16 text-white drop-shadow-lg" />
                    )}
                  </div>

                  <div className="relative z-20 mt-4">
                    <h3 className="text-base font-medium leading-snug text-white">
                      {service.title}
                    </h3>
                    <p className="mt-2 text-xs leading-[1.55] text-[#E6EAF6]/80">
                      {service.description}
                    </p>
                  </div>
                </div>
              );
            }

            // Cards 1, 2, 3: Dark sculptural icon pedestal + crisp copy cleanly aligned below
            return (
              <div
                key={service.id}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`group flex flex-col transition-transform duration-300 hover:-translate-y-1 ${
                  isSteppedLow ? 'lg:mt-14' : 'lg:mt-0'
                }`}
              >
                <div
                  className={`relative overflow-hidden rounded-[10px] border border-white/10 bg-gradient-to-b from-[#171C24] via-[#10141B] to-[#0A0D12] px-5 pt-4 pb-6 transition-colors duration-300 group-hover:border-[#38BDF8]/40 ${
                    idx === 1 ? 'min-h-[430px] flex flex-col justify-between' : 'min-h-[374px] flex flex-col justify-between'
                  }`}
                >
                  {/* Subtle top-edge metallic sheen */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
                  />

                  {/* 3D Sculpture Target Slot */}
                  <div
                    ref={(el) => {
                      slotRefs.current[idx] = el;
                    }}
                    className={`relative z-10 flex w-full items-center justify-center ${
                      idx === 1 ? 'h-[230px]' : 'h-[205px]'
                    }`}
                  >
                    {reducedMotion && (
                      <FallbackIcon className="h-14 w-14 text-[#38BDF8]" />
                    )}
                  </div>

                  <div className="relative z-20 mt-3">
                    <h3 className="text-base font-medium leading-snug text-white">
                      {service.title}
                    </h3>
                    <p className="mt-2 text-xs leading-[1.55] text-[#9DA3BB]">
                      {service.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
