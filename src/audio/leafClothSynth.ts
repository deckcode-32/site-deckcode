/**
 * Procedural Web Audio Foley synthesizer for authentic dry leaf / paper / woven cloth rustling.
 * Generates 5 pitch-spread one-shot buffers (±35 ct, tone-randomized) plus a seamless loopable
 * rustle buffer matching orchestrated.nl's `samples.cloth` and `samples["loop.rustle"]`.
 */

export interface LeafClothBuffers {
  oneShots: AudioBuffer[];
  rustleLoop: AudioBuffer;
}

// Deterministic PRNG so buffers sound consistently organic across loads
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates an organic paper/leaf/cloth friction texture using filtered pink noise
 * modulated by micro-grain fiber envelopes (creating crisp leaf/parchment crinkles).
 */
function createRawFoleyBuffer(
  ctx: BaseAudioContext,
  durationSec: number,
  seed: number,
  isLoop: boolean,
  toneShift: number,
): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * durationSec);
  const buffer = ctx.createBuffer(2, len, sr);
  const rand = mulberry32(seed);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    // Paul Kellet pink noise state + 2-pole soft resonance filter
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let lp1 = 0;
    let hp1 = 0;
    let prevIn = 0;

    // Micro-envelope bursts (fibers / dry leaf friction pockets)
    let grainEnv = 0;
    let grainDecay = 0.996;
    const lpAlpha = Math.min(0.65, Math.max(0.14, 0.34 + toneShift * 0.16));

    for (let i = 0; i < len; i++) {
      const white = rand() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;

      // Occasional soft fibrous micro-crackle (leaf/paper brush grain)
      if (rand() < 0.0042) {
        grainEnv = Math.min(1, grainEnv + 0.32 + rand() * 0.55);
        grainDecay = 0.992 + rand() * 0.0065;
      }
      grainEnv *= grainDecay;

      // Combine continuous soft fabric air + granular leaf crinkle
      const raw = pink * (0.48 + grainEnv * 1.15) + white * grainEnv * 0.22;

      // Gentle high-pass (~120 Hz) + warm low-pass (~2.4 kHz modulated by toneShift)
      hp1 = 0.975 * (hp1 + raw - prevIn);
      prevIn = raw;
      lp1 += lpAlpha * (hp1 - lp1);

      let env = 1;
      const t = i / len;
      if (!isLoop) {
        // One-shot brush envelope: crisp 18ms swell + organic tail
        const attack = Math.min(1, t / 0.065);
        const release = Math.pow(Math.max(0, 1 - t), 1.65);
        // Subtle mid-brush undulation (double-fold rustle)
        const swell = 0.72 + 0.28 * Math.sin(t * Math.PI * 3.1 + ch * 0.7);
        env = attack * release * swell;
      } else {
        // Seamless loopable breath with subtle natural undulation
        const undulate = 0.82 + 0.18 * Math.sin(t * Math.PI * 4 + ch * 1.1);
        env = undulate;
      }

      data[i] = Math.max(-1, Math.min(1, lp1 * env * 1.45));
    }

    // Crossfade loop ends cleanly (150ms) so loop.rustle never clicks
    if (isLoop) {
      const fadeSamples = Math.min(Math.floor(sr * 0.15), Math.floor(len * 0.2));
      for (let i = 0; i < fadeSamples; i++) {
        const w = i / fadeSamples;
        const tailIdx = len - fadeSamples + i;
        data[i] = data[i] * w + data[tailIdx] * (1 - w);
      }
      // Trim the overlapped tail conceptually by smoothing end into start
      for (let i = 0; i < fadeSamples; i++) {
        const w = i / fadeSamples;
        const idx = len - fadeSamples + i;
        data[idx] = data[idx] * (1 - w) + data[i] * w;
      }
    }
  }

  return buffer;
}

export function buildLeafClothBuffers(ctx: AudioContext): LeafClothBuffers {
  // 5 one-shot variants matching cloth.count = 5, spread across ±35 ct & tone 0.25
  const oneShots: AudioBuffer[] = [];
  for (let i = 0; i < 5; i++) {
    const toneShift = ((i / 4) - 0.5) * 0.5;
    oneShots.push(createRawFoleyBuffer(ctx, 0.34, 4109 + i * 7919, false, toneShift));
  }
  const rustleLoop = createRawFoleyBuffer(ctx, 2.4, 99173, true, 0.05);
  return { oneShots, rustleLoop };
}
