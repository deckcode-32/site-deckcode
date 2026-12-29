import { useRef, type PointerEvent, type ReactNode } from 'react';
import gsap from 'gsap';
import { ArrowUpRight } from 'lucide-react';
import { TOOLS } from '@/data/tools';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import { SeoHead } from '@/components/ui/SeoHead';
import { TransitionLink } from '@/components/chrome/RouteTransitionProvider';
import { usePageEntrance } from '@/hooks/usePageEntrance';
import { EASES } from '@/motion/eases';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode } from '@/motion/worldState';
import {
  ClockWireframeArt,
  PromptsWireframeArt,
  QrCardsWireframeArt,
} from '@/components/overlays/BentoToolArt';

const TOOL_WIREFRAME_ART: Record<string, ReactNode> = {
  clock: <ClockWireframeArt />,
  sparkles: <PromptsWireframeArt />,
  qr: <QrCardsWireframeArt />,
};

const TOOL_CONCISE_COPY: Record<string, string> = {
  'marcador-de-ponto': 'Controle jornada, pausas e saldo de horas direto no navegador com exportação CSV.',
  'chat-gpt': 'Prompts estratégicos para estruturar conteúdo, tags e ranqueamento orgânico em 1 clique.',
  'gerador-qr-code': 'Gere códigos QR vetoriais instantâneos em PNG ou SVG com logo central e cores sob medida.',
};

const WHATSAPP_HUB_URL = buildWhatsAppUrl(
  'Olá Caio! Usei o Hub de Ferramentas da DeckCode e quero orçamento para um sistema ou ferramenta sob medida.',
);

