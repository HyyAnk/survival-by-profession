import * as THREE from "../vendor/three.module.js";
import { waterMaterial, waterAttrs, setWaterTime } from "./water.js";

/**
 * Big structures that come down (docs/h3-fx-roadmap.md F6, cluster 4). scene.fx events — each one builds its own pieces
 * (a structure that falls is never part of a merged city tile: place it where the plan needs it):
 *
 *   { kind: "roof_fold", at: [x, z], yaw: 0 (degrees), w: 8 (along x), d: 6, h: 3.2 (eave), slab: 0.24, t,
 *     mode: "v" | "pancake" | "lean", side: 1 | -1 (lean: the side that gives way), sag: 1.4 (s of creaking before t),
 *     cols: 3 (per row), colSize: 0.3, color, colColor, tex }
 *        "v": the middle line drops to the ground, the halves fold into a V, the eave columns are pulled in;
 *        "pancake": every column buckles, the slab comes down flat; "lean": one side gives way, the slab swings down
 *   { kind: "beam_fall", at: [x, y, z] (its middle), len: 4, size: 0.32, yaw, t, pivot: "a" | "b" | null, color, tex }
 *        pivot "a" (its −x end) / "b": that end stays up, the other swings down to the ground; none: it drops flat
 *   { kind: "facade_fold", at: [x, z] (the base middle), w: 8, h: 6, thick: 0.3, yaw (it faces +z at 0), rows: 3, cols: 4,
 *     t, peel: "top" | "bottom", stagger: 0.22, color, tex }
 *        the wall face comes away in panels, a row at a time: each tips out about its foot, flies, breaks where it lands
 *   { kind: "stack_fall", at: [x, z] (the first one's foot), yaw (falls toward +x at 0), n: 5, gap: 0.9,
 *     size: [0.45, 2.0, 1.2] (thick along the fall, tall, wide), t, color }
 *        shelves in a row go over like dominoes: each leans on the next, the last lies flat
 *   { kind: "collapse", at: [x, z], yaw, mode: "pancake" | "lean" | "span", t, charge: true, color, colColor, tex }
 *        pancake / lean (a frame building): w: 6, d: 5, floors: 2, fh: 3, slab: 0.3 — the floors drop onto each other
 *          and the columns buckle out / it tips over whole about its +z foot;
 *        span (a bridge span blown): len: 14 (pier to pier, along x), w: 6, h: 5 (deck top), deck: 0.7, approach: 8
 *          (deck beyond each pier that stays), ground: 0 — it breaks in the middle, the halves swing down into the gap
 *   every one: crush: true (a body under a heavy piece when it comes down is killed — motion-track.js), dust: 1 (the dust
 *   wave's size; 0 = none), shake: 0 (camera shake on the impact; charges shake like any explosion), ground: 0
 *
 * Pure part: planCollapse(e) → { pieces: [{ size, color, tex, heavy, t0, tI, pose(t, P, Q) }], impacts, charges, t0, t1 }
 * — the SAME plan is drawn here and read by motion-track.js (who is under what, when) and fx-expand.js (charges = small
 * explosions, impacts = dust waves). Every frame is a pure function of t (render workers seek out of order).
 */
const G = 9.81, DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0), ZA = new THREE.Vector3(0, 0, 1);
export const COLLAPSE_KINDS = ["roof_fold", "beam_fall", "facade_fold", "stack_fall", "collapse"];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const qAxis = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** time for a slab L long to swing through A about one end (a rigid rod under gravity, slowed a touch so it reads) */
const hingeT = (L, A) => 1.15 * Math.sqrt((2 * Math.abs(A) * L) / (1.5 * G)) + 0.08;
const dropT = (h) => Math.sqrt((2 * Math.max(0, h)) / G) * 1.05;
/**
 * The progress of a fall, 0..1: a creak (`sagF` of the way, eased over `sagT` s before t0), then gravity (u²) to the end
 * at t0 + T, then a small rebound that dies away.
 */
export function fallProg(t, t0, T, sagT = 0, sagF = 0, b = 0.03) {
  if (t < t0 - sagT) return 0;
  if (t < t0) return sagT > 0 ? sagF * smooth((t - t0 + sagT) / sagT) : 0;
  const u = (t - t0) / T;
  if (u < 1) return sagF + (1 - sagF) * u * u;
  const a = t - t0 - T;
  return 1 - b * Math.exp(-a * 5) * Math.abs(Math.sin(a * 12));
}

function frameOf(e) {
  const at = e.at || [0, 0];
  const O = V(at[0], e.ground ?? 0, at.length >= 3 ? at[2] : at[1]);
  const Qy = qAxis(UP, (e.yaw ?? 0) * DEG);
  return { O, Qy, toW: (v) => v.clone().applyQuaternion(Qy).add(O), dirW: (v) => v.clone().applyQuaternion(Qy) };
}
function makePiece(F, size, o) {
  return {
    size, kind: o.kind, color: o.color, tex: o.tex, heavy: o.heavy !== false, t0: o.t0, tI: o.tI ?? o.t0, hideAt: o.hideAt ?? null,
    local: o.local,
    /** world position + rotation at t */
    pose(t, P, Q) {
      const r = o.local(t);
      P.copy(r.p).applyQuaternion(F.Qy).add(F.O);
      Q.copy(F.Qy).multiply(r.q);
    },
  };
}
/** a column h tall standing on base(t) that buckles at mid-height (toward `dir`) as its top comes down to top(t) */
function kinkColumn(F, pieces, { base, h, s, dir, top, t0, color, tex, slack = 0.32 }) {
  const axis = V().crossVectors(UP, dir).normalize();
  const kAt = (t) => { const b = base(t); return { b, k: Math.acos(clamp((top(t) - b.y + slack) / h, 0.1, 1)) }; }; // (slack: the creak compresses it unseen)
  for (const half of [0, 1]) {
    pieces.push(makePiece(F, [s, h / 2 + 0.02, s], { kind: "column", color, tex, t0, heavy: false, local: (t) => {
      const { b, k } = kAt(t), q1 = qAxis(axis, k);
      if (!half) return { p: b.clone().add(V(0, h / 4, 0).applyQuaternion(q1)), q: q1 };
      const K = b.clone().add(V(0, h / 2, 0).applyQuaternion(q1)), q2 = qAxis(axis, -k);
      return { p: K.add(V(0, h / 4, 0).applyQuaternion(q2)), q: q2 };
    } }));
  }
}
const still = (p, q = new THREE.Quaternion()) => () => ({ p: p.clone(), q: q.clone() });

