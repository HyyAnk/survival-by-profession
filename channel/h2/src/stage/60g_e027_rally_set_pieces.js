  // ===== H2-E027 v03 rally set pieces ===== (rally driver × zombie, 2026-11-06). Guide: guide/set-pieces.md "H2-E027 v03 rally"
  // + guide/vehicles.md. All additive: new VEH kinds catering_van / van_down, forklift `blocks` (draws nothing unless set), OBJ
  // track_blocks · fireworks · ext_blast, sight_hud `style: "spyglass"` (other styles go to the old make / draw untouched).
  {
    const g1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), g2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2);
    const PQ = (g, d, fill, w, ex) => el("path", Object.assign({ d, fill: fill || "none", stroke: INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, ex || {}), g);
    const CONC = "#a9a69e";
    // one concrete track block, long face: w × h rig units, bottom-left at (x, y): lifting-loop recesses, a lighter top edge, chips
    const block = (g, x, y, w, h, col, seed) => {
      const r0 = rng(hash("blk" + seed)), G = el("g", {}, g);
      PQ(G, `M${x},${y} L${x + w},${y} L${x + w},${y - h + 3} L${x + w - 3},${y - h} L${x + 3},${y - h} L${x},${y - h + 3} Z`, col, 2.2);
      el("path", { d: `M${x + 3},${y - h + 1.6} L${x + w - 3},${y - h + 1.6}`, stroke: shadeHex(col, 1.12), "stroke-width": 2.4, fill: "none" }, G);
      el("path", { d: `M${x + 1.5},${y - 2} L${x + w - 1.5},${y - 2}`, stroke: shadeHex(col, 0.78), "stroke-width": 2.6, fill: "none" }, G);
      for (const u of [0.22, 0.78]) PQ(G, `M${x + w * u - 4},${y - h} L${x + w * u - 4},${y - h + 5} L${x + w * u + 4},${y - h + 5} L${x + w * u + 4},${y - h} Z`, shadeHex(col, 0.62), 1);
      let ch = ""; for (let k = 0; k < 3; k++) { const cx = x + 6 + r0() * (w - 12), cy = y - 5 - r0() * (h - 10); ch += `M${g1(cx)},${g1(cy)} l${g1(2 + r0() * 3)},${g1(1 + r0() * 2)} l${g1(-1 - r0() * 2)},${g1(2)} `; }
      el("path", { d: ch, stroke: shadeHex(col, 0.7), "stroke-width": 0.9, fill: "none" }, G);
      return G;
    };
    // end-on (the jersey profile): wide foot, sloped faces, narrow top
    const blockEnd = (g, x, y, w, h, col) => { const G = el("g", {}, g); PQ(G, `M${x},${y} L${x + w},${y} L${x + w},${y - h * 0.16} L${x + w * 0.7},${y - h * 0.36} L${x + w * 0.64},${y - h} L${x + w * 0.36},${y - h} L${x + w * 0.3},${y - h * 0.36} L${x},${y - h * 0.16} Z`, col, 2.2); el("path", { d: `M${x + w * 0.3},${y - h * 0.36} L${x + w * 0.7},${y - h * 0.36}`, stroke: shadeHex(col, 0.8), "stroke-width": 1.4, fill: "none" }, G); return G; };

    // ---------------------------------------------------------------- forklift `blocks`: concrete blocks on the forks
    // { kind: "forklift", blocks: true | [[t0, t1]], blocks_n?: 1 | 2 (stacked, default 2), block_color? } — they ride the forks (`lift`).
    // Pushing a free stack = drive the forklift's forks to the `track_blocks` object and key its `push` the same px.
    {
      const fk = VEH.forklift, mk0 = fk.make, dr0 = fk.draw;
      fk.make = function (V, o, P) { if (mk0) mk0.call(this, V, o, P); if (!o.blocks || !V.forks) return; V.blocks27 = el("g", { opacity: 0 }, V.forks); const n = o.blocks_n ?? 2, col = o.block_color || CONC; for (let k = 0; k < n; k++) block(V.blocks27, 84, -16 - k * 28, 72, 28, col, (o.id || "f") + k); };
      fk.draw = function (V, o, t, k) { if (dr0) dr0.call(this, V, o, t, k); if (V.blocks27) V.blocks27.setAttribute("opacity", o.blocks === true || inRanges(Array.isArray(o.blocks) ? o.blocks : null, t) ? 1 : 0); };
    }

    // ---------------------------------------------------------------- VEH catering_van: the van with a serving hatch (awning up)
    // { kind: "catering_van", color? (#f2efe6), shut?: true (hatch shut: the flap down), lights (the hatch glows warm inside) } + every van key.
    VEH.catering_van = { ...VEH.van, color: "#f2efe6", extra: [...VEH.van.extra, ["M-130,-70 L-22,-70 L-20,-64 L-132,-64 Z", "#a9aeb2"]],
      make(V, o, P) {
        if (o.shut) { P("M-126,-112 L-24,-112 L-24,-70 L-126,-70 Z", "#e2ddd0", 2.2); el("path", { d: "M-126,-98 L-24,-98 M-126,-84 L-24,-84", stroke: "#b9b4a8", "stroke-width": 1.4, fill: "none" }, V.body); return; }
        P("M-124,-110 L-26,-110 L-26,-70 L-124,-70 Z", "#2a2d30", 2);
        V.hatchGlow = el("path", { d: "M-122,-108 L-28,-108 L-28,-72 L-122,-72 Z", fill: "#ffd98a", opacity: 0 }, V.body);
        el("path", { d: "M-120,-92 L-30,-92", stroke: "#6a6f74", "stroke-width": 2.4, fill: "none" }, V.body);
        for (const [x, h] of [[-112, 10], [-104, 12], [-96, 9], [-60, 11], [-52, 13]]) el("rect", { x, y: -92 - h, width: 5, height: h, rx: 1, fill: "#55606a", stroke: INK, "stroke-width": 0.8 }, V.body);
        P("M-128,-114 L-22,-114 L-14,-134 L-120,-134 Z", "#e2ddd0", 2.2);
        el("path", { d: "M-117,-133 L-123,-111 M-17,-130 L-25,-111", stroke: INK, "stroke-width": 2.4, fill: "none", "stroke-linecap": "round" }, V.body);
      },
      draw(V, o, t) { if (V.hatchGlow) V.hatchGlow.setAttribute("opacity", inRanges(o.lights, t) ? 0.55 : 0); } };

    // ---------------------------------------------------------------- VEH van_down: a white van lying on its side, seen tail-on
    // { kind: "van_down", x, y (the side panel on the road), s?, face? (1 = roof to the left, underside + wheels to the right), color?,
    //   hazard, lights (tail lamps) } — 160 × 112 units (the van's 2.5 m height lies across, its 2 m width stands up). Seats `top`,
    //   `top2` (standing on the upturned side, drawn in front): the van lad. The dead climbing at him = actors at its foot
    //   (`z_climb_side`). A side-view van on its side is not drawable: frame it tail-on (this) or paint it into the plate.
    VEH.van_down = { L: 160, color: "#eef0ee", wheels: [], seats: { top: [0, -112], top2: [-34, -112] }, front: ["top", "top2"],
      body: "M-62,0 L62,0 C66,0 68,-2 68,-6 L68,-106 C68,-110 66,-112 62,-112 L-60,-112 C-67,-112 -71,-107 -71,-100 L-71,-12 C-71,-5 -67,0 -60,0 Z",
      glass: "M-63,-104 L-32,-104 L-32,-62 L-63,-62 Z M-63,-50 L-32,-50 L-32,-8 L-63,-8 Z", glassFill: "#2e3a46", glassAlpha: 0.92,
      detail: "M-66,-56 L64,-56 M-40,-110 L-40,-2",
      extra: [["M66,-104 L80,-104 L80,-8 L66,-8 Z", "#2b2e31"], ["M80,-106 L96,-106 C98,-106 99,-105 99,-103 L99,-81 C99,-79 98,-78 96,-78 L80,-78 Z", "#1c1e20"],
        ["M80,-34 L96,-34 C98,-34 99,-33 99,-31 L99,-9 C99,-7 98,-6 96,-6 L80,-6 Z", "#1c1e20"], ["M84,-96 L94,-96 L94,-88 L84,-88 Z M84,-24 L94,-24 L94,-16 L84,-16 Z", "#8c9196"],
        ["M50,-110 L64,-110 L64,-96 L50,-96 Z M50,-16 L64,-16 L64,-2 L50,-2 Z", "#c8322a"], ["M8,-62 L18,-62 L18,-50 L8,-50 Z", "#8c9196"],
        ["M-70,-112 L-30,-112 L-28,-116 L-66,-115 Z", "shade"], ["M20,-112 L30,-108 L40,-113 L52,-109", "none"], ["M80,-50 L92,-50 L92,-44 L80,-44 Z", "#3b3f44"]],
      light: [57, -103], exhaust: [90, -46], pivot: [0, 0],
      draw(V) { V.light.setAttribute("opacity", 0); } };

    // ---------------------------------------------------------------- OBJ track_blocks: concrete track blocks (a barricade, the track edge)
    // { type: "track_blocks", x, y (floor line, the stack's centre), s?, n? (blocks per row, 3), rows? (2), w? (block length, 110 units ≈ 2 m),
    //   h? (44 units ≈ 0.8 m), gap? (2), stagger? (true: upper rows offset half a block), end?: true (end-on: the jersey profile, w 60),
    //   color? (#a9a69e), jolt?: [[t0, t1]] (shuddering under blows from behind: each block jumps a little, dust off the joints),
    //   push?: [[t, px]] (the whole stack slides by px, + = right: the door creeping it back / the forklift shoving it), lean?: [[t, deg]]
    //   (the top row tips toward the camera about its front edge), z? } — in the back layer by default; `layer: "actors"` + z to sort.
    OBJ.track_blocks = {
      make(g, o) {
        const S = o._stage, s = o.s || (S ? scaleAt(S.plate, o.y) : 1), n = o.n ?? 3, R = o.rows ?? 2, end = !!o.end, w = o.w ?? (end ? 60 : 110), h = o.h ?? 44, gap = o.gap ?? 2, col = o.color || CONC;
        const E = { g: el("g", {}, g), s, rows: [] };
        E.in = el("g", {}, E.g);
        for (let r = 0; r < R; r++) { const rg = el("g", {}, E.in), off = o.stagger !== false && r % 2 && !end ? w / 2 : 0, nn = off ? n - 1 : n, W = n * w + (n - 1) * gap;
          for (let k = 0; k < nn; k++) { const x = -W / 2 + off + k * (w + gap), y = -r * h; (end ? blockEnd(rg, x, y, w, h, col) : block(rg, x, y, w, h, col, (o.id || "tb") + r + "_" + k)); }
          E.rows.push(rg); }
        E.dust = Array.from({ length: 10 }, () => el("circle", { r: 3, fill: "#c9c2b4", opacity: 0 }, E.g));
        E.W = n * w + (n - 1) * gap; E.H = R * h;
        return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return; o._z = o.z ?? o.y;
        const dx = keyAt(o.push, t, 0), jr = inRanges(o.jolt, t), lean = keyAt(o.lean, t, 0);
        E.g.setAttribute("transform", `translate(${g1(o.x + dx)},${g1(o.y)}) scale(${(o.face || 1) * E.s},${E.s})`);
        E.rows.forEach((rg, r) => { const j = jr ? Math.max(0, Math.sin(t * 19 + r * 1.7)) * (1.6 + r * 0.8) : 0; rg.setAttribute("transform", `translate(${g1(jr ? Math.sin(t * 31 + r) * 0.8 : 0)},${g1(-j)})` + (lean && r === E.rows.length - 1 ? ` rotate(${g1(lean)},${g1(E.W / 2)},${g1(-r * (o.h ?? 44))})` : "")); });
        E.dust.forEach((d, i) => { if (!jr) { d.setAttribute("opacity", 0); return; } const ph = (t * 1.6 + i / 10) % 1, x = -E.W / 2 + ((i * 53) % 100) / 100 * E.W, y = -((i % 2) + 1) * (o.h ?? 44) * 0.5 - ph * 14; d.setAttribute("cx", g1(x)); d.setAttribute("cy", g1(y)); d.setAttribute("r", g1(2 + ph * 7)); d.setAttribute("opacity", g2(0.45 * (1 - ph))); });
      } };

    // ---------------------------------------------------------------- OBJ fireworks: rockets bursting (over the basin)
    // { type: "fireworks", bursts?: [{ x, y (stage px of the burst), at, r? (110 px), color?, kind?: "peony" | "willow" | "ring", n? (26) }],
    //   auto?: { area: [x0, y0, x1, y1], from?, to?, rate? (bursts / s, 1), r?, colors? }, rise? (true: a thin trail climbs 0.7 s before
    //   each burst from `base`), base? (stage y the trails start from, default the water or y + 380), water?: y (a coloured glow +
    //   a shimmer on the water under each burst), glow? (true: a flash halo), z? } — back layer (behind actors). No smoke trails / text.
    const FW_COL = ["#ffd76a", "#ff6a5a", "#7fd8ff", "#ff9de0", "#b6ff8a", "#fff4e0"];
    OBJ.fireworks = {
      make(g, o) {
        const E = { g: el("g", {}, g), B: [] }, list = (o.bursts || []).map((b) => ({ ...b })), defs = el("defs", {}, E.g), grads = {};
        const gradOf = (col) => { if (grads[col]) return grads[col]; const id = "fwg" + String(o.id || "fw").replace(/[^a-zA-Z0-9_-]/g, "") + Object.keys(grads).length, rg = el("radialGradient", { id }, defs); for (const [of, op] of [[0, 0.9], [0.35, 0.35], [1, 0]]) el("stop", { offset: of, "stop-color": col, "stop-opacity": op }, rg); return (grads[col] = `url(#${id})`); };
        if (o.auto) { const A = o.auto, r0 = rng(hash("fw" + (o.id || "")) ), [x0, y0, x1, y1] = A.area || [200, 100, 1720, 480], to = A.to ?? 10, rate = A.rate ?? 1, cols = A.colors || FW_COL; let tt = A.from ?? 0;
          while (tt < to && list.length < 48) { list.push({ x: lerp(x0, x1, r0()), y: lerp(y0, y1, r0()), at: tt, color: cols[Math.floor(r0() * cols.length)], r: (A.r || 110) * (0.7 + 0.6 * r0()), kind: r0() < 0.22 ? "willow" : r0() < 0.12 ? "ring" : "peony" }); tt += (0.35 + r0() * 1.1) / rate; } }
        for (const b of list) {
          const G = el("g", { opacity: 0 }, E.g), col = b.color || FW_COL[Math.abs(hash(String(b.x) + b.at)) % FW_COL.length], n = b.n || (b.kind === "ring" ? 22 : 26), r0 = rng(hash("fwb" + b.x + "_" + b.at));
          const Q = { b, G, col, n, glow: el("circle", { cx: b.x, cy: b.y, r: 10, fill: gradOf(col), opacity: 0 }, G), trail: el("path", { fill: "none", stroke: "#fff1d0", "stroke-width": 2, "stroke-linecap": "round", opacity: 0 }, G),
            rays: Array.from({ length: n }, (_, i) => ({ e: el("path", { fill: "none", stroke: col, "stroke-linecap": "round" }, G), h: el("circle", { r: 2, fill: "#ffffff", opacity: 0 }, G), a: (i / n) * 2 * Math.PI + r0() * 0.2, v: b.kind === "ring" ? 1 : 0.7 + r0() * 0.3, tw: r0() })) };
          if (o.water != null) Q.refG = gradOf(col);
          if (o.water != null) { Q.ref = el("ellipse", { cx: b.x, cy: o.water + 6, rx: 10, ry: 8, fill: gradOf(col), opacity: 0 }, G); Q.sh = el("path", { fill: "none", stroke: col, "stroke-width": 3, "stroke-dasharray": "10 8", opacity: 0 }, G); }
          E.B.push(Q);
        }
        return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        for (const Q of E.B) {
          const b = Q.b, R = b.r || 110, willow = b.kind === "willow", life = willow ? 2.6 : 1.7, u = t - b.at, rise = o.rise !== false, base = o.base ?? (o.water != null ? o.water : b.y + 380);
          const vis = (rise && u > -0.7 && u < 0) || (u >= 0 && u < life); Q.G.setAttribute("opacity", vis ? 1 : 0); if (!vis) continue;
          if (u < 0) { const k = (u + 0.7) / 0.7, y = lerp(base, b.y, 1 - (1 - k) * (1 - k)), y2 = Math.min(base, y + 46); Q.trail.setAttribute("d", `M${g1(b.x + Math.sin(k * 9) * 2)},${g1(y)} L${g1(b.x)},${g1(y2)}`); Q.trail.setAttribute("opacity", g2(0.85 * (1 - k * 0.3))); Q.rays.forEach((r) => { r.e.setAttribute("opacity", 0); r.h.setAttribute("opacity", 0); }); Q.glow.setAttribute("opacity", 0); if (Q.ref) { Q.ref.setAttribute("opacity", 0); Q.sh.setAttribute("opacity", 0); } continue; }
          Q.trail.setAttribute("opacity", 0);
          const fl = Math.exp(-u * 7), rho = (k) => R * (1 - Math.exp(-k * (willow ? 2.6 : 4.2))), drop = (k) => (willow ? 60 : 34) * k * k;
          if (o.glow !== false) { Q.glow.setAttribute("r", g1(R * (0.6 + 0.7 * (1 - fl)))); Q.glow.setAttribute("opacity", g2(0.25 + 0.6 * fl)); }
          const fade = 1 - Math.pow(u / life, willow ? 1.2 : 1.6);
          Q.rays.forEach((r) => { const k0 = Math.max(0, u - (willow ? 0.3 : 0.14)), p = (k) => [b.x + Math.cos(r.a) * rho(k) * r.v, b.y + Math.sin(r.a) * rho(k) * r.v + drop(k)], A = p(u), B = p(k0);
            r.e.setAttribute("d", `M${g1(B[0])},${g1(B[1])} L${g1(A[0])},${g1(A[1])}`); r.e.setAttribute("stroke-width", g2((willow ? 2.4 : 3.4) * (0.4 + 0.6 * fade) * (R / 110)));
            const tw = u > life * 0.55 ? (Math.sin(t * 40 + r.tw * 20) > 0 ? 1 : 0.35) : 1; r.e.setAttribute("opacity", g2(Math.max(0, fade) * tw)); r.h.setAttribute("cx", g1(A[0])); r.h.setAttribute("cy", g1(A[1])); r.h.setAttribute("r", g2(1.6 * (R / 110) * (0.5 + 0.5 * fade))); r.h.setAttribute("opacity", g2(Math.max(0, fade) * tw * 0.9)); });
          if (Q.ref) { const w = R * 0.9, a = 0.4 * Math.max(0, fade) * (0.4 + 0.6 * fl); Q.ref.setAttribute("rx", g1(w * (0.5 + 0.5 * (1 - fl)))); Q.ref.setAttribute("opacity", g2(a * 0.6)); Q.sh.setAttribute("d", `M${g1(b.x - w * 0.3)},${g1(o.water + 4)} L${g1(b.x + w * 0.3)},${g1(o.water + 4)} M${g1(b.x - w * 0.18)},${g1(o.water + 16)} L${g1(b.x + w * 0.22)},${g1(o.water + 16)} M${g1(b.x - w * 0.1)},${g1(o.water + 30)} L${g1(b.x + w * 0.1)},${g1(o.water + 30)}`); Q.sh.setAttribute("stroke-dashoffset", g1(t * 30)); Q.sh.setAttribute("opacity", g2(a)); }
        }
      } };

    // ---------------------------------------------------------------- OBJ ext_blast: a fire-extinguisher blast (powder / CO2 cloud)
    // { type: "ext_blast", follow?: actor (+ hand? 1, dx?, dy? px: the nozzle), x?, y?, to?: [x, y] (where the jet is aimed; default
    //   ≈ 2.6 figure heights ahead of the actor at chest height), spray?: [[t0, t1]] (default [[at, at + 1.2]]), size? (1), color?
    //   (#f4f6f8) } — a white jet widening from the nozzle, puffs racing along it, a billowing cloud at the far end that lingers ~1.6 s
    //   after each burst and drifts up (the dead reel back blind inside it). Drawn in FRONT of the actors (`front: false` = behind).
    OBJ.ext_blast = {
      make(g, o) {
        const S = o._stage; if (o.front !== false && S && S.front) S.front.appendChild(g);
        const col = o.color || "#f4f6f8", E = { g: el("g", {}, g) };
        E.jet = el("path", { fill: col, opacity: 0 }, E.g); E.core = el("path", { fill: "#ffffff", opacity: 0 }, E.g);
        E.p = Array.from({ length: 26 }, () => el("circle", { r: 4, fill: col, opacity: 0 }, E.g));
        E.c = Array.from({ length: 16 }, () => el("circle", { r: 10, fill: col, opacity: 0 }, E.g));
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        let p = [o.x ?? 0, o.y ?? 0], face = o.face || 1, sc2 = o.s || 1;
        if (o.follow && S && S.actors[o.follow]) { const A = S.actors[o.follow], h = A.handPx && A.handPx[o.hand ?? 1]; if (A.cur) { face = A.cur.face || 1; sc2 = o.s || A.cur.rideS || (S.plate ? scaleAt(S.plate, A.cur.y) : 1); } if (h) p = [h[0] + (o.dx || 0), h[1] + (o.dy || 0)]; }
        const q = o.to || [p[0] + face * 260 * sc2, p[1] - 4 * sc2], sz = (o.size || 1) * sc2, sp = o.spray || [[o.at ?? 0, (o.at ?? 0) + 1.2]];
        const cur = sp.find(([a, b]) => t >= a && t < b), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
        const fl = 0.85 + 0.15 * Math.sin(t * 53), w0 = 3 * sz, w1 = 46 * sz * fl;
        if (cur) { const k = clamp((t - cur[0]) / 0.12, 0, 1), Lq = L * k, e = [p[0] + ux * Lq, p[1] + uy * Lq];
          E.jet.setAttribute("d", `M${g1(p[0] + nx * w0)},${g1(p[1] + ny * w0)} L${g1(e[0] + nx * w1 * k)},${g1(e[1] + ny * w1 * k)} Q${g1(e[0] + ux * 30 * sz)},${g1(e[1] + uy * 30 * sz)} ${g1(e[0] - nx * w1 * k)},${g1(e[1] - ny * w1 * k)} L${g1(p[0] - nx * w0)},${g1(p[1] - ny * w0)} Z`); E.jet.setAttribute("opacity", "0.5");
          E.core.setAttribute("d", `M${g1(p[0] + nx * w0 * 0.6)},${g1(p[1] + ny * w0 * 0.6)} L${g1(p[0] + ux * Lq * 0.55 + nx * w1 * 0.3 * k)},${g1(p[1] + uy * Lq * 0.55 + ny * w1 * 0.3 * k)} L${g1(p[0] + ux * Lq * 0.55 - nx * w1 * 0.3 * k)},${g1(p[1] + uy * Lq * 0.55 - ny * w1 * 0.3 * k)} L${g1(p[0] - nx * w0 * 0.6)},${g1(p[1] - ny * w0 * 0.6)} Z`); E.core.setAttribute("opacity", "0.75"); }
        else { E.jet.setAttribute("opacity", 0); E.core.setAttribute("opacity", 0); }
        E.p.forEach((c, i) => { const ph = (t * 2.4 + i / 26) % 1, tb = t - ph / 2.4; if (!sp.some(([a, b]) => tb >= a && tb < b)) { c.setAttribute("opacity", 0); return; } const j = ((i * 37) % 13) / 13 - 0.5, x = p[0] + dx * ph + nx * j * w1 * ph * 1.4, y = p[1] + dy * ph + ny * j * w1 * ph * 1.4; c.setAttribute("cx", g1(x)); c.setAttribute("cy", g1(y)); c.setAttribute("r", g1((3 + ph * 16) * sz)); c.setAttribute("opacity", g2(0.7 * (1 - ph * 0.7))); });
        const end = sp.filter(([a]) => t >= a).pop();
        E.c.forEach((c, i) => { if (!end) { c.setAttribute("opacity", 0); return; } const u = t - end[0], v = Math.max(0, t - end[1]), life = 1.6; if (v > life) { c.setAttribute("opacity", 0); return; }
          const a = (i / 16) * 2 * Math.PI, rr = (14 + 26 * ((i * 7) % 5) / 5) * sz * (1 + Math.min(u, 2) * 0.6), x = q[0] + Math.cos(a) * rr * 0.9 + ux * 10 * sz * Math.min(u, 2), y = q[1] + Math.sin(a) * rr * 0.6 - (u * 10 + v * 24) * sz;
          c.setAttribute("cx", g1(x)); c.setAttribute("cy", g1(y)); c.setAttribute("r", g1((16 + ((i * 11) % 7) * 3) * sz * (0.6 + Math.min(u, 1.5) * 0.6))); c.setAttribute("opacity", g2(0.62 * Math.min(1, u / 0.2) * (1 - v / life))); });
      } };

    // ---------------------------------------------------------------- sight_hud style "spyglass": the keeper's brass telescope (POV)
    // { type: "sight_hud", style: "spyglass", r? (430 px), cx? / cy? (960 / 540), sway?, beats?, hold? (the old B5 keys: the camera
    //   moves under the fixed circle), ring? (true: a thin brass rim), tint? (true: a faint warm cast inside) } — black outside a round
    //   view with a soft dark edge, no reticle, no text. Other styles are untouched.
    {
      const sh = OBJ.sight_hud, mk = sh.make, dr = sh.draw;
      sh.make = (g, o, id) => {
        if (o.style !== "spyglass") return mk(g, o, id);
        const S = o._stage, host = S && S.cam && S.cam.parentNode, R = o.r ?? 430, cx = o.cx ?? 960, cy = o.cy ?? 540;
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const gid = "spy" + String(id || "s").replace(/[^a-zA-Z0-9_-]/g, ""), rg = el("radialGradient", { id: gid, cx: 0.5, cy: 0.5, r: 0.5 }, el("defs", {}, svg));
        for (const [of, op] of [[0.7, 0], [0.88, 0.45], [0.97, 0.9], [1, 1]]) el("stop", { offset: of, "stop-color": "#000", "stop-opacity": op }, rg);
        if (o.tint !== false) el("circle", { cx, cy, r: R, fill: "#f3e2b8", opacity: 0.07 }, svg);
        el("circle", { cx, cy, r: R + 1, fill: `url(#${gid})` }, svg);
        el("path", { d: `M-20,-20 L1940,-20 L1940,1100 L-20,1100 Z M${cx - R},${cy} A${R},${R} 0 1,0 ${cx + R},${cy} A${R},${R} 0 1,0 ${cx - R},${cy} Z`, fill: "#050505", "fill-rule": "evenodd" }, svg);
        if (o.ring !== false) { el("circle", { cx, cy, r: R + 7, fill: "none", stroke: "#8a6a2c", "stroke-width": 10, opacity: 0.55 }, svg); el("circle", { cx, cy, r: R + 2, fill: "none", stroke: "#1a1408", "stroke-width": 3 }, svg); }
        return { svg, spy: true };
      };
      sh.draw = (E, o, t, on, S) => { if (!E.spy) return dr(E, o, t, on, S); E.svg.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ } };
    }
  }
  // ===== H2-E027 v03 rally set pieces END =====