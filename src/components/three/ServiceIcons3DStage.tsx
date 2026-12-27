import { useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { ServiceIconVariant } from '@/types/content';
import { createDeckCodeStudioEnv } from './studioEnvironment';
import { useInViewport } from '@/hooks/useInViewport';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

function createArrowMesh(mat: THREE.Material): THREE.Group {
  const shape = new THREE.Shape();
  shape.moveTo(-0.88, -0.78);
  shape.lineTo(0.26, 0.34);
  shape.lineTo(-0.38, 0.34);
  shape.lineTo(-0.38, 0.86);
  shape.lineTo(0.88, 0.86);
  shape.lineTo(0.88, -0.4);
  shape.lineTo(0.36, -0.4);
  shape.lineTo(0.36, 0.22);
  shape.lineTo(-0.56, -0.7);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.06,
    bevelSegments: 5,
  });
  geo.center();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geo, mat));
  return group;
}

function createUserMesh(mat: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const headGeo = new THREE.SphereGeometry(0.45, 44, 44);
  const head = new THREE.Mesh(headGeo, mat);
  head.position.set(0, 0.56, 0);

  const torsoShape = new THREE.Shape();
  torsoShape.moveTo(-0.88, -0.76);
  torsoShape.quadraticCurveTo(-0.88, 0.05, 0, 0.05);
  torsoShape.quadraticCurveTo(0.88, 0.05, 0.88, -0.76);
  torsoShape.quadraticCurveTo(0.88, -0.96, 0.66, -0.96);
  torsoShape.lineTo(-0.66, -0.96);
  torsoShape.quadraticCurveTo(-0.88, -0.96, -0.88, -0.76);

  const torsoGeo = new THREE.ExtrudeGeometry(torsoShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.07,
    bevelSegments: 6,
  });
  torsoGeo.center();
  const torso = new THREE.Mesh(torsoGeo, mat);
  torso.position.set(0, -0.45, 0);

  group.add(head, torso);
  return group;
}

function createGearMesh(mat: THREE.Material): THREE.Group {
  const teeth = 8;
  const outerR = 0.96;
  const innerR = 0.68;
  const holeR = 0.34;
  const shape = new THREE.Shape();

  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const pts: Array<[number, number]> = [
      [Math.cos(a0) * innerR, Math.sin(a0) * innerR],
      [Math.cos(a1) * innerR, Math.sin(a1) * innerR],
      [Math.cos(a2) * outerR, Math.sin(a2) * outerR],
      [Math.cos(a3) * outerR, Math.sin(a3) * outerR],
      [Math.cos(a4) * innerR, Math.sin(a4) * innerR],
    ];
    pts.forEach(([x, y], idx) => {
      if (i === 0 && idx === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.055,
    bevelSegments: 5,
    curveSegments: 32,
  });
  geo.center();

  const group = new THREE.Group();
  group.add(new THREE.Mesh(geo, mat));
  return group;
}

function createCheckMesh(mat: THREE.Material): THREE.Group {
  const shape = new THREE.Shape();
  shape.moveTo(-0.92, -0.02);
  shape.lineTo(-0.56, 0.34);
  shape.lineTo(-0.18, -0.08);
  shape.lineTo(0.62, 0.76);
  shape.lineTo(0.96, 0.42);
  shape.lineTo(-0.18, -0.76);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.5,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.07,
    bevelSegments: 5,
  });
  geo.center();

  const group = new THREE.Group();
  group.add(new THREE.Mesh(geo, mat));
  return group;
}

function buildSculpture(variant: ServiceIconVariant, mat: THREE.Material): THREE.Group {
  switch (variant) {
    case 'arrow':
      return createArrowMesh(mat);
    case 'user':
      return createUserMesh(mat);
    case 'gear':
      return createGearMesh(mat);
    case 'check':
      return createCheckMesh(mat);
  }
}

interface ServiceIcons3DStageProps {
  sectionRef: RefObject<HTMLElement | null>;
  slotRefs: RefObject<Array<HTMLDivElement | null>>;
  variants: ServiceIconVariant[];
  hoveredIndex: number | null;
}

/**
 * Renderizador WebGL ÚNICO compartilhado (scissor viewports) com Studio Softbox Environment Map
 * produzindo 4 esculturas em metal grafite acetinado com reflexos ciano suaves (ZERO pontos brancos artificiais).
 */
export function ServiceIcons3DStage({
  sectionRef,
  slotRefs,
  variants,
  hoveredIndex,
}: ServiceIcons3DStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInViewport(sectionRef, '200px');
  const reducedMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);

  const inViewRef = useRef(inView);
  inViewRef.current = inView;
  const hoveredRef = useRef(hoveredIndex);
  hoveredRef.current = hoveredIndex;

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas || reducedMotion) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.setScissorTest(true);

    const studioEnv = createDeckCodeStudioEnv(renderer);

    const satinGraphiteMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#222B3A'),
      emissive: new THREE.Color('#05253B'),
      emissiveIntensity: 0.24,
      metalness: 0.88,
      roughness: 0.34,
      sheen: 0.85,
      sheenColor: new THREE.Color('#38BDF8'),
      sheenRoughness: 0.35,
      clearcoat: 0.18,
      clearcoatRoughness: 0.36,
      envMapIntensity: 1.65,
    });

    const card4Mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#18212E'),
      emissive: new THREE.Color('#002940'),
      emissiveIntensity: 0.22,
      metalness: 0.9,
      roughness: 0.3,
      sheen: 0.8,
      sheenColor: new THREE.Color('#7DD3FC'),
      sheenRoughness: 0.32,
      clearcoat: 0.2,
      clearcoatRoughness: 0.34,
      envMapIntensity: 1.75,
    });

    const entries = variants.map((variant, idx) => {
      const scene = new THREE.Scene();
      scene.environment = studioEnv.texture;

      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
      camera.position.set(0, 0, 4.4);

      const cyanRim = new THREE.DirectionalLight('#00a8e8', 3.0);
      cyanRim.position.set(3.5, -2.0, 3.0);

      const topRim = new THREE.DirectionalLight('#38bdf8', 2.2);
      topRim.position.set(-3.0, 3.2, 2.5);

      const backEdge = new THREE.DirectionalLight('#bac0dd', 1.8);
      backEdge.position.set(1.0, 4.5, -3.5);

      scene.add(cyanRim, topRim, backEdge);

      const mesh = buildSculpture(variant, idx === 3 ? card4Mat : satinGraphiteMat);
      scene.add(mesh);

      const restRotY = idx === 0 ? -0.35 : idx === 3 ? -0.4 : -0.22;
      const restRotX = idx === 3 ? 0.1 : -0.1;

      return {
        variant,
        scene,
        camera,
        mesh,
        cyanRim,
        restRotY,
        restRotX,
        anim: { scale: 0.45, rotY: restRotY - 0.85, y: -0.35 },
      };
    });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top 78%',
        once: true,
      },
    });

    entries.forEach((entry, idx) => {
      tl.to(
        entry.anim,
        {
          scale: 1,
          rotY: entry.restRotY,
          y: 0,
          duration: 0.95,
          ease: 'back.out(1.3)',
        },
        idx * 0.12,
      );
    });

    const pointer = { x: 0, y: 0 };
    const smoothPointer = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const resize = () => {
      const rect = section.getBoundingClientRect();
      renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(section);

    let rafId = 0;
    const clock = new THREE.Clock();

    const render = () => {
      rafId = requestAnimationFrame(render);
      if (!inViewRef.current) return;

      const t = clock.getElapsedTime();
      smoothPointer.x += (pointer.x - smoothPointer.x) * 0.08;
      smoothPointer.y += (pointer.y - smoothPointer.y) * 0.08;

      const secRect = section.getBoundingClientRect();
      if (secRect.width <= 0 || secRect.height <= 0) return;

      renderer.setScissorTest(false);
      renderer.clear();
      renderer.setScissorTest(true);

      const slots = slotRefs.current;
      entries.forEach((entry, idx) => {
        const slot = slots?.[idx];
        if (!slot) return;
        const r = slot.getBoundingClientRect();
        if (r.width <= 2 || r.height <= 2) return;

        const left = r.left - secRect.left;
        const bottom = secRect.bottom - r.bottom;

        const isHovered = hoveredRef.current === idx;
        const hoverBoost = isHovered ? 1.12 : 1.0;

        entry.camera.aspect = r.width / r.height;
        entry.camera.updateProjectionMatrix();

        entry.mesh.scale.setScalar(entry.anim.scale * hoverBoost);
        entry.mesh.position.y = entry.anim.y + Math.sin(t * 1.2 + idx * 1.1) * 0.05;

        const gearSpin = entry.variant === 'gear' ? t * (isHovered ? 0.85 : 0.22) : 0;
        entry.mesh.rotation.z = gearSpin;
        entry.mesh.rotation.y =
          entry.anim.rotY +
          smoothPointer.x * (isHovered ? 0.5 : 0.24) +
          Math.sin(t * 0.65 + idx) * 0.09;
        entry.mesh.rotation.x =
          entry.restRotX -
          smoothPointer.y * (isHovered ? 0.34 : 0.14) +
          Math.cos(t * 0.55 + idx) * 0.05;

        entry.cyanRim.position.x = 3.2 + smoothPointer.x * 1.8;

        renderer.setViewport(left, bottom, r.width, r.height);
        renderer.setScissor(left, bottom, r.width, r.height);
        renderer.render(entry.scene, entry.camera);
      });
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      tl.kill();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      entries.forEach((e) => {
        e.mesh.traverse((obj) => {
          if (obj instanceof THREE.Mesh) obj.geometry.dispose();
        });
      });
      satinGraphiteMat.dispose();
      card4Mat.dispose();
      studioEnv.dispose();
      renderer.dispose();
    };
  }, [sectionRef, slotRefs, variants, reducedMotion]);

  if (failed || reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    />
  );
}
