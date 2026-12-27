import * as THREE from 'three';
import { createGlowingDeckCodeLogo } from './createGlowingDeckCodeLogo';
import { CurlParticleSystem } from './CurlParticleSystem';
import { PyramidBloomPipeline } from './PyramidBloomPipeline';
import { SKY_FRAG, SKY_VERT, TERRAIN_FRAG, TERRAIN_VERT } from './heroShaders';
import { worldState } from '@/motion/worldState';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Hero 3D WebGL2 Multi-Pass Engine — 1:1 architectural parity with orchestrated.nl:
 * 1. HalfFloat HDR Scene Render Target -> 7-Level Mip-Pyramid Bloom + ACES Filmic Tonemap + Vignette + Dither
 * 2. Official 3D DeckCode Logo with warm HDR linear emission (`[1.0, 0.775, 0.712]`) + asymmetric
 *    hover spring scale (+10%) + 3D `HoverVideoQuad` with 8-sample IGN radial godrays (`_RayDistance = 0.5`)
 * 3. Real 3D Curl-Noise + Velocity Inertia (0.95) + Mouse Vortex + Logo Repulsion + 9x Motion-Trail
 *    Bokeh Particles (9,216 points!) + Real-Time 256x256 `ParticleLightMap` illuminating the rocks below
 * 4. Exact Scroll Camera Choreography (`SceneAnimation` 6.88s -> 8.72s):
 *    Camera arcs upward & backward and PITCHES +90° STRAIGHT DOWN onto the 3D rocky terrain floor,
 *    sending the moon & 3D logo naturally off the top edge while the 3D rocky floor fills the screen
 *    and seamlessly hands off (`smoothstep(0.85, 1.0, p)`) into GroundRaymarchEngine's 60°->0° tilt!
 */
