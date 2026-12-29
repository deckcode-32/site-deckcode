import { useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { SeoHead } from '@/components/ui/SeoHead';
import { DeckCodeMark } from '@/components/ui/DeckCodeLogo';
import { TransitionLink } from '@/components/chrome/RouteTransitionProvider';
import { usePageEntrance } from '@/hooks/usePageEntrance';

export function NotFoundPage() {
  const pageRef = useRef<HTMLElement | null>(null);
  usePageEntrance(pageRef, 'notFound');

  return (
    <>
      <SeoHead
        title="Página não encontrada (404)"
        description="A página solicitada não foi encontrada no site da DeckCode."
        noindex
      />

      <section
        ref={pageRef}
        className="flex min-h-[calc(100vh-88px)] flex-col items-center justify-center px-5 pt-24 pb-16 text-center"
      >
        <div data-reveal-hero className="opacity-90">
          <DeckCodeMark size={54} />
        </div>

        <div data-reveal-hero className="mt-6 inline-flex items-center gap-2.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FFE3D6]" aria-hidden="true" />
          <span className="ui-micro text-[11px] tracking-[0.2em] text-white/60">
            ERRO 404
          </span>
        </div>

        <h1 data-reveal-hero className="copy-xl mt-3 text-white">
          Página não encontrada
        </h1>

        <p
          data-reveal-hero
          className="mt-3 max-w-md text-[15px] leading-relaxed text-[#8A8F9B]"
        >
          O endereço que você acessou não existe ou foi movido. Volte ao início ou
          explore nossas ferramentas gratuitas.
        </p>

        <div data-reveal-hero className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <TransitionLink
            to="/"
            className="dc-pill-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-[13px] font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar ao início</span>
          </TransitionLink>

          <TransitionLink
            to="/ferramentas"
            className="orc-glass ui-micro inline-flex items-center rounded-full px-5 py-3 text-[11px] tracking-[0.12em] text-white/85 hover:text-white"
          >
            Ver ferramentas
          </TransitionLink>
        </div>
      </section>
    </>
  );
}
