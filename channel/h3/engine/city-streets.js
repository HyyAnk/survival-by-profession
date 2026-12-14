/**
 * City streets (W6 pass 3, docs/world-ground.md "Streets"): the carriageway and pavements of a layout as real kerbed
 * surfaces, rounded junction corners, road markings and a light surface texture. Used by city-ground.js.
 *
 *   buildStreets({ layout, colors, landAt, roadY, toon, seed })
 *     → { group, onWalk(x, z), inRoad(x, z), KERB, stats }
 *
 * - Carriageway = the road centre lines buffered to their carriageway half-width, CLOSED by R (dilate R, erode R), so
 *   every concave corner of the network (a junction mouth) gets a kerb radius of R; convex corners stay sharp.
 * - Pavement = every road's right of way minus the carriageway; it stands KERB m over the carriageway, its kerb edge has
 *   a vertical face and a light kerb-stone top strip, its back edge a skirt down to the lot level (no see-through gap).
 * - Markings by road class (centre / lane / edge lines), stopped before every junction; zebra crossings and stop lines
 *   on each junction arm; bay ticks round the parked cars of the layout.
 * - Texture: paving slabs aligned to the nearest road on pavements, aggregate + patches on asphalt, both world-scaled;
 *   a low-frequency vertex tint breaks the tile repeat. No canvas (node, gates) = plain colours, same geometry.
 *
 * Heights: road surface = land + 0, markings + LINE, pavement + KERB, kerb top + KERB + 0.03, skirts down to LOT.
 * Layers ≥ 30 mm apart except where a slope's triangulation can't differ (narrow strips sampled on the same line).
 */
import { sectionCentre, sectionRibbon, sectionMarks, medianPolys, widthAt } from "./street-section.js";
import { junctionPlates, pickupKerbs } from "./street-wayfinding.js";
import { addGuidance, turnArrows } from "./street-guidance.js";
import { decorateWalks, treeGrates } from "./street-paving.js";
import * as THREE from "../vendor/three.module.js";
import earcut, { refine } from "../../atlas/vendor/earcut.js";
import pc from "../../atlas/vendor/polygon-clipping.js";
import { createNoise2D } from "../../atlas/vendor/simplex-noise.js";
import { segIndex } from "../../atlas/ground/terrain.mjs";

export const KERB = 0.13;                      // m: pavement over the carriageway
const LINE = 0.045, KERB_TOP = KERB + 0.03, LOT = -0.07;
const R_CORNER = 5.5;                          // m: kerb radius at junction corners
const MAX_EDGE = 10;
const GRID = 8;                               // m: lattice of the draped street surfaces
const DISC = 20;                               // sides of a road-bend disc (a 12 m disc: ≤ 15 cm off the circle)
const KERB_W = 0.25;                           // m: kerb stone top strip
// markings per road class: half carriageway is (w/2 - walk)
const MARK = {
  freeway: { centre: "double", lanes: [3.6, 7.2, 10.8], edge: true, dash: [4.5, 7.5] },
  arterial: { centre: "double", lanes: [3.3], edge: true, dash: [3, 6] },
  drive: { centre: "dash", lanes: [], edge: true, dash: [3, 6] },
  local: { centre: "dash", lanes: [], edge: false, dash: [2.5, 5] },
  lane: { centre: null, lanes: [], edge: false, dash: [2, 4] },
};

