import * as THREE from "../vendor/three.module.js";

/**
 * Hair for rig v3 (cast `hair: "<style>"`, `hairColor: "#hex"`; `veil` uses the same shells).
 *
 * Every style here is ONE closed shell with a real thickness: it lies on the head from the crown to a hairline,
 * and where it is long it leaves the head (`dep`) and hangs. What hangs bends smoothly with the pose: each
 * vertex turns about the centre of the head by its own share of the hang group's turn (rig3.js `hangOn`: it
 * stays with the chest when the head nods and leans toward the real down), so the lengths never pass through
 * the head and there is no seam between what sits on the head and what hangs from it.
 *
 * Tails and plaits are tubes bound to a centre line; the line is rebuilt on every pose — stiff near the tie,
 * freer toward the tip, pulled toward the real down — and pushed off the head where it would enter it, so a
 * ponytail drapes over the crown in a deep bow. All of it is a pure function of the pose (seekable).
 *
 * Styles (HAIR_STYLES): short — buzz, side_part, slick_back, curly_top, receding, man_bun, pixie;
 * tied — top_bun, ponytail, braid, twin_braids; down — lob, long, long_wavy, curly_cloud.
 */

const DEG = Math.PI / 180;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const front = (pf) => Math.abs(pf) / Math.PI; // 0 front · 0.5 side · 1 back
const GEO = new Map();
const cached = (key, f) => {
  if (!GEO.has(key)) GEO.set(key, f());
  return GEO.get(key);
};

// curls: a smooth pattern of bumps over directions (unit vector in, about -1..1 out)
const AXES = [
  [0.31, 0.95, 0.0], [0.89, -0.2, 0.41], [-0.52, 0.33, 0.79], [-0.6, -0.7, 0.38], [0.2, 0.1, -0.97], [0.75, 0.55, -0.36], [-0.8, 0.5, -0.3],
].map(([x, y, z]) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
});
const blob = (x, y, z, f) => {
  let s = 0;
  AXES.forEach(([ax, ay, az], k) => (s += Math.cos(f * (ax * x + ay * y + az * z) + k * 1.7)));
  return s / 2.6;
};
const dirOf = (pf, u) => [Math.sin(u * DEG) * Math.sin(pf), Math.cos(u * DEG), Math.sin(u * DEG) * Math.cos(pf)];

// hairlines (degrees from the crown)
const crop = (pf) => 44 + 42 * smooth(0.12, 0.5, front(pf)) + 18 * smooth(0.5, 0.95, front(pf));
// a short cut tapers to a soft point at the nape instead of ending in a level line
const nape = (pf, d = 7) => d * bell(Math.abs(pf), Math.PI, 0.45);
const pulled = (pf) => 46 + 46 * smooth(0.12, 0.5, front(pf)) + 14 * smooth(0.5, 0.95, front(pf));
// long styles keep the cheeks clear (the face slides toward the camera, up to ~45° round the head): the hair on
// the head ends at this line in front, the hanging lengths start behind it
const faceLine = (pf) => 50 + 32 * smooth(0.1, 0.3, front(pf));
const hanging = (pf, long) => faceLine(pf) + (long(pf) - faceLine(pf)) * smooth(0.3, 0.42, front(pf));
// length of hang as an angle: `y` = where the tip ends (× R, head centre = 0) for a shell leaving the head at `dep`
const tipAt = (y, r, dep) => dep + ((r * Math.cos(dep * DEG) - y) / r) / DEG;

// Broad masses under the existing fringe and curls. Follow the comb direction around the head,
// then straighten down the lengths. Integer harmonics close the seam at the nape. Tapering at
// the pole keeps every meridian at the same crown point and avoids pinched highlights.
function lockRelief(name, phi, theta, drop = 0) {
  const crown = smooth(0.08, 0.72, theta);
  const sweep = name === "swept_crop" || name === "side_part" ? 0.52 : 0.23;
  const a = phi + sweep * Math.cos(theta) + 0.10 * Math.sin(2 * phi + theta) + 0.05 * Math.sin(drop * 2);
  const mass = 0.62 * Math.cos(7 * a) + 0.38 * Math.cos(10 * a + 0.85);
  const scale = name === "buzz" ? 0.004 : name.startsWith("curly") || name === "messy_zombie" ? 0.014 : 0.029;
  // One low parting and three broad ridges across the swept fringe.
  const swept = name === "swept_crop" || name === "side_part";
  const depth = name === "side_part" ? 0.014 : 0.037;
  const crest = swept ? depth * Math.pow(0.5 + 0.5 * Math.cos(6 * a + 0.75), 3) * Math.max(0, Math.cos(phi)) : 0;
  return crown * ((swept ? 0.58 : 1) * scale * (0.24 + mass) + crest) * (1 - 0.46 * smooth(0, 1.2, drop));
}

