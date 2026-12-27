import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import type { ProjectCaseDetail } from '@/types/project';
import { EASES } from '@/motion/eases';
import { setCaseLenis } from '@/hooks/useDualLenis';
import { ClothGalleryEngine } from '@/webgl/cloth/ClothGalleryEngine';
import { OverscrollOilEngine } from '@/webgl/case/OverscrollOilEngine';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { notifyWorldChange, setCursorMode, worldState } from '@/motion/worldState';

interface CaseStudyModalProps {
  project: ProjectCaseDetail | null;
  onClose: () => void;
}

/**
 * Exact Case Study Modal (`CaseOverlay`, z-index: 9000) replicating orchestrated.nl:
 * - Floating rounded #0A0A0A panel inset by `clamp(12px, 3vw, 48px)` revealing the moonlit
 *   raymarched rocky ground glowing softly around all 4 outer edges
 * - Independent `caseLenis` (`lerp: 0.12`, `wheelMultiplier: 0.9`)
 * - Dedicated `CaseOverlayCanvas` (`ClothGalleryEngine`) giving EVERY video inside the case
 *   live GPU cloth physics, scroll curvature, iridescent oil-sheen, Play/Pause progress ring,
 *   and continuous leaf/cloth rustle audio!
 * - Persistent top-right `FECHAR ×` glass capsule + bottom centered `↓ Role para fechar`
 *   with overscroll liquid iridescent oil-sheen (`OverscrollOilEngine`, `uPull: 0 -> 1`).
 */
