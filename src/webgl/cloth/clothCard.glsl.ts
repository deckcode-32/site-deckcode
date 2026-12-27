/**
 * Exact Selected Work & Portrait WebGL2 Shader Suite ported from orchestrated.nl (`index.js` `ts`/`tg`):
 * - Vertex: Scroll velocity warp (uBow: 0.45, uPinch: 0.16, uLift: 0.32, uFlare: 0.2,
 *   uFlow: 0.035 / 3.55 waves) + GPU Cloth displacement texture (`uCloth`) + 4-corner `ItemMorph`
 * - Fragment: Poster <-> Video crossfade (`uPosterMix`), exact iridescent oil-sheen (`uOil: 0.58`),
 *   cloth fold shading (`uClothShade`), anti-aliased rounded corners, AND 16-tap golden-angle
 *   spiral Glass-in-WebGL (`VER CASE +` pill + circular `Play/Pause` progress ring) warped right
 *   into the cloth sheet!
 */

export const CLOTH_CARD_VERT = /* glsl */ `
  uniform sampler2D uCloth;
  uniform float uClothRange;
  uniform float uClothActive;

  uniform vec4 uRect;       // (left, top, width, height) in CSS px
  uniform vec4 uMorphRect;  // target fullscreen modal rect during ItemMorph
  uniform float uMorph;     // 0..1
  uniform vec2 uViewport;   // (vw, vh) in CSS px

  uniform float uScrollVel; // normalized -1..+1
  uniform float uTime;
  uniform float uEntryBand; // 0..1 bottom viewport entry oil-sheen activation
  uniform float uIsPortrait;

  varying vec2 vUv;
  varying float vShade;
  varying float vFlowShade;
  varying float vZone;
  varying float vScreenX;

  void main() {
    // uv: x in [0,1] left->right, y in [0,1] bottom->top (Three.js PlaneGeometry)
    vUv = uv;
    vec2 uvTopDown = vec2(uv.x, 1.0 - uv.y);

    // Interpolate rect during ItemMorph (uQuadA -> uQuadB)
    vec4 rect = mix(uRect, uMorphRect, uMorph);
    float warpDamp = 1.0 - uMorph;

    // Local pixel position inside card
    vec2 localPx = uvTopDown * rect.zw;

    // 1. Scroll velocity cloth-banner warp (exact orchestrated.nl ts constants)
    float vel = clamp(uScrollVel, -1.0, 1.0) * warpDamp;
    float absVel = abs(vel);

    // Center bow & side pinch (bow: 0.45, pinch: 0.16)
    float xCentered = uv.x - 0.5;
    float yCentered = uv.y - 0.5;
    float bowOffset = (1.0 - 4.0 * xCentered * xCentered) * vel * 38.0 * 0.45;
    float pinchOffset = xCentered * (1.0 - 4.0 * yCentered * yCentered) * absVel * rect.z * 0.085;

    // Bottom corner wind flare (flare: 0.2, flareZone: 0.45, flareCurve: 3.0)
    float bottomBand = clamp((uvTopDown.y - (1.0 - 0.45)) / 0.45, 0.0, 1.0);
    float flareFactor = pow(bottomBand, 2.4) * (absVel * 0.85 + uEntryBand * 0.55) * warpDamp;
    float flareWave = sin(uv.x * 3.14159 * 2.0 + uTime * 2.4) * 0.25;
    float flareX = xCentered * rect.z * 0.095 * flareFactor * (1.0 + flareWave);
    float flareY = flareFactor * 14.0 * sign(vel + 0.001);

    // Traveling sinusoidal flow wave along card (flow: 0.035, flowWaves: 3.55)
    float flowPhase = uvTopDown.y * 3.55 * 6.283185 - uTime * 1.4 - vel * 4.5;
    float flowDisp = sin(flowPhase) * (0.012 * absVel + 0.003) * rect.w * warpDamp;
    vFlowShade = cos(flowPhase) * 0.22 * absVel * warpDamp;

    // 2. GPU Cloth PDE displacement (uCloth unpacked from [0,1] -> [-uClothRange, +uClothRange])
    vec3 clothDisp = vec3(0.0);
    float shade = 0.0;
    if (uClothActive > 0.01 && warpDamp > 0.05) {
      vec3 cCenter = (texture2D(uCloth, uvTopDown).rgb - 0.5) * 2.0 * uClothRange;
      vec3 cRight = (texture2D(uCloth, min(vec2(1.0), uvTopDown + vec2(1.0 / 32.0, 0.0))).rgb - 0.5) * 2.0 * uClothRange;
      vec3 cDown = (texture2D(uCloth, min(vec2(1.0), uvTopDown + vec2(0.0, 1.0 / 20.0))).rgb - 0.5) * 2.0 * uClothRange;
      clothDisp = cCenter * uClothActive * warpDamp;
      // Refined silky cloth fold shading derived from Z slope
      float dzdx = (cRight.z - cCenter.z) * 18.0;
      float dzdy = (cDown.z - cCenter.z) * 18.0;
      shade = clamp((dzdx * 0.72 + dzdy * 0.65) * 1.45, -0.24, 0.26) * uClothActive * warpDamp;
    }
    vShade = shade;

    // Apply pixel offsets (horizontal drag, vertical bow/flow, subtle perspective zoom from cloth Z)
    localPx.x += pinchOffset + flareX + clothDisp.x * rect.z * 0.35 + (uv.x - 0.5) * clothDisp.z * rect.z * 0.38;
    localPx.y += bowOffset + flareY + flowDisp + clothDisp.y * rect.w * 0.35 + (uvTopDown.y - 0.5) * clothDisp.z * rect.w * 0.38;

    // Oil-sheen activation zone (strongest on lower flare band, scroll motion, cloth ridges, and portrait reveal)
    float clothRidge = clamp(abs(shade) * 1.45, 0.0, 1.0);
    float portraitEdge = uIsPortrait * (pow(1.0 - uv.y, 1.35) * (0.28 + uEntryBand * 0.72) + clothRidge * 0.8);
    float cardZone = bottomBand * (absVel * 1.15 + uEntryBand * 0.75) + clothRidge * 0.55;
    vZone = clamp(mix(cardZone, portraitEdge, uIsPortrait), 0.0, 1.0) * warpDamp;

    vec2 screenPx = rect.xy + localPx;
    vScreenX = screenPx.x / max(1.0, uViewport.x);

    // Map top-down CSS pixels into NDC (-1..+1, Y up)
    vec2 ndc;
    ndc.x = (screenPx.x / max(1.0, uViewport.x)) * 2.0 - 1.0;
    ndc.y = 1.0 - (screenPx.y / max(1.0, uViewport.y)) * 2.0;

    gl_Position = vec4(ndc, 0.0, 1.0);
  }
`;

