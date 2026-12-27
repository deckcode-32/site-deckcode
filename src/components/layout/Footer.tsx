import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe, MapPin, MessageCircle } from 'lucide-react';
import { DeckCodeLogo } from '@/components/ui/DeckCodeLogo';
import { ShaderSurface } from '@/components/shader/ShaderSurface';
import { BRAND } from '@/data/brand';
import { TOOLS } from '@/data/tools';
import { buildWhatsAppUrl } from '@/services/whatsapp';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#05070A] pt-16 pb-10">
      <ShaderSurface
        preset="horizonGlowFooter"
        pointerScope="local"
        className="opacity-85"
      />

      <div className="relative z-10 mx-auto max-w-[1380px] px-5 md:px-8">
        <div className="grid grid-cols-1 gap-10 pb-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link to="/" aria-label="DeckCode Home" className="inline-block">
              <DeckCodeLogo height={38} />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#9DA3BB]">
              Sites modernos, rápidos e responsivos sob medida com 3D interativo,
              shaders e foco em resultados reais para empresas e profissionais.
            </p>
            <a
              href={buildWhatsAppUrl(
                'Olá Caio! Quero solicitar um orçamento para meu site com a DeckCode.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0086BA] px-5 py-2.5 text-sm font-medium text-white shadow-[0_8px_28px_rgba(0,134,186,0.4)] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-[#009CD9]"
            >
              <MessageCircle className="h-4 w-4" />
              Falar no WhatsApp
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-[#E6EAF6]">Navegação</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9DA3BB]">
              <li>
                <Link to="/" className="transition-colors hover:text-[#38BDF8]">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/portfolio"
                  className="transition-colors hover:text-[#38BDF8]"
                >
                  Portfólio (10 projetos)
                </Link>
              </li>
              <li>
                <Link
                  to="/#servicos"
                  className="transition-colors hover:text-[#38BDF8]"
                >
                  Serviços & Planos
                </Link>
              </li>
              <li>
                <Link
                  to="/#sobre"
                  className="transition-colors hover:text-[#38BDF8]"
                >
                  Sobre Caio Moura
                </Link>
              </li>
            </ul>
          </div>

          {/* Free Tools Column */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-[#E6EAF6]">
              Ferramentas Gratuitas
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9DA3BB]">
              <li>
                <Link
                  to="/ferramentas"
                  className="transition-colors hover:text-[#38BDF8]"
                >
                  Hub de Ferramentas
                </Link>
              </li>
              {TOOLS.map((tool) => (
                <li key={tool.id}>
                  <Link
                    to={tool.path}
                    className="transition-colors hover:text-[#38BDF8]"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-[#E6EAF6]">Contato</h3>
            <ul className="mt-4 space-y-3 text-sm text-[#9DA3BB]">
              <li>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 transition-colors hover:text-[#38BDF8]"
                >
                  <MessageCircle className="h-4 w-4 text-[#38BDF8]" />
                  <span>{BRAND.whatsappDisplay}</span>
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#38BDF8]" />
                <span>deckcode.com.br</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#38BDF8]" />
                <span>{BRAND.location}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#BAC0DD]/10 pt-6 text-xs text-[#8A8888] sm:flex-row">
          <p>
            © {year} {BRAND.name} · Desenvolvido por {BRAND.founder}. Todos os direitos
            reservados.
          </p>
          <p className="text-[#9DA3BB]/80">
            React · TypeScript · Three.js · GLSL Shaders · GSAP
          </p>
        </div>
      </div>
    </footer>
  );
}
