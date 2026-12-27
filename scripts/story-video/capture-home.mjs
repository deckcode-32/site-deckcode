import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import {
  CAPTURE_HEIGHT,
  CAPTURE_WIDTH,
  CHROME_PATH,
  DIST_DIR,
  FPS,
  MANIFEST_PATH,
  OUT_DIR,
  RAW_FRAMES_DIR,
} from './config.mjs';
import { startStaticServer } from './static-server.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

/**
 * Injects a sleek, high-contrast macOS-style vector pointer arrow + click ripple
 * strictly inside the Playwright capture session (never touches src/).
 * Headless Chromium hides the native OS cursor; pairing this crisp arrow with
 * DeckCode's own CustomCursor ring makes every hover & lantern sweep unmistakable on mobile.
 */
const POINTER_OVERLAY_INIT = () => {
  const setup = () => {
    if (document.getElementById('__dc_story_cursor')) return;
    const style = document.createElement('style');
    style.textContent = `
      #__dc_story_cursor {
        position: fixed;
        top: 0;
        left: 0;
        z-index: 2147483647;
        pointer-events: none;
        width: 28px;
        height: 28px;
        transform: translate3d(-120px, -120px, 0);
        filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.72));
        transition: opacity 0.25s ease;
        opacity: 0;
        will-change: transform;
      }
      #__dc_story_cursor.visible { opacity: 1; }
      #__dc_story_cursor.clicking svg {
        transform: scale(0.84);
      }
      #__dc_story_cursor svg {
        display: block;
        width: 26px;
        height: 26px;
        transform-origin: 3px 3px;
        transition: transform 0.11s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .__dc_story_ripple {
        position: fixed;
        z-index: 2147483646;
        pointer-events: none;
        width: 14px;
        height: 14px;
        border-radius: 999px;
        border: 2px solid rgba(255, 227, 214, 0.95);
        background: rgba(255, 227, 214, 0.22);
        transform: translate(-50%, -50%) scale(0.5);
        opacity: 1;
        animation: __dcRippleOut 0.52s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      @keyframes __dcRippleOut {
        0% { transform: translate(-50%, -50%) scale(0.45); opacity: 0.95; }
        100% { transform: translate(-50%, -50%) scale(3.4); opacity: 0; }
      }
    `;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = '__dc_story_cursor';
    wrap.innerHTML = `
      <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4.2 3.2L4.2 22.4L9.4 17.5L13.1 24.8L16.1 23.3L12.4 16.0L19.4 15.6L4.2 3.2Z"
              fill="#FFFFFF" stroke="#0A0A0A" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>
    `;
    document.body.appendChild(wrap);

    window.addEventListener(
      'pointermove',
      (e) => {
        wrap.classList.add('visible');
        wrap.style.transform = `translate3d(${e.clientX - 4}px, ${e.clientY - 3}px, 0)`;
      },
      { passive: true },
    );

    window.addEventListener(
      'pointerdown',
      (e) => {
        wrap.classList.add('clicking');
        const r = document.createElement('div');
        r.className = '__dc_story_ripple';
        r.style.left = `${e.clientX}px`;
        r.style.top = `${e.clientY}px`;
        document.body.appendChild(r);
        setTimeout(() => r.remove(), 560);
      },
      { passive: true },
    );

    window.addEventListener(
      'pointerup',
      () => {
        wrap.classList.remove('clicking');
      },
      { passive: true },
    );
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup, { once: true });
  } else {
    setup();
  }
};

class PointerDirector {
  constructor(page, events, getTimeSec) {
    this.page = page;
    this.events = events;
    this.getTimeSec = getTimeSec;
    this.x = CAPTURE_WIDTH * 0.62;
    this.y = CAPTURE_HEIGHT * 0.56;
  }

  mark(type, detail = '') {
    const t = Number(this.getTimeSec().toFixed(3));
    this.events.push({ type, t, detail });
    console.log(`  [${t.toFixed(2)}s] ${type}${detail ? ` — ${detail}` : ''}`);
  }

