import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { chromium } from 'playwright-core';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'media', 'cases');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const VIEWPORT = { width: 1280, height: 720 };

async function runFfmpeg(args) {
  await execFileAsync(ffmpegPath, ['-y', ...args], { maxBuffer: 20 * 1024 * 1024 });
}

/**
 * Clean popups, cookie dialogs, WhatsApp floaters, seasonal Carnaval promo banners,
 * and stuck preloaders so every showcase video looks timeless and studio-clean.
 */
async function sanitizePage(page, options = {}) {
  await page.evaluate((opts) => {
    // 1. Remove common cookie dialogs, accessibility widgets & fixed bottom WhatsApp bars
    const hideSelectors = [
      '[id*="adopt"]',
      '[class*="adopt"]',
      '#adopt-controller-button',
      '[id*="userway"]',
      '.uwy',
      'iframe[title*="UserWay"]',
      '[class*="whatsapp"]',
      '[id*="whatsapp"]',
      'a[href*="wa.me"]',
      'a[href*="api.whatsapp.com"]',
      '[class*="cookie"]',
      '[id*="cookie"]',
      '.rdstation-popup-position-center',
      '.rdstation-popup-js-overlay',
    ];
    for (const sel of hideSelectors) {
      document.querySelectorAll(sel).forEach((el) => {
        if (el instanceof HTMLElement) el.style.setProperty('display', 'none', 'important');
      });
    }

    // 2. Remove fixed bottom sales bars & floating corner promo badges
    document.querySelectorAll('div, section, aside, nav, a, button').forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const st = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const txt = (el.innerText || '').toLowerCase();
      if (st.position === 'fixed' || st.position === 'sticky') {
        if (
          rect.bottom >= window.innerHeight - 24 &&
          rect.height < 140 &&
          (txt.includes('whatsapp') || txt.includes('vendas') || txt.includes('ligamos') || txt.includes('ecossistema') || txt.includes('g1') || txt.includes('saiba mais'))
        ) {
          el.style.setProperty('display', 'none', 'important');
        }
        if (txt.includes('valorizamos sua privacidade') || txt.includes('aceitar cookies')) {
          el.style.setProperty('display', 'none', 'important');
        }
      }
    });

    // 3. Hide temporary seasonal Carnaval banners on Alterdata sites
    if (opts.hideCarnavalBanner) {
      document.querySelectorAll('section, div, header, a').forEach((el) => {
        if (!(el instanceof HTMLElement)) return;
        const txt = (el.innerText || '').toUpperCase();
        const rect = el.getBoundingClientRect();
        if (
          rect.top < 750 &&
          rect.height > 40 &&
          rect.height < 620 &&
          (txt.includes('DEPOIS DO CARNAVAL') || txt.includes('PAGUE DEPOIS DO CARNAVAL') || txt.includes('PREÇOS DE 2026'))
        ) {
          // Avoid hiding the whole body/main container
          if (el.tagName !== 'BODY' && el.tagName !== 'MAIN' && rect.height < window.innerHeight * 0.95) {
            el.style.setProperty('display', 'none', 'important');
          }
        }
      });
    }

    // 4. Remove stuck preloader & entry modals on Contabil Day safely (never hide main page wrapper)
    if (opts.fixContabilDay) {
      document.querySelectorAll('button, a, span').forEach((el) => {
        if (!(el instanceof HTMLElement)) return;
        const aria = (el.getAttribute('aria-label') || '').toLowerCase();
        const cls = String(el.className || '').toLowerCase();
        if (aria.includes('close') || aria.includes('fechar') || cls.includes('close') || el.textContent?.trim() === '×') {
          try { el.click(); } catch {}
        }
      });
      document.querySelectorAll('[id*="preloader"], [class*="preloader"], [role="dialog"], .uk-modal, .uk-modal-dialog, .uk-open').forEach((el) => {
        if (el instanceof HTMLElement && el.tagName !== 'HTML' && el.tagName !== 'BODY') {
          el.style.setProperty('display', 'none', 'important');
        }
      });
      document.documentElement.classList.remove('uk-modal-page');
      document.documentElement.style.overflow = 'auto';
      document.body.style.overflow = 'auto';
    }

    // 5. Aggressively hide any fixed bottom sales bars & floating corner chat/whatsapp buttons
    document.querySelectorAll('*').forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const st = getComputedStyle(el);
      if (st.position !== 'fixed') return;
      const r = el.getBoundingClientRect();
      const txt = (el.innerText || '').toLowerCase();
      if (
        (r.bottom >= window.innerHeight - 80 && r.height < 130 && r.top > window.innerHeight * 0.65) ||
        txt.includes('compre pelo whatsapp') ||
        txt.includes('ligue para vendas') ||
        txt.includes('nós te ligamos') ||
        txt.includes('black friday')
      ) {
        if (el.tagName !== 'HEADER' && el.tagName !== 'NAV') {
          el.style.setProperty('display', 'none', 'important');
        }
      }
    });
  }, options);
}

