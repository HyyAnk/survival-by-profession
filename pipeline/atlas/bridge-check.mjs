#!/usr/bin/env node
// Bridge gate (docs/bridges.md §9) — on top of model-check (budgets, LODs, coplanar boxes, variety):
// what makes a bridge believable and walkable. Runs every sample, a grid of kinds × roads × sizes × stairs, and --stress=N
// random sets, at LOD0:
//   walk      the walk surfaces join without a step (> 2 cm) and climb ≤ 6 % (stairs excepted); the sidewalk is 0.13 m
//             over the road everywhere (the streets' kerb); a bridge meets its approach flat; a ramp starts at street level
//   railing   every railing top ≥ 1.10 m over the walk it guards, and its foot on that walk (not sunk, not floating)
//   clear     the superstructure over the navigation channel clears the water by the kind's minimum and the asked clearance
//   supports  every cap beam stands on columns / a wall / a pile cap; piers in the water reach the bed, on land the ground;
//             every bearing sits between a cap and the superstructure
//   attached  hanger ends lie on the deck structure and the arch (≤ 5 cm); no part floats free of the others
//   ratios    arch rise L/7 … L/4.5; truss depth L/11 … L/6 (a pony truss ≥ 3 m); girder depth ≥ L/25 and ≥ 1.0 m
//   assembled the big named bridges put together (pylon piece + deck units at their `at`): every stay / hanger lower end on the
//             deck (≤ 5 cm), upper end on the tower / main cable; neighbouring units meet without a step; main-span clearance
//   node pipeline/atlas/bridge-check.mjs [--stress=60] [--verbose]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './lib.mjs';

const KIT = path.join(ROOT, 'channel', 'atlas', 'kit');
const { buildModel, hash32 } = await import(pathToFileURL(path.join(KIT, 'kit.mjs')).href);
const mod = await import(pathToFileURL(path.join(KIT, 'models', 'bridge_kit.mjs')).href);
const args = process.argv.slice(2), verbose = args.includes('--verbose');
const stressN = Number((args.find((a) => a.startsWith('--stress=')) || '').slice(9)) || 0;
const { MIN_CLEAR, NAMED, SIDE, systemLength, resolve } = mod;
const fit = (p) => (mod.meta.fit ? mod.meta.fit(p) : p);

// ---- geometry helpers
const bboxOf = (p) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const v of p.tris) for (let i = 0; i < 3; i++) { if (v[i] < lo[i]) lo[i] = v[i]; if (v[i] > hi[i]) hi[i] = v[i]; }
  return { lo, hi };
};
const near = (A, B, e) => A.lo.every((v, i) => v <= B.hi[i] + e) && A.hi.every((v, i) => v >= B.lo[i] - e);
function closest2(poly, x, z) {   // closest point of a convex polygon (x, z) and the plane height there
  const P = poly.map((q) => [q[0], q[2]]), n = P.length;
  let inside = true, best = { d: Infinity, x, z };
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], cr = ex * (z - a[1]) - ez * (x - a[0]);
    if (cr < -1e-9) inside = false;
    const l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l2)), cx = a[0] + ex * t, cz = a[1] + ez * t, d = Math.hypot(x - cx, z - cz);
    if (d < best.d) best = { d, x: cx, z: cz };
  }
  // winding may be either way: inside = all cross products of one sign
  let s = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += Math.sign((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])); }
  if (Math.abs(s) === n) { best = { d: 0, x, z }; inside = true; }
  void inside;
  // plane height at (best.x, best.z) from the fan triangle that holds it (or the nearest corner fit)
  for (let i = 1; i + 1 < n; i++) {
    const A = poly[0], Bq = poly[i], Cq = poly[i + 1];
    const det = (Bq[2] - Cq[2]) * (A[0] - Cq[0]) + (Cq[0] - Bq[0]) * (A[2] - Cq[2]);
    if (Math.abs(det) < 1e-12) continue;
    const l1 = ((Bq[2] - Cq[2]) * (best.x - Cq[0]) + (Cq[0] - Bq[0]) * (best.z - Cq[2])) / det, l2 = ((Cq[2] - A[2]) * (best.x - Cq[0]) + (A[0] - Cq[0]) * (best.z - Cq[2])) / det, l3 = 1 - l1 - l2;
    if (l1 > -1e-4 && l2 > -1e-4 && l3 > -1e-4) return { d: best.d, y: l1 * A[1] + l2 * Bq[1] + l3 * Cq[1] };
  }
  return { d: best.d, y: poly.reduce((q, v) => q + v[1], 0) / n };
}
function segDist(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2));
  return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t);
}
function triDist(p, a, b, c) {   // point to triangle (3-D)
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const ab = sub(b, a), ac = sub(c, a), n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], nl = Math.hypot(...n);
  if (nl > 1e-12) {
    const nn = n.map((v) => v / nl), d = dot(sub(p, a), nn), q = [p[0] - nn[0] * d, p[1] - nn[1] * d, p[2] - nn[2] * d];
    const v0 = ac, v1 = ab, v2 = sub(q, a), d00 = dot(v0, v0), d01 = dot(v0, v1), d02 = dot(v0, v2), d11 = dot(v1, v1), d12 = dot(v1, v2), inv = 1 / (d00 * d11 - d01 * d01);
    const u = (d11 * d02 - d01 * d12) * inv, v = (d00 * d12 - d01 * d02) * inv;
    if (u >= 0 && v >= 0 && u + v <= 1) return Math.abs(d);
  }
  return Math.min(segDist(p, a, b), segDist(p, b, c), segDist(p, c, a));
}
const meshDist = (p, part) => { let d = Infinity; for (let i = 0; i < part.tris.length; i += 3) d = Math.min(d, triDist(p, part.tris[i], part.tris[i + 1], part.tris[i + 2])); return d; };

