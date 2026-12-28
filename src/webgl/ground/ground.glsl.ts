/**
 * Parallax-Raymarching Ground Shader ported faithfully from orchestrated.nl (`tN`/`tF`/`tI`):
 * - Raymarches Poly Haven rocks_ground_02 albedo/roughness/height maps (`uSteps` = 20 desktop / 12 mobile)
 * - Soft directional shadow marching (`uShadow`, `uShadowK`)
 * - Warm peach-amber cursor-following spotlight (`uLight`, `#ffcbc7`) + moonlit steel-blue ambient (`uSky`)
 * - Output composite strictly matched to `#0a0a0a` veil (`VEIL = vec3(10.0/255.0)`) + case backdrop tint (`#3b455a`)
 */

export const GROUND_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const GROUND_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uAlbedo;
  uniform sampler2D uRough;
  uniform sampler2D uHeight;

  uniform vec2 uResolution;
  uniform vec2 uOffset;
  uniform vec2 uLight;       // cursor normalized 0..1 (x right, y top->bottom converted)
  uniform vec2 uGyro;        // mobile gyroscope tilt -1..1 for POM texture & light parallax
  uniform float uTile;
  uniform float uTilt;       // Exact orchestrated.nl perspective tilt (60° -> 0° top-down handoff!)
  uniform float uDepth;
  uniform float uBump;
  uniform float uShadow;
  uniform float uShadowK;
  uniform float uEye;
  uniform float uLightHeight;
  uniform float uLightRadius;
  uniform float uLightIntensity;
  uniform vec3 uLightColor;
  uniform vec3 uSky;
  uniform float uAmbient;
  uniform float uExposure;
  uniform float uSpecular;
  uniform float uPresence;
  uniform vec4 uTint;
  uniform int uSteps;
  uniform float uTime;
  uniform float uAmbientWave;

  varying vec2 vUv;

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  float sampleH(vec2 uv) {
    return texture2D(uHeight, uv).r;
  }

  void main() {
    if (uPresence <= 0.002 && uTint.a <= 0.002) {
      gl_FragColor = vec4(10.0 / 255.0, 10.0 / 255.0, 10.0 / 255.0, 1.0);
      return;
    }

    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 centered = (vUv - 0.5) * vec2(aspect, 1.0);

    // Exact orchestrated.nl pullback perspective tilt (uTilt: 60 deg angled canyon -> 0 deg flat top-down)
    float tiltPersp = 1.0 / max(0.38, 1.0 - centered.y * sin(uTilt) * 0.65);
    vec2 tiltedCoord = vec2(centered.x * tiltPersp, centered.y * mix(1.0, tiltPersp, 0.85));

    // Base tiled UV with continuous scroll drift matching orchestrated.nl
    vec2 baseUv = tiltedCoord * uTile + uOffset;

    // Parallax occlusion raymarching through heightfield (uGyro tilts viewing angle for real 3D relief!)
    vec3 viewDir = normalize(vec3(centered.x + uGyro.x * 0.58, centered.y - uGyro.y * 0.48, -uEye));
    float layerStep = 1.0 / float(uSteps);
    vec2 deltaUv = (viewDir.xy / max(0.25, -viewDir.z)) * uDepth * layerStep;

    vec2 curUv = baseUv;
    float curLayer = 1.0;
    float curH = sampleH(curUv);

    for (int i = 0; i < 20; i++) {
      if (i >= uSteps || curH >= curLayer) break;
      curUv -= deltaUv;
      curH = sampleH(curUv);
      curLayer -= layerStep;
    }

    // Binary interpolation refinement between last two steps
    vec2 prevUv = curUv + deltaUv;
    float afterD = curH - curLayer;
    float beforeD = sampleH(prevUv) - (curLayer + layerStep);
    float weight = clamp(afterD / max(0.0001, afterD - beforeD), 0.0, 1.0);
    vec2 hitUv = mix(curUv, prevUv, weight);
    float hitH = sampleH(hitUv);

    // Micro-normal via heightfield gradients (uBump = 19)
    float eps = 1.0 / 1024.0;
    float hL = sampleH(hitUv - vec2(eps, 0.0));
    float hR = sampleH(hitUv + vec2(eps, 0.0));
    float hD = sampleH(hitUv - vec2(0.0, eps));
    float hU = sampleH(hitUv + vec2(0.0, eps));
    vec3 N = normalize(vec3((hL - hR) * uBump, (hD - hU) * uBump, 1.0));

    vec3 albedo = texture2D(uAlbedo, hitUv).rgb;
    albedo = pow(albedo, vec3(2.05)); // linearize dark mineral albedo
    float rough = clamp(texture2D(uRough, hitUv).r, 0.16, 0.96);

    // Cursor spotlight world position in tile space
    vec2 lightScreen = (uLight - 0.5) * vec2(aspect, 1.0);
    vec2 lightUv = lightScreen * uTile + uOffset;
    vec3 toLight = vec3(lightUv - hitUv, uLightHeight);
    float lightDist = length(toLight);
    vec3 L = toLight / max(0.0001, lightDist);

    // Soft heightfield self-shadow marching toward the cursor lantern (10 steps)
    float shadow = 1.0;
    vec2 sDir = L.xy * uShadow * 0.14;
    float sHStep = L.z * uShadow * 0.14;
    float marchH = hitH + 0.015;
    for (int i = 1; i <= 10; i++) {
      float fi = float(i) / 10.0;
      float sh = sampleH(hitUv + sDir * fi);
      float diff = sh - (marchH + sHStep * fi);
      if (diff > 0.0) {
        shadow = min(shadow, clamp(1.0 - diff * uShadowK, 0.18, 1.0));
      }
    }

    // Warm cursor spotlight attenuation & GGX-like specular
    float radialAtten = exp(-dot(lightUv - hitUv, lightUv - hitUv) / max(0.002, uLightRadius * uLightRadius * 2.2));
    float ndl = max(0.0, dot(N, L));
    vec3 V = normalize(vec3(-centered * 0.6 - vec2(uGyro.x * 0.35, -uGyro.y * 0.30), 1.0));
    vec3 H = normalize(L + V);
    float spec = pow(max(0.0, dot(N, H)), mix(56.0, 6.0, rough)) * (1.0 - rough) * uSpecular;

    vec3 cursorLantern = uLightColor * (ndl * 1.15 + spec * 1.45) * radialAtten * uLightIntensity * shadow;

    // Moonlit steel-blue ambient grazing light shifting with mobile gyroscope angle + gentle ambient breath
    float waveX = sin(uTime * 0.34) * 0.26 * uAmbientWave;
    float waveY = cos(uTime * 0.27) * 0.22 * uAmbientWave;
    vec3 moonDir = normalize(vec3(-0.55 + uGyro.x * 0.38 + waveX, 0.45 - uGyro.y * 0.32 + waveY, 0.7));
    float ndlMoon = max(0.0, dot(N, moonDir));
    float edgeMask = clamp(length(centered) * 0.95 + 0.35, 0.25, 1.25);
    float breath = 1.0 + sin(uTime * 0.55 + centered.x * 1.4 - centered.y * 1.1) * 0.14 * uAmbientWave;
    vec3 moonAmbient = uSky * (0.28 + ndlMoon * 0.85) * uAmbient * breath * edgeMask * (0.55 + 0.45 * hitH);

    // Subtle traveling warm sheen across mineral ridges when ambient texture motion is enabled
    float sheenWave = pow(max(0.0, sin(hitUv.x * 2.1 - hitUv.y * 1.7 + uTime * 0.42)), 5.0) * 0.16 * uAmbientWave;
    vec3 mineralSheen = uLightColor * spec * sheenWave * (0.4 + 0.6 * hitH);

    // Combine lit mineral ground
    vec3 ground = albedo * (cursorLantern + moonAmbient)
      + uLightColor * spec * radialAtten * uLightIntensity * 0.22 * shadow
      + mineralSheen;

    // Exact orchestrated.nl exponential exposure + #0a0a0a veil + anti-banding dither
    const vec3 VEIL = vec3(10.0 / 255.0);
    ground = 1.0 - exp(-ground * uExposure);
    vec3 col = VEIL + ground * uPresence;

    vec2 gr = hash22(gl_FragCoord.xy + vec2(1000.5));
    col += (gr.x + gr.y - 1.0) * (2.0 / 255.0) * min(1.0, dot(ground, vec3(60.0)));

    // Subtle cool blue-slate tint around frame edges when a Case Modal is open (#3b455a)
    col = mix(col, mix(col, uTint.rgb, 0.35) + ground * 0.45, uTint.a);

    gl_FragColor = vec4(col, 1.0);
  }
`;
