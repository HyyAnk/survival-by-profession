// city-far.js — the FAR CITY (owner 2026-12-10: "cảnh trên cao bị cụt bản đồ"): every atlas lot round a layout that the
// layout does not draw, out to the horizon, as simple massing by the lot's use — so a high camera (a plane, a helicopter,
// a rooftop) sees whole cities and the next city along the coast instead of a 1.6 km island of buildings on grey land.
//
//   data   = { meta, bytes } of channel/atlas/build/far/<layout>.{json,bin} (pipeline/atlas/far-city-build.mjs)
//   const F = createFarCity({ data, layout, heightAt, waterAt, toon, palette, ringHeight });  group.add(F.group);
//   F.update(camLocal, frustum, groupMatrix)  — per frame (city.update calls it): tiles of 1 km, three levels by distance
//
// Levels (built the first time a tile needs them, like the city's own tiles):
//   0 (< 1.2 km)  every building along the block's street fronts (houses with gables, rows, shops, blocks, towers)
//   1 (< 4.5 km)  each block front as a few long segments of its typical height; towers and cores stay
//   2 (beyond)    the block's ground in its roofscape colour + one prism for mid-rise blocks; towers stay (the skyline)
// Ground: each lot's own fill (yard grass / paving / park green) a little over the horizon ring under it, so the streets
// read as the grey gaps between blocks. Ink-free like the land rings (a whole city of outlines turns to noise).
// The layout's own lots are left out by the baker; the lots in its 260 m pad sit on its ground lattice.
import * as THREE from "../vendor/three.module.js";
import { corridorGroup } from "./city-corridors.js";
import { buildLandTrees, KIND as TREE } from "./land-trees.js";
import { createFarStreets, POST_GEO, CAR_GEO } from "./city-far-lights.js";

import { matchDistricts, districtLevel } from "./city-districts.js";
const FAR_HEX = "#fdfdfd";   // its own vertex-colour material: never the land rings' "#ffffff" (terrain-shade paints rock on that one's steep faces)
const PAD = 260;             // city-ground.js: the base lattice covers the layout box + 260 m

// ---------- what stands on a lot (by kind, then zone) — the near layout's mix (city-layout.mjs), as plain boxes ----------
// w / d = frontage width / depth, h = height (m), roof gable | flat, wall = palette slot, wt = weight
const B = {
  house:  { w: [8, 12], d: [8, 11], h: [5.5, 7.5], roof: "gable", wall: "wall_a", gap: [2, 6] },
  row:    { w: [5, 8], d: [12, 16], h: [6.5, 10], roof: "gable", wall: "wall_a" },
  shop:   { w: [8, 18], d: [12, 16], h: [4, 19], roof: "flat", wall: "wall_a" },
  mid:    { w: [14, 30], d: [16, 24], h: [20, 52], roof: "flat", wall: "wall_b" },
  block:  { w: [18, 34], d: [14, 20], h: [14, 30], roof: "flat", wall: "wall_b" },
  rtower: { w: [18, 36], d: [16, 28], h: [55, 125], roof: "flat", wall: "wall_b" },
  tower:  { w: [24, 44], d: [22, 40], h: [80, 210], roof: "flat", wall: "glass_dark" },
  garage: { w: [26, 44], d: [26, 36], h: [10, 16], roof: "flat", wall: "concrete" },
  shed:   { w: [10, 16], d: [10, 16], h: [4.5, 6], roof: "flat", wall: "metal" },
};
const SHOP = new Set(["shops_row", "diner", "corner_shop", "restaurant", "cafe", "bar", "bank", "pharmacy", "bakery", "barbershop", "clinic", "hardware_store", "gun_store", "supermarket", "car_dealer", "dental_clinic", "vet_clinic", "gym", "motel"]);
const INDUSTRY = new Set(["warehouse", "factory_shed", "truck_yard", "workshop", "@factory", "@depot", "@power_plant", "@studio"]);
const LANDMARK_H = { "@stadium": 24, "@hospital": 32, "@mall": 15, "@school": 12, "@military_base": 7, "@airport": 9, "@rail_station": 16, "@police_station": 12, "@fire_station": 10, "@ambulance_station": 9, "@city_hall": 26, "@cathedral": 34, "@museum": 18, "@library": 15, "@hotel": 60, "@research_lab": 40 };
// the facade the shader draws on a wall (city-far.js FACADE_*): 0 none · 1 house · 2 flats · 3 shop (shop glass below) ·
// 4 office ribbons · 5 curtain wall · 6 shed panels · 7 civic grid
const FK = { none: 0, house: 1, flats: 2, shop: 3, office: 4, glass: 5, shed: 6, civic: 7 };
const SPEC_FK = new Map([[B.house, FK.house], [B.row, FK.flats], [B.block, FK.flats], [B.rtower, FK.flats], [B.shop, FK.shop], [B.mid, FK.office], [B.tower, FK.glass], [B.garage, FK.shed], [B.shed, FK.shed]]);
const SETBACK = { downtown: [0, 0.5], commercial: [0, 2], residential_dense: [1, 3], residential: [5, 7], industrial: [2, 6], port: [2, 6] };

function mixFor(kind, zone) {
  if (kind === "park" || kind === "pocket_park" || kind === "@park") return { open: "park" };
  if (kind === "plaza" || kind === "vacant_lot" || kind === "construction_site") return { open: kind === "plaza" ? "plaza" : "soil" };
  if (kind === "container_yard") return { yard: "containers", ground: "asphalt" };
  if (INDUSTRY.has(kind) || (zone === "industrial" && !SHOP.has(kind)) || zone === "port") return { shed: true, ground: "concrete" };
  if (kind === "gas_station") return { m: [["shed", 1]], ground: "concrete" };
  if (kind === "parish_church" || kind === "church") return { church: true, ground: "yard" };
  if (kind === "water_tower") return { tall: { w: [8, 10], d: [8, 10], h: [24, 32], wall: "metal" }, ground: "yard" };
  if (kind === "parking_garage") return { m: [["garage", 3]], ground: "concrete" };
  if (kind === "office_tower") return { m: [["mid", 3], ["tower", 5], ["shop", 1]], core: "tower", ground: "concrete" };
  if (kind === "mixed_midrise") return { m: [["shop", 5], ["mid", 3], ["block", 1]], core: "block", ground: "concrete" };
  if (kind === "hotel" || kind === "motel") return { m: [["mid", 2], ["shop", 1]], ground: "concrete" };
  if (kind === "rowhouses") return { m: [["row", 6], ["shop", 1]], ground: "yard" };
  if (kind === "apartment_block") return { m: [["rtower", 2], ["block", 3], ["shop", 1]], ground: "yard" };
  if (kind === "houses") return { m: [["house", 1]], ground: "yard" };
  if (kind === "garage") return { m: [["shed", 1]], ground: "concrete" };
  if (kind[0] === "@") return { landmark: kind, ground: "concrete" };
  if (SHOP.has(kind) || zone === "commercial") return { m: [["shop", 5], ["mid", 2]], ground: "concrete" };
  if (zone === "downtown") return { m: [["mid", 3], ["shop", 3], ["tower", 2]], core: "tower", ground: "concrete" };
  if (zone === "residential_dense") return { m: [["row", 3], ["block", 2], ["rtower", 1], ["shop", 1]], ground: "yard" };
  return { m: [["house", 1]], ground: "yard" };
}

