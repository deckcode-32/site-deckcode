import { useRef, useState } from 'react';
import gsap from 'gsap';
import { BRAND } from '@/data/brand';
import { BUSINESS_PLANS } from '@/data/services';
import { buildWhatsAppUrl } from '@/services/whatsapp';
import { EASES } from '@/motion/eases';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode } from '@/motion/worldState';

/**
 * Section 5A — Working Together & Business Formats (`BottomSpacer` top blocks)
 * Replicates orchestrated.nl's staggered left/right editorial rhythm (`step_10_shot_2` & `step_10_shot_3`)
 * combined with DeckCode's 3 commercial engagement formats & magnetic "COPIAR E-MAIL" glass capsule.
 */
export function WorkingTogetherSection() {
  const copyBtnRef = useRef<HTMLButtonElement | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    audioEngine.unlock();
    audioEngine.trigger('confirm', 0.65);
    try {
      await navigator.clipboard.writeText(BRAND.email);
    } catch {
      // Clipboard API fallback ignored
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const handleBtnMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = copyBtnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.28;
    gsap.to(el, { x: dx, y: dy, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
  };

  const handleBtnLeave = () => {
    setCursorMode('default');
    audioEngine.trigger('hoverOut', 0.65);
    if (!copyBtnRef.current) return;
    gsap.to(copyBtnRef.current, { x: 0, y: 0, duration: 0.8, ease: EASES.magnetic, overwrite: 'auto' });
  };

  return (
    <section
      id="servicos"
      className="relative z-10 flex w-full flex-col gap-[16vh] px-[4vw] pt-[6vh] pb-[16vh]"
      aria-label="Trabalhando juntos"
    >
      {/* Left-aligned philosophy block matching orchestrated.nl's "WORKING TOGETHER" */}
      <div className="w-full md:w-[66%] lg:w-[54%] xl:w-[46%]">
        <p className="ui-micro mb-5 tracking-[0.12em] text-white/60">TRABALHANDO JUNTOS</p>
        <p className="copy-l text-white">
          A DeckCode é construída sobre uma ideia simples: design, código e movimento fazem parte
          do núcleo de um produto digital. Uma interface bem orquestrada não é acabamento de última
          hora — é o que transforma visitantes em clientes e marcas em referência.
        </p>
      </div>

      {/* Right-aligned hands-on + copy email CTA matching orchestrated.nl */}
      <div className="flex w-full flex-col items-start gap-8 self-end md:mr-[3vw] md:w-[62%] lg:w-[52%] xl:w-[44%]">
        <p className="copy-l text-white">
          Atuo mão na massa do Figma ao deploy: criando Landing Pages de alta conversão, Portais
          Institucionais, experiências WebGL 3D e sistemas web sob medida prontos para escalar.
        </p>

        <div className="flex flex-wrap items-center gap-3.5">
          <button
            ref={copyBtnRef}
            type="button"
            onClick={handleCopyEmail}
            onPointerEnter={() => {
              setCursorMode('ring');
              audioEngine.trigger('hover', 0.65);
            }}
            onPointerMove={handleBtnMove}
            onPointerLeave={handleBtnLeave}
            className="orc-glass flex cursor-pointer items-center gap-3 rounded-full px-6 py-3.5 text-white"
          >
            <svg
              viewBox="0 0 16 16"
              className="h-4 w-4 shrink-0 fill-none stroke-current"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <rect x="5" y="5" width="8.5" height="8.5" rx="1.5" />
              <path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" />
            </svg>
            <span className="ui-micro tracking-[0.1em]">
              {copied ? 'E-MAIL COPIADO' : 'COPIAR ENDEREÇO DE E-MAIL'}
            </span>
          </button>

          <a
            href={buildWhatsAppUrl('Olá Caio! Vi o novo site da DeckCode e quero conversar sobre um projeto.')}
            target="_blank"
            rel="noopener noreferrer"
            onPointerEnter={() => {
              setCursorMode('ring');
              audioEngine.trigger('hover', 0.72);
            }}
            onPointerLeave={() => setCursorMode('default')}
            className="orc-glass ui-micro inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-white/85 hover:text-white"
          >
            <span>CHAMAR NO WHATSAPP</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      {/* Subtle architectural engagement formats strip (DeckCode Business Formats) */}
      <div className="grid grid-cols-1 gap-6 border-t border-white/10 pt-10 md:grid-cols-3 md:gap-8">
        {BUSINESS_PLANS.map((plan) => (
          <div
            key={plan.id}
            className="orc-glass flex flex-col justify-between rounded-[14px] p-6 md:p-7"
          >
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="ui-micro text-white/55">{plan.deliveryEstimate}</span>
                {plan.recommended && (
                  <span className="rounded-full bg-[#3ddc84]/15 px-2.5 py-1 text-[10px] font-medium tracking-[0.08em] text-[#3ddc84] uppercase">
                    MAIS ESCOLHIDO
                  </span>
                )}
              </div>
              <h3 className="mb-2 text-[20px] font-medium tracking-[-0.03em] text-white">
                {plan.name}
              </h3>
              <p className="mb-5 text-[14px] leading-relaxed text-[#818181]">{plan.subtitle}</p>
              <ul className="mb-6 space-y-2 text-[13px] text-white/75">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-white/60" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <a
              href={buildWhatsAppUrl(plan.whatsappContext)}
              target="_blank"
              rel="noopener noreferrer"
              onPointerEnter={() => {
                setCursorMode('ring');
                audioEngine.trigger('hover', 0.5);
              }}
              onPointerLeave={() => setCursorMode('default')}
              className="ui-micro inline-flex w-fit items-center gap-2 border-b border-white/25 pb-1 text-white/85 transition-colors hover:border-white hover:text-white"
            >
              <span>SOLICITAR PROPOSTA</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
