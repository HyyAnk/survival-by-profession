  // ---- H2-E032 engine pass B (robots, 2026-11-09)
  // ROBOTS (guide/robots.md): sentinel (floor turret out of a hatch), gun_arm (6-axis wall arm with a gun / gripper, unfolds from a
  // wall recess), turret_dome (gate / shore dome, rows, folds open), robot_dog (four-legged robot: gaits, limp, stop, sit, siren,
  // carried), drone (quadcopter with a loudspeaker: flight, ring, card, burst), tablet app turret_ui. All machines are drawn with a
  // small 3-D kit (convex meshes, flat shading by face, bold ink silhouette, thin panel seams) seen from the plate's own camera (the
  // ground line gives the horizon: elevation / azimuth per object), so a turret turning reads from any side at any size.
  // Aimed fire: every round goes AT a target (a crowd member it then kills, an actor, an object, a point) — scheduled at mount, the
  // head / arm follows its targets through a servo (lag, overshoot, settle). Mount = H2_E025.mount chain (no-op without these types).
  let H2_E032B = null;
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const RBC = { green: "#59e08a", red: "#ff3b2f", amber: "#ffb43a", off: "#2b3035", blue: "#4fb6ff", white: "#eef6ff", orange: "#ff8a1e", cyan: "#5fe3ff" };
    const eyeHex = (c) => RBC[c] || c || RBC.green;
    const stepK = (k, t, d0) => { if (k == null) return d0; if (!Array.isArray(k)) return k; let v = d0; for (const q of k) if (t >= q[0]) v = q[1]; return v; };
    const smK = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0)); // number or smooth keys [[t, v]]
    const ranges = (r) => (!r ? [] : Array.isArray(r[0]) ? r : typeof r[0] === "number" && r.length === 2 ? [r] : []);
    const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
    const backEase = (u) => { const c1 = 1.55, c3 = c1 + 1, x = u - 1; return u <= 0 ? 0 : u >= 1 ? 1 : 1 + c3 * x * x * x + c1 * x * x; }; // servo overshoot
    const HID = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; }; // private fields stay out of JSON
    const segU = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
    // ---------------------------------------------------------------- 3-D kit
    const v3 = {
      add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
      dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      len: (a) => Math.hypot(a[0], a[1], a[2]), lerp: (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u],
    };
    v3.norm = (a) => { const l = v3.len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }; // yaw: +z turns toward +x
    const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; }; // pitch: +z tips up
    const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }; // roll: +x turns toward +y
    const MM = (A, B) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return o; };
    const MV = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]];
    const TF = (R, t) => ({ R: R || I3, t: t || [0, 0, 0] });
    const TT = (A, B) => ({ R: MM(A.R, B.R), t: v3.add(MV(A.R, B.t), A.t) }); // A ∘ B
    const TP = (T, p) => v3.add(MV(T.R, p), T.t);
    // the frame whose +z runs from a to b (length scaled into z: a unit mesh along z becomes the segment a → b)
    function TAB(a, b, upHint) {
      const d = v3.sub(b, a), L = v3.len(d) || 1e-6, z = v3.mul(d, 1 / L);
      let x = v3.cross(upHint || [0, 1, 0], z); if (v3.len(x) < 1e-4) x = v3.cross([1, 0, 0], z); x = v3.norm(x);
      const y = v3.cross(z, x);
      return { R: [x[0], y[0], z[0] * L, x[1], y[1], z[1] * L, x[2], y[2], z[2] * L], t: a };
    }
    const MESH = new Map();
    const memo = (k, fn) => { let m = MESH.get(k); if (!m) { m = fn(); MESH.set(k, m); } return m; };
    const mkMesh = (v, f) => ({ v, f, c: v.reduce((a, p) => [a[0] + p[0] / v.length, a[1] + p[1] / v.length, a[2] + p[2] / v.length], [0, 0, 0]) });
    const ring = (n) => [...Array(n).keys()];
    // frustum along +y (r0 at y0, r1 at y1)
    const mCyl = (r0, r1, y0, y1, n) => memo(`cy${r0}|${r1}|${y0}|${y1}|${n}`, () => { const v = []; for (const [r, y] of [[r0, y0], [r1, y1]]) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI; v.push([r * Math.cos(a), y, r * Math.sin(a)]); } const f = ring(n).map((i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i]); f.push(ring(n).map((i) => n + i), ring(n).map((i) => i)); return mkMesh(v, f); });
    // frustum along +z (r0 at z0, r1 at z1)
    const mCylZ = (r0, r1, z0, z1, n) => memo(`cz${r0}|${r1}|${z0}|${z1}|${n}`, () => { const v = []; for (const [r, z] of [[r0, z0], [r1, z1]]) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI + Math.PI / n; v.push([r * Math.cos(a), r * Math.sin(a), z]); } const f = ring(n).map((i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i]); f.push(ring(n).map((i) => n + i), ring(n).map((i) => i)); return mkMesh(v, f); });
    // frustum along +x
    const mCylX = (r0, r1, x0, x1, n) => memo(`cx${r0}|${r1}|${x0}|${x1}|${n}`, () => { const v = []; for (const [r, x] of [[r0, x0], [r1, x1]]) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI + Math.PI / n; v.push([x, r * Math.cos(a), r * Math.sin(a)]); } const f = ring(n).map((i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i]); f.push(ring(n).map((i) => n + i), ring(n).map((i) => i)); return mkMesh(v, f); });
    const mBox = (x0, x1, y0, y1, z0, z1) => memo(`bx${x0}|${x1}|${y0}|${y1}|${z0}|${z1}`, () => mkMesh([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]]));
    // a (y, z) profile (convex, in order) extruded along x from x0 to x1
    const mExtX = (key, prof, x0, x1) => memo(`ex${key}|${x0}|${x1}`, () => { const n = prof.length, v = []; for (const x of [x0, x1]) for (const [y, z] of prof) v.push([x, y, z]); const f = ring(n).map((i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i]); f.push(ring(n).map((i) => n + i), ring(n).map((i) => i)); return mkMesh(v, f); });
    // an (x, y) profile extruded along z
    const mExtZ = (key, prof, z0, z1) => memo(`ez${key}|${z0}|${z1}`, () => { const n = prof.length, v = []; for (const z of [z0, z1]) for (const [x, y] of prof) v.push([x, y, z]); const f = ring(n).map((i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i]); f.push(ring(n).map((i) => n + i), ring(n).map((i) => i)); return mkMesh(v, f); });
    // a dome (y ≥ 0) of radius r; side 0 = whole, +1 = the half x ≥ 0, −1 = the half x ≤ 0
    const mDome = (r, side, nl, nt) => memo(`dm${r}|${side}|${nl}|${nt}`, () => {
      const v = [], f = [], lon = [];
      for (let i = 0; i <= (side ? nl : nl - 1); i++) lon.push(side ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) + (i / nl) * Math.PI : (i / nl) * 2 * Math.PI);
      const L = lon.length, id = (j, i) => j * L + i;
      for (let j = 0; j < nt; j++) { const ph = (j / nt) * (Math.PI / 2); for (const a of lon) v.push([r * Math.cos(ph) * Math.cos(a), r * Math.sin(ph), r * Math.cos(ph) * Math.sin(a)]); }
      const top = v.length; v.push([0, r, 0]);
      const wrapI = side ? L - 1 : L;
      for (let j = 0; j < nt - 1; j++) for (let i = 0; i < wrapI; i++) f.push([id(j, i), id(j, (i + 1) % L), id(j + 1, (i + 1) % L), id(j + 1, i)]);
      for (let i = 0; i < wrapI; i++) f.push([id(nt - 1, i), id(nt - 1, (i + 1) % L), top]);
      f.push(ring(L).map((i) => id(0, i)).reverse()); // base
      if (side) { const cut = []; for (let j = 0; j < nt; j++) cut.push(id(j, 0)); cut.push(top); for (let j = nt - 1; j >= 0; j--) cut.push(id(j, L - 1)); f.push(cut); } // the flat cut
      return mkMesh(v, f);
    });
    // ---- the view: a local orthographic camera at the object's screen point (azimuth / elevation of the plate camera's ray)
    const RB_F = 1300; // px: the plate camera's focal length (plates_meta[plate].focal overrides)
    const rbF = (S) => (plateMeta(S.plate).focal || RB_F);
    function rbHz(S) { const m = plateMeta(S.plate); if (m.horizon != null) return m.horizon; const g = m.ground; if (!g || g.length < 2) return null; const [[y1, p1], [y2, p2]] = g; if (Math.abs(p2 - p1) < 0.5) return null; return y1 - (p1 * (y2 - y1)) / (p2 - p1); }
    function rbAngles(S, o, x, y) {
      const F = rbF(S), yh = rbHz(S);
      const el = o.el != null ? o.el : yh == null || Math.abs(y - yh) > 2.5 * F || yh < -150 || yh > 1350 ? 12 : clamp(Math.atan2(y - yh, F) / D2R, -40, 55); // a flat ground (a section view) / a horizon far off the frame (a near-frontal painting) = mild 12°
      const az = o.az != null ? o.az : clamp(Math.atan2(x - 960, F) / D2R, -45, 45);
      return { az: az * D2R, el: el * D2R };
    }
    function view3(az, el, s, ox, oy) {
      const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
      return { s, ox, oy, r: [ca, 0, sa], u: [sa * se, ce, -ca * se], v: [-sa * ce, se, ca * ce] };
    }
    const PJ = (V, p) => [V.ox + V.s * (p[0] * V.r[0] + p[2] * V.r[2]), V.oy - V.s * (p[0] * V.u[0] + p[1] * V.u[1] + p[2] * V.u[2])];
    const DEPTH = (V, p) => v3.dot(p, V.v);
    const LIGHT = v3.norm([-0.42, 0.84, 0.5]);
    // world (plate camera frame, figure units: X right, Y up, Z toward the camera) of a FLOOR point on screen
    const W0 = (S, x, y, s) => { const sc = s || scaleAt(S.plate, y, x), F = rbF(S); return [(x - 960) / sc, 0, -F / sc]; };
    function yForScale(S, sc) { const g = plateMeta(S.plate).ground; if (!g || g.length < 2) return null; const [[y1, p1], [y2, p2]] = g; if (Math.abs(p2 - p1) < 0.5) return null; return y1 + ((sc * 100 - p1) * (y2 - y1)) / (p2 - p1); }
    const aimAng = (P, Q) => { const dx = Q[0] - P[0], dy = Q[1] - P[1], dz = Q[2] - P[2]; return [Math.atan2(dx, dz) / D2R, Math.atan2(dy, Math.hypot(dx, dz)) / D2R]; };
    const dirOf = (yaw, pitch) => { const y = yaw * D2R, p = pitch * D2R; return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; };
    // ---- draw lists: parts (convex meshes) split by an optional plane (floor / wall) into back | front, plus mid cmds between them
    const pd = (q, close = true) => (q.length ? "M" + q.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + (close ? "Z" : "") : "");
    function hull2(P) {
      const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
      for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
      for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
      up.pop(); lo.pop(); return lo.concat(up);
    }
    function clipPoly(P, n, d0, front) {
      const out = [], sd = (p) => (v3.dot(n, p) - d0) * (front ? 1 : -1);
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = sd(a), db = sd(b); if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) out.push(v3.lerp(a, b, da / (da - db))); }
      return out;
    }
    const DL = (V, plane) => ({ V, plane, back: [], mid: [], front: [] });
    const sideOf = (D, p) => (!D.plane ? "front" : v3.dot(D.plane.n, p) - D.plane.d >= 0 ? "front" : "back");
    // o: { fill, smooth (no seams: round bodies), lw (ink units), seam, z (depth bias), op, ink: false, flat (no shading), only: "front"|"back" }
    function addMesh(D, M, T, o) {
      const V = D.V, P = M.v.map((p) => TP(T, p)), cw = TP(T, M.c), res = {};
      const sides = D.plane ? (o.only ? [o.only] : ["back", "front"]) : ["front"];
      const faces = [];
      for (const f of M.f) {
        const poly = f.map((i) => P[i]); let n = [0, 0, 0];
        for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; n = v3.add(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]); } // Newell
        const fc = poly.reduce((a, p) => v3.add(a, v3.mul(p, 1 / poly.length)), [0, 0, 0]);
        if (v3.dot(n, v3.sub(fc, cw)) < 0) n = v3.mul(n, -1);
        const ln = v3.len(n); if (ln < 1e-9) continue; n = v3.mul(n, 1 / ln);
        if (v3.dot(n, V.v) <= 0.003) continue;
        faces.push({ poly, n });
      }
      const sw0 = Math.max(0.45, (o.seam ?? 0.55) * V.s), swI = Math.max(o.minLw ?? 1.15, (o.lw ?? 1.9) * V.s);
      for (const side of sides) {
        let part = null;
        for (const F of faces) {
          let poly = F.poly;
          if (D.plane) { poly = clipPoly(poly, D.plane.n, D.plane.d, side === "front"); if (poly.length < 3) continue; }
          if (!part) { part = res[side] = { z: DEPTH(V, cw) + (o.z || 0), cmds: [], verts: [] }; D[side].push(part); }
          const k = o.flat ? 1 : (o.amb ?? 0.6) + 0.5 * Math.max(0, v3.dot(F.n, LIGHT)) + 0.07 * v3.dot(F.n, V.v);
          const fill = o.flat ? o.fill : shadeHex(o.fill, k), q = poly.map((p) => PJ(V, p));
          part.verts.push(...q);
          part.cmds.push({ d: pd(q), fill, stroke: o.smooth ? fill : shadeHex(o.fill, k * 0.58), sw: o.smooth ? 0.5 : sw0, op: o.op });
        }
        if (part && o.ink !== false) part.cmds.push({ d: pd(hull2(part.verts)), fill: "none", stroke: o.inkCol || INK, sw: swI, op: o.op });
      }
      return res;
    }
    const decal = (D, res, p, cmd) => { const part = res && res[sideOf(D, p)]; if (part) part.cmds.push(cmd); };
    function circ3(D, res, c, n, r, cmd, N = 14) { // a disc / ring on a surface (c, n in the draw frame); hidden when its face turns away
      if (v3.dot(n, D.V.v) <= 0.02) return false;
      const b1 = v3.norm(Math.abs(n[1]) < 0.9 ? v3.cross(n, [0, 1, 0]) : v3.cross(n, [1, 0, 0])), b2 = v3.cross(n, b1), q = [];
      for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI; q.push(PJ(D.V, v3.add(c, v3.add(v3.mul(b1, r * Math.cos(a)), v3.mul(b2, r * Math.sin(a)))))); }
      decal(D, res, c, { ...cmd, d: pd(q) }); return true;
    }
    const line3 = (D, res, a, b, cmd) => { const p = PJ(D.V, a), q = PJ(D.V, b); decal(D, res, v3.lerp(a, b, 0.5), { fill: "none", ...cmd, d: `M${f1(p[0])},${f1(p[1])}L${f1(q[0])},${f1(q[1])}` }); };
    const faceOn = (D, n) => v3.dot(n, D.V.v) > 0.02;
    function setCmd(e, c) {
      e.setAttribute("d", c.d); e.setAttribute("fill", c.fill || "none"); e.setAttribute("stroke", c.stroke || "none");
      e.setAttribute("stroke-width", f2(c.sw || 0)); e.setAttribute("opacity", c.op == null ? 1 : f3(c.op));
    }
    function flushPool(E, key, G, cmds) {
      const pool = (E[key] ||= []); let i = 0;
      for (const c of cmds) { let e = pool[i]; if (!e) { e = el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, G); pool.push(e); } setCmd(e, c); i++; }
      for (; i < pool.length; i++) pool[i].setAttribute("d", "");
    }
    const sortCmds = (parts) => parts.sort((a, b) => a.z - b.z).flatMap((p) => p.cmds);
    function flushDL(E, D) { flushPool(E, "pB", E.GB, sortCmds(D.back)); flushPool(E, "pM", E.GM, D.mid); flushPool(E, "pF", E.GF, sortCmds(D.front)); }
    function baseMake(g, o, id, opts = {}) {
      const S = o._stage, E = { G: el("g", {}, g) };
      if (opts.clip) { E.cid = ("rbc" + id).replace(/[^\w-]/g, ""); const defs = el("defs", {}, E.G), cp = el("clipPath", { id: E.cid }, defs); E.cpp = el("path", { d: "" }, cp); }
      E.GB = el("g", E.cid ? { "clip-path": `url(#${E.cid})` } : {}, E.G); E.GM = el("g", {}, E.G); E.GF = el("g", {}, E.G);
      E.FXG = el("g", {}, S && S.front ? S.front : E.G);
      return E;
    }
    const hideE = (E) => { E.G.setAttribute("opacity", 0); if (E.FXG) E.FXG.setAttribute("opacity", 0); };
    const showE = (E) => { E.G.setAttribute("opacity", 1); if (E.FXG) E.FXG.setAttribute("opacity", 1); };

    // ---------------------------------------------------------------- shared gun effects (flash, tracers, brass, smoke, sparks, dust)
    function fxMake(G, nb) {
      const X = { st: [], co: [], ha: [], tr: [], br: [], sm: [], sp: [], du: [] };
      for (let i = 0; i < 18; i++) X.sm.push(el("circle", { fill: "#cfcac0", opacity: 0 }, G));
      for (let i = 0; i < 12; i++) X.du.push(el("circle", { fill: "#b9b1a1", opacity: 0 }, G));
      for (let i = 0; i < (nb || 2); i++) { X.ha.push(el("circle", { fill: "#ffd77a", opacity: 0 }, G)); X.st.push(el("path", { fill: "#ffc23a", stroke: "#f07d1a", "stroke-width": 1, "stroke-linejoin": "round", opacity: 0 }, G)); X.co.push(el("path", { fill: "#fffbe6", opacity: 0 }, G)); }
      for (let i = 0; i < 10; i++) X.tr.push({ o: el("path", { fill: "none", stroke: "#ffb347", "stroke-linecap": "round", opacity: 0 }, G), i: el("path", { fill: "none", stroke: "#fff6c8", "stroke-linecap": "round", opacity: 0 }, G) });
      for (let i = 0; i < 30; i++) X.br.push(el("rect", { fill: "#d9a63a", stroke: "#6b4a12", opacity: 0 }, G));
      for (let i = 0; i < 18; i++) X.sp.push(el("path", { fill: "none", stroke: "#ffe08a", "stroke-linecap": "round", opacity: 0 }, G));
      return X;
    }
    function starPath(p, dir, sz, seed) { // the gunfire muzzle star (bigger forward)
      const r = rng(hash(seed)), N = 9; let d = "";
      for (let i = 0; i < N * 2; i++) {
        const th = (i / (N * 2)) * Math.PI * 2, out = i % 2 === 0, fwd = Math.max(0, Math.cos(th)), len = out ? 3 + 6 * fwd * fwd + 2.4 * r() : 1.4 + 0.6 * fwd;
        const lx = Math.cos(th) * len * (out ? 1 + 1.2 * fwd : 1), ly = Math.sin(th) * len * 0.62;
        d += (i ? " L" : "M") + f1(p[0] + (lx + 2) * sz * dir[0] - ly * sz * dir[1]) + "," + f1(p[1] + (lx + 2) * sz * dir[1] + ly * sz * dir[0]);
      }
      return d + " Z";
    }
    const lastIdx = (rs, t) => { let lo = 0, hi = rs.length - 1, ans = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (rs[m].t <= t) { ans = m; lo = m + 1; } else hi = m - 1; } return ans; };
    // M: per barrel { p: [x, y], dir: [dx, dy] (screen unit), k: px per unit, round: bool (end-on: a round flash) }; ej: { p, k, side: ±1, floor }
    function fxFire(X, o, t, S, M, ej, on) {
      const rs = (on && o._rounds) || [], li = lastIdx(rs, t), sz0 = o.flash ?? 1;
      // flashes per barrel
      X.st.forEach((e, b) => {
        let a = -1; for (let i = li; i >= 0 && i > li - 6; i--) if (rs[i].b === b || M.length === 1) { a = i; break; }
        const age = a >= 0 ? t - rs[a].t : 99, m = M[b] || M[0];
        if (!m || age > 0.055) { e.setAttribute("opacity", 0); X.co[b].setAttribute("opacity", 0); X.ha[b].setAttribute("opacity", 0); return; }
        const sz = sz0 * 1.25 * m.k * (m.round ? 0.8 : 1), dir = m.dir;
        if (m.round) { let d = ""; const r = rng(hash("rf" + a)); for (let i = 0; i < 16; i++) { const th = (i / 16) * 6.283, L = (i % 2 ? 3 : 7 + 3 * r()) * sz; d += (i ? "L" : "M") + f1(m.p[0] + Math.cos(th) * L) + "," + f1(m.p[1] + Math.sin(th) * L); } e.setAttribute("d", d + "Z"); }
        else e.setAttribute("d", starPath(m.p, dir, sz, "sf" + a + (o.id || o.type)));
        e.setAttribute("opacity", 1);
        const cx = m.p[0] + (m.round ? 0 : 3 * sz * dir[0]), cy = m.p[1] + (m.round ? 0 : 3 * sz * dir[1]);
        X.co[b].setAttribute("d", `M${f1(cx - 2.6 * sz)},${f1(cy)} a${f1(2.6 * sz)},${f1(1.8 * sz)} 0 1,0 ${f1(5.2 * sz)},0 a${f1(2.6 * sz)},${f1(1.8 * sz)} 0 1,0 ${f1(-5.2 * sz)},0 Z`); X.co[b].setAttribute("opacity", 1);
        X.ha[b].setAttribute("cx", f1(cx)); X.ha[b].setAttribute("cy", f1(cy)); X.ha[b].setAttribute("r", f1(8.5 * sz)); X.ha[b].setAttribute("opacity", f3(0.3 * (1 - age / 0.055)));
      });
      // tracers: every round (o.tracerEvery: n = every n-th) runs from its muzzle to its target's live point and stops there
      const every = o.tracerEvery || 1, tri = [];
      for (let i = li; i >= 0 && tri.length < X.tr.length; i--) { if (t - rs[i].t > 0.13) break; if (o.tracer !== false && i % every === 0) tri.push(i); }
      X.tr.forEach((x, j) => {
        const i = tri[j]; if (i == null) { x.o.setAttribute("opacity", 0); x.i.setAttribute("opacity", 0); return; }
        const r = rs[i], sa = t - r.t, m = M[r.b] || M[0]; if (!m) { x.o.setAttribute("opacity", 0); x.i.setAttribute("opacity", 0); return; }
        let dv = m.dir, Lt = 1600; const tp = tgPt(S, o, r, t);
        if (tp) { const dx = tp[0] - m.p[0], dy = tp[1] - m.p[1], L = Math.hypot(dx, dy) || 1; dv = [dx / L, dy / L]; Lt = r.tg && r.tg.miss ? L * 2.6 : L; }
        const head = Math.min(Lt, 30 + sa * 5200), tail = Math.max(0, Math.min(head - 24, 30 + sa * 5200 - 170));
        const d = `M${f1(m.p[0] + dv[0] * tail)},${f1(m.p[1] + dv[1] * tail)} L${f1(m.p[0] + dv[0] * head)},${f1(m.p[1] + dv[1] * head)}`;
        x.o.setAttribute("d", d); x.i.setAttribute("d", d); x.o.setAttribute("stroke-width", f2(Math.max(1.6, 2.6 * m.k))); x.i.setAttribute("stroke-width", f2(Math.max(0.7, 1.05 * m.k)));
        x.o.setAttribute("opacity", 0.85); x.i.setAttribute("opacity", 1);
      });
      // smoke: a puff per recent round, drifting up from its muzzle
      X.sm.forEach((c, j) => {
        const i = li - j, sa = i >= 0 ? t - rs[i].t : 99, life = 1.3, m = i >= 0 ? M[rs[i].b] || M[0] : null;
        if (!m || o.smoke === false || sa > life) { c.setAttribute("opacity", 0); return; }
        const u = sa / life, sp = (5 + 14 * Math.sqrt(u)) * m.k, dir = m.dir;
        c.setAttribute("cx", f1(m.p[0] + dir[0] * sp)); c.setAttribute("cy", f1(m.p[1] + dir[1] * sp - 20 * u * m.k));
        c.setAttribute("r", f1((1.6 + 6 * u) * m.k)); c.setAttribute("opacity", f3(0.26 * (1 - u)));
      });
      // brass: out of the ejection port, tumbling to the floor, lying there
      const life = o.brassLife ?? 2.2;
      X.br.forEach((c, j) => {
        const n = X.br.length, i = li - (((li - j) % n) + n) % n, sa = i >= 0 && i <= li ? t - rs[i].t : 99;
        if (!ej || o.brass === false || sa > life || sa < 0) { c.setAttribute("opacity", 0); return; }
        const k = ej.k, r = rng(hash("rbb" + i + (o.id || o.type))), vx = ej.side * (50 + 55 * r()) * k / 2.6, vy = -(70 + 60 * r()) * k / 2.6, gr = 700 * k / 2.6;
        const tl = (-vy + Math.sqrt(vy * vy + 2 * gr * Math.max(0, ej.floor - ej.p[1]))) / gr;
        let x, y, rot;
        if (sa < tl) { x = ej.p[0] + vx * sa; y = ej.p[1] + vy * sa + 0.5 * gr * sa * sa; rot = sa * 1400 * (r() < 0.5 ? 1 : -1); }
        else { const s2 = sa - tl; x = ej.p[0] + vx * tl + ej.side * 9 * k * (1 - Math.exp(-s2 * 6)) * (0.4 + r()); y = ej.floor - (s2 < 0.18 ? Math.sin((s2 / 0.18) * Math.PI) * 3 * k : 0); rot = (tl * 1400 + r() * 180) % 180; }
        const bw = 3.2 * k, bh = 1.3 * k;
        c.setAttribute("x", f2(-bw / 2)); c.setAttribute("y", f2(-bh / 2)); c.setAttribute("width", f2(bw)); c.setAttribute("height", f2(bh));
        c.setAttribute("stroke-width", f2(0.25 * k)); c.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(rot)})`); c.setAttribute("opacity", 1);
      });
    }
    // spark bursts / dust puffs: ev = [{ t, x, y, k, n?, seed, kind: "spark"|"dust", spread?: [a0, a1] deg (screen, 0 = right, −90 = up) }]
    function fxBits(X, t, ev) {
      let si = 0, di = 0;
      for (const B of ev) {
        const age = t - B.t; if (age < 0) continue;
        const r = rng(hash("bit" + B.seed));
        if (B.kind === "dust") {
          for (let j = 0; j < (B.n || 6) && di < X.du.length; j++) {
            const life = 1.1 + 0.6 * r(), a = (B.spread ? lerp(B.spread[0], B.spread[1], r()) : -90 + (r() - 0.5) * 160) * D2R, sp = (14 + 24 * r()) * B.k, u = age / life;
            const c = X.du[di++];
            if (u > 1) { c.setAttribute("opacity", 0); continue; }
            const ox = (B.dx ? (r() - 0.5) * B.dx : 0), e = 1 - (1 - u) * (1 - u);
            c.setAttribute("cx", f1(B.x + ox + Math.cos(a) * sp * e)); c.setAttribute("cy", f1(B.y + Math.sin(a) * sp * e - 6 * B.k * u)); c.setAttribute("r", f1((2.5 + 7 * e) * B.k)); c.setAttribute("opacity", f3(0.5 * (1 - u)));
          }
        } else {
          for (let j = 0; j < (B.n || 7) && si < X.sp.length; j++) {
            const life = 0.28 + 0.25 * r(), a = (B.spread ? lerp(B.spread[0], B.spread[1], r()) : -160 + r() * 140) * D2R, v = (90 + 140 * r()) * B.k, u = age / life;
            const c = X.sp[si++];
            if (u > 1) { c.setAttribute("opacity", 0); continue; }
            const ox = (B.dx ? (r() - 0.5) * B.dx : 0), x = B.x + ox + Math.cos(a) * v * age, y = B.y + Math.sin(a) * v * age + 260 * B.k * age * age, x0 = B.x + ox + Math.cos(a) * v * Math.max(0, age - 0.035), y0 = B.y + Math.sin(a) * v * Math.max(0, age - 0.035) + 260 * B.k * Math.max(0, age - 0.035) ** 2;
            c.setAttribute("d", `M${f1(x0)},${f1(y0)}L${f1(x)},${f1(y)}`); c.setAttribute("stroke-width", f2(Math.max(0.8, 1.1 * B.k))); c.setAttribute("opacity", f3(1 - u));
          }
        }
      }
      for (; si < X.sp.length; si++) X.sp[si].setAttribute("opacity", 0);
      for (; di < X.du.length; di++) X.du[di].setAttribute("opacity", 0);
    }

    // ---------------------------------------------------------------- targets: actors, crowd members, objects, points (screen + world)
    let ZQ = null; const zHead = () => (ZQ ||= (() => { try { return bodyPt(joints(POSE.z_stand()), "head"); } catch (e) { return [2, -86]; } })());
    function memAt(S, ci, mi, T) {
      const cr = S.crowds[ci]; if (!cr) return null; const C = cr.C, m = cr.m[mi]; if (!m) return null;
      const cs = crowdState(C, m, crowdClock(C, T)), fl = scaleAt(S.plate, cs.y, cs.x, C.ground), ms = fl * (C.scale || 1) * ((m.F.spec && m.F.spec.height) || 1);
      const f = cs.dir || m.face || 1, q = zHead();
      return { x: cs.x, y: cs.y, fl, ms, head: [cs.x + f * q[0] * ms, cs.y + q[1] * ms], h: -q[1] * ms / fl };
    }
    const objById = (S, id) => { const ob = S.objs.find((q) => q.o.id === id && !q.o._parent); return ob ? ob.o : null; };
    // the live screen point a round flies to (null = along the bore)
    function tgPt(S, o, r, t) {
      const g = r.tg; if (!g) return null;
      let p = null;
      if (g.p) p = g.p;
      else if (g.a) { const B = S.actors[g.a]; if (B && B.J && B.cur) { const hb = (B.cur.rideS || B.cur.sNow || 1) * (B.spec.height || 1), q = bodyPt(B.J, g.pt || "head"); p = [B.cur.x + B.cur.face * q[0] * hb, B.cur.y + q[1] * hb]; if (g.miss) return [p[0], p[1] - g.miss * hb]; } }
      else if (g.c != null) { const K = g.kt != null && t >= g.kt ? g.kp : null; if (K) p = K; else { const M = memAt(S, g.c, g.m, t); if (M) p = M.head; } }
      else if (g.obj) { const O = objById(S, g.obj), P = O && OBJ[O.type].pos ? OBJ[O.type].pos(O, Math.min(t, g.until ?? 1e9), S) : null; if (P) p = [P.x, P.y]; }
      if (p && g.miss) { const k = g.k || 2; p = [p[0], p[1] - g.miss * k]; }
      return p;
    }
    // the WORLD point (plate camera frame) of a target at time T (for the aim angles)
    function tgWorld(S, g, T) {
      if (!g) return null;
      if (g.w) return g.w;
      if (g.a) {
        const B = S.actors[g.a]; if (!B) return null; const [bx, by] = posBefore(B, T), fl = B.s ? B.s / (B.scale || 1) : scaleAt(S.plate, by, bx), hgt = (B.spec.height || 1) * (B.scale || 1);
        let q; try { q = bodyPt(joints(poseOf(poseBefore(B, T))), g.pt || "head"); } catch (e) { q = [0, -86]; }
        const f = B.face || 1, W = W0(S, bx, by, fl); return [W[0] + f * q[0] * hgt, -q[1] * hgt + (g.miss || 0), W[2]];
      }
      if (g.c != null) { const M = memAt(S, g.c, g.m, g.kt != null ? Math.min(T, g.kt) : T); if (!M) return null; const W = W0(S, M.x, M.y, M.fl); return [W[0], M.h, W[2]]; }
      if (g.obj) { const O = objById(S, g.obj), P = O && OBJ[O.type].pos ? OBJ[O.type].pos(O, T, S) : null; if (!P) return null; const W = W0(S, P.x, P.gy ?? P.y, P.s); return [W[0], P.gy != null ? (P.gy - P.y) / P.s : 0, W[2]]; }
      if (g.p) { const W = W0(S, g.p[0], g.fy ?? g.p[1]); return [W[0], g.fy != null ? (g.fy - g.p[1]) / scaleAt(S.plate, g.fy, g.p[0]) : 0, W[2]]; }
      return null;
    }
    // a target written in a shot: "<actor key>" | "<object id>" | [x, y] (a point on the floor) | { actor | obj | point, pt?, miss?, floor? }
    function tgSpec(S, v, o) {
      if (v == null) return null;
      if (typeof v === "string") { if (S.actors[v]) return { a: v, pt: o.pt }; if (objById(S, v)) return { obj: v }; return null; }
      if (Array.isArray(v)) return { p: v };
      if (v.actor) return { a: v.actor, pt: v.pt || o.pt, miss: v.miss };
      if (v.obj) return { obj: v.obj };
      if (v.point) return { p: v.point, fy: v.floor };
      if (v.crowd != null) return { crowd: v.crowd };
      return null;
    }

    // ---------------------------------------------------------------- rounds, kills, servo (mount)
    const KIND = {
      sentinel: { rate: 12, perKill: 3, freq: 2.4, speed: 260, lead: 0.16, barrels: 2 },
      gun_arm: { rate: 9, perKill: 3, freq: 1.7, speed: 170, lead: 0.2, barrels: 1 },
      turret_dome: { rate: 7, perKill: 2, freq: 2.0, speed: 220, lead: 0.18, barrels: 1 },
    };
    const GEO = {}; // type → its geometry (anchor, scale, view, aim pivot) — set by each gun type below
    function rbRounds(o) {
      const K = KIND[o.type], gap = 1 / (o.rate || K.rate), ts = [];
      for (const w of ranges(o.fire)) for (let t = w[0]; t < w[1] - 1e-6; t += gap) ts.push(+t.toFixed(4));
      for (const t of o.shots || []) ts.push(t);
      ts.sort((a, b) => a - b);
      const emp = o.empty != null ? o.empty : Infinity, wr = o.wreck === true ? -1 : typeof o.wreck === "number" ? o.wreck : Infinity;
      return ts.filter((t) => t < emp && t < wr).map((t, i) => ({ t, b: i % (K.barrels || 1), tg: null }));
    }
    const crowdIdx = (S, c) => (c == null ? [] : (Array.isArray(c) ? c : [c]).map((v) => (typeof v === "number" ? v : S.crowds.findIndex((q) => q.C.id === v))).filter((i) => i >= 0 && S.crowds[i]));
    function rbSchedule(S, guns) {
      const KL = new Map();
      const killsOf = (ci) => { if (!KL.has(ci)) { const cr = S.crowds[ci], C = cr.C; KL.set(ci, C.kill ? crowdKills(C, cr.m).slice() : new Array(cr.m.length).fill(null)); } return KL.get(ci); };
      const busy = new Map();
      // explicit targets first (target / targets like gunfire), then the crowd hunt in time order across every gun
      for (const o of guns) {
        const list = o.targets || [], R = o._rounds; let cur = o.target ?? null;
        R.forEach((r, i) => { if (list[i] != null) cur = list[i]; if (o.targetUntil != null && r.t >= o.targetUntil) return; const g = tgSpec(S, cur, o); if (g && !g.crowd) r.tg = g; }); // targetUntil: after it, the crowd hunt
        o._cis = crowdIdx(S, o.crowd != null ? o.crowd : null);
      }
      const ev = [];
      for (const o of guns) if (o._cis.length && o.kill !== false) o._rounds.forEach((r, i) => { if (!r.tg) ev.push([r.t, o, i]); });
      ev.sort((a, b) => a[0] - b[0] || (a[1]._ord - b[1]._ord));
      for (const [T, o, i] of ev) {
        const r = o._rounds[i], K = KIND[o.type], need = o.perKill || K.perKill;
        let cur = o._cur;
        if (cur && cur.n >= need) cur = null;
        if (!cur && !(o.max != null && (o._nk || 0) >= o.max)) {
          const piv = o._rb.pw, last = o._lastYaw ?? o._rb.rest[0];
          let best = null, bc = Infinity;
          for (const ci of o._cis) {
            const ks = killsOf(ci), mem = S.crowds[ci].m;
            for (let mi = 0; mi < mem.length; mi++) {
              if (ks[mi] != null || busy.has(ci + ":" + mi)) continue;
              const M = memAt(S, ci, mi, T); if (!M || M.x < 30 || M.x > 1890 || M.head[1] < 0 || M.y > 1100) continue;
              const W = W0(S, M.x, M.y, M.fl), [yw, pt] = aimAng(piv, [W[0], M.h, W[2]]);
              if (o.arc && (wrap180(yw - o.arc[0]) < 0 || wrap180(o.arc[1] - yw) < 0)) continue;
              const dist = Math.hypot(M.head[0] - o._rb.scr[0], M.head[1] - o._rb.scr[1]);
              if (dist > (o.range ?? 4000)) continue;
              const c = (o.order === "near" ? 0 : Math.abs(wrap180(yw - last)) + 0.4 * Math.abs(pt - (o._lastPit ?? 0))) + dist / (o.order === "near" ? 4 : 70);
              if (c < bc) { bc = c; best = { ci, mi, yw, pt, dist, n: 0 }; }
            }
          }
          cur = best; if (cur) busy.set(cur.ci + ":" + cur.mi, o);
        }
        o._cur = cur;
        if (!cur) continue;
        r.tg = { c: cur.ci, m: cur.mi }; cur.n++; o._lastYaw = cur.yw; o._lastPit = cur.pt;
        if (cur.n >= need) {
          const M = memAt(S, cur.ci, cur.mi, T), kt = T + Math.max(0.02, cur.dist / 5200), mem = S.crowds[cur.ci].m[cur.mi];
          killsOf(cur.ci)[cur.mi] = { t: kt, style: o.fall && o.fall !== "mix" ? o.fall : downStyleOf(mem.ph), fx: true, dur: 0.8 };
          const kp = M ? M.head : null; cur.kt = kt; cur.kp = kp; o._nk = (o._nk || 0) + 1; busy.delete(cur.ci + ":" + cur.mi);
        }
      }
      // the rounds of one target share its kill time / frozen point
      for (const o of guns) for (const r of o._rounds) if (r.tg && r.tg.c != null) { const ks = killsOf(r.tg.c), K = ks[r.tg.m]; if (K) { r.tg.kt = K.t; if (!r.tg.kp) { const M = memAt(S, r.tg.c, r.tg.m, K.t); if (M) r.tg.kp = M.head; } } }
      for (const [ci, arr] of KL) { const C = S.crowds[ci].C; if (!C.kill) C.kill = []; C._kills = arr; }
      for (const o of guns) if (o._cis.length && o.kill !== false && o.dryFire !== true) { const keep = o._rounds.filter((r) => r.tg); keep.forEach((r, i) => (r.b = i % (KIND[o.type].barrels || 1))); o._rounds = keep; }
      // actors hit (the dead: killed; the living: rounds go over them unless kill: true), objects (a drone bursts), spurts at points
      for (const o of guns) {
        const done = new Set(); let sp = 0;
        for (const r of o._rounds) {
          const g = r.tg; if (!g) continue;
          const tp = (() => { if (g.p) return g.p; const W = tgWorld(S, g, r.t); if (!W) return null; return null; })();
          if (g.a) {
            const B = S.actors[g.a]; if (!B) continue;
            const dead = B.spec.kind === "zombie" || /^z_|^zo_/.test(B.who || "");
            if (!(o.kill === true || (o.kill !== false && dead))) { g.miss = g.miss ?? o.miss ?? 18; g.k = 1; continue; }
            if (done.has(g.a) || B._shotDead || o.hit === false) continue;
            const [bx] = posBefore(B, r.t), dist = Math.abs(bx - o._rb.scr[0]) + 200, fly = dist / 5200;
            done.add(g.a); B._shotDead = true;
            (B.do ||= []).push({ t: r.t + fly, hit: { kind: "bullet", weight: "kill", pt: g.pt || o.pt || "head", down: o.fall || "back", dir: Math.sign(bx - o._rb.scr[0]) || 1, stop: true, fx: false } });
            B.do.sort((a, b) => a.t - b.t);
          } else if (g.obj) {
            const O = objById(S, g.obj);
            if (O && O.type === "drone" && o.kill !== false && O.burst == null && !done.has("o:" + g.obj)) { done.add("o:" + g.obj); O._burstAuto = r.t + 0.06; }
            if (O && O.type === "drone") g.until = O.burst ?? O._burstAuto;
          } else if (tp && o.spurts !== false && (r.b === 0 || sp % 2 === 0)) {
            const bo = { type: "bullet_hit", x: tp[0], y: tp[1], at: r.t + 0.08, kind: o.hitKind || "ground", _stage: S, size: o.hitSize };
            const gg = el("g", {}, S.front); S.objs.push({ o: bo, g: gg, E: OBJ.bullet_hit.make(gg, bo, `${S.shot.id}rbh${S.objs.length}`), sortable: false }); sp++;
          }
        }
      }
    }
    // the aim the gun WANTS at t (yaw, pitch deg in the plate camera frame): its current target, a track, its pan / tilt keys
    function rbSegs(o) {
      const segs = []; let cur = null;
      for (const r of o._rounds) {
        const key = r.tg ? JSON.stringify([r.tg.a, r.tg.c, r.tg.m, r.tg.obj, r.tg.p]) : null;
        if (!key) { cur = null; continue; }
        if (cur && cur.key === key && r.t - cur.t1 < 0.6) cur.t1 = r.t; else { cur = { key, t0: r.t, t1: r.t, tg: r.tg }; segs.push(cur); }
      }
      return segs;
    }
    function rbDesired(S, o, t, segs) {
      const R = o._rb, lead = o.lead ?? KIND[o.type].lead;
      for (let i = 0; i < segs.length; i++) { const g = segs[i]; if (t >= g.t0 - lead && t <= g.t1 + 0.12) { const W = tgWorld(S, g.tg, t); if (W) return aimAng(R.pw, W); } }
      for (const tr of Array.isArray(o.track) ? o.track : o.track ? [o.track] : []) {
        if (t < (tr.from ?? -1e9) || t > (tr.until ?? 1e9)) continue;
        const T2 = t + (tr.lead || 0); let W = null;
        if (tr.actor) W = tgWorld(S, { a: tr.actor, pt: tr.pt || "head", miss: tr.miss }, T2);
        else if (tr.obj) W = tgWorld(S, { obj: tr.obj }, T2);
        else if (tr.point) W = tgWorld(S, { p: tr.point, fy: tr.floor }, T2);
        else if (tr.crowd != null) { const cis = crowdIdx(S, tr.crowd); let best = null, bd = Infinity; for (const ci of cis) S.crowds[ci].m.forEach((m, mi) => { const K = S.crowds[ci].C._kills && S.crowds[ci].C._kills[mi]; if (K && K.t <= T2) return; const M = memAt(S, ci, mi, T2); if (!M) return; const d = Math.hypot(M.x - R.scr[0], M.y - R.scr[1]); if (d < bd) { bd = d; best = M; } }); if (best) { const W2 = W0(S, best.x, best.y, best.fl); W = [W2[0], best.h, W2[2]]; } }
        if (W) { const a = aimAng(R.pw, W); return [a[0], a[1] + (tr.tilt || 0)]; }
      }
      // between bursts the gun HOLDS on its last target (hold: false → back to its pan keys)
      if (o.hold !== false) { let last = null; for (const g of segs) if (g.t1 + 0.12 < t) last = g; if (last) { last._hw ||= tgWorld(S, last.tg, last.t1 + 0.12); if (last._hw && (o.pan == null || !Array.isArray(o.pan) || o.pan.every((k) => k[0] <= last.t1))) return aimAng(R.pw, last._hw); } }
      return [smK(o.pan, t, R.rest[0] + R.azd) - R.azd, smK(o.tilt, t, R.rest[1])];
    }
    function rbServo(S, o, dur) {
      const K = KIND[o.type], segs = rbSegs(o), dt = 1 / 60, N = Math.ceil((dur + 0.6) / dt) + 2;
      const w = 2 * Math.PI * (o.freq || K.freq), z = o.damp ?? 0.48, vmax = o.speed || K.speed;
      const Y = new Array(N), P = new Array(N);
      let [y, p] = rbDesired(S, o, 0, segs), vy = 0, vp = 0;
      for (let i = 0; i < N; i++) {
        const [dy0, dp] = rbDesired(S, o, i * dt, segs), dy = y + wrap180(dy0 - y);
        for (let k = 0; k < 4; k++) { const h = dt / 4; vy += (w * w * (dy - y) - 2 * z * w * vy) * h; vp += (w * w * (dp - p) - 2 * z * w * vp) * h; vy = clamp(vy, -vmax, vmax); vp = clamp(vp, -vmax, vmax); y += vy * h; p += vp * h; }
        Y[i] = y; P[i] = p;
      }
      HID(o, "_srv", { dt, Y, P });
    }
    function rbAim(o, t) {
      const R = o._rb, V = o._srv;
      if (!V) return [smK(o.pan, t, R ? R.rest[0] + R.azd : 0) - (R ? R.azd : 0), smK(o.tilt, t, R ? R.rest[1] : 0)];
      const x = clamp(t / V.dt, 0, V.Y.length - 1.001), i = Math.floor(x), u = x - i;
      return [lerp(V.Y[i], V.Y[i + 1], u), lerp(V.P[i], V.P[i + 1], u)];
    }
    const lastRound = (o, t) => { const rs = o._rounds || [], i = lastIdx(rs, t); return i >= 0 ? { i, age: t - rs[i].t, b: rs[i].b } : null; };
    const emptyK = (o, t) => (o.empty != null && t >= o.empty ? smooth(clamp((t - o.empty) / 0.7, 0, 1)) : 0);
    const wreckT = (o) => (o.wreck === true ? -1e9 : typeof o.wreck === "number" ? o.wreck : null);
    const wreckK = (o, t) => { const w = wreckT(o); return w == null || t < w ? 0 : w < -1e8 ? 1 : smooth(clamp((t - w) / 0.35, 0, 1)); };
    // the eye: explicit `eye` (colour | [[t, colour]]) or automatic: off down / wrecked, amber empty, red hunting, green armed
    function eyeAt(o, t, up, R) {
      if (o.eye != null) return stepK(o.eye, t, "green");
      if (!up || wreckK(o, t) > 0.5) return "off";
      if (o.empty != null && t >= o.empty) return "amber";
      const lr = lastRound(o, t); if (lr && lr.age < 0.45) return "red";
      const nx = (o._rounds || []).find((r) => r.t > t); if (nx && nx.t - t < 0.35) return "red";
      for (const tr of Array.isArray(o.track) ? o.track : o.track ? [o.track] : []) if (t >= (tr.from ?? -1e9) && t <= (tr.until ?? 1e9)) return "red";
      return "green";
    }

    // ================================================================ SENTINEL — the floor turret (Halvard Sentinel)
    // { type: "sentinel", id?, x, y (the hatch centre on the floor), s? (px per unit; default the plate's figure scale there), hatch?:
    //   "slide" | "iris", state?: "up" | "down" (before the first rise / lower), rise?: [t0, t1] | [[…]] (lids open, then the column
    //   climbs, hits its stop, bounces), lower?: [t0, t1], pan?: deg | [[t, deg]] (0 = barrels at the camera, 90 = to the screen right,
    //   −90 left, 180 away), tilt?: deg | keys (+ = up), view?: "front"|"side"|"3q" (rest pan 0 | 90·face | 45·face), face?: ±1,
    //   track?: { actor | obj | point | crowd, from?, until?, lead?, pt?, miss?, tilt? } | [ … ], fire?: [[t0, t1], …] (bursts),
    //   shots?: [t…], rate? (rounds/s, 12), crowd?: index | id | [ … ] (hunt that crowd: each target takes perKill? (3) rounds and
    //   drops), target? / targets? (like gunfire: actor key | object id | [x, y]), kill?: true|false, miss? (units over a LIVING
    //   target's head, 18), order?: "sweep"|"near", arc?: [yaw0, yaw1], range? (px), max? (kills), fall? (down style), hitKind?
    //   ("ground"|"metal": spurts where point rounds land), spurts?: false, empty?: t (the click: no more rounds, a wisp, eye amber,
    //   the head sags), wreck?: true | t (sparks, smoke, a bent barrel, a jammed lid, eye off), eye?: colour | [[t, colour]],
    //   color? ("#8c9399"), speed? (deg/s, 260), freq? (servo Hz, 2.4), damp? (0.48), lead?, flash?, tracer?: false, tracerEvery?,
    //   brass?: false, smoke?: false, el? / az? (deg: force the view), list?: [{ x, y, … }] (many turrets: each its own object) }
    const SEN = { hole: 30, rim: 35, hp: 70, travel: 106 };
    function senState(o, t) {
      const ev = [...ranges(o.rise).map((r) => ({ k: 1, a: r[0], b: r[1] })), ...ranges(o.lower).map((r) => ({ k: 0, a: r[0], b: r[1] }))].sort((p, q) => p.a - q.a);
      let e = ev.length && ev[0].k === 1 ? 0 : o.state === "down" ? 0 : 1, lid = e, ph = null;
      for (const v of ev) {
        if (t < v.a) break;
        const D = Math.max(0.3, v.b - v.a);
        if (v.k) {
          const A = Math.min(0.8, 0.38 * D), tA = v.a + A;
          lid = smooth(segU(t, v.a, tA));
          const u = segU(t, tA, v.b); e = 1 - (1 - u) * (1 - u);
          if (t > v.b) { const tau = t - v.b; e = 1 + 0.055 * Math.exp(-6 * tau) * Math.sin(17 * tau); }
          ph = { a: v.a, tA, b: v.b };
        } else {
          const B = v.b - Math.min(0.6, 0.32 * D);
          e = 1 - smooth(segU(t, v.a, B)); lid = 1 - smooth(segU(t, B, v.b));
          if (t >= v.b) { e = 0; lid = 0; } ph = null;
        }
      }
      return { e, lid, ph };
    }
    function senGeo(o, S) {
      if (o._rb && o._rb.S === S) return o._rb;
      const s = (o.s || scaleAt(S.plate, o.y, o.x)) * (o.size || 1), A = rbAngles(S, o, o.x, o.y), f = o.face || 1;
      const azd = A.az / D2R, rest = [(o.view === "side" ? 90 * f : o.view === "3q" ? 45 * f : 0) - azd, 0]; // pan 0 = at the lens
      const pw = v3.add(W0(S, o.x, o.y, s / (o.size || 1)), [0, SEN.hp, 0]);
      return HID(o, "_rb", { S, s, az: A.az, el: A.el, azd, rest, pw, scr: [o.x, o.y - SEN.hp * s * Math.cos(A.el)] });
    }
    const NS = (r, s, lo = 8, hi = 20) => clamp(Math.round((r * s) / 2.2), lo, hi); // sides of a round part at this size
    function makeSentinel(g, o, id) {
      if (o.list) return { list: true };
      const E = baseMake(g, o, id, { clip: true });
      E.X = fxMake(E.FXG, 2);
      return E;
    }
    function drawSentinel(E, o, t, on, S) {
      if (E.list) return;
      if (!on) return hideE(E);
      showE(E);
      const R = senGeo(o, S), s = R.s, col = o.color || "#8c9399", wr = wreckK(o, t), em = emptyK(o, t), st = senState(o, t);
      o._z = o.z ?? o.y;
      let e = st.e; if (wr > 0) e = Math.min(e, lerp(e, 0.8, wr));
      const V = view3(R.az, R.el, s, o.x, o.y), D = DL(V, { n: [0, 1, 0], d: 0 });
      const lr = lastRound(o, t), firing = lr && lr.age < 0.13 && e > 0.9;
      let [yaw, pitch] = rbAim(o, t);
      yaw += firing ? Math.sin(t * 71) * 0.8 : 0;
      pitch += -7 * em - 15 * wr + (lr && lr.age < 0.08 && e > 0.9 ? 1.8 * (1 - lr.age / 0.08) : 0);
      const vib = firing ? Math.sin(t * 97) * 0.5 : 0, vib2 = firing ? Math.cos(t * 83) * 0.35 : 0;
      const nH = 2 * Math.round(NS(SEN.rim, s, 14, 30) / 2), hr = SEN.hole; // EVEN: the rim band / far wall walk half the ring by index (an odd count crashed)
      // ---- the floor: the dark shaft (back, clipped to the hole), its far inner wall with rings
      const ell = (r, y, N) => { const q = []; for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI; q.push(PJ(V, [r * Math.cos(a), y, r * Math.sin(a)])); } return q; };
      const holeQ = ell(hr, 0.6, nH);
      E.cpp.setAttribute("d", pd(holeQ));
      const back0 = { z: -1e9, cmds: [] }; D.back.push(back0);
      back0.cmds.push({ d: pd(holeQ), fill: "#0b0d10" });
      { const far = []; for (let i = 0; i <= nH / 2; i++) { const a = Math.PI + (i / (nH / 2)) * Math.PI; far.push(PJ(V, [hr * Math.cos(a), 0, hr * Math.sin(a)])); } for (let i = nH / 2; i >= 0; i--) { const a = Math.PI + (i / (nH / 2)) * Math.PI; far.push(PJ(V, [hr * Math.cos(a), -40, hr * Math.sin(a)])); } back0.cmds.push({ d: pd(far), fill: "#262b31" }); for (const yy of [-9, -21, -33]) { const q = []; for (let i = 0; i <= nH / 2; i++) { const a = Math.PI + (i / (nH / 2)) * Math.PI; q.push(PJ(V, [hr * Math.cos(a), yy, hr * Math.sin(a)])); } back0.cmds.push({ d: pd(q, false), fill: "none", stroke: "#3b424a", sw: Math.max(0.6, 0.8 * s) }); } }
      // ---- the machine (only while any of it is out of the hatch)
      let muzz = null, ejp = null, eyeP = null, eyeC = null;
      if (e > 0.002) {
        const dy = (e - 1) * SEN.travel, eS = clamp(e / 0.72, 0, 1), dyS = (eS - 1) * 78;
        const Tl = TF(I3, [vib2 * 0.25, dy, 0]), Ts = TF(I3, [0, dyS, 0]);
        const cs = shadeHex(col, 0.86), cd = shadeHex(col, 0.7), gun = "#2a2e33";
        // sleeve (ribbed) + bolted collar (they lag behind: telescoping), inner column with its cable
        const sl = addMesh(D, mCyl(14, 14, -80, 22, NS(14, s)), Ts, { fill: cs, smooth: true });
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, n = [Math.cos(a), 0, Math.sin(a)]; if (faceOn(D, n)) line3(D, sl, TP(Ts, [14.05 * n[0], 1.5, 14.05 * n[2]]), TP(Ts, [14.05 * n[0], 17, 14.05 * n[2]]), { stroke: shadeHex(cs, 0.66), sw: Math.max(0.5, 0.65 * s) }); }
        const co = addMesh(D, mCyl(17.5, 16.5, 17, 23.5, NS(17.5, s)), Ts, { fill: cd, smooth: true });
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI + 0.26, n = v3.norm([Math.cos(a), 0.15, Math.sin(a)]); circ3(D, co, TP(Ts, [17.1 * Math.cos(a), 20.2, 17.1 * Math.sin(a)]), n, 0.9, { fill: "#2a2e32" }, 6); }
        const ic = addMesh(D, mCyl(10.5, 10.5, -46, 56, NS(10.5, s)), Tl, { fill: shadeHex(col, 0.97), smooth: true });
        line3(D, ic, TP(Tl, [-7.8, 53, 7.2]), TP(Tl, [-7.8, 24, 7.2]), { stroke: "#16181b", sw: Math.max(0.8, 1.6 * s) });
        for (const yy of [30, 44]) { const q = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; q.push(PJ(V, TP(Tl, [10.55 * Math.cos(a), yy, 10.55 * Math.sin(a)]))); } decal(D, ic, TP(Tl, [0, yy, 10.5]), { d: pd(q, false), stroke: shadeHex(col, 0.6), sw: Math.max(0.5, 0.6 * s) }); }
        // yaw stage: turntable (its bolts turn with it), the cradle plate and two yoke arms with pivot discs
        const Ty = TT(Tl, TF(RY(yaw * D2R), [vib * 0.2, 0, 0]));
        const tt = addMesh(D, mCyl(16.5, 15.5, 53, 58.5, NS(16.5, s)), Ty, { fill: cd, smooth: true });
        for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI + 0.2; circ3(D, tt, TP(Ty, [14 * Math.cos(a), 58.6, 14 * Math.sin(a)]), MV(Ty.R, [0, 1, 0]), 0.95, { fill: "#2a2e32" }, 6); }
        addMesh(D, mBox(-24, 24, 58, 61.5, -20, 8), Ty, { fill: shadeHex(col, 0.78) });
        for (const sx of [-1, 1]) {
          const ya = addMesh(D, mBox(sx > 0 ? 21 : -25.5, sx > 0 ? 25.5 : -21, 60, 79, -8, 8), Ty, { fill: col });
          const n = MV(Ty.R, [sx, 0, 0]); circ3(D, ya, TP(Ty, [sx * 25.55, SEN.hp, 0]), n, 4.2, { fill: cd, stroke: INK, sw: Math.max(0.7, 0.9 * s) }, 14); circ3(D, ya, TP(Ty, [sx * 25.6, SEN.hp, 0]), n, 1.6, { fill: "#24282c" }, 8);
          for (const zz of [-5.5, 5.5]) circ3(D, ya, TP(Ty, [sx * 25.55, 63.5, zz]), n, 0.8, { fill: "#2a2e32" }, 6);
        }
        // the head: yaw + pitch about the pivot on the yoke (+ wreck roll)
        const Th = TT(Ty, TF(MM(RX(pitch * D2R), RZ(9 * wr * D2R)), [vib * 0.4, SEN.hp + vib2 * 0.3, 0]));
        const hcol = wr > 0 ? shadeHex(col, 1 - 0.32 * wr) : col, acol = shadeHex(hcol, 0.8);
        const prof = [[-9, 16], [-11, 6], [-11, -12], [-7, -17], [8, -17], [11, -12], [11, 2], [5, 15]];
        const hd = addMesh(D, mExtX("senhead2", prof, -13, 13), Th, { fill: hcol, lw: 2.1 });
        { const n = MV(Th.R, [0, 1, 0]); if (faceOn(D, n)) for (const x of [-8, -4, 0, 4, 8]) line3(D, hd, TP(Th, [x, 11.05, -3]), TP(Th, [x, 11.05, -11]), { stroke: "#25292d", sw: Math.max(0.6, 0.95 * s) }); }
        { const n = v3.norm(MV(Th.R, [0, 0.5, 1])); if (faceOn(D, n)) line3(D, hd, TP(Th, [-12.9, 8.6, 9.6]), TP(Th, [12.9, 8.6, 9.6]), { stroke: shadeHex(hcol, 0.5), sw: Math.max(0.5, 0.6 * s) }); }
        { const n = MV(Th.R, [0, 0, -1]); if (faceOn(D, n)) { line3(D, hd, TP(Th, [-7, 7, -17.05]), TP(Th, [7, 7, -17.05]), { stroke: shadeHex(hcol, 0.5), sw: Math.max(0.5, 0.6 * s) }); line3(D, hd, TP(Th, [-7, -8, -17.05]), TP(Th, [7, -8, -17.05]), { stroke: shadeHex(hcol, 0.5), sw: Math.max(0.5, 0.6 * s) }); for (const xx of [-9, 9]) circ3(D, hd, TP(Th, [xx, 0, -17.05]), n, 0.85, { fill: "#2a2e32" }, 6); } }
        // the ammo boxes on both flanks (cheeks): lid seam, latch, bolts — the heavy look
        for (const sx of [-1, 1]) {
          const ab = addMesh(D, mBox(sx > 0 ? 13 : -20.5, sx > 0 ? 20.5 : -13, -11, 5, -14, 9), Th, { fill: acol });
          const n = MV(Th.R, [sx, 0, 0]);
          if (faceOn(D, n)) { const P2 = (y, z) => TP(Th, [sx * 20.55, y, z]); line3(D, ab, P2(1.5, -13.5), P2(1.5, 8.5), { stroke: shadeHex(acol, 0.5), sw: Math.max(0.5, 0.65 * s) }); decal(D, ab, P2(-1, -2.5), { d: pd([PJ(V, P2(0.6, -4.5)), PJ(V, P2(0.6, -0.5)), PJ(V, P2(-3.2, -0.5)), PJ(V, P2(-3.2, -4.5))]), fill: shadeHex(acol, 0.62), stroke: INK, sw: Math.max(0.5, 0.6 * s) }); for (const [y, z] of [[3.4, -12.3], [3.4, 7.3], [-9.3, -12.3], [-9.3, 7.3]]) circ3(D, ab, P2(y, z), n, 0.8, { fill: "#2a2e32" }, 6); if (wr > 0 && sx > 0) decal(D, ab, P2(-3, -3), { d: pd([PJ(V, P2(2, -8)), PJ(V, P2(4, -1)), PJ(V, P2(-1, 5)), PJ(V, P2(-8, 2)), PJ(V, P2(-6, -6))]), fill: "#1b1c1e", op: 0.6 * wr }); }
          const nt = MV(Th.R, [0, 1, 0]); if (faceOn(D, nt)) line3(D, ab, TP(Th, [sx * 13.2, 5.05, 1.5]), TP(Th, [sx * 20.3, 5.05, 1.5]), { stroke: shadeHex(acol, 0.5), sw: Math.max(0.5, 0.6 * s) });
        }
        // mantlet, barrel jackets with cooling holes, barrels, muzzle brakes (recoil per barrel)
        addMesh(D, mBox(-10.5, 10.5, -8.5, 3, 13, 19.5), Th, { fill: shadeHex(hcol, 0.62) });
        muzz = [];
        for (let b = 0; b < 2; b++) {
          const bx = b ? 6 : -6;
          let rec = 0; { const rs = o._rounds || [], li = lastIdx(rs, t); for (let i = li; i >= 0 && i > li - 4; i--) if (rs[i].b === b) { const a = t - rs[i].t; if (a < 0.09) rec = 3.6 * (1 - a / 0.09); break; } }
          if (em > 0 && t - o.empty < 0.12) rec = Math.max(rec, 1.2 * (1 - (t - o.empty) / 0.12));
          let Tb = TT(Th, TF(I3, [bx, -2.8, 0]));
          if (b === 0 && wr > 0) { Tb = TT(Tb, TF(RX(-24 * wr * D2R), [0, 0, 30])); Tb = TT(Tb, TF(I3, [0, 0, -30])); }
          const n = NS(3, s, 6, 12), Tr = TT(Tb, TF(I3, [0, 0, -rec]));
          const jk = addMesh(D, mCylZ(3.1, 3.1, 17, 34, n), Tb, { fill: gun, smooth: true, lw: 1.8 });
          for (let k = 0; k < 4; k++) { const zz = 20.5 + k * 3.6; for (const [ny, nx] of [[1, 0], [0, 1], [0, -1]]) { const nn = MV(Tb.R, [nx, ny, 0]); circ3(D, jk, TP(Tb, [nx * 3.12, ny * 3.12, zz]), nn, 0.75, { fill: "#0b0c0e" }, 6); } }
          addMesh(D, mCylZ(1.95, 1.95, 33, 49, n), Tr, { fill: "#33373c", smooth: true, lw: 1.6 });
          const mb = addMesh(D, mCylZ(2.9, 2.9, 47, 53, n), Tr, { fill: "#1d2024", smooth: true, lw: 1.7 });
          const tip = TP(Tr, [0, 0, 53]), axis = v3.norm(MV(Tr.R, [0, 0, 1]));
          circ3(D, mb, tip, axis, 1.45, { fill: "#030404" }, 8);
          for (const zz of [48.5, 50.6]) for (const sd of [1, -1]) { const nn = MV(Tr.R, [sd, 0, 0]); if (faceOn(D, nn)) line3(D, mb, TP(Tr, [sd * 2.95, 0, zz]), TP(Tr, [sd * 2.95, 0, zz + 1.1]), { stroke: "#030404", sw: Math.max(0.6, 0.9 * s) }); }
          const p0 = PJ(V, TP(Tr, [0, 0, 44])), p1 = PJ(V, tip), dd = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
          muzz.push({ p: p1, dir: dd > 0.5 ? [(p1[0] - p0[0]) / dd, (p1[1] - p0[1]) / dd] : [0, -1], k: s, round: dd < 3 * s });
        }
        // the sensor module on top: a dark block with the eye lens + a small rangefinder lens
        const sm = addMesh(D, mBox(-5.5, 5.5, 10.5, 17.5, -1, 11), Th, { fill: "#1f2327", lw: 1.7 });
        { const n = MV(Th.R, [0, 0, 1]), c = TP(Th, [-1, 14, 11.05]), ec = eyeHex(eyeAt(o, t, e > 0.9, R)); eyeC = ec;
          if (circ3(D, sm, c, n, 2.7, { fill: ec === RBC.off ? "#2b3035" : ec, stroke: INK, sw: Math.max(0.6, 0.8 * s) }, 14)) {
            circ3(D, sm, c, n, 1.05, { fill: shadeHex(ec, 0.4) }, 10);
            circ3(D, sm, TP(Th, [3.4, 14.8, 11.05]), n, 0.9, { fill: "#3d4a57", stroke: INK, sw: Math.max(0.4, 0.5 * s) }, 8);
            const gp = PJ(V, v3.add(c, MV(Th.R, [-1, 1.05, 0.1]))); decal(D, sm, c, { d: `M${f1(gp[0] - 0.7 * s)},${f1(gp[1])}a${f1(0.7 * s)},${f1(0.7 * s)} 0 1,0 ${f1(1.4 * s)},0a${f1(0.7 * s)},${f1(0.7 * s)} 0 1,0 ${f1(-1.4 * s)},0`, fill: "#ffffff", op: 0.85 });
            eyeP = PJ(V, c);
          }
          const nt = MV(Th.R, [0, 1, 0]); if (faceOn(D, nt)) line3(D, sm, TP(Th, [-4, 17.55, 2]), TP(Th, [4, 17.55, 2]), { stroke: "#3a4046", sw: Math.max(0.5, 0.6 * s) }); }
        // pistons behind the head: cradle plate (yaw frame) → lugs on the head's back; the rods slide as it tilts
        for (const sx of [-1, 1]) {
          const A = TP(Ty, [sx * 16, 61.5, -19]), B = TP(Th, [sx * 9, 2.5, -18.5]), L = v3.len(v3.sub(B, A)), cyl = Math.min(L * 0.6, 9);
          addMesh(D, mBox(sx > 0 ? 7 : -11, sx > 0 ? 11 : -7, -0.5, 5.5, -19.5, -16.5), Th, { fill: shadeHex(hcol, 0.72) });
          addMesh(D, mCylZ(2.3, 2.3, 0, 1, 8), TAB(A, v3.lerp(A, B, cyl / L)), { fill: "#555b61", smooth: true, lw: 1.5 });
          addMesh(D, mCylZ(1.2, 1.2, 0, 1, 6), TAB(v3.lerp(A, B, (cyl - 1) / L), B), { fill: "#d5dade", smooth: true, lw: 1.3 });
        }
        // ammo feed chute: from the left ammo box down past the cradle into the sleeve (a ribbed flexible chute)
        { const a = TP(Th, [-17, -11, -3]), b = TP(Ty, [-30, 50, -6]), c = TP(Ts, [-15.5, 15, -6]), q = [];
          for (let i = 0; i <= 12; i++) { const u = i / 12, p = v3.add(v3.add(v3.mul(a, (1 - u) * (1 - u)), v3.mul(b, 2 * u * (1 - u))), v3.mul(c, u * u)); q.push(PJ(V, p)); }
          const part = { z: DEPTH(V, b) - 2, cmds: [] }; D[e > 0.6 ? "front" : "back"].push(part);
          part.cmds.push({ d: pd(q, false), fill: "none", stroke: INK, sw: Math.max(2.4, 5.6 * s) }, { d: pd(q, false), fill: "none", stroke: "#3b4046", sw: Math.max(1.4, 3.7 * s) });
          for (let i = 1; i < 12; i++) { const p = q[i], n2 = q[i + 1], dx = n2[0] - p[0], dy2 = n2[1] - p[1], L = Math.hypot(dx, dy2) || 1, w = 1.85 * s; part.cmds.push({ d: `M${f1(p[0] - (dy2 / L) * w)},${f1(p[1] + (dx / L) * w)}L${f1(p[0] + (dy2 / L) * w)},${f1(p[1] - (dx / L) * w)}`, stroke: "#1d2024", sw: Math.max(0.5, 0.75 * s) }); } }
        // brass port on the right flank (under the right ammo box)
        const ep = TP(Th, [14, -9, 6]); ejp = { p: PJ(V, ep), k: s, side: Math.sign(PJ(V, TP(Th, [25, -9, 6]))[0] - PJ(V, ep)[0]) || 1, floor: o.y + 10 * s * Math.sin(R.el) };
        // wreck: a lid jammed up at the hatch, the head scorched (above)
        if (wr > 0) { const Tj = TF(MM(RY(0.6), RZ(-0.5 * wr)), [hr * 0.55, 0, -4]); addMesh(D, mBox(-2, 14, -1, 1.2, -14, 14), Tj, { fill: "#6d747a", only: "front" }); }
      }
      // ---- the hatch: lids (slide halves or iris blades) under the rim, then the rim with bolts (mid layer: over the shaft)
      const lidOpen = wr > 0 ? 1 : st.lid, lidC = shadeHex("#7a8188", 1);
      if (lidOpen < 0.999) {
        const yl = 0.9;
        if ((o.hatch || "slide") === "iris") {
          const a0 = hr * lidOpen, rot = lidOpen * 50 * D2R, dl = 26 * D2R;
          for (let i = 0; i < 6; i++) {
            const ph0 = rot + (i / 6) * 2 * Math.PI, ph1 = rot + ((i + 1) / 6) * 2 * Math.PI, q = [];
            q.push([a0 * Math.cos(ph0), yl, a0 * Math.sin(ph0)], [a0 * Math.cos(ph1), yl, a0 * Math.sin(ph1)]);
            for (let k = 0; k <= 5; k++) { const a = ph1 + dl - (k / 5) * (ph1 - ph0); q.push([hr * Math.cos(a), yl, hr * Math.sin(a)]); }
            D.mid.push({ d: pd(q.map((p) => PJ(V, p))), fill: shadeHex(lidC, i % 2 ? 0.92 : 1.06), stroke: shadeHex(lidC, 0.5), sw: Math.max(0.6, 0.8 * s) });
          }
        } else {
          const d = hr * lidOpen;
          for (const sd of [-1, 1]) {
            const q = [], a1 = Math.acos(clamp(d / hr, 0, 1));
            for (let k = 0; k <= 12; k++) { const a = -a1 + (k / 12) * 2 * a1; q.push([sd * hr * Math.cos(a), yl, hr * Math.sin(a)]); }
            D.mid.push({ d: pd(q.map((p) => PJ(V, p))), fill: shadeHex(lidC, sd > 0 ? 0.94 : 1.04), stroke: shadeHex(lidC, 0.5), sw: Math.max(0.6, 0.8 * s) });
            const zc = Math.sqrt(Math.max(0, hr * hr - d * d)), x1 = sd * d;
            D.mid.push({ d: pd([PJ(V, [x1, yl, -zc]), PJ(V, [x1, yl, zc])], false), stroke: INK, sw: Math.max(1, 1.5 * s) });
            for (const off of [6, 14]) { const xx = d + off; if (xx < hr - 2) { const z2 = Math.sqrt(hr * hr - xx * xx) - 1.5; D.mid.push({ d: pd([PJ(V, [sd * xx, yl, -z2]), PJ(V, [sd * xx, yl, z2])], false), stroke: shadeHex(lidC, 0.62), sw: Math.max(0.5, 0.6 * s) }); } }
          }
        }
      }
      { // the rim: a raised steel ring (outer band toward the camera + the top annulus) with 12 bolts
        const out = ell(SEN.rim, 1.8, nH), inn = ell(hr, 1.8, nH), bot = ell(SEN.rim, 0, nH), rc = "#5f666d";
        const band = []; for (let i = 0; i <= nH / 2; i++) band.push(bot[i]); for (let i = nH / 2; i >= 0; i--) band.push(out[i]);
        D.mid.push({ d: pd(band), fill: shadeHex(rc, 0.7), stroke: "none" });
        D.mid.push({ d: pd(out) + " " + pd(inn.slice().reverse()), fill: rc, stroke: "none" });
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI + 0.13, p = PJ(V, [32.5 * Math.cos(a), 1.85, 32.5 * Math.sin(a)]), rr = Math.max(0.6, 0.9 * s); D.mid.push({ d: `M${f1(p[0] - rr)},${f1(p[1])}a${f1(rr)},${f1(rr * 0.6)} 0 1,0 ${f1(2 * rr)},0a${f1(rr)},${f1(rr * 0.6)} 0 1,0 ${f1(-2 * rr)},0`, fill: "#33383d" }); }
        D.mid.push({ d: pd(inn), fill: "none", stroke: INK, sw: Math.max(0.9, 1.3 * s) }, { d: pd(hull2([...out, ...bot])), fill: "none", stroke: INK, sw: Math.max(1.1, 1.8 * s) });
      }
      flushDL(E, D);
      // ---- effects: glow of the eye, fire, rim dust + sparks on the way up, wreck sparks / smoke, the empty wisp
      const X = E.X;
      if (!E.glow) { E.glow = el("circle", { opacity: 0 }, E.FXG); }
      if (eyeP && eyeC && eyeC !== RBC.off) { E.glow.setAttribute("cx", f1(eyeP[0])); E.glow.setAttribute("cy", f1(eyeP[1])); E.glow.setAttribute("r", f1(Math.max(3.5, 5.5 * s))); E.glow.setAttribute("fill", eyeC); E.glow.setAttribute("opacity", f3(0.24 + 0.05 * Math.sin(t * 7))); } else E.glow.setAttribute("opacity", 0);
      fxFire(X, o, t, S, muzz && e > 0.85 ? muzz : [], ejp, e > 0.85);
      const bits = [];
      if (st.ph) { const cy = PJ(V, [0, 0, 0]); bits.push({ t: st.ph.a, x: cy[0], y: cy[1], k: s, n: 7, seed: (o.id || "s") + "d0" + st.ph.a, kind: "dust", dx: 50 * s, spread: [-150, -30] }); bits.push({ t: st.ph.tA + 0.05, x: cy[0], y: cy[1] - 2 * s, k: s * 0.8, n: 8, seed: (o.id || "s") + "sp" + st.ph.a, kind: "spark", dx: 34 * s }); bits.push({ t: st.ph.b, x: cy[0], y: cy[1], k: s, n: 5, seed: (o.id || "s") + "d1" + st.ph.a, kind: "dust", dx: 60 * s, spread: [-170, -10] }); }
      const wt = wreckT(o);
      if (wt != null && e > 0.1) { const hp = PJ(V, [0, SEN.hp * e - (1 - e) * 0, 0]); const t0 = Math.max(wt, -100); for (let k = 0; k < 6; k++) { const tk = t0 > -99 ? t0 + k * 0.9 : Math.floor(t / 0.9) * 0.9 - k * 0.9; if (t - tk < 0.6 && t >= tk) bits.push({ t: tk, x: hp[0] + ((k % 3) - 1) * 9 * s, y: hp[1], k: s, n: 6, seed: (o.id || "s") + "wr" + tk.toFixed(2), kind: "spark" }); } }
      fxBits(X, t, bits);
      // smoke column (wreck) / the empty wisp from both muzzles
      if (!E.wisp) E.wisp = Array.from({ length: 8 }, () => el("circle", { fill: "#bfbab0", opacity: 0 }, E.FXG));
      E.wisp.forEach((c, j) => {
        let show = false;
        if (wt != null && e > 0.1) { const per = 2.4, ph = ((t + (j * per) / 8) % per) / per, b = PJ(V, [0, SEN.hp + 4, 0]); c.setAttribute("cx", f1(b[0] + Math.sin(ph * 5 + j) * 6 * s + ph * 14 * s)); c.setAttribute("cy", f1(b[1] - ph * 70 * s)); c.setAttribute("r", f1((4 + 12 * ph) * s)); c.setAttribute("fill", "#4a4b4d"); c.setAttribute("opacity", f3(0.5 * (1 - ph) * wr)); show = true; }
        else if (o.empty != null && t >= o.empty && t < o.empty + 2.6 && muzz && j < 6) { const u = (t - o.empty - j * 0.12) / 2.2; if (u > 0 && u < 1) { const m = muzz[j % 2]; c.setAttribute("cx", f1(m.p[0] + Math.sin(u * 6 + j) * 3 * s)); c.setAttribute("cy", f1(m.p[1] - u * 30 * s)); c.setAttribute("r", f1((1.2 + 3.5 * u) * s)); c.setAttribute("fill", "#d9d5cc"); c.setAttribute("opacity", f3(0.4 * (1 - u))); show = true; } }
        if (!show) c.setAttribute("opacity", 0);
      });
    }
    OBJ.sentinel = { make: makeSentinel, draw: drawSentinel };
    GEO.sentinel = (o, S) => senGeo(o, S);

    // ================================================================ GUN_ARM — a 6-axis industrial arm folded into a wall recess
    // { type: "gun_arm", id?, x, y (the centre of the recess opening on the wall, stage px), side?: "left" | "right" | "back" (which wall:
    //   it unfolds toward the hall centre; wallYaw?: deg = the wall's normal, 90 = facing right), floor? (screen y of the floor under the
    //   mount: sets its size + where brass lands; default ≈ 2.5 m below), s?, size?, state?: "out" | "folded", unfold?: [t0, t1]
    //   (panel doors swing open, then shoulder, elbow, wrist unfold in turn — overshoot, settle — pistons extend, cables swing),
    //   fold?: [t0, t1], tool?: "gun" (default: a short black carbine with a drum magazine) | "gripper" | "none", grip?: 0..1 | [[t, v]]
    //   (gripper open), reach?: [[t, x, y, h?]] (the gripper / wrist goes to that floor point, h units above it), pose?: [[t, j1, j2, j3]]
    //   (manual joint keys, deg: j1 = arm plane round the wall normal (0 = along the wall), j2 = shoulder from the normal, j3 = elbow),
    //   elbow?: "up" | "down", aim / pan / tilt / track / fire / crowd / target(s) / kill / miss / empty / wreck / eye / speed … like
    //   sentinel (arc default: ±85° round the wall normal), color? ("#d9a12a" industrial yellow; "#8c9399" grey), doorColor?, doors?: false }
    const ARM = { L1: 44, L2: 40, sh: -9, rw: 50, rh: 22, rd: 26 };
    function armGeo(o, S) {
      if (o._rb && o._rb.S === S) return o._rb;
      const side = o.side || o.wall || (["back", "left", "right"].includes(o.mount) ? o.mount : "left"), wy = o.wallYaw != null ? o.wallYaw : side === "right" ? -90 : side === "back" ? 0 : 90;
      let floor = o.floor; if (floor == null) { floor = o.y + 140 * scaleAt(S.plate, o.y, o.x); floor = o.y + 140 * scaleAt(S.plate, floor, o.x); }
      const sF = scaleAt(S.plate, floor, o.x), s = (o.s || sF) * (o.size || 1), A = rbAngles(S, o, o.x, o.y), azd = A.az / D2R;
      const mnt = !o.mount || ["back", "left", "right"].includes(o.mount) ? "wall" : o.mount, a = mnt === "ceiling" ? [0, -1, 0] : mnt === "floor" ? [0, 1, 0] : [Math.sin(wy * D2R), 0, Math.cos(wy * D2R)], up = mnt === "wall" ? [0, 1, 0] : [0, 0, 1], b = v3.norm(v3.cross(up, a)), sh = mnt === "wall" ? ARM.sh : 13;
      const Wm = v3.add(W0(S, o.x, floor, sF), [0, (floor - o.y) / sF, 0]), reach = 0.8 * (ARM.L1 + ARM.L2);
      const pw = v3.add(Wm, v3.add(v3.mul(a, 12), [0, -6, 0])), facing = mnt === "wall" && Math.abs(wrap180(wy - (-A.az / D2R))) < 40; // a wall facing the camera (back wall)
      if (!o.arc && o.tool !== "gripper") HID(o, "arc", [wy - 105, wy + 105]);
      const sp = PJ(view3(A.az, A.el, s, o.x, o.y), v3.add(v3.mul(a, 12), [0, -6, 0]));
      return HID(o, "_rb", { S, s, az: A.az, el: A.el, azd, a, b, up, wy, sh, wall: mnt === "wall", Wm, floor, rest: facing ? [wy + (o.x < 960 ? 55 : -55), -32] : [mnt === "wall" ? wy : 0, -14], facing, pw, scr: sp });
    }
    function armStage(o, t) {
      const ev = [...ranges(o.unfold).map((r) => ({ k: 1, a: r[0], b: r[1] })), ...ranges(o.fold).map((r) => ({ k: 0, a: r[0], b: r[1] }))].sort((p, q) => p.a - q.a);
      const out0 = ev.length ? (ev[0].k === 1 ? 0 : 1) : o.state === "folded" ? 0 : 1;
      let st = { door: out0, sh: out0, el: out0, wr: out0, mv: 0 };
      for (const v of ev) {
        if (t < v.a) break;
        const D = Math.max(0.4, v.b - v.a), u = (a0, a1) => segU(t, v.a + a0 * D, v.a + a1 * D);
        st = v.k ? { door: smooth(u(0, 0.26)), sh: backEase(u(0.18, 0.6)), el: backEase(u(0.36, 0.8)), wr: backEase(u(0.56, 1)), mv: t < v.b + 0.5 ? 1 : 0 }
          : { wr: 1 - smooth(u(0, 0.3)), el: 1 - smooth(u(0.14, 0.52)), sh: 1 - smooth(u(0.32, 0.74)), door: 1 - smooth(u(0.72, 1)), mv: t < v.b ? 1 : 0 };
        st.t0 = v.a;
      }
      return st;
    }
    // IK: the wrist to P (local frame, mount at the origin) → joint angles (deg) in the arm plane (a, d(j1))
    function armIK(R, P, elbow) {
      const { a, b, up } = R, Sh = v3.mul(a, R.sh), r = v3.sub(P, Sh), p = v3.dot(r, a), rp = v3.sub(r, v3.mul(a, p));
      const q0 = v3.len(rp), j1 = q0 < 1e-3 ? 0 : Math.atan2(v3.dot(rp, up), v3.dot(rp, b)) / D2R;
      const { L1, L2 } = ARM, Dd = clamp(Math.hypot(p, q0), Math.abs(L1 - L2) + 0.5, L1 + L2 - 0.4), al = Math.atan2(q0, p), be = Math.acos(clamp((L1 * L1 + Dd * Dd - L2 * L2) / (2 * L1 * Dd), -1, 1));
      const d = v3.add(v3.mul(b, Math.cos(j1 * D2R)), v3.mul(up, Math.sin(j1 * D2R))), sol = [al + be, al - be].map((j2) => { const E = v3.add(Sh, v3.mul(v3.add(v3.mul(a, Math.cos(j2)), v3.mul(d, Math.sin(j2))), L1)); return { j2, E }; });
      const pick = elbow === "down" ? (sol[0].E[1] < sol[1].E[1] ? sol[0] : sol[1]) : sol[0].E[1] >= sol[1].E[1] ? sol[0] : sol[1];
      const Wp = v3.add(Sh, v3.mul(v3.norm(r), Dd)), pe = v3.dot(v3.sub(pick.E, Sh), a), qe = v3.dot(v3.sub(pick.E, Sh), d), pw2 = v3.dot(v3.sub(Wp, Sh), a), qw = v3.dot(v3.sub(Wp, Sh), d);
      const j3 = Math.atan2(qw - qe, pw2 - pe) - pick.j2;
      return [j1, pick.j2 / D2R, wrap180(j3 / D2R)];
    }
    function armFK(R, j) {
      const { a, b, up } = R, Sh = v3.mul(a, R.sh), d = v3.add(v3.mul(b, Math.cos(j[0] * D2R)), v3.mul(up, Math.sin(j[0] * D2R)));
      const dir = (ang) => v3.add(v3.mul(a, Math.cos(ang * D2R)), v3.mul(d, Math.sin(ang * D2R)));
      const u1 = dir(j[1]), u2 = dir(j[1] + j[2]), w1 = dir(j[1] + 90), w2 = dir(j[1] + j[2] + 90), E = v3.add(Sh, v3.mul(u1, ARM.L1)), W = v3.add(E, v3.mul(u2, ARM.L2));
      return { Sh, E, W, u1, u2, w1, w2, d, n: v3.norm(v3.cross(a, d)) };
    }
    const FOLD = [0, 90, 170];
    function armJoints(o, t, R, aim) {
      const st = armStage(o, t);
      let J, g;
      if (o.pose) { J = [0, 1, 2].map((k) => { const K = o.pose.map((q) => [q[0], q[k + 1]]); return keyAt(K, t, FOLD[k]); }); }
      else {
        let P;
        const rk = o.reach && o.reach.length ? o.reach : null;
        if (rk) { const S = R.S; let cur = rk[0]; for (const q of rk) if (t >= q[0]) cur = q; const i = rk.indexOf(cur), nx = rk[i + 1]; const pt = (q) => { const W = W0(S, q[1], q[2]); return v3.sub(v3.add(W, [0, q[3] || 0, 0]), R.Wm); }; P = pt(cur); if (nx && t > cur[0]) P = v3.lerp(P, pt(nx), smooth(segU(t, cur[0], nx[0]))); if (t < rk[0][0]) P = pt(rk[0]); }
        else { g = dirOf(aim[0], aim[1]); P = v3.add(v3.mul(R.a, R.sh), v3.mul(v3.norm(v3.add(v3.mul(R.a, 1.05), g)), 0.8 * (ARM.L1 + ARM.L2))); P = v3.add(P, [0, -4, 0]); }
        const Ja = armIK(R, P, o.elbow);
        const j1 = FOLD[0] + wrap180(Ja[0] - FOLD[0]) * st.sh;
        J = [j1, lerp(FOLD[1], Ja[1], st.sh), lerp(FOLD[2], Ja[2], st.el)];
      }
      const K = armFK(R, J);
      const gAim = g || v3.norm(v3.add(K.u2, [0, -0.15, 0]));
      const gun = v3.norm(v3.lerp(K.u2, gAim, clamp(o.pose ? 1 : st.wr, 0, 1.15)));
      return { st, J, K, gun };
    }
    function makeArm(g, o, id) {
      if (o.list) return { list: true };
      const E = baseMake(g, o, id, { clip: true });
      E.X = fxMake(E.FXG, 1);
      return E;
    }
    function boxAt(O, ex, ey, ez) { // a box from corner O along three edge vectors
      const v = []; for (const [i, j, k] of [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]) v.push(v3.add(O, v3.add(v3.mul(ex, i), v3.add(v3.mul(ey, j), v3.mul(ez, k)))));
      return mkMesh(v, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]]);
    }
    function drawArm(E, o, t, on, S) {
      if (E.list) return;
      if (!on) return hideE(E);
      showE(E);
      const R = armGeo(o, S), s = R.s, hi = !o.color, col = o.color || "#f2f4f5", jc = hi ? "#f2f4f5" : "#3e4349", GR = "#2e3338", ACC = "#4fd8ff", AMB = hi ? 0.56 : 0.6, wr = wreckK(o, t), em = emptyK(o, t), { a, b, up } = R;
      o._z = o.z ?? R.floor;
      const V = view3(R.az, R.el, s, o.x, o.y), D = DL(V, R.wall ? { n: a, d: 0 } : null);
      const lr = lastRound(o, t), firing = lr && lr.age < 0.13;
      let aim = rbAim(o, t); aim = [aim[0] + (firing ? Math.sin(t * 67) * 0.9 : 0), aim[1] - 9 * em - 22 * wr + (lr && lr.age < 0.08 ? 2.2 * (1 - lr.age / 0.08) : 0)];
      const { st, J, K, gun } = armJoints(o, t, R, aim);
      const out = Math.max(st.sh, st.el, st.wr);
      // ---- the recess: interior (clipped to the opening), its lip, the panel doors
      const Q = (bb, uu, aa) => v3.add(v3.mul(b, bb), v3.add(v3.mul(up, uu), v3.mul(a, aa))), rk = o.recess ?? (R.facing ? 0.75 : 1), rw = ARM.rw * rk, rh = ARM.rh * rk, rd = ARM.rd; // recess: size multiplier (the folded arm needs ≈ 1)
      const opening = !R.wall ? [] : [Q(-rw, -rh, 0), Q(rw, -rh, 0), Q(rw, rh, 0), Q(-rw, rh, 0)].map((p) => PJ(V, p));
      E.cpp.setAttribute("d", pd(opening));
      if (R.wall) {
      const back0 = { z: -1e9, cmds: [] }; D.back.push(back0);
      const ic = "#3a4249";
      back0.cmds.push({ d: pd([Q(-rw, -rh, -rd), Q(rw, -rh, -rd), Q(rw, rh, -rd), Q(-rw, rh, -rd)].map((p) => PJ(V, p))), fill: "#323a41" });
      for (const [pts, n] of [[[Q(-rw, rh, 0), Q(rw, rh, 0), Q(rw, rh, -rd), Q(-rw, rh, -rd)], v3.mul(up, -1)], [[Q(-rw, -rh, 0), Q(rw, -rh, 0), Q(rw, -rh, -rd), Q(-rw, -rh, -rd)], up], [[Q(-rw, -rh, 0), Q(-rw, rh, 0), Q(-rw, rh, -rd), Q(-rw, -rh, -rd)], b], [[Q(rw, -rh, 0), Q(rw, rh, 0), Q(rw, rh, -rd), Q(rw, -rh, -rd)], v3.mul(b, -1)]])
        if (v3.dot(n, V.v) > 0) back0.cmds.push({ d: pd(pts.map((p) => PJ(V, p))), fill: shadeHex(ic, 0.8 + 0.4 * Math.max(0, v3.dot(n, LIGHT))), stroke: "#1a1d21", sw: Math.max(0.5, 0.6 * s) });
      for (const uu of [-9, 9]) back0.cmds.push({ d: pd([PJ(V, Q(-rw + 2, uu, -rd)), PJ(V, Q(rw - 2, uu, -rd))], false), stroke: "#3a4047", sw: Math.max(0.7, 1.2 * s) });
      { const lp = PJ(V, Q(rw - 6, rh - 4, -rd)); back0.cmds.push({ d: `M${f1(lp[0] - 1.2 * s)},${f1(lp[1])}a${f1(1.2 * s)},${f1(1.2 * s)} 0 1,0 ${f1(2.4 * s)},0a${f1(1.2 * s)},${f1(1.2 * s)} 0 1,0 ${f1(-2.4 * s)},0`, fill: out > 0.05 ? RBC.red : RBC.green }); }
      const lipO = [Q(-rw - 2.6, -rh - 2.6, 0.2), Q(rw + 2.6, -rh - 2.6, 0.2), Q(rw + 2.6, rh + 2.6, 0.2), Q(-rw - 2.6, rh + 2.6, 0.2)].map((p) => PJ(V, p));
      D.mid.push({ d: pd(lipO) + " " + pd(opening.slice().reverse()), fill: o.doorColor ? shadeHex(o.doorColor, 0.8) : hi ? GR : "#565c63", stroke: "none" });
      D.mid.push({ d: pd(lipO), fill: "none", stroke: INK, sw: Math.max(1, 1.5 * s) }, { d: pd(opening), fill: "none", stroke: INK, sw: Math.max(0.8, 1.1 * s) });
      for (const [bb, uu] of [[-rw - 1.3, -rh - 1.3], [rw + 1.3, -rh - 1.3], [rw + 1.3, rh + 1.3], [-rw - 1.3, rh + 1.3]]) { const p = PJ(V, Q(bb, uu, 0.3)); D.mid.push({ d: `M${f1(p[0] - 0.8 * s)},${f1(p[1])}a${f1(0.8 * s)},${f1(0.8 * s)} 0 1,0 ${f1(1.6 * s)},0a${f1(0.8 * s)},${f1(0.8 * s)} 0 1,0 ${f1(-1.6 * s)},0`, fill: "#2c3135" }); }
      if (o.doors !== false) {
        const dcol = o.doorColor || (hi ? "#e9edf0" : "#59606a");
        if (o.doors === "swing") { // two leaves swing out on hinges at the outer edges
          const th = 104 * st.door * D2R;
          for (const sd of [-1, 1]) {
            const H = Q(sd * rw, -rh, 0), dir = v3.add(v3.mul(b, -sd * Math.cos(th)), v3.mul(a, Math.sin(th))), nrm = v3.add(v3.mul(b, sd * Math.sin(th)), v3.mul(a, Math.cos(th)));
            const dm = addMesh(D, boxAt(H, v3.mul(dir, rw - 0.2), v3.mul(up, 2 * rh), v3.mul(nrm, 1.4)), TF(), { fill: dcol, only: "front" });
            const P3 = (w, h) => v3.add(H, v3.add(v3.mul(dir, w), v3.add(v3.mul(up, h), v3.mul(nrm, 1.45))));
            if (faceOn(D, nrm)) { line3(D, dm, P3(3, rh), P3(rw - 3, rh), { stroke: shadeHex(dcol, 0.55), sw: Math.max(0.5, 0.7 * s) }); for (const [w, h] of [[2.2, 2.2], [rw - 2.4, 2.2], [2.2, 2 * rh - 2.2], [rw - 2.4, 2 * rh - 2.2]]) circ3(D, dm, P3(w, h), nrm, 0.75, { fill: "#2c3135" }, 6); }
          }
        } else { // default: two leaves slide apart into the wall (clipped by the opening)
          const sl = rw * smooth(st.door) * 1.02;
          for (const sd of [-1, 1]) {
            if (sl >= rw - 0.1) continue;
            const x0 = sd < 0 ? -rw - sl : sl, x1 = sd < 0 ? -sl : rw + sl;
            const part = { z: 1e6 + sd, cmds: [] }; D.back.push(part);
            const corners = [Q(x0, -rh, -0.4), Q(x1, -rh, -0.4), Q(x1, rh, -0.4), Q(x0, rh, -0.4)].map((p) => PJ(V, p));
            part.cmds.push({ d: pd(corners), fill: shadeHex(dcol, sd < 0 ? 1.04 : 0.94), stroke: INK, sw: Math.max(0.9, 1.3 * s) });
            for (const uu of [-rh * 0.34, rh * 0.34]) part.cmds.push({ d: pd([PJ(V, Q(x0 + 2.5, uu, -0.35)), PJ(V, Q(x1 - 2.5, uu, -0.35))], false), stroke: shadeHex(dcol, 0.6), sw: Math.max(0.5, 0.7 * s) });
            for (const [bb, uu] of [[x0 + 2.4, -rh + 2.4], [x1 - 2.4, -rh + 2.4], [x0 + 2.4, rh - 2.4], [x1 - 2.4, rh - 2.4]]) { const p = PJ(V, Q(bb, uu, -0.35)); part.cmds.push({ d: `M${f1(p[0] - 0.8 * s)},${f1(p[1])}a${f1(0.8 * s)},${f1(0.8 * s)} 0 1,0 ${f1(1.6 * s)},0a${f1(0.8 * s)},${f1(0.8 * s)} 0 1,0 ${f1(-1.6 * s)},0`, fill: "#2c3135" }); }
            if (hi) { const ex = sd < 0 ? x1 - 1.2 : x0 + 1.2, sq = [PJ(V, Q(ex, -rh + 3, -0.35)), PJ(V, Q(ex, rh - 3, -0.35))]; part.cmds.push({ d: pd(sq, false), stroke: ACC, sw: Math.max(1.2, 1.8 * s), op: 0.35 }, { d: pd(sq, false), stroke: "#c8f6ff", sw: Math.max(0.5, 0.55 * s) }); }
            const lp = PJ(V, Q(sd < 0 ? x1 - 4 : x0 + 4, 0, -0.35)); part.cmds.push({ d: `M${f1(lp[0] - 1.1 * s)},${f1(lp[1])}a${f1(1.1 * s)},${f1(1.1 * s)} 0 1,0 ${f1(2.2 * s)},0a${f1(1.1 * s)},${f1(1.1 * s)} 0 1,0 ${f1(-2.2 * s)},0`, fill: st.door > 0.02 ? RBC.amber : "#3a2a12" });
          }
        }
      }
      }
      // ---- the arm: base plate, shoulder turret (rolls j1), joint housings, links, pistons, cables
      const Twall = { R: [b[0], up[0], a[0], b[1], up[1], a[1], b[2], up[2], a[2]], t: [0, 0, 0] };
      const lc = wr > 0 ? shadeHex(col, 1 - 0.3 * wr) : col;
      addMesh(D, mBox(-15, 15, -15, 15, R.wall ? -rd : -1.5, (R.wall ? -rd : -1.5) + 3.5), Twall, { fill: hi ? GR : "#4b5157" });
      const Tsh = TT(Twall, TF(RZ(J[0] * D2R), [0, 0, 0]));
      const zb = R.wall ? -rd : -1.5, tur = addMesh(D, mCylZ(11, 11, zb + 3.5, R.sh - 4, NS(11, s)), Tsh, { fill: hi ? GR : jc, smooth: true });
      for (let k = 0; k < 6; k++) { const an = (k / 6) * 2 * Math.PI; circ3(D, tur, TP(Tsh, [8.6 * Math.cos(an), 8.6 * Math.sin(an), R.sh - 3.95]), a, 0.9, { fill: "#1f2226" }, 6); }
      const { Sh, E: El, W: Wr, u1, u2, w1, w2, n } = K, nS = NS(9.5, s, 8, 16);
      const hsg = addMesh(D, mCylZ(9.6, 9.6, 0, 1, nS), TAB(v3.sub(Sh, v3.mul(n, 8.2)), v3.add(Sh, v3.mul(n, 8.2)), u1), { fill: jc, smooth: true, lw: 2, amb: AMB });
      const lk1 = addMesh(D, mCylZ(7.2, 6.1, 0, 1, 8), TAB(Sh, El, n), { fill: lc, lw: 2, amb: AMB });
      const heb = addMesh(D, mCylZ(8, 8, 0, 1, nS), TAB(v3.sub(El, v3.mul(n, 7)), v3.add(El, v3.mul(n, 7)), u2), { fill: jc, smooth: true, lw: 1.9, amb: AMB });
      const lk2 = addMesh(D, mCylZ(5.8, 4.8, 0, 1, 8), TAB(El, Wr, n), { fill: lc, lw: 1.9, amb: AMB });
      if (hi) for (const [P0, uu, r0, at] of [[Sh, u1, 7.5, 10.2], [El, u1, 7.3, -11.2], [El, u2, 6.1, 8.4], [Wr, u2, 5.2, -7.6]]) addMesh(D, mCylZ(r0, r0, 0, 1, 10), TAB(v3.add(P0, v3.mul(uu, at)), v3.add(P0, v3.mul(uu, at + 1.6)), n), { fill: GR, smooth: true, lw: 1.3 }); // graphite joint rings
      for (const [res, P0, P1, rr] of [[lk1, Sh, El, 7.2], [lk2, El, Wr, 5.8]]) for (const sd of [1, -1]) { const nn = v3.mul(n, sd); if (!faceOn(D, nn)) continue; const A0 = v3.add(v3.lerp(P0, P1, 0.22), v3.mul(nn, rr * 0.93)), A1 = v3.add(v3.lerp(P0, P1, 0.8), v3.mul(nn, rr * 0.82)); if (hi) { line3(D, res, A0, A1, { stroke: ACC, sw: Math.max(1.3, 1.9 * s), op: 0.32 }); line3(D, res, A0, A1, { stroke: "#c8f6ff", sw: Math.max(0.5, 0.55 * s) }); } else line3(D, res, A0, A1, { stroke: shadeHex(lc, 0.55), sw: Math.max(0.5, 0.7 * s) }); for (const u of [0.3, 0.72]) circ3(D, res, v3.add(v3.lerp(P0, P1, u), v3.mul(nn, rr * (u < 0.5 ? 0.93 : 0.85))), nn, 0.75, { fill: hi ? "#9aa4ad" : "#2c3135" }, 6); }
      const fl = addMesh(D, mCylZ(5.6, 5.6, 0, 1, NS(5.6, s, 8, 12)), TAB(v3.sub(Wr, v3.mul(u2, 2)), v3.add(Wr, v3.mul(gun, 3.2)), n), { fill: hi ? GR : jc, smooth: true, lw: 1.7 });
      // seams on the links + joint caps + joint lights (state colour)
      let ec = eyeHex(o.eye != null ? stepK(o.eye, t, "green") : out < 0.5 ? "off" : eyeAt(o, t, true, R)); if (hi && o.eye == null && ec === RBC.green) ec = ACC;
      for (const [Pp, rr, res] of [[Sh, 9.6, hsg], [El, 8, heb]]) for (const sd of [1, -1]) { const nn = v3.mul(n, sd), c = v3.add(Pp, v3.mul(nn, rr === 9.6 ? 8.25 : 7.05)); if (circ3(D, res, c, nn, rr * (hi ? 0.66 : 0.55), { fill: hi ? GR : shadeHex(jc, 1.25), stroke: INK, sw: Math.max(0.5, 0.7 * s) }, 14)) { if (hi) circ3(D, res, c, nn, rr * 0.44, { fill: "none", stroke: ec === RBC.off ? "#4a5258" : ACC, sw: Math.max(0.7, 0.9 * s) }, 14); circ3(D, res, c, nn, rr * 0.2, { fill: ec === RBC.off ? "#2b3035" : ec }, 8); } }
      // pistons beside the links (on the +n side): shoulder ram and elbow ram, rods slide with the joints
      const ram = (A0, B0, rr, max) => { const L = v3.len(v3.sub(B0, A0)) || 1, c = Math.min(L * 0.58, max); addMesh(D, mCylZ(rr, rr, 0, 1, 8), TAB(A0, v3.lerp(A0, B0, c / L), n), { fill: hi ? GR : "#555b61", smooth: true, lw: 1.4 }); addMesh(D, mCylZ(rr * 0.52, rr * 0.52, 0, 1, 6), TAB(v3.lerp(A0, B0, (c - 0.8) / L), B0, n), { fill: "#d5dade", smooth: true, lw: 1.2 }); };
      ram(v3.add(v3.add(Sh, v3.mul(a, -5)), v3.add(v3.mul(K.d, -13), v3.mul(n, 7.5))), v3.add(v3.add(Sh, v3.mul(u1, 24)), v3.add(v3.mul(w1, -6.8), v3.mul(n, 7.5))), 2.6, 18);
      ram(v3.add(v3.add(Sh, v3.mul(u1, 28)), v3.add(v3.mul(w1, 7), v3.mul(n, 6))), v3.add(v3.add(El, v3.mul(u2, 13)), v3.add(v3.mul(w2, 5.5), v3.mul(n, 6))), 2.2, 15);
      // cables: a loose loop from the shoulder turret to the elbow and on to the wrist, sagging, swinging after a move
      { const sway = (st.mv ? 3.2 * Math.sin((t - (st.t0 || 0)) * 6.5) * Math.exp(-Math.max(0, t - (st.t0 || 0)) * 0.6) : 0) + (firing ? 0.6 * Math.sin(t * 40) : 0) + 1.1 * Math.sin(t * 1.7);
        for (const [P0, P1, sag] of [[v3.add(v3.add(Sh, v3.mul(a, -5)), v3.mul(n, -10.5)), v3.add(El, v3.mul(n, -8.2)), 11], [v3.add(El, v3.mul(n, -8)), v3.add(Wr, v3.mul(n, -5.8)), 7]]) {
          const mid = v3.add(v3.lerp(P0, P1, 0.5), v3.add([0, -sag, 0], v3.mul(n, -sway))), q = [];
          for (let i = 0; i <= 10; i++) { const u = i / 10, p = v3.add(v3.add(v3.mul(P0, (1 - u) * (1 - u)), v3.mul(mid, 2 * u * (1 - u))), v3.mul(P1, u * u)); q.push(PJ(V, p)); }
          const part = { z: DEPTH(V, mid) - 1, cmds: [{ d: pd(q, false), stroke: INK, sw: Math.max(1.6, 2.7 * s) }, { d: pd(q, false), stroke: hi ? GR : "#26292d", sw: Math.max(0.9, 1.5 * s) }] };
          D[sideOf(D, mid)].push(part);
        }
      }
      // ---- the tool on the wrist: the gun (carbine, drum magazine), a two-finger gripper, or nothing
      let muzz = [], ejp = null;
      const tool = o.tool || "gun";
      const gx = v3.norm(v3.cross([0, 1, 0], gun).every((v) => Math.abs(v) < 1e-4) ? [1, 0, 0] : v3.cross([0, 1, 0], gun)), gy = v3.cross(gun, gx);
      const G0 = v3.add(Wr, v3.mul(gun, 3.2)), GS = 1.45;
      if (tool === "gun") {
        const rec = lr && lr.age < 0.08 ? 1.6 * (1 - lr.age / 0.08) : 0;
        const Tg = { R: [gx[0], gy[0], gun[0], gx[1], gy[1], gun[1], gx[2], gy[2], gun[2]].map((v) => v * GS), t: v3.add(G0, v3.add(v3.mul(gy, -5.6 * GS), v3.mul(gun, -rec * GS))) };
        const gc = "#23262a";
        addMesh(D, mBox(-1.4, 1.4, 0, 5.6, -3, 3), Tg, { fill: hi ? GR : jc, lw: 1.4 });
        const rcv = addMesh(D, mBox(-2.1, 2.1, -3.2, 1.6, -9, 9), Tg, { fill: gc, lw: 1.6 });
        addMesh(D, mBox(-0.9, 0.9, 1.6, 2.7, -7, 6), Tg, { fill: "#30343a", lw: 1.2 });
        addMesh(D, mCylZ(1.8, 1.8, 9, 16, 8), Tg, { fill: "#2c3035", smooth: true, lw: 1.4 });
        addMesh(D, mCylZ(1.05, 1.05, 16, 23, 6), Tg, { fill: "#30343a", smooth: true, lw: 1.2 });
        const mz = addMesh(D, mCylZ(1.6, 1.6, 22, 26, 8), Tg, { fill: "#1b1d20", smooth: true, lw: 1.3 });
        const dr = addMesh(D, mCylX(5, 5, -1.9, 1.9, NS(5, s, 10, 16)), TT(Tg, TF(I3, [0, -7, -2.5])), { fill: "#2f3338", smooth: true, lw: 1.5 });
        for (const sd of [1, -1]) { const nn = MV(Tg.R, [sd, 0, 0]); if (circ3(D, dr, TP(Tg, [sd * 1.95, -7, -2.5]), nn, 3.4, { fill: "none", stroke: "#4a5057", sw: Math.max(0.5, 0.6 * s) }, 12)) circ3(D, dr, TP(Tg, [sd * 1.95, -7, -2.5]), nn, 1.2, { fill: "#1a1c1f" }, 8); }
        { const nn = MV(Tg.R, [1, 0, 0]); if (faceOn(D, nn)) decal(D, rcv, TP(Tg, [2.15, 0, 2]), { d: pd([PJ(V, TP(Tg, [2.15, 0.6, 0])), PJ(V, TP(Tg, [2.15, 0.6, 4])), PJ(V, TP(Tg, [2.15, -1.2, 4])), PJ(V, TP(Tg, [2.15, -1.2, 0]))]), fill: "#0d0e10" }); }
        const tip = TP(Tg, [0, 0, 26]); circ3(D, mz, tip, gun, 0.9, { fill: "#030404" }, 8);
        const p0 = PJ(V, TP(Tg, [0, 0, 20])), p1 = PJ(V, tip), dd = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        muzz = [{ p: p1, dir: dd > 0.5 ? [(p1[0] - p0[0]) / dd, (p1[1] - p0[1]) / dd] : [0, -1], k: s * 1.05, round: dd < 3 * s }];
        const ep = PJ(V, TP(Tg, [2.2, 0, 2])), ep2 = PJ(V, TP(Tg, [9, 0, 2])); ejp = { p: ep, k: s * 1.05, side: Math.sign(ep2[0] - ep[0]) || 1, floor: R.floor };
      } else if (tool === "gripper") {
        const gr = clamp(smK(o.grip, t, 0.6), 0, 1);
        const Tg = { R: [gx[0], gy[0], gun[0], gx[1], gy[1], gun[1], gx[2], gy[2], gun[2]].map((v) => v * GS), t: G0 };
        addMesh(D, mBox(-4.5, 4.5, -2.4, 2.4, 0, 4.5), Tg, { fill: hi ? GR : jc });
        for (const sd of [-1, 1]) { const off = sd * (1.4 + 3.2 * gr); addMesh(D, mBox(off - 1.1, off + 1.1, -2, 2, 4.5, 12.5), Tg, { fill: lc, lw: 1.4, amb: AMB }); addMesh(D, mBox(off - (sd > 0 ? 1.1 : -0.2), off + (sd > 0 ? 0.2 : 1.1), -2, 2, 11, 13.5), Tg, { fill: jc, lw: 1.2 }); }
      }
      flushDL(E, D);
      // ---- effects: fire, the empty wisp, wreck sparks
      fxFire(E.X, o, t, S, out > 0.95 && tool === "gun" ? muzz : [], ejp, out > 0.95);
      const bits = [];
      const wt = wreckT(o);
      if (wt != null) { const p = PJ(V, El); for (let k = 0; k < 5; k++) { const tk = wt > -1e8 ? wt + k * 0.8 : Math.floor(t / 0.8) * 0.8 - k * 0.8; if (t >= tk && t - tk < 0.6) bits.push({ t: tk, x: p[0], y: p[1], k: s, n: 6, seed: (o.id || "a") + "wr" + tk.toFixed(2), kind: "spark" }); } }
      if (st.mv && st.t0 != null && ranges(o.unfold).some((r) => r[0] === st.t0)) { const p = PJ(V, [0, 0, 0]); bits.push({ t: st.t0 + 0.05, x: p[0], y: p[1], k: s, n: 6, seed: (o.id || "a") + "du" + st.t0, kind: "dust", dx: 60 * s, spread: [60, 120] }); }
      fxBits(E.X, t, bits);
    }
    OBJ.gun_arm = { make: makeArm, draw: drawArm };
    GEO.gun_arm = (o, S) => armGeo(o, S);

    // ================================================================ TURRET_DOME — the gate / shore turret
    // { type: "turret_dome", id?, x, y (where its base sits: a gate top, the shore), ground? (screen y of the floor under it: its size
    //   and height; default y), s?, size?, post?: true (a steel post down to the ground), count?: n + gap? (units between domes, 75) +
    //   along? (deg: the row's direction on the ground, 90 = to the right; with perspective from the plate's ground line) → a row of n
    //   domes, list?: [{ …per dome overrides, by index }], state?: "up" | "folded", fold?: [t0, t1] (the barrel slides in, the dome
    //   splits and both halves fold down flat), rise?: [t0, t1] (back up), speaker?: [[t0, t1]] (the grille on the base crackles: rings
    //   + a flickering light), front? (deg: where the base's grille faces, 0 = the lens), pan / tilt / track / fire / shots / crowd /
    //   target(s) / kill / miss / empty / wreck / eye / rate (7) / speed … like sentinel, color? ("#8a9096") }
    const DOME = { r: 15.5, k: 1.5 };
    function domeGeo(o, S) {
      if (o._rb && o._rb.S === S) return o._rb;
      const gy = o.ground ?? o.y, sF = scaleAt(S.plate, gy, o.x), s = (o.s || sF) * (o.size || 1) * DOME.k, h = (gy - o.y) / sF, A = rbAngles(S, o, o.x, o.y), azd = A.az / D2R;
      const pw = v3.add(W0(S, o.x, gy, sF), [0, h + 15 * DOME.k, 0]), f = o.face || 1;
      return HID(o, "_rb", { S, s, az: A.az, el: A.el, azd, h, gy, rest: [(o.view === "side" ? 90 * f : 0) - azd, 0], pw, scr: [o.x, o.y - 15 * s] });
    }
    function domeRow(o, S) {
      if (!(o.count > 1) && !(Array.isArray(o.list) && o.list.length)) return null;
      const n = o.count > 1 ? o.count : o.list.length, gy = o.ground ?? o.y, sF = scaleAt(S.plate, gy, o.x), h = (gy - o.y) / sF, F = rbF(S);
      const W = W0(S, o.x, gy, sF), al = (o.along ?? 90) * D2R, gap = o.gap ?? 75, out = [];
      for (let i = 0; i < n; i++) {
        let x = o.x + i * gap * sF, y = o.y, g2 = gy;
        if (o.count > 1) { const Xi = W[0] + Math.sin(al) * gap * i, Zi = W[2] + Math.cos(al) * gap * i, si = -F / Zi, yy = yForScale(S, si); if (Zi < -1 && yy != null) { x = 960 + Xi * si; g2 = yy; y = yy - h * si; } }
        const it = (Array.isArray(o.list) && o.list[i]) || {};
        out.push({ ...o, count: undefined, list: undefined, x, y, ground: g2, ...it, id: it.id ?? (o.id ? `${o.id}${i + 1}` : undefined) });
      }
      return out;
    }
    function domeState(o, t) { // f: 0 up .. 1 folded flat; ret: barrel pulled in
      const ev = [...ranges(o.fold).map((r) => ({ k: 1, a: r[0], b: r[1] })), ...ranges(o.rise).map((r) => ({ k: 0, a: r[0], b: r[1] }))].sort((p, q) => p.a - q.a);
      let f = ev.length ? (ev[0].k === 1 ? 0 : 1) : o.state === "folded" ? 1 : 0, ret = f;
      for (const v of ev) {
        if (t < v.a) break;
        const D = Math.max(0.3, v.b - v.a);
        if (v.k) { ret = smooth(segU(t, v.a, v.a + 0.35 * D)); f = backEase(segU(t, v.a + 0.25 * D, v.b)); }
        else { f = 1 - smooth(segU(t, v.a, v.a + 0.7 * D)); ret = 1 - smooth(segU(t, v.a + 0.65 * D, v.b)); }
      }
      return { f, ret };
    }
    function makeDome(g, o, id) {
      if (o.count > 1 || o.list) return { list: true };
      const E = baseMake(g, o, id);
      E.X = fxMake(E.FXG, 1);
      E.rings = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#fff3c4", "stroke-linecap": "round", opacity: 0 }, E.FXG));
      E.glow = el("circle", { opacity: 0 }, E.FXG);
      return E;
    }
    function drawDome(E, o, t, on, S) {
      if (E.list) return;
      if (!on) return hideE(E);
      showE(E);
      const R = domeGeo(o, S), s = R.s, col = o.color || "#8a9096", wr = wreckK(o, t), em = emptyK(o, t), st = domeState(o, t), r = DOME.r;
      o._z = o.z ?? R.gy;
      const V = view3(R.az, R.el, s, o.x, o.y), D = DL(V, null);
      const lr = lastRound(o, t), firing = lr && lr.age < 0.13 && st.f < 0.05;
      let [yaw, pitch] = rbAim(o, t);
      yaw += firing ? Math.sin(t * 73) * 0.7 : 0; pitch += -6 * em - 14 * wr + (lr && lr.age < 0.08 ? 1.6 * (1 - lr.age / 0.08) : 0);
      const vib = firing ? Math.sin(t * 91) * 0.35 : 0;
      // post + base (fixed), the grille facing `front`
      if (o.post) addMesh(D, mCyl(6, 6, -R.h / DOME.k, 0, NS(6, s)), TF(), { fill: "#4f555b", smooth: true });
      const bs = addMesh(D, mCyl(17, 16.2, 0, 9, NS(17, s, 12, 24)), TF(), { fill: shadeHex(col, 0.82), smooth: true });
      const fl = addMesh(D, mCyl(17.8, 17.8, 8.2, 10.4, NS(17.8, s, 12, 24)), TF(), { fill: shadeHex(col, 0.7), smooth: true });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI + 0.13, n = v3.norm([Math.cos(a), 0.2, Math.sin(a)]); circ3(D, fl, [17.85 * Math.cos(a), 9.3, 17.85 * Math.sin(a)], n, 0.65, { fill: "#2a2e32" }, 6); }
      const fy = (smK(o.front, 0, 0) - R.azd) * D2R, fn = [Math.sin(fy), 0, Math.cos(fy)], ft = [Math.cos(fy), 0, -Math.sin(fy)], gc = v3.mul(fn, 16.7);
      const spk = inRanges(o.speaker, t);
      if (faceOn(D, fn)) {
        const P = (u, v) => v3.add(v3.add(gc, v3.mul(ft, u)), [0, 4.5 + v, 0]);
        decal(D, bs, gc, { d: pd([P(-5.5, -2.8), P(5.5, -2.8), P(5.5, 2.8), P(-5.5, 2.8)].map((p) => PJ(V, p))), fill: "#1c1f23", stroke: INK, sw: Math.max(0.6, 0.8 * s) });
        for (const v of [-1.4, 0, 1.4]) line3(D, bs, P(-4.3, v), P(4.3, v), { stroke: spk && Math.sin(t * 40 + v) > 0 ? "#ffd27a" : "#4a5058", sw: Math.max(0.5, 0.6 * s) });
      }
      // the dome: yaw frame; two halves either side of the slot, a dark core behind the slot; the barrel through the slot
      const Ty = TT(TF(RY(yaw * D2R), [vib * 0.3, 10.4, 0]), TF());
      const core = addMesh(D, mDome(14.4, 0, 12, 4), TT(Ty, TF(I3, [0, -15 * st.f, 0])), { fill: "#25292e", smooth: true, z: -0.8 });
      const fa = 102 * st.f * D2R, dc = wr > 0 ? shadeHex(col, 1 - 0.3 * wr) : col;
      let eyeP = null, eyeC = null;
      for (const sd of [1, -1]) {
        const hx = sd * (r + 1.3), Th = TT(TT(Ty, TF(RZ(-sd * fa), [hx, 0, 0])), TF(I3, [-hx + sd * 1.3, 0, 0]));
        const hf = addMesh(D, mDome(r, sd, 8, 5), Th, { fill: dc, smooth: true, lw: 2 });
        // seam ring at 45° and bolts round the foot (visible parts only)
        { let seg = []; const flush = () => { if (seg.length > 1) decal(D, hf, TP(Th, [sd * 8, 11, 0]), { d: pd(seg, false), stroke: shadeHex(dc, 0.55), sw: Math.max(0.5, 0.65 * s) }); seg = []; };
          for (let k = 0; k <= 12; k++) { const lo = (sd > 0 ? -Math.PI / 2 : Math.PI / 2) + (k / 12) * Math.PI, la = 0.72, nl = [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)], nW = MV(Th.R, nl); if (faceOn(D, nW)) seg.push(PJ(V, TP(Th, v3.mul(nl, r + 0.05)))); else flush(); } flush(); }
        for (let k = 1; k < 6; k++) { const lo = (sd > 0 ? -Math.PI / 2 : Math.PI / 2) + (k / 6) * Math.PI, nl = [Math.cos(0.12) * Math.cos(lo), Math.sin(0.12), Math.cos(0.12) * Math.sin(lo)]; circ3(D, hf, TP(Th, v3.mul(nl, r + 0.05)), MV(Th.R, nl), 0.7, { fill: "#2a2e32" }, 6); }
        if (sd > 0) { // the sensor eye on the right half
          const lo = Math.PI / 2 - 0.5, la = 0.5, nl = [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)], c = TP(Th, v3.mul(nl, r + 0.1)), nW = MV(Th.R, nl);
          eyeC = eyeHex(eyeAt(o, t, st.f < 0.2, R));
          if (circ3(D, hf, c, nW, 2.4, { fill: eyeC === RBC.off ? "#2b3035" : eyeC, stroke: INK, sw: Math.max(0.6, 0.8 * s) }, 12)) { circ3(D, hf, c, nW, 0.9, { fill: shadeHex(eyeC, 0.4) }, 8); eyeP = PJ(V, c); }
        }
      }
      // barrel: pivots at the dome's heart, pulled in before the fold
      let muzz = [];
      { const Tb = TT(TF(I3, [0, -15 * st.f, 0]), TT(Ty, TF(RX(pitch * D2R), [0, 5, -22 * st.ret])));
        const n = NS(2.2, s, 6, 10), rec = lr && lr.age < 0.08 ? 2.4 * (1 - lr.age / 0.08) : 0, Tr = TT(Tb, TF(I3, [0, 0, -rec]));
        addMesh(D, mCylZ(3.6, 3.6, 8, 14, n), Tb, { fill: "#2c3035", smooth: true, lw: 1.6 });
        addMesh(D, mCylZ(2, 2, 13, 29, n), Tr, { fill: "#2b2f34", smooth: true, lw: 1.6 });
        const mb = addMesh(D, mCylZ(2.8, 2.8, 27, 32, n), Tr, { fill: "#1d2024", smooth: true, lw: 1.6 });
        const tip = TP(Tr, [0, 0, 32]), ax = v3.norm(MV(Tr.R, [0, 0, 1])); circ3(D, mb, tip, ax, 1.3, { fill: "#030404" }, 8);
        const p0 = PJ(V, TP(Tr, [0, 0, 24])), p1 = PJ(V, tip), dd = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        muzz = [{ p: p1, dir: dd > 0.5 ? [(p1[0] - p0[0]) / dd, (p1[1] - p0[1]) / dd] : [0, -1], k: s * 0.9, round: dd < 2.5 * s }];
      }
      flushDL(E, D);
      if (eyeP && eyeC !== RBC.off) { E.glow.setAttribute("cx", f1(eyeP[0])); E.glow.setAttribute("cy", f1(eyeP[1])); E.glow.setAttribute("r", f1(Math.max(3, 4.5 * s))); E.glow.setAttribute("fill", eyeC); E.glow.setAttribute("opacity", f3(0.24 + 0.05 * Math.sin(t * 7))); } else E.glow.setAttribute("opacity", 0);
      const ep = PJ(V, TP(Ty, [3, 6, 10])); fxFire(E.X, o, t, S, st.f < 0.05 ? muzz : [], { p: ep, k: s * 0.8, side: 1, floor: o.y + 4 * s }, st.f < 0.05);
      // the speaker's crackle: rings both sides of the grille
      const gp = PJ(V, v3.add(gc, [0, 4.5, 0])), per = 0.55;
      E.rings.forEach((p, i) => {
        const k = Math.floor(i / 2), sd = i % 2 ? 1 : -1, age = ((t + (k * per) / 3) % per) / per, rr = (8 + 16 * age) * s / DOME.k;
        if (!spk) { p.setAttribute("opacity", 0); return; }
        const a0 = -40 * D2R, a1 = 40 * D2R;
        p.setAttribute("d", `M${f1(gp[0] + sd * rr * Math.cos(a0))},${f1(gp[1] + rr * Math.sin(a0))} A${f1(rr)},${f1(rr)} 0 0 ${sd > 0 ? 1 : 0} ${f1(gp[0] + sd * rr * Math.cos(a1))},${f1(gp[1] + rr * Math.sin(a1))}`);
        p.setAttribute("stroke-width", f2(Math.max(1, 1.6 * s / DOME.k))); p.setAttribute("opacity", f3(0.85 * (1 - age)));
      });
      const bits = []; const wt = wreckT(o);
      if (wt != null) { const p = PJ(V, [0, 20, 0]); for (let k = 0; k < 4; k++) { const tk = wt > -1e8 ? wt + k * 0.9 : Math.floor(t / 0.9) * 0.9 - k * 0.9; if (t >= tk && t - tk < 0.6) bits.push({ t: tk, x: p[0], y: p[1], k: s / DOME.k, n: 6, seed: (o.id || "d") + "wr" + tk.toFixed(2), kind: "spark" }); } }
      fxBits(E.X, t, bits);
    }
    OBJ.turret_dome = { make: makeDome, draw: drawDome, expand: (o, S) => domeRow(o, S) };
    GEO.turret_dome = (o, S) => domeGeo(o, S);

    // ================================================================ DRONE — small white quadcopter with a round loudspeaker under its belly
    // { type: "drone", id?, x, y (screen: the drone's centre), s? (px per unit) | ground? (screen y of the floor under it → its size),
    //   size? (1), minPx? (20: never drawn narrower than this: it reads in a wide shot), moves?: [[t, x, y], …] (smooth keys) |
    //   path?: { points: [[x, y], …], at?, dur? (s), ease?: "inOut" | "none" } (a smooth curve through the points), yaw?: deg | keys
    //   (25 = a three-quarter view; 0 = nose at the lens), bob?: 1 (hover bob), tilt? (auto: leans into its travel; false = level),
    //   ring?: [[t0, t1]] (a phone ringing from its speaker: ring-ring rings), card?: true | { color, len } (an orange key card
    //   dangling on a string, swinging with the drone), burst?: t (hit: flash, white pieces and rotors flying, falling to `floor`?),
    //   landed?: true | state: "landed" (rotors still: on a shelf / the ground), held?: actor key (in that actor's hands) + hold?: [t0, t1],
    //   light?: colour | [[t, colour]] (the LED; default green, red while ringing), glow?: false, color? ("#eef1f4") }
    function dronePath(o) {
      if (o._pth) return o._pth;
      const P = o.path.points, pts = [];
      for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 16; k++) { const u = k / 16, u2 = u * u, u3 = u2 * u; pts.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3))); } }
      pts.push(P[P.length - 1].slice());
      const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      return HID(o, "_pth", { pts, L });
    }
    function droneRaw(o, t, S) {
      let x = o.x, y = o.y;
      if (o.path && o.path.points && o.path.points.length > 1) {
        const Pp = dronePath(o), a = o.path.at || 0, d = o.path.dur || 3, u0 = segU(t, a, a + d), u = o.path.ease === "none" ? u0 : smooth(u0), tot = Pp.L[Pp.L.length - 1] * u;
        let i = 1; while (i < Pp.L.length - 1 && Pp.L[i] < tot) i++;
        const k = (tot - Pp.L[i - 1]) / Math.max(1e-6, Pp.L[i] - Pp.L[i - 1]); x = lerp(Pp.pts[i - 1][0], Pp.pts[i][0], k); y = lerp(Pp.pts[i - 1][1], Pp.pts[i][1], k);
      } else if (o.moves && o.moves.length) { x = keyAt(o.moves.map((q) => [q[0], q[1]]), t, o.x); y = keyAt(o.moves.map((q) => [q[0], q[2]]), t, o.y); }
      return [x, y];
    }
    const droneLanded = (o) => o.landed || o.state === "landed" || o.state === "shelf";
    function droneHeld(o, t) { if (!o.held) return false; const h = o.hold; return !h || (t >= h[0] && t < h[1]); }
    function droneScale(o, S, y) { const base = o.s || scaleAt(S.plate, o.ground ?? y, o.x) ; let s = base * (o.size || 1); if (26 * s < (o.minPx ?? 26)) s = (o.minPx ?? 26) / 26; return s; }
    function dronePos(o, t, S) {
      const tb = o.burst ?? o._burstAuto, T = tb != null ? Math.min(t, tb) : t;
      if (droneHeld(o, T) && S.actors[o.held]) { const A = S.actors[o.held]; if (A.handPx && A.cur) { const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1); return { x: (A.handPx[0][0] + A.handPx[1][0]) / 2, y: (A.handPx[0][1] + A.handPx[1][1]) / 2 - 4 * hs, s: Math.max(hs * 0.9, 0.2), gy: A.cur.y, held: true }; } }
      const [x, y] = droneRaw(o, T, S), bob = droneLanded(o) ? 0 : (o.bob ?? 1) * 1.6 * Math.sin(T * 2 * Math.PI * 0.85 + 0.6), s = droneScale(o, S, y);
      return { x, y: y + bob * s, s, gy: o.ground ?? null };
    }
    function makeDrone(g, o, id) {
      const E = baseMake(g, o, id);
      E.X = fxMake(E.FXG, 1);
      E.rot = []; E.rings = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#fff3c4", "stroke-linecap": "round", opacity: 0 }, E.FXG));
      E.card = el("g", {}, E.G); E.str = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.card); E.cd = el("path", { stroke: INK, "stroke-linejoin": "round" }, E.card); E.cdc = el("path", { fill: "#1a1a1a" }, E.card);
      E.glow = el("circle", { opacity: 0 }, E.FXG);
      E.bits = Array.from({ length: 16 }, () => el("path", { stroke: INK, "stroke-linejoin": "round", opacity: 0 }, E.FXG));
      E.flash = el("path", { fill: "#fff6d0", stroke: "#ffc23a", "stroke-linejoin": "round", opacity: 0 }, E.FXG); E.puff = el("circle", { fill: "#f2f0ea", opacity: 0 }, E.FXG);
      return E;
    }
    function drawDrone(E, o, t, on, S) {
      if (!on) return hideE(E);
      showE(E);
      const tb = o.burst ?? o._burstAuto, burst = tb != null && t >= tb;
      const P = dronePos(o, t, S), s = P.s, col = o.color || "#eef1f4", held = !!P.held, still = held || droneLanded(o);
      o._z = o.z ?? (held && S.actors[o.held] && S.actors[o.held].cur ? S.actors[o.held].cur.y + 0.6 : P.gy ?? P.y + 400);
      // velocity / acceleration (screen) → the lean and the card's swing
      const h = 0.06, pa = dronePos(o, t - h, S), pb = dronePos(o, t + h, S), vx = (pb.x - pa.x) / (2 * h), vy = (pb.y - pa.y) / (2 * h), ax = (pb.x - 2 * P.x + pa.x) / (h * h);
      const lean = o.tilt === false || still ? 0 : clamp((vx / s) * 0.09, -24, 24), A0 = rbAngles(S, o, P.x, P.y), A = { az: A0.az, el: o.el != null ? A0.el : Math.max(A0.el, 14 * D2R) };
      const yaw = smK(o.yaw, t, 25) - A.az / D2R;
      E.G.setAttribute("transform", `rotate(${f2(lean)},${f1(P.x)},${f1(P.y)})`);
      const V = view3(A.az, A.el, s, P.x, P.y), D = DL(V, null);
      if (!burst) {
        const T0 = TF(MM(RY(yaw * D2R), RX(clamp(-vy / s * 0.05, -12, 12) * D2R)), [0, 0, 0]);
        const prof = [[0.8, -6.5], [-1.2, -5], [-1.2, 5], [0.8, 6.5], [3, 6], [4, 3.5], [4, -3.5], [3, -6]];
        const bd = addMesh(D, mExtX("dronebody", prof, -4.6, 4.6), T0, { fill: col, lw: 1.35, amb: 0.7 });
        { const n = MV(T0.R, [0, 1, 0]); if (faceOn(D, n)) line3(D, bd, TP(T0, [-3.4, 4.05, -2]), TP(T0, [3.4, 4.05, -2]), { stroke: shadeHex(col, 0.6), sw: Math.max(0.4, 0.5 * s) }); }
        addMesh(D, mCylX(1.4, 1.4, -1.4, 1.4, 8), TT(T0, TF(I3, [0, -1.4, 5.2])), { fill: "#1f2226", smooth: true, lw: 1.2 });
        const sp = addMesh(D, mCyl(4.3, 4.3, -3.6, -1.2, NS(4.3, s, 10, 16)), T0, { fill: "#24282c", smooth: true, lw: 1.5 });
        { const n = MV(T0.R, [0, -1, 0]); for (const rr of [3.4, 2.2, 1]) circ3(D, sp, TP(T0, [0, -3.65, 0]), n, rr, { fill: "none", stroke: "#4a5058", sw: Math.max(0.4, 0.5 * s) }, 12); }
        for (const sx of [-1, 1]) { addMesh(D, mBox(sx * 3.6 - 0.45, sx * 3.6 + 0.45, -5.6, -1.2, -0.45, 0.45), TT(T0, TF(I3, [0, 0, 0])), { fill: "#c9ced3", lw: 1 }); addMesh(D, mCylZ(0.55, 0.55, -4.8, 4.8, 6), TT(T0, TF(I3, [sx * 3.6, -5.6, 0])), { fill: "#c9ced3", smooth: true, lw: 1 }); }
        // arms, motors, rotors (blur discs while flying, two still blades when landed / held)
        for (const [mx, mz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          const M0 = TP(T0, [mx * 3.4, 1.6, mz * 4.2]), M1 = TP(T0, [mx * 10.5, 2.2, mz * 10.5]);
          addMesh(D, mCylZ(1.05, 0.85, 0, 1, 6), TAB(M0, M1), { fill: col, smooth: true, lw: 1.0, amb: 0.7 });
          const mo = addMesh(D, mCyl(1.8, 1.8, 1, 4.2, 8), TT(T0, TF(I3, [mx * 10.5, 0, mz * 10.5])), { fill: "#3a3f45", smooth: true, lw: 1.0 });
          const c = TP(T0, [mx * 10.5, 4.6, mz * 10.5]), n = MV(T0.R, [0, 1, 0]), b1 = v3.norm(MV(T0.R, [1, 0, 0])), b2 = v3.norm(MV(T0.R, [0, 0, 1]));
          const ring6 = (rr, a0, a1, N) => { const q = []; for (let i = 0; i <= N; i++) { const a = a0 + (i / N) * (a1 - a0); q.push(PJ(V, v3.add(c, v3.add(v3.mul(b1, rr * Math.cos(a)), v3.mul(b2, rr * Math.sin(a)))))); } return q; };
          const part = { z: DEPTH(V, c) + 0.5, cmds: [] }; D.front.push(part);
          if (!still) {
            part.cmds.push({ d: pd(ring6(6.3, 0, 2 * Math.PI, 18)), fill: "#eef3f6", stroke: "#8e99a3", sw: Math.max(0.5, 0.6 * s), op: 0.45 });
            const ph = t * 31 + mx * 1.3 + mz * 0.7;
            for (let k = 0; k < 2; k++) part.cmds.push({ d: pd(ring6(5.4, ph + k * Math.PI, ph + k * Math.PI + 0.9, 6), false), stroke: "#ffffff", sw: Math.max(0.6, 0.9 * s), op: 0.75 });
          } else {
            const a = mx * 0.6 + mz * 1.1, e1 = v3.add(c, v3.add(v3.mul(b1, 6 * Math.cos(a)), v3.mul(b2, 6 * Math.sin(a)))), e2 = v3.add(c, v3.add(v3.mul(b1, -6 * Math.cos(a)), v3.mul(b2, -6 * Math.sin(a))));
            const p1 = PJ(V, e1), p2 = PJ(V, e2); part.cmds.push({ d: `M${f1(p1[0])},${f1(p1[1])}L${f1(p2[0])},${f1(p2[1])}`, stroke: INK, sw: Math.max(1.4, 1.9 * s) }, { d: `M${f1(p1[0])},${f1(p1[1])}L${f1(p2[0])},${f1(p2[1])}`, stroke: "#5a6168", sw: Math.max(0.7, 1 * s) });
          }
          const cp = PJ(V, c); part.cmds.push({ d: `M${f1(cp[0] - 0.9 * s)},${f1(cp[1])}a${f1(0.9 * s)},${f1(0.6 * s)} 0 1,0 ${f1(1.8 * s)},0a${f1(0.9 * s)},${f1(0.6 * s)} 0 1,0 ${f1(-1.8 * s)},0`, fill: "#2a2e33" });
          void mo;
        }
        // the LED (front) and its glow
        const ringing = inRanges(o.ring, t), lc = eyeHex(o.light != null ? stepK(o.light, t, "green") : ringing ? "red" : "green"), blink = o.light != null || ringing ? true : Math.sin(t * 2 * Math.PI * 0.9) > -0.3;
        const lp = TP(T0, [0, 2.4, 6.6]), ln = MV(T0.R, [0, 0.3, 1]);
        circ3(D, bd, lp, v3.norm(ln), 0.95, { fill: blink ? lc : "#33383d", stroke: INK, sw: Math.max(0.3, 0.4 * s) }, 8);
        const lpp = PJ(V, lp);
        flushDL(E, D);
        if (blink && o.glow !== false) { E.glow.setAttribute("cx", f1(lpp[0])); E.glow.setAttribute("cy", f1(lpp[1])); E.glow.setAttribute("r", f1(Math.max(3.5, 2.6 * s))); E.glow.setAttribute("fill", lc); E.glow.setAttribute("opacity", f3(0.4)); } else E.glow.setAttribute("opacity", 0);
        // phone-ring rings from the speaker: ring-ring … ring-ring
        const sp2 = PJ(V, TP(T0, [0, -3.6, 0])), cyc = 2.1;
        E.rings.forEach((p, i) => {
          if (!ringing) { p.setAttribute("opacity", 0); return; }
          const k = Math.floor(i / 2), sd = i % 2 ? 1 : -1, tc = (t % cyc), pulse = tc < 0.45 ? tc / 0.45 : tc > 0.6 && tc < 1.05 ? (tc - 0.6) / 0.45 : -1;
          if (pulse < 0) { p.setAttribute("opacity", 0); return; }
          const age = (pulse + k / 3) % 1, rr = Math.max(9 + 16 * age, (7 + 14 * age) * s), a0 = -45 * D2R, a1 = 45 * D2R;
          p.setAttribute("d", `M${f1(sp2[0] + sd * rr * Math.cos(a0))},${f1(sp2[1] + rr * Math.sin(a0))} A${f1(rr)},${f1(rr)} 0 0 ${sd > 0 ? 1 : 0} ${f1(sp2[0] + sd * rr * Math.cos(a1))},${f1(sp2[1] + rr * Math.sin(a1))}`);
          p.setAttribute("stroke-width", f2(Math.max(1.6, 1.3 * s))); p.setAttribute("opacity", f3(0.9 * (1 - age)));
        });
        // the dangling key card
        if (o.card) {
          const C = o.card === true ? {} : o.card, len = (C.len ?? 13) * s, th = clamp(-(ax / s) * 0.012 - (vx / s) * 0.02, -40, 40) + 7 * Math.sin(t * 3.3) - lean, tw = Math.cos(t * 2.2);
          const a0 = PJ(V, TP(T0, [0, -3.6, 0])), ang = (90 + th) * D2R, b = [a0[0] + Math.cos(ang) * len, a0[1] + Math.sin(ang) * len];
          E.str.setAttribute("d", `M${f1(a0[0])},${f1(a0[1])}L${f1(b[0])},${f1(b[1])}`); E.str.setAttribute("stroke-width", f2(Math.max(0.8, 0.6 * s)));
          const w = 3 * s * Math.max(0.25, Math.abs(tw)), hh = 7 * s, rot = th;
          E.cd.setAttribute("d", `M${f1(-w)},0L${f1(w)},0L${f1(w)},${f1(hh)}L${f1(-w)},${f1(hh)}Z`); E.cd.setAttribute("fill", tw > 0 ? C.color || "#ff8a1e" : shadeHex(C.color || "#ff8a1e", 0.75)); E.cd.setAttribute("stroke-width", f2(Math.max(0.8, 0.7 * s)));
          E.cdc.setAttribute("d", `M${f1(-w * 0.35)},${f1(-0.8 * s)}L${f1(w * 0.35)},${f1(-0.8 * s)}L${f1(w * 0.35)},${f1(1.4 * s)}L${f1(-w * 0.35)},${f1(1.4 * s)}Z`);
          E.cd.setAttribute("transform", `translate(${f1(b[0])},${f1(b[1])}) rotate(${f1(rot)})`); E.cdc.setAttribute("transform", `translate(${f1(b[0])},${f1(b[1])}) rotate(${f1(rot)})`);
          E.card.setAttribute("opacity", 1);
        } else E.card.setAttribute("opacity", 0);
        E.bits.forEach((b) => b.setAttribute("opacity", 0)); E.flash.setAttribute("opacity", 0); E.puff.setAttribute("opacity", 0);
      } else {
        flushDL(E, D); E.glow.setAttribute("opacity", 0); E.rings.forEach((p) => p.setAttribute("opacity", 0));
        // burst: a flash, a puff, white pieces and rotors flying out, falling, spinning, lying on the floor; the card flutters down
        const age = t - tb, c = [P.x, P.y], floor = o.floor ?? 1200, r = rng(hash("dbst" + (o.id || "d")));
        if (age < 0.12) { let d = ""; for (let i = 0; i < 18; i++) { const th = (i / 18) * 6.283, L = (i % 2 ? 5 : 13 + 5 * r()) * s * (1 + age * 4); d += (i ? "L" : "M") + f1(c[0] + Math.cos(th) * L) + "," + f1(c[1] + Math.sin(th) * L); } E.flash.setAttribute("d", d + "Z"); E.flash.setAttribute("stroke-width", f2(Math.max(1, 1.2 * s))); E.flash.setAttribute("opacity", 1); } else E.flash.setAttribute("opacity", 0);
        if (age < 1.1) { const u = age / 1.1; E.puff.setAttribute("cx", f1(c[0])); E.puff.setAttribute("cy", f1(c[1] - 6 * s * u)); E.puff.setAttribute("r", f1((6 + 16 * u) * s)); E.puff.setAttribute("opacity", f3(0.6 * (1 - u))); } else E.puff.setAttribute("opacity", 0);
        E.bits.forEach((b, i) => {
          const rot = i < 4, vx0 = (r() - 0.5) * 340 * s / 2 + (vx * 0.4), vy0 = -(80 + 160 * r()) * s / 2 + vy * 0.3, sp = (r() - 0.5) * 1400, g2 = 520 * s / 2, sz = (rot ? 6 : 1.6 + 2.6 * r()) * s;
          const tl = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * g2 * Math.max(1, floor - c[1]))) / g2, T = Math.min(age, tl), x = c[0] + vx0 * T, y = Math.min(floor, c[1] + vy0 * T + 0.5 * g2 * T * T), an = sp * T;
          const fade = age > 2.6 && floor > 1080 ? 0 : 1;
          if (rot) b.setAttribute("d", `M${f1(-sz)},0 a${f1(sz)},${f1(sz * 0.32)} 0 1,0 ${f1(2 * sz)},0 a${f1(sz)},${f1(sz * 0.32)} 0 1,0 ${f1(-2 * sz)},0`);
          else { const k = 3 + (i % 3); let d = ""; for (let j = 0; j < k; j++) { const a = (j / k) * 6.283 + i, L = sz * (0.6 + 0.5 * ((i * 7 + j * 3) % 5) / 5); d += (j ? "L" : "M") + f1(Math.cos(a) * L) + "," + f1(Math.sin(a) * L); } b.setAttribute("d", d + "Z"); }
          b.setAttribute("fill", rot ? "#d8dee3" : i % 4 === 1 ? "#2a2e33" : col); b.setAttribute("stroke-width", f2(Math.max(0.6, 0.6 * s)));
          b.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(an)})`); b.setAttribute("opacity", f3(fade * (rot ? 0.8 : 1)));
        });
        if (o.card) { // the card spins down on its own
          const C = o.card === true ? {} : o.card, T = age, x = c[0] + Math.sin(T * 3) * 18 * s + T * 10 * s, y = Math.min(floor, c[1] + 12 * s + T * 70 * s), w = 3 * s * Math.max(0.2, Math.abs(Math.cos(T * 7))), hh = 7 * s;
          E.str.setAttribute("d", ""); E.cd.setAttribute("d", `M${f1(-w)},0L${f1(w)},0L${f1(w)},${f1(hh)}L${f1(-w)},${f1(hh)}Z`); E.cd.setAttribute("fill", C.color || "#ff8a1e"); E.cd.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(T * 90)})`); E.cdc.setAttribute("d", "");
          E.card.setAttribute("opacity", y < 1100 ? 1 : 0);
        } else E.card.setAttribute("opacity", 0);
      }
      fxBits(E.X, t, []);
    }
    OBJ.drone = { make: makeDrone, draw: drawDrone, pos: (o, t, S) => dronePos(o, t, S) };

    // ================================================================ ROBOT_DOG — the knee-high grey four-legged robot
    // { type: "robot_dog", id?, x, y (feet on the floor, stage px), s? (default the plate's scale there), size?, face?: ±1 | yaw?: deg |
    //   keys (heading on the ground: 0 = toward the lens, 90 = to the right; default from the walk direction, else face),
    //   moves?: [{ t, to: [x, y], dur? | speed? (px/s), gait? }] | path?: { points, at?, dur?, gait? }, gait?: "walk" | "trot" | "limp",
    //   bad_leg?: "rl" | "rr" | "fl" | "fr" (the clipped leg: stiff, dragging; `limp` drags it), stop?: t (the leg locks mid-stride, the
    //   body judders and halts — the walk ends there), pose?: "stand" | "sit" | "lie" | [[t, pose], …] (blends 0.6 s), speaker?: true
    //   (a round speaker bolted on its back), siren?: [[t0, t1]] (a red light flashing + rings from the speaker), charging?: true |
    //   { x, y } (a cable to a wall charger at that screen point, a slow green light), hit?: t (a spark + a dent on the bad leg),
    //   kick?: [t, …] (jolts forward: someone kicks it), carried?: actor key (+ carry?: [t0, t1]) (over that actor's shoulders, legs
    //   dangling), carryYaw? (15), light?: colour | keys, color? ("#9aa1a8") }
    const DOGL = { fl: [1, 1], fr: [-1, 1], rl: [1, -1], rr: [-1, -1] }; // [side x (left = +x), front/rear z]
    const DOG = { hx: 8.6, hz: 12.5, hy: -1.5, L1: 12, L2: 12.6, hb: 21 };
    const DPOSE = { stand: { hf: 20.5, hr: 20.5, ff: 0, fr: 0, bob: 1 }, sit: { hf: 19.5, hr: 7, ff: 2, fr: 9, bob: 0 }, lie: { hf: 6.5, hr: 6, ff: 13, fr: -3, bob: 0 } };
    function dogMoves(o) {
      if (o._mv) return o._mv;
      const out = []; let x = o.x, y = o.y;
      if (o.path && o.path.points && o.path.points.length > 1) { const P = o.path.points, a = o.path.at || 0, d = o.path.dur || 4, L = []; let tot = 0; for (let i = 1; i < P.length; i++) { L.push(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); tot += L[i - 1]; } let t = a; for (let i = 1; i < P.length; i++) { const dt = (d * L[i - 1]) / (tot || 1); out.push({ t0: t, t1: t + dt, a: P[i - 1].slice(), b: P[i].slice(), gait: o.path.gait }); t += dt; } }
      for (const m of o.moves || []) { const to = m.to, dur = m.dur ?? Math.hypot(to[0] - x, to[1] - y) / (m.speed || 90); out.push({ t0: m.t, t1: m.t + Math.max(0.05, dur), a: [x, y], b: to.slice(), gait: m.gait }); x = to[0]; y = to[1]; }
      out.sort((p, q) => p.t0 - q.t0);
      return HID(o, "_mv", out);
    }
    function dogRaw(o, t) { // screen feet point at t (moves linear per segment, eased in / out at their ends) + the active gait
      const mv = dogMoves(o); let p = [o.x, o.y], g = null;
      for (const m of mv) { if (t < m.t0) break; const u = segU(t, m.t0, m.t1), e = u < 0.12 ? (u * u) / 0.24 : u > 0.88 ? 1 - ((1 - u) * (1 - u)) / 0.24 : u - 0.06; p = [lerp(m.a[0], m.b[0], e / 0.94), lerp(m.a[1], m.b[1], e / 0.94)]; if (u < 1) g = m.gait; }
      return { p, g };
    }
    function dogTrack(o, S) { // world travel distance + heading sampled at 30 Hz (seek-safe: built once per mount)
      if (o._trk && o._trk.S === S) return o._trk;
      const dt = 1 / 30, N = Math.ceil((S.shotDur + 0.5) / dt) + 2, D = [0], Y = [];
      let prev = null, dist = 0, yaw = o.face === -1 ? -90 : 90;
      if (typeof o.yaw === "number") yaw = o.yaw;
      for (let i = 0; i < N; i++) {
        const t = Math.min(i * dt, o.stop ?? 1e9), { p } = dogRaw(o, t), W = W0(S, p[0], p[1]);
        if (prev) { const dx = W[0] - prev[0], dz = W[2] - prev[2], dd = Math.hypot(dx, dz); dist += dd; if (dd > 0.05) yaw = Math.atan2(dx, dz) / D2R; }
        D[i] = dist; Y[i] = yaw; prev = W;
      }
      // the heading turns smoothly (no snap): a short running average of the unwrapped yaw
      for (let i = 1; i < N; i++) Y[i] = Y[i - 1] + wrap180(Y[i] - Y[i - 1]);
      const Ys = Y.map((v, i) => { let a = 0, n = 0; for (let k = -6; k <= 6; k++) { const j = clamp(i + k, 0, N - 1); a += Y[j]; n++; } return a / n; });
      return HID(o, "_trk", { S, dt, D, Y: Ys });
    }
    const trkAt = (T, arr, t) => { const x = clamp(t / T.dt, 0, arr.length - 1.001), i = Math.floor(x); return lerp(arr[i], arr[i + 1], x - i); };
    function dogPoseAt(o, t) {
      const K = typeof o.pose === "string" ? [[0, o.pose]] : Array.isArray(o.pose) ? o.pose : [[0, "stand"]];
      // a = the pose before the last key, b = the last key's pose, u its blend
      let prevPose = DPOSE.stand, lastT = -1e9, last = DPOSE.stand, u;
      for (const [tk, nm] of K) { if (t < tk) break; prevPose = last; last = DPOSE[nm] || DPOSE.stand; lastT = tk; }
      u = smooth(segU(t, lastT, lastT + 0.6));
      const P = {}; for (const k of Object.keys(DPOSE.stand)) P[k] = lerp(prevPose[k], last[k], u);
      return P;
    }
    function dogPos(o, t, S) {
      const A = o.carried && S.actors[o.carried];
      if (A && (!o.carry || (t >= o.carry[0] && t < o.carry[1])) && A.cur && A.J) { const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), f = A.cur.face || 1, sh = A.J.sh || A.J.neck; return { x: A.cur.x + f * (sh[0] - 5) * hs, y: A.cur.y + sh[1] * hs - 3 * hs, s: hs, gy: A.cur.y, carried: A, f }; }
      const tt = Math.min(t, o.stop ?? 1e9), { p } = dogRaw(o, tt), s = (o.s || scaleAt(S.plate, p[1], p[0])) * (o.size || 1);
      return { x: p[0], y: p[1] - 20 * s, s, gy: p[1] };
    }
    function makeDog(g, o, id) {
      const E = baseMake(g, o, id);
      E.X = fxMake(E.FXG, 1);
      E.rings = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#fff3c4", "stroke-linecap": "round", opacity: 0 }, E.FXG));
      E.glow = el("circle", { opacity: 0 }, E.FXG); E.glow2 = el("circle", { opacity: 0 }, E.FXG);
      E.cab = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G); E.cab2 = el("path", { fill: "none", stroke: "#25282c", "stroke-linecap": "round" }, E.G);
      E.chg = el("path", { fill: "#80878e", stroke: INK, "stroke-linejoin": "round" }, E.G); E.chl = el("circle", { fill: RBC.green }, E.G);
      return E;
    }
    function legIK(H, F, L1, L2) { // H, F in the dog frame (x fixed); knee bends backward (−z)
      const dy = F[1] - H[1], dz = F[2] - H[2], D0 = Math.hypot(dy, dz), D = clamp(D0, 1, L1 + L2 - 0.05), a = Math.atan2(dz, dy), b = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
      const c1 = [H[1] + L1 * Math.cos(a + b), H[2] + L1 * Math.sin(a + b)], c2 = [H[1] + L1 * Math.cos(a - b), H[2] + L1 * Math.sin(a - b)], k = c1[1] < c2[1] ? c1 : c2;
      const Fz = D0 > D ? [H[1] + (dy / D0) * D, H[2] + (dz / D0) * D] : [F[1], F[2]];
      return { K: [H[0], k[0], k[1]], F: [H[0], Fz[0], Fz[1]] };
    }
    function drawDog(E, o, t, on, S) {
      if (!on) return hideE(E);
      showE(E);
      const P = dogPos(o, t, S), s = P.s, col = o.color || "#9aa1a8", dk = "#2b2f34", carried = !!P.carried;
      o._z = o.z ?? (carried ? P.carried.cur.y - 0.5 : P.gy); // carried: behind the carrier (his head and fists in front)
      const T = dogTrack(o, S), A = rbAngles(S, o, P.x, P.gy), az = A.az / D2R;
      let yaw = carried ? (P.f > 0 ? 1 : -1) * (o.carryYaw ?? 35) : typeof o.yaw === "number" || Array.isArray(o.yaw) ? smK(o.yaw, t, 90) : trkAt(T, T.Y, t);
      yaw -= carried ? az : 0;
      const tt = Math.min(t, o.stop ?? 1e9), dist = trkAt(T, T.D, tt), { g: gm } = dogRaw(o, tt);
      const moving = !carried && (trkAt(T, T.D, tt + 0.1) - trkAt(T, T.D, Math.max(0, tt - 0.1))) > 0.4;
      const gait = gm || o.gait || (o.bad_leg ? "limp" : "walk"), bad = o.bad_leg || (gait === "limp" ? "rl" : null);
      const L = gait === "trot" ? 16 : gait === "limp" ? 9 : 12, duty = gait === "trot" ? 0.55 : 0.72, off = gait === "trot" ? { fl: 0, rr: 0, fr: 0.5, rl: 0.5 } : { fl: 0, rr: 0.25, fr: 0.5, rl: 0.75 };
      let cyc = dist / L;
      // kicks: a jolt forward + the legs scramble
      let kx = 0, kp = 0; for (const tk of o.kick || []) { const tau = t - tk; if (tau < 0) continue; kx += 9 * (1 - Math.exp(-tau * 7)); if (tau < 0.6) { kp += -7 * Math.sin(Math.min(1, tau / 0.12) * Math.PI) * Math.exp(-tau * 4); cyc += 0.6 * (1 - Math.exp(-tau * 6)); } }
      const pz = carried ? null : dogPoseAt(o, t);
      const amp = moving ? 1 : 0;
      // body: heights at the front / rear hips, pitch, bob, the stop judder, a limp's roll
      let hf = carried ? 20 : pz.hf, hr = carried ? 20 : pz.hr, bob = 0, roll = 0, jud = 0;
      if (amp && pz.bob) bob = gait === "trot" ? 0.9 * Math.abs(Math.cos(cyc * Math.PI * 2)) : 0.45 * Math.cos(cyc * Math.PI * 4);
      if (gait === "limp" && amp) { const bph = ((cyc + off[bad]) % 1 + 1) % 1; roll = (DOGL[bad][0] > 0 ? 1 : -1) * 4 * Math.sin(bph * Math.PI * 2); bob -= 0.9 * Math.max(0, Math.sin(bph * Math.PI * 2)); }
      if (o.stop != null && t >= o.stop) { const tau = t - o.stop; jud = Math.exp(-tau * 5) * Math.sin(tau * 38); }
      const pitch = Math.atan2(hf - hr, 2 * DOG.hz) / D2R + kp + 2.2 * jud, hc = (hf + hr) / 2 + bob + 0.9 * jud;
      // the dog frame: origin on the floor under the body centre, yaw; the body frame tilted on top
      const fw = (yaw - (carried ? 0 : 0)) * D2R, Tg = TF(RY(fw), [Math.sin(fw) * kx, 0, Math.cos(fw) * kx]);
      const Tb = TT(Tg, TF(MM(RX(pitch * D2R), RZ(roll * D2R)), [0, hc, 0]));
      const V = view3(A.az, A.el, s, P.x, carried ? P.y + 20 * s : P.gy), D = DL(V, null);
      const lc = wreckK(o, t) > 0 ? shadeHex(col, 0.7) : col;
      // ---- body + head + hips
      const prof = [[-2.5, 17], [-4.5, 15], [-4.5, -15], [-2.5, -17.5], [3, -17.5], [4.8, -15], [4.8, 13], [3, 16.5]];
      const bd = addMesh(D, mExtX("dogbody", prof, -6.8, 6.8), Tb, { fill: lc, lw: 2 });
      for (const sx of [-1, 1]) { const n = MV(Tb.R, [sx, 0, 0]); if (!faceOn(D, n)) continue; const P2 = (y, z) => TP(Tb, [sx * 6.85, y, z]); line3(D, bd, P2(2.2, -14), P2(2.2, 12), { stroke: shadeHex(lc, 0.55), sw: Math.max(0.5, 0.65 * s) }); line3(D, bd, P2(-3, -2), P2(2.2, -2), { stroke: shadeHex(lc, 0.55), sw: Math.max(0.5, 0.6 * s) }); for (const [y, z] of [[3.6, -15], [3.6, 11], [-3.4, -14], [-3.4, 12]]) circ3(D, bd, P2(y, z), n, 0.7, { fill: "#33383d" }, 6); }
      { const n = MV(Tb.R, [0, 1, 0]); if (faceOn(D, n)) { line3(D, bd, TP(Tb, [-4, 4.85, -12]), TP(Tb, [4, 4.85, -12]), { stroke: shadeHex(lc, 0.55), sw: Math.max(0.5, 0.6 * s) }); line3(D, bd, TP(Tb, [-4, 4.85, 8]), TP(Tb, [4, 4.85, 8]), { stroke: shadeHex(lc, 0.55), sw: Math.max(0.5, 0.6 * s) }); } }
      const hd = addMesh(D, mBox(-4.6, 4.6, -2, 5, 15.5, 23.5), Tb, { fill: "#1c1f23", lw: 1.9 });
      { const n = MV(Tb.R, [0, 0, 1]); if (faceOn(D, n)) { decal(D, hd, TP(Tb, [0, 2, 23.55]), { d: pd([[-3.8, 4.2], [3.8, 4.2], [3.8, -0.6], [-3.8, -0.6]].map(([x, y]) => PJ(V, TP(Tb, [x, y, 23.55])))), fill: "#2c3c4d", stroke: "#0d0f11", sw: Math.max(0.4, 0.5 * s) }); const g1 = PJ(V, TP(Tb, [-2.6, 3.6, 23.6])), g2 = PJ(V, TP(Tb, [-0.4, 3.6, 23.6])); decal(D, hd, TP(Tb, [0, 3, 23.6]), { d: `M${f1(g1[0])},${f1(g1[1])}L${f1(g2[0])},${f1(g2[1])}`, stroke: "#9fc6e6", sw: Math.max(0.5, 0.6 * s) }); } }
      const lcol = eyeHex(o.light != null ? stepK(o.light, t, "cyan") : o.stop != null && t >= o.stop ? (Math.sin(t * 12) > 0 ? "red" : "off") : o.charging ? (Math.sin(t * 2.4) > 0 ? "green" : "off") : "cyan");
      const lP = TP(Tb, [3.6, -1, 23.6]); circ3(D, hd, lP, MV(Tb.R, [0, 0, 1]), 0.8, { fill: lcol === RBC.off ? "#2b3035" : lcol }, 8);
      // ---- legs: hip housing, thigh, knee, shin, round foot — IK from the gait (feet planted, swing arcs), the bad leg stiff
      const legs = {};
      for (const nm of ["rl", "rr", "fl", "fr"]) {
        const [sx, sz] = DOGL[nm], H = TP(Tb, [sx * DOG.hx, DOG.hy, sz * DOG.hz]);
        // the foot target in the ground frame (Tg)
        const Hg = TP({ R: MM(RY(-fw), I3), t: [0, 0, 0] }, v3.sub(H, Tg.t)); // hip in the ground frame
        let F;
        if (carried) { const sw = 1.5 * Math.sin(t * 3 + sz); F = [Hg[0], Hg[1] - 21, Hg[2] + sz * 2 + sw]; }
        else {
          const zN = sz * DOG.hz + (sz > 0 ? pz.ff : pz.fr), ph = (((cyc + off[nm]) % 1) + 1) % 1;
          let z = zN, y = 0;
          if (amp && !(bad === nm && gait === "limp")) { if (ph < duty) z = zN + L * (0.5 - ph / duty); else { const u = (ph - duty) / (1 - duty); z = zN + L * (-0.5 + smooth(u)); y = 4.5 * Math.sin(Math.PI * u); } }
          F = [Hg[0], y, z];
        }
        let K;
        if (bad === nm && !carried && (gait === "limp" || o.stop != null)) { // the stiff leg: straight, dragging behind, a little swing
          const len = DOG.L1 + DOG.L2, drop = Math.max(0, Hg[1]), back = Math.sqrt(Math.max(0, len * len - drop * drop)), ph = (((cyc + off[nm]) % 1) + 1) % 1, sw = amp ? 3 * Math.sin(ph * Math.PI * 2) : 0;
          F = [Hg[0], 0, Hg[2] - back * 0.92 + sw]; const R2 = legIK(Hg, F, DOG.L1, DOG.L2); F = R2.F; K = v3.lerp(Hg, F, DOG.L1 / len); K[2] -= 0.6;
        } else { const R2 = legIK(Hg, F, DOG.L1, DOG.L2); K = R2.K; F = R2.F; }
        const toW = (p) => v3.add(MV(RY(fw), p), Tg.t);
        legs[nm] = { H, K: toW(K), F: toW(F), sx };
      }
      for (const nm of ["rl", "rr", "fl", "fr"]) {
        const { H, K, F, sx } = legs[nm];
        const hp = addMesh(D, mCylX(3.5, 3.5, 0, 1, NS(3.5, s, 8, 12)), TT(Tb, TF([sx * 2.6, 0, 0, 0, 1, 0, 0, 0, 1], [sx * 6.8, DOG.hy, DOGL[nm][1] * DOG.hz])), { fill: dk, smooth: true, lw: 1.5 });
        void hp;
        addMesh(D, mCylZ(2.9, 2.3, 0, 1, 8), TAB(H, K, [1, 0, 0]), { fill: lc, smooth: true, lw: 1.6 });
        const kn = addMesh(D, mCylX(2.6, 2.6, -1.8, 1.8, 10), TF(I3, K), { fill: dk, smooth: true, lw: 1.3 });
        const sh = addMesh(D, mCylZ(2.1, 1.5, 0, 1, 8), TAB(K, F, [1, 0, 0]), { fill: "#7b838b", smooth: true, lw: 1.5 });
        addMesh(D, mCylX(2.2, 2.2, -1.3, 1.3, 10), TF(I3, [F[0], F[1] + 1.6, F[2]]), { fill: "#1d2024", smooth: true, lw: 1.3 });
        if (nm === (o.bad_leg || "rl") && o.hit != null && t >= o.hit) { const c = PJ(V, v3.lerp(K, F, 0.45)); decal(D, sh, v3.lerp(K, F, 0.45), { d: pd([[-1.3, -0.6], [0.2, -1.1], [1.2, -0.2], [0.4, 0.9], [-0.9, 0.6]].map(([a, b]) => [c[0] + a * s, c[1] + b * s])), fill: "#202326", op: 0.9 }); }
        void kn;
      }
      // ---- the speaker on its back (+ the siren light), the charging cable
      let spP = null;
      if (o.speaker) {
        addMesh(D, mBox(-4.5, 4.5, 4.8, 6.2, -9.5, -0.5), Tb, { fill: dk, lw: 1.3 });
        const spk = addMesh(D, mCyl(5.4, 5.4, 6.2, 8.8, NS(5.4, s, 10, 18)), TT(Tb, TF(I3, [0, 0, -5])), { fill: "#2a2e33", smooth: true, lw: 1.7 });
        const n = MV(Tb.R, [0, 1, 0]); for (const rr of [4.4, 3.1, 1.8]) circ3(D, spk, TP(Tb, [0, 8.85, -5]), n, rr, { fill: "none", stroke: "#4e555d", sw: Math.max(0.5, 0.6 * s) }, 14);
        circ3(D, spk, TP(Tb, [0, 8.9, -5]), n, 0.8, { fill: "#4e555d" }, 8);
        spP = PJ(V, TP(Tb, [0, 8, -5]));
      }
      const sirenOn = inRanges(o.siren, t), flash = sirenOn && Math.sin(t * 2 * Math.PI * 2.6) > 0;
      let sirP = null;
      if (o.siren) { const sr = addMesh(D, mCyl(1.7, 1.4, 4.8, 7.6, 10), TT(Tb, TF(I3, [0, 0, 6])), { fill: flash ? "#ff4a3a" : "#7a1d16", smooth: true, lw: 1.3 }); void sr; sirP = PJ(V, TP(Tb, [0, 7, 6])); }
      flushDL(E, D);
      if (sirP && flash) { E.glow.setAttribute("cx", f1(sirP[0])); E.glow.setAttribute("cy", f1(sirP[1])); E.glow.setAttribute("r", f1(Math.max(5, 6 * s))); E.glow.setAttribute("fill", RBC.red); E.glow.setAttribute("opacity", 0.45); } else E.glow.setAttribute("opacity", 0);
      { const lp = PJ(V, lP); if (lcol !== RBC.off) { E.glow2.setAttribute("cx", f1(lp[0])); E.glow2.setAttribute("cy", f1(lp[1])); E.glow2.setAttribute("r", f1(Math.max(2.5, 2.2 * s))); E.glow2.setAttribute("fill", lcol); E.glow2.setAttribute("opacity", 0.4); } else E.glow2.setAttribute("opacity", 0); }
      // siren rings from the speaker (or the body when it has none)
      const rc = spP || PJ(V, TP(Tb, [0, 6, 0])), per = 0.5;
      E.rings.forEach((p, i) => {
        if (!sirenOn) { p.setAttribute("opacity", 0); return; }
        const k = Math.floor(i / 2), sd = i % 2 ? 1 : -1, age = ((t + (k * per) / 3) % per) / per, rr = (8 + 16 * age) * s, a0 = -50 * D2R, a1 = 30 * D2R;
        p.setAttribute("d", `M${f1(rc[0] + sd * rr * Math.cos(a0))},${f1(rc[1] + rr * Math.sin(a0))} A${f1(rr)},${f1(rr)} 0 0 ${sd > 0 ? 1 : 0} ${f1(rc[0] + sd * rr * Math.cos(a1))},${f1(rc[1] + rr * Math.sin(a1))}`);
        p.setAttribute("stroke-width", f2(Math.max(1.2, 1.4 * s))); p.setAttribute("opacity", f3(0.85 * (1 - age)));
      });
      if (o.charging && !carried) {
        const ch = o.charging === true ? { x: P.x + (Math.sin(fw) >= 0 ? -60 : 60) * s, y: P.gy - 26 * s } : o.charging, a0 = PJ(V, TP(Tb, [-6.8, 0, -12])), mid = [(a0[0] + ch.x) / 2, Math.max(a0[1], ch.y) + 14 * s];
        const d = `M${f1(a0[0])},${f1(a0[1])} Q${f1(mid[0])},${f1(mid[1])} ${f1(ch.x)},${f1(ch.y)}`;
        E.cab.setAttribute("d", d); E.cab2.setAttribute("d", d); E.cab.setAttribute("stroke-width", f2(Math.max(1.8, 2.2 * s))); E.cab2.setAttribute("stroke-width", f2(Math.max(0.9, 1.2 * s)));
        const w = 6 * s, h = 9 * s; E.chg.setAttribute("d", `M${f1(ch.x - w / 2)},${f1(ch.y - h / 2)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`); E.chg.setAttribute("stroke-width", f2(Math.max(0.9, 1 * s)));
        E.chl.setAttribute("cx", f1(ch.x)); E.chl.setAttribute("cy", f1(ch.y - h * 0.22)); E.chl.setAttribute("r", f1(Math.max(1.2, 1 * s))); E.chl.setAttribute("opacity", Math.sin(t * 2.4) > -0.5 ? 1 : 0.3);
        E.cab.setAttribute("opacity", 1); E.cab2.setAttribute("opacity", 1); E.chg.setAttribute("opacity", 1);
      } else { E.cab.setAttribute("opacity", 0); E.cab2.setAttribute("opacity", 0); E.chg.setAttribute("opacity", 0); E.chl.setAttribute("opacity", 0); }
      // the hit: sparks off the bad leg
      const bits = [];
      if (o.hit != null) { const L2 = legs[o.bad_leg || "rl"], p = PJ(V, L2.K); bits.push({ t: o.hit, x: p[0], y: p[1], k: s, n: 9, seed: (o.id || "dog") + "hit", kind: "spark" }); }
      if (o.stop != null) { const p = PJ(V, legs[o.bad_leg || "rl"].K); bits.push({ t: o.stop, x: p[0], y: p[1], k: s * 0.7, n: 5, seed: (o.id || "dog") + "stop", kind: "spark" }); }
      fxBits(E.X, t, bits);
    }
    OBJ.robot_dog = { make: makeDog, draw: drawDog, pos: (o, t, S) => dogPos(o, t, S) };

    // ================================================================ tablet app turret_ui (Mara's tablet: the Range turrets)
    // Drawn by agent C's `tablet_ui { app: "turret_ui", … }` (held up / full frame) and `screen { app: "turret_ui", quad }`. Fields on
    // that object: title? ("SENTINEL · RANGE"), clock? ("05:47"), turrets?: n (8) | ["S1", …], states?: [[t, index | "all", "armed" |
    // "tracking" | "firing" | "empty" | "down" | "override" | "offline" | "damaged"]], pans?: [[t, index | "all", deg]] (the icon's
    // barrels, top view, 0 = up), ammo?: [[t, 0..1]] (the magazine bar), kills?: [[t, n]] (a counter that counts up), alert?:
    // { at, text, color?: "red" | "green" } | [ … ] (a banner that flashes in: "REMOTE OVERRIDE · GULL ISLAND", later "MARA QUINN ·
    // LOGGED IN · ISLAND CONTROL" in green), log?: [{ at, text, color? }] (lines typing in), link?: true (mirror the sentinels of this
    // shot: their pan, rounds and eye). Same frame / font / colours as C's camera-grid app.
    {
      const APPS = OBJ.__tabApps || (Object.defineProperty(OBJ, "__tabApps", { value: {}, enumerable: false }), OBJ.__tabApps);
      const MONO = "IBM Plex Mono, Consolas, monospace", UI = { bg: "#0a0f13", panel: "#121a20", edge: "#2a3640", text: "#d8e6ea", dim: "#7d8e96", green: "#59e08a", red: "#ff4a3a", amber: "#ffb43a" };
      const tx = (p, s, a) => { const e = el("text", Object.assign({ "font-family": MONO, "font-weight": 700, fill: UI.text }, a), p); e.textContent = s; return e; };
      const clk = (base, t) => { const m = /^(\d+):(\d+)(?::(\d+))?$/.exec(base || "05:47:00") || [0, 5, 47, 0]; let sec = +m[1] * 3600 + +m[2] * 60 + +(m[3] || 0) + Math.floor(t); const p = (v) => String(v).padStart(2, "0"); sec = ((sec % 86400) + 86400) % 86400; return `${p(Math.floor(sec / 3600))}:${p(Math.floor(sec / 60) % 60)}:${p(sec % 60)}`; };
      const STS = { armed: [UI.green, "ARMED"], tracking: [UI.amber, "TRACKING"], firing: [UI.red, "FIRING"], empty: [UI.amber, "EMPTY"], down: [UI.dim, "DOWN"], override: [UI.red, "OVERRIDE"], offline: [UI.dim, "OFFLINE"], damaged: [UI.dim, "DAMAGED"] };
      const keyIdx = (K, t, i, d0) => { let v = d0; for (const q of K || []) if (t >= q[0] && (q[1] === "all" || q[1] === i)) v = q[2]; return v; };
      APPS.turret_ui = {
        make(G, W, H, o, id) {
          const E = { tiles: [] }, fs = W / 1000, bar = H * 0.09;
          el("rect", { x: 0, y: 0, width: W, height: H, fill: UI.bg }, G);
          el("rect", { x: 0, y: 0, width: W, height: bar, fill: UI.panel }, G);
          el("path", { d: `M0,${f1(bar)} L${f1(W)},${f1(bar)}`, stroke: UI.edge, "stroke-width": 2 * fs }, G);
          tx(G, o.title || "SENTINEL · RANGE", { x: 16 * fs, y: bar * 0.66, "font-size": 21 * fs, "letter-spacing": 1 });
          E.live = el("circle", { cx: W - 250 * fs, cy: bar * 0.5, r: 7 * fs, fill: UI.red }, G);
          tx(G, "LIVE", { x: W - 236 * fs, y: bar * 0.68, "font-size": 18 * fs, fill: UI.red });
          E.clock = tx(G, clk(o.clock, 0), { x: W - 16 * fs, y: bar * 0.68, "font-size": 20 * fs, "text-anchor": "end" });
          const names = Array.isArray(o.turrets) ? o.turrets : Array.from({ length: o.turrets || 8 }, (_, i) => `S${i + 1}`), n = names.length;
          const gw = W * 0.64, cols = n <= 4 ? 2 : 4, rows = Math.ceil(n / cols), gap = 10 * fs, cw = (gw - gap * (cols + 1)) / cols, ch = (H - bar - H * 0.15 - gap * (rows + 1)) / rows;
          names.forEach((nm, i) => {
            const x = gap + (i % cols) * (cw + gap), y = bar + gap + Math.floor(i / cols) * (ch + gap), T = { x, y, w: cw, h: ch, g: el("g", {}, G) };
            T.box = el("rect", { x, y, width: cw, height: ch, rx: 6 * fs, fill: UI.panel, stroke: UI.edge, "stroke-width": 2 * fs }, T.g);
            const cx = x + cw / 2, cy = y + ch * 0.44, R = Math.min(cw, ch) * 0.24; T.c = [cx, cy]; T.R = R;
            el("circle", { cx, cy, r: R * 1.25, fill: "none", stroke: UI.edge, "stroke-width": 2 * fs, "stroke-dasharray": `${f1(4 * fs)} ${f1(4 * fs)}` }, T.g);
            T.ring = el("circle", { cx, cy, r: R, fill: "#1a242c", "stroke-width": 2.4 * fs }, T.g);
            T.head = el("g", {}, T.g);
            el("rect", { x: -R * 0.55, y: -R * 0.45, width: R * 1.1, height: R * 0.9, rx: R * 0.15, fill: "#8c9399", stroke: "#000", "stroke-width": 1.2 * fs }, T.head);
            el("path", { d: `M${f1(-R * 0.22)},${f1(-R * 0.45)} L${f1(-R * 0.22)},${f1(-R * 1.45)} M${f1(R * 0.22)},${f1(-R * 0.45)} L${f1(R * 0.22)},${f1(-R * 1.45)}`, stroke: "#cfd5da", "stroke-width": R * 0.2, "stroke-linecap": "round" }, T.head);
            T.fl = el("circle", { cx: 0, cy: -R * 1.6, r: R * 0.32, fill: UI.amber, opacity: 0 }, T.head);
            T.eye = el("circle", { cx: 0, cy: -R * 0.1, r: R * 0.16, fill: UI.green }, T.head);
            tx(T.g, nm, { x: x + 10 * fs, y: y + 22 * fs, "font-size": 17 * fs });
            T.st = tx(T.g, "ARMED", { x: x + cw / 2, y: y + ch - 26 * fs, "font-size": 15 * fs, "text-anchor": "middle", fill: UI.green });
            el("rect", { x: x + 10 * fs, y: y + ch - 16 * fs, width: cw - 20 * fs, height: 7 * fs, fill: "#0b1014", stroke: UI.edge, "stroke-width": 1 * fs }, T.g);
            T.am = el("rect", { x: x + 10 * fs, y: y + ch - 16 * fs, width: cw - 20 * fs, height: 7 * fs, fill: UI.green }, T.g); T.amW = cw - 20 * fs;
            E.tiles.push(T);
          });
          // the right column: total ammo, a kill counter, the log
          const rx = gw + gap, rw = W - rx - gap, ry = bar + gap;
          el("rect", { x: rx, y: ry, width: rw, height: H - bar - H * 0.15 - gap * 2, rx: 6 * fs, fill: UI.panel, stroke: UI.edge, "stroke-width": 2 * fs }, G);
          tx(G, "AMMO", { x: rx + 14 * fs, y: ry + 30 * fs, "font-size": 16 * fs, fill: UI.dim });
          el("rect", { x: rx + 14 * fs, y: ry + 40 * fs, width: rw - 28 * fs, height: 16 * fs, fill: "#0b1014", stroke: UI.edge, "stroke-width": 1.2 * fs }, G);
          E.ammo = el("rect", { x: rx + 14 * fs, y: ry + 40 * fs, width: rw - 28 * fs, height: 16 * fs, fill: UI.green }, G); E.ammoW = rw - 28 * fs;
          tx(G, "TARGETS DOWN", { x: rx + 14 * fs, y: ry + 92 * fs, "font-size": 16 * fs, fill: UI.dim });
          E.kills = tx(G, "0", { x: rx + 14 * fs, y: ry + 150 * fs, "font-size": 54 * fs, fill: UI.text });
          E.logY = ry + 190 * fs; E.logX = rx + 14 * fs; E.log = (o.log || []).map((L, i) => tx(G, "", { x: rx + 14 * fs, y: ry + 190 * fs + i * 24 * fs, "font-size": 14 * fs, fill: L.color === "red" ? UI.red : L.color === "green" ? UI.green : UI.text }));
          // the alert banner along the bottom
          E.alertG = el("g", { opacity: 0 }, G); E.alertR = el("rect", { x: 0, y: H - H * 0.14, width: W, height: H * 0.14, fill: UI.red }, E.alertG);
          E.alertT = tx(E.alertG, "", { x: W / 2, y: H - H * 0.14 + H * 0.093, "font-size": Math.min(34 * fs, H * 0.075), "text-anchor": "middle", fill: "#ffffff", "letter-spacing": 2 });
          E.W = W; E.H = H; E.fs = fs;
          return E;
        },
        draw(E, o, t, on, S) {
          E.clock.textContent = clk(o.clock, t); E.live.setAttribute("opacity", (t * 1.1) % 1 < 0.6 ? 1 : 0.3);
          const sens = o.link && S ? S.objs.filter((q) => q.o.type === "sentinel" && !q.o._parent).map((q) => q.o) : [];
          E.tiles.forEach((T, i) => {
            let st = keyIdx(o.states, t, i, "armed"), pan = keyIdx(o.pans, t, i, 0), fire = st === "firing";
            const so = sens[i];
            if (so) { const a = rbAim(so, t), lr = lastRound(so, t); pan = 180 - (a[0] + (so._rb ? so._rb.azd : 0)); fire = !!(lr && lr.age < 0.15); if (!o.states) st = so.empty != null && t >= so.empty ? "empty" : fire ? "firing" : "armed"; }
            const [c, label] = STS[st] || STS.armed;
            T.box.setAttribute("stroke", st === "override" ? (Math.sin(t * 14) > 0 ? UI.red : UI.edge) : st === "firing" ? UI.red : UI.edge);
            T.ring.setAttribute("stroke", c); T.st.textContent = label; T.st.setAttribute("fill", c);
            T.head.setAttribute("transform", `translate(${f1(T.c[0])},${f1(T.c[1])}) rotate(${f1(pan)})`);
            T.eye.setAttribute("fill", st === "down" || st === "offline" || st === "damaged" ? "#3a4148" : c);
            T.fl.setAttribute("opacity", fire && Math.sin(t * 60 + i) > 0 ? 1 : 0);
            const am = clamp(keyIdx(o.ammoEach, t, i, smK(o.ammo, t, 1)), 0, 1); T.am.setAttribute("width", f1(T.amW * am)); T.am.setAttribute("fill", am < 0.2 ? UI.red : am < 0.5 ? UI.amber : UI.green);
          });
          const am = clamp(smK(o.ammo, t, 1), 0, 1); E.ammo.setAttribute("width", f1(E.ammoW * am)); E.ammo.setAttribute("fill", am < 0.2 ? UI.red : am < 0.5 ? UI.amber : UI.green);
          E.kills.textContent = String(Math.round(o.kills ? keyLin(o.kills, t, 0) : 0));
          (o.log || []).forEach((L, i) => { const u = clamp((t - L.at) / 0.6, 0, 1); E.log[i].textContent = t >= L.at ? L.text.slice(0, Math.ceil(L.text.length * u)) : ""; });
          // the alert: the newest one whose time has come; it blinks three times, then stays
          const al = (Array.isArray(o.alert) ? o.alert : o.alert ? [o.alert] : []).filter((a) => t >= a.at).pop();
          if (al) { const age = t - al.at, blink = age < 0.9 ? (Math.floor(age / 0.15) % 2 === 0 ? 1 : 0.25) : 1; E.alertG.setAttribute("opacity", blink); E.alertR.setAttribute("fill", al.color === "green" ? "#1f8a4c" : UI.red); E.alertT.textContent = al.text; }
          else E.alertG.setAttribute("opacity", 0);
        },
      };
    }

    // ================================================================ mount: lists → objects, sorting, rounds, kills, servo
    const RB_TYPES = new Set(["sentinel", "gun_arm", "turret_dome", "robot_dog", "drone"]);
    function rbMount(S) {
      if (!S.objs.some((ob) => RB_TYPES.has(ob.o.type))) return;
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (!RB_TYPES.has(o.type)) continue;
        const items = OBJ[o.type].expand ? OBJ[o.type].expand(o, S) : Array.isArray(o.list) && o.list.length ? o.list.map((it, i) => ({ ...o, list: undefined, ...it, id: it.id ?? (o.id ? `${o.id}${i + 1}` : undefined) })) : null;
        if (!items) continue;
        o._parent = true; ob.sortable = false;
        items.forEach((c) => { c._stage = S; const g = el("g", {}, c.layer === "back" ? S.back : c.front ? S.front : null); S.objs.push({ o: c, g, E: OBJ[c.type].make(g, c, `${S.shot.id}rb${S.objs.length}`), sortable: c.layer !== "back" && !c.front }); });
      }
      for (const ob of S.objs) if (RB_TYPES.has(ob.o.type) && !ob.o._parent && ob.o.layer !== "back" && !ob.o.front) ob.sortable = true;
      const guns = S.objs.map((ob) => ob.o).filter((o) => KIND[o.type] && !o._parent && GEO[o.type]);
      guns.forEach((o, i) => { for (const k of ["_ord", "_rounds", "_cur", "_nk", "_lastYaw", "_lastPit", "_cis"]) HID(o, k, null); o._ord = i; GEO[o.type](o, S); o._rounds = rbRounds(o); o._nk = 0; });
      rbSchedule(S, guns);
      for (const o of guns) rbServo(S, o, S.shotDur);
    }
    HOOKS.onMount("e032_robots", { post: rbMount });
    H2_E032B = { mount: rbMount, view3, PJ, addMesh, DL, kit: { v3, I3, RY, RX, RZ, MM, MV, TF, TT, TP, TAB, mBox, mCyl, mCylX, mCylZ, mExtX, mExtZ, mDome, rbAngles, rbHz, rbF, W0, DEPTH, decal, circ3, line3, faceOn, flushDL, baseMake, hideE, showE, pd, fxMake, fxBits, NS, RBC, HID, segU, smK, stepK, ranges, wrap180, hull2, trkAt } }; // H2-E033 O: the 3-D kit for the island machines
  }
  // ---- H2-E032 engine pass B END
  // ---- H2-E032 engine pass C (vehicles + effects, 2026-11-09)
  // Guides: pipeline/h2/guide/aircraft.md "H2-E032" (utility_heli, heli_cabin), guide/vehicles.md "H2-E032" (security_truck),
  // guide/set-pieces.md "H2-E032" (barricade, nvg_view, tablet_ui + screen app "cams", door_blast, grenade_roll, collapse,
  // bridge_span land/truss). Hooks outside this block (one line each): tractorAt → VEH[kind].posAt, vehTilt → VEH[kind].pivotFor,
  // bridge_span `land` / `truss` (inside the H2-E025 bridge_span code, guarded by those keys).
  {
    const fx1 = (v) => (Math.round(v * 10) / 10).toString(), fx3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const pa = (p) => `${fx1(p[0])},${fx1(p[1])}`;
    const pth = (parent, d, fill, w, extra) => el("path", Object.assign({ d, fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2.4, "stroke-linejoin": "round", "stroke-linecap": "round" }, extra || {}), parent);
    const tube = (parent, d, c, w) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent); return el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent); };
    const grad = (defs, id, kind, stops, attrs) => { const g = el(kind, Object.assign({ id }, attrs || {}), defs); for (const [of, c, a] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, g); return `url(#${id})`; };
    let UID = 0; const uid = (p) => `c32${p}${++UID}`;
    const rot2 = (p, deg, c) => { const r = deg * D2R, cs = Math.cos(r), sn = Math.sin(r), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + cs * x - sn * y, c[1] + sn * x + cs * y]; };
    const adopt = (E, o, S) => { if (E._ad || !S || o.layer === "back") return; E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    const toFront = (g, o) => { const S = o._stage; try { if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g); } catch (e) { /* validator */ } };
    const kv = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    const ranges = (v, t) => (v === true ? true : Array.isArray(v) ? inRanges(v, t) : false);
    // a flame tongue (stage space, base centre x,y, width w, height h): a wavering pointed lobe — seek-safe in t
    const flameD = (x, y, w, h, t, ph) => { // three licking tongues (the middle one tallest) on a rounded base
      const tip = (k, u, hk) => { const sw = Math.sin(t * (8.3 + k) + ph + k * 1.9) * 0.16 + Math.sin(t * (4.9 + k * 0.7) + ph * 1.7 + k) * 0.1; return [x + w * (u + sw), y - h * hk * (0.78 + 0.22 * Math.sin(t * (6.7 + k * 1.3) + ph * 2.3 + k * 2))]; };
      const A = tip(0, -0.24, 0.62), B = tip(1, 0.02, 1), C = tip(2, 0.27, 0.55), d1 = [x - w * 0.12, y - h * 0.3], d2 = [x + w * 0.16, y - h * 0.26];
      return `M${fx1(x - w / 2)},${fx1(y)} C${fx1(x - w * 0.56)},${fx1(y - h * 0.22)} ${fx1(A[0] - w * 0.12)},${fx1(A[1] + h * 0.3)} ${pa(A)} C${fx1(A[0] + w * 0.04)},${fx1(A[1] + h * 0.22)} ${fx1(d1[0])},${fx1(d1[1] + h * 0.04)} ${pa(d1)} C${fx1(d1[0])},${fx1(B[1] + h * 0.45)} ${fx1(B[0] - w * 0.1)},${fx1(B[1] + h * 0.3)} ${pa(B)} C${fx1(B[0] + w * 0.08)},${fx1(B[1] + h * 0.32)} ${fx1(d2[0])},${fx1(B[1] + h * 0.5)} ${pa(d2)} C${fx1(d2[0] + w * 0.04)},${fx1(d2[1] - h * 0.04)} ${fx1(C[0] - w * 0.06)},${fx1(C[1] + h * 0.24)} ${pa(C)} C${fx1(C[0] + w * 0.12)},${fx1(C[1] + h * 0.3)} ${fx1(x + w * 0.56)},${fx1(y - h * 0.2)} ${fx1(x + w / 2)},${fx1(y)} Q${fx1(x)},${fx1(y + h * 0.06)} ${fx1(x - w / 2)},${fx1(y)} Z`;
    };
    // a puff cloud of n soft circles at a point (dust / smoke): the caller places them
    const puffGrad = (defs, color, id) => grad(defs, id, "radialGradient", [[0, color, 0.9], [0.55, color, 0.55], [1, color, 0]]);

    // ================================================================ 1. utility_heli — the team's military helicopter (side view)
    // { type: "vehicle", kind: "utility_heli", id, x, y (the SKIDS on the ground / its belly in the air), s?, face? (1 = nose right),
    //   color? (#3d4449 charcoal; "#4a5236" olive), moves, run, rotor: false, door: 0..1 | [[t, 0..1]] (the big cabin door slides
    //   back), cabinLight?: "red" (default) | "white" | "off", hover?: true | { bob (px, 6), rate (1), roll (deg, 0.8) },
    //   lurch?: [[t, deg]] (− = nose up; tilts about the rotor hub with a shudder), tail_strike?: t (the tail rotor hits a mast: sparks,
    //   blade bits flying, the stub smoking, the body thrashing), crash?: { t, land: [x, y] (skids hit here), slide?: [x, y] (stops
    //   here), fall? (0.55 s), slideDur? (1.5 s), hang? (deg the tail drops over the edge), edge? (stage x of the roof edge = the
    //   hinge; default the rear skid end) }, hang?: deg (static: already hanging), fire?: [[t0, t1]] (flames run along the belly),
    //   burn?: true | [[t0, t1]] (the whole machine burning + black smoke), wreck?: true (burned black shell, bent rotor, smoulder),
    //   rope?: { len (rig units, 330), sway (px, 10), at? (thrown out: unrolls), until?, slide?: [[t, u]] (seat "rope": 0 top … 1
    //   bottom), slide2? }, wash?: true, pad?: y, washColor?, searchlight?: true | [[t0, t1]] | { on, aim: [x, y] | [[t, x, y]],
    //   len? }, beacon / light, lights }
    //   Seats: pilot / copilot (behind the glass), cabin1..3 (on the troop bench, seen through the open door), door / door2 (standing
    //   in the doorway), sill / sill2 (sitting on the door sill, legs out over the skid: drawn in front), rope / rope2 (on the fast
    //   rope: drawn in front; pose fast_rope when the rig has it).
    const UH = { hub: [36, -238], R: 392, tail: [-512, -250], tr: 52, rps: 2.3, floor: -48, ropeTop: [64, -160], belly: -46 };
    const UH_BODY = "M-180,-46 L210,-46 C250,-46 286,-56 306,-76 L322,-100 C328,-112 326,-124 316,-134 L268,-170 C260,-176 250,-180 238,-180 L-150,-180 C-176,-180 -196,-172 -214,-160 L-468,-150 C-478,-150 -484,-145 -484,-138 L-484,-130 C-484,-124 -479,-121 -472,-121 L-270,-112 C-226,-104 -200,-86 -190,-66 C-186,-54 -184,-46 -180,-46 Z";
    const UH_DOORHOLE = "M-74,-154 L112,-154 L112,-48 L-60,-48 L-74,-64 Z";
    const UH_GLASS = "M266,-166 C282,-160 304,-140 314,-126 C318,-118 312,-110 302,-110 L258,-110 Q252,-110 252,-116 L252,-158 Q254,-166 266,-166 Z M152,-162 L204,-162 Q210,-162 210,-156 L210,-114 Q210,-108 204,-108 L152,-108 Q146,-108 146,-114 L146,-156 Q146,-162 152,-162 Z M262,-98 C280,-96 296,-90 304,-80 C298,-70 288,-64 276,-64 L266,-64 Q260,-64 260,-70 L260,-92 Q260,-98 262,-98 Z M-150,-150 L-106,-150 Q-98,-150 -98,-142 L-98,-118 Q-98,-110 -106,-110 L-150,-110 Q-158,-110 -158,-118 L-158,-142 Q-158,-150 -150,-150 Z";
    const uhTimes = (o) => { const C = o.crash; if (!C) return null; const tf = C.fall ?? 0.55, ts = C.slideDur ?? 1.5; return { t0: C.t, tf, ts, land: C.t + tf, rest: C.t + tf + ts, hang: C.t + tf + ts + 0.05 }; };
    const uhBob = (o, t) => { if (!o.hover) return 0; const H = o.hover === true ? {} : o.hover, r = H.rate ?? 1, ph = (hash(String(o.id || "uh")) % 100) / 17; return (H.bob ?? 6) * (Math.sin(t * 1.7 * r + ph) * 0.7 + Math.sin(t * 0.77 * r + ph * 2) * 0.45); };
    const uhScale = (o, y) => o.s || (CUR && CUR.plate ? scaleAt(CUR.plate, y) : 1);
    const uhHangA = (o, t) => { // the tail dropping over the edge: an eased drop with a heavy wobble
      const T = uhTimes(o); if (!T) return o.hang ? -o.hang : 0;
      const hg = o.crash.hang ?? o.hang ?? 0; if (!hg || t < T.hang) return 0;
      const a = t - T.hang, u = clamp(a / 0.9, 0, 1), e = 1 - Math.pow(1 - u, 3);
      return -hg * (e + (u >= 1 ? 0.06 * Math.exp(-(a - 0.9) * 4) * Math.sin((a - 0.9) * 13) : 0));
    };
    VEH.utility_heli = { L: 840, color: "#3d4449", wheels: [], glassFill: "#1c242b", glassAlpha: 0.86, vib: 0.3, pivot: [36, -120], sinkDepth: 6,
      seats: { pilot: [184, -70], copilot: [244, -70], cabin1: [-46, -76], cabin2: [4, -76], cabin3: [54, -76], door: [92, -48], door2: [42, -48], sill: [74, -46], sill2: [20, -46], rope: [64, 0], rope2: [64, 0] },
      front: ["sill", "sill2", "rope", "rope2"], seatPose: { pilot: "sit_chair", copilot: "sit_chair", cabin1: "sit_chair", cabin2: "sit_chair", cabin3: "sit_chair", sill: "sit_chair", sill2: "sit_chair", rope: "fast_rope", rope2: "fast_rope" },
      body: UH_BODY + " " + UH_DOORHOLE, glass: UH_GLASS, light: [290, -40], exhaust: [-196, -206],
      posAt(o, t, x, y) {
        const T = uhTimes(o);
        if (!T || t <= T.t0) return [x, y + uhBob(o, t)];
        const C = o.crash, P0 = tractorAt(o, T.t0), land = C.land || [P0[0], o.pad ?? P0[1]], sl = C.slide || land, a = t - T.t0;
        if (a < T.tf) { const u = a / T.tf; return [lerp(P0[0], land[0], u), lerp(P0[1], land[1], u * u)]; }
        const b = a - T.tf, v = clamp(b / T.ts, 0, 1), e = 1 - Math.pow(1 - v, 2.2), s = uhScale(o, land[1]);
        const bounce = s * 16 * Math.exp(-b * 6) * Math.abs(Math.sin(b * 11));
        return [lerp(land[0], sl[0], e), lerp(land[1], sl[1], e) - bounce];
      },
      rock(o, t) {
        let a = kv(o.lurch, t, 0);
        if (o.lurch) { const d = (kv(o.lurch, t + 0.05, 0) - kv(o.lurch, t - 0.05, 0)) * 10; a += clamp(Math.abs(d) * 0.08, 0, 1.6) * Math.sin(t * 38); } // shudder while it swings
        if (o.hover) { const H = o.hover === true ? {} : o.hover; a += (H.roll ?? 0.8) * Math.sin(t * 1.1 * (H.rate ?? 1) + 0.7); }
        if (o.tail_strike != null && t >= o.tail_strike) { const b = t - o.tail_strike; a += 5 * Math.exp(-b * 1.2) * Math.sin(b * 9) + 2.2 * Math.exp(-b * 2) * Math.sin(b * 23); }
        const T = uhTimes(o);
        if (T && t > T.t0) {
          const k = 1 - smooth(clamp((t - T.t0) / T.tf, 0, 1)); a *= k;
          if (t >= T.land) { const b = t - T.land; a += 3.4 * Math.exp(-b * 4) * Math.sin(b * 12); }
          a += uhHangA(o, t);
        } else if (!T && o.hang) a += -o.hang;
        return a;
      },
      pivotFor(o, t) {
        const T = uhTimes(o), hg = T ? o.crash.hang ?? o.hang : o.hang;
        if (hg && (!T || t >= T.hang)) { const C = o.crash || {}, f = o.face || 1, sl = (C.slide || C.land || [o.x, o.y]), s = uhScale(o, sl[1]); const px = C.edge != null ? clamp((C.edge - sl[0]) / (f * s), -160, 230) : -150; return [px, 0]; }
        if (T && t >= T.land) return [40, 0];
        return UH.hubCG || [36, -120];
      },
      seatDy(o, t) { const T = uhTimes(o); return T && t >= T.land ? 8 * smooth(clamp((t - T.land) / 0.12, 0, 1)) : o.wreck ? 8 : 0; },
      seatFor(o, sk, t) {
        if (sk !== "rope" && sk !== "rope2") return null;
        const R = o.rope || {}, len = R.len ?? 330, u = clamp(kv(sk === "rope2" ? R.slide2 : R.slide, t, 0), 0, 1), th = VEH.utility_heli.rock(o, t) + kv(o.tilt, t, 0);
        const d = [Math.sin(th * D2R), Math.cos(th * D2R)], n = [Math.cos(th * D2R), -Math.sin(th * D2R)], top = R.top || UH.ropeTop;
        const l = Math.min(len, u * len + (R.hands ?? 101.5)), sw = uhRopeSway(o, t, l / len) / uhScale(o, o.y);
        return [top[0] + d[0] * l + n[0] * (sw + (R.dx ?? -4.2)), top[1] + d[1] * l + n[1] * (sw + (R.dx ?? -4.2))];
      },
      make(V, o, P) {
        const B = V.body, wreck = !!o.wreck, col = wreck ? "#202223" : o.color || this.color, lite = shadeHex(col, 1.22), dark = shadeHex(col, 0.66), id = uid("uh");
        const defs = el("defs", {}, B);
        // far skid behind the body
        const far = el("g", {}, null); B.insertBefore(far, B.firstChild);
        tube(far, "M-138,-12 L216,-12 Q244,-12 256,-30", "#2a2e31", 4.4); tube(far, "M-84,-12 C-86,-28 -84,-38 -76,-46 M150,-12 C150,-28 152,-38 160,-46", "#2a2e31", 4);
        // paint clipped to the body: a lighter roof band, a darker belly band, a soft side shade
        const cp = el("clipPath", { id }, defs); el("path", { d: UH_BODY + " " + UH_DOORHOLE, "clip-rule": "evenodd" }, cp);
        const paint = el("g", { "clip-path": `url(#${id})` }, B);
        el("path", { d: "M-500,-190 L340,-190 L340,-168 L-500,-168 Z", fill: lite }, paint);
        el("path", { d: "M-500,-66 L340,-66 L340,0 L-500,0 Z", fill: shadeHex(col, 0.8) }, paint);
        el("path", { d: "M-500,-52 L340,-52 L340,0 L-500,0 Z", fill: shadeHex(col, 0.7) }, paint);
        if (wreck) { // burned shell: soot, blistered ash patches, rust-brown heat streaks
          const r = rng(hash("uhw" + (o.id || "")));
          el("path", { d: "M-230,-120 C-150,-160 40,-162 220,-130 L230,-46 L-230,-46 Z", fill: "#0e0f10", opacity: 0.6 }, paint);
          for (let i = 0; i < 12; i++) { const x0 = -470 + r() * 780, y0 = -176 + r() * 120, w = 20 + r() * 50, h = 8 + r() * 16; el("path", { d: `M${fx1(x0)},${fx1(y0)} q${fx1(w * 0.3)},${fx1(-h)} ${fx1(w * 0.7)},${fx1(-h * 0.4)} q${fx1(w * 0.4)},${fx1(h * 0.5)} ${fx1(w * 0.3)},${fx1(h * 1.2)} q${fx1(-w * 0.6)},${fx1(h * 0.5)} ${fx1(-w)},${fx1(-h * 0.8)} Z`, fill: i % 3 ? "#57514b" : "#6b4a33", opacity: 0.75 }, paint); }
          for (let i = 0; i < 6; i++) { const x0 = -200 + r() * 420; el("path", { d: `M${fx1(x0)},-46 q${fx1(10 - r() * 20)},-40 ${fx1(-6 + r() * 12)},${fx1(-70 - r() * 50)}`, fill: "none", stroke: "#3e2a1e", "stroke-width": 6 + r() * 6, opacity: 0.7, "stroke-linecap": "round" }, paint); }
        }
        el("path", { d: UH_BODY, fill: "none", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, B);
        // engine housing + twin exhaust + intake, mast fairing, hub cap, antennas
        P("M-178,-178 C-168,-200 -132,-214 -62,-216 L128,-216 C166,-214 190,-200 206,-178 Z", col);
        el("path", { d: "M-150,-200 C-120,-210 -80,-212 -30,-212 L118,-212", fill: "none", stroke: lite, "stroke-width": 3.4, "stroke-linecap": "round" }, B);
        P("M128,-210 L162,-210 Q172,-204 176,-194 L128,-194 Z", "#22262a", 2);
        el("path", { d: "M136,-208 L136,-196 M144,-208 L144,-196 M152,-207 L152,-196 M160,-206 L160,-196", stroke: "#575e64", "stroke-width": 1.6 }, B);
        P("M-150,-208 L-198,-216 Q-208,-216 -208,-206 Q-208,-196 -198,-196 L-150,-192 Z", "#2e3236", 2.2);
        P("M-150,-204 L-188,-210 L-188,-202 L-150,-198 Z", "#191b1d", 0);
        P("M8,-215 C10,-232 64,-232 66,-215 Z", shadeHex(col, 0.9), 2.4);
        el("path", { d: "M-104,-215 L-96,-232 M-20,-46 L-26,-30", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, B);
        // tail: stabiliser, fin, tail skid
        P("M-362,-128 L-422,-134 Q-428,-134 -428,-128 L-428,-122 Q-428,-116 -422,-116 L-362,-118 Z", col, 2.4);
        P("M-440,-150 C-456,-198 -478,-248 -498,-278 Q-504,-288 -514,-288 L-530,-288 Q-540,-288 -538,-278 L-522,-156 Q-520,-142 -506,-138 L-462,-128 Z", col);
        el("path", { d: "M-452,-162 C-466,-202 -484,-240 -502,-268", fill: "none", stroke: lite, "stroke-width": 3, "stroke-linecap": "round" }, B);
        P("M-482,-127 L-494,-106 Q-496,-101 -490,-101 L-484,-101 L-470,-125 Z", col, 2.2);
        // panel seams, rivet rows, door rails, cockpit door, step
        el("path", { d: "M222,-176 L222,-48 M136,-178 L136,-48 M-168,-178 L-172,-80 M-214,-160 L-282,-111 M-60,-214 L-60,-180 M60,-215 L60,-180 M-322,-147 L-322,-115 M-402,-145 L-402,-121 M136,-100 L222,-100", fill: "none", stroke: dark, "stroke-width": 1.8 }, B);
        el("path", { d: "M-230,-156 L-460,-148 M-228,-118 L-460,-126 M-150,-172 L230,-172", fill: "none", stroke: dark, "stroke-width": 2.2, "stroke-dasharray": "0.1 9", "stroke-linecap": "round" }, B);
        el("path", { d: "M-206,-162 L112,-162 M-206,-51 L112,-51", fill: "none", stroke: "#25292c", "stroke-width": 2.6, "stroke-linecap": "round" }, B);
        el("path", { d: "M192,-96 L210,-96 L210,-91 L192,-91 Z", fill: "#202427", stroke: INK, "stroke-width": 1.6 }, B);
        el("path", { d: "M262,-150 L282,-130 L276,-126 L256,-146 Z M158,-158 L170,-158 L152,-124 L150,-130 Z", fill: "#ffffff", opacity: wreck ? 0 : 0.18 }, B);
        // searchlight pod under the nose (lens glows when on)
        P("M258,-46 L290,-46 L296,-36 Q296,-28 288,-28 L264,-28 Q256,-28 256,-36 Z", "#26292c", 2);
        V.uhLens = el("circle", { cx: 292, cy: -37, r: 6, fill: "#c9cdd0", stroke: INK, "stroke-width": 1.4 }, B);
        // the fast-rope bar over the door
        tube(B, "M38,-160 L92,-160", "#2a2e31", 4.2); P("M58,-166 L70,-166 L70,-156 L58,-156 Z", "#3a3f44", 1.6);
        // the sliding door: panel, belly band, a window, handle
        V.uhDoor = el("g", {}, B);
        const DOOR = "M-2,-156 L188,-156 L188,-46 L12,-46 L-2,-64 Z";
        el("path", { d: DOOR, fill: col }, V.uhDoor);
        el("path", { d: "M-2,-66 L188,-66 L188,-46 L12,-46 L-2,-64 Z", fill: shadeHex(col, 0.8) }, V.uhDoor);
        el("path", { d: "M-2,-156 L188,-156 L188,-150 L-2,-150 Z", fill: lite }, V.uhDoor);
        el("path", { d: "M34,-144 L104,-144 Q114,-144 114,-134 L114,-110 Q114,-100 104,-100 L34,-100 Q24,-100 24,-110 L24,-134 Q24,-144 34,-144 Z", fill: wreck ? "#0d0e0f" : "#1c242b", stroke: INK, "stroke-width": 2 }, V.uhDoor);
        el("path", { d: "M150,-102 L176,-102 L176,-96 L150,-96 Z", fill: "#202427", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, V.uhDoor);
        el("path", { d: "M20,-150 L20,-50 M120,-150 L120,-50", stroke: dark, "stroke-width": 1.6 }, V.uhDoor);
        el("path", { d: DOOR, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, V.uhDoor);
        if (wreck) V.uhDoor.setAttribute("opacity", 0);
        if (wreck) { // the glass is gone: black holes with jagged teeth left in the frames, an ash rim round the door opening
          if (V.glass) { V.glass.setAttribute("fill", "#060708"); V.glass.setAttribute("fill-opacity", 1); }
          const r = rng(hash("uht" + (o.id || ""))); let d = "";
          for (const [x0, y0, x1, y1] of [[146, -162, 210, -108], [252, -166, 316, -110], [-158, -150, -98, -110]]) for (let x = x0 + 4; x < x1 - 6; x += 9 + r() * 6) { const w = 5 + r() * 5; d += `M${fx1(x)},${y0} l${fx1(w / 2)},${fx1(6 + r() * 12)} l${fx1(w / 2)},${fx1(-6 - r() * 12 + 6 + r() * 2)} L${fx1(x + w)},${y0} Z M${fx1(x)},${y1} l${fx1(w / 2)},${fx1(-5 - r() * 10)} L${fx1(x + w)},${y1} Z `; }
          pth(B, d, "#59646c", 1);
          let rim = ""; for (let y = -150; y < -52; y += 12) rim += `M-74,${y} l${fx1(6 + r() * 8)},5 l${fx1(-6 - r() * 8)},5 M112,${y} l${fx1(-6 - r() * 8)},5 l${fx1(6 + r() * 8)},5 `;
          pth(B, rim, "#4a4540", 1.2);
          V.uhEmb = Array.from({ length: 6 }, (_, i) => el("circle", { cx: -160 + i * 64 + r() * 20, cy: -50 - r() * 8, r: 3 + r() * 2, fill: "#ff7a1a", opacity: 0 }, B));
        }
        // near skid + cross tubes (crushed flat after the crash)
        V.uhSkid = el("g", {}, B);
        V.uhSkidP = [tube(V.uhSkid, "M-150,-4 L230,-4 Q258,-4 270,-24", "#3a3f44", 5), tube(V.uhSkid, "M-96,-4 C-98,-24 -94,-36 -86,-46 M156,-4 C156,-24 160,-36 168,-46", "#3a3f44", 4.6)];
        tube(B, "M128,-24 L156,-24", "#4a5056", 3.2);
        // beacons: roof, belly, fin
        V.uhBeac = [[-36, -217], [40, -45], [-516, -290]].map(([bx, by]) => ({ halo: el("circle", { cx: bx, cy: by, r: 16, fill: "#ff3b2f", opacity: 0 }, B), lamp: el("circle", { cx: bx, cy: by, r: 4.5, fill: "#8a1f1a", stroke: INK, "stroke-width": 1.4 }, B) }));
        // rotors: main (soft disc + 4 blades + mast + hub) and tail (disc + 2 blades)
        const [hx, hy] = UH.hub, [tx, ty] = UH.tail, lg = el("linearGradient", { id: id + "d", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
        [[0, 0], [0.1, 0.75], [0.5, 0.45], [0.9, 0.75], [1, 0]].forEach(([of, op]) => el("stop", { offset: of, "stop-color": "#d9dfe3", "stop-opacity": op }, lg));
        V.uhDisc = el("ellipse", { cx: hx, cy: hy, rx: UH.R, ry: 12, fill: `url(#${id}d)`, opacity: 0 }, B);
        V.uhTDisc = el("circle", { cx: tx, cy: ty, r: UH.tr, fill: "#d9dfe3", stroke: "#eef2f4", "stroke-width": 1.2, opacity: 0 }, B);
        V.uhTBl = [0, 1].map(() => [el("path", { fill: "none", stroke: INK, "stroke-width": 5.4, "stroke-linecap": "round" }, B), el("path", { fill: "none", stroke: "#4a5057", "stroke-width": 2.6, "stroke-linecap": "round" }, B)]);
        V.uhTStub = el("path", { d: `M${tx},${ty} l-10,-8 M${tx},${ty} l12,6`, stroke: INK, "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, B);
        el("circle", { cx: tx, cy: ty, r: 5.5, fill: "#3a3f44", stroke: INK, "stroke-width": 1.8 }, B);
        P(`M${hx - 5},-226 L${hx + 5},-226 L${hx + 5},${hy + 2} L${hx - 5},${hy + 2} Z`, "#3a3f44", 2);
        V.uhBl = [0, 1, 2, 3].map(() => [el("path", { fill: "none", stroke: INK, "stroke-width": 8, "stroke-linecap": "round" }, B), el("path", { fill: "none", stroke: "#33383c", "stroke-width": 4.2, "stroke-linecap": "round" }, B)]);
        V.uhTip = [0, 1, 2, 3].map(() => el("path", { fill: "none", stroke: "#d8b23a", "stroke-width": 4.2, "stroke-linecap": "butt" }, B));
        el("ellipse", { cx: hx, cy: hy, rx: 15, ry: 6, fill: "#555c62", stroke: INK, "stroke-width": 2.2 }, B);
        // the fast rope (rig space, counter-rotated so it hangs plumb): ink + rope colour + coil at the end while it unrolls
        V.uhRopeI = el("path", { fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round", opacity: 0 }, B);
        V.uhRope = el("path", { fill: "none", stroke: "#2f2a24", "stroke-width": 3.6, "stroke-linecap": "round", opacity: 0 }, B);
        V.uhCoil = el("ellipse", { rx: 9, ry: 6, fill: "#2f2a24", stroke: INK, "stroke-width": 2, opacity: 0 }, B);
        // cabin interior (back layer, behind the riders): dark walls, red night light, troop bench with webbing, far window, floor
        V.back = el("g", {}, null); V.backIn = el("g", {}, V.back);
        const BI = V.backIn, cl = o.cabinLight ?? "red", wallC = wreck ? "#0f1011" : cl === "white" ? "#8e989f" : "#2c3237";
        el("path", { d: "M-80,-160 L120,-160 L120,-46 L-80,-46 Z M140,-170 L320,-170 L320,-46 L140,-46 Z", fill: wallC }, BI);
        if (!wreck) {
          el("path", { d: "M-80,-160 L120,-160 L120,-148 L-80,-148 Z", fill: shadeHex(wallC, 1.35) }, BI);
          el("path", { d: "M-6,-140 L44,-140 L44,-112 L-6,-112 Z", fill: "#16222e", stroke: "#0c0e10", "stroke-width": 1.6 }, BI);
          el("path", { d: "M-70,-84 L110,-84 L110,-74 L-70,-74 Z", fill: "#3a3f44", stroke: "#0c0e10", "stroke-width": 1.4 }, BI);
          let web = ""; for (let x = -64; x <= 104; x += 14) web += `M${x},-136 L${x},-86 `;
          el("path", { d: "M-70,-138 L110,-138 L110,-86 L-70,-86 Z", fill: "#3b4146", stroke: "#0c0e10", "stroke-width": 1.2 }, BI);
          el("path", { d: web + "M-70,-134 L110,-134 M-70,-110 L110,-110", fill: "none", stroke: "#6e2b21", "stroke-width": 2 }, BI);
          el("path", { d: "M-80,-52 L120,-52 L120,-46 L-80,-46 Z", fill: "#1b1e21" }, BI);
          el("path", { d: "M100,-130 L110,-130 L110,-96 L100,-96 Z", fill: "#a8322a", stroke: "#0c0e10", "stroke-width": 1.2 }, BI); // extinguisher
          el("path", { d: "M160,-120 L200,-120 L200,-60 L160,-60 Z M250,-112 L296,-104 L296,-90 L250,-96 Z", fill: "#1d2124", stroke: "#0c0e10", "stroke-width": 1.4 }, BI); // seat back, panel
          V.uhPanel = el("path", { d: "M256,-106 L292,-100 L292,-96 L256,-101 Z", fill: "#59e08a", opacity: 0.6 }, BI);
          if (cl !== "off") { V.uhCabGlow = el("ellipse", { cx: 20, cy: -150, rx: 110, ry: 80, fill: grad(defs, id + "cg", "radialGradient", [[0, cl === "white" ? "#fff6dc" : "#ff4a36", 0.75], [1, cl === "white" ? "#fff6dc" : "#ff4a36", 0]]), opacity: 0.5 }, BI); el("path", { d: "M8,-160 L32,-160 L30,-155 L10,-155 Z", fill: cl === "white" ? "#fffbe6" : "#ff6a4a" }, BI); }
        }
        // ground (shadow, downwash) and world-space effects (searchlight beam, flames, smoke, sparks, flying bits)
        V.gnd = el("g", {}, null); V.g.parentNode.insertBefore(V.gnd, V.g);
        V.uhBeamGrad = el("linearGradient", { id: id + "bm", gradientUnits: "userSpaceOnUse" }, defs); el("stop", { offset: 0, "stop-color": "#fff6d0", "stop-opacity": 0.55 }, V.uhBeamGrad); el("stop", { offset: 1, "stop-color": "#fff6d0", "stop-opacity": 0 }, V.uhBeamGrad);
        V.uhBeam = el("path", { fill: `url(#${id}bm)`, opacity: 0 }, V.gnd);
        V.uhPool = el("ellipse", { fill: "#fff6d0", opacity: 0 }, V.gnd);
        V.uhShadow = el("ellipse", { rx: 380, ry: 15, fill: "#000", opacity: 0 }, V.gnd);
        const wc = o.washColor || "#cfc8b8", wf = puffGrad(defs, wc, id + "w");
        V.uhRip = Array.from({ length: 5 }, () => el("ellipse", { fill: "none", stroke: wc, opacity: 0 }, V.gnd));
        const r = rng(hash("uhwash" + (o.id || "")));
        V.uhDust = Array.from({ length: 22 }, (_, i) => ({ e: el("circle", { r: 1, fill: wf, opacity: 0 }, V.gnd), side: i % 2 ? 1 : -1, ph: r(), v: 0.6 + r() * 0.7, h: 0.3 + r() * 0.9 }));
        V.uhGrit = Array.from({ length: 14 }, (_, i) => ({ e: el("path", { fill: "none", stroke: shadeHex(wc, 0.8), "stroke-linecap": "round", opacity: 0 }, V.gnd), side: i % 2 ? 1 : -1, ph: r(), v: 0.8 + r() * 0.6, dy: -2 - r() * 14 }));
        V.fxW = el("g", {}, null); V.g.parentNode.appendChild(V.fxW);
        const sm = puffGrad(defs, "#2b2826", id + "s"), sm2 = puffGrad(defs, "#5a5450", id + "s2"), sm3 = puffGrad(defs, "#a7a29b", id + "s3");
        V.uhSmoke = Array.from({ length: 26 }, (_, i) => ({ e: el("circle", { r: 1, fill: wreck ? sm3 : i % 3 ? sm : sm2, opacity: 0 }, V.fxW), k: i / 26, ph: r(), dx: (r() - 0.5) * 2 }));
        V.uhFl = Array.from({ length: 14 }, () => ({ o: el("path", { fill: "#f2762a", stroke: "#8f2410", "stroke-width": 1.2, opacity: 0 }, V.fxW), i: el("path", { fill: "#ffd25a", opacity: 0 }, V.fxW), ph: r() * 6.28, w: 0.7 + r() * 0.6 }));
        V.uhGlowF = el("ellipse", { fill: grad(defs, id + "fg", "radialGradient", [[0, "#ffb347", 0.55], [1, "#ff7a1a", 0]]), opacity: 0 }, V.fxW);
        V.uhSpk = el("path", { fill: "none", stroke: "#ffd25a", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, V.fxW);
        V.uhSpkI = el("path", { fill: "none", stroke: "#fff6c8", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, V.fxW);
        V.uhBits = Array.from({ length: 7 }, (_, i) => ({ e: pth(V.fxW, i < 3 ? "M-26,-3 L26,-3 L26,3 L-26,3 Z" : "M-8,-5 L9,-4 L7,5 L-9,4 Z", i < 3 ? "#33383c" : "#5b6166", 1.6, { opacity: 0 }), vx: (r() - 0.5) * 700, vy: -250 - r() * 420, sp: (r() - 0.5) * 1600 }));
        V.uhScrape = el("path", { fill: "none", stroke: "#2a2622", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, V.gnd);
        V.uhMk = { id };
      },
      draw(V, o, t, k) {
        const S = CUR, wreck = !!o.wreck, T = uhTimes(o), f = k.f, s = k.s;
        const crashedAt = T ? T.land : null, down = wreck || (crashedAt != null && t >= crashedAt);
        // rotor speed: spin-up / run / wind-down (AA spinAt); after impact it dies in ~1.5 s and two blades bend
        let sp = o.rotor === false || wreck ? { v: 0, rev: 0 } : spinAt(o, t);
        if (crashedAt != null && t >= crashedAt && !wreck) { const s0 = spinAt(o, crashedAt), a = t - crashedAt, tau = 1.1; sp = { v: s0.v * Math.exp(-a / tau), rev: s0.rev + AA.rps * s0.v * tau * (1 - Math.exp(-a / tau)) }; }
        const bend = wreck ? 1 : crashedAt != null ? smooth(clamp((t - crashedAt) / 0.25, 0, 1)) : 0;
        const sinkY = VEH.utility_heli.seatDy(o, t), tr = `translate(0,${fx1(k.vib + sinkY)})`;
        V.body.setAttribute("transform", tr); V.backIn.setAttribute("transform", tr);
        V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0);
        // the skids splay flat on the impact (the body sits lower)
        V.uhSkid.setAttribute("transform", down ? `translate(0,${fx1(-sinkY)}) scale(1,${fx3(1 - 0.35 * (wreck ? 1 : smooth(clamp((t - crashedAt) / 0.12, 0, 1))))})` : "");
        const dv = clamp(kv(o.door, t, 0), 0, 1);
        V.uhDoor.setAttribute("transform", `translate(${fx1(-72 - 178 * smooth(dv))},0)`);
        // main rotor: side projection of 4 blades (fading into the disc as it speeds up); stopped / bent blades droop
        const [hx, hy] = UH.hub, a0 = sp.rev * 2 * Math.PI, v = sp.v;
        V.uhDisc.setAttribute("opacity", (0.7 * smooth(clamp((v - 0.2) / 0.6, 0, 1))).toFixed(3));
        const bo = v > 0.75 ? 0.26 : 1 - 0.74 * smooth(clamp((v - 0.3) / 0.45, 0, 1));
        V.uhBl.forEach((pp, i) => {
          const a = v === 0 ? Math.PI / 4 + (i * Math.PI) / 2 + 0.35 : a0 + (i * Math.PI) / 2, cx = Math.cos(a), sy = Math.sin(a);
          const droop = (1 - smooth(clamp(v / 0.4, 0, 1))) * 18 * Math.abs(cx) + (i % 2 ? 0 : bend * 70 * Math.abs(cx)) + (wreck && i === 1 ? 120 * Math.abs(cx) : 0), kink = i % 2 ? (wreck && i === 3 ? 0.9 : 0) : bend * 0.35;
          const R = UH.R * (1 - kink * 0.25), mx = hx + R * 0.55 * cx, my = hy + 6 * sy + droop * 0.25;
          const d = `M${hx},${hy} Q${fx1(mx)},${fx1(my)} ${fx1(hx + R * cx)},${fx1(hy + 11 * sy + droop)}`;
          pp.forEach((e) => { e.setAttribute("d", d); e.setAttribute("opacity", bo.toFixed(3)); });
          const q = (u) => [hx + R * u * cx, hy + 11 * u * u * sy + droop * u * u], [ax, ay] = q(0.9), [bx, by] = q(0.995);
          V.uhTip[i].setAttribute("d", `M${fx1(ax)},${fx1(ay)} L${fx1(bx)},${fx1(by)}`); V.uhTip[i].setAttribute("opacity", (bo * (wreck ? 0 : 1)).toFixed(3));
        });
        // tail rotor (gone after a tail strike: a smoking stub)
        const [tx, ty] = UH.tail, ta = a0 * 4.6, tgone = wreck || (o.tail_strike != null && t >= o.tail_strike);
        V.uhTDisc.setAttribute("opacity", tgone ? 0 : (0.16 * smooth(clamp((v - 0.2) / 0.6, 0, 1))).toFixed(3));
        V.uhTBl.forEach((pp, i) => { const a = (v === 0 ? 0.5 : ta) + (i * Math.PI) / 2, d = `M${fx1(tx - UH.tr * Math.cos(a))},${fx1(ty - UH.tr * Math.sin(a))} L${fx1(tx + UH.tr * Math.cos(a))},${fx1(ty + UH.tr * Math.sin(a))}`; pp.forEach((e) => { e.setAttribute("d", d); e.setAttribute("opacity", tgone ? 0 : bo.toFixed(3)); }); });
        V.uhTStub.setAttribute("opacity", tgone ? 1 : 0);
        // beacons + cockpit panel + cabin light flicker after the crash
        const bon = o.beacon || o.light ? o.beacon === true || o.light === true || inRanges(o.beacon, t) || inRanges(Array.isArray(o.light) ? o.light : null, t) : v > 0.3 && !down;
        V.uhBeac.forEach((R, i) => { const lit = bon && (t * 1.15 + i * 0.37) % 1 < 0.13; R.lamp.setAttribute("fill", lit ? "#ff5a4a" : "#8a1f1a"); R.halo.setAttribute("opacity", lit ? 0.5 : 0); });
        if (V.uhCabGlow) V.uhCabGlow.setAttribute("opacity", down ? ((t * 7) % 1 < 0.5 ? 0.15 : 0.45).toFixed(3) : 0.5);
        // the fast rope: from the bar, plumb in the world, swaying in the downwash
        const R0 = o.rope, ropeOn = R0 && !wreck && (R0.at == null || t >= R0.at) && (R0.until == null || t < R0.until);
        if (ropeOn) {
          const len = R0.len ?? 330, th = VEH.utility_heli.rock(o, t) + kv(o.tilt, t, 0), d = [Math.sin(th * D2R), Math.cos(th * D2R)], n = [Math.cos(th * D2R), -Math.sin(th * D2R)], top = R0.top || UH.ropeTop;
          const L = R0.at != null ? len * smooth(clamp((t - R0.at) / 0.7, 0, 1)) : len;
          let dd = ""; const N = 14; for (let i = 0; i <= N; i++) { const l = (i / N) * L, sw = uhRopeSway(o, t, l / len) / s; dd += (i ? " L" : "M") + pa([top[0] + d[0] * l + n[0] * sw, top[1] + d[1] * l + n[1] * sw]); }
          V.uhRope.setAttribute("d", dd); V.uhRopeI.setAttribute("d", dd); V.uhRope.setAttribute("opacity", 1); V.uhRopeI.setAttribute("opacity", 1);
          const unroll = R0.at != null && t - R0.at < 0.7, swe = uhRopeSway(o, t, L / len) / s;
          V.uhCoil.setAttribute("opacity", unroll ? 1 : 0); V.uhCoil.setAttribute("cx", fx1(top[0] + d[0] * L + n[0] * swe)); V.uhCoil.setAttribute("cy", fx1(top[1] + d[1] * L + n[1] * swe));
        } else { V.uhRope.setAttribute("opacity", 0); V.uhRopeI.setAttribute("opacity", 0); V.uhCoil.setAttribute("opacity", 0); }
        // ---- world space: pad shadow + downwash, searchlight, flames / smoke, tail-strike sparks + bits, scrape
        const W = (p, tt) => uhW(o, tt ?? t, S, p);
        const gy = o.pad ?? (o.crash && o.crash.land ? o.crash.land[1] : Math.max(o.y, ...(o.moves || []).map((m) => m.to[1]))), hpx = Math.max(0, gy - k.y), h = hpx / s;
        V.gnd.setAttribute("opacity", k.on ? 1 : 0);
        const hub = W([UH.hub[0], 0]), near = clamp(1 - h / 900, 0, 1);
        V.uhShadow.setAttribute("cx", fx1(hub[0])); V.uhShadow.setAttribute("cy", fx1(gy)); V.uhShadow.setAttribute("rx", fx1(380 * s * (0.6 + 0.4 * near))); V.uhShadow.setAttribute("ry", fx1(14 * s)); V.uhShadow.setAttribute("opacity", (0.22 * near).toFixed(3));
        const w = o.wash ? v * clamp(1 - h / 760, 0, 1) : 0;
        V.uhRip.forEach((e, i) => { const age = (t * 0.9 + i / 5) % 1, rr = (130 + age * 560) * s; e.setAttribute("cx", fx1(hub[0])); e.setAttribute("cy", fx1(gy)); e.setAttribute("rx", fx1(rr)); e.setAttribute("ry", fx1(rr * 0.06)); e.setAttribute("stroke-width", fx1((5 * (1 - age) + 1) * s)); e.setAttribute("opacity", (w * 0.55 * Math.sin(age * Math.PI)).toFixed(3)); });
        V.uhDust.forEach((p) => { const u = (t * 0.75 * p.v + p.ph) % 1, x = hub[0] + p.side * (60 + u * 640) * s, rr = (18 + 70 * u) * s * p.h; p.e.setAttribute("cx", fx1(x)); p.e.setAttribute("cy", fx1(gy - rr * 0.55 - u * 10 * s)); p.e.setAttribute("r", fx1(rr)); p.e.setAttribute("opacity", (w * 0.6 * Math.sin(Math.min(1, u * 1.3) * Math.PI)).toFixed(3)); });
        V.uhGrit.forEach((p) => { const u = (t * 1.3 * p.v + p.ph) % 1, x0 = hub[0] + p.side * (80 + u * 560) * s, len = (24 + 34 * u) * s; p.e.setAttribute("d", `M${fx1(x0)},${fx1(gy + p.dy * s * (1 - u))} l${fx1(p.side * len)},${fx1((-3 - 5 * u) * s)}`); p.e.setAttribute("stroke-width", fx1((3 * (1 - u) + 0.8) * s)); p.e.setAttribute("opacity", (w * 0.75 * (1 - u)).toFixed(3)); });
        // searchlight: a cone from the pod to the aim point (or 55° below the nose) + a pool on the ground
        const SL = o.searchlight, slOn = !down && SL && (SL === true || (Array.isArray(SL) ? inRanges(SL, t) : SL.on == null || SL.on === true || inRanges(SL.on, t)));
        V.uhLens.setAttribute("fill", slOn ? "#fffbe6" : "#c9cdd0");
        if (slOn && k.on) {
          const p0 = W([294, -36]), aim = SL.aim ? (Array.isArray(SL.aim[0]) ? [kv(SL.aim.map((q) => [q[0], q[1]]), t, 0), kv(SL.aim.map((q) => [q[0], q[2]]), t, 0)] : SL.aim) : [p0[0] + f * Math.cos(55 * D2R) * 900, p0[1] + Math.sin(55 * D2R) * 900];
          const dx = aim[0] - p0[0], dy = aim[1] - p0[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, sp2 = L * 0.16;
          V.uhBeam.setAttribute("d", `M${pa(p0)} L${fx1(aim[0] - uy * sp2)},${fx1(aim[1] + ux * sp2)} L${fx1(aim[0] + uy * sp2)},${fx1(aim[1] - ux * sp2)} Z`); V.uhBeam.setAttribute("opacity", 1);
          V.uhBeamGrad.setAttribute("x1", fx1(p0[0])); V.uhBeamGrad.setAttribute("y1", fx1(p0[1])); V.uhBeamGrad.setAttribute("x2", fx1(aim[0])); V.uhBeamGrad.setAttribute("y2", fx1(aim[1]));
          V.uhPool.setAttribute("cx", fx1(aim[0])); V.uhPool.setAttribute("cy", fx1(aim[1])); V.uhPool.setAttribute("rx", fx1(sp2 * 1.1)); V.uhPool.setAttribute("ry", fx1(sp2 * 0.28)); V.uhPool.setAttribute("opacity", 0.32);
        } else { V.uhBeam.setAttribute("opacity", 0); V.uhPool.setAttribute("opacity", 0); }
        // flames: `fire` runs along the belly from the tail end to the nose, `burn` engulfs it; black smoke columns rise and drift
        const fr = Array.isArray(o.fire) ? o.fire.find(([a]) => t >= a) : null, fireOn = fr ? 1 - clamp((t - (fr[1] ?? 1e9)) / 1.5, 0, 1) : 0;
        const br = o.burn === true ? [0, 1e9] : Array.isArray(o.burn) ? o.burn.find(([a]) => t >= a) : null, burnOn = br ? clamp((t - br[0]) / 1.2, 0, 1) * (1 - clamp((t - (br[1] ?? 1e9)) / 2, 0, 1)) : 0;
        const fireAt = fr ? t - fr[0] : 0;
        let heat = 0;
        V.uhFl.forEach((F, i) => {
          const u = (i + 0.5) / V.uhFl.length, rx = lerp(-200, 220, u), run = clamp((fireAt * 1.4 - (1 - u) * 0.9), 0, 1), kk = Math.max(fireOn * run * (0.55 + 0.45 * Math.sin(i * 2.3)), burnOn * (0.8 + 0.4 * Math.sin(i * 1.7)));
          if (!k.on || kk <= 0.02) { F.o.setAttribute("opacity", 0); F.i.setAttribute("opacity", 0); return; }
          const yy = burnOn > fireOn * run && i % 2 ? -150 : UH.belly + 4, base = W([rx, yy]), ww = 44 * s * F.w * (0.6 + 0.6 * kk), hh = (70 + 110 * burnOn) * s * kk * F.w;
          F.o.setAttribute("d", flameD(base[0], base[1], ww, hh, t, F.ph)); F.i.setAttribute("d", flameD(base[0], base[1], ww * 0.5, hh * 0.55, t * 1.2, F.ph + 1));
          F.o.setAttribute("opacity", 0.95); F.i.setAttribute("opacity", 0.95); heat = Math.max(heat, kk);
        });
        if (heat > 0.02) { const c = W([0, -90]); V.uhGlowF.setAttribute("cx", fx1(c[0])); V.uhGlowF.setAttribute("cy", fx1(c[1])); V.uhGlowF.setAttribute("rx", fx1(520 * s)); V.uhGlowF.setAttribute("ry", fx1(220 * s)); V.uhGlowF.setAttribute("opacity", (0.55 * heat * (0.85 + 0.15 * Math.sin(t * 13))).toFixed(3)); } else V.uhGlowF.setAttribute("opacity", 0);
        // smoke: from the fire (black, thick), the smouldering wreck (thin grey) or the tail stub after a strike
        const tsk = o.tail_strike != null && t >= o.tail_strike && !down ? 1 : 0, smokeK = Math.max(fireOn > 0 ? 0.7 : 0, burnOn, wreck ? 0.35 : 0, tsk * 0.5, fr && fireOn <= 0 ? 0.3 : 0);
        V.uhSmoke.forEach((P, i) => {
          if (!k.on || smokeK <= 0) { P.e.setAttribute("opacity", 0); return; }
          const life = 3.2, age = (t * 0.55 + P.k * life + P.ph) % life, te = t - age, src = tsk && i % 3 === 0 ? UH.tail : [lerp(-180, 160, (i * 0.618) % 1), wreck ? -120 : -60];
          if (fr && te < fr[0] && !burnOn && !wreck && !(tsk && i % 3 === 0)) { P.e.setAttribute("opacity", 0); return; }
          if (tsk && i % 3 === 0 && te < o.tail_strike) { P.e.setAttribute("opacity", 0); return; }
          const p0 = W(src, te), uu = age / life, rr = (14 + 90 * Math.sqrt(uu)) * s * (wreck && !burnOn ? 0.55 : 1) * (1 + burnOn * 0.6);
          P.e.setAttribute("cx", fx1(p0[0] + (P.dx * 60 + 160 * uu) * s)); P.e.setAttribute("cy", fx1(p0[1] - uu * 520 * s)); P.e.setAttribute("r", fx1(rr));
          P.e.setAttribute("opacity", (smokeK * 0.8 * Math.min(1, uu / 0.12) * (1 - uu)).toFixed(3));
        });
        // tail strike: a spray of sparks + blade bits flying off the tail rotor
        const ts0 = o.tail_strike;
        if (ts0 != null && k.on && t >= ts0 && t < ts0 + 0.6) {
          const p0 = W(UH.tail, ts0), a = t - ts0, kk = 1 - a / 0.6; let d = "", d2 = "";
          for (let i = 0; i < 16; i++) { const an = i * 0.393 + 0.2 + Math.sin(i * 7.1) * 0.2, r0 = (10 + 260 * a) * s * (0.6 + 0.4 * ((i * 0.37) % 1)), r1 = r0 + 34 * s; d += `M${fx1(p0[0] + Math.cos(an) * r0)},${fx1(p0[1] + Math.sin(an) * r0 + 400 * a * a * s)} L${fx1(p0[0] + Math.cos(an) * r1)},${fx1(p0[1] + Math.sin(an) * r1 + 400 * a * a * s)} `; if (i % 2) d2 += `M${fx1(p0[0] + Math.cos(an) * r0)},${fx1(p0[1] + Math.sin(an) * r0)} l${fx1(Math.cos(an) * 12 * s)},${fx1(Math.sin(an) * 12 * s)} `; }
          V.uhSpk.setAttribute("d", d); V.uhSpk.setAttribute("stroke-width", fx1(3 * s)); V.uhSpk.setAttribute("opacity", kk.toFixed(3)); V.uhSpkI.setAttribute("d", d2); V.uhSpkI.setAttribute("opacity", kk.toFixed(3));
        } else if (T && k.on && t >= T.land && t < T.rest + 0.25) { // sliding: sparks spraying back from both skid shoes
          const kk = 1 - clamp((t - T.rest) / 0.25, 0, 1), sl = o.crash.slide || o.crash.land, dir = -Math.sign((sl[0] - o.crash.land[0]) || f); let d = "", d2 = "";
          for (const cp of [[-140, 0], [222, 0]]) { const c = W(cp); for (let i = 0; i < 9; i++) { const u = (t * 2.6 + i * 0.137 + cp[0] * 0.01) % 1, ang = (0.12 + 0.45 * ((i * 0.618) % 1)), v0 = (260 + 260 * ((i * 0.37) % 1)) * s, a1 = u * 0.45, a0 = Math.max(0, a1 - 0.05);
            const P = (a) => [c[0] + dir * Math.cos(ang) * v0 * a, Math.min(c[1], c[1] - Math.sin(ang) * v0 * a + 1500 * s * a * a)]; d += `M${pa(P(a0))} L${pa(P(a1))} `; if (i % 3 === 0) d2 += `M${pa(P(a0))} L${pa(P(a1))} `; } }
          V.uhSpk.setAttribute("d", d); V.uhSpk.setAttribute("stroke-width", fx1(2.4 * s)); V.uhSpk.setAttribute("opacity", (0.95 * kk).toFixed(3)); V.uhSpkI.setAttribute("d", d2); V.uhSpkI.setAttribute("opacity", (0.95 * kk).toFixed(3));
        } else { V.uhSpk.setAttribute("opacity", 0); V.uhSpkI.setAttribute("opacity", 0); }
        V.uhBits.forEach((Bt) => {
          if (ts0 == null || !k.on || t < ts0 || t > ts0 + 2.4) { Bt.e.setAttribute("opacity", 0); return; }
          const p0 = W(UH.tail, ts0), a = t - ts0, x = p0[0] + Bt.vx * a * s, y = p0[1] + (Bt.vy * a + 900 * a * a) * s;
          Bt.e.setAttribute("transform", `translate(${fx1(x)},${fx1(y)}) rotate(${fx1(Bt.sp * a)}) scale(${fx3(s)})`); Bt.e.setAttribute("opacity", a > 2 ? (1 - (a - 2) / 0.4).toFixed(3) : 1);
        });
        // scrape marks on the pad where it slid
        if (T && k.on && t >= T.land) { const p0 = tractorAt(o, T.land), p1 = tractorAt(o, Math.min(t, T.rest)); V.uhScrape.setAttribute("d", `M${fx1(p0[0] - 150 * s * f)},${fx1(p0[1] + 2)} L${fx1(p1[0] - 150 * s * f)},${fx1(p1[1] + 2)} M${fx1(p0[0] + 200 * s * f)},${fx1(p0[1] + 4)} L${fx1(p1[0] + 200 * s * f)},${fx1(p1[1] + 4)}`); V.uhScrape.setAttribute("stroke-width", fx1(4 * s)); V.uhScrape.setAttribute("opacity", 0.55); }
        else if (wreck) V.uhScrape.setAttribute("opacity", 0); else V.uhScrape.setAttribute("opacity", 0);
        V.fxW.setAttribute("opacity", k.on ? 1 : 0);
        if (V.uhPanel) V.uhPanel.setAttribute("opacity", down ? 0.15 : 0.6);
        if (V.uhEmb) V.uhEmb.forEach((e, i) => e.setAttribute("opacity", (0.35 + 0.55 * Math.max(0, Math.sin(t * (2.1 + i * 0.7) + i * 1.9))).toFixed(3)));
      },
    };
    // a rig point of a utility_heli → stage px at time t (position, tilt about the pivot, face, scale, the sink after impact)
    function uhW(o, t, S, p) {
      const M = VEH.utility_heli, [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1, { a, pv } = vehTilt(M, o, t), q = rot2([p[0], p[1] + M.seatDy(o, t)], a, pv);
      return [x + f * q[0] * s, y + q[1] * s];
    }
    // the rope's sideways swing at u (0 top … 1 end), stage px: a slow pendulum + the rotor-wash flutter, bigger toward the end
    function uhRopeSway(o, t, u) {
      const R = o.rope || {}, amp = R.sway ?? 10, ph = (hash(String(o.id || "r")) % 100) / 13;
      return amp * Math.pow(u, 1.4) * (Math.sin(t * 1.3 + ph) + 0.45 * Math.sin(t * 7.3 - u * 5 + ph) + 0.25 * Math.sin(t * 13 - u * 9));
    }
    OBJ.vehicle.__c32uh = uhW;

    // ================================================================ 2. security_truck — white armoured security truck + roof gun emplacement
    // { type: "vehicle", kind: "security_truck", id, x, y (wheels on the ground), s?, face? (1 = nose right), color? (#eceeec),
    //   view?: "side" (default) | "rear" (tail-on: the gunner from behind, the gun pointing away) | "front" (head-on: the cab front, the
    //   shield facing the camera, the barrel coming at the lens) | "3q" (front three-quarter: the front + the receding right side),
    //   moves, run, lights, hazard, roof_gun?: true, tarp?: true, tarp_off?: t, gun?: [[t, elev]] (− up), pan?: [[t, deg]] (traverse: 0 =
    //   along the nose / at the lens in front view), belt?: n, dry?: t, glow?: [[t, 0..1]], shield?: false, shieldColor? (#7d8186) }
    //   The roof GUN EMPLACEMENT: a raised steel ring with a hatch rim and bolts, a curved steel gun shield with side wings (plain), a
    //   chunky heavy machine gun (receiver, feed cover, perforated barrel jacket, barrel, muzzle brake, sights, spade grips) on a
    //   cradle, a box feed with the belt hanging to the ammo can. Firing (`gunfire { vehicle, kind: "hmg" }`) adds a heavier muzzle
    //   flash + smoke, the shield lit by each round, and the gun + shield shaking with the recoil.
    //   Seats: ring (the gunner behind the shield: pose gunner + `grip: { obj: "<id>", hand: "both" }`), driver, passenger, roof, back.
    const ST_GUN = { pivot: [-10, -228], len: 108, grip: [-41, 0], eject: [-6, 10] };
    const stView = (o) => (o.view === "rear" || o.view === "front" || o.view === "3q" ? o.view : "side");
    const stRear = (o) => o.view === "rear";
    const stPan = (o, t) => kv(o.pan, t, kv(o.yaw, t, 0));
    const ST_SHOTS = new WeakMap();
    function stShots(o) { // every round fired by this truck (after the belt / dry trim), sorted
      const S = CUR; if (!S || !o.id) return [];
      const c = ST_SHOTS.get(o); if (c && c.S === S) return c.ts;
      const ts = []; for (const ob of S.objs) if (ob.o.type === "gunfire" && ob.o.vehicle === o.id) ts.push(...shotTimes(ob.o));
      ts.sort((a, b) => a - b); ST_SHOTS.set(o, { S, ts }); return ts;
    }
    const stFired = (o, t) => { let n = 0; for (const ts of stShots(o)) if (ts <= t) n++; return n; };
    const ST_TRIM = new WeakMap();
    function stTrim(o) { // drop the rounds past the belt / after the dry clack; aim the tracers; a heavier flash (once per mount)
      const S = CUR; if (!S || !o.id || ST_TRIM.get(o) === S) return; ST_TRIM.set(o, S);
      const mine = S.objs.filter((ob) => ob.o.type === "gunfire" && ob.o.vehicle === o.id).map((ob) => ob.o);
      mine.forEach((go) => { if (go.size == null) go.size = 1.7; });
      if (o.belt != null || o.dry != null) {
        const all = []; for (const go of mine) { go._ts = null; for (const ts of shotTimes(go)) all.push([ts, go]); }
        all.sort((a, b) => a[0] - b[0]);
        const keep = new Map(mine.map((go) => [go, []])); let n = 0;
        for (const [ts, go] of all) { const ok = (o.belt == null || n < o.belt) && (o.dry == null || ts < o.dry); if (ok) { n++; keep.get(go).push(ts); } }
        for (const [go, ts] of keep) go._ts = ts;
      }
      for (const go of mine) if (go.target != null || go.targets) go._tg = gunTargets(go); // the tracers go AT the targets
      ST_SHOTS.delete(o);
    }
    function stKick(o, t) { // the gun's kick now: each round (−5 units, 0.08 s) + the dry clack (a slam forward, then a jolt back)
      let kick = 0;
      for (const ts of stShots(o)) { const a = t - ts; if (a >= 0 && a < 0.08) kick = Math.min(kick, -5 * (1 - a / 0.08)); }
      if (o.dry != null) { const a = t - o.dry; if (a >= 0 && a < 0.25) kick += a < 0.05 ? 3 * (a / 0.05) : -6 * Math.exp(-(a - 0.05) * 18) * Math.cos((a - 0.05) * 30); }
      return kick;
    }
    function stJit(o, t) { // recoil shake of the whole emplacement (gun + shield) while it fires
      let last = -1; for (const ts of stShots(o)) { if (ts <= t) last = ts; else break; }
      const a = t - last; if (last < 0 || a > 0.09) return [0, 0];
      const k = 1 - a / 0.09, h = (hash("stj" + Math.round(last * 1000)) % 1000) / 1000;
      return [(h - 0.5) * 3.2 * k, -Math.abs(Math.sin(h * 9)) * 2.2 * k];
    }
    // the muzzle now (stage px), the view's own geometry
    function stGunAt(o, t, S) {
      const [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1, elev = kv(o.gun, t, -4), pan = stPan(o, t), kick = stKick(o, t), [jx, jy] = stJit(o, t), V = stView(o);
      if (V === "side") {
        const c = Math.max(0.15, Math.cos(pan * D2R)), r = elev * D2R, pv = [ST_GUN.pivot[0] + kick + jx, ST_GUN.pivot[1] + jy];
        const at = (q) => { const qx = q[0] * c; return [x + f * (pv[0] + qx * Math.cos(r) - q[1] * Math.sin(r)) * s, y + (pv[1] + qx * Math.sin(r) + q[1] * Math.cos(r)) * s]; };
        return { p: at([ST_GUN.len, 0]), eject: at(ST_GUN.eject), grip: at(ST_GUN.grip), ang: f > 0 ? elev : 180 - elev, k: s, f, floor: y };
      }
      const L = 118, sp = Math.sin(pan * D2R), cp = Math.cos(pan * D2R), W = (q) => [x + f * (q[0] + jx) * s, y + (q[1] + jy) * s];
      if (V === "rear") { // the barrel runs away, up the frame
        const up = 0.42 + Math.max(0, -elev) * 0.012, b = [sp * 18, -231], tip = [b[0] + sp * L * 0.9, b[1] - L * up * cp + kick * 0.3];
        return { p: W(tip), eject: W([b[0] - 22, -224]), grip: W([0, -223]), ang: Math.atan2(tip[1] - b[1], f * (tip[0] - b[0])) / D2R, k: s, f, floor: y, base: W(b) };
      }
      // front / 3q: the barrel comes at the lens; pan swings it out to the side (full length at 90°)
      const ox = V === "3q" ? -14 : 0, b = [ox + sp * 14, -221], tip = [b[0] + sp * L * 0.95, b[1] + elev * 0.6 + kick * 0.25 * sp];
      const dx = tip[0] - b[0], dy = tip[1] - b[1];
      return { p: W(tip), eject: W([b[0] + 24, -222]), grip: W([ox, -224]), ang: Math.hypot(dx, dy) > 4 ? Math.atan2(dy, f * dx) / D2R : 90, k: s, f, floor: y, base: W(b), at: Math.abs(cp) };
    }
    // draw the side-view heavy machine gun in g (gun units: pivot at the trunnion, pointing +x)
    function stDrawGun(g) {
      const G = (d, fill, w) => pth(g, d, fill, w ?? 2);
      el("path", { d: "M-24,14 C-30,20 -28,30 -16,32", fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round" }, g);
      const belt = el("path", { d: "M-24,14 C-30,20 -28,30 -16,32", fill: "none", stroke: "#c9962e", "stroke-width": 4, "stroke-dasharray": "2.2 1.3", "stroke-linecap": "butt" }, g);
      G("M-20,22 L8,22 L8,44 L-20,44 Z", "#4b5236", 2.2); G("M-14,22 L-14,18 L2,18 L2,22", "none", 2); el("path", { d: "M-20,30 L8,30", stroke: "#3a4029", "stroke-width": 1.6 }, g); // ammo can
      G("M-8,10 L8,10 L6,22 L-6,22 Z", "#3a3f44", 2); // cradle yoke
      G("M-31,-10 L16,-10 L16,10 L-31,10 Z", "#2a2d30", 2.4); // receiver
      G("M-24,-15 L8,-15 L8,-10 L-24,-10 Z", "#34383c", 1.8); // feed cover
      el("path", { d: "M-28,0 L12,0 M-4,-10 L-4,10", stroke: "#45494d", "stroke-width": 1.4 }, g);
      G("M-31,-7 L-42,-10 M-31,7 L-42,10", "none", 4); el("circle", { cx: -43, cy: -10, r: 3, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.4 }, g); el("circle", { cx: -43, cy: 10, r: 3, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.4 }, g); // spade grips
      G("M16,-7.5 L64,-7.5 L64,7.5 L16,7.5 Z", "#3a3e42", 2.2); // perforated jacket
      for (let x = 20; x < 62; x += 6) for (const yy of [-3.4, 3.4]) el("circle", { cx: x, cy: yy, r: 1.7, fill: "#121416" }, g);
      const glow = el("path", { d: "M64,0 L98,0", stroke: "#ff5a1a", "stroke-width": 10, "stroke-linecap": "round", opacity: 0 }, g);
      el("path", { d: "M64,0 L98,0", stroke: INK, "stroke-width": 8.6, "stroke-linecap": "round" }, g);
      const barrel = el("path", { d: "M64,0 L98,0", stroke: "#26292c", "stroke-width": 5.2, "stroke-linecap": "round" }, g);
      G("M96,-5.5 L108,-5.5 L108,5.5 L96,5.5 Z", "#18191b", 1.8); el("path", { d: "M100,-5.5 L100,5.5 M104,-5.5 L104,5.5", stroke: "#45494d", "stroke-width": 1.2 }, g); // muzzle brake
      G("M28,-7.5 C30,-15 42,-15 44,-7.5", "none", 2.4); // carry handle
      G("M90,-5 L90,-10 M2,-15 L2,-20 L7,-20", "none", 1.8); // sights
      return { belt, glow, barrel };
    }
    VEH.security_truck = { L: 430, color: "#eceeec", wheels: [[-128, 25], [142, 25]], glassFill: "#1d252c", glassAlpha: 0.88, vib: 0.6,
      seats: { driver: [168, -70], passenger: [130, -70], ring: [-74, -153], roof: [-150, -172], back: [-196, 0] }, front: ["roof"],
      seatPose: { driver: "sit_chair", passenger: "sit_chair", ring: "gunner", roof: "stand", back: "stand" },
      body: "M-214,-30 L-214,-168 Q-214,-174 -208,-174 L92,-174 L92,-162 L170,-162 Q184,-160 190,-148 L206,-106 Q214,-100 214,-84 L214,-30 Z",
      glass: "M178,-150 L186,-150 L200,-108 L178,-108 Z M110,-150 L158,-150 Q162,-150 162,-146 L162,-124 Q162,-120 158,-120 L110,-120 Q106,-120 106,-124 L106,-146 Q106,-150 110,-150 Z",
      light: [208, -60], exhaust: [-212, -26], gun: ST_GUN,
      seatFor(o, sk, t) {
        const V = stView(o); if (V === "side") return null;
        if (V === "rear") return ({ ring: [0, -153], roof: [-40, -178], back: [26, 0], driver: [30, -70], passenger: [-30, -70] })[sk] || null;
        const ox = V === "3q" ? -14 : 0;
        return ({ ring: [ox, -159], roof: [ox + 40, -178], back: [ox, 0], driver: [ox - 34, -66], passenger: [ox + 34, -66] })[sk] || null;
      },
      riderView(o, sk, t) {
        const V = stView(o); if (V === "side") return null;
        const view = V === "rear" ? "back" : "front";
        if (sk === "ring") return { view, lean: 4, legs: [{ ik: [-7, 0] }, { ik: [7, 0] }], arms: [{ ik: [-18, -72] }, { ik: [18, -72] }] };
        if (sk === "driver" || sk === "passenger") return { view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-12, -40] }, { ik: [12, -40] }] };
        return { view, legs: [{ ik: [-7, 0] }, { ik: [7, 0] }], arms: [{ ik: [-14, -40] }, { ik: [14, -40] }] };
      },
      gunAt(o, t, S) { return stGunAt(o, t, S); },
      make(V, o, P) {
        const B = V.body, col = o.color || this.color, dark = shadeHex(col, 0.78), VW = stView(o), sc0 = o.shieldColor || "#7d8186";
        V.stV = VW;
        if (VW !== "side") { // tail-on / head-on: hide the generic side body (body, glass, lamps, wheels), draw the face
          Array.from(B.children || B.childNodes || []).forEach((n) => n.setAttribute && n.setAttribute("opacity", 0));
          V.stHideWheels = true;
        }
        if (VW === "rear") {
          const R = el("g", {}, B);
          pth(R, "M-84,-30 L-84,-172 Q-84,-178 -78,-178 L78,-178 Q84,-178 84,-172 L84,-30 Z", col, 3);
          pth(R, "M-84,-60 L84,-60 L84,-30 L-84,-30 Z", shadeHex(col, 0.86), 0);
          pth(R, "M-70,-164 L-2,-164 L-2,-44 L-70,-44 Z M2,-164 L70,-164 L70,-44 L2,-44 Z", "none", 2, { stroke: dark });
          pth(R, "M-52,-150 L-20,-150 L-20,-128 L-52,-128 Z M20,-150 L52,-150 L52,-128 L20,-128 Z", "#1d252c", 2);
          pth(R, "M-14,-104 L-6,-104 L-6,-88 L-14,-88 Z M6,-104 L14,-104 L14,-88 L6,-88 Z", "#5d646b", 1.4);
          pth(R, "M-80,-150 L-74,-150 L-74,-140 L-80,-140 Z M-80,-80 L-74,-80 L-74,-70 L-80,-70 Z M74,-150 L80,-150 L80,-140 L74,-140 Z M74,-80 L80,-80 L80,-70 L74,-70 Z", "#8c9196", 1.2);
          V.stTail = [[-74, -52], [74, -52]].map(([lx, ly]) => ({ lamp: pth(R, `M${lx - 7},${ly - 6} L${lx + 7},${ly - 6} L${lx + 7},${ly + 6} L${lx - 7},${ly + 6} Z`, "#7a1f1a", 1.6), halo: el("circle", { cx: lx, cy: ly, r: 22, fill: "#ff3b2f", opacity: 0 }, R) }));
          pth(R, "M-90,-30 L90,-30 L90,-18 L-90,-18 Z", "#2e3134", 2);
          for (const sx of [-1, 1]) pth(R, `M${sx * 70 - 16},-26 L${sx * 70 + 16},-26 L${sx * 70 + 16},12 Q${sx * 70 + 16},22 ${sx * 70 + 8},22 L${sx * 70 - 8},22 Q${sx * 70 - 16},22 ${sx * 70 - 16},12 Z`, "#1f2124", 2);
        } else if (VW === "front" || VW === "3q") {
          const R = el("g", {}, B), ox = VW === "3q" ? -14 : 0, X = (v) => v + ox;
          if (VW === "3q") { // the right side receding: box side with two small windows, the rear wheel
            pth(R, `M${X(84)},-178 L250,-166 L250,-40 L${X(84)},-30 Z`, shadeHex(col, 0.84), 3);
            pth(R, "M130,-140 L150,-139 L150,-122 L130,-123 Z M190,-136 L210,-135 L210,-120 L190,-121 Z", "#1d252c", 1.8);
            pth(R, `M${X(84)},-62 L250,-56 L250,-40 L${X(84)},-30 Z`, shadeHex(col, 0.72), 0);
            pth(R, "M196,-40 C196,-6 232,-6 232,-40 Z", "#1f2124", 2);
          }
          pth(R, `M${X(-84)},-162 L${X(84)},-162 L${X(84)},-178 L${X(-84)},-178 Z`, shadeHex(col, 0.9), 2.6); // the box face over the cab
          const cab = `M${X(-84)},-30 L${X(-84)},-156 Q${X(-84)},-162 ${X(-78)},-162 L${X(78)},-162 Q${X(84)},-162 ${X(84)},-156 L${X(84)},-30 Z M${X(-60)},-150 L${X(60)},-150 L${X(64)},-112 L${X(-64)},-112 Z`;
          pth(R, cab, col, 3).setAttribute("fill-rule", "evenodd");
          V.stWin = el("path", { d: `M${X(-60)},-150 L${X(60)},-150 L${X(64)},-112 L${X(-64)},-112 Z`, fill: "#1d252c", "fill-opacity": 0.82, stroke: INK, "stroke-width": 2.4 }, R);
          el("path", { d: `M${X(-50)},-146 L${X(-38)},-146 L${X(-56)},-116 Z`, fill: "#fff", opacity: 0.2 }, R);
          pth(R, `M${X(-84)},-62 L${X(84)},-62 L${X(84)},-30 L${X(-84)},-30 Z`, shadeHex(col, 0.86), 0);
          pth(R, `M${X(-40)},-96 L${X(40)},-96 L${X(40)},-66 L${X(-40)},-66 Z`, "#2e3134", 2); el("path", { d: [-30, -20, -10, 0, 10, 20, 30].map((v) => `M${X(v)},-94 L${X(v)},-68`).join(" "), stroke: "#4a4f55", "stroke-width": 2 }, R);
          V.stHead = [-64, 64].map((hx) => ({ lamp: el("circle", { cx: X(hx), cy: -80, r: 9, fill: "#cfd3d6", stroke: INK, "stroke-width": 2 }, R), halo: el("circle", { cx: X(hx), cy: -80, r: 20, fill: "#fff6c8", opacity: 0 }, R) }));
          pth(R, `M${X(-92)},-42 L${X(92)},-42 L${X(92)},-24 L${X(-92)},-24 Z`, "#2e3134", 2);
          for (const sx of [-1, 1]) pth(R, `M${X(sx * 70 - 16)},-26 L${X(sx * 70 + 16)},-26 L${X(sx * 70 + 16)},12 Q${X(sx * 70 + 16)},22 ${X(sx * 70 + 8)},22 L${X(sx * 70 - 8)},22 Q${X(sx * 70 - 16)},22 ${X(sx * 70 - 16)},12 Z`, "#1f2124", 2);
          pth(R, `M${X(-96)},-138 L${X(-86)},-140 L${X(-86)},-118 L${X(-96)},-116 Z M${X(96)},-138 L${X(86)},-140 L${X(86)},-118 L${X(96)},-116 Z`, "#2e3134", 1.6); // mirrors
        } else {
          // lower skirt, rub strip, seams (box / cab / crew door / rear door), small gun-port windows, bolts, bumpers, step, tank, mirror
          pth(B, "M-214,-62 L214,-62 L214,-30 L-214,-30 Z", shadeHex(col, 0.86), 0);
          pth(B, "M-214,-66 L214,-66 L214,-60 L-214,-60 Z", "#5d646b", 1.4);
          el("path", { d: "M92,-170 L92,-34 M-176,-170 L-176,-34 M24,-164 L24,-40 M82,-164 L82,-40 M24,-164 L82,-164 M164,-158 L164,-34", fill: "none", stroke: dark, "stroke-width": 2 }, B);
          el("path", { d: "M-214,-130 L92,-130", fill: "none", stroke: dark, "stroke-width": 1.4, "stroke-dasharray": "0.1 10", "stroke-linecap": "round" }, B);
          pth(B, "M-130,-140 L-110,-140 L-110,-120 L-130,-120 Z M-30,-140 L-10,-140 L-10,-120 L-30,-120 Z M38,-146 L68,-146 L68,-124 L38,-124 Z", "#1d252c", 2);
          pth(B, "M-124,-112 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0 Z M-24,-112 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0 Z", "#8c9196", 1.2);
          pth(B, "M70,-100 L78,-100 L78,-86 L70,-86 Z M150,-100 L158,-100 L158,-86 L150,-86 Z", "#5d646b", 1.4);
          pth(B, "M-208,-150 L-202,-150 L-202,-138 L-208,-138 Z M-208,-60 L-202,-60 L-202,-48 L-208,-48 Z", "#8c9196", 1.2);
          pth(B, "M208,-46 L222,-46 L222,-24 L208,-24 Z M-222,-46 L-208,-46 L-208,-24 L-222,-24 Z", "#2e3134", 2);
          pth(B, "M200,-80 L214,-80 L214,-66 L200,-66 Z", "#2e3134", 1.6);
          pth(B, "M-216,-74 L-210,-74 L-210,-56 L-216,-56 Z", "#c8322a", 1.2);
          pth(B, "M-40,-30 L40,-30 L40,-16 L-40,-16 Z", "#8c9196", 1.8);
          pth(B, "M96,-24 L130,-24 L130,-18 L96,-18 Z", "#5d646b", 1.4);
          pth(B, "M186,-140 L198,-146 L200,-124 L188,-120 Z", "#2e3134", 1.6);
          el("path", { d: "M180,-148 L184,-148 L180,-112 Z", fill: "#ffffff", opacity: 0.25 }, B);
          const iw = el("circle", { cx: -134, cy: -25, r: 25, fill: "#141516", stroke: INK, "stroke-width": 2.2 }, null); B.insertBefore(iw, B.firstChild);
        }
        if (o.roof_gun === false) return;
        // ---- the emplacement. Layers: back (behind the gunner) / front (B, in front of him) depending on the view
        const ring = "#9aa1a7", rimC = "#c9cdd1", shF = sc0, shD = shadeHex(sc0, 0.72), shL = shadeHex(sc0, 1.18);
        if (VW !== "side") { V.back = el("g", {}, null); V.backIn = el("g", {}, V.back); }
        const BK = VW === "side" ? B : V.backIn;
        V.stEmp = el("g", {}, B); V.stEmpB = VW === "side" ? V.stEmp : el("g", {}, BK);
        V.stBeltI = el("path", { fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round", opacity: 0 }, B);
        V.stBelt = el("path", { fill: "none", stroke: "#c9962e", "stroke-width": 4.2, "stroke-dasharray": "2.2 1.2", "stroke-linecap": "butt", opacity: 0 }, B);
        if (VW === "side") {
          // raised ring (a short steel drum on the roof) + hatch rim + bolts
          pth(B, "M-100,-174 L4,-174 L4,-200 L-100,-200 Z", ring, 2.6);
          el("path", { d: "M-100,-184 L4,-184", stroke: shadeHex(ring, 0.8), "stroke-width": 1.8 }, B);
          for (let x = -92; x <= -4; x += 11) el("circle", { cx: x, cy: -192, r: 1.8, fill: "#5d646b" }, B);
          pth(B, "M-106,-200 L10,-200 L10,-206 L-106,-206 Z", rimC, 2.4);
          // the gun group (rotates with elevation) and the shield (turns with pan) — both shake with the recoil
          V.hgun = el("g", {}, V.stEmp); V.stG = stDrawGun(V.hgun);
          V.stShield = el("g", {}, V.stEmp);
          pth(V.stShield, "M0,-34 L-30,-30 L-30,26 L0,30 Z", shD, 2.6); // the near wing, angled back toward the gunner
          el("path", { d: "M-15,-32 L-15,28", stroke: shadeHex(sc0, 0.6), "stroke-width": 1.6 }, V.stShield);
          pth(V.stShield, "M-2,-40 Q8,-38 10,-30 L10,30 Q8,36 -2,36 Z", shF, 2.6); // the curved front plate (seen on its edge)
          el("path", { d: "M2,-36 L6,-32 L6,26", stroke: shL, "stroke-width": 2, fill: "none" }, V.stShield);
          for (const yy of [-24, -6, 16]) el("circle", { cx: -24, cy: yy, r: 1.8, fill: "#4a4f55" }, V.stShield);
          V.stShieldFace = el("path", { fill: shF, stroke: INK, "stroke-width": 2.6, opacity: 0 }, V.stShield);
          V.stShFlash = el("path", { d: "M0,-34 L-30,-30 L-30,26 L0,30 Z", fill: "#ffb347", opacity: 0 }, V.stShield);
          tube(B, "M-48,-206 L-14,-218", "#3a3f44", 5); // the carriage arm from the ring to the cradle
        } else if (VW === "rear") {
          pth(B, "M-62,-178 L62,-178 L62,-200 L-62,-200 Z", ring, 2.6); for (let x = -54; x <= 54; x += 12) el("circle", { cx: x, cy: -190, r: 1.8, fill: "#5d646b" }, B);
          pth(B, "M-68,-200 Q0,-212 68,-200 L68,-205 Q0,-218 -68,-205 Z", rimC, 2.4);
          // back layer: the barrel (runs away), the shield's inner face, the receiver, grips, ammo can + belt
          V.stRB = { barI: el("path", { fill: "none", stroke: INK, "stroke-width": 12, "stroke-linecap": "round" }, V.stEmpB), jI: el("path", { fill: "none", stroke: INK, "stroke-width": 17, "stroke-linecap": "butt" }, V.stEmpB), bar: el("path", { fill: "none", stroke: "#2a2d30", "stroke-width": 7.5, "stroke-linecap": "round" }, V.stEmpB), jk: el("path", { fill: "none", stroke: "#3a3e42", "stroke-width": 12.5, "stroke-linecap": "butt" }, V.stEmpB), jh: el("path", { fill: "none", stroke: "#121416", "stroke-width": 3, "stroke-dasharray": "2.5 3.5" }, V.stEmpB), brake: pth(V.stEmpB, "M0,0", "#18191b", 2) };
          V.stShield = el("g", {}, V.stEmpB);
          pth(V.stShield, "M-74,-206 L-46,-210 L-46,-260 L-74,-252 Z M74,-206 L46,-210 L46,-260 L74,-252 Z", shL, 2.6); // wings (angled toward the camera)
          pth(V.stShield, "M-46,-208 L46,-208 L46,-262 Q0,-274 -46,-262 Z", shD, 2.8); // the inner face
          pth(V.stShield, "M-11,-238 L11,-238 L11,-222 L-11,-222 Z", "#121416", 1.6); // the gun slot
          for (const xx of [-36, 36]) for (const yy of [-250, -218]) el("circle", { cx: xx, cy: yy, r: 2, fill: "#4a4f55" }, V.stShield);
          V.stShFlash = el("path", { d: "M-46,-208 L46,-208 L46,-262 Q0,-274 -46,-262 Z", fill: "#ffb347", opacity: 0 }, V.stShield);
          V.hgun = el("g", {}, V.stEmpB);
          pth(V.hgun, "M-17,-240 L17,-240 L17,-216 L-17,-216 Z", "#2a2d30", 2.2); pth(V.hgun, "M-12,-244 L12,-244 L12,-240 L-12,-240 Z", "#34383c", 1.6);
          pth(V.hgun, "M-17,-232 L-26,-226 M17,-232 L26,-226", "none", 4.2); el("circle", { cx: -27, cy: -225, r: 3.2, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.4 }, V.hgun); el("circle", { cx: 27, cy: -225, r: 3.2, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.4 }, V.hgun);
          pth(V.hgun, "M-52,-226 L-26,-226 L-26,-202 L-52,-202 Z", "#4b5236", 2.2); el("path", { d: "M-46,-226 L-46,-230 L-32,-230 L-32,-226", fill: "none", stroke: INK, "stroke-width": 2 }, V.hgun);
          el("path", { d: "M-26,-222 C-22,-232 -20,-238 -15,-238", fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round" }, V.hgun);
          V.stFeed = el("path", { d: "M-26,-222 C-22,-232 -20,-238 -15,-238", fill: "none", stroke: "#c9962e", "stroke-width": 4, "stroke-dasharray": "2.2 1.3" }, V.hgun);
        } else { // front / 3q: the back layer = nothing but the gunner's backdrop; the shield + gun in front of him
          const ox = VW === "3q" ? -14 : 0, X = (v) => v + ox;
          pth(B, `M${X(-62)},-178 L${X(62)},-178 L${X(62)},-200 L${X(-62)},-200 Z`, ring, 2.6); for (let x = -54; x <= 54; x += 12) el("circle", { cx: X(x), cy: -190, r: 1.8, fill: "#5d646b" }, B);
          pth(B, `M${X(-68)},-200 Q${X(0)},-212 ${X(68)},-200 L${X(68)},-205 Q${X(0)},-218 ${X(-68)},-205 Z`, rimC, 2.4);
          V.stShield = el("g", {}, V.stEmp);
          pth(V.stShield, `M${X(-74)},-208 L${X(-50)},-210 L${X(-50)},-260 L${X(-74)},-250 Z M${X(74)},-208 L${X(50)},-210 L${X(50)},-260 L${X(74)},-250 Z`, shD, 2.6); // wings (angled away)
          pth(V.stShield, `M${X(-50)},-208 L${X(50)},-208 L${X(50)},-262 L${X(22)},-262 L${X(16)},-236 L${X(-16)},-236 L${X(-22)},-262 L${X(-50)},-262 Z`, shF, 2.8); // the face, a notch to look over
          el("path", { d: `M${X(-44)},-254 L${X(-20)},-254 M${X(20)},-254 L${X(44)},-254`, stroke: shL, "stroke-width": 2.4 }, V.stShield);
          for (const xx of [-38, 38]) for (const yy of [-248, -218]) el("circle", { cx: X(xx), cy: yy, r: 2, fill: "#4a4f55" }, V.stShield);
          el("circle", { cx: X(0), cy: -221, r: 9, fill: "#121416", stroke: INK, "stroke-width": 2 }, V.stShield); // the gun port
          V.stShFlash = el("path", { d: `M${X(-50)},-208 L${X(50)},-208 L${X(50)},-262 L${X(-50)},-262 Z`, fill: "#ffb347", opacity: 0 }, V.stShield);
          V.hgun = el("g", {}, V.stEmp);
          V.stFB = { barI: el("path", { fill: "none", stroke: INK, "stroke-width": 15, "stroke-linecap": "round" }, V.hgun), jacket: el("path", { fill: "none", stroke: "#3a3e42", "stroke-width": 11, "stroke-linecap": "round" }, V.hgun),
            bar: el("path", { fill: "none", stroke: "#26292c", "stroke-width": 6, "stroke-linecap": "round" }, V.hgun), ringJ: el("circle", { r: 8, fill: "#3a3e42", stroke: INK, "stroke-width": 2.2 }, V.hgun),
            holes: el("path", { fill: "#121416" }, V.hgun), brake: el("circle", { r: 6, fill: "#18191b", stroke: INK, "stroke-width": 2 }, V.hgun), bore: el("circle", { r: 2.4, fill: "#000" }, V.hgun) };
        }
        V.stPuff = el("circle", { r: 1, fill: "#d9d4c8", opacity: 0 }, B);
        // the tarp: a lumpy grey sheet over the gun + shield, rope ties, folds
        if (o.tarp) {
          V.stTarp = el("g", {}, B);
          const TD = VW === "side" ? "M-110,-204 C-114,-230 -84,-276 -30,-282 C30,-288 104,-262 112,-236 C118,-220 112,-208 102,-204 Z" : "M-80,-204 C-84,-236 -56,-282 0,-284 C56,-282 84,-236 80,-204 Z";
          pth(V.stTarp, TD, "#7d8186", 2.6);
          el("path", { d: VW === "side" ? "M-60,-272 C-50,-250 -52,-226 -58,-206 M10,-282 C16,-256 14,-230 8,-206 M64,-262 C72,-244 74,-224 70,-206" : "M-36,-270 C-26,-250 -28,-226 -32,-206 M26,-272 C32,-250 34,-228 30,-206", fill: "none", stroke: "#9da1a5", "stroke-width": 2.6, "stroke-linecap": "round" }, V.stTarp);
          el("path", { d: VW === "side" ? "M-110,-222 L114,-228 M-84,-204 L-30,-280 M48,-204 L74,-262" : "M-80,-226 L80,-226 M-50,-204 L-56,-262", fill: "none", stroke: "#3b3125", "stroke-width": 2.4, "stroke-linecap": "round" }, V.stTarp);
          el("path", { d: VW === "side" ? "M-110,-222 l-8,22 M114,-228 l8,26" : "M-80,-226 l-8,26 M80,-226 l8,26", fill: "none", stroke: "#3b3125", "stroke-width": 2, "stroke-linecap": "round" }, V.stTarp);
        }
        // world space: the heavier muzzle smoke of the emplacement
        V.stFx = el("g", {}, null); V.g.parentNode.appendChild(V.stFx);
        const sg = puffGrad(el("defs", {}, V.stFx), "#d6d0c4", uid("sts"));
        V.stSm = Array.from({ length: 10 }, () => el("circle", { r: 1, fill: sg, opacity: 0 }, V.stFx));
        V.stMz = el("circle", { r: 1, fill: "#ffd77a", opacity: 0 }, V.stFx);
      },
      draw(V, o, t, k) {
        stTrim(o);
        const VW = V.stV;
        if (V.stHideWheels) { V.wheels.forEach((wh) => wh.w.setAttribute("opacity", 0)); V.light.setAttribute("opacity", 0); V.glow.setAttribute("opacity", 0); V.haz.forEach((H) => { H.lamp.setAttribute("opacity", 0); H.halo.setAttribute("opacity", 0); }); }
        const lit = inRanges(o.lights, t) || inRanges(o.run, t);
        if (V.stTail) V.stTail.forEach((L) => { L.lamp.setAttribute("fill", lit ? "#ff4a3a" : "#7a1f1a"); L.halo.setAttribute("opacity", lit ? 0.3 : 0); });
        if (V.stHead) V.stHead.forEach((L) => { L.lamp.setAttribute("fill", inRanges(o.lights, t) ? "#fff6c8" : "#cfd3d6"); L.halo.setAttribute("opacity", inRanges(o.lights, t) ? 0.3 : 0); });
        if (V.back) { V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0); V.backIn.setAttribute("transform", `translate(0,${fx1(k.vib)})`); }
        if (!V.hgun) return;
        const elev = kv(o.gun, t, -4), pan = stPan(o, t), kick = stKick(o, t), gl = clamp(kv(o.glow, t, 0), 0, 1), [jx, jy] = stJit(o, t);
        const shots = stShots(o); let last = -1; for (const ts of shots) { if (ts <= t) last = ts; else break; }
        const fa = last >= 0 ? t - last : 9, flashK = fa < 0.06 ? 1 - fa / 0.06 : 0;
        const jit = `translate(${fx1(jx)},${fx1(jy)})`;
        V.stEmp.setAttribute("transform", jit); if (V.stEmpB !== V.stEmp) V.stEmpB.setAttribute("transform", jit);
        V.stShFlash.setAttribute("opacity", fx3(0.4 * flashK));
        const G = stGunAt(o, t, CUR), [x, y] = tractorAt(o, t), s = o.s || scaleAt(CUR.plate, y, M13() ? x : undefined), f = o.face || 1, loc = (p) => [(p[0] - x) / (f * s) - jx, (p[1] - y) / s - jy];
        if (VW === "side") {
          const c = Math.max(0.15, Math.cos(pan * D2R)), sn = Math.abs(Math.sin(pan * D2R));
          V.hgun.setAttribute("transform", `translate(${fx1(ST_GUN.pivot[0] + kick)},${ST_GUN.pivot[1]}) rotate(${fx1(elev)}) scale(${fx3(c)},1)`);
          V.stShield.setAttribute("transform", `translate(${ST_GUN.pivot[0] + 6},${ST_GUN.pivot[1]}) scale(${fx3(Math.max(0.35, c))},1)`);
          V.stShieldFace.setAttribute("d", sn > 0.05 ? `M-2,-40 L${fx1(-2 - 120 * sn * 0)},-40 L${fx1(8 + 60 * sn)},-38 L${fx1(8 + 60 * sn)},34 L-2,36 Z` : "M0,0"); V.stShieldFace.setAttribute("opacity", sn > 0.05 ? 1 : 0);
          V.stG.glow.setAttribute("opacity", fx3(0.55 * gl)); V.stG.barrel.setAttribute("stroke", gl > 0.05 ? "#b8542a" : "#26292c");
          V.stG.belt.setAttribute("stroke-dashoffset", fx1(-(stFired(o, t) * 2.9) % 29));
        } else if (VW === "rear") {
          const sp = Math.sin(pan * D2R), cp = Math.cos(pan * D2R);
          V.stShield.setAttribute("transform", `translate(${fx1(sp * 18)},0) scale(${fx3(Math.max(0.3, Math.abs(cp)))},1)`);
          V.hgun.setAttribute("transform", `translate(${fx1(sp * 10 + kick * 0.15)},${fx1(-kick * 0.3)})`);
          const b = loc(G.base), m = loc(G.p), d = `M${pa(b)} L${pa(m)}`, je = [lerp(b[0], m[0], 0.5), lerp(b[1], m[1], 0.5)], dj = `M${pa(b)} L${pa(je)}`; V.stRB.bar.setAttribute("d", d); V.stRB.barI.setAttribute("d", d); V.stRB.jI.setAttribute("d", dj); V.stRB.jk.setAttribute("d", dj); V.stRB.jh.setAttribute("d", dj);
          V.stRB.brake.setAttribute("d", `M${fx1(m[0] - 6)},${fx1(m[1] - 4)} L${fx1(m[0] + 6)},${fx1(m[1] - 4)} L${fx1(m[0] + 6)},${fx1(m[1] + 4)} L${fx1(m[0] - 6)},${fx1(m[1] + 4)} Z`);
          V.stFeed.setAttribute("stroke-dashoffset", fx1(-(stFired(o, t) * 2.9) % 29));
        } else {
          const b = loc(G.base), m = loc(G.p), at = G.at, L = Math.hypot(m[0] - b[0], m[1] - b[1]);
          const jEnd = [lerp(b[0], m[0], 0.45), lerp(b[1], m[1], 0.45)];
          V.stFB.barI.setAttribute("d", L > 2 ? `M${pa(b)} L${pa(m)}` : "M0,0"); V.stFB.jacket.setAttribute("d", L > 2 ? `M${pa(b)} L${pa(jEnd)}` : "M0,0"); V.stFB.bar.setAttribute("d", L > 2 ? `M${pa(jEnd)} L${pa(m)}` : "M0,0");
          V.stFB.ringJ.setAttribute("cx", fx1(b[0])); V.stFB.ringJ.setAttribute("cy", fx1(b[1])); V.stFB.ringJ.setAttribute("r", fx1(8 + 3 * at));
          let hd = ""; for (let i = 0; i < 6; i++) { const an = i * 1.047 + 0.3, rr = (5 + 2 * at) ; hd += circ(b[0] + Math.cos(an) * rr, b[1] + Math.sin(an) * rr, 1.3); } V.stFB.holes.setAttribute("d", at > 0.4 ? hd : "M0,0");
          V.stFB.brake.setAttribute("cx", fx1(m[0])); V.stFB.brake.setAttribute("cy", fx1(m[1])); V.stFB.brake.setAttribute("r", fx1(5 + 3 * at));
          V.stFB.bore.setAttribute("cx", fx1(m[0])); V.stFB.bore.setAttribute("cy", fx1(m[1])); V.stFB.bore.setAttribute("opacity", at > 0.5 ? 1 : 0);
        }
        // the tarp: on until tarp_off, then it lifts at the front, slides back and falls off the side in ~1.1 s
        if (V.stTarp) {
          const a = o.tarp_off != null ? t - o.tarp_off : -1;
          if (a < 0) { V.stTarp.setAttribute("transform", ""); V.stTarp.setAttribute("opacity", 1); }
          else if (a < 1.1) { const u = clamp(a / 1.1, 0, 1), lift = smooth(clamp(u / 0.35, 0, 1)), slide = smooth(clamp((u - 0.2) / 0.6, 0, 1)), fall = clamp((u - 0.6) / 0.4, 0, 1), piv = VW === "side" ? [-110, -204] : [-80, -204];
            V.stTarp.setAttribute("transform", `translate(${fx1((VW === "side" ? -150 : -100) * slide)},${fx1(150 * fall * fall)}) rotate(${fx1(-24 * lift + 60 * fall)},${piv[0]},${piv[1]})`); V.stTarp.setAttribute("opacity", fx3(1 - fall)); }
          else V.stTarp.setAttribute("opacity", 0);
        }
        // the belt laid along the roof (side view): rounds left = belt − fired, its free end creeps toward the gun
        const fired = stFired(o, t), left = o.belt != null ? Math.max(0, o.belt - fired) : null, covered = o.tarp && (o.tarp_off == null || t < o.tarp_off + 0.5);
        if (VW === "side" && o.belt != null && !covered && left > 0) {
          const L = 150 * left / Math.max(1, o.belt), x0 = ST_GUN.pivot[0] - 22, d = `M${fx1(x0)},-196 Q${fx1(x0 - 8)},-181 ${fx1(x0 - 26)},-178 L${fx1(x0 - 26 - L)},-178`;
          V.stBelt.setAttribute("d", d); V.stBeltI.setAttribute("d", d); V.stBelt.setAttribute("opacity", 1); V.stBeltI.setAttribute("opacity", 0.9); V.stBelt.setAttribute("stroke-dashoffset", fx1(-(fired * 3.4) % 34));
        } else { V.stBelt.setAttribute("opacity", 0); V.stBeltI.setAttribute("opacity", 0); }
        // the dry clack: a small grey puff at the receiver, no flash
        const da = o.dry != null ? t - o.dry : -1;
        if (da >= 0 && da < 0.6) { const q = loc(G.eject); V.stPuff.setAttribute("cx", fx1(q[0] - 6 * da)); V.stPuff.setAttribute("cy", fx1(q[1] - 16 - 20 * da)); V.stPuff.setAttribute("r", fx1(3 + 12 * da)); V.stPuff.setAttribute("opacity", fx3(0.75 * (1 - da / 0.6))); }
        else V.stPuff.setAttribute("opacity", 0);
        // world space: a hot glow round the muzzle on each round + a heavier smoke cloud rolling off the gun
        V.stFx.setAttribute("opacity", k.on ? 1 : 0);
        V.stMz.setAttribute("cx", fx1(G.p[0])); V.stMz.setAttribute("cy", fx1(G.p[1])); V.stMz.setAttribute("r", fx1(s * (34 + 10 * flashK))); V.stMz.setAttribute("opacity", fx3(0.4 * flashK));
        const recent = shots.filter((ts) => ts <= t && t - ts < 1.8).slice(-V.stSm.length);
        V.stSm.forEach((c, i) => {
          const ts = recent[recent.length - 1 - i]; if (ts == null) { c.setAttribute("opacity", 0); return; }
          const a = t - ts, u = a / 1.8, M = stGunAt(o, ts, CUR).p, h = (hash("sm" + Math.round(ts * 1000)) % 100) / 100;
          c.setAttribute("cx", fx1(M[0] + (h - 0.5) * 40 * s + 30 * s * u)); c.setAttribute("cy", fx1(M[1] - 60 * s * u)); c.setAttribute("r", fx1(s * (6 + 30 * Math.sqrt(u))));
          c.setAttribute("opacity", fx3(0.5 * (1 - u)));
        });
      },
    };
    // ================================================================ 3. barricade — desks and chairs jammed on a stair landing
    // { type: "barricade", x, y (the foot of the stack on the landing, at the top of the flight), line?: [[x, y], …] (the flight it
    //   falls down — any order, top = the end with the smaller y; or ground: "<plates_meta grounds id>" with a `line`), steps? (from
    //   the ground entry, else 12), dir? (±1: which way the flight goes down; default from the line), s? (figure px/unit; default the
    //   plate scale at y), size? (1 = ≈ 2 m tall, 4 m wide), seed?, color? (desk tops, #cfc6b4), gap?: { at, dur? (0.9), to: [x, y]
    //   (where the lifted desk is put down), rot? (deg) }, hands?: { n? (3), at?, until? } (grey-green arms reaching through the gaps
    //   from the flight side, grabbing), topple?: t (it slides off the landing and tumbles down the flight, piece by piece, bouncing on
    //   the treads, spinning, and comes to rest in a heap at the bottom with a dust cloud), pile?: [x, y] (where the heap ends; default
    //   the bottom of the line + a run-out), dust?: false, z? } — sorted with the actors at its foot y (`layer: "back"` = under them).
    //   Pair the topple with `fx.shake` (≈ 1.2 s, a car-wreck crash) and a crash SFX.
    const BAR_T = [ // the stack (figure units ×1.8, x along the landing away from the flight = −dir, y up = −): kind, dx, dy (centre), rot
      ["desk_side", 34, -70, 90], ["desk", -46, -38, 0], ["desk", -46, -114, 180], ["cabinet", 108, -50, 0], ["chair", -60, -180, -80],
      ["chair", 106, -148, 18], ["desk", 40, -178, -8], ["chair", -130, -48, 12]];
    const BAR_SZ = { desk: [140, 76], desk_side: [76, 140], chair: [56, 96], cabinet: [46, 100] };
    function barPiece(g, kind, col) { // drawn centred on (0, 0), side-on, upright (desk_side = a desk turned on its end)
      const G = el("g", {}, g), steel = "#5d646b", P = (d, f, w) => pth(G, d, f, w ?? 2.6);
      if (kind === "desk" || kind === "desk_side") {
        const D = el("g", { transform: kind === "desk_side" ? "rotate(-90)" : "" }, G), Q = (d, f, w) => pth(D, d, f, w ?? 2.6);
        Q("M-60,-31 L-54,-31 L-54,38 L-60,38 Z", steel); // the leg panel
        Q("M18,-31 L66,-31 L66,38 L18,38 Z", shadeHex(col, 0.82)); // the drawer pedestal
        el("path", { d: "M22,-8 L62,-8 M22,15 L62,15", stroke: INK, "stroke-width": 1.8 }, D);
        Q("M36,-22 L48,-22 M36,1 L48,1 M36,24 L48,24", "none", 2.4);
        Q("M-54,-24 L18,-24 L18,-6 L-54,-6 Z", shadeHex(col, 0.7), 1.8); // modesty panel
        Q("M-70,-38 L70,-38 Q72,-38 72,-35 L72,-31 L-72,-31 L-72,-35 Q-72,-38 -70,-38 Z", col, 2.6); // the top
      } else if (kind === "chair") {
        P("M-24,-48 Q-24,-52 -20,-52 L-14,-52 Q-10,-52 -10,-48 L-12,-8 L-22,-8 Z", "#2b2e31");
        P("M-24,-8 L22,-8 Q26,-8 26,-4 L26,0 L-24,0 Z", "#2b2e31");
        P("M-3,0 L3,0 L3,30 L-3,30 Z", "#8c9196", 1.8);
        P("M-28,32 L28,32", "none", 4); P("M-26,32 L-24,38 M26,32 L24,38", "none", 3);
        el("circle", { cx: -23, cy: 41, r: 4, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.6 }, G); el("circle", { cx: 23, cy: 41, r: 4, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.6 }, G);
        P("M14,-14 L22,-14 L22,-10 L14,-10 Z M16,-14 L16,-24 L24,-24", "#2b2e31", 2);
      } else {
        P("M-23,-50 L23,-50 L23,50 L-23,50 Z", "#a9b0b5", 2.6);
        el("path", { d: "M-19,-18 L19,-18 M-19,16 L19,16", stroke: INK, "stroke-width": 1.8 }, G);
        P("M-8,-36 L8,-36 M-8,-2 L8,-2 M-8,32 L8,32", "none", 2.6);
      }
      return G;
    }
    function barGeo(o, S) {
      const s0 = o.s || scaleAt(S.plate, o.y, o.x), k = s0 * (o.size ?? 1) * 0.55; // the pieces are drawn at 1.8× (a desk 140 × 76 = 1.4 × 0.75 m)
      let line = o.line, steps = o.steps;
      if (!line && o.ground) { const G = (S.shot.stage.grounds || plateMeta(S.plate).grounds || []).find((q) => q.id === o.ground); if (G && G.line) { line = G.line; steps = steps ?? G.steps; } }
      line = line ? line.slice() : [[o.x, o.y], [o.x - 600, o.y + 400]];
      if (line[0][1] > line[line.length - 1][1]) line.reverse(); // top first
      const segs = []; let L = 0; for (let i = 1; i < line.length; i++) { const l = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); segs.push([L, l, line[i - 1], line[i]]); L += l; }
      const at = (d) => { d = clamp(d, 0, L); for (const [l0, l, a, b] of segs) if (d <= l0 + l || l0 + l >= L) { const u = l ? (d - l0) / l : 0; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; } return line[line.length - 1]; };
      const dir = o.dir ?? (Math.sign(line[line.length - 1][0] - line[0][0]) || 1);
      return { k, line, L, at, dir, steps: steps ?? 12, bot: line[line.length - 1], top: line[0] };
    }
    // one piece now: { x, y, rot } (stage px / deg) — the stack pose, the lift-out, the topple: slide off, tumble down, rest
    function barPose(o, G, P, i, t) {
      const rest = [o.x - G.dir * P.dx * G.k, o.y + P.dy * G.k, P.rot * -G.dir];
      const gp = o.gap, isGap = gp && i === (gp.piece ?? 0);
      let base = rest;
      if (gp && !isGap && (i === 5 || i === 6) && t >= gp.at + (gp.dur ?? 0.9) * 0.5) { const e = smooth(clamp((t - gp.at - (gp.dur ?? 0.9) * 0.5) / 0.6, 0, 1)); rest[1] += 14 * G.k * e; rest[2] += G.dir * -9 * e; } // the pieces above sag into the gap
      if (isGap && t >= gp.at) { const u = smooth(clamp((t - gp.at) / (gp.dur ?? 0.9), 0, 1)), hh = BAR_SZ[P.kind][Math.abs(Math.round((gp.rot ?? 0) / 90)) % 2 ? 0 : 1] / 2, to = gp.to ? [gp.to[0], gp.to[1] - hh * G.k] : [rest[0] - G.dir * 160 * G.k, o.y - hh * G.k]; base = [lerp(rest[0], to[0], u), lerp(rest[1], to[1], u) - Math.sin(u * Math.PI) * 40 * G.k, lerp(rest[2], gp.rot ?? 0, u)]; return { x: base[0], y: base[1], rot: base[2] }; }
      if (o.topple == null || t < o.topple + P.del) {
        // creaking: the stack shudders a little in the half second before it goes
        const pre = o.topple != null ? t - (o.topple - 0.5) : -1, sh = pre > 0 && t < o.topple + P.del ? Math.sin(t * 40 + i) * 0.8 * Math.min(1, pre * 2) : 0;
        return { x: rest[0] + sh, y: rest[1], rot: rest[2] + sh * 0.6 };
      }
      const tau = t - o.topple - P.del, tipT = 0.32, r = P.r * G.k;
      const tip = (u) => { const e = u * u; return { x: rest[0] + G.dir * e * (Math.abs(rest[0] - G.top[0]) + r * 0.3), y: rest[1] + e * e * r * 0.4, rot: rest[2] + G.dir * 35 * e }; };
      if (tau < tipT) return tip(tau / tipT);
      // down the flight: distance under gravity along the slope, hops on the treads, spinning (blended in from the tip over 0.3 s)
      const b = tau - tipT, acc = 900 * G.k / 1.3 * (0.7 + 0.5 * P.h), v0 = 120 * G.k, d = v0 * b + 0.5 * acc * b * b, T0 = tip(1), kb = smooth(clamp(b / 0.3, 0, 1));
      if (d < G.L) {
        const p = G.at(d), stepLen = G.L / G.steps * (1.6 + P.h), hop = (14 + 22 * P.h) * G.k * Math.abs(Math.sin((Math.PI * d) / stepLen)) * (0.6 + 0.4 * Math.min(1, d / (G.L * 0.3)));
        return { x: lerp(T0.x, p[0], kb), y: lerp(T0.y, p[1] - r * 0.55 - hop, kb), rot: rest[2] + G.dir * (35 + P.spin * b) };
      }
      // the run-out on the bottom landing: it skids, slows and settles flat-ish
      const tL = (-v0 + Math.sqrt(v0 * v0 + 2 * acc * G.L)) / acc, bb = b - tL, u = clamp(bb / 0.9, 0, 1), e = 1 - (1 - u) * (1 - u);
      const endRot = rest[2] + G.dir * (35 + P.spin * tL), fin = Math.round(endRot / 90) * 90 + P.lie;
      const bx = (o.pile ? o.pile[0] : G.bot[0] + G.dir * P.run * G.k) + G.dir * P.dx2 * G.k, by = o.pile ? o.pile[1] : G.bot[1];
      return { x: lerp(G.bot[0], bx, e), y: lerp(G.bot[1] - r * 0.55, by - P.lieH * G.k - P.stack * G.k, e) - (u < 0.3 ? Math.sin(u / 0.3 * Math.PI) * 10 * G.k : 0), rot: lerp(endRot, fin, e) };
    }
    OBJ.barricade = {
      make: (g, o, id) => {
        const E = { G: el("g", {}, g), pcs: [] }, r = rng(hash("bar" + (o.seed ?? 1) + (o.id || ""))), col = o.color || "#cfc6b4";
        const defs = el("defs", {}, E.G), dg = puffGrad(defs, "#8f887e", uid("bd"));
        E.arms = el("g", {}, E.G);
        E.armP = Array.from({ length: (o.hands && o.hands.n) || 3 }, () => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.arms), sk: el("path", { fill: "none", stroke: "#9fb08e", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.arms), ph: r() * 6.28, h: r(), side: r() }));
        BAR_T.forEach(([kind, dx, dy, rot], i) => {
          const P = { kind, dx: dx + (r() - 0.5) * 8, dy: dy + (r() - 0.5) * 4, rot: rot + (r() - 0.5) * 6, r: Math.hypot(...BAR_SZ[kind]) / 2, h: r(), spin: (r() < 0.5 ? -1 : 1) * (200 + r() * 420), run: 40 + r() * 220, dx2: (r() - 0.5) * 90, lie: (r() - 0.5) * 20, lieH: 20 + r() * 10, stack: i > 4 ? 30 + r() * 30 : 0, del: 0 };
          P.del = [0.18, 0.32, 0.08, 0.42, 0.0, 0.05, 0.02, 0.55][i] + r() * 0.06; // the top and the near-edge pieces go first
          P.g = barPiece(E.G, kind, col); E.pcs.push(P);
        });
        E.dust = Array.from({ length: 22 }, (_, i) => ({ e: el("circle", { r: 1, fill: dg, opacity: 0 }, E.G), k: i / 16, ph: r(), dx: r() - 0.5 }));
        return E;
      },
      draw: (E, o, t, on, S) => {
        if (o.layer !== "back") adopt(E, o, S);
        o._z = o.z ?? o.y;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = barGeo(o, S);
        E.pcs.forEach((P, i) => { const q = barPose(o, G, P, i, t); P.g.setAttribute("transform", `translate(${fx1(q.x)},${fx1(q.y)}) rotate(${fx1(q.rot)}) scale(${fx3(G.k)})`); });
        // the dead's arms through the gaps: from the flight side, reaching over the landing, clawing
        const H = o.hands, hOn = H && t >= (H.at ?? 0) && (H.until == null || t < H.until) && (o.topple == null || t < o.topple);
        E.armP.forEach((A, i) => {
          if (!hOn) { A.ink.setAttribute("opacity", 0); A.sk.setAttribute("opacity", 0); return; }
          const a = t - (H.at ?? 0), ext = smooth(clamp(a / 0.5 - i * 0.3, 0, 1)), k = G.k, y0 = o.y - (40 + 120 * ((i * 0.37 + A.h * 0.4) % 1)) * k;
          const x0 = o.x + G.dir * 30 * k, reach = (150 + 40 * A.side) * ext, w = Math.sin(t * 5 + A.ph) * 10, w2 = Math.sin(t * 7.3 + A.ph * 2) * 8;
          const el2 = [x0 - G.dir * reach * 0.55 * k, y0 + w * 0.3 * k], wr = [x0 - G.dir * reach * k, y0 + (w - 6) * k];
          const fing = [0, 1, 2].map((j) => { const an = (-30 + j * 30 + w2) * D2R; return `M${pa(wr)} l${fx1(-G.dir * Math.cos(an) * 14 * k)},${fx1(Math.sin(an) * 14 * k)}`; }).join(" ");
          const d = `M${fx1(x0)},${fx1(y0)} L${pa(el2)} L${pa(wr)} ${fing}`;
          A.ink.setAttribute("d", d); A.sk.setAttribute("d", d); A.ink.setAttribute("stroke-width", fx1(8 * k)); A.sk.setAttribute("stroke-width", fx1(4.4 * k)); A.ink.setAttribute("opacity", ext > 0 ? 1 : 0); A.sk.setAttribute("opacity", ext > 0 ? 1 : 0);
        });
        // dust: a cloud rolling down the flight behind the pieces and billowing up at the bottom
        E.dust.forEach((P) => {
          if (o.dust === false || o.topple == null || t < o.topple + 0.2) { P.e.setAttribute("opacity", 0); return; }
          const a = t - o.topple - 0.25 - P.k * 1.1; if (a < 0 || a > 3.2) { P.e.setAttribute("opacity", 0); return; }
          const u = clamp(a / 1.2, 0, 1), p = G.at(G.L * clamp(P.k * 1.15, 0, 1)), rr = (26 + 70 * Math.sqrt(a / 3.2)) * G.k * 1.8;
          P.e.setAttribute("cx", fx1(p[0] + P.dx * 90 * G.k)); P.e.setAttribute("cy", fx1(p[1] - rr * 0.35 - u * 40 * G.k)); P.e.setAttribute("r", fx1(rr)); P.e.setAttribute("opacity", fx3(0.5 * Math.min(1, a / 0.2) * (1 - a / 3.2)));
        });
      },
    };

    // ================================================================ 4. nvg_view — the night-vision POV over the whole picture
    // { type: "nvg_view", at? (the goggles come down: the view opens out of black with a green flare), until?, strength? (0..1, 1),
    //   ramp? (s, 0.22), tubes?: 2 (two overlapping tube circles) | 1, r? (tube radius px, 560), gap? (px between the tube centres,
    //   600), grain? (0..1, 0.55), bloom?: true (bright spots bloom: lamps, muzzle flashes), tint? (#7dff8a), flicker? (0.04),
    //   flip?: false (no flare at `at`) } — a filter on the camera (plate + figures + effects all turn green monochrome, brighter, a
    //   little contrast, a soft bloom) + a frame-fixed overlay: black round tube vignette with a soft edge and a faint bright rim,
    //   moving grain, a slow brightness flicker. Cut to it on the line ("the kitchen turns green"); `until` = the goggles go up.
    OBJ.nvg_view = {
      make: (g, o, id) => {
        const S = o._stage, host = S && S.cam && S.cam.parentNode, E = { S, id: uid("nv") };
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const defs = el("defs", {}, svg), R = o.r ?? 560, gp = o.gap ?? 600, two = (o.tubes ?? 2) === 2;
        E.cs = two ? [[960 - gp / 2, 540], [960 + gp / 2, 540]] : [[960, 540]]; E.R = two ? R : (o.r ?? 640);
        // vignette: black everywhere except the tube circles (blurred mask → a soft union edge)
        const mf = el("filter", { id: E.id + "mb", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: 26 }, mf);
        const mask = el("mask", { id: E.id + "m", maskUnits: "userSpaceOnUse", x: -50, y: -50, width: 2020, height: 1180 }, defs);
        el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#fff" }, mask);
        const mg = el("g", { filter: `url(#${E.id}mb)` }, mask);
        E.holes = E.cs.map(([cx, cy]) => el("circle", { cx, cy, r: E.R, fill: "#000" }, mg));
        E.vig = el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#020403", mask: `url(#${E.id}m)` }, svg);
        // the inner edge: a darker falloff toward the rim (a wider-blurred copy of the mask) + a faint bright rim along the union outline
        const mf2 = el("filter", { id: E.id + "mb2", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: 90 }, mf2);
        const mask2 = el("mask", { id: E.id + "m2", maskUnits: "userSpaceOnUse", x: -50, y: -50, width: 2020, height: 1180 }, defs);
        el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#fff" }, mask2);
        const mg2 = el("g", { filter: `url(#${E.id}mb2)` }, mask2);
        E.holes2 = E.cs.map(([cx, cy]) => el("circle", { cx, cy, r: E.R * 0.86, fill: "#000" }, mg2));
        E.fall = el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#000", opacity: 0.55, mask: `url(#${E.id}m2)` }, svg);
        E.rim = el("path", { fill: "none", stroke: o.tint || "#7dff8a", "stroke-width": 3, opacity: 0.16 }, svg);
        // grain: moving speckle (turbulence re-seeded every frame), green-white
        const gf = el("filter", { id: E.id + "gr", x: 0, y: 0, width: "100%", height: "100%" }, defs);
        E.turb = el("feTurbulence", { type: "fractalNoise", baseFrequency: 0.9, numOctaves: 1, seed: 1, result: "n" }, gf);
        el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0.75  0 0 0 0 1  0 0 0 0 0.78  0 0 0 2.6 -1.35" }, gf);
        E.grain = el("rect", { x: 0, y: 0, width: 1920, height: 1080, filter: `url(#${E.id}gr)`, opacity: 0 }, svg);
        E.flare = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#d8ffdc", opacity: 0 }, svg);
        // bloom for the camera: highlights blurred and added back (used through CSS filter url())
        const bf = el("filter", { id: E.id + "bl", x: 0, y: 0, width: "100%", height: "100%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { in: "SourceGraphic", type: "matrix", values: "0.3 0.59 0.11 0 -0.55  0.3 0.59 0.11 0 -0.55  0.3 0.59 0.11 0 -0.55  0 0 0 1 0", result: "hi" }, bf);
        el("feGaussianBlur", { in: "hi", stdDeviation: 9, result: "bl" }, bf);
        el("feComposite", { in: "SourceGraphic", in2: "bl", operator: "arithmetic", k1: 0, k2: 1, k3: 1.4, k4: 0 }, bf);
        E.svg = svg; E.f0 = null;
        return E;
      },
      draw: (E, o, t, on, S) => {
        const cam = E.S && E.S.cam;
        if (E.f0 == null) { try { E.f0 = (cam && cam.style && cam.style.filter) || ""; } catch (e) { E.f0 = ""; } }
        const a = o.at ?? 0, ramp = o.ramp ?? 0.22, out = o.until != null ? clamp((o.until - t) / 0.18, 0, 1) : 1;
        const k = on ? (o.strength ?? 1) * smooth(clamp((t - a) / ramp, 0, 1)) * out : 0;
        const fl = 1 + (o.flicker ?? 0.04) * (Math.sin(t * 13.7) * 0.6 + Math.sin(t * 31.3) * 0.4);
        try {
          if (cam && cam.style) cam.style.filter = k > 0.001 ? `${E.f0} ${o.bloom === false ? "" : `url(#${E.id}bl)`} grayscale(${fx3(k)}) sepia(${fx3(k)}) hue-rotate(${fx1(62 * k)}deg) saturate(${fx3(1 + 3.4 * k)}) brightness(${fx3((1 + 0.32 * k) * (k > 0 ? fl : 1))}) contrast(${fx3(1 + 0.18 * k)})`.trim() : E.f0;
          E.svg.style.opacity = k > 0.001 ? "1" : "0";
        } catch (e) { /* validator DOM */ }
        E.svg.setAttribute("opacity", k > 0.001 ? 1 : 0);
        if (k <= 0.001) return;
        // the goggles come down: the tube circles open out of black (0.18 s) with a green-white flare
        const fa = t - a, open = o.flip === false ? 1 : smooth(clamp(fa / 0.18, 0, 1));
        const Rn = E.R * (0.15 + 0.85 * open);
        E.holes.forEach((h) => h.setAttribute("r", fx1(Rn))); E.holes2.forEach((h) => h.setAttribute("r", fx1(Rn * 0.86)));
        if (E.cs.length === 2) { // the union outline of the two tubes: the outer arcs only
          const [[x1, y1], [x2]] = E.cs, hx = (x2 - x1) / 2, hh = Rn > hx ? Math.sqrt(Rn * Rn - hx * hx) : 0, xm = (x1 + x2) / 2;
          E.rim.setAttribute("d", hh > 0 ? `M${fx1(xm)},${fx1(y1 - hh)} A${fx1(Rn)},${fx1(Rn)} 0 1,0 ${fx1(xm)},${fx1(y1 + hh)} A${fx1(Rn)},${fx1(Rn)} 0 1,0 ${fx1(xm)},${fx1(y1 - hh)} Z` : circ(x1, y1, Rn) + circ(x2, y1, Rn));
        } else E.rim.setAttribute("d", circ(E.cs[0][0], E.cs[0][1], Math.max(1, Rn - 4)));
        E.vig.setAttribute("opacity", fx3(Math.min(1, k * 1.1)));
        E.flare.setAttribute("opacity", o.flip === false ? 0 : fx3(0.55 * clamp(1 - (fa - 0.08) / 0.3, 0, 1) * (fa >= 0 ? 1 : 0)));
        E.turb.setAttribute("seed", String(1 + (Math.floor(t * 24) % 97)));
        E.grain.setAttribute("opacity", fx3(k * (o.grain ?? 0.55) * 0.55));
      },
    };

    // ================================================================ 5. tablet_ui + the "cams" app (a grid of night traffic cameras)
    // Apps registry shared with agent B (turret_ui): APPS[name] = { make(G, W, H, o, id) → E, draw(E, o, t, on, S) } — G is already
    // clipped to the W × H screen (origin top-left). Used by `tablet_ui { app }` and by `screen { app, quad }`.
    const APPS = OBJ.__tabApps || (Object.defineProperty(OBJ, "__tabApps", { value: {}, enumerable: false }), OBJ.__tabApps);
    const MONO = "IBM Plex Mono, Consolas, monospace", SANS = "Inter, 'Segoe UI', Arial, sans-serif";
    const UI = { bg: "#0a0f13", panel: "#121a20", edge: "#2a3640", text: "#d8e6ea", dim: "#7d8e96", green: "#59e08a", red: "#ff4a3a", amber: "#ffb43a" };
    const txt = (parent, s, a) => { const e = el("text", Object.assign({ "font-family": MONO, "font-weight": 700, fill: UI.text }, a), parent); e.textContent = s; return e; };
    const clockAt = (base, t) => { const m = /^(\d+):(\d+)(?::(\d+))?$/.exec(base || "02:40:00") || [0, 2, 40, 0]; let sec = (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) + Math.floor(t); const p = (v) => String(v).padStart(2, "0"); sec = ((sec % 86400) + 86400) % 86400; return `${p(Math.floor(sec / 3600))}:${p(Math.floor(sec / 60) % 60)}:${p(sec % 60)}`; };
    // ---- the camera feeds: each draws a little night CCTV scene into (0, 0, w, h) and returns a function (t) that animates it
    const CAMS = {
      ring_road(G, w, h, r) { // a jammed ring road seen from a gantry: cars stopped, doors open, people running between the lanes
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#101820", 0);
        pth(G, `M0,${h * 0.22} L${w},${h * 0.22} L${w},${h * 0.3} L0,${h * 0.3} Z`, "#1a2530", 0);
        pth(G, `M${w * 0.42},${h * 0.22} L${w * 0.58},${h * 0.22} L${w * 1.05},${h} L${-w * 0.05},${h} Z`, "#2a3138", 0);
        let ln = ""; for (const u of [0.25, 0.5, 0.75]) for (let k = 0; k < 7; k++) { const v0 = 0.25 + k * 0.11, v1 = v0 + 0.05, x0 = lerp(0.42 + u * 0.16, -0.05 + u * 1.1, (v0 - 0.22) / 0.78), x1 = lerp(0.42 + u * 0.16, -0.05 + u * 1.1, (v1 - 0.22) / 0.78); ln += `M${fx1(x0 * w)},${fx1(v0 * h)} L${fx1(x1 * w)},${fx1(v1 * h)} `; }
        el("path", { d: ln, stroke: "#8a8f86", "stroke-width": Math.max(1, w * 0.006), opacity: 0.6 }, G);
        for (let i = 0; i < 6; i++) el("circle", { cx: w * (0.05 + i * 0.18), cy: h * 0.2, r: w * 0.008, fill: "#ffb347" }, G);
        const car = (lx, v, col) => { const sc = 0.35 + 0.75 * ((v - 0.22) / 0.78), x = lerp(0.42 + lx * 0.16, -0.05 + lx * 1.1, (v - 0.22) / 0.78) * w, y = v * h, cw = w * 0.085 * sc, ch = h * 0.07 * sc;
          pth(G, `M${fx1(x - cw / 2)},${fx1(y - ch)} L${fx1(x + cw / 2)},${fx1(y - ch)} L${fx1(x + cw / 2)},${fx1(y)} L${fx1(x - cw / 2)},${fx1(y)} Z`, col, Math.max(0.6, w * 0.002), { stroke: "#05080a" });
          el("path", { d: `M${fx1(x - cw / 2)},${fx1(y - ch * 0.75)} l${fx1(-cw * 0.28)},${fx1(-ch * 0.1)} l0,${fx1(ch * 0.55)} l${fx1(cw * 0.28)},${fx1(ch * 0.1)} Z`, fill: col, opacity: 0.85 }, G);
          el("circle", { cx: x - cw * 0.32, cy: y - ch * 0.2, r: Math.max(0.8, cw * 0.06), fill: "#ff3b2f" }, G); el("circle", { cx: x + cw * 0.32, cy: y - ch * 0.2, r: Math.max(0.8, cw * 0.06), fill: "#ff3b2f" }, G); };
        const cols = ["#8c949b", "#5c7fa8", "#c8c9c4", "#7a3a34", "#3e4a52", "#b9a46a"];
        for (let i = 0; i < 16; i++) car([0.125, 0.375, 0.625, 0.875][i % 4], 0.3 + Math.floor(i / 4) * 0.17 + r() * 0.04, cols[i % cols.length]);
        const people = Array.from({ length: 9 }, () => ({ e: el("g", {}, G), v: 0.35 + r() * 0.6, x0: r(), sp: (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.08), ph: r() }));
        people.forEach((P) => { const sc = 0.4 + 0.8 * P.v; el("circle", { cx: 0, cy: -h * 0.05 * sc, r: w * 0.007 * sc, fill: "#e8e2d0" }, P.e); el("path", { d: `M0,${fx1(-h * 0.045 * sc)} L0,0`, stroke: "#e8e2d0", "stroke-width": Math.max(0.8, w * 0.004 * sc) }, P.e); });
        return (t) => people.forEach((P) => { const x = ((P.x0 + P.sp * t) % 1 + 1) % 1; P.e.setAttribute("transform", `translate(${fx1(x * w)},${fx1(P.v * h + Math.abs(Math.sin(t * 9 + P.ph * 6)) * -h * 0.006)})`); });
      },
      hospital(G, w, h, r) { // a hospital forecourt: the lit entrance canopy, ambulances stopped in a heap, beacons still flashing
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#0e151c", 0);
        pth(G, `M${w * 0.05},${h * 0.05} L${w * 0.95},${h * 0.05} L${w * 0.95},${h * 0.5} L${w * 0.05},${h * 0.5} Z`, "#26323b", 0);
        for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) el("rect", { x: w * (0.08 + i * 0.087), y: h * (0.09 + j * 0.11), width: w * 0.05, height: h * 0.06, fill: r() < 0.55 ? "#d8c58a" : "#18222a", opacity: 0.9 }, G);
        pth(G, `M${w * 0.35},${h * 0.42} L${w * 0.65},${h * 0.42} L${w * 0.68},${h * 0.5} L${w * 0.32},${h * 0.5} Z`, "#e9eef0", 0);
        pth(G, `M0,${h * 0.5} L${w},${h * 0.5} L${w},${h} L0,${h} Z`, "#2b3036", 0);
        const amb = [[0.3, 0.72, -18], [0.42, 0.66, 12], [0.55, 0.78, -6], [0.66, 0.7, 28], [0.47, 0.86, 70]].map(([u, v, rot]) => {
          const g2 = el("g", { transform: `translate(${fx1(u * w)},${fx1(v * h)}) rotate(${rot})` }, G), aw = w * 0.13, ah = h * 0.1;
          pth(g2, `M${fx1(-aw / 2)},${fx1(-ah / 2)} L${fx1(aw / 2)},${fx1(-ah / 2)} L${fx1(aw / 2)},${fx1(ah / 2)} L${fx1(-aw / 2)},${fx1(ah / 2)} Z`, "#eef0ee", Math.max(0.6, w * 0.002), { stroke: "#05080a" });
          el("rect", { x: -aw / 2, y: -ah * 0.05, width: aw, height: ah * 0.16, fill: "#c8322a" }, g2);
          return [el("rect", { x: -aw * 0.3, y: -ah * 0.62, width: aw * 0.2, height: ah * 0.14, fill: "#2f5fb0" }, g2), el("rect", { x: aw * 0.1, y: -ah * 0.62, width: aw * 0.2, height: ah * 0.14, fill: "#2f5fb0" }, g2)];
        });
        const glow = el("ellipse", { cx: w * 0.48, cy: h * 0.72, rx: w * 0.3, ry: h * 0.2, fill: "#3a7bff", opacity: 0 }, G);
        return (t) => { amb.forEach((L, i) => L.forEach((e, k) => e.setAttribute("fill", Math.sin(t * 11 + i + k * Math.PI) > 0 ? "#8fd0ff" : "#2f5fb0"))); glow.setAttribute("opacity", fx3(0.04 + 0.05 * Math.max(0, Math.sin(t * 11)))); };
      },
      stadium(G, w, h, r) { // a stadium emptying onto the street, something chasing the crowd
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#0d1319", 0);
        pth(G, `M${-w * 0.1},${h * 0.55} Q${w * 0.5},${-h * 0.15} ${w * 1.1},${h * 0.55} L${w * 1.1},${h * 0.62} L${-w * 0.1},${h * 0.62} Z`, "#2f3a44", 0);
        for (let i = 0; i < 4; i++) { const x = w * (0.12 + i * 0.25); el("path", { d: `M${fx1(x)},${fx1(h * 0.6)} L${fx1(x)},${fx1(h * 0.08)}`, stroke: "#5d646b", "stroke-width": w * 0.006 }, G); el("rect", { x: x - w * 0.03, y: h * 0.04, width: w * 0.06, height: h * 0.05, fill: "#fffbe6" }, G); el("circle", { cx: x, cy: h * 0.07, r: w * 0.07, fill: "#fff6d0", opacity: 0.18 }, G); }
        pth(G, `M0,${h * 0.62} L${w},${h * 0.62} L${w},${h} L0,${h} Z`, "#262c31", 0);
        el("path", { d: `M0,${h * 0.8} L${w},${h * 0.8}`, stroke: "#8a8f86", "stroke-width": w * 0.004, "stroke-dasharray": `${w * 0.04} ${w * 0.03}` }, G);
        const crowd = Array.from({ length: 46 }, (_, i) => ({ e: el("circle", { r: w * 0.007, fill: i % 9 === 0 ? "#9fb08e" : ["#e8e2d0", "#c8322a", "#5c7fa8", "#d9a12a"][i % 4] }, G), x0: r(), y: 0.64 + r() * 0.32, sp: 0.06 + r() * 0.06, chase: i % 9 === 0, ph: r() }));
        return (t) => crowd.forEach((C) => { const x = ((C.x0 + (C.chase ? 1.4 : 1) * C.sp * t) % 1.1) - 0.05; C.e.setAttribute("cx", fx1(x * w)); C.e.setAttribute("cy", fx1((C.y + Math.sin(t * 8 + C.ph * 6) * 0.004) * h)); });
      },
      ferry(G, w, h, r) { // the ferry terminal: a mob on the ramp, the boat already pulling away
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#0b1520", 0);
        pth(G, `M0,${h * 0.35} L${w},${h * 0.35} L${w},${h} L0,${h} Z`, "#13283a", 0);
        let wv = ""; for (let i = 0; i < 14; i++) { const y = h * (0.4 + r() * 0.55), x = w * r(); wv += `M${fx1(x)},${fx1(y)} l${fx1(w * 0.06)},0 `; }
        el("path", { d: wv, stroke: "#3c6a8a", "stroke-width": w * 0.004, opacity: 0.7 }, G);
        pth(G, `M0,${h * 0.55} L${w * 0.42},${h * 0.62} L${w * 0.42},${h * 0.7} L0,${h * 0.78} Z`, "#4a5056", 0);
        pth(G, `M0,${h * 0.78} L${w * 0.42},${h * 0.7} L${w * 0.42},${h * 0.74} L0,${h} Z`, "#2b3036", 0);
        const mob = Array.from({ length: 34 }, (_, i) => ({ e: el("circle", { r: w * 0.007, fill: ["#e8e2d0", "#c8322a", "#5c7fa8", "#d9a12a", "#9fb08e"][i % 5] }, G), x: r() * 0.4, y: 0.6 + r() * 0.12, ph: r() }));
        const boat = el("g", {}, G);
        pth(boat, `M${-w * 0.16},${-h * 0.02} L${w * 0.16},${-h * 0.02} L${w * 0.13},${h * 0.06} L${-w * 0.14},${h * 0.06} Z`, "#e9eef0", Math.max(0.6, w * 0.002), { stroke: "#05080a" });
        pth(boat, `M${-w * 0.09},${-h * 0.09} L${w * 0.08},${-h * 0.09} L${w * 0.08},${-h * 0.02} L${-w * 0.09},${-h * 0.02} Z`, "#cfd6da", Math.max(0.6, w * 0.002), { stroke: "#05080a" });
        for (let i = 0; i < 6; i++) el("rect", { x: -w * 0.08 + i * w * 0.027, y: -h * 0.075, width: w * 0.016, height: h * 0.025, fill: "#ffd77a" }, boat);
        const wake = el("path", { fill: "none", stroke: "#cfe6f2", "stroke-width": w * 0.004, opacity: 0.7 }, G);
        return (t) => { const bx = w * (0.58 + 0.025 * t), by = h * (0.5 - 0.004 * t); boat.setAttribute("transform", `translate(${fx1(bx)},${fx1(by)}) scale(${fx3(1 - 0.02 * t)})`); wake.setAttribute("d", `M${fx1(bx - w * 0.15)},${fx1(by + h * 0.05)} L${fx1(w * 0.44)},${fx1(h * 0.66)} M${fx1(bx - w * 0.15)},${fx1(by + h * 0.06)} L${fx1(w * 0.46)},${fx1(h * 0.74)}`);
          mob.forEach((M) => { M.e.setAttribute("cx", fx1((M.x + Math.sin(t * 6 + M.ph * 6) * 0.006) * w)); M.e.setAttribute("cy", fx1((M.y + Math.cos(t * 7 + M.ph * 5) * 0.004) * h)); }); };
      },
      corridor(G, w, h, r) { // an office corridor high up: ceiling lights, doors, a guard going down, another lunging
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#1a2128", 0);
        const vx = w * 0.5, vy = h * 0.42;
        pth(G, `M0,0 L${w},0 L${fx1(vx + w * 0.08)},${fx1(vy - h * 0.08)} L${fx1(vx - w * 0.08)},${fx1(vy - h * 0.08)} Z`, "#2a333b", 0);
        pth(G, `M0,${h} L${w},${h} L${fx1(vx + w * 0.08)},${fx1(vy + h * 0.1)} L${fx1(vx - w * 0.08)},${fx1(vy + h * 0.1)} Z`, "#3b3530", 0);
        pth(G, `M${fx1(vx - w * 0.08)},${fx1(vy - h * 0.08)} L${fx1(vx + w * 0.08)},${fx1(vy - h * 0.08)} L${fx1(vx + w * 0.08)},${fx1(vy + h * 0.1)} L${fx1(vx - w * 0.08)},${fx1(vy + h * 0.1)} Z`, "#0e1215", 0);
        for (let i = 0; i < 4; i++) { const u = 0.25 + i * 0.2; el("path", { d: `M${fx1(lerp(w * 0.3, vx - w * 0.03, u))},${fx1(lerp(h * 0.04, vy - h * 0.07, u))} L${fx1(lerp(w * 0.7, vx + w * 0.03, u))},${fx1(lerp(h * 0.04, vy - h * 0.07, u))}`, stroke: "#f2f6e8", "stroke-width": Math.max(1, h * 0.025 * (1 - u * 0.7)) }, G); }
        for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const u = 0.2 + i * 0.25, x0 = lerp(sd < 0 ? 0 : w, vx + sd * w * 0.08, u), y0 = lerp(h * 0.15, vy - h * 0.05, u), y1 = lerp(h * 0.95, vy + h * 0.09, u); el("path", { d: `M${fx1(x0)},${fx1(y0)} L${fx1(x0)},${fx1(y1)}`, stroke: "#6b4a33", "stroke-width": Math.max(1, w * 0.02 * (1 - u)) }, G); }
        const guard = el("g", {}, G), lunge = el("g", {}, G), fig = (g2, col, sc) => { el("circle", { cx: 0, cy: -h * 0.3 * sc, r: h * 0.045 * sc, fill: col }, g2); el("path", { d: `M0,${fx1(-h * 0.26 * sc)} L0,${fx1(-h * 0.1 * sc)} M0,${fx1(-h * 0.1 * sc)} L${fx1(-w * 0.02 * sc)},0 M0,${fx1(-h * 0.1 * sc)} L${fx1(w * 0.02 * sc)},0 M0,${fx1(-h * 0.22 * sc)} L${fx1(w * 0.04 * sc)},${fx1(-h * 0.16 * sc)}`, stroke: col, "stroke-width": Math.max(1, w * 0.008 * sc), "stroke-linecap": "round" }, g2); };
        fig(guard, "#c9cdd1", 1.2); fig(lunge, "#9fb08e", 1.15);
        return (t) => { const fall = clamp((t - 0.6) / 0.9, 0, 1); guard.setAttribute("transform", `translate(${fx1(w * 0.42)},${fx1(h * 0.86)}) rotate(${fx1(-80 * fall * fall)})`); lunge.setAttribute("transform", `translate(${fx1(w * (0.62 - 0.08 * clamp(t / 0.8, 0, 1)))},${fx1(h * 0.86)}) rotate(${fx1(-14 * clamp(t / 0.8, 0, 1))})`); };
      },
      towers(G, w, h, r) { // the two towers at night, the glass skybridge, a helicopter light crossing
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#0b1118", 0);
        pth(G, `M${w * 0.22},${h * 0.04} L${w * 0.4},${h * 0.04} L${w * 0.4},${h} L${w * 0.22},${h} Z`, "#1d2a35", 0);
        pth(G, `M${w * 0.6},${h * 0.26} L${w * 0.76},${h * 0.26} L${w * 0.76},${h} L${w * 0.6},${h} Z`, "#1a2530", 0);
        pth(G, `M${w * 0.4},${h * 0.36} L${w * 0.6},${h * 0.36} L${w * 0.6},${h * 0.41} L${w * 0.4},${h * 0.41} Z`, "#5d8aa3", 0);
        for (let i = 0; i < 40; i++) { const tw = r() < 0.6, x = tw ? w * (0.23 + r() * 0.15) : w * (0.61 + r() * 0.13), y = tw ? h * (0.06 + r() * 0.9) : h * (0.28 + r() * 0.7); el("rect", { x, y, width: w * 0.012, height: h * 0.012, fill: r() < 0.5 ? "#d8c58a" : "#7aa6c2", opacity: 0.85 }, G); }
        const heli = el("circle", { r: w * 0.007, fill: "#ff3b2f" }, G);
        return (t) => { heli.setAttribute("cx", fx1(w * (0.9 - 0.06 * t))); heli.setAttribute("cy", fx1(h * (0.12 + 0.01 * Math.sin(t)))); heli.setAttribute("opacity", (t * 1.2) % 1 < 0.2 ? 1 : 0.35); };
      },
      static(G, w, h, r) { pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#1a1d20", 0); const L = Array.from({ length: 12 }, () => el("rect", { x: 0, width: w, fill: "#c9cdd1", opacity: 0.2 }, G)); return (t) => L.forEach((e, i) => { const y = ((Math.sin(t * 37 + i * 7.3) + 1) / 2) * h; e.setAttribute("y", fx1(y)); e.setAttribute("height", fx1(h * 0.01 * (1 + (i % 3)))); }); },
    };
    APPS.cams = {
      make(G, W, H, o, id) {
        const E = { cells: [] }, r = rng(hash("cams" + (o.seed ?? 3))), fs = W / 1000;
        el("rect", { x: 0, y: 0, width: W, height: H, fill: UI.bg }, G);
        const bar = H * 0.075;
        el("rect", { x: 0, y: 0, width: W, height: bar, fill: UI.panel }, G);
        el("path", { d: `M0,${bar} L${W},${bar}`, stroke: UI.edge, "stroke-width": 2 * fs }, G);
        txt(G, o.title || "PORT MERROW · TRAFFIC CAMERAS", { x: 16 * fs, y: bar * 0.68, "font-size": 20 * fs, fill: UI.text, "letter-spacing": 1 });
        E.live = el("circle", { cx: W - 250 * fs, cy: bar * 0.5, r: 7 * fs, fill: UI.red }, G);
        txt(G, "LIVE", { x: W - 236 * fs, y: bar * 0.68, "font-size": 18 * fs, fill: UI.red });
        E.clock = txt(G, clockAt(o.clock, 0), { x: W - 16 * fs, y: bar * 0.68, "font-size": 20 * fs, fill: UI.text, "text-anchor": "end" });
        const feeds = (o.feeds || ["ring_road", "hospital", "stadium", "ferry", "corridor", "towers"]).map((f, i) => (typeof f === "string" ? { kind: f } : f));
        const n = feeds.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), gap = 8 * fs, gx0 = gap, gy0 = bar + gap, cw = (W - gap * (cols + 1)) / cols, ch = (H - bar - gap * (rows + 1)) / rows;
        E.area = [gx0, gy0, W - gap * 2, H - bar - gap * 2];
        const LBL = { ring_road: "RING ROAD · J4", hospital: "ST ALBAN GENERAL", stadium: "HARBOUR STADIUM", ferry: "FERRY TERMINAL", corridor: "SPIRE · FLOOR 58", towers: "HALVARD TOWERS", static: "CAM" };
        feeds.forEach((F, i) => {
          const cx = gx0 + (i % cols) * (cw + gap), cy = gy0 + Math.floor(i / cols) * (ch + gap), cid = `${id}c${i}`;
          const C = { F, i, x: cx, y: cy, w: cw, h: ch, g: el("g", {}, G) };
          const cp = el("clipPath", { id: cid }, el("defs", {}, C.g)); el("rect", { x: 0, y: 0, width: cw, height: ch }, cp);
          C.in = el("g", { "clip-path": `url(#${cid})` }, C.g);
          C.anim = (CAMS[F.kind] || CAMS.static)(el("g", {}, C.in), cw, ch, rng(hash(cid + F.kind)));
          el("rect", { x: 0, y: 0, width: cw, height: ch, fill: "#7aa6a0", opacity: 0.08 }, C.in); // the CCTV green-grey cast
          let sl = ""; for (let y = 0; y < ch; y += 4 * fs) sl += `M0,${fx1(y)} L${fx1(cw)},${fx1(y)} `; el("path", { d: sl, stroke: "#000", "stroke-width": 1.2 * fs, opacity: 0.14 }, C.in);
          C.noise = el("g", { opacity: 0 }, C.in); C.nl = Array.from({ length: 14 }, () => el("rect", { x: 0, width: cw, fill: "#d8dde0" }, C.noise));
          C.black = el("g", { opacity: 0 }, C.in); el("rect", { x: 0, y: 0, width: cw, height: ch, fill: "#000" }, C.black);
          txt(C.black, "NO SIGNAL", { x: cw / 2, y: ch / 2 + 10 * fs, "font-size": 26 * fs * Math.min(1, cw / 320), fill: "#9aa3aa", "text-anchor": "middle", "letter-spacing": 3 });
          C.rec = el("circle", { cx: 16 * fs, cy: 16 * fs, r: 6 * fs, fill: UI.red }, C.in);
          txt(C.in, "REC", { x: 27 * fs, y: 22 * fs, "font-size": 14 * fs, fill: UI.text });
          C.ts = txt(C.in, clockAt(o.clock, 0), { x: cw - 10 * fs, y: 22 * fs, "font-size": 14 * fs, fill: UI.text, "text-anchor": "end" });
          txt(C.in, `CAM ${String(F.cam ?? i + 1).padStart(2, "0")} · ${F.label || LBL[F.kind] || "CAM"}`, { x: 10 * fs, y: ch - 10 * fs, "font-size": 14 * fs, fill: UI.text });
          el("rect", { x: 0, y: 0, width: cw, height: ch, fill: "none", stroke: UI.edge, "stroke-width": 2 * fs }, C.g);
          E.cells.push(C);
        });
        return E;
      },
      draw(E, o, t, on) {
        E.clock.textContent = clockAt(o.clock, t); E.live.setAttribute("opacity", (t * 1.1) % 1 < 0.6 ? 1 : 0.3);
        // focus: one feed grows to fill the grid (0.35 s), the others fade
        const fk = Array.isArray(o.focus) ? o.focus.filter(([a]) => t >= a).pop() : o.focus != null ? [0, o.focus] : null, fi = fk ? fk[1] : null, fu = fk && fk[1] != null ? smooth(clamp((t - fk[0]) / 0.35, 0, 1)) : 0;
        const blackT = new Map((o.black || []).map(([i, bt]) => [i, bt]));
        E.cells.forEach((C) => {
          const isF = C.i === fi, [ax, ay, aw, ah] = E.area;
          if (isF) { const sx = lerp(1, aw / C.w, fu), sy = lerp(1, ah / C.h, fu), x = lerp(C.x, ax, fu), y = lerp(C.y, ay, fu); C.g.setAttribute("transform", `translate(${fx1(x)},${fx1(y)}) scale(${fx3(sx)},${fx3(sy)})`); C.g.setAttribute("opacity", 1); C.g.parentNode && C.g.parentNode.appendChild(C.g); }
          else { C.g.setAttribute("transform", `translate(${fx1(C.x)},${fx1(C.y)})`); C.g.setAttribute("opacity", fx3(1 - fu)); }
          const bt = blackT.get(C.i), a = bt != null ? t - bt : -1, gone = a >= 0.28;
          if (!gone) C.anim(t);
          C.noise.setAttribute("opacity", a >= 0 && a < 0.28 ? 0.85 : 0);
          if (a >= 0 && a < 0.28) C.nl.forEach((e, k) => { const y = ((Math.sin(t * 53 + k * 9.1) + 1) / 2) * C.h; e.setAttribute("y", fx1(y)); e.setAttribute("height", fx1(C.h * 0.012 * (1 + (k % 4)))); e.setAttribute("opacity", fx3(0.3 + 0.5 * ((k * 0.37) % 1))); });
          C.black.setAttribute("opacity", gone ? 1 : 0);
          C.rec.setAttribute("opacity", gone ? 0 : (t * 1.3 + C.i * 0.2) % 1 < 0.55 ? 1 : 0.15);
          C.ts.textContent = clockAt(o.clock, t);
        });
      },
    };
    // ---- H2-E032 engine pass 2 (2026-11-09): REAL SCENES in the camera tiles + the full-frame `cctv` overlay (owner: "the monitor
    // pictures are very sketchy, just dots — build the BIG scenes first, then bring them back into the monitor"). Guide:
    // guide/set-pieces.md "Real scenes in the feeds". A feed `{ label, scene: { plate, cam, actors, crowd, objects, tint, … } }` is a
    // normal stage description: mounted by the same engine (mountShot) inside the tile and drawn every frame (renderShot) at the tablet
    // shot's time (+ `offset`, `loop`), "cover"-fitted to the tile (`align` 0..1 = where the crop sits across), under a CCTV look
    // (desaturated grade, grey-green cast, scanlines, moving grain, vignette, a slow interference band, REC, timestamp, label).
    // `{ label, shot: "<shot id>" }` = the SAME scene as a full shot of the episode: the build tools (pipeline/h2/feeds.mjs, called by
    // merge / preview / build) copy that shot's stage into `scene` (+ its `dur`); one left unresolved shows static. Crowds in a tile are
    // capped at `crowdMax` (14) members. A grid without scene feeds is the old app (cams1) — old feeds draw exactly as before.
    {
      const cams1 = APPS.cams;
      const sceneFeed = (f) => !!(f && typeof f === "object" && (f.scene || f.shot));
      const fx5 = (v) => (Math.round(v * 100000) / 100000).toString();
      const pad2 = (v) => String(v).padStart(2, "0");
      // the CCTV look over a w × h picture (origin top-left), shared by the scene tiles and the full-frame `cctv` object.
      // o: { tint (true | colour | false), tintAlpha, scan, noise, noiseN, vignette, rec, border } · layout(w, h) · draw(t, st)
      function cctvLayer(G, w0, h0, fs, o, id, label) {
        const L = { w: -1, h: -1 }, defs = el("defs", {}, G);
        const vg = el("radialGradient", { id: id + "vg", cx: "50%", cy: "50%", r: "71%" }, defs);
        for (const [of, a] of [[0.5, 0], [0.82, 0.3], [1, 0.66]]) el("stop", { offset: of, "stop-color": "#000", "stop-opacity": a }, vg);
        L.tint = o.tint === false ? null : el("rect", { x: 0, y: 0, fill: typeof o.tint === "string" ? o.tint : "#7aa6a0", opacity: o.tintAlpha ?? 0.13 }, G);
        L.scan = o.scan === false ? null : el("path", { stroke: "#000", "stroke-width": fx1(1.2 * fs), opacity: 0.16 }, G);
        L.band = el("rect", { x: 0, fill: "#eef4ee", opacity: 0.05 }, G);
        L.noise = o.noise === false ? null : el("g", {}, G);
        L.dots = L.noise ? Array.from({ length: o.noiseN ?? 60 }, (_, k) => el("rect", { fill: k % 3 ? "#e9eee9" : "#000" }, L.noise)) : [];
        L.vig = o.vignette === false ? null : el("rect", { x: 0, y: 0, fill: `url(#${id}vg)` }, G);
        L.burstG = el("g", { opacity: 0 }, G); L.burst = Array.from({ length: 14 }, () => el("rect", { x: 0, fill: "#d8dde0" }, L.burstG));
        L.black = el("g", { opacity: 0 }, G); L.blackR = el("rect", { x: 0, y: 0, fill: "#000" }, L.black);
        L.noSig = txt(L.black, "NO SIGNAL", { "font-size": fx1(26 * fs), fill: "#9aa3aa", "text-anchor": "middle", "letter-spacing": 3 });
        L.rec = o.rec === false ? null : el("circle", { cx: fx1(16 * fs), cy: fx1(16 * fs), r: fx1(6 * fs), fill: UI.red }, G);
        if (L.rec) txt(G, "REC", { x: fx1(27 * fs), y: fx1(22 * fs), "font-size": fx1(14 * fs), fill: UI.text });
        L.ts = txt(G, "", { y: fx1(22 * fs), "font-size": fx1(14 * fs), fill: UI.text, "text-anchor": "end" });
        L.lab = txt(G, label, { x: fx1(10 * fs), "font-size": fx1(14 * fs), fill: UI.text });
        L.border = o.border === false ? null : el("rect", { x: 0, y: 0, fill: "none", stroke: UI.edge, "stroke-width": fx1(2 * fs) }, G);
        L.layout = (w, h) => {
          if (Math.abs(w - L.w) < 0.05 && Math.abs(h - L.h) < 0.05) return;
          L.w = w; L.h = h;
          for (const r of [L.tint, L.vig, L.blackR, L.border]) if (r) { r.setAttribute("width", fx1(w)); r.setAttribute("height", fx1(h)); }
          if (L.scan) { let d = ""; for (let y = 0; y < h; y += 4 * fs) d += `M0,${fx1(y)} L${fx1(w)},${fx1(y)} `; L.scan.setAttribute("d", d); }
          L.band.setAttribute("width", fx1(w)); L.burst.forEach((e) => e.setAttribute("width", fx1(w)));
          L.noSig.setAttribute("x", fx1(w / 2)); L.noSig.setAttribute("y", fx1(h / 2 + 10 * fs)); L.noSig.setAttribute("font-size", fx1(26 * fs * Math.min(1, w / (320 * fs))));
          L.ts.setAttribute("x", fx1(w - 10 * fs)); L.lab.setAttribute("y", fx1(h - 10 * fs));
        };
        // st: { gone (cut to black), burst (s into the glitch, < 0 = none), clock (text), k (blink / band phase) }
        L.draw = (t, st) => {
          const w = L.w, h = L.h, n = Math.floor(t * 12), r = rng(hash(id + ":" + n));
          L.dots.forEach((e) => { const s = (0.7 + 1.7 * r()) * fs; e.setAttribute("x", fx1(r() * w)); e.setAttribute("y", fx1(r() * h)); e.setAttribute("width", fx1(s)); e.setAttribute("height", fx1(s * 0.6)); e.setAttribute("opacity", fx3(0.07 + 0.2 * r())); });
          const bu = (((t * 0.11 + (st.k || 0)) % 1.25) - 0.12) * h; L.band.setAttribute("y", fx1(bu)); L.band.setAttribute("height", fx1(h * 0.05));
          const b = st.burst ?? -1; L.burstG.setAttribute("opacity", b >= 0 ? 0.85 : 0);
          if (b >= 0) L.burst.forEach((e, k) => { e.setAttribute("y", fx1(((Math.sin(t * 53 + k * 9.1) + 1) / 2) * h)); e.setAttribute("height", fx1(h * 0.012 * (1 + (k % 4)))); e.setAttribute("opacity", fx3(0.3 + 0.5 * ((k * 0.37) % 1))); });
          L.black.setAttribute("opacity", st.gone ? 1 : 0);
          if (L.rec) L.rec.setAttribute("opacity", st.gone ? 0 : (t * 1.3 + (st.k || 0)) % 1 < 0.55 ? 1 : 0.15);
          L.ts.textContent = st.clock || "";
        };
        L.layout(w0, h0);
        return L;
      }
      // a stage description mounted inside a tile: the plate (an svg <image>; its painted margin when measured), the camera group,
      // the tint, the figures layer, a screen-fixed layer. The engine's globals (CUR, STAGE_GROUNDS) are restored after every call.
      function nestMount(parent, F, id, dur0) {
        const st0 = F.scene, cap = F.crowdMax ?? 14;
        const st = { ...st0, crowd: (st0.crowd || []).map((c) => (c && (c.n || 0) > cap ? { ...c, n: cap, ...(Array.isArray(c.who) ? { who: c.who.slice(0, cap) } : {}) } : c)) };
        const pm = (data().plates || {})[st.plate] || {}, m = pm.ext, e = (Array.isArray(m) ? m : m > 0 ? [m, m, m, m] : [0, 0, 0, 0]).map((v) => Math.max(0, +v || 0));
        const url = data().plateUrl || "assets/img/h2/{id}.jpg", ext = Math.max(...e) > 0 && F.ext !== false;
        const N = { F, dur: Math.max(0.5, F.dur ?? st0.dur ?? dur0) };
        N.root = el("g", {}, parent); N.camG = el("g", {}, N.root);
        N.img = el("image", ext ? { href: url.replace("{id}", st.plate + "__ext"), x: fx1(-7.5 - 1935 * e[0]), y: fx1(-1080 * e[1]), width: fx1(1935 * (1 + e[0] + e[2])), height: fx1(1080 * (1 + e[1] + e[3])), preserveAspectRatio: "none" }
          : { href: url.replace("{id}", st.plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, N.camG);
        N.tintR = el("rect", { x: -1920, y: -1080, width: 5760, height: 3240, fill: "#06142a", opacity: 0 }, N.camG);
        N.svg = el("g", { class: "h2svg" }, N.camG);
        N.screen = el("g", {}, N.root);
        N.tintEl = { style: {} };
        N.cam = { style: {}, parentNode: N.screen, querySelector: (s) => (s === ".h2plate" ? N.img : N.camG.querySelector(s)), appendChild: (c) => N.camG.appendChild(c) };
        const root = { querySelector: (s) => (s === ".h2cam" ? N.cam : s === ".h2svg" ? N.svg : s === ".h2tint" ? N.tintEl : null), querySelectorAll: () => [] };
        const pc = CUR, pg = STAGE_GROUNDS;
        try { N.S = mountShot(root, { id, stage: st }, N.dur); } finally { CUR = pc; STAGE_GROUNDS = pg; }
        N.S.dur = N.dur;
        return N;
      }
      function nestRender(N, t, w, h) {
        const F = N.F; let tl = t + (F.offset || 0);
        tl = F.loop ? ((tl % N.dur) + N.dur) % N.dur : clamp(tl, 0, N.dur - 0.001);
        const pc = CUR, pg = STAGE_GROUNDS;
        try { renderShot(N.S, tl, tl); } finally { CUR = pc; STAGE_GROUNDS = pg; }
        N.camG.setAttribute("transform", String(N.cam.style.transform || "").replace(/px/g, "").replace(/deg/g, ""));
        if (N.tintEl.style.background) { N.tintR.setAttribute("fill", N.tintEl.style.background); N.tintR.setAttribute("opacity", String(N.tintEl.style.opacity ?? 0.35)); }
        const k = Math.max(w / 1920, h / 1080), ox = (w - 1920 * k) * clamp(F.align ?? 0.5, 0, 1), oy = (h - 1080 * k) / 2;
        N.root.setAttribute("transform", `translate(${fx1(ox)},${fx1(oy)}) scale(${fx5(k)})`);
      }
      const LBL = { ring_road: "RING ROAD · J4", hospital: "ST ALBAN GENERAL", stadium: "HARBOUR STADIUM", ferry: "FERRY TERMINAL", corridor: "SPIRE · FLOOR 58", towers: "HALVARD TOWERS", static: "CAM" };
      APPS.cams = {
        make(G, W, H, o, id) {
          if (!(o.feeds || []).some(sceneFeed)) return cams1.make(G, W, H, o, id); // the old grid, untouched
          const E = { cells: [], v2: true }, fs = W / 1000, dur0 = (o._stage && o._stage.shotDur) || 4;
          el("rect", { x: 0, y: 0, width: W, height: H, fill: UI.bg }, G);
          const bar = H * 0.075;
          el("rect", { x: 0, y: 0, width: W, height: bar, fill: UI.panel }, G);
          el("path", { d: `M0,${bar} L${W},${bar}`, stroke: UI.edge, "stroke-width": 2 * fs }, G);
          txt(G, o.title || "PORT MERROW · TRAFFIC CAMERAS", { x: 16 * fs, y: bar * 0.68, "font-size": 20 * fs, fill: UI.text, "letter-spacing": 1 });
          E.live = el("circle", { cx: W - 250 * fs, cy: bar * 0.5, r: 7 * fs, fill: UI.red }, G);
          txt(G, "LIVE", { x: W - 236 * fs, y: bar * 0.68, "font-size": 18 * fs, fill: UI.red });
          E.clock = txt(G, clockAt(o.clock, 0), { x: W - 16 * fs, y: bar * 0.68, "font-size": 20 * fs, fill: UI.text, "text-anchor": "end" });
          const feeds = o.feeds.map((f) => (typeof f === "string" ? { kind: f } : f));
          const n = feeds.length, cols = o.cols || (n <= 1 ? 1 : n <= 4 ? 2 : 3), rows = Math.ceil(n / cols), gap = 8 * fs, gx0 = gap, gy0 = bar + gap, cw = (W - gap * (cols + 1)) / cols, ch = (H - bar - gap * (rows + 1)) / rows;
          E.area = [gx0, gy0, W - gap * 2, H - bar - gap * 2];
          feeds.forEach((F, i) => {
            const cx = gx0 + (i % cols) * (cw + gap), cy = gy0 + Math.floor(i / cols) * (ch + gap), cid = `${id}c${i}`;
            const C = { F, i, x: cx, y: cy, w: cw, h: ch, g: el("g", { transform: `translate(${fx1(cx)},${fx1(cy)})` }, G), scene: sceneFeed(F) };
            const defs = el("defs", {}, C.g), cp = el("clipPath", { id: cid }, defs); C.clipR = el("rect", { x: 0, y: 0, width: fx1(cw), height: fx1(ch) }, cp);
            C.in = el("g", { "clip-path": `url(#${cid})` }, C.g);
            el("rect", { x: 0, y: 0, width: 4000, height: 4000, fill: "#0b0f12" }, C.in);
            const lab = `CAM ${pad2(F.cam ?? i + 1)} · ${F.label || LBL[F.kind] || "CAM"}`;
            if (C.scene && F.scene && F.scene.plate) {
              const fl = el("filter", { id: cid + "f", x: 0, y: 0, width: 1, height: 1, "color-interpolation-filters": "sRGB" }, defs);
              el("feColorMatrix", { type: "saturate", values: String(F.sat ?? 0.32) }, fl);
              C.N = nestMount(el("g", F.grade === false ? {} : { filter: `url(#${cid}f)` }, C.in), F, `${id}f${i}`.replace(/[^a-zA-Z0-9_-]/g, ""), dur0);
            } else C.anim = (CAMS[F.kind] || CAMS.static)(el("g", {}, C.in), cw, ch, rng(hash(cid + (F.kind || "static")))); // a pictogram feed, or a `shot` the build did not resolve (static)
            C.L = cctvLayer(C.in, cw, ch, fs, C.scene ? F : { ...F, noise: false, vignette: false, tintAlpha: 0.08 }, cid, lab);
            if (C.L.border) C.g.appendChild(C.L.border); // the frame line sits outside the clip
            E.cells.push(C);
          });
          return E;
        },
        draw(E, o, t, on, S) {
          if (!E.v2) return cams1.draw(E, o, t, on, S);
          E.clock.textContent = clockAt(o.clock, t); E.live.setAttribute("opacity", (t * 1.1) % 1 < 0.6 ? 1 : 0.3);
          const fk = Array.isArray(o.focus) ? o.focus.filter(([a]) => t >= a).pop() : o.focus != null ? [0, o.focus] : null, fi = fk ? fk[1] : null, fu = fk && fk[1] != null ? smooth(clamp((t - fk[0]) / 0.35, 0, 1)) : 0;
          const blackT = new Map((o.black || []).map(([i, bt]) => [i, bt])), [ax, ay, aw, ah] = E.area;
          E.cells.forEach((C) => {
            // focus: the tile is re-laid out at its new size (the scene re-fitted, the text kept its size) — never stretched
            const isF = C.i === fi, x = isF ? lerp(C.x, ax, fu) : C.x, y = isF ? lerp(C.y, ay, fu) : C.y, w = isF ? lerp(C.w, aw, fu) : C.w, h = isF ? lerp(C.h, ah, fu) : C.h;
            const op = isF ? 1 : 1 - fu;
            C.g.setAttribute("transform", `translate(${fx1(x)},${fx1(y)})`); C.g.setAttribute("opacity", fx3(op));
            if (isF && C.g.parentNode) C.g.parentNode.appendChild(C.g);
            C.clipR.setAttribute("width", fx1(w)); C.clipR.setAttribute("height", fx1(h));
            const bt = blackT.get(C.i), a = bt != null ? t - bt : -1, gone = a >= 0.28;
            if (!gone && op > 0.004) { if (C.N) nestRender(C.N, t, w, h); else if (C.anim) C.anim(t); } // a tile out of sight is not drawn
            C.L.layout(w, h);
            C.L.draw(t, { gone, burst: a >= 0 && a < 0.28 ? a : -1, clock: clockAt(o.clock, t), k: C.i * 0.2 });
          });
        },
      };
      // ---- cctv: the full-frame CCTV overlay for a BIG scene shown as the traffic camera (each [WIDE] camera line = one full stage
      // shot of that place + this object). { type: "cctv", at, until, label ("RING ROAD · J4"), cam (1 → "CAM 01"), clock ("02:40:00",
      // ticks with the shot), date? (text before the clock), rec (true), tint (true | colour | false), tintAlpha (0.13), scan, noise,
      // vignette (true), sat (0.35: the picture desaturated through the camera layer's CSS filter; grade: false keeps the colour),
      // size (1.15 × the tile text) } — fixed over the camera (does not move with it), drawn above the shot.
      OBJ.cctv = {
        make: (g, o, id) => {
          const S = o._stage, E = { id: uid("cc") };
          const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
          try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); ((S && S.cam && S.cam.parentNode) || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
          E.svg = svg; E.G = el("g", { opacity: 0 }, svg);
          E.L = cctvLayer(E.G, 1920, 1080, 1.92 * (o.size ?? 1.15), { ...o, border: false }, E.id, `CAM ${pad2(o.cam ?? 1)} · ${o.label || "TRAFFIC"}`);
          E.cam = S && S.cam; E.f0 = (E.cam && E.cam.style && E.cam.style.filter) || "";
          return E;
        },
        draw: (E, o, t, on) => {
          E.G.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
          if (E.cam && E.cam.style && o.grade !== false) E.cam.style.filter = on ? `${E.f0 ? E.f0 + " " : ""}saturate(${o.sat ?? 0.35}) contrast(1.08) brightness(1.05)` : E.f0;
          if (!on) return;
          E.L.draw(t, { gone: false, burst: -1, clock: `${o.date ? o.date + " " : ""}${clockAt(o.clock, t)}` });
        },
      };
    }
    // ---- H2-E032 engine pass 2 END
    // ---- tablet_ui: a rugged landscape tablet held up to the camera (stage space) or the screen full-frame (`full: true`)
    // { type: "tablet_ui", app ("cams" | "turret_ui" | any registered app), x, y (centre), w? (px, 900), rot? (deg), at, until,
    //   full?: true (the app fills the frame, fixed over the camera: an insert), follow?: { actor, hand? (1), dx?, dy?, w? (figure units,
    //   60) } (rides on the actor's hand), sway? (px, hand-held drift), glow?, front?: false (drawn among the actors instead of on top),
    //   + the app's own fields (cams: feeds, clock, title, black, focus) }
    const TAB_AR = 0.625;
    OBJ.tablet_ui = {
      make: (g, o, id) => {
        const S = o._stage, E = { id: uid("tb") };
        let host = g;
        if (o.full) { const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null); try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); ((S && S.cam && S.cam.parentNode) || g).appendChild(svg); } catch (e) { g.appendChild(svg); } host = svg; E.svg = svg; }
        else toFront(g, o);
        const W = 1000, H = W * (o.full ? 0.5625 : TAB_AR);
        E.G = el("g", { opacity: 0 }, host);
        const D = el("g", {}, E.G); E.D = D;
        if (!o.full) {
          el("rect", { x: -W / 2 - 46, y: -H / 2 - 40, width: W + 92, height: H + 80, rx: 46, fill: "#000", opacity: 0.3, transform: "translate(14,18)" }, D);
          el("rect", { x: -W / 2 - 46, y: -H / 2 - 40, width: W + 92, height: H + 80, rx: 46, fill: "#1b1e21", stroke: INK, "stroke-width": 8 }, D);
          for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) el("path", { d: `M${cx * (W / 2 + 46)},${cy * (H / 2 - 30)} L${cx * (W / 2 + 46)},${cy * (H / 2 + 40) - cy * 46} Q${cx * (W / 2 + 46)},${cy * (H / 2 + 40)} ${cx * (W / 2)},${cy * (H / 2 + 40)} L${cx * (W / 2 - 60)},${cy * (H / 2 + 40)}`, fill: "none", stroke: "#3a3f44", "stroke-width": 22, "stroke-linecap": "round" }, D);
          el("rect", { x: -W / 2 - 8, y: -H / 2 - 8, width: W + 16, height: H + 16, rx: 8, fill: "#050607" }, D);
          el("circle", { cx: W / 2 + 26, cy: 0, r: 7, fill: "#2b2f33" }, D);
        }
        const cid = E.id + "s", cp = el("clipPath", { id: cid }, el("defs", {}, D)); el("rect", { x: 0, y: 0, width: W, height: H, rx: 6 }, cp);
        const scr = el("g", { transform: `translate(${-W / 2},${-H / 2})` }, D), C = el("g", { "clip-path": `url(#${cid})` }, scr);
        const app = APPS[o.app || "cams"];
        E.app = app; E.A = app ? app.make(C, W, H, o, E.id) : null;
        if (!app) { el("rect", { x: 0, y: 0, width: W, height: H, fill: UI.bg }, C); txt(C, `app "${o.app}" not loaded`, { x: W / 2, y: H / 2, "font-size": 28, fill: UI.dim, "text-anchor": "middle" }); }
        el("path", { d: `M0,0 L${W * 0.4},0 L${W * 0.1},${H} L0,${H} Z`, fill: "#ffffff", opacity: 0.035 }, scr);
        E.W = W; E.H = H;
        return E;
      },
      draw: (E, o, t, on, S) => {
        const a = o.at ?? 0, k = on ? EASE.out(clamp((t - a) / 0.25, 0, 1)) : 0;
        E.G.setAttribute("opacity", fx3(k)); if (E.svg) { try { E.svg.style.opacity = k > 0 ? "1" : "0"; } catch (e) { /* validator */ } }
        if (!on) return;
        let x = o.x ?? 960, y = o.y ?? 540, sc = (o.w || 900) / (E.W + 92), rot = o.rot || 0;
        if (o.full) { x = 960; y = 540; sc = Math.min(1920 / E.W, 1080 / E.H); rot = 0; }
        else if (o.follow) { const F = o.follow, A = S.actors[F.actor]; if (A && A.handPx && A.cur) { const hp = A.handPx[F.hand ?? 1] || A.handPx[1], hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1); x = hp[0] + (F.dx || 0) * hs * A.cur.face; y = hp[1] + (F.dy || 0) * hs; sc = ((F.w ?? 60) * hs) / (E.W + 92); } }
        const sw = o.sway ?? (o.full ? 0 : 3), jx = sw * Math.sin(t * 1.3) + sw * 0.4 * Math.sin(t * 3.7), jy = sw * 0.7 * Math.cos(t * 1.1);
        E.D.setAttribute("transform", `translate(${fx1(x + jx)},${fx1(y + jy)}) rotate(${fx1(rot)}) scale(${fx3(sc)})`);
        if (E.A) E.app.draw(E.A, o, t, on, S);
      },
    };
    // ---- screen { app } → the registered app drawn into the screen quad (everything else: the old screen, untouched)
    if (OBJ.screen && !OBJ.screen.__c32) {
      const m0 = OBJ.screen.make, d0 = OBJ.screen.draw;
      OBJ.screen.make = (g, o, id) => {
        if (!o.app || !APPS[o.app]) return m0(g, o, id);
        const W = 400, Hh = o.h || 250, cid = uid("sc");
        let G, GO;
        if (o.quad4) { const Q4 = quad4Host(g, o.quad4, W, Hh, cid, o.slices); GO = Q4.G; G = Q4.H; } // H2-E035: 4-corner perspective face
        else { const [p0, p1, p3] = o.quad, M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]]; G = GO = el("g", { opacity: 0, transform: `matrix(${M.map((v) => v.toFixed(4)).join(",")})` }, g); }
        const cp = el("clipPath", { id: cid }, el("defs", {}, G)); el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 6 }, cp);
        const glow = o.quad4 ? quad4Glow(GO, o.quad4, o.glowColor || "#bfe9ff") : el("rect", { x: -30, y: -30, width: W + 60, height: Hh + 60, rx: 40, fill: o.glowColor || "#bfe9ff", opacity: 0 }, G);
        const C = el("g", { "clip-path": `url(#${cid})` }, G), E = { G: GO, glow, c32: true, app: APPS[o.app] };
        E.A = E.app.make(C, W, Hh, o, cid);
        if (o.quad4) quad4Frame(GO, o.quad4, W); else el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "none", stroke: "#141414", "stroke-width": 6, rx: 6 }, G);
        return E;
      };
      OBJ.screen.draw = (E, o, t, on, S) => {
        if (!E || !E.c32) return d0(E, o, t, on, S);
        const fl = o.flicker ? (Math.sin(t * 41) > 0.9 ? 0.55 : 1) : 1;
        E.G.setAttribute("opacity", on ? fx3(fl * (o.alpha ?? 1)) : 0); E.glow.setAttribute("opacity", on && o.glow !== false ? fx3(0.12 * fl) : 0);
        if (on) E.app.draw(E.A, o, t, on, S);
      };
      Object.defineProperty(OBJ.screen, "__c32", { value: true, enumerable: false });
    }

    // ================================================================ 6. blast effects for the fights
    // a helper object pushed into the shot at mount time (explosion / glass_burst with their own crowd kills, drawn by the stage loop)
    const subObj = (S, parentG, o2, front) => { o2._stage = S; const g2 = el("g", {}, front && S.front ? S.front : parentG); const E2 = OBJ[o2.type].make(g2, o2, uid("sub")); S.objs.push({ o: o2, g: g2, E: E2, sortable: false }); return o2; };
    // ---- door_blast: a breaching charge blows a (painted) steel door off its frame
    // { type: "door_blast", door?: "<plates_meta door>" | quad?: [tl, tr, br, bl] | box?: [x0, y0, x1, y1] (the door leaf on the plate),
    //   at (the bang), dir?: "in" (default: blown away from the camera into the dark room) | "out" (at the camera) | "left" | "right"
    //   (side-on: it flies that way, tumbles, lands flat and skids), charge?: true | [x, y] (the black charge block with a blinking red
    //   light on the door from `chargeAt` till the bang; default at the handle), chargeAt?, inside? (#0b0d0f the opening; insidePlate?:
    //   a twin plate seen through it), smoke?: true, size? (flash px, 0.9 × the door width), seed?, z? } — the leaf is cut out of the
    //   plate itself (its painting moves), a white flash + fireball core at the charge, smoke jets from the frame edges, debris, a lingering
    //   cloud rolling out of the opening. Pair with `fx.shake` (0.4 s) and sfx.
    function dbQuad(o, S) {
      if (o.quad) return o.quad;
      if (o.box) { const [x0, y0, x1, y1] = o.box; return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
      const D = o.door && (plateMeta(S.plate).doors || {})[o.door]; if (D && D.quad) return D.quad;
      return [[900, 500], [1020, 500], [1020, 780], [900, 780]];
    }
    OBJ.door_blast = {
      make: (g, o, id) => {
        const S = o._stage, Q = dbQuad(o, S), E = { G: el("g", {}, g), Q, id: uid("db") }, r = rng(hash("db" + (o.seed ?? 1)));
        const cx = (Q[0][0] + Q[1][0] + Q[2][0] + Q[3][0]) / 4, cy = (Q[0][1] + Q[1][1] + Q[2][1] + Q[3][1]) / 4, w = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), h = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]);
        Object.assign(E, { cx, cy, w, h });
        const defs = el("defs", {}, E.G), cp = el("clipPath", { id: E.id + "c" }, defs); el("path", { d: polyD(Q) }, cp);
        E.hole = el("path", { d: polyD(Q), fill: o.inside || "#0b0d0f", opacity: 0 }, E.G);
        if (o.insidePlate) { E.holeImg = el("g", { "clip-path": `url(#${E.id}c)`, opacity: 0 }, E.G); plateImage(S, E.holeImg, {}, o.insidePlate); }
        E.slab = el("g", {}, E.G); const sc = el("g", { "clip-path": `url(#${E.id}c)` }, E.slab);
        if (S) plateImage(S, sc, {}); else el("path", { d: polyD(Q), fill: "#7b8288" }, sc);
        E.slabEdge = el("path", { d: polyD(Q), fill: "none", stroke: INK, "stroke-width": 3, opacity: 0 }, E.slab);
        E.scorch = el("ellipse", { cx, cy: cy + h * 0.1, rx: w * 0.75, ry: h * 0.55, fill: "#141210", opacity: 0 }, E.G);
        const ch = Array.isArray(o.charge) && o.charge.every(Number.isFinite) ? o.charge : [cx + w * 0.22, cy + h * 0.02]; E.ch = ch; // charge: false = no block drawn, the blast still centred at the handle
        E.chG = el("g", { opacity: 0 }, E.G); const k = w / 110;
        pth(E.chG, `M${fx1(ch[0] - 9 * k)},${fx1(ch[1] - 14 * k)} L${fx1(ch[0] + 9 * k)},${fx1(ch[1] - 14 * k)} L${fx1(ch[0] + 9 * k)},${fx1(ch[1] + 14 * k)} L${fx1(ch[0] - 9 * k)},${fx1(ch[1] + 14 * k)} Z`, "#1b1c1e", 2);
        E.led = el("circle", { cx: ch[0], cy: ch[1] - 8 * k, r: 2.2 * k, fill: "#ff3b2f" }, E.chG);
        const sm = puffGrad(defs, "#8f8b85", E.id + "s"), sm2 = puffGrad(defs, "#55514c", E.id + "s2");
        E.jets = Array.from({ length: 16 }, (_, i) => { const u = i / 16, side = Math.floor(u * 4), v = (u * 4) % 1, a = Q[side], b = Q[(side + 1) % 4]; return { e: el("circle", { r: 1, fill: i % 2 ? sm : sm2, opacity: 0 }, E.G), p: [lerp(a[0], b[0], v), lerp(a[1], b[1], v)], ph: r() }; });
        E.cloud = Array.from({ length: 12 }, (_, i) => ({ e: el("circle", { r: 1, fill: i % 3 ? sm : sm2, opacity: 0 }, E.G), dx: (r() - 0.5) * 2, dy: (r() - 0.5), k: i / 12, ph: r() }));
        E.deb = Array.from({ length: o.debris ?? 12 }, () => { const s2 = (3 + r() * 7) * k; return { e: pth(E.G, `M${fx1(-s2)},${fx1(-s2 * 0.6)} L${fx1(s2 * 0.8)},${fx1(-s2)} L${fx1(s2)},${fx1(s2 * 0.5)} L${fx1(-s2 * 0.5)},${fx1(s2)} Z`, r() < 0.5 ? "#3a3532" : "#7b8288", 1.4, { opacity: 0 }), vx: (r() - 0.5) * 700, vy: -150 - r() * 450, sp: (r() - 0.5) * 1200 }; });
        E.flash = el("circle", { r: 1, fill: "#fffbe6", opacity: 0 }, E.G); E.core = el("circle", { r: 1, fill: "#ffb347", opacity: 0 }, E.G);
        E.spk = el("path", { fill: "none", stroke: "#ffd25a", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, E.G);
        return E;
      },
      draw: (E, o, t, on, S) => {
        if (o.layer !== "back" && o.layer !== "front") { adopt(E, o, S); o._z = o.z ?? Math.max(E.Q[2][1], E.Q[3][1]) + 1; } // above the plate's own door occluders
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const a = t - (o.at ?? 0), dir = o.dir || "in", w = E.w, h = E.h, cx = E.cx, cy = E.cy, k = w / 110;
        E.chG.setAttribute("opacity", o.charge !== false && t >= (o.chargeAt ?? -1e9) && a < 0 ? 1 : 0);
        E.led.setAttribute("opacity", (t * 2.4) % 1 < 0.35 ? 1 : 0.2);
        const blown = a >= 0;
        E.hole.setAttribute("opacity", blown ? 1 : 0); if (E.holeImg) E.holeImg.setAttribute("opacity", blown ? 1 : 0);
        E.slabEdge.setAttribute("opacity", blown ? 1 : 0);
        if (!blown) { E.slab.setAttribute("transform", ""); E.slab.setAttribute("opacity", 1); }
        else if (dir === "in") { const u = clamp(a / 0.55, 0, 1), e = 1 - Math.pow(1 - u, 2), sc = 1 - 0.5 * e, rot = 14 * e; E.slab.setAttribute("transform", `translate(${fx1(cx)},${fx1(cy - h * 0.06 * Math.sin(u * Math.PI) + h * 0.25 * u * u)}) rotate(${fx1(rot)}) scale(${fx3(sc)},${fx3(sc * (1 - 0.55 * u))}) translate(${fx1(-cx)},${fx1(-cy)})`); E.slab.setAttribute("opacity", fx3(1 - clamp((a - 0.3) / 0.3, 0, 1))); }
        else if (dir === "out") { const u = clamp(a / 0.4, 0, 1), sc = 1 + 1.2 * u; E.slab.setAttribute("transform", `translate(${fx1(cx + w * 0.3 * u)},${fx1(cy + h * 0.6 * u * u)}) rotate(${fx1(-25 * u)}) scale(${fx3(sc)}) translate(${fx1(-cx)},${fx1(-cy)})`); E.slab.setAttribute("opacity", fx3(1 - clamp((a - 0.25) / 0.15, 0, 1))); }
        else { const sd = dir === "left" ? -1 : 1, fl = Math.max(E.Q[2][1], E.Q[3][1]), T1 = 0.5, u = Math.min(a, T1), x = cx + sd * (w * 2.6 * u / T1), y = cy - h * 0.3 * Math.sin(Math.min(1, u / T1) * Math.PI) + (a > T1 ? 0 : 0), rot = sd * 300 * Math.min(1, a / T1);
          if (a < T1) E.slab.setAttribute("transform", `translate(${fx1(x)},${fx1(y)}) rotate(${fx1(rot)}) translate(${fx1(-cx)},${fx1(-cy)})`);
          else { const b = a - T1, sl = 1 - Math.exp(-b * 4), xr = cx + sd * (w * 2.6 + w * 0.8 * sl); E.slab.setAttribute("transform", `translate(${fx1(xr)},${fx1(fl - h * 0.06)}) scale(1,0.12) rotate(${fx1(sd * 90)}) translate(${fx1(-cx)},${fx1(-cy)})`); }
          E.slab.setAttribute("opacity", 1); }
        // flash + core + sparks at the charge
        const ch = E.ch, fs = o.size ?? w * 0.9;
        E.flash.setAttribute("cx", fx1(ch[0])); E.flash.setAttribute("cy", fx1(ch[1])); E.flash.setAttribute("r", fx1(fs * (0.4 + 3 * Math.max(0, a)))); E.flash.setAttribute("opacity", blown && a < 0.16 ? fx3(1 - a / 0.16) : 0);
        E.core.setAttribute("cx", fx1(ch[0])); E.core.setAttribute("cy", fx1(ch[1])); E.core.setAttribute("r", fx1(fs * 0.45 * (1 - Math.exp(-Math.max(0, a) * 18)))); E.core.setAttribute("opacity", blown && a < 0.3 ? fx3(1 - a / 0.3) : 0);
        if (blown && a < 0.35) { let d = ""; for (let i = 0; i < 12; i++) { const an = i * 0.524 + 0.2, r0 = fs * (0.3 + 2.2 * a), r1 = r0 + fs * 0.3; d += `M${fx1(ch[0] + Math.cos(an) * r0)},${fx1(ch[1] + Math.sin(an) * r0)} L${fx1(ch[0] + Math.cos(an) * r1)},${fx1(ch[1] + Math.sin(an) * r1)} `; } E.spk.setAttribute("d", d); E.spk.setAttribute("stroke-width", fx1(3 * k)); E.spk.setAttribute("opacity", fx3(1 - a / 0.35)); } else E.spk.setAttribute("opacity", 0);
        E.scorch.setAttribute("opacity", blown ? fx3(0.35 * Math.min(1, a / 0.2)) : 0);
        // smoke jets out of the frame edges, then a cloud that rolls out of the opening and lingers
        E.jets.forEach((J) => { if (!blown || o.smoke === false || a > 1.6) { J.e.setAttribute("opacity", 0); return; } const u = a / 1.6, ox = J.p[0] - cx, oy = J.p[1] - cy, L = Math.hypot(ox, oy) || 1, d = (0.2 + 1.4 * Math.sqrt(u)) * w * 0.5; J.e.setAttribute("cx", fx1(J.p[0] + ox / L * d)); J.e.setAttribute("cy", fx1(J.p[1] + oy / L * d - u * h * 0.2)); J.e.setAttribute("r", fx1(w * (0.08 + 0.3 * Math.sqrt(u)))); J.e.setAttribute("opacity", fx3(0.75 * (1 - u))); });
        E.cloud.forEach((C) => { const b = a - 0.15 - C.k * 0.5; if (!blown || o.smoke === false || b < 0 || b > 5) { C.e.setAttribute("opacity", 0); return; } const u = b / 5, out = dir === "in" ? 0.6 : 1; C.e.setAttribute("cx", fx1(cx + C.dx * w * (0.4 + 0.9 * Math.sqrt(u)) * out)); C.e.setAttribute("cy", fx1(cy + C.dy * h * 0.4 - u * h * 0.5)); C.e.setAttribute("r", fx1(w * (0.25 + 0.6 * Math.sqrt(u)))); C.e.setAttribute("opacity", fx3(0.6 * Math.min(1, b / 0.2) * (1 - u))); });
        E.deb.forEach((D) => { if (!blown || a > 1.8) { D.e.setAttribute("opacity", 0); return; } const m = dir === "in" ? 0.5 : 1, x = ch[0] + D.vx * a * k * 0.5 * m, y = ch[1] + (D.vy * a + 900 * a * a) * k * 0.5; D.e.setAttribute("transform", `translate(${fx1(x)},${fx1(y)}) rotate(${fx1(D.sp * a)})`); D.e.setAttribute("opacity", 1); });
      },
    };
    // ---- grenade_roll: a grenade rolled along the floor from the hand, then the blast (+ a glass panel blown out, + crowd kills)
    // { type: "grenade_roll", from: { actor, hand? (1) } | [x, y] (the release point), to: [x, y] (where it stops — on the floor), at
    //   (release), dur? (0.9 s rolling), fuse? (the bang; default at + dur + 0.5), s? (figure px/unit; default the plate scale at to),
    //   size? (fireball px; default 70 × s), glass?: { pane | box, from?, n?, fall?, ground? } (a glass_burst at the bang — "the rail panel
    //   blows out"), kill?: explosion kill { r, r2, … } | true, smoke? (s, 4), color? } — the grenade (agent A's prop: green, the spoon
    //   flies off at the release) skids, bounces, rolls slowing and wobbles to a stop, then the explosion (with its own crowd kill).
    OBJ.grenade_roll = {
      make: (g, o, id) => {
        const S = o._stage, E = { G: el("g", {}, g) };
        toFront(g, o);
        E.n = el("g", {}, E.G); E.spin = el("g", {}, E.n);
        if (H.PROPS && H.PROPS.grenade) H.PROPS.grenade(E.spin, { centered: true, pin: false, lever: false, color: o.color });
        else { el("circle", { cx: 0, cy: 0, r: 2.8, fill: o.color || "#55703a", stroke: INK, "stroke-width": 0.75 }, E.spin); }
        E.lever = pth(E.G, "M0,0 L1.3,0.2 C1.9,1.6 1.8,3.8 1.3,5.2", "none", 0.75, { stroke: "#8c9399", opacity: 0 });
        E.shadow = el("ellipse", { rx: 3, ry: 0.8, fill: "#000", opacity: 0 }, E.G);
        const to = o.to || [960, 900], s = o.s || (S ? scaleAt(S.plate, to[1], to[0]) : 1), fuse = o.fuse ?? (o.at ?? 0) + (o.dur ?? 0.9) + 0.5;
        E.s = s; E.fuse = fuse;
        if (S) {
          subObj(S, g, { type: "explosion", x: to[0], y: to[1] - (o.size ?? 70 * s) * 0.35, at: fuse, size: o.size ?? 70 * s, debris: 10, smoke: o.smoke ?? 4, seed: o.seed, ...(o.kill ? { kill: o.kill === true ? { y: to[1] } : { y: to[1], ...o.kill } } : {}) }, true);
          if (o.glass) subObj(S, g, { type: "glass_burst", at: fuse - 0.02, craze: 0.02, ...o.glass }, true);
        }
        return E;
      },
      draw: (E, o, t, on, S) => {
        const a = t - (o.at ?? 0), s = E.s, show = on && a >= 0 && t < E.fuse;
        E.G.setAttribute("opacity", show ? 1 : 0); if (!show) return;
        const to = o.to || [960, 900];
        let from = Array.isArray(o.from) ? o.from : null;
        if (!from && o.from && o.from.actor) { const A = S.actors[o.from.actor]; if (A && A.handPx) { if (!E.from || a < 0.02) E.from = (A.handPx[o.from.hand ?? 1] || A.handPx[1]).slice(); from = E.from; } }
        from = from || [to[0] - 200, to[1]];
        const dur = o.dur ?? 0.9, u = clamp(a / dur, 0, 1), e = 1 - Math.pow(1 - u, 2.2), r = 2.8 * 1.3 * s;
        const x = lerp(from[0], to[0], e), drop = Math.max(0, (from[1]) - (to[1] - r)), yb = to[1] - r - Math.max(0, 1 - a / 0.18) * Math.abs(drop) * (1 - Math.min(1, a / 0.18)) * 0;
        const bounce = Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u) * 8 * s * (u < 0.5 ? 1 : 0), y0 = a < 0.15 ? lerp(from[1], to[1] - r, (a / 0.15) * (a / 0.15)) : yb - bounce;
        const dist = Math.abs(x - from[0]), rot = (dist / Math.max(1, r)) * (180 / Math.PI) * Math.sign(to[0] - from[0] || 1) + (u >= 1 ? Math.sin((a - dur) * 18) * 10 * Math.exp(-(a - dur) * 5) : 0);
        E.n.setAttribute("transform", `translate(${fx1(x)},${fx1(y0)}) scale(${fx3(s)})`); E.spin.setAttribute("transform", `rotate(${fx1(rot)})`);
        E.shadow.setAttribute("cx", fx1(x)); E.shadow.setAttribute("cy", fx1(to[1])); E.shadow.setAttribute("rx", fx1(3.4 * s)); E.shadow.setAttribute("ry", fx1(0.9 * s)); E.shadow.setAttribute("opacity", 0.3);
        // the spoon pinging off at the release
        if (a < 0.6) { const lx = from[0] + 30 * s * a * Math.sign(from[0] - to[0] || -1), ly = from[1] - 40 * s * a + 120 * s * a * a; E.lever.setAttribute("transform", `translate(${fx1(lx)},${fx1(ly)}) rotate(${fx1(a * 900)}) scale(${fx3(s * 1.3)})`); E.lever.setAttribute("opacity", 1); } else E.lever.setAttribute("opacity", 0);
        void bounce;
      },
    };
    // ---- collapse: an opening buried — a steel door frame brought down (kind "frame") or a tunnel mouth caving in (kind "tunnel")
    // { type: "collapse", box: [x0, y0, x1, y1] (the opening: y1 = its floor), at, kind?: "frame" | "tunnel", fill? (0..1 of the opening
    //   the heap buries, 1), arch?: true (tunnel: the top is a half-ellipse), dur? (s the heap takes to rise, 1.4), slabs? (n, 9),
    //   beams? (frame: 3 steel I-beams), charge?: [x, y] | false (a fireball where the charge sits, at `at`), color? (concrete #8d8a84;
    //   frame steel #5d646b), dust? (s, 5), toward?: true (the dust rolls at the camera, growing), seed?, layer?: "actors" + z }
    //   Slabs break off the top edge one after another and fall with gravity, turning, onto the heap; the heap rises with a bumpy top
    //   and settles; a roaring dust cloud bursts out of the opening and hangs. Pair with `fx.shake` (a collapse: allowed) + sfx.
    OBJ.collapse = {
      make: (g, o, id) => {
        const S = o._stage, E = { G: el("g", {}, g), id: uid("co") }, [x0, y0, x1, y1] = o.box || [800, 500, 1100, 900], W = x1 - x0, Hh = y1 - y0, r = rng(hash("co" + (o.seed ?? 1))), tun = o.kind === "tunnel";
        const col = o.color || "#8d8a84", defs = el("defs", {}, E.G);
        Object.assign(E, { x0, y0, x1, y1, W, Hh });
        if (o.charge && S) subObj(S, g, { type: "explosion", x: o.charge[0], y: o.charge[1], at: o.at ?? 0, size: Math.min(W, Hh) * 0.35, debris: 8, smoke: 2, seed: o.seed }, true);
        E.heap = pth(E.G, "M0,0", shadeHex(col, 0.82), 3);
        E.heapTop = pth(E.G, "M0,0", "none", 0, { stroke: shadeHex(col, 1.18), "stroke-width": 5, "stroke-linecap": "round", opacity: 0.8 });
        E.heapRocks = pth(E.G, "M0,0", shadeHex(col, 0.62), 1.6);
        E.crack = pth(E.G, "M0,0", "none", 0, { stroke: "#1c1a18", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 });
        E.bumps = Array.from({ length: 9 }, () => r());
        E.rocks = Array.from({ length: 30 }, () => ({ u: r(), v: r(), s: 0.025 + r() * 0.05, rot: r() * 90 })); E.ck = Array.from({ length: 9 }, () => r());
        const n = o.slabs ?? (tun ? 11 : 7);
        E.slabs = Array.from({ length: n }, (_, i) => { const sw = W * (tun ? 0.13 + r() * 0.12 : 0.09 + r() * 0.1), sh = sw * (0.5 + r() * 0.35), j = () => (r() - 0.5) * 0.18;
          const pts = [[-0.5 + j(), -0.5], [0.1 + j(), -0.55], [0.5, -0.45 + j()], [0.52, 0.2 + j()], [0.45, 0.5], [-0.2 + j(), 0.55], [-0.5, 0.3 + j()]].map(([u, v]) => [u * sw, v * sh]);
          const g2 = el("g", { opacity: 0 }, E.G), c0 = shadeHex(col, i % 3 === 0 ? 0.78 : 0.9);
          pth(g2, polyD(pts), c0, 2.6); pth(g2, `M${pa(pts[0])} L${pa(pts[1])} L${pa(pts[2])} L${fx1(pts[2][0] - sw * 0.06)},${fx1(pts[2][1] + sh * 0.18)} L${fx1(pts[0][0] + sw * 0.05)},${fx1(pts[0][1] + sh * 0.18)} Z`, shadeHex(col, 1.12), 0);
          el("path", { d: `M${fx1(-sw * 0.3)},${fx1(sh * 0.1)} l${fx1(sw * 0.45)},${fx1(-sh * 0.05)} M${fx1(sw * 0.38)},${fx1(-sh * 0.1)} l${fx1(sw * 0.2)},${fx1(-sh * 0.25)}`, stroke: "#4a3a2c", "stroke-width": 2, "stroke-linecap": "round" }, g2);
          return { e: g2, u: (i + 0.5) / n + (r() - 0.5) * 0.08, del: i * 0.09 + r() * 0.12, rot0: (r() - 0.5) * 20, spin: (r() - 0.5) * 380, sh, rest: r() }; });
        E.beams = o.kind === "frame" || !tun ? Array.from({ length: o.beams ?? 3 }, (_, i) => { const L = W * (1.05 + r() * 0.2), th = Math.max(8, W * 0.06); const g2 = el("g", { opacity: 0 }, E.G); pth(g2, `M${fx1(-L / 2)},${fx1(-th / 2)} L${fx1(L / 2)},${fx1(-th / 2)} L${fx1(L / 2)},${fx1(th / 2)} L${fx1(-L / 2)},${fx1(th / 2)} Z`, o.steel || "#5d646b", 2.6); el("path", { d: `M${fx1(-L / 2)},${fx1(-th * 0.25)} L${fx1(L / 2)},${fx1(-th * 0.25)} M${fx1(-L / 2)},${fx1(th * 0.25)} L${fx1(L / 2)},${fx1(th * 0.25)}`, stroke: "#3a3f44", "stroke-width": 1.6 }, g2); return { g: g2, del: 0.05 + i * 0.16, a0: (i % 2 ? -1 : 1) * (8 + r() * 10), a1: (i % 2 ? 1 : -1) * (14 + r() * 18), yr: 0.25 + i * 0.22 + r() * 0.1, th }; }) : [];
        const dg = puffGrad(defs, tun ? "#a39d93" : "#9a948b", E.id + "d"), dg2 = puffGrad(defs, "#6e6962", E.id + "d2");
        E.dust = Array.from({ length: 22 }, (_, i) => ({ e: el("circle", { r: 1, fill: i % 3 ? dg : dg2, opacity: 0 }, E.G), u: r(), v: r(), k: i / 22, dx: r() - 0.5 }));
        E.grit = pth(E.G, "M0,0", "none", 0, { stroke: "#5a5650", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0 });
        return E;
      },
      draw: (E, o, t, on, S) => {
        if (o.layer !== "back" && o.layer !== "front") { adopt(E, o, S); o._z = o.z ?? E.y1 + 1; } // above the plate's occluders in the opening
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const a = t - (o.at ?? 0), { x0, y0, x1, y1, W, Hh } = E, tun = o.kind === "tunnel", dur = o.dur ?? 1.4, fill = o.fill ?? 1, G = 2600 * (Hh / 400);
        const hu = a < 0 ? 0 : smooth(clamp((a - 0.15) / dur, 0, 1)), top = y1 - Hh * fill * hu * 1.02;
        // the heap: a bumpy mound across the opening (wider than it at the foot), rising
        if (hu > 0.001) {
          let d = `M${fx1(x0 - W * 0.12)},${fx1(y1)} `; const N = E.bumps.length;
          for (let i = 0; i <= N; i++) { const u = i / N, x = lerp(x0 - W * 0.06, x1 + W * 0.06, u), edge = Math.pow(Math.sin(u * Math.PI), 0.35), yy = y1 - (y1 - top) * edge - (E.bumps[i % N] - 0.5) * Hh * 0.08 * hu; d += `L${fx1(x)},${fx1(Math.min(y1, yy))} `; }
          E.heap.setAttribute("d", d + `L${fx1(x1 + W * 0.12)},${fx1(y1)} Z`);
          E.heapTop.setAttribute("d", d.replace(/^M[^L]*L/, "M").replace(/ L[^L]*$/, ""));
          let rk = ""; for (const R of E.rocks) { const x = lerp(x0, x1, R.u), yy = lerp(y1, top, R.v * 0.85), sz = R.s * W * Math.min(1, hu * 1.5); if (yy > top + sz) rk += polyD([[x - sz, yy - sz * 0.4], [x + sz * 0.6, yy - sz * 0.7], [x + sz, yy + sz * 0.3], [x - sz * 0.5, yy + sz * 0.6]]); }
          E.heapRocks.setAttribute("d", rk || "M0,0");
        } else { E.heap.setAttribute("d", "M0,0"); E.heapRocks.setAttribute("d", "M0,0"); E.heapTop.setAttribute("d", "M0,0"); }
        // the top edge splitting just before it comes down: a jagged crack running across
        if (a > -0.05 && a < 1.2) { let d = `M${fx1(x0)},${fx1(y0 + Hh * 0.04)} `; E.ck.forEach((v, i) => { d += `L${fx1(lerp(x0, x1, (i + 1) / (E.ck.length + 1)))},${fx1(y0 + Hh * (0.02 + 0.08 * v))} `; }); d += `L${fx1(x1)},${fx1(y0 + Hh * 0.05)}`; E.crack.setAttribute("d", d); E.crack.setAttribute("opacity", fx3(Math.min(1, (a + 0.05) / 0.08) * (1 - clamp((a - 0.6) / 0.6, 0, 1)))); } else E.crack.setAttribute("opacity", 0);
        // slabs from the top edge (tunnel: along the arch), falling under gravity, turning, landing on the heap
        E.slabs.forEach((P) => {
          const b = a - P.del; if (b < 0) { P.e.setAttribute("opacity", 0); return; }
          const x = lerp(x0 + W * 0.05, x1 - W * 0.05, clamp(P.u, 0, 1)), arc = tun && o.arch !== false ? Math.sin(clamp(P.u, 0, 1) * Math.PI) : 1, ys = y0 + (tun ? (1 - arc) * Hh * 0.35 : 0) + P.sh * 0.5;
          const yl = Math.max(ys, y1 - Hh * fill * 0.85 * (0.5 + 0.5 * P.rest) - P.sh * 0.3), tl = Math.sqrt(2 * Math.max(1, yl - ys) / G);
          const fall = b < tl, y = fall ? ys + 0.5 * G * b * b : yl + (b - tl < 0.25 ? -Math.sin(((b - tl) / 0.25) * Math.PI) * P.sh * 0.15 : 0);
          const rot = P.rot0 + P.spin * Math.min(b, tl) + (fall ? 0 : 0);
          P.e.setAttribute("transform", `translate(${fx1(x + (fall ? 0 : P.rest * 4))},${fx1(y)}) rotate(${fx1(rot)})`); P.e.setAttribute("opacity", 1);
        });
        // beams (frame): the lintel tears loose and the steel drops across the doorway at angles
        E.beams.forEach((B) => { const b = a - B.del; if (b < 0) { B.g.setAttribute("opacity", 0); return; } const yl = y1 - Hh * fill * B.yr * 0.9, ys = y0 + B.th, tl = Math.sqrt(2 * Math.max(1, yl - ys) / G), u = clamp(b / tl, 0, 1), y = b < tl ? ys + 0.5 * G * b * b : yl, ang = lerp(B.a0, B.a1, smooth(u)) + (b >= tl && b - tl < 0.3 ? Math.sin((b - tl) * 30) * 2 * (1 - (b - tl) / 0.3) : 0);
          B.g.setAttribute("transform", `translate(${fx1((x0 + x1) / 2)},${fx1(y)}) rotate(${fx1(ang)})`); B.g.setAttribute("opacity", 1); });
        // dust: bursts out of the opening (toward the camera: growing), rolls along the floor and hangs
        const life = o.dust ?? 5;
        E.dust.forEach((P) => { const b = a - 0.05 - P.k * 0.6; if (b < 0 || b > life) { P.e.setAttribute("opacity", 0); return; } const u = b / life, g2 = 1 - Math.exp(-b * 2.2), tw = o.toward !== false;
          const x = lerp(x0, x1, P.u) + P.dx * W * 0.9 * g2, y = lerp(y0 + Hh * 0.4, y1, P.v) - g2 * Hh * 0.15 + (tw ? g2 * Hh * 0.1 : 0), rr = (0.08 + 0.32 * Math.sqrt(g2)) * Math.max(W, Hh) * (tw ? 1 + 0.6 * g2 : 1);
          P.e.setAttribute("cx", fx1(x)); P.e.setAttribute("cy", fx1(y)); P.e.setAttribute("r", fx1(rr)); P.e.setAttribute("opacity", fx3(0.8 * Math.min(1, b / 0.15) * (1 - u))); });
        if (a >= 0 && a < 2.2) { let d = ""; for (let i = 0; i < 14; i++) { const u = ((i * 0.37 + a * 0.9) % 1), x = lerp(x0, x1, (i * 0.618) % 1), y = y0 + u * Hh; d += `M${fx1(x)},${fx1(y)} l0,${fx1(Hh * 0.03)} `; } E.grit.setAttribute("d", d); E.grit.setAttribute("opacity", fx3(0.8 * (1 - a / 2.2))); } else E.grit.setAttribute("opacity", 0);
      },
    };

    // ================================================================ 7. heli_cabin — inside the helicopter, looking across at the open door
    // { type: "vehicle", kind: "heli_cabin", id, x? (960), y? (the far wall's floor line on the stage, 760), s? (default: fills the frame
    //   width), door?: 0..1 | [[t, 0..1]] (the far-side sliding door: 1 = open — the plate is the view out: the night city), cabinLight?:
    //   "red" (default) | "white" | "off", run?: true (default: the airframe vibrates; false = still), bob?: px (the cabin rises and falls
    //   against the view, 4), rope?: true (the fast-rope bag + bar over the door) } — the far wall (quilted panels, the troop bench with
    //   red webbing, a small window, the door opening onto the plate), the ceiling (grab rail, the red dome light), the ribbed floor,
    //   dark near pillars at both edges. Seats: bench1..bench4 (on the far bench, facing the camera — the front view), door (sitting
    //   on the sill, side-on, legs out), near1 / near2 (sitting on the near side, seen from behind: drawn in front). A pose step on a
    //   rider replaces the seat pose (a tablet in the lap: arms posed + a `tablet_ui { follow }` or a `screen`).
    const HC = { W: 470 };
    const hcSit = (view) => ({ view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-13, -17] }, { ik: [13, -17] }] });
    VEH.heli_cabin = { L: 520, color: "#22272b", wheels: [], glassFill: "#000", glassAlpha: 0, vib: 0.25,
      seats: { bench1: [-172, -36], bench2: [-122, -36], bench3: [148, -36], bench4: [192, -36], door: [10, -4], near1: [-96, 44], near2: [70, 44] },
      front: ["near1", "near2"], seatPose: { bench1: hcSit("front"), bench2: hcSit("front"), bench3: hcSit("front"), bench4: hcSit("front"), door: "sit_chair", near1: hcSit("back"), near2: hcSit("back") },
      body: "M-300,-300 L300,-300 L300,120 L-300,120 Z", glass: "M-212,-206 L212,-206 L212,56 L-212,56 Z", light: [0, -400], exhaust: [0, -400],
      posAt(o, t, x, y) { const b = o.bob ?? 4, ph = (hash(String(o.id || "hc")) % 100) / 15; return [o.x ?? 960, (o.y ?? 540 + 82 * (o.s || 1920 / HC.W)) + b * (Math.sin(t * 1.6 + ph) * 0.7 + Math.sin(t * 0.7 + ph * 2) * 0.4)]; },
      make(V, o, P) {
        const B = V.body, cl = o.cabinLight ?? "red", id = uid("hc"), defs = el("defs", {}, B);
        if (o.s == null) o.s = 1920 / HC.W; // fills the frame width
        // the near frame (front): pillars at the edges, a ceiling lip, the floor lip, a seat-back silhouette bottom left
        el("path", { d: "M-212,-206 L212,-206 L212,-196 L-212,-196 Z", fill: "#15181b" }, B);
        P("M-262,-260 L-196,-260 L-206,60 L-262,60 Z M262,-260 L196,-260 L206,60 L262,60 Z", "#1b1f22", 3);
        el("path", { d: "M-226,-240 L-214,40 M226,-240 L214,40", stroke: "#2e3438", "stroke-width": 4 }, B);
        P("M-212,40 L212,40 L212,80 L-212,80 Z", "#191c1f", 2);
        P("M-212,-28 Q-206,-50 -186,-52 L-150,-52 Q-136,-50 -134,-36 L-130,60 L-212,60 Z", "#2a2f33", 2.6);
        el("path", { d: "M-196,-44 L-196,52 M-168,-46 L-166,52", stroke: "#6e2b21", "stroke-width": 3 }, B);
        // the back layer: everything across the cabin
        V.back = el("g", {}, null); V.backIn = el("g", {}, V.back); const BI = V.backIn;
        const wall = "#363d43", dark = "#262b30";
        el("path", { d: "M-230,-206 L230,-206 L230,0 L-230,0 Z M-60,-150 L110,-150 L110,0 L-60,0 Z M140,-122 L188,-122 L188,-80 L140,-80 Z", fill: wall, "fill-rule": "evenodd", stroke: INK, "stroke-width": 2 }, BI);
        let rib = ""; for (let x = -220; x <= 220; x += 36) if (x < -64 || x > 114) rib += `M${x},-200 L${x},-6 `;
        el("path", { d: rib, stroke: "#2b3136", "stroke-width": 2.4 }, BI);
        let quilt = ""; for (let y = -190; y < -60; y += 22) quilt += `M-226,${y} L-64,${y} M114,${y} L226,${y} `;
        el("path", { d: quilt, stroke: "#434b52", "stroke-width": 1.4, "stroke-dasharray": "3 4" }, BI);
        el("path", { d: "M-230,-60 L-60,-60 L-60,0 L-230,0 Z M110,-60 L230,-60 L230,0 L110,0 Z", fill: dark }, BI);
        // the door opening: rails top and bottom, the slid-back door panel, the sill
        el("path", { d: "M-64,-154 L114,-154 L114,-150 L-64,-150 Z M-64,0 L114,0 L114,6 L-64,6 Z", fill: "#14171a" }, BI);
        const dc = el("clipPath", { id: id + "dc" }, defs); el("rect", { x: -60, y: -150, width: 170, height: 150 }, dc);
        V.hcDoor = el("g", {}, el("g", { "clip-path": `url(#${id}dc)` }, BI)); pth(V.hcDoor, "M-60,-150 L110,-150 L110,0 L-60,0 Z", "#3f474e", 2.4); pth(V.hcDoor, "M-30,-130 L50,-130 L50,-92 L-30,-92 Z", "#16202a", 2); el("path", { d: "M80,-80 L96,-80", stroke: INK, "stroke-width": 4, "stroke-linecap": "round" }, V.hcDoor);
        el("path", { d: "M-226,-170 L-60,-170 M114,-170 L226,-170", stroke: "#8a9298", "stroke-width": 4, "stroke-linecap": "round" }, BI); // grab rails
        // troop benches: frame, seat pan, red webbing backs
        for (const [x0, x1] of [[-222, -66], [116, 224]]) {
          el("path", { d: `M${x0},-118 L${x1},-118 L${x1},-48 L${x0},-48 Z`, fill: "#2f353a", stroke: "#0c0e10", "stroke-width": 1.6 }, BI);
          let web = ""; for (let x = x0 + 8; x < x1; x += 12) web += `M${x},-114 L${x},-50 `; el("path", { d: web + `M${x0},-100 L${x1},-100 M${x0},-74 L${x1},-74`, stroke: "#7a2f24", "stroke-width": 2.4 }, BI);
          el("path", { d: `M${x0 - 2},-44 L${x1 + 2},-44 L${x1 + 2},-34 L${x0 - 2},-34 Z`, fill: "#4a5258", stroke: "#0c0e10", "stroke-width": 1.6 }, BI);
          el("path", { d: `M${x0 + 10},-34 L${x0 + 6},0 M${x1 - 10},-34 L${x1 - 6},0`, stroke: "#5d646b", "stroke-width": 3 }, BI);
        }
        // the ceiling: panels, the dome light, the fast-rope bar over the door
        el("path", { d: "M-230,-230 L230,-230 L230,-206 L-230,-206 Z", fill: "#1d2226" }, BI);
        if (o.rope !== false) { el("path", { d: "M-20,-200 L80,-200", stroke: "#2a2e31", "stroke-width": 7, "stroke-linecap": "round" }, BI); el("path", { d: "M10,-198 L10,-176 Q10,-170 18,-170 L44,-170 Q52,-170 52,-176 L52,-198", fill: "#3a3a30", stroke: "#0c0e10", "stroke-width": 1.6 }, BI); }
        V.hcLamp = el("path", { d: "M-140,-206 L-110,-206 L-114,-198 L-136,-198 Z", fill: cl === "white" ? "#fffbe6" : cl === "red" ? "#ff6a4a" : "#3a3f44" }, BI);
        // the floor: ribbed, tie-down rings
        el("path", { d: "M-230,0 L230,0 L230,56 L-230,56 Z", fill: "#202427" }, BI);
        let fl = ""; for (let y = 8; y < 56; y += 10) fl += `M-226,${y} L226,${y} `; el("path", { d: fl, stroke: "#2c3135", "stroke-width": 2 }, BI);
        for (const x of [-150, -40, 80, 180]) el("circle", { cx: x, cy: 22, r: 4, fill: "none", stroke: "#6b7278", "stroke-width": 2 }, BI);
        // the cabin light: a soft red (or white) wash over the inside
        if (cl !== "off") V.hcGlow = el("ellipse", { cx: -125, cy: -150, rx: 260, ry: 190, fill: grad(defs, id + "g", "radialGradient", [[0, cl === "white" ? "#fff6dc" : "#ff4a36", 0.55], [1, cl === "white" ? "#fff6dc" : "#ff4a36", 0]]), opacity: 0.6 }, BI);
      },
      draw(V, o, t, k) {
        const vib = o.run === false ? 0 : Math.sin(t * 61) * 0.35 + Math.sin(t * 37) * 0.25;
        V.body.setAttribute("transform", `translate(0,${fx1(vib)})`); V.backIn.setAttribute("transform", `translate(0,${fx1(vib)})`);
        V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0);
        const dv = clamp(kv(o.door, t, 1), 0, 1);
        V.hcDoor.setAttribute("transform", `translate(${fx1(-170 * smooth(dv))},0)`);
        if (V.hcGlow) V.hcGlow.setAttribute("opacity", fx3(0.55 + 0.05 * Math.sin(t * 2.1)));
        V.light.setAttribute("opacity", 0); V.glow.setAttribute("opacity", 0);
      },
    };
    // ==== C32 MORE
  }
  // ---- H2-E032 engine pass C END
  // ---- H2-E031 engine pass C (warehouse + ballpark, 2026-11-10)
  // Guides: pipeline/h2/guide/set-pieces.md "H2-E031 (baseball, agent C)" (rack_fold, net_booth, speed_sign, batting_cage,
  // floodlight_tower, mown_letters, roller_gate), guide/vehicles.md "H2-E031 (agent C)" (reach_truck). Additive: new object types and a
  // new vehicle kind only; the mount hook is chained on H2_E025.mount and does nothing in shots without a rack_fold.
  {
    const UM = 57; // rig units per metre (a person = 100 u ≈ 1.75 m)
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const PT = (p) => `${q1(p[0])},${q1(p[1])}`;
    const pth31 = (parent, d, fill, w, extra) => el("path", Object.assign({ d, fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, extra || {}), parent);
    const kv31 = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    let UID31 = 0; const uid31 = (p) => `c31${p}${++UID31}`;
    if (!OBJ.__layer31) Object.defineProperty(OBJ, "__layer31", { value: { make: () => ({}), draw: () => {} }, enumerable: false });
    // ================================================================ 1. rack_fold — the Day 27 mass kill (a run of 12 m pallet racks folds over the aisle)
    // { type: "rack_fold", id, from: [x, y], to: [x, y] (the run's AISLE-SIDE foot line on the floor, near end → far end), s?: [sFrom, sTo]
    //   (px per rig unit at the two ends; default the plate's ground), bays? (8), bay? (m, 2.7), h? (m, 12), levels? (5), depth? (m, 1.1),
    //   far?: [[x, y], [x, y]] (the opposite run's foot line, matched to from / to: the run falls toward it — a view DOWN the aisle) |
    //   toward?: [dx, dy] (screen px per rig unit at s = 1 for one unit across the aisle; default [0, 0.38] = toward the camera: side-on),
    //   aisle? (m, 3.2), hit?: t (the reach truck strikes the bent upright; nothing before it), strike? (upright index, 0 = the near
    //   end; default 0), lean? (s, 0.8: the creak before a bay goes), per_bay? (s, 0.24: the domino along the run), fall? (s, 1.35),
    //   knee? (0..1 of h, 0.28: where the uprights buckle), taped?: true (the struck upright bent like a knee, wrapped in yellow tape),
    //   bend? (m, 0.2: how far the taped knee sticks out), state?: "down" (the hill of steel: every bay folded, loads scattered — later
    //   shots), load?: "mixed" | "boxes" | "tins" | "water", spill?: false, tins? (per bay, 9), dust?: false, kill?: false, crowds?:
    //   [indexes], falls?: [styles], shake? (px, 7 | false), backfill?: true | "#color" (the dim next aisle behind the run, revealed as
    //   it falls — use it when the plate paints this run; else the plate must not paint it), beam? (#e8742a), upright? (#2f5f9e), seed?,
    //   layer? ("back" = no depth sort) }
    //   Each bay sorts with the actors by the ground its current shape covers: standing, people in front stay in front; falling, it
    //   comes down OVER the dead in the aisle (killed with the kill machinery as the steel passes 1.9 m above them, each its own fall,
    //   then buried). Points: `strike` (the taped knee), `top_near` / `top:<bay>` (on the top beam, for a figure standing on the run),
    //   `foot_near`, `heap:<bay>` (on the fallen heap).
    const RF = new WeakMap();
    const RF_LOADS = ["boxes", "water", "tins", "boxes", "water"];
    function rfGeo(o, S) {
      const c = RF.get(o); if (c && c.S === S) return c;
      const nb = Math.max(1, o.bays ?? 8), bayU = (o.bay ?? 2.7) * UM, H = (o.h ?? 12) * UM, lv = Math.max(1, o.levels ?? 5), dp = (o.depth ?? 1.1) * UM;
      const A = o.from || [400, 900], B = o.to || [900, 700];
      const sA = (o.s && o.s[0]) || scaleAt(S.plate, A[1], A[0]), sB = (o.s && o.s[1]) || scaleAt(S.plate, B[1], B[0]);
      const Lu = nb * bayU, aisle = (o.aisle ?? 3.2) * UM;
      const lineAt = (mu, a0, a1) => { const w0 = (1 - mu) / sA, w1 = mu / sB, W = w0 + w1; return [(a0[0] * w0 + a1[0] * w1) / W, (a0[1] * w0 + a1[1] * w1) / W, 1 / W]; };
      const tw = o.toward || [0, 0.38];
      const G = { S, nb, bayU, H, lv, dp, Lu, aisle, A, B, sA, sB, knee: H * (o.knee ?? 0.28), reach: (o.reach ?? (o.far ? (o.aisle ?? 3.2) + 1.2 : Math.max((o.aisle ?? 3.2) + 1.2, (o.h ?? 12) * 0.5))) * UM, strike: clamp(Math.round(o.strike ?? 0), 0, nb) };
      G.P = (mu) => lineAt(mu, A, B);
      G.C = (mu) => { const p = G.P(mu); if (o.far) { const q = lineAt(mu, o.far[0], o.far[1]); return [(q[0] - p[0]) / aisle, (q[1] - p[1]) / aisle]; } return [tw[0] * p[2], tw[1] * p[2]]; };
      // a local point (mu along the run 0..1, d across: + toward the aisle, h up; rig units) → stage px
      const persp = !o.far && o.persp !== false;
      G.pr = (mu, d, h) => { const p = G.P(mu), c = G.C(mu), gx = p[0] + d * c[0], gy = p[1] + d * c[1]; let sh = p[2]; if (persp && Math.abs(d) > 1e-6) sh = p[2] * scaleAt(S.plate, gy, gx) / Math.max(1e-6, scaleAt(S.plate, p[1], p[0])); return [gx, gy - h * sh]; };
      G.sAt = (mu) => G.P(mu)[2];
      RF.set(o, G); return G;
    }
    const rfR = (d, h, a) => { const c = Math.cos(a), s = Math.sin(a); return [d * c + h * s, -d * s + h * c]; };
    // the bay's pose at t: lower part turned th1 about the foot, upper part turned th2 about the front knee; slew = along-run drift
    // final shape of bay k: the lower part leans th1f into the aisle, the upper part comes down onto the floor at `reach` and crumples
    // (its length shortened to fit: the steel folds up like an accordion — "a hill of steel")
    function rfFinal(o, G, k) {
      const r = rng(hash("rf31" + (o.seed ?? 0) + ":" + k)), th1f = (50 + 14 * r()) * D2R, slew = (r() - 0.5) * 0.16, wob = r() * 6, R = G.reach * (0.88 + 0.24 * r());
      const K = rfR(0, G.knee, th1f), vd = R - K[0], vh = -K[1], Lf = Math.min(G.H - G.knee, Math.hypot(vd, vh));
      return { th1f, th2f: Math.atan2(vd, vh), cf: Lf / (G.H - G.knee), slew, wob, r: r() };
    }
    function rfPose(o, G, k, t) {
      const F = rfFinal(o, G, k);
      if (o.state === "down") return { th1: F.th1f, th2: F.th2f, c: F.cf, slew: F.slew, u: 1, done: true, imp: -1e9, cr: 1 };
      const T = rfTimes(o, G, k), thl = 5 * D2R;
      if (o.hit == null || t < T.l0) return { th1: 0, th2: 0, c: 1, slew: 0, u: 0, imp: T.imp, cr: 0 };
      if (t < T.f0) { const u = EASE.in(clamp((t - T.l0) / (T.f0 - T.l0), 0, 1)), cr = Math.sin((t - T.l0) * 23 + F.wob) * 0.6 * D2R * u; return { th1: thl * u * 0.7 + cr, th2: thl * u + cr, c: 1, slew: 0, u: 0, imp: T.imp, cr: 0 }; }
      const u = clamp((t - T.f0) / (T.imp - T.f0), 0, 1), u1 = Math.pow(u, 2.3), u2 = Math.pow(u, 1.9);
      let th1 = thl * 0.7 + (F.th1f - thl * 0.7) * u1, th2 = thl + (F.th2f - thl) * u2;
      if (t > T.imp) { const w = t - T.imp, b = Math.exp(-w * 5.5) * Math.sin(w * 17); th2 -= 3 * D2R * b; th1 -= 1.4 * D2R * b; }
      // once the top would go through the floor, the upper part crumples to keep its end on the floor
      const Kh = G.knee * Math.cos(th1), ch = Math.cos(th2) < -1e-3 ? Kh / -Math.cos(th2) / (G.H - G.knee) : 1;
      const c = clamp(Math.min(1, ch), F.cf, 1);
      return { th1, th2, c, slew: F.slew * u2, u, imp: T.imp, cr: clamp((1 - c) / Math.max(1e-3, 1 - F.cf), 0, 1) };
    }
    function rfTimes(o, G, k) {
      const lean = o.lean ?? 0.8, per = o.per_bay ?? 0.24, fall = o.fall ?? 1.35, dist = Math.max(0, Math.abs(k + 0.5 - G.strike) - 0.5);
      const f0 = (o.hit ?? 0) + lean + dist * per;
      return { l0: dist === 0 ? (o.hit ?? 0) + 0.05 : f0 - lean * 0.75, f0, imp: f0 + fall };
    }
    // a local bay point (along-bay a 0..1, d, h) through the bay pose → stage px (+ its ground shadow y for depth sorting)
    // zig = fold index for a post sample (the crumpled upper part zig-zags; beams / loads ride the straight compressed line + a jitter)
        function rfMap(G, k, P, a, d, h, zig, jit) {
      const mu = clamp((k + a) / G.nb + P.slew * (h / G.H) / G.nb, -0.2, 1.2);
      let dd, hh;
      if (h <= G.knee) [dd, hh] = rfR(d, h, P.th1);
      else {
        const K = rfR(0, G.knee, P.th1), c = P.c ?? 1, q = rfR(d, (h - G.knee) * c, P.th2); dd = K[0] + q[0]; hh = K[1] + q[1];
        if (c < 0.999 && (zig != null || jit != null)) { // crumpled steel: a few random kinks across the member (never a regular zig-zag)
          const cr = clamp((1 - c) / 0.6, 0, 1), A = 0.42 * UM * cr, px = Math.cos(P.th2), py = -Math.sin(P.th2);
          const off = zig != null ? (zig === 0 ? 0 : ((((Math.sin(zig * 12.9898 + k * 78.233 + a * 37.719 + d * 0.0131) * 43758.5453) % 1) + 1) % 1 - 0.5) * 2 * A) : (jit - 0.5) * 2 * A * 0.8;
          dd += px * off; hh += py * off * 0.6;
        }
      }
      return { p: G.pr(mu, dd, Math.max(0, hh)), mu, d: dd, h: Math.max(0, hh) };
    }
    function rfLoadsOf(o, G, k) {
      const r = rng(hash("rfL31" + (o.seed ?? 0) + ":" + k)), out = [], lvH = G.H / G.lv;
      for (let i = 0; i < G.lv; i++) for (let j = 0; j < 2; j++) {
        if (r() < 0.12) continue; // an empty slot here and there
        const kind = o.load && o.load !== "mixed" ? o.load : RF_LOADS[Math.floor(r() * RF_LOADS.length)];
        const h0 = i * lvH + (i ? 0.16 * UM : 0.1 * UM), hL = Math.min(lvH - 0.45 * UM, (1.1 + 0.5 * r()) * UM);
        out.push({ i, j, kind, a0: j ? 0.53 : 0.07, a1: j ? 0.93 : 0.47, h0, h1: h0 + 0.14 * UM + hL, rel: r() < (o.spill_frac ?? 0.4) ? (34 + 22 * r()) * D2R : 9, jit: r(), spin: (r() - 0.5) * 7, vx: r(), ph: r() });
      }
      return out;
    }
    // the falling loads: released from the bay when its upper part passes `rel`, ballistic under gravity, sliding to rest
    function rfSpill(o, G, k, L) {
      if (L._sp !== undefined) return L._sp;
      if (o.spill === false || L.h0 < G.knee) return (L._sp = null);
      let tr = null; const T = rfTimes(o, G, k);
      for (let t = T.f0; t <= T.imp; t += 1 / 120) if (rfPose(o, G, k, t).th2 >= L.rel) { tr = t; break; }
      if (tr == null) return (L._sp = null);
      const am = (L.a0 + L.a1) / 2, hm = (L.h0 + L.h1) / 2, dm = -G.dp * 0.5, P0 = rfPose(o, G, k, tr), P1 = rfPose(o, G, k, tr + 1 / 60);
      const m0 = rfMap(G, k, P0, am, dm, hm), m1 = rfMap(G, k, P1, am, dm, hm);
      const vd = (m1.d - m0.d) * 60 * 0.8, vh = (m1.h - m0.h) * 60 * 0.8, vm = (m1.mu - m0.mu) * 60 * 0.8 + (L.vx - 0.5) * 0.02;
      const g = 9.8 * UM, tl = (vh + Math.sqrt(vh * vh + 2 * g * m0.h)) / g;
      let vd2 = vd; const dEnd = m0.d + vd * tl * 1.35, dMax = G.reach + 0.6 * UM; if (dEnd > dMax) vd2 = (dMax - m0.d) / (tl * 1.35); if (m0.d + vd2 * tl < 0.3 * UM) vd2 = (0.3 * UM - m0.d) / tl;
      return (L._sp = { tr, mu0: m0.mu, d0: m0.d, h0: m0.h, vd: vd2, vh, vm, g, tl, a0: P0.th2 });
    }
    function rfSpillAt(SP, L, t) { // → { mu, d, h, rot (rad) }
      const w = t - SP.tr; if (w < 0) return null;
      if (w < SP.tl) return { mu: SP.mu0 + SP.vm * w, d: SP.d0 + SP.vd * w, h: SP.h0 + SP.vh * w - 0.5 * SP.g * w * w, rot: SP.a0 + L.spin * w, fly: true };
      const w2 = w - SP.tl, sl = (1 - Math.exp(-w2 * 4)) / 4, rest = SP.a0 + L.spin * SP.tl, flat = Math.round(rest / (Math.PI / 2)) * (Math.PI / 2) + (L.ph - 0.5) * 0.5;
      return { mu: SP.mu0 + SP.vm * SP.tl + SP.vm * 0.35 * sl, d: SP.d0 + SP.vd * SP.tl + SP.vd * 0.35 * sl, h: 0, rot: lerp(rest, flat, smooth(clamp(w2 / 0.35, 0, 1))), fly: false };
    }
    function rfMake(g, o) {
      const S = o._stage, E = { g: el("g", {}, g), bays: [], mounted: false }, defs = el("defs", {}, E.g);
      E.dustId = uid31("rfd"); const rg = el("radialGradient", { id: E.dustId }, defs);
      for (const [of, op] of [[0, 0.85], [0.55, 0.5], [1, 0]]) el("stop", { offset: of, "stop-color": o.dust_color || "#bdb5a6", "stop-opacity": op }, rg);
      E.back = el("g", {}, E.g);
      if (!S) return E;
      const G = rfGeo(o, S), nb = G.nb;
      if (o.backfill) { // the dim next aisle: a dark wall of racks seen through the gap the run leaves
        const col = typeof o.backfill === "string" ? o.backfill : "#3a434c", bh = (o.backfill_h ?? o.h ?? 12) * UM, top = [], bot = [];
        for (let i = 0; i <= 12; i++) { const mu = i / 12; bot.push(G.pr(mu, -G.dp * 1.2, 0)); top.push(G.pr(mu, -G.dp * 1.2, bh)); }
        pth31(E.back, polyD([...bot, ...top.reverse()]), col, 0, { opacity: 0.96 });
        let dl = ""; for (let i = 0; i <= nb; i++) { const mu = i / nb; dl += `M${PT(G.pr(mu, -G.dp * 2.4, 0))} L${PT(G.pr(mu, -G.dp * 2.4, bh))} `; }
        for (let l = 1; l <= G.lv; l++) if ((l * G.H) / G.lv <= bh) dl += `M${PT(G.pr(0, -G.dp * 2.4, (l * G.H) / G.lv))} L${PT(G.pr(1, -G.dp * 2.4, (l * G.H) / G.lv))} `;
        let bx = ""; const rb = rng(hash("rfB31" + (o.seed ?? 0)));
        for (let i = 0; i < nb; i++) for (let l = 0; l < G.lv; l++) for (const [a0, a1] of [[0.08, 0.46], [0.54, 0.92]]) { if (rb() < 0.25 || (l * G.H) / G.lv + 1.5 * UM > bh) continue; const h0 = (l * G.H) / G.lv + 0.15 * UM, h1 = h0 + (0.9 + 0.5 * rb()) * UM, dd = -G.dp * 2.4; bx += polyD([G.pr((i + a0) / nb, dd, h0), G.pr((i + a1) / nb, dd, h0), G.pr((i + a1) / nb, dd, h1), G.pr((i + a0) / nb, dd, h1)]); }
        pth31(E.back, bx, shadeHex(col, 1.18), 0, { opacity: 0.55 });
        pth31(E.back, dl, null, 0, { stroke: shadeHex(col, 0.7), "stroke-width": q2(Math.max(1, 5 * G.sAt(0.5))), opacity: 0.85 });
      }
      for (let k = 0; k < nb; k++) {
        const B = { g: el("g", {}, E.g), loads: rfLoadsOf(o, G, k) };
        B.backIn = pth31(B.g, "M0,0", null, 0, { stroke: INK }); B.backC = pth31(B.g, "M0,0", null, 0, { stroke: shadeHex(o.upright || "#2f5f9e", 0.62) });
        B.brace = pth31(B.g, "M0,0", null, 0, { stroke: shadeHex(o.upright || "#2f5f9e", 0.7), opacity: 0.85 });
        B.bbIn = pth31(B.g, "M0,0", null, 0, { stroke: INK }); B.bb = pth31(B.g, "M0,0", null, 0, { stroke: shadeHex(o.beam || "#e8742a", 0.7) });
        B.L = B.loads.map((L) => ({ pal: pth31(B.g, "M0,0", "#a07848", 1.2), face: pth31(B.g, "M0,0", L.kind === "boxes" ? "#c9a46c" : L.kind === "water" ? "#cfe0ea" : "#9aa3aa", 1.4), top: pth31(B.g, "M0,0", L.kind === "boxes" ? "#dcbd8a" : L.kind === "water" ? "#e4eff5" : "#b9c0c5", 1.2), det: pth31(B.g, "M0,0", null, 0, { stroke: L.kind === "tins" ? "#b8322a" : L.kind === "water" ? "#7fa7c2" : "#8c6a3c" }) }));
        B.fbIn = pth31(B.g, "M0,0", null, 0, { stroke: INK }); B.fb = pth31(B.g, "M0,0", null, 0, { stroke: o.beam || "#e8742a" });
        B.frIn = pth31(B.g, "M0,0", null, 0, { stroke: INK }); B.fr = pth31(B.g, "M0,0", null, 0, { stroke: o.upright || "#2f5f9e" });
        B.tape = pth31(B.g, "M0,0", null, 0, { stroke: "#f2c81e" });
        B.tins = Array.from({ length: o.spill === false || o.state === "down" ? 0 : o.tins ?? 9 }, () => ({ b: pth31(B.g, "M0,0", "#a9b1b7", 0.9), l: pth31(B.g, "M0,0", "#b8322a", 0) }));
        B.dust = Array.from({ length: o.dust === false || o.state === "down" ? 0 : 7 }, () => el("ellipse", { fill: `url(#${E.dustId})`, opacity: 0 }, B.g));
        E.bays.push(B);
      }
      E.flash = pth31(E.g, "M0,0", "#ffffff", 1.4, { opacity: 0 });
      return E;
    }
    function rfLayers(E, o, S) {
      if (E.mounted) return; E.mounted = true;
      E.bays.forEach((B) => { if (o.layer === "back") return; const lo = { type: "__layer31", z: 0 }, lg = el("g", {}, null); S.objs.push({ o: lo, g: lg, E: {}, sortable: true }); lg.appendChild(B.g); B.lo = lo; });
      if (o.layer !== "back") { const lo = { type: "__layer31", z: 0 }, lg = el("g", {}, null); S.objs.push({ o: lo, g: lg, E: {}, sortable: true }); lg.appendChild(E.flash); E.flo = lo; }
    }
    function rfDraw(E, o, t, on, S) {
      E.g.setAttribute("opacity", on ? 1 : 0);
      if (!S || !E.bays.length) return;
      rfLayers(E, o, S);
      const G = rfGeo(o, S), up = o.upright || "#2f5f9e";
      E.bays.forEach((B, k) => {
        B.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const P = rfPose(o, G, k, t), s = G.sAt((k + 0.5) / G.nb), lw = Math.max(0.8, 1.6 * s);
        // the struck upright: bent like a knee, snapping further at the hit
        const kneeU = (u) => { if (!(o.taped || o.strike != null) || u !== G.strike) return 0; const b0 = (o.bend ?? 0.2) * UM, hitU = o.hit != null && o.state !== "down" ? smooth(clamp((t - o.hit) / 0.16, 0, 1)) : o.state === "down" ? 1 : 0; return b0 + hitU * 0.55 * UM; };
        const post = (a, d) => { const ui = Math.round(k + a), kb = d === 0 ? kneeU(ui) : kneeU(ui) * 0.6, pts = [], lz = (G.H - G.knee) / 8;
          for (const h of [0, 0.7 * UM, 1.25 * UM, 2.1 * UM, G.knee]) { const bend = kb ? kb * Math.max(0, 1 - Math.abs(h - 1.25 * UM) / (0.95 * UM)) : 0; pts.push(rfMap(G, k, P, a, d + bend, h).p); }
          for (let i = 1; i <= 8; i++) pts.push(rfMap(G, k, P, a, d, G.knee + i * lz, i === 8 ? 0 : i + (a + (d ? 1 : 0)) % 2).p);
          return pts; };
        const poly = (pts) => "M" + pts.map(PT).join(" L") + " ";
        let bk = "", fr = "", br = "", fb = "", bb = "", zmax = -1e9;
        for (const a of [0, 1]) {
          const pf = post(a, 0), pb = post(a, -G.dp); fr += poly(pf); bk += poly(pb);
          // the upright frame's bracing (zig-zag between the front and back posts)
          const n = 7; for (let i = 0; i < n; i++) { const h0 = (i / n) * G.H, h1 = ((i + 1) / n) * G.H; br += `M${PT(rfMap(G, k, P, a, i % 2 ? 0 : -G.dp, h0).p)} L${PT(rfMap(G, k, P, a, i % 2 ? -G.dp : 0, h1).p)} `; }
          br += `M${PT(rfMap(G, k, P, a, 0, 0.12 * UM).p)} L${PT(rfMap(G, k, P, a, -G.dp, 0.12 * UM).p)} M${PT(rfMap(G, k, P, a, 0, G.H).p)} L${PT(rfMap(G, k, P, a, -G.dp, G.H).p)} `;
        }
        const jr = rng(hash("rfJ31" + k + ":" + (o.seed ?? 0))); for (let l = 1; l <= G.lv; l++) { const h = (l * G.H) / G.lv, j1 = jr(), j2 = jr(), j3 = jr(), j4 = jr(); fb += `M${PT(rfMap(G, k, P, 0, 0, h, null, j1).p)} L${PT(rfMap(G, k, P, 1, 0, h, null, j2).p)} `; bb += `M${PT(rfMap(G, k, P, 0, -G.dp, h, null, j3).p)} L${PT(rfMap(G, k, P, 1, -G.dp, h, null, j4).p)} `; }
        { const h = 0.12 * UM; fb += `M${PT(rfMap(G, k, P, 0, 0, h).p)} L${PT(rfMap(G, k, P, 1, 0, h).p)} `; }
        // depth sort: the ground this shape covers (the furthest point toward the aisle, dropped to the floor)
        for (const a of [0, 1]) for (const h of [0, G.knee, G.H]) { const m = rfMap(G, k, P, a, 0, h), gy = G.pr(m.mu, Math.max(0, m.d), 0)[1]; if (gy > zmax) zmax = gy; }
        const W = (e, d, w) => { e.setAttribute("d", d || "M0,0"); e.setAttribute("stroke-width", q2(w)); };
        W(B.backIn, bk, lw * 4.2); W(B.backC, bk, lw * 2.4); W(B.brace, br, lw * 0.75);
        W(B.bbIn, bb, lw * 3.4); W(B.bb, bb, lw * 2);
        W(B.fbIn, fb, lw * 4.4); W(B.fb, fb, lw * 2.8); W(B.frIn, fr, lw * 5); W(B.fr, fr, lw * 3.2);
        // tape round the knee of the struck upright
        let tp = "";
        for (const a of [0, 1]) { const ui = Math.round(k + a); if (o.taped && ui === G.strike) for (let i = 0; i < 5; i++) { const h = (0.55 + i * 0.3) * UM, bend = kneeU(ui) * Math.max(0, 1 - Math.abs(h - 1.25 * UM) / (0.95 * UM)); tp += `M${PT(rfMap(G, k, P, a, bend - 0.07 * UM, h - 0.08 * UM).p)} L${PT(rfMap(G, k, P, a, bend + 0.07 * UM, h + 0.08 * UM).p)} `; } }
        W(B.tape, tp, lw * 3.2);
        // the loads (on the rack, or flying / lying once released)
        B.loads.forEach((L, i) => {
          const R = B.L[i], SP = rfSpill(o, G, k, L), fl = SP ? rfSpillAt(SP, L, o.state === "down" ? 99 : t) : null;
          let face, top, pal, det = "";
          if (fl) { // free body: its front face as a turned box at its place, the pallet under it
            const sc = G.sAt(clamp(fl.mu, 0, 1)), c = G.pr(clamp(fl.mu, -0.2, 1.2), fl.d, fl.h + (L.h1 - L.h0) * 0.5 * (fl.fly ? 1 : 0.6)), pA = G.P(k / G.nb), pB = G.P(Math.min(1, (k + 1) / G.nb)), w = (L.a1 - L.a0) * Math.hypot(pB[0] - pA[0], pB[1] - pA[1]), hh = (L.h1 - L.h0) * sc * (fl.fly ? 1 : 0.6);
            const ww = Math.max(w, (L.a1 - L.a0) * G.bayU * sc * 0.35), cs = Math.cos(fl.rot), sn = Math.sin(fl.rot), pt = (x, y) => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs];
            face = polyD([pt(-ww / 2, -hh / 2), pt(ww / 2, -hh / 2), pt(ww / 2, hh / 2), pt(-ww / 2, hh / 2)]);
            top = "M0,0"; pal = fl.fly ? "M0,0" : polyD([pt(-ww / 2, hh / 2), pt(ww / 2, hh / 2), pt(ww / 2, hh / 2 + 0.12 * UM * sc), pt(-ww / 2, hh / 2 + 0.12 * UM * sc)]);
            if (L.kind === "boxes") det = `M${PT(pt(0, -hh / 2))} L${PT(pt(0, hh / 2))} M${PT(pt(-ww / 2, -hh * 0.1))} L${PT(pt(ww / 2, -hh * 0.1))}`;
            else if (L.kind === "tins") det = `M${PT(pt(-ww / 2, -hh * 0.15))} L${PT(pt(ww / 2, -hh * 0.15))} M${PT(pt(-ww / 2, hh * 0.25))} L${PT(pt(ww / 2, hh * 0.25))}`;
            else det = [-0.3, 0, 0.3].map((x) => `M${PT(pt(x * ww, -hh / 2))} L${PT(pt(x * ww, hh / 2))}`).join(" ");
          } else {
            const q = (a, d, h) => rfMap(G, k, P, a, d, h, null, L.jit).p, d0 = -0.04 * UM, d1 = -G.dp * 0.94, hp = L.h0 + 0.14 * UM;
            pal = polyD([q(L.a0, d0, L.h0), q(L.a1, d0, L.h0), q(L.a1, d0, hp), q(L.a0, d0, hp)]);
            const f = [q(L.a0, d0, hp), q(L.a1, d0, hp), q(L.a1, d0, L.h1), q(L.a0, d0, L.h1)], tq = [q(L.a0, d0, L.h1), q(L.a1, d0, L.h1), q(L.a1, d1, L.h1), q(L.a0, d1, L.h1)];
            if (P.cr > 0.01) { const cx = (f[0][0] + f[2][0]) / 2, cy = (f[0][1] + f[2][1]) / 2, an = (L.jit - 0.5) * 1.3 * P.cr, cs = Math.cos(an), sn = Math.sin(an), rot = (q0) => [cx + (q0[0] - cx) * cs - (q0[1] - cy) * sn, cy + (q0[0] - cx) * sn + (q0[1] - cy) * cs]; for (let m = 0; m < 4; m++) f[m] = rot(f[m]); }
            face = polyD(f);
            const ar = (Q) => { let s2 = 0; for (let m = 0; m < 4; m++) { const a2 = Q[m], b2 = Q[(m + 1) % 4]; s2 += a2[0] * b2[1] - b2[0] * a2[1]; } return s2; };
            top = ar(tq) * ar(f) > 0 ? polyD(tq) : "M0,0";
            const mid = (a, h) => q(lerp(L.a0, L.a1, a), d0, lerp(hp, L.h1, h));
            if (L.kind === "boxes") det = `M${PT(mid(0.5, 0))} L${PT(mid(0.5, 1))} M${PT(mid(0, 0.5))} L${PT(mid(1, 0.5))}`;
            else if (L.kind === "tins") det = [0.22, 0.55, 0.88].map((h) => `M${PT(mid(0, h))} L${PT(mid(1, h))}`).join(" ");
            else det = [0.2, 0.4, 0.6, 0.8].map((a) => `M${PT(mid(a, 0.04))} L${PT(mid(a, 0.96))}`).join(" ");
          }
          R.pal.setAttribute("d", pal); R.face.setAttribute("d", face); R.top.setAttribute("d", top); R.det.setAttribute("d", det || "M0,0");
          R.det.setAttribute("stroke-width", q2(L.kind === "tins" ? lw * 1.6 : lw * 0.9)); R.face.setAttribute("stroke-width", q2(Math.max(0.6, lw * 0.9))); R.top.setAttribute("stroke-width", q2(Math.max(0.5, lw * 0.7))); R.pal.setAttribute("stroke-width", q2(Math.max(0.5, lw * 0.6)));
        });
        // tins bursting out at the impact: bounce and roll along the aisle floor
        const imp = P.imp, rr = rng(hash("rfT31" + (o.seed ?? 0) + ":" + k));
        B.tins.forEach((T, i) => {
          const a = rr(), dd = (0.25 + rr() * 0.85) * G.reach, vm = (rr() - 0.5) * 0.9, vd = (rr() - 0.5) * 1.6 * UM, vh = (1.2 + rr() * 2.6) * UM, dt = rr() * 0.25, ph = rr() * 6;
          const w = t - imp - dt; if (o.hit == null || w < 0) { T.b.setAttribute("d", "M0,0"); T.l.setAttribute("d", "M0,0"); return; }
          const g = 9.8 * UM; let h = 0.5 * UM + vh * w - 0.5 * g * w * w, ww = w; const tl = (vh + Math.sqrt(vh * vh + UM * g)) / g;
          if (w > tl) { const w2 = w - tl, vb = vh * 0.35, tb = (2 * vb) / g; h = w2 < tb ? vb * w2 - 0.5 * g * w2 * w2 : 0; ww = tl + (1 - Math.exp(-(w2) * 2.2)) / 2.2; }
          const mu = clamp((k + a) / G.nb + (vm * ww * UM) / G.Lu, 0, 1), d = dd + vd * ww, sc = G.sAt(mu), c = G.pr(mu, d, Math.max(0, h)), r = 0.075 * UM * sc, hgt = 0.11 * UM * sc, ang = ph + w * 9 * Math.exp(-w * 0.8);
          const cs = Math.cos(ang), sn = Math.sin(ang), pt = (x, y) => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs];
          T.b.setAttribute("d", polyD([pt(-r, -hgt / 2), pt(r, -hgt / 2), pt(r, hgt / 2), pt(-r, hgt / 2)])); T.l.setAttribute("d", polyD([pt(-r, -hgt * 0.15), pt(r, -hgt * 0.15), pt(r, hgt * 0.22), pt(-r, hgt * 0.22)]));
          T.b.setAttribute("stroke-width", q2(Math.max(0.5, 0.7 * s)));
        });
        // the dust rolling out of each bay as it lands, drifting along the run
        const dir = k + 0.5 >= G.strike ? 1 : -1;
        B.dust.forEach((D, i) => {
          const w = t - imp + 0.15 - i * 0.06; if (o.hit == null || w < 0 || w > 5.5) { D.setAttribute("opacity", 0); return; }
          const a = (i + 0.5) / B.dust.length, mu = clamp((k + a) / G.nb + (dir * w * 0.5 * UM) / G.Lu, -0.1, 1.1), d = ((i * 0.37) % 1) * G.reach + w * 0.3 * UM, sc = G.sAt(clamp(mu, 0, 1));
          const c = G.pr(mu, d, (0.6 + 1.4 * EASE.out(Math.min(1, w / 2.5))) * UM), r = (1 + 2.6 * EASE.out(Math.min(1, w / 2.2))) * UM * sc;
          D.setAttribute("cx", q1(c[0])); D.setAttribute("cy", q1(c[1])); D.setAttribute("rx", q1(r * 1.25)); D.setAttribute("ry", q1(r * 0.8));
          D.setAttribute("opacity", q3((o.dust_alpha ?? 0.62) * Math.min(1, w / 0.25) * (1 - smooth(clamp((w - 0.8) / 3.6, 0, 1)))));
        });
        if (B.lo) { const dusty = imp != null && t > imp - 0.2 && t < imp + 5.5 && B.dust.length; B.lo.z = (o.z ?? zmax) + (dusty ? 0.5 : 0); }
      });
      // the hit: a white star + sparks at the knee
      if (o.hit != null && o.state !== "down" && on) {
        const u = t - o.hit, sp = OBJ.rack_fold.point(E, o, "strike", t, S), s = G.sAt(clamp(G.strike / G.nb, 0, 1));
        if (sp && u >= 0 && u < 0.3) { let d = ""; const n = 9; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + 0.3, r = (i % 2 ? 0.25 : 0.9) * UM * s * (1 + u * 3); d += `${i ? "L" : "M"}${q1(sp[0] + Math.cos(a) * r)},${q1(sp[1] + Math.sin(a) * r)} `; } E.flash.setAttribute("d", d + "Z"); E.flash.setAttribute("opacity", q3(1 - u / 0.3)); E.flash.setAttribute("stroke-width", q2(Math.max(0.6, 1.2 * s))); }
        else E.flash.setAttribute("opacity", 0);
        if (E.flo && sp) E.flo.z = sp[1] + 400;
      } else E.flash.setAttribute("opacity", 0);
    }
    // mount: the crowd members under the fall get kill events (timed when the steel passes ~1.9 m over them), shakes per bay
    function rfMount(S, ob) {
      const o = ob.o; if (!o.from || !o.to) return;
      if (ob.E) rfLayers(ob.E, o, S);
      if (o.state === "down" || o.hit == null) return;
      const G = rfGeo(o, S), st = S.shot.stage;
      if (o.shake !== false) { st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; for (let k = 0; k < G.nb; k++) { const T = rfTimes(o, G, k); if (!st.fx.shake.some((q) => q._rf31 && q[0] === T.imp)) { const amp = (typeof o.shake === "number" ? o.shake : 7) * (k === 0 || k === G.nb - 1 ? 1 : 0.7), sh = [T.imp, 0.42, amp]; sh._rf31 = true; st.fx.shake.push(sh); } } }
      if (o.kill === false) return;
      const STY = Array.isArray(o.falls) && o.falls.length ? o.falls : ["crumple", "fwd", "knees", "back", "fold"];
      S.crowds.forEach((cw, ci) => {
        const C = cw.C; if (C.kind === "animal" || (Array.isArray(o.crowds) && !o.crowds.includes(ci))) return;
        if (!C.kill) C.kill = [];
        const K = crowdKills(C, cw.m); let n = 0;
        cw.m.forEach((m, i) => {
          const t0 = o.hit + (o.lean ?? 0.8);
          const loc = (t) => { const tz = crowdClock(C, t), q = crowdState(C, m, tz); return rfLocal(G, [q.x, q.y]); };
          let L = loc(t0); if (!L) return;
          const k = clamp(Math.floor(L.mu * G.nb), 0, G.nb - 1), T = rfTimes(o, G, k);
          let tk = null;
          for (let t = T.l0; t <= T.imp + 0.3; t += 1 / 60) { L = loc(t); if (!L || L.mu < 0 || L.mu > 1 || L.d < -0.3 * UM) { L = null; break; } const hh = rfHeightOver(o, G, k, t, L.d); if (hh != null && hh < 1.9 * UM) { tk = t; break; } }
          if (tk == null) return;
          const tz = crowdClock(C, tk); if (K[i] && K[i].t <= tz) return;
          K[i] = { t: tz, style: STY[(i * 7 + n++ * 3 + ci) % STY.length], fx: true, dur: 0.55 + ((m.ph * 97) % 1) * 0.25, _rf31: true };
        });
        C._kills = K;
      });
    }
    // stage point → the run's local (mu along, d across) by a few Newton steps
    function rfLocal(G, q) {
      let mu = 0.5;
      for (let it = 0; it < 6; it++) {
        const p = G.P(mu), c = G.C(mu), p2 = G.P(Math.min(1.3, mu + 1e-3)), R = [(p2[0] - p[0]) / 1e-3, (p2[1] - p[1]) / 1e-3], dx = q[0] - p[0], dy = q[1] - p[1];
        const det = R[0] * c[1] - R[1] * c[0]; if (Math.abs(det) < 1e-9) return null;
        const dm = (dx * c[1] - dy * c[0]) / det, d = (R[0] * dy - R[1] * dx) / det;
        mu = clamp(mu + dm, -0.5, 1.5); if (it === 5) return { mu, d };
      }
      return null;
    }
    // height of the falling bay's front plane over a floor point d across (null = not over it)
    function rfHeightOver(o, G, k, t, d) {
      const P = rfPose(o, G, k, t), K = rfR(0, G.knee, P.th1), T = [K[0] + rfR(0, G.H - G.knee, P.th2)[0], K[1] + rfR(0, G.H - G.knee, P.th2)[1]];
      let best = null;
      for (const [a, b] of [[[0, 0], K], [K, T]]) { const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); if (d < lo || d > hi || hi - lo < 1e-6) continue; const h = lerp(a[1], b[1], (d - a[0]) / (b[0] - a[0])); if (best == null || h < best) best = h; }
      return best;
    }
    OBJ.rack_fold = {
      make: (g, o) => rfMake(g, o),
      draw: (E, o, t, on, S) => rfDraw(E, o, t, on, S),
      point(E, o, name, t, S) {
        S = S || o._stage; if (!S) return null; const G = rfGeo(o, S), nm = String(name || "strike");
        const bayOf = (m) => clamp(m ? +m : 0, 0, G.nb - 1);
        if (nm === "strike") { const k = clamp(G.strike - (G.strike >= G.nb ? 1 : 0), 0, G.nb - 1), a = G.strike - k, P = rfPose(o, G, k, t ?? 0); return rfMap(G, k, P, a, (o.bend ?? 0.2) * UM, 1.25 * UM).p; }
        if (nm === "foot_near") return G.pr(0, 0, 0);
        let m = /^top(?::(\d+))?$/.exec(nm === "top_near" ? "top:0" : nm);
        if (m) { const k = bayOf(m[1]); return rfMap(G, k, rfPose(o, G, k, t ?? 0), 0.5, -G.dp * 0.5, G.H).p; }
        m = /^heap(?::(\d+))?$/.exec(nm);
        if (m) { const k = bayOf(m[1]), F = rfFinal(o, G, k); return rfMap(G, k, { th1: F.th1f, th2: F.th2f, c: F.cf, slew: 0 }, 0.5, 0, G.knee).p; }
        return G.pr(0, 0, 0);
      },
    };
    // ================================================================ 2. reach_truck — Tess's orange warehouse reach truck (a tiny box-and-extrusion 3D: side + 3/4)
    // { type: "vehicle", kind: "reach_truck", id, x, y (wheels on the floor), s?, face? (1 = forks to the right), color? (#f07d1a),
    //   view?: "side" (default) | "3q" (front three-quarter: the forks / mast toward the camera) | "rear3q" | yaw?: deg (0 side, + nose toward
    //   the camera), lift?: [[t, 0..1]] (the forks up the telescopic mast: the mast stages extend as needed; 1 = max_lift), max_lift? (m, 10.5),
    //   reach?: [[t, 0..1]] (the mast slides forward along the straddle legs), load?: true | [[t0, t1]] (a pallet of boxes on the forks),
    //   beacon?: [[t0, t1]] (the amber light flashing), moves, run, hazard, lights, ram?: t (drives INTO something: a hard jolt — the nose
    //   dips, the body kicks back, the mast whips; pair with `moves` ending at t and the hit object), buried?: true | [[t0, t1]] (the cab under
    //   a hill of steel: only the bent roof guard and the dented door show), dent?: true (the door dented, the guard bent), door?: [[t, 0..1]]
    //   (the near half door wrenched open) }
    //   ≈ 2.7 m long + 1.6 m straddle legs, 2.3 m to the roof guard, mast 4.2 m lowered. Seat `driver` (seated sideways in the open cab;
    //   seen above the half door). Plain orange, no text or stripes.
    const RT = { len: 230 };
    const rtYaw = (o) => (typeof o.yaw === "number" ? o.yaw : o.view === "3q" ? 34 : o.view === "rear3q" ? -34 : 0) * D2R;
    function rtCam(o) { const a = rtYaw(o), c = Math.cos(a), s = Math.sin(a), T = o.view && o.view !== "side" ? 0.26 : 0.1; return { c, s, T, v: [s, -T, c] }; }
    const rtP = (K, x, y, z) => [x * K.c - z * K.s, y + (x * K.s + z * K.c) * K.T];
    const rtDepth = (K, x, y, z) => x * K.s + z * K.c - y * 0.001;
    // faces of a box / an extruded profile, culled and depth-sorted, drawn into a pool of paths
    function rtBox(F, K, x0, x1, y0, y1, z0, z1, col, opt) {
      const P = (x, y, z) => [x, y, z], q = [[P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), [1, 0, 0]], [P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), P(x0, y0, z0), [-1, 0, 0]],
        [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), [0, -1, 0]], [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), [0, 1, 0]],
        [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), [0, 0, 1]], [P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), [0, 0, -1]]];
      for (const f of q) rtFace(F, K, f.slice(0, 4), f[4], col, opt);
    }
    function rtExtrude(F, K, prof, z0, z1, col, opt) { // prof: [[x, y]…] clockwise on screen (y down)
      rtFace(F, K, prof.map(([x, y]) => [x, y, z1]), [0, 0, 1], col, opt); rtFace(F, K, prof.map(([x, y]) => [x, y, z0]).reverse(), [0, 0, -1], col, opt);
      for (let i = 0; i < prof.length; i++) { const a = prof[i], b = prof[(i + 1) % prof.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1; rtFace(F, K, [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], [ey / l, -ex / l, 0], col, opt); }
    }
    function rtFace(F, K, pts, n, col, opt) {
      const dot = n[0] * K.v[0] + n[1] * K.v[1] + n[2] * K.v[2]; if (dot <= 0.002 && !(opt && opt.both)) return;
      const lit = n[1] < -0.5 ? 1.12 : n[2] > 0.5 ? 1 : n[0] !== 0 ? 0.86 : 0.78;
      let dz = 0; for (const p of pts) dz += rtDepth(K, p[0], p[1], p[2]); dz /= pts.length;
      F.push({ d: polyD(pts.map((p) => rtP(K, p[0], p[1], p[2]))), fill: col === "none" ? "none" : shadeHex(col, lit), z: dz + ((opt && opt.bias) || 0), w: (opt && opt.w) ?? 1.6 });
    }
    function rtParts(o, t, K) {
      const F = [], col = o.color || "#f07d1a", dk = "#34383d", steel = "#5c636a";
      // chassis: counterweight + operator well + battery hood (the mast stands on its nose)
      rtExtrude(F, K, [[-100, -6], [-106, -30], [-102, -62], [-92, -74], [-44, -74], [-40, -62], [-40, -22], [4, -22], [6, -60], [26, -60], [30, -6]], -36, 36, col);
      rtBox(F, K, -104, 30, -6, 0, -37, 37, dk); // dark skirt
      // the half door on the near side (open: turns out about its front hinge)
      const dv = clamp(kv31(o.door, t, 0), 0, 1), da = dv * 1.9, hx = 2, dw = 40, dx = -Math.cos(da) * dw, dzz = Math.sin(da) * dw;
      const dp = [[hx, -24, 38], [hx + dx, -24, 38 + dzz], [hx + dx, -58, 38 + dzz], [hx, -58, 38]];
      rtFace(F, K, dp, [0, 0, 1], o.dent ? shadeHex(col, 0.92) : shadeHex(col, 0.96), { both: true, bias: 2 });
      if (o.dent) F.push({ d: `M${PT(rtP(K, hx - 32 + dx * 0, -50, 39))} L${PT(rtP(K, hx - 20, -40, 39))} L${PT(rtP(K, hx - 28, -32, 39))} M${PT(rtP(K, hx - 14, -54, 39))} L${PT(rtP(K, hx - 8, -44, 39))}`, fill: "none", z: rtDepth(K, -15, -40, 40) + 3, w: 1.4, line: true });
      // seat (inside the well)
      rtBox(F, K, -36, -18, -48, -22, -20, 20, "#2b2e31"); rtBox(F, K, -38, -32, -78, -46, -20, 20, "#2b2e31");
      // overhead guard: four posts + a grid roof
      const bend = o.dent ? 6 : 0;
      for (const [px, py0] of [[-48, -74], [0, -60]]) for (const pz of [-32, 32]) rtBox(F, K, px - 3, px + 3, -134 + (pz > 0 ? bend : 0), py0, pz - 3, pz + 3, dk);
      rtBox(F, K, -52, 6, -138 + bend * 0.5, -132 + bend * 0.5, -35, 35, "none", { w: 0 });
      for (const bz of [-34, -12, 12, 34]) rtBox(F, K, -52, 6, -138 + (bz > 0 ? bend : 0), -133 + (bz > 0 ? bend : 0), bz - 2.5, bz + 2.5, dk);
      for (const bx of [-50, 4]) rtBox(F, K, bx - 2.5, bx + 2.5, -139, -133, -35, 35, dk);
      // straddle legs + load wheels
      for (const lz of [-38, 38]) { rtBox(F, K, 26, 114, -15, -3, lz - 6, lz + 6, col); rtBox(F, K, 108, 116, -15, -2, lz - 6, lz + 6, dk); }
      // the mast (triplex), carriage and forks — they reach forward and the stages extend for high lifts (under the heap when buried)
      if (o.buried === true || inRanges(Array.isArray(o.buried) ? o.buried : null, t)) return { F, mastX: 0, hf: 0 };
      const rx = clamp(kv31(o.reach, t, 0), 0, 1) * 44, Hm = 240, maxL = (o.max_lift ?? 10.5) * UM, hf = clamp(kv31(o.lift, t, kv31(o.mast, t, 0)), 0, 1) * maxL, e = Math.max(0, hf + 56 - Hm);
      const whip = o.ram != null ? Math.exp(-Math.max(0, t - o.ram) * 4) * Math.sin(Math.max(0, t - o.ram) * 13) * (t >= o.ram ? 1 : 0) : 0;
      const W = (y) => whip * 9 * (-y / 600); // the mast top whips forward after a ram
      const stage = (x0, zi, zo, y0, y1, c) => { for (const sz of [-1, 1]) rtExtrude(F, K, [[x0 + W(y1), y1], [x0 + 9 + W(y1), y1], [x0 + 9 + W(y0), y0], [x0 + W(y0), y0]].map(([a, b]) => [a + rx, b]), sz > 0 ? zi : -zo, sz > 0 ? zo : -zi, c, { w: 1.4 }); };
      stage(34, 22, 30, -4, -Hm, dk); stage(37, 15, 22, -4 - e / 2, -Hm - e / 2, steel); stage(40, 8, 15, -4 - e, -Hm - e, "#6d747b");
      for (const yy of [-Hm, -Hm - e / 2, -Hm - e]) rtBox(F, K, 34 + rx + W(yy), 50 + rx + W(yy), yy, yy + 7, -30, 30, dk);
      const cy = -hf, cx = 50 + rx + W(cy);
      rtBox(F, K, cx, cx + 6, cy - 52, cy + 2, -30, 30, "#40454a");
      for (const fz of [-17, 17]) { rtBox(F, K, cx + 6, cx + 11, cy - 40, cy, fz - 3.5, fz + 3.5, "#2b2e31"); rtBox(F, K, cx + 6, cx + 84, cy - 5, cy, fz - 3.5, fz + 3.5, "#2b2e31"); }
      if (o.load === true || inRanges(Array.isArray(o.load) ? o.load : null, t)) { rtBox(F, K, cx + 10, cx + 86, cy - 13, cy - 5, -38, 38, "#a07848"); rtBox(F, K, cx + 12, cx + 84, cy - 74, cy - 13, -36, 36, "#c9a46c"); }
      // drive wheel (rear) + caster: dark discs on the near side
      return { F, mastX: cx, hf };
    }
    VEH.reach_truck = { L: RT.len, color: "#f07d1a", wheels: [], seats: { driver: [-24, -48] }, seatPose: { driver: "sit_chair" },
      body: "M0,0", glass: "M0,0", glassAlpha: 0, light: [28, -44], exhaust: [-100, -10], vib: 0.5,
      seatFor(o, sk) { const K = rtCam(o), p = rtP(K, -26, -48, 0); return [p[0], p[1]]; },
      rock(o, t) { if (o.ram == null || t < o.ram) return 0; const w = t - o.ram; return 4.2 * Math.exp(-w * 5.5) * Math.sin(w * 15 + 0.4); },
      pivotFor(o, t) { return o.ram != null && t >= o.ram ? [110, 0] : null; },
      posAt(o, t, x, y) { if (o.ram == null || t < o.ram) return [x, y]; const w = t - o.ram, s = o.s || (CUR ? scaleAt(CUR.plate, y) : 1); return [x - (o.face || 1) * 7 * s * Math.exp(-w * 6) * Math.sin(w * 12), y]; },
      make(V, o) {
        V.rt = el("g", {}, V.body); V.rtPool = []; V.rtShadow = el("ellipse", { cx: 0, cy: 1, rx: 130, ry: 6, fill: "#000", opacity: 0.22 }, V.rt);
        V.rtFaces = el("g", {}, V.rt);
        V.rtWheels = el("g", {}, V.rt);
        const K = rtCam(o);
        for (const [wx, r, wz] of [[-70, 14, 20], [-92, 8, -24]]) { const c = rtP(K, wx, -r, wz); el("ellipse", { cx: q1(c[0]), cy: q1(c[1]), rx: q1(r * Math.max(0.35, Math.abs(K.c))), ry: r, fill: "#1e2023", stroke: INK, "stroke-width": 2 }, V.rtWheels); el("ellipse", { cx: q1(c[0]), cy: q1(c[1]), rx: q1(r * 0.45 * Math.max(0.35, Math.abs(K.c))), ry: q1(r * 0.45), fill: "#8b9399", stroke: INK, "stroke-width": 1.2 }, V.rtWheels); }
        for (const lz of [-38, 38]) { const c = rtP(K, 112, -7, lz + 7); el("ellipse", { cx: q1(c[0]), cy: q1(c[1]), rx: q1(7 * Math.max(0.35, Math.abs(K.c))), ry: 7, fill: "#1e2023", stroke: INK, "stroke-width": 1.6 }, V.rtWheels); }
        const bc = rtP(K, -22, -142, 0); V.rtBeacon = el("path", { d: `M${q1(bc[0] - 7)},${q1(bc[1] + 4)} L${q1(bc[0] - 5)},${q1(bc[1] - 6)} L${q1(bc[0] + 5)},${q1(bc[1] - 6)} L${q1(bc[0] + 7)},${q1(bc[1] + 4)} Z`, fill: "#b8742a", stroke: INK, "stroke-width": 1.5 }, V.rt);
        V.rtHalo = el("circle", { cx: q1(bc[0]), cy: q1(bc[1] - 2), r: 22, fill: "#ffb12a", opacity: 0 }, V.rt);
        V.rtHeap = el("g", {}, V.rt); rtHeap(V.rtHeap, o, K);
      },
      draw(V, o, t, k) {
        const K = rtCam(o), { F } = rtParts(o, t, K);
        F.sort((a, b) => a.z - b.z);
        while (V.rtPool.length < F.length) V.rtPool.push(el("path", { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" }, V.rtFaces));
        V.rtPool.forEach((p, i) => { const f = F[i]; if (!f) { p.setAttribute("d", "M0,0"); return; } p.setAttribute("d", f.d); p.setAttribute("fill", f.fill || "none"); p.setAttribute("stroke-width", f.w); });
        V.rt.appendChild(V.rtWheels);
        const bon = inRanges(o.beacon, t) && Math.sin(t * 12) > 0; V.rtBeacon.setAttribute("fill", bon ? "#ffb12a" : "#b8742a"); V.rtHalo.setAttribute("opacity", bon ? 0.5 : 0);
        const bur = o.buried === true || inRanges(Array.isArray(o.buried) ? o.buried : null, t); V.rtHeap.setAttribute("opacity", bur ? 1 : 0); V.rt.appendChild(V.rtHeap);
        V.light.setAttribute("opacity", 0); V.glow.setAttribute("opacity", 0);
      },
    };
    // the hill of steel over a buried truck: bent blue uprights, orange beams, crushed boxes over the cab to its roof; a hole where the
    // near half door is (the door shows through it, and the cab behind it once the door is wrenched open)
    function rtHeap(g, o, K) {
      const r = rng(hash("rtheap" + (o.id || "") + (o.seed ?? 0))), P = (x, y) => rtP(K, x, y, 40);
      const tube = (pts, c, w) => { const d = "M" + pts.map(PT).join(" L"); el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); };
      const box = (x, y, w, h, a, c) => { const cs = Math.cos(a), sn = Math.sin(a), pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => P(x + u * cs - v * sn, y + u * sn + v * cs)); el("path", { d: polyD(pts), fill: c, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, g); };
      const inDoor = (x, y) => x > -44 && x < 6 && y > -64 && y < -18;
      // the mound: wreckage silhouette to just under the roof guard, the door left open in it (evenodd)
      const mound = [[-165, 2], [-160, -40], [-140, -92], [-104, -118], [-60, -128], [-10, -126], [30, -122], [80, -118], [130, -92], [168, -40], [182, 2]].map(([x, y]) => P(x, y));
      const hole = [[-42, -20], [4, -20], [4, -62], [-42, -62]].map(([x, y]) => P(x, y));
      el("path", { d: polyD(mound) + polyD(hole), fill: "#39424b", "fill-rule": "evenodd", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, g);
      // crushed boxes in the mound
      for (let i = 0; i < 14; i++) { const x = -150 + r() * 320, y = -8 - r() * 100; if (inDoor(x, y) || Math.abs(x + 20) < 40 && y > -70) continue; box(x, y, 18 + r() * 22, 14 + r() * 14, (r() - 0.5) * 1.6, ["#c9a46c", "#cfe0ea", "#9aa3aa", "#b8322a"][i % 4]); }
      // bent members lying every way across the mound (never across the door hole)
      for (let i = 0; i < 16; i++) {
        const x0 = -160 + r() * 330, y0 = -6 - r() * 110, a = (r() - 0.5) * 2.4 + (x0 < 0 ? -0.35 : 0.35), l = 60 + r() * 110, kx = (r() - 0.5) * 0.9, n = 4, pts = [];
        for (let j = 0; j <= n; j++) { const u = j / n, ang = a + kx * Math.sin(u * 3); pts.push([x0 + Math.cos(ang) * l * u, y0 + Math.sin(ang) * l * u]); }
        if (pts.some(([x, y]) => inDoor(x, y) || y < -132 || y > 4)) continue;
        tube(pts.map(([x, y]) => P(x, y)), i % 3 === 2 ? (o.beam || "#e8742a") : (o.upright || "#2f5f9e"), i % 3 === 2 ? 6 : 7.5);
      }
      // the member that came down on the roof guard (bending it)
      tube([P(-120, -110), P(-40, -136), P(20, -134), P(90, -112)], o.upright || "#2f5f9e", 8);
      // the door frame edge round the hole
      el("path", { d: polyD(hole), fill: "none", stroke: INK, "stroke-width": 3 }, g);
    }
    // ================================================================ 3. floodlight_tower — a ballpark light tower (lattice mast, lamp bank, outside ladder)
    // { type: "floodlight_tower", id, x, y (the foot on the ground), s? (px per rig unit; default the plate's ground at y), h? (m, 40),
    //   base? (m, 3.2: width at the foot), top? (m, 1.3), bank?: { w? (m, 9), rows? (4), cols? (8), tilt? (deg, 12) }, facing?: "camera"
    //   (default: the lamp faces) | "away" (the dark backs, light spilling past the edges), ladder?: "right" (default) | "left" | false,
    //   hoops?: true, lit?: true | false, keys?: [[t, 0|1]] (switch on: the lamps strike row by row with a pop, then blaze; off: they die),
    //   cone?: true | { aim: [x, y], len?, spread? (deg, 38) } (the light thrown down toward the field), flare? (1: the bloom + star),
    //   steel? (#5a6168), sky?: true (a far tower against the sky: thinner lines), z?, layer? }
    //   Drawn behind the actors; the front halves of the ladder hoops sort with the actors at the foot (a climber stays INSIDE the cage).
    //   Points: `ladder_foot`, `ladder_top`, `ladder:<0..1>` (a point up the ladder rails' middle), `bank` (the lamp bank's middle),
    //   `platform` (the walkway under the bank: where a climber stands at the top). Climb = an actor with a fixed `s` = the tower's s,
    //   `offWalk`, `go` gait `climb_back` from `ladder_foot` to `ladder_top`.
    const FT = new WeakMap();
    function ftGeo(o, S) {
      const c = FT.get(o); if (c && c.S === S) return c;
      const s = o.s || scaleAt(S.plate, o.y, o.x), H = (o.h ?? 40) * UM, bw = (o.base ?? 3.2) * UM, tw = (o.top ?? 1.3) * UM, B = o.bank || {}, side = o.ladder === "left" ? -1 : 1;
      const legX = (yU, sd) => sd * lerp(bw / 2, tw / 2, -yU / H); // yU ≤ 0 (rig units up)
      const P = (xU, yU) => [o.x + xU * s, o.y + yU * s];
      const lad = (u) => { const yU = -u * (H - 0.4 * UM); return P(side * (legX(yU, 1) + 0.55 * UM), yU); };
      const G = { S, s, H, bw, tw, side, legX, P, lad, bankW: (B.w ?? 9) * UM, rows: B.rows ?? 4, cols: B.cols ?? 8, tilt: (B.tilt ?? 12) * D2R };
      G.bankC = P(0, -H - 0.42 * G.bankW * 0.62); G.platform = P(side * (tw / 2 + 0.3 * UM), -H);
      FT.set(o, G); return G;
    }
    function ftLit(o, t) { if (o.keys) return kv31(o.keys, t, 0) > 0.5 ? 1 : 0; return o.lit === false ? 0 : 1; }
    function ftOnAt(o, t) { // the last switch-on time before t (or null)
      if (!o.keys) return null; let on = null, prev = 0; for (const [kt, v] of o.keys) { if (kt > t) break; if (v > 0.5 && prev <= 0.5) on = kt; prev = v; } return on;
    }
    OBJ.floodlight_tower = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g), L: [] }; if (!S) return E;
        const G = ftGeo(o, S), s = G.s, st = o.steel || "#5a6168", lwI = Math.max(0.9, (o.sky ? 1.4 : 2.2) * s * 3), lwC = Math.max(0.5, (o.sky ? 0.8 : 1.3) * s * 3);
        const defs = el("defs", {}, E.g), col = o.color || "#fff7e0";
        const gid = uid31("ftg"), rg = el("radialGradient", { id: gid }, defs); for (const [of, op] of [[0, 0.95], [0.25, 0.55], [1, 0]]) el("stop", { offset: of, "stop-color": col, "stop-opacity": op }, rg);
        // the light thrown down (under the mast drawing)
        E.cone = el("path", { fill: "none", opacity: 0 }, E.g);
        if (o.cone) { const C = o.cone === true ? {} : o.cone, aim = C.aim || [o.x - G.side * 600 * Math.max(0.3, s * 3), o.y + 80], [bx, by] = G.bankC, a = Math.atan2(aim[1] - by, aim[0] - bx), L = C.len || Math.hypot(aim[0] - bx, aim[1] - by), sp = ((C.spread ?? 38) / 2) * D2R;
          const lg = el("linearGradient", { id: gid + "c", gradientUnits: "userSpaceOnUse", x1: q1(bx), y1: q1(by), x2: q1(bx + Math.cos(a) * L), y2: q1(by + Math.sin(a) * L) }, defs);
          for (const [of, op] of [[0, 0.5], [0.55, 0.16], [1, 0]]) el("stop", { offset: of, "stop-color": col, "stop-opacity": op }, lg);
          const hw = G.bankW * s * 0.5, n0 = [-Math.sin(a) * hw, Math.cos(a) * hw], p1 = [bx + Math.cos(a - sp) * L, by + Math.sin(a - sp) * L], p2 = [bx + Math.cos(a + sp) * L, by + Math.sin(a + sp) * L];
          E.cone.setAttribute("d", `M${PT([bx - n0[0], by - n0[1]])} L${PT(p1)} Q${PT([bx + Math.cos(a) * L * 1.05, by + Math.sin(a) * L * 1.05])} ${PT(p2)} L${PT([bx + n0[0], by + n0[1]])} Z`); E.cone.setAttribute("fill", `url(#${gid}c)`);
        }
        // the lattice mast: two legs, horizontal struts, X bracing
        const H = G.H, P = G.P; let legs = "", lat = "";
        for (const sd of [-1, 1]) legs += `M${PT(P(G.legX(0, sd), 0))} L${PT(P(G.legX(-H, sd), -H))} `;
        const nSeg = Math.max(6, Math.round(H / (2.6 * UM)));
        for (let i = 0; i <= nSeg; i++) { const y0 = -(i / nSeg) * H, y1 = -((i + 1) / nSeg) * H; lat += `M${PT(P(G.legX(y0, -1), y0))} L${PT(P(G.legX(y0, 1), y0))} `; if (i < nSeg) lat += `M${PT(P(G.legX(y0, -1), y0))} L${PT(P(G.legX(y1, 1), y1))} M${PT(P(G.legX(y0, 1), y0))} L${PT(P(G.legX(y1, -1), y1))} `; }
        pth31(E.g, lat, null, 0, { stroke: INK, "stroke-width": q2(lwC + 1.4) }); pth31(E.g, lat, null, 0, { stroke: st, "stroke-width": q2(lwC) });
        pth31(E.g, legs, null, 0, { stroke: INK, "stroke-width": q2(lwI + 2) }); pth31(E.g, legs, null, 0, { stroke: st, "stroke-width": q2(lwI) });
        // concrete footing
        for (const sd of [-1, 1]) { const fx = sd * G.bw / 2; pth31(E.g, polyD([P(fx - 0.45 * UM, 0), P(fx + 0.45 * UM, 0), P(fx + 0.38 * UM, -0.6 * UM), P(fx - 0.38 * UM, -0.6 * UM)]), "#9d9a92", Math.max(0.8, lwC)); }
        // the outside ladder: two rails, rungs, the back halves of the safety hoops
        E.hoopF = null;
        if (o.ladder !== false) {
          const rw = 0.22 * UM, A = (u, dx) => { const p = G.lad(u); return [p[0] + dx * s, p[1]]; }; let rails = "", rungs = "", hb = "", hf = "";
          rails += `M${PT(A(0, -rw))} L${PT(A(1, -rw))} M${PT(A(0, rw))} L${PT(A(1, rw))} `;
          const rs = 0.32 * UM * s, nR = Math.round((H - 0.4 * UM) / (0.32 * UM));
          if (rs >= 2.2) for (let i = 1; i < nR; i++) { const u = i / nR; rungs += `M${PT(A(u, -rw))} L${PT(A(u, rw))} `; }
          // stand-offs to the leg
          for (let u = 0.04; u < 1; u += 0.08) { const yU = -u * (H - 0.4 * UM); rungs += `M${PT(P(G.side * G.legX(yU, 1), yU))} L${PT(A(u, -G.side * rw))} `; }
          if (o.hoops !== false) for (let yU = -3 * UM; yU > -(H - 0.6 * UM); yU -= 1.4 * UM) { const u = -yU / (H - 0.4 * UM), c = A(u, G.side * 0.42 * UM), r = 0.45 * UM * s; hb += `M${PT([c[0] - r, c[1]])} A${q1(r)},${q1(r * 0.42)} 0 0,1 ${PT([c[0] + r, c[1]])} `; hf += `M${PT([c[0] - r, c[1]])} A${q1(r)},${q1(r * 0.42)} 0 0,0 ${PT([c[0] + r, c[1]])} `; }
          const lwL = Math.max(0.6, 1.1 * s * 3);
          pth31(E.g, hb, null, 0, { stroke: INK, "stroke-width": q2(lwL * 0.9), opacity: 0.8 });
          pth31(E.g, rails + rungs, null, 0, { stroke: INK, "stroke-width": q2(lwL + 1) }); pth31(E.g, rails, null, 0, { stroke: "#3c4146", "stroke-width": q2(lwL) });
          if (hf) { E.hoopF = el("g", {}, null); pth31(E.hoopF, hf, null, 0, { stroke: INK, "stroke-width": q2(lwL + 0.9) }); pth31(E.hoopF, hf, null, 0, { stroke: "#3c4146", "stroke-width": q2(lwL * 0.8) }); }
        }
        // the walkway + rail under the bank
        const pw = G.bankW * 0.55, py = -H;
        pth31(E.g, polyD([P(-pw, py), P(pw, py), P(pw, py + 0.25 * UM), P(-pw, py + 0.25 * UM)]), "#4a5056", Math.max(0.7, lwC));
        pth31(E.g, `M${PT(P(-pw, py - 1.05 * UM))} L${PT(P(pw, py - 1.05 * UM))} M${PT(P(-pw, py))} L${PT(P(-pw, py - 1.05 * UM))} M${PT(P(pw, py))} L${PT(P(pw, py - 1.05 * UM))} M${PT(P(-pw * 0.4, py))} L${PT(P(-pw * 0.4, py - 1.05 * UM))} M${PT(P(pw * 0.4, py))} L${PT(P(pw * 0.4, py - 1.05 * UM))}`, null, 0, { stroke: INK, "stroke-width": q2(Math.max(0.6, lwC * 0.8)) });
        // the lamp bank: a frame of rows × cols lamps, tilted toward the field
        const bw2 = G.bankW, bh = bw2 * 0.62, cx = o.x, cy = G.bankC[1], fs = Math.cos(G.tilt), away = o.facing === "away";
        const BP = (u, v) => [cx + (u - 0.5) * bw2 * s, cy + (v - 0.5) * bh * s * fs];
        pth31(E.g, `M${PT(P(-G.tw / 2, -H))} L${PT(BP(0.2, 1))} M${PT(P(G.tw / 2, -H))} L${PT(BP(0.8, 1))}`, null, 0, { stroke: INK, "stroke-width": q2(lwI * 0.8) });
        pth31(E.g, polyD([BP(-0.02, -0.04), BP(1.02, -0.04), BP(1.02, 1.04), BP(-0.02, 1.04)]), away ? "#2c3136" : "#3a4046", Math.max(0.8, lwI * 0.7));
        E.glow = el("ellipse", { cx: q1(cx), cy: q1(cy), rx: q1(bw2 * s * 1.6), ry: q1(bh * s * 1.9), fill: `url(#${gid})`, opacity: 0 }, null);
        const lr = Math.min(bw2 / G.cols, bh / G.rows) * 0.36 * s;
        for (let i = 0; i < G.rows; i++) for (let j = 0; j < G.cols; j++) {
          const c = BP((j + 0.5) / G.cols, (i + 0.5) / G.rows);
          if (away) { pth31(E.g, polyD([[c[0] - lr, c[1] - lr * 0.8], [c[0] + lr, c[1] - lr * 0.8], [c[0] + lr, c[1] + lr * 0.8], [c[0] - lr, c[1] + lr * 0.8]]), "#24282c", Math.max(0.4, lr * 0.15)); E.L.push({ i, j, face: null }); continue; }
          const face = el("ellipse", { cx: q1(c[0]), cy: q1(c[1]), rx: q1(lr), ry: q1(lr * fs), fill: "#59636c", stroke: INK, "stroke-width": q2(Math.max(0.4, lr * 0.16)) }, E.g);
          E.L.push({ i, j, face, c });
        }
        E.spill = el("path", { fill: col, opacity: 0, d: away ? polyD([BP(-0.08, -0.12), BP(1.08, -0.12), BP(1.02, -0.02), BP(-0.02, -0.02)]) + polyD([BP(-0.06, 1.02), BP(1.06, 1.02), BP(1.12, 1.16), BP(-0.12, 1.16)]) : "M0,0" }, E.g);
        E.star = el("path", { fill: "#ffffff", opacity: 0 }, null);
        E.top = el("g", {}, null); E.top.appendChild(E.glow); E.top.appendChild(E.star);
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S) return;
        if (!E.mounted) { E.mounted = true; if (E.hoopF) { const lo = { type: "__layer31", z: (o.z ?? o.y) + 0.5 }; S.objs.push({ o: lo, g: E.hoopF, E: {}, sortable: o.layer !== "back" }); if (o.layer === "back") E.g.appendChild(E.hoopF); } if (S.front && o.layer !== "back") S.front.appendChild(E.top); else E.g.appendChild(E.top); }
        if (E.hoopF) E.hoopF.setAttribute("opacity", on ? 1 : 0); E.top.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = ftGeo(o, S), lit = ftLit(o, t), t0 = ftOnAt(o, t), fl = o.flare ?? 1;
        let k = lit;
        E.L.forEach((L) => {
          if (!L.face) return;
          let v = lit; if (lit && t0 != null) { const ts = t0 + L.i * 0.09 + ((L.j * 7 + L.i * 3) % 5) * 0.025, w = t - ts; v = w < 0 ? 0 : w < 0.06 ? 1 : 0.75 + 0.25 * Math.min(1, w / 0.6); }
          L.face.setAttribute("fill", v > 0.5 ? "#fffdf3" : "#59636c");
        });
        if (t0 != null && lit) k = clamp((t - t0) / 0.5, 0, 1);
        const pop = t0 != null && lit ? Math.max(0, 1 - (t - t0 - G.rows * 0.09) / 0.35) : 0;
        E.glow.setAttribute("opacity", q3(k * 0.85 * fl * (1 + 0.2 * pop)));
        E.cone.setAttribute("opacity", q3(k * 0.9));
        E.spill.setAttribute("opacity", q3(k * 0.7));
        if (k > 0.05 && fl > 0) { const [bx, by] = G.bankC, R = G.bankW * G.s * (0.9 + 0.5 * pop) * fl, r0 = R * 0.06; let d = ""; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? r0 : R; d += `${i ? "L" : "M"}${q1(bx + Math.cos(a) * rr)},${q1(by + Math.sin(a) * rr * 0.9)} `; } E.star.setAttribute("d", d + "Z"); E.star.setAttribute("opacity", q3(0.55 * k)); }
        else E.star.setAttribute("opacity", 0);
      },
      point(E, o, name, t, S) {
        S = S || o._stage; if (!S) return null; const G = ftGeo(o, S), nm = String(name || "ladder_foot");
        if (nm === "ladder_foot") return G.lad(0); if (nm === "ladder_top") return G.lad(1); if (nm === "bank") return G.bankC; if (nm === "platform") return G.platform;
        const m = /^ladder:([\d.]+)$/.exec(nm); if (m) return G.lad(clamp(+m[1], 0, 1));
        return [o.x, o.y];
      },
    };

    // ================================================================ 4. mown_letters — words mown into a grass field (read only from high above)
    // { type: "mown_letters", quad: [tl, tr, br, bl] (the grass area on the plate, in stage px; the field is drawn into it with perspective),
    //   text: "SORRY DAD" (\n = a second line), size? (0.62: letter height ÷ field depth), font? (League Gothic), stripes? (12: mown bands
    //   across the field), angle? (deg, 0: the bands' direction in the field; the letters are mown at angle + 90), light?: "moon" (default:
    //   cool blue-green night) | "day" | "dusk", colors?: [pale, dark], contrast? (1), reveal?: [[t, 0..1]] (0 = only stripes, 1 = the
    //   letters read — "from up here, they're letters"), grass?: true (draw the grass base; false = only the letters over a painted
    //   field), edge?: true (a soft dark rim round the quad), slices? (28: perspective slices), seed? }
    //   Code-drawn so the words are exact (the plate never carries text). The pale / dark of a band swap inside a letter — the same two
    //   greens, only the mowing direction changes — so it stays subtle and reads as words from the tower.
    function warpSlices(g, o, Q, W, H, art, n) { // draw `art` (field coords 0..W × 0..H) into the quad Q by n strips, each an affine map
      const defs = el("defs", {}, g), id = uid31("mw"); art.setAttribute("id", id); defs.appendChild(art);
      const bil = (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
      // perspective along the depth: strips spaced by the ratio of the near / far widths (far edge = tl-tr)
      const wf = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), wn = Math.hypot(Q[2][0] - Q[3][0], Q[2][1] - Q[3][1]), kk = wf / Math.max(1e-6, wn);
      const vOf = (fv) => { if (Math.abs(kk - 1) < 1e-3) return fv; const a = kk; return (fv * a) / (1 + fv * (a - 1)); }; // field depth → screen fraction (homography along v)
      for (let i = 0; i < n; i++) {
        const f0 = i / n, f1 = (i + 1) / n, v0 = vOf(f0), v1 = vOf(f1);
        const A = bil(0, v0), B = bil(1, v0), C = bil(0, v1);
        const a = (B[0] - A[0]) / W, b = (B[1] - A[1]) / W, c = (C[0] - A[0]) / ((f1 - f0) * H), d = (C[1] - A[1]) / ((f1 - f0) * H);
        const e = A[0] - c * f0 * H, f = A[1] - d * f0 * H;
        const cid = uid31("mwc"), cp = el("clipPath", { id: cid }, defs); el("rect", { x: -2, y: q2(f0 * H - 0.6), width: W + 4, height: q2((f1 - f0) * H + 1.2) }, cp);
        const G = el("g", { transform: `matrix(${q3(a)},${q3(b)},${q3(c)},${q3(d)},${q2(e)},${q2(f)})` }, g);
        el("use", { href: `#${id}`, "clip-path": `url(#${cid})` }, G);
      }
    }
    const MW_LIGHT = { moon: ["#6f8f86", "#4f6c66"], day: ["#8fc069", "#6fa04f"], dusk: ["#7f9a62", "#5f7a4a"] };
    OBJ.mown_letters = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, Q = o.quad || [[600, 500], [1300, 500], [1500, 900], [400, 900]], W = 1000, H = 640;
        const [pale0, dark0] = o.colors || MW_LIGHT[o.light || "moon"] || MW_LIGHT.moon, ct = o.contrast ?? 1, mix = (a, b, k) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), ch = (sh) => Math.round(lerp((A >> sh) & 255, (B >> sh) & 255, k)); return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`; };
        const mid = mix(pale0, dark0, 0.5), pale = mix(mid, pale0, ct), dark = mix(mid, dark0, ct);
        const art = el("g", {}, null), defs = el("defs", {}, art), n = o.stripes ?? 12, sw = W / n, ang = o.angle ?? 0;
        const pat = (ida, a2, w, c1, c2) => { const p = el("pattern", { id: ida, patternUnits: "userSpaceOnUse", width: q2(w * 2), height: 40, patternTransform: `rotate(${a2})` }, defs); el("rect", { x: 0, y: 0, width: q2(w), height: 40, fill: c1 }, p); el("rect", { x: q2(w), y: 0, width: q2(w), height: 40, fill: c2 }, p); el("rect", { x: q2(w - 1.2), y: 0, width: 2.4, height: 40, fill: shadeHex(c2, 0.9), opacity: 0.5 }, p); return `url(#${ida})`; };
        // inside the letters: the blades laid the other way — narrower passes and a lighter sheen (it reads as words only from high up)
        const paleL = mix(pale, "#ffffff", 0.1 * ct), darkL = mix(dark, pale, 0.5), swL = sw / (o.letter_passes ?? 2.6);
        const idA = uid31("mwa"), idB = uid31("mwb");
        if (o.grass !== false) el("rect", { x: 0, y: 0, width: W, height: H, fill: pat(idA, ang, sw, pale, dark) }, art);
        const lines = String(o.text ?? "SORRY DAD").split("\n"), mc = Math.max(...lines.map((l) => l.length)), fsz = Math.min((H * (o.size ?? 0.62)) / lines.length / 0.74, (W * 0.9) / Math.max(1, mc * 0.46));
        E.txt = el("g", { opacity: 1 }, art);
        lines.forEach((ln, i) => { const tx = el("text", { x: W / 2, y: q1(H / 2 + (i - (lines.length - 1) / 2) * fsz * 0.86 + fsz * 0.37), "text-anchor": "middle", "font-family": o.font || "League Gothic, Impact, sans-serif", "font-size": q1(fsz), "letter-spacing": q1(fsz * 0.04), fill: pat(idB, ang + 90, swL, paleL, darkL) }, E.txt); tx.textContent = ln; });
        // mower tracks: faint wheel lines along the bands
        const tr = el("g", { opacity: 0.18 }, art); for (let i = 0; i <= n; i++) el("rect", { x: q1(i * sw - 1), y: 0, width: 2, height: H, fill: "#1d2a26" }, tr); tr.setAttribute("transform", `rotate(${ang},${W / 2},${H / 2})`);
        warpSlices(E.g, o, Q, W, H, art, o.slices ?? 28);
        if (o.edge !== false && o.grass !== false) pth31(E.g, polyD(Q), null, 0, { stroke: "#1d2a26", "stroke-width": 6, opacity: 0.35 });
        // the <use> copies all point at the same text group: fade it by the reveal
        E.art = art;
        return E;
      },
      draw(E, o, t, on) { E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return; E.txt.setAttribute("opacity", q3(clamp(kv31(o.reveal, t, 1), 0, 1))); },
    };
    // ---------------------------------------------------------------- veg_rows: vegetable rows dug across a field (left field)
    // { type: "veg_rows", quad: [tl, tr, br, bl], rows? (14), angle? (deg, 0 = rows across the quad's width), light?: "day" | "moon" | "dusk",
    //   sprouts? (true: small green plants on the ridges), slices? (20) } — dark soil furrows and pale ridges with rows of plants, drawn
    //   into the quad with perspective (same warp as mown_letters). Behind the actors (people with hoes stand on it).
    OBJ.veg_rows = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, Q = o.quad || [[600, 500], [1300, 500], [1500, 900], [400, 900]], W = 1000, H = 640, n = o.rows ?? 14, rh = H / n;
        const night = (o.light || "day") !== "day", soil = night ? "#3f3b36" : "#7a5a3c", ridge = night ? "#56514a" : "#9a7650", leaf = night ? "#4e6a4e" : "#5f9a3e";
        const art = el("g", {}, null);
        el("rect", { x: 0, y: 0, width: W, height: H, fill: soil }, art);
        const rr = rng(hash("veg" + (o.seed ?? 0)));
        for (let i = 0; i < n; i++) {
          el("rect", { x: 0, y: q1(i * rh + rh * 0.18), width: W, height: q1(rh * 0.46), fill: ridge }, art);
          if (o.sprouts !== false) { let d = ""; for (let x = 8 + rr() * 10; x < W; x += 16 + rr() * 10) { const y = i * rh + rh * 0.4, r = rh * (0.14 + rr() * 0.08); d += circ(x, y, r); } el("path", { d, fill: leaf, stroke: "#203018", "stroke-width": 0.8 }, art); }
        }
        if (o.angle) art.setAttribute("transform", `rotate(${o.angle},${W / 2},${H / 2})`);
        const wrap = el("g", {}, null); wrap.appendChild(art);
        warpSlices(E.g, o, Q, W, H, wrap, o.slices ?? 20);
        return E;
      },
      draw(E, o, t, on) { E.g.setAttribute("opacity", on ? 1 : 0); },
    };
    // ================================================================ 5. nets: net_booth (the pitch booth), batting_cage (cages along a tunnel wall), speed_sign
    // a diamond net drawn into a quad [tl, tr, br, bl] (screen px) as explicit lines so it can bulge / rattle: disp(u, v) → [dx, dy] px
    function netD(Q, gap, disp) {
      const bil = (u, v) => { const x = lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), y = lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v); if (!disp) return [x, y]; const d = disp(u, v); return [x + d[0], y + d[1]]; };
      const W = Math.max(Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), Math.hypot(Q[2][0] - Q[3][0], Q[2][1] - Q[3][1])), H = Math.max(Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), Math.hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]));
      const nu = Math.max(2, Math.round(W / gap)), nv = Math.max(2, Math.round(H / gap)), ns = 10; let d = "";
      // two families of diagonals: u − v·(nv/nu) = const and u + …
      for (const sg of [1, -1]) for (let i = -nv; i <= nu; i++) {
        const pts = []; for (let k = 0; k <= ns; k++) { const v = k / ns, u = (i + (sg > 0 ? v * nv : (1 - v) * nv)) / nu; if (u < -1e-6 || u > 1 + 1e-6) continue; pts.push(bil(u, v)); }
        if (pts.length > 1) d += "M" + pts.map(PT).join(" L") + " ";
      }
      return d || "M0,0";
    }
    // a soft bump: hits / presses on a panel → displacement (toward the camera = down the screen and outward)
    function netBulge(list, t, u, v, Wm, Hm, pxm) {
      let dx = 0, dy = 0;
      for (const b of list || []) {
        const t0 = b.t ?? b.at ?? 0, hold = b.hold ?? 0.35, w = t - t0; if (w < 0 && b.until == null) continue;
        let a; if (b.until != null) { if (t < t0) continue; a = t < b.until ? Math.min(1, w / 0.12) * (0.85 + 0.15 * Math.sin(t * 7 + (b.u ?? 0.5) * 9)) : Math.exp(-(t - b.until) * 5) * Math.cos((t - b.until) * 16); }
        else a = w < 0.08 ? w / 0.08 : w < 0.08 + hold ? 1 : Math.exp(-(w - 0.08 - hold) * 5) * Math.cos((w - 0.08 - hold) * 16);
        const du = (u - (b.u ?? 0.5)) * Wm, dv = (v - (b.v ?? 0.5)) * Hm, r = b.r ?? 0.8, f = Math.exp(-(du * du + dv * dv) / (r * r)), push = (b.push ?? 0.45) * a * f * pxm;
        dx += push * 0.25 * Math.sign(du) * Math.min(1, Math.abs(du) / r); dy += push * 0.55;
      }
      return [dx, dy];
    }
    const NET_INK = "#1c2421";

    // ---------------------------------------------------------------- net_booth
    // { type: "net_booth", id, x, y (the FRONT edge's middle on the floor), s?, w? (m, 6), d? (m, 3: depth into the picture), h? (m, 3),
    //   persp?: [vx, oy] (vanishing x for the back edge, default 960; oy 0.38 = how far a metre of depth climbs the screen per metre up),
    //   door?: { u? (0.12: its middle along the front), w? (m, 1), open?: [[t, 0..1]] (swings out toward the camera), hinge?: "left" |
    //   "right" }, mat?: true (the green pitcher's mat on the floor, a white rubber), hits?: [{ t, u, v?, push? (m, 0.45), r? (m, 0.8), hold?
    //   (s, 0.35), side?: "front" | "back" }] (bodies crash into the net: it bulges and springs back), press?: [{ t, until, u, v?, push?,
    //   side? }] (fans pressed against it, the net held bowed, quivering), gap? (m, 0.14: the mesh), color? (net ink), frame? (#2b2f33),
    //   alpha? (0.7), sign?: { value, side?: "back" } (a speed_sign hung on the back frame) }
    //   The back + side panels sort behind people inside (z = the back edge), the front panel in front of them (z = the front edge):
    //   people inside stand between the two y's; the fans pressed outside stand in front (y > front) or behind (y < back).
    //   Points: `door` (the door's floor middle), `inside` (the middle of the floor), `back_mid`.
    function nbGeo(o, S) {
      const s = o.s || scaleAt(S.plate, o.y, o.x), W = (o.w ?? 6) * UM, D = (o.d ?? 3) * UM, H = (o.h ?? 3) * UM, vx = (o.persp && o.persp[0]) ?? 960, oy = (o.persp && o.persp[1]) ?? 0.38;
      const yb = o.y - D * s * oy, sb = o.s ? o.s * (1 - 0.18 * (D / UM) / 3) : scaleAt(S.plate, yb, o.x), kb = sb / s;
      const F = [[o.x - (W / 2) * s, o.y], [o.x + (W / 2) * s, o.y]], B = F.map(([x]) => [vx + (x - vx) * kb, yb]);
      return { s, sb, W, D, H, F, B, up: (p, sc) => [p[0], p[1] - H * sc] };
    }
    OBJ.net_booth = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g) }; if (!S) return E;
        const G = nbGeo(o, S), col = o.color || NET_INK, fr = o.frame || "#2b2f33", a = o.alpha ?? 0.7;
        if (o.mat !== false) { const m = (u, v) => [lerp(lerp(G.F[0][0], G.F[1][0], u), lerp(G.B[0][0], G.B[1][0], u), v), lerp(G.F[0][1], G.B[0][1], v)]; pth31(E.g, polyD([m(0.18, 0.15), m(0.86, 0.15), m(0.86, 0.85), m(0.18, 0.85)]), "#3f7a45", Math.max(0.8, 1.6 * G.s)); pth31(E.g, polyD([m(0.7, 0.45), m(0.74, 0.45), m(0.74, 0.55), m(0.7, 0.55)]), "#f4f2ea", Math.max(0.5, 1 * G.s)); }
        E.backNet = pth31(E.g, "M0,0", null, 0, { stroke: col, opacity: a, "stroke-width": q2(Math.max(0.5, 0.9 * G.sb)) });
        E.backFr = pth31(E.g, "M0,0", null, 0, { stroke: fr, "stroke-width": q2(Math.max(1, 3.2 * G.sb)) });
        E.front = el("g", {}, null);
        E.frontNet = pth31(E.front, "M0,0", null, 0, { stroke: col, opacity: a, "stroke-width": q2(Math.max(0.9, 1.1 * G.s)) });
        E.door = pth31(E.front, "M0,0", null, 0, { stroke: col, opacity: a, "stroke-width": q2(Math.max(0.5, 1 * G.s)) });
        E.doorFr = pth31(E.front, "M0,0", null, 0, { stroke: fr, "stroke-width": q2(Math.max(1, 3 * G.s)) });
        E.frontFr = pth31(E.front, "M0,0", null, 0, { stroke: fr, "stroke-width": q2(Math.max(1.2, 4 * G.s)) });
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S || !E.front) return;
        if (!E.mounted) { E.mounted = true; E.lo = { type: "__layer31", z: o.y }; S.objs.push({ o: E.lo, g: E.front, E: {}, sortable: o.layer !== "back" }); if (o.layer === "back") E.g.appendChild(E.front); else adopt31(E, o, S); }
        E.front.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = nbGeo(o, S); o._z = (o.z ?? G.B[0][1]) - 0.5; E.lo.z = (o.z ?? o.y) + 0.5;
        const gapF = Math.max(3.5, (o.gap ?? 0.14) * UM * G.s), gapB = Math.max(3.5, (o.gap ?? 0.14) * UM * G.sb), Wm = G.W / UM, Hm = G.H / UM;
        const side = (b, sd) => (b.side || "front") === sd;
        const hitsF = [...(o.hits || []).filter((b) => side(b, "front")), ...(o.press || []).filter((b) => side(b, "front"))], hitsB = [...(o.hits || []).filter((b) => side(b, "back")), ...(o.press || []).filter((b) => side(b, "back"))];
        const [fl, frr] = G.F, [bl, brr] = G.B, ftl = G.up(fl, G.s), ftr = G.up(frr, G.s), btl = G.up(bl, G.sb), btr = G.up(brr, G.sb);
        // back + the two sides (behind the people inside)
        let bd = netD([btl, btr, brr, bl], gapB, hitsB.length ? (u, v) => { const q = netBulge(hitsB, t, u, v, Wm, Hm, UM * G.sb); return [q[0], -q[1] * 0.6]; } : null);
        bd += netD([btl, ftl, fl, bl], (gapB + gapF) / 2) + netD([ftr, btr, brr, frr], (gapB + gapF) / 2);
        E.backNet.setAttribute("d", bd);
        E.backFr.setAttribute("d", `M${PT(bl)} L${PT(btl)} L${PT(btr)} L${PT(brr)} M${PT(btl)} L${PT(ftl)} M${PT(btr)} L${PT(ftr)}`);
        // the front, with its door
        const Dr = o.door || null, du = Dr ? (Dr.u ?? 0.12) : -1, dw = Dr ? ((Dr.w ?? 1) * UM) / G.W : 0, d0 = du - dw / 2, d1 = du + dw / 2;
        const fb = (u, v) => [lerp(lerp(ftl[0], ftr[0], u), lerp(fl[0], frr[0], u), v), lerp(lerp(ftl[1], ftr[1], u), lerp(fl[1], frr[1], u), v)];
        const dispF = hitsF.length ? (u, v) => netBulge(hitsF, t, u, v, Wm, Hm, UM * G.s) : null;
        let fd = "";
        if (Dr) { fd += netD([fb(0, 0), fb(d0, 0), fb(d0, 1), fb(0, 1)], gapF, dispF ? (u, v) => dispF(u * d0, v) : null) + netD([fb(d1, 0), fb(1, 0), fb(1, 1), fb(d1, 1)], gapF, dispF ? (u, v) => dispF(d1 + u * (1 - d1), v) : null); }
        else fd = netD([ftl, ftr, frr, fl], gapF, dispF);
        E.frontNet.setAttribute("d", fd);
        let ff = `M${PT(fl)} L${PT(ftl)} L${PT(ftr)} L${PT(frr)}`;
        if (Dr) {
          const ov = clamp(kv31(Dr.open, t, 0), 0, 1), ang = ov * 1.75, hingeL = (Dr.hinge || "left") === "left", h0 = hingeL ? d0 : d1, h1 = hingeL ? d1 : d0;
          const H0b = fb(h0, 1), H0t = fb(h0, 0), L = Math.hypot(fb(h1, 1)[0] - H0b[0], fb(h1, 1)[1] - H0b[1]), sg = hingeL ? 1 : -1;
          const ex = sg * L * Math.cos(ang), ey = L * Math.sin(ang) * 0.38, Fb = [H0b[0] + ex, H0b[1] + ey], Ft = [H0t[0] + ex, H0t[1] + ey * 1.05];
          E.door.setAttribute("d", netD(hingeL ? [H0t, Ft, Fb, H0b] : [Ft, H0t, H0b, Fb], gapF));
          E.doorFr.setAttribute("d", `M${PT(H0t)} L${PT(Ft)} L${PT(Fb)} L${PT(H0b)} Z`);
          ff += ` M${PT(fb(d0, 0))} L${PT(fb(d0, 1))} M${PT(fb(d1, 0))} L${PT(fb(d1, 1))}`;
        }
        ff += ` M${PT(frr)} L${PT(ftr)}`;
        E.frontFr.setAttribute("d", ff);
      },
      point(E, o, name, t, S) { S = S || o._stage; if (!S) return null; const G = nbGeo(o, S), nm = String(name || "inside"); if (nm === "door") { const u = (o.door && o.door.u) ?? 0.12; return [lerp(G.F[0][0], G.F[1][0], u), o.y]; } if (nm === "back_mid") return [(G.B[0][0] + G.B[1][0]) / 2, G.B[0][1]]; return [o.x, (o.y + G.B[0][1]) / 2]; },
    };
    function adopt31(E, o, S) { if (E._ad || !S || o.layer === "back") return; E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }

    // ---------------------------------------------------------------- batting_cage: a row of netted cages along a wall (the batting tunnel)
    // { type: "batting_cage", id, from: [x, y], to: [x, y] (the cages' FRONT foot line on the floor, near → far), wall?: [[x, y], [x, y]] (the
    //   wall's foot line, matched to from / to: the cages run back to it) | toward?: [dx, dy], s?: [sFrom, sTo], n? (4 cages), len? (m, 3.5
    //   per cage), h? (m, 3.2), depth? (m, 3.5: front → wall), doors?: [{ i (cage), open: [[t, 0..1]], loose?: true (it swings past and
    //   wobbles), u? (0.18: the door along the cage front) }], rattle?: [[t0, t1]] | [[t0, t1, cage]] (the dead shoving: that cage's net
    //   shakes), hits?: [{ t, i, u?, v?, push? }] (a body slams the front net), gap? (m, 0.14), color?, frame? (#2b2f33), alpha? (0.7),
    //   lamps?: false (a caged work lamp over each cage, dead) }
    //   Each cage's front + partition sorts with the actors at its near foot: the dead shut inside (a crowd / actors in the cage) stay
    //   behind the net until the door opens and they come out. Points `door:<i>` (the floor at cage i's door), `cage:<i>` (inside cage i).
    function bcGeo(o, S) { return rfGeo({ from: o.from, to: o.to, far: o.wall, toward: o.toward || [-0.9, 0.12], s: o.s, bays: o.n ?? 4, bay: o.len ?? 3.5, h: o.h ?? 3.2, aisle: o.depth ?? 3.5, persp: o.persp, _key: o }, S); }
    const BC = new WeakMap();
    OBJ.batting_cage = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g), C: [] }; if (!S) return E;
        const G = bcGeo(o, S); BC.set(o, G);
        for (let i = 0; i < G.nb; i++) { const lg = el("g", {}, null); E.C.push({ g: lg, back: pth31(E.g, "M0,0", null, 0, { stroke: o.color || NET_INK, opacity: (o.alpha ?? 0.7) * 0.8 }), net: pth31(lg, "M0,0", null, 0, { stroke: o.color || NET_INK, opacity: o.alpha ?? 0.7 }), door: pth31(lg, "M0,0", null, 0, { stroke: o.color || NET_INK, opacity: o.alpha ?? 0.7 }), fr: pth31(lg, "M0,0", null, 0, { stroke: o.frame || "#2b2f33" }), dfr: pth31(lg, "M0,0", null, 0, { stroke: o.frame || "#2b2f33" }) }); }
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S || !E.C.length) return;
        const G = BC.get(o) || bcGeo(o, S);
        if (!E.mounted) { E.mounted = true; E.C.forEach((C) => { C.lo = { type: "__layer31", z: 0 }; S.objs.push({ o: C.lo, g: C.g, E: {}, sortable: o.layer !== "back" }); if (o.layer === "back") E.g.appendChild(C.g); }); }
        const Dm = G.aisle, gapM = (o.gap ?? 0.14) * UM;
        E.C.forEach((C, i) => {
          C.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          const m0 = i / G.nb, m1 = (i + 1) / G.nb, s = G.sAt((m0 + m1) / 2), lw = Math.max(0.9, 1.1 * s), gp = Math.max(3.5, gapM * s);
          const f0 = G.pr(m0, 0, 0), f1 = G.pr(m1, 0, 0), t0 = G.pr(m0, 0, G.H), t1 = G.pr(m1, 0, G.H), w1 = G.pr(m1, Dm, 0), wt1 = G.pr(m1, Dm, G.H), w0 = G.pr(m0, Dm, 0), wt0 = G.pr(m0, Dm, G.H);
          let rat = 0; for (const r of o.rattle || []) if (t >= r[0] && t < r[1] && (r[2] == null || r[2] === i)) rat = 1;
          const hitsI = (o.hits || []).filter((h) => h.i === i);
          const disp = (u, v) => { let dx = 0, dy = 0; if (rat) { dx += Math.sin(t * 41 + u * 13 + i) * 2.2 * s * Math.sin(Math.PI * v); dy += Math.cos(t * 37 + v * 9) * 1.2 * s * Math.sin(Math.PI * u); } if (hitsI.length) { const q = netBulge(hitsI, t, u, v, G.bayU / UM, G.H / UM, UM * s); dx -= q[1] * 0.9; dy += q[1] * 0.15; } return [dx, dy]; };
          // the door in the front net
          const Dr = (o.doors || []).find((d) => d.i === i), du = Dr ? Dr.u ?? 0.18 : -1, dwu = Dr ? (1.0 * UM) / G.bayU : 0;
          const fq = (u, v) => [lerp(lerp(t0[0], t1[0], u), lerp(f0[0], f1[0], u), v), lerp(lerp(t0[1], t1[1], u), lerp(f0[1], f1[1], u), v)];
          let nd = "";
          if (Dr) { const a = du - dwu / 2, b = du + dwu / 2; nd += netD([fq(0, 0), fq(a, 0), fq(a, 1), fq(0, 1)], gp, (u, v) => disp(u * a, v)) + netD([fq(b, 0), fq(1, 0), fq(1, 1), fq(b, 1)], gp, (u, v) => disp(b + u * (1 - b), v));
            let ov = clamp(kv31(Dr.open, t, 0), 0, 1); if (Dr.loose && Dr.open) { const tk = (Dr.open.find((k) => k[1] > 0.5) || [null])[0]; if (tk != null && t > tk) { const w = t - tk; ov = clamp(ov + 0.18 * Math.exp(-w * 2.5) * Math.sin(w * 7), 0, 1.15); } }
            const H0b = fq(a, 1), H0t = fq(a, 0), B1 = fq(b, 1), L = Math.hypot(B1[0] - H0b[0], B1[1] - H0b[1]), ang = ov * 1.6, ax = (B1[0] - H0b[0]) / (L || 1), ay = (B1[1] - H0b[1]) / (L || 1);
            const ex = ax * L * Math.cos(ang) + L * Math.sin(ang) * 0.85, ey = ay * L * Math.cos(ang) + L * Math.sin(ang) * 0.12, Fb = [H0b[0] + ex, H0b[1] + ey], Ft = [H0t[0] + ex, H0t[1] + ey];
            C.door.setAttribute("d", netD([H0t, Ft, Fb, H0b], gp)); C.door.setAttribute("stroke-width", q2(lw)); C.dfr.setAttribute("d", `M${PT(H0t)} L${PT(Ft)} L${PT(Fb)} L${PT(H0b)} Z M${PT(fq(b, 0))} L${PT(fq(b, 1))}`); C.dfr.setAttribute("stroke-width", q2(Math.max(2, 3.4 * s)));
          } else { nd = netD([t0, t1, f1, f0], gp, disp); C.door.setAttribute("d", "M0,0"); C.dfr.setAttribute("d", "M0,0"); }
          C.net.setAttribute("d", nd); C.net.setAttribute("stroke-width", q2(lw));
          // partition (cage i's far side) + the top: behind the dead inside, the front in front
          C.back.setAttribute("d", netD([t1, wt1, w1, f1], gp) + netD([wt0, wt1, t1, t0], gp)); C.back.setAttribute("stroke-width", q2(lw * 0.9));
          C.fr.setAttribute("d", `M${PT(f0)} L${PT(t0)} L${PT(t1)} L${PT(f1)} M${PT(t1)} L${PT(wt1)} L${PT(w1)} M${PT(t0)} L${PT(wt0)} M${PT(f0)} L${PT(f1)} M${PT(G.pr(m0, 0, G.H * 0.5))} L${PT(G.pr(m1, 0, G.H * 0.5))}`); C.fr.setAttribute("stroke-width", q2(Math.max(2.2, 4 * s)));
          C.lo.z = (o.z ?? Math.max(f0[1], f1[1])) + 0.5;
        });
      },
      point(E, o, name, t, S) { S = S || o._stage; if (!S) return null; const G = BC.get(o) || bcGeo(o, S), m = /^(door|cage):(\d+)$/.exec(String(name || "cage:0")); const i = m ? clamp(+m[2], 0, G.nb - 1) : 0; if (m && m[1] === "door") { const Dr = (o.doors || []).find((d) => d.i === i), u = Dr ? Dr.u ?? 0.18 : 0.18; return G.pr((i + u) / G.nb, -0.3 * UM, 0); } return G.pr((i + 0.5) / G.nb, G.aisle * 0.5, 0); },
    };

    // ---------------------------------------------------------------- speed_sign: a radar speed sign (red LED digits)
    // { type: "speed_sign", x, y (the box's middle), w? (px, 160), value?: 94 | [[t, value]] (the number shown; null = blank), count?: { from,
    //   to, at, dur? (0.35) } (the digits roll up to the reading: a pitch clocked), unit? ("MPH"; "" = none), color? (#ff3b2f), flash?: [[t0,
    //   t1]] (the reading blinks), pole?: y (a pole down to that y) | false, front?: false } — a black box with a dark bezel, two or three
    //   seven-segment digits (the unlit segments faintly visible), the unit underneath, a glow. Screens may show digits (house rule).
    const SEG7 = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcfgd" };
    OBJ.speed_sign = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, w = o.w ?? 160, h = w * 0.62, x0 = o.x - w / 2, y0 = o.y - h / 2, col = o.color || "#ff3b2f", lw = Math.max(1, w / 60);
        if (o.pole !== false && o.pole != null) { pth31(E.g, `M${q1(o.x)},${q1(y0 + h)} L${q1(o.x)},${q1(o.pole)}`, null, 0, { stroke: INK, "stroke-width": q2(w * 0.07 + 2) }); pth31(E.g, `M${q1(o.x)},${q1(y0 + h)} L${q1(o.x)},${q1(o.pole)}`, null, 0, { stroke: "#7c858c", "stroke-width": q2(w * 0.07) }); }
        E.glow = el("ellipse", { cx: q1(o.x), cy: q1(o.y - h * 0.05), rx: q1(w * 0.75), ry: q1(h * 0.65), fill: col, opacity: 0 }, E.g);
        pth31(E.g, rrect(x0, y0, x0 + w, y0 + h, w * 0.06), "#1b1d20", lw * 1.6);
        pth31(E.g, rrect(x0 + w * 0.05, y0 + h * 0.07, x0 + w * 0.95, y0 + h * 0.8, w * 0.03), "#0b0c0d", lw * 0.8);
        const nd = 2, dW = w * 0.34, dH = h * 0.6, gx = o.x - (nd * dW + (nd - 1) * w * 0.06) / 2, gy = y0 + h * 0.12, sw = dW * 0.17;
        E.D = [];
        for (let k = 0; k < nd; k++) {
          const X = gx + k * (dW + w * 0.06), seg = {}, P = (d) => el("path", { d, fill: col, opacity: 0.12 }, E.g), hs = (yy) => `M${q1(X + sw * 0.6)},${q1(yy)} L${q1(X + dW - sw * 0.6)},${q1(yy)} L${q1(X + dW - sw * 1.1)},${q1(yy + sw * 0.5)} L${q1(X + sw * 1.1)},${q1(yy + sw * 0.5)} L${q1(X + sw * 0.6)},${q1(yy)} L${q1(X + sw * 1.1)},${q1(yy - sw * 0.5)} L${q1(X + dW - sw * 1.1)},${q1(yy - sw * 0.5)} Z`, vs = (xx, ya, yb) => `M${q1(xx)},${q1(ya + sw * 0.3)} L${q1(xx + sw * 0.5)},${q1(ya + sw * 0.8)} L${q1(xx + sw * 0.5)},${q1(yb - sw * 0.8)} L${q1(xx)},${q1(yb - sw * 0.3)} L${q1(xx - sw * 0.5)},${q1(yb - sw * 0.8)} L${q1(xx - sw * 0.5)},${q1(ya + sw * 0.8)} Z`;
          seg.a = P(hs(gy + sw * 0.5)); seg.g = P(hs(gy + dH / 2)); seg.d = P(hs(gy + dH - sw * 0.5));
          seg.f = P(vs(X + sw * 0.5, gy + sw * 0.5, gy + dH / 2)); seg.b = P(vs(X + dW - sw * 0.5, gy + sw * 0.5, gy + dH / 2)); seg.e = P(vs(X + sw * 0.5, gy + dH / 2, gy + dH - sw * 0.5)); seg.c = P(vs(X + dW - sw * 0.5, gy + dH / 2, gy + dH - sw * 0.5));
          E.D.push(seg);
        }
        if (o.unit !== "") { const tx = el("text", { x: q1(o.x), y: q1(y0 + h * 0.93), "text-anchor": "middle", "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": q1(h * 0.13), fill: "#d8dcdf" }, E.g); tx.textContent = o.unit ?? "MPH"; }
        el("path", { d: `M${q1(x0 + w * 0.1)},${q1(y0 + h * 0.1)} L${q1(x0 + w * 0.3)},${q1(y0 + h * 0.1)} L${q1(x0 + w * 0.12)},${q1(y0 + h * 0.5)} Z`, fill: "#ffffff", opacity: 0.08 }, E.g);
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!E.ad && S && o.front !== false && S.front) { E.ad = true; S.front.appendChild(E.g); }
        let v = Array.isArray(o.value) ? null : o.value ?? null;
        if (Array.isArray(o.value)) for (const [kt, kvv] of o.value) if (t >= kt) v = kvv;
        if (o.count) { const C = o.count, u = clamp((t - (C.at ?? 0)) / (C.dur ?? 0.35), 0, 1); if (t >= (C.at ?? 0)) v = Math.round(lerp(C.from ?? 0, C.to, u)); else v = null; }
        const blink = inRanges(o.flash, t) && (t * 3) % 1 < 0.4, str = v == null || blink ? "" : String(Math.max(0, Math.min(99, Math.round(v)))).padStart(2, " ");
        E.D.forEach((seg, k) => { const ch = str[k], lit = ch && ch !== " " ? SEG7[ch] || "" : ""; for (const s2 of "abcdefg") seg[s2].setAttribute("opacity", lit.includes(s2) ? 1 : 0.1); });
        E.glow.setAttribute("opacity", str.trim() ? 0.16 : 0);
      },
    };
    // ================================================================ 6. roller_gate — a steel roller gate / fire shutter with the moves the story needs
    // { type: "roller_gate", id, quad: [tl, tr, br, bl] | door: "<plates_meta door>" | x, y, w, h (the opening; y + h = the floor), color?,
    //   open?: [[t, 0..1]] (as `shutter`: 1 up, 0 down), stuck?: m (default 1: the gate jammed this far off the floor — overrides `open`
    //   until `drop`), drop?: t (the chain is hauled: the last metre falls under gravity, slams, bounces, a dust burst along the floor and a
    //   shake), grind?: { at, dur? (4), from? (1), to? (0) } (a fire shutter grinding down: stuttering descent, the curtain juddering,
    //   grit trickling from the hood), hands?: { n? (5), at?, until? (≤ drop), color? } (grey arms reaching UNDER the gap from the far
    //   side, clawing and slamming the slats), hammer?: [[t0, t1]] (fists on the far side: jolts, bulge, bang marks — from `shutter`),
    //   hood?, panel?: false (default no glass panel), behind?, shake?, z? }
    //   Draws the `shutter` curtain (slats, guides, drum box, bottom rail) and sorts with the actors at the floor line, so a hero sliding
    //   under the gap passes in front of the dead behind it. Pair the chain with a `chain_winch` beside the opening (`wind` on the haul).
    //   Points `bottom` (the curtain's bottom edge middle), `gap` (the floor under the gap's middle), `switch`.
    function rgQuad(o, S) { if (o.quad) return o.quad; const d = o.door && (plateMeta(S.plate).doors || {})[o.door]; if (d && d.quad) return d.quad; return [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]]; }
    function rgOpen(o, S, t) {
      const Q = rgQuad(o, S), Hpx = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), s = o.s || scaleAt(S.plate, Math.max(Q[2][1], Q[3][1]), (Q[2][0] + Q[3][0]) / 2), Hm = Hpx / (UM * s);
      if (o.grind) { const G = o.grind, a = G.at ?? 0, d = G.dur ?? 4, u = clamp((t - a) / d, 0, 1), st = u > 0 && u < 1 ? 0.012 * Math.sin(t * 31) + 0.008 * Math.sin(t * 13.7) : 0; return clamp(lerp(G.from ?? 1, G.to ?? 0, u) + st, 0, 1); }
      const stuckV = o.stuck === false ? null : clamp((o.stuck ?? (o.open != null ? null : 1)) / Math.max(0.1, Hm), 0, 1);
      if (stuckV == null) return clamp(kv31(o.open, t, 0), 0, 1);
      if (o.drop == null || t < o.drop) return o.open != null && o.stuck == null ? clamp(kv31(o.open, t, 0), 0, 1) : stuckV;
      const w = t - o.drop, T = 0.34; if (w < T) return stuckV * (1 - (w / T) * (w / T));
      return Math.max(0, stuckV * 0.05 * Math.exp(-(w - T) * 9) * Math.abs(Math.sin((w - T) * 18)));
    }
    OBJ.roller_gate = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g) }; if (!S) return E;
        const Q = rgQuad(o, S); E.so = { ...o, type: "shutter", quad: Q, panel: o.panel ?? false, open: 1, _stage: S };
        if (o.grind) E.so.shake = [...(o.shake || []), [o.grind.at ?? 0, o.grind.dur ?? 4, 1.3]];
        E.sh = OBJ.shutter.make(E.g, E.so);
        E.hands = el("g", {}, E.g); E.H = [];
        const n = o.hands ? o.hands.n ?? 5 : 0, r = rng(hash("rg31" + (o.id || "") + (o.seed ?? 0)));
        for (let i = 0; i < n; i++) E.H.push({ u: (i + 0.5 + (r() - 0.5) * 0.6) / n, ph: r() * 6, sp: 0.8 + r() * 0.6, arm: pth31(E.hands, "M0,0", null, 0, { stroke: INK }), armC: pth31(E.hands, "M0,0", null, 0, { stroke: (o.hands && o.hands.color) || "#9fb09c" }), hand: pth31(E.hands, "M0,0", (o.hands && o.hands.color) || "#9fb09c", 1.6) });
        if (o.drop != null) { const gid = uid31("rgd"), rg = el("radialGradient", { id: gid }, el("defs", {}, E.g)); for (const [of, op] of [[0, 0.9], [0.6, 0.45], [1, 0]]) el("stop", { offset: of, "stop-color": "#cbc4b4", "stop-opacity": op }, rg); E.dustFill = `url(#${gid})`; }
        E.dust = Array.from({ length: o.drop != null ? 7 : 0 }, () => el("ellipse", { fill: E.dustFill, opacity: 0 }, E.g));
        E.grit = Array.from({ length: o.grind ? 14 : 0 }, () => el("circle", { fill: "#8d877c", opacity: 0 }, E.g));
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S || !E.sh) return; adopt31(E, o, S); if (!on) return;
        const Q = E.so.quad, v = rgOpen(o, S, t), c = 1 - v; E.so.open = v;
        OBJ.shutter.draw(E.sh, E.so, t, on, S); o._z = o.z ?? E.so._z;
        const L = (u) => [lerp(Q[0][0], Q[3][0], u), lerp(Q[0][1], Q[3][1], u)], R = (u) => [lerp(Q[1][0], Q[2][0], u), lerp(Q[1][1], Q[2][1], u)];
        const bl = L(c), br = R(c), fl = Q[3], fr = Q[2], s = o.s || scaleAt(S.plate, Math.max(fl[1], fr[1]), (fl[0] + fr[0]) / 2), gapPx = Math.hypot(fl[0] - bl[0], fl[1] - bl[1]);
        // arms under the gap
        const Hd = o.hands || {}, hu = Math.min(Hd.until ?? 1e9, o.drop ?? 1e9);
        E.H.forEach((h) => {
          const live = t >= (Hd.at ?? 0) && t < hu && gapPx > 6 * s;
          if (!live) { h.arm.setAttribute("d", "M0,0"); h.armC.setAttribute("d", "M0,0"); h.hand.setAttribute("d", "M0,0"); return; }
          const b = [lerp(bl[0], br[0], h.u), lerp(bl[1], br[1], h.u)], f = [lerp(fl[0], fr[0], h.u), lerp(fl[1], fr[1], h.u)];
          const reach = (0.35 + 0.25 * Math.max(0, Math.sin(t * 5 * h.sp + h.ph))) * UM * s, slam = Math.max(0, Math.sin(t * 7 * h.sp + h.ph * 2));
          const root = [lerp(b[0], f[0], 0.55), lerp(b[1], f[1], 0.55) + 2 * s], tip = [root[0] + Math.sin(h.ph + t * 1.3) * 0.14 * UM * s, f[1] + reach * 0.55 - (1 - slam) * 0.12 * UM * s], elb = [(root[0] + tip[0]) / 2 + 0.05 * UM * s, (root[1] + tip[1]) / 2 - 0.02 * UM * s];
          const d = `M${PT(root)} Q${PT(elb)} ${PT(tip)}`, w = Math.max(1.2, 0.07 * UM * s);
          h.arm.setAttribute("d", d); h.arm.setAttribute("stroke-width", q2(w + 2.4)); h.armC.setAttribute("d", d); h.armC.setAttribute("stroke-width", q2(w));
          const hr = Math.max(1.6, 0.06 * UM * s); let hd = circ(tip[0], tip[1], hr); for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + (k - 1) * 0.5; hd += `M${PT([tip[0] + Math.cos(a) * hr, tip[1] + Math.sin(a) * hr])} L${PT([tip[0] + Math.cos(a) * hr * 2, tip[1] + Math.sin(a) * hr * 2])} `; }
          h.hand.setAttribute("d", hd); h.hand.setAttribute("stroke-width", q2(Math.max(0.8, hr * 0.4)));
        });
        // the slam: dust along the floor line
        E.dust.forEach((D, i) => { const w = t - (o.drop ?? 0) - 0.34; if (o.drop == null || w < 0 || w > 1.8) { D.setAttribute("opacity", 0); return; } const u = (i + 0.5) / E.dust.length, p = [lerp(fl[0], fr[0], u), lerp(fl[1], fr[1], u)], r = (0.25 + 0.9 * EASE.out(Math.min(1, w / 1.2))) * UM * s, side = (u - 0.5) * 2; const rr2 = r * (0.7 + ((i * 0.37) % 1) * 0.6); D.setAttribute("cx", q1(p[0] + side * w * 0.7 * UM * s)); D.setAttribute("cy", q1(p[1] - rr2 * 0.3 - w * 0.2 * UM * s)); D.setAttribute("rx", q1(rr2 * 1.2)); D.setAttribute("ry", q1(rr2 * 0.7)); D.setAttribute("opacity", q3(0.85 * Math.min(1, w / 0.12) * (1 - w / 1.8))); });
        // grinding: grit trickling from the hood
        E.grit.forEach((G, i) => { const gd = o.grind, a = gd.at ?? 0, d = gd.dur ?? 4; if (t < a || t > a + d + 0.6) { G.setAttribute("opacity", 0); return; } const per = 0.7, ph = ((t - a) / per + i / E.grit.length) % 1, u = ((i * 0.618) % 1), top = [lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)], y = top[1] + ph * ph * 0.9 * UM * s * 2; G.setAttribute("cx", q1(top[0])); G.setAttribute("cy", q1(y)); G.setAttribute("r", q2(Math.max(0.8, 0.03 * UM * s))); G.setAttribute("opacity", q3(0.8 * (1 - ph))); });
      },
      point(E, o, name, t, S) { S = S || o._stage; if (!S) return null; const Q = rgQuad(o, S), c = 1 - rgOpen(o, S, t ?? 0); if (name === "gap") return [(Q[2][0] + Q[3][0]) / 2, (Q[2][1] + Q[3][1]) / 2]; if (name === "switch") return [Q[1][0] + (Q[1][0] - Q[0][0]) * 0.12, (Q[1][1] + Q[2][1]) / 2]; return [lerp((Q[0][0] + Q[1][0]) / 2, (Q[3][0] + Q[2][0]) / 2, c), lerp((Q[0][1] + Q[1][1]) / 2, (Q[3][1] + Q[2][1]) / 2, c)]; },
    };
    // ================================================================ 7. padlock_snap — a padlock on a gate chain, hit until it springs
    // { type: "padlock_snap", x, y (the lock's body on the gate), s? (px per rig unit; default the plate's ground at `ground` or y + 60 px),
    //   ground?: y (the floor under the gate: sizes the lock and is where it lands), size? (1), hits?: [t…] (bat blows: the lock jumps on
    //   its chain, sparks, a ring), springs?: t (the shackle pops open, the lock drops and bounces on the floor, the chain slithers loose),
    //   chain?: true (a short chain loop through the gate bars), color? (brass #d9a93a), front?: true } — "you swing the bat into the gate's
    //   padlock, once, twice, and it springs": hits [t1, t2] + springs t2 (+ the bat_chop_mid strike on the same beats).
    OBJ.padlock_snap = {
      make(g, o) {
        const E = { g: el("g", {}, g) };
        E.chain = pth31(E.g, "M0,0", null, 0, { stroke: INK }); E.chainC = pth31(E.g, "M0,0", null, 0, { stroke: "#8e969c" });
        E.lock = el("g", {}, E.g); E.shackle = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.lock); E.shackleC = el("path", { fill: "none", stroke: "#c3c9ce", "stroke-linecap": "round" }, E.lock);
        E.body = el("rect", { x: -4.5, y: -4, width: 9, height: 7.5, rx: 1.4, fill: o.color || "#d9a93a", stroke: INK, "stroke-width": 0.9 }, E.lock); el("path", { d: "M0,-1.4 a1.1,1.1 0 1,0 0.01,0 Z M-0.45,-0.6 L-0.9,1.8 L0.9,1.8 L0.45,-0.6 Z", fill: "#2a2216" }, E.lock); el("path", { d: "M-3.4,-3.2 L-3.4,2.4", stroke: "#f3d27a", "stroke-width": 0.8, "stroke-linecap": "round" }, E.lock);
        E.spark = pth31(E.g, "M0,0", null, 0, { stroke: "#ffe28a", opacity: 0 }); E.star = pth31(E.g, "M0,0", "#ffffff", 0.8, { opacity: 0 });
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        if (!E.ad && o.front !== false && S.front) { E.ad = true; S.front.appendChild(E.g); }
        const gy = o.ground ?? o.y + 60, s = (o.s || scaleAt(S.plate, gy, o.x)) * 1.8 * (o.size ?? 1), sp = o.springs;
        let jx = 0, jy = 0, rot = 0, sk = 0;
        for (const h of o.hits || []) { const w = t - h; if (w >= 0 && w < 0.6) { const k = Math.exp(-w * 7); jx += Math.sin(w * 38) * 3 * k; jy += -4 * k * Math.abs(Math.sin(w * 20)); rot += Math.sin(w * 30) * 25 * k; } if (w >= 0 && w < 0.16) sk = Math.max(sk, 1 - w / 0.16); }
        let x = o.x, y = o.y, open = 0;
        if (sp != null && t >= sp) { const w = t - sp, fallH = gy - o.y, T = Math.sqrt((2 * fallH) / (9.8 * UM * s * 0.55)); open = Math.min(1, w / 0.08); if (w < T) { y = o.y + 0.5 * 9.8 * UM * s * 0.55 * w * w; x = o.x + w * 30 * s; rot += w * 540; } else { const w2 = w - T, b = Math.exp(-w2 * 6) * Math.abs(Math.sin(w2 * 14)); y = gy - b * 6 * s - 2.5 * s; x = o.x + T * 30 * s + Math.min(w2, 0.4) * 22 * s; rot = 90 + 15 * Math.exp(-w2 * 5) * Math.sin(w2 * 20); } }
        E.lock.setAttribute("transform", `translate(${q1(x + jx * s * 0.3)},${q1(y + jy * s * 0.3)}) rotate(${q1(rot)}) scale(${q3(s)})`);
        const sh = open ? "M-2.8,-3.6 L-2.8,-6 C-2.8,-10.6 3.8,-10.6 3.8,-6 L3.8,-8.6" : "M-2.8,-3.6 L-2.8,-6 C-2.8,-10.6 3.8,-10.6 3.8,-6 L3.8,-3.6";
        E.shackle.setAttribute("d", sh); E.shackle.setAttribute("stroke-width", 3); E.shackleC.setAttribute("d", sh); E.shackleC.setAttribute("stroke-width", 1.6);
        if (o.chain !== false) { const loose = sp != null && t >= sp ? Math.min(1, (t - sp) / 0.5) : 0, cx = o.x, cy = o.y - 7 * s; let d = ""; for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI * 2, rx = 9 * s, ry = 5 * s + loose * 10 * s, px = cx + Math.cos(a) * rx * (1 - 0.3 * loose), py = cy + Math.sin(a) * ry + loose * 12 * s; d += circ(px, py, 1.6 * s); } E.chain.setAttribute("d", d); E.chain.setAttribute("stroke-width", q2(1.4 * s + 1.6)); E.chainC.setAttribute("d", d); E.chainC.setAttribute("stroke-width", q2(1.4 * s)); }
        if (sk > 0) { let d = "", ds = ""; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.4, r0 = 3 * s, r1 = (7 + 9 * (1 - sk)) * s; d += `${i ? "L" : "M"}${q1(o.x + Math.cos(a) * (i % 2 ? r0 : r1))},${q1(o.y + Math.sin(a) * (i % 2 ? r0 : r1))} `; ds += `M${q1(o.x + Math.cos(a) * r1)},${q1(o.y + Math.sin(a) * r1)} L${q1(o.x + Math.cos(a) * (r1 + 6 * s))},${q1(o.y + Math.sin(a) * (r1 + 6 * s) + 3 * s)} `; } E.star.setAttribute("d", d + "Z"); E.star.setAttribute("opacity", q3(sk)); E.spark.setAttribute("d", ds); E.spark.setAttribute("stroke-width", q2(Math.max(0.8, 0.8 * s))); E.spark.setAttribute("opacity", q3(sk)); }
        else { E.star.setAttribute("opacity", 0); E.spark.setAttribute("opacity", 0); }
      },
    };
    // ---------------------------------------------------------------- mount (no-op without these types)
    function mount31C(S) {
      for (const ob of [...S.objs]) {
        const o = ob.o;
        if (o.type === "rack_fold") rfMount(S, ob);
        if (o.type === "roller_gate" && o.drop != null && o.shake !== false) { const st = S.shot.stage; st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; if (!st.fx.shake.some((q) => q._rg31 && q[0] === o.drop + 0.34)) { const sh = [o.drop + 0.34, 0.28, typeof o.slam_shake === "number" ? o.slam_shake : 4]; sh._rg31 = true; st.fx.shake.push(sh); } }
      }
    }
    HOOKS.onMount("e031_ballpark", { post: mount31C });
    Object.defineProperty(OBJ, "__c31", { value: { UM, netD, netBulge, nbGeo, bcGeo, BC, NET_INK, rfGeo, rfPose, rfTimes, rfMap, rfFinal, rtCam, rtP }, enumerable: false }); // H2-E031 pass 2B reads these (one-line export)
  }
  // ---- H2-E031 engine pass C END
  // ---- H2-E031 engine pass B (baseballs, 2026-11-10)
  // Guide: pipeline/h2/guide/baseballs.md. Everything here is new and additive (no change for shots that do not use it):
  //   OBJ ball (alias baseball)  a thrown ball / tin / small prop: flight from a thrower's hand (or a point) to a target under gravity
  //       (path line / arc / lob / down), depth-correct size (smaller as it flies away), trail + speed blur, spin, seams when big.
  //       Ends: hit (head kill / wrist disarm with the gun skidding away / jaw stagger / body jolt), clang (steel: flash, sound rings,
  //       the dead turn, the ball drops, bounces and piles at the foot), glass (thud, rolls down the slope, drops into the gutter),
  //       bounce / land (+ roll to a rest point), catch, none (flies on). No `t` = a ball lying still (piles too).
  //   OBJ note_ball  the note ball in a close: marker words wrapped on the sphere between the seams, turning into view, written
  //       letter by letter under a marker (Day 25), torchlight, an insert-style backdrop.
  //   step throw  { t: release, throw: { style, to, … ball fields } } on the thrower: agent A's wind-up / release poses, recover,
  //       the hand empties at the release and the ball object starts from that hand.
  // Mount: chained on H2_E025.mount (runs before archery, strikes and hits are added).
  let H2_E031B = null;
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const HID = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const MPU = 0.018, GRAV = 9.81, FOCAL = 1500; // metres per rig unit (a person = 100 ≈ 1.8 m), m/s², default focal length (px)
    const R_UNITS = { baseball: 2.0, ball: 2.0, note_ball: 2.0, softball: 2.7, tin: 3.0, pebble: 1.0, stone: 1.5 }; // radius, rig units
    const SPEED = { line: 36, arc: 18, lob: 13, down: 5 }; // m/s (a pro outfielder: 40 m in ≈ 1.1 s on a line)
    const STYLE_PATH = { over: "line", crowhop: "line", hip: "line", turnless: "line", down: "down", lob: "lob" };
    const STYLE_SPEED = { hip: 30, turnless: 26 };
    const THROWABLE = new Set(["baseball", "ball", "note_ball", "softball", "tin", "pebble", "stone"]);
    THROWABLE.add("kunai"); THROWABLE.add("shuriken"); Object.assign(R_UNITS, { kunai: 3.0, shuriken: 3.0 }); const THROW_ARGS = new Set(["kunai", "shuriken"]); // H2-E034 engine pass A: the ninja's blades (their own options fly with them)
    const BALL_W = "#f6f3ea", BALL_SH = "#d8d1c0", SEAM = "#c62f2a", MARK = "#17171b";
    const isBall = (p) => !p || p === "baseball" || p === "ball" || p === "note_ball" || p === "softball";
    const sgn = (v) => (v < 0 ? -1 : 1);
    const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2] || 0) || 1; return v.length > 2 ? [v[0] / l, v[1] / l, v[2] / l] : [v[0] / l, v[1] / l]; };
    const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

    // ---- the baseball's seam on the unit sphere + the panel where notes are written (the point farthest from the seam), as a frame
    // (right, up, front): ball coords x = right, y = up, z = toward the viewer when the note faces the camera.
    const SEAMPTS = (() => {
      const a = 0.69, b = 0.31, c = 2 * Math.sqrt(a * b), P = [];
      for (let i = 0; i < 120; i++) { const t = (i / 120) * 2 * Math.PI; P.push([a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), c * Math.sin(2 * t)]); }
      const far = (v) => { let m = 9; for (const p of P) m = Math.min(m, 1 - dot3(p, v)); return m; };
      let F = [0, 0, 1], bd = -1;
      for (let th = 2; th < 180; th += 4) for (let ph = 0; ph < 360; ph += 4) { const v = [Math.sin(th * D2R) * Math.cos(ph * D2R), Math.sin(th * D2R) * Math.sin(ph * D2R), Math.cos(th * D2R)], d = far(v); if (d > bd) { bd = d; F = v; } }
      // the panel's long axis: the tangent direction that runs farthest before it meets the seam (the note's lines run along it)
      const t0 = nrm(cross3(F, Math.abs(F[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), t1 = cross3(F, t0);
      let R = t0, best = -1;
      for (let al = 0; al < 180; al += 4) {
        const d = [t0[0] * Math.cos(al * D2R) + t1[0] * Math.sin(al * D2R), t0[1] * Math.cos(al * D2R) + t1[1] * Math.sin(al * D2R), t0[2] * Math.cos(al * D2R) + t1[2] * Math.sin(al * D2R)];
        let run = 0;
        for (const sd of [1, -1]) for (let s = 2; s <= 150; s += 2) { const v = [F[0] * Math.cos(s * D2R) + sd * d[0] * Math.sin(s * D2R), F[1] * Math.cos(s * D2R) + sd * d[1] * Math.sin(s * D2R), F[2] * Math.cos(s * D2R) + sd * d[2] * Math.sin(s * D2R)]; if (far(v) < 0.004) { run += s; break; } }
        if (run > best) { best = run; R = d; }
      }
      // the note's lines run ACROSS the lobe (its long axis — lobe, waist, the other lobe — runs up the ball: room for 3–4 lines)
      const Rl = cross3(R, F), U = cross3(F, Rl); R = Rl;
      return P.map((p) => [dot3(p, R), dot3(p, U), dot3(p, F)]);
    })();
    // a ball-coords point / vector → screen offset (unit radius) + depth, for an orientation { lam (spin about up), pit (tilt), rol (roll) }
    function orient(o) { const cl = Math.cos(o.lam), sl = Math.sin(o.lam), cp = Math.cos(o.pit), sp = Math.sin(o.pit), cr = Math.cos(o.rol), sr = Math.sin(o.rol); return { cl, sl, cp, sp, cr, sr }; }
    function proj(R, v) {
      const x1 = v[0] * R.cl + v[2] * R.sl, z1 = -v[0] * R.sl + v[2] * R.cl, y1 = v[1];
      const y2 = y1 * R.cp - z1 * R.sp, z2 = y1 * R.sp + z1 * R.cp, sx = x1, sy = -y2;
      return [sx * R.cr - sy * R.sr, sx * R.sr + sy * R.cr, z2];
    }
    // ---- note text → lines (≤ maxL), breaking after a full stop when it can
    function noteLines(o) {
      if (Array.isArray(o.lines)) return o.lines.map(String);
      const txt = String(o.text || "").trim(); if (!txt) return [];
      if (txt.includes("\n")) return txt.split("\n").map((s) => s.trim()).filter(Boolean);
      const words = txt.split(/\s+/), len = txt.length, maxL = o.maxLines || 4, want = len <= 11 ? 1 : len <= 24 ? 2 : len <= 38 ? 3 : 4;
      const wrap = (lim, force) => { const L = []; let cur = ""; for (const w of words) { if (cur && (cur.length + 1 + w.length > lim)) { L.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; if (force && /[.!?]$/.test(cur) && cur.length >= lim * 0.45) { L.push(cur); cur = ""; } } if (cur) L.push(cur); return L; };
      for (let lim = Math.max(Math.ceil(len / want) + 1, ...words.map((w) => w.length)); lim < 60; lim++) { const a = wrap(lim, true); if (a.length <= maxL) return a; const b = wrap(lim, false); if (b.length <= maxL) return b; }
      return [txt];
    }
    const ADV = (ch) => (ch === " " ? 0.36 : /[.,'!:;]/.test(ch) ? 0.3 : /[MW]/.test(ch) ? 0.86 : /[I1]/.test(ch) ? 0.34 : 0.64);
    // char layout on the sphere: [{ ch, lam, phi, fs }] (unit sphere, fs in radius units)
    function noteLayout(o) {
      const L = noteLines(o); if (!L.length) return [];
      const n = L.length, dphi = Math.min(0.36, 1.3 / n), span = o.span || 1.45;
      let fs = 0.8 * dphi;
      for (const s of L) { const w = [...s].reduce((a, c) => a + ADV(c), 0); fs = Math.min(fs, span / Math.max(1, w)); }
      const out = [];
      L.forEach((s, i) => {
        const phi = ((n - 1) / 2 - i) * dphi + (o.lat ?? 0.06), chars = [...s], w = chars.reduce((a, c) => a + ADV(c), 0) * fs;
        let x = -w / 2;
        chars.forEach((ch) => { const a = ADV(ch) * fs; if (ch !== " ") out.push({ ch, lam: (x + a / 2) / Math.max(0.3, Math.cos(phi)), phi, fs }); x += a; });
      });
      return out;
    }
    // ---- one sphere drawing (the flying ball and the note ball share it): body, shade, scuffs, seams + stitches, marker words
    function mkSphere(g, uid, opts) {
      const E = { g: el("g", { "data-layout-allow-overlap": "" }, g) }, cid = "b31c" + uid; // marker letters wrap the sphere and overlap on purpose (hyperframes check)
      const defs = el("defs", {}, E.g), cp = el("clipPath", { id: cid }, defs); E.clipC = el("circle", { cx: 0, cy: 0, r: 1 }, cp);
      E.body = el("circle", { cx: 0, cy: 0, r: 1, fill: opts.color || BALL_W }, E.g);
      E.inner = el("g", { "clip-path": `url(#${cid})` }, E.g);
      E.shade = el("circle", { cx: 0, cy: 0, r: 1, fill: BALL_SH, opacity: 0.85 }, E.inner);
      E.hi = el("circle", { cx: 0, cy: 0, r: 1, fill: opts.color || BALL_W }, E.inner);
      E.smudge = (opts.scuff || opts.grass) ? Array.from({ length: 7 }, (_, i) => el("ellipse", { fill: i % 2 && opts.grass ? "#7d9a45" : "#9c8a66", opacity: 0 }, E.inner)) : [];
      const r = rng(hash("b31s" + (opts.seed ?? 3)));
      E.smV = E.smudge.map(() => nrm([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]));
      E.smS = E.smudge.map(() => 0.07 + r() * 0.12);
      E.seam = el("path", { fill: "none", stroke: SEAM, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.inner);
      E.stitch = el("path", { fill: "none", stroke: SEAM, "stroke-linecap": "round" }, E.inner);
      E.lay = opts.layout || [];
      E.chars = E.lay.map((c) => { const t = el("text", { x: 0, y: 0, "font-family": "H2Hand, 'Segoe Print', 'Comic Sans MS', cursive", "font-weight": 700, "font-size": 1, fill: MARK, "text-anchor": "middle", "dominant-baseline": "central", opacity: 0 }, E.inner); t.textContent = c.ch; return t; });
      E.rim = el("circle", { cx: 0, cy: 0, r: 1, fill: "none", stroke: INK }, E.g);
      return E;
    }
    // draw it at (cx, cy) radius rp px; ori = { lam, pit, rol }; stretch = [ang, s] speed blur; reveal(i) → 0..1 per char (write-on)
    function drawSphere(E, cx, cy, rp, ori, opts, stretch, reveal) {
      const show = rp > 0.3; E.g.setAttribute("opacity", show ? (opts.alpha ?? 1) : 0); if (!show) return;
      let tf = `translate(${f1(cx)},${f1(cy)})`;
      if (stretch && stretch[1] > 1.02) tf += ` rotate(${f1(stretch[0])}) scale(${f3(stretch[1])},${f3(1 / Math.sqrt(stretch[1]))}) rotate(${f1(-stretch[0])})`;
      E.g.setAttribute("transform", tf);
      for (const c of [E.clipC, E.body, E.rim]) c.setAttribute("r", f2(rp));
      E.rim.setAttribute("stroke-width", f2(Math.max(0.7, Math.min(rp * 0.2, 1.2 + rp * 0.03))));
      const big = rp >= 5;
      E.shade.setAttribute("r", f2(rp)); E.shade.setAttribute("opacity", big ? 0.85 : 0);
      E.hi.setAttribute("cx", f2(-rp * 0.16)); E.hi.setAttribute("cy", f2(-rp * 0.2)); E.hi.setAttribute("r", f2(rp * 0.93)); E.hi.setAttribute("opacity", big ? 1 : 0);
      const R = orient(ori);
      // scuffs / grass stains: soft blotches fixed on the leather (they turn with it)
      E.smudge.forEach((e, i) => { const p = proj(R, E.smV[i]); if (p[2] < 0.1 || rp < 4) { e.setAttribute("opacity", 0); return; } const s = E.smS[i] * rp; e.setAttribute("cx", f2(p[0] * rp)); e.setAttribute("cy", f2(p[1] * rp)); e.setAttribute("rx", f2(s * 1.5)); e.setAttribute("ry", f2(s * 0.45 * (0.35 + 0.65 * p[2]))); e.setAttribute("transform", `rotate(${f1(Math.atan2(p[1], p[0]) / D2R + 90 + i * 23)} ${f2(p[0] * rp)} ${f2(p[1] * rp)})`); e.setAttribute("opacity", f3((opts.scuff || opts.grass || 0.5) * 0.2 * Math.min(1, p[2] * 2))); });
      // seams (red), stitches when large
      if (rp >= 3.2) {
        let d = "", st = ""; const P = SEAMPTS.map((v) => proj(R, v)), n = P.length;
        for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if (a[2] > 0.02 && b[2] > 0.02) d += `M${f2(a[0] * rp)},${f2(a[1] * rp)} L${f2(b[0] * rp)},${f2(b[1] * rp)} `; }
        if (rp >= 13) for (let i = 0; i < n; i += 2) { const a = P[i], b = P[(i + 1) % n]; if (a[2] < 0.15) continue; const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, h = 0.055 * Math.sqrt(a[2]); st += `M${f2((a[0] - nx * h + tx * 0.3) * rp)},${f2((a[1] - ny * h + ty * 0.3) * rp)} L${f2(a[0] * rp)},${f2(a[1] * rp)} L${f2((a[0] + nx * h + tx * 0.3) * rp)},${f2((a[1] + ny * h + ty * 0.3) * rp)} `; }
        E.seam.setAttribute("d", d); E.seam.setAttribute("stroke-width", f2(Math.max(0.6, rp * (rp < 10 ? 0.09 : 0.026))));
        E.stitch.setAttribute("d", st); E.stitch.setAttribute("stroke-width", f2(rp * 0.014));
      } else { E.seam.setAttribute("d", ""); E.stitch.setAttribute("d", ""); }
      // the marker words, letter by letter on the curve
      E.chars.forEach((t, i) => {
        const c = E.lay[i], rv = reveal ? reveal(i) : 1;
        const cph = Math.cos(c.phi), sph = Math.sin(c.phi), cl = Math.cos(c.lam), sl = Math.sin(c.lam);
        const p = proj(R, [cph * sl, sph, cph * cl]);
        if (p[2] < 0.06 || rv <= 0 || rp < 6) { t.setAttribute("opacity", 0); return; }
        const eu = proj(R, [cph * cl, 0, -cph * sl]), ev = proj(R, [-sph * sl, cph, -sph * cl]);
        const fs = c.fs * rp;
        t.setAttribute("font-size", f2(fs));
        t.setAttribute("transform", `matrix(${f3(eu[0])},${f3(eu[1])},${f3(-ev[0])},${f3(-ev[1])},${f2(p[0] * rp)},${f2(p[1] * rp)})`);
        t.setAttribute("opacity", f3(Math.min(1, (p[2] - 0.06) / 0.18) * Math.min(1, rv) * (opts.ink ?? 0.94)));
      });
    }

    // ---- actors, pure in time (their own hit-stop clock)
    function actorAt(A, T) {
      const ta = aClock(A, T), st = actorState(A, ta, CUR ? CUR.plate : null), J = actorJoints(A, st, ta, 1), hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1;
      return { st, J, hs, f, P: (q) => [st.x + f * q[0] * hs, st.y + q[1] * hs] };
    }
    const propObj = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    function propAt(A, T, key) { let p = A[key] || null; for (const s of A.do || []) { if (s.t > T) break; if (s[key] !== undefined) p = s[key]; } return propObj(p); }
    // where on a body: head / temple / face / jaw / wrist / hand / chest …
    function ptOf(J, part, hand) {
      if (part === "jaw") return [J.head.c[0] + 5.5, J.head.c[1] + 6.5];
      if (part === "temple") return [J.head.c[0] + 2, J.head.c[1] - 2];
      if (part === "wrist" || part === "hand") { const h = J.hand[hand ?? 1], e = (J.elbow || [])[hand ?? 1]; return part === "wrist" && e ? [lerp(h[0], e[0], 0.18), lerp(h[1], e[1], 0.18)] : h; }
      return bodyPt(J, part);
    }
    const HEADS = new Set(["head", "temple", "face", "jaw", "neck"]);
    const k2Z = (k, S) => ((plateMeta(S.plate).focal) || FOCAL) * MPU / Math.max(0.05, k); // metres from the camera at a px/unit scale
    // px per rig unit at a floor y; a y above the plate's ground line (a wall, a roof, the sky) falls back to the top of the walk band
    const kAt = (S, y) => { const v = scaleAt(S.plate, y); if (v > 0.45) return v; const w = plateMeta(S.plate).walk; return Math.max(0.45, (w ? scaleAt(S.plate, w[1]) : 1) || 1); };
    function handOf(A, T, o) {
      if (o.hand != null) return o.hand;
      const p2 = propAt(A, T - 0.01, "prop2"), p1 = propAt(A, T - 0.01, "prop");
      if (p2 && THROWABLE.has(p2.type) && !(p1 && THROWABLE.has(p1.type))) return 0;
      return 1;
    }
    // ---- the flight: release P0 (the hand at t), landing P1 (a point / a body part at arrival), gravity bump (apex = g F² / 8 metres
    // at that depth), perspective-correct along depth (size and spacing follow 1 / distance)
    function ballPath(o, S) {
      if (o._bp) return o._bp;
      const T0 = o.t ?? 0, prev = CUR; CUR = S;
      try {
        let P0, k0, A = null, hand = 1, f0 = 1;
        if (typeof o.from === "string" && S.actors[o.from]) { A = S.actors[o.from]; hand = handOf(A, T0, o); const Z = actorAt(A, T0), BA = H.E031A && H.E031A.ballAt; let q = Z.J.hand[hand]; try { if (BA) q = BA(Z.J, hand) || q; } catch (e) { /* older rig */ } P0 = Z.P(q); k0 = Z.hs; f0 = Z.f; }
        else { P0 = Array.isArray(o.from) ? o.from : [o.x ?? 960, o.y ?? 540]; k0 = o.s0 ?? (o.floor0 != null ? kAt(S, o.floor0) : null); } // a point (often off-screen): same depth as the target unless s0 / floor0 say
        const B = o.to && !Array.isArray(o.to) && o.to.actor ? S.actors[o.to.actor] : null, part = B ? o.to.pt || "head" : null;
        const R0 = (R_UNITS[o.prop || "baseball"] ?? 2.05) * (o.size || 1);
        const end = o.end || (B ? (o.catch ? "catch" : "hit") : "bounce"), ground = end === "bounce" || end === "land";
        let P1, k1, floor = o.floor, F = o.flight, pathK = o.path || (o.style && STYLE_PATH[o.style]) || "line";
        const speed = o.speed ?? (o.style && STYLE_SPEED[o.style]) ?? SPEED[pathK] ?? 30;
        const flightFor = (Pa, ka) => {
          const k0e = k0 ?? ka, kk = 2 / (1 / k0e + 1 / ka), lat = (Math.hypot(Pa[0] - P0[0], Pa[1] - P0[1]) / kk) * MPU, dz = o.depth === false ? 0 : k2Z(ka, S) - k2Z(k0e, S), d = o.dist ?? Math.hypot(lat, dz); // metres (dist = the real throw length when the thrower is off-screen)
          return clamp(pathK === "down" ? (-speed + Math.sqrt(speed * speed + 2 * GRAV * d)) / GRAV : d / speed, 0.08, 5);
        };
        if (B) {
          let Tg = T0 + (F ?? 0.5);
          for (let it = 0; it < 3; it++) { const Z = actorAt(B, Tg - 0.004); P1 = Z.P(ptOf(Z.J, part, o.to.hand)); k1 = Z.hs; if (floor == null) floor = Z.st.y; if (o.flight != null) break; F = flightFor(P1, k1); Tg = T0 + F; }
        } else {
          P1 = Array.isArray(o.to) ? o.to.slice() : [P0[0] + f0 * 900, P0[1] + 40];
          k1 = o.s1 ?? o.s ?? kAt(S, floor ?? P1[1]);
          if (ground) P1 = [P1[0], P1[1] - R0 * k1]; // a ground point: the ball's centre sits one radius above it
          if (F == null) F = flightFor(P1, k1);
        }
        if (k0 == null) k0 = k1;
        const persp = o.depth !== false && Math.abs(k1 / k0 - 1) > 0.06;
        const Hpx = o.arc != null ? o.arc * Math.max(Math.abs(P1[0] - P0[0]) * 0.95, 160) : null, apexM = o.apex ?? (GRAV * F * F) / 8;
        return HID(o, "_bp", { T0, T1: T0 + F, F, P0, P1, k0, k1, persp, Hpx, apexM, A, B, part, hand, end, R0, floor, f0, pathK });
      } finally { CUR = prev; }
    }
    function pathAt(Q, u) {
      const w0 = (1 - u) * (Q.persp ? Q.k0 : 1), w1 = u * (Q.persp ? Q.k1 : 1), W = w0 + w1 || 1;
      const k = Q.persp ? 1 / ((1 - u) / Q.k0 + u / Q.k1) : lerp(Q.k0, Q.k1, u);
      const bump = Q.Hpx != null ? 4 * Q.Hpx * u * (1 - u) : ((4 * Q.apexM * u * (1 - u)) / MPU) * k;
      return [(w0 * Q.P0[0] + w1 * Q.P1[0]) / W, (w0 * Q.P0[1] + w1 * Q.P1[1]) / W - bump, k];
    }
    const velAt = (Q, u) => { const a = pathAt(Q, Math.max(0, u - 0.01)), b = pathAt(Q, Math.min(1.6, u + 0.01)), dt = (Math.min(1.6, u + 0.01) - Math.max(0, u - 0.01)) * Q.F; return [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt]; };
    // ---- after the end: a sampled trajectory (gravity, bounces with restitution, rolling friction), warped to stop on its rest point
    function simulate(start, v, cfg) {
      const dt = 1 / 120, out = [], bounces = [];
      let [x, y] = start, [vx, vy] = v, rot = 0, rolling = false, t = 0;
      const r = cfg.r, fl = cfg.floor - r, g = cfg.g;
      for (; t < (cfg.maxT ?? 4); t += dt) {
        out.push([x, y, rot]);
        if (cfg.clipY != null && y > cfg.clipY + 3 * r) break;
        if (!rolling) { vy += g * dt; x += vx * dt; y += vy * dt; if (y >= fl && cfg.clipY == null) { y = fl; if (vy > cfg.vmin) { vy = -vy * cfg.e; vx *= 0.72; bounces.push(t); } else { vy = 0; rolling = true; } } }
        else { vx *= Math.exp(-cfg.mu * dt); x += vx * dt; if (Math.abs(vx) < 4) break; }
        rot += ((vx * dt) / Math.max(1, r)) * (180 / Math.PI);
      }
      out.push([x, y, rot]);
      if (cfg.rest && out.length > 2) { const dx = cfg.rest[0] - x, n = out.length - 1; out.forEach((p, i) => { const w = smooth(i / n); p[0] += dx * w; p[2] += ((dx * w) / Math.max(1, r)) * (180 / Math.PI); }); }
      return { s: out, dt, bounces, dur: out.length * dt };
    }
    function samp(P, tau) { const i = tau / P.dt, a = Math.floor(i); if (a >= P.s.length - 1) return P.s[P.s.length - 1]; if (a < 0) return P.s[0]; const u = i - a, p = P.s[a], q = P.s[a + 1]; return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)]; }
    // polyline helpers (glass roll)
    function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
    function polyAt(pts, d) { for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (d <= l || i === pts.length - 1) { const u = l ? clamp(d / l, 0, 1) : 1; return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; } d -= l; } return pts[pts.length - 1]; }
    // everything after the end, built once (lazy, after the strike holds exist): { kind, P (samples) | roll, T1, hideAt, knock }
    function afterPath(o, S) {
      if (o._ap) return o._ap;
      const Q = ballPath(o, S), k = Q.k1, rp = Q.R0 * k, pxm = k / MPU, g = GRAV * pxm, v = velAt(Q, 1), end = Q.end, A = { kind: end, T1: Q.T1 };
      const rest = o.rest ? (Array.isArray(o.rest) ? o.rest : (() => { const B2 = S.actors[o.rest.actor]; if (!B2) return null; const Z = actorAt(B2, Q.T1 + 1.5); return [Z.st.x + Z.f * (o.rest.dx ?? 16) * Z.hs, Z.st.y + (o.rest.dy ?? 4) * Z.hs]; })()) : null;
      if (end === "clang") {
        const floor = rest ? rest[1] : Q.floor ?? Q.P1[1] + 1.1 * pxm;
        const back = -sgn(v[0] || -Q.f0) * Math.min(Math.abs(v[0]) * 0.18, 2.6 * pxm);
        const rx = rest ? rest[0] : (o._pileX ?? Q.P1[0]);
        A.P = simulate(Q.P1, [back, -1.3 * pxm], { r: rp, floor, g, e: 0.42, vmin: 0.9 * pxm, mu: 3.2, rest: [rx, floor] });
      } else if (end === "hit") {
        // off a skull / a wrist: a short pop back toward the thrower and up, then down to the floor at the victim's feet (a little nearer
        // the camera: behind a counter that stands in front of the victim, it drops out of sight)
        const floor = rest ? rest[1] : (Q.floor ?? Q.P1[1] + 1.4 * pxm) + 0.25 * pxm;
        const bx = -sgn(v[0] || -Q.f0) * Math.min(Math.abs(v[0]) * 0.1, 1.1 * pxm) + (o.bounceDx ?? 0) * pxm;
        A.P = simulate(Q.P1, [bx, -2.4 * pxm], { r: rp, floor, g, e: 0.4, vmin: 0.9 * pxm, mu: 4.5, rest, clipY: o.clip });
        if (Q.B && (Q.part === "wrist" || Q.part === "hand") && o.disarm !== false) A.knock = true;
      } else if (end === "glass") {
        const pts = [Q.P1, ...(o.roll || [[Q.P1[0] + 120, Q.P1[1] + 60]])], L = polyLen(pts), Lm = L / pxm;
        const tr = o.rollDur ?? clamp(Math.sqrt((2 * Math.max(0.2, Lm)) / 2.4), 0.45, 2.6);
        A.roll = { pts, L, tr, hop: 0.12, gutter: o.gutter !== false, drop: o.fall };
        const endP = pts[pts.length - 1];
        if (o.fall != null) A.P = simulate([endP[0], endP[1] - rp], [(endP[0] - pts[pts.length - 2][0]) / tr * 0.8, 0], { r: rp, floor: o.fall, g, e: 0.4, vmin: 0.9 * pxm, mu: 3, rest });
        else A.P = { s: [[endP[0], endP[1] - rp, 0], [endP[0] + 0.15 * rp, endP[1] + 2.6 * rp, 40]], dt: 0.14, bounces: [], dur: 0.28 }; // drops into the gutter
        A.clipY = o.fall != null ? null : endP[1] + 0.2 * rp;
      } else if (end === "bounce" || end === "land") {
        const floor = Q.P1[1] + rp, hop = end === "land" ? 1.1 : 3.4;
        A.P = simulate(Q.P1, [v[0] * (end === "land" ? 0.35 : 0.55), -Math.min(Math.abs(v[1]) * 0.45 + 0.3 * pxm, hop * pxm)], { r: rp, floor: rest ? rest[1] : floor, g, e: 0.4, vmin: 0.8 * pxm, mu: end === "land" ? 4.5 : 2.2, rest });
      }
      return HID(o, "_ap", A);
    }

    // ---- OBJ ball
    let UID31 = 0;
    const BALLDEF = {
      make: (g, o, id) => {
        const S = o._stage, uid = String(id || "b" + ++UID31).replace(/[^a-zA-Z0-9_-]/g, "");
        if (o.front !== false && S && S.front && g.parentNode !== S.front) { try { S.front.appendChild(g); } catch (e) { /* validator */ } }
        const E = { g, uid, seed: o.seed ?? hash(`${o.t}|${o.from}|${JSON.stringify(o.to || [o.x, o.y])}`) };
        E.trail = [0, 1, 2].map(() => el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g));
        E.fx = el("g", {}, g);
        E.flash = el("circle", { r: 1, fill: "#fff6cf", opacity: 0 }, E.fx);
        E.rays = el("path", { fill: "none", stroke: "#fff8dc", "stroke-linecap": "round", opacity: 0 }, E.fx);
        E.rings = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: o.ringColor || "#fff3c4", "stroke-linecap": "round", opacity: 0 }, E.fx));
        // after the end the ball lies / rolls / bounces on a floor: those parts sort with the actors by depth (a ball at the shutter's foot
        // is behind the dead standing in front of it) — a sortable helper entry whose z the draw sets every frame
        E.ground = el("g", {}, null); E.gz = { type: "ball_ground" };
        if (S && o.layer !== "front") { HID(E.gz, "_z", 0); S.objs.push({ o: E.gz, g: E.ground, E: {}, sortable: true }); } else E.ground = g;
        E.puff = Array.from({ length: 3 }, () => el("ellipse", { fill: "#cfc8b8", opacity: 0 }, E.ground));
        E.shadow = el("ellipse", { fill: "#000", opacity: 0 }, E.ground);
        E.knock = null;
        const pr = o.prop || "baseball";
        if (isBall(pr)) E.sph = mkSphere(g, uid, { seed: E.seed, scuff: o.scuff ?? (o.text ? 0.7 : 0.25), grass: o.grass ?? (o.text ? 0.6 : 0), layout: o.text || o.lines ? noteLayout(o) : [], color: o.color });
        else { E.pg = el("g", {}, g); if (H.PROPS[pr]) H.PROPS[pr](E.pg, { centered: true, ...(o.propArgs || {}) }); else el("circle", { r: 2, fill: "#888", stroke: INK, "stroke-width": 0.6 }, E.pg); }
        return E;
      },
      draw: (E, o, t, on, S) => {
        const hideAll = () => { E.trail.forEach((p) => p.setAttribute("opacity", 0)); if (E.sph) E.sph.g.setAttribute("opacity", 0); if (E.pg) E.pg.setAttribute("opacity", 0); E.shadow.setAttribute("opacity", 0); };
        const fxOff = () => { E.flash.setAttribute("opacity", 0); E.rays.setAttribute("opacity", 0); E.rings.forEach((p) => p.setAttribute("opacity", 0)); E.puff.forEach((p) => p.setAttribute("opacity", 0)); };
        if (!on) { hideAll(); fxOff(); if (E.knock) E.knock.setAttribute("opacity", 0); return; }
        const pr = o.prop || "baseball";
        // a ball lying still (no flight): x, y = the ground point; pile: n balls heaped round it
        if (o.t == null && !o.from) {
          const k = o.s ?? kAt(S, o.y ?? 900), rp = Math.max(o.minR ?? 3.2, (R_UNITS[pr] ?? 2.0) * (o.size || 1) * k);
          const n = o.pile || 1;
          if (n > 1 && !E.pileEls) { E.pileEls = []; for (let i = 1; i < n; i++) E.pileEls.push(mkSphere(E.g, E.uid + "p" + i, { seed: E.seed + i, scuff: 0.4 })); }
          const offs = (i) => { const r = rng(hash("pile" + (o.seed ?? 1) + ":" + i)); const row = i < 4 ? 0 : 1; return [((i % 4) - 1.5 + (row ? 0.5 : 0)) * 2.05 * rp + (r() - 0.5) * rp, -row * 1.6 * rp + (r() - 0.5) * 0.5 * rp]; };
          if (E.sph) drawSphere(E.sph, o.x, (o.y ?? 900) - rp, rp, { lam: o.spin != null ? o.spin * D2R : 0, pit: (o.pitch ?? 12) * D2R, rol: (o.roll ?? 0) * D2R }, o, null, null);
          else if (E.pg) { E.pg.setAttribute("transform", `translate(${f1(o.x)},${f1((o.y ?? 900) - rp)}) rotate(${f1(o.rot || 0)}) scale(${f3(k * (o.size || 1))})`); E.pg.setAttribute("opacity", 1); }
          (E.pileEls || []).forEach((P, i) => { const d = offs(i + 1); drawSphere(P, o.x + d[0], (o.y ?? 900) - rp + d[1], rp, { lam: i * 1.7, pit: 0.3, rol: i * 0.9 }, { alpha: 1 }, null, null); });
          E.shadow.setAttribute("cx", f1(o.x)); E.shadow.setAttribute("cy", f1(o.y ?? 900)); E.shadow.setAttribute("rx", f1(rp * (n > 1 ? 4.5 : 1.1))); E.shadow.setAttribute("ry", f1(rp * 0.3)); E.shadow.setAttribute("opacity", 0.22);
          E.trail.forEach((p) => p.setAttribute("opacity", 0)); fxOff();
          return;
        }
        const Q = ballPath(o, S), tau = t - Q.T0;
        if (tau < 0) { hideAll(); fxOff(); if (E.knock) E.knock.setAttribute("opacity", 0); return; }
        const Aft = afterPath(o, S);
        let x, y, k, rot = 0, stretch = null, vis = true, clipY = null;
        const lam0 = (o.spin0 ?? (E.seed % 360)) * D2R, spinRate = (o.spinRate ?? (Q.pathK === "lob" ? 280 : 900)) * D2R;
        if (tau < Q.F || Q.end === "none") {
          const u = tau / Q.F; if (Q.end === "none" && u > 3) { hideAll(); fxOff(); return; }
          [x, y, k] = pathAt(Q, u);
          const v = velAt(Q, Math.min(u, 1.5)), sp = Math.hypot(v[0], v[1]), rp0 = Q.R0 * k;
          rot = (tau * spinRate) / D2R * -sgn(v[0] || 1);
          stretch = [Math.atan2(v[1], v[0]) / D2R, 1 + Math.min(1.1, (sp / 30) / Math.max(2, rp0 * 3.2))];
          if (o.nose) E.noseAng = stretch[0]; // H2-E034 2026-11-14 (owner): `nose: true` = a blade flies point first, straight, no spin
          // the trail: three overlapping strokes, thinner and fainter toward the tail (≈ the last 0.09 s of flight)
          const back = (s) => pathAt(Q, Math.max(0, u - s / Q.F));
          const segs = [[0.09, 0.06, 0.5, 0.12], [0.06, 0.03, 0.95, 0.2], [0.03, 0.004, 1.5, 0.3]];
          E.trail.forEach((p, i) => { const [s0, s1, w, a] = segs[i]; if (u <= 0.002 || sp < 60) { p.setAttribute("opacity", 0); return; } const a0 = back(s0), a1 = back((s0 + s1) / 2), a2 = back(s1); p.setAttribute("d", `M${f1(a0[0])},${f1(a0[1])} Q${f1(a1[0])},${f1(a1[1])} ${f1(a2[0])},${f1(a2[1])}`); p.setAttribute("stroke-width", f2(Math.max(0.8, w * rp0 * 1.2))); p.setAttribute("opacity", f3(a * Math.min(1, u * Q.F / 0.05))); });
          E.shadow.setAttribute("opacity", 0);
        } else {
          E.trail.forEach((p) => p.setAttribute("opacity", 0));
          const s2 = t - Q.T1; k = Q.k1;
          if (Q.end === "catch") vis = false;
          else if (Aft.roll) {
            const R = Aft.roll, rp0 = Q.R0 * k;
            if (s2 < R.tr) { const u = s2 / R.tr, d = R.L * u * u, p = polyAt(R.pts, d), hop = s2 < 0.18 ? Math.sin((s2 / 0.18) * Math.PI) * R.hop / MPU * k * 0.5 : 0; x = p[0]; y = p[1] - rp0 - hop; rot = (d / Math.max(1, rp0)) * (180 / Math.PI); }
            else { const p = samp(Aft.P, s2 - R.tr); x = p[0]; y = p[1]; rot = (R.L / Math.max(1, rp0)) * (180 / Math.PI) + p[2]; if (s2 - R.tr > Aft.P.dur + 0.05 && Aft.clipY != null) vis = false; }
            clipY = Aft.clipY;
          } else if (Aft.P) { const p = samp(Aft.P, s2); x = p[0]; y = p[1]; rot = p[2]; clipY = o.clip ?? null; }
          else { x = Q.P1[0]; y = Q.P1[1]; }
          // a soft shadow under a ball on the floor
          const fl = Aft.P && !Aft.roll ? Aft.P.s[Aft.P.s.length - 1][1] + Q.R0 * k : null;
          if (vis && fl != null && clipY == null) { const hgt = Math.max(0, fl - (y + Q.R0 * k)); E.shadow.setAttribute("cx", f1(x)); E.shadow.setAttribute("cy", f1(fl)); E.shadow.setAttribute("rx", f1(Q.R0 * k * 1.1)); E.shadow.setAttribute("ry", f1(Q.R0 * k * 0.32)); E.shadow.setAttribute("opacity", f3(0.25 * Math.max(0, 1 - hgt / (Q.R0 * k * 12)))); }
          else E.shadow.setAttribute("opacity", 0);
        }
        // which layer: in flight (and on a roof's glass) over everything; after the end on the floor, sorted by its depth
        const onFloor = tau >= Q.F && E.ground !== E.g && !Aft.roll && Q.end !== "none" && Q.end !== "catch";
        const body = E.sph ? E.sph.g : E.pg, wantP = onFloor ? E.ground : E.g;
        if (body && body.parentNode !== wantP) wantP.appendChild(body);
        if (E.ground !== E.g) { const zf = Aft.P ? Aft.P.s[Aft.P.s.length - 1][1] + Q.R0 * Q.k1 : Q.P1[1]; E.gz._z = (o.z ?? zf) + (Q.end === "hit" ? 2 : 0.5); }
        if (E.knock) E.gz._z = Math.max(E.gz._z, (Q.floor ?? 0) + 2);
        // draw the ball / the prop
        const rp = Q.R0 * k;
        let alpha = vis ? 1 : 0;
        if (vis && clipY != null && y - rp > clipY) alpha = 0; // sunk behind the gutter lip / the counter
        else if (vis && clipY != null && y + rp > clipY) alpha = clamp((clipY - (y - rp)) / (2 * rp), 0, 1) > 0.5 ? 1 : 0.6;
        if (E.sph) drawSphere(E.sph, x, y, Math.max(rp, o.minR ?? 3.2), { lam: lam0, pit: 0.25, rol: rot * D2R }, { ...o, alpha }, stretch, null);
        else if (E.pg) { const ks = k * (o.size || 1) * Math.max(1, (o.minR ?? 3.2) / Math.max(0.1, rp)); const ang = o.nose && E.noseAng != null && tau < Q.F ? E.noseAng - 90 + (o.noseOff || 0) : rot * 0.8 + (o.rot || 0); E.pg.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(ang)}) scale(${f3(ks)})`); E.pg.setAttribute("opacity", alpha); } // nose: the prop's blade axis (+y) along the flight
        // the end effects
        fxOff();
        const s2 = t - Q.T1, P1 = Q.P1, kf = Q.k1;
        if (s2 >= 0 && s2 < 1.2) {
          if (Q.end === "clang" || Q.end === "hit" || Q.end === "glass" || Q.end === "catch") {
            const big = Q.end === "clang" ? 1 : Q.end === "hit" ? 0.65 : 0.4, fl = Q.end === "clang" ? 0.17 : 0.1, rq = Math.max(rp, (Q.end === "clang" ? 4.2 : 3.2) * (o.fxScale || 1));
            if (s2 < fl) { const u = s2 / fl; E.flash.setAttribute("cx", f1(P1[0])); E.flash.setAttribute("cy", f1(P1[1])); E.flash.setAttribute("r", f1(rq * (2 + 5 * big) * (0.6 + 0.6 * u))); E.flash.setAttribute("opacity", f3((Q.end === "glass" ? 0.35 : 0.85) * (1 - u))); E.flash.setAttribute("fill", Q.end === "clang" ? "#fff2b8" : "#ffffff"); }
            if (s2 < fl * 1.4) { const u = s2 / (fl * 1.4), n = Q.end === "clang" ? 8 : Q.end === "glass" ? 5 : 6; let d = ""; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI + 0.3, r0 = rq * (1.4 + 2.5 * u) * (0.8 + big), r1 = r0 + rq * (2.2 + 3 * big) * (1 - u * 0.5); d += `M${f1(P1[0] + Math.cos(a) * r0)},${f1(P1[1] + Math.sin(a) * r0)} L${f1(P1[0] + Math.cos(a) * r1)},${f1(P1[1] + Math.sin(a) * r1)} `; } E.rays.setAttribute("d", d); E.rays.setAttribute("stroke-width", f2(Math.max(1.4, rq * 0.45 * (1 - u)))); E.rays.setAttribute("opacity", f3(1 - u)); E.rays.setAttribute("stroke", Q.end === "clang" ? "#fff3b0" : "#ffffff"); }
          }
          if (Q.end === "clang" && s2 < 1.1) { // sound rings (left + right arcs), three waves
            const sc = Math.max(0.95, kf / 2.2) * (o.ringScale || 1);
            for (let w = 0; w < 3; w++) { const age = (s2 - w * 0.13) / 0.8; [-1, 1].forEach((sd, j) => { const p = E.rings[w * 2 + j]; if (age < 0 || age > 1) { p.setAttribute("opacity", 0); return; } const r = (10 + 52 * age) * sc, a0 = -38 * D2R, a1 = 38 * D2R; p.setAttribute("d", `M${f1(P1[0] + sd * r * Math.cos(a0))},${f1(P1[1] + r * Math.sin(a0))} A${f1(r)},${f1(r)} 0 0 ${sd > 0 ? 1 : 0} ${f1(P1[0] + sd * r * Math.cos(a1))},${f1(P1[1] + r * Math.sin(a1))}`); p.setAttribute("stroke-width", f2(Math.max(2.6, 4 * sc * (1 - age * 0.5)))); p.setAttribute("opacity", f3(0.95 * (1 - age))); }); }
          }
          if (Q.end === "glass" && s2 < 0.35) { const u = s2 / 0.35, p = E.rings[0]; p.setAttribute("d", `M${f1(P1[0] - rp * (2 + 5 * u))},${f1(P1[1] + rp)} A${f1(rp * (2 + 5 * u))},${f1(rp * (0.8 + 1.6 * u))} 0 0 0 ${f1(P1[0] + rp * (2 + 5 * u))},${f1(P1[1] + rp)}`); p.setAttribute("stroke-width", f2(Math.max(1, rp * 0.3))); p.setAttribute("opacity", f3(0.7 * (1 - u))); p.setAttribute("stroke", "#e9f6ff"); }
        }
        // a little dust where it first hits the floor
        const bt = Aft.P && Aft.P.bounces && Aft.P.bounces.length ? Aft.P.bounces[0] : null;
        if (bt != null && !Aft.roll && o.dust !== false) { const tb = s2 - bt; if (tb >= 0 && tb < 0.45) { const p = samp(Aft.P, bt), fl = p[1] + rp; E.puff.forEach((e, i) => { const sd = i - 1, u = tb / 0.45; e.setAttribute("cx", f1(p[0] + sd * rp * (1.2 + 2.6 * u))); e.setAttribute("cy", f1(fl - rp * (0.3 + 0.5 * u))); e.setAttribute("rx", f1(rp * (0.6 + 1.1 * u))); e.setAttribute("ry", f1(rp * (0.35 + 0.5 * u))); e.setAttribute("opacity", f3(0.5 * (1 - u))); }); } }
        // the gun knocked out of the hand: it spins up and away, lands, skids along the floor and stops
        if (Aft.knock) {
          if (!E.knock) { E.knock = el("g", { opacity: 0 }, E.ground); const kp = o._knockProp || "pistol"; if (H.PROPS[kp]) H.PROPS[kp](E.knock, {}); }
          if (s2 < 0) E.knock.setAttribute("opacity", 0);
          else {
            const dir = o._knockDir || 1, pxm = kf / MPU, flY = (Q.floor ?? P1[1] + 1.2 * pxm), up = Math.max(0, flY - P1[1]);
            const tf = Math.max(0.28, Math.sqrt(Math.max(0, (2 * up) / (GRAV * pxm))) * 1.1), sk = o.skid ?? 2.4; // flight to the floor, then the skid (metres)
            let gx, gy, gr;
            if (s2 < tf) { const u = s2 / tf; gx = P1[0] + dir * 0.9 * pxm * u; gy = lerp(P1[1], flY - 2 * kf, u * u) - Math.sin(u * Math.PI) * 0.22 * pxm; gr = dir * 540 * u; }
            else { const s3 = s2 - tf, ts = 0.9, u = Math.min(1, s3 / ts), e = 1 - (1 - u) * (1 - u); gx = P1[0] + dir * (0.9 + sk * e) * pxm; gy = flY - 2 * kf; gr = dir * (540 + 200 * e); }
            E.knock.setAttribute("transform", `translate(${f1(gx)},${f1(gy)}) rotate(${f1(gr)}) scale(${f3(kf)})`); E.knock.setAttribute("opacity", 1);
          }
        }
      },
    };
    OBJ.ball = BALLDEF;
    OBJ.ball_ground = { make: () => ({}), draw: () => {} }; // the floor half of a ball (drawn by its ball)
    OBJ.baseball = BALLDEF;

    // ---- OBJ note_ball: the close / insert of a note ball
    // { x, y, r (px, 230), text | lines, spin?: deg | [[t, deg]…] (0 = the words face you), pitch? (14), roll? (−6) | keys, wobble?
    //   (true), scuff? (0.7), grass? (0.6), write?: { at, dur, marker?: true, arm?: true } (the words appear letter by letter under a
    //   black marker), held?: true | "left" | "right" (a bold stick arm holds it from below), light?: true | { x, y, r, color } (a torch
    //   pool behind), bg?: true | color (a dark backdrop over the whole frame: the insert look), at?, until?, front? }
    OBJ.note_ball = {
      make: (g, o, id) => {
        const S = o._stage, uid = String(id || "n" + ++UID31).replace(/[^a-zA-Z0-9_-]/g, "");
        if (o.front !== false && S && S.front && g.parentNode !== S.front) { try { S.front.appendChild(g); } catch (e) { /* validator */ } }
        const E = { g, uid }; g.setAttribute("data-layout-allow-overlap", ""); // the marker words wrap round the sphere in passes that overlap on purpose (hyperframes check: content_overlap)
        const defs = el("defs", {}, g), gid = "b31n" + uid;
        if (o.bg) E.bg = el("rect", { x: -400, y: -300, width: 2720, height: 1680, fill: o.bg === true ? "#0c0e11" : o.bg }, g);
        if (o.light) { const gr = el("radialGradient", { id: gid + "l" }, defs); const c = (o.light && o.light.color) || "#ffd98a"; el("stop", { offset: 0, "stop-color": c, "stop-opacity": 0.55 }, gr); el("stop", { offset: 0.55, "stop-color": c, "stop-opacity": 0.16 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, gr); E.light = el("circle", { r: 1, fill: `url(#${gid}l)` }, g); }
        E.sph = mkSphere(g, uid, { seed: o.seed ?? 7, scuff: o.scuff ?? 0.7, grass: o.grass ?? 0.6, layout: noteLayout(o) });
        E.arm = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g); // over the ball: the fingers
        E.pen = el("g", { opacity: 0 }, g);
        E.penArm = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.pen);
        E.penBody = el("path", { fill: "#1d1e22", stroke: INK, "stroke-linejoin": "round" }, E.pen);
        E.penTip = el("path", { fill: "#3b3d42", stroke: INK, "stroke-linejoin": "round" }, E.pen);
        E.penBand = el("path", { fill: "none", stroke: "#5a5e66", "stroke-linecap": "round" }, E.pen);
        return E;
      },
      draw: (E, o, t, on) => {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const r = o.r ?? 230, a0 = o.at ?? 0, appear = a0 > 0 || o.fadeIn ? smooth(clamp((t - a0) / (o.fadeIn || 0.25), 0, 1)) : 1;
        const wob = o.wobble === false ? 0 : 1, cx = (o.x ?? 960) + wob * 3 * Math.sin(t * 1.3), cy = (o.y ?? 540) + wob * 2.5 * Math.sin(t * 1.7 + 1);
        const spin = (Array.isArray(o.spin) ? keyAt(o.spin, t, 0) : o.spin ?? 0) + wob * 2.5 * Math.sin(t * 0.9);
        const pit = Array.isArray(o.pitch) ? keyAt(o.pitch, t, 14) : o.pitch ?? 14, rol = (Array.isArray(o.roll) ? keyAt(o.roll, t, -6) : o.roll ?? -6) + wob * 1.5 * Math.sin(t * 1.1);
        if (E.bg) E.bg.setAttribute("opacity", f3(appear));
        if (E.light) { const L = o.light === true ? {} : o.light; E.light.setAttribute("cx", f1(L.x ?? cx - r * 0.2)); E.light.setAttribute("cy", f1(L.y ?? cy - r * 0.25)); E.light.setAttribute("r", f1(L.r ?? r * 2.6)); E.light.setAttribute("opacity", f3(appear * (0.92 + 0.08 * Math.sin(t * 7.3)))); }
        const W = o.write, N = E.sph.lay.length;
        const reveal = W ? (i) => { const ti = (W.at ?? 0) + ((W.dur ?? 3) * i) / Math.max(1, N); return clamp((t - ti) / 0.07, 0, 1); } : null;
        drawSphere(E.sph, cx, cy + (1 - appear) * 30, r, { lam: spin * D2R, pit: pit * D2R, rol: rol * D2R }, { alpha: appear, ink: 0.95 }, null, reveal);
        // the holding arm: a bold stick arm from the frame edge to the ball's underside
        if (o.held) {
          // a bold stick arm from the frame's lower edge, the hand a thick ink line cupped round the ball's lower rim (no drawn palm)
          const side = o.held === "left" ? -1 : 1, w = Math.max(10, r * 0.15), R1 = r * 1.04;
          const aw = (side > 0 ? 50 : 130) * D2R, ae = (side > 0 ? 138 : 42) * D2R, wr = [cx + Math.cos(aw) * R1, cy + Math.sin(aw) * R1], en = [cx + Math.cos(ae) * R1, cy + Math.sin(ae) * R1];
          const sx = cx + side * r * 1.15, sy = 1190;
          const d = `M${f1(sx)},${f1(sy)} Q${f1(wr[0] + side * r * 0.2)},${f1(wr[1] + r * 0.45)} ${f1(wr[0])},${f1(wr[1])} A${f1(R1)},${f1(R1)} 0 0 ${side > 0 ? 1 : 0} ${f1(en[0])},${f1(en[1])}`;
          E.arm.setAttribute("d", d); E.arm.setAttribute("stroke-width", f1(w)); E.arm.setAttribute("opacity", f3(appear));
        }
        else E.arm.setAttribute("opacity", 0);
        // the marker: its felt tip on the letter being written, tilted, the body running up and out to the right
        if (W && W.marker !== false && t >= (W.at ?? 0) - 0.4 && t <= (W.at ?? 0) + (W.dur ?? 3) + 0.6) {
          const dur = W.dur ?? 3, u = clamp((t - (W.at ?? 0)) / dur, 0, 0.9999), i = Math.min(N - 1, Math.floor(u * N)), fr = u * N - i;
          const c = E.sph.lay[i] || { lam: 0, phi: 0, fs: 0.2 }, R = orient({ lam: spin * D2R, pit: pit * D2R, rol: rol * D2R });
          const scr = fr * 0.6 - 0.3, cph = Math.cos(c.phi), lamc = c.lam + scr * c.fs * 0.6, pp = proj(R, [cph * Math.sin(lamc), Math.sin(c.phi) + Math.sin(fr * 12) * c.fs * 0.18, cph * Math.cos(lamc)]);
          const tip = [cx + pp[0] * r, cy + pp[1] * r], ang = -58 * D2R, L = r * 0.95, wdt = r * 0.11, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
          const lift = t < (W.at ?? 0) || t > (W.at ?? 0) + dur ? 0.35 * r * Math.min(1, Math.abs(t - clamp(t, W.at ?? 0, (W.at ?? 0) + dur)) / 0.3) : (Math.sin(fr * Math.PI) < 0.15 ? 0.02 * r : 0);
          const b = [tip[0] + ux * (wdt * 0.9 + lift * 0.3), tip[1] + uy * (wdt * 0.9 + lift)], e2 = [b[0] + ux * L, b[1] + uy * L];
          E.penTip.setAttribute("d", `M${f1(tip[0] + ux * lift * 0.3)},${f1(tip[1] + uy * lift)} L${f1(b[0] + nx * wdt * 0.32)},${f1(b[1] + ny * wdt * 0.32)} L${f1(b[0] - nx * wdt * 0.32)},${f1(b[1] - ny * wdt * 0.32)} Z`);
          E.penBody.setAttribute("d", `M${f1(b[0] + nx * wdt / 2)},${f1(b[1] + ny * wdt / 2)} L${f1(e2[0] + nx * wdt / 2)},${f1(e2[1] + ny * wdt / 2)} Q${f1(e2[0] + ux * wdt * 0.5)},${f1(e2[1] + uy * wdt * 0.5)} ${f1(e2[0] - nx * wdt / 2)},${f1(e2[1] - ny * wdt / 2)} L${f1(b[0] - nx * wdt / 2)},${f1(b[1] - ny * wdt / 2)} Z`);
          E.penBody.setAttribute("stroke-width", f2(Math.max(1.5, r * 0.012))); E.penTip.setAttribute("stroke-width", f2(Math.max(1.2, r * 0.01)));
          const m = [b[0] + ux * L * 0.18, b[1] + uy * L * 0.18]; E.penBand.setAttribute("d", `M${f1(m[0] + nx * wdt * 0.45)},${f1(m[1] + ny * wdt * 0.45)} L${f1(m[0] - nx * wdt * 0.45)},${f1(m[1] - ny * wdt * 0.45)}`); E.penBand.setAttribute("stroke-width", f2(wdt * 0.22));
          if (W.arm !== false) { const hp = [b[0] + ux * L * 0.32, b[1] + uy * L * 0.32]; E.penArm.setAttribute("d", `M${f1(hp[0])},${f1(hp[1])} Q${f1(hp[0] + r * 0.75)},${f1(hp[1] + r * 0.2)} ${f1(hp[0] + r * 1.0)},${f1(Math.max(1190, hp[1] + r * 2))}`); E.penArm.setAttribute("stroke-width", f1(Math.max(10, r * 0.16))); } else E.penArm.setAttribute("d", "");
          E.pen.setAttribute("opacity", 1);
        } else E.pen.setAttribute("opacity", 0);
      },
    };

    // ---- mount: throw steps → poses + the ball; balls → hits / catches / clang hooks / piles
    // agent A's throw poses (rig.js "H2-E031 pass A"): wind-up keys before the release, the release at t, the follow-through after
    const STY = {
      over: { wind: [["throw_wind", -0.45, 0.28]], rel: "throw_release", recover: 0.55 },
      crowhop: { wind: [["throw_crowhop_skip", -0.55, 0.2], ["throw_crowhop_wind", -0.25, 0.16]], rel: "throw_crowhop", follow: ["throw_crowhop_follow", 0.18, 0.14], recover: 0.7, hop: 22 },
      hip: { wind: [["throw_hip_wind", -0.12, 0.08]], rel: "throw_hip", follow: ["throw_hip_follow", 0.12, 0.1], recover: 0.45 },
      turnless: { wind: [["throw_turnless_wind", -0.15, 0.1]], rel: "throw_turnless", follow: ["throw_turnless_follow", 0.14, 0.1], recover: 0.5 },
      down: { wind: [["throw_down_wind", -0.25, 0.16]], rel: "throw_down", follow: ["throw_down_follow", 0.16, 0.12], recover: 0.6 },
      lob: { wind: [["throw_lob_wind", -0.35, 0.22]], rel: "throw_lob", follow: ["throw_lob_follow", 0.2, 0.16], recover: 0.65 },
    };
    // ---- H2-E034 upright throw (2026-11-13) — guide/baseballs.md "Upright throw". Style "upright": standing straight, feet planted,
    // only the throwing arm moves (slow wind-up beside the head, short straight release). Opt-in: a new style name only.
    STY.upright = { wind: [["throw_upright_wind", -0.5, 0.35]], rel: "throw_upright", follow: ["throw_upright_follow", 0.1, 0.12], recover: 0.9 };
    STYLE_PATH.upright = "line"; STYLE_SPEED.upright = 24;
    // ---- H2-E034 upright throw END
    const poseOk = (p) => typeof p === "string" && !!POSE[p];
    function addBall(S, o) { const g = el("g", {}, S.front); o._stage = S; const ob = { o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}b31_${S.objs.length}`), sortable: false }; S.objs.push(ob); return ob; }
    function b31Mount(S) {
      const prevCur = CUR; CUR = S;
      try {
        // 1) throw steps on the throwers
        for (const A of S.list) {
          if (!(A.do || []).some((s) => s.throw)) continue;
          const extra = [];
          for (const s of A.do) {
            if (!s.throw) continue;
            const K = s.throw === true ? {} : s.throw, T = s.t, styN = K.style || "over", sty = STY[styN] || STY.over;
            const winds = sty.wind.filter((w) => poseOk(w[0])), lead = K.wind ?? (winds.length ? -winds[0][1] : 0.2), sc = K.wind != null && winds.length ? K.wind / -winds[0][1] : 1;
            const relP = K.pose || (poseOk(sty.rel) ? sty.rel : "throw_release"), fol = sty.follow && poseOk(sty.follow[0]) ? sty.follow : null;
            const before = poseBefore(A, T - lead - 0.02), Z0 = actorAt(A, T - lead - 0.02);
            // face the target first (not a turnless throw)
            let tx = null;
            if (Array.isArray(K.to)) tx = K.to[0]; else if (K.to && S.actors[K.to.actor]) tx = actorAt(S.actors[K.to.actor], T).st.x;
            if (tx != null && styN !== "turnless" && K.turn !== false && Math.abs(tx - Z0.st.x) > 40 * Z0.hs && sgn(tx - Z0.st.x) !== Z0.f) extra.push({ t: Math.max(0, T - lead - 0.12), face: sgn(tx - Z0.st.x) });
            if (K.windPose) extra.push({ t: T - lead, pose: K.windPose, blend: Math.min(0.28, lead * 0.6) });
            else if (winds.length) for (const [p, dt, bl] of winds) extra.push({ t: T + dt * sc, pose: p, blend: bl * Math.min(1, sc) });
            else if (styN !== "hip" && styN !== "turnless") extra.push({ t: T - lead, pose: "throw_wind", blend: Math.min(0.28, lead * 0.6) });
            extra.push({ t: T - 0.06, pose: relP, blend: 0.06 });
            if (fol && K.follow !== false) extra.push({ t: T + fol[1], pose: fol[0], blend: fol[2] });
            if (K.recover !== false) extra.push({ t: T + (K.after ?? sty.recover ?? 0.55), pose: K.recover || before, blend: 0.4 });
            // the crow hop: one skip forward during the wind-up (a slide — agent A's skip pose is the airborne look; a go would swap in
            // the jump poses)
            const hop = K.hop ?? sty.hop ?? 0;
            if (hop) { const f = tx != null && styN !== "turnless" ? sgn(tx - Z0.st.x) : Z0.f; extra.push({ t: T - lead, slide: { d: hop, dur: Math.min(0.34, lead * 0.6), dir: f } }); }
            // the hand lets go at the release
            const hand = K.hand ?? null, key = hand === 0 ? "prop2" : hand === 1 ? "prop" : null;
            const p1 = propAt(A, T - 0.01, "prop"), p2 = propAt(A, T - 0.01, "prop2"), want = K.prop || null;
            const holds = (p) => p && (THROWABLE.has(p.type) || (want && p.type === want));
            const k2 = key || (holds(p1) ? "prop" : holds(p2) ? "prop2" : null);
            const thrown = k2 ? (k2 === "prop" ? p1 : p2) : null;
            if (k2) extra.push({ t: T, [k2]: null });
            const o = { ...K, type: "ball", from: A.key, t: T, hand: k2 === "prop2" ? 0 : k2 === "prop" ? 1 : K.hand, prop: want || (thrown ? thrown.type : "baseball"), style: styN };
            if (thrown && thrown.text && o.text == null) o.text = thrown.text;
            if (thrown && THROW_ARGS.has(o.prop) && o.prop === thrown.type && !o.propArgs) o.propArgs = { ...thrown }; // H2-E034 A: a kunai / an 8-point star keeps its look in flight
            delete o.wind; delete o.windPose; delete o.pose; delete o.recover; delete o.after; delete o.hop; delete o.hopArc; delete o.turn; delete o.follow;
            (S._b31 ||= []).push(o);
          }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
        for (const o of S._b31 || []) addBall(S, o);
        S._b31 = null;
        const balls = S.objs.filter((ob) => (ob.o.type === "ball" || ob.o.type === "baseball") && ob.o.t != null).map((ob) => ob.o);
        if (!balls.length) return;
        // 2) piles: clang balls on the same spot come to rest side by side at its foot
        const groups = {};
        for (const o of balls) if ((o.end === "clang" || o.pile) && Array.isArray(o.to) && !o.rest) { const key = o.pile && typeof o.pile === "string" ? o.pile : `${Math.round(o.to[0] / 60)}:${Math.round(o.to[1] / 60)}`; (groups[key] ||= []).push(o); }
        for (const L of Object.values(groups)) { L.sort((a, b) => a.t - b.t); L.forEach((o, i) => { const k = o.s1 ?? o.s ?? kAt(S, o.floor ?? o.to[1]), rp = (R_UNITS[o.prop || "baseball"] ?? 2.05) * k, seq = [0, 1, -1, 2, -2, 1.5, -1.5, 3, -3, 0.5]; HID(o, "_pileX", o.to[0] + seq[i % seq.length] * 2.3 * rp + Math.floor(i / seq.length) * rp); }); }
        // 3) each ball: fix its flight, then what it does to its target
        for (const o of balls) {
          HID(o, "_bp", null); HID(o, "_ap", null);
          const Q = ballPath(o, S); o.flight = Q.F;
          const T1 = Q.T1, v = velAt(Q, 1), dir = Math.abs(v[0]) > 30 ? sgn(v[0]) : Q.B && Q.A ? sgn(actorAt(Q.B, T1).st.x - actorAt(Q.A, Q.T0).st.x) : 1;
          if (Q.B && Q.end === "hit" && o.hit !== false) {
            const B = Q.B, zb = B.spec.kind === "zombie", part = Q.part;
            let h;
            if (HEADS.has(part)) h = zb || o.kill ? { kind: "bullet", pt: "head", weight: "kill", down: o.down ?? "back", fx: false } : { kind: "melee", pt: "head", weight: "heavy", down: o.down ?? false, pose: poseOk("hit_head") ? "hit_head" : undefined, push: part === "jaw" ? 12 : 8 };
            else if (part === "wrist" || part === "hand") h = { kind: "melee", pt: "chest", weight: "light", down: false, stop: false };
            else h = zb ? { kind: "bullet", pt: part, weight: "light", down: false, stop: false, fx: false } : { kind: "melee", pt: part, weight: "heavy", down: false, push: 8 };
            (B.do ||= []).push({ t: T1, hit: { ...h, dir, ...(o.hit || {}) } });
            if ((part === "wrist" || part === "hand") && o.disarm !== false) {
              const p1 = propAt(B, T1, "prop"), p2 = propAt(B, T1, "prop2"), gunK = o.to.hand === 0 ? "prop2" : p1 ? "prop" : p2 ? "prop2" : null, gp = gunK === "prop" ? p1 : gunK === "prop2" ? p2 : null;
              if (gp) { B.do.push({ t: T1, [gunK]: null }); HID(o, "_knockProp", gp.type); HID(o, "_knockDir", dir); }
              const aft = o.after || ["hold_wrist", "hold_chest"].find(poseOk); // he clutches the struck wrist
              if (!zb && o.after !== false && poseOk(aft)) B.do.push({ t: T1 + 0.28, pose: aft, blend: 0.22 });
            }
            B.do.sort((a, b) => a.t - b.t);
          }
          if (Q.B && Q.end === "catch") { (Q.B.do ||= []).push({ t: T1, [o.to.hand === 0 ? "prop2" : "prop"]: { type: o.prop || "baseball", ...(o.text ? { text: o.text } : {}) } }); Q.B.do.sort((a, b) => a.t - b.t); }
          if (Q.end === "clang" && o.turn !== false) {
            // every dead head in range turns to the sound (crowds: look + a jerk; zombie actors: face it and look)
            const P1 = Q.P1, rng2 = o.range ?? 1e9;
            S.crowds.forEach((c) => { const C = c.C; if (C.kind && C.kind !== "zombie") return; const ar = C.area || [0, 0, 1920, 1080], mx = (ar[0] + ar[2]) / 2, my = (ar[1] + ar[3]) / 2; if (Math.hypot(mx - P1[0], my - P1[1]) > rng2) return; C.look = [...(C.look || []), { at: T1 + 0.06, to: [P1[0], P1[1]], dur: 0.3, spread: 0.45 }].sort((a, b) => (a.at || 0) - (b.at || 0)); C.jerk = [...(C.jerk || []), T1 + 0.02]; });
            for (const B of S.list) {
              if (B.spec.kind !== "zombie" || B === Q.A) continue;
              const Zb = actorAt(B, T1); if (Math.hypot(Zb.st.x - P1[0], Zb.st.y - P1[1]) > rng2 || Zb.st.down) continue;
              if ((B.do || []).some((q) => (q.go || q.face != null) && q.t > T1 - 0.2 && q.t < T1 + 0.6)) continue;
              const f = sgn(P1[0] - Zb.st.x), hy = Zb.st.y - 88 * Zb.hs, a = Math.atan2(hy - P1[1], Math.abs(P1[0] - Zb.st.x) + 1) / D2R;
              (B.do ||= []).push({ t: T1 + 0.1 + (hash(B.key) % 20) / 100, face: f, look: [1.4, clamp(-a / 30, -2.3, 1.5)] }); B.do.sort((a2, b) => a2.t - b.t);
            }
            if (o.shake) for (const ob of S.objs) if (ob.o.id === o.shake) ob.o.shake = [...(ob.o.shake || []), [T1, 0.3, o.shakeAmp ?? 1]];
          }
        }
        for (const o of balls) { HID(o, "_bp", null); HID(o, "_ap", null); } // recomputed at draw time with the strike holds in place (flight stays fixed)
      } finally { CUR = prevCur; }
    }
    HOOKS.onMount("e031_baseballs", { post: b31Mount });
    H2_E031B = { mount: b31Mount, ballPath, pathAt, noteLayout, noteLines };
  }
  // ---- H2-E031 engine pass B END
  // ---- H2-E031 engine pass 2B (2026-11-10)
  // Guides: guide/set-pieces.md "H2-E031 pass 2B" (rack_fold palette + reveal, net_booth front, batting_cage storage, pallet, orange,
  // sight_hud centre/path, crowd bang in back view), guide/vehicles.md "H2-E031 pass 2B" (reach_truck heap, car door + tyre).
  // Additive: wrappers that only act on the new fields, two new object types (pallet, orange), one hook line in the crowd's bang pose.
  // Reads agent C's helpers through OBJ.__c31 (a one-line export at the end of block C).
  {
    const C31 = OBJ.__c31 || null, UMb = 57;
    const g1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), g2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString(), g3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const PTb = (p) => `${g1(p[0])},${g1(p[1])}`;
    const pathB = (parent, d, fill, w, extra) => el("path", Object.assign({ d: d || "M0,0", fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, extra || {}), parent);
    const kvB = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    const layerB = (S, g, z, sortable) => { const lo = { type: "__layer31", z: z ?? 0 }; S.objs.push({ o: lo, g, E: {}, sortable: sortable !== false }); return lo; };
    const adoptB = (E, o, S) => { if (E._adB || !S || o.layer === "back") return; E._adB = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    // keys [[t, x, y] | [t, [x, y]]] → [x, y] (smooth between keys)
    const pathAtB = (P, t) => { if (!P || !P.length) return null; const pt = (k) => (Array.isArray(k[1]) ? k[1] : [k[1], k[2]]); if (t <= P[0][0]) return pt(P[0]); for (let i = 0; i < P.length - 1; i++) if (t < P[i + 1][0]) { const u = smooth(clamp((t - P[i][0]) / Math.max(1e-6, P[i + 1][0] - P[i][0]), 0, 1)), a = pt(P[i]), b = pt(P[i + 1]); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; } return pt(P[P.length - 1]); };

    // ================================================================ 1. rack_fold: palette + per-bay reveal (+ the twin plate per bay)
    // New fields: palette?: "warehouse_dawn" | { upright, beam, box, box_top, box_edge, tin, tin_label, water, water_top, water_edge,
    //   pallet, dust } (any subset; missing tops are derived; dust = the dust cloud's colour), or the flat keys box_color, box_edge, tin_color, water_color, pallet_color;
    //   reveal?: "bay" (each bay is drawn only from its own lean start: the PAINTED bay shows until then — one object replaces one
    //   object per bay), reveal_lead? (s, 0.03), reveal_plate?: "<twin plate id>" | { plate, dur? (the bay's fall), dir? ("down"),
    //   feather? (0.18), pad? (px, 24) } (a plate_fade per bay over the bay's own region, from the bay's reveal time: the painted run
    //   gives way to the twin bay by bay); load_h? (m: the tallest load on a pallet, ±15 % — match the plate's painted cartons). The end heap (`state: "down"`) uses the same palette.
    const RFPAL = {
      // sampled from H2-E031 aisle40_side_dawn (blue-grey uprights, rust-orange beams, grey-beige cartons, blue-grey tins)
      warehouse_dawn: { upright: "#44667f", beam: "#a8653c", box: "#7d7664", box_top: "#8f8873", box_edge: "#4f493c", tin: "#5b6e6d", tin_label: "#7d6a4e", water: "#8fb0bf", water_top: "#a9c4d0", water_edge: "#56788a", pallet: "#6b604d", dust: "#8e989c" },
      // agent C's default colours (bright day warehouse)
      day: { upright: "#2f5f9e", beam: "#e8742a", box: "#c9a46c", box_top: "#dcbd8a", box_edge: "#8c6a3c", tin: "#9aa3aa", tin_label: "#b8322a", water: "#cfe0ea", water_top: "#e4eff5", water_edge: "#7fa7c2", pallet: "#a07848" },
    };
    function rfPalOf(o) {
      const has = o.palette || o.box_color || o.box_edge || o.tin_color || o.water_color || o.pallet_color; if (!has) return null;
      const base = RFPAL.day, P = typeof o.palette === "string" ? RFPAL[o.palette] || {} : o.palette || {}, out = { ...base };
      for (const k of Object.keys(P)) out[k] = P[k];
      if (P.box && !P.box_top) out.box_top = shadeHex(P.box, 1.12); if (P.box && !P.box_edge) out.box_edge = shadeHex(P.box, 0.66);
      if (P.water && !P.water_top) out.water_top = shadeHex(P.water, 1.1); if (P.water && !P.water_edge) out.water_edge = shadeHex(P.water, 0.7);
      if (o.box_color) { out.box = o.box_color; if (!P.box_top) out.box_top = shadeHex(o.box_color, 1.12); if (!o.box_edge && !P.box_edge) out.box_edge = shadeHex(o.box_color, 0.66); }
      if (o.box_edge) out.box_edge = o.box_edge; if (o.tin_color) out.tin = o.tin_color;
      if (o.water_color) { out.water = o.water_color; if (!P.water_top) out.water_top = shadeHex(o.water_color, 1.1); }
      if (o.pallet_color) out.pallet = o.pallet_color;
      if (o.upright) out.upright = o.upright; if (o.beam) out.beam = o.beam;
      return out;
    }
    if (OBJ.rack_fold && C31) {
      const rf0 = OBJ.rack_fold, mk0 = rf0.make, dr0 = rf0.draw;
      rf0.make = (g, o, id) => {
        const pal = rfPalOf(o);
        // the uprights / beams are read from the object: give the palette's when the shot does not set them
        const o2 = pal && (!o.upright || !o.beam) ? o : null;
        if (o2) { if (!o.upright) Object.defineProperty(o, "upright", { value: pal.upright, enumerable: false, configurable: true, writable: true }); if (!o.beam) Object.defineProperty(o, "beam", { value: pal.beam, enumerable: false, configurable: true, writable: true }); }
        if (pal && pal.dust && !o.dust_color) Object.defineProperty(o, "dust_color", { value: pal.dust, enumerable: false, configurable: true, writable: true });
        const E = mk0(g, o, id);
        if (o.load_h != null && E && E.bays) E.bays.forEach((B) => B.loads.forEach((L) => { L.h1 = Math.min(L.h1, L.h0 + 0.14 * UMb + o.load_h * UMb * (0.85 + 0.3 * L.jit)); }));
        if (pal && E && E.bays) E.bays.forEach((B) => {
          B.loads.forEach((L, i) => { const R = B.L[i]; if (!R) return; const k = L.kind;
            R.face.setAttribute("fill", k === "boxes" ? pal.box : k === "water" ? pal.water : pal.tin); R.top.setAttribute("fill", k === "boxes" ? pal.box_top : k === "water" ? pal.water_top : shadeHex(pal.tin, 1.18));
            R.det.setAttribute("stroke", k === "boxes" ? pal.box_edge : k === "water" ? pal.water_edge : pal.tin_label); R.pal.setAttribute("fill", pal.pallet); });
          B.tins.forEach((T) => { T.b.setAttribute("fill", shadeHex(pal.tin, 1.15)); T.l.setAttribute("fill", pal.tin_label); });
        });
        return E;
      };
      rf0.draw = (E, o, t, on, S) => {
        dr0(E, o, t, on, S);
        if (o.reveal !== "bay" || o.hit == null || o.state === "down" || !S || !E.bays || !E.bays.length) return;
        const G = C31.rfGeo(o, S);
        E.bays.forEach((B, k) => { const T = C31.rfTimes(o, G, k); if (t < T.l0 - (o.reveal_lead ?? 0.03)) B.g.setAttribute("opacity", 0); });
      };
    }
    // mount: one plate_fade per bay (reveal_plate)
    function rfRevealMount(S, ob) {
      const o = ob.o; if (!o.reveal_plate || o.hit == null || o.state === "down" || !C31 || !OBJ.plate_fade) return;
      const R = typeof o.reveal_plate === "string" ? { plate: o.reveal_plate } : o.reveal_plate; if (!R.plate) return;
      const G = C31.rfGeo(o, S), pad = R.pad ?? 24;
      for (let k = 0; k < G.nb; k++) {
        const T = C31.rfTimes(o, G, k), F = C31.rfFinal(o, G, k), P0 = { th1: 0, th2: 0, c: 1, slew: 0 }, P1 = { th1: F.th1f, th2: F.th2f, c: F.cf, slew: F.slew };
        const pts = [];
        for (const P of [P0, P1]) for (const a of [0, 1]) for (const d of [0, -G.dp]) for (const h of [0, G.knee, G.H]) pts.push(C31.rfMap(G, k, P, a, d, h).p);
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
        const at = T.l0 - (o.reveal_lead ?? 0.03), po = { type: "plate_fade", plate: R.plate, at, dur: R.dur ?? Math.max(0.2, T.imp - at), dir: R.dir || "down", feather: R.feather ?? 0.18, region: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], _stage: S, _b2: true };
        const g = el("g", {}, S.back); S.objs.push({ o: po, g, E: OBJ.plate_fade.make(g, po, `${S.shot.id}rv${k}`), sortable: false });
      }
    }

    // ================================================================ 2. reach_truck `buried`: a heap of tangled racking (not a dome)
    // The buried mound is now drawn as the fallen racking itself: bent blue uprights with their bracing, orange beams, crushed cartons,
    // pallet boards and tins in the rack_fold palette (palette / upright / beam / box_color … on the truck object; default
    // "warehouse_dawn"), piled to the roof guard with a GAP round the near half door: the cab shows through it, and the dented door
    // (`door` keys) swings OUT of the heap toward the camera (drawn over the heap). `heap: "dome"` = agent C's old mound.
    function rtHeap2(g, o, K) {
      const r = rng(hash("rth2" + (o.id || "") + (o.seed ?? 0))), pal0 = rfPalOf(o), dflt = !pal0, pal = pal0 || { ...RFPAL.day, ...RFPAL.warehouse_dawn };
      const sh = (c, k) => shadeHex(c, dflt ? k * 0.9 : k); // the default dawn steel a little dimmer (hazy air)
      const P = (x, y, z) => C31.rtP(K, x, y, z ?? 40);
      const hole = { x0: -44, x1: 6, y0: -66, y1: -16 };
      const hitHole = (pts, m) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), mm = m ?? 2; return Math.max(...xs) > hole.x0 - mm && Math.min(...xs) < hole.x1 + mm && Math.max(...ys) > hole.y0 - mm && Math.min(...ys) < hole.y1 + mm; };
      const D = (pts, z) => "M" + pts.map((p) => PTb(P(p[0], p[1], z))).join(" L");
      // a steel member: square tube with an ink outline and a lit edge; one sharp kink
      const member = (pts, c, w) => { const d = D(pts); pathB(g, d, null, 0, { stroke: INK, "stroke-width": w + 3.4, "stroke-linecap": "butt" }); pathB(g, d, null, 0, { stroke: c, "stroke-width": w, "stroke-linecap": "butt" }); pathB(g, d, null, 0, { stroke: shadeHex(c, 1.3), "stroke-width": Math.max(1, w * 0.22), "stroke-linecap": "butt", transform: `translate(0,${-w * 0.28})` }); };
      const carton = (cx, cy, w, h, a, kind, back) => {
        const cs = Math.cos(a), sn = Math.sin(a), q = (u, v) => [cx + u * cs - v * sn, cy + u * sn + v * cs], k = r() * 0.25;
        const pts = [q(-w / 2, -h / 2 + k * h), q(w / 2, -h / 2), q(w / 2 + k * 6, h / 2), q(-w / 2, h / 2)];
        if (hitHole(pts, 4)) return false;
        const c = kind === "water" ? pal.water : kind === "tins" ? shadeHex(pal.tin, 1.12) : pal.box, tp = kind === "water" ? pal.water_top : kind === "tins" ? shadeHex(pal.tin, 1.32) : pal.box_top, ed = kind === "water" ? pal.water_edge : kind === "tins" ? pal.tin_label : pal.box_edge, dk = back ? 0.78 : 1;
        if (r() < 0.55) pathB(g, D([pts[0], pts[1], [pts[1][0] + 7, pts[1][1] - 6], [pts[0][0] + 7, pts[0][1] - 6]]) + " Z", shadeHex(tp, dk), 1.7);
        pathB(g, D(pts) + " Z", shadeHex(c, dk), 2);
        if (kind === "boxes") { pathB(g, D([q(0, -h / 2), q(0, -h * 0.05)]) + " " + D([q(-w / 2, -h * 0.18), q(w / 2, -h * 0.18)]), null, 0, { stroke: shadeHex(ed, dk), "stroke-width": 1.4 }); if (r() < 0.4) pathB(g, D([q(-w * 0.4, -h / 2), q(-w * 0.15, -h * 0.62), q(w * 0.05, -h / 2)]), shadeHex(tp, dk * 0.95), 1.4); }
        else if (kind === "water") { let d = ""; for (let i = 1; i < 5; i++) d += D([q(-w / 2 + (w * i) / 5, -h / 2 + 2), q(-w / 2 + (w * i) / 5, h / 2 - 2)]) + " "; pathB(g, d, null, 0, { stroke: shadeHex(ed, dk), "stroke-width": 1.2 }); }
        else pathB(g, D([q(-w / 2, -h * 0.1), q(w / 2, -h * 0.1)]), null, 0, { stroke: shadeHex(ed, dk), "stroke-width": 2 });
        return true;
      };
      const top = (x) => -26 - 102 * Math.exp(-((x + 18) * (x + 18)) / (2 * 88 * 88)) - 6 * Math.sin(x * 0.07);
      const kindOf = () => { const v = r(); return v < 0.7 ? "boxes" : v < 0.86 ? "water" : "tins"; };
      // 1) the back layer: darker cartons packed under the hill line (they hide the truck body round the gap)
      for (let y = -10; y > -140; y -= 21) for (let x = -176; x < 196; x += 27) { const xx = x + (r() - 0.5) * 12, yy = y + (r() - 0.5) * 8; if (yy < top(xx) + 8) continue; carton(xx, yy, 30 + r() * 12, 22 + r() * 8, (r() - 0.5) * 0.7, kindOf(), true); }
      // 2) pallet boards poking out of the heap
      for (let i = 0; i < 7; i++) { const x = -160 + r() * 330, y = -10 - r() * 60, a = (r() - 0.5) * 1.4, l = 44 + r() * 36, p0 = [x, y], p1 = [x + Math.cos(a) * l, y + Math.sin(a) * l]; if (hitHole([p0, p1], 6) || p1[1] < top(p1[0])) continue; member([p0, p1], pal.pallet, 6); }
      // 3) the front cartons, tumbled, bigger, sitting on the slope
      for (let i = 0; i < 34; i++) { const x = -180 + r() * 375, t0 = top(x), y = t0 + 14 + r() * Math.max(8, -t0 - 26); carton(x, y, 32 + r() * 18, 24 + r() * 12, (r() - 0.5) * 1.1, kindOf(), false); }
      // 4) bent upright frames (two posts + zig-zag bracing) and single members: straight runs with one kink
      const lp = (S, u) => { const L1 = Math.hypot(S[1][0] - S[0][0], S[1][1] - S[0][1]), L2 = Math.hypot(S[2][0] - S[1][0], S[2][1] - S[1][1]), d = u * (L1 + L2); return d < L1 ? [lerp(S[0][0], S[1][0], d / L1), lerp(S[0][1], S[1][1], d / L1)] : [lerp(S[1][0], S[2][0], (d - L1) / L2), lerp(S[1][1], S[2][1], (d - L1) / L2)]; };
      const frame = (x0, y0, a, L, wd, kink) => {
        const ka = a + kink, km = 0.4 + r() * 0.3, A = [[x0, y0]], Bp = [[x0 - Math.sin(a) * wd, y0 + Math.cos(a) * wd]];
        const K1 = [x0 + Math.cos(a) * L * km, y0 + Math.sin(a) * L * km], E1 = [K1[0] + Math.cos(ka) * L * (1 - km), K1[1] + Math.sin(ka) * L * (1 - km)];
        A.push(K1, E1); const off = (p, an) => [p[0] - Math.sin(an) * wd, p[1] + Math.cos(an) * wd]; Bp.push(off(K1, (a + ka) / 2), off(E1, ka));
        const all = [...A, ...Bp]; if (hitHole(all, 6) || all.some((p) => p[1] < top(p[0]) - 30 || p[1] > 4)) return false;
        let br = ""; for (let j = 0; j < 6; j++) { const u0 = j / 6, u1 = (j + 1) / 6; br += D(j % 2 ? [lp(Bp, u0), lp(A, u1)] : [lp(A, u0), lp(Bp, u1)]) + " "; }
        pathB(g, br, null, 0, { stroke: INK, "stroke-width": 4.6 }); pathB(g, br, null, 0, { stroke: sh(pal.upright, 0.85), "stroke-width": 2.2 });
        member(A, sh(pal.upright, 1), 7); member(Bp, sh(pal.upright, 1), 7); return true;
      };
      let made = 0; for (let i = 0; i < 30 && made < 3; i++) if (frame(-170 + r() * 320, -14 - r() * 80, (r() - 0.5) * 1.3, 110 + r() * 70, 16, (r() - 0.5) * 0.9)) made++;
      let mm = 0; for (let i = 0; i < 40 && mm < 12; i++) {
        const x0 = -175 + r() * 350, y0 = -8 - r() * 100, a = (r() - 0.5) * 2.2 + (x0 < 0 ? -0.25 : 0.25), l = 70 + r() * 90, km = 0.3 + r() * 0.4, kk = (r() - 0.5) * 1.2;
        const K1 = [x0 + Math.cos(a) * l * km, y0 + Math.sin(a) * l * km], E1 = [K1[0] + Math.cos(a + kk) * l * (1 - km), K1[1] + Math.sin(a + kk) * l * (1 - km)], pts = [[x0, y0], K1, E1];
        if (hitHole(pts, 6) || pts.some((p) => p[1] < top(p[0]) - 24 || p[1] > 4)) continue;
        const beam = mm % 3 !== 0; member(pts, beam ? sh(pal.beam, 1) : sh(pal.upright, 1), beam ? 6 : 7); mm++;
      }
      // 5) the steel round the gap: a beam across its top, an upright down its far side; the member bent over the roof guard
      member([[hole.x0 - 34, hole.y0 - 4], [hole.x0 + 10, hole.y0 - 9], [hole.x1 + 40, hole.y0 - 14]], sh(pal.beam, 1), 7);
      member([[hole.x1 + 9, hole.y0 - 26], [hole.x1 + 12, hole.y1 + 14]], sh(pal.upright, 1), 8);
      member([[-128, -108], [-46, -136], [24, -134], [96, -108]], sh(pal.upright, 1), 8);
      // 6) tins rolled out at the foot
      for (let i = 0; i < 10; i++) { const x = -175 + r() * 370, a = r() * 6.3, c = Math.cos(a), s2 = Math.sin(a); const pts = [[-6, -4], [6, -4], [6, 4], [-6, 4]].map(([u, v]) => [x + u * c - v * s2 * 0.6, -4 + u * s2 * 0.3 + v]); if (hitHole(pts)) continue; pathB(g, D(pts, 50) + " Z", shadeHex(pal.tin, 1.22), 1.3); }
      // the gap's dark edge (a lip of crushed carton over its top)
      pathB(g, D([[hole.x0 - 2, hole.y1], [hole.x0 - 4, hole.y0 + 6], [hole.x0 + 8, hole.y0 - 1], [hole.x1 - 6, hole.y0 + 1], [hole.x1 + 3, hole.y0 + 8], [hole.x1 + 3, hole.y1]]), null, 0, { stroke: INK, "stroke-width": 3.4 });
    }
    if (VEH.reach_truck && C31) {
      const R0 = VEH.reach_truck, mk = R0.make, dr = R0.draw;
      R0.make = (V, o) => {
        mk(V, o);
        if (o.heap === "dome" || !V.rtHeap) return;
        while (V.rtHeap.firstChild) V.rtHeap.removeChild(V.rtHeap.firstChild);
        const K = C31.rtCam(o); rtHeap2(V.rtHeap, o, K);
        V.b2Top = el("g", {}, V.rt); V.b2In = pathB(V.b2Top, "M0,0", "#1b1f24", 2); V.b2Seat = pathB(V.b2Top, "M0,0", "#2b2e31", 1.6); V.b2Door = pathB(V.b2Top, "M0,0", shadeHex(o.color || "#f07d1a", 0.94), 2.2); V.b2Dent = pathB(V.b2Top, "M0,0", null, 0, { stroke: INK, "stroke-width": 1.5 });
      };
      R0.draw = (V, o, t, k) => {
        dr(V, o, t, k); if (!V.b2Top) return;
        const bur = o.buried === true || inRanges(Array.isArray(o.buried) ? o.buried : null, t), dv = clamp(kvB(o.door, t, 0), 0, 1);
        V.rt.appendChild(V.b2Top); V.b2Top.setAttribute("opacity", bur && dv > 0.01 ? 1 : 0); if (!bur || dv <= 0.01) return;
        const K = C31.rtCam(o), P = (x, y, z) => C31.rtP(K, x, y, z);
        // the cab through the gap: dark well + the seat back (covers the door face drawn under the heap)
        V.b2In.setAttribute("d", "M" + [[-43, -18], [5, -18], [5, -64], [-43, -64]].map((p) => PTb(P(p[0], p[1], 39))).join(" L") + " Z");
        V.b2Seat.setAttribute("d", "M" + [[-38, -22], [-30, -22], [-30, -56], [-38, -58]].map((p) => PTb(P(p[0], p[1], 20))).join(" L") + " Z");
        // the half door: hinge at its front edge (x 2), turned out toward the camera; a little bigger and lower as it comes near
        const th = dv * 64 * D2R, hx = 2, dw = 40, pt = (u, y) => { const dep = u * Math.sin(th), X = hx - u * Math.cos(th); return P(X, y * (1 + dep * 0.006), 38 + dep * 1.3); };
        V.b2Door.setAttribute("d", "M" + [pt(0, -24), pt(dw, -24), pt(dw, -58), pt(0, -58)].map(PTb).join(" L") + " Z");
        V.b2Dent.setAttribute("d", o.dent ? `M${PTb(pt(dw * 0.8, -50))} L${PTb(pt(dw * 0.55, -40))} L${PTb(pt(dw * 0.72, -32))} M${PTb(pt(dw * 0.35, -54))} L${PTb(pt(dw * 0.2, -44))}` : "M0,0");
      };
    }

    // ================================================================ 3. car door + tyres (vehicle kind car / police_car)
    // { type: "vehicle", kind: "car", …, door?: { side?: "near", at, dur? (0.45), open? (0..1, 1), close?: t } | [[t, 0..1]] (keys),
    //   tyre?: "#hex" (the tyre colour: a dark grey reads behind black legs — default the old near-black) }
    //   The front door's outline + handle are drawn whenever `door` is set. Opening: hinged at its FRONT edge, it swings out toward the
    //   camera (narrower, a little bigger and lower as it comes near), the dark interior and the front window gap show behind it. The
    //   open door is its own layer sorted at the depth of its free edge: a figure standing in the doorway (y between the car's y and
    //   about car y + 0.13 × door width) is drawn over the body and under the door. Riders behind the body still show through the
    //   windows. Point `door` (the floor at the door's handle, on the near side).
    const CARDOOR = { hinge: 71, w: 71, outer: [[0, -21], [70, -21], [72, -58], [66, -63], [44, -86], [0, -86]], win: [[3, -64], [3, -83], [40, -83], [62, -64]], handle: [10, -54] };
    const doorAmt = (o, t) => { const D = o.door; if (Array.isArray(D)) return clamp(keyAt(D, t, 0), 0, 1); if (!D || typeof D !== "object") return 0; const at = D.at ?? 0, dur = D.dur ?? 0.45, v = D.open ?? 1; let u = clamp((t - at) / dur, 0, 1); u = u < 1 ? 1 - Math.pow(1 - u, 2.4) : 1; let a = v * u; if (t > at + dur) { const w = t - at - dur; a += v * 0.06 * Math.exp(-w * 7) * Math.sin(w * 22); } if (D.close != null && t > D.close) a *= 1 - smooth(clamp((t - D.close) / (D.dur ?? 0.45), 0, 1)); return clamp(a, 0, 1.05); };
    const isCarDoor = (o) => (o.kind === "car" || o.kind === "police_car") && o.door != null && (Array.isArray(o.door) || typeof o.door === "object");
    if (OBJ.vehicle) {
      const vm0 = OBJ.vehicle.make, vd0 = OBJ.vehicle.draw;
      OBJ.vehicle.make = (g, o, id) => {
        const V = vm0(g, o, id);
        if (o.tyre && V && V.wheels) V.wheels.forEach((wh) => { const c = wh.w.children && wh.w.children[0]; if (c) c.setAttribute("fill", o.tyre); });
        if (!isCarDoor(o) || !V || !V.body) return V;
        const col = o.color || V.M.color, D = CARDOOR, poly = (pts) => "M" + pts.map(PTb).join(" L") + " Z";
        V.cdIn = pathB(V.body, poly(D.outer), "#1c2126", 0, { opacity: 0 }); // the opening (dark interior) once the door moves
        V.cdSeat = pathB(V.body, "M8,-24 L30,-24 L32,-50 L22,-74 L14,-74 L12,-50 Z", "#2f3439", 1.6, { opacity: 0 });
        V.cdSeam = pathB(V.body, poly(D.outer), null, 0, { stroke: shadeHex(col, 0.62), "stroke-width": 1.8 });
        V.cdHandle = pathB(V.body, `M${D.handle[0]},${D.handle[1]} l12,0 l0,3 l-12,0 Z`, "#2b2f33", 1.2);
        V.cdG = el("g", {}, null); V.cdPanel = pathB(V.cdG, "M0,0", col, 2.6); V.cdEdge = pathB(V.cdG, "M0,0", shadeHex(col, 0.6), 2); V.cdGlass = pathB(V.cdG, "M0,0", V.M.glassFill || "#8fb3c4", 2, { "fill-opacity": 0.45 });
        V.cdH2 = pathB(V.cdG, "M0,0", "#2b2f33", 1.2);
        // the front window travels with the door: the body's glass keeps only the other panes
        const subs = String(V.M.glass || "").split(/(?=M)/).filter((s) => s.trim());
        V.cdGlassRest = subs.filter((s) => { const xs = [...s.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => +m[1]); return !(xs.length && xs.reduce((a, b) => a + b, 0) / xs.length > 0); }).join(" ") || "M0,0";
        return V;
      };
      OBJ.vehicle.draw = (V, o, t, on, S) => {
        vd0(V, o, t, on, S);
        if (!V.cdG) return;
        if (!V.cdLo && S) { V.cdLo = layerB(S, V.cdG, o.y, o.layer !== "back"); if (o.layer === "back") V.g.appendChild(V.cdG); }
        const a = doorAmt(o, t), th = a * 70 * D2R, D = CARDOOR, s = o.s || (S ? scaleAt(S.plate, o.y) : 1);
        V.cdG.setAttribute("opacity", on && a > 0.004 ? 1 : 0);
        [V.cdIn, V.cdSeat].forEach((e) => e.setAttribute("opacity", a > 0.004 ? 1 : 0));
        V.cdSeam.setAttribute("opacity", a > 0.004 ? 0 : 1); V.cdHandle.setAttribute("opacity", a > 0.004 ? 0 : 1);
        if (V.glass) V.glass.setAttribute("d", a > 0.004 ? V.cdGlassRest : V.M.glass);
        if (a <= 0.004) return;
        V.cdG.setAttribute("transform", (V.g.getAttribute("transform") || "") + " " + (V.body.getAttribute("transform") || ""));
        const P = ([x, y]) => { const u = D.hinge - x, dep = u * Math.sin(th); return [D.hinge - u * Math.cos(th), y * (1 + dep * 0.0032) + dep * 0.13]; };
        const poly = (pts) => "M" + pts.map((p) => PTb(P(p))).join(" L") + " Z";
        V.cdPanel.setAttribute("d", poly(D.outer)); V.cdGlass.setAttribute("d", poly(D.win));
        // the door's thickness along its free (rear) edge
        const e0 = P([0, -21]), e1 = P([0, -86]), k = 4 * Math.sin(th); V.cdEdge.setAttribute("d", `M${PTb(e0)} L${PTb(e1)} L${PTb([e1[0] + k, e1[1] + k * 0.4])} L${PTb([e0[0] + k, e0[1] + k * 0.4])} Z`);
        V.cdH2.setAttribute("d", poly([[D.handle[0], D.handle[1]], [D.handle[0] + 12, D.handle[1]], [D.handle[0] + 12, D.handle[1] + 3], [D.handle[0], D.handle[1] + 3]]));
        if (V.cdLo) V.cdLo.z = (o.z ?? o.y) + D.w * Math.sin(th) * 0.13 * s * 0.8 + 0.5;
      };
      const vp0 = OBJ.vehicle.point;
      OBJ.vehicle.point = function (E, o, name, t, S) { if (name === "door" && isCarDoor(o)) { const s = o.s || (S ? scaleAt(S.plate, o.y) : 1), f = o.face || 1, [x, y] = tractorAt(o, t ?? 0); return [x + f * 12 * s, y + 6 * s]; } return vp0 ? vp0.call(this, E, o, name, t, S) : null; };
    }

    // ================================================================ 4. pallet — a shrink-wrapped pallet load, fallen, levered up at one edge
    // { type: "pallet", id, x, y (the PIVOT edge on the floor: the far edge it turns on), s?, face? (1: the unit runs from the pivot to
    //   +x, the lifter stands at +x), w? (m, 1.2: deck length seen side-on), deck? (m, 0.15), h? (m, 0.95: load height), load?: "water" |
    //   "boxes" | "none" (default water), wrap? (true: the film), tilt? (deg, static: + lifts the near edge), lift?: [{ at, angle (deg, to),
    //   dur? (1.1), strain? (s, 0.35: a shaking effort before it moves) }] (eased, heavy; keys carry on), drop?: t (let go: falls back flat
    //   with a thud bounce), spill?: { at, n? (7), dir? (1 = out at the near end, -1 = the pivot end), split? (true: the film tears) },
    //   color? (the deck wood), z?, layer? }
    //   Sorted with the actors at y (z): a figure pinned UNDER it lies at a smaller y. A low load (h 0.3–0.5: one tier of packs) reads as a
    //   slab on a leg; lifting the near edge tips the whole unit back on the pivot edge. Points: `grip` (the near BOTTOM edge — the lifter's
    //   hands under it; at angle a it is w·sin(a) m off the floor: chest height needs ≈ 60°), `near_top`, `pivot`, `under` (the floor under
    //   its middle: the pinned leg). Bottle tiers follow h (one per ≈ 0.42 m).
    const PAL_D = { w: 1.2, deck: 0.15, h: 0.95 };
    function palAngle(o, t) {
      let a = o.tilt ?? 0; const L = (o.lift || []).slice().sort((p, q) => (p.at ?? 0) - (q.at ?? 0));
      let shake = 0;
      for (const k of L) { const at = k.at ?? 0, st = k.strain ?? 0.35, dur = k.dur ?? 1.1, to = k.angle ?? 0; if (t < at - st) break; if (t < at) { shake = Math.sin(t * 46) * 0.7 * smooth((t - (at - st)) / st); break; } const u = clamp((t - at) / dur, 0, 1), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; const a1 = lerp(a, to, e); if (u < 1) { a = a1; shake = Math.sin(t * 38) * 0.45 * (1 - u); break; } a = to; }
      if (o.drop != null && t >= o.drop) { const w = t - o.drop, tf = Math.sqrt(Math.max(0.01, a) / 360) * 0.9 + 0.12; if (w < tf) a = a * (1 - (w / tf) * (w / tf)); else { const w2 = w - tf; a = Math.abs(Math.sin(w2 * 18)) * 3 * Math.exp(-w2 * 9); } }
      return a + shake;
    }
    function palGeo(o, S, t) {
      const s = o.s || (S ? scaleAt(S.plate, o.y, o.x) : 1), f = o.face || 1, L = (o.w ?? PAL_D.w) * UMb, dk = (o.deck ?? PAL_D.deck) * UMb, H = o.load === "none" ? 0 : (o.h ?? PAL_D.h) * UMb;
      const a = palAngle(o, t) * D2R, ca = Math.cos(a), sa = Math.sin(a);
      // local (u along from the pivot, v up) → stage px
      const P = (u, v) => [o.x + f * (u * ca - v * sa) * s, o.y - (u * sa + v * ca) * s];
      return { s, f, L, dk, H, a, P };
    }
    OBJ.pallet = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, wood = o.color || "#a9824f";
        E.shadow = el("ellipse", { fill: "#000", opacity: 0.18 }, E.g);
        E.deck = pathB(E.g, "M0,0", wood, 2.2); E.blocks = pathB(E.g, "M0,0", "#2a2420", 0); E.boards = pathB(E.g, "M0,0", null, 0, { stroke: shadeHex(wood, 0.66), "stroke-width": 1.4 });
        E.load = pathB(E.g, "M0,0", o.load === "boxes" ? "#c9a46c" : "#bcd9e6", 2.4); E.top = pathB(E.g, "M0,0", o.load === "boxes" ? "#dcbd8a" : "#d6e9f1", 1.8);
        E.items = pathB(E.g, "M0,0", o.load === "boxes" ? "none" : "#8fc0d8", 0, o.load === "boxes" ? { stroke: "#8c6a3c", "stroke-width": 1.6 } : { stroke: "#4f7f99", "stroke-width": 1.1 });
        E.caps = pathB(E.g, "M0,0", "#2f6fae", 0);
        E.film = pathB(E.g, "M0,0", "#ffffff", 0, { opacity: o.wrap === false || o.load === "boxes" ? 0 : 0.22 }); E.sheen = pathB(E.g, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": 2, opacity: o.wrap === false || o.load === "boxes" ? 0 : 0.55 });
        E.tear = pathB(E.g, "M0,0", "#1d3240", 0, { opacity: 0 });
        E.bottles = Array.from({ length: o.spill ? o.spill.n ?? 7 : 0 }, () => ({ b: pathB(E.g, "M0,0", "#bfe0ee", 1.3), c: pathB(E.g, "M0,0", "#2f6fae", 0.8) }));
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return; adoptB(E, o, S);
        const G = palGeo(o, S, t), { P, L, dk, H, s } = G, poly = (pts) => "M" + pts.map((q) => PTb(P(q[0], q[1]))).join(" L") + " Z ";
        o._z = o.z ?? o.y;
        const ext = Math.abs(P(L, 0)[0] - o.x); E.shadow.setAttribute("cx", g1(o.x + G.f * ext * 0.5)); E.shadow.setAttribute("cy", g1(o.y + 1)); E.shadow.setAttribute("rx", g1(ext * 0.55 + 6)); E.shadow.setAttribute("ry", g1(3 + 2 * s));
        // deck: top board + bottom board with three blocks (the fork gaps dark)
        E.deck.setAttribute("d", poly([[0, 0], [L, 0], [L, dk], [0, dk]]));
        let bl = ""; for (const [u0, u1] of [[0.1, 0.4], [0.6, 0.9]]) bl += poly([[L * u0, dk * 0.2], [L * u1, dk * 0.2], [L * u1, dk * 0.72], [L * u0, dk * 0.72]]);
        E.blocks.setAttribute("d", bl);
        E.boards.setAttribute("d", `M${PTb(P(0, dk * 0.2))} L${PTb(P(L, dk * 0.2))} M${PTb(P(0, dk * 0.72))} L${PTb(P(L, dk * 0.72))}`);
        if (H > 0) {
          const v0 = dk, v1 = dk + H;
          E.load.setAttribute("d", poly([[L * 0.01, v0], [L * 0.99, v0], [L * 0.99, v1], [L * 0.01, v1]]));
          // top face seen from a camera a little above (shrinks with the tilt)
          const tv = 0.05 * L * Math.max(0, Math.cos(G.a)); E.top.setAttribute("d", tv > 0.5 ? poly([[L * 0.01, v1], [L * 0.99, v1], [L * 0.99 + tv * 0.6, v1 + tv], [L * 0.01 + tv * 0.6, v1 + tv]]) : "M0,0");
          let it = "", cp = "";
          if (o.load === "boxes") { const nx = 3, ny = 2; for (let i = 1; i < nx; i++) it += `M${PTb(P((L * i) / nx, v0))} L${PTb(P((L * i) / nx, v1))} `; for (let j = 1; j < ny; j++) it += `M${PTb(P(0, v0 + (H * j) / ny))} L${PTb(P(L, v0 + (H * j) / ny))} `; }
          else { // two tiers of bottles in shrink-wrapped packs: bodies, necks, caps
            const tiers = Math.max(1, Math.round(H / (0.42 * UMb))), nb = Math.max(6, Math.round(L / (0.085 * UMb))), bw = (L * 0.96) / nb, th = H / tiers;
            for (let k = 0; k < tiers; k++) for (let i = 0; i < nb; i++) { const u0 = L * 0.02 + i * bw, b0 = v0 + k * th + 1, bh = th * 0.74, nw = bw * 0.32;
              it += poly([[u0 + bw * 0.12, b0], [u0 + bw * 0.88, b0], [u0 + bw * 0.88, b0 + bh], [u0 + bw * 0.5 + nw / 2, b0 + bh + th * 0.1], [u0 + bw * 0.5 - nw / 2, b0 + bh + th * 0.1], [u0 + bw * 0.12, b0 + bh]]);
              cp += poly([[u0 + bw * 0.5 - nw * 0.6, b0 + bh + th * 0.1], [u0 + bw * 0.5 + nw * 0.6, b0 + bh + th * 0.1], [u0 + bw * 0.5 + nw * 0.6, b0 + bh + th * 0.19], [u0 + bw * 0.5 - nw * 0.6, b0 + bh + th * 0.19]]); }
          }
          E.items.setAttribute("d", it || "M0,0"); E.caps.setAttribute("d", cp || "M0,0"); E.items.setAttribute("stroke-width", g2(Math.max(0.6, 0.55 * s)));
          E.film.setAttribute("d", poly([[0, v0 - 1], [L, v0 - 1], [L, v1 + 1], [0, v1 + 1]]));
          E.sheen.setAttribute("d", `M${PTb(P(L * 0.08, v1 - H * 0.12))} L${PTb(P(L * 0.34, v1 - H * 0.2))} M${PTb(P(L * 0.55, v0 + H * 0.3))} L${PTb(P(L * 0.86, v0 + H * 0.22))} M${PTb(P(L * 0.97, v0 + H * 0.15))} L${PTb(P(L * 0.97, v1 - H * 0.2))}`);
          E.sheen.setAttribute("stroke-width", g2(Math.max(1, 1.2 * s)));
          // the film splits and bottles spill out, rolling across the floor
          const SP = o.spill;
          if (SP) {
            const t0 = SP.at ?? 0, dir = SP.dir ?? 1, ue = dir > 0 ? L : 0, tear = t >= t0 && SP.split !== false;
            E.tear.setAttribute("opacity", tear ? 1 : 0);
            if (tear) { const ut = dir > 0 ? L * 0.97 : L * 0.03, gw = L * 0.05 * smooth(clamp((t - t0) / 0.25, 0, 1)); E.tear.setAttribute("d", poly([[ut - gw, v0 + H * 0.2], [ut + gw * 0.4, v0 + H * 0.35], [ut + gw, v0 + H * 0.7], [ut - gw * 0.3, v1 - H * 0.1]])); }
            const rr = rng(hash("pal" + (o.id || "") + (o.seed ?? 0)));
            E.bottles.forEach((B, i) => {
              const d0 = t0 + i * (0.07 + rr() * 0.06), w = t - d0, vy = (0.04 + rr() * 0.3) * H, sp = (1.4 + rr() * 2.2) * UMb, dec = 1.6 + rr() * 1.2, ry = (rr() - 0.5) * 18 * s;
              if (w < 0) { B.b.setAttribute("d", "M0,0"); B.c.setAttribute("d", "M0,0"); return; }
              const st = P(ue, v0 + vy), g9 = 9.8 * UMb * s, h0 = o.y - st[1], tf = Math.sqrt(Math.max(0, 2 * h0 / g9));
              const dist = (sp / dec) * (1 - Math.exp(-dec * w)) * s, x = st[0] + G.f * dir * dist, yb = w < tf ? st[1] + 0.5 * g9 * w * w : o.y + Math.min(1, (w - tf) * 3) * ry * 0.4;
              const ang = (dist / (0.035 * UMb * s)) + i, cs = Math.cos(ang * 0.5), r = 0.04 * UMb * s, l = 0.15 * UMb * s, q = (a, b) => [x + a * Math.cos(cs * 3) - b * Math.sin(cs * 3), yb - r + a * Math.sin(cs * 3) + b * Math.cos(cs * 3)];
              B.b.setAttribute("d", "M" + [q(-l / 2, -r), q(l / 2 - r, -r), q(l / 2, -r * 0.4), q(l / 2, r * 0.4), q(l / 2 - r, r), q(-l / 2, r)].map(PTb).join(" L") + " Z");
              B.c.setAttribute("d", "M" + [q(l / 2, -r * 0.4), q(l / 2 + r * 0.5, -r * 0.4), q(l / 2 + r * 0.5, r * 0.4), q(l / 2, r * 0.4)].map(PTb).join(" L") + " Z");
              B.b.setAttribute("stroke-width", g2(Math.max(0.6, 0.7 * s)));
            });
          }
        } else { [E.load, E.top, E.items, E.caps, E.film, E.sheen].forEach((e) => e.setAttribute("d", "M0,0")); }
        E.deck.setAttribute("stroke-width", g2(Math.max(1, 1.1 * s))); E.load.setAttribute("stroke-width", g2(Math.max(1, 1.2 * s)));
      },
      point(E, o, name, t, S) { S = S || o._stage; const G = palGeo(o, S, t ?? 0), n = String(name || "grip"); if (n === "pivot") return [o.x, o.y]; if (n === "near_top") return G.P(G.L, G.dk + G.H); if (n === "under") return [o.x + G.f * G.L * 0.5 * G.s, o.y]; return G.P(G.L, 0); },
    };

    // ================================================================ 5. net_booth `front`: "low" | "open" | "full" (default)
    // front: "low" = the front net only up to `low_h` (m, 1.0: waist height) with a rail along its top (faces inside read; the booth
    //   still reads as netted on the sides, back and the low front), "open" = no front net (the front frame + top bar only; a door is
    //   drawn as an open gap). The back / side panels, hits and presses work as before; front hits bulge the low net.
    if (OBJ.net_booth && C31) {
      const nb0 = OBJ.net_booth, nmk = nb0.make, ndr = nb0.draw;
      nb0.make = (g, o, id) => { const E = nmk(g, o, id); if (E && E.front && (o.front === "low" || o.front === "open")) E.b2Rail = pathB(E.front, "M0,0", null, 0, { stroke: o.frame || "#2b2f33" }); return E; };
      nb0.draw = (E, o, t, on, S) => {
        ndr(E, o, t, on, S);
        if (!E.b2Rail || !on || !S) return;
        const G = C31.nbGeo(o, S), [fl, frr] = G.F, ftl = G.up(fl, G.s), ftr = G.up(frr, G.s), Hm = G.H / UMb, Wm = G.W / UMb;
        const fb = (u, v) => [lerp(lerp(ftl[0], ftr[0], u), lerp(fl[0], frr[0], u), v), lerp(lerp(ftl[1], ftr[1], u), lerp(fl[1], frr[1], u), v)];
        if (o.front === "open") { E.frontNet.setAttribute("d", "M0,0"); E.door.setAttribute("d", "M0,0"); E.doorFr.setAttribute("d", "M0,0"); E.b2Rail.setAttribute("d", "M0,0"); E.frontFr.setAttribute("d", `M${PTb(fl)} L${PTb(ftl)} L${PTb(ftr)} L${PTb(frr)}`); return; }
        const v0 = clamp(1 - (o.low_h ?? 1) / Hm, 0.05, 0.95), gapF = Math.max(3.5, (o.gap ?? 0.14) * UMb * G.s);
        const hitsF = [...(o.hits || []), ...(o.press || [])].filter((b) => (b.side || "front") === "front");
        const disp = hitsF.length ? (u, v) => C31.netBulge(hitsF, t, u, v0 + v * (1 - v0), Wm, Hm, UMb * G.s) : null;
        const Dr = o.door || null, du = Dr ? Dr.u ?? 0.12 : -1, dw = Dr ? ((Dr.w ?? 1) * UMb) / G.W : 0, d0 = du - dw / 2, d1 = du + dw / 2;
        let fd = "";
        if (Dr) fd = C31.netD([fb(0, v0), fb(d0, v0), fb(d0, 1), fb(0, 1)], gapF, disp ? (u, v) => disp(u * d0, v) : null) + C31.netD([fb(d1, v0), fb(1, v0), fb(1, 1), fb(d1, 1)], gapF, disp ? (u, v) => disp(d1 + u * (1 - d1), v) : null);
        else fd = C31.netD([fb(0, v0), fb(1, v0), fb(1, 1), fb(0, 1)], gapF, disp);
        E.frontNet.setAttribute("d", fd);
        let rail = Dr ? `M${PTb(fb(0, v0))} L${PTb(fb(d0, v0))} M${PTb(fb(d1, v0))} L${PTb(fb(1, v0))}` : `M${PTb(fb(0, v0))} L${PTb(fb(1, v0))}`;
        if (Dr) { // a low gate in the gap: same swing as the full door, only the low part netted
          const ov = clamp(kvB(Dr.open, t, 0), 0, 1), ang = ov * 1.75, hingeL = (Dr.hinge || "left") === "left", h0 = hingeL ? d0 : d1, h1 = hingeL ? d1 : d0;
          const H0b = fb(h0, 1), H0t = fb(h0, v0), L = Math.hypot(fb(h1, 1)[0] - H0b[0], fb(h1, 1)[1] - H0b[1]), sg = hingeL ? 1 : -1;
          const ex = sg * L * Math.cos(ang), ey = L * Math.sin(ang) * 0.38, Fb = [H0b[0] + ex, H0b[1] + ey], Ft = [H0t[0] + ex, H0t[1] + ey * 1.05];
          E.door.setAttribute("d", C31.netD(hingeL ? [H0t, Ft, Fb, H0b] : [Ft, H0t, H0b, Fb], gapF));
          E.doorFr.setAttribute("d", `M${PTb(H0t)} L${PTb(Ft)} L${PTb(Fb)} L${PTb(H0b)} Z`);
        }
        E.b2Rail.setAttribute("d", rail); E.b2Rail.setAttribute("stroke-width", g2(Math.max(1.2, 3.2 * G.s)));
      };
    }

    // ================================================================ 6. sight_hud: rifle reticle at cx / cy, both rifle + spyglass follow a `path`
    // style "rifle" now honours cx? / cy? (the circle's centre on the frame, default 960 / 540) and path?: [[t, x, y] | [t, [x, y]], …]
    //   (the circle travels over the frame: a scope sweeping onto a target near the plate edge); style "spyglass" + path too. Sway / beats
    //   / hold / fire still move the camera under it; the rifle's fire flash + reticle jolt are kept. Shots without cx / cy / path draw as
    //   before.
    if (OBJ.sight_hud) {
      const sh = OBJ.sight_hud, smk = sh.make, sdr = sh.draw;
      const mine = (o) => (o.style === "rifle" && (o.cx != null || o.cy != null || o.path)) || (o.style === "spyglass" && o.path);
      sh.make = (g, o, id) => {
        if (!mine(o)) return smk(g, o, id);
        const S = o._stage, host = S && S.cam && S.cam.parentNode, R = o.r ?? (o.style === "rifle" ? 470 : 430);
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const gid = "b2s" + String(id || "s").replace(/[^a-zA-Z0-9_-]/g, ""), rg = el("radialGradient", { id: gid, cx: 0.5, cy: 0.5, r: 0.5 }, el("defs", {}, svg));
        const stops = o.style === "rifle" ? [[0.78, 0], [0.93, 0.55], [1, 0.95]] : [[0.7, 0], [0.88, 0.45], [0.97, 0.9], [1, 1]];
        for (const [of, op] of stops) el("stop", { offset: of, "stop-color": "#000", "stop-opacity": op }, rg);
        const E = { svg, R, b2: true, rifle: o.style === "rifle" };
        if (!E.rifle && o.tint !== false) E.tint = el("circle", { r: R, fill: "#f3e2b8", opacity: 0.07 }, svg);
        E.vg = el("circle", { r: R + 1, fill: `url(#${gid})` }, svg);
        E.mask = el("path", { d: "M0,0", fill: E.rifle ? "#000" : "#050505", "fill-rule": "evenodd" }, svg);
        if (!E.rifle && o.ring !== false) { E.ring1 = el("circle", { r: R + 7, fill: "none", stroke: "#8a6a2c", "stroke-width": 10, opacity: 0.55 }, svg); E.ring2 = el("circle", { r: R + 2, fill: "none", stroke: "#1a1408", "stroke-width": 3 }, svg); }
        if (E.rifle) {
          E.rg = el("g", {}, svg); const col = o.color === "white" ? "#f2f2ee" : "#0a0a0a";
          el("path", { d: `M${-R},0 L${-R * 0.34},0 M${R * 0.34},0 L${R},0 M0,${R} L0,${R * 0.34}`, stroke: col, "stroke-width": 9, fill: "none" }, E.rg);
          el("path", { d: `M${-R * 0.34},0 L${R * 0.34},0 M0,${-R} L0,${R * 0.34}`, stroke: col, "stroke-width": 1.8, fill: "none" }, E.rg);
          let md = ""; for (let i = 1; i <= 4; i++) for (const sg of [-1, 1]) { const d = i * R * 0.075; md += `M${sg * d - 2.6},0 a2.6,2.6 0 1,0 5.2,0 a2.6,2.6 0 1,0 -5.2,0 Z M-2.6,${sg * d} a2.6,2.6 0 1,0 5.2,0 a2.6,2.6 0 1,0 -5.2,0 Z `; }
          el("path", { d: md, fill: col }, E.rg);
          E.flash = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#fffdf0", opacity: 0 }, svg);
        }
        return E;
      };
      sh.draw = (E, o, t, on, S) => {
        if (!E || !E.b2) return sdr(E, o, t, on, S);
        E.svg.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (!on) return;
        const c = pathAtB(o.path, t) || [o.cx ?? 960, o.cy ?? 540], R = E.R, [cx, cy] = c;
        for (const k of ["vg", "tint", "ring1", "ring2"]) if (E[k]) { E[k].setAttribute("cx", g1(cx)); E[k].setAttribute("cy", g1(cy)); }
        E.mask.setAttribute("d", `M-20,-20 L1940,-20 L1940,1100 L-20,1100 Z M${g1(cx - R)},${g1(cy)} A${R},${R} 0 1,0 ${g1(cx + R)},${g1(cy)} A${R},${R} 0 1,0 ${g1(cx - R)},${g1(cy)} Z`);
        if (E.rifle) {
          const f = o.fire, fa = f != null ? t - f : -1;
          E.flash.setAttribute("opacity", fa >= 0 && fa < 0.12 ? g3(0.85 * (1 - fa / 0.12)) : 0);
          const jx = fa >= 0 && fa < 0.5 ? 3 * Math.sin(fa * 70) * (1 - fa / 0.5) : 0, jy = fa >= 0 && fa < 0.5 ? -6 * Math.exp(-8 * fa) : 0;
          E.rg.setAttribute("transform", `translate(${g1(cx + jx)},${g1(cy + jy)})`);
        }
      };
    }

    // ================================================================ 7. crowd behavior "bang" in back view (hook line in drawCrowd)
    // A crowd with view: "back" (or view auto facing away) and behavior: "bang" pounds the wall / gate / shutter IN FRONT of it with its
    // back to the camera: z_back body, both forearms up over the shoulders, fists hammering in turn, a shove of the shoulders on each blow.
    //   On for a crowd with an explicit view: "back" from motion 10 (h2/cast.json → motion ≥ 10, every new episode), or with the crowd's
    //   `bang_back: true` (also members that face away under view "auto"); `bang_back: false` = the old side pose. Episodes below motion 10 keep their old frames (null → the hook falls back to z_bang).
    Object.defineProperty(OBJ, "__bang31", { enumerable: false, value: (tz, m, jerk, C) => {
      const cst = window.H2_DATA && window.H2_DATA.cast, on = C && C.bang_back != null ? !!C.bang_back : !!(cst && cst.motion >= 10 && C && C.view === "back"); if (!on) return null;
      const p = POSE.z_back(), ph = tz * 6.4 + m.ph * 5, a = Math.sin(ph), b = Math.sin(ph + 2.4);
      p._b31 = true; p.ht = 4 + 2 * Math.max(0, a) + 6 * (jerk || 0); p.sway = 1.6 * Math.sin(ph * 0.5 + m.ph);
      p.arms = [{ a: 158 + 16 * a, e: 26 - 24 * Math.max(0, a) }, { a: 150 + 16 * b, e: 30 - 24 * Math.max(0, b) }];
      return p;
    } });

    // ================================================================ 8. batting_cage style "storage": chain-link storage cages (posts + mesh doors)
    // style: "storage" = the wire-mesh storage cages of a stadium service corridor (matched to the painted cages of H2-E031
    //   tunnel_side_dark): pale grey-blue square-tube posts and rails outlined in ink, a mid rail, fine dark chain-link, a pair of mesh
    //   doors in each cage front (mullion + padlock), a kick rail at the floor. Defaults for the style: gap 0.09, color #16232a, alpha 0.6,
    //   frame #6f878e (all still overridable). Everything else (doors / rattle / hits / sorting / points) as the netted cages.
    if (OBJ.batting_cage && C31) {
      const bc0 = OBJ.batting_cage, bmk = bc0.make, bdr = bc0.draw;
      bc0.make = (g, o, id) => {
        if (o.style !== "storage") return bmk(g, o, id);
        const o2 = Object.create(o); o2.gap = o.gap ?? 0.09; o2.color = o.color || "#16232a"; o2.alpha = o.alpha ?? 0.6; o2.frame = o.frame || "#6f878e";
        const E = bmk(g, o2, id); E.o2 = o2;
        if (E.C) E.C.forEach((C) => { C.ink = pathB(C.g, "M0,0", null, 0, { stroke: INK }); C.g.insertBefore(C.ink, C.fr); C.extraInk = pathB(C.g, "M0,0", null, 0, { stroke: INK }); C.extra = pathB(C.g, "M0,0", null, 0, { stroke: o2.frame }); C.lock = pathB(C.g, "M0,0", "#8a7a3a", 1.4); });
        return E;
      };
      bc0.draw = (E, o, t, on, S) => {
        if (!E || !E.o2) return bdr(E, o, t, on, S);
        bdr(E, E.o2, t, on, S);
        if (!on || !S || !E.C) return;
        const G = C31.BC.get(E.o2); if (!G) return;
        E.C.forEach((C, i) => {
          const m0 = i / G.nb, m1 = (i + 1) / G.nb, s = G.sAt((m0 + m1) / 2), w = Math.max(2.2, 4 * s);
          C.ink.setAttribute("d", C.fr.getAttribute("d") || "M0,0"); C.ink.setAttribute("stroke-width", g2(w + Math.max(2, 2.4 * s)));
          const Dr = (E.o2.doors || []).find((d) => d.i === i), mid = Dr ? null : 0.5;
          let d = `M${PTb(G.pr(m0, 0, 0.12 * UMb))} L${PTb(G.pr(m1, 0, 0.12 * UMb))} `; // kick rail
          if (mid != null) { const mu = lerp(m0, m1, mid); d += `M${PTb(G.pr(mu, 0, 0))} L${PTb(G.pr(mu, 0, G.H))} `; }
          d += `M${PTb(G.pr(m0, 0, G.H * 0.97))} L${PTb(G.pr(m1, 0, G.H * 0.97))} `;
          C.extra.setAttribute("d", d); C.extra.setAttribute("stroke-width", g2(w * 0.8)); C.extraInk.setAttribute("d", d); C.extraInk.setAttribute("stroke-width", g2(w * 0.8 + Math.max(2, 2.2 * s)));
          if (mid != null) { const p = G.pr(lerp(m0, m1, mid), 0, G.H * 0.42), r = Math.max(2.5, 0.07 * UMb * s); C.lock.setAttribute("d", `M${g1(p[0] - r)},${g1(p[1])} L${g1(p[0] + r)},${g1(p[1])} L${g1(p[0] + r)},${g1(p[1] + r * 1.4)} L${g1(p[0] - r)},${g1(p[1] + r * 1.4)} Z M${g1(p[0] - r * 0.6)},${g1(p[1])} A${g1(r * 0.6)},${g1(r * 0.7)} 0 0,1 ${g1(p[0] + r * 0.6)},${g1(p[1])}`); }
          else C.lock.setAttribute("d", "M0,0");
        });
      };
    }

    // ================================================================ 9. orange — oranges rolling on the floor (one, or a wave of them)
    // { type: "orange", x, y (on the floor), r? (rig units, 2.4 ≈ 4 cm), s?, color? (#f08a1c), roll?: [[t, x, y] | [t, [x, y]], …] (the
    //   floor path: it rolls along it, spinning by the distance), drop?: px (falls from that height first and bounces twice), wave?: { n
    //   (12), area: [x0, y0, x1, y1] (where they start), to: [dx, dy] (how far they roll, each ±30 %), at? (0), spread? (s, 0.5: start
    //   delays), dur? (s, 1.6: the roll, slowing), drop? (px) }, seed?, z? }
    //   A small orange with a stem dimple + one leaf, a highlight; the leaf turns round with the roll. Each orange sorts with the feet
    //   around it (its own floor y).
    OBJ.orange = {
      make(g, o) {
        const E = { g: el("g", {}, g), O: [] }, n = o.wave ? o.wave.n ?? 12 : 1, rr = rng(hash("orng" + (o.seed ?? 0) + (o.id || "")));
        for (let i = 0; i < n; i++) {
          const og = el("g", {}, E.g), sh = el("ellipse", { fill: "#000", opacity: 0.2 }, og), b = el("g", {}, og);
          el("circle", { r: 10, fill: o.color || "#f08a1c", stroke: INK, "stroke-width": 2.2 }, b);
          el("path", { d: "M-5,-4 a6,5 0 0,1 5,-3", fill: "none", stroke: "#ffd7a0", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0.85 }, b);
          const top = el("g", {}, b); el("circle", { cx: 0, cy: -9, r: 1.6, fill: "#5b3d1e" }, top); el("path", { d: "M0,-10 q5,-7 11,-4 q-4,6 -11,4 Z", fill: "#3f8a3a", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, top);
          E.O.push({ g: og, sh, b, top, k: [rr(), rr(), rr(), rr(), rr(), rr()] });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S) return;
        if (!E.lo) { E.lo = E.O.map((O) => (o.layer === "back" ? null : layerB(S, O.g, o.y))); }
        const W = o.wave;
        E.O.forEach((O, i) => {
          O.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          let x0, y0, x1, y1, t0, dur, drop;
          if (W) { const A = W.area || [o.x - 60, o.y - 10, o.x + 60, o.y + 10]; x0 = lerp(A[0], A[2], O.k[0]); y0 = lerp(A[1], A[3], O.k[1]); const to = W.to || [300, 40], f = 0.7 + 0.6 * O.k[2]; x1 = x0 + to[0] * f; y1 = y0 + to[1] * f + (O.k[3] - 0.5) * 40; t0 = (W.at ?? 0) + O.k[4] * (W.spread ?? 0.5); dur = (W.dur ?? 1.6) * (0.8 + 0.4 * O.k[5]); drop = W.drop ?? 0; }
          else { x0 = o.x; y0 = o.y; t0 = 0; dur = 0; drop = o.drop ?? 0; }
          const s = o.s || scaleAt(S.plate, y0, x0), r = (o.r ?? 2.4) * s;
          let x = x0, y = y0, dist = 0, hop = 0;
          if (W) { const u = clamp((t - t0) / Math.max(0.05, dur), 0, 1), e = 1 - Math.pow(1 - u, 2.2); x = lerp(x0, x1, e); y = lerp(y0, y1, e); dist = Math.hypot(x1 - x0, y1 - y0) * e; }
          else if (o.roll && o.roll.length) { const p = pathAtB(o.roll, t); x = p[0]; y = p[1]; for (let j = 1; j < o.roll.length; j++) { const a = o.roll[j - 1], b = o.roll[j], pa = Array.isArray(a[1]) ? a[1] : [a[1], a[2]], pb = Array.isArray(b[1]) ? b[1] : [b[1], b[2]]; if (t >= b[0]) dist += Math.hypot(pb[0] - pa[0], pb[1] - pa[1]); else if (t > a[0]) { const u = smooth((t - a[0]) / (b[0] - a[0])); dist += Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) * u; } } }
          if (drop > 0) { const w = t - t0, g9 = 9.8 * UMb * s, tf = Math.sqrt(2 * drop / g9); if (w < 0) hop = drop; else if (w < tf) hop = drop - 0.5 * g9 * w * w; else { let w2 = w - tf, v = g9 * tf * 0.4; for (let bnc = 0; bnc < 2; bnc++) { const tb = 2 * v / g9; if (w2 < tb) { hop = v * w2 - 0.5 * g9 * w2 * w2; break; } w2 -= tb; v *= 0.4; } } }
          const sc = r / 10, rot = (dist / Math.max(1, r)) / D2R * (x1 != null && x1 < x0 ? -1 : 1) + O.k[0] * 360;
          O.sh.setAttribute("cx", g1(x)); O.sh.setAttribute("cy", g1(y)); O.sh.setAttribute("rx", g1(r * 0.95 * (1 - Math.min(0.5, hop / 400)))); O.sh.setAttribute("ry", g1(r * 0.3));
          O.b.setAttribute("transform", `translate(${g1(x)},${g1(y - r - hop)}) scale(${g3(sc)})`); O.top.setAttribute("transform", `rotate(${g1(rot)})`);
          if (E.lo[i]) E.lo[i].z = (o.z ?? y) + 0.3;
        });
      },
    };

    // ================================================================ mount hook
    function mount31B2(S) { for (const ob of [...S.objs]) { if (ob.o.type === "rack_fold" && !ob.o._b2) rfRevealMount(S, ob); } }
    HOOKS.onMount("e031_2b", { post: mount31B2 });
  }
  // ---- H2-E031 engine pass 2B END