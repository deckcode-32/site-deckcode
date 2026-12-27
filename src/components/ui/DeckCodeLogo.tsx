import logoDeckcodeUrl from '@/assets/logo/logo-deckcode.svg';
import logoWordmarkWhiteUrl from '@/assets/logo/logo-deckcode-wordmark-white.svg';
import { DECKCODE_MARK_PATHS } from '@/data/brand';

interface DeckCodeLogoProps {
  className?: string;
  height?: number;
}

/**
 * Logo oficial completa da DeckCode (importada diretamente de logo-deckcode.svg).
 * Mantém a proporção vetorial exata 430x117 com onda dupla, wordmark "deckCode" e terminal ">_".
 */
export function DeckCodeLogo({ className = '', height = 34 }: DeckCodeLogoProps) {
  return (
    <img
      src={logoDeckcodeUrl}
      alt="DeckCode — Desenvolvimento Web"
      height={height}
      style={{ height: `${height}px`, width: 'auto' }}
      className={`block select-none object-contain ${className}`}
      draggable={false}
    />
  );
}

/**
 * Apenas o wordmark oficial "deckCode" em branco puro (#FFFFFF), sem ícone de onda ou terminal.
 * Extraído literalmente do path tipográfico de logo-deckcode.svg (271.45 x 31.26).
 */
export function DeckCodeWordmark({ className = '', height = 16 }: DeckCodeLogoProps) {
  return (
    <img
      src={logoWordmarkWhiteUrl}
      alt="deckCode"
      height={height}
      style={{ height: `${height}px`, width: 'auto' }}
      className={`block select-none object-contain ${className}`}
      draggable={false}
    />
  );
}

interface DeckCodeMarkProps {
  className?: string;
  size?: number;
}

/**
 * Símbolo isolado oficial de onda dupla extraído literalmente de logo-deckcode.svg.
 * Usado em marcadores, favicons inline e assinaturas visuais (nunca substituído por ondas genéricas).
 */
export function DeckCodeMark({ className = '', size = 22 }: DeckCodeMarkProps) {
  return (
    <svg
      width={size}
      height={Math.round(size * 1.12)}
      viewBox={DECKCODE_MARK_PATHS.viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d={DECKCODE_MARK_PATHS.cyanWave} fill="#0086BA" />
      <path d={DECKCODE_MARK_PATHS.silverWave} fill="#BAC0DD" />
    </svg>
  );
}