function check(p0, tag, out) {
  const p = fit(p0), r = buildModel(mod, p, 0), bad = (m) => out.push(`${tag}: ${m}`);
  for (const e of new Set(r.errors)) bad(`kit error: ${e}`);
  const R0 = resolve(p), kind = R0.kind, ramp = kind === 'ramp', pylon = R0.isPylon, unit = R0.unit, bankY = R0.bankY, W = R0.W;
  const w2 = (pylon ? p.w : Math.min(p.w, kind === 'truss' ? 440 : 300)) / 2;
  const parts = r.parts.filter((q) => q.name !== 'site'), boxes = parts.map(bboxOf);
  const named = (re) => parts.map((q, i) => [q, boxes[i]]).filter(([q]) => re.test(q.name || ''));
  const walks = r.walks;
  // ---- walk: steps between walks of one name, grades, kerb, ends
  const byName = {};
  for (const wk of walks) (byName[wk.name] ||= []).push(wk);
  for (const [name, list] of Object.entries(byName)) {
    const at = new Map();
    for (const wk of list) for (const v of wk.pts) { const key = `${v[0].toFixed(2)},${v[2].toFixed(2)}`; if (!at.has(key)) at.set(key, []); at.get(key).push(v[1]); }
    let worst = 0, where = '';
    for (const [key, ys] of at) { const d = Math.max(...ys) - Math.min(...ys); if (d > worst) { worst = d; where = key; } }
    if (worst > 0.02) bad(`walk "${name}" has a ${(worst * 100).toFixed(0)} cm step at ${where}`);
    for (const wk of list) {
      if (wk.stair) { const run = Math.max(...wk.pts.map((v) => Math.hypot(v[0] - wk.pts[0][0], v[2] - wk.pts[0][2]))), dy = Math.max(...wk.pts.map((v) => v[1])) - Math.min(...wk.pts.map((v) => v[1])); if (dy / wk.stair > 0.19 || dy / wk.stair < 0.15) bad(`stair "${name}": riser ${(dy / wk.stair * 100).toFixed(1)} cm (15–19)`); void run; continue; }
      for (let i = 0; i < wk.pts.length; i++) {
        const a = wk.pts[i], b = wk.pts[(i + 1) % wk.pts.length], hd = Math.hypot(b[0] - a[0], b[2] - a[2]);
        if (hd > 0.3 && Math.abs(b[1] - a[1]) / hd > 0.06 + 1e-4) { bad(`walk "${name}" climbs ${(Math.abs(b[1] - a[1]) / hd * 100).toFixed(1)} % near x ${a[0].toFixed(1)} (max 6 %)`); break; }
      }
    }
  }
  const road = byName.road || [], roadAll = [...road, ...(byName.span_road || [])];
  if (!road.length && !pylon) bad('no road walk surface');
  const roadY = (x, list = road) => { for (const wk of list) { const xs = wk.pts.map((v) => v[0]); if (x >= Math.min(...xs) - 1e-6 && x <= Math.max(...xs) + 1e-6) return closest2(wk.pts, x, 0).y; } return null; };
  for (const side of ['walk_l', 'walk_r']) for (const wk of byName[side] || []) for (const v of wk.pts) {
    const ry = roadY(v[0]); if (ry != null && Math.abs(v[1] - ry - 0.13) > 0.005) { bad(`${side} is ${((v[1] - ry) * 100).toFixed(1)} cm over the road at x ${v[0].toFixed(1)} (the streets' kerb is 13 cm)`); break; }
  }
  const slopeAt = (x0, x1) => (roadY(x1) - roadY(x0)) / (x1 - x0);
  if (road.length && !unit) {
    if (Math.abs(slopeAt(-w2, -w2 + 0.5)) > 0.012 || Math.abs(slopeAt(w2 - 0.5, w2)) > 0.012) bad(`the deck does not meet its approach flat (end grades ${(slopeAt(-w2, -w2 + 0.5) * 100).toFixed(1)} / ${(slopeAt(w2 - 0.5, w2) * 100).toFixed(1)} %)`);
    if (ramp && Math.abs(roadY(-w2)) > 0.02) bad(`the ramp foot is ${roadY(-w2).toFixed(2)} m off the street`);
  }
  // ---- railings: ≥ 1.10 m over the walk they guard, foot on it
  for (const [q] of named(/\.top$/)) {
    if (!q.railBase) continue;
    for (const b of q.railBase) {
      let wy = -Infinity, dmin = Infinity;   // the walk under the foot (or the nearest one); ties → the higher
      const cs = walks.map((wk) => closest2(wk.pts, b[0], b[2]));
      for (const c of cs) dmin = Math.min(dmin, c.d);
      if (dmin <= 0.3) for (const c of cs) if (c.d <= dmin + 0.01) wy = Math.max(wy, c.y);
      if (wy === -Infinity) { bad(`railing ${q.name} at ${b.map((v) => v.toFixed(1)).join(',')} guards no walk (nearest ${dmin.toFixed(2)} m)`); break; }
      if (b[1] < wy - 0.01 || b[1] > wy + 0.02) { bad(`railing ${q.name} foot ${(b[1] - wy).toFixed(2)} m off the walk at x ${b[0].toFixed(1)}`); break; }
      if (b[1] + q.railH - wy < 1.10 - 0.005) { bad(`railing ${q.name} only ${(b[1] + q.railH - wy).toFixed(2)} m over the walk at x ${b[0].toFixed(1)} (min 1.10)`); break; }
    }
  }
  // ---- clearance over the navigation channel
  const ga = r.anchors.find((q) => q.name === 'gap_a'), gb = r.anchors.find((q) => q.name === 'gap_b');
  if (!ramp && ga && gb) {
    const ch = (gb.pos[0] - ga.pos[0]) / 4;
    let low = Infinity;
    for (const [q] of named(/^sup\./)) for (const v of q.tris) if (Math.abs(v[0]) <= ch && v[1] < low) low = v[1];
    const clear = low - W;
    if (clear < MIN_CLEAR[kind] - 0.01) bad(`clearance over the channel ${clear.toFixed(2)} m < the ${kind} minimum ${MIN_CLEAR[kind]}`);
    if (ga.clear != null && clear < ga.clear - 0.05) bad(`clearance over the channel ${clear.toFixed(2)} m < asked ${ga.clear}`);
  }
  // ---- supports
  const caps = named(/^sub\.cap$/), holders = named(/^sub\.(col|wall|pile)$/), piles = named(/^sub\.pile$/), sups = named(/^sup\./);
  const overlapXZ = (A, Bb) => A.lo[0] < Bb.hi[0] && A.hi[0] > Bb.lo[0] && A.lo[2] < Bb.hi[2] && A.hi[2] > Bb.lo[2];
  const seats = named(/^(sub\.cap|tower\.strut)$/);
  for (const [q, b] of caps) if (!holders.some(([, h]) => overlapXZ(b, h) && Math.abs(h.hi[1] - b.lo[1]) <= 0.03)) bad(`cap beam at x ${q.at[0]} stands on nothing (no column / wall / pile cap top at ${b.lo[1].toFixed(2)})`);
  for (const [q, b] of named(/^sub\.(col|wall)$/)) if (!piles.some(([, h]) => overlapXZ(b, h) && Math.abs(h.hi[1] - b.lo[1]) <= 0.03)) bad(`${q.name} at x ${q.at[0]} has no pile cap / footing under it`);
  const gapX = ga && gb ? gb.pos[0] : 0;
  for (const [q, b] of piles) {
    const wet = R0.land ? false : unit || pylon ? true : Math.abs(q.at[0]) < gapX - 0.5;
    if (wet && b.lo[1] > 0.02) bad(`pier at x ${q.at[0]} in the water stops ${b.lo[1].toFixed(2)} m over the bed`);
    if (R0.land && b.lo[1] > 0) bad(`pier at x ${q.at[0]} on land is not founded (bottom ${b.lo[1].toFixed(2)})`);
    else if (!wet && !R0.land && b.lo[1] > bankY - 0.5) bad(`pier at x ${q.at[0]} on the quay is not founded (bottom ${b.lo[1].toFixed(2)}, ground ${bankY})`);
    if (wet && b.hi[1] < W - 0.6 && !named(/^sub\.(wall|col)$/).some(([, h]) => overlapXZ(b, h))) bad(`pier at x ${q.at[0]} does not reach the water line`);
  }
  for (const [q, b] of named(/^sub\.bearing$/)) {
    if (!seats.some(([, c]) => overlapXZ(b, c) && Math.abs(c.hi[1] - b.lo[1]) <= 0.03)) bad(`bearing at ${q.at.join(',')} is not on a cap beam`);
    if (pylon) continue;   // the deck it carries is another piece: checked assembled
    const tops = [[q.at[0], b.hi[1], q.at[2]]];
    if (kind === 'lift' && p.state === 'raised') tops.push([q.at[0], b.hi[1] + mod.LIFT, q.at[2]]);   // the span is up off these bearings
    if (!tops.some((topC) => sups.some(([s, sb]) => near({ lo: topC, hi: topC }, sb, 0.06) && meshDist(topC, s) <= 0.06))) bad(`bearing at ${q.at.join(',')} carries nothing`);
  }
  // ---- attachments: hangers on the arch and the deck; nothing floating
  const targets = named(pylon ? /^cable$/ : /^sup\.(rib|tie|chord|chord_top|knuckle)$/);
  for (const [q] of named(/^hanger$/)) for (const e of pylon ? [q.ends.reduce((m, v) => (v[1] > m[1] ? v : m))] : q.ends) {
    const cand = targets.filter(([, b]) => near({ lo: e, hi: e }, b, 0.06));
    const d = Math.min(Infinity, ...cand.map(([t]) => meshDist(e, t)));
    if (!(d <= 0.05) && !cand.some(([, b]) => e.every((v, i) => v > b.lo[i] && v < b.hi[i]) && meshDist(e, cand[0][0]) < 2)) { bad(`hanger end ${e.map((v) => v.toFixed(2)).join(',')} is ${Number.isFinite(d) ? (d * 100).toFixed(0) + ' cm' : 'far'} from the arch / deck`); break; }
  }
  const towers = named(/^tower\.(mast|leg)$/);
  for (const [q] of named(/^stay$/)) {
    if (!q.ends) continue;
    const e = q.ends.reduce((m, v) => (v[1] > m[1] ? v : m)), cand = towers.filter(([, b]) => near({ lo: e, hi: e }, b, 0.06));
    const d = Math.min(Infinity, ...cand.map(([t]) => meshDist(e, t)));
    if (!(d <= 0.05)) { bad(`stay top ${e.map((v) => v.toFixed(2)).join(',')} is ${Number.isFinite(d) ? (d * 100).toFixed(0) + ' cm' : 'far'} from the tower`); break; }
  }
  const grounded = (b) => b.lo[1] <= (ramp ? 0.05 : bankY + 0.05);
  let floats = 0;
  for (let i = 0; i < parts.length && floats < 3; i++) {
    if (grounded(boxes[i])) continue;
    let ok = false;
    for (let j = 0; j < parts.length && !ok; j++) if (j !== i && near(boxes[i], boxes[j], 0.03)) ok = true;
    if (!ok) { floats++; bad(`${parts[i].name || parts[i].prim} at ${parts[i].at.join(',')} floats (touches nothing)`); }
  }
  // ---- ratios
  for (const [q] of named(/^sup\.rib$/)) {
    if (!q.spanL) continue;
    const ys = q.path.map((v) => v[1]), rise = Math.max(...ys) - Math.min(ys[0], ys[ys.length - 1]), f = q.spanL / rise;
    if (f < 4.5 || f > 7) bad(`arch rise L/${f.toFixed(1)} (L/4.5 … L/7)`);
  }
  for (const [q] of named(/^sup\.chord_top$/)) {
    if (!q.spanL) continue;
    const top = q.path.reduce((m, v) => (v[1] > m[1] ? v : m)), ry = roadY(top[0], roadAll), dep = top[1] - ry, f = q.spanL / dep;
    if (ry == null) { bad(`truss top at x ${top[0]} has no road under it`); continue; }
    if (dep >= 7.6 ? f < 6 || f > 11 : dep < 3) bad(`truss depth ${dep.toFixed(1)} m on a ${q.spanL.toFixed(0)} m span (L/${f.toFixed(1)})`);
  }
  for (const [q] of named(/^sup\.girder$/)) if (q.spanL && q.dg && (q.dg < 1.0 || q.dg < q.spanL / 25 - 0.01)) bad(`girder ${q.dg} m deep on a ${q.spanL.toFixed(0)} m span (≥ L/25)`);
  return r;
}

