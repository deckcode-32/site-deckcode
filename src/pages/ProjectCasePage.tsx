import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { getProjectBySlug, PROJECTS } from '@/data/projects';
import { BRAND } from '@/data/brand';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import { SeoHead } from '@/components/ui/SeoHead';
import { ShaderSurface } from '@/components/shader/ShaderSurface';
import { LaptopMockup } from '@/components/mockup/LaptopMockup';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { NotFoundPage } from './NotFoundPage';

export function ProjectCasePage() {
  const { slug } = useParams<{ slug: string }>();
  const project = slug ? getProjectBySlug(slug) : undefined;

  const { prevProject, nextProject } = useMemo(() => {
    if (!project) return { prevProject: undefined, nextProject: undefined };
    const idx = PROJECTS.findIndex((p) => p.slug === project.slug);
    return {
      prevProject: PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length],
      nextProject: PROJECTS[(idx + 1) % PROJECTS.length],
    };
  }, [project]);

  if (!project) {
    return <NotFoundPage />;
  }

  return (
    <>
      <SeoHead
        title={`${project.title} — Case de Portfólio`}
        description={project.tagline}
        path={`/portfolio/${project.slug}`}
        jsonLd={{
          '@type': 'CreativeWork',
          name: project.headline,
          description: project.introParagraphs[0],
          url: `${BRAND.domain}/portfolio/${project.slug}`,
          creator: { '@type': 'Person', name: BRAND.founder },
        }}
      />

      {/* Case Hero with Laptop Mockup & Shader */}
      <section className="relative overflow-hidden border-b border-[#BAC0DD]/12 bg-[#0C1016] pt-32 pb-20">
        <ShaderSurface
          preset="cardChromaticMesh"
          accentRgb={project.shaderAccentRgb}
          pointerScope="window"
          className="opacity-55"
        />
        <div
          aria-hidden="true"
          className="dc-arch-grid pointer-events-none absolute inset-0 z-[1] opacity-40"
        />

        <div className="relative z-10 mx-auto max-w-[1240px] px-5 md:px-8">
          <Link
            to="/portfolio"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#BAC0DD] transition-colors hover:text-[#38BDF8]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para o Portfólio
          </Link>

          <div className="mt-8 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Case Intro Column */}
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full border border-[#38BDF8]/40 bg-[#0086BA]/20 px-3.5 py-1 text-xs font-semibold text-[#E6EAF6]">
                  {project.categoryLabel}
                </span>
                {project.clientLogo && (
                  <img
                    src={project.clientLogo}
                    alt={`Logo ${project.client}`}
                    className="h-7 max-w-[130px] object-contain brightness-0 invert opacity-90"
                  />
                )}
              </div>

              <h1 className="mt-5 text-3xl font-bold leading-tight text-white sm:text-4xl">
                {project.headline}
              </h1>

              {project.isAlterdataAttribution && (
                <div className="mt-5 inline-flex items-center gap-2.5 rounded-xl border border-[#38BDF8]/30 bg-[#0C1016]/65 px-4 py-2.5 text-xs text-[#BAC0DD] backdrop-blur-md">
                  <Building2 className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>
                    Aplicação construída durante minha atuação como Desenvolvedor na{' '}
                    <a
                      href="https://www.alterdata.com.br/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#38BDF8] underline underline-offset-2 hover:text-white"
                    >
                      Alterdata
                    </a>
                    .
                  </span>
                </div>
              )}

              <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#BAC0DD]/95 sm:text-base">
                {project.introParagraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0086BA] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(0,134,186,0.45)] transition-colors hover:bg-[#009CD9]"
                >
                  Visitar site ao vivo
                  <ExternalLink className="h-4 w-4" />
                </a>

                <a
                  href={buildWhatsAppUrl(
                    `Olá Caio! Vi o case "${project.title}" na DeckCode e gostaria de um orçamento para um site nesse nível.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="dc-glass-pill inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-[#E6EAF6]"
                >
                  <MessageCircle className="h-4 w-4 text-[#38BDF8]" />
                  Quero um projeto assim
                </a>
              </div>
            </div>

            {/* Laptop Mockup Column on Bespoke Photographic Studio Scene */}
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-[22px] bg-[#070B11] p-7 ring-1 ring-white/16 shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm:p-11">
                <img
                  src={project.sceneImage}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[#04070C]/25"
                />
                <div className="relative z-10 py-3">
                  <LaptopMockup
                    screenshot={project.screenshot}
                    alt={`Visualização completa do ${project.title} em notebook`}
                    priority
                  />
                </div>
              </div>

              {project.metrics && project.metrics.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-4">
                  {project.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-2xl border border-[#BAC0DD]/14 bg-[#121821] p-5"
                    >
                      <p className="tabular-nums text-2xl font-extrabold text-[#38BDF8] sm:text-3xl">
                        {m.value}
                      </p>
                      <p className="mt-1 text-xs text-[#9DA3BB]">{m.label}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Highlights & Tech Stack */}
      <section className="bg-[#0C1016] py-20">
        <div className="mx-auto max-w-[1240px] px-5 md:px-8">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Principais Características e Funcionalidades
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            {project.highlights.map((hl) => (
              <SpotlightCard
                key={hl.title}
                className="rounded-2xl border border-[#BAC0DD]/14 bg-[#121821] p-6"
              >
                <div className="relative z-10 flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#00C2FF]" />
                  <div>
                    <h3 className="text-base font-bold text-white">{hl.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#BAC0DD]/85">
                      {hl.description}
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>

          <div className="mt-10 rounded-2xl border border-[#BAC0DD]/14 bg-[#121821] p-6 sm:p-8">
            <p className="text-sm leading-relaxed text-[#BAC0DD] sm:text-base">
              {project.closingParagraph}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#BAC0DD]/10 pt-5">
              <span className="mr-2 text-xs font-semibold text-[#9DA3BB] uppercase">
                Tecnologias:
              </span>
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-[#BAC0DD]/18 bg-[#0C1016] px-3 py-1 text-xs font-medium text-[#E6EAF6]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {/* Prev / Next Case Navigation */}
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {prevProject && (
              <Link
                to={`/portfolio/${prevProject.slug}`}
                className="group flex items-center justify-between rounded-2xl border border-[#BAC0DD]/14 bg-[#121821] p-5 transition-colors hover:border-[#38BDF8]/50"
              >
                <div className="flex items-center gap-3">
                  <ArrowLeft className="h-5 w-5 text-[#38BDF8] transition-transform group-hover:-translate-x-1" />
                  <div>
                    <span className="block text-xs text-[#9DA3BB]">Case anterior</span>
                    <span className="text-base font-bold text-white">
                      {prevProject.shortTitle}
                    </span>
                  </div>
                </div>
              </Link>
            )}

            {nextProject && (
              <Link
                to={`/portfolio/${nextProject.slug}`}
                className="group flex items-center justify-end gap-3 rounded-2xl border border-[#BAC0DD]/14 bg-[#121821] p-5 text-right transition-colors hover:border-[#38BDF8]/50"
              >
                <div>
                  <span className="block text-xs text-[#9DA3BB]">Próximo case</span>
                  <span className="text-base font-bold text-white">
                    {nextProject.shortTitle}
                  </span>
                </div>
                <ArrowRight className="h-5 w-5 text-[#38BDF8] transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
