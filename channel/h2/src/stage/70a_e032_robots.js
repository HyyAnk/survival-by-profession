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