import { DECKCODE_MARK_PATHS } from '@/data/brand';

/**
 * Architectural monochrome isometric wireframe SVG illustrations
 * matching the crisp black-filled / white-stroked aesthetic of the fullscreen Bento menu.
 * Each SVG exposes `[data-art-layer]` groups so GSAP can animate depth parallax & fanning on hover.
 */

export function ClockWireframeArt() {
  return (
    <svg
      viewBox="0 0 320 220"
      className="pointer-events-none h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dc-clock-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1B1F2A" />
          <stop offset="55%" stopColor="#08090C" />
          <stop offset="100%" stopColor="#030406" />
        </linearGradient>
        <linearGradient id="dc-rim-glow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
          <stop offset="65%" stopColor="rgba(255,255,255,0.35)" />
          <stop offset="100%" stopColor="rgba(186,192,221,0.18)" />
        </linearGradient>
      </defs>

      {/* Outer floating ring tilted in 3D perspective */}
      <g data-art-layer="1">
        <ellipse
          cx="116"
          cy="78"
          rx="58"
          ry="44"
          transform="rotate(-24 116 78)"
          fill="#06070A"
          stroke="rgba(255,255,255,0.72)"
          strokeWidth="1.2"
        />
        <ellipse
          cx="116"
          cy="78"
          rx="48"
          ry="35"
          transform="rotate(-24 116 78)"
          fill="#040507"
          stroke="rgba(255,255,255,0.36)"
          strokeWidth="1"
        />
        <ellipse
          cx="108"
          cy="69"
          rx="58"
          ry="44"
          transform="rotate(-24 108 69)"
          fill="none"
          stroke="rgba(255,255,255,0.88)"
          strokeWidth="1.3"
        />
      </g>

      {/* Main extruded stopwatch / timeline prism */}
      <g data-art-layer="2">
        <path
          d="M118 118 L184 74 C196 66 212 68 224 78 L286 130 C298 140 296 158 282 168 L224 210 L118 190 Z"
          fill="url(#dc-clock-fill)"
          stroke="url(#dc-rim-glow)"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M118 118 L178 168 C192 180 212 182 226 172 L286 130"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M168 122 L208 96 L236 120 L196 146 Z"
          fill="#050609"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1"
        />
        {/* Clock hands in isometric projection */}
        <path
          d="M202 121 L226 105 M202 121 L219 135"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="202" cy="121" r="3" fill="#FFFFFF" />
      </g>

      {/* Back stacked session card */}
      <g data-art-layer="3">
        <path
          d="M168 38 L228 2 C240 -5 256 -2 268 8 L314 48"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.15"
        />
        <path
          d="M188 52 L240 22 L262 41 L210 71 Z"
          fill="#090B10"
          stroke="rgba(255,255,255,0.32)"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}

export function PromptsWireframeArt() {
  return (
    <svg
      viewBox="0 0 320 220"
      className="pointer-events-none h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dc-prompt-face" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
          <stop offset="100%" stopColor="rgba(220,228,246,0.78)" />
        </linearGradient>
        <linearGradient id="dc-prompt-dark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#171B24" />
          <stop offset="100%" stopColor="#050608" />
        </linearGradient>
      </defs>

      {/* Sharp angled intersecting window frame (homage to Cofrinho geometry) */}
      <g data-art-layer="1">
        <path
          d="M110 -8 L178 190 L318 228 L334 10 Z"
          fill="url(#dc-prompt-dark)"
          stroke="rgba(255,255,255,0.92)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M168 -10 L328 52 L288 214 L132 146 Z"
          fill="url(#dc-prompt-face)"
          opacity="0.96"
        />
        <path
          d="M168 -10 L328 52 L288 214 L132 146 Z"
          fill="#06070A"
          transform="translate(18, 22) scale(0.9)"
          style={{ transformOrigin: '230px 104px' }}
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="1.3"
        />
      </g>

      {/* Crisp prompt skeleton lines + AI spark diamond inside front pane */}
      <g data-art-layer="2">
        <path
          d="M174 58 L266 94 M168 78 L236 105 M162 98 L250 133"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M276 118 L280 131 L293 135 L280 139 L276 152 L272 139 L259 135 L272 131 Z"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
}

export function QrCardsWireframeArt() {
  const layers = [
    { tx: -175, stroke: 'rgba(255,255,255,0.28)', opacity: 0.72 },
    { tx: -116, stroke: 'rgba(255,255,255,0.44)', opacity: 0.84 },
    { tx: -58, stroke: 'rgba(255,255,255,0.68)', opacity: 0.92 },
    { tx: 0, stroke: 'rgba(255,255,255,0.94)', opacity: 1 },
  ];

  return (
    <svg
      viewBox="0 0 600 220"
      className="pointer-events-none h-full w-full"
      fill="none"
      preserveAspectRatio="xMaxYMid meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dc-card-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1B2230" />
          <stop offset="35%" stopColor="#07080B" />
          <stop offset="100%" stopColor="#030406" />
        </linearGradient>
      </defs>

      {layers.map((layer, idx) => (
        <g key={idx} transform={`translate(${layer.tx}, 0)`} opacity={layer.opacity}>
          <g data-fan-layer={idx}>
            {/* Isometric card slab */}
            <path
              d="M420 56 C420 42 431 30 446 27 L552 8 C568 5 582 16 582 32 L582 178 C582 193 571 206 555 210 L446 232 C431 235 420 224 420 208 Z"
              fill="url(#dc-card-sheen)"
              stroke={layer.stroke}
              strokeWidth={idx === 3 ? '1.35' : '1.05'}
            />
            {/* Inner bevel line on intermediate cards */}
            {idx < 3 && (
              <path
                d="M432 62 C432 52 440 43 451 41 L542 25 C553 23 562 31 562 42 L562 174 C562 185 554 194 542 196 L451 213 C440 215 432 207 432 196 Z"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="0.9"
              />
            )}

            {/* Front card: crisp wireframe QR matrix + DeckCode double-wave emblem */}
            {idx === 3 && (
              <>
                {/* Corner QR Finder Pattern Top-Right */}
                <g transform="translate(526, 26) skewY(-10)">
                  <rect
                    x="0"
                    y="0"
                    width="36"
                    height="36"
                    rx="6"
                    fill="#06070A"
                    stroke="rgba(255,255,255,0.9)"
                    strokeWidth="1.2"
                  />
                  <rect
                    x="7"
                    y="7"
                    width="22"
                    height="22"
                    rx="3"
                    fill="none"
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="1"
                  />
                  <rect x="13" y="13" width="10" height="10" rx="1.5" fill="#FFFFFF" />
                </g>

                {/* Wireframe QR pixel accents */}
                <g transform="translate(446, 130) skewY(-10)" stroke="rgba(255,255,255,0.55)" strokeWidth="1">
                  <rect x="0" y="0" width="14" height="14" rx="2.5" fill="none" />
                  <rect x="20" y="0" width="14" height="14" rx="2.5" fill="rgba(255,255,255,0.8)" />
                  <rect x="0" y="20" width="14" height="14" rx="2.5" fill="rgba(255,255,255,0.12)" />
                  <rect x="20" y="20" width="14" height="14" rx="2.5" fill="none" />
                  <rect x="40" y="20" width="14" height="14" rx="2.5" fill="none" />
                </g>

                {/* Official DeckCode double-wave emblem etched on front card */}
                <g transform="translate(476, 84) skewY(-10) scale(0.46)">
                  <path d={DECKCODE_MARK_PATHS.cyanWave} fill="#FFFFFF" opacity="0.92" />
                  <path d={DECKCODE_MARK_PATHS.silverWave} fill="#FFFFFF" opacity="0.65" />
                </g>
              </>
            )}
          </g>
        </g>
      ))}
    </svg>
  );
}

export function HubBlocksWireframeArt() {
  return (
    <svg
      viewBox="0 0 320 220"
      className="pointer-events-none h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dc-block-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1B1F2A" />
          <stop offset="100%" stopColor="#050608" />
        </linearGradient>
      </defs>

      {/* Main stacked modular isometric blocks (homage to bottom-left card) */}
      <g data-art-layer="1">
        <path
          d="M110 112 L180 74 L250 112 L180 150 Z"
          fill="#0B0D12"
          stroke="rgba(255,255,255,0.82)"
          strokeWidth="1.2"
        />
        <path
          d="M110 112 L180 150 L180 198 L110 160 Z"
          fill="#050608"
          stroke="rgba(255,255,255,0.58)"
          strokeWidth="1.1"
        />
        <path
          d="M180 150 L250 112 L250 160 L180 198 Z"
          fill="url(#dc-block-grad)"
          stroke="rgba(255,255,255,0.68)"
          strokeWidth="1.1"
        />
      </g>

      {/* Floating top tile 1 */}
      <g data-art-layer="2">
        <path
          d="M84 58 L122 36 L160 58 L122 80 Z"
          fill="#090B10"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth="1.2"
        />
        <path
          d="M84 58 L122 80 L122 96 L84 74 Z"
          fill="#050608"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="1"
        />
        <path
          d="M122 80 L160 58 L160 74 L122 96 Z"
          fill="#0D1016"
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="1"
        />
        <text
          x="122"
          y="63"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="12"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
          opacity="0.9"
        >
          3×
        </text>
      </g>

      {/* Floating right module card */}
      <g data-art-layer="3">
        <path
          d="M226 168 L286 134 L318 152 L258 186 Z"
          fill="#07080B"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="1.15"
        />
        <path
          d="M226 168 L258 186 L258 214 L226 196 Z"
          fill="#040507"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="1"
        />
        <path
          d="M258 186 L318 152 L318 180 L258 214 Z"
          fill="#10141E"
          stroke="rgba(255,255,255,0.6)"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}

export function CreditsOrbWireframeArt() {
  return (
    <svg
      viewBox="0 0 320 220"
      className="pointer-events-none h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      {/* Top floating isometric cube */}
      <g data-art-layer="1">
        <path
          d="M174 28 L228 -2 L282 28 L228 58 Z"
          fill="#0B0E14"
          stroke="rgba(255,255,255,0.88)"
          strokeWidth="1.2"
        />
        <path
          d="M174 28 L228 58 L228 84 L174 54 Z"
          fill="#050608"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.1"
        />
        <path
          d="M228 58 L282 28 L282 54 L228 84 Z"
          fill="#131823"
          stroke="rgba(255,255,255,0.68)"
          strokeWidth="1.1"
        />
      </g>

      {/* Orbital rings + DeckCode double wave silhouette */}
      <g data-art-layer="2">
        <ellipse
          cx="222"
          cy="112"
          rx="58"
          ry="24"
          transform="rotate(-14 222 112)"
          fill="#050609"
          stroke="rgba(255,255,255,0.86)"
          strokeWidth="1.2"
        />
        <ellipse
          cx="222"
          cy="112"
          rx="36"
          ry="14"
          transform="rotate(-14 222 112)"
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="1"
        />
        <g transform="translate(194, 72) scale(0.52)">
          <path d={DECKCODE_MARK_PATHS.cyanWave} fill="#FFFFFF" opacity="0.95" />
          <path d={DECKCODE_MARK_PATHS.silverWave} fill="rgba(186,192,221,0.72)" />
        </g>
      </g>

      {/* Lower plinth cube */}
      <g data-art-layer="3">
        <path
          d="M174 176 L248 134 L318 174 L244 216 Z"
          fill="#06070A"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth="1.25"
        />
        <path
          d="M174 176 L244 216 L244 234 L174 194 Z"
          fill="#040507"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="1"
        />
        <path
          d="M244 216 L318 174 L318 192 L244 234 Z"
          fill="#121620"
          stroke="rgba(255,255,255,0.62)"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}
