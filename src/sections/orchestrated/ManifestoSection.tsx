import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EASES } from '@/motion/eases';

gsap.registerPlugin(ScrollTrigger);

const MANIFESTO_WORDS =
  'Sou Caio Moura, desenvolvedor web em Teresópolis, RJ. Através da DeckCode projeto e desenvolvo sites modernos, experiências WebGL 3D e sistemas sob medida. Acredito em design e movimento com propósito: não como enfeite, mas como a espinha dorsal de marcas memoráveis.'.split(
    ' ',
  );

/**
 * Section 2 — Editorial Manifesto (`AboutSection`) matching orchestrated.nl:
 * - Left-aligned large geometric copy (`max-w-[70%]` on desktop, `copy-l`, `-0.05em` tracking)
 * - Word-by-word GSAP ScrollTrigger reveal using exact `copyReveal` CustomEase
 */
export function ManifestoSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const textRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;

    const words = el.querySelectorAll('[data-manifesto-word]');
    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        { opacity: 0.14, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.025,
          ease: EASES.copyReveal,
          scrollTrigger: {
            trigger: el,
            start: 'top 84%',
            end: 'bottom 45%',
            toggleActions: 'play none none reverse',
          },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="sobre"
      className="relative z-10 -mt-[14vh] flex min-h-[100vh] w-full flex-col justify-center px-[4vw] pt-[30vh] pb-[24vh]"
      aria-label="Manifesto DeckCode"
    >
      <p
        ref={textRef}
        className="copy-l max-w-full text-white md:max-w-[70%]"
      >
        {MANIFESTO_WORDS.map((word, idx) => (
          <span key={`${word}-${idx}`} data-manifesto-word className="mr-[0.26em] inline-block">
            {word}
          </span>
        ))}
      </p>
    </section>
  );
}
