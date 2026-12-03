  // ================================================================ H2-E043 ENGINE PASS A · 3. rope throw, rescue pole, boat searchlight (stage, no motion level, 2026-12-04)
  // guide/boats.md "H2-E043 pass A — ship + crowd". OPT-IN keys only.
  //   actor step `rope_throw: { target: "<actor>", at?: "ankles" (default) | "gun" | "wrist" | "neck", flight? (0.5 s), yank? (s after the step, default
  //     release + flight + 0.35), result?: "trip" | "disarm" | null, to?: [x, y] (where a wrenched-off gun lands; default at the thrower's feet), fire?:
  //     true (the gun goes off at the sky on the yank), color? ("#d8c08a") }` — the thrower winds up and throws (throw_wind / throw_release written
  //     unless it has poses there), the loop flies spinning and closes on the body point / the barrel with a wrap, the line stays in the thrower's hand
  //     (sagging, taut on the yank: lean_pull). trip = the feet yanked out (`down: back` + a slide toward the thrower); disarm = the arms flung up, the gun
  //     torn out of the hands, flying to `to` and lying there (the target's prop → null).
  //   haul key `pole: true | "boat_hook" | { by?: "<actor>" (who holds it; default the hauler), dur? (1.6 s: the tow), to?: [x, y] (where the swimmer is
  //     towed to; default under the hauler's reach) }` — phase 0: the pole reaches out, its hook takes the hauled one's collar, the swimmer is towed
  //     along it to the boat; the normal haul then starts at t + dur (the haul step is moved there).
  //   boat key `searchlight: true | [[t0, t1]] | { at?: [bx, by, bz] (boat units; default the roof lamp), aim?: [x, y] | [[t, [x, y]], …], on?: [[t0, t1]],
  //     m? (28 m), angle? (11 deg), color? ("#fff4d6"), haze? (0.2) }` on any boat — a lamp on the cabin roof and a beam that rides the boat as it bobs
  //     (a real `light_beam` in a dark shot, a soft visible cone in every shot).
  {
    const hidC = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const fC = (v) => (Math.round(v * 10) / 10).toString();
    const PC = (p) => `${fC(p[0])},${fC(p[1])}`;
    const jpx = (A, p) => { const c = A.cur, s = A.hsNow || (c && (c.sNow || 1) * (A.spec.height || 1)) || 1; return c && p ? [c.x + (c.face || 1) * p[0] * s, c.y + p[1] * s] : null; };
    const figH = (S, A, t) => { const p = posBefore(A, t); return 100 * scaleAt(S.plate, p[1], p[0]) * (A.spec.height || 1); };
    const propAtC = (A, t) => { let p = A.prop ?? null; for (const s of A.do || []) { if (s.t > t + 1e-6) break; if (s.prop !== undefined) p = s.prop; } return p; };
    const evC = [];

    // ================================================================ rope_throw
    function ptOf(A, at) {
      const J = A.J; if (!J || !A.cur) return null;
      if (at === "neck") return jpx(A, J.neck);
      if (at === "wrist") return jpx(A, J.hand[1]);
      if (at === "gun") { const h = J.hand[1], e = J.elbow[1], d = [h[0] - e[0], h[1] - e[1]], l = Math.hypot(d[0], d[1]) || 1; return jpx(A, [h[0] + (d[0] / l) * 13, h[1] + (d[1] / l) * 13]); }
      return jpx(A, [(J.foot[0][0] + J.foot[1][0]) / 2, (J.foot[0][1] + J.foot[1][1]) / 2 - 3]);
    }
    function preThrow(S) {
      for (const A of S.list || []) {
        if (!A || !Array.isArray(A.do) || !A.do.some((q) => q && q.rope_throw)) continue;
        const add = [], specs = [];
        A.do = A.do.map((q) => {
          if (!q || !q.rope_throw) return q;
          const R = q.rope_throw, { rope_throw, ...rest } = q, t = q.t ?? 0, T = S.actors[R.target]; if (!T || T === A) return rest;
          const rel = t + 0.22, flight = R.flight ?? 0.5, arr = rel + flight, yank = t + (R.yank ?? (0.22 + flight + 0.35)), at = R.at || (R.result === "disarm" ? "gun" : "ankles");
          const fh = figH(S, A, t), back = poseBefore(A, t), written = (a, b) => A.do.some((r) => r && r !== q && r.t > a && r.t < b && (r.pose !== undefined || r.go));
          if (rest.pose === undefined) { rest.pose = "throw_wind"; rest.blend = 0.15; }
          if (!written(t, rel + 0.05)) add.push({ t: +rel.toFixed(3), pose: "throw_release", blend: 0.08 });
          if (!written(rel + 0.05, yank)) add.push({ t: +(rel + 0.3).toFixed(3), pose: "reach_forward", blend: 0.3 });
          if (!written(yank - 0.05, yank + 0.05)) add.push({ t: +yank.toFixed(3), pose: "lean_pull", blend: 0.12 });
          if (!written(yank + 0.05, yank + 1.0)) add.push({ t: +(yank + 0.9).toFixed(3), pose: back && back !== "lean_pull" ? back : "stand", blend: 0.4 });
          const pA = posBefore(A, yank), pT = posBefore(T, yank), toward = Math.sign(pA[0] - pT[0]) || 1;
          const tAdd = [];
          if (R.result === "trip") { tAdd.push({ t: +(yank + 0.04).toFixed(3), down: { style: "back" }, slide: { d: 16, dir: toward, dur: 0.4 } }); }
          let gun = null;
          if (R.result === "disarm") {
            const pr = propAtC(T, yank); gun = pr ? (typeof pr === "string" ? { type: pr } : { ...pr }) : { type: "shotgun" };
            tAdd.push({ t: +(yank - 0.02).toFixed(3), pose: { lean: -10, ht: -6, legs: [{ a: 8, k: 4 }, { a: -10, k: 2 }], arms: [{ a: 150, e: 10 }, { a: 165, e: -6 }] }, blend: 0.08 });
            tAdd.push({ t: +(yank + 0.06).toFixed(3), prop: null });
            tAdd.push({ t: +(yank + 0.7).toFixed(3), pose: "cower", blend: 0.4 });
          }
          if (tAdd.length) T.do = [...(T.do || []), ...tAdd].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          const land = Array.isArray(R.to) ? R.to : [pA[0] - toward * 0.25 * fh, pA[1] + 0.03 * fh];
          specs.push({ A, T, t, rel, arr, yank, at, fh, result: R.result || null, gun, land, fire: !!R.fire, color: R.color || "#d8c08a" });
          return rest;
        });
        if (add.length) A.do = [...A.do, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        if (specs.length) for (const sp of specs) addThrowFx(S, sp);
      }
    }
    function addThrowFx(S, sp) {
      const g = el("g", {}, S.front), o = { type: "__rt43", _stage: S }; hidC(o, "_sp", sp);
      const E = { g, li: el("path", { fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, g), l: el("path", { fill: "none", stroke: sp.color, "stroke-width": 1.8, "stroke-linecap": "round" }, g), lpI: el("ellipse", { fill: "none", stroke: INK, "stroke-width": 3.4 }, g), lp: el("ellipse", { fill: "none", stroke: sp.color, "stroke-width": 1.8 }, g), gun: el("g", {}, g), flash: el("path", { fill: "#ffe27a", stroke: "#ff9a1a", "stroke-width": 1.2, opacity: 0 }, g) };
      if (sp.gun && H.PROPS && H.PROPS[sp.gun.type]) { try { H.PROPS[sp.gun.type](el("g", {}, E.gun), sp.gun); } catch (e) { /* no drawing */ } }
      E.gun.setAttribute("opacity", 0);
      S.objs.push({ o, g, E, sortable: false });
    }
    OBJ.__rt43 = {
      make: () => ({}),
      draw(E, o, t) {
        const sp = o._sp, A = sp.A, T = sp.T, on = t >= sp.rel - 0.02;
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on || !A.handPx) return;
        const hand = A.handPx[1], tgt = ptOf(T, sp.at), r0 = 0.07 * sp.fh;
        let loop = null, rx = r0, ry = r0 * 0.45, rot = 0;
        // the gun's flight after a disarm
        let gp = null;
        if (sp.gun && t >= sp.yank + 0.06) {
          const u = clamp((t - sp.yank - 0.06) / 0.65, 0, 1), from = sp._g0 || (sp._g0 = tgt ? tgt.slice() : sp.land.slice());
          gp = [lerp(from[0], sp.land[0], u), lerp(from[1], sp.land[1], u) - Math.sin(u * Math.PI) * 0.6 * sp.fh];
          const s = sp.fh / 100, ang = -540 * u; // lands lying flat (its long axis level)
          E.gun.setAttribute("transform", `translate(${PC(gp)}) rotate(${fC(ang)}) scale(${fC(s * 1.05)})`); E.gun.setAttribute("opacity", 1);
        } else E.gun.setAttribute("opacity", 0);
        if (t < sp.arr) { // in the air: from the hand at the release to the target point, spinning open
          const u = clamp((t - sp.rel) / (sp.arr - sp.rel), 0, 1), p0 = sp._p0 || (sp._p0 = hand.slice()), p1 = tgt || p0;
          loop = [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) - Math.sin(u * Math.PI) * 0.28 * sp.fh];
          rx = r0 * (1.3 - 0.3 * u); ry = rx * (0.35 + 0.3 * Math.abs(Math.sin(t * 18))); rot = t * 420;
        } else { loop = gp ? [gp[0], gp[1]] : tgt; const w = clamp((t - sp.arr) / 0.12, 0, 1); rx = r0 * lerp(1, 0.42, w); ry = rx * 0.5; rot = gp ? 0 : 8; }
        if (!loop) return;
        for (const e of [E.lpI, E.lp]) { e.setAttribute("cx", fC(loop[0])); e.setAttribute("cy", fC(loop[1])); e.setAttribute("rx", fC(rx)); e.setAttribute("ry", fC(ry)); e.setAttribute("transform", `rotate(${fC(rot % 360)} ${PC(loop)})`); }
        // the line: hand → loop; sagging, taut on the yank (and while the dead one is dragged)
        const taut = t >= sp.yank - 0.05 && t < sp.yank + 0.7 ? 1 : 0, L = Math.hypot(loop[0] - hand[0], loop[1] - hand[1]), sag = taut ? 0 : Math.min(0.35 * sp.fh, L * 0.25);
        const d = `M${PC(hand)} Q${fC((hand[0] + loop[0]) / 2)},${fC((hand[1] + loop[1]) / 2 + sag)} ${PC(loop)}`;
        E.li.setAttribute("d", d); E.l.setAttribute("d", d);
        // the shot at the sky on the yank
        const fa = t - sp.yank;
        if (sp.fire && fa >= 0 && fa < 0.12 && tgt) { const c = [tgt[0], tgt[1] - 0.04 * sp.fh], k = sp.fh * 0.06; E.flash.setAttribute("d", `M${fC(c[0])},${fC(c[1] - 2.4 * k)} L${fC(c[0] + 0.5 * k)},${fC(c[1] - 0.6 * k)} L${fC(c[0] + 1.4 * k)},${fC(c[1] - 0.2 * k)} L${fC(c[0] + 0.4 * k)},${fC(c[1] + 0.3 * k)} L${fC(c[0] - 0.4 * k)},${fC(c[1] + 0.3 * k)} L${fC(c[0] - 1.4 * k)},${fC(c[1] - 0.2 * k)} L${fC(c[0] - 0.5 * k)},${fC(c[1] - 0.6 * k)} Z`); E.flash.setAttribute("opacity", 1); }
        else E.flash.setAttribute("opacity", 0);
      },
    };
    evC.push((S) => { const out = []; for (const ob of S.objs || []) { if (ob.o.type !== "__rt43") continue; const sp = ob.o._sp, x = sp.A.x ?? 960; out.push({ T: sp.rel, g: "swish-heavy", why: "rope loop thrown", x }); out.push({ T: sp.yank, g: "rs-rope-creak", why: "rope yanked", x }); if (sp.result === "trip") out.push({ T: sp.yank + 0.3, g: "body-drop-floor", why: "yanked off its feet", x: sp.T.x ?? x }); if (sp.result === "disarm") out.push({ T: sp.yank + 0.71, g: "fall-metal", why: "gun lands on the deck", x: sp.land[0] }); if (sp.fire) out.push({ T: sp.yank, g: "gun-shotgun", why: "the gun goes off at the sky", x }); } return out; });

    // ================================================================ haul `pole`
    // where an actor is at t: a rider of a 3-D boat = its seat on screen (the boat pose), else its walks
    function riderPx(S, A, t) {
      if (A && typeof A.ride === "string" && typeof B49 !== "undefined" && B49) {
        const ob = (S.objs || []).find((x) => x.o && x.o.type === "boat" && x.o.id === A.ride);
        if (ob && B49.isMesh(ob.o)) { try { const K = B49.KB[ob.o.kind || "launch"], q = (ob.o.seats && ob.o.seats[A.seat]) || K.seats[A.seat] || K.seats[(K.alias || {})[A.seat]] || Object.values(K.seats)[0]; return B49.pose(ob.o, t).spt([q[0], q[1], q[2]]); } catch (e) { /* fall through */ } }
        if (ob) return [ob.o.x ?? 960, ob.o.y ?? 800];
      }
      return posBefore(A, t);
    }
    function prePole(S) {
      for (const A of S.list || []) {
        if (!A || !Array.isArray(A.do) || !A.do.some((q) => q && q.haul && q.haul.pole)) continue;
        const add = [];
        A.do = A.do.map((q) => {
          if (!q || !q.haul || !q.haul.pole) return q;
          const Hh = q.haul, Pp = Hh.pole === true || typeof Hh.pole === "string" ? {} : Hh.pole, t = q.t ?? 0, Dp = Pp.dur ?? 1.6, by = Pp.by || Hh.by, B = S.actors[by], Hr = S.actors[Hh.by];
          const { pole, ...H2 } = Hh, { haul, ...rest } = q;
          if (!B || B === A) return { ...q, haul: H2 };
          add.push({ t: +(t + Dp).toFixed(3), haul: H2 });
          const pA = posBefore(A, t), pH = riderPx(S, Hr || B, t), fh = figH(S, A, t), dir = Math.sign(pH[0] - pA[0]) || 1;
          const to = Array.isArray(Pp.to) ? Pp.to : [pH[0] - dir * 0.32 * fh, pA[1]];
          const written = A.do.some((r) => r && r !== q && r.go && r.t > t && r.t < t + Dp);
          if (!written) add.push({ t: +(t + 0.3).toFixed(3), go: { to, dur: Math.max(0.4, Dp - 0.45), gait: "walk", pose: poseBefore(A, t) || "stand", ease: "inOut" } });
          const backB = poseBefore(B, t - 0.5), prB = propAtC(B, t - 0.5), bAdd = [{ t: +(t - 0.45).toFixed(3), pose: "reach_forward", blend: 0.3, prop: null }, { t: +(t + 0.3).toFixed(3), pose: "lean_pull", blend: 0.5 }];
          if (by !== Hh.by) bAdd.push({ t: +(t + Dp + 0.35).toFixed(3), pose: backB === "lean_pull" ? "stand" : backB || "stand", blend: 0.4, prop: prB });
          B.do = [...(B.do || []), ...bAdd].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          const g = el("g", {}, S.front), o = { type: "__pl43", _stage: S }; hidC(o, "_sp", { A, B, t, Dp, own: by === Hh.by, fh, color: Pp.color || "#c9a06a" });
          S.objs.push({ o, g, E: { g, i: el("path", { fill: "none", stroke: INK, "stroke-width": 4.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), c: el("path", { fill: "none", stroke: Pp.color || "#c9a06a", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), hk: el("path", { fill: "none", stroke: "#8a9196", "stroke-width": 2.2, "stroke-linecap": "round" }, g) }, sortable: false });
          return rest;
        });
        if (add.length) A.do = [...A.do, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
    }
    OBJ.__pl43 = {
      make: () => ({}),
      draw(E, o, t) {
        const sp = o._sp, A = sp.A, B = sp.B, t0 = sp.t - 0.45, t1 = sp.t + sp.Dp + (sp.own ? 0 : 0.35);
        const on = t >= t0 && t < t1 + 0.35 && B.handPx && A.J;
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const h0 = B.handPx[0], h1 = B.handPx[1], neck = jpx(A, A.J.neck); if (!neck) return;
        const reach = smooth(clamp((t - t0) / 0.45, 0, 1)), off = smooth(clamp((t - t1) / 0.35, 0, 1));
        const d0 = [neck[0] - h0[0], neck[1] - h0[1]], L = Math.hypot(d0[0], d0[1]) || 1, u = [d0[0] / L, d0[1] / L];
        const Lp = sp._L || (t >= sp.t ? (sp._L = L + 0.28 * sp.fh) : L + 0.28 * sp.fh), ext = (Lp - 0.28 * sp.fh) * reach * (1 - 0.65 * off);
        const tip = [h0[0] + u[0] * ext, h0[1] + u[1] * ext], butt = [tip[0] - u[0] * Lp, tip[1] - u[1] * Lp];
        const dd = `M${PC(butt)} L${PC(h0)} L${PC(h1)} L${PC(tip)}`;
        E.i.setAttribute("d", dd); E.c.setAttribute("d", dd);
        const k = 0.05 * sp.fh, n = [-u[1], u[0]];
        E.hk.setAttribute("d", `M${PC(tip)} l${fC(u[0] * k)},${fC(u[1] * k)} Q${fC(tip[0] + u[0] * k * 1.6 + n[0] * k)},${fC(tip[1] + u[1] * k * 1.6 + n[1] * k)} ${fC(tip[0] + n[0] * k * 1.1)},${fC(tip[1] + n[1] * k * 1.1)}`);
      },
    };
    evC.push((S) => { const out = []; for (const ob of S.objs || []) { if (ob.o.type !== "__pl43") continue; const sp = ob.o._sp; out.push({ T: sp.t, g: "clamp-on", why: "rescue pole hooks the collar", x: sp.A.x ?? 960 }); } return out; });

    // ================================================================ boat `searchlight`
    const SLC = (o) => (o.searchlight === true ? {} : Array.isArray(o.searchlight) ? { on: o.searchlight } : o.searchlight || null);
    function lampPx(bo, t, S, L) {
      if (typeof B49 !== "undefined" && B49 && B49.isMesh(bo)) { const K = B49.KB[bo.kind || "launch"], P = B49.pose(bo, t), at = L.at || (K.roofY ? [-150, K.roofY + 18, 0] : [0, K.H.fs * 2.1, 0]); return { p: P.spt(at), s: P.s, face: P.face }; }
      const bp = boatPose(bo, t, S), M = bp.M, at = L.at || [0, -(M.keel || 30) * 2.2]; return { p: boatPt(bp, [at[0], at.length > 2 ? -at[1] : at[1]]), s: bp.s, face: bp.f };
    }
    OBJ.__sl43 = {
      make: (g, o) => { const id = "sl43" + (OBJ.__sl43._n = (OBJ.__sl43._n || 0) + 1), d = el("defs", {}, g), gr = el("linearGradient", { id, gradientUnits: "userSpaceOnUse" }, d); el("stop", { offset: 0, "stop-color": o._col, "stop-opacity": 0.55 }, gr); el("stop", { offset: 1, "stop-color": o._col, "stop-opacity": 0 }, gr); return { g, gr, cone: el("path", { fill: `url(#${id})` }, g), glow: el("circle", { fill: o._col, opacity: 0.5 }, g), lens: el("circle", { fill: "#fffbe8", stroke: INK, "stroke-width": 1 }, g) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const L = o._L, bo = o._bo, live = on && (!L.on || L.on.some(([a, b]) => t >= a && t < b));
        E.g.setAttribute("opacity", live ? 1 : 0); if (!live) return;
        const lp = lampPx(bo, t, S, L), p = lp.p, ppm = (scaleAt(S.plate, Math.max(p[1], 300), p[0]) * 100) / 1.75;
        const aimK = L.aim ? (Array.isArray(L.aim[0]) && !Array.isArray(L.aim[0][1]) ? L.aim : null) : null; void aimK;
        let aim = null; if (Array.isArray(L.aim) && L.aim.length) { if (!Array.isArray(L.aim[0])) aim = L.aim; else { let a = L.aim[0], b = L.aim[0]; for (let i = 0; i < L.aim.length; i++) if (t >= L.aim[i][0]) { a = L.aim[i]; b = L.aim[i + 1] || L.aim[i]; } const u = b === a ? 0 : smooth(clamp((t - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1)); aim = [lerp(a[1][0], b[1][0], u), lerp(a[1][1], b[1][1], u)]; } }
        const dir = aim ? Math.atan2(aim[1] - p[1], aim[0] - p[0]) : (lp.face > 0 ? 0.12 : Math.PI - 0.12), len = L.len ?? (L.m ?? 28) * ppm, half = ((L.angle ?? 11) / 2) * D2R;
        const a1 = [p[0] + Math.cos(dir - half) * len, p[1] + Math.sin(dir - half) * len], a2 = [p[0] + Math.cos(dir + half) * len, p[1] + Math.sin(dir + half) * len];
        E.cone.setAttribute("d", `M${PC(p)} L${PC(a1)} Q${fC(p[0] + Math.cos(dir) * len * 1.04)},${fC(p[1] + Math.sin(dir) * len * 1.04)} ${PC(a2)} Z`);
        E.cone.setAttribute("opacity", fC(clamp((L.haze ?? 0.2) * 2.2, 0, 1)));
        E.gr.setAttribute("x1", fC(p[0])); E.gr.setAttribute("y1", fC(p[1])); E.gr.setAttribute("x2", fC(p[0] + Math.cos(dir) * len)); E.gr.setAttribute("y2", fC(p[1] + Math.sin(dir) * len));
        const r = Math.max(2.5, 0.045 * lp.s * 100 * 0.35);
        E.glow.setAttribute("cx", fC(p[0])); E.glow.setAttribute("cy", fC(p[1])); E.glow.setAttribute("r", fC(r * 3));
        E.lens.setAttribute("cx", fC(p[0])); E.lens.setAttribute("cy", fC(p[1])); E.lens.setAttribute("r", fC(r));
        hidC(o, "_now", { p, dir, len });
      },
    };
    // in a dark shot the beam is a real light: light_beam objects that ride the boat (their x / y / aim set from the lamp every frame)
    const LB0 = OBJ.light_beam;
    if (LB0) OBJ.light_beam = { ...LB0, draw(E, o, t, on, S) { if (o._sl43src) { const N = o._sl43src._now; if (N) { o.x = N.p[0]; o.y = N.p[1]; o.aim = [N.p[0] + Math.cos(N.dir) * 100, N.p[1] + Math.sin(N.dir) * 100]; } else on = false; } return LB0.draw(E, o, t, on, S); } };
    function postLight(S) {
      for (const ob of (S.objs || []).slice()) {
        const bo = ob.o; if (bo.type !== "boat" || !bo.searchlight) continue;
        const L = SLC(bo); if (!L) continue;
        const o = { type: "__sl43", _stage: S }; hidC(o, "_L", L); hidC(o, "_bo", bo); hidC(o, "_col", L.color || "#fff4d6");
        const g = el("g", {}, S.front); S.objs.push({ o, g, E: OBJ.__sl43.make(g, o), sortable: false });
        if (S.shot && S.shot.stage && S.shot.stage.dark && OBJ.light_beam) { const lb = { type: "light_beam", x: 0, y: 0, m: L.m ?? 28, angle: L.angle ?? 11, color: L.color || "#fff4d6", ...(L.on ? { on: L.on } : {}) }; hidC(lb, "_sl43src", o); lb._stage = S; const g2 = el("g", {}, null); S.objs.push({ o: lb, g: g2, E: OBJ.light_beam.make(g2, lb), sortable: false }); }
      }
    }
    evC.push((S) => { const out = []; for (const ob of S.objs || []) { if (ob.o.type !== "__sl43") continue; const L = ob.o._L; out.push({ T: L.on ? L.on[0][0] : 0, g: "switch-throw-clunk", why: "searchlight on", x: ob.o._bo.x ?? 960 }); } return out; });

    for (const k of ["__rt43", "__pl43", "__sl43"]) { const v = OBJ[k]; delete OBJ[k]; Object.defineProperty(OBJ, k, { value: v, enumerable: false, configurable: true, writable: true }); } // internal: not plannable types
    HOOKS.onMount("e043a_acts", { pre: (S) => { try { preThrow(S); } catch (e) { /* keep safe */ } try { prePole(S); } catch (e) { /* keep safe */ } }, post: (S) => { try { postLight(S); } catch (e) { /* keep safe */ } } });
    if (E043A) E043A.evA.push((S) => { const out = []; for (const fn of evC) { try { out.push(...(fn(S) || [])); } catch (e) { /* skip */ } } return out; });
  }
