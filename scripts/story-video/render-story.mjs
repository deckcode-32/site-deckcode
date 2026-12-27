import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { chromium } from 'playwright-core';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';
import {
  CHROME_PATH,
  FPS,
  MANIFEST_PATH,
  OUT_DIR,
  OUTPUT_COVER,
  OUTPUT_MP4_SFX,
  OUTPUT_MP4_SILENT,
  OUTPUT_QA_SHEET,
  OUTPUT_SFX_WAV,
  RAW_FRAMES_DIR,
  ROOT,
  STORY_HEIGHT,
  STORY_WIDTH,
} from './config.mjs';
import { startStaticServer } from './static-server.mjs';
import { generateStorySfxWav } from './synth-sfx.mjs';

const execFileAsync = promisify(execFile);
const SCRIPT_DIR = path.join(ROOT, 'scripts', 'story-video');
const GSAP_DIST_DIR = path.join(ROOT, 'node_modules', 'gsap', 'dist');

async function runFfmpeg(args) {
  return execFileAsync(ffmpegPath, ['-y', ...args], { maxBuffer: 25 * 1024 * 1024 });
}

async function buildQaContactSheet(mp4Path, durationSec) {
  const cols = 4;
  const rows = 3;
  const total = cols * rows;
  const thumbW = 270;
  const thumbH = 480;
  const pad = 12;

  const tiles = [];
  for (let i = 0; i < total; i++) {
    const t = Math.min(durationSec - 0.15, (i / (total - 1)) * (durationSec - 0.35) + 0.1);
    const tmpFrame = path.join(OUT_DIR, `_qa_tile_${i}.jpg`);
    await runFfmpeg([
      '-ss', t.toFixed(3),
      '-i', mp4Path,
      '-vframes', '1',
      '-vf', `scale=${thumbW}:${thumbH}:flags=lanczos`,
      '-q:v', '2',
      tmpFrame,
    ]);
    const buf = await fs.readFile(tmpFrame);
    await fs.unlink(tmpFrame).catch(() => {});

    const col = i % cols;
    const row = Math.floor(i / cols);
    tiles.push({
      input: buf,
      left: pad + col * (thumbW + pad),
      top: pad + row * (thumbH + pad),
    });
  }

  const sheetW = pad + cols * (thumbW + pad);
  const sheetH = pad + rows * (thumbH + pad);

  await sharp({
    create: {
      width: sheetW,
      height: sheetH,
      channels: 3,
      background: { r: 10, g: 10, b: 12 },
    },
  })
    .composite(tiles)
    .jpeg({ quality: 90 })
    .toFile(OUTPUT_QA_SHEET);

  console.log(`✓ Saved 12-frame QA contact sheet -> ${OUTPUT_QA_SHEET}`);
}

async function main() {
  const manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  const totalFrames = manifest.totalFrames;
  console.log(`▶ Compositing ${totalFrames} frames (${manifest.durationSec}s @ ${FPS}fps) at ${STORY_WIDTH}x${STORY_HEIGHT}...`);

  const server = await startStaticServer([
    { prefix: '/raw-frames', dir: RAW_FRAMES_DIR },
    { prefix: '/vendor', dir: GSAP_DIST_DIR },
    { prefix: '/', dir: SCRIPT_DIR },
  ]);

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--font-render-hinting=none',
    ],
  });

  // Stream PNG frames straight into ffmpeg stdin (zero huge intermediate PNG folder on disk!)
  const ffArgs = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(FPS),
    '-i', '-',
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-level:v', '4.1',
    '-pix_fmt', 'yuv420p',
    '-crf', '18',
    '-preset', 'slow',
    '-maxrate', '10M',
    '-bufsize', '20M',
    '-movflags', '+faststart',
    '-an',
    OUTPUT_MP4_SILENT,
  ];

  const ff = spawn(ffmpegPath, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffErr = '';
  ff.stderr.on('data', (chunk) => {
    ffErr += chunk.toString();
  });

  const ffDone = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}:\n${ffErr.slice(-1500)}`));
    });
  });

  try {
    const context = await browser.newContext({
      viewport: { width: STORY_WIDTH, height: STORY_HEIGHT },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);

    await page.goto(`${server.url}/compositor.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate((m) => window.__initStoryTimeline(m), manifest);

    const t0 = performance.now();
    for (let i = 0; i < totalFrames; i++) {
      const frameUrl = `${server.url}/raw-frames/frame_${String(i).padStart(5, '0')}.jpg`;
      const timeSec = i / FPS;

      await page.evaluate(({ url, t }) => window.__renderFrame(url, t), { url: frameUrl, t: timeSec });

      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 96,
      });
      const buf = Buffer.from(shot.data, 'base64');

      // Handle ffmpeg stdin backpressure cleanly
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once('drain', r));
      }

      if ((i + 1) % 60 === 0 || i === totalFrames - 1) {
        const elapsed = (performance.now() - t0) / 1000;
        const pct = (((i + 1) / totalFrames) * 100).toFixed(1);
        const rate = ((i + 1) / Math.max(0.01, elapsed)).toFixed(1);
        console.log(`  [${pct}%] frame ${i + 1}/${totalFrames} (${rate} frames/s)`);
      }
    }

    ff.stdin.end();
    await ffDone;
    await context.close();
  } finally {
    await browser.close();
    await server.close();
  }

  // Generate subtle procedural UI SFX WAV + mux SFX MP4 variant
  console.log('▶ Synthesizing synchronized procedural UI SFX track...');
  await generateStorySfxWav(manifest, OUTPUT_SFX_WAV);
  await runFfmpeg([
    '-i', OUTPUT_MP4_SILENT,
    '-i', OUTPUT_SFX_WAV,
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-shortest',
    '-movflags', '+faststart',
    OUTPUT_MP4_SFX,
  ]);
  await fs.unlink(OUTPUT_SFX_WAV).catch(() => {});

  // Extract high-resolution cover thumbnail (Hero 3D fully revealed with hover glow!)
  const heroEv = manifest.events.find((e) => e.type === 'act_hero_hover');
  const coverSec = heroEv ? heroEv.t + 1.15 : 4.2;
  await runFfmpeg([
    '-ss', coverSec.toFixed(3),
    '-i', OUTPUT_MP4_SILENT,
    '-vframes', '1',
    '-q:v', '2',
    OUTPUT_COVER,
  ]);

  // Build 12-frame QA contact sheet for thorough visual inspection
  await buildQaContactSheet(OUTPUT_MP4_SILENT, manifest.durationSec);

  const [stSilent, stSfx, stCover] = await Promise.all([
    fs.stat(OUTPUT_MP4_SILENT),
    fs.stat(OUTPUT_MP4_SFX),
    fs.stat(OUTPUT_COVER),
  ]);

  console.log('\n✓ Story render complete!');
  console.log(`  • Silent IG Story : ${OUTPUT_MP4_SILENT} (${(stSilent.size / (1024 * 1024)).toFixed(2)} MB)`);
  console.log(`  • With UI SFX     : ${OUTPUT_MP4_SFX} (${(stSfx.size / (1024 * 1024)).toFixed(2)} MB)`);
  console.log(`  • Cover Thumbnail : ${OUTPUT_COVER} (${(stCover.size / 1024).toFixed(0)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