// ---------- roof_fold ----------
function planRoof(e, F, out) {
  const w = e.w ?? 8, d = e.d ?? 6, h = e.h ?? 3.2, sl = e.slab ?? 0.24, t0 = e.t ?? 0, sagT = e.sag ?? 1.4, mode = e.mode || "v";
  const color = e.color || "#9c978f", colColor = e.colColor || "#8b8780", cs = e.colSize ?? 0.3, tex = e.tex;
  const nx = Math.max(1, Math.round(w / 3.2)), sw = w / nx, cols = Math.max(2, e.cols ?? Math.round(w / 3.5) + 1);
  const colXs = Array.from({ length: cols }, (_, i) => -w / 2 + cs / 2 + 0.05 + (i * (w - cs - 0.1)) / (cols - 1));
  const segOf = (x) => clamp(Math.floor((x + w / 2) / sw), 0, nx - 1);
  const { pieces, impacts } = out;
  if (mode === "v") {
    const l = d / 2, ymF = Math.max(sl / 2 + 0.06, h - l * 0.96);
    const segs = [];
    for (let j = 0; j < nx; j++) {
      const x = -w / 2 + (j + 0.5) * sw, jt = t0 + hash(j + 3.1) * 0.14, yF = ymF + hash(j + 5.3) * 0.12;
      const T = hingeT(l, Math.asin(clamp((h - yF) / l, 0, 1))) * (0.95 + 0.1 * hash(j + 7));
      const ym = (t) => h - (h - yF) * fallProg(t, jt, T, sagT, 0.09);
      const ang = (t) => Math.asin(clamp((h - ym(t)) / l, 0, 1));
      segs.push({ ym, ang });
      for (const s of [-1, 1]) {
        pieces.push(makePiece(F, [sw - 0.02, sl, l - 0.01], { kind: "slab", color, tex, t0: jt, tI: jt + T, local: (t) => {
          const q = qAxis(XA, -s * ang(t));
          return { p: V(x, ym(t), 0).add(V(0, sl / 2, (s * l) / 2).applyQuaternion(q)), q };
        } }));
      }
      impacts.push({ t: jt + T, a: [x - sw / 2, 0], b: [x + sw / 2, 0], power: 1 });
    }
    // the eave columns lean in as the outer edges are pulled; the middle row buckles under the drop
    for (const cx of colXs) {
      const sg = segs[segOf(cx)];
      for (const s of [-1, 1]) {
        pieces.push(makePiece(F, [cs, h, cs], { kind: "column", color: colColor, tex, t0, heavy: false, local: (t) => {
          const a = sg.ang(t), phi = Math.asin(clamp((l - l * Math.cos(a)) / h, 0, 0.6)), q = qAxis(XA, -s * phi);
          return { p: V(cx, 0, s * (l - cs / 2)).add(V(0, h / 2, 0).applyQuaternion(q)), q };
        } }));
      }
      if (e.mid !== false) kinkColumn(F, pieces, { base: () => V(cx, 0, 0), h, s: cs, dir: V(cx >= 0 ? 1 : -1, 0, 0), // (out from the middle: neighbours never cross)
        top: (t) => sg.ym(t), t0, color: colColor, tex });
    }
  } else if (mode === "pancake") {
    const segs = [];
    for (let j = 0; j < nx; j++) {
      const x = -w / 2 + (j + 0.5) * sw, jt = t0 + hash(j + 2.2) * 0.16, yR = sl / 2 + 0.1 + hash(j + 4.4) * 0.14 + j * 0.01;
      const D = h + sl / 2 - yR, T = dropT(D), rx = (hash(j + 8.1) - 0.5) * 0.12, rz = (hash(j + 9.7) - 0.5) * 0.08;
      const y = (t) => h + sl / 2 - D * fallProg(t, jt, T, sagT, 0.04);
      segs.push({ y });
      pieces.push(makePiece(F, [sw - 0.02, sl, d], { kind: "slab", color, tex, t0: jt, tI: jt + T, local: (t) => {
        const f = clamp(fallProg(t, jt, T, sagT, 0.04), 0, 1);
        return { p: V(x, y(t), 0), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * f, 0, rz * f)) };
      } }));
    }
    impacts.push({ t: Math.min(...pieces.map((p) => p.tI)), area: [-w / 2, -d / 2, w / 2, d / 2], power: 1.3 });
    const zs = d > 5 ? [-1, 0, 1] : [-1, 1];
    for (const cx of colXs) for (const zz of zs) {
      const sg = segs[segOf(cx)], cz = zz * (d / 2 - cs / 2);
      kinkColumn(F, pieces, { base: () => V(cx, 0, cz), h, s: cs, dir: zz ? V(0, 0, zz) : V(hash(cx + 1) < 0.5 ? 1 : -1, 0, 0), top: (t) => sg.y(t) - sl / 2, t0, color: colColor, tex });
    }
  } else {
    // lean: side `s` gives way; the slab swings about the other eave until its edge is on the ground
    const s = e.side ?? 1, A = Math.asin(clamp((h - 0.06) / d, 0, 0.995)), T = hingeT(d, A), pv = V(0, h, -s * d / 2);
    const ang = (t) => s * A * fallProg(t, t0, T, sagT, 0.03);
    for (let j = 0; j < nx; j++) {
      const x = -w / 2 + (j + 0.5) * sw, c = V(x, h + sl / 2, 0);
      pieces.push(makePiece(F, [sw - 0.02, sl, d], { kind: "slab", color, tex, t0, tI: t0 + T, local: (t) => {
        const q = qAxis(XA, ang(t));
        return { p: c.clone().sub(pv).applyQuaternion(q).add(pv), q };
      } }));
    }
    impacts.push({ t: t0 + T, a: [-w / 2, s * d * Math.cos(A) - s * d / 2], b: [w / 2, s * d * Math.cos(A) - s * d / 2], power: 1 });
    for (const cx of colXs) {
      pieces.push(makePiece(F, [cs, h, cs], { kind: "column", color: colColor, tex, t0, heavy: false, local: still(V(cx, h / 2, -s * (d / 2 - cs / 2))) }));
      kinkColumn(F, pieces, { base: () => V(cx, 0, s * (d / 2 - cs / 2)), h, s: cs, dir: V(0, 0, s), top: (t) => h - d * Math.sin(Math.abs(ang(t))), t0, color: colColor, tex });
    }
  }
  out.t0 = t0 - sagT;
}

