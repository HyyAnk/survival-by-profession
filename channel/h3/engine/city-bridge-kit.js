/**
 * Bridges from the City Kit model `bridge_kit` (docs/bridges.md, step 4): city-ground asks this module to carry its water
 * crossings and the atlas's named bridges; it answers with model placements (drawn by city.js through its tiles and LODs),
 * the walk surfaces people and cars stand on, colliders, and the stretches where city-streets draws only the road.
 *
 *   const KB = createBridgeKit({ kit: { mod, buildModel }, heightAt, waterAt, hash })
 *   KB.claimRun(run)   → true when the kit carries this crossing (run.y is rewritten from the model's road surface)
 *   KB.placeNamed(nb, { reach, skip }) → the named bridge's pieces along its atlas line (+ graded ends and ramps to land)
 *   KB.walkAt(x, z, yHint?) → the walk surface height under (x, z) (the one nearest yHint, else the highest), or null
 *   KB.place · KB.colliders · KB.stretches · KB.spots · KB.stats
 *
 * Frames: a piece's model X runs along `dir` ([dx, dz], unit), model Z to its left; city.js rotates by `rot` degrees with
 * rotXZ(x, z, c, s) = [x c + z s, −x s + z c], so rot = atan2(−dz, dx). The model's y = 0 (the river bed / the ramp foot) is
 * world y0. A crossing's pieces are collinear and meet at their ends at the same road height (the gate checks the model).
 */

// atlas feature id → the model's named identity (docs/bridges.md §6)
export const NAMED_ID = { "F-baybridge": "bay", "F-eastchannel": "east_channel", "F-narrows": "narrows", "F-causeway": "causeway", "F-r1river": "greywater", "F-irvbridge": "ironvale" };
const ROAD = { lane: "lane", local: "local", drive: "drive", arterial: "arterial", freeway: "freeway" };
const KIT_ROADS = { lane: [6, 1.5], local: [7, 3.0], drive: [12, 3.0], arterial: [13, 3.5], freeway: [24, 3.5] };
const DEPTH = 3;          // m: the model's water depth for a city crossing (the bed is hidden under the water)
const GRADE = 0.045;      // graded viaduct units and the ramps to land
const RAMP_MAX = 10;      // m: the tallest single ramp (bridge_kit `rise`)
const CHAIN_UNIT_MAX = 240;   // m: max length of one unit in a graded-unit chain
const CHAIN_TURN_MAX = 0.28;  // rad (~16°): max bend at one joint before chamfering
const CHAIN_DEV_MAX = 2.2;    // m: polyline simplification tolerance along curved crossings

