import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, X, Clock, Sparkles, QrCode, ArrowUpRight } from 'lucide-react';
import { DeckCodeLogo } from '@/components/ui/DeckCodeLogo';
import { TOOLS } from '@/data/tools';
import { buildWhatsAppUrl } from '@/services/whatsapp';

const TOOL_ICONS = {
  clock: Clock,
  sparkles: Sparkles,
  qr: QrCode,
} as const;

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setToolsOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleAnchorNav = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate(`/${hash}`);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,padding] duration-300 ${
        scrolled
          ? 'border-b border-white/10 bg-[#05070A]/86 py-3 backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent py-4'
      }`}
    >
      {/* Desktop: Exact full-viewport-width 7-column alignment matching Reference 1 on ANY monitor width */}
      <div className="hidden w-full grid-cols-7 items-center px-6 lg:grid xl:px-10">
        <div className="flex justify-start">
          <button
            type="button"
            onClick={() => handleAnchorNav('#sobre')}
            className="dc-nav-pill cursor-pointer rounded-full px-3.5 py-1 text-[11px] font-normal tracking-wide text-[#E6EAF6]/90"
          >
            sobre
          </button>
        </div>

        <div className="flex justify-start">
          <button
            type="button"
            onClick={() => handleAnchorNav('#servicos')}
            className="dc-nav-pill cursor-pointer rounded-full px-3.5 py-1 text-[11px] font-normal tracking-wide text-[#E6EAF6]/90"
          >
            nossa solução
          </button>
        </div>

        <div className="flex justify-start">
          <Link
            to="/portfolio"
            className={`dc-nav-pill rounded-full px-3.5 py-1 text-[11px] font-normal tracking-wide ${
              location.pathname.startsWith('/portfolio')
                ? 'border-[#00C2FF]/70 bg-[#0086BA]/25 text-white'
                : 'text-[#E6EAF6]/90'
            }`}
          >
            portfólio
          </Link>
        </div>

        <div className="flex justify-start">
          <button
            type="button"
            onClick={() => handleAnchorNav('#cases')}
            className="dc-nav-pill cursor-pointer rounded-full px-3.5 py-1 text-[11px] font-normal tracking-wide text-[#E6EAF6]/90"
          >
            cases clientes
          </button>
        </div>

        <div ref={dropdownRef} className="relative flex justify-start">
          <button
            type="button"
            onClick={() => setToolsOpen((v) => !v)}
            aria-expanded={toolsOpen}
            aria-haspopup="menu"
            className={`dc-nav-pill inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1 text-[11px] font-normal tracking-wide ${
              location.pathname.startsWith('/ferramentas')
                ? 'border-[#00C2FF]/70 bg-[#0086BA]/25 text-white'
                : 'text-[#E6EAF6]/90'
            }`}
          >
            ferramentas
            <ChevronDown
              className={`h-3 w-3 transition-transform duration-200 ${
                toolsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {toolsOpen && (
            <div
              role="menu"
              className="dc-glass absolute left-0 top-full mt-2.5 w-72 rounded-xl p-2 shadow-[0_24px_60px_rgba(0,0,0,0.82)]"
            >
              <Link
                to="/ferramentas"
                role="menuitem"
                className="mb-1 flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0086BA]/25"
              >
                <span>Todas as ferramentas gratuitas</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#38BDF8]" />
              </Link>
              <div className="my-1 h-px bg-white/10" />
              {TOOLS.map((tool) => {
                const Icon = TOOL_ICONS[tool.iconName];
                return (
                  <Link
                    key={tool.id}
                    to={tool.path}
                    role="menuitem"
                    className="flex items-start gap-2.5 rounded-lg px-3 py-2 transition-colors hover:bg-[#0086BA]/20"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#38BDF8]/30 bg-[#0086BA]/15 text-[#38BDF8]">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      <span className="block text-xs font-medium text-white">
                        {tool.name}
                      </span>
                      <span className="block text-[11px] text-[#9DA3BB]">
                        {tool.benefit}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-start">
          <a
            href={buildWhatsAppUrl(
              'Olá Caio! Vim pelo site da DeckCode e gostaria de conversar sobre um projeto.',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="dc-nav-pill rounded-full px-3.5 py-1 text-[11px] font-normal tracking-wide text-[#E6EAF6]/90"
          >
            contato
          </a>
        </div>

        {/* Col 7: Official DeckCode Vector Logo right-aligned exactly like Reference 1 */}
        <div className="flex justify-end">
          <Link
            to="/"
            aria-label="DeckCode — Ir para a página inicial"
            className="transition-opacity duration-200 hover:opacity-90"
          >
            <DeckCodeLogo height={28} />
          </Link>
        </div>
      </div>

      {/* Mobile Header */}
      <div className="mx-auto flex items-center justify-between px-5 lg:hidden">
        <Link to="/" aria-label="DeckCode — Ir para a página inicial">
          <DeckCodeLogo height={30} />
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={mobileOpen}
          className="dc-nav-pill flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="dc-glass mx-4 mt-3 rounded-xl p-4 shadow-2xl lg:hidden">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleAnchorNav('#sobre')}
              className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-white hover:bg-[#0086BA]/20"
            >
              Sobre
            </button>
            <button
              type="button"
              onClick={() => handleAnchorNav('#servicos')}
              className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-white hover:bg-[#0086BA]/20"
            >
              Nossa solução
            </button>
            <Link
              to="/portfolio"
              className="rounded-lg px-3 py-2 text-sm text-white hover:bg-[#0086BA]/20"
            >
              Portfólio
            </Link>
            <button
              type="button"
              onClick={() => handleAnchorNav('#cases')}
              className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-white hover:bg-[#0086BA]/20"
            >
              Cases clientes
            </button>

            <div className="my-2 h-px bg-white/10" />
            <Link
              to="/ferramentas"
              className="rounded-lg px-3 py-1.5 text-xs font-medium tracking-wider text-[#38BDF8] uppercase"
            >
              Ferramentas gratuitas
            </Link>
            {TOOLS.map((tool) => (
              <Link
                key={tool.id}
                to={tool.path}
                className="rounded-lg px-3 py-2 text-sm text-[#BAC0DD] hover:bg-[#0086BA]/20 hover:text-white"
              >
                {tool.name}
              </Link>
            ))}

            <a
              href={buildWhatsAppUrl(
                'Olá Caio! Vim pelo site da DeckCode e quero conversar sobre um projeto.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#0086BA] px-5 py-2.5 text-sm font-medium text-white"
            >
              Entrar em contato
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