// ---------- beam_fall ----------
function planBeam(e, F, out) {
  const L = e.len ?? 4, s = e.size ?? 0.32, t0 = e.t ?? 0, y0 = e.at?.length >= 3 ? e.at[1] - (e.ground ?? 0) : e.y ?? 3, color = e.color || "#6b5a48";
  if (e.pivot === "a" || e.pivot === "b") {
    const sg = e.pivot === "a" ? 1 : -1, A = Math.asin(clamp((y0 - s / 2) / L, 0, 0.99)), T = hingeT(L, A), pv = V(-sg * L / 2, y0, 0);
    out.pieces.push(makePiece(F, [L, s, s], { kind: "beam", color, tex: e.tex, t0, tI: t0 + T, local: (t) => {
      const q = qAxis(ZA, -sg * A * fallProg(t, t0, T, e.sag ?? 0.4, 0.02));
      return { p: V(0, y0, 0).sub(pv).applyQuaternion(q).add(pv), q };
    } }));
    const end = sg * (-L / 2 + L * Math.cos(A));
    out.impacts.push({ t: t0 + T, a: [end - 0.3 * sg, 0], b: [end, 0], power: 0.5 });
  } else {
    const T = dropT(y0 - s / 2), rz = (hash(L) - 0.5) * 0.1;
    out.pieces.push(makePiece(F, [L, s, s], { kind: "beam", color, tex: e.tex, t0, tI: t0 + T, local: (t) => {
      const f = fallProg(t, t0, T, e.sag ?? 0.4, 0.01);
      return { p: V(0, y0 - (y0 - s / 2) * f, 0), q: qAxis(ZA, rz * clamp(f, 0, 1)) };
    } }));
    out.impacts.push({ t: t0 + T, a: [-L / 2, 0], b: [L / 2, 0], power: 0.6 });
  }
  out.t0 = t0 - (e.sag ?? 0.4);
}

// ---------- facade_fold ----------
function planFacade(e, F, out) {
  const w = e.w ?? 8, h = e.h ?? 6, th = e.thick ?? 0.3, rows = e.rows ?? 3, cols = e.cols ?? 4, t0 = e.t ?? 0, st = e.stagger ?? 0.22;
  const pw = w / cols, ph = h / rows, color = e.color || "#b0a596", tp = 0.32, a0 = 0.42, om = (2 * a0) / tp;
  let first = Infinity;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const k = r * cols + i, order = e.peel === "bottom" ? r : rows - 1 - r;
    const ti = t0 + order * st + hash(k + 1.7) * 0.12;
    const c = V(-w / 2 + (i + 0.5) * pw, (r + 0.5) * ph, 0), pv = V(c.x, r * ph, th / 2);
    // the release: tipped a0 about its foot, turning at om; then a throw (out + a kick) that lands it flat
    const q1 = qAxis(XA, a0), c1 = c.clone().sub(pv).applyQuaternion(q1).add(pv);
    const rc = c1.clone().sub(pv), v1 = V(om, 0, 0).cross(rc).add(V((hash(k + 3) - 0.5) * 0.8, 0.4, 0.9 + hash(k) * 0.8));
    const yRest = th / 2 + 0.03 + r * 0.025, tauL = (v1.y + Math.sqrt(v1.y * v1.y + 2 * G * Math.max(0.01, c1.y - yRest))) / G;
    const tL = ti + tp + tauL, spin = (hash(k + 9) - 0.5) * 0.6;
    first = Math.min(first, ti);
    out.pieces.push(makePiece(F, [pw - 0.03, ph - 0.03, th], { kind: "panel", color, tex: e.tex, t0: ti, tI: tL, hideAt: tL, local: (t) => {
      const a = t - ti;
      if (a <= 0) return { p: c.clone(), q: new THREE.Quaternion() };
      if (a < tp) { const q = qAxis(XA, a0 * (a / tp) * (a / tp)); return { p: c.clone().sub(pv).applyQuaternion(q).add(pv), q }; }
      const tau = Math.min(a - tp, tauL), u = tau / tauL;
      const q = qAxis(UP, spin * u).multiply(qAxis(XA, a0 + (Math.PI / 2 - a0) * u));
      return { p: V(c1.x + v1.x * tau, c1.y + v1.y * tau - 0.5 * G * tau * tau, c1.z + v1.z * tau), q };
    } }));
    const land = out.pieces.at(-1).local(tL).p;
    out.impacts.push({ t: tL, a: [land.x - pw / 2, land.z], b: [land.x + pw / 2, land.z], power: 0.35, panel: { w: pw, h: ph, th, color }, piece: out.pieces.at(-1) });
  }
  out.t0 = first;
}

