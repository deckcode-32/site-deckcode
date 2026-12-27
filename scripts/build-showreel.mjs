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

const REEL_SLUGS = [
  'site-nf-stock',
  'site-alterdata-experience',
  'site-conexao-erp',
  'site-alterdata',
  'site-econtador-sollo',
  'site-projetando',
  'site-contabil-day',
  'site-empreendimento-projetando',
  'site-contabil-ia',
  'site-cine-ema',
];

async function runFfmpeg(args) {
  await execFileAsync(ffmpegPath, ['-y', ...args], { maxBuffer: 20 * 1024 * 1024 });
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dc-reel-'));

  const heroSegments = [];
  const fullSegments = [];

  for (let i = 0; i < REEL_SLUGS.length; i++) {
    const slug = REEL_SLUGS[i];
    const src = path.join(CASES_DIR, `${slug}-desktop.mp4`);
    try {
      await fs.access(src);
    } catch {
      console.warn(`Skipping missing clip: ${slug}`);
      continue;
    }

    // 1.1s fast-cut segment for Hero inline reel (total ~11s)
    const hSeg = path.join(tmpDir, `hero-${i}.mp4`);
    await runFfmpeg([
      '-ss', '1.0',
      '-t', '1.1',
      '-i', src,
      '-vf', 'scale=960:540:flags=lanczos,fps=30,format=yuv420p',
      '-c:v', 'libx264',
      '-crf', '22',
      '-preset', 'fast',
      '-an',
      hSeg,
    ]);
    heroSegments.push(hSeg);

    // 3.4s showcase segment for Full Showreel modal (total ~34s)
    const fSeg = path.join(tmpDir, `full-${i}.mp4`);
    await runFfmpeg([
      '-ss', '0.5',
      '-t', '3.4',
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

  // Encode Hero inline reel (960x540, target <= 1.35 MB matching orchestrated.nl header_reel_edit.mp4)
  const heroOut = path.join(OUT_DIR, 'hero-reel.mp4');
  await runFfmpeg([
    '-f', 'concat', '-safe', '0', '-i', heroList,
    '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
    '-crf', '26', '-maxrate', '950k', '-bufsize', '1900k',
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
