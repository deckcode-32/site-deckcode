import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Copy } from 'lucide-react';
import {
  buildAllPromptsText,
  SEO_PROMPT_TEMPLATES,
  type PromptMode,
} from '@/data/seoPrompts';
import { SeoHead } from '@/components/ui/SeoHead';

const MODES: PromptMode[] = ['Site', 'YouTube', 'Instagram'];

export function SeoPromptsPage() {
  const [url, setUrl] = useState('');
  const [resumo, setResumo] = useState('');
  const [mode, setMode] = useState<PromptMode>('Site');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Fallback ignored gracefully
    }
  };

  return (
    <>
      <SeoHead
        title="Gerador de Prompts SEO para ChatGPT"
        description="Gere 7 prompts otimizados para SEO (palavras-chave, meta descrição, title, H1-H3, texto, slug e URL amigável) adaptados para Site, YouTube ou Instagram."
        path="/ferramentas/chat-gpt"
      />

      <section className="min-h-screen bg-transparent pt-32 pb-20">
        <div className="mx-auto max-w-[1160px] px-5 md:px-8">
          <Link
            to="/ferramentas"
            className="inline-flex items-center gap-2 text-sm text-[#9DA3BB] transition-colors hover:text-[#38BDF8]"
          >
            <ArrowLeft className="h-4 w-4" />
            Todas as ferramentas
          </Link>

          <div className="mt-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="text-3xl font-bold text-white sm:text-4xl">
                Gerador de Prompts SEO para ChatGPT
              </h1>
              <p className="mt-2 text-sm text-[#9DA3BB]">
                Preencha o link e o resumo uma vez para gerar os 7 prompts prontos
                para copiar.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                copyText('all', buildAllPromptsText({ url, resumo, mode }))
              }
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0086BA] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,134,186,0.4)] transition-colors hover:bg-[#009CD9]"
            >
              {copiedId === 'all' ? (
                <>
                  <Check className="h-4 w-4" />
                  Todos copiados!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copiar todos os prompts
                </>
              )}
            </button>
          </div>

          {/* Input Configuration Card */}
          <div className="mt-8 rounded-[24px] border border-[#BAC0DD]/16 bg-[#121821]/82 p-6 backdrop-blur-md sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-base font-bold text-white">
                Informações do conteúdo
              </h2>

              {/* Segmented mode selector */}
              <div
                role="tablist"
                aria-label="Selecione o modo"
                className="inline-flex rounded-full border border-[#BAC0DD]/18 bg-[#0C1016] p-1"
              >
                {MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => setMode(m)}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                      mode === m
                        ? 'bg-[#0086BA] text-white'
                        : 'text-[#9DA3BB] hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="seo-url" className="block text-xs font-medium text-[#BAC0DD]">
                  Link da Página
                </label>
                <input
                  id="seo-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.exemplo.com/pagina"
                  className="mt-1.5 w-full rounded-xl border border-[#BAC0DD]/20 bg-[#0C1016] px-4 py-2.5 text-sm text-white placeholder:text-[#9DA3BB]/60 focus:border-[#38BDF8]"
                />
              </div>
              <div>
                <label htmlFor="seo-desc" className="block text-xs font-medium text-[#BAC0DD]">
                  Resumo ou conteúdo da página
                </label>
                <textarea
                  id="seo-desc"
                  rows={2}
                  value={resumo}
                  onChange={(e) => setResumo(e.target.value)}
                  placeholder="Cole aqui o conteúdo, tema ou resumo..."
                  className="mt-1.5 w-full rounded-xl border border-[#BAC0DD]/20 bg-[#0C1016] px-4 py-2.5 text-sm text-white placeholder:text-[#9DA3BB]/60 focus:border-[#38BDF8]"
                />
              </div>
            </div>
          </div>

          {/* Generated 7 Prompt Cards */}
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {SEO_PROMPT_TEMPLATES.map((tpl) => {
              const generated = tpl.build({ url, resumo, mode });
              const isCopied = copiedId === tpl.id;
              return (
                <div
                  key={tpl.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#BAC0DD]/14 bg-[#121821]/82 p-5 backdrop-blur-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-bold text-white">{tpl.title}</h3>
                      <button
                        type="button"
                        onClick={() => copyText(tpl.id, generated)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#0086BA]/15 px-3 py-1 text-xs font-semibold text-[#38BDF8] transition-colors hover:bg-[#0086BA] hover:text-white"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copiar
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-[#BAC0DD]/10 bg-[#0C1016] p-3.5 font-sans text-xs leading-relaxed text-[#BAC0DD]/90">
                      {generated}
                    </pre>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