// ---------- stack_fall ----------
function planStack(e, F, out) {
  const n = e.n ?? 5, gap = e.gap ?? 0.9, [sx, sy, sz] = e.size || [0.45, 2.0, 1.2], t0 = e.t ?? 0, color = e.color || "#7c6a55";
  const T = hingeT(sy, Math.PI / 2) * 0.9, items = [];
  // item i: its foot's front edge at x_i + sx/2 (the pivot); it leans on the next one's back-top corner, the last lies flat
  const angOf = [];
  for (let i = n - 1; i >= 0; i--) {
    const x = i * (sx + gap), pv = V(x + sx / 2, 0, 0);
    const tStart = i === 0 ? t0 : null;
    items[i] = { x, pv, tStart };
  }
  // start times: the next goes when this one, free, reaches the angle that touches it
  const aHit = Math.asin(clamp(gap / sy, 0, 1));
  for (let i = 1; i < n; i++) items[i].tStart = items[i - 1].tStart + T * Math.sqrt(aHit / (Math.PI / 2)) + 0.02;
  const corner = (i, t) => {
    // the back-top corner of item i at t (local, the plane of the fall)
    const a = angOf[i](t), q = qAxis(ZA, -a);
    return V(items[i].x - sx / 2, sy, 0).sub(items[i].pv).applyQuaternion(q).add(items[i].pv);
  };
  for (let i = n - 1; i >= 0; i--) {
    const it = items[i];
    angOf[i] = (t) => {
      const free = (Math.PI / 2) * fallProg(t, it.tStart, T, 0, 0, 0.02);
      if (i === n - 1) return free;
      // (its top front edge — a circle sy round its foot — comes to rest on the next one's back face, as that one is now)
      const nx = items[i + 1], q = qAxis(ZA, -angOf[i + 1](t));
      const B = V(nx.x - sx / 2, 0, 0).sub(nx.pv).applyQuaternion(q).add(nx.pv), dir = V(0, 1, 0).applyQuaternion(q);
      const D = B.clone().sub(it.pv), bb = D.dot(dir), disc = bb * bb - (D.lengthSq() - sy * sy);
      let lim = Math.PI / 2;
      if (disc >= 0) {
        const sv = -bb + Math.sqrt(disc);
        if (sv >= 0 && sv <= sy) { const X = B.clone().addScaledVector(dir, sv); lim = Math.atan2(X.x - it.pv.x, X.y - it.pv.y); }
      }
      if (lim === Math.PI / 2) { const C = corner(i + 1, t); if (C.distanceTo(it.pv) <= sy) lim = Math.atan2(C.x - it.pv.x, C.y - it.pv.y); }
      return Math.min(free, lim);
    };
    const c = V(it.x, sy / 2, 0);
    const shade = "#" + new THREE.Color(color).multiplyScalar(i % 2 ? 0.62 + 0.12 * hash(i + 4.2) : 1.05 + 0.2 * hash(i + 4.2)).getHexString(); // (neighbours apart)
    out.pieces.push(makePiece(F, [sx, sy, sz], { kind: "shelf", color: shade, tex: e.tex, heavy: false, t0: it.tStart, tI: it.tStart + T, local: (t) => {
      const q = qAxis(ZA, -angOf[i](t));
      return { p: c.clone().sub(it.pv).applyQuaternion(q).add(it.pv), q };
    } }));
  }
  const last = items[n - 1];
  out.impacts.push({ t: last.tStart + T, a: [last.pv.x, -sz / 2], b: [last.pv.x + sy, sz / 2], power: 0.3 });
  out.t0 = t0;
}

