import * as THREE from 'three';

/**
 * Exact 7-Level Mip-Pyramid Bloom + ACES Filmic Tonemapping + Vignette + Triangle Dither
 * ported verbatim from orchestrated.nl (`class e5`, modules `3861`, `7093`, `2025`):
 * - 4-tap rotated box downsample pyramid (`1/2 -> 1/4 -> 1/8 -> 1/16 -> 1/32 -> 1/64 -> 1/128`)
 * - Progressive additive upsample producing a silky 200px+ cinematic warm halo
 * - ACES Filmic Tonemapping (`acesTonemap`) + `linearToGamma` + exact vignette `1 - pow(dot(q,q),2)*4`
 * - Modal blur support + `#0a0a0a` floor clamp + triangle dither (`0.01`)
 */

const BLOOM_VERT = /* glsl */ `
  uniform vec2 uTexelSize;
  uniform float uRotateSample;
  varying vec2 vUv;
  varying vec2 vUv1;
  varying vec2 vUv2;
  varying vec2 vUv3;
  varying vec2 vUv4;

  void main() {
    vUv = uv;
    vUv1 = uv + vec2(-1.0, -1.0) * uTexelSize + vec2(-1.0,  1.0) * uTexelSize * uRotateSample;
    vUv2 = uv + vec2( 1.0, -1.0) * uTexelSize + vec2(-1.0, -1.0) * uTexelSize * uRotateSample;
    vUv3 = uv + vec2(-1.0,  1.0) * uTexelSize + vec2( 1.0,  1.0) * uTexelSize * uRotateSample;
    vUv4 = uv + vec2( 1.0,  1.0) * uTexelSize + vec2( 1.0, -1.0) * uTexelSize * uRotateSample;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BLOOM_FIRST_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform float uThreshold;
  uniform float uStrength;
  varying vec2 vUv1;
  varying vec2 vUv2;
  varying vec2 vUv3;
  varying vec2 vUv4;

  // Guard against NaN / Inf / negative HalfFloat values so black squares can NEVER enter the pyramid
  vec3 sanitizeHdr(vec3 c) {
    float r = (c.r >= 0.0 && c.r < 64.0) ? c.r : 0.0;
    float g = (c.g >= 0.0 && c.g < 64.0) ? c.g : 0.0;
    float b = (c.b >= 0.0 && c.b < 64.0) ? c.b : 0.0;
    return clamp(vec3(r, g, b), vec3(0.0), vec3(12.0));
  }

  vec3 prefilter(vec3 raw) {
    vec3 c = sanitizeHdr(raw);
    float brightness = max(c.r, max(c.g, c.b));
    float contribution = max(0.0, brightness - uThreshold);
    return c * (contribution / max(brightness, 0.0001)) * (uStrength * uStrength);
  }

  void main() {
    vec3 s =
      prefilter(texture2D(uTex, clamp(vUv1, 0.001, 0.999)).rgb) +
      prefilter(texture2D(uTex, clamp(vUv2, 0.001, 0.999)).rgb) +
      prefilter(texture2D(uTex, clamp(vUv3, 0.001, 0.999)).rgb) +
      prefilter(texture2D(uTex, clamp(vUv4, 0.001, 0.999)).rgb);
    gl_FragColor = vec4(sanitizeHdr(s * 0.25), 1.0);
  }
`;