export function ToolsHubPage() {
  const pageRef = useRef<HTMLElement | null>(null);
  usePageEntrance(pageRef, 'hub');

  const handleCardEnter = (e: PointerEvent<HTMLAnchorElement>) => {
    const el = e.currentTarget;
    const artLayers = el.querySelectorAll('[data-art-layer]');
    const fanLayers = el.querySelectorAll('[data-fan-layer]');

    if (artLayers.length > 0) {
      artLayers.forEach((layer, i) => {
        gsap.to(layer, {
          x: -6 - i * 3,
          y: -3 - i * 2,
          scale: 1.035,
          duration: 0.55,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      });
    }
    if (fanLayers.length > 0) {
      fanLayers.forEach((layer, i) => {
        gsap.to(layer, {
          x: (i - 1.5) * 11,
          y: -i * 2.5,
          duration: 0.58,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      });
    }
  };

  const handleCardMove = (e: PointerEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const handleCardLeave = (e: PointerEvent<HTMLAnchorElement>) => {
    const el = e.currentTarget;
    const artLayers = el.querySelectorAll('[data-art-layer]');
    const fanLayers = el.querySelectorAll('[data-fan-layer]');

    if (artLayers.length > 0) {
      gsap.to(artLayers, {
        x: 0,
        y: 0,
        scale: 1,
        duration: 0.65,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
    if (fanLayers.length > 0) {
      gsap.to(fanLayers, {
        x: 0,
        y: 0,
        duration: 0.72,
        ease: EASES.magnetic,
        overwrite: 'auto',
      });
    }
  };

  return (
    <>
      <SeoHead
        title="Ferramentas Gratuitas Online"
        description="Ferramentas web gratuitas criadas pela DeckCode: Marcador de Ponto com exportação CSV, Gerador de Prompts SEO para ChatGPT e Gerador de QR Code com logo."
        path="/ferramentas"
        jsonLd={[
          {
            '@type': 'CollectionPage',
            name: 'Ferramentas Gratuitas Online — DeckCode',
            description:
              'Coleção de ferramentas web gratuitas criadas pela DeckCode para produtividade, SEO e geração de QR Codes.',
            url: 'https://deckcode.com.br/ferramentas',
            inLanguage: 'pt-BR',
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://deckcode.com.br/' },
              { '@type': 'ListItem', position: 2, name: 'Ferramentas', item: 'https://deckcode.com.br/ferramentas' },
            ],
          },
        ]}
      />

      <section
        ref={pageRef}
        className="mx-auto flex min-h-[calc(100vh-88px)] w-full max-w-[1180px] flex-col justify-center px-5 pt-28 pb-16 md:px-8 md:pt-32 md:pb-20"
      >
        {/* Centered Editorial Header matching DeckCode Studio Aesthetic */}
        <div className="mx-auto max-w-[680px] text-center">
          <div
            data-reveal-hero
            className="mb-4 inline-flex items-center gap-2.5"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
            <span className="ui-micro text-[11px] tracking-[0.2em] text-white/70">
              UTILITÁRIOS DECKCODE
            </span>
          </div>

          <h1 data-reveal-hero className="copy-xl text-white">
            Ferramentas Gratuitas
          </h1>

          <p
            data-reveal-hero
            className="mx-auto mt-4 max-w-[560px] text-[15px] leading-relaxed text-[#8A8F9B] sm:text-[16px]"
          >
            Utilitários sob medida para agilizar sua rotina — gratuitos, sem login e
            rodando direto no navegador.
          </p>
        </div>

        {/* 3-Column Obsidian Glass Bento Cards with Monochrome Isometric Wireframes */}
        <div className="mt-12 grid grid-cols-1 gap-5 md:mt-14 md:grid-cols-3">
          {TOOLS.map((tool) => {
            const art = TOOL_WIREFRAME_ART[tool.iconName];
            const copy = TOOL_CONCISE_COPY[tool.id] ?? tool.shortDescription;
            const isQr = tool.iconName === 'qr';
            const isPrompts = tool.iconName === 'sparkles';

            return (
              <TransitionLink
                key={tool.id}
                to={tool.path}
                data-reveal-card
                onPointerEnter={handleCardEnter}
                onPointerMove={handleCardMove}
                onPointerLeave={handleCardLeave}
                className="dc-obsidian-panel dc-spotlight-card group relative flex min-h-[276px] flex-col justify-between overflow-hidden rounded-[20px] p-6 transition-transform duration-300 hover:-translate-y-1 sm:p-7"
              >
                {/* Monochrome Isometric Wireframe Artwork anchored right */}
                <div
                  className={`pointer-events-none absolute inset-y-0 right-0 transition-opacity duration-300 ${
                    isQr
                      ? 'w-[84%] opacity-70 group-hover:opacity-95'
                      : isPrompts
                        ? 'w-[66%] opacity-42 group-hover:opacity-72'
                        : 'w-[74%] opacity-65 group-hover:opacity-90'
                  }`}
                >
                  {art}
                </div>

                {/* Soft left-to-right obsidian fade ensuring razor-sharp text legibility */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06080C] via-[#06080C]/88 to-transparent"
                />

                {/* Card Copy */}
                <div className="relative z-10 max-w-[235px]">
                  <span className="block font-mono text-[11px] tracking-[0.02em] text-white/38 transition-colors duration-300 group-hover:text-[#FFE3D6]/75">
                    {tool.path}
                  </span>
                  <h2 className="mt-4 text-[21px] leading-tight font-medium tracking-[-0.03em] text-white sm:text-[22px]">
                    {tool.name}
                  </h2>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-white/55">
                    {copy}
                  </p>
                </div>

                {/* Bottom Action */}
                <div className="relative z-10 mt-8 inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] text-white/85 uppercase transition-colors duration-300 group-hover:text-[#FFE3D6]">
                  <span>Abrir ferramenta</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </TransitionLink>
            );
          })}
        </div>

        {/* Full-Width Obsidian Editorial CTA Strip */}
        <div
          data-reveal-cta
          className="dc-obsidian-panel mt-5 flex flex-col items-start justify-between gap-5 rounded-[18px] px-6 py-5 sm:flex-row sm:items-center sm:px-7"
        >
          <div>
            <h2 className="text-[16px] font-medium tracking-[-0.02em] text-white sm:text-[17px]">
              Precisa de uma ferramenta sob medida para sua empresa?
            </h2>
            <p className="mt-1 text-[13px] text-white/50">
              Calculadoras, simuladores, painéis interativos e sistemas web integrados ao seu negócio.
            </p>
          </div>
          <a
            href={WHATSAPP_HUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            onPointerEnter={() => {
              setCursorMode('ring');
              audioEngine.trigger('hover', 0.65);
            }}
            onPointerLeave={() => setCursorMode('default')}
            onClick={() => audioEngine.trigger('confirm', 0.6)}
            className="dc-pill-primary inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full px-6 py-2.5 text-[13px] font-semibold tracking-[-0.01em]"
          >
            Falar no WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}
