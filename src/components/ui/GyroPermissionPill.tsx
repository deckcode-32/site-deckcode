import { useEffect, useState } from 'react';
import { gyroController } from '@/motion/gyroscopeController';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { subscribeWorld, worldState } from '@/motion/worldState';

/**
 * Cápsula minimalista de permissão do giroscópio exibida exclusivamente no iOS 13+
 * quando `DeviceOrientationEvent.requestPermission()` exige gesto do usuário.
 * Espelha visualmente o `SoundToggleWave` (`right-6 bottom-5`).
 */
export function GyroPermissionPill() {
  const [visible, setVisible] = useState(
    () => worldState.gyroNeedsPermission && worldState.gyroPermission === 'prompt',
  );

  useEffect(() => {
    const sync = () => {
      setVisible(worldState.gyroNeedsPermission && worldState.gyroPermission === 'prompt');
    };
    sync();
    return subscribeWorld(sync);
  }, []);

  if (!visible) return null;

  const handleEnable = () => {
    audioEngine.unlock();
    void gyroController.requestPermission();
  };

  return (
    <button
      type="button"
      onClick={handleEnable}
      aria-label="Ativar efeito parallax 3D por giroscópio"
      className="orc-glass ui-micro fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] left-5 z-[9500] flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-white/85 hover:text-white"
    >
      <svg
        viewBox="0 0 16 16"
        className="h-3.5 w-3.5 shrink-0 fill-none stroke-current"
        strokeWidth="1.4"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6" opacity="0.55" />
        <ellipse cx="8" cy="8" rx="6" ry="2.6" />
        <ellipse cx="8" cy="8" rx="2.6" ry="6" />
        <circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none" />
      </svg>
      <span>ATIVAR 3D</span>
    </button>
  );
}
