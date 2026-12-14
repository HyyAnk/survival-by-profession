// Land trees (W6, 2026-12-10; docs/world-ground.md "Land trees"): the countryside round a city gets its woods, copses,
// hedgerows and lone trees — scattered by BIOME (the terrain's class: forest, hills, land, farm, marsh) × CLUMP noise,
// after crossps/world-turtle-3js (MIT, the biome × clump idea). Before this, the land past the city was bare colour.
//
//   bakeLandTrees({ T, O, seed })   pure (node): the trees of a layout's countryside → { n, pos: Float32Array (x, y, z
//                                   layout metres), attr: Uint8Array (kind, size, turn, tone) } — baked into the layout's
//                                   terrain file by pipeline/atlas/terrain-shade-build.mjs (classAt is too slow at load)
//   buildLandTrees({ trees, toon }) three.js: instanced low-poly crowns, chunked 2 km for culling
//
// Two tiers by distance from the layout's centre (a tree at 6 km is 1–3 px wide: single trees there would shimmer):
//   NEAR (< 8 km): single trees on a 20 m global lattice — a broadleaf crown or a conifer cone
//   FAR (8–16 km): groves on a 70 m lattice — one wide, low crown mass per cell
// The lattice is GLOBAL (atlas km), so a tree stands at the same spot whichever layout bakes it. No trees on water,
// beaches, rock, snow, towns, above the treeline (~1.5–1.85 km) or on faces steeper than ~35°; conifers take over
// from ~500 m up.
import { crownScale } from "./land-woodland.js";
import * as THREE from "../vendor/three.module.js";
import { createNoise2D } from "../../atlas/vendor/simplex-noise.js";

export const LAND_TREES_V = 3;
export const KIND = { broad: 0, conifer: 1, groveBroad: 2, groveConifer: 3, willow: 4, scrub: 5 };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// a hash of a lattice cell → 4 numbers in [0, 1)
function cellRand(i, j, salt) {
  let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ Math.imul(salt, 0x9e3779b9);
  const out = [];
  for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15; out.push((h >>> 0) / 4294967296); }
  return out;
}

/** The density field (0..1) and whether conifers grow, at global (x, y) km for a class and height. */
export function landField(seed = 7) {
  const R = mulberry(seed * 7919 + 3), nClump = createNoise2D(R), nClump2 = createNoise2D(R), nHedge = createNoise2D(R), nMix = createNoise2D(R);
  const clump = (x, y) => 0.65 * nClump(x / 0.45, y / 0.45) + 0.35 * nClump2(x / 0.16, y / 0.16);   // groves ~0.2–0.6 km
  const hedge = (x, y) => 1 - Math.abs(nHedge(x / 0.38, y / 0.38));                                 // thin ridges: field edges
  return function at(x, y, cls, h, slope) {
    if (!(cls in BASE)) return null;
    const c = clump(x, y), hr = hedge(x, y);
    let d = 0;
    if (cls === "forest") d = 0.9 * smooth(-0.62, -0.3, c);                                     // woods, with clearings
    else if (cls === "hills") d = 0.42 * smooth(-0.05, 0.35, c) + 0.5 * smooth(0.955, 0.985, hr);
    else if (cls === "land") d = 0.55 * smooth(0.3, 0.6, c) + 0.55 * smooth(0.958, 0.986, hr) + 0.015;   // copses, hedgerows, a few lone trees
    else if (cls === "farm") d = 0.6 * smooth(0.962, 0.988, hr) + 0.35 * smooth(0.55, 0.75, c) + 0.006;  // hedgerows round the fields
    else if (cls === "marsh") d = 0.16 * smooth(0.15, 0.5, c);                                    // willows in wet hollows
    d *= 1 - smooth(1500 + 180 * nMix(x / 3, y / 3), 1850, h);                                   // the treeline
    d *= 1 - smooth(0.55, 0.75, slope);                                                          // no trees on crags
    const conifer = smooth(480, 1050, h + 220 * nMix(x / 1.3, y / 1.3)) > 0.5 || (cls === "forest" && nMix(x / 0.9 + 40, y / 0.9) > 0.45);
    return { d, conifer, willow: cls === "marsh" };
  };
}
const BASE = { forest: 1, hills: 1, land: 1, farm: 1, marsh: 1 };

