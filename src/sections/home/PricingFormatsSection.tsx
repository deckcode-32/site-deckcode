import { ArrowUpRight, Check, Layers, LayoutGrid, Box } from 'lucide-react';
import { BUSINESS_PLANS } from '@/data/services';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import { SplitText } from '@/components/reactbits/SplitText';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';

const PLAN_ICONS = [LayoutGrid, Layers, Box];

export function PricingFormatsSection() {
  return (
    <section
      id="formatos"
      className="relative border-t border-white/8 bg-[#05070A] py-24"
    >
      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <SplitText
            as="h2"
            text="Formatos de Projeto"
            className="text-3xl font-normal text-white sm:text-4xl"
          />
          <p className="mt-3 text-sm leading-relaxed text-[#9DA3BB] sm:text-base">
            Escolha a estrutura ideal para o momento do seu negócio — todos os
            projetos incluem cronograma claro, código limpo e suporte dedicado.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {BUSINESS_PLANS.map((plan, idx) => {
            const Icon = PLAN_ICONS[idx] ?? Layers;
            const isRec = Boolean(plan.recommended);

            return (
              <SpotlightCard
                key={plan.id}
                spotlightColor={
                  isRec ? 'rgba(0, 194, 255, 0.28)' : 'rgba(0, 134, 186, 0.18)'
                }
                className={`flex flex-col justify-between rounded-[24px] border p-7 transition-[border-color,transform] duration-300 hover:-translate-y-1 ${
                  isRec
                    ? 'border-[#38BDF8]/65 bg-gradient-to-b from-[#0A2538] via-[#101A26] to-[#111722] shadow-[0_24px_64px_rgba(0,134,186,0.28)]'
                    : 'border-[#BAC0DD]/14 bg-[#121821] hover:border-[#38BDF8]/40'
                }`}
              >
                {/* Top glow sheen on recommended card */}
                {isRec && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#00C2FF] to-transparent"
                  />
                )}

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        isRec
                          ? 'border-[#38BDF8]/50 bg-[#0086BA]/25 text-[#38BDF8]'
                          : 'border-[#BAC0DD]/18 bg-[#0C1016]/60 text-[#BAC0DD]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>

                    {isRec && (
                      <span className="rounded-full border border-[#38BDF8]/45 bg-[#0086BA]/30 px-3 py-1 text-[11px] font-semibold text-[#E6EAF6]">
                        Mais procurado
                      </span>
                    )}
                  </div>

                  <h3 className="mt-5 text-xl font-bold text-white">{plan.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#9DA3BB]">
                    {plan.subtitle}
                  </p>
                  <p className="mt-3 text-xs font-medium text-[#38BDF8]">
                    {plan.deliveryEstimate}
                  </p>

                  <ul className="mt-6 space-y-3 border-t border-[#BAC0DD]/12 pt-5">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2.5 text-sm text-[#BAC0DD]"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#00C2FF]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="relative z-10 mt-8">
                  <a
                    href={buildWhatsAppUrl(plan.whatsappContext)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
                      isRec
                        ? 'bg-[#0086BA] text-white shadow-[0_10px_28px_rgba(0,134,186,0.45)] hover:bg-[#009CD9]'
                        : 'border border-[#BAC0DD]/24 bg-[#0C1016]/60 text-[#E6EAF6] hover:border-[#38BDF8]/60 hover:bg-[#0086BA]/18'
                    }`}
                  >
                    <span>Solicitar orçamento</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
