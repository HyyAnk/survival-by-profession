import * as THREE from '../vendor/three.module.js';

const ink = 0x173d43;
const steel = 0x303e45;
const gold = 0xffbd44;
const teal = 0x08736d;

// Boxes are attached to their existing signal or the tile that owns the stop.
// A plate gets a readable face on each side, including reverse approaches.
function box(group, at, yaw, size, material) {
  const geometry = new THREE.BoxGeometry(...size);
  if (material.map) {
    // Front and back carry the lettering. Sample just the enamel on the four edges.
    const { normal, uv } = geometry.attributes;
    for (let i = 0; i < normal.count; i++) if (Math.abs(normal.getZ(i)) < 0.5) uv.setXY(i, 0.003, 0.003);
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'street:signs';
  mesh.position.set(...at);
  mesh.rotation.y = yaw;
  mesh.castShadow = true;
  group.add(mesh);
}

function plate(group, at, yaw, width, height, label, bg, { transit = false, shaded = false } = {}) {
  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(768, 192)
      : typeof document !== 'undefined'
        ? document.createElement('canvas')
        : null;
  // Both lettered faces must stand proud of the 14 cm signal mast.
  const size = [width, height, 0.17];
  if (!canvas) return box(group, at, yaw, size, new THREE.MeshToonMaterial({ color: bg }));
  canvas.width = 768;
  canvas.height = Math.round((768 * height) / width);
  const g = canvas.getContext('2d'),
    h = canvas.height;
  g.fillStyle = '#' + bg.toString(16).padStart(6, '0');
  g.fillRect(0, 0, 768, h);
  g.strokeStyle = g.fillStyle = bg === gold ? '#162e37' : '#fff9e9';
  g.lineWidth = 4;
  g.strokeRect(9, 9, 750, h - 18);
  if (transit) {
    g.save();
    g.translate(89, h / 2);
    g.fillRect(-44, -43, 88, 81);
    g.fillRect(-34, 32, 15, 19);
    g.fillRect(19, 32, 15, 19);
    g.fillStyle = '#154a4a';
    g.fillRect(-34, -26, 68, 34);
    for (const x of [-25, 25]) {
      g.beginPath();
      g.arc(x, 23, 7, 0, 2 * Math.PI);
      g.fillStyle = '#154a4a';
      g.fill();
    }
    g.restore();
  }
  g.font = 'bold ' + Math.round(h * 0.59) + 'px Arial';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, transit ? 438 : 384, h * 0.525, transit ? 546 : 682);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const face = shaded ? new THREE.MeshToonMaterial({ map }) : new THREE.MeshBasicMaterial({ map });
  box(group, at, yaw, size, face);
}

export function junctionPlates(group, at, y, main, cross, options) {
  for (const [i, road] of [main, cross].entries()) {
    const [x, z] = road.section.axis;
    plate(group, [at[0], y + 3.92 + i * 0.5, at[1]], -Math.atan2(z, x), 2.48, 0.41, road.name, i ? teal : ink, options);
  }
}

export function pickupSign(group, pl, y) {
  const angle = (pl.rot * Math.PI) / 180,
    [x, z] = pl.at;
  const at = (dx, h, dz = 0) => [
    x + dx * Math.cos(angle) + dz * Math.sin(angle),
    y + h,
    z - dx * Math.sin(angle) + dz * Math.cos(angle),
  ];
  const options = { shaded: pl.lightSite != null };
  if (pl.pickup === 'taxi') {
    box(group, at(pl.taxiPost, 1.18), angle, [0.12, 2.36, 0.12], new THREE.MeshToonMaterial({ color: steel }));
    plate(group, at(pl.taxiPost, 2.57), angle, 1.22, 0.44, 'TAXI', gold, options);
  } else {
    box(group, at(0, 2.49), angle, [3.86, 0.16, 1.74], new THREE.MeshToonMaterial({ color: teal }));
    plate(group, at(0, 2.79), angle, 3.68, 0.51, 'Langwick Blvd', ink, { ...options, transit: true });
    plate(group, at(1.91, 1.72), angle + Math.PI / 2, 1.29, 0.47, 'BUS', teal, options);
  }
}

// Short painted kerbs with gaps at each end. The existing traffic lanes stay continuous.
export function pickupKerbs(place, quad, height) {
  const paint = [];
  for (const p of place) {
    if (!p.pickup) continue;
    const angle = (p.rot * Math.PI) / 180,
      axis = [Math.cos(angle), -Math.sin(angle)];
    const bus = p.pickup === 'bus';
    const length = bus ? 6 : 3.1;
    const offset = bus ? 0.9 : -0.65;
    for (const s of [0, -length, length]) {
      const at = [p.at[0] + s * axis[0] - offset * axis[1], p.at[1] + s * axis[1] + offset * axis[0]];
      quad(paint, at, axis, s === 0 ? length - 0.72 : 0.46, 0.085, height);
    }
  }
  return paint;
}

export function furnitureBoxes(pl, y0) {
  const rot = (pl.rot * Math.PI) / 180,
    c = Math.cos(rot),
    s = Math.sin(rot);
  return pl.walkBoxes.map(([x0, z0, x1, z1, h], i) => {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    return {
      id: 'walk:' + pl.idx + ':' + i,
      placeIdx: pl.idx,
      model: pl.p.piece,
      center: [pl.at[0] + x * c + z * s, pl.at[1] - x * s + z * c],
      half: [(x1 - x0) / 2, (z1 - z0) / 2],
      rot,
      h,
      y0,
    };
  });
}