export class HeroSceneEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sceneRT: THREE.WebGLRenderTarget;

  private bloomPipeline: PyramidBloomPipeline;
  private particles: CurlParticleSystem;
  private logoObj: ReturnType<typeof createGlowingDeckCodeLogo>;

  private skyMat: THREE.ShaderMaterial;
  private terrainMat: THREE.ShaderMaterial;
  private textures: THREE.Texture[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  private rafId = 0;
  private startTime = performance.now();
  private prevTime = performance.now();
  private introReleaseMs = 0;
  private disposed = false;

  // Smoothed kinetic states matching orchestrated.nl's spring inertia
  private mouseSmoothed = new THREE.Vector2(0.5, 0.5);
  private gyroSmoothed = new THREE.Vector2(0, 0);
  private activeMoonDir = new THREE.Vector3(-0.46, 0.38, -0.80).normalize();
  private mouseAttractor = new THREE.Vector3(0, 0.5, -0.5);
  private raycaster = new THREE.Raycaster();
  private ndcVec = new THREE.Vector2();
  private hoverX = 0;
  private hoverY = 0;
  private rushPhase = 0;
  private blurVal = 0;
  private creditsLift = 0;
  private introScale = 0.28;
  private transitionSmoothed = 0;

  private onTexturesProgress?: (ratio: number) => void;

  constructor(canvas: HTMLCanvasElement, onProgress?: (ratio: number) => void) {
    this.onTexturesProgress = onProgress;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const isMobile = width < 768;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // Final pass handles exact ACES + linearToGamma!

    this.camera = new THREE.PerspectiveCamera(60, width / Math.max(1, height), 0.1, 120);
    this.camera.position.set(0, -0.35, 6.4);
    this.camera.lookAt(0, 0.35, -0.9);

    this.scene = new THREE.Scene();

    const rtType = this.renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.sceneRT = new THREE.WebGLRenderTarget(Math.floor(width * dpr), Math.floor(height * dpr), {
      type: rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
    });

    this.bloomPipeline = new PyramidBloomPipeline(this.renderer, width, height);
    this.particles = new CurlParticleSystem(this.renderer, isMobile);
    this.scene.add(this.particles.points);

    const resTag = isMobile ? '1k' : '2k';
    const loader = new THREE.TextureLoader();
    let loaded = 0;
    const totalTex = 4;
    const bumpLoad = () => {
      loaded++;
      this.onTexturesProgress?.(loaded / totalTex);
    };

    const loadTex = (url: string, repeat = true) => {
      const tex = loader.load(url, bumpLoad, undefined, bumpLoad);
      if (repeat) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
      }
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      this.textures.push(tex);
      return tex;
    };

    const colTex = loadTex(`/assets/webgl/rocks_col_${resTag}.webp`, true);
    const roughTex = loadTex(`/assets/webgl/rocks_rough_${resTag}.webp`, true);
    const heightTex = loadTex(`/assets/webgl/rocks_height_${resTag}.webp`, true);
    const lightMapTex = loadTex('/assets/webgl/lightMap_hero.webp', false);

    // Exact linear nocturnal steel-blue sky color: [0.502, 0.757, 1.0]^2 * scale
    const skyLinear = new THREE.Color(0.088, 0.215, 0.395);
    const moonDir = new THREE.Vector3(-0.46, 0.38, -0.80).normalize();
    const warmLightLinear = new THREE.Color('#ffbd9e').convertSRGBToLinear();

    // 1. Sky Dome
    const skyGeo = new THREE.SphereGeometry(54, 32, 24);
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSkyColor: { value: skyLinear },
        uMoonDir: { value: moonDir },
        uSkyBright: { value: 1.0 },
        uCreditsDim: { value: 0.0 },
      },
    });
    this.scene.add(new THREE.Mesh(skyGeo, this.skyMat));
    this.geometries.push(skyGeo);
    this.materials.push(this.skyMat);

    // 2. 3D Rocky Canyon Terrain (256x256 desktop / 128x128 mobile)
    const segs = isMobile ? 128 : 256;
    const terrainGeo = new THREE.PlaneGeometry(24, 24, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    this.terrainMat = new THREE.ShaderMaterial({
      vertexShader: TERRAIN_VERT,
      fragmentShader: TERRAIN_FRAG,
      uniforms: {
        uAlbedoMap: { value: colTex },
        uRoughMap: { value: roughTex },
        uHeightMap: { value: heightTex },
        uLightMap: { value: lightMapTex },
        uParticleLightMap: { value: this.particles.lightMapRT.texture },
        uSkyColor: { value: skyLinear },
        uMoonDir: { value: moonDir },
        uLogoPos: { value: new THREE.Vector3(0, 0.55, -0.9) },
        uMouseLightPos: { value: new THREE.Vector3(0, 0.2, -0.5) },
        uLightColor: { value: warmLightLinear },
        uScrollOffset: { value: 0 },
        uFloorDrop: { value: 0 },
        uValleyDepth: { value: 0.42 },
        uHeightAmp: { value: 0.28 },
        uTransitionProgress: { value: 0 },
        uWorldBright: { value: 1.0 },
        uFogDensity: { value: 0.032 },
      },
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, this.terrainMat);
    terrainMesh.position.set(0, -1.55, -2.6);
    this.scene.add(terrainMesh);
    this.geometries.push(terrainGeo);
    this.materials.push(this.terrainMat);

    // 3. Official 3D Glowing DeckCode Emblem + 3D HoverVideo Quad (8-sample IGN godrays)
    this.logoObj = createGlowingDeckCodeLogo();
    this.logoObj.group.position.set(0, 0.55, -0.9);
    this.scene.add(this.logoObj.group);

    window.addEventListener('resize', this.handleResize);
    this.rafId = requestAnimationFrame(this.renderLoop);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.sceneRT.setSize(Math.floor(width * dpr), Math.floor(height * dpr));
    this.bloomPipeline.resize(width, height);
    this.particles.resize(height, dpr);
  };

  private renderLoop = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.renderLoop);

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.prevTime) / 1000));
    this.prevTime = now;
    const t = (now - this.startTime) / 1000;

    if (worldState.preloaderDone && this.introReleaseMs === 0) {
      this.introReleaseMs = now;
    }

    const overlayNeedsHero = worldState.overlay === 'credits' || worldState.overlay === 'showreel';
    const rawProgress = overlayNeedsHero ? 0 : Math.max(0, Math.min(1, worldState.heroProgress));
    this.transitionSmoothed += (rawProgress - this.transitionSmoothed) * Math.min(1, dt * 11.0);
    const p = this.transitionSmoothed;

    // Smooth alpha cross-dissolve directly over the already-lit GroundRaymarchEngine (zero dip-to-black!)
    const veilAlpha = smoothstep(0.48, 0.92, p);
    const heroCanvasAlpha = overlayNeedsHero ? 1 : 1 - veilAlpha;

    if (heroCanvasAlpha <= 0.002 && !overlayNeedsHero) {
      this.renderer.setRenderTarget(null);
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.clear();
      return;
    }

    // Smooth frame-rate-independent gyroscope / mobile fallback tracking
    // Gentle ambient sway runs immediately on mobile before gyro permission is granted
    const isCoarseViewport = !worldState.pointerFine;
    const useGyro = worldState.gyroActive;
    const idleSwayX = isCoarseViewport ? Math.sin(t * 0.48) * 0.16 : 0;
    const idleSwayY = isCoarseViewport ? Math.cos(t * 0.36) * 0.1 : 0;
    const targetGx = useGyro
      ? worldState.gyroX
      : isCoarseViewport
        ? Math.max(-1, Math.min(1, worldState.touchFallbackX * 0.55 + idleSwayX))
        : 0;
    const targetGy = useGyro
      ? worldState.gyroY
      : isCoarseViewport
        ? Math.max(-1, Math.min(1, worldState.touchFallbackY * 0.55 + idleSwayY))
        : 0;
    const gyroAlpha = 1 - Math.exp(-7.5 * dt);
    this.gyroSmoothed.x += (targetGx - this.gyroSmoothed.x) * gyroAlpha;
    this.gyroSmoothed.y += (targetGy - this.gyroSmoothed.y) * gyroAlpha;
    const gx = this.gyroSmoothed.x;
    const gy = this.gyroSmoothed.y;

    // Smooth frame-rate-independent mouse tracking (or gyro/mobile fallback mapping for 3D raycaster)
    const mouseAlpha = 1 - Math.exp(-8.0 * dt);
    const hasMobileTilt = useGyro || (isCoarseViewport && (Math.abs(gx) > 0.002 || Math.abs(gy) > 0.002));
    const targetNx = hasMobileTilt ? Math.max(0.06, Math.min(0.94, 0.5 + gx * 0.44)) : worldState.cursorNx;
    const targetNy = hasMobileTilt ? Math.max(0.08, Math.min(0.92, 0.5 + gy * 0.40)) : worldState.cursorNy;
    this.mouseSmoothed.x += (targetNx - this.mouseSmoothed.x) * mouseAlpha;
    this.mouseSmoothed.y += (targetNy - this.mouseSmoothed.y) * mouseAlpha;

    const hoverTarget = worldState.logoHovered && p < 0.45 && !overlayNeedsHero ? 1 : 0;
    this.hoverX += (hoverTarget - this.hoverX) * Math.min(1, 10 * dt);
    this.hoverY += (hoverTarget - this.hoverY) * Math.min(1, 6 * dt);

    // Exact _Rush particle dispersion timing (`0 -> 1` in 0.9s, `1 -> 0` in 0.35s, squared!)
    const rushTarget = p >= 0.35 && !overlayNeedsHero ? 1 : 0;
    const rushStep = rushTarget > this.rushPhase ? dt / 0.9 : -dt / 0.35;
    this.rushPhase = Math.max(0, Math.min(1, this.rushPhase + rushStep));
    const rushSq = this.rushPhase * this.rushPhase;

    const targetBlur = worldState.overlay === 'showreel' ? 0.85 : worldState.overlay === 'credits' ? 0.48 : 0;
    this.blurVal += (targetBlur - this.blurVal) * Math.min(1, dt * 5.0);

    const targetCreditsLift = worldState.overlay === 'credits' ? 1 : 0;
    this.creditsLift += (targetCreditsLift - this.creditsLift) * Math.min(1, dt * 4.5);

    const targetIntroScale = worldState.preloaderDone ? 1.0 : 0.3;
    this.introScale += (targetIntroScale - this.introScale) * Math.min(1, dt * 4.0);

    // =========================================================================
    // EXACT 3D INTRO CLIP + 90° TOP-DOWN CAMERA CHOREOGRAPHY
    // Matches Scene.e7a7fc69.json:
    // - Intro (0 -> 1.6s after preloader release): camera pulls back rapidly (z: 3.85 -> 6.15),
    //   3D DeckCode logo flips in from flattened edge-on (scale 0.28 -> 1.0, rotX/rotY spin -> idle),
    //   sky/terrain/particles fade smoothly out of the 1.0 peak bloom burst!
    // - Scroll (p: 0 -> 1): camera arcs up & back and pitches +90° onto rocky floor.
    // =========================================================================
    const introSec = this.introReleaseMs > 0 ? (now - this.introReleaseMs) / 1000 : 0;
    const introT = this.introReleaseMs > 0 ? Math.min(1, introSec / 1.55) : 0;
    // Fast-out exponential curve matching orchestrated.nl's crisp intro camera pullback
    const introEase = 1 - Math.pow(1 - introT, 3.2);
    const flipEase = 1 - Math.pow(1 - Math.min(1, introSec / 1.15), 3.6);
    const introFade = this.introReleaseMs > 0 ? smoothstep(0.0, 1.15, introSec) : 0;

    const camEase = p * p * (3 - 2 * p);
    const damp = 1 - p * 0.85;
    const mouseYaw = (this.mouseSmoothed.x - 0.5) * 0.14 * damp;
    const mousePitch = (this.mouseSmoothed.y - 0.5) * 0.08 * damp;

    // Position pulls back on intro (3.85 -> 6.15), then arcs UP & BACK on scroll (5.25, 9.25)
    const baseCamZ = THREE.MathUtils.lerp(3.85, 6.15, introEase);
    const camX = Math.sin(mouseYaw) * 1.15 + gx * 1.48 * damp;
    const camY = THREE.MathUtils.lerp(-0.22, 5.25, camEase) + this.creditsLift * 0.65 - gy * 0.52 * damp;
    const camZ = THREE.MathUtils.lerp(baseCamZ, 9.25, camEase) + Math.abs(gx) * 0.25 * damp;
    this.camera.position.set(camX, camY, camZ);
    if (hasMobileTilt) {
      this.camera.up.set(gx * 0.045 * damp, 1, 0).normalize();
    } else {
      this.camera.up.set(0, 1, 0);
    }

    // LookAt swings cleanly from horizon/logo (0, 0.45, -0.9) -> straight down onto rocky valley floor (0, -1.65, 8.95)
    const lookX = gx * 0.32 * damp;
    const lookY =
      THREE.MathUtils.lerp(0.45 + this.creditsLift * 0.95, -1.65, camEase) -
      mousePitch * 1.4 -
      gy * 0.45 * damp;
    const lookZ = THREE.MathUtils.lerp(-0.9, 8.95, camEase);
    this.camera.lookAt(lookX, lookY, lookZ);
    this.camera.updateMatrixWorld();

    // Subtle lunar parallax so moonlight & cliff specular shift physically when tilting mobile device
    this.activeMoonDir
      .set(-0.46 + gx * 0.14 * damp, 0.38 - gy * 0.10 * damp, -0.80)
      .normalize();
    this.skyMat.uniforms.uMoonDir.value.copy(this.activeMoonDir);
    this.terrainMat.uniforms.uMoonDir.value.copy(this.activeMoonDir);

    // Compute 3D Mouse Attractor raycast point so particles swirl organically around the cursor!
    this.ndcVec.set(this.mouseSmoothed.x * 2 - 1, -(this.mouseSmoothed.y * 2 - 1));
    this.raycaster.setFromCamera(this.ndcVec, this.camera);
    const rayDepth = THREE.MathUtils.lerp(6.6, 4.6, camEase);
    this.mouseAttractor.copy(this.raycaster.ray.origin).addScaledVector(this.raycaster.ray.direction, rayDepth);

    // Update 3D DeckCode Logo with exact flip-in leap from Scene.json (y: -0.95 -> 0.52, scaleZ: 0.09 -> 1, 3D tilt settle)
    const logoX = -gx * 0.24 * damp;
    const logoLeapY = THREE.MathUtils.lerp(-0.65, 0.52, flipEase) + Math.sin(t * 0.85) * 0.045 * introEase;
    const logoY = logoLeapY + this.creditsLift * 1.38;
    this.logoObj.group.position.set(logoX, logoY, -0.9);
    const introS = THREE.MathUtils.lerp(0.32, 1.0, flipEase);
    const sx = introS * (1 + 0.1 * this.hoverX) * (1 - this.creditsLift * 0.1);
    const sy = introS * (1 + 0.1 * this.hoverY) * (1 - this.creditsLift * 0.1);
    const sz = THREE.MathUtils.lerp(0.09, 1.0, flipEase) * (1 + 0.1 * this.hoverX);
    this.logoObj.group.scale.set(sx, sy, sz);
    const introSpinX = (1 - flipEase) * 1.12;
    const introSpinY = (1 - flipEase) * -0.58;
    this.logoObj.group.rotation.y = (this.mouseSmoothed.x - 0.5) * 0.22 * damp + gx * 0.32 * damp + introSpinY;
    this.logoObj.group.rotation.x = (this.mouseSmoothed.y - 0.5) * 0.12 * damp + gy * 0.22 * damp + introSpinX;

    this.logoObj.material.uniforms.uTime.value = t;
    this.logoObj.material.uniforms.uHover.value = this.hoverX;
    this.logoObj.material.uniforms.uIntensity.value =
      (1.16 * (1 - p * 0.25)) * (0.6 + 0.4 * flipEase);

    // Update 3D HoverVideo Quad (exact orchestrated.nl opacity: 0.16 idle -> 0.68 hover, hidden in Credits/scroll)
    const videoIntroFade = smoothstep(0.55, 1.5, introSec);
    const creditsMute = worldState.overlay === 'credits' ? 0 : 1;
    const hoverVideoOpacity = (0.16 + 0.52 * this.hoverX) * videoIntroFade * (1 - smoothstep(0.05, 0.35, p)) * creditsMute;
    this.logoObj.hoverVideoMat.uniforms.uOpacity.value = hoverVideoOpacity;
    this.logoObj.hoverVideoMat.uniforms.uRayDistance.value = 0.42 + 0.26 * this.hoverX;

    // Update Terrain (_FloorDrop & keep rocks brightly lit through the alpha cross-dissolve into GroundRaymarchEngine)
    const floorDrop = -0.65 * camEase;
    this.terrainMat.uniforms.uScrollOffset.value = p * 0.38;
    this.terrainMat.uniforms.uFloorDrop.value = floorDrop;
    this.terrainMat.uniforms.uTransitionProgress.value = camEase;
    this.terrainMat.uniforms.uWorldBright.value =
      introFade * (1 - smoothstep(0.76, 1.0, p) * 0.18) * (1 - this.creditsLift * 0.38);
    this.terrainMat.uniforms.uLogoPos.value.set(logoX, logoY, -0.9);
    this.terrainMat.uniforms.uMouseLightPos.value.set(this.mouseAttractor.x, -0.5, this.mouseAttractor.z);

    // Update Sky
    this.skyMat.uniforms.uSkyBright.value = introFade * (1 - smoothstep(0.28, 0.88, p));
    this.skyMat.uniforms.uCreditsDim.value = this.creditsLift;

    // Update Curl-Noise + 9x Trail Particles + Real-time ParticleLightMap
    const particleFade = introFade * (1 - smoothstep(0.78, 1.0, p));
    const particleLightFade = introFade * (1 - smoothstep(0.1, 0.55, p));
    this.particles.update(this.renderer, dt, t, {
      mouseAttractor: this.mouseAttractor,
      logoPos: this.logoObj.group.position,
      logoScale: sx,
      cameraPos: this.camera.position,
      rush: rushSq,
      floorDrop,
      fade: particleFade,
      lightFade: particleLightFade,
      gyroTilt: { x: gx, y: gy, vel: worldState.gyroVel },
    });

    // Pass 1: Render Linear HDR 3D Scene into HalfFloat RT
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);

    // Exact orchestrated.nl intro bloom spike: peaks at 1.0 on release, decays quadratically over 0.8s -> 0.52!
    const bloomIntroBoost = introSec < 0.8 ? (1.0 - 0.52) * Math.pow(1 - Math.max(0, introSec) / 0.8, 2) : 0;
    const bloomStrength = (0.52 + bloomIntroBoost + this.hoverX * 0.1) * (1 - p * 0.35);

    // Post floor fade from #0a0a0a ONLY on preloader release (do NOT crush Hero to black on scroll handoff!)
    const introFloor = 1 - smoothstep(0.0, 1.2, introSec);

    // Pass 2: 7-Level Mip-Pyramid Bloom + ACES Filmic Tonemap + Vignette + Floor Clamp + Dither
    this.bloomPipeline.render(this.renderer, this.sceneRT, {
      strength: bloomStrength,
      bloomMix: (0.48 + bloomIntroBoost * 0.45 + this.hoverX * 0.14) * (1 - p * 0.3),
      blurAmount: this.blurVal,
      floor: introFloor * 0.22,
      alpha: heroCanvasAlpha,
      time: t,
    });
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.logoObj.dispose();
    this.particles.dispose();
    this.bloomPipeline.dispose();
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.sceneRT.dispose();
    this.renderer.dispose();
  }
}
