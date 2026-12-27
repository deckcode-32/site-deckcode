import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface SplitTextProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  className?: string;
  delay?: number;
  stagger?: number;
  immediate?: boolean;
}

/**
 * Componente inspirado no React Bits SplitText alimentado por GSAP + ScrollTrigger.
 * Mantém o texto sempre visível em prefers-reduced-motion.
 */
export function SplitText({
  text,
  as: Tag = 'h2',
  className = '',
  delay = 0,
  stagger = 0.045,
  immediate = false,
}: SplitTextProps) {
  const containerRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion || !containerRef.current) return;
      const words = containerRef.current.querySelectorAll('.dc-split-word');
      if (!words.length) return;

      gsap.fromTo(
        words,
        { y: 26, opacity: 0, filter: 'blur(6px)' },
        {
          y: 0,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 0.72,
          delay,
          stagger,
          ease: 'power3.out',
          clearProps: 'filter',
          ...(immediate
            ? {}
            : {
                scrollTrigger: {
                  trigger: containerRef.current,
                  start: 'top 86%',
                  once: true,
                },
              }),
        },
      );
    },
    { scope: containerRef, dependencies: [reducedMotion, text, immediate] },
  );

  const words = text.split(' ');

  return (
    <Tag ref={containerRef as never} className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-top">
          <span className="dc-split-word inline-block will-change-transform">
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </span>
        </span>
      ))}
    </Tag>
  );
}