const cases = [];
const caseArg = args.find((a) => a.startsWith('--case='));   // one parameter set (JSON), e.g. what the engine asks for
if (caseArg) cases.push({ ...mod.meta.defaults, ...JSON.parse(caseArg.slice(7)), name: caseArg.slice(7) });
for (const s of mod.meta.samples) cases.push({ ...mod.meta.defaults, ...s });
const SIZES = { arch: [[150, 110], [90, 50], [260, 220]], girder: [[60, 30], [140, 100], [44, 18]], truss: [[120, 80], [260, 220]], ramp: [[60, 0], [140, 0]] };
for (const kind of Object.keys(SIZES)) for (const road of mod.meta.params.road.list) for (const [w, span] of SIZES[kind]) for (const stairs of [2, 4]) {
  cases.push({ ...mod.meta.defaults, kind, road, w, span, stairs, rise: kind === 'ramp' ? Math.min(6, w * 0.04) : 4, seed: hash32(`${kind}${road}${w}${stairs}`) % 1000, name: `${kind} ${road} ${w}/${span} stairs ${stairs}` });
}
for (let i = 0; i < stressN; i++) {
  const u = (j) => (hash32(`bridge:${i}:${j}`) % 100000) / 100000, P = mod.meta.params, kind = P.kind.list[Math.floor(u(0) * 4)];
  const w = 40 + Math.round(u(1) * 120) * 2, span = Math.min(w - 12, 16 + Math.round(u(2) * 100) * 2);
  cases.push({ ...mod.meta.defaults, kind, road: P.road.list[Math.floor(u(3) * 4)], w, span, depth: 1.5 + Math.round(u(4) * 9) / 2, bank: 1.2 + Math.round(u(5) * 9) / 5, clear: 3 + Math.round(u(6) * 14) / 2, rise: Math.min(1 + Math.round(u(7) * 14) / 2, w * 0.04), stairs: P.stairs.list[Math.floor(u(8) * 4)], city: ['ALD', 'IRV', 'SLT', 'BEL', 'KES', 'THW'][i % 6], seed: 500 + i, name: `stress ${i}` });
}
// big kinds and pieces at random: named bridges, pieces, unit positions, lift states
for (let i = 0; i < stressN; i++) {
  const u = (j) => (hash32(`big:${i}:${j}`) % 100000) / 100000, P = mod.meta.params, names = Object.keys(NAMED);
  const named = u(0) < 0.75 ? names[Math.floor(u(1) * names.length)] : '', piece = P.piece.list[Math.floor(u(2) * 3)];
  cases.push({ ...mod.meta.defaults, named, piece, kind: P.kind.list[4 + Math.floor(u(3) * 5)], road: P.road.list[Math.floor(u(4) * P.road.list.length)], w: 120 + Math.round(u(5) * 90) * 2,
    at: Math.round((u(6) - 0.5) * 1400), state: u(7) < 0.5 ? 'down' : 'raised', ground: u(8) < 0.5 ? 'water' : 'land', depth: 2 + Math.round(u(9) * 8) / 2, clear: 3 + Math.round(u(10) * 14) / 2, deck: u(11) < 0.5 ? 0 : Math.round(30 + u(12) * 240) / 10, grade: Math.round((u(13) - 0.5) * 120) / 1000, seed: 2000 + i, name: '' });
  cases[cases.length - 1].name = `big ${JSON.stringify({ ...cases[cases.length - 1], name: undefined })}`;
}