/** The older short hair caps in rig3 use radians and a fractional radius offset. */
export function filmHairCap(style, name) {
  return {
    ...style,
    bump: (phi, theta) => (style.bump?.(phi, theta) ?? 0) + lockRelief(name, phi, theta),
  };
}

function filmHairShell(spec, name) {
  return {
    ...spec,
    exactPose: true,
    ridge: (phi, u, h) => (spec.ridge?.(phi, u, h) ?? 0) + lockRelief(name, phi, u * DEG, h),
  };
}

/**
 * Shell spec (angles in degrees from the crown, lengths in head radii):
 *   r(pf, u)        outer radius where the hair lies on the head
 *   end(pf)         where it ends — past `dep` it hangs (1° = r·1° of length)
 *   start(pf)       where it starts (default 0 = the crown; more leaves a bald crown)
 *   dep             where it leaves the head (default: never)
 *   out(pf, h)      how far the hanging part moves outward (negative = in) at `h` below the head
 *   ridge(pf, u, h) small outward relief: strands, waves, curls, a parting
 *   thick           thickness of the hanging part (default 0.08)
 *   bend            degrees past `dep` over which the hang takes over (default 70)
 */
function shellGeometry(spec, R, segs = 72, rings = 26, underHat = false) {
  const dep = spec.dep ?? 999;
  const rIn = spec.rIn ?? 0.995;
  const thick = spec.thick ?? 0.08;
  const bend = spec.bend ?? 70;
  // under a hat the crown is pressed flat (no more than the hat's own radius above ~70°)
  const press = (u) => (underHat ? smooth(62, 82, u) : 1);
  const rOut = (pf, u) => {
    const r = spec.r(pf, u);
    return r > 1.105 ? 1.105 + (r - 1.105) * press(u) : r;
  };
  const ridge = (pf, u, h) => (spec.ridge ? spec.ridge(pf, u, h) * press(u) : 0);
  let crownOut = 0;
  for (let s = 0; s < segs; s++) crownOut += rOut(((s / segs) * 2 - 1) * Math.PI, 0) / segs;
  const point = (pf, u, inner, band = 1) => {
    const uu = Math.min(u, dep);
    let rad = inner ? rIn : u < 1e-6 ? crownOut : rIn + (rOut(pf, uu) + ridge(pf, uu, 0) - rIn) * band;
    let hx = rad * Math.sin(uu * DEG);
    let y = rad * Math.cos(uu * DEG);
    if (u > dep) {
      const r0 = rOut(pf, dep);
      const h = (u - dep) * DEG * r0;
      const o = (spec.out ? spec.out(pf, h) : 0) + ridge(pf, dep, h);
      const outer = r0 * Math.sin(dep * DEG) + o;
      hx = inner ? outer - (r0 - rIn + (thick - (r0 - rIn)) * smooth(0, 0.4, h)) : outer;
      y = r0 * Math.cos(dep * DEG) - h;
    }
    return [hx * Math.sin(pf) * R, y * R, hx * Math.cos(pf) * R];
  };
  const pos = [];
  const wts = [];
  const rows = 2 * (rings + 1);
  const bald = spec.start ? true : false;
  for (let j = 0; j < rows; j++) {
    const inner = j > rings;
    const k = inner ? rows - 1 - j : j;
    for (let s = 0; s < segs; s++) {
      const pf = (s / segs) * 2 * Math.PI - (s / segs > 0.5 ? 2 * Math.PI : 0);
      const e = spec.end(pf);
      const st = spec.start ? Math.min(spec.start(pf), e) : 0;
      const u = st + ((e - st) * k) / rings;
      // (a band that runs out to nothing — the front of a receding line — loses its thickness with it)
      pos.push(...point(pf, u, inner, spec.start ? smooth(0, 10, e - st) : 1));
      wts.push(smooth(dep, dep + bend, u));
    }
  }
  const idx = [];
  const last = bald ? rows : rows - 1;
  for (let j = 0; j < last; j++) {
    const j1 = (j + 1) % rows;
    for (let s = 0; s < segs; s++) {
      const s1 = (s + 1) % segs;
      const a = j * segs + s;
      const b = j * segs + s1;
      const c = j1 * segs + s;
      const d = j1 * segs + s1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.userData.hangW = new Float32Array(wts);
  g.userData.hangs = wts.some((w) => w > 0);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// Tubes bound to a centre line
// ---------------------------------------------------------------------------------------------------------------
function frames(pts, N0 = null) {
  const n = pts.length;
  const T = [];
  const N = [];
  const Bn = [];
  const q = new THREE.Quaternion();
  const t = new THREE.Vector3();
  const nn = (N0 ? N0.clone() : new THREE.Vector3(1, 0, 0));
  let prev = null;
  for (let i = 0; i < n; i++) {
    t.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    if (prev) nn.applyQuaternion(q.setFromUnitVectors(prev, t));
    nn.addScaledVector(t, -nn.dot(t)).normalize();
    T.push(t.clone());
    N.push(nn.clone());
    Bn.push(new THREE.Vector3().crossVectors(t, nn));
    prev = t.clone();
  }
  return { T, N, B: Bn };
}

/** a tube along `pts` (radius per point) → { pos, idx, ring } — ring[v] = the centre point it hangs on */
function tube(pts, radii, radial) {
  const n = pts.length;
  const { N, B } = frames(pts);
  const pos = [];
  const ring = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const p = pts[i].clone().addScaledVector(N[i], Math.cos(a) * radii[i]).addScaledVector(B[i], Math.sin(a) * radii[i]);
      pos.push(p.x, p.y, p.z);
      ring.push(i);
    }
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j;
      const b = i * radial + ((j + 1) % radial);
      idx.push(a, b, a + radial, b, b + radial, a + radial);
    }
  }
  const c0 = pos.length / 3;
  pos.push(pts[0].x, pts[0].y, pts[0].z, pts[n - 1].x, pts[n - 1].y, pts[n - 1].z);
  ring.push(0, n - 1);
  for (let j = 0; j < radial; j++) idx.push(c0, (j + 1) % radial, j, c0 + 1, (n - 1) * radial + j, (n - 1) * radial + ((j + 1) % radial));
  return { pos, idx, ring };
}

