import * as THREE from 'three';
import { GROUND_FRAG, GROUND_VERT } from './ground.glsl';
import { worldState } from '@/motion/worldState';

export interface GroundEngineOptions {
  alwaysVisible?: boolean;
  presenceLevel?: number;
  ambientMotion?: boolean;
}

/**
 * Fullscreen Fixed WebGL2 Parallax Raymarching Ground Engine (`GroundCanvas`)
 * replicating orchestrated.nl's cursor-lit dark moonlit rocky relief behind Manifesto,
 * Collaborations, Selected Work, utility routes (/ferramentas/*), and surrounding the opened Case Modal.
 */
export class GroundRaymarchEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private material: THREE.ShaderMaterial;
  private geometry: THREE.PlaneGeometry;
  private textures: THREE.Texture[] = [];
  private readonly alwaysVisible: boolean;
  private readonly presenceLevel: number;
  private readonly ambientMotion: boolean;
  private readonly reducedMotion: boolean;

  private rafId = 0;
  private prevTime = performance.now();
  private elapsed = 0;
  private disposed = false;

  // Smoothed lantern, gyro & presence states
  private lightX = 0.62;
  private lightY = 0.52;
  private gyroX = 0;
  private gyroY = 0;
  private lightMotion = 0;
  private presence = 0;
  private caseTint = 0;

  constructor(canvas: HTMLCanvasElement, options: GroundEngineOptions = {}) {
    this.alwaysVisible = Boolean(options.alwaysVisible);
    this.presenceLevel = options.presenceLevel ?? 0.72;
    this.ambientMotion = Boolean(options.ambientMotion);
    this.reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.presence = this.alwaysVisible ? this.presenceLevel : 0;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const isCoarse = !window.matchMedia('(pointer: fine)').matches || width < 768;
    const dpr = isCoarse ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const loader = new THREE.TextureLoader();
    const resTag = isCoarse ? '1k' : '2k';
    const loadWrap = (url: string) => {
      const tex = loader.load(url);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      this.textures.push(tex);
      return tex;
    };

    const albedoTex = loadWrap(`/assets/webgl/rocks_col_${resTag}.webp`);
    const roughTex = loadWrap(`/assets/webgl/rocks_rough_${resTag}.webp`);
    const heightTex = loadWrap(`/assets/webgl/rocks_height_${resTag}.webp`);

    this.geometry = new THREE.PlaneGeometry(2, 2);
    this.material = new THREE.ShaderMaterial({
      vertexShader: GROUND_VERT,
      fragmentShader: GROUND_FRAG,
      uniforms: {
        uAlbedo: { value: albedoTex },
        uRough: { value: roughTex },
        uHeight: { value: heightTex },
        uResolution: { value: new THREE.Vector2(width, height) },
        uOffset: { value: new THREE.Vector2(0.37, 0) },
        uLight: { value: new THREE.Vector2(0.62, 0.48) },
        uGyro: { value: new THREE.Vector2(0, 0) },
        // Exact orchestrated.nl tE / tI uniform values + perspective pullback tilt
        uTile: { value: 1.2 },
        uTilt: { value: (60 * Math.PI) / 180 },
        uDepth: { value: 0.025 },
        uBump: { value: 19.0 },
        uShadow: { value: 0.19 },
        uShadowK: { value: 6.5 },
        uEye: { value: 0.25 },
        uLightHeight: { value: 0.1167 },
        uLightRadius: { value: 0.24 },
        uLightIntensity: { value: 2.8 },
        // Warm peach lantern #ffcbc7 linearized
        uLightColor: { value: new THREE.Color('#ffcbc7') },
        // Exact nocturnal moonlit steel-blue linear tint tj
        uSky: { value: new THREE.Vector3(0.045369, 0.164025, 0.342225) },
        uAmbient: { value: 1.54 },
        uExposure: { value: 0.72 },
        uSpecular: { value: 0.45 },
        uPresence: { value: 0 },
        uTint: { value: new THREE.Vector4(59 / 255, 69 / 255, 90 / 255, 0) },
        uSteps: { value: isCoarse ? 8 : 20 },
        uTime: { value: 0 },
        uAmbientWave: { value: this.ambientMotion && !this.reducedMotion ? 1 : 0 },
      },
    });

    this.scene.add(new THREE.Mesh(this.geometry, this.material));
    window.addEventListener('resize', this.handleResize);
    this.rafId = requestAnimationFrame(this.loop);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isCoarse = !window.matchMedia('(pointer: fine)').matches || w < 768;
    const dpr = isCoarse ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.material.uniforms.uResolution.value.set(w, h);
    this.material.uniforms.uSteps.value = isCoarse ? 8 : 20;
  };

  private loop = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.prevTime) / 1000));
    this.prevTime = now;
    this.elapsed += dt;

    const vh = Math.max(1, window.innerHeight);
    const isCoarse = !worldState.pointerFine;

    // Smooth gyroscope (or subtle mobile touch + breathing fallback when sensor is unavailable/inactive)
    const targetGx = worldState.gyroActive
      ? worldState.gyroX
      : isCoarse
        ? Math.max(-1, Math.min(1, worldState.touchFallbackX * 0.65 + Math.sin(this.elapsed * 0.45) * 0.12))
        : 0;
    const targetGy = worldState.gyroActive
      ? worldState.gyroY
      : isCoarse
        ? Math.max(-1, Math.min(1, worldState.touchFallbackY * 0.65 + Math.cos(this.elapsed * 0.35) * 0.09))
        : 0;
    const gyroAlpha = 1 - Math.exp(-7.5 * dt);
    this.gyroX += (targetGx - this.gyroX) * gyroAlpha;
    this.gyroY += (targetGy - this.gyroY) * gyroAlpha;

    let targetPresence: number;
    let zoomScale: number;
    let tiltRad: number;
    let driftCurve: number;
    let lightInSmooth: number;

    if (this.alwaysVisible) {
      const c = window.scrollY / vh;
      targetPresence = this.presenceLevel;
      zoomScale = 1.25 / 1.2;
      tiltRad = 0;
      driftCurve = 0.28 * c;
      lightInSmooth = 1;
    } else {
      // Early warm-up so GroundRaymarchEngine is ALREADY visible & illuminated before Hero cross-dissolves!
      const c = worldState.scrollY / vh;
      const veilAlpha = Math.max(0, Math.min(1, (worldState.heroProgress - 0.28) / 0.44));
      const smoothVeil = veilAlpha * veilAlpha * (3 - 2 * veilAlpha);
      const nearFooterFade = worldState.scrollProgress > 0.88 ? 1 - (worldState.scrollProgress - 0.88) / 0.12 : 1;
      targetPresence = worldState.caseOpen ? 0.92 : smoothVeil * Math.max(0.5, nearFooterFade);

      const pbT = Math.max(0, Math.min(1, (c - 0.42) / 1.15));
      const pbEase = 1 - Math.pow(1 - pbT, 3); // cubic ease-out
      zoomScale = 1.8 + (1.0 - 1.8) * pbEase; // 1.8 -> 1.0
      tiltRad = (60 * (1 - pbEase) * Math.PI) / 180; // 60° angled -> 0° flat top-down!

      // Smooth decelerating drift continuing the Hero camera's forward pitch motion
      driftCurve = 0.36 * (c + (1 - Math.pow(1 - pbT, 4)) * 0.42);

      // Early illumination ramp so moonlit blue & warm peach cursor lantern greet the handoff seamlessly
      const lightIn = Math.max(0, Math.min(1, (c - 0.25) / 0.65));
      lightInSmooth = lightIn * lightIn * (3 - 2 * lightIn);
    }

    this.presence += (targetPresence - this.presence) * Math.min(1, dt * 8.5);

    const ambientOn = this.ambientMotion && !this.reducedMotion;
    const pointerIdle = !worldState.pointerInside || now - worldState.lastPointerMoveMs > 2400;

    // Smooth cursor lantern OR mobile gyroscope light follow OR autonomous ambient Lissajous sweep
    const useGyroLight = worldState.gyroActive || isCoarse;
    let targetLx: number;
    let targetLy: number;
    if (useGyroLight) {
      const autoOrbitX = ambientOn ? Math.sin(this.elapsed * 0.36) * 0.14 : 0;
      const autoOrbitY = ambientOn ? Math.cos(this.elapsed * 0.28) * 0.12 : 0;
      targetLx = Math.max(0.08, Math.min(0.92, 0.5 + this.gyroX * 0.44 + autoOrbitX));
      targetLy = Math.max(0.1, Math.min(0.9, 0.5 - this.gyroY * 0.42 + autoOrbitY));
    } else if (ambientOn && pointerIdle) {
      targetLx = 0.52 + Math.sin(this.elapsed * 0.34) * 0.26;
      targetLy = 0.48 + Math.sin(this.elapsed * 0.52) * 0.19;
    } else if (worldState.pointerInside) {
      targetLx = worldState.cursorNx;
      targetLy = 1.0 - worldState.cursorNy;
    } else {
      targetLx = 0.58;
      targetLy = 0.48;
    }
    const dx = targetLx - this.lightX;
    const dy = targetLy - this.lightY;
    this.lightX += dx * Math.min(1, dt * (ambientOn && pointerIdle ? 3.5 : 8.5));
    this.lightY += dy * Math.min(1, dt * (ambientOn && pointerIdle ? 3.5 : 8.5));

    const ambientPulse = ambientOn ? 0.22 + 0.14 * Math.sin(this.elapsed * 0.72) : 0;
    const moveEnergy = Math.min(
      1,
      Math.hypot(dx, dy) * 14 + worldState.cursorSpeed * 0.9 + worldState.gyroVel * 1.15 + ambientPulse,
    );
    this.lightMotion += (moveEnergy - this.lightMotion) * Math.min(1, dt * 5.0);

    const targetTint = worldState.caseOpen ? 0.45 : 0;
    this.caseTint += (targetTint - this.caseTint) * Math.min(1, dt * 5.5);

    const gyroUvX = -this.gyroX * 0.22;
    const gyroUvY = this.gyroY * 0.18;
    const ambientDriftX = ambientOn
      ? this.elapsed * 0.0085 + Math.sin(this.elapsed * 0.18) * 0.028
      : 0;
    const ambientDriftY = ambientOn
      ? -this.elapsed * 0.0065 + Math.cos(this.elapsed * 0.14) * 0.022
      : 0;
    const gyroDepthBoost = worldState.gyroActive || isCoarse ? 0.048 : 0.025;

    this.material.uniforms.uTile.value = 1.2 * zoomScale;
    this.material.uniforms.uTilt.value = worldState.caseOpen ? 0.08 : tiltRad;
    this.material.uniforms.uDepth.value += (gyroDepthBoost - this.material.uniforms.uDepth.value) * Math.min(1, dt * 6);
    this.material.uniforms.uOffset.value.set(
      0.37 + gyroUvX + ambientDriftX,
      -driftCurve / 1.2 + gyroUvY + ambientDriftY,
    );
    this.material.uniforms.uLight.value.set(this.lightX, this.lightY);
    this.material.uniforms.uGyro.value.set(this.gyroX, this.gyroY);
    this.material.uniforms.uTime.value = this.elapsed;
    this.material.uniforms.uAmbientWave.value = ambientOn ? 1 : 0;
    this.material.uniforms.uLightIntensity.value =
      3.2 * (0.68 + 0.68 * this.lightMotion) * Math.max(worldState.caseOpen ? 0.78 : 0.55, lightInSmooth);
    this.material.uniforms.uAmbient.value = 1.54 * Math.max(worldState.caseOpen ? 0.9 : 0.68, lightInSmooth);
    this.material.uniforms.uPresence.value = this.presence;
    this.material.uniforms.uTint.value.w = this.caseTint;

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.geometry.dispose();
    this.material.dispose();
    this.textures.forEach((t) => t.dispose());
    this.renderer.dispose();
  }
}
