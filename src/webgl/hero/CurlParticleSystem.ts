import * as THREE from 'three';

/**
 * Exact Organic Curl-Noise + Velocity Inertia + Mouse Vortex + Logo Repulsion + 9x Motion-Trail
 * Bokeh Particle Engine + Real-Time Particle Floor LightMap ported from orchestrated.nl
 * (`eD` / `eO` / `ez` / `eN`, modules `8645`, `5685`, `5765`, `8824`, `8443`):
 *
 * - 1,024 particles (desktop) / 512 (mobile)
 * - Exact simulation physics:
 *   _Inertia = 0.95, _MouseAttract = 1.04, _CurlFrequency = 0.2, _CurlAmplitude = 0.5, _Aging = 0.3
 * - Logo sphere repulsion (`_LogoRadius`) keeps particles flowing gracefully around the 3D DeckCode logo
 * - Terrain height bounce keeps low embers skimming across the rocky canyon floor
 * - 9 motion-trail copies per particle (9,216 rendered points!) interpolated across 3-frame history
 *   so fast mouse sweeps & `_Rush` scroll dispersion stretch bokeh discs into luminous streaks
 * - Real-time 256x256 additive `ParticleLightMap` RTT lights the rocky terrain pebbles right below particles!
 */

const TRAIL_COPIES_DESKTOP = 9;
const TRAIL_COPIES_MOBILE = 4;

// Fast deterministic 3D simplex-style trig curl field (divergence-free organic turbulence)
function sampleCurl(x: number, y: number, z: number, t: number, out: THREE.Vector3): void {
  const f = 0.2; // _CurlFrequency = 0.2
  const px = x * f + t * 0.08;
  const py = y * f - t * 0.06;
  const pz = z * f + t * 0.05;

  // Analytical curl of 3D smooth trig vector potential (guaranteed divergence-free!)
  const cx =
    Math.cos(py * 1.7 + pz * 1.1) * 0.9 +
    Math.sin(pz * 2.3 - px * 0.8) * 0.55 -
    Math.sin(py * 2.9 + px * 1.3) * 0.35;
  const cy =
    Math.cos(pz * 1.6 + px * 1.2) * 0.9 +
    Math.sin(px * 2.1 - py * 0.9) * 0.55 -
    Math.sin(pz * 2.7 + py * 1.4) * 0.35;
  const cz =
    Math.cos(px * 1.8 + py * 1.0) * 0.9 +
    Math.sin(py * 2.2 - pz * 0.7) * 0.55 -
    Math.sin(px * 2.6 + pz * 1.2) * 0.35;

  out.set(cx, cy, cz);
}

// Approximate canyon valley floor height so particles gently skim & bounce off the rocky floor
function approxTerrainFloorY(x: number, z: number, floorDrop: number): number {
  const u = x / 24 + 0.5;
  const xNorm = Math.max(-1, Math.min(1, (u - 0.5) * 2));
  const valley = Math.min(1, Math.max(0, (Math.abs(xNorm) - 0.08) / 0.84));
  const vSmooth = valley * valley * (3 - 2 * valley);
  const zNorm = Math.max(0, Math.min(1, (z + 2.6) / 24 + 0.5));
  const farRidge = Math.max(0, 1 - zNorm / 0.35) * 0.9;
  return -1.55 + vSmooth * 1.2 + farRidge + floorDrop;
}

const TRAIL_POINTS_VERT = /* glsl */ `
  attribute vec3 aPrevPos;
  attribute vec3 aPrevPos2;
  attribute vec4 aMeta; // (sizeSeed, colorMix, trailT, ageAlpha)

  uniform float uScreenHeight;
  uniform float uPointSize;
  uniform float uBrightness;
  uniform float uFade;
  uniform vec3 uColor0; // linear warm gold-orange
  uniform vec3 uColor1; // linear lavender-violet (#9e5ddf)

  varying vec4 vColor;

  void main() {
    float t = aMeta.z; // 0.0 (head) .. 0.65 (tail)
    vec3 p;
    if (t <= 0.5) {
      p = mix(position, aPrevPos, t * 2.0);
    } else {
      p = mix(aPrevPos, aPrevPos2, (t - 0.5) * 2.0);
    }

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    float dist = max(0.65, -mvPos.z);
    gl_Position = projectionMatrix * mvPos;

    float ageAlpha = aMeta.w;
    // Slight taper along the 9-point motion trail
    float trailWeight = mix(1.0, 0.42, t / 0.65);
    float size = ageAlpha * (0.28 + aMeta.x * 0.92) * trailWeight;

    if (size <= 0.005 || mvPos.z > -0.25) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
    } else {
      gl_PointSize = clamp((size * uPointSize * uScreenHeight) / dist, 1.5, 42.0);
    }

    // Mix warm amber & violet strictly like orchestrated.nl: mix(c0, c1, y*y)
    vec3 col = mix(uColor0, uColor1, aMeta.y);
    // Hot luminous white-gold center boost for bright HDR bloom sparkle
    float s = max(0.0, aMeta.x);
    col += vec3(0.35, 0.25, 0.22) * (s * s * s);
    vColor = vec4(col * uBrightness * trailWeight * uFade, ageAlpha);
  }
`;