export const CLOTH_CARD_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPoster;
  uniform sampler2D uVideo;
  uniform sampler2D uPillTex;

  uniform float uPosterMix;    // 0 = poster, 1 = live video
  uniform float uHasVideo;
  uniform float uOil;          // 0.58 exact orchestrated.nl oil-sheen strength
  uniform float uClothShade;   // 1.0
  uniform float uTime;
  uniform float uOpacity;
  uniform float uRadius;       // corner radius in CSS px
  uniform float uMorph;        // 0..1 (morphs card into #0a0a0a modal surface)

  uniform vec2 uSize;          // card pixel size (w, h)
  uniform vec2 uPointerUv;     // pointer UV inside card (top-down 0..1)
  uniform float uHover;        // 0..1 card hovered
  uniform float uIsPortrait;
  uniform float uFastGlass;    // 1.0 on mobile (4-tap blur), 0.0 on desktop (16-tap spiral)

  // In-shader Glass-in-WebGL controls ("VER CASE +" pill + circular Play/Pause progress ring)
  uniform float uShowPill;
  uniform float uPillHover;
  uniform vec4 uPillBox;       // (centerX, centerY, halfW, halfH) in top-down px
  uniform float uShowCtrl;
  uniform float uCtrlHover;
  uniform vec3 uCtrlCircle;    // (centerX, centerY, radius) in top-down px
  uniform float uVideoProgress;// 0..1
  uniform float uIsPaused;     // 0 = playing (show ||), 1 = paused (show play triangle)

  varying vec2 vUv;
  varying float vShade;
  varying float vFlowShade;
  varying float vZone;
  varying float vScreenX;

  vec3 hueShift(vec3 col, float shift) {
    const vec3 k = vec3(0.57735, 0.57735, 0.57735);
    float cosA = cos(shift);
    return col * cosA + cross(k, col) * sin(shift) + k * dot(k, col) * (1.0 - cosA);
  }

  vec3 sampleMedia(vec2 uv) {
    vec3 p = texture2D(uPoster, uv).rgb;
    if (uHasVideo < 0.5 || uPosterMix <= 0.001) return p;
    vec3 v = texture2D(uVideo, uv).rgb;
    return mix(p, v, uPosterMix);
  }

  // Exact 16-tap golden-angle (2.3999632) spiral glassBlur on desktop; fast 4-tap diamond blur on mobile
  vec3 glassBlur(vec2 uv, float blurPx) {
    vec2 px = blurPx / max(vec2(1.0), uSize);
    if (uFastGlass > 0.5) {
      vec3 acc = sampleMedia(clamp(uv + vec2(px.x, 0.0), 0.002, 0.998));
      acc += sampleMedia(clamp(uv - vec2(px.x, 0.0), 0.002, 0.998));
      acc += sampleMedia(clamp(uv + vec2(0.0, px.y), 0.002, 0.998));
      acc += sampleMedia(clamp(uv - vec2(0.0, px.y), 0.002, 0.998));
      return acc * 0.25;
    }
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      float ang = float(i) * 2.3999632;
      float rad = sqrt((float(i) + 0.5) / 16.0) * blurPx;
      vec2 off = vec2(cos(ang), sin(ang)) * rad / max(vec2(1.0), uSize);
      acc += sampleMedia(clamp(uv + off, 0.002, 0.998));
    }
    return acc / 16.0;
  }

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  float sdTrianglePlay(vec2 p, float r) {
    // Equilateral right-pointing play icon centered at origin
    p.x -= r * 0.12;
    const float k = 1.7320508;
    p.x = -p.x;
    p.y = abs(p.y);
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }

  void main() {
    // Top-down pixel coords inside card
    vec2 pPx = vec2(vUv.x, 1.0 - vUv.y) * uSize;

    // Rounded card mask with fwidth AA
    float cardSdf = sdRoundedBox(pPx - uSize * 0.5, uSize * 0.5, uRadius);
    float cardAlpha = 1.0 - smoothstep(-0.75, 0.75, cardSdf);
    if (cardAlpha <= 0.002) discard;

    vec3 color = sampleMedia(vUv);

    // Exact orchestrated.nl Iridescent Oil-Sheen thin-film interference (uOil = 0.58)
    if (uOil > 0.0 && vZone > 0.001) {
      float ripple = sin(vScreenX * 5.2 + uTime * 1.3) * 0.5 + cos(vUv.y * 4.4 - uTime * 0.9) * 0.5;
      float oilT = vZone * 1.4 + ripple * 0.35 + uTime * 0.08;
      vec3 irid = 0.5 + 0.5 * cos(6.2831 * (oilT + vec3(0.0, 0.33, 0.67)));
      float oil = vZone * uOil;
      color = hueShift(color, oil * 0.7 * sin(oilT * 2.0));
      color = mix(color, color * (0.7 + 0.6 * irid) + irid * 0.045, oil);
    }

    // Cloth fold shading & subtle warm cursor specular ripple
    color *= clamp(1.0 + vShade * uClothShade + vFlowShade, 0.55, 1.45);
    if (uHover > 0.01 && uMorph < 0.5) {
      vec2 curPx = uPointerUv * uSize;
      float dCur = length(pPx - curPx);
      float spec = exp(-dCur * dCur / (125.0 * 125.0)) * 0.09 * uHover;
      color += vec3(1.0, 0.94, 0.89) * spec;
    }

    // Fade UI controls out smoothly during ItemMorph expansion
    float uiFade = 1.0 - smoothstep(0.0, 0.35, uMorph);

    // 1. Glass-in-WebGL: Bottom-left "VER CASE +" capsule (warps with cloth!)
    if (uShowPill > 0.5 && uiFade > 0.01) {
      vec2 pillP = pPx - uPillBox.xy;
      float pillSdf = sdRoundedBox(pillP, uPillBox.zw, uPillBox.w);
      float pillMask = (1.0 - smoothstep(-0.75, 0.75, pillSdf)) * uiFade;
      if (pillMask > 0.001) {
        vec3 blurred = glassBlur(vUv, 8.0);
        vec3 glassTint = mix(vec3(28.0 / 255.0), vec3(48.0 / 255.0), uPillHover);
        vec3 pillCol = mix(blurred, glassTint, 0.64);

        // 90px subtle white hover spotlight inside glass pill
        vec2 curPx = uPointerUv * uSize;
        float spot = 0.09 * max(0.0, 1.0 - length(pPx - curPx) / 90.0) * uPillHover;
        pillCol += vec3(spot);

        // 1px SDF inner glass border (0.14 rest -> 0.24 hover)
        float border = (1.0 - smoothstep(0.0, 1.35, abs(pillSdf + 0.6))) * mix(0.16, 0.28, uPillHover);
        pillCol = mix(pillCol, vec3(1.0), border);

        // Crisp pre-rendered white "VER CASE +" label texture
        vec2 labelUv = (pillP / (uPillBox.zw * 2.0)) + 0.5;
        labelUv.y = 1.0 - labelUv.y;
        vec4 labelSample = texture2D(uPillTex, clamp(labelUv, 0.0, 1.0));
        pillCol = mix(pillCol, labelSample.rgb, labelSample.a * 0.96);

        color = mix(color, pillCol, pillMask);
      }
    }

    // 2. Glass-in-WebGL: Bottom-right circular Play/Pause button + radial progress ring
    float ctrlVis = max(uHover, uIsPaused) * uShowCtrl * uiFade;
    if (ctrlVis > 0.01) {
      vec2 cp = pPx - uCtrlCircle.xy;
      float r = uCtrlCircle.z;
      float dist = length(cp);
      float discMask = (1.0 - smoothstep(r - 0.75, r + 0.75, dist)) * ctrlVis;

      if (discMask > 0.001) {
        vec3 blurred = glassBlur(vUv, 8.0);
        vec3 glassTint = mix(vec3(28.0 / 255.0), vec3(48.0 / 255.0), uCtrlHover);
        vec3 ctrlCol = mix(blurred, glassTint, 0.66);

        // Subtle outer track ring + crisp white radial progress arc
        float ringDist = abs(dist - (r - 2.2));
        float ringMask = 1.0 - smoothstep(0.4, 1.3, ringDist);
        float angle = atan(cp.x, -cp.y); // 0 at top, clockwise
        float normAng = mod(angle + 6.283185, 6.283185) / 6.283185;
        float progMask = smoothstep(normAng - 0.01, normAng + 0.01, uVideoProgress);
        ctrlCol = mix(ctrlCol, vec3(1.0), ringMask * mix(0.18, 0.92, progMask));

        // Center Icon: Pause bars (||) or Play triangle (▶)
        float iconAlpha = 0.0;
        if (uIsPaused < 0.5) {
          float barL = sdRoundedBox(cp - vec2(-4.2, 0.0), vec2(1.7, 7.0), 0.9);
          float barR = sdRoundedBox(cp - vec2(4.2, 0.0), vec2(1.7, 7.0), 0.9);
          iconAlpha = 1.0 - smoothstep(-0.6, 0.6, min(barL, barR));
        } else {
          // Crisp horizontally-centered right-pointing Play triangle SDF
          vec2 tp = cp - vec2(1.0, 0.0);
          float tri = max(abs(tp.y) - (5.6 - tp.x) * 0.577, -tp.x - 4.2);
          iconAlpha = 1.0 - smoothstep(-0.6, 0.6, tri);
        }
        ctrlCol = mix(ctrlCol, vec3(1.0), iconAlpha * 0.94);

        color = mix(color, ctrlCol, discMask);
      }
    }

    // During ItemMorph expansion (uMorph -> 1), crossfade smoothly into the #0a0a0a case canvas
    vec3 obsidian = vec3(10.0 / 255.0);
    color = mix(color, obsidian, smoothstep(0.28, 0.95, uMorph));

    gl_FragColor = vec4(color, cardAlpha * uOpacity);
  }
`;