// ---- the named big bridges assembled: pylon piece + deck units (+ approach units), in one global frame
function assembled(named, out) {
  const N = NAMED[named], kind = N.kind, M = N.main, L = systemLength(kind, M), U = 240, bad = (m) => out.push(`assembled ${named}: ${m}`);
  const pyl = buildModel(mod, fit({ ...mod.meta.defaults, named, piece: 'pylon', w: Math.ceil(L), seed: 7 }), 0);
  for (const e of new Set(pyl.errors)) bad(`kit error (pylon): ${e}`);
  const units = [];
  const deckEnd = M / 2 + SIDE[kind] * M;
  for (let x0 = -deckEnd; x0 < deckEnd - 1; x0 += U) { const w = Math.min(U, deckEnd - x0), at = x0 + w / 2; units.push({ at, w, r: buildModel(mod, fit({ ...mod.meta.defaults, named, piece: 'deck', w, at, seed: 7 }), 0) }); }
  for (const sx of [-1, 1]) { const w = 2 * U * 0.55, at = sx * (deckEnd + w / 2); units.push({ at, w, approach: true, r: buildModel(mod, fit({ ...mod.meta.defaults, named, piece: 'approach', w, at, seed: 7 }), 0) }); }
  for (const un of units) for (const e of new Set(un.r.errors)) bad(`kit error (unit at ${un.at}): ${e}`);
  const unitAt = (g) => units.find((un) => !un.approach && g - un.at >= -un.w / 2 - 1e-6 && g - un.at < un.w / 2 - 1e-6);
  const deckRe = /^sup\.(edge|girder|chord|slab|anchor|clamp|road)$/;
  // stay / hanger lower ends on the deck of the unit under them
  let worst = 0, where = '';
  for (const q of pyl.parts.filter((pp) => (pp.name === 'stay' || pp.name === 'hanger') && pp.ends)) {
    const e = q.ends.reduce((m, v) => (v[1] < m[1] ? v : m)), un = unitAt(e[0]);
    if (!un) { bad(`${q.name} foot at x ${e[0]} has no deck unit under it`); continue; }
    const loc = [e[0] - un.at, e[1], e[2]], cand = un.r.parts.filter((pp) => deckRe.test(pp.name || '')).filter((pp) => near({ lo: loc, hi: loc }, bboxOf(pp), 0.06));
    const d = Math.min(Infinity, ...cand.map((pp) => meshDist(loc, pp)));
    if (d > worst) { worst = d; where = `${q.name} foot at ${e.map((v) => v.toFixed(1)).join(',')}`; }
  }
  if (worst > 0.05) bad(`${where} is ${Number.isFinite(worst) ? (worst * 100).toFixed(0) + ' cm' : 'far'} from the deck`);
  // neighbouring units (decks and approaches) meet without a step
  const ends = units.map((un) => ({ un, road: un.r.walks.filter((wk) => wk.name === 'road') })).sort((a, b) => a.un.at - b.un.at);
  const yAt = (list, x) => { for (const wk of list) { const xs = wk.pts.map((v) => v[0]); if (x >= Math.min(...xs) - 1e-6 && x <= Math.max(...xs) + 1e-6) return closest2(wk.pts, x, 0).y; } return null; };
  for (let i = 0; i + 1 < ends.length; i++) {
    const A = ends[i], B = ends[i + 1], gx = A.un.at + A.un.w / 2, ya = yAt(A.road, A.un.w / 2), yb = yAt(B.road, gx - B.un.at);
    if (Math.abs(gx - (B.un.at - B.un.w / 2)) > 0.01) bad(`units at ${A.un.at} and ${B.un.at} leave a gap`);
    else if (ya == null || yb == null || Math.abs(ya - yb) > 0.01) bad(`a ${ya == null || yb == null ? '?' : ((ya - yb) * 100).toFixed(0)} cm step between the units at ${A.un.at} and ${B.un.at}`);
  }
  // main-span clearance: the lowest deck part over the middle half of the main span
  let low = Infinity;
  for (const un of units.filter((q) => !q.approach)) for (const pp of un.r.parts) if (/^sup\./.test(pp.name || '')) for (const v of pp.tris) if (Math.abs(v[0] + un.at) <= M / 4 && v[1] < low) low = v[1];
  const clear = low - N.depth;
  if (clear < Math.max(MIN_CLEAR[kind], N.clear) - 0.05) bad(`main-span clearance ${clear.toFixed(1)} m < ${Math.max(MIN_CLEAR[kind], N.clear)}`);
  return { units: units.length, clear };
}

