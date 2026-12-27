import { buildLeafClothBuffers, type LeafClothBuffers } from './leafClothSynth';
import { worldState, notifyWorldChange } from '@/motion/worldState';

export type SoundEvent =
  | 'intro'
  | 'hover'
  | 'hoverOut'
  | 'confirm'
  | 'caseIn'
  | 'caseOut'
  | 'reelIn'
  | 'reelOut'
  | 'creditsIn'
  | 'creditsOut'
  | 'disperse'
  | 'gather'
  | 'cloth'
  | 'string';

/**
 * Exact formulas ported from orchestrated.nl (781.js + 121.js + _app.js):
 * - cloth one-shot: cooldown 120ms, ±20ct live jitter, 5 variants (±35ct), 210.1Hz res 3.65, pan = cursorX*0.5
 * - loop.rustle: bandpass 239.35Hz, Q 2.109, LFO 0.826Hz -> detune, curve 0.508, bright 0.8,
 *   gate attack 0.02s, release 0.627/3 = 0.209s after 90ms stillness, Q modulated by cursorY (0.9..2.0)
 */
export const RUSTLE_CONFIG = {
  cooldownMs: 120,
  oneShotCents: 20,
  oneShotVariantSpreadCents: 35,
  oneShotFreq: 210.1,
  oneShotQ: 3.65,
  oneShotLevel: 0.776,
  baseFreq: 239.35,
  baseQ: 2.109,
  lfoHz: 0.826,
  lfoDepthCents: 0.499 * 1200,
  curve: 0.508,
  bright: 0.8,
  stillnessThresholdMs: 90,
  gateAttackSec: 0.02,
  gateReleaseSec: 0.627 / 3,
  touchMultiplier: 2.5,
} as const;

export function computeRustleGain(
  baseGain: number,
  clothIn: number,
  cursorSpeed: number,
  clothGate: number,
  isTouch = false,
): number {
  const s = Math.max(0, Math.min(1, cursorSpeed));
  const mult = isTouch ? RUSTLE_CONFIG.touchMultiplier : 1;
  return baseGain * clothIn * Math.pow(s, RUSTLE_CONFIG.curve) * clothGate * mult;
}

export function computeRustleFreq(cursorSpeed: number): number {
  const s = Math.max(0, Math.min(1, cursorSpeed));
  return RUSTLE_CONFIG.baseFreq * (1 + s * RUSTLE_CONFIG.bright);
}

export function computeRustleQ(cursorNy: number): number {
  const y = Math.max(0, Math.min(1, cursorNy));
  return 0.9 + y * 1.1;
}

class DeckCodeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private buffers: LeafClothBuffers | null = null;

  // Ambient world layers (ground drone + celestial pad)
  private groundGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private padGain: GainNode | null = null;

  // Continuous loop.rustle chain
  private rustleSource: AudioBufferSourceNode | null = null;
  private rustleBP: BiquadFilterNode | null = null;
  private rustleGain: GainNode | null = null;
  private rustlePan: StereoPannerNode | null = null;

  // One-shot cloth voice tracking
  private lastClothVoiceGain: GainNode | null = null;
  private lastClothTriggerMs = 0;
  private clothVariantIdx = 0;
  private clothGate = 0;
  private clothHoldUntil = 0;
  private wasStillSince = 0;

  // Pull sound state
  private pullOsc: OscillatorNode | null = null;
  private pullGain: GainNode | null = null;
  private pullFilter: BiquadFilterNode | null = null;

  private initialized = false;
  private muted = false;
  private visibilityBound = false;
  private tabHidden = false;
  private suspendTimer: number | null = null;

  private bindVisibility(): void {
    if (this.visibilityBound || typeof document === 'undefined' || typeof window === 'undefined') return;
    this.visibilityBound = true;

    const handleVisibility = () => {
      this.handleTabVisibility(document.hidden);
    };
    const handlePageHide = () => {
      this.handleTabVisibility(true);
    };
    const handlePageShow = () => {
      if (!document.hidden) this.handleTabVisibility(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
  }

  public handleTabVisibility(hidden: boolean): void {
    this.tabHidden = hidden;

    if (this.suspendTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }

    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    if (hidden) {
      // Immediately silence & suspend AudioContext so all ambient & SFX stop in background tabs
      this.clothGate = 0;
      this.clothHoldUntil = 0;
      worldState.clothIn = 0;
      worldState.audioEnergy = 0;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.02);
      if (this.rustleGain) {
        this.rustleGain.gain.cancelScheduledValues(now);
        this.rustleGain.gain.setTargetAtTime(0, now, 0.015);
      }
      if (this.pullGain) {
        this.pullGain.gain.cancelScheduledValues(now);
        this.pullGain.gain.setTargetAtTime(0, now, 0.015);
      }
      if (this.ctx.state === 'running') {
        const ctxRef = this.ctx;
        this.suspendTimer = window.setTimeout(() => {
          this.suspendTimer = null;
          if (this.tabHidden && ctxRef.state === 'running') {
            ctxRef.suspend().catch(() => {});
          }
        }, 90);
      }
    } else if (worldState.audioUnlocked && !this.muted) {
      // Smoothly resume AudioContext & fade back in only when returning to this tab
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.72, now, 0.06);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.bindVisibility();
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.setupGraph(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!worldState.audioUnlocked) {
      worldState.audioUnlocked = true;
      notifyWorldChange();
    }
  }

  private setupGraph(ctx: AudioContext): void {
    if (this.initialized) return;
    this.initialized = true;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.72;
    master.connect(ctx.destination);
    this.masterGain = master;

    this.buffers = buildLeafClothBuffers(ctx);

    // 1. Subtle nocturnal ambient world (ground drone + warm filtered moonlit pad)
    const groundOsc = ctx.createOscillator();
    groundOsc.type = 'sine';
    groundOsc.frequency.value = 55; // A1
    const groundSub = ctx.createOscillator();
    groundSub.type = 'triangle';
    groundSub.frequency.value = 82.41; // E2
    const groundFilter = ctx.createBiquadFilter();
    groundFilter.type = 'lowpass';
    groundFilter.frequency.value = 140;
    const groundGain = ctx.createGain();
    groundGain.gain.value = 0.032;
    groundOsc.connect(groundFilter);
    groundSub.connect(groundFilter);
    groundFilter.connect(groundGain);
    groundGain.connect(master);
    groundOsc.start();
    groundSub.start();
    this.groundGain = groundGain;

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 340;
    padFilter.Q.value = 1.4;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.024;
    const padNotes = [110, 164.81, 220, 246.94]; // A2, E3, A3, B3 (warm Asus2)
    padNotes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (i - 1.5) * 6;
      const g = ctx.createGain();
      g.gain.value = 0.25;
      osc.connect(g);
      g.connect(padFilter);
      osc.start();
    });
    padFilter.connect(padGain);
    padGain.connect(master);
    this.padFilter = padFilter;
    this.padGain = padGain;

    // 2. Continuous loop.rustle chain (Bandpass 239.35Hz + LFO 0.826Hz -> detune)
    const rustleBP = ctx.createBiquadFilter();
    rustleBP.type = 'bandpass';
    rustleBP.frequency.value = RUSTLE_CONFIG.baseFreq;
    rustleBP.Q.value = RUSTLE_CONFIG.baseQ;

    const rustleLfo = ctx.createOscillator();
    rustleLfo.type = 'sine';
    rustleLfo.frequency.value = RUSTLE_CONFIG.lfoHz;
    const rustleLfoGain = ctx.createGain();
    rustleLfoGain.gain.value = RUSTLE_CONFIG.lfoDepthCents;
    rustleLfo.connect(rustleLfoGain);
    rustleLfoGain.connect(rustleBP.detune);
    rustleLfo.start();

    const rustleGain = ctx.createGain();
    rustleGain.gain.value = 0;

    const rustlePan = ctx.createStereoPanner();
    rustlePan.pan.value = 0;

    rustleBP.connect(rustleGain);
    rustleGain.connect(rustlePan);
    rustlePan.connect(master);

    this.rustleBP = rustleBP;
    this.rustleGain = rustleGain;
    this.rustlePan = rustlePan;
    this.startRustleLoop();

    // 3. Overscroll pull-to-close liquid hum
    const pullOsc = ctx.createOscillator();
    pullOsc.type = 'sawtooth';
    pullOsc.frequency.value = 92;
    const pullFilter = ctx.createBiquadFilter();
    pullFilter.type = 'bandpass';
    pullFilter.frequency.value = 260;
    pullFilter.Q.value = 3.2;
    const pullGain = ctx.createGain();
    pullGain.gain.value = 0;
    pullOsc.connect(pullFilter);
    pullFilter.connect(pullGain);
    pullGain.connect(master);
    pullOsc.start();
    this.pullOsc = pullOsc;
    this.pullFilter = pullFilter;
    this.pullGain = pullGain;
  }

  private startRustleLoop(): void {
    if (!this.ctx || !this.buffers || !this.rustleBP) return;
    if (this.rustleSource) {
      try {
        this.rustleSource.stop();
        this.rustleSource.disconnect();
      } catch {
        // already stopped
      }
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.rustleLoop;
    src.loop = true;
    src.connect(this.rustleBP);
    src.start(0);
    this.rustleSource = src;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    worldState.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      const hidden = this.tabHidden || (typeof document !== 'undefined' && document.hidden);
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted || hidden ? 0 : 0.72, now, 0.045);
    }
    notifyWorldChange();
  }

  public toggleMute(): void {
    if (!worldState.audioUnlocked) {
      this.unlock();
      this.setMuted(false);
      return;
    }
    this.setMuted(!this.muted);
  }

  /**
   * One-shot cloth/leaf contact trigger when pointer enters a card or portrait (`[data-sound-cloth]`).
   */
  public triggerClothTouch(panNx = 0.5, speed = 0.55): void {
    if (this.tabHidden || (typeof document !== 'undefined' && document.hidden)) return;
    if (this.muted || !this.ctx || !this.buffers || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;

    const nowMs = performance.now();
    if (nowMs - this.lastClothTriggerMs < RUSTLE_CONFIG.cooldownMs) return;
    this.lastClothTriggerMs = nowMs;
    this.clothHoldUntil = nowMs + 140;

    const now = this.ctx.currentTime;

    // Retrigger cutoff on prior voice (12ms)
    if (this.lastClothVoiceGain) {
      this.lastClothVoiceGain.gain.cancelScheduledValues(now);
      this.lastClothVoiceGain.gain.setTargetAtTime(0.0001, now, 0.012);
    }

    const variant = this.buffers.oneShots[this.clothVariantIdx % this.buffers.oneShots.length];
    this.clothVariantIdx++;

    const src = this.ctx.createBufferSource();
    src.buffer = variant;
    const variantOffset = ((this.clothVariantIdx % 5) - 2) * (RUSTLE_CONFIG.oneShotVariantSpreadCents / 2);
    const jitter = (Math.random() * 2 - 1) * RUSTLE_CONFIG.oneShotCents;
    src.playbackRate.value = Math.pow(2, (variantOffset + jitter) / 1200);

    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = RUSTLE_CONFIG.oneShotFreq * (1 + Math.min(1, speed) * 0.9);
    flt.Q.value = RUSTLE_CONFIG.oneShotQ * 0.65;

    const airShelf = this.ctx.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.value = 1100;
    airShelf.gain.value = 3.5;

    const gain = this.ctx.createGain();
    const peak = RUSTLE_CONFIG.oneShotLevel * (0.28 + Math.min(1, speed) * 0.42);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.5, Math.min(0.5, (panNx - 0.5)));

    src.connect(flt);
    flt.connect(airShelf);
    airShelf.connect(gain);
    gain.connect(panner);
    panner.connect(this.masterGain);

    src.start(now);
    src.stop(now + 0.34);
    this.lastClothVoiceGain = gain;
  }

  public trigger(event: SoundEvent, panNx = 0.5): void {
    if (this.tabHidden || (typeof document !== 'undefined' && document.hidden)) return;
    if (event === 'cloth') {
      this.triggerClothTouch(panNx, Math.max(0.35, worldState.cursorSpeed));
      return;
    }
    if (this.muted || !this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const playTone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      level: number,
      type: OscillatorType = 'sine',
      filterFreq = 1800,
    ) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = filterFreq;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(level, now + Math.min(0.025, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.max(-0.6, Math.min(0.6, (panNx - 0.5) * 0.9));

      osc.connect(flt);
      flt.connect(g);
      g.connect(pan);
      pan.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    };

    switch (event) {
      case 'intro':
        playTone(110, 220, 1.4, 0.12, 'sine', 900);
        playTone(329.63, 440, 1.6, 0.06, 'triangle', 1400);
        break;
      case 'hover':
        playTone(520, 680, 0.11, 0.038, 'sine', 1600);
        break;
      case 'hoverOut':
        playTone(460, 340, 0.09, 0.024, 'sine', 1200);
        break;
      case 'confirm':
        playTone(440, 660, 0.14, 0.055, 'sine', 2200);
        playTone(660, 880, 0.22, 0.04, 'triangle', 2600);
        break;
      case 'caseIn':
        playTone(140, 360, 0.45, 0.09, 'sine', 1100);
        playTone(440, 659.25, 0.5, 0.045, 'triangle', 1800);
        this.triggerClothTouch(0.5, 0.85);
        break;
      case 'caseOut':
        playTone(340, 115, 0.42, 0.085, 'sine', 950);
        this.triggerClothTouch(0.5, 0.7);
        break;
      case 'reelIn':
        playTone(180, 420, 0.38, 0.075, 'sine', 1300);
        break;
      case 'reelOut':
        playTone(360, 160, 0.3, 0.06, 'sine', 1000);
        break;
      case 'creditsIn':
        playTone(261.6, 392, 0.35, 0.055, 'sine', 1400);
        break;
      case 'creditsOut':
        playTone(392, 220, 0.28, 0.045, 'sine', 1100);
        break;
      case 'disperse':
        playTone(190, 520, 0.55, 0.05, 'triangle', 1200);
        break;
      case 'gather':
        playTone(480, 175, 0.5, 0.045, 'triangle', 1000);
        break;
      case 'string':
        playTone(293.66, 290, 0.65, 0.055, 'triangle', 1600);
        playTone(587.33, 582, 0.45, 0.025, 'sine', 2200);
        break;
    }
  }

  /**
   * Frame-synced update modulating ambient world, continuous loop.rustle, and pull sound.
   */
  public tick(dt: number): void {
    const nowMs = performance.now();

    // Update audioEnergy even before unlock so wave looks subtly alive when unmuted
    if (this.tabHidden || (typeof document !== 'undefined' && document.hidden)) {
      worldState.audioEnergy = 0;
      return;
    }
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) {
      worldState.audioEnergy += (0 - worldState.audioEnergy) * Math.min(1, dt * 8);
      return;
    }

    const now = this.ctx.currentTime;
    const speed = Math.max(0, Math.min(1, worldState.cursorSpeed));
    const scrollNorm = Math.min(1, Math.abs(worldState.smoothScrollVel) / 1400);

    // 1. Modulate ambient pad filter & warmth by page zone + scroll velocity
    if (this.padFilter && this.padGain && this.groundGain) {
      const zoneFreq =
        worldState.zone === 'hero'
          ? 380
          : worldState.zone === 'work'
            ? 460
            : worldState.zone === 'contact'
              ? 300
              : 340;
      const targetFilter = zoneFreq + scrollNorm * 320 + worldState.clothIn * 180;
      this.padFilter.frequency.setTargetAtTime(targetFilter, now, 0.12);
      const overlayDuck = worldState.overlay === 'showreel' ? 0.15 : 1;
      this.padGain.gain.setTargetAtTime((0.022 + scrollNorm * 0.018) * overlayDuck, now, 0.15);
      this.groundGain.gain.setTargetAtTime((0.03 + (1 - worldState.heroProgress) * 0.015) * overlayDuck, now, 0.15);
    }

    // 2. Continuous cloth/leaf rustle modulation (exact orchestrated.nl formulas)
    const isMoving = nowMs - worldState.lastPointerMoveMs < RUSTLE_CONFIG.stillnessThresholdMs;
    const gateOpen = (worldState.clothIn > 0.05 && isMoving) || nowMs < this.clothHoldUntil;

    if (speed < 0.005) {
      if (this.wasStillSince === 0) this.wasStillSince = nowMs;
    } else {
      if (worldState.clothIn * speed > 0.03 && this.wasStillSince > 0 && nowMs - this.wasStillSince > 150) {
        // Fresh swipe across cloth -> subtle restart
        this.startRustleLoop();
      }
      this.wasStillSince = 0;
    }

    const tc = gateOpen ? RUSTLE_CONFIG.gateAttackSec : RUSTLE_CONFIG.gateReleaseSec;
    const alpha = 1 - Math.exp(-dt / Math.max(0.005, tc));
    this.clothGate += ((gateOpen ? 1 : 0) - this.clothGate) * alpha;

    if (this.rustleGain && this.rustleBP && this.rustlePan) {
      const rGain = computeRustleGain(0.55, worldState.clothIn, speed, this.clothGate, !worldState.pointerFine);
      const rFreq = computeRustleFreq(speed);
      const rQ = computeRustleQ(worldState.cursorNy);

      this.rustleGain.gain.setTargetAtTime(rGain, now, 0.02);
      this.rustleBP.frequency.setTargetAtTime(rFreq, now, 0.025);
      this.rustleBP.Q.setTargetAtTime(rQ, now, 0.04);
      this.rustlePan.pan.setTargetAtTime(Math.max(-0.5, Math.min(0.5, worldState.cursorNx - 0.5)), now, 0.03);
    }

    // 3. Overscroll pull-to-close liquid oil-sheen hum
    if (this.pullGain && this.pullFilter && this.pullOsc) {
      const p = worldState.casePull;
      this.pullGain.gain.setTargetAtTime(p * 0.075, now, 0.04);
      this.pullFilter.frequency.setTargetAtTime(220 + p * 680, now, 0.04);
      this.pullOsc.frequency.setTargetAtTime(86 + p * 54, now, 0.04);
    }

    const targetEnergy = Math.min(1, 0.35 + scrollNorm * 0.4 + this.clothGate * 0.35 + worldState.casePull * 0.4);
    worldState.audioEnergy += (targetEnergy - worldState.audioEnergy) * Math.min(1, dt * 8);
  }
}

export const audioEngine = new DeckCodeAudioEngine();
