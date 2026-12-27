import { useEffect, useRef, useState } from 'react';
import { PROJECT_CATEGORIES, PROJECTS } from '@/data/projects';
import type { ProjectCaseDetail, ProjectCategory } from '@/types/project';
import type { ClothGalleryEngine } from '@/webgl/cloth/ClothGalleryEngine';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode } from '@/motion/worldState';

interface SelectedWorkSectionProps {
  clothEngine: ClothGalleryEngine | null;
  onOpenCase: (project: ProjectCaseDetail, sourceEl: HTMLElement) => void;
}

/**
 * Section 4 — Selected Work Editorial Cloth Gallery (`CasesGallery`) matching orchestrated.nl:
 * - Exact 12-column staggered asymmetric editorial grid (`gap-x-[4vw]`, `gap-y-[10vw]`)
 * - All 10 DeckCode real portfolio projects rendered live as frame-synced MP4 WebGL cloth sheets
 *   with PDE cloth physics, scroll velocity bow/pinch/flare, iridescent oil-sheen, Glass-in-WebGL
 *   `VER CASE +` pill & `Play/Pause` progress ring, and continuous leaf/cloth rustle audio!
 */
export function SelectedWorkSection({ clothEngine, onOpenCase }: SelectedWorkSectionProps) {
  const [category, setCategory] = useState<'all' | ProjectCategory>('all');
  const frameRefs = useRef<Map<string, HTMLElement>>(new Map());

  const visibleProjects =
    category === 'all' ? PROJECTS : PROJECTS.filter((p) => p.category === category);

  // Sync DOM anchor cards with ClothGalleryEngine whenever list changes
  useEffect(() => {
    if (!clothEngine) return;
    const registeredIds: string[] = [];

    for (const proj of visibleProjects) {
      const el = frameRefs.current.get(proj.slug);
      if (!el) continue;
      clothEngine.registerItem({
        id: proj.slug,
        element: el,
        posterUrl: proj.posterWebp,
        videoDesktop: proj.videoDesktop,
        videoMobile: proj.videoMobile,
        showPill: true,
        showCtrl: true,
        aspect: proj.gridLayout.aspect,
      });
      registeredIds.push(proj.slug);
    }

    return () => {
      registeredIds.forEach((id) => clothEngine.unregisterItem(id));
    };
  }, [clothEngine, visibleProjects]);

  const computeHitZones = (
    e: React.PointerEvent<HTMLElement>,
  ): { u: number; v: number; pillHover: boolean; ctrlHover: boolean } => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const u = Math.max(0, Math.min(1, px / Math.max(1, rect.width)));
    const v = Math.max(0, Math.min(1, py / Math.max(1, rect.height)));

    const pad = Math.max(16, Math.min(26, rect.width * 0.04));
    const pillHalfW = Math.min(82, rect.width * 0.24);
    const pillCx = pad + pillHalfW;
    const pillCy = rect.height - pad - 22;
    const pillHover = Math.abs(px - pillCx) <= pillHalfW + 8 && Math.abs(py - pillCy) <= 30;

    const ctrlR = rect.width < 420 ? 22 : 28;
    const ctrlCx = rect.width - pad - ctrlR;
    const ctrlCy = rect.height - pad - ctrlR;
    const ctrlHover = Math.hypot(px - ctrlCx, py - ctrlCy) <= ctrlR + 10;

    return { u, v, pillHover, ctrlHover };
  };

  return (
    <section
      id="portfolio"
      className="relative z-20 w-full px-[4vw] pt-[18vh] pb-[24vh]"
      aria-label="Projetos selecionados DeckCode"
    >
      {/* Editorial Section Header matching orchestrated.nl */}
      <div className="mb-[10vw] flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <div className="max-w-[600px]">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-white" aria-hidden="true" />
            <span className="ui-micro tracking-[0.12em] text-white/75">DESTAQUES</span>
          </div>
          <h2 className="copy-xl mb-5 text-white">Projetos selecionados</h2>
          <p className="text-[clamp(16px,1.45vw,21px)] leading-[1.35] font-normal tracking-[-0.02em] text-[#818181]">
            Uma seleção dos 14 sites e plataformas reais em vídeo animado. Passe o mouse para
            sentir a superfície e abra cada case para explorar detalhes e gravações completas.
          </p>
        </div>

        {/* Minimal obsidian category pills (keeps safe right margin clear of top-right floating pill) */}
        <div className="flex flex-wrap gap-2 md:max-w-[520px] md:justify-end" role="tablist" aria-label="Filtrar projetos">
          {PROJECT_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.trigger('hover', 0.5);
                  setCategory(cat.id);
                }}
                onPointerEnter={() => setCursorMode('ring')}
                onPointerLeave={() => setCursorMode('default')}
                className={`ui-micro cursor-pointer rounded-full px-4 py-2.5 transition-all ${
                  active
                    ? 'border border-white/40 bg-white text-[#0A0A0A]'
                    : 'orc-glass text-white/75 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Exact 12-Column Staggered Asymmetric Editorial Grid (`column-gap: 4vw`, `row-gap: 10vw`) */}
      <div className="grid grid-cols-1 items-start gap-y-16 md:grid-cols-12 md:gap-x-[4vw] md:gap-y-[9vw]">
        {visibleProjects.map((project) => (
          <article
            key={project.slug}
            className={`col-span-1 flex flex-col ${project.gridLayout.widthClass} ${
              project.gridLayout.shiftClass ?? ''
            }`}
          >
            {/* Transparent DOM Hitbox anchored 1:1 to ClothGalleryEngine WebGL mesh (`data-gl`) */}
            <div
              ref={(node) => {
                if (node) frameRefs.current.set(project.slug, node);
                else frameRefs.current.delete(project.slug);
              }}
              data-gl=""
              data-frame={project.slug}
              data-sound-cloth=""
              role="button"
              tabIndex={0}
              aria-label={`Abrir case ${project.title} — ${project.client}`}
              style={{ aspectRatio: String(project.gridLayout.aspect) }}
              onPointerEnter={(e) => {
                if (e.pointerType === 'touch') return;
                const { u, v } = computeHitZones(e);
                setCursorMode('case');
                clothEngine?.onPointerEnter(project.slug, u, v);
              }}
              onPointerMove={(e) => {
                if (e.pointerType === 'touch') return;
                const { u, v, pillHover, ctrlHover } = computeHitZones(e);
                clothEngine?.onPointerMove(project.slug, u, v, pillHover, ctrlHover);
              }}
              onPointerLeave={() => {
                setCursorMode('default');
                clothEngine?.onPointerLeave(project.slug);
              }}
              onClick={(e) => {
                audioEngine.unlock();
                const { u, v, ctrlHover } = computeHitZones(e as unknown as React.PointerEvent<HTMLElement>);
                if (ctrlHover && clothEngine) {
                  clothEngine.videoPool.toggleUserPlay(project.slug);
                  clothEngine.triggerTap(project.slug, u, v);
                  return;
                }
                clothEngine?.triggerTap(project.slug, u, v);
                onOpenCase(project, e.currentTarget);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenCase(project, e.currentTarget);
                }
              }}
              className="relative w-full cursor-pointer overflow-hidden rounded-[4px] focus-visible:ring-2 focus-visible:ring-white/80"
            >
              {/* Screen-reader & no-WebGL fallback poster kept invisible while WebGL renders */}
              <img
                src={project.posterWebp}
                alt={`${project.title} — ${project.tagline}`}
                className="pointer-events-none h-full w-full object-cover opacity-0"
                loading="lazy"
              />
            </div>

            {/* Editorial Caption directly beneath card matching orchestrated.nl */}
            <div className="mt-4 flex items-center justify-between gap-4">
              <p className="flex items-center gap-2.5 text-[13px] font-medium tracking-[-0.01em] text-white/60">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white/85" aria-hidden="true" />
                <span>
                  <span className="text-white/90">{project.client}</span> — {project.shortTitle}
                </span>
              </p>
              <span className="ui-micro hidden text-white/35 sm:inline">{project.categoryLabel}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