// ---------- small helpers ----------
const rng = (seed) => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const lerp = (r, [a, b], p = 1) => a + Math.pow(r(), p) * (b - a);
const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function inside(p, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function rayDepth(p, dir, P) {
  let best = Infinity;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1];
    const den = dir[0] * ez - dir[1] * ex; if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den, u = ((a[0] - p[0]) * dir[1] - (a[1] - p[1]) * dir[0]) / den;
    if (t > 0.05 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  return best;
}
const quad = (c, ax, w, d) => { const nx = [-ax[1], ax[0]]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [c[0] + ax[0] * (s * w) / 2 + nx[0] * (t * d) / 2, c[1] + ax[1] * (s * w) / 2 + nx[1] * (t * d) / 2]); };
function overlap(A, Bq) { // SAT, convex quads, 0.3 m tolerance
  for (const P of [A, Bq]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], n = [-(b[1] - a[1]), b[0] - a[0]];
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const p of A) { const v = p[0] * n[0] + p[1] * n[1]; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const p of Bq) { const v = p[0] * n[0] + p[1] * n[1]; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    const L = Math.hypot(...n) || 1; if (a1 <= b0 + 0.3 * L || b1 <= a0 + 0.3 * L) return false;
  }
  return true;
}
function inset(P, d) { // each vertex along its bisector (blocks are convex-ish); null when it collapses
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    const u = norm([b[0] - a[0], b[1] - a[1]]), v = norm([c[0] - b[0], c[1] - b[1]]);
    const nu = [-u[1], u[0]], nv = [-v[1], v[0]], bis = norm([nu[0] + nv[0], nu[1] + nv[1]]);
    const cos = Math.max(0.35, bis[0] * nu[0] + bis[1] * nu[1]);
    out.push([b[0] + (bis[0] * d) / cos, b[1] + (bis[1] * d) / cos]);
  }
  return area(out) > 30 && Math.sign(area(out)) === Math.sign(area(P)) ? out : null;
}
const norm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
function obb(P) { // the box of the longest edge's axis round the polygon
  let ax = [1, 0], bl = 0;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > bl) { bl = l; ax = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; } }
  const nx = [-ax[1], ax[0]]; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const p of P) { const u = p[0] * ax[0] + p[1] * ax[1], v = p[0] * nx[0] + p[1] * nx[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  return { c: [ax[0] * cu + nx[0] * cv, ax[1] * cu + nx[1] * cv], ax, w: u1 - u0, d: v1 - v0 };
}

/**
 * @param {object} o
 * @param {{meta: object, bytes: Uint8Array}} o.data   the baked far-city file
 * @param {object} o.layout      the layout (size_m)
 * @param {Function} o.heightAt  the land (layout metres)
 * @param {Function} o.waterAt
 * @param {Function} o.toon      (hex, vertexColors) → material (the city's, so terrain shade patches it)
 * @param {object} o.palette     the City Kit palette (slots + themes per city)
 * @param {object} [o.ringHeight] Height on the rendered landscape triangles
 */
import { distantDisaster } from "./city-disaster-sky.js";
import { distantKind } from './city-skyline.js';
export function createFarCity({ data, layout, disaster, regionAt, heightAt, waterAt, toon, palette, ringHeight, noInk = [], glow = null, lights = true, traffic = true, lodDist = [1200, 4500], tile = 1000 }) {
  const meta = data.meta, I = new Int16Array(data.bytes.buffer, data.bytes.byteOffset, data.bytes.byteLength >> 1);
  const [W, D] = layout.size_m;
  const group = new THREE.Group(); group.name = "city:far";
  const stats = { lots: 0, tiles: 0, built: [0, 0, 0], tris: [0, 0, 0], trees: [0, 0, 0], skipped: 0 };
  // one material for the whole far city: vertex colours + the facade shader (windows by day, lit windows at night: sky.js
  // lights glow kind "far" through the city's glow map; off under a blackout / without a sky)
  const KEY = `${FAR_HEX}~far`;
  if (glow && lights) glow.set(KEY, "far");
  const MAT = patchFacade(toon(KEY, true));

  // Lots, trees and rock share the same rendered grid, including the seam between rings.
  const inPad = (x, z) => Math.abs(x) <= W / 2 + PAD && Math.abs(z) <= D / 2 + PAD;
  const surf = (x, z) => inPad(x, z) ? heightAt(x, z) - 0.16
    : ringHeight?.(x, z) ?? heightAt(x, z);
  const wet = (x, z) => { const w = waterAt(x, z); return w && heightAt(x, z) < w.level; };

  if (layout.network?.streets) {
    const corridors = corridorGroup(layout, surf, wet, toon);
    group.add(corridors); noInk.push(corridors);
    stats.corridorTris = corridors.children.reduce((sum, m) => sum + m.geometry.index.count / 3, 0);
  }

  // ---------- colours: the City Kit palette, each city's theme ----------
  const slotOf = (city, name, r) => { const v = palette.themes?.[city]?.[name] ?? palette.slots[name] ?? "#b9b8b2"; return Array.isArray(v) ? v[Math.floor(r() * v.length)] : v; };
  const col = new THREE.Color(), shadeHex = (hex, k) => { col.set(hex); col.multiplyScalar(k); return [col.r, col.g, col.b]; };
  const rgb = (hex) => { col.set(hex); return [col.r, col.g, col.b]; };
  // a tower's skin: pale glass most often, render / stone now and then, the dark glass on a few (palette slots)
  const towerHex = (city, r) => { const u = r(); return u < 0.45 ? mixHex(slotOf(city, "glass", r), slotOf(city, "wall_c", r), 0.4) : u < 0.8 ? slotOf(city, u < 0.62 ? "wall_b" : "wall_c", r) : slotOf(city, "glass_dark", r); };
  const GROUND = { yard: palette.slots.grass, park: "#7fa363", plaza: palette.slots.sidewalk, soil: palette.slots.soil || "#9c8a6c", concrete: palette.slots.concrete, asphalt: "#8a8c8a" };

  // ---------- the lots, into 1 km tiles ----------
  const tiles = new Map(), match = matchDistricts(data.districts ?? []);
  stats.districtLots = 0;
  let streets = null;   // set at the end (the roads); level-0 tiles are only built from update()
  const N16 = meta.r16 != null ? meta.n16 : I.length;   // v2: the roads follow the lots
  for (let o = 0; o < N16;) {
    const n = I[o], zone = meta.zones[I[o + 1]], kind = meta.kinds[I[o + 2]], city = meta.cities[I[o + 3]], hint = I[o + 4], seed = I[o + 5];
    const P = []; for (let k = 0; k < n; k++) P.push([I[o + 6 + 2 * k], I[o + 7 + 2 * k]]);
    o += 6 + 2 * n;
    // the layout's own lots are not in the file (far-city-build.mjs); a lot in the 260 m pad sits on the layout's ground lattice
    if (!layout.draft?.spine && P.every(([x, z]) => Math.abs(x) < W / 2 && Math.abs(z) < D / 2)) { stats.skipped++; continue; }
    let cx = 0, cz = 0; for (const p of P) { cx += p[0]; cz += p[1]; } cx /= n; cz /= n;
    const key = `${Math.floor(cx / tile)},${Math.floor(cz / tile)}`;
    if (!tiles.has(key)) { const [i, j] = key.split(",").map(Number); tiles.set(key, { key, x0: i * tile, z0: j * tile, lots: [], levels: [null, null, null], shown: -1, y: [Infinity, -Infinity] }); }
    const shell = match(P);
    if (shell) stats.districtLots++;
    const lot = { P, shell, zone, kind, city, hint, seed, c: [cx, cz] };
    if (disaster?.day) lot.open = !!mixFor(distantKind(layout,lot),zone).open;
    tiles.get(key).lots.push(lot); stats.lots++;
  }
  stats.tiles = tiles.size;
  const damage = distantDisaster(tiles,layout,disaster,surf,wet,regionAt);
  if (damage) Object.assign(stats, { burnedLots: damage.burned, darkLots: damage.dark, smoke: damage.smoke.length });

  // ---------- geometry ----------
  function builder() {
    let outage = false, soot = 0;
    function beginLot(lot) { outage = lot.outage; soot = lot.scorch ?? 0; }
    const pos = [], nrm = [], cl = [], fb = [], fe = [], cur = [0, 0, 0], NOE = [-1, 0, 0];
    const tri = (a, b, c, n, cc, ea = NOE, eb = NOE, ec = NOE) => { pos.push(...a, ...b, ...c); fe.push(...ea, ...eb, ...ec); for (let k = 0; k < 3; k++) { nrm.push(...n); cl.push(...cc); fb.push(...cur); } };
    /** what the next faces are: the building's ground height, its facade kind (FK), a random number of its own */
    const set = (base, kind, seed) => { cur[0] = base; cur[1] = outage ? -kind : kind; cur[2] = seed; };
    /** a convex face (3–4 points) turned to face `want` (its winding and normal follow, whatever order the points came in) */
    const face = (pts, want, cc, ex = null) => {   // ex: per point (u, length, top) of a wall
      const [a, b, c] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
      let P = pts, E = ex; if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { P = pts.slice().reverse(); E = ex && ex.slice().reverse(); n = [-n[0], -n[1], -n[2]]; }
      for (let i = 1; i < P.length - 1; i++) E ? tri(P[0], P[i], P[i + 1], n, cc, E[0], E[i], E[i + 1]) : tri(P[0], P[i], P[i + 1], n, cc);
    };
    /** a prism over footprint Q from y0 to y1; gable > 0: Q is a quad, the ridge (gable m over y1) along its first edge */
    const prism = (Q, y0, y1, wallHex, roofHex, gable = 0) => {
      const wall = rgb(wallHex), side = shadeHex(wallHex, 0.88), roof = rgb(roofHex), m = Q.length;
      if (soot) for (const colour of [wall,side,roof]) {
        for (let k = 0; k < 3; k++) colour[k] *= 1-soot;
      }
      let cx = 0, cz = 0; for (const p of Q) { cx += p[0]; cz += p[1]; } cx /= m; cz /= m;
      for (let i = 0; i < m; i++) {
        const a = Q[i], b = Q[(i + 1) % m], out = [(a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], out, i % 2 ? side : wall, [[0, L, y1], [L, L, y1], [L, L, y1], [0, L, y1]]);
      }
      if (gable && m === 4) {   // Q = quad(): 0 (−,−) 1 (+,−) 2 (+,+) 3 (−,+) — the ridge from mid(0,3) to mid(1,2)
        const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r0 = mid(Q[0], Q[3]), r1 = mid(Q[1], Q[2]), yr = y1 + gable;
        const e = (p) => [p[0], y1, p[1]], R0 = [r0[0], yr, r0[1]], R1 = [r1[0], yr, r1[1]];
        const s1 = mid(Q[0], Q[1]), s2 = mid(Q[2], Q[3]);
        face([e(Q[0]), e(Q[1]), R1, R0], [s1[0] - cx, 1, s1[1] - cz], roof);
        face([e(Q[2]), e(Q[3]), R0, R1], [s2[0] - cx, 1, s2[1] - cz], shadeHex(roofHex, 0.84));
        face([e(Q[0]), e(Q[3]), R0], [r0[0] - cx, 0, r0[1] - cz], wall);
        face([e(Q[1]), e(Q[2]), R1], [r1[0] - cx, 0, r1[1] - cz], side);
      } else flat(Q, y1, roof);
    };
    const flat = (Q, y, cc, ys = null) => {   // a flat polygon (fan from the triangulation), facing up
      const tris = THREE.ShapeUtils.triangulateShape(Q.map((p) => new THREE.Vector2(p[0], p[1])), []);
      for (const [a, b, c] of tris) {
        const A = [Q[a][0], ys ? ys[a] : y, Q[a][1]], Bv = [Q[b][0], ys ? ys[b] : y, Q[b][1]], C = [Q[c][0], ys ? ys[c] : y, Q[c][1]];
        // keep it facing up whatever the winding
        const up = (Bv[2] - A[2]) * (C[0] - A[0]) - (Bv[0] - A[0]) * (C[2] - A[2]);
        if (up >= 0) tri(A, Bv, C, [0, 1, 0], cc); else tri(A, C, Bv, [0, 1, 0], cc);
      }
    };
    const mesh = (name) => {
      if (!pos.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3));
      g.setAttribute("farb", new THREE.Float32BufferAttribute(fb, 3));
      g.setAttribute("fare", new THREE.Float32BufferAttribute(fe, 3));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, MAT); m.name = name; m.castShadow = false; m.receiveShadow = true;
      m.userData.inkMask = "land"; noInk.push(m);   // ink-free like the land rings
      return m;
    };
    return { prism, flat, mesh, set, beginLot, count: () => pos.length / 9 };
  }

  // a box on the land: base = the lowest ground corner (sunk 0.4 m), top = the highest + h; fk = its facade (FK);
  // units > 0 (level 0, a flat roof): that many plant boxes / stair heads on the roof, so a low pass sees roofs, not lids
  const box = (G, Q, h, wallHex, roofHex, gable = 0, fk = FK.none, units = 0, r = null) => {
    let lo = Infinity, hi = -Infinity;
    for (const [x, z] of Q) { if (wet(x, z)) return false; const y = surf(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    G.set(lo, fk, ((Q[0][0] * 12.9898 + Q[0][1] * 78.233) % 1 + 1) % 1);
    G.prism(Q, lo - 0.4, hi + h, wallHex, roofHex, gable);
    if (units && !gable && Q.length === 4 && r) {
      const ax = norm([Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]]), w = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), d = Math.hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]);
      const c = [(Q[0][0] + Q[2][0]) / 2, (Q[0][1] + Q[2][1]) / 2], nx = [-ax[1], ax[0]], top = hi + h;
      G.set(top, FK.none, 0);
      for (let k = 0; k < units; k++) {
        const uw = Math.min(w * 0.4, 2.4 + r() * 3.2), ud = Math.min(d * 0.4, 2 + r() * 2.6), uh = 1.4 + r() * 1.8;
        const su = (r() - 0.5) * (w - uw - 1.5), sv = (r() - 0.5) * (d - ud - 1.5);
        const q = quad([c[0] + ax[0] * su + nx[0] * sv, c[1] + ax[1] * su + nx[1] * sv], ax, uw, ud);
        G.prism(q, top - 0.05, top + uh, r() < 0.6 ? "#8c979c" : wallHex, "#6d7173");
      }
    }
    return true;
  };
  const unitsFor = (lv, h, r) => (lv === 0 && h > 7 ? 1 + (r() < 0.6 ? 1 : 0) + (h > 30 ? 1 : 0) : 0);

  // ---------- trees: parks in clumps round a lawn + edge trees, yards behind the houses (levels 0 / 1; owner rules:
  // parks read as parks, never trees on a grid) — instanced crowns of land-trees.js ----------
  const conifers = { ALD: 0.4, THW: 0.35, IRV: 0.15 };
  function lotTrees(L, lv, mix, out) {
    const r = rng(L.seed + 31), P = L.P, a = Math.abs(area(P)), keep = lv === 0 ? 1 : 0.45;
    const add = (x, z, big = 1) => {
      if (r() > keep || !inside([x, z], P) || wet(x, z)) return;
      const con = r() < (conifers[L.city] ?? 0.08);
      out.push(x, surf(x, z) + 0.3, z, con ? TREE.conifer : TREE.broad, Math.round((26 + r() * 18) * big), Math.floor(r() * 256), Math.floor(r() * 256));
    };
    if (mix.open === "park") {
      const ring = inset(P, 4);
      if (ring) for (let i = 0; i < ring.length; i++) {   // edge trees, loosely spaced
        const p = ring[i], q = ring[(i + 1) % ring.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        for (let t = 3 + r() * 6; t < len - 2; t += 9 + r() * 8) if (r() < 0.75) add(p[0] + (q[0] - p[0]) * t / len + (r() - 0.5) * 3, p[1] + (q[1] - p[1]) * t / len + (r() - 0.5) * 3);
      }
      const o = obb(P), clumps = Math.max(1, Math.round(a / 2600));   // clumps round an open lawn in the middle
      for (let k = 0; k < clumps; k++) {
        const ang = r() * Math.PI * 2, rad = 0.3 + r() * 0.15;
        const cx = o.c[0] + o.ax[0] * Math.cos(ang) * o.w * rad - o.ax[1] * Math.sin(ang) * o.d * rad, cz = o.c[1] + o.ax[1] * Math.cos(ang) * o.w * rad + o.ax[0] * Math.sin(ang) * o.d * rad;
        const n = 5 + Math.floor(r() * 9), spread = 7 + r() * 9;
        for (let i = 0; i < n; i++) { const t = r() * Math.PI * 2, d = Math.sqrt(r()) * spread; add(cx + Math.cos(t) * d, cz + Math.sin(t) * d, 0.9 + r() * 0.3); }
      }
      return;
    }
    if (mix.ground !== "yard") return;
    const back = inset(P, (L.kind === "houses" ? 19 : 22)); if (!back) return;   // behind the houses / rows
    const xs = back.map((p) => p[0]), zs = back.map((p) => p[1]), n = Math.round(Math.abs(area(back)) / (L.kind === "houses" ? 260 : 520));
    for (let i = 0; i < n; i++) add(Math.min(...xs) + r() * (Math.max(...xs) - Math.min(...xs)), Math.min(...zs) + r() * (Math.max(...zs) - Math.min(...zs)), 0.85);
  }

  function lotGeometry(G, L, lv, trees) {
    G.beginLot(L);
    const r = rng(L.seed + 1), mix = mixFor(distantKind(layout,L), L.zone);
    // A mountain observatory occupies a small platform, not the entire sloping reserve.
    const P = L.kind === "@observatory" ? quad(L.c, [1,0], 42, 35) : L.P;
    // each building its own wall colour (one paint per block read as a block of one colour); the slots of one pick share an
    // index (a matching set, palette note)
    const wallOf = (slot) => { const v = palette.themes?.[L.city]?.[slot] ?? palette.slots[slot]; return Array.isArray(v) ? v[Math.floor(r() * v.length)] : (v || "#b9b8b2"); };
    const roofFlat = slotOf(L.city, "roof_flat", r), roofPitch = slotOf(L.city, "roof_pitch", r);
    const ys = P.map(([x, z]) => surf(x, z) + 0.3);
    // ---- the lot's ground (every level); far away a built block takes its roofscape colour ----
    let gHex = GROUND[mix.open || mix.ground || "yard"] || GROUND.concrete;
    if (lv === 2 && mix.open === "park") gHex = "#628455";   // no trees this far: the canopy's colour
    if (lv === 2 && !mix.open) gHex = mix.ground === "yard" ? mixHex(GROUND.yard, roofPitch, L.kind === "houses" ? 0.45 : 0.6) : mixHex(GROUND.concrete, roofFlat, 0.5);
    G.set(0, FK.none, 0);
    G.flat(P, 0, rgb(gHex), ys);
    if (L.shell) {
      // Same footprints and tower heights in every level. Only rooftop plant and small houses simplify.
      for (const b of L.shell.buildings) {
        const angle = b.rot * Math.PI / 180;
        const Q = quad([b.x,b.z], [Math.cos(angle),-Math.sin(angle)], b.w, b.d);
        const glass = b.type.startsWith("office"), house = b.type === "detached_house";
        const skin = glass ? towerHex(L.city, r) : wallOf("wall_b");
        const gear = rng(Math.floor(b.x * 13 + b.z * 7));
        box(G, Q, b.h, skin, house ? roofPitch : roofFlat, house && lv < 2 ? 2 : 0,
          glass ? FK.office : house ? FK.house : FK.flats, unitsFor(lv, b.h, gear), gear);
      }
      return;
    }
    if (lv < 2 && trees) lotTrees(L, lv, mix, trees);
    if (mix.open) return;
    const [sb0, sb1] = SETBACK[L.zone] || [1, 3];
    const tall = (spec) => spec === B.tower || spec === B.rtower;

    // ---- landmarks: one massing of the lot (a tower on a podium when it is one) ----
    if (mix.landmark) {
      const pod = inset(P, 6) || P, h = L.hint > 2 ? L.hint : L.hint === 2 ? 160 + r() * 80 : (LANDMARK_H[mix.landmark] ?? 22 + r() * 10);
      if (h > 60) {
        box(G, pod, 14, wallOf("wall_c"), roofFlat, 0, FK.civic);
        const o = obb(pod), s = Math.min(52, o.w * 0.6, o.d * 0.6);
        box(G, quad(o.c, o.ax, s, s), h, towerHex(L.city, r), roofFlat, 0, FK.glass, unitsFor(lv, h, r), r);
      } else box(G, pod, h, wallOf("wall_c"), roofFlat, 0, FK.civic);
      return;
    }
    // ---- industry: one or two big sheds over the lot ----
    if (mix.shed || mix.yard) {
      const inn = inset(P, 5); if (!inn) return; const o = obb(inn);
      if (mix.yard) {   // containers in rows (level 0/1), one low block far away
        if (lv === 2) { box(G, quad(o.c, o.ax, o.w * 0.8, o.d * 0.7), 3.5, "#8a6a4c", "#8a6a4c"); return; }
        const C = ["#b4483a", "#2f6b5c", "#c98a2b", "#3b5f8a", "#8a8f94", "#7a4b7a"];
        for (let u = -o.w / 2 + 8; u < o.w / 2 - 8; u += 14) for (let v = -o.d / 2 + 5; v < o.d / 2 - 5; v += 4.2) {
          if (r() < 0.25) continue;
          const c = [o.c[0] + o.ax[0] * u - o.ax[1] * v, o.c[1] + o.ax[1] * u + o.ax[0] * v];
          if (!inside(c, inn)) continue;
          const hh = 2.6 * (1 + Math.floor(r() * 2)), cc = C[Math.floor(r() * C.length)];
          box(G, quad(c, o.ax, 12.2, 2.45), hh, cc, cc);
        }
        return;
      }
      const two = o.w > 90 && r() < 0.6, h = 8 + r() * 6, wallH = r() < 0.5 ? slotOf(L.city, "metal", r) : wallOf("wall_b");
      if (two) for (const s of [-1, 1]) box(G, quad([o.c[0] + o.ax[0] * s * o.w * 0.24, o.c[1] + o.ax[1] * s * o.w * 0.24], o.ax, o.w * 0.42, o.d * 0.72), h * (s > 0 ? 1 : 0.8), wallH, roofFlat, 0, FK.shed, unitsFor(lv, h, r), r);
      else box(G, quad(o.c, o.ax, o.w * 0.78, o.d * 0.72), h, wallH, roofFlat, 0, FK.shed, unitsFor(lv, h, r), r);
      return;
    }
    if (mix.church) {
      const o = obb(inset(P, 8) || P), w = Math.min(16, o.w * 0.4), d = Math.min(30, o.d * 0.7);
      box(G, quad(o.c, o.ax, d, w), 11, wallOf("wall_c"), roofPitch, 6, FK.civic);
      box(G, quad([o.c[0] + o.ax[0] * (d / 2 + 3), o.c[1] + o.ax[1] * (d / 2 + 3)], o.ax, 5, 5), 32, wallOf("wall_c"), roofPitch, 0, FK.civic);
      return;
    }
    if (mix.tall) { const o = obb(P); box(G, quad(o.c, o.ax, 9, 9), lerp(r, mix.tall.h), slotOf(L.city, "metal", r), roofFlat); return; }

    const choose = () => { const tot = mix.m.reduce((s, [, w]) => s + w, 0); let u = r() * tot; for (const [id, w] of mix.m) { u -= w; if (u <= 0) return B[id]; } return B[mix.m[0][0]]; };
    const taken = [];
    const fronts = [];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len >= 10) fronts.push({ a, b, len, ax: [(b[0] - a[0]) / len, (b[1] - a[1]) / len], nIn: [-(b[1] - a[1]) / len, (b[0] - a[0]) / len] }); }
    // P is counter-clockwise in (x, z) with z = map down: the inside is to the LEFT of a→b in a right-handed x/z … check once
    if (fronts.length) { const f = fronts[0], m = [(f.a[0] + f.b[0]) / 2 + f.nIn[0], (f.a[1] + f.b[1]) / 2 + f.nIn[1]]; if (!inside(m, P)) for (const g of fronts) g.nIn = [-g.nIn[0], -g.nIn[1]]; }

    if (lv === 0) {   // ---- every building along the fronts ----
      for (const f of fronts) {
        let t = 1.5 + r() * 2;
        while (t < f.len - 4) {
          const c0 = choose(), spec = c0 === B.tower ? B.mid : c0 === B.rtower ? B.block : c0, room = f.len - t - 1, setback = sb0 + r() * (sb1 - sb0);   // towers only from the core step: the same at every level
          const probe = [f.a[0] + f.ax[0] * (t + 4) + f.nIn[0] * (setback + 0.2), f.a[1] + f.ax[1] * (t + 4) + f.nIn[1] * (setback + 0.2)];
          const depth = Math.min(rayDepth(probe, f.nIn, P), tall(spec) ? 60 : 45) - 1;
          const w = Math.min(spec.w[1], room, lerp(r, spec.w)), d = Math.min(spec.d[1], depth, lerp(r, spec.d));
          if (w < spec.w[0] * 0.75 || d < spec.d[0] * 0.75) { t += 3; continue; }
          const c = [f.a[0] + f.ax[0] * (t + w / 2) + f.nIn[0] * (setback + d / 2), f.a[1] + f.ax[1] * (t + w / 2) + f.nIn[1] * (setback + d / 2)];
          const Q = quad(c, f.ax, w, d);
          if (!Q.every((q) => inside(q, P)) || taken.some((T) => overlap(T, Q))) { t += 2.5; continue; }
          taken.push(Q);
          const h = lerp(r, spec.h, 1.6), gable = spec.roof === "gable" ? Math.min(w, d) * (0.32 + r() * 0.12) : 0;
          // a gable's ridge runs along the street for rows, across the plot for a house now and then
          const Qr = spec === B.house && r() < 0.4 ? [Q[1], Q[2], Q[3], Q[0]] : Q;
          box(G, Qr, h, wallOf(spec.wall), gable ? roofPitch : roofFlat, gable, SPEC_FK.get(spec), gable ? 0 : unitsFor(0, h, r), r);
          t += w + (spec.gap ? lerp(r, spec.gap) : r() < 0.14 ? 1.6 + r() * 1.8 : 0);
        }
      }
    } else if (lv === 1) {   // ---- each front as a few long segments ----
      const spec0 = choose(), low = spec0 === B.house || spec0 === B.row;
      for (const f of fronts) {
        let t = 2;
        while (t < f.len - 8) {
          const spec = tall(spec0) ? B.block : spec0, seg = Math.min(f.len - t - 2, 22 + r() * 30);
          if (seg < 8) break;
          const setback = sb0 + r() * (sb1 - sb0), d = Math.min(lerp(r, spec.d), rayDepth([f.a[0] + f.ax[0] * (t + seg / 2) + f.nIn[0] * 0.3, f.a[1] + f.ax[1] * (t + seg / 2) + f.nIn[1] * 0.3], f.nIn, P) * 0.45);
          if (d >= 5) {
            const c = [f.a[0] + f.ax[0] * (t + seg / 2) + f.nIn[0] * (setback + d / 2), f.a[1] + f.ax[1] * (t + seg / 2) + f.nIn[1] * (setback + d / 2)];
            const Q = quad(c, f.ax, seg, d);
            if (Q.every((q) => inside(q, P)) && !taken.some((T) => overlap(T, Q))) {
              taken.push(Q);
              const gable = low ? d * 0.34 : 0;
              box(G, Q, lerp(r, spec.h, 1.6), wallOf(spec.wall), gable ? roofPitch : roofFlat, gable, SPEC_FK.get(spec));
            }
          }
          t += seg + (low ? 4 + r() * 6 : 1 + r() * 3);
        }
      }
    } else {   // ---- level 2: one prism for a mid-rise block (low blocks are only their roofscape ground) ----
      const spec0 = choose();
      if (!(spec0 === B.house || spec0 === B.row || spec0 === B.shed)) {
        const inn = inset(P, sb1 + 2); if (inn) box(G, inn, Math.min(lerp(r, (tall(spec0) ? B.block : spec0).h, 1.6), 30), wallOf("wall_b"), roofFlat, 0, FK.flats);
      }
    }
    // ---- a tower / core in the middle of a downtown or apartment block (every level: the skyline) ----
    const hasTower = mix.core || mix.m.some(([id]) => id === "tower" || id === "rtower");
    if (hasTower && Math.abs(area(P)) > 2500) {
      // towers cluster where the land is dear: a core tower on most downtown blocks and over half the office / mixed
      // blocks, a residential tower on ~45 % of the apartment / dense blocks; a big block (> 9 000 m²) can take a second
      // one (owner 2026-12-11: too few high-rises in a wide view — was 55 / 35 / 25 %, one a block)
      const r2 = rng(L.seed + 7), o = obb(P), n = Math.abs(area(P)) > 9000 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const u = r2(), pick = mix.core ? (u < (L.zone === "downtown" ? 0.85 : 0.6) * (k ? 0.6 : 1) ? B[mix.core] : k ? null : B.block) : u < 0.45 * (k ? 0.6 : 1) ? B.rtower : null;
        if (!pick) continue;
        const w = Math.min(pick.w[1], o.w * (n > 1 ? 0.36 : 0.5), lerp(r2, pick.w)), d = Math.min(pick.d[1], o.d * 0.5, lerp(r2, pick.d));
        const sh = n > 1 ? (k ? 0.26 : -0.26) * o.w : 0, c = [o.c[0] + o.ax[0] * sh, o.c[1] + o.ax[1] * sh];
        const Q = quad(c, o.ax, w, d);
        if (Q.every((q) => inside(q, P)) && !taken.some((T) => overlap(T, Q))) {
          taken.push(Q);
          const hh = lerp(r2, pick.h, 1.6) * (k ? 0.75 : 1), skin = pick === B.tower ? towerHex(L.city, r2) : wallOf(pick.wall);
          box(G, Q, hh, skin, roofFlat, 0, pick === B.tower ? (/^#[3-5]/.test(skin) || r2() < 0.5 ? FK.glass : FK.office) : SPEC_FK.get(pick), unitsFor(lv, hh, r2), r2);
        }
      }
    }
  }

  function buildLevel(t, lv) {
    const G = builder(), tr = lv < 2 ? [] : null;
    for (const L of t.lots) lotGeometry(G, L, lv, tr);
    const m = G.mesh(`far:${t.key}:lod${lv}`);
    const lg = new THREE.Group(); lg.name = `far:${t.key}:lod${lv}`; if (m) lg.add(m);
    if (tr?.length) {   // 7 numbers a tree: x y z kind size turn tone
      const n = tr.length / 7, pos = new Float32Array(n * 3), attr = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { pos.set(tr.slice(i * 7, i * 7 + 3), i * 3); attr.set(tr.slice(i * 7 + 3, i * 7 + 7), i * 4); }
      // their own white: the land rings' "#ffffff" takes terrain-shade rock on steep faces (crown sides went brown)
      const T = buildLandTrees({ trees: { n, pos, attr }, toon: (hex, vc) => toon(hex === "#ffffff" ? "#fefefe" : hex, vc), chunk: 1e7 });
      T.group.name = `far:${t.key}:trees${lv}`; lg.add(T.group); stats.trees[lv] += n;
    }
    if (lv === 0 && streets) {   // a low pass: the lamp posts + the cars parked along the kerbs (city-far-lights.js)
      const { posts, parked } = streets.furniture(t.key), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3();
      if (posts.length) {
        const im = new THREE.InstancedMesh(POST_GEO, toon("#4b4f55~farpost"), posts.length / 4);
        for (let i = 0; i < im.count; i++) im.setMatrixAt(i, M4.compose(p.set(posts[i * 4], posts[i * 4 + 1] - 0.2, posts[i * 4 + 2]), Q.setFromAxisAngle(Y, posts[i * 4 + 3]), S1));
        im.name = `far:${t.key}:posts`; im.frustumCulled = false; lg.add(im);
      }
      if (parked.length) {
        const im = new THREE.InstancedMesh(CAR_GEO, toon("#fcfcfc~farcar"), parked.length / 5), c = new THREE.Color();
        for (let i = 0; i < im.count; i++) {
          im.setMatrixAt(i, M4.compose(p.set(parked[i * 5], parked[i * 5 + 1] - 0.1, parked[i * 5 + 2]), Q.setFromAxisAngle(Y, parked[i * 5 + 3]), S1));
          im.setColorAt(i, c.set(streets.carColours[parked[i * 5 + 4]]));
        }
        im.name = `far:${t.key}:parked`; im.frustumCulled = false; lg.add(im);
      }
    }
    lg.visible = false; group.add(lg); t.levels[lv] = lg;
    stats.built[lv]++; stats.tris[lv] += G.count();
    if (m) { m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; t.y = [Math.min(t.y[0], bb.min.y), Math.max(t.y[1], bb.max.y)]; }
  }
  const tmpBox = new THREE.Box3(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
  function levelFor(t, p, scale, interactive) {
    const dx = Math.max(t.x0 - p.x, 0, p.x - (t.x0 + tile)), dz = Math.max(t.z0 - p.z, 0, p.z - (t.z0 + tile));
    const d = Math.hypot(dx, dz, Math.max(0, p.y - 40) * 0.6);
    return { lv: districtLevel(d / scale, lodDist, interactive ? t.shown : -1), d };
  }
  /** camPos in layout metres; fr = the camera frustum (world), M = the city group's matrixWorld; reach = camera.far */
  function update(camPos, fr = null, M = null, reach = Infinity, collect = null, scale = 1, interactive = false) {
    for (const t of tiles.values()) {
      const { lv, d } = levelFor(t, camPos, scale, interactive);
      let show = d < reach + tile;
      if (show && fr && M) {
        tmpBox.set(v0.set(t.x0 - 40, (t.y[0] < Infinity ? t.y[0] : -50) - 2, t.z0 - 40), v1.set(t.x0 + tile + 40, (t.y[1] > -Infinity ? t.y[1] : 400) + 200, t.z0 + tile + 40)).applyMatrix4(M);
        show = fr.intersectsBox(tmpBox);
      }
      if (collect) {
        if (show) collect("far/" + t.key + "/" + lv, () => { if (!t.levels[lv]) buildLevel(t, lv); });
        continue;
      }
      if (!show) { for (const l of t.levels) if (l) l.visible = false; t.shown = -1; continue; }
      if (lv !== t.shown || !t.levels[lv]?.visible) { if (!t.levels[lv]) buildLevel(t, lv); for (let i = 0; i < 3; i++) if (t.levels[i]) t.levels[i].visible = i === lv; t.shown = lv; }
    }
  }
  // ---------- the streets (city-far-lights.js; v2 files): lamps / pools / car lights at night, posts + parked cars near ----------
  let farLights = null;
  if (meta.r16) {
    const roads = [];
    for (let o = N16; o < I.length;) { const n = I[o], P = []; for (let k = 0; k < n; k++) P.push([I[o + 3 + 2 * k], I[o + 4 + 2 * k]]); roads.push({ cls: meta.road_cls[I[o + 1]], closed: !!I[o + 2], P }); o += 3 + 2 * n; }
    farLights = createFarStreets({ roads, groundAt: surf, waterAt, lights, traffic, tile, powerAt: damage?.powerAt });
    group.add(farLights.group); noInk.push(farLights.group);
    stats.poweredLamps = farLights.stats.poweredLamps;
    stats.lamps = farLights.stats.lamps; stats.cars = farLights.stats.cars;
  }
  streets = farLights;
  const setTime = (t) => farLights?.setTime(t), setNight = (k) => { MAT.userData.farNight.value = k; farLights?.setNight(k); };
  return { group, update, setTime, setNight, lights: farLights, stats, tiles, smoke: damage?.smoke ?? [] };
}

