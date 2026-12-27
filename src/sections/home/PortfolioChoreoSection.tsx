import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { PROJECTS } from '@/data/projects';
import { LaptopMockup } from '@/components/mockup/LaptopMockup';
import { ShaderSurface } from '@/components/shader/ShaderSurface';
import { Magnet } from '@/components/reactbits/Magnet';
import {
  getArcPose,
  getSliderPose,
  interpolatePose,
} from '@/hooks/usePortfolioChoreography';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Seção assinatura de Portfólio da DeckCode — réplica 1:1 das Referências 2 e 3:
 * - Cada card possui um cenário fotográfico editorial exclusivo full-bleed na paleta DeckCode
 *   com mockup 3D de MacBook Pro iluminado em estúdio exibindo a captura real de cada um dos 10 sites.
 * - Estágio 1 (Chegada — Referência 3): Arco semicircular limpo enquadrando "Vamos criar algo extraordinário".
 * - Transição GSAP ScrollTrigger: Rotação e reposicionamento suaves diretamente para o Slider (Referência 2).
 * - Estágio 2 (Slider — Referência 2): Cards justapostos com card central mais alto, pill delicada no topo-esq,
 *   título editorial grande em 2 linhas no rodapé-esq e micro-legenda no rodapé-dir (sem bordas neon artificiais).
 */