// ---------- collapse (frame building / bridge span) ----------
function planCollapse_(e, F, out) {
  const mode = e.mode || "pancake", t0 = e.t ?? 0, color = e.color || "#a19b92", colColor = e.colColor || "#8e8a83", tex = e.tex;
  const { pieces, impacts, charges } = out;
  if (mode === "span") {
    const L = e.len ?? 14, w = e.w ?? 6, h = e.h ?? 5, dk = e.deck ?? 0.7, ap = e.approach ?? 8, l = L / 2;
    const A = Math.asin(clamp((h - dk / 2 - 0.1) / l, 0, 0.98)), T = hingeT(l, A);
    for (const s of [-1, 1]) {
      const ts = t0 + (s > 0 ? 0.09 : 0), pv = V(s * l, h - dk, 0), c = V((s * (l + 0.2)) / 2, h - dk / 2, 0);
      pieces.push(makePiece(F, [l - 0.2, dk, w], { kind: "slab", color, tex, t0: ts, tI: ts + T, local: (t) => {
        const q = qAxis(ZA, s * A * fallProg(t, ts, T, 0.25, 0.015));
        return { p: c.clone().sub(pv).applyQuaternion(q).add(pv), q };
      } }));
      // the pier and the deck that stays beyond it
      pieces.push(makePiece(F, [1.2, h - dk, w * 0.55], { kind: "column", color: colColor, tex, t0, heavy: false, local: still(V(s * (l + 0.6), (h - dk) / 2, 0)) }));
      if (ap > 0) {
        pieces.push(makePiece(F, [ap, dk, w], { kind: "slab", color, tex, t0: Infinity, heavy: false, local: still(V(s * (l + ap / 2 + 0.03), h - dk / 2, 0)) }));
        pieces.push(makePiece(F, [1.6, h - dk + 0.02, w + 0.4], { kind: "column", color: colColor, tex, t0: Infinity, heavy: false, local: still(V(s * (l + ap - 0.6), (h - dk) / 2, 0)) }));
      }
      const end = s * (l - l * Math.cos(A));
      impacts.push({ t: ts + T, a: [end, -w / 2], b: [end, w / 2], power: 1.2 });
    }
    if (e.charge !== false) charges.push({ t: t0 - 0.06, at: [0, h - dk - 0.2, 0], size: 0.9 });
    out.t0 = t0 - 0.25;
    return;
  }
  const w = e.w ?? 6, d = e.d ?? 5, nf = e.floors ?? 2, fh = e.fh ?? 3, sl = e.slab ?? 0.3, cs = e.colSize ?? 0.32;
  const cxs = w > 7 ? [-1, 0, 1] : [-1, 1], czs = d > 7 ? [-1, 0, 1] : [-1, 1];
  const colAt = (ix, iz) => V(ix * (w / 2 - cs / 2), 0, iz * (d / 2 - cs / 2));
  if (mode === "lean") {
    // the whole frame tips about its +z foot until its top is on the ground
    const H = nf * fh, A = Math.min(Math.PI / 2 - 0.05, Math.PI / 2 - Math.asin(clamp(0.3 / Math.hypot(H, d), 0, 1))), T = hingeT(H, A), pv = V(0, 0, d / 2);
    const ang = (t) => A * fallProg(t, t0, T, 0.5, 0.02);
    const rigid = (c, size, kind, col) => pieces.push(makePiece(F, size, { kind, color: col, tex, t0, tI: t0 + T, heavy: kind === "slab", local: (t) => {
      const q = qAxis(XA, ang(t));
      return { p: c.clone().sub(pv).applyQuaternion(q).add(pv), q };
    } }));
    for (let k = 1; k <= nf; k++) {
      rigid(V(0, k * fh + sl / 2, 0), [w, sl, d], "slab", color);
      for (const ix of cxs) for (const iz of czs) rigid(colAt(ix, iz).add(V(0, (k - 1) * fh + fh / 2, 0)), [cs, fh, cs], "column", colColor);
    }
    impacts.push({ t: t0 + T, a: [-w / 2, d / 2 + H * 0.92], b: [w / 2, d / 2 + H * 0.92], power: 1.4 });
    if (e.charge !== false) for (const ix of cxs) charges.push({ t: t0 - 0.08, at: [ix * (w / 2 - cs / 2), 0.3, d / 2 - cs / 2], size: 0.45 }); // (cut on the side it goes to)
    out.t0 = t0 - 0.5;
    return;
  }
  // pancake: the ground storey goes; everything above drops together and the floors land on each other
  const slabs = [];
  for (let k = 1; k <= nf; k++) {
    const y0 = k * fh + sl / 2, yR = sl / 2 + 0.22 + (k - 1) * (sl + 0.3), D = y0 - yR, T = dropT(D), tk = t0 + (k - 1) * 0.03;
    const rx = (hash(k + 1.3) - 0.5) * 0.1, rz = (hash(k + 2.9) - 0.5) * 0.08;
    const y = (t) => y0 - D * fallProg(t, tk, T, 0.35, 0.01, 0.02);
    slabs.push({ y });
    pieces.push(makePiece(F, [w, sl, d], { kind: "slab", color, tex, t0: tk, tI: tk + T, local: (t) => {
      const f = clamp(fallProg(t, tk, T, 0.35, 0.01, 0.02), 0, 1);
      return { p: V(0, y(t), 0), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * f, 0, rz * f)) };
    } }));
  }
  for (let k = 1; k <= nf; k++) for (const ix of cxs) for (const iz of czs) {
    const c = colAt(ix, iz), below = k > 1 ? slabs[k - 2] : null;
    kinkColumn(F, pieces, { base: (t) => V(c.x, below ? below.y(t) + sl / 2 : 0, c.z), h: below ? fh - sl : fh, s: cs, dir: iz ? V(0, 0, iz) : V(ix || 1, 0, 0),
      top: (t) => slabs[k - 1].y(t) - sl / 2, t0, color: colColor, tex });
  }
  impacts.push({ t: Math.min(...pieces.filter((p) => p.kind === "slab").map((p) => p.tI)), area: [-w / 2, -d / 2, w / 2, d / 2], power: 1.6 });
  if (e.charge !== false) for (const ix of cxs) for (const iz of czs) charges.push({ t: t0 - 0.1, at: [colAt(ix, iz).x, 0.35, colAt(ix, iz).z], size: 0.42 });
  out.t0 = t0 - 0.35;
}

/** the plan of one event (pure): its pieces and where / when it hits the ground, in the world */
export function planCollapse(e) {
  const F = frameOf(e), out = { pieces: [], impacts: [], charges: [], t0: e.t ?? 0, t1: e.t ?? 0, F };
  if (e.kind === "roof_fold") planRoof(e, F, out);
  else if (e.kind === "beam_fall") planBeam(e, F, out);
  else if (e.kind === "facade_fold") planFacade(e, F, out);
  else if (e.kind === "stack_fall") planStack(e, F, out);
  else if (e.kind === "collapse") planCollapse_(e, F, out);
  // (to the world: impacts as points / lines / areas on the ground, charges as points)
  const w2 = (xz) => { const p = F.toW(V(xz[0], 0, xz[1])); return [p.x, p.z]; };
  for (const im of out.impacts) {
    if (im.area) {
      const [x0, z0, x1, z1] = im.area, c = F.toW(V((x0 + x1) / 2, 0, (z0 + z1) / 2));
      im.at = [c.x, c.z]; im.r = Math.hypot(x1 - x0, z1 - z0) / 2;
    } else { im.a = w2(im.a); im.b = w2(im.b); im.at = [(im.a[0] + im.b[0]) / 2, (im.a[1] + im.b[1]) / 2]; }
  }
  for (const c of out.charges) c.at = F.toW(V(...c.at)).toArray();
  out.t1 = Math.max(out.t0, ...out.pieces.map((p) => (Number.isFinite(p.tI) ? p.tI : out.t0))) + 0.2;
  return out;
}

