  // ---- H2-SP01 engine pass v13 START (stage, 2026-11-20) — the v13 script (owner re-lock 2026-11-20): guide/set-pieces.md "H2-SP01 v13"
  // + guide/robots.md "H2-SP01 v13: mirror shields and the reflected laser". OPT-IN: new object names only (pov_arms, shutter_drop,
  // floor_charge, valve_amp, speaker_cabinet) + opt-in fields on existing objects: arm_laser `bounce` / `emitter` / `burn` / `spit` /
  // `pulses` / `to: { actor, pt: "shield" }`, cctv `archive` / `grey` / `line`, charge_cable `audio: true` (without them each object
  // draws exactly as before). Every effect is a pure function of the shot time, seeded by the object's id (seekable).
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const sidV = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    const segV = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
    const smV = (u) => u * u * (3 - 2 * u);
    const RV = (s) => rng(hash("sp01V:" + s));
    const INKV = "#141414";
    const kV = (v, t, d) => { if (v == null) return d; if (typeof v === "number") return v; if (!Array.isArray(v) || !v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const [t0, a0] = v[i - 1], [t1, a1] = v[i], u = smV(segV(t, t0, t1)); return a0 + (a1 - a0) * u; } return v[v.length - 1][1]; };
    const kPV = (v, t, d) => { if (!v) return d; if (typeof v[0] === "number") return v; if (!v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const [t0, a0] = v[i - 1], [t1, a1] = v[i], u = smV(segV(t, t0, t1)); return [lerp(a0[0], a1[0], u), lerp(a0[1], a1[1], u)]; } return v[v.length - 1][1]; };
    const stepV = (v, t, d) => { if (!Array.isArray(v) || !v.length || !Array.isArray(v[0])) return v ?? d; let r = d, tk = -1e9; for (const q of v) if (t >= q[0]) { r = q[1]; tk = q[0]; } return r; };
    const stepTk = (v, t) => { if (!Array.isArray(v) || !Array.isArray(v[0])) return -1e9; let tk = -1e9; for (const q of v) if (t >= q[0]) tk = q[0]; return tk; };
    const winV = (W, t) => !W || W === true || (Array.isArray(W) && W.some((w) => (Array.isArray(w) ? t >= w[0] && t < (w[1] ?? 1e9) : false)));
    const polyDV = (P) => "M" + P.map((q) => f1(q[0]) + "," + f1(q[1])).join("L") + "Z";
    const softV = (defs, id, c0, c1, a0 = 0.9) => { const g = el("radialGradient", { id }, defs); el("stop", { offset: 0, "stop-color": c0, "stop-opacity": a0 }, g); el("stop", { offset: 0.6, "stop-color": c1 || c0, "stop-opacity": a0 * 0.55 }, g); el("stop", { offset: 1, "stop-color": c1 || c0, "stop-opacity": 0 }, g); return `url(#${id})`; };
    const blurV = (defs, id, sd) => { const f = el("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, f); return `url(#${id})`; };
    const hsV = (A) => (A && A.cur ? (A.hsNow || (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1)) : 1);
    const actPtV = (S, key, at) => { const A = S && S.actors[key]; if (!A || !A.J || !A.cur) return null; const q = typeof at === "function" ? at(A.J) : bodyPt(A.J, at || "chest"), hs = hsV(A); return [A.cur.x + A.cur.face * q[0] * hs, A.cur.y + q[1] * hs, hs]; };
    // sparks: n short bright streaks from a point (pure in age); dirA / spread in radians; g = gravity px/s²
    const sparkV = (x, y, age, life, n, k, seed, dirA, spread, g0) => { if (age < 0 || age > life) return ""; const r = RV(seed); let d = ""; for (let i = 0; i < n; i++) { const a = (dirA ?? -Math.PI / 2) + (r() - 0.5) * (spread ?? 6.283), v = (140 + 260 * r()) * k, g = (g0 ?? 520) * k, u = age, px = x + Math.cos(a) * v * u, py = y + Math.sin(a) * v * u + 0.5 * g * u * u, L = (3 + 6 * r()) * k * (1 - age / life); const vx = Math.cos(a) * v, vy = Math.sin(a) * v + g * u, vl = Math.hypot(vx, vy) || 1; d += `M${f1(px)},${f1(py)}l${f1((-vx / vl) * L)},${f1((-vy / vl) * L)}`; } return d; };
    // a continuous spray: bursts every 1/rate s, each living `life` s (pure in t)
    const sprayV = (x, y, t, t0, t1, rate, life, n, k, seed, dirA, spread, g) => { let d = ""; const i0 = Math.max(Math.ceil((t - life - t0) * rate), 0), i1 = Math.floor((Math.min(t, t1) - t0) * rate); for (let i = i0; i <= i1; i++) { const tb = t0 + i / rate; if (tb > t || tb > t1) break; d += sparkV(x, y, t - tb, life, n, k, seed + ":" + i, dirA, spread, g); } return d; };
    // a full-frame svg fixed over the camera (screen space: the camera may drift / zoom under it)
    const screenSvgV = (S, g) => { const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null); try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); ((S && S.cam && S.cam.parentNode) || g).appendChild(svg); } catch (e) { g.appendChild(svg); } return svg; };
    const hexLV = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), c = (s) => Math.round(((A >> s) & 255) + (((B >> s) & 255) - ((A >> s) & 255)) * clamp(u, 0, 1)); return "#" + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, "0")).join(""); };
    const heatColV = (h, cold, warm, hot) => (h < 0.55 ? hexLV(cold, warm, h / 0.55) : hexLV(warm, hot, (h - 0.55) / 0.45));
    const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], mul2 = (a, k) => [a[0] * k, a[1] * k], nrm2 = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };

    // ================================================================ pov_arms — Nine's own forearms in first-person view (screen space)
    // { right?: ARM, left?: ARM, w? (px: forearm width where it enters the frame, 170), sleeve? ("#4a4d52" = his jacket | false), cuff? (0.46:
    //   where the sleeve ends along the forearm), halo? ("#f3efe4": the light rim round his black limbs, as on his cast figure), dead?: DEAD,
    //   glass?: true | n (broken-glass shards at the frame edges, out of focus), shake?: [[t, dur, amp]], strain? (px: the struggle jitter),
    //   bgBlur? (px: the plate behind goes soft — depth), bgDim? (0..1), at?, until?, roll? (v13b: default the dead face follows cam.roll;
    //   false = screen-fixed; deg = its own tilt) }
    // ARM: { wrist: [x, y] | [[t, [x, y]], …] | "neck" | "collar" | [[t, "neck" | "collar" | [x, y]], …] (the dead man's throat / collar:
    //   the hand rides on them), from? ([x, y]: the root of the forearm below the frame edge; default 300 px out to its side under the frame),
    //   hand?: "relax" | "open" | "claw" | "fist" | "grip" | "point" | [[t, shape], …] (blended 0.12 s), torn? (left: true — the torn skin with
    //   the white shell and the laser emitter), emitter?: "blue" | "red" | "black" | "off" | [[t, state], …] (left default "black": burnt out),
    //   sparks?: [t, …] | [[t0, t1], …] (blue sparks bursting / pouring out through the torn skin), fizz?: [t, …] (a failed shot: the emitter
    //   flickers weak and dies — "Nothing."), fire?: [[t0, t1]] + beam?: [x, y] (a working laser beam from the emitter; Day 0 only),
    //   blade?: { out: 0..1 | [[t, v], …], heat?, len? (px, 760) } (right: the laser blade sliding out of the forearm and back in),
    //   tremble?: px | [[t0, t1, px], …] ("your right hand trembles"), rot? (deg) }
    // DEAD: { x, y | xy: [[t, [x, y]], …] (head centre), r? (px, 330) | [[t, r], …] ("closer" = r keys), fill? (world head colour),
    //   snap?: [t, …] (each a bite: the jaw drops, then slams shut, teeth showing), tilt? (deg | keys), strain? (px jitter), collar? ("#8b8f86"
    //   | false: a torn shirt collar round the neck), arms? (true: its stick arms reaching past him to the frame's lower corners) }
    const HANDS = {
      // [palm half-width at the wrist, at the knuckles], fingers [x0, l1, a1, l2, a2] ×4 (Wh units, deg from forward, + toward the hand's
      // outer side), thumb [x0 (× side), y0, l1, a1 (× side), l2, a2 (× side)]
      relax: { pw: [0.36, 0.5], f: [[-0.36, 0.3, -9, 0.24, -4], [-0.12, 0.34, -3, 0.26, -2], [0.12, 0.33, 3, 0.25, 2], [0.36, 0.27, 9, 0.2, 5]], th: [0.42, 0.22, 0.28, 52, 0.2, 22] },
      open: { pw: [0.36, 0.52], f: [[-0.38, 0.36, -24, 0.3, -6], [-0.13, 0.4, -8, 0.32, -2], [0.13, 0.39, 8, 0.31, 2], [0.38, 0.32, 24, 0.26, 6]], th: [0.42, 0.22, 0.32, 74, 0.26, 18] },
      claw: { pw: [0.36, 0.52], f: [[-0.38, 0.3, -18, 0.16, -40], [-0.13, 0.33, -6, 0.18, -30], [0.13, 0.33, 6, 0.18, 30], [0.38, 0.27, 18, 0.15, 40]], th: [0.42, 0.22, 0.3, 64, 0.16, -30] },
      fist: { pw: [0.38, 0.52], f: [[-0.36, 0.13, -4, 0.05, 0], [-0.12, 0.15, -1, 0.05, 0], [0.12, 0.15, 1, 0.05, 0], [0.36, 0.12, 4, 0.05, 0]], th: [0.44, 0.3, 0.24, -62, 0.16, -20] },
      grip: { hook: true, pw: [0.38, 0.54], f: [[-0.38, 0.34, -6, 0.26, -64], [-0.13, 0.38, -2, 0.3, -66], [0.13, 0.37, 2, 0.3, -68], [0.38, 0.31, 6, 0.24, -66]], th: [0.44, 0.24, 0.36, 26, 0.3, 58] },
      point: { pw: [0.36, 0.5], f: [[-0.36, 0.13, -4, 0.05, 0], [-0.12, 0.15, -1, 0.05, 0], [0.12, 0.42, 0, 0.32, 0], [0.36, 0.12, 4, 0.05, 0]], th: [0.44, 0.3, 0.24, -62, 0.16, -20] },
    };
    const lerpArr = (a, b, u) => (Array.isArray(a) ? a.map((x, i) => lerpArr(x, b[i], u)) : lerp(a, b, u));
    const handAt = (spec, t) => { if (!Array.isArray(spec)) return HANDS[spec] || HANDS.relax; let prev = null, cur = spec[0][1], tk = spec[0][0]; for (const q of spec) if (t >= q[0]) { prev = cur; cur = q[1]; tk = q[0]; } const H1 = HANDS[cur] || HANDS.relax; if (!prev || prev === cur) return H1; const u = smV(segV(t, tk, tk + 0.12)); return u >= 1 ? H1 : { hook: H1.hook, pw: lerpArr((HANDS[prev] || HANDS.relax).pw, H1.pw, u), f: lerpArr((HANDS[prev] || HANDS.relax).f, H1.f, u), th: lerpArr((HANDS[prev] || HANDS.relax).th, H1.th, u) }; };
    const deadGeom = (o, t) => {
      const D = o.dead; if (!D) return null;
      const xy = D.xy ? kPV(D.xy, t, [960, 420]) : [D.x ?? 960, D.y ?? 420], r = kV(D.r, t, 330), tilt = kV(D.tilt, t, 0) * D2R;
      const j = D.strain ? (() => { const q = RV("dj" + Math.floor(t * 20) + (o.id || "")); return [(q() - 0.5) * 2 * D.strain, (q() - 0.5) * 2 * D.strain]; })() : [0, 0];
      const c = [xy[0] + j[0], xy[1] + j[1]], rot = (p) => [c[0] + p[0] * Math.cos(tilt) - p[1] * Math.sin(tilt), c[1] + p[0] * Math.sin(tilt) + p[1] * Math.cos(tilt)];
      return { c, r, tilt, rot, neck: rot([0, 1.1 * r]), collar: rot([0, 1.34 * r]), base: rot([0, 1.48 * r]) };
    };
    OBJ.pov_arms = {
      make(g, o, id) {
        const S = o._stage, E = { id: sidV(id) + "pv" };
        E.svg = screenSvgV(S, g); E.root = el("g", { opacity: 0 }, E.svg);
        const defs = el("defs", {}, E.root);
        E.bl = blurV(defs, E.id + "b", 9); E.blS = blurV(defs, E.id + "bs", 3.2); E.gl = softV(defs, E.id + "g", "#ffffff", "#9fe6ff", 1); E.rd = softV(defs, E.id + "r", "#ffd0a8", "#ff4a2a", 1);
        E.cam0 = (S && S.cam && S.cam.style && S.cam.style.filter) || "";
        // the dead man (behind the arms)
        if (o.dead) {
          const D = o.dead, G = (E.dead = { g: el("g", {}, E.root) });
          const fills = (data().world || {}).head_fills || ["#a9b8a3"], fill = D.fill || fills[Math.floor(RV("df" + (o.id || id))() * fills.length)];
          G.arms = el("path", { fill: "none", stroke: INKV, "stroke-linecap": "round", "stroke-linejoin": "round" }, G.g);
          G.fing = el("path", { fill: "none", stroke: INKV, "stroke-linecap": "round" }, G.g);
          G.body = el("path", { fill: "none", stroke: INKV, "stroke-linecap": "round" }, G.g);
          G.collar = D.collar === false ? null : el("path", { fill: D.collar || "#d6d1bf", stroke: INKV, "stroke-linejoin": "round" }, G.g);
          G.collarL = D.collar === false ? null : el("path", { fill: "none", stroke: shadeCol15(D.collar || "#d6d1bf", 0.62), "stroke-linecap": "round" }, G.g);
          G.head = el("circle", { fill, stroke: INKV }, G.g);
          G.shade = el("path", { fill: "#000", opacity: 0.08 }, G.g);
          G.eyes = [0, 1].map(() => el("ellipse", { fill: "#f4f6f2", stroke: INKV }, G.g));
          G.mouth = el("path", { fill: "#5a2b2b", stroke: INKV, "stroke-linejoin": "round" }, G.g);
          G.teeth = el("path", { fill: "#f2efe4", stroke: INKV, "stroke-linejoin": "round" }, G.g);
        }
        // the arms (left first: the right hand grips over it)
        E.arms = {};
        for (const side of ["left", "right"]) {
          if (!o[side]) continue;
          const A = (E.arms[side] = { g: el("g", {}, E.root) }), g2 = A.g;
          A.blade = { glow: el("path", { fill: "none", "stroke-linecap": "round", opacity: 0, filter: E.bl }, g2), mid: el("path", { fill: "none", "stroke-linecap": "round", opacity: 0 }, g2), core: el("path", { fill: "none", "stroke-linecap": "round", opacity: 0 }, g2) };
          A.halo = el("path", { fill: o.halo || "#f3efe4", stroke: o.halo || "#f3efe4", "stroke-linejoin": "round" }, g2);
          A.arm = el("path", { fill: INKV, stroke: "none" }, g2);
          A.sleeve = o.sleeve === false ? null : el("path", { fill: o.sleeve || "#4a4d52", stroke: INKV, "stroke-linejoin": "round" }, g2);
          A.folds = o.sleeve === false ? null : el("path", { fill: "none", stroke: shadeCol15(o.sleeve || "#4a4d52", 0.7), "stroke-linecap": "round" }, g2);
          A.shell = el("path", { fill: "#eef3f6", stroke: INKV, "stroke-linejoin": "round", opacity: 0 }, g2);
          A.shellSeam = el("path", { fill: "none", stroke: "#7fd3ff", "stroke-linecap": "round", opacity: 0 }, g2);
          A.torn = el("path", { fill: "none", stroke: INKV, "stroke-linejoin": "round", opacity: 0 }, g2);
          A.emG = el("circle", { fill: E.gl, opacity: 0 }, g2); A.emRing = el("circle", { fill: "#2e3338", stroke: INKV, opacity: 0 }, g2); A.em = el("circle", { fill: "#9fe6ff", opacity: 0 }, g2); A.emCrack = el("path", { fill: "none", stroke: "#0b0d0f", "stroke-linecap": "round", opacity: 0 }, g2);
          A.slot = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g2); A.slotG = el("path", { fill: "none", stroke: "#9fe6ff", "stroke-linecap": "round", opacity: 0, filter: E.blS }, g2);
          A.hHalo = el("path", { fill: o.halo || "#f3efe4", stroke: o.halo || "#f3efe4", "stroke-linecap": "round", "stroke-linejoin": "round" }, g2);
          A.hInk = el("path", { fill: INKV, stroke: INKV, "stroke-linecap": "round", "stroke-linejoin": "round" }, g2);
          A.tend = el("path", { fill: "none", stroke: "#3a4046", "stroke-linecap": "round" }, g2);
          A.beam = { glow: el("path", { fill: "none", stroke: "#9fe6ff", "stroke-linecap": "round", opacity: 0, filter: E.bl }, g2), core: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g2) };
          A.spG = el("path", { fill: "none", stroke: "#7fd3ff", "stroke-linecap": "round", opacity: 0, filter: E.blS }, g2);
          A.sp = el("path", { fill: "none", stroke: "#eefaff", "stroke-linecap": "round", opacity: 0 }, g2); A.sp2 = el("path", { fill: "none", stroke: "#ffcf7a", "stroke-linecap": "round", opacity: 0 }, g2);
          A.smoke = Array.from({ length: 5 }, () => el("circle", { fill: "#9a9a96", opacity: 0 }, g2));
        }
        // broken glass at the frame edges (in front, out of focus)
        if (o.glass) {
          const r = RV("gl" + (o.id || id)), n = o.glass === true ? 10 : +o.glass, G = (E.glass = el("g", { filter: E.blS }, E.root));
          E.shards = [];
          for (let i = 0; i < n; i++) {
            const edge = i % 4 === 3 ? (r() < 0.5 ? "l" : "r") : "b", s = 50 + 120 * r();
            const c = edge === "b" ? [80 + r() * 1760, 1080 - 10 * r()] : [edge === "l" ? 10 * r() : 1910 + 10 * r(), 700 + 380 * r()];
            const pts = [0, 1, 2].map((k) => { const a = (k / 3) * 6.283 + r() * 1.4; return [c[0] + Math.cos(a) * s * (0.5 + 0.5 * r()), c[1] + Math.sin(a) * s * 0.7 * (0.5 + 0.5 * r())]; });
            el("path", { d: polyDV(pts), fill: "#dff2f8", "fill-opacity": 0.42, stroke: INKV, "stroke-width": 4, "stroke-linejoin": "round" }, G);
            el("path", { d: `M${f1(lerp(pts[0][0], pts[1][0], 0.3))},${f1(lerp(pts[0][1], pts[1][1], 0.3))}L${f1(lerp(pts[0][0], pts[2][0], 0.45))},${f1(lerp(pts[0][1], pts[2][1], 0.45))}`, stroke: "#ffffff", "stroke-width": 5, "stroke-linecap": "round", opacity: 0.8 }, G);
          }
        }
        return E;
      },
      draw(E, o, t, on0, S) {
        const on = on0 && (o.at == null || t >= o.at) && (o.until == null || t < o.until);
        E.root.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (S && S.cam && S.cam.style && (o.bgBlur || o.bgDim)) S.cam.style.filter = on ? `${E.cam0 ? E.cam0 + " " : ""}blur(${f1(o.bgBlur || 0)}px) brightness(${f2(1 - (o.bgDim || 0))})` : E.cam0;
        if (!on) return;
        let sx = 0, sy = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; sx += Math.sin((t - a) * 63) * amp * k; sy += Math.cos((t - a) * 51) * amp * k * 0.7; }
        const DG = deadGeom(o, t), w0 = o.w ?? 170, halo = Math.max(3, w0 * 0.055), ink = Math.max(3, w0 * 0.045);
        // SP01 v13b (2026-11-20): the view's roll. The dead man is in the world: he tilts with the plate under `cam.roll` (about the frame
        // centre, as the camera does); the forearms belong to the viewer — their roots stay under the frame, only the gripped point
        // (neck / collar) follows the tilted face. `roll: false` = the old screen-fixed layer; `roll: deg` = a fixed tilt of its own.
        const rlV0 = o.roll === false ? 0 : typeof o.roll === "number" ? o.roll : (() => { const C = S && S.shot && S.shot.stage && S.shot.stage.cam; return C && C.roll != null ? (typeof C.roll === "number" ? C.roll : keyAt(C.roll, t, 0)) : 0; })();
        // kit 2026-11-23 (motion 42, or `roll: "all"`): the WHOLE first-person layer turns with cam.roll — the forearms tilt with the plate as the
        // viewer's head does (the dutch angle reads); their roots sink further under the frame so the tilt never lifts them into view
        const whole42 = o.roll === "all" || (o.roll == null && !!(S && S.m42)), rlRoot = whole42 ? rlV0 : 0, rlV = whole42 ? 0 : rlV0, R42 = whole42 ? 400 * Math.abs(Math.sin(rlRoot * D2R)) : 0;
        E.root.setAttribute("transform", `translate(${f1(sx)},${f1(sy)})` + (rlRoot ? ` rotate(${f2(rlRoot)} 960 540)` : ""));
        if (E.glass && (rlRoot || E._gl42)) { E.glass.setAttribute("transform", rlRoot ? `rotate(${f2(-rlRoot)} 960 540)` : ""); E._gl42 = !!rlRoot; } // the shards stay on the frame edges
        const rlA = rlV * D2R, rlP = (p) => (rlV ? [960 + (p[0] - 960) * Math.cos(rlA) - (p[1] - 540) * Math.sin(rlA), 540 + (p[0] - 960) * Math.sin(rlA) + (p[1] - 540) * Math.cos(rlA)] : p);
        if (E.dead && (rlV || E._rl)) { E.dead.g.setAttribute("transform", rlV ? `rotate(${f2(rlV)} 960 540)` : ""); E._rl = !!rlV; }
        // ---- the dead man
        if (E.dead && DG) {
          const D = o.dead, G = E.dead, r = DG.r, rot = DG.rot;
          const lw = r * 0.27, base = DG.base;
          G.body.setAttribute("d", `M${f1(DG.neck[0])},${f1(DG.neck[1])}L${f1(base[0])},${f1(base[1])}L${f1(rot([0, 4.2 * r])[0])},${f1(rot([0, 4.2 * r])[1])}`); G.body.setAttribute("stroke-width", f1(lw));
          if (D.arms !== false) {
            const ph = t * 1.7, arm = (sg) => { const e = rot([sg * 1.4 * r, 1.72 * r + 0.06 * r * Math.sin(ph + sg)]), h = rot([sg * 2.25 * r, 2.08 * r + 0.1 * r * Math.sin(ph * 1.3 + sg)]); return { e, h }; };
            let d = "", fd = ""; for (const sg of [-1, 1]) { const { e, h } = arm(sg); d += `M${f1(base[0])},${f1(base[1])}L${f1(e[0])},${f1(e[1])}L${f1(h[0])},${f1(h[1])}`; for (let k = 0; k < 4; k++) { const a = Math.atan2(h[1] - e[1], h[0] - e[0]) + (k - 1.5) * 0.28, L = 0.42 * r; fd += `M${f1(h[0])},${f1(h[1])}l${f1(Math.cos(a) * L)},${f1(Math.sin(a) * L)}`; } }
            G.arms.setAttribute("d", d); G.arms.setAttribute("stroke-width", f1(lw)); G.fing.setAttribute("d", fd); G.fing.setAttribute("stroke-width", f1(lw * 0.38));
          } else { G.arms.setAttribute("d", ""); G.fing.setAttribute("d", ""); }
          if (G.collar) {
            const q = (x, y) => rot([x * r, y * r]), P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
            G.collar.setAttribute("d", `M${P2(q(-0.13, 1.22))}L${P2(q(-0.5, 1.36))}L${P2(q(-0.46, 1.5))}L${P2(q(-0.04, 1.62))}L${P2(q(-0.1, 1.4))}Z M${P2(q(0.13, 1.22))}L${P2(q(0.52, 1.34))}L${P2(q(0.5, 1.48))}L${P2(q(0.06, 1.63))}L${P2(q(0.12, 1.41))}Z`);
            G.collar.setAttribute("stroke-width", f1(r * 0.04));
            G.collarL.setAttribute("d", `M${P2(q(-0.38, 1.4))}L${P2(q(-0.18, 1.5))}M${P2(q(0.4, 1.39))}L${P2(q(0.2, 1.5))}`); G.collarL.setAttribute("stroke-width", f1(r * 0.018));
          }
          G.head.setAttribute("cx", f1(DG.c[0])); G.head.setAttribute("cy", f1(DG.c[1])); G.head.setAttribute("r", f1(r)); G.head.setAttribute("stroke-width", f1(r * 0.075));
          { const q = (x, y) => rot([x * r, y * r]), a = q(-0.62, 0.62), b = q(0.1, 0.96), c2 = q(0.8, 0.5); G.shade.setAttribute("d", `M${f1(a[0])},${f1(a[1])}Q${f1(b[0])},${f1(b[1])} ${f1(c2[0])},${f1(c2[1])}Q${f1(q(0.2, 1.0)[0])},${f1(q(0.2, 1.0)[1])} ${f1(a[0])},${f1(a[1])}Z`); }
          G.eyes.forEach((e, i) => { const p = rot([(i ? 0.33 : -0.33) * r, -0.05 * r]); e.setAttribute("cx", f1(p[0])); e.setAttribute("cy", f1(p[1])); e.setAttribute("rx", f1(0.2 * r)); e.setAttribute("ry", f1(0.2 * r)); e.setAttribute("stroke-width", f1(r * 0.05)); });
          // the mouth: hungry, half open, chewing; a snap = the jaw drops wide (0.16 s), then slams shut (0.06 s), teeth showing
          let open = 0.42 + 0.12 * Math.sin(t * 7.3);
          for (const s0 of D.snap || []) { const u = t - s0; if (u >= -0.16 && u < 0) open = Math.max(open, lerp(0.42, 1.25, smV((u + 0.16) / 0.16))); else if (u >= 0 && u < 0.07) open = lerp(1.25, 0.08, u / 0.07); else if (u >= 0.07 && u < 0.22) open = Math.min(open, lerp(0.08, 0.42, (u - 0.07) / 0.15)); }
          const mc = rot([0, 0.5 * r]), mrx = 0.19 * r * (0.9 + 0.2 * Math.min(1, open)), mry = 0.13 * r * open, P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
          const ml = rot([-mrx / 1, 0.5 * r]), mr = rot([mrx, 0.5 * r]), mt = rot([0, 0.5 * r - mry]), mb = rot([0, 0.5 * r + mry]);
          G.mouth.setAttribute("d", `M${P2(ml)}Q${P2(rot([-mrx, 0.5 * r - mry * 1.3]))} ${P2(mt)}Q${P2(rot([mrx, 0.5 * r - mry * 1.3]))} ${P2(mr)}Q${P2(rot([mrx, 0.5 * r + mry * 1.3]))} ${P2(mb)}Q${P2(rot([-mrx, 0.5 * r + mry * 1.3]))} ${P2(ml)}Z`);
          G.mouth.setAttribute("stroke-width", f1(r * 0.03));
          let td = ""; if (mry > r * 0.03) { const tw = mrx * 0.36, th = Math.min(mry * 0.55, r * 0.07); for (const [sy2, k0] of [[-1, 0], [1, 1]]) for (let k = 0; k < 4 - k0; k++) { const x0 = -mrx * 0.78 + k * tw * 1.12 + k0 * tw * 0.55, y0 = 0.5 * r + sy2 * mry * 0.92; const a = rot([x0, y0]), b = rot([x0 + tw, y0]), c3 = rot([x0 + tw * 0.5, y0 - sy2 * th]); td += `M${P2(a)}L${P2(b)}L${P2(c3)}Z`; } }
          G.teeth.setAttribute("d", td); G.teeth.setAttribute("stroke-width", f1(r * 0.012));
          void mc;
        }
        // ---- the arms
        for (const side of ["left", "right"]) {
          const A = E.arms[side], X = o[side]; if (!A || !X) continue;
          const sg = side === "right" ? 1 : -1;
          // the wrist: a point, point keys, or the dead man's neck / collar (named keys blend 0.25 s)
          const tgt = (v) => (v === "neck" || v === "collar" ? (DG ? rlP(DG[v]) : [960, 760]) : v);
          const Lh0 = (o.w ?? 170) * 0.74 * 1.18 * 0.95; // the hand's reach from the wrist to the gripped point
          const named = typeof X.wrist === "string" || (Array.isArray(X.wrist) && Array.isArray(X.wrist[0]) && X.wrist.some((q) => typeof q[1] === "string"));
          let wr, from = X.from || null;
          if (named) {
            from = from || [(DG ? rlP(DG.neck)[0] : 960) + sg * 420, 1260 + R42];
            const res = (v) => { const p = tgt(v); if (typeof v !== "string") return p; const dd = nrm2([p[0] - from[0], p[1] - from[1]]); return [p[0] - dd[0] * Lh0, p[1] - dd[1] * Lh0]; };
            if (typeof X.wrist === "string") wr = res(X.wrist);
            else { let prev = null, cur = X.wrist[0][1], tk = X.wrist[0][0]; for (const q of X.wrist) if (t >= q[0]) { prev = cur; cur = q[1]; tk = q[0]; } const p1 = res(cur); if (prev == null || prev === cur) wr = p1; else { const p0 = res(prev), u = smV(segV(t, tk, tk + 0.25)); wr = [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u)]; } }
          } else { wr = kPV(X.wrist, t, [960 + sg * 360, 820]); from = from || [wr[0] + sg * 300, 1260 + R42]; }
          let trem = 0; if (typeof X.tremble === "number") trem = X.tremble; else for (const [a, b, amp] of X.tremble || []) if (t >= a && t < b) trem = Math.max(trem, amp);
          if (trem) { const q = RV(side + "tr" + Math.floor(t * 30)); wr = [wr[0] + (q() - 0.5) * 2 * trem, wr[1] + (q() - 0.5) * 2 * trem]; }
          if (o.strain) { const q = RV(side + "st" + Math.floor(t * 20)); wr = [wr[0] + (q() - 0.5) * o.strain, wr[1] + (q() - 0.5) * o.strain]; }
          const d = nrm2([wr[0] - from[0], wr[1] - from[1]]), n = [-d[1], d[0]], rot0 = (X.rot || 0) * D2R;
          const dR = rot0 ? [d[0] * Math.cos(rot0) - d[1] * Math.sin(rot0), d[0] * Math.sin(rot0) + d[1] * Math.cos(rot0)] : d, nR = [-dR[1], dR[0]];
          const wA = w0, wB = w0 * 0.74, Lf = Math.hypot(wr[0] - from[0], wr[1] - from[1]);
          const at = (u, k) => [from[0] + d[0] * Lf * u + n[0] * k, from[1] + d[1] * Lf * u + n[1] * k], wAt = (u) => lerp(wA, wB, u) / 2;
          const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
          const armPoly = [at(0, -wAt(0)), at(1, -wAt(1)), at(1.04, 0), at(1, wAt(1)), at(0, wAt(0))];
          A.arm.setAttribute("d", polyDV(armPoly)); A.halo.setAttribute("d", polyDV(armPoly)); A.halo.setAttribute("stroke-width", f1(halo * 2));
          const cuff = X.cuff ?? o.cuff ?? 0.46;
          if (A.sleeve) {
            const k = 1.12, ragged = (u0) => { let s = ""; const r = RV(side + "cf"); for (let i = 0; i <= 6; i++) { const kk = -wAt(u0) * k + (2 * wAt(u0) * k * i) / 6, uu = u0 + (i % 2 ? 0.015 : 0) + (r() - 0.5) * 0.01; s += `L${P2(at(uu, kk))}`; } return s; };
            A.sleeve.setAttribute("d", `M${P2(at(-0.05, -wAt(0) * k))}${ragged(cuff).replace(/^L/, "L")}L${P2(at(-0.05, wAt(0) * k))}Z`.replace(/L([^L]*)$/, "L$1"));
            A.sleeve.setAttribute("stroke-width", f1(ink));
            A.folds.setAttribute("d", `M${P2(at(0.12, -wAt(0.12) * 0.7))}Q${P2(at(0.2, 0))} ${P2(at(0.16, wAt(0.16) * 0.6))}M${P2(at(0.3, -wAt(0.3) * 0.5))}L${P2(at(0.36, wAt(0.36) * 0.3))}`); A.folds.setAttribute("stroke-width", f1(ink * 0.7));
          }
          // the torn skin + the white shell + the laser emitter (left forearm)
          const torn = X.torn ?? side === "left";
          if (torn) {
            const u0 = Math.max(cuff + 0.06, 0.52), u1 = 0.93, r = RV(side + "tn"), zz = (u, s) => { let p = ""; for (let i = 0; i <= 6; i++) { const kk = -wAt(u) * 0.86 + (1.72 * wAt(u) * i) / 6; p += `${i ? "L" : ""}${P2(at(u + s * (i % 2 ? 0.03 : 0) + (r() - 0.5) * 0.012, kk))}`; } return p; };
            const top = zz(u0, -1), bot = zz(u1, 1).split("L").reverse().join("L");
            A.shell.setAttribute("d", `M${top}L${bot}Z`); A.shell.setAttribute("stroke-width", f1(ink * 0.8)); A.shell.setAttribute("opacity", 1);
            A.torn.setAttribute("d", `M${top}M${zz(u1, 1)}`); A.torn.setAttribute("stroke-width", f1(ink * 0.9)); A.torn.setAttribute("opacity", 1);
            A.shellSeam.setAttribute("d", `M${P2(at(u0 + 0.05, -wAt(u0) * 0.4))}L${P2(at(u1 - 0.05, -wAt(u1) * 0.4))}M${P2(at(u0 + 0.08, wAt(u0) * 0.42))}L${P2(at(lerp(u0, u1, 0.5), wAt(u0) * 0.42))}`); A.shellSeam.setAttribute("stroke-width", f1(ink * 0.45)); A.shellSeam.setAttribute("opacity", 0.95);
            // the emitter lens near the wrist
            const ec = at(0.8, wAt(0.8) * 0.12), er = wAt(0.8) * 0.42;
            const st0 = stepV(X.emitter, t, side === "left" ? "black" : "blue"), fizzA = (X.fizz || []).map((q) => t - q).filter((a) => a >= 0 && a < 0.6).sort((a, b) => a - b)[0];
            let col = "#9fe6ff", glow = 0.25;
            if (st0 === "red") { col = "#ff5a2a"; glow = 0.75 + 0.2 * Math.sin(t * 19); }
            else if (st0 === "black" || st0 === "off") { col = st0 === "black" ? "#16181a" : "#3a4248"; glow = 0; }
            if (fizzA != null) { const fl = Math.sin(fizzA * 80) > 0 ? 1 : 0.2; col = "#bfefff"; glow = 0.55 * fl * (1 - fizzA / 0.6); }
            const firing = X.fire && winV(X.fire, t) && st0 !== "black";
            if (firing) { col = "#ffffff"; glow = 1; }
            for (const e of [A.emG, A.emRing, A.em]) { e.setAttribute("cx", f1(ec[0])); e.setAttribute("cy", f1(ec[1])); }
            A.emRing.setAttribute("r", f1(er * 1.3)); A.emRing.setAttribute("stroke-width", f1(ink * 0.6)); A.emRing.setAttribute("opacity", 1);
            A.em.setAttribute("r", f1(er)); A.em.setAttribute("fill", col); A.em.setAttribute("opacity", 1);
            A.emG.setAttribute("r", f1(er * 4.2)); A.emG.setAttribute("fill", st0 === "red" ? E.rd : E.gl); A.emG.setAttribute("opacity", f2(glow));
            A.emCrack.setAttribute("d", st0 === "black" ? `M${P2(add2(ec, [-er * 0.8, -er * 0.3]))}L${P2(add2(ec, [er * 0.1, er * 0.15]))}L${P2(add2(ec, [er * 0.7, -er * 0.6]))}M${P2(add2(ec, [er * 0.1, er * 0.15]))}L${P2(add2(ec, [-er * 0.1, er * 0.85]))}` : ""); A.emCrack.setAttribute("stroke-width", f1(ink * 0.35)); A.emCrack.setAttribute("opacity", 1);
            // the beam (Day 0) and the sparks through the torn skin
            if (firing && X.beam) { const bd = `M${P2(ec)}L${P2(X.beam)}`; A.beam.glow.setAttribute("d", bd); A.beam.core.setAttribute("d", bd); A.beam.glow.setAttribute("stroke-width", f1(er * 3)); A.beam.core.setAttribute("stroke-width", f1(er * 0.6)); A.beam.glow.setAttribute("opacity", 0.85); A.beam.core.setAttribute("opacity", 1); }
            else { A.beam.glow.setAttribute("opacity", 0); A.beam.core.setAttribute("opacity", 0); }
            // big screen-space sparks: long bright streaks thrown up and out off the torn skin, falling (gravity), + a blue bloom while they spit
            const povSp = (x, y, age, life, n, seed, ang, spread) => { if (age < 0 || age > life) return ""; const r = RV(seed); let dd = ""; for (let i = 0; i < n; i++) { const a = ang + (r() - 0.5) * spread, v = (380 + 900 * r()) * (w0 / 170), g = 2600 * (w0 / 170), u = age * (0.7 + 0.3 * r()), px = x + Math.cos(a) * v * u, py = y + Math.sin(a) * v * u + 0.5 * g * u * u, vx = Math.cos(a) * v, vy = Math.sin(a) * v + g * u, vl = Math.hypot(vx, vy) || 1, Ls = (14 + 40 * r()) * (w0 / 170) * (1 - age / life); dd += `M${f1(px)},${f1(py)}l${f1((-vx / vl) * Ls)},${f1((-vy / vl) * Ls)}`; } return dd; };
            let sd = "", sd2 = "", bloom = 0; const k = w0 / 170, up = -Math.PI / 2 + (side === "left" ? 0.35 : -0.35);
            const sp = X.sparks || [];
            for (const q of sp) {
              if (Array.isArray(q)) { const i0 = Math.max(0, Math.ceil((t - 0.5 - q[0]) * 12)), i1 = Math.floor((Math.min(t, q[1]) - q[0]) * 12); for (let ii = i0; ii <= i1; ii++) { const tb = q[0] + ii / 12; if (tb > t || tb > q[1]) break; sd += povSp(ec[0], ec[1], t - tb, 0.5, 5, side + "sp" + q[0] + ":" + ii, up, 2.4); sd2 += povSp(ec[0], ec[1], t - tb, 0.42, 2, side + "so" + q[0] + ":" + ii, up, 2.0); } if (t >= q[0] && t < q[1] + 0.2) bloom = Math.max(bloom, 0.55 + 0.35 * Math.abs(Math.sin(t * 31))); }
              else { sd += povSp(ec[0], ec[1], t - q, 0.6, 22, side + "b" + q, up, 2.6); sd2 += povSp(ec[0], ec[1], t - q, 0.5, 8, side + "c" + q, up, 2.2); if (t >= q && t < q + 0.35) bloom = Math.max(bloom, 1 - (t - q) / 0.35); }
            }
            A.spG.setAttribute("d", sd); A.spG.setAttribute("stroke-width", f1(14 * k)); A.spG.setAttribute("opacity", sd ? 0.9 : 0);
            A.sp.setAttribute("d", sd); A.sp.setAttribute("stroke-width", f1(5 * k)); A.sp.setAttribute("opacity", sd ? 1 : 0);
            A.sp2.setAttribute("d", sd2); A.sp2.setAttribute("stroke-width", f1(4 * k)); A.sp2.setAttribute("opacity", sd2 ? 1 : 0);
            if (bloom > 0) { A.emG.setAttribute("fill", E.gl); A.emG.setAttribute("r", f1(er * (5 + 2 * bloom))); A.emG.setAttribute("opacity", f2(Math.max(glow, bloom))); }
            // a smoke wisp after sparks
            const lastSp = sp.map((q) => (Array.isArray(q) ? Math.min(t, q[1]) : q)).filter((q) => q <= t).sort((a, b) => b - a)[0];
            A.smoke.forEach((e, i) => { if (lastSp == null || t - lastSp > 2.6) { e.setAttribute("opacity", 0); return; } const u = ((t * 0.6 + i / A.smoke.length) % 1), f = clamp(1 - (t - lastSp) / 2.6, 0, 1); e.setAttribute("cx", f1(ec[0] + Math.sin(u * 5 + i) * er)); e.setAttribute("cy", f1(ec[1] - u * er * 9)); e.setAttribute("r", f1(er * (0.6 + 1.6 * u))); e.setAttribute("opacity", f2(0.4 * (1 - u) * f)); });
          } else { for (const e of [A.shell, A.shellSeam, A.torn, A.emG, A.emRing, A.em, A.emCrack, A.sp, A.sp2, A.spG, A.beam.glow, A.beam.core]) e.setAttribute("opacity", 0); A.smoke.forEach((e) => e.setAttribute("opacity", 0)); }
          // the blade slot + the blade (right)
          const B = X.blade, out = B ? clamp(kV(B.out, t, 1), 0, 1) : 0, heat = B ? clamp(kV(B.heat, t, 0), 0, 1) : 0;
          if (B && out > 0.01) {
            const s0 = at(0.6, -wAt(0.6) * 0.15), s1 = at(0.99, -wAt(0.99) * 0.15);
            A.slot.setAttribute("d", `M${P2(s0)}L${P2(s1)}`); A.slotG.setAttribute("d", `M${P2(s0)}L${P2(s1)}`); A.slot.setAttribute("stroke-width", f1(ink * 0.9)); A.slotG.setAttribute("stroke-width", f1(ink * 3)); A.slot.setAttribute("opacity", f2(0.6 + 0.4 * out)); A.slotG.setAttribute("opacity", f2(0.8 * out));
            const Lh0 = wB * 1.28, b0 = [wr[0] + dR[0] * Lh0 * 0.25 - nR[0] * wB * 0.12, wr[1] + dR[1] * Lh0 * 0.25 - nR[1] * wB * 0.12], Lb = (B.len ?? 760) * out, b1 = [b0[0] + dR[0] * Lb, b0[1] + dR[1] * Lb];
            const wb = wB * 0.3, tipW = wb * 0.4, nn = nR, bladePoly = (k) => polyDV([[b0[0] + nn[0] * wb * k, b0[1] + nn[1] * wb * k], [b1[0] + nn[0] * tipW * k, b1[1] + nn[1] * tipW * k], [b1[0] + dR[0] * tipW * k, b1[1] + dR[1] * tipW * k], [b1[0] - nn[0] * tipW * k, b1[1] - nn[1] * tipW * k], [b0[0] - nn[0] * wb * k, b0[1] - nn[1] * wb * k]]);
            A.blade.glow.setAttribute("d", bladePoly(3.2)); A.blade.mid.setAttribute("d", bladePoly(1.25)); A.blade.core.setAttribute("d", bladePoly(0.55));
            const fl = heat > 0.7 ? 1 + 0.08 * Math.sin(t * 41) : 1;
            A.blade.glow.setAttribute("fill", heatColV(heat, "#7fd3ff", "#ffc56b", "#ff5a2a")); A.blade.mid.setAttribute("fill", heatColV(heat, "#9fe6ff", "#fff0c0", "#ff9a5c")); A.blade.core.setAttribute("fill", heatColV(heat, "#ffffff", "#fffdf2", "#ffe7c8"));
            A.blade.glow.setAttribute("opacity", f2(0.6 * fl)); A.blade.mid.setAttribute("opacity", 1); A.blade.core.setAttribute("opacity", 1);
          } else { for (const e of [A.slot, A.slotG, A.blade.glow, A.blade.mid, A.blade.core]) e.setAttribute("opacity", 0); }
          // the hand (seen from its back): palm, four finger strokes, the thumb; a light rim round it (reads on the black neck)
          const H = handAt(X.hand || (side === "right" && o.dead ? "grip" : "relax"), t), Wh = wB * 1.18, side2 = side === "right" ? -1 : 1;
          const hp = (x, y) => [wr[0] + nR[0] * x * Wh + dR[0] * y * Wh, wr[1] + nR[1] * x * Wh + dR[1] * y * Wh];
          const dirP = (p, a, l) => { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); return [p[0] + (dR[0] * c + nR[0] * s) * l * Wh, p[1] + (dR[1] * c + nR[1] * s) * l * Wh]; };
          const palm = [hp(-H.pw[0], -0.02), hp(H.pw[0], -0.02), hp(H.pw[1], 0.68), hp(H.pw[1] * 0.7, 0.8), hp(-H.pw[1] * 0.7, 0.8), hp(-H.pw[1], 0.68)];
          let fd = ""; for (const f of H.f) { const k0 = hp(f[0], 0.74), a1 = f[2], p1 = dirP(k0, a1, f[1]), p2 = dirP(p1, a1 + (H.hook ? f[4] * -side2 : f[4]), f[3]); fd += `M${P2(k0)}L${P2(p1)}L${P2(p2)}`; }
          const th = H.th, tb = hp(side2 * th[0], th[1]), ta = th[3] * side2, t1 = dirP(tb, ta, th[2]), t2 = dirP(t1, ta + th[5] * (H.hook ? -side2 : side2), th[4]); fd += `M${P2(tb)}L${P2(t1)}L${P2(t2)}`;
          const pd = polyDV(palm), fw2 = Wh * 0.2;
          A.hHalo.setAttribute("d", pd + fd); A.hHalo.setAttribute("stroke-width", f1(fw2 + halo * 2));
          A.hInk.setAttribute("d", pd + fd); A.hInk.setAttribute("stroke-width", f1(fw2));
          A.tend.setAttribute("d", [-0.24, 0, 0.24].map((x) => `M${P2(hp(x * 0.7, 0.12))}L${P2(hp(x, 0.6))}`).join("")); A.tend.setAttribute("stroke-width", f1(ink * 0.5));
        }
      },
    };

    // ================================================================ arm_laser v13 — the reflected beam (Day 30 footage of Day 0)
    // New fields (any of them switches the object to this mode; without them pass E draws it unchanged):
    //   to: { actor: "<robot>", pt: "shield" } (the face of its mirror shield), pulses?: [[t0, t1], …] | { at, n, on? (0.16), off? (0.12) }
    //   (firing again and again), bounce?: true | { from? } (the beam comes STRAIGHT BACK off a mirror shield into his own left forearm: a
    //   white star on the shield, the return beam, a hot burst on the forearm each pulse), emitter?: "auto" (with bounce) | [[t, "blue" |
    //   "red" | "black"], …] (the lens on his forearm: auto = blue → red as the returns heat it → black at `burn`), burn?: t (the emitter
    //   burns out: a burst, then black; firing after it = no beam, sparks only), spit?: [[t0, t1], …] | [t, …] (sparks POURING out through
    //   the skin: default burn → burn + 2.6 s), heatTime? (0.9 s of returns = red)
    const al0 = OBJ.arm_laser;
    const isV13L = (o) => !!(o.bounce || o.emitter || o.burn != null || o.spit || o.pulses || (o.to && !Array.isArray(o.to) && o.to.pt === "shield"));
    const pulseWins = (o) => { if (o._pw) return o._pw; let W = null; const p = o.pulses; if (Array.isArray(p)) W = p; else if (p && typeof p === "object") { W = []; const on = p.on ?? 0.16, off = p.off ?? 0.12; for (let i = 0; i < (p.n ?? 5); i++) W.push([(p.at ?? 0) + i * (on + off), (p.at ?? 0) + i * (on + off) + on]); } else if (o.on) W = o.on; else W = [[o.at ?? 0, o.until ?? 1e9]]; Object.defineProperty(o, "_pw", { value: W, enumerable: false, configurable: true }); return W; };
    const shieldPx = (S, key) => { const A = S && S.actors[key]; if (!A || !A.F || !A.cur) return null; const x = (A.F.acc || []).find((q) => q.a && q.a.type === "security_robot"); const sh = x && x.o && x.o._shield; if (!sh || !sh.on || !sh.c) return null; const hs = hsV(A); return [A.cur.x + A.cur.face * sh.c[0] * hs, A.cur.y + sh.c[1] * hs, hs]; };
    OBJ.arm_laser = {
      ...al0,
      make(g, o, id) {
        const E = al0.make(g, o, id); if (!isV13L(o)) return E;
        const S = o._stage, host = (S && S.front && o.front !== false) ? el("g", {}, S.front) : el("g", {}, g), defs = el("defs", {}, host), uid = sidV(id) + "v";
        const V = (E.v13 = { g: host, bl: blurV(defs, uid + "b", 4), gl: softV(defs, uid + "g", "#ffffff", "#9fe6ff", 1), rd: softV(defs, uid + "r", "#ffe0c0", "#ff4a2a", 1) });
        const P = (a) => el("path", { fill: "none", "stroke-linecap": "round", opacity: 0, ...a }, host);
        V.glow = P({ stroke: o.color || "#9fe6ff", filter: V.bl }); V.mid = P({ stroke: "#cdf3ff" }); V.core = P({ stroke: "#ffffff" });
        V.rglow = P({ stroke: o.color || "#9fe6ff", filter: V.bl }); V.rcore = P({ stroke: "#ffffff" });
        V.muz = el("circle", { fill: V.gl, opacity: 0 }, host); V.star = P({ stroke: "#ffffff" }); V.flare = el("circle", { fill: V.gl, opacity: 0 }, host);
        V.emG = el("circle", { fill: V.gl, opacity: 0 }, host); V.em = el("circle", { fill: "#9fe6ff", stroke: INKV, opacity: 0 }, host);
        V.burnG = el("circle", { fill: V.rd, opacity: 0 }, host);
        V.sp = P({ stroke: "#dff6ff" }); V.sp2 = P({ stroke: "#ffcf7a" });
        V.smoke = Array.from({ length: 6 }, () => el("circle", { fill: "#9a9a96", opacity: 0 }, host));
        return E;
      },
      draw(E, o, t, on, S) {
        if (!E || !E.v13) return al0.draw(E, o, t, on, S);
        al0.draw(E, o, t, false, S); // pass E's own beam stays hidden
        const V = E.v13, A = S && S.actors[o.actor], hide = () => { for (const k of ["glow", "mid", "core", "rglow", "rcore", "muz", "star", "flare", "emG", "em", "burnG", "sp", "sp2"]) V[k].setAttribute("opacity", 0); V.smoke.forEach((e) => e.setAttribute("opacity", 0)); };
        if (!on || !A || !A.J || !A.cur || A.cur.hidden) return hide();
        const hs = hsV(A), J = A.J, i = o.hand ?? 0, h = J.hand[i], e0 = J.elbow[i], dir = [h[0] - e0[0], h[1] - e0[1]], dl = Math.hypot(dir[0], dir[1]) || 1;
        const px = (q) => [A.cur.x + A.cur.face * q[0] * hs, A.cur.y + q[1] * hs];
        const tip = px([h[0] + (dir[0] / dl) * 1.5, h[1] + (dir[1] / dl) * 1.5]), emP = px([lerp(e0[0], h[0], 0.74), lerp(e0[1], h[1], 0.74) - 0.4]);
        const toSh = o.to && !Array.isArray(o.to) && o.to.pt === "shield", shp = toSh ? shieldPx(S, o.to.actor) : null;
        const T = shp ? [shp[0] + (o.to.dx || 0), shp[1] + (o.to.dy || 0)] : o.to && !Array.isArray(o.to) ? (o.to.actor ? actPtV(S, o.to.actor, o.to.pt || "chest") : null) : kPV(o.to, t, null);
        const Tt = T || [tip[0] + A.cur.face * 1200, tip[1]];
        const W = pulseWins(o), firingW = W.find((w) => t >= w[0] && t < w[1]), burn = o.burn, burnt = burn != null && t >= burn;
        const bounce = o.bounce && (shp || o.bounce === "always" || (o.bounce.to)), bFrom = typeof o.bounce === "object" ? o.bounce.from ?? -1e9 : -1e9;
        // heat from the returns: the time spent firing into the mirror up to t
        let hot = 0; if (bounce || o.emitter === "auto") for (const w of W) { if (w[0] >= t) break; hot += Math.max(0, Math.min(t, w[1]) - Math.max(w[0], bFrom)); }
        const heat = clamp(hot / (o.heatTime ?? 0.9), 0, 1);
        let em = Array.isArray(o.emitter) ? stepV(o.emitter, t, "blue") : burnt ? "black" : heat > 0.35 ? "red" : "blue";
        const w = o.w ?? Math.max(1.6, 1.6 * hs), fl = 0.85 + 0.15 * Math.sin(t * 57);
        const live = firingW && !burnt && em !== "black";
        const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
        if (live) {
          const d = `M${P2(tip)}L${P2(Tt)}`; V.glow.setAttribute("d", d); V.mid.setAttribute("d", d); V.core.setAttribute("d", d);
          V.glow.setAttribute("stroke-width", f2(w * 5 * fl)); V.mid.setAttribute("stroke-width", f2(w * 1.9)); V.core.setAttribute("stroke-width", f2(w * 0.8));
          V.glow.setAttribute("opacity", 0.8); V.mid.setAttribute("opacity", 1); V.core.setAttribute("opacity", 1);
          V.muz.setAttribute("cx", f1(tip[0])); V.muz.setAttribute("cy", f1(tip[1])); V.muz.setAttribute("r", f1(w * 4 * fl)); V.muz.setAttribute("opacity", 1);
          const age = t - firingW[0];
          if (bounce && t >= bFrom) {
            // straight back: a hair off the out-going beam so both read, into the emitter
            const nx = -(Tt[1] - emP[1]), ny = Tt[0] - emP[0], nl = Math.hypot(nx, ny) || 1, off = w * 1.6, a2 = [Tt[0] + (nx / nl) * off, Tt[1] + (ny / nl) * off], b2 = [emP[0] + (nx / nl) * off * 0.3, emP[1] + (ny / nl) * off * 0.3];
            const u = clamp(age / 0.05, 0, 1), bEnd = [lerp(a2[0], b2[0], u), lerp(a2[1], b2[1], u)], rd = `M${P2(a2)}L${P2(bEnd)}`;
            V.rglow.setAttribute("d", rd); V.rcore.setAttribute("d", rd); V.rglow.setAttribute("stroke-width", f2(w * 4.4 * fl)); V.rcore.setAttribute("stroke-width", f2(w * 0.9)); V.rglow.setAttribute("stroke", heat > 0.35 ? "#ffb48a" : o.color || "#9fe6ff");
            V.rglow.setAttribute("opacity", 0.85); V.rcore.setAttribute("opacity", 1);
            // the mirror star on the shield
            const R0 = w * (9 + 3 * Math.sin(t * 40)); let sd = ""; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4 + 0.2, L0 = R0 * (k % 2 ? 0.55 : 1.4); sd += `M${f1(Tt[0] - Math.cos(a) * L0)},${f1(Tt[1] - Math.sin(a) * L0)}L${f1(Tt[0] + Math.cos(a) * L0)},${f1(Tt[1] + Math.sin(a) * L0)}`; }
            V.star.setAttribute("d", sd); V.star.setAttribute("stroke-width", f2(w * 0.7)); V.star.setAttribute("opacity", 1);
            V.flare.setAttribute("cx", f1(Tt[0])); V.flare.setAttribute("cy", f1(Tt[1])); V.flare.setAttribute("r", f1(w * 10 * fl)); V.flare.setAttribute("opacity", 1);
          } else { V.rglow.setAttribute("opacity", 0); V.rcore.setAttribute("opacity", 0); V.star.setAttribute("opacity", 0); V.flare.setAttribute("cx", f1(Tt[0])); V.flare.setAttribute("cy", f1(Tt[1])); V.flare.setAttribute("r", f1(w * 6 * fl)); V.flare.setAttribute("opacity", 1); }
        } else { for (const k of ["glow", "mid", "core", "rglow", "rcore", "muz", "star", "flare"]) V[k].setAttribute("opacity", 0); }
        // the emitter lens on his forearm
        const er = Math.max(1.4, 1.5 * hs), col = em === "red" ? hexLV("#ff9a5c", "#ff3a1a", heat) : em === "black" ? "#141618" : live ? "#ffffff" : "#9fe6ff";
        V.em.setAttribute("cx", f1(emP[0])); V.em.setAttribute("cy", f1(emP[1])); V.em.setAttribute("r", f1(er)); V.em.setAttribute("fill", col); V.em.setAttribute("stroke-width", f2(Math.max(0.6, 0.35 * hs))); V.em.setAttribute("opacity", 1);
        V.emG.setAttribute("cx", f1(emP[0])); V.emG.setAttribute("cy", f1(emP[1])); V.emG.setAttribute("r", f1(er * (em === "red" ? 5 + 2 * heat : 3.6))); V.emG.setAttribute("fill", em === "red" ? V.rd : V.gl);
        V.emG.setAttribute("opacity", f2(em === "black" ? 0 : em === "red" ? 0.55 + 0.4 * heat * (0.8 + 0.2 * Math.sin(t * 23)) : live ? 0.9 : 0.3));
        // the hit on his own forearm each pulse (bounce), the burn-out burst, the sparks pouring out through the skin
        const bAge = burn != null ? t - burn : -1;
        V.burnG.setAttribute("cx", f1(emP[0])); V.burnG.setAttribute("cy", f1(emP[1])); V.burnG.setAttribute("r", f1(er * 9 * clamp(bAge / 0.08, 0, 1))); V.burnG.setAttribute("opacity", f2(bAge >= 0 && bAge < 0.5 ? 1 - bAge / 0.5 : 0));
        let sd = "", sd2 = "", spitOn = false; const k = Math.max(0.8, hs * 0.7);
        if (bounce) for (const w2 of W) { if (w2[0] > t || w2[0] < bFrom || (burn != null && w2[0] >= burn)) continue; sd += sparkV(emP[0], emP[1], t - w2[0] - 0.04, 0.4, 10, k, "bh" + w2[0], null, null, 520); sd2 += sparkV(emP[0], emP[1], t - w2[0] - 0.05, 0.36, 4 + Math.round(6 * heat), k, "bo" + w2[0], null, null, 520); }
        if (burn != null) sd2 += sparkV(emP[0], emP[1], bAge, 0.7, 34, k * 1.4, "burn", null, null, 520);
        const spit = o.spit || (burn != null ? [[burn, burn + 2.6]] : []);
        for (const q of spit) { if (Array.isArray(q)) { sd += sprayV(emP[0], emP[1], t, q[0], q[1], 22, 0.55, 6, k, "sp" + q[0], -Math.PI / 2, 3.4, 600); sd2 += sprayV(emP[0], emP[1], t, q[0], q[1], 12, 0.45, 3, k, "so" + q[0], -Math.PI / 2, 3, 600); if (t >= q[0] && t < q[1]) spitOn = true; } else { sd += sparkV(emP[0], emP[1], t - q, 0.5, 18, k, "s1" + q, null, null, 520); if (t >= q && t < q + 0.3) spitOn = true; } }
        // firing after the burn: no beam, the sparks spit
        if (burnt) for (const w2 of W) if (t >= w2[0] && w2[0] >= burn && t < w2[0] + 0.5) sd += sparkV(emP[0], emP[1], t - w2[0], 0.45, 12, k, "f" + w2[0], A.cur.face > 0 ? 0 : Math.PI, 1.6, 400);
        if (spitOn && em === "black") { V.emG.setAttribute("fill", V.gl); V.emG.setAttribute("r", f1(er * (4 + 1.5 * Math.abs(Math.sin(t * 29))))); V.emG.setAttribute("opacity", 0.75); }
        V.sp.setAttribute("d", sd); V.sp.setAttribute("stroke-width", f2(Math.max(1.2, 1.1 * k))); V.sp.setAttribute("opacity", sd ? 1 : 0);
        V.sp2.setAttribute("d", sd2); V.sp2.setAttribute("stroke-width", f2(Math.max(1.1, 1.0 * k))); V.sp2.setAttribute("opacity", sd2 ? 1 : 0);
        V.smoke.forEach((e, j) => { if (!(bAge > 0) || bAge > 4) { e.setAttribute("opacity", 0); return; } const u = ((bAge * 0.5 + j / V.smoke.length) % 1), f = clamp(1 - bAge / 4, 0, 1); e.setAttribute("cx", f1(emP[0] + Math.sin(u * 5 + j) * 4 * k)); e.setAttribute("cy", f1(emP[1] - 46 * k * u)); e.setAttribute("r", f1((2.5 + 8 * u) * k)); e.setAttribute("opacity", f2(0.5 * (1 - u) * f)); });
      },
    };
    OBJ.arm_laser.times = (o) => ({ pulses: pulseWins(o).map((w) => w[0]), burn: o.burn ?? null });

    // ================================================================ shutter_drop — steel shutters dropping all at once (the lobby, "as if on cue")
    // { doors: ["<plates_meta door>", …] | "all" (every measured roll door of the plate, incl. the shot's own `stage.doors`), at, dur? (0.34 s
    //   to the floor), stagger? (0: all at once; s between doors), from? (1 = as painted), to? (0 = shut), bounce? (true: a small bounce at
    //   the floor), dust? (true: a dust puff along the floor line at the slam), sparks? (false), shake? (px: the curtain rattles after the
    //   slam), layer? / z? (as rolldoor) } — each door is the plate's own painted door (rolldoor `door`), so a measured roll door of any plate
    //   works; a door painted UP needs its `src.plate` twin painted DOWN (core guide "Doors that move").
    OBJ.shutter_drop = {
      make(g, o, id) {
        const S = o._stage, pm = S ? plateMeta(S.plate) : {}, sd = (S && S.shot && S.shot.stage && S.shot.stage.doors) || {};
        const all = { ...(pm.doors || {}), ...sd };
        const names = o.doors === "all" || o.doors == null ? Object.keys(all).filter((k) => all[k] && all[k].kind !== "leaf") : [].concat(o.doors).filter((k) => all[k]);
        const E = { subs: [], id: sidV(id) + "sd" }, defs = el("defs", {}, g);
        E.dust = softV(defs, E.id + "d", "#d6d2c8", "#a7a39a", 0.85);
        names.forEach((name, k) => {
          const at = (o.at ?? 0) + k * (o.stagger ?? 0), dur = o.dur ?? 0.34, from = o.from ?? 1, to = o.to ?? 0;
          const keys = [[0, from], [at, from]]; for (let q = 1; q <= 4; q++) keys.push([at + (dur * q) / 4, lerp(from, to, (q / 4) * (q / 4))]);
          if (o.bounce !== false) keys.push([at + dur + 0.06, to + 0.035 * (from - to)], [at + dur + 0.13, to]);
          const so = { type: "rolldoor", door: name, open: keys, shake: o.shake ? [[at + dur, 0.5, o.shake]] : undefined, layer: o.layer, z: o.z, _stage: S };
          const sg = el("g", {}, g), q = all[name].quad || [[0, 0], [0, 0], [0, 0], [0, 0]];
          E.subs.push({ o: so, E: OBJ.rolldoor.make(sg, so, `${id}r${k}`), at, dur, bot: [q[3], q[2]] });
        });
        E.puffs = el("g", {}, g); E.P = []; const r = RV("sd" + (o.id || id));
        for (const s of E.subs) for (let i = 0; i < 9; i++) E.P.push({ s, u: (i + 0.5) / 9 + (r() - 0.5) * 0.06, up: r(), dx: (r() - 0.5) * 2, e: el("circle", { fill: E.dust, opacity: 0 }, E.puffs) });
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g);
        return E;
      },
      draw(E, o, t, on, S) {
        for (const s of E.subs) OBJ.rolldoor.draw(s.E, s.o, t, on, S);
        let sd = "";
        for (const p of E.P) {
          const a = t - (p.s.at + p.s.dur), [L0, R0] = p.s.bot, x = lerp(L0[0], R0[0], p.u), y = lerp(L0[1], R0[1], p.u), wd = Math.hypot(R0[0] - L0[0], R0[1] - L0[1]);
          if (!on || o.dust === false || a < 0 || a > 1.6) { p.e.setAttribute("opacity", 0); continue; }
          const u = a / 1.6, rr = wd * (0.035 + 0.09 * Math.sqrt(u)) * (0.7 + 0.6 * p.up);
          p.e.setAttribute("cx", f1(x + p.dx * wd * 0.08 * Math.sqrt(u))); p.e.setAttribute("cy", f1(y - rr * 0.4 - wd * 0.03 * u * p.up)); p.e.setAttribute("r", f1(rr)); p.e.setAttribute("opacity", f2(0.75 * (1 - u)));
          if (o.sparks && p.u < 0.5 && a < 0.4) sd += sparkV(x, y, a, 0.4, 2, Math.max(0.5, wd / 300), "sds" + p.u, -Math.PI / 2, 2.4, 600);
        }
        E.sp.setAttribute("d", sd); E.sp.setAttribute("opacity", sd ? 1 : 0);
      },
    };
    OBJ.shutter_drop.times = (o) => ({ slam: (o.at ?? 0) + (o.dur ?? 0.34) });

    // ================================================================ floor_charge — the floor blows apart under his feet in a white flash
    // { x, y (the floor point under his feet), at, size? (1: the blast's radius ≈ 46 figure units at that depth), flash? (true: a white
    //   dome + rays and a full-frame white flash 0.3 s — no fireball), tiles? (16: white floor slabs thrown up, spinning, falling back),
    //   hole? (true: a jagged crater stays, its rim glowing hot → dark over 2 s), smoke? (true: white-grey smoke rolling up, lingering),
    //   tell? (false | s: a thin white line flickers along the floor seam that long before — the trap arming), tile? ("#eef1f2"), seed? }
    // The crater draws on the floor (under the actors); the burst, the slabs and the smoke over them. Throw him with his own steps:
    // `{ t: at, jolt: { lean: -16, dur: 0.2 } }` + `{ t: at + 0.02, go: { to, dur: 0.5, arc: 160 }, pose: "fall_back" }` (guide).
    OBJ.floor_charge = {
      make(g, o, id) {
        const S = o._stage, E = { id: sidV(id) + "fc" }, r = RV("fc" + (o.seed ?? o.id ?? id));
        const s = (S ? scaleAt(S.plate, o.y ?? 900, o.x ?? 960) : 4) * (o.size ?? 1); E.R = 46 * s; E.s = s;
        const defs = el("defs", {}, g); E.dk = softV(defs, E.id + "k", "#0b0c0d", "#2a2724", 0.95); E.hot = softV(defs, E.id + "h", "#fff2c8", "#ff7a2a", 0.9);
        E.crater = el("path", { fill: E.dk, stroke: INKV, "stroke-width": Math.max(1, 0.6 * s), "stroke-linejoin": "round", opacity: 0 }, g);
        E.rim = el("path", { fill: "none", "stroke-linejoin": "round", opacity: 0 }, g);
        E.cracks = el("path", { fill: "none", stroke: INKV, "stroke-linecap": "round", "stroke-width": Math.max(1, 0.5 * s), opacity: 0 }, g);
        E.tellP = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g);
        const top = (S && S.front) || g, G = (E.G = el("g", {}, top)), d2 = el("defs", {}, G);
        E.wg = softV(d2, E.id + "w", "#ffffff", "#e9f6ff", 1); E.sg = softV(d2, E.id + "s", "#e6e8e8", "#b8bcbe", 0.85);
        E.dome = el("ellipse", { fill: E.wg, opacity: 0 }, G); E.rays = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, G);
        E.ring = el("ellipse", { fill: "none", stroke: "#ffffff", opacity: 0 }, G);
        const nT = o.tiles ?? 16; E.tiles = Array.from({ length: nT }, () => ({ a: (r() - 0.5) * 2.6 - Math.PI / 2, v: 0.6 + 0.8 * r(), sp: (r() - 0.5) * 900, sz: 4 + 7 * r(), land: (r() - 0.5) * 2, dark: r() < 0.25, e: el("path", { d: "M-1,-0.6L1,-0.66L0.94,0.6L-0.96,0.64Z", fill: r() < 0.25 ? "#5d6368" : o.tile || "#eef1f2", stroke: INKV, "stroke-width": 0.14, opacity: 0 }, G) }));
        E.bits = el("path", { fill: "none", stroke: "#2a2d30", "stroke-linecap": "round", opacity: 0 }, G);
        E.sm = Array.from({ length: 12 }, (_, i) => ({ dx: (r() - 0.5) * 2, up: 0.4 + 0.6 * r(), ph: r(), e: el("circle", { fill: E.sg, opacity: 0 }, G) }));
        E.scr = screenSvgV(S, g); E.white = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#ffffff", opacity: 0 }, E.scr);
        // the crater outline (seeded jagged ellipse)
        const k = 14, pts = []; for (let i = 0; i < k; i++) { const a = (i / k) * 6.283, j = 0.78 + 0.32 * r(); pts.push([Math.cos(a) * j, Math.sin(a) * j * 0.34]); } E.cpts = pts;
        E.crk = Array.from({ length: 7 }, () => { const a = r() * 6.283; return [a, 1.1 + 0.9 * r()]; });
        return E;
      },
      draw(E, o, t, on) {
        const x = o.x ?? 960, y = o.y ?? 900, at = o.at ?? 0, a = t - at, R = E.R, s = E.s;
        const showC = on && o.hole !== false && a >= 0.02;
        E.crater.setAttribute("d", showC ? polyDV(E.cpts.map((q) => [x + q[0] * R, y + q[1] * R])) : ""); E.crater.setAttribute("opacity", showC ? 1 : 0);
        E.rim.setAttribute("d", showC ? polyDV(E.cpts.map((q) => [x + q[0] * R * 1.02, y + q[1] * R * 1.02])) : ""); E.rim.setAttribute("stroke", hexLV("#ffffff", "#ff7a2a", clamp(a / 0.6, 0, 1))); E.rim.setAttribute("stroke-width", f2(Math.max(1, 1.6 * s * clamp(1 - a / 2.2, 0.15, 1)))); E.rim.setAttribute("opacity", showC ? f2(clamp(1 - a / 2.4, 0, 1)) : 0);
        E.cracks.setAttribute("d", showC ? E.crk.map(([aa, l]) => `M${f1(x + Math.cos(aa) * R * 0.9)},${f1(y + Math.sin(aa) * R * 0.3)}L${f1(x + Math.cos(aa) * R * l * 1.25)},${f1(y + Math.sin(aa) * R * l * 0.42)}`).join("") : ""); E.cracks.setAttribute("opacity", showC ? 0.85 : 0);
        const tell = o.tell ? (typeof o.tell === "number" ? o.tell : 0.3) : 0, ta = t - (at - tell);
        E.tellP.setAttribute("d", `M${f1(x - R * 0.8)},${f1(y)}L${f1(x + R * 0.8)},${f1(y + R * 0.05)}`); E.tellP.setAttribute("stroke-width", f2(Math.max(1, 0.8 * s))); E.tellP.setAttribute("opacity", on && tell && ta >= 0 && a < 0 ? f2(Math.sin(ta * 60) > 0 ? 0.9 : 0.3) : 0);
        const live = on && a >= 0;
        // the white dome + rays (0–0.4 s), the floor ring
        const du = clamp(a / 0.12, 0, 1), dd = clamp(1 - (a - 0.12) / 0.4, 0, 1);
        E.dome.setAttribute("cx", f1(x)); E.dome.setAttribute("cy", f1(y - R * 0.5 * du)); E.dome.setAttribute("rx", f1(R * (0.4 + 2.2 * du))); E.dome.setAttribute("ry", f1(R * (0.3 + 1.9 * du))); E.dome.setAttribute("opacity", live && o.flash !== false ? f2(dd) : 0);
        let rd = ""; if (live && a < 0.35 && o.flash !== false) for (let i = 0; i < 14; i++) { const aa = -Math.PI * (0.05 + 0.9 * (i / 13)), L0 = R * (1.2 + 2.6 * du) * (i % 2 ? 0.7 : 1); rd += `M${f1(x + Math.cos(aa) * R * 0.4)},${f1(y - R * 0.3 + Math.sin(aa) * R * 0.4)}L${f1(x + Math.cos(aa) * L0)},${f1(y - R * 0.3 + Math.sin(aa) * L0)}`; }
        E.rays.setAttribute("d", rd); E.rays.setAttribute("stroke-width", f2(Math.max(1.5, 2.2 * s))); E.rays.setAttribute("opacity", rd ? f2(1 - a / 0.35) : 0);
        const ru = clamp(a / 0.7, 0, 1); E.ring.setAttribute("cx", f1(x)); E.ring.setAttribute("cy", f1(y)); E.ring.setAttribute("rx", f1(R * (0.6 + 3.4 * ru))); E.ring.setAttribute("ry", f1(R * (0.2 + 1.15 * ru))); E.ring.setAttribute("stroke-width", f2(Math.max(1, 3 * s * (1 - ru)))); E.ring.setAttribute("opacity", live && a < 0.7 ? f2(0.85 * (1 - ru)) : 0);
        E.white.setAttribute("opacity", live && o.flash !== false ? f2(a < 0.05 ? 0.95 : clamp(0.95 * (1 - (a - 0.05) / 0.3), 0, 1)) : 0); try { E.scr.style.opacity = live && a < 0.4 && o.flash !== false ? "1" : "0"; } catch (e) { /* validator */ }
        // the slabs
        const g0 = 1900 * s / 4;
        for (const q of E.tiles) {
          if (!live) { q.e.setAttribute("opacity", 0); continue; }
          const v = R * 9 * q.v, vx = Math.cos(q.a) * v, vy = Math.sin(q.a) * v, tl = (-2 * vy) / g0 + 0.05, u = Math.min(a, tl), px = x + vx * u, py = y - R * 0.2 + vy * u + 0.5 * g0 * u * u, rest = a >= tl;
          const fy = rest ? y + q.land * R * 0.5 * 0.34 + R * 0.1 : py, fx = rest ? x + vx * tl : px, rot = rest ? q.sp * tl * 0.2 : q.sp * u;
          q.e.setAttribute("transform", `translate(${f1(fx)},${f1(fy)}) rotate(${f1(rot)}) scale(${f2(q.sz * s)},${f2(q.sz * s * (rest ? 0.45 : 1))})`); q.e.setAttribute("opacity", 1);
        }
        let bd = ""; if (live && a < 1.2) bd = sparkV(x, y - R * 0.2, a, 1.2, 22, s * 0.9, "fcb" + (o.seed ?? ""), -Math.PI / 2, 2.6, 900 * s / 4);
        E.bits.setAttribute("d", bd); E.bits.setAttribute("stroke-width", f2(Math.max(1.2, 1.4 * s))); E.bits.setAttribute("opacity", bd ? 1 : 0);
        for (const m of E.sm) { if (!live || o.smoke === false || a > 5) { m.e.setAttribute("opacity", 0); continue; } const u = clamp(a / 5, 0, 1), rr = R * (0.5 + 1.6 * Math.sqrt(u)) * (0.6 + 0.6 * m.up); m.e.setAttribute("cx", f1(x + m.dx * R * (0.4 + 1.6 * Math.sqrt(u)))); m.e.setAttribute("cy", f1(y - R * 0.2 - R * 2.6 * m.up * Math.sqrt(u))); m.e.setAttribute("r", f1(rr)); m.e.setAttribute("opacity", f2(0.7 * clamp(a / 0.15, 0, 1) * (1 - u))); }
      },
    };
    OBJ.floor_charge.times = (o) => ({ blast: o.at ?? 0 });

    // ================================================================ cctv v13 — the security archive on ONE full-frame camera
    // New cctv fields (opt-in): archive?: { rate?: n | [[t, n], …] (the footage clock's speed: 21600 = a day in 4 s), playback?: true (an
    //   amber ▶ PLAYBACK / ▶▶ 6 H/S tag by the clock), bar?: true (an amber timeline + playhead along the bottom), from?, to? } — `date` rolls
    //   over the day as the clock passes midnight ("DAY 0" → "DAY 1"); grey?: true (the grey security-footage look: no colour, a cold grey
    //   cast); line?: true (one corner line "CAM 03 · LOBBY · DAY 0 20:31:07" bottom-left, ticking; `corner`: "bl" | "tl" | "tr" | "br").
    if (OBJ.cctv && !OBJ.cctv.__v13) {
      const c0 = OBJ.cctv;
      const integ = (rate, t) => { if (rate == null) return t; if (typeof rate === "number") return t * rate; const K = [...rate].sort((a, b) => a[0] - b[0]); let s = 0, prev = 0, r = 1; for (const [kt, kr] of K) { if (kt >= t) break; s += (Math.max(0, kt) - prev) * r; prev = Math.max(0, kt); r = kr; } return s + (t - prev) * r; };
      const clk = (base, sec) => { const m = /^(\d+):(\d+)(?::(\d+))?$/.exec(base || "00:00:00") || [0, 0, 0, 0]; let v = (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) + Math.floor(sec); const d = Math.floor(v / 86400); v = ((v % 86400) + 86400) % 86400; const p = (q) => String(q).padStart(2, "0"); return { txt: `${p(Math.floor(v / 3600))}:${p(Math.floor(v / 60) % 60)}:${p(v % 60)}`, d }; };
      const isV = (o) => !!(o.archive || o.grey || o.line);
      const o2Of = (o) => { if (o._v13o) return o._v13o; const o2 = { ...o }; if (o.grey) { if (o.sat == null) o2.sat = 0.02; if (o.tint == null) o2.tint = "#8f989c"; if (o.tintAlpha == null) o2.tintAlpha = 0.12; } Object.defineProperty(o, "_v13o", { value: o2, enumerable: false, configurable: true }); return o2; };
      OBJ.cctv = {
        ...c0,
        make: (g, o, id) => {
          if (!isV(o)) return c0.make(g, o, id);
          const o2 = o2Of(o), E = c0.make(g, o2, id), fs = 1.92 * (o.size ?? 1.15);
          E.v13 = { fs };
          if (o.archive) {
            const A = o.archive;
            E.v13.tag = el("text", { "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": f1(14 * fs), fill: "#ffb43a", "text-anchor": "end", x: f1(1920 - 10 * fs), y: f1(44 * fs) }, E.G);
            if (A.bar !== false) { const by = 1080 - 34 * fs; E.v13.bar = el("rect", { x: f1(20 * fs), y: f1(by), width: f1(1920 - 40 * fs), height: f1(4 * fs), rx: f1(2 * fs), fill: "#2a3640", opacity: 0.85 }, E.G); E.v13.fill = el("rect", { x: f1(20 * fs), y: f1(by), width: 0, height: f1(4 * fs), rx: f1(2 * fs), fill: "#ffb43a" }, E.G); E.v13.head = el("circle", { cx: f1(20 * fs), cy: f1(by + 2 * fs), r: f1(6 * fs), fill: "#ffd78a", stroke: "#0a0f13", "stroke-width": f1(2 * fs) }, E.G); }
          }
          return E;
        },
        draw: (E, o, t, on, S) => {
          if (!E || !E.v13) return c0.draw(E, o, t, on, S);
          const o2 = o2Of(o); c0.draw(E, o2, t, on, S);
          if (!on) return;
          const A = o.archive || {}, sec = integ(A.rate, t), C = clk(o.clock || "00:00:00", sec);
          const day = o.date != null ? String(o.date).replace(/(\d+)\s*$/, (m0, n) => String(+n + C.d)) : null, clock = `${day ? day + " " : ""}${C.txt}`;
          const label = `CAM ${String(o.cam ?? 1).padStart(2, "0")} · ${o.label || "CAM"}`;
          if (o.line) { const cn = o.corner || "bl", fs = E.v13.fs; E.L.ts.textContent = ""; E.L.lab.textContent = `${label} · ${clock}`; if (cn !== "bl") { E.L.lab.setAttribute("text-anchor", cn.endsWith("r") ? "end" : "start"); E.L.lab.setAttribute("x", f1(cn.endsWith("r") ? 1920 - 10 * fs : 10 * fs)); E.L.lab.setAttribute("y", f1(cn.startsWith("t") ? 44 * fs : 1080 - 10 * fs)); } }
          else E.L.ts.textContent = clock;
          if (E.v13.tag) { const rt = typeof A.rate === "number" ? A.rate : stepV(A.rate, t, 1); E.v13.tag.textContent = A.playback === false ? "" : rt > 1.5 ? `▶▶ ${rt >= 3600 ? Math.round(rt / 3600) + " H/S" : rt >= 120 ? Math.round(rt / 60) + " MIN/S" : "×" + Math.round(rt)}` : "▶ PLAYBACK"; E.v13.tag.setAttribute("opacity", rt > 1.5 ? ((t * 4) % 1 < 0.5 ? 1 : 0.45) : 1); }
          if (E.v13.bar) { const span = Math.max(1, (A.to ?? Math.max(60, sec + 30)) - (A.from ?? 0)), u = clamp((sec - (A.from ?? 0)) / span, 0, 1), W0 = 1920 - 40 * E.v13.fs, x0 = 20 * E.v13.fs; E.v13.fill.setAttribute("width", f1(W0 * u)); E.v13.head.setAttribute("cx", f1(x0 + W0 * u)); }
        },
      };
      Object.defineProperty(OBJ.cctv, "__v13", { value: true, enumerable: false });
    }

    // ================================================================ valve_amp — the lecture theatres' old valve amplifier
    // { x, y (the floor point under its front), s? (px per unit; default the plate scale at y), face? (1), lit? (0: the valves glow from t;
    //   false = cold), switch?: t (the big switch thrown: the lever flips up, a spark, the valves flare, the meter needle slams over),
    //   howl?: [[t0, t1], …] (the valves pulse with the siren; default switch → end), crushed?: true | t (from t: the case smashed flat,
    //   the valves in pieces — glass on the floor, no glow), smoke? (with crushed: a thin wisp), z?, layer: "actors" }
    // Points for rope / cable ends (`{ obj: "<id>", pt }`): "input" (the front jack: charge_cable `audio`), "out" (the speaker terminals at
    //   its side), "power" (the mains lead at the back), "switch", "top". ≈ 52 × 30 units (a figure is 100): a waist-high box on the floor.
    const AMP = { W: 52, H: 22, D: 12, input: [-19, -8], out: [26, -12], power: [-26, -14], sw: [17, -9], top: [0, -30] };
    const ampS = (o, S) => o.s || (S ? scaleAt(S.plate, o.y ?? 900, o.x ?? 960) : 4);
    const crushAt = (o) => (o.crushed === true ? -1e9 : typeof o.crushed === "number" ? o.crushed : null);
    OBJ.valve_amp = {
      point(E, o, name, t, S) { const s = ampS(o, S), f = o.face || 1, c = crushAt(o), cr = c != null && t >= c, q = name === "input" ? AMP.input : name === "out" ? AMP.out : name === "power" ? AMP.power : name === "switch" ? AMP.sw : name === "top" ? AMP.top : Array.isArray(name) ? name : null; if (!q) return null; return [(o.x ?? 960) + f * q[0] * s, (o.y ?? 900) + q[1] * s * (cr ? 0.5 : 1)]; },
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidV(id) + "va" }, G = E.G, r = RV("va" + (o.seed ?? o.id ?? id)), defs = el("defs", {}, G);
        E.vg = softV(defs, E.id + "v", "#fff2c8", "#ff9a3a", 1);
        E.body = el("g", {}, G);
        const W = AMP.W, H = AMP.H, D = AMP.D, wood = o.color || "#6b4426", P = (d, a) => el("path", { d, "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, E.body);
        // the wooden case: front, top face (depth), side; the graphite front plate
        P(`M${-W / 2},0 L${W / 2},0 L${W / 2},${-H} L${-W / 2},${-H} Z`, { fill: wood, stroke: INKV, "stroke-width": 1.1 });
        P(`M${-W / 2},${-H} L${-W / 2 + D * 0.5},${-H - D * 0.45} L${W / 2 + D * 0.5},${-H - D * 0.45} L${W / 2},${-H} Z`, { fill: shadeCol15(wood, 1.18), stroke: INKV, "stroke-width": 1.1 });
        P(`M${W / 2},0 L${W / 2 + D * 0.5},${-D * 0.45} L${W / 2 + D * 0.5},${-H - D * 0.45} L${W / 2},${-H} Z`, { fill: shadeCol15(wood, 0.78), stroke: INKV, "stroke-width": 1.1 });
        P(`M${-W / 2 + 2.4},-2.4 L${W / 2 - 2.4},-2.4 L${W / 2 - 2.4},${-H + 2.6} L${-W / 2 + 2.4},${-H + 2.6} Z`, { fill: "#2c3034", stroke: INKV, "stroke-width": 0.7 });
        P(`M${-W / 2 + 1},-0.8 L${-W / 2 + 1},${-H + 1}M${W / 2 - 1},-0.8 L${W / 2 - 1},${-H + 1}`, { fill: "none", stroke: shadeCol15(wood, 0.7), "stroke-width": 0.5 }); // grain
        // knobs, the VU meter, the input jack, the pilot lamp
        for (const kx of [-6, 1, 8]) { el("circle", { cx: kx, cy: -8, r: 2.1, fill: "#1b1d20", stroke: INKV, "stroke-width": 0.5 }, E.body); el("path", { d: `M${kx},-8 L${kx + 1.2},-9.6`, stroke: "#c9cdd1", "stroke-width": 0.5 }, E.body); }
        el("rect", { x: -14, y: -19.5, width: 14, height: 8, rx: 1, fill: "#efe6cc", stroke: INKV, "stroke-width": 0.6 }, E.body);
        el("path", { d: "M-12.5,-13.6 Q-7,-18 -1.5,-13.6", fill: "none", stroke: "#7a6a4a", "stroke-width": 0.4 }, E.body);
        E.needle = el("path", { stroke: "#b8241c", "stroke-width": 0.5, "stroke-linecap": "round" }, E.body);
        el("circle", { cx: AMP.input[0], cy: AMP.input[1], r: 1.6, fill: "#c9cdd1", stroke: INKV, "stroke-width": 0.5 }, E.body); el("circle", { cx: AMP.input[0], cy: AMP.input[1], r: 0.7, fill: "#0b0c0d" }, E.body);
        E.lamp = el("circle", { cx: 8, cy: -16, r: 1.2, fill: "#5a2a1a", stroke: INKV, "stroke-width": 0.4 }, E.body); E.lampG = el("circle", { cx: 8, cy: -16, r: 3.4, fill: E.vg, opacity: 0 }, E.body);
        // the big switch: a chrome plate and a black lever
        el("rect", { x: 13.5, y: -14, width: 7, height: 10, rx: 0.8, fill: "#c9cdd1", stroke: INKV, "stroke-width": 0.6 }, E.body);
        E.lever = el("path", { fill: "#1b1d20", stroke: INKV, "stroke-width": 0.5, "stroke-linejoin": "round" }, E.body);
        // the valves on the top face (glass bulbs, glowing filaments) + two black transformers
        E.valves = [-17, -10, -3, 4].map((vx, i) => { const vy = -H - D * 0.2, h = 9 + (i % 2) * 2, Gv = el("g", {}, E.body);
          const glow = el("ellipse", { cx: vx, cy: vy - h * 0.5, rx: 4.6, ry: h * 0.75, fill: E.vg, opacity: 0 }, Gv);
          const glass = el("path", { d: `M${vx - 2},${vy} L${vx - 2},${vy - h + 2} Q${vx - 2},${vy - h - 1} ${vx},${vy - h - 1} Q${vx + 2},${vy - h - 1} ${vx + 2},${vy - h + 2} L${vx + 2},${vy} Z`, fill: "#dfeef3", "fill-opacity": 0.45, stroke: INKV, "stroke-width": 0.6 }, Gv);
          const fil = el("path", { d: `M${vx - 0.8},${vy - 1} L${vx - 0.8},${vy - h + 3} L${vx + 0.8},${vy - h + 3} L${vx + 0.8},${vy - 1}`, fill: "none", stroke: "#ff9a3a", "stroke-width": 0.5, opacity: 0.2 }, Gv);
          el("rect", { x: vx - 2.6, y: vy - 1.4, width: 5.2, height: 1.6, fill: "#1b1d20", stroke: INKV, "stroke-width": 0.4 }, Gv);
          return { g: Gv, glow, glass, fil, vx, vy, h }; });
        for (const [tx, tw] of [[12, 8], [22, 6]]) el("path", { d: `M${tx - tw / 2},${-H - D * 0.2} L${tx - tw / 2},${-H - D * 0.2 - 6} L${tx + tw / 2},${-H - D * 0.2 - 6} L${tx + tw / 2},${-H - D * 0.2} Z`, fill: "#1f2226", stroke: INKV, "stroke-width": 0.6 }, E.body);
        // crushed: the flattened case, broken valve stumps, glass on the floor, splinters
        E.crush = el("g", { opacity: 0 }, G);
        const C = (d, a) => el("path", { d, "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, E.crush);
        C(`M${-W / 2 - 2},0 L${W / 2 + 3},0 L${W / 2 + 1},-8 L${W / 4},-11 L${2},-9 L${-W / 4},-12 L${-W / 2},-8 Z`, { fill: wood, stroke: INKV, "stroke-width": 1.1 });
        C(`M${-W / 2 + 3},-2 L${W / 2 - 2},-2 L${W / 2 - 3},-7 L${-W / 2 + 4},-7.5 Z`, { fill: "#2c3034", stroke: INKV, "stroke-width": 0.7 });
        C(`M${-W / 4},-12 L${-W / 4 + 3},-6 M${W / 4},-11 L${W / 4 - 2},-5 M${-6},-9 L${-3},-4`, { fill: "none", stroke: INKV, "stroke-width": 0.8 });
        C("M-13,-7.2 L-2,-7.6 L-2.4,-3 L-12.6,-2.8 Z", { fill: "#efe6cc", stroke: INKV, "stroke-width": 0.6 }); C("M-11,-6.6 L-6,-4 L-4.6,-6.8 M-8,-7.4 L-9.6,-3.2", { fill: "none", stroke: INKV, "stroke-width": 0.35 });
        for (const kx of [6, 12]) { el("circle", { cx: kx, cy: -4.6, r: 1.7, fill: "#1b1d20", stroke: INKV, "stroke-width": 0.5 }, E.crush); }
        C(`M${W / 2 - 6},-6 l3,-5 l2,1 l-2.6,5 Z`, { fill: "#1b1d20", stroke: INKV, "stroke-width": 0.5 }); // the bent switch lever
        for (const vx of [-17, -10, -3, 4]) C(`M${vx - 2},-10 L${vx - 1.6},-13 L${vx - 0.4},-11.6 L${vx + 0.6},-14 L${vx + 1.4},-11.8 L${vx + 2},-10 Z`, { fill: "#dfeef3", "fill-opacity": 0.5, stroke: INKV, "stroke-width": 0.5 });
        for (let i = 0; i < 16; i++) { const x0 = (r() - 0.5) * (W + 30), y0 = r() * 4 - 1, s0 = 0.8 + 1.6 * r(), a = r() * 6.28; C(`M${f2(x0)},${f2(y0)} l${f2(Math.cos(a) * s0)},${f2(Math.sin(a) * s0 * 0.5)} l${f2(Math.cos(a + 2) * s0 * 0.8)},${f2(Math.sin(a + 2) * s0 * 0.4)} Z`, { fill: "#e6f2f6", "fill-opacity": 0.8, stroke: INKV, "stroke-width": 0.25 }); }
        for (let i = 0; i < 5; i++) { const x0 = (r() - 0.5) * W, a = (r() - 0.5) * 1.2; C(`M${f2(x0)},${f2(-1)} l${f2(Math.cos(a) * 7)},${f2(Math.sin(a) * 2 - 0.5)}`, { fill: "none", stroke: shadeCol15(wood, 0.8), "stroke-width": 1.1 }); }
        E.sm = Array.from({ length: 5 }, () => el("circle", { fill: "#9a9a96", opacity: 0 }, G));
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-linecap": "round", opacity: 0 }, G);
        return E;
      },
      draw(E, o, t, on, S) {
        const s = ampS(o, S), f = o.face || 1, x = o.x ?? 960, y = o.y ?? 900;
        E.G.setAttribute("transform", `translate(${f1(x)},${f1(y)}) scale(${f3(f * s)},${f3(s)})`); E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const c = crushAt(o), cr = c != null && t >= c;
        E.body.setAttribute("opacity", cr ? 0 : 1); E.crush.setAttribute("opacity", cr ? 1 : 0);
        const lit = o.lit === false ? false : t >= (o.lit ?? 0), sw = o.switch, sa = sw != null ? t - sw : -1, thrown = sa >= 0;
        const howl = o.howl ? winV(o.howl, t) : thrown;
        // the lever: down (off) → up (on) in 0.12 s
        const lu = thrown ? smV(clamp(sa / 0.12, 0, 1)) : 0, la = lerp(35, -35, lu) * D2R, px0 = 17, py0 = -9;
        E.lever.setAttribute("d", `M${f2(px0 - 1)},${f2(py0)} L${f2(px0 + Math.sin(la) * 9 - 0.9)},${f2(py0 - Math.cos(la) * 9)} L${f2(px0 + Math.sin(la) * 9 + 0.9)},${f2(py0 - Math.cos(la) * 9)} L${f2(px0 + 1)},${f2(py0)} Z`);
        E.lever.setAttribute("transform", f < 0 ? "" : "");
        // the needle
        const nv = lit ? (howl ? 0.75 + 0.22 * Math.sin(t * 23) * Math.sin(t * 7.1) : 0.12 + 0.03 * Math.sin(t * 2)) : 0, na = lerp(-55, 55, clamp(nv, 0, 1)) * D2R;
        E.needle.setAttribute("d", `M-7,-12 L${f2(-7 + Math.sin(na) * 6)},${f2(-12 - Math.cos(na) * 6)}`);
        // the valves: a warm idle glow; a flare at the switch; pulsing with the howl
        const flare = thrown && sa < 0.3 ? 1 - sa / 0.3 : 0;
        E.valves.forEach((v, i) => { const k = lit ? (howl ? 0.6 + 0.4 * Math.abs(Math.sin(t * 9 + i * 1.3)) : 0.45 + 0.05 * Math.sin(t * 3 + i)) : 0; v.glow.setAttribute("opacity", f2(Math.min(1, k * 0.85 + flare))); v.fil.setAttribute("opacity", f2(lit ? 0.6 + 0.4 * k : 0.15)); v.fil.setAttribute("stroke", howl ? "#ffe0a0" : "#ff9a3a"); });
        E.lamp.setAttribute("fill", lit ? "#ff7a3a" : "#5a2a1a"); E.lampG.setAttribute("opacity", lit ? 0.7 : 0);
        let sd = ""; if (thrown && sa < 0.45) sd = sparkV(px0, py0 - 4, sa, 0.45, 9, 0.08, "vasw" + (o.id || ""), -Math.PI / 2, 2.4, 60);
        if (c != null && cr && t - c < 0.6) sd += sparkV(0, -10, t - c, 0.6, 14, 0.1, "vacr" + (o.id || ""), -Math.PI / 2, 2.8, 60);
        E.sp.setAttribute("d", sd); E.sp.setAttribute("stroke-width", f2(0.5)); E.sp.setAttribute("opacity", sd ? 1 : 0); E.sp.setAttribute("transform", "");
        E.sm.forEach((e, i) => { if (!(cr && o.smoke !== false) || t - c > 8) { e.setAttribute("opacity", 0); return; } const u = ((t * 0.35 + i / E.sm.length) % 1); e.setAttribute("cx", f1(Math.sin(u * 5 + i) * 3)); e.setAttribute("cy", f1(-10 - u * 34)); e.setAttribute("r", f1(2 + 6 * u)); e.setAttribute("opacity", f2(0.35 * (1 - u) * clamp(1 - (t - c) / 8, 0, 1))); });
      },
    };

    // ================================================================ speaker_cabinet — a wooden speaker cabinet the size of a wardrobe
    // { x, y (the floor point under its front), s? (px per unit; default the plate scale), face? (1: its side shows on the right), size? (1;
    //   ≈ 46 × 96 units: as tall as a man), howl?: t | [[t0, t1], …] (his voice out of it as a siren: the cone pumps, sound rings roll out of
    //   it, the cabinet shudders, dust shakes off the front), power? (1: how hard), rings? (true), ringColor? ("#f2f6ff"), grille? (false: the
    //   bare cones show; true = a cloth grille over them), tilt? (deg: knocked over / leaning), z?, layer: "actors" }
    // Points: "in" (the speaker terminals low on its side: the cable from the amp's "out"), "cone", "top".
    const CAB = { W: 46, H: 96, D: 16 };
    const cabS = (o, S) => (o.s || (S ? scaleAt(S.plate, o.y ?? 900, o.x ?? 960) : 4)) * (o.size ?? 1);
    const howlOn = (o, t) => (o.howl == null ? false : typeof o.howl === "number" ? t >= o.howl : winV(o.howl, t));
    OBJ.speaker_cabinet = {
      point(E, o, name, t, S) { const s = cabS(o, S), f = o.face || 1, q = name === "in" ? [CAB.W / 2 + CAB.D * 0.25, -8] : name === "cone" ? [0, -54] : name === "top" ? [0, -CAB.H] : Array.isArray(name) ? name : null; if (!q) return null; return [(o.x ?? 960) + f * q[0] * s, (o.y ?? 900) + q[1] * s]; },
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidV(id) + "sc" }, G = E.G, W = CAB.W, H = CAB.H, D = CAB.D, wood = o.color || "#7a4e2c";
        E.box = el("g", {}, G);
        const P = (d, a, p = E.box) => el("path", { d, "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, p);
        P(`M${W / 2},0 L${W / 2 + D * 0.5},${-D * 0.4} L${W / 2 + D * 0.5},${-H - D * 0.4} L${W / 2},${-H} Z`, { fill: shadeCol15(wood, 0.74), stroke: INKV, "stroke-width": 1.2 });
        P(`M${-W / 2},${-H} L${-W / 2 + D * 0.5},${-H - D * 0.4} L${W / 2 + D * 0.5},${-H - D * 0.4} L${W / 2},${-H} Z`, { fill: shadeCol15(wood, 1.15), stroke: INKV, "stroke-width": 1.2 });
        P(`M${-W / 2},0 L${W / 2},0 L${W / 2},${-H} L${-W / 2},${-H} Z`, { fill: wood, stroke: INKV, "stroke-width": 1.2 });
        P(`M${-W / 2 + 3},-3 L${W / 2 - 3},-3 L${W / 2 - 3},${-H + 3} L${-W / 2 + 3},${-H + 3} Z`, { fill: o.grille ? "#3b3631" : shadeCol15(wood, 0.62), stroke: INKV, "stroke-width": 0.7 });
        P(`M${-W / 2 + 1.4},-1 L${-W / 2 + 1.4},${-H + 1}M${W / 2 + D * 0.25},${-D * 0.2 - 4} L${W / 2 + D * 0.25},${-H}`, { fill: "none", stroke: shadeCol15(wood, 0.66), "stroke-width": 0.5 });
        el("circle", { cx: W / 2 + D * 0.25, cy: -8, r: 1.3, fill: "#c9a24a", stroke: INKV, "stroke-width": 0.4 }, E.box);
        el("rect", { x: -W / 2 + 4, y: -2.4, width: 6, height: 2.4, fill: "#2b2420" }, E.box); el("rect", { x: W / 2 - 10, y: -2.4, width: 6, height: 2.4, fill: "#2b2420" }, E.box);
        // the big cone + the horn above it (bare); the cone's rings move with the howl
        E.coneG = el("g", {}, E.box);
        E.cone = [15.5, 12, 8.5, 5.2].map((rr, i) => el("circle", { cx: 0, cy: -46, r: rr, fill: ["#2a2622", "#d8cbb0", "#cdbd9e", "#c2b08c"][i], stroke: INKV, "stroke-width": i ? 0.45 : 0.9 }, E.coneG));
        E.cap = el("circle", { cx: 0, cy: -46, r: 2.6, fill: "#2c2824", stroke: INKV, "stroke-width": 0.5 }, E.coneG);
        el("path", { d: "M-11,-80 L11,-80 L7,-72 L-7,-72 Z", fill: "#2a2622", stroke: INKV, "stroke-width": 0.8 }, E.box);
        el("path", { d: "M-4,-77 L4,-77 L3,-74 L-3,-74 Z", fill: "#14110f", stroke: "none" }, E.box);
        el("circle", { cx: 0, cy: -22, r: 6, fill: "#2a2622", stroke: INKV, "stroke-width": 0.6 }, E.box); el("circle", { cx: 0, cy: -22, r: 2, fill: "#14110f" }, E.box);
        if (o.grille) { let d = ""; for (let yy = -H + 5; yy < -4; yy += 2.6) d += `M${-W / 2 + 4},${yy} L${W / 2 - 4},${yy}`; P(d, { fill: "none", stroke: "#4b4540", "stroke-width": 0.4, opacity: 0.8 }); E.coneG.setAttribute("opacity", 0.18); }
        E.rings = Array.from({ length: 5 }, () => el("path", { fill: "none", stroke: o.ringColor || "#f2f6ff", "stroke-linecap": "round", opacity: 0 }, G));
        E.dust = Array.from({ length: 8 }, () => el("circle", { fill: "#d8cfbe", opacity: 0 }, G));
        return E;
      },
      draw(E, o, t, on, S) {
        const s = cabS(o, S), f = o.face || 1, x = o.x ?? 960, y = o.y ?? 900, hw = howlOn(o, t), pw = o.power ?? 1;
        const j = hw ? [Math.sin(t * 71) * 0.35 * pw, Math.cos(t * 59) * 0.22 * pw] : [0, 0];
        E.G.setAttribute("transform", `translate(${f1(x + j[0] * s)},${f1(y + j[1] * s)}) rotate(${f1(o.tilt || 0)}) scale(${f3(f * s)},${f3(s)})`); E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        // the cone pumps: the inner rings swell and drop at the siren's pitch (+ a slow sweep, as a siren rises and falls)
        const sweep = 0.5 + 0.5 * Math.sin(t * 2.4), pump = hw ? (Math.sin(t * (60 + 40 * sweep)) * 0.5 + 0.5) * pw : 0;
        E.cone.forEach((c, i) => { if (!i) return; c.setAttribute("r", f2([15.5, 12, 8.5, 5.2][i] * (1 + 0.07 * pump * (i / 3)))); });
        E.cap.setAttribute("r", f2(2.6 * (1 + 0.25 * pump)));
        E.rings.forEach((p, k) => {
          if (!hw || o.rings === false) { p.setAttribute("opacity", 0); return; }
          const per = 0.55, age = ((t + k * per / E.rings.length) % per) / per, R = 18 + 70 * age, a0 = -62 * D2R, a1 = 62 * D2R;
          let d = ""; for (const sg of [-1, 1]) { const cx = 0, cy = -46; d += `M${f1(cx + sg * R * Math.cos(a0))},${f1(cy + R * Math.sin(a0))}A${f1(R)},${f1(R)} 0 0 ${sg > 0 ? 1 : 0} ${f1(cx + sg * R * Math.cos(a1))},${f1(cy + R * Math.sin(a1))}`; }
          p.setAttribute("d", d); p.setAttribute("stroke-width", f2((3.2 - 2 * age) * (0.7 + 0.3 * pw))); p.setAttribute("opacity", f2(0.85 * (1 - age) * Math.min(1, pw)));
        });
        E.dust.forEach((e, i) => { if (!hw) { e.setAttribute("opacity", 0); return; } const u = ((t * 0.9 + i / E.dust.length) % 1), x0 = (((i * 37) % 40) - 20); e.setAttribute("cx", f1(x0 + Math.sin(u * 6 + i) * 2)); e.setAttribute("cy", f1(-80 + 70 * u + (i % 3) * 6)); e.setAttribute("r", f2(0.6 + 0.5 * (i % 2))); e.setAttribute("opacity", f2(0.55 * Math.sin(Math.PI * u))); });
      },
    };

    // ================================================================ charge_cable `audio: true` — the amplifier's input lead in his rib port
    // { type: "charge_cable", actor, audio: true, to: { obj: "<amp id>", pt: "input" } | [x, y], flow?: [[t0, t1]] (white pulses running OUT
    //   of him along the lead: his voice going into the amp), jack? (true: a chrome jack plug at the amp end), + charge_cable's other fields }
    //   — one thin black lead (not the copper pair), a small black plug at his ribs.
    if (OBJ.charge_cable && !OBJ.charge_cable.__v13) {
      const cc0 = OBJ.charge_cable;
      const leadO = (o, S) => { const A = S && S.actors[o.actor], hs = hsV(A); return { ...o, pair: false, clamp: false, w: o.w ?? Math.max(1.1, 1.05 * hs), color: o.color || "#121314" }; };
      OBJ.charge_cable = {
        ...cc0,
        make: (g, o, id) => {
          if (!o.audio) return cc0.make(g, o, id);
          const S0 = o._stage; if (S0 && S0.front && o.front !== false && g.parentNode !== S0.front) S0.front.appendChild(g); // the jack is on the amp's front: the lead lies over it
          const E = cc0.make(g, { ...o, pair: false }, id);
          E.v13 = { jack: el("path", { fill: "#c9cdd1", stroke: INKV, "stroke-linejoin": "round", opacity: 0 }, g), sleeve: el("path", { fill: "#1b1d20", stroke: INKV, "stroke-linejoin": "round", opacity: 0 }, g) };
          return E;
        },
        draw: (E, o, t, on, S) => {
          if (!E || !E.v13) return cc0.draw(E, o, t, on, S);
          const o2 = leadO(o, S); cc0.draw(E, o2, t, on, S);
          const A = S && S.actors[o.actor], T0 = on && A && A.cur && !A.cur.hidden ? ptE13(S, o.to, t) : null;
          if (!T0 || o.jack === false) { E.v13.jack.setAttribute("opacity", 0); E.v13.sleeve.setAttribute("opacity", 0); return; }
          const ch = actPtV(S, o.actor, "chest") || [T0[0] - 100, T0[1] - 40], m = [(ch[0] + T0[0]) / 2, Math.max(ch[1], T0[1]) + (o.sag ?? 40)], dv = nrm2([T0[0] - m[0], T0[1] - m[1]]), nv = [-dv[1], dv[0]], k = o2.w;
          const q = (a, b) => `${f1(T0[0] - dv[0] * a + nv[0] * b)},${f1(T0[1] - dv[1] * a + nv[1] * b)}`;
          E.v13.jack.setAttribute("d", `M${q(0, -k * 0.5)}L${q(-k * 2.2, -k * 0.35)}L${q(-k * 2.2, k * 0.35)}L${q(0, k * 0.5)}Z`); E.v13.jack.setAttribute("stroke-width", f2(Math.max(0.4, k * 0.25))); E.v13.jack.setAttribute("opacity", 1);
          E.v13.sleeve.setAttribute("d", `M${q(0, -k * 1.1)}L${q(k * 4, -k * 0.9)}L${q(k * 4, k * 0.9)}L${q(0, k * 1.1)}Z`); E.v13.sleeve.setAttribute("stroke-width", f2(Math.max(0.4, k * 0.25))); E.v13.sleeve.setAttribute("opacity", 1);
        },
      };
      Object.defineProperty(OBJ.charge_cable, "__v13", { value: true, enumerable: false });
    }
    const ptE13 = (S, v, t) => { if (!v) return null; if (typeof v[0] === "number") return v; if (Array.isArray(v)) return kPV(v, t, null); if (v.actor) { const A = S.actors[v.actor]; if (v.hand != null && A && A.handPx) return A.handPx[v.hand]; return actPtV(S, v.actor, v.pt || "chest"); } if (v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t); return null; };
  }
  // ---- H2-SP01 engine pass v13 END (stage)