  // ---- H2-E019 engine pass C: collapse kit (2026-11-19) — guide/set-pieces.md "Building collapse (H2-E019 pass C)". Everything is
  // OPT-IN: new object types `roof_fold` (a roof / ceiling / gallery folding into a hall: roped columns kicked out one after another, the
  // roof sagging and breaking into slabs that hinge down from the walls and fall in a wave, beams / rebar / glass in them, debris that
  // rains and bounces, a sheet of glass shards, plaster streams, light shafts through the opening, round billowing dust at every impact,
  // a rolling dust wall that swallows the frame last), `facade_fold` (a building front folding down: storey bands × bays, the ground
  // floor buckling first, the storeys pancaking and crumbling into a rising rubble line, the top peeling out, a V roofline, windows
  // popping, the last piece standing with its lit window — it sways, falls still lit, the glow dies after it lands —, a dust plume
  // boiling over the yard that clears onto the rubble twin, debris skidding toward the camera) and `dust_billow` (the kit's round cartoon
  // dust on its own) + crowd kill `under: "<roof_fold id>"` (one-line hook in crowdKills: each dead one goes down as the slab whose
  // `land` box holds its feet lands). A shot without these names is built and drawn exactly as before.
  {
    const c1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), c3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const cP = (p) => c1(p[0]) + "," + c1(p[1]);
    const cPoly = (P) => "M" + P.map(cP).join(" L") + " Z";
    const cBox = (P) => { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const cCen = (P) => { const b = cBox(P); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
    const cSeg = (t, a, b) => clamp((t - a) / Math.max(1e-4, b - a), 0, 1);
    const cRnd = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const cMI = [1, 0, 0, 1, 0, 0];
    const cMul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
    const cT = (x, y) => [1, 0, 0, 1, x, y];
    const cR = (deg, cx, cy) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return cMul(cT(cx, cy), cMul([c, s, -s, c, 0, 0], cT(-cx, -cy))); };
    const cS = (sx, sy, cx, cy) => cMul(cT(cx, cy), cMul([sx, 0, 0, sy, 0, 0], cT(-cx, -cy)));
    const cPt = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
    const cMs = (M) => `matrix(${M.map((v, i) => (i < 4 ? c3(v) : c1(v))).join(",")})`;
    const cIdOf = (id) => "e19c" + String(id || "x").replace(/[^a-zA-Z0-9_-]/g, "");
    const cClip = (par, d, id) => { el("path", { d }, el("clipPath", { id }, el("defs", {}, par))); return `url(#${id})`; };
    const cShade = (S, par) => { const tn = S && S.shot && S.shot.stage && S.shot.stage.tint; if (tn && S.fgTint) S.fgTint.push(el("rect", { x: -400, y: -400, width: 2720, height: 1880, fill: tn.color || "#06142a", opacity: tn.alpha ?? 0.35 }, par)); };
    // a cut of the shot's plate inside `poly`, tinted like the plate (the tint div sits under the svg)
    // keepD (optional): polys of things painted IN FRONT that stay put — cut out of the piece in its own (plate) coordinates
    const cCut = (S, par, poly, id, plate, keepD) => { const C = el("g", { "clip-path": cClip(par, cPoly(poly), id) }, par); let C2 = C; if (keepD) { el("path", { d: "M-400,-800 L2320,-800 L2320,1880 L-400,1880 Z " + keepD, "clip-rule": "evenodd" }, el("clipPath", { id: id + "k" }, el("defs", {}, C))); C2 = el("g", { "clip-path": `url(#${id}k)` }, C); } if (S) { plateImage(S, C2, {}, plate); cShade(S, C2); } return C; };
    if (!OBJ.__e19cL) Object.defineProperty(OBJ, "__e19cL", { value: { make: () => ({}), draw: () => {} }, enumerable: false });
    // an extra group sorted with the actors at depth z (feet y); without a stage it is just a child of `par`
    const cLayer = (S, z, par) => { if (!S || !S.objs) return el("g", {}, par); const g = el("g", {}, null); S.objs.push({ o: { type: "__e19cL", z }, g, E: {}, sortable: true }); return g; };
    // the sky behind what fell: a colour, or vertical stops [[y, colour], …] in stage px (match the plate's own sky)
    const cSky = (par, sky, key, def) => { const v = sky ?? def; if (typeof v === "string") return v; const gid = key + "sky", gr = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, y1: v[0][0], x2: 0, y2: v[v.length - 1][0] }, el("defs", {}, par)); const y0 = v[0][0], y1 = v[v.length - 1][0]; v.forEach(([y, c]) => el("stop", { offset: c3((y - y0) / ((y1 - y0) || 1)), "stop-color": c }, gr)); return `url(#${gid})`; };
    const cShake = (S, list) => { const st = S && S.shot && S.shot.stage; if (!st) return; st.fx = { ...(st.fx || {}) }; const cur = (st.fx.shake || []).slice(); for (const q of list) if (!cur.some((x) => x._e19c && x[0] === q[0] && x[2] === q[2])) { const e = [q[0], q[1], q[2]]; Object.defineProperty(e, "_e19c", { value: true, enumerable: false }); cur.push(e); } st.fx.shake = cur; };

    // ---------------------------------------------------------------- round cartoon dust (puffs with a gradient body and a thin outline;
    // each puff grows, boils and shrinks — never a flat grey block)
    // round cartoon dust: a CLOUD = puffs drawn in three passes — every puff's outline disc first, then every body, then a lighter lobe on
    // each top — so the mass has ONE billowing silhouette (thin darker outline), is shaded as one (light on top, darker at its foot: a
    // gradient in stage space, moved with it each frame) and its billows read inside; never separate balls, never a flat grey block
    function puffKit(par, col, key) {
      const c = col || "#a39d93", gid = key + "g", gr = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: 1080 }, el("defs", {}, par));
      el("stop", { offset: 0, "stop-color": shadeHex(c, 1.12) }, gr); el("stop", { offset: 0.5, "stop-color": c }, gr); el("stop", { offset: 1, "stop-color": shadeHex(c, 0.78) }, gr);
      return { fill: `url(#${gid})`, ink: shadeHex(c, 0.6), hi: shadeHex(c, 1.16), col: c, gr };
    }
    // a SOFT puff (radial fade to nothing at its rim, no outline): the translucent outer layers of a plume, the swallowed frame's depth
    function softKit(par, col, key, op) { const gid = key + "s", gr = el("radialGradient", { id: gid }, el("defs", {}, par)); el("stop", { offset: 0, "stop-color": col, "stop-opacity": op }, gr); el("stop", { offset: 0.4, "stop-color": col, "stop-opacity": op * 0.78 }, gr); el("stop", { offset: 0.72, "stop-color": col, "stop-opacity": op * 0.32 }, gr); el("stop", { offset: 1, "stop-color": col, "stop-opacity": 0 }, gr); return `url(#${gid})`; }
    const softSet = (e, x, y, r) => { if (!(r > 1) || !Number.isFinite(x) || !Number.isFinite(y)) { e.setAttribute("opacity", 0); return; } e.setAttribute("cx", c1(x)); e.setAttribute("cy", c1(y)); e.setAttribute("r", c1(r)); e.setAttribute("opacity", 1); };
    const puffSpan = (K, y0, y1) => { if (!K || !K.gr) return; K.gr.setAttribute("y1", c1(y0)); K.gr.setAttribute("y2", c1(Math.max(y0 + 10, y1))); };
    function cloudMake(par0, P, K, hiOp) {
      const par = el("g", {}, par0), gO = el("g", {}, par), gB = el("g", {}, par), gH = el("g", { opacity: hiOp ?? 0.5 }, par); P.G = par; P.gB = gB;
      for (const p of P) { p.eo = el("circle", { fill: K.ink, opacity: 0, r: 0 }, gO); p.eb = el("circle", { fill: K.fill, opacity: 0, r: 0 }, gB); p.eh = el("circle", { fill: K.hi, opacity: 0, r: 0 }, gH); }
      P.K = K; return P;
    }
    const puffOff = (p) => { p.eo.setAttribute("opacity", 0); p.eb.setAttribute("opacity", 0); p.eh.setAttribute("opacity", 0); };
    function puffSet(p, x, y, r, a) {
      if (!(r > 0.8) || !(a > 0.004) || !Number.isFinite(x) || !Number.isFinite(y)) { puffOff(p); return; }
      const sw = clamp(r * 0.04, 1.2, 3), A = c3(Math.min(1, a));
      p.eo.setAttribute("cx", c1(x)); p.eo.setAttribute("cy", c1(y)); p.eo.setAttribute("r", c1(r + sw)); p.eo.setAttribute("opacity", p.noOl ? 0 : A); // noOl: a back / wisp puff without the outline
      p.eb.setAttribute("cx", c1(x)); p.eb.setAttribute("cy", c1(y)); p.eb.setAttribute("r", c1(r)); p.eb.setAttribute("opacity", A);
      p.eh.setAttribute("cx", c1(x - r * 0.16)); p.eh.setAttribute("cy", c1(y - r * 0.24)); p.eh.setAttribute("r", c1(r * 0.6)); p.eh.setAttribute("opacity", p.noOl ? 0 : A);
    }
    // a burst of puffs off a line (an impact, a landing, a plume): B = { x0, x1, y, at, h (rise px), spread (px sideways), toward (px
    // down-screen), R (puff px), life (s), drift (px/s), n }
    function burstMake(par, B, K0, seed) {
      const K = K0 && K0.col ? puffKit(par, K0.col, cIdOf(seed) + "k") : K0, r = rng(hash("e19cb" + seed)), n = B.n ?? 14, P = [];
      for (let i = 0; i < n; i++) P.push({ u: r(), v: r(), w: r(), d: r(), ph: r() * 6.28 });
      P.sort((a, b) => a.v - b.v); // the ones rolling nearest are drawn last
      if (B.soft) { const G = el("g", {}, par), f = softKit(par, (K && K.col) || "#a39d93", cIdOf(seed) + "sf", typeof B.soft === "number" ? B.soft : 0.7); for (const p of P) { const e = el("circle", { fill: f, opacity: 0, r: 0 }, G); p.eo = p.eh = { setAttribute() {} }; p.eb = e; p.noOl = true; } P.G = G; P.K = K; P.soft = true; return P; } // soft haze: no outline, a radial fade
      return cloudMake(par, P, K);
    }
    function burstDraw(P, B, t) {
      const life = B.life ?? 2.6, R0 = B.R ?? 40;
      puffSpan(P.K, B.y - (B.h ?? 80) - R0 * 1.2, B.y + (B.toward ?? 30) + R0 * 0.6);
      if (P.G) P.G.setAttribute("opacity", c3(clamp(B.alpha ?? 1, 0, 1))); // see-through dust = the whole cloud, never single see-through balls
      for (const p of P) {
        let tau = t - (B.at ?? 0) - p.d * (B.stagger ?? 0.18);
        if (B.loop && t >= (B.at ?? 0)) tau = (((t - (B.at ?? 0) + p.d * life) % life) + life) % life;
        if (tau < 0 || tau > life + 0.05) { puffOff(p); continue; }
        const e = 1 - Math.exp(-tau / (B.grow ?? 0.32)), k = 1 - smooth(cSeg(tau, life * 0.45, life));
        const x = lerp(B.x0, B.x1 ?? B.x0, p.u) + (p.u - 0.5) * 2 * (B.spread ?? 60) * e + (B.drift ?? 0) * tau + Math.sin(tau * 1.3 + p.ph) * 4 * e;
        const y = B.y - (B.h ?? 80) * e * (0.15 + 0.85 * p.w) + (B.toward ?? 30) * e * p.v;
        const R = R0 * (0.5 + 0.7 * p.w) * (0.25 + 0.75 * e) * (1 + 0.3 * cSeg(tau, 0, life)) * k;
        if (P.soft) { softSet(p.eb, x, y, R * 1.35); continue; }
        puffSet(p, x, y, R, Math.min(1, tau / 0.06)); // a puff dies by shrinking (a see-through puff would show the billows inside)
      }
    }

    // ---------------------------------------------------------------- debris chunks (deterministic ballistic: fly, hit the floor, bounce
    // once, skid) and glass shards (flutter down, glint, lie)
    const PAL = { concrete: ["#8d8b86", "#76746f", "#a3a19a", "#5f605f"], brick: ["#7d4a35", "#934f37", "#6a3d2c", "#8d8b86"], dark: ["#3a3d40", "#4b4f53", "#2c2f32", "#5f605f"], plaster: ["#c9c2b2", "#b4ad9d", "#8d8b86", "#d8d1c0"] };
    function chunkSpec(r, p0, v0, floor, sz, kind, ts, opt) {
      const G = opt.g ?? 2600, vy = v0[1], dyf = Math.max(4, floor - p0[1]);
      const t1 = (-vy + Math.sqrt(vy * vy + 2 * G * dyf)) / G, vImp = vy + G * t1, vb = -Math.abs(vImp) * (opt.bounce ?? 0.26), t2 = (2 * Math.abs(vb)) / G;
      const nv = 5 + Math.floor(r() * 3), pts = [];
      for (let i = 0; i < nv; i++) { const a = (i / nv) * 6.283 + (r() - 0.5) * 0.7, rr = sz * (0.65 + 0.45 * r()); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * (0.7 + 0.3 * r())]); }
      const pal = PAL[kind] || PAL.concrete;
      return { ts, p0, vx: v0[0], vy, floor: p0[1] + dyf, t1, vb, t2, spin: (r() - 0.5) * (opt.spin ?? 900), skid: opt.skid ?? 0.25, d: cPoly(pts), fill: pal[Math.floor(r() * pal.length)], sz, G, life: opt.life ?? 99 };
    }
    function chunkAt(c, t) {
      const tau = t - c.ts; if (tau < 0) return null;
      let x, y, rot;
      if (tau < c.t1) { x = c.p0[0] + c.vx * tau; y = c.p0[1] + c.vy * tau + 0.5 * c.G * tau * tau; rot = c.spin * tau; }
      else {
        const x1 = c.p0[0] + c.vx * c.t1, t2 = tau - c.t1, r1 = c.spin * c.t1;
        if (t2 < c.t2) { x = x1 + c.vx * 0.5 * t2; y = c.floor + c.vb * t2 + 0.5 * c.G * t2 * t2; rot = r1 + c.spin * 0.4 * t2; }
        else { const t3 = t2 - c.t2, kx = c.vx * c.skid; x = x1 + c.vx * 0.5 * c.t2 + (kx * (1 - Math.exp(-t3 * 3.5))) / 3.5; y = c.floor; rot = r1 + c.spin * 0.4 * c.t2 + (c.skid > 0.4 ? (kx * (1 - Math.exp(-t3 * 3.5))) / 3.5 * 0.6 : 0); }
      }
      return { x, y, rot, a: 1 - cSeg(tau, c.life, c.life + 0.6) };
    }
    function chunkEls(par, list) { for (const c of list) c.e = el("path", { d: c.d, fill: c.fill, stroke: INK, "stroke-width": c1(clamp(c.sz * 0.13, 1.1, 2.6)), "stroke-linejoin": "round", opacity: 0 }, par); }
    function chunkDraw(list, t) { for (const c of list) { const q = chunkAt(c, t); if (!q || q.a <= 0) { c.e.setAttribute("opacity", 0); continue; } c.e.setAttribute("transform", `translate(${c1(q.x)},${c1(q.y)}) rotate(${c1(q.rot)})`); c.e.setAttribute("opacity", c3(q.a)); } }
    // chunks sorted with the crowd by their landing y (bands of 70 px); `front` = all over the actors
    function chunkLayers(S, list, front, par) {
      const bands = new Map();
      for (const c of list) { const k = front ? 0 : Math.floor(c.floor / 70); if (!bands.has(k)) bands.set(k, front ? (S && S.front) || par : cLayer(S, k * 70 + 69.5, par)); }
      for (const c of list) c.par = bands.get(front ? 0 : Math.floor(c.floor / 70));
      for (const c of list) chunkEls(c.par, [c]);
    }
    function glassSpec(r, x, y, ts, floor, sz) { const pts = [[0, -sz], [sz * (0.4 + 0.5 * r()), sz * (0.3 + 0.5 * r())], [-sz * (0.4 + 0.5 * r()), sz * 0.5]]; return { x, y, ts, floor, vt: 520 + 420 * r(), fl: 18 + 30 * r(), ph: r() * 6.28, spin: (r() - 0.5) * 700, d: cPoly(pts), sz, gl: r() }; }
    function glassDraw(list, t) {
      for (const s of list) {
        const tau = t - s.ts; if (tau < 0) { s.e.setAttribute("opacity", 0); continue; }
        const fallT = (s.floor - s.y) / s.vt, ft = Math.min(tau, fallT), y = s.y + s.vt * ft - (ft < 0.15 ? s.vt * (0.15 - ft) * ft : 0), x = s.x + Math.sin(ft * 7 + s.ph) * s.fl;
        const lie = tau > fallT, a = lie ? 1 - cSeg(tau, fallT + 1.2, fallT + 2.2) : 1, glint = !lie && Math.sin(tau * 23 + s.ph * 3) > 0.82;
        s.e.setAttribute("transform", `translate(${c1(x)},${c1(y)}) rotate(${c1(s.spin * ft)}) scale(1,${lie ? 0.35 : c3(0.55 + 0.45 * Math.abs(Math.sin(tau * 9 + s.ph)))})`);
        s.e.setAttribute("fill", glint ? "#ffffff" : "#bfe6ec"); s.e.setAttribute("opacity", c3(0.9 * a));
      }
    }

    // ================================================================ (1) roof_fold — a roof / ceiling / gallery folding into a hall
    // { type: "roof_fold", id, at (the first column kicks out = at + columns[0].t),
    //   columns?: [{ poly (the painted column, measured), foot? (y; default its bottom), cut? (y where the base breaks off: default foot −
    //     0.14 × height), top? (y: the top breaks loose there and falls on its own), dir? (1 = the base kicks right, toward its rope), t? (s
    //     after `at`, default 0.3 × i), kick? (px, 80), fall? (deg the shaft tips, default −dir × 70), patch? [dx, dy] (the plate copied
    //     from that offset fills the gap it leaves) | back? (colour), z? }],
    //   slabs: [{ poly (cut from the plate: roof, skylight, gallery), hinge? [x, y] (the wall edge it hangs from; default the bbox top
    //     corner farther from the hall's middle), land: [x0, y0, x1, y1] (the floor box it ends on: front edge y1 sorts it with the crowd
    //     and the crowd kill `under` uses the box), t? (s after `at`; default from `wave`), sag? (px, 18), swing? (deg, 24), hold? (s it
    //     hinges, 0.34), fall? (s, 0.55), spin? (deg), kind?: "concrete" | "glass" | "gallery", beams? (n), rebar? (n), heap? (px) }],
    //   wave?: { x? (the first column's x), speed? (px/s, 900), start? (s after `at`, 1.0) } (slabs without `t`: by distance from x),
    //   creak? (s the roof sags + cracks run before each slab goes, 0.8), sky? ("#0a1220": what shows through the opened roof),
    //   back? (gap colour), debris? (n, 90), floor?: [y0, y1] (where loose debris lands), glass?: { box, at?, n? (80) } (a falling sheet of
    //   roof-glass shards), streams?: [[x, y, t0, t1?]] (plaster pouring from cracks; t = s after `at`), shafts?: [{ x, w?, top?, lean?,
    //   t? }] (light through the opened roof), dust?: { color?, size? }, wall?: { at? (s after `at`), dur? (2), y? (the back line), color? }
    //   | false (the dust wall that swallows the frame LAST), shake? (px, 16) | false, seed? }
    //   Times (for SFX + crowd looks): OBJ.roof_fold.times(o) → { creak, snaps: [column kicks], roar (first slab lets go), lands: [slab
    //   hits], patter, wall }. Points: "c<i>" (column i's rope knot, moves with the base), "c<i>:foot", "s<i>" (slab i's middle).
    const RF = {
      cols: (o) => (o.columns || []).map((c, i) => { const b = cBox(c.poly), foot = c.foot ?? b[3], h = foot - b[1]; return { ...c, i, b, foot, cut: c.cut ?? foot - h * 0.14, dir: c.dir ?? 1, t: (o.at ?? 0) + (c.t ?? 0.3 * i), kick: c.kick ?? 80, fall: c.fall ?? -(c.dir ?? 1) * 70 }; }),
      slabs: (o) => {
        const W = o.wave || {}, wx = W.x ?? (o.columns && o.columns[0] ? cCen(o.columns[0].poly)[0] : 960), sp = W.speed ?? 900, st = W.start ?? 1.0;
        return (o.slabs || []).map((s, i) => {
          const b = cBox(s.poly), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], t0 = (o.at ?? 0) + (s.t ?? st + Math.abs(c[0] - wx) / sp);
          const hinge = s.hinge || [c[0] < 960 ? b[0] : b[2], b[1]], hold = s.hold ?? 0.34, fall = s.fall ?? 0.55;
          return { ...s, i, b, c, t0, hinge, hold, fall, tl: t0 + hold + fall, sag: s.sag ?? 18, swing: (s.swing ?? 24) * (hinge[0] < c[0] ? 1 : -1), land: s.land || [b[0], 900, b[2], 980] };
        });
      },
    };
    function rfTimes(o) {
      const C = RF.cols(o), L = RF.slabs(o), lands = L.map((s) => s.tl), t0s = L.map((s) => s.t0);
      const wall = o.wall === false ? null : (o.at ?? 0) + ((o.wall && o.wall.at) ?? Math.max(1.2, (lands.length ? Math.max(...lands) : 1) - (o.at ?? 0) - 0.4));
      return { creak: Math.min(...t0s.concat([1e9])) - (o.creak ?? 0.8), snaps: C.map((c) => c.t), roar: Math.min(...t0s.concat([1e9])), lands, patter: (lands.length ? Math.max(...lands) : 0) + 0.25, wall };
    }
    // column pieces: base / shaft / top → matrix at t
    function rfColM(c, part, t) {
      const tau = t - c.t, cx = (c.b[0] + c.b[2]) / 2;
      if (tau <= 0) return cMI;
      const kx = c.kick * c.dir * EASE.out(cSeg(tau, 0, 0.24)), kr = c.dir * 16 * EASE.out(cSeg(tau, 0, 0.3)), bb = Math.max(0, tau - 0.24), bounce = -6 * Math.abs(Math.sin(bb * 18)) * Math.exp(-bb * 8);
      if (part === "base") return cMul(cT(kx, bounce), cR(kr, cx, c.foot));
      // the shaft: its foot rides on the base and drops to the floor while it tips over (gravity), a small rebound at the hit
      const T = 0.78, u = cSeg(tau, 0.06, 0.06 + T), th = c.fall * u * u, drop = (c.foot - c.cut) * 0.92 * EASE.in(cSeg(tau, 0.08, 0.4));
      const reb = tau > 0.06 + T ? -Math.sign(c.fall) * 3 * Math.exp(-(tau - 0.06 - T) * 7) * Math.abs(Math.sin((tau - 0.06 - T) * 16)) : 0;
      const Ms = cMul(cT(kx * 0.7, drop), cR(th + reb, cx, c.cut));
      if (part === "shaft" || c.top == null) return Ms;
      // the top breaks loose 0.28 s in and falls on its own, turning
      const tb = 0.28; if (tau < tb) return Ms;
      const M0 = cMul(cT(kx * 0.7, drop), cR(c.fall * cSeg(tb, 0.06, 0.06 + T) ** 2, cx, c.cut)), f = tau - tb, tc = cPt(M0, [cx, (c.b[1] + c.top) / 2]);
      const dyF = Math.min(0.5 * 2600 * f * f, Math.max(0, c.foot - 30 - tc[1]));
      return cMul(cT(-c.dir * 120 * Math.min(f, 0.6), dyF), cMul(cR(-c.dir * 140 * Math.min(f, 0.7), tc[0], tc[1]), M0));
    }
    function rfColLand(c) { return c.t + 0.06 + 0.78; }
    // slab matrix at t: sag (cracks) → hinge down from the wall → fall onto its land box (squashed flat), then it is the heap
    function rfSlabM(o, s, t) {
      const pre = (o.creak ?? 0.8), sag = s.sag * smooth(cSeg(t, s.t0 - pre, s.t0));
      if (t < s.t0) return { M: cT(0, sag * (0.4 + 0.6 * Math.abs(s.c[0] - s.hinge[0]) / Math.max(1, s.b[2] - s.b[0]))), ph: 0 };
      const Mh = (ang) => cMul(cT(0, sag), cR(ang, s.hinge[0], s.hinge[1]));
      if (t < s.t0 + s.hold) return { M: Mh(s.swing * EASE.in(cSeg(t, s.t0, s.t0 + s.hold))), ph: 1 };
      const M0 = Mh(s.swing), c0 = cPt(M0, s.c), L = s.land, lc = [(L[0] + L[2]) / 2, (L[1] + L[3]) / 2];
      const sx1 = (L[2] - L[0]) / Math.max(1, s.b[2] - s.b[0]), sy1 = (L[3] - L[1]) / Math.max(1, s.b[3] - s.b[1]);
      const u = cSeg(t, s.t0 + s.hold, s.tl), g = u * u, rot = lerp(s.swing, s.rot ?? 0, u) + (s.spin ?? 0) * Math.sin(Math.PI * u);
      const x = lerp(c0[0], lc[0], u), y = lerp(c0[1], lc[1], g), sx = lerp(1, sx1, u), sy = lerp(1, sy1, g);
      const M = cMul(cT(x, y), cMul(cR(rot, 0, 0), cMul([sx, 0, 0, sy, 0, 0], cT(-s.c[0], -s.c[1]))));
      return { M, ph: t >= s.tl ? 3 : 2 };
    }
    function rfHeapPath(r, L, hgt) {
      // a rubble mound over the land box: bumpy top, flat front; plus chunk outlines inside
      const [x0, y0, x1, y1] = L, n = 9, top = [];
      for (let i = 0; i <= n; i++) { const u = i / n, hump = Math.sin(Math.PI * u) ** 0.7; top.push([lerp(x0 - 10, x1 + 10, u) + (r() - 0.5) * 18, y1 - (y1 - y0) * 0.35 - hgt * hump * (0.55 + 0.45 * r())]); }
      const body = cPoly([[x0 - 18, y1 + 6], ...top, [x1 + 18, y1 + 6]]);
      let blocks = "";
      for (let k = 0; k < 7; k++) { const u = 0.1 + 0.8 * r(), bx = lerp(x0, x1, u), by = y1 - (y1 - y0) * 0.3 - hgt * Math.sin(Math.PI * u) ** 0.7 * (0.2 + 0.5 * r()), w = 18 + 30 * r(), h = 10 + 14 * r(), a = (r() - 0.5) * 0.8; const P = [[-w / 2, -h / 2], [w / 2, -h / 2 + 3], [w / 2 - 3, h / 2], [-w / 2 + 2, h / 2 - 2]].map(([px, py]) => [bx + px * Math.cos(a) - py * Math.sin(a), by + px * Math.sin(a) + py * Math.cos(a)]); blocks += cPoly(P) + " "; }
      let bars = "";
      for (let k = 0; k < 4; k++) { const u = 0.15 + 0.7 * r(), bx = lerp(x0, x1, u), by = y1 - (y1 - y0) * 0.3 - hgt * Math.sin(Math.PI * u) ** 0.7 * 0.8; bars += `M${c1(bx)},${c1(by)} q${c1((r() - 0.5) * 30)},${c1(-14 - 20 * r())} ${c1((r() - 0.5) * 50)},${c1(-24 - 26 * r())} `; }
      return { body, blocks, bars };
    }
    OBJ.roof_fold = {
      times: (o) => rfTimes(o),
      make(g, o, id) {
        const S = o._stage, key = cIdOf(id), E = { key, cols: [], slabs: [], deb: [], glass: [], streams: [], shafts: [], bursts: [] }, r = rng(hash("e19crf" + (o.seed ?? 0) + key));
        const C = RF.cols(o), L = RF.slabs(o), B = (S && S.back) || g, FR = (S && S.front) || g, K = puffKit(g, (o.dust && o.dust.color) || "#9c978d", key + "p");
        const dsz = (o.dust && o.dust.size) ?? 1, fl = o.floor || [700, 1000];
        // gaps: the opened roof shows the sky; a column's gap = patch / colour
        E.holes = el("g", {}, B);
        const skyF = cSky(E.holes, o.sky, key, [[0, "#0d1620"], [420, "#1a2834"]]);
        for (const s of L) { const hg = el("path", { d: cPoly(s.poly), fill: s.kind === "glass" || s.b[1] < 40 ? skyF : o.back || "#121820", opacity: 0 }, E.holes); E.slabs.push({ s, hole: hg }); }
        for (const c of C) {
          const hole = el("g", { opacity: 0 }, B);
          if (c.patch && S) { const G2 = el("g", { "clip-path": cClip(hole, cPoly(c.poly), key + "ch" + c.i) }, hole), T = el("g", { transform: `translate(${c1(-c.patch[0])},${c1(-c.patch[1])})` }, G2); plateImage(S, T, {}); cShade(S, T); }
          else el("path", { d: cPoly(c.poly), fill: c.back || o.back || "#121820" }, hole);
          // pieces: base (cut → foot), shaft (top / poly top → cut), top (poly top → top)
          const zc = c.z ?? c.foot + 0.5, Lg = cLayer(S, zc, g), b = c.b, P = [];
          const band = (y0, y1) => [[b[0] - 1, y0], [b[2] + 1, y0], [b[2] + 1, y1], [b[0] - 1, y1]];
          if (c.top != null) P.push({ part: "top", poly: band(b[1] - 2, c.top) });
          P.push({ part: "shaft", poly: band(c.top ?? b[1] - 2, c.cut) }, { part: "base", poly: band(c.cut, c.foot + 2) });
          const pcs = P.map((q, j) => { const G = el("g", {}, Lg); cCut(S, G, q.poly, key + "c" + c.i + "_" + j); const cr = el("path", { d: `M${c1(b[0])},${c1(q.part === "base" ? c.cut : q.poly[2][1])} l${c1((b[2] - b[0]) * 0.3)},-6 l${c1((b[2] - b[0]) * 0.25)},8 l${c1((b[2] - b[0]) * 0.45)},-5`, fill: "none", stroke: INK, "stroke-width": 2.4, opacity: 0 }, G); return { ...q, G, cr }; });
          const bx = el("g", {}, FR), bs = burstMake(bx, { n: 10 }, K, key + "cb" + c.i), ls = burstMake(bx, { n: 12 }, K, key + "cl" + c.i);
          E.cols.push({ c, hole, pcs, bs, ls });
          // grit spraying from the base
          for (let k = 0; k < 6; k++) E.deb.push(chunkSpec(r, [lerp(b[0], b[2], r()), lerp(c.cut, c.foot, r())], [c.dir * (200 + 500 * r()), -250 - 450 * r()], c.foot + 10 + 60 * r(), 4 + 6 * r(), "concrete", c.t + 0.02 * k, {}));
        }
        // slabs: plate cut + cracks + beams / rebar / glass detail, sorted at their land front edge; the heap they become
        for (const Q of E.slabs) {
          const s = Q.s, z = s.land[3] + 0.6, Lg = cLayer(S, z, g), G = el("g", {}, Lg), b = s.b, w = b[2] - b[0], h = b[3] - b[1];
          const SC = cCut(S, G, s.poly, key + "s" + s.i);
          // a painted column crossing the slab: the slab carries the column's gap fill there (the column itself is its own piece)
          for (const c of C) { if (!c.patch || !S || c.b[2] < b[0] || c.b[0] > b[2] || c.b[3] < b[1] || c.b[1] > b[3]) continue; const G3 = el("g", { "clip-path": cClip(SC, cPoly(c.poly), key + "sp" + s.i + "_" + c.i) }, SC), T3 = el("g", { transform: `translate(${c1(-c.patch[0])},${c1(-c.patch[1])})` }, G3); plateImage(S, T3, {}); cShade(S, T3); }
          const dk = el("path", { d: cPoly(s.poly), fill: "#0b0d10", opacity: 0 }, G);
          // beams across it (steel I-beams sticking past the broken edge)
          const det = el("g", { opacity: 0 }, G); let beams = "", bars = "";
          const nb = s.beams ?? (s.kind === "glass" ? 2 : 1);
          for (let k = 0; k < nb; k++) { const v = (k + 1) / (nb + 1), y = b[1] + h * v, th = Math.max(6, Math.min(16, h * 0.12)); beams += cPoly([[b[0] - 14, y - th / 2], [b[2] + 18, y - th / 2 + 2], [b[2] + 18, y + th / 2 + 2], [b[0] - 14, y + th / 2]]) + " "; }
          el("path", { d: beams, fill: s.kind === "glass" ? "#5b6670" : "#4a4e53", stroke: INK, "stroke-width": 2 }, det);
          const nr = s.rebar ?? (s.kind === "glass" ? 3 : 7);
          for (let k = 0; k < nr; k++) { const edge = r() < 0.5, x = lerp(b[0], b[2], r()), y = edge ? b[3] : lerp(b[1], b[3], r()), dx = (r() - 0.5) * 30, dy = edge ? 14 + 18 * r() : (r() - 0.5) * 30; bars += `M${c1(edge ? x : b[r() < 0.5 ? 0 : 2])},${c1(y)} q${c1(dx * 0.4)},${c1(dy * 0.8)} ${c1(dx)},${c1(dy)} `; }
          el("path", { d: bars, fill: "none", stroke: "#3b2a20", "stroke-width": 3, "stroke-linecap": "round" }, det);
          el("path", { d: bars, fill: "none", stroke: "#8a5a3c", "stroke-width": 1.2, "stroke-linecap": "round" }, det);
          if (s.kind === "glass") { let gl = ""; for (let k = 1; k < 5; k++) gl += `M${c1(b[0] + (w * k) / 5)},${c1(b[1])} L${c1(b[0] + (w * k) / 5 + (r() - 0.5) * 8)},${c1(b[3])} `; el("path", { d: gl, fill: "none", stroke: "#26343b", "stroke-width": 2.2 }, det); }
          // cracks: the outline as a jagged ink line drawn in while it sags
          let ck = ""; s.poly.forEach((p, k) => { const q = s.poly[(k + 1) % s.poly.length], n = 6; for (let j = 0; j <= n; j++) { const u = j / n, x = lerp(p[0], q[0], u) + (j && j < n ? (r() - 0.5) * 10 : 0), y = lerp(p[1], q[1], u) + (j && j < n ? (r() - 0.5) * 10 : 0); ck += (j === 0 && k === 0 ? "M" : "L") + cP([x, y]) + " "; } });
          const cr = el("path", { d: ck, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "0 1", opacity: 0 }, G);
          // the heap it becomes (sorted at the same depth, over the bodies)
          const HP = rfHeapPath(r, s.land, s.heap ?? Math.max(26, (s.land[3] - s.land[1]) * 0.7)), heap = el("g", { opacity: 0 }, Lg);
          el("path", { d: HP.body, fill: "#5c5d5e", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, heap);
          el("path", { d: HP.blocks, fill: "#7d7c78", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, heap);
          el("path", { d: HP.bars, fill: "none", stroke: "#3b2a20", "stroke-width": 2.6, "stroke-linecap": "round" }, heap);
          cShade(S, heap);
          const bz = el("g", {}, FR), bu = burstMake(bz, { n: 16 }, K, key + "sb" + s.i);
          Object.assign(Q, { G, dk, det, cr, heap, bu, Lg });
          // debris falling with it (from its broken edges) and bouncing off where it lands
          const per = Math.max(3, Math.round(((o.debris ?? 90) * 0.75) / Math.max(1, L.length)));
          for (let k = 0; k < per; k++) {
            const ts = s.t0 + s.hold * (0.3 + 0.7 * r()) + r() * s.fall * 0.6, M = rfSlabM(o, s, ts).M, p0 = cPt(M, [lerp(b[0], b[2], r()), lerp(b[1], b[3], 0.5 + 0.5 * r())]);
            const kind = s.kind === "glass" && r() < 0.5 ? "dark" : r() < 0.25 ? "plaster" : "concrete";
            E.deb.push(chunkSpec(r, p0, [(r() - 0.5) * 420, -60 + 260 * r()], lerp(s.land[1], s.land[3] + 40, r()), 5 + 13 * r() * (s.kind === "glass" ? 0.7 : 1), kind, ts, {}));
          }
          for (let k = 0; k < 4; k++) E.deb.push(chunkSpec(r, [lerp(s.land[0], s.land[2], r()), s.land[3] - 6], [(r() - 0.5) * 900, -380 - 420 * r()], s.land[3] + 10 + 70 * r(), 5 + 8 * r(), "concrete", s.tl + 0.02 * k, {}));
        }
        // loose roof debris raining over the whole collapse
        const T = rfTimes(o), tA = T.creak, tB = T.patter;
        const nRain = Math.max(0, Math.round((o.debris ?? 90) * 0.25));
        for (let k = 0; k < nRain; k++) { const x = lerp(-40, 1960, r()), ts = lerp(tA + 0.3, tB, r()); E.deb.push(chunkSpec(r, [x, -30 - 60 * r()], [(r() - 0.5) * 120, 80 * r()], lerp(fl[0], fl[1], r()), 3 + 9 * r(), r() < 0.3 ? "plaster" : "concrete", ts, {})); }
        chunkLayers(S, E.deb, false, g);
        // the sheet of roof glass
        if (o.glass) { const Gb = o.glass.box || [700, 0, 1200, 120], n = o.glass.n ?? 80, ta = (o.at ?? 0) + (o.glass.at ?? 1.2); for (let k = 0; k < n; k++) E.glass.push(glassSpec(r, lerp(Gb[0], Gb[2], r()), lerp(Gb[1], Gb[3], r()), ta + r() * 0.9, lerp(fl[0], fl[1], r()), 4 + 7 * r())); const GLm = new Map(); for (const sp of E.glass) { const k = Math.floor(sp.floor / 70); if (!GLm.has(k)) GLm.set(k, cLayer(S, k * 70 + 69.6, g)); sp.e = el("path", { d: sp.d, fill: "#bfe6ec", stroke: "#38545c", "stroke-width": 1, opacity: 0 }, GLm.get(k)); } }
        // plaster streams from the cracks
        for (const q of o.streams || []) { const Lg = cLayer(S, (o.floor || [700, 1000])[0] + 0.4, g), W = el("path", { d: "M0,0", fill: "#cbc4b4", opacity: 0 }, Lg), dots = Array.from({ length: 9 }, () => el("circle", { r: 2.2, fill: "#d9d2c2", stroke: shadeHex("#d9d2c2", 0.6), "stroke-width": 0.8, opacity: 0 }, Lg)); E.streams.push({ q, W, dots, foot: q[4] ?? fl[0] + 40 }); }
        // light shafts through the opened roof
        const sh = o.shafts === true ? [{ x: 820 }, { x: 960 }, { x: 1100 }] : o.shafts || [];
        if (sh.length) { const gid = key + "sg", gr = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, el("defs", {}, FR)); el("stop", { offset: 0, "stop-color": "#dff0ea", "stop-opacity": 0.75 }, gr); el("stop", { offset: 1, "stop-color": "#dff0ea", "stop-opacity": 0 }, gr); for (const q of sh) { const w = q.w ?? 70, top = q.top ?? 0, bot = q.to ?? fl[1], lean = q.lean ?? (q.x - 960) * 0.35; E.shafts.push({ q, e: el("path", { d: cPoly([[q.x - w / 2, top], [q.x + w / 2, top], [q.x + w * 1.1 + lean, bot], [q.x - w * 1.1 + lean, bot]]), fill: `url(#${gid})`, opacity: 0 }, FR) }); } }
        // the dust wall: a mass that rises at the back line and rolls to the camera — its foot is sorted with the crowd (the dead in front of
        // it stay in front), its top and foot are rows of billows, its body a solid fill between them, a few lobes inside; once it has
        // passed the camera a full-frame cover (over the ropes too) holds the frame
        if (o.wall !== false) {
          const W = o.wall || {}, rw = rng(hash("e19cw" + key)), KW = W.color ? puffKit(g, W.color, key + "pw") : K, P = [], nT = W.n ?? 26;
          E.wlo = { type: "__e19cL", z: W.y ?? 640 }; const Wl = el("g", {}, null); E.wl = Wl; if (S && S.objs) { E.wob = { o: E.wlo, g: Wl, E: {}, sortable: true }; S.objs.push(E.wob); } else g.appendChild(Wl);
          for (let i = 0; i < nT; i++) P.push({ row: "top", x: -220 + ((i + 0.5) / nT) * 2360 + (rw() - 0.5) * 50, s: rw(), ph: rw() * 6.28 });
          for (let i = 0; i < 18; i++) P.push({ row: "in", x: lerp(-100, 2020, rw()), v: rw(), s: rw(), ph: rw() * 6.28 });
          for (let i = 0; i < nT; i++) P.push({ row: "foot", x: -220 + ((i + 0.5) / nT) * 2360 + (rw() - 0.5) * 50, s: rw(), ph: rw() * 6.28 });
          cloudMake(Wl, P, KW); for (const p of P) if (p.row === "in") p.noOl = true; // inner puffs: body only (no rings in a swallowed frame)
          E.wbody = el("rect", { x: -300, y: 0, width: 2520, height: 0, fill: KW.fill, opacity: 0 }, P.gB); // in the body pass
          E.wall = P; E.wK = KW; E.wFR = FR;
          // inside the mass: big SOFT puffs (lighter and darker, no outline) drifting, and specks of grit — the swallowed frame is a soft,
          // dense, moving dust (never a field of rings, never a flat block)
          const LG = el("g", {}, Wl), wc = W.color || K.col, fL = softKit(g, shadeHex(wc, 1.18), key + "wl", 0.55), fD = softKit(g, shadeHex(wc, 0.7), key + "wd", 0.35);
          E.lobes = Array.from({ length: 12 }, (u, i) => ({ x: lerp(-200, 2120, rw()), v: rw(), s: rw(), ph: rw() * 6.28, e: el("circle", { fill: i % 3 === 2 ? fD : fL, opacity: 0, r: 0 }, LG) }));
          E.specks = Array.from({ length: 46 }, () => ({ x: rw() * 2200 - 140, v: rw(), s: rw(), ph: rw() * 6.28, e: el("circle", { fill: shadeHex(wc, rw() < 0.5 ? 0.62 : 1.25), opacity: 0, r: 0 }, LG) }));
        }
        // the shake grows: creak → each column → each slab → the wall
        if (o.shake !== false && S) { const A = o.shake ?? 16, list = [[T.creak, 1.4, A * 0.12]]; C.forEach((c, i) => list.push([c.t, 0.55, A * (0.3 + 0.08 * i)])); const sl = L.slice().sort((a, b) => a.tl - b.tl); sl.forEach((s, i) => list.push([s.tl, 0.6, A * (0.45 + (0.55 * i) / Math.max(1, sl.length - 1))])); if (T.wall != null) list.push([T.wall, 2.2, A * 0.5]); cShake(S, list); }
        E.T = T; E.C = C; E.L = L; E.K = K; E.dsz = dsz;
        return E;
      },
      draw(E, o, t, on0, S) {
        void on0; const on = o.until == null || t < o.until, T = E.T, dsz = E.dsz;
        // columns
        for (const Q of E.cols) {
          const c = Q.c, moved = on && t > c.t; Q.hole.setAttribute("opacity", moved ? 1 : 0);
          for (const P of Q.pcs) { P.G.setAttribute("transform", cMs(on ? rfColM(c, P.part, t) : cMI)); P.G.setAttribute("opacity", on ? 1 : 0); P.cr.setAttribute("opacity", moved ? 1 : 0); }
          const cx = (c.b[0] + c.b[2]) / 2, Ms = rfColM(c, "shaft", rfColLand(c)), tipPt = cPt(Ms, [cx, c.b[1]]);
          burstDraw(Q.bs, { x0: cx - 30, x1: cx + 30 + c.dir * 60, y: c.foot, at: c.t, h: 50, spread: 50, toward: 20, R: 26 * dsz, life: 2.2, n: 10 }, on ? t : -99);
          burstDraw(Q.ls, { x0: Math.min(cx, tipPt[0]), x1: Math.max(cx, tipPt[0]), y: Math.max(c.foot, tipPt[1]) - 10, at: rfColLand(c), h: 70, spread: 60, toward: 40, R: 34 * dsz, life: 2.6, n: 12 }, on ? t : -99);
        }
        // slabs
        for (const Q of E.slabs) {
          const s = Q.s, { M, ph } = rfSlabM(o, s, t), landed = t >= s.tl;
          Q.hole.setAttribute("opacity", on && t >= s.t0 + s.hold * 0.5 ? 1 : 0);
          const fadeOut = cSeg(t, s.tl, s.tl + 0.14);
          Q.G.setAttribute("transform", cMs(M)); Q.G.setAttribute("opacity", on ? c3(1 - fadeOut) : 0);
          Q.dk.setAttribute("opacity", c3(0.45 * cSeg(t, s.t0 + s.hold, s.tl)));
          Q.det.setAttribute("opacity", ph >= 1 ? 1 : c3(cSeg(t, s.t0 - 0.25, s.t0)));
          const cp = cSeg(t, s.t0 - (o.creak ?? 0.8), s.t0 + 0.05); Q.cr.setAttribute("opacity", on && cp > 0 ? 1 : 0); Q.cr.setAttribute("stroke-dasharray", `${c3(cp)} 1`);
          const hu = cSeg(t, s.tl - 0.02, s.tl + 0.22); Q.heap.setAttribute("opacity", on && landed ? 1 : 0);
          Q.heap.setAttribute("transform", landed ? `translate(0,${c1((1 - EASE.out(hu)) * (s.land[3] - s.land[1]) * 0.8)}) ` + cMs(cS(1, 0.25 + 0.75 * EASE.out(hu), (s.land[0] + s.land[2]) / 2, s.land[3])) : "");
          const L = s.land; burstDraw(Q.bu, { x0: L[0] - 20, x1: L[2] + 20, y: L[3] - 8, at: s.tl - 0.03, h: 90 + (L[3] - L[1]) * 0.6, spread: (L[2] - L[0]) * 0.25 + 40, toward: 50, R: (34 + (L[2] - L[0]) * 0.05) * dsz, life: 3.2, n: 16 }, on ? t : -99);
        }
        chunkDraw(E.deb, on ? t : -99);
        glassDraw(E.glass, on ? t : -99);
        for (const Q of E.streams) {
          const [x, y, a0, a1] = Q.q, ta = (o.at ?? 0) + a0, tb = a1 != null ? (o.at ?? 0) + a1 : 1e9, v = 900;
          if (!on || t < ta) { Q.W.setAttribute("opacity", 0); Q.dots.forEach((d) => d.setAttribute("opacity", 0)); continue; }
          const yb = Math.min(Q.foot, y + v * (t - ta)), yt = t > tb ? Math.min(yb, y + v * (t - tb)) : y;
          if (yt >= yb - 1) { Q.W.setAttribute("opacity", 0); Q.dots.forEach((d) => d.setAttribute("opacity", 0)); continue; }
          const w0 = 1.6, w1 = 2 + 0.012 * (yb - yt);
          Q.W.setAttribute("d", cPoly([[x - w0, yt], [x + w0, yt], [x + w1, yb], [x - w1, yb]])); Q.W.setAttribute("opacity", 0.38);
          Q.dots.forEach((d, k) => { const u = (k / Q.dots.length + t * 1.7) % 1, yy = lerp(yt, yb, u); d.setAttribute("cx", c1(x + Math.sin(k * 2.3 + t * 5) * w1 * 0.8)); d.setAttribute("cy", c1(yy)); d.setAttribute("opacity", 0.9); });
        }
        for (const Q of E.shafts) { const q = Q.q, ta = q.t != null ? (o.at ?? 0) + q.t : T.roar + 0.3; Q.e.setAttribute("opacity", on ? c3(0.2 * smooth(cSeg(t, ta, ta + 0.8)) * (0.85 + 0.15 * Math.sin(t * 2.1 + q.x))) : 0); }
        // the dust wall (moved to the top of the front layer once: ropes / sparks made after it stay under the dust)
        if (E.wall) {
          const W = o.wall || {}, ta = T.wall, dur = W.dur ?? 2, yb = W.y ?? 640, u = cSeg(t, ta, ta + dur), live = on && t >= ta;
          const yf = lerp(yb, 1380, Math.pow(u, 1.5)), H = lerp(W.h ?? 170, 1700, Math.pow(cSeg(yf, yb, 1380), 1.2)) * smooth(cSeg(t, ta, ta + 0.5)), yt = yf - H;
          const Rt = (34 + H * 0.11) * dsz, Rf = (30 + (yf - yb) * 0.16) * dsz;
          E.wlo.z = yf;
          // past the camera: out of the sort, on top of the front layer (over the ropes / sparks too); seeking back puts it back
          if (E.wob) { const over = live && yf >= 1120; if (over && E.wob.sortable) { E.wob.sortable = false; E.wFR.appendChild(E.wl); } else if (!over && !E.wob.sortable) E.wob.sortable = true; }
          puffSpan(E.wK, yt - Rt, yf + Rf * 0.5);
          if (!live || H < 4) { E.wall.forEach(puffOff); E.wbody.setAttribute("opacity", 0); E.lobes.concat(E.specks).forEach((q) => q.e.setAttribute("opacity", 0)); }
          else {
            E.wbody.setAttribute("y", c1(yt)); E.wbody.setAttribute("height", c1(Math.max(0, yf - yt - Rf * 0.3))); E.wbody.setAttribute("opacity", 1);
            for (const p of E.wall) {
              const b = Math.sin(t * 1.6 + p.ph), x = p.x + Math.sin(t * 0.7 + p.ph) * 14;
              if (p.row === "top") puffSet(p, x, yt + Rt * 0.15 + b * Rt * 0.12, Rt * (0.75 + 0.5 * p.s) * (1 + 0.06 * b), 1);
              else if (p.row === "foot") puffSet(p, x, yf - Rf * 0.35 - b * 4, Rf * (0.7 + 0.5 * p.s) * (1 + 0.05 * b), 1);
              else puffSet(p, x, lerp(yt + Rt, yf - Rf, p.v), Math.min(Rt, Rf) * (0.5 + 0.4 * p.s), 1);
            }
            const band = yf - yt, inner = band > 3 * Rt;
            for (const q of E.lobes) { const b = Math.sin(t * 0.9 + q.ph), R = (120 + 0.22 * band) * (0.6 + 0.5 * q.s) * (1 + 0.06 * b) * dsz; if (!inner) { q.e.setAttribute("opacity", 0); continue; } softSet(q.e, q.x + Math.sin(t * 0.35 + q.ph) * 60 + 18 * t, lerp(yt + Rt, yf - Rf * 0.5, q.v) - b * 14, R); }
            for (const q of E.specks) { if (!inner) { q.e.setAttribute("opacity", 0); continue; } const x = ((q.x + t * (30 + 40 * q.s) + Math.sin(t * 1.7 + q.ph) * 12) % 2200 + 2200) % 2200 - 140, y = lerp(yt + Rt * 0.8, yf - Rf * 0.3, q.v) + Math.sin(t * 1.1 + q.ph) * 10 + ((t * 25 * q.s) % 60); q.e.setAttribute("cx", c1(x)); q.e.setAttribute("cy", c1(y)); q.e.setAttribute("r", c1((1.4 + 2.2 * q.s) * dsz)); q.e.setAttribute("opacity", 0.55); }
          }
        }
      },
      point(E, o, name, t) {
        const m = typeof name === "string" && /^([cs])(\d+)(?::(\w+))?$/.exec(name); if (!m) return null;
        if (m[1] === "c") { const c = RF.cols(o)[+m[2]]; if (!c) return null; const cx = (c.b[0] + c.b[2]) / 2; return cPt(rfColM(c, "base", t), m[3] === "foot" ? [cx, c.foot] : [cx, c.cut + (c.foot - c.cut) * 0.3]); }
        const s = RF.slabs(o)[+m[2]]; if (!s) return null; return cPt(rfSlabM(o, s, t).M, s.c);
      },
    };
    // crowd kill `under: "<roof_fold id>"` — each dead one goes down as the slab whose `land` box (± `pad` px, 24) holds its feet lands;
    // the ones under no slab: at `at` + a spread over `dur` if the wave has an `at`, else they stay up. Hook: crowdKills.
    Object.defineProperty(OBJ, "__e19cKills", { enumerable: false, value: (C, members, W, out, stateOf, styleOf) => {
      const S = CUR, ob = S && S.objs.find((x) => x.o.type === "roof_fold" && x.o.id === W.under), o = ob && ob.o; if (!o) return;
      const L = RF.slabs(o).slice().sort((a, b) => a.tl - b.tl), pad = W.pad ?? 24, frac = W.frac ?? 1, WT = rfTimes(o).wall, WD = (o.wall && o.wall.dur) ?? 2, WY = (o.wall && o.wall.y) ?? 640;
      members.forEach((m, i) => {
        if (out[i] != null || ((m.ph * 613.7) % 1) >= frac) return;
        let tk = null;
        for (const s of L) { const p = stateOf(C, m, s.tl), B = s.land; if (p.x >= B[0] - pad && p.x <= B[2] + pad && p.y >= B[1] - pad && p.y <= B[3] + pad * 0.5) { tk = s.tl - 0.06 + ((m.ph * 131.7) % 1) * (W.jitter ?? 0.1); break; } }
        if (tk == null && W.at != null) tk = W.at + ((m.ph * 977.31) % 1) * (W.dur ?? 1);
        // the dust wall passing over a dead one still up buries it (its front reaches the feet line), unless `wall: false` on the wave
        if (o.wall !== false && W.wall !== false && WT != null) { const p = stateOf(C, m, WT), u = Math.pow(clamp((p.y + 30 - WY) / (1380 - WY), 0, 1), 1 / 1.5), tw = WT + WD * u - 0.45; if (tk == null || tk > tw) tk = tw; }
        const sd = S.shotDur ?? S.dur; if (tk != null && sd != null && tk > sd + 0.05) tk = null; // after the cut: this shot never shows it
        if (tk != null) out[i] = { t: tk, style: W.style && W.style !== "mix" ? W.style : styleOf(m.ph), fx: W.fx !== false, dur: W.fall ?? 0.5 };
      });
    } });

    // ================================================================ (2) facade_fold — a building front folding down
    // { type: "facade_fold", id, at (the ground floor starts to buckle), rows: [line0 (roofline), line1, …, lineN (the wall foot)] (each
    //   [[x, y], [x, y]] across the front; the storeys are the bands between them), cols: [x0, x1, …] (bay edges), gap? (s between storeys,
    //   0.36: ground floor first), g? (px/s², 2000), vee?: { x, w? (px, 600), depth? (px, 46), lead? (s, 0.35) } (the roofline sags in a V
    //   toward x; bays near it go first), peel? (deg, 12: the top band tips out), split? ([2, 2] chunks per cell), windows?: [[x0, y0, x1,
    //   y1]…] (they pop out), heap?: [[x, y]…] (the rubble line it settles into, left → right: the twin's rubble top; pieces vanish below it
    //   as it rises), reveal_plate (the rubble twin: shown where the front has gone, below the rising heap line), sky? ("#22313d" above it),
    //   settle?: { at, dur } (s after `at`; the whole picture crossfades to the twin under the plume) | false, last?: { poly, when? (s after
    //   `at`), sway? { deg? (0.8), period? (2.2) }, tip? (deg, −10), drop? (px, 180), dur? (0.7), window?: [[x, y] × 4] (lit glass on the
    //   piece), glow? ("#ffc56a"), die? (s the glow takes to die after it lands, 1.3), dust? }, plume?: { at?, h? (560), toward? (260),
    //   R? (70), n? (64), clear? (s after `at` the plume starts thinning; default settle end), drift? (px/s, 60), color? } | false,
    //   skid? (n, 26: chunks skidding over the yard toward the camera, landing up to `reach` px below the foot, 320), debris? (n, 40),
    //   ropes? (nothing: use rope `taut` keys), shake? (px, 18) | false, seed? }
    //   Times: OBJ.facade_fold.times(o) → { buckle, storeys: [start per row, top → bottom], heap: [t0, t1], last: [falls, lands], glowOut }.
    //   Points: "last:tl" | "last:window" (the lit window's middle) | "r<row>c<col>" (a cell's middle).
    const yOn = (L, x) => { const [[ax, ay], [bx, by]] = L; return ay + ((by - ay) * (x - ax)) / ((bx - ax) || 1); };
    function ffGeo(o) {
      const rows = o.rows || [], cols = o.cols || [], R = Math.max(0, rows.length - 1), Cn = Math.max(0, cols.length - 1), at = o.at ?? 0, gap = o.gap ?? 0.36, V = o.vee || null;
      const cells = [];
      for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) {
        const xa = cols[c], xb = cols[c + 1], poly = [[xa, yOn(rows[r], xa)], [xb, yOn(rows[r], xb)], [xb, yOn(rows[r + 1], xb)], [xa, yOn(rows[r + 1], xa)]];
        const xc = (xa + xb) / 2, close = V ? Math.max(0, 1 - Math.abs(xc - V.x) / (V.w ?? 600)) : 0;
        cells.push({ r, c, poly, xc, close, h: poly[3][1] - poly[0][1], ts: at + (R - 1 - r) * gap - (V ? (V.lead ?? 0.35) * close : 0) + (cRnd(c * 7.31 + (o.seed ?? 0)) - 0.5) * (o.jitter ?? 0.2) });
      }
      return { R, Cn, cells, rows, cols, at, gap, V, g: o.g ?? 650, ground: rows[R] || [[0, 1000], [1920, 1000]] };
    }
    const ffHeapY = (o, G, T, x, t) => { const g0 = yOn(G.ground, x); if (!o.heap) return g0; const H = o.heap; let hy = H[0][1]; for (let i = 0; i < H.length - 1; i++) if (x >= H[i][0] && x <= H[i + 1][0]) { hy = lerp(H[i][1], H[i + 1][1], (x - H[i][0]) / ((H[i + 1][0] - H[i][0]) || 1)); break; } if (x > H[H.length - 1][0]) hy = H[H.length - 1][1]; return lerp(g0, Math.min(g0, hy), smooth(cSeg(t, T.heap[0], T.heap[1]))); };
    function ffTimes(o) {
      const G = ffGeo(o), st = []; for (let r = 0; r < G.R; r++) st.push(Math.min(...G.cells.filter((c) => c.r === r).map((c) => c.ts)));
      const b = Math.min(...st.concat([G.at])), Hm = G.cells.length ? Math.max(...G.cells.map((c) => c.poly[3][1])) - Math.min(...G.cells.map((c) => c.poly[0][1])) : 400, end = Math.max(...st.concat([G.at])) + Math.sqrt((2 * Hm) / G.g) * 0.8 + 0.3, Lr = o.last;
      const lf = Lr && Lr.when != null ? G.at + Lr.when : null, ll = lf != null ? lf + (Lr.dur ?? 0.7) : null;
      return { buckle: b, storeys: st, heap: [b + 0.15, end + 0.4], last: lf != null ? [lf, ll] : null, glowOut: lf != null ? ll + (Lr.die ?? 1.3) : null, end };
    }
    // a column of the front: how far each band has gone down at t (pancake: a band rides down on the one under it)
    function ffDrops(o, G, c, t) {
      const out = new Array(G.R).fill(0), sq = new Array(G.R).fill(1), V = G.V;
      let topDrop = 0;
      for (let r = G.R - 1; r >= 0; r--) {
        const cell = G.cells[r * G.Cn + c], tau = t - cell.ts;
        if (r === G.R - 1) { const u = EASE.in(cSeg(tau, 0, 0.6)), sy = 1 - 0.72 * u, sink = tau > 0.6 ? 0.5 * G.g * (tau - 0.6) ** 2 : 0; sq[r] = sy; out[r] = sink; topDrop = cell.h * (1 - sy) + sink; }
        else { const own = tau > 0 ? 0.5 * G.g * tau * tau : 0, follow = Math.max(0, topDrop - 6); out[r] = Math.max(own, follow); topDrop = out[r]; }
      }
      const vs = V ? (V.depth ?? 46) * G.cells[c].close * smooth(cSeg(t, G.at - 0.35, G.at + 0.6)) : 0;
      const crush = out.map((d, r) => (r === G.R - 1 ? G.cells[r * G.Cn + c].h * (1 - sq[r]) + d : d));
      return { out: out.map((d, r) => d + vs * (r === G.R - 1 ? 0.3 : 1)), sq, crush };
    }
    function ffCellM(o, G, cell, t, drops) {
      const tau = t - cell.ts, bl = cell.poly[3], br = cell.poly[2], bm = [(bl[0] + br[0]) / 2, (bl[1] + br[1]) / 2], side = G.V ? Math.sign(cell.xc - G.V.x) || 1 : 1;
      let M = cT(0, drops.out[cell.r]);
      const shud = tau > -0.45 && tau < 0.05 ? Math.sin(t * 61 + cell.c) * 1.6 : 0;
      if (shud) M = cMul(cT(shud, 0), M);
      if (cell.r === G.R - 1) M = cMul(M, cMul(cR(-side * 5 * EASE.in(cSeg(tau, 0, 0.6)), bm[0], bm[1]), cS(1 + 0.04 * cSeg(tau, 0, 0.6), drops.sq[cell.r], bm[0], bm[1])));
      else if (cell.r === 0 && tau > 0) { const u = EASE.in(cSeg(tau, 0, 0.75)), pk = o.peel ?? 12; M = cMul(M, cMul(cR(-side * pk * 0.45 * u, bm[0], bm[1]), cS(1 + 0.07 * u, 1 - 0.38 * u, bm[0], bm[1]))); }
      else if (tau > 0) M = cMul(M, cR(-side * 3 * cSeg(tau, 0, 0.6), bm[0], bm[1]));
      return M;
    }
    // a cell crumbles by how far it has been crushed / dropped: its chunks spread, fall apart and turn
    function ffSubM(cell, sub, crush) {
      const u = EASE.in(cSeg(crush, 12, 12 + cell.h * 1.1)); if (u <= 0) return cMI;
      const cc = cCen(cell.poly), sc = sub.cen, dx = sc[0] - cc[0], dy = sc[1] - cc[1], L = Math.hypot(dx, dy) || 1;
      return cMul(cT((dx / L) * 50 * u + sub.jx * 34 * u, (dy / L) * 24 * u + 150 * sub.jy * u * u), cR(sub.rot * u, sc[0], sc[1]));
    }
    function ffLastM(o, G, t) {
      const Lr = o.last, b = cBox(Lr.poly), piv = [(b[0] + b[2]) / 2, b[3]], T = ffTimes(o), sw = Lr.sway || {};
      if (!T.last || t < T.last[0]) return cR(Math.sin((t * 2 * Math.PI) / (sw.period ?? 2.2)) * (sw.deg ?? 0.8) * smooth(cSeg(t, T.buckle, T.buckle + 1)), piv[0], piv[1]);
      const u = cSeg(t, T.last[0], T.last[1]), g = u * u, tip = Lr.tip ?? -10, bb = t - T.last[1], reb = bb > 0 ? -6 * Math.abs(Math.sin(bb * 15)) * Math.exp(-bb * 7) : 0;
      const r0 = Math.sin((T.last[0] * 2 * Math.PI) / (sw.period ?? 2.2)) * (sw.deg ?? 0.8);
      return cMul(cT(0, (Lr.drop ?? 180) * g + reb), cR(lerp(r0, tip, Math.sqrt(u)), piv[0], piv[1]));
    }
    OBJ.facade_fold = {
      times: (o) => ffTimes(o),
      make(g, o, id) {
        const S = o._stage, key = cIdOf(id), G = ffGeo(o), T = ffTimes(o), r = rng(hash("e19cff" + (o.seed ?? 0) + key)), B = (S && S.back) || g, FR = (S && S.front) || g;
        const E = { key, G, T, cells: [], deb: [], glass: [], pops: [] };
        const allPoly = G.cells.map((c) => cPoly(c.poly)).join(" ") + (o.last ? " " + cPoly(o.last.poly) : "");
        // behind: the sky, then the rubble twin below the rising heap line (a clip path redrawn each frame)
        E.hole = el("g", { "clip-path": cClip(B, allPoly, key + "ha") }, B);
        const skyF = cSky(E.hole, o.sky, key, [[0, "#283b49"], [200, "#3c5a64"], [400, "#557b7c"], [700, "#58656b"]]);
        if (o.reveal_plate && S) { const Hg = el("g", {}, E.hole); plateImage(S, Hg, {}, o.reveal_plate); cShade(S, Hg); E.notYet = el("path", { d: "M0,0", fill: skyF }, E.hole); }
        else el("rect", { x: -100, y: -400, width: 2120, height: 1600, fill: skyF }, E.hole);
        // the building's dark INTERIOR behind the front (what the cracks and gaps show while it still stands): deep shadow, floor-slab edges
        // riding down with their storeys, dark column lines — its top sinks with each bay's top band, so the sky only shows where it is gone
        { const yTop = Math.min(...G.cells.map((c) => c.poly[0][1])), yBot = Math.max(...G.cells.map((c) => c.poly[3][1])), gid = key + "ig", IN = o.interior || {};
          const gr = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, y1: yTop, x2: 0, y2: yBot }, el("defs", {}, E.hole)); el("stop", { offset: 0, "stop-color": IN.top || "#25282d" }, gr); el("stop", { offset: 1, "stop-color": IN.foot || "#121418" }, gr);
          E.bkC = el("path", { d: "M0,0" }, el("clipPath", { id: key + "bk" }, el("defs", {}, E.hole)));
          const BK = el("g", { "clip-path": `url(#${key}bk)` }, E.hole);
          el("rect", { x: -100, y: yTop - 300, width: 2120, height: yBot - yTop + 400, fill: `url(#${gid})` }, BK);
          el("path", { d: G.cols.map((x) => `M${c1(x)},${c1(yTop - 200)} L${c1(x)},${c1(yBot + 40)}`).join(" "), stroke: "#0a0b0d", "stroke-width": 9, opacity: 0.8 }, BK);
          E.floors = el("path", { d: "M0,0", fill: "none", stroke: IN.slab || "#4a4f56", "stroke-width": 9 }, BK); E.floorsI = el("path", { d: "M0,0", fill: "none", stroke: INK, "stroke-width": 2.2 }, BK); }
        if (o.reveal_plate && o.settle !== false && S) { E.set = el("g", { opacity: 0 }, B); plateImage(S, E.set, {}, o.reveal_plate); cShade(S, E.set); }
        // the front pieces (behind the plate's fg: the light tower, the dozer stay in front), clipped above the heap line
        // `keep` polys (a lamp post, a sign, a panel painted IN FRONT of the front): cut out of every falling piece, redrawn from the plate on top
        const keepD = (o.keep || []).map(cPoly).join(" ");
        E.F = el("g", {}, B); E.aboveC = el("path", { d: "M0,0" }, el("clipPath", { id: key + "ab" }, el("defs", {}, E.F)));
        const Fg = el("g", { "clip-path": `url(#${key}ab)` }, E.F);
        const sp = o.split || [2, 2];
        for (const cell of G.cells) {
          const CG = el("g", {}, Fg), subs = [], [a, b2, c2, d] = cell.poly;
          // a jittered sp[0] × sp[1] grid inside the quad
          const P = (u, v) => { const top = [lerp(a[0], b2[0], u), lerp(a[1], b2[1], u)], bot = [lerp(d[0], c2[0], u), lerp(d[1], c2[1], u)]; return [lerp(top[0], bot[0], v), lerp(top[1], bot[1], v)]; };
          const J = []; for (let i = 0; i <= sp[0]; i++) { J.push([]); for (let j = 0; j <= sp[1]; j++) { const inner = i > 0 && i < sp[0] && j > 0 && j < sp[1], eu = i > 0 && i < sp[0] ? (r() - 0.5) * 0.25 / sp[0] : 0, ev = j > 0 && j < sp[1] ? (r() - 0.5) * 0.3 / sp[1] : 0; void inner; J[i].push(P(i / sp[0] + eu, j / sp[1] + ev)); } }
          for (let i = 0; i < sp[0]; i++) for (let j = 0; j < sp[1]; j++) {
            const poly = [J[i][j], J[i + 1][j], J[i + 1][j + 1], J[i][j + 1]], SG = el("g", {}, CG);
            cCut(S, SG, poly, key + "q" + cell.r + "_" + cell.c + "_" + i + j, undefined, keepD);
            const crE = el("path", { d: cPoly(poly), fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round", opacity: 0 }, SG);
            subs.push({ G: SG, poly, cen: cCen(poly), jx: r() - 0.5, jy: 0.4 + r(), rot: (r() - 0.5) * 50, cr: crE });
          }
          E.cells.push({ cell, G: CG, subs });
          // dust puffing out of its cracks as it goes (anchored where it is a beat after it starts to fall)
          { const ta = cell.ts + 0.3, D0 = ffDrops(o, G, cell.c, ta), ce = cPt(ffCellM(o, G, cell, ta, D0), cCen(cell.poly)); E.cells[E.cells.length - 1].gd = { at: ce, w: cell.poly[1][0] - cell.poly[0][0] }; }
          // debris off its lower edge when it goes, skidding out over the yard
          const nd = Math.max(1, Math.round((o.debris ?? 40) / G.cells.length));
          for (let k = 0; k < nd; k++) { const x = lerp(cell.poly[3][0], cell.poly[2][0], r()), y0 = yOn(G.ground, x); E.deb.push(chunkSpec(r, [x, lerp(cell.poly[0][1], cell.poly[3][1], 0.7 + 0.3 * r())], [(r() - 0.5) * 300, -100 - 200 * r()], y0 + 10 + 90 * r(), 6 + 10 * r(), r() < 0.6 ? "brick" : "concrete", cell.ts + 0.25 + 0.5 * r(), { skid: 0.5 })); }
        }
        // windows popping out: the hole goes black on its piece, the pane flies out turning, shards
        for (const [wi, w] of (o.windows || []).entries()) {
          const cx = (w[0] + w[2]) / 2, cy = (w[1] + w[3]) / 2, ce = E.cells.find((q) => { const p = q.cell.poly; return cx >= p[0][0] && cx <= p[1][0] && cy >= yOn([p[0], p[1]], cx) && cy <= yOn([p[3], p[2]], cx); }); if (!ce) continue;
          const sub = ce.subs.reduce((best, s) => (Math.hypot(s.cen[0] - cx, s.cen[1] - cy) < Math.hypot(best.cen[0] - cx, best.cen[1] - cy) ? s : best), ce.subs[0]);
          const tp = ce.cell.ts + 0.04 + 0.12 * r(), dk = el("rect", { x: c1(w[0] + 2), y: c1(w[1] + 2), width: c1(w[2] - w[0] - 4), height: c1(w[3] - w[1] - 4), fill: "#0c0f13", opacity: 0 }, sub.G);
          const pane = el("g", { opacity: 0 }, FR), pw = w[2] - w[0], ph = w[3] - w[1];
          el("rect", { x: c1(-pw / 2), y: c1(-ph / 2), width: c1(pw), height: c1(ph), fill: "#2b3a44", stroke: "#cfc6b4", "stroke-width": 3 }, pane);
          el("path", { d: `M${c1(-pw / 2)},0 L${c1(pw / 2)},0`, stroke: "#cfc6b4", "stroke-width": 2.4 }, pane);
          el("rect", { x: c1(-pw / 2 - 1.5), y: c1(-ph / 2 - 1.5), width: c1(pw + 3), height: c1(ph + 3), fill: "none", stroke: INK, "stroke-width": 1.6 }, pane);
          E.pops.push({ ce, sub, dk, pane: wi % 2 ? null : pane, tp, c: [cx, cy], vx: (r() - 0.5) * 140, vy: -90 - 90 * r(), spin: (r() - 0.5) * 420, gr: 0.25 + 0.25 * r() });
          if (wi % 2) pane.setAttribute("display", "none");
          for (let k = 0; k < 5; k++) E.glass.push(glassSpec(r, cx + (r() - 0.5) * pw, cy + (r() - 0.5) * ph, tp + 0.05 * k, yOn(G.ground, cx) + 30 * r(), 4 + 5 * r()));
        }
        // the last piece: its own cut, a lit window on it, a halo in the frame
        if (o.last) {
          const Lr = o.last;
          E.LG = el("g", {}, B); E.lastClip = el("path", { d: "M0,0" }, el("clipPath", { id: key + "lc" }, el("defs", {}, E.LG)));
          const LG2 = el("g", { "clip-path": `url(#${key}lc)` }, E.LG); E.LP = el("g", {}, LG2); cCut(S, E.LP, Lr.poly, key + "lp", undefined, keepD);
          if (Lr.window) { E.wDark = el("path", { d: cPoly(Lr.window), fill: "#161a20", opacity: 0 }, E.LP); E.wLit = el("path", { d: cPoly(Lr.window), fill: Lr.glow || "#ffc56a", opacity: 0 }, E.LP); const hid2 = key + "wh", gr = el("radialGradient", { id: hid2 }, el("defs", {}, FR)); el("stop", { offset: 0, "stop-color": Lr.glow || "#ffc56a", "stop-opacity": 0.55 }, gr); el("stop", { offset: 1, "stop-color": Lr.glow || "#ffc56a", "stop-opacity": 0 }, gr); E.halo = el("circle", { r: 0, fill: `url(#${hid2})`, opacity: 0 }, FR); }
          E.lastBurst = burstMake(el("g", {}, FR), { n: 26 }, puffKit(g, (o.plume && o.plume.color) || "#a39d93", key + "lb"), key + "lb");
        }
        if (keepD && S) { const KG = el("g", { "clip-path": cClip(B, keepD, key + "kp") }, B); plateImage(S, KG, {}); cShade(S, KG); }
        // skidding debris over the yard toward the camera
        const nk = o.skid ?? 26, reach = o.reach ?? 320, x0 = G.cols[0], x1 = G.cols[G.cols.length - 1];
        for (let k = 0; k < nk; k++) { const x = lerp(x0, x1, r()), yg = yOn(G.ground, x); E.deb.push(chunkSpec(r, [x, yg - 20 - 60 * r()], [(r() - 0.5) * 500, -260 - 300 * r()], yg + 30 + reach * Math.pow(r(), 0.7), 6 + 12 * r(), r() < 0.55 ? "brick" : "concrete", lerp(T.buckle + 0.3, T.end, r()), { skid: 0.9 + 0.6 * r(), spin: 700 })); }
        chunkLayers(S, E.deb, false, g);
        if (o.gapDust !== false) { const gg = el("g", {}, FR), Kg = puffKit(g, (o.plume && o.plume.color) || "#a39d93", key + "gk"); for (const Q of E.cells) Q.gb = burstMake(gg, { n: 5 }, Kg, key + "g" + Q.cell.r + "_" + Q.cell.c); }
        const GLg = el("g", {}, FR); for (const sp2 of E.glass) sp2.e = el("path", { d: sp2.d, fill: "#bfe6ec", stroke: "#38545c", "stroke-width": 1, opacity: 0 }, GLg);
        // the plume: LAYERED — soft translucent outer puffs behind, a denser core (outline only on its front puffs), a soft veil in front,
        // small wisps breaking off its edges; it rises along the whole width (in front of a standing last bay's lower floors too), each bay's
        // when its ground floor goes, boils up and rolls toward the camera, darker underneath, lit warm near `warm` (a lamp); then it thins
        if (o.plume !== false) {
          const Pm = o.plume || {}, col = Pm.color || "#a39d93", W = Pm.warm, wcol = W ? W.color || "#d9bb8f" : null, n = Pm.n ?? 64, rp = rng(hash("e19cpl" + key));
          const K = puffKit(g, col, key + "pp"), KW = W ? puffKit(g, wcol, key + "pw") : null, sF = softKit(g, col, key + "pf", Pm.soft ?? 0.62), sW = W ? softKit(g, wcol, key + "pfw", Pm.soft ?? 0.62) : null;
          const px0 = Pm.x0 ?? (o.last ? Math.min(cBox(o.last.poly)[0], x0) : x0 - 60), px1 = Pm.x1 ?? x1 + 40, lastX = o.last ? cBox(o.last.poly)[2] : -1e9;
          const mk = (m, kind) => Array.from({ length: m }, () => ({ x: lerp(px0, px1, rp()), d: rp(), h: rp(), s: rp(), ph: rp() * 6.28, dl: rp(), kind }));
          const warmOf = (p) => !!W && Math.abs(p.x - W.x) < (W.r ?? 700) * (0.75 + 0.5 * p.s);
          const PG = el("g", {}, FR), back = mk(Math.round(n * 0.5), "soft"), core = mk(Math.round(n * 0.75), "core"), veil = mk(Math.round(n * 0.3), "veil"), wisp = mk(Math.round(n * 0.45), "wisp");
          core.sort((a, b2) => a.d - b2.d);
          for (const p of back) p.e = el("circle", { fill: warmOf(p) ? sW : sF, opacity: 0, r: 0 }, PG);
          cloudMake(PG, core, K, 0.2); for (const p of core) { p.noOl = p.d < 0.62; if (KW && warmOf(p)) { p.eb.setAttribute("fill", KW.fill); p.eh.setAttribute("fill", KW.hi); p.eo.setAttribute("fill", KW.ink); } }
          for (const p of veil) p.e = el("circle", { fill: warmOf(p) ? sW : sF, opacity: 0, r: 0 }, PG);
          cloudMake(PG, wisp, K); for (const p of wisp) { p.noOl = true; if (KW && warmOf(p)) { p.eb.setAttribute("fill", KW.fill); p.eh.setAttribute("fill", KW.hi); } }
          E.plume = { back, core, veil, wisp, lastX }; E.plumeK = [K, KW].filter(Boolean); E.plumeG = PG;
        }
        if (o.shake !== false && S) { const A = o.shake ?? 18, list = [[T.buckle - 0.3, 0.8, A * 0.2]]; T.storeys.slice().reverse().forEach((ts, i) => list.push([ts, 0.9, A * (0.45 + 0.25 * i)])); list.push([T.end - 0.4, 1.8, A * 0.6]); if (T.last) list.push([T.last[1], 0.8, A * 0.55]); cShake(S, list); }
        return E;
      },
      draw(E, o, t, on0, S) {
        void on0; void S; const on = o.until == null || t < o.until, G = E.G, T = E.T;
        const tt = on ? t : -99;
        // heap line + clip paths
        const xs = []; for (let x = -100; x <= 2020; x += 40) xs.push(x);
        const hl = xs.map((x) => [x, ffHeapY(o, G, T, x, tt) + (o.bury ?? 4)]);
        E.aboveC.setAttribute("d", cPoly([[-100, -600], [2020, -600], ...hl.slice().reverse()]));
        if (E.notYet) { const fin = xs.map((x) => [x, ffHeapY(o, G, T, x, 1e9) - 2]); E.notYet.setAttribute("d", cPoly([...fin, ...hl.slice().reverse()])); }
        const moved = tt >= T.buckle - 0.05;
        E.hole.setAttribute("opacity", on && moved ? 1 : 0);
        const st = o.settle === false ? null : { at: (o.at ?? 0) + ((o.settle && o.settle.at) ?? T.end - (o.at ?? 0) + 0.6), dur: (o.settle && o.settle.dur) ?? 1.2 }, su = st ? smooth(cSeg(tt, st.at, st.at + st.dur)) : 0;
        if (E.set) E.set.setAttribute("opacity", on ? c3(su) : 0);
        E.F.setAttribute("opacity", on ? c3(1 - su) : 0);
        const dropsByCol = []; for (let c = 0; c < G.Cn; c++) dropsByCol.push(ffDrops(o, G, c, tt));
        if (E.bkC) {
          const top = []; for (let c = 0; c < G.Cn; c++) for (const x of [G.cols[c] + 0.5, G.cols[c + 1] - 0.5]) top.push([x, yOn(G.rows[0], x) - 12 + dropsByCol[c].out[0]]);
          const bot = hl.filter((q) => q[0] > G.cols[0] && q[0] < G.cols[G.Cn]).map((q) => [q[0], q[1] + 30]);
          E.bkC.setAttribute("d", cPoly([...top, [G.cols[G.Cn], yOn(G.ground, G.cols[G.Cn]) + 30], ...bot.reverse(), [G.cols[0], yOn(G.ground, G.cols[0]) + 30]]));
          let fd = "", fi = ""; for (let r = 1; r < G.R; r++) for (let c = 0; c < G.Cn; c++) { const xa = G.cols[c], xb = G.cols[c + 1], dy = dropsByCol[c].out[r], ya = yOn(G.rows[r], xa) + dy, yb = yOn(G.rows[r], xb) + dy; fd += `M${c1(xa)},${c1(ya)} L${c1(xb)},${c1(yb)} `; fi += `M${c1(xa)},${c1(ya + 4.5)} L${c1(xb)},${c1(yb + 4.5)} `; }
          E.floors.setAttribute("d", fd || "M0,0"); E.floorsI.setAttribute("d", fi || "M0,0");
        }
        for (const Q of E.cells) {
          const cell = Q.cell, M = ffCellM(o, G, cell, tt, dropsByCol[cell.c]); Q.G.setAttribute("transform", cMs(M));
          const going = tt > cell.ts + 0.12;
          for (const s of Q.subs) { s.G.setAttribute("transform", cMs(ffSubM(cell, s, dropsByCol[cell.c].crush[cell.r]))); if (s.cr) s.cr.setAttribute("opacity", going ? 1 : 0); }
        }
        for (const p of E.pops) {
          const tau = tt - p.tp; p.dk.setAttribute("opacity", tau > 0 ? 0.92 : 0);
          if (!p.pane) continue;
          if (tau <= 0 || tau > 1.2) { p.pane.setAttribute("opacity", 0); continue; }
          const D0 = ffDrops(o, G, p.ce.cell.c, p.tp), M0 = cMul(ffCellM(o, G, p.ce.cell, p.tp, D0), ffSubM(p.ce.cell, p.sub, D0.crush[p.ce.cell.r])), c0 = cPt(M0, p.c);
          const x = c0[0] + p.vx * tau, y = c0[1] + p.vy * tau + 0.5 * 1300 * tau * tau, s = 0.85 - p.gr * tau;
          p.pane.setAttribute("transform", `translate(${c1(x)},${c1(y)}) rotate(${c1(p.spin * tau)}) scale(${c3(s)},${c3(s * (0.4 + 0.6 * Math.abs(Math.cos(tau * 6))))})`);
          p.pane.setAttribute("opacity", c3(1 - cSeg(tau, 0.7, 1.2)));
        }
        chunkDraw(E.deb, tt); glassDraw(E.glass, tt);
        for (const Q of E.cells) if (Q.gb) burstDraw(Q.gb, { x0: Q.gd.at[0] - Q.gd.w * 0.35, x1: Q.gd.at[0] + Q.gd.w * 0.35, y: Q.gd.at[1], at: Q.cell.ts + 0.18, h: 70, spread: 40, toward: 30, R: 26, life: 2.4, n: 5 }, tt);
        // the last piece
        if (o.last) {
          const Lr = o.last, M = ffLastM(o, G, tt);
          E.LP.setAttribute("transform", cMs(M));
          E.LG.setAttribute("opacity", on ? 1 : 0);
          const xs2 = []; for (let x = -100; x <= 2020; x += 40) xs2.push([x, Math.min(ffHeapY(o, G, T, x, tt), yOn(G.ground, x)) + (Lr.bury ?? 10)]);
          E.lastClip.setAttribute("d", cPoly([[-100, -600], [2020, -600], ...xs2.slice().reverse()]));
          if (Lr.window) {
            const lit = !T.last || tt < T.last[1] + 0.15 ? 1 : (() => { const u = cSeg(tt, T.last[1] + 0.15, T.glowOut); const fl = Math.sin(tt * 47) > 0.2 || Math.sin(tt * 13.7) > 0.6 ? 1 : 0.25; return u >= 1 ? 0 : (1 - u) * (u > 0.15 ? fl : 1); })();
            E.wLit.setAttribute("opacity", c3(0.32 * lit * (0.96 + 0.04 * Math.sin(tt * 9)))); E.wDark.setAttribute("opacity", c3(0.88 * (1 - lit)));
            const wc = cPt(M, cCen(Lr.window)), wr = Math.max(cBox(Lr.window)[2] - cBox(Lr.window)[0], cBox(Lr.window)[3] - cBox(Lr.window)[1]);
            E.halo.setAttribute("cx", c1(wc[0])); E.halo.setAttribute("cy", c1(wc[1])); E.halo.setAttribute("r", c1(wr * 1.6)); E.halo.setAttribute("opacity", on ? c3(0.9 * lit) : 0);
          }
          if (T.last) { const lb = cBox(Lr.poly); burstDraw(E.lastBurst, { x0: lb[0] - 30, x1: lb[2] + 60, y: yOn(G.ground, (lb[0] + lb[2]) / 2) - 40, at: T.last[1] - 0.08, h: 220, spread: 90, toward: 110, R: 74, life: 3.4, n: 26, ...(Lr.dust || {}) }, tt); }
        }
        // the plume (on top of the front layer, like the wall)
        if (E.plumeG && !E._pTop && E.plumeG.parentNode) { E._pTop = true; E.plumeG.parentNode.appendChild(E.plumeG); }
        if (E.plume) {
          const Pm = o.plume || {}, h = Pm.h ?? 560, tw = Pm.toward ?? 260, R0 = Pm.R ?? 70, clr = (o.at ?? 0) + (Pm.clear ?? ((st ? st.at + st.dur : T.end + 1.5) - (o.at ?? 0))), drift = Pm.drift ?? 60, yg0 = yOn(G.ground, (G.cols[0] + G.cols[G.cols.length - 1]) / 2);
          for (const K of E.plumeK) puffSpan(K, yg0 - h - R0, yg0 + tw + R0);
          E.plumeG.setAttribute("opacity", on ? c3(1 - smooth(cSeg(tt, clr + 0.4, clr + 2.6))) : 0);
          const PL = E.plume, xm = (G.cols[0] + G.cols[G.Cn]) / 2;
          const bornOf = (p) => { if (Pm.at != null) return (o.at ?? 0) + Pm.at + p.dl * 0.9; if (p.x < G.cols[0]) return T.buckle + 0.35 + p.dl * 0.9; const ci = Math.max(0, Math.min(G.Cn - 1, G.cols.findIndex((x, i) => i < G.cols.length - 1 && p.x >= x && p.x < G.cols[i + 1]))); return G.cells[(G.R - 1) * G.Cn + ci].ts + 0.2 + p.dl * 0.9; };
          const state = (p, Rk) => {
            const tau = tt - bornOf(p); if (!on || tau < 0) return null;
            const e = 1 - Math.exp(-tau / 0.9), yg = yOn(G.ground, Math.max(G.cols[0], p.x)), k = 1 - smooth(cSeg(tt, clr + p.dl * 0.8, clr + 1.6 + p.dl * 1.4)), roll = 1 - Math.exp(-tau / 1.6), low = p.x < PL.lastX ? 0.42 : 1;
            const x = p.x + (p.s - 0.5) * 160 * roll * (1 - 0.6 * p.h) + Math.sin(tt * 0.9 + p.ph) * 14 + drift * Math.max(0, tt - clr) * (0.5 + p.s);
            const y = yg - h * low * e * Math.sqrt(p.h) * (0.45 + 0.55 * (1 - p.d)) + tw * roll * p.d * (0.6 + 0.4 * p.s);
            const R = Rk * R0 * (0.75 + 0.55 * p.d) * (0.8 + 0.4 * p.s) * (1.05 - 0.15 * p.h) * (0.3 + 0.7 * e) * (1 + 0.45 * roll) * (0.7 + 0.3 * k) * (1 + 0.05 * Math.sin(tt * 1.6 + p.ph));
            return { x, y, R, tau };
          };
          for (const p of PL.back) { const q = state(p, 1.55); if (!q) { p.e.setAttribute("opacity", 0); continue; } softSet(p.e, q.x + (p.s - 0.5) * 60, q.y - 20, q.R); }
          PL.core.G.setAttribute("opacity", c3(1 - smooth(cSeg(tt, clr, clr + 1.3)))); PL.wisp.G.setAttribute("opacity", c3(1 - smooth(cSeg(tt, clr, clr + 1)))); // thinning: the dense core goes first, the soft layers linger
          for (const p of PL.core) { const q = state(p, 1); if (!q) { puffOff(p); continue; } puffSet(p, q.x, q.y, q.R, Math.min(1, q.tau / 0.12)); }
          for (const p of PL.veil) { const q = state(p, 1.3); if (!q) { p.e.setAttribute("opacity", 0); continue; } softSet(p.e, q.x, q.y + 30, q.R); p.e.setAttribute("opacity", 0.55); }
          for (const p of PL.wisp) { const q = state(p, 0.32); if (!q) { puffOff(p); continue; } const life = 2.2, a2 = q.tau % life, sh = 1 - smooth(cSeg(a2, life * 0.4, life)); puffSet(p, q.x + (p.s - 0.5) * 280 * cSeg(a2, 0, life) + (p.x < xm ? -1 : 1) * 40 * a2, q.y - h * 0.18 * (0.5 + p.h) - 60 * a2, q.R * sh * (1 - 0.3 * p.d), 1); }
        }
      },
      point(E, o, name, t) {
        const G = ffGeo(o);
        if (o.last && typeof name === "string" && name.startsWith("last")) { const M = ffLastM(o, G, t), b = cBox(o.last.poly), q = name.split(":")[1] || "tl"; const loc = q === "window" && o.last.window ? cCen(o.last.window) : { tl: [b[0], b[1]], tr: [b[2], b[1]], bl: [b[0], b[3]], br: [b[2], b[3]], top: [(b[0] + b[2]) / 2, b[1]] }[q] || [b[0], b[1]]; return cPt(M, loc); }
        const m = typeof name === "string" && /^r(\d+)c(\d+)$/.exec(name); if (!m) return null;
        const cell = G.cells[+m[1] * G.Cn + +m[2]]; if (!cell) return null; return cPt(ffCellM(o, G, cell, t, ffDrops(o, G, cell.c, t)), cCen(cell.poly));
      },
    };

    // ================================================================ (3) dust_billow — the kit's round cartoon dust on its own
    // { type: "dust_billow", x0, x1, y (the line it rises off), at, h? (px, 120), spread? (px, 80), toward? (px, 60), R? (px, 46), n? (18),
    //   life? (s, 3), drift? (px/s), grow? (s, 0.32), stagger? (s, 0.18), alpha?, color? ("#a39d93"), hang?: true (it keeps hanging and
    //   drifting until `until`: the puffs are re-born in a loop of `life`), seed?, front? (default over the actors) }
    OBJ.dust_billow = {
      make(g, o, id) { const S = o._stage, key = cIdOf(id), par = o.front === false ? g : (S && S.front) || g, K = puffKit(par, o.color || "#a39d93", key + "k"); return { P: burstMake(el("g", {}, par), o, K, key + (o.seed ?? 0)) }; },
      draw(E, o, t, on) {
        if (!on && !(o.hang && (o.until == null || t < o.until))) { E.P.forEach(puffOff); return; }
        const life = o.life ?? 3;
        burstDraw(E.P, { ...o, life, loop: !!o.hang }, t);
      },
    };
  }
  // ---- H2-E019 engine pass C END (stage)