/** a ring round the centre line at point i (the tie of a tail) */
function tieRing(centre, i, rMajor, rMinor) {
  const { T, N, B } = frames(centre);
  const g = new THREE.TorusGeometry(rMajor, rMinor, 8, 18);
  const p = g.attributes.position;
  const pos = [];
  const ring = [];
  for (let v = 0; v < p.count; v++) {
    const x = p.getX(v);
    const y = p.getY(v);
    const z = p.getZ(v);
    const w = centre[i].clone().addScaledVector(N[i], x).addScaledVector(B[i], y).addScaledVector(T[i], z);
    pos.push(w.x, w.y, w.z);
    ring.push(i);
  }
  return { pos, idx: Array.from(g.index.array), ring };
}

/**
 * Tail spec: { path: [[x, y, z] × R, skull-local, from the tie], kind: "lock" | "plait", len (points),
 *              follow, kRoot, kTip, tieAt (0..1 along), tieR }
 * → { centre: [Vector3], radii: [number], geo: BufferGeometry with userData.ring / userData.local }
 */
function tailRest(spec, R) {
  const curve = new THREE.CatmullRomCurve3(spec.path.map((q) => new THREE.Vector3(q[0] * R, q[1] * R, q[2] * R)));
  const n = spec.kind === "plait" ? 120 : 40;
  const centre = curve.getSpacedPoints(n);
  const radii = [];
  const pieces = [];
  if (spec.kind === "plait") {
    const side = new THREE.Vector3(1, 0, 0);
    const out = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const w = spec.width ?? 1;
    for (let i = 0; i <= n; i++) radii.push(R * 0.13 * w);
    for (let k = 0; k < 3; k++) {
      const pts = [];
      const rr = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const close = 1 - 0.7 * smooth(0.8, 1, t);
        const ph = t * Math.PI * 2 * (spec.turns ?? 4.5) + (k * Math.PI * 2) / 3;
        tan.subVectors(centre[Math.min(n, i + 1)], centre[Math.max(0, i - 1)]).normalize();
        out.crossVectors(tan, side).normalize();
        pts.push(centre[i].clone().addScaledVector(side, Math.sin(ph) * R * 0.085 * w * close).addScaledVector(out, Math.sin(2 * ph) * R * 0.045 * w * close));
        rr.push(R * 0.082 * w * (1 - 0.45 * smooth(0.86, 1, t)) * (0.5 + 0.5 * smooth(0, 0.04, t)));
      }
      pieces.push(tube(pts, rr, 8));
    }
    // the tuft below the tie
    const tuftFrom = Math.round(n * 0.9);
    const tpts = centre.slice(tuftFrom);
    const trr = tpts.map((_, i) => R * 0.07 * w * (1 - 0.8 * (i / (tpts.length - 1))) + R * 0.02);
    const tt = tube(tpts, trr, 10);
    tt.ring = tt.ring.map((r) => r + tuftFrom);
    pieces.push(tt);
  } else {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      radii.push(R * (0.13 + 0.14 * smooth(0.1, 0.34, t)) * (1 - 0.86 * Math.pow(smooth(0.42, 1, t), 1.4)) * (0.6 + 0.4 * smooth(0, 0.05, t)));
    }
    // a lock = a few strands' worth of relief round the tube
    const lock = tube(centre, radii, 16);
    for (let v = 0; v < lock.ring.length - 2; v++) {
      const i = lock.ring[v];
      const a = ((v % 16) / 16) * Math.PI * 2;
      const bump = 1 + 0.07 * Math.cos(6 * a + i * 0.25);
      const c = centre[i];
      for (let d = 0; d < 3; d++) lock.pos[v * 3 + d] = c.getComponent(d) + (lock.pos[v * 3 + d] - c.getComponent(d)) * bump;
    }
    pieces.push(lock);
  }
  const ti = Math.round(n * (spec.tieAt ?? 0.1));
  pieces.push(tieRing(centre, ti, R * (spec.tieR ?? 0.15), R * 0.045));
  // one geometry; each vertex keeps its centre point and its place in that point's frame
  const pos = [];
  const idx = [];
  const ring = [];
  for (const p of pieces) {
    const base = pos.length / 3;
    pos.push(...p.pos);
    for (const k of p.idx) idx.push(k + base);
    ring.push(...p.ring);
  }
  const { T, N, B } = frames(centre);
  const local = new Float32Array(ring.length * 3);
  const v = new THREE.Vector3();
  for (let k = 0; k < ring.length; k++) {
    const i = ring[k];
    v.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]).sub(centre[i]);
    local[k * 3] = v.dot(N[i]);
    local[k * 3 + 1] = v.dot(B[i]);
    local[k * 3 + 2] = v.dot(T[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.userData.ring = Int32Array.from(ring);
  g.userData.local = local;
  return { centre, radii, geo: g, N0: N[0] };
}

// ---------------------------------------------------------------------------------------------------------------
// Pose followers
// ---------------------------------------------------------------------------------------------------------------
const _I = new THREE.Quaternion();
const _down = new THREE.Vector3(0, -1, 0);

/** a shell whose hanging share follows `h` (a hangOn group at the head centre): per-vertex turn by its weight */
function bendShell(mesh, h, exactPose, levels = 20) {
  const g = mesh.geometry;
  const W = g.userData.hangW;
  const P0 = g.attributes.position.array.slice();
  const N0 = g.attributes.normal.array.slice();
  const mats = Array.from({ length: levels }, () => new Float32Array(9));
  const qq = new THREE.Quaternion();
  const m4 = new THREE.Matrix4();
  const m3 = new THREE.Matrix3();
  const last = new THREE.Quaternion(2, 0, 0, 0);
  const orig = h.updateMatrix.bind(h);
  const apply = (e, x, y, z, o, k) => {
    o[k] = e[0] * x + e[3] * y + e[6] * z;
    o[k + 1] = e[1] * x + e[4] * y + e[7] * z;
    o[k + 2] = e[2] * x + e[5] * y + e[8] * z;
  };
  const a = new Float32Array(3);
  const b = new Float32Array(3);
  h.updateMatrix = function () {
    orig();
    const q = this.quaternion;
    // A tolerance would make a tiny change depend on which neighbouring frame was drawn last.
    if (exactPose ? last.equals(q) : Math.abs(last.dot(q)) > 0.9999995) return;
    last.copy(q);
    for (let l = 0; l < levels; l++) {
      qq.identity().slerp(q, l / (levels - 1));
      m3.setFromMatrix4(m4.makeRotationFromQuaternion(qq));
      mats[l].set(m3.elements);
    }
    const P = g.attributes.position.array;
    const Nn = g.attributes.normal.array;
    for (let v = 0; v < W.length; v++) {
      const k = v * 3;
      const w = W[v];
      if (w <= 0) continue;
      const f = w * (levels - 1);
      const l0 = Math.min(levels - 2, Math.floor(f));
      const t = f - l0;
      const e0 = mats[l0];
      const e1 = mats[l0 + 1];
      apply(e0, P0[k], P0[k + 1], P0[k + 2], a, 0);
      apply(e1, P0[k], P0[k + 1], P0[k + 2], b, 0);
      P[k] = a[0] + (b[0] - a[0]) * t;
      P[k + 1] = a[1] + (b[1] - a[1]) * t;
      P[k + 2] = a[2] + (b[2] - a[2]) * t;
      apply(e0, N0[k], N0[k + 1], N0[k + 2], a, 0);
      apply(e1, N0[k], N0[k + 1], N0[k + 2], b, 0);
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      const l = Math.hypot(x, y, z) || 1;
      Nn[k] = x / l;
      Nn[k + 1] = y / l;
      Nn[k + 2] = z / l;
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.normal.needsUpdate = true;
  };
}

/**
 * a tail whose centre line is rebuilt from the pose: `h` = a hangOn group with follow only (its turn = how far
 * the tail stays with the chest); each segment then turns toward the real down by k (kRoot at the tie … kTip at
 * the end), and no point comes nearer the head centre than `keep` (× R, plus its own radius) unless it lay
 * nearer at rest
 */
function bendTail(mesh, h, skull, rest, R, { kRoot = 0.3, kTip = 1, keep = 1.08, exactPose = false } = {}) {
  const g = mesh.geometry;
  const ring = g.userData.ring;
  const local = g.userData.local;
  const C = rest.centre;
  const n = C.length;
  const segs = [];
  const lens = [];
  const near = [];
  for (let i = 0; i < n; i++) {
    if (i < n - 1) {
      const s = new THREE.Vector3().subVectors(C[i + 1], C[i]);
      lens.push(s.length());
      segs.push(s);
    }
    near.push(Math.min(keep * R + rest.radii[i], C[i].length()));
  }
  const P = C.map((c) => c.clone());
  const orig = h.updateMatrix.bind(h);
  const ws = new THREE.Quaternion();
  const wp = new THREE.Vector3();
  const wsc = new THREE.Vector3();
  const gl = new THREE.Vector3();
  const dr = new THREE.Vector3();
  const G = new THREE.Quaternion();
  const Qi = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const N0 = new THREE.Vector3();
  const last = new THREE.Quaternion(2, 0, 0, 0);
  const lastG = new THREE.Vector3(9, 9, 9);
  h.updateMatrix = function () {
    orig();
    const Qf = this.quaternion;
    skull.matrixWorld.decompose(wp, ws, wsc);
    gl.copy(_down).applyQuaternion(ws.invert());
    if (exactPose ? last.equals(Qf) && gl.equals(lastG) : Math.abs(last.dot(Qf)) > 0.9999995 && gl.distanceToSquared(lastG) < 1e-10) return;
    last.copy(Qf);
    lastG.copy(gl);
    dr.copy(_down).applyQuaternion(Qf);
    G.setFromUnitVectors(dr, gl);
    P[0].copy(C[0]);
    for (let i = 0; i < n - 1; i++) {
      const t = i / (n - 2);
      Qi.copy(_I).slerp(G, kRoot + (kTip - kRoot) * smooth(0, 0.6, t)).multiply(Qf);
      s.copy(segs[i]).applyQuaternion(Qi);
      const p = P[i + 1].copy(P[i]).add(s);
      for (let it = 0; it < 2; it++) {
        const d = p.length();
        if (d < near[i + 1]) {
          p.multiplyScalar(near[i + 1] / d);
          s.subVectors(p, P[i]).setLength(lens[i]);
          p.copy(P[i]).add(s);
        }
      }
    }
    const f = frames(P, N0.copy(rest.N0).applyQuaternion(Qf));
    const pos = g.attributes.position.array;
    for (let k = 0; k < ring.length; k++) {
      const i = ring[k];
      const a = local[k * 3];
      const b = local[k * 3 + 1];
      const c = local[k * 3 + 2];
      pos[k * 3] = P[i].x + f.N[i].x * a + f.B[i].x * b + f.T[i].x * c;
      pos[k * 3 + 1] = P[i].y + f.N[i].y * a + f.B[i].y * b + f.T[i].y * c;
      pos[k * 3 + 2] = P[i].z + f.N[i].z * a + f.B[i].z * b + f.T[i].z * c;
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  };
}

/** a bun: a twisted knot of hair (rigid on the head) */
function bunGeometry(R, r) {
  return cached(`bun3_${R}_${r}`, () => {
    const g = new THREE.SphereGeometry(R * r, 28, 18);
    const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v);
      const y = p.getY(v);
      const z = p.getZ(v);
      const th = Math.acos(Math.max(-1, Math.min(1, y / (R * r))));
      const ph = Math.atan2(x, z);
      const k = 1 + 0.07 * Math.cos(3 * ph + 6 * th) * Math.sin(th);
      p.setXYZ(v, x * k, y * k, z * k);
    }
    g.computeVertexNormals();
    return g;
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------------------------------------------
const LONG_SIDE = -1.0; // where long hair ends at the sides (just above the shoulders) …
const LONG_BACK = -2.2; // … and at the back (between the shoulder blades)
const longTips = (r, dep, back = LONG_BACK, side = LONG_SIDE) => (pf) =>
  tipAt(side, r, dep) + (tipAt(back, r, dep) - tipAt(side, r, dep)) * smooth(0.5, 0.85, front(pf)) + 4 * Math.cos(9 * pf) * smooth(0.45, 0.6, front(pf));
const tiedCap = (part = false) => ({
  r: (pf, u) => 1.07 - (part ? 0.03 * bell(pf, 0, 0.09) * smooth(6, 20, u) * smooth(56, 44, u) : 0),
  end: pulled,
  ridge: (pf, u) => 0.005 * Math.cos(26 * pf) * smooth(10, 30, u),
});

export const HAIR_STYLES = {
  // --- short (men and women)
  buzz: { label: "buzz cut", who: "m", tint: 0.18, shell: { r: () => 1.034, end: (pf) => crop(pf) + 2 + nape(pf, 5), rIn: 0.996 } },
  side_part: {
    label: "side parting",
    who: "m",
    segs: 96,
    shell: {
      r: (pf, u) => 1.07 + 0.065 * bell(pf, -0.35, 0.9) * bell(u, 38, 28) - 0.032 * bell(pf, 0.62, 0.1) * smooth(6, 20, u) * smooth(76, 56, u),
      end: (pf) => 42 + 44 * smooth(0.12, 0.5, front(pf)) + 18 * smooth(0.5, 0.95, front(pf)) + 9 * bell(pf, -0.25, 0.35) + nape(pf),
      ridge: (pf, u) => 0.006 * Math.cos(26 * pf) * smooth(10, 30, u),
    },
  },
  slick_back: {
    label: "combed back",
    who: "m",
    shell: {
      r: (pf, u) => 1.06 + 0.055 * bell(u, 50, 32) + 0.02 * smooth(0.5, 1, front(pf)) * bell(u, 82, 30),
      end: (pf) => 36 + 50 * smooth(0.1, 0.5, front(pf)) + 22 * smooth(0.5, 0.95, front(pf)) + nape(pf),
      ridge: (pf, u) => 0.009 * Math.cos(22 * pf) * smooth(4, 18, u) * smooth(1, 0.55, front(pf)),
    },
  },
  curly_top: {
    label: "curly top, short sides",
    who: "m",
    segs: 88,
    rings: 30,
    shell: {
      r: (pf, u) => 1.035 + 0.08 * smooth(80, 40, u),
      end: (pf) => 46 + 38 * smooth(0.12, 0.5, front(pf)) + 22 * smooth(0.5, 0.95, front(pf)) + 3 * Math.cos(10 * pf) + nape(pf, 5),
      ridge: (pf, u) => {
        const [x, y, z] = dirOf(pf, u);
        return 0.038 * blob(x, y, z, 13) * smooth(82, 46, u);
      },
    },
  },
  receding: {
    label: "receding, bald crown",
    who: "m",
    shell: {
      r: () => 1.045,
      start: (pf) => 52 + 70 * smooth(0.48, 0.12, front(pf)),
      end: (pf) => crop(pf) + 4,
      ridge: (pf, u) => 0.005 * Math.cos(30 * pf) * smooth(40, 70, u),
    },
  },
  man_bun: { label: "tied back, small bun", who: "m", shell: tiedCap(), bun: { at: [0, 0.84, -0.8], r: 0.27, squash: [1, 0.86, 1] } },
  pixie: {
    label: "pixie cut",
    who: "f",
    segs: 88,
    shell: {
      r: (pf, u) => 1.08 + 0.05 * bell(pf, -0.3, 0.8) * bell(u, 40, 30),
      end: (pf) => 46 + 38 * smooth(0.12, 0.5, front(pf)) + 12 * smooth(0.5, 0.95, front(pf)) + 15 * bell(pf, -0.4, 0.38) + 3 * Math.cos(13 * pf),
      ridge: (pf, u) => 0.012 * Math.cos(17 * pf + 0.05 * u) * smooth(20, 50, u),
    },
  },
  // --- tied
  top_bun: { label: "top bun", who: "f", shell: tiedCap(), bun: { at: [0, 1.13, -0.16], r: 0.4, squash: [1, 0.78, 1] } },
  ponytail: {
    label: "ponytail",
    who: "f",
    shell: tiedCap(),
    tails: [{ kind: "lock", path: [[0, 0.56, -0.62], [0, 0.72, -0.9], [0, 0.8, -1.2], [0, 0.42, -1.5], [0, -0.3, -1.52], [0, -0.9, -1.36]], follow: 0.75, kRoot: 0.4, kTip: 1, tieAt: 0.1, tieR: 0.15 }],
  },
  braid: {
    label: "plait down the back",
    who: "f",
    shell: tiedCap(),
    tails: [{ kind: "plait", path: [[0, 0.3, -0.9], [0, -0.3, -1.06], [0, -0.95, -0.84], [0, -1.62, -0.7]], follow: 0.85, kRoot: 0.6, kTip: 1, tieAt: 0.88, tieR: 0.1 }],
  },
  twin_braids: {
    label: "two plaits",
    who: "f",
    shell: tiedCap(true),
    tails: [1, -1].map((sx) => ({
      kind: "plait",
      width: 0.8,
      turns: 3.5,
      path: [[sx * 0.6, -0.2, -0.86], [sx * 0.72, -0.75, -0.94], [sx * 0.74, -1.3, -0.84], [sx * 0.7, -1.78, -0.7]],
      follow: 0.85,
      kRoot: 0.6,
      kTip: 1,
      tieAt: 0.88,
      tieR: 0.085,
    })),
  },
  // --- worn down
  lob: {
    label: "chin-length bob with a fringe",
    who: "f",
    hang: [0.6, 0.35],
    shell: {
      dep: 100,
      r: (pf, u) => 1.1 + 0.02 * bell(u, 40, 30),
      end: (pf) => {
        const line = Math.max(faceLine(pf), 62 * (1 - smooth(0.11, 0.19, front(pf))));
        return line + (tipAt(-0.8, 1.1, 100) + 5 * smooth(0.6, 1, front(pf)) - line) * smooth(0.3, 0.42, front(pf));
      },
      out: (pf, h) => 0.05 * h - 0.12 * smooth(0.35, 0.65, h),
      ridge: (pf, u, h) => 0.01 * Math.cos(20 * pf) * smooth(40, 90, u),
      thick: 0.09,
    },
  },
  long: {
    label: "long, straight",
    who: "f",
    hang: [0.6, 0.75],
    shell: {
      dep: 100,
      r: () => 1.09,
      end: (pf) => hanging(pf, longTips(1.09, 100)),
      out: (pf, h) => -0.22 * smooth(0.55, 0.9, front(pf)) * h + 0.05 * h * (1 - smooth(0.55, 0.9, front(pf))),
      ridge: (pf, u, h) => 0.018 * Math.cos(12 * pf) * smooth(0, 1, h) + 0.005 * Math.cos(30 * pf) * smooth(20, 60, u),
      thick: 0.09,
    },
  },
  long_wavy: {
    label: "long, wavy",
    who: "f",
    hang: [0.6, 0.75],
    shell: {
      dep: 100,
      r: (pf, u) => 1.1 + 0.02 * bell(u, 70, 30),
      end: (pf) => hanging(pf, longTips(1.1, 100, -2.0)),
      out: (pf, h) => -0.2 * smooth(0.55, 0.9, front(pf)) * h + 0.07 * h * (1 - smooth(0.55, 0.9, front(pf))) + 0.06 * Math.sin(h * 4.2 + pf) * smooth(0.1, 0.6, h),
      ridge: (pf, u, h) => 0.026 * Math.cos(11 * pf + 1.6 * h) * smooth(0, 0.8, h) + 0.006 * Math.cos(28 * pf) * smooth(20, 60, u),
      thick: 0.1,
    },
  },
  curly_cloud: {
    label: "curly, full",
    who: "f",
    segs: 88,
    rings: 30,
    hang: [0.4, 0.2],
    shell: {
      dep: 96,
      r: (pf, u) => 1.16 + 0.1 * smooth(0.15, 0.45, front(pf)) * bell(u, 95, 35),
      end: (pf) => faceLine(pf) - 2 + (tipAt(-0.82, 1.2, 96) - faceLine(pf)) * smooth(0.3, 0.42, front(pf)) + 3 * Math.cos(11 * pf),
      out: (pf, h) => 0.12 * h,
      ridge: (pf, u, h) => {
        const [x, y, z] = dirOf(pf, Math.min(u, 96) + h * 40);
        return 0.04 * blob(x, y, z, 13) * smooth(4, 20, u);
      },
      thick: 0.14,
      bend: 50,
    },
  },
};

// the veil's shell (rig3.js addHeadwear): over the crown, falling to the shoulders at the sides and to the
// shoulder blades behind, soft folds widening toward the hem
const VEIL = {
  dep: 96,
  r: (pf, u) => 1.085 + 0.02 * bell(u, 60, 30),
  end: (pf) => 40 + (tipAt(-1.75, 1.085, 96) - 40) * smooth(0.28, 0.42, front(pf)) + (tipAt(-2.3, 1.085, 96) - tipAt(-1.75, 1.085, 96)) * smooth(0.45, 0.9, front(pf)),
  out: (pf, h) => 0.16 * h * (1 - smooth(0.6, 0.95, front(pf))) + 0.04 * h,
  ridge: (pf, u, h) => 0.05 * Math.sin(7 * pf) * smooth(0, 1.2, h),
  thick: 0.035,
  rIn: 1.0,
};

export const hasHair3 = (name) => !!HAIR_STYLES[name];

/**
 * Build a style on the skull. `toon(hex, extra)` makes the material, `hangOn(pivot, follow, gravity, away)` the
 * group that follows the chest and the real down (rig3.js).
 */
export function buildHair3(skull, cfg, R, toon, hangOn, cinematic = false) {
  const style = HAIR_STYLES[cfg.hair];
  if (!style) return false;
  // (a buzz cut lets the scalp show through: its colour is mixed a little toward the skin)
  const hex = style.tint ? "#" + new THREE.Color(cfg.hairColor || "#1c1c1e").lerp(new THREE.Color(0xdcdad5), style.tint).getHexString() : cfg.hairColor || "#1c1c1e";
  const mat = toon(hex, { side: THREE.DoubleSide });
  const under = !!cfg.hat;
  const shell = cinematic ? filmHairShell(style.shell, cfg.hair) : style.shell;
  const key = `${cfg.hair}${under ? "_u" : ""}${cinematic ? "_film" : ""}`;
  addShell(skull, R, shell, key, mat, hangOn, style.hang, style.segs, style.rings, under);
  if (style.bun) {
    const b = new THREE.Mesh(bunGeometry(R, style.bun.r), mat);
    b.position.set(style.bun.at[0] * R, style.bun.at[1] * R, style.bun.at[2] * R);
    b.scale.set(...style.bun.squash);
    // turned so its flat side lies on the head
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.position.clone().normalize());
    b.castShadow = true;
    const tie = new THREE.Mesh(cached(`buntie_${R}_${style.bun.r}`, () => new THREE.TorusGeometry(R * style.bun.r * 0.62, R * 0.04, 8, 20)), mat);
    tie.position.copy(b.position).multiplyScalar(0.86);
    tie.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.position.clone().normalize());
    tie.castShadow = true;
    skull.add(b, tie);
  }
  (style.tails || []).forEach((t, k) => {
    const rest = cached(`tail3_${cfg.hair}_${k}_${R}`, () => tailRest(t, R));
    const geo = rest.geo.clone();
    geo.userData = rest.geo.userData;
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.frustumCulled = false;
    skull.add(m);
    bendTail(m, hangOn(new THREE.Vector3(), t.follow, 0), skull, rest, R, { kRoot: t.kRoot, kTip: t.kTip, exactPose: cinematic });
  });
  return true;
}

/** the veil (cast `veil: "#hex"`) */
export function buildVeil3(skull, hex, R, toon, hangOn) {
  addShell(skull, R, VEIL, "veil", toon(hex, { side: THREE.DoubleSide }), hangOn, [0.7, 0.6], 80, 30, false);
}

function addShell(skull, R, spec, key, mat, hangOn, hang = [0.6, 0.4], segs = 72, rings = 26, under = false) {
  const rest = cached(`shell3_${key}_${R}`, () => shellGeometry(spec, R, segs, rings, under));
  let geo = rest;
  if (rest.userData.hangs) {
    geo = rest.clone();
    geo.userData = rest.userData;
  }
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  skull.add(m);
  if (rest.userData.hangs) {
    m.frustumCulled = false;
    bendShell(m, hangOn(new THREE.Vector3(), hang[0], hang[1]), spec.exactPose);
  }
  return m;
}
