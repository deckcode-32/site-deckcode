import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND } from '@/data/brand';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import type { ClothGalleryEngine } from '@/webgl/cloth/ClothGalleryEngine';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode } from '@/motion/worldState';

interface WhatIDoFooterSectionProps {
  clothEngine: ClothGalleryEngine | null;
  onOpenCredits: () => void;
}

const CAPABILITIES = [
  'Sites & Landing Pages',
  'Experiência & UX sob medida',
  'WebGL & 3D Interativo',
  'Animações GSAP & Motion',
  'Sistemas & Ferramentas Web',
  'Performance, SEO & Suporte',
];

const PORTRAIT_ID = 'deckcode-founder-portrait';

/**
 * Section 5B — What I Do + Founder Iridescent Cloth Portrait + Get In Touch Wave Underline + Footer
 * Matches orchestrated.nl (`step_10_shot_3` & `step_10_shot_4`) pixel-for-pixel:
 * - Caio Moura's high-contrast B&W studio portrait rendered inside ClothGalleryEngine (`isPortrait: true`)
 *   so it reacts with GPU cloth physics, iridescent oil-sheen silk veil & leaf rustle audio!
 * - 2-column capability list + founder bio
 * - Giant contact email with interactive spring-plucked wave underline `<canvas>` + string SFX
 * - Clean links (WhatsApp, Ferramentas, Créditos) + obsidian legal footer
 */
