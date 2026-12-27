export type ShaderPresetId =
  | 'heroVolumetricGrid'
  | 'flutedGlassCurtain'
  | 'sectionCornerGlow'
  | 'radialPulseCard'
  | 'auroraRibbon'
  | 'cardChromaticMesh'
  | 'horizonGlowFooter';

export interface ShaderSurfaceProps {
  preset: ShaderPresetId;
  className?: string;
  /** Optional custom RGB (0..1) accent override for card-level differentiation */
  accentRgb?: [number, number, number];
  /** Track pointer globally (window) or locally (element bounding box) */
  pointerScope?: 'window' | 'local';
  /** Motion speed multiplier */
  speed?: number;
  /** CSS fallback gradient if WebGL is unavailable or reduced motion is active */
  fallbackClassName?: string;
}
