import { notifyWorldChange, worldState } from '@/motion/worldState';

interface DeviceOrientationEventWithPermission extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface DeviceOrientationConstructorWithPermission {
  new (type: string, eventInitDict?: DeviceOrientationEventInit): DeviceOrientationEvent;
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const MAX_TILT_X_DEG = 22;
const MAX_TILT_Y_DEG = 18;
// Taxa temporal lenta de auto-recalibração (s⁻¹): segura o parallax firme enquanto
// o usuário inclina o celular (~14s para re-centralizar gradualmente ao mudar de postura).
const BASELINE_DRIFT_PER_SEC = 0.07;
const ABSOLUTE_FALLBACK_DELAY_MS = 600;

export function isCoarseMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const hasMatchMedia = typeof window.matchMedia === 'function';
  const coarse = hasMatchMedia && window.matchMedia('(pointer: coarse)').matches;
  const noHover = hasMatchMedia && window.matchMedia('(hover: none)').matches;
  const narrowTouch =
    window.innerWidth < 768 &&
    typeof navigator !== 'undefined' &&
    navigator.maxTouchPoints > 0;
  return Boolean(coarse || noHover || narrowTouch);
}

/**
 * Mapeia (beta, gamma) considerando a rotação atual da tela (0°, 90°, -90°/270°, 180°).
 * Retorna ângulos em graus onde:
 * - x positivo = inclinar aparelho para a direita
 * - y positivo = inclinar aparelho para trás/baixo
 */
export function mapOrientationToAxes(
  beta: number,
  gamma: number,
  screenAngle: number,
): { x: number; y: number } {
  const normalizedAngle = ((Math.round(screenAngle / 90) * 90) % 360 + 360) % 360;
  if (normalizedAngle === 90) {
    return { x: beta, y: -gamma };
  }
  if (normalizedAngle === 270) {
    return { x: -beta, y: gamma };
  }
  if (normalizedAngle === 180) {
    return { x: -gamma, y: -beta };
  }
  return { x: gamma, y: beta };
}

/**
 * Diferença angular mínima em [-180, 180] para evitar saltos bruscos no wrap ±180°.
 */
export function shortestAngleDelta(current: number, baseline: number): number {
  let delta = ((current - baseline + 180) % 360) - 180;
  if (delta < -180) delta += 360;
  return delta;
}

/**
 * Normalização suave via tanh garantindo saída estritamente em (-1, 1) sem travamento seco.
 */
export function softNormalizeTilt(deltaDeg: number, maxTiltDeg: number): number {
  if (!Number.isFinite(deltaDeg) || maxTiltDeg <= 0) return 0;
  return Math.tanh(deltaDeg / maxTiltDeg);
}

function getScreenAngle(): number {
  if (typeof window === 'undefined') return 0;
  const orientationAngle = window.screen?.orientation?.angle;
  if (typeof orientationAngle === 'number' && Number.isFinite(orientationAngle)) {
    return orientationAngle;
  }
  const legacyOrientation = (window as unknown as { orientation?: number }).orientation;
  return typeof legacyOrientation === 'number' && Number.isFinite(legacyOrientation)
    ? legacyOrientation
    : 0;
}

function getOrientationConstructor(): DeviceOrientationConstructorWithPermission | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { DeviceOrientationEvent?: DeviceOrientationConstructorWithPermission })
    .DeviceOrientationEvent;
}

export class GyroscopeController {
  private started = false;
  private listening = false;
  private listeningAbsolute = false;
  private receivedStandardEvent = false;
  private hasBaseline = false;
  private baseX = 0;
  private baseY = 0;
  private lastMappedX = 0;
  private lastMappedY = 0;
  private targetX = 0;
  private targetY = 0;
  private prevTargetX = 0;
  private prevTargetY = 0;
  private rafId = 0;
  private absoluteFallbackTimer: number | null = null;
  private permissionInFlight: Promise<boolean> | null = null;
  private waitingForGesture = false;
  private prevTime = 0;

  public start(): void {
    if (this.started || typeof window === 'undefined') return;

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      worldState.gyroSupported = false;
      worldState.gyroNeedsPermission = false;
      worldState.gyroPermission = 'unsupported';
      worldState.gyroActive = false;
      return;
    }

    if (!isCoarseMobileDevice()) {
      return;
    }

    this.started = true;
    const OrientationCtor = getOrientationConstructor();
    if (!OrientationCtor) {
      worldState.gyroSupported = false;
      worldState.gyroNeedsPermission = false;
      worldState.gyroPermission = 'unsupported';
      notifyWorldChange();
      return;
    }

