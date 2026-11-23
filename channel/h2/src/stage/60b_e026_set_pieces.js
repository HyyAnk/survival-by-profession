  // ==== H2-E026 SET PIECES BEGIN
  // ================================================================ H2-E026 (sculptor, Kingsford Exhibition Centre, 2026-11-03)
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E026 set pieces)". Objects (all additive, nothing earlier changes):
  //   stone (granite boulder + the sword in its slot: strain, pull, brass stud; paint:false over a painted boulder),
  //   glass_case (the First on its stand; smash → glass_burst; taken), walker (the 12 m steel giant: stays, release, the fall,
  //   dust, crush, fallen + riders on its back; side view, and `view: "top"` through the glass floor with its own packed dead),
  //   lift_car (glass lift: doors, button, travel, riders, grey fingers at the doors), cradle (window-cleaning cradle: parked,
  //   drop, jam, crooked, saw; riders), glass_string, belt_sander (+ sparks `from` / `dir` / `t0` / `t1`), phone_cord, shackle
  //   (close-up release shackle on a catwalk), lock_gate (lock gates with the walkway on top) + plunge (a body / a bin hitting
  //   water), wall_paint (brush text on a wall quad), mural_helmet, banner, wheelie_bin + current (flood water), blade_piece.
  {
    let N26 = 0; const id26 = (p) => `e26${p}${++N26}`;
    const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
    const MU = 57; // rig units per metre (a person = 100 units ≈ 1.75 m)
    const kv = (v, t, d0) => (v == null ? d0 : v === true ? 1 : v === false ? 0 : typeof v === "number" ? v : keyAt(v, t, d0));
    const pth = (par, d, fill, w, extra) => el("path", { d, fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 3, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par);
    function adopt(E, o, S) { if (E._ad || !S) return; E._ad = true; if (o.layer === "back") return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
    function toFront(g, o) { const S = o._stage; if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g); }
    const tlist = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
    const sOf = (o, S, y) => o.s || scaleAt(S.plate, y ?? o.y) * (o.scale || 1);
    const blob = (P) => { const n = P.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let d = `M${P2(m(P[n - 1], P[0]))}`; for (let i = 0; i < n; i++) d += ` Q${P2(P[i])} ${P2(m(P[i], P[(i + 1) % n]))}`; return d + " Z"; };
    const inPoly = (P, q) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > q[1]) !== (P[j][1] > q[1]) && q[0] < ((P[j][0] - P[i][0]) * (q[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    const ptOf = (S, v, t) => { if (Array.isArray(v)) return v; if (v && v.actor && S.actors[v.actor] && S.actors[v.actor].handPx) return S.actors[v.actor].handPx[v.hand ?? 1]; if (v && v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t); return null; };
    const clipRect = (par, x, y, w, h) => { const id = id26("c"), cp = el("clipPath", { id }, el("defs", {}, par)); el("rect", { x, y, width: w, height: h }, cp); return `url(#${id})`; };
    const clipPathD = (par, d) => { const id = id26("c"), cp = el("clipPath", { id }, el("defs", {}, par)); el("path", { d }, cp); return `url(#${id})`; };
    const star = (cx, cy, r0, r1, n, rot) => { let d = ""; for (let i = 0; i < n; i++) { const a = rot + (i / n) * 6.283; d += `M${f1(cx + Math.cos(a) * r0)},${f1(cy + Math.sin(a) * r0)} L${f1(cx + Math.cos(a) * r1)},${f1(cy + Math.sin(a) * r1)} `; } return d; };
    const plateUrl = (S) => (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", S.plate);
    // a piece of the plate itself over a polygon (stage px): the painted boulder's front edge in front of the sword
    function plateCut(par, S, poly) { const g = el("g", { "clip-path": clipPathD(par, polyD(poly)) }, par); el("image", { href: plateUrl(S), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, g); return g; }

    // ---------------------------------------------------------------- the sword (the Stone sword and the First look alike)
    // rig units, origin = the middle of the cross guard, blade DOWN (+y): blade 46 (≈ 0.8 m), grip + pommel 16 above.
    // op: { from: u (a snapped piece: the blade starts at u units below the guard, jagged), to: u (the blade stops at u, jagged:
    // the half still in the hand), hilt: false, crack: true (the First's hairline crack by the guard), tape: true (black tape by
    // the guard, Day 51) }
    // The rig's sword kit (H.SWORD.swordShape, rig.js "H2-E026 sword kit") draws the same sword everywhere: used when present.
    const SWB26 = () => (H.SWORD ? H.SWORD.SWB : 46);
    function swordArt(G, op) {
      op = op || {};
      // the whole sword = the shared rig prop (exactly the held one); a snapped piece = the kit's shape with piece: true
      if (!((op.from || 0) > 0) && H.PROPS && H.PROPS.sword) { H.PROPS.sword(G, { type: "sword", style: op.style || "stone", cracked: !!op.crack, tape: !!op.tape }); return; }
      if (H.SWORD && H.SWORD.swordShape) { H.SWORD.swordShape(G, { style: op.style || "stone", cracked: !!op.crack, tape: !!op.tape, piece: (op.from || 0) > 0 }, {}); return; }
      const L = 46, w = 2.3, a = op.from || 0, b = op.to;
      let P;
      if (a > 0) P = [[-w, a - 0.4], [-0.6, a + 1.0], [0.8, a - 0.6], [w, a + 1.2], [w, L - 6], [0, L], [-w, L - 6]];
      else if (b != null) P = [[-w, 2], [w, 2], [w, b - 0.4], [0.6, b + 1.0], [-0.8, b - 0.6], [-w, b + 1.1]];
      else P = [[-w, 2], [w, 2], [w, L - 6], [0, L], [-w, L - 6]];
      pth(G, polyD(P), "#dde3e7", 1.5);
      const y0 = Math.max(a + 1.6, 3.5), y1 = b != null ? b - 1.6 : L - 9;
      if (y1 > y0) { pth(G, `M0,${f1(y0)} L0,${f1(y1)}`, null, 0, { stroke: "#9aa3aa", "stroke-width": 0.9 }); pth(G, `M${-w + 0.75},${f1(y0)} L${-w + 0.75},${f1(y1)}`, null, 0, { stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.85 }); }
      if (a > 0 || op.hilt === false) return;
      if (op.tape) pth(G, "M-2.6,2 L2.6,2 L2.6,6.5 L-2.6,6.5 Z", "#1b1c1e", 1);
      if (op.crack) pth(G, "M-0.6,2.6 L0.5,4.4 L-0.3,6.2 L0.4,7.4", null, 0, { stroke: "#3e464c", "stroke-width": 0.55 });
      pth(G, "M-9,-1.7 L9,-1.7 L10.6,0 L9,1.7 L-9,1.7 L-10.6,0 Z", "#7c868d", 1.4);
      pth(G, "M-1.8,-1.7 L1.8,-1.7 L1.55,-12.2 L-1.55,-12.2 Z", "#5a3a22", 1.3);
      pth(G, "M-1.7,-4.2 L1.7,-5.4 M-1.65,-7.2 L1.65,-8.4 M-1.6,-10.1 L1.6,-11.2", null, 0, { stroke: "#2e1c10", "stroke-width": 0.7 });
      pth(G, circ(0, -14.2, 2.5), "#8a9399", 1.3);
      pth(G, circ(-0.7, -14.9, 0.7), "#e8edf0", 0);
    }

    // ---------------------------------------------------------------- stone: the granite boulder holding the sword
    // { type: "stone", id, x, y (ground under the boulder's middle), s?, face? (1: the shadow side + brass stud on the right),
    //   w? (m, 1.5), h? (m, 0.85: top ≈ 48 units = the sword kit's `sword_pull` guard height), color?, sword?: true | false (false:
    //   the kit's `sword_free` + the actor's held sword are the sword, the Stone only hides the buried blade), crack?, expose? (blade
    //   units above the slot, 7),
    //   strain?: [[t0, t1]] (a big pull that does not move it: the hilt judders), pull?: { at, dur? (1.2), actor?, handoff? }
    //   (the blade slides up out of the slot; with `actor` it is gone at at + dur: the actor's own `sword` prop takes over),
    //   stud?: t | [t…] (the brass stud is stamped: it sinks, a click flash), paint?: false (the plate paints the boulder: only
    //   the sword, cut at `slotAt: [x, y]` stage px; `poly` = a plate cut-out over the blade foot), seed?, z? }
    // Sorted with the actors at y. Points: grip (the hilt, for `grip: { obj }`), stud, slot, top (where Ray lies across it).
    function stoneLocal(o, S) {
      const kx = (o.w ?? 1.5) / 1.6, ky = (o.h ?? 0.85) / 1.1, s = sOf(o, S), f = o.face || 1;
      let sl = o.slot || [-2 * kx, -55 * ky];
      if (o.slotAt) sl = [(o.slotAt[0] - o.x) / (f * s), (o.slotAt[1] - o.y) / s];
      const ex = o.expose ?? 7;
      return { kx, ky, s, f, sl, ex, guardY: sl[1] - ex, travel: SWB26() - ex + 6 };
    }
    function stoneSword(o, t, L) {
      const P = o.pull; let u = 0, gone = o.sword === false;
      if (P) { const a = P.at ?? 0, d = P.dur ?? 1.2; u = smooth(seg(t, a, a + d)); if ((P.actor || P.handoff) && P.handoff !== false && t >= a + d) gone = true; }
      let dx = 0, dy = 0;
      if (inRanges(o.strain, t) || (P && t >= (P.at ?? 0) - 0.3 && t < (P.at ?? 0) + 0.12)) { dx = 0.55 * Math.sin(t * 43) + 0.3 * Math.sin(t * 71); dy = -0.4 * Math.abs(Math.sin(t * 29)); }
      return { dx, dy: dy - L.travel * u, u, gone };
    }
    function makeStone(g, o) {
      const S = o._stage, L = stoneLocal(o, S), E = { L }, r = rng(hash("e26stone" + (o.seed ?? 0))), K = (x, y) => [x * L.kx, y * L.ky];
      E.G = el("g", {}, g);
      const col = o.color || "#8f918d", top = shadeHex(col, 1.2), sl = L.sl;
      if (o.paint !== false) {
        el("ellipse", { cx: 0, cy: 1, rx: 52 * L.kx, ry: 4.5, fill: "#000", opacity: 0.28 }, E.G);
        const out = [[-46, 0], [-48.5, -13], [-45, -31], [-37, -46], [-23, -57], [-6, -62.5], [11, -61.5], [27, -56], [39, -45], [46, -29], [48, -13], [46.5, 0]].map(([x, y]) => K(x, y));
        const od = blob(out);
        pth(E.G, od, col, 0);
        const sh = el("g", { "clip-path": clipPathD(E.G, od) }, E.G);
        pth(sh, blob([[-40, -40], [-24, -55], [-6, -61], [12, -60], [28, -54], [42, -42], [24, -43.5], [5, -41.5], [-15, -42.5], [-30, -41]].map(([x, y]) => K(x, y))), top, 0);
        pth(sh, blob([[26, -50], [44, -40], [52, -20], [50, 4], [30, 4], [33, -18], [31, -36]].map(([x, y]) => K(x, y))), shadeHex(col, 0.76), 0);
        pth(sh, blob([[-52, -30], [-40, -42], [-34, -30], [-37, -8], [-30, 4], [-52, 4]].map(([x, y]) => K(x, y))), shadeHex(col, 0.9), 0);
        pth(sh, `M${P2(K(-38, -42))} Q${P2(K(-26, -42))} ${P2(K(-12, -42.5))} Q${P2(K(6, -42.2))} ${P2(K(24, -44))} Q${P2(K(34, -45))} ${P2(K(40, -41))}`, null, 0, { stroke: shadeHex(col, 0.62), "stroke-width": 1.4 });
        let d1 = "", d2 = "";
        for (let i = 0; i < 120; i++) { const q = K(-46 + r() * 94, -60 + r() * 58); if (!inPoly(out, q)) continue; const rr = 0.45 + r() * 0.85; if (r() < 0.55) d1 += circ(q[0], q[1], rr); else d2 += circ(q[0], q[1], rr * 0.8); }
        pth(sh, d1, "#5d5f5c", 0, { opacity: 0.75 }); pth(sh, d2, "#e2e3df", 0, { opacity: 0.8 });
        pth(sh, `M${P2(K(-30, -10))} L${P2(K(-24, -19))} L${P2(K(-25.5, -28))} M${P2(K(10, -6))} L${P2(K(15, -16))} L${P2(K(21, -20))} M${P2(K(-14, -50))} L${P2(K(-9, -47))}`, null, 0, { stroke: "#45474a", "stroke-width": 1.3 });
        pth(E.G, od, "none", 3.2);
        // the slot: a dark slit on the top face (the blade goes in at its middle)
        pth(E.G, `M${f1(sl[0] - 5.2)},${f1(sl[1])} a5.2,1.7 0 1,0 10.4,0 a5.2,1.7 0 1,0 -10.4,0 Z`, "#232423", 0.9);
        // the brass stud at the foot (front, right)
        E.studAt = K(25, -6.5);
        E.stud = el("g", {}, E.G);
        pth(E.stud, circ(E.studAt[0], E.studAt[1], 3.3), "#5d4818", 1.2);
        pth(E.stud, circ(E.studAt[0], E.studAt[1], 2.3), "#cfa43c", 0.9);
        pth(E.stud, circ(E.studAt[0] - 0.7, E.studAt[1] - 0.8, 0.75), "#f6e39a", 0);
        E.click = pth(E.G, "M0,0", null, 0, { stroke: "#fff3b8", "stroke-width": 1.1, opacity: 0 });
      }
      // the sword, cut at the slot line
      E.sw = el("g", { "clip-path": clipRect(E.G, -90, -600, 180, 600 + sl[1] + 0.15) }, E.G);
      E.swi = el("g", {}, E.sw); swordArt(E.swi, { style: o.style || "stone", crack: o.crack, tape: o.tape });
      if (o.paint !== false) { // the slot's front lip in front of the blade foot
        pth(E.G, `M${f1(sl[0] - 5.4)},${f1(sl[1] + 0.05)} Q${f1(sl[0])},${f1(sl[1] + 2.5)} ${f1(sl[0] + 5.4)},${f1(sl[1] + 0.05)} L${f1(sl[0] + 5.6)},${f1(sl[1] + 1.4)} Q${f1(sl[0])},${f1(sl[1] + 3.8)} ${f1(sl[0] - 5.6)},${f1(sl[1] + 1.4)} Z`, top, 0);
        pth(E.G, `M${f1(sl[0] - 5.4)},${f1(sl[1] + 0.05)} Q${f1(sl[0])},${f1(sl[1] + 2.5)} ${f1(sl[0] + 5.4)},${f1(sl[1] + 0.05)}`, null, 0, { stroke: INK, "stroke-width": 0.9 });
      }
      E.grit = Array.from({ length: 10 }, () => ({ e: pth(E.G, "M0,0", "#cfcac0", 0.5, { opacity: 0 }), a: -Math.PI / 2 + (r() - 0.5) * 2.2, v: 6 + r() * 9, ph: r() }));
      if (o.paint === false && o.poly) E.occ = plateCut(g, S, o.poly);
      return E;
    }
    function drawStone(E, o, t, on, S) {
      adopt(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (E.occ) E.occ.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const L = E.L, W = stoneSword(o, t, L), sl = L.sl;
      E.G.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y)}) scale(${(L.f * L.s).toFixed(4)},${L.s.toFixed(4)})`);
      E.sw.setAttribute("opacity", W.gone ? 0 : 1);
      E.swi.setAttribute("transform", `translate(${f1(sl[0] + W.dx)},${f1(L.guardY + W.dy)})`);
      if (E.stud) {
        let pr = 0, fl = -1; for (const a of tlist(o.stud)) { const tau = t - a; if (tau >= 0 && tau < 0.45) pr = Math.max(pr, tau < 0.06 ? tau / 0.06 : 1 - (tau - 0.06) / 0.39); if (tau >= 0 && tau < 0.25) fl = tau; }
        E.stud.setAttribute("transform", `translate(0,${f1(1.5 * pr)})`);
        if (fl >= 0) { E.click.setAttribute("d", star(E.studAt[0], E.studAt[1] - 1, 4 + fl * 14, 7 + fl * 26, 7, 0.3)); E.click.setAttribute("opacity", (1 - fl / 0.25).toFixed(3)); E.click.setAttribute("stroke-width", f1(1.4 - fl * 2)); } else E.click.setAttribute("opacity", 0);
      }
      const P = o.pull, tau = P ? t - (P.at ?? 0) : -1, gd = P ? (P.dur ?? 1.2) : 1;
      E.grit.forEach((p) => {
        const k = tau - p.ph * gd * 0.8; if (!(k >= 0 && k < 0.6 && tau < gd + 0.3)) { p.e.setAttribute("opacity", 0); return; }
        const x = sl[0] + Math.cos(p.a) * p.v * k * 2.2, y = sl[1] - 1 + Math.sin(p.a) * p.v * k * 2.2 + 30 * k * k;
        p.e.setAttribute("d", circ(x, y, 0.55)); p.e.setAttribute("opacity", (1 - k / 0.6).toFixed(3));
      });
    }
    function stonePoint(E, o, name, t, S) {
      const L = E.L || stoneLocal(o, S), W = stoneSword(o, t, L), st = (q) => [o.x + L.f * L.s * q[0], o.y + L.s * q[1]];
      if (name === "stud") return st(E.studAt || [25 * L.kx, -6.5 * L.ky]);
      if (name === "slot") return st(L.sl);
      if (name === "top") return st([0, -60 * L.ky]);
      return st([L.sl[0] + W.dx, L.guardY + W.dy - 7]);
    }
    OBJ.stone = { make: (g, o) => makeStone(g, o), draw: (E, o, t, on, S) => drawStone(E, o, t, on, S), point: (E, o, name, t, S) => stonePoint(E, o, name, t, S),
      gripPt: (o, t, S) => { const ob = S.objs.find((x) => x.o === o); return stonePoint(ob ? ob.E : {}, o, "grip", t, S); } };

    // ---------------------------------------------------------------- glass_case: the tall display case holding the First
    // { type: "glass_case", id, x, y (floor under the front face's middle), s?, face? (1: the side face on the right), sword?:
    //   true|false, crack?: true (default: the First has its hairline crack), smash?: t (the front + side glass burst: crumbs fly,
    //   jagged shards stay in the frame), from?: [x, y] (the struck point; default the front pane's lower right), taken?: t (the
    //   sword is gone from its stand: the actor's prop takes over), lit?: true (a soft spotlight on the sword), z? }
    // ≈ 2.1 m tall (plinth 0.85 m + glass box 1.25 m), 0.7 m wide. Points: grip (the hilt), pane (front pane centre), top.
    const GC = { W: 20, PH: 48, TOP: 119, dx: 14, dy: -9, swX: 7, guard: -101 };
    function makeCase(g, o) {
      const S = o._stage, s = sOf(o, S), f = o.face || 1, E = { s, f }, { W, PH, TOP, dx, dy } = GC;
      E.G = el("g", {}, g);
      el("ellipse", { cx: 7, cy: 1, rx: 30, ry: 3.5, fill: "#000", opacity: 0.3 }, E.G);
      pth(E.G, `M${-W},0 L${W},0 L${W},${-PH} L${-W},${-PH} Z`, "#2b2f36", 2.6);
      pth(E.G, `M${W},0 L${W + dx},${dy} L${W + dx},${dy - PH} L${W},${-PH} Z`, "#1d2026", 2.4);
      pth(E.G, `M${-W},${-PH} L${W},${-PH} L${W + dx},${dy - PH} L${-W + dx},${dy - PH} Z`, "#59616b", 2.2);
      pth(E.G, `M${-W + 4},-6 L${W - 4},-6`, null, 0, { stroke: "#3d434b", "stroke-width": 1.4 });
      if (o.lit !== false) { const gid = id26("gl"), gr = el("radialGradient", { id: gid }, el("defs", {}, E.G)); el("stop", { offset: 0, "stop-color": "#fff4d6", "stop-opacity": 0.55 }, gr); el("stop", { offset: 1, "stop-color": "#fff4d6", "stop-opacity": 0 }, gr); el("ellipse", { cx: GC.swX, cy: -84, rx: 22, ry: 40, fill: `url(#${gid})` }, E.G); }
      // back edges seen through the glass
      pth(E.G, `M${-W + dx},${dy - PH} L${-W + dx},${dy - TOP} L${W + dx},${dy - TOP} M${-W + dx},${dy - PH} L${W + dx},${dy - PH}`, null, 0, { stroke: "#7d878e", "stroke-width": 1.1 });
      // the stand + the sword upright on its point
      pth(E.G, `M${GC.swX - 5},${-PH - 4} L${GC.swX + 5},${-PH - 4} L${GC.swX + 4},${-PH - 8.5} L${GC.swX - 4},${-PH - 8.5} Z`, "#15171a", 1.2);
      E.sword = el("g", { transform: `translate(${GC.swX},${GC.guard})` }, E.G); swordArt(E.sword, { style: o.style || "first", crack: o.crack !== false, tape: o.tape });
      // glass: front, side, top + steel edges + reflections
      E.glass = el("g", {}, E.G);
      pth(E.glass, `M${-W + dx},${dy - TOP} L${W + dx},${dy - TOP} L${W},${-TOP} L${-W},${-TOP} Z`, "#d8eef4", 0, { "fill-opacity": 0.26 });
      pth(E.glass, `M${W},${-PH} L${W + dx},${dy - PH} L${W + dx},${dy - TOP} L${W},${-TOP} Z`, "#cfe8f0", 0, { "fill-opacity": 0.2 });
      pth(E.glass, `M${-W},${-PH} L${W},${-PH} L${W},${-TOP} L${-W},${-TOP} Z`, "#cfe8f0", 0, { "fill-opacity": 0.13 });
      pth(E.glass, `M${-W + 3},${-PH - 10} L${-W + 9},${-PH - 10} L${-W + 22},${-TOP + 4} L${-W + 16},${-TOP + 4} Z M${-W + 12},${-PH - 4} L${-W + 14.5},${-PH - 4} L${-W + 27},${-TOP + 4} L${-W + 24.5},${-TOP + 4} Z M${W + 3},${-PH - 16} L${W + 6},${dy - PH - 18} L${W + 10},${dy - TOP + 16} L${W + 7},${-TOP + 14} Z`, "#ffffff", 0, { opacity: 0.3 });
      pth(E.glass, `M${-W},${-PH} L${-W},${-TOP} L${W},${-TOP} L${W},${-PH} M${W},${-TOP} L${W + dx},${dy - TOP} L${W + dx},${dy - PH} M${-W},${-TOP} L${-W + dx},${dy - TOP} L${W + dx},${dy - TOP}`, null, 0, { stroke: "#9aa5ac", "stroke-width": 1.6 });
      pth(E.G, `M${-W},0 L${-W},${-TOP} L${-W + dx},${dy - TOP} L${W + dx},${dy - TOP} L${W + dx},${dy} L${W},0 Z`, "none", 2.4);
      // what stays after the burst: jagged teeth in the frame
      E.shards = el("g", { opacity: 0 }, E.G);
      const r = rng(hash("e26case" + (o.seed ?? 0)));
      let d = `M${-W},${-TOP}`; for (let x = -W; x < W; x += 5) d += ` L${f1(x + 2.5)},${f1(-TOP + 3 + r() * 8)} L${f1(x + 5)},${-TOP}`;
      d += ` M${-W},${-PH}`; for (let x = -W; x < W; x += 6) d += ` L${f1(x + 3)},${f1(-PH - 2 - r() * 7)} L${f1(x + 6)},${-PH}`;
      pth(E.shards, d, "#d6edf3", 0.8, { "fill-opacity": 0.55 });
      pth(E.shards, `M${-W},${-PH} L${-W},${-TOP} L${W},${-TOP} L${W},${-PH}`, null, 0, { stroke: "#9aa5ac", "stroke-width": 1.6 });
      if (o.smash != null) {
        const st = (q) => [o.x + f * s * q[0], o.y + s * q[1]];
        E.bG = el("g", {}, g); toFront(E.bG, o);
        const pane = [st([-W, -TOP]), st([W, -TOP]), st([W, -PH]), st([-W, -PH])];
        E.b1 = { pane, at: o.smash, craze: o.craze ?? 0.05, from: o.from || st([W * 0.5, -PH - 22]), n: o.n ?? 90, ground: o.y + 4, fall: 300, seed: o.seed ?? 1 };
        E.b1E = OBJ.glass_burst.make(E.bG, E.b1);
        E.b2 = { pane: [st([W, -TOP]), st([W + dx, dy - TOP]), st([W + dx, dy - PH]), st([W, -PH])], at: o.smash + 0.03, craze: o.craze ?? 0.05, from: st([W + 2, -PH - 20]), n: 30, ground: o.y + 2, fall: 300, seed: (o.seed ?? 1) + 7 };
        E.b2E = OBJ.glass_burst.make(E.bG, E.b2);
      }
      return E;
    }
    function drawCase(E, o, t, on, S) {
      adopt(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0);
      E.G.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y)}) scale(${(E.f * E.s).toFixed(4)},${E.s.toFixed(4)})`);
      const gone = o.smash != null && t >= o.smash + (o.craze ?? 0.05);
      E.glass.setAttribute("opacity", gone ? 0 : 1); E.shards.setAttribute("opacity", gone ? 1 : 0);
      E.sword.setAttribute("opacity", o.sword === false || (o.taken != null && t >= o.taken) ? 0 : 1);
      if (E.b1E) { OBJ.glass_burst.draw(E.b1E, E.b1, t, on); OBJ.glass_burst.draw(E.b2E, E.b2, t, on); }
    }
    OBJ.glass_case = { make: (g, o) => makeCase(g, o), draw: (E, o, t, on, S) => drawCase(E, o, t, on, S),
      point(E, o, name, t, S) { const s = sOf(o, S), f = o.face || 1, st = (q) => [o.x + f * s * q[0], o.y + s * q[1]]; return name === "pane" ? st([0, -84]) : name === "top" ? st([7, -GC.TOP]) : st([GC.swX, GC.guard - 7]); },
      gripPt: (o, t, S) => { const s = sOf(o, S), f = o.face || 1; return [o.x + f * s * GC.swX, o.y + s * (GC.guard - 7)]; } };

    // ---------------------------------------------------------------- walker: the 12 m steel giant (Day 27 mass kill)
    // Model in metres (x forward, y up; origin = the FRONT TOE, the pivot of the fall). Welded steel plates, plain head.
    const WK = (() => {
      const K = 1.15, k = (p) => [p[0] * K, p[1] * K];
      const H = [-1.3, 5.6], N = [1.53, 8.74], a = [0.669, 0.743], nF = [0.743, -0.669], nB = [-0.743, 0.669];
      const at = (l, n, w) => [H[0] + a[0] * l + n[0] * w, H[1] + a[1] * l + n[1] * w];
      const torso = [at(-0.15, nF, 0.72), at(1.4, nF, 0.82), at(2.9, nF, 1.12), at(4.0, nF, 0.55), at(4.1, nB, 0.55), at(3.3, nB, 1.05), at(1.8, nB, 0.86), at(0.3, nB, 0.96), at(-0.4, nB, 0.5)];
      const C = [N[0] + a[0] * 0.6 + nF[0] * 0.15, N[1] + a[1] * 0.6 + nF[1] * 0.15];
      const head = Array.from({ length: 18 }, (_, i) => { const th = (i / 18) * 6.283, ry = 0.86, rx = 0.7 * (Math.sin(th) > 0 ? 1.04 : 0.96); return [C[0] + a[0] * ry * Math.cos(th) + nF[0] * rx * Math.sin(th), C[1] + a[1] * ry * Math.cos(th) + nF[1] * rx * Math.sin(th)]; });
      const neck = [at(3.95, nF, 0.36), [C[0] - a[0] * 0.55 + nF[0] * 0.3, C[1] - a[1] * 0.55 + nF[1] * 0.3], [C[0] - a[0] * 0.55 + nB[0] * 0.32, C[1] - a[1] * 0.55 + nB[1] * 0.32], at(4.05, nB, 0.4)];
      const Sh = at(3.6, nB, 0.15);
      const limb = (p, q, w0, w1) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, n = [-dy / L, dx / L]; return [[p[0] + n[0] * w0 / 2, p[1] + n[1] * w0 / 2], [q[0] + n[0] * w1 / 2, q[1] + n[1] * w1 / 2], [q[0] - n[0] * w1 / 2, q[1] - n[1] * w1 / 2], [p[0] - n[0] * w0 / 2, p[1] - n[1] * w0 / 2]]; };
      const Kn = [-0.15, 3.05], An = [-1.05, 0.62], Kf = [-2.5, 3.25], Af = [-3.75, 1.15];
      const En = [-0.45, 6.95], Wn = [-1.2, 5.55], Fn = [-1.36, 5.18], Ef = [2.15, 6.85], Wf = [1.3, 5.6], Ff = [1.15, 5.25];
      const parts = [
        { id: "farUpper", far: 1, P: limb(Sh, Ef, 0.78, 0.66), seam: 0.5 }, { id: "farFore", far: 1, P: limb(Ef, Wf, 0.62, 0.5), seam: 0.55 }, { id: "farFist", far: 1, c: Ff, r: 0.42 },
        { id: "farThigh", far: 1, P: limb(H, Kf, 1.22, 0.95), seam: 0.45 }, { id: "farShin", far: 1, P: limb(Kf, Af, 0.88, 0.62), seam: 0.5 },
        { id: "farFoot", far: 1, P: [[-4.4, 1.38], [-3.7, 1.78], [-2.85, 0.38], [-2.82, 0.0], [-3.35, 0.12], [-4.2, 0.78]] },
        { id: "torso", P: torso, seams: [[at(1.0, nF, 0.8), at(1.0, nB, 0.9)], [at(2.2, nF, 1.0), at(2.2, nB, 0.95)], [at(3.4, nF, 0.95), at(3.4, nB, 1.0)], [at(0.2, nF, 0.1), at(3.9, nF, 0.1)]] },
        { id: "neck", P: neck }, { id: "head", P: head, seams: [[[C[0] - a[0] * 0.1 + nB[0] * 0.68, C[1] - a[1] * 0.1 + nB[1] * 0.68], [C[0] + a[0] * 0.3 + nF[0] * 0.66, C[1] + a[1] * 0.3 + nF[1] * 0.66]]] },
        { id: "nearThigh", P: limb(H, Kn, 1.28, 1.0), seam: 0.45 }, { id: "nearShin", P: limb(Kn, An, 0.92, 0.64), seam: 0.5 },
        { id: "nearFoot", P: [[-1.78, 0.0], [0.15, 0.0], [0.12, 0.3], [-0.72, 0.62], [-1.42, 0.92], [-1.84, 0.5]] },
        { id: "nearUpper", P: limb(Sh, En, 0.8, 0.66), seam: 0.5 }, { id: "nearFore", P: limb(En, Wn, 0.64, 0.52), seam: 0.55 }, { id: "nearFist", c: Fn, r: 0.43 },
      ].map((p) => (p.c ? { ...p, c: k(p.c), r: p.r * K } : { ...p, P: p.P.map(k), seams: p.seams && p.seams.map((s2) => s2.map(k)) }));
      const stays = [k(at(3.0, nB, 0.98)), k(at(2.7, nB, 0.95))];
      // 3-D bones for the top view: [p, q, r, zLateral] (metres)
      // seen from above the body needs its width: hips ±0.75 m, shoulders ±1.3 m, arms swung out to ±1.6 m
      const bones = [[[H[0], H[1], -0.7], [Kf[0], Kf[1], -0.85], 0.6], [[Kf[0], Kf[1], -0.85], [Af[0], Af[1], -0.9], 0.45], [[Af[0], Af[1], -0.9], [-2.85, 0.1, -0.95], 0.32], [[H[0], H[1], 0.7], [Kn[0], Kn[1], 0.85], 0.62], [[Kn[0], Kn[1], 0.85], [An[0], An[1], 0.9], 0.46], [[An[0], An[1], 0.9], [0.1, 0.1, 0.95], 0.33],
        [[H[0], H[1], -0.45], [N[0], N[1], -0.45], 0.8], [[H[0], H[1], 0.45], [N[0], N[1], 0.45], 0.8], [[H[0], H[1], -0.75], [H[0], H[1], 0.75], 0.62], [[Sh[0], Sh[1], -1.3], [Sh[0], Sh[1], 1.3], 0.55],
        [N, C, 0.36, 0], [[Sh[0], Sh[1], 1.3], [En[0], En[1], 1.55], 0.38], [[En[0], En[1], 1.55], [Wn[0], Wn[1], 1.6], 0.31], [[Sh[0], Sh[1], -1.3], [Ef[0], Ef[1], -1.55], 0.38], [[Ef[0], Ef[1], -1.55], [Wf[0], Wf[1], -1.6], 0.31]]
        .map((b) => { const p3 = b[0].length === 3 ? b[0] : [b[0][0], b[0][1], b[3]], q3 = b[1].length === 3 ? b[1] : [b[1][0], b[1][1], b[3]]; return { p: [p3[0] * K, p3[1] * K, p3[2]], q: [q3[0] * K, q3[1] * K, q3[2]], r: b[2] * K }; });
      const balls = [{ c: [C[0] * K, C[1] * K, 0], r: 0.8 * K }, { c: [Fn[0] * K, Fn[1] * K, 1.6], r: 0.42 * K }, { c: [Ff[0] * K, Ff[1] * K, -1.6], r: 0.42 * K }];
      // every outline point (for the landing angle and the crush table)
      const pts = [];
      for (const p of parts) { if (p.P) pts.push(...p.P); else for (let i = 0; i < 12; i++) pts.push([p.c[0] + Math.cos(i * 0.524) * p.r, p.c[1] + Math.sin(i * 0.524) * p.r]); }
      return { parts, stays, pts, bones, balls, head: k(C), H: k(H), K };
    })();
    const rotF = (p, ph) => { const c = Math.cos(ph * D2R), s = Math.sin(ph * D2R); return [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]; }; // (fwd, height) after the forward fall ph°
    // landing angle: the first ph where any point (away from the pivot foot) reaches `rest` m above the floor
    function wkLand(rest) { for (let ph = 20; ph < 89.5; ph += 0.1) { let lo = 1e9; for (const p of WK.pts) { if (Math.hypot(p[0], p[1]) < 1.2) continue; lo = Math.min(lo, rotF(p, ph)[1]); } if (lo <= rest) return ph; } return 89.5; }
    const WK_END = wkLand(0);
    function wkPhi(o, t) { // the fall angle now (deg)
      if (o.fallen) return WK_END;
      const F = o.fall; if (!F) return 0;
      const a = F.at ?? 0, d = F.dur ?? 3.5, kk = 3.1, hit = F._hit ?? (F._hit = wkLand(F.rest ?? 0.55));
      const tau = t - a; if (tau <= 0) return 0;
      if (tau < d) { const u = tau / d; return hit * (Math.exp(kk * u) - 1) / (Math.exp(kk) - 1); }
      const tp = tau - d; return hit + (WK_END - hit) * smooth(clamp(tp / 0.32, 0, 1)) - 1.8 * Math.exp(-9 * tp) * Math.abs(Math.sin(15 * tp));
    }
    function wkTime(o, ph) { const F = o.fall; if (!F) return Infinity; const a = F.at ?? 0, d = F.dur ?? 3.5, kk = 3.1, hit = F._hit ?? (F._hit = wkLand(F.rest ?? 0.55)); if (ph >= hit) return a + d; return a + d * Math.log(1 + (ph / hit) * (Math.exp(kk) - 1)) / kk; }
    // per 0.5 m of forward distance: the body's lowest / highest point at angle ph (crush + the back line)
    function wkBins(ph) { const lo = new Array(32).fill(1e9), hi = new Array(32).fill(-1e9); for (const p of WK.pts) { const q = rotF(p, ph), b = Math.floor(q[0] / 0.5) + 4; if (b < 0 || b >= 32) continue; lo[b] = Math.min(lo[b], q[1]); hi[b] = Math.max(hi[b], q[1]); } return { lo, hi }; }
    const WK_BINS_END = wkBins(WK_END);
    // the fallen giant's back: the highest point of the torso, neck, head and thighs above a forward distance (m) — the line people run along
    let WK_FALLEN = null;
    function wkTopAt(xf) {
      if (!WK_FALLEN) WK_FALLEN = WK.parts.filter((p) => /^(torso|neck|head|nearThigh|farThigh)$/.test(p.id)).map((p) => (p.c ? { c: rotF(p.c, WK_END), r: p.r } : { P: p.P.map((q) => rotF(q, WK_END)) }));
      let best = -1e9;
      for (const p of WK_FALLEN) { const P = p.P; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length]; if ((A[0] - xf) * (B[0] - xf) <= 0 && A[0] !== B[0]) best = Math.max(best, A[1] + ((xf - A[0]) / (B[0] - A[0])) * (B[1] - A[1])); } }
      return best > -1e8 ? best : 1.5;
    }
    let WK_TAB = null; const wkTab = () => WK_TAB || (WK_TAB = Array.from({ length: 91 }, (_, i) => wkBins(i)));
    // { type: "walker", id, x, y (floor under the FRONT TOE = the pivot of the fall), s? (px per rig unit, default the plate scale at
    //   y) | ppm? (px per metre), dir? (1: faces + falls to the right), color?, edge?, stays?: [[x, y], [x, y]] (the truss ends of the
    //   two stays, stage px; default up and back) | false, release?: [t0, t1] (each stay's shackle is tripped: it whips loose),
    //   fall?: { at, dur? (3.5: slow, then faster), rest? (m: the dead it lands on, 0.55) }, fallen?: true (lying still, later
    //   shots), shake?: px | false (the world shake on impact, default 16), dust?: false, crush?: { crowd?: index | [index] |
    //   "all", band? (px of feet y around y, 60) } (members in the fall line drop out of sight as the body comes down on them),
    //   view?: "top" (+ axis?, cam?, nadir?, clip?, frame?, crowd?: { n, area, toward?, pack?: { at, dur, k } }), z? }
    // Points: head, pivot, stay0/1 (on the back), anchor0/1, fist, back:u (the fallen back, u 0 hips … 1 head). Riders on the fallen
    // back: `ride: "<id>", seat: "back:0.3"` (u 0 = the hips … 1 = the head) or "back:0.1-0.9@1.2-4.0" (runs from u .1 to .9 between t 1.2
    // and 4.0; give it `cycle: { name: "run" }`). The legs stay raised (rigid steel): nobody stands on them.
    function wkPpm(o, S) { return o.ppm || (o.s || scaleAt(S.plate, o.y) * (o.scale || 1)) * MU; }
    const wkStage = (o, ppm, ph, p) => { const q = rotF(p, ph), f = o.dir || 1; return [o.x + f * q[0] * ppm, o.y - q[1] * ppm]; };
    function wkAnchors(o, ppm) { if (o.stays === false) return []; if (Array.isArray(o.stays)) return o.stays; return WK.stays.map((p, i) => wkStage(o, ppm, 0, [p[0] - 6.5 - i * 1.6, 15.5])); }
    function makeWalker(g, o) {
      const S = o._stage, E = { ppm: wkPpm(o, S) }, ppm = E.ppm, w = (px) => (px / ppm) * 100, col = o.color || "#4f5d6b", edge = o.edge || "#8a99a9", far = shadeHex(col, 0.78), r = rng(hash("e26wk" + (o.seed ?? 0)));
      if (o.view === "top") return makeWalkerTop(g, o, E);
      E.dustB = el("g", {}, g); // dust behind the giant
      E.body = el("g", {}, g);
      E.stG = el("g", {}, g);
      // drawn in centimetres (the group scales by ppm / 100), so path rounding stays below a millimetre
      const cm = (q) => [q[0] * 100, q[1] * 100];
      for (const p0 of WK.parts) {
        const c = p0.far ? far : col, p = p0.c ? { ...p0, c: cm(p0.c), r: p0.r * 100 } : { ...p0, P: p0.P.map(cm), seams: p0.seams && p0.seams.map((s2) => s2.map(cm)) };
        if (p.c) { pth(E.body, circ(p.c[0], p.c[1], p.r), c, w(3.4)); pth(E.body, `M${f1(p.c[0] - p.r * 0.5)},${f1(p.c[1] + p.r * 0.55)} Q${f1(p.c[0])},${f1(p.c[1] + p.r * 0.9)} ${f1(p.c[0] + p.r * 0.55)},${f1(p.c[1] + p.r * 0.45)}`, null, 0, { stroke: edge, "stroke-width": w(2.2) }); continue; }
        pth(E.body, polyD(p.P), c, w(3.4));
        // welded plates: a lit facet along the edge facing up (the roof lights), a shadow facet along the edge facing down
        const cx = p.P.reduce((s2, q) => s2 + q[0], 0) / p.P.length, cy = p.P.reduce((s2, q) => s2 + q[1], 0) / p.P.length, n = p.P.length;
        let ccw = 0; for (let i = 0; i < n; i++) { const A = p.P[i], B = p.P[(i + 1) % n]; ccw += A[0] * B[1] - B[0] * A[1]; }
        const nrm = (i) => { const A = p.P[i], B = p.P[(i + 1) % n], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1; return ccw > 0 ? [dy / L, -dx / L, L] : [-dy / L, dx / L, L]; };
        let up = -9, ui = 0, dn = 9, di = 0; for (let i = 0; i < n; i++) { const q = nrm(i); if (q[2] < 30) continue; const sc = q[1] - Math.abs(q[0]) * 0.15; if (sc > up) { up = sc; ui = i; } if (q[1] < dn) { dn = q[1]; di = i; } }
        const fac = (i, k, fill) => { const A = p.P[i], B = p.P[(i + 1) % n], inn = (q) => [q[0] + (cx - q[0]) * k, q[1] + (cy - q[1]) * k]; pth(E.body, polyD([A, B, inn(B), inn(A)]), fill, 0); };
        fac(ui, 0.3, p.far ? shadeHex(edge, 0.8) : shadeHex(col, 1.32)); fac(di, 0.22, shadeHex(c, 0.78));
        { const A = p.P[ui], B = p.P[(ui + 1) % n], inn = (q) => [q[0] + (cx - q[0]) * 0.3, q[1] + (cy - q[1]) * 0.3]; pth(E.body, `M${P2(inn(A))} L${P2(inn(B))}`, null, 0, { stroke: shadeHex(col, 0.62), "stroke-width": w(1.6) }); pth(E.body, `M${P2(A)} L${P2(B)}`, null, 0, { stroke: p.far ? edge : "#b7c4d0", "stroke-width": w(2.4) }); }
        pth(E.body, polyD(p.P), "none", w(3.4));
        const sm = p.seams || (p.seam ? [[[lerp(p.P[0][0], p.P[1][0], p.seam), lerp(p.P[0][1], p.P[1][1], p.seam)], [lerp(p.P[3][0], p.P[2][0], p.seam), lerp(p.P[3][1], p.P[2][1], p.seam)]]] : []);
        for (const [s1, s2] of sm) {
          pth(E.body, `M${P2(s1)} L${P2(s2)}`, null, 0, { stroke: shadeHex(col, 0.6), "stroke-width": w(1.8) });
          let dd = ""; const n = Math.max(2, Math.round(Math.hypot(s2[0] - s1[0], s2[1] - s1[1]) / 42)); for (let i = 1; i < n; i++) { const u = i / n; dd += circ(lerp(s1[0], s2[0], u) + 10, lerp(s1[1], s2[1], u) + 10, Math.max(w(1.4), 4.5)); }
          pth(E.body, dd, shadeHex(edge, 1.05), 0, { opacity: 0.85 });
        }
      }
      // the stays: a taut steel line with a turnbuckle; a shackle (+ trigger) at the truss end
      const anc = wkAnchors(o, ppm);
      E.stays = anc.map(() => ({ line: pth(E.stG, "M0,0", null, 0, { stroke: INK, "stroke-width": Math.max(4.2, 0.085 * ppm) }), hi: pth(E.stG, "M0,0", null, 0, { stroke: "#9ba6ae", "stroke-width": Math.max(1.8, 0.04 * ppm) }), lug: pth(E.stG, "M0,0", "#5b666f", 2), tb: pth(E.stG, "M0,0", "#5b656d", 1.4), sh: pth(E.stG, "M0,0", "#9aa3aa", 1.6), spark: pth(E.stG, "M0,0", null, 0, { stroke: "#ffe08a", "stroke-width": 2.2, opacity: 0 }) }));
      // dust, debris, the floor wave (in front of everything)
      if (o.dust !== false && (o.fall || o.fallen)) {
        E.fx = el("g", {}, g); toFront(E.fx, o);
        const Lb = 12.4, defs = el("defs", {}, E.fx), gid = id26("dg"), grads = ["#d8cfbd", "#c4b9a4", "#e2dacb"].map((c, i) => { const gr = el("radialGradient", { id: gid + i }, defs); el("stop", { offset: 0, "stop-color": c, "stop-opacity": 0.95 }, gr); el("stop", { offset: 0.55, "stop-color": c, "stop-opacity": 0.75 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, gr); return `url(#${gid + i})`; });
        E.wave = [0, 1].map(() => el("ellipse", { fill: "none", stroke: "#e6dccb", "stroke-width": 3, opacity: 0 }, E.fx));
        E.puffs = Array.from({ length: 46 }, (_, i) => { const d = -1.2 + (i / 45) * (Lb + 2) + (r() - 0.5) * 0.8, back = i % 3 === 0; return { d, back, r0: 0.35 + r() * 0.35, r1: 0.8 + r() * 1.0 + (d > Lb * 0.7 ? 0.4 : 0), rise: 0.4 + r() * 2.4, dx: (r() - 0.5) * 3.4, del: Math.abs(d - Lb * 0.85) * 0.01 + r() * 0.12, life: 2.4 + r() * 1.8, e: el("circle", { fill: grads[i % 3], opacity: 0 }, back ? E.dustB : E.fx) }; });
        E.puffs.sort((p, q) => q.rise - p.rise).forEach((p) => (p.back ? E.dustB : E.fx).appendChild(p.e));
        E.debris = Array.from({ length: 26 }, () => { const sz = 12 + r() * 22; return { d: 0.5 + r() * Lb, vx: (r() - 0.5) * 7, vy: 3 + r() * 6, spin: (r() - 0.5) * 900, land: (r() - 0.5) * 0.6, e: pth(E.fx, `M${f1(-sz)},${f1(-sz * 0.6)} L${f1(sz * 0.8)},${f1(-sz)} L${f1(sz)},${f1(sz * 0.5)} L${f1(-sz * 0.4)},${f1(sz)} Z`, r() < 0.5 ? "#6d7276" : "#3d4348", w(1.2), { opacity: 0 }) }; });
        E.whoosh = [0, 1, 2].map(() => pth(E.fx, "M0,0", null, 0, { stroke: "#f2f4f6", "stroke-width": 3, opacity: 0 }));
      }
      if (o.fall && o.shake !== false) { const st = S.shot.stage, ti = (o.fall.at ?? 0) + (o.fall.dur ?? 3.5); st.fx = st.fx || {}; st.fx.shake = (st.fx.shake || []).concat([[ti, 1.3, o.shake ?? 16], [ti + 1.2, 1.6, (o.shake ?? 16) * 0.3]]); }
      return E;
    }
    function drawWalker(E, o, t, on, S) {
      if (o.view === "top") return drawWalkerTop(E, o, t, on, S);
      adopt(E, o, S); o._z = o.z ?? o.y;
      const ppm = E.ppm, f = o.dir || 1, ph = wkPhi(o, t);
      for (const e of [E.body, E.stG]) e.setAttribute("opacity", on ? 1 : 0);
      if (E.fx) { E.fx.setAttribute("opacity", on ? 1 : 0); E.dustB.setAttribute("opacity", on ? 1 : 0); }
      if (!on) return;
      E.body.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y)}) scale(${(f * ppm / 100).toFixed(5)},${(-ppm / 100).toFixed(5)}) rotate(${(-ph).toFixed(3)})`);
      // stays
      const anc = wkAnchors(o, ppm), rel = tlist(o.release);
      E.stays.forEach((Z, i) => {
        const A = wkStage(o, ppm, ph, WK.stays[i]), N0 = anc[i], tr = rel[i] != null ? rel[i] : o.fallen ? -1e9 : null, tau = tr == null ? -1 : t - tr;
        let d, sp = -1;
        if (tau < 0) { d = `M${P2(A)} L${P2(N0)}`; const m = [lerp(A[0], N0[0], 0.55), lerp(A[1], N0[1], 0.55)], ang = Math.atan2(N0[1] - A[1], N0[0] - A[0]), c = Math.cos(ang), s2 = Math.sin(ang), L2 = 0.32 * ppm, W2 = Math.max(2.2, 0.07 * ppm); Z.tb.setAttribute("d", polyD([[m[0] - c * L2 - s2 * W2, m[1] - s2 * L2 + c * W2], [m[0] + c * L2 - s2 * W2, m[1] + s2 * L2 + c * W2], [m[0] + c * L2 + s2 * W2, m[1] + s2 * L2 - c * W2], [m[0] - c * L2 + s2 * W2, m[1] - s2 * L2 - c * W2]])); }
        else {
          Z.tb.setAttribute("d", "M0,0"); sp = tau;
          const g2 = 9.8 * ppm, fl = o.y - 0.15 * ppm, rk = 0.55 * (1 - Math.exp(-7 * tau));
          let ex = N0[0] + (A[0] - N0[0]) * rk, ey = N0[1] + (A[1] - N0[1]) * rk + 0.5 * g2 * tau * tau * 0.55;
          if (ey > fl) ey = fl;
          const L = Math.hypot(ex - A[0], ey - A[1]) || 1, nx = -(ey - A[1]) / L, ny = (ex - A[0]) / L, amp = 0.7 * ppm * Math.exp(-2.4 * tau), sag = 0.22 * L * (1 - Math.exp(-3 * tau));
          const P = []; for (let k2 = 0; k2 <= 16; k2++) { const u = k2 / 16, bx = lerp(A[0], ex, u), by = lerp(A[1], ey, u) + Math.sin(u * Math.PI) * sag, wv = amp * Math.sin(u * Math.PI * 3 - tau * 24) * u; P.push([bx + nx * wv, Math.min(fl, by + ny * wv)]); }
          d = "M" + P.map(P2).join(" L");
        }
        Z.line.setAttribute("d", d); Z.hi.setAttribute("d", d);
        { const lr = Math.max(3.5, 0.16 * ppm); Z.lug.setAttribute("d", circ(A[0], A[1], lr) + circ(A[0], A[1], lr * 0.4)); Z.lug.setAttribute("fill-rule", "evenodd"); }
        // the shackle at the truss end: closed bow + trigger; open + spark once tripped
        const sz = Math.max(5, 0.28 * ppm), op = tau >= 0 ? clamp(tau / 0.08, 0, 1) : 0, rot = -40 * op;
        const bow = `M${f1(-sz * 0.45)},0 L${f1(-sz * 0.45)},${f1(sz * 0.7)} Q0,${f1(sz * 1.25)} ${f1(sz * 0.45)},${f1(sz * 0.7)} L${f1(sz * 0.45)},0 M${f1(-sz * 0.6)},0 L${f1(sz * 0.7)},0 M${f1(sz * 0.45)},${f1(sz * 0.2)} L${f1(sz * 1.05)},${f1(sz * 0.75)}`;
        Z.sh.setAttribute("d", bow); Z.sh.setAttribute("fill", "none"); Z.sh.setAttribute("stroke", "#9aa3aa"); Z.sh.setAttribute("stroke-width", f1(Math.max(1.6, sz * 0.18)));
        Z.sh.setAttribute("transform", `translate(${P2(N0)}) rotate(${f1(rot)})`);
        if (sp >= 0 && sp < 0.3) { Z.spark.setAttribute("d", star(N0[0], N0[1], sz * 0.6 + sp * 40, sz * 1.2 + sp * 120, 8, 0.4)); Z.spark.setAttribute("opacity", (1 - sp / 0.3).toFixed(3)); } else Z.spark.setAttribute("opacity", 0);
      });
      // crush: the dead in the fall line drop out of sight as the steel comes down on them
      if (o.crush && o.fall) {
        const C = o.crush, idx = C.crowd === "all" || C.crowd == null ? S.crowds.map((_, i) => i) : tlist(C.crowd), band = C.band ?? 60;
        if (!E.cr) { E.cr = new Map(); E.tab = wkTab(); }
        for (const ci of idx) { const cw = S.crowds[ci]; if (!cw) continue; cw.m.forEach((m, mi) => {
          const key = ci * 1000 + mi; let th = E.cr.get(key);
          if (th === undefined) {
            const cs = crowdState(cw.C, m, crowdClock(cw.C, (o.fall.at ?? 0) + (o.fall.dur ?? 3.5) - 0.3)), dd = ((cs.x - o.x) * f) / ppm, b = Math.floor(dd / 0.5) + 4;
            th = null;
            // everyone inside the body's span goes under it: when the steel above them comes down to head height, at the impact latest
            const dEnd = (() => { let m = 0; for (let k3 = 0; k3 < 32; k3++) if (WK_BINS_END.lo[k3] < 1e8) m = (k3 - 4) * 0.5 + 0.5; return m; })();
            if (Math.abs(cs.y - o.y) <= band && dd > 0.6 && dd < dEnd + 0.4 && b >= 0 && b < 32) { th = wkTime(o, 90); for (let k2 = 0; k2 < 91; k2++) { if (k2 > WK_END + 1) break; if (E.tab[k2].lo[b] <= 1.75) { th = wkTime(o, k2); break; } } }
            E.cr.set(key, th);
          }
          if (th != null) m.F.g.setAttribute("opacity", t >= th ? 0 : 1);
        }); }
      }
      if (!E.fx) return;
      // the fall: speed lines behind the head in the last 0.45 s, then the impact: dust rolling out, debris, the floor wave
      const ti = o.fallen ? -1e9 : (o.fall ? (o.fall.at ?? 0) + (o.fall.dur ?? 3.5) : 1e9), tau = t - ti;
      E.whoosh.forEach((p, i) => {
        if (!(tau > -0.45 && tau < 0.02) || o.fallen) { p.setAttribute("opacity", 0); return; }
        const R = Math.hypot(...WK.head) * (1.05 - i * 0.18) * ppm, a1 = (wkPhi(o, t) - 1) * D2R, a0 = wkPhi(o, t - 0.16 - i * 0.03) * D2R, P0 = [o.x + f * R * Math.sin(a0), o.y - R * Math.cos(a0)], P1 = [o.x + f * R * Math.sin(a1), o.y - R * Math.cos(a1)];
        p.setAttribute("d", `M${P2(P0)} A${f1(R)},${f1(R)} 0 0,${f > 0 ? 1 : 0} ${P2(P1)}`); p.setAttribute("opacity", (0.8 - i * 0.15).toFixed(3)); p.setAttribute("stroke-width", f1(Math.max(3, 0.12 * ppm) * (1 - i * 0.25)));
      });
      const settled = o.fallen;
      E.wave.forEach((e, i) => { const k2 = tau - i * 0.12; if (settled || k2 < 0 || k2 > 1.4) { e.setAttribute("opacity", 0); return; } const u = k2 / 1.4; e.setAttribute("cx", f1(o.x + f * (i ? 11.5 : 0.5) * ppm)); e.setAttribute("cy", f1(o.y + 4)); e.setAttribute("rx", f1((1 + 7 * Math.sqrt(u)) * ppm)); e.setAttribute("ry", f1((0.25 + 0.7 * Math.sqrt(u)) * ppm)); e.setAttribute("opacity", (0.7 * (1 - u)).toFixed(3)); e.setAttribute("stroke-width", f1(Math.max(2, 0.12 * ppm * (1 - u)))); });
      E.puffs.forEach((p) => {
        const k2 = tau - p.del; if (settled || k2 < 0 || k2 > p.life) { p.e.setAttribute("opacity", 0); return; }
        const u = 1 - Math.exp(-1.9 * k2), rr = (p.r0 + (p.r1 - p.r0) * u) * ppm, x = o.x + f * (p.d + p.dx * u) * ppm, y = o.y - rr * 0.55 - p.rise * (1 - Math.exp(-0.7 * k2)) * ppm * 0.6 + (p.back ? -0.25 * ppm : 0.15 * ppm);
        p.e.setAttribute("cx", f1(x)); p.e.setAttribute("cy", f1(y)); p.e.setAttribute("r", f1(rr));
        const al = Math.min(1, k2 / 0.06) * 0.8 * (1 - smooth(clamp((k2 - p.life * 0.3) / (p.life * 0.7), 0, 1)));
        p.e.setAttribute("opacity", al.toFixed(3));
      });
      E.debris.forEach((p) => {
        if (tau < 0 && !settled) { p.e.setAttribute("opacity", 0); return; }
        const k2 = settled ? 9 : tau, g2 = 9.8, tl2 = (p.vy + Math.sqrt(p.vy * p.vy + 2 * g2 * 0.3)) / g2, kk = Math.min(k2, tl2), x = p.d + p.vx * kk, hgt = 0.3 + p.vy * kk - 0.5 * g2 * kk * kk;
        p.e.setAttribute("transform", `translate(${f1(o.x + f * x * ppm)},${f1(o.y - Math.max(hgt, -0.02) * ppm + p.land * ppm * 0.3)}) scale(${(ppm / 100).toFixed(4)}) rotate(${f1(p.spin * kk)})`);
        p.e.setAttribute("opacity", 1);
      });
    }
    function walkerPoint(E, o, name, t, S) {
      if (o.view === "top") return null;
      const ppm = E.ppm || wkPpm(o, S), ph = wkPhi(o, t), f = o.dir || 1;
      if (name === "pivot") return [o.x, o.y];
      if (name === "head") return wkStage(o, ppm, ph, WK.head);
      if (name === "fist") return wkStage(o, ppm, ph, WK.parts.find((p) => p.id === "nearFist").c);
      if (/^stay\d$/.test(name)) return wkStage(o, ppm, ph, WK.stays[+name[4]] || WK.stays[0]);
      if (/^anchor\d$/.test(name)) return wkAnchors(o, ppm)[+name[6]] || null;
      if (/^back/.test(name)) { const u = clamp(parseFloat(name.split(":")[1] ?? 0.5), 0, 1), x0 = rotF(WK.H, WK_END)[0] - 0.3, x1 = rotF(WK.head, WK_END)[0], xf = lerp(x0, x1, u); return [o.x + f * xf * ppm, o.y - wkTopAt(xf) * ppm]; }
      return null;
    }
    // ---- top view: looking straight down through the glass floor; the giant falls along `axis` (screen degrees, 90 = toward the
    // bottom of the frame), pivot at (x, y); `cam` = the camera height above the hall floor (m, 26) — near things look bigger;
    // `nadir` = the screen point straight under the camera (default the frame centre). crowd: the packed dead seen from above.
    function topProj(o, E, p3, ph) {
      const q = rotF([p3[0], p3[1]], ph), Cm = o.cam ?? 26, k = Cm / Math.max(2, Cm - q[1]), ax = (o.axis ?? 90) * D2R, u = [Math.cos(ax), Math.sin(ax)], lat = [-u[1], u[0]], N0 = o.nadir || [960, 540];
      const wx = o.x + (u[0] * q[0] + lat[0] * p3[2]) * E.ppm, wy = o.y + (u[1] * q[0] + lat[1] * p3[2]) * E.ppm;
      return { x: N0[0] + (wx - N0[0]) * k, y: N0[1] + (wy - N0[1]) * k, k, h: q[1] };
    }
    function makeWalkerTop(g, o, E) {
      const S = o._stage, r = rng(hash("e26wkt" + (o.seed ?? 0))), col = o.color || "#4f5d6b";
      E.G = el("g", {}, g); if (o.clip) E.G.setAttribute("clip-path", clipRect(g, o.clip[0], o.clip[1], o.clip[2] - o.clip[0], o.clip[3] - o.clip[1]));
      E.crowdG = el("g", {}, E.G); E.bodyG = el("g", {}, E.G); E.dustG = el("g", {}, E.G);
      const C = o.crowd;
      E.dead = [];
      if (C) {
        const [x0, y0, x1, y1] = C.area, n = C.n || 60, clothes = ["#1e2126", "#2b2f36", "#3a2430", "#1f2a3d", "#4a4f55", "#5b1f24", "#244034", "#2a2a2a"], heads = ["#a9b8a3", "#b3bfac", "#9fb09c", "#b8c2b0"];
        for (let i = 0; i < n; i++) {
          const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), gg = el("g", {}, E.crowdG), hr = (C.r ?? 9) * (0.9 + r() * 0.25);
          el("ellipse", { cx: 0, cy: 0, rx: hr * 1.75, ry: hr * 0.95, fill: clothes[Math.floor(r() * clothes.length)], stroke: INK, "stroke-width": 1.6 }, gg);
          const arms = pth(gg, `M${f1(-hr * 1.2)},${f1(-hr * 0.4)} L${f1(-hr * 1.4)},${f1(-hr * 2.1)} M${f1(hr * 1.2)},${f1(-hr * 0.4)} L${f1(hr * 1.3)},${f1(-hr * 2.0)}`, null, 0, { stroke: heads[i % 4], "stroke-width": f1(hr * 0.45) });
          void arms;
          el("circle", { cx: 0, cy: -hr * 0.15, r: hr, fill: heads[Math.floor(r() * 4)], stroke: INK, "stroke-width": 1.6 }, gg);
          E.dead.push({ g: gg, x, y, ph: r() * 6.28, sp: 0.6 + r() * 0.8, hit: null });
        }
      }
      // H2-E026 fixes: look "man" = the giant drawn as a steel MAN seen from above (makeManTop); body: false = only its crowd
      if (o.body === false) E.bodyG.setAttribute("display", "none");
      if (o.look === "man") { makeManTop(E, o, col); E.tubes = []; E.bl = []; } else
      // the giant: tubes per bone (ink, steel, a highlight) + balls, re-sorted by height each frame
      E.tubes = WK.bones.map(() => ({ k: pth(E.bodyG, "M0,0", null, 0, { stroke: INK }), c: pth(E.bodyG, "M0,0", null, 0, { stroke: col }), h: pth(E.bodyG, "M0,0", null, 0, { stroke: o.edge || "#8a99a9" }) }));
      if (o.look !== "man") E.bl = WK.balls.map(() => ({ c: el("circle", { fill: col, stroke: INK, "stroke-width": 3 }, E.bodyG), h: el("circle", { fill: o.edge || "#8a99a9", opacity: 0.8 }, E.bodyG) }));
      const gid = id26("tg"), defs = el("defs", {}, E.dustG), grads = ["#d8cfbd", "#c4b9a4", "#e2dacb"].map((c, i) => { const gr = el("radialGradient", { id: gid + i }, defs); el("stop", { offset: 0, "stop-color": c, "stop-opacity": 0.95 }, gr); el("stop", { offset: 0.55, "stop-color": c, "stop-opacity": 0.7 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, gr); return `url(#${gid + i})`; });
      E.puffs = Array.from({ length: 40 }, (_, i) => ({ u: i / 39, side: r() < 0.5 ? -1 : 1, off: 0.4 + r() * 2.2, r1: 0.7 + r() * 1.2, del: r() * 0.15, e: el("circle", { fill: grads[i % 3], opacity: 0 }, E.dustG) }));
      if (o.frame !== false && o.clip) { const [x0, y0, x1, y1] = o.clip; E.fr = el("g", {}, g); toFront(E.fr, o); pth(E.fr, `M${x0},${y0} L${x1},${y0} L${x1},${y1} L${x0},${y1} Z`, "none", 0, { stroke: "#2a2e33", "stroke-width": 14 }); pth(E.fr, `M${x0},${y0} L${x1},${y0} L${x1},${y1} L${x0},${y1} Z`, "none", 0, { stroke: "#9aa3aa", "stroke-width": 5 }); pth(E.fr, `M${x0 + 40},${y0 + 12} L${x0 + 160},${y0 + 12} L${x0 + 12},${y0 + 160} L${x0 + 12},${y0 + 40} Z M${x1 - 220},${y1 - 12} L${x1 - 120},${y1 - 12} L${x1 - 12},${y1 - 120} L${x1 - 12},${y1 - 220} Z`, "#ffffff", 0, { opacity: 0.12 }); }
      if (o.fall && o.shake !== false) { const st = S.shot.stage, ti = (o.fall.at ?? 0) + (o.fall.dur ?? 3.5); st.fx = st.fx || {}; st.fx.shake = (st.fx.shake || []).concat([[ti, 1.3, o.shake ?? 16]]); }
      return E;
    }
    function drawWalkerTop(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (E.fr) E.fr.setAttribute("opacity", on ? 1 : 0);
      if (E.OG) { E.OG.setAttribute("opacity", on ? 1 : 0); if (E.OG.parentNode && E.OG.parentNode.lastChild !== E.OG) E.OG.parentNode.appendChild(E.OG); } // H2-E026 fixes: look "man" `over`
      if (!on) return;
      const ph = wkPhi(o, t), segs = [];
      if (E.man && o.body !== false) drawManTop(E, o, ph, t);
      if (!E.man) WK.bones.forEach((b, i) => { const A = topProj(o, E, b.p, ph), B = topProj(o, E, b.q, ph); segs.push({ kind: 0, i, A, B, r: b.r, h: (A.h + B.h) / 2 }); });
      if (!E.man) WK.balls.forEach((b, i) => { const A = topProj(o, E, b.c, ph); segs.push({ kind: 1, i, A, r: b.r, h: A.h + 0.01 }); });
      segs.sort((p, q) => p.h - q.h);
      for (const sg of segs) {
        if (sg.kind === 0) { const T = E.tubes[sg.i], d = `M${f1(sg.A.x)},${f1(sg.A.y)} L${f1(sg.B.x)},${f1(sg.B.y)}`, wd = 2 * sg.r * E.ppm * (sg.A.k + sg.B.k) / 2; T.k.setAttribute("d", d); T.k.setAttribute("stroke-width", f1(wd + 6)); T.c.setAttribute("d", d); T.c.setAttribute("stroke-width", f1(wd)); T.h.setAttribute("d", d); T.h.setAttribute("stroke-width", f1(wd * 0.28)); [T.k, T.c, T.h].forEach((e) => E.bodyG.appendChild(e)); }
        else { const B = E.bl[sg.i], rr = sg.r * E.ppm * sg.A.k; B.c.setAttribute("cx", f1(sg.A.x)); B.c.setAttribute("cy", f1(sg.A.y)); B.c.setAttribute("r", f1(rr)); B.h.setAttribute("cx", f1(sg.A.x - rr * 0.3)); B.h.setAttribute("cy", f1(sg.A.y - rr * 0.3)); B.h.setAttribute("r", f1(rr * 0.32)); E.bodyG.appendChild(B.c); E.bodyG.appendChild(B.h); }
      }
      const ti = o.fallen ? -1e9 : o.fall ? (o.fall.at ?? 0) + (o.fall.dur ?? 3.5) : 1e9, tau = t - ti;
      const C = o.crowd;
      if (C) {
        if (!E.hitDone) { E.hitDone = true; const ax = (o.axis ?? 90) * D2R, u = [Math.cos(ax), Math.sin(ax)]; E.dead.forEach((m) => { const dd = ((m.x - o.x) * u[0] + (m.y - o.y) * u[1]) / E.ppm, lt = Math.abs(-(m.x - o.x) * u[1] + (m.y - o.y) * u[0]) / E.ppm; if (dd > 0.6 && dd < 13.5 && lt < 2.0) { const b = Math.floor(dd / 0.5) + 4; let th = null; const TB = wkTab(); for (let k2 = 0; k2 < 90 && b < 32; k2++) { if (TB[k2].lo[b] <= 1.75) { th = wkTime(o, k2); break; } } m.hit = th ?? ti; } }); }
        const pk = C.pack, tw = C.toward;
        E.dead.forEach((m) => {
          const frozen = m.hit != null && t >= m.hit, tt = frozen ? m.hit : t;
          let x = m.x, y = m.y;
          if (tw) { const pu = pk ? smooth(seg(tt, pk.at ?? 0, (pk.at ?? 0) + (pk.dur ?? 3))) * (pk.k ?? 0.45) : 0; x = lerp(m.x, tw[0], pu); y = lerp(m.y, tw[1], pu); }
          x += 3 * Math.sin(tt * m.sp * 2 + m.ph); y += 2 * Math.cos(tt * m.sp * 1.7 + m.ph);
          const ang = tw ? Math.atan2(tw[1] - y, tw[0] - x) / D2R + 90 : 0;
          m.g.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(ang + 6 * Math.sin(tt * 2 + m.ph))})`);
        });
      }
      const ax = (o.axis ?? 90) * D2R, u = [Math.cos(ax), Math.sin(ax)], lat = [-u[1], u[0]];
      E.puffs.forEach((p) => {
        const k2 = tau - p.del; if (o.fallen || k2 < 0 || k2 > 4.5) { p.e.setAttribute("opacity", 0); return; }
        const sp = 1 - Math.exp(-1.8 * k2), d = (0.5 + p.u * 12.2) * E.ppm, off = (1.0 + p.off * sp) * E.ppm * p.side;
        p.e.setAttribute("cx", f1(o.x + u[0] * d + lat[0] * off)); p.e.setAttribute("cy", f1(o.y + u[1] * d + lat[1] * off)); p.e.setAttribute("r", f1((0.6 + p.r1 * sp) * E.ppm));
        p.e.setAttribute("opacity", (Math.min(1, k2 / 0.06) * 0.8 * (1 - smooth(clamp((k2 - 1.0) / 3.0, 0, 1)))).toFixed(3));
      });
    }
    // ---- H2-E026 fixes (2026-11-04): top view look "man" — the giant reads as a steel MAN seen from above: a big helmet head (crest,
    // visor rim, plate seam), shoulder plates, a broad back plate with welded seams and the spine, two arms with fists, legs
    // foreshortened below, knee plates, boots, and its shadow on the hall floor. Same 3-D skeleton as the tubes (falls the same way).
    // walker { view: "top", look: "man", persp? (0..1, 1: how much nearer = bigger), shadow?: { dir? (screen deg, 35), len? (m of
    // offset per m of height, 0.35), alpha? (0.3) } | false }
    const MANL = [-0.55, -0.83]; // toward the light (upper left of the screen)
    function manGeo() {
      if (manGeo.G) return manGeo.G;
      const B = WK.bones, K = WK.K, H0 = [B[8].p[0], B[8].p[1]], N0 = [B[6].q[0], B[6].q[1]], Sh = [B[9].p[0], B[9].p[1]], C = WK.balls[0].c;
      const ax = [N0[0] - H0[0], N0[1] - H0[1]], L = Math.hypot(ax[0], ax[1]), a = [ax[0] / L, ax[1] / L], nB = [-a[1], a[0]];
      const sp = (l, off, lat) => [H0[0] + a[0] * L * l + nB[0] * off, H0[1] + a[1] * L * l + nB[1] * off, lat];
      const W = [[-0.04, 0.8], [0.3, 1.0], [0.62, 1.2], [0.86, 1.36], [1.0, 0.92]], off = 0.66 * K;
      const back = W.map(([l, w]) => sp(l, off, -w * K)).concat(W.slice().reverse().map(([l, w]) => sp(l, off, w * K)));
      const cap = (i, ra, rb, end) => ({ a: B[i].p, b: end || B[i].q, ra: ra * K, rb: rb * K });
      const shL = (s) => [Sh[0], Sh[1], s * 1.3];
      const caps = [cap(0, 0.6, 0.5), cap(1, 0.47, 0.36), cap(2, 0.4, 0.3), cap(3, 0.62, 0.5), cap(4, 0.47, 0.36), cap(5, 0.4, 0.3), cap(8, 0.62, 0.62), cap(6, 0.78, 0.9), cap(7, 0.78, 0.9),
        { a: shL(-1), b: shL(1), ra: 0.58 * K, rb: 0.58 * K }, cap(10, 0.42, 0.42),
        { a: shL(1), b: B[11].q, ra: 0.5 * K, rb: 0.4 * K }, cap(12, 0.38, 0.31), { a: shL(-1), b: B[13].q, ra: 0.5 * K, rb: 0.4 * K }, cap(14, 0.38, 0.31)];
      const balls = [{ c: WK.balls[1].c, r: 0.5 * K, kind: "fist" }, { c: WK.balls[2].c, r: 0.5 * K, kind: "fist" }, { c: B[0].q, r: 0.42 * K, kind: "plate" }, { c: B[3].q, r: 0.44 * K, kind: "plate" },
        { c: C, r: 0.98 * K, kind: "head" }];
      return (manGeo.G = { back, sp: (l, lat) => sp(l, off, lat), caps, balls, C, K });
    }
    function manProj(o, E, p3, ph) {
      // tilt (0.5) / tiltDir (screen deg, −90): a high oblique camera — each metre of height shifts the point `tilt` m that way on
      // screen, so the standing giant rises up the frame (head, shoulders, hanging arms, legs) and lies flat once fallen
      const tl = o.tilt ?? 0.5, td = (o.tiltDir ?? -90) * D2R, tv = [Math.cos(td), Math.sin(td)];
      const q = rotF([p3[0], p3[1]], ph), Cm = o.cam ?? 26, k0 = Cm / Math.max(2, Cm - q[1]), k = 1 + (k0 - 1) * (o.persp ?? (tl ? 0 : 1)), ax = (o.axis ?? 90) * D2R, u = [Math.cos(ax), Math.sin(ax)], lat = [-u[1], u[0]], N0 = o.nadir || [960, 540];
      const wx = o.x + (u[0] * q[0] + lat[0] * p3[2]) * E.ppm, wy = o.y + (u[1] * q[0] + lat[1] * p3[2]) * E.ppm;
      const sh = o.shadow === false ? null : o.shadow || {}, sd = ((sh && sh.dir) ?? 35) * D2R, sl = (sh && sh.len) ?? 0.35;
      // draw order: higher and nearer the camera (against the tilt) comes later
      const near = -((wx - o.x) * tv[0] + (wy - o.y) * tv[1]) / E.ppm;
      return { x: N0[0] + (wx - N0[0]) * k + tv[0] * tl * q[1] * E.ppm, y: N0[1] + (wy - N0[1]) * k + tv[1] * tl * q[1] * E.ppm, k, h: q[1] + tl * near, fx: wx + Math.cos(sd) * sl * q[1] * E.ppm, fy: wy + Math.sin(sd) * sl * q[1] * E.ppm };
    }
    function capGeo(c1, r1, c2, r2) {
      const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy);
      if (d <= Math.abs(r1 - r2) + 0.5) { const bc = r1 >= r2 ? c1 : c2, br = Math.max(r1, r2); return { d: circ(bc[0], bc[1], br), round: true, c: bc, r: br }; }
      const an = Math.atan2(dy, dx), th = Math.acos(clamp((r1 - r2) / d, -1, 1)), pt = (c, r, x) => [c[0] + r * Math.cos(x), c[1] + r * Math.sin(x)];
      const P1 = pt(c1, r1, an + th), P2 = pt(c2, r2, an + th), Q2 = pt(c2, r2, an - th), Q1 = pt(c1, r1, an - th), F = (p) => `${f1(p[0])},${f1(p[1])}`;
      return { d: `M${F(P1)} L${F(P2)} A${f1(r2)},${f1(r2)} 0 ${2 * th > Math.PI ? 1 : 0} 0 ${F(Q2)} L${F(Q1)} A${f1(r1)},${f1(r1)} 0 ${2 * th < Math.PI ? 1 : 0} 0 ${F(P1)} Z`, P1, P2, Q1, Q2, an, c1, c2 };
    }
    function makeManTop(E, o, col) {
      const G = manGeo(), mk = () => { const g = el("g", {}, E.bodyG); return { g, base: el("path", { fill: col }, g), dark: el("path", { fill: shadeHex(col, 0.72) }, g), lit: el("path", { fill: shadeHex(col, 1.38) }, g), det: el("path", { fill: "none", stroke: shadeHex(col, 0.55), "stroke-linecap": "round", "stroke-linejoin": "round" }, g), x1: el("path", { fill: "#1b2026" }, g), x2: el("path", { fill: "none", "stroke-linecap": "round" }, g), x3: el("path", { fill: "none", stroke: o.edge || "#a9b6c2", "stroke-linecap": "round" }, g), bead: el("path", { fill: shadeHex(o.edge || "#8a99a9", 1.05) }, g), ink: el("path", { fill: "none", stroke: INK, "stroke-linejoin": "round" }, g) }; };
      E.man = { caps: G.caps.map(mk), balls: G.balls.map(mk), back: mk() };
      E.shG = el("g", { opacity: o.shadow === false ? 0 : ((o.shadow && o.shadow.alpha) ?? 0.3) }, null); E.G.insertBefore(E.shG, E.bodyG);
      E.manSh = Array.from({ length: G.caps.length + G.balls.length + 1 }, () => el("path", { fill: "#06090c" }, E.shG));
      if (o.body === false) E.shG.setAttribute("display", "none");
      // over (default true): the shadow, the giant and its dust go in their own clipped group that is kept LAST among the shot's
      // back objects (other top-view crowds, the phone glow, a route line all stay under the steel giant)
      if (o.over !== false) {
        const host = (E.G.parentNode && E.G.parentNode.parentNode) || E.G.parentNode; // the layer that holds every object's own group
        E.OG = el("g", {}, host); if (o.clip) E.OG.setAttribute("clip-path", clipRect(host, o.clip[0], o.clip[1], o.clip[2] - o.clip[0], o.clip[3] - o.clip[1]));
        E.OG.appendChild(E.shG); E.OG.appendChild(E.bodyG); E.OG.appendChild(E.dustG);
      }
    }
    function drawManTop(E, o, ph) {
      const G = manGeo(), M = E.man, col = o.color || "#4f5d6b", P = (p) => manProj(o, E, p, ph), items = [];
      const lw0 = Math.max(2.4, 0.045 * E.ppm), litDot = (v) => v[0] * MANL[0] + v[1] * MANL[1];
      const set = (e, d) => e.setAttribute("d", d || "M0,0");
      const clear = (X) => ["dark", "lit", "det", "x1", "x2", "x3", "bead"].forEach((k) => set(X[k], ""));
      let si = 0;
      // limbs
      G.caps.forEach((cp, i) => {
        const X = M.caps[i], A = P(cp.a), Bq = P(cp.b), r1 = cp.ra * E.ppm * A.k, r2 = cp.rb * E.ppm * Bq.k, g = capGeo([A.x, A.y], r1, [Bq.x, Bq.y], r2), lw = lw0 * (A.k + Bq.k) / 2;
        clear(X); set(X.base, g.d); set(X.ink, g.d); X.ink.setAttribute("stroke-width", f1(lw));
        if (!g.round) {
          const pLit = litDot([Math.cos(g.an + Math.PI / 2), Math.sin(g.an + Math.PI / 2)]) > 0, S1 = pLit ? g.P1 : g.Q1, S2 = pLit ? g.P2 : g.Q2, T1 = pLit ? g.Q1 : g.P1, T2 = pLit ? g.Q2 : g.P2;
          set(X.lit, polyD([S1, S2, lerpP2(S2, g.c2, 0.42), lerpP2(S1, g.c1, 0.42)])); set(X.dark, polyD([T1, T2, lerpP2(T2, g.c2, 0.3), lerpP2(T1, g.c1, 0.3)]));
          const m1 = lerpP2(S1, S2, 0.5), m2 = lerpP2(T1, T2, 0.5); set(X.det, `M${f1(m1[0])},${f1(m1[1])} L${f1(m2[0])},${f1(m2[1])}`); X.det.setAttribute("stroke-width", f1(lw * 0.7));
          set(X.x3, `M${f1(S1[0])},${f1(S1[1])} L${f1(S2[0])},${f1(S2[1])}`); X.x3.setAttribute("stroke-width", f1(lw * 0.8));
        }
        items.push({ g: X.g, h: (A.h + Bq.h) / 2 });
        const fa = [A.fx, A.fy], fb = [Bq.fx, Bq.fy], gs = capGeo(fa, cp.ra * E.ppm, fb, cp.rb * E.ppm); set(E.manSh[si++], gs.d);
      });
      // plates, fists, the head
      G.balls.forEach((b, i) => {
        const X = M.balls[i], C = P(b.c), r = b.r * E.ppm * C.k, lw = lw0 * C.k, c = [C.x, C.y];
        clear(X);
        // base = the shadowed full disc, dark (drawn above it) = the steel dome offset toward the light
        X.base.setAttribute("fill", shadeHex(col, 0.72)); X.dark.setAttribute("fill", col);
        set(X.base, circ(C.x, C.y, r)); set(X.dark, circ(C.x + MANL[0] * r * 0.12, C.y + MANL[1] * r * 0.12, r * 0.86)); set(X.lit, circ(C.x + MANL[0] * r * 0.36, C.y + MANL[1] * r * 0.36, r * 0.42));
        set(X.ink, circ(C.x, C.y, r)); X.ink.setAttribute("stroke-width", f1(lw));
        if (b.kind === "fist") { // knuckles
          const f = P([b.c[0] + 0.6, b.c[1] - 0.2, b.c[2]]), dir = [f.x - C.x, f.y - C.y], dl = Math.hypot(dir[0], dir[1]) || 1, n = [-dir[1] / dl, dir[0] / dl], u = [dir[0] / dl, dir[1] / dl];
          let d = ""; for (const s of [-0.45, 0, 0.45]) { const q0 = [c[0] + u[0] * r * 0.25 + n[0] * r * s, c[1] + u[1] * r * 0.25 + n[1] * r * s], q1 = [q0[0] + u[0] * r * 0.55, q0[1] + u[1] * r * 0.55]; d += `M${f1(q0[0])},${f1(q0[1])} L${f1(q1[0])},${f1(q1[1])} `; }
          set(X.det, d); X.det.setAttribute("stroke", INK); X.det.setAttribute("stroke-width", f1(lw * 0.6));
        } else X.det.setAttribute("stroke", shadeHex(col, 0.55));
        if (b.kind === "head") {
          const K0 = Math.hypot(1, 0.25), F = [1 / K0, -0.25 / K0], U = [0.25 / K0, 1 / K0], R = b.r;
          const on = (u, v, w) => P([b.c[0] + R * (U[0] * u + F[0] * v), b.c[1] + R * (U[1] * u + F[1] * v), b.c[2] + R * w]);
          const ln = (pts) => pts.map((q, j) => `${j ? "L" : "M"}${f1(q.x)},${f1(q.y)}`).join(" ");
          // the visor rim at the front (hidden once the face turns to the floor)
          const Fr = rotF(F, ph)[1], vis = clamp((Fr + 0.75) / 0.45, 0, 1), up = [], lo = [];
          for (let j = 0; j <= 12; j++) { const aa = (-68 + (136 * j) / 12) * D2R; up.push(on(Math.sin(0.12), Math.cos(aa) * Math.cos(0.12), Math.sin(aa) * Math.cos(0.12))); lo.push(on(Math.sin(-0.42), Math.cos(aa) * Math.cos(-0.42), Math.sin(aa) * Math.cos(-0.42))); }
          set(X.x1, ln(up.concat(lo.reverse())) + " Z"); X.x1.setAttribute("opacity", vis.toFixed(2));
          // the crest from the nape over the crown to the brow, and a plate seam across
          const crest = []; for (let j = 0; j <= 14; j++) { const bb = (-115 + (190 * j) / 14) * D2R; crest.push(on(Math.cos(bb), Math.sin(bb), 0)); }
          set(X.x2, ln(crest)); X.x2.setAttribute("stroke", INK); X.x2.setAttribute("stroke-width", f1(lw * 2.1)); set(X.x3, ln(crest)); X.x3.setAttribute("stroke-width", f1(lw * 0.9));
          const seam = []; for (let j = 0; j <= 12; j++) { const bb = (-80 + (160 * j) / 12) * D2R; seam.push(on(Math.cos(bb) * 0.96, -0.28, Math.sin(bb) * 0.96)); }
          set(X.det, ln(seam)); X.det.setAttribute("stroke-width", f1(lw * 0.7));
        }
        items.push({ g: X.g, h: C.h + (b.kind === "head" ? 0.5 : 0.15) });
        set(E.manSh[si++], circ(C.fx, C.fy, b.r * E.ppm));
      });
      // the back plate: welded seams across, the spine groove, a lit and a shadowed long edge
      {
        const X = M.back, pts = G.back.map(P), n = pts.length / 2, lw = lw0 * pts.reduce((s2, q) => s2 + q.k, 0) / pts.length, xy = pts.map((q) => [q.x, q.y]);
        clear(X); const d = polyD(xy); set(X.base, d); set(X.ink, d); X.ink.setAttribute("stroke-width", f1(lw));
        const spine = [0.02, 0.97].map((l) => P(G.sp(l, 0))), mid = [(spine[0].x + spine[1].x) / 2, (spine[0].y + spine[1].y) / 2];
        const Lft = xy.slice(0, n), Rgt = xy.slice(n).reverse(), cL = Lft.reduce((s2, q) => [s2[0] + q[0] / n, s2[1] + q[1] / n], [0, 0]);
        const leftLit = litDot([cL[0] - mid[0], cL[1] - mid[1]]) > 0, S = leftLit ? Lft : Rgt, T = leftLit ? Rgt : Lft;
        const inn = (side, k2) => side.map((q, j) => { const sq = P(G.sp([-0.04, 0.3, 0.62, 0.86, 1.0][j], 0)); return lerpP2(q, [sq.x, sq.y], k2); });
        set(X.lit, polyD(S.concat(inn(S, 0.26).reverse()))); set(X.dark, polyD(T.concat(inn(T, 0.2).reverse())));
        let dd = `M${f1(spine[0].x)},${f1(spine[0].y)} L${f1(spine[1].x)},${f1(spine[1].y)} `, beads = "";
        for (const j of [1, 2, 3]) { const c = P(G.sp([-0.04, 0.3, 0.62, 0.86, 1.0][j], 0)); dd += `M${f1(Lft[j][0])},${f1(Lft[j][1])} Q${f1(c.x)},${f1(c.y - 0)} ${f1(Rgt[j][0])},${f1(Rgt[j][1])} `;
          for (let m = 1; m < 6; m++) { const u = m / 6, q = lerpP2(lerpP2(Lft[j], [c.x, c.y], u), lerpP2([c.x, c.y], Rgt[j], u), u); beads += circ(q[0] + lw * 0.5, q[1] + lw * 0.5, lw * 0.55); } }
        set(X.det, dd); X.det.setAttribute("stroke-width", f1(lw * 0.8)); set(X.bead, beads);
        set(X.x3, `M${S.map((q) => `${f1(q[0])},${f1(q[1])}`).join(" L")}`); X.x3.setAttribute("stroke-width", f1(lw * 0.8));
        items.push({ g: X.g, h: pts.reduce((s2, q) => s2 + q.h, 0) / pts.length });
        set(E.manSh[si++], polyD(pts.map((q) => [q.fx, q.fy])));
      }
      items.sort((p, q) => p.h - q.h).forEach((it) => E.bodyG.appendChild(it.g));
    }
    const lerpP2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    OBJ.walker = { make: (g, o) => makeWalker(g, o), draw: (E, o, t, on, S) => drawWalker(E, o, t, on, S), point: (E, o, name, t, S) => walkerPoint(E, o, name, t, S),
      seat(o, sk, t, S) {
        const ob = S.objs.find((x) => x.o === o), E = ob ? ob.E : {}, ppm = E.ppm || wkPpm(o, S), m = /^back:([\d.]+)(?:-([\d.]+)@([\d.]+)-([\d.]+))?/.exec(sk || "back:0.5") || [0, "0.5"];
        let u = parseFloat(m[1]); if (m[2] != null) u = lerp(u, parseFloat(m[2]), smooth(seg(t, parseFloat(m[3]), parseFloat(m[4]))));
        const p = walkerPoint(E, o, `back:${u}`, t, S) || [o.x, o.y];
        return { x: p[0], y: p[1] + 0.05 * ppm, s: ppm / MU, z: (o.z ?? o.y) + 2, face: (m[2] != null && parseFloat(m[2]) < parseFloat(m[1]) ? -1 : 1) * (o.dir || 1), pose: "stand" };
      } };

    // ---------------------------------------------------------------- lift_car: a glass lift on the inside of a glass front
    // { type: "lift_car", id, x, y (car floor, front edge; a number or [[t, y], …] = the car travels up / down its rail), s?,
    //   doors?: [[t, 0..1]] | n (1 = open; centre-opening glass leaves), press?: t | [t…] (the call button lights: flash),
    //   grab?: [[t0, t1]] (grey fingers of the dead round the leading edges of both leaves: gone once the gap closes), rail?:
    //   [yTop, yBottom] (guide rails behind the car; default 900 px above → the floor), lit?: true (ceiling light), z? }
    // Riders: actors with `ride: "<id>"`, seat "in" / "in2" / "in3" (inside, behind the front glass) or "door" (in the doorway,
    // in front). Points: button, door (the gap), floor.
    const LC = { hw: 46, ht: 134, kb: 0.86, up: 7 };
    const lcY = (o, t) => (Array.isArray(o.y) ? keyAt(o.y, t, o.y[0][1]) : o.y);
    const lcY0 = (o) => (Array.isArray(o.y) ? o.y[0][1] : o.y);
    function makeLift(g, o) {
      const S = o._stage, E = { s: o.s || scaleAt(S.plate, lcY0(o)) * (o.scale || 1) }, { hw, ht, kb, up } = LC, bx = hw * kb, btop = -up - ht * kb;
      E.rail = el("g", {}, S.back || g);
      E.back = el("g", {}, null);
      E.backIn = el("g", {}, E.back);
      const B = E.backIn;
      pth(B, `M${-hw},${-ht} L${hw},${-ht} L${bx},${btop} L${-bx},${btop} Z`, o.lit === false ? "#9aa0a3" : "#f4f1e4", 0);
      pth(B, `M${-hw},0 L${-hw},${-ht} L${-bx},${btop} L${-bx},${-up} Z M${hw},0 L${hw},${-ht} L${bx},${btop} L${bx},${-up} Z`, "#bfe0ea", 0, { "fill-opacity": 0.2 });
      pth(B, `M${-bx},${-up} L${bx},${-up} L${bx},${btop} L${-bx},${btop} Z`, "#cfe8f0", 0, { "fill-opacity": 0.12 });
      pth(B, `M${-hw},0 L${hw},0 L${bx},${-up} L${-bx},${-up} Z`, "#5d6368", 1.4);
      pth(B, `M${-bx},${-up} L${-bx},${btop} L${bx},${btop} L${bx},${-up} M${-hw},${-ht} L${-bx},${btop} M${hw},${-ht} L${bx},${btop} M${-bx},${-up - 58} L${bx},${-up - 58}`, null, 0, { stroke: "#8c959c", "stroke-width": 2 });
      if (o.lit !== false) pth(B, `M${-hw + 10},${-ht + 1.5} L${hw - 10},${-ht + 1.5} L${bx - 9},${btop - 1} L${-bx + 9},${btop - 1} Z`, "#ffffff", 0, { opacity: 0.9 });
      // front: posts, beam, sill, fixed side panels, the two leaves, button panel, reflections
      E.G = el("g", {}, g);
      E.fix = el("g", {}, E.G);
      pth(E.fix, `M${-hw},${-ht} L-22,${-ht} L-22,0 L${-hw},0 Z M22,${-ht} L${hw},${-ht} L${hw},0 L22,0 Z`, "#cfe8f0", 0, { "fill-opacity": 0.18 });
      pth(E.fix, `M-22,${-ht} L-22,0 M22,${-ht} L22,0`, null, 0, { stroke: "#7d868d", "stroke-width": 2.4 });
      E.leaves = [-1, 1].map((sd) => { const G = el("g", {}, E.G); pth(G, sd < 0 ? `M-22,${-ht + 2} L0,${-ht + 2} L0,-1 L-22,-1 Z` : `M0,${-ht + 2} L22,${-ht + 2} L22,-1 L0,-1 Z`, "#d6edf3", 0, { "fill-opacity": 0.24 }); pth(G, sd < 0 ? `M-22,${-ht + 2} L-22,-1 M-0.8,${-ht + 2} L-0.8,-1` : `M0.8,${-ht + 2} L0.8,-1 M22,${-ht + 2} L22,-1`, null, 0, { stroke: "#5f686f", "stroke-width": 2.6 }); pth(G, sd < 0 ? `M-18,-30 L-12,-30 L-4,-110 L-10,-110 Z` : `M6,-24 L9,-24 L17,-100 L14,-100 Z`, "#ffffff", 0, { opacity: 0.32 }); return { G, sd }; });
      E.hands = el("g", { opacity: 0 }, E.G);
      E.handL = el("g", {}, E.hands); E.handR = el("g", {}, E.hands);
      for (const [G, sd] of [[E.handL, -1], [E.handR, 1]]) {
        pth(G, sd < 0 ? "M-9,-58 L-1,-60 L-1,-50 L-7,-46 L-14,-40 L-16,-48 Z" : "M9,-64 L1,-66 L1,-55 L6,-52 L13,-45 L16,-53 Z", "#a7b09a", 1.6);
        for (let i = 0; i < 4; i++) { const y = (sd < 0 ? -61 : -67) + i * 2.9; pth(G, sd < 0 ? `M-4,${y} L1.6,${y} Q3.2,${y + 1.2} 1.6,${y + 2.4} L-4,${y + 2.4} Z` : `M4,${y} L-1.6,${y} Q-3.2,${y + 1.2} -1.6,${y + 2.4} L4,${y + 2.4} Z`, "#b5bea8", 0.9); }
      }
      pth(E.G, `M${-hw - 5},${-ht - 7} L${hw + 5},${-ht - 7} L${hw + 5},${-ht} L${-hw - 5},${-ht} Z`, "#6d767d", 2.4);
      pth(E.G, `M${-hw - 5},${-ht} L${-hw},${-ht} L${-hw},0 L${-hw - 5},0 Z M${hw},${-ht} L${hw + 5},${-ht} L${hw + 5},0 L${hw},0 Z`, "#7d868d", 2.2);
      pth(E.G, `M${-hw - 6},0 L${hw + 6},0 L${hw + 6},6 L${-hw - 6},6 Z`, "#3e4449", 2.2);
      pth(E.G, `M-10,${-ht - 5} L10,${-ht - 5} L10,${-ht - 2} L-10,${-ht - 2} Z`, "#1d2024", 0);
      E.arrow = pth(E.G, `M-3,${-ht - 2.6} L0,${-ht - 4.8} L3,${-ht - 2.6} Z`, "#3a3a3a", 0);
      // button panel on the right fixed panel's inner post
      pth(E.G, "M25,-70 L31,-70 L31,-54 L25,-54 Z", "#2a2e33", 1.2);
      E.btn = [-66, -62, -58].map((y) => el("circle", { cx: 28, cy: y, r: 1.25, fill: "#d8dde0", stroke: INK, "stroke-width": 0.5 }, E.G));
      E.flash = pth(E.G, "M0,0", null, 0, { stroke: "#fff1b0", "stroke-width": 0.9, opacity: 0 });
      // crosshead + cables
      E.top = el("g", {}, E.G);
      pth(E.top, `M-14,${-ht - 7} L14,${-ht - 7} L10,${-ht - 15} L-10,${-ht - 15} Z`, "#4a5157", 1.8);
      E.cab = pth(E.top, "M0,0", null, 0, { stroke: "#25292d", "stroke-width": 1.3 });
      return E;
    }
    function drawLift(E, o, t, on, S) {
      adopt(E, o, S);
      const y = lcY(o, t), s = E.s, { hw, ht } = LC;
      o._z = o.z ?? lcY0(o);
      for (const e of [E.G, E.back, E.rail]) e.setAttribute("opacity", on ? 1 : 0);
      if (!on) return;
      const tr = `translate(${f1(o.x)},${f1(y)}) scale(${s.toFixed(4)})`;
      E.G.setAttribute("transform", tr); E.back.setAttribute("transform", tr);
      const v = clamp(kv(o.doors, t, 0), 0, 1), off = 21 * smooth(v);
      E.leaves.forEach((L) => L.G.setAttribute("transform", `translate(${f1(L.sd * off)},0)`));
      const gap = off * 2, gr = inRanges(o.grab, t) && gap > 3;
      E.hands.setAttribute("opacity", gr ? 1 : 0);
      if (gr) { const jx = Math.sin(t * 19) * 0.6, jy = Math.sin(t * 13) * 0.8; E.handL.setAttribute("transform", `translate(${f1(-off + jx)},${f1(jy)})`); E.handR.setAttribute("transform", `translate(${f1(off - jx)},${f1(-jy)})`); }
      let pf = -1; for (const a of tlist(o.press)) if (t >= a) pf = t - a;
      E.btn[1].setAttribute("fill", pf >= 0 ? "#ffd25a" : "#d8dde0");
      if (pf >= 0 && pf < 0.3) { E.flash.setAttribute("d", star(28, -62, 2 + pf * 10, 4 + pf * 22, 8, 0.2)); E.flash.setAttribute("opacity", (1 - pf / 0.3).toFixed(3)); } else E.flash.setAttribute("opacity", 0);
      // moving? the arrow lights
      const vy = lcY(o, t + 0.05) - y; E.arrow.setAttribute("fill", Math.abs(vy) > 0.05 ? "#7dff8a" : "#3a3a3a"); E.arrow.setAttribute("transform", vy > 0.05 ? `rotate(180 0 ${-ht - 3.7})` : "");
      const rt = o.rail ? o.rail[0] : lcY0(o) - 900, rb = o.rail ? o.rail[1] : lcY0(o);
      E.cab.setAttribute("d", `M-4,${-ht - 15} L-4,${f1((rt - y) / s)} M4,${-ht - 15} L4,${f1((rt - y) / s)}`);
      if (!E.railDone) { E.railDone = true; for (const sd of [-1, 1]) { const x = o.x + sd * (hw + 9) * s; pth(E.rail, `M${f1(x - 2.5 * s)},${f1(rt)} L${f1(x + 2.5 * s)},${f1(rt)} L${f1(x + 2.5 * s)},${f1(rb)} L${f1(x - 2.5 * s)},${f1(rb)} Z`, "#5b646b", 1.8); pth(E.rail, `M${f1(x)},${f1(rt)} L${f1(x)},${f1(rb)}`, null, 0, { stroke: "#9aa3aa", "stroke-width": f1(Math.max(1, s)) }); } }
    }
    OBJ.lift_car = { make: (g, o) => makeLift(g, o), draw: (E, o, t, on, S) => drawLift(E, o, t, on, S),
      seat(o, sk, t, S) { const ob = S.objs.find((x) => x.o === o), s = ob ? ob.E.s : o.s || scaleAt(S.plate, lcY0(o)), y = lcY(o, t), z = o.z ?? lcY0(o), Q = { in: [-18, -3.5, -1], in2: [17, -3.5, -1], in3: [0, -5.5, -1.5], door: [0, -1, 1] }[sk] || [-18, -3.5, -1]; return { x: o.x + Q[0] * s, y: y + Q[1] * s, s, z: z + Q[2], face: sk === "in2" ? -1 : 1, pose: "stand" }; },
      point(E, o, name, t, S) { const s = E.s || o.s || scaleAt(S.plate, lcY0(o)), y = lcY(o, t); return name === "button" ? [o.x + 28 * s, y - 62 * s] : name === "floor" ? [o.x, y] : [o.x, y - 70 * s]; } };

    // ---------------------------------------------------------------- cradle: the window-cleaning cradle on its two cables
    // { type: "cradle", id, x, y (platform floor centre at t 0, level), s?, len? (m, 4), top?: [[x, y], [x, y]] (the two davit sheaves
    //   on the roof, stage px; default 320 px above the hanger tops), state?: "parked" | "hang" (default) | "crooked",
    //   drop?: { at, dur, by } (both cables pay out `by` px, fast, swinging), jam?: { at, end?: 0 | 1 (the cable that jams: 0 left),
    //   tilt? (deg, 28), dur? (0.7) } (that end stops dead, the other runs on until the platform hangs crooked, then sways),
    //   crooked?: { end, tilt } (the static hung-crooked state, Day 31), sway? (px, 4), saw?: [[t0, t1]] (someone saws the
    //   running cable at `sawAt` u along it from the top, 0.05: it judders, sparks, strands fray), fray?: 0..1, davit?: { roof: y }
    //   (draw the two davit arms down to the roof y), rail?: true (parked: the roof trolley rail under it), brake?: t (the brakes let
    //   off: a puff at each hanger), color? (hangers, "#d8a924"), z? }
    // Riders: `ride: "<id>"`, seat "p:0.3" (u along the platform 0 left … 1 right) or "left" / "mid" / "right"; they stand on the
    // platform floor and tip with it (`rideRot`); legs behind the front kick plate + rail. Points: a, b (cable ends), saw, p:u.
    const CR = { up: 100, end: 6 };
    function crGeo(o, S, t) {
      const s = o.s || scaleAt(S.plate, o.y) * (o.scale || 1), W = (o.len ?? 4) * MU, D = (W - 2 * CR.end) * s;
      const A0 = [o.x - D / 2, o.y - CR.up * s], B0 = [o.x + D / 2, o.y - CR.up * s], T = o.top || [[A0[0], A0[1] - 320], [B0[0], B0[1] - 320]];
      let la = A0[1] - T[0][1], lb = B0[1] - T[1][1], sw = 0, wob = 0;
      const dr = o.drop, jm = o.jam || (o.state === "crooked" || o.crooked ? { at: -1e9, end: (o.crooked || {}).end ?? 0, tilt: (o.crooked || {}).tilt ?? 28, dur: 0.01 } : null);
      const pay = (tt) => (dr ? dr.by * Math.pow(clamp((tt - (dr.at ?? 0)) / (dr.dur ?? 1.6), 0, 1), 1.5) : 0);
      if (jm && t >= jm.at) {
        const p0 = pay(jm.at), tau = t - jm.at, ex = D * Math.sin((jm.tilt ?? 28) * D2R) * smooth(clamp(tau / (jm.dur ?? 0.7), 0, 1)) + D * 0.035 * Math.exp(-1.8 * tau) * Math.sin(8 * tau) * (tau > (jm.dur ?? 0.7) ? 1 : 0);
        if ((jm.end ?? 0) === 0) { la += p0; lb += p0 + ex; } else { la += p0 + ex; lb += p0; }
        if (jm.at > -1e8) sw += 18 * Math.exp(-1.1 * tau) * Math.sin(3.1 * tau);
        wob = tau;
      } else { const p = pay(t); la += p; lb += p; }
      if (dr && t >= (dr.at ?? 0)) { const tau = t - (dr.at ?? 0); sw += 12 * Math.exp(-0.7 * tau) * Math.sin(2.6 * tau); }
      sw += (o.sway ?? 4) * Math.sin(t * 0.9 + 0.4) * (o.state === "parked" ? 0 : 1);
      if (o.state === "parked") { la = A0[1] - T[0][1]; lb = B0[1] - T[1][1]; }
      const A = [T[0][0] + sw, T[0][1] + la], dy = clamp(T[1][1] + lb - A[1], -D * 0.95, D * 0.95), B = [A[0] + Math.sqrt(D * D - dy * dy), A[1] + dy];
      return { s, W, D, T, A, B, rot: Math.atan2(B[1] - A[1], B[0] - A[0]) / D2R, wob };
    }
    const crLocal = (G, p) => { const r = G.rot * D2R, c = Math.cos(r), sn = Math.sin(r), x = (p[0] - CR.end) * G.s, y = (p[1] + CR.up) * G.s; return [G.A[0] + x * c - y * sn, G.A[1] + x * sn + y * c]; };
    function makeCradle(g, o) {
      const S = o._stage, G0 = crGeo(o, S, 0), W = G0.W, E = {}, hc = o.color || "#d8a924", al = "#b9c1c7";
      E.cab = el("g", {}, g);
      E.cA = pth(E.cab, "M0,0", null, 0, { stroke: INK, "stroke-width": 3 }); E.cB = pth(E.cab, "M0,0", null, 0, { stroke: INK, "stroke-width": 3 });
      E.cA2 = pth(E.cab, "M0,0", null, 0, { stroke: "#b8c2c9", "stroke-width": 1.4 }); E.cB2 = pth(E.cab, "M0,0", null, 0, { stroke: "#b8c2c9", "stroke-width": 1.4 });
      E.fr = pth(E.cab, "M0,0", null, 0, { stroke: "#cfd5d9", "stroke-width": 1.1 });
      E.sp = OBJ.sparks.make(el("g", {}, g), { n: 18, seed: 26 });
      E.dav = el("g", {}, g);
      E.back = el("g", {}, null);
      const Bk = el("g", {}, E.back); E.bk = Bk;
      pth(Bk, `M0,-63 L${W},-63 M0,-34 L${W},-34`, null, 0, { stroke: "#7f878d", "stroke-width": 2.6 });
      let st = ""; for (let x = 0; x <= W + 0.1; x += W / 6) st += `M${f1(x)},0 L${f1(x)},-63 `; pth(Bk, st, null, 0, { stroke: "#7f878d", "stroke-width": 2 });
      E.G = el("g", {}, g); const F = el("g", {}, E.G); E.fg = F;
      pth(F, `M-2,0 L${W + 2},0 L${W + 2},5 L-2,5 Z`, "#4e565c", 2);
      pth(F, `M0,0 L${W},0 L${W},-15 L0,-15 Z`, al, 2);
      pth(F, `M2,-11 L${W - 2},-11`, null, 0, { stroke: "#dfe5e8", "stroke-width": 1.2, opacity: 0.8 });
      st = ""; for (let x = 0; x <= W + 0.1; x += W / 6) st += `M${f1(x)},-15 L${f1(x)},-63 `; pth(F, st, null, 0, { stroke: INK, "stroke-width": 4.2 }); pth(F, st, null, 0, { stroke: "#c9cfd3", "stroke-width": 2.2 });
      for (const y of [-63, -36]) { pth(F, `M-1,${y} L${W + 1},${y}`, null, 0, { stroke: INK, "stroke-width": 5 }); pth(F, `M-1,${y} L${W + 1},${y}`, null, 0, { stroke: "#d4d9dc", "stroke-width": 3 }); }
      for (const x0 of [0, W]) { const sd = x0 ? -1 : 1; pth(F, `M${x0},5 L${x0},-70 L${f1(x0 + sd * CR.end)},${-CR.up} L${f1(x0 + sd * CR.end * 2.2)},-63 L${f1(x0 + sd * CR.end * 2.2)},-15`, null, 0, { stroke: INK, "stroke-width": 5.5 }); pth(F, `M${x0},5 L${x0},-70 L${f1(x0 + sd * CR.end)},${-CR.up} L${f1(x0 + sd * CR.end * 2.2)},-63 L${f1(x0 + sd * CR.end * 2.2)},-15`, null, 0, { stroke: hc, "stroke-width": 3.2 }); pth(F, circ(x0 + sd * CR.end, -CR.up, 2.6), "#5b646b", 1.4); }
      if (o.state === "parked" && o.rail !== false) { for (const x0 of [W * 0.15, W * 0.85]) { pth(F, `M${f1(x0 - 9)},5 L${f1(x0 + 9)},5 L${f1(x0 + 7)},10 L${f1(x0 - 7)},10 Z`, "#3e4449", 1.4); pth(F, circ(x0 - 4.5, 12, 2.6) + circ(x0 + 4.5, 12, 2.6), "#2a2e33", 1.2); } }
      E.puff = Array.from({ length: 8 }, () => el("circle", { fill: "#d9d6cf", stroke: "#8e8a80", "stroke-width": 1, opacity: 0 }, E.G));
      return E;
    }
    function drawCradle(E, o, t, on, S) {
      adopt(E, o, S);
      for (const e of [E.G, E.back, E.cab, E.dav]) e.setAttribute("opacity", on ? 1 : 0);
      if (!on) { OBJ.sparks.draw(E.sp, { x: 0, y: 0 }, t, false, S); return; }
      const G = crGeo(o, S, t), s = G.s;
      o._z = o.z ?? o.y;
      const tr = `translate(${f1(G.A[0])},${f1(G.A[1])}) rotate(${f1(G.rot)}) scale(${s.toFixed(4)}) translate(${-CR.end},${CR.up})`;
      E.G.setAttribute("transform", tr); E.back.setAttribute("transform", tr);
      // cables: the running one (the one not jammed) can be sawn
      const jm = o.jam || o.crooked, run = jm ? 1 - (jm.end ?? 0) : 1, sawing = inRanges(o.saw, t);
      let fray = o.fray ?? 0; for (const [a, b] of o.saw || []) fray += clamp(t - a, 0, b - a) / 4; fray = clamp(fray, 0, 0.8);
      const cab = (Tp, P, k) => { if (!(sawing && k === run)) return `M${P2(Tp)} L${P2(P)}`; const n = 12; let d = `M${P2(Tp)}`; for (let i = 1; i <= n; i++) { const u = i / n, j = Math.sin(t * 90 + i * 2.1) * 2.2 * Math.sin(u * Math.PI) * (1 - u * 0.6); d += ` L${f1(lerp(Tp[0], P[0], u) + j)},${f1(lerp(Tp[1], P[1], u))}`; } return d; };
      const dA = cab(G.T[0], G.A, 0), dB = cab(G.T[1], G.B, 1), cw = Math.max(1.4, 1.2 * s);
      E.cA.setAttribute("d", dA); E.cB.setAttribute("d", dB); E.cA2.setAttribute("d", dA); E.cB2.setAttribute("d", dB);
      for (const e of [E.cA, E.cB]) e.setAttribute("stroke-width", f1(cw + 2.6)); for (const e of [E.cA2, E.cB2]) e.setAttribute("stroke-width", f1(cw));
      const Tp = G.T[run], Pp = run ? G.B : G.A, su = o.sawAt ?? 0.05, sp = [lerp(Tp[0], Pp[0], su), lerp(Tp[1], Pp[1], su)];
      if (fray > 0) { let d = ""; const n = Math.round(2 + fray * 6); for (let i = 0; i < n; i++) { const a = (i / n) * 3.2 - 1.6 + 0.3, L = (4 + fray * 16) * Math.max(1, s * 0.7) * (0.6 + (i % 3) * 0.25); d += `M${P2(sp)} q${f1(Math.cos(a) * L * 0.6)},${f1(Math.sin(a) * L * 0.3 - 2)} ${f1(Math.cos(a) * L)},${f1(Math.sin(a) * L * 0.6 + 2)} `; } E.fr.setAttribute("d", d); } else E.fr.setAttribute("d", "M0,0");
      OBJ.sparks.draw(E.sp, { x: sp[0], y: sp[1], angle: 70, spread: 80, len: 60 * Math.max(1, s * 0.6), rate: 3 }, t, sawing, S);
      // davit arms
      if (o.davit && !E.davDone) { E.davDone = true; for (const [i, T] of G.T.entries()) { const back = (o.davit.back ?? 60) * (i ? 1 : 1) * (o.davit.side ?? -1), ry = o.davit.roof; pth(E.dav, `M${f1(T[0])},${f1(T[1])} L${f1(T[0] + back)},${f1(T[1] - 4)} L${f1(T[0] + back)},${f1(ry)}`, null, 0, { stroke: INK, "stroke-width": 9 }); pth(E.dav, `M${f1(T[0])},${f1(T[1])} L${f1(T[0] + back)},${f1(T[1] - 4)} L${f1(T[0] + back)},${f1(ry)}`, null, 0, { stroke: "#c9cfd3", "stroke-width": 5.5 }); pth(E.dav, circ(T[0], T[1], 5.5), "#5b646b", 2); } }
      // brakes off: a puff at each hanger
      const bt = o.brake != null ? t - o.brake : -1;
      E.puff.forEach((p, i) => { if (!(bt >= 0 && bt < 1.1)) { p.setAttribute("opacity", 0); return; } const x0 = i < 4 ? CR.end : G.W - CR.end, a = -1.2 + (i % 4) * 0.8, u = bt / 1.1; p.setAttribute("cx", f1(x0 + Math.cos(a) * 18 * u)); p.setAttribute("cy", f1(-CR.up - 6 + Math.sin(a) * 10 * u - 10 * u)); p.setAttribute("r", f1(3 + 7 * u)); p.setAttribute("opacity", (0.8 * (1 - u)).toFixed(3)); });
    }
    function crSeatU(sk) { const n = { left: 0.22, mid: 0.5, right: 0.78, a: 0.2, b: 0.8 }; if (sk in n) return n[sk]; const m = /^p:([\d.]+)/.exec(sk || ""); return m ? clamp(parseFloat(m[1]), 0.04, 0.96) : 0.3; }
    OBJ.cradle = { make: (g, o) => makeCradle(g, o), draw: (E, o, t, on, S) => drawCradle(E, o, t, on, S),
      seat(o, sk, t, S) { const G = crGeo(o, S, t), p = crLocal(G, [crSeatU(sk) * G.W, -1.5]); return { x: p[0], y: p[1], s: G.s, rot: G.rot, z: (o.z ?? o.y) - 1, face: 1, pose: "stand" }; },
      point(E, o, name, t, S) { const G = crGeo(o, S, t); if (name === "a") return G.A; if (name === "b") return G.B; if (name === "saw") { const jm = o.jam || o.crooked, run = jm ? 1 - (jm.end ?? 0) : 1, Tp = G.T[run], P = run ? G.B : G.A, su = o.sawAt ?? 0.05; return [lerp(Tp[0], P[0], su), lerp(Tp[1], P[1], su)]; } return crLocal(G, [crSeatU(name) * G.W, -1.5]); } };

    // ===== H2-E020 v05 (2026-11-07, intern): lamp_bar + follow_spot — guide/set-pieces.md "H2-E020 v05". Additive (new types only).
    {
      const eKey = (k, t, d0) => { if (k == null) return d0; if (typeof k === "number") return k; if (!k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smooth((t - k[i][0]) / (k[i + 1][0] - k[i][0] || 1))); return k[k.length - 1][1]; };
      const lKey = (k, t, d0) => { if (k == null) return d0; if (typeof k === "number") return k; if (!k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (t - k[i][0]) / (k[i + 1][0] - k[i][0] || 1)); return k[k.length - 1][1]; };
      const pKey = (k, t) => { if (!Array.isArray(k) || !k.length) return null; if (!Array.isArray(k[0][1])) return k; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) { const u = smooth((t - k[i][0]) / (k[i + 1][0] - k[i][0] || 1)); return [lerp(k[i][1][0], k[i + 1][1][0], u), lerp(k[i][1][1], k[i + 1][1][1], u)]; } return k[k.length - 1][1]; };
      const Pp = (par, d, fill, w, extra) => el("path", { d: d || "M0,0", fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 3, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par);
      const LMU = 57; // rig units per metre
      const f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
      // ---------------------------------------------------------------- lamp_bar
      // { type: "lamp_bar", id, x (centre, stage px), y: px | [[t, y]] (the bar's screen y; keys ease in / out like a motor), s? (figure
      //   scale at the bar's depth; else sAt: y → scaleAt(plate, y), else 1), len? (m, 4.5) | w? (px), top? (px, −60: where the two
      //   cables go up into the grid), lamps? (6), lit?: 0..1 | [[t, v]] (the lamps on: lens glow + soft cones down), cones? (true),
      //   sway? (px at s 1, 2), stop?: t | [t…] | [{ t, amp }] (a jolt: it swings and settles; every key where it stops moving does
      //   this by itself), tilt?: deg | [[t, deg]], judder?: [[t0, t1]] (the motor running: a fine shake), clips?: [{ u (0..1 along the
      //   bar), len? (m, 1.3: his head clear under the bar, the strap showing) }] (a belt strap hanging from the bar — a rider clipped on: actor `ride: "<id>", seat: "clip:0"`),
      //   crates?: [{ u, from: [x, y] (where it sits before: bottom centre), hook: t (hooked on → hangs under the bar and rides),
      //   size? (m, 0.6), sling? (m, 0.75), kind?: "box" | "wrap" (shrink-wrapped tins), color? }], color?, layer? ("back" default: behind the actors), z? }
      // Riders: seat "clip:i" (the belt at strap i's end, any pose, legs free; swings), "hang:i" (pose harness_hang, the waist at the
      // strap end). Points: a, b (the bar's ends), "u:0.4" (on the bar), "clip:i" (the strap end), "crate:i".
      const LB_LAMP = { w: 12, h: 20 };
      function lbStops(o) {
        const out = [], k = o.y;
        if (Array.isArray(k)) for (let i = 1; i < k.length; i++) { const d = k[i][1] - k[i - 1][1]; if (Math.abs(d) > 2) out.push({ t: k[i][0], a: Math.sign(d) * Math.min(1, Math.abs(d) / 220) }); }
        for (const st of [].concat(o.stop == null ? [] : o.stop)) out.push(typeof st === "number" ? { t: st, a: 1 } : { t: st.t, a: st.amp ?? 1 });
        return out;
      }
      function lbGeo(o, S, t) {
        if (!o._lbStops) o._lbStops = lbStops(o);
        const s = o.s || (o.sAt != null && S ? scaleAt(S.plate, o.sAt) : 1), W = o.w || (o.len ?? 4.5) * LMU * s, y = eKey(o.y, t, 300);
        let sw = (o.sway ?? 2) * s * Math.sin(t * 1.1 + 0.7), kick = 0;
        for (const st of o._lbStops) { const tau = t - st.t; if (tau > 0 && tau < 9) { sw += 7 * s * st.a * Math.exp(-0.9 * tau) * Math.sin(2.4 * tau); kick += st.a * Math.exp(-0.7 * tau) * Math.sin(3.1 * tau - 0.5); } }
        let jd = 0; for (const [a, b] of o.judder || []) if (t >= a && t < b) jd = 0.8 * s * Math.sin(t * 61);
        const tl = eKey(o.tilt, t, 0) * D2R, c = Math.cos(tl), sn = Math.sin(tl), cx = o.x + sw;
        const A = [cx - (W / 2) * c, y + jd - (W / 2) * sn], B = [cx + (W / 2) * c, y + jd + (W / 2) * sn];
        return { s, W, y, sw, kick, tl, A, B, top: o.top ?? -60, at: (u) => [lerp(A[0], B[0], u), lerp(A[1], B[1], u)] };
      }
      // a thing hanging from the bar (a strap, a crate's sling) swings as a pendulum behind the bar's own sway (deg, + = toward +x)
      const lbPhi = (o, G, t, i) => 3 * Math.sin(t * 1.7 + i * 2.3) + 15 * G.kick + (o.swing ?? 0) * Math.sin(t * 2.2 + i);
      function lbClip(o, G, t, i) {
        const c = (o.clips || [])[i] || { u: 0.5 }, P0 = G.at(c.u ?? 0.5), Lp = (c.len ?? 1.3) * LMU * G.s, r = lbPhi(o, G, t, i) * D2R;
        return { P0, E: [P0[0] + Math.sin(r) * Lp, P0[1] + Math.cos(r) * Lp], r };
      }
      function lbCrate(o, G, t, i) {
        const c = (o.crates || [])[i], sz = (c.size ?? 0.6) * LMU * G.s, P0 = G.at(c.u ?? 0.5), r = lbPhi(o, G, t, 10 + i) * D2R * 0.7, Ls = (c.sling ?? 0.75) * LMU * G.s; // the sling hangs it below the lamps
        const hang = [P0[0] + Math.sin(r) * (Ls + sz), P0[1] + Math.cos(r) * (Ls + sz)]; // bottom centre when hanging
        const k = c.hook == null ? 0 : smooth(clamp((t - c.hook) / 0.4, 0, 1)), from = c.from || hang;
        return { sz, P0, r: r * k, k, at: [lerp(from[0], hang[0], k), lerp(from[1], hang[1], k)] };
      }
      function makeLampBar(g, o) {
        const E = { G: el("g", {}, g) }, col = o.color || "#3a4046", n = o.lamps ?? 6;
        E.cab = [0, 1].map(() => [Pp(E.G, "", null, 3.4), Pp(E.G, "", null, 0, { stroke: "#b8c0c6", "stroke-width": 1.3 })]);
        E.cones = el("g", {}, E.G);
        E.cone = Array.from({ length: n }, () => Pp(E.cones, "", "#ffe9b0", 0, { opacity: 0 }));
        E.straps = (o.clips || []).map(() => ({ s: Pp(E.G, "", null, 3.2), c: Pp(E.G, "", null, 0, { stroke: "#2a2d31", "stroke-width": 1.8 }), k: Pp(E.G, "", "#c9cfd4", 1) }));
        E.crates = (o.crates || []).map((c) => { const cg = el("g", {}, E.G), sl = Pp(E.G, "", null, 1.4, { stroke: "#2b2b2b" }); const box = el("g", {}, cg);
          if (c.kind === "wrap") { Pp(box, "M-50,-100 L50,-100 L50,0 L-50,0 Z", "#d9dde0", 4); for (const x of [-30, 0, 30]) for (const y of [-80, -48, -16]) Pp(box, `M${x - 13},${y - 14} L${x + 13},${y - 14} L${x + 13},${y + 14} L${x - 13},${y + 14} Z`, c.color || "#c9a24a", 2.2); Pp(box, "M-50,-100 L50,-100 L50,0 L-50,0 Z", "#ffffff", 0, { opacity: 0.35 }); Pp(box, "M-40,-90 L-10,-60 M10,-90 L44,-56 M-44,-30 L-20,-6", null, 0, { stroke: "#ffffff", "stroke-width": 3, opacity: 0.8 }); }
          else { Pp(box, "M-50,-100 L50,-100 L50,0 L-50,0 Z", c.color || "#b88a52", 4); Pp(box, "M-50,-62 L50,-62 M-8,-100 L-8,-62 M8,-100 L8,-62", null, 0, { stroke: "#7a5a32", "stroke-width": 3 }); Pp(box, "M-50,-100 L50,-100 L50,0 L-50,0 Z", null, 4); }
          return { g: cg, box, sl }; });
        E.bar = el("g", {}, E.G);
        E.lamps = [];
        for (let i = 0; i < n; i++) {
          const lg = el("g", {}, E.bar), u = n === 1 ? 0.5 : 0.08 + (0.84 * i) / (n - 1);
          // yoke from the bar, a black lamp body hanging from it (lens toward the floor, a little forward), barn-door flaps
          Pp(lg, "M-7,0 L-7,13 M7,0 L7,13 M-7,1 L7,1", null, 0, { stroke: INK, "stroke-width": 3.6 }); Pp(lg, "M-7,0 L-7,13 M7,0 L7,13", null, 0, { stroke: "#6f777e", "stroke-width": 1.6 });
          const body = el("g", { transform: "translate(0,12) rotate(-14)" }, lg);
          Pp(body, `M${-LB_LAMP.w / 2},-3 L${LB_LAMP.w / 2},-3 L${LB_LAMP.w / 2 + 1.6},${LB_LAMP.h} L${-LB_LAMP.w / 2 - 1.6},${LB_LAMP.h} Z`, "#1d1f22", 2.6);
          Pp(body, `M${-LB_LAMP.w / 2 + 1.5},0 L${-LB_LAMP.w / 2 + 2.6},${LB_LAMP.h - 2}`, null, 0, { stroke: "#5d656c", "stroke-width": 1.2 });
          Pp(body, `M${-LB_LAMP.w / 2 - 4},${LB_LAMP.h + 5} L${-LB_LAMP.w / 2 - 1.6},${LB_LAMP.h} M${LB_LAMP.w / 2 + 4},${LB_LAMP.h + 5} L${LB_LAMP.w / 2 + 1.6},${LB_LAMP.h}`, null, 0, { stroke: INK, "stroke-width": 2.4 });
          const lens = el("ellipse", { cx: 0, cy: LB_LAMP.h, rx: LB_LAMP.w / 2 + 1.4, ry: 2.6, fill: "#3b3f43", stroke: "#8b9399", "stroke-width": 1.2 }, body);
          const glow = el("ellipse", { cx: 0, cy: LB_LAMP.h + 2, rx: LB_LAMP.w, ry: 6, fill: "#ffe7a6", opacity: 0 }, body);
          E.lamps.push({ g: lg, u, lens, glow });
        }
        E.pipe = [Pp(E.bar, "", null, 0, { stroke: INK, "stroke-width": 7.4 }), Pp(E.bar, "", null, 0, { stroke: col, "stroke-width": 4.6 }), Pp(E.bar, "", null, 0, { stroke: "#8d959c", "stroke-width": 1.2, opacity: 0.9 })];
        E.ends = [0, 1].map(() => Pp(E.bar, "", "#5b636a", 2));
        return E;
      }
      function drawLampBar(E, o, t, on, S) {
        if (o.layer && o.layer !== "back" && !E._ad && S) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = lbGeo(o, S, t), s = G.s, Wu = G.W / s, lit = clamp(lKey(o.lit, t, 0), 0, 1);
        o._z = o.z ?? G.y;
        // cables: from the grid (fixed anchors) down to the bar's ends — the sway shows in their angle
        const anc = [[o.x - G.W / 2 * 0.92, G.top], [o.x + G.W / 2 * 0.92, G.top]], ends = [G.at(0.04), G.at(0.96)];
        E.cab.forEach(([a, b], i) => { const d = `M${P2(anc[i])} L${P2(ends[i])}`; a.setAttribute("d", d); b.setAttribute("d", d); a.setAttribute("stroke-width", f1(Math.max(2.2, 3.4 * s))); b.setAttribute("stroke-width", f1(Math.max(1, 1.3 * s))); });
        // the bar + lamps, in bar units (scale s, along the tilt)
        E.bar.setAttribute("transform", `translate(${P2(G.A)}) rotate(${f1(G.tl / D2R)}) scale(${s.toFixed(4)})`);
        const pd = `M0,0 L${f1(Wu)},0`; E.pipe.forEach((p) => p.setAttribute("d", pd));
        E.ends[0].setAttribute("d", `M-3,-4 L3,-4 L3,4 L-3,4 Z`); E.ends[1].setAttribute("d", `M${f1(Wu - 3)},-4 L${f1(Wu + 3)},-4 L${f1(Wu + 3)},4 L${f1(Wu - 3)},4 Z`);
        E.lamps.forEach((L, i) => {
          L.g.setAttribute("transform", `translate(${f1(L.u * Wu)},2)`);
          L.lens.setAttribute("fill", lit > 0.05 ? "#fff3cc" : "#3b3f43"); L.glow.setAttribute("opacity", f3(0.55 * lit));
          // the cone: from the lens toward the floor (stage px), soft
          const c = E.cone[i];
          if (lit > 0.02 && o.cones !== false) { const p = G.at(L.u), r = -14 * D2R + G.tl, dx = Math.sin(-r), dy = Math.cos(r), L0 = (o.coneLen ?? 320) * s, w0 = 7 * s, w1 = 70 * s, ox = p[0] + dx * 30 * s, oy = p[1] + 30 * s;
            const nx = dy, ny = -dx; c.setAttribute("d", `M${f1(ox - nx * w0)},${f1(oy - ny * w0)} L${f1(ox + dx * L0 - nx * w1)},${f1(oy + dy * L0 - ny * w1)} L${f1(ox + dx * L0 + nx * w1)},${f1(oy + dy * L0 + ny * w1)} L${f1(ox + nx * w0)},${f1(oy + ny * w0)} Z`); c.setAttribute("opacity", f3(0.13 * lit)); }
          else c.setAttribute("opacity", 0);
        });
        // belt straps (black webbing + a steel karabiner at the bar)
        E.straps.forEach((St, i) => { const { P0, E: Pe } = lbClip(o, G, t, i), d = `M${P2(P0)} L${P2(Pe)}`; St.s.setAttribute("d", d); St.c.setAttribute("d", d); St.s.setAttribute("stroke-width", f1(Math.max(2.4, 3.2 * s))); St.c.setAttribute("stroke-width", f1(Math.max(1.2, 1.8 * s))); St.k.setAttribute("d", `M${f1(P0[0] - 2.4 * s)},${f1(P0[1])} a${f1(2.4 * s)},${f1(3.4 * s)} 0 1,0 ${f1(4.8 * s)},0 a${f1(2.4 * s)},${f1(3.4 * s)} 0 1,0 ${f1(-4.8 * s)},0 Z`); });
        // crates: on their spot until hooked, then hanging under the bar on a sling, riding with it
        E.crates.forEach((C, i) => { const q = lbCrate(o, G, t, i), k = q.sz / 100; C.box.setAttribute("transform", `translate(${P2(q.at)}) rotate(${f1(-q.r / D2R)}) scale(${k.toFixed(4)})`);
          if (q.k > 0.01) { const tl = [q.at[0] - 0.5 * q.sz * Math.cos(q.r) - q.sz * Math.sin(q.r), q.at[1] - q.sz * Math.cos(q.r) + 0.5 * q.sz * Math.sin(q.r)], tr = [tl[0] + q.sz * Math.cos(q.r), tl[1] - q.sz * Math.sin(q.r)];
            C.sl.setAttribute("d", `M${P2(tl)} L${P2(q.P0)} L${P2(tr)}`); C.sl.setAttribute("opacity", f3(q.k)); } else C.sl.setAttribute("opacity", 0); });
      }
      const lbIdx = (sk, def) => { const m = /:(\d+)$/.exec(sk || ""); return m ? +m[1] : def; };
      OBJ.lamp_bar = { make: (g, o) => makeLampBar(g, o), draw: (E, o, t, on, S) => drawLampBar(E, o, t, on, S),
        seat(o, sk, t, S) {
          const G = lbGeo(o, S, t), i = lbIdx(sk, 0), { E: Pe, r } = lbClip(o, G, t, i), hang = /^hang/.test(sk || ""), hip = 46 * G.s;
          const p = hang ? Pe : [Pe[0] + Math.sin(r) * hip, Pe[1] + Math.cos(r) * hip];
          return { x: p[0], y: p[1], s: G.s, rot: -r / D2R || 0.0001, z: (o.z ?? G.y) + 1, face: 1, pose: hang ? "harness_hang" : "stand" };
        },
        point(E, o, name, t, S) { const G = lbGeo(o, S, t); if (name === "a") return G.A; if (name === "b") return G.B; if (/^clip/.test(name)) return lbClip(o, G, t, lbIdx(name, 0)).E; if (/^crate/.test(name)) { const q = lbCrate(o, G, t, lbIdx(name, 0)); return [q.at[0], q.at[1] - q.sz / 2]; } const m = /^u:([\d.]+)/.exec(name || ""); return G.at(m ? +m[1] : 0.5); } };

      // ---------------------------------------------------------------- follow_spot
      // { type: "follow_spot", x, y (the tripod's feet), s?, face? (1 = the lens toward +x), aim?: deg | [[t, deg]] (0 = level along
      //   `face`, + = down) | target?: [x, y] | [[t, [x, y]]] (aim at a stage point), beam?: 0..1 | [[t, v]] (1: the lamp on; 0 = dark),
      //   len? (px, 1400), spread? (deg half-angle, 4.5), color? (beam "#fff3d6"), pool?: true (a soft ellipse where the beam lands on
      //   `target`), flicker?: [[t0, t1]], clamp?: true | { off?: t (ripped free: gone, a torn chain end left; give the actor the
      //   light_clamp prop then), side?: −1 | 1 (−1: hanging on the column's back), tug?: [t…] (yanked: it swings) }, z?, layer? }
      // Big black follow spot (body ≈ 1 m, lens + iris knob, rear operator handle) on a yoke on a tripod stand (≈ 1.45 m to the pivot).
      // Points: lens, handle (`grip` → the operator's hand), pivot, clamp. Sorted with the actors at its feet (layer "back" = behind).
      const FS = { piv: 82, back: 22, front: 36, r: 8.5 };
      function fsGeo(o, S, t) {
        const s = o.s || scaleAt(S.plate, o.y), f = o.face || 1, piv = [o.x, o.y - FS.piv * s];
        let aim = eKey(o.aim, t, 8);
        const tg = o.target ? (Array.isArray(o.target[0]) ? pKey(o.target, t) : o.target) : null;
        if (tg) aim = Math.atan2(tg[1] - piv[1], (tg[0] - piv[0]) * f) / D2R;
        const a = aim * D2R, dir = [f * Math.cos(a), Math.sin(a)];
        return { s, f, piv, aim, dir, tg, lens: [piv[0] + dir[0] * FS.front * s, piv[1] + dir[1] * FS.front * s], handle: [piv[0] - dir[0] * (FS.back + 12) * s, piv[1] - dir[1] * (FS.back + 12) * s + 8 * s] };
      }
      function makeFollowSpot(g, o, id) {
        const E = { G: el("g", {}, g) }, cid = String(id || "fs").replace(/[^a-zA-Z0-9_-]/g, "");
        const defs = el("defs", {}, E.G), gr = el("linearGradient", { id: cid + "fb", gradientUnits: "userSpaceOnUse" }, defs);
        el("stop", { offset: 0, "stop-color": o.color || "#fff3d6", "stop-opacity": 0.62 }, gr); el("stop", { offset: 1, "stop-color": o.color || "#fff3d6", "stop-opacity": 0 }, gr);
        E.gr = gr; E.beam = el("path", { fill: `url(#${cid}fb)`, opacity: 0 }, E.G);
        E.pool = el("ellipse", { fill: o.color || "#fff3d6", opacity: 0 }, E.G);
        E.stand = el("g", {}, E.G);
        // tripod: three legs from a hub, the column up to the yoke
        Pp(E.stand, "M0,-34 L-22,0 M0,-34 L22,0 M0,-34 L-3,-2", null, 0, { stroke: INK, "stroke-width": 4.4 }); Pp(E.stand, "M0,-34 L-22,0 M0,-34 L22,0 M0,-34 L-3,-2", null, 0, { stroke: "#4a5056", "stroke-width": 2 });
        Pp(E.stand, `M0,-34 L0,${-FS.piv + 10}`, null, 0, { stroke: INK, "stroke-width": 5.2 }); Pp(E.stand, `M0,-34 L0,${-FS.piv + 10}`, null, 0, { stroke: "#5a6168", "stroke-width": 2.6 });
        Pp(E.stand, "M-4,-37 L4,-37 L4,-31 L-4,-31 Z", "#2a2e32", 1.6);
        Pp(E.stand, `M-11,${-FS.piv + 12} L11,${-FS.piv + 12} M-11,${-FS.piv + 12} L-11,${-FS.piv} M11,${-FS.piv + 12} L11,${-FS.piv}`, null, 0, { stroke: INK, "stroke-width": 4 });
        Pp(E.stand, `M-11,${-FS.piv + 12} L11,${-FS.piv + 12} M-11,${-FS.piv + 12} L-11,${-FS.piv} M11,${-FS.piv + 12} L11,${-FS.piv}`, null, 0, { stroke: "#6a7178", "stroke-width": 1.8 });
        E.clampG = el("g", {}, E.G); E.clampIn = el("g", {}, E.clampG); E.stub = el("g", { opacity: 0 }, E.G);
        if (H.POLE && o.clamp) H.POLE.drawClamp(E.clampIn, typeof o.clamp === "object" ? o.clamp : {});
        for (let k = 0; k < 2; k++) el("ellipse", { cx: 0, cy: 1.4 + k * 2.6, rx: k % 2 ? 0.75 : 1.5, ry: 1.5, fill: "none", stroke: "#a9b0b6", "stroke-width": 0.9 }, E.stub);
        // the lamp body (drawn along +x from the pivot, rotated by the aim)
        E.body = el("g", {}, E.G); const B = E.body, r = FS.r;
        Pp(B, `M${-FS.back - 2},-3 L${-FS.back - 13},6 L${-FS.back - 16},6`, null, 0, { stroke: INK, "stroke-width": 3.6 }); Pp(B, `M${-FS.back - 2},-3 L${-FS.back - 13},6 L${-FS.back - 16},6`, null, 0, { stroke: "#7d858b", "stroke-width": 1.4 }); // operator handle
        Pp(B, `M${-FS.back},${-r + 1} C${-FS.back - 3},${-r + 1} ${-FS.back - 3},${r - 1} ${-FS.back},${r - 1} L${FS.front - 6},${r} L${FS.front - 6},${-r} Z`, "#1b1d20", 2.8);
        Pp(B, `M${FS.front - 6},${-r - 2} L${FS.front},${-r - 2.6} L${FS.front},${r + 2.6} L${FS.front - 6},${r + 2} Z`, "#26292d", 2.6); // the front barrel, a little wider
        Pp(B, `M${-FS.back + 2},${-r + 3} L${FS.front - 8},${-r + 3}`, null, 0, { stroke: "#5e666d", "stroke-width": 1.3 }); // a highlight
        Pp(B, `M2,${-r} L2,${-r - 5} M-2,${-r - 5} L6,${-r - 5}`, null, 0, { stroke: INK, "stroke-width": 2.4 }); // iris knob
        E.lensE = el("ellipse", { cx: FS.front, cy: 0, rx: 2.4, ry: r + 1.8, fill: "#3b4045", stroke: "#9aa1a7", "stroke-width": 1.4 }, B);
        E.halo = el("circle", { cx: FS.front + 2, cy: 0, r: 16, fill: o.color || "#fff3d6", opacity: 0 }, B);
        Pp(B, circ(0, 0, 3), "#6a7178", 1.6); // the pivot bolt
        return E;
      }
      function drawFollowSpot(E, o, t, on, S) {
        if (o.layer !== "back" && !E._ad && S) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = fsGeo(o, S, t), s = G.s;
        o._z = o.z ?? o.y;
        E.stand.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y)}) scale(${(s * G.f).toFixed(4)},${s.toFixed(4)})`);
        E.body.setAttribute("transform", `translate(${P2(G.piv)}) scale(${G.f},1) rotate(${f1(G.aim)}) scale(${s.toFixed(4)})`);
        let b = clamp(lKey(o.beam, t, 1), 0, 1); for (const [a, c] of o.flicker || []) if (t >= a && t < c) b *= Math.sin(t * 47) > 0.2 ? 1 : 0.15;
        E.lensE.setAttribute("fill", b > 0.05 ? "#fff6dc" : "#3b4045"); E.halo.setAttribute("opacity", f3(0.35 * b));
        if (b > 0.01) {
          const L0 = G.tg ? Math.hypot(G.tg[0] - G.lens[0], G.tg[1] - G.lens[1]) * (o.pool ? 1 : 1.25) : o.len ?? 1400, sp = Math.tan((o.spread ?? 4.5) * D2R), nx = -G.dir[1], ny = G.dir[0], w0 = FS.r * s;
          const ex = G.lens[0] + G.dir[0] * L0, ey = G.lens[1] + G.dir[1] * L0, w1 = w0 + L0 * sp;
          E.beam.setAttribute("d", `M${f1(G.lens[0] - nx * w0)},${f1(G.lens[1] - ny * w0)} L${f1(ex - nx * w1)},${f1(ey - ny * w1)} L${f1(ex + nx * w1)},${f1(ey + ny * w1)} L${f1(G.lens[0] + nx * w0)},${f1(G.lens[1] + ny * w0)} Z`);
          E.gr.setAttribute("x1", f1(G.lens[0])); E.gr.setAttribute("y1", f1(G.lens[1])); E.gr.setAttribute("x2", f1(ex)); E.gr.setAttribute("y2", f1(ey));
          E.beam.setAttribute("opacity", f3(b));
          if (o.pool && G.tg) { E.pool.setAttribute("cx", f1(G.tg[0])); E.pool.setAttribute("cy", f1(G.tg[1])); E.pool.setAttribute("rx", f1(w1 * 1.2)); E.pool.setAttribute("ry", f1(w1 * 0.45)); E.pool.setAttribute("opacity", f3(0.22 * b)); } else E.pool.setAttribute("opacity", 0);
        } else { E.beam.setAttribute("opacity", 0); E.pool.setAttribute("opacity", 0); }
        // the clamp on its chain, hanging from the column under the yoke until it is ripped free
        const C = o.clamp && typeof o.clamp === "object" ? o.clamp : {}, anc = [o.x + G.f * (C.side ?? 1) * 5 * s, o.y - (FS.piv - 14) * s];
        if (o.clamp && !(C.off != null && t >= C.off)) {
          let sw = 2 * Math.sin(t * 1.9); for (const tg of C.tug || []) { const tau = t - tg; if (tau > 0 && tau < 4) sw += 16 * Math.exp(-1.2 * tau) * Math.sin(5 * tau); }
          E.clampG.setAttribute("opacity", 1); E.clampG.setAttribute("transform", `translate(${P2(anc)}) rotate(${f1(sw)}) scale(${(s * G.f).toFixed(4)},${s.toFixed(4)})`); E.stub.setAttribute("opacity", 0);
        } else { E.clampG.setAttribute("opacity", 0); if (o.clamp && C.off != null) { E.stub.setAttribute("opacity", 1); E.stub.setAttribute("transform", `translate(${P2(anc)}) rotate(${f1(6 * Math.exp(-2 * (t - C.off)) * Math.sin(9 * (t - C.off)))}) scale(${s.toFixed(4)})`); } else E.stub.setAttribute("opacity", 0); }
      }
      OBJ.follow_spot = { make: (g, o, id) => makeFollowSpot(g, o, id), draw: (E, o, t, on, S) => drawFollowSpot(E, o, t, on, S), gripPt: (o, t, S) => fsGeo(o, S, t).handle,
        point(E, o, name, t, S) { const G = fsGeo(o, S, t); if (name === "lens") return G.lens; if (name === "handle") return G.handle; if (name === "pivot") return G.piv; if (name === "clamp") return [o.x + G.f * 5 * G.s, o.y - (FS.piv - 14 - 24) * G.s]; return G.piv; } };
    }

    // ---------------------------------------------------------------- glass_string: wine glasses hung on a string across a door
    // { type: "glass_string", a: [x, y], b: [x, y] (the two hooks), n? (5), sag? (px, 18), s? (figure scale at the door; glasses
    //   ≈ 0.2 m), ring?: t | [t…] (they swing and chime: little sparkles), lift?: { at, dur? (0.5), actor?, by? (px, 70) } (the
    //   string is lifted off its hooks: into the actor's two hands, or up and away), z? } — drawn behind the actors.
    function makeGS(g, o) {
      const S = o._stage, E = { s: o.s || scaleAt(S.plate, Math.max(o.a[1], o.b[1]) + 120) }, n = o.n || 5;
      E.G = el("g", {}, g); E.str = pth(E.G, "M0,0", null, 0, { stroke: "#efe7d2", "stroke-width": 1.4 });
      E.gl = Array.from({ length: n }, () => { const G = el("g", {}, E.G); pth(G, "M0,0 L0,1.4", null, 0, { stroke: "#efe7d2", "stroke-width": 0.6 }); pth(G, "M-2.6,1.6 L2.6,1.6", null, 0, { stroke: INK, "stroke-width": 1.5 }); pth(G, "M-2.4,1.6 L2.4,1.6", null, 0, { stroke: "#e6f3f6", "stroke-width": 0.8 }); pth(G, "M0,1.8 L0,6", null, 0, { stroke: INK, "stroke-width": 1.4 }); pth(G, "M0,1.8 L0,6", null, 0, { stroke: "#e6f3f6", "stroke-width": 0.6 }); pth(G, "M-0.5,5.8 C-3.4,6.6 -3.4,10.4 -2.7,13 L2.7,13 C3.4,10.4 3.4,6.6 0.5,5.8 Z", "#e2f1f5", 0.9, { "fill-opacity": 0.6 }); pth(G, "M-1.6,8 L-1.8,11.6", null, 0, { stroke: "#ffffff", "stroke-width": 0.7 }); return G; });
      E.tk = pth(E.G, "M0,0", null, 0, { stroke: "#fffbe0", "stroke-width": 1.2, opacity: 0 });
      return E;
    }
    function drawGS(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      let A = o.a, B = o.b, fade = 1;
      const L = o.lift; if (L && t >= L.at) { const u = smooth(clamp((t - L.at) / (L.dur ?? 0.5), 0, 1)), Ac = L.actor && S.actors[L.actor]; if (Ac && Ac.handPx) { A = [lerp(o.a[0], Ac.handPx[0][0], u), lerp(o.a[1], Ac.handPx[0][1], u)]; B = [lerp(o.b[0], Ac.handPx[1][0], u), lerp(o.b[1], Ac.handPx[1][1], u)]; } else { const by = L.by ?? 70; A = [o.a[0], o.a[1] - by * u]; B = [o.b[0], o.b[1] - by * u]; fade = 1 - u; } }
      E.G.setAttribute("opacity", fade.toFixed(3));
      const sag = (o.sag ?? 18) * (1 - 0.5 * (L && t >= L.at ? 1 : 0)), M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag * 2];
      E.str.setAttribute("d", `M${P2(A)} Q${P2(M)} ${P2(B)}`);
      let kick = 0, tk = -1; for (const a of tlist(o.ring)) { const tau = t - a; if (tau >= 0) { kick += 14 * Math.exp(-2.2 * tau); if (tau < 0.5) tk = tau; } }
      const n = E.gl.length, s = E.s; let d = "";
      E.gl.forEach((G, i) => { const u = (i + 1) / (n + 1), x = (1 - u) * (1 - u) * A[0] + 2 * u * (1 - u) * M[0] + u * u * B[0], y = (1 - u) * (1 - u) * A[1] + 2 * u * (1 - u) * M[1] + u * u * B[1], ang = 2 * Math.sin(t * 2.1 + i * 1.7) + kick * Math.sin(t * 11 + i * 2.3); G.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(ang)}) scale(${s.toFixed(3)})`); if (tk >= 0) d += star(x + (i % 2 ? 6 : -6) * s, y + 11 * s, 2 * s + tk * 6 * s, 4 * s + tk * 14 * s, 4, i); });
      E.tk.setAttribute("d", d || "M0,0"); E.tk.setAttribute("opacity", tk >= 0 ? (1 - tk / 0.5).toFixed(3) : 0);
    }
    OBJ.glass_string = { make: (g, o) => makeGS(g, o), draw: (E, o, t, on, S) => drawGS(E, o, t, on, S) };

    // ---------------------------------------------------------------- sparks aliases + belt_sander
    // sparks now also take `from: [x, y]`, `dir` (deg, = angle), `t0` / `t1` (= at / until) and `width` (× the streak thickness)
    { const mk = OBJ.sparks.make; OBJ.sparks = { ...OBJ.sparks, make: (g, o) => { if (o.from && o.x == null) { o.x = o.from[0]; o.y = o.from[1]; } if (o.dir != null && o.angle == null) o.angle = o.dir; if (o.t0 != null && o.at == null) o.at = o.t0; if (o.t1 != null && o.until == null) o.until = o.t1; const E = mk(g, o); if (o.width && E && E.P) E.P.forEach((p) => p.e.setAttribute("stroke-width", f1(parseFloat(p.e.getAttribute("stroke-width")) * o.width))); return E; } }; }
    // { type: "belt_sander", x, y (floor under the bench's middle), s?, face? (1: the sander on the right end), run?: [[t0, t1]] (the
    //   belt runs, the bench hums), grind?: [[t0, t1]] (steel on the belt: a fan of sparks from the contact point), dir? (deg in
    //   the facing frame, 0 forward, 90 down; default 160 = back and down), len? (px, 0.9 m), spread?, n?, z? } — a work bench
    //   with a belt sander bolted on its end. Sorted with the actors. Point: contact (where the blade meets the belt).
    function makeSander(g, o) {
      const E = { G: el("g", {}, g) }, G = E.G;
      pth(G, "M-45,-52 L45,-52 L45,-47 L-45,-47 Z", "#9a6b3c", 2.2); pth(G, "M-43,-51 L43,-51", null, 0, { stroke: "#c08c56", "stroke-width": 1.2 });
      pth(G, "M-40,-47 L-40,0 M-34,-47 L-34,0 M34,-47 L34,0 M40,-47 L40,0", null, 0, { stroke: INK, "stroke-width": 4.6 }); pth(G, "M-40,-47 L-40,0 M40,-47 L40,0", null, 0, { stroke: "#5b646b", "stroke-width": 2.6 });
      pth(G, "M-41,-14 L41,-14 L41,-11 L-41,-11 Z", "#7a5530", 1.6);
      E.mach = el("g", {}, G); const M = E.mach;
      pth(M, "M14,-52 L40,-52 L40,-58 L14,-58 Z", "#3e5a46", 1.8);
      pth(M, "M14,-58 L26,-58 L26,-70 Q20,-74 14,-70 Z", "#4a6b54", 1.8);
      pth(M, "M27,-58 L37,-58 L37,-94 L27,-94 Z", "#3e5a46", 1.8);
      E.belt = pth(M, "M36,-60 L36,-92", null, 0, { stroke: "#4a3424", "stroke-width": 3.4 });
      E.beltD = pth(M, "M36,-60 L36,-92", null, 0, { stroke: "#7a5a3c", "stroke-width": 1.8, "stroke-dasharray": "2.4 2.4" });
      pth(M, circ(32, -60, 3.6) + circ(32, -92, 3.6), "#2b2f33", 1.2);
      pth(M, "M38,-70 L45,-70 L45,-67 L38,-67 Z", "#9aa3aa", 1.2);
      pth(M, "M16,-56 L22,-56", null, 0, { stroke: "#c8322a", "stroke-width": 2.4 });
      E.sp = OBJ.sparks.make(el("g", {}, g), { n: o.n ?? 56, seed: 5, width: o.width ?? 2 }); toFront(E.sp.glow.parentNode, o);
      return E;
    }
    function drawSander(E, o, t, on, S) {
      adopt(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0);
      const s = sOf(o, S), f = o.face || 1, run = inRanges(o.run, t) || inRanges(o.grind, t), jit = run ? 0.35 * Math.sin(t * 90) : 0;
      E.G.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y)}) scale(${(f * s).toFixed(4)},${s.toFixed(4)})`);
      E.mach.setAttribute("transform", `translate(${f1(jit)},0)`);
      E.beltD.setAttribute("stroke-dashoffset", run ? f1(-t * 60) : 0);
      const c = [o.x + f * 36.5 * s, o.y - 72 * s];
      OBJ.sparks.draw(E.sp, { x: c[0], y: c[1], face: f, angle: o.dir ?? 160, spread: o.spread ?? 38, len: o.len ?? 0.9 * MU * s * 2.2, rate: 3.2 }, t, on && inRanges(o.grind, t), S);
    }
    OBJ.belt_sander = { make: (g, o) => makeSander(g, o), draw: (E, o, t, on, S) => drawSander(E, o, t, on, S), point(E, o, name, t, S) { const s = sOf(o, S), f = o.face || 1; return [o.x + f * 36.5 * s, o.y - 72 * s]; } };

    // ---------------------------------------------------------------- phone_cord: a ringing phone lowered on a long cord
    // { type: "phone_cord", from: [x, y] (the vent), to: [x, y] (where it lands on the floor), lower?: { at, dur? (2.5) } (before: it
    //   hangs at the vent; after: lies flat, screen up, cord slack), ring?: true | [[t0, t1]] (screen glow pulsing, vibrating, sound
    //   rings), s? (figure scale at `to`), size? (3: drawn bigger than life so it reads in a hall), vent?: true (a grille at `from`) }
    function makePhone(g, o) {
      const S = o._stage, E = { s: o.s || scaleAt(S.plate, o.to[1]) }, id = id26("ph");
      E.G = el("g", {}, g); toFront(E.G, o);
      if (o.vent) { pth(E.G, `M${o.from[0] - 26},${o.from[1] - 6} L${o.from[0] + 26},${o.from[1] - 6} L${o.from[0] + 26},${o.from[1] + 4} L${o.from[0] - 26},${o.from[1] + 4} Z`, "#1d2024", 2); pth(E.G, `M${o.from[0] - 20},${o.from[1] - 3} L${o.from[0] + 20},${o.from[1] - 3} M${o.from[0] - 20},${o.from[1] + 1} L${o.from[0] + 20},${o.from[1] + 1}`, null, 0, { stroke: "#6b7277", "stroke-width": 1.4 }); }
      const gr = el("radialGradient", { id }, el("defs", {}, E.G)); el("stop", { offset: 0, "stop-color": "#bfe8ff", "stop-opacity": 0.8 }, gr); el("stop", { offset: 1, "stop-color": "#bfe8ff", "stop-opacity": 0 }, gr);
      E.glow = el("circle", { r: 40, fill: `url(#${id})`, opacity: 0 }, E.G);
      E.cord = pth(E.G, "M0,0", null, 0, { stroke: "#222", "stroke-width": 1.6 });
      E.ph = el("g", {}, E.G);
      E.body = pth(E.ph, "M0,0", "#1b1d20", 1.4); E.scr = pth(E.ph, "M0,0", "#2b3a48", 0);
      E.rings = Array.from({ length: 6 }, () => pth(E.G, "M0,0", null, 0, { stroke: "#fff3c4", "stroke-width": 2.4, opacity: 0 }));
      return E;
    }
    function drawPhone(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const k = E.s * (o.size ?? 3), L = o.lower, a = L ? L.at ?? 0 : -1e9, d = L ? L.dur ?? 2.5 : 1, u = clamp((t - a) / d, 0, 1), landed = u >= 1, lt = t - (a + d);
      const ringing = o.ring === true || inRanges(o.ring, t), vib = ringing ? Math.sin(t * 95) * 0.7 * k : 0;
      const hang = [lerp(o.from[0], o.to[0], u), lerp(o.from[1] + 14 * k, o.to[1] - 9 * k, u)];
      const flat = landed ? smooth(clamp(lt / 0.3, 0, 1)) : 0, spin = Math.cos(t * 2.3) * (1 - flat), pw = 4.4 * k, ph = 8.6 * k;
      const cx = hang[0] + vib, cy = landed ? lerp(hang[1], o.to[1] - 1.2 * k, flat) : hang[1];
      // standing: a portrait slab turning on the cord; lying: a thin slab on the floor, screen up
      const w = lerp(Math.max(0.6 * k, pw * Math.abs(spin)), ph, flat), h = lerp(ph, 1.6 * k, flat);
      E.body.setAttribute("d", rrect(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, Math.min(w, h) * 0.2));
      const scrOn = spin > 0 || flat > 0.5;
      E.scr.setAttribute("d", flat > 0.5 ? `M${f1(cx - w * 0.42)},${f1(cy - h / 2 - 0.2)} L${f1(cx + w * 0.42)},${f1(cy - h / 2 - 0.2)}` : scrOn && w > 1.2 * k ? rrect(cx - w * 0.38, cy - h * 0.4, cx + w * 0.38, cy + h * 0.4, w * 0.1) : "M0,0");
      const pulse = ringing ? 0.6 + 0.4 * Math.sin(t * 7.5) : 0;
      E.scr.setAttribute("fill", flat > 0.5 ? "none" : ringing ? "#cdeeff" : "#2b3a48"); E.scr.setAttribute("stroke", flat > 0.5 ? (ringing ? "#cdeeff" : "#2b3a48") : "none"); E.scr.setAttribute("stroke-width", f1(1.2 * k * 0.6));
      E.glow.setAttribute("cx", f1(cx)); E.glow.setAttribute("cy", f1(cy - (flat > 0.5 ? 4 * k : 0))); E.glow.setAttribute("r", f1(16 * k)); E.glow.setAttribute("opacity", (ringing ? pulse * 0.9 : 0).toFixed(3));
      const top = [cx, cy - h / 2];
      if (!landed) E.cord.setAttribute("d", `M${P2(o.from)} L${P2(top)}`);
      else { const m = [(o.from[0] + top[0]) / 2 + 30 * flat, (o.from[1] + top[1]) / 2 + 20 * flat]; E.cord.setAttribute("d", `M${P2(o.from)} Q${P2(m)} ${f1(top[0] - 3 * k)},${f1(o.to[1] - 0.5 * k)} L${P2([top[0] - w / 2, o.to[1] - 0.8 * k])}`); }
      E.rings.forEach((p, i) => { if (!ringing) { p.setAttribute("opacity", 0); return; } const kk = Math.floor(i / 2), sd = i % 2 ? 1 : -1, age = ((t * 1.4 + kk / 3) % 1), r = (6 + 18 * age) * k * 0.6, a0 = -40 * D2R, a1 = 40 * D2R; p.setAttribute("d", `M${f1(cx + sd * r * Math.cos(a0))},${f1(cy + r * Math.sin(a0))} A${f1(r)},${f1(r)} 0 0 ${sd > 0 ? 1 : 0} ${f1(cx + sd * r * Math.cos(a1))},${f1(cy + r * Math.sin(a1))}`); p.setAttribute("opacity", ((1 - age) * 0.9).toFixed(3)); p.setAttribute("stroke-width", f1(Math.max(1.6, 0.5 * k))); });
    }
    OBJ.phone_cord = { make: (g, o) => makePhone(g, o), draw: (E, o, t, on, S) => drawPhone(E, o, t, on, S) };

    // ---------------------------------------------------------------- shackle: a close-up release shackle on a stay (the catwalk)
    // { type: "shackle", x, y (the anchor padeye on the catwalk rail), s? (px per rig unit, 9 = a close-up), angle? (deg the cable
    //   leaves at, screen: 0 right, 90 down; default 125 = down-left toward the giant), trip?: t (the pommel hits the trigger: the
    //   lever kicks, the pin flies, the bow opens, the cable eye whips away down its line), rail?: true (a catwalk handrail tube
    //   through the anchor), color? } — drawn in front. Point: trigger.
    function makeShackle(g, o) {
      const E = { G: el("g", {}, g) }, G = E.G; toFront(G, o);
      E.cab = pth(G, "M0,0", null, 0, { stroke: INK, "stroke-width": 7 }); E.cab2 = pth(G, "M0,0", null, 0, { stroke: "#59636b", "stroke-width": 4 }); E.cabH = pth(G, "M0,0", null, 0, { stroke: "#a9b3ba", "stroke-width": 1.2, "stroke-dasharray": "3 3" });
      E.L = el("g", {}, G);
      if (o.rail) { pth(E.L, "M-60,-7 L60,-7", null, 0, { stroke: INK, "stroke-width": 7.5 }); pth(E.L, "M-60,-7 L60,-7", null, 0, { stroke: "#c9cfd3", "stroke-width": 4.5 }); }
      pth(E.L, "M-9,-11 L9,-11 L9,1 L-9,1 Z", "#6b757c", 1.6); pth(E.L, circ(-5.5, -7, 1.2) + circ(5.5, -7, 1.2), "#2b2f33", 0.6);
      pth(E.L, "M-2.6,1 L2.6,1 L2.6,4 Q0,6 -2.6,4 Z", "#8a949b", 1.4);
      E.bow = el("g", {}, E.L);
      pth(E.bow, "M-4.5,3.5 L-4.5,11 Q-4.5,17.5 0,17.5 Q4.5,17.5 4.5,11 L4.5,3.5", null, 0, { stroke: INK, "stroke-width": 3.6 }); pth(E.bow, "M-4.5,3.5 L-4.5,11 Q-4.5,17.5 0,17.5 Q4.5,17.5 4.5,11 L4.5,3.5", null, 0, { stroke: "#b8c1c7", "stroke-width": 2 });
      E.pin = el("g", {}, E.L); pth(E.pin, "M-6.5,2.6 L6.5,2.6 L6.5,4.4 L-6.5,4.4 Z", "#d6dbde", 1.1); pth(E.pin, circ(-7, 3.5, 1.6), "#9aa3aa", 1);
      E.lev = el("g", {}, E.L); pth(E.lev, "M6,3.5 L13,9.5 L14.5,8 L7.5,2 Z", "#9aa3aa", 1.2); pth(E.lev, "M12,8.3 L16.5,12.3 L18,10.8 L13.5,6.8 Z", "#c8322a", 1.2);
      E.eye = el("g", {}, G); pth(E.eye, "M0,-3 Q4,0 0,9 Q-4,0 0,-3 Z", "none", 0, { stroke: INK, "stroke-width": 3.4 }); pth(E.eye, "M0,-3 Q4,0 0,9 Q-4,0 0,-3 Z", "none", 0, { stroke: "#c9cfd3", "stroke-width": 1.8 });
      E.spark = pth(G, "M0,0", null, 0, { stroke: "#ffe08a", "stroke-width": 2.4, opacity: 0 }); E.ring = el("circle", { fill: "none", stroke: "#fff6e0", opacity: 0 }, G);
      return E;
    }
    function drawShackle(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const s = o.s || 9, tau = o.trip != null ? t - o.trip : -1, ang = (o.angle ?? 125) * D2R, ux = Math.cos(ang), uy = Math.sin(ang);
      E.L.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y)}) scale(${s.toFixed(3)})`);
      const lv = tau >= 0 ? clamp(tau / 0.05, 0, 1) : 0, pn = tau >= 0 ? clamp((tau - 0.03) / 0.08, 0, 1) : 0, bw = tau >= 0 ? smooth(clamp((tau - 0.05) / 0.12, 0, 1)) : 0;
      E.lev.setAttribute("transform", `rotate(${f1(-70 * lv)} 6.5 3.5)`);
      const pf = Math.max(0, tau - 0.11); E.pin.setAttribute("transform", `translate(${f1(9 * pn + 30 * pf)},${f1(60 * pf * pf * 6)}) rotate(${f1(400 * pf)} 0 3.5)`);
      E.bow.setAttribute("transform", `rotate(${f1(38 * bw)} -4.5 3.5)`);
      // the cable eye: on the bow's crown, then away down the line
      const fly = tau >= 0.06 ? (1 - Math.exp(-5 * (tau - 0.06))) * 46 : 0, e0 = [o.x, o.y + 16 * s], ex = [e0[0] + ux * fly * s, e0[1] + uy * fly * s];
      E.eye.setAttribute("transform", `translate(${P2(ex)}) rotate(${f1(Math.atan2(uy, ux) / D2R - 90)}) scale(${s.toFixed(3)})`);
      const far = [ex[0] + ux * 3000, ex[1] + uy * 3000], start = [ex[0] + ux * 9 * s, ex[1] + uy * 9 * s], amp = tau >= 0.06 ? 7 * s * Math.exp(-2.5 * (tau - 0.06)) : 0, nx = -uy, ny = ux;
      let d = `M${P2(start)}`; for (let i = 1; i <= 30; i++) { const u = i / 30, L = 3000 * u, w = amp * Math.sin(u * 22 - t * 30) * Math.min(1, u * 6); d += ` L${f1(start[0] + ux * L + nx * w)},${f1(start[1] + uy * L + ny * w)}`; }
      void far;
      for (const p of [E.cab, E.cab2, E.cabH]) p.setAttribute("d", d);
      E.cab.setAttribute("stroke-width", f1(2.4 * s)); E.cab2.setAttribute("stroke-width", f1(1.6 * s)); E.cabH.setAttribute("stroke-width", f1(0.3 * s));
      if (tau >= 0 && tau < 0.3) { const c = [o.x + 7 * s, o.y + 4 * s]; E.spark.setAttribute("d", star(c[0], c[1], 2 * s + tau * 60 * s, 4 * s + tau * 140 * s, 9, 0.2)); E.spark.setAttribute("opacity", (1 - tau / 0.3).toFixed(3)); E.spark.setAttribute("stroke-width", f1(0.3 * s)); E.ring.setAttribute("cx", f1(c[0])); E.ring.setAttribute("cy", f1(c[1])); E.ring.setAttribute("r", f1((3 + 60 * tau) * s)); E.ring.setAttribute("stroke-width", f1(0.35 * s * (1 - tau / 0.3))); E.ring.setAttribute("opacity", (0.8 * (1 - tau / 0.3)).toFixed(3)); }
      else { E.spark.setAttribute("opacity", 0); E.ring.setAttribute("opacity", 0); }
    }
    OBJ.shackle = { make: (g, o) => makeShackle(g, o), draw: (E, o, t, on) => drawShackle(E, o, t, on), point(E, o, name, t) { const s = o.s || 9, lv = o.trip != null && t >= o.trip ? 1 : 0; return [o.x + (17 - lv * 9) * s, o.y + (11 - lv * 9) * s]; } };

    // ---------------------------------------------------------------- plunge: a body (or a bin) hitting water
    // { type: "plunge", x, y (the water surface), at | at: [t…] (several splashes at the same spot), size? (1 = a person, scaled by
    //   the plate at y; or s), color? } — a white crown, droplets on arcs, a foam patch, two rings. Drawn in front.
    function makePlungeEl(par, n) { const r = rng(hash("e26pl" + n)); return { crown: pth(par, "M0,0", "#f2fbff", 1.6, { opacity: 0 }), foam: el("ellipse", { fill: "#e6f4f6", stroke: "#a9c4c9", "stroke-width": 1.4, opacity: 0 }, par), rings: [0, 1].map(() => el("ellipse", { fill: "none", stroke: "#e8fbff", opacity: 0 }, par)), drops: Array.from({ length: 14 }, () => ({ a: -Math.PI / 2 + (r() - 0.5) * 2.4, v: 0.6 + r() * 0.7, e: el("circle", { fill: "#f2fbff", stroke: "#9bb9c0", "stroke-width": 0.8, opacity: 0 }, par) })) }; }
    function drawPlungeEl(P, x, y, tau, k) {
      const vis = tau >= 0 && tau < 1.6;
      if (!vis) { P.crown.setAttribute("opacity", 0); P.foam.setAttribute("opacity", 0); P.rings.forEach((e) => e.setAttribute("opacity", 0)); P.drops.forEach((d) => d.e.setAttribute("opacity", 0)); return; }
      const cu = clamp(tau / 0.7, 0, 1), ch = 70 * k * Math.sin(Math.PI * Math.min(1, tau / 0.75)), cw = (22 + 26 * cu) * k;
      P.crown.setAttribute("d", tau < 0.75 ? `M${f1(x - cw)},${f1(y)} L${f1(x - cw * 0.8)},${f1(y - ch * 0.7)} L${f1(x - cw * 0.45)},${f1(y - ch * 0.35)} L${f1(x - cw * 0.2)},${f1(y - ch)} L${f1(x)},${f1(y - ch * 0.45)} L${f1(x + cw * 0.25)},${f1(y - ch * 0.95)} L${f1(x + cw * 0.5)},${f1(y - ch * 0.3)} L${f1(x + cw * 0.82)},${f1(y - ch * 0.75)} L${f1(x + cw)},${f1(y)} Z` : "M0,0");
      P.crown.setAttribute("opacity", tau < 0.75 ? 0.95 : 0);
      P.foam.setAttribute("cx", f1(x)); P.foam.setAttribute("cy", f1(y + 2 * k)); P.foam.setAttribute("rx", f1((26 + 30 * cu) * k)); P.foam.setAttribute("ry", f1((5 + 5 * cu) * k)); P.foam.setAttribute("opacity", (0.9 * (1 - smooth(clamp((tau - 0.6) / 1.0, 0, 1)))).toFixed(3));
      P.rings.forEach((e, i) => { const u = clamp((tau - i * 0.2) / 1.3, 0, 1); e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y + 2 * k)); e.setAttribute("rx", f1((30 + 110 * u) * k)); e.setAttribute("ry", f1((6 + 16 * u) * k)); e.setAttribute("stroke-width", f1(Math.max(1, 3 * k * (1 - u)))); e.setAttribute("opacity", u > 0 && u < 1 ? (0.8 * (1 - u)).toFixed(3) : 0); });
      P.drops.forEach((d) => { const vx = Math.cos(d.a) * 160 * d.v * k, vy = Math.sin(d.a) * 330 * d.v * k, xx = x + vx * tau, yy = y + vy * tau + 0.5 * 900 * k * tau * tau; d.e.setAttribute("cx", f1(xx)); d.e.setAttribute("cy", f1(yy)); d.e.setAttribute("r", f1(3.2 * k * d.v)); d.e.setAttribute("opacity", yy < y + 2 && tau > 0.02 ? 0.95 : 0); });
    }
    OBJ.plunge = {
      make: (g, o) => { toFront(g, o); return { P: tlist(o.at).map((_, i) => makePlungeEl(g, (o.seed ?? 0) + i)) }; },
      draw: (E, o, t, on, S) => { const k = (o.size ?? 1) * (o.s || scaleAt(S.plate, o.y)) / 1.8, ts = tlist(o.at); E.P.forEach((P, i) => drawPlungeEl(P, o.x, o.y, on ? t - ts[i] : -1, k)); },
    };
    // the plunge's `on` window: an `at` list must not hide the object before its first splash
    { const d0 = OBJ.plunge.draw; OBJ.plunge.draw = (E, o, t, on, S) => d0(E, o, t, (o.until == null || t < o.until), S); }

    // ---------------------------------------------------------------- lock_gate: the lock gates with the narrow walkway on top
    // Seen end-on down the lock (the walkway runs across the frame). { type: "lock_gate", x0, x1 (the walkway's ends, stage px),
    //   y (the walkway deck = the feet line), water (y of the water in the lock below), s? (figure scale at y), paint?: true (false:
    //   the plate paints the gates: only the handrail + splashes), walls?: true (stone lock walls at both ends), rail?: "back" |
    //   "front" | "none" (the handrail on the far side, behind the figures: default "back"), drops?: [{ at, x, size? }] (a body
    //   hitting the water down there: plunge), ripple?: true, color? } — drawn behind the actors (they stand on the deck at y, fall
    //   in front of the gate face). Walkers on it: feet y = y, x inside [x0 + 20, x1 − 20]; one person wide.
    function makeLock(g, o) {
      const S = o._stage, s = o.s || scaleAt(S.plate, o.y), E = { s }, r = rng(hash("e26lock" + (o.seed ?? 0))), wd = o.color || "#4d3c2c";
      const { x0, x1, y, water } = o, m = s * MU, xm = (x0 + x1) / 2;
      E.G = el("g", {}, g);
      if (o.paint !== false) {
        const wb = water + 900;
        pth(E.G, `M${x0 - 400},${water} L${x1 + 400},${water} L${x1 + 400},${wb} L${x0 - 400},${wb} Z`, "#26332c", 0);
        E.rip = Array.from({ length: 14 }, () => ({ x: lerp(x0, x1, r()), y: water + 8 + r() * 120, w: 30 + r() * 70, ph: r() * 6, e: pth(E.G, "M0,0", null, 0, { stroke: "#6f8a7d", "stroke-width": 2, opacity: 0.5 }) }));
        // gate face: two leaves (planks + heavy beams), heel posts, the mitre post
        for (const [a, b] of [[x0, xm], [xm, x1]]) {
          pth(E.G, `M${a},${y + 0.3 * m} L${b},${y + 0.3 * m} L${b},${water} L${a},${water} Z`, wd, 2.6);
          let d = ""; for (let x = a + 0.32 * m; x < b - 4; x += 0.32 * m) d += `M${f1(x)},${f1(y + 0.3 * m)} L${f1(x)},${water} `; pth(E.G, d, null, 0, { stroke: shadeHex(wd, 0.72), "stroke-width": 1.4 });
          for (let yy = y + 0.9 * m; yy < water - 10; yy += 1.1 * m) pth(E.G, `M${a},${f1(yy)} L${b},${f1(yy)} L${b},${f1(yy + 0.28 * m)} L${a},${f1(yy + 0.28 * m)} Z`, shadeHex(wd, 0.85), 1.6);
          pth(E.G, `M${a},${water - 0.5 * m} L${b},${water - 0.5 * m} L${b},${water} L${a},${water} Z`, "#2f3a30", 0, { opacity: 0.55 });
        }
        pth(E.G, `M${f1(xm - 0.12 * m)},${f1(y + 0.25 * m)} L${f1(xm + 0.12 * m)},${f1(y + 0.25 * m)} L${f1(xm + 0.12 * m)},${water} L${f1(xm - 0.12 * m)},${water} Z`, shadeHex(wd, 0.7), 2);
        // the walkway: deck boards (top seen a little from above) + the front edge timber
        pth(E.G, `M${x0},${f1(y - 0.14 * m)} L${x1},${f1(y - 0.14 * m)} L${x1},${f1(y + 0.06 * m)} L${x0},${f1(y + 0.06 * m)} Z`, "#8c7658", 2);
        let d2 = ""; for (let x = x0 + 0.6 * m; x < x1; x += 0.6 * m + r() * 0.3 * m) d2 += `M${f1(x)},${f1(y - 0.14 * m)} L${f1(x - 2)},${f1(y + 0.06 * m)} `; pth(E.G, d2, null, 0, { stroke: "#5f4d38", "stroke-width": 1.2 });
        pth(E.G, `M${x0},${f1(y + 0.06 * m)} L${x1},${f1(y + 0.06 * m)} L${x1},${f1(y + 0.3 * m)} L${x0},${f1(y + 0.3 * m)} Z`, "#3b2e22", 2.2);
        if (o.walls !== false) for (const [a, b] of [[x0 - 1.6 * m, x0], [x1, x1 + 1.6 * m]]) {
          pth(E.G, `M${f1(a)},${f1(y - 0.35 * m)} L${f1(b)},${f1(y - 0.35 * m)} L${f1(b)},${f1(water + 600)} L${f1(a)},${f1(water + 600)} Z`, "#8a8478", 2.4);
          let d3 = ""; let row = 0; for (let yy = y - 0.05 * m; yy < water + 300; yy += 0.42 * m, row++) { d3 += `M${f1(a)},${f1(yy)} L${f1(b)},${f1(yy)} `; for (let x = a + (row % 2 ? 0.35 : 0.7) * m; x < b; x += 0.7 * m) d3 += `M${f1(x)},${f1(yy)} L${f1(x)},${f1(yy + 0.42 * m)} `; }
          pth(E.G, d3, null, 0, { stroke: "#5f5a50", "stroke-width": 1.3 });
          pth(E.G, `M${f1(a - 4)},${f1(y - 0.45 * m)} L${f1(b + 4)},${f1(y - 0.45 * m)} L${f1(b + 4)},${f1(y - 0.2 * m)} L${f1(a - 4)},${f1(y - 0.2 * m)} Z`, "#b3ada0", 2.2);
          pth(E.G, `M${f1(a)},${f1(water)} L${f1(b)},${f1(water)} L${f1(b)},${f1(water + 0.6 * m)} L${f1(a)},${f1(water + 0.6 * m)} Z`, "#3d4a3a", 0, { opacity: 0.5 });
        }
      }
      if ((o.rail || "back") !== "none") {
        const R = el("g", {}, o.rail === "front" ? g : E.G), yb = y - 0.14 * m, top = yb - 1.0 * m;
        let dp = ""; for (let x = x0 + 0.1 * m; x <= x1 - 0.05 * m; x += 1.1 * m) dp += `M${f1(x)},${f1(yb)} L${f1(x)},${f1(top)} `;
        const rails = `M${x0},${f1(top)} L${x1},${f1(top)} M${x0},${f1(top + 0.5 * m)} L${x1},${f1(top + 0.5 * m)}`;
        pth(R, dp + rails, null, 0, { stroke: INK, "stroke-width": Math.max(3, 0.07 * m) + 2.4 }); pth(R, dp + rails, null, 0, { stroke: "#ece9e1", "stroke-width": Math.max(2, 0.07 * m) });
        if (o.rail === "front") { toFront(R, o); E.R = R; }
      }
      E.pl = (o.drops || []).map((dr, i) => makePlungeEl(el("g", {}, S.front || g), i + 7));
      return E;
    }
    function drawLock(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (E.R) E.R.setAttribute("opacity", on ? 1 : 0);
      if (E.rip) E.rip.forEach((p) => { const x = p.x + 12 * Math.sin(t * 0.7 + p.ph); p.e.setAttribute("d", `M${f1(x - p.w / 2)},${f1(p.y)} Q${f1(x)},${f1(p.y - 3)} ${f1(x + p.w / 2)},${f1(p.y)}`); p.e.setAttribute("opacity", (0.35 + 0.25 * Math.sin(t * 1.3 + p.ph)).toFixed(3)); });
      (o.drops || []).forEach((dr, i) => drawPlungeEl(E.pl[i], dr.x, o.water, on ? t - dr.at : -1, (dr.size ?? 1) * E.s / 1.8));
    }
    OBJ.lock_gate = { make: (g, o) => makeLock(g, o), draw: (E, o, t, on, S) => drawLock(E, o, t, on, S) };

    // ---------------------------------------------------------------- wall_paint: brush-painted words on a wall, in perspective
    // { type: "wall_paint", quad: [tl, tr, br, bl] (the wall area the words fill, stage px), text, color? ("#f1ede2" chalky white;
    //   "#c8322b" red), font? ("League Gothic"), fill?: 0.86 (letter height ÷ quad height), at?, dur? (s to paint left → right; 0 =
    //   already there), drips?: true, alpha? (0.92) } — each letter sits on the quad's own perspective (bilinear), a dry-brush second
    //   coat and paint drips. No text in plates: every word on a wall is this object.
    function makeWallPaint(g, o) {
      const Q = o.quad, E = { G: el("g", {}, g), L: [] }, r = rng(hash("e26wp" + o.text)), col = o.color || "#f1ede2";
      const BL = (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
      const hyp = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), Wq = (hyp(Q[0], Q[1]) + hyp(Q[3], Q[2])) / 2, Hq = (hyp(Q[0], Q[3]) + hyp(Q[1], Q[2])) / 2;
      // League Gothic: caps ≈ 0.74 em tall, letters ≈ 0.42 em wide
      const chars = [...String(o.text || "")], wv = chars.map((c) => (c === " " ? 0.22 : /[MW]/i.test(c) ? 0.56 : /[IJ1]/.test(c) ? 0.24 : 0.42)), tot = wv.reduce((a, b) => a + b, 0) || 1;
      let Hl = (o.fill ?? 0.86) * Hq, em = Hl / 0.74; if (tot * em > Wq * 0.94) { em = (Wq * 0.94) / tot; Hl = em * 0.74; }
      const span = (tot * em) / Wq, u0 = (o.align === "left" ? 0.03 : 0.5 - span / 2), vb = 0.5 + Hl / Hq / 2;
      let acc = 0;
      chars.forEach((c, i) => {
        const uc = u0 + ((acc + wv[i] / 2) / tot) * span; acc += wv[i];
        if (c === " ") { E.L.push(null); return; }
        const P = BL(uc, vb), du = BL(uc + 0.01, vb), dv = BL(uc, vb + 0.01), ex = [(du[0] - P[0]) / 0.01 / Wq, (du[1] - P[1]) / 0.01 / Wq], ey = [(dv[0] - P[0]) / 0.01 / Hq, (dv[1] - P[1]) / 0.01 / Hq];
        const G = el("g", { transform: `matrix(${ex[0].toFixed(5)},${ex[1].toFixed(5)},${ey[0].toFixed(5)},${ey[1].toFixed(5)},${f1(P[0])},${f1(P[1])})`, opacity: 0 }, E.G);
        // each glyph is squeezed into its own slot (textLength), so a wider fallback font never makes letters overlap
        const tx = (x, y, extra) => { const e = el("text", { x: f1(x - (wv[i] * em * 0.86) / 2), y: f1(y), "font-family": o.font || "League Gothic, Impact, sans-serif", "font-size": f1(em), fill: col, textLength: f1(wv[i] * em * 0.86), lengthAdjust: "spacingAndGlyphs", "data-layout-ignore": "", ...(extra || {}) }, G); e.textContent = c; return e; };
        tx(0, 0, { opacity: o.alpha ?? 0.92 });
        tx(em * 0.02, -em * 0.015, { opacity: 0.3, fill: shadeHex(col, 0.8) }); // dry-brush second coat
        if (o.drips !== false && r() < 0.4) { const x = (r() - 0.5) * em * 0.22, L = em * (0.06 + r() * 0.2); pth(G, `M${f1(x)},${f1(-em * 0.02)} L${f1(x)},${f1(L)}`, null, 0, { stroke: col, "stroke-width": f1(Math.max(1.2, em * 0.03)), opacity: 0.85 }); pth(G, circ(x, L, Math.max(1, em * 0.024)), col, 0, { opacity: 0.85 }); }
        E.L.push(G);
      });
      return E;
    }
    function drawWallPaint(E, o, t, on) {
      const n = E.L.length, a = o.at ?? 0, d = o.dur ?? 0;
      E.L.forEach((G, i) => { if (!G) return; const t0 = a + (d * i) / Math.max(1, n); G.setAttribute("opacity", on ? (d ? smooth(seg(t, t0, t0 + Math.max(0.05, d / n))) : 1).toFixed(3) : 0); });
    }
    OBJ.wall_paint = { make: (g, o) => makeWallPaint(g, o), draw: (E, o, t, on) => drawWallPaint(E, o, t, on) };

    // ---------------------------------------------------------------- mural_helmet: a black helmet painted over a mural's face
    // { type: "mural_helmet", x, y (the face centre), r (the painted head's radius px), face? (1 / -1: profile looking that way;
    //   0 = front), rot?, color? ("#141518"), visor? ("#2c333b"), at?, dur? (painted on, top → down; 0 = there) } — brushy edge drips.
    function makeHelmet(g, o) {
      const E = { G: el("g", {}, g) }, col = o.color || "#141518", vis = o.visor || "#2c333b", r = rng(hash("e26hm" + (o.x | 0)));
      const id = id26("hm"), cp = el("clipPath", { id }, el("defs", {}, E.G)); E.clip = el("rect", { x: -2, y: -2, width: 4, height: 0 }, cp);
      const G = el("g", { "clip-path": `url(#${id})` }, E.G); E.in = G;
      const fr = o.face == null ? 1 : o.face;
      if (fr === 0) { pth(G, "M-1.05,0.55 C-1.15,-0.6 -0.7,-1.12 0,-1.12 C0.7,-1.12 1.15,-0.6 1.05,0.55 Q0.9,1.05 0.4,1.12 L-0.4,1.12 Q-0.9,1.05 -1.05,0.55 Z", col, 0); pth(G, "M-0.82,-0.25 Q0,-0.42 0.82,-0.25 L0.74,0.28 Q0,0.4 -0.74,0.28 Z", vis, 0); pth(G, "M-0.55,-0.22 L-0.2,-0.3 L-0.32,0.1 Z", "#6b7682", 0, { opacity: 0.7 }); }
      else { pth(G, "M-1.05,0.5 C-1.2,-0.7 -0.4,-1.15 0.25,-1.1 C0.95,-1.02 1.18,-0.35 1.12,0.2 L1.1,0.75 Q0.8,1.1 0.2,1.1 L-0.75,1.05 Q-1.05,0.95 -1.05,0.5 Z", col, 0); pth(G, "M0.15,-0.42 Q0.75,-0.46 1.12,-0.2 L1.1,0.22 Q0.6,0.3 0.1,0.18 Z", vis, 0); pth(G, "M0.4,-0.36 L0.8,-0.32 L0.55,-0.05 Z", "#6b7682", 0, { opacity: 0.7 }); }
      let dd = ""; for (let i = 0; i < 3; i++) { const x = -0.6 + r() * 1.2, L = 0.15 + r() * 0.3; dd += `M${f1(x * 10)},10.5 L${f1(x * 10)},${f1((1.05 + L) * 10)} `; }
      const dr = el("g", { transform: "scale(0.1)" }, G); pth(dr, dd, null, 0, { stroke: col, "stroke-width": 0.9 });
      E.fr = fr;
      return E;
    }
    function drawHelmet(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0);
      const r = o.r || 40, sx = E.fr === -1 ? -1 : 1;
      E.G.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y)}) rotate(${f1(o.rot || 0)}) scale(${f1(r * sx)},${f1(r)})`);
      const a = o.at ?? 0, d = o.dur ?? 0, u = d ? smooth(seg(t, a, a + d)) : 1; E.clip.setAttribute("height", f1(4 * u));
    }
    OBJ.mural_helmet = { make: (g, o) => makeHelmet(g, o), draw: (E, o, t, on) => drawHelmet(E, o, t, on) };

    // ---------------------------------------------------------------- banner: a big cloth banner hanging from a tower
    // { type: "banner", x, y (top bar middle), w, h (px), art?: "sword_stone" | "none", cloth? ("#efe6cf"), ink? ("#2a2a2a"), stone?
    //   ("#8f918d"), sway? (px, w × 0.03), ropes?: true } — the cloth ripples (bottom more than top); the emblem is painted on it.
    function makeBanner(g, o) {
      const E = { G: el("g", {}, g) }, cl = o.cloth || "#efe6cf";
      E.cloth = pth(E.G, "M0,0", cl, 2.6); E.sh = pth(E.G, "M0,0", null, 0, { stroke: shadeHex(cl, 0.8), "stroke-width": 2 });
      E.em = el("g", {}, E.G);
      if ((o.art || "sword_stone") === "sword_stone") {
        // units: 1/100 of the emblem size; the blade stands in the stone, cross guard, grip, pommel
        pth(E.em, "M-3,8 L-3,-30 L0,-35 L3,-30 L3,8 Z", "#dde3e7", 1.0);
        pth(E.em, blob([[-34, 36], [-37, 18], [-24, 6], [0, 2], [24, 6], [37, 18], [34, 36]]), o.stone || "#8f918d", 1.4);
        pth(E.em, "M-7,6 Q0,9 7,6", null, 0, { stroke: "#3a3b3a", "stroke-width": 1.2 });
        pth(E.em, "M-12,-31 L12,-31 L12,-27.5 L-12,-27.5 Z", o.ink || "#4a4f55", 0.9);
        pth(E.em, "M-2.2,-31 L2.2,-31 L2,-44 L-2,-44 Z", "#5a3a22", 0.8); pth(E.em, circ(0, -46.5, 3), "#8a9399", 0.8);
      }
      E.bar = pth(E.G, "M0,0", "#4a4f55", 2.2); E.ropes = pth(E.G, "M0,0", null, 0, { stroke: "#3a3127", "stroke-width": 2 });
      return E;
    }
    function drawBanner(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const { x, y, w, h } = o, amp = o.sway ?? w * 0.03, off = (v) => amp * v * Math.sin(t * 1.4 + v * 2.2), wav = (v) => amp * 0.5 * v * Math.sin(t * 2.3 + v * 4);
      const L = [], R = []; for (let i = 0; i <= 8; i++) { const v = i / 8; L.push([x - w / 2 + off(v) + wav(v), y + v * h]); R.push([x + w / 2 + off(v) - wav(v), y + v * h]); }
      let bot = ""; for (let i = 1; i <= 8; i++) { const u = i / 8; bot += ` L${f1(lerp(L[8][0], R[8][0], u))},${f1(y + h + 6 * Math.sin(t * 2 + u * 6))}`; }
      E.cloth.setAttribute("d", `M${P2(L[0])} L${L.slice(1).map(P2).join(" L")}${bot} L${R.slice().reverse().map(P2).join(" L")} Z`);
      let fd = ""; for (const u of [0.3, 0.62]) { const a = [lerp(L[1][0], R[1][0], u), y + h * 0.12], b = [lerp(L[8][0], R[8][0], u) + 4 * Math.sin(t * 1.8 + u * 5), y + h * 0.97]; fd += `M${P2(a)} Q${f1((a[0] + b[0]) / 2 + 6 * Math.sin(t * 1.3 + u))},${f1((a[1] + b[1]) / 2)} ${P2(b)} `; }
      E.sh.setAttribute("d", fd);
      const mv = 0.55; E.em.setAttribute("transform", `translate(${f1(x + off(mv))},${f1(y + h * 0.56)}) scale(${(Math.min(w, h * 0.8) / 100).toFixed(4)})`);
      E.bar.setAttribute("d", `M${f1(x - w / 2 - 12)},${f1(y - 6)} L${f1(x + w / 2 + 12)},${f1(y - 6)} L${f1(x + w / 2 + 12)},${f1(y + 3)} L${f1(x - w / 2 - 12)},${f1(y + 3)} Z`);
      E.ropes.setAttribute("d", o.ropes === false ? "M0,0" : `M${f1(x - w / 2 - 8)},${f1(y - 6)} L${f1(x - w / 2 - 30)},${f1(y - 60)} M${f1(x + w / 2 + 8)},${f1(y - 6)} L${f1(x + w / 2 + 30)},${f1(y - 60)}`);
    }
    OBJ.banner = { make: (g, o) => makeBanner(g, o), draw: (E, o, t, on) => drawBanner(E, o, t, on) };

    // ---------------------------------------------------------------- flood water: a wheelie bin spinning past + current streaks
    // { type: "wheelie_bin", path: [[x, y], …] (the WATER LINE under the bin; it floats along it), at?, dur? (s for the whole path),
    //   spin? (turns/s, 0.35), s? (figure scale at the water), color? ("#2f6b3a"), lid?, sink? (0..1 under water, 0.45) } — rocks and
    //   bobs, turns about its upright (the hinge + handle swing round), the part under the water line is cut, a wake and a ring.
    function makeBin(g, o) {
      const E = { G: el("g", {}, g) }, id = id26("bn"), col = o.color || "#2f6b3a";
      E.cp = el("rect", { x: -9999, y: -9999, width: 19998, height: 0 }, el("clipPath", { id }, el("defs", {}, E.G)));
      E.B = el("g", { "clip-path": `url(#${id})` }, E.G);
      E.in = el("g", {}, E.B);
      E.body = pth(E.in, "M0,0", col, 1.8); E.side = pth(E.in, "M0,0", shadeHex(col, 0.75), 0); E.lid = pth(E.in, "M0,0", o.lid || shadeHex(col, 0.85), 1.8); E.hdl = pth(E.in, "M0,0", null, 0, { stroke: INK, "stroke-width": 2.6 }); E.whl = pth(E.in, "M0,0", "#1d1f22", 1.2);
      E.wake = pth(E.G, "M0,0", null, 0, { stroke: "#efe6d6", "stroke-width": 2.4, opacity: 0.8 }); E.ring = el("ellipse", { fill: "none", stroke: "#efe6d6", "stroke-width": 2, opacity: 0.6 }, E.G);
      return E;
    }
    function drawBin(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const P = o.path, n = P.length - 1, u = clamp((t - (o.at ?? 0)) / (o.dur ?? 4), 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), k = u - i, p = [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)];
      const s = o.s || scaleAt(S.plate, p[1]), H = 63 * s, W = 34 * s, ph = (t * (o.spin ?? 0.35)) * 6.283, c = Math.cos(ph), sn = Math.sin(ph);
      const bob = Math.sin(t * 2.6) * 2.2 * s, tilt = 7 * Math.sin(t * 1.9) + 4 * Math.sin(t * 3.1), sink = o.sink ?? 0.45, base = p[1] + H * sink + bob;
      const ww = W * (Math.abs(c) + Math.abs(sn)) * 0.72, xc = 0;
      E.in.setAttribute("transform", `translate(${f1(p[0])},${f1(base)}) rotate(${f1(tilt)})`);
      E.body.setAttribute("d", `M${f1(xc - ww * 0.46)},0 L${f1(xc + ww * 0.46)},0 L${f1(xc + ww * 0.52)},${f1(-H)} L${f1(xc - ww * 0.52)},${f1(-H)} Z`);
      const ex = ww * 0.5 * (Math.abs(c) / (Math.abs(c) + Math.abs(sn) + 1e-6) * 2 - 1); // the visible edge between two faces
      E.side.setAttribute("d", `M${f1(ex)},${f1(-1)} L${f1(ex * 1.1)},${f1(-H + 1)} L${f1(ww * 0.5 * Math.sign(sn || 1))},${f1(-H + 1)} L${f1(ww * 0.45 * Math.sign(sn || 1))},-1 Z`);
      E.lid.setAttribute("d", `M${f1(-ww * 0.58)},${f1(-H)} L${f1(ww * 0.58)},${f1(-H)} L${f1(ww * 0.55)},${f1(-H - 6 * s)} L${f1(-ww * 0.55)},${f1(-H - 6 * s)} Z`);
      const hx = ww * 0.5 * sn; E.hdl.setAttribute("d", c < 0 ? `M${f1(hx - 8 * s)},${f1(-H - 2 * s)} L${f1(hx + 8 * s)},${f1(-H - 2 * s)}` : "M0,0");
      E.whl.setAttribute("d", c < 0 ? circ(hx - 6 * s, -2 * s, 4 * s) + circ(hx + 6 * s, -2 * s, 4 * s) : "M0,0");
      const wl = p[1] + bob * 0.3; E.cp.setAttribute("y", f1(wl - 9999)); E.cp.setAttribute("height", 9999);
      const dir = P[i + 1][0] >= P[i][0] ? 1 : -1;
      E.wake.setAttribute("d", `M${f1(p[0] - dir * ww * 0.6)},${f1(wl)} q${f1(-dir * 30 * s)},${f1(4 * s)} ${f1(-dir * 70 * s)},${f1(2 * s)} M${f1(p[0] - dir * ww * 0.5)},${f1(wl + 4 * s)} q${f1(-dir * 26 * s)},${f1(6 * s)} ${f1(-dir * 55 * s)},${f1(8 * s)}`);
      E.ring.setAttribute("cx", f1(p[0])); E.ring.setAttribute("cy", f1(wl + 1)); E.ring.setAttribute("rx", f1(ww * 0.75 + 4 * s * (1 + Math.sin(t * 3)))); E.ring.setAttribute("ry", f1(5 * s));
    }
    OBJ.wheelie_bin = { make: (g, o) => makeBin(g, o), draw: (E, o, t, on, S) => drawBin(E, o, t, on, S) };
    // { type: "current", area: [x0, y0, x1, y1] (the water), dir? (1 → right), speed? (px/s at the bottom edge, 140), n? (40), color?
    //   ("#e8dcc4"), alpha? (0.55) } — pale streaks and foam flecks running with the flood (smaller + slower toward the top = far)
    OBJ.current = {
      make: (g, o) => { const r = rng(hash("e26cur" + (o.seed ?? 0))); return { P: Array.from({ length: o.n ?? 40 }, () => ({ u: r(), v: r(), l: 0.5 + r(), e: pth(g, "M0,0", null, 0, { stroke: o.color || "#e8dcc4", "stroke-width": 2, opacity: 0 }) })) }; },
      draw: (E, o, t, on) => { const [x0, y0, x1, y1] = o.area, W = x1 - x0, f = o.dir || 1; E.P.forEach((p) => { if (!on) { p.e.setAttribute("opacity", 0); return; } const k = 0.35 + 0.65 * p.v, sp = (o.speed ?? 140) * k, x = x0 + ((((p.u * W + f * t * sp) % W) + W) % W), y = y0 + p.v * (y1 - y0), L = 34 * k * p.l; p.e.setAttribute("d", `M${f1(x)},${f1(y)} q${f1(f * L * 0.5)},${f1(-2 * k)} ${f1(f * L)},0`); p.e.setAttribute("stroke-width", f1(1 + 1.8 * k)); p.e.setAttribute("opacity", ((o.alpha ?? 0.55) * Math.sin(Math.PI * ((x - x0) / W))).toFixed(3)); }); },
    };

    // ---------------------------------------------------------------- blade_piece: the snapped half of a sword skidding away
    // { type: "blade_piece", from: [x, y] (where it breaks off, in the air), to: [x, y] (where it comes to rest on the floor), floor?
    //   (y of the floor, default to[1]), at, dur? (1.3), spins? (turns, 3.5), s? (figure scale at the floor), style? ("first") } — a
    //   hand-placed piece: flies tumbling, hits the stone floor (sparks), skids spinning slower and stops. Sorted with the actors at
    //   the floor y. (The sword kit's step `blade_snap` + object `sword_piece` launch the piece from a held sword instead.)
    function makePiece(g, o) { const E = { G: el("g", {}, g) }; E.p = el("g", {}, E.G); swordArt(E.p, { from: 21, style: o.style || "first" }); E.mid = H.SWORD && H.SWORD.swordShape ? (14 + SWB26()) / 2 : 33.5; E.sp = Array.from({ length: 12 }, () => pth(E.G, "M0,0", null, 0, { stroke: "#ffd25a", "stroke-width": 1.8, opacity: 0 })); return E; }
    function drawPiece(E, o, t, on, S) {
      adopt(E, o, S);
      const fl = o.floor ?? o.to[1], a = o.at ?? 0, d = o.dur ?? 1.3, tau = t - a, s = o.s || scaleAt(S.plate, fl);
      o._z = o.z ?? fl;
      E.G.setAttribute("opacity", on && tau >= 0 ? 1 : 0); if (!(on && tau >= 0)) return;
      const t1 = d * 0.28, hitP = [lerp(o.from[0], o.to[0], 0.35), fl];
      let x, y, rot;
      const dirx = Math.sign(o.to[0] - o.from[0]) || 1, spins = (o.spins ?? 3.5) * 360 * dirx, rest = 90 + 180 * Math.round((spins - 90) / 180); // it comes to rest lying flat
      if (tau < t1) { const u = tau / t1; x = lerp(o.from[0], hitP[0], u); y = lerp(o.from[1], fl, u * u) - Math.sin(u * Math.PI) * 30 * s; rot = spins * 0.45 * u; }
      else { const u = clamp((tau - t1) / (d - t1), 0, 1), e = 1 - (1 - u) * (1 - u); x = lerp(hitP[0], o.to[0], e); y = fl - 0.5 * s; rot = lerp(spins * 0.45, rest, e); }
      // the blade lies on the floor seen a little from above: squash its vertical a bit once it skids
      const flat = tau < t1 ? 1 : 0.55;
      E.p.setAttribute("transform", `translate(${f1(x)},${f1(y)}) scale(${(s).toFixed(3)},${(s * flat).toFixed(3)}) rotate(${f1(rot)}) translate(0,${f1(-E.mid)})`);
      E.sp.forEach((p, i) => { const k = tau - t1 - (i % 4) * 0.06; if (k < 0 || k > 0.35 + (tau > t1 + 0.1 ? 0 : 0) || tau > d) { p.setAttribute("opacity", 0); return; } const an = -Math.PI * (0.55 + 0.35 * ((i * 37) % 10) / 10), L = (10 + 50 * k) * s * 0.4, cx = i < 6 ? hitP[0] : x, cy = fl; p.setAttribute("d", `M${f1(cx + Math.cos(an) * L * 0.4)},${f1(cy + Math.sin(an) * L * 0.4)} L${f1(cx + Math.cos(an) * L)},${f1(cy + Math.sin(an) * L)}`); p.setAttribute("opacity", (1 - k / 0.35).toFixed(3)); });
    }
    OBJ.blade_piece = { make: (g, o) => makePiece(g, o), draw: (E, o, t, on, S) => drawPiece(E, o, t, on, S) };
    OBJ.__e26 = { swordArt, WK, WK_END, wkLand };
    Object.defineProperty(OBJ, "__e26", { enumerable: false });
  }
  // ==== H2-E026 SET PIECES END