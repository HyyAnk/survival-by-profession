  // ================================================================ H2-E045 ENGINE PASS G · doors & grates (2026-12-07, no motion level)
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E045 pass G — swing_leaf, hinge gap / follow" (+ H2_SHOT_GUIDE "Doors that move" points there).
  // Everything is opt-in (a new object type + new keys on `hinge`): shots without them draw exactly as before.
  //   1. OBJ `swing_leaf` — a code-drawn hinged leaf (barred grate / grille / iron door / plank door; one solid colour, ink edges, style v4.1)
  //      from a closed quad (inline `quad`, or a plates_meta door measured into a painted OPEN doorway / arch). It swings in true perspective
  //      (the quad is lifted to 3-D from the plate's ground: horizon + vanishing point + focal; or the door's measured `open` corners =
  //      the plate-door ellipse), driven by `open` keys or a `push` (eased shove + a small settle), rattles on `locked` windows and `shake`,
  //      shows its edge thickness when turned, sorts with the actors at its moving foot line (bars: people behind show between them),
  //      `inside` paints the dark opening behind it, `cuts` masks named occluders while it is open, foley via H2Stage.E045G.events.
  //   2. `hinge { door, gap, follow }` (a measured plate leaf painted closed):
  //      gap: px | "hand" | "head" | "body" — a readable slit at `open` = `gapAt` (0.1): a head-on leaf barely moves its free edge for small
  //        angles (1 − cos θ), so "a hand's width" (open 0.08–0.1) showed no gap at all; the angle is remapped (continuous, monotonic, 1 = 90°
  //        unchanged) so the free edge stands that many px off its closed place;
  //      follow: true (implied by gap) — the plate occluders that hold the painted leaf (named `cuts`, or in the door's plane like motion 51)
  //        MOVE with the leaf: their part inside the closed quad is cut out while open (also below motion 51) and a copy of it rides the leaf's
  //        corners at the occluder's own z — whoever stands in the slit shows through it, the closed part still hides what it should.
  {
    const P2g = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    const HOFg = { left: [0, 0, 3, 3], right: [1, 1, 2, 2], top: [0, 1, 1, 0], bottom: [3, 2, 2, 3] };
    const lpg = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const affG = (src, dst) => {
      const [[x1, y1], [x2, y2], [x3, y3]] = src, det = x1 * (y2 - y3) - x2 * (y1 - y3) + x3 * (y1 - y2) || 1e-9;
      const inv = [[(y2 - y3) / det, (y3 - y1) / det, (y1 - y2) / det], [(x3 - x2) / det, (x1 - x3) / det, (x2 - x1) / det], [(x2 * y3 - x3 * y2) / det, (x3 * y1 - x1 * y3) / det, (x1 * y2 - x2 * y1) / det]];
      const row = (k) => [0, 1, 2].map((r) => dst[0][k] * inv[r][0] + dst[1][k] * inv[r][1] + dst[2][k] * inv[r][2]);
      const X = row(0), Y = row(1);
      return `matrix(${X[0].toFixed(5)} ${Y[0].toFixed(5)} ${X[1].toFixed(5)} ${Y[1].toFixed(5)} ${X[2].toFixed(2)} ${Y[2].toFixed(2)})`;
    };
    const growG = (pts, px) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); return pts.map((p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + ((p[0] - c[0]) / d) * px, p[1] + ((p[1] - c[1]) / d) * px]; }); };
    const mixG = (a, b, k) => { const pa = parseInt(String(a).replace("#", ""), 16), pb = parseInt(String(b).replace("#", ""), 16); if (!Number.isFinite(pa) || !Number.isFinite(pb)) return a; const c = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k).toString(16).padStart(2, "0"); return `#${c(16)}${c(8)}${c(0)}`; };
    function archUVg(A) { // as pass E's archUV45 (20d): the arched outline in the quad's (u, v)
      const vs = clamp(A.spring ?? 0.2, 0.02, 0.9), out = [[0, 1], [0, vs]], n = 12;
      if (A.kind === "round") { for (let i = 1; i < 2 * n; i++) { const th = Math.PI - (i / (2 * n)) * Math.PI; out.push([0.5 + 0.5 * Math.cos(th), vs - vs * Math.sin(th)]); } }
      else { const kv = vs / 0.866; for (let i = 1; i <= n; i++) { const u = 0.5 * i / n; out.push([u, vs - kv * Math.sqrt(Math.max(0, 1 - (u - 1) * (u - 1)))]); } for (let i = n - 1; i >= 1; i--) { const u = 0.5 * i / n; out.push([1 - u, vs - kv * Math.sqrt(Math.max(0, 1 - (u - 1) * (u - 1)))]); } }
      out.push([1, vs], [1, 1]); return out;
    }
    const winsG = (w) => (!w ? [] : w === true ? [] : Array.isArray(w) ? (typeof w[0] === "number" ? [w] : w) : [[w.at ?? 0, w.dur ?? 0.8, w.amp]]);
    const shakeDxG = (o, t) => { let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 58) * (amp ?? 2) * (1 - (t - a) / d); return dx; };

    // ---------------------------------------------------------------- the 3-D lift of a closed quad (vertical leaf standing on the ground)
    // Hc = 1 (the scene is scale-free): a ground point (x, y) → X = (x − vpx) / (y − yh), Z = f / (y − yh); a point at height Y projects to
    // x = vpx + X f / Z, y = yh + (1 − Y) f / Z. The horizon comes from the plate's ground scale at the leaf's foot (the stair / ground the
    // leaf stands on: `ground`), or `horizon`; vpx = `vp` (960); f = `focal` (1700 px ≈ 60° across the 1920 stage).
    function lift3(S, Q, hinge, o, D) {
      const gid = o.ground ?? D.ground, foot = o.foot ?? D.foot, yb = foot ?? Math.max(Q[2][1], Q[3][1]), xb = (Q[2][0] + Q[3][0]) / 2;
      let yh = o.horizon ?? D.horizon;
      if (yh == null) {
        const s1 = scaleAt(S.plate, yb, xb, gid), s2 = scaleAt(S.plate, yb - 60, xb, gid);
        yh = s1 - s2 > 1e-4 && s2 > 0.21 ? yb - (s1 * 60) / (s1 - s2) : plateMeta(S.plate).horizon;
        if (yh == null || yh > yb - 30) yh = yb - 3 * 100 * s1;
      }
      const vpx = Array.isArray(o.vp ?? D.vp) ? (o.vp ?? D.vp)[0] : (o.vp ?? D.vp ?? 960), f = o.focal ?? D.focal ?? 1700;
      const G3 = (x, y) => { const d = Math.max(3, y - yh); return [(x - vpx) / d, 0, f / d]; };
      const above = (top, base) => [((top[0] - vpx) * base[2]) / f, 1 - ((top[1] - yh) * base[2]) / f, base[2]];
      // vertical leaves: the bottom corners stand on the ground, the top ones above them (their own measured x kept); `foot` (the ground
      // line under a raised leaf: a hatch / shutter up a wall) — the whole leaf stands above that ground line
      const bl0 = G3(Q[3][0], foot ?? Q[3][1]), br0 = G3(Q[2][0], foot ?? Q[2][1]);
      const bl = foot != null ? above(Q[3], bl0) : bl0, br = foot != null ? above(Q[2], br0) : br0, C3 = [above(Q[0], bl0), above(Q[1], br0), br, bl];
      const pr = (P) => { const z = Math.max(1e-3, P[2]); return [vpx + (P[0] * f) / z, yh + ((1 - P[1]) * f) / z]; };
      const hc = HOFg[hinge] || HOFg.left, hi = [0, 1, 2, 3].filter((i) => hc[i] === i);
      const A = C3[hi[0]], B = C3[hi[1]], ax = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], al = Math.hypot(...ax) || 1, k = ax.map((v) => v / al);
      const rot = (P, ph) => { const v = [P[0] - A[0], P[1] - A[1], P[2] - A[2]], c = Math.cos(ph), s = Math.sin(ph), kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], cr = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]]; return [0, 1, 2].map((j) => A[j] + v[j] * c + cr[j] * s + k[j] * kv * (1 - c)); };
      // the swing's sign: "in" = the free edge goes away from the camera (+Z), "out" = toward it; `dir` (±1) overrides
      const fr = [0, 1, 2, 3].find((i) => hc[i] !== i), sw = o.swing || D.swing || "in";
      let sg = o.dir || (rot(C3[fr], 0.05)[2] >= C3[fr][2] ? 1 : -1) * (sw === "out" ? -1 : 1);
      const at = (v) => { const ph = sg * v * Math.PI / 2; return C3.map((P, i) => (hc[i] === i ? P : rot(P, ph))); };
      const H3 = Math.hypot(C3[0][0] - C3[3][0], C3[0][1] - C3[3][1], C3[0][2] - C3[3][2]), W3 = Math.hypot(C3[1][0] - C3[0][0], C3[1][1] - C3[0][1], C3[1][2] - C3[0][2]);
      return { at, pr, H3, W3, cam: [0, 1, 0] };
    }
    // the plate-door ellipse (20d): the free corners run on the ellipse through their closed and 90° corners (measured `open`)
    function ellipse2(Q, O, hinge) {
      const hc = HOFg[hinge] || HOFg.left;
      return (v) => { const th = (v * Math.PI) / 2, c = Math.cos(th), s = Math.sin(th); return Q.map((q, i) => { const H = Q[hc[i]]; if (hc[i] === i) return q.slice(); return [H[0] + (q[0] - H[0]) * c + (O[i][0] - H[0]) * s, H[1] + (q[1] - H[1]) * c + (O[i][1] - H[1]) * s]; }); };
    }

    // ---------------------------------------------------------------- 1. OBJ swing_leaf
    const LOOKG = { bars: "#2d3033", grille: "#2d3033", iron: "#3b3d3e", planks: "#6b4a2e" };
    function pushOfG(o, S) {
      const P = o.push; if (!P) return null;
      const p = typeof P === "number" ? { at: P } : { ...P };
      if (p.at == null && p.by && S) { const A = (S.shot.stage.actors || []).find((a) => (a.key || String(a.who).split("@")[0]) === p.by); const q = A && (A.do || []).find((s) => /push|shove|kick/.test(String(s.pose || "")) || s.push || s.shove); p.at = q ? q.t + 0.2 : 0; }
      p.at = p.at ?? 0; p.dur = p.dur ?? 0.7; p.to = p.to ?? 0.85; p.v0 = keyAt(o.open, p.at, 0);
      return p;
    }
    // the leaf's open value at t (0 shut … 1 = 90° … 2 = flat), and the rattle offset
    function leafVG(E, o, t) {
      let v = keyAt(o.open, t, 0), dx = shakeDxG(o, t);
      const P = E.push;
      if (P && !E.pushLocked && t >= P.at) {
        const u = clamp((t - P.at) / P.dur, 0, 1), e = 1 - Math.pow(1 - u, 2.4);
        v = P.v0 + (P.to - P.v0) * e;
        if (P.settle !== false && u >= 1) { const tau = t - P.at - P.dur; v += (P.to - P.v0) * 0.05 * Math.exp(-3.2 * tau) * Math.sin(tau * 10.5); }
      }
      for (const [a, d, amp] of E.locked) if (t >= a && t < a + d) { const u = (t - a) / d, k = Math.pow(1 - u, 0.6) * (amp ?? 1); v += 0.022 * k * Math.abs(Math.sin((t - a) * 27)); dx += 1.3 * k * Math.sin((t - a) * 61); }
      return { v: clamp(v, 0, 2), dx };
    }
    function makeSwingLeaf(g, o, id) {
      const S = o._stage, D0 = o.door && S ? (plateMeta(S.plate).doors || {})[o.door] : null;
      if (o.door && !D0) throw new Error(`swing_leaf: door "${o.door}" is not measured on plate ${S && S.plate} (plates_meta.doors)`);
      const D = { ...(D0 || {}), ...(o.fix || {}) }, Q = o.quad || D.quad;
      if (!Array.isArray(Q) || Q.length !== 4) throw new Error("swing_leaf needs `quad` ([tl, tr, br, bl], stage px) or a measured `door`");
      id = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
      const hinge = o.hinge || D.hinge || "left", look = o.look || D.leaf_look || "bars", L = { ...(D.leaf || {}), ...o };
      const st = S.shot.stage, tint = L.tint === false ? null : st.tint;
      const col0 = L.color || LOOKG[look] || "#2d3033", col = tint ? mixG(col0, tint.color || "#06142a", (tint.alpha ?? 0.35) * 0.8) : col0;
      const O = o.open_quad || (Array.isArray(D.open) ? D.open : null), model = o.model || (O ? "ellipse" : "persp");
      const E = { S, Q, hinge, look, L, col, D, id, hc: HOFg[hinge] || HOFg.left, G: el("g", {}, g), locked: winsG(o.locked).map((w) => [w[0], w[1] ?? 0.8, w[2]]) };
      E.push = pushOfG(o, S);
      if (E.push && (o.locked === true || (o.locked && E.locked.some(([a, d]) => E.push.at >= a - 0.05 && E.push.at < a + d)))) { E.pushLocked = true; if (o.locked === true) E.locked.push([E.push.at, Math.max(0.6, E.push.dur), 1]); }
      if (model === "persp") { E.M = lift3(S, Q, hinge, o, D); }
      else { E.ell = ellipse2(Q, O, hinge); }
      const defs = el("defs", {}, E.G);
      // the dark opening behind the leaf (`inside`: true | colour) — under the actors, shown while the leaf is open
      if (L.inside) {
        const ic = L.inside === true ? "#121417" : L.inside, gid = `${id}sl_in`;
        E.under = el("g", { opacity: 0 }, S.back || E.G);
        const ud = el("defs", {}, E.under), gr = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: Math.min(...Q.map((q) => q[1])), y2: Math.max(...Q.map((q) => q[1])) }, ud);
        el("stop", { offset: 0, "stop-color": shadeHex(ic, 0.6) }, gr); el("stop", { offset: 0.75, "stop-color": ic }, gr); el("stop", { offset: 1, "stop-color": shadeHex(ic, 1.35) }, gr);
        const opening = D.arch ? archUVg(D.arch).map(([u, v]) => lpg(lpg(Q[0], Q[3], v), lpg(Q[1], Q[2], v), u)) : Q;
        el("polygon", { points: opening.map(P2g).join(" "), fill: `url(#${gid})` }, E.under);
        const thr = [lpg(Q[3], Q[0], 0.1), lpg(Q[2], Q[1], 0.1), Q[2], Q[3]];
        el("polygon", { points: thr.map(P2g).join(" "), fill: L.light || "#c9b48a", opacity: 0.16 }, E.under);
        el("polygon", { points: opening.map(P2g).join(" "), fill: "none", stroke: INK, "stroke-width": 1.4, opacity: 0.6 }, E.under);
      }
      // the leaf: edge face (thickness), the body (frame / panel), bars / planks / straps, the latch and the hinge knuckles; an arch clips it
      let LG = E.G;
      if (D.arch) { E.archUV = archUVg(D.arch); E.archP = el("polygon", { points: "0,0" }, el("clipPath", { id: `${id}sl_a` }, defs)); LG = el("g", { "clip-path": `url(#${id}sl_a)` }, E.G); }
      const sw = clamp(Math.abs(Q[3][1] - Q[0][1]) * 0.0075, 1.1, 2.6);
      E.sw = sw;
      E.edge = el("path", { fill: shadeHex(col, 0.62), stroke: INK, "stroke-width": sw, "stroke-linejoin": "round" }, LG);
      E.body = el("path", { fill: col, "fill-rule": "evenodd", stroke: INK, "stroke-width": sw, "stroke-linejoin": "round" }, LG);
      E.bars = el("path", { fill: col, stroke: INK, "stroke-width": sw * 0.85, "stroke-linejoin": "round" }, LG);
      E.lines = el("path", { fill: "none", stroke: shadeHex(col, 0.55), "stroke-width": sw * 0.9, "stroke-linecap": "round" }, LG);
      E.hard = el("path", { fill: shadeHex(col, 0.55), stroke: INK, "stroke-width": sw * 0.7, "stroke-linejoin": "round" }, LG);
      if (D.arch) E.archLine = el("polygon", { points: "0,0", fill: "none", stroke: INK, "stroke-width": sw * 1.2, "stroke-linejoin": "round" }, E.G);
      return E;
    }
    function drawSwingLeaf(E, o, t, on, S) {
      const { v, dx } = leafVG(E, o, t), hc = E.hc, L = E.L;
      if (!on) { E.G.setAttribute("opacity", 0); if (E.under) E.under.setAttribute("opacity", 0); return; }
      let pt, C2, shade = 1, edgeQ = null;
      if (E.M) {
        const M = E.M, C3 = M.at(v), bil = (u, w) => { const a = [0, 1, 2].map((j) => C3[0][j] + (C3[1][j] - C3[0][j]) * u), b = [0, 1, 2].map((j) => C3[3][j] + (C3[2][j] - C3[3][j]) * u); return [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * w); };
        pt = (u, w) => { const p = M.pr(bil(u, w)); return [p[0] + dx, p[1]]; };
        // the face's light by its angle to the camera, and the free edge's thickness face on the far side
        const e1 = [0, 1, 2].map((j) => C3[1][j] - C3[0][j]), e2 = [0, 1, 2].map((j) => C3[3][j] - C3[0][j]);
        let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const nl = Math.hypot(...n) || 1; n = n.map((q) => q / nl);
        const ctr = bil(0.5, 0.5), vd = [0, 1, 2].map((j) => M.cam[j] - ctr[j]), vl = Math.hypot(...vd) || 1, cosv = (n[0] * vd[0] + n[1] * vd[1] + n[2] * vd[2]) / vl;
        shade = 0.74 + 0.26 * Math.abs(cosv);
        const th = (L.thick ?? 0.05) * M.H3, sgn = cosv > 0 ? -1 : 1, off = n.map((q) => q * th * sgn);
        const fr = [0, 1, 2, 3].filter((i) => hc[i] !== i), pp = (P) => { const p = M.pr(P); return [p[0] + dx, p[1]]; };
        if (fr.length === 2) { const [a, b] = fr.map((i) => C3[i]); edgeQ = [pp(a), pp(b), pp(a.map((q, j) => q + off[j])).slice(), pp(b.map((q, j) => q + off[j]))]; edgeQ = [edgeQ[0], edgeQ[1], edgeQ[3], edgeQ[2]]; }
        C2 = C3.map(pp);
      } else {
        const cur = E.ell(v).map((p) => [p[0] + dx, p[1]]);
        C2 = cur; pt = (u, w) => lpg(lpg(cur[0], cur[1], u), lpg(cur[3], cur[2], u), w);
        shade = 0.78 + 0.22 * Math.cos(Math.min(1, v) * Math.PI / 2);
      }
      if (!C2.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) { E.G.setAttribute("opacity", 0); return; }
      E.G.setAttribute("opacity", 1);
      if (E.under) E.under.setAttribute("opacity", v > 0.002 ? 1 : 0);
      const face = shadeHex(E.col, shade);
      E.body.setAttribute("fill", face); E.bars.setAttribute("fill", face);
      E.edge.setAttribute("d", edgeQ ? `M${edgeQ.map(P2g).join(" L")} Z` : "M0,0");
      const poly = (pts) => `M${pts.map(P2g).join(" L")} Z `, rect = (u0, u1, w0, w1) => poly([pt(u0, w0), pt(u1, w0), pt(u1, w1), pt(u0, w1)]);
      // the leaf's own proportions (bars stay round-ish whatever its width): frame / bar sizes from its height
      const Wpx = (Math.hypot(...[0, 1].map((j) => E.Q[1][j] - E.Q[0][j])) + Math.hypot(...[0, 1].map((j) => E.Q[2][j] - E.Q[3][j]))) / 2, Hpx = (Math.hypot(...[0, 1].map((j) => E.Q[3][j] - E.Q[0][j])) + Math.hypot(...[0, 1].map((j) => E.Q[2][j] - E.Q[1][j]))) / 2;
      const asp = Hpx / Math.max(1, Wpx), fv = L.frame ?? 0.05, fu = Math.min(0.2, fv * asp), freeU = hc[1] === 1 ? 0 : 1;
      let body = "", bars = "", lines = "", hard = "";
      if (E.look === "bars" || E.look === "grille") {
        body = poly([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)]) + poly([pt(fu, fv), pt(1 - fu, fv), pt(1 - fu, 1 - fv), pt(fu, 1 - fv)]);
        const n = L.bars ?? clamp(Math.round(6 / asp), 3, 16), bw = (L.bar ?? 0.018) * asp, rh = L.bar ?? 0.018;
        for (let k = 1; k <= n; k++) { const u = fu + ((1 - 2 * fu) * k) / (n + 1); bars += rect(u - bw, u + bw, fv - 0.002, 1 - fv + 0.002); if (L.spikes) bars += poly([pt(u - bw * 1.6, 0), pt(u, -0.09), pt(u + bw * 1.6, 0)]); }
        const rails = L.rails ?? (E.look === "grille" ? [0.25, 0.5, 0.75] : [0.5]);
        for (const r of rails) bars += rect(fu - 0.002, 1 - fu + 0.002, r - rh, r + rh);
      } else {
        body = poly([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)]);
        if (E.look === "planks") {
          const n = L.planks ?? clamp(Math.round(5 / asp * 1.4), 3, 9);
          for (let k = 1; k < n; k++) lines += `M${P2g(pt(k / n, 0.02))} L${P2g(pt(k / n, 0.98))} `;
          for (const r of L.rails ?? [0.17, 0.83]) bars += rect(0.03, 0.97, r - 0.045, r + 0.045);
          if (L.brace !== false) bars += poly([pt(freeU ? 0.06 : 0.94, 0.79), pt(freeU ? 0.16 : 0.84, 0.83), pt(freeU ? 0.94 : 0.06, 0.21), pt(freeU ? 0.84 : 0.16, 0.17)]);
        } else { // iron: a plate with a raised border (inset line) and two straps
          const iu = Math.min(0.12, 0.05 * asp);
          lines += poly([pt(iu, 0.05), pt(1 - iu, 0.05), pt(1 - iu, 0.95), pt(iu, 0.95)]);
          for (const r of L.rails ?? [0.22, 0.78]) hard += rect(0, 1, r - 0.03, r + 0.03);
        }
      }
      // the latch on the free edge, two hinge knuckles on the hinge edge (only for side hinges)
      if (hc[0] === hc[3]) {
        const hu = 1 - freeU, du = Math.min(0.06, 0.05 * asp);
        if (L.latch !== false) hard += rect(freeU ? 1 - 3 * du : 0.6 * du, freeU ? 1 - 0.6 * du : 3 * du, 0.45, 0.55);
        for (const w of [0.14, 0.86]) hard += rect(hu ? 1 - du * 0.9 : -du * 0.15, hu ? 1 + du * 0.15 : du * 0.9, w - 0.035, w + 0.035);
      }
      E.body.setAttribute("d", body || "M0,0"); E.bars.setAttribute("d", bars || "M0,0"); E.lines.setAttribute("d", lines || "M0,0"); E.hard.setAttribute("d", hard || "M0,0");
      if (E.archP) { const ap = E.archUV.map(([u, w]) => pt(u, w)); E.archP.setAttribute("points", growG(ap, E.sw).map(P2g).join(" ")); E.archLine.setAttribute("points", ap.map(P2g).join(" ")); }
      for (const h of E.cut || []) h.setAttribute("opacity", v > 0.001 ? 1 : 0);
      // sorted with the actors at the leaf's moving foot line (the mean of its bottom edge) — `z` fixes it
      o._z = o.z ?? E.D.z ?? (C2[2][1] + C2[3][1]) / 2 - 0.5;
      E.v = v;
    }
    OBJ.swing_leaf = { make: makeSwingLeaf, draw: drawSwingLeaf };

    // ---------------------------------------------------------------- 2. hinge gap + follow (plate leaves painted closed)
    const FIGK = { hand: 0.16, head: 0.26, body: 0.42 };
    const doorOkG = (E) => !!(E && E.plateDoor && !E.po51 && E.D && E.D.kind === "leaf" && E.D.painted !== "open" && Array.isArray(E.D.open) && Array.isArray(E.D.quad));
    function gapThetaG(E, o) { // the open value (θ / 90°) at which the free edge's midpoint stands `gap` px off its closed place
      const D = E.D, Q = D.quad, S = o._stage, hc = HOFg[D.hinge || "left"], fr = [0, 1, 2, 3].filter((i) => hc[i] !== i), ell = ellipse2(Q, D.open, D.hinge || "left");
      const mid = (C) => [(C[fr[0]][0] + C[fr[1]][0]) / 2, (C[fr[0]][1] + C[fr[1]][1]) / 2], m0 = mid(Q);
      let g = o.gap; if (typeof g === "string") { const yb = Math.max(Q[2][1], Q[3][1]), xb = (Q[2][0] + Q[3][0]) / 2; g = (FIGK[g] ?? 0.16) * 100 * scaleAt(S.plate, yb, xb); }
      if (!(g > 0)) return null;
      const ch = (v) => { const m = mid(ell(v)); return Math.hypot(m[0] - m0[0], m[1] - m0[1]); };
      if (ch(1) <= g) return 1;
      let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (ch(m) < g) lo = m; else hi = m; }
      return (lo + hi) / 2;
    }
    const remapG = (v, vth, vg) => (v <= 0 || v >= 1 || vth <= vg ? v : v < vg ? (vth * v) / vg : vth + ((1 - vth) * (v - vg)) / (1 - vg));
    const H0g = OBJ.hinge;
    if (H0g && H0g.make && H0g.draw) {
      OBJ.hinge = {
        ...H0g,
        make(g, o, id) {
          const E = H0g.make(g, o, id);
          if ((o.gap != null || o.follow) && doorOkG(E)) Object.defineProperty(E, "_g45", { value: { follow: o.follow !== false, gapAt: o.gapAt ?? 0.1, vth: undefined, movers: [] }, configurable: true, enumerable: false, writable: true });
          return E;
        },
        draw(E, o, t, on, S) {
          const G = E && E._g45; if (!G) return H0g.draw(E, o, t, on, S);
          if (G.vth === undefined) G.vth = o.gap != null ? gapThetaG(E, o) : null;
          const k0 = o.open, v0 = keyAt(k0, t, 0), v = G.vth != null ? remapG(v0, G.vth, G.gapAt) : v0;
          let r; o.open = v; try { r = H0g.draw(E, o, t, on, S); } finally { o.open = k0; }
          if (G.movers.length) {
            const D = E.D, Q = D.quad, cur = ellipse2(Q, D.open, D.hinge || "left")(clamp(v, 0, D.flat ? 2 : 1)), dx = shakeDxG(o, t), C = cur.map((p) => [p[0] + dx, p[1]]), tris = [[0, 1, 3], [1, 2, 3]], show = on && v > 0.001;
            for (const M of G.movers) {
              M.g.setAttribute("opacity", show ? 1 : 0);
              if (M.hole) M.hole.setAttribute("opacity", show ? 1 : 0);
              if (!show) continue;
              M.pieces.forEach((p, k) => { const T = tris[k]; p.poly.setAttribute("points", growG(T.map((i) => C[i]), 0.7).map(P2g).join(" ")); p.a.setAttribute("transform", affG(T.map((i) => Q[i]), T.map((i) => C[i]))); });
            }
          }
          return r;
        },
      };
    }
    // the occluders that hold the painted leaf get its closed quad cut out and a copy riding the leaf (registered after doors51: runs after it)
    HOOKS.onMount("e045g_follow", {
      post(S) {
        // swing_leaf: sortable with the actors (unless layer back / front); its named `cuts` lose the closed quad while it is open
        for (const ob of S.objs || []) if (ob.o.type === "swing_leaf" && ob.o.layer !== "back" && !ob.o.front) ob.sortable = true;
        if (!S.fg || !S.fg.length) return;
        const svg = S.back && S.back.parentNode; if (!svg) return;
        let defs = null, n = 0; const sid = String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "");
        const dfs = () => (defs ||= el("defs", {}, svg));
        const own = new Map(); // fg → { inner, mask }
        const split = (f) => { // the occluder's own clip + mask move to an inner group, so a moving copy can live beside it in f.g (same z)
          let s = own.get(f); if (s) return s;
          const inner = el("g", {}, null), kids = [...(f.g.childNodes || f.g.children || [])];
          for (const c of kids) inner.appendChild(c);
          for (const a of ["clip-path", "mask"]) { const v = f.g.getAttribute(a); if (v) { inner.setAttribute(a, v); f.g.removeAttribute(a); } }
          f.g.appendChild(inner); s = { inner, mask: null }; own.set(f, s); return s;
        };
        const hole = (f, s, pts) => { // our own mask hole when motion 51 did not cut this occluder
          if (!s.mask && !s.inner.getAttribute("mask")) { const mid = `${sid}g45m${n++}`; s.mask = el("mask", { id: mid, maskUnits: "userSpaceOnUse", x: -400, y: -400, width: 2720, height: 1880 }, dfs()); el("rect", { x: -400, y: -400, width: 2720, height: 1880, fill: "#fff" }, s.mask); s.inner.setAttribute("mask", `url(#${mid})`); }
          return s.mask ? el("polygon", { points: growG(pts, 1.5).map(P2g).join(" "), fill: "#000", opacity: 0 }, s.mask) : null;
        };
        for (const ob of S.objs) {
          const o = ob.o, E = ob.E;
          if (o.type === "swing_leaf" && E && o.cuts && o.cuts !== false) {
            for (const f of S.fg) { if (!f.g || f.id == null || ![].concat(o.cuts).includes(f.id)) continue; const s = split(f), h = hole(f, s, E.Q); if (h) (E.cut ||= []).push(h); }
            continue;
          }
          const G = E && E._g45; if (!G || !G.follow || o.cuts === false || E.D.cuts === false) continue;
          const D = E.D, Q = D.quad, hc = HOFg[D.hinge || "left"], dz = o.z ?? D.z ?? Math.max(...[0, 1, 2, 3].filter((i) => hc[i] === i).map((i) => Q[i][1]));
          const named = new Set([].concat(o.cuts || [], D.cuts || [])), cz = o.cutZ ?? D.cutZ ?? 40, ctr = Q.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0]);
          const url = (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", S.plate), tint = S.shot.stage.tint;
          for (const f of S.fg) {
            if (!f.poly || !f.g) continue;
            const byName = f.id != null && named.has(f.id), inPlane = f.z != null && Math.abs(f.z - dz) <= cz;
            if (!byName && !(named.size === 0 && inPlane)) continue;
            if (!byName && !(inPoly(f.poly, ctr[0], ctr[1]) || Q.some((p) => inPoly(f.poly, p[0], p[1])))) continue;
            const s = split(f), hl = hole(f, s, Q);
            // the copy: two triangles of the leaf, each the occluder (its polygon ∩ the closed quad, in plate space) mapped onto the moving corners
            const k = n++, cpO = el("clipPath", { id: `${sid}g45o${k}` }, dfs()); el("polygon", { points: f.poly.map(P2g).join(" ") }, cpO);
            const cpQ = el("clipPath", { id: `${sid}g45q${k}` }, dfs()); el("polygon", { points: (D.arch ? archUVg(D.arch).map(([u, w]) => lpg(lpg(Q[0], Q[3], w), lpg(Q[1], Q[2], w), u)) : Q).map(P2g).join(" ") }, cpQ);
            const mg = el("g", { opacity: 0 }, f.g), pieces = [];
            for (let j = 0; j < 2; j++) {
              const cpT = el("clipPath", { id: `${sid}g45t${k}_${j}` }, dfs()), poly = el("polygon", { points: "0,0" }, cpT);
              const gt = el("g", { "clip-path": `url(#${sid}g45t${k}_${j})` }, mg), a = el("g", {}, gt), go = el("g", { "clip-path": `url(#${sid}g45o${k})` }, a), gq = el("g", { "clip-path": `url(#${sid}g45q${k})` }, go);
              el("image", { href: url, x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, gq);
              if (tint) S.fgTint.push(el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: tint.color || "#06142a", opacity: tint.alpha ?? 0.35 }, gq));
              pieces.push({ poly, a });
            }
            G.movers.push({ g: mg, pieces, hole: hl });
          }
        }
      },
    });

    // ---------------------------------------------------------------- foley (pipeline/h2/foley.mjs) + planners' helper
    function eventsG(S) {
      const out = [];
      for (const ob of S.objs || []) {
        const o = ob.o, E = ob.E; if (!o || o.type !== "swing_leaf" || !E) continue;
        const metal = E.look !== "planks", x = (E.Q[0][0] + E.Q[1][0] + E.Q[2][0] + E.Q[3][0]) / 4, key = o.id || o.door || "leaf";
        const K = (Array.isArray(o.open) ? o.open : []).filter((k) => Array.isArray(k) && typeof k[0] === "number").sort((a, b) => a[0] - b[0]);
        for (let i = 1; i < K.length; i++) {
          const [ta, va] = K[i - 1], [tb, vb] = K[i];
          if (vb - va > 0.12 && va < 0.1) { out.push({ T: ta, g: metal ? "door-open-metal" : "door-open", vol: 0.65, x, why: `${key} swings open`, key: `${key}_open_${ta}` }); if (tb - ta > 0.45) out.push({ T: ta + 0.12, g: "cp-creak", vol: 0.4, x, why: `${key} creaks`, key: `${key}_creak_${ta}` }); }
          if (va - vb > 0.12 && vb < 0.05) { const fast = tb - ta < 0.35; out.push({ T: fast ? tb : tb - 0.05, g: fast ? (metal ? "door-slam-metal" : "door-slam") : "door-close", vol: fast ? 0.85 : 0.6, x, why: `${key} ${fast ? "slams" : "shuts"}`, key: `${key}_shut_${tb}` }); }
        }
        const P = E.push;
        if (P && !E.pushLocked && P.to - P.v0 > 0.1) {
          out.push({ T: P.at, g: metal ? "door-open-metal" : "door-open", vol: 0.65, x, why: `${key} pushed open`, key: `${key}_push` });
          out.push({ T: P.at + 0.1, g: "cp-creak", vol: 0.42, x, why: `${key} hinge creak`, key: `${key}_pcreak` });
          if (metal && (E.look === "bars" || E.look === "grille") && P.to >= 0.8 && P.dur <= 0.9) out.push({ T: P.at + P.dur * 0.92, g: "grate-clang", vol: 0.55, x, why: `${key} swings to its stop`, key: `${key}_stop` });
        }
        for (const [a, d] of E.locked) for (let T = a; T < a + d - 0.05; T += 0.6) out.push({ T, g: metal ? "lk-gate-rattle" : "lk-rattle", vol: 0.6, x, why: `${key} rattles (locked)`, key: `${key}_lock_${T.toFixed(2)}` });
        for (const [a] of o.shake || []) out.push({ T: a, g: metal ? "cp-rattle-metal" : "cp-creak", vol: 0.5, x, why: `${key} shakes`, key: `${key}_shake_${a}` });
      }
      return out.filter((e) => Number.isFinite(e.T)).sort((a, b) => a.T - b.T);
    }
    window.H2Stage.E045G = { events: eventsG, lift3, gapTheta: gapThetaG, leafV: leafVG };
  }
