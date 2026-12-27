import path from 'node:path';

export const ROOT = process.cwd();
export const DIST_DIR = path.join(ROOT, 'dist');
export const OUT_DIR = path.join(ROOT, 'out', 'story');
export const RAW_FRAMES_DIR = path.join(OUT_DIR, 'raw-frames');
export const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');

export const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

// Capture viewport in exact 16:10 MacBook Pro proportion (supersampled nicely into ~992x620)
export const CAPTURE_WIDTH = 1440;
export const CAPTURE_HEIGHT = 900;

// Final Instagram Story vertical 9:16 dimensions
export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;
export const FPS = 30;

// Visual tuning
export const BG_BLUR_AMBIENT_PX = 42;
export const BG_BLUR_ECHO_PX = 20;

export const OUTPUT_MP4_SILENT = path.join(OUT_DIR, 'deckcode-story-1080x1920.mp4');
export const OUTPUT_MP4_SFX = path.join(OUT_DIR, 'deckcode-story-1080x1920-sfx.mp4');
export const OUTPUT_COVER = path.join(OUT_DIR, 'deckcode-story-cover.jpg');
export const OUTPUT_QA_SHEET = path.join(OUT_DIR, 'qa-contact-sheet.jpg');
export const OUTPUT_SFX_WAV = path.join(OUT_DIR, 'story-sfx.wav');
