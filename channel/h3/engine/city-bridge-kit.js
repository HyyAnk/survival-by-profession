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
const DEPTH = 3;          // m: the model's water depth for a city crossing (the bed is hidden under the water)
const GRADE = 0.045;      // graded viaduct units and the ramps to land
const RAMP_MAX = 10;      // m: the tallest single ramp (bridge_kit `rise`)

export function createBridgeKit({ kit, heightAt, waterAt, hash = (t) => 7, colliderReach = 3000 }) {
  const { mod, buildModel } = kit, fit = mod.meta.fit || ((p) => p), D0 = mod.meta.defaults || {};
  const place = [], colliders = [], stretches = [], spots = [], walks = [], stats = { pieces: 0, runs: 0, named: 0, kinds: {} };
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
  function commit(pc) {
    const { r, p, dir } = pc, at = pc.at, y0 = pc.y0, rot = pc.rot, tag = pc.name;
    const W = (x, z) => [at[0] + x * dir[0] - z * dir[1], at[1] + x * dir[1] + z * dir[0]];   // model (x, z) → world (x, z)
    delete pc.r; place.push(pc); stats.pieces++; const kk = p.named ? `${p.named}` : p.kind; stats.kinds[kk] = (stats.kinds[kk] || 0) + 1;
    for (const wk of r.walks) {
      const pts = wk.pts.map((v) => { const [x, z] = W(v[0], v[2]); return [x, v[1] + y0, z]; });
      const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[2]);
      const w = { name: wk.name, pts, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], tag };
      walks.push(w);
      for (let i = Math.floor(w.box[0] / CELL); i <= Math.floor(w.box[2] / CELL); i++) for (let j = Math.floor(w.box[1] / CELL); j <= Math.floor(w.box[3] / CELL); j++) {
        const k = cellKey(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(w);
      }
    }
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

  // ---- a city road crossing (city-ground `runs`): one straight bridge + a ramp at each end when it fits. The axis is the
  // chord between two points ON the road line just past the structure's ends (so the road meets the bridge on its own line
  // even where it bends over the water); inside the stretch the road follows the axis (stretch.line).
  function claimRun(run) {
    const no = (why) => { run.kitWhy = why; return false; };
    if (run.nb) return no("named");   // a road on a named bridge: carried by placeNamed
    const { S, i, j, r } = run;
    if (i <= 0 || j >= S.length - 1) return no("dead end");   // the road ends in the water (a dead end at a quay): not a crossing
    const arc = [0]; for (let k = 1; k < S.length; k++) arc.push(arc[k - 1] + Math.hypot(S[k][0] - S[k - 1][0], S[k][1] - S[k - 1][1]));
    const atArc = (t) => { t = Math.max(0, Math.min(arc[arc.length - 1], t)); let k = 1; while (k < arc.length - 1 && arc[k] < t) k++; const u = (t - arc[k - 1]) / ((arc[k] - arc[k - 1]) || 1); return [S[k - 1][0] + (S[k][0] - S[k - 1][0]) * u, S[k - 1][1] + (S[k][1] - S[k - 1][1]) * u]; };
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
      if (span > 400) return no("over 400 m");   // a long crossing: city-ground keeps its own deck (graded unit chains: not yet)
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
      if (mA < 0 || mB < 0) return no("axis ends");
    }
    const { QA, dir, pieces, lo, hi, kind, span, c, main } = best;
    const from = [QA[0] + dir[0] * lo, QA[1] + dir[1] * lo], to = [QA[0] + dir[0] * hi, QA[1] + dir[1] * hi];
    // the road line must stay near the axis (a bend of a few degrees): else the road would leave the deck by too much
    const k0 = S.findIndex((_, k) => arc[k] >= arc[i] - mA - 0.5), k1 = S.length - 1 - [...S].reverse().findIndex((_, kr) => arc[S.length - 1 - kr] <= arc[j] + mB + 0.5);
    let dev = 0; for (let k = k0; k <= k1; k++) dev = Math.max(dev, Math.abs((S[k][0] - QA[0]) * dir[1] - (S[k][1] - QA[1]) * dir[0]));
    if (dev > 30) return no("bend");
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
    const xA = nb.sA - sMid, xB = nb.sB - sMid;   // the wet ends on the global x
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
  function finishMarks() {
    let n = 0;
    for (const pc of place) {
      if (!pc.len) { pc.p = { ...pc.p, marks: false }; continue; }
      const px = -pc.dir[1], pz = pc.dir[0];
      const covered = stretches.some((st) => {
        const L = Math.hypot(st.to[0] - st.from[0], st.to[1] - st.from[1]), m = Math.max(1, Math.ceil(L / 4));
        for (let i = 0; i <= m; i++) {
          const x = st.from[0] + ((st.to[0] - st.from[0]) * i) / m - pc.at[0], z = st.from[1] + ((st.to[1] - st.from[1]) * i) / m - pc.at[1];
          if (Math.abs(x * pc.dir[0] + z * pc.dir[1]) <= pc.len / 2 + 2 && Math.abs(x * px + z * pz) <= pc.half + 3) return true;
        }
        return false;
      });
      pc.p = { ...pc.p, marks: !covered }; if (!covered) n++;
    }
    stats.marked = n;
  }
  return { claimRun, placeNamed, finishMarks, walkAt, halfOf: (id) => halves[id] ?? 6, place, colliders, stretches, spots, stats };
}
