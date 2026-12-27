import { useEffect, useRef, useState } from 'react';
import type { ShaderSurfaceProps } from '@/types/shader';
import { FULLSCREEN_VERTEX_SHADER } from '@/shaders/common.glsl';
import { SHADER_PRESETS } from '@/shaders/presets';
import { useInViewport } from '@/hooks/useInViewport';
import { useReducedMotion } from '@/hooks/useReducedMotion';

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

const DEFAULT_FALLBACKS: Record<ShaderSurfaceProps['preset'], string> = {
  heroVolumetricGrid:
    'bg-[radial-gradient(ellipse_at_54%_78%,rgba(0,134,186,0.45),rgba(0,79,110,0.16)_42%,#05070A_72%)]',
  flutedGlassCurtain:
    'bg-[linear-gradient(105deg,#05070A_0%,#031A29_32%,#0086BA_72%,#38BDF8_98%)]',
  sectionCornerGlow:
    'bg-[radial-gradient(circle_at_90%_8%,rgba(0,150,210,0.42),#05070A_55%)]',
  radialPulseCard:
    'bg-[radial-gradient(circle_at_55%_14%,#7CE3FF_0%,#0086BA_38%,#070B10_76%)]',
  auroraRibbon:
    'bg-[radial-gradient(circle_at_82%_14%,rgba(0,150,210,0.52),#090C11_62%)]',
  cardChromaticMesh:
    'bg-[radial-gradient(circle_at_50%_28%,rgba(0,134,186,0.34),#05070A_72%)]',
  horizonGlowFooter:
    'bg-[radial-gradient(ellipse_at_50%_100%,rgba(0,134,186,0.36),#05070A_68%)]',
};

/**
 * Superfície WebGL/GLSL reutilizável (DRY) com rastreamento suave de mouse,
 * pausa automática fora da viewport (IntersectionObserver) e fallback CSS automático.
 */
export function ShaderSurface({
  preset,
  className = '',
  accentRgb = [0.0, 0.525, 0.729],
  pointerScope = 'window',
  speed = 1,
  fallbackClassName,
}: ShaderSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInViewport(containerRef, '140px');
  const reducedMotion = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);

  const inViewRef = useRef(inView);
  inViewRef.current = inView;

  const accentRef = useRef(accentRgb);
  accentRef.current = accentRgb;

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    gl.getExtension('OES_standard_derivatives');

    const vert = compileShader(gl, gl.VERTEX_SHADER, FULLSCREEN_VERTEX_SHADER);
    const fragSource = SHADER_PRESETS[preset];
    // Add OES_standard_derivatives extension preamble when fwidth is used
    const fragWithExt = fragSource.includes('fwidth')
      ? `#extension GL_OES_standard_derivatives : enable\n${fragSource}`
      : fragSource;
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragWithExt);

    if (!vert || !frag) {
      setWebglFailed(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglFailed(true);
      return;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglFailed(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const aPos = gl.getAttribLocation(program, 'aPosition');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uRes = gl.getUniformLocation(program, 'uResolution');
    const uMouse = gl.getUniformLocation(program, 'uMouse');
    const uVel = gl.getUniformLocation(program, 'uVelocity');
    const uAccent = gl.getUniformLocation(program, 'uAccent');

    const targetMouse = { x: 0.5, y: 0.5 };
    const currentMouse = { x: 0.5, y: 0.5 };
    let velocity = 0;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = 1.0 - (e.clientY - rect.top) / rect.height;

      if (pointerScope === 'local' && (nx < -0.15 || nx > 1.15 || ny < -0.15 || ny > 1.15)) {
        return;
      }
      const clampedX = Math.max(0, Math.min(1, nx));
      const clampedY = Math.max(0, Math.min(1, ny));
      const dx = clampedX - targetMouse.x;
      const dy = clampedY - targetMouse.y;
      velocity = Math.min(1.5, velocity + Math.hypot(dx, dy) * 3.8);
      targetMouse.x = clampedX;
      targetMouse.y = clampedY;
    };

    const onPointerLeave = () => {
      if (pointerScope === 'local') {
        targetMouse.x = 0.5;
        targetMouse.y = 0.5;
      }
    };

    const pointerTarget = pointerScope === 'window' ? window : container;
    pointerTarget.addEventListener('pointermove', onPointerMove as EventListener, {
      passive: true,
    });
    if (pointerScope === 'local') {
      container.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame);
      if (!inViewRef.current) return;

      const elapsed = ((now - startTime) / 1000) * speed;
      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.08;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.08;
      velocity *= 0.92;

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, currentMouse.x, currentMouse.y);
      gl.uniform1f(uVel, velocity);
      gl.uniform3f(uAccent, accentRef.current[0], accentRef.current[1], accentRef.current[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      pointerTarget.removeEventListener('pointermove', onPointerMove as EventListener);
      if (pointerScope === 'local') {
        container.removeEventListener('pointerleave', onPointerLeave);
      }
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, [preset, pointerScope, speed, reducedMotion]);

  const fallback = fallbackClassName ?? DEFAULT_FALLBACKS[preset];

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${fallback} ${className}`}
    >
      {!reducedMotion && !webglFailed && (
        <canvas ref={canvasRef} className="block h-full w-full" />
      )}
    </div>
  );
}
