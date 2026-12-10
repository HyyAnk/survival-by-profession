/**
 * W6 pass 2 (owner 2026-12-09 "kè, bến, cầu thật"): real bridges for the city ground. Pure geometry — flat triangle
 * arrays (x, y, z per corner) the caller turns into meshes — so node tools can build it without a renderer.
 *
 * A bridge is a centre line of stations { x, z, y, s } (y = the deck's top, s = metres along the bridge) plus
 * { kind, sA, sB, lvl, w, bed(x, z) }: sA / sB = where the water starts and ends along s, lvl = the water level,
 * w = the deck width. The deck slab and parapets are the caller's; this adds what makes each kind read:
 *   girder      short spans: girder under the slab, two-column bents every 28 m, abutments at the banks
 *   viaduct     a deep box girder on single tall piers every 48 m (Greywater Viaduct, long freeway crossings)
 *   arch        a tied steel arch over the deck (two ribs, hangers, bracing over the crown) — city rivers ≤ 420 m
 *   truss       a steel through-truss (Warren panels of 8 m, portal bracing) — ≤ 200 m
 *   cable       cable-stayed: two towers round the middle, fans of stays to both deck edges
 *   suspension  two towers, two main cables, hangers every 15 m, anchorage blocks at the shores
 *   lift        a vertical-lift span between two tall towers (truss span, counterweights), girder approaches
 *   causeway    a low road on a stone embankment (floods)
 * Elements are placed by s, so a bridge cut by a layout's edge keeps its towers where they belong.
 */

export const BRIDGE = {
  girder: { clear: 6 },
  viaduct: { clear: 22 },
  arch: { clear: 7 },
  truss: { clear: 7 },
  cable: { clear: 45 },
  suspension: { clear: 60 },
  lift: { clear: 12 },
  causeway: { clear: 2.5 },
};

/** The kind an atlas bridge's name asks for ("Narrows Bridge (suspension)" → suspension); null = no structure (a dam crest). */
export function kindOfName(name = "", type = "bridge") {
  if (type === "causeway" || /causeway/i.test(name)) return "causeway";
  if (/\bdam\b/i.test(name)) return null;
  if (/suspension/i.test(name)) return "suspension";
  if (/cable/i.test(name)) return "cable";
  if (/\blift\b/i.test(name)) return "lift";
  if (/viaduct/i.test(name)) return "viaduct";
  if (/truss/i.test(name)) return "truss";
  if (/arch/i.test(name)) return "arch";
  return "girder";
}

/** A city crossing with no atlas name: the kind by its span, road class and a stable hash. */
export function pickKind(span, cls, seed = 0) {
  if (span < 45) return "girder";
  if (cls === "freeway") return span > 140 ? "viaduct" : "girder";
  if (span > 420) return "girder";          // long runs (a road along / across a wide water): plain spans
  if (span <= 200 && seed % 3 === 0) return "truss";
  return "arch";
}

const n2 = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A rectangular prism from p to q (3-D points [x, y, z]), half-sizes ru (along `hint`, or sideways) and rv; capped. */
export function strut(out, p, q, ru, rv, hint = null) {
  const d = nrm(sub(q, p));
  let u = hint ? [hint[0], hint[1] ?? 0, hint[2]] : Math.abs(d[1]) > 0.9 ? [1, 0, 0] : cross(d, [0, 1, 0]);
  u = sub(u, d.map((v) => v * dot(u, d))); u = nrm(u);
  const v = nrm(cross(d, u));
  const C = (o, su, sv) => [o[0] + u[0] * ru * su + v[0] * rv * sv, o[1] + u[1] * ru * su + v[1] * rv * sv, o[2] + u[2] * ru * su + v[2] * rv * sv];
  const P = [C(p, -1, -1), C(p, 1, -1), C(p, 1, 1), C(p, -1, 1)], Q = [C(q, -1, -1), C(q, 1, -1), C(q, 1, 1), C(q, -1, 1)];
  const quad = (a, b, c, e) => out.push(...a, ...b, ...c, ...a, ...c, ...e);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(P[i], P[j], Q[j], Q[i]); }
  quad(P[0], P[3], P[2], P[1]); quad(Q[0], Q[1], Q[2], Q[3]);
}

