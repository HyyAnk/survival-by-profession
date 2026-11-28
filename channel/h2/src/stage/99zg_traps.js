  // ================================================================ TRAP KIT (2026-11-29, no motion level) — guide/traps.md
  // Set → wait → trigger, worked out by the engine: OBJ `trap` of kind wire (a tripwire with cans / bells: the alarm rings when someone walks
  // through it, a dead one trips and falls, gets up and comes on), stakes (a row of sharpened stakes: the dead walking into it are stopped
  // and pound against it), pit (a covered pit: the cover breaks under the first one over it and it drops out of sight) and lure (a radio /
  // clock / chimes making noise: the aware dead come to it). Who crosses and when is found from the actors' own paths; a crossing makes the
  // alarm, a stealth noise (the aware dead hear it), foley, and the dead one's reaction. Step `set_trap` (kneel and set it: it appears as
  // the hands work), `step_over` (the existing careful step: the wire stays quiet). Opt-in: a shot without `trap` objects draws as before.
  //   OBJ trap { id, kind: "wire" | "stakes" | "pit" | "lure",
  //     wire / stakes: from: [x, y], to: [x, y] (two FLOOR points: the line across the path), alarm?: "cans" | "bells" | false ("cans", wire),
  //       trip? (true: the dead fall over it), face?: ±1 (stakes: the side the points face; default toward the first dead one), h? (m, 0.9)
  //     pit: x, y (the centre on the floor), w? (m, 1.6), cover? (true: planks + leaves until it breaks), stuck? (false: the one in it drops
  //       out of sight; true: it sticks half in, arms reaching)
  //     lure: x, y, what?: "radio" | "clock" | "chimes" ("radio"), sound?: t | [[t0, t1]] (default: from when it is set), every? (s, 0.9), r? (m, 14: how far it carries)
  //     owner?: key (never sets it off), trip?: [t…] (wire / lure: set off at these times too — a crowd, off screen), hits?: [t…] (stakes),
  //     break?: t (pit), victims?: "dead" (default) | "all" (the living fall too), at?, until? }
  //   step set_trap: "<id>" | { trap, dur? (2.2) } — the actor goes to the trap (if > 0.6 m), kneels and works at it; it appears as it is set
  //   H2Stage.TRAPS: events (foley) / summary / warn (validate `trap:`).
  {
    const f1r = (v) => (Math.round(v * 10) / 10).toString(), f3r = (v) => (Math.round(v * 1000) / 1000).toString();
    const isObjR = (v) => !!v && typeof v === "object" && !Array.isArray(v);
    const hidR = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const smR = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const guardR2 = (k) => { if (OBJ[k]) throw new Error("H2 stage: trap object name taken: " + k); };
    const ppmR = (S, x, y) => (scaleAt(S.plate, y, x) * 100) / 1.75;
    const withCurR = (S, fn) => { const pc = CUR; CUR = S; try { return fn(); } finally { CUR = pc; } };
    const isDead = (A) => A.spec && A.spec.kind === "zombie";
    const cross2 = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const awareShot = (S) => { const st = S.shot.stage || {}, on = (v) => v != null && v !== false; return on(st.stealth) || on(st.aware) || (st.crowd || []).some((C) => C && on(C.aware)) || S.list.some((A) => on(A.aware)); };
    const noiseR = (S, n) => { if (!awareShot(S)) return; const st = S.shot.stage; st.noises = [...(st.noises || []), n]; };
    const tOn = (o, t) => (o.at == null || t >= o.at) && (o.until == null || t < o.until);
    function ik2R(sh, T, L1, L2) {
      const dx = T[0] - sh[0], dy = T[1] - sh[1], d0 = Math.hypot(dx, dy) || 1e-3, d = clamp(d0, Math.abs(L1 - L2) + 0.5, (L1 + L2) * 0.985), a = Math.atan2(dy, dx);
      const B = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), e1 = [sh[0] + Math.cos(a + B) * L1, sh[1] + Math.sin(a + B) * L1], e2 = [sh[0] + Math.cos(a - B) * L1, sh[1] + Math.sin(a - B) * L1];
      return [e1[1] >= e2[1] ? e1 : e2, [sh[0] + Math.cos(a) * d, sh[1] + Math.sin(a) * d]];
    }
    // the trap's anchor (where its setter kneels) and its geometry
    const anchorOf = (o) => (o.kind === "wire" || o.kind === "stakes" ? o.from : [o.x, o.y]);
    function pitGeom(S, o) { const ppm = ppmR(S, o.x, o.y), rx = ((o.w ?? 1.6) / 2) * ppm; return { ppm, rx, ry: rx * 0.3 }; }

    // ---------------------------------------------------------------- mount: setting, crossings, reactions
    HOOKS.onMount("traps", {
      pre(S) {
        const traps = S.objs.filter((ob) => ob.o.type === "trap");
        if (!traps.length && !S.list.some((A) => (A.do || []).some((q) => q && q.set_trap))) return;
        const warn = hidR(S, "_trwarn", []), events = hidR(S, "_trEv", []), st = S.shot.stage, D = S.shotDur || 4;
        const byId = (id) => (traps.find((ob) => ob.o.id === id) || {}).o || null;
        for (const ob of traps) { const o = ob.o; hidR(o, "_trig", []); hidR(o, "_setT", null); if (o.kind === "stakes" && o.from && o.to && o.z == null) hidR(o, "_z", (o.from[1] + o.to[1]) / 2); if ((o.kind === "stakes" || o.kind === "pit") && !ob.sortable) { if (ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); ob.sortable = true; } if (!["wire", "stakes", "pit", "lure"].includes(o.kind)) warn.push(`trap ${o.id}: unknown kind "${o.kind}"`); }
        // 1. set_trap steps: go to it, kneel, the hand at work; the trap appears over the window
        for (const A of S.list) {
          const L = A.do || []; if (!L.some((q) => q && q.set_trap)) continue;
          const add = [];
          for (const q of L) {
            if (!q || !q.set_trap || typeof q.t !== "number") continue;
            const W = isObjR(q.set_trap) ? q.set_trap : { trap: q.set_trap }, o = byId(W.trap);
            if (!o) { warn.push(`${A.key}: set_trap — no trap "${W.trap}"`); continue; }
            const c0 = withCurR(S, () => actorState(A, q.t, S.plate)), ap = anchorOf(o), ppm = ppmR(S, c0.x, c0.y);
            let T = q.t; const face = Math.sign(ap[0] - c0.x) || c0.face || 1, stand = [ap[0] - face * 0.35 * ppm, o.kind === "pit" ? o.y + pitGeom(S, o).ry + 0.15 * ppm : ap[1]];
            const d = Math.hypot(stand[0] - c0.x, stand[1] - c0.y);
            if (d > 0.6 * ppm) { const dur = clamp(d / (1.2 * ppm), 0.4, 3); add.push({ t: +T.toFixed(3), go: { to: [+stand[0].toFixed(1), +stand[1].toFixed(1)], gait: "walk", dur: +dur.toFixed(3), face } }); T += dur; }
            const dur = W.dur ?? 2.2;
            add.push({ t: +T.toFixed(3), pose: "kneel", blend: 0.25, face }, { t: +(T + dur + 0.1).toFixed(3), pose: typeof c0.pose === "string" ? c0.pose : "stand", blend: 0.3 });
            o._setT = [T + 0.25, T + dur];
            hidR(A, "_trSet", (A._trSet || []).concat([{ a: T + 0.2, b: T + dur, o }]));
            events.push({ T: T + 0.4, g: "rope-tie", why: `set ${o.kind}`, x: ap[0], actor: A.key });
          }
          if (add.length) A.do = [...L, ...add].sort((a, b) => a.t - b.t);
        }
        scanR(S, traps, "noise"); // the wire alarms' noise for the stealth simulation (from the planned paths)
        // 3. written triggers (a crowd, off screen) and the lures' noise
        for (const ob of traps) {
          const o = ob.o;
          for (const t of o.trip || []) { o._trig.push({ t, x: (o.from || [o.x])[0], y: (o.from || [0, o.y])[1], manual: true }); if (o.kind === "wire") { events.push({ T: t, g: "cans-ring", why: "the wire set off", x: (o.from || [0])[0] }); noiseR(S, { t, at: o.from, r: 12, kind: "cans" }); } }
          for (const t of o.hits || []) o._trig.push({ t, pound: true });
          if (o.kind === "pit" && o.break != null && !o._broke) hidR(o, "_broke", o.break);
          if (o.kind === "lure") {
            const win = Array.isArray(o.sound) ? o.sound : [[typeof o.sound === "number" ? o.sound : o._setT ? o._setT[1] : 0, D]], ev = o.every ?? 0.9;
            for (const [a, b] of win) for (let t = a; t < Math.min(b, D); t += ev) { o._trig.push({ t, ring: true }); noiseR(S, { t, at: [o.x, o.y], r: o.r ?? 14, kind: "lure" }); }
          }
          o._trig.sort((a, b) => a.t - b.t);
        }
      },
      // after every other pass (stealth rewrites the dead's walks): who really crosses what, on the final paths
      post(S) {
        const traps = S.objs.filter((ob) => ob.o.type === "trap"); if (!traps.length) return;
        scanR(S, traps, "act");
        for (const ob of traps) ob.o._trig.sort((a, b) => a.t - b.t);
      },
    });
    // who crosses what, and when (the actors' own paths, sampled every 0.05 s). mode "noise": only the wires' alarm noise for stealth (pre);
    // "act": the reactions, the trigger list, foley (post, on the final paths)
    function scanR(S, traps, mode) {
      const warn = S._trwarn || hidR(S, "_trwarn", []), events = S._trEv || hidR(S, "_trEv", []), st = S.shot.stage, D = S.shotDur || 4, act = mode === "act";
        const DT = 0.05, N = Math.ceil(D / DT);
        for (const A of S.list) {
          if (A.spec.kind === "animal") continue;
          const path = []; for (let i = 0; i <= N; i++) { const t = Math.min(D, i * DT), c = withCurR(S, () => actorState(A, t, S.plate)); path.push({ t, x: c.x, y: c.y, ok: !c.hidden && !c.down && !A.ride }); }
          const over = (A.do || []).filter((q) => q && q.step_over).map((q) => [q.t, q.t + ((isObjR(q.step_over) && q.step_over.dur) || 1.1) + 0.2]);
          const finalP = path[path.length - 1];
          for (const ob of traps) {
            const o = ob.o; if (o.owner === A.key || o.kind === "lure") continue;
            const ready = o._setT ? o._setT[1] : -1;
            let hit = null;
            for (let i = 1; i < path.length && !hit; i++) {
              const p0 = path[i - 1], p1 = path[i]; if (!p0.ok || !p1.ok || p1.t < ready) continue;
              if (o.kind === "pit") { const G = pitGeom(S, o), inside = ((p1.x - o.x) / G.rx) ** 2 + ((p1.y - o.y) / (G.ry * 1.6)) ** 2 < 1; if (inside) hit = { t: p1.t, x: p1.x, y: p1.y, prev: p0 }; continue; }
              const a = o.from, b = o.to, s0 = cross2(a, b, [p0.x, p0.y]), s1 = cross2(a, b, [p1.x, p1.y]);
              if (s0 === 0 || Math.sign(s0) === Math.sign(s1)) continue;
              const k = s0 / (s0 - s1), px = lerp(p0.x, p1.x, k), py = lerp(p0.y, p1.y, k), L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, u = ((px - a[0]) * (b[0] - a[0]) + (py - a[1]) * (b[1] - a[1])) / (L2 || 1);
              if (u < -0.05 || u > 1.05) continue;
              hit = { t: lerp(p0.t, p1.t, k), x: px, y: py, prev: p0, dir: Math.sign(p1.x - p0.x) || 1 };
            }
            if (!hit) continue;
            const stepping = over.some(([a, b]) => hit.t >= a && hit.t <= b);
            const victim = isDead(A) || o.victims === "all";
            if (o.kind === "wire" && stepping) continue; // stepped over with care: quiet
            if (!act) { if (o.kind === "wire" && victim) noiseR(S, { t: hit.t, at: [hit.x, hit.y], r: o.alarm === false ? 4 : 12, kind: "cans" }); continue; }
            if (!victim) { warn.push(`${A.key} walks ${o.kind === "pit" ? "into the pit" : "through the " + o.kind} "${o.id}" at ${hit.t.toFixed(1)} s — step_over / walk round it, or victims: "all"`); if (o.kind === "pit" || o.kind === "stakes") continue; }
            o._trig.push({ t: hit.t, actor: A.key, x: hit.x, y: hit.y });
            const ppm = ppmR(S, hit.x, hit.y), add = [];
            if (o.kind === "wire") {
              events.push({ T: hit.t, g: o.alarm === false ? "fence-rattle" : "cans-ring", why: `${A.key} through the wire`, x: hit.x, actor: A.key });
              if (victim && o.trip !== false) {
                const rest = Math.max(0, D - hit.t - 2.7), dest = [finalP.x, finalP.y], far = Math.hypot(dest[0] - hit.x, dest[1] - hit.y);
                add.push({ t: +hit.t.toFixed(3), down: "fwd" }, { t: +(hit.t + 1.5).toFixed(3), rise: true });
                if (far > 0.3 * ppm && rest > 0.3) add.push({ t: +(hit.t + 2.7).toFixed(3), go: { to: dest, gait: isDead(A) ? "shamble" : "walk", dur: +Math.max(0.5, Math.min(rest, far / (0.9 * ppm))).toFixed(3) } });
              }
            } else if (o.kind === "stakes") {
              const back = (0.3 + 0.42 * (o.h ?? 1.1)) * ppm, sp = [hit.x - hit.dir * back, hit.y]; // short of the points
              add.push({ t: +Math.max(0, hit.t - 0.12).toFixed(3), go: { to: [+sp[0].toFixed(1), +sp[1].toFixed(1)], dur: 0.14 } }, { t: +(hit.t + 0.05).toFixed(3), pose: "z_bang", blend: 0.15, face: hit.dir });
              for (let k = 0; k < 6; k++) { const th = hit.t + 0.3 + k * 0.55; if (th < D) { o._trig.push({ t: th, actor: A.key, x: sp[0], y: sp[1], pound: true }); if (k % 2 === 0) events.push({ T: th, g: "fence-rattle", why: `${A.key} pounds the stakes`, x: sp[0], actor: A.key }); } }
              if (o.face == null) hidR(o, "_face", -hit.dir);
            } else if (o.kind === "pit") {
              const G = pitGeom(S, o), cx = clamp(hit.x, o.x - G.rx * 0.6, o.x + G.rx * 0.6);
              add.push({ t: +hit.t.toFixed(3), go: { to: [+cx.toFixed(1), o.y], dur: 0.12 } }, { t: +(hit.t + 0.02).toFixed(3), pose: o.stuck ? "z_bang" : "z_bang", blend: 0.08 });
              hidR(A, "_trPit", { t: hit.t, o, cy: o.y, ry: G.ry, drop: (o.stuck ? 0.55 : 0.95) * (A.spec.height || 1) * scaleAt(S.plate, o.y, o.x) * 100 });
              if (!o.stuck) add.push({ t: +(hit.t + 0.4).toFixed(3), hide: true });
              if (o.cover !== false && !o._broke) { hidR(o, "_broke", hit.t); events.push({ T: hit.t, g: "cp-crash-wood", why: "the pit cover gives way", x: o.x }); }
              events.push({ T: hit.t + 0.35, g: "fall-wood", why: `${A.key} drops into the pit`, x: o.x, actor: A.key });
            }
            // a held / fallen dead one stops walking: its later walks go (a tripped one's come back after it is up)
            const cutFrom = hit.t - 0.13, cutTo = o.kind === "wire" ? hit.t + 2.6 : 1e9;
            const keep = (A.do || []).filter((q) => !(q && q.go && q.t >= cutFrom && q.t < cutTo && !q._tr));
            for (const q of add) if (q.go) hidR(q, "_tr", true);
            if (add.length) A.do = [...keep, ...add].sort((a, b) => a.t - b.t);
          }
        }
    }
    // the setter's hand at the trap (with a small working jiggle); the one in the pit drops below the rim
    HOOKS.onJoints("traps", (A, st, t, depth, J) => {
      if (!A || !st) return J;
      const P = A._trPit;
      if (P && t >= P.t) { const u = smR((t - P.t) / 0.35); st.y = P.cy + u * P.drop; st.z = P.cy - P.ry - 1; }
      const W = A._trSet && A._trSet.find((w) => t >= w.a && t <= w.b);
      if (!W || !J || !Array.isArray(J.hand) || !J.sh || (J.view && J.view !== "side")) return J;
      const hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1, ap = anchorOf(W.o); if (!Number.isFinite(st.x) || !(hs > 0)) return J;
      const k = smR(Math.min((t - W.a) / 0.25, (W.b - t) / 0.25)), j = Math.sin(t * 19) * 2.2;
      const tgt = [(ap[0] - st.x) / (f * hs) + j, (ap[1] - st.y) / hs - 10 + Math.cos(t * 13) * 1.6], h = 1, e0 = J.elbow[h], h0 = J.hand[h]; if (!e0 || !h0) return J;
      const T = [lerp(h0[0], tgt[0], k), lerp(h0[1], tgt[1], k)], L1 = Math.hypot(e0[0] - J.sh[0], e0[1] - J.sh[1]), L2 = Math.hypot(h0[0] - e0[0], h0[1] - e0[1]);
      const [e, hd] = ik2R(J.sh, T, L1, L2), elbow = J.elbow.slice(), hand = J.hand.slice(); elbow[h] = e; hand[h] = hd;
      return { ...J, elbow, hand };
    });

    // ---------------------------------------------------------------- OBJ trap: the drawing
    guardR2("trap");
    const INKR = "#141414";
    const setU = (o, t) => (o._setT ? smR((t - o._setT[0]) / Math.max(0.1, o._setT[1] - o._setT[0])) : 1);
    const lastTrig = (o, t, f) => { let r = null; for (const g of o._trig || []) { if (g.t > t) break; if (!f || f(g)) r = g; } return r; };
    OBJ.trap = {
      make(g, o) { const E = { G: el("g", {}, g), built: false }; return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!E.built) { E.built = true; build(E, o, S); }
        ({ wire: drawWire, stakes: drawStakes, pit: drawPit, lure: drawLure }[o.kind] || (() => {}))(E, o, t, S);
      },
    };
    function build(E, o, S) {
      const G = E.G;
      if (o.kind === "wire") {
        const ppm = ppmR(S, o.from[0], o.from[1]); E.ppm = ppm; E.h = 0.13 * ppm;
        E.posts = [o.from, o.to].map((p) => el("path", { d: `M${f1r(p[0])},${f1r(p[1])} l${f1r(-0.02 * ppm)},${f1r(-0.2 * ppm)}`, stroke: "#6b4f32", "stroke-width": f1r(Math.max(2, 0.025 * ppm)), "stroke-linecap": "round" }, G));
        E.under = el("path", { fill: "none", stroke: INKR, "stroke-width": f1r(Math.max(2.4, 0.012 * ppm)), opacity: 0.55 }, G); E.line = el("path", { fill: "none", stroke: "#f4efe2", "stroke-width": f1r(Math.max(1.4, 0.007 * ppm)), opacity: 0.95 }, G);
        const n = o.alarm === false ? 0 : Math.max(2, Math.round(Math.hypot(o.to[0] - o.from[0], o.to[1] - o.from[1]) / (0.35 * ppm)));
        E.cans = Array.from({ length: n }, (_, i) => { const cg = el("g", {}, G); const w = 0.07 * ppm, h = 0.1 * ppm; el("path", { d: `M0,0 v${f1r(0.03 * ppm)}`, stroke: "#e8e2d2", "stroke-width": 0.8 }, cg); el("path", { d: o.alarm === "bells" ? `M${f1r(-w / 2)},${f1r(0.03 * ppm + h)} q0,${f1r(-h)} ${f1r(w / 2)},${f1r(-h)} q${f1r(w / 2)},0 ${f1r(w / 2)},${f1r(h)} Z` : `M${f1r(-w / 2)},${f1r(0.03 * ppm)} h${f1r(w)} v${f1r(h)} h${f1r(-w)} Z`, fill: o.alarm === "bells" ? "#d9a63a" : "#b9bec2", stroke: INKR, "stroke-width": 1.1 }, cg); return { g: cg, u: (i + 0.5) / n }; });
        E.rings = el("path", { fill: "none", stroke: "#f1f1ea", "stroke-width": 1.4, opacity: 0 }, G);
      } else if (o.kind === "stakes") {
        const ppm = ppmR(S, o.from[0], o.from[1]); E.ppm = ppm; const len = Math.hypot(o.to[0] - o.from[0], o.to[1] - o.from[1]), n = Math.max(3, Math.round(len / (0.18 * ppm)));
        E.sh = el("g", {}, G); E.n = n;
        E.bar = el("path", { fill: "none", stroke: "#4a321d", "stroke-width": f1r(Math.max(3, 0.045 * ppm)), "stroke-linecap": "round" }, E.sh);
        E.stakes = Array.from({ length: n }, () => el("path", { fill: "#8a6339", stroke: INKR, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.sh));
      } else if (o.kind === "pit") {
        const P = pitGeom(S, o); Object.assign(E, P);
        const id = String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "") + "tp" + (o.id || "");
        E.hole = el("ellipse", { cx: f1r(o.x), cy: f1r(o.y), rx: f1r(P.rx), ry: f1r(P.ry), fill: "#17120d", stroke: "#3a2c1d", "stroke-width": 2 }, null);
        S.back.appendChild(E.hole); // the hole is ON the floor: behind every figure
        E.cover = el("g", {}, null); S.back.appendChild(E.cover);
        el("ellipse", { cx: f1r(o.x), cy: f1r(o.y), rx: f1r(P.rx * 1.06), ry: f1r(P.ry * 1.12), fill: "#7a6a45", stroke: "#4b3f28", "stroke-width": 1.5 }, E.cover);
        for (let k = -3; k <= 3; k++) el("path", { d: `M${f1r(o.x + k * P.rx * 0.27)},${f1r(o.y - P.ry * 0.9)} l${f1r(P.rx * 0.06)},${f1r(P.ry * 1.8)}`, stroke: "#5c4a2c", "stroke-width": 2 }, E.cover);
        for (let k = 0; k < 18; k++) { const a = (k * 2.39996) % 6.283, r = 0.85 * Math.sqrt((k + 0.5) / 18); el("ellipse", { cx: f1r(o.x + Math.cos(a) * r * P.rx), cy: f1r(o.y + Math.sin(a) * r * P.ry), rx: f1r(0.03 * P.ppm), ry: f1r(0.015 * P.ppm), fill: k % 2 ? "#6e7f3e" : "#8a6f3a" }, E.cover); }
        // the floor in front of the pit, cut from the plate: it hides what drops below the near rim
        const defs = el("defs", {}, S.back), cp = el("clipPath", { id }, defs);
        const pts = []; for (let k = 0; k <= 16; k++) { const a = Math.PI * (k / 16); pts.push([o.x + Math.cos(a) * P.rx, o.y + Math.sin(a) * P.ry]); }
        const deep = 2.4 * P.ppm, order = [...pts, [o.x - P.rx * 1.02, o.y + deep], [o.x + P.rx * 1.02, o.y + deep]]; // the near rim right → left, then down
        el("polygon", { points: order.map((q) => q.map(f1r).join(",")).join(" ") }, cp);
        // the plate itself (with its painted margins when it has them: the camera may look past the core frame)
        const m = ((data().plates || {})[S.plate] || {}).ext, e = Array.isArray(m) ? m.map((v) => Math.max(0, +v || 0)) : m > 0 ? [m, m, m, m] : [0, 0, 0, 0], big = e.some(Boolean);
        const url = (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", big ? S.plate + "__ext" : S.plate);
        const g = el("g", { "clip-path": `url(#${id})` }, null); el("image", { href: url, x: f1r(-7.5 - 1935 * e[0]), y: f1r(-1080 * e[1]), width: f1r(1935 * (1 + e[0] + e[2])), height: f1r(1080 * (1 + e[1] + e[3])), preserveAspectRatio: "none" }, g);
        S.fg.push({ g, z: o.y + P.ry, id: "trap_pit_" + (o.id || ""), poly: order });
      } else if (o.kind === "lure") {
        const ppm = ppmR(S, o.x, o.y); E.ppm = ppm; const w = 0.24 * ppm, h = 0.15 * ppm, what = o.what || "radio";
        if (what === "radio") { el("path", { d: `M${f1r(o.x - w / 2)},${f1r(o.y - h)} h${f1r(w)} v${f1r(h)} h${f1r(-w)} Z`, fill: "#3b4148", stroke: INKR, "stroke-width": 1.4 }, E.G); el("circle", { cx: f1r(o.x - w * 0.22), cy: f1r(o.y - h * 0.5), r: f1r(h * 0.3), fill: "#8d969c", stroke: INKR, "stroke-width": 1 }, E.G); el("path", { d: `M${f1r(o.x + w * 0.3)},${f1r(o.y - h)} l${f1r(0.08 * ppm)},${f1r(-0.22 * ppm)}`, stroke: INKR, "stroke-width": 1.4 }, E.G); E.led = el("circle", { cx: f1r(o.x + w * 0.2), cy: f1r(o.y - h * 0.7), r: f1r(0.012 * ppm), fill: "#ff5a3a" }, E.G); }
        else if (what === "clock") { el("circle", { cx: f1r(o.x), cy: f1r(o.y - h * 0.6), r: f1r(h * 0.55), fill: "#e9e4d6", stroke: INKR, "stroke-width": 1.4 }, E.G); el("path", { d: `M${f1r(o.x - h * 0.45)},${f1r(o.y - h * 1.1)} a${f1r(h * 0.18)},${f1r(h * 0.18)} 0 0,1 ${f1r(h * 0.3)},0 M${f1r(o.x + h * 0.15)},${f1r(o.y - h * 1.1)} a${f1r(h * 0.18)},${f1r(h * 0.18)} 0 0,1 ${f1r(h * 0.3)},0`, fill: "#c9a23a", stroke: INKR, "stroke-width": 1 }, E.G); E.led = el("path", { d: `M${f1r(o.x)},${f1r(o.y - h * 0.6)} l0,${f1r(-h * 0.35)} M${f1r(o.x)},${f1r(o.y - h * 0.6)} l${f1r(h * 0.25)},0`, stroke: INKR, "stroke-width": 1.2 }, E.G); }
        else { for (let k = 0; k < 4; k++) el("path", { d: `M${f1r(o.x - w * 0.3 + k * w * 0.2)},${f1r(o.y - h * 2.2)} v${f1r(h * (1.1 + 0.25 * (k % 2)))}`, stroke: "#b9bec2", "stroke-width": f1r(Math.max(2, 0.02 * ppm)), "stroke-linecap": "round" }, E.G); el("path", { d: `M${f1r(o.x - w * 0.4)},${f1r(o.y - h * 2.25)} h${f1r(w * 0.8)}`, stroke: "#6b4f32", "stroke-width": 2 }, E.G); }
        E.rings = el("path", { fill: "none", stroke: "#f1f1ea", "stroke-width": 1.6, opacity: 0.9 }, E.G);
      }
    }
    function drawWire(E, o, t) {
      const u = setU(o, t), a = o.from, b = [lerp(o.from[0], o.to[0], u), lerp(o.from[1], o.to[1], u)], h = E.h;
      const g = lastTrig(o, t), jt = g ? t - g.t : 9, jolt = jt < 1.4 ? Math.exp(-jt * 3.2) * Math.sin(jt * 26) : 0, sag = 0.04 * E.ppm * jolt;
      E.posts[1].setAttribute("opacity", u >= 0.98 ? 1 : 0);
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h + sag + 0.01 * E.ppm];
      E.under.setAttribute("d", u > 0.01 ? `M${f1r(a[0])},${f1r(a[1] - h)} Q${f1r(mid[0])},${f1r(mid[1])} ${f1r(b[0])},${f1r(b[1] - h)}` : "");
      E.line.setAttribute("d", u > 0.01 ? `M${f1r(a[0])},${f1r(a[1] - h)} Q${f1r(mid[0])},${f1r(mid[1])} ${f1r(b[0])},${f1r(b[1] - h)}` : "");
      let rd = "";
      for (const c of E.cans) {
        if (c.u > u) { c.g.setAttribute("opacity", 0); continue; }
        const x = lerp(o.from[0], o.to[0], c.u), y = lerp(o.from[1], o.to[1], c.u) - h + sag * 4 * c.u * (1 - c.u), sw = jt < 1.4 ? 26 * jolt * (c.u < 0.5 ? 1 : -1) : 2 * Math.sin(t * 1.7 + c.u * 9);
        c.g.setAttribute("opacity", 1); c.g.setAttribute("transform", `translate(${f1r(x)},${f1r(y)}) rotate(${f1r(sw)})`);
        if (jt < 0.8) { const R = (0.05 + 0.25 * jt) * E.ppm; rd += `M${f1r(x - R)},${f1r(y - 0.05 * E.ppm)} a${f1r(R)},${f1r(R * 0.7)} 0 0,1 ${f1r(2 * R)},0 `; }
      }
      E.rings.setAttribute("d", rd); E.rings.setAttribute("opacity", jt < 0.8 ? f3r(0.9 * (1 - jt / 0.8)) : 0);
    }
    function drawStakes(E, o, t) {
      const u = setU(o, t), face = o.face ?? o._face ?? 1, H = (o.h ?? 1.1) * E.ppm, a = o.from, b = o.to;
      const g = lastTrig(o, t, (q) => q.pound || !q.manual), jt = g ? t - g.t : 9, sh = jt < 0.4 ? Math.sin(jt * 60) * (1 - jt / 0.4) * 2.2 : 0;
      E.sh.setAttribute("transform", `translate(${f1r(sh)},0)`);
      const ends = []; let bar = "";
      E.stakes.forEach((p, i) => {
        const k = (i + 0.5) / E.n; if (k > u + 1e-6) { p.setAttribute("d", ""); return; }
        const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k), lean = face * 0.42 * H, tip = [x + lean, y - H * 0.92], w = Math.max(3.5, 0.06 * E.ppm);
        p.setAttribute("d", `M${f1r(x - w)},${f1r(y)} L${f1r(tip[0] - w * 0.6)},${f1r(tip[1] + w * 2)} L${f1r(tip[0])},${f1r(tip[1])} L${f1r(tip[0] + w * 0.6)},${f1r(tip[1] + w * 2)} L${f1r(x + w)},${f1r(y)} Z`);
        ends.push([x + lean * 0.42, y - H * 0.4]);
      });
      if (ends.length > 1) bar = `M${f1r(ends[0][0] - 6)},${f1r(ends[0][1])} L${f1r(ends[ends.length - 1][0] + 6)},${f1r(ends[ends.length - 1][1])}`;
      E.bar.setAttribute("d", bar);
    }
    function drawPit(E, o, t) {
      const br = o._broke, cov = o.cover !== false;
      if (E.cover) { if (!cov) E.cover.setAttribute("opacity", 0); else if (br == null || t < br) E.cover.setAttribute("opacity", f3r(setU(o, t))); else { const u = clamp((t - br) / 0.3, 0, 1); E.cover.setAttribute("opacity", f3r(1 - u)); E.cover.setAttribute("transform", `translate(0,${f1r(u * 0.25 * E.ppm)})`); } }
      if (E.hole) E.hole.setAttribute("opacity", f3r(o._setT ? setU(o, t) : 1));
    }
    function drawLure(E, o, t) {
      const g = lastTrig(o, t, (q) => q.ring), jt = g ? t - g.t : 9, x = o.x, y = o.y - 0.18 * E.ppm;
      let d = ""; if (jt < 0.7) for (const k of [0, 0.25]) { const v = jt - k; if (v < 0) continue; const R = (0.08 + 0.5 * v) * E.ppm; d += `M${f1r(x + R * 0.7)},${f1r(y - R * 0.7)} a${f1r(R)},${f1r(R)} 0 0,1 0,${f1r(R * 1.4)} M${f1r(x - R * 0.7)},${f1r(y - R * 0.7)} a${f1r(R)},${f1r(R)} 0 0,0 0,${f1r(R * 1.4)} `; }
      E.rings.setAttribute("d", d); E.rings.setAttribute("opacity", jt < 0.7 ? f3r(0.9 * (1 - jt / 0.7)) : 0);
      if (E.led) E.led.setAttribute("opacity", g && jt < 0.3 ? 1 : 0.5);
      E.G.setAttribute("opacity", f3r(o._setT ? setU(o, t) : 1));
    }
    window.H2Stage.TRAPS = {
      events(S) { return (S._trEv || []).map((e) => ({ T: e.T, g: e.g, vol: e.g === "cans-ring" ? 0.85 : 0.7, why: e.why, key: `trap_${e.g}_${e.T.toFixed(2)}`, x: e.x, actor: e.actor })); },
      summary(S) { return { traps: S.objs.filter((ob) => ob.o.type === "trap").map((ob) => ({ id: ob.o.id, kind: ob.o.kind, set: ob.o._setT, trig: (ob.o._trig || []).filter((g) => !g.pound && !g.ring).map((g) => `${g.actor || "manual"}@${g.t.toFixed(2)}`) })), warn: S._trwarn || [] }; },
    };
  }