export function CaseStudyModal({ project, onClose }: CaseStudyModalProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const scrollContentRef = useRef<HTMLDivElement | null>(null);
  const caseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const oilCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const videoSlotRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [caseClothEngine, setCaseClothEngine] = useState<ClothGalleryEngine | null>(null);
  const [pullPct, setPullPct] = useState(0);

  const closingRef = useRef(false);

  const triggerClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    worldState.casePull = 0;
    setPullPct(0);
    audioEngine.trigger('caseOut');

    if (panelRef.current) {
      gsap.to(panelRef.current, {
        opacity: 0,
        scale: 0.96,
        duration: 0.36,
        ease: EASES.jorisInOut,
        onComplete: () => {
          closingRef.current = false;
          onClose();
        },
      });
    } else {
      closingRef.current = false;
      onClose();
    }
  }, [onClose]);

  // Mount independent caseLenis, CaseOverlayCanvas (Cloth), OverscrollOilEngine & overscroll pull handler
  useEffect(() => {
    if (!project) return;
    closingRef.current = false;

    const wrap = scrollWrapRef.current;
    const content = scrollContentRef.current;
    const caseCanvas = caseCanvasRef.current;
    const oilCanvas = oilCanvasRef.current;

    // 1. Entrance morph fade & staggered text reveal
    if (panelRef.current) {
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, scale: 0.965 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.52,
          ease: EASES.jorisInOut,
          onUpdate: function () {
            worldState.caseMorphProgress = this.progress();
          },
          onComplete: () => {
            worldState.caseMorphProgress = 1;
          },
        },
      );
    }

    if (headerRef.current) {
      const items = headerRef.current.querySelectorAll('[data-case-reveal]');
      gsap.fromTo(
        items,
        { opacity: 0, y: 22 },
        { opacity: 1, y: 0, duration: 0.85, stagger: 0.07, ease: EASES.copyReveal, delay: 0.14 },
      );
    }

    // 2. Independent caseLenis (`lerp: 0.12`, `wheelMultiplier: 0.9` exact orchestrated.nl config)
    let lenis: Lenis | null = null;
    let rafId = 0;
    let pullAccum = 0;
    let lastWheelMs = 0;

    if (wrap && content) {
      wrap.scrollTop = 0;
      lenis = new Lenis({
        wrapper: wrap,
        content,
        lerp: 0.12,
        wheelMultiplier: 0.9,
        smoothWheel: true,
      });
      setCaseLenis(lenis);

      lenis.on('scroll', ({ scroll, velocity }: { scroll: number; velocity: number }) => {
        worldState.caseScrollY = scroll;
        worldState.caseScrollVel = velocity * 60;
        // Feed modal scroll velocity into ClothGalleryEngine's smoothScrollVel while open!
        worldState.smoothScrollVel += (velocity * 60 - worldState.smoothScrollVel) * 0.28;
      });
    }

    // 3. Dedicated Cloth Engine for videos inside the opened Case Modal (`isModalLayer = true`)
    const cloth = caseCanvas ? new ClothGalleryEngine(caseCanvas, '', true) : null;
    setCaseClothEngine(cloth);

    // 4. Bottom liquid iridescent oil-sheen Pull-to-Close shader
    const oilEngine = oilCanvas ? new OverscrollOilEngine(oilCanvas) : null;

    // Overscroll Pull-to-Close wheel detection at bottom of case
    const onWheel = (e: WheelEvent) => {
      if (!wrap) return;
      const atBottom = wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - 16;
      if (atBottom && e.deltaY > 0) {
        lastWheelMs = performance.now();
        pullAccum = Math.min(1.05, pullAccum + e.deltaY / 420);
        worldState.casePull = Math.min(1, pullAccum);
        setPullPct(Math.round(worldState.casePull * 100));
        if (pullAccum >= 0.98) {
          triggerClose();
        }
      } else if (e.deltaY < 0 && pullAccum > 0) {
        pullAccum = Math.max(0, pullAccum - 0.12);
        worldState.casePull = pullAccum;
        setPullPct(Math.round(pullAccum * 100));
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerClose();
    };

    wrap?.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKey);

    const loop = (time: number) => {
      lenis?.raf(time);
      // Elastic decay of overscroll pull when user stops wheeling
      if (pullAccum > 0 && performance.now() - lastWheelMs > 180) {
        pullAccum *= 0.88;
        if (pullAccum < 0.01) pullAccum = 0;
        worldState.casePull = pullAccum;
        setPullPct(Math.round(pullAccum * 100));
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      wrap?.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      lenis?.destroy();
      setCaseLenis(null);
      cloth?.dispose();
      setCaseClothEngine(null);
      oilEngine?.dispose();
      worldState.casePull = 0;
      worldState.caseMorphProgress = 0;
      notifyWorldChange();
    };
  }, [project, triggerClose]);

  // Register project's case videos inside the Case Modal's ClothGalleryEngine
  useEffect(() => {
    if (!project || !caseClothEngine) return;
    const ids: string[] = [];

    project.caseVideos.forEach((vid, idx) => {
      const id = `${project.slug}-case-${idx}`;
      const el = videoSlotRefs.current.get(id);
      if (!el) return;
      caseClothEngine.registerItem({
        id,
        element: el,
        posterUrl: vid.poster,
        videoDesktop: vid.desktop,
        videoMobile: vid.mobile,
        showPill: false,
        showCtrl: true,
        aspect: vid.aspect,
      });
      ids.push(id);
    });

    return () => {
      ids.forEach((id) => caseClothEngine.unregisterItem(id));
    };
  }, [project, caseClothEngine]);

  if (!project) return null;

  const computeHit = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const u = Math.max(0, Math.min(1, px / Math.max(1, rect.width)));
    const v = Math.max(0, Math.min(1, py / Math.max(1, rect.height)));
    const pad = Math.max(14, Math.min(26, rect.width * 0.04));
    const ctrlR = rect.width < 420 ? 22 : 28;
    const ctrlHover = Math.hypot(px - (rect.width - pad - ctrlR), py - (rect.height - pad - ctrlR)) <= ctrlR + 10;
    return { u, v, ctrlHover };
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Case ${project.title}`}
      className="fixed inset-0 z-[9000] flex items-center justify-center p-[clamp(12px,3vw,48px)]"
    >
      {/* Dedicated WebGL2 Cloth Canvas aligned 1:1 to viewport outside scaled panelRef & clipped to modal frame */}
      <canvas
        ref={caseCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9020] h-full w-full"
        style={{
          clipPath: 'inset(clamp(12px, 3vw, 48px) round 16px)',
        }}
      />

      {/* Floating Rounded #0A0A0A Modal Surface revealing moonlit rocks around all 4 outer edges */}
      <div
        ref={panelRef}
        className="relative z-[9005] h-full w-full overflow-hidden rounded-[12px] border border-white/10 bg-[#0A0A0A] shadow-[0_28px_100px_rgba(0,0,0,0.85)] md:rounded-[16px]"
      >

        {/* Persistent Top-Right "FECHAR ×" Frosted Glass Capsule matching orchestrated.nl */}
        <button
          type="button"
          onClick={triggerClose}
          onPointerEnter={() => {
            setCursorMode('ring');
            audioEngine.trigger('hover', 0.9);
          }}
          onPointerLeave={() => setCursorMode('default')}
          className="orc-glass-active ui-micro fixed top-[calc(clamp(12px,3vw,48px)+22px)] right-[calc(clamp(12px,3vw,48px)+24px)] z-[9040] flex cursor-pointer items-center gap-2.5 rounded-full px-5 py-3 text-white hover:bg-[#303030]/80"
        >
          <span>FECHAR</span>
          <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 stroke-current" strokeWidth="1.6" fill="none">
            <path d="M2 2L10 10M10 2L2 10" strokeLinecap="round" />
          </svg>
        </button>

        {/* Independent CaseLenis Scroll Container */}
        <div
          ref={scrollWrapRef}
          className="relative z-[9005] h-full w-full overflow-y-auto overscroll-contain"
        >
          <div
            ref={scrollContentRef}
            className="mx-auto flex w-full flex-col px-[max(20px,4vw)] pt-[14vh] pb-[14vh]"
          >
            {/* Case Header matching orchestrated.nl Vast/Persepolis layout */}
            <div ref={headerRef} className="mb-[9vh] max-w-[760px]">
              <div data-case-reveal className="mb-5 flex items-center gap-3">
                <span className="h-2 w-2 rounded-full bg-white" aria-hidden="true" />
                <span className="ui-micro tracking-[0.12em] text-white/80">
                  {project.client.toUpperCase()}
                </span>
              </div>

              <h2 data-case-reveal className="copy-xl mb-7 text-white">
                {project.displayLines[0]}
                <br />
                {project.displayLines[1]}
              </h2>

              <p
                data-case-reveal
                className="mb-8 max-w-[650px] text-[clamp(16px,1.55vw,22px)] leading-[1.42] font-normal tracking-[-0.02em] text-[#818181]"
              >
                {project.introParagraphs[0]}
              </p>

              {/* Metrics + Live Site CTA */}
              <div data-case-reveal className="flex flex-wrap items-center gap-4">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onPointerEnter={() => {
                    setCursorMode('ring');
                    audioEngine.trigger('hover', 0.35);
                  }}
                  onPointerLeave={() => setCursorMode('default')}
                  className="orc-glass ui-micro inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-white"
                >
                  <span>VISITAR SITE AO VIVO</span>
                  <span aria-hidden="true">↗</span>
                </a>

                {project.isAlterdataAttribution && (
                  <div className="rounded-full border border-white/15 bg-white/[0.05] px-5 py-2.5 text-[12px] font-medium tracking-[0.04em] text-white/85">
                    Desenvolvido trabalhando como CLT na Alterdata Software
                  </div>
                )}

                {!project.isAlterdataAttribution &&
                  project.metrics?.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5"
                    >
                      <span className="mr-2 text-[15px] font-medium text-white">{m.value}</span>
                      <span className="text-[12px] text-[#818181]">{m.label}</span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Staggered 12-Column Live Video Showcase (rendered through CaseOverlayCanvas with Cloth + Oil-Sheen) */}
            <div className="mb-[10vh] grid grid-cols-1 gap-y-16 md:grid-cols-12 md:gap-x-[4vw] md:gap-y-[8vw]">
              {project.caseVideos.map((vid, idx) => {
                const id = `${project.slug}-case-${idx}`;
                const colSpan =
                  idx % 2 === 0 ? 'md:col-start-1 md:col-end-10' : 'md:col-start-4 md:col-end-13';
                return (
                  <figure key={id} className={`col-span-1 flex flex-col ${colSpan}`}>
                    <div
                      ref={(node) => {
                        if (node) videoSlotRefs.current.set(id, node);
                        else videoSlotRefs.current.delete(id);
                      }}
                      data-gl=""
                      data-sound-cloth=""
                      role="button"
                      tabIndex={0}
                      aria-label={`Reproduzir ou pausar vídeo: ${vid.caption}`}
                      style={{ aspectRatio: String(vid.aspect) }}
                      onPointerEnter={(e) => {
                        const { u, v } = computeHit(e);
                        setCursorMode('case');
                        caseClothEngine?.onPointerEnter(id, u, v);
                      }}
                      onPointerMove={(e) => {
                        const { u, v, ctrlHover } = computeHit(e);
                        caseClothEngine?.onPointerMove(id, u, v, false, ctrlHover);
                      }}
                      onPointerLeave={() => {
                        setCursorMode('default');
                        caseClothEngine?.onPointerLeave(id);
                      }}
                      onClick={(e) => {
                        audioEngine.unlock();
                        const { u, v } = computeHit(e as unknown as React.PointerEvent<HTMLDivElement>);
                        caseClothEngine?.videoPool.toggleUserPlay(id);
                        caseClothEngine?.triggerTap(id, u, v);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          caseClothEngine?.videoPool.toggleUserPlay(id);
                        }
                      }}
                      className="relative w-full cursor-pointer overflow-hidden rounded-[6px]"
                    >
                      <img
                        src={vid.poster}
                        alt={vid.caption}
                        className="pointer-events-none h-full w-full object-cover opacity-0"
                      />
                    </div>
                    <figcaption className="mt-4 flex items-center gap-2.5 text-[13px] text-white/60">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white/80" aria-hidden="true" />
                      <span>{vid.caption}</span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>

            {/* Project Architectural Highlights & Stack */}
            <div className="mb-[12vh] grid grid-cols-1 gap-10 border-t border-white/10 pt-12 md:grid-cols-12 md:gap-[4vw]">
              <div className="md:col-span-4">
                <p className="ui-micro mb-4 text-white/55">ARQUITETURA &amp; ENTREGAS</p>
                <p className="mb-6 text-[15px] leading-relaxed text-[#818181]">
                  {project.closingParagraph}
                </p>
                <div className="flex flex-wrap gap-2">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-full border border-white/12 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.04em] text-white/75"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 md:col-span-8">
                {project.highlights.map((h) => (
                  <div key={h.title} className="space-y-2 border-l border-white/12 pl-5">
                    <h3 className="text-[16px] font-medium tracking-[-0.02em] text-white">
                      {h.title}
                    </h3>
                    <p className="text-[14px] leading-relaxed text-[#818181]">{h.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Pull-to-Close Control matching orchestrated.nl (`step_47_shot_2`) */}
            <footer className="flex flex-col items-center justify-center gap-3 pt-4 pb-6 text-center">
              <button
                type="button"
                onClick={triggerClose}
                onPointerEnter={() => {
                  setCursorMode('ring');
                  audioEngine.trigger('hover', 0.5);
                }}
                onPointerLeave={() => setCursorMode('default')}
                aria-label="Fechar case e voltar à galeria"
                className="orc-glass flex h-14 w-14 cursor-pointer items-center justify-center rounded-full text-white transition-transform duration-300 hover:scale-110"
              >
                <svg
                  viewBox="0 0 16 16"
                  className="h-4 w-4 stroke-current"
                  strokeWidth="1.5"
                  fill="none"
                >
                  <path d="M8 3v10M4 9.5L8 13.5l4-4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <span className="text-[13px] tracking-[-0.01em] text-[#818181]">
                {pullPct > 5 ? `Soltando para fechar (${pullPct}%)` : 'Role para fechar'}
              </span>
            </footer>
          </div>
        </div>

        {/* Bottom Liquid Iridescent Oil-Sheen Pull-to-Close Canvas */}
        <canvas
          ref={oilCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[9030] h-[180px] w-full"
        />
      </div>
    </div>
  );
}
