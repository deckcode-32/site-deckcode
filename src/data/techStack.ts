import type { TechItem } from '@/types/content';

import cssIcon from '@/assets/tech/logo-css.svg';
import figmaIcon from '@/assets/tech/logo-figma.svg';
import htmlIcon from '@/assets/tech/logo-html.svg';
import jsIcon from '@/assets/tech/logo-javascript.svg';
import joomlaIcon from '@/assets/tech/logo-joomla.svg';
import phpIcon from '@/assets/tech/logo-php.svg';
import threeIcon from '@/assets/tech/logo-threeJs.svg';
import uikitIcon from '@/assets/tech/logo-uikit.svg';
import wordpressIcon from '@/assets/tech/logo-wordpress.svg';
import yoothemeIcon from '@/assets/tech/logo-yootheme.svg';

export const TECH_STACK: TechItem[] = [
  { id: 'css', name: 'CSS 3', iconUrl: cssIcon, category: 'core' },
  { id: 'figma', name: 'Figma', iconUrl: figmaIcon, category: 'core' },
  { id: 'html', name: 'HTML 5', iconUrl: htmlIcon, category: 'core' },
  { id: 'js', name: 'JavaScript', iconUrl: jsIcon, category: 'core' },
  { id: 'joomla', name: 'Joomla', iconUrl: joomlaIcon, category: 'core' },
  { id: 'php', name: 'PHP', iconUrl: phpIcon, category: 'core' },
  { id: 'threejs', name: 'Three.js', iconUrl: threeIcon, category: 'core' },
  { id: 'uikit', name: 'UIkit', iconUrl: uikitIcon, category: 'core' },
  { id: 'wordpress', name: 'WordPress', iconUrl: wordpressIcon, category: 'core' },
  { id: 'yootheme', name: 'YOOtheme', iconUrl: yoothemeIcon, category: 'core' },
  { id: 'react', name: 'React', badge: '⚛', category: 'modern' },
  { id: 'typescript', name: 'TypeScript', badge: 'TS', category: 'modern' },
  { id: 'gsap', name: 'GSAP', badge: 'GS', category: 'modern' },
  { id: 'webgl', name: 'GLSL Shaders', badge: 'GL', category: 'modern' },
  { id: 'tailwind', name: 'Tailwind CSS', badge: 'TW', category: 'modern' },
];
