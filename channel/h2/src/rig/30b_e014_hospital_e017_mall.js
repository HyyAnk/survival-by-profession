  // ---- H2-E014 (surgeon, hospital, 2026-10-25)
  // Hair: long_straight (women's set v2: long, straight, glossy, a blunt hem just below the shoulders, a side parting; optional
  // white lock: hair { style, color, streak: "#f2f0ea" }), high_top (men's black high-top fade: faded sides, a tall flat-topped
  // block). Generic hair additions: a style's `streak` shapes (drawn only when the cast hair sets `streak`) and `gloss` sheen.
  // Body: chest_radio (a black two-way radio clipped high on the chest), mask_neck (a surgical mask hanging under the chin),
  // plaster (plaster-of-Paris casts: arms / legs / a hand splint; `soft` = wet and sagging). Props: umbrella (closed = a spear /
  // walking stick along the forearm; `open` = over the head), tv_camera (on the shoulder), doctor_bag, capsule (a pneumatic-tube
  // sample capsule with a phone inside), water_drum (by its handle or `back: true`), scope (a flexible endoscope, `len`),
  // salt_sachet, gloves_blue (a pair of blue nitrile gloves; `gloves` has fixed colours). Pose cam_shoulder.
  // Hand index (every view): arms[0] / hand 0 is drawn to screen-LEFT in front and back views, so with face 1 hand 0 is the
  // figure's RIGHT hand in front view and its LEFT hand in back view (face -1 mirrors both); in side view both arms are one
  // line with no near / far — hand 1 is the usual prop hand.
  {
    // a lock of hair: a filled ribbon along the cubic p0→p3 (control c1, c2), half-width w0 → w1, square ends
    const ribbon = (p0, c1, c2, p3, w0, w1, n) => {
      n = n || 14; const L1 = [], R1 = [];
      for (let k = 0; k <= n; k++) {
        const t = k / n, mt = 1 - t;
        const p = [0, 1].map((i) => mt * mt * mt * p0[i] + 3 * mt * mt * t * c1[i] + 3 * mt * t * t * c2[i] + t * t * t * p3[i]);
        const d = [0, 1].map((i) => 3 * mt * mt * (c1[i] - p0[i]) + 6 * mt * t * (c2[i] - c1[i]) + 3 * t * t * (p3[i] - c2[i]));
        const l = Math.hypot(d[0], d[1]) || 1, nn = [-d[1] / l, d[0] / l], w = lerp(w0, w1, t);
        L1.push(add(p, mul(nn, w))); R1.push(sub(p, mul(nn, w)));
      }
      return "M" + L1.map(P).join(" L") + " L" + R1.reverse().map(P).join(" L") + " Z";
    };
    // long, straight, glossy, blunt-cut just below the shoulders (y ≈ 16.6 head units; the shoulders sit ≈ 12.5 under the head
    // centre), side parting on the figure's right (front view x −3, back view x +3, the near side in side view)
    HAIR.long_straight = {
      side: "M-9.2,4 C-11.8,-4 -7.6,-12.8 0.6,-12.6 C7,-12.4 10.6,-8.8 10.1,-2.6 C9.2,-5 7,-6.6 3.6,-6.8 C0.8,-6.9 -1.6,-5.6 -2.8,-3 C-3.6,-1 -3.8,2 -4.2,5.4 C-4.4,7.2 -5,8 -6,8 A10,10 0 0,1 -9.2,4 Z",
      front: "M-9.8,3 C-12.6,-6 -7,-12.8 0,-12.8 C7,-12.8 12.6,-6 9.8,3 C9,-1 7.6,-3.6 5.4,-5 C2.4,-6.8 -2,-6.4 -4.6,-7.6 C-7.2,-6 -8.8,-2.4 -9.8,3 Z",
      back: "M-10,0 C-11,-8 -6,-12.8 0,-12.8 C6,-12.8 11,-8 10,0 A10,10 0 0,1 -10,0 Z",
      under: {
        side: "M-5,-1 C-10.8,-2.6 -12.8,2.6 -12.8,9 L-12.8,15.8 C-12.8,16.4 -12.4,16.7 -11.8,16.7 L-4.6,16.7 C-4,16.7 -3.7,16.3 -3.7,15.6 C-3.8,12 -3.6,8.4 -2.6,6 Z",
        front: "M-8.6,-2.4 C-12.2,0 -12.9,5.6 -12.8,10.4 L-12.7,15.9 C-12.7,16.4 -12.3,16.7 -11.8,16.7 L-7.6,16.7 C-7.1,16.7 -6.8,16.4 -6.8,15.8 C-6.9,10 -7.2,4 -7,-1.2 Z M8.6,-2.4 C12.2,0 12.9,5.6 12.8,10.4 L12.7,15.9 C12.7,16.4 12.3,16.7 11.8,16.7 L7.6,16.7 C7.1,16.7 6.8,16.4 6.8,15.8 C6.9,10 7.2,4 7,-1.2 Z",
        back: "M-10,-2 C-12.4,2.6 -12.8,9 -12.6,15.9 C-12.6,16.4 -12.2,16.7 -11.6,16.7 L11.6,16.7 C12.2,16.7 12.6,16.4 12.6,15.9 C12.8,9 12.4,2.6 10,-2 Z",
      },
      lines: {
        side: "M-2,-11.6 C-5.6,-9.6 -7.8,-5 -8.4,1.4 M3.6,-11.8 C0.6,-10.4 -1.4,-8 -2.2,-4.6",
        front: "M-3,-12.7 L-3.2,-10.6 M-2.2,-10.8 C1.6,-10 5.6,-8.4 8.2,-4.8 M-3.8,-10.4 C-6.6,-8.6 -8.6,-5 -9.4,0.6",
        back: "M3,-12.7 L3,-6 M-4,-11.6 C-7.4,-6 -8.4,-2 -8.4,4 M7.6,-9.6 C8.8,-6 9,-2 8.6,3",
      },
      gloss: {
        side: "M-6.8,-7.4 C-4.8,-10.2 -1.6,-11.4 1.6,-11.2",
        front: "M-8.4,-6.4 C-7,-9.4 -5.2,-11 -3.8,-11.6 M1,-11.4 C3.4,-11 5.6,-9.8 7.2,-8",
        back: "M-7.6,-7.4 C-5.4,-10.6 -2.6,-11.8 0.6,-11.8",
      },
      streak: {
        side: ribbon([1.2, -11.9], [5.6, -11.6], [8.8, -8.8], [9.3, -4.6], 0.55, 0.9),
        front: ribbon([-2.8, -11.9], [2.4, -11.4], [8.6, -8.4], [9.55, 1.2], 0.6, 0.5),
        back: ribbon([3, -12], [5.6, -10.4], [7.5, -4], [7.8, 11.4], 0.6, 1),
        under: {
          side: "",
          front: ribbon([9.6, -2], [10.2, 4], [10.2, 10], [10.15, 15.9], 0.6, 0.9),
          back: ribbon([7.76, 6], [7.86, 9], [8, 12], [8.1, 15.9], 1, 1.05),
        },
      },
    };
    // men's high-top fade: short faded sides hugging the head (the `gloss` hatching lightens them), a tall flat-topped block
    HAIR.high_top = {
      side: "M-10,1.2 C-10.8,-2.6 -10.8,-6 -9.6,-8.6 L-9.4,-15.11 C-9.4,-15.84 -8.6,-16.2 -7.4,-16.2 L6.8,-16.2 C8,-16.2 8.8,-15.84 8.8,-15.11 L8.8,-9.2 C9.6,-8.2 9.5,-6.2 9.1,-4.6 C7,-6 4.4,-6.6 1.6,-6.4 C-0.8,-6.1 -2.4,-4.8 -3,-2.6 L-3.4,0.8 C-5.2,1.9 -8,2.2 -10,1.2 Z",
      front: "M-10.2,-0.6 C-10.7,-4 -10.5,-6.6 -9.6,-8.6 L-9.4,-15.11 C-9.4,-15.84 -8.6,-16.2 -7.4,-16.2 L7.4,-16.2 C8.6,-16.2 9.4,-15.84 9.4,-15.11 L9.6,-8.6 C10.5,-6.6 10.7,-4 10.2,-0.6 L8.5,-3.8 L8,-6.6 L-8,-6.6 L-8.5,-3.8 Z",
      back: "M-9.6,4.6 C-10.8,0 -10.8,-5 -9.6,-8.6 L-9.4,-15.11 C-9.4,-15.84 -8.6,-16.2 -7.4,-16.2 L7.4,-16.2 C8.6,-16.2 9.4,-15.84 9.4,-15.11 L9.6,-8.6 C10.8,-5 10.8,0 9.6,4.6 C8.4,7.4 5,9.3 0,9.5 C-5,9.3 -8.4,7.4 -9.6,4.6 Z",
      lines: {
        side: "M-9.4,-8.96 C-4,-9.44 3,-9.44 8.6,-9.2 M-5.6,-15.84 L-5.6,-10.89 M-1.2,-15.96 L-1.2,-10.77 M3.4,-15.96 L3.4,-10.77",
        front: "M-9.4,-9.08 C-4,-9.57 4,-9.57 9.4,-9.08 M-4.6,-15.84 L-4.6,-10.77 M0,-15.96 L0,-10.65 M4.6,-15.84 L4.6,-10.77",
        back: "M-9.4,-8.96 C-4,-9.44 4,-9.44 9.4,-8.96 M-4.6,-15.84 L-4.6,-10.77 M0,-15.96 L0,-10.65 M4.6,-15.84 L4.6,-10.77",
      },
      gloss: {
        side: "M-8.6,-7.6 L-8.9,-5 M-7.2,-7.4 L-7.5,-4 M-5.8,-7.4 L-6,-3.4 M-4.4,-7.1 L-4.4,-4.2 M-8.6,-15.48 C-4,-15.72 3,-15.72 7.8,-15.48",
        front: "M-9.2,-7.6 L-9.4,-3.4 M-8,-5.6 L-8.2,-2.4 M9.2,-7.6 L9.4,-3.4 M8,-5.6 L8.2,-2.4 M-8.4,-15.48 C-3,-15.72 3,-15.72 8.4,-15.48",
        back: "M-9.2,-7.4 L-9.4,-3 M-7.6,-7.2 L-7.6,-4 M7.6,-7.2 L7.6,-4 M9.2,-7.4 L9.4,-3 M-8.4,-15.48 C-3,-15.72 3,-15.72 8.4,-15.48",
      },
    };

    // ---- plaster casts: a lumpy closed outline round the bone A→B (half-widths w0 → w1), rounded ends; `sag` pulls the middle
    // down the screen (wet plaster), wob = lumpiness. Returns { d, low } (low = the lowest outline point: where a drip hangs)
    const castShape = (A, B, w0, w1, wob, seed, sag, capA, capB) => {
      const v0 = sub(B, A), l = Math.hypot(v0[0], v0[1]) || 1, v = [v0[0] / l, v0[1] / l], nn = [-v[1], v[0]], N = 7, Lp = [], Rp = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N, c = add(lerpP(A, B, t), [0, sag * Math.sin(Math.PI * t)]);
        const w = lerp(w0, w1, t) + (k && k < N ? wob * Math.sin(k * 2.3 + seed) : 0), w2 = lerp(w0, w1, t) + (k && k < N ? wob * Math.sin(k * 1.7 + seed * 1.3 + 1) : 0);
        Lp.push(add(c, mul(nn, w))); Rp.push(sub(c, mul(nn, w2)));
      }
      const smooth2 = (pts) => { let d = ""; for (let i = 1; i < pts.length - 1; i++) d += ` Q${P(pts[i])} ${P(lerpP(pts[i], pts[i + 1], 0.5))}`; return d + ` L${P(pts[pts.length - 1])}`; };
      const tipB = add(add(B, mul(v, capB)), [0, sag * 0]), tipA = sub(A, mul(v, capA));
      const R = Rp.slice().reverse();
      const d = `M${P(Lp[0])}` + smooth2(Lp) + ` Q${P(add(tipB, mul(nn, w1 * 0.9)))} ${P(tipB)} Q${P(sub(tipB, mul(nn, w1 * 0.9)))} ${P(R[0])}` + smooth2(R) + ` Q${P(sub(tipA, mul(nn, w0 * 0.9)))} ${P(tipA)} Q${P(add(tipA, mul(nn, w0 * 0.9)))} ${P(Lp[0])} Z`;
      const all = Lp.concat(Rp).slice(), low = all.reduce((m, q) => (q[1] > m[1] ? q : m), all[0]);
      const wrap = (t, dt) => { const a = add(lerpP(A, B, t), [0, sag * Math.sin(Math.PI * t)]), b = add(lerpP(A, B, t + dt), [0, sag * Math.sin(Math.PI * (t + dt))]), w = lerp(w0, w1, t) * 0.92; return `M${P(add(a, mul(nn, w)))} Q${P(add(lerpP(a, b, 0.5), mul(v, 0.3)))} ${P(sub(b, mul(nn, w)))}`; };
      return { d, low, wrap };
    };
    Object.assign(BODY, {
      // a black two-way radio clipped high on the left chest, a stubby antenna up past the shoulder, a grey grille; hidden in back view
      chest_radio: {
        make: (F, a, g) => ({ ant: el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round" }, g), knob: el("circle", { r: 0.75, fill: INK }, g), box: el("path", { fill: a.color || "#1d1f22", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), gr: el("path", { fill: "none", stroke: "#8a9096", "stroke-width": 0.5, "stroke-linecap": "round" }, g), clip: el("path", { fill: "none", stroke: "#3a3f44", "stroke-width": 0.8, "stroke-linecap": "round" }, g) }),
        draw: (o, J) => {
          if (J.view === "back") { ["ant", "box", "gr", "clip"].forEach((k) => o[k].setAttribute("d", "")); o.knob.setAttribute("opacity", 0); return; }
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          const c = add(add(J.sh, mul(u, -6.4)), mul(perp, side ? 2.4 : 3.8));
          o.box.setAttribute("d", quadAt(u, perp, c, 1.75, 2.9));
          const a0 = add(add(c, mul(u, 2.9)), mul(perp, 0.85)), a1 = add(a0, mul(u, 7.6));
          o.ant.setAttribute("d", `M${P(a0)} L${P(a1)}`); o.knob.setAttribute("opacity", 1); o.knob.setAttribute("cx", n2(a1[0])); o.knob.setAttribute("cy", n2(a1[1]));
          const gl = (k) => `M${P(add(add(c, mul(u, k)), mul(perp, -1)))} L${P(add(add(c, mul(u, k)), mul(perp, 1)))}`;
          o.gr.setAttribute("d", `${gl(1.4)} ${gl(0.6)} ${gl(-0.2)}`);
          o.clip.setAttribute("d", `M${P(add(add(c, mul(u, 2.6)), mul(perp, -1)))} L${P(add(add(c, mul(u, 3.5)), mul(perp, -1)))}`);
        },
        over: true,
      },
      // a white surgical mask hanging round the neck under the chin: a pleated panel (2 thin pleat lines), ear loops up to the
      // sides of the head; hidden in back view. a = { type: "mask_neck", color? }
      mask_neck: {
        make: (F, a, g) => ({ loops: el("path", { fill: "none", stroke: "#c9d2d6", "stroke-width": 0.55, "stroke-linecap": "round" }, g), m: el("path", { fill: a.color || "#eef3f4", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), pl: el("path", { fill: "none", stroke: "#a9b6ba", "stroke-width": 0.45, "stroke-linecap": "round" }, g) }),
        draw: (o, J) => {
          if (J.view === "back") { ["loops", "m", "pl"].forEach((k) => o[k].setAttribute("d", "")); return; }
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          const c = add(add(J.neck, mul(u, -2.5)), mul(perp, side ? 2.4 : 0)), hw = side ? 2.7 : 4.5, hh = 2.5;
          const q = (x, y) => add(add(c, mul(perp, x)), mul(u, y));
          o.m.setAttribute("d", `M${P(q(-hw, hh))} Q${P(q(0, hh + 0.5))} ${P(q(hw, hh))} L${P(q(hw * 0.9, -hh))} Q${P(q(0, -hh - 0.9))} ${P(q(-hw * 0.9, -hh))} Z`);
          o.pl.setAttribute("d", `M${P(q(-hw * 0.92, 0.7))} Q${P(q(0, 1))} ${P(q(hw * 0.92, 0.7))} M${P(q(-hw * 0.9, -0.7))} Q${P(q(0, -0.5))} ${P(q(hw * 0.9, -0.7))}`);
          const hc = J.head.c;
          o.loops.setAttribute("d", side
            ? `M${P(q(-hw, hh * 0.6))} Q${P(add(J.neck, mul(perp, -6)))} ${P(add(hc, [-3, 6]))}`
            : `M${P(q(-hw, hh * 0.6))} Q${P(add(J.neck, mul(perp, -9.6)))} ${P(add(hc, mul(perp, -9.4)))} M${P(q(hw, hh * 0.6))} Q${P(add(J.neck, mul(perp, 9.6)))} ${P(add(hc, mul(perp, 9.4)))}`);
        },
        over: true,
      },
      // plaster-of-Paris casts, OVER the stick lines: a = { type: "plaster", arms: [0, 1] (forearm: just below the elbow → the
      // knuckles), legs: [0, 1] (shin: knee → ankle), hand: 0|1 (a hand-and-wrist splint, a white mitt, fingers straight),
      // soft: true (wet, sagging, greyer #d9d6cc, a drip), color (default #f4f2ea) }
      plaster: {
        make: (F, a, g) => {
          const col = a.color || (a.soft ? "#d9d6cc" : "#f4f2ea"), wl = a.soft ? "#b5b1a6" : "#cfcabd";
          const part = () => ({ b: el("path", { fill: col, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), w: el("path", { fill: "none", stroke: wl, "stroke-width": 0.5, "stroke-linecap": "round" }, g), drip: a.soft ? el("path", { fill: col, stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g) : null });
          return { arms: (a.arms || []).map((i) => ({ i, ...part() })), legs: (a.legs || []).map((i) => ({ i, ...part() })), hand: a.hand != null ? { i: a.hand, ...part() } : null };
        },
        draw: (o, J, a) => {
          const soft = !!a.soft, wob = soft ? 0.32 : 0.16, sag = soft ? 0.9 : 0;
          const put = (p, S, k) => {
            p.b.setAttribute("d", S.d);
            p.w.setAttribute("d", k === 2 ? S.wrap(0.5, 0.12) : `${S.wrap(0.3, 0.1)} ${S.wrap(0.66, 0.1)}`);
            if (p.drip) { const [x, y] = S.low; p.drip.setAttribute("d", `M${n2(x - 0.55)},${n2(y - 0.3)} C${n2(x - 0.55)},${n2(y + 1.4)} ${n2(x - 0.9)},${n2(y + 2.2)} ${n2(x)},${n2(y + 2.8)} C${n2(x + 0.9)},${n2(y + 2.2)} ${n2(x + 0.55)},${n2(y + 1.4)} ${n2(x + 0.55)},${n2(y - 0.3)} Z`); }
          };
          o.arms.forEach((p) => { const e = J.elbow[p.i], h = J.hand[p.i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1; put(p, castShape(lerpP(e, h, 0.14), add(h, mul(v, 1.3 / l)), 2.45, 2.15, wob, 3 + p.i, sag, 0.8, 1.4), 1); });
          o.legs.forEach((p) => put(p, castShape(lerpP(J.knee[p.i], J.foot[p.i], 0.07), lerpP(J.knee[p.i], J.foot[p.i], 0.97), 2.9, 2.45, wob, 7 + p.i, sag, 0.9, 0.9), 1));
          if (o.hand) { const p = o.hand, e = J.elbow[p.i], h = J.hand[p.i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1; put(p, castShape(lerpP(e, h, 0.7), add(h, mul(v, 4.2 / l)), 1.95, 2.25, wob * 0.7, 11 + p.i, sag * 0.5, 0.6, 1.8), 2); }
        },
        over: true,
      },
    });

    // ---- props
    ["doctor_bag", "capsule", "water_drum", "salt_sachet", "gloves_blue", "teapot", "jug"].forEach((k) => PROP_UPRIGHT.add(k));
    // `place(g, o, fn)`: a prop that positions itself (g.__place) — fn(J, cur) returns the transform; cur = the live prop object
    const place = (g, o, fn) => { g.__place = (J, st) => { const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {}; const t = fn(J, cur); if (t == null) return false; g.setAttribute("transform", t); return true; }; };
    // umbrella (≈ 1 m, `color` default magenta #c8237a). Closed (default): along the forearm — the hook handle behind the fist,
    // the furled canopy and the steel spike beyond it (arm hanging = a walking stick, its tip on the floor; arm forward = a spear,
    // tip forward). open: true = screen-up over the head from the raised hand: shaft, 8-rib dome, scalloped hem.
    PROPS.umbrella = (g, o) => {
      const c = (o && o.color) || "#c8237a", dk = shadeC(c, 0.7);
      if (!(o && o.open)) {
        pole(g, "M0,3 L0,-1.4 C0,-6 -5.6,-6.2 -5.8,-2.2", "#2e2420", 2.8, 1.5);
        pole(g, "M0,2 L0,40", "#2b2b2b", 1.7, 0.8);
        el("path", { d: "M-0.9,6.4 C-2.8,11 -3.3,17 -2.9,24 C-2.5,30 -1.4,34.6 -0.5,38.4 L0.5,38.4 C1.4,34.6 2.5,30 2.9,24 C3.3,17 2.8,11 0.9,6.4 Z", fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
        el("path", { d: "M-1.2,9 C-1.2,17 -0.6,28 0,36.6 M1.6,10.4 C1.8,16 1.6,24 0.9,30", fill: "none", stroke: dk, "stroke-width": 0.55, "stroke-linecap": "round" }, g);
        el("path", { d: "M-3,20.6 L3,20.6 L3,22.6 L-3,22.6 Z", fill: dk, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
        el("path", { d: "M-0.55,38.2 L0.55,38.2 L0.2,44.6 L-0.2,44.6 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
        return;
      }
      pole(g, "M0,6 L0,-38", "#2b2b2b", 1.7, 0.8);
      pole(g, "M0,2 L0,6.4 C0,10.4 -4.8,10.6 -5,7", "#2e2420", 2.8, 1.5);
      const hem = [[27, -20], [19.1, -18.1], [0, -17.3], [-19.1, -18.1], [-27, -20]];
      let d = "M-27,-20 C-25.4,-31 -13.4,-37.4 0,-37.4 C13.4,-37.4 25.4,-31 27,-20";
      for (let k = 1; k < hem.length; k++) { const a0 = hem[k - 1], a1 = hem[k], m = lerpP(a0, a1, 0.5); d += ` Q${n2(m[0])},${n2(m[1] - 3.4)} ${P(a1)}`; }
      el("path", { d: d + " Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M0,-37.4 Q11.6,-34 19.1,-18.1 M0,-37.4 L0,-17.3 M0,-37.4 Q-11.6,-34 -19.1,-18.1 M0,-37.4 Q20,-33 27,-20 M0,-37.4 Q-20,-33 -27,-20", fill: "none", stroke: dk, "stroke-width": 0.7, "stroke-linecap": "round" }, g);
      el("path", { d: "M-15,-31.4 C-10,-34.6 -4,-35.8 1,-35.8", fill: "none", stroke: "#ffffff", "stroke-width": 1, opacity: 0.28, "stroke-linecap": "round" }, g);
      for (const p of hem) el("circle", { cx: p[0], cy: p[1], r: 0.6, fill: "#2b2b2b" }, g);
      pole(g, "M0,-37.4 L0,-41.4", "#c9cfd4", 1.6, 0.8);
      place(g, o, (J, cur) => `translate(${P(J.hand[cur.hand ?? 1])}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`);
    };
    // a shoulder-mounted broadcast camera (plain dark grey, no text): it sits on the figure's RIGHT shoulder whatever the hand —
    // side view: the body along the shoulder behind the head, lens forward past the face; front view: lens to camera at screen-
    // left of the head; back view: the rear (battery) at screen-right. Put the hand on the lens with pose cam_shoulder.
    PROPS.tv_camera = (g, o) => {
      const body = "#4a4f55", dark = "#2e3236";
      const sideG = el("g", {}, g), frontG = el("g", {}, g), backG = el("g", {}, g);
      // side (origin = the shoulder, +x forward)
      el("path", { d: "M-20,-1.6 L-12,-1.6 L-12,0.4 L-20,0.4 Z", fill: dark, stroke: INK, "stroke-width": 0.7 }, sideG);
      pole(sideG, "M-15.6,-13.4 L-15.6,-17.4 L-2,-17.4 L-2,-13.4", dark, 2.4, 1.2);
      el("rect", { x: -21, y: -13.8, width: 31.6, height: 12.6, rx: 2.2, fill: body, stroke: INK, "stroke-width": 1 }, sideG);
      el("rect", { x: -24.4, y: -12.4, width: 3.8, height: 9.8, rx: 1, fill: dark, stroke: INK, "stroke-width": 0.8 }, sideG);
      el("path", { d: "M10.4,-11.4 L19.6,-11.4 L19.6,-3.6 L10.4,-3.6 Z", fill: dark, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, sideG);
      el("path", { d: "M19.6,-12.6 L23.6,-13.8 L23.6,-1.2 L19.6,-2.4 Z", fill: "#1c1e21", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, sideG);
      el("path", { d: "M12.4,-11.4 L12.4,-3.6 M15.2,-11.4 L15.2,-3.6", stroke: "#6a7078", "stroke-width": 0.6 }, sideG);
      el("path", { d: "M-19,-11.6 L8,-11.6", stroke: "#6a7078", "stroke-width": 0.6, "stroke-linecap": "round" }, sideG);
      // front (the lens towards us, at screen-left of the head)
      pole(frontG, "M-18,-13.4 L-18,-17.2 L-10,-17.2 L-10,-13.4", dark, 2.4, 1.2);
      el("rect", { x: -20, y: -13.8, width: 12.4, height: 12.4, rx: 2, fill: body, stroke: INK, "stroke-width": 1 }, frontG);
      el("circle", { cx: -13.8, cy: -7.6, r: 5.2, fill: "#1c1e21", stroke: INK, "stroke-width": 0.9 }, frontG);
      el("circle", { cx: -13.8, cy: -7.6, r: 3.4, fill: "#3d5a6e", stroke: INK, "stroke-width": 0.6 }, frontG);
      el("path", { d: "M-15.6,-9.4 Q-14.6,-10.4 -13.2,-10.4", fill: "none", stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.8, "stroke-linecap": "round" }, frontG);
      // back (the battery end, at screen-right)
      pole(backG, "M10,-13.4 L10,-17.2 L18,-17.2 L18,-13.4", dark, 2.4, 1.2);
      el("rect", { x: 7.6, y: -13.8, width: 12.4, height: 12.4, rx: 2, fill: body, stroke: INK, "stroke-width": 1 }, backG);
      el("rect", { x: 9.6, y: -12, width: 8.4, height: 8.8, rx: 1, fill: dark, stroke: INK, "stroke-width": 0.7 }, backG);
      place(g, o, (J, cur) => {
        sideG.setAttribute("opacity", J.view === "side" ? 1 : 0); frontG.setAttribute("opacity", J.view === "front" ? 1 : 0); backG.setAttribute("opacity", J.view === "back" ? 1 : 0);
        const ang = Math.atan2(J.up[0], -J.up[1]) / D2R;
        return `translate(${P(J.sh)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)})`;
      });
    };
    // a brown leather Gladstone doctor's bag (`color` #7a4a2a) hanging by its handle from the hand, brass clasp
    PROPS.doctor_bag = (g, o) => {
      const c = (o && o.color) || "#7a4a2a";
      pole(g, "M-3,4.2 L-3,1.4 C-3,-1.2 3,-1.2 3,1.4 L3,4.2", shadeC(c, 0.6), 2.2, 1.1);
      el("path", { d: "M-7.4,4 L7.4,4 C8.8,4 9.2,5 9.4,6.4 L10,14.6 C10.1,16 9.2,16.8 7.8,16.8 L-7.8,16.8 C-9.2,16.8 -10.1,16 -10,14.6 L-9.4,6.4 C-9.2,5 -8.8,4 -7.4,4 Z", fill: c, stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-9.2,6.6 L9.2,6.6", stroke: shadeC(c, 0.7), "stroke-width": 0.8 }, g);
      el("path", { d: "M-9.8,14.4 L9.8,14.4", stroke: shadeC(c, 0.75), "stroke-width": 0.6 }, g);
      el("path", { d: "M-7.6,8.4 L-7.9,13", stroke: shadeC(c, 1.35), "stroke-width": 0.8, "stroke-linecap": "round", opacity: 0.7 }, g);
      el("path", { d: "M-1.3,4.6 L1.3,4.6 L1.3,7.6 L-1.3,7.6 Z", fill: "#c9a24a", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g);
    };
    // a clear pneumatic-tube sample capsule held up by its lower cap: blue end caps, a phone inside
    PROPS.capsule = (g, o) => {
      const cap = (o && o.color) || "#2f6fd0";
      el("rect", { x: -2.5, y: -11.2, width: 5, height: 9.6, fill: "#e6f4f9", "fill-opacity": 0.55, stroke: INK, "stroke-width": 0.7 }, g);
      el("rect", { x: -1.55, y: -10.2, width: 3.1, height: 7.4, rx: 0.5, fill: "#1d2226", stroke: INK, "stroke-width": 0.4 }, g);
      el("rect", { x: -1.05, y: -9.6, width: 2.1, height: 6, rx: 0.3, fill: "#9fe3c9" }, g);
      el("path", { d: "M-1.95,-10.4 L-1.95,-2.6", stroke: "#ffffff", "stroke-width": 0.6, opacity: 0.85, "stroke-linecap": "round" }, g);
      el("rect", { x: -2.9, y: -1.8, width: 5.8, height: 3.4, rx: 0.8, fill: cap, stroke: INK, "stroke-width": 0.7 }, g);
      el("rect", { x: -2.9, y: -14, width: 5.8, height: 3, rx: 0.8, fill: cap, stroke: INK, "stroke-width": 0.7 }, g);
    };
    // a blue 25 L plastic water drum (`color` #2f6fd0) with a screw cap: carried by its top handle, or `back: true` = strapped
    // on the back (side view behind the back, back view over the back, front view only the straps; the hands stay free)
    PROPS.water_drum = (g, o) => {
      const c = (o && o.color) || "#2f6fd0", dk = shadeC(c, 0.72), lt = shadeC(c, 1.35);
      const drum = (gg, x0, y0) => {
        el("path", { d: `M${x0 - 3},${y0 + 0.2} L${x0 - 3},${y0 - 2.6} C${x0 - 3},${y0 - 4.2} ${x0 + 5},${y0 - 4.2} ${x0 + 5},${y0 - 2.6} L${x0 + 5},${y0 + 0.2}`, fill: "none", stroke: INK, "stroke-width": 2.8, "stroke-linecap": "round" }, gg);
        el("path", { d: `M${x0 - 3},${y0 + 0.2} L${x0 - 3},${y0 - 2.6} C${x0 - 3},${y0 - 4.2} ${x0 + 5},${y0 - 4.2} ${x0 + 5},${y0 - 2.6} L${x0 + 5},${y0 + 0.2}`, fill: "none", stroke: c, "stroke-width": 1.4, "stroke-linecap": "round" }, gg);
        el("rect", { x: x0 - 9.6, y: y0 - 2.4, width: 3.2, height: 2.6, rx: 0.5, fill: dk, stroke: INK, "stroke-width": 0.6 }, gg);
        el("rect", { x: x0 - 8.6, y: y0, width: 17.2, height: 24, rx: 2.6, fill: c, stroke: INK, "stroke-width": 1 }, gg);
        el("path", { d: `M${x0 - 8.6},${y0 + 8} L${x0 + 8.6},${y0 + 8} M${x0 - 8.6},${y0 + 17} L${x0 + 8.6},${y0 + 17}`, stroke: dk, "stroke-width": 0.7 }, gg);
        el("path", { d: `M${x0 - 6.4},${y0 + 2.6} L${x0 - 6.4},${y0 + 21.4}`, stroke: lt, "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0.8 }, gg);
      };
      if (!(o && o.back)) { drum(g, -1, 3.6); return; }
      const sideG = el("g", {}, g), backG = el("g", {}, g), frontG = el("g", {}, g);
      // drawn in the torso frame: origin = the shoulder point, y down the spine, x forward
      el("path", { d: "M1.6,-0.4 C-2,-1.6 -6,0 -8,4 M1.6,-0.4 C1,6 -2,12 -6,16", fill: "none", stroke: "#2b2f33", "stroke-width": 1.3, "stroke-linecap": "round" }, sideG);
      drum(sideG, -12.6, 4);
      el("path", { d: "M-4,0 L-4.4,10 M4,0 L4.4,10", fill: "none", stroke: "#2b2f33", "stroke-width": 1.4, "stroke-linecap": "round" }, frontG);
      drum(backG, 0, 4);
      el("path", { d: "M-4,0 L-4.4,4.6 M4,0 L4.4,4.6", fill: "none", stroke: "#2b2f33", "stroke-width": 1.4, "stroke-linecap": "round" }, backG);
      place(g, o, (J, cur) => {
        sideG.setAttribute("opacity", J.view === "side" ? 1 : 0); frontG.setAttribute("opacity", J.view === "front" ? 1 : 0); backG.setAttribute("opacity", J.view === "back" ? 1 : 0);
        const ang = Math.atan2(J.up[0], -J.up[1]) / D2R;
        return `translate(${P(J.sh)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)})`;
      });
    };
    // a flexible surgical endoscope along the forearm: black handpiece in the fist (eyepiece + control wheel behind it), a long
    // thin black cable beyond (`len`, default 34) ending in a small silver tip with a tiny light
    PROPS.scope = (g, o) => {
      const len = (o && o.len) || 34;
      const cab = `M0,4.8 C${n2(len * 0.3)},${n2(len * 0.3)} ${n2(len * 0.32)},${n2(len * 0.72)} 0,${n2(len)}`;
      el("path", { d: cab, fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g);
      el("path", { d: cab, fill: "none", stroke: "#4a5056", "stroke-width": 0.35, "stroke-linecap": "round" }, g);
      el("path", { d: `M-0.7,${n2(len - 0.2)} L0.7,${n2(len - 0.2)} L0.7,${n2(len + 2.6)} L-0.7,${n2(len + 2.6)} Z`, fill: "#c9cfd4", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g);
      el("circle", { cx: 0, cy: n2(len + 3.3), r: 1.9, fill: "#fff3a0", opacity: 0.45 }, g);
      el("circle", { cx: 0, cy: n2(len + 3), r: 0.75, fill: "#fffbe0", stroke: "#d9b84a", "stroke-width": 0.3 }, g);
      el("path", { d: "M-1.1,4.8 L1.1,4.8 L1.6,8 L-1.6,8 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.6,-4.6 L1.6,-4.6 L1.9,5 L-1.9,5 Z", fill: "#1c1c1e", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("rect", { x: -1.1, y: -7.2, width: 2.2, height: 2.8, rx: 0.5, fill: "#3a3f44", stroke: INK, "stroke-width": 0.5 }, g);
      el("circle", { cx: 2.6, cy: -2.6, r: 1.4, fill: "#3a3f44", stroke: INK, "stroke-width": 0.5 }, g);
    };
    // a tiny white paper sachet of salt, torn open at the top, held up between the fingers
    PROPS.salt_sachet = (g) => {
      el("path", { d: "M-1.6,-0.6 L1.6,-0.6 L1.6,-6.3 L1.2,-6.9 L0.7,-6.2 L0.1,-7.1 L-0.4,-6.3 L-1,-7 L-1.6,-6.3 Z", fill: "#fbfaf4", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.4,-1.7 L1.4,-1.7", stroke: "#b9b6ac", "stroke-width": 0.45, "stroke-dasharray": "0.5 0.4" }, g);
      for (const [x, y] of [[0.4, -7.9], [-0.5, -8.6], [0.9, -9.2]]) el("circle", { cx: x, cy: y, r: 0.28, fill: "#ffffff", stroke: "#9a978d", "stroke-width": 0.15 }, g);
    };
    // a pair of thin blue nitrile exam gloves hanging from the hand (`color`)
    PROPS.gloves_blue = (g, o) => {
      const c = (o && o.color) || "#3d7fd6";
      for (const [dx, k] of [[-2.6, 0.85], [2.2, 1]]) el("path", { d: `M${dx - 2.2},0 L${dx + 2.2},0 L${dx + 2.4},6 C${dx + 2.8},7.4 ${dx + 2.4},9.6 ${dx + 1.5},9.4 L${dx + 1.3},7.6 L${dx + 0.7},10.2 L${dx},7.8 L${dx - 0.7},10.2 L${dx - 1.3},7.6 L${dx - 2.1},9.2 C${dx - 2.8},8 ${dx - 2.6},6 ${dx - 2.2},0 Z`, fill: shadeC(c, k), stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    };
    // pose cam_shoulder (side view): the near hand up on the lens of a tv_camera, the other hanging
    Object.assign(POSE, {
      cam_shoulder: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { ik: [15.6, -81.4], elbow: "down" }] }),
    });
  }

  // H2-E015 (bodyguard, embassy, 2026-10-26). Face: scar (a short pale line through the eyebrow, Anton). Body: gloves_white
  // (white waiter's gloves on both hands). Props: tablet (a slim white tablet, screen lit, held flat or up), rolling_pin (a
  // long steel rolling pin, swung like a club), doc_folder (a brown leather document folder held at the side).
  FACEWEAR.scar = { side: "M3.2,-6.4 L5.6,-2.4", front: "M2.2,-6.4 L4.6,-2.4", back: "" };
  Object.assign(BODY, {
    gloves_white: {
      make: (F, a, g) => ({ h: [0, 1].map(() => el("circle", { r: a.r || 2.5, fill: a.color || "#f6f4ee", stroke: INK, "stroke-width": 0.9 }, g)) }), // H2-E023 (2026-10-31): `r` (sparring gloves ≈ 3.2)
      draw: (o, J) => { o.h.forEach((c, i) => { const h = J.hand[i]; c.setAttribute("cx", n2(h[0])); c.setAttribute("cy", n2(h[1])); }); },
      over: true,
    },
  });
  PROPS.tablet = (g, o) => {
    el("path", { d: "M-1,-1.2 L12.4,-1.2 L12.4,-19.4 L-1,-19.4 Z", fill: (o && o.color) || "#f4f4f0", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M0.4,-2.8 L11,-2.8 L11,-17.8 L0.4,-17.8 Z", fill: (o && o.off) ? "#2b3036" : "#a6d8ee", class: "h2-screen" }, g);
    if (!(o && o.off)) el("path", { d: "M2,-15.6 L7.4,-15.6 M2,-13.4 L9.4,-13.4 M2,-11.2 L8.2,-11.2 M2,-9 L9,-9", stroke: "#3c6f8a", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
  };
  PROPS.rolling_pin = (g) => {
    pole(g, "M-7,0 L-1,0", "#6b4a2f", 3.2, 1.9);
    el("path", { d: "M-1,-2.4 L30,-2.4 L30,2.4 L-1,2.4 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M1,-1 L28,-1", stroke: "#f2f4f6", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
    pole(g, "M30,0 L36,0", "#6b4a2f", 3.2, 1.9);
  };
  PROPS.doc_folder = (g, o) => {
    const c = (o && o.color) || "#6b3f22";
    el("path", { d: "M-1,0 L12,0 L12,-15 L-1,-15 Z", fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1,-7.5 L3,-7.5", stroke: "#2b1a0e", "stroke-width": 1, "stroke-linecap": "round" }, g);
  };

  // H2-E016 (lawyer): the mayor's gold chain of office (draped over both shoulders, a medallion at mid chest) — body item
  Object.assign(BODY, {
    chain_office: {
      make: (F, a, g) => ({ k: el("path", { fill: "none", stroke: INK, "stroke-width": 2.3, "stroke-linecap": "round" }, g), c: el("path", { fill: "none", stroke: a.color || "#e0b13a", "stroke-width": 1.3, "stroke-linecap": "round" }, g), l: el("path", { fill: "none", stroke: "#9a7420", "stroke-width": 1.3, "stroke-dasharray": "0.7 1", "stroke-linecap": "butt" }, g), d: el("circle", { r: 2.3, fill: a.color || "#e0b13a", stroke: INK, "stroke-width": 0.8 }, g), hi: el("path", { fill: "none", stroke: "#fbe7a6", "stroke-width": 0.5, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const A = (k, d) => add(add(J.sh, mul(perp, k)), mul(u, -d));
        let d, m;
        if (side) { m = A(3.6, 8.6); d = `M${P(A(-1.6, -0.4))} Q${P(A(4.6, 1.6))} ${P(m)}`; }
        else if (back) { d = `M${P(A(-4.8, 0.2))} Q${P(A(0, 2.6))} ${P(A(4.8, 0.2))}`; }
        else { m = A(0, 9.4); d = `M${P(A(-4.6, -0.2))} Q${P(A(-4.2, 9.4))} ${P(m)} Q${P(A(4.2, 9.4))} ${P(A(4.6, -0.2))}`; }
        [o.k, o.c, o.l].forEach((p) => p.setAttribute("d", d));
        if (!m) { o.d.setAttribute("opacity", 0); o.hi.setAttribute("d", ""); return; }
        const c = add(m, mul(u, -1.9));
        o.d.setAttribute("opacity", 1); o.d.setAttribute("cx", n2(c[0])); o.d.setAttribute("cy", n2(c[1]));
        o.hi.setAttribute("d", `M${P(add(c, [-1.2, -0.3]))} Q${P(add(c, [-1.1, -1.5]))} ${P(add(c, [0.2, -1.6]))}`);
      },
    },
  });
  // H2-E016 props: scuffed tan briefcase (hangs below the hand by its handle), wooden gavel, clipboard with a sheet,
  // steel U bike lock, brown leather ledger
  PROPS.briefcase = (g, o) => {
    const c = (o && o.color) || "#b07a45";
    el("path", { d: "M-2.4,1.4 L-2.4,-0.6 C-2.4,-1.8 2.4,-1.8 2.4,-0.6 L2.4,1.4", fill: "none", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M-7.4,1.4 L7.4,1.4 C8.4,1.4 8.8,1.9 8.8,2.8 L8.8,11 C8.8,11.9 8.3,12.3 7.4,12.3 L-7.4,12.3 C-8.3,12.3 -8.8,11.9 -8.8,11 L-8.8,2.8 C-8.8,1.9 -8.4,1.4 -7.4,1.4 Z", fill: o && o.open ? "#5a3d25" : c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-8.6,5 L8.6,5", stroke: "#7d532c", "stroke-width": 0.7 }, g);
    el("path", { d: "M-4.4,4.2 L-4.4,5.8 M4.4,4.2 L4.4,5.8", stroke: "#e0b13a", "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("path", { d: "M-6.4,9.6 L-3.2,10.6 M5,3 L6.8,3.4", stroke: "#d9a874", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
  };
  PROPS.gavel = (g) => {
    el("path", { d: "M-2,0 L10,0", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M-2,0 L10,0", stroke: "#8a5a32", "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("rect", { x: 8.6, y: -3.6, width: 5, height: 7.2, rx: 1.2, fill: "#7a4a26", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M9.6,-3.4 L9.6,3.4 M12.6,-3.4 L12.6,3.4", stroke: "#c48a52", "stroke-width": 0.6 }, g);
  };
  PROPS.clipboard = (g) => {
    el("rect", { x: -1, y: -12, width: 9.6, height: 12.6, rx: 0.6, fill: "#b8895a", stroke: INK, "stroke-width": 0.9 }, g);
    el("rect", { x: 0.2, y: -10.6, width: 7.2, height: 10, fill: "#f6f3ea", stroke: INK, "stroke-width": 0.5 }, g);
    el("rect", { x: 1.8, y: -12.8, width: 4, height: 2.2, rx: 0.5, fill: "#b8bfc5", stroke: INK, "stroke-width": 0.7 }, g);
    el("path", { d: "M1.2,-8.4 L6.4,-8.4 M1.2,-6.6 L5.6,-6.6 M1.2,-4.8 L6.2,-4.8 M1.2,-3 L4.8,-3", stroke: "#4a5560", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
  };
  PROPS.bike_lock = (g) => {
    el("path", { d: "M0,0 L0,-9 C0,-14 9,-14 9,-9 L9,0", fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,0 L0,-9 C0,-14 9,-14 9,-9 L9,0", fill: "none", stroke: "#c9cfd4", "stroke-width": 1.6, "stroke-linecap": "round" }, g);
    el("rect", { x: -2.2, y: -1.2, width: 13.4, height: 3.6, rx: 1.2, fill: "#23272b", stroke: INK, "stroke-width": 0.8 }, g);
  };
  ["briefcase", "clipboard", "bike_lock", "ledger"].forEach((k) => PROP_UPRIGHT.add(k));
  // H2-E016 v04 (2026-11-02): forearm frame (+y on along the forearm) — sledgehammer (≈0.9 m ash handle, steel head at the far
  // end), the civic mace (≈1.2 m silver-gilt staff, crowned head at the far end, a knop at the butt), a meat cleaver, Exhibit
  // Twelve (an iron wagon handbrake lever: round knob behind the fist, a forked eye at the far end, a blank manila exhibit tag);
  // screen-up: a yellow legal pad
  PROPS.sledgehammer = (g) => {
    el("path", { d: "M0,-6 L0,42", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,-6 L0,42", stroke: "#b88a55", "stroke-width": 1.8, "stroke-linecap": "round" }, g);
    el("path", { d: "M-6.2,38.4 L6.2,38.4 L6.6,47.6 L-6.6,47.6 Z", fill: "#5b6167", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-5.4,40 L5.4,40", stroke: "#8e959b", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
  };
  PROPS.mace = (g0) => {
    const g = el("g", { transform: "translate(0,-11) scale(0.86)" }, g0); // v04 check: ≈ 69 units (1.2 m), the fist a quarter up the staff (head clears the ground hanging)
    el("path", { d: "M0,-8 L0,56", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,-8 L0,56", stroke: "#d9b24a", "stroke-width": 2, "stroke-linecap": "round" }, g);
    [8, 22, 36].forEach((y) => el("ellipse", { cx: 0, cy: y, rx: 2.6, ry: 1.3, fill: "#e8c862", stroke: INK, "stroke-width": 0.6 }, g));
    el("circle", { cx: 0, cy: -9, r: 2.4, fill: "#e8c862", stroke: INK, "stroke-width": 0.7 }, g);
    el("path", { d: "M-5,55 C-6,60 -5,63 0,64 C5,63 6,60 5,55 Z", fill: "#e2c25a", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.6,64 L-5,69 L-2.2,66.4 L0,70 L2.2,66.4 L5,69 L4.6,64 Z", fill: "#d9b24a", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 0, cy: 71.2, r: 1.5, fill: "#c9ccd1", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M-3.4,58.6 L3.4,58.6", stroke: "#a8322e", "stroke-width": 1, "stroke-linecap": "round" }, g);
  };
  PROPS.cleaver = (g0, o) => {
    const g = o && o.e32fwd ? el("g", { transform: "scale(-1,1)" }, g0) : g0; // ---- H2-E032 engine pass 2 (2026-11-09): motion 10 = the edge on −x, the side that leads a chop (axe fix)
    el("path", { d: "M-1.2,-3.4 L1.2,-3.4 L1.2,6 L-1.2,6 Z", fill: "#5a3d25", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.6,5.6 L6.4,5.6 L6.4,19.4 C6.4,20.2 5.8,20.6 5,20.6 L-1.6,20.6 Z", fill: "#c3c8cc", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); // v04 check: blade ≈ 26 × 14 cm
    el("path", { d: "M5.2,6.6 L5.2,19.6", stroke: "#eef1f3", "stroke-width": 0.7 }, g);
    el("circle", { cx: 1, cy: 8.6, r: 0.9, fill: "#5a6066" }, g);
  };
  PROPS.brake_lever = (g, o) => {
    el("circle", { cx: 0, cy: -9.4, r: 3, fill: "#4a4f54", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M0,-7 L0,34", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,-7 L0,34", stroke: "#4a4f54", "stroke-width": 2, "stroke-linecap": "round" }, g);
    el("path", { d: "M-2.6,33 L-2.6,38.6 M2.6,33 L2.6,38.6 M-2.6,33 L2.6,33", fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, g);
    el("circle", { cx: 0, cy: 36.6, r: 1, fill: "none", stroke: INK, "stroke-width": 0.8 }, g);
    if (!(o && o.tag === false)) {
      el("path", { d: "M0.6,26 C2.4,27 3.4,28 3.6,29.4", fill: "none", stroke: "#8a6a3a", "stroke-width": 0.5 }, g);
      el("path", { d: "M2.6,29.4 L7.6,28.4 L8.6,33.2 L3.6,34.2 Z", fill: "#e8d9a8", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
    }
  };
  PROPS.legal_pad = (g0) => {
    const g = el("g", { transform: "scale(1.3)" }, g0); // v04 check: a legal pad ≈ 22 × 31 cm
    el("rect", { x: -1, y: -13, width: 9.6, height: 13.6, rx: 0.4, fill: "#f3e27a", stroke: INK, "stroke-width": 0.9 }, g);
    el("rect", { x: -1, y: -13, width: 9.6, height: 2, fill: "#a8322e", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M1,-13 L1,0.6", stroke: "#d9706a", "stroke-width": 0.4 }, g);
    el("path", { d: "M1.4,-9 L7.4,-9 M1.4,-7 L6.6,-7 M1.4,-5 L7.2,-5 M1.4,-3 L5.4,-3 M1.4,-1 L6.8,-1", stroke: "#7a8ea4", "stroke-width": 0.35, "stroke-linecap": "round" }, g);
  };
  PROP_UPRIGHT.add("legal_pad");
  // H2-E016 v04: hanging out of a cab doorway (the shunter's seat "door"): feet on the cab floor, the rear hand on the door's
  // grab rail, the body leaning out and forward along the engine, the head up, looking ahead down the line
  POSE.lean_cab = () => ({ lean: 30, ht: -16, legs: [{ a: 4, k: 2 }, { a: -16, k: 6 }], arms: [{ ik: [-14, -66], elbow: "down" }, { a: 58, e: 26 }] });
  PROPS.ledger = (g) => {
    el("rect", { x: -1, y: -7.4, width: 9.4, height: 8.2, rx: 0.6, fill: "#5e3a1e", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M0.4,-7.4 L0.4,0.8", stroke: "#3a220f", "stroke-width": 1 }, g);
    el("path", { d: "M8.4,-6.6 L8.4,0", stroke: "#efe6d0", "stroke-width": 0.8 }, g);
  };

  // ---------------------------------------------------------------- H2-E017 (streamer, mall, 2026-10-29)
  // Hair: twin_buns (women's set v2 style: one cap with a centre parting + two high round buns on top, one outline; side
  // view = the near bun with the far one peeking behind). Headwear: dino_hood (a onesie hood with three soft spikes along the
  // ridge, `color` = hood + spikes). Face: shades (mirrored sunglasses: two filled lenses hide the eyes, `color` = the mirror).
  // Body: chest_cam (an action camera on a black chest harness: straps from both shoulders to a small black camera at mid
  // chest, lens + red record dot; `off: true` hides the dot), chalk_bag (a small white climbing chalk pouch at the hip).
  // Props: gimbal (a phone clamped landscape on a black handheld gimbal: the hand grips the handle, the screen faces the
  // holder, red record dot; `off: true` = dark screen), paper_moth (a moth folded from a white till receipt, two wings).
  HAIR.twin_buns = {
    side: "M-9.8,2 C-11.6,-5.4 -8.8,-10.6 -5.6,-12 C-7.4,-14.2 -6.6,-17.2 -3.8,-17.4 C-2.4,-17.5 -1.2,-16.8 -0.6,-15.8 C0,-17.4 1.6,-18 3,-17.6 C5.6,-17 6.4,-14.2 5.2,-11.8 C8.8,-10.2 10.8,-7.4 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.4 -4.4,-2.6 C-5,-0.6 -6.4,1.6 -8.2,5.6 A10,10 0 0,1 -9.8,2 Z",
    front: "M-9.4,3.4 C-11.8,-6 -9.6,-11 -7,-12.2 C-9.4,-14.4 -8.4,-18.2 -5.4,-18 C-2.6,-17.8 -1.8,-15 -3,-13 C-1,-13.4 1,-13.4 3,-13 C1.8,-15 2.6,-17.8 5.4,-18 C8.4,-18.2 9.4,-14.4 7,-12.2 C9.6,-11 11.8,-6 9.4,3.4 C8.4,-2.4 6,-6.6 0,-7.2 C-6,-6.6 -8.4,-2.4 -9.4,3.4 Z",
    back: "M-10,0 C-11,-7.6 -9.6,-11 -7,-12.2 C-9.4,-14.4 -8.4,-18.2 -5.4,-18 C-2.6,-17.8 -1.8,-15 -3,-13 C-1,-13.4 1,-13.4 3,-13 C1.8,-15 2.6,-17.8 5.4,-18 C8.4,-18.2 9.4,-14.4 7,-12.2 C9.6,-11 11,-7.6 10,0 A10,10 0 0,1 -10,0 Z",
    lines: {
      side: "M-5.4,-13.4 C-3.8,-12.6 -1.8,-12.8 -0.6,-13.6 M0.8,-13.4 C2.4,-12.4 4,-12.6 5.2,-13 M1,-11.8 C-3,-10.8 -5.6,-8.6 -7.4,-5.4",
      front: "M-7.6,-14.6 C-6.4,-13.8 -4.6,-13.8 -3.4,-14.6 M3.4,-14.6 C4.6,-13.8 6.4,-13.8 7.6,-14.6 M0,-12.8 C-0.4,-10.6 -0.4,-8.8 0,-7.4",
      back: "M-7.6,-14.6 C-6.4,-13.8 -4.6,-13.8 -3.4,-14.6 M3.4,-14.6 C4.6,-13.8 6.4,-13.8 7.6,-14.6 M0,-13 L0,3",
    },
  };
  HEADWEAR.dino_hood = {
    side: HEADWEAR.hood.side + " M-3.6,-14.2 L-1.6,-18.6 L0.6,-14.2 Z M-9.6,-11.2 L-12,-15.2 L-6.6,-13.4 Z M-13.4,-6.6 L-17.4,-7.4 L-14.2,-2.8 Z",
    front: HEADWEAR.hood.front + " M-5.2,-13.6 L-3.4,-17.6 L-1.6,-14.4 Z M-1.8,-14.5 L0,-19.4 L1.8,-14.5 Z M1.6,-14.4 L3.4,-17.6 L5.2,-13.6 Z",
    back: HEADWEAR.hood.back + " M-5.2,-13.6 L-3.4,-17.6 L-1.6,-14.4 Z M-1.8,-14.5 L0,-19.4 L1.8,-14.5 Z M1.6,-14.4 L3.4,-17.6 L5.2,-13.6 Z",
    under: HEADWEAR.hood.under,
  };
  FACEWEAR.shades = {
    side: "M-0.6,-2.4 L4.2,-2.4 L4,0.4 C3.4,2 0.6,2 -0.2,0.6 Z M4.8,-2.4 L9.4,-2.4 L9.2,0.2 C8.8,1.8 6.2,1.8 5.4,0.6 Z M4.2,-2.2 L4.8,-2.2 M-0.6,-2 L-8,-2.4",
    front: "M-6.8,-2.6 L-0.9,-2.6 L-1.2,0.4 C-1.6,2.3 -5.6,2.4 -6.4,0.6 Z M0.9,-2.6 L6.8,-2.6 L6.4,0.6 C5.6,2.4 1.6,2.3 1.2,0.4 Z M-0.9,-2.2 L0.9,-2.2",
    back: "",
    fill: "#a9b8c4",
  };
  Object.assign(BODY, {
    chest_cam: {
      make: (F, a, g) => ({ s: el("path", { fill: "none", stroke: "#18181a", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), cam: el("rect", { width: 4.6, height: 3.8, rx: 0.7, fill: "#26292d", stroke: INK, "stroke-width": 0.8 }, g), lens: el("circle", { r: 1.25, fill: "#3d5a6e", stroke: INK, "stroke-width": 0.6 }, g), rec: el("circle", { r: 0.55, fill: "#ff3b2f" }, g), off: !!a.off }),
      draw: (o, J) => {
        const n = J.neck, side = J.view === "side", back = J.view === "back", p = add(J.sh, [side ? 2.4 : 0, 6.6]);
        if (back) { o.s.setAttribute("d", `M${P(add(n, [-3.8, 0.4]))} L${P(add(J.sh, [-1.4, 7]))} M${P(add(n, [3.8, 0.4]))} L${P(add(J.sh, [1.4, 7]))}`); [o.cam, o.lens, o.rec].forEach((e) => e.setAttribute("opacity", 0)); return; }
        o.s.setAttribute("d", side ? `M${P(add(n, [-1.6, 0.4]))} L${P(p)}` : `M${P(add(n, [-3.8, 0.6]))} L${P(p)} L${P(add(n, [3.8, 0.6]))}`);
        o.cam.setAttribute("opacity", 1); o.cam.setAttribute("x", n2(p[0] - 2.3)); o.cam.setAttribute("y", n2(p[1] - 1.9));
        const lc = add(p, side ? [1.6, 0] : [-0.5, 0.1]);
        o.lens.setAttribute("opacity", 1); o.lens.setAttribute("cx", n2(lc[0])); o.lens.setAttribute("cy", n2(lc[1]));
        o.rec.setAttribute("opacity", o.off ? 0 : 1); o.rec.setAttribute("cx", n2(p[0] + (side ? -1.2 : 1.4))); o.rec.setAttribute("cy", n2(p[1] - 1));
      },
      over: true,
    },
    chalk_bag: {
      make: (F, a, g) => ({ b: el("path", { fill: a.color || "#f4f2ec", stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g), r: el("path", { fill: "none", stroke: "#8a8f96", "stroke-width": 0.7, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const side = J.view === "side", back = J.view === "back", c = add(J.hip, side ? [-3.4, -0.6] : back ? [0, -0.8] : [3.2, -0.6]);
        o.b.setAttribute("d", `M${n2(c[0] - 2)},${n2(c[1] - 2)} L${n2(c[0] + 2)},${n2(c[1] - 2)} L${n2(c[0] + 2.3)},${n2(c[1] + 2.4)} C${n2(c[0] + 2.3)},${n2(c[1] + 3.6)} ${n2(c[0] - 2.3)},${n2(c[1] + 3.6)} ${n2(c[0] - 2.3)},${n2(c[1] + 2.4)} Z`);
        o.r.setAttribute("d", `M${n2(c[0] - 2.1)},${n2(c[1] - 1.1)} L${n2(c[0] + 2.1)},${n2(c[1] - 1.1)}`);
      },
      over: true,
    },
    // a tiny brass moth charm hanging beside a lanyard's cards (Rusk: wear it with lanyard_passes)
    moth_charm: {
      make: (F, a, g) => ({ m: el("path", { fill: a.color || "#d9b24a", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g) }),
      draw: (o, J) => {
        if (J.view === "back") { o.m.setAttribute("d", ""); return; }
        const c = add(J.sh, [J.view === "side" ? 0.6 : -2.4, 12.6]), x = c[0], y = c[1];
        o.m.setAttribute("d", `M${n2(x)},${n2(y)} L${n2(x - 2)},${n2(y - 1.3)} L${n2(x - 1.6)},${n2(y + 0.9)} Z M${n2(x)},${n2(y)} L${n2(x + 2)},${n2(y - 1.3)} L${n2(x + 1.6)},${n2(y + 0.9)} Z`);
      },
      over: true,
    },
  });
  PROPS.gimbal = (g, o) => {
    const off = o && o.off;
    el("rect", { x: -1.3, y: -7.6, width: 2.6, height: 9.4, rx: 1.1, fill: "#26292d", stroke: INK, "stroke-width": 0.85 }, g);
    el("circle", { cx: 0, cy: -5.2, r: 0.55, fill: "#8a8f96" }, g);
    el("rect", { x: -1.7, y: -10.6, width: 3.4, height: 3, rx: 0.9, fill: "#3a3e43", stroke: INK, "stroke-width": 0.8 }, g);
    el("path", { d: "M1.6,-9.2 L4.2,-9.2 L4.2,-12.4", fill: "none", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("path", { d: "M1.6,-9.2 L4.2,-9.2 L4.2,-12.4", fill: "none", stroke: "#3a3e43", "stroke-width": 0.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("rect", { x: -3.4, y: -16.4, width: 9.4, height: 4.6, rx: 0.9, fill: "#1d2226", stroke: INK, "stroke-width": 0.8 }, g);
    el("rect", { x: -2.7, y: -15.8, width: 8, height: 3.4, rx: 0.5, fill: off ? "#1a1d20" : "#cfe9f6", class: "h2-screen" }, g);
    if (!off) { el("rect", { x: -2.7, y: -15.8, width: 2.6, height: 3.4, fill: "#f3c6a8" }, g); el("circle", { cx: 4.4, cy: -15, r: 0.55, fill: "#ff3b2f" }, g); }
    el("rect", { x: 0.2, y: -17.2, width: 2.6, height: 1.2, rx: 0.4, fill: "#3a3e43", stroke: INK, "stroke-width": 0.6 }, g);
  };
  PROPS.paper_moth = (g, o) => {
    const c = (o && o.color) || "#f6f3ea";
    el("path", { d: "M0,0 L-6.4,-4.6 L-5.4,1.6 Z M0,0 L6.4,-4.6 L5.4,1.6 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M0,-1.6 L0,2.6", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("path", { d: "M-4.6,-2 L-1.6,-0.4 M4.6,-2 L1.6,-0.4", stroke: "#9aa0a6", "stroke-width": 0.4, "stroke-linecap": "round" }, g);
  };
  // a heavy laundry iron held by its handle (Moth swings it, Day 39): steel plate + white body + cord stub
  PROPS.iron = (g) => {
    el("path", { d: "M-1.6,0.8 L-1.6,-1.6 C-1.6,-3.4 6.6,-3.4 7.4,-1.6 L7.4,0.8", fill: "none", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
    el("path", { d: "M-4.4,0.8 L9.6,0.8 C10.6,0.8 11.4,2.6 11.6,4.4 L-4.4,4.4 Z", fill: "#e9ecef", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.8,4.4 L12,4.4 L12,5.8 L-4.8,5.8 Z", fill: "#b8bfc5", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.4,2.4 C-6.4,2.4 -7.4,3.6 -8,5", fill: "none", stroke: "#2b2b2b", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
  };
  ["gimbal", "paper_moth", "iron"].forEach((k) => PROP_UPRIGHT.add(k));
  // H2-E017 v03 (streamer, Grand Arcade): body tool_belt (an electrician's belt slung low on the hips: a dark strap with a
  // pouch at each side, a screwdriver handle and pliers sticking up; `color` = the leather). Props: selfie_stick (a phone
  // on a long black extending stick, screen to the holder, red record dot; `off: true` = dark screen), light_sign (a fan's
  // light-up sign: a small board with a glowing pink rim and a heart, no letters; `off: true` = unlit), screwdriver
  // (yellow-handled flat screwdriver, follows the forearm).
  Object.assign(BODY, {
    tool_belt: {
      make: (F, a, g) => ({ s: el("path", { fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, g), c: el("path", { fill: "none", stroke: a.color || "#6b4a2f", "stroke-width": 1.1, "stroke-linecap": "round" }, g), p: el("path", { fill: a.color || "#6b4a2f", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), t: el("path", { fill: "none", stroke: "#e0b13a", "stroke-width": 1.2, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const side = J.view === "side", h = J.hip, w = side ? 3.2 : 5.6;
        const a = add(h, [-w, -1.6]), b = add(h, [w, -0.4]);
        const d = `M${P(a)} Q${P(add(h, [0, 0.6]))} ${P(b)}`;
        o.s.setAttribute("d", d); o.c.setAttribute("d", d);
        const pouch = (c) => `M${n2(c[0] - 1.6)},${n2(c[1])} L${n2(c[0] + 1.6)},${n2(c[1])} L${n2(c[0] + 1.4)},${n2(c[1] + 3.6)} L${n2(c[0] - 1.4)},${n2(c[1] + 3.6)} Z`;
        const pts = side ? [add(h, [-2.4, -0.6])] : [add(h, [-4.6, -1]), add(h, [4.4, 0])];
        o.p.setAttribute("d", pts.map(pouch).join(" "));
        o.t.setAttribute("d", pts.map((c) => `M${n2(c[0] - 0.5)},${n2(c[1])} L${n2(c[0] - 0.9)},${n2(c[1] - 2.2)}`).join(" "));
      },
      over: true,
    },
  });
  PROPS.selfie_stick = (g, o) => {
    const off = o && o.off;
    el("path", { d: "M0,1 L0,-26", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,1 L0,-26", stroke: "#3a3e43", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
    el("rect", { x: -1.2, y: -2, width: 2.4, height: 5, rx: 0.9, fill: "#26292d", stroke: INK, "stroke-width": 0.7 }, g);
    el("rect", { x: -3.4, y: -33.4, width: 6.8, height: 4.4, rx: 0.8, fill: "#1d2226", stroke: INK, "stroke-width": 0.8 }, g);
    el("rect", { x: -2.8, y: -32.9, width: 5.6, height: 3.4, rx: 0.5, fill: off ? "#1a1d20" : "#cfe9f6", class: "h2-screen" }, g);
    el("path", { d: "M0,-29 L0,-26", stroke: "#3a3e43", "stroke-width": 1.2 }, g);
    if (!off) el("circle", { cx: 2.2, cy: -32.2, r: 0.5, fill: "#ff3b2f" }, g);
  };
  PROPS.light_sign = (g, o) => {
    const off = o && o.off;
    el("path", { d: "M0,1 L0,-6", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
    if (!off) el("rect", { x: -9.6, y: -17.6, width: 19.2, height: 12.2, rx: 2, fill: "#ff5fb4", opacity: 0.35 }, g);
    el("rect", { x: -8, y: -16, width: 16, height: 9, rx: 1.4, fill: "#2b2238", stroke: off ? "#7a6f86" : "#ff7ac4", "stroke-width": 1.4 }, g);
    el("path", { d: "M0,-8.6 C-4.6,-11.4 -3.4,-14.8 0,-12.8 C3.4,-14.8 4.6,-11.4 0,-8.6 Z", fill: off ? "#7a6f86" : "#ffd23f", stroke: INK, "stroke-width": 0.5 }, g);
  };
  PROPS.screwdriver = (g) => {
    el("path", { d: "M3,0 L12,0", stroke: "#b8bfc5", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
    el("rect", { x: -3, y: -1.4, width: 6.4, height: 2.8, rx: 1.2, fill: "#e0b13a", stroke: INK, "stroke-width": 0.7 }, g);
  };
  ["selfie_stick", "light_sign"].forEach((k) => PROP_UPRIGHT.add(k));