// ---------- the street polygons (pure: node + browser) ----------
const TILE = 80;
export const STREETS_V = 2;   // bump when the polygon pass changes: baked layouts then fall back to working it out
// The street plan's roads run on far past the layout (out to 1–4 km into the fields): each is cut ROAD_PAD m beyond the
// layout box (where the detailed terrain still is), a road leaving and coming back = two pieces.
export const ROAD_PAD = 150;
const ROADS = new WeakMap();
const roadsOf = (layout) => {
  if (ROADS.has(layout)) return ROADS.get(layout);
  const [W, D] = layout.size_m || [1e9, 1e9], B = [-W / 2 - ROAD_PAD, -D / 2 - ROAD_PAD, W / 2 + ROAD_PAD, D / 2 + ROAD_PAD];
  const out = [];
  for (const r of layout.roads) {
    if (!(r.line?.length >= 2 && r.w > 0)) continue;
    const pieces = clipLine(r.line, B);
    if (pieces.length === 1 && pieces[0].length === r.line.length && pieces[0].every((p, i) => p === r.line[i])) { out.push(r); continue; }
    pieces.forEach((line, k) => out.push({ ...r, id: pieces.length > 1 ? `${r.id}#${k}` : r.id, line }));
  }
  ROADS.set(layout, out);
  return out;
};
/** A polyline cut to a box: the runs inside (points inside kept as the same arrays; cut points new). */
function clipLine(line, B) {
  const inside = (p) => p[0] >= B[0] && p[0] <= B[2] && p[1] >= B[1] && p[1] <= B[3];
  const runs = []; let cur = null;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
    let t0 = 0, t1 = 1, ok = true;   // Liang–Barsky
    for (const [p, q] of [[-dx, a[0] - B[0]], [dx, B[2] - a[0]], [-dz, a[1] - B[1]], [dz, B[3] - a[1]]]) {
      if (p === 0) { if (q < 0) { ok = false; break; } continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) { ok = false; break; } if (t > t0) t0 = t; } else { if (t < t0) { ok = false; break; } if (t < t1) t1 = t; }
    }
    if (!ok || t1 - t0 < 1e-9) { if (cur) { runs.push(cur); cur = null; } continue; }
    const P0 = t0 === 0 ? a : [a[0] + dx * t0, a[1] + dz * t0], P1 = t1 === 1 ? b : [a[0] + dx * t1, a[1] + dz * t1];
    if (!cur || t0 > 0) { if (cur) runs.push(cur); cur = [P0]; }
    cur.push(P1);
    if (t1 < 1) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  // drop stubs shorter than 2 m (a corner clipped by the box)
  return runs.filter((L) => L.length >= 2 && L.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0) >= 2);
}
const halfCw = (r) => Math.max(1.5, r.w / 2 - (r.walk || 0));
/** A key for the layout's roads + this pass's constants: a baked copy is used only while it matches. */
export function streetsKey(layout) {
  let h = 0x811c9dc5;
  const eat = (str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
  eat(`v${STREETS_V}|${R_CORNER}|${DISC}|${TILE}|`);
  for (const r of roadsOf(layout)) eat(`${r.id}:${r.w}:${r.walk}:${r.line.map((p) => p.join(",")).join(";")}|`);
  for (const r of roadsOf(layout)) if (r.section) eat("section-v1:" + JSON.stringify(r.section));
  return h.toString(16).padStart(8, "0");
}
/** Carriageway + pavement polygons, per 80 m tile: { C, P, polyBox } (polygon-clipping multipolygons, closed rings). */
export function streetPolys(layout) {
  const roads = roadsOf(layout), cw = halfCw;
  // ---------- 1. polygons ----------
  const extend = (line, d) => {   // push both ends out by d (the erosion then brings them back to where they were)
    const L = line.map((p) => p.slice());
    const a = norm([L[0][0] - L[1][0], L[0][1] - L[1][1]]), b = norm([L.at(-1)[0] - L.at(-2)[0], L.at(-1)[1] - L.at(-2)[1]]);
    L[0] = [L[0][0] + a[0] * d, L[0][1] + a[1] * d]; L[L.length - 1] = [L.at(-1)[0] + b[0] * d, L.at(-1)[1] + b[1] * d];
    return L;
  };
  // capsule pieces of the segments listed (quad + a disc at each interior vertex of the road)
  const capsules = (list, halfOf, useExt) => {
    const polys = [];
    for (const { r, i } of list) {
      const h = halfOf(r); if (h <= 0) continue;
      const L = useExt ? ext.get(r) : r.line, a = L[i], b = L[i + 1], n = perp(a, b);
      if (!n) continue;
      const ribbon = r.section && sectionRibbon(r, a, b, h, useExt);
      if (ribbon) {
        polys.push([ribbon]);
        if (!useExt) for (const court of r.section.forecourts || []) polys.push([court]);
      }
      else polys.push([[[a[0] + n[0] * h, a[1] + n[1] * h], [b[0] + n[0] * h, b[1] + n[1] * h], [b[0] - n[0] * h, b[1] - n[1] * h], [a[0] - n[0] * h, a[1] - n[1] * h]]]);
      if (i > 0) polys.push([disc(a, h, DISC)]);
      if (i + 1 < L.length - 1) polys.push([disc(b, h, DISC)]);
    }
    return union(polys);
  };
  const boxPoly = (b, m = 0) => [[[[b[0] - m, b[1] - m], [b[2] + m, b[1] - m], [b[2] + m, b[3] + m], [b[0] - m, b[3] + m]]]];   // a multipolygon
  const ext = new Map(roads.map((r) => [r, extend(r.line, R_CORNER)]));
  // worked out per TILE (small polygons: fast clipping, no long slivers to drape); each tile's result is clipped to it
  const MARGIN = 2 * R_CORNER + 2;
  const allSegs = [];
  for (const r of roads) for (let i = 0; i < r.line.length - 1; i++) {
    const a = ext.get(r)[i], b = ext.get(r)[i + 1], h = (r.section ? widthAt(r,0).maxEdge : r.w / 2) + R_CORNER + 0.5;
    allSegs.push({ r, i, bb: [Math.min(a[0], b[0]) - h, Math.min(a[1], b[1]) - h, Math.max(a[0], b[0]) + h, Math.max(a[1], b[1]) + h] });
  }
  const BB = allSegs.reduce((o, s) => [Math.min(o[0], s.bb[0]), Math.min(o[1], s.bb[1]), Math.max(o[2], s.bb[2]), Math.max(o[3], s.bb[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  const islands = roads.flatMap(r => medianPolys(r.section));
  const C = [], P = [], polyBox = new Map();
  for (let tx = Math.floor(BB[0] / TILE); tx * TILE < BB[2]; tx++) for (let tz = Math.floor(BB[1] / TILE); tz * TILE < BB[3]; tz++) {
    const box = [tx * TILE, tz * TILE, (tx + 1) * TILE, (tz + 1) * TILE];
    const hits = (bb, m) => bb[0] < box[2] + m && bb[2] > box[0] - m && bb[1] < box[3] + m && bb[3] > box[1] - m;
    const list = allSegs.filter((s) => hits(s.bb, MARGIN));
    if (!list.some((s) => hits(s.bb, 0))) continue;
    // carriageway: close (dilate + erode by R) so the junction mouths get rounded kerbs
    const D = clip("intersection", capsules(list, (r) => cw(r) + R_CORNER, true), boxPoly(box, R_CORNER + 1.5));
    const band = [];
    for (const poly of D) for (const [ri, ring] of poly.entries()) {
      const n = ring.length - 1;   // polygon-clipping closes its rings
      // which side the polygon lies on: outer ring CCW / hole CW → left; only reflex corners need an erosion disc
      const left = (ri === 0) === (ringArea(ring) > 0) ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[i + 1], q = perp(a, b); if (!q) continue;
        const h = R_CORNER;
        band.push([[[a[0] + q[0] * h, a[1] + q[1] * h], [b[0] + q[0] * h, b[1] + q[1] * h], [b[0] - q[0] * h, b[1] - q[1] * h], [a[0] - q[0] * h, a[1] - q[1] * h]]]);
        if (turn(ring[(i - 1 + n) % n], a, b) * left < 0) band.push([disc(a, R_CORNER, 36)]);   // reflex corners: a disc keeps the erosion exact
      }
    }
    let Ct = clip("intersection", band.length ? clip("difference", D, union(band)) : D, boxPoly(box));
    const ROWt = clip("intersection", capsules(list, (r) => r.w / 2, false), boxPoly(box));
    if (islands.length && list.some(s => s.r.section?.median)) Ct = clip("difference", Ct, islands);
    const Pt = clip("difference", ROWt, Ct);
    for (const p of Ct) { C.push(p); polyBox.set(p, box); }
    for (const p of Pt) { P.push(p); polyBox.set(p, box); }
  }

  return { C, P, polyBox };
}
/** The compact copy stored in layout.streets: per polygon [tx, tz, ring, ring…], rings as flat x,z lists (cm), open. */
export function bakeStreets(layout) {
  const { C, P, polyBox } = streetPolys(layout);
  const pack = (MP) => MP.map((poly) => { const b = polyBox.get(poly); return [Math.round(b[0] / TILE), Math.round(b[1] / TILE), ...poly.map((ring) => ring.slice(0, -1).flatMap(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]))]; });
  return { v: STREETS_V, key: streetsKey(layout), tile: TILE, C: pack(C), P: pack(P) };
}
function unbakeStreets(S) {
  const polyBox = new Map(), T = S.tile || TILE;
  const unpack = (L) => L.map(([tx, tz, ...rings]) => {
    const poly = rings.map((fl) => { const r = []; for (let i = 0; i < fl.length; i += 2) r.push([fl[i], fl[i + 1]]); r.push(r[0]); return r; });
    polyBox.set(poly, [tx * T, tz * T, (tx + 1) * T, (tz + 1) * T]);
    return poly;
  });
  return { C: unpack(S.C), P: unpack(S.P), polyBox };
}

export function buildStreets({ layout, colors, landAt, roadY, toon, seed = 7, bridges = [], tunnels = [], onDeck = () => false, disaster = null }) {
  const group = new THREE.Group(); group.name = "streets";
  const stats = { tris: 0, junctions: 0, crossings: 0, bays: 0, ms: 0 };
  const decay = disaster?.decay || 0, blackout = disaster?.blackout || false;
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const roads = roadsOf(layout);   // cut ROAD_PAD m past the layout box
  const cw = (r) => Math.max(1.5, r.w / 2 - (r.walk || 0));     // carriageway half-width

  // ---------- 1. polygons: baked into the layout (layout.streets, pipeline/atlas/streets-bake.mjs) or worked out now ----------
  const baked = layout.streets && layout.streets.key === streetsKey(layout);
  let { C, P, polyBox } = baked ? unbakeStreets(layout.streets) : streetPolys(layout);
  stats.baked = !!baked;
  // ---------- 1b. bridges (city-bridge-kit.js stretches { road, from, to, line, half, surfaceAt }): the bridge model draws
  // its walks, kerbs, railings and lamps — the street keeps only the carriageway + markings, along the bridge's axis
  // (`line`, not the road's polyline, which may leave the deck) and at its surfaceAt + 0.02 ----------
  const BR = [];
  for (const st of bridges || []) {
    let best = null;
    for (const r of roads) {
      if (r.id !== st.road && !String(r.id).startsWith(`${st.road}#`)) continue;   // a road cut at the layout's edge = pieces
      const L = cumLen(r.line), a = nearestOn(r.line, st.from), b = nearestOn(r.line, st.to);
      if (a.d > 25 || (b.d > 25 && st.road !== layout.bridgeApproach?.road)) continue;
      const sa = L[a.i] + a.u * (L[a.i + 1] - L[a.i]), sb = L[b.i] + b.u * (L[b.i + 1] - L[b.i]);
      if (!best || a.d + b.d < best.d) best = { r, s0: Math.min(sa, sb), s1: Math.max(sa, sb), d: a.d + b.d };
    }
    if (!best) {   // the road was cut at the layout's edge before the bridge (ROAD_PAD): nothing to take away, still draw the deck
      const r0 = layout.roads.find((r) => r.id === st.road); if (!r0) continue;
      best = { r: r0, s0: 0, s1: 0, d: 0, outside: true };
    }
    const line = st.line || [st.from, st.to], half = st.half || cw(best.r);
    BR.push({ ...best, st, line, half, polys: union([[ribbon(line, half)]]) });   // through the clipper: its ring order, so every triangle faces up
  }
  stats.bridges = BR.length;
  let inBridge = () => false;
  if (BR.length) {
    const zone = [], apronQ = [], decks = [], APRON = 25;   // apron: the first / last 25 m of the road's own way beside the ramp
    for (const b of BR) {
      const r = b.r, L = cumLen(r.line), hw = r.w / 2 + 0.6, n = Math.max(1, Math.ceil((b.s1 - b.s0) / 2));
      if (b.outside) { zone.push([ribbon(b.line, Math.max(b.half + 4.5, hw)).slice(0, -1)]); continue; }
      let prev = frame(r.line, L, b.s0);
      for (let k = 1; k <= n; k++) {   // the road's own right of way along the stretch (it may swing off the deck)
        const sk = b.s0 + ((b.s1 - b.s0) * k) / n, F = frame(r.line, L, sk);
        const Q = [[[prev.p[0] + prev.n[0] * hw, prev.p[1] + prev.n[1] * hw], [F.p[0] + F.n[0] * hw, F.p[1] + F.n[1] * hw], [F.p[0] - F.n[0] * hw, F.p[1] - F.n[1] * hw], [prev.p[0] - prev.n[0] * hw, prev.p[1] - prev.n[1] * hw]]];
        zone.push(Q); if (k < n && Math.min(sk - b.s0, b.s1 - sk) > hw) zone.push([disc(F.p, hw, 16)]);   // fills the bends; never past the ends
        if (Math.min(sk - b.s0, b.s1 - sk) < APRON) apronQ.push(Q);   // on land beside the ramp's foot
        prev = F;
      }
      const deck = [ribbon(b.line, Math.max(b.half + 4.5, hw)).slice(0, -1)];   // the deck with its walks and railings
      zone.push(deck); decks.push(deck);
    }
    const E = union(zone), pts = E.flat(2), eb = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
    const cut = (MP) => {
      const out = [];
      for (const p of MP) {
        const q = polyBox.get(p);
        if (!q || q[0] > eb[2] || q[2] < eb[0] || q[1] > eb[3] || q[3] < eb[1]) { out.push(p); continue; }
        let R; try { R = clip("difference", [p], E); } catch { out.push(p); continue; }
        for (const np of R) { polyBox.set(np, q); out.push(np); }
      }
      return out;
    };
    C = cut(C); P = cut(P);
    inBridge = pipIndex(E);
    // where the road's own way bends off the straight ramp on land, the cut leaves a bare wedge: it becomes pavement
    // (kerbed against the street), never over the water (only the last APRON m at each end)
    if (apronQ.length) {
      let A; try { A = clip("difference", union(apronQ), ...decks); } catch { A = []; }
      const FAR = [-1e9, -1e9, -1e9 + 1, -1e9 + 1];   // no tile edge
      for (const p of A) if (Math.abs(ringArea(p[0])) > 4) { polyBox.set(p, FAR); P.push(p); stats.apron = (stats.apron || 0) + 1; }
    }
  }
  // ---------- 1c. tunnels (city-tunnels.js stretches { road, from, to, line, half }): remove surface carriageway /
  // pavement over the covered bore so roads never drape across mountain peaks above a tunnel ----------
  let inTunnel = () => false;
  const TUN = [];
  if (tunnels?.length) {
    const tZone = [];
    for (const st of tunnels) {
      if (!st.line || st.line.length < 2) continue;
      const hw = st.half || 8;
      tZone.push([ribbon(st.line, hw + 4).slice(0, -1)]);
      for (const r of roads) {
        if (st.road && r.id !== st.road && !String(r.id).startsWith(`${st.road}#`)) continue;
        const L = cumLen(r.line), a = nearestOn(r.line, st.from), b = nearestOn(r.line, st.to);
        if (a.d > 40 && b.d > 40) continue;
        const sa = L[a.i] + a.u * (L[a.i + 1] - L[a.i]), sb = L[b.i] + b.u * (L[b.i + 1] - L[b.i]);
        TUN.push({ r, s0: Math.min(sa, sb), s1: Math.max(sa, sb) });
      }
    }
    if (tZone.length) {
      const E = union(tZone), pts = E.flat(2);
      if (pts.length) {
        const eb = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
        const cutT = (MP) => {
          const out = [];
          for (const p of MP) {
            const q = polyBox.get(p);
            if (!q || q[0] > eb[2] || q[2] < eb[0] || q[1] > eb[3] || q[3] < eb[1]) { out.push(p); continue; }
            let R; try { R = clip("difference", [p], E); } catch { out.push(p); continue; }
            for (const np of R) { polyBox.set(np, q); out.push(np); }
          }
          return out;
        };
        C = cutT(C); P = cutT(P);
        inTunnel = pipIndex(E);
      }
    }
  }
  const inRoad = pipIndex(C), onWalk = pipIndex(P);
  stats.tunnels = TUN.length;
  stats.msPoly = Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0);
  const onBoxEdge = (a, b, box) => (a[0] === b[0] && (a[0] === box[0] || a[0] === box[2])) || (a[1] === b[1] && (a[1] === box[1] || a[1] === box[3]));

  // nearest road segment (UV direction of the paving, parked-car lookup)
  const segs = [], segRoad = [];
  for (const r of roads) for (let i = 0; i < r.line.length - 1; i++) { segs.push([r.line[i], r.line[i + 1]]); segRoad.push(r); }
  const near = segIndex(segs, 30);

  // ---------- 5. junctions (on the centre lines) ----------
  const J = [];   // { p, roads: Map(road -> s) }
  const lengths = new Map(roads.map((r) => [r, cumLen(r.line)]));
  const centres = new Map(roads.filter(r => r.section).map(r => [r, sectionCentre(r, lengths.get(r))]));
  const halfAt = (r, s) => r.section ? widthAt(r, s - centres.get(r)).half : cw(r);
  const addJ = (p, r1, s1, r2, s2) => {
    let j = J.find((k) => Math.hypot(k.p[0] - p[0], k.p[1] - p[1]) < 14);
    if (!j) { j = { p, roads: new Map() }; J.push(j); }
    if (!j.roads.has(r1)) j.roads.set(r1, s1);
    if (!j.roads.has(r2)) j.roads.set(r2, s2);
  };
  for (let a = 0; a < roads.length; a++) for (let b = a + 1; b < roads.length; b++) {
    const A = roads[a], B = roads[b], LA = lengths.get(A), LB = lengths.get(B);
    for (let i = 0; i < A.line.length - 1; i++) for (let k = 0; k < B.line.length - 1; k++) {
      const x = segX(A.line[i], A.line[i + 1], B.line[k], B.line[k + 1], 0.02);
      if (x) addJ(x.p, A, LA[i] + x.t * (LA[i + 1] - LA[i]), B, LB[k] + x.u * (LB[k + 1] - LB[k]));
    }
    // T: an end of one road on (or just short of) the other
    for (const [E, F, LE, LF] of [[A, B, LA, LB], [B, A, LB, LA]]) for (const [pi, se] of [[0, 0], [E.line.length - 1, LE.at(-1)]]) {
      const p = E.line[pi], { d, i, u } = nearestOn(F.line, p);
      if (d < cw(F) + 2 && d > 0.02) addJ(p, E, se, F, LF[i] + u * (LF[i + 1] - LF[i]));
    }
  }
  stats.junctions = J.length;
  // the stretch of each road a junction takes (its box + crossing + stop line), along the road's own length
  const blocked = new Map(roads.map((r) => [r, []]));
  const arms = [];
  for (const j of J) {
    for (const [r, s] of j.roads) {
      let box = 0; for (const [o, os] of j.roads) if (o !== r) box = Math.max(box, halfAt(o, os));
      box += R_CORNER + 0.2;   // past the kerb radius: crossings start where the kerb runs straight again
      blocked.get(r).push([s - box - 5.2, s + box + 5.2]);
      const len = lengths.get(r).at(-1);
      for (const dir of [-1, 1]) if ((dir < 0 ? s : len - s) > box + 8) arms.push({ r, s, dir, box, j });
    }
  }
  // Suppress inward-facing zebras and signals inside short links between paired junctions.
  if (layout.streetscape?.nodes) for (let i = arms.length - 1; i >= 0; i--) {
    const a = arms[i];
    const stop = a.s + a.dir * (a.box + 4.55);
    if (blocked.get(a.r).some(([lo, hi]) => Math.abs((lo + hi) / 2 - a.s) > 0.01 && stop >= lo && stop <= hi)) arms.splice(i, 1);
  }
  // bridges & tunnels: no street markings / gullies / bays on bridged or underground stretches
  for (const b of BR) blocked.get(b.r)?.push([b.s0 - 1, b.s1 + 1]);
  for (const t of TUN) blocked.get(t.r)?.push([t.s0 - 1, t.s1 + 1]);
  for (let i = arms.length - 1; i >= 0; i--) { const A = arms[i], F = frame(A.r.line, lengths.get(A.r), A.s + A.dir * (A.box + 2)); if (inBridge(F.p[0], F.p[1]) || inTunnel(F.p[0], F.p[1]) || onDeck(F.p[0], F.p[1])) arms.splice(i, 1); }   // no crossing / signal on any deck or underground bore


  // dropped kerbs: where a crossing meets the kerb the pavement ramps down to RAMP_LOW over RAMP_IN (flanks RAMP_FLANK)
  const RAMP_IN = 1.5, RAMP_FLANK = 0.55, RAMP_LOW = 0.02, RG = 10;
  const realm = layout.streetscape;
  const nodes = realm?.nodes ?? (realm?.local ? [realm.local.origin] : []);
  const profiledNode = (j) => nodes.some(([x, z]) => Math.hypot(j.p[0] - x, j.p[1] - z) < 0.1);
  const ramps = [], rampGrid = new Map();
  for (const A of arms) {
    const r = A.r; if (r.cls === "lane" || r.cls === "freeway" || !r.walk) continue;
    const F = frame(r.line, lengths.get(r), A.s + A.dir * (A.box + 1.9)), t = [F.n[1], -F.n[0]];
    for (const sg of [-1, 1]) {
      const n = [F.n[0] * sg, F.n[1] * sg], h = halfAt(r, A.s), c = [F.p[0] + n[0] * h, F.p[1] + n[1] * h];
      if (!onWalk(c[0] + n[0] * 0.6, c[1] + n[1] * 0.6)) continue;
      const profiled = profiledNode(A.j) || (r.section && typeof r.section.walk === "object" && Math.abs(A.s - centres.get(r)) < 0.01);
      const R = { c, t, n, hw: 1.5, profiled }; ramps.push(R);
      const k = `${Math.floor(c[0] / RG)},${Math.floor(c[1] / RG)}`; if (!rampGrid.has(k)) rampGrid.set(k, []); rampGrid.get(k).push(R);
    }
  }
  const rampsNear = (x, z) => { const o = []; const i = Math.floor(x / RG), j = Math.floor(z / RG); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(...(rampGrid.get(`${i + a},${j + b}`) || [])); return o; };
  const rampF = (x, z, profiledOnly = false) => {   // 0 (no ramp) … 1 (the low end at the kerb)
    let f = 0;
    for (const R of rampsNear(x, z)) {
      if (profiledOnly && !R.profiled) continue;
      const dx = x - R.c[0], dz = z - R.c[1], u = Math.abs(dx * R.t[0] + dz * R.t[1]), v = dx * R.n[0] + dz * R.n[1];
      if (v < -0.4 || v > RAMP_IN || u > R.hw + RAMP_FLANK) continue;
      f = Math.max(f, (u <= R.hw ? 1 : 1 - (u - R.hw) / RAMP_FLANK) * (1 - Math.max(0, v) / RAMP_IN));
    }
    return f;
  };
  const rampsInBox = (x0, z0, x1, z1) => { const o = []; for (let i = Math.floor(x0 / RG); i <= Math.floor(x1 / RG); i++) for (let j = Math.floor(z0 / RG); j <= Math.floor(z1 / RG); j++) for (const R of rampGrid.get(`${i},${j}`) || []) o.push(R); return o; };
  const nearRamp = (x, z, d) => rampsNear(x, z).some((R) => Math.hypot(x - R.c[0], z - R.c[1]) < d);
  const paveH = (x, z) => KERB - rampF(x, z) * (KERB - RAMP_LOW);
  const topH = (x, z) => { const f = rampF(x, z); return KERB_TOP - f * (KERB_TOP - RAMP_LOW - 0.01); };
  stats.ramps = ramps.length; stats.msRamps = Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0);
  // the ramp's knots along the kerb: flank ends, the ramp edges, its middle (the slope is linear between them)
  const RAMP_U = [-1.5 - RAMP_FLANK, -1.5, -0.75, 0, 0.75, 1.5, 1.5 + RAMP_FLANK];
  const edgeTs = (a, b, base) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / base)), T = [];
    for (let k = 0; k < n; k++) T.push(k / n);
    if (!ramps.length || len < 1e-6) return T;
    const seen = new Set();
    for (const p of [a, b, lerp2(a, b, 0.5)]) for (const R of rampsNear(p[0], p[1])) {
      if (seen.has(R)) continue; seen.add(R);
      const u = projU(a, b, R.c), q = lerp2(a, b, u); if (Math.hypot(q[0] - R.c[0], q[1] - R.c[1]) > 3) continue;
      for (const k of RAMP_U) { const d = u * len + k; if (d > 0 && d < len) T.push(d / len); }
    }
    return [...new Set(T.map((t) => Math.round(t * 1e6) / 1e6))].filter((t) => t < 1).sort((x, y) => x - y);
  };

  // ---------- 2. surface textures ----------
  const canDraw = typeof document !== "undefined" || typeof OffscreenCanvas !== "undefined";
  const rng = mulberry(seed);
  const tint = createNoise2D(mulberry(seed + 11));
  const tintAt = (x, z) => 1 + 0.045 * tint(x / 38, z / 38) + 0.02 * tint(x / 9, z / 9);
  const walkHex = colors.walkTex || mixHex(colors.walk, "#ffffff", 0.22);
  const kerbHex = colors.kerb || mixHex(colors.walk, "#ffffff", 0.45);
  const roadHex = colors.road, lineHex = decay > 0 ? mixHex(colors.mark || "#efede6", roadHex, decay * 0.38) : (colors.mark || "#efede6");
  const PAVE_TILE = 3.6, ROAD_TILE = 12;
  const texMat = (hex, drawFn, tileM) => {
    if (!canDraw) return { mat: toon(hex, true), tile: tileM };
    const tex = canvasTex(512, (g, S) => drawFn(g, S, hex, rng, decay));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const base = toon("#ffffff");
    const mat = new THREE.MeshToonMaterial({ color: "#ffffff", map: tex, gradientMap: base.gradientMap, vertexColors: true });
    return { mat, tile: tileM };
  };
  const PAVE = texMat(walkHex, drawPaving, PAVE_TILE);
  if (toon.paint && PAVE.mat.map) toon.paint.decoratePave(PAVE.mat, PAVE_TILE);   // look "painted" (city-paint.js): slab joints + grain along the street
  const profiledRamps = ramps.filter(r => r.profiled);
  const walkHeight = profiledRamps.length ? (x,z) => KERB - rampF(x,z,true) * (KERB - RAMP_LOW) : () => KERB;
  if (PAVE.mat.map) decorateWalks(PAVE.mat, roads, profiledRamps, realm?.local);
  const ASPH = texMat(roadHex, drawAsphalt, ROAD_TILE);

  // ---------- 3. draped surfaces ----------
  const surf = (MP, offAt, M, uvFn, fine = false, yFn = null) => {
    const pos = [], uv = [], col = [];
    for (const poly of MP) {
      // rings densified to ≤ GRID, Steiner points on a GRID lattice inside, earcut + Delaunay refine: near-even
      // triangles that follow the land (earcut alone gives long slivers that drape() would split into thousands)
      const flat = [], holes = [], pts = [], edges = [];
      for (const ring of poly) {
        if (pts.length) holes.push(pts.length);
        for (let i = 0; i < ring.length - 1; i++) {
          const a = ring[i], b = ring[i + 1];
          edges.push(a, b);
          for (const t of fine ? edgeTs(a, b, GRID) : edgeTs0(a, b, GRID)) { const p = lerp2(a, b, t); pts.push(p); flat.push(p[0], p[1]); }
        }
      }
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const p of pts) { x0 = Math.min(x0, p[0]); z0 = Math.min(z0, p[1]); x1 = Math.max(x1, p[0]); z1 = Math.max(z1, p[1]); }
      for (let x = Math.ceil(x0 / GRID) * GRID; x < x1; x += GRID) for (let z = Math.ceil(z0 / GRID) * GRID; z < z1; z += GRID) {
        let inside = false, dmin = Infinity;
        for (let e = 0; e < edges.length; e += 2) {
          const a = edges[e], b = edges[e + 1];
          if ((a[1] > z) !== (b[1] > z) && x < a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) inside = !inside;
          const u = projU(a, b, [x, z]); dmin = Math.min(dmin, Math.hypot(x - mix(a[0], b[0], u), z - mix(a[1], b[1], u)));
        }
        if (inside && dmin > GRID * 0.3) { holes.push(pts.length); pts.push([x, z]); flat.push(x, z); }
      }
      if (fine) for (const R of rampsInBox(x0 - 3, z0 - 3, x1 + 3, z1 + 3)) {   // points on the ramp's knots, so the slope reads
        if (R.c[0] < x0 - 3 || R.c[0] > x1 + 3 || R.c[1] < z0 - 3 || R.c[1] > z1 + 3) continue;
        for (const u of RAMP_U) for (const v of [RAMP_IN * 0.5, RAMP_IN]) {
          const x = R.c[0] + R.t[0] * u + R.n[0] * v, z = R.c[1] + R.t[1] * u + R.n[1] * v;
          let inside = false, dmin = Infinity;
          for (let e = 0; e < edges.length; e += 2) {
            const a = edges[e], b = edges[e + 1];
            if ((a[1] > z) !== (b[1] > z) && x < a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) inside = !inside;
            const w = projU(a, b, [x, z]); dmin = Math.min(dmin, Math.hypot(x - mix(a[0], b[0], w), z - mix(a[1], b[1], w)));
          }
          if (inside && dmin > 0.15) { holes.push(pts.length); pts.push([x, z]); flat.push(x, z); }
        }
      }
      const tri = earcut(flat, holes); refine(tri, flat);
      for (let i = 0; i < tri.length; i += 3) drape(pts[tri[i]], pts[tri[i + 1]], pts[tri[i + 2]], yFn || ((x, z) => landAt(x, z) + offAt(x, z)), pos, (tris) => {
        const f = uvFn(tris); for (let k = 0; k < 3; k++) { uv.push(...f(tris[k])); const t = tintAt(tris[k][0], tris[k][1]); col.push(t, t, t); }
      });
    }
    return mesh(pos, M.mat, uv, col, "ground:streets");
  };
  const worldUV = (tile) => () => (p) => [p[0] / tile, p[1] / tile];
  const roadUV = (tile) => (tri) => {   // paving runs along the nearest road
    const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
    const { n } = near(cx, cz, 60);
    if (n < 0) return (p) => [p[0] / tile, p[1] / tile];
    const [a, b] = segs[n], d = norm([b[0] - a[0], b[1] - a[1]]);
    return (p) => { const x = p[0] - a[0], z = p[1] - a[1]; return [(x * d[0] + z * d[1]) / tile, (-x * d[1] + z * d[0]) / tile]; };
  };
  group.add(surf(C, () => 0, ASPH, worldUV(ASPH.tile)));
  group.add(surf(P, paveH, PAVE, roadUV(PAVE.tile), true));
  for (const b of BR) {   // over the model's deck: a regular grid along the bridge axis (exact miter stations at polyline bends)
    const pos = [], uv = [], col = [], L = cumLen(b.line), len = L.at(-1), nv = Math.max(2, Math.ceil((2 * b.half) / 2.2));
    const tile = ASPH.tile, edge = Math.max(0.5, b.half - 0.2);
    const skSet = new Set([0, len]);
    for (let s = 2; s < len; s += 2) skSet.add(+s.toFixed(3));
    for (let i = 1; i < L.length - 1; i++) skSet.add(+L[i].toFixed(3));
    const sks = [...skSet].sort((a, b2) => a - b2);
    const frameAt = (sk) => {
      let i = 0; while (i < L.length - 2 && L[i + 1] < sk) i++;
      if (i > 0 && Math.abs(sk - L[i]) < 1e-2) {
        const d1 = norm([b.line[i][0] - b.line[i - 1][0], b.line[i][1] - b.line[i - 1][1]]);
        const d2 = norm([b.line[i + 1][0] - b.line[i][0], b.line[i + 1][1] - b.line[i][1]]);
        const n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]];
        const nm = norm([n1[0] + n2[0], n1[1] + n2[1]]), cosH = Math.max(0.65, nm[0] * n1[0] + nm[1] * n1[1]);
        return { p: b.line[i], n: [nm[0] / cosH, nm[1] / cosH] };
      }
      return frame(b.line, L, sk);
    };
    const at = (k, j) => { const sk = sks[k], F = frameAt(sk), Fi = frame(b.line, L, Math.max(0.3, Math.min(len - 0.3, sk))), o = -b.half + (2 * b.half * j) / nv, oi = Math.max(-edge, Math.min(edge, o));
      const p = [F.p[0] + F.n[0] * o, F.p[1] + F.n[1] * o]; p.y = b.st.surfaceAt(Fi.p[0] + Fi.n[0] * oi, Fi.p[1] + Fi.n[1] * oi) + 0.02; return p; };
    const push = (p) => { pos.push(p[0], p.y, p[1]); uv.push(p[0] / tile, p[1] / tile); const t = tintAt(p[0], p[1]); col.push(t, t, t); };
    for (let k = 0; k < sks.length - 1; k++) for (let j = 0; j < nv; j++) {
      const a = at(k, j), b2 = at(k + 1, j), c = at(k + 1, j + 1), d = at(k, j + 1);
      const up = (b2[0] - a[0]) * (d[1] - a[1]) - (b2[1] - a[1]) * (d[0] - a[0]) < 0;   // y-up: (b-a)×(d-a) must point up
      for (const p of up ? [a, b2, c, a, c, d] : [a, c, b2, a, d, c]) push(p);
    }
    group.add(mesh(pos, ASPH.mat, uv, col, "ground:streets"));
  }

  stats.msSurf = Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0);
  // ---------- 4. kerbs: vertical faces + kerb-stone top on the road side, skirts on the back edge ----------
  {
    const kerbPos = [], skirtPos = [], topPos = [];
    for (const poly of P) for (const ring of poly) {
      const n = ring.length - 1, box = polyBox.get(poly);
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[i + 1], q = perp(a, b); if (!q || onBoxEdge(a, b, box)) continue;   // a tile's cut is no edge
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const s1 = [m[0] + q[0] * 0.3, m[1] + q[1] * 0.3], s2 = [m[0] - q[0] * 0.3, m[1] - q[1] * 0.3];
        const out = onWalk(...s1) ? -1 : onWalk(...s2) ? 1 : 1;      // q * out points away from the pavement
        const o = [q[0] * out, q[1] * out];
        if (inBridge(m[0] + o[0] * 0.3, m[1] + o[1] * 0.3)) continue;   // the pavement ends at a bridge: its model takes over
        const road = inRoad(m[0] + o[0] * 0.3, m[1] + o[1] * 0.3);
        const TS = road ? edgeTs(a, b, MAX_EDGE) : edgeTs0(a, b, MAX_EDGE);
        wall(road ? kerbPos : skirtPos, a, b, o, (x, z) => landAt(x, z) + (road ? topH(x, z) : KERB), (x, z) => landAt(x, z) + LOT, TS);
        if (road) {   // the kerb stone's top: a strip into the pavement
          const a2 = [a[0] - o[0] * KERB_W, a[1] - o[1] * KERB_W], b2 = [b[0] - o[0] * KERB_W, b[1] - o[1] * KERB_W];
          const y = (p) => landAt(p[0], p[1]) + topH(p[0], p[1]), T1 = [...TS, 1];
          for (let j = 0; j < TS.length; j++) {   // quads along the edge (a sliver through drape() would split into hundreds)
            const p0 = lerp2(a, b, T1[j]), p1 = lerp2(a, b, T1[j + 1]), q0 = lerp2(a2, b2, T1[j]), q1 = lerp2(a2, b2, T1[j + 1]);
            const up = (p1[1] - p0[1]) * (q0[0] - p0[0]) - (p1[0] - p0[0]) * (q0[1] - p0[1]) > 0;
            for (const v of up ? [p0, p1, q0, p1, q1, q0] : [p0, q0, p1, p1, q0, q1]) topPos.push(v[0], y(v), v[1]);
          }
        }
      }
    }
    group.add(mesh(kerbPos, toon(kerbHex), null, null, "ground:kerb"));
    group.add(mesh(topPos, toon(kerbHex), null, null, "ground:kerb"));
    group.add(mesh(skirtPos, toon(mixHex(colors.walk, "#000000", 0.12)), null, null, "ground:kerb"));
  }

  stats.msJunc = Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0);
  // ---------- 6. markings ----------
  const marks = [];
  const strip = (r, s0, s1, o0, o1, end0 = o0, end1 = o1) => {   // a quad on road r between lengths s0..s1 and lateral offsets o0..o1, draped
    const yAt = r.yAt || roadY(r), L = lengths.get(r);
    const step = Math.max(0.5, Math.min(4, s1 - s0));
    for (let s = s0; s < s1 - 1e-6; s += step) {
      const e = Math.min(s1, s + step);
      const A = frame(r.line, L, s), B = frame(r.line, L, e);
      const p = (F, o) => [F.p[0] + F.n[0] * o, F.p[1] + F.n[1] * o];
      drape(p(A, o0), p(B, end0), p(B, end1), (x, z) => yAt(x, z) + LINE, marks, null, true);
      drape(p(A, o0), p(B, end1), p(A, o1), (x, z) => yAt(x, z) + LINE, marks, null, true);
    }
  };
  const free = (r) => {   // the stretches of r outside every junction
    const len = lengths.get(r).at(-1), B = blocked.get(r).slice().sort((a, b) => a[0] - b[0]), out = [];
    let s = 0; for (const [a, b] of B) { if (a > s) out.push([s, a]); s = Math.max(s, b); }
    if (s < len) out.push([s, len]);
    return out.filter(([a, b]) => b - a > 2);
  };
  const line = (r, iv, o, w, dash) => {
    for (const [a, b] of iv) {
      if (!dash) { strip(r, a, b, o - w / 2, o + w / 2); continue; }
      const [on, gap] = dash;
      for (let s = a + 1; s + on <= b; s += on + gap) strip(r, s, s + on, o - w / 2, o + w / 2);
    }
  };
  for (const r of roads) {
    const M = ["old", "lane", "neighbourhood"].includes(r.streetUse) ? MARK.lane : MARK[r.cls] || MARK.local, h = cw(r), iv = free(r);
    if (r.section) {
      sectionMarks(r, centres.get(r), iv, strip);
      const surface = roadY(r);
      turnArrows(r, (a, b, c) => drape(a, b, c, (x, z) => surface(x, z) + LINE, marks, null, true));
      continue;
    }
    if (M.centre === "double") { line(r, iv, -0.13, 0.11, null); line(r, iv, 0.13, 0.11, null); }
    else if (M.centre === "dash") line(r, iv, 0, 0.12, M.dash);
    for (const o of M.lanes) if (o < h - 1.5) { line(r, iv, o, 0.12, M.dash); line(r, iv, -o, 0.12, M.dash); }
    if (M.edge) { line(r, iv, h - 0.45, 0.14, null); line(r, iv, -(h - 0.45), 0.14, null); }
  }
  for (const b of BR) {   // the bridge's markings: the road's class, on the bridge's axis, its carriageway between the kerbs
    const br = { id: `${b.r.id}~bridge`, cls: b.r.cls, line: b.line, w: 2 * b.half, walk: 0, yAt: (x, z) => b.st.surfaceAt(x, z) + 0.02 };   // marks stay ≥ 0.3 m inside the kerb
    lengths.set(br, cumLen(br.line));
    const M = MARK[br.cls] || MARK.local, h = b.half, iv = [[0.5, lengths.get(br).at(-1) - 0.5]];
    if (M.centre === "double") { line(br, iv, -0.13, 0.11, null); line(br, iv, 0.13, 0.11, null); }
    else if (M.centre === "dash") line(br, iv, 0, 0.12, M.dash);
    for (const o of M.lanes) if (o < h - 1.5) { line(br, iv, o, 0.12, M.dash); line(br, iv, -o, 0.12, M.dash); }
    if (M.edge || h >= 5) { line(br, iv, h - 0.45, 0.14, null); line(br, iv, -(h - 0.45), 0.14, null); }
  }
  // crossings (zebra) + stop lines on every junction arm (right-hand traffic: the stop line spans the inbound half)
  for (const { r, s, dir, box } of arms) {
    if (r.cls === "lane" || r.cls === "freeway") continue;
    const h = halfAt(r, s) - 0.35, z0 = s + dir * (box + 0.4), z1 = s + dir * (box + 3.4);
    for (let o = -h + 0.25; o + 0.5 <= h + 1e-6; o += 1.05) strip(r, Math.min(z0, z1), Math.max(z0, z1), o, o + 0.5);
    const zs = s + dir * (box + 4.2);
    // heading toward the junction is -dir along the line; its right-hand side is -dir × the line's left normal
    const side = -dir;
    strip(r, Math.min(zs, zs + dir * 0.35), Math.max(zs, zs + dir * 0.35), side < 0 ? -h : 0, side < 0 ? 0 : h);
    stats.crossings++;
  }
  // parked-car bays: two ticks from the kerb either side of each street_kit car
  for (const pl of layout.place || []) {
    if (pl.noParking || pl.m !== "street_kit" || pl.p?.piece !== "car") continue;
    const { n, d } = near(pl.at[0], pl.at[1], 12); if (n < 0) continue;
    const r = segRoad[n], [a, b] = segs[n], L = lengths.get(r);
    const i = r.line.indexOf(a), u = projU(a, b, pl.at);
    const s = L[i] + u * (L[i + 1] - L[i]), F = frame(r.line, L, s);
    const lat = (pl.at[0] - F.p[0]) * F.n[0] + (pl.at[1] - F.p[1]) * F.n[1], h = cw(r) - 0.12, sg = Math.sign(lat) || 1;
    if (blocked.get(r).some(([x, y]) => s > x - 4 && s < y + 4) || d > h) continue;
    for (const ds of [-3.1, 3.1]) { const o0 = sg * (h - 2.1), o1 = sg * h; strip(r, s + ds - 0.06, s + ds + 0.06, Math.min(o0, o1), Math.max(o0, o1)); }
    strip(r, s - 3.1, s + 3.1, sg > 0 ? h - 2.16 : -(h - 2.04), sg > 0 ? h - 2.04 : -(h - 2.16));
    stats.bays++;
  }
  group.add(mesh(marks, toon(lineHex), null, null, "ground:marks"));


  // ---------- 7. street detail: gullies at the kerb, manholes, pavement covers ----------
  {
    const frame0 = [], grate = [], hole = [], ring = [], cover = [];
    const R2 = mulberry(seed + 23);
    const flatQuad = (out, c, t, hl, hw, y) => {   // a flat rectangle centred on c, long side along t
      const n = [-t[1], t[0]], P = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([u, v]) => [c[0] + t[0] * u + n[0] * v, c[1] + t[1] * u + n[1] * v]);
      drape(P[0], P[1], P[2], y, out); drape(P[0], P[2], P[3], y, out);
    };
    const flatDisc = (out, c, r, y, sides = 14) => { for (let k = 0; k < sides; k++) { const a0 = (k / sides) * Math.PI * 2, a1 = ((k + 1) / sides) * Math.PI * 2; drape(c, [c[0] + Math.cos(a0) * r, c[1] + Math.sin(a0) * r], [c[0] + Math.cos(a1) * r, c[1] + Math.sin(a1) * r], y, out); } };
    for (const r of roads) {
      const L = lengths.get(r), yAt = roadY(r);
      for (const [a, b] of free(r)) {
        // gullies: both kerbs, every ~26-34 m (a grate in a lighter frame, on the asphalt against the kerb)
        for (const sg of [-1, 1]) for (let s0 = a + 4 + R2() * 10; s0 < b - 3; s0 += 26 + R2() * 8) {
          const h = halfAt(r, s0), F = frame(r.line, L, s0), t = [F.n[1], -F.n[0]], c = [F.p[0] + F.n[0] * sg * (h - 0.3), F.p[1] + F.n[1] * sg * (h - 0.3)];
          if (!inRoad(c[0], c[1]) || !inRoad(c[0] - F.n[0] * sg * 0.25, c[1] - F.n[1] * sg * 0.25)) continue;
          flatQuad(frame0, c, t, 0.42, 0.26, (x, z) => yAt(x, z) + 0.015);
          flatQuad(grate, c, t, 0.34, 0.18, (x, z) => yAt(x, z) + 0.025);
          stats.gullies = (stats.gullies || 0) + 1;
        }
        // manholes: in a wheel path, every ~45-80 m
        for (let s0 = a + 8 + R2() * 20; s0 < b - 6; s0 += 45 + R2() * 35) {
          const h = halfAt(r, s0), F = frame(r.line, L, s0), o = (R2() < 0.5 ? -1 : 1) * h * (0.35 + R2() * 0.2), c = [F.p[0] + F.n[0] * o, F.p[1] + F.n[1] * o];
          if (!inRoad(c[0], c[1])) continue;
          flatDisc(ring, c, 0.44, (x, z) => yAt(x, z) + 0.015);
          flatDisc(hole, c, 0.36, (x, z) => yAt(x, z) + 0.025);
          stats.manholes = (stats.manholes || 0) + 1;
        }
        // utility covers on the pavement (square, a little darker than the slabs)
        if (r.walk >= 2) for (let s0 = a + 6 + R2() * 25; s0 < b - 4; s0 += 30 + R2() * 30) {
          const h = halfAt(r, s0), F = frame(r.line, L, s0), sg = R2() < 0.5 ? -1 : 1;
          const walk = r.section && typeof r.section.walk === "object" ? widthAt(r, s0 - centres.get(r), sg).walk : r.walk;
          const o = sg * (h + walk * (0.45 + R2() * 0.2)), c = [F.p[0] + F.n[0] * o, F.p[1] + F.n[1] * o];
          if (!onWalk(c[0], c[1]) || rampF(c[0], c[1]) > 0) continue;
          flatQuad(cover, c, [F.n[1], -F.n[0]], 0.3, 0.3, (x, z) => landAt(x, z) + KERB + 0.015);
        }
      }
    }
    if (realm) {
      const pickup = pickupKerbs(layout.place, flatQuad, (x,z) => landAt(x,z) + KERB_TOP + 0.009);
      if (pickup.length) group.add(mesh(pickup, toon("#e6ac3e"), null, null, "ground:detail"));
    }
    treeGrates(layout.place, flatQuad, frame0, grate, (x,z) => landAt(x,z) + paveH(x,z));
    group.add(mesh(frame0, toon(mixHex(roadHex, "#ffffff", 0.18)), null, null, "ground:detail"));
    group.add(mesh(grate, toon(mixHex(roadHex, "#000000", 0.55)), null, null, "ground:detail"));
    group.add(mesh(ring, toon(mixHex(roadHex, "#ffffff", 0.12)), null, null, "ground:detail"));
    group.add(mesh(hole, toon(mixHex(roadHex, "#000000", 0.3)), null, null, "ground:detail"));
    group.add(mesh(cover, toon(mixHex(walkHex, "#000000", 0.22)), null, null, "ground:detail"));
  }

  const posts = addGuidance({ roads, layout, group, landAt, onWalk, kerb: KERB });
  // ---------- 8. traffic lights and signs ----------
  // a junction with an arterial / drive / freeway, or 5+ arms: signals on every arm; locals: 4+ arms = a stop sign on every
  // arm, 3 arms = a give-way sign on the stem of the T. Each stands on the inbound side, just behind the stop line.
  {
    const solid = new Map(), lit = new Map(), signs = { stop: { pos: [], uv: [] }, giveway: { pos: [], uv: [] } }, backs = [];
    const add = (M, hex, tris) => { if (!M.has(hex)) M.set(hex, []); const A = M.get(hex); for (const v of tris) A.push(v); };
    const POLE = "#34383c", HEAD = "#26292c", GALV = "#8d9297";
    for (let jIdx = 0; jIdx < J.length; jIdx++) {
      const j = J[jIdx];
      const main = realm && [...j.roads.keys()].find(r => r.id === realm.main);
      const cross = realm && [...j.roads.keys()].find(r => r.id === realm.cross);
      const ja = arms.filter((A) => A.j === j); if (ja.length < 3) continue;
      const signal = ja.length >= 5 || [...j.roads.keys()].some((r) => ["arterial", "drive", "freeway"].includes(r.cls));
      const perRoad = new Map(); for (const A of ja) perRoad.set(A.r, (perRoad.get(A.r) || 0) + 1);
      const green = [...j.roads.keys()][0];
      const signalOut = disaster?.powerAt ? !disaster.powerAt(j.p) : blackout;
      const partialAmber = signalOut === "partial" && (((jIdx + 1) * 2654435761) >>> 0) % 7 === 0;
      for (const A of ja) {
        const r = A.r; if (r.cls === "lane" || r.cls === "freeway") continue;
        const kind = signal ? "signal" : ja.length >= 4 ? "stop" : perRoad.get(r) === 1 && perRoad.size > 1 ? "giveway" : null;
        if (!kind) continue;
        const L = lengths.get(r), F = frame(r.line, L, A.s + A.dir * (A.box + 4.9)), side = -A.dir, h = halfAt(r, A.s);
        const c = [F.p[0] + F.n[0] * side * (h + 0.55), F.p[1] + F.n[1] * side * (h + 0.55)];
        if (!onWalk(c[0], c[1]) || rampF(c[0], c[1]) > 0) continue;
        const y0 = landAt(c[0], c[1]) + KERB;
        const face = [F.n[1] * A.dir, -F.n[0] * A.dir];            // toward the traffic that comes to the junction
        const right = [face[1], -face[0]];   // the right hand of someone looking at the sign face
        const toLane = [-F.n[0] * side, -F.n[1] * side];            // from the kerb toward the road's centre
        if (kind === "signal") {
          const tall = h >= 5.5, H = tall ? 5.6 : 3.4;
          if ((main && cross) || profiledNode(j)) {
            posts.push({ id: "signal:" + jIdx + ":" + r.id + ":" + A.dir, model: "traffic_signal", center: c, half: [0.11, 0.11], rot: 0, h: H, y0 });
            if (main && cross) junctionPlates(group, c, y0, main, cross, { shaded: !!layout.streetFinish });
          }
          add(solid, POLE, cyl3([c[0], y0, c[1]], 0.07, H, 8));
          const heads = [[0, tall ? 2.9 : H - 0.5]];
          if (tall) {   // a mast arm over the lanes, with a second head over the inbound lane
            const reach = r.section && h >= 10 ? 8.6 : Math.min(h - 0.6, 6), m0 = [c[0] + toLane[0] * reach / 2, c[1] + toLane[1] * reach / 2];
            add(solid, POLE, box3([m0[0], y0 + H - 0.25, m0[1]], toLane, [-toLane[1], toLane[0]], reach / 2 + 0.05, 0.06, 0.06));
            if (reach > 8) heads.push([reach - r.section.carriageway / r.section.lanes, H - 0.95]);
            heads.push([reach, H - 0.95]);
          }
          for (const [off, hy] of heads) {
            const hc = [c[0] + toLane[0] * off, c[1] + toLane[1] * off];
            const HB = (cy, cz, hx, hy2, hz) => box3([hc[0] + face[0] * cz, y0 + cy, hc[1] + face[1] * cz], right, face, hx, hy2, hz);
            add(solid, HEAD, HB(hy, 0.12, 0.17, 0.48, 0.13));
            const on = signalOut === true ? -1 : signalOut === "partial" ? (partialAmber ? 1 : -1) : (r === green ? 2 : 0);   // 0 red, 1 amber, 2 green
            ["#d8392c", "#e7a823", "#39b65a"].forEach((hex, k) => {
              const t = HB(hy + 0.3 - k * 0.3, 0.27, 0.1, 0.1, 0.025);
              if (k === on) add(lit, hex, t); else add(solid, mixHex(hex, "#000000", signalOut ? 0.72 : 0.62), t);
            });
          }
          add(solid, "#c9a63c", box3([c[0] + face[0] * 0.1, y0 + 1.1, c[1] + face[1] * 0.1], right, face, 0.07, 0.1, 0.06));   // push button
        } else {
          add(solid, GALV, cyl3([c[0], y0, c[1]], 0.035, 2.35, 6));
          const S = signs[kind], cy = y0 + 2.05, rr = kind === "stop" ? 0.37 : 0.46, sides = kind === "stop" ? 8 : 3, a0 = kind === "stop" ? Math.PI / 8 : -Math.PI / 2;
          const ctr = [c[0] + face[0] * 0.05, c[1] + face[1] * 0.05];
          for (let k = 0; k < sides; k++) {   // the plate as a fan, facing the traffic; uv = the square round the circle
            const A0 = a0 + (k / sides) * Math.PI * 2, A1 = a0 + ((k + 1) / sides) * Math.PI * 2;
            const P = (a) => [ctr[0] + right[0] * Math.cos(a) * rr, cy + Math.sin(a) * rr, ctr[1] + right[1] * Math.cos(a) * rr];
            const p0 = P(A0), p1 = P(A1);
            S.pos.push(ctr[0], cy, ctr[1], p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
            S.uv.push(0.5, 0.5, 0.5 + Math.cos(A0) / 2, 0.5 + Math.sin(A0) / 2, 0.5 + Math.cos(A1) / 2, 0.5 + Math.sin(A1) / 2);
          }
          for (let k = 0; k < sides; k++) {   // the plate's back: the same outline, grey, 12 mm behind the face
            const A0 = a0 + (k / sides) * Math.PI * 2, A1 = a0 + ((k + 1) / sides) * Math.PI * 2, bc = [ctr[0] - face[0] * 0.012, ctr[1] - face[1] * 0.012];
            const P = (a) => [bc[0] + right[0] * Math.cos(a) * rr, cy + Math.sin(a) * rr, bc[1] + right[1] * Math.cos(a) * rr];
            const p0 = P(A0), p1 = P(A1); backs.push(bc[0], cy, bc[1], p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
          }
        }
        stats[kind] = (stats[kind] || 0) + 1;
      }
    }
    for (const [hex, tris] of solid) group.add(mesh(tris, toon(hex), null, null, "street:furniture"));
    for (const [hex, tris] of lit) group.add(mesh(tris, new THREE.MeshBasicMaterial({ color: hex }), null, null, "street:lamps"));
    if (backs.length) group.add(mesh(backs, new THREE.MeshToonMaterial({ color: GALV, gradientMap: toon("#ffffff").gradientMap, side: THREE.DoubleSide }), null, null, "street:signs"));
    for (const kind of ["stop", "giveway"]) {
      const S = signs[kind]; if (!S.pos.length) continue;
      const map = canDraw ? canvasTex(256, (g, N) => drawSign(g, N, kind)) : null;
      const mat = new THREE.MeshToonMaterial({ color: map ? "#ffffff" : kind === "stop" ? "#c8312a" : "#ffffff", map, gradientMap: toon("#ffffff").gradientMap, side: THREE.DoubleSide });
      group.add(mesh(S.pos, mat, S.uv, null, "street:signs"));
    }
  }

  for (const m of group.children) { m.receiveShadow = true; stats.tris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; }
  stats.ms = Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0);
  // a footprint (open ring) minus the street (carriageway + pavement): the pieces that keep a body (≥ 40 m², ≥ 2.5 m thick);
  // a piece left with a hole (a road ending inside it) is dropped. city.js cuts the massing a street runs through.
  const ROW = [...C, ...P];
  const cutRoad = (ring) => {
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), b = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    const near = ROW.filter((p) => { const q = polyBox.get(p); return q && q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]; });
    if (!near.length) return [ring];
    let R; try { R = clip("difference", [[[...ring, ring[0]]]], ...near.map((p) => [p])); } catch { return []; }
    const out = [];
    for (const poly of R) {
      if (poly.slice(1).some((h) => Math.abs(ringArea(h)) > 1)) continue;
      const o = poly[0], A = Math.abs(ringArea(o)), per = o.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - o[i - 1][0], p[1] - o[i - 1][1]) : 0), 0);
      if (A >= 40 && (2 * A) / per >= 2.5) out.push(o.slice(0, -1));
    }
    return out;
  };
  const junctions = J.map((j) => ({
    p: j.p,
    classes: [...j.roads.keys()].map((r) => r.cls),
    arms: arms.filter((A) => A.j === j).map((A) => {
      const F = frame(A.r.line, lengths.get(A.r), A.s + A.dir * (A.box + 5.5));
      return { p: F.p, dir: [F.n[1] * A.dir, -F.n[0] * A.dir], cls: A.r.cls, cw: halfAt(A.r, A.s) };
    }),
  }));
  return { group, onWalk, walkHeight, inRoad, cutRoad, KERB, stats, junctions, posts, polys: { carriageway: C, pavement: P } };

  // ---------- helpers bound to this build ----------
  function drape(a, b, c, yAt, out, onTri = null, upOnly = false) {
    const stack = [[a, b, c]];
    while (stack.length) {
      const [p, q, r] = stack.pop();
      const e0 = Math.hypot(q[0] - p[0], q[1] - p[1]), e1 = Math.hypot(r[0] - q[0], r[1] - q[1]), e2 = Math.hypot(p[0] - r[0], p[1] - r[1]);
      const mx = Math.max(e0, e1, e2);
      if (mx > MAX_EDGE) {
        if (mx === e0) { const s = mid(p, q); stack.push([p, s, r], [s, q, r]); }
        else if (mx === e1) { const s = mid(q, r); stack.push([p, q, s], [p, s, r]); }
        else { const s = mid(r, p); stack.push([p, q, s], [s, q, r]); }
        continue;
      }
      const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0;
      const T = up ? [p, q, r] : [p, r, q];
      for (const v of T) out.push(v[0], yAt(v[0], v[1]), v[1]);
      if (onTri) onTri(T);
    }
  }
  function wall(out, a, b, o, topAt, botAt, TS) {   // a vertical quad a→b facing o, split at the params TS (from 0, < 1)
    const T1 = [...TS, 1];
    for (let k = 0; k < TS.length; k++) {
      const p = lerp2(a, b, T1[k]), q = lerp2(a, b, T1[k + 1]);
      const P1 = [p[0], topAt(...p), p[1]], Q1 = [q[0], topAt(...q), q[1]], P0 = [p[0], botAt(...p), p[1]], Q0 = [q[0], botAt(...q), q[1]];
      // winding so the face normal points along o: (Q1 - P1) × (P0 - P1)
      const ex = Q1[0] - P1[0], ez = Q1[2] - P1[2], nx = -ez, nz = ex;   // horizontal normal of (edge × down)
      const flip = nx * o[0] + nz * o[1] < 0;
      const tris = flip ? [P1, P0, Q1, Q1, P0, Q0] : [P1, Q1, P0, Q1, Q0, P0];
      for (const v of tris) out.push(...v);
    }
  }
}

