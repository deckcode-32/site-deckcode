import fs from 'node:fs/promises';

/**
 * Pure Node 48 kHz stereo 16-bit PCM WAV procedural UI soundscape synthesizer.
 * Reads exact choreography event timestamps from manifest.json and layers ultra-subtle,
 * studio-refined SFX (metallic lid whoosh, harmonic Hero bloom, soft click ticks,
 * velvety scroll sweep, and plucked harmonic email string).
 */
export async function generateStorySfxWav(manifest, outWavPath) {
  const sampleRate = 48000;
  const totalSamples = Math.ceil((manifest.durationSec + 0.15) * sampleRate);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // Deterministic pseudo-random generator for airy swoosh texture (no Math.random drift)
  let seed = 133742;
  const nextNoise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  function addSample(idx, l, r) {
    if (idx < 0 || idx >= totalSamples) return;
    left[idx] += l;
    right[idx] += r;
  }

  // Smooth warm sine/harmonic swell (used for Hero bloom & ambient opening)
  function addHarmonicPad(startSec, durSec, freqs, gain, pan = 0) {
    const startIdx = Math.floor(startSec * sampleRate);
    const len = Math.floor(durSec * sampleRate);
    const lPan = Math.cos(((pan + 1) * Math.PI) / 4);
    const rPan = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const p = i / len;
      const env = Math.sin(Math.pow(p, 0.65) * Math.PI) * Math.exp(-p * 1.35);
      let s = 0;
      for (let k = 0; k < freqs.length; k++) {
        s += Math.sin(2 * Math.PI * freqs[k] * t) / (k + 1.15);
      }
      const val = s * env * gain;
      addSample(startIdx + i, val * lPan, val * rPan);
    }
  }

  // Low-pass filtered airy whoosh (lid opening & 90° camera scroll pitch)
  function addFilteredWhoosh(startSec, durSec, gain, startCut = 180, peakCut = 1200) {
    const startIdx = Math.floor(startSec * sampleRate);
    const len = Math.floor(durSec * sampleRate);
    let lpL = 0;
    let lpR = 0;
    for (let i = 0; i < len; i++) {
      const p = i / len;
      const env = Math.sin(p * Math.PI) * Math.sin(p * Math.PI);
      const cut = startCut + (peakCut - startCut) * Math.sin(p * Math.PI);
      const alpha = Math.min(0.45, (2 * Math.PI * cut) / sampleRate);
      lpL += (nextNoise() - lpL) * alpha;
      lpR += (nextNoise() - lpR) * alpha;
      addSample(startIdx + i, lpL * env * gain, lpR * env * gain);
    }
  }

  // Tactile soft glass click pop
  function addSoftClick(startSec, pitchHz = 680, gain = 0.16, pan = 0) {
    const startIdx = Math.floor(startSec * sampleRate);
    const len = Math.floor(0.065 * sampleRate);
    const lPan = Math.cos(((pan + 1) * Math.PI) / 4);
    const rPan = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const env = Math.exp(-t * 82) * Math.min(1, t / 0.0025);
      const f = pitchHz * (1 - t * 3.5);
      const s = (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 2.02 * t)) * env * gain;
      addSample(startIdx + i, s * lPan, s * rPan);
    }
  }

  // Plucked warm crystalline string (email wave interaction)
  function addPluckedString(startSec, baseHz = 293.66, gain = 0.15, pan = 0) {
    const startIdx = Math.floor(startSec * sampleRate);
    const dur = 1.85;
    const len = Math.floor(dur * sampleRate);
    const lPan = Math.cos(((pan + 1) * Math.PI) / 4);
    const rPan = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const attack = Math.min(1, t / 0.006);
      const h1 = Math.sin(2 * Math.PI * baseHz * t) * Math.exp(-t * 2.1);
      const h2 = 0.45 * Math.sin(2 * Math.PI * baseHz * 2 * t) * Math.exp(-t * 3.4);
      const h3 = 0.2 * Math.sin(2 * Math.PI * baseHz * 3 * t) * Math.exp(-t * 5.2);
      const h4 = 0.1 * Math.sin(2 * Math.PI * baseHz * 4 * t) * Math.exp(-t * 7.8);
      const val = (h1 + h2 + h3 + h4) * attack * gain;
      addSample(startIdx + i, val * lPan, val * rPan);
    }
  }

  // 1. Subtle nocturnal ambient bed (very quiet warm D2/A2 drone beneath the Story)
  addHarmonicPad(0.1, manifest.durationSec - 0.2, [73.42, 110.0, 146.83], 0.032, 0);

  // 2. Lid opening soft whoosh
  addFilteredWhoosh(0.48, 1.9, 0.14, 140, 880);

  // 3. Map every choreography event into musical, ultra-refined UI feedback
  for (const ev of manifest.events || []) {
    switch (ev.type) {
      case 'hero_reveal':
        addHarmonicPad(ev.t, 2.6, [293.66, 440.0, 554.37, 659.25], 0.068, 0);
        break;
      case 'act_hero_hover':
        addHarmonicPad(ev.t + 0.35, 1.8, [329.63, 493.88, 659.25], 0.045, 0.12);
        break;
      case 'hero_words_sweep':
        addSoftClick(ev.t + 0.45, 580, 0.075, -0.35);
        addSoftClick(ev.t + 0.85, 660, 0.075, -0.1);
        addSoftClick(ev.t + 1.25, 740, 0.075, 0.15);
        addSoftClick(ev.t + 1.65, 880, 0.08, 0.35);
        break;
      case 'act_ground_scroll':
        addFilteredWhoosh(ev.t, 1.5, 0.12, 120, 620);
        break;
      case 'ground_lantern_sweep':
        addHarmonicPad(ev.t + 0.2, 2.8, [220.0, 329.63], 0.035, 0.22);
        break;
      case 'click_marcas':
        addSoftClick(ev.t, 760, 0.13, 0.1);
        break;
      case 'click_resultados':
        addSoftClick(ev.t, 840, 0.13, 0.18);
        break;
      case 'click_filter_saas':
        addSoftClick(ev.t, 700, 0.12, 0.2);
        break;
      case 'click_filter_all':
        addSoftClick(ev.t, 620, 0.11, 0.12);
        break;
      case 'open_case_3dop':
        addSoftClick(ev.t, 520, 0.15, -0.15);
        addFilteredWhoosh(ev.t + 0.04, 0.65, 0.1, 200, 1100);
        break;
      case 'close_case_3dop':
        addSoftClick(ev.t, 440, 0.13, 0.3);
        break;
      case 'hover_founder_portrait':
        addHarmonicPad(ev.t + 0.25, 1.6, [369.99, 554.37], 0.038, -0.25);
        break;
      case 'pluck_email_string':
        addPluckedString(ev.t + 0.45, 293.66, 0.14, -0.18);
        addPluckedString(ev.t + 1.15, 440.0, 0.13, 0.18);
        break;
      default:
        break;
    }
  }

  // Gentle fade-in (0.3s) and fade-out (0.8s) + soft limiter
  const fadeIn = Math.floor(0.3 * sampleRate);
  const fadeOut = Math.floor(0.8 * sampleRate);
  for (let i = 0; i < totalSamples; i++) {
    let g = 1;
    if (i < fadeIn) g *= i / fadeIn;
    if (i > totalSamples - fadeOut) g *= Math.max(0, (totalSamples - i) / fadeOut);
    left[i] = Math.tanh(left[i] * g * 1.15) * 0.85;
    right[i] = Math.tanh(right[i] * g * 1.15) * 0.85;
  }

  // Encode standard 44-byte RIFF PCM 16-bit Stereo WAV
  const numChannels = 2;
  const bitsPerSample = 16;
  const dataBytes = totalSamples * numChannels * (bitsPerSample / 8);
  const buffer = Buffer.alloc(44 + dataBytes);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28);
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const l16 = Math.max(-32768, Math.min(32767, Math.round(left[i] * 32767)));
    const r16 = Math.max(-32768, Math.min(32767, Math.round(right[i] * 32767)));
    buffer.writeInt16LE(l16, offset);
    buffer.writeInt16LE(r16, offset + 2);
    offset += 4;
  }

  await fs.writeFile(outWavPath, buffer);
}
