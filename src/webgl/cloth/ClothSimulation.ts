import * as THREE from 'three';

/**
 * Exact GPU-uploaded Cloth / Paper-Sheet PDE Simulation ported from orchestrated.nl (`class e5`, `e1`):
 * - Grid: cols = 32, rows = clamp(round(32 / aspect), 12, 40)
 * - Exact spring-damper wave equation constants:
 *   tension: 1.56, stiffness: 13.4, damping: 8.15, push: 3.0, drag: 2.0,
 *   radius: 0.14, maxDisplacement: 0.105, speedCurve: 1.6, speedRef: 1.5
 * - Soft tanh saturation above 0.7 * maxDisplacement
 * - Packs (dx, dy, dz) cleanly into RGBA UnsignedByteTexture with hardware LinearFilter
 *   for 100% universal WebGL2 compatibility and silky smooth shading folds.
 */
export const CLOTH_PARAMS = {
  tension: 1.56,
  stiffness: 13.4,
  damping: 8.15,
  push: 3.0,
  drag: 2.0,
  radius: 0.14,
  maxDisplacement: 0.105,
  shade: 2.2,
  speedCurve: 1.6,
  speedRef: 1.5,
  tapStrength: 1.65,
  tapRadius: 0.26,
  tapStiffness: 8.0,
  tapDamping: 4.0,
  tapTension: 2.0,
} as const;

export const CLOTH_PACK_RANGE = 0.22; // encodes [-0.22, +0.22] into [0, 255]

function softClampTanh(val: number, maxDisp: number): number {
  const absV = Math.abs(val);
  const softStart = maxDisp * 0.7;
  if (absV <= softStart) return val;
  const span = Math.max(1e-5, maxDisp - softStart);
  return Math.sign(val) * (softStart + span * Math.tanh((absV - softStart) / span));
}

export class ClothSimulation {
  public readonly cols = 32;
  public readonly rows: number;
  public readonly aspect: number;
  public readonly texture: THREE.DataTexture;

  private posX: Float32Array;
  private posY: Float32Array;
  private posZ: Float32Array;
  private nextX: Float32Array;
  private nextY: Float32Array;
  private nextZ: Float32Array;
  private velX: Float32Array;
  private velY: Float32Array;
  private velZ: Float32Array;
  private texBytes: Uint8Array;

  private accTime = 0;
  private curU = 0.5;
  private curV = 0.5;
  private prevU = 0.5;
  private prevV = 0.5;
  private velU = 0;
  private velV = 0;
  private pointerActive = false;
  private hasPointerPrev = false;
  private energy = 0;

  constructor(aspect = 16 / 9) {
    this.aspect = Math.max(0.4, Math.min(3.0, aspect));
    this.rows = Math.max(12, Math.min(40, Math.round(32 / this.aspect)));
    const n = this.cols * this.rows;

    this.posX = new Float32Array(n);
    this.posY = new Float32Array(n);
    this.posZ = new Float32Array(n);
    this.nextX = new Float32Array(n);
    this.nextY = new Float32Array(n);
    this.nextZ = new Float32Array(n);
    this.velX = new Float32Array(n);
    this.velY = new Float32Array(n);
    this.velZ = new Float32Array(n);
    this.texBytes = new Uint8Array(n * 4);
    // Neutral zero displacement encoded at 128
    for (let i = 0; i < n; i++) {
      this.texBytes[i * 4] = 128;
      this.texBytes[i * 4 + 1] = 128;
      this.texBytes[i * 4 + 2] = 128;
      this.texBytes[i * 4 + 3] = 255;
    }

    this.texture = new THREE.DataTexture(
      this.texBytes,
      this.cols,
      this.rows,
      THREE.RGBAFormat,
      THREE.UnsignedByteType,
    );
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.flipY = false;
    this.texture.needsUpdate = true;
  }

