import type { ShaderPresetId } from '@/types/shader';
import { NOISE_GLSL_CHUNK } from './common.glsl';

const HEADER = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uVelocity;
uniform vec3 uAccent;
${NOISE_GLSL_CHUNK}
`;

/**
 * 1. Hero Reference 1: Smooth velvety studio atmosphere!
 * Pure pitch-black top (#040507) behind the navbar and upper letters, blooming smoothly into a
 * wide, symmetrical, moody DeckCode cerulean haze (#004E72 -> #0086BA) across the entire lower
 * background behind the 3D sculpture — ZERO harsh neon circular dots!
 */
const HERO_VOLUMETRIC_GRID = /* glsl */ `
${HEADER}
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  vec2 m = vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5);

  // Ultra-subtle velvety studio atmosphere drift
  float n = fbm(vec2(p.x * 1.6 + uTime * 0.06, p.y * 1.5 - uTime * 0.04));

  // Wide symmetrical studio backdrop glow spanning left-to-right behind the 3D monument (Reference 1!)
  vec2 studioCenter = vec2(m.x * 0.14, -0.22 + m.y * 0.08);
  float wideHaze = exp(-length((p - studioCenter) * vec2(0.55, 1.25)) * 1.65);

  // Soft vertical transition: pure pitch black at top bar -> lush velvety cyan glow below wordmark
  float verticalCurtain = smoothstep(0.46, -0.16, p.y + (n - 0.5) * 0.08);

  // Subtle responsive pointer warmth (smooth & diffused, never a sharp neon spot)
  float cursorBreath = exp(-length(p - m) * 2.4) * (0.16 + uVelocity * 0.14);

  // Full-width crisp 7-column x 3-row architectural hairline grid matching Reference 1
  vec2 gridUv = vec2(uv.x * 7.0, (1.0 - uv.y) * 3.6);
  vec2 cellEdge = min(fract(gridUv), 1.0 - fract(gridUv));
  vec2 aa = max(fwidth(gridUv), vec2(0.0006));
  vec2 lines = smoothstep(aa * 1.35, aa * 0.25, cellEdge);
  float gridLine = max(lines.x, lines.y);

  vec3 pitchBlack = vec3(0.016, 0.020, 0.028);  // #040507
  vec3 deepOcean  = vec3(0.012, 0.118, 0.188);  // #031E30
  vec3 brandCyan  = vec3(0.0, 0.44, 0.64);      // Rich moody #0070A3
  vec3 softSky    = vec3(0.06, 0.58, 0.80);     // Soft luminous #0F94CC
  vec3 iceGrid    = vec3(0.729, 0.753, 0.867);  // #BAC0DD

  float haze = wideHaze * verticalCurtain * (0.86 + n * 0.22);

  vec3 col = pitchBlack;
  col = mix(col, deepOcean, clamp(haze * 1.15 + cursorBreath * 0.5, 0.0, 1.0));
  col += brandCyan * pow(haze, 1.2) * 0.92;
  col += softSky * (pow(haze, 2.3) * 0.34 + cursorBreath * 0.38);

  // Filmic compression guarantees zero harsh neon clipping
  col = col / (1.0 + col * 0.35);

  // Subtle architectural grid lines gleaming softly in the illuminated zone
  col += iceGrid * gridLine * (0.04 + haze * 0.085 + cursorBreath * 0.1);

  // Gentle side vignette matching Reference 1 dark outer margins
  float sideVig = smoothstep(1.38, 0.32, abs(p.x));
  col *= mix(0.48, 1.0, sideVig);

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * 2. Clients Reference 2: Photorealistic High-Contrast Architectural Fluted Glass Wall!
 * True cylindrical lens refraction over an organic high-contrast DeckCode cyan/obsidian 3D light field:
 * - Smooth, velvety, deeply saturated DeckCode cerulean (#004F78 -> #0086BA) across the left (no fake zebra bars!)
 * - Razor-sharp pitch-black S-curve diagonal shadow valley slashing from top-center (x~0.54) down-right (x~0.76)
 * - Sweeping luminous electric cyan wave curling from bottom-center up into a blazing far-right vertical light curtain
 * - Real cylindrical glass flute optics: crisp lens refraction + micro-grooves that explode with contrast along light/shadow folds
 * - Subtle top/bottom obsidian fade for a seamless editorial transition between Hero and Services
 */
const FLUTED_GLASS_CURTAIN = /* glsl */ `
${HEADER}

float evalSceneLight(vec2 p, float t, vec2 m, float vel) {
  // Subtle organic liquid motion behind the fluted glass
  float n1 = fbm(vec2(p.x * 2.1 + t * 0.45, p.y * 1.9 - t * 0.3));
  float drift = (n1 - 0.5) * 0.14;

  // 1) Rich, broad, velvety cerulean field on the left half (Reference 2 left glow)
  float leftBody = exp(-pow((p.x - 0.25 + (p.y - 0.55) * 0.16 + drift * 0.6) * 2.15, 2.0));
  // Dark moody top-left corner & grounded lower-left shadow under left cards
  float topLeftDark = smoothstep(0.05, 0.72, length((p - vec2(0.0, 1.05)) * vec2(1.05, 1.25)));
  float bottomLeftDark = smoothstep(-0.08, 0.52, p.y + p.x * 0.22);
  float leftLight = leftBody * (0.34 + 0.66 * topLeftDark) * (0.28 + 0.72 * bottomLeftDark) * 0.84;

  // 2) Sweeping luminous curving ribbon curling from lower-center (x=0.48, y=0.14) up-right into far-right wall
  float ribbonY = 0.16 + 0.58 * pow(smoothstep(0.30, 0.96, p.x), 1.25) + sin(p.x * 5.0 + t) * 0.025;
  float ribbon = exp(-pow((p.y - ribbonY + drift * 0.45) * 3.3, 2.0)) * smoothstep(0.24, 0.58, p.x) * 1.18;

  // 3) Blazing architectural vertical light curtain along the far-right glass flutes (Reference 2 right flare)
  float rightCurtain = exp(-pow((0.99 - p.x) * 3.8, 2.0)) * smoothstep(0.02, 0.62, p.y) * 1.48;
  float rightHotEdge = exp(-pow((0.94 - p.x) * 6.5, 2.0)) * exp(-pow((p.y - 0.68) * 2.1, 2.0)) * 0.95;

  // 4) Iconic PITCH-BLACK S-CURVE DIAGONAL SHADOW VALLEY cutting from top-center (x=0.55, y=1.0) down-right (x=0.77, y=0.25)
  float slashCenterX = 0.54 + (1.0 - p.y) * 0.25 + sin(p.y * 3.4) * 0.035 + drift * 0.25;
  float slashMask = exp(-pow((p.x - slashCenterX) * 6.4, 2.0)) * smoothstep(0.10, 0.62, p.y);
  float darkValley = 1.0 - 0.965 * slashMask;

  // 5) Secondary deep dark fold on the lower-right beneath the blazing curtain (exact Reference 2 lower-right depth)
  float lowRightFold = 1.0 - 0.78 * exp(-length((p - vec2(0.84, 0.10)) * vec2(3.1, 3.0)) * 1.85);

  // 6) Mouse-reactive luminous wave sweeping gently behind the glass columns
  float mouseSpot = exp(-length((p - m) * vec2(2.6, 2.1)) * 1.8) * (0.28 + vel * 0.22);

  return (leftLight + ribbon + rightCurtain + rightHotEdge + mouseSpot) * darkValley * lowRightFold;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float t = uTime * 0.16;

  // Authentic architectural fluted glass pitch (~32 smooth cylindrical reeds on 16:9)
  float fluteCount = clamp(28.0 * aspect * 0.60, 22.0, 38.0);
  float fx = fract(uv.x * fluteCount);
  float colId = floor(uv.x * fluteCount);

  // Cylindrical lens surface normal (-1 .. +1 across each glass rib)
  float cyl = (fx - 0.5) * 2.0;

  // Subtle organic reed-to-reed optical variation (like real cast glass)
  float reedJitter = (hash21(vec2(colId, 11.3)) - 0.5) * 0.008;

  // True cylindrical refraction: stronger magnification in center-right flutes, silky smooth on left
  float refractStrength = mix(0.022, 0.056, smoothstep(0.18, 0.75, uv.x));
  float refractX = cyl * abs(cyl) * refractStrength + reedJitter;
  float refractY = (1.0 - cyl * cyl) * 0.012;

  vec2 mouseShift = (uMouse - 0.5) * vec2(0.18, 0.08);
  vec2 sampleUv = vec2(uv.x + refractX - mouseShift.x, uv.y + refractY - mouseShift.y);

  // Sample scene behind the glass + slight chromatic dispersion across glass curvature!
  float L_r = evalSceneLight(sampleUv + vec2(cyl * 0.004, 0.0), t, uMouse, uVelocity);
  float L_g = evalSceneLight(sampleUv, t, uMouse, uVelocity);
  float L_b = evalSceneLight(sampleUv - vec2(cyl * 0.005, 0.0), t, uMouse, uVelocity);
  float L = L_g;

  // Measure local light contrast gradient across the flute — where contrast is sharp (black slash / right wall),
  // cylindrical ribs produce dramatic crisp vertical highlights & shadows; on smooth left areas they stay silky!
  float L_left  = evalSceneLight(sampleUv - vec2(0.032, 0.0), t, uMouse, uVelocity);
  float L_right = evalSceneLight(sampleUv + vec2(0.032, 0.0), t, uMouse, uVelocity);
  float edgeEnergy = clamp(abs(L_right - L_left) * 2.4, 0.0, 1.0);

  // Thin realistic glass-seam groove between ribs (very subtle on left, sharper in high-contrast zones)
  float groove = smoothstep(0.0, 0.075, fx) * smoothstep(1.0, 0.925, fx);
  float grooveDepth = mix(0.10, 0.34, clamp(edgeEnergy + smoothstep(0.45, 0.9, uv.x) * 0.45, 0.0, 1.0));
  float ribTransmission = mix(1.0 - grooveDepth, 1.0, groove);

  // Subtle curved-glass specular sheen along one flank of each illuminated rib
  float ribSheen = pow(smoothstep(0.62, 0.94, fx), 3.0) * smoothstep(0.18, 1.15, L) * (0.14 + edgeEnergy * 0.30);

  // Apply glass optics cleanly without painting dark stripes across smooth areas
  float lit = L * ribTransmission;

  // Deep, rich, luxurious DeckCode Cyan/Obsidian color ramp (rich #0086BA core — NO washed-out baby-blue haze!)
  vec3 pitchBlack  = vec3(0.014, 0.020, 0.030);  // #040508
  vec3 abyssalBlue = vec3(0.003, 0.130, 0.225);  // #012139
  vec3 deepDeck    = vec3(0.000, 0.335, 0.515);  // #005583 (deep saturated velvety core)
  vec3 brandCyan   = vec3(0.000, 0.525, 0.729);  // #0086BA (official DeckCode primary)
  vec3 electricSky = vec3(0.060, 0.740, 0.960);  // #0FBDF5 (vibrant luminous highlight)
  vec3 hotIceEdge  = vec3(0.760, 0.945, 1.000);  // #C2F1FF (reserved ONLY for hottest ~5% edge!)

  vec3 col = pitchBlack;
  col = mix(col, abyssalBlue, smoothstep(0.03, 0.28, lit));
  col = mix(col, deepDeck,    smoothstep(0.18, 0.58, lit));
  col = mix(col, brandCyan,   smoothstep(0.44, 0.98, lit));
  col = mix(col, electricSky, smoothstep(0.86, 1.52, lit));
  col = mix(col, hotIceEdge,  smoothstep(1.42, 2.18, lit + ribSheen * 1.1));

  // Subtle prismatic depth shift from dispersion across curved glass
  col.b += max(0.0, L_b - L_r) * 0.16;
  col += electricSky * ribSheen * 0.65;

  // Smooth top & bottom architectural edge vignette so #clientes blends seamlessly between Hero & Services
  float topFade    = mix(0.28, 1.0, smoothstep(1.0, 0.76, uv.y));
  float bottomFade = mix(0.32, 1.0, smoothstep(0.0, 0.14, uv.y));
  col *= topFade * bottomFade;

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * 3. Services Section Top-Right Corner Shader (Exact Reference 3 top-right orange glow -> DeckCode cyan!)
 */
const SECTION_CORNER_GLOW = /* glsl */ `
${HEADER}
void main() {
  vec2 uv = vUv;
  float n = fbm(vec2(uv.x * 2.6 + uTime * 0.09, uv.y * 2.4 - uTime * 0.07));
  vec2 corner = vec2(0.88 + (uMouse.x - 0.5) * 0.12, 0.96 + (uMouse.y - 0.5) * 0.08);
  float d = length((uv - corner) * vec2(1.05, 1.55));
  float glow = exp(-d * 2.35) * (0.78 + n * 0.36);

  float cursorGlow = exp(-length(uv - uMouse) * 4.0) * (0.14 + uVelocity * 0.15);

  vec3 pitchBlack = vec3(0.020, 0.025, 0.035);
  vec3 deepCyan   = vec3(0.0, 0.34, 0.50);
  vec3 brandCyan  = vec3(0.0, 0.525, 0.729);
  vec3 electric   = vec3(0.14, 0.78, 1.0);

  vec3 col = pitchBlack;
  col += deepCyan * glow * 1.1;
  col += brandCyan * pow(glow, 1.35) * 1.05;
  col += electric * pow(glow, 2.4) * 0.72;
  col += brandCyan * cursorGlow;

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * 4. Services Card #4 Highlight Shader (Exact Reference 3 Card 4):
 * Intense luminous electric cyan-ice sunburst at the TOP behind the 3D checkmark,
 * falling smoothly into pitch black at the bottom behind the crisp white text!
 */
const RADIAL_PULSE_CARD = /* glsl */ `
${HEADER}
void main() {
  vec2 uv = vUv;
  vec2 sun = mix(vec2(0.54, 0.84), vec2(uMouse.x, max(0.55, uMouse.y)), 0.38);
  float d = length((uv - sun) * vec2(1.05, 1.15));
  float n = fbm(uv * 3.0 + vec2(uTime * 0.14, -uTime * 0.1));

  // Steep dark falloff across lower 45% so bottom copy sits on deep obsidian black (exact Reference 3!)
  float topMask = smoothstep(0.24, 0.78, uv.y);
  float sunCore = exp(-d * 2.35 + n * 0.28) * (0.35 + topMask * 0.85);
  float hotFlare = exp(-d * 4.4) * topMask;

  vec3 pitchBlack = vec3(0.028, 0.036, 0.048);
  vec3 deepCyan   = vec3(0.0, 0.34, 0.50);
  vec3 brandCyan  = vec3(0.0, 0.58, 0.82);
  vec3 aquaHot    = vec3(0.25, 0.84, 1.0);
  vec3 iceFlare   = vec3(0.92, 0.97, 1.0);

  vec3 col = mix(pitchBlack, deepCyan, clamp(sunCore * 1.3, 0.0, 1.0));
  col = mix(col, brandCyan, clamp(pow(sunCore, 1.25) * 1.1, 0.0, 1.0));
  col = mix(col, aquaHot, clamp(pow(sunCore, 2.0) * 0.95, 0.0, 1.0));
  col += iceFlare * hotFlare * (0.68 + uVelocity * 0.18);

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * 5. Cases Right Panel Aurora Glow (Exact Reference 4 Right Panel):
 * Sweeping luminous brand-cyan glow across top-right fading cleanly into deep black on lower-left.
 */
const AURORA_RIBBON = /* glsl */ `
${HEADER}
void main() {
  vec2 uv = vUv;
  vec2 m = uMouse - 0.5;
  float t = uTime * 0.18;

  float n1 = fbm(vec2(uv.x * 2.4 + t + m.x * 0.4, uv.y * 2.5 - t * 0.4 + m.y * 0.3));
  float n2 = fbm(vec2(uv.x * 3.5 - t * 0.5 + n1, uv.y * 3.0 + n1 * 0.7));

  // Glow hugs top-right & upper edge, leaving lower-left pitch black (exact Reference 4!)
  float topRight = exp(-length((uv - vec2(0.76 + m.x * 0.15, 0.92 + m.y * 0.1)) * vec2(1.05, 1.45)) * 1.9);
  float rightEdge = exp(-length((uv - vec2(0.92, 0.42)) * vec2(1.6, 1.1)) * 1.8) * 0.55;
  float cursorGlow = exp(-length(uv - uMouse) * 3.6) * (0.22 + uVelocity * 0.2);

  float glow = (topRight + rightEdge) * (0.72 + n2 * 0.42);

  vec3 pitchBlack = vec3(0.028, 0.035, 0.048);
  vec3 deepCyan   = vec3(0.0, 0.32, 0.48);
  vec3 brandCyan  = vec3(0.0, 0.525, 0.729);
  vec3 electric   = vec3(0.18, 0.78, 1.0);

  vec3 col = pitchBlack;
  col += deepCyan * glow * 1.05;
  col += brandCyan * pow(glow, 1.25) * 1.0;
  col += electric * pow(glow, 2.3) * 0.65;
  col += brandCyan * cursorGlow;

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * 6. Portfolio Stage Chromatic Ambient Mesh
 */
const CARD_CHROMATIC_MESH = /* glsl */ `
${HEADER}
void main() {
  vec2 uv = vUv;
  float t = uTime * 0.16;
  float n = fbm(uv * 2.5 + vec2(t, -t * 0.5) + (uMouse - 0.5) * 0.35);

  float dCursor = length(uv - uMouse);
  float hoverSpot = exp(-dCursor * 2.8) * (0.35 + uVelocity * 0.2);
  float topGlow = exp(-length(uv - vec2(0.5, 0.72)) * 2.0);

  vec3 pitchBlack = vec3(0.020, 0.025, 0.036);
  vec3 accent = uAccent;
  vec3 bright = min(uAccent * 1.45 + vec3(0.05, 0.14, 0.22), vec3(0.92));

  vec3 col = mix(pitchBlack, accent, clamp(topGlow * 0.55 + n * 0.26, 0.0, 1.0));
  col += bright * (hoverSpot * 0.45 + pow(n, 2.4) * 0.14);

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * 7. Horizon Glow (Footer)
 */
const HORIZON_GLOW_FOOTER = /* glsl */ `
${HEADER}
void main() {
  vec2 uv = vUv;
  float n = fbm(vec2(uv.x * 2.8 + uTime * 0.1, uv.y * 2.0));
  float mouseX = exp(-pow((uv.x - uMouse.x) * 2.5, 2.0));
  float horizon = exp(-uv.y * 3.8);
  float band = horizon * (0.38 + mouseX * 0.62) * (0.78 + n * 0.35);

  vec3 base = vec3(0.020, 0.025, 0.036);
  vec3 cyan = vec3(0.0, 0.525, 0.729);
  vec3 sky  = vec3(0.18, 0.78, 1.0);

  vec3 col = base + cyan * band * 0.75 + sky * pow(band, 2.1) * 0.42;
  gl_FragColor = vec4(col, 1.0);
}
`;

export const SHADER_PRESETS: Record<ShaderPresetId, string> = {
  heroVolumetricGrid: HERO_VOLUMETRIC_GRID,
  flutedGlassCurtain: FLUTED_GLASS_CURTAIN,
  sectionCornerGlow: SECTION_CORNER_GLOW,
  radialPulseCard: RADIAL_PULSE_CARD,
  auroraRibbon: AURORA_RIBBON,
  cardChromaticMesh: CARD_CHROMATIC_MESH,
  horizonGlowFooter: HORIZON_GLOW_FOOTER,
};
