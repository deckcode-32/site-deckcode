import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import caioPortrait from '@/assets/founder/caio-moura.webp';
import { BRAND } from '@/data/brand';
import { FAQS } from '@/data/faqs';
import { SplitText } from '@/components/reactbits/SplitText';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';

export function AboutFaqSection() {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQS[0].id);

  const toggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="sobre"
      className="relative border-t border-white/8 bg-[#05070A] py-24"
    >
      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* LEFT: Official Portrait of Caio Moura + Verbatim Bio */}
          <SpotlightCard className="rounded-[16px] border border-white/10 bg-[#11141A] p-6 sm:p-8 lg:col-span-6">
            <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-start">
              {/* Official Portrait framed with cyan studio rim light */}
              <div className="relative mx-auto h-[220px] w-[190px] shrink-0 overflow-hidden rounded-2xl border border-[#38BDF8]/35 bg-gradient-to-b from-[#041A28] via-[#132030] to-[#0C1016] shadow-[0_14px_38px_rgba(0,134,186,0.28)] sm:mx-0">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(0,194,255,0.34),transparent_64%)]"
                />
                <img
                  src={caioPortrait}
                  alt="Caio Moura — Desenvolvedor Web e Fundador da DeckCode"
                  loading="lazy"
                  className="relative z-10 h-full w-full object-cover object-top"
                />
              </div>

              <div>
                <SplitText
                  as="h2"
                  text="Sobre Caio Moura"
                  className="text-2xl font-bold text-[#E6EAF6] sm:text-3xl"
                />
                <p className="mt-1 text-xs font-semibold tracking-wider text-[#38BDF8] uppercase">
                  {BRAND.role}
                </p>
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#BAC0DD]/90">
                  {BRAND.aboutParagraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </div>
          </SpotlightCard>

          {/* RIGHT: 5 Verbatim FAQs in Smooth Glass Accordions */}
          <div className="lg:col-span-6">
            <SplitText
              as="h2"
              text="Perguntas frequentes"
              className="text-2xl font-bold text-[#E6EAF6] sm:text-3xl"
            />
            <p className="mt-2 text-sm text-[#9DA3BB]">
              Respostas diretas sobre prazos, hospedagem, integrações e como
              conduzimos seu projeto.
            </p>

            <div className="mt-6 space-y-3">
              {FAQS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
                      isOpen
                        ? 'border-[#38BDF8]/45 bg-[#151D29]'
                        : 'border-[#BAC0DD]/14 bg-[#121821] hover:border-[#BAC0DD]/28'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(item.id)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#E6EAF6] sm:text-base"
                    >
                      <span>{item.question}</span>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isOpen
                            ? 'border-[#38BDF8]/50 bg-[#0086BA]/25 text-[#38BDF8]'
                            : 'border-[#BAC0DD]/20 text-[#9DA3BB]'
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ${
                        isOpen
                          ? 'grid-rows-[1fr] opacity-100'
                          : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="px-5 pb-5 text-sm leading-relaxed text-[#BAC0DD]/85">
                          {item.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
