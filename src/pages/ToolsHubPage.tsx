import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles, QrCode, MessageCircle } from 'lucide-react';
import { TOOLS } from '@/data/tools';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import { SeoHead } from '@/components/ui/SeoHead';

const ICONS = {
  clock: Clock,
  sparkles: Sparkles,
  qr: QrCode,
} as const;

export function ToolsHubPage() {
  return (
    <>
      <SeoHead
        title="Ferramentas Gratuitas Online"
        description="Ferramentas web gratuitas criadas pela DeckCode: Marcador de Ponto com exportação CSV, Gerador de Prompts SEO para ChatGPT e Gerador de QR Code com logo."
        path="/ferramentas"
      />

      <section className="border-b border-white/10 bg-transparent pt-24 pb-16">
        <div className="mx-auto max-w-6xl px-6">
          <p className="ui-micro mb-4 text-white/55">UTILITÁRIOS DECKCODE</p>
          <h1 className="copy-xl text-white">Ferramentas Gratuitas</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-[#818181]">
            Utilitários desenvolvidos para agilizar sua rotina digital — gratuitos, sem login e
            rodando diretamente no seu navegador.
          </p>
        </div>
      </section>

      <section className="bg-transparent py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {TOOLS.map((tool) => {
              const Icon = ICONS[tool.iconName];
              return (
                <Link
                  key={tool.id}
                  to={tool.path}
                  className="orc-glass group flex h-full flex-col justify-between rounded-[16px] p-7 transition-transform duration-300 hover:-translate-y-1"
                >
                  <div>
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h2 className="mt-5 text-[20px] font-medium tracking-[-0.03em] text-white">
                      {tool.name}
                    </h2>
                    <p className="mt-2 text-[14px] leading-relaxed text-[#818181]">
                      {tool.shortDescription}
                    </p>
                  </div>
                  <div className="ui-micro mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-white/85 group-hover:text-white">
                    <span>Abrir ferramenta</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="orc-glass mt-12 flex flex-col items-center justify-between gap-6 rounded-[16px] p-8 md:flex-row">
            <div>
              <h2 className="text-[20px] font-medium tracking-[-0.03em] text-white">
                Precisa de um sistema ou ferramenta sob medida para sua empresa?
              </h2>
              <p className="mt-1.5 text-[14px] text-[#818181]">
                Desenvolvemos calculadoras, simuladores, painéis e automações web integradas ao seu site.
              </p>
            </div>
            <a
              href={buildWhatsAppUrl(
                'Olá Caio! Usei o Hub de Ferramentas da DeckCode e quero orçamento para um sistema/ferramenta sob medida.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="orc-glass-active ui-micro inline-flex shrink-0 items-center gap-2.5 rounded-full px-6 py-3.5 text-white hover:bg-white hover:text-[#0A0A0A]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Conversar no WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
