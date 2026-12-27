import { useRef, useState } from 'react';
import { BRAND } from '@/data/brand';
import { CLIENT_MARKS } from '@/data/projects';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode } from '@/motion/worldState';

type PillMode = null | 'brands' | 'results';

const IMPACT_MILESTONES = [
  { metric: '14+', label: 'plataformas no ar' },
  { metric: '21', label: 'empreendimentos · BPWL' },
  { metric: '238', label: 'ossos 3D · Korpus' },
  { metric: 'CLT', label: 'Alterdata Software' },
  { metric: `${BRAND.yearsExperience} anos`, label: 'engenharia web' },
  { metric: '100%', label: 'sites sob medida' },
];

/**
 * Section 3 — Impactful Collaborations (`CollaborationsSection`) matching orchestrated.nl:
 * - Right-aligned editorial block (`42%` width on desktop, `margin-inline-end: 3vw`)
 * - Interactive inline links `marcas` and `resultados` with animated rainbow underline
 * - Hovering or clicking opens the floating dark frosted glass marquee pill cycling real client SVG
 *   logos (monochrome crisp white) or real impact metrics, tracking pointer smoothly
 */
export function CollaborationsSection() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activePill, setActivePill] = useState<PillMode>(null);
  const [lockedPill, setLockedPill] = useState<PillMode>(null);
  const [pillPos, setPillPos] = useState<{ x: number; y: number }>({ x: 120, y: 0 });

  const shownPill = activePill ?? lockedPill;

  const updatePillPos = (e: React.PointerEvent<HTMLElement>) => {
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    setPillPos({
      x: Math.max(90, Math.min(box.width - 90, e.clientX - box.left)),
      y: e.clientY - box.top - 56,
    });
  };

  const handleEnter = (mode: Exclude<PillMode, null>, e: React.PointerEvent<HTMLElement>) => {
    updatePillPos(e);
    setActivePill(mode);
    setCursorMode('ring');
    audioEngine.trigger('hover', 0.65);
  };

  const handleLeave = () => {
    setActivePill(null);
    setCursorMode('default');
    audioEngine.trigger('hoverOut', 0.65);
  };

  const handleClick = (mode: Exclude<PillMode, null>, e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    audioEngine.unlock();
    audioEngine.trigger('confirm', 0.65);
    setLockedPill((prev) => (prev === mode ? null : mode));
  };

  const logosWithImg = CLIENT_MARKS.filter((m) => Boolean(m.logoUrl));

  return (
    <section
      id="clientes"
      className="relative z-10 flex w-full flex-col px-[4vw] pt-[4vh] pb-[16vh]"
      aria-label="Colaborações de impacto"
    >
      <div
        ref={containerRef}
        className="relative w-full self-end md:mr-[3vw] md:w-[44%] md:min-w-[420px]"
      >
        {/* Eyebrow with white bullet matching orchestrated.nl */}
        <div className="mb-5 flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white" aria-hidden="true" />
          <span className="ui-micro tracking-[0.12em] text-white/70">COLABORAÇÕES DE IMPACTO</span>
        </div>

        {/* Floating Dark Glass Marquee Pill (appears above hovered/clicked word) */}
        <div
          aria-hidden={!shownPill}
          style={{
            transform: `translate3d(${pillPos.x}px, ${pillPos.y}px, 0) translate(-50%, -50%)`,
          }}
          className={`orc-glass-active pointer-events-none absolute top-0 left-0 z-30 flex h-[60px] w-[268px] items-center overflow-hidden rounded-full shadow-[0_14px_45px_rgba(0,0,0,0.6)] transition-opacity duration-300 ${
            shownPill ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {/* Soft edge mask inside pill */}
          <div
            className="flex w-full items-center overflow-hidden"
            style={{
              maskImage: 'linear-gradient(90deg, transparent 0%, black 14%, black 86%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(90deg, transparent 0%, black 14%, black 86%, transparent 100%)',
            }}
          >
            {shownPill === 'brands' && (
              <div className="pill-marquee-track gap-8 pr-8">
                {[...logosWithImg, ...logosWithImg].map((client, i) => (
                  <img
                    key={`${client.id}-${i}`}
                    src={client.logoUrl}
                    alt={client.name}
                    className="h-5 w-auto max-w-[100px] shrink-0 object-contain opacity-95 brightness-0 invert"
                  />
                ))}
              </div>
            )}

            {shownPill === 'results' && (
              <div className="pill-marquee-track gap-7 pr-7">
                {[...IMPACT_MILESTONES, ...IMPACT_MILESTONES].map((item, i) => (
                  <div key={`${item.metric}-${i}`} className="flex shrink-0 items-baseline gap-2">
                    <span className="text-[16px] font-medium tracking-[-0.03em] text-white">
                      {item.metric}
                    </span>
                    <span className="text-[11px] tracking-[0.04em] text-white/78 uppercase">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Editorial Copy with inline rainbow-underlined triggers */}
        <p className="text-[clamp(19px,2.45vw,32px)] leading-[1.22] font-medium tracking-[-0.04em] text-white/92">
          Já desenvolvi plataformas para grandes{' '}
          <button
            type="button"
            data-active={shownPill === 'brands'}
            onPointerEnter={(e) => handleEnter('brands', e)}
            onPointerMove={updatePillPos}
            onPointerLeave={handleLeave}
            onClick={(e) => handleClick('brands', e)}
            className="rainbow-underline inline font-medium"
          >
            marcas
          </button>{' '}
          e empresas de tecnologia, de portais corporativos a experiências interativas em 3D.
          Entregando{' '}
          <button
            type="button"
            data-active={shownPill === 'results'}
            onPointerEnter={(e) => handleEnter('results', e)}
            onPointerMove={updatePillPos}
            onPointerLeave={handleLeave}
            onClick={(e) => handleClick('results', e)}
            className="rainbow-underline inline font-medium"
          >
            resultados
          </button>{' '}
          reais ao longo do caminho.
        </p>
      </div>
    </section>
  );
}
