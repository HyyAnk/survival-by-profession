/**
 * City ground on the World Atlas terrain (W6, docs/world-ground.md): the layout's ground layers draped on the terrain
 * (channel/atlas/ground/terrain.mjs), water surfaces (sea, rivers, lakes), road decks where a road crosses water, and the
 * land round the city out to the horizon. Used by city.js; layouts without `terrain` get the old flat ground (y = 0).
 *
 *   createGround({ layout, colors, toon, stage, horizon })
 *     → { group, heightAt(x, z), surfaceAt(x, z), waterAt(x, z), stageY, yRange, stats }
 *   layout metres (x east, z = atlas y), y up. heightAt = the land (stage flattened); surfaceAt = what a body or a car
 *   stands on (a road deck over water, else the land).
 *
 * stage: { at: [x, z], r0 = 60, r1 = 160 } — the land inside r0 is levelled to the height at `at` (eased out to r1),
 * so an H3 scene keeps its flat floor at y = stageY while the city round it rises and falls. Water is never levelled.
 */
import * as THREE from "../vendor/three.module.js";
import earcut from "../../atlas/vendor/earcut.js";
import { createTerrain, segIndex } from "../../atlas/ground/terrain.mjs";
import { BRIDGE, buildBridge, kindOfName, pickKind, strut } from "./city-bridges.js";
import { waterMaterial, waterAttrs, setWaterTime } from "./water.js";
import { createWaterReflect } from "./water-reflect.js";
import { buildStreets } from "./city-streets.js";
import { createBridgeKit, NAMED_ID } from "./city-bridge-kit.js";
import { createTunnels } from "./city-tunnels.js";
import { createTerrainShade, shadeBoxes, shadeStamp, unpackShade } from "./terrain-shade.js";
import { buildLandTrees } from "./land-trees.js";
import { buildLandRocks } from "./land-rocks.js";

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;
const MAX_EDGE = 10;       // m: ground triangles are split until no edge is longer (they follow the land)
const DECK_CLEAR = 6;      // m: a deck stands this far over the water
const RAMP = 45;           // m: a deck eases back down to the land over this length
// ground layers stand this far apart: draped on a slope their surfaces differ by a few cm between vertices, so the
// flat-ground 2 cm steps let a pavement show through a crossing road — 5–6 cm keeps the order everywhere
const OFF = { base: -0.16, lot: -0.07 };   // streets (city-streets.js): carriageway 0 · markings +0.045 · pavement +KERB (0.13)
const PIER_T = 0.06;        // m: a pier's deck over its slab top (so its surface sits clear of the apron)
const FAR_CLASS = { sea: "#6f93a6", river: "#6f93a6", lake: "#6f93a6", beach: "#d9c9a0", marsh: "#7d8a5a", farm: "#b5b878", forest: "#5f7f55", hills: "#9aa36f", rock: "#8f8a84", snow: "#eef1f4", land: "#a4ae7c", urban: "#a9a69c" };

