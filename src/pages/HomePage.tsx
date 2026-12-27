import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SeoHead } from '@/components/ui/SeoHead';
import { BRAND } from '@/data/brand';
import { FAQS } from '@/data/faqs';
import { getMainLenis, useMainLenis } from '@/hooks/useDualLenis';
import { HeroSceneEngine } from '@/webgl/hero/HeroSceneEngine';
import { GroundRaymarchEngine } from '@/webgl/ground/GroundRaymarchEngine';
import { ClothGalleryEngine } from '@/webgl/cloth/ClothGalleryEngine';
import { PreloaderScreen } from '@/components/preloader/PreloaderScreen';
import { TopChrome } from '@/components/chrome/TopChrome';
import { HeroOrchestrated } from '@/sections/orchestrated/HeroOrchestrated';
import { ManifestoSection } from '@/sections/orchestrated/ManifestoSection';
import { CollaborationsSection } from '@/sections/orchestrated/CollaborationsSection';
import { SelectedWorkSection } from '@/sections/orchestrated/SelectedWorkSection';
import { WorkingTogetherSection } from '@/sections/orchestrated/WorkingTogetherSection';
import { WhatIDoFooterSection } from '@/sections/orchestrated/WhatIDoFooterSection';
import type { ProjectCaseDetail } from '@/types/project';
import { ShowreelModal } from '@/components/overlays/ShowreelModal';
import { CreditsModal } from '@/components/overlays/CreditsModal';
import { CaseStudyModal } from '@/components/overlays/CaseStudyModal';
import { SoundToggleWave } from '@/components/audio/SoundToggleWave';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { getProjectBySlug } from '@/data/projects';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { notifyWorldChange, worldState } from '@/motion/worldState';