// ---------- pure helpers ----------
function box3(c, R, F, hx, hy, hz) {   // a box centred on c, half sizes along R (x/z), up, F (x/z); outward winding
  const V = (sx, sy, sz) => [c[0] + R[0] * hx * sx + F[0] * hz * sz, c[1] + hy * sy, c[2] + R[1] * hx * sx + F[1] * hz * sz];
  const faces = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]],
    [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
    [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]];
  const out = [];
  for (const f of faces) { const q = f.map((v) => V(...v)); out.push(...outward(c, [q[0], q[1], q[2]]), ...outward(c, [q[0], q[2], q[3]])); }
  return out;
}
function cyl3(base, r, h, n) {   // an n-sided post standing on base, with a top cap
  const out = [], top = base[1] + h, mid = [base[0], base[1] + h / 2, base[2]];
  const p = (a, y) => [base[0] + Math.cos(a) * r, y, base[2] + Math.sin(a) * r];
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
    out.push(...outward(mid, [p(a0, base[1]), p(a1, base[1]), p(a1, top)]), ...outward(mid, [p(a0, base[1]), p(a1, top), p(a0, top)]), ...outward(mid, [[base[0], top, base[2]], p(a0, top), p(a1, top)]));
  }
  return out;
}
function outward(c, T) {   // a triangle wound so its normal points away from c
  const [a, b, d] = T, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
  return n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0 ? [...a, ...b, ...d] : [...a, ...d, ...b];
}
function drawSign(g, N, kind) {   // uv (0.5 + cos/2, 0.5 + sin/2) -> canvas (x, N - y) (flipY)
  const P = (a, r) => [N / 2 + (Math.cos(a) * r * N) / 2, N / 2 - (Math.sin(a) * r * N) / 2];
  const poly = (sides, a0, r, fill) => { g.beginPath(); for (let k = 0; k < sides; k++) { const [x, y] = P(a0 + (k / sides) * Math.PI * 2, r); if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.fillStyle = fill; g.fill(); };
  g.clearRect(0, 0, N, N);
  if (kind === "stop") {
    poly(8, Math.PI / 8, 1, "#f2f0ea"); poly(8, Math.PI / 8, 0.9, "#c8312a");
    g.fillStyle = "#f7f5ef"; g.font = "bold " + Math.round(N * 0.27) + "px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("STOP", N / 2, N / 2 + N * 0.01);
  } else {
    poly(3, -Math.PI / 2, 1, "#c8312a"); poly(3, -Math.PI / 2, 0.62, "#f4f2ec");
  }
}
// polygon-clipping 0.15 can fail to close a ring on near-collinear float input: snap every vertex to a grid first and
// retry once on a coarser grid (1 cm, then 4 cm — far below what a figure or a kerb can show)
const snapRing = (ring, q) => {
  const o = [];
  const k = Math.round(1 / q);
  for (const [x, z] of ring) { const p = [Math.round(x * k) / k, Math.round(z * k) / k]; const l = o.at(-1); if (!l || l[0] !== p[0] || l[1] !== p[1]) o.push(p); }
  if (o.length > 1 && o[0][0] === o.at(-1)[0] && o[0][1] === o.at(-1)[1]) o.pop();
  return o;
};
const snapMP = (MP, q) => MP.map((poly) => poly.map((r) => snapRing(r, q)).filter((r) => r.length >= 3)).filter((p) => p.length);
function clip(op, ...geoms) {
  for (const q of [0.01, 0.04, 0.1, 0.25]) {
    try { return pc[op](...geoms.map((g) => snapMP(g, q))); } catch (e) { if (q === 0.25) throw e; }
  }
}
function union(polys) {
  if (!polys.length) return [];
  // in batches: polygon-clipping is fastest on a few hundred at a time
  let acc = [];
  for (let i = 0; i < polys.length; i += 300) acc = clip("union", acc, ...polys.slice(i, i + 300).map((p) => [p]));
  return acc;
}
function pipIndex(MP) {   // even-odd point-in-multipolygon with edges bucketed by z rows
  const ROWH = 4, rows = new Map();
  for (const poly of MP) for (const ring of poly) for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], b = ring[i + 1]; if (a[1] === b[1]) continue;
    const z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
    for (let k = Math.floor(z0 / ROWH); k <= Math.floor(z1 / ROWH); k++) { if (!rows.has(k)) rows.set(k, []); rows.get(k).push(a, b); }
  }
  return (x, z) => {
    const E = rows.get(Math.floor(z / ROWH)); if (!E) return false;
    let inside = false;
    for (let i = 0; i < E.length; i += 2) {
      const a = E[i], b = E[i + 1];
      if ((a[1] > z) !== (b[1] > z) && x < a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) inside = !inside;
    }
    return inside;
  };
}
function mesh(pos, mat, uv, col, name) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  if (col) geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.name = name; m.receiveShadow = true;
  return m;
}
function canvasTex(S, draw) {
  const c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(S, S) : Object.assign(document.createElement("canvas"), { width: S, height: S });
  draw(c.getContext("2d"), S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// paving: 0.9 × 0.6 m slabs in a 3.6 m tile (4 × 6), each a hair lighter/darker, thin joints, a few stains
function drawPaving(g, S, hex, rnd, decay = 0) {
  const px = S / 3.6, base = hexRgb(hex);
  g.fillStyle = hex; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    const off = (j % 2) * 0.45 * px, k = 1 + (rnd() - 0.5) * (0.06 + decay * 0.05);
    g.fillStyle = rgb(base.map((v) => v * k));
    for (const dx of [0, -S]) g.fillRect(i * 0.9 * px + off + dx, j * 0.6 * px, 0.9 * px, 0.6 * px);
  }
  speckle(g, S, rnd, 2600, 0.05 + decay * 0.04);
  g.strokeStyle = `rgba(60,55,45,${(0.22 + decay * 0.16).toFixed(2)})`; g.lineWidth = 1.4;
  for (let j = 0; j <= 6; j++) { g.beginPath(); g.moveTo(0, j * 0.6 * px); g.lineTo(S, j * 0.6 * px); g.stroke(); }
  for (let j = 0; j < 6; j++) for (let i = 0; i <= 4; i++) {
    const x = (i * 0.9 + (j % 2) * 0.45) * px % S;
    g.beginPath(); g.moveTo(x, j * 0.6 * px); g.lineTo(x, (j + 1) * 0.6 * px); g.stroke();
  }
  stains(g, S, rnd, 4 + Math.round(decay * 5), `rgba(52,46,38,${(0.07 + decay * 0.08).toFixed(3)})`);
}
// asphalt: aggregate speckle, darker repair patches, worn lighter bands, hairline cracks (+ decay weathering)
function drawAsphalt(g, S, hex, rnd, decay = 0) {
  g.fillStyle = hex; g.fillRect(0, 0, S, S);
  speckle(g, S, rnd, 9000, 0.09 + decay * 0.05);
  stains(g, S, rnd, 3, "rgba(255,255,255,0.035)");
  if (decay > 0) stains(g, S, rnd, Math.round(2 + decay * 6), `rgba(18,16,14,${(0.08 + decay * 0.10).toFixed(3)})`);
  for (let k = 0; k < 2 + Math.round(decay * 2); k++) {   // patches (wrapped)
    const w = (0.15 + rnd() * 0.2) * S, h = (0.1 + rnd() * 0.15) * S, x = rnd() * S, y = rnd() * S;
    g.fillStyle = `rgba(0,0,0,${(0.09 + decay * 0.08).toFixed(3)})`;
    for (const dx of [0, -S]) for (const dy of [0, -S]) g.fillRect(x + dx, y + dy, w, h);
  }
  g.strokeStyle = `rgba(20,20,22,${(0.2 + decay * 0.28).toFixed(2)})`; g.lineWidth = 0.8 + decay * 0.9;
  for (let k = 0; k < 4 + Math.round(decay * 8); k++) {
    let x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI * 2;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 14; s++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); }
    g.stroke();
  }
}
function speckle(g, S, rnd, n, amp) {
  for (let i = 0; i < n; i++) {
    const v = rnd() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${(amp * (0.4 + rnd())).toFixed(3)})`;
    const s = 1 + rnd() * 2; g.fillRect(rnd() * S, rnd() * S, s, s);
  }
}
function stains(g, S, rnd, n, fill) {
  g.fillStyle = fill;
  for (let i = 0; i < n; i++) {
    const x = rnd() * S, y = rnd() * S, r = (0.05 + rnd() * 0.12) * S;
    for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * (0.5 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2); g.fill(); }
  }
}
function ribbon(line, h) {   // a closed ring h either side of a polyline (miter joins)
  const L = [], R = [];
  for (let i = 0; i < line.length; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = norm([b[0] - a[0], b[1] - a[1]]), n = [-d[1], d[0]];
    L.push([line[i][0] + n[0] * h, line[i][1] + n[1] * h]); R.push([line[i][0] - n[0] * h, line[i][1] - n[1] * h]);
  }
  const ring = [...L, ...R.reverse()]; ring.push(ring[0]); return ring;
}
function cumLen(L) { const o = [0]; for (let i = 1; i < L.length; i++) o.push(o[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return o; }
function frame(line, L, s) {   // point and left normal at length s
  s = Math.max(0, Math.min(L.at(-1), s));
  let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++;
  const a = line[i], b = line[i + 1], u = (s - L[i]) / Math.max(1e-9, L[i + 1] - L[i]);
  const d = norm([b[0] - a[0], b[1] - a[1]]);
  return { p: [mix(a[0], b[0], u), mix(a[1], b[1], u)], n: [-d[1], d[0]] };
}
function nearestOn(line, p) {
  let best = { d: Infinity, i: 0, u: 0 };
  for (let i = 0; i < line.length - 1; i++) { const u = projU(line[i], line[i + 1], p), q = [mix(line[i][0], line[i + 1][0], u), mix(line[i][1], line[i + 1][1], u)], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < best.d) best = { d, i, u }; }
  return best;
}
function projU(a, b, p) { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1; return Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)); }
function segX(a, b, c, d, eps) {   // proper or touching intersection of segments ab, cd → { p, t, u }
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  if (t < -eps || t > 1 + eps || u < -eps || u > 1 + eps) return null;
  return { p: [a[0] + r[0] * t, a[1] + r[1] * t], t: Math.max(0, Math.min(1, t)), u: Math.max(0, Math.min(1, u)) };
}
function disc(c, r, n) { const o = []; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; o.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } return o; }
function ringArea(R) { let A = 0; for (let i = 0; i < R.length - 1; i++) A += R[i][0] * R[i + 1][1] - R[i + 1][0] * R[i][1]; return A / 2; }
function perp(a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return l < 1e-6 ? null : [-dz / l, dx / l]; }
function turn(p, a, b) { const c = (a[0] - p[0]) * (b[1] - a[1]) - (a[1] - p[1]) * (b[0] - a[0]); return Math.abs(c) < 1e-6 ? 0 : Math.sign(c); }
function edgeTs0(a, b, base) { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / base)), T = []; for (let k = 0; k < n; k++) T.push(k / n); return T; }
function lerp2(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
function mid(p, q) { return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }
function mix(a, b, k) { return a + (b - a) * k; }
function norm(v) { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }
function hexRgb(h) { const n = parseInt(h.replace("#", ""), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgb(a) { return `rgb(${a.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(",")})`; }
function mixHex(a, b, k) { const A = hexRgb(a), B = hexRgb(b); return "#" + A.map((v, i) => Math.round(mix(v, B[i], k)).toString(16).padStart(2, "0")).join(""); }
function mulberry(s) { let a = s >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
