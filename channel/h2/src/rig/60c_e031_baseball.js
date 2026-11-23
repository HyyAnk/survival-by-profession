  // ===== H2-E031 engine pass A (2026-11-10, Baseball Player × Zombie) — additive only. Guides: guide/cast-items.md "Cast items
  // (H2-E031 baseball — pass A)", guide/fight-matrix.md "Bat family v2 + bat_handle (H2-E031)". Body jersey, ball_bag,
  // softball_glove, fox_suit; headwear fox_head; props bat v2 (forearm frame, wood, broken), bat_handle, bat_barrel, baseball,
  // ball_bag, softball_glove, fox_head (held / worn / lying), radar_gun, hoe, forklift_keys, pebble, crowbar (= pry_bar); bat /
  // throw / slide / hoe poses; the throwing hand for agent B's `throw` step (H2.E031A.THROW_HAND / ballAt).
  const H2_E031A = {};
  {
    const E31 = H2_E031A;
    const M10q = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 10); };
    const nv = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const ink2 = (g, c, wi, wc) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: c, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
    const set2 = (o, d) => { o.ink.setAttribute("d", d); o.col.setAttribute("d", d); };
    const fpath = (g, d, fill, sw, extra) => el("path", { d, fill, stroke: INK, "stroke-width": sw ?? 0.8, "stroke-linejoin": "round", ...(extra || {}) }, g);
    const line = (g, d, c, w, extra) => el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    // a point in a local frame: origin o, +y along f (unit), +x across it (n = [-f1, f0] rotated so +x = screen right when f points down)
    const fr = (o, f) => { const n = [-f[1], f[0]]; return (x, y) => [o[0] + f[0] * y - n[0] * x, o[1] + f[1] * y - n[1] * x]; };

    // ---- BODY jersey: { type: "jersey", color? (cream #efe6cf), sleeve?: "short" (to the elbow, default) | "long" (to the wrist) }
    // A plain baseball / softball jersey in ONE solid colour: a loose torso panel worn out over the belt (the hem a little below the
    // hip), wide sleeves to the elbow, a V neck in front view. No number, no text, no piping, no buttons (look rule 5.9). Differs from
    // `polo` (sleeves stop well above the elbow, tucked hem) and `combat_shirt` (fitted, long sleeves, stand collar).
    BODY.jersey = {
      make: (F, a, g) => { const c = a.color || "#efe6cf"; const long = a.sleeve === "long"; const sw = long ? [6, 4] : [6.8, 4.8], back = ink2(g, c, sw[0], sw[1]), torso = el("path", { fill: c, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), fold = el("path", { fill: "none", stroke: shadeOf(c, 0.78), "stroke-width": 0.6, "stroke-linecap": "round" }, g), front = ink2(g, c, sw[0], sw[1]); return { long, sleeves: [back, front], torso, fold }; },
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", front = J.view === "front";
        const w1 = side ? 4.4 : 6.6, w2 = side ? 4.8 : 6.8;
        const top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, -2.2)), n = J.neck;
        const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
        const neckL = add(add(n, mul(perp, -2.6)), mul(u, -0.6)), neckR = add(add(n, mul(perp, 2.6)), mul(u, -0.6)), vee = add(n, mul(u, -4.2));
        const topEdge = front ? `L${P(neckL)} L${P(vee)} L${P(neckR)} L${P(tr)}` : `Q${P(add(top, mul(u, 1.4)))} ${P(tr)}`;
        o.torso.setAttribute("d", `M${P(tl)} ${topEdge} L${P(br)} Q${P(add(bot, mul(u, -0.8)))} ${P(bl)} Z`);
        o.fold.setAttribute("d", side ? `M${P(add(add(bot, mul(perp, -2.6)), mul(u, 3.4)))} L${P(add(add(bot, mul(perp, 2.4)), mul(u, 3.8)))}` : "");
        [0, 1].forEach((i) => {
          const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75));
          set2(o.sleeves[i], o.long ? `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.86))}` : `M${P(s0)} L${P(lerpP(J.sh, J.elbow[i], 0.92))}`);
        });
      },
    };

    // ---- BALLS: the practice baseball (a white ball, two red seam arcs — thin, they read only when big), drawn about its centre.
    // scuffed = grass / dirt stains; note = black marker scribbles on the side (the readable note words are agent B's insert / object).
    const ballArt = (g, c, r, o) => {
      o = o || {};
      el("circle", { cx: n2(c[0]), cy: n2(c[1]), r: n2(r), fill: o.color || "#f8f6ef", stroke: INK, "stroke-width": n2(Math.max(0.45, r * 0.32)) }, g);
      if (o.scuffed) { el("path", { d: ell(c[0] - r * 0.25, c[1] + r * 0.3, r * 0.5, r * 0.32), fill: "#8fa067", opacity: 0.55 }, g); el("path", { d: ell(c[0] + r * 0.35, c[1] - r * 0.35, r * 0.28, r * 0.2), fill: "#a08a62", opacity: 0.5 }, g); }
      line(g, `M${n2(c[0] - r * 0.62)},${n2(c[1] - r * 0.62)} Q${n2(c[0] - r * 0.15)},${n2(c[1])} ${n2(c[0] - r * 0.62)},${n2(c[1] + r * 0.62)} M${n2(c[0] + r * 0.62)},${n2(c[1] - r * 0.62)} Q${n2(c[0] + r * 0.15)},${n2(c[1])} ${n2(c[0] + r * 0.62)},${n2(c[1] + r * 0.62)}`, "#c8322a", n2(Math.max(0.18, r * 0.16)));
      if (o.note) line(g, `M${n2(c[0] - r * 0.05)},${n2(c[1] - r * 0.4)} l${n2(r * 0.3)},${n2(r * 0.12)} l${n2(r * 0.12)},${n2(r * 0.3)} M${n2(c[0] - r * 0.02)},${n2(c[1] + r * 0.05)} l${n2(r * 0.36)},${n2(r * 0.05)}`, "#151515", n2(Math.max(0.2, r * 0.15)));
    };
    E31.BALL_R = 2; E31.BALL_OFF = 2;
    E31.ballArt = ballArt;
    // the ball's centre in the hand (figure units): the fist + BALL_OFF along the forearm (the fingertips)
    E31.ballAt = (J, hand = 1) => { const h = J.hand[hand], e = J.elbow[hand], f = nv(sub(h, e)); return add(h, mul(f, E31.BALL_OFF)); };
    // ---- PROP baseball { scuffed?, note?, color?, r? (2) } — held at the fingertips (forearm frame); as a free stage prop the
    // origin is its centre. PROP pebble { color? } — a small grey river stone, same hold.
    PROPS.baseball = (g, o) => ballArt(g, [0, E31.BALL_OFF], (o && o.r) || E31.BALL_R, o);
    PROPS.pebble = (g, o) => { fpath(g, `M-1.3,0.9 C-1.6,1.9 -0.9,2.9 0.2,2.9 C1.4,2.9 1.8,2 1.5,1.1 C1.2,0.3 -0.8,0.1 -1.3,0.9 Z`, (o && o.color) || "#8d9196", 0.55); line(g, "M-0.4,1.2 L0.6,1.1", "#c2c6ca", 0.35); };

    // ---- BAT v2 (the forearm frame the bar-family poses and the fight matrix use: WEAPON bat = 44 past the fist). The old club bat
    // (H2-E012) was drawn ACROSS the fist (+x: a hanging hand held it out level like a hammer; at contact it pointed up). At motion
    // ≥ 10, or with any new field (wood / broken / v2), the bat runs ON along the forearm: knob 5 behind the fist (room for the
    // second hand), handle, taper, barrel, end at 44.4. wood: "ash" (pale natural, a faint grain line) | "maple_black" (glossy black
    // display bat) | default (the old warm tan). broken: true = only the jagged splintered handle (prefer the type `bat_handle` —
    // the fight matrix reads the type: bat_handle = the spike family). A pose may set the bat's own angle (J.cqb.blade, like the
    // podger: the bat poses below); a bat that would poke into the floor tips forward to clear it. lying: true = a free stage prop
    // flat on the floor (+x), origin = the middle of its lower edge.
    const BAT_TIP = 44, BAT_HANDLE_TIP = 14;
    const WOOD = { ash: { c: "#e2cc98", hi: "#f7ecd2", grain: "#c3a66c", knob: "#d7bd85", core: "#f3e3bf" }, maple_black: { c: "#1b1b1e", hi: "#9aa0a8", grain: null, knob: "#111113", core: "#efdcb4" }, tan: { c: "#c49a5e", hi: "#e3c28c", grain: null, knob: "#3b2414", core: "#ecd3a4" } };
    const woodOf = (o) => WOOD[(o && o.wood) || "tan"] || WOOD.tan;
    const BAT_D = "M-0.95,-4.6 L-1.05,14 C-1.3,18 -2.4,21 -2.5,24 L-2.75,42.4 Q-2.75,44.4 0,44.4 Q2.75,44.4 2.75,42.4 L2.5,24 C2.4,21 1.3,18 1.05,14 L0.95,-4.6 Z";
    const HANDLE_D = "M-0.95,-4.6 L-1.08,10.6 L-1.7,13.4 L-0.75,12.3 L-0.95,15.6 L0.05,12.9 L0.62,16.2 L0.98,12.6 L1.75,14.4 L1.2,10.6 L0.95,-4.6 Z";
    const SPLINT_D = "M-1.08,10.6 L-1.7,13.4 L-0.75,12.3 L-0.95,15.6 L0.05,12.9 L0.62,16.2 L0.98,12.6 L1.75,14.4 L1.2,10.6 Z";
    const batArt = (g, o) => {
      const W = woodOf(o);
      if (o && o.broken) {
        fpath(g, HANDLE_D, W.c, 0.85);
        fpath(g, SPLINT_D, W.core, 0.55); // the pale wood inside the break (also on the black bat)
        line(g, "M-0.3,11.6 L-0.4,14.2 M0.6,11.4 L0.55,14.8", shadeOf(W.core, 0.78), 0.3);
      } else {
        fpath(g, BAT_D, W.c, 0.9);
        if (W.grain) line(g, "M-0.9,20 C-1.3,27 -1.2,35 -1.1,42", W.grain, 0.4, { opacity: 0.8 });
        line(g, "M1.25,23 L1.5,41.6", W.hi, (o && o.wood) === "maple_black" ? 0.85 : 0.6, { opacity: (o && o.wood) === "maple_black" ? 0.85 : 0.75 });
      }
      el("ellipse", { cx: 0, cy: -5.1, rx: 1.95, ry: 0.85, fill: W.knob, stroke: INK, "stroke-width": 0.6 }, g);
    };
    // the bat's screen angle in the hand (deg: 0 = forward level, + = down): the forearm, + the pose's own bat angle (J.cqb.blade)
    const batPlace = (g, o, len) => (J, st, pr) => {
      const cur = pr || o || {}, i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i];
      if (cur.upright) return false;
      const C = J.cqb, w = C && C.bw && C.blade && C.blade[i] != null ? C.bw[i] : 0;
      let a = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R + (w ? C.blade[i] * w : 0) + (cur.rot || 0);
      // carried from a hanging arm (no pose angle): the wrist cocks the end forward a little, so the bat never reads as a third leg
      if (!w && !cur.rot) { const fa = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R; a -= 24 * clamp01(1 - Math.abs(fa - 90) / 40); }
      // floor clearance (an upright body only): a bat hanging from a low hand tips forward (or back) so its end stays above the floor
      const upOk = J.up && J.up[1] < -0.7 && !J.squash;
      const tipY = h[1] + len * Math.sin(a * D2R);
      if (upOk && tipY > -0.8 && h[1] < -8) { const s0 = clamp01((-0.8 - h[1]) / len), a0 = Math.asin(s0) / D2R; a = Math.cos(a * D2R) >= 0 ? a0 : 180 - a0; }
      g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(a - 90)}) scale(${n2(cur.scale || 1)})`);
      return true;
    };
    E31.batAngle = (J, hand = 1) => { const h = J.hand[hand], e = J.elbow[hand], C = J.cqb, w = C && C.bw && C.blade && C.blade[hand] != null ? C.bw[hand] : 0; return Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R + (w ? C.blade[hand] * w : 0); };
    const batOld = PROPS.bat;
    PROPS.bat = (g, o) => {
      if (o && o.lying) { el("ellipse", { cx: 19.6, cy: -0.3, rx: 25, ry: 1.4, fill: "#000", opacity: 0.18 }, g); batArt(el("g", { transform: `translate(${o.broken ? -6 : -20},-2.9) rotate(-90)` }, g), o); return; }
      if (!(o && (o.wood || o.broken || o.v2)) && !M10q()) return batOld(g, o); // below motion 10: the old drawing, unchanged
      batArt(g, o);
      g.__place = batPlace(g, o, o && o.broken ? BAT_HANDLE_TIP : BAT_TIP);
    };
    // bat_handle { wood? } — the jagged splintered handle of a broken bat, a stab weapon (fight matrix family `spike`, 14 past the fist)
    PROPS.bat_handle = (g, o) => {
      const oo = { ...(o || {}), broken: true };
      if (o && o.lying) return PROPS.bat(g, { ...oo, lying: true });
      batArt(g, oo);
      g.__place = batPlace(g, oo, BAT_HANDLE_TIP);
    };
    // bat_barrel { wood? } — the broken-off top of the bat (free stage prop: centred, spin it with go.spin; lying: true = on the floor)
    PROPS.bat_barrel = (g, o) => {
      const W = woodOf(o), k = o && o.lying ? el("g", { transform: "translate(0,-2.8) rotate(-90)" }, g) : el("g", { transform: "translate(0,-28)" }, g);
      if (o && o.lying) el("ellipse", { cx: 0, cy: -0.2, rx: 17, ry: 1.2, fill: "#000", opacity: 0.18 }, g);
      const kk = o && o.lying ? el("g", { transform: "translate(0,-28)" }, k) : k;
      fpath(kk, "M-1.15,11 L-1.3,14 C-1.4,18 -2.4,21 -2.5,24 L-2.75,42.4 Q-2.75,44.4 0,44.4 Q2.75,44.4 2.75,42.4 L2.5,24 C2.4,21 1.4,18 1.3,14 L1.2,11.4 L0.6,13.6 L0.1,10.8 L-0.5,13.2 Z", W.c, 0.9);
      fpath(kk, "M-1.15,11 L-0.5,13.2 L0.1,10.8 L0.6,13.6 L1.2,11.4 L1.3,14 L-1.3,14 Z", W.core, 0.5);
      line(kk, "M1.25,23 L1.5,41.6", W.hi, 0.6, { opacity: 0.75 });
    };

    // ---- BODY ball_bag { color? (#1d1e20), open?: true, strap? } — a black canvas bag of practice balls slung across the back on a
    // diagonal strap (side: the bag behind the back, mouth up by the shoulder; front: the strap across the chest + the bag's end at
    // the hip; back: the whole bag diagonal over the back). open: true = a few white balls show at the mouth.
    const capsule = (c, ax, len, r) => {
      const a = add(c, mul(ax, -len / 2)), b = add(c, mul(ax, len / 2)), p = [-ax[1], ax[0]];
      const d = `M${P(add(a, mul(p, r)))} L${P(add(b, mul(p, r)))} A${n2(r)},${n2(r)} 0 0,0 ${P(add(b, mul(p, -r)))} L${P(add(a, mul(p, -r)))} A${n2(r)},${n2(r)} 0 0,0 ${P(add(a, mul(p, r)))} Z`;
      return { d, a, b, p };
    };
    BODY.ball_bag = {
      over: true,
      make: (F, a, g) => {
        const c = a.color || "#1d1e20", sc = a.strap || "#2b2c2f";
        return { strapK: el("path", { fill: "none", stroke: INK, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), strap: el("path", { fill: "none", stroke: sc, "stroke-width": 1.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
          bag: el("path", { fill: c, stroke: INK, "stroke-width": 1.15, "stroke-linejoin": "round" }, g), hi: el("path", { fill: "none", stroke: "#55585e", "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.85 }, g),
          mouth: el("path", { fill: "#0d0d0e", stroke: INK, "stroke-width": 0.6 }, g), balls: el("g", {}, g) };
      },
      draw: (o, J, a) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const A = (k, d) => add(add(J.sh, mul(perp, k)), mul(u, -d));
        const dg = (deg) => { const t = deg * D2R; return add(mul(perp, Math.cos(t)), mul(u, Math.sin(t))); };
        let c, ax, len = 18, r = 3.9, strap, vis = true;
        if (side) { c = A(-5.6, 11); ax = dg(66); strap = `M${P(A(-1.8, -0.8))} Q${P(A(3.9, 2))} ${P(A(3.4, 13))} L${P(add(J.hip, mul(perp, -1.2)))}`; }
        else if (back) { c = A(0.4, 12); ax = dg(-40); strap = `M${P(A(-5.4, -0.4))} L${P(A(-6.8, 4.2))} M${P(A(6.8, 22))} L${P(A(5.8, 26))}`; }
        else { strap = `M${P(A(4.8, -0.2))} L${P(A(-6.6, 25))}`; c = A(-9.6, 25.5); ax = dg(-62); len = 8; r = 3; vis = true; }
        o.strapK.setAttribute("d", strap); o.strap.setAttribute("d", strap);
        const q = capsule(c, ax, len, r);
        o.bag.setAttribute("d", q.d);
        o.hi.setAttribute("d", J.view === "front" ? "" : `M${P(add(add(c, mul(ax, -len * 0.38)), mul(q.p, -r * 0.55)))} L${P(add(add(c, mul(ax, len * 0.3)), mul(q.p, -r * 0.55)))}`);
        while (o.balls.firstChild) o.balls.removeChild(o.balls.firstChild);
        // the mouth = the end nearer the shoulder (side: the upper end; back: the upper-right end)
        const top = q.a[1] < q.b[1] ? q.a : q.b, inward = nv(sub(c, top));
        if (a.open && J.view !== "front") {
          const m = add(top, mul(inward, 1.2));
          o.mouth.setAttribute("d", ell(m[0], m[1], r * 0.85, r * 0.55));
          [[-1.5, -0.6], [1.4, -0.9], [0, -2.2]].forEach(([x, y]) => ballArt(o.balls, add(add(m, mul(q.p, x)), mul(inward, y)), 1.55, {}));
        } else o.mouth.setAttribute("d", "");
        void vis;
      },
    };
    // PROP ball_bag { open?: true, count? (0–9, default 7 when open), scuffed?, lying?: true, color? } — held: hanging below the fist by
    // its two handles (upright, swings when carried); lying: true = a free stage prop on the floor, unzipped, the balls heaped in its
    // open mouth (origin = the floor under its middle; `scale` ≈ 1 next to figures, 4–6 in a close / insert).
    PROPS.ball_bag = (g, o) => {
      o = o || {};
      const c = o.color || "#1d1e20", n = Math.max(0, Math.min(9, o.count ?? (o.open || o.lying ? 7 : 0)));
      if (o.lying) {
        el("ellipse", { cx: 0, cy: 0, rx: 13, ry: 1.6, fill: "#000", opacity: 0.2 }, g);
        fpath(g, "M-12,-0.4 C-12.6,-4 -11,-7.6 -7.4,-8 L7.4,-8 C11,-7.6 12.6,-4 12,-0.4 Z", c, 1.1);
        fpath(g, "M-8.6,-7.4 C-6,-10.4 6,-10.4 8.6,-7.4 C6,-6.2 -6,-6.2 -8.6,-7.4 Z", "#0b0b0c", 0.7); // the open mouth
        line(g, "M-10.4,-2.6 L10.4,-2.6", "#4a4d52", 0.6, { opacity: 0.8 });
        const spots = [[-5.6, -8.2], [-2, -8.6], [1.6, -8.5], [5.2, -8.1], [-3.8, -10.2], [-0.2, -10.6], [3.4, -10.1], [-1.9, -12], [1.7, -11.9]];
        spots.slice(0, n).forEach(([x, y], i) => ballArt(g, [x, y], 1.75, { scuffed: o.scuffed && i % 2 === 0 }));
        return;
      }
      line(g, "M-0.4,0 C-3,1.8 -4.6,4.4 -5,6.6 M0.4,0 C3,1.8 4.6,4.4 5,6.6", INK, 1.5); line(g, "M-0.4,0 C-3,1.8 -4.6,4.4 -5,6.6 M0.4,0 C3,1.8 4.6,4.4 5,6.6", "#2b2c2f", 0.8);
      fpath(g, "M-9.4,10.4 C-9.6,7.6 -8,6.4 -6,6.4 L6,6.4 C8,6.4 9.6,7.6 9.4,10.4 C9.2,13 8,14 6,14 L-6,14 C-8,14 -9.2,13 -9.4,10.4 Z", c, 1.1);
      line(g, "M-7,8.4 L7,8.4", "#55585e", 0.6, { opacity: 0.8 });
      if (o.open) { fpath(g, "M-5.4,6.6 C-3,5.2 3,5.2 5.4,6.6 C3,7.6 -3,7.6 -5.4,6.6 Z", "#0b0b0c", 0.55); [[-2.4, 5.6], [0.4, 5.2], [3, 5.7]].slice(0, Math.max(1, Math.min(3, n))).forEach(([x, y]) => ballArt(g, [x, y], 1.45, {})); }
    };
    PROP_UPRIGHT.add("ball_bag"); PROP_HANG.add("ball_bag");

    // ---- softball glove (tan leather, webbing, a darker pocket). Drawn in a hand frame: origin = the hand, +y = on along the forearm.
    const gloveArt = (g, o) => {
      const c = (o && o.color) || "#c8894a", dk = shadeOf(c, 0.72), lc = (o && o.lace) || "#5a3417";
      fpath(g, "M-2.2,-2.2 L2.2,-2.2 L2.6,1 C4.6,1.2 6.2,2.6 6.4,4.6 C6.6,6.2 5.6,7 4.4,6.6 C4.6,8.4 3.8,9.8 2.4,10.4 C0.4,11.2 -1.8,11 -3,10 C-4.2,9 -4.4,7.2 -4,5.4 C-3.8,3.6 -3.2,1.8 -2.6,1 Z", c, 1);
      fpath(g, "M-2.4,3.2 C-1,2.4 1.6,2.6 2.4,3.6 C2.8,5.6 2,7.8 0.2,8.4 C-1.6,8.6 -2.8,7 -2.6,5.2 Z", dk, 0.5); // the pocket
      line(g, "M2.6,1.2 L4.4,6.6 M3.2,2.2 L5.4,3.4 M3.7,3.6 L5.9,4.6 M4,5 L5.6,5.9", lc, 0.45); // the web between thumb and fingers
      line(g, "M-2.4,9.2 L-1.6,10.6 M-0.4,9.8 L0,11 M1.4,9.6 L1.9,10.6", dk, 0.45); // finger seams
      fpath(g, "M-2.3,-2.2 L2.3,-2.2 L2.4,-0.6 L-2.4,-0.6 Z", dk, 0.55); // the wrist strap
      if (o && o.name) { const t = el("text", { x: 0, y: -1, "text-anchor": "middle", "font-family": "Permanent Marker, Comic Sans MS, cursive", "font-size": 1.5, "font-weight": 700, fill: "#1a1a1a" }, g); t.textContent = String(o.name); }
    };
    // BODY softball_glove { hand?: 0 (the LEFT hand — the glove hand; 1 = the other), color? (#c8894a), lace? } — worn on the hand,
    // following the forearm (catching: raise_hand / reach_forward; at rest it hangs by the leg).
    BODY.softball_glove = {
      over: true,
      make: (F, a, g) => { const k = el("g", {}, g); gloveArt(k, a); return { k }; },
      draw: (o, J, a) => { const i = a.hand ?? 0, h = J.hand[i], e = J.elbow[i]; o.k.setAttribute("transform", `translate(${P(h)}) rotate(${n2(Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90)}) scale(0.95)`); },
    };
    // PROP softball_glove { name? ("JO": inked inside the strap — reads in a close / insert), lying?: true, color? } — held up by its
    // strap, fingers up, the pocket to the viewer (upright); lying: true = on a floor / truck bed on its side (origin = the floor).
    PROPS.softball_glove = (g, o) => {
      if (o && o.lying) { el("ellipse", { cx: 0, cy: 0, rx: 6.6, ry: 1.1, fill: "#000", opacity: 0.2 }, g); gloveArt(el("g", { transform: "translate(-1.2,-4.6) rotate(-100)" }, g), { ...o, name: null }); return; }
      gloveArt(el("g", { transform: "translate(0,-0.6) rotate(180)" }, g), { ...(o || {}), name: null });
      if (o && o.name) { const tg = el("g", {}, g), t = el("text", { x: 0.2, y: -0.9, "text-anchor": "middle", "font-family": "Permanent Marker, Comic Sans MS, cursive", "font-size": 2.1, "font-weight": 700, fill: "#1a1a1a" }, tg); t.textContent = String(o.name); g.__unmirror = tg; } // upright + readable when the figure faces left
    };
    PROP_UPRIGHT.add("softball_glove");

    // ---- MASCOT: fox_suit (body) + fox_head (headwear / held / worn prop / lying). Colours: orange #ec7a22, white #f6f2ea, dark #1b1b1d.
    const FOX = { o: "#ec7a22", w: "#f6f2ea", d: "#1b1b1d", in: "#f2dcc0" };
    // BODY fox_suit { color? (orange), bib? (white), tail?: false } — a giant orange fox costume: a loose body suit (wide torso panel,
    // straight sides), thick orange sleeves over the arms (black paws = the hands) and legs (dark feet), a long pointed white chest bib
    // (never a round patch), a big bushy tail from the back of the hip with a white tip (swings with the walk, motion 3). Works on a
    // zombie: the grey-green head shows when the fox head is off.
    BODY.fox_suit = {
      make: (F, a, g) => {
        const c = a.color || FOX.o, w = a.bib || FOX.w;
        const tailB = el("g", {}, g);
        const o = { tailB: { body: fpath(tailB, "", c, 1.2), tip: fpath(tailB, "", w, 0.9) }, legs: [ink2(g, c, 7.6, 5.6), ink2(g, c, 7.6, 5.6)], feet: [ink2(g, FOX.d, 5.2, 3.6), ink2(g, FOX.d, 5.2, 3.6)], armB: ink2(g, c, 7.2, 5.2), torso: fpath(g, "", c, 1.3), bib: fpath(g, "", w, 0.9), armF: ink2(g, c, 7.2, 5.2) };
        const tailF = el("g", {}, g); o.tailF = { body: fpath(tailF, "", c, 1.2), tip: fpath(tailF, "", w, 0.9) };
        return o;
      },
      draw: (o, J, a, st) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const w1 = side ? 5.8 : 8.2, w2 = side ? 6.4 : 8.8;
        const top = add(J.sh, mul(u, 2)), bot = add(J.hip, mul(u, -1.6));
        const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2)), mid = lerpP(top, bot, 0.5);
        o.torso.setAttribute("d", `M${P(tl)} Q${P(add(top, mul(u, 1.8)))} ${P(tr)} Q${P(add(mid, mul(perp, w2 + 1.2)))} ${P(br)} Q${P(add(bot, mul(u, -1.2)))} ${P(bl)} Q${P(add(mid, mul(perp, -w2 - 1.2)))} ${P(tl)} Z`);
        // the bib: front view a long point from the neck down the chest; side view a sliver along the chest edge; back view none
        const n = J.neck;
        if (back) o.bib.setAttribute("d", "");
        else if (side) { const p0 = add(add(n, mul(perp, 1.8)), mul(u, -0.6)), p1 = add(add(top, mul(perp, w1 + 0.6)), mul(u, -3)), p2 = add(lerpP(top, bot, 0.62), mul(perp, w2 + 0.4)); o.bib.setAttribute("d", `M${P(p0)} Q${P(p1)} ${P(p2)} Q${P(add(lerpP(top, bot, 0.4), mul(perp, w1 - 2.4)))} ${P(add(add(n, mul(perp, -0.6)), mul(u, -1.4)))} Z`); }
        else { const pL = add(add(n, mul(perp, -3.8)), mul(u, -0.8)), pR = add(add(n, mul(perp, 3.8)), mul(u, -0.8)), tip = lerpP(top, bot, 0.7); o.bib.setAttribute("d", `M${P(pL)} Q${P(add(lerpP(top, bot, 0.3), mul(perp, -4.6)))} ${P(tip)} Q${P(add(lerpP(top, bot, 0.3), mul(perp, 4.6)))} ${P(pR)} Q${P(add(n, mul(u, -1.6)))} ${P(pL)} Z`); }
        // legs + arms (sleeves); paws = the black hand circles drawn over them
        [0, 1].forEach((i) => { set2(o.legs[i], `M${P(add(J.hip, mul(perp, side ? 0 : (i ? 1 : -1) * 3)))} L${P(J.knee[i])} L${P(lerpP(J.knee[i], J.foot[i], 0.86))}`); set2(o.feet[i], `M${P(lerpP(J.knee[i], J.foot[i], 0.84))} L${P(J.foot[i])} L${P(J.toe[i])}`); });
        const arm = (i) => { const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.7)); return `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.9))}`; };
        set2(o.armB, arm(0)); set2(o.armF, arm(1));
        // the tail: from the back of the hip, out and down, then curling up to a white tip (side: behind the body; back: over it; front: a
        // tuft peeking out at one side). Swing: motion-3 secondary motion (st.sec) or a slow idle sway.
        const sw = st && st.sec ? Math.max(-14, Math.min(14, 0.5 * ((st.sec.s || 0) + (st.sec.b || 0)))) : 2.5 * Math.sin(((st && st.t) || 0) * 2.1);
        if (a.tail === false) { [o.tailB, o.tailF].forEach((T) => { T.body.setAttribute("d", ""); T.tip.setAttribute("d", ""); }); return; }
        const base = side ? add(add(J.hip, mul(perp, -w2 + 1)), mul(u, 2)) : back ? add(J.hip, mul(u, 1)) : add(add(J.hip, mul(perp, w2 - 1)), mul(u, 1));
        const outD = side ? mul(perp, -1) : back ? mul(perp, 0.35) : mul(perp, 1);
        const r = sw * D2R, rot = (v) => [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r)];
        const dn = mul(u, -1), k = side ? 1 : back ? 0.9 : 0.55;
        const P1 = add(base, rot(add(mul(outD, 9 * k), mul(dn, 7 * k)))), P2 = add(base, rot(add(mul(outD, 17 * k), mul(dn, 4 * k)))), P3 = add(base, rot(add(mul(outD, 22 * k), mul(dn, -5 * k))));
        const fat = 4.4 * k + 0.6, nrm2 = (p, q) => { const d = nv(sub(q, p)); return [-d[1], d[0]]; };
        const n1 = nrm2(base, P2), n3 = nrm2(P2, P3);
        const body = `M${P(add(base, mul(n1, 2)))} Q${P(add(P1, mul(n1, fat)))} ${P(add(P2, mul(n3, fat)))} Q${P(add(P3, mul(n3, fat * 0.7)))} ${P(add(P3, mul(nv(sub(P3, P2)), 2.4)))} Q${P(add(P3, mul(n3, -fat * 0.7)))} ${P(add(P2, mul(n3, -fat * 0.9)))} Q${P(add(P1, mul(n1, -fat * 0.8)))} ${P(add(base, mul(n1, -2)))} Z`;
        const tq = lerpP(P2, P3, 0.42), tip = `M${P(add(tq, mul(n3, fat * 0.95)))} Q${P(add(P3, mul(n3, fat * 0.7)))} ${P(add(P3, mul(nv(sub(P3, P2)), 2.4)))} Q${P(add(P3, mul(n3, -fat * 0.7)))} ${P(add(tq, mul(n3, -fat * 0.95)))} Q${P(tq)} ${P(add(tq, mul(n3, fat * 0.95)))} Z`;
        const [on, off] = back ? [o.tailF, o.tailB] : [o.tailB, o.tailF];
        on.body.setAttribute("d", body); on.tip.setAttribute("d", tip); off.body.setAttribute("d", ""); off.tip.setAttribute("d", "");
      },
    };
    // the giant fox head (head units: the stick head = radius 10 at 0,0; the costume head ≈ 1.5 × it, ears up to −30). parts[view] =
    // [[d, fill, strokeW], …] drawn in order.
    const FOXHEAD = {
      side: [
        ["M-14,6 C-16.4,-4 -13.4,-13.6 -6.4,-16.8 L-9.2,-30 L-1.4,-18.2 C3,-18.4 8,-15.4 11,-10.4 C15,-7.4 20,-4.4 22.2,-1.2 C23.2,0.8 22.4,3.8 19.4,5 C14.4,7 9.4,8.2 5.2,9.4 C0.4,12.4 -8.8,12.4 -14,6 Z", "o", 1.3],
        ["M5.2,9.4 C9.4,8.2 14.4,7 19.4,5 L19.6,2.8 C15,3.8 10,3.2 6.2,1.2 C2.2,0 -1.2,3 -2,7 C0,10.2 2.8,10.2 5.2,9.4 Z", "w", 0.8],
        ["M-7.6,-26.6 L-5.4,-18.2 L-2.6,-18.6 Z", "in", 0.6],
        ["M-9.2,-30 L-8.1,-25.4 L-5.6,-25.8 Z", "d", 0.6],
        [ell(21.3, -0.6, 1.7, 1.4), "d", 0.6],
        [ell(7.2, -8.6, 2.5, 3.1), "w", 0.8],
        [ell(8.1, -8.2, 1.2, 1.7), "d", 0],
        ["M4.4,-12.6 Q7.4,-14 10.2,-12.4", "none", 0.9],
        ["M12.6,4.4 Q15.4,5.8 18.2,4.4", "none", 0.75],
      ],
      front: [
        ["M-15,4 C-17,-6 -13,-14 -7,-16 L-11,-30 L-1.6,-17.6 C-0.6,-17.8 0.6,-17.8 1.6,-17.6 L11,-30 L7,-16 C13,-14 17,-6 15,4 L18.4,9.6 L9.4,9.2 C5.4,13 -5.4,13 -9.4,9.2 L-18.4,9.6 Z", "o", 1.3],
        ["M-8.4,4.6 C-6.4,-1 -2.4,-2.4 0,-2.4 C2.4,-2.4 6.4,-1 8.4,4.6 C6.4,10.6 -6.4,10.6 -8.4,4.6 Z", "w", 0.8],
        ["M-9.8,-26.4 L-3.6,-17.6 L-7.4,-16.4 Z M9.8,-26.4 L3.6,-17.6 L7.4,-16.4 Z", "in", 0.6],
        ["M-11,-30 L-9,-25.6 L-7.4,-26.6 Z M11,-30 L9,-25.6 L7.4,-26.6 Z", "d", 0.6],
        [ell(0, 1.2, 2.3, 1.7), "d", 0.6],
        [ell(-5.6, -6.8, 2.4, 3) + " " + ell(5.6, -6.8, 2.4, 3), "w", 0.8],
        [ell(-5.2, -6.4, 1.15, 1.6) + " " + ell(5.2, -6.4, 1.15, 1.6), "d", 0],
        ["M-8.6,-11 Q-5.6,-12.6 -2.8,-11 M2.8,-11 Q5.6,-12.6 8.6,-11", "none", 0.9],
        ["M-3,6.4 Q0,8.6 3,6.4", "none", 0.75],
      ],
      back: [
        ["M-15,4 C-17,-6 -13,-14 -7,-16 L-11,-30 L-1.6,-17.6 C-0.6,-17.8 0.6,-17.8 1.6,-17.6 L11,-30 L7,-16 C13,-14 17,-6 15,4 L18.4,9.6 L9.4,9.2 C5.4,13 -5.4,13 -9.4,9.2 L-18.4,9.6 Z", "o", 1.3],
        ["M-11,-30 L-9,-25.6 L-7.4,-26.6 Z M11,-30 L9,-25.6 L7.4,-26.6 Z", "d", 0.6],
        ["M-6,4 Q0,6.4 6,4", "none", 0.6],
      ],
    };
    const foxCol = (k, o) => (k === "o" ? (o && o.color) || FOX.o : k === "w" ? FOX.w : k === "d" ? FOX.d : k === "in" ? FOX.in : "none");
    const foxDraw = (els, view, o) => { const parts = FOXHEAD[view] || FOXHEAD.side; els.forEach((e, i) => { const p = parts[i]; if (!p) { e.setAttribute("d", ""); return; } e.setAttribute("d", p[0]); e.setAttribute("fill", foxCol(p[1], o)); e.setAttribute("stroke-width", p[2]); e.setAttribute("stroke", p[2] ? INK : "none"); }); };
    const foxEls = (g) => Array.from({ length: 9 }, () => el("path", { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" }, g));
    // HEADWEAR fox_head { color? } — worn (the whole stick head inside it: the dot face is hidden). The main shape is the headwear
    // path; the muzzle, ears, nose, painted eyes come from an init hook (redrawn per view). Taking it off on screen: give the actor
    // the PROP fox_head with worn: true instead (below), then a plain prop step — the cast variant then has no fox_head headwear.
    HEADWEAR.fox_head = { fill: FOX.o, side: FOXHEAD.side[0][0], front: FOXHEAD.front[0][0], back: FOXHEAD.back[0][0] };
    HEADWEAR.fox_head.init = (F, w, i) => {
      const g = el("g", {}); const ref = F.wear[i]; if (ref && ref.nextSibling) F.head.insertBefore(g, ref.nextSibling); else F.head.appendChild(g);
      const els = foxEls(g);
      let last = null;
      let lh = "";
      (F.hooks ||= []).push((view) => { if ((F.lieHat || "") !== lh) { lh = F.lieHat || ""; if (lh) g.setAttribute("transform", lh); else g.removeAttribute("transform"); } if (view === last) return; last = view; foxDraw(els, view, w); els[0].setAttribute("d", ""); }); // [0] = the headwear path itself; a lying head tips the details with the hat (lieHat)
    };
    // PROP fox_head { worn?: true, lying?: true, color? } — the costume head as a thing. Held (default): in both hands in front of the
    // chest, face forward (pose hold_head_big; origin = hand 1, the head above the hands). worn: true = drawn ON the wearer's head
    // (like the headwear, over the face) — step `prop: { type: "fox_head" }` (worn off) = pulled off into the hands; then `prop: null`
    // + a free stage prop fox_head dropping. lying: true = on the floor / the mat, tipped on its side (origin = the floor).
    PROPS.fox_head = (g, o) => {
      o = o || {};
      if (o.lying) { const k = el("g", { transform: "translate(0,-12.4) rotate(-78) scale(0.95)" }, g); el("ellipse", { cx: 0, cy: 0, rx: 16, ry: 1.8, fill: "#000", opacity: 0.2 }, g); foxDraw(foxEls(k), "side", o); return; }
      const hand = el("g", {}, g), hk = el("g", { transform: "translate(3,-5) scale(0.94)" }, hand); const he = foxEls(hk); foxDraw(he, "side", o);
      // the worn form: a layer outside the prop group, after the head (setProp removes it with the prop: the `__front` convention)
      const fig = g.parentNode && g.parentNode.parentNode; let front = null, fe = null, fview = null;
      if (fig) { front = el("g", {}); const head = g.parentNode.nextSibling; fig.insertBefore(front, head && head.nextSibling ? head.nextSibling : null); fe = foxEls(front); g.__front = front; }
      g.__place = (J, st, pr) => {
        const cur = pr || o, i = cur.hand ?? 1, h = J.hand[i];
        if (cur.worn && front) {
          hand.setAttribute("opacity", 0); front.setAttribute("opacity", 1);
          if (J.view !== fview) { fview = J.view; foxDraw(fe, J.view || "side", o); }
          front.setAttribute("transform", `translate(${P(J.head.c)}) rotate(${n2(J.head.ang)})`);
        } else { hand.setAttribute("opacity", 1); if (front) front.setAttribute("opacity", 0); }
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };

    // ---- PROP radar_gun { color? (#1b1c1e), reading? ("94": digits on the small rear screen, readable only when big) } — the handheld
    // speed gun: a pistol-shaped body with a wide lens bell at the front (dark glass + a glint), a pistol grip and trigger, a small
    // screen on top at the back. Aimed like the pistol (gun frame: along the forearm, or the pose's aim): point / pistol poses.
    PROPS.radar_gun = (g, o) => {
      const c = (o && o.color) || "#1b1c1e";
      fpath(g, "M-3.4,-6.6 L6.4,-6.6 L9.2,-8 L9.2,-1 L6.4,-2.4 L-3.4,-2.4 Z", c, 0.85); // body + the lens bell
      fpath(g, "M9.2,-8 L10.2,-7.6 L10.2,-1.4 L9.2,-1 Z", "#2c3a44", 0.6); // the lens face (edge-on)
      line(g, "M9.75,-6.9 L9.75,-5.2", "#9fc4d8", 0.45);
      fpath(g, "M-2.2,-2.4 L1.8,-2.4 L1,4.2 L-2.8,3.6 Z", "#2a2c2f", 0.8); // grip
      line(g, "M1.8,-2.4 C2,-0.2 3.8,0 4.2,-2.2", INK, 0.65);
      fpath(g, "M-3,-8.2 L1.6,-8.2 L1.6,-6.6 L-3,-6.6 Z", "#3a3e44", 0.6); // the rear screen housing
      el("rect", { x: -2.5, y: -7.9, width: 3.6, height: 1, fill: "#9fe0a8", opacity: 0.9 }, g);
      if (o && o.reading != null) { const t = el("text", { x: -0.7, y: -7.05, "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-size": 0.95, "font-weight": 700, fill: "#14301a" }, g); t.textContent = String(o.reading); }
      g.__place = gunPlace(g);
    };

    // ---- PROP hoe { color? (handle #b08a54), blade? (#8e979e) } — a garden hoe ≈ 1.5 m: hand-tool frame (+y = on along the forearm),
    // the steel blade at the far end (50 past the fist) set square to the handle, the butt 30 behind. Two hands with the hoe poses
    // (hoe_raise → hoe_chop: the blade into the soil ahead); carried along the forearm otherwise (upright: true = beside the body).
    const HOE_TIP = 50;
    PROPS.hoe = (g, o) => {
      const hc = (o && o.color) || "#b08a54", bc = (o && o.blade) || "#8e979e";
      pole(g, `M0,-30 L0,${HOE_TIP + 0.6}`, hc, 3, 1.7);
      fpath(g, `M0.8,${HOE_TIP - 1.6} L-7.6,${HOE_TIP - 2.2} L-8.2,${HOE_TIP + 2.4} L0.8,${HOE_TIP + 2} Z`, bc, 0.85); // the blade (toward −x: faces the ground in a chop)
      line(g, `M-7.4,${HOE_TIP + 1.6} L-1,${HOE_TIP + 1.4}`, "#d5dade", 0.45);
      g.__place = batPlace(g, o, HOE_TIP + 2);
    };

    // ---- PROP forklift_keys { color? (fob #f07d1a) } — two keys on a ring with an orange plastic fob. hand: "mouth" = held in the
    // teeth (the fob in the mouth, the keys dangling). BODY lanyard_keys hides its key while the figure holds forklift_keys (they are
    // the same keys: Tess's lanyard recipe `{ type: "lanyard_keys", color: "#2b2b2b", keyColor: "#f07d1a" }`).
    PROPS.forklift_keys = (g, o) => {
      const c = (o && o.color) || "#f07d1a";
      if (o && o.hand === "mouth") { // in the teeth: the fob sticks out of the mouth, the ring and keys dangle from its front end
        fpath(g, "M-0.6,-1 L4.8,-1.2 L5,1.2 L-0.6,1 Z", c, 0.65);
        el("circle", { cx: 5.6, cy: 1.8, r: 1.05, fill: "none", stroke: "#8c9297", "stroke-width": 0.5 }, g);
        fpath(g, "M5.2,2.6 L5.9,2.6 L6,7.4 L5.5,8 L5.1,7.4 Z M6,2.5 L6.7,2.7 L7.8,6.6 L7.4,7.1 L7.2,6.4 L6.8,6.6 Z", "#c9ced2", 0.4);
        return;
      }
      fpath(g, "M-1.3,-1.2 L1.3,-1.2 L1.4,1.5 L-1.4,1.5 Z", c, 0.6); // the fob
      el("circle", { cx: 0, cy: 2.6, r: 1.05, fill: "none", stroke: "#8c9297", "stroke-width": 0.5 }, g);
      fpath(g, "M-0.4,3.4 L0.25,3.4 L0.35,8 L-0.1,8.6 L-0.5,8 Z M0.4,3.3 L1.1,3.5 L2.2,7.4 L1.8,7.9 L1.6,7.2 L1.2,7.4 Z", "#c9ced2", 0.4);
    };
    PROP_UPRIGHT.add("forklift_keys"); PROP_HANG.add("forklift_keys");
    { const lk = BODY.lanyard_keys, d0 = lk.draw; lk.draw = (o2, J, a, st, F) => { d0(o2, J, a, st, F); if (F && ((F.prop && F.prop.type === "forklift_keys") || (F.prop2 && F.prop2.type === "forklift_keys"))) o2.k.setAttribute("opacity", 0); }; }
    // crowbar = the pry bar (same drawing, same fight-matrix entry)
    PROPS.crowbar = (g, o) => PROPS.pry_bar(g, o);

    // ---- POSES (side view, facing +x). Every pose is a full body (legs + arms) so it blends from / to a stand with every limb on.
    // armTo: the FK arm (a, e) that puts hand i at T (rig units from the feet), elbow per side view
    const armTo = (p, i, T, elbow) => {
      const J0 = joints({ ...p, arms: undefined, cqb: undefined, aim: undefined, grip2: undefined }), side = (p.view || "side") === "side", sg = side ? 1 : i === 0 ? -1 : 1;
      const [e, h] = ik(J0.sh, T, L.upper, L.lower, elbow || (side ? "down" : i === 0 ? "left" : "right"));
      const a = Math.atan2(e[0] - J0.sh[0], e[1] - J0.sh[1]) / D2R, f = Math.atan2(h[0] - e[0], h[1] - e[1]) / D2R;
      return { a: sg * a, e: sg * (f - a) };
    };
    const wrap = (d) => { while (d > 180) d -= 360; while (d < -180) d += 360; return +d.toFixed(2); };
    // a two-hand tool pose: hand 1 at T1, the tool at screen angle `ang` (0 forward level, + down; the bat drawn there via cqb.blade),
    // hand 0 ON the tool g2 units along it from hand 1 (− = toward the knob / butt) — aim + grip2. o.tip = a blow (reachTip).
    const toolPose = (base, T1, ang, o = {}) => {
      const a1 = armTo(base, 1, T1, o.elbow || "down"), arm0 = o.arm0 || { a: 20, e: 40 };
      const p = { ...base, arms: [arm0, a1] }, J = joints(p);
      const fa = Math.atan2(J.hand[1][1] - J.elbow[1][1], J.hand[1][0] - J.elbow[1][0]) / D2R;
      const out = { ...p, cqb: { blade: [null, wrap(ang - fa)], hand: 1 } };
      if (!o.one) Object.assign(out, { aim: ang, grip2: [o.g2 ?? -4.2, 0], elbow2: o.elbow2 || "down" });
      if (o.tip) out.reachTip = o.tip;
      return out;
    };
    const B = (base, T1, ang, tip, o) => () => toolPose(base, T1, ang, { ...(o || {}), tip });
    const EZ = [{ a: 6, k: 2 }, { a: -5, k: 1 }];
    const BATP = {
      // the batter's load: hands back by the rear shoulder, bat up and back over it, weight on the back leg, the front foot light
      // ("hold the bat back and let it come") — the guard / wind of every bat swing
      bat_stance: B({ lean: -6, bob: 5, ht: 4, legs: [{ ik: [15, -1.4] }, { ik: [-15, 0] }] }, [-6, -82], -130),
      // the deeper coil just before a swing: hands further back, the bat flatter behind the head
      bat_swing_wind: B({ lean: -10, bob: 6, ht: 2, legs: [{ ik: [17, -1] }, { ik: [-15, 0] }] }, [-10, -80], -160),
      // contact (the bat's end at the head): level at a standing head, up at one a stair above, mid (a crouch / a stair below), low
      // (a kneeling head); the follow-throughs wrap the bat round over the front shoulder, the back foot up on its toe
      bat_swing_level: B({ lean: 14, bob: 6, ht: 4, legs: [{ ik: [24, 0] }, { ik: [-20, -1.5] }] }, [22, -72], -14, BAT_TIP),
      bat_swing_high: B({ lean: 6, bob: 3, ht: -6, legs: [{ ik: [24, 0] }, { ik: [-20, -1.5] }] }, [20, -84], -30, BAT_TIP),
      bat_swing_mid: B({ lean: 18, bob: 10, ht: 6, legs: [{ ik: [26, 0] }, { ik: [-22, -1] }] }, [22, -60], -2, BAT_TIP),
      bat_swing_low: B({ lean: 26, bob: 16, ht: 10, legs: [{ ik: [26, 0] }, { ik: [-22, -1] }] }, [22, -48], 6, BAT_TIP),
      bat_swing_follow: B({ lean: 6, bob: 4, ht: 0, legs: [{ ik: [20, 0] }, { ik: [-9, -2.6], bend: "fwd" }] }, [8, -86], -168),
      bat_swing_low_follow: B({ lean: 22, bob: 12, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-9, -2.4], bend: "fwd" }] }, [12, -70], -170),
      // the chop: raised overhead → down onto a head on the floor (bat_chop) / a padlock or a waist-high thing (bat_chop_mid) / a
      // standing head from above (bat_chop_high)
      bat_chop_wind: B({ lean: -4, bob: 4, ht: -8, legs: [{ ik: [18, 0] }, { ik: [-18, 0] }] }, [2, -98], -110),
      bat_chop: B({ lean: 34, bob: 18, ht: 14, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }] }, [28, -38], 48, BAT_TIP),
      bat_chop_mid: B({ lean: 20, bob: 8, ht: 8, legs: [{ ik: [22, 0] }, { ik: [-20, 0] }] }, [24, -62], 32, BAT_TIP),
      bat_chop_high: B({ lean: 18, bob: 6, ht: 2, legs: [{ ik: [26, 0] }, { ik: [-20, -1] }] }, [20, -92], 10, BAT_TIP),
      // the legs sweep: wound back low behind the hip → a flat swing at knee height (pt "knee", down "legs")
      bat_sweep_wind: B({ lean: 8, bob: 14, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }] }, [-12, -50], 172),
      bat_sweep: B({ lean: 22, bob: 18, ht: 8, legs: [{ ik: [26, 0] }, { ik: [-24, 0] }] }, [24, -36], 14, BAT_TIP),
      // carried on the rear shoulder (one hand)
      bat_shoulder: B({ lean: 2, legs: EZ }, [5, -66], -128, null, { one: true, arm0: { a: 8, e: 8 } }),
    };
    // carried in the LEFT hand angled down-forward while the right hand holds a ball at the chest (prop = baseball in hand 1, prop2 =
    // bat in hand 0 — "bat in your left hand, a ball in your right")
    BATP.bat_carry_l = () => {
      const base = { lean: 3, ht: 2, legs: EZ }, a1 = armTo(base, 1, [9, -66], "down"), a0 = { a: 12, e: 16 };
      const p = { ...base, arms: [a0, a1] }, J = joints(p), fa0 = Math.atan2(J.hand[0][1] - J.elbow[0][1], J.hand[0][0] - J.elbow[0][0]) / D2R;
      return { ...p, cqb: { blade: [wrap(58 - fa0), null], hand: 1 } };
    };
    // ---- the hoe (two hands, hand 0 twelve units up the handle toward the butt): raised over the shoulder → the blade into the soil
    const HOEP = {
      hoe_raise: B({ lean: -6, bob: 4, ht: -4, legs: [{ ik: [16, 0] }, { ik: [-16, 0] }] }, [2, -92], -118, null, { g2: -12 }),
      hoe_chop: B({ lean: 28, bob: 12, ht: 10, legs: [{ ik: [20, 0] }, { ik: [-18, 0] }] }, [24, -46], 60, null, { g2: -12 }),
    };
    // ---- THROWS (hand 1 = the throwing hand; hand 0 = the glove side, pointing at the target then tucked). Agent B's stage step `throw`
    // runs wind → release (t) → follow; THROW_HAND[pose] = the ball centre at that pose (rig units, facing +x).
    const THROWP = {
      // outfielder's crow hop: the skip (airborne), the landing on the rear foot with the arm cocked right back, the full overhand
      // release high in front of the head, the long follow-through (arm down across to the front knee, the back leg off the floor, knee bent, swinging through)
      throw_crowhop_skip: () => ({ lean: -2, bob: -4, ht: 2, legs: [{ a: 30, k: 40 }, { a: -10, k: 60 }], arms: [{ ik: [8, -70] }, { ik: [6, -71] }] }),
      throw_crowhop_wind: () => ({ lean: -14, bob: 6, ht: 2, legs: [{ ik: [18, -1.6] }, { ik: [-12, 0] }], arms: [{ ik: [20, -78] }, { ik: [-24, -82], elbow: "down" }] }),
      throw_crowhop: () => ({ lean: 22, bob: 8, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-22, -2] }], arms: [{ ik: [8, -58], elbow: "back" }, { ik: [22, -92], elbow: "down" }] }),
      throw_crowhop_follow: () => ({ lean: 42, bob: 10, ht: 10, legs: [{ ik: [20, 0] }, { a: -10, k: 70 }], arms: [{ ik: [4, -52], elbow: "back" }, { ik: [24, -30], elbow: "down" }] }),
      // the quick side-arm snap from the hip, no wind-up
      throw_hip_wind: () => ({ lean: 6, bob: 8, ht: 4, legs: [{ ik: [18, 0] }, { ik: [-16, 0] }], arms: [{ ik: [18, -66] }, { ik: [-10, -46], elbow: "down" }] }),
      throw_hip: () => ({ lean: 12, bob: 8, ht: 4, legs: [{ ik: [22, 0] }, { ik: [-18, 0] }], arms: [{ ik: [10, -60], elbow: "back" }, { ik: [26, -56], elbow: "down" }] }),
      throw_hip_follow: () => ({ lean: 16, bob: 8, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-18, -1] }], arms: [{ ik: [6, -58], elbow: "back" }, { ik: [18, -44], elbow: "down" }] }),
      // thrown without turning: cocked across the chest, then whipped straight back (the ball leaves toward −x; the body keeps facing +x)
      throw_turnless_wind: () => ({ lean: 4, bob: 4, ht: 2, legs: [{ ik: [14, 0] }, { ik: [-12, 0] }], arms: [{ a: 10, e: 20 }, { ik: [10, -76], elbow: "down" }] }),
      throw_turnless: () => ({ lean: 0, bob: 4, ht: -4, legs: [{ ik: [14, 0] }, { ik: [-12, 0] }], arms: [{ a: 20, e: 20 }, { ik: [-24, -72], elbow: "down" }] }),
      throw_turnless_follow: () => ({ lean: 2, bob: 4, ht: -2, legs: [{ ik: [14, 0] }, { ik: [-12, 0] }], arms: [{ a: 18, e: 20 }, { ik: [-20, -60], elbow: "down" }] }),
      // over a rail, straight down a stairwell: the glove hand on the rail, the throwing hand up by the ear → driven down past the rail
      throw_down_wind: () => ({ lean: 24, bob: 4, ht: 10, legs: [{ ik: [10, 0] }, { ik: [-12, 0] }], arms: [{ ik: [22, -56] }, { ik: [8, -92], elbow: "down" }] }),
      throw_down: () => ({ lean: 38, bob: 6, ht: 16, legs: [{ ik: [10, 0] }, { ik: [-14, 0] }], arms: [{ ik: [22, -56] }, { ik: [30, -50], elbow: "down" }] }),
      throw_down_follow: () => ({ lean: 40, bob: 6, ht: 18, legs: [{ ik: [10, 0] }, { ik: [-14, 0] }], arms: [{ ik: [22, -56] }, { ik: [28, -42], elbow: "down" }] }),
      // underhand lob (a high arc onto a roof / over a wall): arm back low → swung up forward → high follow-through
      throw_lob_wind: () => ({ lean: 8, bob: 8, ht: 4, legs: [{ ik: [18, 0] }, { ik: [-16, 0] }], arms: [{ ik: [18, -62] }, { ik: [-14, -48], elbow: "back" }] }),
      throw_lob: () => ({ lean: -4, bob: 6, ht: -8, legs: [{ ik: [20, 0] }, { ik: [-16, -1] }], arms: [{ ik: [14, -64] }, { ik: [20, -88], elbow: "down" }] }),
      throw_lob_follow: () => ({ lean: -6, bob: 5, ht: -10, legs: [{ ik: [20, 0] }, { ik: [-16, -1.5] }], arms: [{ ik: [14, -66] }, { ik: [10, -96], elbow: "down" }] }),
    };
    // ---- the feet-first slide (under a gate at full run): drop → skid on the hip (front leg straight, the other bent under, arms
    // up; move it with a `slide: { d, dur }` step = the decelerating skid) → pop up onto the bent leg → run on
    const SLIDEP = {
      slide_drop: () => ({ lean: -24, bob: 18, ht: -6, legs: [{ ik: [28, -4] }, { ik: [6, 0] }], arms: [{ a: 120, e: 10 }, { a: 140, e: 10 }] }),
      slide_feet: () => ({ lean: -44, bob: 40, ht: -10, legs: [{ ik: [40, -1] }, { ik: [18, -1], bend: "up" }], arms: [{ a: 150, e: 0 }, { a: 166, e: 0 }] }),
      slide_pop: () => ({ lean: 22, bob: 22, ht: 4, legs: [{ ik: [16, 0] }, { ik: [-10, -1], bend: "down" }], arms: [{ a: 60, e: 20 }, { a: 40, e: 30 }] }),
    };
    // ---- a big thing held in both hands at the chest (the fox head: origin hand 1), and ripping a costume head off
    const MISCP = {
      hold_head_big: () => ({ lean: -3, ht: 4, legs: EZ, arms: [{ ik: [13, -58], elbow: "down" }, { ik: [15, -60], elbow: "down" }] }),
      head_pull_off: () => ({ lean: -6, ht: -6, legs: [{ a: 8, k: 4 }, { a: -8, k: 2 }], arms: [{ ik: [-2, -100], elbow: "back" }, { ik: [8, -100], elbow: "down" }] }),
    };
    const ADD = { ...BATP, ...HOEP, ...THROWP, ...SLIDEP, ...MISCP };
    for (const k in ADD) { if (POSE[k]) throw new Error("H2 rig: H2-E031 pose name taken: " + k); POSE[k] = ADD[k]; }
    E31.THROW_HAND = {};
    for (const k of Object.keys(THROWP)) { const J = joints(POSE[k]()); E31.THROW_HAND[k] = E31.ballAt(J, 1).map((v) => +v.toFixed(1)); }
    E31.THROW_STYLES = { crowhop: ["throw_crowhop_skip", "throw_crowhop_wind", "throw_crowhop", "throw_crowhop_follow"], hip: ["throw_hip_wind", "throw_hip", "throw_hip_follow"], turnless: ["throw_turnless_wind", "throw_turnless", "throw_turnless_follow"], down: ["throw_down_wind", "throw_down", "throw_down_follow"], lob: ["throw_lob_wind", "throw_lob", "throw_lob_follow"], over: ["throw_wind", "throw_release"] };
    E31.BAT_TIP = BAT_TIP; E31.BAT_HANDLE_TIP = BAT_HANDLE_TIP; E31.HOE_TIP = HOE_TIP;

    // ---- FIGHT MATRIX: the bat family on the two-hand bat poses (high → low → floor; the bat drawn at the pose's own angle and
    // measured there: cqbToolTip reads cqb.blade), motion-8 variety among them, bat_handle = spike (14), crowbar = bar (33)
    if (H2_MATRIX) {
      const M = H2_MATRIX;
      M.WEAPON.bat_handle = { fam: "spike", len: BAT_HANDLE_TIP };
      M.WEAPON.crowbar = { fam: "bar", len: 33 };
      M.BLOWS.bat = [["bat_swing_high", "bat_swing_wind"], ["bat_chop_high", "bat_chop_wind"], ["bat_swing_level", "bat_swing_wind"], ["bat_swing_mid", "bat_swing_wind"], ["bat_swing_low", "bat_swing_wind"], ["bat_chop", "bat_chop_wind", 1]];
      M.VARIANTS.bat = [["bat_swing_level", "bat_swing_wind", "side"], ["bat_chop_high", "bat_chop_wind", "down"], ["bat_swing_high", "bat_stance", "up"], ["bar_backhand", "bar_backhand_wind", "back"], ["bar_jab", "bar_jab_wind", "thrust"], ["bat_swing_mid", "bat_swing_wind", "side"], ["bat_swing_low", "bat_stance", "side"], ["bat_chop_mid", "bat_chop_wind", "down"]];
      for (const pz of ["bat_swing_level", "bat_swing_high", "bat_swing_mid", "bat_swing_low", "bat_chop", "bat_chop_mid", "bat_chop_high", "bat_sweep"]) if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "bat";
    }
  }
  // ===== H2-E031 engine pass A END
  // ===== H2-E031 engine pass 2A (2026-11-10, the weak spots before the render) — additive only. Guides: guide/fights-combat.md
  // "Gun aim in back view (H2-E031 pass 2A)", guide/cast-items.md "Cast items (H2-E031 — pass 2A)", guide/everyday-acting.md
  // "H2-E031 pass 2A". Items: any gun aim pose in BACK view (core hooks H2_BACKAIM in joints() / blendKits()), body belt_cleaver,
  // cycle shake_head (head yaw: core hook H2_A2DRAW in draw()), ball_bag { lying, zipped, unzip }, poses heave_low / heave_up /
  // kneel_reach_low / crouch_reach_low / kneel_reach_knee / carry_heavy, water_crate { stack: 2 }.
  const H2_E031A2 = {};
  {
    const A2 = H2_E031A2;
    const fpath = (g, d, fill, sw, extra) => el("path", { d, fill, stroke: INK, "stroke-width": sw ?? 0.8, "stroke-linejoin": "round", ...(extra || {}) }, g);
    const line = (g, d, c, w, extra) => el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

    // ---- 1. GUN AIM IN BACK VIEW. Any aim pose whose pose object says view: "back" (pose mixer { base: "aim" | "aim_down" | "aim_up"
    // | "aim_kneel" | "hip_fire" | "aim_ground" | "pistol_aim" | "pistol_aim2", view: "back", yaw? }) is drawn from behind: the arms go
    // forward out of sight (the trigger elbow cocked out to the side, the support elbow low), the long gun's butt at the right shoulder
    // and the gun foreshortened into the depth with a yaw (deg, default 24, + = toward the figure's facing side, 18…60 either way), its far end
    // rising a little (the camera above the horizon) or dipping with the pose's aim (+ = down). A pistol: the gun arm straight forward
    // from the right shoulder (pistol_aim2: the other hand cupped under it). The legs stand square to the camera (a kneeling aim pose
    // kneels on the right knee). The gun drawing = the side drawing compressed along its length (H2.gunMuzzle follows, so the flash,
    // smoke, brass and tracer leave the far end). Carried guns (gunHold: stand_back with a rifle) are untouched.
    const BA = { CE: 0.13, DN: 0.9, yaw: 24, ymin: 18, grip: 12, fore: 27, arm1: 26 };
    const baDir = (J, aim, yaw) => {
      const u = J.up, perp = [-u[1], u[0]], ca = Math.cos(aim * D2R), dx = ca * Math.sin(yaw * D2R), dy = -ca * Math.cos(yaw * D2R) * BA.CE + Math.sin(aim * D2R) * BA.DN;
      return add(mul(perp, dx), mul(u, -dy));
    };
    const baInfo = (v, o) => { const f = Math.hypot(v[0], v[1]) || 0.01; return { ...o, v, f, ang: Math.atan2(v[1], v[0]) / D2R }; };
    H2_BACKAIM = {
      joints(J, p) {
        // the aim (deg, + = down): a down-aim dips the far end; an up-aim only lifts it a little (seen from behind, a target high on the
        // screen is FAR away, not up: gunfire's auto-aim at such a point stays near level)
        const a0 = p.gunAim1 ? p.aim1 ?? 0 : p.aim ?? 0, aim = a0 < 0 ? Math.max(-40, a0) * 0.25 : Math.min(45, a0), y0 = clampN(p.yaw ?? BA.yaw, -60, 60), yaw = (y0 < 0 ? -1 : 1) * Math.max(BA.ymin, Math.abs(y0)); // |yaw| ≥ 18: a gun pointing straight away would hide behind the head
        const u = J.up, perp = [-u[1], u[0]], v = baDir(J, aim, yaw);
        const at = (x, y) => add(add(J.sh, mul(perp, x)), mul(u, -y)); // x = screen right (facing side), y = DOWN from the shoulder line
        const dot = (q) => (q[0] - J.sh[0]) * perp[0] + (q[1] - J.sh[1]) * perp[1];
        let kind;
        if (p.gunAim1) { // a pistol: the gun arm straight forward from the right shoulder
          kind = "pistol";
          const R = at(4.6, 0.6);
          J.hand[1] = add(R, mul(v, BA.arm1)); J.elbow[1] = add(R, mul(v, BA.arm1 * 0.5));
          if (p.gunAim1 === 2) { J.hand[0] = add(add(J.hand[1], mul(perp, -1)), mul(u, -1.8)); J.elbow[0] = at(-8.6, 7.2); }
          else { J.elbow[0] = at(-6.8, 13.8); J.hand[0] = at(-7.8, 27.4); }
        } else { // a long gun: butt at the right shoulder pocket, the trigger hand at the grip, the support hand under the handguard
          kind = "long";
          const S = at(5.2, -1.4);
          J.hand[1] = add(S, mul(v, BA.grip)); J.hand[0] = add(add(S, mul(v, BA.fore)), mul(u, -1.3));
          J.elbow[1] = at(Math.max(10.6, dot(J.hand[1]) + 2.6), 2.8); // the trigger elbow cocked out (chicken wing)
          J.elbow[0] = at(-9.2, 6.8); // the support elbow out and a little down (the upper arm reaching forward, foreshortened)
        }
        if ((p.bob || 0) < 12) { // standing: square to the camera, feet a little apart
          for (let i = 0; i < 2; i++) { const out = i ? 1 : -1, a = 10, k = 2, kn = add(J.hip, polar(L.thigh, out * a * D2R)), ft = add(kn, polar(L.shin, out * (a - k) * D2R)); J.knee[i] = kn; J.foot[i] = ft; J.toe[i] = [ft[0] + out * 3, ft[1]]; }
        } else { // kneeling on the right knee (its shin toward the camera), the left foot planted ahead (the knee up)
          const h = J.hip;
          J.knee[1] = [h[0] + 5.2, -2.6]; J.foot[1] = [h[0] + 4.4, -0.3]; J.toe[1] = [h[0] + 5.6, -0.3];
          J.knee[0] = [h[0] - 7.8, h[1] + 8.6]; J.foot[0] = [h[0] - 7.2, -0.3]; J.toe[0] = [h[0] - 10.2, -0.3];
        }
        J.backAim = baInfo(v, { kind, aim, yaw });
      },
      blend(A, B, J, u) {
        if (A.head.yaw || B.head.yaw) { J.head.yaw = lerp(A.head.yaw || 0, B.head.yaw || 0, u); J.head.yawV = lerp(A.head.yawV || 0, B.head.yawV || 0, u); }
        const a = A.backAim, b = B.backAim;
        if (a && b) J.backAim = baInfo(lerpP(a.v, b.v, u), { kind: (u < 0.5 ? a : b).kind, aim: lerp(a.aim, b.aim, u), yaw: lerp(a.yaw, b.yaw, u) });
        else if ((a || b) && J.view === "back") J.backAim = a || b;
      },
    };
    // the guns: in back view placed foreshortened along the back-aim direction (the side drawing compressed along its length)
    const backPlace = (g, J, pr) => {
      const B = J.backAim, sc = (pr && pr.scale) || 1, h = J.hand[(pr && pr.hand) ?? 1];
      // gun x (its length) → the foreshortened depth direction; gun y (its height: sight up, magazine down) stays world-vertical
      g.setAttribute("transform", `matrix(${n2(B.v[0] * sc)},${n2(B.v[1] * sc)},${n2(-J.up[0] * sc)},${n2(-J.up[1] * sc)},${n2(h[0])},${n2(h[1])})`);
      if (g.__hmag) g.__hmag.setAttribute("opacity", 0);
      return true;
    };
    for (const t of ["carbine", "marksman", "shotgun", "pistol", "rifle", "crossbow", "revolver"]) {
      const p0 = PROPS[t]; if (!p0) continue;
      PROPS[t] = (g, o) => { p0(g, o); const pl = g.__place; g.__place = (J, st, pr) => (J && J.backAim ? backPlace(g, J, pr) : pl ? pl(J, st, pr) : false); };
    }
    // the muzzle (+ eject port) of a gun aimed in back view: the side-view point re-projected through the foreshortened placement
    const gm0 = gunMuzzle;
    gunMuzzle = function (J, prop) {
      const m = gm0(J, prop);
      if (!m || !J || !J.backAim) return m;
      const B = J.backAim, i = (prop && typeof prop === "object" && prop.hand) ?? 1, h = J.hand[i], r0 = -m.ang * D2R, dn = [-J.up[0], -J.up[1]];
      const re = (q) => { const d = [q[0] - h[0], q[1] - h[1]], x = d[0] * Math.cos(r0) - d[1] * Math.sin(r0), y = d[0] * Math.sin(r0) + d[1] * Math.cos(r0); return [h[0] + x * B.v[0] + y * dn[0], h[1] + x * B.v[1] + y * dn[1]]; };
      return { p: re(m.p), eject: re(m.eject), ang: B.ang };
    };
    // the CQB pistol aims mark themselves (gunAim1: 1 one hand, 2 both hands; aim1 = their aim) so view: "back" can draw them
    for (const [k, n] of [["pistol_aim", 1], ["pistol_aim2", 2], ["pistol_click", 1]]) { const f0 = POSE[k]; if (f0) POSE[k] = (arg) => ({ ...f0(arg), gunAim1: n, aim1: k === "pistol_click" ? (arg ?? 0) - 9 : arg ?? 0 }); }
    A2.BACK_AIM = BA;

    // ---- 2. BODY belt_cleaver { color? (blade #c3c8cc), handle? (#5a3d25), hip?: "right" (default: the near hip in side view) | "left"
    // (the far hip: behind the body in side view) } — the butcher's cleaver hooked through its hole on the belt, blade DOWN along the
    // thigh, edge forward. Hidden while either hand holds a `cleaver` (prop / prop2): it is in the hand then (the same hand-off idiom
    // as belt_podger: the arm-layer reach `belt_reach` → prop: { type: "cleaver" }).
    const cleaverShape = (g, o) => {
      const bc = (o && o.color) || "#c3c8cc", hc = (o && o.handle) || "#5a3d25";
      fpath(g, "M-1.15,-0.6 L1.15,-0.6 L1.15,7.4 L-1.15,7.4 Z", hc, 0.7);
      fpath(g, "M-1.6,7 L6.2,7 L6.2,19.6 C6.2,20.4 5.6,20.8 4.8,20.8 L-1.6,20.8 Z", bc, 0.9);
      line(g, "M5,8 L5,19.8", "#eef1f3", 0.7);
      el("circle", { cx: 0.9, cy: 9.8, r: 1, fill: "#3a3f44" }, g);
      fpath(g, "M-1.9,-1.9 C-1.9,-3.4 1.9,-3.4 1.9,-1.9 L1.9,0.2 L-1.9,0.2 Z", "#2b2c2f", 0.6); // the belt hook / loop
    };
    BODY.belt_cleaver = {
      make: (F, a, g) => { const k = el("g", {}, g); cleaverShape(k, a); return { k, g, layer: null }; },
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "cleaver") || (F.prop2 && F.prop2.type === "cleaver"));
        if (held) { o.k.setAttribute("opacity", 0); return; }
        o.k.setAttribute("opacity", 1);
        const left = a.hip === "left", side = J.view === "side", back = J.view === "back";
        // layer: over every other body item (an apron, a coat), under the arms layer / prop / head; the far hip in side view = behind
        const want = left && side ? "behind" : "over";
        if (F && o.layer !== want && F.g && F.armTop) { if (want === "behind") F.g.insertBefore(o.g, F.halo || F.body); else F.g.insertBefore(o.g, F.armTop); o.layer = want; }
        const u = J.up, perp = [-u[1], u[0]], sgn = left ? -1 : 1;
        const c = add(add(J.hip, mul(u, 3.2)), mul(perp, side ? (left ? -1.2 : 1.6) : back ? 5.6 * sgn : -5.6 * sgn));
        const d = [perp[0] * (side ? 0.16 : 0.06 * (back ? sgn : -sgn)) - u[0], perp[1] * (side ? 0.16 : 0.06 * (back ? sgn : -sgn)) - u[1]];
        const flip = !side && ((back && left) || (!back && !left)) ? " scale(-1,1)" : ""; // front / back: the edge faces outward
        o.k.setAttribute("transform", `translate(${P(c)}) rotate(${n2(Math.atan2(d[1], d[0]) / D2R - 90)}) scale(0.9)${flip}`);
      },
    };
    // the hand at the belt_cleaver's handle on the near hip (the draw / hang-back arm layer)
    POSE.belt_reach = () => ({ lean: 6, bob: 2, ht: 4, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 18, e: 30 }, { ik: [2.2, -46.5], elbow: "back" }] });

    // ---- 3. CYCLE shake_head { n? (3 shakes), amp? (1; 1.3 = hard), base? (a pose name to shake over: "stand_front" reads best;
    // default a relaxed side stand), lines?: false (no little motion arcs beside the head) } — "no": the head yaws left-right (the face
    // slides across the head, a small tilt with it), eased in and out, still after n shakes; rate ≈ 2.4 (3 = hard). Readable in side
    // and front view; a hard shake (amp ≥ 0.8) adds two short motion arcs either side of the head at the fast middle of each swing.
    const TAU2 = 2 * Math.PI;
    CYCLE.shake_head = (ph, o) => {
      o = o || {};
      const n = o.n ?? 3, amp = clampN(o.amp ?? 1, 0, 1.6), q = Math.max(0, ph);
      const env = q >= n ? 0 : Math.max(0, Math.min(1, q / 0.3, (n - q) / 0.4));
      const s = Math.sin(TAU2 * q), cv = Math.abs(Math.cos(TAU2 * q));
      const base = o.base && POSE[o.base] ? POSE[o.base]() : { lean: 2, ht: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: -6, e: 10 }] };
      return { ...base, ht: (base.ht || 0) + 4 * amp * env * s, hyaw: amp * env * s || 0, hyawV: o.lines === false ? 0 : amp * env * cv };
    };
    H2_A2DRAW = (F, J, st, view) => {
      const y = (J.head && J.head.yaw) || 0, v = (J.head && J.head.yawV) || 0;
      if (!y && !v && !F._yawOn) return;
      F._yawOn = !!(y || v);
      if (y && view !== "back") F.face.setAttribute("transform", `translate(${n2(clampN((view === "front" ? 3.3 : 3.8) * y, -3.8, 3.8))},${n2(-0.3 * Math.abs(y))})`); else F.face.removeAttribute("transform");
      if (!F._yawArc) { F._yawArc = el("path", { fill: "none", stroke: INK, "stroke-width": 1.15, "stroke-linecap": "round", opacity: 0 }, F.g); }
      const show = v > 0.55 && view !== "back" && Math.abs(y) < 0.8;
      if (!show) { F._yawArc.setAttribute("opacity", 0); return; }
      const c = J.head.c, a = (dx, s) => `M${P(add(c, [dx, -4.6]))} Q${P(add(c, [dx + s * 2.4, 0]))} ${P(add(c, [dx, 4.6]))}`;
      F._yawArc.setAttribute("d", `${a(-13.4, -1)} ${a(-16.2, -1)} ${a(13.4, 1)} ${a(16.2, 1)}`);
      F._yawArc.setAttribute("opacity", n2(Math.min(0.85, (v - 0.55) * 2.2)));
    };

    // ---- 4. ball_bag lying + zipped / unzip. PROPS.ball_bag { lying: true, zipped: true } = the bag shut on the floor (a domed top,
    // the zip line along it with its pull at one end, no mouth, no balls); + unzip: { at (s, the free prop's / actor's clock), dur? (0.9) }
    // = the pull runs along the top, the mouth opens behind it, the balls (count, default 7; scuffed) rise into view — ending as the
    // open lying bag. Without zipped the lying bag is the old open one (unchanged).
    const pb0 = PROPS.ball_bag;
    const ZIP = (x) => [x, -9.15 - 0.95 * (1 - (x / 8.8) * (x / 8.8))]; // the zip line along the domed top, x −8.8 … 8.8
    PROPS.ball_bag = (g, o) => {
      if (!(o && o.lying && (o.zipped || o.unzip))) return pb0(g, o);
      const c = o.color || "#1d1e20", n = Math.max(0, Math.min(9, o.count ?? 7));
      el("ellipse", { cx: 0, cy: 0, rx: 13, ry: 1.6, fill: "#000", opacity: 0.2 }, g);
      fpath(g, "M-12,-0.4 C-12.6,-4.4 -11.2,-8.4 -7.6,-9.4 C-2.6,-10.6 2.6,-10.6 7.6,-9.4 C11.2,-8.4 12.6,-4.4 12,-0.4 Z", c, 1.1);
      line(g, "M-10.4,-2.6 L10.4,-2.6", "#4a4d52", 0.6, { opacity: 0.8 });
      line(g, "M-5.6,-9.9 C-5,-12.6 -1.6,-12.6 -1,-10.2 M1,-10.2 C1.6,-12.6 5,-12.6 5.6,-9.9", "#2b2c2f", 1.2); // the two handles
      const zipD = (x0, x1) => { let d = ""; for (let k = 0; k <= 8; k++) { const q = ZIP(lerp(x0, x1, k / 8)); d += (k ? " L" : "M") + P(q); } return d; };
      const zipL = line(g, zipD(-8.8, 8.8), "#4f5359", 0.75);
      const teeth = line(g, "", "#6b7077", 0.45, { "stroke-dasharray": "0.5 0.7" });
      const mouth = fpath(g, "", "#0b0b0c", 0.7);
      const ballsG = el("g", {}, g);
      const spots = [[-5.6, -8.4], [-2, -8.8], [1.6, -8.7], [5.2, -8.3], [-3.8, -10.4], [-0.2, -10.8], [3.4, -10.3], [-1.9, -12.2], [1.7, -12.1]];
      const balls = spots.slice(0, n).map(([x, y], i) => { const b = el("g", { opacity: 0 }, ballsG); H2_E031A.ballArt(b, [x, y], 1.75, { scuffed: o.scuffed && i % 2 === 0 }); return { b, x }; });
      const pull = el("g", {}, g); fpath(pull, "M-0.7,-0.2 L0.7,-0.2 L0.9,2.6 L-0.9,2.6 Z", "#8a8f96", 0.5); el("circle", { cx: 0, cy: 0, r: 0.6, fill: "#5a5f66" }, pull);
      const U = o.unzip ? { at: o.unzip.at ?? 0, dur: o.unzip.dur ?? 0.9 } : null;
      const set = (t) => {
        const u = U ? smooth(seg(t, U.at, U.at + U.dur)) : 0, xp = lerp(-8.8, 8.8, u), w = smooth(seg(u, 0.15, 1)); // w: the mouth gapes
        const pp = ZIP(u >= 1 ? 8.8 : xp);
        pull.setAttribute("transform", `translate(${P(u >= 1 ? [9.6, -8.4] : pp)}) rotate(${u >= 1 ? -20 : 8})`);
        zipL.setAttribute("d", u > 0.02 ? zipD(xp, 8.8) : zipD(-8.8, 8.8));
        teeth.setAttribute("d", u > 0.02 ? zipD(xp, 8.8) : zipD(-8.8, 8.8));
        if (u <= 0.02) { mouth.setAttribute("d", ""); balls.forEach((B) => B.b.setAttribute("opacity", 0)); return; }
        // the open run (−8.8 … xp): a slit that gapes into the open mouth (rim bulging up, lip down) as w → 1
        const x1 = xp, up = 3.2 * w + 0.5, dn = 1.2 * w + 0.3, mid = (-8.8 + x1) / 2, a0 = ZIP(-8.8), a1 = ZIP(x1);
        mouth.setAttribute("d", `M${P(a0)} C${P([lerp(-8.8, mid, 0.4), a0[1] - up])} ${P([lerp(x1, mid, 0.4), a1[1] - up])} ${P(a1)} C${P([lerp(x1, mid, 0.4), a1[1] + dn])} ${P([lerp(-8.8, mid, 0.4), a0[1] + dn])} ${P(a0)} Z`);
        balls.forEach((B) => { const vis = B.x < x1 - 1.6 ? smooth(seg(w, 0.25, 0.9)) : 0; B.b.setAttribute("opacity", n2(vis)); B.b.setAttribute("transform", `translate(0,${n2(1.8 * (1 - vis))})`); });
      };
      set(0); g.__tick = set; g.__tickFree = true;
    };

    // ---- 5. low two-hand reach / heave poses (both hands = hand 0 and hand 1; figure units, facing +x)
    const KN = [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    Object.assign(POSE, (() => {
      const NEW = {
        // squat, back straight and tipped forward, arms straight down past the knees, both hands UNDER an edge at shin height ahead (a fallen
        // pallet, a beam): grip ≈ x 26–28, y −10
        heave_low: () => ({ lean: 48, bob: 26, ht: -14, legs: [{ ik: [5, 0] }, { ik: [-5, 0] }], arms: [{ ik: [25.8, -10.2], elbow: "back" }, { ik: [28.2, -10.8], elbow: "back" }] }),
        // the legs drive up, the back straight (leaning back a touch against the weight), the edge lifted to chest height ahead: hands ≈ y −58
        heave_up: () => ({ lean: -5, bob: 4, ht: -6, legs: [{ ik: [11, 0] }, { ik: [-10, 0] }], arms: [{ ik: [16.4, -57.6], elbow: "down" }, { ik: [19.4, -58.6], elbow: "down" }] }),
        // kneeling on one knee, leaning in, both hands down to the floor ahead (a bag, a body, a ball on the ground): hands ≈ x 20–23, y −3
        kneel_reach_low: () => ({ lean: 52, bob: 20, ht: 14, legs: KN, arms: [{ ik: [20, -3], elbow: "down" }, { ik: [23, -3.6], elbow: "down" }] }),
        // kneeling, both hands to a thing standing by the front knee (a bucket, a crate): hands ≈ x 17–19, y −12
        kneel_reach_knee: () => ({ lean: 34, bob: 20, ht: 16, legs: KN, arms: [{ ik: [16.6, -12.4], elbow: "down" }, { ik: [19, -13], elbow: "down" }] }),
        // squatting on both feet, both hands down to the floor ahead: hands ≈ x 19–22, y −2.5
        crouch_reach_low: () => ({ lean: 50, bob: 25, ht: 14, legs: [{ ik: [8, 0] }, { ik: [-6, 0] }], arms: [{ ik: [18.6, -2.6], elbow: "down" }, { ik: [21.6, -3.2], elbow: "down" }] }),
        // a heavy load hugged low in both arms (two stacked water crates, a box of tins): hands under it at belly height, leaning back
        carry_heavy: () => ({ lean: -8, bob: 2, ht: -4, legs: [{ a: 9, k: 6 }, { a: -9, k: 5 }], arms: [{ ik: [13.6, -48.6], elbow: "down" }, { ik: [17.2, -49.4], elbow: "down" }] }),
      };
      for (const k in NEW) if (POSE[k]) throw new Error("H2 rig: H2-E031 pass 2A pose name taken: " + k);
      return NEW;
    })());

    // ---- 7. beanie seen from BEHIND (B2's ask, brief item B2-7): the dome sub-path ran 2.4 units into the cuff band, the overlap
    // filled as a hole → a pale band + a dark line across the back of the head at eye level (read as a visor / a face on the W01
    // beanie dead: zo_city_parka, z_beanie …). At motion ≥ 10 the back-view dome stops at the cuff top. Side / front views and
    // episodes below motion 10 keep the old drawing (rendered episodes stay patch-safe).
    const BEANIE_BACK = "M-10.9,-3.4 C-11.3,-12.2 -5,-14.4 0,-14.4 C5,-14.4 11.3,-12.2 10.9,-3.4 Z M-11.2,0 L11.2,0 L11.2,-3.4 L-11.2,-3.4 Z";
    const M10b = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 10); };
    const sv0 = setView;
    setView = function (F, view) {
      const was = F.view;
      sv0(F, view);
      if (was === view || view !== "back" || !M10b() || !F.wear) return;
      (F.spec.headwear || []).forEach((w, i) => { if (w.type === "beanie" && F.wear[i]) F.wear[i].setAttribute("d", BEANIE_BACK); });
    };

    // ---- 6. water_crate { stack?: 2 (two crates, one on the other: the top crate sits on the lower crate's rim, its bottles hidden), color? }
    const wc0 = PROPS.water_crate;
    PROPS.water_crate = (g, o) => {
      const n = Math.max(1, Math.min(3, Math.round((o && o.stack) || 1)));
      if (n === 1) return wc0(g, o);
      // the stack sits level ON both hands (between them, a little ahead), whatever the forearms do: carry_heavy / carry_front
      const k0 = el("g", { transform: "translate(3,-7.4)" }, g);
      for (let k = 0; k < n; k++) wc0(el("g", { transform: `translate(${n2(k % 2 ? 0.6 : 0)},${n2(-11.2 * k)})` }, k0), o);
      g.__place = (J, st, pr) => {
        const c = lerpP(J.hand[0], J.hand[1], 0.5);
        g.setAttribute("transform", `translate(${P(c)}) rotate(${n2((pr && pr.rot) || 0)}) scale(${n2((pr && pr.scale) || 1)})`);
        return true;
      };
    };
  }
  // ===== H2-E031 engine pass 2A END