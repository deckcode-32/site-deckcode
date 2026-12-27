import * as THREE from 'three';
import { CLOTH_PACK_RANGE, ClothSimulation } from './ClothSimulation';
import { CLOTH_CARD_FRAG, CLOTH_CARD_VERT } from './clothCard.glsl';
import { FrameSyncedVideoPool } from './FrameSyncedVideoPool';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { worldState } from '@/motion/worldState';

export interface GlMediaItemConfig {
  id: string;
  element: HTMLElement;
  posterUrl: string;
  videoDesktop?: string;
  videoMobile?: string;
  showPill?: boolean;
  showCtrl?: boolean;
  isPortrait?: boolean;
  aspect: number;
}

interface InternalGlItem {
  config: GlMediaItemConfig;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  posterTex: THREE.Texture;
  cloth: ClothSimulation | null;
  hoverVal: number;
  pillHoverVal: number;
  ctrlHoverVal: number;
  pointerUv: THREE.Vector2;
  hovered: boolean;
  pillHovered: boolean;
  ctrlHovered: boolean;
  morph: number;
  morphTarget: number;
}

/**
 * Generates a razor-sharp 2x retina CanvasTexture for the in-shader "VER CASE +" pill label.
 */
function createPillLabelTexture(label: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 420;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '500 28px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Tracked uppercase label matching orchestrated.nl's "VIEW CASE +"
    ctx.fillText(label, c.width / 2, c.height / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNeutralClothTexture(): THREE.DataTexture {
  const data = new Uint8Array([128, 128, 128, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Fullscreen WebGL2 Cloth Gallery + Portrait + ItemMorph Engine (`ClothGalleryEngine`):
 * - Syncs every registered DOM anchor (`[data-gl-media]`) to a subdivided 32x20 WebGL mesh
 * - Enforces max 4 simultaneous GPU cloth PDE simulations (retiring idle sims cleanly)
 * - Drives continuous leaf/cloth rustle audio (`worldState.clothIn`) when hovering media
 * - Renders Glass-in-WebGL controls ("VER CASE +" + Play/Pause progress ring) right inside the shader
 * - Supports 4-corner `ItemMorph` expansion into the Case Modal (`uMorph: 0 -> 1`)
 */
export class ClothGalleryEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private sharedGeo: THREE.PlaneGeometry;
  private pillLabelTex: THREE.CanvasTexture;
  private neutralClothTex: THREE.DataTexture;
  private darkPlaceholderTex: THREE.DataTexture;
  private texLoader: THREE.TextureLoader;

  public readonly videoPool: FrameSyncedVideoPool;
  private items = new Map<string, InternalGlItem>();
  private activeCloths: string[] = [];

  private rafId = 0;
  private startTime = performance.now();
  private prevTime = performance.now();
  private disposed = false;
  private morphingId: string | null = null;
  private readonly isModalLayer: boolean;
  private isMobileViewport: boolean;
  private smoothedVel = 0;

  constructor(canvas: HTMLCanvasElement, pillLabel = 'VER CASE  +', isModalLayer = false) {
    this.isModalLayer = isModalLayer;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.isMobileViewport = w < 768 || window.matchMedia?.('(pointer: coarse)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, this.isMobileViewport ? 1.25 : 2);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isMobileViewport,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);

    // 32x20 mesh subdivisions on desktop; lighter 16x10 on mobile for smooth 60fps scroll bow
    this.sharedGeo = new THREE.PlaneGeometry(
      1,
      1,
      this.isMobileViewport ? 16 : 32,
      this.isMobileViewport ? 10 : 20,
    );
    this.pillLabelTex = createPillLabelTexture(pillLabel);
    this.neutralClothTex = createNeutralClothTexture();
    this.darkPlaceholderTex = new THREE.DataTexture(new Uint8Array([14, 14, 16, 255]), 1, 1, THREE.RGBAFormat);
    this.darkPlaceholderTex.needsUpdate = true;
    this.texLoader = new THREE.TextureLoader();
    this.videoPool = new FrameSyncedVideoPool();

    window.addEventListener('resize', this.handleResize);
    this.rafId = requestAnimationFrame(this.loop);
  }

  public registerItem(config: GlMediaItemConfig): void {
    this.unregisterItem(config.id);

    const posterTex = this.texLoader.load(config.posterUrl, (loadedTex) => {
      const it = this.items.get(config.id);
      if (it) it.material.uniforms.uPoster.value = loadedTex;
    });
    posterTex.minFilter = THREE.LinearFilter;
    posterTex.magFilter = THREE.LinearFilter;
    posterTex.colorSpace = THREE.SRGBColorSpace;
    posterTex.generateMipmaps = false;

    const hasVideo = Boolean(config.videoDesktop && config.videoMobile);
    const pooled = hasVideo
      ? this.videoPool.register(config.id, config.videoDesktop!, config.videoMobile!)
      : null;

    const material = new THREE.ShaderMaterial({
      vertexShader: CLOTH_CARD_VERT,
      fragmentShader: CLOTH_CARD_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uCloth: { value: this.neutralClothTex },
        uClothRange: { value: CLOTH_PACK_RANGE },
        uClothActive: { value: 0 },
        uRect: { value: new THREE.Vector4(0, 0, 100, 100) },
        uMorphRect: { value: new THREE.Vector4(24, 24, window.innerWidth - 48, window.innerHeight - 48) },
        uMorph: { value: 0 },
        uViewport: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uScrollVel: { value: 0 },
        uTime: { value: 0 },
        uEntryBand: { value: 0 },
        uIsPortrait: { value: config.isPortrait ? 1 : 0 },
        uFastGlass: { value: this.isMobileViewport ? 1 : 0 },

        uPoster: { value: this.darkPlaceholderTex },
        uVideo: { value: pooled ? pooled.texture : this.darkPlaceholderTex },
        uPillTex: { value: this.pillLabelTex },
        uPosterMix: { value: 0 },
        uHasVideo: { value: hasVideo ? 1 : 0 },
        uOil: { value: 0.58 },
        uClothShade: { value: 1.0 },
        uOpacity: { value: 1.0 },
        uRadius: { value: 4.0 },

        uSize: { value: new THREE.Vector2(600, 340) },
        uPointerUv: { value: new THREE.Vector2(0.5, 0.5) },
        uHover: { value: 0 },

        uShowPill: { value: config.showPill ? 1 : 0 },
        uPillHover: { value: 0 },
        uPillBox: { value: new THREE.Vector4(104, 290, 82, 24) },

        uShowCtrl: { value: config.showCtrl ? 1 : 0 },
        uCtrlHover: { value: 0 },
        uCtrlCircle: { value: new THREE.Vector3(540, 290, 28) },
        uVideoProgress: { value: 0 },
        uIsPaused: { value: 0 },
      },
    });

    const mesh = new THREE.Mesh(this.sharedGeo, material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);

    this.items.set(config.id, {
      config,
      mesh,
      material,
      posterTex,
      cloth: null,
      hoverVal: 0,
      pillHoverVal: 0,
      ctrlHoverVal: 0,
      pointerUv: new THREE.Vector2(0.5, 0.5),
      hovered: false,
      pillHovered: false,
      ctrlHovered: false,
      morph: 0,
      morphTarget: 0,
    });
  }

  public unregisterItem(id: string): void {
    const item = this.items.get(id);
    if (!item) return;
    this.scene.remove(item.mesh);
    item.material.dispose();
    item.posterTex.dispose();
    item.cloth?.dispose();
    this.activeCloths = this.activeCloths.filter((c) => c !== id);
    this.items.delete(id);
  }

  private ensureCloth(item: InternalGlItem): ClothSimulation {
    if (item.cloth) return item.cloth;
    // Enforce exact orchestrated.nl cap: max 4 simultaneous GPU cloth sims
    if (this.activeCloths.length >= 4) {
      const oldestId = this.activeCloths.shift();
      if (oldestId) {
        const oldest = this.items.get(oldestId);
        if (oldest && oldest.cloth) {
          oldest.cloth.dispose();
          oldest.cloth = null;
          oldest.material.uniforms.uCloth.value = this.neutralClothTex;
          oldest.material.uniforms.uClothActive.value = 0;
        }
      }
    }
    const sim = new ClothSimulation(item.config.aspect);
    item.cloth = sim;
    item.material.uniforms.uCloth.value = sim.texture;
    item.material.uniforms.uClothActive.value = 1;
    this.activeCloths.push(item.config.id);
    return sim;
  }

  public onPointerEnter(id: string, u: number, v: number): void {
    const item = this.items.get(id);
    if (!item) return;
    item.hovered = true;
    item.pointerUv.set(u, v);
    const sim = this.ensureCloth(item);
    sim.setPointer(u, v, true);
    audioEngine.triggerClothTouch(worldState.cursorNx, Math.max(0.4, worldState.cursorSpeed));
  }

  public onPointerMove(id: string, u: number, v: number, pillHover: boolean, ctrlHover: boolean): void {
    const item = this.items.get(id);
    if (!item) return;
    item.hovered = true;
    item.pillHovered = pillHover;
    item.ctrlHovered = ctrlHover;
    item.pointerUv.set(u, v);
    const sim = this.ensureCloth(item);
    sim.setPointer(u, v, true);
  }

  public onPointerLeave(id: string): void {
    const item = this.items.get(id);
    if (!item) return;
    item.hovered = false;
    item.pillHovered = false;
    item.ctrlHovered = false;
    item.cloth?.setPointer(item.pointerUv.x, item.pointerUv.y, false);
  }

  public triggerTap(id: string, u: number, v: number): void {
    const item = this.items.get(id);
    if (!item) return;
    const sim = this.ensureCloth(item);
    sim.applyTap(u, v, 1.0);
    audioEngine.triggerClothTouch(worldState.cursorNx, 0.72);
  }

  public startMorphOpen(id: string): void {
    this.morphingId = id;
    const item = this.items.get(id);
    if (item) {
      item.morphTarget = 1;
      item.mesh.renderOrder = 100;
    }
  }

  public finishMorphClose(): void {
    if (!this.morphingId) return;
    const item = this.items.get(this.morphingId);
    if (item) {
      item.morphTarget = 0;
      item.mesh.renderOrder = 0;
    }
    this.morphingId = null;
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.isMobileViewport = w < 768 || window.matchMedia?.('(pointer: coarse)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, this.isMobileViewport ? 1.25 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.items.forEach((item) => {
      item.material.uniforms.uFastGlass.value = this.isMobileViewport ? 1 : 0;
    });
  };

  private loop = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.prevTime) / 1000));
    this.prevTime = now;
    const t = (now - this.startTime) / 1000;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const inset = Math.round(Math.min(48, Math.max(12, 0.03 * vw)));
    const modalRadius = vw >= 768 ? 16 : 12;

    // Normalize Lenis scroll velocity (`velocityFull: 3200`) and smooth further on mobile
    const rawNormVel = Math.max(-1, Math.min(1, worldState.smoothScrollVel / 2200));
    const velLerp = 1 - Math.exp(-(this.isMobileViewport ? 7.5 : 16) * dt);
    this.smoothedVel += (rawNormVel - this.smoothedVel) * velLerp;
    const normVel = this.isMobileViewport ? this.smoothedVel * 0.72 : this.smoothedVel;

    // On mobile, compute the single visible card closest to viewport center to avoid multiple simultaneous video decoders
    let primaryMobileVideoId: string | null = null;
    const rects = new Map<string, DOMRect>();
    let bestCenterDist = Number.POSITIVE_INFINITY;
    const viewMid = vh * 0.5;

    this.items.forEach((item) => {
      const rect = item.config.element.getBoundingClientRect();
      rects.set(item.config.id, rect);
      if (this.isMobileViewport && item.config.videoDesktop && rect.bottom > 0 && rect.top < vh) {
        const cardMid = (rect.top + rect.bottom) * 0.5;
        const dist = Math.abs(cardMid - viewMid);
        if (dist < bestCenterDist) {
          bestCenterDist = dist;
          primaryMobileVideoId = item.config.id;
        }
      }
    });

    let anyClothHovered = false;
    let visibleCount = 0;

    this.items.forEach((item) => {
      const rect = rects.get(item.config.id)!;
      const isMorphing = item.morph > 0.002 || item.morphTarget > 0.5;
      const inView = rect.bottom > -120 && rect.top < vh + 120 && rect.width > 10 && rect.height > 10;

      // Sync video streaming & decoded frame upload (single active auto-playing decoder on mobile)
      if (item.config.videoDesktop) {
        const allowAuto = !this.isMobileViewport || item.config.id === primaryMobileVideoId;
        this.videoPool.syncItem(item.config.id, rect.top, rect.bottom, vh, dt, allowAuto);
      }

      // Smooth morph transition (`uMorph`)
      item.morph += (item.morphTarget - item.morph) * Math.min(1, dt * 8.5);
      if (Math.abs(item.morph - item.morphTarget) < 0.004) item.morph = item.morphTarget;

      // Hide non-morphing main gallery items completely when Case Modal covers the viewport
      // (NEVER hide items belonging to the Case Modal's own ClothGalleryEngine!)
      const hideBehindCase =
        !this.isModalLayer && worldState.caseOpen && worldState.caseMorphProgress > 0.9 && !isMorphing;
      item.mesh.visible = (inView || isMorphing) && !hideBehindCase;

      if (!item.mesh.visible) {
        if (item.cloth && !item.hovered && !item.cloth.isActive()) {
          item.cloth.dispose();
          item.cloth = null;
          item.material.uniforms.uCloth.value = this.neutralClothTex;
          item.material.uniforms.uClothActive.value = 0;
          this.activeCloths = this.activeCloths.filter((c) => c !== item.config.id);
        }
        return;
      }

      visibleCount++;
      if (item.hovered) anyClothHovered = true;

      // Step active cloth PDE sim
      if (item.cloth) {
        item.cloth.step(dt);
        if (!item.hovered && !item.cloth.isActive()) {
          item.cloth.dispose();
          item.cloth = null;
          item.material.uniforms.uCloth.value = this.neutralClothTex;
          item.material.uniforms.uClothActive.value = 0;
          this.activeCloths = this.activeCloths.filter((c) => c !== item.config.id);
        }
      }

      // Smooth hover interpolations
      item.hoverVal += ((item.hovered ? 1 : 0) - item.hoverVal) * Math.min(1, dt * 9.0);
      item.pillHoverVal += ((item.pillHovered ? 1 : 0) - item.pillHoverVal) * Math.min(1, dt * 10.0);
      item.ctrlHoverVal += ((item.ctrlHovered ? 1 : 0) - item.ctrlHoverVal) * Math.min(1, dt * 10.0);

      // Entry band oil-sheen intensity: strongest as bottom of card enters lower half of viewport
      const entryProgress = Math.max(0, Math.min(1, 1 - (vh - rect.bottom) / (vh * 0.65)));
      const u = item.material.uniforms;
      u.uRect.value.set(rect.left, rect.top, rect.width, rect.height);
      u.uMorphRect.value.set(inset, inset, vw - inset * 2, vh - inset * 2);
      u.uMorph.value = item.morph;
      u.uViewport.value.set(vw, vh);
      u.uSize.value.set(
        rect.width + (vw - inset * 2 - rect.width) * item.morph,
        rect.height + (vh - inset * 2 - rect.height) * item.morph,
      );
      u.uScrollVel.value = normVel;
      u.uTime.value = t;
      u.uEntryBand.value = entryProgress;
      u.uRadius.value = 3 + (modalRadius - 3) * item.morph;
      u.uPointerUv.value.copy(item.pointerUv);
      u.uHover.value = item.hoverVal;
      u.uPillHover.value = item.pillHoverVal;
      u.uCtrlHover.value = item.ctrlHoverVal;

      // Exact Glass-in-WebGL pill & circular Play/Pause geometry anchored bottom-left / bottom-right
      const pillHalfW = Math.min(78, rect.width * 0.25);
      const pillHalfH = Math.min(22, Math.max(16, rect.width * 0.068));
      const pad = Math.max(14, Math.min(26, rect.width * 0.04));
      u.uPillBox.value.set(pad + pillHalfW, rect.height - pad - pillHalfH, pillHalfW, pillHalfH);

      const ctrlR = rect.width < 420 ? 22 : 28;
      u.uCtrlCircle.value.set(rect.width - pad - ctrlR, rect.height - pad - ctrlR, ctrlR);

      if (item.config.videoDesktop) {
        const pooled = this.videoPool.get(item.config.id);
        u.uPosterMix.value = pooled ? pooled.readyMix : 0;
        u.uVideoProgress.value = this.videoPool.getProgress(item.config.id);
        u.uIsPaused.value = this.videoPool.isPaused(item.config.id) ? 1 : 0;
      }
    });

    // Feed continuous leaf/cloth audio engine (active for gallery when modal closed, OR modal canvas when open)
    if (this.isModalLayer === worldState.caseOpen) {
      const targetClothIn = anyClothHovered ? 1 : 0;
      worldState.clothIn += (targetClothIn - worldState.clothIn) * Math.min(1, dt * 10);
    }

    if (visibleCount > 0) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.renderer.clear();
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.items.forEach((item) => {
      item.material.dispose();
      item.posterTex.dispose();
      item.cloth?.dispose();
    });
    this.items.clear();
    this.videoPool.dispose();
    this.sharedGeo.dispose();
    this.pillLabelTex.dispose();
    this.neutralClothTex.dispose();
    this.darkPlaceholderTex.dispose();
    this.renderer.dispose();
  }
}
