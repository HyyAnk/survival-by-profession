  // ---- H2-E035 engine pass B (chef set pieces, 2026-11-15) — guide/set-pieces.md "Set pieces (H2-E035 chef)". Everything is OPT-IN:
  // new types (plate_drop, mullions, door_rack, porthole, food_lift, hand_wheel, vent_air) or a new field on an old object (rope `style:
  // "strap"`, plate_fade `flicker`, paper `chalk`, glass_burst `bulge` / `shards`, plate_patch `shake`, prop `clip` / `ring`, hinge `sway`,
  // stage `doors` (demo-only door measurements), cam `sway`). A shot without them is built and drawn exactly as before.
  {
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const P2b = (p) => q1(p[0]) + "," + q1(p[1]);
    const polyB = (P) => "M" + P.map(P2b).join(" L") + " Z";
    let uB = 0; const idB = (p) => `e35b${p}${++uB}`;
    const clipB = (par, d) => { const id = idB("c"); el("path", { d }, el("clipPath", { id }, el("defs", {}, par))); return `url(#${id})`; };
    const bboxB = (P) => { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const circB = (x, y, r) => `M${q1(x - r)},${q1(y)} a${q1(r)},${q1(r)} 0 1,0 ${q1(2 * r)},0 a${q1(r)},${q1(r)} 0 1,0 ${q1(-2 * r)},0 Z `;
    const ellB = (x, y, rx, ry) => `M${q1(x - rx)},${q1(y)} a${q1(rx)},${q1(ry)} 0 1,0 ${q1(2 * rx)},0 a${q1(rx)},${q1(ry)} 0 1,0 ${q1(-2 * rx)},0 Z `;
    const noiseB = (n, s) => { const x = Math.sin(n * 127.1 + (s || 0) * 311.7) * 43758.5453; return x - Math.floor(x); };
    const kvB = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    const ptB = (S, v, t) => { if (Array.isArray(v)) return v; if (v && v.actor && S.actors[v.actor] && S.actors[v.actor].handPx) return S.actors[v.actor].handPx[v.hand ?? 1]; if (v && v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t); return null; };
    // 2-D affine matrices [a, b, c, d, e, f] (SVG order: x' = a x + c y + e, y' = b x + d y + f)
    const MI = [1, 0, 0, 1, 0, 0];
    const Mmul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
    const MT = (x, y) => [1, 0, 0, 1, x, y];
    const MR = (deg, cx, cy) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return Mmul(MT(cx, cy), Mmul([c, s, -s, c, 0, 0], MT(-cx, -cy))); };
    const MS = (sx, sy, cx, cy) => Mmul(MT(cx, cy), Mmul([sx, 0, 0, sy, 0, 0], MT(-cx, -cy)));
    const Mpt = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
    const Mstr = (M) => `matrix(${M.map((v, i) => (i < 4 ? q3(v) : q1(v))).join(",")})`;
    // soft dust puffs (own copy of the E033 kit's cloud: a radial-gradient core, puffs rising off a line and rolling toward the camera)
    function dustMakeB(par, n, col) {
      const id = idB("dg"), gr = el("radialGradient", { id, cx: "50%", cy: "42%", r: "55%" }, el("defs", {}, par)), c = col || "#bdb2a0";
      el("stop", { offset: 0, "stop-color": shadeHex(c, 1.06), "stop-opacity": 0.95 }, gr); el("stop", { offset: 0.55, "stop-color": c, "stop-opacity": 0.8 }, gr); el("stop", { offset: 0.8, "stop-color": shadeHex(c, 0.88), "stop-opacity": 0.45 }, gr); el("stop", { offset: 1, "stop-color": shadeHex(c, 0.85), "stop-opacity": 0 }, gr);
      return Array.from({ length: n }, () => el("circle", { fill: `url(#${id})`, opacity: 0 }, par));
    }
    function dustDrawB(P, D, t) {
      const r = rng(hash("e35bd" + (D.seed ?? 0))), a = D.at ?? 0, rise = D.rise ?? 0.9, h = D.h ?? 160, hang = D.hang ?? 3.5, tw = D.toward ?? 0, sd = D.side ?? 0, gr = D.grow ?? 1.6, al = D.alpha ?? 0.9;
      P.forEach((e) => {
        const u0 = r(), u1 = r(), u2 = r(), tau = t - a - u2 * 0.45;
        if (tau < 0) { e.setAttribute("opacity", 0); return; }
        const up = smooth(clamp(tau / rise, 0, 1)), roll = 1 - Math.exp(-tau / 1.4), xb = lerp(D.x0, D.x1, u0), x = xb + (u0 - 0.5) * 2 * sd * roll, y = D.y - h * up * (0.25 + 0.75 * u1) + tw * roll * (0.6 + 0.4 * u1);
        const R = (14 + 40 * u1) * (0.5 + 0.5 * up) * (1 + (gr - 1) * roll) * (D.k ?? 1), fade = clamp(1 - (tau - rise) / hang, 0, 1);
        e.setAttribute("cx", q1(x)); e.setAttribute("cy", q1(y)); e.setAttribute("r", q1(R)); e.setAttribute("opacity", q3(al * Math.min(1, tau / 0.12) * fade * (0.55 + 0.45 * u1)));
      });
    }
    const plateImgB = (S, par, plate) => plateImage(S, par, {}, plate);

    // ================================================================ (1) PLATE_DROP — a painted thing cut out of the plate falls
    // { type: "plate_drop", id?, poly: [[x, y], …] (the hanging thing, measured on the plate) | pieces: [{ poly, delay?, dur?, dy?, dx?, rot?,
    //   scale?, pivot?, bounce?, topple? }] (several cut pieces: the screen + the speaker stacks), at (it lets go), dur? (0.75 s free fall),
    //   dy? (px it drops; or floor?: y = where its bottom edge stops), dx?, rot? (deg at the floor, + = clockwise), scale? (end scale; < 1 =
    //   it falls AWAY from the camera, seen from above), pivot? ([x, y] of rot / scale; default the bottom middle), release?: { side: "left" |
    //   "right" (the side that lets go first), t? (0.18 s it hangs from the other corner), deg? (7) }, hang?: { deg? (0.6), period? (3) }
    //   (a slow sway before `at`; + pivot?: [x, y] (default the top middle), phase?), hole?: "always" (the gap behind is
    //   filled from the start: a painted thing that only SWINGS — `hang` with no `at` (default 1e9): a hatch lid rocking in the swell), bounce? (px, 10), topple?: { dur? (0.45), k? (0.24: how flat the fallen slab looks) } (after the floor it
    //   slaps over toward the camera: its back, dark, ends up facing us), reveal_plate?: "<twin painted after>" (fills where it hung, from
    //   `at`; build / preview ship it), reveal?: poly (default the pieces' outlines), patch?: [dx, dy] (no twin: the plate copied from that
    //   offset fills the gap; with reveal_plate too, the gap takes the patch and the twin comes only with the settle — a view from
    //   above where the wreck lies inside the outline it hung in), back? (colour when neither), settle?: { at?, dur? } | false (the whole picture crossfades to reveal_plate:
    //   default 0.9 s after the last impact, 1.4 s), cover?: poly (from the settle on, the twin's wreck inside this outline is drawn IN
    //   FRONT of the crowd: the bodies killed under it are hidden), dust?: false | { dust keys } (a big wave along the floor at the last
    //   impact), debris? (n, 30), shake? (px, 14 — added to fx.shake at the last impact; false = none), shadow?: true (a dark pool on the
    //   floor line grows under it), front: true (over the crowd: side views) | layer: "actors" + z (sorted: seen from above, behind a truss
    //   occluder / the hero), seed? }. Points (rope `to: { obj, pt }`): "tl" "tr" "bl" "br" "top" "centre" | [x, y] (a plate point on the
    //   piece) | "p1:tl" (piece 1). OBJ.plate_drop.impact(o) = the last impact time (for the crowd `kill` wave).
    const dropPieces = (o) => (o.pieces || [{ poly: o.poly || [[0, 0], [10, 0], [10, 10], [0, 10]] }]).map((p, i) => ({ ...p, i }));
    function dropTimes(o, p) {
      const a = (o.at ?? (o.hang || o.lean != null || (o.pieces || []).some((q) => q.lean != null) ? 1e9 : 0)) + (p.delay ?? 0), L = o.release ? o.release.t ?? 0.18 : 0, d = p.dur ?? o.dur ?? 0.75, T = p.topple ?? o.topple, td = T ? T.dur ?? 0.45 : 0, hit = a + L + d;
      return { a, L, d, f0: a + L, hit, t0: hit + 0.08, td, end: T ? hit + 0.08 + td : hit, T };
    }
    function dropMatrix(o, p, t) {
      const bb = bboxB(p.poly), cx = (bb[0] + bb[2]) / 2, top = bb[1], bot = bb[3], tm = dropTimes(o, p);
      const lk = p.lean ?? o.lean, lp = p.leanPivot || o.leanPivot || [cx, bot], LN = lk != null ? MR(kvB(lk, Math.min(t, tm.a), 0), lp[0], lp[1]) : null; // H2-E036 pass B (opt-in): `lean` keys tilt it before the release; the fall goes on from there
      if (t < tm.a) { const Mh = o.hang ? MR(Math.sin((t * 2 * Math.PI) / (o.hang.period ?? 3) + (o.hang.phase ?? 0)) * (o.hang.deg ?? 0.6), (o.hang.pivot || [cx, top])[0], (o.hang.pivot || [cx, top])[1]) : MI; return { M: LN ? Mmul(Mh, LN) : Mh, dark: 0 }; }
      let lr = 0, M = MI;
      if (o.release) { const left = (o.release.side || "left") === "left", deg = o.release.deg ?? 7; lr = (left ? -1 : 1) * deg * EASE.in(clamp((t - tm.a) / Math.max(0.01, tm.L), 0, 1)); M = MR(lr, left ? bb[2] : bb[0], top); }
      const dy = p.dy ?? o.dy ?? (o.floor != null ? o.floor - bot : 300), dx = p.dx ?? o.dx ?? 0, r1 = p.rot ?? o.rot ?? lr, sc1 = p.scale ?? o.scale ?? 1, piv = p.pivot || o.pivot || [cx, bot];
      const u = clamp((t - tm.f0) / tm.d, 0, 1), g = u * u;
      let yy = dy * g; const xx = dx * g;
      const B = p.bounce ?? o.bounce ?? 10;
      if (t > tm.hit) { const b = t - tm.hit; yy -= B * Math.abs(Math.sin((b * Math.PI) / 0.16)) * Math.exp(-b * 7); }
      let dark = 0, F = MI;
      if (tm.T && t > tm.t0) {
        const ph = EASE.in(clamp((t - tm.t0) / tm.td, 0, 1)) * Math.PI / 2, k = tm.T.k ?? 0.24, sy = Math.cos(ph) - k * Math.sin(ph);
        F = MS(1 + 0.05 * (ph / (Math.PI / 2)), Math.abs(sy) < 0.004 ? 0.004 : sy, cx, bot); dark = clamp(-sy / k, 0, 1) * 0.78;
        if (t > tm.end) { const b = t - tm.end; yy -= B * 0.4 * Math.abs(Math.sin((b * Math.PI) / 0.12)) * Math.exp(-b * 9); }
      }
      M = Mmul(MT(xx, yy), Mmul(MR((r1 - lr) * g, piv[0], piv[1]), Mmul(MS(lerp(1, sc1, g), lerp(1, sc1, g), piv[0], piv[1]), Mmul(M, F))));
      if (LN) M = Mmul(M, LN);
      return { M, dark };
    }
    const dropImpact = (o) => Math.max(...dropPieces(o).map((p) => dropTimes(o, p).end));
    function padPoly(P, pad) { const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]); return P.map((p) => { const dx = p[0] - c[0], dy = p[1] - c[1], L = Math.hypot(dx, dy) || 1; return [p[0] + (dx / L) * pad, p[1] + (dy / L) * pad]; }); }
    function makeDrop(g, o) {
      const S = o._stage, E = { pcs: [], G: el("g", {}, g) }, pcs = dropPieces(o);
      const B = (S && S.back) || g;
      // behind: the gap where it hung (the twin / an offset copy / a dark colour), from `at`
      E.hole = el("g", { opacity: 0 }, B);
      const rev = o.reveal ? [o.reveal] : pcs.map((p) => padPoly(p.poly, o.pad ?? 3));
      const hd = rev.map(polyB).join(" ");
      if (o.reveal_plate && !o.patch && S) { const C = el("g", { "clip-path": clipB(E.hole, hd) }, E.hole); plateImgB(S, C, o.reveal_plate); }
      else if (o.patch && S) { const C = el("g", { "clip-path": clipB(E.hole, hd) }, E.hole), T = el("g", { transform: `translate(${q1(-o.patch[0])},${q1(-o.patch[1])})` }, C); plateImage(S, T, {}); }
      else el("path", { d: hd, fill: o.back || "#0d1015" }, E.hole);
      // the whole picture crossfades to the twin as the dust settles
      if (o.reveal_plate && o.settle !== false && S) { E.set = el("g", { opacity: 0 }, B); plateImgB(S, E.set, o.reveal_plate); }
      // the pieces: the plate cut by each outline, moved by its matrix
      for (const p of pcs) {
        const G = el("g", {}, E.G), C = el("g", { "clip-path": clipB(G, polyB(p.poly)) }, G);
        if (S) plateImage(S, C, {});
        const dk = el("path", { d: polyB(p.poly), fill: "#07090b", opacity: 0 }, G);
        E.pcs.push({ p, G, dk });
      }
      const FR = (o.front && S && S.front) || g; // debris / dust / cover: over everything for a front drop, else sorted with the piece
      if (o.cover && o.reveal_plate && S) { E.cov = el("g", { opacity: 0, "clip-path": clipB(FR, polyB(o.cover)) }, FR); plateImgB(S, E.cov, o.reveal_plate); }
      if (o.shadow && o.floor != null) E.sh = el("ellipse", { fill: "#000", opacity: 0 }, B);
      // debris + dust at the last impact (front: they fly over the crowd)
      const DG = el("g", {}, FR), r = rng(hash("e35bdeb" + (o.seed ?? 0)));
      E.deb = Array.from({ length: o.debris ?? 30 }, () => ({ e: el("path", { d: "M0,0", fill: r() < 0.5 ? "#15181b" : "#3a4046", stroke: INK, "stroke-width": 1.2, opacity: 0 }, DG), u: r(), v: r(), w: r(), q: r() }));
      if (o.dust !== false) { E.D1 = dustMakeB(DG, 34, (o.dust && o.dust.color) || "#a39d93"); E.D2 = dustMakeB(DG, 18, (o.dust && o.dust.color) || "#a39d93"); }
      // the shake at the impact (a collapse: allowed)
      if (o.shake !== false && S && S.shot && S.shot.stage) { const st = S.shot.stage, ti = dropImpact(o); st.fx = { ...(st.fx || {}) }; st.fx.shake = (st.fx.shake || []).concat([[ti, 0.9, o.shake ?? 14], [ti + 0.9, 1.2, (o.shake ?? 14) * 0.25]]); }
      return E;
    }
    function drawDrop(E, o, t, on0, S) {
      const on = o.until == null || t < o.until; void on0; // drawn before `at` too (it hangs there; ropes hang from its points): `at` = the release
      const a0 = Math.min(...dropPieces(o).map((p) => dropTimes(o, p).a)), ti = dropImpact(o);
      const st = o.settle === false ? null : { at: (o.settle && o.settle.at) ?? ti + 0.9, dur: (o.settle && o.settle.dur) ?? 1.4 }, su = st ? smooth(clamp((t - st.at) / st.dur, 0, 1)) : 0;
      E.hole.setAttribute("opacity", on && (t >= a0 || o.hole === "always") ? 1 : 0);
      if (E.set) E.set.setAttribute("opacity", on ? q3(su) : 0);
      if (E.cov) E.cov.setAttribute("opacity", on ? q3(su) : 0);
      E.G.setAttribute("opacity", on ? q3(1 - (E.set ? su : 0)) : 0);
      let lowY = -1e9, x0 = 1e9, x1 = -1e9;
      for (const P of E.pcs) {
        const { M, dark } = dropMatrix(o, P.p, t);
        P.G.setAttribute("transform", Mstr(M)); P.dk.setAttribute("opacity", q3(dark));
        for (const q of P.p.poly) { const m = Mpt(M, q); lowY = Math.max(lowY, m[1]); x0 = Math.min(x0, m[0]); x1 = Math.max(x1, m[0]); }
      }
      if (E.sh) { const bb = bboxB(E.pcs[0].p.poly), u = clamp((t - a0) / Math.max(0.1, ti - a0), 0, 1); E.sh.setAttribute("cx", q1((x0 + x1) / 2)); E.sh.setAttribute("cy", q1(o.floor)); E.sh.setAttribute("rx", q1((bb[2] - bb[0]) * (0.35 + 0.25 * u))); E.sh.setAttribute("ry", q1(18 + 30 * u)); E.sh.setAttribute("opacity", on && t >= a0 && t < ti + 0.2 ? q3(0.18 + 0.4 * u * u) : 0); }
      const fy = o.floor ?? lowY, sc = S ? scaleAt(S.plate, Math.min(1079, fy), (x0 + x1) / 2) : 1;
      E.deb.forEach((d) => {
        const tau = t - ti - d.q * 0.12; if (!on || tau < 0 || tau > 4) { d.e.setAttribute("opacity", 0); return; }
        const G = 2400, vx = (d.u - 0.5) * 900 * (0.4 + d.w), vy = -260 - 520 * d.v, x0d = lerp(x0, x1, d.u), land = fy + (d.w - 0.3) * 60;
        const tl = (-vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, land - fy))) / G; let x, y;
        if (tau < tl) { x = x0d + vx * tau; y = fy + vy * tau + 0.5 * G * tau * tau; } else { x = x0d + vx * tl + vx * 0.08 * (1 - Math.exp(-(tau - tl) * 5)); y = land; }
        const w = (6 + 16 * d.w) * Math.max(0.5, sc), h = w * (0.4 + 0.5 * d.v), rt = 500 * Math.min(tau, tl) * (d.w - 0.5);
        d.e.setAttribute("d", `M${q1(-w / 2)},${q1(-h / 2)} L${q1(w / 2)},${q1(-h / 3)} L${q1(w / 3)},${q1(h / 2)} L${q1(-w / 2)},${q1(h / 3)} Z`);
        d.e.setAttribute("transform", `translate(${q1(x)},${q1(y)}) rotate(${q1(rt)})`); d.e.setAttribute("opacity", q3(1 - clamp((tau - 3.2) / 0.8, 0, 1)));
      });
      if (E.D1) { const D = o.dust || {}, w = x1 - x0; const kd = (D.size ?? 1) * Math.max(0.5, Math.min(1.4, sc)); dustDrawB(E.D1, { x0: x0 - w * 0.05, x1: x1 + w * 0.05, y: fy, at: ti - 0.02, h: Math.max(60, w * 0.12), rise: 0.6, toward: 120, side: w * 0.12, grow: 1.7, hang: 2.6, alpha: 0.72, k: 0.95 * kd, seed: (o.seed ?? 0) + 1, ...D }, on ? t : -99); dustDrawB(E.D2, { x0: x0, x1: x1, y: fy, at: ti + 0.12, h: 40, rise: 0.8, toward: 280, side: w * 0.25, grow: 2, hang: 2.2, alpha: 0.5, k: 0.8 * kd, seed: (o.seed ?? 0) + 2, ...(D.wave || {}) }, on ? t : -99); }
    }
    OBJ.plate_drop = { make: (g, o) => makeDrop(g, o), draw: (E, o, t, on, S) => drawDrop(E, o, t, on, S || o._stage),
      impact: (o) => dropImpact(o),
      point(E, o, name, t) {
        const pcs = dropPieces(o); let nm = name, i = 0; const m = typeof name === "string" && /^p(\d+):(.+)$/.exec(name); if (m) { i = +m[1]; nm = m[2]; }
        const p = pcs[Math.min(i, pcs.length - 1)], bb = bboxB(p.poly), cx = (bb[0] + bb[2]) / 2;
        const loc = Array.isArray(nm) ? nm : { tl: [bb[0], bb[1]], tr: [bb[2], bb[1]], bl: [bb[0], bb[3]], br: [bb[2], bb[3]], top: [cx, bb[1]], bottom: [cx, bb[3]], centre: [cx, (bb[1] + bb[3]) / 2] }[nm] || [cx, bb[1]];
        return Mpt(dropMatrix(o, p, t).M, loc);
      } };

    // ================================================================ (1b) rope `style: "strap"` — an orange ratchet strap that frays and snaps
    // rope { style: "strap", from, to ([x, y] | { actor, hand } | { obj, pt }), w? (7), color? ("#e8742a"), sag? (default slight), ratchet?:
    //   u (0..1 along it, 0.25; false = none: the steel ratchet buckle), cut? (u of the fray / snap, 0.6), fray?: 0..1 | [[t, v]] (the band
    //   thins at the cut, loose fibres stick out), snap?: t (it parts at the cut: the upper end whips back up toward `from`, the lower end
    //   swings down from `to` — and follows `to` when that is a falling plate_drop point), whip?: [x, y] | { actor, hand } (the upper end
    //   lashes across that point first, 0.1 s: the hero's palm), lowerFor? (s the lower end stays after the snap, 0.9: it goes down with the
    //   load; a long value keeps it swinging from a fixed `to`) }
    function strapGeo(A, B, sag) { const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag]; return (u) => [(1 - u) * (1 - u) * A[0] + 2 * (1 - u) * u * mid[0] + u * u * B[0], (1 - u) * (1 - u) * A[1] + 2 * (1 - u) * u * mid[1] + u * u * B[1]]; }
    function makeStrap(g, o) {
      const G = el("g", { opacity: 0 }, g), col = o.color || "#e8742a", w = o.w || 7;
      const mk = () => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": w + 2.6, "stroke-linecap": "butt", "stroke-linejoin": "round" }, G), band: el("path", { fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "butt", "stroke-linejoin": "round" }, G), hi: el("path", { fill: "none", stroke: shadeHex(col, 1.32), "stroke-width": Math.max(1, w * 0.18), opacity: 0.8 }, G) });
      const E = { G, w, col, up: mk(), lo: mk(), thin: el("path", { fill: "none", stroke: col, "stroke-width": w * 0.4 }, G), fib: el("path", { fill: "none", stroke: shadeHex(col, 1.12), "stroke-width": 1.1, "stroke-linecap": "round" }, G) };
      if (o.ratchet !== false) { E.rat = el("g", {}, G); el("path", { d: "M-9,-6 L9,-6 L9,6 L-9,6 Z", fill: "#8d969d", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.rat); el("path", { d: "M-6,-6 L-2,-13 L8,-13 L9,-6", fill: "#6c747b", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.rat); el("path", { d: "M-7,0 L7,0", stroke: "#c7ced3", "stroke-width": 1.4 }, E.rat); }
      return E;
    }
    function drawStrap(E, o, t, on, S) {
      if (!on) { E.G.setAttribute("opacity", 0); return; }
      const A = ptB(S, o.from, t) || [0, 0], B = ptB(S, o.to, t) || A, L = Math.hypot(B[0] - A[0], B[1] - A[1]), sag = o.sag ?? L * 0.03, f = strapGeo(A, B, sag), cu = o.cut ?? 0.6, fr = clamp(kvB(o.fray, t, 0), 0, 1), w = E.w;
      const line = (u0, u1, n = 14) => { let d = ""; for (let i = 0; i <= n; i++) { const p = f(lerp(u0, u1, i / n)); d += (i ? " L" : "M") + P2b(p); } return d; };
      const setP = (P, d) => { P.ink.setAttribute("d", d); P.band.setAttribute("d", d); P.hi.setAttribute("d", d); };
      const z = 0.025 + 0.02 * fr; // half-length of the fray zone (u)
      const snapT = o.snap, snapped = snapT != null && t >= snapT;
      if (!snapped) {
        setP(E.up, line(0, cu - (fr > 0 ? z : 0))); setP(E.lo, line(cu + (fr > 0 ? z : 0), 1));
        for (const k of ["ink", "band", "hi"]) E.lo[k].setAttribute("opacity", 1);
        if (fr > 0) {
          E.thin.setAttribute("d", line(cu - z, cu + z, 4)); E.thin.setAttribute("stroke-width", q2(w * (1 - 0.8 * fr))); E.thin.setAttribute("opacity", 1);
          const r = rng(hash("e35bf" + (o.seed ?? 0))); let d = ""; const n = Math.round(4 + 8 * fr);
          for (let i = 0; i < n; i++) { const u = cu + (r() - 0.5) * 2 * z, p = f(u), q = f(Math.min(1, u + 0.01)), tx = q[0] - p[0], ty = q[1] - p[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, s = r() < 0.5 ? -1 : 1, len = (w * 0.5 + 3 + r() * 7) * (0.4 + fr); d += `M${P2b([p[0] + nx * s * w * 0.2, p[1] + ny * s * w * 0.2])} L${P2b([p[0] + nx * s * len + tx / tl * (r() - 0.5) * 6, p[1] + ny * s * len + ty / tl * (r() - 0.5) * 6])} `; }
          E.fib.setAttribute("d", d); E.fib.setAttribute("opacity", 1);
        } else { E.thin.setAttribute("opacity", 0); E.fib.setAttribute("opacity", 0); }
      } else {
        E.thin.setAttribute("opacity", 0);
        const tau = t - snapT, C0 = f(cu), W = o.whip ? ptB(S, o.whip, t) : null, Lu = Math.hypot(C0[0] - A[0], C0[1] - A[1]);
        // upper end: (whip) → recoil up toward the anchor, curling and swinging, settling as a short hanging tail
        let C, curl;
        if (W && tau < 0.1) { const k = EASE.out(tau / 0.1); C = [lerp(C0[0], W[0], k), lerp(C0[1], W[1], k)]; curl = 0.25 * k; }
        else {
          const b = Math.max(0, tau - (W ? 0.1 : 0)), S0 = W || C0, len = Lu * (0.32 + 0.68 * Math.exp(-b * 7)) , a0 = Math.atan2(S0[1] - A[1], S0[0] - A[0]), aH = Math.PI / 2;
          const ang = aH + (a0 - aH) * Math.exp(-b * 2.2) * Math.cos(b * 9);
          C = [A[0] + Math.cos(ang) * len, A[1] + Math.sin(ang) * len]; curl = 0.35 * Math.exp(-b * 3) * Math.sin(b * 14);
        }
        const mx = (A[0] + C[0]) / 2, my = (A[1] + C[1]) / 2, nx = -(C[1] - A[1]), ny = C[0] - A[0];
        setP(E.up, `M${P2b(A)} Q${P2b([mx + nx * curl, my + ny * curl])} ${P2b(C)}`);
        // lower end: hangs from `to` and swings down (pendulum, damped)
        const Ll = Math.hypot(B[0] - C0[0], B[1] - C0[1]), b0 = Math.atan2(C0[1] - B[1], C0[0] - B[0]), bH = Math.PI / 2, angL = bH + (b0 - bH) * Math.exp(-tau * 2.6) * Math.cos(tau * 6.5);
        const D = [B[0] + Math.cos(angL) * Ll, B[1] + Math.sin(angL) * Ll];
        setP(E.lo, `M${P2b(D)} Q${P2b([(D[0] + B[0]) / 2 + 6 * Math.sin(tau * 7), (D[1] + B[1]) / 2])} ${P2b(B)}`);
        const lf = o.lowerFor ?? 0.9, la = q3(clamp(1 - (tau - lf) / 0.25, 0, 1)); for (const k of ["ink", "band", "hi"]) E.lo[k].setAttribute("opacity", la); // the lower end goes down with the load (under the wreck / out of frame)
        const r = rng(hash("e35bf" + (o.seed ?? 0))); let d = ""; for (const P of [C, D]) for (let i = 0; i < 6; i++) d += `M${P2b(P)} l${q1((r() - 0.5) * 14)},${q1((r() - 0.2) * 12)} `; E.fib.setAttribute("d", d); E.fib.setAttribute("opacity", 1);
      }
      if (E.rat) { const u = o.ratchet ?? 0.25, p = f(u), q = f(Math.min(1, u + 0.02)), ang = Math.atan2(q[1] - p[1], q[0] - p[0]) / D2R, vis = !snapped || u < cu; let P = p; if (snapped && u < cu) { const tau = t - snapT, k = Math.exp(-tau * 7); P = [lerp(A[0], p[0], 0.32 + 0.68 * k), lerp(A[1], p[1], 0.32 + 0.68 * k)]; } E.rat.setAttribute("transform", `translate(${P2b(P)}) rotate(${q1(ang - 90)}) scale(${q2(w / 7)})`); E.rat.setAttribute("opacity", vis ? 1 : 0); }
      E.G.setAttribute("opacity", 1);
    }
    if (OBJ.rope) { const r0 = OBJ.rope; OBJ.rope = { ...r0, make: (g, o, id) => (o.style === "strap" ? { _strap: makeStrap(g, o) } : r0.make(g, o, id)), draw: (E, o, t, on, S) => (E && E._strap ? drawStrap(E._strap, o, t, on, S || o._stage) : r0.draw(E, o, t, on, S)) }; }

    // ================================================================ (2) MULLIONS — window mullions + warm reflections sliding past (a turning floor)
    // { type: "mullions", region?: [[x, y], …] (only inside: a hall's glass wall; default the whole frame), gap? (px between mullions, 260),
    //   w? (px, 26), color? ("#161c22"), edge? ("#55636e": the lit side), speed? (px/s; + = they slide right, −70), bars?: true (false = the
    //   reflections only), refl?: true | false | { n? (5 per gap), color? ("#ffcf8a"), alpha? (0.13) }, stop?: { at, dur? (2.6), shudder?
    //   (px, 7) } (eases to a dead stop with a shudder), start?: { at, dur? (2) } (eases up from standing still), tilt? (deg), alpha?, y0? /
    //   y1? (the bars' span, default the frame / region) } — behind the actors. Pair the slide with a slow camera pan the OTHER way.
    function mulOff(o, t) {
      const v = o.speed ?? -70, S0 = o.start, St = o.stop, pts = [];
      if (S0) pts.push([S0.at ?? 0, 0], [(S0.at ?? 0) + (S0.dur ?? 2), 1]);
      if (St) pts.push([St.at ?? 0, 1], [(St.at ?? 0) + (St.dur ?? 2.6), 0]);
      let x = v * t, y = 0;
      if (pts.length) {
        pts.sort((p, q) => p[0] - q[0]);
        const kAt = (q) => { if (q <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (q <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (q - pts[i - 1][0]) / Math.max(1e-6, pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
        const xs = [0, ...pts.map((p) => p[0]).filter((q) => q > 0 && q < t), Math.max(0, t)]; x = 0;
        for (let i = 1; i < xs.length; i++) x += v * (xs[i] - xs[i - 1]) * (kAt(xs[i - 1]) + kAt(xs[i])) / 2;
      }
      if (St && t > (St.at ?? 0) + (St.dur ?? 2.6) * 0.7) { const b = t - ((St.at ?? 0) + (St.dur ?? 2.6) * 0.7), A = St.shudder ?? 7; x += A * Math.exp(-b * 3.2) * Math.sin(b * 2 * Math.PI * 6.5); y = A * 0.35 * Math.exp(-b * 3.2) * Math.sin(b * 2 * Math.PI * 9.1); }
      return [x, y];
    }
    function makeMullions(g, o) {
      const E = { G: el("g", {}, g) }; const R = o.region ? el("g", { "clip-path": clipB(E.G, polyB(o.region)) }, E.G) : E.G;
      const bb = o.region ? bboxB(o.region) : [0, 0, 1920, 1080]; E.bb = bb;
      E.gap = o.gap ?? 260; E.n = Math.ceil((bb[2] - bb[0]) / E.gap) + 3;
      const rf = o.refl === false ? null : o.refl === true || o.refl == null ? {} : o.refl;
      if (rf) { const gid = idB("rg"), gr = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: 1, y2: 0 }, el("defs", {}, R)), c = rf.color || "#ffcf8a"; el("stop", { offset: 0, "stop-color": c, "stop-opacity": 0 }, gr); el("stop", { offset: 0.5, "stop-color": c, "stop-opacity": 1 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, gr);
        const r = rng(hash("e35bm" + (o.seed ?? 0))), k = rf.n ?? 2; E.rf = Array.from({ length: E.n * k }, (_, i) => ({ e: el("path", { d: "M0,0", fill: `url(#${gid})`, opacity: 0 }, R), u: (Math.floor(i / k) + r()) , w: 18 + r() * 60, a: (rf.alpha ?? 0.13) * (0.5 + r()), sk: 30 + r() * 80, y0: r() * 0.3, y1: 0.7 + r() * 0.3 })); }
      if (o.bars !== false) { E.bars = Array.from({ length: E.n }, () => ({ b: el("path", { d: "M0,0", fill: o.color || "#161c22", stroke: INK, "stroke-width": 1.4 }, R), h: el("path", { d: "M0,0", fill: "none", stroke: o.edge || "#55636e", "stroke-width": 2 }, R) })); }
      E.tilt = Math.tan((o.tilt || 0) * D2R);
      return E;
    }
    function drawMullions(E, o, t, on) {
      E.G.setAttribute("opacity", on ? o.alpha ?? 1 : 0); if (!on) return;
      const [ox, oy] = mulOff(o, t), bb = E.bb, y0 = o.y0 ?? bb[1] - 20, y1 = o.y1 ?? bb[3] + 20, gp = E.gap, w = o.w ?? 26, span = E.n * gp, H = y1 - y0, tl = E.tilt * H;
      const wrap = (x) => bb[0] - gp + ((((x - (bb[0] - gp)) % span) + span) % span);
      if (E.bars) E.bars.forEach((B, i) => { const x = wrap(bb[0] + i * gp + ox); B.b.setAttribute("d", polyB([[x - w / 2 + tl, y0 + oy], [x + w / 2 + tl, y0 + oy], [x + w / 2, y1 + oy], [x - w / 2, y1 + oy]])); B.h.setAttribute("d", `M${P2b([x + w / 2 - 2 + tl, y0 + oy])} L${P2b([x + w / 2 - 2, y1 + oy])}`); });
      if (E.rf) E.rf.forEach((R) => { const x = wrap(bb[0] + R.u * gp + ox * 0.85), ya = y0 + H * R.y0 + oy, yb = y0 + H * R.y1 + oy; R.e.setAttribute("d", polyB([[x, ya], [x + R.w, ya], [x + R.w - R.sk, yb], [x - R.sk, yb]])); R.e.setAttribute("opacity", q3(R.a)); });
    }
    OBJ.mullions = { make: (g, o) => makeMullions(g, o), draw: (E, o, t, on) => drawMullions(E, o, t, on) };

    // ---- (2b) plate_fade `flicker: [[t0, t1], …]` (+ `flickerRate`? 9 Hz, `seed`?): inside each window the faded picture stutters on and off
    //   (lights failing / coming back); outside the windows the fade runs as written.
    if (OBJ.plate_fade) { const f0 = OBJ.plate_fade; OBJ.plate_fade = { ...f0, draw: (E, o, t, on, S) => { f0.draw(E, o, t, on, S); if (!o.flicker || !on || !E || !E.img) return; const w = o.flicker.find(([a, b]) => t >= a && t < b); if (!w) return; const n = Math.floor((t - w[0]) * (o.flickerRate ?? 9)), lit = noiseB(n, o.seed ?? 3) > 0.45; if (lit && E.st) { E.st[0].setAttribute("stop-color", "#fff"); E.st[1].setAttribute("offset", 1); E.st[2].setAttribute("offset", 1); } E.img.setAttribute("opacity", lit ? 1 : 0); (E.fg || []).forEach((im) => im.setAttribute("opacity", lit ? 1 : 0)); } }; }

    // ================================================================ (3) DOOR_RACK — a tall wheeled steel shelf rack (the plate's wall rack, pulled across doors)
    // { type: "door_rack", x, y (the floor under the middle of its FRONT: the castors), w (px, front posts outside), h (px, castor top →
    //   top shelf), shelves? (4), depth? (0.16 of w: the back posts seen offset right), depthY? (0.25: and up by that share of it), color?
    //   ("#a3adb4"), lay?: "upright" | "side" (on its side: a long low bar), moves?: [{ at, dur, to: [x, y], ease? }] (pulled off the wall and
    //   rolled across: it rocks on its castors while it rolls), bend?: 0..1 | [[t, v]] (the middle bows toward the camera; > 0.6 the shelves
    //   crease), skid?: [[t, px]] (slides toward the camera, down-screen, eased: "a hand's width" ≈ 20 px), dx?: [[t, px]] (sideways), shake?:
    //   [[t, dur, amp]] (a door hit: it rattles), z? (default its floor y) } — sorted with the actors at its castors. Matches the kitchen_doors
    //   wall rack (solid steel shelves with a front lip, round posts, four castors): plates kitchen_doors_norack_* have it removed.
    const rackAt = (o, t) => { let x = o.x, y = o.y, mv = 0; for (const m of o.moves || []) { if (t < m.at) break; const u = EASE[m.ease || "inOut"](clamp((t - m.at) / Math.max(0.01, m.dur ?? 1.5), 0, 1)); if (u < 1 && u > 0) mv = Math.sin(u * Math.PI); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; } return [x, y, mv]; };
    function makeRack(g, o) {
      const G = el("g", {}, g), col = o.color || "#a3adb4", E = { G, col };
      const P = (fill, sw, ex) => el("path", { d: "M0,0", fill: fill || "none", stroke: fill === null ? "none" : INK, "stroke-width": sw, "stroke-linejoin": "round", "stroke-linecap": "round", ...(ex || {}) }, G);
      E.bpost = P(shadeHex(col, 0.72), 2); E.top = P(shadeHex(col, 1.12), 1.8); E.lip = P(col, 2.4); E.lipHi = el("path", { d: "M0,0", fill: "none", stroke: shadeHex(col, 1.3), "stroke-width": 1.4 }, G);
      E.crease = el("path", { d: "M0,0", fill: "none", stroke: shadeHex(col, 1.4), "stroke-width": 1.6, "stroke-linecap": "round" }, G);
      E.post = P(col, 2.4); E.postHi = el("path", { d: "M0,0", fill: "none", stroke: shadeHex(col, 1.3), "stroke-width": 1.6 }, G);
      E.wh = P("#2a2e32", 1.6); E.hub = el("path", { d: "M0,0", fill: "#8a9298" }, G);
      return E;
    }
    function drawRack(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); o._z = o.z ?? rackAt(o, t)[1]; if (!on) return;
      const side = o.lay === "side", W = side ? o.h : o.w, Hh = side ? o.w : o.h, n = o.shelves ?? 4, dd = (o.depth ?? 0.16) * o.w, dy = -dd * (o.depthY ?? 0.25), bend = clamp(kvB(o.bend, t, 0), 0, 1);
      let jx = 0, jy = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; jx += Math.sin((t - a) * 63) * (amp ?? 3) * k; jy += Math.cos((t - a) * 47) * (amp ?? 3) * 0.35 * k; }
      const [mx0, my0, mv] = rackAt(o, t), rock = mv * Math.sin(t * 9) * 1.6;
      const sk = kvB(o.skid, t, 0), sx = kvB(o.dx, t, 0), x = mx0 + sx + jx, yb = my0 + sk + jy, s = 1 + sk / 900, wr = 0.03 * Hh * s, x0 = x - (W / 2) * s, x1 = x + (W / 2) * s, top = yb - wr * 2.2 - Hh * s, bot = yb - wr * 2.2;
      const B = bend * Hh * 0.075 * s, kink = bend > 0.6 ? (bend - 0.6) / 0.4 : 0, lh = Math.max(6, 0.05 * Hh * s), pw = Math.max(5, 0.045 * W * s);
      const shelfY = (i) => lerp(bot - lh * 0.3, top, i / Math.max(1, n - 1));
      const mid = (x0 + x1) / 2, bowAt = (u, k) => B * k * 4 * u * (1 - u) + kink * 6 * s * k * Math.max(0, 1 - Math.abs(u - 0.5) * 4);
      const edge = (yy, k, off) => { let d = ""; for (let j = 0; j <= 16; j++) { const u = j / 16; d += (j ? " L" : "M") + P2b([lerp(x0, x1, u), yy + off + bowAt(u, k)]); } return d; };
      const edgeR = (yy, k, off) => { let d = ""; for (let j = 16; j >= 0; j--) { const u = j / 16; d += " L" + P2b([lerp(x0, x1, u), yy + off + bowAt(u, k)]); } return d; };
      let dl = "", dt = "", dh = "";
      for (let i = 0; i < n; i++) { const yy = shelfY(i), k = 0.55 + 0.45 * Math.sin((Math.PI * (i + 0.5)) / n);
        dt += `M${P2b([x0, yy])} L${P2b([x0 + dd * s, yy + dy * s])} L${P2b([x1 + dd * s, yy + dy * s])} L${P2b([x1, yy])} Z `;
        dl += edge(yy, k, 0) + edgeR(yy, k, lh).replace(/^ L/, " L") + " Z "; dh += edge(yy, k, 1.5) + " "; }
      const backP = (xx) => `M${P2b([xx + dd * s - pw * 0.4, top + dy * s])} L${P2b([xx + dd * s + pw * 0.4, top + dy * s])} L${P2b([xx + dd * s + pw * 0.4, yb - wr * 1.4 + dy * s])} L${P2b([xx + dd * s - pw * 0.4, yb - wr * 1.4 + dy * s])} Z `;
      const frontP = (xx) => `M${P2b([xx - pw / 2, top - 2])} L${P2b([xx + pw / 2, top - 2])} L${P2b([xx + pw / 2, yb - wr * 1.4])} L${P2b([xx - pw / 2, yb - wr * 1.4])} Z `;
      const cr = kink > 0 ? [1, 2].map((i) => `M${P2b([mid - 10 * s, shelfY(i) + B])} l${q1(10 * s)},${q1(8 * s * kink)} l${q1(10 * s)},${q1(-8 * s * kink)}`).join(" ") : "";
      let wh = "", hb = ""; for (const [xx, yy] of [[x0, yb], [x1, yb], [x0 + dd * s, yb + dy * s * 0.6], [x1 + dd * s, yb + dy * s * 0.6]]) { wh += circB(xx, yy - wr, wr); hb += circB(xx, yy - wr, wr * 0.35); }
      E.G.setAttribute("transform", (side ? `rotate(90 ${q1(x)} ${q1((top + yb) / 2)}) ` : "") + (rock ? `rotate(${q2(rock)} ${q1(x)} ${q1(yb)})` : ""));
      E.bpost.setAttribute("d", backP(x0) + backP(x1)); E.top.setAttribute("d", dt); E.lip.setAttribute("d", dl); E.lipHi.setAttribute("d", dh); E.crease.setAttribute("d", cr || "M0,0");
      E.post.setAttribute("d", frontP(x0) + frontP(x1)); E.postHi.setAttribute("d", `M${P2b([x0 - pw * 0.15, top + 4])} L${P2b([x0 - pw * 0.15, bot])} M${P2b([x1 - pw * 0.15, top + 4])} L${P2b([x1 - pw * 0.15, bot])}`); E.wh.setAttribute("d", wh); E.hub.setAttribute("d", hb);
    }
    OBJ.door_rack = { make: (g, o) => makeRack(g, o), draw: (E, o, t, on) => drawRack(E, o, t, on) };

    // ================================================================ (3b) PORTHOLE — grey faces at a round door window, the glass cracking
    // { type: "porthole", x, y, r (the GLASS circle on the plate, px), faces?: [{ at?, until?, dx? / dy? (× r from the centre), s? (× r,
    //   head size 0.55), palm?: true, press?: [[t0, t1]] (squashed on the glass) }], actors?: ["<key>", …] (W01 actors standing behind the
    //   door: drawn only inside the glass circle — give them z below the porthole's), tint? (0.28: the glass over them), crack?: { at, dur?
    //   (0.45), x?, y? (the hit point, default just above the middle), len? (1.6 r) }, bang?: [[t, dur, amp]] (the door shakes: give its
    //   hinge the same `shake`), z? (default y + 6 r ≈ the door's floor) } — sorted with the actors; the painted ring stays.
    function makePort(g, o) {
      const E = { G: el("g", {}, g) }, C = el("g", { "clip-path": clipB(E.G, circB(o.x, o.y, o.r)) }, E.G);
      const r = rng(hash("e35bp" + (o.seed ?? 0)));
      E.F = (o.faces || []).map(() => { const G = el("g", { opacity: 0 }, C); const hd = el("path", { d: circB(0, 0, 10), fill: "#9aa596", stroke: INK, "stroke-width": 2.2 }, G); el("path", { d: circB(-3.5, -1, 1.5) + circB(3.5, -1, 1.5), fill: INK }, G); el("path", { d: "M-3.2,5 L3.2,5", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, G); const palm = el("path", { d: ellB(13, -4, 4.5, 6), fill: "#9aa596", stroke: INK, "stroke-width": 1.8 }, G); return { G, hd, palm, ph: r() * 6 }; });
      E.tint = el("path", { d: circB(o.x, o.y, o.r), fill: "#1b2a33", opacity: 0 }, C);
      E.sheen = el("path", { d: `M${P2b([o.x - o.r * 0.55, o.y - o.r * 0.25])} Q${P2b([o.x - o.r * 0.4, o.y - o.r * 0.7])} ${P2b([o.x + o.r * 0.05, o.y - o.r * 0.78])}`, fill: "none", stroke: "#ffffff", "stroke-width": Math.max(2, o.r * 0.1), "stroke-linecap": "round", opacity: 0.32 }, C);
      if (o.crack && OBJ.glass_crack) { const K = o.crack, cg = el("g", {}, C); E.ck = { o: { type: "glass_crack", x: K.x ?? o.x + o.r * 0.1, y: K.y ?? o.y - o.r * 0.2, len: K.len ?? o.r * 1.6, seed: K.seed ?? 4, w: K.w, grow: [[K.at ?? 0, 0], [(K.at ?? 0) + (K.dur ?? 0.45), 1]] } }; E.ck.E = OBJ.glass_crack.make(cg, E.ck.o); }
      return E;
    }
    function drawPort(E, o, t, on, S) {
      let jx = 0; for (const [a, d, amp] of o.bang || []) if (t >= a && t < a + d) jx += Math.sin((t - a) * 58) * (amp ?? 2) * (1 - (t - a) / d);
      E.G.setAttribute("opacity", on ? 1 : 0); E.G.setAttribute("transform", jx ? `translate(${q2(jx)},0)` : ""); o._z = o.z ?? o.y + 6 * o.r;
      (o.faces || []).forEach((f, i) => {
        const F = E.F[i], vis = on && t >= (f.at ?? -1e9) && t < (f.until ?? 1e9), pr = (f.press || []).some(([a, b]) => t >= a && t < b), hs = (o.r * (f.s ?? 0.55)) / 10;
        const x = o.x + (f.dx ?? 0) * o.r + Math.sin(t * 1.3 + F.ph) * o.r * 0.03, y = o.y + (f.dy ?? 0.1) * o.r + Math.sin(t * 1.7 + F.ph) * o.r * 0.04;
        F.G.setAttribute("opacity", vis ? 1 : 0); F.G.setAttribute("transform", `translate(${q1(x)},${q1(y)}) scale(${q3(hs * (pr ? 1.1 : 1))},${q3(hs * (pr ? 0.94 : 1))})`); F.palm.setAttribute("opacity", f.palm === false ? 0 : 1);
      });
      E.tint.setAttribute("opacity", (o.actors || []).length || (o.faces || []).length ? q3(o.tint ?? 0.28) : 0);
      if (E.ck) OBJ.glass_crack.draw(E.ck.E, E.ck.o, t, on && t >= (o.crack.at ?? 0), S);
      // the W01 actors behind the door: seen only inside the glass (the clip in each figure's own units, like the wall kit)
      for (const k of o.actors || []) {
        const A = S && S.actors[k]; if (!A || !A.F || !A.cur) continue; const F = A.F, c = A.cur;
        if (!F._e35p) { const id = idB("pc"); F._e35p = el("path", {}, el("clipPath", { id }, el("defs", {}, S.svg))); F._e35pId = id; }
        const s = (c.rideS || c.sNow || 1) * (A.spec.height || 1), fc = c.face === -1 ? -1 : 1, rr = o.r / s;
        F._e35p.setAttribute("d", circB((o.x + jx - c.x) / (fc * s), (o.y - c.y) / s, rr));
        F.g.setAttribute("clip-path", `url(#${F._e35pId})`);
      }
    }
    OBJ.porthole = { make: (g, o) => makePort(g, o), draw: (E, o, t, on, S) => drawPort(E, o, t, on, S || o._stage) };

    // ================================================================ (4) FOOD_LIFT — the dumbwaiter: its hatch door, the car, a folded rider
    // Painted hatch (the car painted inside): { type: "food_lift", id, hatch: [x0, y0, x1, y1] (the opening), car?: [[t, dy]] (px the
    //   painted car is moved, + = down: it leaves through the floor / arrives from above — cut from the plate, the shaft dark behind),
    //   door?: [[t, 0..1]] (1 = up as painted, 0 = shut) + strip: [x0, y0, x1, y1] (the painted door's bottom edge showing at the top of
    //   the opening — the moving door is that strip with the panel above it stretched from its top rows), shaft? ("#121619") }.
    // Code car (a cutaway): { x, y: number | [[t, y]] (the car's floor, its middle), w, h (px), cable?: y (top of the cable), color? }.
    // Both: bell?: { x, y, rings: [t…] | [[t0, t1]], box?: [x0, y0, x1, y1] (the painted bell, jiggled) }, button?: { x, y, r? (7), on:
    //   [[t0, t1]] | t (lit from t) , color? ("#ff6a3a") }, squeal?: [[t0, t1]] (the car judders), z? (sorted: default the hatch's bottom
    //   + 1 m). Riders: actor `ride: "<id>"`, `seat: "in"` (folded: pose `hug_knees`, sized into the car; `fit`? on the object = × size)
    //   — cut to the opening, the door shuts over them. gripPt / point "button"; points "bell", "car".
    function liftCarDy(o, t) { let dy = kvB(o.car, t, 0), dx = 0; if (inRanges(o.squeal, t)) { dx = Math.sin(t * 71) * 1.4; dy += Math.cos(t * 53) * 1.1; } return [dx, dy]; }
    function liftCodeY(o, t) { return kvB(o.y, t, 0); }
    function liftBox(o, t) { // the car's box now: [x0, y0, x1, y1]
      const [dx, dy] = liftCarDy(o, t);
      if (o.hatch) { const h = o.hatch; return [h[0] + dx, h[1] + dy, h[2] + dx, h[3] + dy]; }
      const y = liftCodeY(o, t) + dy; return [o.x - o.w / 2 + dx, y - o.h, o.x + o.w / 2 + dx, y];
    }
    function makeLift(g, o) {
      const S = o._stage, E = { G: el("g", {}, g), back: el("g", {}, null) };
      if (o.hatch) {
        const h = o.hatch, hd = polyB([[h[0], h[1]], [h[2], h[1]], [h[2], h[3]], [h[0], h[3]]]);
        const cy0 = o.strip ? o.strip[3] : h[1], hc = polyB([[h[0], cy0], [h[2], cy0], [h[2], h[3]], [h[0], h[3]]]);
        E.carG = el("g", { "clip-path": clipB(E.back, hc), opacity: 0 }, E.back);
        el("path", { d: hc, fill: o.shaft || "#121619" }, E.carG);
        // guide rails + the cable in the empty shaft
        el("path", { d: `M${q1(h[0] + 6)},${q1(h[1] - 400)} L${q1(h[0] + 6)},${q1(h[3] + 400)} M${q1(h[2] - 6)},${q1(h[1] - 400)} L${q1(h[2] - 6)},${q1(h[3] + 400)}`, stroke: "#3a4248", "stroke-width": 3 }, E.carG);
        E.car = el("g", {}, E.carG); const C = el("g", { "clip-path": clipB(E.car, hc) }, E.car); if (S) plateImage(S, C, {});
        E.cable = el("path", { d: "M0,0", stroke: "#8a9298", "stroke-width": 2 }, E.carG);
        if (o.door) { const s = o.strip || [h[0], h[1], h[2], h[1] + (h[3] - h[1]) * 0.12]; E.doorG = el("g", { "clip-path": clipB(E.G, hd) }, E.G); E.pr = o.panelRows ? o.panelRows[0] : s[3] - 7; E.panel = el("g", {}, E.doorG); const pc = el("g", { "clip-path": clipB(E.panel, polyB([[s[0], E.pr], [s[2], E.pr], [s[2], E.pr + 3], [s[0], E.pr + 3]])) }, E.panel); if (S) plateImage(S, pc, {}); E.strip = el("g", {}, E.doorG); const sc = el("g", { "clip-path": clipB(E.strip, polyB([[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]])) }, E.strip); if (S) plateImage(S, sc, {}); E.s = s; }
      } else {
        const col = o.color || "#9aa3a9"; E.car = el("g", {}, E.back);
        E.cable = el("path", { d: "M0,0", stroke: "#2b3035", "stroke-width": 2.4 }, E.back);
        E.body = el("path", { d: "M0,0", fill: col, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.car);
        E.inner = el("path", { d: "M0,0", fill: shadeHex(col, 0.55), stroke: INK, "stroke-width": 1.2 }, E.car);
        E.hl = el("path", { d: "M0,0", fill: "none", stroke: shadeHex(col, 1.3), "stroke-width": 1.6 }, E.car);
      }
      const FR = E.G;
      if (o.bell) { const b = o.bell; if (b.box && S) { E.bellG = el("g", {}, FR); const C = el("g", { "clip-path": clipB(E.bellG, polyB([[b.box[0], b.box[1]], [b.box[2], b.box[1]], [b.box[2], b.box[3]], [b.box[0], b.box[3]]])) }, E.bellG); plateImage(S, C, {}); } E.bellR = OBJ.ringwaves.make(el("g", {}, FR), { color: "#fff3c4" }); }
      if (o.button) { const b = o.button; E.btn = el("g", { opacity: 0 }, FR); const id = idB("bg"), gr = el("radialGradient", { id }, el("defs", {}, E.btn)); el("stop", { offset: 0, "stop-color": b.color || "#ff6a3a", "stop-opacity": 0.85 }, gr); el("stop", { offset: 1, "stop-color": b.color || "#ff6a3a", "stop-opacity": 0 }, gr); el("circle", { cx: b.x, cy: b.y, r: (b.r ?? 7) * 4, fill: `url(#${id})` }, E.btn); el("circle", { cx: b.x, cy: b.y, r: b.r ?? 7, fill: shadeHex(b.color || "#ff6a3a", 1.25), stroke: INK, "stroke-width": 1.2 }, E.btn); }
      return E;
    }
    function drawLift(E, o, t, on, S) {
      const h = o.hatch; o._z = o.z ?? (h ? h[3] + 220 : liftCodeY(o, 0) + 40);
      E.G.setAttribute("opacity", on ? 1 : 0); E.back.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const bx = liftBox(o, t);
      if (h) {
        const moved = Math.abs(bx[1] - h[1]) > 0.4 || Math.abs(bx[0] - h[0]) > 0.4;
        E.carG.setAttribute("opacity", moved ? 1 : 0); E.car.setAttribute("transform", `translate(${q1(bx[0] - h[0])},${q1(bx[1] - h[1])})`);
        E.cable.setAttribute("d", `M${q1((h[0] + h[2]) / 2)},${q1(h[1] - 400)} L${q1((bx[0] + bx[2]) / 2)},${q1(bx[1])}`);
        if (E.doorG) { const v = clamp(kvB(o.door, t, 1), 0, 1), s = E.s, Hh = h[3] - s[3], off = (1 - v) * Hh, top = h[1], sb = s[3] + off; // the strip rides down; the panel above it fills from the opening's top to the strip
          E.strip.setAttribute("transform", `translate(0,${q1(off)})`); const ph = Math.max(0.01, s[1] + off - top);
          E.panel.setAttribute("transform", `translate(0,${q1(top)}) scale(1,${q3(ph / 3)}) translate(0,${q1(-E.pr)})`); E.panel.setAttribute("opacity", off > 0.5 ? 1 : 0); E.strip.setAttribute("opacity", off > 0.5 ? 1 : 0); void sb; }
      } else {
        const [x0, y0, x1, y1] = bx, ww = x1 - x0, hh = y1 - y0, lip = Math.min(ww, hh) * 0.08;
        E.body.setAttribute("d", polyB([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])); E.inner.setAttribute("d", polyB([[x0 + lip, y0 + lip], [x1 - lip, y0 + lip], [x1 - lip, y1 - lip], [x0 + lip, y1 - lip]])); E.hl.setAttribute("d", `M${P2b([x0 + 2, y0 + 2])} L${P2b([x1 - 2, y0 + 2])}`);
        E.cable.setAttribute("d", `M${q1((x0 + x1) / 2)},${q1(o.cable ?? y0 - 600)} L${q1((x0 + x1) / 2)},${q1(y0)}`);
      }
      if (E.bellR) { const b = o.bell, rs = b.rings || [], ring = rs.some((r) => (Array.isArray(r) ? t >= r[0] && t < r[1] : t >= r && t < r + 0.7)); OBJ.ringwaves.draw(E.bellR, { x: b.x, y: b.y, scale: b.scale ?? 0.8 }, t, ring); if (E.bellG) E.bellG.setAttribute("transform", ring ? `rotate(${q2(Math.sin(t * 46) * 5)} ${q1(b.x)} ${q1(b.box ? b.box[1] : b.y - 20)})` : ""); }
      if (E.btn) { const b = o.button, lit = typeof b.on === "number" ? t >= b.on : inRanges(b.on, t); E.btn.setAttribute("opacity", lit ? 1 : 0); }
      // riders: cut to the opening (the wall round the hatch hides the rest)
      if (h && S) for (const A of S.list || []) {
        if (A.ride !== o.id || !A.F || !A.cur || !Number.isFinite(A.cur.x)) continue; const F = A.F, c = A.cur;
        if (!F._e35l) { const id = idB("lc"); F._e35l = el("path", {}, el("clipPath", { id }, el("defs", {}, S.svg))); F._e35lId = id; }
        const s = (c.rideS || c.sNow || 1) * (A.spec.height || 1), fc = c.face === -1 ? -1 : 1, P = [[h[0], h[1]], [h[2], h[1]], [h[2], h[3]], [h[0], h[3]]];
        F._e35l.setAttribute("d", "M" + P.map(([x, y]) => `${q2((x - c.x) / (fc * s))},${q2((y - c.y) / s)}`).join(" L") + " Z"); F.g.setAttribute("clip-path", `url(#${F._e35lId})`);
      }
    }
    OBJ.food_lift = { make: (g, o) => makeLift(g, o), draw: (E, o, t, on, S) => drawLift(E, o, t, on, S || o._stage),
      seat(o, seat, t) { const b = liftBox(o, t), ih = b[3] - b[1], s = ((ih * 0.92) / 58) * (o.fit ?? 1); return { x: (b[0] + b[2]) / 2 - 2 * s, y: b[3] - ih * 0.04, s, face: o.face ?? 1, z: (o.z ?? (o.hatch ? o.hatch[3] + 220 : b[3] + 40)) - 1, pose: "hug_knees" }; },
      gripPt(o) { return o.button ? [o.button.x, o.button.y] : [o.x || 0, o.y || 0]; },
      point(E, o, name, t) { if (name === "button" && o.button) return [o.button.x, o.button.y]; if (name === "bell" && o.bell) return [o.bell.x, o.bell.y]; const b = liftBox(o, t); return [(b[0] + b[2]) / 2, b[3]]; } };

    // ================================================================ (5) HAND_WHEEL — a red iron hand wheel laid over the painted one, turning
    // { type: "hand_wheel", id, x, y (the hub, measured), r (the rim's OUTER radius, px), rim? (px thickness, 0.14 r), spokes? (6), angle0?
    //   (deg of the first spoke; 0 = right, + = clockwise), handle? (px: the spoke handles' outer end, 1.3 r), crank?: { angle, r } (the
    //   crank knob at that angle / radius at rest; its point turns with the wheel), turn?: [[t0, t1, turns]] (+ = clockwise, eased), color?
    //   ("#8f3a2f"), hub? (px, 0.36 r: the dark hub plate), back?: colour | false (hides the painted wheel: a disc of the wall colour to just past
    //   the rim + a band over each painted handle + the painted crank; default "#5b636c" — sample the wall), backR? (px, r + 7), shaft?: { to: [x, y], w? (14) } (the axle redrawn from the hub, under the wheel),
    //   label?: { text ("\n" = a new line), x, y (centre), w, h, size?, color? ("#2a2a28"), font?: "mono" | "hand" } (written on the plain
    //   enamel plate),
    //   squeal?: [[t0, t1]] (small judder) } — the actor's hand follows the crank: grip: { obj: "<id>", hand }.
    function wheelAng(o, t) { let a = 0; for (const [t0, t1, n] of o.turn || []) a += 360 * n * smooth(clamp((t - t0) / Math.max(0.01, t1 - t0), 0, 1)); if (inRanges(o.squeal, t)) a += Math.sin(t * 60) * 0.8; return a; }
    function wheelCrank(o, t) { const c = o.crank || { angle: (o.angle0 ?? -90) + 30, r: o.r * 1.32 }, a = (c.angle + wheelAng(o, t)) * D2R; return [o.x + Math.cos(a) * c.r, o.y + Math.sin(a) * c.r]; }
    function makeWheel(g, o) {
      const E = { G: el("g", {}, g) }, R = o.r, col = o.color || "#8f3a2f", hb = o.hub ?? R * 0.36, hl = o.handle ?? R * 1.3, rimW = o.rim ?? R * 0.14;
      if (o.back !== false) { // the painted wheel hidden under a wall-coloured cover: the disc to just past the rim + each painted handle + the painted crank (not a full disc to the handle ends: a gear / pipe close by stays)
        const c = o.back || "#5b636c", fid = idB("wf"), fe = el("filter", { id: fid, x: "-20%", y: "-20%", width: "140%", height: "140%" }, el("defs", {}, E.G)); el("feGaussianBlur", { stdDeviation: 1.6 }, fe);
        const BG = el("g", { filter: `url(#${fid})` }, E.G), n0 = o.spokes ?? 6, a00 = o.angle0 ?? -90; el("circle", { cx: o.x, cy: o.y, r: o.backR ?? R + 7, fill: c }, BG);
        let dh = ""; for (let i = 0; i < n0; i++) { const a = (a00 + (360 * i) / n0) * D2R; dh += `M${P2b([o.x + Math.cos(a) * R, o.y + Math.sin(a) * R])} L${P2b([o.x + Math.cos(a) * (hl + 5), o.y + Math.sin(a) * (hl + 5)])} `; }
        el("path", { d: dh, stroke: c, "stroke-width": R * 0.1 + 12, "stroke-linecap": "round", fill: "none" }, BG);
        if (o.crank) { const a = o.crank.angle * D2R; el("circle", { cx: o.x + Math.cos(a) * o.crank.r, cy: o.y + Math.sin(a) * o.crank.r, r: R * 0.13, fill: c }, BG); } }
      if (o.shaft) { const s = o.shaft, w = s.w ?? 14, d = `M${q1(o.x)},${q1(o.y)} L${q1(s.to[0])},${q1(s.to[1])}`; el("path", { d, stroke: INK, "stroke-width": w + 3, "stroke-linecap": "butt" }, E.G); el("path", { d, stroke: "#7d868d", "stroke-width": w, "stroke-linecap": "butt" }, E.G); el("path", { d: `M${q1(o.x)},${q1(o.y - w * 0.22)} L${q1(s.to[0])},${q1(s.to[1] - w * 0.22)}`, stroke: "#aab2b8", "stroke-width": w * 0.22 }, E.G); }
      E.W = el("g", {}, E.G);
      el("path", { d: circB(o.x, o.y, hb), fill: shadeHex(col, 0.8), stroke: INK, "stroke-width": 2.4 }, E.W);
      const n = o.spokes ?? 6, a0 = o.angle0 ?? -90; let sp = "", hd = "";
      for (let i = 0; i < n; i++) { const a = (a0 + (360 * i) / n) * D2R, c = Math.cos(a), s = Math.sin(a); sp += `M${P2b([o.x + c * hb * 0.3, o.y + s * hb * 0.3])} L${P2b([o.x + c * (R - rimW * 0.5), o.y + s * (R - rimW * 0.5)])} `; hd += `M${P2b([o.x + c * (R + 1), o.y + s * (R + 1)])} L${P2b([o.x + c * hl, o.y + s * hl])} `; }
      const st = (d, w, c, cap) => el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": cap || "round" }, E.W);
      st(sp, R * 0.075 + 3, INK); st(sp, R * 0.075, col);
      st(hd, R * 0.1 + 3, INK); st(hd, R * 0.1, col); st(hd, R * 0.025, shadeHex(col, 1.3));
      el("path", { d: circB(o.x, o.y, R - rimW / 2), fill: "none", stroke: INK, "stroke-width": rimW + 3 }, E.W);
      el("path", { d: circB(o.x, o.y, R - rimW / 2), fill: "none", stroke: col, "stroke-width": rimW }, E.W);
      el("path", { d: circB(o.x, o.y, R - rimW * 0.75), fill: "none", stroke: shadeHex(col, 1.28), "stroke-width": Math.max(1, rimW * 0.18), "stroke-dasharray": `${q1(R * 0.9)} ${q1(R * 0.5)}` }, E.W);
      el("path", { d: circB(o.x, o.y, hb * 0.38), fill: col, stroke: INK, "stroke-width": 2.2 }, E.W); el("path", { d: circB(o.x, o.y, hb * 0.12), fill: INK }, E.W);
      if (o.crank !== false) { E.crank = el("g", {}, E.G); el("path", { d: circB(0, 0, R * 0.075), fill: shadeHex(col, 0.85), stroke: INK, "stroke-width": 2 }, E.crank); el("path", { d: circB(0, 0, R * 0.03), fill: INK }, E.crank); }
      if (o.label) { const L = o.label, rows = String(L.text).split(/\n|\\n/), n = rows.length, sz = L.size ?? Math.min((L.h * 0.62) / n, (L.w * 1.62) / Math.max(4, ...rows.map((r) => r.length))); rows.forEach((row, i) => { const tx = el("text", { x: L.x, y: q1(L.y + sz * 0.36 + (i - (n - 1) / 2) * sz * 1.12), "text-anchor": "middle", "font-family": L.font === "hand" ? "H2Hand, 'Segoe Print', cursive" : "IBM Plex Mono, monospace", "font-weight": 700, "font-size": q1(sz), fill: L.color || "#2a2a28", "letter-spacing": L.font === "hand" ? 0 : 1 }, E.G); tx.textContent = row; }); }
      return E;
    }
    function drawWheel(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      E.W.setAttribute("transform", `rotate(${q2(wheelAng(o, t))} ${q1(o.x)} ${q1(o.y)})`);
      if (E.crank) { const p = wheelCrank(o, t); E.crank.setAttribute("transform", `translate(${P2b(p)})`); }
    }
    OBJ.hand_wheel = { make: (g, o) => makeWheel(g, o), draw: (E, o, t, on) => drawWheel(E, o, t, on), gripPt: (o, t) => wheelCrank(o, t), point: (E, o, name, t) => (name === "hub" ? [o.x, o.y] : wheelCrank(o, t)) };

    // ================================================================ (6) paper `chalk: true` — chalk writing on a blackboard, letter by letter
    // paper { chalk: true, x, y (the CENTRE of the writing area, as paper), w, h, title?, lines: […], write?: [t0, t1] (every letter appears in
    //   order over that span; default at … at + 0.08 s a letter), size? (px, 38), color? ("#efeee6"), rot?, align?: "left" | "centre",
    //   lead? (line height × size, 1.25), spacing? (letter spacing × size, 0.04 — raise it on a rotated board so the letters' boxes
    //   do not overlap for hyperframes check) } — no sheet: white chalk letters with a broken, dusty stroke and a faint smudge.
    function makeChalk(g, o, id) {
      const w = o.w || 520, h = o.h || 300, sz = o.size || 38, lh = sz * (o.lead ?? 1.25), G = el("g", { transform: `translate(${q1(o.x)},${q1(o.y)}) rotate(${o.rot || 0})` }, g), defs = el("defs", {}, G);
      const fid = idB("ch"), F = el("filter", { id: fid, x: "-5%", y: "-20%", width: "110%", height: "140%" }, defs);
      el("feTurbulence", { type: "fractalNoise", baseFrequency: q3(1.6 / Math.max(10, sz) * 6), numOctaves: 2, seed: 7, result: "n" }, F);
      el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.6", result: "a" }, F);
      el("feComposite", { in: "SourceGraphic", in2: "a", operator: "in", result: "c" }, F);
      el("feDisplacementMap", { in: "c", in2: "n", scale: q1(sz * 0.05), xChannelSelector: "R", yChannelSelector: "G" }, F);
      const bid = idB("cb"), Bf = el("filter", { id: bid, x: "-10%", y: "-30%", width: "120%", height: "160%" }, defs); el("feGaussianBlur", { stdDeviation: q1(sz * 0.12) }, Bf);
      const rows = [o.title, ...(o.lines || [])].filter((s) => s != null).map(String);
      const x0 = o.align === "centre" ? 0 : -w / 2 + sz * 0.3, anchor = o.align === "centre" ? "middle" : "start", y0 = -h / 2 + sz * 1.05;
      const smudge = el("g", { filter: `url(#${bid})`, opacity: 0.22 }, G), inkId = idB("ci"), ink = el("g", { id: inkId, filter: `url(#${fid})` }, G), chars = [];
      // 2026-11-15: the smudge is a <use> clone of the ink (it mirrors each letter's live opacity) — one set of text elements only, so
      // `hyperframes check` sees no content_overlap (the old second text layer overlapped the first by design).
      el("use", { href: `#${inkId}` }, smudge);
      rows.forEach((row, i) => {
        const big = o.title != null && i === 0, s2 = big ? sz * 1.15 : sz, y = y0 + i * lh;
        for (const L of [ink]) { const tx = el("text", { x: q1(x0), y: q1(y), "text-anchor": anchor, "font-family": "H2Hand, 'Segoe Print', cursive", "font-weight": 700, "font-size": q1(s2), fill: o.color || "#efeee6", "letter-spacing": q1(s2 * (o.spacing ?? 0.04)) }, L); for (const ch of row) { const sp = el("tspan", { "fill-opacity": 0 }, tx); sp.textContent = ch; if (L === ink) chars.push({ sp, sm: null, ch }); else chars.push({ sp, sm: true, ch }); } }
      });
      return { G, chars, chalk: true };
    }
    function drawChalk(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const ink = E.chars.filter((c) => !c.sm), sm = E.chars.filter((c) => c.sm), n = Math.max(1, ink.filter((c) => c.ch.trim()).length);
      const w = o.write || [o.at ?? 0, (o.at ?? 0) + n * 0.08]; let k = 0;
      ink.forEach((c, i) => { const t0 = lerp(w[0], w[1], k / n), a = c.ch.trim() ? clamp((t - t0) / 0.06, 0, 1) : t >= t0 ? 1 : 0; if (c.ch.trim()) k++; c.sp.setAttribute("fill-opacity", q3(a)); c.sp.setAttribute("visibility", a > 0 ? "visible" : "hidden"); if (sm[i]) sm[i].sp.setAttribute("fill-opacity", q3(a)); });
    }
    if (OBJ.paper) { const p0 = OBJ.paper; OBJ.paper = { ...p0, make: (g, o, id) => (o.chalk ? makeChalk(g, o, id) : p0.make(g, o, id)), draw: (E, o, t, on, S) => (E && E.chalk ? drawChalk(E, o, t, on) : p0.draw(E, o, t, on, S)) }; }

    // ================================================================ (7) glass_burst `bulge` + `shards` — a tall glass screen giving way to a crowd
    // glass_burst { …, bulge?: { at, dur? (until the burst), px? (14) } (the pane strains first: a bowed white sheen + strain lines, the
    //   steel frame creaks — the painted pane stays), shards?: { n? (14), size? (px, 22), slide? (px, 320: they skid across the floor toward
    //   the camera), ground?: y (the floor line; default the burst's `ground` or the pane's bottom) } }
    if (OBJ.glass_burst) {
      const gb0 = OBJ.glass_burst;
      const quadOf = (o) => o.pane || (o.box && [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]]) || [[0, 0], [100, 0], [100, 100], [0, 100]];
      OBJ.glass_burst = { ...gb0, make: (g, o, id) => {
        const E = gb0.make(g, o, id); if (!o.bulge && !o.shards) return E; const Q = quadOf(o), X = { Q };
        if (o.bulge) { X.bg = el("g", { opacity: 0 }, g); X.sheen = el("path", { d: "M0,0", fill: "none", stroke: "#ffffff", "stroke-width": 6, "stroke-linecap": "round", opacity: 0.5 }, X.bg); X.sheen2 = el("path", { d: "M0,0", fill: "none", stroke: "#ffffff", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0.6 }, X.bg); X.strain = el("path", { d: "M0,0", fill: "none", stroke: "#eaf6fb", "stroke-width": 1.2, opacity: 0.8 }, X.bg); X.tint = el("path", { d: polyB(Q), fill: "#cfe8f2", opacity: 0 }, X.bg); }
        if (o.shards) { const r = rng(hash("e35bs" + (o.seed ?? 0))), sh = o.shards, n = sh.n ?? 14; X.sh = Array.from({ length: n }, () => { const s = (sh.size ?? 22) * (0.5 + r()), d = `M${q1(-s * 0.5)},${q1(-s * 0.2)} L${q1(s * 0.1)},${q1(-s * 0.6)} L${q1(s * 0.55)},${q1(s * 0.15)} L${q1(-s * 0.1)},${q1(s * 0.5)} Z`; const e = el("path", { d, fill: "#d8eef5", "fill-opacity": 0.75, stroke: "#ffffff", "stroke-width": 1.4, opacity: 0 }, g); return { e, u: r(), v: r(), w: r(), q: r() }; }); }
        E._e35 = X; return E; },
        draw: (E, o, t, on, S) => {
          gb0.draw(E, o, t, on, S); const X = E && E._e35; if (!X) return; const Q = X.Q, a = o.at ?? 0, b = a + (o.craze ?? 0.22);
          const at = (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
          if (X.bg) { const B = o.bulge, b0 = B.at ?? a - 1.2, b1 = B.dur != null ? b0 + B.dur : a, k = (o.until == null || t < o.until) && t >= b0 && t < b ? smooth(clamp((t - b0) / Math.max(0.05, b1 - b0), 0, 1)) : 0, px = (B.px ?? 14) * k * (1 + 0.15 * Math.sin(t * 13));
            X.bg.setAttribute("opacity", k > 0 ? 1 : 0);
            const arc = (u, v0, v1) => { const p0 = at(u, v0), p1 = at(u, v1), m = at(u + 0.04, (v0 + v1) / 2); return `M${P2b(p0)} Q${P2b([m[0] + px * 2.2, m[1]])} ${P2b(p1)}`; };
            X.sheen.setAttribute("d", arc(0.3, 0.12, 0.88)); X.sheen2.setAttribute("d", arc(0.42, 0.2, 0.75)); X.tint.setAttribute("opacity", q3(0.12 * k));
            const r = rng(hash("e35bk" + (o.seed ?? 0))); let d = ""; for (let i = 0; i < 9; i++) { const p = at(0.15 + 0.7 * r(), 0.15 + 0.7 * r()); if (r() > k) continue; d += `M${P2b(p)} l${q1((r() - 0.5) * 60 * k)},${q1((r() - 0.5) * 60 * k)} `; } X.strain.setAttribute("d", d || "M0,0"); }
          if (X.sh) { const sh = o.shards, gY = sh.ground ?? o.ground ?? Math.max(Q[2][1], Q[3][1]), sl = sh.slide ?? 320, F = o.from || Q[3];
            X.sh.forEach((s) => { const tau = t - b - s.q * 0.1; if (!on || tau < 0) { s.e.setAttribute("opacity", 0); return; } const p0 = at(s.u, 0.2 + 0.7 * s.v), G = 2400, vx = (p0[0] - F[0]) * 0.6 + (s.w - 0.5) * 300, vy = -120 - s.w * 200, tl = (-vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, gY - p0[1]))) / G; let x, y, rt;
              if (tau < tl) { x = p0[0] + vx * tau; y = p0[1] + vy * tau + 0.5 * G * tau * tau; rt = 400 * tau * (s.w - 0.5); } else { const b2 = tau - tl, k = 1 - Math.exp(-b2 * 2.6); x = p0[0] + vx * tl + (vx * 0.5 + (s.u - 0.5) * 160) * k; y = gY + sl * (0.4 + 0.6 * s.v) * k; rt = 400 * tl * (s.w - 0.5) + 90 * k * (s.v - 0.5); }
              s.e.setAttribute("transform", `translate(${q1(x)},${q1(y)}) rotate(${q1(rt)}) scale(1,${tau < tl ? 1 : 0.55})`); s.e.setAttribute("opacity", 1); }); }
        } };
    }

    // ================================================================ (8) plate_patch `shake` + VENT_AIR
    // plate_patch { …, shake?: [[t0, t1, amp]] } — the patched piece of the plate rattles (an extraction hood roaring, a locked hatch jolted
    //   from below: `from: [0, 0]` = the painted thing itself; amp px 1–3).
    if (OBJ.plate_patch) { const pp0 = OBJ.plate_patch; OBJ.plate_patch = { ...pp0, draw: (E, o, t, on, S) => { pp0.draw(E, o, t, on, S); if (!o.shake || !E || !E.img) return; let dx = 0, dy = 0; for (const [a, b, amp] of o.shake) if (t >= a && t < b) { const k = smooth(clamp((t - a) / 0.12, 0, 1)) * smooth(clamp((b - t) / 0.12, 0, 1)); dx += Math.sin(t * 157) * (amp ?? 1.5) * k; dy += Math.cos(t * 131) * (amp ?? 1.5) * 0.6 * k; } if (dx || dy) E.img.setAttribute("transform", `translate(${q2(dx)},${q2(dy)}) ${E.base}`); else if (!o.rock) E.img.setAttribute("transform", E.base); } }; }
    // { type: "vent_air", area: [x0, y0, x1, y1] (where the air lines run), to?: [x, y] (they stream INTO that intake: sucked up a hood) |
    //   dir?: "up" | "down" | "left" | "right" (default up), on?: [[t0, t1]] (or at / until), n? (12), speed? (px/s, 240), len? (px, 90), wave?
    //   (px, 6), color? ("#ffffff"), alpha? (0.22), seed? } — faint wavy air lines (a roaring extraction hood, a fan, a vent blowing).
    function makeAir(g, o) { const r = rng(hash("e35ba" + (o.seed ?? 0))), G = el("g", {}, g); return { G, L: Array.from({ length: o.n ?? 12 }, () => ({ e: el("path", { d: "M0,0", fill: "none", stroke: o.color || "#ffffff", "stroke-width": 1.6 + r() * 1.4, "stroke-linecap": "round", opacity: 0 }, G), u: r(), v: r(), w: r() })) }; }
    function drawAir(E, o, t, on) {
      const live = on && (!o.on || inRanges(o.on, t)); E.G.setAttribute("opacity", live ? 1 : 0); if (!live) return;
      const [x0, y0, x1, y1] = o.area, sp = o.speed ?? 240, len = o.len ?? 90, wv = o.wave ?? 6, dir = o.dir || "up", al = o.alpha ?? 0.22;
      E.L.forEach((l, i) => {
        const cyc = (Math.abs(dir === "left" || dir === "right" ? x1 - x0 : y1 - y0) + len) / sp, ph = (((t + l.u * cyc) % cyc) + cyc) % cyc / cyc;
        let pts = [];
        for (let k = 0; k <= 6; k++) { const s = ph - (k / 6) * (len / (Math.abs(dir === "left" || dir === "right" ? x1 - x0 : y1 - y0) + len)); const along = clamp(s, 0, 1), across = l.v + Math.sin(t * 5 + k * 0.9 + i) * (wv / Math.max(1, dir === "up" || dir === "down" ? x1 - x0 : y1 - y0));
          let p = dir === "up" ? [lerp(x0, x1, across), lerp(y1, y0, along)] : dir === "down" ? [lerp(x0, x1, across), lerp(y0, y1, along)] : dir === "left" ? [lerp(x1, x0, along), lerp(y0, y1, across)] : [lerp(x0, x1, along), lerp(y0, y1, across)];
          if (o.to) p = [lerp(p[0], o.to[0], along * along * 0.85), lerp(p[1], o.to[1], along * along * 0.5)]; pts.push(p); }
        l.e.setAttribute("d", "M" + pts.map(P2b).join(" L")); l.e.setAttribute("opacity", q3(al * Math.sin(Math.PI * ph) * (0.6 + 0.4 * l.w)));
      });
    }
    OBJ.vent_air = { make: (g, o) => makeAir(g, o), draw: (E, o, t, on) => drawAir(E, o, t, on) };

    // ================================================================ (9) prop `clip` + `ring` — a free prop that vanishes into / shoots out of a chute, ringing
    // prop { …, clip?: [[x, y], …] (drawn only inside this outline), hide?: [[x, y], …] (NOT drawn inside this outline: the chute's
    //   inside beyond its mouth — the phone slides in and is gone), ring?: [[t0, t1]] (sound rings + a
    //   bright screen glow ride on the prop: a phone ringing where it landed), glowColor? ("#cfe8ff") }
    if (OBJ.prop) {
      const pr0 = OBJ.prop;
      OBJ.prop = { ...pr0, make: (g, o, id) => {
        if (!o.clip && !o.hide && !o.ring) return pr0.make(g, o, id);
        let outer = g;
        if (o.clip) outer = el("g", { "clip-path": clipB(outer, polyB(o.clip)) }, outer);
        if (o.hide) { const cid = idB("ph"); el("path", { d: "M-4000,-4000 L6000,-4000 L6000,5000 L-4000,5000 Z " + polyB(o.hide), "clip-rule": "evenodd" }, el("clipPath", { id: cid }, el("defs", {}, outer))); outer = el("g", { "clip-path": `url(#${cid})` }, outer); }
        const E = pr0.make(outer, o, id) || {};
        if (o.ring) { E._e35r = OBJ.ringwaves.make(el("g", {}, g), { color: "#fff3c4" }); E._e35g = OBJ.glow.make(el("g", {}, g), { r: 46, color: o.glowColor || "#cfe8ff" }, idB("pg")); }
        return E; },
        draw: (E, o, t, on, S) => {
          pr0.draw(E, o, t, on, S); if (!E || !E._e35r) return;
          let x = o.x, y = o.y; if (o.go) { const u = EASE[o.go.ease || "out"](seg(t, o.go.at || 0, (o.go.at || 0) + (o.go.dur || 0.6))); x = lerp(o.x, o.go.to[0], u); y = lerp(o.y, o.go.to[1], u) - Math.sin(u * Math.PI) * (o.go.arc || 0); }
          const ring = on && inRanges(o.ring, t); OBJ.ringwaves.draw(E._e35r, { x, y: y - 14, scale: o.ringScale ?? 0.7 }, t, ring); OBJ.glow.draw(E._e35g, { x, y, alpha: 0.7, pulse: 2.2 }, t, ring);
        } };
    }

    // ================================================================ (4b) slidedoor `dir: "up" | "down"` — a hatch door sliding vertically (food lifts)
    // plates_meta door { kind: "slide", dir: "up" (opening = the panel slides UP into the wall above, hidden by the hatch frame) | "down",
    //   quad (the opening), travel? (1), painted: "closed" (the panel is painted shut: it is cut from the plate and moved) | "open" (painted
    //   slid away: `strip: [x0, y0, x1, y1]` = its bottom edge still showing at the top of the opening — the moving panel is that strip with
    //   the steel above it stretched from 3 rows of it: panelRows? [y] (default the strip's bottom − 7, under the handle)), inside? (the dark behind a painted-shut panel) } → { type: "slidedoor",
    //   door, open: [[t, 0..1]] (1 = open), z? } — before: only dir −1 / 1 (sideways). Sorted at the opening's sill (give a rider-carrying
    //   food_lift's door a z above the food_lift's).
    if (OBJ.slidedoor) {
      const sd0 = OBJ.slidedoor, vD = (o) => { const S = o._stage, D = S && (plateMeta(S.plate).doors || {})[o.door]; return D && D.kind === "slide" && (D.dir === "up" || D.dir === "down") ? D : null; };
      OBJ.slidedoor = { ...sd0, make: (g, o, id) => {
        const D = vD(o); if (!D) return sd0.make(g, o, id); const S = o._stage, bb = bboxB(D.quad), qd = polyB(D.quad), E = { _v: true, D, bb, G: el("g", { "clip-path": clipB(g, qd) }, g) };
        if (D.painted === "open") { const s = D.strip || [bb[0], bb[1], bb[2], bb[1] + (bb[3] - bb[1]) * 0.15]; E.s = s; E.pr = D.panelRows ? D.panelRows[0] : s[3] - 7; E.panel = el("g", {}, E.G); const pc = el("g", { "clip-path": clipB(E.panel, polyB([[s[0], E.pr], [s[2], E.pr], [s[2], E.pr + 3], [s[0], E.pr + 3]])) }, E.panel); plateImage(S, pc, {}); E.strip = el("g", {}, E.G); const sc = el("g", { "clip-path": clipB(E.strip, polyB([[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]])) }, E.strip); plateImage(S, sc, {}); }
        else { const ip13 = M13() ? o.insidePlate || (D.open_plate && D.open_plate !== S.plate ? D.open_plate : null) : null; // M13: a rising shutter uncovers `insidePlate` (or the door's open_plate), not a flat colour
          if (ip13) { E.under = el("g", { opacity: 0 }, E.G); plateImage(S, E.under, {}, ip13); const tn = S.shot.stage.tint; if (tn) S.fgTint.push(el("path", { d: qd, fill: tn.color || "#06142a", opacity: tn.alpha ?? 0.35 }, E.under)); }
          else E.under = el("path", { d: qd, fill: D.inside || "#1d2226", opacity: 0 }, E.G); E.leaf = el("g", {}, E.G); plateImage(S, el("g", { "clip-path": clipB(E.leaf, qd) }, E.leaf), {}); E.lip = el("path", { d: `M${q1(bb[0])},${q1(bb[3])} L${q1(bb[2])},${q1(bb[3])}`, stroke: INK, "stroke-width": 2.2 }, E.leaf); }
        return E; },
        draw: (E, o, t, on, S) => {
          if (!E || !E._v) return sd0.draw(E, o, t, on, S); const D = E.D, bb = E.bb, H = bb[3] - bb[1], v = clamp(kvB(o.open, t, D.painted === "open" ? 1 : 0), 0, 1), sg = D.dir === "down" ? -1 : 1, tr = D.travel ?? 1;
          o._z = o.z ?? D.z ?? bb[3]; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          if (E.strip) { const s = E.s, sh = s[3] - s[1]; // painted open: the strip's bottom edge comes down from the top (up-door) / up from the sill (down-door)
            const off = sg > 0 ? (1 - v) * tr * (H - sh) : -(1 - v) * tr * (H - sh), vis = (1 - v) > 0.004;
            E.strip.setAttribute("transform", `translate(0,${q1(off)})`); E.strip.setAttribute("opacity", vis ? 1 : 0); E.panel.setAttribute("opacity", vis && sg > 0 ? 1 : 0);
            const ph = Math.max(0.01, s[1] + off - bb[1]); E.panel.setAttribute("transform", `translate(0,${q1(bb[1])}) scale(1,${q3(ph / 3)}) translate(0,${q1(-E.pr)})`); }
          else { E.leaf.setAttribute("transform", `translate(0,${q1(-sg * v * tr * H)})`); E.under.setAttribute("opacity", v > 0.002 ? 1 : 0); }
        } };
    }
    // ---- (4c) food_lift `door_ref: "<plates_meta slide door>"` (its quad = the hatch, its strip = the door strip) and `cover: [{ box:
    //   [x0, y0, x1, y1], from?: [dx, dy] | color? }]` — pieces of the painted car hidden (the middle shelf of kitchen_pass_lit's car: the
    //   back wall copied from just above, `from: [0, -40]`), moving with the car; a folded rider then sits on a clean floor.
    if (OBJ.food_lift) {
      const fl0 = OBJ.food_lift, refD = (o) => { if (!o.door_ref || o.hatch) return o; const S = o._stage, D = S && (plateMeta(S.plate).doors || {})[o.door_ref]; if (!D || !D.quad) return o; const bb = bboxB(D.quad); o.hatch = bb; if (!o.strip && D.strip) o.strip = D.strip; return o; };
      OBJ.food_lift = { ...fl0, make: (g, o, id) => { refD(o); const E = fl0.make(g, o, id); const S = o._stage;
        if (o.cover && E.car) for (const c of o.cover) { const b = c.box, d = polyB([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]); if (c.color || !S) el("path", { d, fill: c.color || "#56606a" }, E.car); else { const C = el("g", { "clip-path": clipB(E.car, d) }, E.car), f = c.from || [0, -40]; plateImage(S, el("g", { transform: `translate(${q1(-f[0])},${q1(-f[1])})` }, C), {}); } }
        if (o.cover && E.carG) E._cov = true; return E; },
        draw: (E, o, t, on, S) => { fl0.draw(E, o, t, on, S); if (E && E._cov && on) E.carG.setAttribute("opacity", 1); } };
    }
    // ================================================================ (3c) hinge `axis: "top"` = the existing leaf door `hinge: "top"` (servery17's flap) — nothing new:
    //   measure the flap as a leaf with hinge "top" (its `open` corners = the swung-up free edge); `{ type: "hinge", door: "hatch_flap", open }`.
    // ================================================================ (10) hinge `sway`, stage `doors`, cam `sway`
    // hinge { …, sway?: { amp (0..1 of a 90° swing), period? (s, 3.2), at?, phase? } } — the leaf swings back and forth round its `open`
    //   (a hatch cover rocking in the swell). Works on measured plate doors and on code hinges.
    if (OBJ.hinge) { const h0 = OBJ.hinge; OBJ.hinge = { ...h0, draw: (E, o, t, on, S) => { if (!o.sway) return h0.draw(E, o, t, on, S); const W = o.sway, k0 = o.open, v = clamp(kvB(k0, t, 0) + (W.amp ?? 0.1) * Math.sin(((t - (W.at ?? 0)) * 2 * Math.PI) / (W.period ?? 3.2) + (W.phase ?? 0)), 0, 1); o.open = [[0, v]]; try { return h0.draw(E, o, t, on, S); } finally { o.open = k0; } } }; }
    // stage.doors: { name: <door like plates_meta.doors> } — a door measured for ONE shot (demo / test shots; the episode's doors belong in
    //   plates_meta). Used only when the plate's meta has no door of that name.
    for (const ty of ["hinge", "rolldoor", "slidedoor", "shutter"]) if (OBJ[ty]) { const d0 = OBJ[ty]; OBJ[ty] = { ...d0, make: (g, o, id) => { const S = o._stage, sd = S && S.shot && S.shot.stage && S.shot.stage.doors; if (sd && typeof o.door === "string" && sd[o.door]) { const P = (data().plates = data().plates || {}), m = (P[S.plate] = P[S.plate] || {}); m.doors = m.doors || {}; if (!m.doors[o.door]) m.doors[o.door] = sd[o.door]; } return d0.make(g, o, id); } }; }
    // cam.sway: { roll? (deg, 0.5), period? (s, 7), heave? (px, 0: the picture rises and falls), phase? } — a deck rocking: the whole picture
    //   rolls slowly about the frame centre (it becomes cam.roll keys; the view zooms in just enough to keep the corners on the plate).
    // door_rack / porthole / food_lift are sorted with the actors (by their z) unless `layer: "back"` / `front: true` (mountShot's list of
    // sorted types is the core's; the flag is set here, after the objects are made)
    const SORT35 = new Set(["door_rack", "porthole", "food_lift"]);
    HOOKS.onMount("e035_sort", { post: (S) => { for (const ob of S.objs) if (SORT35.has(ob.o.type) && !ob.sortable && ob.o.layer !== "back" && !ob.o.front) ob.sortable = true; } });
    HOOKS.onMount("e035_sway", { post: (S) => { const st = S.shot.stage, C = st && st.cam, W = C && C.sway; if (!W) return;
      const per = W.period ?? 7, amp = W.roll ?? 0.5, ph = W.phase ?? 0, dur = S.shotDur || 4;
      if (C.roll == null && amp) { const K = []; for (let t = 0; t <= dur + 0.5; t += 0.1) K.push([+t.toFixed(2), +(amp * Math.sin((t * 2 * Math.PI) / per + ph)).toFixed(3)]); st.cam = { ...C, roll: K }; }
      if (W.heave) { const c0 = S.camMod; S.camMod = (c, t) => { if (c0) c0(c, t); c.y += W.heave * Math.sin((t * 2 * Math.PI) / per + ph + 1.2); }; } } });
  }
  // ---- H2-E035 engine pass B END (stage)
  // ---- H2-E035 engine pass C (2026-11-15) — guide/cast-items.md "Engine pass C (H2-E035 chef)": phone_ui app "music" (a music player)
  // and app "lock" (the lock screen), phone_ui `battery` / `lowBattery` on EVERY phone screen (chat and all apps), beam `kind: "phone"`
  // (a phone torch). Opt-in: a phone_ui without these fields, a beam without `kind` whose actor's phone has no `torch` are unchanged.
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const FNT = "Inter, 'Segoe UI', Arial, sans-serif";
    const geo = (o) => { const x = o.x ?? 1380, y = o.y ?? 560, w = o.w || 430, h = w * 2.02, L = x - w / 2, T = y - h / 2; return { x, y, w, h, L, T, sx: L + 18, sw: w - 36, sy: T + 18, sh: h - 36, k: w / 430 }; };
    const mkTxt = (s, a, p) => { const t = el("text", Object.assign({ "font-family": FNT }, a), p); t.textContent = s; return t; };
    // playing: true | false | [[t0, t1], …] (intervals) | [[t, bool], …] (keys, as the video app) → intervals from `a`
    const ivs = (v, a) => {
      if (v == null || v === true) return [[a, Infinity]];
      if (v === false || !Array.isArray(v) || !v.length) return [];
      if (typeof v[0][1] === "boolean") { const out = []; v.forEach((kk, i) => { if (kk[1]) out.push([Math.max(a, kk[0]), i + 1 < v.length ? v[i + 1][0] : Infinity]); }); return out; }
      return v.map((w) => [w[0], w[1] ?? Infinity]);
    };
    const inIv = (I, t) => I.some((w) => t >= w[0] && t < w[1]);
    const played = (I, a, t) => I.reduce((s, w) => s + Math.max(0, Math.min(t, w[1]) - Math.max(w[0], a)), 0);
    const fmt = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    // the standard status bar (same geometry as every phone_ui screen, so `battery` finds it)
    const statusBar = (G, P, col, time, sig) => {
      const { sx, sy, sw, k } = P;
      if (time) mkTxt(time, { x: sx + 34 * k, y: sy + 38 * k, "font-size": 22 * k, "font-weight": 700, fill: col }, G);
      el("rect", { x: sx + sw / 2 - 52 * k, y: sy + 12 * k, width: 104 * k, height: 28 * k, rx: 14 * k, fill: "#000" }, G);
      const bars = Array.from({ length: 4 }, (_, i) => el("rect", { x: sx + sw - 128 * k + i * 9 * k, y: sy + (34 - 6 - i * 4) * k, width: 6 * k, height: (6 + i * 4) * k, rx: 1, fill: col }, G));
      el("rect", { x: sx + sw - 82 * k, y: sy + 20 * k, width: 40 * k, height: 18 * k, rx: 5 * k, fill: "none", stroke: col, "stroke-width": 2.5 * k }, G);
      el("rect", { x: sx + sw - 78 * k, y: sy + 24 * k, width: 24 * k, height: 10 * k, rx: 2, fill: col }, G);
      return bars;
    };
    const sigAt = (o, t) => Math.round(Array.isArray(o.signal) ? o.signal.reduce((v, [tt, n]) => (t >= tt ? n : v), o.signal[0]?.[1] ?? 4) : o.signal ?? 4);
    // a notification card (lock screen list / music banner): notice = "text" | { title?, text, at?, until?, icon?: "battery" | "msg" | "bell", when? ("now") }
    const noticeCard = (G, P, n, y, dark) => {
      const { sx, sw, k } = P, N = typeof n === "string" ? { text: n } : n, C = el("g", { opacity: 0 }, G), h = N.title ? 92 * k : 72 * k;
      el("rect", { x: sx + 16 * k, y, width: sw - 32 * k, height: h, rx: 22 * k, fill: dark ? "#1d2433" : "#2a3448", opacity: 0.93 }, C);
      const ix = sx + 36 * k, iy = y + h / 2 - 22 * k, ic = N.icon || "bell", icol = ic === "battery" ? "#ff3b30" : ic === "msg" ? "#34c759" : "#8e96a3";
      el("rect", { x: ix, y: iy, width: 44 * k, height: 44 * k, rx: 11 * k, fill: icol }, C);
      if (ic === "battery") { el("rect", { x: ix + 8 * k, y: iy + 15 * k, width: 25 * k, height: 14 * k, rx: 3 * k, fill: "none", stroke: "#fff", "stroke-width": 2.4 * k }, C); el("rect", { x: ix + 34 * k, y: iy + 19 * k, width: 3 * k, height: 6 * k, rx: 1, fill: "#fff" }, C); el("rect", { x: ix + 11 * k, y: iy + 18 * k, width: 4 * k, height: 8 * k, fill: "#fff" }, C); }
      else if (ic === "msg") el("path", { d: `M${ix + 22 * k},${iy + 10 * k} C${ix + 34 * k},${iy + 10 * k} ${ix + 36 * k},${iy + 30 * k} ${ix + 22 * k},${iy + 30 * k} L${ix + 14 * k},${iy + 35 * k} L${ix + 15 * k},${iy + 28 * k} C${ix + 6 * k},${iy + 24 * k} ${ix + 9 * k},${iy + 10 * k} ${ix + 22 * k},${iy + 10 * k} Z`, fill: "#fff" }, C);
      else el("path", { d: `M${ix + 22 * k},${iy + 9 * k} C${ix + 31 * k},${iy + 9 * k} ${ix + 32 * k},${iy + 18 * k} ${ix + 32 * k},${iy + 26 * k} L${ix + 35 * k},${iy + 31 * k} L${ix + 9 * k},${iy + 31 * k} L${ix + 12 * k},${iy + 26 * k} C${ix + 12 * k},${iy + 18 * k} ${ix + 13 * k},${iy + 9 * k} ${ix + 22 * k},${iy + 9 * k} Z M${ix + 18 * k},${iy + 34 * k} L${ix + 26 * k},${iy + 34 * k}`, fill: "#fff", stroke: "#fff", "stroke-width": 2 * k }, C);
      const tx = ix + 60 * k, maxW = sw - 32 * k - 60 * k - 44 * k - 30 * k;
      const fit = (s, fs) => { let str = String(s || ""); while (str.length > 1 && textWidth(str, fs) > maxW) str = str.slice(0, -2) + "…"; return str; };
      if (N.title) { mkTxt(fit(N.title, 20 * k), { x: tx, y: y + 38 * k, "font-size": 20 * k, "font-weight": 700, fill: "#ffffff" }, C); mkTxt(fit(N.text, 19 * k), { x: tx, y: y + 68 * k, "font-size": 19 * k, fill: "#dfe5ef" }, C); }
      else mkTxt(fit(N.text, 20 * k), { x: tx, y: y + h / 2 + 7 * k, "font-size": 20 * k, "font-weight": 700, fill: "#ffffff" }, C);
      mkTxt(N.when || "now", { x: sx + sw - 34 * k, y: y + 34 * k, "font-size": 15 * k, fill: "#aab3c2", "text-anchor": "end" }, C);
      return { C, N };
    };
    const noticeDraw = (n, t, a0, slide) => { const na = n.N.at ?? a0, v = t >= na && (n.N.until == null || t < n.N.until) ? smooth(seg(t, na, na + 0.3)) : 0; n.C.setAttribute("opacity", f3(v)); n.C.setAttribute("transform", `translate(0,${f1((1 - v) * slide)})`); };
    // the base phone (body, case, hand) = the old chat phone with no messages; the app is painted over its screen
    const baseOf = (o) => ({ ...o, app: undefined, messages: [], notice: undefined, battery: undefined, lowBattery: undefined });
    const appLayer = (E, P, id, tag) => {
      const { sx, sy, sw, sh, k } = P, cpid = tag + (id != null ? String(id).replace(/[^\w-]/g, "_") + "_" : "") + Math.round(sx) + Math.round(sy), cp = el("clipPath", { id: cpid }, el("defs", {}, E.G));
      el("rect", { x: sx, y: sy, width: sw, height: sh, rx: 44 * k }, cp);
      E.G.setAttribute("data-layout-allow-overlap", ""); // painted over the base chat screen on purpose (hyperframes check: content_overlap)
      return { A: el("g", { "clip-path": `url(#${cpid})` }, E.G), cpid };
    };
    const grad = (defs, gid, cols, x2, y2) => { const lg = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: x2 ?? 0, y2: y2 ?? 1 }, defs); cols.forEach((c, i) => el("stop", { offset: i / Math.max(1, cols.length - 1), "stop-color": c }, lg)); return `url(#${gid})`; };

    const mk0 = OBJ.phone_ui.make, dr0 = OBJ.phone_ui.draw;
    // ================================================================ app "music"
    // phone_ui { app: "music", title ("Song"), artist, source? ("Party Mix": "PLAYING FROM" line), art? ("<insert id>") | artColors? ([c0,
    //   c1] soft gradient square, default warm orange → rose), bg? ([top, bottom]), len? (s, 214), pos? (s at `at`, 0), playing?: true |
    //   false | [[t0, t1], …] | [[t, bool], …] (default true; `paused: true` = false), device? ("PARTY SPEAKER": the connected pill; "" =
    //   none), accent? ("#4ade80" pill), thumb?: true | [[t0, t1]] (a stick thumb hovering over play; it taps at every play/pause change and
    //   at taps?: [t…]), notice? (a banner sliding down: "text" | { title, text, at, until, icon }), time, signal, battery, lowBattery, hold,
    //   color / case, x, y, w, at, front }
    const mkMusic = (g, o, id) => {
      const base = baseOf(o); o._c35 = base;
      const E = mk0(g, base, id), handG = o.hold ? E.G.children[E.G.children.length - 1] : null, P = geo(o), { sx, sy, sw, sh, k } = P;
      const { A, cpid } = appLayer(E, P, id, "mu35"), defs = el("defs", {}, A), M = { k };
      const bg = o.bg || ["#3b2442", "#0d0b12"];
      el("rect", { x: sx, y: sy, width: sw, height: sh, fill: grad(defs, cpid + "bg", bg) }, A);
      M.bars = statusBar(A, P, "#ffffff", o.time || "21:14");
      // header: chevron, PLAYING FROM / source, •••
      el("path", { d: `M${sx + 30 * k},${sy + 88 * k} L${sx + 42 * k},${sy + 100 * k} L${sx + 54 * k},${sy + 88 * k}`, fill: "none", stroke: "#fff", "stroke-width": 3.4 * k, "stroke-linecap": "round", "stroke-linejoin": "round" }, A);
      mkTxt("PLAYING FROM", { x: sx + sw / 2, y: sy + 84 * k, "font-size": 13 * k, "font-weight": 700, fill: "#c8c0d6", "text-anchor": "middle", "letter-spacing": 1.5 * k }, A);
      mkTxt(o.source || "Party Mix", { x: sx + sw / 2, y: sy + 106 * k, "font-size": 18 * k, "font-weight": 700, fill: "#ffffff", "text-anchor": "middle" }, A);
      mkTxt("•••", { x: sx + sw - 30 * k, y: sy + 100 * k, "font-size": 22 * k, fill: "#ffffff", "text-anchor": "end" }, A);
      // album art
      const ax = sx + 42 * k, ay = sy + 136 * k, aw = sw - 84 * k, acp = cpid + "art", ac = el("clipPath", { id: acp }, defs);
      el("rect", { x: ax, y: ay, width: aw, height: aw, rx: 18 * k }, ac);
      const AR = el("g", { "clip-path": `url(#${acp})` }, A);
      if (o.art) el("image", { href: (data().insertUrl || "assets/img/h2/inserts/{id}.jpg").replace("{id}", o.art), x: ax, y: ay, width: aw, height: aw, preserveAspectRatio: "xMidYMid slice" }, AR);
      else {
        const ac2 = o.artColors || ["#f2a65a", "#c8416e"];
        el("rect", { x: ax, y: ay, width: aw, height: aw, fill: grad(defs, cpid + "ag", ac2, 1, 1) }, AR);
        el("circle", { cx: ax + aw * 0.68, cy: ay + aw * 0.36, r: aw * 0.3, fill: "#ffffff", opacity: 0.16 }, AR);
        el("circle", { cx: ax + aw * 0.3, cy: ay + aw * 0.74, r: aw * 0.42, fill: ac2[1], opacity: 0.45 }, AR);
        el("circle", { cx: ax + aw * 0.68, cy: ay + aw * 0.36, r: aw * 0.14, fill: "#fff3e0", opacity: 0.35 }, AR);
      }
      el("rect", { x: ax, y: ay, width: aw, height: aw, rx: 18 * k, fill: "none", stroke: "#000", "stroke-opacity": 0.25, "stroke-width": 2 * k }, A);
      // title + artist + heart
      const ty = ay + aw + 54 * k, tmax = aw - 46 * k, tt = String(o.title || "Song"), tfs = Math.min(32 * k, tmax / Math.max(1, textWidth(tt, 1)));
      mkTxt(tt, { x: ax, y: ty, "font-size": tfs, "font-weight": 800, fill: "#ffffff" }, A);
      mkTxt(String(o.artist || ""), { x: ax, y: ty + 34 * k, "font-size": 22 * k, fill: "#c8c2d6" }, A);
      const hx = ax + aw - 16 * k, hy = ty - 10 * k;
      el("path", { d: `M${hx},${hy + 12 * k} C${hx - 22 * k},${hy - 3 * k} ${hx - 16 * k},${hy - 20 * k} ${hx},${hy - 9 * k} C${hx + 16 * k},${hy - 20 * k} ${hx + 22 * k},${hy - 3 * k} ${hx},${hy + 12 * k} Z`, fill: o.liked ? (o.accent || "#4ade80") : "none", stroke: o.liked ? "none" : "#ffffff", "stroke-width": 2.6 * k, "stroke-linejoin": "round" }, A);
      // progress bar + times
      const py = ty + 74 * k, px0 = ax, px1 = ax + aw;
      el("rect", { x: px0, y: py - 3 * k, width: aw, height: 6 * k, rx: 3 * k, fill: "#ffffff", opacity: 0.28 }, A);
      M.bar = el("rect", { x: px0, y: py - 3 * k, width: 0, height: 6 * k, rx: 3 * k, fill: "#ffffff" }, A);
      M.knob = el("circle", { cx: px0, cy: py, r: 8 * k, fill: "#ffffff" }, A);
      M.el = mkTxt("0:00", { x: px0, y: py + 30 * k, "font-size": 16 * k, fill: "#c8c2d6" }, A);
      M.rem = mkTxt("-0:00", { x: px1, y: py + 30 * k, "font-size": 16 * k, fill: "#c8c2d6", "text-anchor": "end" }, A);
      M.p = [px0, px1];
      // controls: shuffle, prev, PLAY / PAUSE, next, repeat
      const cx = sx + sw / 2, cy = py + 100 * k, gc = { fill: "none", stroke: "#bdb6cc", "stroke-width": 3 * k, "stroke-linecap": "round", "stroke-linejoin": "round" };
      const shx = cx - 160 * k; el("path", { d: `M${shx - 14 * k},${cy - 9 * k} L${shx - 4 * k},${cy - 9 * k} L${shx + 6 * k},${cy + 9 * k} L${shx + 14 * k},${cy + 9 * k} M${shx - 14 * k},${cy + 9 * k} L${shx - 4 * k},${cy + 9 * k} L${shx + 6 * k},${cy - 9 * k} L${shx + 14 * k},${cy - 9 * k} M${shx + 9 * k},${cy - 14 * k} L${shx + 14 * k},${cy - 9 * k} L${shx + 9 * k},${cy - 4 * k} M${shx + 9 * k},${cy + 4 * k} L${shx + 14 * k},${cy + 9 * k} L${shx + 9 * k},${cy + 14 * k}`, ...gc }, A);
      const rpx = cx + 160 * k; el("path", { d: `M${rpx - 14 * k},${cy + 2 * k} L${rpx - 14 * k},${cy - 8 * k} L${rpx + 12 * k},${cy - 8 * k} M${rpx + 7 * k},${cy - 13 * k} L${rpx + 12 * k},${cy - 8 * k} L${rpx + 7 * k},${cy - 3 * k} M${rpx + 14 * k},${cy - 2 * k} L${rpx + 14 * k},${cy + 8 * k} L${rpx - 12 * k},${cy + 8 * k} M${rpx - 7 * k},${cy + 3 * k} L${rpx - 12 * k},${cy + 8 * k} L${rpx - 7 * k},${cy + 13 * k}`, ...gc }, A);
      const pvx = cx - 92 * k, nxx = cx + 92 * k;
      el("path", { d: `M${pvx + 14 * k},${cy - 15 * k} L${pvx - 6 * k},${cy} L${pvx + 14 * k},${cy + 15 * k} Z M${pvx - 9 * k},${cy - 15 * k} L${pvx - 5 * k},${cy - 15 * k} L${pvx - 5 * k},${cy + 15 * k} L${pvx - 9 * k},${cy + 15 * k} Z`, fill: "#ffffff" }, A);
      el("path", { d: `M${nxx - 14 * k},${cy - 15 * k} L${nxx + 6 * k},${cy} L${nxx - 14 * k},${cy + 15 * k} Z M${nxx + 9 * k},${cy - 15 * k} L${nxx + 5 * k},${cy - 15 * k} L${nxx + 5 * k},${cy + 15 * k} L${nxx + 9 * k},${cy + 15 * k} Z`, fill: "#ffffff" }, A);
      M.btn = el("g", {}, A);
      el("circle", { cx, cy, r: 42 * k, fill: "#ffffff" }, M.btn);
      M.play = el("path", { d: `M${cx - 11 * k},${cy - 18 * k} L${cx + 20 * k},${cy} L${cx - 11 * k},${cy + 18 * k} Z`, fill: "#15121a", "stroke-linejoin": "round" }, M.btn);
      M.pause = el("path", { d: `M${cx - 14 * k},${cy - 17 * k} h${9 * k} v${34 * k} h${-9 * k} Z M${cx + 5 * k},${cy - 17 * k} h${9 * k} v${34 * k} h${-9 * k} Z`, fill: "#15121a" }, M.btn);
      M.ripple = el("circle", { cx, cy, r: 42 * k, fill: "none", stroke: "#ffffff", "stroke-width": 3 * k, opacity: 0 }, A);
      M.c = [cx, cy];
      // the connected-device pill (speaker glyph, name, 3 equaliser bars while playing)
      if (o.device !== "") {
        const dv = String(o.device || "PARTY SPEAKER").toUpperCase(), fs = 16 * k, pw = textWidth(dv, fs) + 92 * k, pyy = cy + 70 * k, pxx = cx - pw / 2, ac = o.accent || "#4ade80";
        el("rect", { x: pxx, y: pyy, width: pw, height: 38 * k, rx: 19 * k, fill: ac }, A);
        const gx = pxx + 22 * k, gy = pyy + 19 * k;
        el("rect", { x: gx - 7 * k, y: gy - 11 * k, width: 15 * k, height: 22 * k, rx: 4 * k, fill: "none", stroke: "#0d2b18", "stroke-width": 2.2 * k }, A);
        el("circle", { cx: gx + 0.5 * k, cy: gy + 3 * k, r: 4 * k, fill: "none", stroke: "#0d2b18", "stroke-width": 2 * k }, A);
        el("circle", { cx: gx + 0.5 * k, cy: gy - 6 * k, r: 1.5 * k, fill: "#0d2b18" }, A);
        mkTxt(dv, { x: gx + 18 * k, y: gy + 6 * k, "font-size": fs, "font-weight": 800, fill: "#0d2b18", "letter-spacing": 0.5 * k }, A);
        M.eq = [0, 1, 2].map((i) => el("rect", { x: pxx + pw - 34 * k + i * 7 * k, y: gy - 8 * k, width: 4 * k, height: 16 * k, rx: 1.5 * k, fill: "#0d2b18" }, A));
        M.eqBase = gy + 8 * k;
      }
      el("rect", { x: sx + sw / 2 - 66 * k, y: sy + sh - 18 * k, width: 132 * k, height: 6 * k, rx: 3 * k, fill: "#ffffff", opacity: 0.75 }, A);
      if (o.notice) M.notice = noticeCard(A, P, o.notice, sy + 50 * k, true);
      // the thumb (bold ink, round tip) hovering over play
      if (o.thumb) { M.thumb = el("g", { opacity: 0 }, E.G); M.thPath = el("path", { fill: "none", stroke: INK, "stroke-width": 30 * k, "stroke-linecap": "round" }, M.thumb); }
      M.I = ivs(o.paused ? false : o.playing, o.at || 0);
      M.taps = [...M.I.flatMap((w) => [w[0], w[1]]).filter((tt) => Number.isFinite(tt) && tt > (o.at || 0) + 0.05), ...(o.taps || [])];
      M.P = P;
      if (handG) E.G.appendChild(handG);
      E.mu35 = M; return E;
    };
    const drMusic = (E, o, t, on, S) => {
      dr0(E, o._c35 || o, t, on, S);
      const M = E.mu35, k = M.k, a = o.at || 0, len = o.len ?? 214, cur = Math.min(len, (o.pos || 0) + played(M.I, a, t)), pl = inIv(M.I, t) && cur < len;
      const u = cur / len, bx = lerp(M.p[0], M.p[1], u);
      M.bar.setAttribute("width", f1(Math.max(0, bx - M.p[0]))); M.knob.setAttribute("cx", f1(bx));
      M.el.textContent = fmt(cur); M.rem.textContent = "-" + fmt(len - cur);
      M.play.setAttribute("opacity", pl ? 0 : 1); M.pause.setAttribute("opacity", pl ? 1 : 0);
      if (M.eq) M.eq.forEach((r, i) => { const hh = pl ? (6 + 10 * Math.abs(Math.sin(t * (7 + i * 2.3) + i * 1.7))) * k : 4 * k; r.setAttribute("height", f1(hh)); r.setAttribute("y", f1(M.eqBase - hh)); });
      // a tap: the button dips, a ring spreads, the thumb tip presses onto it
      let press = 0, rip = -1;
      for (const tp of M.taps) { const d = t - tp; if (d > -0.14 && d < 0.2) press = Math.max(press, d < 0 ? 1 + d / 0.14 : 1 - d / 0.2); if (d >= 0 && d < 0.4) rip = d / 0.4; }
      const [cx, cy] = M.c, sc = 1 - 0.07 * press;
      M.btn.setAttribute("transform", press ? `translate(${f1(cx)},${f1(cy)}) scale(${f3(sc)}) translate(${f1(-cx)},${f1(-cy)})` : "");
      M.ripple.setAttribute("r", f1((42 + 30 * Math.max(0, rip)) * k)); M.ripple.setAttribute("opacity", rip >= 0 ? f3(0.7 * (1 - rip)) : 0);
      if (M.notice) noticeDraw(M.notice, t, a, -60 * k);
      if (M.thumb) {
        const vis = o.thumb === true || (Array.isArray(o.thumb) && o.thumb.some((w) => t >= w[0] && t < w[1]));
        M.thumb.setAttribute("opacity", vis ? 1 : 0);
        if (vis) { const P = M.P, hov = 1 - press, tx = cx + (22 + 6 * Math.sin(t * 2.1)) * hov * k, ty = cy + (30 + 4 * Math.sin(t * 1.7 + 1)) * hov * k, bx0 = P.sx + P.sw + 250 * k, by0 = cy + 330 * k; M.thPath.setAttribute("d", `M${f1(bx0)},${f1(by0)} C${f1(P.sx + P.sw + 90 * k)},${f1(cy + 120 * k)} ${f1(tx + 70 * k)},${f1(ty + 30 * k)} ${f1(tx)},${f1(ty)}`); }
      }
    };
    // ================================================================ app "lock"
    // phone_ui { app: "lock", time ("04:12": the big clock), date ("Saturday 14 June"), carrier? (status-bar left text, ""), wall?: [top,
    //   bottom] colours | wallpaper?: "<insert id>", notice? ("text" | { title, text, at, until, icon: "battery" | "msg" | "bell", when } |
    //   [ … ] — cards under the clock; with lowBattery and no notice: "Low Battery · N% battery remaining"; notice: false = none), torch?:
    //   true | [[t0, t1]] (the torch button lit white), battery, lowBattery, signal, hold, color / case, x, y, w, at, front }
    const mkLock = (g, o, id) => {
      const base = baseOf(o); o._c35 = base;
      const E = mk0(g, base, id), handG = o.hold ? E.G.children[E.G.children.length - 1] : null, P = geo(o), { sx, sy, sw, sh, k } = P;
      const { A, cpid } = appLayer(E, P, id, "lk35"), defs = el("defs", {}, A), K = { k };
      el("rect", { x: sx, y: sy, width: sw, height: sh, fill: grad(defs, cpid + "bg", o.wall || ["#22345a", "#0a0f1c"]) }, A);
      if (o.wallpaper) el("image", { href: (data().insertUrl || "assets/img/h2/inserts/{id}.jpg").replace("{id}", o.wallpaper), x: sx, y: sy, width: sw, height: sh, preserveAspectRatio: "xMidYMid slice", opacity: 0.85 }, A);
      else { el("circle", { cx: sx + sw * 0.85, cy: sy + sh * 0.72, r: sw * 0.55, fill: "#3a5a8a", opacity: 0.22 }, A); el("circle", { cx: sx + sw * 0.1, cy: sy + sh * 0.95, r: sw * 0.5, fill: "#1a2a48", opacity: 0.5 }, A); }
      K.bars = statusBar(A, P, "#ffffff", o.carrier || "");
      const lx = sx + sw / 2, ly = sy + 88 * k;
      el("path", { d: `M${lx - 8 * k},${ly - 2 * k} L${lx - 8 * k},${ly - 9 * k} A${8 * k},${8 * k} 0 0 1 ${lx + 8 * k},${ly - 9 * k} L${lx + 8 * k},${ly - 2 * k}`, fill: "none", stroke: "#fff", "stroke-width": 3 * k }, A);
      el("rect", { x: lx - 12 * k, y: ly - 3 * k, width: 24 * k, height: 18 * k, rx: 4 * k, fill: "#fff" }, A);
      mkTxt(o.date || "Saturday 14 June", { x: lx, y: sy + 148 * k, "font-size": 24 * k, "font-weight": 600, fill: "#e8edf6", "text-anchor": "middle" }, A);
      const tm = String(o.time || "04:12"), tfs = Math.min(112 * k, (sw - 40 * k) / Math.max(1, textWidth(tm, 1)));
      mkTxt(tm, { x: lx, y: sy + 258 * k, "font-size": tfs, "font-weight": 700, fill: "#ffffff", "text-anchor": "middle", "letter-spacing": -2 * k }, A);
      let ns = o.notice === false ? [] : o.notice == null ? [] : Array.isArray(o.notice) ? o.notice : [o.notice];
      if (o.notice == null && o.lowBattery) { const pc = Math.round(keyAt(o.battery, o.at || 0, 4)); ns = [{ title: "Low Battery", text: `${pc}% battery remaining`, icon: "battery" }]; }
      let ny = sy + 300 * k; K.ns = ns.map((n) => { const c = noticeCard(A, P, n, ny, false); ny += (c.N.title ? 92 : 72) * k + 12 * k; return c; });
      // torch + camera buttons, home bar
      const by = sy + sh - 84 * k, tx = sx + 62 * k, cx2 = sx + sw - 62 * k;
      K.tBg = el("circle", { cx: tx, cy: by, r: 32 * k, fill: "#000", opacity: 0.4 }, A);
      K.tIc = el("path", { d: `M${tx - 7 * k},${by - 16 * k} L${tx + 7 * k},${by - 16 * k} L${tx + 7 * k},${by - 9 * k} L${tx + 4 * k},${by - 3 * k} L${tx + 4 * k},${by + 16 * k} L${tx - 4 * k},${by + 16 * k} L${tx - 4 * k},${by - 3 * k} L${tx - 7 * k},${by - 9 * k} Z M${tx},${by + 2 * k} L${tx},${by + 7 * k}`, fill: "none", stroke: "#fff", "stroke-width": 2.6 * k, "stroke-linejoin": "round", "stroke-linecap": "round" }, A);
      el("circle", { cx: cx2, cy: by, r: 32 * k, fill: "#000", opacity: 0.4 }, A);
      el("path", { d: `M${cx2 - 15 * k},${by - 8 * k} L${cx2 - 7 * k},${by - 8 * k} L${cx2 - 4 * k},${by - 13 * k} L${cx2 + 4 * k},${by - 13 * k} L${cx2 + 7 * k},${by - 8 * k} L${cx2 + 15 * k},${by - 8 * k} L${cx2 + 15 * k},${by + 12 * k} L${cx2 - 15 * k},${by + 12 * k} Z`, fill: "none", stroke: "#fff", "stroke-width": 2.6 * k, "stroke-linejoin": "round" }, A);
      el("circle", { cx: cx2, cy: by + 2 * k, r: 5.5 * k, fill: "none", stroke: "#fff", "stroke-width": 2.6 * k }, A);
      el("rect", { x: sx + sw / 2 - 66 * k, y: sy + sh - 18 * k, width: 132 * k, height: 6 * k, rx: 3 * k, fill: "#ffffff", opacity: 0.8 }, A);
      if (handG) E.G.appendChild(handG);
      E.lk35 = K; return E;
    };
    const drLock = (E, o, t, on, S) => {
      dr0(E, o._c35 || o, t, on, S);
      const K = E.lk35, a = o.at || 0;
      K.ns.forEach((n, i) => noticeDraw(n, t, a + 0.3 + i * 0.25, -24 * K.k));
      const tOn = o.torch === true || (Array.isArray(o.torch) && o.torch.some((w) => t >= w[0] && t < w[1]));
      K.tBg.setAttribute("fill", tOn ? "#ffffff" : "#000"); K.tBg.setAttribute("opacity", tOn ? 0.95 : 0.4); K.tIc.setAttribute("stroke", tOn ? "#15181e" : "#ffffff");
    };
    OBJ.phone_ui.make = (g, o, id) => (o.app === "music" ? mkMusic(g, o, id) : o.app === "lock" ? mkLock(g, o, id) : mk0(g, o, id));
    OBJ.phone_ui.draw = (E, o, t, on, S) => {
      if (E.mu35) drMusic(E, o, t, on, S); else if (E.lk35) drLock(E, o, t, on, S); else dr0(E, o, t, on, S);
      if (E.mu35 || E.lk35) { const sig = sigAt(o, t), B = (E.mu35 || E.lk35).bars; B.forEach((b, i) => b.setAttribute("opacity", i < sig ? 1 : 0.3)); }
    };

    // ================================================================ battery on every phone screen
    // phone_ui `battery: pct | [[t, pct], …]` (+ `lowBattery?: true | false`, default pct ≤ 20) — each status bar shows the level: the
    // battery icon filled to pct, "N%" left of it (the signal bars move left); low = icon + figure in red (#ff3b30). Chat and every app.
    {
      const mkB = OBJ.phone_ui.make, drB = OBJ.phone_ui.draw;
      OBJ.phone_ui.make = (g, o, id) => {
        if (o.battery == null) return mkB(g, o, id);
        const kids = () => Array.from(g.children || g.childNodes || []), n0 = kids().length, E = mkB(g, o, id), P = geo(o), { sx, sy, sw, k } = P, near = (a, b) => Math.abs(a - b) < 0.6;
        const fresh = kids().slice(n0), rects = [], texts = [];
        const walk = (n) => { if (n.tagName === "rect") rects.push(n); else if (n.tagName === "text") texts.push(n); for (const c of Array.from(n.children || [])) walk(c); };
        fresh.forEach(walk);
        const num = (n, a) => +n.getAttribute(a);
        const outs = rects.filter((r) => r.getAttribute("fill") === "none" && near(num(r, "x"), sx + sw - 82 * k) && near(num(r, "y"), sy + 20 * k) && near(num(r, "width"), 40 * k));
        const fills = rects.filter((r) => near(num(r, "x"), sx + sw - 78 * k) && near(num(r, "y"), sy + 24 * k) && near(num(r, "height"), 10 * k));
        rects.filter((r) => near(num(r, "width"), 6 * k) && num(r, "x") > sx + sw - 129 * k && num(r, "x") < sx + sw - 99 * k && num(r, "y") < sy + 40 * k).forEach((r) => r.setAttribute("x", f1(num(r, "x") - 56 * k)));
        texts.filter((x) => x.getAttribute("text-anchor") === "end" && near(num(x, "x"), sx + sw - 140 * k)).forEach((x) => x.setAttribute("x", f1(num(x, "x") - 56 * k)));
        const B = { k, outs: outs.map((r) => ({ r, col: r.getAttribute("stroke") || "#ffffff", txt: mkTxt("", { x: sx + sw - 90 * k, y: sy + 37 * k, "font-size": 19 * k, "font-weight": 700, fill: r.getAttribute("stroke") || "#ffffff", "text-anchor": "end" }, r.parentNode) })), fills: fills.map((r) => ({ r, col: r.getAttribute("fill") })) };
        if (E) E.bat35 = B;
        return E;
      };
      OBJ.phone_ui.draw = (E, o, t, on, S) => {
        drB(E, o, t, on, S);
        const B = E && E.bat35; if (!B) return;
        const pct = clamp(Math.round(keyAt(o.battery, t, 100)), 0, 100), low = o.lowBattery ?? pct <= 20, red = "#ff3b30";
        B.outs.forEach((x) => { x.r.setAttribute("stroke", low ? red : x.col); x.txt.textContent = pct + "%"; x.txt.setAttribute("fill", low ? red : x.col); });
        B.fills.forEach((x, i) => { x.r.setAttribute("width", f1(Math.max(3, 32 * pct / 100) * B.k)); x.r.setAttribute("fill", low ? red : (B.outs[0] && B.outs[i] ? B.outs[i].col : x.col)); });
      };
    }

    // ================================================================ beam `kind: "phone"` — a phone torch
    // beam { follow, kind: "phone", hand?, aim? | angle? (deg below level, 12), len? (300), spread? (150: short, wide), until… } — from the
    // actor's hand, a short wide soft cool-white cone + a small bloom at the phone; it is lit only while the held phone's `torch` is (true
    // or [[t0, t1]] intervals; no `torch` field = always). Also implied (no `kind` needed) when the actor holds a phone with `torch` set.
    {
      const bm = OBJ.beam.make, bd = OBJ.beam.draw;
      OBJ.beam.draw = (E, o, t, on, S) => {
        const A = S && S.actors[o.follow], pr = A && A.cur && A.cur.prop, prO = pr && typeof pr === "object" ? pr : null;
        const isPh = o.kind === "phone" || (o.kind == null && prO && prO.type === "phone" && prO.torch);
        if (!isPh) return bd(E, o, t, on, S);
        if (!E.ph35) { E.ph35 = { bloom: el("circle", { r: 8, fill: "#ffffff", opacity: 0 }, E.p.parentNode), halo: el("circle", { r: 22, fill: "#f4f8ff", opacity: 0 }, E.p.parentNode) }; Array.from(E.gr.children).forEach((s, i) => { s.setAttribute("stop-color", "#f4f8ff"); s.setAttribute("stop-opacity", i ? 0 : 0.5); }); }
        const hand = o.hand ?? (prO && prO.hand != null ? prO.hand : 1);
        bd(E, { ...o, from: o.from || "hand", hand, len: o.len || 300, spread: o.spread || 150, angle: o.angle ?? 12 }, t, on, S);
        const tv = prO && prO.type === "phone" && prO.torch != null ? prO.torch === true || (Array.isArray(prO.torch) && prO.torch.some((w) => t >= w[0] && t < w[1])) : true;
        const lit = on && tv && A && A.handPx;
        E.p.setAttribute("opacity", lit ? 1 : 0);
        if (lit) { const f = A.cur.face, sc = (A.s || scaleAt(S.plate, A.cur.y)) * (A.spec.height || 1), hp = A.handPx[hand] || A.handPx[1], x = hp[0] + f * 6 * sc, y = hp[1]; [E.ph35.bloom, E.ph35.halo].forEach((c, i) => { c.setAttribute("cx", f1(x)); c.setAttribute("cy", f1(y)); c.setAttribute("r", f1((i ? 9 : 3) * sc)); c.setAttribute("opacity", i ? 0.35 : 0.95); }); }
        else { E.ph35.bloom.setAttribute("opacity", 0); E.ph35.halo.setAttribute("opacity", 0); }
      };
      void bm;
    }
  }
  // ---- H2-E035 engine pass C END (stage)