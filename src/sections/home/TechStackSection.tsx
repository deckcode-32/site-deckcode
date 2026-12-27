import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { TECH_STACK } from '@/data/techStack';
import { BRAND } from '@/data/brand';
import { SplitText } from '@/components/reactbits/SplitText';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function TechStackSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;
      gsap.fromTo(
        '.tech-card-item',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.04,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
            once: true,
          },
        },
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      ref={sectionRef}
      id="especialidades"
      className="relative border-t border-white/8 bg-[#05070A] py-24"
    >
      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <SplitText
            as="h2"
            text="Especialidades & Stack Tecnológica"
            className="text-3xl font-normal text-white sm:text-4xl"
          />
          <p className="mt-4 text-sm leading-relaxed text-[#9DA3BB] sm:text-base">
            {BRAND.especialidadesIntro}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5">
          {TECH_STACK.map((tech) => (
            <SpotlightCard
              key={tech.id}
              className="tech-card-item flex flex-col items-center justify-center rounded-2xl border border-[#BAC0DD]/12 bg-[#121821] px-4 py-6 text-center transition-[border-color,transform] duration-250 hover:-translate-y-1 hover:border-[#38BDF8]/45"
            >
              <div className="relative z-10 flex h-12 w-12 items-center justify-center">
                {tech.iconUrl ? (
                  <img
                    src={tech.iconUrl}
                    alt={`Ícone ${tech.name}`}
                    loading="lazy"
                    className="h-10 w-10 object-contain"
                  />
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#0086BA]/45 bg-[#0086BA]/15 text-sm font-bold text-[#38BDF8]">
                    {tech.badge}
                  </span>
                )}
              </div>
              <h3 className="relative z-10 mt-3 text-sm font-semibold text-[#E6EAF6]">
                {tech.name}
              </h3>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