const BLOOM_STEP_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform float uBoost;
  varying vec2 vUv1;
  varying vec2 vUv2;
  varying vec2 vUv3;
  varying vec2 vUv4;

  vec3 sanitizeHdr(vec3 c) {
    float r = (c.r >= 0.0 && c.r < 64.0) ? c.r : 0.0;
    float g = (c.g >= 0.0 && c.g < 64.0) ? c.g : 0.0;
    float b = (c.b >= 0.0 && c.b < 64.0) ? c.b : 0.0;
    return clamp(vec3(r, g, b), vec3(0.0), vec3(16.0));
  }

  void main() {
    vec3 s =
      sanitizeHdr(texture2D(uTex, clamp(vUv1, 0.001, 0.999)).rgb) +
      sanitizeHdr(texture2D(uTex, clamp(vUv2, 0.001, 0.999)).rgb) +
      sanitizeHdr(texture2D(uTex, clamp(vUv3, 0.001, 0.999)).rgb) +
      sanitizeHdr(texture2D(uTex, clamp(vUv4, 0.001, 0.999)).rgb);
    gl_FragColor = vec4(sanitizeHdr(s * 0.25 * (1.0 + uBoost)), 1.0);
  }
`;

const BLOOM_FINAL_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSource;
  uniform sampler2D uBloom;
  uniform vec2 uResolution;
  uniform float uBloomMix;
  uniform float uBlurAmount;
  uniform float uFloor;
  uniform float uAlpha;
  uniform float uNoiseAmount;
  uniform float uTime;

  varying vec2 vUv;
  varying vec2 vUv1;
  varying vec2 vUv2;
  varying vec2 vUv3;
  varying vec2 vUv4;

  vec3 sanitizeHdr(vec3 c) {
    float r = (c.r >= 0.0 && c.r < 64.0) ? c.r : 0.0;
    float g = (c.g >= 0.0 && c.g < 64.0) ? c.g : 0.0;
    float b = (c.b >= 0.0 && c.b < 64.0) ? c.b : 0.0;
    return clamp(vec3(r, g, b), vec3(0.0), vec3(16.0));
  }

  vec3 linearToGamma(vec3 linRGB) {
    return max(1.055 * pow(max(linRGB, vec3(0.0001)), vec3(0.416666667)) - 0.055, vec3(0.0));
  }

  // Exact ACES Filmic Tonemap from orchestrated.nl tonemap.glsl (module 2025)
  vec3 acesTonemap(vec3 color) {
    mat3 m1 = mat3(
      0.59719, 0.07600, 0.02840,
      0.35458, 0.90834, 0.13383,
      0.04823, 0.01566, 0.83777
    );
    mat3 m2 = mat3(
      1.60475, -0.10208, -0.00327,
      -0.53108, 1.10813, -0.07276,
      -0.07367, -0.00605, 1.07602
    );
    vec3 v = m1 * color;
    vec3 a = v * (v + 0.0245786) - 0.000090537;
    vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
    return clamp(m2 * (a / b), 0.0, 1.0);
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float triangleNoise(vec2 p) {
    float r1 = hash12(p + fract(uTime * 13.7) * 97.0);
    float r2 = hash12(p + vec2(17.3, 41.9) + fract(uTime * 23.1) * 83.0);
    return r1 + r2 - 1.0;
  }

  void main() {
    // Modal blur (Credits / Showreel) sampling HDR source via 12-tap golden spiral
    vec3 src;
    if (uBlurAmount > 0.01) {
      vec3 acc = vec3(0.0);
      float rad = uBlurAmount * 11.0;
      for (int i = 0; i < 12; i++) {
        float ang = float(i) * 2.3999632;
        float r = sqrt((float(i) + 0.5) / 12.0) * rad;
        vec2 off = vec2(cos(ang), sin(ang)) * r / max(vec2(1.0), uResolution);
        acc += texture2D(uSource, clamp(vUv + off, 0.001, 0.999)).rgb;
      }
      src = acc / 12.0;
    } else {
      src = texture2D(uSource, vUv).rgb;
    }

    vec3 bloom = (
      sanitizeHdr(texture2D(uBloom, clamp(vUv1, 0.001, 0.999)).rgb) +
      sanitizeHdr(texture2D(uBloom, clamp(vUv2, 0.001, 0.999)).rgb) +
      sanitizeHdr(texture2D(uBloom, clamp(vUv3, 0.001, 0.999)).rgb) +
      sanitizeHdr(texture2D(uBloom, clamp(vUv4, 0.001, 0.999)).rgb)
    ) * 0.25 * uBloomMix;

    vec3 col = sanitizeHdr(src) + bloom;
    col = acesTonemap(col);
    col = linearToGamma(col);

    // Exact orchestrated.nl vignette avoiding pow(0.0, 2.0)
    vec2 q = vUv - 0.5;
    float q2 = dot(q, q);
    float vig = clamp(1.0 - (q2 * q2) * 4.0, 0.32, 1.0);
    col *= vig;

    // Floor clamp toward #0a0a0a during hero transition fade
    vec3 floorCol = vec3(10.0 / 255.0);
    col = max(col, floorCol * max(0.35, uFloor));
    col = mix(col, floorCol, clamp(uFloor * 0.85, 0.0, 1.0));

    // Subtle film dither noise (_NoiseAmount = 0.01)
    col += triangleNoise(gl_FragCoord.xy) * uNoiseAmount;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), uAlpha);
  }
`;

