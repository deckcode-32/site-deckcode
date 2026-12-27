interface LaptopMockupProps {
  screenshot: string;
  alt: string;
  className?: string;
  /** Inclinação 3D editorial dinâmica para os cards */
  tilted?: boolean;
  priority?: boolean;
}

/**
 * Mockup de notebook MacBook Pro com iluminação cinematográfica de estúdio,
 * perspectiva 3D realista, brilho ambiental refletido na base/piso e sombra de contato real —
 * integrando-se naturalmente aos cenários fotográficos de cada card.
 */
export function LaptopMockup({
  screenshot,
  alt,
  className = '',
  tilted = false,
  priority = false,
}: LaptopMockupProps) {
  return (
    <div
      className={`relative mx-auto w-full select-none [perspective:1100px] ${className}`}
    >
      {/* Ambient studio screen-spill aura behind the laptop lid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -top-4 bottom-2 rounded-full bg-[radial-gradient(ellipse_at_50%_48%,rgba(0,180,240,0.34),rgba(0,134,186,0.12)_52%,transparent_76%)] blur-xl transition-opacity duration-500 group-hover:opacity-100"
      />

      {/* 3D Perspective Chassis Assembly */}
      <div
        className={`relative transform-gpu transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          tilted
            ? '[transform:rotateX(5deg)_rotateY(-7deg)_rotateZ(-1.5deg)] group-hover:[transform:rotateX(2deg)_rotateY(0deg)_rotateZ(0deg)_scale(1.03)]'
            : '[transform:rotateX(3deg)] group-hover:[transform:rotateX(0deg)_scale(1.03)]'
        }`}
      >
        {/* Outer Space-Black Aluminum Lid Bezel with machined cyan-silver rim catchlight */}
        <div className="relative mx-auto w-[88%] rounded-t-[13px] bg-gradient-to-b from-[#6B768B] via-[#262D3A] to-[#12161E] p-[1.5px] shadow-[0_24px_55px_rgba(0,0,0,0.82),0_0_28px_rgba(0,150,210,0.24)]">
          <div className="relative overflow-hidden rounded-t-[11.5px] bg-[#07090D] p-[5px] pb-[6px]">
            {/* Top specular catchlight across anodized rim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#9BE0FF]/80 to-transparent"
            />

            {/* MacBook Pro Camera Notch */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-[5px] z-20 flex h-[8px] w-[38px] -translate-x-1/2 items-center justify-center rounded-b-[4px] bg-[#07090D]"
            >
              <span className="h-[3px] w-[3px] rounded-full bg-[#38BDF8]/80 shadow-[0_0_4px_#38BDF8]" />
            </div>

            {/* Real Website Viewport Screen (16:10) */}
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] bg-[#090D14]">
              <img
                src={screenshot}
                alt={alt}
                loading={priority ? 'eager' : 'lazy'}
                decoding={priority ? 'sync' : 'async'}
                className="h-full w-full object-cover object-top"
                draggable={false}
              />

              {/* Subtle anti-reflective glass reflection sweeping diagonally across display */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(128deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.03)_34%,transparent_52%,rgba(0,194,255,0.08)_100%)]"
              />
              {/* Fine screen inner bezel vignette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 shadow-[inset_0_0_12px_rgba(0,0,0,0.35)]"
              />
            </div>
          </div>
        </div>

        {/* Sculpted Perspective Keyboard Deck + Tapered Aluminum Base */}
        <div className="relative mx-auto w-full">
          {/* Angled upper keyboard plane catching subtle screen glow */}
          <div
            aria-hidden="true"
            className="mx-auto h-[8px] w-[95%] rounded-t-[2px] bg-gradient-to-b from-[#171C24] via-[#2A3342] to-[#4A5568] shadow-[inset_0_2px_6px_rgba(0,194,255,0.22)]"
            style={{
              clipPath: 'polygon(3.5% 0%, 96.5% 0%, 100% 100%, 0% 100%)',
            }}
          />

          {/* Machined Aluminum Front Lip */}
          <div className="relative mx-auto h-[9px] w-full rounded-b-[9px] rounded-t-[1px] border-t border-[#CBD5E1]/40 bg-gradient-to-r from-[#2A3240] via-[#7A869E] to-[#232A36] shadow-[0_14px_26px_rgba(0,0,0,0.88)]">
            {/* Center thumb notch */}
            <div
              aria-hidden="true"
              className="mx-auto h-[3.5px] w-[16%] rounded-b-full bg-[#090C11]/85 shadow-[inset_0_-1px_1px_rgba(255,255,255,0.18)]"
            />
          </div>
        </div>
      </div>

      {/* Grounded Studio Contact Shadow + Soft Cyan Floor Reflection */}
      <div
        aria-hidden="true"
        className="mx-auto -mt-[3px] h-[10px] w-[84%] rounded-full bg-black/90 blur-[7px]"
      />
      <div
        aria-hidden="true"
        className="mx-auto -mt-[5px] h-[12px] w-[62%] rounded-full bg-[#00A8E8]/28 blur-[12px]"
      />
    </div>
  );
}
