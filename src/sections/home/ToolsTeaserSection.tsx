import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles, QrCode } from 'lucide-react';
import { TOOLS } from '@/data/tools';
import { SplitText } from '@/components/reactbits/SplitText';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';

const ICONS = {
  clock: Clock,
  sparkles: Sparkles,
  qr: QrCode,
} as const;

export function ToolsTeaserSection() {
  return (
    <section
      id="ferramentas"
      className="relative border-t border-white/8 bg-[#05070A] py-24"
    >
      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-xl">
            <SplitText
              as="h2"
              text="Ferramentas gratuitas criadas pela DeckCode"
              className="text-3xl font-normal text-white sm:text-4xl"
            />
            <p className="mt-3 text-sm leading-relaxed text-[#9DA3BB]">
              Utilitários práticos para produtividade, SEO e marketing — sem
              cadastro, 100% no navegador e prontos para usar agora.
            </p>
          </div>
          <Link
            to="/ferramentas"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] transition-colors hover:text-white"
          >
            Abrir hub de ferramentas
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {TOOLS.map((tool) => {
            const Icon = ICONS[tool.iconName];
            return (
              <Link key={tool.id} to={tool.path} className="block h-full">
                <SpotlightCard className="flex h-full flex-col justify-between rounded-[22px] border border-[#BAC0DD]/14 bg-[#121821] p-6 transition-[border-color,transform] duration-250 hover:-translate-y-1 hover:border-[#38BDF8]/50">
                  <div className="relative z-10">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#38BDF8]/35 bg-[#0086BA]/18 text-[#38BDF8]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-lg font-bold text-white">
                      {tool.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#9DA3BB]">
                      {tool.shortDescription}
                    </p>
                  </div>
                  <div className="relative z-10 mt-5 flex items-center justify-between border-t border-[#BAC0DD]/10 pt-4 text-xs font-medium text-[#38BDF8]">
                    <span>{tool.benefit}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </SpotlightCard>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
