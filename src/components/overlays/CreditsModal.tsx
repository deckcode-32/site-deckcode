import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ArrowLeft, ArrowUpRight, Sparkles } from 'lucide-react';
import { BRAND } from '@/data/brand';
import { EASES } from '@/motion/eases';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { getMainLenis } from '@/hooks/useDualLenis';
import { setCursorMode, worldState } from '@/motion/worldState';
import { DeckCodeWordmark } from '@/components/ui/DeckCodeLogo';
import { useRouteTransition } from '@/hooks/useRouteTransition';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import { renderQrToDataUrl } from '@/services/qrExporter';
import {
  ClockWireframeArt,
  CreditsOrbWireframeArt,
  HubBlocksWireframeArt,
  PromptsWireframeArt,
  QrCardsWireframeArt,
} from '@/components/overlays/BentoToolArt';

interface CreditsModalProps {
  open: boolean;
  onClose: () => void;
}

type OverlayView = 'menu' | 'credits';

interface BentoCardItem {
  id: string;
  label: string;
  eyebrow: string;
  description: string;
  path?: string;
  action?: 'credits';
  span?: 'wide';
  art: React.ReactNode;
}

const BENTO_TOOLS: BentoCardItem[] = [
  {
    id: 'marcador-de-ponto',
    label: 'Marcador de Ponto',
    eyebrow: '/ferramentas/marcador-de-ponto',
    description: 'Cronômetro inteligente, pausas e exportação em CSV.',
    path: '/ferramentas/marcador-de-ponto',
    art: <ClockWireframeArt />,
  },
  {
    id: 'chat-gpt',
    label: 'Prompts SEO',
    eyebrow: '/ferramentas/chat-gpt',
    description: '7 prompts estratégicos de SEO para ChatGPT em 1 clique.',
    path: '/ferramentas/chat-gpt',
    art: <PromptsWireframeArt />,
  },
  {
    id: 'gerador-qr-code',
    label: 'Gerador de QR Code',
    eyebrow: '/ferramentas/gerador-qr-code',
    description: 'Cores, fundo transparente, logo central e exportação PNG / SVG.',
    path: '/ferramentas/gerador-qr-code',
    span: 'wide',
    art: <QrCardsWireframeArt />,
  },
  {
    id: 'hub-ferramentas',
    label: 'Hub de Ferramentas',
    eyebrow: '/ferramentas',
    description: 'Todos os utilitários gratuitos da DeckCode no navegador.',
    path: '/ferramentas',
    art: <HubBlocksWireframeArt />,
  },
  {
    id: 'creditos-ficha',
    label: 'Créditos & Ficha',
    eyebrow: 'direção, webgl2 & áudio',
    description: 'Stack técnica, parcerias e autoria do estúdio.',
    action: 'credits',
    art: <CreditsOrbWireframeArt />,
  },
];

const WHATSAPP_URL = buildWhatsAppUrl(
  'Olá Caio! Estava navegando pelo menu DeckCode e gostaria de conversar sobre um projeto.',
);

/**
 * Fullscreen GSAP Bento Menu & Credits Hub (adapted to DeckCode's obsidian + moonlit steel-blue +
 * warm champagne-peach palette, replicating the exact structural elegance of the reference bento layout):
 * - Top bar: Official DeckCodeLogo · centered micro eyebrow · white pill "Fechar" (magnetic)
 * - Left panel: Atmospheric blurred mood background · navigation links · frosted QR WhatsApp card
 * - Right Bento grid: 4 exact legacy DeckCode tool routes (/ferramentas/...) + Créditos & Ficha subview
 */
