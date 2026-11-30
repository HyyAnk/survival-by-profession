  // ================================================================ H2-E037 ENGINE PASS E · the arc flash set piece, part 1: the build-up + the fault (2026-11-30, no motion level)
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E037 pass E: the arc flash set piece". Opt-in by name only: NEW object types `yard_corona`,
  // `arc_chain`, NEW keys `ground_cables.cables[].fault / whip` (+ `ground_cables.whip`), crowd `kill: { arc }`, `dead_sea { arc }`.
  // A shot that names none of them draws exactly as before.
  //   OBJ yard_corona (E1, the yard hums) { points: [[x, y, r?], …] (bushing tops / transformer heads: a pulsing corona each), at?, until?,
  //     keys?: [[t, k], …] (intensity; default 0 → k over `rise` s from at), k? (1), rise? (3), color? ("#a8c4ff"), core? ("#f4f8ff"),
  //     lines?: [[[x, y], …], …] (grounding cables / bus bars: small bright arcs crawl along them), crawl? (arcs / s per line at k = 1, 2),
  //     insulators?: [[x, y], …] (small glowing beads), lamps?: [[x, y, r?], …] (yard lamps that flicker and stutter with the hum),
  //     shimmer? (true: a wavering hum haze over each point), seed? }
  //   OBJ arc_chain (E2, the fault) { path: [[x, y, gy?], …] (frame tops / bar ends across the yard, in the order the fault jumps; gy = that
  //     node's ground line: a bolt strikes down to it + a light pool + sparks bounce on it), at (the first jump), gap? (s between jumps,
  //     0.14), hold? (s a bolt keeps burning, 0.9), end? (s: every bolt burns until then instead), width? (core px, 4), color? ("#a9d4ff"),
  //     branches? (3), rough? (0.24), bloom? (px, 90), pool? (px, 240; false = none), sparks? (16 per node; false = none), wash? (0.22: the
  //     whole frame flickers blue-white with the arcs; 0 = none), reach? (px, 760: the light on the figures), clip?: [[x, y], …] (draw only
  //     inside: a window), cables?: "<ground_cables id>" (each cable whips and burns through when the chain reaches its nearest node),
  //     bursts?: [{ x, y (the tank's foot), size? (px, 90), t? (default: the chain at its nearest node + 0.15), lid? (true: the lid blown up),
  //     oil? (true: an oil fire that stays + a smoke column), smoke? }], silhouette? (0..1: how black the figures go while arcs burn — read
  //     by stage.silhouette `auto`), seed? }
  //   ground_cables { …, whip?: true, cables: [{ …, fault?: t (this cable's own fault), whip?: true }] } — the cable whips (a wave runs
  //     along it), goes white-hot, burns through in the middle; the two ends swing down from their clamps glowing orange and cool.
  //   crowd `kill: { arc: "<arc_chain id>", style? ("shock_stiff"), frac?, fall?, jitter? }` — each dead one is struck when the chain's
  //     front reaches it (jerks rigid, crackles, drops: pass C `shock_stiff`); `dead_sea { arc: "<arc_chain id>" }` — the far rows the same.
  {
    const fA = (v) => (Math.round(v * 10) / 10).toString(), f3A = (v) => (Math.round(v * 1000) / 1000).toString();
    const hidA = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const guardA = (k) => { if (OBJ[k]) throw new Error("H2 stage: E037E object name taken: " + k); };
    const smA = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const rA = (s) => (hash(String(s)) % 100003) / 100003;
    const sidA = (id) => String(id).replace(/[^a-zA-Z0-9_-]/g, "");
    const kA = (k, t, d0) => { if (typeof k === "number") return k; if (!k || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smA((t - k[i][0]) / (k[i + 1][0] - k[i][0] || 1))); return k[k.length - 1][1]; };
    const E37E = (window.H2Stage.E037E = window.H2Stage.E037E || {});
    const EVE = E37E._ev || (E37E._ev = []);
    E37E.events = (S) => { const out = []; for (const fn of EVE) { try { out.push(...(fn(S) || [])); } catch (e) { /* one block's events must not stop the others */ } } return out; };
    // foley: heard through pass B's route (pipeline/h2/foley.mjs reads H2Stage.E037B.events) — no new foley.mjs branch
    { const B = (window.H2Stage.E037B = window.H2Stage.E037B || {}), EB = B._ev || (B._ev = []); EB.push((S) => E37E.events(S)); }
    const polyA = (q) => "M" + q.map((p) => fA(p[0]) + "," + fA(p[1])).join("L") + "Z";
    const lineA = (P) => P.map((p, i) => (i ? "L" : "M") + fA(p[0]) + "," + fA(p[1])).join("");
    // a jagged bolt from a to b (midpoint displacement), deterministic for a seed
    function boltPts(a, b, rnd, rough, depth) {
      let P = [a, b];
      for (let d = 0; d < depth; d++) {
        const N = [P[0]];
        for (let i = 1; i < P.length; i++) {
          const p = P[i - 1], q = P[i], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, off = (rnd() - 0.5) * L * rough * (d ? 1 : 1.3);
          N.push([(p[0] + q[0]) / 2 - (dy / L) * off, (p[1] + q[1]) / 2 + (dx / L) * off], q);
        }
        P = N;
      }
      return P;
    }
    // a polyline point at fraction u of its length
    function alongA(P, u) {
      let L = 0; const seg = []; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); L += l; }
      let d = clamp(u, 0, 1) * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const v = seg[i] ? d / seg[i] : 0; return [lerp(P[i][0], P[i + 1][0], v), lerp(P[i][1], P[i + 1][1], v), Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]), L]; } d -= seg[i]; }
      return [P[0][0], P[0][1], 0, L];
    }
    const glowDefs = (E, defs, id, sd) => { const f = el("filter", { id, x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, f); return `url(#${id})`; };
    const radial = (defs, id, stops) => { const g = el("radialGradient", { id }, defs); stops.forEach(([u, c, a]) => el("stop", { offset: u, "stop-color": c, "stop-opacity": a }, g)); return `url(#${id})`; };

    // ---------------------------------------------------------------- E1. yard_corona
    guardA("yard_corona");
    const coronaK = (o, t) => { if (o.until != null && t >= o.until) return 0; const a = o.at ?? 0; if (o.keys) return Math.max(0, kA(o.keys, t, 0)); if (t < a) return 0; return (o.k ?? 1) * smA((t - a) / (o.rise ?? 3)); };
    OBJ.yard_corona = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidA(id) + "yc", P: [] }, defs = el("defs", {}, E.G), col = o.color || "#a8c4ff";
        if (Array.isArray(o.clip) && o.clip.length >= 3) { const cp = el("clipPath", { id: E.id + "c" }, defs); el("path", { d: polyA(o.clip) }, cp); E.G.setAttribute("clip-path", `url(#${E.id}c)`); }
        E.halo = radial(defs, E.id + "h", [[0, "#ffffff", 0.95], [0.18, col, 0.8], [0.45, col, 0.35], [1, col, 0]]);
        E.lampG = radial(defs, E.id + "l", [[0, "#ffe2a8", 0.9], [0.3, "#ffb860", 0.4], [1, "#ff9a40", 0]]);
        E.bl = glowDefs(E, defs, E.id + "b", 3);
        E.amb = (o.ambient ?? 0.35) > 0 && (o.points || []).length ? el("ellipse", { fill: E.halo, opacity: 0, style: "mix-blend-mode:screen" }, E.G) : null;
        E.hz = el("path", { fill: "none", stroke: "#dfe9ff", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, E.G);
        for (const p of o.points || []) E.P.push({ p, h: el("ellipse", { cx: p[0], cy: p[1], fill: E.halo, opacity: 0 }, E.G) });
        E.lamps = (o.lamps || []).map((p) => el("circle", { cx: p[0], cy: p[1], r: p[2] ?? 60, fill: E.lampG, opacity: 0 }, E.G));
        E.ins = (o.insulators || []).map((p) => el("circle", { cx: p[0], cy: p[1], r: 9, fill: E.halo, opacity: 0 }, E.G));
        E.fg = el("path", { fill: "none", stroke: col, "stroke-width": 4.5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, filter: E.bl }, E.G);
        E.fil = el("path", { fill: "none", stroke: "#e6eeff", "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G);
        E.cg = el("path", { fill: "none", stroke: col, "stroke-width": 12, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, filter: E.bl }, E.G);
        E.cc = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G);
        E.core = el("path", { fill: o.core || "#f4f8ff", opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t) {
        const k = coronaK(o, t); E.G.setAttribute("opacity", k > 0.005 ? 1 : 0); if (k <= 0.005) return;
        const fr = Math.floor(t * 15), sd = o.seed ?? 37;
        let fil = "", core = "", hz = "";
        E.P.forEach((q, i) => {
          const [x, y] = q.p, r = q.p[2] ?? 60, pulse = 0.72 + 0.18 * Math.sin(t * 6.1 + i * 1.7) + 0.1 * Math.sin(t * 23 + i);
          q.h.setAttribute("rx", fA(r * (1.4 + 1.6 * k) * pulse)); q.h.setAttribute("ry", fA(r * (1.1 + 1.2 * k) * pulse)); q.h.setAttribute("opacity", f3A(Math.min(1, 1.25 * k * pulse)));
          // corona filaments: short jagged spikes round the point
          const R = (j) => rA(`yc${sd}:${i}:${fr}:${j}`), n = Math.round(6 + 6 * k);
          for (let j = 0; j < n; j++) { if (R(j) > 0.35 + 0.6 * k) continue; const a = R(j + 40) * 6.283, r0 = r * 0.16, r1 = r * (0.35 + 0.45 * R(j + 80) * k); let px = x + Math.cos(a) * r0, py = y + Math.sin(a) * r0 * 0.8; fil += `M${fA(px)},${fA(py)}`; for (let s = 1; s <= 3; s++) { const rr = lerp(r0, r1, s / 3), aa = a + (R(j * 7 + s) - 0.5) * 0.7; px = x + Math.cos(aa) * rr; py = y + Math.sin(aa) * rr * 0.8; fil += `L${fA(px)},${fA(py)}`; } }
          const cr = r * 0.09 * (0.8 + 0.4 * k); core += `M${fA(x - cr)},${fA(y)}a${fA(cr)},${fA(cr)} 0 1,0 ${fA(2 * cr)},0a${fA(cr)},${fA(cr)} 0 1,0 ${fA(-2 * cr)},0`;
          if (o.shimmer !== false) for (let s = 0; s < 3; s++) { const ph = ((t * 0.6 + s / 3 + i * 0.13) % 1), yy = y - r * (0.3 + ph * 2.2), w = r * (0.5 + 0.3 * s); hz += `M${fA(x - w)},${fA(yy)}`; for (let u = 1; u <= 8; u++) hz += `L${fA(x - w + (2 * w * u) / 8)},${fA(yy + Math.sin(u * 1.7 + t * 9 + s) * r * 0.05)}`; }
        });
        E.fil.setAttribute("d", fil); E.fil.setAttribute("opacity", f3A(Math.min(1, 0.4 + 0.6 * k))); E.fg.setAttribute("d", fil); E.fg.setAttribute("opacity", f3A(0.7 * k));
        E.core.setAttribute("d", core); E.core.setAttribute("opacity", f3A(Math.min(1, 0.5 + 0.5 * k)));
        E.hz.setAttribute("d", hz); E.hz.setAttribute("opacity", f3A(0.16 * k));
        if (E.amb) { const P = o.points, xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, sp = Math.max(240, (Math.max(...xs) - Math.min(...xs)) * 0.75), pu = 0.85 + 0.15 * Math.sin(t * 5.3); E.amb.setAttribute("cx", fA(cx)); E.amb.setAttribute("cy", fA(cy)); E.amb.setAttribute("rx", fA(sp)); E.amb.setAttribute("ry", fA(sp * 0.45)); E.amb.setAttribute("opacity", f3A((o.ambient ?? 0.35) * k * pu)); }
        E.ins.forEach((c, i) => { const v = (0.6 + 0.4 * Math.sin(t * 13 + i * 2.1)) * k; c.setAttribute("r", fA(10 + 22 * k)); c.setAttribute("opacity", f3A(Math.min(1, v))); });
        // crawling arcs along the cables / bars
        let cd = "";
        const rate = o.crawl ?? 3, life = 0.3;
        (o.lines || []).forEach((P, li) => {
          if (!Array.isArray(P) || P.length < 2) return;
          const a0 = o.at ?? 0, nEv = Math.floor((t - a0) * rate);
          for (let j = Math.max(0, nEv - 2); j <= nEv; j++) {
            const T0 = a0 + (j + rA(`ycl${sd}:${li}:${j}`) * 0.8) / rate, u = t - T0; if (u < 0 || u > life) continue;
            if (rA(`yck${sd}:${li}:${j}`) > k * 1.15) continue;
            const pos = rA(`ycp${sd}:${li}:${j}`) * 0.8 + 0.1 + (u / life) * 0.12 * (rA(`ycd${sd}:${li}:${j}`) < 0.5 ? -1 : 1);
            const A = alongA(P, pos), len = 70 + 130 * rA(`ycn${sd}:${li}:${j}`), dx = Math.cos(A[2]) * len / 2, dy = Math.sin(A[2]) * len / 2;
            const pts = boltPts([A[0] - dx, A[1] - dy], [A[0] + dx, A[1] + dy], rng(hash(`ycb${sd}:${li}:${j}:${Math.floor(t * 30)}`)), 0.5, 3);
            cd += lineA(pts);
          }
        });
        E.cc.setAttribute("d", cd); E.cg.setAttribute("d", cd); E.cc.setAttribute("opacity", cd ? 1 : 0); E.cg.setAttribute("opacity", cd ? 0.85 : 0);
        // the yard lamps flicker and stutter with the hum
        E.lamps.forEach((c, i) => { const n = Math.floor(t * 12), drop = rA(`ycm${sd}:${i}:${n}`) < 0.1 + 0.25 * k ? 0.2 : 1, v = (0.75 + 0.15 * Math.sin(t * 31 + i)) * drop; c.setAttribute("opacity", f3A(v)); });
        E._crawl = cd;
      },
      light29(o, t) {
        const k = coronaK(o, t); if (k < 0.04) return null;
        const L = (o.points || []).slice(0, 6).map((p, i) => ({ x: p[0], y: p[1], c: o.color || "#a8c4ff", r: (p[2] ?? 60) * 7, k: 0.7 * k * (0.8 + 0.2 * Math.sin(t * 6 + i)) }));
        for (const p of (o.lamps || []).slice(0, 3)) L.push({ x: p[0], y: p[1], c: "#ffc27a", r: (p[2] ?? 60) * 6, k: 0.5 });
        return L;
      },
    };
    OBJ.yard_corona.k = coronaK;

    // ---------------------------------------------------------------- E2. arc_chain
    guardA("arc_chain");
    const chainT = (o) => { const at = o.at ?? 1, gap = o.gap ?? 0.14; return (o.path || []).map((_, i) => at + i * gap); };
    // the level of bolt i (from node i to i + 1) at t: 0..1, flickering
    function boltL(o, i, t) {
      const T = chainT(o), a = T[i], hold = o.hold ?? 0.9, end = o.end != null ? o.end : a + 0.06 + hold, u = t - a;
      if (u < 0 || t > end + 0.35) return 0;
      const fl = rA(`acf${o.seed ?? 37}:${i}:${Math.floor(t * 30)}`) < 0.82 ? 1 : 0.35;
      if (t > end) return fl * (1 - (t - end) / 0.35);
      return fl;
    }
    const nodeL = (o, i, t) => { const n = (o.path || []).length; let v = 0; if (i > 0) v = Math.max(v, boltL(o, i - 1, t)); if (i < n - 1) v = Math.max(v, boltL(o, i, t)); return v; };
    const chainLevel = (o, t) => { let v = 0; for (let i = 0; i < (o.path || []).length; i++) v = Math.max(v, nodeL(o, i, t)); return v; };
    OBJ.arc_chain = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidA(id) + "ac" }, defs = el("defs", {}, E.G), col = o.color || "#a9d4ff";
        if (Array.isArray(o.clip) && o.clip.length >= 3) { const cp = el("clipPath", { id: E.id + "c" }, defs); el("path", { d: polyA(o.clip) }, cp); E.G.setAttribute("clip-path", `url(#${E.id}c)`); }
        E.bl = glowDefs(E, defs, E.id + "b", 6);
        E.bl2 = glowDefs(E, defs, E.id + "b2", 2);
        E.poolF = radial(defs, E.id + "p", [[0, "#ffffff", 0.95], [0.25, "#dff0ff", 0.6], [0.6, col, 0.22], [1, col, 0]]);
        E.bloomF = radial(defs, E.id + "m", [[0, "#ffffff", 1], [0.2, "#ffffff", 0.95], [0.45, "#d6ecff", 0.55], [1, col, 0]]);
        const W = o.width ?? 4;
        E.pools = (o.path || []).map((p) => (p[2] != null && o.pool !== false ? el("ellipse", { cx: p[0], cy: p[2], fill: E.poolF, opacity: 0, style: "mix-blend-mode:screen" }, E.G) : null));
        E.glow = el("path", { fill: "none", stroke: col, "stroke-width": W * 6, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, filter: E.bl }, E.G);
        E.mid = el("path", { fill: "none", stroke: "#cfe8ff", "stroke-width": W * 2.2, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, filter: E.bl2 }, E.G);
        E.core = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": W, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G);
        E.br = el("path", { fill: "none", stroke: "#e8f4ff", "stroke-width": W * 0.5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G);
        E.brg = el("path", { fill: "none", stroke: col, "stroke-width": W * 2.5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, filter: E.bl2 }, E.G);
        E.blooms = (o.path || []).map((p) => el("circle", { cx: p[0], cy: p[1], r: 1, fill: E.bloomF, opacity: 0 }, E.G));
        E.spk = el("path", { fill: "none", stroke: "#fff2b8", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, E.G);
        E.spk2 = el("path", { fill: "none", stroke: "#ff9a3a", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, E.G);
        E.lids = (o.bursts || []).map((b) => (b.lid === false ? null : el("path", { fill: "#2a2d31", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, E.G)));
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage, P = o.path || [], n = P.length, T = chainT(o), sd = o.seed ?? 37, fr = Math.floor(t * 15);
        const vis = n >= 2 && t >= T[0] - 0.05 && (o.until == null || t < o.until); E.G.setAttribute("opacity", vis ? 1 : 0); if (!vis) return;
        let d = "", bd = "";
        for (let i = 0; i < n - 1; i++) {
          const L = boltL(o, i, t); if (L <= 0.02) continue;
          const a = [P[i][0], P[i][1]], b = [P[i + 1][0], P[i + 1][1]], rnd = rng(hash(`acb${sd}:${i}:${fr}`));
          let pts = boltPts(a, b, rnd, o.rough ?? 0.24, 5);
          const u = (t - T[i]) / 0.06; if (u < 1) pts = pts.slice(0, Math.max(2, Math.ceil(pts.length * u))); // the bolt reaching across
          d += lineA(pts);
          const nb = o.branches ?? 3;
          for (let j = 0; j < nb; j++) { const q = pts[Math.floor((0.2 + 0.6 * rnd()) * (pts.length - 1))], seglen = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]) + (rnd() < 0.5 ? 1 : -1) * (0.5 + 0.7 * rnd()) + (rnd() < 0.5 ? 0 : 0.8), len = seglen * (0.18 + 0.25 * rnd()); bd += lineA(boltPts(q, [q[0] + Math.cos(an) * len, q[1] + Math.abs(Math.sin(an)) * len * 0.8 * (rnd() < 0.3 ? -1 : 1)], rnd, 0.4, 3)); }
        }
        // ground strikes at the nodes that have a ground line
        for (let i = 0; i < n; i++) { const p = P[i]; if (p[2] == null) continue; const L = nodeL(o, i, t); if (L <= 0.05) continue; const rnd = rng(hash(`acg${sd}:${i}:${fr}`)); d += lineA(boltPts([p[0], p[1]], [p[0] + (rnd() - 0.5) * 60, p[2]], rnd, 0.3, 4)); }
        const lv = chainLevel(o, t);
        for (const [e, op] of [[E.glow, 0.85], [E.mid, 0.95], [E.core, 1]]) { e.setAttribute("d", d); e.setAttribute("opacity", d ? f3A(op * Math.max(0.5, lv)) : 0); }
        E.br.setAttribute("d", bd); E.brg.setAttribute("d", bd); E.br.setAttribute("opacity", bd ? 0.95 : 0); E.brg.setAttribute("opacity", bd ? 0.7 : 0);
        // node blooms + ground pools
        E.blooms.forEach((c, i) => { const L = nodeL(o, i, t), fresh = Math.max(0, 1 - (t - T[i]) / 0.25), R = (o.bloom ?? 90) * (0.7 + 0.5 * L + 1.2 * fresh * (t >= T[i] ? 1 : 0)); c.setAttribute("r", fA(R)); c.setAttribute("opacity", f3A(Math.min(1, L * (0.75 + 0.25 * Math.sin(t * 40 + i))))); });
        E.pools.forEach((e, i) => { if (!e) return; const L = nodeL(o, i, t), R = (o.pool ?? 240) * (0.8 + 0.3 * L); e.setAttribute("rx", fA(R)); e.setAttribute("ry", fA(R * 0.28)); e.setAttribute("opacity", f3A(Math.min(1, 0.9 * L))); });
        // spark showers: thrown out of each node when the arc reaches it, falling and bouncing on its ground line
        let sp = "", sp2 = "";
        if (o.sparks !== false) {
          const N = typeof o.sparks === "number" ? o.sparks : 16;
          for (let i = 0; i < n; i++) {
            const T0 = T[i], gy = P[i][2] ?? P[i][1] + 300; if (t < T0) continue;
            for (let j = 0; j < N; j++) {
              const R = (q) => rA(`acs${sd}:${i}:${j}:${q}`), t0 = T0 + R(0) * 0.5, u = t - t0; if (u < 0 || u > 1.4) continue;
              const vx = (R(1) - 0.5) * 520, vy = -80 - R(2) * 380, g = 1100;
              let x = P[i][0] + vx * u, y = P[i][1] + vy * u + 0.5 * g * u * u, vyN = vy + g * u;
              if (y > gy) { const tb = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (gy - P[i][1])))) / g, ub = u - tb, vb = -(vy + g * tb) * 0.32; x = P[i][0] + vx * tb + vx * 0.6 * ub; y = gy + vb * ub + 0.5 * g * ub * ub; vyN = vb + g * ub; if (y > gy) y = gy; }
              const L = 0.03 * Math.hypot(vx, vyN) + 3, an = Math.atan2(vyN, vx), seg = `M${fA(x)},${fA(y)}L${fA(x - Math.cos(an) * L)},${fA(y - Math.sin(an) * L)}`;
              if (u < 0.55) sp += seg; else sp2 += seg;
            }
          }
        }
        E.spk.setAttribute("d", sp); E.spk.setAttribute("opacity", sp ? 1 : 0); E.spk2.setAttribute("d", sp2); E.spk2.setAttribute("opacity", sp2 ? 0.9 : 0);
        // transformer lids blown up into the air, spinning, landing
        (o.bursts || []).forEach((b, k) => {
          const e = E.lids[k]; if (!e) return; const t0 = burstT(o, b), u = t - t0; if (u < 0) { e.setAttribute("opacity", 0); return; }
          const sz = b.size ?? 90, gy = b.y, vy = -sz * 9, g = 2400, vx = (rA(`acl${sd}:${k}`) - 0.5) * sz * 4, tl = (-vy + Math.sqrt(vy * vy + 2 * g * sz * 0.4)) / g, uu = Math.min(u, tl);
          const x = b.x + vx * uu, y = gy - sz * 0.9 + vy * uu + 0.5 * g * uu * uu, rot = (u < tl ? u * 900 : tl * 900) * (vx < 0 ? -1 : 1), w = sz * 0.55, h = sz * 0.1;
          const c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180), R2 = (px, py) => [x + px * c - py * s * 0.6, y + px * s * 0.35 + py * c];
          e.setAttribute("d", polyA([R2(-w / 2, -h / 2), R2(w / 2, -h / 2), R2(w / 2, h / 2), R2(-w / 2, h / 2)])); e.setAttribute("opacity", 1);
        });
      },
      light29(o, t) {
        const P = o.path || [], out = [];
        for (let i = 0; i < P.length && out.length < 6; i++) { const L = nodeL(o, i, t); if (L > 0.1) out.push({ x: P[i][0], y: P[i][2] ?? P[i][1], c: "#dcefff", r: o.reach ?? 760, k: 1.5 * L }); }
        return out;
      },
    };
    const burstT = (o, b) => { if (b.t != null) return b.t; const T = chainT(o), P = o.path || []; let best = 0, bd = 1e9; P.forEach((p, i) => { const dd = Math.hypot(p[0] - b.x, (p[2] ?? p[1]) - b.y); if (dd < bd) { bd = dd; best = i; } }); return (T[best] ?? (o.at ?? 1)) + 0.15; };
    OBJ.arc_chain.times = (o) => ({ first: chainT(o)[0], last: chainT(o)[(o.path || []).length - 1] });
    OBJ.arc_chain.level = chainLevel;
    E37E.chainLevel = chainLevel; E37E.burstT = burstT; E37E.chainT = chainT;

    // the whole frame flickering with the arcs (screen-blended, over everything)
    guardA("__ac37e_wash");
    OBJ.__ac37e_wash = {
      make(g, o) { const S = o._stage; o.hud = true; if (S && S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ } return { r: el("rect", { x: -200, y: -200, width: 2320, height: 1480, fill: "#cfe6ff", opacity: 0, style: "mix-blend-mode:screen" }, g) }; },
      draw(E, o, t) { const C = o._ac; if (!C) return; const v = chainLevel(C, t) * (C.wash ?? 0.22); E.r.setAttribute("opacity", f3A(v)); },
    };

    // ---------------------------------------------------------------- ground_cables: whip + burn through (new per-cable keys)
    {
      const GC = OBJ.ground_cables;
      if (GC && GC.draw) {
        const curveP = (a, b, sag, n) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag], c = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2]; const P = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; P.push([v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]); } return P; };
        OBJ.ground_cables = {
          ...GC,
          draw(E, o, t, on, S0) {
            const W = o._w37e || (o.whip || (o.cables || []).some((c) => c && (c.fault != null || c.whip)) ? hidA(o, "_w37e", { times: (o.cables || []).map((c) => (c.fault != null ? c.fault : o.fault)) }) : null);
            if (!W) return GC.draw(E, o, t, on, S0);
            // the original draws every cable that is not faulting (its own `fault` key is ignored here: per-cable times win)
            const keep = o.fault; o.fault = undefined; GC.draw(E, o, t, on, S0); o.fault = keep;
            if (!on) return;
            if (!E.w37) { E.w37 = { G: el("g", {}, E.G) }; E.w37.ink = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.w37.G); E.w37.p = el("path", { fill: "none", stroke: o.color || "#1b1c1e", "stroke-linecap": "round", "stroke-linejoin": "round" }, E.w37.G); E.w37.hot = el("path", { fill: "none", stroke: "#ff8a3a", "stroke-linecap": "round", "stroke-linejoin": "round" }, E.w37.G); E.w37.wh = el("path", { fill: "none", stroke: "#fff6dc", "stroke-linecap": "round", "stroke-linejoin": "round" }, E.w37.G); E.w37.sp = el("path", { fill: "none", stroke: "#ffe7a0", "stroke-width": 1.6, "stroke-linecap": "round" }, E.w37.G); }
            const w = o.w ?? 6; let dInk = "", dHot = "", dWh = "", dSp = "", hotK = 0, whK = 0;
            (o.cables || []).forEach((cb, i) => {
              const tf = W.times[i]; if (tf == null || !cb.from || !cb.to || (cb.at != null && t < cb.at)) return;
              const u = t - tf, q = E.C[i]; if (u < -0.3) return; // before the whip: the original drawing
              if (q) for (const e of [q.ink, q.p, q.hot]) e.setAttribute("opacity", 0);
              const a = cb.from, b = cb.to, span = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = cb.sag ?? Math.max(10, span * 0.12), P = curveP(a, b, sag, 16);
              if (u < 0) { // the whip: a wave running along the cable as the current surges
                const ph = (u + 0.3) / 0.3, amp = span * 0.06 * Math.sin(ph * Math.PI);
                const Q = P.map((p, j) => { const v = j / 16; return [p[0], p[1] + Math.sin((v * 3 - ph * 4) * Math.PI) * amp * Math.sin(v * Math.PI)]; });
                dInk += lineA(Q); dWh += u > -0.08 ? lineA(Q) : ""; whK = Math.max(whK, u > -0.08 ? 1 : 0); return;
              }
              const sp = 0.38 + 0.24 * rA(`gcw${i}`), cut = Math.round(sp * 16);
              const halves = [P.slice(0, cut + 1), P.slice(cut).reverse()]; // each from its clamp
              const sw = u < 0.12 ? 0 : 1 - Math.exp(-3.2 * (u - 0.12)) * Math.cos(8 * (u - 0.12)); // the ends drop and swing
              for (const H of halves) {
                const A = H[0]; let acc = 0; const L = [0]; for (let j = 1; j < H.length; j++) { acc += Math.hypot(H[j][0] - H[j - 1][0], H[j][1] - H[j - 1][1]); L.push(acc); }
                const Q = H.map((p, j) => { const hang = [A[0] + Math.sin(j * 0.25) * w * 0.6, A[1] + L[j] * 0.92]; return [lerp(p[0], hang[0], clamp(sw, 0, 1.15)), lerp(p[1], hang[1], clamp(sw, 0, 1.15))]; });
                dInk += lineA(Q); dHot += lineA(Q);
                const end = Q[Q.length - 1]; if (u < 2.5) { const r = (k) => rA(`gce${i}:${Math.floor(t * 20)}:${k}`); for (let k = 0; k < 3; k++) { const yy = end[1] + 6 + r(k) * 26 * (1 + u); dSp += `M${fA(end[0] + (r(k + 5) - 0.5) * 8)},${fA(yy)}l${fA((r(k + 9) - 0.5) * 3)},${fA(4 + r(k + 3) * 5)}`; } }
              }
              if (u < 0.1) { dWh += lineA(P); whK = 1; }
              hotK = Math.max(hotK, clamp(1 - u / 3.5, 0, 1));
            });
            const X = E.w37;
            X.ink.setAttribute("d", dInk); X.ink.setAttribute("stroke-width", fA(w + 2.4)); X.p.setAttribute("d", dInk); X.p.setAttribute("stroke-width", fA(w));
            X.hot.setAttribute("d", dHot); X.hot.setAttribute("stroke-width", fA(w * 0.8)); X.hot.setAttribute("opacity", f3A(hotK)); X.hot.setAttribute("stroke", hotK > 0.6 ? "#ffb04a" : hotK > 0.3 ? "#ff6a2a" : "#b8321c");
            X.wh.setAttribute("d", dWh); X.wh.setAttribute("stroke-width", fA(w * 1.8)); X.wh.setAttribute("opacity", whK);
            X.sp.setAttribute("d", dSp); X.sp.setAttribute("opacity", dSp ? 0.9 : 0);
          },
        };
      }
    }

    // ---------------------------------------------------------------- mount: companions (bursts, wash), cable faults, the arc kills
    HOOKS.onMount("e037e_arcs", {
      pre(S) {
        const mkC = (layer, o, extra) => { const q = { ...extra, _stage: S }; const g = el("g", {}, layer); const ob = { o: q, g, E: OBJ[q.type].make(g, q, sidA((S.shot.id || "s") + q.type + S.objs.length)), sortable: false }; S.objs.push(ob); return q; };
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (o.type !== "arc_chain" || o._ac37e) continue; hidA(o, "_ac37e", true);
          if ((o.wash ?? 0.22) > 0) { const q = mkC(S.front, o, { type: "__ac37e_wash" }); hidA(q, "_ac", o); }
          // the transformers bursting in sequence: a motion-45 fireball (its bang is heard through the blast foley), an oil fire, a smoke column
          (o.bursts || []).forEach((b, k) => {
            const t0 = burstT(o, b), sz = b.size ?? 90;
            mkC(S.back, o, { type: "explosion", x: b.x, y: b.y - sz * 0.45, at: t0, size: sz * 0.75, look45: true, blast: false, ground: b.y, debris: 10, seed: (o.seed ?? 37) * 7 + k, wind: 30, scorch: true, smoke: 1.4, linger: 0.08, _e37e: true });
            if (b.oil !== false) {
              mkC(S.back, o, { type: "fire", x: b.x, y: b.y, w: sz * 1.5, h: sz * 2.1, n: 5, at: t0 + 0.25, grow: 0.9, glow: true });
              if (b.smoke) mkC(S.back, o, { type: "smoke", x: b.x, y: b.y - sz * 1.6, w: sz * 1.1, h: sz * 6, n: 6, drift: 160, at: t0 + 0.7, color: "#202024", alpha: 0.55 });
            }
          });
          // the cables burn through when the chain reaches their nearest node
          if (o.cables) { const gc = S.objs.find((q) => q.o.type === "ground_cables" && q.o.id === o.cables); if (gc) { const T = chainT(o), P = o.path || []; hidA(gc.o, "_w37e", { chain: true, times: (gc.o.cables || []).map((cb) => { if (!cb.from || !cb.to) return null; const m = [(cb.from[0] + cb.to[0]) / 2, (cb.from[1] + cb.to[1]) / 2]; let bi = 0, bd = 1e9; P.forEach((p, i) => { const dd = Math.hypot(p[0] - m[0], p[1] - m[1]); if (dd < bd) { bd = dd; bi = i; } }); return (T[bi] ?? 0) + 0.05; }) }); } }
        }
        // crowd kill { arc } / dead_sea { arc } → a phantom water_surge (no veins, no sheet) whose front runs along the chain
        const phantom = (id) => {
          const key = "__arc37e_" + id; if (S.objs.some((q) => q.o.type === "water_surge" && q.o.id === key)) return key;
          const ac = S.objs.find((q) => q.o.type === "arc_chain" && q.o.id === id); if (!ac) return null;
          const o = ac.o, P = o.path || [], T = chainT(o); if (P.length < 2) return null;
          const g0 = [P[0][0], P[0][2] ?? P[0][1]]; let span = 0; P.forEach((p) => { span = Math.max(span, Math.hypot(p[0] - g0[0], ((p[2] ?? p[1]) - g0[1]) / 0.45)); });
          const dur = Math.max(0.1, T[T.length - 1] - T[0]);
          mkC(S.back, o, { type: "water_surge", id: key, from: g0, area: [[-4000, -4000], [6000, -4000], [6000, 6000], [-4000, 6000]], at: T[0], speed: span / dur, veins: 0, sheet: 0, dur: dur + 0.3 });
          return key;
        };
        for (const C of (S.shot.stage || {}).crowd || []) {
          if (!C.kill) continue; const ws = Array.isArray(C.kill) ? C.kill : [C.kill]; let ch = false;
          const nw = ws.map((W) => { if (!W || !W.arc || W.shock) return W; const id = phantom(W.arc); if (!id) return W; ch = true; const q = { ...W, shock: id, style: W.style || "shock_stiff" }; delete q.arc; return q; });
          if (ch) { C.kill = Array.isArray(C.kill) ? nw : nw[0]; C._kills = null; }
        }
        for (const ob of S.objs.slice()) { const o = ob.o; if (o.type !== "dead_sea" || !o.arc || o.shock) continue; const id = phantom(o.arc); if (id) { hidA(o, "shock", id); if (o.style == null) hidA(o, "style", "shock_stiff"); if (o.water == null) hidA(o, "water", false); } }
      },
    });

    // ---------------------------------------------------------------- foley
    EVE.push((S) => {
      const out = [];
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "yard_corona") {
          const a = o.at ?? 0; out.push({ T: Math.max(0, a), g: "hum-rise", x: (o.points && o.points[0] && o.points[0][0]) || 960, vol: 0.6, why: "the yard's hum rising", key: `yc37e_${Math.round(a * 100)}` });
          if ((o.lines || []).length) out.push({ T: a + (o.rise ?? 3) * 0.6, g: "arc-crackle", x: 960, vol: 0.45, why: "small arcs crawl on the cables", key: `yc37ec_${Math.round(a * 100)}` });
          if ((o.lamps || []).length) out.push({ T: a + 0.4, g: "lamp-buzz", x: o.lamps[0][0], vol: 0.35, why: "the yard lamps stutter", key: `yc37el_${Math.round(a * 100)}` });
        } else if (o.type === "arc_chain") {
          const T = chainT(o), P = o.path || [];
          out.push({ T: T[0] - 0.08, g: "arc-crackle-big", x: P[0] ? P[0][0] : 960, vol: 0.9, why: "the fault arcs", key: `ac37e_${Math.round(T[0] * 100)}` });
          T.forEach((t0, i) => { if (i % 2 === 0 && i < 12) out.push({ T: t0, g: "arc-zap", x: P[i][0], vol: 0.8, why: "the arc jumps frame to frame", key: `ac37ez_${i}_${Math.round(t0 * 100)}` }); });
          if (o.cables) out.push({ T: T[0] + 0.05, g: "cable-whip-snap", x: P[0] ? P[0][0] : 960, vol: 0.7, why: "the cables whip and burn through", key: `ac37ec_${Math.round(T[0] * 100)}` });
        } else if (o.type === "ground_cables" && o._w37e && !o._w37e.chain) {
          o._w37e.times.forEach((tf, i) => { if (tf != null) out.push({ T: tf, g: "cable-whip-snap", x: o.cables[i].from ? o.cables[i].from[0] : 960, vol: 0.55, why: "a cable burns through", key: `gc37e_${i}_${Math.round(tf * 100)}` }); });
        }
      }
      return out;
    });
  }
  // ---- H2-E037 engine pass E · part 1 END