/**
 * The height of the land AS DRAWN at layout (x, z) metres: past the near ring (layout + 3 km, 30 m lattice) the far ring
 * is a 300 m lattice (city-ground.js "the land round the city"), so on a slope its surface can sit tens of metres off the
 * exact height — a tree or rock put on the exact height would float or sink. Same lattice, same diagonal, same drop.
 */
export function drawnHeight(T, O, size, { near = 3000, far = 24000 } = {}) {
  const [W, D] = size, raw = (x, z) => T.heightAt(O[0] + x / 1000, O[1] + z / 1000), cache = new Map();
  const vert = (step, x0, z0, i, j, drop) => {
    const k = step * 1e12 + i * 1e6 + j; let h = cache.get(k);
    if (h === undefined) { h = Math.max(raw(x0 + i * step, z0 + j * step) + drop, 1); cache.set(k, h); }
    return h;
  };
  return (x, z) => {
    if (Math.abs(x) < W / 2 + near - 30 && Math.abs(z) < D / 2 + near - 30) return raw(x, z) - 0.5;   // the 30 m ring: near enough
    const step = 300, x0 = -W / 2 - far, z0 = -D / 2 - far, fx = (x - x0) / step, fz = (z - z0) / step, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const a = vert(step, x0, z0, i, j, -1.5), b = vert(step, x0, z0, i + 1, j, -1.5), d = vert(step, x0, z0, i, j + 1, -1.5);
    if (u + v <= 1) return a + u * (b - a) + v * (d - a);              // triangle a-d-b
    const e = vert(step, x0, z0, i + 1, j + 1, -1.5);
    return e + (1 - u) * (d - e) + (1 - v) * (b - e);                   // triangle b-d-e
  };
}

/**
 * @param {object} T   createTerrain(...) of the layout (with its erosion)
 * @param {number[]} O the layout's centre in atlas km (layout.frame.origin_km)
 */