// a named lift sits mid-crossing: its deck meets the approach viaduct units on both sides without a step
function liftSeams(named, out) {
  const N = NAMED[named], w = 220, U = 264, road = (r) => r.walks.filter((wk) => wk.name === 'road');
  const yAt = (list, x) => { for (const wk of list) { const xs = wk.pts.map((v) => v[0]); if (x >= Math.min(...xs) - 1e-6 && x <= Math.max(...xs) + 1e-6) return closest2(wk.pts, x, 0).y; } return null; };
  const L = buildModel(mod, fit({ ...mod.meta.defaults, named, w, seed: 7 }), 0);
  for (const sx of [-1, 1]) {
    const at = sx * (w / 2 + U / 2), A = buildModel(mod, fit({ ...mod.meta.defaults, named, piece: 'approach', w: U, at, seed: 7 }), 0);
    const y1 = yAt(road(L), sx * w / 2), y2 = yAt(road(A), -sx * U / 2);
    if (y1 == null || y2 == null || Math.abs(y1 - y2) > 0.01) out.push(`assembled ${named}: a ${y1 == null || y2 == null ? '?' : ((y1 - y2) * 100).toFixed(0)} cm step between the lift piece and its approach at x ${sx * w / 2}`);
  }
}
const problems = [], asm = [];
liftSeams('east_channel', problems);
for (const nm of Object.keys(NAMED).filter((n) => NAMED[n].kind in SIDE)) asm.push(`${nm} ${JSON.stringify(assembled(nm, problems))}`);
if (verbose) console.log(asm.join('\n'));
for (const c of cases) { const n0 = problems.length; check(c, c.name || JSON.stringify(c), problems); if (verbose && problems.length === n0) console.log(`  ok  ${c.name}`); }
const uniq = [...new Set(problems)];
if (uniq.length) { console.log(`FAIL bridge-check — ${uniq.length} problems in ${cases.length} builds`); for (const q of uniq.slice(0, verbose ? 1e9 : 40)) console.log(`  - ${q}`); if (!verbose && uniq.length > 40) console.log(`  … ${uniq.length - 40} more`); process.exit(1); }
console.log(`OK   bridge-check — ${cases.length} builds + ${asm.length} assembled named bridges: walks join and climb ≤ 6 %, kerb 13 cm, railings ≥ 1.10 m, channel clearance, piers founded, bearings carry, hangers attached, nothing floats, ratios in range, stays / hangers on deck and tower, units meet flush`);