function mixHex(a, b, k) { const A = new THREE.Color(a), Bc = new THREE.Color(b); return "#" + A.lerp(Bc, k).getHexString(); }

// ---------- the facade shader: windows by day, a share of them lit at night ----------
// Drawn on the walls from three numbers per vertex (farb: the building's ground height, its facade kind, a random number)
// and the wall's own position: columns along the wall, a row per storey. Far away the pattern fades to its average tone
// (no shimmer). `farLit` is what sky.js glow kind "far" lights after dusk.
const FACADE_VERT_HEAD = /* glsl */ `
attribute vec3 farb; attribute vec3 fare;
varying float vFarH, vFarU, vFarNy; flat varying float vFarK, vFarS;
varying vec3 vFarE; flat varying vec2 vFarN;   // flat: one value per building (interpolated, its tiny error flipped the lit-window hash per pixel)`;
const FACADE_VERT = /* glsl */ `
  vFarH = position.y - farb.x; vFarK = farb.y; vFarS = floor(farb.z * 1000.0 + 0.5) / 1000.0; vFarNy = objectNormal.y;
  vFarU = dot(position.xz, normalize(vec2(-objectNormal.z, objectNormal.x) + vec2(1e-5)));
  vFarE = vec3(fare.x, fare.y, fare.z - position.y); vFarN = objectNormal.xz;`;
