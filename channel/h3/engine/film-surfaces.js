import * as THREE from "../vendor/three.module.js";

// Low-cost highlights from actual scene lights. Keep the original maps, scale and tints.
const SURFACES = {
  steel: { specular: 0x637687, shininess: 30 },
  floor: { specular: 0x252c30, shininess: 14 },
  wood: { specular: 0x392f26, shininess: 18 },
  glass: { specular: 0x8fabb8, shininess: 65, side: THREE.DoubleSide, transparent: true, depthWrite: false },
};

export function filmSurface(kind, options) {
  const material = new THREE.MeshPhongMaterial({ ...SURFACES[kind], ...options });
  material.userData.h3Surface = kind;
  return material;
}

// A luminous ribbed diffuser. Static texture shared by this scene's door fixtures.
export function alarmLens(film) {
  const width = film?.bounce ? 32 : 1;
  const rows = new Uint8Array(width * 16 * 4);
  for (let y = 0; y < 16; y++) {
    const rib = y % 3 === 0 ? 168 : 255;
    for (let x = 0; x < width; x++) {
      // Keep a red core and a visible dark bezel even during an impact pulse.
      const r2 = ((x - 15.5) / 14) ** 2 + ((y - 7.5) / 7) ** 2;
      const level = width === 1 ? rib : Math.round(rib * (0.065 + 0.935 * Math.exp(-2.2 * r2)));
      rows.set([level, level, level, 255], (y * width + x) * 4);
    }
  }
  const map = new THREE.DataTexture(rows, width, 16);
  map.magFilter = THREE.LinearFilter;
  if (width > 1) {
    map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
  }
  map.needsUpdate = true;
  return map;
}