  public setPointer(u: number, v: number, active: boolean): void {
    this.pointerActive = active;
    if (!active) {
      this.hasPointerPrev = false;
      return;
    }
    const cu = Math.max(0, Math.min(1, u));
    const cv = Math.max(0, Math.min(1, v));
    if (!this.hasPointerPrev) {
      this.prevU = cu;
      this.prevV = cv;
      this.curU = cu;
      this.curV = cv;
      this.hasPointerPrev = true;
      // Gentle landing ripple on first entry (like brushing a sheet of paper)
      this.applyTap(cu, cv, 0.55);
      return;
    }
    this.curU = cu;
    this.curV = cv;
  }

  public applyTap(u: number, v: number, scale = 1): void {
    const cols = this.cols;
    const rows = this.rows;
    const r2 = CLOTH_PARAMS.tapRadius * CLOTH_PARAMS.tapRadius;
    const strength = CLOTH_PARAMS.tapStrength * scale;
    for (let j = 1; j < rows - 1; j++) {
      const vj = j / (rows - 1);
      for (let i = 1; i < cols - 1; i++) {
        const ui = i / (cols - 1);
        const du = (ui - u) * this.aspect;
        const dv = vj - v;
        const falloff = Math.exp(-(du * du + dv * dv) / r2);
        this.velZ[j * cols + i] -= strength * falloff;
      }
    }
    this.energy = Math.max(this.energy, 0.05);
  }

  public getEnergy(): number {
    return this.energy;
  }

  public isActive(): boolean {
    return this.pointerActive || this.energy >= 2e-5;
  }

