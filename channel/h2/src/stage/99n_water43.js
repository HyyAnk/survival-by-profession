  // ================================================================ WATER PASS 2026-11-23 (motion 43) — stage side (rig: src/rig/99d_water43.js)
  // Guide: pipeline/h2/guide/water.md. One water model shared by the old water objects (wade / floodwater / float_debris, 60f) instead
  // of a copy per episode, swimmers at the surface, climbing out, towing, floating bodies, the dead rising out of the water, rain on the
  // figures and the ground. Gate S.m43 (cast.json → motion 43, or a shot's stage.motion 43; set with m37..m42 in 30_shot_runtime.js) for
  // what changes shots already built: arms held over the water while wading, splash crowns at footfalls + drips off figures in the rain
  // (a `precip` rain on, or plates_meta surface "wet"), the spray mist of a `water` jet in its `core` colour. Opt-in at any level (new
  // keys / names): the surface poses (rig H2.WATER43.SURF: the actor's y = the water line, cut there by itself + foam / strokes / wake),
  // steps `climb_out`, `tow`, `surface`, the shared level (`stage.water`, object `level` / `depth` / `link`), object `puddle`,
  // `stage.wet` (rain splashes + drips without a precip), actor `dry` / `stage.dry` boxes (under cover).
  {
    const W43R = (window.H2 && window.H2.WATER43) || { SURF: new Set(), STROKE: {} };
    const SURF = W43R.SURF;
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const sid43 = (S) => String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "");
    const kAt43 = (k, t, d0) => { if (k == null) return d0; if (typeof k === "number") return k; if (!Array.isArray(k) || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smooth(seg(t, k[i][0], k[i + 1][0]))); return k[k.length - 1][1]; };
    const def43 = (o, k, v) => Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true });
    const hsOf43 = (S, A, y) => (A.s || scaleAt(S.plate, y) * (A.scale || 1)) * (A.spec.height || 1);
    const inBox43 = (b, x, y) => b && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
    const steps43 = (A, key) => (A.do || []).filter((q) => q && q[key] && typeof q.t === "number");
    // the name that draws the figure now (a go's pose / cycle, a cycle, the held pose)
    const nameNow43 = (c) => (!c ? null : c.moving ? c.moving.pose || c.moving.cycle || null : c.cyc ? c.cyc.name : c.pose);
    function surfNow(A) { const c = A && A.cur; if (!c || c.hidden || (c.down && c.down.t0 != null)) return null; const n = nameNow43(c); return typeof n === "string" && SURF.has(n) ? n : null; }
    // the stroke phase now (crawl / breast / tow): { kind, ph (cycles), rate }
    function strokeNow(A, t) {
      const c = A && A.cur, n = surfNow(A), k = n && W43R.STROKE[n]; if (!k) return null;
      if (c.moving && c.moving.cycle === n) { const r = c.moving.rate || 0.9; return { kind: k, ph: (t - c.moving.t0) * r + (A.phase || 0), rate: r }; }
      if (c.cyc && c.cyc.name === n) { const r = c.cyc.rate || 1; return { kind: k, ph: (t - c.cyc.t0) * r, rate: r }; }
      return null;
    }

    // ---------------------------------------------------------------- 1. the shared water level
    // stage.water = { level?: y | [[t, y]] (the water line in stage px: one line for everybody — a wall / a bus / a ladder), depth?: d | [[t, d]]
    //   (the water over a FLAT floor in figure heights: knee 0.25, waist 0.5, chest 0.72 — each body is cut at that height over its own feet,
    //   so near and far bodies sink alike), area?: [x0, y0, x1, y1] (where the floor is under water, depth mode; default all), ramp? (px, 60: the
    //   depth eases in over that much inside the area's edge — a shore), color? }
    // An object (wade / floodwater / float_debris) reads its own `level` / `depth` (+ `area`, `ramp`), or `link: "<id>"` (another water
    // object's), else stage.water (wade only when it has no `water` of its own).
    function modelOf(S, o, seen) {
      if (!o) return null;
      if (o.level != null || o.depth != null) return { level: o.level, depth: o.depth, area: o.area, ramp: o.ramp };
      if (o.link && !(seen && seen.has(o.link))) { const ob = S.objs.find((x) => x.o.id === o.link); if (ob) return modelOf(S, ob.o, new Set([...(seen || []), o.link])); }
      return null;
    }
    const stageModel = (S) => { const w = S.shot.stage.water; return w && typeof w === "object" && (w.level != null || w.depth != null) ? w : null; };
    function depthIn(M, t, x, y) { // the depth (figure heights) at a floor point, depth mode
      let d = kAt43(M.depth, t, 0); if (!M.area) return d;
      const b = M.area; if (!inBox43(b, x, y)) return 0;
      const r = M.ramp ?? 60; if (r <= 0) return d;
      const e = Math.min(x - b[0], b[2] - x, y - b[1], b[3] - y); return d * smooth(clamp(e / r, 0, 1));
    }
    // the water line (stage px) over a body whose feet are at (x, y), height hs px per unit: null = not in it
    function lineAt(M, t, x, y, hsU) { if (!M) return null; if (M.level != null) return kAt43(M.level, t, 0); const d = depthIn(M, t, x, y); return d > 0 ? y - d * 100 * hsU : null; }
    // how deep a body stands in the water now (figure heights; 0 = dry): its own sink (edge water), else a wade line / the stage level
    function wadeDepth(S, A, st, t) {
      const hsU = (st.rideS || st.sNow || 1) * (A.spec.height || 1);
      const sk = st.sink;
      if (sk && (typeof sk === "number" || sk.edge === "water")) { const q = typeof sk === "number" ? { depth: sk } : sk; return q.to != null ? lerp(q.depth ?? 0, q.to, smooth(seg(t, q.at || 0, (q.at || 0) + (q.dur ?? 1)))) : q.depth ?? 0.5; }
      if (A.ride || !S) return 0;
      let wl = A.water != null && typeof A.water === "number" ? A.water : null;
      if (wl == null) for (const ob of S.objs) { if (ob.o.type !== "wade") continue; const o = ob.o; if (o.who && !(o.who.includes(A.key) || o.who.includes(A.who))) continue; const M = ob.o._w43; const l = M ? lineAt(M, t, st.x, st.y, hsU) : typeof o.water === "number" ? o.water : null; if (l != null) { wl = l; break; } }
      if (wl == null) { const M = stageModel(S); if (M) wl = lineAt(M, t, st.x, st.y, hsU); }
      return wl == null ? 0 : Math.max(0, (st.y - wl) / (100 * hsU));
    }

    // ---------------------------------------------------------------- 2. rain: is it raining / wet here now
    function rainK(S, t) { // 0..1 rain density now (any `precip` kind rain that is on)
      let k = 0;
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "precip" || (o.kind || "hail") !== "rain") continue;
        const on = t >= (o.at ?? 0) && (o.until == null || t < o.until) && (!o.on || o.on.some(([a, b]) => t >= a && t < b)); if (!on) continue;
        const stopK = o.stop != null ? 1 - smooth(seg(t, o.stop - (o.fade ?? 3), o.stop)) : 1, dens = (o.grow ? smooth(seg(t, o.at || 0, (o.at || 0) + o.grow)) : 1) * stopK;
        k = Math.max(k, dens);
      }
      return k;
    }
    // rain falling on the figures (drips): stage.wet = true | { rain?: true } or (motion 43) a precip rain on
    const wetCfg = (S) => { const w = S.shot.stage.wet; return w === true ? { rain: true, ground: true } : w && typeof w === "object" ? { rain: w.rain !== false, ground: w.ground !== false } : null; };
    function rainOn(S, t) { const w = wetCfg(S); if (w && w.rain) return 1; return S.m43 ? rainK(S, t) : 0; }
    // wet ground (splash crowns at footfalls): stage.wet, or (motion 43) a precip rain on / the plate's surface "wet" / plates_meta wet
    function groundWet(S, t) { const w = wetCfg(S); if (w && w.ground) return 1; if (!S.m43) return 0; const pm = plateMeta(S.plate) || {}; if (pm.wet || pm.surface === "wet") return 1; return rainK(S, t); }
    const coveredAt = (S, A, x, y) => A.dry === true || (S.shot.stage.dry || []).some((b) => inBox43(b, x, y));

    // ---------------------------------------------------------------- 3. mount: steps → the engine's own steps; water objects → the model
    function climbGeom(S, A, q) {
      const C = q.climb_out === true ? {} : q.climb_out, T = q.t, dur = C.dur ?? 2.0;
      const [x0, y0] = posBefore(A, T), f = C.face ?? (faceBefore(A, T) || 1);
      const pb = poseBefore(A, T), goC = (A.do || []).filter((r) => r.go && r.t < T).pop(), surf = SURF.has(pb) || !!(goC && SURF.has(goC.go.cycle || goC.go.pose));
      let lip = C.lip ?? (Array.isArray(C.to) ? C.to[1] : null);
      if (lip == null) lip = y0 - 40 * hsOf43(S, A, y0);
      if (!A.s) def43(A, "s", scaleAt(S.plate, lip) * (A.scale || 1)); // the body by the edge: the edge's size, kept through the rise
      const hs = A.s * (A.spec.height || 1), H = 100 * hs;
      const SM = stageModel(S);
      let water = C.water ?? (typeof A.water === "number" ? A.water : null);
      if (water == null && SM && SM.level != null) water = kAt43(SM.level, T, null);
      if (water == null) for (const ob of S.objs) if (ob.o.type === "wade" && typeof ob.o.water === "number" && !ob.o._w43) { water = ob.o.water; break; }
      if (water == null) water = surf ? y0 : y0 - 0.82 * H;
      const fT = water + 0.82 * H, fs = surf ? fT : Math.max(y0, water), fHang = lip + 1.0 * H, F1 = Math.min(fs, fHang), F2 = lip + 0.55 * H, F3 = lip + 0.12 * H;
      const xe = Array.isArray(C.to) ? C.to[0] : x0 + f * 0.3 * H;
      return { C, T, dur, x0, f, lip, water, H, hs, surf, fs, F1, F2, F3, xe, how: C.how || "edge", after: C.pose || "stand" };
    }
    function expandClimb(S, A) {
      const out = [];
      for (const q of steps43(A, "climb_out")) {
        const G = climbGeom(S, A, q), d = G.dur, T = G.T;
        if (A.water == null) A.water = G.water; // the wade line cuts the body as it rises out of the water
        const add = [{ t: T, face: G.f }, { t: T, pose: "cl_reach", blend: 0.001 }]; // a held pose under the climb (a later blend starts from the climb, not from the swim)
        if (G.surf) add.push({ t: T, go: { to: [G.x0, G.fs], dur: 0.001, pose: "cl_reach" } });
        if (G.how === "ladder") {
          add.push({ t: T + 0.002, go: { to: [G.x0, G.lip], dur: 0.8 * d, gait: "climb", cx: G.x0 + G.f * 9 * G.hs } }, { t: T + 0.8 * d, go: { to: [G.xe, G.lip], dur: 0.2 * d, pose: G.after } });
        } else {
          add.push({ t: T + 0.002, go: { to: [G.x0, G.F1], dur: 0.22 * d - 0.002, pose: "cl_reach", ease: "out" } },
            { t: T + 0.22 * d, go: { to: [G.x0, G.F2], dur: 0.33 * d, pose: "cl_heave", ease: "inOut" } },
            { t: T + 0.55 * d, go: { to: [G.x0 + G.f * 0.15 * G.H, G.F3], dur: 0.25 * d, pose: "cl_knee", ease: "inOut" } },
            { t: T + 0.8 * d, go: { to: [G.xe, G.lip], dur: 0.2 * d, pose: G.after, ease: "out" } });
        }
        add.push({ t: T + d, pose: G.after, blend: 0.01 }); // the climb already ends in it
        out.push(...add);
        A._cl43 = [...(A._cl43 || []), G];
        A._wet43 = [...(A._wet43 || []), [T + 0.3 * d, T + d + (q.climb_out.drip ?? 3.0), 1.6]];
      }
      return out;
    }
    function expandTow(S, A) {
      const out = [];
      for (const q of steps43(A, "tow")) {
        const C = typeof q.tow === "string" ? { target: q.tow } : q.tow, B = S.actors[C.target]; if (!B || B === A) continue;
        const T = q.t, dur = C.dur ?? 4, [x0, y0] = posBefore(A, T), to = C.to || [x0, y0];
        const f = C.face ?? (Math.sign(to[0] - x0) || faceBefore(A, T) || 1), hs = hsOf43(S, A, y0);
        out.push({ t: T, face: f }, { t: T, go: { to, dur, cycle: "tow", rate: C.rate ?? 0.85 } }, { t: T, grip: { actor: B.key, at: C.at || "chest", hand: C.hand ?? 0, blend: 0.35 } }, { t: T + dur, pose: C.after || "tow", blend: 0.3 });
        B.do = [...(B.do || []), { t: T, face: -f }, { t: T, pose: C.pose || "towed", blend: 0.45 }, { t: T, attach: { to: A.key, dx: -f * (C.gap ?? 30) * hs, dy: 0, blend: 0.45 } }].sort((a, b) => a.t - b.t);
        def43(B, "_tw43", true);
      }
      return out;
    }
    function expandSurface(S, A) {
      const out = [];
      for (const q of steps43(A, "surface")) {
        const C = q.surface === true ? {} : q.surface, T = q.t, dur = C.dur ?? 1.4, from = C.from ?? 1.2, to = C.depth ?? 0.5;
        const pre = (A.do || []).some((r) => r.sink !== undefined && r.t < T) || A.sink != null;
        if (!pre) out.push({ t: Math.min(-0.001, T - 0.01), sink: { depth: from, edge: "water" } });
        out.push({ t: T, sink: { depth: from, to, dur, edge: "water" } });
        A._sf43 = [...(A._sf43 || []), { T, dur, from, to, splash: C.splash !== false }];
        A._wet43 = [...(A._wet43 || []), [T + 0.25 * dur, T + dur + (C.drip ?? 2.5), 1.2]];
      }
      return out;
    }
    function pre(S) {
      try {
        const SM = stageModel(S);
        for (const ob of S.objs) {
          const o = ob.o;
          if (o.type === "wade") { const auto = o.water == null || o._w43auto; const M = modelOf(S, o) || (auto ? SM : null); if (M) { def43(o, "_w43", M); if (auto) { o.water = M.level != null ? kAt43(M.level, 0, 0) : 0; def43(o, "_w43auto", true); } } } // _w43auto: the water we set (a remount of the shot reads the model again)
          if (o.type === "floodwater" || o.type === "float_debris") { const M = modelOf(S, o) || SM; if (M) def43(o, "_w43", M); }
          if (o.type === "water" && S.m43 && o.core && ob.E && ob.E.mist) ob.E.mist.forEach((m) => m.e.setAttribute("fill", o.core)); // motion 43: the spray mist in the jet's core colour (it was always white)
        }
        let need = false, wadeFor = [];
        for (const A of S.list) {
          if (A.spec.kind === "animal") continue;
          const add = [...expandClimb(S, A), ...expandTow(S, A), ...expandSurface(S, A)];
          if (add.length) { A.do = [...(A.do || []), ...add].sort((a, b) => a.t - b.t); need = true; if (A._cl43 || A._sf43) wadeFor.push(A.key); }
          const usesSurf = typeof A.pose === "string" && SURF.has(A.pose) || (A.cycle && SURF.has(A.cycle.name)) || (A.do || []).some((q) => (q.pose && SURF.has(q.pose)) || (q.cycle && SURF.has(q.cycle.name)) || (q.go && (SURF.has(q.go.pose) || SURF.has(q.go.cycle))));
          if (usesSurf || A._cl43 || A._sf43 || A._tw43 || A._wet43) { def43(A, "_sw43", true); need = true; }
        }
        if (wadeFor.length && !S.objs.some((ob) => ob.o.type === "wade")) { // climbers / risers need the wade (the line cut + the rings) — add one
          const o = { type: "wade", who: wadeFor, _stage: S }, g = el("g", {}, S.back); S.objs.push({ o, g, E: OBJ.wade.make(g, o, sid43(S) + "w43"), sortable: false });
        }
        const wetAny = wetCfg(S) || (S.m43 && (S.objs.some((ob) => ob.o.type === "precip" && (ob.o.kind || "hail") === "rain") || (plateMeta(S.plate) || {}).wet || (plateMeta(S.plate) || {}).surface === "wet"));
        const wade43 = S.m43 && (S.objs.some((ob) => ob.o.type === "wade") || SM || S.list.some((A) => A.sink || (A.do || []).some((q) => q.sink)));
        if (wetAny) need = true;
        if (need || wade43) S._w43 = { wetAny: !!wetAny, wade: !!wade43, L: [] };
        if (!need) return;
        // one sortable overlay per human actor (foam, strokes, splashes, drips sort just in front of their own body)
        for (const A of S.list) {
          if (A.spec.kind === "animal" || !(A._sw43 || wetAny)) continue;
          const o = { type: "__w43", z: A.y || 0 }, g = el("g", {}, null);
          const E = { A, o, g, foam: el("path", { d: "M0,0", fill: "none", stroke: "#eef6f4", "stroke-linecap": "round", opacity: 0 }, g), spl: el("path", { d: "M0,0", fill: "none", stroke: "#f4fbfb", "stroke-linecap": "round", opacity: 0 }, g), drop: el("path", { d: "M0,0", fill: "#dff1f6", stroke: "#7fa6b3", "stroke-width": 0.6, opacity: 0 }, g) };
          S.objs.push({ o, g, E, sortable: true }); S._w43.L.push(E);
        }
      } catch (e) { /* a broken opt-in field must not stop the shot */ }
    }
    function post(S) { // after the 60f mount hook built the wade lists: the level model + swimmers handled here
      try {
        for (const ob of S.objs) {
          const o = ob.o; if (o.type !== "wade" || !ob.E || !ob.E.R) continue;
          const M = o._w43;
          for (const R of ob.E.R) {
            const it = R.it, A = it.A;
            const own = A ? A.water != null : it.c && it.c.C.water != null;
            if (!M && !(A && A._sw43)) continue;
            const wl0 = it.wl;
            it.wlFn = (x, y, s, h, t) => {
              if (A && surfNow(A)) return null; // a swimmer is cut at its own y (the overlay)
              if (own || !M) return wl0;
              if (A && A.ride) return null;
              return lineAt(M, t, x, y, s * h);
            };
          }
        }
      } catch (e) { /* keep the shot */ }
    }
    HOOKS.onMount("water43", { pre, post });

    // ---------------------------------------------------------------- 4. the old water objects read the level
    {
      const FW0 = OBJ.floodwater;
      OBJ.floodwater = { ...FW0, draw(E, o, t, on, S) {
        const M = o._w43; if (!M) return FW0.draw(E, o, t, on, S);
        if (o._y043 == null) def43(o, "_y043", o.y ?? 760);
        const y0 = o._y043;
        o.y = M.level != null ? kAt43(M.level, t, y0) : y0 - (kAt43(M.depth, t, 0) - kAt43(M.depth, 0, 0)) * 100 * scaleAt(S.plate, y0);
        return FW0.draw(E, o, t, on, S);
      } };
      const FD0 = OBJ.float_debris;
      OBJ.float_debris = { ...FD0, draw(E, o, t, on, S) {
        const M = o._w43; if (!M || !E.it) return FD0.draw(E, o, t, on, S);
        const L0 = M.level != null ? kAt43(M.level, 0, 0) : 0, Lt = M.level != null ? kAt43(M.level, t, 0) : 0, d0 = M.depth != null ? kAt43(M.depth, 0, 0) : 0, dt = M.depth != null ? kAt43(M.depth, t, 0) : 0;
        for (const I of E.it) {
          const it = I.it; if (it._y043 == null) def43(it, "_y043", it.y);
          const y0 = it._y043, sAt = scaleAt(S.plate, y0);
          it.y = M.level != null ? y0 + (Lt - L0) * sAt / Math.max(0.05, scaleAt(S.plate, L0)) : y0 - (dt - d0) * 100 * sAt;
        }
        return FD0.draw(E, o, t, on, S);
      } };
    }

    // ---------------------------------------------------------------- 5. joints: the climb out, floating bodies, wading arms (motion 43)
    const ik43 = window.H2.ik, L43 = window.H2.L;
    function armTo(J, i, T, pref) { const [e, h] = ik43(J.sh, T, L43.upper, L43.lower, pref || "down"); J.elbow[i] = e; J.hand[i] = h; }
    const cpJ = (J) => ({ ...J, hip: [...J.hip], neck: [...J.neck], sh: [...J.sh], up: [...J.up], knee: J.knee.map((p) => [...p]), foot: J.foot.map((p) => [...p]), toe: J.toe.map((p) => [...p]), elbow: J.elbow.map((p) => [...p]), hand: J.hand.map((p) => [...p]), head: { ...J.head, c: [...J.head.c] } });
    function climbJ(A, st, t, G) {
      const p = (t - G.T) / G.dur, hsU = (st.sNow || 1) * (A.spec.height || 1), lipL = (G.lip - st.y) / hsU; // the lip in figure units (− = above the feet)
      const PA = { lean: 4, ht: -14, air: true, legs: [{ a: 12 + 10 * Math.sin(t * 9), k: 30 }, { a: -6 - 10 * Math.sin(t * 9), k: 34 }], arms: [{ a: 166, e: -8 }, { a: 158, e: -12 }] };
      const PB = { lean: 10, ht: -6, air: true, legs: [{ a: 14, k: 36 }, { a: -8, k: 22 }], arms: [{ a: 160, e: -10 }, { a: 150, e: -10 }] };
      const PC = { lean: 28, ht: 6, legs: [{ ik: [16, Math.min(-2, lipL + 1)], bend: "fwd" }, { a: -8, k: 14 }], arms: [{ a: 120, e: 0 }, { a: 110, e: 0 }] };
      let PD; try { PD = poseOf(G.after); } catch (e) { PD = POSE.stand(); }
      const JA = joints(PA), JB = joints(PB), JC = joints(PC);
      const reach = (J, dx0, dx1, pref) => { armTo(J, 0, [dx0, lipL], pref); armTo(J, 1, [dx1, lipL], pref); return J; };
      reach(JA, 14, 6, "up"); reach(JB, 15, 5, "back"); reach(JC, 20, 12, "back");
      const s2 = (u0, u1) => smooth(clamp((p - u0) / (u1 - u0), 0, 1));
      let J;
      if (p < 0.22) J = JA; else if (p < 0.55) J = blendJ(JA, JB, s2(0.22, 0.4)); else if (p < 0.8) J = blendJ(JB, JC, s2(0.55, 0.7)); else J = blendJ(JC, joints(PD), s2(0.8, 1));
      if (G.surf && p < 0.08) { if (!A._cl43J || A._cl43J.T !== G.T) A._cl43J = { T: G.T, J: actorJoints(A, actorState(A, G.T - 0.002, CUR ? CUR.plate : null, 1), G.T - 0.002, 1) }; J = blendJ(A._cl43J.J, J, smooth(p / 0.08)); }
      return J;
    }
    HOOKS.onJoints("water43", (A, st, t, depth, J) => {
      if (!A || !st || !J || !J.hand || !J.sh) return J;
      if (A._cl43) for (const G of A._cl43) if (G.how !== "ladder" && t >= G.T && t < G.T + G.dur && !(st.down && t >= st.down.t0)) return climbJ(A, st, t, G);
      if (A._sw43 && !depth) { // a floating body bobs and turns slowly (nothing to write)
        const n = nameNow43(st);
        if (n === "float_face" || n === "float_back" || n === "z_float" || n === "towed") {
          const ph = (hash(String(A.key)) % 628) / 100, b = 1.4 * Math.sin(t * 1.25 + ph), r = (n === "towed" ? 1.5 : 3) * Math.sin(t * 0.8 + ph * 1.7) * D2R;
          const K = cpJ(J), c = K.hip, R = (q) => { const x = q[0] - c[0], y = q[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r) + b]; };
          for (const k of ["neck", "sh"]) K[k] = R(K[k]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) K[k] = K[k].map(R); K.head.c = R(K.head.c); K.head.ang += r / D2R; K.hip = [K.hip[0], K.hip[1] + b];
          return K;
        }
      }
      // motion 43: wading — a person walking in water from the knees up holds the arms out over it (balance, pushing through); the dead lurch
      const S = CUR; if (!S || !S.m43 || depth || A.spec.kind === "animal" || !st.moving || st.moving.pose || st.moving.cycle || (st.down && t >= st.down.t0) || A.ride || !S._w43 || !S._w43.wade) return J;
      const d = wadeDepth(S, A, st, t); if (d < 0.18 || d > 0.8) return J;
      const k = smooth(clamp((d - 0.18) / 0.17, 0, 1)), K = cpJ(J), wy = -d * 100 - 9, ph = (t - st.moving.t0) * 1.6;
      if (A.spec.kind === "zombie") { const r = 3.5 * k * Math.sin(ph * Math.PI) * D2R, c = K.hip, R = (q) => rotP43(q, c, r); for (const kk of ["neck", "sh"]) K[kk] = R(K[kk]); for (const kk of ["elbow", "hand"]) K[kk] = K[kk].map(R); K.head.c = R(K.head.c); return K; }
      for (let i = 0; i < 2; i++) {
        const sw = Math.sin(ph * Math.PI + i * Math.PI), T = [K.sh[0] + 17 + 5 * sw - (i ? 0 : 5), Math.min(K.sh[1] + 20, wy)];
        const h = [lerp(K.hand[i][0], T[0], k), lerp(K.hand[i][1], T[1], k)];
        armTo(K, i, h, "down");
      }
      return K;
    });
    const rotP43 = (q, c, r) => { const x = q[0] - c[0], y = q[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; };

    // ---------------------------------------------------------------- 6. the overlay: a swimmer's cut + foam + strokes, splashes, drips
    const P43 = (A, q) => { const c = A.cur, hs = A.hsNow || (c.sNow || 1) * (A.spec.height || 1); return [c.x + (c.face || 1) * q[0] * hs, c.y + q[1] * hs]; };
    const ell43 = (x, y, rx, ry) => `M${q1(x - rx)},${q1(y)} a${q1(rx)},${q1(ry)} 0 1,0 ${q1(2 * rx)},0 a${q1(rx)},${q1(ry)} 0 1,0 ${q1(-2 * rx)},0 Z `;
    const crown43 = (x, y, w, h, u) => { // a splash crown: spokes thrown up and out, shrinking as it falls back (u 0 → 1)
      const k = Math.sin(Math.PI * Math.min(1, u * 1.15)), H = h * k; let d = "";
      for (let i = -2; i <= 2; i++) { const a = i * 0.42, x0 = x + i * w * 0.22, x1 = x0 + Math.sin(a) * H * 0.9, y1 = y - Math.cos(a) * H * (1 - 0.25 * Math.abs(i)); d += `M${q1(x0)},${q1(y)} L${q1(x1)},${q1(y1)} `; }
      return d;
    };
    const drop43 = (x, y, r) => `M${q1(x)},${q1(y - 2.4 * r)} C${q1(x + r)},${q1(y - r)} ${q1(x + r)},${q1(y + r * 0.8)} ${q1(x)},${q1(y + r * 0.8)} C${q1(x - r)},${q1(y + r * 0.8)} ${q1(x - r)},${q1(y - r)} ${q1(x)},${q1(y - 2.4 * r)} Z `;
    // footfalls in the last 0.33 s (seek-safe: the actor's own state sampled back in time): [{ x, y, age, i }]
    function footfalls(S, A, t) {
      const N = 10, dt = 1 / 30, P = [];
      for (let k = N - 1; k >= 0; k--) {
        const tt = t - k * dt; if (tt < 0) { P.push(null); continue; }
        const st = actorState(A, tt, S.plate); if (st.hidden || A.ride || st.down || !Number.isFinite(st.x)) { P.push(null); continue; }
        const J = actorJoints(A, st, tt, 1), hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1);
        P.push({ hs, f: J.foot.map((q) => [st.x + st.face * q[0] * hs, st.y + q[1] * hs, q[1]]) });
      }
      const out = [];
      for (let i = 0; i < 2; i++) for (let j = 2; j < N; j++) {
        const a = P[j - 2], b = P[j - 1], c = P[j]; if (!a || !b || !c) continue;
        const v1 = Math.hypot(b.f[i][0] - a.f[i][0], b.f[i][1] - a.f[i][1]) / dt / b.hs, v2 = Math.hypot(c.f[i][0] - b.f[i][0], c.f[i][1] - b.f[i][1]) / dt / c.hs;
        if (v1 > 80 && v2 < 0.45 * v1 && c.f[i][2] > -7) out.push({ x: c.f[i][0], y: c.f[i][1], age: (N - 1 - j) * dt, i, hs: c.hs });
      }
      return out;
    }
    function drawOverlay(E, t, S) {
      const A = E.A, c = A.cur, hide = () => { E.foam.setAttribute("opacity", 0); E.spl.setAttribute("opacity", 0); E.drop.setAttribute("opacity", 0); };
      if (!c || c.hidden || !Number.isFinite(c.x) || !A.J) return hide();
      const hs = A.hsNow || (c.sNow || 1) * (A.spec.height || 1), J = A.J, f = c.face || 1;
      E.o.z = (c.z ?? c.y) + 0.6;
      let foam = "", spl = "", drop = "", fw = Math.max(1.2, 1.9 * hs), sw = Math.max(1, 1.6 * hs);
      const sn = surfNow(A);
      if (sn) {
        // the cut at the water line (its own y), a little under the hip line: the back awash, the head and the recovering arm above
        applySink(A.F, { depth: -0.005, edge: "water" }, t, S.sinkDefs, `${sid43(S)}a${A.key}`.replace(/[^a-zA-Z0-9_-]/g, ""));
        const wy = c.y, xs = [J.hip, J.neck, J.head.c].map((q) => c.x + f * q[0] * hs), x0 = Math.min(...xs) - 8 * hs, x1 = Math.max(...xs) + 8 * hs;
        foam += ell43((x0 + x1) / 2, wy, (x1 - x0) / 2, 2.4 * hs);
        const S2 = strokeNow(A, t);
        let vx = 0; { const p = actorState(A, Math.max(0, t - 0.12), S.plate); if (Number.isFinite(p.x) && !A.ride) vx = (c.x - p.x) / 0.12; }
        if (Math.abs(vx) > 14) { const d = Math.sign(vx), hx = Math.max(...xs) * (d > 0 ? 1 : 0) + Math.min(...xs) * (d > 0 ? 0 : 1) + d * 6 * hs, kk = clamp(Math.abs(vx) / (120 * hs), 0.3, 1), L = (22 + 30 * kk) * hs; foam += `M${q1(hx)},${q1(wy)} L${q1(hx - d * L)},${q1(wy - 3 * hs * kk)} M${q1(hx)},${q1(wy)} L${q1(hx - d * L)},${q1(wy + 4.5 * hs * kk)} `; }
        if (S2) {
          const u = ((S2.ph % 1) + 1) % 1;
          if (S2.kind === "crawl") for (const [i, ui] of [[1, u], [0, (u + 0.5) % 1]]) {
            const h = P43(A, J.hand[i]);
            if (ui < 0.2) { const age = ui / 0.2; spl += crown43(h[0], wy, 10 * hs, 9 * hs, age); } // the hand goes in: a crown
            if (ui > 0.52 && ui < 0.85 && h[1] < wy) { const g = (ui - 0.52) / 0.33; for (let k = 0; k < 2; k++) drop += drop43(h[0] - f * k * 3 * hs, h[1] + (2 + k * 5 + 14 * g) * hs * 0.6, 0.9 * hs); } // water off the recovering hand
          }
          if (S2.kind === "breast" && u > 0.42 && u < 0.78) { const hd = P43(A, J.head.c), g = (u - 0.42) / 0.36; foam += ell43(hd[0], wy, (8 + 16 * g) * hs, (2 + 3 * g) * hs); }
          if (S2.kind !== "breast") { // the kick: froth behind the feet
            const ft = P43(A, [(J.foot[0][0] + J.foot[1][0]) / 2, 0]), r = rng(hash(A.key + "k" + Math.floor(t * 9)));
            for (let k = 0; k < 4; k++) { const x = ft[0] - f * (r() * 10) * hs, w = (3 + r() * 4) * hs; spl += `M${q1(x - w)},${q1(wy)} Q${q1(x)},${q1(wy - (2 + r() * 4) * hs)} ${q1(x + w)},${q1(wy)} `; }
          }
        } else if (sn === "float_face" || sn === "float_back" || sn === "z_float") { const ph = (hash(String(A.key)) % 100) / 100, u = ((t / 3.2 + ph) % 1); foam += ell43((x0 + x1) / 2, wy, (x1 - x0) / 2 * (1 + 0.5 * u), 2.4 * hs * (1 + 1.5 * u)); }
        E.foam.setAttribute("opacity", 0.72);
      } else E.foam.setAttribute("opacity", 0);
      // the dead / a person rising out of the water: the head breaking the surface
      for (const R of A._sf43 || []) {
        if (!R.splash) continue; const u = (t - R.T - 0.12 * R.dur) / 0.7; if (u < 0 || u > 1) continue;
        const sk = c.sink && typeof c.sink === "object" ? c.sink : null, dNow = sk ? wadeDepth(S, A, c, t) : R.to, wy = c.y - dNow * 100 * hs, hd = A.headPx || [c.x, wy];
        spl += crown43(hd[0], wy, 14 * hs, 16 * hs, u); foam += ell43(hd[0], wy, (10 + 26 * u) * hs, (2.4 + 4 * u) * hs);
        E.foam.setAttribute("opacity", 0.72);
      }
      // drips: off a body just out of the water, or out in the rain (motion 43 / stage.wet)
      let dk = 0;
      for (const [a, b, k] of A._wet43 || []) if (t >= a && t < b) dk = Math.max(dk, k * (1 - smooth(clamp((t - (b - 1)) / 1, 0, 1))));
      if (!sn && c.sink == null && dk < 1) { const rk = rainOn(S, t); if (rk > 0 && !coveredAt(S, A, c.x, c.y)) dk = Math.max(dk, rk); }
      if (dk > 0.02 && !sn) {
        const src = [J.hand[0], J.hand[1], [J.head.c[0] + 3, J.head.c[1] + 9], [J.hip[0] - 3, J.hip[1] + 2]];
        src.forEach((q, i) => {
          const P = 0.42 + 0.21 * ((hash(A.key + "dp" + i) % 100) / 100) / Math.max(0.6, dk), ph = (hash(A.key + "dq" + i) % 100) / 100 * P, age = ((t + ph) % P);
          if (age > 0.42) return; const p = P43(A, q), y = p[1] + 0.5 * 2200 * age * age * hs / 1.8;
          drop += drop43(p[0], y + 2 * hs, Math.max(0.8, 1.05 * hs));
        });
      }
      // splash crowns at footfalls on wet ground / in a puddle / in shallow water
      const gw = groundWet(S, t), dep = !sn ? wadeDepth(S, A, c, t) : 1;
      if (!sn && (gw > 0 || (S.m43 && dep > 0.02 && dep < 0.3)) && !A.ride && !(c.down && t >= c.down.t0) && dep < 0.3) {
        for (const F of footfalls(S, A, t)) {
          if (F.age > 0.3) continue;
          const pud = puddleAt(S, F.x, F.y), big = dep > 0.02 ? 1.8 : pud ? 1.5 : 1, u = F.age / 0.3;
          spl += crown43(F.x, F.y, 7 * F.hs * big, 7 * F.hs * big * (dep > 0.02 ? 1.4 : 1), u);
          foam += ell43(F.x, F.y, (5 + 14 * u) * F.hs * big, (1.2 + 3 * u) * F.hs * big);
          E.foam.setAttribute("opacity", f3w(0.75 * (1 - u * 0.6)));
        }
      }
      setD(E.foam, foam); E.foam.setAttribute("stroke-width", q2(fw));
      setD(E.spl, spl); E.spl.setAttribute("stroke-width", q2(sw)); E.spl.setAttribute("opacity", spl ? 0.9 : 0);
      setD(E.drop, drop); E.drop.setAttribute("opacity", drop ? 0.92 : 0);
    }
    const f3w = (v) => q3(clamp(v, 0, 1));
    const setD = (p, d) => { const v = d || "M0,0"; if (p.getAttribute("d") !== v) p.setAttribute("d", v); };
    Object.defineProperty(OBJ, "__w43", { enumerable: false, value: { make: () => ({}), draw: (E, o, t, on, S) => { if (E && E.A) drawOverlay(E, t, S); } } });

    // ---------------------------------------------------------------- 7. puddle — a puddle on the ground (rain rings, footfall splashes)
    // { type: "puddle", x, y (its middle on the ground), w (px), h? (w × 0.22: flat in perspective), color? ("#3c4a52" dark wet), sheen? ("#9fb6c2":
    //   the sky's reflection band), alpha? (0.55), rain?: true | false (rings where drops hit; default: while a precip rain is on — or
    //   stage.wet), rate? (rings / s, 7), drip?: [x, y] (one drip falling into it: a ring every `every` s, 1.6), seed? } — on the ground
    // behind the figures; a foot that lands in it throws a bigger crown (the overlay reads it at motion 43 / stage.wet).
    function puddleAt(S, x, y) { for (const ob of S.objs) { const o = ob.o; if (o.type !== "puddle") continue; const w = o.w || 120, h = o.h || w * 0.22; if (((x - o.x) / (w / 2)) ** 2 + ((y - o.y) / (h / 2)) ** 2 <= 1.1) return o; } return null; }
    OBJ.puddle = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, w = o.w || 120, h = o.h || w * 0.22, r = rng(hash("pud" + (o.seed ?? id)));
        let d = ""; const n = 18; for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI, j = 0.86 + 0.22 * r(); d += `${i ? "L" : "M"}${q1(o.x + Math.cos(a) * (w / 2) * j)},${q1(o.y + Math.sin(a) * (h / 2) * j)} `; }
        E.body = el("path", { d: d + "Z", fill: o.color || "#3c4a52", opacity: o.alpha ?? 0.55 }, E.G);
        E.sheen = el("path", { d: `M${q1(o.x - w * 0.3)},${q1(o.y - h * 0.08)} Q${q1(o.x)},${q1(o.y - h * 0.22)} ${q1(o.x + w * 0.28)},${q1(o.y - h * 0.06)}`, fill: "none", stroke: o.sheen || "#9fb6c2", "stroke-width": Math.max(1.5, h * 0.09), "stroke-linecap": "round", opacity: 0.5 }, E.G);
        E.rings = Array.from({ length: 10 }, () => el("ellipse", { fill: "none", stroke: "#d9e8ee", "stroke-width": 1.4, opacity: 0 }, E.G));
        E.w = w; E.h = h;
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const rk = o.rain === false ? 0 : o.rain === true ? 1 : Math.max(rainK(S, t), wetCfg(S) && wetCfg(S).rain ? 1 : 0), rate = (o.rate ?? 7) * rk, life = 0.7, w = E.w, h = E.h;
        let j = 0;
        if (rate > 0) { const per = 1 / rate, c0 = Math.floor(t / per); for (let c = c0; c > c0 - Math.ceil(life / per) - 1 && j < E.rings.length - 1; c--) { const r = rng(hash("pr" + (o.seed ?? 0) + ":" + c)), tb = c * per + r() * per * 0.5, age = t - tb; if (age < 0 || age > life) continue; const a = r() * 2 * Math.PI, m = Math.sqrt(r()) * 0.8, x = o.x + Math.cos(a) * m * w / 2, y = o.y + Math.sin(a) * m * h / 2, u = age / life, R = (3 + 16 * u) * (w / 160); const e = E.rings[j++]; e.setAttribute("cx", q1(x)); e.setAttribute("cy", q1(y)); e.setAttribute("rx", q1(R)); e.setAttribute("ry", q1(R * h / w * 1.6)); e.setAttribute("opacity", q3(0.75 * (1 - u))); } }
        if (o.drip) { const ev = o.every ?? 1.6, age = t % ev, u = age / 1.1; if (u < 1) { const e = E.rings[j++]; const R = (4 + 22 * u) * (w / 160); e.setAttribute("cx", q1(o.drip[0])); e.setAttribute("cy", q1(o.drip[1])); e.setAttribute("rx", q1(R)); e.setAttribute("ry", q1(R * h / w * 1.6)); e.setAttribute("opacity", q3(0.8 * (1 - u))); } }
        for (; j < E.rings.length; j++) E.rings[j].setAttribute("opacity", 0);
        E.sheen.setAttribute("opacity", q3(0.45 + 0.1 * Math.sin(t * 0.7)));
      },
    };

    // ---------------------------------------------------------------- 8. for the tools (foley.mjs, validate): what the water does
    const W43S = {
      surfNow, strokeNow, wadeDepth: (S, A, t) => (A && A.cur ? wadeDepth(S, A, A.cur, t) : 0), rainOn, groundWet, rainK,
      climbs: (S) => S.list.flatMap((A) => (A._cl43 || []).map((G) => ({ key: A.key, T: G.T, dur: G.dur, how: G.how }))),
      rises: (S) => S.list.flatMap((A) => (A._sf43 || []).map((R) => ({ key: A.key, T: R.T, dur: R.dur }))),
    };
    window.H2Stage.W43 = W43S;
  }
