import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ExternalLink, Search } from 'lucide-react';
import { PROJECTS, PROJECT_CATEGORIES } from '@/data/projects';
import type { ProjectCategory } from '@/types/project';
import { SeoHead } from '@/components/ui/SeoHead';
import { ShaderSurface } from '@/components/shader/ShaderSurface';
import { LaptopMockup } from '@/components/mockup/LaptopMockup';
import { SplitText } from '@/components/reactbits/SplitText';

export function PortfolioPage() {
  const [category, setCategory] = useState<'all' | ProjectCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROJECTS.filter((p) => {
      const catOk = category === 'all' || p.category === category;
      const textOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [category, query]);

  return (
    <>
      <SeoHead
        title="Portfólio de Sites Desenvolvidos"
        description="Aqui você encontra os 10 sites desenvolvidos pela DeckCode, cada projeto pensado com dedicação, criatividade e foco em resultados."
        path="/portfolio"
      />

      {/* Page Hero */}
      <section className="relative overflow-hidden border-b border-[#BAC0DD]/12 bg-[#0C1016] pt-32 pb-16">
        <ShaderSurface preset="heroVolumetricGrid" pointerScope="window" className="opacity-70" />
        <div
          aria-hidden="true"
          className="dc-arch-grid pointer-events-none absolute inset-0 z-[1] opacity-55"
        />

        <div className="relative z-10 mx-auto max-w-[1320px] px-5 md:px-8">
          <div className="max-w-3xl">
            <SplitText
              as="h1"
              immediate
              text="Portfólio de Sites Desenvolvidos"
              className="text-4xl font-bold text-white sm:text-5xl"
            />
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#BAC0DD]">
              Aqui você encontra os projetos que desenvolvi, cada site pensado com
              dedicação, criatividade e foco em resultados.
            </p>
          </div>

          {/* Filter tabs + Search */}
          <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filtrar projetos por categoria"
              className="flex flex-wrap gap-2"
            >
              {PROJECT_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setCategory(cat.id)}
                    className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                      active
                        ? 'bg-[#0086BA] text-white shadow-[0_8px_24px_rgba(0,134,186,0.45)]'
                        : 'border border-[#BAC0DD]/20 bg-[#121821]/80 text-[#BAC0DD] hover:border-[#38BDF8]/50 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <label className="relative block w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9DA3BB]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar projeto ou cliente..."
                className="w-full rounded-full border border-[#BAC0DD]/20 bg-[#121821]/90 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[#9DA3BB]/70 focus:border-[#38BDF8]"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Projects Grid with Full-Bleed Editorial Studio Scenes + Studio-Lit Laptop Mockups */}
      <section className="bg-[#05070A] py-16">
        <div className="mx-auto max-w-[1360px] px-5 md:px-10">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#11141A] p-12 text-center">
              <p className="text-base text-[#BAC0DD]">
                Nenhum projeto encontrado para sua busca.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setQuery('');
                }}
                className="mt-4 cursor-pointer rounded-full bg-[#0086BA] px-5 py-2 text-sm font-semibold text-white"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((project, idx) => (
                <article
                  key={project.slug}
                  className="group relative flex h-[450px] flex-col justify-between overflow-hidden rounded-[18px] bg-[#070B11] p-6 ring-1 ring-white/12 transition-[transform,box-shadow,ring-color] duration-300 hover:-translate-y-1.5 hover:ring-white/30 hover:shadow-[0_28px_70px_rgba(0,0,0,0.88)]"
                >
                  {/* Full-bleed editorial studio photography scene */}
                  <img
                    src={project.sceneImage}
                    alt=""
                    aria-hidden="true"
                    loading={idx < 3 ? 'eager' : 'lazy'}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-[#030508]/95 via-[#030508]/55 to-transparent"
                  />

                  {/* Top Pill + Live Link */}
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="rounded-full border border-white/25 bg-black/30 px-3 py-1 text-[10px] font-medium tracking-[0.14em] text-white/90 uppercase backdrop-blur-md">
                      {project.categoryLabel}
                    </span>
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visitar ${project.title} ao vivo`}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white/85 backdrop-blur-md transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  {/* Studio-Lit Laptop Mockup */}
                  <Link
                    to={`/portfolio/${project.slug}`}
                    className="relative z-10 my-auto block px-1 py-2"
                  >
                    <LaptopMockup
                      screenshot={project.screenshot}
                      alt={`Prévia em notebook do ${project.title}`}
                      tilted
                      priority={idx < 3}
                    />
                  </Link>

                  {/* Editorial 2-line Display Title + Action */}
                  <div className="relative z-10 flex items-end justify-between gap-3 pt-2">
                    <Link to={`/portfolio/${project.slug}`}>
                      <h2 className="text-[28px] font-light leading-[1.04] tracking-[-0.03em] text-white transition-colors group-hover:text-[#38BDF8]">
                        <span className="block">{project.displayLines[0]}</span>
                        <span className="block">{project.displayLines[1]}</span>
                      </h2>
                    </Link>

                    <Link
                      to={`/portfolio/${project.slug}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/20 bg-black/35 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:border-[#38BDF8] hover:bg-[#0086BA]"
                    >
                      Saiba mais
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
