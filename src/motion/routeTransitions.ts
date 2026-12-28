export type RouteTransitionKind = 'home' | 'hub' | 'clock' | 'prompts' | 'qr' | 'notFound';

export interface RouteTransitionMeta {
  kind: RouteTransitionKind;
  label: string;
  eyebrow: string;
  accentGradient: string;
}

export function normalizePathname(path: string): string {
  const clean = path.split(/[?#]/)[0] || '/';
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function getRouteTransitionMeta(path: string): RouteTransitionMeta {
  const pathname = normalizePathname(path);

  if (pathname === '/' || pathname.startsWith('/portfolio')) {
    return {
      kind: 'home',
      label: 'INÍCIO',
      eyebrow: 'ESTÚDIO DECKCODE',
      accentGradient: 'linear-gradient(90deg, transparent, #FFE3D6, #17345A, transparent)',
    };
  }

  if (pathname === '/ferramentas') {
    return {
      kind: 'hub',
      label: 'FERRAMENTAS',
      eyebrow: 'UTILITÁRIOS DECKCODE',
      accentGradient: 'linear-gradient(90deg, transparent, #FFFFFF, #17345A, transparent)',
    };
  }

  if (pathname === '/ferramentas/marcador-de-ponto') {
    return {
      kind: 'clock',
      label: 'MARCADOR DE PONTO',
      eyebrow: 'PRODUTIVIDADE',
      accentGradient: 'linear-gradient(90deg, transparent, #FFE3D6, #FFFFFF, transparent)',
    };
  }

  if (pathname === '/ferramentas/chat-gpt') {
    return {
      kind: 'prompts',
      label: 'PROMPTS SEO',
      eyebrow: 'ENGENHARIA SEO & IA',
      accentGradient: 'linear-gradient(90deg, transparent, #7EC8FF, #C69BFF, transparent)',
    };
  }

  if (pathname === '/ferramentas/gerador-qr-code') {
    return {
      kind: 'qr',
      label: 'GERADOR QR CODE',
      eyebrow: 'EXPORTAÇÃO VETORIAL',
      accentGradient: 'linear-gradient(90deg, transparent, #FFFFFF, #FFE3D6, transparent)',
    };
  }

  return {
    kind: 'notFound',
    label: 'DECKCODE',
    eyebrow: 'ROTA INDISPONÍVEL',
    accentGradient: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.85), transparent)',
  };
}
