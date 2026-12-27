import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SeoHead } from '@/components/ui/SeoHead';
import { DeckCodeMark } from '@/components/ui/DeckCodeLogo';

export function NotFoundPage() {
  return (
    <>
      <SeoHead
        title="Página não encontrada (404)"
        description="A página solicitada não foi encontrada no site da DeckCode."
      />
      <section className="flex min-h-[75vh] flex-col items-center justify-center bg-transparent px-5 pt-24 text-center">
        <DeckCodeMark size={56} />
        <p className="mt-5 text-sm font-semibold tracking-widest text-[#38BDF8] uppercase">
          Erro 404
        </p>
        <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
          Página não encontrada
        </h1>
        <p className="mt-3 max-w-md text-sm text-[#9DA3BB]">
          O endereço que você acessou não existe ou foi movido. Explore nosso
          portfólio ou volte para a página inicial.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0086BA] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#009CD9]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para a Home
        </Link>
      </section>
    </>
  );
}
