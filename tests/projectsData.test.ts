import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PROJECTS } from '@/data/projects';

describe('DeckCode 14 Portfolio Projects & Live Video Assets Integrity', () => {
  it('contains all 14 official DeckCode portfolio projects with unique slugs', () => {
    expect(PROJECTS).toHaveLength(14);
    const slugs = new Set(PROJECTS.map((p) => p.slug));
    expect(slugs.size).toBe(14);
  });

  it('every project desktop/mobile MP4, poster WebP, and caseVideos exist on disk and meet performance budget', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const proj of PROJECTS) {
      const deskPath = path.join(publicDir, proj.videoDesktop);
      const mobPath = path.join(publicDir, proj.videoMobile);
      const postPath = path.join(publicDir, proj.posterWebp);

      expect(fs.existsSync(deskPath), `Missing desktop video: ${proj.videoDesktop}`).toBe(true);
      expect(fs.existsSync(mobPath), `Missing mobile video: ${proj.videoMobile}`).toBe(true);
      expect(fs.existsSync(postPath), `Missing poster: ${proj.posterWebp}`).toBe(true);

      // Verify orchestrated.nl performance budget (desktop <= 1.35 MB, mobile <= 700 KB)
      expect(fs.statSync(deskPath).size).toBeLessThanOrEqual(1.35 * 1024 * 1024);
      expect(fs.statSync(mobPath).size).toBeLessThanOrEqual(700 * 1024);
      expect(fs.statSync(postPath).size).toBeGreaterThan(5 * 1024);

      expect(proj.caseVideos.length).toBeGreaterThanOrEqual(1);
      for (const clip of proj.caseVideos) {
        expect(fs.existsSync(path.join(publicDir, clip.desktop))).toBe(true);
        expect(fs.existsSync(path.join(publicDir, clip.mobile))).toBe(true);
        expect(fs.existsSync(path.join(publicDir, clip.poster))).toBe(true);
      }
    }

    // Hero inline reel & showreel must also exist and fit budget
    const heroReel = path.join(publicDir, 'media/hero-reel.mp4');
    const showreel = path.join(publicDir, 'media/showreel.mp4');
    expect(fs.existsSync(heroReel)).toBe(true);
    expect(fs.existsSync(showreel)).toBe(true);
    expect(fs.statSync(heroReel).size).toBeLessThanOrEqual(1.4 * 1024 * 1024);
  });
});