    window.addEventListener('orientationchange', this.handleOrientationChange, { passive: true });
    window.addEventListener('touchmove', this.handleTouchFallback, { passive: true });
    this.prevTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);

    const requiresPermission = typeof OrientationCtor.requestPermission === 'function';
    if (requiresPermission) {
      worldState.gyroSupported = true;
      worldState.gyroNeedsPermission = true;
      worldState.gyroPermission = 'prompt';
      // Escuta imediatamente caso o navegador/WebView já emita leituras e solicita silenciosamente no primeiro toque
      this.attachSensorListener();
      this.attachFirstGestureListener();
      notifyWorldChange();
      return;
    }

    worldState.gyroSupported = true;
    worldState.gyroNeedsPermission = false;
    worldState.gyroPermission = 'granted';
    this.attachSensorListener();
    notifyWorldChange();
  }

  /**
   * Deve ser chamado sincronamente dentro de um evento click/touchend no iOS 13+.
   */
  public requestPermission(): Promise<boolean> {
    if (typeof window === 'undefined') return Promise.resolve(false);
    const OrientationCtor = getOrientationConstructor();
    if (!OrientationCtor) {
      worldState.gyroSupported = false;
      worldState.gyroNeedsPermission = false;
      worldState.gyroPermission = 'unsupported';
      notifyWorldChange();
      return Promise.resolve(false);
    }

    if (typeof OrientationCtor.requestPermission !== 'function') {
      worldState.gyroSupported = true;
      worldState.gyroNeedsPermission = false;
      worldState.gyroPermission = 'granted';
      this.attachSensorListener();
      notifyWorldChange();
      return Promise.resolve(true);
    }

    if (this.permissionInFlight) {
      return this.permissionInFlight;
    }

    const req = OrientationCtor.requestPermission()
      .then((result) => {
        this.permissionInFlight = null;
        if (result === 'granted') {
          this.detachFirstGestureListener();
          worldState.gyroPermission = 'granted';
          worldState.gyroNeedsPermission = false;
          this.recalibrate();
          this.attachSensorListener();
          notifyWorldChange();
          return true;
        }
        this.detachFirstGestureListener();
        worldState.gyroPermission = 'denied';
        worldState.gyroNeedsPermission = false;
        notifyWorldChange();
        return false;
      })
      .catch(() => {
        this.permissionInFlight = null;
        // NotAllowedError pode ocorrer se o gesto não for aceito pelo Safari; mantém o listener
        // para que o próximo toque real do usuário possa solicitar novamente.
        return false;
      });

    this.permissionInFlight = req;
    return req;
  }

  public recalibrate(): void {
    this.hasBaseline = false;
    this.targetX = 0;
    this.targetY = 0;
    this.prevTargetX = 0;
    this.prevTargetY = 0;
  }

  public stop(): void {
    if (!this.started && !this.listening && !this.listeningAbsolute) return;
    if (typeof window !== 'undefined') {
      window.removeEventListener('deviceorientation', this.onOrientation as EventListener);
      window.removeEventListener(
        'deviceorientationabsolute',
        this.onAbsoluteOrientation as EventListener,
      );
      window.removeEventListener('orientationchange', this.handleOrientationChange);
      window.removeEventListener('touchmove', this.handleTouchFallback);
    }
    if (this.absoluteFallbackTimer !== null) {
      window.clearTimeout(this.absoluteFallbackTimer);
      this.absoluteFallbackTimer = null;
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.detachFirstGestureListener();
    this.started = false;
    this.listening = false;
    this.listeningAbsolute = false;
    this.receivedStandardEvent = false;
    this.hasBaseline = false;
    this.permissionInFlight = null;
    this.targetX = 0;
    this.targetY = 0;
    this.prevTargetX = 0;
    this.prevTargetY = 0;
    worldState.gyroActive = false;
    worldState.gyroX = 0;
    worldState.gyroY = 0;
    worldState.gyroVel = 0;
    worldState.touchFallbackX = 0;
    worldState.touchFallbackY = 0;
  }

  private handleFirstGesture = () => {
    if (!worldState.gyroNeedsPermission || worldState.gyroPermission !== 'prompt') {
      this.detachFirstGestureListener();
      return;
    }
    void this.requestPermission();
  };

  private attachFirstGestureListener(): void {
    if (this.waitingForGesture || typeof window === 'undefined') return;
    this.waitingForGesture = true;
    window.addEventListener('touchend', this.handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', this.handleFirstGesture, { capture: true, passive: true });
  }

  private detachFirstGestureListener(): void {
    if (!this.waitingForGesture || typeof window === 'undefined') return;
    this.waitingForGesture = false;
    window.removeEventListener('touchend', this.handleFirstGesture, { capture: true });
    window.removeEventListener('click', this.handleFirstGesture, { capture: true });
  }

  private attachSensorListener(): void {
    if (this.listening || typeof window === 'undefined') return;
    this.listening = true;
    this.receivedStandardEvent = false;
    window.addEventListener('deviceorientation', this.onOrientation as EventListener, {
      passive: true,
    });

    // Fallback para builds Android/WebView onde apenas deviceorientationabsolute emite leituras
    if ('ondeviceorientationabsolute' in window && !this.listeningAbsolute) {
      this.absoluteFallbackTimer = window.setTimeout(() => {
        this.absoluteFallbackTimer = null;
        if (!this.started || this.receivedStandardEvent || this.listeningAbsolute) return;
        this.listeningAbsolute = true;
        window.addEventListener(
          'deviceorientationabsolute',
          this.onAbsoluteOrientation as EventListener,
          { passive: true },
        );
      }, ABSOLUTE_FALLBACK_DELAY_MS);
    }
  }

  private handleOrientationChange = () => {
    this.recalibrate();
  };

  private handleTouchFallback = (e: TouchEvent) => {
    if (worldState.gyroActive || e.touches.length === 0) return;
    const touch = e.touches[0];
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    worldState.touchFallbackX = Math.max(-1, Math.min(1, (touch.clientX / w) * 2 - 1));
    worldState.touchFallbackY = Math.max(-1, Math.min(1, (touch.clientY / h) * 2 - 1));
  };

  private onOrientation = (e: DeviceOrientationEventWithPermission) => {
    this.processOrientationEvent(e, false);
  };

  private onAbsoluteOrientation = (e: DeviceOrientationEventWithPermission) => {
    if (this.receivedStandardEvent) return;
    this.processOrientationEvent(e, true);
  };

  private processOrientationEvent(
    e: DeviceOrientationEventWithPermission,
    isAbsoluteFallback: boolean,
  ): void {
    if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;

    // Ignora evento sintético inicial (0, 0, 0) emitido por alguns Android WebViews antes do sensor real
    if (
      !this.hasBaseline &&
      e.beta === 0 &&
      e.gamma === 0 &&
      (e.alpha === 0 || e.alpha === null || e.alpha === undefined)
    ) {
      return;
    }

    if (!isAbsoluteFallback) {
      this.receivedStandardEvent = true;
      if (this.absoluteFallbackTimer !== null) {
        window.clearTimeout(this.absoluteFallbackTimer);
        this.absoluteFallbackTimer = null;
      }
      if (this.listeningAbsolute && typeof window !== 'undefined') {
        this.listeningAbsolute = false;
        window.removeEventListener(
          'deviceorientationabsolute',
          this.onAbsoluteOrientation as EventListener,
        );
      }
    }

    const mapped = mapOrientationToAxes(e.beta as number, e.gamma as number, getScreenAngle());
    this.lastMappedX = mapped.x;
    this.lastMappedY = mapped.y;

    if (!this.hasBaseline) {
      this.baseX = mapped.x;
      this.baseY = mapped.y;
      this.hasBaseline = true;
      this.targetX = 0;
      this.targetY = 0;
      this.prevTargetX = 0;
      this.prevTargetY = 0;
      if (!worldState.gyroActive) {
        worldState.gyroActive = true;
        notifyWorldChange();
      }
      return;
    }

    const dx = shortestAngleDelta(mapped.x, this.baseX);
    const dy = shortestAngleDelta(mapped.y, this.baseY);

    this.prevTargetX = this.targetX;
    this.prevTargetY = this.targetY;
    this.targetX = softNormalizeTilt(dx, MAX_TILT_X_DEG);
    this.targetY = softNormalizeTilt(dy, MAX_TILT_Y_DEG);

    const deltaVel = Math.hypot(
      this.targetX - this.prevTargetX,
      this.targetY - this.prevTargetY,
    );
    worldState.gyroVel = Math.min(1, Math.max(worldState.gyroVel, deltaVel * 6.5));

    if (!worldState.gyroActive) {
      worldState.gyroActive = true;
      notifyWorldChange();
    }
  }

  private tick = () => {
    if (!this.started) return;
    this.rafId = requestAnimationFrame(this.tick);

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.prevTime) / 1000));
    this.prevTime = now;

    // Auto-recalibração temporal (independente de Hz do sensor: 60Hz, 120Hz, etc.)
    if (this.hasBaseline) {
      const driftAlpha = 1 - Math.exp(-BASELINE_DRIFT_PER_SEC * dt);
      const dx = shortestAngleDelta(this.lastMappedX, this.baseX);
      const dy = shortestAngleDelta(this.lastMappedY, this.baseY);
      this.baseX += dx * driftAlpha;
      this.baseY += dy * driftAlpha;
      this.targetX = softNormalizeTilt(shortestAngleDelta(this.lastMappedX, this.baseX), MAX_TILT_X_DEG);
      this.targetY = softNormalizeTilt(shortestAngleDelta(this.lastMappedY, this.baseY), MAX_TILT_Y_DEG);
    }

    const alpha = 1 - Math.exp(-10 * dt);
    worldState.gyroX += (this.targetX - worldState.gyroX) * alpha;
    worldState.gyroY += (this.targetY - worldState.gyroY) * alpha;
    worldState.gyroVel *= Math.pow(0.04, dt);
    if (worldState.gyroVel < 0.002) worldState.gyroVel = 0;
  };
}

export const gyroController = new GyroscopeController();
