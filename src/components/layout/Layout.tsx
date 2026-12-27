import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BRAND } from '@/data/brand';
import { DeckCodeWordmark } from '@/components/ui/DeckCodeLogo';

interface LayoutProps {
  children: ReactNode;
}

/**
 * Shell Layout:
 * - On "/" and "/portfolio/*" routes: renders immersive zero-chrome obsidian canvas (handled by HomePage / orchestrated chrome).
 * - On "/ferramentas/*" and utility routes: renders sleek minimal #0A0A0A obsidian header & back link.
 */
export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isImmersiveHome =
    location.pathname === '/' || location.pathname.startsWith('/portfolio');

  useEffect(() => {
    if (!isImmersiveHome) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [location.pathname, isImmersiveHome]);

  if (isImmersiveHome) {
    return (
      <div className="relative min-h-screen bg-[#0A0A0A] text-white">
        <main id="conteudo-principal">{children}</main>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#0A0A0A] text-white">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0A0A0A]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center transition-opacity hover:opacity-80" aria-label="DeckCode — início">
            <DeckCodeWordmark height={15} />
          </Link>

          <nav className="flex items-center gap-5">
            <Link to="/ferramentas" className="ui-micro text-white/70 transition-colors hover:text-white">
              FERRAMENTAS
            </Link>
            <Link
              to="/"
              className="orc-glass ui-micro rounded-full px-4 py-2 text-white/90 hover:text-white"
            >
              ← VOLTAR AO SITE
            </Link>
          </nav>
        </div>
      </header>

      <main id="conteudo-principal" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-white/10 px-6 py-8 text-center text-[12px] text-[#818181]">
        © {new Date().getFullYear()} {BRAND.name} · {BRAND.location}
      </footer>
    </div>
  );
}
