export type ProjectCategory = 'alterdata-saas' | 'eventos' | 'institucional' | 'cultura';

export interface ProjectHighlight {
  title: string;
  description: string;
}

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface ProjectVideoAsset {
  desktop: string;
  mobile: string;
  poster: string;
  caption: string;
  aspect: number; // width / height, e.g. 16 / 9
}

export interface ProjectGridPlacement {
  align: 'left' | 'right' | 'center';
  widthClass: string;
  aspect: number;
  shiftClass?: string;
}

export interface ProjectCaseDetail {
  slug: string;
  title: string;
  shortTitle: string;
  displayLines: [string, string];
  client: string;
  category: ProjectCategory;
  categoryLabel: string;
  tagline: string;
  liveUrl: string;
  screenshot: string;
  sceneImage: string;
  clientLogo?: string;
  isAlterdataAttribution?: boolean;
  cardGradient: {
    from: string;
    via: string;
    to: string;
  };
  shaderAccentRgb: [number, number, number];
  headline: string;
  introParagraphs: string[];
  highlights: ProjectHighlight[];
  closingParagraph: string;
  metrics?: ProjectMetric[];
  stack: string[];
  // Live captured WebGL video showcase assets (matching orchestrated.nl performance budget)
  videoDesktop: string;
  videoMobile: string;
  posterWebp: string;
  caseVideos: ProjectVideoAsset[];
  gridLayout: ProjectGridPlacement;
}
