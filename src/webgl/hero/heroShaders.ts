/**
 * Linear HDR GLSL Shaders for Hero 3D Scene (fed directly into 7-Level PyramidBloomPipeline + ACES Tonemap):
 * 1. Sky Dome: Exact linear steel-blue sky (`[0.502, 0.757, 1.0]^2`), upper-left moon disc + Mie scattering
 * 2. 3D Rocky Canyon Terrain (`rocks_ground_02` 2K PBR): Cool mineral stone albedo (NOT muddy brown!),
 *    sculpted valley canyon + foreground framing boulders, warm logo bounce light (#ffbd9e),
 *    real-time `ParticleLightMap` dynamic pebble sparkle, smooth mouse-light handoff during 90° camera pitch!
 */

export const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const SKY_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uSkyColor;    // linear nocturnal steel-blue
  uniform vec3 uMoonDir;
  uniform float uSkyBright;  // 1.0 at hero -> 0.0 as scroll completes
  uniform float uCreditsDim;

  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float up = clamp(dir.y, 0.0, 1.0);
    float invUp = max(0.0001, 1.0 - up);
    float horizon = invUp * invUp * invUp;

    // Exact linear nocturnal steel-blue atmosphere from orchestrated.nl
    vec3 zenith = uSkyColor * 0.09;
    vec3 horizonCol = uSkyColor * 0.68;
    vec3 sky = mix(zenith, horizonCol, clamp(horizon * 1.15 + 0.08, 0.0, 1.0));

    // Moon disc (_SkyLightPower = 2000, _SkyLightBrightness = 1.5) + Mie scatter (_SkyScatterPower = 20, _SkyScatterBrightness = 0.3)
    float nDotL = clamp(dot(dir, normalize(uMoonDir)), 0.0001, 1.0);
    float moonDisc = smoothstep(0.99915, 0.99962, nDotL) * 2.4;
    float moonHalo = pow(nDotL, 20.0) * 0.30 + pow(nDotL, 260.0) * 0.72;
    vec3 moonCol = vec3(0.85, 0.92, 1.0) * moonDisc + mix(uSkyColor, vec3(0.65, 0.80, 1.0), 0.5) * moonHalo;

    vec3 col = clamp((sky + moonCol) * uSkyBright * (1.0 - uCreditsDim * 0.42), vec3(0.0), vec3(4.0));
    float below = smoothstep(-0.06, 0.05, dir.y);
    col *= below;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const TERRAIN_VERT = /* glsl */ `
  uniform sampler2D uHeightMap;
  uniform float uScrollOffset;
  uniform float uFloorDrop;
  uniform float uValleyDepth;
  uniform float uHeightAmp;

  varying vec2 vUv;
  varying vec2 vTiledUv;
  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vUv = uv;
    float qScroll = floor(uScrollOffset * 512.0) / 512.0;
    vec2 tiled = uv * vec2(4.6, 4.6) + vec2(0.0, qScroll);
    vTiledUv = tiled;

    vec3 pos = position;

    // Dramatic U-shaped canyon valley framing the glowing DeckCode emblem on left & right
    float xNorm = (uv.x - 0.5) * 2.0;
    float zNorm = uv.y;
    float valley = smoothstep(0.06, 0.92, abs(xNorm));

    // Macro jagged rock cliffs + foreground boulders framing bottom-left & bottom-right corners (like orchestrated.nl)
    float macroNoise = fbm(uv * vec2(3.6, 3.2) + vec2(1.7, 0.4));
    float detailNoise = fbm(uv * vec2(9.5, 9.5) + vec2(4.1, 2.3));
    float foreBoulders = smoothstep(0.68, 0.96, zNorm) * smoothstep(0.18, 0.82, abs(xNorm)) * (0.85 + detailNoise * 0.75);
    float hTex = texture2D(uHeightMap, tiled).r;

    float elevation =
      valley * uValleyDepth * 3.25 +
      (macroNoise - 0.36) * (0.95 + valley * 1.65) +
      (detailNoise - 0.5) * 0.42 +
      foreBoulders +
      (hTex - 0.5) * uHeightAmp;

    // Subtle background ridgeline melting into misty moonlight (safe non-inverted smoothstep)
    float farRidge = (1.0 - smoothstep(0.0, 0.32, zNorm)) * 1.15;
    pos.y += elevation + farRidge + uFloorDrop;

    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const TERRAIN_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uAlbedoMap;
  uniform sampler2D uRoughMap;
  uniform sampler2D uHeightMap;
  uniform sampler2D uLightMap;
  uniform sampler2D uParticleLightMap;

  uniform vec3 uSkyColor;
  uniform vec3 uMoonDir;
  uniform vec3 uLogoPos;
  uniform vec3 uMouseLightPos;
  uniform vec3 uLightColor;          // linearized #ffbd9e
  uniform float uTransitionProgress; // 0..1 (90° pitch onto ground floor)
  uniform float uWorldBright;        // 1 -> 0 fade into #0a0a0a veil
  uniform float uFogDensity;

  varying vec2 vUv;
  varying vec2 vTiledUv;
  varying vec3 vWorldPos;

  void main() {
    // Cool slate basalt stone matching orchestrated.nl's crisp moonlit cliffs (never muddy pink/brown)
    vec3 rawCol = texture2D(uAlbedoMap, vTiledUv).rgb;
    float luma = dot(rawCol, vec3(0.299, 0.587, 0.114));
    vec3 albedo = mix(vec3(luma * 0.88, luma * 0.94, luma * 1.08), rawCol, 0.26);
    albedo = pow(max(albedo, vec3(0.0001)), vec3(2.25)) * 0.68;

    float rough = clamp(texture2D(uRoughMap, vTiledUv).r, 0.18, 0.96);

    // High-definition micro-normal derived from Poly Haven rocks_height_2k (_MicroNormal = 0.55)
    float eps = 1.0 / 1024.0;
    float hL = texture2D(uHeightMap, vTiledUv - vec2(eps, 0.0)).r;
    float hR = texture2D(uHeightMap, vTiledUv + vec2(eps, 0.0)).r;
    float hD = texture2D(uHeightMap, vTiledUv - vec2(0.0, eps)).r;
    float hU = texture2D(uHeightMap, vTiledUv + vec2(0.0, eps)).r;

    vec3 dPosX = dFdx(vWorldPos);
    vec3 dPosY = dFdy(vWorldPos);
    vec3 geoCross = cross(dPosX, dPosY);
    vec3 geoN = dot(geoCross, geoCross) > 1e-8 ? normalize(geoCross) : vec3(0.0, 1.0, 0.0);
    if (geoN.y < 0.0) geoN = -geoN;

    vec3 microN = normalize(vec3((hL - hR) * 8.5, 1.0, (hD - hU) * 8.5));
    vec3 blendN = mix(geoN, normalize(geoN + microN * 0.95), 0.72);
    vec3 N = dot(blendN, blendN) > 1e-6 ? normalize(blendN) : vec3(0.0, 1.0, 0.0);

    vec3 toCam = cameraPosition - vWorldPos;
    vec3 V = dot(toCam, toCam) > 1e-6 ? normalize(toCam) : vec3(0.0, 0.0, 1.0);

    // 1. Cool Moonlit Steel-Blue Lighting (illuminating left/right canyon cliffs & foreground boulders)
    vec3 moonL = normalize(uMoonDir);
    float ndlMoon = max(0.0, dot(N, moonL));
    vec3 HmoonRaw = moonL + V;
    vec3 Hmoon = dot(HmoonRaw, HmoonRaw) > 1e-6 ? normalize(HmoonRaw) : vec3(0.0, 1.0, 0.0);
    float specMoon = pow(max(0.0001, dot(N, Hmoon)), mix(64.0, 8.0, rough)) * (1.0 - rough) * 0.65;
    vec3 moonLight = uSkyColor * (0.24 + ndlMoon * 0.95) + mix(uSkyColor, vec3(0.65, 0.82, 1.0), 0.45) * specMoon;

    // 2. Focused warm logo bounce pool right beneath the emblem -> hands off to mouse light during 90 deg pitch
    vec3 activeLightPos = mix(uLogoPos, uMouseLightPos, uTransitionProgress);
    vec3 toLight = activeLightPos - vWorldPos;
    float distL = length(toLight);
    vec3 L = toLight / max(0.001, distL);
    float ndlL = max(0.0, dot(N, L));
    float atten = 1.0 / (1.0 + distL * distL * 0.135);
    vec3 HLRaw = L + V;
    vec3 HL = dot(HLRaw, HLRaw) > 1e-6 ? normalize(HLRaw) : vec3(0.0, 1.0, 0.0);
    float specL = pow(max(0.0001, dot(N, HL)), mix(42.0, 6.0, rough)) * (1.0 - rough) * 0.95;

    float logoAtten = mix(1.0, 0.58, uTransitionProgress);
    vec3 bakedGlow = pow(max(texture2D(uLightMap, vUv).rgb, vec3(0.0001)), vec3(2.4)) * (1.0 - uTransitionProgress * 0.65);
    vec3 warmLight =
      uLightColor * (ndlL * 2.15 + specL * 1.35 + 0.22) * atten * logoAtten +
      bakedGlow * uLightColor * 0.34;

    // 3. Real-time ParticleLightMap bounce (focused golden pebble sparkles directly beneath particles)
    vec3 rawPLight = texture2D(uParticleLightMap, vUv).rgb;
    vec3 pLight = clamp(vec3(
      (rawPLight.r >= 0.0 && rawPLight.r < 64.0) ? rawPLight.r : 0.0,
      (rawPLight.g >= 0.0 && rawPLight.g < 64.0) ? rawPLight.g : 0.0,
      (rawPLight.b >= 0.0 && rawPLight.b < 64.0) ? rawPLight.b : 0.0
    ), vec3(0.0), vec3(2.2)) * (1.0 - uTransitionProgress);

    vec3 lit = albedo * (moonLight + warmLight + pLight * 1.95) +
               (uLightColor * specL * atten * logoAtten + pLight * specL * 0.6) * 0.32;

    // Atmospheric distance fog fading canyon horizon seamlessly into moonlit sky
    float camDist = max(0.001, length(cameraPosition - vWorldPos));
    float fogFactor = 1.0 - exp(-pow(camDist * uFogDensity * 1.85, 1.55));
    vec3 fogCol = uSkyColor * 0.56 * (1.0 - uTransitionProgress * 0.75);
    vec3 finalCol = mix(lit, fogCol, clamp(fogFactor * (1.0 - uTransitionProgress * 0.65), 0.0, 0.94));

    finalCol = clamp(finalCol * uWorldBright, vec3(0.0), vec3(4.0));
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;