export function PortfolioChoreoSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const arcCopyRef = useRef<HTMLDivElement>(null);
  const sliderHeaderRef = useRef<HTMLDivElement>(null);
  const sliderControlsRef = useRef<HTMLDivElement>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [morphProgress, setMorphProgress] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  const progressRef = useRef(0);
  const activeIndexRef = useRef(0);
  activeIndexRef.current = activeIndex;

  const dragStartX = useRef<number | null>(null);
  const reducedMotion = useReducedMotion();
  const navigate = useNavigate();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const applyCardLayout = useCallback(
    (progress: number, focusIdx: number, animated = false) => {
      const stageWidth = stageRef.current?.clientWidth || window.innerWidth;
      // Tight Reference 2 slider pitch (cards sit close together with taller active focal card!)
      const cardW = Math.min(345, Math.max(280, stageWidth * 0.235));
      const gap = Math.max(18, stageWidth * 0.014);
      const arcRadius = Math.min(620, Math.max(360, stageWidth * 0.42));

      PROJECTS.forEach((_, idx) => {
        const el = cardRefs.current[idx];
        if (!el) return;

        const arcPose = getArcPose(idx, PROJECTS.length, arcRadius, 7);
        const sliderPose = getSliderPose(idx, focusIdx, cardW, gap, PROJECTS.length);
        const pose = interpolatePose(arcPose, sliderPose, progress);

        if (animated) {
          gsap.to(el, {
            x: pose.x,
            y: pose.y,
            rotation: pose.rotation,
            scale: pose.scale,
            opacity: pose.opacity,
            zIndex: pose.zIndex,
            duration: 0.55,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        } else {
          gsap.set(el, {
            x: pose.x,
            y: pose.y,
            rotation: pose.rotation,
            scale: pose.scale,
            opacity: pose.opacity,
            zIndex: pose.zIndex,
          });
        }
      });

      if (arcCopyRef.current) {
        const copyAlpha = Math.max(0, 1 - progress * 2.6);
        gsap.set(arcCopyRef.current, {
          opacity: copyAlpha,
          y: -progress * 60,
          pointerEvents: copyAlpha > 0.35 ? 'auto' : 'none',
        });
      }

      const uiAlpha = Math.max(0, Math.min(1, (progress - 0.62) / 0.34));
      if (sliderHeaderRef.current) {
        gsap.set(sliderHeaderRef.current, {
          opacity: uiAlpha,
          y: (1 - uiAlpha) * -14,
        });
      }
      if (sliderControlsRef.current) {
        gsap.set(sliderControlsRef.current, {
          opacity: uiAlpha,
          y: (1 - uiAlpha) * 18,
          pointerEvents: uiAlpha > 0.5 ? 'auto' : 'none',
        });
      }
    },
    [],
  );

  useGSAP(
    () => {
      if (isMobile || reducedMotion) {
        progressRef.current = 1;
        setMorphProgress(1);
        return;
      }

      applyCardLayout(0, activeIndexRef.current, false);

      const trigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: '+=155%',
        pin: true,
        scrub: 0.75,
        anticipatePin: 1,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          setMorphProgress(self.progress);
          applyCardLayout(self.progress, activeIndexRef.current, false);
        },
      });

      const onResize = () =>
        applyCardLayout(progressRef.current, activeIndexRef.current, false);
      window.addEventListener('resize', onResize);

      return () => {
        trigger.kill();
        window.removeEventListener('resize', onResize);
      };
    },
    { scope: sectionRef, dependencies: [isMobile, reducedMotion, applyCardLayout] },
  );

  useEffect(() => {
    if (isMobile || reducedMotion) return;
    if (progressRef.current >= 0.75) {
      applyCardLayout(progressRef.current, activeIndex, true);
    }
  }, [activeIndex, isMobile, reducedMotion, applyCardLayout]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev === 0 ? PROJECTS.length - 1 : prev - 1));
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev === PROJECTS.length - 1 ? 0 : prev + 1));
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') goPrev();
    if (e.key === 'ArrowRight') goNext();
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isMobile && progressRef.current < 0.72) return;
    dragStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) > 48) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const activeProject = PROJECTS[activeIndex];
  const isSliderReady = isMobile || reducedMotion || morphProgress >= 0.78;
  // Overlay metadata (pill + big 2-line title) stays hidden during clean Arc fan and reveals seamlessly in Slider!
  const cardMetaOpacity = Math.max(0, Math.min(1, (morphProgress - 0.32) / 0.45));

  return (
    <section
      ref={sectionRef}
      id="portfolio"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      aria-label="Portfólio interativo de sites desenvolvidos"
      className="relative min-h-[100dvh] w-full overflow-hidden border-t border-white/8 bg-[#05070A] py-16 outline-none select-none"
    >
      {/* Subtle reactive atmospheric stage shader behind the cards */}
      <ShaderSurface
        preset="cardChromaticMesh"
        accentRgb={activeProject.shaderAccentRgb}
        pointerScope="window"
        className="opacity-28"
      />

      {/* DESKTOP / TABLET: Pinned GSAP Arc -> Reference Editorial Photographic Slider */}
      {!isMobile && !reducedMotion ? (
        <div
          ref={stageRef}
          className="relative z-10 mx-auto flex h-[calc(100dvh-6rem)] w-full flex-col items-center justify-between px-4 pt-8"
        >
          {/* Minimal Slider Top Bar */}
          <div
            ref={sliderHeaderRef}
            className="flex w-full max-w-[1360px] items-center justify-between px-4 opacity-0"
          >
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-white">deckCode</span>
              <span className="text-white/30">/</span>
              <span className="tracking-[0.16em] text-[#9DA3BB] uppercase">
                Portfólio
              </span>
            </div>
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] transition-colors hover:text-white"
            >
              Ver todos os 10 sites
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Center Photographic Editorial Card Stage */}
          <div className="relative flex w-full flex-1 items-center justify-center">
            {PROJECTS.map((project, idx) => {
              const isFocused = isSliderReady && idx === activeIndex;
              return (
                <div
                  key={project.slug}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    if (!isSliderReady || idx === activeIndex) {
                      navigate(`/portfolio/${project.slug}`);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty(
                      '--mx',
                      `${((e.clientX - rect.left) / rect.width) * 100}%`,
                    );
                    e.currentTarget.style.setProperty(
                      '--my',
                      `${((e.clientY - rect.top) / rect.height) * 100}%`,
                    );
                  }}
                  className={`group absolute left-1/2 top-1/2 -ml-[170px] -mt-[205px] flex h-[410px] w-[340px] cursor-pointer flex-col justify-between overflow-hidden rounded-[18px] bg-[#070B11] p-5 will-change-transform transition-[box-shadow,ring-color] duration-300 ${
                    isFocused
                      ? 'ring-1 ring-white/22 shadow-[0_34px_85px_rgba(0,0,0,0.92),0_0_50px_rgba(0,134,186,0.22)]'
                      : 'ring-1 ring-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.78)] hover:ring-white/25'
                  }`}
                >
                  {/* FULL-BLEED ART-DIRECTED STUDIO PHOTOGRAPHY BACKGROUND (1:1 Reference 1!) */}
                  <img
                    src={project.sceneImage}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="sync"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                    draggable={false}
                  />

                  {/* Subtle interactive mouse-reactive optical light gleam over the photo */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[2] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background:
                        'radial-gradient(280px circle at var(--mx, 50%) var(--my, 42%), rgba(56, 189, 248, 0.24), transparent 68%)',
                    }}
                  />

                  {/* Natural soft dark bottom gradient blending photography seamlessly behind editorial title */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-[44%] bg-gradient-to-t from-[#030508]/92 via-[#030508]/45 to-transparent"
                  />

                  {/* Top-Left Delicate Reference Pill (hidden during clean Arc fan, fades in smoothly for Slider!) */}
                  <div
                    style={{ opacity: cardMetaOpacity }}
                    className="relative z-10 flex items-center justify-between transition-opacity duration-200"
                  >
                    <span className="rounded-full border border-white/28 bg-black/25 px-3 py-1 text-[9px] font-medium tracking-[0.14em] text-white/90 uppercase backdrop-blur-md">
                      {project.categoryLabel}
                    </span>
                    {isFocused && (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-md">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>

                  {/* Studio-Lit MacBook Pro Mockup displaying the real website integrated into the photo scene */}
                  <div className="relative z-10 my-auto px-1.5 pt-2 pb-1">
                    <LaptopMockup
                      screenshot={project.screenshot}
                      alt={`Prévia em notebook do ${project.title}`}
                      tilted={!isFocused}
                      priority
                    />
                  </div>

                  {/* Exact Reference 1 Editorial Footer: Huge clean 2-line left title + delicate right caption */}
                  <div
                    style={{ opacity: cardMetaOpacity }}
                    className="relative z-10 flex items-end justify-between gap-3 pt-2 transition-opacity duration-200"
                  >
                    <h3 className="text-[27px] font-light leading-[1.03] tracking-[-0.03em] text-white">
                      <span className="block">{project.displayLines[0]}</span>
                      <span className="block">{project.displayLines[1]}</span>
                    </h3>
                    <p className="line-clamp-2 max-w-[122px] text-right text-[10px] leading-[1.32] text-white/70">
                      {project.isAlterdataAttribution
                        ? `Alterdata · ${project.tagline}`
                        : project.tagline}
                    </p>
                  </div>
                </div>
              );
            })}

            {/* Centered Arrival Copy below the Clean Photographic Arc (Reference 2 — Print 3) */}
            <div
              ref={arcCopyRef}
              className="relative z-30 mt-[315px] max-w-xl px-4 text-center md:mt-[345px]"
            >
              <span className="block text-[11px] font-medium tracking-[0.2em] text-[#38BDF8] uppercase">
                Portfólio Selecionado
              </span>
              <h2 className="mt-3 text-3xl font-normal leading-tight tracking-[-0.025em] text-white sm:text-5xl">
                Vamos criar algo
                <span className="block">extraordinário</span>
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#BAC0DD]/85">
                Role para transformar o leque em slider e explorar os 10 sites
                desenvolvidos com foco em design, interatividade e resultado.
              </p>
              <div className="mt-6 flex justify-center">
                <Magnet strength={0.2}>
                  <Link
                    to="/portfolio"
                    className="inline-flex items-center gap-2.5 rounded-full bg-[#0086BA] px-5 py-2.5 text-sm font-medium text-white shadow-[0_12px_36px_rgba(0,134,186,0.5)] transition-colors hover:bg-[#00A8E8]"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#0086BA]">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                    <span className="pr-1">Explorar portfólio</span>
                  </Link>
                </Magnet>
              </div>
            </div>
          </div>

          {/* Bottom Interactive Slider Controls */}
          <div
            ref={sliderControlsRef}
            className="relative z-40 flex items-center gap-4 rounded-full border border-white/14 bg-[#0D1118]/85 px-3 py-2 opacity-0 backdrop-blur-xl"
          >
            <button
              type="button"
              onClick={goPrev}
              aria-label="Projeto anterior"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/50 text-white transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5 px-1">
              {PROJECTS.map((project, idx) => (
                <button
                  key={project.slug}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Ir para ${project.shortTitle}`}
                  className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                    idx === activeIndex
                      ? 'w-6 bg-[#00C2FF] shadow-[0_0_12px_#00C2FF]'
                      : 'w-2 bg-white/25 hover:bg-white/55'
                  }`}
                />
              ))}
            </div>

            <span className="tabular-nums px-1 text-xs font-medium text-[#BAC0DD]">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(PROJECTS.length).padStart(2, '0')}
            </span>

            <button
              type="button"
              onClick={goNext}
              aria-label="Próximo projeto"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/50 text-white transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8]"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* MOBILE / REDUCED-MOTION: Full-bleed studio photographic carousel */
        <div className="relative z-10 mx-auto max-w-[1200px] px-5">
          <div className="text-center">
            <span className="text-xs font-medium tracking-[0.18em] text-[#38BDF8] uppercase">
              Portfólio Selecionado
            </span>
            <h2 className="mt-2 text-3xl font-normal text-white">
              Vamos criar algo extraordinário
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#BAC0DD]">
              Conheça os 10 sites desenvolvidos com mockups em cenários exclusivos.
            </p>
          </div>

          <div className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
            {PROJECTS.map((project) => (
              <Link
                key={project.slug}
                to={`/portfolio/${project.slug}`}
                className="relative flex h-[410px] w-[84vw] max-w-[330px] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[18px] bg-[#070B11] p-5 ring-1 ring-white/12"
              >
                <img
                  src={project.sceneImage}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#030508]/92 via-[#030508]/45 to-transparent"
                />
                <span className="relative z-10 w-fit rounded-full border border-white/25 bg-black/25 px-3 py-1 text-[9px] font-medium tracking-[0.14em] text-white uppercase backdrop-blur-md">
                  {project.categoryLabel}
                </span>
                <div className="relative z-10 my-auto py-2">
                  <LaptopMockup
                    screenshot={project.screenshot}
                    alt={`Prévia em notebook do ${project.title}`}
                  />
                </div>
                <div className="relative z-10 flex items-end justify-between gap-2">
                  <h3 className="text-2xl font-light leading-[1.05] text-white">
                    <span className="block">{project.displayLines[0]}</span>
                    <span className="block">{project.displayLines[1]}</span>
                  </h3>
                  <span className="text-[10px] text-white/70">Ver case →</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-6 text-center">
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-2 rounded-full bg-[#0086BA] px-6 py-3 text-sm font-medium text-white"
            >
              Ver todos os 10 projetos
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