  async moveTo(tx, ty, durationMs = 700, curveArc = 0) {
    const sx = this.x;
    const sy = this.y;
    const steps = Math.max(12, Math.round(durationMs / 16));
    const stepDelay = durationMs / steps;

    // Subtle quadratic bezier control point perpendicular to line for human-like arc
    const mx = (sx + tx) * 0.5;
    const my = (sy + ty) * 0.5;
    const dx = tx - sx;
    const dy = ty - sy;
    const len = Math.hypot(dx, dy) || 1;
    const cx = mx - (dy / len) * curveArc;
    const cy = my + (dx / len) * curveArc;

    const start = performance.now();
    for (let i = 1; i <= steps; i++) {
      const p = easeInOutCubic(i / steps);
      const inv = 1 - p;
      const nx = inv * inv * sx + 2 * inv * p * cx + p * p * tx;
      const ny = inv * inv * sy + 2 * inv * p * cy + p * p * ty;
      this.x = nx;
      this.y = ny;
      await this.page.mouse.move(nx, ny);
      const targetNow = start + i * stepDelay;
      const remain = targetNow - performance.now();
      if (remain > 1) await sleep(remain);
    }
  }

  async orbitAround(cx, cy, rx, ry, durationMs = 1500, turns = 1) {
    const steps = Math.max(24, Math.round(durationMs / 16));
    const stepDelay = durationMs / steps;
    const startAngle = Math.atan2(this.y - cy, this.x - cx);
    const start = performance.now();
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      const angle = startAngle + p * Math.PI * 2 * turns;
      const nx = cx + Math.cos(angle) * rx;
      const ny = cy + Math.sin(angle) * ry;
      this.x = nx;
      this.y = ny;
      await this.page.mouse.move(nx, ny);
      const remain = start + i * stepDelay - performance.now();
      if (remain > 1) await sleep(remain);
    }
  }

  async figureEight(cx, cy, rx, ry, durationMs = 3400) {
    const steps = Math.max(50, Math.round(durationMs / 16));
    const stepDelay = durationMs / steps;
    const start = performance.now();
    for (let i = 0; i <= steps; i++) {
      const p = easeInOutCubic(i / steps);
      const a = p * Math.PI * 2;
      const nx = cx + Math.sin(a) * rx;
      const ny = cy + Math.sin(a * 2) * ry * 0.55;
      this.x = nx;
      this.y = ny;
      await this.page.mouse.move(nx, ny);
      const remain = start + i * stepDelay - performance.now();
      if (remain > 1) await sleep(remain);
    }
  }

  async clickHere(eventName = 'click', detail = '') {
    this.mark(eventName, detail);
    await this.page.mouse.down();
    await sleep(95);
    await this.page.mouse.up();
  }

  /**
   * Drives Lenis smooth scroll natively via wheel pulses so Hero 90° pitch,
   * ScrollTrigger reveals, and WebGL cloth scroll curvature ALL run 100% genuinely.
   */
  async wheelScrollBy(totalDeltaY, durationMs = 1400) {
    const steps = Math.max(20, Math.round(durationMs / 16));
    const stepDelay = durationMs / steps;
    let prevEased = 0;
    const start = performance.now();
    for (let i = 1; i <= steps; i++) {
      const eased = easeInOutCubic(i / steps);
      const dy = (eased - prevEased) * totalDeltaY;
      prevEased = eased;
      await this.page.mouse.wheel(0, dy);
      const remain = start + i * stepDelay - performance.now();
      if (remain > 1) await sleep(remain);
    }
  }

  /**
   * Scrolls smoothly via Lenis wheel until target selector's top sits around desired viewport fraction.
   * Compensates for Lenis wheelMultiplier (0.92) and applies a gentle closed-loop settle pass.
   */
  async scrollToSelector(selector, targetViewportYFrac = 0.2, durationMs = 1500) {
    const measureDelta = () =>
      this.page.evaluate(
        ({ sel, frac }) => {
          const el = document.querySelector(sel);
          if (!el) return 0;
          const rect = el.getBoundingClientRect();
          return rect.top - window.innerHeight * frac;
        },
        { sel: selector, frac: targetViewportYFrac },
      );

    const delta = await measureDelta();
    if (Math.abs(delta) > 8) {
      await this.wheelScrollBy(delta / 0.92, durationMs);
      await sleep(220);
      const residual = await measureDelta();
      if (Math.abs(residual) > 28) {
        await this.wheelScrollBy(residual / 0.92, 380);
      }
    }
  }

  async getCenter(selector) {
    return this.page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, rect: { left: r.left, top: r.top, width: r.width, height: r.height } };
    }, selector);
  }
}

