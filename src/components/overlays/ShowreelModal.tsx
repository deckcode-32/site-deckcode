import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { EASES } from '@/motion/eases';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode } from '@/motion/worldState';

interface ShowreelModalProps {
  open: boolean;
  onClose: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Fullscreen Showreel Player Dialog matching orchestrated.nl (`dialog "Showreel"`):
 * - Plays over the live blurred 3D terrain scene
 * - Rounded 16:9 dark cinema frame + bottom glass control pill (timecode, seek slider, play/pause, mute)
 * - Top-right circular glass X close button
 */
export function ShowreelModal({ open, onClose }: ShowreelModalProps) {
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(34);
  const [paused, setPaused] = useState(false);
  const [videoMuted, setVideoMuted] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKey);

    if (backdropRef.current) {
      gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: EASES.jorisOut });
    }
    if (frameRef.current) {
      gsap.fromTo(
        frameRef.current,
        { opacity: 0, scale: 0.94, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: 0.65, ease: EASES.jorisInOut },
      );
    }

    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => {});
      setPaused(false);
    }

    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const src = isMobile ? '/media/showreel-mobile.mp4' : '/media/showreel.mp4';

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = videoRef.current;
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (v) v.currentTime = val;
  };

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label="Showreel DeckCode"
      className="fixed inset-0 z-[9200] flex items-center justify-center bg-black/55 px-4 py-12 backdrop-blur-md md:px-10"
      onClick={onClose}
    >
      {/* Top-right circular glass close button matching orchestrated.nl */}
      <button
        type="button"
        onClick={onClose}
        onPointerEnter={() => {
          setCursorMode('ring');
          audioEngine.trigger('hover', 0.9);
        }}
        onPointerLeave={() => setCursorMode('default')}
        aria-label="Fechar Showreel"
        className="orc-glass fixed top-6 right-6 z-20 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-white md:top-8 md:right-10"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 stroke-current" strokeWidth="1.5" fill="none">
          <path d="M3 3L13 13M13 3L3 13" strokeLinecap="round" />
        </svg>
      </button>

      {/* Rounded 16:9 Cinema Frame */}
      <div
        ref={frameRef}
        onClick={(e) => e.stopPropagation()}
        className="relative aspect-video w-full max-w-[1040px] overflow-hidden rounded-[16px] border border-white/12 bg-black shadow-[0_24px_90px_rgba(0,0,0,0.75)]"
      >
        <video
          ref={videoRef}
          src={src}
          playsInline
          loop
          muted={videoMuted}
          onClick={togglePlay}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 34)}
          className="h-full w-full cursor-pointer object-cover"
        />

        {/* Bottom Glass Control Bar matching orchestrated.nl Showreel Player */}
        <div className="orc-glass-active absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-full px-5 py-2.5 text-white">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={paused ? 'Reproduzir' : 'Pausar'}
            className="flex h-6 w-6 cursor-pointer items-center justify-center text-white/90 hover:text-white"
          >
            {paused ? (
              <svg viewBox="0 0 12 14" className="ml-0.5 h-3 w-3 fill-current">
                <path d="M1 1.2L11 7L1 12.8V1.2Z" />
              </svg>
            ) : (
              <svg viewBox="0 0 12 14" className="h-3 w-3 fill-current">
                <rect x="1.5" y="1" width="3" height="12" rx="1" />
                <rect x="7.5" y="1" width="3" height="12" rx="1" />
              </svg>
            )}
          </button>

          <span className="tabular-nums text-[12px] font-medium text-white/85">
            {formatTime(currentTime)}
          </span>

          <input
            type="range"
            min={0}
            max={duration || 34}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Linha do tempo do Showreel"
            className="h-1 w-32 cursor-pointer appearance-none rounded-full bg-white/25 accent-white sm:w-48"
          />

          <span className="tabular-nums text-[12px] text-white/50">{formatTime(duration)}</span>

          <button
            type="button"
            onClick={() => setVideoMuted((m) => !m)}
            aria-label={videoMuted ? 'Ativar áudio do vídeo' : 'Silenciar vídeo'}
            className="ui-micro cursor-pointer text-white/75 hover:text-white"
          >
            {videoMuted ? 'OFF' : 'ON'}
          </button>
        </div>
      </div>
    </div>
  );
}