const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _P = new THREE.Vector3(), _Q = new THREE.Quaternion(), _Qi = new THREE.Quaternion();
/** the lowest underside of any heavy piece over (x, z) at t — a vertical line against each oriented box (Infinity: none) */
export function overheadAt(plan, x, z, t) {
  let best = Infinity;
  for (const p of plan.pieces) {
    if (!p.heavy || !(t >= p.t0) || t > p.tI + 0.15) continue; // (only while it comes down: one that lies there is ground)
    p.pose(t, _P, _Q);
    _Qi.copy(_Q).invert();
    _o.set(x - _P.x, -50 - _P.y, z - _P.z).applyQuaternion(_Qi);
    _d.set(0, 1, 0).applyQuaternion(_Qi);
    let t0 = -Infinity, t1 = Infinity;
    const o = [_o.x, _o.y, _o.z], dd = [_d.x, _d.y, _d.z];
    let miss = false;
    for (let k = 0; k < 3; k++) {
      const hk = p.size[k] / 2;
      if (Math.abs(dd[k]) < 1e-9) { if (Math.abs(o[k]) > hk) { miss = true; break; } continue; }
      let a = (-hk - o[k]) / dd[k], b = (hk - o[k]) / dd[k];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 > t1) { miss = true; break; }
    }
    if (!miss) best = Math.min(best, -50 + t0);
  }
  return best;
}

/**
 * Who a falling structure lands on: [{ t, actor, from: [x, z] }] — a body whose head height (1.35 m standing) a heavy
 * piece comes down through, while it moves. `rootOf(id, t)` → { x, z, y } | null.
 */
export function crushList(fxList, ids, rootOf, skip = () => false) {
  const out = [];
  for (const e of fxList || []) {
    if (!e || !COLLAPSE_KINDS.includes(e.kind) || e.crush === false) continue;
    const plan = planCollapse(e), hit = new Set(), under = new Set();
    // (rootOf is dear: only the bodies near the footprint — the pieces' reach at the start and the end, plus a margin —
    //  at the start, middle or end of the fall are sampled frame by frame)
    const box = [Infinity, Infinity, -Infinity, -Infinity], P = new THREE.Vector3(), Q = new THREE.Quaternion();
    for (const pc of plan.pieces) for (const tt of [plan.t0, plan.t1]) {
      pc.pose(tt, P, Q);
      const r = Math.hypot(...pc.size) / 2;
      box[0] = Math.min(box[0], P.x - r); box[1] = Math.min(box[1], P.z - r); box[2] = Math.max(box[2], P.x + r); box[3] = Math.max(box[3], P.z + r);
    }
    const near = (r) => r && r.x > box[0] - 1 && r.x < box[2] + 1 && r.z > box[1] - 1 && r.z < box[3] + 1;
    const cand = ids.filter((id) => !skip(id) && [plan.t0, (plan.t0 + plan.t1) / 2, plan.t1].some((tt) => near(rootOf(id, tt))));
    for (let t = plan.t0; t <= plan.t1; t += 1 / 30) {
      for (const id of cand) {
        if (hit.has(id)) continue;
        const r = rootOf(id, t);
        if (!r) continue;
        const y = overheadAt(plan, r.x, r.z, t) - (r.y || 0);
        if (y < 4.5) under.add(id); // (it stands under the thing as it goes)
        if (y < 1.9) {
          hit.add(id);
          const c = plan.F.O;
          out.push({ t: Math.max(plan.t0, t - 0.03), actor: id, from: [c.x, c.z], kind: e.kind, start: e.t ?? 0 });
        }
      }
    }
    // (the ones it comes down beside: they react too, and live — `near: true`, no kill)
    for (const id of under) if (!hit.has(id)) { const c = plan.F.O; out.push({ t: plan.t1, actor: id, from: [c.x, c.z], kind: e.kind, start: e.t ?? 0, near: true }); }
  }
  return out;
}

/**
 * The drawn side: one mesh per piece, posed from t; dust through the creak, at every buckle and every impact, rubble
 * where things land, a panel breaking up where it lands.
 */