/** Smooth eased scroll inside the page using requestAnimationFrame */
async function smoothScrollTo(page, targetY, durationMs) {
  await page.evaluate(
    ({ y, dur }) =>
      new Promise((resolve) => {
        const startY = window.scrollY;
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const destY = Math.min(maxScroll, Math.max(0, y));
        const delta = destY - startY;
        const start = performance.now();
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        function step(now) {
          const p = Math.min(1, (now - start) / dur);
          window.scrollTo(0, startY + delta * ease(p));
          if (p < 1) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      }),
    { y: targetY, dur: durationMs },
  );
}

async function transcodeClip(inputPath, slug, suffix, startSec, durationSec) {
  const desktopOut = path.join(OUT_DIR, `${slug}${suffix}-desktop.mp4`);
  const mobileOut = path.join(OUT_DIR, `${slug}${suffix}-mobile.mp4`);
  const posterOut = path.join(OUT_DIR, `${slug}${suffix}-poster.webp`);

  // Desktop 1280x720 matching orchestrated.nl budget (~700 KB - 1.2 MB)
  await runFfmpeg([
    '-ss', String(startSec),
    '-t', String(durationSec),
    '-i', inputPath,
    '-vf', 'scale=1280:720:flags=lanczos,fps=30',
    '-c:v', 'libx264',
    '-profile:v', 'main',
    '-level', '4.0',
    '-pix_fmt', 'yuv420p',
    '-crf', '26',
    '-preset', 'medium',
    '-maxrate', '1150k',
    '-bufsize', '2300k',
    '-movflags', '+faststart',
    '-an',
    desktopOut,
  ]);

  // Mobile 720x406 matching orchestrated.nl budget (~330 KB - 650 KB)
  await runFfmpeg([
    '-ss', String(startSec),
    '-t', String(durationSec),
    '-i', inputPath,
    '-vf', 'scale=720:406:flags=lanczos,fps=30',
    '-c:v', 'libx264',
    '-profile:v', 'main',
    '-level', '3.1',
    '-pix_fmt', 'yuv420p',
    '-crf', '27',
    '-preset', 'medium',
    '-maxrate', '580k',
    '-bufsize', '1160k',
    '-movflags', '+faststart',
    '-an',
    mobileOut,
  ]);

  // Poster WebP from clean frame +0.4s into clip
  const tmpPng = path.join(os.tmpdir(), `${slug}${suffix}-poster.png`);
  await runFfmpeg([
    '-ss', String(startSec + 0.4),
    '-i', inputPath,
    '-vframes', '1',
    '-vf', 'scale=1280:720:flags=lanczos',
    tmpPng,
  ]);
  await sharp(tmpPng).webp({ quality: 80 }).toFile(posterOut);
  await fs.unlink(tmpPng).catch(() => {});

  const [dStat, mStat, pStat] = await Promise.all([
    fs.stat(desktopOut),
    fs.stat(mobileOut),
    fs.stat(posterOut),
  ]);
  console.log(
    `  ✓ ${slug}${suffix}: desktop=${(dStat.size / 1024).toFixed(0)}KB | mobile=${(mStat.size / 1024).toFixed(0)}KB | poster=${(pStat.size / 1024).toFixed(0)}KB`,
  );
}

/**
 * Generates a smooth 30fps browser-like vertical scroll video from a full-page archived PNG
 * (used for IA Contabil Experience which redirects to contabilday.com, and clip 2 of Cine.Ema).
 */
async function generateScrollVideoFromScreenshot(imgPath, slug, suffix, durationSec = 9) {
  const tmpFull = path.join(os.tmpdir(), `${slug}${suffix}-scaled.png`);
  const meta = await sharp(imgPath).metadata();
  const targetW = 1280;
  const scaledH = Math.max(820, Math.round(((meta.height ?? 1800) * targetW) / (meta.width ?? 1280)));
  // Cap height so scroll stays readable and crisp
  const finalH = Math.min(scaledH, 2600);

  await sharp(imgPath)
    .resize(targetW, scaledH, { fit: 'fill' })
    .extract({ left: 0, top: 0, width: targetW, height: finalH })
    .png()
    .toFile(tmpFull);

  const maxY = Math.max(0, finalH - 720);
  const fps = 30;
  const totalFrames = durationSec * fps;
  // Smooth ease-in-out scroll down and gentle settle back near top for seamless loop feel
  const cropExpr = `0.5*${maxY}*(1-cos(2*PI*min(1\\,max(0\\,(n-18)/(${totalFrames}-36)))))`;

  const rawMp4 = path.join(os.tmpdir(), `${slug}${suffix}-pan.mp4`);
  await runFfmpeg([
    '-loop', '1',
    '-framerate', String(fps),
    '-i', tmpFull,
    '-t', String(durationSec),
    '-vf', `crop=1280:720:0:'${cropExpr}',format=yuv420p`,
    '-c:v', 'libx264',
    '-crf', '22',
    '-preset', 'medium',
    rawMp4,
  ]);

  await transcodeClip(rawMp4, slug, suffix, 0, durationSec);
  await fs.unlink(tmpFull).catch(() => {});
  await fs.unlink(rawMp4).catch(() => {});
}

const LIVE_RECIPES = [
  {
    slug: 'site-nf-stock',
    url: 'https://nfstock.com.br/',
    sanitize: { hideCarnavalBanner: true },
    choreography: async (page) => {
      // Clip 1 (0–9s): Hero -> stats counters -> segments
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 680, 2600);
      await page.waitForTimeout(900);
      await smoothScrollTo(page, 1550, 2800);
      await page.waitForTimeout(1200);
      // Clip 2 (9–17.5s): Further down to Depoimentos & UFs tabs
      await smoothScrollTo(page, 2650, 2600);
      await page.waitForTimeout(1100);
      await smoothScrollTo(page, 3700, 2800);
      await page.waitForTimeout(1500);
    },
    clips: [
      { suffix: '', start: 2.0, duration: 9.0 },
      { suffix: '-clip2', start: 10.5, duration: 8.0 },
    ],
  },
  {
    slug: 'site-alterdata',
    url: 'https://www.alterdata.com.br/',
    sanitize: { hideCarnavalBanner: true },
    startScrollY: 660,
    choreography: async (page) => {
      await page.waitForTimeout(1000);
      await smoothScrollTo(page, 1420, 2600);
      await page.waitForTimeout(900);
      await smoothScrollTo(page, 2250, 2800);
      await page.waitForTimeout(1100);
      await smoothScrollTo(page, 3150, 2800);
      await page.waitForTimeout(1100);
      await smoothScrollTo(page, 4050, 2600);
      await page.waitForTimeout(1300);
    },
    clips: [
      { suffix: '', offset: 0.2, duration: 9.0 },
      { suffix: '-clip2', offset: 9.2, duration: 8.0 },
    ],
  },
  {
    slug: 'site-econtador-sollo',
    url: 'https://econtadorsollo.com.br/',
    sanitize: { hideCarnavalBanner: true },
    choreography: async (page) => {
      await page.waitForTimeout(1400);
      await smoothScrollTo(page, 760, 2800);
      await page.waitForTimeout(1000);
      await smoothScrollTo(page, 1750, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 2850, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 3850, 2600);
      await page.waitForTimeout(1400);
    },
    clips: [
      { suffix: '', offset: 0.2, duration: 9.0 },
      { suffix: '-clip2', offset: 9.2, duration: 8.0 },
    ],
  },
  {
    slug: 'site-contabil-day',
    url: 'https://contabilday.com/',
    sanitize: { fixContabilDay: true },
    choreography: async (page) => {
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 700, 2800);
      await page.waitForTimeout(1000);
      await smoothScrollTo(page, 1600, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 2550, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 3450, 2600);
      await page.waitForTimeout(1400);
    },
    clips: [
      { suffix: '', start: 2.0, duration: 9.0 },
      { suffix: '-clip2', start: 10.5, duration: 8.0 },
    ],
  },
  {
    slug: 'site-conexao-erp',
    url: 'https://conexaoerp.com.br/',
    sanitize: {},
    choreography: async (page) => {
      await page.waitForTimeout(1300);
      await smoothScrollTo(page, 740, 2600);
      await page.waitForTimeout(800);
      // Animate the live commission range slider if present!
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            const input = document.querySelector('input[type="range"]');
            if (!(input instanceof HTMLInputElement)) return resolve();
            const min = Number(input.min || 1);
            const max = Number(input.max || 30);
            let step = 0;
            const total = 28;
            const iv = setInterval(() => {
              step++;
              const val = Math.round(min + ((max - min) * 0.72 * step) / total);
              input.value = String(val);
              input.dispatchEvent(new Event('input', { bubbles: true }));
              input.dispatchEvent(new Event('change', { bubbles: true }));
              if (step >= total) {
                clearInterval(iv);
                resolve();
              }
            }, 80);
          }),
      );
      await page.waitForTimeout(1000);
      await smoothScrollTo(page, 1750, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 2750, 2800);
      await page.waitForTimeout(1500);
    },
    clips: [
      { suffix: '', start: 2.0, duration: 9.0 },
      { suffix: '-clip2', start: 9.5, duration: 8.0 },
    ],
  },
  {
    slug: 'site-alterdata-experience',
    url: 'https://experience.alterdata.com.br/',
    sanitize: {},
    choreography: async (page) => {
      await page.waitForTimeout(1500);
      await smoothScrollTo(page, 750, 2800);
      await page.waitForTimeout(1000);
      await smoothScrollTo(page, 1650, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 2600, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 3600, 2600);
      await page.waitForTimeout(1400);
    },
    clips: [
      { suffix: '', start: 2.0, duration: 9.0 },
      { suffix: '-clip2', start: 10.5, duration: 8.0 },
    ],
  },
  {
    slug: 'site-projetando',
    url: 'https://empreendimento.planejadosprojetando.com.br/',
    sanitize: {},
    extraWaitMs: 3200, // Wait for Vimeo hero background buffer
    choreography: async (page) => {
      await page.waitForTimeout(1800);
      await smoothScrollTo(page, 780, 2800);
      await page.waitForTimeout(1000);
      await smoothScrollTo(page, 1680, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 2600, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 3550, 2600);
      await page.waitForTimeout(1400);
    },
    clips: [
      { suffix: '', start: 3.0, duration: 9.0 },
      { suffix: '-clip2', start: 11.5, duration: 8.0 },
    ],
  },
  {
    slug: 'site-cine-ema',
    url: 'https://mostra.cineema.com.br/',
    sanitize: {},
    choreography: async (page) => {
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 620, 3200);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 1350, 3200);
      await page.waitForTimeout(1500);
    },
    clips: [{ suffix: '', start: 1.5, duration: 8.5 }],
  },
  {
    slug: 'site-empreendimento-projetando',
    url: 'https://planejadosprojetando.com.br/',
    sanitize: {},
    choreography: async (page) => {
      await page.waitForTimeout(1500);
      await smoothScrollTo(page, 740, 2800);
      await page.waitForTimeout(1000);
      // Click interactive residence block button if present
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('a, button, li')).filter((el) =>
          /BLOCOS DE 4 A 17|Casa Garden|SOBRADO/i.test(el.textContent || ''),
        );
        if (btns[0] instanceof HTMLElement) btns[0].click();
      });
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 1620, 2800);
      await page.waitForTimeout(1200);
      await smoothScrollTo(page, 2500, 2600);
      await page.waitForTimeout(1400);
    },
    clips: [
      { suffix: '', start: 2.0, duration: 9.0 },
      { suffix: '-clip2', start: 10.2, duration: 8.0 },
    ],
  },
];

