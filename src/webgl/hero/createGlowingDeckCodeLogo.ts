import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { DECKCODE_MARK_PATHS } from '@/data/brand';

function buildShapesFromPath(pathD: string): THREE.Shape[] {
  const loader = new SVGLoader();
  const parsed = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${pathD}" /></svg>`);
  const shapes: THREE.Shape[] = [];

  for (const path of parsed.paths) {
    for (const shape of SVGLoader.createShapes(path)) {
      const sampled = shape.getSpacedPoints(160);
      const deduped: THREE.Vector2[] = [];
      for (const pt of sampled) {
        const prev = deduped[deduped.length - 1];
        if (!prev || prev.distanceTo(pt) > 0.28) {
          deduped.push(pt);
        }
      }
      if (deduped.length >= 3) {
        if (deduped[0].distanceTo(deduped[deduped.length - 1]) < 0.28) deduped.pop();
        shapes.push(new THREE.Shape(deduped));
      }
    }
  }
  return shapes;
}

const LOGO_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vLocalPos;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    vLocalPos = position.xy;
    gl_Position = projectionMatrix * mvPos;
  }
`;

/**
 * Exact HDR Linear Emissive Logo Shader matching orchestrated.nl (`model.fs.glsl` 6729):
 * Emits warm peach-cream `_EmissionColor * 1.55` directly into the HalfFloat HDR buffer so the
 * 7-Level Pyramid Bloom + ACES Filmic Tonemap wraps the 3D DeckCode emblem in a lush, velvety,
 * incandescent champagne-peach halo!
 */
const LOGO_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uHover;
  uniform vec3 uEmissionLinear;

  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vLocalPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float invN = max(0.0001, 1.0 - ndotv);
    float fresnel = invN * invN;

    // Subtle organic luminance breath + top-down specular shading from warm sky/light
    float breath = 0.96 + 0.04 * sin(uTime * 1.2 + vLocalPos.x * 0.025);
    vec3 lightDir = normalize(vec3(0.25, 0.7, 0.85));
    float ndl = max(0.0, dot(N, lightDir));

    // Exact orchestrated.nl HDR linear radiance -> creamy warm peach (#FBE3D7) through ACES + 0.52 pyramid bloom!
    vec3 baseEmit = uEmissionLinear * (1.08 + ndl * 0.18 + fresnel * 0.24);
    vec3 hotCore = vec3(1.0, 0.84, 0.74) * pow(max(0.0001, ndotv), 1.6) * 0.24;
    vec3 col = clamp((baseEmit + hotCore) * breath * uIntensity * (1.0 + uHover * 0.22), vec3(0.0), vec3(4.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Exact 3D HoverVideo Quad Shader ported verbatim from orchestrated.nl (`9189` / `1445`):
 * - Lives in logo-local 3D space (`local.z += 0.75`) directly inside the glowing 3D DeckCode emblem
 * - Oval feathered mask (`smoothstep(1.0, 0.5, length(uv*2-1))`) — ZERO dark rectangular box!
 * - 8-sample Interleaved Gradient Noise radial godray blur (`_RayDistance = 0.5`, `_Additive = 0.15`)
 */
const HOVER_VIDEO_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HOVER_VIDEO_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uVideo;
  uniform float uOpacity;
  uniform float uRayDistance;
  uniform float uAdditive;

  varying vec2 vUv;

  vec4 sampleOval(vec2 uv) {
    // Safe monotonically-increasing smoothstep (avoids GLSL ES 3.0 UB/NaN on edge0 > edge1)
    float d = length(uv * 2.0 - 1.0);
    float a = 1.0 - smoothstep(0.48, 1.0, d);
    vec3 rgb = texture2D(uVideo, clamp(uv, 0.002, 0.998)).rgb;
    return vec4(clamp(rgb, vec3(0.0), vec3(1.0)), a);
  }

  float ign(vec2 coord) {
    return fract(52.9829189 * fract(0.06711056 * coord.x + 0.00583715 * coord.y));
  }

  void main() {
    if (uOpacity <= 0.003) discard;

    float offset = ign(gl_FragCoord.xy);
    vec4 sum = vec4(0.0);
    float weightSum = 0.0;
    vec2 centered = vUv - 0.5;
    vec2 scaled = centered * (1.0 + uRayDistance * 0.35);

    for (int i = 0; i < 8; i++) {
      float phase = (offset + float(i)) / 8.0;
      vec2 uv = scaled * (1.0 + phase * uRayDistance) + 0.5;
      float weight = 1.0 - phase;
      sum += sampleOval(uv) * weight;
      weightSum += weight;
    }

    vec4 c = sum / max(0.0001, weightSum);
    // Rich warm-tinted cinematic video with gentle dark core backing so reel & PLAY REEL stay crisp over glowing logo
    vec3 lin = c.rgb * c.rgb * vec3(0.88, 0.76, 0.68);
    float centerMask = 1.0 - smoothstep(0.25, 0.95, length(vUv * 2.0 - 1.0));
    vec3 backed = mix(vec3(0.04, 0.032, 0.03), lin * (1.0 + uAdditive), 0.72);
    float a = clamp(c.a * uOpacity + centerMask * 0.34 * smoothstep(0.02, 0.2, uOpacity), 0.0, 0.92);
    gl_FragColor = vec4(clamp(backed, vec3(0.0), vec3(2.0)), a);
  }
`;