export function WhatIDoFooterSection({ clothEngine, onOpenCredits }: WhatIDoFooterSectionProps) {
  const portraitRef = useRef<HTMLDivElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);

  // Interactive guitar-string spring state for the email underline canvas
  const stringState = useRef({
    y: 0,
    vy: 0,
    pluckX: 0.5,
    hovered: false,
    lastPluckMs: 0,
  });

  // Register Caio Moura's studio monochrome portrait into ClothGalleryEngine (`isPortrait: true`)
  useEffect(() => {
    const el = portraitRef.current;
    if (!clothEngine || !el) return;

    clothEngine.registerItem({
      id: PORTRAIT_ID,
      element: el,
      posterUrl: '/assets/images/caio-portrait-bw.webp?v=2',
      showPill: false,
      showCtrl: false,
      isPortrait: true,
      aspect: 4 / 5,
    });

    return () => {
      clothEngine.unregisterItem(PORTRAIT_ID);
    };
  }, [clothEngine]);

  // Interactive Email Underline Canvas (damped harmonic string physics)
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 560;
    const height = 32;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(200, Math.round(rect.width || 560));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let prev = performance.now();
    const render = () => {
      const now = performance.now();
      const dt = Math.min(0.033, Math.max(0.001, (now - prev) / 1000));
      prev = now;

      const s = stringState.current;
      // Spring-damper harmonic oscillation
      const k = 260;
      const damp = 7.5;
      const acc = -k * s.y - damp * s.vy;
      s.vy += acc * dt;
      s.y += s.vy * dt;

      ctx.clearRect(0, 0, width, height);
      const midY = height * 0.5;
      const energy = Math.min(1, Math.abs(s.y) / 11 + (s.hovered ? 0.45 : 0));

      ctx.beginPath();
      const grad = ctx.createLinearGradient(0, 0, width, 0);
      if (energy > 0.15) {
        grad.addColorStop(0, 'rgba(255,255,255,0.22)');
        grad.addColorStop(0.28, 'rgba(255,214,196,0.85)');
        grad.addColorStop(0.55, 'rgba(170,215,255,0.92)');
        grad.addColorStop(0.8, 'rgba(205,175,255,0.85)');
        grad.addColorStop(1, 'rgba(255,255,255,0.22)');
      } else {
        grad.addColorStop(0, 'rgba(255,255,255,0.12)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
        grad.addColorStop(1, 'rgba(255,255,255,0.12)');
      }
      ctx.strokeStyle = grad;
      ctx.lineWidth = energy > 0.15 ? 2 : 1.25;
      ctx.lineCap = 'round';

      const cx = s.pluckX * width;
      const hoverRipple = s.hovered ? Math.sin(now * 0.009) * 3.5 : 0;
      ctx.moveTo(0, midY);
      ctx.quadraticCurveTo(cx, midY + (s.y * 2.4 + hoverRipple), width, midY);
      ctx.stroke();

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const pluckString = (e: React.PointerEvent<HTMLElement>, impulse = 135) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0.12, Math.min(0.88, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const s = stringState.current;
    s.pluckX = nx;
    s.hovered = true;
    const now = performance.now();
    if (now - s.lastPluckMs > 180) {
      s.vy += impulse * (Math.random() > 0.5 ? 1 : -1);
      s.lastPluckMs = now;
      audioEngine.trigger('string', nx);
    }
  };

  const handlePortraitMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const v = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    clothEngine?.onPointerMove(PORTRAIT_ID, u, v, false, false);
  };

  const handleCopyEmail = async () => {
    audioEngine.unlock();
    audioEngine.trigger('confirm', 0.4);
    try {
      await navigator.clipboard.writeText(BRAND.email);
    } catch {
      // Clipboard fallback ignored
    }
    setEmailCopied(true);
    window.setTimeout(() => setEmailCopied(false), 2400);
  };

  return (
    <footer
      id="contato"
      className="relative z-10 flex w-full flex-col gap-[16vh] px-[4vw] pt-[4vh] pb-10"
      aria-label="O que eu faço e Contato"
    >
      {/* What I Do + Founder Monochrome Iridescent Cloth Portrait (exact orchestrated.nl introCard) */}
      <div className="flex flex-col items-start gap-10 md:flex-row md:items-center md:gap-[4vw]">
        {/* Caio Moura Portrait anchored 1:1 into ClothGalleryEngine (`isPortrait: true`) */}
        <div
          ref={portraitRef}
          data-gl=""
          data-sound-cloth=""
          aria-label={`Retrato de ${BRAND.founder}`}
          onPointerEnter={(e) => {
            setCursorMode('ring');
            const rect = e.currentTarget.getBoundingClientRect();
            const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
            const v = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
            clothEngine?.onPointerEnter(PORTRAIT_ID, u, v);
          }}
          onPointerMove={handlePortraitMove}
          onPointerLeave={() => {
            setCursorMode('default');
            clothEngine?.onPointerLeave(PORTRAIT_ID);
          }}
          onClick={(e) => {
            audioEngine.unlock();
            const rect = e.currentTarget.getBoundingClientRect();
            const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
            const v = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
            clothEngine?.triggerTap(PORTRAIT_ID, u, v);
          }}
          className="relative aspect-[4/5] w-[170px] shrink-0 cursor-pointer overflow-hidden rounded-[6px] sm:w-[200px] md:w-[clamp(190px,16vw,260px)]"
        >
          <img
            src="/assets/images/caio-portrait-bw.webp?v=2"
            alt={`${BRAND.founder} — Fundador da ${BRAND.name}`}
            className="pointer-events-none h-full w-full object-cover opacity-0"
            loading="lazy"
          />
        </div>

        {/* Capabilities 2-column grid + bio matching orchestrated.nl */}
        <div className="flex max-w-[660px] flex-col gap-5">
          <p className="ui-micro tracking-[0.12em] text-white/55">O QUE EU FAÇO</p>

          <ul className="grid grid-cols-1 gap-x-10 gap-y-1.5 sm:grid-cols-2">
            {CAPABILITIES.map((cap) => (
              <li
                key={cap}
                className="text-[clamp(17px,1.55vw,22px)] leading-[1.32] font-medium tracking-[-0.03em] text-white"
              >
                {cap}
              </li>
            ))}
          </ul>

          <p className="max-w-[560px] pt-1 text-[15px] leading-[1.5] text-[#818181]">
            Mais de {BRAND.yearsExperience} anos desenvolvendo soluções web de alta performance na{' '}
            {BRAND.companyExperience}, e independentemente através da {BRAND.name} em{' '}
            {BRAND.location}.
          </p>
        </div>
      </div>

      {/* Get in Touch — Giant Email + Interactive Wave Underline Canvas */}
      <div className="flex flex-col items-start gap-5 pt-[4vh]">
        <p className="ui-micro tracking-[0.12em] text-white/60">ENTRE EM CONTATO</p>

        <div className="w-full max-w-[920px]">
          <button
            type="button"
            onClick={handleCopyEmail}
            onPointerEnter={(e) => {
              setCursorMode('ring');
              pluckString(e, 260);
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              stringState.current.pluckX = Math.max(
                0.1,
                Math.min(0.9, (e.clientX - rect.left) / Math.max(1, rect.width)),
              );
            }}
            onPointerLeave={() => {
              setCursorMode('default');
              stringState.current.hovered = false;
            }}
            className="cursor-pointer text-left text-[clamp(26px,5.8vw,74px)] leading-[1.06] font-medium tracking-[-0.05em] text-white transition-opacity hover:opacity-90"
            title="Clique para copiar o e-mail"
          >
            {emailCopied ? 'e-mail copiado!' : BRAND.email}
          </button>

          {/* Interactive 32px wave-string underline canvas matching orchestrated.nl's Canvas 7 */}
          <canvas
            ref={waveCanvasRef}
            aria-hidden="true"
            className="mt-1 block h-[32px] w-full max-w-[760px]"
          />
        </div>

        {/* Clean uppercase links row */}
        <div className="flex flex-wrap items-center gap-7 pt-2">
          <a
            href={buildWhatsAppUrl('Olá Caio! Vim pelo site da DeckCode e gostaria de conversar.')}
            target="_blank"
            rel="noopener noreferrer"
            onPointerEnter={() => {
              setCursorMode('ring');
              audioEngine.trigger('hover', 0.2);
            }}
            onPointerLeave={() => setCursorMode('default')}
            className="ui-micro inline-flex items-center gap-1.5 text-white/85 transition-colors hover:text-white"
          >
            <span>WHATSAPP ({BRAND.whatsappDisplay})</span>
            <span aria-hidden="true">↗</span>
          </a>

          <Link
            to="/ferramentas"
            onPointerEnter={() => {
              setCursorMode('ring');
              audioEngine.trigger('hover', 0.35);
            }}
            onPointerLeave={() => setCursorMode('default')}
            className="ui-micro inline-flex items-center gap-1.5 text-white/75 transition-colors hover:text-white"
          >
            <span>FERRAMENTAS GRATUITAS</span>
            <span aria-hidden="true">↗</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              onOpenCredits();
            }}
            onPointerEnter={() => {
              setCursorMode('ring');
              audioEngine.trigger('hover', 0.5);
            }}
            onPointerLeave={() => setCursorMode('default')}
            className="ui-micro cursor-pointer text-white/60 transition-colors hover:text-white"
          >
            CRÉDITOS
          </button>
        </div>
      </div>

      {/* Minimal bottom legal row (matching orchestrated.nl © 2026 footer, right edge reserved for MUTE) */}
      <div className="flex flex-wrap items-center gap-6 pt-[6vh] pr-28 text-[12px] tracking-[0.06em] text-[#818181] uppercase">
        <span>© {new Date().getFullYear()} {BRAND.name}</span>
        <span>{BRAND.founder}</span>
        <span>{BRAND.location}</span>
      </div>
    </footer>
  );
}