export function bakeLandTrees({ T, O, seed = 7, near = 8000, far = 16000, cellNear = 20, cellFar = 70, keepOut = [0, 0], size = null }) {   // size: the layout's [W, D] m → trees stand on the drawn land   // keepOut: half sizes (m) of the box round the layout left to the city's own trees
  const t0 = Date.now(), field = landField(seed), onLand = size ? drawnHeight(T, O, size) : null;
  // the terrain class on a coarse 100 m grid (classAt is the slow part); a fine cell on a class edge asks the exact one
  const CC = 0.1, cx0 = Math.floor((O[0] - far / 1000) / CC) - 1, cy0 = Math.floor((O[1] - far / 1000) / CC) - 1, cn = Math.ceil((2 * far / 1000) / CC) + 3;
  const coarse = new Array(cn * cn);
  for (let j = 0; j < cn; j++) for (let i = 0; i < cn; i++) coarse[j * cn + i] = T.classAt((cx0 + i + 0.5) * CC, (cy0 + j + 0.5) * CC);
  const classAt = (x, y) => {
    const i = Math.floor(x / CC) - cx0, j = Math.floor(y / CC) - cy0; if (i < 1 || j < 1 || i >= cn - 1 || j >= cn - 1) return T.classAt(x, y);
    const k = coarse[j * cn + i];
    if (coarse[j * cn + i - 1] === k && coarse[j * cn + i + 1] === k && coarse[(j - 1) * cn + i] === k && coarse[(j + 1) * cn + i] === k) return k;
    return T.classAt(x, y);
  };
  const pos = [], attr = [];
  const tier = (cellM, inner, outer, salt, grove) => {
    const c = cellM / 1000, i0 = Math.floor((O[0] - outer / 1000) / c), i1 = Math.ceil((O[0] + outer / 1000) / c);
    const j0 = Math.floor((O[1] - outer / 1000) / c), j1 = Math.ceil((O[1] + outer / 1000) / c);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const r = cellRand(i, j, salt), gx = (i + 0.15 + 0.7 * r[0]) * c, gy = (j + 0.15 + 0.7 * r[1]) * c;
      const lx = (gx - O[0]) * 1000, lz = (gy - O[1]) * 1000, m = Math.max(Math.abs(lx), Math.abs(lz));
      if (m < inner || m >= outer || (Math.abs(lx) < keepOut[0] && Math.abs(lz) < keepOut[1])) continue;
      const cls = classAt(gx, gy); if (!(cls in BASE)) continue;
      if (r[2] > 0.92) continue;   // cheap early out: no field is above 0.92
      const h = T.heightAt(gx, gy);
      const e = cellM * 0.5 / 1000, sx = (T.heightAt(gx + e, gy) - T.heightAt(gx - e, gy)) / (cellM), sy = (T.heightAt(gx, gy + e) - T.heightAt(gx, gy - e)) / (cellM);
      const f = field(gx, gy, cls, h, Math.hypot(sx, sy)); if (!f || r[2] >= f.d) continue;
      if (T.waterAt(gx, gy)) continue;
      const kind = grove ? (f.conifer ? KIND.groveConifer : KIND.groveBroad) : f.willow ? KIND.willow : f.conifer ? KIND.conifer : KIND.broad;
      // size: a byte, 0.1 m (trees) / 0.25 m (groves) of crown radius; dense woods grow bigger crowns / wider groves
      const rad = grove ? (14 + 16 * f.d) * (0.75 + 0.5 * r[3]) : (f.conifer ? 2.2 : 3.0) * (0.7 + 0.6 * r[3]) * (0.85 + 0.3 * f.d);
      pos.push(+lx.toFixed(1), +(onLand ? onLand(lx, lz) + 0.3 : h).toFixed(1), +lz.toFixed(1));   // (the draw sinks a tree 0.3 m)
      attr.push(kind, Math.min(255, Math.round(rad / (grove ? 0.25 : 0.1))), Math.floor(r[0] * 255.99), Math.floor(r[1] * 255.99));
    }
  };
  tier(cellNear, 0, near, 11, false);
  tier(cellFar, near, far, 23, true);
  return { n: attr.length / 4, pos: new Float32Array(pos), attr: new Uint8Array(attr), v: LAND_TREES_V, ms: Date.now() - t0 };
}

// ---------- three.js ----------
const LEAF = {
  [KIND.scrub]: ["#648340","#789342","#98a252","#495f39"],   // per kind: base colours (toon), picked by the tone byte
  [KIND.broad]: ["#5c7d43", "#678b4a", "#52733f", "#728f4c", "#5f8550"],
  [KIND.conifer]: ["#3e5b40", "#46644a", "#3a553d", "#4b6847"],
  [KIND.groveBroad]: ["#587a42", "#62844a", "#4f703e", "#6a8a4b"],
  [KIND.groveConifer]: ["#3d5a40", "#445f45", "#39533c"],
  [KIND.willow]: ["#7d9259", "#889c61", "#73884f"],
};

/** Instanced crowns for baked land trees. `toon(hex)` = the city's toon material factory (shared, terrain-shaded). */
// geometry helpers: merge parts into one indexed geometry with a colour attribute (white = takes the leaf colour of the
// instance, darker = trunk / shade, multiplied by it)
function mergeParts(parts) {
  const pos = [], nrm = [], col = [], idx = []; let base = 0;
  for (const { g, rgb } of parts) {
    const gi = g.index ? g : g.toNonIndexed(), P = gi.attributes.position, N = gi.attributes.normal;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(...rgb); }
    if (gi.index) for (let i = 0; i < gi.index.count; i++) idx.push(base + gi.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(base + i);
    base += P.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx);
  return out;
}
const LEAF_W = [1, 1, 1], SHADE = [0.82, 0.84, 0.8], TRUNK = [0.62, 0.42, 0.3];
const ball = (r, sy, x, y, z, w = 6, h = 4, top = false) => { const g = new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, top ? Math.PI / 2 : Math.PI); g.scale(1, sy, 1); g.translate(x, y, z); return g; };
const cone = (r, hgt, x, y, z, seg = 6) => { const g = new THREE.ConeGeometry(r, hgt, seg, 1, true); g.translate(x, y + hgt / 2, z); return g; };
const trunk = (r, hgt) => { const g = new THREE.CylinderGeometry(r * 0.7, r, hgt, 4, 1, true); g.translate(0, hgt / 2, 0); return g; };

