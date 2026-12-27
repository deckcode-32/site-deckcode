import * as THREE from 'three';

/**
 * Estúdio virtual HDR escuro com painéis softbox de alta intensidade (toneMapped: false)
 * posicionados nos ângulos rasantes para iluminar as laterais chanfradas do metal acetinado
 * exatamente como um render de Cinema 4D/Octane da referência WMT AI — sem manchas plásticas.
 */
export function createDeckCodeStudioEnv(renderer: THREE.WebGLRenderer): {
  texture: THREE.Texture;
  dispose: () => void;
} {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#04070D');

  const panelGeos: THREE.BufferGeometry[] = [];
  const panelMats: THREE.Material[] = [];

  const addHdrSoftbox = (
    color: string,
    intensity: number,
    size: [number, number],
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0],
  ) => {
    const geo = new THREE.PlaneGeometry(size[0], size[1]);
    const col = new THREE.Color(color).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    studio.add(mesh);
    panelGeos.push(geo);
    panelMats.push(mat);
  };

  // Intense HDR cyan softbox on upper-left grazing side walls & rounded bevels
  addHdrSoftbox('#38BDF8', 7.5, [10, 6], [-6.5, 4.5, 2.5]);

  // Strong DeckCode cyan studio wall on right lighting thick extruded flanks dramatically
  addHdrSoftbox('#00A8E8', 9.5, [12, 9], [7.0, -0.5, 3.2]);

  // Crisp luminous ice-silver strip on top-back rim
  addHdrSoftbox('#D8E2F8', 6.5, [11, 3], [0.5, 7.5, -2.5]);

  // Luminous cerulean bounce panel from the lower studio floor
  addHdrSoftbox('#0086BA', 5.5, [14, 8], [1.5, -7.0, 3.5]);

  // Subtle dark cool fill on lower-left so shadowed graphite faces read rich, never pitch void
  addHdrSoftbox('#1E3A54', 2.4, [10, 8], [-8.0, -2.5, 4.0]);

  const rt = pmrem.fromScene(studio, 0.04);

  panelGeos.forEach((g) => g.dispose());
  panelMats.forEach((m) => m.dispose());
  pmrem.dispose();

  return {
    texture: rt.texture,
    dispose: () => {
      rt.dispose();
    },
  };
}
