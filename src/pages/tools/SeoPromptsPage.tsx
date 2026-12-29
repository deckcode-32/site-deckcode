import { useRef, useState, type PointerEvent } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  buildAllPromptsText,
  SEO_PROMPT_TEMPLATES,
  type PromptMode,
} from '@/data/seoPrompts';
import { SeoHead } from '@/components/ui/SeoHead';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';
import { PromptsWireframeArt } from '@/components/overlays/BentoToolArt';
import { usePageEntrance } from '@/hooks/usePageEntrance';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode } from '@/motion/worldState';

const MODES: PromptMode[] = ['Site', 'YouTube', 'Instagram'];

export function SeoPromptsPage() {
  const pageRef = useRef<HTMLElement | null>(null);
  usePageEntrance(pageRef, 'prompts');

  const [url, setUrl] = useState('');
  const [resumo, setResumo] = useState('');
  const [mode, setMode] = useState<PromptMode>('Site');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    audioEngine.unlock();
    audioEngine.trigger('confirm', 0.6);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Fallback ignored gracefully
    }
  };

  const handleCardMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <>
      <SeoHead
        title="Gerador de Prompts SEO para ChatGPT"
        description="Gere 7 prompts otimizados para SEO (palavras-chave, meta descrição, title, H1-H3, texto, slug e URL amigável) adaptados para Site, YouTube ou Instagram."
        path="/ferramentas/chat-gpt"
        jsonLd={[
          {
            '@type': 'SoftwareApplication',
            name: 'Gerador de Prompts SEO para ChatGPT — DeckCode',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
            url: 'https://deckcode.com.br/ferramentas/chat-gpt',
            description:
              'Gere 7 prompts otimizados para SEO adaptados para Site, YouTube ou Instagram.',
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://deckcode.com.br/' },
              { '@type': 'ListItem', position: 2, name: 'Ferramentas', item: 'https://deckcode.com.br/ferramentas' },
              {
                '@type': 'ListItem',
                position: 3,
                name: 'Prompts SEO para ChatGPT',
                item: 'https://deckcode.com.br/ferramentas/chat-gpt',
              },
            ],
          },
        ]}
      />

      <section
        ref={pageRef}
        className="mx-auto min-h-[calc(100vh-88px)] w-full max-w-[1160px] px-5 pt-28 pb-16 md:px-8 md:pt-32 md:pb-20"
      >
        <ToolPageHeader
          eyebrow="ENGENHARIA DE SEO & IA"
          title="Prompts SEO"
          description="Preencha uma vez para gerar os 7 prompts prontos para copiar — adaptados para Site, YouTube ou Instagram."
          headerRightSlot={
            <button
              type="button"
              onClick={() => copyText('all', buildAllPromptsText({ url, resumo, mode }))}
              onPointerEnter={() => {
                setCursorMode('ring');
                audioEngine.trigger('hover', 0.5);
              }}
              onPointerLeave={() => setCursorMode('default')}
              className="dc-pill-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-[13px] font-semibold"
            >
              {copiedId === 'all' ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Todos copiados!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copiar todos</span>
                </>
              )}
            </button>
          }
        />

        {/* Configuration Glass Panel */}
        <div
          data-reveal-config
          className="dc-obsidian-panel rounded-[22px] p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-[16px] font-medium tracking-[-0.02em] text-white">
              Informações do conteúdo
            </h2>

            {/* Segmented Mode Selector (pure-white active pill) */}
            <div
              role="tablist"
              aria-label="Selecione o modo"
              className="inline-flex rounded-full border border-white/12 bg-[#05070A]/85 p-1"
            >
              {MODES.map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      audioEngine.trigger('hover', 0.4);
                      setMode(m);
                    }}
                    onPointerEnter={() => setCursorMode('ring')}
                    onPointerLeave={() => setCursorMode('default')}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-[12px] font-medium transition-all duration-200 ${
                      active
                        ? 'bg-white text-[#0A0A0A] shadow-[0_4px_16px_rgba(255,255,255,0.2)]'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="seo-url"
                className="ui-micro block text-[10.5px] tracking-[0.15em] text-white/45"
              >
                Link da Página
              </label>
              <input
                id="seo-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://deckcode.com.br"
                className="dc-obsidian-input mt-2 w-full rounded-[12px] px-4 py-3 text-[13.5px]"
              />
            </div>

            <div>
              <label
                htmlFor="seo-desc"
                className="ui-micro block text-[10.5px] tracking-[0.15em] text-white/45"
              >
                Resumo ou conteúdo da página
              </label>
              <input
                id="seo-desc"
                type="text"
                value={resumo}
                onChange={(e) => setResumo(e.target.value)}
                placeholder="Desenvolvimento de sites imersivos, WebGL 3D e sistemas..."
                className="dc-obsidian-input mt-2 w-full rounded-[12px] px-4 py-3 text-[13.5px]"
              />
            </div>
          </div>
        </div>

        {/* 7 Numbered Obsidian Prompt Cards */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {SEO_PROMPT_TEMPLATES.map((tpl, idx) => {
            const generated = tpl.build({ url, resumo, mode });
            const isCopied = copiedId === tpl.id;
            const indexLabel = String(idx + 1).padStart(2, '0');

            return (
              <div
                key={tpl.id}
                data-reveal-card
                onPointerMove={handleCardMove}
                className="dc-obsidian-panel dc-spotlight-card group relative flex flex-col justify-between overflow-hidden rounded-[20px] p-6"
              >
                {/* Faint Monochrome Isometric Window Watermark */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-4 -bottom-5 h-[130px] w-[175px] opacity-[0.14] transition-opacity duration-300 group-hover:opacity-[0.26]"
                >
                  <PromptsWireframeArt />
                </div>

                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="font-mono text-[11px] tracking-[0.06em] text-[#FFE3D6]/70">
                        {indexLabel}
                      </span>
                      <h3 className="mt-1 text-[18px] leading-snug font-medium tracking-[-0.025em] text-white">
                        {tpl.title.replace(/^\d+\.\s*/, '')}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyText(tpl.id, generated)}
                      onPointerEnter={() => {
                        setCursorMode('ring');
                        audioEngine.trigger('hover', 0.4);
                      }}
                      onPointerLeave={() => setCursorMode('default')}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all duration-200 ${
                        isCopied
                          ? 'bg-white text-[#0A0A0A]'
                          : 'orc-glass text-white/80 hover:text-white'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="mt-4 whitespace-pre-wrap rounded-[14px] border border-white/10 bg-[#05070A]/80 p-4 font-sans text-[12.5px] leading-relaxed text-white/72">
                    {generated}
                  </pre>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
