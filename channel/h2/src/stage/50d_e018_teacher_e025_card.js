  // ================================================================ H2-E018 (teacher, Halverton Park Academy, 2026-11-02)
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E018 teacher)". OBJ glass_burst (toughened glass bursting into crumbs), tackle (a
  // block and tackle hanging from a girder), lightning (a bolt + flash).
  {
    const EG = rng; // seeded randoms
    // ---- glass_burst: { pane: [[x,y] tl, tr, br, bl] | box: [x0, y0, x1, y1], at (the knock), from?: [x, y] (the struck edge
    //   point; default the pane's bottom-left corner), craze?: 0.22 (s the white crazing runs across the pane before it goes),
    //   n?: 70 (crumbs), fall?: px (560), ground?: y (crumbs stop and lie there), color?, seed? } — the painted pane stays until the
    //   burst: pair it with a `plate_fade { plate: <bare twin>, region: <the pane>, at: at + craze, dur: 0.05 }`. Drawn in front.
    function makeGlassBurst(g, o) {
      const r = EG(hash("gb" + (o.seed ?? 0) + (o.at ?? 0))), Q = o.pane || (o.box && [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]]) || [[0, 0], [100, 0], [100, 100], [0, 100]];
      const at = (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
      const F = o.from || Q[3], W = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), Hh = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), D = Math.hypot(W, Hh);
      const tint = el("path", { d: `M${Q.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L")} Z`, fill: "#f4fbff", opacity: 0 }, g);
      const web = [];
      for (let i = 0; i < 26; i++) {
        let px = F[0], py = F[1], d0 = 0;
        const ang = r() * Math.PI * 2, P = [[px, py]], L = D * (0.5 + r() * 0.7);
        while (d0 < L) { const st = 14 + r() * 26, a = ang + (r() - 0.5) * 0.8; px += Math.cos(a) * st; py += Math.sin(a) * st; d0 += st; P.push([px, py]); }
        web.push({ e: el("path", { d: "M" + P.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L"), fill: "none", stroke: "#ffffff", "stroke-width": 1.1 + r(), "stroke-linecap": "round", opacity: 0 }, g), d: Math.hypot(P[1][0] - F[0], P[1][1] - F[1]) / D });
      }
      const flash = el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, g);
      const c = o.color || "#cfeaf2", n = o.n || 70;
      const crumbs = Array.from({ length: n }, () => {
        const p = at(r(), r()), sz = 2.4 + r() * 4.6, e = el("path", { d: `M${-sz},${-sz * 0.6} L${sz * 0.7},${-sz} L${sz},${sz * 0.5} L${-sz * 0.4},${sz}Z`, fill: r() < 0.3 ? "#ffffff" : c, stroke: "#7fa9b6", "stroke-width": 0.5, opacity: 0 }, g);
        return { e, p, vx: (r() - 0.5) * 260 + (p[0] - F[0]) * 0.4, vy: -60 - r() * 160, spin: (r() - 0.5) * 900, del: r() * 0.08 };
      });
      return { tint, web, flash, crumbs, Q };
    }
    function drawGlassBurst(E, o, t, on) {
      const a = o.at ?? 0, cz = o.craze ?? 0.22, b = a + cz, F = o.from || E.Q[3], fall = o.fall || 560, G = 2600;
      const u = on ? clamp((t - a) / Math.max(0.01, cz), 0, 1) : 0, gone = on && t >= b;
      E.tint.setAttribute("opacity", on && t >= a && !gone ? (0.18 * u).toFixed(3) : 0);
      E.web.forEach((w) => E.web && w.e.setAttribute("opacity", on && t >= a && !gone && u >= w.d * 0.6 ? 0.9 : 0));
      const ft = t - b;
      E.flash.setAttribute("opacity", gone && ft < 0.12 ? (0.8 * (1 - ft / 0.12)).toFixed(3) : 0);
      E.flash.setAttribute("cx", F[0]); E.flash.setAttribute("cy", F[1]); E.flash.setAttribute("r", (20 + Math.max(0, ft) * 400).toFixed(1));
      E.crumbs.forEach((k) => {
        const tau = ft - k.del;
        if (!gone || tau < 0) { k.e.setAttribute("opacity", 0); return; }
        let x = k.p[0] + k.vx * tau, y = k.p[1] + k.vy * tau + 0.5 * G * tau * tau;
        const yMax = o.ground ?? k.p[1] + fall;
        if (y > yMax) { y = yMax; x = k.p[0] + k.vx * Math.sqrt(2 * Math.max(0, yMax - k.p[1]) / G); }
        const fade = o.ground != null ? 1 : clamp(1 - (tau - 0.5) / 0.5, 0, 1);
        k.e.setAttribute("opacity", fade.toFixed(3));
        k.e.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(k.spin * Math.min(tau, 1)).toFixed(0)})`);
      });
    }
    OBJ.glass_burst = { make: (g, o) => makeGlassBurst(g, o), draw: (E, o, t, on) => drawGlassBurst(E, o, t, on) };

    // ---- tackle: a block and tackle (two pulley blocks of `sheaves` wheels, four falls between) —
    //   { top: [x, y] (the hook on the girder), low: y | [[t, y]] (the lower block's hook) | { actor, gap? } (it rides above that
    //   actor's head: the loop she sits in hangs from it), sheaves?: 2, s?: 1 (block ≈ 46 px tall at 1), fall?: [x, y] | { actor,
    //   hand } (the hauling end runs from the top block to there), color? (rope #e8742a orange), squeal?: [[t0, t1]] (the blocks
    //   jiggle while the line runs) } — steel housings, dark wheels, an orange safety line. Drawn behind the actors unless front.
    function makeTackle(g, o) {
      const blk = () => { const G = el("g", {}, g); el("path", { d: "M-15,-23 Q-15,-29 -9,-29 L9,-29 Q15,-29 15,-23 L15,19 Q15,25 9,25 L-9,25 Q-15,25 -15,19 Z", fill: "#8d969c", stroke: INK, "stroke-width": 2 }, G); const n = o.sheaves || 2; for (let i = 0; i < n; i++) { const x = -6 + (12 * i) / Math.max(1, n - 1) * (n > 1 ? 1 : 0); el("circle", { cx: n > 1 ? x : 0, cy: -2, r: 8, fill: "#2c3135", stroke: INK, "stroke-width": 1.4 }, G); el("circle", { cx: n > 1 ? x : 0, cy: -2, r: 2.2, fill: "#c9cfd3" }, G); } return G; };
      const rope = o.color || "#e8742a";
      const falls = Array.from({ length: (o.sheaves || 2) * 2 }, () => el("path", { fill: "none", stroke: rope, "stroke-width": 3, "stroke-linecap": "round" }, g));
      const fallLine = el("path", { fill: "none", stroke: rope, "stroke-width": 3.4, "stroke-linecap": "round" }, g);
      const hookTop = el("path", { fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, g);
      const hookLow = el("path", { fill: "none", stroke: "#4f565b", "stroke-width": 3.2, "stroke-linecap": "round" }, g);
      return { T: blk(), B: blk(), falls, fallLine, hookTop, hookLow };
    }
    function drawTackle(E, o, t, on, S) {
      const all = [E.T, E.B, ...E.falls, E.fallLine, E.hookTop, E.hookLow];
      if (!on) { all.forEach((e) => e.setAttribute("opacity", 0)); return; }
      all.forEach((e) => e.setAttribute("opacity", 1));
      const s = o.s || 1, [tx, ty] = o.top, sq = (o.squeal || []).some(([a, b]) => t >= a && t <= b) ? Math.sin(t * 61) * 1.2 : 0;
      let ly;
      if (typeof o.low === "number") ly = o.low;
      else if (Array.isArray(o.low)) { ly = o.low[0][1]; for (let i = 0; i < o.low.length; i++) { const [t0, y0] = o.low[i], nx = o.low[i + 1]; if (t >= t0) ly = nx ? lerp(y0, nx[1], smooth(seg(t, t0, nx[0]))) : y0; } }
      else if (o.low && o.low.actor && S.actors[o.low.actor] && S.actors[o.low.actor].cur) { const A = S.actors[o.low.actor], hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1); ly = A.cur.y - (o.low.gap ?? 150) * hs; }
      else ly = ty + 200;
      const lx = tx + sq, topC = ty + 40 * s, lowC = ly - 28 * s;
      E.hookTop.setAttribute("d", `M${tx},${ty} L${tx},${(ty + 12 * s).toFixed(1)}`);
      E.T.setAttribute("transform", `translate(${tx},${(ty + 40 * s).toFixed(1)}) scale(${s})`);
      E.B.setAttribute("transform", `translate(${lx.toFixed(1)},${lowC.toFixed(1)}) scale(${s})`);
      E.hookLow.setAttribute("d", `M${lx.toFixed(1)},${(lowC + 25 * s).toFixed(1)} L${lx.toFixed(1)},${(lowC + 34 * s).toFixed(1)} Q${(lx + 7 * s).toFixed(1)},${(lowC + 42 * s).toFixed(1)} ${(lx + 6 * s).toFixed(1)},${(lowC + 31 * s).toFixed(1)}`);
      const n = E.falls.length;
      E.falls.forEach((e, i) => { const dx = (-12 + (24 * i) / Math.max(1, n - 1)) * s; e.setAttribute("d", `M${(tx + dx).toFixed(1)},${(topC + 6 * s).toFixed(1)} L${(lx + dx).toFixed(1)},${(lowC - 6 * s).toFixed(1)}`); });
      let fp = null;
      if (Array.isArray(o.fall)) fp = o.fall; else if (o.fall && o.fall.actor && S.actors[o.fall.actor] && S.actors[o.fall.actor].handPx) fp = S.actors[o.fall.actor].handPx[o.fall.hand ?? 1];
      if (fp) { const sx = tx + 15 * s, sy = topC - 2 * s, mid = [(sx + fp[0]) / 2, (sy + fp[1]) / 2 + Math.hypot(fp[0] - sx, fp[1] - sy) * 0.06]; E.fallLine.setAttribute("d", `M${sx.toFixed(1)},${sy.toFixed(1)} Q${mid[0].toFixed(1)},${mid[1].toFixed(1)} ${fp[0].toFixed(1)},${fp[1].toFixed(1)}`); }
      else E.fallLine.setAttribute("opacity", 0);
    }
    OBJ.tackle = { make: (g, o) => makeTackle(g, o), draw: (E, o, t, on, S) => drawTackle(E, o, t, on, S) };

    // ---- lightning: { from: [x, y] (in the cloud), to: [x, y] (the strike: a lamp post top), at, dur?: 0.32, branches?: 3,
    //   flash?: true (the whole frame blinks white twice), seed? } — a jagged white-violet bolt with a glow, two flickers, a spark
    //   burst where it lands. Drawn in front. Thunder is a sound (`sfx`), timed by the story (the count).
    function makeLightning(g, o) {
      const r = EG(hash("ltn" + (o.seed ?? 0))), A = o.from, B = o.to;
      const path = (a, b, k) => { const P = [a], n = 9; for (let i = 1; i < n; i++) { const u = i / n; P.push([lerp(a[0], b[0], u) + (r() - 0.5) * k, lerp(a[1], b[1], u) + (r() - 0.5) * k * 0.3]); } P.push(b); return P; };
      const main = path(A, B, Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.18), bolts = [main];
      for (let i = 0; i < (o.branches ?? 3); i++) { const s0 = main[2 + Math.floor(r() * 5)], e = [s0[0] + (r() - 0.5) * 300, s0[1] + 80 + r() * 160]; bolts.push(path(s0, e, 60)); }
      const dd = (P) => "M" + P.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L");
      const glow = bolts.map((P, i) => el("path", { d: dd(P), fill: "none", stroke: "#b9a8ff", "stroke-width": i ? 7 : 14, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g));
      const core = bolts.map((P, i) => el("path", { d: dd(P), fill: "none", stroke: "#ffffff", "stroke-width": i ? 2 : 4.5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g));
      const spark = el("circle", { cx: B[0], cy: B[1], r: 30, fill: "#fff6d8", opacity: 0 }, g);
      const scr = el("rect", { x: -4000, y: -3000, width: 10000, height: 7000, fill: "#eef0ff", opacity: 0 }, g);
      return { glow, core, spark, scr };
    }
    function drawLightning(E, o, t, on) {
      const a = o.at ?? 0, d = o.dur ?? 0.32, u = t - a;
      const lit = on && u >= 0 && u <= d && !(u > d * 0.35 && u < d * 0.55);
      E.glow.forEach((e) => e.setAttribute("opacity", lit ? 0.55 : 0)); E.core.forEach((e) => e.setAttribute("opacity", lit ? 1 : 0));
      E.spark.setAttribute("opacity", on && u >= 0 && u < d + 0.2 ? (0.9 * (1 - u / (d + 0.2))).toFixed(3) : 0);
      E.spark.setAttribute("r", (30 + Math.max(0, u) * 160).toFixed(1));
      E.scr.setAttribute("opacity", o.flash === false || !on ? 0 : lit ? (u < d * 0.35 ? 0.55 : 0.35) : 0);
    }
    // ---- motion 30 (H2-E018 fix pass E3, 2026-11-22; set-pieces.md "Lightning strike (motion 30)"): a REAL strike — a jagged, forking
    //   bolt (midpoint-displaced, 2 levels of forks, continued up past `from` into the sky), the frame whited out for 3 frames, a dark
    //   gap and one re-strike, a tiny 2-frame burst at the strike point, sparks thrown out under gravity, a white-hot split running down
    //   from the strike point that cools to orange in ~0.8 s. No lingering disc. Extra keys: `w?` (1: bolt width), `split?` (true |
    //   false | { len? (90 px), dir? (deg from straight down, 0) }), `sparks?` (26), `sky?` (true: continue the bolt up into the cloud).
    function makeLightning30(g, o, id) {
      const r = EG(hash("ltn30" + (o.seed ?? 0))), A = o.from, B = o.to, u = String(id || "ltn").replace(/[^a-zA-Z0-9_-]/g, "") + "l30", W = o.w ?? 1;
      const jag = (a, b, disp, depth) => { let P = [a, b]; for (let k = 0; k < depth; k++) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L, d = (r() - 0.5) * disp * Math.pow(0.56, k); Q.push([(p[0] + q[0]) / 2 + nx * d, (p[1] + q[1]) / 2 + ny * d], q); } P = Q; } return P; };
      const len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, main = jag(A, B, len * 0.34, 6);
      if (o.sky !== false) { const top = jag([A[0] + (A[0] - B[0]) * 0.25 + (r() - 0.5) * 120, A[1] - Math.max(900, len)], A, Math.max(900, len) * 0.3, 5); main.unshift(...top.slice(0, -1)); }
      const nA = main.findIndex((p) => p === A), i0 = Math.max(2, nA), bolts = [{ P: main, w: 1, lv: 0 }];
      const fork = (P, lv, n) => { for (let k = 0; k < n; k++) { const j = Math.floor(lerp(i0 * (lv ? 0 : 1) + 1, P.length * 0.8, r())), s0 = P[Math.min(P.length - 2, j)], s1 = P[Math.min(P.length - 1, j + 3)], ang = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]) + (r() < 0.5 ? -1 : 1) * (0.35 + 0.6 * r()), bl = len * (lv ? 0.12 + 0.12 * r() : 0.22 + 0.26 * r()), e = [s0[0] + Math.cos(ang) * bl, s0[1] + Math.abs(Math.sin(ang)) * bl], Q = jag(s0, e, bl * 0.4, 4); bolts.push({ P: Q, w: lv ? 0.32 : 0.55, lv: lv + 1 }); if (!lv) fork(Q, 1, r() < 0.6 ? 1 : 0); } };
      fork(main, 0, o.branches ?? 4);
      const dd = (P) => "M" + P.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L");
      const defs = el("defs", {}, g), bf = el("filter", { id: u + "b", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs); el("feGaussianBlur", { stdDeviation: 9 }, bf);
      const gr = el("radialGradient", { id: u + "r" }, defs); [[0, "#ffffff", 1], [0.35, "#fff4d2", 0.9], [1, "#ffd27a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
      const scr = el("rect", { x: -4000, y: -3000, width: 10000, height: 7000, fill: "#f4f6ff", opacity: 0 }, g);
      const halo = el("g", { filter: `url(#${u}b)`, opacity: 0 }, g), G = el("g", { opacity: 0 }, g);
      const L = bolts.map((b) => ({ b, h: el("path", { d: dd(b.P), fill: "none", stroke: "#a993ff", "stroke-width": 26 * W * b.w, "stroke-linecap": "round", "stroke-linejoin": "round" }, halo),
        m: el("path", { d: dd(b.P), fill: "none", stroke: "#d8ceff", "stroke-width": 8 * W * b.w, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.85 }, G),
        c: el("path", { d: dd(b.P), fill: "none", stroke: "#ffffff", "stroke-width": Math.max(1.2, 3.6 * W * b.w), "stroke-linecap": "round", "stroke-linejoin": "round" }, G) }));
      const burst = el("circle", { cx: B[0], cy: B[1], r: 0, fill: `url(#${u}r)`, opacity: 0 }, g);
      const SP = o.split === false ? null : typeof o.split === "object" ? o.split : {}; let split = null;
      if (SP) { const sl = SP.len ?? 90, sa = (SP.dir ?? 0) * D2R, e = [B[0] + Math.sin(sa) * sl, B[1] + Math.cos(sa) * sl], P = jag(B, e, sl * 0.25, 3);
        split = { gl: el("path", { d: dd(P), fill: "none", stroke: "#ff9a3a", "stroke-width": 10, "stroke-linecap": "round", filter: `url(#${u}b)`, opacity: 0 }, g), c: el("path", { d: dd(P), fill: "none", stroke: "#fff8e0", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, g) }; }
      const sparks = Array.from({ length: o.sparks ?? 26 }, () => { const a = -Math.PI * (0.05 + 0.9 * r()), v = 280 + 620 * r(); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.9, life: 0.3 + 0.5 * r(), w: 1.4 + 1.6 * r(), e: el("path", { fill: "none", stroke: "#fff1c0", "stroke-linecap": "round", opacity: 0 }, g) }; });
      return { m30: true, scr, halo, G, L, burst, split, sparks };
    }
    // the flash / flicker run on VIDEO time (a slow-motion window — stage.time — must not stretch the 3-frame white-out); sparks and the
    // split's cooling stay on the stage clock (they slow down with the shot)
    const vidT30 = (S, t) => { const T = S && S.shot && S.shot.stage && S.shot.stage.time; if (!T) return t; try { let lo = -5, hi = 200; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (H2R.warp(T, m) < t) lo = m; else hi = m; } return (lo + hi) / 2; } catch (e) { return t; } };
    function drawLightning30(E, o, t, on) {
      const a = o.at ?? 0, d = o.dur ?? 0.4, us = t - a, S = o._stage, u = us < 0 ? us : vidT30(S, t) - vidT30(S, a), FR = 1 / 30, k = d / 0.4, B = o.to;
      if (!on || us < 0 || us > d + 1.2) { E.scr.setAttribute("opacity", 0); E.halo.setAttribute("opacity", 0); E.G.setAttribute("opacity", 0); E.burst.setAttribute("opacity", 0); if (E.split) { E.split.gl.setAttribute("opacity", 0); E.split.c.setAttribute("opacity", 0); } E.sparks.forEach((s) => s.e.setAttribute("opacity", 0)); return; }
      // main stroke 0 … 0.14 (3 white-out frames), dark gap, one re-strike (main channel, few forks), fade
      let bolt = 0, forks = 0, flash = 0;
      if (u < 3 * FR) { bolt = 1; forks = 1; flash = [0.9, 0.72, 0.42][Math.min(2, Math.floor(u / FR))]; }
      else if (u < 0.14 * k) { bolt = 0.75; forks = 0.55; flash = 0.08; }
      else if (u < 0.19 * k) { bolt = 0; forks = 0; }
      else if (u < 0.19 * k + 2 * FR) { bolt = 1; forks = 0.35; flash = 0.3; }
      else if (u < d) { const f = 1 - (u - 0.19 * k - 2 * FR) / Math.max(FR, d - 0.19 * k - 2 * FR); bolt = 0.8 * f; forks = 0.2 * f; }
      if (o.flash === false) flash = 0;
      E.scr.setAttribute("opacity", flash.toFixed(3));
      E.G.setAttribute("opacity", bolt > 0 || forks > 0 ? 1 : 0); E.halo.setAttribute("opacity", (0.7 * Math.max(bolt, forks)).toFixed(3));
      E.L.forEach((P) => { const v = P.b.lv === 0 ? bolt : forks * (P.b.lv === 1 ? 1 : 0.8); P.c.setAttribute("opacity", v.toFixed(3)); P.m.setAttribute("opacity", (0.85 * v).toFixed(3)); P.h.setAttribute("opacity", v.toFixed(3)); });
      // the burst at the strike point: 2 frames, small, then gone
      const bu = u < 2 * FR ? 1 - u / (2 * FR) * 0.4 : u < 0.19 * k + 2 * FR && u >= 0.19 * k ? 0.6 : 0;
      E.burst.setAttribute("opacity", bu.toFixed(3)); E.burst.setAttribute("r", (bu ? 34 + 30 * (u / (2 * FR)) : 0).toFixed(1));
      if (E.split) { const c = clamp(us / 0.8, 0, 1), on2 = us >= 0 && c < 1, col = c < 0.25 ? "#fff8e0" : c < 0.6 ? "#ffc070" : "#ff7a2a"; E.split.c.setAttribute("stroke", col); E.split.c.setAttribute("opacity", on2 ? (1 - c * c).toFixed(3) : 0); E.split.gl.setAttribute("opacity", on2 ? (0.7 * (1 - c)).toFixed(3) : 0); }
      E.sparks.forEach((s) => { const tt = us; if (tt > s.life) { s.e.setAttribute("opacity", 0); return; } const p = (q) => [B[0] + s.vx * q, B[1] + s.vy * q + 700 * q * q], p1 = p(tt), p0 = p(Math.max(0, tt - 0.035)), f = 1 - tt / s.life;
        s.e.setAttribute("d", `M${p0[0].toFixed(1)},${p0[1].toFixed(1)} L${p1[0].toFixed(1)},${p1[1].toFixed(1)}`); s.e.setAttribute("stroke-width", (s.w * (0.5 + 0.5 * f)).toFixed(2)); s.e.setAttribute("stroke", f > 0.6 ? "#fff6d8" : f > 0.3 ? "#ffc24a" : "#ff7a2a"); s.e.setAttribute("opacity", Math.min(1, f * 1.6).toFixed(3)); });
    }
    OBJ.lightning = { make: (g, o, id) => (M30E(o._stage) ? makeLightning30(g, o, id) : makeLightning(g, o)), draw: (E, o, t, on) => (E.m30 ? drawLightning30(E, o, t, on) : drawLightning(E, o, t, on)) };
  }

  // ==== H2-E025 P05 CARD BEGIN (2026-11-03, owner review: "the licence card was a flat rectangle")
  // OBJ licence_card — a train driver's licence card held up close to the camera: { type: "licence_card", x, y (card centre,
  // stage px), w? (card width px, 380), rot? (deg, -6), at?, until?, who? ("isla": the photo = that cast figure, head and
  // shoulders, front view, as on the cast), expr? ("neutral"), band? ("#26334a" rail-company navy), stripe? ("#d9a521"),
  // flip?: [[t, 0..1]] (0 = the card's back toward us, 1 = its face; turns about its vertical axis), rise? (s, 0.4: slides
  // up into the frame from `at`), hold?: "right" | "left" | false (a stick hand pinching the lower corner, arm off the bottom),
  // front? (default true) }. No readable text: grey lines stand for the printed fields.
  OBJ.licence_card = {
    make: (g, o, id) => {
      const w = o.w || 380, h = w * 0.63, uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "lc";
      const R = el("g", { opacity: 0 }, g), HAND = el("g", {}, R), C = el("g", {}, R), FACE = el("g", {}, C), BACK = el("g", {}, C);
      const rr = h * 0.08, card = { x: -w / 2, y: -h / 2, width: w, height: h, rx: rr };
      const cp = el("clipPath", { id: uid }, el("defs", {}, R)); el("rect", card, cp);
      // face
      el("rect", { ...card, fill: "#f6f4ee" }, FACE);
      const FC = el("g", { "clip-path": `url(#${uid})` }, FACE);
      el("rect", { x: -w / 2, y: -h / 2, width: w, height: h * 0.2, fill: o.band || "#26334a" }, FC);
      el("rect", { x: -w / 2, y: -h / 2 + h * 0.2, width: w, height: h * 0.035, fill: o.stripe || "#d9a521" }, FC);
      el("rect", { x: -w / 2, y: h / 2 - h * 0.06, width: w, height: h * 0.06, fill: o.band || "#26334a" }, FC);
      // the rail company's mark: a ring with two rails through it (no letters)
      const lx = -w / 2 + h * 0.13, ly = -h / 2 + h * 0.1, lr = h * 0.065;
      el("circle", { cx: lx, cy: ly, r: lr, fill: "none", stroke: "#f6f4ee", "stroke-width": h * 0.016 }, FC);
      el("path", { d: `M${lx - lr * 1.5},${ly - lr * 0.3} L${lx + lr * 1.5},${ly - lr * 0.3} M${lx - lr * 1.5},${ly + lr * 0.3} L${lx + lr * 1.5},${ly + lr * 0.3}`, stroke: "#f6f4ee", "stroke-width": h * 0.014 }, FC);
      for (let i = 0; i < 3; i++) el("rect", { x: -w / 2 + h * 0.32 + i * w * 0.12, y: -h / 2 + h * 0.08, width: w * 0.09, height: h * 0.04, rx: h * 0.02, fill: "#8d9bb3" }, FC);
      // the photo box with the cast figure's head and shoulders
      const bx = -w / 2 + w * 0.06, by = -h / 2 + h * 0.3, bw = w * 0.27, bh = h * 0.6, pcid = uid + "p";
      const pcp = el("clipPath", { id: pcid }, el("defs", {}, R)); el("rect", { x: bx, y: by, width: bw, height: bh, rx: h * 0.02 }, pcp);
      el("rect", { x: bx, y: by, width: bw, height: bh, rx: h * 0.02, fill: "#cddbe6" }, FC);
      const PG = el("g", { "clip-path": `url(#${pcid})` }, FC);
      let F = null;
      try {
        const spec = resolve(data().cast, o.who || "isla", data().world, 0);
        F = figure(PG, spec, { tag: ":" + uid });
        const s = (bh * 0.52) / 24, hcy = by + bh * 0.42;
        F._lc = { x: bx + bw / 2, y: hcy + 86 * s * (spec.height || 1), s };
      } catch (e) { F = null; }
      el("rect", { x: bx, y: by, width: bw, height: bh, rx: h * 0.02, fill: "none", stroke: "#7d8a94", "stroke-width": h * 0.012 }, FC);
      // printed fields (neutral grey lines), the chip, a hologram dot
      const fx = bx + bw + w * 0.06;
      [[0.36, 0.42], [0.47, 0.32], [0.58, 0.38], [0.69, 0.26], [0.8, 0.3]].forEach(([yy, ww], i) => el("rect", { x: fx, y: -h / 2 + h * yy, width: w * ww, height: h * (i ? 0.035 : 0.05), rx: h * 0.018, fill: i ? "#a9b0b6" : "#5d6870" }, FC));
      el("rect", { x: w / 2 - w * 0.17, y: -h / 2 + h * 0.62, width: w * 0.11, height: h * 0.14, rx: h * 0.025, fill: "#d8b65a", stroke: "#8e7430", "stroke-width": h * 0.01 }, FC);
      el("circle", { cx: w / 2 - w * 0.1, cy: -h / 2 + h * 0.38, r: h * 0.05, fill: "#c9d8e8", stroke: "#9fb4c8", "stroke-width": h * 0.01, opacity: 0.85 }, FC);
      el("rect", { ...card, fill: "none", stroke: "#141414", "stroke-width": Math.max(2.5, h * 0.022) }, FACE);
      // back: plain, a dark magnetic stripe, a signature panel, fine lines
      el("rect", { ...card, fill: "#e9e6de" }, BACK);
      const BC = el("g", { "clip-path": `url(#${uid})` }, BACK);
      el("rect", { x: -w / 2, y: -h / 2 + h * 0.12, width: w, height: h * 0.17, fill: "#1f2226" }, BC);
      el("rect", { x: -w / 2 + w * 0.07, y: -h / 2 + h * 0.4, width: w * 0.55, height: h * 0.14, fill: "#f7f5ef", stroke: "#b9b3a6", "stroke-width": h * 0.008 }, BC);
      for (let i = 0; i < 3; i++) el("rect", { x: -w / 2 + w * 0.07, y: -h / 2 + h * (0.64 + i * 0.09), width: w * (0.7 - i * 0.15), height: h * 0.025, rx: h * 0.012, fill: "#bdb7aa" }, BC);
      el("rect", { ...card, fill: "none", stroke: "#141414", "stroke-width": Math.max(2.5, h * 0.022) }, BACK);
      // the hand: a bold ink arm from below the frame, the fist on the lower corner, the thumb over the card's face
      if (o.hold !== false) {
        const sd = o.hold === "left" ? -1 : 1, hx = sd * (w / 2 - w * 0.06), hy = h / 2 - h * 0.04, k = w / 380;
        el("path", { d: `M${hx + sd * 160 * k},${hy + 560 * k} C${hx + sd * 150 * k},${hy + 260 * k} ${hx + sd * 60 * k},${hy + 120 * k} ${hx},${hy + 14 * k}`, stroke: "#141414", "stroke-width": 26 * k, fill: "none", "stroke-linecap": "round" }, HAND);
        el("circle", { cx: hx, cy: hy + 14 * k, r: 30 * k, fill: "#141414" }, HAND);
        { const th = el("path", { d: `M${hx - sd * 6 * k},${hy - 4 * k} L${hx - sd * 40 * k},${hy - 30 * k}`, stroke: "#141414", "stroke-width": 19 * k, "stroke-linecap": "round" }, R); R.__thumb = th; }
      }
      return { R, C, FACE, BACK, F, w, h };
    },
    draw: (E, o, t, on) => {
      const a = o.at || 0, vis = on && t >= a && (o.until == null || t < o.until);
      E.R.setAttribute("opacity", vis ? 1 : 0);
      if (!vis) return;
      const u = EASE.out(seg(t, a, a + (o.rise ?? 0.4))), fl = o.flip ? kNumE25(o.flip, t, 1) : 1;
      const sx = Math.max(0.04, Math.abs(Math.cos(Math.PI * (1 - fl))));
      E.FACE.setAttribute("opacity", fl >= 0.5 ? 1 : 0); E.BACK.setAttribute("opacity", fl >= 0.5 ? 0 : 1);
      if (E.R.__thumb) E.R.__thumb.setAttribute("opacity", fl >= 0.5 ? 1 : 0);
      E.C.setAttribute("transform", `scale(${sx.toFixed(3)},1)`);
      const wob = Math.sin(t * 1.7) * 0.6;
      E.R.setAttribute("transform", `translate(${o.x.toFixed(1)},${(o.y + (1 - u) * 700).toFixed(1)}) rotate(${((o.rot ?? -6) + wob).toFixed(2)})`);
      if (E.F && E.F._lc && fl >= 0.5) { const q = E.F._lc; draw(E.F, { x: q.x, y: q.y, s: q.s, face: 1, pose: POSE.stand_front(), expr: o.expr || "neutral", t: 0.37 }); }
    },
  };
  function kNumE25(k, t, d0) { if (!k || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smooth(seg(t, k[i][0], k[i + 1][0]))); return k[k.length - 1][1]; }
  // ==== H2-E025 P05 CARD END