/**
 * Build one bridge's structure. st: stations (≥ 2, s rising), b: { kind, sA, sB, lvl, w, bed(x, z) },
 * out: { concrete: [], steel: [], cable: [], stone: [] } (pushed into). far = coarser (a bridge seen from km away).
 */
export function buildBridge(st, b, out, far = false) {
  if (!st || st.length < 2 || !b.kind) return;
  const s0 = st[0].s, s1 = st[st.length - 1].s, W2 = b.w / 2;
  let k = 0;
  const at = (s) => {   // the deck centre at s: { x, z, y, t: tangent [x, z], l: left normal [x, z] } or null outside
    if (s < s0 - 1e-6 || s > s1 + 1e-6) return null;
    while (k > 0 && st[k].s > s) k--;
    while (k < st.length - 2 && st[k + 1].s < s) k++;
    const A = st[k], B = st[k + 1], f = (s - A.s) / ((B.s - A.s) || 1);
    const t = n2(B.x - A.x, B.z - A.z);
    return { x: A.x + (B.x - A.x) * f, z: A.z + (B.z - A.z) * f, y: A.y + (B.y - A.y) * f, t, l: [-t[1], t[0]] };
  };
  const P = (c, lat, dy = 0) => [c.x + c.l[0] * lat, c.y + dy, c.z + c.l[1] * lat];   // a 3-D point beside the deck
  // a foot under water stops 0.6 m below the surface: nothing deeper is seen, and the sea draws no ink over it
  const bed = (c, lat = 0) => Math.max(b.bed(c.x + c.l[0] * lat, c.z + c.l[1] * lat), b.lvl - 0.6);
  const wet = (s) => s > b.sA && s < b.sB;
  const SLAB = 1.3;
  const { concrete, steel, cable, stone } = out;
  const mid = (b.sA + b.sB) / 2, span = b.sB - b.sA;

  // ---- piers / bents ----
  const bent = (s, gd, tall = false) => {
    const c = at(s); if (!c) return;
    const top = c.y - SLAB - gd;
    if (tall || b.kind === "viaduct") {   // one wide column + a hammerhead cap
      strut(concrete, [c.x, bed(c) - 1, c.z], [c.x, top - 1.2, c.z], 1.6, Math.min(W2 * 0.45, 4), [c.t[0], 0, c.t[1]]);
      strut(concrete, P(c, -(W2 - 1), -SLAB - gd - 0.7), P(c, W2 - 1, -SLAB - gd - 0.7), 1.3, 0.7);
      return;
    }
    for (const side of [-1, 1]) { const lat = side * (W2 - 2.5); strut(concrete, [c.x + c.l[0] * lat, bed(c, lat) - 1, c.z + c.l[1] * lat], [c.x + c.l[0] * lat, top - 0.6, c.z + c.l[1] * lat], 0.75, 0.75, [c.t[0], 0, c.t[1]]); }
    strut(concrete, P(c, -(W2 - 1.5), -SLAB - gd - 0.45), P(c, W2 - 1.5, -SLAB - gd - 0.45), 0.9, 0.5);
  };
  const abutment = (s, dir) => {   // a block under the deck end at a bank, its face to the water
    const c = at(s); if (!c) return;
    const g = bed(c);
    const a = [c.x - c.t[0] * dir * 4, 0, c.z - c.t[1] * dir * 4], q = [c.x, 0, c.z];
    strut(concrete, [(a[0] + q[0]) / 2, g - 2, (a[2] + q[2]) / 2], [(a[0] + q[0]) / 2, c.y - SLAB, (a[2] + q[2]) / 2], 2, W2 + 0.6, [c.t[0], 0, c.t[1]]);
  };
  const girder = (gd, from, to, step) => {   // the girder under the slab between two s
    for (let s = Math.max(from, s0); s < Math.min(to, s1); s += step) {
      const c = at(s), d = at(Math.min(s + step, to, s1)); if (!c || !d) continue;
      strut(concrete, P(c, 0, -SLAB - gd / 2), P(d, 0, -SLAB - gd / 2), W2 - 1.8, gd / 2);
    }
  };
  const piersAlong = (from, to, every, gd, tall) => {
    const n = Math.max(1, Math.round((to - from) / every));
    for (let i = 1; i < n; i++) { const s = from + ((to - from) * i) / n; const c = at(s); if (c && (wet(s) || bed(c) < c.y - SLAB - gd - 3)) bent(s, gd, tall); }
  };

  // ---- a through truss between sa and sb (lift spans reuse it) ----
  const truss = (sa, sb, h) => {
    const n = Math.max(3, Math.round((sb - sa) / 8));
    for (const side of [-1, 1]) {
      const lat = side * (W2 + 0.6), bot = [], top = [];
      for (let i = 0; i <= n; i++) { const c = at(sa + ((sb - sa) * i) / n); bot.push(c && P(c, lat, 0.3)); top.push(c && P(c, lat, h)); }
      for (let i = 0; i < n; i++) {
        if (bot[i] && bot[i + 1]) strut(steel, bot[i], bot[i + 1], 0.45, 0.45);
        if (i >= 1 && i < n - 1 && top[i] && top[i + 1]) strut(steel, top[i], top[i + 1], 0.45, 0.45);
        if (i >= 1 && top[i] && bot[i]) strut(steel, bot[i], top[i], 0.3, 0.3);
        if (i === 0 && bot[0] && top[1]) strut(steel, bot[0], top[1], 0.45, 0.45);           // end posts
        else if (i === n - 1 && top[i] && bot[n]) strut(steel, top[i], bot[n], 0.45, 0.45);
        else if (top[i] && bot[i + 1] && i % 2) strut(steel, top[i], bot[i + 1], 0.28, 0.28);   // Warren diagonals
        else if (bot[i] && top[i + 1]) strut(steel, bot[i], top[i + 1], 0.28, 0.28);
      }
    }
    for (let i = 1; i < n; i++) { const c = at(sa + ((sb - sa) * i) / n); if (c) strut(steel, P(c, -(W2 + 0.6), h), P(c, W2 + 0.6, h), 0.25, 0.3); }
  };

  // ---- a tower: two legs from the bed to deck + ht, leaning in a little, three cross beams ----
  const tower = (s, ht, legR, mat, lean = 0.25) => {
    const c = at(s); if (!c) return null;
    const legs = [];
    for (const side of [-1, 1]) {
      const lat = side * (W2 + 2.2), latTop = lat * (1 - lean);
      const foot = [c.x + c.l[0] * lat, bed(c, lat) - 2, c.z + c.l[1] * lat], head = [c.x + c.l[0] * latTop, c.y + ht, c.z + c.l[1] * latTop];
      strut(mat, foot, head, legR, legR * 1.3, [c.t[0], 0, c.t[1]]);
      legs.push({ foot, head, lat, latTop });
    }
    for (const f of [-0.18, 0.55, 0.97]) {   // under the deck, mid-height, at the top
      const y = f < 0 ? c.y - SLAB - 1.5 : c.y + ht * f;
      const lt = (L) => L.lat + (L.latTop - L.lat) * ((y - L.foot[1]) / (L.head[1] - L.foot[1]));
      strut(mat, P(c, lt(legs[0]), y - c.y), P(c, lt(legs[1]), y - c.y), legR * 0.8, legR * 0.9);
    }
    return { c, legs, ht };
  };

  const kind = b.kind;
  if (kind === "causeway") {   // embankment: top w + 4 at the deck, sides 1:1.5 down to the bed
    for (let s = Math.max(b.sA - 10, s0); s < Math.min(b.sB + 10, s1); s += far ? 20 : 8) {
      const c = at(s), d = at(Math.min(s + (far ? 20 : 8), s1)); if (!c || !d) continue;
      for (const side of [-1, 1]) {
        const tA = P(c, side * (W2 + 2), -0.3), tB = P(d, side * (W2 + 2), -0.3);
        const hA = tA[1] - bed(c, side * W2), hB = tB[1] - bed(d, side * W2);
        const fA = P(c, side * (W2 + 2 + hA * 1.5), -0.3 - hA), fB = P(d, side * (W2 + 2 + hB * 1.5), -0.3 - hB);
        stone.push(...tA, ...fA, ...fB, ...tA, ...fB, ...tB);
        // riprap blocks along the water line
        if (!far && Math.round(s / 8) % 2 === 0) { const r = P(c, side * (W2 + 2 + (tA[1] - b.lvl) * 1.5), b.lvl - c.y); strut(stone, [r[0], b.lvl - 0.6, r[2]], [r[0], b.lvl + 0.5, r[2]], 1.1, 0.9); }
      }
    }
    return;
  }
  if (kind === "girder") {
    girder(1.4, b.sA - 30, b.sB + 30, far ? 30 : 10);
    piersAlong(b.sA, b.sB, 28, 1.4, false);
    abutment(b.sA, 1); abutment(b.sB, -1);
    return;
  }
  if (kind === "viaduct") {
    girder(2.6, b.sA - 60, b.sB + 60, far ? 40 : 12);
    piersAlong(b.sA - 60, b.sB + 60, 48, 2.6, true);
    return;
  }
  if (kind === "arch") {   // tied arch: ribs spring at the deck ends, hangers every 7 m, bracing over the crown
    const sa = b.sA - 4, sb = b.sB + 4, L = sb - sa, H = Math.max(12, Math.min(50, 0.18 * L)), n = far ? 16 : 36;
    girder(1.0, sa - 20, sb + 20, far ? 30 : 10);
    for (const side of [-1, 1]) {
      const lat = side * (W2 + 0.7);
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const f = i / n, c = at(sa + L * f); if (!c) { prev = null; continue; }
        const p = P(c, lat, 0.6 + 4 * H * f * (1 - f));
        if (prev) strut(steel, prev, p, 0.75, 1.0, [c.l[0], 0, c.l[1]]);
        prev = p;
      }
      for (let s = sa; s < sb; s += far ? 30 : 12) { const c = at(s), d = at(Math.min(s + (far ? 30 : 12), sb)); if (c && d) strut(steel, P(c, lat, 0.5), P(d, lat, 0.5), 0.5, 0.9); }   // tie girders
      if (!far) for (let s = sa + 7; s < sb - 3; s += 7) { const c = at(s); if (!c) continue; const f = (s - sa) / L; strut(cable, P(c, lat, 1.2), P(c, lat, 0.6 + 4 * H * f * (1 - f)), 0.14, 0.14); }
    }
    for (let s = sa + 14; s < sb - 10; s += 14) { const c = at(s); if (!c) continue; const f = (s - sa) / L, y = 0.6 + 4 * H * f * (1 - f); if (y > 8) strut(steel, P(c, -(W2 + 0.7), y), P(c, W2 + 0.7, y), 0.35, 0.45); }
    abutment(sa + 4, 1); abutment(sb - 4, -1);
    if (L > 200) bent(mid, 1.0);   // a long arch keeps a middle pier for the tie
    return;
  }
  if (kind === "truss") {
    truss(b.sA - 4, b.sB + 4, 7.5);
    girder(0.8, b.sA - 20, b.sB + 20, far ? 30 : 10);
    if (span > 120) piersAlong(b.sA, b.sB, 100, 0.8, false);
    abutment(b.sA, 1); abutment(b.sB, -1);
    return;
  }
  if (kind === "cable") {
    const M = Math.min(0.3 * span, 900), t1 = mid - M / 2, t2 = mid + M / 2, ht = Math.max(45, 0.25 * M);
    girder(2.4, b.sA - 60, b.sB + 60, far ? 40 : 12);
    for (const ts of [t1, t2]) {
      const T = tower(ts, ht, 2.2, concrete, 0.55); if (!T) continue;
      const reach = M / 2 - 10, step = far ? 32 : 16;
      for (const dir of [-1, 1]) for (let d = 20, i = 0; d <= reach; d += step, i++) {
        const c = at(ts + dir * d); if (!c) continue;
        const h = T.ht * (0.62 + 0.34 * (d / reach));
        for (const L of T.legs) {
          const lt = L.lat + (L.latTop - L.lat) * ((T.c.y + h - L.foot[1]) / (L.head[1] - L.foot[1]));
          strut(cable, P(T.c, lt, h), P(c, Math.sign(L.lat) * (W2 + 0.2), 0.4), far ? 0.4 : 0.22, far ? 0.4 : 0.22);
        }
      }
    }
    piersAlong(b.sA - 60, t1, 60, 2.4, true); piersAlong(t2, b.sB + 60, 60, 2.4, true);
    return;
  }
  if (kind === "suspension") {
    const M = Math.min(0.55 * span, 1300), t1 = mid - M / 2, t2 = mid + M / 2, ht = M / 9 + 12;
    girder(4, b.sA - 40, b.sB + 40, far ? 40 : 12);
    const T1 = tower(t1, ht, 2.6, steel, 0.08), T2 = tower(t2, ht, 2.6, steel, 0.08);
    // side spans ≈ 0.38 of the main span (a 4.6 km crossing is a suspension span + long approach viaducts, not 1.7 km
    // side spans: they drew a high rectangular cage of cables over the approaches); the anchorages stand there, in the
    // water if need be
    const eA = Math.max(b.sA - 25, t1 - 0.38 * M), eB = Math.min(b.sB + 25, t2 + 0.38 * M);
    const sAnc = [Math.max(s0, eA), Math.min(s1, eB)];
    const cy = (s) => {   // the main cable's height over the deck at s (main span parabola, straight-ish side spans)
      if (s >= t1 && s <= t2) { const f = (s - t1) / M; return 3 + (ht - 3) * (2 * f - 1) ** 2; }
      const [sT, sE] = s < t1 ? [t1, eA] : [t2, eB]; const f = (s - sE) / (sT - sE);
      return 1.5 + (ht - 1.5) * f - 6 * f * (1 - f);
    };
    for (const side of [-1, 1]) {
      const lat = side * (W2 + 2.2) * (1 - 0.08);
      let prev = null;
      const step = far ? 40 : 15;
      for (let s = Math.max(s0, eA); s <= Math.min(s1, eB) + 1e-6; s += step) {
        const c = at(Math.min(s, s1)); if (!c) { prev = null; continue; }
        const p = P(c, lat, cy(s));
        if (prev) strut(cable, prev, p, far ? 0.6 : 0.45, far ? 0.6 : 0.45);
        prev = p;
        if (cy(s) > 2.5) strut(cable, P(c, lat, 1), p, far ? 0.35 : 0.2, far ? 0.35 : 0.2);   // hangers
      }
    }
    for (const [s, dir] of [[eA, 1], [eB, -1]]) {   // anchorages (only where the stations reach: a part of the bridge)
      const c = at(s); if (!c) continue;
      const a = [c.x - c.t[0] * dir * 12, 0, c.z - c.t[1] * dir * 12];
      strut(concrete, [a[0], bed(c) - 2, a[2]], [a[0], c.y + 6, a[2]], 14, W2 + 5, [c.t[0], 0, c.t[1]]);
    }
    if (!T1 && !T2) return;
    piersAlong(b.sA - 40, t1, 70, 4, true); piersAlong(t2, b.sB + 40, 70, 4, true);
    return;
  }
  if (kind === "lift") {
    const L = Math.min(110, 0.25 * span), t1 = mid - L / 2, t2 = mid + L / 2, ht = 52;
    girder(1.6, b.sA - 40, t1, far ? 30 : 10); girder(1.6, t2, b.sB + 40, far ? 30 : 10);
    truss(t1, t2, 9);
    for (const ts of [t1, t2]) {
      const T = tower(ts, ht, 1.4, steel, 0); if (!T) continue;
      const c = T.c;
      strut(steel, P(c, -(W2 + 2.2), ht - 2), P(c, W2 + 2.2, ht - 2), 1.2, 2.2);           // the head frame
      for (const side of [-1, 1]) strut(concrete, P(c, side * (W2 + 2.2), ht - 14), P(c, side * (W2 + 2.2), ht - 5), 2.4, 2.4);   // counterweights
      strut(concrete, [c.x, bed(c) - 2, c.z], [c.x, c.y - SLAB - 2, c.z], 6, W2 + 5, [c.t[0], 0, c.t[1]]);   // the pier under the tower
    }
    piersAlong(b.sA - 40, t1, 40, 1.6, false); piersAlong(t2, b.sB + 40, 40, 1.6, false);
  }
}
