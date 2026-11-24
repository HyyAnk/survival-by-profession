  // ================================================================ H2-E039 ENGINE PASS C · PAINTED FALLS (stage, 2026-11-24)
  // The owner's bar for the Day 49 stacks / the Day 47 crane drop: "it must look like the painted world, not flat clip-art over it".
  // So the falling things ARE the painting: a piece of the plate (or of a twin plate) is cut along a traced outline
  // (pipeline/h2/plate_cutout.py: the difference between a plate and its CLEAN twin) and moved in the plate's own 3-D camera; the
  // clean twin shows through where it was. Guide: pipeline/h2/guide/set-pieces.md "H2-E039 pass C: painted falls". Opt-in by name
  // only (no motion level): OBJ plate_tip (a painted wall / stack tips over its foot line, comes apart, lands, dust rolls; crowd kill
  // wave `crush: "<plate_tip id>"`) · OBJ plate_piece (a painted thing on a crane hook let go / a painted cabin folding flat) ·
  // vehicle kind forklift with `mesh: true` (3-D, the motion-24 kit) · H2Stage.E039C (foley events, chained into H2Stage.E039B.events).
  {
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pt = (p) => f1(p[0]) + "," + f1(p[1]);
    const hidC = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const rndC = (s) => (hash(String(s)) % 100003) / 100003;
    const guardC = (k) => { if (OBJ[k]) throw new Error("H2 stage: E039 pass C object name taken: " + k); };
    const urlC = (id) => (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", id);
    const polyD = (q) => (q && q.length ? "M" + q.map(pt).join("L") + "Z" : "M0,0");
    const circC = (c, rx, ry) => `M${f1(c[0] - rx)},${f1(c[1])} a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(-2 * rx)},0 Z`;
    const uidC = (id, tag) => String(id || tag).replace(/[^a-zA-Z0-9_-]/g, "") + tag;
    const kvC = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
    const sm3 = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };
    const poolC = (E, key, g, list) => {
      const P = E[key] || (E[key] = []);
      list.forEach((q, i) => { let p = P[i]; if (!p) { p = el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, g); P.push(p); } p.setAttribute("d", q.d || "M0,0"); p.setAttribute("fill", q.fill || "none"); p.setAttribute("stroke", q.stroke || "none"); p.setAttribute("stroke-width", f1(q.sw || 0)); p.setAttribute("opacity", f3(q.op ?? 1)); });
      for (let i = list.length; i < P.length; i++) P[i].setAttribute("opacity", 0);
    };
    const defsC = (S) => S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg));
    const clipC = (S, id, d) => { const cp = el("clipPath", { id, clipPathUnits: "userSpaceOnUse" }, defsC(S)); el("path", { d }, cp); return `url(#${id})`; };
    const blurC = (S, E, g, sd, key) => { if (E["_bl" + key]) return; E["_bl" + key] = true; try { const id = E.uid + key, f = el("filter", { id, x: "-50%", y: "-50%", width: "200%", height: "200%" }, defsC(S)); el("feGaussianBlur", { stdDeviation: f1(sd) }, f); g.setAttribute("filter", `url(#${id})`); } catch (e) { /* validator DOM */ } };
    // sortable with extra layers (one per piece): the object's own group = the clean twin under everything (z very low)
    const sortC = (S, o, ob) => { if (!ob || ob._c39) return; ob._c39 = true; ob.sortable = true; if (ob.g.parentNode) try { ob.g.parentNode.removeChild(ob.g); } catch (e) { /* */ } };
    const obOf = (S, o) => (S && S.objs ? S.objs.find((x) => x.o === o) : null);
    const frontC = (S, g) => { if (S && S.front && g.parentNode !== S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ } };
    // a 2-D affine [a, b, c, d, e, f] (SVG matrix) that maps 3 or 4 source points onto destination points (least squares)
    function affC(src, dst) {
      const n = src.length; let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0; const bx = [0, 0, 0], by = [0, 0, 0];
      for (let i = 0; i < n; i++) { const [x, y] = src[i], [u, v] = dst[i]; sxx += x * x; sxy += x * y; sx += x; syy += y * y; sy += y; bx[0] += x * u; bx[1] += y * u; bx[2] += u; by[0] += x * v; by[1] += y * v; by[2] += v; }
      const M = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]];
      const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      const D = det(M); if (Math.abs(D) < 1e-9) return [1, 0, 0, 1, 0, 0];
      const solve = (b) => [0, 1, 2].map((c) => det(M.map((row, r) => row.map((v, k) => (k === c ? b[r] : v)))) / D);
      const [a, c, e] = solve(bx), [b, d, f] = solve(by);
      return [a, b, c, d, e, f];
    }
    const matC = (m) => `matrix(${m.map((v) => (Number.isFinite(v) ? Math.round(v * 10000) / 10000 : 0)).join(",")})`;
    const dustCols = (c) => [c, shadeHex(c, 1.14), shadeHex(c, 0.86)];

    // ---------------------------------------------------------------- the plate's 3-D camera (metres): horizon yh, camera height Hc, focal F
    // From the plate's ground (scaleAt: the shot's grounds or plates_meta) at two foot lines: the scale is linear in y and reaches 0 at the
    // horizon. `horizon` / `eye` (m) / `focal` (px, 1800 as the motion-24 vehicles) override.
    function camC(o, S, ya, yb) {
      if (o._cam39c && o._cam39c.S === S) return o._cam39c.C;
      const kAt = (y) => scaleAt(S ? S.plate : null, y) * 100 / 1.8;
      let y1 = ya, y2 = Math.abs(yb - ya) > 40 ? yb : ya + 160, k1 = kAt(y1), k2 = kAt(y2), yh = null, Hc = null;
      if (o.horizon != null) { yh = o.horizon; Hc = o.eye ?? (y1 - yh) / Math.max(1e-3, k1); }
      else if (Math.abs(k2 - k1) > 1e-3) { yh = y1 - (k1 * (y2 - y1)) / (k2 - k1); Hc = (y1 - yh) / k1; }
      if (!(Hc > 0.4 && Hc < 14) || !(y1 - yh > 20)) { Hc = o.eye ?? 1.7; yh = y1 - k1 * Hc; }
      if (o.eye != null && o.horizon == null) { Hc = o.eye; yh = y1 - k1 * Hc; }
      const C = { F: o.focal ?? 1800, yh, Hc, cx: 960 };
      hidC(o, "_cam39c", { S, C }); return C;
    }
    const toWC = (C, p) => { const dy = Math.max(0.5, p[1] - C.yh), D = (C.F * C.Hc) / dy; return [((p[0] - C.cx) * D) / C.F, 0, D]; };
    const PJC = (C, P) => { const D = Math.max(0.4, P[2]); return [C.cx + (C.F * P[0]) / D, C.yh + (C.F * (C.Hc - P[1])) / D]; };
    const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
    const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const nrm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const rotAx = (v, a, th) => { const c = Math.cos(th), s = Math.sin(th); return add3(add3(mul3(v, c), mul3(crs3(a, v), s)), mul3(a, dot3(a, v) * (1 - c))); };

    // ================================================================ 1. plate_tip — a painted wall / stack tips over its foot line
    // OBJ plate_tip { id, poly | polys (stage px: the painted thing's outline — plate_cutout.py), foot: [[x, y] near end, [x, y] far end] (its
    //   foot line on the ground: the edge it tips over), plate? (the picture it is cut from: the shot's plate), cover?: "<clean twin>" | false
    //   (that twin, clipped to the outline, shows where the thing was — from the first move), patch?: [[x, y]…] (a region shown from the cover
    //   twin from the start: a painted detail the code replaces, e.g. painted forks), h? (m, 5: the layer bands = h / layers; read it off the
    //   painting), layers? (5), block? (m, 4.5: the wall comes apart in blocks of this length along the foot line) | blocks?: n,
    //   t (the first block starts to go), order?: "far" | "near" | [block indices] ("far": the far end first, the run comes at the camera),
    //   gap? (s, 0.2 between blocks), lean? (s, 0.55: the creak), dur? (s, 1.05: the fall), angle? (deg, 84: the top layer's rest angle),
    //   brk? (deg, 28: past it the layers come apart), away?: m (tips AWAY from the camera about its back edge, m behind the foot line: pushed
    //   from the front — the forklift), dir?: 1 | −1 (force the side), dust? (s, 5) | false, dustColor? ("#77766f"), shake?: px (4) | false,
    //   fade?: [t, dur] (the pieces + the cover fade out: pair with a plate_fade to the fallen twin at the same time, under the dust),
    //   shade? (0.3: the pieces darken as they turn), horizon? / eye? / focal? (the camera; default from the ground), land?: "<fallen twin>"
    //   (each block's landing footprint — across the lane `landReach` m (h × 1.15), `heap` m high (2.6), + where it stood up to `stub` m (2.2:
    //   above that the cover's sky stays) — shows that twin's
    //   painted heap from the landing, soft-edged (`landFeather` px, 16), dropping in with a small settle; the block's pieces fade out as they
    //   hit (`keep: true` keeps them): a painted face lying flat reads as a smear, the twin paints the wrecks in volume), reveal?: [{ t, poly,
    //   dur? (0.3), drop? (px) } | t omitted = the last landing + `after`] (more regions of the land twin: a caved roof), rest? (deg, 30: the low layers' rest angle),
    //   veil? (0.3 | false: the dust veil over the `fade`), dustMax? (px, 230: the biggest puff), dustBlur? (px, 12), landAt? (deg, 62: the
    //   pieces fade out from this angle when `land` is set) }
    // The pieces are the painting itself: no line art is added; the layers separate past `brk`, the low layers rest steep against the
    // foot, the high ones land flatter and farther (a heap two deep), bounce, settle; dust rolls up off every landing and along the floor.
    // Crowd kill wave `crush: "<plate_tip id>" | true` (as the motion-18 / pass-B `crush`): a member under a block that comes down is flattened
    // when its top passes head height; with `fade` the crushed fade out with the pieces (under the heap of the fallen twin).
    guardC("plate_tip");
    function ptGeo(o, S) {
      if (o._ptg && o._ptg.S === S) return o._ptg.G;
      const A = (o.foot && o.foot[0]) || [600, 800], B = (o.foot && o.foot[1]) || [900, 650];
      const C = camC(o, S, Math.max(A[1], B[1]), Math.min(A[1], B[1]));
      const FA = toWC(C, A), FB = toWC(C, B), ax0 = nrm3(sub3(FB, FA)), O = [0, C.Hc, 0];
      let nc = [ax0[2], 0, -ax0[0]]; const toO = sub3(O, FA); if (dot3(nc, [toO[0], 0, toO[2]]) < 0) nc = mul3(nc, -1); // horizontal normal toward the camera
      if (o.dir) { const sx = Math.sign(PJC(C, add3(FA, nc))[0] - A[0]) || 1; if (sx !== o.dir) nc = mul3(nc, -1); }
      const away = o.away ? +o.away : 0, T = away ? mul3(nc, -1) : nc, Q = away ? add3(FA, mul3(nc, -away)) : FA;
      let ax = ax0; if (dot3(crs3(ax, [0, 1, 0]), T) < 0) ax = mul3(ax, -1);
      // lift a screen point onto the thing's face (the vertical plane through the foot line)
      const lift = (p) => { const r = [(p[0] - C.cx) / C.F, -(p[1] - C.yh) / C.F, 1], n = nc, den = dot3(n, r); if (Math.abs(den) < 1e-6) return null; const s = dot3(n, sub3(FA, O)) / den; return s > 0 ? add3(O, mul3(r, s)) : null; };
      const polys = (o.polys || (o.poly ? [o.poly] : [])).filter((q) => Array.isArray(q) && q.length > 2);
      // the extent along the axis + up: blocks × layers
      let s0 = Infinity, s1 = -Infinity, ytop = 0, ylow = 0;
      for (const q of polys) for (const p of q) { const P = lift(p); if (!P) continue; const s = dot3(sub3(P, FA), ax0); s0 = Math.min(s0, s); s1 = Math.max(s1, s); ytop = Math.max(ytop, P[1]); ylow = Math.min(ylow, P[1]); }
      if (!Number.isFinite(s0)) { s0 = 0; s1 = 1; }
      const H = o.h ?? Math.max(2, Math.min(ytop, 9)), nL = Math.max(1, Math.round(o.layers ?? 5));
      const nB = Math.max(1, Math.round(o.blocks ?? Math.ceil((s1 - s0) / (o.block ?? 4.5))));
      const blocks = []; for (let i = 0; i < nB; i++) blocks.push([s0 + ((s1 - s0) * i) / nB - (i ? 0 : 0.5), s0 + ((s1 - s0) * (i + 1)) / nB + (i === nB - 1 ? 0.5 : 0)]);
      const wpt = (s, h) => add3(add3(FA, mul3(ax0, s)), [0, h, 0]);
      const G = { C, A, B, FA, FB, ax0, ax, nc, T, Q, away, lift, polys, H, nL, nB, blocks, wpt, O, ytop, ylow };
      hidC(o, "_ptg", { S, G }); return G;
    }
    const ptOrder = (o, G) => { const n = G.nB, ids = Array.from({ length: n }, (_, i) => i); if (Array.isArray(o.order)) return o.order.filter((i) => i >= 0 && i < n).concat(ids.filter((i) => !o.order.includes(i))); return o.order === "near" ? ids : ids.reverse(); };
    function ptStart(o, G, b) { const ord = ptOrder(o, G), k = ord.indexOf(b); return (o.t ?? 0) + Math.max(0, k) * (o.gap ?? 0.2); }
    const ptLean = (o) => o.lean ?? 0.55, ptDur = (o) => o.dur ?? 1.05;
    const ptLand = (o, G, b) => ptStart(o, G, b) + ptLean(o) + ptDur(o);
    function ptTheta(o, G, b, t) { // the block's column angle (deg)
      const t0 = ptStart(o, G, b); if (t < t0) return 0; const u = t - t0, L = ptLean(o), Dd = ptDur(o), top = o.angle ?? 84;
      if (u < L) { const v = u / L; return 3.5 * sm3(v) + 0.7 * Math.sin(u * 29) * v; }
      const w = (u - L) / Dd; return w < 1 ? 3.5 + (top + 6 - 3.5) * w * w : top + 6; // gravity: slow start, fast end
    }
    function ptThetaInv(o, G, b, th) { const t0 = ptStart(o, G, b), top = o.angle ?? 84; if (th <= 3.5) return t0 + ptLean(o) * clamp(th / 3.5, 0, 1); return t0 + ptLean(o) + ptDur(o) * Math.sqrt(clamp((th - 3.5) / (top + 6 - 3.5), 0, 1)); }
    // one piece's 3-D motion at t: the transform of a world point of the piece (block b, layer j)
    function ptPieceT(o, G, b, j, t) {
      const thC = ptTheta(o, G, b, t), brk = o.brk ?? 28, top = o.angle ?? 84, sd = (o.seed ?? o.id ?? "pt") + ":" + b + ":" + j, r1 = rndC(sd + "a"), r2 = rndC(sd + "b"), r3 = rndC(sd + "c");
      const jn = G.nL > 1 ? j / (G.nL - 1) : 1, rest = Math.min(top, (o.rest ?? 30) + 32 * jn + (r2 - 0.5) * 10); // the slabs rest leaning on each other: low layers steep against the foot, high ones flatter, farther (never flat: a painting lying flat reads as a smear)
      let th = o.land && o.keep !== true ? thC : Math.min(thC, rest);
      const w = thC > brk ? Math.pow(clamp((thC - brk) / (top + 6 - brk), 0, 1), 1.6) : 0;
      const land = ptLand(o, G, b), u = t - land;
      const ka = G.away ? 0.3 : 1, spin = w * (r1 - 0.5) * 22 * (0.4 + jn) * ka, drift = w * (r3 - 0.5) * 0.9 * ka, sep = w * (0.25 + 0.55 * jn) * (1 + j * 0.15) * (G.away ? 0.15 : 1), out = w * (0.2 + 1.3 * jn * jn) * ka; // a stack pushed over away from the lens goes as one column (no fling up)
      const bounce = u > 0 ? Math.abs(Math.sin(u * 13 + r2 * 2)) * Math.exp(-u * 6.5) * (0.12 + 0.3 * jn) : 0;
      const thR = th * D2R, Q = G.Q, ax = G.ax, upR = rotAx([0, 1, 0], ax, thR), Tr = G.T;
      return (P) => {
        let v = rotAx(sub3(P, Q), ax, thR);
        let W = add3(Q, v);
        // the layers come apart: up along the column, out toward the fall, a little along the wall, a spin about its own middle
        W = add3(W, add3(add3(mul3(upR, sep), mul3(Tr, out)), mul3(G.ax0, drift)));
        return { W, spin, bounce };
      };
    }
    OBJ.plate_tip = {
      make(g, o, id) {
        const E = { uid: uidC(id || o.id, "pt"), G: el("g", {}, g), pieces: [], layers: [] };
        E.cov = el("g", {}, E.G); E.landG = el("g", {}, E.G); E.patchG = el("g", {}, E.G); E.dust = el("g", {}, null); E.deb = el("g", {}, null); E.lands = [];
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const G = ptGeo(o, S), ob = obOf(S, o);
        if (ob && !ob._c39) { sortC(S, o, ob); ob.E.layers = E.layers; }
        hidC(o, "_z", -1e6 + 1);
        frontC(S, E.dust); frontC(S, E.deb);
        const src = o.plate || S.plate, cv = o.cover;
        // build once: the clip paths (the outline in source px; one quad per piece), one image per piece, the cover
        if (!E.built) {
          E.built = true;
          const pd = G.polys.map(polyD).join(" ");
          E.polyClip = clipC(S, E.uid + "P", pd);
          if (cv) { const cg = el("g", { "clip-path": E.polyClip }, E.cov); el("image", { href: urlC(cv), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, cg); }
          if (cv && Array.isArray(o.patch) && o.patch.length > 2) { const pg = el("g", { "clip-path": clipC(S, E.uid + "Q", polyD(o.patch)) }, E.patchG); el("image", { href: urlC(cv), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, pg); }
          const BB = (() => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of G.polys) for (const p of q) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; })();
          const inPoly = (p) => G.polys.some((q) => { let c = false; for (let i = 0, k = q.length - 1; i < q.length; k = i++) { const a = q[i], b = q[k]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) c = !c; } return c; });
          // the landing: where each block comes down, the FALLEN twin's painted heap shows (a soft-edged patch revealed at the landing)
          if (o.land) {
            const R = o.landReach ?? G.H * 1.15, hp = o.heap ?? 2.6, mkL = (q, t0, dur, drop, key, wallQ) => {
              const id = E.uid + "L" + key, mk = el("mask", { id, maskUnits: "userSpaceOnUse", x: -300, y: -300, width: 2600, height: 1700 }, defsC(S));
              const fid = id + "f", fe = el("filter", { id: fid, x: "-30%", y: "-30%", width: "160%", height: "160%" }, defsC(S)); el("feGaussianBlur", { stdDeviation: f1(o.landFeather ?? 16) }, fe);
              const mg = el("g", { filter: `url(#${fid})` }, mk); el("path", { d: polyD(q), fill: "#fff" }, mg);
              if (wallQ) { const wg = el("g", { "clip-path": E.polyClip }, mg); el("path", { d: polyD(wallQ), fill: "#fff" }, wg); } // where the block stood: only inside the cut
              const g2 = el("g", { mask: `url(#${id})`, opacity: 0 }, E.landG), gi = el("g", {}, g2); el("image", { href: urlC(o.land), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, gi);
              E.lands.push({ g: g2, gi, t0, dur, drop });
            };
            for (let b = 0; b < G.nB; b++) {
              const [sa, sb] = G.blocks[b], P3 = []; for (const s of [sa - 0.3, sb + 0.3]) for (const d of [-0.4, R]) for (const h of [0, hp]) P3.push(add3(add3(G.wpt(s, 0), mul3(G.T, d)), [0, h, 0]));
              const q = hullC(P3.filter((W) => W[2] > 0.5).map((W) => PJC(G.C, W))), wq = [G.wpt(sa - 0.3, Math.min(-0.3, G.ylow - 0.3)), G.wpt(sb + 0.3, Math.min(-0.3, G.ylow - 0.3)), G.wpt(sb + 0.3, o.stub ?? 2.2), G.wpt(sa - 0.3, o.stub ?? 2.2)].map((W) => PJC(G.C, W));
              if (q.length > 2) mkL(q, ptLand(o, G, b) - 0.04, o.landFade ?? 0.28, Math.max(6, 0.5 * G.C.F / Math.max(1, toWC(G.C, PJC(G.C, G.wpt((sa + sb) / 2, 0)))[2])), "b" + b, wq);
            }
            const lastL = Math.max(...Array.from({ length: G.nB }, (_, b) => ptLand(o, G, b)));
            (o.reveal || []).forEach((rv, i) => { if (rv && Array.isArray(rv.poly) && rv.poly.length > 2) mkL(rv.poly, rv.t ?? lastL + (rv.after ?? 0), rv.dur ?? 0.3, rv.drop ?? 10, "r" + i); });
          }
          for (let b = 0; b < G.nB; b++) for (let j = 0; j < G.nL; j++) {
            const [sa, sb] = G.blocks[b], h0 = j === 0 ? Math.min(-0.3, G.ylow - 0.3) : (G.H * j) / G.nL, h1 = j === G.nL - 1 ? Math.max(G.H + 0.3, G.ytop + 0.4) : (G.H * (j + 1)) / G.nL;
            const W4 = [G.wpt(sa, h0), G.wpt(sb, h0), G.wpt(sb, h1), G.wpt(sa, h1)], q = W4.map((P) => PJC(G.C, P));
            // keep only pieces that hold some of the painting
            let hit = false; for (let a = 0; a <= 6 && !hit; a++) for (let c = 0; c <= 6 && !hit; c++) { const p0 = lerpPC(lerpPC(q[0], q[1], a / 6), lerpPC(q[3], q[2], a / 6), c / 6); if (p0[0] >= BB[0] && p0[0] <= BB[2] && p0[1] >= BB[1] && p0[1] <= BB[3] && inPoly(p0)) hit = true; }
            if (!hit) for (const q2 of G.polys) for (const p of q2) { if (hit) break; let c2 = false; for (let i = 0, k = 3; i < 4; k = i++) { const a = q[i], bb = q[k]; if ((a[1] > p[1]) !== (bb[1] > p[1]) && p[0] < ((bb[0] - a[0]) * (p[1] - a[1])) / (bb[1] - a[1] || 1e-9) + a[0]) c2 = !c2; } if (c2) hit = true; }
            if (!hit) continue;
            // a 1.5 px overlap between neighbours: no hairline seams while the wall is still whole
            const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, gq = q.map((p) => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [p[0] + (dx / l) * 1.5, p[1] + (dy / l) * 1.5]; });
            const lg = el("g", {}, null), inner = el("g", { "clip-path": clipC(S, `${E.uid}b${b}l${j}`, polyD(gq)) }, lg), inner2 = el("g", { "clip-path": E.polyClip }, inner);
            el("image", { href: urlC(src), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, inner2);
            const shadeR = el("path", { d: polyD(gq), fill: "#0d1014", opacity: 0 }, inner2);
            const L = { g: lg, z: 0 };
            E.pieces.push({ b, j, W4, q, lg, shadeR, L, c: [cx, cy] }); E.layers.push(L);
          }
        }
        const fd = o.fade, fo = fd ? clamp(1 - (t - fd[0]) / Math.max(0.05, fd[1] ?? 1), 0, 1) : 1;
        const t0 = Math.min(...Array.from({ length: G.nB }, (_, b) => ptStart(o, G, b)));
        const moving = on && t >= t0 - 1e-4;
        E.G.setAttribute("opacity", on ? 1 : 0);
        E.cov.setAttribute("opacity", moving ? f3(fo) : 0); E.patchG.setAttribute("opacity", on ? f3(fd && t >= fd[0] ? fo : 1) : 0);
        for (const L of E.lands) { // the painted heap drops in: revealed, settling down a few px with a bounce
          const u = t - L.t0, a = on && u >= 0 ? sm3(u / L.dur) * (fd && t >= fd[0] ? fo : 1) : 0; L.g.setAttribute("opacity", f3(a));
          const dy = u >= 0 ? -L.drop * Math.exp(-u * 7) * Math.cos(u * 16) : -L.drop; L.gi.setAttribute("transform", `translate(0,${f1(dy)})`);
        }
        const shM = o.shade ?? 0.3;
        for (const P of E.pieces) {
          const pl = o.land && o.keep !== true ? clamp(1 - (t - ptThetaInv(o, G, P.b, o.landAt ?? 62)) / 0.24, 0, 1) : 1;
          if (!moving || fo * pl <= 0.001) { P.lg.setAttribute("opacity", 0); P.L.z = -1e6; continue; }
          P.lg.setAttribute("opacity", f3(fo * pl));
          const thC = ptTheta(o, G, P.b, t);
          if (thC <= 0) { P.lg.setAttribute("transform", ""); P.shadeR.setAttribute("opacity", 0); }
          else {
            const F = ptPieceT(o, G, P.b, P.j, t);
            let R = P.W4.map((W) => F(W)); const spin = R[0].spin, bounce = R[0].bounce;
            // a spin about the piece's middle (the axis = the fall direction), never under the ground, bounce on the landing
            const mid = mul3(add3(add3(R[0].W, R[1].W), add3(R[2].W, R[3].W)), 0.25);
            let W4 = R.map((r) => (spin ? add3(mid, rotAx(sub3(r.W, mid), G.T, spin * D2R)) : r.W));
            let minY = Infinity; for (const W of W4) minY = Math.min(minY, W[1]);
            const lift = (minY < 0 && P.j > 0 ? -minY : 0) + bounce; if (lift) W4 = W4.map((W) => [W[0], W[1] + lift, W[2]]);
            const dst = W4.map((W) => PJC(G.C, W));
            P.lg.setAttribute("transform", matC(affC(P.q, dst)));
            P.shadeR.setAttribute("opacity", f3(shM * Math.sin(Math.min(90, thC) * D2R) * (0.5 + 0.5 * (P.j / Math.max(1, G.nL - 1)))));
          }
          // depth: behind the crowd standing in its stretch of the lane while it stands, in front of them once it is coming down
          const near = PJC(G.C, G.wpt(G.blocks[P.b][0], 0)), far = PJC(G.C, G.wpt(G.blocks[P.b][1], 0)), yN = Math.max(near[1], far[1]), yF = Math.min(near[1], far[1]);
          P.L.z = thC > 30 ? yN + 40 + P.j * 0.1 : yF - 1 + P.j * 0.01;
        }
        // ---- dust: a trickle off the top at the creak, a burst off every landing that billows up, a skirt rolling along the floor
        const dl = o.dust === false ? 0 : typeof o.dust === "number" ? o.dust : 5, dc = dustCols(o.dustColor || "#77766f"), list = [], deb = [];
        blurC(S, E, E.dust, o.dustBlur ?? 12, "d");
        if (on && dl > 0) for (let b = 0; b < G.nB; b++) {
          const ts = ptStart(o, G, b), tl = ptLand(o, G, b), [sa, sb] = G.blocks[b], sd = (o.seed ?? o.id ?? "pt") + "d" + b;
          if (t >= ts && t < tl + 0.2) for (let i = 0; i < 5; i++) { // the creak: grit and rust off the top edge
            const u = (t - ts + i * 0.13) % 0.7, s = lerp(sa, sb, rndC(sd + "c" + i)), th = ptTheta(o, G, b, t) * D2R, top = add3(G.Q, rotAx(sub3(G.wpt(s, G.H), G.Q), G.ax, th)), W = [top[0], top[1] - 4.9 * u * u * 2, top[2]];
            if (W[1] < 0) continue; const p = PJC(G.C, W), r = (0.25 + 0.3 * u) * G.C.F / Math.max(0.4, W[2]); list.push({ d: circC(p, r), fill: dc[i % 3], op: 0.35 * (1 - u / 0.7) });
          }
          const u = t - tl + 0.12; if (u < 0 || u > dl + 1.5) continue;
          const life = clamp(1 - (u - dl * 0.45) / (dl * 0.6), 0, 1) * clamp(u / 0.18, 0, 1), cap = o.dustMax ?? 230;
          for (let i = 0; i < 14; i++) {
            const r1 = rndC(sd + "x" + i), r2 = rndC(sd + "y" + i), r3 = rndC(sd + "z" + i), s = lerp(sa, sb, r1), d = G.H * (0.1 + 0.8 * r2), low = i % 3 === 0;
            let W = add3(G.wpt(s, 0), mul3(G.T, d));
            const grow = 1 - Math.exp(-u * (1.1 + r3)), rise = low ? 0.3 + 0.3 * r3 : (0.8 + 3.2 * r3) * grow;
            W = add3(W, [0, rise, 0]);
            if (low) W = add3(W, add3(mul3(G.T, 1.5 * grow * (r2 - 0.3)), [0, 0, -(1 + 2.5 * r3) * Math.min(u, 3) * 0.5])); // the skirt rolls out along the floor, toward the lens
            W = add3(W, mul3(G.ax0, Math.sin(u * 0.7 + i) * 0.3));
            const R0 = (low ? 0.8 + 1.0 * Math.min(u, 3) : 0.5 + 0.6 * r3 + 0.6 * Math.min(u, 3)) * G.C.F / Math.max(0.6, W[2]), R = Math.min(cap, R0), p = PJC(G.C, W);
            const op = (low ? 0.26 : 0.2) * life * (0.6 + 0.4 * r1) * Math.min(1, cap / Math.max(1, R0) * 1.4);
            if (op > 0.01) list.push({ d: low ? circC(p, R * 1.6, R * 0.55) : circC(p, R), fill: dc[i % 3], op });
          }
          if (u < 1.0) for (let i = 0; i < 6; i++) { // grit and glass flung off the impact
            const r1 = rndC(sd + "g" + i), r2 = rndC(sd + "h" + i), s = lerp(sa, sb, r1), base = add3(G.wpt(s, 0.3), mul3(G.T, G.H * (0.3 + 0.7 * r2)));
            const v = [(r2 - 0.5) * 6, 4 + 5 * r1, -2 * r2], W = [base[0] + v[0] * u, base[1] + v[1] * u - 4.9 * u * u, base[2] + v[2] * u]; if (W[1] < 0) continue;
            const p = PJC(G.C, W), r = Math.min(9, Math.max(1.2, 0.07 * G.C.F / Math.max(0.6, W[2]))); deb.push({ d: `M${f1(p[0] - r)},${f1(p[1])} L${f1(p[0])},${f1(p[1] - r * 1.3)} L${f1(p[0] + r)},${f1(p[1] + 0.3 * r)} Z`, fill: i % 3 ? "#2a2c2e" : "#6e777d", op: 1 - u / 1.0 });
          }
        }
        if (on && fd && o.veil !== false) { // a low dust veil that thickens over the hand-off to the fallen twin and thins out after
          const m = fd[0] + (fd[1] ?? 1) * 0.4, w = Math.max(0.4, (fd[1] ?? 1) * 0.7), v = Math.exp(-((t - m) * (t - m)) / (2 * w * w)) * (o.veil ?? 0.3);
          if (v > 0.01) { const yv = G.C.yh - 60; list.push({ d: `M-200,${f1(yv)} L2120,${f1(yv)} L2120,1300 L-200,1300 Z`, fill: dc[0], op: v }); list.push({ d: `M-200,${f1(yv + 160)} L2120,${f1(yv + 160)} L2120,1300 L-200,1300 Z`, fill: dc[1], op: v * 0.5 }); }
        }
        poolC(E, "dp", E.dust, list); poolC(E, "gp", E.deb, deb);
        E.dust.setAttribute("opacity", on ? 1 : 0); E.deb.setAttribute("opacity", on ? 1 : 0);
      },
      point(E, o, name, t, S) { S = S || o._stage; const G = ptGeo(o, S); const m = (G.blocks[0][0] + G.blocks[G.nB - 1][1]) / 2; return PJC(G.C, G.wpt(m, name === "top" ? G.H : 0)); },
    };
    const lerpPC = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    function hullC(P) { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } return lo.slice(0, -1).concat(up.slice(0, -1)); }

    // crowd wave `crush: "<plate_tip id>"` (also `true`: every plate_tip): who is under a block that comes down, and when
    function ptCrush(S, C, members, W, out) {
      const tips = S.objs.filter((x) => x.o.type === "plate_tip" && (W.crush === true || x.o.id === W.crush)).map((x) => x.o); if (!tips.length) return false;
      members.forEach((m, i) => {
        if (out[i] != null && W.over !== true) return; let best = null, bo = null;
        for (const o of tips) {
          const G = ptGeo(o, S);
          for (let b = 0; b < G.nB; b++) {
            const p = crowdState(C, m, ptLand(o, G, b) - 0.4), Wp = toWC(G.C, [p.x, p.y]), rel = sub3(Wp, G.FA), s = dot3(rel, G.ax0), d = dot3(rel, G.T) - (G.away ? G.away : 0);
            if (s < G.blocks[b][0] - 0.3 || s > G.blocks[b][1] + 0.3 || d < -0.4 || d > G.H * 1.15 + 0.6) continue;
            const tk = ptThetaInv(o, G, b, Math.atan2(Math.max(0.1, d), 1.6) / D2R) + ((m.ph * 131.7) % 1) * 0.05;
            if (best == null || tk < best) { best = tk; bo = o; }
          }
        }
        const sd = S.shotDur ?? S.dur;
        if (best != null && (sd == null || best <= sd + 0.05) && (out[i] == null || best < out[i].t)) { out[i] = { t: best, style: W.style || "crush", fx: W.fx !== false, dur: W.fall ?? 0.42 }; hidC(out[i], "_pt39c", bo); }
      });
      return true;
    }
    function postC(S) {
      for (const cw of S.crowds || []) {
        const Cr = cw.C, waves = Cr.kill ? (Array.isArray(Cr.kill) ? Cr.kill : [Cr.kill]) : [];
        const mine = waves.filter((w) => w && w.crush && (w.crush === true || S.objs.some((x) => x.o.type === "plate_tip" && x.o.id === w.crush)));
        if (!mine.length) continue;
        // the pass-B post hook already filled _kills from the other waves (+ its own crush on car_stack); add ours on top
        const out = (Cr._kills && Cr._kills.length === cw.m.length ? Cr._kills : (() => { const save = Cr.kill, others = waves.filter((w) => !(w && w.crush)); Cr.kill = others.length ? others : null; hidC(Cr, "_kills", null); const r = (Cr.kill ? crowdKills(Cr, cw.m) : new Array(cw.m.length).fill(null)).slice(); Cr.kill = save; return r; })()).slice();
        for (const W of mine) ptCrush(S, Cr, cw.m, W, out);
        hidC(Cr, "_kills", out);
      }
    }
    // the crushed fade with the pieces (they lie under the fallen twin's heap)
    HOOKS.onFrame("e039c_bury", (S, t) => {
      if (!S || !S.crowds) return;
      for (const cw of S.crowds) { const K = cw.C._kills; if (!K) continue; cw.m.forEach((m, i) => { const k = K[i]; if (!k || !k._pt39c || !m.F || !m.F.g || t < k.t) return; const o = k._pt39c, fd = o.fade, b0 = o.bury === false ? 1 : 1 - sm3((t - k.t - 0.3) / 0.45), fo = fd ? clamp(1 - (t - fd[0]) / Math.max(0.05, fd[1] ?? 1), 0, 1) : 1, a = Math.min(b0, fo); if (a < 1) m.F.g.setAttribute("opacity", f3(a)); }); }
    }, 45);

    // ================================================================ 2. plate_piece — a painted thing on a hook let go / a painted cabin folding flat
    // OBJ plate_piece { id, poly (stage px: where it lies painted in `plate`), plate? (the picture it is cut from: a crushed twin for the car
    //   that lands; the shot's plate for the cabin that folds), cover?: "<twin>" (shown under the outline once it moves), from?: [dx, dy, s?, rot?]
    //   (its pose before it moves, relative to where it lies painted; s = scale about its middle, rot deg), drop?: t | { t, onto?: "<plate_piece
    //   id>" (it lands on that piece's top: that piece's squash starts at the contact), contact?: px (where its bottom meets the top of what
    //   it lands on, relative to its painted place: −px = higher) }, pov?: { d0? (m, 5: its distance below the lens while it hangs), d1? (m, 24:
    //   the landing) } (seen from above: it shrinks with perspective as it falls away from the lens), hang?: { at: [x, y] (the cable's top: the
    //   jib's tip, or off the frame), k? (where the hook block hangs between them: 0.55 side, 0.86 pov), hook? (its size ×), chains?: false }, sway? (deg, 1.2), squash?: { t?, dur? (0.32), to? (0.3),
    //   base: [x, y] (the line it folds down to), dir?: [0, 1], bulge? (0.1) }, fade?: [t, dur], dust?: s (3.2) | false, dustColor? ("#6f7276"), dustBlur? (px), shake?: px (5),
    //   z? } — the car falls under gravity (side: px from the ground's scale; pov: metres in depth), bounces once and lies exactly where the
    //   twin paints it: hand off with a plate_fade to that twin at the landing (+0.15 s, 0.4 s) and `fade` on the pieces.
    guardC("plate_piece");
    const ppBox = (o) => { const q = o.poly || []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of q) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; };
    const ppDrop = (o) => (o.drop == null ? null : typeof o.drop === "number" ? { t: o.drop } : o.drop);
    const ppSq = (o) => (o.squash ? { dur: 0.32, to: 0.3, dir: [0, 1], bulge: 0.1, ...o.squash, t: o.squash.t ?? o._sq39c ?? null } : null);
    function ppSqU(o, t) { const Q = ppSq(o); if (!Q || Q.t == null || t < Q.t) return 0; const u = (t - Q.t) / Q.dur; return u >= 1 ? 1 : 1 - (1 - u) * (1 - u) * (1 - u); }
    // where a dropped piece is: { dx, dy, s, rot, landed, tc (contact), tl (rest) }
    function ppState(o, S, t) {
      const B = ppBox(o), c = [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2], fr = o.from || [0, 0, 1, 0], D = ppDrop(o), sw = (o.sway ?? 1.2) * Math.sin(t * 1.25) + 0.4 * Math.sin(t * 2.9);
      const k = scaleAt(S ? S.plate : null, B[3], c[0]) * 100 / 1.8;
      if (o.pov) {
        const d0 = o.pov.d0 ?? 5, d1 = o.pov.d1 ?? 24, sc0 = d1 / d0, cH = o.pov.contact ?? 2.6, dc = d1 - cH;
        if (!D || t < D.t) return { dx: fr[0], dy: fr[1], s: (fr[2] ?? 1) * sc0, rot: (fr[3] ?? 0) + sw, hang: true, c };
        const u = t - D.t, tc = D.t + Math.sqrt((2 * (dc - d0)) / 9.8); let d = d0 + 4.9 * u * u, sq = 0;
        if (t >= tc) { const on = D.onto ? objPP(S, D.onto) : null; sq = on ? ppSqU(on, t) : clamp((t - tc) / 0.3, 0, 1); d = dc + cH * sq; }
        const w = (1 / d0 - 1 / d) / (1 / d0 - 1 / d1), tw = Math.min(1, w);
        const b = t >= tc ? Math.abs(Math.sin((t - tc) * 11)) * Math.exp(-(t - tc) * 7) * 0.015 : 0;
        return { dx: fr[0] * (1 - tw), dy: fr[1] * (1 - tw), s: d1 / d * (1 + b), rot: (fr[3] ?? 0) * (1 - tw) + (t < tc ? u * 9 : 9 * Math.sqrt(2 * (dc - d0) / 9.8) * Math.exp(-(t - tc) * 5)), tc, landed: t >= tc, c };
      }
      if (!D || t < D.t) return { dx: fr[0], dy: fr[1], s: fr[2] ?? 1, rot: (fr[3] ?? 0) + sw, hang: true, c };
      const g = 9.8 * k * (o.g ?? 1), cy = D.contact ?? 0, u = t - D.t, fall = cy - fr[1], ti = Math.sqrt(Math.max(0, (2 * fall) / g)), tc = D.t + ti;
      if (t < tc) { const p = ti > 0 ? u / ti : 1, y = fr[1] + 0.5 * g * u * u; return { dx: fr[0] * (1 - p * p), dy: y, s: lerp(fr[2] ?? 1, 1, p), rot: lerp(fr[3] ?? 0, 0, p) + Math.sin(p * 3) * 2.5, tc, c }; }
      const on = D.onto ? objPP(S, D.onto) : null, sq = on ? ppSqU(on, t) : clamp((t - tc) / 0.25, 0, 1), w = t - tc;
      const bnc = Math.abs(Math.sin(w * 12)) * Math.exp(-w * 7) * 0.18 * k;
      return { dx: 0, dy: cy * (1 - sq) - bnc, s: 1, rot: 2.5 * Math.sin(3) * Math.exp(-w * 5), tc, landed: true, c };
    }
    const objPP = (S, id) => { const ob = S && S.objs && S.objs.find((x) => x.o.type === "plate_piece" && x.o.id === id); return ob ? ob.o : null; };
    function ppMatrix(o, st) {
      const c = st.c, a = st.rot * D2R, s = st.s, ca = Math.cos(a) * s, sa = Math.sin(a) * s;
      // p' = R·S·(p − c) + c + d
      return [ca, sa, -sa, ca, c[0] - ca * c[0] + sa * c[1] + st.dx, c[1] - sa * c[0] - ca * c[1] + st.dy];
    }
    function sqMatrix(o, t) { // the fold: compressed along dir toward the base line, bulged across
      const Q = ppSq(o), q = ppSqU(o, t); if (!Q || q <= 0) return null;
      const f = 1 - q * (1 - Q.to), bx = 1 + q * Q.bulge, d = nrmC(Q.dir || [0, 1]), b = Q.base || [0, 0];
      // in the frame (u along dir, v across): u' = b + f (u − b), v' = b + bx (v − b)
      const ux = d[0], uy = d[1], vx = -uy, vy = ux;
      const M = [ux * ux * f + vx * vx * bx, ux * uy * f + vx * vy * bx, ux * uy * f + vx * vy * bx, uy * uy * f + vy * vy * bx];
      return [M[0], M[1], M[2], M[3], b[0] - (M[0] * b[0] + M[2] * b[1]), b[1] - (M[1] * b[0] + M[3] * b[1])];
    }
    const nrmC = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const mulM = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
    const apM = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
    OBJ.plate_piece = {
      make(g, o, id) { const E = { uid: uidC(id || o.id, "pp"), G: el("g", {}, g), layers: [] }; E.cov = el("g", {}, E.G); E.pg = el("g", {}, null); E.rig = el("g", {}, E.pg); E.dust = el("g", {}, null); E.L = { g: E.pg, z: 0 }; E.layers.push(E.L); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const ob = obOf(S, o);
        if (ob && !ob._c39) { sortC(S, o, ob); ob.E.layers = E.layers; }
        hidC(o, "_z", -1e6 + 2); frontC(S, E.dust);
        const B = ppBox(o), src = o.plate || S.plate;
        if (!E.built) {
          E.built = true; E.clip = clipC(S, E.uid + "P", polyD(o.poly || []));
          if (o.cover) { const cg = el("g", { "clip-path": E.clip }, E.cov); el("image", { href: urlC(o.cover), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, cg); }
          E.img = el("g", {}, E.pg); const ig = el("g", { "clip-path": E.clip }, E.img); el("image", { href: urlC(src), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, ig);
          E.rig.parentNode.appendChild(E.rig); // the cable + chains over the piece
        }
        const fd = o.fade, fo = fd ? clamp(1 - (t - fd[0]) / Math.max(0.05, fd[1] ?? 1), 0, 1) : 1, D = ppDrop(o), Q = ppSq(o);
        const st = ppState(o, S, t), sqM = sqMatrix(o, t);
        let M = D || o.from ? ppMatrix(o, st) : [1, 0, 0, 1, 0, 0]; if (sqM) M = mulM(sqM, M);
        const moved = (D && t >= D.t) || (Q && Q.t != null && t >= Q.t);
        E.G.setAttribute("opacity", on ? 1 : 0); E.cov.setAttribute("opacity", on && moved ? f3(fo) : 0);
        E.img.setAttribute("transform", matC(M)); E.pg.setAttribute("opacity", on ? f3(fo) : 0);
        E.L.z = o.z ?? B[3] + (D ? 2 : 0);
        // the cable, hook block and chains while it hangs (the chains drop slack for a moment after the release)
        const rig = [];
        if (on && o.hang && D && (t < D.t + 0.35)) {
          const top = o.hang.at || [B[0] + (B[2] - B[0]) / 2, -40], rel = t >= D.t ? (t - D.t) / 0.35 : 0;
          const cs = [[B[0] + 0.18 * (B[2] - B[0]), B[1] + 0.12 * (B[3] - B[1])], [B[0] + 0.82 * (B[2] - B[0]), B[1] + 0.12 * (B[3] - B[1])], [B[0] + 0.3 * (B[2] - B[0]), B[1] + 0.3 * (B[3] - B[1])], [B[0] + 0.7 * (B[2] - B[0]), B[1] + 0.3 * (B[3] - B[1])]].map((p) => apM(ppMatrix(o, t >= D.t ? ppState(o, S, D.t - 1e-3) : st), p));
          const mid = [(cs[0][0] + cs[1][0] + cs[2][0] + cs[3][0]) / 4, (cs[0][1] + cs[1][1] + cs[2][1] + cs[3][1]) / 4], sc = (o.pov ? st.s * 0.7 : 1) * (o.hang.hook ?? 1);
          const hk = [lerp(top[0], mid[0], o.hang.k ?? (o.pov ? 0.86 : 0.55)), lerp(top[1], mid[1], o.hang.k ?? (o.pov ? 0.86 : 0.55)) - (rel ? rel * 40 : 0)], hw = 9 * sc, cw = Math.max(1.4, 2.2 * sc);
          rig.push({ d: `M${pt(top)} L${pt(hk)}`, stroke: "#15171a", sw: cw + 1.6 }, { d: `M${pt(top)} L${pt(hk)}`, stroke: "#8d949a", sw: cw * 0.6 });
          rig.push({ d: `M${f1(hk[0] - hw)},${f1(hk[1] - hw * 0.6)} L${f1(hk[0] + hw)},${f1(hk[1] - hw * 0.6)} L${f1(hk[0] + hw * 0.7)},${f1(hk[1] + hw * 1.2)} L${f1(hk[0] - hw * 0.7)},${f1(hk[1] + hw * 1.2)} Z`, fill: "#d1a22e", stroke: "#15171a", sw: 1.4 });
          if (o.hang.chains !== false) { const hb = [hk[0], hk[1] + hw * 1.2]; let cd = ""; for (const p of cs) { const e = rel ? lerpPC(hb, p, 1 - rel * 0.7) : p; cd += `M${pt(hb)} L${pt([e[0], e[1] + rel * 30])} `; } rig.push({ d: cd, stroke: "#15171a", sw: Math.max(1.6, 2.6 * sc) }, { d: cd, stroke: "#9aa1a7", sw: Math.max(0.8, 1.2 * sc), op: rel ? 1 - rel : 1 }); }
        }
        poolC(E, "rp", E.rig, rig); E.rig.setAttribute("opacity", on ? f3(fo) : 0);
        // dust off the impact / the fold
        const dl = o.dust === false ? 0 : D || o.dust ? (typeof o.dust === "number" ? o.dust : 3.2) : 0, tc = st.tc ?? (Q && Q.t != null ? Q.t : null), dc = dustCols(o.dustColor || "#6f7276"), list = [];
        blurC(S, E, E.dust, o.dustBlur ?? (o.pov ? 16 : 11), "d");
        if (on && dl > 0 && tc != null && t >= tc) {
          const u = t - tc, W = B[2] - B[0], base = Q && Q.base ? Q.base : [(B[0] + B[2]) / 2, B[3]], cx = (B[0] + B[2]) / 2, life = clamp(u / 0.12, 0, 1) * clamp(1 - (u - dl * 0.4) / (dl * 0.6), 0, 1);
          for (let i = 0; i < 18; i++) {
            const r1 = rndC((o.id || "pp") + "u" + i), r2 = rndC((o.id || "pp") + "v" + i), side = i % 2 ? 1 : -1, gr = 1 - Math.exp(-u * (1.4 + r2));
            const x = o.pov ? cx + Math.cos(i * 0.9 + r1) * W * (0.35 + 0.8 * gr) : lerp(B[0], B[2], r1) + side * W * 0.45 * gr * r2, y = o.pov ? (B[1] + B[3]) / 2 + Math.sin(i * 0.9 + r1) * W * 0.3 * (0.6 + 0.8 * gr) : base[1] - W * (0.05 + 0.32 * r2) * gr;
            const R = W * (0.07 + 0.08 * r2 + 0.1 * Math.min(u, 2.5)), op = 0.22 * life * (0.6 + 0.4 * r1);
            if (op > 0.01) list.push({ d: circC([x, y], R, o.pov ? R : R * 0.85), fill: dc[i % 3], op });
          }
        }
        poolC(E, "dp", E.dust, list); E.dust.setAttribute("opacity", on ? 1 : 0);
      },
      point(E, o, name, t, S) { S = S || o._stage; const B = ppBox(o), st = ppState(o, S, t ?? 0), M = ppMatrix(o, st); return apM(M, name === "top" ? [(B[0] + B[2]) / 2, B[1]] : [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2]); },
    };

    // mount: a drop onto another piece sets that piece's squash time; shakes on the landings / contacts
    function preC(S) {
      for (const ob of S.objs) { const o = ob.o; if ((o.type === "plate_tip" || o.type === "plate_piece") && o._s39c !== S) { hidC(o, "_s39c", S); for (const k of ["_ptg", "_cam39c", "_sq39c"]) if (o[k] !== undefined) hidC(o, k, undefined); } }
      const st = S.shot.stage || (S.shot.stage = {}), shake = (t, d, a) => { st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; if (!st.fx.shake.some((q) => Math.abs(q[0] - t) < 0.05)) st.fx.shake.push([t, d, a]); };
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "plate_piece") { const D = ppDrop(o); if (D && D.onto) { const on = objPP(S, D.onto); if (on && on.squash && on.squash.t == null) { const s0 = ppState(o, S, D.t + 30); if (s0.tc != null) hidC(on, "_sq39c", s0.tc); } } }
      }
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "plate_piece" && o.shake !== false) { const D = ppDrop(o); if (D) { const s0 = ppState(o, S, D.t + 30); if (s0.tc != null) shake(s0.tc, 0.4, typeof o.shake === "number" ? o.shake : 5); } }
        if (o.type === "plate_tip" && o.shake !== false) { const G = ptGeo(o, S); let last = -9; for (const b of ptOrder(o, G)) { const tl = ptLand(o, G, b); if (tl - last > 0.32) { shake(tl, 0.42, typeof o.shake === "number" ? o.shake : 4); last = tl; } } }
      }
    }
    HOOKS.onMount("e039_passC", { pre: (S) => { try { preC(S); } catch (e) { /* a broken opt-in field must not stop the shot */ } }, post: (S) => { try { postC(S); } catch (e) { /* */ } } });

    // ================================================================ 3. the forklift in 3-D (vehicle kind forklift + mesh: true)
    // { type: "vehicle", kind: "forklift", mesh: true, id, x, y, s?, view? / yaw? (a held three-quarter: e.g. view "rear", yaw 28), color?
    //   (#e2a923), lift?: [[t, 0..1]] (the carriage up the mast: 1 = 2.7 m), mast?: [[t, deg]] (− = tipped back, + = forward), run?, beacon?,
    //   lights? } — yellow body + black counterweight band, overhead guard on four posts, the seat + steering wheel inside the guard (seat
    //   `driver`: the motion-24 rider, drawn between the far and the near parts), a two-rail mast with the carriage + forks; the pass-B
    //   steps `fork_lift` / `fork_tilt` drive it. Without `mesh: true` a forklift keeps its flat side drawing at every motion level.
    if (V24 && V24.kit && !V24.KIND.forklift) {
      const K3 = V24.kit, { TT2, Tl, Tpiv, RZl, loft, box, ring8, N8, cylY, shift, wheelSet, lampQ, addFlat, archPts } = K3;
      const YEL = "#e2a923", DKF = "#2a2d30";
      const liftV = (o, t) => clamp(kvC(o._lift39b || o.lift, t, 0), 0, 1), mastD = (o, t) => kvC(o._mast39b || o.mast, t, 0);
      const mastT = (o, t) => Tpiv(RZl(-mastD(o, t) * D2R), [50, 12, 0]);
      const carT = (o, t) => TT2(mastT(o, t), Tl([0, liftV(o, t) * 150, 0]));
      V24.KIND.forklift = { L: 230, W: 100, halfW: 48, foot: [-100, 140, -48, 48], wb: 102, pivot: [0, 0, 0], vib: 0.5, sinkDepth: 14, color: YEL,
        seats: { driver: [-28, 62, 0] }, seatPose: { driver: "drive" }, front: [], cabin: [-24, 80, 0],
        points: { forks: [120, 10, 0], mast: [50, 120, 0], seat: [-28, 64, 0], roof: [-20, 170, 0] },
        exhaust: { p: [-60, 172, -36], back: 6, up: 1.4, col: "#55575b" }, beam: [52, 120], smokeAt: [-70, 80, 0], hitch: [-100, 24, 0],
        build(o) {
          const col = o.color || YEL, parts = [], lines = [], sh = shadeHex(col, 0.6);
          // the frame: a low yellow body between the wheels, the floor plate, the engine cowl under the seat
          parts.push({ M: box(-66, 46, 14, 44, -42, 42, 3, 3), mat: { fill: col }, dec: [...[[-1], [1]].map(([s]) => ({ p: [[-60, 40, s * 42.3], [40, 40, s * 42.3]], n: [0, 0, s], open: true, stroke: sh, sw: 1 }))] });
          parts.push({ M: box(-40, 30, 44, 48, -38, 38), mat: { fill: "#3a3d40", lw: 1.2 } });
          parts.push({ M: box(-62, -4, 44, 60, -34, 34, 2, 2), mat: { fill: col } });
          // the counterweight: a heavy rounded block at the back, a black band, tail lamps
          const cA = ring8(-104, -58, -46, 46, 14, 8, 0), cB = ring8(-104, -58, -46, 46, 70, 14, 4), cC = ring8(-98, -60, -42, 42, 80, 10, 4);
          parts.push({ M: loft([cA, cB, cC], N8), mat: { fill: col }, dec: [{ p: [[-104.3, 26, -40], [-104.3, 26, 40], [-104.3, 38, 40], [-104.3, 38, -40]], n: [-1, 0, 0], fill: DKF }, lampQ(-104.3, 56, 64, -40, -30, -1, "tail", 7), lampQ(-104.3, 56, 64, 30, 40, -1, "tail", 7)] });
          // seat + backrest (black), the steering column + wheel, two levers by the column
          parts.push({ M: box(-50, -18, 60, 68, -18, 18, 2, 2), mat: { fill: DKF, lw: 1.3 } });
          parts.push({ M: box(-56, -48, 64, 98, -17, 17, 2, 2), mat: { fill: DKF, lw: 1.3 } });
          parts.push({ M: box(6, 22, 44, 76, -26, 26, 2, 0), mat: { fill: col } });
          lines.push({ pts: [[[14, 76, 0], [4, 96, 0]]], st: { col: "#26292c", w: 2.6 } });
          { const c = [2, 99, 0], a = [0, 0, 1], b = [-0.45, 0.89, 0], ring = []; for (let i = 0; i <= 16; i++) { const q = (i / 16) * 2 * Math.PI; ring.push([c[0] + 11 * (Math.cos(q) * a[0] + Math.sin(q) * b[0]), c[1] + 11 * (Math.cos(q) * a[1] + Math.sin(q) * b[1]), c[2] + 11 * (Math.cos(q) * a[2] + Math.sin(q) * b[2])]); } lines.push({ pts: [ring], st: { col: "#1d2024", w: 2.4 } }); }
          lines.push({ pts: [[[22, 74, 10], [30, 92, 12]], [[22, 74, 16], [31, 90, 19]]], st: { col: "#26292c", w: 1.8 } });
          // the overhead guard: four posts, a roof frame with slats, a beacon at the back
          for (const [x, z] of [[-62, -40], [-62, 40], [26, -40], [26, 40]]) parts.push({ M: shift(cylY(2.8, 0, x > 0 ? 118 : 122, 8), [x, 50, z]), mat: { fill: DKF, lw: 1.2 } });
          for (const [x0, x1, z0, z1] of [[-68, 32, -44, -36], [-68, 32, 36, 44], [-68, -58, -44, 44], [22, 32, -44, 44]]) parts.push({ M: box(x0, x1, 166, 172, z0, z1), mat: { fill: DKF, lw: 1.2 } });
          lines.push({ pts: [-46, -28, -10, 8].map((x) => [[x, 171, -38], [x, 171, 38]]), st: { col: DKF, w: 1.6 } });
          parts.push({ when: (o2) => !!o2.beacon, M: shift(box(-5, 5, 0, 8, -5, 5), [-56, 172, -30]), mat: { fill: "#3b3f44", lw: 1 }, dec: [{ p: [[-61, 180.2, -35], [-51, 180.2, -35], [-51, 180.2, -25], [-61, 180.2, -25]], n: [0, 1, 0], role: "beacon", halo: 14 }] });
          // the mast (tilts about its foot) and the carriage + forks (ride up it)
          for (const z of [-30, 24]) parts.push({ M: box(44, 54, 8, 214, z, z + 6), T: (o2, t) => mastT(o2, t), mat: { fill: "#3b3f44", lw: 1.4 } });
          parts.push({ M: box(44, 54, 204, 212, -30, 30), T: (o2, t) => mastT(o2, t), mat: { fill: "#3b3f44", lw: 1.2 } });
          parts.push({ M: box(44, 54, 10, 18, -30, 30), T: (o2, t) => mastT(o2, t), mat: { fill: "#3b3f44", lw: 1.2 } });
          for (const z of [-22, 17]) parts.push({ M: box(48, 52, 20, 120, z, z + 5), T: (o2, t) => TT2(mastT(o2, t), Tl([0, liftV(o2, t) * 75, 0])), mat: { fill: "#4a4f55", lw: 1.1 } });
          parts.push({ M: box(54, 58, 8, 46, -36, 36), T: carT, mat: { fill: "#2f3337", lw: 1.3 } });
          lines.push({ pts: [[[56, 46, -34], [56, 78, -34]], [[56, 46, 34], [56, 78, 34]], [[56, 78, -34], [56, 78, 34]], [[56, 62, -34], [56, 62, 34]], ...[-18, 0, 18].map((z) => [[56, 46, z], [56, 78, z]])], T: carT, st: { col: "#2f3337", w: 1.6 } });
          for (const z of [-22, 16]) { parts.push({ M: box(58, 62, 4, 40, z, z + 6), T: carT, mat: { fill: "#34383c", lw: 1.2 } }); parts.push({ M: box(58, 150, 4, 9, z, z + 6, 0, 2), T: carT, mat: { fill: "#34383c", lw: 1.2 } }); }
          // tilt rams
          lines.push({ pts: [[[24, 40, -34], [46, 96, -34]], [[24, 40, 34], [46, 96, 34]]], st: { col: "#5b6066", w: 2.6 } });
          const wheels = wheelSet([{ x: 26, r: 22, w: 17, z: 38, lug: true, spokes: 6 }, { x: 26, r: 22, w: 17, z: -38, lug: true, spokes: 6 }, { x: -78, r: 17, w: 14, z: 34, steer: 1 }, { x: -78, r: 17, w: 14, z: -34, steer: 1 }], o.tyre || "#1d1e20", o.rims || "#c9ccce");
          const extra = (E, o2, t, P, D) => { for (const w of wheels) { const s = Math.sign(w.z); addFlat(D, P.T, [{ p: archPts(w.x, w.r, w.r * 1.18, 20, s * 42.4), n: [0, 0, s], fill: "#1a1b17", stroke: INK, sw: 0.7 }], [w.x, w.r, w.z], 3); } };
          return { parts, lines, wheels, extra };
        } };
      // a forklift is 3-D only when it says so (older shots keep the flat side drawing at every motion level)
      { const F = OBJ.vehicle, mk = F.make; F.make = (g, o, id) => { if (o && o.type === "vehicle" && o.kind === "forklift" && o.mesh !== true && o.mesh !== false) hidC(o, "mesh", false); return mk(g, o, id); }; }
      if (VEH.forklift && VEH.forklift.seats) Object.defineProperty(VEH.forklift, "m24seats", { value: ["driver"], enumerable: false, configurable: true });
    }

    // ================================================================ 3b. crane_levers `console: false` — only the two joysticks (over a PAINTED console: the cab plate)
    if (OBJ.crane_levers && !OBJ.crane_levers._c39) {
      const d0 = OBJ.crane_levers.draw;
      OBJ.crane_levers = { ...OBJ.crane_levers, _c39: true, draw(E, o, t, on, S) { d0.call(this, E, o, t, on, S); if (o.console === false && E && E.pool) for (const i of [0, 1]) if (E.pool[i]) E.pool[i].setAttribute("opacity", 0); } };
    }

    // ================================================================ 4. foley events (chained into H2Stage.E039B.events, read by pipeline/h2/foley.mjs)
    function eventsC(S) {
      const ev = [];
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o) continue;
        if (o.type === "plate_tip") {
          const G = ptGeo(o, S), ord = ptOrder(o, G); let lastC = -9;
          ev.push({ T: ptStart(o, G, ord[0]), g: "stack-groan", why: "the stacked cars groan and start to lean", key: "ptg" + (o.id || ""), vol: 0.95 });
          for (const b of ord) { const tl = ptLand(o, G, b); if (tl - lastC > 0.4) { ev.push({ T: tl, g: "stack-crash", why: "a wall of crushed cars crashes down into the lane", key: "ptc" + (o.id || "") + b, x: PJC(G.C, G.wpt((G.blocks[b][0] + G.blocks[b][1]) / 2, 0))[0], vol: 1 }); lastC = tl; } }
          const tl = ptLand(o, G, ord[ord.length - 1]); ev.push({ T: tl + 0.2, g: "dust-rumble", why: "steel settling, dust rolling down the lane", key: "ptd" + (o.id || ""), vol: 0.7 });
        }
        if (o.type === "plate_piece") {
          const D = ppDrop(o); if (D) { ev.push({ T: D.t, g: "chain-release", why: "the hook lets the crushed car go", key: "ppr" + (o.id || ""), vol: 0.9 }); const s0 = ppState(o, S, D.t + 30); if (s0.tc != null) ev.push({ T: s0.tc, g: "cabin-crash", why: "a tonne of steel lands on the cabin roof", key: "ppl" + (o.id || ""), vol: 1 }); }
          const Q = ppSq(o); if (Q && Q.t != null && !D) ev.push({ T: Q.t + 0.05, g: "dust-rumble", why: "the cabin folds flat, glass bursting", key: "pps" + (o.id || ""), vol: 0.6 });
        }
      }
      return ev.filter((e) => Number.isFinite(e.T));
    }
    if (H2Stage && H2Stage.E039B && !H2Stage.E039B._c39) { const ev0 = H2Stage.E039B.events; H2Stage.E039B = { ...H2Stage.E039B, events: (S) => (ev0 ? ev0(S) : []).concat(eventsC(S)), _c39: true }; }
    H2Stage.E039C = { events: eventsC, tipGeo: ptGeo, tipStart: ptStart, tipTheta: ptTheta, tipLand: ptLand, piece: ppState };
  }
  // ---- H2-E039 engine pass C END