export function createBridgeKit({ kit, heightAt, waterAt, hash = (t) => 7, colliderReach = 3000 }) {
  const { mod, buildModel } = kit, fit = mod.meta.fit || ((p) => p), D0 = mod.meta.defaults || {};
  const place = [], colliders = [], stretches = [], spots = [], walks = [], wedges = {}, stats = { pieces: 0, runs: 0, chains: 0, named: 0, kinds: {} };
  const CELL = 25, grid = new Map(), halves = {};
  const cellKey = (i, j) => `${i},${j}`;

  // ---- one piece: build its far LOD once (walks + colliders are the same at every LOD), index its walks in the world
  const piece = (p0, at, dir, y0, tag) => commit(make(p0, at, dir, y0, tag));
  function make(p0, at, dir, y0, tag) {   // built, not yet placed (claimRun tries axes before it commits one)
    const p = fit({ ...D0, ...p0 }), r = buildModel(mod, p, 2);
    const rot = (Math.atan2(-dir[1], dir[0]) * 180) / Math.PI;
    const pc = { m: "bridge_kit", p, at: [+at[0].toFixed(3), +at[1].toFixed(3)], rot: +rot.toFixed(4), y0: +y0.toFixed(3), bridge: true, lot: `bridge:${tag}`, name: tag };
    // the road height along this piece's axis (model z = 0): from its own road walk quads
    const roads = r.walks.filter((wk) => /(^|_)road$/.test(wk.name) && !/^span_/.test(wk.name));
    pc.roadY = (x) => { for (const wk of roads) { const xs = wk.pts.map((v) => v[0]); if (x < Math.min(...xs) - 1e-6 || x > Math.max(...xs) + 1e-6) continue; const a = wk.pts.reduce((m, v) => (v[0] < m[0] ? v : m)), b = wk.pts.reduce((m, v) => (v[0] > m[0] ? v : m)); return y0 + a[1] + ((b[1] - a[1]) * (x - a[0])) / ((b[0] - a[0]) || 1); } return null; };
    pc.half = Math.max(3, Math.min(...roads.map((wk) => Math.max(...wk.pts.map((v) => Math.abs(v[2]))))));   // the carriageway half width
    pc.len = p.piece === "pylon" ? 0 : Math.min(p.w, p.kind === "truss" ? 440 : 300);
    pc.dir = dir; pc.y0w = y0; pc.r = r;
    return pc;
  }
  function addWalkQuad(name, pts, tag) {
    const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[2]);
    const w = { name, pts, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], tag };
    walks.push(w);
    for (let i = Math.floor(w.box[0] / CELL); i <= Math.floor(w.box[2] / CELL); i++) for (let j = Math.floor(w.box[1] / CELL); j <= Math.floor(w.box[3] / CELL); j++) {
      const k = cellKey(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(w);
    }
  }
  function pushTri(slot, A, B, C, nHint = null) {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
    const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * cx + cy * cy + cz * cz < 1e-12) return;
    const arr = (wedges[slot] ||= []);
    if (nHint && cx * nHint[0] + cy * nHint[1] + cz * nHint[2] < 0) arr.push(...A, ...C, ...B);
    else arr.push(...A, ...B, ...C);
  }
  function pushQuad(slot, A, B, C, D, nHint = null) {
    pushTri(slot, A, B, C, nHint);
    pushTri(slot, A, C, D, nHint);
  }
  /** Fill the expansion-joint wedge between unit 1 end (E1, d1, y1) and unit 2 start (E2, d2, y2). */
  function addWedge(E1, d1, y1, E2, d2, y2, road, dg = 2.2, tag = "wedge") {
    const [cw, sw] = KIT_ROADS[road] || KIT_ROADS.local, a = cw / 2;
    const bar = road === "arterial" || road === "freeway" ? 0.5 : 0;
    const inner = a + bar, B = a + bar + sw, BF = B + 0.25;
    const n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]];
    const Q1 = (z, dy) => [E1[0] + n1[0] * z, y1 + dy, E1[1] + n1[1] * z];
    const Q2 = (z, dy) => [E2[0] + n2[0] * z, y2 + dy, E2[1] + n2[1] * z];
    const spanBox = (slot, z0, z1, dy0, dy1) => {
      const A0 = Q1(z0, dy0), B0 = Q1(z1, dy0), C0 = Q2(z1, dy0), D0 = Q2(z0, dy0);
      const A1 = Q1(z0, dy1), B1 = Q1(z1, dy1), C1 = Q2(z1, dy1), D1 = Q2(z0, dy1);
      pushQuad(slot, A1, B1, C1, D1, [0, 1, 0]);
      pushQuad(slot, A0, D0, C0, B0, [0, -1, 0]);
      pushQuad(slot, A0, A1, D1, D0, [-n1[0], 0, -n1[1]]);
      pushQuad(slot, B0, C0, C1, B1, [n1[0], 0, n1[1]]);
    };
    addWalkQuad("road", [Q1(-a, 0), Q1(a, 0), Q2(a, 0), Q2(-a, 0)], tag);
    addWalkQuad("walk_l", [Q1(-BF, 0.13), Q1(-inner, 0.13), Q2(-inner, 0.13), Q2(-BF, 0.13)], tag);
    addWalkQuad("walk_r", [Q1(inner, 0.13), Q1(BF, 0.13), Q2(BF, 0.13), Q2(inner, 0.13)], tag);
    spanBox("asphalt", -a, a, -0.08, 0);
    spanBox("concrete", -B, B, -0.33, -0.08);
    if (dg > 0.5) {
      const bt = Math.max(2, B - 2.2), bb = Math.max(1.5, bt - dg * 0.45);
      const A0 = Q1(-bb, -0.33 - dg), B0 = Q1(bb, -0.33 - dg), C0 = Q2(bb, -0.33 - dg), D0 = Q2(-bb, -0.33 - dg);
      const A1 = Q1(-bt, -0.33), B1 = Q1(bt, -0.33), C1 = Q2(bt, -0.33), D1 = Q2(-bt, -0.33);
      pushQuad("concrete", A0, D0, C0, B0, [0, -1, 0]);
      pushQuad("concrete", A0, A1, D1, D0, [-n1[0], 0, -n1[1]]);
      pushQuad("concrete", B0, C0, C1, B1, [n1[0], 0, n1[1]]);
    }
    if (road === "freeway") spanBox("concrete", -0.25, 0.25, 0, 0.85);
    for (const s of [-1, 1]) {
      const zIn = s < 0 ? -inner : inner, zB = s < 0 ? -B : B, zF = s < 0 ? -BF : BF;
      const [zLo, zHi] = zIn < zB ? [zIn, zB] : [zB, zIn];
      const [fLo, fHi] = zB < zF ? [zB, zF] : [zF, zB];
      spanBox("sidewalk", zLo, zHi, -0.08, 0.13);
      spanBox("concrete", fLo, fHi, -0.33, 0.13);
      if (bar === 0) {
        const [k0, k1] = s < 0 ? [-(a + 0.25), -a] : [a, a + 0.25];
        spanBox("concrete", k0, k1, -0.08, 0.13);
      } else {
        const [b0, b1] = s < 0 ? [-(a + 0.5), -a] : [a, a + 0.5];
        spanBox("concrete", b0, b1, -0.08, 0.8);
      }
      // Railing top & low bar across the wedge + collider
      const rz = s * B;
      spanBox("metal_dark", rz - 0.035, rz + 0.035, 1.195, 1.265);
      spanBox("metal_dark", rz - 0.025, rz + 0.025, 0.225, 0.275);
      const p1 = Q1(rz, 0.13), p2 = Q2(rz, 0.13), rLen = Math.hypot(p2[0] - p1[0], p2[2] - p1[2]);
      if (rLen > 0.2 && Math.hypot((p1[0] + p2[0]) / 2, (p1[2] + p2[2]) / 2) <= colliderReach) {
        const rRot = Math.atan2(-(p2[2] - p1[2]), p2[0] - p1[0]);
        colliders.push({ id: `bridge:${tag}:rail:${s > 0 ? "r" : "l"}:${colliders.length}`, model: "bridge_kit", kind: "railing", center: [+((p1[0] + p2[0]) / 2).toFixed(2), +((p1[2] + p2[2]) / 2).toFixed(2)], half: [rLen / 2, 0.15], rot: rRot, h: 1.15, y0: +Math.min(p1[1], p2[1]).toFixed(2) });
      }
    }
  }
  function commit(pc) {
    const { r, p, dir } = pc, at = pc.at, y0 = pc.y0, rot = pc.rot, tag = pc.name;
    const W = (x, z) => [at[0] + x * dir[0] - z * dir[1], at[1] + x * dir[1] + z * dir[0]];   // model (x, z) → world (x, z)
    delete pc.r; place.push(pc); stats.pieces++; const kk = p.named ? `${p.named}` : p.kind; stats.kinds[kk] = (stats.kinds[kk] || 0) + 1;
    for (const wk of r.walks) addWalkQuad(wk.name, wk.pts.map((v) => { const [x, z] = W(v[0], v[2]); return [x, v[1] + y0, z]; }), tag);
    const far = Math.hypot(at[0], at[1]) - (pc.len || p.w) / 2 > colliderReach;   // nobody walks or films kilometres out: no colliders there
    if (!far) for (const c of r.colliders || []) {   // city.js collider: { center [x, z], half [hx, hz], rot (rad), h, y0 }
      const [cx, cz] = W(c.center[0], c.center[2]);
      colliders.push({ id: `bridge:${tag}:${colliders.length}`, model: "bridge_kit", kind: c.kind || "solid", center: [+cx.toFixed(2), +cz.toFixed(2)], half: [c.size[0] / 2, c.size[2] / 2], rot: ((rot + (c.rotY || 0)) * Math.PI) / 180, h: c.size[1], y0: +(y0 + c.center[1] - c.size[1] / 2).toFixed(2) });
    }
    return pc;
  }

  // ---- walk surface height under (x, z)
  const inTri = (x, z, A, B, C) => {
    const det = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (Math.abs(det) < 1e-9) return null;
    const l1 = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / det, l2 = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / det, l3 = 1 - l1 - l2;
    const e = -2e-3;   // forgiving edges (a few cm on a deck quad): a point exactly on the kerb line (v = ±half) or a walk's end still reads the walk
    return l1 >= e && l2 >= e && l3 >= e ? l1 * A[1] + l2 * B[1] + l3 * C[1] : null;
  };
  function walkAt(x, z, yHint = null) {
    const list = grid.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL))); if (!list) return null;
    let best = null;
    for (const w of list) {
      if (x < w.box[0] - 0.05 || x > w.box[2] + 0.05 || z < w.box[1] - 0.05 || z > w.box[3] + 0.05) continue;
      const P = w.pts, y = inTri(x, z, P[0], P[1], P[2]) ?? inTri(x, z, P[0], P[2], P[3]);
      if (y == null) continue;
      if (best == null || (yHint == null ? y > best : Math.abs(y - yHint) < Math.abs(best - yHint))) best = y;
    }
    return best;
  }

  // ---- a ramp from the land up to a deck end: `top` = the deck end (world x, z, y), `dir` points from the ramp toward the deck
  function ramp(top, dir, road, seed, tag, build = piece) {
    // the foot: walk back until the land is within RAMP_MAX of the deck end (and the grade fits)
    let rise = 0, L = 0, foot = null;
    for (let n = 0; n < 4; n++) {
      L = Math.max(40, Math.ceil((Math.min(RAMP_MAX, rise || top[1] - heightAt(top[0], top[2])) / 0.05 + 22) / 2) * 2);
      foot = [top[0] - dir[0] * L, top[2] - dir[1] * L];
      rise = top[1] - heightAt(foot[0], foot[1]);
    }
    if (!(rise > 1.0)) return null;
    if (rise > RAMP_MAX + 0.01) return null;   // too tall for one ramp: the caller grades the deck down first
    const y0 = top[1] - rise, c = [top[0] - (dir[0] * L) / 2, top[2] - (dir[1] * L) / 2];
    return build({ kind: "ramp", road, w: L, rise: +rise.toFixed(2), seed }, c, dir, y0, tag);
  }

  // ---- graded viaduct units from a deck end down to where a ramp can take over (deck end − land ≤ RAMP_MAX), on `dir`
  function gradeDown(end, dir, road, lvl, seed, tag) {
    const out = []; let p = [end[0], end[1], end[2]];
    for (let n = 0; n < 12; n++) {
      const land = heightAt(p[0], p[2]), wet = waterAt(p[0], p[2]), floor = wet ? wet.level : land;
      if (p[1] - Math.max(land, floor) <= RAMP_MAX - 0.5) break;
      const U = 120, mid = [p[0] + (dir[0] * U) / 2, p[2] + (dir[1] * U) / 2], yMid = p[1] - (GRADE * U) / 2;
      const w2 = waterAt(...mid), onLand = !w2 || heightAt(...mid) > w2.level + 0.3;
      const y0 = onLand ? Math.min(heightAt(...mid), heightAt(p[0], p[2]), heightAt(mid[0] + (dir[0] * U) / 2, mid[1] + (dir[1] * U) / 2)) - 0.2 : (w2?.level ?? lvl) - DEPTH;
      // the unit's +X points along dir: its grade is negative (it descends away from the bridge)
      out.push(piece({ kind: "viaduct", road, w: U, deck: +(yMid - y0).toFixed(3), grade: -GRADE, ground: onLand ? "land" : "water", depth: DEPTH, seed: seed + n }, mid, dir, y0, `${tag}:g${n}`));
      p = [p[0] + dir[0] * U, p[1] - GRADE * U, p[2] + dir[1] * U];
    }
    return { end: p, units: out };
  }

  // ---- polyline helpers for graded-unit chains ----
  function simplifyPoly(pts, tol) {
    if (pts.length < 3) return pts.slice();
    const segDist = (p, a, b) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2));
      return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
    };
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      let mi = -1, md = tol;
      for (let i = a + 1; i < b; i++) { const d = segDist(pts[i], pts[a], pts[b]); if (d > md) { md = d; mi = i; } }
      if (mi >= 0) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }
  function subdivideChain(pts, maxLen, minLen, maxTurn) {
    let cur = simplifyPoly(pts, CHAIN_DEV_MAX);
    // Drop micro-segments that would squeeze adjacent joints
    for (let pass = 0; pass < 3; pass++) {
      const next = [cur[0]];
      for (let i = 1; i < cur.length - 1; i++) {
        if (Math.hypot(cur[i][0] - next[next.length - 1][0], cur[i][1] - next[next.length - 1][1]) >= minLen) next.push(cur[i]);
      }
      if (Math.hypot(cur.at(-1)[0] - next.at(-1)[0], cur.at(-1)[1] - next.at(-1)[1]) < minLen && next.length > 1) next.pop();
      next.push(cur.at(-1));
      cur = next;
    }
    // Chamfer sharp corners so joint miter angles stay modest
    const cham = [cur[0]];
    for (let i = 1; i < cur.length - 1; i++) {
      const a = cham.at(-1), b = cur[i], c = cur[i + 1];
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const d1 = [(b[0] - a[0]) / (l1 || 1), (b[1] - a[1]) / (l1 || 1)], d2 = [(c[0] - b[0]) / (l2 || 1), (c[1] - b[1]) / (l2 || 1)];
      const ang = Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1])));
      if (ang > maxTurn && l1 > minLen * 1.6 && l2 > minLen * 1.6) {
        const cut = Math.min(26, l1 * 0.3, l2 * 0.3);
        cham.push([b[0] - d1[0] * cut, b[1] - d1[1] * cut], [b[0] + d2[0] * cut, b[1] + d2[1] * cut]);
      } else cham.push(b);
    }
    cham.push(cur.at(-1));
    // Subdivide any chord > maxLen
    const out = [cham[0]];
    for (let i = 0; i < cham.length - 1; i++) {
      const a = cham[i], b = cham[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.ceil(l / maxLen));
      for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    return out;
  }

  // ---- a city road crossing (city-ground `runs`): straight single bridge when ≤ 400 m & dev ≤ 30 m, else a graded-unit chain ----
  function claimChain(run, arc, atArc, { tieA = null, tieB = null } = {}) {
    const no = (why) => { run.kitWhy = why; return false; };
    const { S, i, j, r } = run, road = ROAD[r.cls] || "local", seed = hash(r.id) % 1000, lvl = run.lvl;
    const [cw, sw] = KIT_ROADS[road] || KIT_ROADS.local;
    const bar = road === "arterial" || road === "freeway" ? 0.5 : 0;
    const BF = cw / 2 + bar + sw + 0.25;
    const arc0 = tieA != null ? 0 : Math.max(0, arc[i] - 55);
    const arc1 = tieB != null ? arc.at(-1) : Math.min(arc.at(-1), arc[j] + 55);
    if (arc1 - arc0 < 24) return no("short chain");
    const dense = [];
    for (let s = arc0; s < arc1; s += 10) dense.push(atArc(s));
    dense.push(atArc(arc1));
    const P = subdivideChain(dense, CHAIN_UNIT_MAX, 36, CHAIN_TURN_MAX);
    if (P.length < 2) return no("short chain");

    const K = P.length - 1;
    const segDir = [], segLen = [];
    for (let k = 0; k < K; k++) {
      const dx = P[k + 1][0] - P[k][0], dz = P[k + 1][1] - P[k][1], l = Math.hypot(dx, dz) || 1;
      segDir.push([dx / l, dz / l]); segLen.push(l);
    }
    const pull = new Array(P.length).fill(0);
    for (let k = 1; k < K; k++) {
      const d1 = segDir[k - 1], d2 = segDir[k];
      const dot = Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1]));
      const ang = Math.acos(dot);
      if (ang > 0.008) pull[k] = Math.min(segLen[k - 1] * 0.22, segLen[k] * 0.22, (BF + 0.18) * Math.tan(Math.min(0.45, ang / 2)));
    }

    // Target road heights at each chain vertex
    const clear = road === "freeway" ? 12 : run.span > 400 ? 9 : 6.5;
    const wetVert = P.map((q, k) => {
      const w = waterAt(q[0], q[1]);
      if (w && heightAt(q[0], q[1]) < w.level + 0.3) return true;
      if (k > 0) { const m = [(P[k - 1][0] + q[0]) / 2, (P[k - 1][1] + q[1]) / 2]; const wm = waterAt(...m); if (wm && heightAt(...m) < wm.level + 0.3) return true; }
      if (k < K) { const m = [(P[k + 1][0] + q[0]) / 2, (P[k + 1][1] + q[1]) / 2]; const wm = waterAt(...m); if (wm && heightAt(...m) < wm.level + 0.3) return true; }
      return false;
    });
    const minReq = P.map((q, k) => {
      const land = heightAt(q[0], q[1]), w = waterAt(q[0], q[1]);
      const baseWet = w ? w.level : lvl;
      return wetVert[k] ? Math.max(baseWet + clear, land + 2.8) : Math.max(land + 0.3, (k === 0 && tieA != null ? tieA : k === K && tieB != null ? tieB : 0));
    });
    const yV = minReq.slice();
    if (tieA != null) yV[0] = tieA;
    if (tieB != null) yV[K] = tieB;
    // Smooth crest and keep grades within GRADE (4.5%)
    for (let iter = 0; iter < 6; iter++) {
      for (let k = 1; k <= K; k++) {
        const maxD = GRADE * segLen[k - 1];
        if (yV[k] < yV[k - 1] - maxD && !(k === K && tieB != null)) yV[k] = yV[k - 1] - maxD;
        if (yV[k - 1] < yV[k] - maxD && !(k - 1 === 0 && tieA != null)) yV[k - 1] = yV[k] - maxD;
      }
      for (let k = 0; k <= K; k++) if (wetVert[k] || (k === 0 && tieA != null) || (k === K && tieB != null)) yV[k] = Math.max(yV[k], minReq[k]);
    }

    const units = [], tagBase = `${r.id}:ch:${Math.round(P[Math.floor(K / 2)][0])},${Math.round(P[Math.floor(K / 2)][1])}`;
    for (let k = 0; k < K; k++) {
      const d = segDir[k], L = segLen[k] - pull[k] - pull[k + 1];
      if (L < 16) return no("short chain unit");
      const A = [P[k][0] + d[0] * pull[k], P[k][1] + d[1] * pull[k]];
      const B = [P[k + 1][0] - d[0] * pull[k + 1], P[k + 1][1] - d[1] * pull[k + 1]];
      const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      const gr = Math.max(-GRADE, Math.min(GRADE, (yV[k + 1] - yV[k]) / segLen[k]));
      const yA = yV[k] + gr * pull[k], yB = yV[k + 1] - gr * pull[k + 1], yMid = (yA + yB) / 2;
      const wM = waterAt(mid[0], mid[1]), onLand = !wM || heightAt(mid[0], mid[1]) > wM.level + 0.3;
      const y0 = onLand ? Math.min(heightAt(A[0], A[1]), heightAt(mid[0], mid[1]), heightAt(B[0], B[1])) - 0.2 : (wM?.level ?? lvl) - DEPTH;
      const pc = make({ kind: "viaduct", road, w: +L.toFixed(2), deck: +(yMid - y0).toFixed(3), grade: +gr.toFixed(5), ground: onLand ? "land" : "water", depth: DEPTH, seed: seed + k }, mid, d, y0, `${tagBase}:u${k}`);
      units.push({ pc, A, B, d, yA, yB, k });
    }
    for (const u of units) commit(u.pc);
    for (let k = 1; k < K; k++) {
      const u1 = units[k - 1], u2 = units[k];
      if (pull[k] > 0.02) addWedge(u1.B, u1.d, u1.yB, u2.A, u2.d, u2.yA, road, 2.2, `${tagBase}:w${k}`);
    }

    // End grade-downs + ramps along the land approach (skip if tied directly to another deck)
    const chainLine = [...P];
    const endPieces = units.map((u) => u.pc);
    for (const [isStart, tied, endPt, endY, endDir] of [
      [true, tieA != null, P[0], yV[0], [-segDir[0][0], -segDir[0][1]]],
      [false, tieB != null, P[K], yV[K], segDir[K - 1]],
    ]) {
      if (tied) continue;
      let curPt = [endPt[0], endY, endPt[1]];
      let dOut = endDir;
      const landStart = heightAt(curPt[0], curPt[2]);
      if (curPt[1] - landStart > RAMP_MAX - 0.5) {
        const g = gradeDown(curPt, dOut, road, lvl, seed + (isStart ? 30 : 70), `${tagBase}:${isStart ? "gA" : "gB"}`);
        for (const gp of g.units) {
          endPieces.push(gp);
          const gEnd = [gp.at[0] + gp.dir[0] * (gp.len / 2), gp.at[1] + gp.dir[1] * (gp.len / 2)];
          if (isStart) chainLine.unshift(gEnd); else chainLine.push(gEnd);
        }
        curPt = g.end;
      }
      const rp = ramp(curPt, [-dOut[0], -dOut[1]], road, seed + (isStart ? 11 : 13), `${tagBase}:ramp${isStart ? "A" : "B"}`, make);
      if (rp) {
        commit(rp); endPieces.push(rp);
        const foot = [curPt[0] + dOut[0] * rp.len, curPt[2] + dOut[1] * rp.len];
        if (isStart) chainLine.unshift(foot); else chainLine.push(foot);
      }
    }

    const k0 = S.findIndex((_, k) => arc[k] >= arc0 - 0.5);
    const k1 = S.length - 1 - [...S].reverse().findIndex((_, kr) => arc[S.length - 1 - kr] <= arc1 + 0.5);
    for (let k = Math.max(0, k0); k <= Math.max(0, k1); k++) run.y[k] = walkAt(S[k][0], S[k][1]);
    const mainHalf = units[0].pc.half;
    const midUnit = units[Math.floor(units.length / 2)];
    stretches.push({ road: r.id, from: chainLine[0], to: chainLine.at(-1), line: chainLine, t0: +arc0.toFixed(2), t1: +arc1.toFixed(2), half: mainHalf, dev: 0, surfaceAt: (x, z) => walkAt(x, z) });
    spots.push({ name: r.name || r.id, kind: "viaduct", at: midUnit.pc.at, y: midUnit.pc.roadY(0), t: midUnit.d, len: Math.round(run.span), kit: true, half: mainHalf, deck: Math.round(arc1 - arc0) });
    run.kit = { lo: chainLine[0], hi: chainLine.at(-1), k0: Math.max(0, k0), k1: Math.max(0, k1), pieces: endPieces.length, kind: "viaduct", chain: true };
    stats.runs++;
    stats.chains++;
    return true;
  }

  function claimRun(run) {
    const no = (why) => { run.kitWhy = why; return false; };
    if (run.nb) return no("named");   // a road on a named bridge: carried by placeNamed
    const { S, i, j, r } = run;
    const tieA = i <= 0 ? walkAt(S[0][0], S[0][1]) : null;
    const tieB = j >= S.length - 1 ? walkAt(S[S.length - 1][0], S[S.length - 1][1]) : null;
    if ((i <= 0 && tieA == null) || (j >= S.length - 1 && tieB == null)) return no("dead end");   // the road ends in the water (a dead end at a quay): not a crossing
    const arc = [0]; for (let k = 1; k < S.length; k++) arc.push(arc[k - 1] + Math.hypot(S[k][0] - S[k - 1][0], S[k][1] - S[k - 1][1]));
    const atArc = (t) => { t = Math.max(0, Math.min(arc[arc.length - 1], t)); let k = 1; while (k < arc.length - 1 && arc[k] < t) k++; const u = (t - arc[k - 1]) / ((arc[k] - arc[k - 1]) || 1); return [S[k - 1][0] + (S[k][0] - S[k - 1][0]) * u, S[k - 1][1] + (S[k][1] - S[k - 1][1]) * u]; };
    if (tieA != null || tieB != null || run.span > 400) return claimChain(run, arc, atArc, { tieA, tieB });
    const road = ROAD[r.cls] || "local", seed = hash(r.id) % 1000, lvl = run.lvl;
    let mA = 40, mB = 40, best = null;
    for (let it = 0; it < 4; it++) {
      const QA = atArc(arc[i] - mA), QB = atArc(arc[j] + mB), L = Math.hypot(QB[0] - QA[0], QB[1] - QA[1]);
      if (L < 8) return no("short");
      const dir = [(QB[0] - QA[0]) / L, (QB[1] - QA[1]) / L];
      // the wet stretch along the axis
      let t0 = null, t1 = null;
      for (let t = 0; t <= L; t += 2) { const x = QA[0] + dir[0] * t, z = QA[1] + dir[1] * t, w = waterAt(x, z); if (w && heightAt(x, z) < w.level - 0.2) { if (t0 == null) t0 = t; t1 = t; } }
      if (t0 == null) return no("no water on the axis");
      const span = t1 - t0 + 6;
      if (span > 400) return claimChain(run, arc, atArc);
      const kind = span <= 40 ? "girder" : span <= 200 ? (run.kind === "truss" || run.kind === "arch" ? run.kind : seed % 3 ? "arch" : "truss") : "truss";
      const w = kind === "girder" ? Math.ceil(span + 24) : Math.min(kind === "truss" ? 440 : 300, Math.ceil(span + 40));
      const sh = (t) => heightAt(QA[0] + dir[0] * t, QA[1] + dir[1] * t);
      const bank = Math.max(1.2, Math.min(3, (sh(Math.max(0, t0 - 8)) + sh(Math.min(L, t1 + 8))) / 2 - lvl));
      const tc = (t0 + t1) / 2, c = [QA[0] + dir[0] * tc, QA[1] + dir[1] * tc], y0 = lvl - DEPTH, tag = `${r.id}:${Math.round(c[0])},${Math.round(c[1])}`;
      const main = make({ kind, road, w, span: +span.toFixed(1), depth: DEPTH, bank: +bank.toFixed(2), clear: kind === "girder" ? 6 : 7, stairs: 2, seed }, c, dir, y0, tag);
      const pieces = [main], half = main.len / 2;
      let lo = tc - half, hi = tc + half;
      for (const sx of [-1, 1]) {
        const yEnd = main.roadY(sx * half); if (yEnd == null) continue;
        const e = [c[0] + dir[0] * sx * half, yEnd, c[1] + dir[1] * sx * half];
        const rp = ramp(e, [-sx * dir[0], -sx * dir[1]], road, seed + 11 + sx, `${tag}:ramp${sx > 0 ? "B" : "A"}`, make);
        if (rp) { pieces.push(rp); if (sx < 0) lo -= rp.len; else hi += rp.len; }
      }
      best = { QA, dir, L, pieces, lo, hi, kind, span, c, main };
      if (Math.abs(lo) < 1.5 && Math.abs(hi - L) < 1.5) break;
      mA -= lo; mB += hi - L;   // move the axis ends onto the road line at the structure's ends
      if (mA < 0 || mB < 0) return claimChain(run, arc, atArc);
    }
    const { QA, dir, pieces, lo, hi, kind, span, c, main } = best;
    const from = [QA[0] + dir[0] * lo, QA[1] + dir[1] * lo], to = [QA[0] + dir[0] * hi, QA[1] + dir[1] * hi];
    // the road line must stay near the axis (a bend of a few degrees): else switch to a graded-unit chain
    const k0 = S.findIndex((_, k) => arc[k] >= arc[i] - mA - 0.5), k1 = S.length - 1 - [...S].reverse().findIndex((_, kr) => arc[S.length - 1 - kr] <= arc[j] + mB + 0.5);
    let dev = 0; for (let k = k0; k <= k1; k++) dev = Math.max(dev, Math.abs((S[k][0] - QA[0]) * dir[1] - (S[k][1] - QA[1]) * dir[0]));
    if (dev > 30) return claimChain(run, arc, atArc);
    for (const pc of pieces) commit(pc);
    // the road's own stations inside the stretch: the axis road height where the station is on the carriageway, else none
    for (let k = k0; k <= k1; k++) {
      const dx = S[k][0] - QA[0], dz = S[k][1] - QA[1], t = dx * dir[0] + dz * dir[1], off = Math.abs(dx * dir[1] - dz * dir[0]);
      const pc = pieces.find((p) => Math.abs((p.at[0] - QA[0]) * dir[0] + (p.at[1] - QA[1]) * dir[1] - t) <= p.len / 2 + 0.01);
      const lx = pc ? (pc.dir[0] * dir[0] + pc.dir[1] * dir[1] > 0 ? 1 : -1) * (t - ((pc.at[0] - QA[0]) * dir[0] + (pc.at[1] - QA[1]) * dir[1])) : 0;
      run.y[k] = pc && off <= pc.half ? pc.roadY(Math.max(-pc.len / 2, Math.min(pc.len / 2, lx))) : null;
    }
    const tA = arc[k0], tB = arc[k1];
    stretches.push({ road: r.id, from, to, line: [from, to], t0: +tA.toFixed(2), t1: +tB.toFixed(2), half: main.half, dev: +dev.toFixed(1), surfaceAt: (x, z) => walkAt(x, z) });
    spots.push({ name: r.name || r.id, kind, at: c, y: main.roadY(0), t: dir, len: Math.round(span), kit: true, half: main.half, deck: main.len });
    run.kit = { lo: from, hi: to, k0, k1, pieces: pieces.length, kind };
    stats.runs++;
    return true;
  }

  // ---- a named atlas bridge: its pieces along the atlas line, main span centred on the water; ends graded to the land
  function placeNamed(nb, { reach = Infinity, near = () => true } = {}) {
    const key = NAMED_ID[nb.id], N = key && mod.NAMED?.[key];
    if (!N) return null;
    const st = nb.st, s0 = st[0], s1 = st[st.length - 1], L = Math.hypot(s1.x - s0.x, s1.z - s0.z) || 1;
    const dir = [(s1.x - s0.x) / L, (s1.z - s0.z) / L], sMid = (nb.sA + nb.sB) / 2;
    const P = (x) => [s0.x + dir[0] * (sMid + x), s0.z + dir[1] * (sMid + x)];
    const y0 = nb.lvl - N.depth, road = N.road, seed = hash(nb.id) % 1000, put = [];
    const inReach = (x, w) => { const q = P(x); return Math.hypot(q[0], q[1]) - w / 2 < reach; };
    const add = (p, x, w, tag) => { if (inReach(x, w)) put.push(piece({ named: key, seed, ...p }, P(x), dir, y0, `${key}:${tag}`)); };
    const xA = (nb.approachStart ?? nb.sA) - sMid, xB = nb.sB - sMid;   // the wet ends on the global x
    let core = 0;
    if (N.kind === "cable" || N.kind === "suspension") {
      const M = N.main, end = M / 2 + mod.SIDE[N.kind] * M;
      if (inReach(0, mod.systemLength(N.kind, M))) put.push(piece({ named: key, piece: "pylon", w: Math.ceil(mod.systemLength(N.kind, M)), seed }, P(0), dir, y0, `${key}:pylon`));
      for (let x0 = -end; x0 < end - 1; x0 += 240) { const w = Math.min(240, end - x0); add({ piece: "deck", w, at: x0 + w / 2 }, x0 + w / 2, w, `deck${Math.round(x0)}`); }
      core = end;
    } else if (N.kind === "lift") { add({ w: 220 }, 0, 220, "lift"); core = 110; }
    else if (N.kind === "truss") { add({ w: 440 }, 0, 440, "truss"); core = 220; }
    else if (N.kind === "viaduct") { add({ piece: "deck", w: 240, at: 0 }, 0, 240, "main"); core = 120; }
    // approach units (a causeway: causeway units) out to the wet ends, ≤ 264 m each
    const unitOf = N.kind === "causeway" ? "deck" : "approach";
    for (const sx of [-1, 1]) {
      const xEnd = sx > 0 ? xB : xA;
      for (let x = core; x < Math.abs(xEnd) - 1; ) {
        const w = Math.max(40, Math.min(264, Math.abs(xEnd) - x)), at = sx * (x + w / 2);
        add({ piece: unitOf, w, at }, at, w, `${unitOf}${Math.round(at)}`);
        x += w;
      }
    }
    // the ends: graded units down to a ramp onto the land (only where the end is within reach and on land)
    if (put.length) for (const sx of [-1, 1]) {
      if (sx < 0 && nb.approachStart != null) continue; // a curved chain takes this end to shore
      const ends = put.filter((pc) => pc.len).map((pc) => ({ pc, e: ((pc.at[0] - s0.x) * dir[0] + (pc.at[1] - s0.z) * dir[1]) - sMid + (sx * pc.len) / 2 }));
      const last = ends.sort((u, v) => sx * (v.e - u.e))[0]; if (!last) continue;
      const lx = ((last.pc.at[0] - s0.x) * dir[0] + (last.pc.at[1] - s0.z) * dir[1]) - sMid, yEnd = last.pc.roadY((sx * last.pc.len) / 2);
      if (yEnd == null) continue;
      const q = P(lx + (sx * last.pc.len) / 2), d2 = [sx * dir[0], sx * dir[1]];
      if (!inReach(lx + sx * (last.pc.len / 2 + 200), 0) || !near(q[0], q[1])) continue;
      const g = gradeDown([q[0], yEnd, q[1]], d2, road, nb.lvl, seed + 50 + sx, `${key}:end${sx > 0 ? "B" : "A"}`);
      ramp(g.end, [-d2[0], -d2[1]], road, seed + 60 + sx, `${key}:ramp${sx > 0 ? "B" : "A"}`);
    }
    if (!put.length) return null;
    // the road height on the atlas line at s (the city roads that run onto the bridge meet it there)
    const along = (pc) => (pc.at[0] - s0.x) * dir[0] + (pc.at[1] - s0.z) * dir[1] - sMid;
    const decks = put.filter((pc) => pc.len), xLo = Math.min(...decks.map((pc) => along(pc) - pc.len / 2)), xHi = Math.max(...decks.map((pc) => along(pc) + pc.len / 2));
    const yAt = (sv) => { const x = Math.max(xLo, Math.min(xHi, sv - sMid)); for (const pc of decks) { const lx = x - along(pc); if (Math.abs(lx) <= pc.len / 2 + 0.01) { const y = pc.roadY(Math.max(-pc.len / 2, Math.min(pc.len / 2, lx))); if (y != null) return y; } } return null; };
    stats.named++; halves[nb.id] = Math.min(...decks.map((pc) => pc.half));
    spots.push({ name: N.title || nb.name, kind: N.kind, at: P(0), y: yAt(sMid) ?? y0 + N.depth + N.clear, t: dir, len: N.kind === "cable" || N.kind === "suspension" ? N.main : 300, kit: true, half: halves[nb.id], deck: xHi - xLo });
    return { yAt };
  }

  // lane markings: the model paints its own where no street stretch lies on the piece (the streets paint theirs on stretches:
  // painting both would stack two layers 4 mm apart). Call once every stretch is known, before city.js builds the pieces.
  function finishMarks(approach) {
    let n = 0;
    for (const pc of place) {
      if (!pc.len) { pc.p = { ...pc.p, marks: false }; continue; }
      const px = -pc.dir[1], pz = pc.dir[0];
      const covered = stretches.some((st) => {
        // A feeder ends flush with the first named deck. Its endpoint falls inside
        // the 2 m overlap tolerance but its painted surface stops at the joint.
        if (approach && st.road === approach.road && pc.p.named === NAMED_ID[approach.bridge]) return false;
        const pts = st.line?.length >= 2 ? st.line : [st.from, st.to];
        for (let seg = 0; seg < pts.length - 1; seg++) {
          const a = pts[seg], b = pts[seg + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 4));
          for (let i = 0; i <= m; i++) {
            const x = a[0] + ((b[0] - a[0]) * i) / m - pc.at[0], z = a[1] + ((b[1] - a[1]) * i) / m - pc.at[1];
            if (Math.abs(x * pc.dir[0] + z * pc.dir[1]) <= pc.len / 2 + 2 && Math.abs(x * px + z * pz) <= pc.half + 3) return true;
          }
        }
        return false;
      });
      pc.p = { ...pc.p, marks: !covered }; if (!covered) n++;
    }
    stats.marked = n;
  }
  return { claimRun, placeNamed, finishMarks, walkAt, halfOf: (id) => halves[id] ?? 6, place, wedges, colliders, stretches, spots, stats };
}