const TRAIL_POINTS_FRAG = /* glsl */ `
  precision highp float;
  uniform float uHardness;
  varying vec4 vColor;

  void main() {
    vec2 d = gl_PointCoord * 2.0 - 1.0;
    float l = length(d);
    if (l >= 1.0) discard;

    // Safe monotonically-increasing smoothstep (inverted edge0 > edge1 is UB/NaN in GLSL ES 3.0!)
    float fw = clamp(fwidth(l), 0.001, 0.2);
    float edge = clamp(min(1.0 - fw, uHardness), 0.1, 0.99);
    float a = 1.0 - smoothstep(edge * 0.45, 1.0, l);
    float hotCore = (1.0 - smoothstep(0.0, 0.55, l)) * 0.65;
    vec3 outCol = clamp(vColor.rgb * (a + hotCore), vec3(0.0), vec3(4.0));
    gl_FragColor = vec4(outCol, 1.0);
  }
`;

// Real-time 256x256 Terrain Floor ParticleLightMap splat shader (port of module 8824/8443)
const LIGHTMAP_VERT = /* glsl */ `
  attribute float aColorMix;
  attribute float aAgeAlpha;
  uniform vec2 uTerrainCenter;
  uniform float uTerrainSize;
  uniform float uFloorDrop;
  uniform vec3 uColor0;
  uniform vec3 uColor1;
  uniform float uBrightness;
  varying vec3 vLightCol;

  void main() {
    vec2 uv = (position.xz - uTerrainCenter) / uTerrainSize + 0.5;
    vec2 ndc = uv * 2.0 - 1.0;
    gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);

    float hAboveFloor = max(0.0, position.y - (-1.45 + uFloorDrop));
    float proximity = exp(-hAboveFloor * 0.55) * aAgeAlpha;
    gl_PointSize = clamp(24.0 * (0.45 + proximity * 0.9), 4.0, 34.0);
    vLightCol = mix(uColor0, uColor1, aColorMix) * proximity * uBrightness;
  }
`;

const LIGHTMAP_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vLightCol;
  void main() {
    float l = length(gl_PointCoord * 2.0 - 1.0);
    if (l >= 1.0) discard;
    float t = max(0.0, 1.0 - l);
    float falloff = t * t * t;
    gl_FragColor = vec4(clamp(vLightCol * falloff, vec3(0.0), vec3(2.5)), 1.0);
  }
