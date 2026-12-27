import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { DeckCodeMark } from '@/components/ui/DeckCodeLogo';
import { ShaderSurface } from '@/components/shader/ShaderSurface';
import { DeckCodeWave3D } from '@/components/three/DeckCodeWave3D';
import { BRAND } from '@/data/brand';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const RIGHT_PILLS = [
  'estratégia digital',
  'design & 3D',
  'SEO técnico',
  'integrações e performance',
];

/** Pequena matriz 3x3 de pontos ciano idêntica ao ícone dos stats na Referência 4 */
function DotMatrixIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      className="mt-1 shrink-0"
    >
      {[2, 9, 16].map((y) =>
        [2, 9, 16].map((x) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="3.5"
            height="3.5"
            rx="0.8"
            fill={x === 16 && y === 2 ? '#00C2FF' : '#0086BA'}
            fillOpacity={x === 2 && y === 16 ? 0.45 : 0.92}
          />
        )),
      )}
    </svg>
  );
}

/**
 * Seção Cases & Resultados replicada 1:1 da Referência 4 ("Клиенты получают измеримый эффект от ИИ"):
 * - AMBOS OS PAINÉIS SÃO ESCUROS (#101318 esquerda e #090C11 direita) sobre fundo preto #05070A
 * - Painel esquerdo: eyebrow CASES, headline assimétrica indentada, pill "Case nf-stock",
 *   KPI gigante leve ("de 0 a 5,9 bi+"), gráfico de 2 barras (branca 12% vs gradiente ciano 81% + ▲ +412 mil),
 *   e caixa com 3 stats empilhados com ícones dot-matrix 3x3
 * - Painel direito: shader aurora ciano no topo-direita, faixa pill ciano sólida, 4 pills outline,
 *   pill "Case Alterdata", número gigante "10+", logo 3D monumental DeckCode no canto inf-dir
 *   e botão pill sólido ciano "Ver outros cases"
 */