export function createCollapses({ scene, noInk, pools, deb, prefabCtx = null, wind = [0, 0], shakes = null }) {
  const timeline = [], actions = [];
  const lerpR = (rnd, a, b) => a + (b - a) * rnd();
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const matOf = (color, tex, size) => {
    const map = tex && prefabCtx?.getTex ? prefabCtx.getTex(tex, Math.max(1, size[0] / 2.5), Math.max(1, Math.max(size[1], size[2]) / 2.5)) : null;
    return prefabCtx?.toonMat ? prefabCtx.toonMat({ map, color: new THREE.Color(color).getHex() }) : new THREE.MeshStandardMaterial({ map, color, roughness: 0.9 });
  };
  const dust = (rnd, t, p, n, { spread = 0.8, up = 0.6, speed = 1.6, s0 = 0.4, s1 = 2.2, alpha = 0.5, life = [2, 3.6], color = [0.46, 0.44, 0.41], fall = false } = {}) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, sp = lerpR(rnd, 0.3, 1) * speed;
      pools.dust.add({ ground: 0, t: t + rnd() * 0.1, life: lerpR(rnd, life[0], life[1]),
        p0: [p.x + lerpR(rnd, -spread, spread), Math.max(0.12, p.y + lerpR(rnd, -0.2, 0.2)), p.z + lerpR(rnd, -spread, spread)],
        v: [Math.cos(a) * sp, fall ? -lerpR(rnd, 0.4, 1.2) : lerpR(rnd, 0, up), Math.sin(a) * sp], acc: [wind[0], fall ? -1.5 : 0.12, wind[1]], drag: 2,
        s0, s1: s1 * lerpR(rnd, 0.8, 1.2), alpha, fadeIn: 0.06, color: color.map((c) => c * lerpR(rnd, 0.9, 1.1)), seed: rnd() });
    }
  };
  const rubble = (rnd, t, p, n, col, { r = 0.6, size = [0.08, 0.26], speed = 2.4 } = {}) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, sp = lerpR(rnd, 0.4, 1) * speed, sz = lerpR(rnd, size[0], size[1]);
      deb.add("rubble", { t: t + rnd() * 0.06, p0: [p.x + Math.cos(a) * r * rnd(), p.y + 0.15, p.z + Math.sin(a) * r * rnd()],
        v: [Math.cos(a) * sp, lerpR(rnd, 1, 3.2), Math.sin(a) * sp], ground: 0, scale: [sz, sz * lerpR(rnd, 0.5, 0.9), sz * lerpR(rnd, 0.6, 1)], spin: lerpR(rnd, 5, 12),
        color: col.map((c) => c * lerpR(rnd, 0.8, 1.1)) });
    }
  };

  // a shop gondola in the piece's unit box (x = its depth, the way it falls): a middle back panel, end panels, a plinth and
  // four shelves each side with goods on them — butt joints only, nothing coplanar
  const GOODS = ["#c8563f", "#e0b54a", "#4f7fae", "#6f9a55", "#d9d2c3", "#9a5a8a", "#e08a3c"];
  const goodsMat = new Map();
  function shelfOf(p, pi) {
    const g = new THREE.Group(), [sx, sy, sz] = p.size, frame = matOf(p.color, null, p.size);
    const strip = matOf("#e8c23a", null, p.size);
    const board = matOf("#" + new THREE.Color(p.color).multiplyScalar(1.25).getHexString(), null, p.size);
    const box = (mat, x0, x1, y0, y1, z0, z1) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set((x0 + x1) / 2 / sx, (y0 + y1) / 2 / sy - 0.5, (z0 + z1) / 2 / sz);
      m.scale.set((x1 - x0) / sx, (y1 - y0) / sy, (z1 - z0) / sz);
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
      g.add(m);
    };
    const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
    const cyl = (mat, x, y0, y1, z, r) => {
      const m = new THREE.Mesh(cylGeo, mat);
      m.position.set(x / sx, (y0 + y1) / 2 / sy - 0.5, z / sz);
      m.scale.set(r / sx, (y1 - y0) / sy, r / sz);
      m.castShadow = true; m.frustumCulled = false;
      g.add(m);
    };
    const bt = 0.03, et = 0.035, ins = sz / 2 - et;
    box(frame, -0.02, 0.02, 0.12, sy - 0.05, -ins, ins); // back panel (between the plinth and the cap: no shared faces)
    for (const s of [-1, 1]) box(frame, -0.05, 0.05, 0, sy, s > 0 ? ins : -sz / 2, s > 0 ? sz / 2 : -ins); // end uprights (open ends: a shop gondola, not a bookcase)
    box(frame, -sx / 2 + 0.02, sx / 2 - 0.02, 0, 0.12, -ins, ins); // plinth
    for (const s of [-1, 1]) {
      const xa = s > 0 ? 0.02 : -sx / 2, xb = s > 0 ? sx / 2 : -0.02;
      [0.12, 0.6, 1.08, 1.56].filter((y) => y + 0.3 < sy).forEach((y, k) => {
        if (k > 0) {
          box(board, xa, xb, y - bt, y, -ins, ins);
          // the price strip along its front edge (proud of the board by 12 mm: no shared face)
          box(strip, s > 0 ? xb : xa - 0.012, s > 0 ? xb + 0.012 : xa, y - 0.05, y + 0.012, -ins, ins);
        }
        // the goods on it: a row of boxes and tins
        // the goods: runs of one product (the same facing repeated, one colour), a run of cartons, tins or bottles —
        // a shop shelf, never a row of book spines
        let z = -ins + 0.03, j = 0;
        const dx = sx / 2 - 0.02, x0 = s > 0 ? 0.02 : -0.02 - dx, put = (col) => { if (!goodsMat.has(col)) goodsMat.set(col, matOf(col, null, [1, 1, 1])); return goodsMat.get(col); };
        while (z < ins - 0.2) {
          const r = hash(pi * 31.7 + k * 7.3 + j * 1.91 + (s > 0 ? 0.5 : 0)), kind = hash(r * 5.3 + k), mat = put(GOODS[Math.floor(hash(r * 9.7 + pi) * GOODS.length)]);
          const zEnd = Math.min(ins - 0.03, z + 0.5 + 0.6 * hash(r * 2.9));
          if (kind < 0.34) { // cartons, all the same
            const w = 0.17, hh = 0.14 + 0.1 * hash(r * 13.1), d = dx * 0.88;
            for (; z + w <= zEnd; z += w + 0.012) box(mat, s > 0 ? x0 : x0 + dx - d, s > 0 ? x0 + d : x0 + dx, y, y + hh, z, z + w);
          } else if (kind < 0.72) { // tins, two deep
            const rr = 0.042, hh = 0.12;
            for (; z + 2 * rr <= zEnd; z += 2 * rr + 0.006) for (const f of [0.3, 0.72]) cyl(mat, (s > 0 ? 1 : -1) * (0.02 + dx * f), y, y + hh, z + rr, rr);
          } else { // bottles, two deep
            const rr = 0.034, hh = 0.27;
            for (; z + 2 * rr <= zEnd; z += 2 * rr + 0.014) for (const f of [0.3, 0.72]) cyl(mat, (s > 0 ? 1 : -1) * (0.02 + dx * f), y, y + hh, z + rr, rr);
          }
          z += 0.06; j++;
        }
      });
    }
    box(frame, -0.07, 0.07, sy - 0.05, sy, -ins, ins); // top rail
    return g;
  }

  function add(e, rnd) {
    const plan = planCollapse(e), F = plan.F, P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
    const meshes = plan.pieces.map((p, pi) => {
      const m = p.kind === "shelf" ? shelfOf(p, pi) : new THREE.Mesh(geo, matOf(p.color, p.tex, p.size));
      m.matrixAutoUpdate = false;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.userData.fxCollapse = e.kind;
      scene.add(m);
      return m;
    });
    actions.push((t) => {
      plan.pieces.forEach((p, i) => {
        const m = meshes[i];
        m.visible = !(p.hideAt != null && t >= p.hideAt);
        if (!m.visible) return;
        p.pose(t, P, Q);
        m.matrix.compose(P, Q, S.set(...p.size));
        m.matrixWorldNeedsUpdate = true;
      });
    });
    // a span over water (`water: { y: 0.45, w, d, color }`): the canal between the banks, its clock kept with the timeline
    if (e.kind === "collapse" && e.mode === "span" && e.water) {
      const W = e.water === true ? {} : e.water, wy = W.y ?? 0.45;
      const geo = waterAttrs(new THREE.PlaneGeometry(W.w ?? (e.len ?? 14) + 1, W.d ?? 30, 8, 8).rotateX(-Math.PI / 2), { depth: W.depth ?? 2.5 });
      const wm = waterMaterial({ color: W.color || "#3f6f78", sky: W.sky || "#6f9aa0", toonGrad: prefabCtx?.toonGrad ?? null, deepAt: 1.5 }); // (a canal: dark, little sky in it)
      // (opaque: what lies in it is under it — a see-through sheet let the ink outlines of the drowned through)
      const wmesh = new THREE.Mesh(geo, wm);
      wmesh.position.copy(F.O).setY(wy); wmesh.quaternion.copy(F.Qy); wmesh.receiveShadow = true;
      noInk?.push(wmesh);
      scene.add(wmesh);
      actions.push((t) => setWaterTime([wm], t));
    }
    const C = F.O, col = lin(e.color || "#a19b92"), dk = e.dust ?? 1;
    const t0 = e.t ?? 0;
    // the creak: dust and grit sifting down from the line that is about to go
    if (plan.t0 < t0 - 0.2 && dk > 0) {
      const top = plan.pieces.filter((p) => p.heavy).map((p) => { p.pose(plan.t0, P, Q); return P.clone(); });
      timeline.push({ t: plan.t0, kind: "creak", at: [C.x, (top[0]?.y ?? 3), C.z], power: 0.6 });
      for (let b = plan.t0; b < t0; b += 0.12) {
        const p = top[Math.floor(rnd() * top.length)] || C;
        dust(rnd, b, V(p.x + lerpR(rnd, -1, 1), p.y - 0.2, p.z + lerpR(rnd, -1, 1)), 2, { spread: 0.3, s0: 0.12, s1: 0.6, alpha: 0.35, life: [1, 1.8], fall: true });
      }
    }
    timeline.push({ t: t0, kind: e.kind, at: [C.x, 0, C.z], power: 1 });
    // a buckling column puffs at its kink
    plan.pieces.forEach((p, i) => {
      if (p.kind !== "column" || i % 2 || !Number.isFinite(p.t0) || p.local(p.t0 + 0.5).q.equals(p.local(p.t0 - 1).q)) return;
      p.pose(p.t0 + 0.4, P, Q);
      dust(rnd, p.t0 + 0.15, P.clone(), 4, { spread: 0.25, s0: 0.2, s1: 1.0, alpha: 0.4, life: [1.2, 2.2] });
    });
    for (const im of plan.impacts) {
      const at = V(im.at[0], 0.2, im.at[1]);
      timeline.push({ t: im.t, kind: "collapse_impact", at: [at.x, 0, at.z], power: im.power });
      if (e.shake && shakes) shakes.push({ t: im.t, at, power: e.shake * im.power });
      if (im.panel) {
        // a facade panel breaks up where it lands: chunks of its own colour and a puff
        const pc = lin(im.panel.color).map((c) => c * 0.74), pp = im.piece, // (debris is lit brighter than the toon panel: matched by eye)
          Pl = new THREE.Vector3(), Ql = new THREE.Quaternion();
        pp.pose(im.t - 1e-3, Pl, Ql);
        const ax = V(1, 0, 0).applyQuaternion(Ql), yawL = Math.atan2(-ax.z, ax.x), thk = im.panel.th * lerpR(rnd, 0.82, 1.1);
        for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const o = V(u * im.panel.w / 4, v * im.panel.h / 4, 0).applyQuaternion(Ql);
          // (cracked where it lies, hardly apart: the bodies under it stay under it)
          deb.add("brick", { t: im.t, p0: [Pl.x + o.x * 1.01, thk / 2 + 0.03, Pl.z + o.z * 1.01], v: [o.x * 0.3, 0.35, o.z * 0.3], ground: 0, bounce: 0.05, slide: 0.1,
            scale: [im.panel.w / 2 - 0.035, thk * lerpR(rnd, 0.95, 1.05), im.panel.h / 2 - 0.035], spin: 0.5, yawRest: yawL + lerpR(rnd, -0.06, 0.06), color: pc.map((c) => c * lerpR(rnd, 0.9, 1.05)) });
        }
        rubble(rnd, im.t, at, 8, pc, { r: im.panel.w * 0.45, size: [0.05, 0.14], speed: 2.4 });
        if (dk > 0) dust(rnd, im.t, at, 7, { spread: im.panel.w * 0.4, s0: 0.5, s1: 2.4, alpha: 0.5 });
        continue;
      }
      const n = Math.round(14 * im.power);
      if (im.r) for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2; rubble(rnd, im.t, V(at.x + Math.cos(a) * im.r * 0.8, 0.1, at.z + Math.sin(a) * im.r * 0.8), 1, col); }
      else for (let i = 0; i < n; i++) { const u = rnd(); rubble(rnd, im.t, V(im.a[0] + (im.b[0] - im.a[0]) * u, 0.1, im.a[1] + (im.b[1] - im.a[1]) * u), 1, col, { r: 0.3 }); }
    }
  }
  return {
    kinds: COLLAPSE_KINDS,
    timeline,
    add,
    apply(t) { for (const f of actions) f(t); },
  };
}