async function recordLiveSite(browser, recipe) {
  console.log(`\n▶ Recording live site: ${recipe.slug} (${recipe.url})`);
  const tmpVideoDir = await fs.mkdtemp(path.join(os.tmpdir(), `dc-rec-${recipe.slug}-`));

  const recStartMs = Date.now();
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    locale: 'pt-BR',
    recordVideo: { dir: tmpVideoDir, size: VIEWPORT },
  });

  const page = await context.newPage();
  let videoPath = null;
  let cleanStartSec = 2.0;
  try {
    await page.goto(recipe.url, { waitUntil: 'load', timeout: 35000 }).catch((e) => {
      console.warn(`  ! Navigation warning for ${recipe.slug}: ${e.message}`);
    });
    await page.waitForTimeout(recipe.extraWaitMs ?? 2800);
    await sanitizePage(page, recipe.sanitize);
    await page.waitForTimeout(600);
    await sanitizePage(page, recipe.sanitize);
    await page.evaluate((y) => window.scrollTo(0, y), recipe.startScrollY ?? 0);
    await page.waitForTimeout(350);

    // Exact timestamp where clean, popup-free hero begins
    cleanStartSec = Math.max(0.5, (Date.now() - recStartMs) / 1000);

    await recipe.choreography(page);
    videoPath = await page.video().path();
  } finally {
    await context.close();
  }

  if (videoPath) {
    for (const clip of recipe.clips) {
      const startSec =
        typeof clip.offset === 'number'
          ? cleanStartSec + clip.offset
          : cleanStartSec + Math.max(0, (clip.start ?? 2.0) - 2.0);
      await transcodeClip(videoPath, recipe.slug, clip.suffix, startSec, clip.duration);
    }
  }

  await fs.rm(tmpVideoDir, { recursive: true, force: true }).catch(() => {});
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  const filterSlugs = process.argv.slice(2);
  const recipes =
    filterSlugs.length > 0 ? LIVE_RECIPES.filter((r) => filterSlugs.includes(r.slug)) : LIVE_RECIPES;

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--disable-blink-features=AutomationControlled', '--autoplay-policy=no-user-gesture-required'],
  });

  try {
    for (const recipe of recipes) {
      try {
        await recordLiveSite(browser, recipe);
      } catch (err) {
        console.error(`  ✗ Failed ${recipe.slug}:`, err.message);
      }
    }
  } finally {
    await browser.close();
  }

  // Generate animated 30fps showcase from official archived screenshot for IA Contabil Experience (redirects to contabilday.com)
  if (filterSlugs.length === 0 || filterSlugs.includes('site-contabil-ia')) {
    console.log('\n▶ Rendering animated showcase for site-contabil-ia from official archive PNG...');
    await generateScrollVideoFromScreenshot(
      path.join(ROOT, 'src', 'assets', 'projects', 'site-contabil-ia.png'),
      'site-contabil-ia',
      '',
      9,
    );
  }

  // Also generate Clip 2 for Cine.Ema from the full festival showcase archive PNG
  if (filterSlugs.length === 0 || filterSlugs.includes('site-cine-ema')) {
    console.log('\n▶ Rendering Clip 2 for site-cine-ema from full festival showcase PNG...');
    await generateScrollVideoFromScreenshot(
      path.join(ROOT, 'src', 'assets', 'projects', 'site-cine-ema.png'),
      'site-cine-ema',
      '-clip2',
      8,
    );
  }

  console.log('\nAll portfolio videos generated in public/media/cases/!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