  public step(dt: number): void {
    const clampedDt = Math.min(0.05, Math.max(0.0005, dt));
    const cols = this.cols;
    const rows = this.rows;
    const dx = this.aspect / (cols - 1);
    const dy = 1 / (rows - 1);

    // Smooth pointer velocity EMA (tau = 0.03s) clamped to <= 30
    const ema = 1 - Math.exp(-clampedDt / 0.03);
    if (this.pointerActive) {
      const rawVu = ((this.curU - this.prevU) * this.aspect) / clampedDt;
      const rawVv = (this.curV - this.prevV) / clampedDt;
      this.velU += (rawVu - this.velU) * ema;
      this.velV += (rawVv - this.velV) * ema;
      this.prevU = this.curU;
      this.prevV = this.curV;
    } else {
      this.velU *= 1 - ema;
      this.velV *= 1 - ema;
    }

    const rawMag = Math.hypot(this.velU, this.velV);
    const f = Math.min(30, rawMag);
    const speedWeight = Math.pow(Math.max(0.001, f) / Math.max(0.05, CLOTH_PARAMS.speedRef), CLOTH_PARAMS.speedCurve - 1);
    const dirX = rawMag > 1e-4 ? this.velU / rawMag : 0;
    const dirY = rawMag > 1e-4 ? this.velV / rawMag : 0;

    const tension = CLOTH_PARAMS.tension;
    const stiffness = CLOTH_PARAMS.stiffness;
    const damping = CLOTH_PARAMS.damping;
    const maxDisp = CLOTH_PARAMS.maxDisplacement;
    const softStart = maxDisp * 0.7;
    const r2 = CLOTH_PARAMS.radius * CLOTH_PARAMS.radius;

    const cfl = 0.65 / Math.max(1e-6, tension * Math.sqrt(1 / (dx * dx) + 1 / (dy * dy)));
    const subDt = Math.min(1 / 120, cfl);

    this.accTime = Math.min(6 / 120, this.accTime + clampedDt);
    const tx2 = (tension * tension) / (dx * dx);
    const ty2 = (tension * tension) / (dy * dy);

    let totalEnergy = 0;

    while (this.accTime >= subDt) {
      this.accTime -= subDt;
      totalEnergy = 0;

      for (let j = 1; j < rows - 1; j++) {
        const vj = j / (rows - 1);
        const rowOff = j * cols;
        for (let i = 1; i < cols - 1; i++) {
          const idx = rowOff + i;
          const ui = i / (cols - 1);

          let fx = 0;
          let fy = 0;
          let fz = 0;

          if (this.pointerActive && f > 0.01) {
            const du = (ui - this.curU) * this.aspect;
            const dv = vj - this.curV;
            const falloff = Math.exp(-(du * du + dv * dv) / r2);
            if (falloff > 0.002) {
              const effF = Math.min(18, f * speedWeight);
              fz = -CLOTH_PARAMS.push * effF * falloff;
              fx = CLOTH_PARAMS.drag * dirX * effF * falloff;
              fy = CLOTH_PARAMS.drag * dirY * effF * falloff;
            }
          }

          // Symmetric double-buffered 2D Laplacian wave operator + restoring spring + viscous damping
          const lapX = tx2 * (this.posX[idx - 1] + this.posX[idx + 1] - 2 * this.posX[idx]) +
                       ty2 * (this.posX[idx - cols] + this.posX[idx + cols] - 2 * this.posX[idx]);
          const lapY = tx2 * (this.posY[idx - 1] + this.posY[idx + 1] - 2 * this.posY[idx]) +
                       ty2 * (this.posY[idx - cols] + this.posY[idx + cols] - 2 * this.posY[idx]);
          const lapZ = tx2 * (this.posZ[idx - 1] + this.posZ[idx + 1] - 2 * this.posZ[idx]) +
                       ty2 * (this.posZ[idx - cols] + this.posZ[idx + cols] - 2 * this.posZ[idx]);

          const ax = lapX - stiffness * this.posX[idx] - damping * this.velX[idx] + fx;
          const ay = lapY - stiffness * this.posY[idx] - damping * this.velY[idx] + fy;
          const az = lapZ - stiffness * this.posZ[idx] - damping * this.velZ[idx] + fz;

          let vx = this.velX[idx] + ax * subDt;
          let vy = this.velY[idx] + ay * subDt;
          let vz = this.velZ[idx] + az * subDt;

          let px = this.posX[idx] + vx * subDt;
          let py = this.posY[idx] + vy * subDt;
          let pz = this.posZ[idx] + vz * subDt;

          // Soft tanh clamp above 0.7 * maxDisplacement with 0.6x outward velocity damping
          if (Math.abs(px) > softStart) {
            if (px * vx > 0) vx *= 0.6;
            px = softClampTanh(px, maxDisp);
          }
          if (Math.abs(py) > softStart) {
            if (py * vy > 0) vy *= 0.6;
            py = softClampTanh(py, maxDisp);
          }
          if (Math.abs(pz) > softStart) {
            if (pz * vz > 0) vz *= 0.6;
            pz = softClampTanh(pz, maxDisp);
          }

          this.velX[idx] = vx;
          this.velY[idx] = vy;
          this.velZ[idx] = vz;
          this.nextX[idx] = px;
          this.nextY[idx] = py;
          this.nextZ[idx] = pz;

          totalEnergy += px * px + py * py + pz * pz + (vx * vx + vy * vy + vz * vz) * 0.01;
        }
      }

      // Swap buffers cleanly after full symmetric step
      const tmpX = this.posX; this.posX = this.nextX; this.nextX = tmpX;
      const tmpY = this.posY; this.posY = this.nextY; this.nextY = tmpY;
      const tmpZ = this.posZ; this.posZ = this.nextZ; this.nextZ = tmpZ;
    }

    this.energy = totalEnergy / (cols * rows);

    // Pack displacements into RGBA UnsignedByteTexture
    const invRange = 1 / (2 * CLOTH_PACK_RANGE);
    const n = cols * rows;
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      this.texBytes[o] = Math.max(0, Math.min(255, Math.round((this.posX[i] * invRange + 0.5) * 255)));
      this.texBytes[o + 1] = Math.max(0, Math.min(255, Math.round((this.posY[i] * invRange + 0.5) * 255)));
      this.texBytes[o + 2] = Math.max(0, Math.min(255, Math.round((this.posZ[i] * invRange + 0.5) * 255)));
      this.texBytes[o + 3] = 255;
    }
    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}