export class PyramidBloomPipeline {
  private levels: THREE.WebGLRenderTarget[] = [];
  private quadScene: THREE.Scene;
  private quadCam: THREE.OrthographicCamera;
  private quadGeo: THREE.PlaneGeometry;
  private quadMesh: THREE.Mesh;

  private firstMat: THREE.ShaderMaterial;
  private downMat: THREE.ShaderMaterial;
  private upMat: THREE.ShaderMaterial;
  private finalMat: THREE.ShaderMaterial;

  private rtType: THREE.TextureDataType;

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.rtType = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;

    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    this.firstMat = new THREE.ShaderMaterial({
      vertexShader: BLOOM_VERT,
      fragmentShader: BLOOM_FIRST_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTex: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 640, 1 / 360) },
        uRotateSample: { value: 0.0 },
        uThreshold: { value: 0.12 },
        uStrength: { value: 0.88 },
      },
    });

    this.downMat = new THREE.ShaderMaterial({
      vertexShader: BLOOM_VERT,
      fragmentShader: BLOOM_STEP_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTex: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 640, 1 / 360) },
        uRotateSample: { value: 0.0 },
        uBoost: { value: 0.02 },
      },
    });

    // Progressive additive upsample accumulates wide velvety halo across all 6-7 mip scales!
    this.upMat = new THREE.ShaderMaterial({
      vertexShader: BLOOM_VERT,
      fragmentShader: BLOOM_STEP_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTex: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 640, 1 / 360) },
        uRotateSample: { value: 0.0 },
        uBoost: { value: 0.0 },
      },
    });

    this.finalMat = new THREE.ShaderMaterial({
      vertexShader: BLOOM_VERT,
      fragmentShader: BLOOM_FINAL_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uSource: { value: null },
        uBloom: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 640, 1 / 360) },
        uRotateSample: { value: 0.0 },
        uResolution: { value: new THREE.Vector2(width, height) },
        uBloomMix: { value: 0.62 },
        uBlurAmount: { value: 0.0 },
        uFloor: { value: 0.0 },
        uAlpha: { value: 1.0 },
        uNoiseAmount: { value: 0.01 },
        uTime: { value: 0.0 },
      },
    });

    this.quadMesh = new THREE.Mesh(this.quadGeo, this.finalMat);
    this.quadScene.add(this.quadMesh);

    this.resize(width, height);
  }

  public resize(width: number, height: number): void {
    this.levels.forEach((rt) => rt.dispose());
    this.levels = [];

    const maxPasses = Math.max(
      3,
      Math.min(7, Math.floor(Math.log2(Math.max(16, Math.min(width, height) * 0.5)))),
    );

    let w = Math.max(2, Math.floor(width * 0.5));
    let h = Math.max(2, Math.floor(height * 0.5));

    for (let i = 0; i < maxPasses; i++) {
      this.levels.push(
        new THREE.WebGLRenderTarget(w, h, {
          type: this.rtType,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthBuffer: false,
          stencilBuffer: false,
        }),
      );
      w = Math.max(2, Math.floor(w * 0.5));
      h = Math.max(2, Math.floor(h * 0.5));
    }

    this.finalMat.uniforms.uResolution.value.set(width, height);
  }

  public render(
    renderer: THREE.WebGLRenderer,
    sourceRT: THREE.WebGLRenderTarget,
    params: {
      strength: number;
      bloomMix: number;
      blurAmount: number;
      floor: number;
      alpha: number;
      time: number;
    },
  ): void {
    const count = this.levels.length;
    if (count === 0) return;

    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;

    // 1. Pass 0: Prefilter HDR source -> Level 0 (half-res)
    this.firstMat.uniforms.uTex.value = sourceRT.texture;
    this.firstMat.uniforms.uTexelSize.value.set(1 / sourceRT.width, 1 / sourceRT.height);
    this.firstMat.uniforms.uStrength.value = params.strength;
    this.quadMesh.material = this.firstMat;
    renderer.setRenderTarget(this.levels[0]);
    renderer.clear();
    renderer.render(this.quadScene, this.quadCam);

    // 2. Downsample Pyramid: Level 0 -> Level (count - 1)
    this.quadMesh.material = this.downMat;
    for (let i = 1; i < count; i++) {
      const prev = this.levels[i - 1];
      const curr = this.levels[i];
      this.downMat.uniforms.uTex.value = prev.texture;
      this.downMat.uniforms.uTexelSize.value.set(1 / prev.width, 1 / prev.height);
      renderer.setRenderTarget(curr);
      renderer.clear();
      renderer.render(this.quadScene, this.quadCam);
    }

    // 3. Progressive Additive Upsample: Level (count - 1) -> Level 0
    this.quadMesh.material = this.upMat;
    for (let i = count - 1; i >= 1; i--) {
      const small = this.levels[i];
      const large = this.levels[i - 1];
      this.upMat.uniforms.uTex.value = small.texture;
      this.upMat.uniforms.uTexelSize.value.set(0.65 / small.width, 0.65 / small.height);
      renderer.setRenderTarget(large);
      // Do NOT clear large — additive blend accumulates all mip octaves!
      renderer.render(this.quadScene, this.quadCam);
    }

    // Detach previous mip texture before final composite to guarantee zero WebGL feedback warnings
    this.upMat.uniforms.uTex.value = null;

    // 4. Final Composite -> Screen (ACES Filmic + Gamma + Vignette + Floor Clamp + Dither)
    const topBloom = this.levels[0];
    this.finalMat.uniforms.uSource.value = sourceRT.texture;
    this.finalMat.uniforms.uBloom.value = topBloom.texture;
    this.finalMat.uniforms.uTexelSize.value.set(0.5 / topBloom.width, 0.5 / topBloom.height);
    this.finalMat.uniforms.uBloomMix.value = params.bloomMix;
    this.finalMat.uniforms.uBlurAmount.value = params.blurAmount;
    this.finalMat.uniforms.uFloor.value = params.floor;
    this.finalMat.uniforms.uAlpha.value = params.alpha;
    this.finalMat.uniforms.uTime.value = params.time;

    this.quadMesh.material = this.finalMat;
    renderer.setRenderTarget(null);
    // Reset clear alpha to 0 (sceneRT pass sets clearAlpha=1) so premultiplied alpha cross-dissolve reveals GroundRaymarchEngine!
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(this.quadScene, this.quadCam);

    renderer.autoClear = prevAutoClear;
  }

  public dispose(): void {
    this.levels.forEach((rt) => rt.dispose());
    this.quadGeo.dispose();
    this.firstMat.dispose();
    this.downMat.dispose();
    this.upMat.dispose();
    this.finalMat.dispose();
  }
}
