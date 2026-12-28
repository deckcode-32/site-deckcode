import { describe, expect, it } from 'vitest';
import { getRouteTransitionMeta, normalizePathname } from '@/motion/routeTransitions';

describe('routeTransitions metadata', () => {
  it('normalizes trailing slashes, query strings, and hashes', () => {
    expect(normalizePathname('/ferramentas/')).toBe('/ferramentas');
    expect(normalizePathname('/ferramentas/chat-gpt?mode=site#top')).toBe('/ferramentas/chat-gpt');
    expect(normalizePathname('/')).toBe('/');
  });

  it('returns distinct transition kinds and labels for every DeckCode route', () => {
    expect(getRouteTransitionMeta('/').kind).toBe('home');
    expect(getRouteTransitionMeta('/portfolio/site-3dop').kind).toBe('home');

    const hub = getRouteTransitionMeta('/ferramentas');
    expect(hub.kind).toBe('hub');
    expect(hub.label).toBe('FERRAMENTAS');

    const clock = getRouteTransitionMeta('/ferramentas/marcador-de-ponto');
    expect(clock.kind).toBe('clock');
    expect(clock.label).toBe('MARCADOR DE PONTO');

    const prompts = getRouteTransitionMeta('/ferramentas/chat-gpt');
    expect(prompts.kind).toBe('prompts');
    expect(prompts.label).toBe('PROMPTS SEO');

    const qr = getRouteTransitionMeta('/ferramentas/gerador-qr-code');
    expect(qr.kind).toBe('qr');
    expect(qr.label).toBe('GERADOR QR CODE');

    const missing = getRouteTransitionMeta('/nao-existe');
    expect(missing.kind).toBe('notFound');
    expect(missing.label).toBe('DECKCODE');
  });
});
