import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createDeckCodeLogoGroup } from './createDeckCodeLogoMeshes';
import { createDeckCodeStudioEnv } from './studioEnvironment';
import { DeckCodeMark } from '@/components/ui/DeckCodeLogo';
import { useInViewport } from '@/hooks/useInViewport';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface DeckCodeWave3DProps {
  className?: string;
  /** 'hero' = proporção exata da Referência 1 abaixo de DECK CODE; 'cases' = destaque no canto inf-dir */
  variant?: 'hero' | 'cases';
}

export function DeckCodeWave3D({
  className = '',
  variant = 'hero',
}: DeckCodeWave3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInViewport(containerRef, '180px');
  const reducedMotion = useReducedMotion();
  const [fallback, setFallback] = useState(false);

  const inViewRef = useRef(inView);
  inViewRef.current = inView;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || reducedMotion) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.05, variant === 'hero' ? 7.8 : 7.6);

    // Custom dark softbox studio reflection map (smooth silky metallic gradients, ZERO harsh white blobs!)
    const studioEnv = createDeckCodeStudioEnv(renderer);
    scene.environment = studioEnv.texture;

    // Directional grazing rim lights only (no close pinpoint glare dots)
    const rightCyanRim = new THREE.DirectionalLight('#00a8e8', 3.4);
    rightCyanRim.position.set(6, -1.5, 4);

    const topLeftRim = new THREE.DirectionalLight('#38bdf8', 2.4);
    topLeftRim.position.set(-5.5, 5.5, 2.5);

    const backSilverEdge = new THREE.DirectionalLight('#bac0dd', 1.9);
    backSilverEdge.position.set(1, 7, -5);

    const softUnderGlow = new THREE.DirectionalLight('#0086ba', 1.6);
    softUnderGlow.position.set(0, -6, 3);

    scene.add(rightCyanRim, topLeftRim, backSilverEdge, softUnderGlow);

    const { group, dispose } = createDeckCodeLogoGroup();
    // Exact Reference 1 proportion: sculpture sits cleanly in lower 62%, kissing only the bottom of DECK CODE
    const baseScale = variant === 'hero' ? 0.86 : 1.08;
    group.scale.setScalar(baseScale);

    const restRotY = variant === 'hero' ? -0.34 : -0.4;
    const restRotX = variant === 'hero' ? -0.2 : -0.18;
    const restRotZ = variant === 'hero' ? -0.04 : -0.1;
    const restX = variant === 'hero' ? 0 : 1.48;
    const restY = variant === 'hero' ? -0.82 : -0.78;

    group.position.set(restX, restY, 0);
    scene.add(group);

    const entranceState = {
      scale: 0.78,
      rotY: restRotY - 0.55,
      rotX: restRotX + 0.2,
      posY: -0.7,
    };

    const tween =
      variant === 'hero'
        ? gsap.to(entranceState, {
            scale: 1,
            rotY: restRotY,
            rotX: restRotX,
            posY: 0,
            duration: 1.45,
            ease: 'power3.out',
            delay: 0.08,
          })
        : gsap.to(entranceState, {
            scale: 1,
            rotY: restRotY,
            rotX: restRotX,
            posY: 0,
            duration: 1.2,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: container,
              start: 'top 86%',
              once: true,
            },
          });

    const targetPointer = { x: 0, y: 0 };
    const currentPointer = { x: 0, y: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      targetPointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      targetPointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      const aspect = w / h;
      camera.aspect = aspect;
      if (variant === 'hero') {
        camera.position.z = aspect < 0.85 ? 10.6 : aspect < 1.3 ? 8.6 : 7.8;
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!inViewRef.current) return;

      const t = clock.getElapsedTime();
      currentPointer.x += (targetPointer.x - currentPointer.x) * 0.06;
      currentPointer.y += (targetPointer.y - currentPointer.y) * 0.06;

      group.scale.setScalar(baseScale * entranceState.scale);
      group.position.x = restX + currentPointer.x * 0.12;
      group.position.y = restY + entranceState.posY + Math.sin(t * 1.0) * 0.045;
      group.rotation.y =
        entranceState.rotY + currentPointer.x * 0.26 + Math.sin(t * 0.38) * 0.05;
      group.rotation.x =
        entranceState.rotX - currentPointer.y * 0.14 + Math.cos(t * 0.32) * 0.03;
      group.rotation.z = restRotZ;

      rightCyanRim.position.x = 5.5 + currentPointer.x * 2.5;
      topLeftRim.position.x = -5.0 + currentPointer.x * 2.0;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      tween.kill();
      ro.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      dispose();
      studioEnv.dispose();
      renderer.dispose();
    };
  }, [variant, reducedMotion]);

  if (fallback || reducedMotion) {
    return (
      <div
        ref={containerRef}
        className={`flex items-end justify-center pb-10 ${className}`}
        aria-hidden="true"
      >
        <DeckCodeMark
          size={variant === 'hero' ? 240 : 280}
          className="drop-shadow-[0_0_48px_rgba(0,134,186,0.45)]"
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative ${className}`} aria-hidden="true">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
