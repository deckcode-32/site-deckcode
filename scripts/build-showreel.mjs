import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();
const CASES_DIR = path.join(ROOT, 'public', 'media', 'cases');
const OUT_DIR = path.join(ROOT, 'public', 'media');

const REEL_ENTRIES = [
  { slug: 'site-3dop', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-korpus-geneses', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-bpwl', heroStart: 4.0, fullStart: 3.2 },
  { slug: 'site-chronos', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-nf-stock', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-alterdata-experience', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-conexao-erp', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-alterdata', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-econtador-sollo', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-projetando', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-contabil-day', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-empreendimento-projetando', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-contabil-ia', heroStart: 1.0, fullStart: 0.5 },
  { slug: 'site-cine-ema', heroStart: 1.0, fullStart: 0.5 },
];

async function runFfmpeg(args) {
  await execFileAsync(ffmpegPath, ['-y', ...args], { maxBuffer: 20 * 1024 * 1024 });
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dc-reel-'));

  const heroSegments = [];
  const fullSegments = [];

  for (let i = 0; i < REEL_ENTRIES.length; i++) {
    const { slug, heroStart, fullStart } = REEL_ENTRIES[i];
    const src = path.join(CASES_DIR, `${slug}-desktop.mp4`);
    try {
      await fs.access(src);
    } catch {
      console.warn(`Skipping missing clip: ${slug}`);
      continue;
    }

    // 0.85s fast-cut segment for Hero inline reel (14 clips -> ~11.9s)
    const hSeg = path.join(tmpDir, `hero-${i}.mp4`);
    await runFfmpeg([
      '-ss', String(heroStart),
      '-t', '0.85',
      '-i', src,
      '-vf', 'scale=960:540:flags=lanczos,fps=30,format=yuv420p',
      '-c:v', 'libx264',
      '-crf', '22',
      '-preset', 'fast',
      '-an',
      hSeg,
    ]);
    heroSegments.push(hSeg);

    // 2.6s showcase segment for Full Showreel modal (14 clips -> ~36.4s)
    const fSeg = path.join(tmpDir, `full-${i}.mp4`);
    await runFfmpeg([
      '-ss', String(fullStart),
      '-t', '2.6',
      '-i', src,
      '-vf', 'scale=1280:720:flags=lanczos,fps=30,format=yuv420p',
      '-c:v', 'libx264',
      '-crf', '21',
      '-preset', 'fast',
      '-an',
      fSeg,
    ]);
    fullSegments.push(fSeg);
  }

  const heroList = path.join(tmpDir, 'hero.txt');
  await fs.writeFile(heroList, heroSegments.map((s) => `file '${s.replace(/\\/g, '/')}'`).join('\n'));

  const fullList = path.join(tmpDir, 'full.txt');
  await fs.writeFile(fullList, fullSegments.map((s) => `file '${s.replace(/\\/g, '/')}'`).join('\n'));

  // Encode Hero inline reel (960x540, target <= 1.4 MB matching orchestrated.nl header_reel_edit.mp4)
  const heroOut = path.join(OUT_DIR, 'hero-reel.mp4');
  await runFfmpeg([
    '-f', 'concat', '-safe', '0', '-i', heroList,
    '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
    '-crf', '26', '-maxrate', '850k', '-bufsize', '1700k',
    '-movflags', '+faststart', '-an',
    heroOut,
  ]);

  // Encode Full Showreel Desktop (1280x720) & Mobile (720x406)
  const fullOut = path.join(OUT_DIR, 'showreel.mp4');
  const fullMobOut = path.join(OUT_DIR, 'showreel-mobile.mp4');
  await runFfmpeg([
    '-f', 'concat', '-safe', '0', '-i', fullList,
    '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
    '-crf', '24', '-maxrate', '1600k', '-bufsize', '3200k',
    '-movflags', '+faststart', '-an',
    fullOut,
  ]);
  await runFfmpeg([
    '-f', 'concat', '-safe', '0', '-i', fullList,
    '-vf', 'scale=720:406:flags=lanczos',
    '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
    '-crf', '26', '-maxrate', '750k', '-bufsize', '1500k',
    '-movflags', '+faststart', '-an',
    fullMobOut,
  ]);

  const [hs, fs1, fsm] = await Promise.all([
    fs.stat(heroOut),
    fs.stat(fullOut),
    fs.stat(fullMobOut),
  ]);
  console.log(`✓ hero-reel.mp4: ${(hs.size / 1024).toFixed(0)} KB`);
  console.log(`✓ showreel.mp4: ${(fs1.size / 1024).toFixed(0)} KB`);
  console.log(`✓ showreel-mobile.mp4: ${(fsm.size / 1024).toFixed(0)} KB`);

  await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