export function createGround({ layout, colors, toon, toonGrad = null, stage = null, horizon = { near: 3000, far: 24000 }, noInk = [], bridgeKit = null, terrainShade = true, terrainFile = null, landTrees = true, landRocks = true, waterReflect = true, disaster = null }) {
  const group = new THREE.Group(); group.name = "ground";
  const O = layout.frame?.origin_km || [0, 0];
  const terr = layout.terrain;
  // the layout's baked terrain file (pipeline/atlas/terrain-shade-build.mjs: land shadows + the land's erosion) when it
  // matches this layout — `terrainFile`, or a file given as `terrainShade` (older callers)
  const tFile = terrainFile || (terrainShade && typeof terrainShade === "object" ? terrainShade : null), tWant = shadeStamp(layout);
  const tOk = !!(terr && tFile?.meta && Object.keys(tWant).every((k) => JSON.stringify(tFile.meta[k]) === JSON.stringify(tWant[k])));
  if (terr && tFile?.meta && !tOk) console.warn(`terrain file does not match ${layout.city}/${layout.name} (re-run pipeline/atlas/terrain-shade-build.mjs) — no erosion, horizon baked now`);
  const tBaked = tOk ? unpackShade(tFile.meta, tFile.bytes) : null;
  const T = terr ? createTerrain(terr.layers, { seed: terr.seed, W: terr.region_km?.[0], H: terr.region_km?.[1], urban: terr.urban, erosion: tBaked?.erosion || null }) : null;
  const km = (x, z) => [O[0] + x / 1000, O[1] + z / 1000];
  const raw = (x, z) => (T ? T.heightAt(...km(x, z)) : 0);
  const waterAt = (x, z) => (T ? T.waterAt(...km(x, z)) : null);
  const st = stage && T ? { at: stage.at || [0, 0], r0: stage.r0 ?? 60, r1: stage.r1 ?? 160 } : null;
  // the stage's level: the land at its centre, but never under the water near it (a stage by a quay keeps the quay top)
  let stageY = st ? raw(...st.at) : 0;
  if (st) {
    let lv = -Infinity;
    for (const r of [0, st.r0 / 2, st.r0]) for (let a = 0; a < 16; a++) { const w = waterAt(st.at[0] + r * Math.cos(a * Math.PI / 8), st.at[1] + r * Math.sin(a * Math.PI / 8)); if (w) lv = Math.max(lv, w.level); }
    if (lv > -Infinity) stageY = Math.max(stageY, lv + (T?.QUAY ?? 1.8));
  }
  const baseHeightAt = (x, z) => {
    const h = raw(x, z);
    if (!st) return h;
    const d = Math.hypot(x - st.at[0], z - st.at[1]);
    if (d >= st.r1) return h;
    const w = waterAt(x, z); if (w && h < w.level) return h;   // never level the water away
    return mix(stageY, h, smooth(st.r0, st.r1, d));
  };
  const KT = createTunnels({ layout, O, raw, heightAt: baseHeightAt, waterAt, farReach: (horizon?.near ?? 3000) + 1000 });
  const heightAt = (x, z) => { const dt = KT.groundAt(x, z); return dt != null ? dt : baseHeightAt(x, z); };
  const stats = { tris: 0, decks: 0, water: [] };
  let yMin = Infinity, yMax = -Infinity;
  const seen = (y) => { if (y < yMin) yMin = y; if (y > yMax) yMax = y; };

  // ---------- named bridges (the atlas's own: Bay Bridge, Narrows, …): their kind, where the water is along them, and
  // their deck profile (clearance reached at 4.5 % from each shore) — shared by the city roads that carry them and by
  // the far models drawn outside the layout ----------
  const GRADE = 0.045;
  const n2v = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  const named = [];
  for (const b of (T && terr.bridges) || []) {
    const kind = kindOfName(b.name, b.type); if (!kind) continue;
    const L = b.line.map(([x, y]) => [(x - O[0]) * 1000, (y - O[1]) * 1000]);
    const S = densify(L, 10); let acc = 0;
    const st = S.map((q, i) => { if (i) acc += Math.hypot(q[0] - S[i - 1][0], q[1] - S[i - 1][1]); return { x: q[0], z: q[1], s: acc }; });
    const wetS = st.filter((q) => { const w = waterAt(q.x, q.z); return w && raw(q.x, q.z) < w.level + 0.3; });
    if (!wetS.length) continue;
    const nb = { id: b.id, name: b.name, kind, L, st, sA: wetS[0].s, sB: wetS[wetS.length - 1].s, lvl: Math.max(...wetS.map((q) => waterAt(q.x, q.z).level)), w: (b.carries || []).includes("rail") ? 24 : 22 };
    const clear = BRIDGE[kind].clear;
    nb.yAt = (sv) => {
      const t = Math.min(Math.max(sv, nb.sA), nb.sB);
      return nb.lvl + (clear <= DECK_CLEAR ? clear : Math.min(clear, DECK_CLEAR + GRADE * Math.min(t - nb.sA, nb.sB - t)));
    };
    nb.proj = (x, z) => {   // { s along the atlas line, d sideways }
      let best = { d: Infinity, s: 0 }, s0 = 0;
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i], c = L[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1, l = Math.sqrt(l2);
        const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
        if (d < best.d) best = { d, s: s0 + u * l, dir: [dx / l, dz / l] };
        s0 += l;
      }
      return best;
    };
    named.push(nb);
  }
  const hashStr = (t) => { let h = 2166136261; for (const ch of String(t)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  // ---------- the City Kit bridge model (docs/bridges.md step 4, city-bridge-kit.js): when the kit is loaded it carries the
  // named bridges (placed first, so a city road on one takes its deck) and every straight city crossing ≤ 400 m; the rest
  // keep the deck + city-bridges.js structure below ----------
  const KB = bridgeKit?.mod ? createBridgeKit({ kit: bridgeKit, heightAt, waterAt, hash: hashStr }) : null;
  const kitNamed = new Set();
  if (KB) for (const nb of named) {
    const approach = layout.bridgeApproach;
    if (approach?.bridge === nb.id) {
      const join = nb.proj(...approach.join);
      if (join.d > 0.05 || join.s <= nb.sA || join.s >= nb.sB) throw Error("Invalid bridge tie-in " + nb.id);
      nb.approachStart = join.s;
    }
    const res = NAMED_ID[nb.id] ? KB.placeNamed(nb, { reach: (horizon?.far ?? 24000) + 8000 }) : null;
    if (!res) continue;
    kitNamed.add(nb.id);
    const old = nb.yAt; nb.yAt = (sv) => res.yAt(sv) ?? old(sv);   // the city roads onto it meet the model's road
  }

  // ---------- road decks: where a road runs over water it is carried on a deck, eased down to the land at each end ----------
  const deckSegs = [], deckOf = new Map(), runs = [];   // road id -> stations [{ p, y|null }]; runs: one per bridge
  for (const r of layout.roads) {
    const approach = layout.bridgeApproach;
    const tie = approach?.road === r.id && kitNamed.has(approach.bridge);
    const S = densify(tie ? [...r.line, approach.join] : r.line, 5);
    const wet = S.map((p) => { const w = waterAt(...p); return w && raw(...p) < w.level + 0.3 ? w : null; });
    if (!wet.some(Boolean)) continue;
    const y = S.map(() => null);
    for (let i = 0; i < S.length; i++) {
      if (!wet[i] || (i && wet[i - 1])) continue;
      let j = i; while (j + 1 < S.length && wet[j + 1]) j++;
      const a = Math.max(0, i - 1), b = Math.min(S.length - 1, j + 1);
      const ya = heightAt(...S[a]), yb = heightAt(...S[b]);
      let lvl = -Infinity; for (let k = i; k <= j; k++) lvl = Math.max(lvl, wet[k].level);
      // which bridge is this: a named atlas bridge it runs along (≤ 300 m off, near-parallel), else a kind by its span
      const mi = (i + j) >> 1, dv = n2v(S[j][0] - S[i][0], S[j][1] - S[i][1]);
      // a named bridge it runs along: some of its stations within 80 m of the atlas line, running parallel there
      const nb = named.find((q) => { for (let k = i; k <= j; k++) { const pr = q.proj(...S[k]), t = n2v(S[Math.min(k + 1, j)][0] - S[Math.max(k - 1, i)][0], S[Math.min(k + 1, j)][1] - S[Math.max(k - 1, i)][1]); if (pr.d < 80 && Math.abs(pr.dir[0] * t[0] + pr.dir[1] * t[1]) > 0.85) return true; } return false; }) || null;
      void dv; void mi;
      let span = 0; for (let k = i + 1; k <= j; k++) span += Math.hypot(S[k][0] - S[k - 1][0], S[k][1] - S[k - 1][1]);
      // A tied approach owns its entire ramp. Do not leave a second, higher
      // provisional deck underneath the road leading to the kit's ramp foot.
      if (tie && j === S.length - 1) {
        runs.push({ r, S, y, i, j, kind: "viaduct", nb: null, lvl, span, wet });
        stats.decks++;
        continue;
      }
      const kind = nb ? nb.kind : pickKind(span, r.cls, hashStr(r.id));
      const deck = lvl + (nb ? 0 : BRIDGE[kind].clear);
      const gen = (k) => Math.max(mix(ya, yb, (k - a) / Math.max(1, b - a)), lvl + BRIDGE.girder.clear);
      for (let k = i; k <= j; k++) {
        if (!nb) { y[k] = Math.max(mix(ya, yb, (k - a) / Math.max(1, b - a)), deck); continue; }
        const pr = nb.proj(...S[k]);   // on the line: the named profile; 80–150 m off it: eased into a plain deck
        y[k] = mix(Math.max(nb.yAt(pr.s), lvl + 2), gen(k), smooth(80, 150, pr.d));
      }
      // ramps: ease back to the land over RAMP metres each side (longer for a high deck: at most 6 %)
      for (const [from, dir] of [[i, -1], [j, 1]]) {
        let dist = 0;
        const RL = Math.max(RAMP, (y[from] - heightAt(...S[from])) / 0.06);
        for (let k = from + dir; k >= 0 && k < S.length && !wet[k]; k += dir) {
          dist += Math.hypot(S[k][0] - S[k - dir][0], S[k][1] - S[k - dir][1]);
          if (dist > RL) break;
          const v = mix(y[from], heightAt(...S[k]), smooth(0, RL, dist));
          y[k] = y[k] == null ? v : Math.max(y[k], v);
        }
      }
      runs.push({ r, S, y, i, j, kind, nb, lvl, span, wet });
      stats.decks++;
    }
    // the kit's decks: a named bridge's stations on its line take its road surface; a straight crossing is one model
    const kitK = new Set();
    if (KB) for (const run of runs) {
      if (run.r !== r) continue;
      if (run.nb && kitNamed.has(run.nb.id)) {
        for (let k = 0; k < S.length; k++) { if (y[k] == null) continue; const pr = run.nb.proj(...S[k]); if (pr.d > 40 || KB.walkAt(S[k][0], S[k][1], y[k]) == null) continue; y[k] = run.nb.yAt(pr.s); kitK.add(k); }
        run.kit = { named: true };
        const ks = [...kitK].sort((u, v) => u - v);
        if (ks.length >= 2) {   // the streets draw only the road (and its markings) on the model's deck here
          const k0 = ks[0], k1 = ks[ks.length - 1], pa = run.nb.proj(...S[k0]), pb = run.nb.proj(...S[k1]), on = (q) => { const st = run.nb.st, L = st[st.length - 1].s || 1, f = q.s / L; return [st[0].x + (st[st.length - 1].x - st[0].x) * f, st[0].z + (st[st.length - 1].z - st[0].z) * f]; };
          let t0 = 0; for (let k = 1; k <= k0; k++) t0 += Math.hypot(S[k][0] - S[k - 1][0], S[k][1] - S[k - 1][1]);
          let t1 = t0; for (let k = k0 + 1; k <= k1; k++) t1 += Math.hypot(S[k][0] - S[k - 1][0], S[k][1] - S[k - 1][1]);
          KB.stretches.push({ road: r.id, named: run.nb.id, from: on(pa), to: on(pb), line: [on(pa), on(pb)], t0: +t0.toFixed(2), t1: +t1.toFixed(2), half: KB.halfOf(run.nb.id), surfaceAt: (x, z) => KB.walkAt(x, z) });
        }
      } else if (tie && run.j === S.length - 1) {
        // Match the deck's cross-section on the curved approach without changing the atlas road class.
        const deck = bridgeKit.mod.NAMED[NAMED_ID[approach.bridge]];
        const chain = { ...run, r: { ...r, cls: deck.road } };
        if (!KB.claimRun(chain)) throw Error("Bridge approach " + r.id + ": " + chain.kitWhy);
        run.kit = chain.kit;
        for (let k = run.kit.k0; k <= run.kit.k1; k++) kitK.add(k);
      } else if (!run.nb && KB.claimRun(run)) for (let k = run.kit.k0; k <= run.kit.k1; k++) kitK.add(k);   // the kit's stretch: its own deck, no city slab
    }
    deckOf.set(r.id, { S, y, wet });
    for (let i = 0; i < S.length - 1; i++) if (y[i] != null && y[i + 1] != null) deckSegs.push({ a: S[i], b: S[i + 1], ya: y[i], yb: y[i + 1], half: r.w / 2, r, kit: kitK.has(i) && kitK.has(i + 1), meets: KB && (kitK.has(i) || kitK.has(i + 1) || KB.walkAt(...S[i]) != null || KB.walkAt(...S[i + 1]) != null) });
  }
  const deckIdx = deckSegs.length ? segIndex(deckSegs.map((d) => [d.a, d.b]), 40) : null;
  const deckAt = (x, z) => {
    if (!deckIdx) return null;
    const { d, n, u } = deckIdx(x, z, 30);
    if (n < 0 || d > deckSegs[n].half) return null;
    return mix(deckSegs[n].ya, deckSegs[n].yb, u);
  };
  // ---------- piers (bến): the layout's pier slabs, standing QUAY m over the water (W6 pass 2) ----------
  const QUAY = T?.QUAY ?? 1.8;
  const piers = ((T && layout.piers) || []).map((pr) => {
    const end = [(pr.poly[2][0] + pr.poly[3][0]) / 2, (pr.poly[2][1] + pr.poly[3][1]) / 2];
    const lvl = waterAt(...end)?.level ?? 0, top = lvl + QUAY;
    const xs = pr.poly.map((q) => q[0]), zs = pr.poly.map((q) => q[1]);
    return { ...pr, top, lvl, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  });
  const pierAt = (x, z) => {
    for (const pr of piers) if (x >= pr.box[0] && x <= pr.box[2] && z >= pr.box[1] && z <= pr.box[3] && inPoly2(x, z, pr.poly)) return Math.max(pr.top + PIER_T, heightAt(x, z) + 0.03);
    return null;
  };
  const tunnelWalkAt = (x, z) => {
    const tInfo = KT.tunnelAt(x, z);
    if (!tInfo || (!tInfo.approach && tInfo.distPortal >= 20)) return null;
    return KT.walkAt(x, z, tInfo.floorY);
  };
  const surfaceAt = (x, z) => KB?.walkAt(x, z) ?? deckAt(x, z) ?? pierAt(x, z) ?? tunnelWalkAt(x, z) ?? heightAt(x, z);   // a kit bridge's walks first: its sidewalks stand 13 cm over its road
  // the height of a road's own surface at (x, z): its deck profile where it has one, else the land
  const roadY = (r) => {
    const D = deckOf.get(r.id);
    if (!D) return heightAt;
    const idx = segIndex(D.S.slice(0, -1).map((p, i) => [p, D.S[i + 1]]), 40);
    return (x, z) => {
      const { n, u } = idx(x, z, 60);
      if (n < 0) return heightAt(x, z);
      const ya = D.y[n], yb = D.y[n + 1];
      if (ya == null && yb == null) return heightAt(x, z);
      return mix(ya ?? heightAt(...D.S[n]), yb ?? heightAt(...D.S[n + 1]), u);
    };
  };

  // ---------- draped layers ----------
  const buf = new Map();   // hex -> positions
  const put = (hex, arr) => { if (!buf.has(hex)) buf.set(hex, []); const B = buf.get(hex); for (const v of arr) B.push(v); };
  /** split a 2-D triangle until every edge ≤ MAX_EDGE, then lift each corner by yAt + off (faces up) */
  function drapeTri(a, b, c, yAt, off, out) {
    const stack = [[a, b, c]];
    while (stack.length) {
      const [p, q, r] = stack.pop();
      const e0 = Math.hypot(q[0] - p[0], q[1] - p[1]), e1 = Math.hypot(r[0] - q[0], r[1] - q[1]), e2 = Math.hypot(p[0] - r[0], p[1] - r[1]);
      const m = Math.max(e0, e1, e2);
      if (m > MAX_EDGE) {
        if (m === e0) { const s = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; stack.push([p, s, r], [s, q, r]); }
        else if (m === e1) { const s = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]; stack.push([p, q, s], [p, s, r]); }
        else { const s = [(r[0] + p[0]) / 2, (r[1] + p[1]) / 2]; stack.push([p, q, s], [s, q, r]); }
        continue;
      }
      // wind to face +y: (q - p) × (r - p) must point up, i.e. its y = dz1*dx2 - dx1*dz2 > 0
      const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0;
      for (const v of up ? [p, q, r] : [p, r, q]) { const y = yAt(v[0], v[1]) + off; seen(y); out.push(v[0], y, v[1]); }
    }
  }
  function fillPoly(P, off, hex, yAt = heightAt, dry = false) {
    const flat = []; for (const [x, z] of P) flat.push(x, z);
    const tri = earcut(flat); let out = [];
    for (let i = 0; i < tri.length; i += 3) drapeTri(P[tri[i]], P[tri[i + 1]], P[tri[i + 2]], yAt, off, out);
    if (dry && T) {   // a lot cut past the shore (street plan v2) drops no triangle down the quay into the water
      const keep = [];
      for (let t = 0; t < out.length; t += 9) {
        let wet = false;
        for (let k = 0; k < 9 && !wet; k += 3) { const w = waterAt(out[t + k], out[t + k + 2]); wet = !!w && out[t + k + 1] < w.level + QUAY - 0.3; }
        if (!wet) for (let k = 0; k < 9; k++) keep.push(out[t + k]);
      }
      out = keep;
    }
    put(hex, out);
  }
  function ribbon(line, half, off, hex, yAt) {
    const L = densify(line, 5), out = [];
    const left = [], right = [];
    for (let i = 0; i < L.length; i++) {
      const p = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      let k = 1;
      if (i > 0 && i < L.length - 1) { const ex = p[0] - a[0], ez = p[1] - a[1], el = Math.hypot(ex, ez) || 1; k = 1 / Math.max(0.5, Math.sqrt((1 + (ex / el) * dx + (ez / el) * dz) / 2)); }
      left.push([p[0] - dz * half * k, p[1] + dx * half * k]); right.push([p[0] + dz * half * k, p[1] - dx * half * k]);
    }
    for (let i = 0; i < L.length - 1; i++) { drapeTri(left[i], right[i], left[i + 1], yAt, off, out); drapeTri(right[i], right[i + 1], left[i + 1], yAt, off, out); }
    put(hex, out);
  }

  const [W, D] = layout.size_m, pad = 260, inner = [-W / 2 - pad, -D / 2 - pad, W / 2 + pad, D / 2 + pad];
  // the base: an 8 m lattice over the city and its margin, coloured by what lies there (paving, sand, the bed under water)
  {
    const step = 8, nx = Math.ceil((inner[2] - inner[0]) / step), nz = Math.ceil((inner[3] - inner[1]) / step);
    const pos = [], col = [], idx = [], c = new THREE.Color(), wetL = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = inner[0] + i * step, z = inner[1] + j * step, y = heightAt(x, z) + OFF.base;
      seen(y); pos.push(x, y, z);
      const w = waterAt(x, z);
      wetL.push(w && y - OFF.base < w.level - 0.05 ? w.level : NaN);
      // inside the layout: paving; in the margin: what the land is (more city, sand, grass) so it meets the horizon ring
      const inBox = !layout.countryside && Math.abs(x) <= W / 2 && Math.abs(z) <= D / 2, cl = T ? T.classAt(...km(x, z), y) : "urban";
      c.set(w && y - OFF.base < w.level - 0.05 ? colors.bed : cl === "beach" ? FAR_CLASS.beach : inBox || cl === "urban" ? colors.base : FAR_CLASS[cl] || colors.base);
      col.push(c.r, c.g, c.b);
    }
    // the sea takes no ink (its far edge against the sky): any edge under it would draw a line through the water, so the
    // lattice leaves out every cell wholly under the sea (the horizon ring, which takes no ink either, lies beneath)
    const under = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = inner[0] + i * step, z = inner[1] + j * step, w = waterAt(x, z); under.push(!!(w && w.kind === "sea" && pos[(j * (nx + 1) + i) * 3 + 1] < -0.4)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1;
      if (under[a] && under[b] && under[d] && under[e]) continue;
      // a triangle from the bed up to a city quay's top would show as a sawtooth slope behind the wall: leave it out (the
      // wall block covers the water side, the 16 m apron the land side, and the water ribbon / sea grid lies under both)
      for (const t of [[a, d, b], [b, d, e]]) {
        const lv = t.map((v) => wetL[v]).find((v) => !Number.isNaN(v));
        if (lv != null && t.some((v) => pos[v * 3 + 1] - OFF.base > lv + QUAY - 0.4 && T?.urbanNear(...km(pos[v * 3], pos[v * 3 + 2])))) continue;
        if (KT.skipBaseTri([pos[t[0] * 3], pos[t[0] * 3 + 1], pos[t[0] * 3 + 2]], [pos[t[1] * 3], pos[t[1] * 3 + 1], pos[t[1] * 3 + 2]], [pos[t[2] * 3], pos[t[2] * 3 + 1], pos[t[2] * 3 + 2]])) continue;
        idx.push(...t);
      }
    }
    group.add(gridMesh(pos, col, idx, toon("#ffffff", true), "ground:base"));
  }
  for (const { line, width, color, lift } of layout.landStrips || []) ribbon(line, width / 2, lift, color, heightAt);
  for (const lot of layout.lots) fillPoly(lot.poly, OFF.lot, colors.lot(lot.ground), heightAt, true);
  // streets (W6 pass 3, city-streets.js): carriageway + kerbed pavements (KERB over the road), rounded junction corners,
  // markings, crossings, surface texture — instead of the pass-1 ribbons
  KB?.finishMarks(layout.bridgeApproach);   // the kit paints lane markings where no street stretch lies on a piece
  const ST = buildStreets({ layout, colors, landAt: (x, z) => deckAt(x, z) ?? pierAt(x, z) ?? heightAt(x, z), roadY, toon, seed: terr?.seed ?? 7, bridges: KB ? KB.stretches : [], tunnels: KT.stretches, onDeck: (x, z) => deckAt(x, z) != null, disaster });
  group.add(ST.group); stats.tris += ST.stats.tris; stats.streets = ST.stats;
  const walkUp = (x, z) => (deckAt(x, z) == null && pierAt(x, z) == null && KB?.walkAt(x, z) == null && tunnelWalkAt(x, z) == null && ST.onWalk(x, z) ? ST.walkHeight(x,z) : 0);   // the pavement step (none on a deck or a pier)
  // ---------- quays (kè): in the city every water edge is a vertical wall QUAY m over the water. The terrain drops
  // there at once, but the 8 m base lattice would show it as a slope: a solid wall block reaches 2.5 m out over the
  // water (hides the lattice's slant on that side) and a paved apron 16 m deep covers it on the land side ----------
  const quaySegs = [];
  if (T) {
    const kb = [km(inner[0], inner[1]), km(inner[2], inner[3])];
    for (const sl of T.shoreLines(kb[0][0], kb[0][1], kb[1][0], kb[1][1])) {
      if (sl.kind === "lake") continue;
      const L = densify(sl.line.map(([x, y]) => [(x - O[0]) * 1000, (y - O[1]) * 1000]), 4);
      const run = [];
      const flush = () => { if (run.length > 1) quaySegs.push(run.slice()); run.length = 0; };
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i], b = L[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (mx < inner[0] || mx > inner[2] || mz < inner[1] || mz > inner[3]) { flush(); continue; }
        const [nx, nz] = norm([-(b[1] - a[1]), b[0] - a[0]]);
        const wP = waterAt(mx + nx * 4, mz + nz * 4), wM = waterAt(mx - nx * 4, mz - nz * 4);
        if (!!wP === !!wM) { flush(); continue; }
        const sg = wP ? -1 : 1, land = [mx + nx * sg * 6, mz + nz * sg * 6];   // sg: the normal's sign toward the land
        if (!T.urbanNear(...km(...land))) { flush(); continue; }
        const lvl = (wP || wM).level;
        if (!run.length) run.push({ p: a, n: [nx * sg, nz * sg], lvl });
        run.push({ p: b, n: [nx * sg, nz * sg], lvl });
      }
      flush();
    }
    for (const run of quaySegs) {   // the land behind a quay is exactly its top (terrain), so the apron simply drapes on it
      ribbon(run.map((q) => [q.p[0] + q.n[0] * 8.4, q.p[1] + q.n[1] * 8.4]), 7.6, 0, colors.walk, (x, z) => heightAt(x, z) - 0.03);   // 0.8–16 m in (at 0 m heightAt is still the bed); under the carriageway (0) and the pavements, over the lots
    }
    for (const pr of piers) fillPoly(pr.poly, 0, colors.deck, (x, z) => Math.max(pr.top + PIER_T, heightAt(x, z) + 0.03));
  }
  for (const [hex, arr] of buf) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, toon(hex, false, true)); m.receiveShadow = true; m.name = "ground"; group.add(m); stats.tris += arr.length / 9;
  }
  if (KB?.wedges) {
    const wCol = { concrete: colors.deck, asphalt: colors.road, sidewalk: colors.walk, metal_dark: colors.metalDark || "#4b5357" };
    for (const [slot, arr] of Object.entries(KB.wedges)) {
      if (!arr.length) continue;
      for (let i = 1; i < arr.length; i += 3) seen(arr[i]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, toon(wCol[slot] || colors.deck)); m.castShadow = true; m.receiveShadow = true; m.name = `ground:bridge-joint:${slot}`; group.add(m);
    }
  }
  if (KT.tunnels.length) {
    const tCol = { concrete: colors.deck, asphalt: colors.road, sidewalk: colors.walk, metal_dark: colors.metalDark || "#4b5357", stone: colors.stone || "#a39c8e", lamp_glow: colors.lampGlow || "#f6e8b0", steel: "#aeb6be", sleeper: "#4a3e35" };
    for (const [slot, arr] of Object.entries(KT.meshes)) {
      if (!arr.length) continue;
      for (let i = 1; i < arr.length; i += 3) seen(arr[i]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, toon(tCol[slot] || colors.deck)); m.castShadow = slot !== "lamp_glow"; m.receiveShadow = true; m.name = `ground:tunnel:${slot}`; group.add(m);
    }
    stats.tunnels = KT.stats;
  }

  // ---------- decks: the slab under a road over water, and piers down to the bed ----------
  if (deckSegs.length) {
    const tri = [];
    for (const d of deckSegs) {
      if (d.kit) continue;   // a kit bridge draws its own deck
      const dx = d.b[0] - d.a[0], dz = d.b[1] - d.a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, h = d.half;
      const A = [[d.a[0] + nx * h, d.a[1] + nz * h], [d.a[0] - nx * h, d.a[1] - nz * h]], B = [[d.b[0] + nx * h, d.b[1] + nz * h], [d.b[0] - nx * h, d.b[1] - nz * h]];
      const t = 1.3;   // slab depth
      for (const s of [0, 1]) {   // the two sides
        const a = A[s], b = B[s];
        tri.push(a[0], d.ya - 0.02, a[1], b[0], d.yb - 0.02, b[1], b[0], d.yb - t, b[1], a[0], d.ya - 0.02, a[1], b[0], d.yb - t, b[1], a[0], d.ya - t, a[1]);
      }
      tri.push(A[0][0], d.ya - t, A[0][1], B[0][0], d.yb - t, B[0][1], B[1][0], d.yb - t, B[1][1], A[0][0], d.ya - t, A[0][1], B[1][0], d.yb - t, B[1][1], A[1][0], d.ya - t, A[1][1]);
      // parapets: a 1.05 m wall along each edge, 0.3 m thick — what makes a deck read as a bridge (none where it meets a kit deck)
      if (!d.meets) for (const s of [0, 1]) {
        const a = A[s], b = B[s], k = s ? -0.3 : 0.3, a2 = [a[0] - nx * k, a[1] - nz * k], b2 = [b[0] - nx * k, b[1] - nz * k];
        for (const [p, q] of [[a, b], [a2, b2]]) tri.push(p[0], d.ya, p[1], q[0], d.yb, q[1], q[0], d.yb + 1.05, q[1], p[0], d.ya, p[1], q[0], d.yb + 1.05, q[1], p[0], d.ya + 1.05, p[1]);
        tri.push(a[0], d.ya + 1.05, a[1], b[0], d.yb + 1.05, b[1], b2[0], d.yb + 1.05, b2[1], a[0], d.ya + 1.05, a[1], b2[0], d.yb + 1.05, b2[1], a2[0], d.ya + 1.05, a2[1]);
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, toon(colors.deck)); m.material.side = THREE.DoubleSide; m.castShadow = true; m.receiveShadow = true; m.name = "ground:decks"; group.add(m);
  }

  // ---------- bridges: the structure of each city crossing (city-bridges.js), and the atlas's named bridges outside the
  // layout drawn whole out to the horizon (towers, cables, arches read from km away) ----------
  const BR = { concrete: [], steel: [], cable: [], stone: [] };
  stats.bridges = [];
  const used = new Map(), spots = [];   // used: named bridge id → [s from, s to] the city roads carry   // spots: one per bridge, for viewers / cameras: { name, kind, at, y, t, len }
  const spotOf = (st, name, kind, sMid, len) => {
    let best = st[0]; for (const q of st) if (Math.abs(q.s - sMid) < Math.abs(best.s - sMid)) best = q;
    const i = Math.min(st.indexOf(best), st.length - 2), t = n2v(st[i + 1].x - st[i].x, st[i + 1].z - st[i].z);
    const main = { cable: Math.min(0.3 * len, 900) + 300, suspension: Math.min(0.55 * len, 1300) + 200, lift: 320, causeway: 260 }[kind];
    spots.push({ name, kind, at: [best.x, best.z], y: best.y, t, len: Math.round(main ? Math.min(main, len) : len) });
  };
  for (const run of runs) {
    if (run.kit && !run.kit.named) { stats.bridges.push(`${run.r.name || run.r.id}: kit ${run.kit.kind}`); continue; }
    let lo = run.i, hi = run.j;
    while (lo > 0 && run.y[lo - 1] != null) lo--;
    while (hi < run.S.length - 1 && run.y[hi + 1] != null) hi++;
    let acc = 0, st = [];
    for (let k = lo; k <= hi; k++) { if (k > lo) acc += Math.hypot(run.S[k][0] - run.S[k - 1][0], run.S[k][1] - run.S[k - 1][1]); st.push({ x: run.S[k][0], z: run.S[k][1], y: run.y[k], s: run.nb ? run.nb.proj(...run.S[k]).s : acc, k }); }
    const plain = (piece) => {   // a stretch that is not on a named bridge: its own kind by its wet span
      if (piece.length < 2) return;
      let a2 = null, b2 = null; for (const q of piece) if (run.wet[q.k]) { a2 ??= q.s; b2 = q.s; }
      if (a2 == null) return;
      const kind = run.nb ? (run.r.cls === "freeway" && b2 - a2 > 140 ? "viaduct" : "girder") : run.kind;
      buildBridge(piece, { kind, sA: a2, sB: b2, lvl: run.lvl, w: run.r.w, bed: raw }, BR);
      stats.bridges.push(`${run.r.name || run.r.id}: ${kind} ${Math.round(b2 - a2)} m`);
      spotOf(piece, run.r.name || run.r.id, kind, (a2 + b2) / 2, Math.max(b2 - a2, 40));
    };
    if (!run.nb) { plain(st); continue; }
    // stations on the atlas line carry the named bridge (s along that line); the rest are plain approach decks
    const on = [], off = [[]];
    for (const q of st) { const pr = run.nb.proj(q.x, q.z); if (pr.d < 80) { on.push({ ...q, s: pr.s }); if (off[off.length - 1].length) off.push([]); } else off[off.length - 1].push(q); }
    for (const piece of off) plain(piece);
    if (on.length >= 2 && !kitNamed.has(run.nb.id)) {
      if (on[0].s > on[on.length - 1].s) on.reverse();
      const u = used.get(run.nb.id) || [Infinity, -Infinity]; used.set(run.nb.id, [Math.min(u[0], on[0].s), Math.max(u[1], on[on.length - 1].s)]);
      buildBridge(on, { kind: run.kind, sA: run.nb.sA, sB: run.nb.sB, lvl: run.nb.lvl, w: run.r.w, bed: raw }, BR);
      stats.bridges.push(`${run.nb.name}: ${run.kind} (city part)`);
    }
  }
  if (T) {
    const reach = (horizon?.far ?? 24000) + 8000, inBox = (q) => Math.abs(q.x) <= W / 2 && Math.abs(q.z) <= D / 2;   // a named bridge a little past the horizon still shows its towers
    for (const nb of named) {
      if (kitNamed.has(nb.id)) { stats.bridges.push(`${nb.name}: kit ${nb.kind}`); continue; }
      const pts = nb.st.filter((q) => q.s > nb.sA - 300 && q.s < nb.sB + 300 && Math.hypot(q.x, q.z) < reach && !(used.has(nb.id) && inBox(q) && q.s >= used.get(nb.id)[0] && q.s <= used.get(nb.id)[1]));   // the far part fills up to where the city road takes over (no stub ending in mid-air)
      if (pts.length < 2) continue;
      // split where the line leaves / re-enters (the layout box cuts it)
      const parts = [[]];
      for (let i = 0; i < pts.length; i++) { if (i && pts[i].s - pts[i - 1].s > 15) parts.push([]); parts[parts.length - 1].push(pts[i]); }
      let best = null;   // the viewer spot: the part that holds the main span (else the longest) — not a stub by the city
      for (const part of parts) {
        if (part.length < 2) continue;
        const st = part.map((q) => {
          const land = heightAt(q.x, q.z), out = Math.max(nb.sA - q.s, q.s - nb.sB, 0);
          const y = out > 0 ? Math.max(land + 0.3, mix(nb.yAt(q.s), land + 0.3, smooth(0, Math.max(120, (nb.yAt(q.s) - land) / 0.06), out))) : nb.yAt(q.s);
          return { x: q.x, z: q.z, y, s: q.s };
        });
        const dist = Math.min(...st.map((q) => Math.hypot(q.x, q.z))), far = dist > 2500;
        const w2 = nb.w / 2;
        for (let i = 0; i < st.length - 1; i++) {   // the deck slab (and low parapets when near)
          const A = st[i], B2 = st[i + 1];
          const th = nb.kind === "causeway" ? 0.25 : 0.65;   // a causeway is a road surface on its embankment, not a slab
          strut(BR.concrete, [A.x, A.y - th, A.z], [B2.x, B2.y - th, B2.z], w2, th);
          if (!far) {
            const t = n2v(B2.x - A.x, B2.z - A.z), l = [-t[1], t[0]];
            for (const sd of [-1, 1]) strut(BR.concrete, [A.x + l[0] * sd * (w2 - 0.2), A.y + 0.5, A.z + l[1] * sd * (w2 - 0.2)], [B2.x + l[0] * sd * (w2 - 0.2), B2.y + 0.5, B2.z + l[1] * sd * (w2 - 0.2)], 0.2, 0.5);
          }
        }
        buildBridge(st, { kind: nb.kind, sA: nb.sA, sB: nb.sB, lvl: nb.lvl, w: nb.w, bed: raw }, BR, far);
        stats.bridges.push(`${nb.name}: ${nb.kind} (far${far ? "" : ", near"}) ${Math.round(nb.sB - nb.sA)} m`);
        const mid = (nb.sA + nb.sB) / 2, len = st[st.length - 1].s - st[0].s, score = (st[0].s <= mid && st[st.length - 1].s >= mid ? 1e9 : 0) + len;
        if (!best || score > best.score) best = { st, score, at: Math.min(Math.max(mid, st[0].s), st[st.length - 1].s), len: Math.min(nb.sB - nb.sA, len) };
      }
      if (best) spotOf(best.st, nb.name, nb.kind, best.at, best.len);
    }
  }
  for (const [arr, hex, nm] of [[BR.concrete, colors.deck, "ground:bridge-concrete"], [BR.steel, colors.steel || "#56687a", "ground:bridge-steel"], [BR.cable, colors.cable || "#2e3338", "ground:bridge-cables"], [BR.stone, colors.stone || "#8a8276", "ground:causeway"]]) {
    if (!arr.length) continue;
    for (let i = 1; i < arr.length; i += 3) seen(arr[i]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, toon(hex)); m.material.side = THREE.DoubleSide; m.castShadow = true; m.receiveShadow = true; m.name = nm; group.add(m);
  }

  // ---------- quay walls, piers: solid concrete; a kerb on the edge and bollards every 18 m ----------
  const quayMeta = [], pierMeta = [];
  if (quaySegs.length || piers.length) {
    const wall = [], kerb = [], dark = [];
    const quad = (out, p, q, y0, y1) => out.push(p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1], p[0], y0, p[1], q[0], y1, q[1], p[0], y1, p[1]);
    const lid = (out, a, b, c, d, y) => out.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], a[0], y, a[1], c[0], y, c[1], d[0], y, d[1]);
    const off = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k];
    for (const run of quaySegs) {
      // the top follows the water's own level point by point (a river falls metres along a 1–2 km quay)
      const side = (out, p, q, p0, q0, p1, q1) => out.push(p[0], p0, p[1], q[0], q0, q[1], q[0], q1, q[1], p[0], p0, p[1], q[0], q1, q[1], p[0], p1, p[1]);
      const cap = (out, a, b, c, d, ya, yb) => out.push(a[0], ya, a[1], b[0], yb, b[1], c[0], yb, c[1], a[0], ya, a[1], c[0], yb, c[1], d[0], ya, d[1]);
      let acc = 9;
      const edges = [], bollards = [];
      for (let i = 0; i < run.length - 1; i++) {
        const A = run[i], B = run[i + 1], n = A.n, tA = A.lvl + QUAY, tB = B.lvl + QUAY;
        const ao = off(A.p, n, -2.5), bo = off(B.p, n, -2.5), ai = off(A.p, n, 1), bi = off(B.p, n, 1);
        side(wall, ao, bo, A.lvl - 0.6, B.lvl - 0.6, tA, tB); cap(wall, ao, bo, bi, ai, tA, tB);
        const ak = off(ao, n, 0.55), bk = off(bo, n, 0.55);   // the kerb: 0.55 m wide, 0.22 m high, on the outer edge
        side(kerb, ao, bo, tA, tB, tA + 0.22, tB + 0.22); side(kerb, ak, bk, tA, tB, tA + 0.22, tB + 0.22); cap(kerb, ao, bo, bk, ak, tA + 0.22, tB + 0.22);
        edges.push({ a: ao, b: bo, yA: tA, yB: tB, waterNormal: [-n[0], -n[1]], lvl: A.lvl });
        acc += Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]);
        if (acc > 18) { acc = 0; const c = off(ao, n, 1.4); dark.push(...boxTris(c[0] - 0.22, tA, c[1] - 0.22, c[0] + 0.22, tA + 0.55, c[1] + 0.22)); bollards.push([c[0], tA + 0.42, c[1]]); }
      }
      quayMeta.push({ kind: "quay", edges, bollards });
    }
    for (const pr of piers) {
      const P = pr.poly, y = pr.top + PIER_T;
      const [cx, cz] = [(P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4];
      for (let i = 0; i < 4; i++) quad(wall, P[i], P[(i + 1) % 4], pr.top - 0.9, y);   // the slab's edge (fascia)
      const pEdges = [], pBollards = [];
      for (const [a, b] of [[P[1], P[2]], [P[3], P[0]]]) {   // the long sides: piles to the bed, kerb, bollards
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), [ux, uz] = norm([b[0] - a[0], b[1] - a[1]]);
        let nx = -uz, nz = ux; if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }   // inward
        pEdges.push({ a, b, yA: y, yB: y, waterNormal: [-nx, -nz], lvl: pr.lvl });
        const ai = [a[0] + nx * 0.55, a[1] + nz * 0.55], bi = [b[0] + nx * 0.55, b[1] + nz * 0.55];
        quad(kerb, a, b, y, y + 0.22); quad(kerb, ai, bi, y, y + 0.22); lid(kerb, a, b, bi, ai, y + 0.22);
        let k = 0;
        for (let t = 6; t < L; t += 10, k++) {
          const x = a[0] + ux * t + nx * 0.9, z = a[1] + uz * t + nz * 0.9;
          if (!waterAt(x, z)) continue;
          wall.push(...boxTris(x - 0.45, Math.max(raw(x, z) - 0.5, pr.lvl - 0.6), z - 0.45, x + 0.45, pr.top - 0.9, z + 0.45));
          if (k % 2 === 0) {
            dark.push(...boxTris(x + nx * 0.6 - 0.22, y, z + nz * 0.6 - 0.22, x + nx * 0.6 + 0.22, y + 0.55, z + nz * 0.6 + 0.22));
            pBollards.push([x + nx * 0.6, y + 0.42, z + nz * 0.6]);
          }
        }
      }
      pierMeta.push({ id: pr.id, kind: "pier", district: pr.district, topY: y, waterLvl: pr.lvl, poly: P, edges: pEdges, bollards: pBollards });
    }
    for (const [arr, hex, nm] of [[wall, colors.quay || colors.deck, "ground:quays"], [kerb, colors.walk, "ground:quay-kerbs"], [dark, colors.bollard || "#3a3d40", "ground:bollards"]]) {
      if (!arr.length) continue;
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, toon(hex)); m.material.side = THREE.DoubleSide; m.castShadow = true; m.receiveShadow = true; m.name = nm; group.add(m);
    }
    stats.quays = Math.round(quaySegs.reduce((s2, r) => s2 + r.reduce((t, q, i) => t + (i ? Math.hypot(q.p[0] - r[i - 1].p[0], q.p[1] - r[i - 1].p[1]) : 0), 0), 0));
    stats.piers = piers.length;
  }

  // ---------- water (look: water.js — depth tint, shore foam, wave streaks, a sheen toward the horizon) ----------
  const wOpts = { color: colors.water, toonGrad, sky: colors.sky || "#cddde4" };
  const waterMats = [];
  const wmat = (o = {}) => { const m = waterMaterial({ ...wOpts, ...o }); waterMats.push(m); return m; };
  // reflections (water-reflect.js, 2026-12-10): the NEAR water (city sea grid, rivers, lakes, the 3 km ring) mirrors the
  // city / land / sky; the level mirrored = the first water ahead of the camera (rivers fall only ~1 m a km)
  const refl = waterReflect && T ? createWaterReflect({ levelAt: (cw, fw) => {
    const c = group.worldToLocal(_rv.copy(cw)), f = _rf.copy(fw).setY(0);
    if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
    let w = null;
    for (const d of [0, 25, 50, 90, 140, 200, 280, 380, 520, 700, 950, 1300, 1800, 2500]) { w = waterAt(c.x + f.x * d, c.z + f.z * d); if (w) break; }
    if (!w) for (const r of [60, 200, 500, 1200]) { for (let a = 0; a < 8 && !w; a++) w = waterAt(c.x + r * Math.cos(a * Math.PI / 4), c.z + r * Math.sin(a * Math.PI / 4)); if (w) break; }
    return group.localToWorld(_rv.set(c.x, w?.kind === "sea" ? 0 : w?.level ?? 0, c.z)).y;
  } }) : null;
  const _rv = new THREE.Vector3(), _rf = new THREE.Vector3();
  const rmatW = (o = {}) => wmat({ ...o, reflect: refl });
  const waterMesh = (out, mat, name, attrs) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); geo.computeVertexNormals();
    waterAttrs(geo, attrs);
    const m = new THREE.Mesh(geo, mat); m.name = name; m.receiveShadow = false; group.add(m); return m;   // no shadows on water: the shadow map ends a few hundred m out and a far deck's shadow floated as a cut-off dark sliver
  };
  if (T) {
    // every sea piece mirrors (2026-12-11): the far ring / the frame kept the fixed day sheen, so at night from high up the
    // near water was a dark rectangle in pale grey water (the KES Narrows view). One reflection pass a frame serves them all.
    const seaMat = refl ? rmatW({ deepAt: 3 }) : wmat({ deepAt: 3 });
    const far = horizon?.far ?? 24000;
    // NO water lies under the land anywhere: from far off the depth buffer cannot part land a metre or two above a sea
    // plane (it flooded the city in high views). The sea = the near grid (sea cells of the city box), each horizon ring's
    // own sea cells, and outside the rings a frame reaching past any camera's far plane (100 km) so its outer edge clips
    // into the sky. Every sea piece is an ink MASK (renderer.js): it hides what lies under the water from the ink but
    // draws none itself — no line along the horizon.
    const BIG = Math.max(50000, far * 2), hole = horizon ? [-W / 2 - (horizon.far ?? 24000), -D / 2 - (horizon.far ?? 24000), W / 2 + (horizon.far ?? 24000), D / 2 + (horizon.far ?? 24000)] : inner;
    {
      const out = [], q = (x0, z0, x1, z1) => out.push(x0, 0, z0, x0, 0, z1, x1, 0, z0, x1, 0, z0, x0, 0, z1, x1, 0, z1);
      q(-BIG, -BIG, BIG, hole[1]); q(-BIG, hole[3], BIG, BIG); q(-BIG, hole[1], hole[0], hole[3]); q(hole[2], hole[1], BIG, hole[3]);
      const sea = waterMesh(out, seaMat, "water:sea", { depth: 40 }); sea.userData.inkMask = true; noInk.push(sea); refl?.hook(sea); stats.water.push("sea");
    }
    // the near sea: an 8 m grid over the city and its margin carrying the real depth (shallows, beaches) and where a
    // shore may foam (not along a city quay: those get their own foam strip below); its rim fades to deep water
    {
      const step = 8, nx = Math.ceil((inner[2] - inner[0]) / step), nz = Math.ceil((inner[3] - inner[1]) / step);
      const dep = new Float32Array((nx + 1) * (nz + 1)), isSea = new Uint8Array((nx + 1) * (nz + 1)), foam = new Float32Array((nx + 1) * (nz + 1));
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const k = j * (nx + 1) + i, x = inner[0] + i * step, z = inner[1] + j * step, h = raw(x, z), w = waterAt(x, z);
        const rim = Math.min(i, j, nx - i, nz - j);
        dep[k] = mix(40, -h, smooth(0, 6, rim));
        isSea[k] = (w && w.kind === "sea") || (h < 0.6 && T.isSea(...km(x, z))) ? 1 : 0;
        foam[k] = Math.abs(h) < 4 && !T.urbanNear(...km(x, z)) ? 1 : 0;
      }
      const out = [], D2 = [], F2 = [];
      const V = (i, j) => { const k = j * (nx + 1) + i; out.push(inner[0] + i * step, 0, inner[1] + j * step); D2.push(dep[k]); F2.push(foam[k]); };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const a2 = j * (nx + 1) + i, b2 = a2 + 1, d2 = a2 + nx + 1, e2 = d2 + 1;
        if (!(isSea[a2] || isSea[b2] || isSea[d2] || isSea[e2])) continue;
        V(i, j); V(i, j + 1); V(i + 1, j); V(i + 1, j); V(i, j + 1); V(i + 1, j + 1);
      }
      if (out.length) { const g = waterMesh(out, rmatW({ deepAt: 3 }), "water:sea-near", { depth: D2, foam: F2 }); g.userData.inkMask = true; noInk.push(g); refl?.hook(g); }
    }
    const reach = Math.max(W, D) / 2 + (horizon?.far ?? 14000);
    const riverMat = rmatW({ deepAt: 2.5 });
    for (const rv of T.rivers) {
      const line = rv.line.map(([x, y]) => [(x - O[0]) * 1000, (y - O[1]) * 1000]);
      const lv = rv.levels;
      if (!line.some(([x, z]) => Math.abs(x) < reach && Math.abs(z) < reach)) continue;
      // the ribbon at the level of the nearest course vertex (interpolated), 12 m wider than the water's edge each side;
      // seven lanes across: past the bank (foam, hidden under the land), the bank (foam, depth 0), 6 m in, the middle
      const pts = [], lvls = [];
      for (let i = 0; i < line.length - 1; i++) {
        const a2 = line[i], b2 = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) / 20));
        for (let k = 0; k < n; k++) { pts.push([mix(a2[0], b2[0], k / n), mix(a2[1], b2[1], k / n)]); lvls.push(mix(lv[i], lv[i + 1], k / n)); }
      }
      pts.push(line.at(-1)); lvls.push(lv.at(-1));
      // the level the terrain and the quays use (T.waterAt) wherever it knows the point: the course levels interpolated
      // over 20 m steps ran above the quay tops where the river drops fast (below a dam) and showed over the land
      for (let i = 0; i < pts.length; i++) { const w = waterAt(...pts[i]); if (w && w.kind !== "sea") lvls[i] = w.level; }
      const hw = (rv.width * 1000) / 2, LANES = [-hw - 12, -hw, -hw + 6, 0, hw - 6, hw, hw + 12], FO = [0, 1, 0, 0, 0, 1, 0];
      const out = [], Dp = [], Fo = [], Fl = [];
      // a mitred normal per point (the mean of its two segments', stretched by 1 / cos of the half-turn): with one normal
      // per segment a bend opened a wedge-shaped hole on its outer side (the "brown spike" under Dam Road)
      const NM = pts.map((p, i) => {
        const a2 = pts[Math.max(0, i - 1)], b2 = pts[Math.min(pts.length - 1, i + 1)], c2 = p;
        const t1 = n2v(c2[0] - a2[0] || b2[0] - c2[0], c2[1] - a2[1] || b2[1] - c2[1]), t2 = n2v(b2[0] - c2[0] || c2[0] - a2[0], b2[1] - c2[1] || c2[1] - a2[1]);
        const t = n2v(t1[0] + t2[0], t1[1] + t2[1]), cosH = Math.max(0.5, t[0] * t1[0] + t[1] * t1[1]);
        return [-t[1] / cosH, t[0] / cosH];
      });
      for (let i = 0; i < pts.length - 1; i++) {
        const a2 = pts[i], b2 = pts[i + 1], dx = b2[0] - a2[0], dz = b2[1] - a2[1], l = Math.hypot(dx, dz) || 1;
        if (Math.abs(a2[0]) > reach && Math.abs(a2[1]) > reach) continue;
        const P = (c, k) => { const j = c === a2 ? i : i + 1, ya = lvls[j], o = LANES[k], x = c[0] + NM[j][0] * o, z = c[1] + NM[j][1] * o;
          out.push(x, ya, z); Fo.push(FO[k]); Fl.push(dx / l, dz / l);
          Dp.push(k <= 1 || k >= 5 ? 0 : Math.max(0.6, ya - raw(x, z))); };
        for (let k = 0; k < LANES.length - 1; k++) { P(a2, k); P(b2, k); P(a2, k + 1); P(b2, k); P(b2, k + 1); P(a2, k + 1); }
      }
      // face up (same as upFacing, keeping the per-vertex attributes in step)
      for (let t = 0; t < out.length; t += 9) {
        const ax = out[t + 3] - out[t], az = out[t + 5] - out[t + 2], bx = out[t + 6] - out[t], bz = out[t + 8] - out[t + 2];
        if (az * bx - ax * bz < 0) {
          const v = t / 3;
          for (let j = 0; j < 3; j++) { const q = out[t + 3 + j]; out[t + 3 + j] = out[t + 6 + j]; out[t + 6 + j] = q; }
          for (const [A, k] of [[Dp, 1], [Fo, 1], [Fl, 2]]) for (let j = 0; j < k; j++) { const q = A[(v + 1) * k + j]; A[(v + 1) * k + j] = A[(v + 2) * k + j]; A[(v + 2) * k + j] = q; }
        }
      }
      const rm = waterMesh(out, riverMat, `water:${rv.name}`, { depth: Dp, foam: Fo, flow: Fl }); refl?.hook(rm); stats.water.push(rv.name);   // (never refl?.hook(waterMesh(…)): ?. would skip the mesh)
    }
    const lakeMat = rmatW({ deepAt: 6 });
    for (const lk of T.lakes) {
      const P = offsetPoly(lk.poly.map(([x, y]) => [(x - O[0]) * 1000, (y - O[1]) * 1000]), layout.countryside && lk.pool_m != null ? 2 : 40);
      if (!P.some(([x, z]) => Math.abs(x) < reach + 10000 && Math.abs(z) < reach + 10000)) continue;
      const flat = []; for (const [x, z] of P) flat.push(x, z);
      const tri = earcut(flat), out = [];
      for (let i = 0; i < tri.length; i += 3) for (const k of [tri[i], tri[i + 2], tri[i + 1]]) out.push(P[k][0], lk.level, P[k][1]);
      upFacing(out);
      const lm = waterMesh(out, lakeMat, `water:${lk.name}`, { depth: 8 }); refl?.hook(lm); stats.water.push(lk.name);
    }
    // foam at the foot of every quay wall and along both long sides of every pier: a strip 3 m out, broken at its outer
    // edge (depth 0 at the wall → 0.75 m out there); it draws no ink (it lies on the sea grid, which masks the ink)
    const fo = [], fd = [];
    const strip = (a2, b2, n, ya, yb) => {   // a2→b2 along the wall face, n = outward unit normal
      const A1 = [a2[0] + n[0] * 3, a2[1] + n[1] * 3], B1 = [b2[0] + n[0] * 3, b2[1] + n[1] * 3];   // 3 m: foam ~2 m wide, broken
      fo.push(a2[0], ya, a2[1], b2[0], yb, b2[1], B1[0], yb, B1[1], a2[0], ya, a2[1], B1[0], yb, B1[1], A1[0], ya, A1[1]); fd.push(0, 0, 0.6, 0, 0.6, 0.6);
    };
    for (const run of quaySegs) for (let i = 0; i < run.length - 1; i++) {
      const A = run[i], B = run[i + 1], n = [-A.n[0], -A.n[1]];
      strip([A.p[0] - A.n[0] * 2.5, A.p[1] - A.n[1] * 2.5], [B.p[0] - A.n[0] * 2.5, B.p[1] - A.n[1] * 2.5], n, A.lvl + 0.02, B.lvl + 0.02);
    }
    for (const pr of piers) {
      const P = pr.poly, cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, cz = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
      for (const [a2, b2] of [[P[1], P[2]], [P[2], P[3]], [P[3], P[0]]]) {
        const [ux, uz] = norm([b2[0] - a2[0], b2[1] - a2[1]]); let n = [-uz, ux]; if ((cx - a2[0]) * n[0] + (cz - a2[1]) * n[1] > 0) n = [-n[0], -n[1]];
        const L = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]);
        for (let t = 0; t < L; t += 6) { const p0 = [a2[0] + ux * t, a2[1] + uz * t], p1 = [a2[0] + ux * Math.min(L, t + 6), a2[1] + uz * Math.min(L, t + 6)]; if (waterAt(...p0) && waterAt(...p1)) strip(p0, p1, n, pr.lvl + 0.02, pr.lvl + 0.02); }
      }
    }
    if (fo.length) {
      const fm = wmat({ deepAt: 3, streaks: 0 }); fm.side = THREE.DoubleSide;   // both windings: no flip, so depths stay put
      Object.assign(fm, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });   // 2 cm over the sea grid: win the depth test
      const g = waterMesh(fo, fm, "water:foam", { depth: fd, foam: 1 }); noInk.push(g);
    }
  }

  // ---------- the land round the city, out to the horizon (two rings, coarser further out) ----------
  if (T && horizon) {
    const rings = [[horizon.near ?? 3000, 30, -0.5], [horizon.far ?? 24000, 300, -1.5]];
    const ringWaterR = refl ? rmatW({ deepAt: 3 }) : wmat({ deepAt: 3 });   // both rings' water reflects (see seaMat)
    let hole = inner;
    for (const [R, step, drop] of rings) {
      const x0 = -W / 2 - R, z0 = -D / 2 - R, nx = Math.ceil((W + 2 * R) / step), nz = Math.ceil((D + 2 * R) / step);
      const pos = [], col = [], idx = [], wet = [], c = new THREE.Color(), isW = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        // land keeps ≥ 1 m (at 3–24 km the depth buffer cannot part low land from the sea plane under it). Water: the near
        // ring leaves it to the sea plane / river ribbons (sea corners sink under them); the far ring draws its own water
        // (sea at 0, rivers / lakes at their level) over the plane by polygon offset, with the water look
        const x = x0 + i * step, z = z0 + j * step, h = raw(x, z), w = waterAt(x, z), sea = w?.kind === "sea" && h < 0.2;
        const inland = !sea && w && h < w.level && step >= 300;
        isW.push(sea ? 2 : inland ? 1 : 0);
        pos.push(x, sea ? 0 : inland ? w.level : Math.max(h + drop, 1), z);
        c.set(sea || inland ? colors.water : FAR_CLASS[T.classAt(...km(x, z), h)] || FAR_CLASS.land); col.push(c.r, c.g, c.b);
      }
      const keep = (x, z) => !(x > hole[0] + step && x + step < hole[2] - step && z > hole[1] + step && z + step < hole[3] - step);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        if (!keep(x0 + i * step, z0 + j * step)) continue;
        const a2 = j * (nx + 1) + i, b2 = a2 + 1, d2 = a2 + nx + 1, e2 = d2 + 1;
        // per triangle: water when two of its corners are sea (its land corner sinks to 0 — the coast follows the
        // diagonals, not a staircase of cells), or (far ring) when all three are river / lake; else land
        for (const t of [[a2, d2, b2], [b2, d2, e2]]) {
          const ns = t.filter((v) => isW[v] === 2).length;
          if (ns >= 2 || (step >= 300 && t.every((v) => isW[v]))) wet.push(...t); else idx.push(...t);
        }
      }
      // the far ring wins over the sea plane / ribbons by polygon offset: past 3 km the depth buffer cannot part them
      const rmat = toon("#ffffff", true);
      // an ink mask like the sea: land and water of the rings meet with no depth step (no line along a far coast), and the
      // frame beyond them reaches past the camera's far plane (no line along the horizon)
      const hm = gridMesh(pos, col, idx, rmat, `ground:horizon${step}`); group.add(hm); hm.userData.inkMask = "land"; noInk.push(hm);
      if (wet.length) {
        const out = []; for (const v of wet) out.push(pos[v * 3], isW[v] === 2 || !isW[v] ? 0 : pos[v * 3 + 1], pos[v * 3 + 2]);
        upFacing(out);   // the lattice winds its cells clockwise seen from above: a down normal lit the ring water dark (a grey band)
        const g = waterMesh(out, ringWaterR, `water:horizon${step}`, { depth: 40 }); g.userData.inkMask = true; noInk.push(g); refl?.hook(g);
      }
      hole = [-W / 2 - R, -D / 2 - R, W / 2 + R, D / 2 + R];
    }
  }
  const setTime = (t) => setWaterTime(waterMats, t);

  // terrain shade (opt-in, terrain-shade.js): the land's own shadows at any hour + hollows + banded rock on steep faces.
  // The land's vertex-coloured material gets the rock; city.js patches every other city material for light only.
  let shade = null;
  if (terrainShade && T) {
    // the baked file when it matches this layout (tBaked, above); else the horizon is worked out now (~2 s) without the
    // far land's fine normals
    shade = createTerrainShade({ height: raw, city: [W, D], ...shadeBoxes(layout, horizon || {}), detail: null, baked: tBaked });
    shade.patch(toon("#ffffff", true), { rock: true });
    group.traverse((o) => { if (o.isMesh && /^ground:(base|horizon)/.test(o.name)) shade.track(o); });
    // the water takes the land's shadows too (a valley lake at dusk goes dark with the land round it; its sheen and
    // reflection dim with the sun — water.js TS_SHADE)
    for (const m of waterMats) shade.patch(m);
    group.traverse((o) => { if (o.isMesh && /^water:/.test(o.name)) shade.track(o); });
    stats.shade = shade.stats;
  }
  // the countryside's trees (land-trees.js, 2026-12-10): baked into the terrain file; instanced crowns, ink-free like the land
  if (landTrees && tBaked?.trees?.n) {
    const LT = buildLandTrees({ trees: tBaked.trees, toon });
    group.add(LT.group); for (const m of LT.group.children) noInk.push(m);
    stats.landTrees = LT.stats;
  }
  // crags on the steep faces, boulders up high, rock through the snow (land-rocks.js, 2026-12-10), from the same file
  if (landRocks && tBaked?.rocks?.n) {
    const LR = buildLandRocks({ rocks: tBaked.rocks, toon });
    group.add(LR.group); for (const m of LR.group.children) noInk.push(m);
    stats.landRocks = LR.stats;
  }

  // what a body / a prop stands on includes the pavement step; the scene floor (stageY) is the surface at the stage point
  const surfaceUp = (x, z) => surfaceAt(x, z) + walkUp(x, z);
  const floorY = stageY + (stage ? walkUp(...(stage.at || [0, 0])) : 0);
  const surfaceUnder = (x, z) => { const y = (deckAt(x, z) ?? pierAt(x, z) ?? heightAt(x, z)); return y + (deckAt(x, z) == null && pierAt(x, z) == null && ST.onWalk(x, z) ? ST.walkHeight(x,z) : 0); };   // under a kit bridge: the land / quay
  return { group, shade, reflect: refl, heightAt, surfaceAt: surfaceUp, surfaceUnder, waterAt, quays: quayMeta, piers: pierMeta, stageY: floorY, yRange: [yMin, yMax], stats, terrain: T, bridges: KB ? [...spots, ...KB.spots] : spots, tunnels: KT.spots, tunnelAt: KT.tunnelAt, tunnelColliders: KT.colliders, runs, named, bridgeKit: KB ? { place: KB.place, colliders: KB.colliders, stretches: KB.stretches, walkAt: KB.walkAt, stats: KB.stats } : null, setTime: T ? setTime : () => {}, streets: { posts: ST.posts, inRoad: ST.inRoad, onWalk: ST.onWalk, cutRoad: ST.cutRoad, junctions: ST.junctions } };
}