async function main() {
  console.log('▶ Preparing output directory:', RAW_FRAMES_DIR);
  await fs.rm(RAW_FRAMES_DIR, { recursive: true, force: true });
  await fs.mkdir(RAW_FRAMES_DIR, { recursive: true });

  const server = await startStaticServer([{ prefix: '/', dir: DIST_DIR }], DIST_DIR);
  console.log(`▶ Serving dist/ at ${server.url}`);

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });

  const capturedFrames = []; // { tsSec: number, buf: Buffer }
  const events = [];
  let recordStartSec = null;
  let captureActive = false;

  try {
    const context = await browser.newContext({
      viewport: { width: CAPTURE_WIDTH, height: CAPTURE_HEIGHT },
      deviceScaleFactor: 1,
      locale: 'pt-BR',
    });

    await context.addInitScript(POINTER_OVERLAY_INIT);

    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);

    cdp.on('Page.screencastFrame', async (ev) => {
      const ts = ev.metadata?.timestamp ?? performance.now() / 1000;
      if (captureActive) {
        if (recordStartSec === null) recordStartSec = ts;
        capturedFrames.push({
          tsSec: ts,
          buf: Buffer.from(ev.data, 'base64'),
        });
      }
      await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {});
    });

    const getTimeSec = () => {
      if (capturedFrames.length === 0 || recordStartSec === null) return 0;
      return capturedFrames[capturedFrames.length - 1].tsSec - recordStartSec;
    };

    const dir = new PointerDirector(page, events, getTimeSec);

    // Start screencast immediately before navigation so we capture Preloader -> 3D Hero bloom seamlessly
    await cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 95,
      maxWidth: CAPTURE_WIDTH,
      maxHeight: CAPTURE_HEIGHT,
      everyNthFrame: 1,
    });

    console.log('▶ Navigating to DeckCode home...');
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });

    // Let preloader progress to ~55% so the emblem launch pop happens right as the notebook lid opens!
    await sleep(1150);
    captureActive = true;
    dir.mark('record_start', 'Preloader -> Hero 3D opening');

    // Wait for Preloader shake + pop -> Hero 3D bloom + PLAY REEL entrance
    await page
      .waitForFunction(() => !document.querySelector('[aria-label="Carregando experiência DeckCode"]'), {
        timeout: 4500,
      })
      .catch(() => {});
    dir.mark('hero_reveal', '3D Moonlit Canyon + Glowing DeckCode Emblem');

    // Let Hero 3D + horizon words settle while notebook finishes opening into front-on stance
    await sleep(1050);

    // ------------------------------------------------------------------
    // ACT 2 — HERO BANNER HOVER ANIMATIONS (3D Emblem + Particle Vortex + Horizon Words)
    // ------------------------------------------------------------------
    dir.mark('act_hero_hover', 'Hovering 3D Emblem (PLAY REEL + godrays + inline video)');
    const reelBtn = await dir.getCenter('button[aria-label="Assistir Showreel DeckCode"]');
    if (reelBtn) {
      await dir.moveTo(reelBtn.x, reelBtn.y, 560, -45);
      // Gentle circular hover over the glowing emblem so godray flare + inline reel video shine clearly
      await dir.orbitAround(reelBtn.x, reelBtn.y, 26, 18, 1550, 0.85);
      // Quick dramatic arc across the 3D canyon particles before sweeping horizon words
      await dir.moveTo(CAPTURE_WIDTH * 0.72, CAPTURE_HEIGHT * 0.34, 420, -30);
    }

    // Sweep smoothly across the 4 horizon words: DECKCODE -> WEB -> EXPERIENCE -> 3D
    dir.mark('hero_words_sweep', 'Sweeping horizon words');
    const wordBoxes = await page.evaluate(() => {
      const spans = Array.from(document.querySelectorAll('.hero-split-char'));
      if (!spans.length) return null;
      const first = spans[0].getBoundingClientRect();
      const last = spans[spans.length - 1].getBoundingClientRect();
      return {
        x1: first.left + 4,
        y1: first.top + first.height * 0.5,
        x2: last.right - 4,
        y2: last.top + last.height * 0.5,
      };
    });
    if (wordBoxes) {
      await dir.moveTo(wordBoxes.x1, wordBoxes.y1, 420, 26);
      await dir.moveTo(wordBoxes.x2, wordBoxes.y2, 1200, 0);
      await sleep(150);
    }

    // ------------------------------------------------------------------
    // ACT 3 — 90° SCROLL PITCH + TEXTURED ROCKY GROUND CURSOR LANTERN
    // ------------------------------------------------------------------
    dir.mark('act_ground_scroll', 'Scrolling 90° pitch down onto moonlit rocky texture + Manifesto');
    await dir.scrollToSelector('#sobre', 0.14, 1450);
    await sleep(220);

    // Deliberate sweeping figure-8 across the rocky texture on the right-center so the
    // warm peach lantern (#ffcbc7) visibly illuminates rock bumps, micro-shadows & moonlight!
    dir.mark('ground_lantern_sweep', 'Cursor lantern sweeping textured rocky ground');
    await dir.moveTo(CAPTURE_WIDTH * 0.66, CAPTURE_HEIGHT * 0.44, 440, -35);
    await dir.figureEight(CAPTURE_WIDTH * 0.68, CAPTURE_HEIGHT * 0.52, 235, 195, 2750);

    // ------------------------------------------------------------------
    // ACT 4 — COLLABORATIONS ("marcas" & "resultados" rainbow pill marquee)
    // ------------------------------------------------------------------
    dir.mark('act_collaborations', 'Scrolling to Colaborações de impacto');
    await dir.scrollToSelector('#clientes', 0.34, 1050);
    await sleep(180);

    const marcasPos = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('#clientes button')).find((b) =>
        (b.textContent || '').toLowerCase().includes('marcas'),
      );
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    });

    if (marcasPos) {
      await dir.moveTo(marcasPos.x, marcasPos.y, 440, -24);
      await dir.clickHere('click_marcas', 'Opened client logos glass marquee');
      await dir.moveTo(marcasPos.x + 26, marcasPos.y - 6, 750, 0);
      await sleep(420);
    }

    const resultadosPos = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('#clientes button')).find((b) =>
        (b.textContent || '').toLowerCase().includes('resultados'),
      );
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    });

    if (resultadosPos) {
      await dir.moveTo(resultadosPos.x, resultadosPos.y, 400, 18);
      await dir.clickHere('click_resultados', 'Opened impact metrics glass marquee');
      await sleep(920);
      // Dismiss locked pill gently before scrolling away
      await page.mouse.click(resultadosPos.x, resultadosPos.y);
      await sleep(120);
    }

    // ------------------------------------------------------------------
    // ACT 5 — SELECTED WORK: FILTER CLICK, CLOTH HOVER & CASE STUDY MODAL
    // ------------------------------------------------------------------
    dir.mark('act_portfolio', 'Scrolling to Projetos selecionados');
    await dir.scrollToSelector('#portfolio', 0.04, 1200);
    await sleep(260);

    // Click "SaaS & Tech" category pill to show dynamic live filtering!
    const saasTab = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('#portfolio [role="tab"]')).find((b) =>
        (b.textContent || '').includes('SaaS'),
      );
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    });

    if (saasTab) {
      await dir.moveTo(saasTab.x, saasTab.y, 420, -24);
      await dir.clickHere('click_filter_saas', 'Filtered to SaaS & Tech');
      await sleep(520);
    }

    // Switch back to "Todos" so both 3DOP (left) and BPWL (right) sit together cleanly!
    const todosTab = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('#portfolio [role="tab"]')).find((b) =>
        (b.textContent || '').trim() === 'Todos',
      );
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    });

    if (todosTab) {
      await dir.moveTo(todosTab.x, todosTab.y, 320, -14);
      await dir.clickHere('click_filter_all', 'Back to Todos');
      await sleep(320);
    }

    // Scroll slightly down so 3DOP & BPWL cards fill the center of the laptop screen
    await dir.wheelScrollBy(260, 620);
    await sleep(180);

    // Sweep pointer over 3DOP card (triggers real GPU cloth ripple + iridescent sheen + VER CASE + pill!)
    const card3dop = await dir.getCenter('[data-frame="site-3dop"]');
    if (card3dop) {
      dir.mark('hover_cloth_3dop', 'Hovering 3DOP WebGL cloth card');
      await dir.moveTo(card3dop.x - 130, card3dop.y - 35, 420, 28);
      await dir.moveTo(card3dop.x + 115, card3dop.y + 42, 680, -30);
      await dir.moveTo(card3dop.x - 15, card3dop.y + 10, 360, 15);
      // Click 3DOP to open CaseStudyModal!
      await dir.clickHere('open_case_3dop', 'Opening 3DOP Case Study modal');
      await sleep(900);

      // Smooth scroll inside the opened CaseStudyModal (shows live 3DOP video + highlights + moonlit border)
      await dir.moveTo(CAPTURE_WIDTH * 0.5, CAPTURE_HEIGHT * 0.52, 260, 0);
      await dir.wheelScrollBy(720, 1050);
      await sleep(580);

      // Click "FECHAR ×" capsule to return to the home grid
      const closeCaseBtn = await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        if (!dialog) return null;
        const btn = Array.from(dialog.querySelectorAll('button')).find((b) =>
          (b.textContent || '').toUpperCase().includes('FECHAR'),
        );
        if (!btn) return null;
        const r = btn.getBoundingClientRect();
        return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
      });
      if (closeCaseBtn) {
        await dir.moveTo(closeCaseBtn.x, closeCaseBtn.y, 380, -20);
        await dir.clickHere('close_case_3dop', 'Closing Case Study modal');
        await sleep(460);
      }
    }

    // Dynamic scroll down past Korpus Geneses (quick hover glide on Korpus card!)
    const korpusVisible = await page.evaluate(() => {
      const el = document.querySelector('[data-frame="site-korpus-geneses"]');
      return el ? el.getBoundingClientRect().top - window.innerHeight * 0.22 : 700;
    });
    await dir.wheelScrollBy(korpusVisible / 0.92, 950);
    await sleep(180);

    const cardKorpus = await dir.getCenter('[data-frame="site-korpus-geneses"]');
    if (cardKorpus) {
      dir.mark('hover_cloth_korpus', 'Sweeping over Korpus Geneses 3D Atlas card');
      await dir.moveTo(cardKorpus.x - 120, cardKorpus.y + 15, 380, -25);
      await dir.moveTo(cardKorpus.x + 120, cardKorpus.y - 25, 620, 22);
    }

    // ------------------------------------------------------------------
    // ACT 6 — WORKING TOGETHER + FOUNDER PORTRAIT + CONTACT WAVE PLUCK
    // ------------------------------------------------------------------
    dir.mark('act_services', 'Gliding through Trabalhando juntos to Contato');
    await dir.scrollToSelector('#servicos', 0.14, 1300);
    await sleep(420);

    // Scroll to Founder Portrait + Giant Email Wave at footer (keeps BOTH full portrait & email framed!)
    await dir.scrollToSelector('#contato', 0.04, 1250);
    await sleep(280);

    // Sweep cursor across Caio Moura's B&W monochrome portrait (GPU cloth + iridescent silk ripple!)
    const portrait = await dir.getCenter('[aria-label^="Retrato de"]');
    if (portrait) {
      dir.mark('hover_founder_portrait', 'Iridescent cloth sweep on Caio Moura B&W portrait');
      await dir.moveTo(portrait.x - 35, portrait.y - 40, 460, -24);
      await dir.moveTo(portrait.x + 42, portrait.y + 45, 760, 26);
      await dir.moveTo(portrait.x - 10, portrait.y + 5, 380, -15);
    }

    // Gentle nudge (keeps Caio's full portrait cleanly uncropped while showing full email + links!)
    await dir.wheelScrollBy(90, 420);
    await sleep(180);

    const emailBtn = await dir.getCenter('button[title="Clique para copiar o e-mail"]');
    if (emailBtn) {
      dir.mark('pluck_email_string', 'Plucking interactive rainbow email wave string');
      await dir.moveTo(emailBtn.rect.left + 70, emailBtn.y + 8, 420, 22);
      await dir.moveTo(emailBtn.rect.left + emailBtn.rect.width * 0.74, emailBtn.y + 6, 660, -14);
      await sleep(240);
      await dir.moveTo(emailBtn.rect.left + emailBtn.rect.width * 0.36, emailBtn.y + 12, 520, 12);
    }

    // Hold cleanly on footer outro for pull-back + deckcode.com.br closing beat
    dir.mark('outro_hold', 'Clean outro hold on footer + vibrating wave');
    await sleep(2100);

    captureActive = false;
    await cdp.send('Page.stopScreencast');
    await context.close();
  } finally {
    await browser.close();
    await server.close();
  }

  if (capturedFrames.length < 30) {
    throw new Error(`Captured too few frames (${capturedFrames.length})`);
  }

  const totalDurationSec = capturedFrames[capturedFrames.length - 1].tsSec - recordStartSec;
  const rawFps = capturedFrames.length / Math.max(0.1, totalDurationSec);
  console.log(
    `✓ Raw screencast captured ${capturedFrames.length} frames over ${totalDurationSec.toFixed(2)}s (${rawFps.toFixed(1)} avg fps)`,
  );

  // Resample variable-timestamp screencast frames onto an exact uniform 30.000 fps grid
  const totalOutFrames = Math.floor(totalDurationSec * FPS);
  console.log(`▶ Writing ${totalOutFrames} uniform ${FPS}fps frames to ${RAW_FRAMES_DIR}...`);

  let srcIdx = 0;
  for (let i = 0; i < totalOutFrames; i++) {
    const targetSec = recordStartSec + i / FPS;
    while (srcIdx + 1 < capturedFrames.length && capturedFrames[srcIdx + 1].tsSec <= targetSec) {
      srcIdx++;
    }
    const frameName = `frame_${String(i).padStart(5, '0')}.jpg`;
    await fs.writeFile(path.join(RAW_FRAMES_DIR, frameName), capturedFrames[srcIdx].buf);
  }

  const manifest = {
    fps: FPS,
    width: CAPTURE_WIDTH,
    height: CAPTURE_HEIGHT,
    totalFrames: totalOutFrames,
    durationSec: Number((totalOutFrames / FPS).toFixed(3)),
    rawCapturedCount: capturedFrames.length,
    rawAvgFps: Number(rawFps.toFixed(2)),
    events,
  };
  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`✓ Saved manifest (${manifest.durationSec}s, ${totalOutFrames} frames) to ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