export function CreditsModal({ open, onClose }: CreditsModalProps) {
  const location = useLocation();
  const { navigateWithTransition } = useRouteTransition();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const ambientGlowRef = useRef<HTMLDivElement | null>(null);
  const sidebarGlowRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const creditsViewRef = useRef<HTMLDivElement | null>(null);
  const closingRef = useRef(false);

  const [view, setView] = useState<OverlayView>('menu');
  const [qrUrl, setQrUrl] = useState<string>('');
  const viewRef = useRef<OverlayView>('menu');
  const switchedOnceRef = useRef(false);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  // Generate crisp real WhatsApp QR code once when opened
  useEffect(() => {
    if (!open || qrUrl) return;
    let active = true;
    renderQrToDataUrl({
      text: WHATSAPP_URL,
      size: 220,
      fgColor: '#0A0A0A',
      bgColor: '#FFFFFF',
      transparentBg: false,
      margin: 1,
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        // Silent fallback if canvas is unavailable
      });
    return () => {
      active = false;
    };
  }, [open, qrUrl]);

  // Reset subview to bento menu whenever freshly opened
  useEffect(() => {
    if (open) {
      setView('menu');
      viewRef.current = 'menu';
      switchedOnceRef.current = false;
      closingRef.current = false;
    }
  }, [open]);

  // Graceful GSAP Exit before unmounting overlay
  const animateClose = useCallback(
    (after?: () => void) => {
      if (closingRef.current) return;
      closingRef.current = true;
      setCursorMode('default');

      const root = rootRef.current;
      if (!root) {
        onClose();
        after?.();
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          closingRef.current = false;
          onClose();
          after?.();
        },
      });

      const items = root.querySelectorAll('[data-bento-card], [data-credits-panel], [data-sidebar-item]');
      tl.to(items, {
        y: 18,
        opacity: 0,
        scale: 0.97,
        duration: 0.24,
        stagger: { amount: 0.1, from: 'end' },
        ease: 'power2.in',
      }).to(
        root,
        {
          opacity: 0,
          duration: 0.22,
          ease: 'power2.inOut',
        },
        '-=0.14',
      );
    },
    [onClose],
  );

  // Escape key & GSAP Opening Choreography + Subtle Mouse Parallax
  useEffect(() => {
    if (!open || !rootRef.current) return;
    const root = rootRef.current;

    const lenis = getMainLenis();
    lenis?.stop();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (viewRef.current === 'credits') {
          setView('menu');
        } else {
          animateClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);

    const ctx = gsap.context(() => {
      gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.36, ease: EASES.jorisOut });

      const headerEls = root.querySelectorAll('[data-menu-header]');
      gsap.fromTo(
        headerEls,
        { y: -16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, stagger: 0.05, ease: EASES.copyReveal, delay: 0.04 },
      );

      if (ambientGlowRef.current) {
        gsap.fromTo(
          ambientGlowRef.current,
          { scale: 1.16, opacity: 0 },
          { scale: 1, opacity: 1, duration: 1.1, ease: EASES.jorisOut },
        );
      }

      const sidebarItems = root.querySelectorAll('[data-sidebar-item]');
      gsap.fromTo(
        sidebarItems,
        { x: -22, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.68, stagger: 0.06, ease: EASES.copyReveal, delay: 0.06 },
      );

      const cards = root.querySelectorAll('[data-bento-card]');
      gsap.fromTo(
        cards,
        { y: 34, scale: 0.96, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.72,
          stagger: 0.065,
          ease: EASES.copyReveal,
          delay: 0.1,
        },
      );

      const artLayers = root.querySelectorAll('[data-art-layer], [data-fan-layer]');
      gsap.fromTo(
        artLayers,
        { opacity: 0, x: 16 },
        { opacity: 1, x: 0, duration: 0.8, stagger: 0.03, ease: EASES.copyReveal, delay: 0.22 },
      );
    }, root);

    // Subtle pointer parallax on the atmospheric glow layers
    const glowX = ambientGlowRef.current
      ? gsap.quickTo(ambientGlowRef.current, 'x', { duration: 0.9, ease: 'power3.out' })
      : null;
    const glowY = ambientGlowRef.current
      ? gsap.quickTo(ambientGlowRef.current, 'y', { duration: 0.9, ease: 'power3.out' })
      : null;
    const sideX = sidebarGlowRef.current
      ? gsap.quickTo(sidebarGlowRef.current, 'x', { duration: 1.1, ease: 'power3.out' })
      : null;
    const sideY = sidebarGlowRef.current
      ? gsap.quickTo(sidebarGlowRef.current, 'y', { duration: 1.1, ease: 'power3.out' })
      : null;

    const onPointerMove = (e: PointerEvent) => {
      if (worldState.gyroActive) return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      glowX?.(nx * 46);
      glowY?.(ny * 32);
      sideX?.(nx * -28);
      sideY?.(ny * -24);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const syncGyroGlow = () => {
      if (!worldState.gyroActive) return;
      const gx = worldState.gyroX;
      const gy = worldState.gyroY;
      glowX?.(gx * 52);
      glowY?.(gy * 38);
      sideX?.(gx * -32);
      sideY?.(gy * -26);
    };
    gsap.ticker.add(syncGyroGlow);

    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', onPointerMove);
      gsap.ticker.remove(syncGyroGlow);
      lenis?.start();
      ctx.revert();
    };
  }, [open, animateClose]);

  // Animate subview transitions between Bento Tools Grid and Credits Sheet (without replaying shell intro)
  useEffect(() => {
    if (!open) return;
    if (view === 'credits' && creditsViewRef.current) {
      switchedOnceRef.current = true;
      const lines = creditsViewRef.current.querySelectorAll('[data-credit-line]');
      gsap.fromTo(
        lines,
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, stagger: 0.06, ease: EASES.copyReveal, delay: 0.04 },
      );
    } else if (view === 'menu' && switchedOnceRef.current && bentoGridRef.current) {
      const cards = bentoGridRef.current.querySelectorAll('[data-bento-card]');
      gsap.fromTo(
        cards,
        { y: 22, scale: 0.97, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.52, stagger: 0.045, ease: EASES.copyReveal },
      );
    }
  }, [open, view]);

  // Card hover choreography (spotlight gradient + isometric wireframe float / card fan!)
  const handleCardEnter = (e: React.PointerEvent<HTMLButtonElement>, isWide?: boolean) => {
    setCursorMode('ring');
    audioEngine.trigger('hover', isWide ? 0.55 : 0.72);
    const el = e.currentTarget;
    const artLayers = el.querySelectorAll('[data-art-layer]');
    const fanLayers = el.querySelectorAll('[data-fan-layer]');

    if (artLayers.length > 0) {
      artLayers.forEach((layer, i) => {
        gsap.to(layer, {
          x: -6 - i * 4,
          y: -3 - i * 2,
          scale: 1.035,
          duration: 0.55,
          ease: 'power3.out',
          overwrite: 'auto',
          transformOrigin: 'center center',
        });
      });
    }

    // Iconic NG.CARD-style isometric deck fan-out on the wide QR Generator card
    if (fanLayers.length > 0) {
      const baseOffsets = [-175, -116, -58, 0];
      const hoverOffsets = [-225, -150, -76, 0];
      fanLayers.forEach((layer, i) => {
        const start = baseOffsets[i] ?? 0;
        const target = hoverOffsets[i] ?? 0;
        gsap.to(layer, {
          x: target - start,
          y: i === 3 ? -4 : -i * 2,
          duration: 0.62,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      });
    }
  };

  const handleCardMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    e.currentTarget.style.setProperty('--mx', `${mx.toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${my.toFixed(1)}%`);
  };

  const handleCardLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    setCursorMode('default');
    audioEngine.trigger('hoverOut', 0.5);
    const el = e.currentTarget;
    const artLayers = el.querySelectorAll('[data-art-layer]');
    const fanLayers = el.querySelectorAll('[data-fan-layer]');

    if (artLayers.length > 0) {
      gsap.to(artLayers, {
        x: 0,
        y: 0,
        scale: 1,
        duration: 0.65,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
    if (fanLayers.length > 0) {
      gsap.to(fanLayers, {
        x: 0,
        y: 0,
        duration: 0.72,
        ease: EASES.magnetic,
        overwrite: 'auto',
      });
    }
  };

  // Magnetic top-right Fechar pill
  const handleClosePillMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = closeBtnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.3;
    gsap.to(el, { x: dx, y: dy, duration: 0.32, ease: 'power3.out', overwrite: 'auto' });
  };

  const handleClosePillLeave = () => {
    setCursorMode('default');
    if (!closeBtnRef.current) return;
    gsap.to(closeBtnRef.current, { x: 0, y: 0, duration: 0.75, ease: EASES.magnetic, overwrite: 'auto' });
  };

  const handleCardClick = (item: BentoCardItem) => {
    audioEngine.unlock();
    audioEngine.trigger('confirm', 0.7);
    if (item.action === 'credits') {
      setView('credits');
      return;
    }
    if (item.path) {
      const targetPath = item.path;
      animateClose(() => {
        delete document.documentElement.dataset.overlayOpen;
        delete document.documentElement.dataset.caseOpen;
        navigateWithTransition(targetPath);
      });
    }
  };

  const handleScrollToSection = (selector: string) => {
    audioEngine.unlock();
    audioEngine.trigger('confirm', 0.45);
    const onHome = location.pathname === '/';
    animateClose(() => {
      if (onHome) {
        window.setTimeout(() => {
          getMainLenis()?.scrollTo(selector, { duration: 1.25 });
        }, 60);
      } else {
        navigateWithTransition('/', { scrollToSelector: selector });
      }
    });
  };

  if (!open) return null;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Menu de Ferramentas e Créditos DeckCode"
      data-lenis-prevent
      style={{ WebkitOverflowScrolling: 'touch' }}
      className="fixed inset-0 z-[9600] flex flex-col overflow-y-auto overscroll-contain touch-pan-y bg-[#030406] text-white lg:overflow-hidden"
    >
      {/* Top Bar (mirroring official logo left · centered tagline · white pill button right) */}
      <div className="sticky top-0 z-20 flex shrink-0 items-center justify-between bg-[#030406]/88 px-4 py-3.5 backdrop-blur-md md:px-6 md:py-4 lg:static lg:bg-transparent lg:backdrop-blur-none">
        <button
          type="button"
          data-menu-header
          onClick={() => handleScrollToSection('#hero')}
          onPointerEnter={() => {
            setCursorMode('ring');
            audioEngine.trigger('hover', 0.25);
          }}
          onPointerLeave={() => setCursorMode('default')}
          className="cursor-pointer transition-opacity hover:opacity-85"
          aria-label="DeckCode — voltar ao início"
        >
          <DeckCodeWordmark height={16} className="h-[14px] md:h-[16px]" />
        </button>

        <p
          data-menu-header
          className="hidden text-[11px] font-medium tracking-[0.22em] text-white/50 uppercase lg:block"
        >
          ESTÚDIO DE ENGENHARIA WEB, 3D &amp; FERRAMENTAS
        </p>

        <button
          ref={closeBtnRef}
          type="button"
          data-menu-header
          onClick={() => animateClose()}
          onPointerEnter={() => {
            setCursorMode('ring');
            audioEngine.trigger('hover', 0.9);
          }}
          onPointerMove={handleClosePillMove}
          onPointerLeave={handleClosePillLeave}
          aria-label="Fechar menu"
          className="cursor-pointer rounded-full bg-white px-6 py-2.5 text-[13px] font-semibold tracking-[-0.01em] text-[#0A0A0A] shadow-[0_6px_28px_rgba(255,255,255,0.18)] transition-colors hover:bg-[#FFE3D6]"
        >
          Fechar
        </button>
      </div>

      {/* Main Split Fullscreen Bento Area */}
      <div className="relative flex shrink-0 flex-col gap-3.5 px-4 pb-8 lg:grid lg:flex-1 lg:grid-cols-[minmax(280px,28.5%)_1fr] lg:gap-4 lg:overflow-hidden lg:px-5 lg:pb-5">
        {/* Atmospheric Moonlit Steel-Blue + Champagne-Peach Ambient Bleed Behind Bento Gaps */}
        <div
          ref={ambientGlowRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 opacity-90"
        >
          <div
            className="absolute top-[22%] left-[44%] h-[420px] w-[520px] rounded-full blur-[110px]"
            style={{
              background:
                'radial-gradient(circle, rgba(23,52,90,0.78) 0%, rgba(126,91,239,0.28) 45%, rgba(0,0,0,0) 75%)',
            }}
          />
          <div
            className="absolute right-[10%] bottom-[16%] h-[360px] w-[420px] rounded-full blur-[115px]"
            style={{
              background:
                'radial-gradient(circle, rgba(255,227,214,0.28) 0%, rgba(23,52,90,0.42) 52%, rgba(0,0,0,0) 78%)',
            }}
          />
        </div>

        {/* Left Column — Atmospheric Brand Panel + Nav Links + Frosted QR WhatsApp Card */}
        <aside
          data-sidebar-item
          className="relative z-10 flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[20px] border border-white/12 bg-[#07090E] p-6 lg:min-h-0 lg:p-7"
        >
          {/* Blurred moody atmospheric glow backdrop matching DeckCode Hero palette */}
          <div
            ref={sidebarGlowRef}
            aria-hidden="true"
            className="pointer-events-none absolute -inset-12 z-0"
          >
            <img
              src="/assets/images/caio-portrait-bw.webp?v=2"
              alt=""
              className="h-full w-full scale-110 object-cover opacity-[0.18] blur-[18px] saturate-0"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 22% 18%, rgba(56,118,196,0.52) 0%, rgba(23,52,90,0.26) 36%, transparent 65%), radial-gradient(circle at 72% 48%, rgba(255,212,188,0.38) 0%, rgba(132,88,210,0.26) 34%, transparent 66%), linear-gradient(180deg, rgba(4,6,10,0.35) 0%, rgba(4,6,10,0.88) 100%)',
              }}
            />
          </div>

          {/* Top eyebrow inside left atmospheric panel */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-[11px] font-medium tracking-[0.1em] text-white/80 uppercase backdrop-blur-md">
              <span className="emerald-dot-pulse h-1.5 w-1.5 rounded-full" />
              {BRAND.location}
            </span>
          </div>

          {/* Lower Navigation Links + Bottom Frosted QR Card */}
          <div className="relative z-10 mt-10 flex flex-col gap-5 lg:mt-auto">
            <nav aria-label="Navegação do menu" className="flex flex-col">
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.trigger('hover', 0.4);
                  setView((prev) => (prev === 'credits' ? 'menu' : 'credits'));
                }}
                onPointerEnter={() => {
                  setCursorMode('ring');
                  audioEngine.trigger('hover', 0.35);
                }}
                onPointerLeave={() => setCursorMode('default')}
                className="group flex cursor-pointer items-center justify-between border-b border-white/15 py-3.5 text-left text-[17px] font-medium tracking-[-0.02em] text-white/90 transition-colors hover:text-[#FFE3D6]"
              >
                <span>{view === 'credits' ? 'Menu de Ferramentas' : 'Créditos & Ficha'}</span>
                <ArrowUpRight className="h-4 w-4 text-white/45 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
              </button>

              <button
                type="button"
                onClick={() => handleScrollToSection('#portfolio')}
                onPointerEnter={() => {
                  setCursorMode('ring');
                  audioEngine.trigger('hover', 0.35);
                }}
                onPointerLeave={() => setCursorMode('default')}
                className="group flex cursor-pointer items-center justify-between border-b border-white/15 py-3.5 text-left text-[17px] font-medium tracking-[-0.02em] text-white/90 transition-colors hover:text-[#FFE3D6]"
              >
                <span>Projetos Selecionados</span>
                <ArrowUpRight className="h-4 w-4 text-white/45 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
              </button>

              <button
                type="button"
                onClick={() => handleScrollToSection('#contato')}
                onPointerEnter={() => {
                  setCursorMode('ring');
                  audioEngine.trigger('hover', 0.35);
                }}
                onPointerLeave={() => setCursorMode('default')}
                className="group flex cursor-pointer items-center justify-between py-3.5 text-left text-[17px] font-medium tracking-[-0.02em] text-white/90 transition-colors hover:text-[#FFE3D6]"
              >
                <span>Contato &amp; Orçamento</span>
                <ArrowUpRight className="h-4 w-4 text-white/45 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
              </button>
            </nav>

            {/* Bottom Frosted Glass Card with Real Scannable WhatsApp QR Code */}
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onPointerEnter={() => {
                setCursorMode('ring');
                audioEngine.trigger('hover', 0.65);
              }}
              onPointerLeave={() => setCursorMode('default')}
              className="group flex items-center justify-between gap-4 rounded-[16px] border border-white/20 bg-white/[0.12] p-4 backdrop-blur-xl transition-all duration-300 hover:border-white/38 hover:bg-white/[0.16]"
            >
              <div className="min-w-0">
                <p className="text-[18px] leading-tight font-medium tracking-[-0.02em] text-white">
                  Fale no WhatsApp
                </p>
                <p className="mt-1 text-[12px] text-white/75">{BRAND.whatsappDisplay}</p>
                <p className="mt-0.5 text-[11px] text-white/55">{BRAND.email}</p>
              </div>
              <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-105">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="QR Code para conversar com a DeckCode no WhatsApp"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#0A0A0A] border-t-transparent" />
                )}
              </div>
            </a>
          </div>
        </aside>

        {/* Right Column — 3-Row Isometric Bento Grid (or smooth Credits subview!) */}
        <div className="relative z-10 flex flex-col lg:min-h-0 lg:flex-1">
          {view === 'menu' ? (
            <div
              ref={bentoGridRef}
              className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:flex-1 lg:grid-rows-[1fr_1.08fr_1fr] lg:gap-4"
            >
              {BENTO_TOOLS.map((item) => {
                const isWide = item.span === 'wide';
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-bento-card
                    onClick={() => handleCardClick(item)}
                    onPointerEnter={(e) => handleCardEnter(e, isWide)}
                    onPointerMove={handleCardMove}
                    onPointerLeave={handleCardLeave}
                    className={`group relative flex min-h-[195px] cursor-pointer flex-col justify-end overflow-hidden rounded-[20px] border border-white/15 bg-[#050608]/92 p-6 text-left transition-[border-color,background-color] duration-300 hover:border-white/38 hover:bg-[#080A0F]/95 lg:min-h-0 ${
                      isWide ? 'md:col-span-2' : ''
                    }`}
                  >
                    {/* Cursor-tracked soft moonlit + warm peach spotlight */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      style={{
                        background:
                          'radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(255,227,214,0.12), rgba(70,126,204,0.08) 42%, transparent 72%)',
                      }}
                    />

                    {/* Subtle isometric wireframe illustration anchored right */}
                    <div
                      className={`pointer-events-none absolute inset-y-0 right-0 transition-opacity duration-300 ${
                        isWide ? 'w-[72%] opacity-95 md:w-[66%]' : 'w-[78%] opacity-90'
                      }`}
                    >
                      {item.art}
                    </div>

                    {/* Soft left fade so bottom-left typography always reads razor-sharp */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050608] via-[#050608]/75 to-transparent"
                    />

                    {/* Bottom-left card copy matching reference image */}
                    <div className="relative z-10 flex max-w-[340px] flex-col gap-1.5">
                      <span className="text-[11px] font-medium tracking-[0.06em] text-white/40 transition-colors duration-300 group-hover:text-[#FFE3D6]/80">
                        {item.eyebrow}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[20px] font-medium tracking-[-0.03em] text-white md:text-[22px]">
                          {item.label}
                        </span>
                        <ArrowUpRight className="h-4 w-4 -translate-x-1 text-white/0 transition-all duration-300 group-hover:translate-x-0 group-hover:text-white/90" />
                      </div>
                      <p className="text-[12.5px] leading-snug text-white/55 opacity-0 transition-all duration-300 group-hover:opacity-100">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              ref={creditsViewRef}
              data-credits-panel
              className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-[20px] border border-white/15 bg-[#050608]/92 p-7 md:p-10"
            >
              {/* Soft background DeckCode wireframe watermark */}
              <div className="pointer-events-none absolute -right-12 -bottom-10 h-[360px] w-[420px] opacity-25">
                <CreditsOrbWireframeArt />
              </div>

              <div className="relative z-10 flex items-center justify-between gap-4">
                <button
                  type="button"
                  data-credit-line
                  onClick={() => {
                    audioEngine.trigger('hover', 0.35);
                    setView('menu');
                  }}
                  onPointerEnter={() => setCursorMode('ring')}
                  onPointerLeave={() => setCursorMode('default')}
                  className="orc-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[12px] font-medium tracking-[0.06em] text-white/90 uppercase"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Voltar às Ferramentas
                </button>
                <span data-credit-line className="ui-micro inline-flex items-center gap-1.5 text-white/50">
                  <Sparkles className="h-3.5 w-3.5 text-[#FFE3D6]" />
                  Ficha Técnica
                </span>
              </div>

              <div className="relative z-10 my-auto max-w-[700px] space-y-5 py-8">
                <p data-credit-line className="ui-micro tracking-[0.18em] text-[#FFE3D6]/80">
                  DIREÇÃO, CÓDIGO &amp; EXPERIÊNCIA
                </p>
                <h2 data-credit-line className="copy-l text-white">
                  {BRAND.founder} — Fundador da {BRAND.name}
                </h2>
                <p data-credit-line className="text-[16px] leading-relaxed text-white/70">
                  Desenvolvimento WebGL2, Shaders GLSL, Bloom Piramidal HDR, Física de Tecido GPU,
                  Animações GSAP, Lenis Smooth Scroll e Síntese Sonora Procedural via Web Audio API.
                </p>
                <div
                  data-credit-line
                  className="grid grid-cols-1 gap-4 border-t border-white/12 pt-5 sm:grid-cols-3"
                >
                  <div>
                    <p className="ui-micro text-white/45">EXPERIÊNCIA</p>
                    <p className="mt-1.5 text-[15px] text-white">{BRAND.yearsExperience} anos · {BRAND.companyExperience}</p>
                  </div>
                  <div>
                    <p className="ui-micro text-white/45">BASE</p>
                    <p className="mt-1.5 text-[15px] text-white">{BRAND.location}</p>
                  </div>
                  <div>
                    <p className="ui-micro text-white/45">PARCERIAS</p>
                    <p className="mt-1.5 text-[15px] text-white">Alterdata, Projetando &amp; Cine.Ema</p>
                  </div>
                </div>
              </div>

              <div data-credit-line className="relative z-10 flex flex-wrap items-center gap-4 text-[12px] tracking-[0.06em] text-white/45 uppercase">
                <span>© {new Date().getFullYear()} {BRAND.name}</span>
                <span>·</span>
                <a
                  href={BRAND.domain}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  deckcode.com.br
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