// ---------- helpers ----------
function densify(line, step) {
  const out = [line[0]];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) out.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]);
  }
  return out;
}
function dashes(line) {
  const out = [];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ax = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    for (let t = 1; t + 3 < len; t += 9) out.push([[a[0] + ax[0] * t, a[1] + ax[1] * t], [a[0] + ax[0] * (t + 3.5), a[1] + ax[1] * (t + 3.5)]]);
  }
  return out;
}
function gridMesh(pos, col, idx, mat, name) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = name;
  return m;
}
function upFacing(out) {
  for (let t = 0; t < out.length; t += 9) {
    const ax = out[t + 3] - out[t], az = out[t + 5] - out[t + 2], bx = out[t + 6] - out[t], bz = out[t + 8] - out[t + 2];
    if (az * bx - ax * bz < 0) for (let j = 0; j < 3; j++) { const s = out[t + 3 + j]; out[t + 3 + j] = out[t + 6 + j]; out[t + 6 + j] = s; }
  }
}
function boxTris(x0, y0, z0, x1, y1, z1) {
  const v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
  const f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  const out = [];
  for (const [a, b, c, d] of f) out.push(...v[a], ...v[b], ...v[c], ...v[a], ...v[c], ...v[d]);
  return out;
}
function offsetPoly(P, d) {
  let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; }
  const sign = s > 0 ? 1 : -1, n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    const e1 = norm([b[0] - a[0], b[1] - a[1]]), e2 = norm([c[0] - b[0], c[1] - b[1]]);
    const n1 = [e1[1] * sign, -e1[0] * sign], n2 = [e2[1] * sign, -e2[0] * sign];
    const m = norm([n1[0] + n2[0], n1[1] + n2[1]]), k = d / Math.max(0.35, m[0] * n1[0] + m[1] * n1[1]);
    out.push([b[0] + m[0] * k, b[1] + m[1] * k]);
  }
  return out;
}
function inPoly2(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
}
function norm(v) { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }
