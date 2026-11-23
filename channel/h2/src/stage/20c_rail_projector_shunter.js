  // ---------------- perspective projector (owner 2026-10-26: "diagonal lines all over the trains"): the side drawing is no longer
  // shown through clipped slices (Chrome antialiases every clip edge → a visible seam every slice + saw teeth at the bands); every
  // shape of the side drawing is flattened to polylines once, then each frame its points go through the TRUE perspective of the
  // track (exact on straight and curved track), clipped at the near plane, and written as one plain path — no seams at all.
  // Strokes are scaled by the local depth (sub-paths grouped by scale so a far car is not drawn with a near car's line weight).
  const PJ_TAGS = new Set(["path", "rect", "circle", "ellipse", "polygon", "line"]);
  function pjParseD(d) { // → [{ pts: [[x,y]…], closed }] (M L H V Q C A Z, absolute + relative; arcs: circular)
    const out = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0;
    const tok = String(d).match(/[MLHVQCAZmlhvqcaz]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/g) || [];
    let i = 0, cmd = "";
    const num = () => parseFloat(tok[i++]);
    const start = (px, py) => { cur = { pts: [[px, py]], closed: false }; out.push(cur); sx = px; sy = py; };
    const add = (px, py) => { if (!cur) start(x, y); cur.pts.push([px, py]); };
    while (i < tok.length) {
      if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === "Z") { if (cur) { cur.closed = true; x = sx; y = sy; cur = null; } continue; }
      if (C === "M") { const px = num() + (rel ? x : 0), py = num() + (rel ? y : 0); start(px, py); x = px; y = py; cmd = rel ? "l" : "L"; continue; }
      if (C === "L") { const px = num() + (rel ? x : 0), py = num() + (rel ? y : 0); add(px, py); x = px; y = py; continue; }
      if (C === "H") { const px = num() + (rel ? x : 0); add(px, y); x = px; continue; }
      if (C === "V") { const py = num() + (rel ? y : 0); add(x, py); y = py; continue; }
      if (C === "Q") { const cx = num() + (rel ? x : 0), cy = num() + (rel ? y : 0), px = num() + (rel ? x : 0), py = num() + (rel ? y : 0); for (let k = 1; k <= 8; k++) { const u = k / 8, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; add(a * x + b * cx + c * px, a * y + b * cy + c * py); } x = px; y = py; continue; }
      if (C === "C") { const c1x = num() + (rel ? x : 0), c1y = num() + (rel ? y : 0), c2x = num() + (rel ? x : 0), c2y = num() + (rel ? y : 0), px = num() + (rel ? x : 0), py = num() + (rel ? y : 0); for (let k = 1; k <= 10; k++) { const u = k / 10, v = 1 - u; add(v * v * v * x + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * px, v * v * v * y + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * py); } x = px; y = py; continue; }
      if (C === "A") { const r = num(); num(); num(); const large = num(), sweep = num(), px = num() + (rel ? x : 0), py = num() + (rel ? y : 0);
        const mx = (x + px) / 2, my = (y + py) / 2, dx = px - x, dy = py - y, dd = Math.hypot(dx, dy) || 1e-6, h = Math.sqrt(Math.max(0, r * r - (dd / 2) * (dd / 2)));
        const sgn = large === sweep ? -1 : 1, cx = mx - (sgn * h * dy) / dd, cy = my + (sgn * h * dx) / dd;
        let a0 = Math.atan2(y - cy, x - cx), a1 = Math.atan2(py - cy, px - cx), da = a1 - a0;
        if (sweep && da < 0) da += 2 * Math.PI; if (!sweep && da > 0) da -= 2 * Math.PI;
        const n = Math.max(4, Math.ceil(Math.abs(da) / 0.35)); for (let k = 1; k <= n; k++) { const a = a0 + (da * k) / n; add(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x = px; y = py; continue; }
      i++; // unknown token: skip
    }
    return out;
  }
  function pjShape(e) { // local geometry of a source element (its own attributes, no transform)
    const tag = e.tagName, A = (k, d0) => { const v = e.getAttribute(k); return v == null ? d0 : parseFloat(v); };
    if (tag === "path") return pjParseD(e.getAttribute("d") || "");
    if (tag === "rect") { const x = A("x", 0), y = A("y", 0), w = A("width", 0), h = A("height", 0); return w > 0 && h > 0 ? [{ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true }] : []; }
    if (tag === "circle" || tag === "ellipse") { const cx = A("cx", 0), cy = A("cy", 0), rx = tag === "circle" ? A("r", 0) : A("rx", 0), ry = tag === "circle" ? rx : A("ry", 0), n = 18, pts = []; for (let k = 0; k < n; k++) { const a = (2 * Math.PI * k) / n; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return rx > 0 ? [{ pts, closed: true }] : []; }
    if (tag === "polygon") { const v = (e.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number), pts = []; for (let k = 0; k + 1 < v.length; k += 2) pts.push([v[k], v[k + 1]]); return pts.length > 2 ? [{ pts, closed: true }] : []; }
    if (tag === "line") return [{ pts: [[A("x1", 0), A("y1", 0)], [A("x2", 0), A("y2", 0)]], closed: false }];
    return [];
  }
  const pjMul = (M, N) => [M[0] * N[0] + M[2] * N[1], M[1] * N[0] + M[3] * N[1], M[0] * N[2] + M[2] * N[3], M[1] * N[2] + M[3] * N[3], M[0] * N[4] + M[2] * N[5] + M[4], M[1] * N[4] + M[3] * N[5] + M[5]];
  const pjMat = (tr) => { // translate(a,b) / matrix(a b c d e f) / scale(k) → [a,b,c,d,e,f]
    let M = [1, 0, 0, 1, 0, 0];
    for (const m of String(tr || "").matchAll(/(translate|matrix|scale)\(([^)]*)\)/g)) {
      const v = m[2].split(/[\s,]+/).filter(Boolean).map(Number); let N = [1, 0, 0, 1, 0, 0];
      if (m[1] === "translate") N = [1, 0, 0, 1, v[0] || 0, v[1] || 0]; else if (m[1] === "scale") N = [v[0], 0, 0, v[1] ?? v[0], 0, 0]; else N = v;
      M = pjMul(M, N);
    }
    return M;
  };
  const pjApply = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
  const PJ_ATTRS = ["fill", "fill-opacity", "stroke", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "fill-rule", "stroke-dasharray"];
  function pjBuild(T, defs, uid) { // mirror the side drawing's tree once (shapes → groups of plain paths; clipPaths → projected clipPaths)
    const clipMap = new Map(); let nc = 0;
    const findClip = (id) => { const q = (n) => { if (!n || !n.children) return null; for (const c of n.children) { if (c.getAttribute && c.getAttribute("id") === id) return c; const r = q(c); if (r) return r; } return null; }; return q(T.g); };
    const mapClip = (ref) => { const m = /url\(#([^)]+)\)/.exec(ref || ""); if (!m) return null; if (!clipMap.has(m[1])) { const cp = el("clipPath", { id: uid + "pc" + nc++ }, defs); clipMap.set(m[1], { src: findClip(m[1]), cp, path: el("path", {}, cp) }); } return clipMap.get(m[1]); };
    const nodes = [];
    const walk = (src, parent) => {
      for (const c of [...src.children]) {
        const tag = c.tagName;
        if (tag === "defs" || tag === "clipPath" || tag === "linearGradient" || tag === "radialGradient") continue;
        const cl = c.getAttribute("clip-path");
        if (tag === "g") { const g = el("g", {}, parent); nodes.push({ src: c, g, kind: "g", clip: cl ? mapClip(cl) : null }); walk(c, g); continue; }
        if (!PJ_TAGS.has(tag)) continue;
        const g = el("g", {}, parent);
        nodes.push({ src: c, g, kind: "shape", paths: [], local: null, clip: cl ? mapClip(cl) : null });
      }
    };
    walk(T.body, T.pjG);
    T.pj = { nodes, clipMap };
  }
  // local polylines → near-plane clipped, projected path strings (one per sub-path, with its mean scale)
  function pjProject(Q, subs, M, near) {
    const res = [];
    for (const sp of subs) {
      const P = sp.pts.map((p) => pjApply(M, p)), nP = P.length; if (!nP) continue;
      const segs = sp.closed ? nP : nP - 1, dense = [P[0]];
      for (let k = 0; k < segs; k++) { const a = P[k], b = P[(k + 1) % nP], n = Math.min(60, Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / 48))); for (let j = 1; j <= n; j++) dense.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }
      if (sp.closed) dense.pop();
      const q3 = dense.map((p) => Q.p3(p[0], p[1]));
      const inside = (q) => q[2] >= near, cut = (a, b) => { const u = (near - a[2]) / (b[2] - a[2]); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, near]; };
      const pts3 = [];
      if (sp.closed) { for (let k = 0; k < q3.length; k++) { const a = q3[k], b = q3[(k + 1) % q3.length]; if (inside(a)) { pts3.push(a); if (!inside(b)) pts3.push(cut(a, b)); } else if (inside(b)) pts3.push(cut(a, b)); } }
      else { for (let k = 0; k < q3.length; k++) { const a = q3[k]; if (inside(a)) { if (k && !inside(q3[k - 1])) pts3.push(cut(q3[k - 1], a)); pts3.push(a); } else if (k && inside(q3[k - 1])) pts3.push(cut(q3[k - 1], a)); } }
      if (pts3.length < 2) continue;
      const pr = pts3.map((q) => trProj(Q.G, q)).filter(Boolean); if (pr.length < 2) continue;
      let sS = 0, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (const p of pr) { sS += p[2]; if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
      if (maxX < -400 || minX > 2320 || maxY < -400 || minY > 1480) continue; // off frame
      res.push({ d: "M" + pr.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L") + (sp.closed ? " Z " : " "), s: sS / pr.length });
    }
    return res;
  }
  function pjDraw(T, Q) {
    const near = Q.G.F / 9; // nothing nearer than where a person would be ≈ 9× the plate scale
    const matOf = (e) => { const chain = []; for (let n = e; n && n !== T.body.parentNode; n = n.parentNode) chain.unshift(n); let M = [1, 0, 0, 1, 0, 0]; for (const n of chain) M = pjMul(M, pjMat(n.getAttribute && n.getAttribute("transform"))); return M; };
    for (const [, C] of T.pj.clipMap) { if (!C.src) continue; let d = ""; for (const c of C.src.children) d += pjProject(Q, pjShape(c), matOf(c), near).map((x) => x.d).join(""); C.path.setAttribute("d", d || "M-9,-9 L-9,-8 L-8,-8 Z"); }
    for (const N of T.pj.nodes) {
      const src = N.src, op = src.getAttribute("opacity");
      if (N.kind === "g") { N.g.setAttribute("opacity", op == null ? 1 : op); if (N.clip) N.g.setAttribute("clip-path", `url(#${N.clip.cp.getAttribute("id")})`); continue; }
      if (op != null && +op <= 0.001) { N.g.setAttribute("opacity", 0); continue; }
      N.g.setAttribute("opacity", op == null ? 1 : op);
      if (N.clip) N.g.setAttribute("clip-path", `url(#${N.clip.cp.getAttribute("id")})`);
      const dNow = src.getAttribute("d") || src.getAttribute("width") || src.getAttribute("points") || src.getAttribute("r");
      if (!N.local || dNow !== N.dSeen) { N.local = pjShape(src); N.dSeen = dNow; }
      const res = pjProject(Q, N.local, matOf(src), near);
      const sw = parseFloat(src.getAttribute("stroke-width") || "0"), stroked = sw > 0 && (src.getAttribute("stroke") || "none") !== "none";
      const groups = new Map();
      for (const r of res) { const key = stroked ? Math.round(Math.log(r.s) / 0.18) : 0; if (!groups.has(key)) groups.set(key, { d: "", s: 0, n: 0 }); const G2 = groups.get(key); G2.d += r.d; G2.s += r.s; G2.n++; }
      let k = 0;
      for (const [, G2] of groups) {
        let pth = N.paths[k]; if (!pth) { pth = el("path", {}, N.g); N.paths.push(pth); }
        for (const a of PJ_ATTRS) { const v = src.getAttribute(a); if (v == null) pth.removeAttribute(a); else pth.setAttribute(a, v); }
        if (src.getAttribute("fill") == null) pth.setAttribute("fill", "#000");
        pth.setAttribute("d", G2.d); pth.setAttribute("stroke-width", stroked ? ((sw * G2.s) / G2.n).toFixed(2) : 0);
        k++;
      }
      for (; k < N.paths.length; k++) N.paths[k].setAttribute("d", "M-9,-9 Z");
    }
  }
  // free the projected nodes of a shot that left the screen (memory)
  function pjFree(T) { if (!T.pj) return; while (T.pjG.firstChild) T.pjG.removeChild(T.pjG.firstChild); for (const [, C] of T.pj.clipMap) C.cp.remove(); T.pj = null; }
  // perspective track (H2-E011, 2026-10-24): track = [[x, y, s], …] — the rail centre line on the ground at two (or more) depths
  // with the figure scale there. Screen x, y are linear in s along a straight line, so the line is lifted to 3D (camera at the
  // origin, the principal point at x 960 and the horizon at the line's vanishing point): X = (x−cx)/s, Y = (y−cy)/s, Z = F/s
  // (rig units). F (px) only sets how long the line is in metres: `trackLen` (metres from the first to the last point) solves
  // it, else `focal` (default 1700). Distances along the line are then real train lengths.
  function trackGeo(o) {
    const pts = o.track, cx = 960;
    let cy = 540;
    if (pts.length >= 2 && Math.abs(pts[0][2] - pts[1][2]) > 0.02 * pts[0][2]) cy = pts[0][1] - (pts[0][2] * (pts[1][1] - pts[0][1])) / (pts[1][2] - pts[0][2]);
    const mk = (F) => pts.map(([x, y, s]) => [(x - cx) / s, (y - cy) / s, F / s]);
    const lenOf = (Q) => { let L = 0; for (let i = 1; i < Q.length; i++) L += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]); return L; };
    let F = o.focal || 1700;
    if (o.trackLen) { const want = o.trackLen * 55.6; let a = 20, b = 1e5; for (let k = 0; k < 70; k++) { const m = (a + b) / 2; if (lenOf(mk(m)) < want) a = m; else b = m; } F = (a + b) / 2; }
    const P3 = mk(F), cum = [0];
    for (let i = 1; i < P3.length; i++) cum.push(cum[i - 1] + Math.hypot(P3[i][0] - P3[i - 1][0], P3[i][1] - P3[i - 1][1], P3[i][2] - P3[i - 1][2]));
    return { F, cx, cy, P3, cum, L: cum[cum.length - 1] || 1 };
  }
  function trackPt(G, d) { // 3D point at distance d (rig units) from the first point, extrapolated past both ends
    const P3 = G.P3, c = G.cum; let i = 0;
    while (i < P3.length - 2 && d > c[i + 1]) i++;
    const a = P3[i], b = P3[i + 1], L = c[i + 1] - c[i] || 1, u = (d - c[i]) / L;
    return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], dir: [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L] };
  }
  const trProj = (G, q) => (q[2] > G.F * 0.01 ? [G.cx + (G.F * q[0]) / q[2], G.cy + (G.F * q[1]) / q[2], G.F / q[2]] : null);
  function trackU(o, t) { let u = o.pos ?? 0; for (const m of o.moves || []) { if (t < m.at) break; if (typeof m.to !== "number") continue; const k = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2))); u = lerp(u, m.to, k); if (k < 1) break; } return u; }
  // the train on its track now: side-face points, the near end face and the front face mappings (local → stage matrices)
  function trPersp(T, o, t) {
    const G = T.geo, f = o.face || 1, dF = trackU(o, t) * G.L, last = T.cars[T.cars.length - 1];
    const dOf = (lx) => (f > 0 ? dF - lx : dF + lx);
    // the side facing the camera is judged at the train point FARTHEST in front of the camera: the middle of the train can be
    // behind the camera (a train entering past the lens), where x/z changes sign and flipped the side every few frames — the
    // whole train jumped sideways ~1.5 m (owner 2026-10-24, H2-E011 viaduct)
    const mid = [0, last.xb / 2, last.xb].map((lx) => trackPt(G, dOf(lx))).reduce((a, b) => (b.p[2] > a.p[2] ? b : a));
    const nrm = (dir) => { const l = Math.hypot(dir[0], dir[2]) || 1; return [dir[2] / l, 0, -dir[0] / l]; };
    let n0 = nrm(mid.dir), sg = -mid.p[0] * n0[0] - mid.p[2] * n0[2] > 0 ? 1 : -1;
    if (o.side === "left" || o.side === "right") { const q = mid.p, xa = (q[0] + n0[0] * 75) / (q[2] + n0[2] * 75), xb = (q[0] - n0[0] * 75) / (q[2] - n0[2] * 75); sg = (o.side === "left") === xa < xb ? 1 : -1; }
    const at3 = (d, lat, h) => { const { p, dir } = trackPt(G, d), n = nrm(dir); return [p[0] + n[0] * sg * lat, p[1] + h, p[2] + n[2] * sg * lat]; };
    const pt = (lx, h, lat) => trProj(G, at3(dOf(lx), lat ?? 75, h));
    // inset (track units, signed toward the body): a sloped nose leans back — the face's top sits `inset` behind its foot, so the
    // head-on face lies on the slope instead of standing as a full-height block at the tip (owner 2026-10-24, H2-E011 review)
    const faceAt = (d, inset) => { // local face coords (x −75…75, y up) → stage; +x to the right on screen
      const L0 = trProj(G, at3(d, -75, 0)), R0 = trProj(G, at3(d, 75, 0)), T0 = trProj(G, at3(d + (inset || 0), 0, -210));
      if (!L0 || !R0 || !T0) return null;
      const [l, r] = L0[0] <= R0[0] ? [L0, R0] : [R0, L0], c = trProj(G, at3(d, 0, 0));
      return { m: affine([[-75, 0], [75, 0], [0, -210]], [l, r, T0]), base: c, s: c[2] };
    };
    const nearD = f > 0 ? dF : dF + last.xb, ins = (type) => TR_INSET[type] || 0;
    // the body runs toward +d from the near end; from the front end it runs toward +d when arriving (f > 0), −d when leaving
    const nearIns = ins(f > 0 ? T.cars[0].nf : last.nr), frontIns = ins(T.cars[0].nf) * (f > 0 ? 1 : -1);
    const p3 = (lx, h, lat) => at3(dOf(lx), lat ?? 75, h);
    return { G, f, dF, dOf, pt, p3, faceAt, nearD, near: faceAt(nearD, nearIns), frontFace: faceAt(dF, frontIns), sg };
  }
  // where the train is now (stage): x, y (rail), s — moves may carry `s` (a front view growing as it comes at the camera)
  function trainAt(o, t, S) {
    let x = o.x, y = o.y, s = o.s ?? null;
    for (const m of o.moves || []) {
      if (t < m.at) break;
      const u = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2)));
      if (m.s != null) { const s0 = s ?? scaleAt(S.plate, y); s = lerp(s0, m.s, u); }
      x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u);
      if (u < 1) break;
    }
    return [x, y, s ?? scaleAt(S.plate, y)];
  }
  function drawTrain(T, o, t, on, S) {
    const run = inRanges(trRanges(o.run), t), vib = run ? Math.sin(t * 62) * 0.7 + Math.sin(t * 23) * 0.4 : 0;
    let tr, glow = 1, bloomK = 1, faceIsFront = T.front;
    if (T.persp && !on) { if (T.slices.length) T.freePool(T.slices); if (T.slices2.length) T.freePool(T.slices2); if (T.pj) pjFree(T); }
    if (T.persp) { // perspective: slices of the side drawing on the receding side face, the near end face, the glare at the front
      const Q = trPersp(T, o, t);
      faceIsFront = Q.f > 0;
      T.g.setAttribute("transform", "");
      const slicePass = (POOL, off, tag, parent) => { if (!on) return; const last = T.cars[T.cars.length - 1], lxN = Q.f > 0 ? 6 : last.xb - 6, lxF = Q.f > 0 ? last.xb - 6 : 6, dirL = Math.sign(lxF - lxN);
        let lx = lxN, k = 0, guard = 0;
        // slices are spent only on the part of the train that is on screen: a stretch behind the camera, too close to it or
        // fully off frame is skipped without using a slice (else the pool ran out near the camera and the last slice
        // smeared the whole far train into one wedge — owner 2026-10-24, H2-E011 viaduct)
        const offScreen = (q) => q.every((r2) => r2.every((v) => v && v[0] < -260)) || q.every((r2) => r2.every((v) => v && v[0] > 2180)) || q.every((r2) => r2.every((v) => v && v[1] > 1340));
        while (k < T.poolMax && (lx - lxF) * dirL < 0 && guard++ < 4000) {
          // slice edges sit on a FIXED grid in the train's own units (every STEP units along the train), so they travel with the
          // train: an edge recomputed from the moving near end slid across the nose every few frames and the affine error made
          // the train jump and warp (owner 2026-10-24: "flickering, distorting, jerky" on the viaduct)
          // the step shrinks near the camera (a power of two, so every grid is a refinement of the coarser one and stays fixed
          // on the train): about 22 screen px per slice, never coarser than `sliceStep`
          const sLoc = Math.max(0.01, trackPt(Q.G, Q.dOf(lx)).p[2] > 0 ? Q.G.F / trackPt(Q.G, Q.dOf(lx)).p[2] : 1);
          const STEP = clamp(2 ** Math.floor(Math.log2(26 / sLoc)), 4, o.sliceStep || 256); // 13–26 screen px per slice, near and far
          const offS = off % STEP;
          let nx = dirL > 0 ? (Math.floor((lx - offS) / STEP + 1e-9) + 1) * STEP + offS : (Math.ceil((lx - offS) / STEP - 1e-9) - 1) * STEP + offS;
          if ((nx - lxF) * dirL > 0) nx = lxF;
          const l0 = Math.min(lx, nx), l1 = Math.max(lx, nx);
          // two height bands (rail → waist, waist → roof), each two triangles: exact at the rail, the waist and the roof line.
          // The lower triangle's clip covers its whole band rectangle and the upper one is drawn over it, so the antialiased
          // diagonal never shows the plate through (thin "/" hairlines across the body with small slices)
          const ys = [0, -105, -210], q = ys.map((yy) => [Q.pt(l0, yy), Q.pt(l1, yy)]);
          if (q.some((r2) => !r2[0] || !r2[1] || r2[0][2] > 6 || r2[1][2] > 6) || offScreen(q)) { lx = nx; continue; }
          const L = POOL[k] || T.mkSlice(POOL, tag, parent); k++;
          // each band = two exact triangles meeting on the diagonal, overlapping their neighbours by ~1.5 screen px only (a wide
          // overlap shows the neighbour's slightly different affine as saw teeth along the roof and waist lines near the camera)
          const ppu = Math.max(0.05, Math.hypot(q[0][1][0] - q[0][0][0], q[0][1][1] - q[0][0][1]) / Math.max(1, l1 - l0)), ov = clamp(1.5 / ppu, 0.6, 3);
          const x0 = f1(l0 - ov), x1 = f1(l1 + ov);
          for (let bnd = 0; bnd < 2; bnd++) {
            const yb = ys[bnd], yt = ys[bnd + 1], A = L.tri[bnd * 2], B = L.tri[bnd * 2 + 1], lo = bnd === 0 ? 100 : yb + ov, hi = bnd === 1 ? -480 : yt - ov;
            A.r.setAttribute("points", `${x0},${f1(yb + ov)} ${x1},${f1(yt + ov)} ${x1},${f1(lo)} ${x0},${f1(lo)}`); // below the diagonal
            B.r.setAttribute("points", `${x0},${f1(hi)} ${x1},${f1(hi)} ${x1},${f1(yt - ov)} ${x0},${f1(yb - ov)}`); // above it
            A.u.setAttribute("transform", affine([[l0, yb], [l1, yb], [l1, yt]], [q[bnd][0], q[bnd][1], q[bnd + 1][1]]));
            B.u.setAttribute("transform", affine([[l0, yb], [l1, yt], [l0, yt]], [q[bnd][0], q[bnd + 1][1], q[bnd + 1][0]]));
            A.u.setAttribute("opacity", 1); B.u.setAttribute("opacity", 1);
          }
          lx = nx;
        }
        if ((lx - lxF) * dirL < 0 && k >= T.poolMax && !T._warnedSlices) { T._warnedSlices = true; console.warn("[train] slice pool exhausted: raise `slices`", o.id, "at lx", Math.round(lx), "of", Math.round(lxF), "s", (Q.G.F / Math.max(1, trackPt(Q.G, Q.dOf(lx)).p[2])).toFixed(2)); }
        for (; k < POOL.length; k++) POOL[k].tri.forEach((q) => q.u.setAttribute("opacity", 0));
      };
      const hidePool = (POOL) => POOL.forEach((x) => x.tri.forEach((q) => q.u.setAttribute("opacity", 0)));
      if (o.slicesMode) { // the old clipped-slice renderer (kept for comparison only)
        if (o.debugPass === 2) hidePool(T.slices); else slicePass(T.slices, 0, "a", T.slicesG);
        if (T.slices2G) { if (o.debugPass === 1) hidePool(T.slices2); else slicePass(T.slices2, (o.sliceStep || 40) / 2, "b", T.slices2G); }
      } else if (on) { if (!T.pj) pjBuild(T, T.pjDefs, T.uid); T.pjQ = Q; } // projected at the END of drawTrain (after lights / doors / dead update)
      const roofUp = trackPt(Q.G, Q.dF).p[1] - 213 > 0; // camera above the roof: its top shows (a signal box, a footbridge)
      if (roofUp) {
        let d = "", sw = 0;
        // the roof of each car sampled along its length (a single quad smears when one end is near the camera): only the part
        // in front of the near limit is drawn
        for (const c of T.cars) {
          const ra = c.xa - (TR_ROOF_INSET[c.nf] || 0), rb = c.xb + (TR_ROOF_INSET[c.nr] || 0), n = 12, e1 = [], e2 = [];
          for (let i = 0; i <= n; i++) { const lx = ra + ((rb - ra) * i) / n, a = Q.pt(lx, -207, 70), b = Q.pt(lx, -207, -70); if (!a || !b || a[2] > 3.2 || b[2] > 3.2) continue; e1.push(a); e2.push(b); }
          if (e1.length < 2) continue; d += polyD([...e1, ...e2.reverse()]); sw = Math.max(sw, e1[0][2]);
        }
        T.roofP.setAttribute("d", d); T.roofP.setAttribute("stroke-width", Math.max(1, 2.4 * sw).toFixed(2)); T.roofP.setAttribute("opacity", 1);
      } else T.roofP.setAttribute("opacity", 0);
      if (Q.near) { T.faceG.setAttribute("transform", Q.near.m); T.faceG.setAttribute("opacity", 1); } else T.faceG.setAttribute("opacity", 0);
      tr = Q.frontFace ? Q.frontFace.m : "scale(0)";
      if (!faceIsFront) { glow = 0.35; bloomK = 0; }
      o._z = o.z ?? (Q.near ? Q.near.base[1] : 0);
    } else {
      const [x, y, s] = trainAt(o, t, S), f = T.front ? 1 : o.face || 1;
      o._z = o.z ?? y;
      tr = `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(f * s).toFixed(4)},${s.toFixed(4)})`;
      T.g.setAttribute("transform", tr);
    }
    T.back.setAttribute("transform", tr); T.bloomG.setAttribute("transform", tr);
    T.body.setAttribute("transform", `translate(0,${vib.toFixed(2)})`);
    const vis = on ? 1 : 0;
    T.g.setAttribute("opacity", vis); T.back.setAttribute("opacity", vis); T.bloomG.setAttribute("opacity", vis);
    // headlight: full glare (head) or dipped (dim)
    const gl = clamp(o.glare ?? 1, 0, 1.5), hk = trRamp(o.head, t, 0.12, 0.25) * (1 + 0.025 * Math.sin(t * 23)), dk = trRamp(o.dim, t, 0.1, 0.2);
    const lampK = Math.max(hk, dk * 0.8), lampOn = (L, yes) => L.e.setAttribute("fill", yes && lampK > 0.05 ? "#fffef6" : "#cfd3d6");
    T.lamps.forEach((L) => lampOn(L, true)); T.faceLamps.forEach((L) => lampOn(L, faceIsFront));
    T.halo.setAttribute("opacity", (glow * (clamp(hk * Math.min(1, gl), 0, 1) + dk * 0.12)).toFixed(3));
    T.halo.setAttribute("r", (T.haloR * (hk > 0.01 ? 1 : 0.25)).toFixed(1));
    if (T.beam) { T.beam.setAttribute("opacity", Math.max(hk * Math.min(1, gl), dk * 0.3).toFixed(3)); T.pool.setAttribute("opacity", (hk * 0.9 + dk * 0.2).toFixed(3)); }
    T.bloom.setAttribute("opacity", (bloomK * Math.max(hk * Math.min(1, 0.4 + gl * 0.6), dk * 0.35)).toFixed(3));
    // the glare also lights the plate pieces used as occluders (they are redrawn over the back layer)
    if (!T.fgDone && S.fg) { T.fgDone = true; S.fg.forEach((F) => { const g = el("g", {}, F.g), c = el("circle", { cx: T.hc[0], cy: T.hc[1], r: T.haloR, fill: T.haloFill, opacity: 0 }, g); T.fgHalos.push({ g, c }); }); }
    T.fgHalos.forEach((H2) => { H2.g.setAttribute("transform", tr); H2.c.setAttribute("opacity", on ? T.halo.getAttribute("opacity") : 0); H2.c.setAttribute("r", T.halo.getAttribute("r")); });
    // tail / marker lamps (side: red lamps at the back end; the end face: markers white with the headlights, red as tail lamps)
    const tk = inRanges(trRanges(o.tail), t);
    T.tails.forEach((L) => { L.e.setAttribute("fill", tk ? "#ff4a3a" : "#7a1f1a"); L.halo.setAttribute("opacity", tk ? 0.5 : 0); });
    T.faceTails.forEach((L) => { L.e.setAttribute("fill", tk ? "#ff4a3a" : faceIsFront && lampK > 0.05 ? "#fff6d8" : "#cfd3d6"); L.halo.setAttribute("opacity", tk ? 0.5 : 0); });
    const cabLit = inRanges(trRanges(o.cab_lights), t);
    T.glassEls.forEach((g) => g.setAttribute("fill", cabLit ? "#ffd98a" : "#2a3540"));
    if (T.front) return;
    // carriage lights + the dead behind the glass
    const lit = trRamp(o.lights, t, 0.15, 0.15), deadOn = o.dead === true || inRanges(o.dead, t);
    const seen = o.seen ?? lerp(0.16, 0.55, clamp(hk * gl, 0, 1));
    if (T.inside) T.inside.setAttribute("fill", lit > 0.5 ? "#ffd36e" : "#0d1317");
    if (T.dead) T.dead.setAttribute("opacity", deadOn ? 1 : 0);
    if (T.glint) T.glint.setAttribute("fill-opacity", lit > 0.5 ? 0.04 : 0.09);
    if (T.sheen) {
      if (lit > 0.5) { T.sheen.setAttribute("fill", "#fff4d0"); T.sheen.setAttribute("fill-opacity", 0.12); }
      else { T.sheen.setAttribute("fill", deadOn ? "#0b1116" : "#1a2530"); T.sheen.setAttribute("fill-opacity", (deadOn ? 1 - seen : 0.55).toFixed(3)); }
    }
    if (T.spill) T.spill.setAttribute("opacity", (lit * 0.9).toFixed(3));
    // doors
    T.doors.forEach((Dd) => {
      const v = clamp(keyAt(Dd.D.open, t, 0), 0, 1), c0 = Dd.D.cx, w = TR_DOOR * v;
      Dd.gapR.setAttribute("x", f1(c0 - w)); Dd.gapR.setAttribute("width", f1(2 * w));
      Dd.L.g.setAttribute("transform", `translate(${f1(-(TR_DOOR + 2) * v)},0)`); Dd.Rt.g.setAttribute("transform", `translate(${f1((TR_DOOR + 2) * v)},0)`);
      Dd.inside.setAttribute("fill", lit > 0.5 ? "#f2cf7c" : "#0c1013");
      if (Dd.deadG) Dd.deadG.setAttribute("opacity", deadOn ? 1 : 0);
      const ds = lit > 0.5 ? 1 : o.seen != null ? Math.max(o.seen, 0.3) : lerp(0.5, 0.88, clamp(hk * gl, 0, 1));
      Dd.shade.setAttribute("opacity", (1 - ds).toFixed(3));
      [Dd.L, Dd.Rt].forEach((Lf) => { Lf.wv.setAttribute("fill", lit > 0.5 ? "#ffd36e" : "#1a2530"); });
    });
    // roof exhaust while the engine runs (drifts back, away from the direction of travel)
    T.puffs.forEach((p) => { const age = (t * 0.9 + p.k / 3) % 1; p.e.setAttribute("cx", f1(p.x - age * 70)); p.e.setAttribute("cy", f1(-226 - age * 90)); p.e.setAttribute("r", f1(8 + age * 26)); p.e.setAttribute("opacity", run ? (0.55 * (1 - age)).toFixed(3) : 0); });
    if (T.e16tick) T.e16tick(t, on, S); // H2-E016 v04: wheels / rods / brake wheels / derail / tops
    if (T.pjQ) { pjDraw(T, T.pjQ); T.pjQ = null; }
  }
  // rider seat on a train (stage px): side "cab" / "rear_cab" / "door"; front "cab" / "cab2"
  function trainSeat(T, o, seat, t, S) {
    if (T.K.e16 && T.K.e16.seat) return T.K.e16.seat(T, o, seat, t, S); // H2-E016 v04: the shunter's own seats
    if (T.persp) { // perspective: cab behind the near end's windscreen (arriving), door = the first open door on the side face
      const Q = trPersp(T, o, t), z = o.z ?? (Q.near ? Q.near.base[1] : 0);
      if (seat === "door") { const D = T.doorList[0], c0 = T.cars[0], cx = D ? D.cx : c0.doors[0] != null ? c0.doors[0] : c0.xa - 300, p = Q.pt(cx, TR_FLOOR, 75) || [0, 0, 1]; return { x: p[0], y: p[1], s: p[2], face: Q.f, z: z + 1, pose: "stand" }; }
      const E = Q.near || Q.frontFace, m = E ? /matrix\(([^)]+)\)/.exec(E.m)[1].split(" ").map(Number) : [1, 0, 0, 1, 0, 0], lx = seat === "cab2" ? 30 : -30, ly = -104;
      return { x: m[0] * lx + m[2] * ly + m[4], y: m[1] * lx + m[3] * ly + m[5], s: E ? E.s : 1, face: 1, z: z - 1, pose: "stand_front" };
    }
    const [x, y, s] = trainAt(o, t, S), f = T.front ? 1 : o.face || 1, z = o.z ?? y;
    if (T.front) { const dx = seat === "cab2" ? 30 : -30; return { x: x + dx * s, y: y - 104 * s, s, face: 1, z: z - 1, pose: "stand_front" }; }
    const K = T.K, c0 = T.cars[0], cl = T.cars[T.cars.length - 1];
    if (seat === "door") {
      const D = T.doorList[0], cx = D ? D.cx : c0.doors[0] != null ? c0.doors[0] : c0.xa - 300;
      return { x: x + f * cx * s, y: y + TR_FLOOR * s, s, face: f, z: z + 1, pose: "stand" };
    }
    const rear = seat === "rear_cab", type = rear ? cl.nr : c0.nf, C = TR_CAB[type] || TR_CAB.flat;
    const wx = C.win.reduce((a, p) => a + p[0], 0) / C.win.length, lift = type === "slope" ? -78 : -56;
    const lx = rear ? cl.xb - wx : c0.xa + wx;
    return { x: x + f * lx * s, y: y + lift * s, s, face: rear ? -f : f, z: z - 1, pose: "stand" };
  }
  // ---------------------------------------------------------------- H2-E016 v04 (2026-11-02, lawyer — the railway in Act 2)
  // Train kinds "shunter" (a green class-08-style diesel shunting engine, `plough: true` = a steel snowplough on the front) and
  // "stone_wagons" (a rake of open four-wheeled mineral wagons heaped with crushed stone: brake wheels wound off one by one, a
  // runaway, a derail), drawn by their own makers through the TRAIN[kind].e16 hooks (make / tick / seat) so side view, front view,
  // perspective `track`, moves, head, run, tail and riders all go through the normal train object. Plus OBJ trolley (the
  // platelayers' hand-pumped rail trolley, two riders pumping the see-saw handle).
  //   shunter: ≈ 9 m = 515 units over the buffers (x = 0 the front buffers; the plough reaches 46 further), long bonnet in front
  //   (top 152), cab at the rear (roof 224), six 1.15 m wheels with coupling rods. Riders (seat): side "cab" (behind the cab side
  //   window), "door" (standing in the cab doorway, drawn in front — with `cabDoor` open; pose "lean_cab" leans out of it),
  //   front view / perspective "cab" | "cab2" (behind the cab front windows, over the bonnet). Fields: color, roof, plough,
  //   chevrons (default true: yellow/black buffer beams), cabDoor: true | [[t, 0..1]], plus every train field.
  //   stone_wagons: wagons 6.5 m = 370 over the buffers (body 330, sides 142 high + the stone heap ≈ 172), cars 30 (1–40), no
  //   locomotive. brakes: [[t, n], …] = how many brake wheels are wound OFF by t (linear between keys; wagon k's wheel spins
  //   0.6 s while it comes off, its brake blocks pull off the wheels); brakeFrom: "front" (default: wagon 1 = the front) | "rear".
  //   derail: { at, dur? (2.4), n? (5 front wagons) } = the front wagons pitch, drop off the rail and slide apart, stone spills,
  //   dust rolls up (end the rake's moves near `at` with ease "out"). seed, color (one colour for every wagon).
  const SHU = { L: 515, wx: [-170, -270, -370], wr: 33, crank: 13, bonX: -38, cabX: [-330, -486], top: -152, wall: -212, foot: -72, door: [-422, -470] };
  const WAG = { L: 330, buf: 20, pitch: 370, wr: 27, axle: 82, side: -142 };
  const e16Mat = (deg, cx, cy, dx, dy, sy) => { // rotate `deg` about (cx, cy) after squashing y by sy about it, then move (dx, dy) — as a matrix() (the perspective projector reads translate / matrix / scale only)
    const r = deg * D2R, c = Math.cos(r), s = Math.sin(r), k = sy ?? 1, a = c, b = s, cc = -s * k, d = c * k;
    return `matrix(${a.toFixed(5)} ${b.toFixed(5)} ${cc.toFixed(5)} ${d.toFixed(5)} ${(cx + (dx || 0) - a * cx - cc * cy).toFixed(2)} ${(cy + (dy || 0) - b * cx - d * cy).toFixed(2)})`;
  };
  // the forward distance (rig units) the train has run since t = 0: wheel spin, rods
  function e16Travel(T, o, t, S) {
    if (T.persp) return -(o.face || 1) * (trackU(o, t) - trackU(o, 0)) * T.geo.L;
    const [x, , s] = trainAt(o, t, S), [x0] = trainAt(o, 0, S);
    return ((o.face || 1) * (x - x0)) / (s || 1);
  }
  // perspective set-up for the H2-E016 kinds (as makeTrain's `track` branch, projector only)
  function e16Persp(T, o, C, nearFace) {
    T.persp = true; T.geo = trackGeo(o);
    T.body.setAttribute("id", T.uid + "sd");
    el("defs", {}, T.g).appendChild(T.body);
    T.e16Tops = el("g", {}, T.g);
    T.roofP = el("path", { fill: "none", opacity: 0 }, T.g); // the generic box roof stays invisible: e16Tops draws the real tops
    T.poolMax = 0; T.mkSlice = () => null; T.freePool = (pool) => { pool.length = 0; };
    T.e16Far = el("g", {}, T.g); // a face standing behind the near one (the shunter's cab front over the bonnet)
    T.pjG = el("g", {}, T.g); T.pjDefs = C.defs; T.pjFree = () => pjFree(T);
    T.slicesG = el("g", {}, T.g); T.slices2G = null; T.slices = []; T.slices2 = [];
    T.faceG = el("g", {}, T.g); nearFace(T.faceG);
  }
  // tops seen from above in perspective: [{ a, b (local x range), h (height, units), w (half width), fill, skip? }]
  function e16DrawTops(T, o, t, Q, tops) {
    if (!T.e16TopP) T.e16TopP = tops.map((q) => el("path", { fill: q.fill, stroke: INK, "stroke-linejoin": "round" }, T.e16Tops));
    const y0 = trackPt(Q.G, Q.dF).p[1];
    tops.forEach((q, i) => {
      const P = T.e16TopP[i];
      if (q.skip || !(y0 - q.h > 0)) { P.setAttribute("opacity", 0); return; }
      const e1 = [], e2 = []; let sw = 0;
      for (let k = 0; k <= 8; k++) { const lx = q.a + ((q.b - q.a) * k) / 8, a = Q.pt(lx, -q.h, q.w), b = Q.pt(lx, -q.h, -q.w); if (!a || !b || a[2] > 3.2 || b[2] > 3.2) continue; e1.push(a); e2.push(b); sw = Math.max(sw, a[2]); }
      if (e1.length < 2) { P.setAttribute("opacity", 0); return; }
      P.setAttribute("d", polyD([...e1, ...e2.reverse()])); P.setAttribute("stroke-width", Math.max(0.8, 2.2 * sw).toFixed(2)); P.setAttribute("opacity", 1);
    });
  }
  const e16Q = (G) => (d, fill, w, extra, par) => el("path", { d, fill, stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 3, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par || G);
  // a two-tone rail line (ink under a lighter core): handrails, posts
  const e16Rail = (Q, d, w, c) => { Q(d, "none", 0, { stroke: INK, "stroke-width": w + 2.4 }); Q(d, "none", 0, { stroke: c, "stroke-width": w }); };
  // buffer beam with yellow/black chevrons (face coords), buffers, coupling hook, hoses
  function e16Beam(T, Q, G, y0, y1, chevrons, tag) {
    Q(`M-80,${y1} L80,${y1} L80,${y0} L-80,${y0} Z`, chevrons ? "#e3b52a" : "#b8322a", 2.4);
    if (chevrons) {
      const cp = el("clipPath", { id: T.uid + "cv" + tag }, el("defs", {}, G)); el("path", { d: `M-80,${y1} L80,${y1} L80,${y0} L-80,${y0} Z` }, cp);
      let d = ""; const h = y1 - y0;
      for (let k = 0; k < 8; k++) { const c = k * 24 - 4; d += polyD([[c, y0], [c + 11, y0], [c + 11 + h * 0.5, y1], [c + h * 0.5, y1]]) + polyD([[-c, y0], [-c - 11, y0], [-c - 11 - h * 0.5, y1], [-c - h * 0.5, y1]]); }
      Q(d, "#18191b", 0, { "clip-path": `url(#${T.uid}cv${tag})` });
      Q(`M-80,${y1} L80,${y1} L80,${y0} L-80,${y0} Z`, "none", 2.4);
    }
    const by = (y0 + y1) / 2;
    for (const bx of [-56, 56]) { Q(rrect(bx - 7, by - 7, bx + 7, by + 7, 2), "#3b3f44", 1.8); Q(circ(bx, by, 12), "#5b6166", 2.2); Q(circ(bx, by, 5), "#8a9196", 1.2); }
    Q(`M-8,${by - 6} L8,${by - 6} L8,${by + 4} L3,${by + 11} L-3,${by + 11} L-8,${by + 4} Z`, "#2b2f33", 2);
    Q(`M-26,${y0} Q-30,${y0 + 12} -22,${y0 + 18} M26,${y0} Q30,${y0 + 12} 22,${y0 + 18}`, "none", 0, { stroke: "#b8322a", "stroke-width": 3.2 });
  }
  // ---- the shunter's faces (face coords: x −75…75 across, y up from the rail top 0). mode: "front" (front view: cab + bonnet),
  // "bonnet" (perspective near face — the cab front is drawn apart, 330 back), "cab" (that cab front), "rear" (the cab's back end)
  function e16ShFace(T, o, G, mode) {
    const col = o.color || "#2f6b3a", Q = e16Q(G), cab = mode !== "bonnet", low = mode !== "cab", chev = o.chevrons !== false;
    if (mode === "front") el("ellipse", { cx: 0, cy: 1, rx: 92, ry: 6, fill: "#000", opacity: 0.25 }, G);
    if (cab) {
      const wins = mode === "rear" ? "M-62,-202 L-16,-202 L-16,-160 L-62,-160 Z M16,-202 L62,-202 L62,-160 L16,-160 Z " : "M-66,-204 L-14,-204 L-14,-164 L-66,-164 Z M14,-204 L66,-204 L66,-164 L14,-164 Z ";
      const wb = mode === "cab" ? -150 : -84, wall = `M-75,${wb} L-75,-206 Q-74,-213 -66,-214 L66,-214 Q74,-213 75,-206 L75,${wb} Z `;
      Q(wall + wins, col, 3.2).setAttribute("fill-rule", "evenodd");
      Q("M-75,-150 L75,-150", "none", 0, { stroke: shadeHex(col, 0.62), "stroke-width": 2 }); // waist seam
      Q("M-81,-210 Q-79,-224 -62,-226 L62,-226 Q79,-224 81,-210 Z", o.roof || "#3a3f44", 2.4); // roof overhang
      Q("M-70,-217 L70,-217", "none", 0, { stroke: "#5b6166", "stroke-width": 2 }); // rain strip
      Q(wins, "none", 0, { stroke: "#15191c", "stroke-width": 5 });
      T.glassEls.push(Q(wins, "#2a3540", 2.2, { "fill-opacity": o.glass ?? 0.45 }));
      Q(wins, "none", 2.2);
      Q("M-58,-202 L-38,-186 M22,-202 L42,-186", "none", 0, { stroke: "#ffffff", "stroke-opacity": 0.25, "stroke-width": 4 });
      Q("M-40,-164 L-58,-186 M40,-164 L22,-186", "none", 0, { stroke: "#15191c", "stroke-width": 2.4 }); // wipers
      if (mode === "rear") { e16Rail(Q, "M-70,-96 L-70,-150 M70,-96 L70,-150", 2.4, "#d9dcdf"); Q(rrect(-30, -140, 30, -100, 3), shadeHex(col, 0.85), 2); Q("M-30,-120 L30,-120", "none", 0, { stroke: shadeHex(col, 0.6), "stroke-width": 1.6 }); }
    }
    if (low) {
      if (mode === "front") { Q("M-50,-66 L-50,0 L-38,0 L-38,-66 Z M38,-66 L38,0 L50,0 L50,-66 Z", "#1c1e20", 2.2); Q("M-38,-44 L38,-44 L38,-36 L-38,-36 Z", "#2b2f33", 1.6); } // wheels edge-on (flat front view only: in perspective the first axle is 170 back)
      else Q("M-46,-50 L46,-50 L40,-30 L-40,-30 Z", "#16191b", 0, { opacity: 0.7 }); // the dark underframe behind the beam
      Q("M-78,-80 L78,-80 L78,-88 L-78,-88 Z", "#23272b", 2.4); // footplate edge
      e16Beam(T, Q, G, -50, -80, chev, mode);
    }
    if (mode === "front" || mode === "bonnet") {
      Q("M-62,-88 L-62,-141 Q-62,-153 -50,-153 L50,-153 Q62,-153 62,-141 L62,-88 Z", col, 3.2); // bonnet front
      Q("M-58,-148 L-58,-94", "none", 0, { stroke: "#ffffff", "stroke-opacity": 0.2, "stroke-width": 4 });
      Q(rrect(-44, -134, 44, -94, 3), "#1f2427", 2.2); // radiator grille
      let sl = ""; for (let y = -129; y <= -99; y += 5) sl += `M-40,${y} L40,${y} `;
      Q(sl, "none", 0, { stroke: "#4f565c", "stroke-width": 2.2 }); Q("M0,-134 L0,-94", "none", 0, { stroke: "#15191c", "stroke-width": 2.4 });
      Q("M-6,-153 L-5,-172 L5,-172 L6,-153 Z", "#2b2f33", 2); Q("M-8,-175 L8,-175 L8,-171 L-8,-171 Z", "#1d2024", 1.6); // exhaust stack
      e16Rail(Q, "M-68,-92 L-68,-148 M68,-92 L68,-148", 2.4, "#d9dcdf"); // grab rails on the walkway corners
      Q(circ(0, -144, 7.5), "#1d2024", 2.2);
      T.faceLamps.push({ ring: Q(circ(0, -144, 6), "#c9cdd1", 2), e: Q(circ(0, -144, 4.4), "#cfd3d6", 1.4) });
    }
    if (low) for (const [mx, my] of mode === "rear" ? [[-52, -100], [52, -100], [0, -94]] : [[-52, -100], [52, -100]]) {
      Q(circ(mx, my, 6), "#3b3f44", 2);
      if (mode === "rear" && mx === 0) { T.faceLamps.push({ ring: Q(circ(mx, my, 5), "#c9cdd1", 1.6), e: Q(circ(mx, my, 3.6), "#cfd3d6", 1.2) }); continue; }
      T.faceTails.push({ e: Q(circ(mx, my, 4.2), "#cfd3d6", 1.2), halo: el("circle", { cx: mx, cy: my, r: 26, fill: "#ff3b2f", opacity: 0 }, G), x: mx, y: my });
    }
    if (o.plough && (mode === "front" || mode === "bonnet")) { // the snowplough head-on: a V wedge, the ridge toward you
      Q("M-90,-12 L0,2 L0,-100 L-84,-86 Z", "#a4abb1", 2.8); Q("M0,2 L90,-12 L84,-86 L0,-100 Z", "#5f676e", 2.8); // lit / shaded halves
      Q("M-90,-12 L0,2 L90,-12 L90,-21 L0,-7 L-90,-21 Z", "#2f3337", 2); // cutting edge
      Q("M-84,-86 L0,-100 L84,-86 L85,-79 L0,-92 L-85,-79 Z", "#40454a", 2); // the rolled top lip
      for (const [y, c] of [[-34, "#7f878d"], [-60, "#7f878d"]]) { const d = `M-87,${y - 8} L0,${y + 6} L87,${y - 8}`; Q(d, "none", 0, { stroke: INK, "stroke-width": 4.6 }); Q(d, "none", 0, { stroke: c, "stroke-width": 2.2 }); }
      Q("M0,2 L0,-100", "none", 0, { stroke: INK, "stroke-width": 3.4 }); Q("M-4,-6 L-4,-90", "none", 0, { stroke: "#ffffff", "stroke-opacity": 0.4, "stroke-width": 2.6 });
      Q("M-80,-20 L-70,-76 M-60,-17 L-52,-79", "none", 0, { stroke: "#ffffff", "stroke-opacity": 0.14, "stroke-width": 5 }); // a cold sheen on the lit half
      let rv = ""; for (let y = -16; y > -90; y -= 12) rv += circ(-8, y, 1.8) + circ(8, y, 1.8);
      for (const x of [-66, -36, 36, 66]) rv += circ(x, -42 + Math.abs(x) * 0.16 + 6, 1.8) + circ(x, -68 + Math.abs(x) * 0.16 + 6, 1.8);
      Q(rv, "#d4d8db", 0.8);
    }
  }
  // ---- the shunter's side drawing (local: x = 0 the front buffers, to −515; y = 0 the rail top)
  function e16ShSide(T, o, C) {
    const col = o.color || "#2f6b3a", dk = shadeHex(col, 0.6), P = C.P, B = T.body, side = !o.track;
    el("rect", { x: -515, y: -3, width: 515, height: 7, fill: "#000", opacity: 0.25 }, B);
    if (side) { // the cab interior behind the window and doorway (back layer: behind a rider in the cab, over the plate)
      P("M-338,-200 L-478,-200 L-478,-78 L-338,-78 Z", "#20272d", 0, T.back);
      P("M-352,-190 L-384,-190 L-384,-160 L-352,-160 Z", "#2c353d", 0, T.back); // the far side window
    }
    P("M-36,-72 L-482,-72 L-482,-42 L-36,-42 Z", "#262a2e", 2.4); // frames
    let holes = ""; for (const x of [-120, -220, -320, -420]) holes += rrect(x - 14, -64, x + 14, -50, 6);
    P(holes, "#15181b", 1.4);
    T.e16Wheels = [];
    for (const wx of SHU.wx) { // wheels: tyre, spoked centre, counterweight + crank boss (turn), hub
      P(circ(wx, -SHU.wr, SHU.wr), "#1c1e20", 2.6); P(circ(wx, -SHU.wr, SHU.wr - 4), "none", 0, null, { stroke: "#5b6166", "stroke-width": 2 });
      const g = el("g", {}, B); let sp = "";
      for (let k = 0; k < 12; k++) { const a = (k * 30 + 15) * D2R; sp += `M${f1(7 * Math.cos(a))},${f1(7 * Math.sin(a))} L${f1(26 * Math.cos(a))},${f1(26 * Math.sin(a))} `; }
      P(circ(0, 0, 27), "#30353a", 1.2, g); P(sp, "none", 0, g, { stroke: "#596067", "stroke-width": 2.6 });
      P("M-24,-12 A26,26 0 0,0 -24,12 L-14,8 A16,16 0 0,1 -14,-8 Z", "#23272b", 1.6, g); // counterweight (opposite the crank)
      P(circ(SHU.crank, 0, 6), "#6b7278", 1.6, g); P(circ(0, 0, 6.5), "#9aa1a7", 1.6, g);
      T.e16Wheels.push({ g, x: wx, y: -SHU.wr, r: SHU.wr });
    }
    T.e16Rod = el("g", {}, B); // the coupling rod over the crank pins (moves round with them)
    { const x0 = SHU.wx[2], x1 = SHU.wx[0], y = -SHU.wr; P(rrect(x0 - 6, y - 4.5, x1 + 6, y + 4.5, 4), "#a3aab0", 2, T.e16Rod); for (const x of SHU.wx) { P(circ(x, y, 6.5), "#8a9196", 1.8, T.e16Rod); P(circ(x, y, 2.4), "#3b3f44", 0, T.e16Rod); } }
    P("M-30,-72 L-490,-72 L-490,-84 L-30,-84 Z", "#23272b", 2.4); // footplate / valance
    P("M-34,-82 L-486,-82", "none", 0, null, { stroke: "#5b6166", "stroke-width": 1.6 });
    // steps under the cab door and at the front
    e16Rail((d, f, w, extra) => P(d, f, w, null, extra), "M-428,-72 L-428,-30 M-464,-72 L-464,-30 M-44,-72 L-44,-46 M-64,-72 L-64,-46", 1.8, "#3b3f44");
    P("M-432,-52 L-460,-52 L-460,-47 L-432,-47 Z M-432,-32 L-460,-32 L-460,-27 L-432,-27 Z M-40,-50 L-68,-50 L-68,-45 L-40,-45 Z", "#5b6166", 1.6);
    // buffer beams + buffers, front and rear
    for (const [a, sg] of [[-22, 1], [-493, -1]]) {
      P(polyD([[a, -88], [a - sg * 8, -88], [a - sg * 8, -46], [a, -46]]), o.chevrons === false ? "#b8322a" : "#e3b52a", 2.2);
      P(polyD([[a, -66], [a + sg * 14, -66], [a + sg * 14, -54], [a, -54]]), "#3b3f44", 1.8);
      P(polyD([[a + sg * 14, -73], [a + sg * 21, -73], [a + sg * 22, -47], [a + sg * 14, -47]]), "#5b6166", 2);
      P(`M${a + sg * 4},-58 L${a + sg * 12},-58 L${a + sg * 12},-52`, "none", 0, null, { stroke: "#2b2f33", "stroke-width": 3.2 }); // hook
    }
    // bonnet: doors with louvres, handles, hinges, a top edge
    P(`M${SHU.bonX},-84 L${SHU.bonX},-140 Q${SHU.bonX},-152 ${SHU.bonX - 12},-152 L-330,-152 L-330,-84 Z`, col, 3.2);
    P(`M${SHU.bonX - 10},-148 L-326,-148`, "none", 0, null, { stroke: "#ffffff", "stroke-opacity": 0.18, "stroke-width": 3 });
    const doors = [[-48, -110], [-116, -178], [-184, -246], [-252, -322]];
    let dd = "", lv = "", hd = "", hg = "";
    doors.forEach(([a, b], i) => {
      dd += rrect(b, -144, a, -92, 3);
      if (i < 2) for (let y = -134; y <= -102; y += 6) lv += `M${f1(b + 9)},${y} L${f1(a - 9)},${y} `;
      hd += `M${f1(a - 6)},-124 L${f1(a - 6)},-112 `; hg += rrect(b + 1, -136, b + 6, -130, 1) + rrect(b + 1, -106, b + 6, -100, 1);
    });
    P(dd, "none", 0, null, { stroke: dk, "stroke-width": 2.2 });
    P(lv, "none", 0, null, { stroke: shadeHex(col, 0.42), "stroke-width": 2.6 });
    P(hd, "none", 0, null, { stroke: "#c9cdd1", "stroke-width": 2.6 }); P(hg, "#3b3f44", 0.8);
    let rv = ""; for (let x = -46; x > -326; x -= 14) rv += circ(x, -88, 1.3); P(rv, shadeHex(col, 0.5), 0);
    P("M-118,-152 L-117,-172 L-105,-172 L-104,-152 Z", "#2b2f33", 2); P("M-121,-176 L-101,-176 L-101,-171 L-121,-171 Z", "#1d2024", 1.6); // exhaust stack
    // headlamp at the bonnet's front top (seen side-on), a lamp bracket
    P("M-46,-150 L-34,-150 L-34,-137 L-46,-137 Z", "#1d2024", 1.8);
    T.lamps.push({ ring: P(circ(-33, -143.5, 5.5), "#3b3f44", 1.6), e: P(circ(-33, -143.5, 3.8), "#cfd3d6", 1.2) });
    // cab: wall with the side window + doorway holes, door leaf, roof, grab rails
    const [c0, c1] = SHU.cabX, win = "M-342,-198 L-394,-198 L-394,-150 L-342,-150 Z ", dw = `M${SHU.door[0]},-200 L${SHU.door[1]},-200 L${SHU.door[1]},-84 L${SHU.door[0]},-84 Z `;
    P(`M${c0},-84 L${c0},${SHU.wall} L${c1},${SHU.wall} L${c1},-84 Z ` + win + dw, col, 3.2).setAttribute("fill-rule", "evenodd");
    P(`M${c0},-150 L${SHU.door[0]},-150 M${SHU.door[1]},-150 L${c1},-150`, "none", 0, null, { stroke: dk, "stroke-width": 2 });
    P(rrect(-478, -196, -474, -156, 1.5), "#2a3540", 1.4); // a slit window behind the door
    P(win, "none", 0, null, { stroke: "#15191c", "stroke-width": 5 });
    T.glassEls.push(P(win, "#2a3540", 2.2, null, { "fill-opacity": o.glass ?? 0.45 }));
    P("M-350,-150 L-372,-198", "none", 0, null, { stroke: "#ffffff", "stroke-opacity": 0.22, "stroke-width": 5 });
    if (side) { P(dw, "#2c353d", 0, T.back); P(`M${SHU.door[0] - 6},-190 L${SHU.door[1] + 6},-190 L${SHU.door[1] + 6},-150 L${SHU.door[0] - 6},-150 Z`, "#45525c", 0, T.back); } // the doorway's inside: the far door's window (back layer)
    T.e16Door = el("g", {}, B); // the door leaf: hinged at its rear edge, swings out (narrows toward the hinge)
    { const [a, b] = SHU.door, dwin = `M${a - 8},-192 L${b + 8},-192 L${b + 8},-152 L${a - 8},-152 Z`;
      P(`M${a},-200 L${b},-200 L${b},-84 L${a},-84 Z ` + dwin, col, 2.6, T.e16Door).setAttribute("fill-rule", "evenodd");
      T.glassEls.push(P(dwin, "#2a3540", 2, T.e16Door, { "fill-opacity": o.glass ?? 0.45 }));
      P(`M${a - 6},-122 L${a - 6},-110`, "none", 0, T.e16Door, { stroke: "#c9cdd1", "stroke-width": 2.8 });
      P(`M${a - 8},-140 L${b + 8},-140`, "none", 0, T.e16Door, { stroke: shadeHex(col, 0.62), "stroke-width": 1.6 }); }
    P(`M${c0 + 4},${SHU.wall} Q${c0 + 2},-224 ${c0 - 10},-224 L${c1 + 10},-224 Q${c1 - 2},-224 ${c1 - 6},${SHU.wall} Z`, o.roof || "#3a3f44", 2.4);
    P(`M${c0 - 8},-218 L${c1 + 8},-218`, "none", 0, null, { stroke: "#5b6166", "stroke-width": 1.8 });
    e16Rail((d, f, w, extra) => P(d, f, w, null, extra), `M${SHU.door[0] + 6},-96 L${SHU.door[0] + 6},-176 M${SHU.door[1] - 6},-96 L${SHU.door[1] - 6},-176 M-336,-96 L-336,-140`, 2.4, "#d9dcdf");
    // rear marker / tail lamp
    P(circ(c1 - 1, -100, 6), "#3b3f44", 1.8);
    T.tails.push({ e: P(circ(c1 - 1, -100, 4), "#7a1f1a", 1.2), halo: el("circle", { cx: c1 - 1, cy: -100, r: 30, fill: "#ff3b2f", opacity: 0 }, B), x: c1 - 1, y: -100 });
    // exhaust puffs: drawTrain moves them from y −226; this group lifts that to the stack top (−176)
    const pg = el("g", { transform: "translate(0,50)" }, B);
    for (let k = 0; k < 3; k++) T.puffs.push({ e: el("circle", { r: 8, fill: "#4a4c50", opacity: 0 }, pg), x: -111, k });
    if (o.plough) { // the snowplough, side-on: a steel wedge from the rail head up to the footplate, bolted to the buffer beam
      const qb = (u) => [(1 - u) * (1 - u) * 52 + 2 * u * (1 - u) * 2 + u * u * -4, (1 - u) * (1 - u) * -3 + 2 * u * (1 - u) * -16 + u * u * -100];
      const sx = (y) => { let lo = 0, hi = 1; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (qb(m)[1] > y) lo = m; else hi = m; } return qb((lo + hi) / 2)[0]; };
      P("M-26,-3 L52,-3 Q2,-16 -4,-100 L-26,-100 Z", "#737b82", 3); // the curved mouldboard, side-on (it flares forward at the rail)
      P("M-26,-3 L52,-3 L40,-11 L-26,-11 Z", "#2f3337", 2); // cutting edge
      P("M-26,-100 L-4,-100 L-3,-93 L-26,-93 Z", "#40454a", 1.8); // top lip
      let rb = ""; for (const y of [-34, -60, -82]) rb += `M-26,${y} L${f1(sx(y))},${y} `;
      P(rb, "none", 0, null, { stroke: INK, "stroke-width": 4.4 }); P(rb, "none", 0, null, { stroke: "#5b6268", "stroke-width": 2.2 });
      P("M44,-7 Q4,-20 1,-92", "none", 0, null, { stroke: "#ffffff", "stroke-opacity": 0.32, "stroke-width": 2.6 });
      P("M-26,-30 L-34,-48 M-26,-70 L-34,-82", "none", 0, null, { stroke: INK, "stroke-width": 4 }); // brackets to the buffer beam
      let rv2 = ""; for (let y = -20; y > -92; y -= 12) rv2 += circ(-20, y, 1.8); P(rv2, "#c9cdd1", 0.8);
    }
    if (o.track) e16Persp(T, o, C, (G) => e16ShFace(T, o, G, (o.face || 1) > 0 ? "bonnet" : "rear"));
    if (o.track && (o.face || 1) > 0) e16ShFace(T, o, T.e16Far, "cab");
    T.e16tick = (t, on, S) => {
      const tr = e16Travel(T, o, t, S), ph = tr / SHU.wr;
      T.e16Wheels.forEach((w) => w.g.setAttribute("transform", e16Mat(ph / D2R, 0, 0, w.x, w.y)));
      T.e16Rod.setAttribute("transform", `translate(${f1(SHU.crank * Math.cos(ph))},${f1(SHU.crank * Math.sin(ph))})`);
      const dv = smooth(clamp(o.cabDoor === true ? 1 : keyAt(o.cabDoor, t, 0), 0, 1)), hx = SHU.door[1];
      T.e16Door.setAttribute("transform", `matrix(${(1 - 0.82 * dv).toFixed(4)} 0 0 1 ${f1(hx * 0.82 * dv)} 0)`);
      if (T.persp && on) {
        const Q = trPersp(T, o, t);
        e16DrawTops(T, o, t, Q, [{ a: SHU.bonX - 10, b: -330, h: 152, w: 60, fill: shadeHex(col, 0.85) }, { a: -326, b: -490, h: 224, w: 78, fill: o.roof || "#3a3f44" }]);
        const m = Q.f > 0 ? Q.faceAt(Q.dOf(-330), 0) : null;
        if (m) { T.e16Far.setAttribute("transform", m.m); T.e16Far.setAttribute("opacity", 1); } else T.e16Far.setAttribute("opacity", 0);
      }
    };
    return T;
  }
  // ---- stone wagons
  function e16WagFace(T, o, G, colr, rear, flat) { // a wagon end head-on (face coords); flat = front view (wheels show under it)
    const Q = e16Q(G);
    if (flat) { el("ellipse", { cx: 0, cy: 1, rx: 88, ry: 6, fill: "#000", opacity: 0.25 }, G); Q("M-50,-54 L-50,0 L-39,0 L-39,-54 Z M39,-54 L39,0 L50,0 L50,-54 Z", "#1c1e20", 2.2); Q("M-39,-30 L39,-30 L39,-23 L-39,-23 Z", "#2b2f33", 1.4); }
    else Q("M-44,-44 L44,-44 L38,-26 L-38,-26 Z", "#16191b", 0, { opacity: 0.7 });
    Q("M-72,-58 L72,-58 L72,-44 L-72,-44 Z", "#2b2f33", 2.2); // headstock
    Q("M-75,-56 L-75,-142 L75,-142 L75,-56 Z", colr, 3);
    Q("M-40,-142 L-40,-58 M0,-142 L0,-58 M40,-142 L40,-58", "none", 0, { stroke: INK, "stroke-width": 7.6 });
    Q("M-40,-142 L-40,-58 M0,-142 L0,-58 M40,-142 L40,-58", "none", 0, { stroke: shadeHex(colr, 0.8), "stroke-width": 5 });
    Q("M-75,-100 L75,-100", "none", 0, { stroke: shadeHex(colr, 0.7), "stroke-width": 2.4 });
    Q("M-78,-149 L78,-149 L78,-141 L-78,-141 Z", shadeHex(colr, 0.7), 2);
    Q("M-73,-149 C-50,-166 -20,-174 0,-174 C24,-174 52,-165 73,-149 Z", "#c9c7c0", 2.6);
    let st = ""; const r = rng(hash("wf" + (o.id || "") + (rear ? 1 : 0)));
    for (let k = 0; k < 26; k++) { const x = (r() - 0.5) * 128, top = -149 - 24 * (1 - (x / 73) ** 2); st += circ(x, -150 + (top + 152) * r(), 1.6 + 2.2 * r()); }
    Q(st, "#9e9c95", 0);
    for (const bx of [-54, 54]) { Q(rrect(bx - 7, -67, bx + 7, -53, 2), "#3b3f44", 1.8); Q(circ(bx, -60, 12), "#5b6166", 2.2); Q(circ(bx, -60, 5), "#8a9196", 1.2); }
    Q("M-7,-66 L7,-66 L7,-56 L3,-50 L-3,-50 L-7,-56 Z", "#2b2f33", 2);
    Q("M-3,-50 C-6,-40 6,-38 3,-30", "none", 0, { stroke: "#3b3f44", "stroke-width": 3 });
    if (rear) { e16Rail(Q, "M62,-74 L62,-168", 2.6, "#3b3f44"); Q("M58,-190 Q66,-172 58,-154 Q54,-172 58,-190 Z", "#b8322a", 2); }
  }
  function e16Wagons(T, o, C) {
    const P = C.P, B = T.body, n = clamp(Math.round(o.cars ?? 30), 1, 40), r = rng(hash("wag" + (o.id || "") + (o.seed || 0)));
    const pal = o.color ? [o.color] : ["#7a8086", "#7e5740", "#6d7378", "#86603f", "#5f666c", "#7f6a58"];
    el("rect", { x: -n * WAG.pitch, y: -3, width: n * WAG.pitch, height: 7, fill: "#000", opacity: 0.25 }, B);
    T.cars = []; T.e16W = [];
    for (let i = 0; i < n; i++) {
      const xa = -WAG.buf - i * WAG.pitch, xb = xa - WAG.L, xm = (xa + xb) / 2, colr = pal[Math.floor(r() * pal.length)], g = el("g", {}, B), W = { i, xa, xb, xm, g, colr, wheels: [], shoes: [] };
      const Q = e16Q(g);
      T.cars.push({ k: i, xa: xa + WAG.buf, xb: xb - WAG.buf, L: WAG.pitch, nf: "plain", nr: "plain", doors: [], wins: [] });
      // running gear: wheels (spokes turn), W-irons, axleboxes, springs, brake blocks
      for (const [wx, inw] of [[xa - WAG.axle, -1], [xb + WAG.axle, 1]]) {
        Q(circ(wx, -WAG.wr, WAG.wr), "#1c1e20", 2.4);
        const wg = el("g", {}, g); let sp = "";
        for (let k = 0; k < 6; k++) { const a = k * 60 * D2R; sp += `M${f1(5 * Math.cos(a))},${f1(5 * Math.sin(a))} L${f1(21 * Math.cos(a))},${f1(21 * Math.sin(a))} `; }
        Q(circ(0, 0, 22.5), "#33383d", 1.2, null, wg); Q(sp, "none", 0, { stroke: "#5d646a", "stroke-width": 3.2 }, wg); Q(circ(0, 0, 5), "#9aa1a7", 1.4, null, wg);
        W.wheels.push({ g: wg, x: wx });
        const sh = el("g", {}, g); Q(`M${f1(wx + inw * 29)},-41 Q${f1(wx + inw * 33)},-27 ${f1(wx + inw * 29)},-13 L${f1(wx + inw * 35)},-14 Q${f1(wx + inw * 39)},-27 ${f1(wx + inw * 35)},-40 Z`, "#3b3f44", 1.6, null, sh);
        Q(`M${f1(wx + inw * 33)},-40 L${f1(wx + inw * 38)},-50`, "none", 0, { stroke: INK, "stroke-width": 2 }, sh);
        W.shoes.push({ g: sh, dir: inw });
        Q(`M${f1(wx - 26)},-48 L${f1(wx - 11)},-22 L${f1(wx + 11)},-22 L${f1(wx + 26)},-48`, "none", 0, { stroke: INK, "stroke-width": 5 });
        Q(`M${f1(wx - 26)},-48 L${f1(wx - 11)},-22 L${f1(wx + 11)},-22 L${f1(wx + 26)},-48`, "none", 0, { stroke: "#4a5056", "stroke-width": 2.6 });
        Q(rrect(wx - 9, -38, wx + 9, -22, 2), "#3b3f44", 1.6);
        Q(`M${f1(wx - 30)},-46 Q${f1(wx)},-34 ${f1(wx + 30)},-46`, "none", 0, { stroke: INK, "stroke-width": 5.2 });
        Q(`M${f1(wx - 30)},-46 Q${f1(wx)},-34 ${f1(wx + 30)},-46`, "none", 0, { stroke: "#6b7278", "stroke-width": 2.8 });
      }
      Q(`M${xa},-56 L${xb},-56 L${xb},-44 L${xa},-44 Z`, "#2b2f33", 2.2); // solebar
      let rv = ""; for (let x = xb + 10; x < xa - 6; x += 18) rv += circ(x, -50, 1.3); Q(rv, "#5b6166", 0);
      for (const [a, sg] of [[xa, 1], [xb, -1]]) { // buffers
        Q(polyD([[a, -65], [a + sg * 14, -65], [a + sg * 14, -55], [a, -55]]), "#3b3f44", 1.8);
        Q(polyD([[a + sg * 14, -72], [a + sg * 20, -72], [a + sg * 20, -47], [a + sg * 14, -47]]), "#5b6166", 2);
      }
      if (i < n - 1) Q(`M${xb - 2},-58 Q${xb - 20},-46 ${xb - 38},-58`, "none", 0, { stroke: "#3b3f44", "stroke-width": 3, "stroke-dasharray": "5 2" }); // coupling chain
      // body: sides, ribs, middle door with straps, capping, corner plates, rust
      Q(`M${xa},-56 L${xa},${WAG.side} L${xb},${WAG.side} L${xb},-56 Z`, colr, 3);
      { let ru = ""; for (let k = 0; k < 2 + Math.floor(r() * 4); k++) { const x = xb + 16 + r() * (WAG.L - 32), w = 2.5 + r() * 4, L = 18 + r() * 46; ru += `M${f1(x - w)},${WAG.side + 1} L${f1(x + w)},${WAG.side + 1} L${f1(x + w * 0.4)},${f1(WAG.side + 1 + L)} L${f1(x - w * 0.3)},${f1(WAG.side + 1 + L * 0.8)} Z `; } Q(ru, "#6e3a20", 0, { opacity: 0.42 }); } // rust streaks under the capping
      let rib = ""; for (const u of [0.11, 0.25, 0.75, 0.89]) { const x = xb + WAG.L * u; rib += `M${f1(x - 3.5)},${WAG.side} L${f1(x + 3.5)},${WAG.side} L${f1(x + 3.5)},-56 L${f1(x - 3.5)},-56 Z `; }
      Q(rib, shadeHex(colr, 0.8), 1.6);
      Q(`M${f1(xm - 38)},-60 L${f1(xm + 38)},-60 L${f1(xm + 38)},-138 L${f1(xm - 38)},-138 Z`, "none", 0, { stroke: shadeHex(colr, 0.58), "stroke-width": 2.4 });
      Q(`M${f1(xm - 44)},-78 L${f1(xm + 30)},-78 M${f1(xm - 44)},-120 L${f1(xm + 30)},-120`, "none", 0, { stroke: "#2b2f33", "stroke-width": 3.6 });
      Q(`M${f1(xm + 28)},-64 L${f1(xm + 40)},-58`, "none", 0, { stroke: "#d9dcdf", "stroke-width": 2.6 }); // door catch
      Q(`M${xa},-56 L${xa},${WAG.side} L${xa - 9},${WAG.side} L${xa - 9},-56 Z M${xb},-56 L${xb},${WAG.side} L${xb + 9},${WAG.side} L${xb + 9},-56 Z`, shadeHex(colr, 0.74), 1.6);
      Q(`M${xa + 2},-148 L${xb - 2},-148 L${xb - 2},${WAG.side} L${xa + 2},${WAG.side} Z`, shadeHex(colr, 0.7), 2);
      // the heap of crushed stone over the sides
      const hp = -172 - r() * 10;
      Q(`M${xa - 1},-147 C${f1(xa - 40)},-160 ${f1(xa - 90)},${f1(hp)} ${f1(xm)},${f1(hp - 2)} C${f1(xb + 90)},${f1(hp)} ${f1(xb + 40)},-160 ${xb + 1},-147 Z`, "#c9c7c0", 2.6);
      let s1 = "", s2 = "";
      for (let k = 0; k < 30; k++) { const u = r(), x = xb + 8 + u * (WAG.L - 16), top = -147 + (hp + 147) * Math.sin(Math.PI * u) ** 0.6, y = -149 + (top + 151) * r(), rr = 1.4 + 2 * r(); if (k % 3) s1 += circ(x, y, rr); else s2 += circ(x, y, rr); }
      Q(s1, "#9e9c95", 0); Q(s2, "#e6e4de", 0);
      // the brake wheel on its post at the back end (spins while it is wound off)
      const px = xb - 8;
      e16Rail(Q, `M${px},-74 L${px},-170 M${xb},-136 L${px},-136`, 2.8, "#3b3f44");
      const bw = el("g", {}, g); let bsp = "";
      for (let k = 0; k < 5; k++) { const a = (k * 72 - 90) * D2R; bsp += `M0,0 L${f1(16 * Math.cos(a))},${f1(16 * Math.sin(a))} `; }
      Q(bsp, "none", 0, { stroke: INK, "stroke-width": 2.6 }, bw);
      Q(circ(0, 0, 16.5), "none", 0, { stroke: INK, "stroke-width": 6 }, bw); Q(circ(0, 0, 16.5), "none", 0, { stroke: "#b8322a", "stroke-width": 3.4 }, bw);
      Q(circ(0, 0, 3.6), "#9aa1a7", 1.4, null, bw); Q(circ(16.5, 0, 3.4), "#e8e2c8", 1.2, null, bw);
      W.bw = { g: bw, x: px, y: -172 };
      T.e16W.push(W);
    }
    // brake release times (wagon order: brakeFrom), derail: dust + flying stones over the front wagons
    const keys = (o.brakes || []).slice().sort((a, b) => a[0] - b[0]);
    const relT = (k) => { if (!keys.length) return Infinity; if (keys[0][1] >= k) return -Infinity; for (let j = 1; j < keys.length; j++) { const [t0, n0] = keys[j - 1], [t1, n1] = keys[j]; if (n1 >= k && n0 < k) return t0 + ((k - n0) / (n1 - n0)) * (t1 - t0); } return Infinity; };
    T.e16W.forEach((W) => { const ord = o.brakeFrom === "rear" ? n - W.i : W.i + 1; W.rel = relT(ord); });
    const D = o.derail, nD = D ? clamp(Math.round(D.n ?? 5), 1, n) : 0;
    if (D) {
      T.e16Dust = []; T.e16Stones = [];
      const dg = el("g", {}, B), x0 = T.e16W[0].xa + 80, x1 = T.e16W[nD - 1].xb - 40, dd = el("defs", {}, dg), dcol = ["#cdbf9f", "#b9ad94", "#ddd5c4"];
      dcol.forEach((c, k) => { const gr = el("radialGradient", { id: T.uid + "dg" + k }, dd); [[0, 0.95], [0.45, 0.8], [0.75, 0.38], [1, 0]].forEach(([of, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr)); });
      // the stone that pours out of each derailed wagon: a mound on the ground growing as it tips (under the dust)
      T.e16Spill = T.e16W.slice(0, nD).map((W) => ({ W, p: el("path", { d: "M0,0", fill: "#c2bfb7", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, dg), dots: el("path", { d: "M0,0", fill: "#8f8c85" }, dg) }));
      for (let k = 0; k < 34; k++) { const g = el("g", {}, dg), x = x1 + r() * (x0 - x1); T.e16Dust.push({ g, c: el("circle", { r: 1, fill: `url(#${T.uid}dg${k % 3})`, opacity: 0 }, g), x, y: -8 - r() * 80, t: (D.at || 0) + ((x0 - x) / Math.max(1, x0 - x1)) * 0.5 + r() * 0.45, R: 70 + r() * 95, v: [(r() - 0.25) * 50, -8 - r() * 26] }); }
      for (let k = 0; k < 60; k++) { const W = T.e16W[k % nD], g = el("g", {}, dg), rr = 3.2 + 3.6 * r(); el("path", { d: polyD([[-rr, 0], [-rr * 0.3, -rr], [rr, -rr * 0.6], [rr * 0.7, rr * 0.7], [-rr * 0.4, rr]]), fill: r() < 0.5 ? "#c9c7c0" : "#a9a69e", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); T.e16Stones.push({ g, x: W.xb + 30 + r() * (WAG.L - 60), y: -158, vx: 70 + r() * 170, vy: -90 - r() * 150, t: (D.at || 0) + W.i * 0.1 + 0.15 + r() * 0.5, gy: -2 - r() * 12, W }); }
    }
    T.e16DerailW = T.e16W.slice(0, nD).map((W, j) => ({ W, sg: j % 2 ? -1 : 1, h: r(), h2: r() }));
    if (o.track) e16Persp(T, o, C, (G) => { const W = (o.face || 1) > 0 ? T.e16W[0] : T.e16W[n - 1]; e16WagFace(T, o, G, W.colr, (o.face || 1) < 0); });
    T.e16tick = (t, on, S) => {
      const D2 = o.derail, at = D2 ? D2.at || 0 : Infinity, dur = D2 ? D2.dur || 2.4 : 1, tr = e16Travel(T, o, Math.min(t, at), S);
      for (const W of T.e16W) {
        W.wheels.forEach((w) => w.g.setAttribute("transform", e16Mat(tr / WAG.wr / D2R, 0, 0, w.x, -WAG.wr)));
        const u = W.rel === -Infinity ? 1 : W.rel === Infinity ? 0 : seg(t, W.rel - 0.6, W.rel);
        W.bw.g.setAttribute("transform", e16Mat(-1080 * smooth(u), 0, 0, W.bw.x, W.bw.y));
        W.shoes.forEach((s) => s.g.setAttribute("transform", `translate(${f1(s.dir * 6 * smooth(u))},0)`));
      }
      T.e16DerailW.forEach(({ W, sg, h, h2 }) => {
        const u = clamp((t - at - W.i * 0.12) / dur, 0, 1), e = 1 - Math.pow(1 - u, 2.4), jolt = u > 0 ? Math.exp(-6 * (t - at - W.i * 0.12)) * Math.sin((t - at) * 30) * 2 : 0;
        if (u <= 0) { W.g.removeAttribute("transform"); return; }
        const rot = (W.i === 0 ? 22 : sg * (10 + 12 * h)) * e + jolt, slide = (34 + (T.e16DerailW.length - W.i) * 22) * e, drop = 34 * Math.min(1, e * 1.6);
        W._slide = slide; W._e = e;
        W.g.setAttribute("transform", e16Mat(rot, W.xm, 0, slide, drop, 1 - 0.32 * h2 * e));
      });
      if (T.e16Dust) {
        T.e16Spill.forEach(({ W, p, dots }) => {
          const e = t > at ? W._e || 0 : 0; if (e <= 0.02) { p.setAttribute("d", "M0,0"); dots.setAttribute("d", "M0,0"); return; }
          const mx = W.xm + (W._slide || 0) + 30, w = 150 * e, hh = 34 * e;
          p.setAttribute("d", `M${f1(mx - w)},6 C${f1(mx - w * 0.5)},${f1(6 - hh * 1.1)} ${f1(mx + w * 0.35)},${f1(6 - hh * 1.25)} ${f1(mx + w)},6 Z`);
          let dd2 = ""; for (let k = 0; k < 12; k++) { const u = ((k * 0.618) % 1) * 1.6 - 0.8; dd2 += circ(mx + u * w, 6 - hh * (0.15 + 0.6 * ((k * 0.37) % 1)) * (1 - u * u), 2.4 * e + 0.6); } dots.setAttribute("d", dd2);
        });
        T.e16Dust.forEach((p) => { const a = t - p.t; if (a < 0) { p.c.setAttribute("opacity", 0); return; } const g2 = 1 - Math.exp(-a * 2); p.c.setAttribute("r", f1(20 + p.R * g2)); p.c.setAttribute("opacity", (0.9 * Math.min(1, a / 0.25) * Math.exp(-Math.max(0, a - 0.9) * 0.35)).toFixed(3)); p.g.setAttribute("transform", `translate(${f1(p.x + p.v[0] * a)},${f1(p.y + p.v[1] * a)})`); });
        T.e16Stones.forEach((p) => {
          const a = t - p.t; if (a < 0) { p.g.setAttribute("opacity", 0); return; }
          const tl = (-p.vy + Math.sqrt(p.vy * p.vy + 2 * 700 * (p.gy - p.y))) / 700, aa = Math.min(a, tl), xs = p.x + p.vx * aa, ys = p.y + p.vy * aa + 350 * aa * aa;
          p.g.setAttribute("opacity", 1); p.g.setAttribute("transform", e16Mat(aa * 540, 0, 0, xs, ys));
        });
      }
      if (T.persp && on) {
        const Q = trPersp(T, o, t);
        e16DrawTops(T, o, t, Q, T.e16W.map((W) => ({ a: W.xa - 4, b: W.xb + 4, h: 150, w: 70, fill: "#c9c7c0", skip: D2 && W.i < nD && t > at })));
      }
    };
    return T;
  }
  // riders on the shunter: side cab / door, front + perspective cab / cab2 (behind the cab front windows, over the bonnet)
  function e16ShSeat(T, o, seat, t, S) {
    if (T.persp) {
      const Q = trPersp(T, o, t), z = o.z ?? (Q.near ? Q.near.base[1] : 0);
      if (seat === "door" || seat === "cab_side") { const p = Q.pt(-446, -76, 75) || [0, 0, 1]; return { x: p[0], y: p[1], s: p[2], face: Q.f, z: seat === "door" ? z + 1 : z - 1, pose: "stand" }; }
      const E = Q.f > 0 ? Q.faceAt(Q.dOf(-350), 0) : Q.near, m = E ? /matrix\(([^)]+)\)/.exec(E.m)[1].split(" ").map(Number) : [1, 0, 0, 1, 0, 0], lx = seat === "cab2" ? 30 : -30, ly = -100;
      return { x: m[0] * lx + m[2] * ly + m[4], y: m[1] * lx + m[3] * ly + m[5], s: E ? E.s : 1, face: 1, z: z - 1, pose: Q.f > 0 ? "stand_front" : "stand_back" };
    }
    const [x, y, s] = trainAt(o, t, S), f = T.front ? 1 : o.face || 1, z = o.z ?? y;
    if (T.front) { const dx = seat === "cab2" ? 30 : -30; return { x: x + dx * s, y: y - 100 * s, s, face: 1, z: z - 1, pose: "stand_front" }; }
    if (seat === "door") return { x: x + f * -446 * s, y: y - 84 * s, s, face: f, z: z + 1, pose: "stand" };
    return { x: x + f * -370 * s, y: y - 84 * s, s, face: f, z: z - 1, pose: "stand" };
  }
  Object.assign(TRAIN, {
    shunter: { color: "#2f6b3a", roof: "#3a3f44", cars: 1, allLoco: true, locoL: SHU.L, Lc: SHU.L, nose: "loco", front: { heads: [[0, -144]], big: 6, markers: [] }, headSide: [-33, -143.5],
      e16: { make: (T, o, C) => (T.front ? (e16ShFace(T, o, T.body, "front"), T) : e16ShSide(T, o, C)), seat: e16ShSeat } },
    stone_wagons: { color: "#7a8086", roof: "#c9c7c0", cars: 30, Lc: WAG.pitch, doorsAt: [], nose: "plain", front: { heads: [[0, -100]], big: 0, markers: [] }, headSide: [0, -100],
      e16: { make: (T, o, C) => (T.front ? (e16WagFace(T, o, T.body, o.color || "#7a8086", false, true), T) : e16Wagons(T, o, C)) } },
  });

  // ---- OBJ trolley (H2-E016 v04): the platelayers' hand-pumped rail trolley. { type: "trolley", id, x, y (the RAIL TOP under its
  //   middle), s?, face? (1 = front to the right), moves: [{ at, dur, to: [x, y], ease? }] (as a train), pump: true | [[t0, t1]]
  //   (the see-saw handle pumps; rate? strokes/s, 1.1; amp? deg, 20), jam?: t (it stops dead: the moves freeze there, the deck
  //   pitches forward and bounces, the riders lurch, a puff of dust at the front wheel), color? (the deck wood), rails?: true, z? }
  //   ≈ 2.6 m deck (148 units), wheels r 12, handle pivot 94 above the rail, handle ends ±48. Riders: `ride: "<id>"`, seat "rear"
  //   (at the back end, facing forward) / "front" (at the front end, facing back): standing on the deck, both hands on their end
  //   of the handle, bending into each down-stroke. A `do` pose step overrides the pumping pose.
  const TRO = { wr: 12, wx: 46, deck: -36, py: -94, arm: 48, stand: 63 };
  function troState(o, t, S) {
    const jam = o.jam, tt = jam != null ? Math.min(t, jam) : t, [x, y, s] = trainAt(o, tt, S), [x0] = trainAt(o, 0, S), f = o.face || 1;
    const amp = o.amp ?? 20, rate = o.rate ?? 1.1, rs = o.pump === true ? [[0, 1e9]] : Array.isArray(o.pump) ? o.pump : [];
    let ang = 0, ph = 0;
    for (const [a, b] of rs) {
      if (t < a) continue;
      const end = Math.min(b, jam ?? 1e9), te = Math.min(t, end); ph = 2 * Math.PI * rate * (te - a);
      const v = Math.sin(ph) * amp * smooth(clamp((te - a) / 0.35, 0, 1));
      ang = t <= end || end === jam ? v : v * (1 - smooth(seg(t, end, end + 0.6)));
    }
    const tau = jam != null ? t - jam : -1, pitch = tau >= 0 ? 8 * Math.exp(-5 * tau) * Math.sin(Math.min(tau, 1.4) * 21) : 0;
    const lurch = tau >= 0 ? 26 * Math.exp(-3.2 * tau) * Math.min(1, tau / 0.07) : 0;
    return { x, y, s, f, ang, ph, pitch, lurch, tau, travel: (f * (x - x0)) / s };
  }
  function makeTrolley(g, o) {
    const E = { G: el("g", {}, g) }, C = el("g", {}, E.G), Q = e16Q(C), wood = o.color || "#a8784a";
    E.C = C;
    if (o.rails) { const S0 = o._stage, sR = o.s || (S0 ? scaleAt(S0.plate, o.y) : 1), yy = o.y; let d = ""; for (let x = -2000; x < 4000; x += 40 * sR) d += `M${f1(x)},${f1(yy + 2)} L${f1(x + 22 * sR)},${f1(yy + 2)} `; const L = (S0 && S0.svg && S0.svg.querySelector(".h2-back")) || g; el("path", { d, stroke: "#3a332c", "stroke-width": Math.max(2, 7 * sR), fill: "none" }, L); el("path", { d: `M-2000,${f1(yy)} L4000,${f1(yy)}`, stroke: "#8e959b", "stroke-width": Math.max(1.5, 3 * sR), fill: "none" }, L); }
    el("ellipse", { cx: 0, cy: 1, rx: 84, ry: 4, fill: "#000", opacity: 0.25 }, C);
    E.rod = Q("M0,0", "none", 0, { stroke: INK, "stroke-width": 5.4 }); E.rod2 = Q("M0,0", "none", 0, { stroke: "#6b7278", "stroke-width": 3 });
    E.gear = el("g", {}, C); { let d = ""; for (let k = 0; k < 14; k++) { const a0 = (k / 14) * 2 * Math.PI, a1 = a0 + 0.22; d += `${k ? "L" : "M"}${f1(11 * Math.cos(a0))},${f1(11 * Math.sin(a0))} L${f1(14 * Math.cos(a0 + 0.06))},${f1(14 * Math.sin(a0 + 0.06))} L${f1(14 * Math.cos(a1))},${f1(14 * Math.sin(a1))} L${f1(11 * Math.cos(a1 + 0.06))},${f1(11 * Math.sin(a1 + 0.06))} `; } Q(d + "Z", "#4a5056", 1.6, null, E.gear); Q(circ(0, 0, 4), "#9aa1a7", 1.2, null, E.gear); Q(circ(7, 0, 2.6), "#2b2f33", 1, null, E.gear); }
    Q("M-62,-24 L62,-24 L62,-30 L-62,-30 Z", "#3b3f44", 2); // the iron frame
    E.W = [];
    for (const wx of [-TRO.wx, TRO.wx]) {
      Q(circ(wx, -TRO.wr, TRO.wr), "#1c1e20", 2.2);
      const wg = el("g", {}, C); Q(circ(0, 0, 9), "#4a5056", 1, null, wg); Q("M-8,0 L8,0 M0,-8 L0,8", "none", 0, { stroke: "#6b7278", "stroke-width": 2.4 }, wg); Q(circ(0, 0, 3), "#9aa1a7", 1, null, wg);
      E.W.push({ g: wg, x: wx });
      Q(rrect(wx - 6, -28, wx + 6, -18, 1.5), "#2b2f33", 1.4); // axle box
    }
    Q(`M-74,${TRO.deck} L74,${TRO.deck} L74,-27 L-74,-27 Z`, wood, 2.4); // the deck's edge board
    Q("M-70,-32 L70,-32", "none", 0, { stroke: shadeHex(wood, 0.72), "stroke-width": 1.4 });
    let bl = ""; for (let x = -64; x <= 64; x += 32) bl += circ(x, -31.5, 1.5); Q(bl, "#3b3f44", 0);
    Q(`M-74,${TRO.deck} L74,${TRO.deck} L74,${TRO.deck - 4} L-74,${TRO.deck - 4} Z`, shadeHex(wood, 1.12), 1.6); // deck top planks
    let pl = ""; for (let x = -60; x <= 60; x += 15) pl += `M${x},${TRO.deck - 4} L${x},${TRO.deck} `; Q(pl, "none", 0, { stroke: shadeHex(wood, 0.7), "stroke-width": 1.2 });
    // the A-frame + pivot bearing
    e16Rail(Q, `M-26,${TRO.deck - 2} L0,${TRO.py} L26,${TRO.deck - 2} M-14,-64 L14,-64`, 3.4, "#3b3f44");
    E.beam = el("g", {}, C);
    e16Rail((d, f, w, extra) => Q(d, f, w, extra, E.beam), `M${-TRO.arm},0 L${TRO.arm},0`, 4, "#4a5056");
    for (const ex of [-TRO.arm, TRO.arm]) { Q(rrect(ex - 3, -3.6, ex + 3, 3.6, 1.4), "#8b5a2b", 1.4, null, E.beam); }
    Q(circ(0, 0, 5.5), "#9aa1a7", 1.8, null, E.beam); Q(circ(0, 0, 2), "#2b2f33", 0, null, E.beam);
    E.dust = Array.from({ length: 4 }, (_, k) => el("circle", { r: 1, fill: ["#cdbf9f", "#b9ad94"][k % 2], opacity: 0 }, C));
    return E;
  }
  function drawTrolley(E, o, t, on, S) {
    const q = troState(o, t, S);
    o._z = o.z ?? q.y;
    E.G.setAttribute("transform", `translate(${q.x.toFixed(1)},${q.y.toFixed(1)}) scale(${(q.f * q.s).toFixed(4)},${q.s.toFixed(4)})`);
    E.C.setAttribute("transform", e16Mat(q.pitch, TRO.wx, 0, 0, 0));
    E.beam.setAttribute("transform", e16Mat(q.ang, 0, 0, 0, TRO.py));
    E.W.forEach((w) => w.g.setAttribute("transform", e16Mat(q.travel / TRO.wr / D2R, 0, 0, w.x, -TRO.wr)));
    E.gear.setAttribute("transform", e16Mat(q.ph / D2R, 0, 0, 0, -16));
    const a = q.ang * D2R, bp = [14 * Math.cos(a), TRO.py + 14 * Math.sin(a)], cp = [7 * Math.cos(q.ph), -16 + 7 * Math.sin(q.ph)], rd = `M${f1(bp[0])},${f1(bp[1])} L${f1(cp[0])},${f1(cp[1])}`;
    E.rod.setAttribute("d", rd); E.rod2.setAttribute("d", rd);
    E.dust.forEach((c, k) => { const a2 = q.tau - k * 0.05; if (a2 < 0 || a2 > 1.6) { c.setAttribute("opacity", 0); return; } c.setAttribute("cx", f1(TRO.wx + 6 + k * 7 + a2 * 18)); c.setAttribute("cy", f1(-6 - k * 4 - a2 * 14)); c.setAttribute("r", f1(5 + a2 * 22)); c.setAttribute("opacity", (0.7 * (1 - a2 / 1.6)).toFixed(3)); });
    E.G.setAttribute("opacity", on ? 1 : 0);
  }
  OBJ.trolley = {
    make: (g, o) => makeTrolley(g, o),
    draw: (E, o, t, on, S) => drawTrolley(E, o, t, on, S),
    seat(o, sk, t, S) {
      const q = troState(o, t, S), front = sk === "front", lx = front ? TRO.stand : -TRO.stand, a = q.ang * D2R;
      const end = front ? [TRO.arm * Math.cos(a), TRO.py + TRO.arm * Math.sin(a)] : [-TRO.arm * Math.cos(a), TRO.py - TRO.arm * Math.sin(a)];
      const fwd = Math.abs(lx - end[0]), hy = end[1] - TRO.deck, down = clamp((hy + 76) / 36, 0, 1);
      const pr = q.pitch * D2R, rot = (p) => [TRO.wx + (p[0] - TRO.wx) * Math.cos(pr) - p[1] * Math.sin(pr), (p[0] - TRO.wx) * Math.sin(pr) + p[1] * Math.cos(pr)];
      const ft = rot([lx, TRO.deck]), lean = 8 + 20 * down + (front ? -0.6 : 1) * q.lurch;
      const pose = { lean, bob: 3 + 9 * down, ht: -6, legs: [{ a: 14, k: 8 + 16 * down }, { a: -12, k: 4 + 10 * down }], arms: [{ ik: [fwd - 1.4, hy + 0.8], elbow: "down" }, { ik: [fwd, hy], elbow: "down" }] };
      return { x: q.x + q.f * ft[0] * q.s, y: q.y + ft[1] * q.s, s: q.s, face: front ? -q.f : q.f, rot: q.f * q.pitch, z: (o.z ?? q.y) + 1, pose };
    },
  };
  // flood (H2-E011): a full-frame wash — "the concourse turns white". { color?, alpha? (0.85), at, dur? (fade in, 0.4), off?
  //   (fade out from), out? (fade-out s, 0.6), keys?: [[t, alpha]] (overrides at/dur/until), from?: [x, y] (radial: brightest
  //   there, `edge` × alpha at the frame edges, default 0.45), front?: true (over the figures too; default: over the plate only,
  //   the figures stay crisp dark silhouettes) }
  function makeFlood(g, o, id) {
    const uid = String(id || "fl").replace(/[^a-zA-Z0-9_-]/g, "") + "f", c = o.color || "#fffdf2";
    let fill = c;
    if (o.from) { const d = el("defs", {}, g), gr = el("radialGradient", { id: uid, gradientUnits: "userSpaceOnUse", cx: o.from[0], cy: o.from[1], r: o.r || 1500 }, d); el("stop", { offset: 0, "stop-color": c, "stop-opacity": 1 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": o.edge ?? 0.45 }, gr); fill = `url(#${uid})`; }
    return { e: el("rect", { x: -4000, y: -3000, width: 10000, height: 7000, fill, opacity: 0 }, g), fill, fg: [] };
  }
  function drawFlood(F, o, t, on, S) {
    // a back-layer wash must also cover the plate pieces redrawn as occluders (else they stay dark patches)
    if (!F.fgDone && S && S.fg && !o.front) { F.fgDone = true; S.fg.forEach((G2) => F.fg.push(el("rect", { x: -4000, y: -3000, width: 10000, height: 7000, fill: F.fill, opacity: 0 }, G2.g))); }
    const A = o.alpha ?? 0.85;
    let v;
    if (o.keys && o.keys.length) v = keyAt(o.keys, t, 0);
    else { const a = o.at ?? 0, d = o.dur ?? 0.4; v = A * smooth(clamp((t - a) / Math.max(0.01, d), 0, 1)); if (o.off != null) v *= 1 - smooth(clamp((t - o.off) / Math.max(0.01, o.out ?? 0.6), 0, 1)); }
    F.e.setAttribute("opacity", on ? clamp(v, 0, 1).toFixed(3) : 0);
    F.fg.forEach((r) => r.setAttribute("opacity", F.e.getAttribute("opacity")));
  }
