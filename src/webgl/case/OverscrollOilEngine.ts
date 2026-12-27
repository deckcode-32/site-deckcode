import * as THREE from 'three';
import { worldState } from '@/motion/worldState';

const PULL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Exact Case Overscroll Oil-Sheen Shader ported from orchestrated.nl (`tm`/`tf` in index.js):
 * Renders an iridescent thin-film cosine interference wave lifting smoothly from the bottom edge
 * of the floating Case Modal when pulling past the end (`uPull`: 0..1).
 */
const PULL_FRAG = /* glsl */ `
  precision highp float;

  uniform float uPull;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    if (uPull <= 0.004) discard;

    // Wave profile lifting organically from bottom edge (vUv.y = 0)
    float wave =
      sin(vUv.x * 5.2 + uTime * 2.1) * 0.14 +
      cos(vUv.x * 9.5 - uTime * 1.4) * 0.06;
    float height = uPull * 0.72 + wave * uPull;
    float edgeMask = smoothstep(height + 0.14, max(0.0, height - 0.22), vUv.y);

    // Exact thin-film cosine interference gradient desaturated 45% toward obsidian grey
    float t = vUv.x * 1.15 + vUv.y * 0.85 + uTime * 0.22 + uPull * 0.6;
    vec3 irid = 0.5 + 0.5 * cos(6.2831 * (t + vec3(0.0, 0.33, 0.67)));
    float luma = dot(irid, vec3(0.299, 0.587, 0.114));
    vec3 sheen = mix(irid, vec3(luma), 0.45);

    // Luminous rim along the crest of the rising liquid edge
    float crest = exp(-pow((vUv.y - height) * 14.0, 2.0)) * uPull;
    vec3 col = sheen * (0.36 + crest * 0.95) + vec3(0.04);
    float alpha = clamp(edgeMask * (0.28 + uPull * 0.58) + crest * 0.45, 0.0, 0.88);

    gl_FragColor = vec4(col, alpha);
  }
`;

export class OverscrollOilEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private material: THREE.ShaderMaterial;
  private geometry: THREE.PlaneGeometry;
  private rafId = 0;
  private startTime = performance.now();
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width || window.innerWidth);
    const h = Math.max(1, rect.height || 180);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.renderer.clear();

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.geometry = new THREE.PlaneGeometry(2, 2);
    this.material = new THREE.ShaderMaterial({
      vertexShader: PULL_VERT,
      fragmentShader: PULL_FRAG,
      transparent: true,
      uniforms: {
        uPull: { value: 0 },
        uTime: { value: 0 },
      },
    });
    this.scene.add(new THREE.Mesh(this.geometry, this.material));

    window.addEventListener('resize', this.handleResize);
    this.rafId = requestAnimationFrame(this.loop);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.renderer.setSize(rect.width, rect.height, false);
    }
  };

  private loop = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    this.material.uniforms.uPull.value = worldState.casePull;
    this.material.uniforms.uTime.value = (performance.now() - this.startTime) / 1000;

    if (worldState.casePull > 0.004) {
      this.renderer.domElement.style.opacity = '1';
      this.renderer.render(this.scene, this.camera);
    } else {
      this.renderer.domElement.style.opacity = '0';
      this.renderer.clear();
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
