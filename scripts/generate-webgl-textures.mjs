import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const WEBGL_DIR = path.join(ROOT, 'public', 'assets', 'webgl');
const IMAGES_DIR = path.join(ROOT, 'public', 'assets', 'images');

const POLYHAVEN_URLS = {
  col: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/rocks_ground_02/rocks_ground_02_col_2k.jpg',
  rough: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/rocks_ground_02/rocks_ground_02_rough_2k.jpg',
  height: 'https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rocks_ground_02/rocks_ground_02_height_2k.png',
};

async function fetchBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function generatePolyHavenTextures() {
  console.log('Downloading CC0 Public Domain rocks_ground_02 2K PBR maps from Poly Haven...');
  const [colBuf, roughBuf, heightBuf] = await Promise.all([
    fetchBuffer(POLYHAVEN_URLS.col),
    fetchBuffer(POLYHAVEN_URLS.rough),
    fetchBuffer(POLYHAVEN_URLS.height),
  ]);

  await Promise.all([
    sharp(colBuf).resize(2048, 2048).webp({ quality: 84 }).toFile(path.join(WEBGL_DIR, 'rocks_col_2k.webp')),
    sharp(colBuf).resize(1024, 1024).webp({ quality: 80 }).toFile(path.join(WEBGL_DIR, 'rocks_col_1k.webp')),
    sharp(roughBuf).resize(2048, 2048).grayscale().webp({ quality: 82 }).toFile(path.join(WEBGL_DIR, 'rocks_rough_2k.webp')),
    sharp(roughBuf).resize(1024, 1024).grayscale().webp({ quality: 78 }).toFile(path.join(WEBGL_DIR, 'rocks_rough_1k.webp')),
    sharp(heightBuf).resize(2048, 2048).grayscale().webp({ quality: 90 }).toFile(path.join(WEBGL_DIR, 'rocks_height_2k.webp')),
    sharp(heightBuf).resize(1024, 1024).grayscale().webp({ quality: 86 }).toFile(path.join(WEBGL_DIR, 'rocks_height_1k.webp')),
  ]);
  console.log('Saved rocks_col/rough/height 2K & 1K WebP textures.');
}

async function generateBlueNoise() {
  const size = 256;
  const raw = Buffer.alloc(size * size * 3);
  // Tileable interleaved gradient + R2 low-discrepancy blue-noise approximation
  const phi1 = 1.324717957244746;
  const a1 = 1.0 / phi1;
  const a2 = 1.0 / (phi1 * phi1);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 3;
      // High-frequency spatial decorrelation
      const ign = (52.9829189 * ((0.06711056 * x + 0.00583715 * y) % 1)) % 1;
      const r2 = (0.5 + a1 * x + a2 * y) % 1;
      const g = (0.5 + a1 * ((x + 97) % size) + a2 * ((y + 53) % size)) % 1;
      const b = (0.5 + a1 * ((x + 193) % size) + a2 * ((y + 131) % size)) % 1;
      raw[idx] = Math.floor(((ign * 0.65 + r2 * 0.35) % 1) * 255);
      raw[idx + 1] = Math.floor(((ign * 0.5 + g * 0.5) % 1) * 255);
      raw[idx + 2] = Math.floor(((ign * 0.5 + b * 0.5) % 1) * 255);
    }
  }
  await sharp(raw, { raw: { width: size, height: size, channels: 3 } })
    .webp({ lossless: true })
    .toFile(path.join(WEBGL_DIR, 'blueNoise.webp'));
  console.log('Saved blueNoise.webp (256x256 lossless).');
}

