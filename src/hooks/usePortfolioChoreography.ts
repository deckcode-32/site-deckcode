export interface CardPose {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  opacity: number;
  zIndex: number;
}

/**
 * Calcula a posição em arco semicircular (Referência 3) para cada card do portfólio.
 * Os cards ficam posicionados na metade superior em arco aberto, deixando a área inferior central
 * 100% livre para a headline e botão sem sobreposição.
 */
export function getArcPose(
  index: number,
  total: number,
  arcRadius: number,
  maxVisibleInArc = 7,
): CardPose {
  const visibleCount = Math.min(total, maxVisibleInArc);
  const centerIdx = Math.floor(visibleCount / 2);

  if (index >= visibleCount) {
    return {
      x: (index - centerIdx) * 260,
      y: 280,
      rotation: 42,
      scale: 0.56,
      opacity: 0,
      zIndex: 1,
    };
  }

  const normalized = visibleCount === 1 ? 0 : (index / (visibleCount - 1)) * 2 - 1; // -1 .. +1
  const halfSpreadDeg = 68; // 136deg wide graceful arch
  const angleDeg = normalized * halfSpreadDeg;
  const rad = (angleDeg * Math.PI) / 180;

  return {
    x: Math.sin(rad) * arcRadius,
    y: (1 - Math.cos(rad)) * arcRadius * 0.78 - arcRadius * 0.36,
    rotation: angleDeg * 0.72,
    scale: 0.66 - Math.abs(normalized) * 0.05,
    opacity: 1,
    zIndex: 20 - Math.abs(index - centerIdx),
  };
}

/**
 * Calcula o deslocamento cíclico mínimo em um carrossel circular de tamanho `total`,
 * garantindo cards vizinhos visíveis à esquerda e à direita em qualquer slide ativo.
 */
export function getCircularOffset(
  index: number,
  activeIndex: number,
  total: number,
): number {
  let offset = index - activeIndex;
  const half = total / 2;
  if (offset > half) offset -= total;
  if (offset < -half) offset += total;
  return offset;
}

/**
 * Calcula a posição no slider horizontal (Referência 2) com o card ativo em destaque maior
 * e cards vizinhos equilibrados dos dois lados.
 */
export function getSliderPose(
  index: number,
  activeIndex: number,
  cardWidth: number,
  gap: number,
  total = 10,
): CardPose {
  const offset = getCircularOffset(index, activeIndex, total);
  const absOffset = Math.abs(offset);
  const isActive = offset === 0;

  // Tight editorial Reference 1 spacing: active center card stands taller and pops slightly forward
  return {
    x: offset * (cardWidth + gap),
    y: isActive ? -6 : 12,
    rotation: 0,
    scale: isActive ? 1.14 : 0.96,
    opacity: absOffset > 3 ? 0 : absOffset === 3 ? 0.35 : 1,
    zIndex: isActive ? 30 : Math.max(1, 20 - absOffset),
  };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function interpolatePose(arc: CardPose, slider: CardPose, t: number): CardPose {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    x: lerp(arc.x, slider.x, clamped),
    y: lerp(arc.y, slider.y, clamped),
    rotation: lerp(arc.rotation, slider.rotation, clamped),
    scale: lerp(arc.scale, slider.scale, clamped),
    opacity: lerp(arc.opacity, slider.opacity, clamped),
    zIndex: clamped > 0.5 ? slider.zIndex : arc.zIndex,
  };
}
