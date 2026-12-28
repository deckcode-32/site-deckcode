import { useEffect, useRef, useState } from 'react';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { subscribeWorld, worldState } from '@/motion/worldState';

/**
 * Exact persistent bottom-right MUTE button with 40x28 animated sine-wave canvas
 * matching orchestrated.nl (`snd-power`).
 */
export function SoundToggleWave() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [muted, setMuted] = useState(worldState.muted);
  const [unlocked, setUnlocked] = useState(worldState.audioUnlocked);

  useEffect(() => {
    return subscribeWorld(() => {
      setMuted(worldState.muted);
      setUnlocked(worldState.audioUnlocked);
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 40;
    const height = 28;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let phase = 0;
    let amp = 0;

    const render = () => {
      const mutedNow = worldState.muted;
      // Show gentle alive sine wave unless explicitly muted (matching orchestrated.nl's MUTE wave at initial load)
      const targetAmp = mutedNow ? 0.25 : 2.8 + worldState.audioEnergy * 3.6;
      amp += (targetAmp - amp) * 0.09;
      phase += mutedNow ? 0.015 : 0.075 + worldState.audioEnergy * 0.05;

      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.strokeStyle = mutedNow ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';

      const midY = height / 2;
      for (let x = 2; x <= width - 2; x++) {
        const norm = (x - 2) / (width - 4);
        const envelope = Math.sin(norm * Math.PI);
        const y = midY + Math.sin(norm * Math.PI * 2.6 - phase) * amp * envelope;
        if (x === 2) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const label = muted ? 'ATIVAR' : 'MUTE';

  return (
    <button
      type="button"
      onClick={() => audioEngine.toggleMute()}
      aria-label={muted || !unlocked ? 'Ativar som' : 'Silenciar som'}
      aria-pressed={!muted && unlocked}
      className="fixed right-4 bottom-4 z-[9500] flex cursor-pointer items-center gap-2 rounded-full border border-white/12 bg-[#05070A]/78 px-3 py-1 text-white/80 backdrop-blur-md transition-opacity hover:text-white md:right-9 md:bottom-7 md:gap-2.5 md:rounded-none md:border-0 md:bg-transparent md:px-2 md:py-1 md:backdrop-blur-none"
    >
      <span className="ui-micro tracking-[0.1em]">{label}</span>
      <canvas ref={canvasRef} className="h-[28px] w-[40px]" />
    </button>
  );
}
