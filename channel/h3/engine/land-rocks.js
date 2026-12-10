// Land rocks (W6, 2026-12-10; docs/world-ground.md "Land rocks"): crags on the steep faces, boulder fields on the high
// slopes and rocks poking through the snow — "cliff sowing" after crossps/world-turtle-3js (MIT, the idea). The ground
// shader already greys the steep faces (terrain-shade.js rock strata); these give them relief and a broken skyline.
//
//   bakeLandRocks({ T, O, size, seed })   pure (node, in terrain-shade-build.mjs): → { n, pos: Float32Array (x, y, z
//                                         layout m, on the DRAWN land), attr: Uint8Array ×7 (shape, size, turn, tone, nx, nz, tier) }
//   buildLandRocks({ rocks, toon })       three.js: instanced faceted rocks, tilted with the slope, half sunk
//
// Three tiers by distance from the layout's centre (a rock must stay a few pixels wide to read and not shimmer):
//   NEAR (< 8 km) boulders 1.5–6 m on a 25 m global lattice · MID (8–16 km) outcrops 6–18 m on 60 m · FAR (16–24 km)
//   crags 15–45 m on 110 m. Never on water, in towns, or inside the layout + 400 m.
import * as THREE from "../vendor/three.module.js";
import { createNoise2D } from "../../atlas/vendor/simplex-noise.js";
import { drawnHeight } from "./land-trees.js";

export const LAND_ROCKS_V = 3;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function cellRand(i, j, salt) {
  let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ Math.imul(salt, 0x9e3779b9);
  const out = [];
  for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15; out.push((h >>> 0) / 4294967296); }
  return out;
}

export function bakeLandRocks({ T, O, size, seed = 7, keepOut = [0, 0], tiers = [[0, 8000, 25, 1.5, 6], [8000, 16000, 60, 6, 18], [16000, 24000, 110, 15, 45]] }) {
  const t0 = Date.now(), R = mulberry(seed * 3571 + 9), nClump = createNoise2D(R), nBand = createNoise2D(R);
  const onLand = drawnHeight(T, O, size);
  const pos = [], attr = [];
  // a coarse 250 m pre-pass: most of the region is gentle low land with no rock at all
  const coarse = new Map(), CC = 0.25;
  const roughAt = (gx, gy) => {
    const i = Math.floor(gx / CC), j = Math.floor(gy / CC), k = i * 100003 + j;
    let v = coarse.get(k);
    if (v === undefined) {
      const cx = (i + 0.5) * CC, cy = (j + 0.5) * CC, e = CC / 2, h = T.heightAt(cx, cy);
      const s = Math.max(Math.abs(T.heightAt(cx + e, cy) - T.heightAt(cx - e, cy)), Math.abs(T.heightAt(cx, cy + e) - T.heightAt(cx, cy - e))) / (CC * 1000);
      v = s > 0.18 || h > 850; coarse.set(k, v);
    }
    return v;
  };
  tiers.forEach(([inner, outer, cellM, r0, r1], ti) => {
    const c = cellM / 1000, i0 = Math.floor((O[0] - outer / 1000) / c), i1 = Math.ceil((O[0] + outer / 1000) / c);
    const j0 = Math.floor((O[1] - outer / 1000) / c), j1 = Math.ceil((O[1] + outer / 1000) / c);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const r = cellRand(i, j, 101 + ti), gx = (i + 0.1 + 0.8 * r[0]) * c, gy = (j + 0.1 + 0.8 * r[1]) * c;
      const lx = (gx - O[0]) * 1000, lz = (gy - O[1]) * 1000, m = Math.max(Math.abs(lx), Math.abs(lz));
      if (m < inner || m >= outer || (Math.abs(lx) < keepOut[0] && Math.abs(lz) < keepOut[1])) continue;
      if (!roughAt(gx, gy)) continue;
      // the slope over the rock's own size (a crag reads the face it sits on, not the 50 m noise under it)
      const e = Math.max(0.025, c * 0.5), h = T.heightAt(gx, gy);
      const sx = (T.heightAt(gx + e, gy) - T.heightAt(gx - e, gy)) / (2 * e * 1000), sy = (T.heightAt(gx, gy + e) - T.heightAt(gx, gy - e)) / (2 * e * 1000), slope = Math.hypot(sx, sy);
      // outcrops, not dots (first look 2026-12-10: an even spatter read as dirt): rock shows where the face is steep, in
      // LEDGES that follow the contour at a few heights (like the strata the ground shader paints), clustered by noise
      const clump = 0.6 * nClump(gx / 0.7, gy / 0.7) + 0.4 * nClump(gx / 0.22 + 7, gy / 0.22);
      const ledge = smooth(0.5, 0.9, Math.abs(Math.sin(h / 38 + 2.2 * nBand(gx / 1.4, gy / 1.4))));
      const steep = smooth(0.42, 0.85, slope);
      let d = steep * (0.25 + 0.7 * ledge) * smooth(-0.55, 0.0, clump)                     // crag bands on the faces
        + 0.6 * smooth(0.85, 1.2, slope)                                                      // a sheer face is rock all over
        + 0.06 * smooth(950, 1200, h) * smooth(0.25, 0.42, slope) * smooth(0.3, 0.7, clump);  // a few loose rocks below them
      d *= 1 - 0.85 * smooth(1880, 2050, h) * (1 - smooth(0.8, 1.05, slope));   // snow holds below ~40°: only sheer rock shows through it
      if (r[2] >= Math.min(0.97, d)) continue;
      if (T.isUrban(gx, gy) || T.waterAt(gx, gy)) continue;
      const rad = (r0 + (r1 - r0) * r[3] ** 1.6) * (0.8 + 0.4 * Math.min(1, slope));
      // the face's normal (x, z) → the rocks lean with the slope; the contour (across the slope) → the outcrop's line
      const nl = Math.hypot(sx, sy, 1), nx = -sx / nl, nz = -sy / nl, sl = Math.hypot(sx, sy) || 1, cx = -sy / sl, cz = sx / sl;
      const turn = Math.atan2(-cz, cx);   // the rock's long (x) axis along the contour
      const k = 1 + Math.floor(r[0] * (steep > 0.5 ? 4 : 2));   // 1–4 rocks per outcrop
      for (let q = 0; q < k; q++) {
        const off = q === 0 ? 0 : (q % 2 ? 1 : -1) * (0.55 + 0.35 * ((r[1] * (q + 3)) % 1)) * rad * Math.ceil(q / 2) * 1.3, down = q ? ((r[3] * (q + 5)) % 1 - 0.5) * rad * 0.5 : 0;
        const x = lx + cx * off * 1 + (sx / sl) * down, z = lz + cz * off + (sy / sl) * down, rr = rad * (q ? 0.45 + 0.35 * ((r[2] * (q + 7)) % 1) : 1);
        const tw = (((turn + (q ? ((r[0] * (q + 11)) % 1 - 0.5) * 0.7 : 0)) / (Math.PI * 2)) % 1 + 1) % 1;
        pos.push(+x.toFixed(1), +onLand(x, z).toFixed(1), +z.toFixed(1));
        attr.push((Math.floor(r[0] * 3) + q) % 3, Math.min(255, Math.round(rr / (ti === 0 ? 0.05 : ti === 1 ? 0.1 : 0.25))), Math.floor(tw * 255.99), Math.floor(((r[2] * 7.31 + q * 0.37) % 1) * 255.99),
          Math.round((nx * 0.5 + 0.5) * 255), Math.round((nz * 0.5 + 0.5) * 255), ti);
      }
    }
  });
  return { n: attr.length / 7, pos: new Float32Array(pos), attr: new Uint8Array(attr), v: LAND_ROCKS_V, ms: Date.now() - t0 };
}