async function generateHeroLightMap() {
  const size = 512;
  const raw = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      // Warm incandescent pool cast by the hovering 3D DeckCode logo
      const dx = (u - 0.5) * 1.45;
      const dy = (v - 0.48) * 1.85;
      const d = Math.hypot(dx, dy);
      const core = Math.exp(-d * d * 4.4);
      const halo = Math.exp(-d * d * 1.35) * 0.42;
      const energy = Math.min(1.0, core + halo);
      const idx = (y * size + x) * 3;
      // Warm peach-cream emission matching vec3(1.0, 0.775, 0.712)
      raw[idx] = Math.min(255, Math.round(energy * 255));
      raw[idx + 1] = Math.min(255, Math.round(energy * 202));
      raw[idx + 2] = Math.min(255, Math.round(energy * 184));
    }
  }
  await sharp(raw, { raw: { width: size, height: size, channels: 3 } })
    .webp({ quality: 92 })
    .toFile(path.join(WEBGL_DIR, 'lightMap_hero.webp'));
  console.log('Saved lightMap_hero.webp (512x512).');
}

async function generateFounderEditorialPortrait() {
  const srcPath = path.join(ROOT, 'src', 'assets', 'founder', 'caio-moura.webp');
  const w = 720;
  const h = 864;

  // Create moody obsidian studio backdrop with subtle top-center vignette light (matching orchestrated.nl portrait)
  const bgRaw = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x / w - 0.5) * 1.5;
      const dy = (y / h - 0.36) * 1.5;
      const r = Math.hypot(dx, dy);
      const glow = Math.exp(-r * r * 1.9);
      const luma = Math.round(10 + glow * 44);
      const idx = (y * w + x) * 4;
      bgRaw[idx] = luma;
      bgRaw[idx + 1] = luma;
      bgRaw[idx + 2] = luma;
      bgRaw[idx + 3] = 255;
    }
  }

  // Center-crop square/portrait source cleanly into 5:6 keeping face and deckCode hoodie logo intact
  const meta = await sharp(srcPath).metadata();
  const srcW = meta.width ?? 640;
  const srcH = meta.height ?? 640;
  const targetRatio = w / h;
  const cropW = srcW / srcH > targetRatio ? Math.round(srcH * targetRatio) : srcW;
  const cropH = srcW / srcH > targetRatio ? srcH : Math.round(srcW / targetRatio);
  const cropLeft = Math.round((srcW - cropW) / 2);

  const portraitLayer = await sharp(srcPath)
    .extract({ left: cropLeft, top: 0, width: cropW, height: cropH })
    .resize(w, h, { kernel: sharp.kernel.lanczos3 })
    .grayscale()
    .modulate({ brightness: 0.94 })
    .linear(1.12, -10)
    .sharpen({ sigma: 0.8 })
    .png()
    .toBuffer();

  // Very gentle bottom shadow fade starting at 86% so hoodie logo stays crisp
  const fadeRaw = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const alpha = t > 0.86 ? Math.round(Math.pow((t - 0.86) / 0.14, 1.4) * 200) : 0;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      fadeRaw[idx] = 10;
      fadeRaw[idx + 1] = 10;
      fadeRaw[idx + 2] = 10;
      fadeRaw[idx + 3] = alpha;
    }
  }

  await sharp(bgRaw, { raw: { width: w, height: h, channels: 4 } })
    .composite([
      { input: portraitLayer, blend: 'over' },
      { input: fadeRaw, raw: { width: w, height: h, channels: 4 }, blend: 'over' },
    ])
    .webp({ quality: 88 })
    .toFile(path.join(IMAGES_DIR, 'caio-portrait-bw.webp'));

  console.log('Saved caio-portrait-bw.webp (720x864 editorial monochrome).');
}

async function main() {
  await fs.mkdir(WEBGL_DIR, { recursive: true });
  await fs.mkdir(IMAGES_DIR, { recursive: true });

  await Promise.all([
    generatePolyHavenTextures(),
    generateBlueNoise(),
    generateHeroLightMap(),
    generateFounderEditorialPortrait(),
  ]);

  const files = await fs.readdir(WEBGL_DIR);
  for (const f of files) {
    const stat = await fs.stat(path.join(WEBGL_DIR, f));
    console.log(`  webgl/${f} -> ${(stat.size / 1024).toFixed(1)} KB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