export function HomePage({ initialCaseSlug }: { initialCaseSlug?: string } = {}) {
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const groundCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const clothCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [clothEngine, setClothEngine] = useState<ClothGalleryEngine | null>(null);
  const [assetProgress, setAssetProgress] = useState(0);
  const [preloaderReady, setPreloaderReady] = useState(false);
  const [showreelOpen, setShowreelOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [activeCase, setActiveCase] = useState<ProjectCaseDetail | null>(() =>
    initialCaseSlug ? getProjectBySlug(initialCaseSlug) ?? null : null,
  );

  useMainLenis(true);

  // Mount Hero 3D WebGL2 Engine + Ground Raymarcher Engine + Cloth Gallery WebGL2 Engine
  useEffect(() => {
    const heroCanvas = heroCanvasRef.current;
    const groundCanvas = groundCanvasRef.current;
    const clothCanvas = clothCanvasRef.current;

    const heroEngine = heroCanvas ? new HeroSceneEngine(heroCanvas, (r) => setAssetProgress(r)) : null;
    const groundEngine = groundCanvas ? new GroundRaymarchEngine(groundCanvas) : null;
    const cloth = clothCanvas ? new ClothGalleryEngine(clothCanvas, 'VER CASE  +') : null;
    setClothEngine(cloth);

    return () => {
      delete document.documentElement.dataset.overlayOpen;
      delete document.documentElement.dataset.caseOpen;
      worldState.overlay = null;
      worldState.caseOpen = false;
      heroEngine?.dispose();
      groundEngine?.dispose();
      cloth?.dispose();
      setClothEngine(null);
    };
  }, []);

  // Sync overlay & ItemMorph caseOpen lock state into worldState + HTML attribute
  useEffect(() => {
    const nextOverlay = activeCase ? 'case' : showreelOpen ? 'showreel' : creditsOpen ? 'credits' : null;
    worldState.overlay = nextOverlay;
    worldState.caseOpen = Boolean(activeCase);
    worldState.caseSlug = activeCase?.slug ?? null;

    if (activeCase) {
      document.documentElement.dataset.caseOpen = 'true';
      getMainLenis()?.stop();
    } else {
      delete document.documentElement.dataset.caseOpen;
    }

    if (nextOverlay) {
      document.documentElement.dataset.overlayOpen = 'true';
      getMainLenis()?.stop();
    } else {
      delete document.documentElement.dataset.overlayOpen;
      getMainLenis()?.start();
    }
    notifyWorldChange();
  }, [activeCase, showreelOpen, creditsOpen]);

  const handleOpenCase = useCallback(
    (project: ProjectCaseDetail) => {
      audioEngine.unlock();
      audioEngine.trigger('caseIn');
      clothEngine?.startMorphOpen(project.slug);
      window.setTimeout(() => {
        setActiveCase(project);
      }, 170);
    },
    [clothEngine],
  );

  const handleCloseCase = useCallback(() => {
    setActiveCase(null);
    clothEngine?.finishMorphClose();
  }, [clothEngine]);

  // First global pointer/key gesture unlocks Web Audio smoothly
  useEffect(() => {
    const unlockOnce = () => {
      audioEngine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  const handleOpenShowreel = useCallback(() => {
    audioEngine.trigger('reelIn');
    setShowreelOpen(true);
  }, []);

  const handleCloseShowreel = useCallback(() => {
    audioEngine.trigger('reelOut');
    setShowreelOpen(false);
  }, []);

  const handleOpenCredits = useCallback(() => {
    audioEngine.trigger('creditsIn');
    setCreditsOpen(true);
  }, []);

  const handleCloseCredits = useCallback(() => {
    audioEngine.trigger('creditsOut');
    setCreditsOpen(false);
  }, []);

  const jsonLd = useMemo(
    () => [
      {
        '@type': 'Organization',
        '@id': `${BRAND.domain}/#organization`,
        name: BRAND.name,
        url: `${BRAND.domain}/`,
        logo: `${BRAND.domain}/favicon.png`,
        founder: { '@type': 'Person', name: BRAND.founder },
      },
      {
        '@type': 'WebSite',
        '@id': `${BRAND.domain}/#website`,
        url: `${BRAND.domain}/`,
        name: BRAND.name,
        inLanguage: 'pt-BR',
        publisher: { '@id': `${BRAND.domain}/#organization` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQS.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      },
    ],
    [],
  );

  return (
    <>
      <SeoHead
        title="DeckCode — Sites Imersivos, WebGL 3D & Sistemas Sob Medida"
        description="Desenvolvimento de sites modernos, experiências WebGL 3D, animações GSAP e sistemas web de alta performance. Por Caio Moura — Teresópolis, RJ."
        path="/"
        jsonLd={jsonLd}
      />

      {/* Fullscreen Fixed Ground Raymarcher WebGL2 (Cursor Lantern + Moonlit Rock Relief under #0A0A0A veil) */}
      <canvas
        ref={groundCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] h-full w-full"
      />

      {/* Fullscreen Fixed WebGL2 Hero 3D Scene (Moonlit Rocky Canyon + 3D DeckCode Logo + Bokeh + Post) */}
      <canvas
        ref={heroCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[2] h-full w-full"
      />

      {/* Fullscreen Fixed WebGL2 Cloth Gallery + Portrait Engine (GPU 32xRows Cloth + Oil-Sheen + Glass-in-WebGL) */}
      <canvas
        ref={clothCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[15] h-full w-full"
      />

      {/* Preloader (#000000 + LOADING + DeckCode Emblem + 0->100 + Sound Unlock) */}
      <PreloaderScreen
        assetProgress={assetProgress}
        onComplete={() => setPreloaderReady(true)}
      />

      {/* Persistent Minimalist Top Chrome + Magnetic Availability Pill */}
      <TopChrome onOpenCredits={handleOpenCredits} />

      {/* Main Scroll Flow (fades cleanly while Case Modal is open so ONLY moonlit rocks show around the inset edges!) */}
      <div
        className={`relative z-10 transition-opacity duration-300 ${
          activeCase ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <HeroOrchestrated ready={preloaderReady} onOpenShowreel={handleOpenShowreel} />
        <ManifestoSection />
        <CollaborationsSection />
        <SelectedWorkSection clothEngine={clothEngine} onOpenCase={handleOpenCase} />
        <WorkingTogetherSection />
        <WhatIDoFooterSection clothEngine={clothEngine} onOpenCredits={handleOpenCredits} />
      </div>

      {/* Overlays */}
      <CaseStudyModal project={activeCase} onClose={handleCloseCase} />
      <ShowreelModal open={showreelOpen} onClose={handleCloseShowreel} />
      <CreditsModal open={creditsOpen} onClose={handleCloseCredits} />

      {/* Persistent Audio Sine-Wave Toggle & Custom Cursor */}
      <SoundToggleWave />
      <CustomCursor />
    </>
  );
}
