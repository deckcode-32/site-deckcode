import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { TransitionLink } from '@/components/chrome/RouteTransitionProvider';

interface ToolPageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  backTo?: string;
  backLabel?: string;
  align?: 'left' | 'center';
  topRightSlot?: ReactNode;
  headerRightSlot?: ReactNode;
}

/**
 * Shared DeckCode editorial header for `/ferramentas/*` pages:
 * - Floating frosted-glass breadcrumb pill (`← FERRAMENTAS`)
 * - Optional top-right utility pill (e.g. `Histórico (N)`)
 * - Micro eyebrow with warm peach/white bullet dot
 * - Fluid Plus Jakarta Sans `copy-xl` headline + concise muted lead
 */
export function ToolPageHeader({
  eyebrow,
  title,
  description,
  backTo = '/ferramentas',
  backLabel = 'Ferramentas',
  align = 'left',
  topRightSlot,
  headerRightSlot,
}: ToolPageHeaderProps) {
  const isCentered = align === 'center';

  return (
    <div className="mb-8 md:mb-10">
      {/* Top breadcrumb + optional corner pill */}
      <div
        data-reveal-hero
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <TransitionLink
          to={backTo}
          className="orc-glass ui-micro inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] tracking-[0.12em] text-white/75 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{backLabel}</span>
        </TransitionLink>

        {topRightSlot && <div>{topRightSlot}</div>}
      </div>

      {/* Main editorial title row */}
      <div
        className={`mt-7 flex flex-col gap-5 ${
          isCentered
            ? 'items-center text-center'
            : 'md:flex-row md:items-end md:justify-between'
        }`}
      >
        <div className={isCentered ? 'max-w-[680px]' : 'max-w-[680px]'}>
          <div
            data-reveal-hero
            className={`mb-3.5 flex items-center gap-2.5 ${
              isCentered ? 'justify-center' : ''
            }`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#FFE3D6]"
              aria-hidden="true"
            />
            <span className="ui-micro text-[11px] tracking-[0.18em] text-white/60">
              {eyebrow}
            </span>
          </div>

          <h1 data-reveal-hero className="copy-xl text-white">
            {title}
          </h1>

          <p
            data-reveal-hero
            className={`mt-3 text-[14.5px] leading-relaxed text-[#8A8F9B] sm:text-[15.5px] ${
              isCentered ? 'mx-auto max-w-[540px]' : 'max-w-[560px]'
            }`}
          >
            {description}
          </p>
        </div>

        {headerRightSlot && (
          <div data-reveal-hero className="shrink-0">
            {headerRightSlot}
          </div>
        )}
      </div>
    </div>
  );
}