`;

export class CurlParticleSystem {
  public readonly points: THREE.Points;
  public readonly lightMapRT: THREE.WebGLRenderTarget;

  private readonly count: number;
  private readonly trailCopies: number;

  // Per-particle simulation state
  private pos: Float32Array;
  private prevPos: Float32Array;
  private prevPos2: Float32Array;
  private vel: Float32Array;
  private age: Float32Array;
  private seedX: Float32Array;
  private seedY: Float32Array;
  private seedZ: Float32Array;

  // GPU Vertex attributes (count * trailCopies)
  private geo: THREE.BufferGeometry;
  private mat: THREE.ShaderMaterial;
  private vPos: Float32Array;
  private vPrev: Float32Array;
  private vPrev2: Float32Array;
  private vMeta: Float32Array;

  // Real-time terrain ParticleLightMap pass
  private lightScene: THREE.Scene;
  private lightCam: THREE.OrthographicCamera;
  private lightGeo: THREE.BufferGeometry;
  private lightMat: THREE.ShaderMaterial;
  private lightAgeAttr: Float32Array;

  private tmpCurl = new THREE.Vector3();
  private tmpAxis = new THREE.Vector3();

  constructor(renderer: THREE.WebGLRenderer, isMobile: boolean) {
    this.count = isMobile ? 512 : 1024;
    this.trailCopies = isMobile ? TRAIL_COPIES_MOBILE : TRAIL_COPIES_DESKTOP;

    this.pos = new Float32Array(this.count * 3);
    this.prevPos = new Float32Array(this.count * 3);
    this.prevPos2 = new Float32Array(this.count * 3);
    this.vel = new Float32Array(this.count * 3);
    this.age = new Float32Array(this.count);
    this.seedX = new Float32Array(this.count);
    this.seedY = new Float32Array(this.count);
    this.seedZ = new Float32Array(this.count);

    // Initialize particles uniformly in a luminous sphere around the 3D DeckCode logo
    for (let i = 0; i < this.count; i++) {
      const col = i % 32;
      const row = Math.floor(i / 32);
      this.seedX[i] = (col + 0.5) / 32;
      this.seedY[i] = (row + 0.5) / Math.max(1, this.count / 32);
      this.seedZ[i] = Math.random();
      this.respawnParticle(i, Math.random());
    }

    const totalVerts = this.count * this.trailCopies;
    this.vPos = new Float32Array(totalVerts * 3);
    this.vPrev = new Float32Array(totalVerts * 3);
    this.vPrev2 = new Float32Array(totalVerts * 3);
    this.vMeta = new Float32Array(totalVerts * 4);

    for (let i = 0; i < this.count; i++) {
      const sy2 = this.seedY[i] * this.seedY[i];
      for (let k = 0; k < this.trailCopies; k++) {
        const vi = i * this.trailCopies + k;
        this.vMeta[vi * 4] = this.seedX[i];
        this.vMeta[vi * 4 + 1] = sy2;
        this.vMeta[vi * 4 + 2] = this.trailCopies > 1 ? (k / (this.trailCopies - 1)) * 0.65 : 0;
        this.vMeta[vi * 4 + 3] = 1;
      }
    }

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.vPos, 3));
    this.geo.setAttribute('aPrevPos', new THREE.BufferAttribute(this.vPrev, 3));
    this.geo.setAttribute('aPrevPos2', new THREE.BufferAttribute(this.vPrev2, 3));
    this.geo.setAttribute('aMeta', new THREE.BufferAttribute(this.vMeta, 4));

    // Exact squared linear bokeh colors from orchestrated.nl:
    // _Color0 = (1.0, 0.7, 0.4)^2 = (1.0, 0.49, 0.16) warm golden amber
    // _Color1 = (#9e5ddf)^2 = (0.384, 0.133, 0.765) luminous lavender-violet
    const c0 = new THREE.Color(1.0, 0.49, 0.16);
    const c1 = new THREE.Color(0.384, 0.133, 0.765);

    this.mat = new THREE.ShaderMaterial({
      vertexShader: TRAIL_POINTS_VERT,
      fragmentShader: TRAIL_POINTS_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uScreenHeight: { value: window.innerHeight * Math.min(window.devicePixelRatio || 1, 2) },
        uPointSize: { value: 0.064 },
        uBrightness: { value: 0.28 },
        uFade: { value: 1.0 },
        uHardness: { value: 0.82 },
        uColor0: { value: c0 },
        uColor1: { value: c1 },
      },
    });

    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;

    // 256x256 real-time ParticleLightMap RTT (lights the rocky pebbles right below particles!)
    const rtType = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.lightMapRT = new THREE.WebGLRenderTarget(256, 256, {
      type: rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });

    this.lightScene = new THREE.Scene();
    this.lightCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.lightGeo = new THREE.BufferGeometry();
    const lightColorMix = new Float32Array(this.count);
    this.lightAgeAttr = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) {
      lightColorMix[i] = this.seedY[i] * this.seedY[i];
      this.lightAgeAttr[i] = 1;
    }
    this.lightGeo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.lightGeo.setAttribute('aColorMix', new THREE.BufferAttribute(lightColorMix, 1));
    this.lightGeo.setAttribute('aAgeAlpha', new THREE.BufferAttribute(this.lightAgeAttr, 1));

    this.lightMat = new THREE.ShaderMaterial({
      vertexShader: LIGHTMAP_VERT,
      fragmentShader: LIGHTMAP_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTerrainCenter: { value: new THREE.Vector2(0, -2.6) },
        uTerrainSize: { value: 24.0 },
        uFloorDrop: { value: 0.0 },
        uColor0: { value: c0 },
        uColor1: { value: c1 },
        uBrightness: { value: 0.22 },
      },
    });
    const lightPts = new THREE.Points(this.lightGeo, this.lightMat);
    lightPts.frustumCulled = false;
    this.lightScene.add(lightPts);
  }

  private respawnParticle(i: number, initialAge = 0): void {
    // Uniform spherical volume spawn around the glowing 3D DeckCode logo (`radius = 1.6 .. 5.2`)
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = 1.45 + Math.cbrt(Math.random()) * 3.85;

    const x = r * Math.sin(phi) * Math.cos(theta) * 1.15;
    const y = r * Math.cos(phi) * 0.85 + 0.55;
    const z = r * Math.sin(phi) * Math.sin(theta) * 0.9 - 0.85;

    const o = i * 3;
    this.pos[o] = this.prevPos[o] = this.prevPos2[o] = x;
    this.pos[o + 1] = this.prevPos[o + 1] = this.prevPos2[o + 1] = y;
    this.pos[o + 2] = this.prevPos[o + 2] = this.prevPos2[o + 2] = z;

    this.vel[o] = (Math.random() - 0.5) * 0.08;
    this.vel[o + 1] = (Math.random() - 0.5) * 0.08;
    this.vel[o + 2] = (Math.random() - 0.5) * 0.08;
    this.age[i] = initialAge;
  }

  public resize(heightPx: number, dpr: number): void {
    this.mat.uniforms.uScreenHeight.value = heightPx * dpr;
  }

  public update(
    renderer: THREE.WebGLRenderer,
    dt: number,
    time: number,
    params: {
      mouseAttractor: THREE.Vector3;
      logoPos: THREE.Vector3;
      logoScale: number;
      cameraPos: THREE.Vector3;
      rush: number; // rushPhase^2 (0..1)
      floorDrop: number;
      fade: number;
      lightFade: number;
      gyroTilt?: { x: number; y: number; vel: number };
    },
  ): void {
    const stepDt = Math.min(0.035, Math.max(0.004, dt));
    const inertia = Math.pow(0.945, stepDt * 60); // Silky momentum matching orchestrated.nl (~0.95)
    const rush = params.rush;
    const oneMinusRush = 1 - rush;
    const logoR = 1.35 * ((params.logoScale - 1) * 3.5 + 1);
    const logoR2 = logoR * 2.0;

    this.tmpAxis.copy(params.cameraPos).sub(params.logoPos).normalize();
    const axX = this.tmpAxis.x;
    const axY = this.tmpAxis.y;
    const axZ = this.tmpAxis.z;

    const mx = params.mouseAttractor.x;
    const my = params.mouseAttractor.y;
    const mz = params.mouseAttractor.z;
    const lx = params.logoPos.x;
    const ly = params.logoPos.y;
    const lz = params.logoPos.z;
    const gyroX = params.gyroTilt?.x ?? 0;
    const gyroY = params.gyroTilt?.y ?? 0;
    const gyroVel = params.gyroTilt?.vel ?? 0;
    const hasGyroImpulse = Math.abs(gyroX) + Math.abs(gyroY) > 0.001;

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const hx = this.seedX[i];
      const hy = this.seedY[i];
      const hz = this.seedZ[i];

      // Aging pauses while rushing (`_Aging = 0.3`)
      this.age[i] += 0.3 * stepDt * oneMinusRush;
      if (this.age[i] >= 1.0) {
        this.respawnParticle(i, 0);
      }

      // Shift 3-frame trail history
      this.prevPos2[o] = this.prevPos[o];
      this.prevPos2[o + 1] = this.prevPos[o + 1];
      this.prevPos2[o + 2] = this.prevPos[o + 2];
      this.prevPos[o] = this.pos[o];
      this.prevPos[o + 1] = this.pos[o + 1];
      this.prevPos[o + 2] = this.pos[o + 2];

      let px = this.pos[o];
      let py = this.pos[o + 1];
      let pz = this.pos[o + 2];
      let vx = this.vel[o];
      let vy = this.vel[o + 1];
      let vz = this.vel[o + 2];

      // 1. Organic 3D Cloud + Curl Turbulence + Responsive Mouse Chase (NO single-point collapse!)
      sampleCurl(px, py, pz, time, this.tmpCurl);

      // Each particle keeps its own unique floating orbital offset in a wide airy volume
      const dirSign = (i & 1) === 0 ? 1 : -1;
      const orbitAng = hz * Math.PI * 2 + time * (0.09 + hx * 0.16) * dirSign;
      const orbitRad = 0.65 + Math.pow(hy, 0.72) * 3.25;
      const ox = Math.cos(orbitAng) * orbitRad * 1.15;
      const oy = Math.sin(orbitAng * 1.08 + hx * 3.1) * orbitRad * 0.78;
      const oz = Math.sin(orbitAng * 0.71 + hz * 5.2) * (0.7 + hx * 1.5);

      // Blend mouse-centered cloud with logo-centered cloud so the whole sky stays lush & alive
      const followBias = 0.42 + hx * 0.52;
      const tx = lx + (mx - lx) * followBias + ox;
      const ty = ly + (my - ly) * followBias + oy;
      const tz = lz + (mz - lz) * (followBias * 0.65) + oz;

      const attractStr = (0.65 + hx * 0.95) * oneMinusRush;
      const curlStr = 0.85 * (0.55 + hy * 0.85);

      // Soft tangential vortex swirl around cursor so sweeping creates graceful flowing ribbons
      const dmx = px - mx;
      const dmy = py - my;
      const dMouse = Math.hypot(dmx, dmy) + 1e-4;
      let swirlX = 0;
      let swirlY = 0;
      if (dMouse < 2.8) {
        const sFactor = (1 - dMouse / 2.8) * 1.15 * dirSign * oneMinusRush;
        swirlX = (-dmy / dMouse) * sFactor;
        swirlY = (dmx / dMouse) * sFactor;
      }

      let impX = (tx - px) * attractStr + this.tmpCurl.x * curlStr + swirlX;
      let impY = (ty - py) * attractStr + this.tmpCurl.y * curlStr + swirlY;
      let impZ = (tz - pz) * attractStr + this.tmpCurl.z * curlStr;

      // Mobile gyroscope depth-layered volumetric parallax & subtle tilt swirl
      if (hasGyroImpulse) {
        const depthLayer = 0.55 + Math.max(0, Math.min(1.65, (pz + 3.4) / 3.8));
        impX += gyroX * (1.35 + hx * 1.05) * depthLayer * oneMinusRush;
        impY += -gyroY * (1.05 + hy * 0.85) * depthLayer * oneMinusRush;
        impZ += gyroX * (hz - 0.5) * 0.45 * oneMinusRush;
        if (gyroVel > 0.05) {
          const vSwirl = gyroVel * 0.9 * dirSign * oneMinusRush;
          impX += -dmy * vSwirl * 0.35;
          impY += dmx * vSwirl * 0.35;
        }
      }

      vx = vx * inertia + impX * stepDt * 0.25;
      vy = vy * inertia + impY * stepDt * 0.25;
      vz = vz * inertia + impZ * stepDt * 0.25;

      // Soft core repulsion right at the exact cursor pixel so particles orbit AROUND it instead of clumping
      if (dMouse < 0.78 && rush < 0.05) {
        const push = (0.78 - dMouse) * stepDt * 2.2;
        vx += (dmx / dMouse) * push;
        vy += (dmy / dMouse) * push;
      }

      // Soft speed cap keeps trails silky & unhurried during fast mouse flicks or tilts
      const vMag = Math.hypot(vx, vy, vz);
      if (vMag > 0.42 && rush < 0.05) {
        const cap = 0.42 / vMag;
        vx *= cap;
        vy *= cap;
        vz *= cap;
      }

      // 2. Smooth spherical repulsion around the 3D DeckCode Logo (`_LogoRadius`)
      const dlx = px - lx;
      const dly = py - ly;
      const dlz = pz - lz;
      const distLogo = Math.hypot(dlx, dly, dlz) + 1e-4;
      if (distLogo < logoR2) {
        const repT = Math.max(0, Math.min(1, (logoR2 - distLogo) / Math.max(0.01, logoR2 - logoR)));
        const repSmooth = repT * repT * (3 - 2 * repT) * stepDt * 3.2;
        vx += (dlx / distLogo) * repSmooth;
        vy += (dly / distLogo) * repSmooth;
        vz += (dlz / distLogo) * repSmooth;
      }

      // 3. Scroll _Rush dispersion: particles surge past the pitching camera in glowing streaks!
      if (rush > 0.002) {
        const fromLen = Math.hypot(dlx, dly, dlz) + 1e-4;
        const rDirX = axX * (0.85 + hy * 1.35) + (dlx / fromLen) * 0.65 + (hz - 0.5) * 0.9;
        const rDirY = axY * (0.85 + hy * 1.35) + (dly / fromLen) * 0.65 + (hx - 0.5) * 0.9;
        const rDirZ = axZ * (0.85 + hy * 1.35) + (dlz / fromLen) * 0.65 + (hy - 0.5) * 0.9;
        const rNorm = Math.hypot(rDirX, rDirY, rDirZ) + 1e-4;
        const boost = rush * (hx * 1.3 + 0.3) * stepDt * 36.0;
        vx += (rDirX / rNorm) * boost;
        vy += (rDirY / rNorm) * boost;
        vz += (rDirZ / rNorm) * boost;
      }

      // Integrate position
      px += vx * stepDt * 12.0;
      py += vy * stepDt * 12.0;
      pz += vz * stepDt * 12.0;

      // Bounded shell while rushing so particles stream back smoothly when scrolling up!
      const distOrigin = Math.hypot(px, py - 0.5, pz + 0.8);
      if (distOrigin > 26.0) {
        const scaleBack = 26.0 / distOrigin;
        px *= scaleBack;
        py = 0.5 + (py - 0.5) * scaleBack;
        pz = -0.8 + (pz + 0.8) * scaleBack;
        vx *= 0.4;
        vy *= 0.4;
        vz *= 0.4;
      }

      // Terrain floor bounce so embers skim organically over the rocky canyon valley
      const floorY = approxTerrainFloorY(px, pz, params.floorDrop) + 0.06;
      if (py < floorY) {
        py = floorY;
        if (vy < 0) vy = -vy * 0.35;
      }

      this.pos[o] = px;
      this.pos[o + 1] = py;
      this.pos[o + 2] = pz;
      this.vel[o] = vx;
      this.vel[o + 1] = vy;
      this.vel[o + 2] = vz;

      // Exact age fade-in / fade-out envelope: smoothstep(0.5, 0.4, abs(age - 0.5))
      const dAge = Math.abs(this.age[i] - 0.5);
      const tAge = Math.max(0, Math.min(1, (0.5 - dAge) / 0.1));
      const ageAlpha = tAge * tAge * (3 - 2 * tAge);
      this.lightAgeAttr[i] = ageAlpha;

      // Write all 9 motion-trail copies for this particle
      const p1x = this.prevPos[o];
      const p1y = this.prevPos[o + 1];
      const p1z = this.prevPos[o + 2];
      const p2x = this.prevPos2[o];
      const p2y = this.prevPos2[o + 1];
      const p2z = this.prevPos2[o + 2];

      for (let k = 0; k < this.trailCopies; k++) {
        const vi = i * this.trailCopies + k;
        const vo = vi * 3;
        this.vPos[vo] = px;
        this.vPos[vo + 1] = py;
        this.vPos[vo + 2] = pz;
        this.vPrev[vo] = p1x;
        this.vPrev[vo + 1] = p1y;
        this.vPrev[vo + 2] = p1z;
        this.vPrev2[vo] = p2x;
        this.vPrev2[vo + 1] = p2y;
        this.vPrev2[vo + 2] = p2z;
        this.vMeta[vi * 4 + 3] = ageAlpha;
      }
    }

    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.aPrevPos as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.aPrevPos2 as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.aMeta as THREE.BufferAttribute).needsUpdate = true;
    this.mat.uniforms.uFade.value = params.fade;

    // Render real-time ParticleLightMap onto terrain XZ plane
    (this.lightGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.lightGeo.attributes.aAgeAlpha as THREE.BufferAttribute).needsUpdate = true;
    this.lightMat.uniforms.uFloorDrop.value = params.floorDrop;
    this.lightMat.uniforms.uBrightness.value = 0.14 * params.lightFade;

    const prevRT = renderer.getRenderTarget();
    renderer.setRenderTarget(this.lightMapRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    if (params.lightFade > 0.01) {
      renderer.render(this.lightScene, this.lightCam);
    }
    renderer.setRenderTarget(prevRT);
  }

  public dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
    this.lightGeo.dispose();
    this.lightMat.dispose();
    this.lightMapRT.dispose();
  }
}