export function CasesSplitSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;
      gsap.fromTo(
        '.case-ref-bar',
        { scaleY: 0, transformOrigin: 'bottom center' },
        {
          scaleY: 1,
          duration: 1.0,
          stagger: 0.16,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 90%',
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
      id="cases"
      className="relative bg-[#05070A] py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* LEFT DARK PANEL (1:1 Reference 4 Left Card) */}
          <div className="flex flex-col justify-between rounded-[14px] border border-white/10 bg-[#11141A] p-7 sm:p-9">
            <div>
              {/* Eyebrow */}
              <div className="inline-flex items-center gap-2 text-[10px] font-medium tracking-[0.18em] text-[#BAC0DD]/85 uppercase">
                <DeckCodeMark size={13} />
                <span>Cases</span>
              </div>

              {/* Asymmetric 2-line indented editorial headline */}
              <h2 className="mt-5 text-2xl font-normal leading-[1.2] tracking-[-0.02em] text-white sm:text-[30px]">
                <span className="block">Clientes alcançam</span>
                <span className="block pl-8 sm:pl-16">
                  impacto mensurável no digital
                </span>
              </h2>

              {/* Case Pill */}
              <div className="mt-8">
                <Link
                  to="/portfolio/site-nf-stock"
                  className="inline-flex items-center rounded-full border border-white/25 bg-white/5 px-3.5 py-1 text-[11px] font-normal text-[#E6EAF6] transition-colors hover:border-[#38BDF8] hover:text-white"
                >
                  Case nf-stock
                </Link>
              </div>

              {/* Giant Light-Weight KPI Row */}
              <div className="mt-4 flex flex-wrap items-baseline gap-4">
                <p className="tabular-nums text-4xl font-light tracking-[-0.03em] text-white sm:text-[48px]">
                  de 0 a 5,9 bi+
                </p>
                <p className="max-w-[175px] text-[11px] leading-[1.4] text-[#9DA3BB]">
                  documentos XML armazenados no ecossistema nf-stock
                </p>
              </div>
            </div>

            {/* Bottom Row: 2-Bar Chart + Dot-Matrix Stacked Stats */}
            <div className="mt-10 grid grid-cols-1 items-end gap-5 sm:grid-cols-12">
              {/* Bar Chart (White 12% bar vs Glowing Cyan 81% bar + ▲ delta) */}
              <div className="flex items-end gap-3 sm:col-span-6">
                <div className="flex flex-col items-center gap-1.5">
                  <span className="tabular-nums text-[11px] text-[#9DA3BB]">12%</span>
                  <div className="case-ref-bar h-[86px] w-[54px] rounded-[10px] bg-white shadow-[0_8px_24px_rgba(255,255,255,0.12)]" />
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <span className="tabular-nums text-[11px] text-[#E6EAF6]">81%</span>
                  <div className="case-ref-bar h-[168px] w-[58px] rounded-[10px] bg-gradient-to-t from-[#005F85] via-[#0086BA] to-[#00C2FF] shadow-[0_14px_38px_rgba(0,134,186,0.48)]" />
                </div>

                <div className="pb-2 pl-1">
                  <p className="tabular-nums flex items-center gap-1 text-sm font-semibold text-white">
                    <span className="text-[10px] text-[#00C2FF]">▲</span>
                    +412 mil
                  </p>
                  <p className="mt-0.5 max-w-[110px] text-[10px] leading-[1.35] text-[#9DA3BB]">
                    empresas ativas usando a plataforma fiscal
                  </p>
                </div>
              </div>

              {/* 3 Stacked Dot-Matrix Metric Cells */}
              <div className="divide-y divide-white/10 rounded-[10px] border border-white/10 bg-[#0C0F14]/80 sm:col-span-6">
                <div className="flex items-start gap-3 p-3.5">
                  <DotMatrixIcon />
                  <div>
                    <p className="tabular-nums text-xl font-light leading-none text-white">
                      412 mil
                    </p>
                    <p className="mt-1 text-[10px] text-[#9DA3BB]">
                      empresas atendidas (nf-stock)
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5">
                  <DotMatrixIcon />
                  <div>
                    <p className="tabular-nums text-xl font-light leading-none text-white">
                      1M+
                    </p>
                    <p className="mt-1 text-[10px] text-[#9DA3BB]">
                      usuários no portal Alterdata
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5">
                  <DotMatrixIcon />
                  <div>
                    <p className="tabular-nums text-xl font-light leading-none text-white">
                      {BRAND.yearsExperience} <span className="text-xs text-[#BAC0DD]">anos</span>
                    </p>
                    <p className="mt-1 text-[10px] text-[#9DA3BB]">
                      construindo sites e plataformas web
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT DARK PANEL (1:1 Reference 4 Right Card) */}
          <div className="relative flex min-h-[530px] flex-col justify-between overflow-hidden rounded-[14px] border border-white/10 bg-[#090C11] p-7 sm:p-9">
            {/* Sweeping Top-Right Cyan Aurora Shader fading into pitch black lower-left */}
            <ShaderSurface preset="auroraRibbon" pointerScope="local" />

            {/* Top Brand Pill Banner + 4 Translucent Outline Pills */}
            <div className="relative z-20">
              <div className="inline-block rounded-full bg-[#0086BA] px-4 py-1.5 text-xs font-medium text-white shadow-[0_8px_24px_rgba(0,134,186,0.45)]">
                Ajudamos empresas a estruturar sua presença digital
              </div>

              <div className="mt-3 flex max-w-md flex-wrap gap-1.5">
                {RIGHT_PILLS.map((label) => (
                  <span
                    key={label}
                    className="rounded-full border border-white/25 bg-[#05070A]/45 px-3 py-1 text-[11px] font-normal text-[#E6EAF6] backdrop-blur-md"
                  >
                    {label}
                  </span>
                ))}
              </div>

              {/* Case Pill + Giant Clean Number */}
              <div className="mt-9">
                <Link
                  to="/portfolio/site-alterdata"
                  className="inline-flex items-center rounded-full border border-white/25 bg-white/5 px-3.5 py-1 text-[11px] text-[#E6EAF6] transition-colors hover:border-[#38BDF8]"
                >
                  Case Alterdata
                </Link>

                <p className="tabular-nums mt-4 text-5xl font-light leading-none text-white sm:text-6xl">
                  10+
                </p>
                <p className="mt-3 max-w-[235px] text-xs leading-[1.5] text-[#BAC0DD]/85">
                  sites e plataformas entregues em produção para empresas, grandes
                  eventos e iniciativas culturais em todo o Brasil.
                </p>
              </div>
            </div>

            {/* Bottom-Left Solid Bright Cyan Pill CTA (exact Reference 4!) */}
            <div className="relative z-20 mt-10">
              <Link
                to="/portfolio"
                className="inline-flex items-center rounded-full bg-[#0086BA] px-6 py-2.5 text-xs font-semibold text-white shadow-[0_10px_30px_rgba(0,134,186,0.5)] transition-colors hover:bg-[#00A8E8]"
              >
                Ver outros cases
              </Link>
            </div>

            {/* Bottom-Right Massive Dark-Obsidian + Cyan-Fire 3D Official DeckCode Logo */}
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
              <DeckCodeWave3D variant="cases" className="h-full w-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