const FACADE_FRAG_HEAD = /* glsl */ `
varying float vFarH, vFarU, vFarNy; flat varying float vFarK, vFarS;   // flat: one value per building (interpolated, its tiny error flipped the lit-window hash per pixel)
varying vec3 vFarE; flat varying vec2 vFarN;   // a wall: u along it, its length, metres below its top (fare); its outward normal
uniform float uFarNight;   // 0 day … 1 night (createFarCity setNight, from sky.js): the moonlit caps and edges
// no sin(): cells are numbered up to ~20 000 here (layout metres / spacing) and a sine hash of that loses its precision —
// the lit windows near the camera came out as speckle (Dave Hoskins' hash12; vFarS rounded: one value per building)
float farHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
const FACADE_FRAG = /* glsl */ `
  float farLit = 0.0;
  {
    float k = floor(abs(vFarK) + 0.5), vert = 1.0 - smoothstep(0.3, 0.5, abs(vFarNy));
    if (k > 0.5 && vert > 0.5 && vFarH > 0.0) {
      // per kind: column spacing, window width (share), storey height, sill / head (share of the storey), glass strength
      float sp = 3.0, ww = 0.46, fl = 3.2, y0 = 0.32, y1 = 0.76, gs = 0.72, pl = 0.38;
      if (k < 1.5)      { sp = 4.4; ww = 0.34; fl = 2.9; y0 = 0.36; y1 = 0.78; pl = 0.5; }
      else if (k < 2.5) { sp = 3.0; ww = 0.46; }
      else if (k < 3.5) { sp = 3.4; ww = 0.52; }
      else if (k < 4.5) { sp = 1.7; ww = 0.84; y0 = 0.22; y1 = 0.84; gs = 0.62; }
      else if (k < 5.5) { sp = 1.5; ww = 0.9; y0 = 0.05; y1 = 0.95; gs = 0.32; pl = 0.3; }
      else if (k < 6.5) { sp = 5.0; ww = 0.0; }
      else              { sp = 3.8; ww = 0.5; y0 = 0.3; y1 = 0.8; }
      vec2 c = vec2(vFarU / sp, vFarH / fl), f = fract(c), id = floor(c);
      float win = step(0.5 - ww * 0.5, f.x) * step(f.x, 0.5 + ww * 0.5) * step(y0, f.y) * step(f.y, y1);
      float shop = (k > 2.5 && k < 3.5 && id.y < 0.5) ? 1.0 : 0.0;   // a shop: big glass on the ground floor
      win = mix(win, step(0.06, f.x) * step(f.x, 0.94) * step(0.1, f.y) * step(f.y, 0.86), shop);
      // the ground floor of a low pass: front doors (houses ~1 bay in 3, flats / offices / civic now and then), roller doors
      // on sheds, a coloured fascia over some shop fronts (a plain band, never a sign template: owner 2026-12-09)
      float gf = id.y < 0.5 ? 1.0 : 0.0, dh = farHash(vec2(id.x * 1.7, vFarS * 91.0));
      float dch = k < 1.5 ? 0.3 : k < 2.5 ? 0.14 : (k > 3.5 && k < 4.5) ? 0.1 : k > 6.5 ? 0.12 : 0.0;
      float door = gf * (1.0 - shop) * step(dh, dch) * step(0.3, f.x) * step(f.x, 0.7) * step(f.y, 0.74);
      float roll = (k > 5.5 && k < 6.5) ? gf * step(dh, 0.22) * step(0.08, f.x) * step(f.x, 0.92) * step(f.y, 0.82) : 0.0;
      float fas = shop * step(0.88, f.y) * step(farHash(vec2(floor(vFarU / 9.0), vFarS * 17.0)), 0.45);
      win *= 1.0 - door;
      float line = (k > 5.5 && k < 6.5) ? step(0.95, f.x) * 0.1 : step(f.y, 0.035) * (k > 1.5 ? 0.07 : 0.0);   // panels / floor lines
      float cover = (ww * (y1 - y0));
      float fade = smoothstep(0.22, 0.55, max(fwidth(c.x), fwidth(c.y)));   // far away: the average tone
      float w = mix(win, cover, fade);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.27, 0.31), w * gs) * (1.0 - line * (1.0 - fade));
      float near = 1.0 - fade;
      vec3 doorC = dh < dch * 0.5 ? vec3(0.32, 0.22, 0.16) : vec3(0.17, 0.2, 0.22);   // wood or dark glass
      diffuseColor.rgb = mix(diffuseColor.rgb, doorC, door * near);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.58, 0.6) * (0.9 + 0.1 * step(0.5, fract(f.y * 12.0))), roll * near);
      float fh = farHash(vec2(floor(vFarU / 9.0) * 3.1, vFarS * 7.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.55, 0.53, 0.5), 0.5 + 0.5 * cos(6.2832 * (fh + vec3(0.0, 0.33, 0.67))), 0.55) * 0.85, fas * near);
      // a building is lived in or not (a quarter stay dark), and its lights come in floors / wings — far away the average of
      // a wall glowing evenly read as lamp-lit cardboard: there it keeps patches, dimmer, and the dark ones stay dark
      float occ = step(0.25, fract(vFarS * 7.13 + 0.37));
      float on = step(1.0 - mix(pl, 0.8, shop), farHash(id + vec2(vFarS * 131.0, floor(vFarU / 60.0))));
      float farPch = step(0.55, farHash(floor(c / vec2(3.0, 2.0)) + vFarS * 53.0));
      // A negative facade kind retains daylight windows but has no grid supply.
      farLit = mix(win * on, cover * pl * 0.55 * farPch, fade) * vert * occ * step(0.0, vFarK);
    }
    // ---- reading the blocks apart (owner 2026-12-11: some buildings melted into the scene round them, at night most) ----
    vec3 farMoon = vec3(0.0);   // at night a faint cool light on what faces the sky: roofs, parapets, the lit side
    if (k > 0.5) {
      if (vert > 0.5 && vFarE.y > 0.0) {
        // a wall: a tone by the way it faces (a fixed light from the south-west, any hour), darker at its foot (contact),
        // a thin dark line at each corner and a light parapet line at the top — lines one or two pixels wide (fwidth)
        float faceK = 0.5 + 0.5 * dot(normalize(vFarN + 1e-5), vec2(-0.55, 0.83));
        diffuseColor.rgb *= mix(0.8, 1.06, faceK);
        diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 5.0, vFarH));
        float du = max(fwidth(vFarE.x), 1e-3), cd = min(vFarE.x, vFarE.y - vFarE.x) / du;
        float lines = 1.0 - smoothstep(1.5, 4.0, du);   // past ~4 m a pixel: no lines (a whole city of outlines turns to noise)
        diffuseColor.rgb *= 1.0 - 0.42 * (1.0 - smoothstep(0.6, 1.6, cd)) * lines;
        float dt = vFarE.z / max(fwidth(vFarE.z), 1e-3);
        float top = (1.0 - smoothstep(0.8, 1.8, dt)) * lines;
        diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb * 1.35 + 0.06, vec3(1.0)), top);
        farMoon = vec3(0.012, 0.015, 0.022) * faceK + vec3(0.07, 0.08, 0.11) * top;
      } else if (vFarNy > 0.5) {   // a roof: a lighter cap
        diffuseColor.rgb = min(diffuseColor.rgb * 1.22 + 0.04, vec3(1.0));
        farMoon = vec3(0.03, 0.035, 0.05);
      }
    }
    totalEmissiveRadiance += farMoon * uFarNight;
  }`;
function patchFacade(mat) {
  if (mat.userData.farFacade) return mat;
  mat.userData.farFacade = true;
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.userData.farNight = mat.userData.farNight || { value: 0 };
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.uniforms.uFarNight = mat.userData.farNight;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>${FACADE_VERT_HEAD}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>${FACADE_VERT}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>${FACADE_FRAG_HEAD}`)
      .replace("#include <color_fragment>", `#include <color_fragment>${FACADE_FRAG}`);
  };
  mat.customProgramCacheKey = () => `farFacade:${prevKey ? prevKey() : ""}`;
  mat.needsUpdate = true;
  return mat;
}
