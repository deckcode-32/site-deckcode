import { describe, expect, it } from 'vitest';
import {
  buildAllPromptsText,
  SEO_PROMPT_TEMPLATES,
} from '@/data/seoPrompts';
import { PROJECTS, getProjectBySlug } from '@/data/projects';
import { DECKCODE_MARK_PATHS } from '@/data/brand';

describe('SEO Prompt Generator Templates', () => {
  it('provides all 7 DeckCode SEO prompt templates', () => {
    expect(SEO_PROMPT_TEMPLATES).toHaveLength(7);
  });

  it('interpolates URL, summary, and channel mode cleanly', () => {
    const all = buildAllPromptsText({
      url: 'https://deckcode.com.br/portfolio',
      resumo: 'Sites 3D em React',
      mode: 'YouTube',
    });
    expect(all).toContain('https://deckcode.com.br/portfolio');
    expect(all).toContain('Sites 3D em React');
    expect(all).toContain('YouTube');
  });
});

describe('DeckCode Extracted Content & Exact Logo Integrity', () => {
  it('includes all 10 extracted projects with valid slugs and live URLs', () => {
    expect(PROJECTS).toHaveLength(10);
    for (const p of PROJECTS) {
      expect(getProjectBySlug(p.slug)?.title).toBe(p.title);
      expect(p.liveUrl.startsWith('https://')).toBe(true);
      expect(p.screenshot).toBeTruthy();
    }
  });

  it('preserves the exact official dual-wave SVG path anchors from logo-deckcode.svg', () => {
    expect(DECKCODE_MARK_PATHS.cyanWave.startsWith('M77.0623 78C136.562 53')).toBe(true);
    expect(DECKCODE_MARK_PATHS.silverWave.startsWith('M22.0623 38.2169C-37.4377')).toBe(true);
  });
});
