import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(CustomEase, ScrollTrigger);

/**
 * Exact CustomEase curves extracted from orchestrated.nl
 */
export const EASES = {
  copyReveal: CustomEase.create(
    'copyReveal',
    'M0,0 C0.11,0.494 0.073,0.674 0.282,0.813 0.468,0.936 0.679,1 1,1',
  ),
  vinnieInOut: CustomEase.create('vinnieInOut', 'M0,0 C0.2,0 0,1 1,1'),
  jorisInOut: CustomEase.create('jorisInOut', 'M0,0 C0.3,0 0.25,1 1,1'),
  jorisOut: CustomEase.create(
    'jorisOut',
    'M0,0 C0.1,0.495 0.105,0.715 0.25,0.845 0.405,0.978 0.505,1 1,1',
  ),
  jorisSpecialIn: CustomEase.create(
    'jorisSpecialIn',
    'M0,0 C0.3,0 0.405,0 0.618,0.118 0.8,0.22 0.95,0.624 1,1',
  ),
  magnetic: 'elastic.out(1, 0.45)',
} as const;