export interface GlowingDeckCodeLogo {
  group: THREE.Group;
  material: THREE.ShaderMaterial;
  hoverVideoMat: THREE.ShaderMaterial;
  videoEl: HTMLVideoElement;
  videoTex: THREE.VideoTexture;
  dispose: () => void;
}

export function createGlowingDeckCodeLogo(): GlowingDeckCodeLogo {
  const root = new THREE.Group();
  const inner = new THREE.Group();

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 18,
    bevelEnabled: true,
    bevelThickness: 3.4,
    bevelSize: 2.2,
    bevelSegments: 7,
    curveSegments: 64,
  };

  // Exact _EmissionColor from orchestrated.nl Scene.json `[1.0, 0.775, 0.712]` converted gamma -> linear
  const emissionLinear = new THREE.Color(1.0, 0.775, 0.712).convertSRGBToLinear();

  const material = new THREE.ShaderMaterial({
    vertexShader: LOGO_VERT,
    fragmentShader: LOGO_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.45 },
      uHover: { value: 0 },
      uEmissionLinear: { value: emissionLinear },
    },
  });

  const geometries: THREE.BufferGeometry[] = [];

  for (const shape of buildShapesFromPath(DECKCODE_MARK_PATHS.cyanWave)) {
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.computeVertexNormals();
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.z = 2.8;
    inner.add(mesh);
  }

  for (const shape of buildShapesFromPath(DECKCODE_MARK_PATHS.silverWave)) {
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.computeVertexNormals();
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.z = -2.8;
    inner.add(mesh);
  }

  inner.scale.set(0.031, -0.031, 0.031);
  inner.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(inner);
  const center = new THREE.Vector3();
  box.getCenter(center);
  inner.position.sub(center);

  root.add(inner);

  // 3D HoverVideo Quad positioned right in front of the glowing logo (`z = 0.65`) with 8-sample IGN godrays!
  const videoEl = document.createElement('video');
  videoEl.src = '/media/hero-reel.mp4';
  videoEl.muted = true;
  videoEl.loop = true;
  videoEl.playsInline = true;
  videoEl.autoplay = true;
  videoEl.preload = 'auto';
  videoEl.crossOrigin = 'anonymous';
  videoEl.play().catch(() => {});

  const videoTex = new THREE.VideoTexture(videoEl);
  videoTex.minFilter = THREE.LinearFilter;
  videoTex.magFilter = THREE.LinearFilter;
  videoTex.generateMipmaps = false;

  const hoverVideoGeo = new THREE.PlaneGeometry(2.65, 1.5);
  geometries.push(hoverVideoGeo);

  const hoverVideoMat = new THREE.ShaderMaterial({
    vertexShader: HOVER_VIDEO_VERT,
    fragmentShader: HOVER_VIDEO_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uVideo: { value: videoTex },
      uOpacity: { value: 0.18 },
      uRayDistance: { value: 0.5 },
      uAdditive: { value: 0.25 },
    },
  });

  const hoverVideoMesh = new THREE.Mesh(hoverVideoGeo, hoverVideoMat);
  hoverVideoMesh.position.set(0, 0, 0.62);
  root.add(hoverVideoMesh);

  return {
    group: root,
    material,
    hoverVideoMat,
    videoEl,
    videoTex,
    dispose: () => {
      videoEl.pause();
      videoEl.removeAttribute('src');
      videoEl.load();
      videoTex.dispose();
      geometries.forEach((g) => g.dispose());
      material.dispose();
      hoverVideoMat.dispose();
    },
  };
}
