// Local direction boards and turn arrows for a widened, at-grade junction.
import * as THREE from '../vendor/three.module.js';
import { offsetPoint, widthAt } from './street-section.js';

function directionFace(through, cross) {
  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(1024, 256)
      : typeof document !== 'undefined'
        ? document.createElement('canvas')
        : null;
  if (!canvas) return new THREE.MeshBasicMaterial({ color: 0x134571 });
  canvas.width = 1024;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = '#124372';
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#f2fbff';
  g.lineWidth = 5;
  g.strokeRect(8, 8, 1008, 240);
  g.fillStyle = '#f2fbff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 68px Arial';
  g.fillText(through, 485, 79, 750);
  g.font = 'bold 54px Arial';
  g.fillText(cross, 512, 184, 730);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = 11;
  function arrow(x, y, rotation) {
    g.save();
    g.translate(x, y);
    g.rotate(rotation);
    g.beginPath();
    g.moveTo(0, 31);
    g.lineTo(0, -31);
    g.moveTo(-24, -6);
    g.lineTo(0, -31);
    g.lineTo(24, -6);
    g.stroke();
    g.restore();
  }
  arrow(924, 78, 0);
  arrow(94, 181, -Math.PI / 2);
  arrow(924, 181, Math.PI / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture });
}

export function addGuidance({ roads, layout, group, landAt, onWalk, kerb }) {
  const posts = [];
  for (const r of roads) {
    const q = r.section;
    if (!q || q.lanes !== 6 || !r.name) continue;
    const cross = roads.find(
      (o) => o !== r && o.section && Math.hypot(...o.section.origin.map((v, i) => v - q.origin[i])) < 0.01,
    );
    if (!cross?.name) continue;
    const half = widthAt(r, 0).half;
    const nearby = layout.place.filter((p) => p.prop && Math.hypot(p.at[0] - q.origin[0], p.at[1] - q.origin[1]) < 90);
    const silver = new THREE.MeshToonMaterial({ color: 0x6d7a80 });
    const face = directionFace(r.name, cross.name);
    for (const sign of [-1, 1]) {
      const direction = sign > 0 ? 0 : 1;
      // Choose a free stretch of the furnishing strip, outside the accessible crossing.
      let pole, station;
      for (let dist = 47; dist <= Math.min(72, q.plateau[direction] - 2); dist += 0.5) {
        const at = offsetPoint(q, -sign * dist, sign * (half + 0.85));
        if (
          !onWalk(...at) ||
          nearby.some((p) => {
            const x = p.at[0] - at[0],
              z = p.at[1] - at[1];
            if (Math.hypot(x, z) < 2.4) return true;
            const along = sign * (x * q.axis[0] + z * q.axis[1]);
            return p.p.piece === 'tree' && Math.abs(x * q.axis[1] - z * q.axis[0]) < 3 && along > -11 && along < 3.5;
          })
        )
          continue;
        pole = at;
        station = -sign * dist;
        break;
      }
      if (!pole) continue;
      const base = landAt(...pole) + kerb;
      const yaw = Math.atan2(-sign * q.axis[0], -sign * q.axis[1]);
      const add = (geo, mat, pos, y) => {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = 'street:signs';
        mesh.position.set(pos[0], y, pos[1]);
        mesh.rotation.y = yaw;
        mesh.castShadow = true;
        group.add(mesh);
      };
      const at = (inset, shift = 0) => offsetPoint(q, station + shift * sign, sign * (half + 0.85 - inset));
      add(new THREE.CylinderGeometry(0.105, 0.14, 7.2, 10), silver, pole, base + 3.6);
      for (const y of [6.15, 7.08]) add(new THREE.BoxGeometry(9.9, 0.16, 0.18), silver, at(4.9), base + y);
      add(new THREE.BoxGeometry(8.55, 2.16, 0.12), silver, at(5.65, -0.16), base + 6.6);
      add(new THREE.PlaneGeometry(8.48, 2.12), face, at(5.65, -0.24), base + 6.6);
      posts.push({
        id: 'direction:' + r.id + ':' + sign,
        model: 'direction_post',
        center: pole,
        half: [0.14, 0.14],
        rot: 0,
        h: 7.2,
        y0: base,
      });
    }
  }
  return posts;
}

// Right-hand traffic. The outer lanes allow a turn as well as straight travel.
export function turnArrows(road, triangle) {
  const q = road.section;
  if (q?.lanes !== 6) return;
  for (const sign of [-1, 1])
    for (let lane = 0; lane < 3; lane++) {
      const u = q.median / 2 + ((lane + 0.5) * q.carriageway) / q.lanes;
      const p = (x, y) => offsetPoint(q, (x - 29) * sign, (y + u) * sign);
      const tri = (a, b, c) => triangle(p(...a), p(...b), p(...c));
      const rect = (x, y, a, b) => {
        tri([x, y], [x, b], [a, b]);
        tri([x, y], [a, b], [a, y]);
      };
      rect(-2, -0.11, 0.9, 0.11);
      tri([0.9, -0.52], [0.9, 0.52], [2, 0]);
      if (lane === 1) continue;
      const side = lane - 1;
      rect(-0.55, Math.min(side * 0.72, side * 0.11), -0.32, Math.max(side * 0.72, side * 0.11));
      tri([-0.89, side * 0.72], [0.03, side * 0.72], [-0.43, side * 1.27]);
    }
}
