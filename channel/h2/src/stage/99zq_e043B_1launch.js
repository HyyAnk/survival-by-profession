  // ================================================================ H2-E043 ENGINE PASS B · 1 · THE SHIPYARD LAUNCH (stage, 2026-12-04, no motion level)
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E043 pass B — the shipyard launch". Every item is OPT-IN (a new key the shot must name): a
  // piece / crowd / object without them draws exactly as before.
  //   plate_piece keys (on top of the H2-E039 / H2-E041 pass C piece — `path`, `place`, `cover` … keep working):
  //     water  { y | poly, at?, foam? (true), splash? (true), color? }  — cut at the water line (below `y`, or inside `poly`) + foam where the
  //                                                                     hull meets the water, a big splash where it first goes in
  //     wash   { at?, from: [x, y], dir? (±1), speed? (px/s 300), reach? (px 1400), h? (px 46), len? (px 260), over?: [[x, y]…],
  //              boats?: ["<id>"] | false, color?, foam? }              — the displacement wave rolling across the basin, spilling over the
  //                                                                     quay edge `over`, boats in its way heave (roll + pitch keys)
  //     rock   [[t0, t1, deg, period?]] | { at, until?, deg?, period?, heave? }  — afloat: rocking about the waterline, dying out
  //     topple { at, dir? (±1), dur? (0.55), angle? (84), pivot?, slide? (px 10), bounce? (deg 6), dust? }  — a painted thing knocked out at
  //                                                                     its foot (a timber shore): it tips about its foot and clatters flat
  //   crowd kill wave `{ sweep: "<plate_piece id>" | { piece }, edge?: [[x, y], [x, y]], pad? (12), band?, style? ("crush"), fall? (0.3),
  //     fx?, bury? (true), over? }`  — each one goes down as the moving piece's leading low edge reaches its feet (one line in
  //     40a_combat_gunfire.js crowdKills dispatches to OBJ.__e43sweep), buried under it
  //   object key `sweep: "<plate_piece id>" | { piece, edge?, pt?: [x, y] }` on any object — it folds flat and is gone as the edge passes
  //   H2Stage.E043B.sweepTimes(S, id) / waterTimes / ripTimes (module 2) / events (module 9).
  {
    const PP0 = OBJ.plate_piece; if (!PP0) throw new Error("H2 stage: E043 pass B needs plate_piece (99s_e039_passC.js)");
    const E43 = (typeof window !== "undefined" && window.H2Stage && window.H2Stage.E043B) || {};
    if (typeof window !== "undefined" && window.H2Stage) window.H2Stage.E043B = E43;
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const rnd = (s) => (hash(String(s)) % 100003) / 100003;
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const I6 = [1, 0, 0, 1, 0, 0];
    const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
    const ap = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
    const Tm = (x, y) => [1, 0, 0, 1, x, y];
    const Rm = (deg, c) => { const a = deg * D2R, ca = Math.cos(a), sa = Math.sin(a); return [ca, sa, -sa, ca, c[0] - ca * c[0] + sa * c[1], c[1] - sa * c[0] - ca * c[1]]; };
    const matS = (m) => `matrix(${m.map((v) => (Number.isFinite(v) ? Math.round(v * 10000) / 10000 : 0)).join(",")})`;
    const parseM = (s) => { const r = /matrix\(([^)]*)\)/.exec(s || ""); if (!r) return I6.slice(); const v = r[1].split(",").map(Number); return v.length === 6 && v.every(Number.isFinite) ? v : I6.slice(); };
    const box = (o) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of o.poly || []) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; };
    const defs = (S) => S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg));
    const circ = (c, rx, ry) => `M${f1(c[0] - rx)},${f1(c[1])} a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(-2 * rx)},0 Z`;
    const P = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const pool = (E, key, g, list) => { const A = E[key] || (E[key] = []); for (let i = 0; i < list.length; i++) { const q = list[i], e = A[i] || (A[i] = P(g, {})); e.setAttribute("d", q.d); e.setAttribute("fill", q.fill || "none"); e.setAttribute("stroke", q.stroke || "none"); e.setAttribute("stroke-width", f1(q.sw ?? 0)); e.setAttribute("opacity", f3(q.op ?? 1)); } for (let i = list.length; i < A.length; i++) A[i].setAttribute("opacity", 0); };
    let UID43 = 0;
    const has43 = (o) => !!(o && (o.water != null || o.wash || o.rock || o.topple != null || o._swz43 != null));
    const passC = (o) => !!(o && (o.place || o.path || o.tip || o.lights || o.tow || o.anchors || o.carry || o.breakup || o.haze));
    const pieceOf = (S, id) => { const ob = S && S.objs && S.objs.find((x) => x.o.type === "plate_piece" && x.o.id === id); return ob || null; };
    // the earlier passes' matrix at t (pass C's travel / tip; identity for a still piece) — mount-time geometry, the draw reads the drawn one
    const m0At = (S, o, t) => { if (passC(o) && typeof E041C !== "undefined" && E041C.pieceM && o.id) { const M = E041C.pieceM(S, o.id, t); if (M) return M; } return I6; };
    const watOf = (o) => (o.water == null ? null : typeof o.water === "number" ? { y: o.water } : o.water);
    const wy43 = (W) => (W.y != null ? W.y : W.poly ? Math.min(...W.poly.map((p) => p[1])) : null);
    const topOf = (o) => (o.topple == null ? null : typeof o.topple === "number" ? { at: o.topple } : o.topple);
    const rockList = (o) => { const R = o.rock; if (!R) return []; if (Array.isArray(R)) return R.filter((r) => Array.isArray(r)).map((r) => ({ at: r[0], until: r[1], deg: r[2] ?? 2, period: r[3] ?? 2.6 })); return [{ at: R.at ?? 0, until: R.until ?? (R.at ?? 0) + 8, deg: R.deg ?? 2, period: R.period ?? 2.6, heave: R.heave }]; };

    // ---- topple: the angle about its foot (gravity: slow, then fast), a slide of the foot first, a bounce flat
    function toppleX(o, M0, t) {
      const T = topOf(o); if (!T || !Number.isFinite(T.at) || t < T.at) return null;
      const B = box(o), dir = (T.dir ?? 1) < 0 ? -1 : 1, dur = T.dur ?? 0.55, ang = T.angle ?? 84, sl = T.slide ?? 10, u = (t - T.at) / dur;
      const piv = ap(M0, T.pivot || [dir > 0 ? B[2] : B[0], B[3]]), kick = sl * sm(Math.min(1, (t - T.at) / 0.16)) * -dir;
      let th; if (u < 1) th = ang * u * u; else { const w = t - T.at - dur; th = ang - (T.bounce ?? 6) * Math.abs(Math.sin(w * 13)) * Math.exp(-w * 7); }
      return { M: mul(Tm(kick, 0), Rm(dir * th, piv)), landed: u >= 1, tl: T.at + dur, tip: ap(mul(Tm(kick, 0), Rm(dir * ang, piv)), ap(M0, [(B[0] + B[2]) / 2, B[1]])), piv };
    }
    // ---- rock: rocking about the waterline under its middle, dying out; a small heave
    function rockX(o, M0, t) {
      const L = rockList(o); if (!L.length) return null; const B = box(o), W = watOf(o), c = ap(M0, [(B[0] + B[2]) / 2, B[3]]), piv = [c[0], W && wy43(W) != null ? wy43(W) : c[1]];
      let a = 0, h = 0;
      for (const r of L) { if (t < r.at || t > r.until) continue; const v = t - r.at, k = Math.pow(1 - v / Math.max(0.1, r.until - r.at), 2), ph = (2 * Math.PI * v) / r.period; a += r.deg * Math.sin(ph) * k; h += (r.heave ?? r.deg * 2.2) * Math.sin(ph + Math.PI / 2) * k * Math.min(1, v * 2); }
      return a || h ? mul(Tm(0, h), Rm(a, piv)) : null;
    }
    // the full matrix this pass draws (mount-time: pass C's matrix × topple × rock)
    function fullM(S, o, t) { const M0 = m0At(S, o, t), T = toppleX(o, M0, t); let M = T ? mul(T.M, M0) : M0; const R = rockX(o, M0, t); if (R) M = mul(R, M); return M; }

    // ---- water: when the hull first goes under the line (the splash), and the crossings of the outline with the line now
    const inPoly43 = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    function crossings(Q, wy) { const xs = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; if ((a[1] - wy) * (b[1] - wy) < 0) xs.push(a[0] + ((wy - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); } return xs.sort((p, q) => p - q); }
    function waterTimes(S, o) {
      if (o._wt43 && o._wt43.S === S) return o._wt43; const W = watOf(o); if (!W) return hid(o, "_wt43", { S, tIn: null });
      const wy = wy43(W), dur = S.shotDur || 30; let tIn = null, xIn = null;
      if (wy != null) for (let t = W.at ?? 0; t <= dur + 1e-6; t += 1 / 30) { const M = fullM(S, o, t), Q = (o.poly || []).map((p) => ap(M, p)); if (Q.some((p) => p[1] > wy + 2 && (!W.poly || inPoly43(W.poly, p[0], p[1])))) { tIn = Math.round(t * 30) / 30; const xs = crossings(Q, wy); xIn = xs.length ? xs[xs.length - 1] : Q.reduce((m, p) => (p[1] > m[1] ? p : m), Q[0])[0]; break; } }
      return hid(o, "_wt43", { S, tIn, xIn, wy });
    }
    E43.waterTimes = (S, id) => { const ob = pieceOf(S, id); return ob ? waterTimes(S, ob.o) : null; };

    // ---- the wash: the crest's x at t, its height (dies out with distance), when it reaches a point / the quay edge
    const washOf = (o) => { const W = o.wash; if (!W || !W.from) return null; const tw = waterTimes(o._stage || CUR, o); return { at: W.at ?? (tw && tw.tIn != null ? tw.tIn + 0.15 : 0), from: W.from, dir: (W.dir ?? 1) < 0 ? -1 : 1, speed: W.speed ?? 300, reach: W.reach ?? 1400, h: W.h ?? 46, len: W.len ?? 260, over: W.over || null, color: W.color || "#33505c", foam: W.foam !== false }; };
    const washAt = (Wv, x) => Wv.at + Math.abs(x - Wv.from[0]) / Wv.speed;

    OBJ.plate_piece = {
      ...PP0,
      draw(E, o, t, on, S) {
        PP0.draw.call(this, E, o, t, on, S);
        if (!has43(o) || !E.img) return;
        S = S || o._stage;
        if (!E.wc43) {
          E.u43 = "e43pp" + ++UID43; E.wc43 = el("g", {}, null); E.pg.insertBefore(E.wc43, E.img); E.wc43.appendChild(E.img);
          E.fm43 = el("g", {}, E.pg); E.wash43 = el("g", {}, E.G); E.dust43 = el("g", {}, E.G);
          const W = watOf(o); if (W) { const cp = el("clipPath", { id: E.u43 + "w", clipPathUnits: "userSpaceOnUse" }, defs(S)); const d = W.poly ? `M-4000,-4000 H6000 V6000 H-4000 Z M${W.poly.map((p) => f1(p[0]) + "," + f1(p[1])).join(" L")} Z` : `M-4000,-4000 H6000 V${f1(W.y)} H-4000 Z`; el("path", { d, "clip-rule": "evenodd" }, cp); E.clip43 = `url(#${E.u43}w)`; }
        }
        // the matrix: what the earlier passes drew × topple × rock
        const M0 = parseM(E.img.getAttribute ? E.img.getAttribute("transform") : ""), T = toppleX(o, M0, t);
        let M = T ? mul(T.M, M0) : M0; const R = rockX(o, M0, t); if (R) M = mul(R, M);
        if (T || R) E.img.setAttribute("transform", matS(M));
        if (T && o.cover && E.cov) E.cov.setAttribute("opacity", on ? 1 : 0);
        if (o._swz43 != null && E.L) E.L.z = Math.max(E.L.z ?? -1e9, o._swz43); // a sweep: the hull draws over the ones it goes over
        const W = watOf(o), B = box(o);
        if (W && E.clip43) { if (t >= (W.at ?? -1e9)) E.wc43.setAttribute("clip-path", E.clip43); else E.wc43.removeAttribute ? E.wc43.removeAttribute("clip-path") : E.wc43.setAttribute("clip-path", "none"); }
        // ---- foam where the hull meets the water + the splash where it first went in
        const fl = [];
        if (W && on && W.foam !== false) {
          const wy = wy43(W), Q = (o.poly || []).map((p) => ap(M, p)), xs = wy != null ? crossings(Q, wy).filter((x) => !W.poly || inPoly43(W.poly, x, wy + 3)) : [];
          const Mp = fullM(S, o, Math.max(0, t - 0.15)), c1 = ap(M, [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2]), c0 = ap(Mp, [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2]);
          const sp = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) / 0.15, k = clamp(sp / 60, 0.22, 1), W2 = B[2] - B[0], fc = W.color || "#eef4f2";
          if (xs.length >= 2) {
            const x0 = xs[0], x1 = xs[xs.length - 1], n = clamp(Math.round((x1 - x0) / 26), 4, 40);
            for (let i = 0; i <= n; i++) { const r1 = rnd(E.u43 + "f" + i), x = lerp(x0, x1, i / n) + Math.sin(t * 3 + i) * 4, rx = (10 + 14 * r1) * (0.6 + 0.6 * k), ry = rx * 0.32; fl.push({ d: circ([x, wy + 1 + Math.sin(t * 5 + i * 1.7) * 1.5], rx, ry), fill: fc, op: (0.55 + 0.35 * r1) * (0.5 + 0.5 * k) }); }
            for (const xe of [x0, x1]) for (let i = 0; i < 4; i++) { const r1 = rnd(E.u43 + "e" + i + xe.toFixed(0)), up = (8 + 30 * k) * (0.5 + 0.5 * Math.abs(Math.sin(t * 7 + i * 2.1))); fl.push({ d: circ([xe + (r1 - 0.5) * 30, wy - up * 0.6], 7 + 9 * k * r1, 5 + 7 * k), fill: fc, op: 0.5 * k }); }
          }
          const tw = waterTimes(S, o);
          if (tw.tIn != null && W.splash !== false && t >= tw.tIn && t < tw.tIn + 2.4) {
            const v = t - tw.tIn, life = clamp(v / 0.12, 0, 1) * clamp(1 - (v - 0.6) / 1.8, 0, 1), Hs = Math.max(60, W2 * 0.09) * (W.big ?? 1);
            for (let i = 0; i < 16; i++) { const r1 = rnd(E.u43 + "s" + i), r2 = rnd(E.u43 + "t" + i), rise = Hs * (0.4 + 0.6 * r2) * Math.sin(Math.min(Math.PI, v * 2.2 + r1 * 0.4)), x = tw.xIn + (r1 - 0.5) * Hs * 1.4 * (0.6 + v), y = wy - Math.max(0, rise); fl.push({ d: circ([x, y], (10 + 18 * r2) * (1 + v * 0.6), (8 + 14 * r1) * (1 + v * 0.5)), fill: i % 4 ? fc : "#cfe0e4", op: 0.75 * life * (0.6 + 0.4 * r1) }); }
          }
        }
        pool(E, "fp43", E.fm43, fl); E.fm43.setAttribute("opacity", on ? 1 : 0);
        // ---- the wash: a dark rolling hump with a white crest, spilling over the quay edge
        const wl = [], Wv = o.wash ? washOf(o) : null;
        if (Wv && on && t >= Wv.at) {
          const v = t - Wv.at, xc = Wv.from[0] + Wv.dir * Wv.speed * v, dist = Math.abs(xc - Wv.from[0]), k = Math.pow(clamp(1 - dist / Wv.reach, 0, 1), 0.7), wy = Wv.from[1];
          if (k > 0.01) {
            const hh = Wv.h * k * clamp(v / 0.3, 0, 1), L = Wv.len, n = 18; let d = `M${f1(xc - Wv.dir * L * 1.6)},${f1(wy)} `, crest = "";
            for (let i = 0; i <= n; i++) { const s = -1.6 + (2.2 * i) / n, x = xc + Wv.dir * s * L, prof = s < 0 ? Math.exp(-((s * 1.1) ** 2)) : Math.exp(-((s * 3.2) ** 2)), y = wy - hh * prof; d += `L${f1(x)},${f1(y)} `; if (s > -0.5 && s < 0.35) crest += `${crest ? "L" : "M"}${f1(x)},${f1(y - 1)} `; }
            d += `L${f1(xc + Wv.dir * L * 0.6)},${f1(wy + 6)} L${f1(xc - Wv.dir * L * 1.6)},${f1(wy + 6)} Z`;
            wl.push({ d, fill: Wv.color, op: 0.9 }, { d: crest || "M0,0", stroke: "#f1f6f4", sw: 3 + 4 * k, op: 0.85 });
            if (Wv.foam) for (let i = 0; i < 10; i++) { const r1 = rnd("wf" + i), x = xc - Wv.dir * (r1 * L * 1.3), y = wy - hh * 0.25 * r1 + Math.sin(t * 4 + i) * 2; wl.push({ d: circ([x, y], 8 + 10 * r1, 3 + 3 * r1), fill: "#e9f1ef", op: 0.55 * k }); }
          }
          // over the quay edge: a sheet of water + spray, then it drains away (a wet sheen lingers)
          const ov = Wv.over;
          if (ov && ov.length >= 2) {
            const xs = ov.map((p) => p[0]), xe = Wv.dir > 0 ? Math.min(...xs) : Math.max(...xs), te = washAt(Wv, xe), ke = Math.pow(clamp(1 - Math.abs(xe - Wv.from[0]) / Wv.reach, 0, 1), 0.7);
            if (t >= te && ke > 0.02) {
              const u = t - te, up = Wv.h * ke * 1.6, life = clamp(u / 0.15, 0, 1) * clamp(1 - (u - 1.0) / 2.2, 0, 1);
              let sh = ""; ov.forEach((p, i) => { const tp = washAt(Wv, p[0]), w = clamp((t - tp) / 0.35, 0, 1); sh += `${i ? "L" : "M"}${f1(p[0])},${f1(p[1] - up * 0.35 * w * life)} `; }); for (let i = ov.length - 1; i >= 0; i--) sh += `L${f1(ov[i][0])},${f1(ov[i][1] + 10)} `; sh += "Z";
              wl.push({ d: sh, fill: "#c9dde2", op: 0.7 * life });
              for (let i = 0; i < 14; i++) { const r1 = rnd("ws" + i), r2 = rnd("wt" + i), p = ov[Math.floor(r1 * ov.length) % ov.length], tp = washAt(Wv, p[0]), w = t - tp; if (w < 0 || w > 1.6) continue; const h2 = up * (0.6 + r2) * Math.sin(Math.min(Math.PI, w * 2.6)); wl.push({ d: circ([p[0] + (r2 - 0.5) * 40, p[1] - Math.max(0, h2)], 8 + 12 * r2, 6 + 8 * r1), fill: "#f0f5f3", op: 0.7 * clamp(1 - w / 1.6, 0, 1) }); }
              if (u > 0.4 && u < 7) { let wt = ""; ov.forEach((p, i) => { wt += `${i ? "L" : "M"}${f1(p[0])},${f1(p[1] + 2)} `; }); for (let i = ov.length - 1; i >= 0; i--) wt += `L${f1(ov[i][0])},${f1(ov[i][1] + 18 * ke)} `; wl.push({ d: wt + "Z", fill: "#0e1418", op: 0.28 * clamp((u - 0.4) / 0.5, 0, 1) * clamp(1 - (u - 3) / 4, 0, 1) }); }
            }
          }
        }
        pool(E, "wp43", E.wash43, wl); E.wash43.setAttribute("opacity", on ? 1 : 0);
        // ---- topple: dust where its top lands
        const dl = []; const TT = topOf(o);
        if (T && T.landed && on && TT.dust !== false) { const v = t - T.tl, life = clamp(v / 0.1, 0, 1) * clamp(1 - (v - 0.5) / 1.2, 0, 1), Wd = Math.max(30, (B[3] - B[1]) * 0.35), dc = TT.dustColor || "#8c8273"; for (let i = 0; i < 9; i++) { const r1 = rnd(E.u43 + "d" + i), gr = 1 - Math.exp(-v * 2.5); if (life > 0.01) dl.push({ d: circ([T.tip[0] + (r1 - 0.5) * Wd * (1 + gr), T.tip[1] - Wd * 0.25 * gr * r1], Wd * (0.22 + 0.2 * gr), Wd * (0.16 + 0.14 * gr)), fill: dc, op: 0.3 * life }); } }
        pool(E, "dp43", E.dust43, dl);
      },
    };

    // ---- the wash heaves the boats in its way: roll + pitch keys from the moment the crest reaches them (originals kept for a re-mount)
    function washBoats(S, o) {
      const Wv = washOf(o); if (!Wv || o.wash.boats === false) return;
      const ids = Array.isArray(o.wash.boats) ? o.wash.boats : null;
      for (const ob of S.objs) {
        const b = ob.o; if (b.type !== "boat" || (ids && !ids.includes(b.id))) continue;
        const bx = Number.isFinite(b.x) ? b.x : null; if (bx == null) continue; const dist = (bx - Wv.from[0]) * Wv.dir; if (!ids && (dist < 0 || dist > Wv.reach)) continue;
        const k = Math.pow(clamp(1 - Math.abs(dist) / Wv.reach, 0.15, 1), 0.7), tb = washAt(Wv, bx), a = 7 * k * (b.washK ?? 1);
        if (!("_roll43" in b)) { hid(b, "_roll43", b.roll || null); hid(b, "_pitch43", b.pitch || null); }
        const keys = (base, amp) => { const own = (base || []).filter((q) => q[0] < tb - 0.05 || q[0] > tb + 3.2); const add = [[tb - 0.05, 0], [tb + 0.35, amp], [tb + 0.95, -amp * 0.7], [tb + 1.7, amp * 0.35], [tb + 2.7, 0]]; return own.concat(add).sort((p, q) => p[0] - q[0]); };
        b.roll = keys(b._roll43, a * Wv.dir); b.pitch = keys(b._pitch43, a * 0.5);
      }
    }
    // ---- the sweep: when a moving piece's leading low edge reaches a point
    function sweepGeo(S, o, spec) {
      const key = JSON.stringify(spec && spec.edge ? spec.edge : null);
      if (o._swg43 && o._swg43.S === S && o._swg43.key === key) return o._swg43;
      const B = box(o), dur = S.shotDur || 30, c = [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2], cA = ap(fullM(S, o, 0), c), cB = ap(fullM(S, o, dur), c), v = [cB[0] - cA[0], cB[1] - cA[1]];
      const edge = spec && spec.edge ? spec.edge : Math.abs(v[0]) >= Math.abs(v[1]) ? (v[0] >= 0 ? [[B[2], B[1]], [B[2], B[3]]] : [[B[0], B[1]], [B[0], B[3]]]) : v[1] >= 0 ? [[B[0], B[3]], [B[2], B[3]]] : [[B[0], B[1]], [B[2], B[1]]];
      const samples = []; for (let t = 0; t <= dur + 1e-6; t += 1 / 30) { const M = fullM(S, o, t); samples.push({ t, a: ap(M, edge[0]), b: ap(M, edge[1]) }); }
      return hid(o, "_swg43", { S, key, edge, samples, v });
    }
    // first t ≥ 0 the edge has passed point p(t) (it was ahead of the edge before), or null
    function sweepT(G, pAt, spec) {
      const pad = spec.pad ?? 12; let prev = null;
      for (const s of G.samples) {
        const e = [s.b[0] - s.a[0], s.b[1] - s.a[1]], len = Math.hypot(e[0], e[1]) || 1, n0 = [-e[1] / len, e[0] / len], n = n0[0] * G.v[0] + n0[1] * G.v[1] >= 0 ? n0 : [-n0[0], -n0[1]];
        const p = pAt(s.t), d = (p[0] - s.a[0]) * n[0] + (p[1] - s.a[1]) * n[1], u = ((p[0] - s.a[0]) * e[0] + (p[1] - s.a[1]) * e[1]) / (len * len);
        const lowB = s.b[1] >= s.a[1], band = (spec.band ?? 0.35 * len) / len, lo = -pad / len - (lowB ? 0 : band), hi = 1 + pad / len + (lowB ? band : 0);
        if (u >= lo && u <= hi) { if (d <= 0 && prev != null && prev > 0) return s.t; prev = d; } else prev = d > 0 ? d : prev;
      }
      return null;
    }
    // crowd kill wave `sweep` — dispatched from crowdKills (40a): uses the stage being drawn / mounted (CUR)
    OBJ.__e43sweep = function (C, members, W, out) {
      const S = CUR, id = typeof W.sweep === "string" ? W.sweep : W.sweep && W.sweep.piece, ob = pieceOf(S, id);
      if (!ob) { if (S) (S._e43warn || hid(S, "_e43warn", [])).push(`crowd kill sweep: no plate_piece "${id}" in the shot`); return; }
      const G = sweepGeo(S, ob.o, W), sd = S.shotDur ?? 30;
      members.forEach((m, i) => {
        if (out[i] != null && W.over !== true) return;
        const t = sweepT(G, (tt) => { const p = crowdState(C, m, tt); return [p.x, p.y]; }, W); if (t == null || t > sd + 0.05) return;
        const jit = ((m.ph * 131.7) % 1) * (W.jitter ?? 0.06);
        out[i] = { t: t + jit, style: W.style || "crush", fx: W.fx !== false, dur: W.fall ?? 0.3 }; hid(out[i], "_sw43", { bury: W.bury !== false, o: ob.o });
      });
    };
    // an object with `sweep`: the moment the edge passes its point
    function objSweepT(S, o) {
      const sp = typeof o.sweep === "string" ? { piece: o.sweep } : o.sweep, ob = pieceOf(S, sp && sp.piece); if (!ob) return null;
      const pb = o.type === "plate_piece" ? box(o) : null, pt = sp.pt || (pb ? [(pb[0] + pb[2]) / 2, pb[3]] : [o.x ?? (o.box ? (o.box[0] + o.box[2]) / 2 : 960), o.y ?? (o.box ? o.box[3] : 600)]);
      return sweepT(sweepGeo(S, ob.o, sp), () => pt, sp);
    }
    E43.sweepTimes = (S, id) => { const out = {}; for (const cw of (S && S.crowds) || []) { const K = cw.C._kills; if (K) K.forEach((k, i) => { if (k && k._sw43 && (!id || k._sw43.o.id === id)) out[`${cw.C.id || "crowd"}:${i}`] = k.t; }); } for (const ob of (S && S.objs) || []) if (ob.o.sweep && ob.o._swt43 != null) out[ob.o.id || ob.o.type] = ob.o._swt43; return out; };

    HOOKS.onMount("e043b_launch", {
      pre(S) {
        for (const ob of S.objs) { const o = ob.o; if (o.type === "plate_piece" && has43(o)) { for (const k of ["_wt43", "_swg43"]) if (o[k] !== undefined) hid(o, k, undefined); } }
        for (const ob of S.objs) if (ob.o.type === "plate_piece" && ob.o.wash) washBoats(S, ob.o);
      },
      post(S) {
        const prev = CUR; CUR = S;
        try {
          for (const ob of S.objs) { const o = ob.o; if (o.sweep) hid(o, "_swt43", objSweepT(S, o)); }
          const st = S.shot.stage || {}, shake = (t, d, a) => { st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; if (!st.fx.shake.some((q) => Math.abs(q[0] - t) < 0.05)) st.fx.shake.push([t, d, a]); };
          for (const ob of S.objs) { const o = ob.o; if (o.type !== "plate_piece" || !o.water || o.water.shake == null) continue; const tw = waterTimes(S, o); if (tw.tIn != null) shake(tw.tIn, 0.6, o.water.shake); }
          // a crowd with a sweep wave: its kills computed now, on this stage (the dispatch in crowdKills reads CUR)
          for (const cw of S.crowds || []) { const C = cw.C, ws = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : []; if (ws.some((w) => w && w.sweep)) { C._kills = null; crowdKills(C, cw.m); } }
          // the piece sorts in front of what it sweeps (`under: false` on the wave / the object = keep the depth sort)
          for (const ob of S.objs) if (ob.o.type === "plate_piece") hid(ob.o, "_swz43", null);
          const zUp = (id, y) => { const pc = pieceOf(S, id); if (pc && Number.isFinite(y)) hid(pc.o, "_swz43", Math.max(pc.o._swz43 ?? -1e9, y + 1)); };
          for (const cw of S.crowds || []) { const K = cw.C._kills; if (!K) continue; cw.m.forEach((m, i) => { const k = K[i]; if (!k || !k._sw43) return; const ws = Array.isArray(cw.C.kill) ? cw.C.kill : [cw.C.kill], W = ws.find((w) => w && w.sweep); if (W && W.under === false) return; const p = crowdState(cw.C, m, k.t); zUp(k._sw43.o.id, p.y); }); }
          for (const ob of S.objs) { const o = ob.o; if (!o.sweep || o._swt43 == null) continue; const sp = typeof o.sweep === "string" ? { piece: o.sweep } : o.sweep; if (sp.under !== false) zUp(sp.piece, o.type === "plate_piece" ? box(o)[3] : o.y ?? (o.box ? o.box[3] : null)); }
        } finally { CUR = prev; }
      },
    });
    // the swept: buried under the hull (faded out as it passes over them); swept objects fold flat and are gone
    HOOKS.onFrame("e043b_sweep", (S, t) => {
      if (!S) return;
      for (const cw of S.crowds || []) { const K = cw.C._kills; if (!K) continue; cw.m.forEach((m, i) => { const k = K[i]; if (!k || !k._sw43 || !k._sw43.bury || !m.F || !m.F.g || t < k.t) return; const a = 1 - sm((t - k.t - 0.12) / 0.35); if (a < 1) m.F.g.setAttribute("opacity", f3(a)); }); }
      for (const ob of S.objs) {
        const o = ob.o; if (!o.sweep) continue; const ts = o._swt43; if (o.type === "plate_piece" && o.cover && ob.E && ob.E.cov && ts != null && t >= ts) ob.E.cov.setAttribute("opacity", 1); /* a painted thing swept: its cover (the empty twin) shows */ const gs = [...(o.type === "plate_piece" ? [] : [ob.g, ob.E && ob.E.back]), ...(((ob.E && ob.E.layers) || []).map((l) => l.g))].filter((g) => g && g.setAttribute);
        if (ts == null || t < ts) { if (ob._sw43on) { for (const g of gs) { g.setAttribute("transform", ""); g.setAttribute("opacity", 1); } ob._sw43on = false; } continue; }
        const pb = o.type === "plate_piece" ? box(o) : null, u = sm((t - ts) / 0.28), base = pb ? [(pb[0] + pb[2]) / 2, pb[3]] : [o.x ?? 960, o.y ?? 600], k = 1 - 0.78 * u, M = [1 + 0.25 * u, 0, 0, k, base[0] - (1 + 0.25 * u) * base[0], base[1] - k * base[1]], a = 1 - sm((t - ts - 0.25) / 0.35);
        for (const g of gs) { g.setAttribute("transform", matS(M)); g.setAttribute("opacity", f3(a)); } ob._sw43on = true;
      }
    }, 46);
  }