// ---------- three.js ----------
const TONES = ["#8a8276", "#958c7f", "#7f776c", "#9d958a", "#88807a"];   // near the ground's rock strata (#6d655d … #a39a8c)
const SNOWY = ["#bdb9b2", "#c9c5be", "#b2ada5"];   // above the snow line: frosted, so a rock is a grey break, not a dark spot
// three faceted rock shapes (a displaced icosahedron, flat-shaded), vertex colour: tops lighter, undersides darker
function rockShape(seed) {
  const R = mulberry(seed), g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, seen = new Map();
  const stretch = [1.15 + 0.35 * R(), 0.62 + 0.25 * R(), 0.9 + 0.3 * R()];
  for (let i = 0; i < P.count; i++) {
    const key = `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`;
    let k = seen.get(key); if (k === undefined) { k = 0.72 + 0.42 * R(); seen.set(key, k); }
    P.setXYZ(i, P.getX(i) * k * stretch[0], Math.max(-0.55, P.getY(i) * k * stretch[1]), P.getZ(i) * k * stretch[2]);   // a flat-ish foot
  }
  const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals();
  const N = f.attributes.normal, col = [];
  for (let i = 0; i < N.count; i++) { const y = N.getY(i), v = y > 0.55 ? 1 : y > -0.2 ? 0.8 : 0.62; col.push(v, v, v); }
  f.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return f;
}

export function buildLandRocks({ rocks, toon, chunk = 3000 }) {
  const group = new THREE.Group(); group.name = "ground:landRocks";
  if (!rocks?.n) return { group, stats: { rocks: 0 } };
  const mat = toon("#ffffff", true), shapes = [rockShape(11), rockShape(23), rockShape(37)];
  const { pos, attr } = rocks, buckets = new Map();
  for (let i = 0; i < rocks.n; i++) {
    const k = `${attr[i * 7]}|${Math.floor(pos[i * 3] / chunk)}|${Math.floor(pos[i * 3 + 2] / chunk)}`;
    (buckets.get(k) || buckets.set(k, []).get(k)).push(i);
  }
  const m4 = new THREE.Matrix4(), qT = new THREE.Quaternion(), qN = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  let tris = 0;
  for (const [key, idx] of buckets) {
    const geo = shapes[+key.split("|")[0]];
    const im = new THREE.InstancedMesh(geo, mat, idx.length);
    idx.forEach((i, k) => {
      const a = i * 7, unit = [0.05, 0.1, 0.25][attr[a + 6]] || 0.1, r = attr[a + 1] * unit, turn = (attr[a + 2] / 256) * Math.PI * 2, tone = attr[a + 3] / 256;
      const nx = attr[a + 4] / 255 * 2 - 1, nz = attr[a + 5] / 255 * 2 - 1;
      n.set(nx * 0.75, 1, nz * 0.75).normalize();   // leans most of the way with the face
      qN.setFromUnitVectors(up, n); qT.setFromAxisAngle(up, turn); qN.multiply(qT);
      s.set(r, r, r);
      v.set(pos[i * 3], pos[i * 3 + 1] - r * 0.3, pos[i * 3 + 2]);
      im.setMatrixAt(k, m4.compose(v, qN, s));
      const snowy = pos[i * 3 + 1] > 1930, pal = snowy ? SNOWY : TONES;
      c.set(pal[Math.floor(tone * 97) % pal.length]); im.setColorAt(k, c);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere(); im.name = `ground:landRocks:${key}`;
    im.userData.inkMask = "land";
    group.add(im);
    tris += idx.length * geo.attributes.position.count / 3;
  }
  return { group, stats: { rocks: rocks.n, meshes: buckets.size, tris } };
}