/** Instanced crowns for baked land trees. `toon(hex, vc)` = the city's toon material factory (shared, terrain-shaded). */
export function buildLandTrees({ trees, toon, chunk = 2000, habitat = null, survey = false }) {
  const group = new THREE.Group(); group.name = "ground:landTrees";
  if (!trees?.n) return { group, stats: { trees: 0 } };
  // unit shapes (crown radius 1): single trees stand on a trunk; groves are 3–4 overlapping low domes / cones
  // A low flanking crown and a shaded skirt use the same draw call as the parent tree.
  const understory = habitat ? [{ g: ball(0.52, 0.81, -0.78, 0.13, 0.36, 5, 2, true), rgb: [0.52, 0.63, 0.43] }] : [];
  const shapes = {
    [KIND.scrub]: () => mergeParts([{g:ball(.87,.68,0,.26,0,6,3),rgb:LEAF_W},{g:ball(.53,.8,.62,.16,.3,5,3),rgb:SHADE}]),
    [KIND.broad]: () => mergeParts([{ g: trunk(0.12, 1.1), rgb: TRUNK }, { g: ball(1, 0.95, 0, 1.75, 0, habitat ? 5 : 6, 4), rgb: LEAF_W }, { g: ball(habitat ? 0.76 : 0.6, 0.9, habitat ? 0.6 : 0.45, 1.45, 0.3, 5, 3), rgb: SHADE }, ...understory]),
    [KIND.willow]: () => mergeParts([{ g: trunk(0.12, 0.8), rgb: TRUNK }, { g: ball(1.1, 0.7, 0, 1.25, 0), rgb: LEAF_W }]),
    [KIND.conifer]: () => mergeParts([{ g: trunk(0.1, 0.6), rgb: TRUNK }, { g: cone(1, 2.3, 0, 0.5, 0), rgb: LEAF_W }, { g: cone(0.72, 1.7, 0, 1.6, 0), rgb: SHADE }, ...understory]),
    [KIND.groveBroad]: () => mergeParts([{ g: ball(0.72, 0.62, 0, 0, 0, 7, 3, true), rgb: LEAF_W }, { g: ball(0.55, 0.7, 0.5, 0, 0.25, 6, 3, true), rgb: SHADE },
      { g: ball(0.5, 0.55, -0.45, 0, 0.35, 6, 3, true), rgb: LEAF_W }, { g: ball(0.48, 0.66, 0.05, 0, -0.52, 6, 3, true), rgb: SHADE }]),
    [KIND.groveConifer]: () => mergeParts([{ g: cone(0.5, 1.0, 0, 0, 0), rgb: LEAF_W }, { g: cone(0.42, 0.8, 0.5, 0, 0.3), rgb: SHADE },
      { g: cone(0.4, 0.9, -0.42, 0, 0.36), rgb: LEAF_W }, { g: cone(0.38, 0.7, 0.1, 0, -0.5), rgb: SHADE }]),
  };
  if (habitat) {
    shapes[KIND.groveBroad] = () => mergeParts([
      { g: ball(0.83, 0.74, 0, -0.03, 0, 7, 3, true), rgb: SHADE },
      { g: ball(0.56, 0.94, -0.43, 0.11, 0.26, 5, 2, true), rgb: LEAF_W },
      { g: ball(0.48, 0.96, 0.45, 0.04, 0.32, 5, 2, true), rgb: [0.68, 0.76, 0.7] },
      { g: ball(0.51, 1.02, 0.15, 0.12, -0.44, 5, 2, true), rgb: LEAF_W },
    ]);
  }
  const mat = toon(habitat ? "#ffffff~woodland" : "#ffffff", true);   // vertex colours (trunk / shade) × the instance's leaf colour
  const buckets = new Map();   // kind|chunk → [index]
  const { pos, attr } = trees;
  for (let i = 0; i < trees.n; i++) {
    const cell = survey && Math.max(Math.abs(pos[i*3]),Math.abs(pos[i*3+2])) < 2300 ? 380 : chunk;
    const k = [attr[i*4], Math.floor(pos[i*3]/cell),Math.floor(pos[i*3+2]/cell),cell].join("|");
    (buckets.get(k) || buckets.set(k, []).get(k)).push(i);
  }
  const geos = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  // Distant survey tiles share one lightweight canopy per species, including the LOD fallback.
  const proxies = {};
  function canopy(kind) {
    if (!proxies[kind]) {
      const distant = kind === KIND.groveBroad || kind === KIND.groveConifer;
      const pine = kind === KIND.conifer || kind === KIND.groveConifer;
      const g = distant ? ball(.98,.76,0,0,0,6,2,true)
        : pine ? cone(1,3.25,0,.16,0,5) : ball(1.08,.94,0,1.6,0,5,3);
      proxies[kind] = mergeParts([{g,rgb:LEAF_W}]);
    }
    return proxies[kind];
  }
  let tris = 0;
  for (const [key, idx] of buckets) {
    const kind = +key.split("|")[0], grove = kind === KIND.groveBroad || kind === KIND.groveConifer;
    const detailed = !survey || key.endsWith("|380");
    const geo = detailed ? (geos[kind] ||= shapes[kind]()) : canopy(kind);
    const im = new THREE.InstancedMesh(geo, mat, idx.length);
    idx.forEach((i, n) => {
      const r = attr[i * 4 + 1] * (grove ? 0.25 : 0.1), turn = (attr[i * 4 + 2] / 256) * Math.PI * 2, tone = attr[i * 4 + 3] / 256;
      q.setFromAxisAngle(up, turn);
      const tall = kind === KIND.conifer ? 1 + 0.3 * tone : kind === KIND.broad ? 0.9 + 0.35 * tone : 1;
      s.set(r * (grove ? 1 + 0.35 * tone : 1), r * tall * (grove ? 0.55 : 1), r * (grove ? 1.35 - 0.35 * tone : 1));   // a grove: ~half as tall as it is wide
      const stand = habitat ? habitat.field(habitat.origin[0] + pos[i*3] / 1000, habitat.origin[1] + pos[i*3+2] / 1000) : 0;
      if (habitat) {
        const [width, height] = crownScale({ grove, conifer: kind === KIND.conifer, willow: kind === KIND.willow, tone, stand });
        s.set(r * width, r * height, r * width * (0.82 + tone * 0.32));
      }
      v.set(pos[i * 3], pos[i * 3 + 1] - (grove ? 1.5 : 0.3), pos[i * 3 + 2]);
      im.setMatrixAt(n, m4.compose(v, q, s));
      const pal = LEAF[kind]; c.set(pal[Math.floor(tone * pal.length) % pal.length]);
      if (habitat) c.multiplyScalar(0.66 + 0.54 * stand);
      im.setColorAt(n, c);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere(); im.name = `ground:landTrees:${key}`;
    im.castShadow = false; im.receiveShadow = true;
    im.userData.inkMask = "land";
    if (survey && key.endsWith("|380")) {
      const lod = new THREE.LOD();
      lod.position.copy(im.boundingSphere.center);
      im.position.copy(lod.position).negate();
      lod.addLevel(im,0);
      if (kind===KIND.scrub) lod.addLevel(new THREE.Group(),570,.12);
      else {
        const proxy = new THREE.InstancedMesh(canopy(kind),mat,idx.length);
        proxy.instanceMatrix=im.instanceMatrix; proxy.instanceColor=im.instanceColor;
        proxy.position.copy(im.position); proxy.userData.inkMask="land"; proxy.name=im.name+":far";
        lod.addLevel(proxy,940,.1);
      }
      group.add(lod);
    } else group.add(im);
    tris += idx.length * (geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3);
  }
  return { group, stats: { trees: trees.n, meshes: buckets.size, tris } };
}
