export type PageZone = 'hero' | 'content' | 'work' | 'contact';
export type ActiveOverlay = null | 'credits' | 'showreel' | 'case';
export type CursorMode = 'default' | 'ring' | 'case' | 'hidden';
export type GyroPermissionState = 'idle' | 'prompt' | 'granted' | 'denied' | 'unsupported';

export interface MorphRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface WorldState {
  // Preloader & intro
  loadProgress: number;
  preloaderDone: boolean;
  introProgress: number;

  // Scroll & zones
  scrollY: number;
  scrollVel: number;
  smoothScrollVel: number;
  scrollProgress: number;
  heroProgress: number; // 0 in hero -> 1 past hero into manifesto
  zone: PageZone;

  // Pointer & cursor
  cursorX: number;
  cursorY: number;
  cursorNx: number; // 0..1
  cursorNy: number; // 0..1
  cursorSpeed: number; // 0..1 smoothed
  pointerFine: boolean;
  pointerInside: boolean;
  lastPointerMoveMs: number;
  cursorMode: CursorMode;
  cursorLabel: string;

  // Gyroscope (mobile parallax)
  gyroSupported: boolean;
  gyroNeedsPermission: boolean;
  gyroPermission: GyroPermissionState;
  gyroActive: boolean;
  gyroX: number; // -1..1 left..right
  gyroY: number; // -1..1 forward/up..back/down
  gyroVel: number; // 0..1 angular energy
  touchFallbackX: number; // -1..1 smooth mobile fallback before gyro activation
  touchFallbackY: number;

  // Interactive WebGL states
  clothIn: number; // 0..1
  activeClothId: string | null;
  logoHovered: boolean;
  dispersed: boolean;
  heroBlur: number; // 0..1

  // Overlays & ItemMorph case opening
  overlay: ActiveOverlay;
  caseOpen: boolean;
  caseSlug: string | null;
  caseMorphProgress: number; // 0..1
  caseSourceRect: MorphRect | null;
  caseScrollY: number;
  caseScrollVel: number;
  casePull: number; // 0..1 overscroll pull-to-close

  // Audio state
  audioUnlocked: boolean;
  muted: boolean;
  audioEnergy: number; // 0..1 for sine wave visual
}

type Listener = () => void;
const listeners = new Set<Listener>();

export const worldState: WorldState = {
  loadProgress: 0,
  preloaderDone: false,
  introProgress: 0,

  scrollY: 0,
  scrollVel: 0,
  smoothScrollVel: 0,
  scrollProgress: 0,
  heroProgress: 0,
  zone: 'hero',

  cursorX: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 640,
  cursorY: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 360,
  cursorNx: 0.5,
  cursorNy: 0.5,
  cursorSpeed: 0,
  pointerFine:
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: fine)').matches
      : true,
  pointerInside: false,
  lastPointerMoveMs: 0,
  cursorMode: 'default',
  cursorLabel: '',

  gyroSupported: false,
  gyroNeedsPermission: false,
  gyroPermission: 'idle',
  gyroActive: false,
  gyroX: 0,
  gyroY: 0,
  gyroVel: 0,
  touchFallbackX: 0,
  touchFallbackY: 0,

  clothIn: 0,
  activeClothId: null,
  logoHovered: false,
  dispersed: false,
  heroBlur: 0,

  overlay: null,
  caseOpen: false,
  caseSlug: null,
  caseMorphProgress: 0,
  caseSourceRect: null,
  caseScrollY: 0,
  caseScrollVel: 0,
  casePull: 0,

  audioUnlocked: false,
  muted: false,
  audioEnergy: 0,
};

export function notifyWorldChange(): void {
  listeners.forEach((fn) => fn());
}

export function subscribeWorld(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function setCursorMode(mode: CursorMode, label = ''): void {
  if (worldState.cursorMode === mode && worldState.cursorLabel === label) return;
  worldState.cursorMode = mode;
  worldState.cursorLabel = label;
  notifyWorldChange();
}
