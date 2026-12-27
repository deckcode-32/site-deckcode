import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { DECKCODE_MARK_PATHS } from '@/data/brand';

function buildCleanShapeFromSvgPath(pathD: string): THREE.Shape[] {
  const loader = new SVGLoader();
  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${pathD}" /></svg>`;
  const parsed = loader.parse(svgMarkup);
  const shapes: THREE.Shape[] = [];

  for (const path of parsed.paths) {
    const rawShapes = SVGLoader.createShapes(path);
    for (const shape of rawShapes) {
      const sampled = shape.getSpacedPoints(144);
      const deduped: THREE.Vector2[] = [];
      for (const pt of sampled) {
        const prev = deduped[deduped.length - 1];
        if (!prev || prev.distanceTo(pt) > 0.32) {
          deduped.push(pt);
        }
      }
      if (deduped.length >= 3) {
        if (deduped[0].distanceTo(deduped[deduped.length - 1]) < 0.32) {
          deduped.pop();
        }
        shapes.push(new THREE.Shape(deduped));
      }
    }
  }
  return shapes;
}

export interface DeckCodeLogo3DResult {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Escultura 3D fiel da logo oficial DeckCode (os 2 paths SVG exatos de logo-deckcode.svg)
 * com extrusão arquitetônica chanfrada (sem aspecto inflado) e acabamento metal acetinado escuro
 * (satin graphite + deep cerulean metal) refletindo os painéis softbox do estúdio.
 */
export function createDeckCodeLogoGroup(): DeckCodeLogo3DResult {
  const root = new THREE.Group();
  const inner = new THREE.Group();

  // Crisp machined architectural chamfer bevels with bold extruded sidewalls matching Reference 1
  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 28,
    bevelEnabled: true,
    bevelThickness: 2.3,
    bevelSize: 1.4,
    bevelSegments: 6,
    curveSegments: 56,
  };

  // Lower-left Cyan Wave: satin dark slate-cerulean with luminous grazing cyan sidewall sheen
  const cyanMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1B2F42'),
    emissive: new THREE.Color('#003A5C'),
    emissiveIntensity: 0.22,
    metalness: 0.88,
    roughness: 0.34,
    sheen: 0.9,
    sheenColor: new THREE.Color('#38BDF8'),
    sheenRoughness: 0.35,
    clearcoat: 0.18,
    clearcoatRoughness: 0.38,
    envMapIntensity: 1.55,
  });

  // Upper-right Silver Wave: satin brushed dark charcoal-titanium with luminous silver-cyan bevels
  const silverMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#232A38'),
    emissive: new THREE.Color('#0C1524'),
    emissiveIntensity: 0.16,
    metalness: 0.9,
    roughness: 0.36,
    sheen: 0.78,
    sheenColor: new THREE.Color('#BAC0DD'),
    sheenRoughness: 0.36,
    clearcoat: 0.18,
    clearcoatRoughness: 0.4,
    envMapIntensity: 1.5,
  });

  const geometries: THREE.BufferGeometry[] = [];

  const cyanShapes = buildCleanShapeFromSvgPath(DECKCODE_MARK_PATHS.cyanWave);
  for (const shape of cyanShapes) {
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.computeVertexNormals();
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, cyanMaterial);
    mesh.position.z = 4.5;
    inner.add(mesh);
  }

  const silverShapes = buildCleanShapeFromSvgPath(DECKCODE_MARK_PATHS.silverWave);
  for (const shape of silverShapes) {
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.computeVertexNormals();
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, silverMaterial);
    mesh.position.z = -4.5;
    inner.add(mesh);
  }

  // Flip Y from SVG coordinate space (down) into Three.js coordinate space (up)
  inner.scale.set(0.032, -0.032, 0.032);
  inner.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(inner);
  const center = new THREE.Vector3();
  box.getCenter(center);
  inner.position.sub(center);

  root.add(inner);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    cyanMaterial.dispose();
    silverMaterial.dispose();
  };

  return { group: root, dispose };
}
