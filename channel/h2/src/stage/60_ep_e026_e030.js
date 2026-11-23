  // ================================================================ H2-E026 sword kit (stage side, sculptor, 2026-11-03)
  // Steps: draw_sword (the draw from the back sheath), sheathe (slid home), blade_snap (the First breaks: the stump stays in the
  // hand, the blade spins away across the floor and lies). Strike `clash` (blade on blade: spark, both recoil, `bend` folds a
  // replica, `snap` breaks the target's sword). Objects: clash (the spark), sword_piece (the broken blade from a blade_snap: flight → skid → lies),
  // sword_free (a sword on its own: in the Stone, on the bar, on a hook, by a door; `grab` = taken into an actor's hands). A lefty
  // actor (actor or cast `lefty: true`) gets every sword pose left-handed. A sword kill (strike weight "kill") adds a dry dust puff.
  // Rig side + every field: rig.js "H2-E026 sword kit"; guide: H2_SHOT_GUIDE "Engine pass (H2-E026 sword kit)".
  let H2_E026SW = null;
  {
    const SWH = H.SWORD;
    const isLefty = (A) => !!(A.lefty ?? (A.spec && A.spec.lefty));
    const lefty = (A, p) => (p && typeof p === "object" && p.sword && !p.lefty && isLefty(A) ? { ...p, lefty: true } : p);
    const propFor = (A, prop) => (prop.lefty == null && isLefty(A) ? { ...prop, lefty: true } : prop);
    const swordPose = (name) => { if (!name) return null; try { const p = poseOf(name); return p && p.sword ? p : null; } catch (e) { return null; } };
    const propAtT = (A, T) => { let p = A.prop || null; for (const s of A.do || []) { if (s.t > T) break; if (s.prop !== undefined) p = s.prop; } return typeof p === "string" ? { type: p } : p; };
    const sheathStyle = (A) => { const b = ((A.spec && A.spec.body) || []).find((x) => x.type === "sheath"); return (b && b.style) || "stone"; };
    let made = 0;
    const addObj = (S, o) => { const g = el("g", {}, S.front); o._stage = S; S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}sw${made++}`), sortable: false }); };
    const hold = (A, T, W) => { (A.holds ||= []).push([T, W.hold, W.catch]); A.holds.sort((a, b) => a[0] - b[0]); };
    // a clash steps in until the attacker's blade (30 units past its fist) meets the defender's blade at the same height — not the
    // body: the correction (units) the strike step-in takes off its usual reach (− = stand further off)
    const clashBack = (B, T, aPose) => {
      const pb = swordPose(poseBefore(B, T)), pa = swordPose(aPose);
      if (!pb || !pa) return 0;
      const JA = joints(pa), JB = joints(lefty(B, pb)), P = H.toolTip(JA, 30), h = JB.hand[JB.sw.hand], tp = H.toolTip(JB, 50);
      const u = Math.abs(tp[1] - h[1]) < 1 ? 0.5 : clamp((P[1] - h[1]) / (tp[1] - h[1]), 0, 1), xd = lerp(h[0], tp[0], u);
      const xs = [...JA.hand, ...JA.foot].map((q) => q[0]); if (pa.reachTip != null) xs.push(H.toolTip(JA, pa.reachTip)[0]);
      return Math.max(...xs) + 2 - (P[0] + xd);
    };
    // where an actor is and how its joints sit at time T (the hit-stop clock included)
    const actorAtT = (A, S, T) => { const ta = aClock(A, T), st = actorState(A, ta, S.plate, 1), J = actorJoints(A, st, ta, 1); return { st, J, hs: (st.rideS || st.sNow || 1) * (A.spec.height || 1) }; };
    // the First breaks in A's hand at t: the stump stays (prop broken), a spark at the break, the blade piece flies to `to`
    const snapAt = (S, A, t, D, extra) => {
      const cur = propAtT(A, t) || { type: "sword", style: "first" };
      extra.push({ t, prop: { ...cur, broken: true } }, { t: t - 0.012, jolt: { lean: -7, ht: -4, dur: 0.32, in: 0.01 } });
      addObj(S, { type: "clash", actor: A.key, along: SWH.SWG + 14, at: t, size: D.spark ?? 1.15 });
      addObj(S, { type: "sword_piece", actor: A.key, at: t, to: D.to, flight: D.flight, spin: D.spin, arc: D.arc, slide: D.slide, style: cur.style || "first", s: D.s });
    };
    function pre(S) {
      for (const A of S.list) {
        if (!A.do || !A.do.some((s) => s.draw_sword || s.sheathe || s.blade_snap || s.strike || s.combo)) continue;
        const extra = [];
        A.do = A.do.map((s) => {
          const t = s.t;
          if (s.draw_sword) { // hand to the hilt over the shoulder → the blade slides out → over the head → the guard (≈ 0.7 s)
            const D = s.draw_sword === true ? {} : s.draw_sword, k = (D.dur ?? 0.7) / 0.7, pr = D.prop || { type: "sword", style: sheathStyle(A) };
            extra.push({ t, pose: "sword_draw", blend: 0.2 * k }, { t: t + 0.2 * k, prop: pr }, { t: t + 0.22 * k, pose: "sword_draw_out", blend: 0.16 * k },
              { t: t + 0.38 * k, pose: "sword_draw_over", blend: 0.12 * k }, { t: t + 0.5 * k, pose: D.to || "sword_ready", blend: 0.2 * k });
          }
          if (s.sheathe) { // the reverse: over the head → point down into the mouth → slid home, the hand leaves the hilt (≈ 0.8 s)
            const D = s.sheathe === true ? {} : s.sheathe, k = (D.dur ?? 0.8) / 0.8;
            extra.push({ t, pose: "sword_draw_over", blend: 0.24 * k }, { t: t + 0.26 * k, pose: "sword_draw_out", blend: 0.14 * k }, { t: t + 0.42 * k, pose: "sword_draw", blend: 0.24 * k },
              { t: t + 0.68 * k, prop: null }, { t: t + 0.7 * k, pose: D.to || "stand", blend: 0.25 * k });
          }
          if (s.blade_snap) snapAt(S, A, t, s.blade_snap === true ? {} : s.blade_snap, extra);
          // a sword blow draws the arc of its striking point (sweet spot / point / pommel) unless the shot gives `smear` (false = none)
          if (s.strike && s.strike.smear === undefined) { const p = swordPose(s.strike.pose); if (p && p.reachTip != null) return { ...s, strike: { ...s.strike, smear: { tip: p.reachTip } } }; }
          if (s.combo && s.combo.smear === undefined) { const p = (s.combo.hits || []).map((h) => swordPose(typeof h === "string" ? h : h.pose)).find(Boolean); if (p && p.reachTip != null) return { ...s, combo: { ...s.combo, smear: { tip: p.reachTip } } }; }
          return s;
        });
        if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
      }
    }
    function post(S) {
      for (const A of S.list) {
        const mine = [];
        for (const s of A.do || []) {
          const K = s.strike;
          if (!K) continue;
          const B = K.target && S.actors[K.target], T = s.t, P0 = swordPose(K.pose);
          if (K.clash && B) {
            // blade meets blade: a bright spark on the attacker's blade, both freeze for the hit-stop, the defender is driven back a
            // little, the attacker rebounds; `bend` folds the defender's (replica) blade, `snap` breaks it
            const C = K.clash === true ? {} : K.clash, W = STRIKE[K.weight || "heavy"] || STRIKE.heavy, dir = Math.sign(spotBefore(B, T).x - spotBefore(A, T).x) || faceBefore(A, T);
            addObj(S, { type: "clash", actor: A.key, with: C.along == null ? B.key : null, along: C.along ?? 30, at: T, size: C.size ?? 1 });
            const bx = [{ t: T - 0.012, jolt: { lean: -8, ht: -4, dur: 0.34, in: 0.01 } }, { t: T, slide: { d: C.push ?? 5, dir, dur: 0.25 } }];
            if (C.bend != null) { const cur = propAtT(B, T); if (cur && cur.type === "sword") bx.push({ t: T, prop: { ...cur, bent: C.bend } }); }
            if (C.snap) snapAt(S, B, T, C.snap === true ? {} : C.snap, bx);
            B.do = [...(B.do || []), ...bx].sort((a, b) => a.t - b.t);
            if (K.stop !== false) hold(B, T, W);
            mine.push({ t: T + W.hold, jolt: { lean: -9, ht: -3, dur: 0.3 } });
            if (C.flash !== false) { const fx = (S.shot.stage.fx ||= {}); (fx.flash ||= []).push([T, 0.07, "#fff6d0", C.flash ?? 0.22]); }
          } else if (B && P0 && K.weight === "kill" && (K.hit || {}).kind !== "bullet" && (K.hit || {}).impact !== false) {
            addObj(S, { type: "bullet_hit", actor: B.key, pt: K.pt || "head", at: [T], kind: "body", size: 0.9 }); // the W01 dry dust puff
          }
        }
        if (mine.length) A.do = [...A.do, ...mine].sort((a, b) => a.t - b.t);
      }
    }
    // the clash spark: { actor (whose blade), with? (the other blade's holder: the spark goes where the blades cross), along? (units from the fist, 32), at, dur? (0.32), size?, x?, y? } — a white-gold
    // star on the blade, sparks flying out and dropping, a ring
    OBJ.clash = {
      make: (g, o) => {
        const r = rng(hash("clash" + (o.at || 0) + (o.actor || "")));
        return { ring: el("circle", { fill: "none", stroke: "#fff3b0", opacity: 0 }, g), core: el("path", { fill: "#fffbe8", stroke: "#ffc93a", "stroke-linejoin": "round", opacity: 0 }, g),
          S: Array.from({ length: 12 }, () => ({ e: el("path", { stroke: r() < 0.5 ? "#ffd25a" : "#fff6c8", "stroke-linecap": "round", opacity: 0 }, g), a: r() * 6.283, v: 0.6 + r() * 0.7, l: 0.6 + r() * 0.6 })) };
      },
      draw: (E, o, t, on, S) => {
        const a = o.at || 0, d = o.dur ?? 0.32, u = (t - a) / d, vis = on && u >= 0 && u <= 1;
        let x = o.x, y = o.y, k = o.size || 1;
        const A = o.actor && S.actors[o.actor];
        if (A && A.J && A.cur) {
          const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), W = (X, q) => { const h2 = (X.cur.rideS || X.cur.sNow || 1) * (X.spec.height || 1); return [X.cur.x + X.cur.face * q[0] * h2, X.cur.y + q[1] * h2]; };
          [x, y] = W(A, H.toolTip(A.J, o.along ?? 32)); k *= hs / 2.6;
          // with: the other sword's holder — the spark sits where the two blades cross (closest points of the two blade lines)
          const B = o.with && S.actors[o.with];
          if (B && B.J && B.J.sw && A.J.sw) {
            const b0 = W(B, B.J.hand[B.J.sw.hand]), b1 = W(B, H.toolTip(B.J, 50)), vx = b1[0] - b0[0], vy = b1[1] - b0[1], l2 = vx * vx + vy * vy || 1;
            let best = null;
            for (let i = 4; i <= 50; i += 2) { const a = W(A, H.toolTip(A.J, i)), uu = clamp(((a[0] - b0[0]) * vx + (a[1] - b0[1]) * vy) / l2, 0, 1), c = [b0[0] + uu * vx, b0[1] + uu * vy], dd = Math.hypot(a[0] - c[0], a[1] - c[1]); if (!best || dd < best.d) best = { d: dd, x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2 }; }
            x = best.x; y = best.y;
          }
        }
        if (!vis || x == null) { E.ring.setAttribute("opacity", 0); E.core.setAttribute("opacity", 0); E.S.forEach((p) => p.e.setAttribute("opacity", 0)); return; }
        const R = (15 + 9 * (1 - u)) * k * Math.min(1, u / 0.12 + 0.35), pts = [];
        for (let i = 0; i < 16; i++) { const an = (i / 16) * 6.283 + 0.2, rr = i % 4 === 0 ? R : i % 2 === 0 ? R * 0.5 : R * 0.2; pts.push(`${(x + Math.cos(an) * rr).toFixed(1)},${(y + Math.sin(an) * rr).toFixed(1)}`); }
        E.core.setAttribute("d", "M" + pts.join(" L") + " Z"); E.core.setAttribute("stroke-width", (1.2 * k).toFixed(2)); E.core.setAttribute("opacity", (1 - u * u).toFixed(3));
        E.ring.setAttribute("cx", x.toFixed(1)); E.ring.setAttribute("cy", y.toFixed(1)); E.ring.setAttribute("r", ((6 + 40 * u) * k).toFixed(1)); E.ring.setAttribute("stroke-width", (3 * k * (1 - u) + 0.3).toFixed(2)); E.ring.setAttribute("opacity", (0.8 * (1 - u)).toFixed(3));
        E.S.forEach((p) => {
          const d0 = (8 + 62 * p.v * u) * k, d1 = d0 + 10 * p.l * k * (1 - u * 0.6), sag = 26 * u * u * k;
          p.e.setAttribute("d", `M${(x + Math.cos(p.a) * d0).toFixed(1)},${(y + Math.sin(p.a) * d0 + sag).toFixed(1)} L${(x + Math.cos(p.a) * d1).toFixed(1)},${(y + Math.sin(p.a) * d1 + sag * 1.15).toFixed(1)}`);
          p.e.setAttribute("stroke-width", (1.6 * k).toFixed(2)); p.e.setAttribute("opacity", (1 - u).toFixed(3));
        });
      },
    };
    // sword_piece, the broken blade: { actor (who held it; the piece starts where the blade was at `at`) | from: [x, y], at, to?: [x, y] (where
    // it lands; default 260 px on in the facing direction, on the holder's foot line), flight? (0.55 s), spin? (2.5 turns), arc?
    // (60 px × size), slide? (40 px skid after landing), style? ("first"), s? (px per unit) } — spins through the air, lands, skids,
    // settles flat and stays
    const pieceStart = (o, S) => {
      const A = o.actor && S.actors[o.actor];
      if (A) {
        const { st, J, hs } = actorAtT(A, S, o.at || 0), q = H.toolTip(J, SWH.SWG + 14 + SWH.SWB / 2 - 7), ang = J.sw ? J.sw.aim : SWH.swCarryAng(J, 1), f = st.face || 1;
        return { x: st.x + f * q[0] * hs, y: st.y + q[1] * hs, rot: (f === 1 ? ang : 180 - ang) - 90, s: o.s || hs, floor: st.y, f };
      }
      if (o.from) { const s = o.s || scaleAt(S.plate, o.to ? o.to[1] : o.from[1]); return { x: o.from[0], y: o.from[1], rot: o.rot0 ?? 0, s, floor: o.from[1] + 50 * s, f: o.to ? Math.sign(o.to[0] - o.from[0]) || 1 : 1 }; }
      return null;
    };
    // (named sword_piece: the set-piece block below has its own OBJ.blade_piece { from, to } for a hand-placed piece)
    OBJ.sword_piece = {
      make: (g, o) => { const G = el("g", { opacity: 0 }, g); H.PROPS.blade_piece(G, o); return { G }; },
      draw: (E, o, t, on, S) => {
        const a = o.at || 0, P0 = on && t >= a ? o._st || (o._st = pieceStart(o, S)) : null;
        if (!P0) { E.G.setAttribute("opacity", 0); return; }
        const fl = o.flight ?? 0.55, tau = t - a, to = o.to || [P0.x + P0.f * 260, P0.floor], dx = Math.sign(to[0] - P0.x) || P0.f, k = P0.s / 2.6;
        const spin = (o.spin ?? 2.5) * 360 * dx, rl = P0.rot + spin, rest = 90 + 180 * Math.round((rl - 90) / 180), lie = 1.6 * P0.s;
        let x, y, rot;
        if (tau < fl) { const u = tau / fl; x = lerp(P0.x, to[0], u); y = lerp(P0.y, to[1] - lie, u) - Math.sin(u * Math.PI) * (o.arc ?? 60) * k; rot = P0.rot + spin * (1 - (1 - u) * (1 - u)); }
        else { const v = clamp((tau - fl) / 0.45, 0, 1), ev = 1 - (1 - v) * (1 - v); x = to[0] + dx * (o.slide ?? 40) * ev; y = to[1] - lie - (v < 0.3 ? Math.sin((v / 0.3) * Math.PI) * 5 * k : 0); rot = rl + (rest - rl) * ev; }
        E.G.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${P0.s.toFixed(3)})`); E.G.setAttribute("opacity", 1);
      },
    };
    // a sword on its own: { x, y (the GUARD, px), rot? (0 = point down), s? (px per unit; default the plate scale at y), flip?, …sword
    // options, grab?: { actor, t } } — with `grab` and no x / y it stands exactly where that actor's sword fist holds it at grab.t
    // (e.g. pose sword_pull at the Stone) and is gone from grab.t on (give the actor the sword prop at the same t)
    const grabSpot = (A, S, T) => {
      const { st, J, hs } = actorAtT(A, S, T), i = J.sw ? J.sw.hand : 1, ang = J.sw ? J.sw.aim : SWH.swCarryAng(J, i), h = J.hand[i], gp = [h[0] + Math.cos(ang * D2R) * SWH.SWG, h[1] + Math.sin(ang * D2R) * SWH.SWG];
      return `translate(${st.x.toFixed(1)},${st.y.toFixed(1)}) scale(${(st.face * hs).toFixed(4)},${hs.toFixed(4)}) translate(${gp[0].toFixed(2)},${gp[1].toFixed(2)}) rotate(${(ang - 90).toFixed(2)})`;
    };
    OBJ.sword_free = {
      make: (g, o) => { const G = el("g", {}, g); H.PROPS.sword(G, o); return { G }; },
      draw: (E, o, t, on, S) => {
        const gb = o.grab, A = gb && S.actors[gb.actor];
        if (!on || (gb && t >= gb.t)) { E.G.setAttribute("opacity", 0); return; }
        let tr;
        if (o.x == null && A) tr = o._tr || (o._tr = grabSpot(A, S, gb.t));
        else { const s = o.s || scaleAt(S.plate, o.y); tr = `translate(${o.x},${o.y}) rotate(${o.rot || 0}) scale(${o.flip ? -s : s},${s})`; }
        E.G.setAttribute("transform", tr); E.G.setAttribute("opacity", 1);
      },
    };
    H2_E026SW = { pre, post, lefty, propFor, clashBack };
  }
  // ===== H2-E029 CQB kit ===== (stage side, assassin × zombie, 2026-11-06 — engine pass A, close quarters)
  // Steps: prop2 (what hand 0 holds), arm0 / arm1 (per-arm pose layers: that arm takes a named pose while the body does anything
  // else), lookBack (the head turned back), draw_knives / sheathe_knives / draw_pistol / holster_pistol, pump, dry_fire,
  // throw_over, drag (attacker side), fall_off / tumble (victim side). Strikes: `hand` (which hand strikes: the step-in, smear and
  // reach measure from that hand's blade), short-knife reach, `face` + `turn` per strike / combo hit (a twin_turn between targets on
  // both sides), a dry dust puff on every blade kill. Gunfire `turn: false`: only the gun arm aims (any angle, behind you too), the
  // head turns to the target, the arm kicks. Rig side + every field: rig.js "H2-E029 CQB kit"; guide: guide/close-quarters.md.
  let H2_E029CQB = null;
  {
    const CQ = H.CQB, LU = H.L.upper, LL = H.L.lower;
    const typeOf = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    // what an actor holds in hand 1 (key "prop") / hand 0 (key "prop2") at time T
    const heldAt = (A, T, key) => { let p = A[key] ?? null; for (const s of A.do || []) { if (s.t > T) break; if (s[key] !== undefined) p = s[key]; } return typeof p === "string" ? { type: p } : p; };
    const gunHand = (A, T) => { const p1 = heldAt(A, T, "prop"), p2 = heldAt(A, T, "prop2"); return p1 && isGun(p1.type) ? 1 : p2 && isGun(p2.type) ? 0 : 1; };
    const sortIn = (A, extra) => { if (extra.length) A.do = [...(A.do || []), ...extra].sort((a, b) => a.t - b.t); };
    const bodyItem = (A, type) => ((A.spec && A.spec.body) || []).find((b) => b.type === type) || null;
    const hsAt = (S, A, y) => (A.s || scaleAt(S.plate, y)) * (A.spec.height || 1);
    const addObj = (S, o) => { const g = el("g", {}, S.front); o._stage = S; S._cqbMade = (S._cqbMade || 0) + 1; S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}cq${S._cqbMade}`), sortable: false }); };
    const wrapDeg = (d) => { while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
    const nearestLie = (raw) => { let best = null; for (const b of [-90, 90]) { const k = Math.round((raw - b) / 360), v = b + 360 * k; if (best == null || Math.abs(v - raw) < Math.abs(best - raw)) best = v; } return best; };
    const rotU = (v, deg) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };

    // ---------------- actor state (actorState hooks)
    function cqbInitState(st, A) {
      if (A.prop2 != null) st.prop2 = A.prop2;
      if (A.lookBack != null) st.lookBack = A.lookBack;
      for (const i of [0, 1]) { const v = A["arm" + i]; if (v) { const o = typeof v === "string" ? { pose: v } : v; (st.cqbArm ||= [null, null])[i] = { pose: o.pose, aim: o.aim, blend: 0, t0: -9, from: null }; } }
    }
    function cqbStep(st, s) {
      if (s.prop2 !== undefined) st.prop2 = s.prop2;
      if (s.lookBack !== undefined) st.lookBack = s.lookBack;
      for (const i of [0, 1]) {
        const v = s["arm" + i];
        if (v === undefined) continue;
        const L = (st.cqbArm ||= [null, null]), cur = L[i];
        // a layer that has finished blending needs no history (keeps the blend chain short)
        const prev = !cur ? null : s.t >= cur.t0 + (cur.blend || 0) ? (cur.off ? null : { ...cur, from: null }) : cur;
        if (v === null || (typeof v === "object" && v.pose == null)) L[i] = prev ? { off: true, t0: s.t, blend: s.armBlend ?? (v && v.blend) ?? 0.15, last: prev } : null;
        else { const o = typeof v === "string" ? { pose: v } : v; L[i] = { pose: o.pose, aim: o.aim, blend: o.blend ?? s.armBlend ?? 0.15, t0: s.t, from: prev }; }
      }
      if (s.fall_off || s.tumble) st.cqMove = { kind: s.fall_off ? "fall" : "tumble", D: s.fall_off || s.tumble, t0: s.t, x0: st.x, y0: st.y, pose0: st.pose, arg0: st.poseArg, face0: st.face, nSl: (st.slides || []).length };
    }
    // fall_off / tumble: the body's path (end of actorState: after every step and push)
    function cqbMove(A, st, t, plate) {
      const M = st.cqMove, D = M.D || {}, tau = t - M.t0;
      if (tau < 0) return;
      const f = M.face0 || st.face || 1, hk = A.spec.height || 1, s0 = st.sNow, hs0 = s0 * hk, dead = D.dead !== false;
      let x0 = M.x0;
      for (const sl of (st.slides || []).slice(0, M.nSl)) { const u = clamp((M.t0 - sl.t0) / (sl.dur ?? 0.35), 0, 1); x0 += (sl.dir ?? f) * (sl.d ?? 10) * hs0 * (1 - (1 - u) * (1 - u)); }
      st.down = null; st.rise = null; st.moving = null; st.cyc = null; st.att = null; st.face = f;
      const setPose = (name, t0, bl, from, fromArg) => { st.prevPose = from; st.prevArg = fromArg; st.pose = name; st.poseArg = undefined; st.poseT = t0; st.blend = bl; };
      const to = D.to || null, s1 = to ? (D.s || (A.s || scaleAt(plate, to[1], to[0], st.ground) * (A.scale || 1)) * (st.mul || 1)) : s0, hs1 = s1 * hk;
      if (M.kind === "fall") {
        const dur = D.dur ?? 0.8, t1 = dur * 0.3, dir = D.dir ?? -1, pv = D.pivot || [dir > 0 ? 7 : -7, -54], spin = D.spin ?? (M13() ? 0 : 0.5); // M13: no half turn (it read as a flip) — over the rail, flat, onto its back (dir −1) / front (+1)
        const rEnd = nearestLie(dir * (100 + 360 * spin)), P0 = [x0 + f * pv[0] * hs0, M.y0 + pv[1] * hs0];
        st.tipPivot = pv;
        const tFlat = M.t0 + t1 + 0.6 * (dur - t1);
        if (t < tFlat) setPose(D.pose || "fall_back", M.t0, 0.3, M.pose0, M.arg0); else setPose("cqb_flat", tFlat, 0.4 * (dur - t1), D.pose || "fall_back");
        if (tau < t1) { const u = tau / t1; st.tipNow = dir * 100 * u * u; st.x = x0; st.y = M.y0; st.sNow = s0; return; }
        if (dead) st.exprDown = { eyes: "closed", mouth: "none", noBlink: true };
        const u = clamp((tau - t1) / Math.max(0.05, dur - t1), 0, 1), rot = lerp(dir * 100, rEnd, u), sNow = lerp(s0, s1, u), hs = sNow * hk;
        let P1;
        if (to) { const hr = rotU([-pv[0], -46 - pv[1]], rEnd); P1 = [to[0] - f * hr[0] * hs1, to[1] + 2 * hs1 - hr[1] * hs1]; }
        else P1 = [P0[0] + f * dir * (D.drift ?? 18) * hs0, P0[1] + (D.drop ?? 1400)];
        const P = [lerp(P0[0], P1[0], u), P0[1] + (P1[1] - P0[1]) * u * u];
        st.tipNow = rot; st.sNow = sNow; st.x = P[0] - f * pv[0] * hs; st.y = P[1] - pv[1] * hs;
        if (u >= 1) {
          if (!to) { if (D.hide !== false) st.hidden = true; return; }
          const back = ((rEnd % 360) + 360) % 360 === 270;
          st.tipNow = 0; st.sNow = s1; st.x = to[0] + f * (back ? 46 : -46) * hs1; st.y = to[1];
          st.down = { style: back ? "back" : "fwd", dur: 0, t0: M.t0 + dur, alive: !dead, slope: D.slope, ...(D.rest !== undefined ? { rest: D.rest } : {}) }; // 2F hook: `rest` → on the treads
        }
        return;
      }
      // tumble: rolling backward down a slope (about the hip), tucked, then straight, lying on the back at `to` (the hip)
      if (!to) return;
      const dur = D.dur ?? 0.9, spin = D.spin ?? 1, u = clamp(tau / dur, 0, 1), e = 1 - (1 - u) * (1 - u);
      const rEnd = nearestLie(-(90 + 360 * spin)), rot = rEnd * (1 - Math.pow(1 - u, 1.6)), sNow = lerp(s0, s1, e), hs = sNow * hk;
      const hops = Math.max(1, Math.round(spin * 2)), hop = Math.abs(Math.sin(u * Math.PI * hops)) * 6 * hs * (1 - u);
      const P0 = [x0, M.y0 - 46 * hs0], P1 = [to[0], to[1] + 2 * hs1], P = [lerp(P0[0], P1[0], e), lerp(P0[1], P1[1], e) - hop];
      const tFlat = M.t0 + 0.62 * dur;
      if (t < tFlat) setPose("cqb_ball", M.t0, 0.12, M.pose0, M.arg0); else setPose("cqb_flat", tFlat, 0.3 * dur, "cqb_ball");
      st.tipPivot = [0, -46]; st.tipNow = rot; st.sNow = sNow; st.x = P[0]; st.y = P[1] + 46 * hs;
      if (dead && u > 0.3) st.exprDown = { eyes: "closed", mouth: "none", noBlink: true };
      if (u >= 1) { st.tipNow = 0; st.sNow = s1; st.x = to[0] + f * 46 * hs1; st.y = to[1]; st.down = { style: "back", dur: 0, t0: M.t0 + dur, alive: !dead, slope: D.slope, ...(D.rest !== undefined ? { rest: D.rest } : {}) }; } // 2F hook: `rest` → on the treads
    }
    // what the rig's draw() needs that the shared draw call does not pass: hand 0's prop and the head turned back
    function cqbDrawState(A, cur) { A.F.cqbSt = cur.prop2 != null || cur.lookBack != null || A.F.prop2 ? { prop2: cur.prop2 ?? null, lookBack: cur.lookBack } : null; }

    // ---------------- arm layers (end of actorJoints): arm i takes the angles of a named pose (figure frame, turned with a lying
    // / tipping body), blended in / out over `blend`; + the gun arm's kick
    const LJ = new Map();
    const layerJ = (name, aim) => { const k = (typeof name === "string" ? name : JSON.stringify(name)) + "|" + aim; let J = LJ.get(k); if (!J) { J = joints(poseOf(name, aim)); LJ.set(k, J); } return J; };
    const angs = (sh, e, h) => [Math.atan2(e[1] - sh[1], e[0] - sh[0]), Math.atan2(h[1] - e[1], h[0] - e[0])];
    const lerpAng = (a, b, u) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * u; };
    const mixArm = (a, b, u) => ({ u: lerpAng(a.u, b.u, u), f: lerpAng(a.f, b.f, u), bl: a.bl == null ? b.bl : b.bl == null ? a.bl : a.bl + wrapDeg(b.bl - a.bl) * u, bw: lerp(a.bw, b.bw, u), aim: u < 0.5 ? a.aim : b.aim, base: false });
    function cqbLayer(A, st, t, J, pose) {
      const Ls = st.cqbArm, K = A._cqbKick;
      if (!Ls && !K) return J;
      const rot = ((pose && pose.rot) || 0) * D2R;
      let out = null;
      for (const i of [0, 1]) {
        const E = Ls && Ls[i], kk = K && K[i] && K[i].length ? K[i] : null;
        if (!E && !kk) continue;
        const [bu, bf] = angs(J.sh, J.elbow[i], J.hand[i]);
        const base = { u: bu, f: bf, bl: J.cqb && J.cqb.blade ? J.cqb.blade[i] : null, bw: J.cqb && J.cqb.bw ? J.cqb.bw[i] : 0, aim: J.aim, base: true };
        const arm = (X) => {
          if (!X) return base;
          const w = X.blend > 0 ? smooth(clamp((t - X.t0) / X.blend, 0, 1)) : 1;
          if (X.off) return w >= 1 ? base : mixArm(arm(X.last), base, w);
          const JL = layerJ(X.pose, X.aim), [lu, lf] = angs(JL.sh, JL.elbow[i], JL.hand[i]);
          const Lr = { u: lu + rot, f: lf + rot, bl: JL.cqb && JL.cqb.blade ? JL.cqb.blade[i] : null, bw: JL.cqb && JL.cqb.bw ? JL.cqb.bw[i] : 0, aim: JL.aim, base: false };
          return w >= 1 ? Lr : mixArm(X.from ? arm(X.from) : base, Lr, w);
        };
        let R = E ? arm(E) : base;
        // the kick (gunfire turn: false, dry_fire): the forearm flicks the muzzle up and settles in ≈ 0.16 s
        if (kk) for (const k of kk) { const tau = t - k.t; if (tau < 0 || tau > 0.18) continue; const a = tau < 0.03 ? tau / 0.03 : Math.exp(-(tau - 0.03) * 22); R = { ...R, f: R.f + (Math.cos(R.f) >= 0 ? -1 : 1) * (k.amp ?? 14) * a * D2R, base: false }; }
        if (R.base) continue;
        out ||= { ...J, elbow: J.elbow.slice(), hand: J.hand.slice(), cqb: { ...(J.cqb || {}), blade: J.cqb && J.cqb.blade ? J.cqb.blade.slice() : [null, null], bw: J.cqb && J.cqb.bw ? J.cqb.bw.slice() : [0, 0] } };
        const e = [J.sh[0] + Math.cos(R.u) * LU, J.sh[1] + Math.sin(R.u) * LU];
        out.elbow[i] = e; out.hand[i] = [e[0] + Math.cos(R.f) * LL, e[1] + Math.sin(R.f) * LL];
        out.cqb.blade[i] = R.bl; out.cqb.bw[i] = R.bw;
        if (i === 1) out.aim = R.aim; // a one-hand layer has no aim: a gun in hand 1 follows that forearm
      }
      // archery 2026-11-23 (shooting on the move): a bow pose on the arm layer carries its bow state (draw, the nocked arrow, the aim) —
      // the nearer layer pose of arm 1 wins (its `from` until it is half blended in)
      if (out && Ls && Ls[1] && !Ls[1].off && Ls[1].pose) {
        const X = Ls[1], w = X.blend > 0 ? clamp((t - X.t0) / X.blend, 0, 1) : 1, Y = w >= 0.5 || !X.from || X.from.off ? X : X.from;
        const JL = Y && Y.pose ? layerJ(Y.pose, Y.aim) : null;
        if (JL && JL.bow) out.bow = JL.bow;
      }
      return out || J;
    }

    // ---------------- mount: steps → plain steps (before addStrikes), puffs (after)
    const W = (k, tempo) => strikeW(k, tempo);
    // the turn before a blow at the other side (face −1 / 1 on the strike or combo hit): twin_turn for `turn` s (0.15), the facing flips
    // in the middle of it; returns when the turn starts
    const turnBefore = (A, K, T, weight, extra) => { const w = W(weight, K.tempo), tw = K.turn ?? 0.15, t1 = T - w.swing - (K.wind ? w.wind : 0); extra.push({ t: t1 - tw, pose: "twin_turn", blend: Math.min(0.1, tw * 0.6) }, { t: t1 - tw * 0.45, face: K.face }); return t1 - tw; };
    // a blow with a CQB pose: the striking hand (pose default), the short knife's reach, the blade's smear, a turn before it
    function cqbFixStrike(A, K, T, weight, cSmear, extra) {
      let P = null;
      try { P = K.pose ? poseOf(K.pose) : null; } catch (e) { P = null; }
      const k = { ...K };
      if (P && P.cqb) {
        if (k.hand == null && P.cqb.hand != null) k.hand = P.cqb.hand;
        const hand = k.hand ?? 1, held = heldAt(A, T, hand === 0 ? "prop2" : "prop");
        let rt = P.reachTip;
        if (rt != null && held && held.type === "combat_knife" && held.short && typeof k.pose === "string" && POSE[k.pose + "__short"]) { k.pose += "__short"; rt = CQ.knifeLen(held); }
        if (rt != null && k.smear === undefined && cSmear === undefined) k.smear = { tip: rt, hand, len: 0.1 };
      }
      // a turned blow recovers into the pose held before the turn (not into twin_turn)
      if (k.face != null) { const t0 = turnBefore(A, k, T, weight, extra); if (k.recover === undefined) k.recover = poseBefore(A, t0 - 0.001); }
      return k;
    }
    // a combo whose hits name their own target (or turn) is a run of single blows: written out here as strikes, so each target can
    // drop on its own hit (addStrikes lets only a combo's last hit fell); a target hit again later in the run is not felled early
    function cqbFixCombo(A, C, T0, extra) {
      let T = T0;
      const list = (C.hits || []).map((h) => (typeof h === "string" ? { pose: h } : h)), split = list.some((H) => H.target != null || H.face != null), out = [];
      const w0 = W(list[0] && list[0].weight || (list.length === 1 ? C.weight || "heavy" : C.each || "light"), (list[0] && list[0].tempo) || C.tempo), before = poseBefore(A, T0 - w0.swing - (list[0] && list[0].wind ? w0.wind : 0) - (list[0] && list[0].face != null ? list[0].turn ?? 0.15 : 0) - 0.001);
      const hits = list.map((H0, i) => {
        if (i) T += H0.gap ?? C.gap ?? 0.3;
        const last = i === list.length - 1, weight = H0.weight || (last ? C.weight || "heavy" : C.each || "light");
        const K = cqbFixStrike(A, { ...(C.tempo ? { tempo: C.tempo } : {}), ...H0, hand: H0.hand ?? C.hand }, T, weight, C.smear, extra);
        if (split) {
          const tg = H0.target ?? C.target, again = list.slice(i + 1).some((q) => (q.target ?? C.target) === tg), { gap, ...rest } = K;
          // a run of blows: its white flashes follow the CQB flash rule (cqbPost: one per ≈ 1.2 s, lighter)
          out.push({ t: +T.toFixed(4), strike: { target: tg, pt: C.pt, smear: C.smear, ...rest, weight, _cqRun: true, down: rest.down !== undefined ? rest.down : again ? false : C.down, recover: last ? C.recover ?? rest.recover ?? before : false } });
        }
        return K;
      });
      if (split) { extra.push(...out); return null; }
      return { ...C, hits };
    }
    // a lying body being dragged (its x = the feet end, like lie_back): by the ankles = the legs come up into the hands (≈ 37 units up);
    // by the collar = the torso comes up off the floor, the shoulders ≈ 17 units up. pt = the grip point in the body's frame.
    const DRAGP = {
      ankle: { lean: 0, rot: -90, pivot: [0, 0], lift: -2, legs: [{ a: 56, k: 0 }, { a: 50, k: 6 }], arms: [{ a: 162, e: 6 }, { a: 150, e: 10 }] },
      collar: { hipX: -46, lean: -56, bob: 44, ht: 12, legs: [{ a: 88, k: 2 }, { a: 84, k: 4 }], arms: [{ a: 40, e: 30 }, { a: 28, e: 40 }] },
    };
    const DRAG_AT = { ankle: { at: "ankle", pt: bodyPt(joints(DRAGP.ankle), "ankle") }, collar: { at: "shoulders", pt: bodyPt(joints(DRAGP.collar), "shoulders") } };
    for (const [m, p] of Object.entries(DRAGP)) { DOWN["cqb_" + m] = [["lie_back", 0], [p, 0.3]]; DOWN["cqb_" + m + "_off"] = [[p, 0], ["lie_back", 0.35]]; }
    function cqbPre(S) {
      for (const A of S.list) {
        if (!A.do || !A.do.length) continue;
        const extra = [];
        A.do = A.do.map((s) => {
          const t = s.t;
          if (s.draw_knives) { // both hands behind to the sheath handles → the knives appear there → into the guard (≈ 0.45 s)
            const D = s.draw_knives === true ? {} : s.draw_knives, k = (D.dur ?? 0.45) / 0.45, hd = D.hand ?? "both", sh = bodyItem(A, "knife_sheaths") || {};
            const kn = { type: "combat_knife", color: sh.color || CQ.K.color, ...(sh.short ? { short: true } : {}), ...(sh.reverse ? { reverse: true } : {}), ...(D.prop || {}) };
            if (hd === "both") extra.push({ t, pose: "knife_draw_both", blend: 0.16 * k }, { t: t + 0.2 * k, prop: kn, prop2: kn }, { t: t + 0.24 * k, pose: D.to || "twin_guard", blend: 0.2 * k });
            else extra.push({ t, ["arm" + hd]: { pose: "knife_draw_both", blend: 0.16 * k } }, { t: t + 0.2 * k, [hd ? "prop" : "prop2"]: kn }, { t: t + 0.24 * k, ["arm" + hd]: D.to ? { pose: D.to, blend: 0.2 * k } : null, armBlend: 0.2 * k });
          }
          if (s.sheathe_knives) { // the reverse: hands back to the sheaths, the knives go in (≈ 0.5 s)
            const D = s.sheathe_knives === true ? {} : s.sheathe_knives, k = (D.dur ?? 0.5) / 0.5, hd = D.hand ?? "both";
            if (hd === "both") extra.push({ t, pose: "knife_draw_both", blend: 0.22 * k }, { t: t + 0.28 * k, prop: null, prop2: null }, { t: t + 0.32 * k, pose: D.to || "stand", blend: 0.25 * k });
            else extra.push({ t, ["arm" + hd]: { pose: "knife_draw_both", blend: 0.22 * k } }, { t: t + 0.28 * k, [hd ? "prop" : "prop2"]: null }, { t: t + 0.32 * k, ["arm" + hd]: null, armBlend: 0.22 * k });
          }
          if (s.draw_pistol) { // the hand to the holster grip → the pistol in it → the arm up into `to` (an arm layer: the other arm and the body carry on)
            const D = s.draw_pistol === true ? {} : s.draw_pistol, k = (D.dur ?? 0.35) / 0.35, i = D.hand ?? 1, a = "arm" + i;
            extra.push({ t, [a]: { pose: D.reach || "holster_reach", blend: 0.13 * k } }, { t: t + 0.15 * k, [i ? "prop" : "prop2"]: { type: "pistol", halo: true, ...(D.prop || {}) } }, { t: t + 0.17 * k, [a]: { pose: D.to || "pistol_aim", aim: D.aim, blend: 0.18 * k } });
          }
          if (s.holster_pistol) {
            const D = s.holster_pistol === true ? {} : s.holster_pistol, k = (D.dur ?? 0.4) / 0.4, i = D.hand ?? 1, a = "arm" + i;
            extra.push({ t, [a]: { pose: D.reach || "holster_reach", blend: 0.18 * k } }, { t: t + 0.22 * k, [i ? "prop" : "prop2"]: null }, { t: t + 0.26 * k, [a]: null, armBlend: 0.15 * k });
          }
          if (s.pump) { // rack the shotgun: the support hand slides the fore-end back and forward (cycle shotgun_pump), a small jolt
            const D = s.pump === true ? {} : s.pump, dur = D.dur ?? 0.35, base = poseBefore(A, t + 0.001);
            extra.push({ t, cycle: { name: "shotgun_pump", rate: 1 / dur, base } }, { t: t + dur, pose: base, blend: 0.04 }, { t: t + 0.5 * dur, jolt: { lean: -2, ht: -1, dur: 0.18 } });
          }
          if (s.dry_fire) { // the click: no flash, the gun hand jerks
            const D = s.dry_fire === true ? {} : s.dry_fire, i = D.hand ?? gunHand(A, t);
            (A._cqbKick ||= [[], []])[i].push({ t, amp: D.amp ?? 9 });
            extra.push({ t, jolt: { lean: -1, ht: -1.5, dur: 0.14 } });
          }
          if (s.throw_over) { // grip the shoulders → heave → the target goes over the rail (its fall_off is written here)
            const D = s.throw_over, B = S.actors[D.target], dur = D.dur ?? 0.6;
            if (B) {
              extra.push({ t, grip: { actor: D.target, at: "shoulders", hand: "both" }, pose: "grapple", blend: 0.15 }, { t: t + 0.45 * dur, pose: "heave", blend: 0.16 * dur / 0.6 }, { t: t + 0.6 * dur, grip: null }, { t: t + dur + 0.1, pose: D.recover || poseBefore(A, t), blend: 0.35 });
              const [ax] = posBefore(A, t), [bx, by] = posBefore(B, t), fb = faceBefore(B, t), away = Math.sign(bx - ax) || fb, hb = hsAt(S, B, by);
              const ry = Array.isArray(D.rail) ? D.rail[1] : D.rail, rx = Array.isArray(D.rail) ? D.rail[0] : bx + away * 8 * hb;
              const dir = fb === away ? 1 : -1, pv = [+(((rx - bx) * fb) / hb).toFixed(2), +((((ry ?? by - 54 * hb) - by) / hb)).toFixed(2)];
              (B.do ||= []).push({ t: t + 0.45 * dur, fall_off: { pivot: pv, dir, ...(D.fall || {}), to: D.to !== undefined ? D.to : (D.fall && D.fall.to) || null } });
              B.do.sort((a, b) => a.t - b.t);
            }
          }
          if (s.drag) { // step to the grip, the body's legs (ankle) / shoulders (collar) come up into the hands, walk backward in drag_back
            // (the body slides along: attach), let go: the body settles flat again
            const D = s.drag, B = S.actors[D.target];
            if (B && D.to) {
              const [ax0, ay] = posBefore(A, t), [bx, by] = posBefore(B, t), hs = hsAt(S, A, ay), hb = hsAt(S, B, by), fb = faceBefore(B, t), mode = DRAG_AT[D.at || "ankle"] ? D.at || "ankle" : null;
              const at = mode ? DRAG_AT[mode].at : D.at, gp = mode ? DRAG_AT[mode].pt : null;
              // where the hands meet the body (stage x) and where the dragger stands for it: 16 units beyond the grip, on the far side from
              // the body's hip (past the feet for an ankle drag, past the head for a collar drag) — give `to` on that side
              const gx = gp ? bx + fb * gp[0] * hb : ax0, side = gp ? Math.sign(gx - (bx - fb * 46 * hb)) || 1 : Math.sign(ax0 - bx) || 1, ax = gp ? Math.round(gx + side * (mode === "collar" ? 22 : 16) * hs) : ax0, fA = -side;
              const dist = Math.hypot(D.to[0] - ax, D.to[1] - ay), dur = D.dur ?? Math.max(0.6, dist / (22 * hs)), t1 = t + 0.45, shut = !D.alive;
              if (gp && Math.abs(ax - ax0) > 2) extra.push({ t, go: { to: [ax, ay], dur: 0.3, face: fA } });
              extra.push({ t: t + 0.3, face: fA, grip: { actor: D.target, at, hand: D.hand ?? "both" }, pose: "drag_back", blend: 0.2 }, { t: t1, go: { to: D.to, dur, gait: "walk", cycle: "cqb_drag", face: fA } }, { t: t1 + dur, grip: null }, { t: t1 + dur + 0.05, pose: D.end || "stand", blend: 0.35 });
              const pull = mode ? [{ t: t + 0.3, down: { style: "cqb_" + mode, dur: 0.9, shut, alive: !!D.alive } }, { t: t1 + dur + 0.02, down: { style: "cqb_" + mode + "_off", dur: 0.9, shut, alive: !!D.alive } }] : [];
              (B.do ||= []).push(...pull, { t: t1, attach: { to: A.key, dx: bx - ax, dy: by - ay, blend: 0.05 } }, { t: t1, struggle: { dur, amp: 0.8 * hs, rate: 2.4 } }, { t: t1 + dur, attach: null });
              B.do.sort((a, b) => a.t - b.t);
            }
          }
          if (s.strike) { const K = s.strike; return { ...s, strike: cqbFixStrike(A, K, t, K.weight || "heavy", undefined, extra) }; }
          if (s.combo) { const C = cqbFixCombo(A, s.combo, t, extra); if (!C) { const { combo, ...r } = s; return r; } return { ...s, combo: C }; }
          return s;
        });
        sortIn(A, extra);
      }
      // victims: a tumble knocks the ones it rolls into; a fall that lands raises a little dust
      for (const A of S.list) for (const s of A.do || []) {
        const D = s.tumble || s.fall_off;
        if (!D) continue;
        const t0 = s.t, dur = D.dur ?? (s.tumble ? 0.9 : 0.8);
        if (s.tumble && Array.isArray(D.knock) && D.to) {
          const [x0] = posBefore(A, t0), span = D.to[0] - x0, dirX = Math.sign(span) || -faceBefore(A, t0);
          for (const kq of D.knock) {
            const key = typeof kq === "string" ? kq : kq.actor, C = S.actors[key];
            if (!C || Math.abs(span) < 1) continue;
            const [cx, cy] = posBefore(C, t0), fr = (cx - dirX * 10 * hsAt(S, C, cy) - x0) / span;
            if (!(fr > 0)) continue;
            const u = 1 - Math.sqrt(1 - Math.min(1, fr)), T = t0 + u * dur;
            (C.do ||= []).push({ t: +T.toFixed(3), hit: { weight: "light", down: false, push: 10, dir: dirX, ...(typeof kq === "object" && kq.hit ? kq.hit : {}) } });
            C.do.sort((a, b) => a.t - b.t);
          }
        }
        if (D.to && D.puff !== false && (s.fall_off || D.puff)) addObj(S, { type: "bullet_hit", x: D.to[0], y: D.to[1], at: [t0 + dur], kind: "ground", size: 1.2 });
      }
    }
    // a dry dust puff on every blade kill (the W01 kill: no blood); the club keeps the melee burst only
    // + the white flash of a blow (fix 2026-11-06, quick kills washed the frame white again and again): strike / combo-hit `flash:
    // false | <alpha>` on any blow; a CQB blow (a pose with `cqb`, or a run of blows) flashes lighter (kill 0.2, heavy 0.14) and not at
    // all when another flash fired on the shot less than 1.2 s before — one clean flash on the first kill of a run
    const FLASH_GAP = 1.2, FLASH_CQ = { kill: 0.2, heavy: 0.14 };
    function cqbPost(S) {
      const owned = [];
      for (const A of S.list) for (const s of A.do || []) {
        const K = s.strike;
        if (!K || K.clash) continue;
        let P = null; try { P = K.pose ? poseOf(K.pose) : null; } catch (e) { P = null; }
        const cq = !!((P && P.cqb) || K._cqRun);
        if (cq || K.flash !== undefined) owned.push({ T: s.t, K, cq });
        if (!K.target || K.weight !== "kill" || (K.hit || {}).impact === false || (K.hit || {}).kind === "bullet") continue;
        if (!P || !P.cqb || P.reachTip == null || P.cqb.club != null) continue;
        addObj(S, { type: "bullet_hit", actor: K.target, pt: K.pt || "head", at: [s.t], kind: "body", size: 0.8 });
      }
      const fx = S.shot.stage.fx, list = fx && fx.flash;
      if (!owned.length || !list || !list.length) return;
      const keep = [];
      let last = -Infinity;
      for (const e of [...list].sort((a, b) => a[0] - b[0])) {
        const i = owned.findIndex((o) => Math.abs(o.T - e[0]) < 1e-6 && e[2] === "#fff" && e[1] === 0.09);
        if (i < 0) { keep.push(e); last = e[0]; continue; }
        const { K, cq } = owned.splice(i, 1)[0];
        let a = K.flash === false ? 0 : typeof K.flash === "number" ? K.flash : cq ? FLASH_CQ[K.weight || "heavy"] ?? e[3] : e[3];
        if (cq && K.flash === undefined && e[0] - last < FLASH_GAP) a = 0;
        if (a > 0) { keep.push([e[0], e[1], e[2], a]); last = e[0]; }
      }
      fx.flash = keep;
    }

    // ---------------- gunfire turn: false — only the gun arm aims (aimGunfire hands such an object over)
    function cqbAimArm(S, o) {
      const A = S.actors[o.actor];
      if (!A) return;
      const ts = shotTimes(o), tg = (o._tg = gunTargets(o)), lead = o.lead ?? 0.2, extra = [], kicks = (A._cqbKick ||= [[], []]), aimPose = o.pose || "pistol_aim", dead = new Set();
      o.recoil = false; // the arm kicks below, not the whole body
      let last = null, back = false, lastHand = 1;
      ts.forEach((T, i) => {
        const hi = o.hand ?? gunHand(A, T); lastHand = hi;
        kicks[hi].push({ t: T, amp: o.kick ?? 14 });
        extra.push({ t: T, jolt: { lean: -1.2, ht: -1, dur: 0.12 } });
        const g = tg[i];
        if (g == null) return;
        const B = typeof g === "string" ? S.actors[g] : null;
        const E30 = e30G(o), [ax, ay] = posBefore(A, T), R13 = rideSpot13(A, T), hs = R13 ? R13.s * (A.spec.height || 1) : E30 ? aimHs(S, A, T, ax, ay) : hsAt(S, A, ay), f = faceBefore(A, T); // H2-E030 G: the scale on its own ground; M13: a rider's = its vehicle's
        let tx, ty;
        if (B) { const [bx, by] = posBefore(B, T), hb = E30 ? aimHs(S, B, T, bx, by) : hsAt(S, B, by), fb = faceBefore(B, T), kn = knockAt(S, B, T), q = bodyPt(kn && kn.J ? kn.J : E30 ? aimJ(S, B, T, bx, by, fb, hb, joints(poseOf(poseBefore(B, T)))) : joints(poseOf(poseBefore(B, T))), o.pt || "head"); tx = bx + fb * q[0] * hb + (kn ? kn.dx : 0); ty = by + q[1] * hb; { const wh = woHead(B, T); if (wh) [tx, ty] = wh; }
          ty += emergeOff(B, T, 100 * (B.spec.height || 1) * hb); } // ground-fight kit: still coming up
        else if (Array.isArray(g)) [tx, ty] = g;
        else return;
        // the bore angle about the hand of the one-hand aim arm on the body's shoulder (a few rounds of: hand → angle → hand)
        const sh = (E30 ? aimJ(S, A, T, ax, ay, f, hs, joints(poseOf(poseBefore(A, T)))) : joints(poseOf(poseBefore(A, T)))).sh; // H2-E030 G: on its treads
        let ang = 0, hx = ax, hy = ay;
        const ap = hi === 0 && H2_E033F.aim0(o) ? H2_E033F.pose0(aimPose) : aimPose; // 2F hook (`aim_fix` / motion 11): a hand-0 gun aims the LEFT forearm (`pistol_aim_l`)
        for (let k = 0; k < 4; k++) {
          const JL = layerJ(ap, +ang.toFixed(2)), h = [sh[0] + JL.hand[hi][0] - JL.sh[0], sh[1] + JL.hand[hi][1] - JL.sh[1]];
          hx = ax + f * h[0] * hs; hy = ay + h[1] * hs;
          const dx = (tx - hx) * f, dy = ty - hy, d = Math.hypot(dx, dy) / hs;
          ang = Math.atan2(dy, dx) / D2R + (d > 5 ? Math.asin(Math.min(1, 3.8 / d)) / D2R : 0); // the bore runs 3.8 units over the hand
        }
        ang = +ang.toFixed(1);
        const key = (B ? g : g.join(",")) + "|" + hi;
        if (o.aim !== false && (!last || key !== last.key || Math.abs(ang - last.ang) > 2.5)) {
          const t0 = Math.max(0, T - lead), bk = Math.abs(ang) > 100;
          extra.push({ t: t0, ["arm" + hi]: { pose: ap, aim: ang, blend: Math.min(lead, 0.16) } });
          if (bk !== back) { extra.push({ t: t0, lookBack: bk }); back = bk; }
          last = { key, ang };
        }
        if (B && o.hit !== false && !dead.has(g) && !B._shotDead) {
          const fly = Math.max(0.02, (Math.hypot(tx - hx, ty - hy) - 30) / 5200), kill = o.kill !== false;
          if (kill) { dead.add(g); B._shotDead = true; }
          (B.do ||= []).push({ t: T + fly, hit: { kind: "bullet", weight: kill ? "kill" : "light", pt: o.pt || "head", down: kill ? gunFall(S, A, T, B, T + fly) : false, dir: Math.sign(tx - hx) || f, by: A.key, stop: kill, fx: false, ...lyingHit(B, T, kill), ...(o.hit || {}) } });
          B.do.sort((a, b) => a.t - b.t);
        }
      });
      // the arm comes back (and the head forward) `hold` s after the last round; hold: false keeps the aim
      if (o.hold !== false && last) { const tr = ts[ts.length - 1] + (o.hold ?? 0.6);
        // motion 7: not when this actor's next one-hand round (another gunfire) comes up within the hold — the arm stays up
        // (it used to drop right as the next aim rose: every other round fired from a lowered arm)
        const nextUp = M7() && S.objs.some((ob) => ob.o !== o && ob.o.type === "gunfire" && ob.o.actor === o.actor && ob.o.turn === false && shotTimes(ob.o).some((t2) => t2 > ts[ts.length - 1] && t2 - (ob.o.lead ?? 0.2) <= tr + 0.3));
        if (!nextUp) { extra.push({ t: tr, ["arm" + lastHand]: null, armBlend: 0.3 }); if (back) extra.push({ t: tr, lookBack: false }); } }
      sortIn(A, extra);
    }
    // muzzleNow / fireKind: the gun in hand 0 (prop2) when hand 1 holds no gun, or gunfire `hand: 0`
    function cqbGunProp(A, o) {
      const p2 = A.cur && A.cur.prop2;
      if (p2 == null || !isGun(typeOf(p2))) return null;
      const t1 = typeOf(A.cur.prop);
      return o.hand === 0 || !(t1 && isGun(t1)) ? { ...(typeof p2 === "string" ? { type: p2 } : p2), hand: 0 } : null;
    }
    function cqbKind2(o) {
      const A = o._stage && o._stage.actors[o.actor];
      if (!A) return null;
      const first = (key) => typeOf(A[key] || (A.do || []).map((s) => s[key]).find((p) => p));
      const t2 = first("prop2");
      if (!t2 || !GUN[t2]) return null;
      const t1 = first("prop");
      return o.hand === 0 || !(t1 && GUN[t1]) ? GUN[t2].kind : null;
    }
    H2_E029CQB = { initState: cqbInitState, step: cqbStep, move: cqbMove, drawState: cqbDrawState, layer: cqbLayer, pre: cqbPre, post: cqbPost, aimArm: cqbAimArm, gunProp: cqbGunProp, kind2: cqbKind2, heldAt };
  }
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
  // ==== H2-E027 SET PIECES BEGIN
  // ── H2-E027 set pieces ── (F1 driver: Elmport Motor Hall, the Corkscrew shutter, the Roof Ring, Ridge Park; 2026-11-03)
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E027 set pieces)". All additive; nothing earlier changes. Objects:
  //   start_lights (F1 gantry: five columns light one by one, all out), tyre_wall (stacked tyres + impact scatter), tyre_rack,
  //   rain_tarp (a tarp on tyre racks filling with rain), drain_cover, shutter (code roller shutter + small glass panel with the
  //   dead behind it + hammering), thuds (fists on a door: dents + bang marks), chain_winch (wall gearbox + hand chain), floodlights,
  //   blink_lights / car_alarm, launch_film (the giant screen's code film + its words), mirror_flash, window_flash, laser_measure,
  //   bell_ring, sound_unit, wet_sheen, skylight. Crowd behaviors (via the H2_E025.mount member hook): pour_edge (a long line of
  //   runners straight off an edge), slump (sitting slumped against a wall), sit_down (they sit down one by one), sit_up (lying /
  //   slumped dead sit up all at once); `rise` after any of them stands up from sitting.
  {
    let N27 = 0; const id27 = (p) => `e27${p}${++N27}`;
    const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
    const MU = 57; // rig units per metre
    const pth = (par, d, fill, w, extra) => el("path", { d: d || "M0,0", fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 3, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par);
    const tlist = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
    const sOf = (o, S, y) => o.s || scaleAt(S.plate, y ?? o.y) * (o.scale || 1);
    const kv = (v, t, d0) => (v == null ? d0 : v === true ? 1 : v === false ? 0 : typeof v === "number" ? v : keyAt(v, t, d0));
    function adopt(E, o, S) { if (E._ad || !S) return; E._ad = true; if (o.layer === "back") return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
    function toFront(g, o) { const S = o._stage; if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g); }
    const ptOf = (S, v, t) => {
      if (Array.isArray(v)) return v;
      if (v && v.actor && S.actors[v.actor]) { const A = S.actors[v.actor]; const p = v.from === "head" ? A.headPx : (A.handPx || [])[v.hand ?? 1] || A.headPx; if (p) return [p[0] + (v.dx || 0), p[1] + (v.dy || 0)]; }
      if (v && v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t);
      return null;
    };
    const radG = (par, color, a0) => { const id = id27("g"), gr = el("radialGradient", { id }, el("defs", {}, par)); el("stop", { offset: 0, "stop-color": color, "stop-opacity": a0 ?? 1 }, gr); el("stop", { offset: 0.45, "stop-color": color, "stop-opacity": (a0 ?? 1) * 0.35 }, gr); el("stop", { offset: 1, "stop-color": color, "stop-opacity": 0 }, gr); return `url(#${id})`; };
    const star = (cx, cy, r0, r1, n, rot) => { let d = ""; for (let i = 0; i < n; i++) { const a = rot + (i / n) * 6.283, r = i % 2 ? r1 * 0.45 : r1; d += `M${f1(cx + Math.cos(a) * r0)},${f1(cy + Math.sin(a) * r0)} L${f1(cx + Math.cos(a) * r)},${f1(cy + Math.sin(a) * r)} `; } return d; };
    const ell = (cx, cy, rx, ry) => `M${f1(cx - rx)},${f1(cy)} a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0 Z `;
    // a flash train: n flashes of `on` s every `on + off` s from `at` (or at the given `times`) → brightness 0..1 + the flash index
    function flashK(t, o, d) {
      d = d || {}; const on = o.on ?? d.on ?? 0.3, off = o.off ?? d.off ?? 0.3, ts = o.times || Array.from({ length: o.n ?? d.n ?? 5 }, (_, i) => (o.at ?? 0) + (o.delay || 0) + i * (on + off));
      for (let i = 0; i < ts.length; i++) { const w = t - ts[i]; if (w >= 0 && w < on) return [Math.min(1, w / 0.04, (on - w) / 0.07), i]; }
      return [0, -1];
    }
    // blow times: explicit list + ranges at `rate` per second (seeded jitter)
    const beats = (times, ranges, rate, seed) => { const r = rng(hash("e27b" + seed)), out = tlist(times).slice(); for (const [a, b] of ranges || []) { let t = a + r() * 0.08; while (t < b) { out.push(t); t += (0.55 + 0.9 * r()) / (rate || 5); } } return out.sort((a, b) => a - b); };
    const bilin = (Q, u, v) => { const [tl, tr, br, bl] = Q, a = [lerp(tl[0], tr[0], u), lerp(tl[1], tr[1], u)], b = [lerp(bl[0], br[0], u), lerp(bl[1], br[1], u)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };

    // ---------------------------------------------------------------- start_lights: the F1 start light gantry
    // { type: "start_lights", x, y (the middle of the light bar's top edge), w? (px, the bar's width, 560; 60 = far and small),
    //   times?: [t1…t5] (column k lights at times[k]) | at? + step? (1.0: the five come on one a second), lit?: n (static: n columns
    //   lit), out?: t (ALL go out together), gantry?: true | { x0, x1, ground } (a steel truss over the track on two legs down to
    //   `ground`; default x ± 0.9 w and y + 1.5 w) | false (the plate paints the gantry: only the bar + pods), glow?: true (red halo
    //   + a red wash on the track under it), z? } — a black bar with five black pods, each with two red lamps (dark red glass when
    //   off, a white-hot core + halo when lit). Drawn behind the actors unless `layer: "actors"` / `front: true`.
    function makeLights(g, o) {
      const E = { G: el("g", {}, g) }, w = o.w || 560, k = w / 560, G = E.G, lw = Math.max(1.2, 4 * k);
      E.wash = el("ellipse", { fill: radG(G, "#ff3020", 0.8), opacity: 0 }, G);
      const gy = o.gantry === false ? null : typeof o.gantry === "object" ? o.gantry : {};
      if (gy) {
        const x0 = gy.x0 ?? o.x - 0.92 * w, x1 = gy.x1 ?? o.x + 0.92 * w, gr = gy.ground ?? o.y + 1.5 * w, top = o.y - 0.07 * w, bot = o.y + 0.02 * w, col = gy.color || "#59636b";
        for (const lx of [x0, x1]) { // the legs: two tubes + lattice
          const a = lx - 0.035 * w, b = lx + 0.035 * w;
          pth(G, `M${f1(a)},${f1(top)} L${f1(a)},${f1(gr)} M${f1(b)},${f1(top)} L${f1(b)},${f1(gr)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.4) });
          pth(G, `M${f1(a)},${f1(top)} L${f1(a)},${f1(gr)} M${f1(b)},${f1(top)} L${f1(b)},${f1(gr)}`, null, 0, { stroke: col, "stroke-width": f1(lw * 1.1) });
          let d = ""; for (let yy = top, i = 0; yy < gr - 0.05 * w; yy += 0.08 * w, i++) d += `M${f1(i % 2 ? a : b)},${f1(yy)} L${f1(i % 2 ? b : a)},${f1(yy + 0.08 * w)} `;
          pth(G, d, null, 0, { stroke: col, "stroke-width": f1(lw * 0.7) });
          pth(G, `M${f1(a - 0.03 * w)},${f1(gr)} L${f1(b + 0.03 * w)},${f1(gr)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2) });
        }
        let d = `M${f1(x0)},${f1(top)} L${f1(x1)},${f1(top)} M${f1(x0)},${f1(bot)} L${f1(x1)},${f1(bot)}`; // the truss across the track
        pth(G, d, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.4) }); pth(G, d, null, 0, { stroke: col, "stroke-width": f1(lw * 1.1) });
        d = ""; for (let xx = x0, i = 0; xx < x1 - 1; xx += 0.07 * w, i++) d += `M${f1(xx)},${f1(i % 2 ? top : bot)} L${f1(Math.min(x1, xx + 0.07 * w))},${f1(i % 2 ? bot : top)} `;
        pth(G, d, null, 0, { stroke: col, "stroke-width": f1(lw * 0.8) });
      }
      // the bar + five pods
      pth(G, `M${f1(o.x - w / 2)},${f1(o.y)} L${f1(o.x + w / 2)},${f1(o.y)} L${f1(o.x + w / 2)},${f1(o.y + 0.06 * w)} L${f1(o.x - w / 2)},${f1(o.y + 0.06 * w)} Z`, "#18191b", lw);
      E.L = [];
      for (let i = 0; i < 5; i++) {
        const cx = o.x - w / 2 + w * (0.1 + 0.2 * i), pw = 0.15 * w, ph = 0.34 * w, y0 = o.y + 0.05 * w;
        pth(G, `M${f1(cx - pw * 0.18)},${f1(o.y + 0.04 * w)} L${f1(cx + pw * 0.18)},${f1(o.y + 0.04 * w)} L${f1(cx + pw * 0.18)},${f1(y0 + 0.02 * w)} L${f1(cx - pw * 0.18)},${f1(y0 + 0.02 * w)} Z`, "#2a2c2f", lw * 0.7);
        el("rect", { x: f1(cx - pw / 2), y: f1(y0 + 0.02 * w), width: f1(pw), height: f1(ph), rx: f1(pw * 0.18), fill: "#1b1c1e", stroke: INK, "stroke-width": f1(lw) }, G);
        el("rect", { x: f1(cx - pw / 2 + lw), y: f1(y0 + 0.02 * w + lw), width: f1(pw * 0.16), height: f1(ph - 2 * lw), rx: f1(pw * 0.08), fill: "#3a3d41" }, G); // the pod's lit edge
        const col = [];
        for (const v of [0.3, 0.72]) {
          const cy = y0 + 0.02 * w + ph * v, r = pw * 0.3;
          const halo = el("circle", { cx: f1(cx), cy: f1(cy), r: f1(r * 3.4), fill: radG(G, "#ff3b22", 0.85), opacity: 0 }, G);
          el("circle", { cx: f1(cx), cy: f1(cy), r: f1(r * 1.18), fill: "#0c0c0d" }, G); // the hood ring
          const lamp = el("circle", { cx: f1(cx), cy: f1(cy), r: f1(r), fill: "#43110f", stroke: INK, "stroke-width": f1(lw * 0.6) }, G);
          const core = el("circle", { cx: f1(cx - r * 0.12), cy: f1(cy - r * 0.12), r: f1(r * 0.5), fill: "#ffd9c8", opacity: 0 }, G);
          const hi = el("circle", { cx: f1(cx - r * 0.38), cy: f1(cy - r * 0.38), r: f1(r * 0.18), fill: "#ffffff", opacity: 0.35 }, G);
          col.push({ halo, lamp, core, hi });
        }
        E.L.push(col);
      }
      E.wash.setAttribute("cx", f1(o.x)); E.wash.setAttribute("cy", f1(o.y + 0.25 * w)); E.wash.setAttribute("rx", f1(0.9 * w)); E.wash.setAttribute("ry", f1(0.45 * w));
      return E;
    }
    function lightsLit(o, t) {
      if (o.out != null && t >= o.out) return 0;
      if (o.times) return o.times.filter((x) => t >= x).length;
      if (o.at != null && o.lit == null) return clamp(Math.floor((t - o.at) / (o.step ?? 1)) + 1, 0, 5);
      return o.lit ?? 0;
    }
    function drawLights(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const n = lightsLit(o, t), glow = o.glow !== false;
      E.L.forEach((col, i) => col.forEach((L) => {
        const lit = i < n, t0 = o.times ? o.times[i] : o.at != null ? o.at + i * (o.step ?? 1) : -9, k = lit ? Math.min(1, (t - t0) / 0.05 + (o.times || o.at != null ? 0 : 1)) : 0;
        L.lamp.setAttribute("fill", lit ? "#ff2a17" : "#43110f"); L.core.setAttribute("opacity", (0.95 * k).toFixed(3));
        L.halo.setAttribute("opacity", glow ? (0.9 * k).toFixed(3) : 0); L.hi.setAttribute("opacity", lit ? 0.7 : 0.35);
      }));
      E.wash.setAttribute("opacity", glow ? (0.09 * n).toFixed(3) : 0);
    }
    OBJ.start_lights = { make: (g, o) => makeLights(g, o), draw: (E, o, t, on) => drawLights(E, o, t, on) };
    OBJ.start_lights.lit = lightsLit;

    // ---------------------------------------------------------------- tyre_wall: stacks of black tyres + the impact
    // { type: "tyre_wall", x0, x1 (the row's ends), y (ground under the front row), s? (px per rig unit; default the plate scale at y),
    //   rows? (tyres per stack, 4 ≈ 0.85 m), back?: true (a second row behind, darker), tilt? (0.3: how much of the top ring shows), belt?:
    //   "#c8322b" (a plain coloured band strapped across the middle of the front — no text, no stripes), hit?: { at, x (where the car
    //   strikes), dir? (±1: the push along the wall, 1 = toward +x), force? (1), spill?: true (top tyres fly off) }, shake?: [[t, dur,
    //   amp]], z? } — sorted with the actors at y (a car in front of it has a bigger y). Tyre ≈ 0.62 m across, 0.21 m tall.
    const TYR = 0.31 * MU, TYH = 0.21 * MU;
    function tyreArt(G, R, h, e, lw, top, dark) {
      const body = dark ? "#151618" : "#1d1f22", tread = dark ? "#26282c" : "#33373c";
      pth(G, `M${f1(-R)},${f1(-h)} L${f1(-R)},0 A${f1(R)},${f1(R * e)} 0 0,0 ${f1(R)},0 L${f1(R)},${f1(-h)} A${f1(R)},${f1(R * e)} 0 0,1 ${f1(-R)},${f1(-h)} Z`, body, lw);
      pth(G, `M${f1(-R * 0.96)},${f1(-h * 0.5)} A${f1(R * 0.96)},${f1(R * e * 0.96)} 0 0,0 ${f1(R * 0.96)},${f1(-h * 0.5)}`, null, 0, { stroke: tread, "stroke-width": f1(lw * 0.9) });
      pth(G, `M${f1(-R * 0.5)},${f1(R * e * 0.86)} L${f1(-R * 0.46)},${f1(R * e * 0.86 - h)} M${f1(R * 0.2)},${f1(R * e * 0.98)} L${f1(R * 0.2)},${f1(R * e * 0.98 - h)} M${f1(R * 0.72)},${f1(R * e * 0.68)} L${f1(R * 0.7)},${f1(R * e * 0.68 - h)}`, null, 0, { stroke: tread, "stroke-width": f1(lw * 0.5) });
      if (top) { pth(G, ell(0, -h, R, R * e), dark ? "#202225" : "#2b2e32", lw); pth(G, ell(0, -h + R * e * 0.06, R * 0.56, R * e * 0.56), "#08090a", lw * 0.7); pth(G, `M${f1(-R * 0.8)},${f1(-h - R * e * 0.45)} A${f1(R * 0.85)},${f1(R * e * 0.8)} 0 0,1 ${f1(R * 0.3)},${f1(-h - R * e * 0.92)}`, null, 0, { stroke: "#5b6067", "stroke-width": f1(lw * 0.55), opacity: 0.8 }); }
    }
    function makeTyreWall(g, o) {
      const S = o._stage, s = sOf(o, S), R = TYR * s, h = TYH * s, e = o.tilt ?? 0.3, lw = Math.max(1.2, 1.25 * s), rows = o.rows ?? 4;
      const E = { G: el("g", {}, g), T: [], s, R, h }, r = rng(hash("e27tw" + (o.seed ?? 0) + o.x0));
      const n = Math.max(1, Math.floor((o.x1 - o.x0) / (2 * R * 1.02)));
      const rowsOf = (dy, dx, dark) => { for (let i = 0; i < n; i++) { const cx = o.x0 + R + i * 2 * R * 1.02 + dx; for (let j = 0; j < rows; j++) { const tg = el("g", {}, E.G); tyreArt(tg, R, h, e, lw, j === rows - 1, dark); E.T.push({ g: tg, x: cx + (r() - 0.5) * R * 0.08, y: o.y + dy - j * h, j, top: j === rows - 1, back: dark, rr: r(), rr2: r() }); } } };
      if (o.back) rowsOf(-R * e * 1.6, R * 0.9, true);
      rowsOf(0, 0, false);
      if (o.belt) {
        E.belt = el("g", {}, E.G); const bm = o.y - h * (rows * 0.5), y0 = bm - h * 0.42, y1 = bm + h * 0.42;
        pth(E.belt, `M${f1(o.x0 - R * 0.1)},${f1(y0)} L${f1(o.x0 + n * 2 * R * 1.02 + R * 0.1)},${f1(y0)} L${f1(o.x0 + n * 2 * R * 1.02 + R * 0.1)},${f1(y1)} L${f1(o.x0 - R * 0.1)},${f1(y1)} Z`, o.belt, lw);
        pth(E.belt, `M${f1(o.x0)},${f1(y0 + (y1 - y0) * 0.22)} L${f1(o.x0 + n * 2 * R * 1.02)},${f1(y0 + (y1 - y0) * 0.22)}`, null, 0, { stroke: shadeHex(o.belt, 1.35), "stroke-width": f1(lw * 0.8), opacity: 0.8 });
        let d = ""; for (let i = 0; i < n; i++) d += circ(o.x0 + R + i * 2 * R * 1.02, (y0 + y1) / 2, Math.max(1, lw * 0.9));
        pth(E.belt, d, "#8f969c", lw * 0.4);
      }
      E.dust = Array.from({ length: 9 }, () => el("circle", { fill: "#b9b3a6", stroke: INK, "stroke-width": f1(lw * 0.5), opacity: 0 }, E.G));
      E.bits = Array.from({ length: 10 }, () => pth(E.G, "M0,0", "#111214", 0));
      return E;
    }
    function drawTyreWall(E, o, t, on, S) {
      adopt(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const H = o.hit, s = E.s, R = E.R;
      let jx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) jx += Math.sin((t - a) * 64) * (amp ?? 2) * (1 - (t - a) / d);
      const tau = H ? t - H.at : -1, dir = (H && H.dir) || 1, F = (H && H.force) ?? 1;
      const order = [];
      E.T.forEach((T) => {
        let x = T.x + jx, y = T.y, rot = 0;
        if (H && tau >= 0) {
          const dc = Math.abs(T.x - H.x) / (2 * R), A = F * Math.exp(-dc / 1.1) * (T.back ? 0.6 : 1);
          const fly = H.spill !== false && A > 0.32 && (T.top || (A > 0.75 && T.j >= 1)) && !T.back;
          if (fly) { // launched: a ballistic arc, lands, one low bounce, rolls to a stop lying flat
            const vx = dir * (90 + 220 * T.rr) * A * s / 1.6 + (T.x - H.x) * 0.6, vy = -(260 + 260 * T.rr2) * A * s / 1.6, g = 1500 * s / 1.6, fl = o.y + (8 + 18 * T.rr) * s;
            const tl = (-vy + Math.sqrt(vy * vy + 2 * g * (fl - y))) / g;
            if (tau < tl) { x += vx * tau; y += vy * tau + 0.5 * g * tau * tau; rot = dir * (300 + 400 * T.rr) * tau; }
            else { const b = tau - tl, vb = 0.28 * g * tl * 0.4, tb = (2 * vb) / g, xl = T.x + jx + vx * tl; if (b < tb) { x = xl + vx * 0.4 * b; y = fl - (vb * b - 0.5 * g * b * b); rot = dir * (300 + 400 * T.rr) * tl + dir * 120 * b; } else { const rr = 1 - Math.exp(-(b - tb) * 3); x = xl + vx * 0.4 * tb + vx * 0.25 * rr; y = fl; const r0 = dir * (300 + 400 * T.rr) * tl + dir * 120 * tb; rot = lerp(r0, Math.round(r0 / 180) * 180, Math.min(1, (b - tb) * 4)); } }
          } else { // shoved back + along, a springy settle
            const k = Math.exp(-tau * 5) * Math.sin(Math.min(tau * 22, Math.PI / 2) + Math.max(0, tau - 0.07) * 16), sh = 1 - Math.exp(-tau * 9);
            x += dir * A * R * (0.45 * sh + 0.25 * k); y += -A * R * 0.25 * sh; rot = dir * A * 9 * k;
          }
        }
        T.g.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(rot)})`);
        order.push([T, y + (T.back ? -1000 : 0) - T.j * 0.01]);
      });
      if (E.belt) { const A = H && tau >= 0 ? F * (1 - Math.exp(-tau * 9)) : 0; E.belt.setAttribute("transform", `translate(${f1(jx + dir * A * R * 0.3)},${f1(-A * R * 0.18)})`); }
      E.dust.forEach((c, i) => {
        const u = H ? (tau - (i % 3) * 0.04) / 0.9 : -1; if (u < 0 || u > 1) { c.setAttribute("opacity", 0); return; }
        const a = -Math.PI * (0.15 + 0.7 * (i / 8)), d = (20 + 90 * (1 - (1 - u) * (1 - u))) * s;
        c.setAttribute("cx", f1(H.x + Math.cos(a) * d)); c.setAttribute("cy", f1(o.y - E.h * 1.2 + Math.sin(a) * d * 0.55)); c.setAttribute("r", f1((10 + 22 * u) * s * 0.5)); c.setAttribute("opacity", (0.75 * (1 - u)).toFixed(3));
      });
      E.bits.forEach((b, i) => {
        const u = H ? tau / 0.7 : -1; if (u < 0 || u > 1) { b.setAttribute("opacity", 0); return; }
        const a = -Math.PI * (0.1 + 0.8 * ((i * 7) % 10) / 10), v = (120 + 90 * (i % 3)) * s / 1.6, x = H.x + Math.cos(a) * v * tau * dir, y = o.y - E.h * 1.5 + Math.sin(a) * v * tau + 700 * s / 1.6 * tau * tau, z = 2.2 * s;
        b.setAttribute("d", `M${f1(x - z)},${f1(y)} L${f1(x)},${f1(y - z)} L${f1(x + z)},${f1(y + z * 0.4)} Z`); b.setAttribute("opacity", (1 - u).toFixed(3));
      });
      // draw order: back row first, then bottom-up, lower tyres (bigger y) in front
      order.sort((a, b) => a[1] - b[1]).forEach(([T]) => E.G.appendChild(T.g));
      if (E.belt) E.G.appendChild(E.belt); E.dust.forEach((c) => E.G.appendChild(c)); E.bits.forEach((b) => E.G.appendChild(b));
    }
    OBJ.tyre_wall = { make: (g, o) => makeTyreWall(g, o), draw: (E, o, t, on, S) => drawTyreWall(E, o, t, on, S) };

    // ---------------------------------------------------------------- tyre_rack: a steel rack of tyres (jammed under a wheel)
    // { type: "tyre_rack", x, y (floor under its middle), s?, w? (m, 1.2), tiers? (2), n? (tyres per tier, 3), view?: "front" (the
    //   treads face you) | "end" (seen end-on: tyres as rings), tilt? (deg about the near foot: jammed at a slant), color? ("#5e6a73"),
    //   tyres?: true, shake?: [[t, dur, amp]] (a car shoved against it: it judders), face?, z? } — sorted with the actors at y.
    //   Points: `top` (the top rail's middle), `foot`.
    function rackArt(G, o, s, lw) {
      const W = (o.w ?? 1.2) * MU * s, tiers = o.tiers ?? 2, th = 0.5 * MU * s, Hh = tiers * th + 0.08 * MU * s, col = o.color || "#5e6a73", n = o.n ?? 3, end = o.view === "end";
      for (let k = 0; k < tiers; k++) { // tyres first (the frame is drawn over them)
        if (o.tyres === false) continue;
        const yb = -0.08 * MU * s - k * th;
        for (let i = 0; i < n; i++) {
          if (end) { const R = th * 0.47, cx = -W / 2 + W * (i + 0.5) / n; pth(G, circ(cx, yb - R, R), "#1d1f22", lw); pth(G, circ(cx, yb - R, R * 0.62), "#2f3337", lw * 0.6); pth(G, circ(cx, yb - R, R * 0.32), "#7d858c", lw * 0.6); pth(G, `M${f1(cx - R * 0.8)},${f1(yb - R * 1.3)} A${f1(R * 0.9)},${f1(R * 0.9)} 0 0,1 ${f1(cx + R * 0.1)},${f1(yb - R * 1.9)}`, null, 0, { stroke: "#4f555c", "stroke-width": f1(lw * 0.6) }); }
          else { const tw = Math.min(W / n * 0.8, 0.24 * MU * s), cx = -W / 2 + W * (i + 0.5) / n, hh = th * 0.94; el("rect", { x: f1(cx - tw / 2), y: f1(yb - hh), width: f1(tw), height: f1(hh), rx: f1(tw * 0.45), fill: "#1d1f22", stroke: INK, "stroke-width": f1(lw) }, G); let d = ""; for (let q = 1; q < 6; q++) d += `M${f1(cx - tw * 0.3)},${f1(yb - hh * q / 6)} L${f1(cx + tw * 0.3)},${f1(yb - hh * q / 6 - hh * 0.04)} `; pth(G, d, null, 0, { stroke: "#3b4046", "stroke-width": f1(lw * 0.6) }); }
        }
      }
      const tube = (d, w2) => { pth(G, d, null, 0, { stroke: INK, "stroke-width": f1(w2 + lw * 1.6) }); pth(G, d, null, 0, { stroke: col, "stroke-width": f1(w2) }); };
      const tw = 0.05 * MU * s;
      tube(`M${f1(-W / 2)},0 L${f1(-W / 2)},${f1(-Hh)} M${f1(W / 2)},0 L${f1(W / 2)},${f1(-Hh)}`, tw);
      let d = ""; for (let k = 0; k <= tiers; k++) { const yy = -0.08 * MU * s - k * th + (k === tiers ? 0.04 * MU * s : 0); d += `M${f1(-W / 2)},${f1(yy)} L${f1(W / 2)},${f1(yy)} `; }
      tube(d, tw * 0.8);
      pth(G, `M${f1(-W / 2 - tw)},0 L${f1(-W / 2 + tw)},0 M${f1(W / 2 - tw)},0 L${f1(W / 2 + tw)},0`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.2) });
      pth(G, `M${f1(-W / 2 + tw * 0.15)},${f1(-Hh + tw)} L${f1(-W / 2 + tw * 0.15)},${f1(-tw)}`, null, 0, { stroke: shadeHex(col, 1.5), "stroke-width": f1(tw * 0.3) });
      return { W, Hh };
    }
    function makeRack(g, o) { const S = o._stage, s = sOf(o, S), E = { G: el("g", {}, g), s }; E.in = el("g", {}, E.G); E.geo = rackArt(E.in, o, s, Math.max(1.1, 1.2 * s)); return E; }
    function drawRack(E, o, t, on, S) {
      adopt(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      let jx = 0, jr = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; jx += Math.sin((t - a) * 70) * (amp ?? 2) * k; jr += Math.sin((t - a) * 53) * (amp ?? 2) * 0.4 * k; }
      const f = o.face || 1, tilt = kv(o.tilt, t, 0) + jr, px = -f * E.geo.W / 2;
      E.in.setAttribute("transform", `translate(${f1(o.x + jx)},${f1(o.y)}) scale(${f},1) translate(${f1(px * f)},0) rotate(${f1(-tilt)}) translate(${f1(-px * f)},0)`);
    }
    OBJ.tyre_rack = { make: (g, o) => makeRack(g, o), draw: (E, o, t, on, S) => drawRack(E, o, t, on, S),
      point(E, o, name, t, S) { const s = sOf(o, S), W = (o.w ?? 1.2) * MU * s, Hh = (o.tiers ?? 2) * 0.5 * MU * s + 0.08 * MU * s; return name === "foot" ? [o.x, o.y] : [o.x, o.y - Hh]; } };

    // ---------------------------------------------------------------- rain_tarp: Hugo's tarp on a frame of tyre racks
    // { type: "rain_tarp", x0, x1 (the two rack stacks' middles), y (floor), s?, h? (m: the frame's height, 1.05), depth? (m into the
    //   scene, 1.8), color? ("#2f6fa8" plain blue tarp), fill?: [[t, 0..1]] | number (the water in the sag: 1 = brim-full), rain?:
    //   true (drops ring the pool), sag? (px extra), spill?: t (it overflows: a stream off the low front corner), z? } — two tyre racks
    //   (end-on, three tiers) hold the corners; the tarp sags and the pool grows in the middle. Points `low` (the pool's middle), `lip`.
    function makeTarp(g, o) {
      const S = o._stage, s = sOf(o, S), lw = Math.max(1.2, 1.2 * s), E = { G: el("g", {}, g), s };
      const hh = (o.h ?? 1.05) * MU * s, dp = (o.depth ?? 1.8) * MU * s;
      E.racks = [o.x0, o.x1].map((x) => { const G = el("g", { transform: `translate(${f1(x)},${f1(o.y)})` }, E.G); rackArt(G, { w: 0.75, tiers: 2, n: 2, view: "end", color: o.rackColor || "#6a6f74" }, hh / (1.08 * MU), lw); return G; });
      E.back = pth(E.G, "M0,0", shadeHex(o.color || "#2f6fa8", 0.72), lw);
      E.top = pth(E.G, "M0,0", o.color || "#2f6fa8", lw);
      E.crease = pth(E.G, "M0,0", null, 0, { stroke: shadeHex(o.color || "#2f6fa8", 0.6), "stroke-width": f1(lw * 0.8) });
      E.pool = pth(E.G, "M0,0", "#6f8798", lw * 0.8); E.poolHi = pth(E.G, "M0,0", null, 0, { stroke: "#c9d6de", "stroke-width": f1(lw * 0.9), opacity: 0.8 });
      E.rings = Array.from({ length: 8 }, () => pth(E.G, "M0,0", null, 0, { stroke: "#d8e2e8", "stroke-width": f1(lw * 0.6), opacity: 0 }));
      E.front = pth(E.G, "M0,0", shadeHex(o.color || "#2f6fa8", 0.88), lw);
      E.ties = pth(E.G, "M0,0", null, 0, { stroke: "#e2d3a8", "stroke-width": f1(lw * 0.9) });
      E.spill = pth(E.G, "M0,0", null, 0, { stroke: "#a9c0cd", "stroke-width": f1(4 * s), opacity: 0 });
      E.hh = hh; E.dp = dp;
      return E;
    }
    function tarpGeo(o, E, t) {
      const yt = o.y - E.hh, dx = E.dp * 0.3, dy = E.dp * 0.36, w = o.x1 - o.x0, fill = clamp(kv(o.fill, t, 0), 0, 1);
      const sag = (o.sag ?? 0) + Math.min(dy * 0.9, w * (0.04 + 0.07 * fill)), cx = (o.x0 + o.x1) / 2 + dx / 2, cy = yt - dy / 2 + sag * 0.55;
      return { yt, dx, dy, w, fill, sag, cx, cy };
    }
    function drawTarp(E, o, t, on, S) {
      adopt(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const g = tarpGeo(o, E, t), { yt, dx, dy, w, fill, sag, cx, cy } = g, s = E.s;
      const A = [o.x0, yt], B = [o.x1, yt], A2 = [o.x0 + dx, yt - dy], B2 = [o.x1 + dx, yt - dy];
      const Fm = [(A[0] + B[0]) / 2, yt + sag * 0.9], Bm = [(A2[0] + B2[0]) / 2, yt - dy + sag * 0.5];
      E.back.setAttribute("d", `M${P2(A2)} Q${P2(Bm)} ${P2(B2)} L${P2([B2[0], B2[1] + E.hh * 0.18])} Q${P2([Bm[0], Bm[1] + E.hh * 0.15])} ${P2([A2[0], A2[1] + E.hh * 0.18])} Z`);
      E.top.setAttribute("d", `M${P2(A)} Q${P2(Fm)} ${P2(B)} L${P2(B2)} Q${P2(Bm)} ${P2(A2)} Z`);
      E.crease.setAttribute("d", `M${P2([A[0] + dx * 0.5, yt - dy * 0.5])} Q${P2([cx, cy + sag * 0.3])} ${P2([B[0] + dx * 0.5, yt - dy * 0.5])} M${P2(A)} L${P2([cx - w * 0.12, cy])} M${P2(B2)} L${P2([cx + w * 0.12, cy])}`);
      const rx = w * 0.34 * Math.sqrt(fill), ry = dy * 0.36 * Math.sqrt(fill);
      E.pool.setAttribute("d", fill > 0.02 ? ell(cx, cy, rx, Math.max(1, ry)) : "M0,0"); E.pool.setAttribute("opacity", fill > 0.02 ? 1 : 0);
      E.poolHi.setAttribute("d", fill > 0.02 ? `M${f1(cx - rx * 0.6)},${f1(cy - ry * 0.35)} Q${f1(cx - rx * 0.1)},${f1(cy - ry * 0.75)} ${f1(cx + rx * 0.35)},${f1(cy - ry * 0.55)}` : "M0,0");
      E.rings.forEach((p, i) => {
        if (!o.rain || fill < 0.05) { p.setAttribute("opacity", 0); return; }
        const u = (t * 1.6 + i * 0.37) % 1, j = Math.floor(t * 1.6 + i * 0.37), q = rng(hash("e27tr" + i + ":" + j)), px = cx + (q() - 0.5) * rx * 1.4, py = cy + (q() - 0.5) * ry * 1.2, r = (2 + 10 * u) * s * 0.6;
        p.setAttribute("d", ell(px, py, r, r * 0.4)); p.setAttribute("opacity", (0.8 * (1 - u)).toFixed(3));
      });
      E.front.setAttribute("d", `M${P2(A)} Q${P2(Fm)} ${P2(B)} L${P2([B[0], B[1] + E.hh * 0.14])} Q${P2([Fm[0], Fm[1] + E.hh * 0.12])} ${P2([A[0], A[1] + E.hh * 0.14])} Z`);
      E.ties.setAttribute("d", [A, B, A2, B2].map((p) => `M${P2(p)} L${P2([p[0] + 2 * s, p[1] + E.hh * 0.3])}`).join(" "));
      if (o.spill != null && t >= o.spill && fill > 0.6) { const lp = [Fm[0] + w * 0.05, (A[1] + 2 * Fm[1] + B[1]) / 4 + E.hh * 0.1], wob = Math.sin(t * 9) * 2 * s; E.spill.setAttribute("d", `M${P2(lp)} q${f1(4 * s + wob)},${f1(E.hh * 0.4)} ${f1(5 * s)},${f1(o.y - lp[1])}`); E.spill.setAttribute("opacity", 0.85); }
      else E.spill.setAttribute("opacity", 0);
    }
    OBJ.rain_tarp = { make: (g, o) => makeTarp(g, o), draw: (E, o, t, on, S) => drawTarp(E, o, t, on, S),
      point(E, o, name, t) { if (!E || !E.hh) return [o.x0, o.y]; const g = tarpGeo(o, E, t); return name === "lip" ? [(o.x0 + o.x1) / 2, g.yt + g.sag * 0.45 + E.hh * 0.2] : [g.cx, g.cy]; } };

    // ---------------------------------------------------------------- drain_cover: the square grate on the back straight
    // { type: "drain_cover", x, y (its middle on the track), w? (px, 70), persp? (0.34: its height on screen ÷ width; seen low = small),
    //   quad?: [tl, tr, br, bl] (exact corners instead), bars? (7), color? ("#3d4247"), wet?: true (a pale sheen), glint?: t | [t…]
    //   (a bright glint sweeps across: headlights / lightning), mark?: true (a fresh chalk tick beside it: your braking marker) } — a
    //   heavy steel frame with dark slots. Drawn behind the actors (on the ground).
    function makeDrain(g, o) {
      const w = o.w || 70, hq = w * (o.persp ?? 0.34), Q = o.quad || [[o.x - w / 2 + w * 0.08, o.y - hq / 2], [o.x + w / 2 - w * 0.08, o.y - hq / 2], [o.x + w / 2, o.y + hq / 2], [o.x - w / 2, o.y + hq / 2]];
      const E = { G: el("g", {}, g), Q }, lw = Math.max(1.2, w / 40), col = o.color || "#3d4247";
      pth(E.G, polyD(Q.map((p, i) => [p[0] + (i === 2 || i === 3 ? 2 : 0) * lw, p[1] + 2.2 * lw])), "#000", 0, { opacity: 0.35 });
      pth(E.G, polyD(Q), col, lw * 1.4);
      const n = o.bars ?? 7, inner = [bilin(Q, 0.1, 0.16), bilin(Q, 0.9, 0.16), bilin(Q, 0.9, 0.84), bilin(Q, 0.1, 0.84)];
      pth(E.G, polyD(inner), "#0b0c0d", lw * 0.7);
      let d = ""; for (let i = 1; i < n; i++) { const u = 0.1 + 0.8 * i / n; d += `M${P2(bilin(Q, u, 0.16))} L${P2(bilin(Q, u, 0.84))} `; }
      pth(E.G, d, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.4) }); pth(E.G, d, null, 0, { stroke: shadeHex(col, 1.15), "stroke-width": f1(lw * 1.2) });
      pth(E.G, `M${P2(bilin(Q, 0.02, 0.06))} L${P2(bilin(Q, 0.98, 0.06))}`, null, 0, { stroke: shadeHex(col, 1.7), "stroke-width": f1(lw * 0.8) });
      if (o.wet) pth(E.G, polyD([bilin(Q, 0.2, 0), bilin(Q, 0.45, 0), bilin(Q, 0.3, 1), bilin(Q, 0.05, 1)]), "#cfe0ea", 0, { opacity: 0.22 });
      if (o.mark) pth(E.G, `M${P2([Q[2][0] + w * 0.15, Q[2][1] - hq * 0.1])} l${f1(w * 0.08)},${f1(hq * 0.25)} l${f1(w * 0.2)},${f1(-hq * 0.6)}`, null, 0, { stroke: "#f2efe4", "stroke-width": f1(lw * 1.8) });
      E.band = pth(E.G, "M0,0", "#ffffff", 0, { opacity: 0 }); E.star = pth(E.G, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": f1(lw * 1.4), opacity: 0 });
      E.w = w; E.lw = lw; return E;
    }
    function drawDrain(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      let k = 0, u = 0;
      if (o.glint === true) { u = (t * 0.5) % 1; k = Math.sin(u * Math.PI); }
      else for (const a of tlist(o.glint)) { const q = (t - a) / 0.7; if (q >= 0 && q <= 1) { u = q; k = Math.sin(q * Math.PI); } }
      if (k <= 0.01) { E.band.setAttribute("opacity", 0); E.star.setAttribute("opacity", 0); return; }
      const Q = E.Q, a = clamp(u * 1.3 - 0.25, 0, 1);
      E.band.setAttribute("d", polyD([bilin(Q, a, 0), bilin(Q, Math.min(1, a + 0.14), 0), bilin(Q, Math.max(0, a + 0.02), 1), bilin(Q, Math.max(0, a - 0.12), 1)])); E.band.setAttribute("opacity", (0.55 * k).toFixed(3));
      const c = bilin(Q, clamp(a + 0.05, 0, 1), 0.1); E.star.setAttribute("d", star(c[0], c[1], E.w * 0.04, E.w * (0.18 + 0.2 * k), 8, 0.3)); E.star.setAttribute("opacity", k.toFixed(3));
    }
    OBJ.drain_cover = { make: (g, o) => makeDrain(g, o), draw: (E, o, t, on) => drawDrain(E, o, t, on) };

    // ---------------------------------------------------------------- thuds: fists hammering on a door / shutter / car window
    // { type: "thuds", area: [x0, y0, x1, y1] | points: [[x, y], …], hammer?: [[t0, t1]] (blows at `rate`/s, 5), times?: [t…] (single
    //   blows), size? (px, 26), dents?: true (each blow leaves a small dark dent that fades over 1.5 s), color? ("#fff6e0"), seed? } —
    //   comic impact marks: a burst of short bold strokes + a ring at the struck point, 0.22 s each. Drawn in front. Pair with a
    //   `shake` on the door / shutter and the SFX bed of fists.
    function makeThuds(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, r = rng(hash("e27th" + (o.seed ?? 0)));
      E.ts = beats(o.times, o.hammer, o.rate, o.seed ?? 0).map((t) => { const p = o.points ? o.points[Math.floor(r() * o.points.length)] : [lerp(o.area[0], o.area[2], r()), lerp(o.area[1], o.area[3], r())]; return { t, p, rot: r() * 6 }; });
      E.dent = Array.from({ length: 6 }, () => el("ellipse", { fill: "#000", opacity: 0 }, E.G));
      E.ring = Array.from({ length: 3 }, () => el("circle", { fill: "none", stroke: o.color || "#fff6e0", opacity: 0 }, E.G));
      E.ink = Array.from({ length: 3 }, () => pth(E.G, "M0,0", null, 0, { stroke: INK, opacity: 0 }));
      E.ray = Array.from({ length: 3 }, () => pth(E.G, "M0,0", null, 0, { stroke: o.color || "#fff6e0", opacity: 0 }));
      return E;
    }
    function drawThuds(E, o, t, on) {
      const sz = o.size || 26, live = on ? E.ts.filter((b) => t >= b.t && t < b.t + 0.22).slice(-3) : [], old = on && o.dents !== false ? E.ts.filter((b) => t >= b.t && t < b.t + 1.5).slice(-6) : [];
      E.dent.forEach((d, i) => { const b = old[i]; if (!b) { d.setAttribute("opacity", 0); return; } const u = (t - b.t) / 1.5; d.setAttribute("cx", f1(b.p[0])); d.setAttribute("cy", f1(b.p[1])); d.setAttribute("rx", f1(sz * 0.28)); d.setAttribute("ry", f1(sz * 0.2)); d.setAttribute("opacity", (0.35 * (1 - u)).toFixed(3)); });
      for (let i = 0; i < 3; i++) {
        const b = live[i]; if (!b) { E.ring[i].setAttribute("opacity", 0); E.ink[i].setAttribute("opacity", 0); E.ray[i].setAttribute("opacity", 0); continue; }
        const u = (t - b.t) / 0.22, e = 1 - (1 - u) * (1 - u), [x, y] = b.p;
        E.ring[i].setAttribute("cx", f1(x)); E.ring[i].setAttribute("cy", f1(y)); E.ring[i].setAttribute("r", f1(sz * (0.3 + 0.7 * e))); E.ring[i].setAttribute("stroke-width", f1(sz * 0.1 * (1 - u) + 0.6)); E.ring[i].setAttribute("opacity", (0.9 * (1 - u)).toFixed(3));
        let d = ""; for (let k = 0; k < 7; k++) { const a = b.rot + k * 0.9, r0 = sz * (0.45 + 0.35 * e), r1 = r0 + sz * (0.45 + 0.25 * (k % 2)) * (1 - 0.5 * u); d += `M${f1(x + Math.cos(a) * r0)},${f1(y + Math.sin(a) * r0)} L${f1(x + Math.cos(a) * r1)},${f1(y + Math.sin(a) * r1)} `; }
        E.ink[i].setAttribute("d", d); E.ink[i].setAttribute("stroke-width", f1(sz * 0.2)); E.ink[i].setAttribute("opacity", (1 - u).toFixed(3));
        E.ray[i].setAttribute("d", d); E.ray[i].setAttribute("stroke-width", f1(sz * 0.1)); E.ray[i].setAttribute("opacity", (1 - u).toFixed(3));
      }
    }
    OBJ.thuds = { make: (g, o) => makeThuds(g, o), draw: (E, o, t, on) => drawThuds(E, o, t, on) };

    // ---------------------------------------------------------------- shutter: the steel roller shutter at the top of the Corkscrew
    // { type: "shutter", quad: [tl, tr, br, bl] (the opening: top = under the drum box, bottom = the floor) | door: "<plates_meta door>"
    //   (its quad), open: [[t, 0..1]] (1 = rolled up, 0 = down on the floor; same meaning as rolldoor), paint?: true (the code
    //   curtain: slats, bottom rail with a rubber lip, side guides) | false (over a plate-cut `rolldoor { door }` with the same
    //   `open`: only the panel + marks), color? ("#7b848b"), panel?: { u? (0.5: across), v? (0.42: its middle above the bottom rail ÷
    //   the opening height), w? (0.16), h? (0.11) } | false (the small glass panel, riding on the curtain), behind?: { n? (3), at?,
    //   sit?: t (the faces sink: the dead sit down), lit? } (grey dead faces + palms pressed to the panel; none = dark glass), hammer?:
    //   [[t0, t1]] (forty fists: the curtain shakes and bulges, thud marks burst on it), rate? (6), shake?: [[t, dur, amp]] (one slam),
    //   z? } — sorted with the actors at the bottom y (drawn behind people standing in front of it). Points `panel`, `bottom`, `switch`.
    function shutterQuad(o, S) { if (o.quad) return o.quad; const d = o.door && (plateMeta(S.plate).doors || {})[o.door]; return d && d.quad ? d.quad : [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]]; }
    function makeShutter(g, o) {
      const S = o._stage, Q = shutterQuad(o, S), Hq = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), lw = Math.max(1.2, Hq / 160), col = o.color || "#7b848b";
      const E = { G: el("g", {}, g), Q, Hq, lw };
      if (o.paint !== false) {
        E.guides = pth(E.G, "M0,0", "#3e4449", lw);
        E.panelBody = pth(E.G, "M0,0", col, lw * 1.2);
        E.slatsD = pth(E.G, "M0,0", null, 0, { stroke: shadeHex(col, 0.62), "stroke-width": f1(lw * 1.1) });
        E.slatsL = pth(E.G, "M0,0", null, 0, { stroke: shadeHex(col, 1.28), "stroke-width": f1(lw * 0.8) });
        E.rail = pth(E.G, "M0,0", "#4a5056", lw * 1.2); E.lip = pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": f1(lw * 3) });
        if (o.hood !== false) { // the drum box over the opening: a steel box with a lit lower lip and bolts
          const [tl, tr] = Q, hh = Hq * 0.1, gw = lw * 6, a = [tl[0] - gw, tl[1] + lw], b = [tr[0] + gw, tr[1] + lw];
          pth(E.G, polyD([[a[0], a[1] - hh], [b[0], b[1] - hh], b, a]), shadeHex(col, 0.78), lw * 1.3);
          pth(E.G, `M${P2([a[0] + lw, a[1] - lw * 1.5])} L${P2([b[0] - lw, b[1] - lw * 1.5])}`, null, 0, { stroke: shadeHex(col, 1.3), "stroke-width": f1(lw) });
          let d = ""; for (let i = 0; i <= 6; i++) { const q = [lerp(a[0], b[0], i / 6), lerp(a[1], b[1], i / 6) - hh * 0.55]; d += circ(q[0], q[1], lw * 1.1); } pth(E.G, d, "#9aa1a7", lw * 0.5);
        }
      }
      if (o.panel !== false) {
        E.pg = el("g", {}, E.G); const cid = id27("c"); E.cp = el("path", {}, el("clipPath", { id: cid }, el("defs", {}, E.G)));
        E.glass = pth(E.pg, "M0,0", o.behind && o.behind.lit ? "#3b4a52" : "#16202a", 0);
        E.faces = el("g", { "clip-path": `url(#${cid})` }, E.pg);
        const nb = o.behind ? o.behind.n ?? 3 : 0, r = rng(hash("e27sh" + (o.seed ?? 0)));
        E.F = Array.from({ length: nb }, (_, i) => { const G = el("g", {}, E.faces); const head = pth(G, circ(0, 0, 10), "#9aa596", 2.2); pth(G, circ(-3.5, -1, 1.5) + circ(3.5, -1, 1.5), INK, 0); const mouth = pth(G, "M-3,5 L3,5", null, 0, { stroke: INK, "stroke-width": 1.6 }); const palm = pth(G, ell(13, -4, 4.5, 6), "#9aa596", 1.8); return { G, head, mouth, palm, u: (i + 0.5) / nb + (r() - 0.5) * 0.12, v: 0.55 + (r() - 0.5) * 0.2, ph: r() * 6, side: r() < 0.5 ? -1 : 1 }; });
        E.sheen = pth(E.pg, "M0,0", "#d8e6ee", 0, { opacity: 0.28 });
        E.frame = pth(E.pg, "M0,0", "none", lw * 1.6);
      }
      E.T = o.hammer ? beats(null, o.hammer, o.rate ?? 6, o.seed ?? 3) : [];
      E.marks = o.hammer ? (() => { const G = el("g", {}, E.G); return makeThuds(G, { times: [], hammer: [], seed: 1 }); })() : null;
      if (E.marks) E.marks.ts = E.T.map((t, i) => ({ t, p: null, rot: i * 1.7, k: [((i * 0.37) % 1), 0.2 + ((i * 0.61) % 1) * 0.65] }));
      return E;
    }
    function drawShutter(E, o, t, on, S) {
      adopt(E, o, S);
      const Q0 = E.Q; o._z = o.z ?? Math.max(Q0[2][1], Q0[3][1]) - 1;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const v = clamp(kv(o.open, t, 0), 0, 1), c = 1 - v; // c = the share of the opening the curtain covers
      let dx = 0, dy = 0, bulge = 0;
      for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; dx += Math.sin((t - a) * 60) * (amp ?? 3) * k; }
      for (const b of E.T) { const w = t - b; if (w >= 0 && w < 0.18) { const k = 1 - w / 0.18; dx += Math.sin(w * 90 + b) * E.Hq * 0.006 * k; dy += Math.cos(w * 70) * E.Hq * 0.003 * k; bulge = Math.max(bulge, k); } }
      const Q = Q0.map((p) => [p[0] + dx, p[1] + dy]), [tl, tr, br, bl] = Q, L = (u) => [lerp(tl[0], bl[0], u), lerp(tl[1], bl[1], u)], R = (u) => [lerp(tr[0], br[0], u), lerp(tr[1], br[1], u)];
      const lb = L(c), rb = R(c), bg = bulge * E.Hq * 0.025, mid = [(lb[0] + rb[0]) / 2, (lb[1] + rb[1]) / 2 + bg];
      if (E.panelBody) {
        const gw = E.lw * 4;
        E.guides.setAttribute("d", polyD([[Q0[0][0] - gw, Q0[0][1]], [Q0[0][0] + gw * 0.4, Q0[0][1]], [Q0[3][0] + gw * 0.4, Q0[3][1]], [Q0[3][0] - gw, Q0[3][1]]]) + polyD([[Q0[1][0] - gw * 0.4, Q0[1][1]], [Q0[1][0] + gw, Q0[1][1]], [Q0[2][0] + gw, Q0[2][1]], [Q0[2][0] - gw * 0.4, Q0[2][1]]]));
        const vis = c > 0.005;
        E.panelBody.setAttribute("d", vis ? `M${P2(tl)} L${P2(tr)} L${P2(rb)} Q${P2(mid)} ${P2(lb)} Z` : "M0,0");
        let d1 = "", d2 = ""; const n = Math.max(4, Math.round(E.Hq / 22));
        for (let i = 1; i <= n * 2; i++) { const u = c - i / n; if (u <= 0.002) break; const p = L(u), q = R(u), m2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + bg * (u / Math.max(0.01, c))]; d1 += `M${P2(p)} Q${P2(m2)} ${P2(q)} `; const off = E.lw * 1.4; d2 += `M${P2([p[0], p[1] + off])} Q${P2([m2[0], m2[1] + off])} ${P2([q[0], q[1] + off])} `; }
        E.slatsD.setAttribute("d", vis ? d1 || "M0,0" : "M0,0"); E.slatsL.setAttribute("d", vis ? d2 || "M0,0" : "M0,0");
        const rh = E.Hq * 0.035, lbT = [lb[0], lb[1] - rh], rbT = [rb[0], rb[1] - rh], midT = [mid[0], mid[1] - rh];
        E.rail.setAttribute("d", vis ? `M${P2(lbT)} Q${P2(midT)} ${P2(rbT)} L${P2(rb)} Q${P2(mid)} ${P2(lb)} Z` : "M0,0");
        E.lip.setAttribute("d", vis ? `M${P2(lb)} Q${P2(mid)} ${P2(rb)}` : "M0,0");
      }
      if (E.pg) {
        const P = o.panel || {}, pu = P.u ?? 0.5, pv = P.v ?? 0.42, pw = P.w ?? 0.16, ph = P.h ?? 0.11, vc = c - pv; // the panel's middle in opening units
        const vis = vc - ph / 2 > 0.01;
        E.pg.setAttribute("opacity", vis ? 1 : 0);
        if (vis) {
          const q = [bilin(Q, pu - pw / 2, vc - ph / 2), bilin(Q, pu + pw / 2, vc - ph / 2), bilin(Q, pu + pw / 2, vc + ph / 2), bilin(Q, pu - pw / 2, vc + ph / 2)];
          E.glass.setAttribute("d", polyD(q)); E.cp.setAttribute("d", polyD(q)); E.frame.setAttribute("d", polyD(q));
          E.sheen.setAttribute("d", polyD([bilin(Q, pu - pw * 0.3, vc - ph / 2), bilin(Q, pu - pw * 0.12, vc - ph / 2), bilin(Q, pu - pw * 0.34, vc + ph / 2), bilin(Q, pu - pw * 0.5, vc + ph / 2)]));
          const B = o.behind || {}, pwPx = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), sc = pwPx / 60, sunk = B.sit != null ? smooth(seg(t, B.sit, B.sit + 2.5)) : 0, ham = inRanges(o.hammer, t);
          E.F.forEach((F, i) => {
            const shown = t >= (B.at ?? -1e9);
            const p = bilin(Q, pu - pw / 2 + pw * F.u, vc - ph / 2 + ph * (F.v + sunk * (0.55 + 0.15 * i) + 0.03 * Math.sin(t * 1.7 + F.ph)));
            const slap = ham ? Math.max(0, Math.sin(t * 9 + F.ph * 3)) : 0;
            F.G.setAttribute("transform", `translate(${P2(p)}) scale(${f1(sc * (1 + 0.04 * slap))})`); F.G.setAttribute("opacity", shown ? 1 : 0);
            F.palm.setAttribute("opacity", sunk > 0.5 ? 0 : 1); F.palm.setAttribute("transform", `translate(${f1(F.side < 0 ? -26 : 0)},${f1(-6 * slap)})`);
          });
        }
      }
      if (E.marks) { // thud marks spread over the visible curtain
        E.marks.ts.forEach((b) => { const uu = clamp(c - b.k[1] * c, 0.03, Math.max(0.03, c - 0.04)); b.p = bilin(Q, 0.12 + 0.76 * b.k[0], uu); });
        drawThuds(E.marks, { size: E.Hq * 0.1 }, t, on && c > 0.08);
      }
    }
    OBJ.shutter = { make: (g, o) => makeShutter(g, o), draw: (E, o, t, on, S) => drawShutter(E, o, t, on, S),
      point(E, o, name, t, S) { const Q = shutterQuad(o, S), c = 1 - clamp(kv(o.open, t, 0), 0, 1), P = o.panel || {}; if (name === "bottom") return bilin(Q, 0.5, c); if (name === "switch") return bilin(Q, 1.12, 0.55); return bilin(Q, P.u ?? 0.5, c - (P.v ?? 0.42)); } };

    // ---------------------------------------------------------------- chain_winch: the shutter's manual chain winch on the wall
    // { type: "chain_winch", x, y (the gearbox's middle on the wall), bottom (y of the chain loop's bottom ≈ waist height), s? (px per
    //   rig unit; default 0.6 × the plate scale at `bottom`), wind?: [[t0, t1]] | [[t0, t1, dir]] (someone hauls the chain: the gears
    //   and the chain run; dir 1 = the shutter goes UP), speed? (90), side? (1: the chain sprocket on the right of the gearbox), color?
    //   } — a grey gearbox plate with four bolts, a big toothed wheel + a small pinion turning, the shaft up to the drum, and the hand
    //   chain (the E025 `hand_chain`) hanging in a loop. Drawn behind the actors. `grip: { obj: "<id>", hand }` puts a hand on the
    //   front strand (point `grip`); hand-over-hand = alternate the `pull` pose / IK on the beat of `wind`.
    function makeWinch(g, o) {
      const S = o._stage, s = o.s || scaleAt(S.plate, o.bottom) * 0.6, E = { G: el("g", {}, g), s }, side = o.side ?? 1, lw = Math.max(1, 2.2 * s);
      E.chainO = { x: o.x + side * 30 * s, top: o.y + 2 * s, bottom: o.bottom, s, haul: o.wind || [], speed: o.speed ?? 90, color: o.chainColor };
      pth(E.G, `M${f1(o.x - side * 18 * s)},${f1(o.y - 60 * s)} L${f1(o.x - side * 18 * s)},${f1(o.y - 22 * s)}`, null, 0, { stroke: INK, "stroke-width": f1(9 * s) });
      pth(E.G, `M${f1(o.x - side * 18 * s)},${f1(o.y - 60 * s)} L${f1(o.x - side * 18 * s)},${f1(o.y - 22 * s)}`, null, 0, { stroke: "#8b9399", "stroke-width": f1(5 * s) });
      el("rect", { x: f1(o.x - 34 * s), y: f1(o.y - 26 * s), width: f1(68 * s), height: f1(50 * s), rx: f1(5 * s), fill: o.color || "#5b646b", stroke: INK, "stroke-width": f1(lw * 1.3) }, E.G);
      pth(E.G, [[-28, -20], [28, -20], [28, 18], [-28, 18]].map(([a, b]) => circ(o.x + a * s, o.y + b * s, 2.4 * s)).join(""), "#9aa1a7", lw * 0.6);
      pth(E.G, `M${f1(o.x - 31 * s)},${f1(o.y - 23 * s)} L${f1(o.x + 31 * s)},${f1(o.y - 23 * s)}`, null, 0, { stroke: "#8f989f", "stroke-width": f1(lw) });
      const gear = (r, teeth) => { let d = ""; for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * 6.283, a2 = ((i + 1) / (teeth * 2)) * 6.283, rr = i % 2 ? r : r * 1.16; d += `${i ? "L" : "M"}${f1(Math.cos(a) * rr)},${f1(Math.sin(a) * rr)} L${f1(Math.cos(a2) * rr)},${f1(Math.sin(a2) * rr)} `; } return d + "Z"; };
      E.big = el("g", {}, E.G); pth(E.big, gear(15, 14), "#9aa2a8", lw); pth(E.big, circ(0, 0, 10), "#7d858c", lw * 0.7); pth(E.big, "M-10,0 L10,0 M0,-10 L0,10", null, 0, { stroke: "#5b6369", "stroke-width": f1(2.4) }); pth(E.big, circ(0, 0, 3.4), "#c9cdd1", lw * 0.6);
      E.small = el("g", {}, E.G); pth(E.small, gear(6.5, 7), "#b8bec3", lw * 0.8); pth(E.small, circ(0, 0, 2.2), "#5b6369", 0);
      E.chainG = el("g", {}, E.G); E.chain = OBJ.hand_chain.make(E.chainG, E.chainO);
      E.lw = lw; return E;
    }
    function drawWinch(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const s = E.s; let run = 0; for (const [a, b, dir] of o.wind || []) if (t > a) run += (Math.min(t, b) - a) * (dir ?? 1);
      const ang = run * (o.speed ?? 90) * 0.9; // deg
      E.big.setAttribute("transform", `translate(${f1(o.x - (o.side ?? 1) * 6 * s)},${f1(o.y)}) scale(${s.toFixed(3)}) rotate(${f1(ang)})`);
      E.small.setAttribute("transform", `translate(${f1(o.x + (o.side ?? 1) * 16 * s)},${f1(o.y - 4 * s)}) scale(${s.toFixed(3)}) rotate(${f1(-ang * 2.2)})`);
      OBJ.hand_chain.draw(E.chain, E.chainO, t, on, S);
    }
    OBJ.chain_winch = { make: (g, o) => makeWinch(g, o), draw: (E, o, t, on, S) => drawWinch(E, o, t, on, S),
      gripPt: (o, t, S) => { const s = o.s || scaleAt(S.plate, o.bottom) * 0.6, cx = o.x + (o.side ?? 1) * 30 * s; return [cx - 16 * s * 0.9, lerp(o.y, o.bottom, 0.72)]; },
      point(E, o, name, t, S) { const s = o.s || scaleAt(S.plate, o.bottom) * 0.6, cx = o.x + (o.side ?? 1) * 30 * s; return name === "box" ? [o.x, o.y] : [cx - 16 * s * 0.9, lerp(o.y, o.bottom, 0.72)]; } };

    // ---------------------------------------------------------------- floodlights: roof floodlight heads on poles
    // { type: "floodlights", heads: [[x, y], …] (the lamp faces' middles) | x, y, n?, gap? (a row), ground?: y (poles down to it; a pole
    //   per head) | poles: false, size? (px: lamp face width, 58), aim?: [x, y] (where every cone points) | angle? (deg from straight
    //   down, + toward +x; 25), len? (px, 620), spread? (deg, 30), lit?: true (static on), keys?: [[t, 0|1]] (switch on / off), flashes?:
    //   { at, n? (5), on? (0.3), off? (0.3) } (Hugo's five flashes), color? ("#fff3d2"), pool?: true (a lit patch where each cone lands),
    //   haze? (0.2: the cone strength), front?: false } — steel heads (housing, bright face, a yoke) on tall grey poles; the cones and
    //   the pools are soft light over the plate (under the figures). Off = dark glass, no cone.
    function floodHeads(o) { if (o.heads) return o.heads; const n = o.n ?? 3; return Array.from({ length: n }, (_, i) => [o.x + i * (o.gap ?? 260), o.y]); }
    function makeFloodlights(g, o) { // own name: a second makeFlood would replace the flood wash maker above (hoisting)
      const E = { G: el("g", {}, g), H: [] }, sz = o.size || 58, col = o.color || "#fff3d2", lw = Math.max(1.2, sz / 14);
      E.coneG = el("g", {}, E.G); E.poolG = el("g", {}, E.G); E.hg = el("g", {}, E.G);
      floodHeads(o).forEach(([x, y], i) => {
        const aim = o.aim || [x + Math.tan(((o.angle ?? 25) * D2R)) * (o.len ?? 620), y + (o.len ?? 620)], a = Math.atan2(aim[1] - y, aim[0] - x), L = Math.min(o.len ?? 9999, Math.hypot(aim[0] - x, aim[1] - y)), sp = ((o.spread ?? 30) / 2) * D2R;
        const gid = id27("lg"), lg = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: f1(x), y1: f1(y), x2: f1(x + Math.cos(a) * L), y2: f1(y + Math.sin(a) * L) }, el("defs", {}, E.G));
        el("stop", { offset: 0, "stop-color": col, "stop-opacity": 0.75 }, lg); el("stop", { offset: 0.6, "stop-color": col, "stop-opacity": 0.22 }, lg); el("stop", { offset: 1, "stop-color": col, "stop-opacity": 0 }, lg);
        const p1 = [x + Math.cos(a - sp) * L, y + Math.sin(a - sp) * L], p2 = [x + Math.cos(a + sp) * L, y + Math.sin(a + sp) * L], n0 = [-Math.sin(a) * sz * 0.45, Math.cos(a) * sz * 0.45];
        const cone = el("path", { fill: `url(#${gid})`, opacity: 0 }, E.coneG);
        cone.setAttribute("d", `M${P2([x - n0[0], y - n0[1]])} L${P2(p1)} Q${P2([x + Math.cos(a) * L * 1.04, y + Math.sin(a) * L * 1.04])} ${P2(p2)} L${P2([x + n0[0], y + n0[1]])} Z`);
        const end = [x + Math.cos(a) * L * 0.95, y + Math.sin(a) * L * 0.95], pr = L * Math.tan(sp) * 1.1;
        const pool = el("ellipse", { cx: f1(end[0]), cy: f1(end[1]), rx: f1(pr), ry: f1(pr * 0.32), fill: radG(E.G, col, 0.7), opacity: 0 }, E.poolG);
        const HG = el("g", { transform: `translate(${f1(x)},${f1(y)})` }, E.hg);
        if (o.poles !== false && o.ground != null) { pth(HG, `M0,${f1(sz * 0.3)} L0,${f1(o.ground - y)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 3.2) }); pth(HG, `M0,${f1(sz * 0.3)} L0,${f1(o.ground - y)}`, null, 0, { stroke: "#6c757c", "stroke-width": f1(lw * 1.6) }); pth(HG, `M${f1(-sz * 0.3)},${f1(o.ground - y)} L${f1(sz * 0.3)},${f1(o.ground - y)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2) }); }
        pth(HG, `M${f1(-sz * 0.62)},${f1(-sz * 0.1)} L${f1(-sz * 0.62)},${f1(sz * 0.32)} L${f1(sz * 0.62)},${f1(sz * 0.32)} L${f1(sz * 0.62)},${f1(-sz * 0.1)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.4) }); // the yoke
        pth(HG, `M${f1(-sz * 0.62)},${f1(-sz * 0.1)} L${f1(-sz * 0.62)},${f1(sz * 0.32)} L${f1(sz * 0.62)},${f1(sz * 0.32)} L${f1(sz * 0.62)},${f1(-sz * 0.1)}`, null, 0, { stroke: "#7c858c", "stroke-width": f1(lw * 1.1) });
        const box = el("g", { transform: `rotate(${f1(a / D2R - 90)})` }, HG);
        pth(box, polyD([[-sz * 0.55, -sz * 0.42], [sz * 0.55, -sz * 0.42], [sz * 0.5, sz * 0.18], [-sz * 0.5, sz * 0.18]]), "#3c4247", lw * 1.2);
        pth(box, `M${f1(-sz * 0.35)},${f1(-sz * 0.42)} L${f1(-sz * 0.35)},${f1(-sz * 0.6)} M0,${f1(-sz * 0.42)} L0,${f1(-sz * 0.6)} M${f1(sz * 0.35)},${f1(-sz * 0.42)} L${f1(sz * 0.35)},${f1(-sz * 0.6)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 1.4) }); // cooling fins
        const face = pth(box, polyD([[-sz * 0.5, sz * 0.12], [sz * 0.5, sz * 0.12], [sz * 0.44, sz * 0.32], [-sz * 0.44, sz * 0.32]]), "#4c565e", lw);
        const halo = el("circle", { cx: 0, cy: f1(sz * 0.3), r: f1(sz * 1.6), fill: radG(box, col, 0.9), opacity: 0 }, box);
        E.H.push({ cone, pool, face, halo, ph: i * 0.07 });
      });
      return E;
    }
    function floodOn(o, t, i) {
      if (o.flashes) { const [k] = flashK(t - (i || 0) * 0.02, o.flashes, { n: 5, on: 0.3, off: 0.3 }); return k; }
      if (o.keys) return kv(o.keys, t, 0) > 0.5 ? 1 : 0;
      return o.lit === false ? 0 : 1;
    }
    function drawFloodlights(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const hz = o.haze ?? 0.2;
      E.H.forEach((H, i) => { const k = floodOn(o, t, i); H.cone.setAttribute("opacity", (k * hz * 2.4).toFixed(3)); H.pool.setAttribute("opacity", o.pool === false ? 0 : (k * 0.55).toFixed(3)); H.face.setAttribute("fill", k > 0.4 ? "#fffdf2" : "#4c565e"); H.halo.setAttribute("opacity", (k * 0.95).toFixed(3)); });
    }
    OBJ.floodlights = { make: (g, o) => makeFloodlights(g, o), draw: (E, o, t, on) => drawFloodlights(E, o, t, on) };

    // ---------------------------------------------------------------- blink_lights / car_alarm
    // { type: "blink_lights", points: [[x, y] | [x, y, color]], color? ("#ffae22" amber), rate? (blinks/s, 1.5), duty? (0.5), size? (px,
    //   12), pattern?: "together" | "alternate" (odd/even points swap) | "alarm" (fast double flash, 2.4/s) | "chase", halo? (× size, 4),
    //   ring?: [x, y] (sound arcs: the alarm's wail), ringScale?, at, until } — little lamps that blink on the beat (indicators, hazard
    //   lights, a beacon); the lamp itself is a bright dot with a white core + soft halo, dark between blinks (the painted lamp shows).
    //   `car_alarm` = the same with pattern "alarm" and the sound arcs on (ring defaults to the points' middle, a little above).
    function makeBlink(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g), P: [] }, sz = o.size || 12;
      (o.points || []).forEach((p) => { const c = p[2] || o.color || "#ffae22"; E.P.push({ x: p[0], y: p[1], halo: el("circle", { cx: f1(p[0]), cy: f1(p[1]), r: f1(sz * (o.halo ?? 4)), fill: radG(E.G, c, 0.85), opacity: 0 }, E.G), dot: el("circle", { cx: f1(p[0]), cy: f1(p[1]), r: f1(sz * 0.5), fill: c, opacity: 0 }, E.G), core: el("circle", { cx: f1(p[0]), cy: f1(p[1]), r: f1(sz * 0.24), fill: "#fffbe8", opacity: 0 }, E.G) }); });
      if (o.ring || o._alarm) { const pts = o.points || [[0, 0]], c = o.ring || [pts.reduce((a, p) => a + p[0], 0) / pts.length, Math.min(...pts.map((p) => p[1])) - sz * 3]; E.rc = c; E.rings = OBJ.ringwaves.make(el("g", {}, E.G), { color: o.ringColor || "#fff3c4" }); }
      return E;
    }
    function blinkK(o, t, i) {
      const a = o.at || 0, tt = t - a, pat = o.pattern || (o._alarm ? "alarm" : "together");
      if (pat === "alarm") { const c = (tt * (o.rate ?? 1.2)) % 1; return c < 0.16 || (c > 0.3 && c < 0.46) ? 1 : 0; }
      const r = o.rate ?? 1.5, c = (tt * r + (pat === "alternate" && i % 2 ? 0.5 : 0) + (pat === "chase" ? i * 0.15 : 0)) % 1;
      return c < (o.duty ?? 0.5) ? 1 : 0;
    }
    function drawBlink(E, o, t, on) {
      E.P.forEach((P, i) => { const k = on ? blinkK(o, t, i) : 0; P.halo.setAttribute("opacity", (0.9 * k).toFixed(2)); P.dot.setAttribute("opacity", k); P.core.setAttribute("opacity", k); });
      if (E.rings) OBJ.ringwaves.draw(E.rings, { x: E.rc[0], y: E.rc[1], scale: o.ringScale || 1, period: 0.5 }, t, on);
    }
    OBJ.blink_lights = { make: (g, o) => makeBlink(g, o), draw: (E, o, t, on) => drawBlink(E, o, t, on) };
    OBJ.car_alarm = { make: (g, o) => { o._alarm = true; return makeBlink(g, o); }, draw: (E, o, t, on) => drawBlink(E, o, t, on) };

    // ---------------------------------------------------------------- launch_film: the house-sized screen above the launch stage
    // { type: "launch_film", quad: [tl, tr, bl] (as `screen`: the picture's corners on the plate), h? (local height for a 400-wide
    //   picture, 225 = 16:9), at? (film time 0 = the shot's `at`), t0? (film seconds already run at `at`), loop? (s, 9: the wide lap
    //   then the close pass), scene?: "cut" (wide → close → wide …) | "wide" | "close", text?: ["Tonight.", "Ridge Park.", "Two a.m."],
    //   textAt?: [t…] (shot times each line appears; default at + 1.2 / 2.0 / 2.8), textPos?: "left" | "bottom" | "center" (stacked mid-screen), glow? (0.16: the
    //   screen's light on the stage round it), flicker?, off?: t (the screen dies) } — a dark hill under a night sky, a pale circuit
    //   ribbon round it with a hairpin, a WHITE single-seat car (open cockpit, wings, big black wheels; no text, no numbers) running
    //   the lap with its light trail; the close pass is the car side-on at speed over a streaking track. The words are code text in
    //   League Gothic, white with a dark shadow.
    function filmCar(G, lw) { // side view, facing +x, origin = between the wheels on the ground, ≈ 64 × 16 local units
      pth(G, "M-31,-13 L-22,-13 L-22,-10 L-31,-10 Z M-26,-10 L-26,-5", "#f4f4ee", lw); // rear wing + post
      pth(G, "M-30,-4 C-30,-7 -27,-8 -22,-8 L-11,-8 C-8,-8 -6,-12 -2,-12 L3,-12 C6,-12 7,-9 9,-8 L22,-6.5 C27,-6 31,-5 33,-3 L33,-1.5 L-30,-1.5 Z", "#f4f4ee", lw);
      pth(G, "M-4,-8.4 C-3,-11.4 4,-11.6 6.5,-8.4 Z", "#15171a", lw * 0.6); // the open cockpit
      pth(G, "M-3,-12 C-1,-15 4,-15 6,-12", null, 0, { stroke: INK, "stroke-width": lw }); // the halo bar over the cockpit
      pth(G, "M27,-0.5 L36,-0.5 L36,1.2 L27,1.2 Z", "#f4f4ee", lw * 0.8); // front wing
      pth(G, "M-14,-7 L2,-7", null, 0, { stroke: "#c9ccd0", "stroke-width": lw * 0.7 });
      return [el("g", {}, G), el("g", {}, G)].map((W, i) => { W.setAttribute("transform", `translate(${i ? 22 : -20},-4.5)`); pth(W, circ(0, 0, 5.4), "#111214", lw); pth(W, circ(0, 0, 3), "#2b2e33", lw * 0.5); pth(W, circ(0, 0, 1.2), "#9aa1a8", 0); pth(W, "M0,-3 L0,-1.6", null, 0, { stroke: "#6b7178", "stroke-width": lw * 0.6 }); return W; });
    }
    const filmLap = (u) => { const a = u * 6.283; return [212 + 136 * Math.cos(a) + 30 * Math.cos(2 * a) + 9 * Math.cos(3 * a), 146 + 36 * Math.sin(a) + 16 * Math.sin(2 * a) - 9 * Math.cos(3 * a)]; };
    function makeFilm(g, o, id) {
      const W = 400, Hh = o.h || 225, [p0, p1, p3] = o.quad;
      const M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]];
      const G = el("g", { opacity: 0, transform: `matrix(${M.map((v) => v.toFixed(4)).join(",")})` }, g), E = { G, Hh };
      E.glow = el("rect", { x: -70, y: -60, width: W + 140, height: Hh + 120, rx: 60, fill: radG(G, "#cfe0ff", 1), opacity: 0 }, G);
      const cid = id27("fc"), cp = el("clipPath", { id: cid }, el("defs", {}, G)); el("rect", { x: 0, y: 0, width: W, height: Hh }, cp);
      const C = el("g", { "clip-path": `url(#${cid})` }, G);
      // scene A: the hill circuit at night
      E.A = el("g", {}, C);
      const sky = id27("sk"), lg = el("linearGradient", { id: sky, x1: 0, y1: 0, x2: 0, y2: 1 }, el("defs", {}, E.A)); el("stop", { offset: 0, "stop-color": "#060a16" }, lg); el("stop", { offset: 1, "stop-color": "#1b2440" }, lg);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: `url(#${sky})` }, E.A);
      const r = rng(hash("e27film")); let st = ""; for (let i = 0; i < 26; i++) st += circ(r() * W, r() * Hh * 0.45, 0.6 + r() * 0.9); pth(E.A, st, "#dfe6ff", 0, { opacity: 0.7 });
      pth(E.A, `M0,${f1(Hh * 0.6)} C60,${f1(Hh * 0.5)} 120,${f1(Hh * 0.34)} 210,${f1(Hh * 0.3)} C290,${f1(Hh * 0.28)} 350,${f1(Hh * 0.46)} 400,${f1(Hh * 0.56)} L400,${f1(Hh)} L0,${f1(Hh)} Z`, "#101828", 3, { stroke: "#4d5d80" });
      pth(E.A, `M20,${f1(Hh * 0.6)} C90,${f1(Hh * 0.46)} 150,${f1(Hh * 0.36)} 210,${f1(Hh * 0.335)}`, null, 0, { stroke: "#6d7fa6", "stroke-width": 1.2, opacity: 0.7 });
      pth(E.A, `M0,${f1(Hh * 0.82)} C100,${f1(Hh * 0.74)} 300,${f1(Hh * 0.76)} 400,${f1(Hh * 0.86)} L400,${f1(Hh)} L0,${f1(Hh)} Z`, "#05070c", 0);
      let d = ""; for (let i = 0; i <= 120; i++) { const p = filmLap(i / 120); d += `${i ? "L" : "M"}${f1(p[0])},${f1(p[1] * Hh / 225)} `; }
      pth(E.A, d + "Z", null, 0, { stroke: "#000", "stroke-width": 9 }); pth(E.A, d + "Z", null, 0, { stroke: "#4a5468", "stroke-width": 5.5 }); pth(E.A, d + "Z", null, 0, { stroke: "#7d889e", "stroke-width": 0.9, "stroke-dasharray": "5 7" });
      E.trail = Array.from({ length: 14 }, () => pth(E.A, "M0,0", null, 0, { stroke: "#ff5a3a", "stroke-linecap": "round", opacity: 0 }));
      E.beamA = pth(E.A, "M0,0", "#fff6d0", 0, { opacity: 0.45 }); E.patchA = el("ellipse", { rx: 16, ry: 5, fill: radG(E.A, "#fff6d0", 0.9), opacity: 0.8 }, E.A);
      E.carA = el("g", {}, E.A); E.wA = filmCar(E.carA, 2.2);
      // scene B: the close pass
      E.B = el("g", {}, C);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: `url(#${sky})` }, E.B);
      pth(E.B, `M0,${f1(Hh * 0.55)} C80,${f1(Hh * 0.45)} 200,${f1(Hh * 0.5)} 400,${f1(Hh * 0.42)} L400,${f1(Hh * 0.7)} L0,${f1(Hh * 0.7)} Z`, "#0b0f18", 0);
      el("rect", { x: 0, y: f1(Hh * 0.68), width: W, height: f1(Hh * 0.32), fill: "#1e222a" }, E.B);
      pth(E.B, `M0,${f1(Hh * 0.68)} L400,${f1(Hh * 0.68)}`, null, 0, { stroke: "#8a93a3", "stroke-width": 2.2 });
      E.streaks = Array.from({ length: 14 }, (_, i) => ({ e: pth(E.B, "M0,0", null, 0, { stroke: i % 3 ? "#5b6476" : "#c9d1de", "stroke-width": i % 3 ? 1.6 : 1, opacity: 0.8 }), y: Hh * (0.72 + 0.26 * ((i * 0.37) % 1)), l: 30 + ((i * 53) % 60), ph: (i * 0.29) % 1 }));
      E.blur = pth(E.B, "M0,0", "#f4f4ee", 0, { opacity: 0.25 });
      E.carB = el("g", {}, E.B); E.wB = filmCar(E.carB, 0.9);
      // the words
      E.tx = (o.text || ["Tonight.", "Ridge Park.", "Two a.m."]).map((s, i) => { const bottom = o.textPos === "bottom", mid = o.textPos === "center", tt = el("text", { x: bottom || mid ? W / 2 : 22, y: bottom ? Hh * 0.88 : mid ? Hh * 0.5 - 6 + i * 38 : 44 + i * 40, "font-family": "League Gothic, Impact, sans-serif", "font-size": bottom ? 30 : 34, "letter-spacing": 1.5, fill: "#ffffff", stroke: "#000", "stroke-width": 4, "paint-order": "stroke", "text-anchor": bottom || mid ? "middle" : "start", opacity: 0 }, C); tt.textContent = s; return tt; }); // textPos "center": the lines stacked in the middle (a camera that pans across the screen keeps them in frame)
      for (let y = 0; y < Hh; y += 5) el("rect", { x: 0, y, width: W, height: 1.6, fill: "#000", opacity: 0.1 }, C);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "none", stroke: "#0b0b0c", "stroke-width": 7, rx: 2 }, G);
      E.W = W; return E;
    }
    function drawFilm(E, o, t, on) {
      const dead = o.off != null && t >= o.off, fl = o.flicker ? (Math.sin(t * 41) > 0.92 ? 0.6 : 1) : 1;
      E.G.setAttribute("opacity", on && !dead ? fl : 0); if (!on || dead) return;
      const ft = t - (o.at || 0) + (o.t0 || 0), loop = o.loop ?? 9, sc = o.scene || "cut", lu = ((ft % loop) + loop) % loop / loop, Hh = E.Hh, W = E.W;
      const close = sc === "close" || (sc === "cut" && lu > 0.62);
      E.A.setAttribute("opacity", close ? 0 : 1); E.B.setAttribute("opacity", close ? 1 : 0);
      E.glow.setAttribute("opacity", ((o.glow ?? 0.16) * (close ? 1.2 : 0.9)).toFixed(3));
      if (!close) {
        const lapT = 3.2, u = ((ft / lapT) % 1 + 1) % 1, p = filmLap(u), q = filmLap((u + 0.004) % 1), ys = Hh / 225, dirx = q[0] >= p[0] ? 1 : -1;
        const depth = 0.55 + 0.4 * clamp((p[1] - 105) / 85, 0, 1), ang = Math.atan2((q[1] - p[1]) * ys, Math.abs(q[0] - p[0]) + 1e-3) / D2R * 0.6;
        E.carA.setAttribute("transform", `translate(${f1(p[0])},${f1(p[1] * ys)}) scale(${f1(dirx * depth)},${f1(depth)}) rotate(${f1(dirx * ang)})`);
        E.trail.forEach((e, i) => { const a = filmLap(((u - 0.01 * (i + 1)) % 1 + 1) % 1), b = filmLap(((u - 0.01 * i) % 1 + 1) % 1); e.setAttribute("d", `M${f1(a[0])},${f1(a[1] * ys - 3)} L${f1(b[0])},${f1(b[1] * ys - 3)}`); e.setAttribute("stroke-width", f1(3 * (1 - i / 14))); e.setAttribute("opacity", (0.85 * (1 - i / 14)).toFixed(3)); });
        const hb = [p[0] + dirx * 33 * depth, p[1] * ys - 4 * depth]; E.beamA.setAttribute("d", `M${P2(hb)} L${P2([hb[0] + dirx * 80 * depth, hb[1] - 12 * depth])} L${P2([hb[0] + dirx * 80 * depth, hb[1] + 10 * depth])} Z`); E.patchA.setAttribute("cx", f1(hb[0] + dirx * 70 * depth)); E.patchA.setAttribute("cy", f1(hb[1] + 3 * depth)); E.patchA.setAttribute("rx", f1(22 * depth));
        E.wA.forEach((w2, i) => w2.setAttribute("transform", `translate(${i ? 22 : -20},-4.5) rotate(${f1(ft * 900)})`));
      } else {
        const bu = sc === "close" ? ((ft / 2.2) % 1) : (lu - 0.62) / 0.38, x = lerp(-90, W + 90, bu), y = Hh * 0.7, k = 2.6;
        E.carB.setAttribute("transform", `translate(${f1(x)},${f1(y)}) scale(${k})`);
        E.wB.forEach((w2, i) => w2.setAttribute("transform", `translate(${i ? 22 : -20},-4.5) rotate(${f1(ft * 1600)})`));
        E.blur.setAttribute("d", `M${f1(x - 32 * k)},${f1(y - 12 * k)} L${f1(x - 160 * k)},${f1(y - 8 * k)} L${f1(x - 160 * k)},${f1(y - 2 * k)} L${f1(x - 32 * k)},${f1(y - 1.5 * k)} Z`);
        E.streaks.forEach((s) => { const xx = W + 60 - ((ft * 900 * (0.6 + s.ph) + s.ph * W) % (W + 160)); s.e.setAttribute("d", `M${f1(xx)},${f1(s.y)} L${f1(xx + s.l)},${f1(s.y)}`); });
      }
      const ta = o.textAt || [(o.at || 0) + 1.2, (o.at || 0) + 2.0, (o.at || 0) + 2.8];
      E.tx.forEach((tt, i) => { const u = smooth(seg(t, ta[i] ?? 1e9, (ta[i] ?? 1e9) + 0.35)); tt.setAttribute("opacity", u.toFixed(3)); if (o.textPos === "bottom") tt.setAttribute("opacity", (i === E.tx.filter((_, j) => t >= (ta[j] ?? 1e9)).length - 1 ? u : 0).toFixed(3)); });
    }
    OBJ.launch_film = { make: (g, o, id) => makeFilm(g, o, id), draw: (E, o, t, on) => drawFilm(E, o, t, on) };

    // ---------------------------------------------------------------- mirror_flash / window_flash: the Day 60 signal
    // { type: "mirror_flash", x, y | follow: "<actor>" (+ hand? (1), dx?, dy?: px from the hand) (where the glass is), to?: [x, y] (the
    //   target: a long beam with sparkles runs to it on every flash), n? (5), at, on? (0.35), off? (0.35), times?: [t…], size? (px, 46),
    //   mirror?: "wing" | "hand" | false (draw the mirror glass at the point: a wing mirror's black housing + silver glass, or a round
    //   hand mirror; false when the rig prop draws it), angle? (deg: the glass's tilt), color? } — each flash: a white star + halo at
    //   the glass, a thin bright beam toward `to`. Drawn in front.
    // { type: "window_flash", x, y (the far window's middle), w? (px, 18), h? (13), n? (5), at, on? (0.35), off? (0.35), times?, color?
    //   ("#fff1b8"), halo? (px, 70), board?: { at, dir? (1) } (a dark board covering it comes away first and drops), frame?: true }
    //   — a small window that flashes back n times (a light behind it), seen far away; dark (or boarded) otherwise.
    function makeMirrorFlash(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, sz = o.size || 46, c = o.color || "#fffbe6";
      E.beamG = el("g", {}, E.G); E.beam = pth(E.beamG, "M0,0", "#fff6d8", 0, { opacity: 0 }); E.beam2 = pth(E.beamG, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": 2, opacity: 0 });
      E.sp = Array.from({ length: 4 }, () => pth(E.beamG, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": 2, opacity: 0 }));
      E.mir = el("g", {}, E.G);
      if (o.mirror === "wing") { pth(E.mir, "M-15,-9 C-15,-13 -10,-14 0,-14 C11,-14 16,-11 16,-4 C16,5 10,10 -2,10 C-11,10 -15,6 -15,0 Z", "#18191b", 2.6); pth(E.mir, "M-11,-7 C-11,-10 -7,-10 0,-10 C9,-10 12,-8 12,-3 C12,3 8,6 -1,6 C-8,6 -11,3 -11,-1 Z", "#cdd7de", 1.6); pth(E.mir, "M-7,-6 L2,-9", null, 0, { stroke: "#ffffff", "stroke-width": 1.6 }); }
      else if (o.mirror === "hand") { pth(E.mir, "M0,9 L0,24", null, 0, { stroke: INK, "stroke-width": 6 }); pth(E.mir, "M0,9 L0,24", null, 0, { stroke: "#8a5a32", "stroke-width": 3 }); pth(E.mir, circ(0, 0, 10), "#cdd7de", 2.6); pth(E.mir, "M-5,-4 L1,-7", null, 0, { stroke: "#ffffff", "stroke-width": 1.6 }); }
      E.halo = el("circle", { r: f1(sz), fill: radG(E.G, c, 0.95), opacity: 0 }, E.G);
      E.rays = pth(E.G, "M0,0", null, 0, { stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 });
      E.core = el("circle", { r: f1(sz * 0.16), fill: "#ffffff", opacity: 0 }, E.G);
      return E;
    }
    function drawMirrorFlash(E, o, t, on, S) {
      let p = [o.x, o.y];
      if (o.follow) { const A = S.actors[o.follow]; const h = A && A.handPx && A.handPx[o.hand ?? 1]; if (h) p = [h[0] + (o.dx || 0), h[1] + (o.dy || 0)]; }
      const sz = o.size || 46, [k] = on ? flashK(t, o, { n: 5, on: 0.35, off: 0.35 }) : [0];
      E.mir.setAttribute("transform", `translate(${P2(p)}) rotate(${f1(o.angle || 0)}) scale(${f1(sz / 46 * (o.mirrorScale || 1))})`); E.mir.setAttribute("opacity", on ? 1 : 0);
      E.halo.setAttribute("cx", f1(p[0])); E.halo.setAttribute("cy", f1(p[1])); E.halo.setAttribute("opacity", (0.9 * k).toFixed(3)); E.halo.setAttribute("r", f1(sz * (0.6 + 0.6 * k)));
      E.core.setAttribute("cx", f1(p[0])); E.core.setAttribute("cy", f1(p[1])); E.core.setAttribute("opacity", k.toFixed(3));
      E.rays.setAttribute("d", star(p[0], p[1], sz * 0.12, sz * (0.5 + 0.7 * k), 8, 0.2 + t * 0.4)); E.rays.setAttribute("stroke-width", f1(sz * 0.07)); E.rays.setAttribute("opacity", k.toFixed(3));
      if (o.to && o.beam !== false && k > 0) {
        const q = o.to, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L], w0 = sz * 0.22;
        E.beam.setAttribute("d", `M${P2([p[0] + n[0] * w0, p[1] + n[1] * w0])} L${P2([q[0] + n[0] * 1.2, q[1] + n[1] * 1.2])} L${P2([q[0] - n[0] * 1.2, q[1] - n[1] * 1.2])} L${P2([p[0] - n[0] * w0, p[1] - n[1] * w0])} Z`); E.beam.setAttribute("opacity", (0.5 * k).toFixed(3));
        E.beam2.setAttribute("d", `M${P2(p)} L${P2(q)}`); E.beam2.setAttribute("opacity", (0.7 * k).toFixed(3));
        E.sp.forEach((e, i) => { const u = ((t * 1.3 + i / 4) % 1), c = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], r2 = sz * 0.18 * (1 - u * 0.6); e.setAttribute("d", star(c[0], c[1], 0, r2, 4, 0.78)); e.setAttribute("opacity", (k * (1 - u)).toFixed(3)); });
      } else { E.beam.setAttribute("opacity", 0); E.beam2.setAttribute("opacity", 0); E.sp.forEach((e) => e.setAttribute("opacity", 0)); }
    }
    OBJ.mirror_flash = { make: (g, o) => makeMirrorFlash(g, o), draw: (E, o, t, on, S) => drawMirrorFlash(E, o, t, on, S) };
    function makeWindowFlash(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, w = o.w || 18, h = o.h || 13, c = o.color || "#fff1b8", lw = Math.max(1, w / 9);
      E.halo = el("circle", { cx: f1(o.x), cy: f1(o.y), r: f1(o.halo || 70), fill: radG(E.G, c, 0.9), opacity: 0 }, E.G);
      E.win = el("rect", { x: f1(o.x - w / 2), y: f1(o.y - h / 2), width: f1(w), height: f1(h), fill: "#0e1218", stroke: o.frame === false ? "none" : INK, "stroke-width": f1(lw) }, E.G);
      E.rays = pth(E.G, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": f1(lw * 0.9), opacity: 0 });
      if (o.board) E.board = pth(E.G, polyD([[o.x - w * 0.62, o.y - h * 0.62], [o.x + w * 0.62, o.y - h * 0.5], [o.x + w * 0.62, o.y + h * 0.62], [o.x - w * 0.62, o.y + h * 0.55]]), "#3e2f22", lw);
      return E;
    }
    function drawWindowFlash(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const [k] = flashK(t, o, { n: 5, on: 0.35, off: 0.35 }), w = o.w || 18;
      E.win.setAttribute("fill", k > 0.3 ? o.color || "#fff1b8" : "#0e1218"); E.halo.setAttribute("opacity", (0.9 * k).toFixed(3));
      E.rays.setAttribute("d", star(o.x, o.y, w * 0.7, w * (1 + 1.4 * k), 8, 0.4)); E.rays.setAttribute("opacity", k.toFixed(3));
      if (E.board) { const B = o.board, u = clamp((t - B.at) / 0.9, 0, 1), dr = B.dir || 1; E.board.setAttribute("transform", u > 0 ? `translate(${f1(dr * 12 * u)},${f1(380 * u * u)}) rotate(${f1(dr * 160 * u)} ${f1(o.x)} ${f1(o.y)})` : ""); E.board.setAttribute("opacity", u >= 1 ? 0 : 1); }
    }
    OBJ.window_flash = { make: (g, o) => makeWindowFlash(g, o), draw: (E, o, t, on) => drawWindowFlash(E, o, t, on) };

    // ---------------------------------------------------------------- laser_measure: Nina's beam, dot and readout
    // { type: "laser_measure", from: [x, y] | { actor, hand?, dx?, dy? } (the measure's lens: the rig prop draws the measure itself),
    //   to: [x, y] | { obj, pt } (the dot), at, until?, readout?: "20.4 m" (code text), panel?: [x, y] (the readout's middle; default
    //   above `from`), count?: true (the digits roll for 0.6 s, then settle), sweep?: [[t, [x, y]], …] (the dot moves: aiming), color?
    //   ("#ff2a1f"), w? (px, 2.4), dot? (px, 7), size? (readout font px, 30) } — a thin red line with a soft glow, a red dot with a
    //   pulsing halo where it lands, a small dark display with red digits next to the measure. Drawn in front.
    function makeLaser(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, c = o.color || "#ff2a1f", sz = o.size || 30;
      E.glow = pth(E.G, "M0,0", null, 0, { stroke: c, "stroke-width": f1((o.w || 2.4) * 4), opacity: 0.25 }); E.line = pth(E.G, "M0,0", null, 0, { stroke: c, "stroke-width": f1(o.w || 2.4) }); E.core = pth(E.G, "M0,0", null, 0, { stroke: "#ffd6cf", "stroke-width": f1((o.w || 2.4) * 0.35) });
      E.halo = el("circle", { r: f1((o.dot || 7) * 3.4), fill: radG(E.G, c, 0.9) }, E.G); E.dot = el("circle", { r: f1(o.dot || 7), fill: c, stroke: "#ffe0d8", "stroke-width": 1.4 }, E.G);
      if (o.readout) { E.pan = el("g", {}, E.G); E.box = el("rect", { x: f1(-sz * 2.1), y: f1(-sz * 0.72), width: f1(sz * 4.2), height: f1(sz * 1.44), rx: f1(sz * 0.25), fill: "#141618", stroke: INK, "stroke-width": f1(sz * 0.12) }, E.pan); el("rect", { x: f1(-sz * 1.85), y: f1(-sz * 0.5), width: f1(sz * 3.7), height: f1(sz), rx: f1(sz * 0.12), fill: "#2a1210" }, E.pan); E.txt = el("text", { x: 0, y: f1(sz * 0.34), "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": f1(sz), fill: "#ff5a3a", "text-anchor": "middle" }, E.pan); E.txt.textContent = o.readout; }
      return E;
    }
    function drawLaser(E, o, t, on, S) {
      const p = ptOf(S, o.from, t), q0 = o.sweep ? null : ptOf(S, o.to, t); let q = q0;
      if (o.sweep) { const K = o.sweep; q = K[0][1]; for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { const nx = K[i + 1]; q = nx && t < nx[0] ? [lerp(K[i][1][0], nx[1][0], smooth(seg(t, K[i][0], nx[0]))), lerp(K[i][1][1], nx[1][1], smooth(seg(t, K[i][0], nx[0])))] : K[i][1]; } }
      const vis = on && p && q; E.G.setAttribute("opacity", vis ? 1 : 0); if (!vis) return;
      const u = smooth(seg(t, o.at || 0, (o.at || 0) + 0.14)), e = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], fl = 0.85 + 0.15 * Math.sin(t * 53);
      for (const L of [E.glow, E.line, E.core]) L.setAttribute("d", `M${P2(p)} L${P2(e)}`);
      E.glow.setAttribute("opacity", (0.25 * fl).toFixed(3));
      const pul = 1 + 0.18 * Math.sin(t * 11);
      E.halo.setAttribute("cx", f1(e[0])); E.halo.setAttribute("cy", f1(e[1])); E.halo.setAttribute("opacity", u >= 1 ? 0.9 : 0); E.halo.setAttribute("r", f1((o.dot || 7) * 3.4 * pul));
      E.dot.setAttribute("cx", f1(e[0])); E.dot.setAttribute("cy", f1(e[1])); E.dot.setAttribute("opacity", u >= 1 ? 1 : 0);
      if (E.pan) {
        const sz = o.size || 30, pp = o.panel || [p[0], p[1] - sz * 1.9]; E.pan.setAttribute("transform", `translate(${P2(pp)})`);
        const cu = (t - (o.at || 0)) / 0.6;
        if (o.count !== false && cu < 1) { const txt = String(o.readout), r = rng(hash("e27lz" + Math.floor(t * 20))); E.txt.textContent = txt.replace(/[0-9]/g, () => String(Math.floor(r() * 10))); } else E.txt.textContent = o.readout;
        E.pan.setAttribute("opacity", smooth(seg(t, o.at || 0, (o.at || 0) + 0.2)).toFixed(3));
      }
    }
    OBJ.laser_measure = { make: (g, o) => makeLaser(g, o), draw: (E, o, t, on, S) => drawLaser(E, o, t, on, S) };

    // ---------------------------------------------------------------- bell_ring: a bike bell / hand bell ringing
    // { type: "bell_ring", x, y | follow: "<actor>" (+ from: "hand" (default) | "head", hand?, dx?, dy?), rings?: [t…] (each stroke) |
    //   ring?: [[t0, t1]] (rung continuously at `rate`, 4/s), size? (1), color? ("#fff3c4") } — on every stroke two short bold arcs
    //   each side spread and fade (0.45 s) and three tiny ticks spring up; ringing marks, not a picture of the bell (the rig prop / bike
    //   draws that). Drawn in front.
    function makeBell(g, o) { toFront(g, o); const E = { G: el("g", {}, g) }; E.I = Array.from({ length: 12 }, () => pth(E.G, "M0,0", null, 0, { stroke: INK, opacity: 0 })); E.A = Array.from({ length: 12 }, () => pth(E.G, "M0,0", null, 0, { stroke: o.color || "#fff3c4", opacity: 0 })); E.ts = beats(o.rings, o.ring, o.rate ?? 4, 5).filter((x, i, a) => !o.ring || i === 0 || x - a[i - 1] > 0.12); return E; }
    function drawBell(E, o, t, on, S) {
      let p = [o.x, o.y];
      if (o.follow) { const A = S.actors[o.follow]; const h = A && (o.from === "head" ? A.headPx : (A.handPx || [])[o.hand ?? 1]); if (h) p = [h[0] + (o.dx || 0), h[1] + (o.dy || 0)]; }
      const k = (o.size || 1) * 22, live = on ? E.ts.filter((b) => t >= b && t < b + 0.45).slice(-2) : [];
      for (let i = 0; i < 12; i++) { E.I[i].setAttribute("opacity", 0); E.A[i].setAttribute("opacity", 0); }
      live.forEach((b, j) => {
        const u = (t - b) / 0.45, e = 1 - (1 - u) * (1 - u), op = (1 - u).toFixed(3);
        const ds = [-1, 1].flatMap((sd) => [0.7, 1.15].map((m) => { const r = k * (m + 0.6 * e), a0 = -0.6, a1 = 0.6; return `M${f1(p[0] + sd * r * Math.cos(a0))},${f1(p[1] + r * Math.sin(a0))} A${f1(r)},${f1(r)} 0 0,${sd > 0 ? 1 : 0} ${f1(p[0] + sd * r * Math.cos(a1))},${f1(p[1] + r * Math.sin(a1))}`; }));
        const ticks = [-0.5, 0, 0.5].map((a) => { const r0 = k * (0.8 + 0.5 * e), r1 = r0 + k * 0.45; return `M${f1(p[0] + Math.sin(a) * r0)},${f1(p[1] - Math.cos(a) * r0)} L${f1(p[0] + Math.sin(a) * r1)},${f1(p[1] - Math.cos(a) * r1)}`; });
        ds.concat(ticks).forEach((d, i) => { const q = j * 7 + i; if (q >= 12) return; E.I[q].setAttribute("d", d); E.I[q].setAttribute("stroke-width", f1(k * 0.22)); E.I[q].setAttribute("opacity", op); E.A[q].setAttribute("d", d); E.A[q].setAttribute("stroke-width", f1(k * 0.11)); E.A[q].setAttribute("opacity", op); });
      });
    }
    OBJ.bell_ring = { make: (g, o) => makeBell(g, o), draw: (E, o, t, on, S) => drawBell(E, o, t, on, S) };

    // ---------------------------------------------------------------- sound_unit: the saloon's sound unit pulled out by its wire
    // { type: "sound_unit", socket: [x, y] (the hole in the dashboard), to: [x, y] | { actor, hand? } (the hand that pulls the wire),
    //   pull?: { at, dur? (0.55) } (before: it sits in the socket; after: it dangles under the hand on the wire), s? (px per rig unit;
    //   default the plate scale at the socket), size? (units, 8), wire? ("#c8322b") } — a small black box with a speaker grille and a
    //   red + black wire; a spark at the socket on the yank. Drawn in front (over the dashboard).
    function makeSound(g, o) { toFront(g, o); const E = { G: el("g", {}, g) }; E.w1 = pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 4 }); E.w2 = pth(E.G, "M0,0", null, 0, { stroke: o.wire || "#c8322b", "stroke-width": 2 }); E.box = el("g", {}, E.G); const z = o.size || 8; pth(E.box, `M${-z},${-z * 0.7} L${z},${-z * 0.7} L${z},${z * 0.7} L${-z},${z * 0.7} Z`, "#1a1b1d", 1.4); pth(E.box, circ(-z * 0.3, 0, z * 0.42), "#2d3034", 0.9); pth(E.box, `M${-z * 0.55},0 L${-z * 0.05},0 M${-z * 0.3},${-z * 0.25} L${-z * 0.3},${z * 0.25}`, null, 0, { stroke: "#55595e", "stroke-width": 0.7 }); pth(E.box, `M${z * 0.35},${-z * 0.35} L${z * 0.75},${-z * 0.35}`, null, 0, { stroke: "#ff4a2a", "stroke-width": 1.4 }); E.spark = pth(E.G, "M0,0", null, 0, { stroke: "#ffe37a", "stroke-width": 2, opacity: 0 }); return E; }
    function drawSound(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const s = o.s || scaleAt(S.plate, o.socket[1]), hp = ptOf(S, o.to, t) || o.socket, P = o.pull || { at: 1e9 }, d = P.dur ?? 0.55, u = clamp((t - P.at) / d, 0, 1), e = 1 - Math.pow(1 - u, 3), Lw = 14 * s;
      const hang = [hp[0] + Math.sin((t - P.at - d) * 4) * Lw * 0.25 * Math.exp(-Math.max(0, t - P.at - d) * 1.5), hp[1] + Lw];
      const b = u <= 0 ? o.socket : [lerp(o.socket[0], hang[0], e), lerp(o.socket[1], hang[1], e) - Math.sin(u * Math.PI) * Lw * 0.6];
      const wire = u <= 0 ? `M${P2(o.socket)} L${P2(o.socket)}` : `M${P2(o.socket)} Q${P2([(o.socket[0] + hp[0]) / 2, Math.max(o.socket[1], hp[1]) + Lw * 0.5 * (1 - e * 0.6)])} ${P2(hp)} L${P2(b)}`;
      E.w1.setAttribute("d", wire); E.w2.setAttribute("d", wire); E.w1.setAttribute("stroke-width", f1(1.6 * s + 1.6)); E.w2.setAttribute("stroke-width", f1(0.8 * s));
      E.box.setAttribute("transform", `translate(${P2(b)}) scale(${f1(s * 0.9)}) rotate(${f1(u > 0 ? 18 * Math.sin(t * 5) * (1 - u * 0.5) : 0)})`);
      const sp = t - P.at; E.spark.setAttribute("d", sp >= 0 && sp < 0.25 ? star(o.socket[0], o.socket[1], 2 * s, 9 * s * (1 - sp * 2), 6, sp * 9) : "M0,0"); E.spark.setAttribute("opacity", sp >= 0 && sp < 0.25 ? 1 - sp * 4 : 0);
    }
    OBJ.sound_unit = { make: (g, o) => makeSound(g, o), draw: (E, o, t, on, S) => drawSound(E, o, t, on, S) };

    // ---------------------------------------------------------------- wet_sheen: a wet track / street at night
    // { type: "wet_sheen", area: [x0, y0, x1, y1] (the wet ground), lights?: [[x, y] | [x, y, color]] (light sources whose wobbling
    //   reflections stretch down the wet ground below them: floodlights, the car's lamps, lightning), ripples? (n, 40: rain rings, smaller
    //   toward the top = far), alpha? (0.55), color? ("#cfe0ea") } — drawn on the ground (behind the actors). Pair with `precip {
    //   kind: "rain", sheet: true }` (+ its splashes) and `lightning` for the Day 30 storm.
    function makeWet(g, o) {
      const E = { G: el("g", {}, g) }, r = rng(hash("e27wet" + (o.seed ?? 0))), [x0, y0, x1, y1] = o.area;
      E.L = (o.lights || []).map((l) => ({ l, P: Array.from({ length: 26 }, () => pth(E.G, "M0,0", null, 0, { stroke: l[2] || "#fff1c8", "stroke-linecap": "round", opacity: 0 })) }));
      E.R = Array.from({ length: o.ripples ?? 40 }, () => ({ e: pth(E.G, "M0,0", null, 0, { stroke: o.color || "#cfe0ea", "stroke-width": 1.4, opacity: 0 }), u: r(), v: r(), ph: r() }));
      E.band = Array.from({ length: 5 }, (_, i) => pth(E.G, `M${f1(x0)},${f1(lerp(y0, y1, 0.15 + i * 0.18))} L${f1(x1)},${f1(lerp(y0, y1, 0.15 + i * 0.18) + 6)}`, null, 0, { stroke: o.color || "#cfe0ea", "stroke-width": f1(2 + i), opacity: 0.05 }));
      return E;
    }
    function drawWet(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const [x0, y0, x1, y1] = o.area, al = o.alpha ?? 0.55;
      E.L.forEach(({ l, P }) => { const top = Math.max(y0, l[1] + 10); P.forEach((p, i) => { const v = i / P.length, y = lerp(top, y1, v), w = (6 + 30 * v) * (0.7 + 0.45 * Math.sin(t * 7 + i * 1.7)), x = l[0] + 7 * Math.sin(t * 3 + i * 0.8); p.setAttribute("d", `M${f1(x - w)},${f1(y)} L${f1(x + w)},${f1(y)}`); p.setAttribute("stroke-width", f1(5 + 8 * v)); p.setAttribute("opacity", Math.min(1, al * 1.4 * (1 - 0.75 * v) * (0.65 + 0.35 * Math.sin(t * 11 + i * 2.3))).toFixed(3)); }); });
      E.R.forEach((R) => { const a = (t * 1.8 + R.ph) % 1, j = Math.floor(t * 1.8 + R.ph), q = rng(hash("e27wr" + R.u + j)), x = x0 + q() * (x1 - x0), v = q(), y = lerp(y0, y1, v), k = 0.4 + 0.9 * v, r = (2 + 12 * a) * k; R.e.setAttribute("d", ell(x, y, r, r * 0.32)); R.e.setAttribute("opacity", (al * 0.9 * (1 - a)).toFixed(3)); });
    }
    OBJ.wet_sheen = { make: (g, o) => makeWet(g, o), draw: (E, o, t, on) => drawWet(E, o, t, on) };

    // ---------------------------------------------------------------- skylight: looking down through roof glazing
    // { type: "skylight", quad: [tl, tr, br, bl] (the glazed area on screen), cols? (4), rows? (3), bar? (px, 10), color? ("#59626a"),
    //   sheen?: true (diagonal glass shine), dirt?: true, rain?: true (drops sliding down the panes) } — steel glazing bars over the
    //   view below + glass shine. Drawn in front (it is the glass the camera looks through).
    function makeSky(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, Q = o.quad, c = o.cols ?? 4, r = o.rows ?? 3, b = o.bar || 10, col = o.color || "#59626a";
      if (o.sheen !== false) for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) { const u0 = i / c, v0 = j / r; pth(E.G, polyD([bilin(Q, u0 + 0.25 / c, v0), bilin(Q, u0 + 0.45 / c, v0), bilin(Q, u0 + 0.15 / c, v0 + 1 / r), bilin(Q, u0 - 0.05 / c < u0 ? u0 : u0, v0 + 1 / r)]), "#e4eef4", 0, { opacity: 0.1 }); }
      if (o.dirt) { const rr = rng(hash("e27sd")); let d = ""; for (let i = 0; i < 60; i++) { const p = bilin(Q, rr(), rr()); d += circ(p[0], p[1], 1 + rr() * 3); } pth(E.G, d, "#3d3a33", 0, { opacity: 0.25 }); }
      let d = ""; for (let i = 0; i <= c; i++) d += `M${P2(bilin(Q, i / c, 0))} L${P2(bilin(Q, i / c, 1))} `; for (let j = 0; j <= r; j++) d += `M${P2(bilin(Q, 0, j / r))} L${P2(bilin(Q, 1, j / r))} `;
      pth(E.G, d, null, 0, { stroke: INK, "stroke-width": f1(b + 4) }); pth(E.G, d, null, 0, { stroke: col, "stroke-width": f1(b) }); pth(E.G, d, null, 0, { stroke: shadeHex(col, 1.45), "stroke-width": f1(b * 0.25), transform: `translate(${f1(-b * 0.2)},${f1(-b * 0.2)})` });
      if (o.rain) { const rr = rng(hash("e27sr")); E.drops = Array.from({ length: 26 }, () => ({ e: pth(E.G, "M0,0", "#dfeaf0", 0, { opacity: 0.6 }), u: rr(), v: rr(), sp: 0.05 + rr() * 0.12 })); }
      E.Q = Q; return E;
    }
    function drawSky(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !E.drops) return;
      E.drops.forEach((D) => { const v = (D.v + t * D.sp) % 1, p = bilin(E.Q, D.u, v), q = bilin(E.Q, D.u, Math.max(0, v - 0.03)); D.e.setAttribute("d", `M${P2(q)} L${P2([p[0] + 2.4, p[1]])} A2.4,2.4 0 1,1 ${P2([p[0] - 2.4, p[1]])} Z`); });
    }
    OBJ.skylight = { make: (g, o) => makeSky(g, o), draw: (E, o, t, on) => drawSky(E, o, t, on) };

    // ---------------------------------------------------------------- crowd behaviors (member hook)
    // Phases (or the crowd's own `behavior`) the default crowd code does not know; drawn here, member by member:
    //   slump      sitting on the floor slumped against a wall: legs out, head dropped, arms hanging (the dead that "switched off").
    //   sit_down   { at, spread? (s, 4: one by one), blend? (1.4), order?: "left" | "right" | "random" } — standing → slumped, one after
    //              another (Day 23 "the dead on the ramp are sitting down").
    //   sit_up     { at, spread? (0.15: all at once), blend? (0.32), face?, jerk? } — lying (`lie`) or slumped (`slump` / `sit_down`) dead
    //              snap upright, sitting, arms coming up, heads toward `face` (Day 30 twist: "the whole ramp sits up").
    //   rise       after slump / sit_down / sit_up: they climb from sitting to their feet (spread 1.4, blend 1.3), then any later phase.
    //   pour_edge  { at, edge: x | [x, y] (the drop line: the roof edge, the missing barrier), from?: [x, y] (where the line enters;
    //              default each member's own place), dir? (auto), speed? (px/s, 400), gap? (s between runners, 0.3), dur? (s the line
    //              keeps pouring; default the rest of the shot), lanes? (px of y spread, 50), drop? (px they fall before they are
    //              gone, 520), clip?: true (they drop BEHIND the edge: cut away below the edge line — for an edge seen from the
    //              track) | false (falling in the open, side-on), tumble? (deg, 120) } — a long line of running dead (arms out,
    //              sprinting) reaches the edge and goes straight over with a little tumble, out of frame; members are reused, so
    //              n ≥ (run + fall time) ÷ gap keeps the line unbroken (else the gap widens). Cartoon, dry, no gore.
    const MINE = new Set(["pour_edge", "sit_up", "sit_down", "slump"]);
    const usesMine = (C) => MINE.has(C.behavior) || (C.phases || []).some((p) => MINE.has(p.behavior));
    const SITP = (k, sw) => ({ lean: lerp(-3, 6, k), bob: 41, ht: lerp(-2, 48, k) + sw, legs: [{ ik: [lerp(34, 40, k), -1], bend: "up" }, { ik: [lerp(27, 34, k), -1], bend: "up" }], arms: [{ a: lerp(70, 10, k), e: lerp(-8, 6, k) }, { a: lerp(60, -2, k), e: lerp(-12, 8, k) }] });
    const frac = (C, m, mode) => { if (mode === "left" || mode === "right") { const [x0, , x1] = C.area || [0, 0, 1920, 0], u = clamp((m.x - x0) / Math.max(1, x1 - x0), 0, 1); return mode === "left" ? u : 1 - u; } return (m.ph * 7) % 1; };
    function restore27(m) { if (m._e27h) { m.F.g.setAttribute("opacity", 1); m._e27h = false; } if (m._e27c) { m.F.g.removeAttribute("clip-path"); m._e27c = false; } }
    function hook27(C, m, mi, tz, plate) {
      const ph = crowdPhases(C); let i = 0; for (let k = 1; k < ph.length; k++) if (tz >= ph[k].at) i = k;
      const P = i === 0 ? { ...C, ...ph[0] } : ph[i], beh = P.behavior, prev = i > 0 ? ph[i - 1] : null, pb = prev && prev.behavior;
      const sitBefore = pb === "slump" || pb === "sit_down" || pb === "sit_up";
      if (!MINE.has(beh) && !(beh === "rise" && sitBefore)) return null;
      const cs = crowdState(C, m, tz), x = cs.x, y = cs.y, sw = Math.sin((tz / m.per) * 6.283 + m.ph), ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1);
      let face = P.face !== undefined ? phaseFace(P, x, m.face) : m.face, J = null, pose = null, X = x, Y = y, alpha = 1, rot = 0, low = 0;
      const t0 = P.at > -1e8 ? P.at : (P.start ?? -60); // the crowd's own behavior: already under way (a pour_edge line already full at t 0)
      if (beh === "slump") { pose = SITP(1, 0.8 * sw); low = 1; }
      else if (beh === "sit_down") {
        const d0 = t0 + frac(C, m, P.order) * (P.spread ?? 4), u = clamp((tz - d0) / (P.blend ?? 1.4), 0, 1);
        const A = POSE.z_still(); pose = SITP(1, 0.8 * sw);
        J = u <= 0 ? joints(A) : u >= 1 ? null : blendJ(joints(A), joints(pose), smooth(u));
        if (u <= 0) pose = A; low = smooth(u);
      } else if (beh === "sit_up") {
        const d0 = t0 + frac(C, m, P.order) * (P.spread ?? 0.15), u = clamp((tz - d0) / (P.blend ?? 0.32), 0, 1), A = pb === "lie" ? POSE.lie_side() : SITP(1, 0);
        pose = SITP(0, 0.6 * sw);
        pose.arms = [{ a: 74 + 6 * sw, e: -8 }, { a: 62 - 6 * sw, e: -12 }];
        J = u <= 0 ? joints(A) : u >= 1 ? null : blendJ(joints(A), joints(pose), EASE.out(u));
        if (u <= 0) { pose = A; low = pb === "lie" ? 0 : 1; }
      } else if (beh === "rise") {
        const d0 = t0 + ((m.ph * 7) % 1) * (P.spread ?? 1.4), u = clamp((tz - d0) / (P.blend ?? 1.3), 0, 1), A = pb === "sit_up" ? { ...SITP(0, 0), arms: [{ a: 74, e: -8 }, { a: 62, e: -12 }] } : SITP(1, 0), B = POSE.z_stand();
        pose = u >= 1 ? B : A; J = u <= 0 ? joints(A) : u >= 1 ? null : blendJ(joints(A), joints(B), smooth(u));
        if (u >= 1) { pose = POSE.z_stand(); pose.sway = 2.6 * sw; pose.arms = [{ a: 76 + 4 * sw, e: -8 }, { a: 68 - 4 * sw, e: -12 }]; }
      } else if (beh === "pour_edge") {
        const n = C._e27n || 20, sp = P.speed ?? 400, from = P.from || [x, y], lane = ((m.ph * 13) % 1 - 0.5) * (P.lanes ?? 50);
        const ex = Array.isArray(P.edge) ? P.edge[0] : P.edge ?? 1920, ey = (Array.isArray(P.edge) ? P.edge[1] : from[1]) + lane, fy = from[1] + lane;
        const dist = Math.hypot(ex - from[0], ey - fy), Tr = dist / sp, fs = scaleAt(plate, fy, from[0], C.ground) * (C.scale || 1), G = 1300 * fs / 1.6, drop = P.drop ?? 520, Tf = Math.sqrt((2 * drop) / G);
        const per = Math.max(n * (P.gap ?? 0.3), Tr + Tf + 0.05), gap = per / n, tau0 = tz - t0 - mi * gap - ((m.ph * 3) % 1) * gap * 0.4, kr = Math.floor(tau0 / per), tau = tau0 - kr * per;
        const startT = t0 + mi * gap + kr * per, last = P.dur != null ? t0 + P.dur : 1e9, dx = (ex - from[0]) / (dist || 1), dy = (ey - fy) / (dist || 1);
        if (tau0 < 0 || startT > last) { alpha = 0; }
        else if (tau < Tr) { // running at the edge
          X = from[0] + dx * sp * tau; Y = fy + dy * sp * tau; face = dx >= 0 ? 1 : -1;
          const s2 = scaleAt(plate, Y, X, C.ground) * (C.scale || 1); pose = CYCLE.run(sp * tau / strideAt("run", s2) + m.ph); pose.lean = 22; pose.arms = [{ a: 82 + 8 * Math.sin(tz * 9 + m.ph), e: -10 }, { a: 70 - 8 * Math.sin(tz * 9 + m.ph), e: -14 }];
        } else { // over the edge: carried on, falling, tumbling forward
          const q = tau - Tr; face = dx >= 0 ? 1 : -1; X = ex + dx * sp * 0.55 * q; Y = ey + 0.5 * G * q * q + dy * sp * 0.3 * q;
          if (q > Tf) alpha = 0;
          rot = Math.min(P.tumble ?? 120, 260 * q); pose = { lean: 14, ht: -10, legs: [{ a: 34 + 12 * Math.sin(q * 14), k: 46 }, { a: -24 - 10 * Math.sin(q * 14), k: 30 }], arms: [{ a: 150 + 15 * Math.sin(q * 17), e: 20 }, { a: 128 - 15 * Math.sin(q * 17), e: 28 }], rot, pivot: [0, -50] };
        }
        const sDraw = tau < Tr ? scaleAt(plate, Y, X, C.ground) * (C.scale || 1) : scaleAt(plate, ey, ex, C.ground) * (C.scale || 1);
        if (alpha === 0) { if (!m._e27h) { m.F.g.setAttribute("opacity", 0); m._e27h = true; } m.cy = Y; return true; }
        if (m._e27h) { m.F.g.setAttribute("opacity", 1); m._e27h = false; }
        draw(m.F, { x: X, y: Y, s: sDraw, face, pose, expr: "zombie", t: tz, noShadow: tau >= Tr });
        if (P.clip !== false && tau >= Tr) { // cut away below the edge line (figure units: the group carries translate + scale)
          if (!m._e27cp) { const cid = id27("pc"); m._e27cp = cid; m._e27r = el("rect", { x: -400, y: -400, width: 800, height: 400 }, el("clipPath", { id: cid }, el("defs", {}, m.F.g))); }
          m._e27r.setAttribute("y", f1(-2000)); m._e27r.setAttribute("height", f1(Math.max(0, 2000 + (ey + 2 - Y) / sDraw)));
          m.F.g.setAttribute("clip-path", `url(#${m._e27cp})`); m._e27c = true;
        } else if (m._e27c) { m.F.g.removeAttribute("clip-path"); m._e27c = false; }
        m.cy = tau >= Tr ? ey - 1 : Y; // over the edge: drawn behind what stands on the roof in front of the edge
        return true;
      }
      if (m._e27h) { m.F.g.setAttribute("opacity", 1); m._e27h = false; }
      if (m._e27c) { m.F.g.removeAttribute("clip-path"); m._e27c = false; }
      m.cy = Y;
      draw(m.F, { x: X, y: Y, s: ms, face, pose, joints: J || undefined, expr: "zombie", exprOver: low > 0.3 ? { gaze: [0.3 * low, 1.9 * low] } : null, t: tz, noShadow: false });
      return true;
    }
    function mount27(S) {
      S.crowds.forEach((cw) => {
        const C = cw.C; if (C.kind === "animal" || !usesMine(C)) return;
        C._e27n = cw.m.length;
        const prev = C._e25 && C._e25.__e27 ? C._e25.__prev : C._e25;
        const fn = (C2, m, mi, tz, plate, z) => { const r = hook27(C2, m, mi, tz, plate); if (r) return r; restore27(m); return prev ? prev(C2, m, mi, tz, plate, z) : null; };
        fn.__e27 = true; fn.__prev = prev; C._e25 = fn;
      });
    }
    HOOKS.onMount("e027_set", { post: mount27 });
    OBJ.__e27 = { flashK, beats, mount27 };
    Object.defineProperty(OBJ, "__e27", { enumerable: false });
  }
  // ==== H2-E027 SET PIECES END
  // ==== H2-E028 CRANE KIT BEGIN
  // ── H2-E028 crane kit ── (crane operator × zombie, 2026-11-05). Guide: pipeline/h2/guide/cranes.md. All additive; nothing
  // earlier changes (vehicle `tip` only acts on a vehicle that names it). Objects:
  //   crane_hook (trolley / boom point → wire ropes → orange-black hook block; pendulum swing that follows the top's motion,
  //     forced swing, wind gusts; loads beam (+ fir tree), skip (riders, tilt, bangs), plate (hanging or dragged on the ground),
  //     girder, cage (riders), bag, bottles; drop), jib (lattice jib side view: luffing, slew foreshortening, catwalk + rail,
  //     tip light, mast stub, counter-jib, A-frame pendants, trolley, bend, tear, drop, shudder), crane_tie (a wire between two
  //     points: slack → taut, wrap, twang, snap), mobile_crane (white truck crane: outriggers, boom angle + telescope, point tip),
  //     hookcam (the cab monitor: another plate seen from the hook camera + crosshair + readouts + load alarm), plate_patch
  //     (hide a painted thing with the plate's own texture from nearby). Vehicle `tip` (a side-view vehicle rolls onto its side).
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const MU = 57, HY = 76; // rig units per metre; the hook bowl below the block top (rig units)
    let N28 = 0; const id28 = (p) => `e28${p}${++N28}`;
    const kv = (v, t, d0) => (v == null ? d0 : v === true ? 1 : v === false ? 0 : typeof v === "number" ? v : keyAt(v, t, d0));
    const isPt = (v) => Array.isArray(v) && v.length >= 2 && typeof v[0] === "number";
    const ranges = (v, t) => (v === true ? true : Array.isArray(v) ? v.some(([a, b]) => t >= a && t < (b ?? 1e9)) : false);
    // a point: [x, y] | keyed [[t, [x, y]], …] | { obj, pt } (a point on another object) | { actor, hand } (+ dx, dy)
    function ptAt(S, v, t) {
      if (v == null) return null;
      if (isPt(v)) return v;
      if (Array.isArray(v) && Array.isArray(v[0])) return [keyAt(v.map((k) => [k[0], k[1][0]]), t, 0), keyAt(v.map((k) => [k[0], k[1][1]]), t, 0)];
      if (v.obj && OBJ.__point) { const q = OBJ.__point(S, v.obj, v.pt ?? v.at, t); return q ? [q[0] + (v.dx || 0), q[1] + (v.dy || 0)] : null; }
      if (v.actor && S.actors[v.actor]) { const A = S.actors[v.actor], p = v.from === "head" ? A.headPx : (A.handPx || [])[v.hand ?? 1]; if (p) return [p[0] + (v.dx || 0), p[1] + (v.dy || 0)]; }
      return null;
    }
    const mkP = (par, a) => el("path", { d: "M0,0", fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, par);
    const rot2 = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
    const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
    const shade = (hex, k) => { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; };
    // sortable with the actors (riders sit between the back and the front group) unless layer "back" / front: true
    function adopt28(E, o, S) { if (E._ad || !S) return; E._ad = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
    const obOf = (S, o) => S && S.objs.find((x) => x.o === o);
    // deterministic sparks: emit(tb) → { x, y, dir (rad), spread?, on } at the particle's birth time; returns streak path d
    function sparkD(t, emit, n, life, speed, seed, grav, len) {
      let d = "";
      for (let i = 0; i < n; i++) {
        const off = (i / n) * life, c = Math.floor((t + off) / life), tb = c * life - off, age = t - tb;
        const e = emit(tb); if (!e || !e.on) continue;
        const r = rng(hash(`${seed}:${i}:${c}`)), a = e.dir + (r() - 0.5) * (e.spread ?? 1.3), v = speed * (0.45 + 0.8 * r()), lf = life * (0.5 + 0.5 * r());
        if (age > lf) continue;
        const vx = Math.cos(a) * v, vy = Math.sin(a) * v, x = e.x + vx * age, y = e.y + vy * age + 0.5 * grav * age * age, sx = vx, sy = vy + grav * age, sl = Math.hypot(sx, sy) || 1, L = len * (1 - 0.6 * age / lf);
        d += `M${f1(x)},${f1(y)} L${f1(x - sx / sl * L)},${f1(y - sy / sl * L)} `;
      }
      return d;
    }
    // a dust burst: n puffs from (x, y) over `dur` s after `t0`, spread w px
    function dustD(t, t0, x, y, w, n, seed, dur) {
      const u = (t - t0) / (dur || 1.4); if (u < 0 || u > 1) return ["", 0];
      const r = rng(hash("e28d" + seed)); let d = "";
      for (let i = 0; i < n; i++) { const dx = (r() - 0.5) * w, rise = (0.2 + 0.5 * r()) * w * 0.25, rr = w * (0.04 + 0.06 * r()) * (0.5 + 1.4 * Math.sqrt(u)), cx = x + dx * (0.6 + 0.6 * u), cy = y - rise * Math.sqrt(u); d += `M${f1(cx - rr)},${f1(cy)} a${f1(rr)},${f1(rr * 0.8)} 0 1,0 ${f1(2 * rr)},0 a${f1(rr)},${f1(rr * 0.8)} 0 1,0 ${f1(-2 * rr)},0 Z `; }
      return [d, (1 - u) * 0.85];
    }
    const chainPair = (par) => [mkP(par, { stroke: "#26292d", "stroke-width": 3.8 }), mkP(par, { stroke: "#c4cacf", "stroke-width": 1.8, "stroke-dasharray": "3.5 2.5", "stroke-linecap": "butt" })];
    const setPair = (pp, d) => pp.forEach((p) => p.setAttribute("d", d || "M0,0"));

    // ================================================================ crane_hook
    const hookTop = (o, t, S) => ptAt(S, o.top, t) || [960, 80];
    const hookLen = (o, t, s) => (o.lenM != null ? kv(o.lenM, t, 5) * s * MU : kv(o.len, t, 300));
    function makeBlock(G, o) {
      const or = o.blockColor || "#ec7a1e", bk = "#1c1d1f";
      el("path", { d: "M-15,15 L-15,8 Q-15,-3 0,-3 Q15,-3 15,8 L15,15 Z", fill: bk, stroke: INK, "stroke-width": 2.6 }, G); // sheave cover
      el("path", { d: "M-17,14 L17,14 L17,40 Q17,47 10,47 L-10,47 Q-17,47 -17,40 Z", fill: or }, G);
      el("path", { d: "M-9,14 L-2,14 L-17,33 L-17,24 Z M5,14 L12,14 L-6,47 L-13,47 Z M17,21 L17,31 L8,47 L2,47 Z", fill: bk }, G); // black chevrons
      el("path", { d: "M-17,14 L17,14 L17,40 Q17,47 10,47 L-10,47 Q-17,47 -17,40 Z", fill: "none", stroke: INK, "stroke-width": 2.8, "stroke-linejoin": "round" }, G);
      el("circle", { cx: -10, cy: 6, r: 1.8, fill: "#8d9399" }, G); el("circle", { cx: 10, cy: 6, r: 1.8, fill: "#8d9399" }, G);
      el("path", { d: "M-4,47 L4,47 L4,55 L-4,55 Z", fill: "#3a3d41", stroke: INK, "stroke-width": 2 }, G); // shank
      const hk = "M0,55 C11,56 13,64 12,69 C11,76 5,78 0,77 C-6,76 -9,71 -8,65";
      el("path", { d: hk, fill: "none", stroke: INK, "stroke-width": 8.5, "stroke-linecap": "round" }, G);
      el("path", { d: hk, fill: "none", stroke: "#50565c", "stroke-width": 4.6, "stroke-linecap": "round" }, G);
      el("path", { d: "M-8,65 L1,58", fill: "none", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round" }, G); // safety latch
    }
    // loads: make(B (back group), F (front group), L, E, o) → { y0, cg, bottom, draw(t, C), seats?, pts?, tilt?(t), pivot? }
    // all in block-local rig units (y down from the block top; the hook bowl at (0, HY))
    const LOAD = {};
    LOAD.beam = {
      make(B, F, L) {
        const R = { y0: HY + (L.sling ?? 62) }; R.cg = R.y0 + 11; R.bottom = R.y0 + 22;
        R.sl = [mkP(B, { stroke: INK, "stroke-width": 4.2 }), mkP(B, { stroke: L.slingColor || "#d9a520", "stroke-width": 2.2 })];
        R.beam = mkP(F, { fill: L.color || "#8b939a", stroke: INK, "stroke-width": 3 }); R.fl = mkP(F, { stroke: "#5b6268", "stroke-width": 2 });
        R.tree = el("g", {}, F);
        if (L.tree !== false) {
          el("path", { d: "M-3,1 L-3,-11 L3,-11 L3,1 Z", fill: "#6b4a2b", stroke: INK, "stroke-width": 2 }, R.tree);
          for (const [w, y1, y2] of [[27, -10, -43], [22, -33, -63], [16, -53, -86]]) el("path", { d: `M${-w},${y1} L${w},${y1} L0,${y2} Z`, fill: "#2e8b45", stroke: INK, "stroke-width": 2.8, "stroke-linejoin": "round" }, R.tree);
          el("path", { d: "M0,-43 L-12,-14 M0,-63 L-9,-36 M0,-86 L-6,-56", fill: "none", stroke: "#57b06a", "stroke-width": 2, "stroke-linecap": "round" }, R.tree);
          R.ties = mkP(F, { stroke: "#efe7d2", "stroke-width": 1.6 });
        }
        R.hbNow = (L.m ?? 4.2) * MU / 2;
        R.draw = (t, C) => {
          const yaw = kv(L.yaw, t, 0) + (L.spin || 0) * t, hb = Math.max(9, ((L.m ?? 4.2) * MU / 2) * Math.abs(Math.cos(yaw * D2R))), y0 = R.y0; R.hbNow = hb;
          setPair(R.sl, `M0,${HY} L${f1(-0.62 * hb)},${y0} M0,${HY} L${f1(0.62 * hb)},${y0}`);
          R.beam.setAttribute("d", `M${f1(-hb)},${y0} L${f1(hb)},${y0} L${f1(hb)},${y0 + 22} L${f1(-hb)},${y0 + 22} Z`);
          R.fl.setAttribute("d", `M${f1(-hb + 2)},${y0 + 5} L${f1(hb - 2)},${y0 + 5} M${f1(-hb + 2)},${y0 + 17} L${f1(hb - 2)},${y0 + 17}`);
          if (R.ties) {
            const sh = (L.shake ?? 1) * (3 * Math.sin(t * 13.7) + 1.6 * Math.sin(t * 23.1 + 1.1)) * (0.35 + Math.min(1.6, Math.abs(C.w) * 5)) - clamp(C.w * 40, -14, 14) * (L.shake ?? 1);
            R.tree.setAttribute("transform", `translate(0,${y0}) rotate(${f1(sh)})`);
            const tp = rot2([0, -30], sh * D2R);
            R.ties.setAttribute("d", `M${f1(tp[0])},${f1(y0 + tp[1])} L${f1(-0.3 * hb)},${y0} M${f1(tp[0])},${f1(y0 + tp[1])} L${f1(0.3 * hb)},${y0}`);
          }
        };
        R.pts = { end_l: () => [-R.hbNow, R.y0 + 11], end_r: () => [R.hbNow, R.y0 + 11], tree: () => [0, R.y0 - 86] };
        return R;
      },
    };
    LOAD.skip = {
      make(B, F, L) {
        const col = L.color || "#5f7684", R = { y0: HY + (L.chain ?? 80) }; R.cg = R.y0 + 32; R.bottom = R.y0 + 64; R.pivot = [0, R.cg];
        R.chB = chainPair(B); R.inB = el("g", {}, B);
        el("path", { d: "M-56,-7 L56,-7 L46,58 L-46,58 Z", fill: shade(col, 0.5), stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, R.inB); // the far wall inside
        el("path", { d: "M-46,52 L46,52 L46,58 L-46,58 Z", fill: shade(col, 0.38) }, R.inB);
        R.fr = el("g", {}, F);
        el("path", { d: "M-62,3 L62,3 L48,64 L-48,64 Z", fill: col, stroke: INK, "stroke-width": 3.4, "stroke-linejoin": "round" }, R.fr);
        el("path", { d: "M-30,9 L-26,60 M0,9 L0,61 M30,9 L26,60", fill: "none", stroke: shade(col, 0.72), "stroke-width": 3.2 }, R.fr);
        el("path", { d: "M-65,-1 L65,-1 L65,8 L-65,8 Z", fill: shade(col, 1.18), stroke: INK, "stroke-width": 2.8 }, R.fr); // rim
        el("path", { d: "M-46,58 L46,58", fill: "none", stroke: shade(col, 0.6), "stroke-width": 2.4 }, R.fr);
        for (const x of [-60, 60]) el("circle", { cx: x, cy: 3, r: 4.2, fill: "#3a3d41", stroke: INK, "stroke-width": 1.6 }, R.fr);
        R.chF = chainPair(F);
        R.tilt = (t) => kv(L.tilt, t, 0);
        R.loc = (p, t) => { const c = [0, R.y0 + 32], q = rot2([p[0], p[1] - 32], R.tilt(t) * D2R); return [c[0] + q[0], c[1] + q[1]]; }; // skip-local (rim top origin) → block-local
        R.draw = (t) => {
          const tf = `translate(0,${R.y0 + 32}) rotate(${f1(R.tilt(t))}) translate(0,-32)`;
          R.inB.setAttribute("transform", tf); R.fr.setAttribute("transform", tf);
          const lf = R.loc([-60, 3], t), rf = R.loc([60, 3], t), lb = R.loc([-50, -6], t), rb = R.loc([50, -6], t);
          setPair(R.chF, `M0,${HY} L${P2(lf)} M0,${HY} L${P2(rf)}`); setPair(R.chB, `M0,${HY} L${P2(lb)} M0,${HY} L${P2(rb)}`);
        };
        // seats: [x, y (skip-local), dz, face]; in / in2 / mid stand on the floor behind the front wall; hang / hang_l outside on a chain
        R.seats = { in: [-22, 47, -1, 1], in2: [22, 47, -1, -1], mid: [0, 47, -1, 1], hang: [70, 20, 1, -1], hang_l: [-70, 20, 1, 1] };
        R.pts = { rim: () => [0, 0], corner_l: () => [-48, 64], corner_r: () => [48, 64] }; R.cgL = [0, 32]; R.zL = [0, 64];
        R.contact = (side) => [side * 50, 63];
        return R;
      },
    };
    LOAD.plate = {
      make(B, F, L) {
        const R = { y0: HY + (L.chain ?? 74) }, hw = (L.w ?? 3) * MU / 2, y = R.y0; R.cg = y; R.bottom = y + 12;
        R.chB = chainPair(B);
        R.top = el("path", { d: `M${f1(-hw)},${y + 8} L${f1(hw)},${y + 8} L${f1(hw + 12)},${y - 8} L${f1(-hw + 12)},${y - 8} Z`, fill: L.color || "#737c84", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, F);
        let tr = ""; for (let x = -hw + 14; x < hw - 4; x += 16) tr += `M${f1(x)},${y + 3} l6,-6 M${f1(x + 8)},${y - 3} l6,6 `;
        el("path", { d: tr, fill: "none", stroke: "#a3abb2", "stroke-width": 1.6, "stroke-linecap": "round" }, F);
        el("path", { d: `M${f1(-hw)},${y + 8} L${f1(hw)},${y + 8} L${f1(hw)},${y + 13} L${f1(-hw)},${y + 13} Z`, fill: "#4b5258", stroke: INK, "stroke-width": 2.4 }, F);
        R.chF = chainPair(F);
        R.draw = () => { setPair(R.chB, `M0,${HY} L${f1(-hw + 18)},${y - 7} M0,${HY} L${f1(hw + 6)},${y - 7}`); setPair(R.chF, `M0,${HY} L${f1(-hw + 6)},${y + 7} M0,${HY} L${f1(hw - 6)},${y + 7}`); };
        return R;
      },
    };
    LOAD.girder = {
      make(B, F, L) {
        const half0 = (L.m ?? 20) * MU / 2, R = { y0: HY + (L.sling ?? Math.max(80, 0.27 * half0)) }; R.cg = R.y0 + 70; R.bottom = R.y0 + 94; R.hNow = half0;
        R.sl = [mkP(B, { stroke: INK, "stroke-width": 4.5 }), mkP(B, { stroke: "#7d8790", "stroke-width": 2.2 })];
        R.rInk = mkP(F, { stroke: INK, "stroke-width": 4.6 }); R.rCol = mkP(F, { stroke: L.rail || "#dfe3e6", "stroke-width": 2.2 });
        R.deck = mkP(F, { fill: L.color || "#f2f2ee", stroke: INK, "stroke-width": 3.4 }); R.soff = mkP(F, { fill: "#bfc4c8", stroke: INK, "stroke-width": 2.4 }); R.ends = mkP(F, { fill: "#d3d7da", stroke: INK, "stroke-width": 2.4 });
        R.draw = (t) => {
          const yaw = kv(L.yaw, t, 0) + (L.spin || 0) * t, h = Math.max(20, half0 * Math.abs(Math.cos(yaw * D2R))), y0 = R.y0; R.hNow = h;
          setPair(R.sl, `M0,${HY} L${f1(-0.6 * h)},${y0 + 50} M0,${HY} L${f1(0.6 * h)},${y0 + 50}`);
          let rp = `M${f1(-h + 4)},${y0 + 4} L${f1(h - 4)},${y0 + 4} M${f1(-h + 4)},${y0 + 27} L${f1(h - 4)},${y0 + 27}`; const n = Math.max(2, Math.round(2 * h / 57));
          for (let i = 0; i <= n; i++) { const x = -h + 4 + (2 * h - 8) * i / n; rp += ` M${f1(x)},${y0 + 4} L${f1(x)},${y0 + 50}`; }
          R.rInk.setAttribute("d", rp); R.rCol.setAttribute("d", rp);
          R.deck.setAttribute("d", `M${f1(-h)},${y0 + 50} L${f1(h)},${y0 + 50} L${f1(h)},${y0 + 86} L${f1(-h)},${y0 + 86} Z`);
          R.soff.setAttribute("d", `M${f1(-h + 6)},${y0 + 86} L${f1(h - 6)},${y0 + 86} L${f1(h - 12)},${y0 + 94} L${f1(-h + 12)},${y0 + 94} Z`);
          R.ends.setAttribute("d", `M${f1(-h)},${y0 + 50} L${f1(-h + 7)},${y0 + 50} L${f1(-h + 7)},${y0 + 86} L${f1(-h)},${y0 + 86} Z M${f1(h - 7)},${y0 + 50} L${f1(h)},${y0 + 50} L${f1(h)},${y0 + 86} L${f1(h - 7)},${y0 + 86} Z`);
        };
        R.pts = { end_l: () => [-R.hNow, R.y0 + 70], end_r: () => [R.hNow, R.y0 + 70], deck: () => [0, R.y0 + 50] };
        return R;
      },
    };
    LOAD.cage = {
      make(B, F, L) {
        const col = L.color || "#e3b21e", R = { y0: HY + (L.chain ?? 76) }, y = R.y0, hw = 62, h = 126; R.cg = y + h / 2; R.bottom = y + h;
        R.chB = chainPair(B);
        let mesh = ""; for (let x = -hw + 10; x < hw; x += 11) mesh += `M${x},${y - 6} L${x},${y + h - 18} `;
        el("path", { d: `M${-hw + 6},${y - 6} L${hw + 6},${y - 6} L${hw + 6},${y + h - 6} L${-hw + 6},${y + h - 6} Z`, fill: "#2b3036", opacity: 0.18 }, B);
        el("path", { d: mesh, fill: "none", stroke: "#7d858c", "stroke-width": 1.5 }, B);
        el("path", { d: `M${-hw + 6},${y - 6} L${hw + 6},${y - 6} L${hw + 6},${y + h - 6} L${-hw + 6},${y + h - 6} Z`, fill: "none", stroke: INK, "stroke-width": 3 }, B);
        el("path", { d: `M${-hw},${y + h - 6} L${hw},${y + h - 6} L${hw + 6},${y + h - 6}`, fill: "none", stroke: "#4b5258", "stroke-width": 3 }, B);
        const fr = `M${-hw},${y} L${hw},${y} M${-hw},${y + 58} L${hw},${y + 58} M${-hw},${y} L${-hw},${y + h} M${hw},${y} L${hw},${y + h} M0,${y} L0,${y + 58} M${-hw},${y} L${-hw + 6},${y - 6} M${hw},${y} L${hw + 6},${y - 6}`;
        el("path", { d: fr, fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round" }, F);
        el("path", { d: fr, fill: "none", stroke: col, "stroke-width": 3.2, "stroke-linecap": "round" }, F);
        el("path", { d: `M${-hw},${y + h - 18} L${hw},${y + h - 18} L${hw},${y + h} L${-hw},${y + h} Z`, fill: col, stroke: INK, "stroke-width": 3 }, F); // toe board
        R.chF = chainPair(F);
        R.draw = () => { setPair(R.chB, `M0,${HY} L${-hw + 8},${y - 6} M0,${HY} L${hw + 6},${y - 6}`); setPair(R.chF, `M0,${HY} L${-hw},${y} M0,${HY} L${hw},${y}`); };
        R.seats = { in: [-28, h - 2, -1, 1], in2: [28, h - 2, -1, -1], in3: [0, h - 3, -1, 1], mid: [0, h - 3, -1, 1] };
        R.loc = (p) => [p[0], y + p[1]]; R.cgL = [0, h / 2]; R.zL = [0, h];
        return R;
      },
    };
    LOAD.bag = {
      make(B, F, L) {
        const R = { y0: HY + (L.rope ?? 46) }, y = R.y0; R.cg = y + 22; R.bottom = y + 46;
        el("path", { d: `M0,${HY} L0,${y}`, fill: "none", stroke: INK, "stroke-width": 2.6 }, F);
        el("path", { d: `M-17,${y + 2} Q-24,${y + 40} -14,${y + 46} L14,${y + 46} Q24,${y + 40} 17,${y + 2} Q0,${y + 8} -17,${y + 2} Z`, fill: L.color || "#2f6fa8", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, F);
        el("path", { d: `M-6,${y} L6,${y} L4,${y + 5} L-4,${y + 5} Z`, fill: shade(L.color || "#2f6fa8", 0.7), stroke: INK, "stroke-width": 2 }, F);
        R.draw = () => {}; return R;
      },
    };
    LOAD.bottles = {
      make(B, F, L) {
        const R = { y0: HY + (L.rope ?? 40) }, y = R.y0; R.cg = y + 20; R.bottom = y + 40;
        el("path", { d: `M0,${HY} L0,${y} M0,${y} L-21,${y + 8} M0,${y} L21,${y + 8}`, fill: "none", stroke: INK, "stroke-width": 2.4 }, F);
        for (let i = 0; i < 6; i++) { const x = -18 + (i % 3) * 13 + (i > 2 ? 6 : 0), yy = y + 8 + (i > 2 ? 4 : 0); el("path", { d: `M${x - 5},${yy + 6} Q${x - 5},${yy + 2} ${x - 2},${yy + 1} L${x - 2},${yy - 3} L${x + 2},${yy - 3} L${x + 2},${yy + 1} Q${x + 5},${yy + 2} ${x + 5},${yy + 6} L${x + 5},${yy + 28} L${x - 5},${yy + 28} Z`, fill: "#bfe3f2", stroke: INK, "stroke-width": 2 }, i > 2 ? F : B); el("rect", { x: x - 2.5, y: yy - 5, width: 5, height: 3, fill: "#2f6fa8" }, i > 2 ? F : B); }
        el("path", { d: `M-24,${y + 10} L24,${y + 34} M-24,${y + 34} L24,${y + 10} M-24,${y + 22} L24,${y + 22}`, fill: "none", stroke: "#e9e2cf", "stroke-width": 1.4, opacity: 0.85 }, F);
        R.draw = () => {}; return R;
      },
    };
    // fix X 2026-11-05: `glass` — a stack of glass panels (pale blue-green, white glints) on a spreader bar + two slings; `w` / `h`
    // (m, 3 / 3.6), `n` sheets (4), `gap` (units between sheets, 9); spins on the hook with `yaw` (deg, keyed) / `spin` (deg/s): the
    // faces narrow and the stack's depth fans out, glints flare when a face turns to the camera. Point `glass` (the middle).
    LOAD.glass = {
      make(B, F, L) {
        const hw0 = (L.w ?? 3) * MU / 2, hh = (L.h ?? 3.6) * MU, n = L.n ?? 4, gap = L.gap ?? 9, R = { y0: HY + (L.sling ?? 58) }, y = R.y0 + 12;
        R.cg = y + hh / 2; R.bottom = y + hh;
        R.sl = [mkP(B, { stroke: INK, "stroke-width": 4.2 }), mkP(B, { stroke: "#4b5258", "stroke-width": 2 })];
        R.bar = mkP(F, { fill: "#5e666d", stroke: INK, "stroke-width": 3 });
        R.sh = []; for (let i = 0; i < n; i++) R.sh.push({ p: mkP(F, { fill: L.color || "#9fdcd6", "fill-opacity": 0.62, stroke: INK, "stroke-width": 3 }), mul: mkP(F, { stroke: shade(L.color || "#9fdcd6", 0.62), "stroke-width": 2 }), gl: mkP(F, { stroke: "#ffffff", "stroke-width": 3.2 }) });
        R.band = mkP(F, { stroke: INK, "stroke-width": 7 }); R.bandC = mkP(F, { stroke: "#3c4248", "stroke-width": 3.6 });
        R.hNow = hw0;
        R.draw = (t) => {
          const yaw = (kv(L.yaw, t, 0) + (L.spin || 0) * t) * D2R, c = Math.cos(yaw), sn = Math.sin(yaw), hw = Math.max(6, hw0 * Math.abs(c)); R.hNow = hw;
          setPair(R.sl, `M0,${HY} L${f1(-0.75 * hw - 4)},${R.y0 + 2} M0,${HY} L${f1(0.75 * hw + 4)},${R.y0 + 2}`);
          const bw = hw + Math.abs(sn) * gap * n * 0.5 + 4; R.bar.setAttribute("d", `M${f1(-bw)},${R.y0} L${f1(bw)},${R.y0} L${f1(bw)},${R.y0 + 8} L${f1(-bw)},${R.y0 + 8} Z`);
          const order = R.sh.map((q, i) => [i, (i - (n - 1) / 2) * c]).sort((a, b) => a[1] - b[1]);
          let bands = "";
          order.forEach(([i], k) => {
            const q = R.sh[i], dz = (i - (n - 1) / 2) * gap, dx = dz * sn, dy = dz * c * 0.18, x0 = dx - hw, x1 = dx + hw, y0 = y + dy, y1 = y + dy + hh;
            q.p.setAttribute("d", `M${f1(x0)},${f1(y0)} L${f1(x1)},${f1(y0)} L${f1(x1)},${f1(y1)} L${f1(x0)},${f1(y1)} Z`);
            q.mul.setAttribute("d", hw > 20 ? `M${f1(dx)},${f1(y0 + 3)} L${f1(dx)},${f1(y1 - 3)} M${f1(x0 + 3)},${f1(y0 + hh * 0.5)} L${f1(x1 - 3)},${f1(y0 + hh * 0.5)}` : "M0,0");
            const face = Math.abs(c), gk = 0.3 + 0.7 * Math.pow(face, 6), gx = x0 + (x1 - x0) * (0.18 + 0.5 * ((sn + 1) / 2));
            q.gl.setAttribute("d", hw > 12 ? `M${f1(gx)},${f1(y0 + hh * 0.62)} L${f1(gx + hw * 0.32)},${f1(y0 + hh * 0.2)} M${f1(gx + hw * 0.16)},${f1(y0 + hh * 0.72)} L${f1(gx + hw * 0.36)},${f1(y0 + hh * 0.46)}` : "M0,0");
            q.gl.setAttribute("opacity", f3(gk)); q.gl.parentNode.appendChild(q.p); q.gl.parentNode.appendChild(q.mul); q.gl.parentNode.appendChild(q.gl);
          });
          const ext = Math.abs(sn) * gap * (n - 1) / 2; for (const u of [-0.62, 0.62]) { const bx = u * hw; bands += `M${f1(bx - ext)},${f1(y - 4)} L${f1(bx - ext)},${f1(y + hh + 4)} M${f1(bx + ext)},${f1(y - 4)} L${f1(bx + ext)},${f1(y + hh + 4)} `; }
          R.band.setAttribute("d", bands); R.bandC.setAttribute("d", bands); F.appendChild(R.band); F.appendChild(R.bandC);
        };
        R.pts = { glass: () => [0, y + hh / 2] };
        return R;
      },
    };
    // the swing: pendulum about the top, driven by the top's sideways acceleration (deterministic integration from t 0 on a
    // fixed 1/120 s grid, cached forward; a seek backwards restarts) + analytic forced swing / breeze / bang jolts on top
    function pendAt(E, o, S, t) {
      const sw = o.swing || {}, s = E.s, dt = 1 / 120, cg = E.LD ? E.LD.cg : HY;
      const Lp = (tt) => Math.max(10, hookLen(o, tt, s) + cg * s);
      const Tn = (tt) => sw.natural ?? clamp(2 * Math.PI * Math.sqrt(Lp(tt) / (s * MU) / 9.81), 2.2, 9);
      const X = (tt) => hookTop(o, tt, S)[0];
      const zeta = sw.damp ?? 0.08, K = sw.k ?? 0.5, wind = o.wind || [];
      const F = (tt, p, w) => {
        const L = Lp(tt), w0 = 2 * Math.PI / Tn(tt), a = (X(tt + dt) - 2 * X(tt) + X(tt - dt)) / (dt * dt), Ld = (Lp(tt + dt) - Lp(tt - dt)) / (2 * dt);
        let g = 0; for (const [a0, b0, deg] of wind) g += (deg ?? 8) * D2R * smooth(seg(tt, a0, a0 + 0.7)) * (1 - smooth(seg(tt, b0 ?? 1e9, (b0 ?? 1e9) + 0.9)));
        return -w0 * w0 * (Math.sin(p) - g) - K * a / L * Math.cos(p) - 2 * zeta * w0 * w - 2 * Ld / L * w;
      };
      if (!E.sim || t < E.sim.n * dt - 1e-9) E.sim = { n: 0, p: (sw.from ?? 0) * D2R, w: 0 };
      let { n, p, w } = E.sim; const nT = Math.min(Math.floor(t / dt + 1e-9), 120 * 60);
      while (n < nT) { const tt = n * dt, a1 = F(tt, p, w), pm = p + w * dt / 2, wm = w + a1 * dt / 2, a2 = F(tt + dt / 2, pm, wm); p += wm * dt; w += a2 * dt; n++; }
      E.sim = { n, p, w };
      const tau = Math.max(0, t - n * dt); let phi = p + w * tau, wv = w;
      if (sw.amp) { const t0 = sw.at ?? 0, T = sw.period ?? Tn(t), tt = t - t0; if (tt >= 0 || sw.at == null) { const dec = sw.decay ? Math.exp(-Math.max(0, tt) / sw.decay) : 1, ph = 2 * Math.PI * tt / T + (sw.phase ?? Math.PI / 2); phi += sw.amp * D2R * Math.sin(ph) * dec; wv += sw.amp * D2R * Math.cos(ph) * dec * 2 * Math.PI / T; } }
      if (o.breeze) phi += o.breeze * D2R * (0.7 * Math.sin(t * 0.9 + 1.3) + 0.3 * Math.sin(t * 2.3 + 0.4));
      const L = E.L || o;
      if (L && L.bang) { const bg = Array.isArray(L.bang) ? { times: L.bang } : L.bang, side = bg.side ?? 1, k = bg.kick ?? 7; for (const tb of bg.times || []) { const q = t - tb; if (q >= 0 && q < 3) phi += -side * k * D2R * Math.sin(9 * q) * Math.exp(-2.6 * q); } }
      return { phi: clamp(phi, -1.45, 1.45), w: wv };
    }
    const dragOn = (L, t) => !!(L && L.kind === "plate" && L.drag && (L.drag === true || ranges(L.drag, t)));
    function dropAt(L, t) { // the load released: px fallen (stage), alpha, spin
      const D = L && (L.drop || L.release); if (!D || t < D.at) return { dy: 0, a: 1, spin: 0, tau: -1 };
      const q = t - D.at, by = D.by ?? 600, dy = Math.min(by, 0.5 * (D.g ?? 1800) * q * q);
      return { dy, a: D.stay || dy < by ? 1 : 0, spin: (D.spin ?? 0) * dy / by, tau: q };
    }
    function platePos(E, o, S, t) { const L = E.L; return ptAt(S, L.pos, t) || [960, 900]; }
    function plateGeo(E, o, S, t) { // a plate lying on the ground: its centre, size, lug
      const L = E.L, pos = platePos(E, o, S, t), sg = L.sg ?? scaleAt(S.plate, pos[1]), W = (L.w ?? 3) * MU * sg, D = (L.d ?? 1.5) * MU * sg * (L.persp ?? 0.4);
      const dr = dropAt(L, t), top = hookTop(o, t, S), side = Math.sign(top[0] - pos[0]) || 1;
      return { pos: [pos[0], pos[1] + dr.dy], sg, W, D, side, lug: [pos[0] + side * W * 0.4, pos[1] + dr.dy - D * 0.15], dr };
    }
    function hookGeo(E, o, S, t) {
      const s = E.s, top = hookTop(o, t, S), L = E.L;
      if (dragOn(L, t) || (L && L.kind === "plate" && L.drag && E.dragEver && t >= E.dragEver[0])) {
        const ta = dragOn(L, t) ? t : E.dragEver[1]; // after the drag (released or lifted off): the hook swings back from where it was
        const P = plateGeo(E, o, S, ta), tp = hookTop(o, ta, S), v = [tp[0] - P.lug[0], tp[1] - P.lug[1]], dl = Math.hypot(v[0], v[1]) || 1, ch = (L.chainM ?? 1.3) * MU * s;
        const hp = [P.lug[0] + v[0] / dl * ch, P.lug[1] + v[1] / dl * ch];
        let phi = Math.atan2(hp[0] - tp[0], hp[1] - tp[1]), Ln = Math.max(10, Math.hypot(hp[0] - tp[0], hp[1] - tp[1]) - HY * s);
        if (ta !== t) { const q = t - ta, w0 = 2 * Math.PI / 4; phi = phi * Math.cos(w0 * q) * Math.exp(-0.35 * q); Ln = hookLen(o, t, s); }
        return { top, L: Ln, phi, w: 0, s, drag: ta === t, P: dragOn(L, t) ? P : null };
      }
      const ph = pendAt(E, o, S, t), dr = dropAt(L, t);
      let Ln = hookLen(o, t, s);
      if (dr.tau >= 0) Ln -= ((L.drop || L.release).recoil ?? 0.6) * MU * s * Math.exp(-2.2 * dr.tau) * Math.abs(Math.sin(5 * dr.tau)); // the hook kicks up when the load lets go
      return { top, L: Ln, phi: ph.phi, w: ph.w, s };
    }
    const locStage = (G, p) => { const q = rot2([p[0] * G.s, G.L + p[1] * G.s], -G.phi); return [G.top[0] + q[0], G.top[1] + q[1]]; };
    function loadToBlock(E, o, p, t, G) { // load-local point → block-local (skip tilt, the drop)
      let q = E.LD && E.LD.loc ? E.LD.loc(p, t) : p;
      const lv = levelOf(E) * G.phi; if (lv) { const r = rot2([q[0], q[1] - HY], lv); q = [r[0], r[1] + HY]; }
      const dr = dropAt(E.L, t);
      if (dr.dy) { const dl = rot2([0, dr.dy], G.phi); q = [q[0] + dl[0] / G.s, q[1] + dl[1] / G.s]; }
      return q;
    }
    const levelOf = (E) => (E.L && E.L.level != null ? E.L.level : E.LD ? 0.6 : 0);
    const zBase = (E, o, G, t) => { if (o.z != null) return o.z; if (G.P) return G.P.pos[1]; const b = loadToBlock(E, o, E.LD ? (E.LD.zL || [0, E.LD.bottom]) : [0, HY], t, G); return locStage(G, b)[1]; };
    function makeHook(g, o) {
      const S = o._stage, E = {};
      E.s = o.s || (o.ppm ? o.ppm / MU : scaleAt(S.plate, o.ground ?? 900));
      E.back = el("g", {}); if (g.parentNode) g.parentNode.insertBefore(E.back, g);
      E.gnd = el("g", {}, E.back); E.streak = mkP(E.gnd, { stroke: "#e7e2d6", "stroke-width": 1.8, opacity: 0.75 }); E.hot = mkP(E.gnd, { stroke: "#ffb24a", "stroke-width": 2.6, opacity: 0.85 });
      E.dPlate = el("g", {}, E.gnd); E.dChain = chainPair(E.gnd);
      E.rotB = el("g", {}, E.back); E.rInk = mkP(E.rotB, { stroke: INK }); E.rCore = mkP(E.rotB, { stroke: "#a9b1b8" });
      E.blkB = el("g", {}, E.rotB); E.lwB = el("g", {}, E.blkB);
      makeBlock(el("g", {}, E.blkB), o);
      if (o.trolley) { E.trol = el("g", {}, E.back); el("path", { d: "M-32,-20 L32,-20 L32,0 L-32,0 Z", fill: "#6d747a", stroke: INK, "stroke-width": 3 }, E.trol); for (const x of [-18, 18]) el("circle", { cx: x, cy: -24, r: 6, fill: "#3a3d41", stroke: INK, "stroke-width": 2 }, E.trol); }
      E.rotF = el("g", {}, g); E.blkF = el("g", {}, E.rotF); E.lwF = el("g", {}, E.blkF);
      E.fx = el("g", {}, g); E.spk = mkP(E.fx, { stroke: "#ffd36a", "stroke-width": 2.6 }); E.spk2 = mkP(E.fx, { stroke: "#fffbe6", "stroke-width": 1.1 });
      E.L = o.load ? (typeof o.load === "string" ? { kind: o.load } : o.load) : null;
      if (E.L && LOAD[E.L.kind]) E.LD = LOAD[E.L.kind].make(E.lwB, E.lwF, E.L, E, o);
      if (E.L && E.L.kind === "plate" && E.L.drag) { // the dragged plate lies on the ground (stage space)
        const L = E.L, r = Array.isArray(L.drag) ? L.drag : null, kt = Array.isArray(L.pos) && Array.isArray(L.pos[0]) ? L.pos.map((k) => k[0]) : [0];
        E.dragEver = r ? [r[0][0], r[r.length - 1][1] ?? 1e9] : [Math.min(...kt), 1e9];
        E.dpTop = el("path", { fill: L.color || "#737c84", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, E.dPlate);
        E.dpEdge = el("path", { fill: "#4b5258", stroke: INK, "stroke-width": 2.4 }, E.dPlate); E.dpTr = mkP(E.dPlate, { stroke: "#a3abb2", "stroke-width": 1.6 });
        E.lwB.setAttribute("opacity", 0); E.lwF.setAttribute("opacity", 0); // the hanging copy shows only after a lift-off
      }
      return E;
    }
    function drawHook(E, o, t, on, S) {
      adopt28(E, o, S);
      E.back.setAttribute("opacity", on ? 1 : 0); E.fx.parentNode.setAttribute("opacity", on ? 1 : 0);
      if (!on) return;
      const G = hookGeo(E, o, S, t), s = G.s, L = E.L;
      E.rotB.setAttribute("transform", `translate(${f1(G.top[0])},${f1(G.top[1])}) rotate(${f3(-G.phi / D2R)})`); E.rotF.setAttribute("transform", E.rotB.getAttribute("transform"));
      const tb = `translate(0,${f1(G.L)}) scale(${f3(s)})`; E.blkB.setAttribute("transform", tb); E.blkF.setAttribute("transform", tb);
      if (E.trol) E.trol.setAttribute("transform", `translate(${f1(G.top[0])},${f1(G.top[1])}) scale(${f3(s)})`);
      const n = o.falls ?? 2, gt = (o.gap ?? 4) * s, gb = 9 * s; let d = "";
      for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1) * 2 - 1; d += `M${f1(u * gt)},0 L${f1(u * gb)},${f1(G.L + 2 * s)} `; }
      const rw = o.w ?? Math.max(1.6, 2.4 * s);
      E.rInk.setAttribute("d", d); E.rCore.setAttribute("d", d); E.rInk.setAttribute("stroke-width", f1(rw * 1.7)); E.rCore.setAttribute("stroke-width", f1(Math.max(0.6, rw * 0.55)));
      // the load
      const dr = dropAt(L, t);
      if (E.LD) {
        E.LD.draw(t, { w: G.w, phi: G.phi, s });
        let tf = ""; if (dr.dy) { const dl = rot2([0, dr.dy], G.phi); tf = `translate(${f1(dl[0] / s)},${f1(dl[1] / s)}) rotate(${f1(dr.spin)},0,${E.LD.cg})`; }
        const lv = levelOf(E) * G.phi / D2R; if (lv) tf += ` rotate(${f3(lv)},0,${HY})`;
        const hid = E.dragEver && t >= E.dragEver[0] && (dragOn(L, t) || dr.dy);
        for (const w of [E.lwB, E.lwF]) { w.setAttribute("transform", tf); w.setAttribute("opacity", hid ? 0 : dr.a); }
      }
      let spk = "", spk2 = "";
      // the dragged plate: on the ground, the chain from the hook to its lug, scrape streaks, sparks
      if (E.dragEver) {
        const showP = t >= E.dragEver[0] && (dragOn(L, t) || (dr.dy && dr.a));
        E.gnd.setAttribute("opacity", t >= E.dragEver[0] ? 1 : 0);
        const ta = Math.min(t, E.dragEver[1]), P = plateGeo(E, o, S, ta), P0 = dropAt(L, t).dy ? plateGeo(E, o, S, t) : P, { W, D } = P;
        const c = P0.pos, th = Math.max(2, 0.06 * MU * P.sg);
        E.dPlate.setAttribute("opacity", showP ? (dr.a ?? 1) : 0);
        E.dpTop.setAttribute("d", `M${f1(c[0] - W / 2)},${f1(c[1] + D / 2)} L${f1(c[0] + W / 2)},${f1(c[1] + D / 2)} L${f1(c[0] + W / 2 + D * 0.35)},${f1(c[1] - D / 2)} L${f1(c[0] - W / 2 + D * 0.35)},${f1(c[1] - D / 2)} Z`);
        E.dpEdge.setAttribute("d", `M${f1(c[0] - W / 2)},${f1(c[1] + D / 2)} L${f1(c[0] + W / 2)},${f1(c[1] + D / 2)} L${f1(c[0] + W / 2)},${f1(c[1] + D / 2 + th)} L${f1(c[0] - W / 2)},${f1(c[1] + D / 2 + th)} Z`);
        let tr = ""; for (let x = -W / 2 + W * 0.08; x < W / 2 - W * 0.06; x += W * 0.11) tr += `M${f1(c[0] + x)},${f1(c[1] + D * 0.2)} l${f1(W * 0.04)},${f1(-D * 0.35)} `;
        E.dpTr.setAttribute("d", tr);
        if (G.P) { const hp = locStage(G, [0, HY]); setPair(E.dChain, `M${P2(hp)} L${P2(G.P.lug)}`); E.dChain[0].setAttribute("stroke-width", f1(Math.max(2.5, 4.4 * s))); E.dChain[1].setAttribute("stroke-width", f1(Math.max(1.2, 2 * s))); E.dChain[1].setAttribute("stroke-dasharray", `${f1(4 * s)} ${f1(3 * s)}`); } else setPair(E.dChain, "");
        // streaks: the path of the plate's near edge from the drag start to now
        if (L.scrape !== false) {
          const t0 = E.dragEver[0], n2 = 18; let s1 = "", s2 = "";
          for (const [dy, k] of [[0.42, 0], [0.12, 1], [-0.2, 2]]) {
            let p = ""; for (let i = 0; i <= n2; i++) { const tt = t0 + (ta - t0) * i / n2, q = platePos(E, o, S, tt), x = q[0] + (k - 1) * W * 0.18; p += `${i ? "L" : "M"}${f1(x)},${f1(q[1] + D * dy)} `; } s1 += p;
            const th0 = Math.max(t0, ta - 0.35); let h = ""; for (let i = 0; i <= 6; i++) { const tt = th0 + (ta - th0) * i / 6, q = platePos(E, o, S, tt), x = q[0] + (k - 1) * W * 0.18; h += `${i ? "L" : "M"}${f1(x)},${f1(q[1] + D * dy)} `; } s2 += h;
          }
          E.streak.setAttribute("d", ta > t0 ? s1 : "M0,0"); E.hot.setAttribute("d", dragOn(L, t) ? s2 : "M0,0");
          const sp = 260 * P.sg + 80, gr = 1300 * P.sg;
          const em = (k) => (tb) => { if (!dragOn(L, tb)) return null; const a = platePos(E, o, S, tb - 0.03), b = platePos(E, o, S, tb + 0.03), vx = (b[0] - a[0]) / 0.06, vy = (b[1] - a[1]) / 0.06; if (Math.hypot(vx, vy) < 6) return null; const q = platePos(E, o, S, tb), dir = Math.sign(vx) || 1; const Pq = plateGeo(E, o, S, tb); return { on: true, x: q[0] - dir * Pq.W * (k ? 0.48 : -0.46), y: q[1] + Pq.D * 0.5, dir: Math.atan2(-0.9, -dir * (k ? 1 : 0.55)), spread: 1.1 }; };
          spk += sparkD(t, em(1), 26, 0.5, sp, "pl" + (o.id || "") + "a", gr, 10 * P.sg + 4) + sparkD(t, em(0), 12, 0.4, sp * 0.8, "pl" + (o.id || "") + "b", gr, 8 * P.sg + 3);
        }
      }
      // skip bangs / scraping on an edge: sparks at the bottom corner on the struck side
      const BL = E.LD ? L : o; // a bare hook takes bang / scrape on the object itself
      if (BL && (E.LD ? E.LD.contact : true) && (BL.bang || BL.scrape)) {
        const bg = Array.isArray(BL.bang) ? { times: BL.bang } : BL.bang || {}, side = bg.side ?? BL.side ?? 1;
        const em = (tb) => { const hit = (bg.times || []).some((x) => tb >= x && tb < x + 0.22) || ranges(BL.scrape, tb); if (!hit) return null; const Gb = hookGeo(E, o, S, tb), p = E.LD ? locStage(Gb, loadToBlock(E, o, E.LD.contact(side, tb), tb, Gb)) : locStage(Gb, [side * 6, 78]); return { on: true, x: p[0], y: p[1], dir: Math.atan2(-0.8, -side * 0.6), spread: 1.6 }; };
        spk += sparkD(t, em, 44, 0.5, 380 * s + 80, "sk" + (o.id || ""), 1500 * s, 16 * s + 5);
      }
      E.spk.setAttribute("d", spk || "M0,0"); E.spk2.setAttribute("d", spk || "M0,0");
      o._z = zBase(E, o, G, t);
    }
    function hookPoint(E, o, name, t, S) {
      const G = hookGeo(E, o, S, t);
      if (name === "top") return G.top;
      if (name === "block") return locStage(G, [0, 0]);
      if (name === "hook" || name == null) return locStage(G, [0, HY]);
      if (name === "lug" && G.P) return G.P.lug;
      if (name === "plate" && G.P) return G.P.pos;
      if (!E.LD) return locStage(G, [0, HY]);
      if (name === "load") return locStage(G, loadToBlock(E, o, E.LD.cgL || [0, E.LD.cg], t, G));
      if (E.LD.pts && E.LD.pts[name]) return locStage(G, loadToBlock(E, o, E.LD.pts[name](), t, G));
      if (E.LD.seats && E.LD.seats[name]) { const q = E.LD.seats[name]; return locStage(G, loadToBlock(E, o, [q[0], q[1]], t, G)); }
      return locStage(G, [0, HY]);
    }
    OBJ.crane_hook = { make: (g, o) => makeHook(g, o), draw: (E, o, t, on, S) => drawHook(E, o, t, on, S),
      point(E, o, name, t, S) { return hookPoint(E, o, name, t, S); },
      seat(o, sk, t, S) {
        const ob = obOf(S, o); if (!ob || !ob.E.LD || !ob.E.LD.seats) return { x: NaN, y: NaN };
        const E = ob.E, q = E.LD.seats[sk] || E.LD.seats.in || Object.values(E.LD.seats)[0], G = hookGeo(E, o, S, t), p = locStage(G, loadToBlock(E, o, [q[0], q[1]], t, G));
        return { x: p[0], y: p[1], s: E.s, rot: -G.phi / D2R * (1 - levelOf(E)) + (E.LD.tilt ? E.LD.tilt(t) : 0), z: zBase(E, o, G, t) + (q[2] ?? -1), face: q[3] ?? 1, pose: /^hang/.test(sk) ? "hang_rope" : "stand" };
      } };

    // ================================================================ jib (lattice side elevation)
    function jibGeo(o, S, t) {
      const f = o.face || 1, r0 = ptAt(S, o.root, t) || [600, 300], root = [r0[0], r0[1]];
      if (o.drop) { const D = o.drop, u = seg(t, D.at ?? 0, (D.at ?? 0) + (D.dur ?? 0.22)), q = t - (D.at ?? 0) - (D.dur ?? 0.22); root[1] += (D.by ?? 30) * u * u + (q > 0 ? -(D.by ?? 30) * 0.12 * Math.exp(-6 * q) * Math.abs(Math.sin(14 * q)) : 0); }
      if (o.shake) for (const [a, b, amp] of o.shake) if (t >= a && t < (b ?? a + 1)) { root[0] += (amp ?? 3) * Math.sin(t * 53.1); root[1] += (amp ?? 3) * 0.6 * Math.sin(t * 61.7 + 1); }
      let ang = kv(o.angle, t, 0), pv = root, broken = false, landed = -1;
      let vis = Math.max(0.04, Math.abs(Math.cos(kv(o.slew, t, 0) * D2R))), L = o.len * vis, e0 = [f * Math.cos(ang * D2R), -Math.sin(ang * D2R)], p3 = null; const d = o.depth ?? Math.max(8, 0.06 * o.len);
      if (o.slewView != null) { // fix X 2026-11-05: 3/4 plan-view slew — the jib swings round the mast (ellipse), the counter-jib the other way
        const sl = (kv(o.slew, t, 0) + jibTurn(o, t)) * D2R, k = o.slewView; p3 = [f * Math.cos(sl), k * Math.sin(sl)];
        const v = [p3[0] * Math.cos(ang * D2R), p3[1] * Math.cos(ang * D2R) - Math.sin(ang * D2R)], m = Math.max(0.04, Math.hypot(v[0], v[1])); vis = m; L = o.len * m; e0 = [v[0] / m, v[1] / m]; }
      if (o.tear && t >= o.tear.at) {
        const T = o.tear, dur = T.dur ?? 1.5, brk = [root[0] + e0[0] * d * 0.9, root[1] + e0[1] * d * 0.9];
        let to = T.to ?? ang - 60; if (T.land) { const Lf = L - d * 0.9, dy = T.land[1] - brk[1] - (T.drop ?? 0), dl = Math.hypot(T.land[0] - brk[0], dy); to = dl > Lf && Math.abs(dy) < Lf ? -Math.asin(dy / Lf) / D2R : Math.atan2(-dy, (T.land[0] - brk[0]) * f) / D2R; } // the tip comes to rest on the land height (or on the point when it is in reach)
        const u = clamp((t - T.at) / dur, 0, 1), e = u * u * (1.6 - 0.6 * u);
        ang = lerp(ang, to, e); const q = t - T.at - dur; if (q > 0) { ang = to + (T.bounce ?? 3) * Math.exp(-5 * q) * Math.abs(Math.sin(9 * q)); landed = q; }
        pv = [brk[0] + (T.slide ?? 0) * e, brk[1] + (T.drop ?? 0) * e]; broken = true;
      }
      const bk = o.bend ? (o.bend.k ?? 22) * (o.bend.at == null ? 1 : smooth(seg(t, o.bend.at, o.bend.at + (o.bend.dur ?? 0.6)))) + (o.bend.at != null && t > o.bend.at + (o.bend.dur ?? 0.6) ? 2.5 * Math.exp(-4 * (t - o.bend.at - (o.bend.dur ?? 0.6))) * Math.sin(16 * (t - o.bend.at)) : 0) : 0;
      const bu = o.bend ? (o.bend.near ?? 0.72) : 1, Lj = broken ? L - d * 0.9 : L;
      const e1 = p3 ? e0 : [f * Math.cos(ang * D2R), -Math.sin(ang * D2R)], e2 = p3 ? e0 : [f * Math.cos((ang - bk) * D2R), -Math.sin((ang - bk) * D2R)];
      const pb = [pv[0] + e1[0] * Lj * bu, pv[1] + e1[1] * Lj * bu], tip = [pb[0] + e2[0] * Lj * (1 - bu), pb[1] + e2[1] * Lj * (1 - bu)];
      const nrm = (e) => (p3 ? [0, 1] : [-e[1] * f, e[0] * f]);
      return { f, root, pv, ang, ang0: kv(o.angle, t, 0), e0, e1, e2, n1: nrm(e1), n2: nrm(e2), pb, tip, L: Lj, bu, bk, d, broken, landed, vis, p3 };
    }
    // fix X 2026-11-05: `turn: { rate (deg/s), stop? (s: eases to a halt there), ease? (0.9 s), from? (s: starts turning) }` — a steady
    // slew added to `slew` (the far cranes turning, then stopping one by one); with `slewView` it reads as a real rotation.
    function jibTurn(o, t) {
      const T = o.turn; if (!T) return 0; const r = T.rate ?? 20, t0 = T.from ?? 0, te = T.stop ?? 1e9, e = Math.min(T.ease ?? 0.9, Math.max(0.05, te - t0)), tq = t - t0;
      if (tq <= 0) return 0; const a = te - t0 - e; if (tq <= a) return r * tq; const q = Math.min(tq - a, e); let v = r * a + r * (q - q * q / (2 * e));
      if (tq > a + e) { const w = tq - a - e; v += r * 0.02 * Math.exp(-3 * w) * Math.sin(9 * w); } return v;
    }
    function jibAt(G, u, under) { // a point on the top chord (or the bottom chord) at u 0 (root) … 1 (tip)
      const p = u <= G.bu ? [G.pv[0] + G.e1[0] * G.L * u, G.pv[1] + G.e1[1] * G.L * u] : [G.pb[0] + G.e2[0] * G.L * (u - G.bu), G.pb[1] + G.e2[1] * G.L * (u - G.bu)];
      if (!under) return p; const n = u <= G.bu ? G.n1 : G.n2, dd = G.d * (u > 0.9 ? 1 - (u - 0.9) / 0.1 * 0.6 : 1); return [p[0] + n[0] * dd, p[1] + n[1] * dd];
    }
    function lattice(a, b, n, d, k, taper, startV) { // top chord a→b, bottom chord offset by n·d (tapering to taper·d at b), k panels
      const at = (u, low) => { const dd = low ? d * (1 - (1 - taper) * u) : 0; return [a[0] + (b[0] - a[0]) * u + n[0] * dd, a[1] + (b[1] - a[1]) * u + n[1] * dd]; };
      const ch = `M${P2(at(0))} L${P2(at(1))} M${P2(at(0, 1))} L${P2(at(1, 1))}`; let dg = startV ? `M${P2(at(0))} L${P2(at(0, 1))} ` : "";
      for (let i = 0; i < k; i++) dg += `M${P2(at(i / k, i % 2))} L${P2(at((i + 1) / k, (i + 1) % 2))} `;
      dg += `M${P2(at(1))} L${P2(at(1, 1))}`;
      return { ch, dg, at };
    }
    // lean (H2-E028 fix): the WHOLE crane (mast + cab + counter-jib + jib) tips about the mast base — deg, keyed, + = out toward
    // the jib (face). A shudder when it starts to move (`leanShake` deg, 0.7), a settle wobble at the last key, `creak: [t…]` = later
    // small shudders while it hangs. Pivot `leanAt: [x, y]` (default: the mast foot, else the root).
    function jibLean(o, S, t) {
      if (o.lean == null) return null;
      let a = kv(o.lean, t, 0);
      const K = Array.isArray(o.lean) ? o.lean : null;
      if (K && K.length > 1) {
        const i = K.findIndex((k, j) => j < K.length - 1 && K[j + 1][1] !== k[1]);
        if (i >= 0) { const q = t - K[i][0]; if (q > 0 && q < 2.5) a += (o.leanShake ?? 0.7) * Math.exp(-2.2 * q) * Math.sin(38 * q); }
        const tl = K[K.length - 1][0], dl = K[K.length - 1][1] - K[K.length - 2][1], q2 = t - tl;
        if (q2 > 0 && q2 < 3 && dl) a += Math.sign(dl) * Math.min(1.2, Math.abs(dl) * 0.12) * Math.exp(-2.6 * q2) * Math.sin(7 * q2);
      }
      for (const c of o.creak || []) { const q = t - c; if (q > 0 && q < 1.6) a += (o.creakAmp ?? 0.5) * Math.exp(-2.8 * q) * Math.sin(31 * q); }
      const r0 = ptAt(S, o.root, t) || [600, 300], d = o.depth ?? Math.max(8, 0.06 * o.len), f = o.face || 1;
      const c = o.leanAt || (o.mast ? [r0[0] + f * (o.mast.dx ?? 0), r0[1] + d + (o.mast.h ?? d * 4)] : r0);
      return { a: f * a, c };
    }
    const leanPt = (L, p) => { if (!L || !p) return p; const q = rot2([p[0] - L.c[0], p[1] - L.c[1]], L.a * D2R); return [L.c[0] + q[0], L.c[1] + q[1]]; };
    function makeJib(g, o) {
      const E = { G: el("g", {}, g) }, col = o.color || "#e3b21e";
      E.lw = o.lw ?? clamp((o.depth ?? Math.max(8, 0.06 * o.len)) * 0.09, 1, 3.4);
      E.cIk = mkP(E.G, { stroke: INK, "stroke-width": f1(E.lw * 3.1) }); E.dIk = mkP(E.G, { stroke: INK, "stroke-width": f1(E.lw * 2.3) });
      E.walk = mkP(E.G, { stroke: "#2f3338", "stroke-width": f1(E.lw * 1.4) });
      E.dCl = mkP(E.G, { stroke: col, "stroke-width": f1(E.lw * 1.05) }); E.cCl = mkP(E.G, { stroke: col, "stroke-width": f1(E.lw * 1.5) });
      E.wt = el("path", { d: "M0,0", fill: "#a7a9a6", stroke: INK, "stroke-width": f1(E.lw * 1.6), "stroke-linejoin": "round" }, E.G);
      E.pend = mkP(E.G, { stroke: "#2b2e33", "stroke-width": f1(Math.max(1, E.lw * 0.9)) });
      E.trol = el("path", { d: "M0,0", fill: "#6d747a", stroke: INK, "stroke-width": f1(E.lw * 1.4), "stroke-linejoin": "round" }, E.G);
      E.torn = mkP(E.G, { stroke: INK, "stroke-width": f1(E.lw * 1.6) });
      if (o.cab) { E.cab = el("path", { d: "M0,0", fill: o.cab.color || col, stroke: INK, "stroke-width": f1(E.lw * 1.5), "stroke-linejoin": "round" }, E.G); E.cabW = el("path", { d: "M0,0", fill: o.cab.glass || "#bfd6df", stroke: INK, "stroke-width": f1(E.lw * 0.9), "stroke-linejoin": "round" }, E.G); }
      E.halo = el("circle", { r: 1, fill: "#ff3b22", opacity: 0 }, E.G); E.lamp = el("circle", { r: 1, fill: "#7a1410", stroke: INK, "stroke-width": f1(E.lw) }, E.G);
      E.fx = el("g", {}, g); E.dust = el("path", { d: "M0,0", fill: "#b9b3a8", opacity: 0 }, E.fx); E.spk = mkP(E.fx, { stroke: "#ffd36a", "stroke-width": 2.6 }); E.spk2 = mkP(E.fx, { stroke: "#fffbe6", "stroke-width": 1.1 });
      return E;
    }
    function drawJib(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); E.fx.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      if (o.layer === "actors" && !E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
      const G = jibGeo(o, S, t), d = G.d, k = Math.max(3, Math.round(o.len / d));
      if (o.lean != null) { const L = jibLean(o, S, t), tr = `rotate(${f3(L.a)} ${f1(L.c[0])} ${f1(L.c[1])})`; E.G.setAttribute("transform", tr); E.fx.setAttribute("transform", tr); }
      if (E.cab) { const c = o.cab, w = c.w ?? d * 2.6, h = c.h ?? d * 2.2, cx = G.root[0] + G.f * (c.dx ?? (o.mast ? o.mast.dx ?? 0 : 0)), y0 = G.root[1] + d * 0.5 + (c.dy ?? 0);
        E.cab.setAttribute("d", `M${f1(cx - w / 2)},${f1(y0)} L${f1(cx + w / 2)},${f1(y0)} L${f1(cx + w / 2 + G.f * w * 0.12)},${f1(y0 + h * 0.55)} L${f1(cx + w / 2)},${f1(y0 + h)} L${f1(cx - w / 2)},${f1(y0 + h)} Z`);
        const gx0 = G.f > 0 ? cx : cx - w / 2 - w * 0.1, gx1 = G.f > 0 ? cx + w / 2 + w * 0.1 : cx; E.cabW.setAttribute("d", `M${f1(gx0)},${f1(y0 + h * 0.14)} L${f1(gx1 - G.f * w * 0.04)},${f1(y0 + h * 0.14)} L${f1(gx1)},${f1(y0 + h * 0.5)} L${f1(gx0)},${f1(y0 + h * 0.5)} Z`); }
      let ch = "", dg = "", walk = "";
      const k1 = Math.max(2, Math.round(k * G.bu)), k2 = Math.max(1, k - k1);
      const s1 = lattice(G.pv, G.pb, G.n1, d, k1, G.bu < 1 ? 1 : 0.4, true); ch += s1.ch; dg += s1.dg;
      if (G.bu < 1) { const s2 = lattice(G.pb, G.tip, G.n2, d, k2, 0.4, false); ch += " " + s2.ch; dg += " " + s2.dg; }
      if (o.catwalk !== false) { const up1 = [-G.n1[0] * E.lw * 1.2, -G.n1[1] * E.lw * 1.2], up2 = [-G.n2[0] * E.lw * 1.2, -G.n2[1] * E.lw * 1.2]; walk = `M${P2([G.pv[0] + up1[0], G.pv[1] + up1[1]])} L${P2([G.pb[0] + up1[0], G.pb[1] + up1[1]])} L${P2([G.tip[0] + up2[0], G.tip[1] + up2[1]])}`; }
      if (o.rail) { // handrail on posts above the catwalk
        const h = d * 0.55; let rp = ""; const top = (u) => { const p = jibAt(G, u), n = u <= G.bu ? G.n1 : G.n2; return [p[0] - n[0] * h, p[1] - n[1] * h]; };
        for (let i = 0; i <= k; i += 2) { const u = Math.min(1, i / k), p = jibAt(G, u), q = top(u); rp += `M${P2(p)} L${P2(q)} `; }
        rp += `M${P2(top(0))} L${P2(top(G.bu))} L${P2(top(1))}`; dg += " " + rp;
      }
      if (G.broken) { const r = G.root, b = [r[0] + G.e0[0] * d * 0.9, r[1] + G.e0[1] * d * 0.9], n0 = [-G.e0[1] * G.f, G.e0[0] * G.f]; ch += ` M${P2(r)} L${P2(b)} M${P2([r[0] + n0[0] * d, r[1] + n0[1] * d])} L${P2([b[0] + n0[0] * d * 0.6, b[1] + n0[1] * d * 0.6])}`; // the stub left on the mast
        const z = (p, n, a) => `M${P2(p)} l${f1(n[0] * a + 4)},${f1(n[1] * a - 3)} l${f1(-5)},${f1(4)} l${f1(n[0] * a * 0.6 + 3)},${f1(n[1] * a * 0.6 + 2)}`; E.torn.setAttribute("d", z(b, n0, d * 0.35) + " " + z(G.pv, G.n1, d * 0.4)); } else E.torn.setAttribute("d", "M0,0");
      // mast stub, counter-jib + weight, A-frame + pendants
      if (o.mast) { const w = o.mast.w ?? d * 1.1, cx = G.root[0] + G.f * (o.mast.dx ?? 0), y0 = G.root[1] + d, y1 = y0 + (o.mast.h ?? d * 4), m = lattice([cx - w / 2, y0], [cx - w / 2, y1], [1, 0], w, Math.max(2, Math.round((y1 - y0) / w)), 1, true); ch += " " + m.ch; dg += " " + m.dg; }
      let wt = "M0,0", pend = "";
      if (o.counter) { const cl = o.counter.len ?? o.len * 0.3, a = G.root, b = G.p3 ? [a[0] - cl * G.p3[0], a[1] - cl * G.p3[1]] : [a[0] - G.f * cl, a[1]], c = lattice(a, b, [0, 1], d * 0.8, Math.max(2, Math.round(cl / d)), 1, false); ch += " " + c.ch; dg += " " + c.dg;
        if (o.counter.weight !== false) { const wx = G.p3 ? b[0] : b[0] + G.f * d * 0.2, wy = G.p3 ? b[1] : a[1], ww = d * 1.6; wt = `M${f1(wx - ww / 2)},${f1(wy + d * 0.8)} L${f1(wx + ww / 2)},${f1(wy + d * 0.8)} L${f1(wx + ww / 2)},${f1(wy + d * 2.6)} L${f1(wx - ww / 2)},${f1(wy + d * 2.6)} Z`; }
        if (o.apex) pend += `M${f1(a[0])},${f1(a[1] - o.apex)} L${P2(b)} `; }
      if (o.apex) { const a = G.root, ap = [a[0], a[1] - o.apex]; dg += ` M${P2([a[0] - G.f * d * 0.5, a[1]])} L${P2(ap)} L${P2([a[0] + G.f * d * 0.5, a[1]])}`; if (!G.broken) pend += `M${P2(ap)} L${P2(jibAt(G, Math.min(0.75, G.bu)))} `; }
      E.cIk.setAttribute("d", ch); E.cCl.setAttribute("d", ch); E.dIk.setAttribute("d", dg); E.dCl.setAttribute("d", dg); E.walk.setAttribute("d", walk || "M0,0"); E.wt.setAttribute("d", wt); E.pend.setAttribute("d", pend || "M0,0");
      // trolley under the bottom chord
      if (o.trolley != null) { const u = clamp(kv(o.trolley, t, 0.5), 0.02, 0.98), p = jibAt(G, u, true), w = d * 0.9, h = d * 0.3; E.trol.setAttribute("d", `M${f1(p[0] - w / 2)},${f1(p[1])} L${f1(p[0] + w / 2)},${f1(p[1])} L${f1(p[0] + w / 2)},${f1(p[1] + h)} L${f1(p[0] - w / 2)},${f1(p[1] + h)} Z`); } else E.trol.setAttribute("d", "M0,0");
      // tip light
      const lit = o.tip_light ? ((t * (o.blink ?? 1)) % 1 < 0.5 || o.blink === 0) : false, r = Math.max(2.5, d * 0.16), tp = [G.tip[0] - G.n2[0] * r * 1.2, G.tip[1] - G.n2[1] * r * 1.2];
      E.lamp.setAttribute("cx", f1(tp[0])); E.lamp.setAttribute("cy", f1(tp[1])); E.lamp.setAttribute("r", f1(o.tip_light ? r : 0)); E.lamp.setAttribute("fill", lit ? "#ff4a32" : "#7a1410");
      E.halo.setAttribute("cx", f1(tp[0])); E.halo.setAttribute("cy", f1(tp[1])); E.halo.setAttribute("r", f1(r * 2.3)); E.halo.setAttribute("opacity", lit ? 0.3 : 0);
      // tear: sparks at the root as it goes, dust + sparks where the tip lands
      let spk = "", dust = ["", 0];
      if (o.tear) {
        const T = o.tear, dur = T.dur ?? 1.5, lt = T.at + dur, g0 = jibGeo(o, S, T.at), brk = [g0.root[0] + g0.e0[0] * d * 0.9, g0.root[1] + g0.e0[1] * d * 0.9];
        if (T.sparks !== false) {
          spk += sparkD(t, (tb) => (tb >= T.at && tb < T.at + 0.5 ? { on: true, x: brk[0], y: brk[1], dir: -Math.PI / 2, spread: 2.6 } : null), 24, 0.6, 280, "jt" + (o.id || ""), 900, 12);
          const gl = jibGeo(o, S, lt + 0.01); spk += sparkD(t, (tb) => (tb >= lt && tb < lt + 0.35 ? { on: true, x: gl.tip[0], y: gl.tip[1], dir: -Math.PI / 2, spread: 2.8 } : null), 30, 0.6, 360, "jl" + (o.id || ""), 1000, 12);
        }
        if (T.dust !== false && t >= lt) { const gl = jibGeo(o, S, lt + 0.01); dust = dustD(t, lt, gl.tip[0] - G.f * gl.L * 0.08, gl.tip[1] + d * 0.5, Math.max(120, gl.L * 0.35), 12, "jd" + (o.id || ""), 1.8); }
      }
      E.spk.setAttribute("d", spk || "M0,0"); E.spk2.setAttribute("d", spk || "M0,0"); E.dust.setAttribute("d", dust[0] || "M0,0"); E.dust.setAttribute("opacity", f3(dust[1]));
      o._z = o.z ?? (G.root[1] + d);
    }
    function jibPoint(o, name, t, S) { return leanPt(o.lean != null ? jibLean(o, S, t) : null, jibPoint0(o, name, t, S)); }
    function jibPoint0(o, name, t, S) {
      const G = jibGeo(o, S, t);
      if (name === "root") return G.root; if (name === "tip" || name === "end") return G.tip; if (name === "pivot") return G.pv;
      if (name === "trolley") return jibAt(G, clamp(kv(o.trolley, t, 0.5), 0.02, 0.98), true);
      if (name === "apex" && o.apex) return [G.root[0], G.root[1] - o.apex];
      if (name === "counter" && o.counter) return [G.root[0] - G.f * (o.counter.len ?? o.len * 0.3), G.root[1]];
      const m = /^(u|under|catwalk):?([\d.]+)$/.exec(String(name || "")); if (m) return jibAt(G, clamp(parseFloat(m[2]), 0, 1), m[1] === "under");
      return G.tip;
    }
    // ================================================================ mast_bend (fix X 2026-11-05)
    // A vertical lattice mast section with the caged ladder up its middle that BOWS sideways (the storm descent, E028 sh_s5_027):
    // { type: "mast_bend", x (centre), top, bottom (y), w (px, the mast width), bow: px | [[t, px]] (+ = bulges right), kink? (u 0..1
    // where it bulges most, 0.55), creak?: [t...] (a short shudder of the bow), creakAmp? (px, 10), shake?: [[t0, t1, px]], color?, lw?,
    // panels?, ladder?: false, cage?: false, climb?: [[t, u]] }. Top and bottom stay put; the lattice, ladder rails, rungs and cage
    // hoops follow the curve. Point / seat `u:0.4` = the ladder centre at u (0 top ... 1 bottom); seat "climb" follows the `climb` keys
    // (actor `ride: "<id>", seat: "climb"` + a `cycle` step). Pair with a `plate_patch` over the painted mast.
    function mbX(o, u, t) {
      let b = kv(o.bow, t, 0); for (const c of o.creak || []) { const q = t - c; if (q > 0 && q < 1.4) b += (o.creakAmp ?? 10) * Math.exp(-3 * q) * Math.sin(24 * q); }
      const k = o.kink ?? 0.55, sh = u < k ? Math.sin(Math.PI / 2 * u / k) : Math.sin(Math.PI / 2 * (1 - u) / (1 - k));
      let x = o.x + b * Math.pow(Math.max(0, sh), 1.4);
      for (const [a, c, amp] of o.shake || []) if (t >= a && t < c) x += (amp ?? 3) * Math.sin(t * 57.3 + u * 3) * Math.sin(Math.PI * u);
      return x;
    }
    const mbY = (o, u) => o.top + (o.bottom - o.top) * u;
    OBJ.mast_bend = {
      make(g, o) {
        const E = { G: el("g", {}, g) }, col = o.color || "#b8892c", lw = o.lw ?? 3.4;
        E.ik = mkP(E.G, { stroke: INK, "stroke-width": f1(lw * 3) }); E.cl = mkP(E.G, { stroke: col, "stroke-width": f1(lw * 1.5) });
        E.cage = mkP(E.G, { stroke: "#2a2d33", "stroke-width": f1(lw * 1.2) });
        E.lad = mkP(E.G, { stroke: INK, "stroke-width": f1(lw * 1.6) }); E.ladC = mkP(E.G, { stroke: "#6c7178", "stroke-width": f1(lw * 0.7) });
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const w = o.w ?? 220, H = o.bottom - o.top, N = 28, pts = (dx) => { let d = ""; for (let i = 0; i <= N; i++) { const u = i / N; d += `${i ? "L" : "M"}${f1(mbX(o, u, t) + dx)},${f1(mbY(o, u))} `; } return d; };
        let ch = pts(-w / 2) + pts(w / 2); const np = o.panels ?? Math.max(3, Math.round(H / (w * 0.8)));
        for (let i = 0; i < np; i++) { const u0 = i / np, u1 = (i + 1) / np, a = [mbX(o, u0, t), mbY(o, u0)], b = [mbX(o, u1, t), mbY(o, u1)], um = (u0 + u1) / 2, m = [mbX(o, um, t), mbY(o, um)];
          ch += `M${f1(a[0] - w / 2)},${f1(a[1])} L${f1(a[0] + w / 2)},${f1(a[1])} M${f1(a[0] - w / 2)},${f1(a[1])} L${f1(m[0])},${f1(m[1])} L${f1(b[0] + w / 2)},${f1(b[1])} M${f1(a[0] + w / 2)},${f1(a[1])} L${f1(m[0])},${f1(m[1])} L${f1(b[0] - w / 2)},${f1(b[1])} `; }
        const yb = mbY(o, 1), xb = mbX(o, 1, t); ch += `M${f1(xb - w / 2)},${f1(yb)} L${f1(xb + w / 2)},${f1(yb)}`;
        E.ik.setAttribute("d", ch); E.cl.setAttribute("d", ch);
        let lad = "", cage = "";
        if (o.ladder !== false) { const rw = w * 0.09; lad = pts(-rw) + pts(rw); const nr = Math.round(H / (w * 0.14)); for (let i = 1; i < nr; i++) { const u = i / nr, x = mbX(o, u, t), y = mbY(o, u); lad += `M${f1(x - rw)},${f1(y)} L${f1(x + rw)},${f1(y)} `; } }
        if (o.cage !== false) { const cw = w * 0.2, nh = Math.round(H / (w * 0.42)); cage = pts(-cw) + pts(cw); for (let i = 1; i < nh; i++) { const u = i / nh, x = mbX(o, u, t), y = mbY(o, u); cage += `M${f1(x - cw)},${f1(y)} Q${f1(x)},${f1(y + w * 0.07)} ${f1(x + cw)},${f1(y)} `; } }
        E.lad.setAttribute("d", lad || "M0,0"); E.ladC.setAttribute("d", lad || "M0,0"); E.cage.setAttribute("d", cage || "M0,0");
        o._z = o.z ?? yb;
      },
      point(E, o, name, t) { const m = /([\d.]+)/.exec(String(name || "")), u = m ? clamp(parseFloat(m[1]), 0, 1) : 0.5; return [mbX(o, u, t), mbY(o, u)]; },
      seat(o, sk, t, S) {
        const m = /u:?([\d.]+)/.exec(String(sk || "")), u = sk === "climb" ? clamp(kv(o.climb, t, 0.2), 0, 1) : m ? clamp(parseFloat(m[1]), 0, 1) : 0.5, y = mbY(o, u), x = mbX(o, u, t);
        const dx = mbX(o, Math.min(1, u + 0.02), t) - mbX(o, Math.max(0, u - 0.02), t), dy = mbY(o, Math.min(1, u + 0.02)) - mbY(o, Math.max(0, u - 0.02));
        return { x, y: y + (o.seatDy ?? 0), s: o.s || scaleAt(S.plate, o.bottom), rot: Math.atan2(-dx, dy) / D2R * 0.8, z: (o.z ?? o.bottom) + 1, face: 1, pose: o.seatPose };
      },
    };
    // ================================================================ rig_fall (fix X 2026-11-05)
    // A torn piece of the rig (grey steel deck slab + its grey mesh screen) tearing off and dropping onto a surface (E028 sh_s5_031):
    // { type: "rig_fall", from: [x, y] (its centre where it hangs), to: [x, y] (where its centre lands), rot0? (deg, 0), rot1? (deg, the
    // slope it ends at, e.g. -24), w? (px, 520), h? (deck thickness px, 30), mesh? (px screen height, 120; 0 = none), scale?, at (tears
    // off), hang? (s it sags and creaks before letting go, 0.6), dur? (fall s, 0.75), sag? (deg it tips while hanging, 8), bounce?,
    // dust?: false, sparks?: false, color? }. Lands with one bounce, a dust burst and sparks. Points `top` (high end), `low`, centre.
    function rfState(o, t) {
      const at = o.at ?? 0.3, hang = o.hang ?? 0.6, dur = o.dur ?? 0.75, r0 = o.rot0 ?? 0, r1 = o.rot1 ?? -24, sag = o.sag ?? 8;
      if (t < at) return { c: o.from, r: r0 };
      if (t < at + hang) { const u = (t - at) / hang; return { c: [o.from[0] + 4 * Math.sin(t * 41), o.from[1] + 6 * u], r: r0 + sag * u * u + 1.2 * Math.sin(t * 33) }; }
      const u = clamp((t - at - hang) / dur, 0, 1), e = u * u, c = [lerp(o.from[0], o.to[0], Math.sqrt(u)), lerp(o.from[1] + 6, o.to[1], e)];
      let r = lerp(r0 + sag, r1, Math.min(1, u * 1.15)); const q = t - at - hang - dur;
      if (q > 0) { r = r1 + (o.bounce ?? 3) * Math.exp(-6 * q) * Math.sin(16 * q); c[1] = o.to[1] - (o.bounceY ?? 10) * Math.exp(-7 * q) * Math.abs(Math.sin(12 * q)); }
      return { c, r };
    }
    OBJ.rig_fall = {
      make(g, o) {
        const E = { G: el("g", {}, g) }, col = o.color || "#8c9196", w = o.w ?? 520, h = o.h ?? 30, mh = o.mesh ?? 120;
        E.P = el("g", {}, E.G);
        if (mh) {
          el("path", { d: `M${-w / 2},${-mh} L${w / 2},${-mh} L${w / 2},0 L${-w / 2},0 Z`, fill: "#3b4047", "fill-opacity": 0.35, stroke: "none" }, E.P);
          let m = ""; for (let x = -w / 2 + 12; x < w / 2; x += 14) m += `M${x},${-mh} L${x + 10},0 M${x + 10},${-mh} L${x},0 `;
          el("path", { d: m, fill: "none", stroke: "#9aa1a8", "stroke-width": 1.2, opacity: 0.8 }, E.P);
          let po = ""; for (let x = -w / 2; x <= w / 2 + 1; x += w / 4) po += `M${x},0 L${x},${-mh} `;
          el("path", { d: po + `M${-w / 2},${-mh} L${w / 2},${-mh}`, fill: "none", stroke: INK, "stroke-width": 7, "stroke-linecap": "round" }, E.P);
          el("path", { d: po + `M${-w / 2},${-mh} L${w / 2},${-mh}`, fill: "none", stroke: "#a9aeb3", "stroke-width": 3.4, "stroke-linecap": "round" }, E.P);
        }
        el("path", { d: `M${-w / 2},0 L${w / 2},0 L${w / 2 - 6},${h} L${-w / 2 + 6},${h} Z`, fill: col, stroke: INK, "stroke-width": 4, "stroke-linejoin": "round" }, E.P);
        let tr = ""; for (let x = -w / 2 + 14; x < w / 2 - 8; x += 22) tr += `M${x},${h * 0.35} l8,${h * 0.3} M${x + 11},${h * 0.65} l8,${-h * 0.3} `;
        el("path", { d: tr, fill: "none", stroke: shade(col, 1.25), "stroke-width": 2 }, E.P);
        el("path", { d: `M${w / 2},${-6} l14,8 l-10,6 l16,10 l-14,6 M${-w / 2},${-4} l-12,10 l10,6 l-14,12`, fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linejoin": "round" }, E.P);
        E.fx = el("g", {}, g); E.dust = el("path", { d: "M0,0", fill: o.dustColor || "#9a958c", opacity: 0 }, E.fx);
        E.spk = mkP(E.fx, { stroke: "#ffd36a", "stroke-width": 2.6 }); E.spk2 = mkP(E.fx, { stroke: "#fffbe6", "stroke-width": 1.1 });
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); E.fx.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const st = rfState(o, t), sc = o.scale ?? 1; E.P.setAttribute("transform", `translate(${f1(st.c[0])},${f1(st.c[1])}) rotate(${f1(st.r)}) scale(${f3(sc)})`);
        const at = o.at ?? 0.3, hang = o.hang ?? 0.6, land = at + hang + (o.dur ?? 0.75), w = (o.w ?? 520) * sc;
        let spk = "";
        if (o.sparks !== false) {
          spk += sparkD(t, (tb) => (tb >= at && tb < at + hang + 0.1 ? { on: true, x: o.from[0] + w / 2 * Math.cos((o.rot0 ?? 0) * D2R), y: o.from[1], dir: -Math.PI / 2, spread: 2.4 } : null), 16, 0.5, 240, "rf1" + (o.id || ""), 900, 10);
          spk += sparkD(t, (tb) => (tb >= land && tb < land + 0.3 ? { on: true, x: o.to[0] - w * 0.4 * Math.cos((o.rot1 ?? -24) * D2R), y: o.to[1] + 20, dir: -Math.PI / 2, spread: 2.8 } : null), 26, 0.6, 330, "rf2" + (o.id || ""), 1000, 12);
        }
        E.spk.setAttribute("d", spk || "M0,0"); E.spk2.setAttribute("d", spk || "M0,0");
        const dd = o.dust === false ? ["", 0] : dustD(t, land, o.to[0], o.to[1] + 20, w * 1.1, 16, "rf" + (o.id || ""), 1.9);
        E.dust.setAttribute("d", dd[0] || "M0,0"); E.dust.setAttribute("opacity", f3(dd[1]));
        o._z = o.z ?? (st.c[1] + 40);
      },
      point(E, o, name, t) { const st = rfState(o, t), w = (o.w ?? 520) * (o.scale ?? 1) / 2, a = st.r * D2R, d = [Math.cos(a) * w, Math.sin(a) * w]; return name === "low" ? [st.c[0] - d[0], st.c[1] - d[1]] : name === "top" ? [st.c[0] + d[0], st.c[1] + d[1]] : st.c; },
    };
    OBJ.jib = { make: (g, o) => makeJib(g, o), draw: (E, o, t, on, S) => drawJib(E, o, t, on, S),
      point(E, o, name, t, S) { return jibPoint(o, name, t, S); },
      seat(o, sk, t, S) { // standing on the catwalk at u ("u:0.4"); rotates with the slope
        const G = jibGeo(o, S, t), m = /([\d.]+)/.exec(String(sk || "")), u = m ? clamp(parseFloat(m[1]), 0, 1) : 0.3, p = jibAt(G, u), n = u <= G.bu ? G.n1 : G.n2, a = u <= G.bu ? G.ang : G.ang - G.bk;
        const lw = clamp(G.d * 0.09, 1, 3.4) * 1.8, LN = o.lean != null ? jibLean(o, S, t) : null, pp = leanPt(LN, [p[0] - n[0] * lw, p[1] - n[1] * lw]);
        return { x: pp[0], y: pp[1], s: o.s || scaleAt(S.plate, p[1]), rot: -G.f * a + (LN ? LN.a : 0), z: (o.z ?? G.root[1] + G.d) + 1, face: G.f, pose: "stand" };
      } };

    // ================================================================ crane_tie: one wire between two points
    function makeTie(g, o) { const E = { G: el("g", {}, g) }; E.ink = mkP(E.G, { stroke: INK }); E.core = mkP(E.G, { stroke: o.color || "#a9b1b8" }); E.coil = mkP(E.G, { stroke: INK }); E.spk = mkP(E.G, { stroke: "#ffd36a", "stroke-width": 2.4 }); return E; }
    function drawTie(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const a = ptAt(S, o.from, t), b = ptAt(S, o.to, t); if (!a || !b) { E.G.setAttribute("opacity", 0); return; }
      const w = o.w ?? 3, dist = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, taut = clamp(kv(o.taut, t, 1), 0, 1), sag = (o.sag ?? 0.3 * dist) * Math.pow(1 - taut, 1.4) + dist * 0.004;
      let tw = 0; for (const tt of o.twang || []) { const q = t - tt; if (q >= 0 && q < 1.2) tw += (o.twangAmp ?? 7) * Math.exp(-5 * q) * Math.sin(42 * q); }
      const nx = -(b[1] - a[1]) / dist, ny = (b[0] - a[0]) / dist;
      let d;
      if (o.snap != null && t >= o.snap) { // snapped at the middle: each half whips and falls to hang from its end
        const q = t - o.snap, hl = dist / 2, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], half = (p0, dir) => { const a0 = Math.atan2(dir[1], dir[0]), u = 1 - Math.exp(-3.2 * q), target = Math.PI / 2, ang = a0 + (target - a0) * u + 0.5 * Math.exp(-2.5 * q) * Math.sin(10 * q), e = [p0[0] + Math.cos(ang) * hl * 0.98, p0[1] + Math.sin(ang) * hl * 0.98], c = [(p0[0] + e[0]) / 2 + Math.sin(q * 17) * 14 * Math.exp(-3 * q), (p0[1] + e[1]) / 2 + 10]; return `M${P2(p0)} Q${P2(c)} ${P2(e)} `; };
        d = half(a, [m[0] - a[0], m[1] - a[1]]) + half(b, [m[0] - b[0], m[1] - b[1]]);
        E.spk.setAttribute("d", sparkD(t, (tb) => (tb >= o.snap && tb < o.snap + 0.15 ? { on: true, x: m[0], y: m[1], dir: -Math.PI / 2, spread: 3 } : null), 18, 0.5, 300, "tie" + (o.id || ""), 900, 9));
      } else { const c = [(a[0] + b[0]) / 2 + nx * tw, (a[1] + b[1]) / 2 + sag * 2 + ny * tw]; d = `M${P2(a)} Q${P2(c)} ${P2(b)}`; E.spk.setAttribute("d", "M0,0"); }
      E.ink.setAttribute("d", d); E.core.setAttribute("d", d); E.ink.setAttribute("stroke-width", f1(w * 1.9)); E.core.setAttribute("stroke-width", f1(Math.max(0.6, w * 0.6)));
      if (o.wrap && !(o.snap != null && t >= o.snap)) { const r = o.wrapR ?? 9, n = o.wrap === true ? 3 : o.wrap; let c = ""; for (let i = 0; i < n; i++) { const cx = b[0] + (i - (n - 1) / 2) * r * 0.7, cy = b[1]; c += `M${f1(cx - r * 0.35)},${f1(cy - r)} a${f1(r * 0.35)},${f1(r)} 0 1,0 0.1,0 `; } E.coil.setAttribute("d", c); E.coil.setAttribute("stroke-width", f1(w * 1.2)); } else E.coil.setAttribute("d", "M0,0");
    }
    OBJ.crane_tie = { make: (g, o) => makeTie(g, o), draw: (E, o, t, on, S) => drawTie(E, o, t, on, S) };

    // ================================================================ mobile_crane (white truck crane, side view, rig units)
    // carrier ≈ 11 m (x −330 … 322), wheels r 30, boom pivot (−250, −230), base boom 600 (≈ 10.5 m)
    const MC = { pivot: [-250, -230], L0: 600, wheels: [270, 190, -130, -215], out: [120, -300] };
    function mcState(o, t) { const out = clamp(kv(o.outriggers, t, 0), 0, 1), lift = 7 * smooth(seg(out, 0.85, 1)), ang = kv(o.boom, t, 0), ext = clamp(kv(o.ext, t, 0), 0, 1), Lmax = (o.max ?? 40) * MU; return { out, lift, ang, ext, e: ext * Math.max(0, Lmax - MC.L0) / 3 }; }
    function mcLocal(o, t, p, S) { const s = o.s || scaleAt(S.plate, o.y) * (o.scale || 1), f = o.face || 1; return [o.x + f * p[0] * s, o.y + p[1] * s]; }
    function mcBoomPt(o, t, bx, by) { const st = mcState(o, t), q = rot2([bx, by], -st.ang * D2R); return [MC.pivot[0] + q[0], MC.pivot[1] - st.lift + q[1]]; }
    function makeMC(g, o) {
      const E = { G: el("g", {}, g) }, W = o.color || "#f2f2ee", GR = "#9aa1a7", glass = "#3c5a72";
      E.back = el("g", {}); if (g.parentNode) g.parentNode.insertBefore(E.back, g);
      E.bk = el("g", {}, E.back); el("path", { d: "M-160,-108 L-160,-192 L-84,-192 L-76,-108 Z", fill: "#23292f" }, E.bk); // the operator cab inside
      const G = E.G;
      el("ellipse", { cx: 0, cy: 1, rx: 330, ry: 5, fill: "#000", opacity: 0.2 }, G);
      E.body = el("g", {}, G);
      const P = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 3.2, "stroke-linejoin": "round" }, E.body);
      P("M-330,-40 L322,-40 L322,-62 L-330,-62 Z", "#3b3f44", 2.4); // chassis
      P("M-330,-60 L-330,-100 L226,-100 L226,-60 Z", W); // deck + fenders
      P("M-330,-82 L226,-82", "none", 2);
      for (const x of MC.out) P(`M${x - 13},-98 L${x + 13},-98 L${x + 13},-64 L${x - 13},-64 Z`, GR, 2.4); // outrigger boxes
      P("M226,-40 L226,-188 Q228,-198 241,-198 L292,-198 Q306,-195 311,-174 L320,-112 L322,-40 Z", W); // carrier cab
      P("M242,-185 L289,-185 Q298,-183 302,-168 L308,-126 L242,-126 Z", glass, 2.4);
      P("M226,-40 L326,-40 L326,-28 L226,-28 Z", GR, 2.4); P("M300,-70 L318,-70 L318,-58 L300,-58 Z", "#fff6c8", 2); // bumper, lamp
      // superstructure: turntable, slew house, counterweight, boom foot, operator cab (glass shows E.back's dark interior + the rider)
      P("M-300,-100 L-300,-110 L-80,-110 L-80,-100 Z", "#3b3f44", 2.2);
      P("M-322,-108 L-322,-158 L-170,-158 L-170,-108 Z", W);
      P("M-348,-104 L-348,-168 L-312,-168 L-312,-104 Z", "#8e959b");
      P("M-282,-158 L-252,-236 L-220,-158 Z", W);
      E.cyl = el("g", {}, G); E.cylB = mkP(E.cyl, { stroke: INK, "stroke-width": 20 }); E.cylBc = mkP(E.cyl, { stroke: "#cfd3d6", "stroke-width": 13 }); E.cylR = mkP(E.cyl, { stroke: INK, "stroke-width": 11 }); E.cylRc = mkP(E.cyl, { stroke: "#eef0f1", "stroke-width": 5 });
      E.boom = el("g", {}, G); E.sec = [];
      for (let k = 3; k >= 0; k--) { const h = 46 - 7 * k; E.sec[k] = el("path", { fill: k ? shade(W, 0.94 - 0.03 * k) : W, stroke: INK, "stroke-width": 3.2, "stroke-linejoin": "round" }, E.boom); E.sec[k]._h = h; }
      E.head = el("g", {}, E.boom); el("path", { d: "M-6,-20 L22,-14 L22,16 L-6,20 Z", fill: GR, stroke: INK, "stroke-width": 2.8 }, E.head); el("circle", { cx: 16, cy: 8, r: 13, fill: "#3b3f44", stroke: INK, "stroke-width": 2.8 }, E.head); el("circle", { cx: 16, cy: 8, r: 4, fill: GR }, E.head);
      E.op = el("g", {}, G);
      el("path", { d: "M-168,-104 L-168,-196 Q-166,-205 -154,-205 L-96,-205 Q-84,-203 -80,-190 L-70,-114 L-70,-104 Z M-158,-194 L-98,-194 Q-90,-192 -88,-182 L-80,-124 L-158,-124 Z", fill: W, "fill-rule": "evenodd", stroke: INK, "stroke-width": 3.2, "stroke-linejoin": "round" }, E.op);
      el("path", { d: "M-158,-194 L-98,-194 Q-90,-192 -88,-182 L-80,-124 L-158,-124 Z", fill: glass, opacity: o.glass ?? 0.42, stroke: INK, "stroke-width": 2.4 }, E.op);
      E.beacon = el("circle", { cx: -130, cy: -212, r: 7, fill: "#b8742a", stroke: INK, "stroke-width": 2.2 }, E.op);
      E.wh = MC.wheels.map((x) => { const w = el("g", {}, E.body); el("circle", { cx: 0, cy: 0, r: 30, fill: "#1d1e20", stroke: INK, "stroke-width": 3 }, w); el("circle", { cx: 0, cy: 0, r: 15, fill: "#8e959b", stroke: INK, "stroke-width": 2 }, w); el("circle", { cx: 0, cy: 0, r: 4, fill: "#3b3f44" }, w); return { x, w }; });
      E.legs = el("g", {}, G); E.legP = []; for (const x of MC.out) { const beam = el("path", { fill: GR, stroke: INK, "stroke-width": 3 }, E.legs), jack = mkP(E.legs, { stroke: INK, "stroke-width": 9 }), jc = mkP(E.legs, { stroke: "#c9ced2", "stroke-width": 5 }), pad = el("path", { fill: "#3b3f44", stroke: INK, "stroke-width": 2.6 }, E.legs); E.legP.push({ x, beam, jack, jc, pad }); }
      return E;
    }
    function drawMC(E, o, t, on, S) {
      adopt28(E, o, S);
      const s = o.s || scaleAt(S.plate, o.y) * (o.scale || 1), f = o.face || 1, st = mcState(o, t);
      for (const gg of [E.G, E.back]) { gg.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y)}) scale(${f3(f * s)},${f3(s)})`); gg.setAttribute("opacity", on ? 1 : 0); }
      const up = `translate(0,${f1(-st.lift)})`; E.body.setAttribute("transform", up); E.op.setAttribute("transform", up); E.bk.setAttribute("transform", up);
      E.wh.forEach((w) => w.w.setAttribute("transform", `translate(${w.x},-30)`));
      const u1 = smooth(seg(st.out, 0, 0.5)), u2 = smooth(seg(st.out, 0.5, 1));
      E.legP.forEach((L) => { const y0 = -64 - st.lift, yb = y0 + 16 * u1, padY = lerp(yb + 4, 5, u2); L.beam.setAttribute("d", `M${L.x - 12},${f1(y0 - 30)} L${L.x + 12},${f1(y0 - 30)} L${L.x + 12},${f1(yb)} L${L.x - 12},${f1(yb)} Z`); const jd = `M${L.x},${f1(yb)} L${L.x},${f1(padY)}`; L.jack.setAttribute("d", st.out > 0.5 ? jd : "M0,0"); L.jc.setAttribute("d", st.out > 0.5 ? jd : "M0,0"); L.pad.setAttribute("d", st.out > 0.02 ? `M${L.x - 18},${f1(padY)} L${L.x + 18},${f1(padY)} L${L.x + 18},${f1(padY + 6)} L${L.x - 18},${f1(padY + 6)} Z` : "M0,0"); });
      E.boom.setAttribute("transform", `translate(${MC.pivot[0]},${f1(MC.pivot[1] - st.lift)}) rotate(${f1(-st.ang)})`);
      for (let k = 0; k < 4; k++) { const h = E.sec[k]._h, x0 = -30 + k * 14 + k * st.e, x1 = MC.L0 + k * st.e; E.sec[k].setAttribute("d", `M${f1(x0)},${f1(-h / 2)} L${f1(x1)},${f1(-h / 2 + 2)} L${f1(x1)},${f1(h / 2 - 2)} L${f1(x0)},${f1(h / 2)} Z`); }
      E.head.setAttribute("transform", `translate(${f1(MC.L0 + 3 * st.e)},0)`);
      const base = [-150, -112 - st.lift], tgt = mcBoomPt(o, t, MC.L0 * 0.36, 24), mid = [lerp(base[0], tgt[0], 0.6), lerp(base[1], tgt[1], 0.6)];
      E.cylB.setAttribute("d", `M${P2(base)} L${P2(mid)}`); E.cylBc.setAttribute("d", `M${P2(base)} L${P2(mid)}`); E.cylR.setAttribute("d", `M${P2(mid)} L${P2(tgt)}`); E.cylRc.setAttribute("d", `M${P2(mid)} L${P2(tgt)}`);
      E.beacon.setAttribute("fill", ranges(o.beacon, t) && Math.sin(t * 12) > 0 ? "#ffb12a" : "#b8742a");
      o._z = o.z ?? o.y;
    }
    OBJ.mobile_crane = { make: (g, o) => makeMC(g, o), draw: (E, o, t, on, S) => drawMC(E, o, t, on, S),
      point(E, o, name, t, S) {
        if (name === "tip" || name === "head" || name == null) { const st = mcState(o, t); return mcLocal(o, t, mcBoomPt(o, t, MC.L0 + 3 * st.e + 16, 8 + 13), S); }
        if (name === "pivot") return mcLocal(o, t, mcBoomPt(o, t, 0, 0), S);
        if (name === "cab_door") return mcLocal(o, t, [-120, 0], S);
        if (name === "truck_door") return mcLocal(o, t, [270, 0], S);
        if (Array.isArray(name)) return mcLocal(o, t, name, S);
        return mcLocal(o, t, [0, 0], S);
      },
      seat(o, sk, t, S) { const s = o.s || scaleAt(S.plate, o.y) * (o.scale || 1), st = mcState(o, t), q = sk === "driver" ? [262, -70 - st.lift] : [-122, -112 - st.lift], p = mcLocal(o, t, q, S); return { x: p[0], y: p[1], s, z: (o.z ?? o.y) - 1, face: o.face || 1, pose: "sit_chair" }; } };

    // ================================================================ hookcam: the cab monitor's view down the hook
    function makeHC(g, o, id) {
      const W = 400, Hh = o.h || 300, [p0, p1, p3] = o.quad;
      const M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]];
      const G = el("g", { opacity: 0, transform: `matrix(${M.map((v) => v.toFixed(4)).join(",")})` }, g), cid = id28("hc");
      el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 6 }, el("clipPath", { id: cid }, el("defs", {}, G)));
      const C = el("g", { "clip-path": `url(#${cid})` }, G);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#0b1a22" }, C);
      const E = { G, W, Hh };
      E.img = el("g", {}, C);
      if (o.insidePlate) el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", o.insidePlate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, E.img);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#9fd8ff", opacity: 0.08 }, C);
      E.hk = el("g", {}, C);
      if (o.hook !== false) { el("path", { d: "M-15,-11 L15,-11 L15,11 L-15,11 Z", fill: "#ec7a1e", stroke: INK, "stroke-width": 2.4 }, E.hk); el("path", { d: "M-15,-11 L-4,-11 L-15,2 Z M15,11 L4,11 L15,-2 Z", fill: "#1c1d1f" }, E.hk); el("circle", { cx: 0, cy: 0, r: 4, fill: "#1c1d1f" }, E.hk); }
      if (o.load) { const L = o.load; el("rect", { x: -(L.w || 70) / 2, y: 14, width: L.w || 70, height: L.h || 30, fill: L.color || "#8b939a", stroke: INK, "stroke-width": 2.4 }, E.hk); }
      const cr = "#7dff9a";
      if (o.cross !== false) el("path", { d: `M${W / 2},${Hh / 2 - 60} L${W / 2},${Hh / 2 - 22} M${W / 2},${Hh / 2 + 22} L${W / 2},${Hh / 2 + 60} M${W / 2 - 60},${Hh / 2} L${W / 2 - 22},${Hh / 2} M${W / 2 + 22},${Hh / 2} L${W / 2 + 60},${Hh / 2} M14,40 L14,14 L40,14 M${W - 40},14 L${W - 14},14 L${W - 14},40 M14,${Hh - 40} L14,${Hh - 14} L40,${Hh - 14} M${W - 40},${Hh - 14} L${W - 14},${Hh - 14} L${W - 14},${Hh - 40}`, fill: "none", stroke: cr, "stroke-width": 2.4, opacity: 0.9 }, C);
      for (let y = 0; y < Hh; y += 6) el("rect", { x: 0, y, width: W, height: 2, fill: "#000", opacity: 0.1 }, C);
      E.rows = (o.readouts || []).map((r, i) => { const bg = el("rect", { x: 10, y: Hh - 28 - (o.readouts.length - 1 - i) * 30 - 18, width: 168, height: 26, rx: 3, fill: "#000", opacity: 0.55 }, C); const tx = el("text", { x: 18, y: Hh - 28 - (o.readouts.length - 1 - i) * 30, "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": 19, fill: cr }, C); return { r, bg, tx }; });
      E.frame = el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "none", stroke: "#141414", "stroke-width": 6, rx: 6 }, G);
      E.glow = el("rect", { x: -30, y: -30, width: W + 60, height: Hh + 60, rx: 40, fill: "#bfe9ff", opacity: 0 }, G); G.insertBefore(E.glow, G.firstChild);
      return E;
    }
    function drawHC(E, o, t, on) {
      const fl = o.flicker ? (Math.sin(t * 41) > 0.9 ? 0.55 : 1) : 1; E.G.setAttribute("opacity", on ? fl : 0); E.glow.setAttribute("opacity", on ? 0.12 * fl : 0); if (!on) return;
      const v = o.view ? (Array.isArray(o.view[0]) ? [0, 1, 2].map((i) => keyAt(o.view.map((k) => [k[0], k[1][i]]), t, 0)) : o.view) : [960, 540, 1];
      const sw = o.sway ?? 0, ox = sw * Math.sin(t * 0.9), oy = sw * 0.6 * Math.sin(t * 1.3 + 1), k = E.W * (v[2] || 1) / 1920;
      E.img.setAttribute("transform", `translate(${f1(E.W / 2 + ox)},${f1(E.Hh / 2 + oy)}) scale(${f3(k)}) translate(${f1(-v[0])},${f1(-v[1])})`);
      const hs = o.hookScale ?? 1; E.hk.setAttribute("transform", `translate(${f1(E.W / 2)},${f1(E.Hh / 2)}) scale(${f3(hs)})`);
      const alarm = ranges(o.alarm, t), blink = alarm && (t * 3) % 1 < 0.5;
      E.rows.forEach(({ r, bg, tx }, i) => { const val = Array.isArray(r.value) ? (r.value.filter((q) => q[0] <= t).pop() || r.value[0])[1] : r.value; tx.textContent = `${r.label || ""} ${val ?? ""}`.trim(); const red = alarm && (r.alarm ?? i === 0); tx.setAttribute("fill", red ? (blink ? "#ffffff" : "#ff4a3a") : "#7dff9a"); bg.setAttribute("fill", red && blink ? "#c0201a" : "#000"); });
      E.frame.setAttribute("stroke", alarm && blink ? "#ff3b2a" : "#141414");
    }
    OBJ.hookcam = { make: (g, o, id) => makeHC(g, o, id), draw: (E, o, t, on) => drawHC(E, o, t, on) };

    // ================================================================ plate_patch: hide a painted thing with nearby plate texture
    function makePatch(g, o) {
      const S = o._stage, mid = id28("pm"), defs = el("defs", {}, g), pts = o.region || (o.box ? [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]] : []);
      const mk = el("mask", { id: mid, maskUnits: "userSpaceOnUse", x: -2000, y: -2000, width: 6000, height: 5000 }, defs);
      let filt = null; if (o.feather) { const fid = id28("pf"), fe = el("filter", { id: fid, x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: o.feather }, fe); filt = `url(#${fid})`; }
      const [dx, dy] = o.from || [0, -80];
      el("polygon", { points: pts.map((p) => `${f1(p[0] + dx)},${f1(p[1] + dy)}`).join(" "), fill: "#fff", ...(filt ? { filter: filt } : {}) }, mk);
      const G = el("g", { transform: `translate(${f1(-dx)},${f1(-dy)})` }, g);
      const img = plateImage(S, G, { mask: `url(#${mid})` }, o.insidePlate || S.plate);
      const bb = pts.length ? [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1]))] : [0, 0, 0, 0];
      return { img: G, base: `translate(${f1(-dx)},${f1(-dy)})`, pv: o.pivot || [(bb[0] + bb[2]) / 2, bb[3]] };
    }
    // fix X 2026-11-05: `rock: [[t0, t1, px], …]` heaves the patched piece (a painted bus rocked by the dead: lift + tilt about
    // `pivot`, default the bottom middle); use `from: [0, 0]` (the piece itself), `layer: "actors"` + `z` to sort it with the crowd.
    OBJ.plate_patch = { make: (g, o) => makePatch(g, o), draw: (E, o, t, on) => { const a = on ? (o.fade ? smooth(seg(t, o.at ?? 0, (o.at ?? 0) + o.fade)) : 1) : 0; E.img.setAttribute("opacity", f3(a));
      if (o.rock) { let dy = 0, r = 0; for (const [a0, b0, amp] of o.rock) if (t >= a0 && t < b0) { const q = t - a0, w = Math.sin(q * 2 * Math.PI * (o.rockHz ?? 1.6)), k = smooth(clamp(q / 0.3, 0, 1)) * smooth(clamp((b0 - t) / 0.2, 0, 1)); dy -= (amp ?? 6) * Math.abs(w) * k; r += (amp ?? 6) * 0.22 * w * k; }
        E.img.setAttribute("transform", `translate(0,${f1(dy)}) rotate(${f3(r)} ${f1(E.pv[0])} ${f1(E.pv[1])}) ${E.base}`); } } };

    // ================================================================ vehicle tip: a side-view vehicle rolls over onto its side
    // tip: { at, dur? (1.1), dir: "away" (default: the underside + wheels come to face the camera) | "toward" (the roof comes to
    //   face the camera), to? (deg, 90), depth? (rig units, the vehicle's width; default 0.85 × its height), push?: [[t0, t1]]
    //   (rocking before it goes), dust? (true) }
    if (OBJ.vehicle && !OBJ.vehicle.__e28) {
      const m0 = OBJ.vehicle.make, d0 = OBJ.vehicle.draw;
      OBJ.vehicle.make = (g, o, id) => {
        const V = m0(g, o, id); if (!o.tip) return V;
        const M = V.M, xs = [], ys = []; for (const m of String(M.body || "").matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) { xs.push(+m[1]); ys.push(+m[2]); }
        const T = { G: el("g", {}, g), H: ys.length ? -Math.min(...ys) : 150, x0: xs.length ? Math.min(...xs) : -M.L / 2, x1: xs.length ? Math.max(...xs) : M.L / 2 };
        T.D = o.tip.depth ?? T.H * 0.85; T.col = o.color || M.color || "#f4f4f0";
        const pj = { stroke: INK, "stroke-width": 3.2, "stroke-linejoin": "round" };
        T.roof = el("path", { fill: shade(T.col, 0.86), ...pj }, T.G); T.far = el("path", { fill: shade(T.col, 1.04), ...pj }, T.G); T.win = el("path", { fill: "#2c3e4f", ...pj, "stroke-width": 2.2 }, T.G);
        T.bot = el("path", { fill: "#3b3f44", ...pj }, T.G); T.det = el("path", { fill: "none", stroke: INK, "stroke-width": 2.4 }, T.G); T.tyres = el("path", { fill: "#1d1e20", stroke: INK, "stroke-width": 2.6 }, T.G);
        T.dust = el("path", { fill: "#b9b3a8", opacity: 0 }, g); V.tip28 = T; return V;
      };
      OBJ.vehicle.draw = (V, o, t, on, S) => {
        d0(V, o, t, on, S); const T = V.tip28; if (!T || !o.tip) return;
        const tp = o.tip, dur = tp.dur ?? 1.1, to = (tp.to ?? 90) * D2R, u = clamp((t - tp.at) / dur, 0, 1), q = t - tp.at - dur;
        let th = to * Math.pow(u, 2.2); if (q > 0) th = to - 0.07 * Math.exp(-6 * q) * Math.abs(Math.sin(10 * q));
        for (const [a, b] of tp.push || []) if (t >= a && t < b && t < tp.at) th += 0.11 * (0.5 - 0.5 * Math.cos((t - a) * 2 * Math.PI * 1.1)) * smooth(seg(t, a, a + 0.4));
        const base = V.g.getAttribute("transform") || "", away = tp.dir !== "toward", D = T.D, H = T.H, x0 = T.x0, x1 = T.x1;
        // a box seen side-on from a camera ε above (ε fades in as it goes, so the standing vehicle draws exactly as before);
        // corners (up y, toward-camera z): A near-bottom, B near-top, C far-top, Dd far-bottom; pivot = the edge it rolls over
        const ep = (tp.view ?? 28) * D2R * smooth(clamp(th / 0.5, 0, 1)), ce = Math.cos(ep), se = Math.sin(ep);
        const R3 = (y, z) => { if (away) { const zr = z + D, yy = y * Math.cos(th) + zr * Math.sin(th), zz = -y * Math.sin(th) + zr * Math.cos(th) - D; return (yy * ce - zz * se) / ce; } const yy = y * Math.cos(th) - z * Math.sin(th), zz = y * Math.sin(th) + z * Math.cos(th); return (yy * ce - zz * se) / ce; };
        const uA = R3(0, 0), uB = R3(H, 0), uC = R3(H, -D), uD = R3(0, -D);
        const near = uB - uA > 0.5;
        V.g.setAttribute("transform", base + ` translate(0,${f1(-uA)}) scale(1,${f3(near ? (uB - uA) / H : 0.001)})`);
        if (!near) V.g.setAttribute("opacity", 0);
        T.G.setAttribute("transform", base.replace(/ rotate\([^)]*\)/, "")); T.G.setAttribute("opacity", on ? 1 : 0);
        const band = (u0, u1) => `M${x0},${f1(-u0)} L${x1},${f1(-u0)} L${x1},${f1(-u1)} L${x0},${f1(-u1)} Z `;
        let roof = "", far = "", win = "", bot = "", ty = "", det = "";
        if (th > 0.01) {
          if (uC - uB > 0.5) { roof = band(uB, uC); const h = uC - uB; if (h > 10) det += `M${f1(x0 + (x1 - x0) * 0.3)},${f1(-uB - h * 0.3)} l40,0 l0,${f1(-h * 0.4)} l-40,0 Z M${f1(x0 + (x1 - x0) * 0.62)},${f1(-uB - h * 0.25)} l60,0 l0,${f1(-h * 0.5)} l-60,0 Z `; }
          if (uD - uC > 0.5) { far = band(uC, uD); const h = uD - uC; for (let x = x0 + 18; x < x1 - 40; x += 62) win += `M${f1(x)},${f1(-uC - h * 0.42)} l50,0 l0,${f1(-h * 0.36)} l-50,0 Z `; det += `M${x0},${f1(-uC - h * 0.18)} L${x1},${f1(-uC - h * 0.18)} `; }
          if (!away && uD > uC + 0.5 && !tp.under) { const k = smooth(clamp((th - 0.6) / 0.6, 0, 1)); for (const [wx, wr] of V.M.wheels || []) ty += `M${f1(wx - wr)},${f1(-uD + 2)} a${f1(wr)},${f1(wr * 0.6 * k + 0.1)} 0 0,1 ${f1(2 * wr)},0 Z `; } // the far wheels stick up over the top edge
          if (!away && tp.under && uD > uC + 0.5) { // fix X 2026-11-05: `under: true` — the underside shows over the top edge: chassis rails, axles, wheels in the air
            const k = smooth(clamp((th - 0.5) / 0.7, 0, 1)), hc = H * 0.16 * k, y0 = -uD; if (hc > 0.5) { bot = `M${x0 + 8},${f1(y0)} L${x1 - 8},${f1(y0)} L${x1 - 14},${f1(y0 - hc)} L${x0 + 14},${f1(y0 - hc)} Z `;
              det += `M${x0 + 16},${f1(y0 - hc * 0.5)} L${x1 - 16},${f1(y0 - hc * 0.5)} `;
              for (const [wx, wr] of V.M.wheels || []) { const cy = y0 - hc - wr * 0.42 * k, ry = Math.max(0.5, wr * 0.55 * k); ty += `M${f1(wx - wr)},${f1(cy)} a${f1(wr)},${f1(ry)} 0 1,0 ${f1(2 * wr)},0 a${f1(wr)},${f1(ry)} 0 1,0 ${f1(-2 * wr)},0 Z `;
                det += `M${f1(wx)},${f1(y0 - hc * 0.2)} L${f1(wx)},${f1(cy)} M${f1(wx - wr * 0.35)},${f1(cy)} a${f1(wr * 0.35)},${f1(ry * 0.35)} 0 1,0 ${f1(wr * 0.7)},0 a${f1(wr * 0.35)},${f1(ry * 0.35)} 0 1,0 ${f1(-wr * 0.7)},0 `; }
              const xm = (x0 + x1) / 2; det += `M${f1(xm - 40)},${f1(y0 - hc * 0.15)} l80,0 l0,${f1(-hc * 0.7)} l-80,0 Z `; } }
          if (uA - uD > 0.5) { bot = band(uD, uA); const h = uA - uD; for (const [wx, wr] of V.M.wheels || []) { det += `M${wx},${f1(-uD - h * 0.15)} L${wx},${f1(-uD - h * 0.85)} `; for (const v of [0.14, 0.86]) ty += `M${f1(wx - wr)},${f1(-uD - h * v - h * 0.09)} L${f1(wx + wr)},${f1(-uD - h * v - h * 0.09)} L${f1(wx + wr)},${f1(-uD - h * v + h * 0.09)} L${f1(wx - wr)},${f1(-uD - h * v + h * 0.09)} Z `; } }
        }
        T.roof.setAttribute("d", roof || "M0,0"); T.far.setAttribute("d", far || "M0,0"); T.win.setAttribute("d", win || "M0,0"); T.bot.setAttribute("d", bot || "M0,0"); T.tyres.setAttribute("d", ty || "M0,0"); T.det.setAttribute("d", det || "M0,0");
        if (tp.dust !== false) { const dd = dustD(t, tp.at + dur * 0.92, (x0 + x1) / 2, 0, (x1 - x0) * 1.2, 14, "vt" + (o.id || ""), 1.8); T.dust.setAttribute("d", dd[0] || "M0,0"); T.dust.setAttribute("opacity", f3(on ? dd[1] : 0)); T.dust.setAttribute("transform", base.replace(/ rotate\([^)]*\)/, "")); }
      };
      Object.defineProperty(OBJ.vehicle, "__e28", { value: true, enumerable: false });
    }
  }
  // ==== H2-E028 CRANE KIT END
  // ── H2-E027 cars ── (F1 driver × zombie, 2026-11-03). Guide: H2_SHOT_GUIDE "Engine pass (H2-E027 cars)".
  // VEH roadster · rally · saloon · rocket · showcar (style a|b|c|d) · transporter · box_truck; OBJ far_lights · dashboard ·
  // turntable. The four story cars are drawn by this block (body, glass, rims, lamps, views, FX); every generic vehicle key still
  // works (moves / run / lights / hazard / tilt / pivot / sink / water / z / riders). Shared hook outside the block (one line in
  // tractorAt): car27Lift(o, t) = the jump arc / float bob in stage px (up = +).
  var C27 = null;
  function car27Lift(o, t) { return C27 && (o.jump || o.float) ? C27.lift(o, t) : 0; }
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2);
    let N27 = 0;
    const uid = (o, k) => "c27" + k + String(o.id || "v").replace(/[^a-zA-Z0-9_-]/g, "") + (N27 = N27 + 1);
    const on27 = (k, t) => k === true || (typeof k === "number" ? t >= k : Array.isArray(k) && k.some((r) => (Array.isArray(r) ? t >= r[0] && t < (r[1] ?? 1e9) : t >= r)));
    const t0Of = (k) => (typeof k === "number" ? k : Array.isArray(k) && k.length ? (Array.isArray(k[0]) ? k[0][0] : k[0]) : -1e9);
    const PP = (g, d, fill, w, ex) => el("path", Object.assign({ d, fill: fill || "none", stroke: INK, "stroke-width": w ?? 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }, ex || {}), g);
    // wheel arch, drawn while the outline runs right → left along the bottom: a half circle of radius R over the wheel centre
    const A = (x, R, yc, yb) => `L${x + R},${yb} L${x + R},${yc} A${R},${R} 0 0 0 ${x - R},${yc} L${x - R},${yb}`;
    const sc = (o, y) => o.s || (o._stage ? scaleAt(o._stage.plate, y) : 1);

    // ---------------------------------------------------------------- car specs (rig units: a person = 100 = 1.8 m; nose → +x)
    // body: outline with the arches cut; glass: window pieces (holes: riders behind show through); parts: [d, fill] over the body
    // ("shade" = body colour darkened, "lite" = lightened, "glass", "dark", "trim", any colour); lines: [d, colour, width] seams;
    // lower: the shaded lower body (clipped to the body); head / tail: lamp shapes; beamAt: headlight beam origin; haz: side
    // indicator points [front, rear]; nozzles: thruster bells under the floor; fv / rv: the head-on / tail-on drawing.
    const CS = {};
    CS.roadster = {
      L: 238, W: 110, nose: 119, tail: -118, color: "#f2f3f1", roofCol: "#1c1f23", wheels: [[70, 19], [-81, 19]], arch: 23, rim: "aero", rimCol: "#373c42", spokeCol: "#b9c0c6", caliper: "#c8322a",
      body: `M110,-9 ${A(70, 23, -19, -9)} ${A(-81, 23, -19, -9)} L-110,-9 C-116,-10 -118,-16 -118,-24 L-118,-36 C-118,-40 -116,-43 -112,-44 C-100,-48 -86,-54 -70,-59 C-50,-65 -28,-67 -10,-67 C4,-66 18,-58 32,-49 C56,-44 84,-40 104,-36 C114,-34 119,-30 119,-24 C119,-16 116,-10 110,-9 Z`,
      glass: ["M27,-50 C16,-57 4,-62 -10,-63.5 C-28,-64 -46,-61 -62,-56 L-56,-51 C-30,-50 0,-49.5 27,-50 Z"],
      lower: "M-140,-35 C-80,-38 -20,-40 40,-39 C72,-38 100,-35 140,-31 L140,10 L-140,10 Z",
      parts: [["M22,-53 C10,-61 -4,-65.6 -12,-66.2 C-32,-66.6 -52,-63 -68,-57.5 L-63,-55.4 C-47,-60.6 -29,-63.6 -10,-63.5 C4,-62 15,-57 19,-51.6 Z", "dark"],
        ["M47,-9 L47,-14 C20,-15.5 -30,-15.5 -58,-14 L-58,-9 Z", "#2a2e33"], ["M-50,-33 C-42,-37 -31,-37.5 -26,-34.5 C-33,-31.5 -43,-30.5 -50,-33 Z", "dark"],
        ["M106,-17 C110,-17.5 114,-19 117.5,-21 L117.5,-14.5 C113,-12 109,-11.5 105,-12.5 Z", "dark"], ["M-104,-9 L-111,-9 C-116,-10 -118,-14 -118,-19 L-106,-16.5 Z", "dark"],
        ["M-62,-9 L-26,-9 L-28,-6.5 L-60,-6.5 Z", "#1d2024"]],
      lines: [["M31,-47 C27,-36 26,-22 28,-13", "shade", 1.3], ["M-44,-49 C-46,-37 -46,-24 -44,-13", "shade", 1.3], ["M-104,-38.5 C-62,-42 2,-44 48,-41.8 C74,-40 94,-37.4 108,-34.6", "lite", 1.6]],
      mirror: "M31,-50.5 L35,-55.5 L45,-56 C49,-56 49.5,-51.5 45.5,-50.6 Z",
      head: ["M99,-37.4 C106,-37.8 112,-36.2 116.4,-32.8 L113.6,-30.8 C108.6,-33 103.6,-34.2 98.4,-34.6 Z"], beamAt: [115, -32],
      tails: ["M-117.6,-40.4 L-111.4,-44.2 L-106.6,-43.6 L-114,-38.6 Z"], haz: [[100, -27], [-114, -33]],
      nozzles: [[-36, -9], [-6, -9], [24, -9]], smokeAt: [70, -10],
      seats: { driver: [-14, -6.5], passenger: [-16, -6.5] }, seatLat: { driver: 0.22, passenger: -0.22 },
      crumple: { cut: 86, d: "M86,-41 C92,-46 96,-38 100,-44 C104,-39 108,-42 110,-35 C114,-31 108,-28 112,-24 C106,-21 110,-16 104,-12 L94,-11 L94,-19 A23,23 0 0 0 86,-30 Z",
        lines: "M88,-38 L96,-34 L92,-29 L100,-25 M90,-23 L98,-20", panel: "M60,-45 L84,-56 L92,-50 L72,-41 Z", crack: "M18,-51 L8,-56 L2,-60 M8,-56 L-2,-54 L-12,-57 M8,-56 L10,-62" },
      fv: { W: 110, h: 30, b: 47, r: 66, wb: 44, wt: 33, xw: 30, xwt: -6, lamp: "slim", intake: true },
      rv: { W: 110, h: 38, b: 45, r: 63, wb: 40, wt: 31, xw: -100, xwt: -55, tail: "bar" } };
    CS.rally = {
      L: 212, W: 96, nose: 106, tail: -106, color: "#1f5a38", wheels: [[64, 17], [-66, 17]], arch: 21, rim: "cross", rimCol: "#ece9df", spokeCol: "#d8d3c4", caliper: "#3b3f44", susp: 1.8, rideY: 0,
      body: `M100,-10 ${A(64, 21, -17, -10)} ${A(-66, 21, -17, -10)} L-100,-10 C-104,-10 -105.5,-13 -105.5,-18 L-105.5,-49 L-102,-57 L-93,-71 C-90,-75 -87,-77.5 -81,-77.5 L8,-78 C14,-78 18,-77 21.5,-74 L48,-52 L98,-47 C103,-46 105.5,-44 105.5,-40 L105.5,-16 C105.5,-12 103,-10 100,-10 Z`,
      glass: ["M45,-53.5 L20.5,-73.2 L-19,-73.2 L-19,-53.5 Z", "M-25.5,-73.2 L-79,-73.2 C-83,-73.2 -86,-71 -88,-67.5 L-93.5,-58.5 L-25.5,-54.5 Z"],
      lower: "M-140,-36 L140,-38 L140,10 L-140,10 Z",
      parts: [[`M90,-10 L90,-21 C90,-37 79,-44 64,-44 C49,-44 38,-37 38,-21 L38,-10 L43,-10 ${"L43,-17 A21,21 0 0 1 85,-17"} L85,-10 Z`, "shade"],
        [`M-40,-10 L-40,-21 C-40,-37 -51,-44 -66,-44 C-81,-44 -92,-37 -92,-21 L-92,-10 L-87,-10 L-87,-17 A21,21 0 0 1 -45,-17 L-45,-10 Z`, "shade"],
        ["M-7,-78 L-4.5,-86.5 L15,-86.5 C18,-86.5 20,-84.5 20,-81.5 L20,-78 Z", null], ["M13.5,-85 L18.6,-84 L18.6,-80 L13.5,-80 Z", "dark"],
        ["M105.5,-27 L105.5,-16 C105.5,-12 103,-10 100,-10 L90.5,-10 L90.5,-27 Z", "#26292c"], ["M-105.5,-27 L-105.5,-16 C-105.5,-12 -103,-10 -100,-10 L-92.5,-10 L-92.5,-27 Z", "#26292c"],
        ["M38,-14 L-40,-14 L-40,-10 L38,-10 Z", "#26292c"], ["M100,-41 L105.5,-41 L105.5,-33 L100,-33 Z", "#f2eedb"], ["M-17,-50 L-9,-50 L-9,-47.6 L-17,-47.6 Z", "#26292c"],
        ["M-103,-46 L-99,-46 L-99,-37 L-103,-37 Z", "#b0221c"], ["M-100,-12 L-112,-12 L-112,-9 L-100,-9 Z", "#6b7076"]],
      lines: [["M45,-50 L47,-15", "shade", 1.4], ["M-21.5,-53 L-21.5,-15", "shade", 1.4], ["M-24,-55 L-75,-72", "#9aa1a7", 2.2], ["M-102,-48 L44,-49", "lite", 1.4]],
      mirror: "M45,-53 L49,-59 L58,-59.5 C61,-59.5 61,-55 58,-54.5 Z",
      head: ["M100,-41 L105.5,-41 L105.5,-33 L100,-33 Z"], beamAt: [105, -37], tails: ["M-103,-46 L-99,-46 L-99,-37 L-103,-37 Z"], haz: [[101, -30], [-104, -32]],
      spots: [[84, -48], [96, -47.5]], flaps: [[40, -15], [-90, -15]], exhaust: [-108, -13], smokeAt: [60, -12], belly: [-6, -10],
      seats: { driver: [-6, -14.5], passenger: [-8, -14.5] }, seatLat: { driver: 0.22, passenger: -0.22 },
      crumple: { cut: 90, d: "M90,-48 L96,-52 L100,-46 L106,-47 L103,-38 L107,-31 L102,-24 L106,-16 L100,-10 L90,-10 Z", lines: "M92,-44 L100,-40 L94,-34 L101,-29", panel: "M58,-50 L88,-60 L94,-52 L66,-46 Z", crack: "M38,-58 L28,-64 L22,-70 M28,-64 L18,-62 L8,-66" },
      fv: { W: 96, h: 40, b: 50, r: 77, wb: 38, wt: 32, xw: 46, xwt: 22, lamp: "rect", intake: true, spots: true },
      rv: { W: 96, h: 46, b: 52, r: 76, wb: 38, wt: 33, xw: -100, xwt: -86, tail: "pair" } };
    CS.saloon = {
      L: 280, W: 112, nose: 140, tail: -139, color: "#15171a", wheels: [[88, 20], [-86, 20]], arch: 24, rim: "aero", rimCol: "#2a2e33", spokeCol: "#8e979f", caliper: "#3b3f44",
      body: `M134,-10 ${A(88, 24, -20, -10)} ${A(-86, 24, -20, -10)} L-132,-10 C-137,-11 -139,-16 -139,-24 L-139,-44 C-139,-50 -136,-53 -130,-54 C-112,-58 -96,-66 -76,-74 C-56,-80 -30,-81 -6,-80.5 C14,-79 28,-72 46,-58 C70,-54 104,-51 124,-46 C134,-43 140,-38 140,-30 L140,-22 C140,-14 138,-10 134,-10 Z`,
      glass: ["M41.5,-58.5 C30,-68 18,-75 3,-76.4 L-14,-76.6 L-14,-58.5 Z", "M-20,-58.5 L-20,-76.6 C-40,-76.4 -58,-74 -72,-69 C-80,-66 -86,-63 -93,-59 Z"],
      glassCol: "#1a2129", trim: "#c4cbd1",
      lower: "M-160,-40 C-80,-42 0,-44 60,-43 C100,-42 130,-40 160,-36 L160,10 L-160,10 Z",
      parts: [["M64,-10 L64,-15 C20,-16 -30,-16 -62,-15 L-62,-10 Z", "#0b0c0d"], ["M128,-18 C132,-18 136,-19 139,-21 L139,-14 C135,-12 131,-11.5 127,-12.5 Z", "#0b0c0d"],
        ["M30,-52.4 L40,-52.4 L40,-50.6 L30,-50.6 Z M-34,-53 L-24,-53 L-24,-51.2 L-34,-51.2 Z", "trim"]],
      lines: [["M44,-55 C47,-40 48,-26 48,-15", "#3a4047", 1.3], ["M-17,-58 L-16,-15", "#3a4047", 1.3], ["M-96,-57 C-90,-46 -89,-30 -90,-16", "#3a4047", 1.3],
        ["M-128,-50.5 C-80,-54 10,-56 70,-52.5 C100,-50.5 120,-47.5 132,-43", "#5b646d", 2], ["M-130,-30 C-60,-31 40,-32 130,-30", "#262a2f", 1.6]],
      mirror: "M44,-58 L50,-64 L62,-64.5 C66,-64.5 66,-59.5 62,-58.6 Z",
      head: ["M123,-47.2 C130,-46.4 136,-43.4 139.4,-38.6 L136.4,-36.4 C132.4,-40 127.4,-42.6 121,-44.2 Z"], beamAt: [138, -40],
      tails: ["M-139,-46.5 L-131,-53.2 L-124,-53.8 L-136,-44.2 Z"], haz: [[124, -36], [-136, -40]], smokeAt: [90, -12],
      seats: { driver: [-6, -17], passenger: [-8, -17], back: [-62, -17], back2: [-64, -17] }, seatLat: { driver: 0.22, passenger: -0.22, back: 0.22, back2: -0.22 },
      crumple: { cut: 112, d: "M112,-50 C118,-54 122,-46 128,-50 C132,-44 138,-46 136,-38 C140,-32 134,-28 138,-22 C134,-18 136,-12 130,-10 L112,-10 L112,-20 Z", lines: "M114,-46 L122,-40 L116,-34 L126,-30", panel: "M84,-52 L110,-62 L118,-55 L94,-48 Z", crack: "M30,-60 L20,-66 L12,-72 M20,-66 L8,-64 L-2,-68" },
      fv: { W: 112, h: 34, b: 55, r: 80, wb: 46, wt: 36, xw: 44, xwt: -2, lamp: "slim", intake: false },
      rv: { W: 112, h: 44, b: 56, r: 78, wb: 42, wt: 34, xw: -126, xwt: -70, tail: "bar" } };
    CS.rocket = {
      L: 258, W: 106, nose: 129, tail: -129, color: "#f4f4f2", wheels: [[78, 18], [-84, 18]], arch: 22, rim: "spoke10", rimCol: "#1f2226", spokeCol: "#c9ced3", caliper: "#e0a21a",
      body: `M120,-8 ${A(78, 22, -18, -8)} ${A(-84, 22, -18, -8)} L-124,-8 C-128,-9 -129.5,-12 -129.5,-18 L-128,-38 C-110,-42 -80,-44 -50,-44 L-36,-44 L-31,-67 C-30,-70.5 -23,-70.5 -21.5,-67 L-14,-44.5 L-10,-41 L22,-40 C34,-40 46,-38 60,-34.5 C80,-30 104,-24 122,-18 C127,-16 129.5,-13 128.5,-10 L120,-8 Z`,
      glass: ["M22,-40 L31,-51 L41,-50 L37,-40 Z"], glassCol: "#3f5866", glassAlpha: 0.45,
      lower: "M-150,-17 L150,-13 L150,10 L-150,10 Z", lowerCol: "#202326",
      parts: [["M-12,-41.6 L-15,-57 C-15.4,-60 -11,-61 -9,-58 L-3.5,-41.6 Z", "#2b2f34"], ["M-1,-41.6 L1,-46 L12,-46 L18,-41 Z", "#1a1c1f"],
        ["M10,-31 C14,-35 22,-35 26,-31 L24,-22 L12,-22 Z", "dark"], ["M128.5,-9.5 L58,-9.5 L58,-6 L131,-6 Z", "#1a1c1f"],
        ["M-133,-71.5 L-96,-69.5 L-96,-64 L-133,-65 Z", "#1a1c1f"], ["M-136,-78 L-129,-78 L-127,-56 L-133.5,-56 Z", null]],
      lines: [["M-116,-40 L-115,-65 M-104,-41 L-103,-65", INK, 3], ["M-8,-57 C-4,-50 -1,-45 1,-41.6 M-11,-55 C-8,-49 -6,-45 -5,-41.6", "#c8322a", 1.5],
        ["M14,-47.5 L8,-41.6", "#2b2f34", 2.4], ["M-120,-36 C-70,-40 0,-38 60,-33", "lite", 1.4]],
      wheelIn: [12, -50, 2.6, 7.5],
      head: ["M104,-27 L118.5,-21 L116.5,-19 L102.5,-24 Z"], beamAt: [117, -21], tails: ["M-129.5,-30 L-126,-30 L-126,-24 L-129.5,-24 Z"], haz: [[110, -21], [-128, -27]],
      nozzles: [[44, -8], [24, -8], [4, -8], [-16, -8], [-36, -8]], smokeAt: [80, -10],
      seats: { driver: [-10, -12] }, seatLat: { driver: 0 },
      fv: { W: 106, h: 22, b: 30, r: 70, wb: 12, wt: 9, xw: 26, xwt: -24, lamp: "slim", intake: true, open: true },
      rv: { W: 106, h: 34, b: 40, r: 72, wb: 50, wt: 50, xw: -118, tail: "pair", wing: true } };
    // show cars (the hall's 400: generic modern shapes, any `color`)
    CS.showcar_a = { // hatchback
      L: 232, W: 100, nose: 116, tail: -116, color: "#b8322c", wheels: [[72, 18], [-74, 18]], arch: 22, rim: "star", rimCol: "#c6ccd2", spokeCol: "#e5e9ec", caliper: "#3b3f44",
      body: `M110,-10 ${A(72, 22, -18, -10)} ${A(-74, 22, -18, -10)} L-110,-10 C-114,-11 -116,-14 -116,-20 L-116,-50 C-116,-58 -112,-64 -106,-70 C-98,-78 -90,-82 -78,-83 L-6,-83.5 C6,-83 14,-80 22,-74 L46,-54 C70,-50 96,-47 108,-43 C114,-41 116.5,-37 116.5,-30 L116.5,-20 C116.5,-14 114,-10 110,-10 Z`,
      glass: ["M43,-55 L20,-72.6 C14,-77 8,-79 -2,-79.4 L-14,-79.4 L-14,-55 Z", "M-20,-55 L-20,-79.4 L-76,-79 C-86,-78 -94,-73 -100,-64 L-104,-56 Z"],
      lower: "M-150,-36 L150,-38 L150,10 L-150,10 Z",
      parts: [["M48,-10 L48,-15 L-48,-15 L-48,-10 Z", "#26292c"], ["M108,-26 L116.5,-26 L116.5,-18 C116.5,-13 113,-10 108,-10 Z", "#26292c"], ["M30,-50 L40,-50 L40,-48 L30,-48 Z M-36,-51 L-26,-51 L-26,-49 L-36,-49 Z", "trim"]],
      lines: [["M44,-52 L46,-15", "shade", 1.3], ["M-17,-55 L-16,-15", "shade", 1.3], ["M-112,-46 C-60,-48 40,-49 110,-42", "lite", 1.6]],
      mirror: "M43,-55 L48,-61 L58,-61.5 C61,-61.5 61,-56.5 58,-55.5 Z",
      head: ["M102,-45 L113,-41.6 L114,-36 L102,-38 Z"], beamAt: [113, -39], tails: ["M-116,-56 L-111,-56 L-111,-44 L-116,-44 Z"], haz: [[104, -32], [-114, -40]],
      seats: { driver: [-8, -16], passenger: [-10, -16], back: [-62, -16] }, seatLat: { driver: 0.22, passenger: -0.22, back: 0 },
      fv: { W: 100, h: 40, b: 56, r: 83, wb: 42, wt: 36, xw: 44, xwt: 18, lamp: "rect", intake: true }, rv: { W: 100, h: 52, b: 58, r: 82, wb: 42, wt: 38, xw: -110, xwt: -94, tail: "pair" } };
    CS.showcar_b = { // SUV
      L: 268, W: 112, nose: 134, tail: -134, color: "#3b5f86", wheels: [[86, 22], [-86, 22]], arch: 27, rim: "star", rimCol: "#c6ccd2", spokeCol: "#e5e9ec", caliper: "#3b3f44", rideY: -4,
      body: `M128,-14 ${A(86, 27, -22, -14)} ${A(-86, 27, -22, -14)} L-128,-14 C-132,-15 -134,-18 -134,-24 L-134,-62 C-134,-74 -130,-86 -120,-94 L-110,-98 L12,-98.5 C22,-98 30,-94 38,-86 L58,-64 C88,-62 112,-60 124,-56 C131,-54 134,-49 134,-42 L134,-24 C134,-18 132,-14 128,-14 Z`,
      glass: ["M54,-65 L34,-86 C28,-91 22,-94 12,-94.4 L-16,-94.4 L-16,-65 Z", "M-22,-65 L-22,-94.4 L-82,-94.4 L-82,-65 Z", "M-88,-65 L-88,-94.4 L-110,-94.2 C-118,-93 -124,-88 -126,-80 L-128,-65 Z"],
      lower: "M-160,-44 L160,-46 L160,10 L-160,10 Z", rails: "M-112,-101 L6,-101.5",
      parts: [["M59,-14 L59,-22 L-59,-22 L-59,-14 Z", "#26292c"], ["M124,-34 L134,-34 L134,-24 C134,-18 132,-14 128,-14 L118,-14 Z", "#26292c"], ["M-134,-34 L-120,-34 L-118,-14 L-128,-14 C-132,-15 -134,-18 -134,-24 Z", "#26292c"], ["M40,-60 L50,-60 L50,-58 L40,-58 Z M-40,-61 L-30,-61 L-30,-59 L-40,-59 Z", "trim"]],
      lines: [["M56,-62 L58,-24", "shade", 1.3], ["M-19,-65 L-18,-24", "shade", 1.3], ["M-85,-65 L-84,-24", "shade", 1.3], ["M-130,-58 C-60,-60 60,-61 128,-54", "lite", 1.6]],
      mirror: "M54,-65 L60,-72 L71,-72.5 C74,-72.5 74,-67 71,-66 Z",
      head: ["M118,-58 L131,-54 L132.6,-48 L118,-50 Z"], beamAt: [131, -51], tails: ["M-134,-72 L-129,-72 L-129,-56 L-134,-56 Z"], haz: [[122, -44], [-132, -50]],
      seats: { driver: [-10, -28], passenger: [-12, -28], back: [-62, -28] }, seatLat: { driver: 0.22, passenger: -0.22, back: 0 },
      fv: { W: 112, h: 52, b: 66, r: 98, wb: 48, wt: 44, xw: 56, xwt: 30, lamp: "rect", intake: true }, rv: { W: 112, h: 60, b: 66, r: 97, wb: 48, wt: 46, xw: -128, xwt: -116, tail: "pair" } };
    CS.showcar_c = { // coupe / sports
      L: 250, W: 108, nose: 125, tail: -124, color: "#e8b21e", wheels: [[76, 19], [-82, 19]], arch: 23, rim: "spoke10", rimCol: "#2a2e33", spokeCol: "#c9ced3", caliper: "#c8322a",
      body: `M118,-9 ${A(76, 23, -19, -9)} ${A(-82, 23, -19, -9)} L-118,-9 C-122,-10 -124,-14 -124,-20 L-124,-40 C-124,-45 -121,-48 -116,-49 C-100,-54 -82,-62 -60,-68 C-40,-72 -20,-72 -4,-70 C10,-68 22,-60 36,-50 C60,-46 90,-42 112,-37 C120,-35 125,-31 125,-24 L125,-18 C125,-13 122,-9 118,-9 Z`,
      glass: ["M31,-51.6 C20,-59 10,-65 -4,-67 L-16,-67.4 L-16,-51.6 Z", "M-22,-51.6 L-22,-67.6 C-38,-67.6 -54,-65 -66,-60 L-74,-55 Z"],
      lower: "M-150,-34 C-80,-36 0,-38 60,-37 C100,-36 120,-33 150,-30 L150,10 L-150,10 Z",
      parts: [["M53,-9 L53,-14 L-59,-14 L-59,-9 Z", "#1d2024"], ["M112,-18 C117,-18 121,-19 124.5,-21 L124.5,-14 C120,-11 116,-10.5 112,-11 Z", "dark"], ["M-40,-34 C-32,-38 -22,-38 -18,-35 C-26,-32 -34,-31 -40,-34 Z", "dark"]],
      lines: [["M34,-48 C31,-36 31,-24 32,-13", "shade", 1.3], ["M-19,-51 L-18,-13", "shade", 1.3], ["M-118,-44 C-60,-47 30,-48 116,-35", "lite", 1.6]],
      mirror: "M34,-51 L39,-57 L49,-57.5 C52,-57.5 52,-52.5 49,-51.6 Z",
      head: ["M104,-40 C112,-39 118,-37 123,-33 L120,-31 C114,-34 108,-36 102,-36.6 Z"], beamAt: [121, -33], tails: ["M-124,-44 L-118,-48.6 L-112,-48.6 L-120,-42 Z"], haz: [[108, -28], [-121, -37]],
      seats: { driver: [-12, -9], passenger: [-14, -9] }, seatLat: { driver: 0.22, passenger: -0.22 },
      fv: { W: 108, h: 32, b: 49, r: 70, wb: 44, wt: 32, xw: 34, xwt: -2, lamp: "slim", intake: true }, rv: { W: 108, h: 40, b: 48, r: 68, wb: 40, wt: 30, xw: -112, xwt: -62, tail: "bar" } };
    CS.showcar_d = { ...CS.saloon, color: "#d9dde0", glassCol: "#2a3540" };

    const SHOW_COL = { a: "#b8322c", b: "#3b5f86", c: "#e8b21e", d: "#d9dde0" };
    const specOf = (o) => (o.kind === "showcar" ? CS["showcar_" + (CS["showcar_" + (o.style || "a")] ? o.style || "a" : "a")] : CS[o.kind]);
    const colOf = (o, C) => o.color || (o.kind === "showcar" ? SHOW_COL[o.style || "a"] || C.color : C.color);
    const tone = (c, col) => (c === "shade" ? shadeHex(col, 0.8) : c === "lite" ? liteHex(col, 0.35) : c === "dark" ? "#1c1f23" : c === "glass" ? "#27313b" : c === "trim" ? "#c4cbd1" : c == null ? col : c);
    function liteHex(hex, k) { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; }

    // ---------------------------------------------------------------- motion (all pure functions of t)
    function lift(o, t) {
      let L = 0;
      for (const j of o.jump || []) {
        const a = j.at ?? 0, d = j.dur || 1, h = j.h ?? 120, tau = t - a; if (tau < 0) continue;
        if (tau <= d) L += h * 4 * (tau / d) * (1 - tau / d);
        else { const b = j.bounce ?? Math.min(h * 0.12, 26), k = tau - d; if (k > 0.05 && k < 0.37) L += b * Math.sin((Math.PI * (k - 0.05)) / 0.32); }
      }
      for (const r of o.float || []) if (t >= r[0] && t < r[1]) { const amp = r[2] ?? 5, e = Math.min(1, (t - r[0]) / 0.8, (r[1] - t) / 0.8); L += amp * e * (Math.sin(t * 2.1) * 0.7 + Math.sin(t * 3.3 + 1) * 0.3 + 0.6); }
      return L;
    }
    const xAt = (o, t) => tractorAt(o, t)[0];
    const speedAt = (o, t) => (xAt(o, t + 0.03) - xAt(o, t - 0.03)) / 0.06;
    const accAt = (o, t) => (speedAt(o, t + 0.16) - speedAt(o, t - 0.16)) / 0.32;
    function yawAt(o, t) {
      let y = { front: 90, rear: -90, three_quarter: 32, rear_quarter: -32, side: 0 }[o.view] ?? 0;
      if (o.yaw != null) y += keyAt(o.yaw, t, 0);
      if (o.turn_rate) y += o.turn_rate * t + (o.turn_ph || 0);
      for (const sp of o.spin || []) if (t >= sp.at) { const u = clamp((t - sp.at) / (sp.dur || 1.2), 0, 1); y += (sp.turns ?? 1) * 360 * (sp.dir ?? 1) * (EASE[sp.ease || "out"] || EASE.out)(u); }
      return y;
    }
    const inJump = (o, t) => (o.jump || []).some((j) => t >= j.at && t <= j.at + (j.dur || 1));
    function pitchAt(o, t, C) {
      let p = 0;
      if (o.pitch !== false) { const s = sc(o, o.y), a = accAt(o, t) * (o.face || 1); if (!inJump(o, t)) p += clamp((-a / s) * 0.006 * (o.pitch_k ?? 1), -5, 5) * (C.susp ? 1.4 : 1); }
      for (const j of o.jump || []) {
        const tau = t - j.at, d = j.dur || 1, [p0, p1] = j.pitch || [-8, 4];
        if (tau >= 0 && tau <= d) p += lerp(p0, p1, Math.pow(tau / d, 1.6));
        else if (tau > d && tau < d + 1.6) { const k = tau - d; p += p1 * Math.exp(-k * 9) + (j.kick ?? 3) * (C.susp ? 1.6 : 1) * Math.exp(-k * 4.5) * Math.sin((k * 2 * Math.PI) / 0.46); }
      }
      for (const r of o.float || []) if (t >= r[0] && t < r[1]) p += 2.2 * Math.sin(t * 1.7 + 0.5);
      return p;
    }
    function compAt(o, t, C) { // body down on the springs (units, + = down)
      let c = 0; const k = C.susp || 1;
      for (const j of o.jump || []) { const tau = t - j.at - (j.dur || 1), K = (j.comp ?? 8) * k; if (tau >= 0 && tau < 1.6) c += K * Math.exp(-tau * 4.5) * Math.cos((tau * 2 * Math.PI) / 0.46) * Math.min(1, tau / 0.04); }
      const w = typeof o.wreck === "number" ? t - o.wreck : -1; if (w >= 0 && w < 0.8) c += 5 * Math.exp(-w * 7) * Math.cos(w * 30);
      for (const b of o.bump || []) { const tau = t - b; if (tau >= 0 && tau < 1) c += 5 * k * Math.exp(-tau * 6) * Math.sin(tau * 22); } // bump: [t…] a kerb / pothole
      return c;
    }
    function droopAt(o, t, C) { let d = 0; for (const j of o.jump || []) { const tau = t - j.at, D = j.dur || 1; if (tau > 0 && tau < D) d += 5 * (C.susp || 1) * Math.min(1, tau / 0.12, (D - tau) / 0.06); } return d; }
    // wheel turn (deg) = distance rolled; `lock: [[t0, t1]]` wheels locked (a skid), `wheelspin: [[t0, t1]]` spinning on the spot
    function wheelRot(o, t, r, s) {
      let d = xAt(o, t) - o.x;
      for (const [a, b] of o.lock || []) if (t > a) d -= xAt(o, Math.min(t, b)) - xAt(o, a);
      let rot = (d / (r * s) / D2R) * (o.face || 1);
      for (const [a, b] of o.wheelspin || []) if (t > a) rot += 1500 * (Math.min(t, b) - a);
      return rot;
    }

    // ---------------------------------------------------------------- particles (world space, seek-safe ring of slots)
    // src(tb) → [x, y, s, dirx] | null: where a particle born at tb starts; the slot's look comes from kind
    function makePart(g, n, fill, line) { return Array.from({ length: n }, () => (line ? el("path", { fill: "none", stroke: fill, "stroke-width": 2, "stroke-linecap": "round", opacity: 0 }, g) : el("circle", { r: 1, fill, opacity: 0 }, g))); }
    function runPart(P, t, dt, life, src, look) {
      const N = P.length, per = N * dt;
      P.forEach((e, i) => {
        const tb = t - ((((t - i * dt) % per) + per) % per), age = t - tb;
        const q = age <= life ? src(tb, i) : null;
        if (!q) { e.setAttribute("opacity", 0); return; }
        look(e, q, age / life, age, hash("p" + i + ":" + Math.round(tb / per)) % 1000 / 1000, i);
      });
    }

    // ---------------------------------------------------------------- the head-on / tail-on drawing (W wide, nose layer + cabin layer)
    function makeFace(G, C, col, fv, back, V, ga) { // ga: the windscreen / rear glass opacity (2026-11-04: from the car's `glass`, riders behind show through)
      const w2 = fv.W / 2, h = fv.h, b = fv.b, r = fv.r, wb = fv.wb, wt = fv.wt, R = C.wheels[0][1], F = { nose: el("g", {}, G), cab: el("g", {}, G), lamps: [], haz: [], glare: [] };
      const N = F.nose, Cb = F.cab, dk = shadeHex(col, 0.72);
      F.quad = PP(G, "M0,0", liteHex(col, col === "#15171a" ? 0.1 : 0.16), 2); G.insertBefore(F.quad, N);
      F.tyres = [-1, 1].map((sx) => el("rect", { x: f1(sx * (w2 - 9) - 8), y: f1(-2 * R * 0.94), width: 16, height: f1(2 * R * 0.94), rx: 4, fill: "#1b1b1b", stroke: INK, "stroke-width": 1.8 }, N));
      const ry = (C.rideY || 0) - 7;
      PP(N, `M${-w2},${ry - 5} C${-w2},${-h * 0.6} ${-w2 + 2},${-h} ${-w2 + 14},${-h} L${w2 - 14},${-h} C${w2 - 2},${-h} ${w2},${-h * 0.6} ${w2},${ry - 5} C${w2},${ry - 1} ${w2 - 3},${ry} ${w2 - 8},${ry} L${-w2 + 8},${ry} C${-w2 + 3},${ry} ${-w2},${ry - 1} ${-w2},${ry - 5} Z`, col, 2.4);
      PP(N, `M${-w2 + 4},${ry - 2} L${w2 - 4},${ry - 2} L${w2 - 6},${ry + 2} L${-w2 + 6},${ry + 2} Z`, "#1a1c1f", 1.4);
      if (!back) {
        if (fv.intake) PP(N, `M${-w2 * 0.5},${ry - 4} L${-w2 * 0.58},${-h * 0.45} L${w2 * 0.58},${-h * 0.45} L${w2 * 0.5},${ry - 4} Z`, "#1c1f22", 1.6);
        for (const sx of [-1, 1]) {
          const d = fv.lamp === "rect" ? `M${sx * (w2 - 5)},${-h + 4} L${sx * (w2 - 22)},${-h + 4} L${sx * (w2 - 22)},${-h + 12} L${sx * (w2 - 5)},${-h + 12} Z` : `M${sx * (w2 - 4)},${-h + 3} L${sx * (w2 - 27)},${-h + 5} L${sx * (w2 - 25)},${-h + 9} L${sx * (w2 - 6)},${-h + 8} Z`;
          F.lamps.push(PP(N, d, "#dfe8ee", 1.4)); F.glare.push([sx * (w2 - 15), -h + 7]);
          F.haz.push(el("circle", { cx: sx * (w2 - 6), cy: -h * 0.42, r: 2.6, fill: "#b8742a", stroke: INK, "stroke-width": 0.8 }, N));
        }
        if (fv.spots) for (const sx of [-1, 1]) { el("rect", { x: sx * 13 - 7, y: -h - 13, width: 14, height: 12, rx: 3, fill: "#26292c", stroke: INK, "stroke-width": 1.6 }, N); F.lamps.push(el("circle", { cx: sx * 13, cy: -h - 7, r: 5.2, fill: "#f2eedb", stroke: INK, "stroke-width": 1.2 }, N)); F.glare.push([sx * 13, -h - 7, 1]); }
      } else {
        PP(N, `M${-w2 * 0.6},${ry - 3} L${-w2 * 0.66},${-h * 0.35} L${w2 * 0.66},${-h * 0.35} L${w2 * 0.6},${ry - 3} Z`, "#1c1f22", 1.6);
        if (fv.tail === "bar") F.lamps.push(PP(N, `M${-w2 + 5},${-h + 4} L${w2 - 5},${-h + 4} L${w2 - 7},${-h + 9} L${-w2 + 7},${-h + 9} Z`, "#8a1f1a", 1.4));
        else for (const sx of [-1, 1]) F.lamps.push(PP(N, `M${sx * (w2 - 4)},${-h + 3} L${sx * (w2 - 17)},${-h + 3} L${sx * (w2 - 17)},${-h + 14} L${sx * (w2 - 4)},${-h + 14} Z`, "#8a1f1a", 1.4));
        for (const sx of [-1, 1]) F.haz.push(el("circle", { cx: sx * (w2 - 8), cy: -h + 17, r: 2.6, fill: "#b8742a", stroke: INK, "stroke-width": 0.8 }, N));
        if (fv.wing) { PP(Cb, `M${-w2 + 2},${-r + 2} L${w2 - 2},${-r + 2} L${w2 - 2},${-r + 9} L${-w2 + 2},${-r + 9} Z`, "#1a1c1f", 2); for (const sx of [-1, 1]) PP(Cb, `M${sx * (w2 - 1)},${-r - 4} L${sx * (w2 - 7)},${-r - 4} L${sx * (w2 - 7)},${-b} L${sx * (w2 - 1)},${-b} Z`, col, 1.8); for (const sx of [-1, 1]) el("path", { d: `M${sx * 14},${-b} L${sx * 14},${-r + 9}`, stroke: INK, "stroke-width": 3 }, Cb); }
      }
      if (fv.open && !back) { // the prototype: aeroscreen + roll hoop, no roof (empty cockpit)
        PP(Cb, `M-30,${-b} L-24,${-b - 9} L24,${-b - 9} L30,${-b} Z`, "#3f5866", 1.6, { "fill-opacity": 0.5 });
        PP(Cb, `M-9,${-b} L-7,${-r} C-7,${-r - 3} 7,${-r - 3} 7,${-r} L9,${-b} Z`, col, 2.2);
      } else if (!fv.wing) {
        F.glass = PP(Cb, `M${-wb},${-b} L${-wt},${-r + 3} L${wt},${-r + 3} L${wb},${-b} Z`, C.glassCol || "#1d2329", 1.8, { "fill-opacity": ga ?? 0.92 });
        PP(Cb, `M${-wt - 1},${-r + 4} C${-wt},${-r} ${-wt + 4},${-r - 0.5} ${-wt + 8},${-r - 0.5} L${wt - 8},${-r - 0.5} C${wt - 4},${-r - 0.5} ${wt},${-r} ${wt + 1},${-r + 4} Z`, C.roofCol || col, 1.8);
        for (const sx of [-1, 1]) el("path", { d: `M${sx * wb},${-b} L${sx * wt},${-r + 3}`, stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, Cb);
        el("path", { d: `M${-wb * 0.4},${-b - 3} L${-wt * 0.05},${-r + 6} M${-wb * 0.15},${-b - 3} L${wt * 0.2},${-r + 6}`, stroke: "#ffffff", "stroke-width": 1.6, opacity: 0.16, fill: "none" }, Cb);
        if (!back && C.mirror) for (const sx of [-1, 1]) { el("path", { d: `M${sx * (wb + 2)},${-b - 2} L${sx * (wb + 7)},${-b - 4}`, stroke: INK, "stroke-width": 2 }, Cb); el("ellipse", { cx: sx * (wb + 10), cy: -b - 5, rx: 5.5, ry: 3.8, fill: col, stroke: INK, "stroke-width": 1.6 }, Cb); }
      }
      return F;
    }

    // ---------------------------------------------------------------- one car: make / draw (hooked into makeVehicle / drawVehicle)
    function rim(g, C, r) {
      const R = r * 0.68, sp = el("g", {}, g), st = C.rim;
      el("circle", { r: R, fill: C.rimCol, stroke: INK, "stroke-width": 1.6 }, g);
      el("path", { d: `M${f1(-R * 0.55)},${f1(-R * 0.5)} A${f1(R * 0.78)},${f1(R * 0.78)} 0 0 1 ${f1(R * 0.62)},${f1(-R * 0.38)}`, stroke: C.caliper, "stroke-width": f1(R * 0.26), fill: "none", "stroke-linecap": "round" }, g);
      g.appendChild(sp);
      const n = st === "spoke10" ? 10 : st === "cross" ? 4 : st === "star" ? 6 : 5;
      for (let k = 0; k < n; k++) {
        const a = (k * 2 * Math.PI) / n, c = Math.cos(a), s = Math.sin(a);
        if (st === "aero") el("path", { d: `M${f1(c * R * 0.22)},${f1(s * R * 0.22)} Q${f1(c * R * 0.6 - s * R * 0.32)},${f1(s * R * 0.6 + c * R * 0.32)} ${f1(c * R * 0.92 - s * R * 0.16)},${f1(s * R * 0.92 + c * R * 0.16)}`, stroke: C.spokeCol, "stroke-width": f1(R * 0.3), fill: "none", "stroke-linecap": "round" }, sp);
        else el("path", { d: `M${f1(c * R * 0.2)},${f1(s * R * 0.2)} L${f1(c * R * 0.9)},${f1(s * R * 0.9)}`, stroke: C.spokeCol, "stroke-width": f1(st === "spoke10" ? R * 0.12 : st === "cross" ? R * 0.34 : R * 0.2), "stroke-linecap": "round" }, sp);
      }
      el("circle", { r: R * 0.24, fill: "#8a9197", stroke: INK, "stroke-width": 1 }, sp);
      el("circle", { r: R * 0.06, fill: INK }, sp);
      const blur = el("circle", { r: R * 0.84, fill: "none", stroke: C.spokeCol, "stroke-width": f1(R * 0.5), opacity: 0 }, g);
      el("circle", { r: R, fill: "none", stroke: INK, "stroke-width": 1.4 }, g);
      return { sp, blur };
    }
    function makeCar(V, o) {
      const C = specOf(o), col = colOf(o, C), B = V.body, c = (V.c = { C, col, W: [] });
      // makeVehicle's own generic parts of this kind are replaced: clear them
      while (B.firstChild) B.removeChild(B.firstChild);
      if (o.kind !== "rally") V.puffs.forEach((p) => p.parentNode && p.parentNode.removeChild(p)); // removeChild: the node checkers' fake DOM has no Element.remove()
      if (o.jump && o.s == null && o._stage) o.s = scaleAt(o._stage.plate, o.y); // a jumping car keeps the scale of its start line
      const host = V.g.parentNode, gdefs = el("defs", {}, B);
      const softs = {}; c.soft = (col2) => { if (softs[col2]) return softs[col2]; const id = uid(o, "s"), rg = el("radialGradient", { id }, gdefs); el("stop", { offset: "0", "stop-color": col2, "stop-opacity": 1 }, rg); el("stop", { offset: "0.55", "stop-color": col2, "stop-opacity": 0.7 }, rg); el("stop", { offset: "1", "stop-color": col2, "stop-opacity": 0 }, rg); return (softs[col2] = "url(#" + id + ")"); };
      c.lin = (x0, x1, col2, a0) => { const id = uid(o, "l"), lg = el("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: x0, y1: 0, x2: x1, y2: 0 }, gdefs); el("stop", { offset: "0", "stop-color": col2, "stop-opacity": a0 }, lg); el("stop", { offset: "0.45", "stop-color": col2, "stop-opacity": a0 * 0.45 }, lg); el("stop", { offset: "1", "stop-color": col2, "stop-opacity": 0 }, lg); return "url(#" + id + ")"; };
      c.gr = {}; for (const [k, col2] of [["w", "#fff8de"], ["a", "#ffb12a"], ["r", "#ff3a2a"]]) { const id = uid(o, "g" + k), rg = el("radialGradient", { id }, gdefs); el("stop", { offset: "0", "stop-color": col2, "stop-opacity": 0.95 }, rg); el("stop", { offset: "0.35", "stop-color": col2, "stop-opacity": 0.45 }, rg); el("stop", { offset: "1", "stop-color": col2, "stop-opacity": 0 }, rg); c.gr[k] = "url(#" + id + ")"; }
      c.fxB = el("g", {}, host); host.insertBefore(c.fxB, V.g); // world-space FX behind the car (smoke, mist, dust)
      c.fxF = el("g", {}, host); // in front (sparks, spray)
      c.shadow = el("ellipse", { cx: 0, cy: 0.5, rx: C.L * 0.5, ry: 4.5, fill: "#000", opacity: 0.28 }, V.inner); V.inner.insertBefore(c.shadow, V.inner.firstChild);
      c.side = el("g", {}, V.inner); c.side.appendChild(B);
      c.bodyG = el("g", {}, B);
      const bid = uid(o, "b"), cp = el("clipPath", { id: bid }, el("defs", {}, B)); el("path", { d: C.body }, cp);
      // beams first (behind the body): two soft layers ahead of the headlight
      c.beam = el("g", { opacity: 0 }, c.side); c.side.insertBefore(c.beam, B);
      const [bx, by] = C.beamAt;
      el("path", { d: `M${bx},${by - 3} L${bx + 900},${by - 70} L${bx + 900},${by + 110} Z`, fill: c.lin(bx, bx + 900, "#fff4c8", 0.3) }, c.beam);
      el("path", { d: `M${bx},${by - 2} L${bx + 420},${by - 22} L${bx + 420},${by + 40} Z`, fill: c.lin(bx, bx + 420, "#ffffff", 0.35) }, c.beam);
      // the thrust jets (under the floor, behind the body)
      if (C.nozzles) { c.jets = el("g", { opacity: 0 }, c.side); c.side.insertBefore(c.jets, B); c.jetEls = C.nozzles.map(() => ({ out: el("path", { fill: "#eaf6ff", opacity: 0.55 }, c.jets), core: el("path", { fill: "#ffffff", opacity: 0.95 }, c.jets), st: el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 1.4, opacity: 0.7 }, c.jets) })); }
      // body
      const G0 = (c.intact = el("g", {}, c.bodyG));
      c.mainPath = PP(G0, C.body + " " + C.glass.join(" "), col, 2.6); c.mainPath.setAttribute("fill-rule", "evenodd");
      if (C.lower) el("path", { d: C.lower, fill: C.lowerCol || shadeHex(col, 0.86), "clip-path": `url(#${bid})`, opacity: C.lowerCol ? 1 : 0.9 }, G0);
      if (o.kind === "showcar" || o.sheen) { c.sheen = el("path", { d: "M-20,-120 L10,-120 L-30,20 L-60,20 Z", fill: "#ffffff", opacity: 0, "clip-path": `url(#${bid})` }, G0); }
      if (C.rails) el("path", { d: C.rails, stroke: INK, "stroke-width": 3.4, fill: "none", "stroke-linecap": "round" }, G0);
      for (const [d, f] of C.parts || []) PP(G0, d, tone(f, col), 1.6);
      for (const [d, k, w] of C.lines || []) el("path", { d, fill: "none", stroke: tone(k, col), "stroke-width": w || 1.4, "stroke-linecap": "round" }, G0);
      PP(G0, C.body, "none", 2.6); // the outline again over the parts
      // glass (separate pieces so one can burst / fill)
      c.glassG = el("g", {}, c.bodyG);
      c.glass = C.glass.map((d) => PP(c.glassG, d, C.glassCol || "#1d2329", 1.8, { "fill-opacity": o.glass ?? C.glassAlpha ?? 0.78, stroke: C.trim ? C.trim : INK, "stroke-width": C.trim ? 2.2 : 1.8 }));
      c.glassShine = C.glass.map((d) => el("path", { d, fill: "none", stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.25 }, c.glassG));
      if (C.wheelIn) { const [wx, wy, rx, ry] = C.wheelIn; el("ellipse", { cx: wx, cy: wy, rx, ry, fill: "none", stroke: "#1a1c1f", "stroke-width": 2.4 }, c.bodyG); }
      // water filling the cabin (fill) + broken glass (burst)
      if (o.fill) { const fid = uid(o, "f"), fc = el("clipPath", { id: fid }, el("defs", {}, B)); el("path", { d: C.glass.join(" ") }, fc); c.fillG = el("g", { "clip-path": `url(#${fid})` }, c.bodyG); c.fillR = el("rect", { x: -400, y: 0, width: 800, height: 400, fill: o.fill_color || "#5e6b4c", opacity: 0.82 }, c.fillG); c.fillL = el("path", { fill: "none", stroke: "#c9d2b8", "stroke-width": 1.4, opacity: 0.8 }, c.fillG); }
      if (o.burst != null) { const bz = typeof o.burst === "object" ? o.burst : { at: o.burst }; c.burst = bz; const d = C.glass[bz.win || 0], r0 = rng(hash("bst" + (o.id || ""))); c.crack = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 1, opacity: 0 }, c.glassG); c.jag = el("path", { fill: "none", stroke: "#cfeaf2", "stroke-width": 1.4, opacity: 0 }, c.glassG); c.crumbs = Array.from({ length: 26 }, () => ({ e: el("path", { d: `M-2,-1 L1.5,-2 L2,1 L-1,2 Z`, fill: r0() < 0.4 ? "#ffffff" : "#cfeaf2", stroke: "#7fa9b6", "stroke-width": 0.4, opacity: 0 }, c.glassG), u: r0(), v: r0(), vx: (r0() - 0.5) * 120, vy: -40 - r0() * 80, sp: (r0() - 0.5) * 700 })); c.burstBox = d.match(/-?\d+(\.\d+)?/g).map(Number); }
      // mirror, lamps, spots, hazards
      if (C.mirror) c.mirror = PP(c.bodyG, C.mirror, col === "#15171a" ? "#15171a" : col, 1.6);
      c.head = (C.head || []).map((d) => PP(c.bodyG, d, "#dfe8ee", 1.4));
      c.headGlow = el("circle", { cx: C.beamAt[0] - 2, cy: C.beamAt[1], r: 26, fill: c.gr.w, opacity: 0 }, c.bodyG);
      c.tail = (C.tails || []).map((d) => PP(c.bodyG, d, "#8a1f1a", 1.2));
      c.tailGlow = el("ellipse", { cx: C.tails ? C.tails[0].match(/-?\d+(\.\d+)?/g).map(Number)[0] : -C.L / 2, cy: C.tails ? C.tails[0].match(/-?\d+(\.\d+)?/g).map(Number)[1] + 2 : -30, rx: 16, ry: 12, fill: c.gr.r, opacity: 0 }, c.bodyG);
      c.haz = (C.haz || []).map(([hx, hy]) => ({ halo: el("circle", { cx: hx, cy: hy, r: 18, fill: c.gr.a, opacity: 0 }, c.bodyG), lamp: el("circle", { cx: hx, cy: hy, r: 2.8, fill: "#b8742a", stroke: INK, "stroke-width": 0.8 }, c.bodyG) }));
      if (C.spots) c.spots = C.spots.map(([sx, sy], i) => { const g = el("g", {}, c.bodyG); el("path", { d: `M${sx},${sy} L${sx},${sy - 6}`, stroke: INK, "stroke-width": 2.6 }, g); const halo = el("circle", { cx: sx + 2, cy: sy - 12, r: 34, fill: c.gr.w, opacity: 0 }, g); el("circle", { cx: sx, cy: sy - 12, r: 6.8, fill: "#c9ced3", stroke: INK, "stroke-width": 1.6 }, g); const lens = el("circle", { cx: sx + 0.6, cy: sy - 12, r: 4.6, fill: "#f2eedb", stroke: "#6b7076", "stroke-width": 0.8 }, g); return { lens, halo }; });
      if (C.spots) { c.spotBeam = el("g", { opacity: 0 }, c.side); c.side.insertBefore(c.spotBeam, B); const [sx, sy] = C.spots[1]; el("path", { d: `M${sx},${sy - 12} L${sx + 1100},${sy - 150} L${sx + 1100},${sy + 130} Z`, fill: c.lin(sx, sx + 1100, "#fffbe8", 0.32) }, c.spotBeam); el("path", { d: `M${sx},${sy - 12} L${sx + 500},${sy - 50} L${sx + 500},${sy + 30} Z`, fill: c.lin(sx, sx + 500, "#ffffff", 0.35) }, c.spotBeam); }
      // wreck: the crumpled nose over a clipped body
      if (o.wreck != null && o.wreck !== false && C.crumple) {
        const K = C.crumple, wid = uid(o, "w"), wc = el("clipPath", { id: wid }, el("defs", {}, B)); el("rect", { x: -400, y: -300, width: 400 + K.cut, height: 400 }, wc); c.wclip = wid;
        c.wreckG = el("g", { opacity: 0 }, c.bodyG);
        PP(c.wreckG, K.panel, shadeHex(col, 0.95), 2); PP(c.wreckG, K.d, shadeHex(col, 0.9), 2.4); el("path", { d: K.lines, fill: "none", stroke: shadeHex(col, 0.55), "stroke-width": 1.4 }, c.wreckG);
        el("path", { d: K.crack, fill: "none", stroke: "#e8f2f6", "stroke-width": 1.1 }, c.wreckG);
      }
      // wheels (own rims), mud flaps
      c.wheels = C.wheels.map(([cx, r], i) => { const w = el("g", {}, c.side); el("circle", { r, fill: "#1b1b1b", stroke: INK, "stroke-width": 2.2 }, w); el("circle", { r: r * 0.86, fill: "none", stroke: "#34383c", "stroke-width": 1.2 }, w); const R = rim(w, C, r); return { w, cx, r, front: i === 0, ...R }; });
      if (C.flaps) c.flaps = C.flaps.map(([fx, fy]) => PP(c.side, `M${fx - 2.5},${fy} L${fx + 2.5},${fy} L${fx + 2.5},${fy + 14} L${fx - 2.5},${fy + 14} Z`, "#1d1f21", 1.4));
      // head-on / tail-on views
      c.front = makeFace(el("g", { opacity: 0 }, V.inner), C, col, C.fv, false, V, o.glass != null ? Math.min(0.92, o.glass + 0.15) : undefined); c.frontG = c.front.nose.parentNode;
      c.rear = makeFace(el("g", { opacity: 0 }, V.inner), C, col, C.rv, true, V, o.glass != null ? Math.min(0.92, o.glass + 0.15) : undefined); c.rearG = c.rear.nose.parentNode;
      c.frontGlare = el("g", { opacity: 0 }, c.frontG); c.front.glare.forEach(([gx, gy, sp]) => { el("circle", { cx: gx, cy: gy, r: sp ? 34 : 44, fill: c.gr.w, opacity: 0.7 }, c.frontGlare); el("circle", { cx: gx, cy: gy, r: sp ? 4 : 5, fill: "#ffffff", opacity: 0.95 }, c.frontGlare); });
      // world FX pools
      c.smoke = makePart(c.fxB, 34, "#9aa0a4"); c.mist = makePart(c.fxB, 40, "#f4f8fb"); c.dust = makePart(c.fxB, 26, "#b9b2a6");
      if (o.water != null) { c.foam = el("path", { fill: "none", stroke: "#dfe9e4", "stroke-width": 2.6, "stroke-linecap": "round", opacity: 0 }, c.fxF); c.rip = [0, 1, 2].map(() => el("ellipse", { fill: "none", stroke: "#cfdcd6", "stroke-width": 1.6, opacity: 0 }, c.fxF)); }
      if (o.wet) { el("path", { d: C.body, fill: "none", stroke: "#ffffff", "stroke-width": 2, "stroke-dasharray": "14 30", opacity: 0.45, "clip-path": `url(#${bid})`, transform: "translate(0,3)" }, G0); const r0 = rng(hash("wet" + (o.id || ""))); for (let k = 0; k < 26; k++) el("circle", { cx: f1(-C.L * 0.45 + r0() * C.L * 0.9), cy: f1(-8 - r0() * (C.fv.r - 10)), r: f1(0.8 + r0() * 1.4), fill: "#ffffff", opacity: 0.55, "clip-path": `url(#${bid})` }, G0); }
      c.spark = makePart(c.fxF, 30, "#ffe08a", true); c.spray = makePart(c.fxF, 40, "#e4f1f6"); c.drops = makePart(c.fxF, 8, "#14110c");
      return c;
    }
    function drawCar(V, o, t, k) {
      const c = V.c, C = c.C, s = k.s, f = k.f, on = k.on;
      const L0 = lift(o, t), yaw = yawAt(o, t), cy = Math.cos(yaw * D2R), sy = Math.sin(yaw * D2R);
      o._z = o.z ?? k.y + L0;
      [c.fxB, c.fxF].forEach((g) => g.setAttribute("opacity", on ? 1 : 0));
      // the side drawing narrows with the yaw; the nose / tail face grows beside it
      const xs = -(cy < 0 ? -1 : 1) * (C.W / 2) * sy;
      c.side.setAttribute("transform", `translate(${f2(xs)},0) scale(${Math.abs(cy) < 0.012 ? 0.012 : cy.toFixed(4)},1)`);
      c.side.setAttribute("opacity", Math.abs(cy) < 0.012 ? 0 : 1);
      const fo = sy > 0.012, ro = sy < -0.012;
      { const sideTop = Math.abs(cy) >= Math.abs(sy); if (c.sideTop !== sideTop) { if (sideTop) V.inner.appendChild(c.side); else { V.inner.appendChild(c.frontG); V.inner.appendChild(c.rearG); } c.sideTop = sideTop; } } // the nearer face is drawn on top
      const fa = smooth(clamp((Math.abs(sy) - 0.08) / 0.22, 0, 1));
      c.frontG.setAttribute("opacity", fo ? f2(fa) : 0); c.rearG.setAttribute("opacity", ro ? f2(fa) : 0);
      const quad = (F, fv, xn) => { const a = Math.abs(sy), h = fv.h, b = fv.b, w = fv.W / 2 - 14; F.quad.setAttribute("d", "M" + f1(xn * cy - w * a) + "," + -h + " L" + f1(F.bc - fv.wb * a) + "," + -b + " L" + f1(F.bc + fv.wb * a) + "," + -b + " L" + f1(xn * cy + w * a) + "," + -h + " Z"); };
      const sgn = xs < 0 ? -1 : 1, cabM = (fv) => { const a = Math.abs(sy), m2 = Math.min(1, 2 * Math.abs(cy)), bc = fv.xw * cy + sgn * (fv.W / 2 - fv.wb) * a * m2, tc = (fv.xwt ?? fv.xw) * cy + sgn * (fv.W / 2 - fv.wt) * a * m2, k = (tc - bc) / (fv.b - fv.r); return [`matrix(${a.toFixed(4)},0,${k.toFixed(4)},1,${f2(bc + k * fv.b)},0)`, bc]; };
      if (fo) { c.front.nose.setAttribute("transform", `translate(${f2(C.nose * cy)},0) scale(${sy.toFixed(4)},1)`); const [m, bc] = cabM(C.fv); c.front.cab.setAttribute("transform", m); c.front.bc = bc; c.frontGlare.setAttribute("transform", c.front.nose.getAttribute("transform")); }
      if (ro) { c.rear.nose.setAttribute("transform", `translate(${f2(C.tail * cy)},0) scale(${(-sy).toFixed(4)},1)`); const [m, bc] = cabM(C.rv); c.rear.cab.setAttribute("transform", m); c.rear.bc = bc; }
      if (fo) quad(c.front, C.fv, C.nose); if (ro) quad(c.rear, C.rv, C.tail);
      { const hideNear = Math.abs(cy) > 0.3; [c.front, c.rear].forEach((F, j) => { const sxScr = 1; F.tyres.forEach((e, i) => e.setAttribute("opacity", hideNear && (i === 0 ? -1 : 1) * sxScr === sgn ? 0 : 1)); }); } // the near tyre is the side drawing's wheel
      // shadow stays on the ground under a jump (counter the lift and the pitch)
      const { a: tl, pv } = vehTilt(C._M || VEH[o.kind], o, t);
      c.shadow.setAttribute("transform", `rotate(${f2(-tl)},${pv[0]},${pv[1]}) translate(0,${f2(L0 / s)})`);
      c.shadow.setAttribute("rx", f1((C.L / 2) * Math.abs(cy) + (C.W / 2) * Math.abs(sy) + 4)); c.shadow.setAttribute("opacity", f2(0.3 * clamp(1 - L0 / (90 * s), 0.15, 1)));
      // springs: compression on landings, droop in the air
      const comp = compAt(o, t, C), droop = droopAt(o, t, C);
      V.body.setAttribute("transform", `translate(0,${f2(k.vib + comp)})`);
      const v = speedAt(o, t) / s, spin = o.wheelspin && o.wheelspin.some(([a, b]) => t >= a && t < b);
      const bentOn = o.bent != null && on27(o.bent, t);
      c.wheels.forEach((W) => {
        const rot = wheelRot(o, t, W.r, s), wob = W.front && bentOn ? 7 * Math.sin(rot * D2R) : 0;
        W.w.setAttribute("transform", `translate(${W.cx},${f2(-W.r + droop)})` + (W.front && bentOn ? ` rotate(${f2(wob)}) scale(0.82,1)` : ""));
        W.sp.setAttribute("transform", `rotate(${f1(rot)})`);
        const bl = clamp((Math.abs(v) - 260) / 500, 0, 0.85) || (spin ? 0.8 : 0); W.blur.setAttribute("opacity", f2(bl)); W.sp.setAttribute("opacity", f2(1 - bl * 0.75));
      });
      if (c.flaps) c.flaps.forEach((p, i) => { const [fx, fy] = C.flaps[i]; p.setAttribute("transform", `rotate(${f1(clamp(-v * 0.02, -26, 0) + (comp - droop) * 0.8)},${fx},${fy})`); });
      // lamps
      const lit = on27(o.lights, t) || (o.lights_on ?? false), acc = accAt(o, t) * f / s, brake = acc < -120 && Math.abs(v) > 20;
      const wreckOn = o.wreck != null && o.wreck !== false && on27(o.wreck, t);
      c.head.forEach((p) => p.setAttribute("fill", lit && !wreckOn ? "#fff8dc" : "#dfe8ee"));
      c.headGlow.setAttribute("opacity", lit && !wreckOn ? 1 : 0);
      c.beam.setAttribute("opacity", lit && !wreckOn && o.beam !== false ? 1 : 0);
      c.tail.forEach((p) => p.setAttribute("fill", lit || brake ? "#ff4a36" : "#8a1f1a")); c.tailGlow.setAttribute("opacity", brake ? 1 : lit ? 0.6 : 0);
      c.frontGlare.setAttribute("opacity", lit && !wreckOn ? 1 : 0); c.front.lamps.forEach((p) => p.setAttribute("fill", lit ? "#fff8dc" : "#dfe8ee")); c.rear.lamps.forEach((p) => p.setAttribute("fill", lit || brake ? "#ff4a36" : "#8a1f1a"));
      if (c.spots) { const sp = on27(o.spots, t); c.spots.forEach((S) => { S.lens.setAttribute("fill", sp ? "#ffffff" : "#f2eedb"); S.halo.setAttribute("opacity", sp ? 1 : 0); }); c.spotBeam.setAttribute("opacity", sp && o.beam !== false ? 1 : 0); }
      { const hzOn = on27(o.hazard, t), hz = hzOn && (t * 2.2) % 1 < 0.5; c.haz.forEach((H) => { H.lamp.setAttribute("fill", hz ? "#ffcf5a" : "#b8742a"); H.halo.setAttribute("opacity", hz ? 1 : 0); }); c.front.haz.concat(c.rear.haz).forEach((e) => e.setAttribute("fill", hz ? "#ffcf5a" : "#b8742a")); }
      // generic hazard / light elements of makeVehicle stay hidden (they were cleared)
      // sheen (show cars under the hall spotlights): a soft light band gliding across the body
      if (c.sheen) { const ph = ((t * 0.12 + (hash(String(o.id || "s")) % 100) / 100) % 1); c.sheen.setAttribute("transform", `translate(${f1(lerp(-C.L * 0.8, C.L * 0.8, ph))},0)`); c.sheen.setAttribute("opacity", f2(0.22 * Math.sin(ph * Math.PI))); }
      // wreck (from t), mirror twisted off
      if (c.wreckG) { c.wreckG.setAttribute("opacity", wreckOn ? 1 : 0); c.intact.setAttribute("clip-path", wreckOn ? `url(#${c.wclip})` : "none"); }
      if (c.mirror) c.mirror.setAttribute("opacity", o.mirror === false || (typeof o.mirror === "number" && t >= o.mirror) ? 0 : 1);
      // water inside (fill: [[t, 0..1]] of the window height), level kept horizontal on screen
      if (c.fillG) { const u = clamp(keyAt(o.fill, t, 0), 0, 1), lvl = lerp(-10, Math.min(...C.glass.join(" ").match(/-?\d+(\.\d+)?/g).map(Number).filter((q, i) => i % 2)) - 2, u); c.fillR.setAttribute("y", f1(lvl)); c.fillR.setAttribute("transform", `rotate(${f2(-tl)},0,${f1(lvl)})`); c.fillL.setAttribute("d", u > 0.02 ? `M-300,${f1(lvl + Math.sin(t * 4) * 0.8)} L300,${f1(lvl - Math.sin(t * 4) * 0.8)}` : ""); c.fillL.setAttribute("transform", `rotate(${f2(-tl)},0,${f1(lvl)})`); c.fillG.setAttribute("opacity", u > 0.01 ? 1 : 0); }
      if (c.burst) {
        const a = c.burst.at, tau = t - a, i = c.burst.win || 0, gp = c.glass[i], bb = c.burstBox, xs2 = bb.filter((q, j) => !(j % 2)), ys2 = bb.filter((q, j) => j % 2), x0 = Math.min(...xs2), x1 = Math.max(...xs2), y0 = Math.min(...ys2), y1 = Math.max(...ys2);
        gp.setAttribute("fill-opacity", tau >= 0 ? 0.3 : o.glass ?? C.glassAlpha ?? 0.78); c.glassShine[i].setAttribute("opacity", tau >= 0 ? 0 : 0.25);
        c.crack.setAttribute("opacity", tau > -0.18 && tau < 0 ? 0.9 : 0);
        if (tau > -0.18) c.crack.setAttribute("d", `M${f1(x0 + 6)},${f1(y1 - 3)} L${f1((x0 + x1) / 2)},${f1((y0 + y1) / 2)} L${f1(x1 - 4)},${f1(y0 + 3)} M${f1((x0 + x1) / 2)},${f1((y0 + y1) / 2)} L${f1(x0 + 4)},${f1(y0 + 4)} M${f1((x0 + x1) / 2)},${f1((y0 + y1) / 2)} L${f1(x1 - 6)},${f1(y1 - 2)}`);
        c.jag.setAttribute("opacity", tau >= 0 ? 1 : 0); c.jag.setAttribute("d", `M${f1(x0 + 2)},${f1(y1 - 1)} L${f1(x0 + 6)},${f1(y1 - 5)} L${f1(x0 + 10)},${f1(y1 - 2)} L${f1(x0 + 15)},${f1(y1 - 6)} L${f1(x0 + 20)},${f1(y1 - 1.5)} M${f1(x1 - 3)},${f1(y0 + 2)} L${f1(x1 - 7)},${f1(y0 + 7)} L${f1(x1 - 4)},${f1(y0 + 10)}`);
        c.crumbs.forEach((q) => { if (tau < 0 || tau > 0.6) { q.e.setAttribute("opacity", 0); return; } const x = lerp(x0, x1, q.u) + q.vx * 2.4 * tau, y = lerp(y0, y1, q.v) + q.vy * 1.6 * tau + 0.5 * 1400 * tau * tau; q.e.setAttribute("opacity", f2(1 - tau / 0.6)); q.e.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(q.sp * tau)}) scale(1.6)`); });
      }
      // thrust: white cold-gas jets (+ the roar of mist and streaks in the world)
      const thr = C.nozzles && on27(o.thrust, t);
      if (c.jets) {
        c.jets.setAttribute("opacity", thr && on ? 1 : 0);
        if (thr) { const t0 = t0Of(o.thrust), ign = clamp((t - t0) / 0.15, 0, 1), back = clamp(v / 900, -1, 1);
          c.jetEls.forEach((J, i) => { const [nx, ny] = C.nozzles[i], fl = 0.85 + 0.15 * Math.sin(t * 61 + i * 2.3) + 0.08 * Math.sin(t * 97 + i), Lj = (46 + 10 * Math.sin(i * 1.7)) * fl * ign, bx = -back * Lj * 0.55;
            J.out.setAttribute("d", `M${nx - 4},${ny} L${nx + 4},${ny} L${f1(nx + bx + 10)},${f1(ny + Lj)} L${f1(nx + bx - 10)},${f1(ny + Lj)} Z`);
            J.core.setAttribute("d", `M${nx - 2},${ny} L${nx + 2},${ny} L${f1(nx + bx * 0.6 + 3)},${f1(ny + Lj * 0.6)} L${f1(nx + bx * 0.6 - 3)},${f1(ny + Lj * 0.6)} Z`);
            J.st.setAttribute("d", `M${f1(nx + bx * 0.3 - 6)},${f1(ny + Lj * 0.3)} L${f1(nx + bx * 1.2 - 9)},${f1(ny + Lj * 1.3)} M${f1(nx + bx * 0.3 + 6)},${f1(ny + Lj * 0.35)} L${f1(nx + bx * 1.2 + 8)},${f1(ny + Lj * 1.2)}`); });
        }
      }
      // world FX
      const P = (tb) => { const [x, y] = tractorAt(o, tb), ss = o.s || sc(o, y); return [x, y, ss, Math.cos(yawAt(o, tb) * D2R)]; };
      const ground = (tb) => { const [x, y] = tractorAt(o, tb); return y + lift(o, tb); };
      const wpt = (tb, wx, wy) => { const [x, y, ss, cyb] = P(tb); return [x + f * wx * ss * cyb, y + wy * ss, ss]; };
      const spinning = (tb) => o.water == null && !o.float && (o.spin || []).some((q) => tb >= q.at && tb < q.at + (q.dur || 1.2) * 0.8);
      // tyre smoke (tyre_smoke ranges, every spin, braking with locked wheels — not on a wet road: spray instead)
      runPart(c.smoke, t, 0.04, 1.6, (tb, i) => { if (on27(o.spray, tb) || !(on27(o.tyre_smoke, tb) || spinning(tb) || (o.lock && on27(o.lock, tb) && Math.abs(speedAt(o, tb)) > 40))) return null; const W = C.wheels[i % 2 ? 1 : 0]; return wpt(tb, W[0], 0); }, (e, q, u, age, r) => { const ss = q[2]; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 50 * ss + (r - 0.5) * age * 60 * ss)); e.setAttribute("cy", f1(q[1] - 8 * ss - age * 30 * ss)); e.setAttribute("r", f1((12 + 52 * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft(o.smoke_color || "#eef0f1")); e.setAttribute("opacity", f2(0.9 * Math.pow(1 - u, 0.8))); });
      // the thrusters' cold gas: white mist shot down, hitting the ground and rolling out both ways (the white roar)
      runPart(c.mist, t, 0.016, 1.1, (tb, i) => { if (!(C.nozzles && on27(o.thrust, tb))) return null; const nz = C.nozzles[i % C.nozzles.length], q = wpt(tb, nz[0], nz[1]); return [q[0], q[1], q[2], ground(tb)]; }, (e, q, u, age, r) => { const ss = q[2], drop = Math.max(0, q[3] - q[1]), d = age * 700 * ss, fall = Math.min(drop, d), spread = Math.max(0, d - drop) * 0.7; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 36 * ss + (r < 0.5 ? -1 : 1) * spread - (o.face || 1) * age * 80 * ss)); e.setAttribute("cy", f1(q[1] + fall - spread * 0.1 - (d > drop ? age * 20 * ss : 0))); e.setAttribute("r", f1((10 + 44 * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft("#f6f9fc")); e.setAttribute("opacity", f2(0.95 * Math.pow(1 - u, 0.7))); });
      // landing dust (+ a ground burst when the thrusters light)
      runPart(c.dust, t, 0.014, 1.4, (tb, i) => { for (const j of o.jump || []) { const tl2 = j.at + (j.dur || 1); if (tb >= tl2 && tb < tl2 + 0.2 && j.dust !== false) { const W = C.wheels[i % 2]; return wpt(tb, W[0], 0).concat([0, 0, j.dust]); } } const t0 = C.nozzles && t0Of(o.thrust); if (C.nozzles && o.thrust && tb >= t0 && tb < t0 + 0.3) { const q = wpt(tb, 0, 0); return [q[0], ground(tb), q[2], 0, 1]; } return null; }, (e, q, u, age, r) => { const ss = q[2], white = q[4], sx = r < 0.5 ? -1 : 1; e.setAttribute("cx", f1(q[0] + sx * (white ? 320 : 150) * ss * Math.pow(u, 0.6) + (r - 0.5) * 30 * ss)); e.setAttribute("cy", f1(q[1] - 10 * ss - age * 16 * ss)); e.setAttribute("r", f1((10 + (white ? 64 : 40) * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft(white ? "#f6f9fc" : typeof q[5] === "string" ? q[5] : o.dust || "#bdb6aa")); e.setAttribute("opacity", f2((white ? 0.95 : 0.85) * Math.pow(1 - u, 0.8))); });
      // sparks: landings (j.sparks !== false), sparks: [[t0, t1]] (a wheel / the belly on the road), wreck impact
      runPart(c.spark, t, 0.012, 0.32, (tb, i) => { let src = null; for (const j of o.jump || []) { const tl2 = j.at + (j.dur || 1); if (j.sparks !== false && tb >= tl2 && tb < tl2 + 0.14) src = C.wheels[i % 2][0]; } if (on27(o.sparks, tb)) src = C.wheels[0][0]; if (typeof o.wreck === "number" && tb >= o.wreck && tb < o.wreck + 0.12) src = C.nose * 0.9; return src == null ? null : wpt(tb, src, -2); }, (e, q, u, age, r) => { const ss = q[2], dir = -(o.face || 1), vx = dir * (300 + r * 500) * ss, vy = -(120 + ((r * 7) % 1) * 280) * ss, x = q[0] + vx * age, y = q[1] + vy * age + 0.5 * 1800 * ss * age * age; e.setAttribute("d", `M${f1(x)},${f1(y)} L${f1(x - vx * 0.03)},${f1(y - (vy + 1800 * ss * age) * 0.03)}`); e.setAttribute("stroke-width", f1(2.2 * ss)); e.setAttribute("opacity", f2(1 - u)); });
      // water spray from the tyres (spray: [[t0, t1]]): a fan of droplets thrown back and up + a soft wet mist
      runPart(c.spray, t, 0.012, 0.7, (tb, i) => { if (!on27(o.spray, tb)) return null; const W = C.wheels[i % 2]; return wpt(tb, W[0] - (o.face || 1) * W[1] * 0.6, -W[1] * 0.3).concat([speedAt(o, tb)]); }, (e, q, u, age, r) => { const ss = q[2], sp = q[3], k = clamp(Math.abs(sp) / (500 * ss) + 0.25, 0.25, 1.5), mist = r > 0.62, vx = -sp * (mist ? 0.25 : 0.45) + (r - 0.5) * 180 * ss, vy = -(120 + r * 260) * ss * k, x = q[0] + vx * age, y = Math.min(q[1] + 30 * ss, q[1] + vy * age + 0.5 * 1500 * ss * age * age); e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("r", f1(mist ? (8 + 30 * u) * ss : (1.6 + 3 * u) * ss)); e.setAttribute("fill", mist ? c.soft("#dcebf2") : "#eef7fb"); e.setAttribute("opacity", f2((mist ? 0.7 : 0.9) * (1 - u) * Math.min(1, k + 0.2))); });
      // oil drips (oil: true | [[t0, t1]]): drops from the belly to the ground
      runPart(c.drops, t, 0.45, 0.9, (tb) => { if (!o.oil || !on27(o.oil, tb)) return null; const bl = C.belly || [0, -9]; return wpt(tb, bl[0], bl[1]).concat([ground(tb)]); }, (e, q, u, age) => { const ss = q[2], y = q[1] + 0.5 * 1200 * ss * age * age, land = y >= q[3]; e.setAttribute("cx", f1(q[0])); e.setAttribute("cy", f1(land ? q[3] : y)); e.setAttribute("r", f1(land ? 3.2 * ss : 1.6 * ss)); e.setAttribute("opacity", f2(land ? 0.8 * (1 - u) : 0.95)); });
      drawSmoke(c, o, t, wpt, s);
      if (c.foam) { const [x, y] = tractorAt(o, t), Lw = ((C.L / 2) * Math.abs(cy) + (C.W / 2) * Math.abs(sy)) * s, wy = o.water, deep = y + 4 * s > wy; c.foam.setAttribute("opacity", on && deep ? 0.85 : 0); c.foam.setAttribute("d", `M${f1(x - Lw * 1.02)},${f1(wy)} Q${f1(x - Lw * 0.5)},${f1(wy - 3 * s + Math.sin(t * 5) * 1.5 * s)} ${f1(x)},${f1(wy - 1)} T${f1(x + Lw * 1.02)},${f1(wy)}`); c.rip.forEach((e, i) => { const u = ((t * 0.6 + i / 3) % 1); e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(wy + 2 * s)); e.setAttribute("rx", f1(Lw * (1.05 + u * 0.7))); e.setAttribute("ry", f1((4 + u * 10) * s)); e.setAttribute("opacity", on && deep ? f2(0.55 * (1 - u)) : 0); }); }
    }
    function drawSmoke(c, o, t, wpt) {
      if (!c.wsmoke) return;
      runPart(c.wsmoke, t, 0.1, 2.6, (tb) => (on27(o.smoke, tb) ? wpt(tb, c.C.smokeAt[0], c.C.smokeAt[1]) : null), (e, q, u, age, r) => { const ss = q[2]; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 22 * ss + age * (o.wind ?? -16) * ss)); e.setAttribute("cy", f1(q[1] - age * 52 * ss)); e.setAttribute("r", f1((9 + 38 * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft(u < 0.35 ? "#3e4144" : "#6b6f72")); e.setAttribute("opacity", f2(0.85 * Math.pow(1 - u, 0.9))); });
    }

    // ---------------------------------------------------------------- the VEH entries
    // seated poses for the low cars (root = the cabin floor: hip 10 above it, reclined 10°, legs stretched forward)
    const SIT27 = { drive: { lean: -10, bob: 36, legs: [{ ik: [38, -4], bend: "up" }, { ik: [35, -3], bend: "up" }], arms: [{ ik: [24, -38], elbow: "down" }, { ik: [22, -37], elbow: "down" }] },
      ride: { lean: -10, bob: 36, legs: [{ ik: [38, -4], bend: "up" }, { ik: [35, -3], bend: "up" }], arms: [{ ik: [14, -16], elbow: "down" }, { ik: [12, -15], elbow: "down" }] } };
    const CAR_KINDS = ["roadster", "rally", "saloon", "rocket", "showcar"];
    for (const kind of CAR_KINDS) {
      const C = kind === "showcar" ? CS.showcar_a : CS[kind];
      const M = (VEH[kind] = { L: C.L, color: C.color, wheels: [], seats: { ...C.seats }, body: "M0,0", glass: "", light: C.beamAt, exhaust: C.exhaust || [C.tail, -12], pivot: [0, -20], sinkDepth: 22, vib: kind === "rally" ? 0.8 : 0.25, e27: true,
        points: { nose: [C.nose, -20], tail: [C.tail, -20], roof: [0, -(C.fv.r)], window: [C.seats.driver[0], -(C.fv.b + 6)], wheel: [C.wheels[0][0], -C.wheels[0][1]] } });
      // the drivers sit, hands forward to the wheel (the rest sit_chair)
      M.seatPose = { driver: SIT27.drive, passenger: SIT27.ride, back: SIT27.ride, back2: SIT27.ride };
      M.rock = (o, t) => { const Cx = specOf(o); return pitchAt(o, t, Cx) * Math.cos(yawAt(o, t) * D2R); };
      M.seatDy = (o, t) => compAt(o, t, specOf(o));
      M.seatFor = (o, sk, t) => { const Cx = specOf(o), st = Cx.seats[sk] || Cx.seats.driver; if (!st) return null; const y = yawAt(o, t), cyw = Math.cos(y * D2R), syw = Math.sin(y * D2R), lat = ((Cx.seatLat || {})[sk] || 0) * Cx.W;
        // 2026-11-04: a front / back rider (riderView) sits upright — sink it so the head (+ a helmet) stays under the head-on / tail-on roof
        let dy = 0; if (Math.abs(cyw) <= 0.45 && Cx.fv && Cx.rv) { const R = syw > 0 ? Cx.fv.r : Cx.rv.r, top = st[1] - 64.5; if (top < -(R - 2)) dy = Math.min(14, -(R - 2) - top); }
        return [st[0] * cyw - lat * syw, st[1] + dy]; };
      // 2026-11-04: in a head-on / tail-on view (spins, swing-ins) the riders turn into front / back figures (hands to the wheel or
      // the lap) instead of side figures whose legs and arms poke out of the narrow body
      M.riderView = (o, sk, t) => {
        const y = yawAt(o, t), c = Math.cos(y * D2R);
        if (Math.abs(c) > 0.45) return null;
        const view = Math.sin(y * D2R) > 0 ? "front" : "back", drv = sk === "driver";
        return { view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: drv ? [{ ik: [-12, -40] }, { ik: [12, -40] }] : [{ ik: [-9, -18] }, { ik: [9, -18] }] };
      };
      M.makeTop = (V, o) => { makeCar(V, o); if (o.smoke) V.c.wsmoke = makePart(V.c.fxB, 24, "#6a6d70"); };
      M.draw = (V, o, t, k) => drawCar(V, o, t, k);
      if (kind === "showcar") M.seats = { driver: [-8, -16], passenger: [-10, -16], back: [-62, -16] };
    }
    VEH.saloon.seats = { ...CS.saloon.seats };

    // ---------------------------------------------------------------- transporter (two-deck car carrier) + box truck (generic parts)
    // transporter: 940 × 230 units (≈ 17 m), cab right, the two decks carry `cars` (colours, default 6) as plain shapes
    VEH.transporter = { L: 940, color: "#c8322a", wheels: [[400, 26], [300, 26], [-260, 26], [-326, 26], [-392, 26]], seats: { driver: [380, -96] },
      body: "M330,-34 L330,-200 L418,-200 Q436,-196 444,-172 L456,-112 Q466,-104 466,-86 L466,-34 Z", glass: "M342,-190 L414,-190 L428,-128 L342,-128 Z",
      chassis: "M-466,-40 L330,-40 L330,-28 L-466,-28 Z",
      extra: [["M330,-200 L330,-222 L398,-218 L418,-200 Z", "#a82a22"], ["M456,-160 L470,-162 L472,-130 L458,-128 Z", "#2e3134"], ["M336,-58 L372,-58 L372,-48 L336,-48 Z", "#3b3f44"], ["M462,-60 L470,-60 L470,-36 L462,-36 Z", "#2e3134"]],
      light: [460, -74], exhaust: [326, -40], pivot: [0, 0],
      make(V, o) {
        const D = el("g", {}, V.body), col = o.deck || "#cfd3d6", dk = shadeHex(col, 0.7);
        const beam = (d, w) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 3.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, D); el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, D); };
        beam("M-466,-46 L326,-46", 8); beam("M-456,-150 L250,-150 L326,-178", 7); beam("M-456,-222 L240,-222", 4);
        for (const x of [-446, -330, -214, -98, 18, 134, 240]) beam(`M${x},-46 L${x},-222`, 4.5);
        for (const x of [-388, -272, -156, -40, 76, 188]) el("path", { d: `M${x},-150 L${x + 50},-222 M${x},-46 L${x + 50},-150`, stroke: dk, "stroke-width": 2.4 }, D);
        const cars = o.cars || ["#b8322c", "#f2f3f1", "#3b5f86", "#1f2226", "#e8b21e", "#7a8a6a"];
        const slots = [[-380, -50], [-150, -50], [80, -50], [-370, -154], [-140, -154], [80, -158]];
        cars.slice(0, 6).forEach((cc, i) => { const [x, y] = slots[i], g = el("g", { transform: `translate(${x},${y}) scale(0.78)` }, D); PP(g, CS.showcar_c.body + " " + CS.showcar_c.glass.join(" "), cc, 3).setAttribute("fill-rule", "evenodd"); for (const gx of [76, -82]) { el("circle", { cx: gx, cy: -19, r: 19, fill: "#1b1b1b", stroke: INK, "stroke-width": 2.4 }, g); el("circle", { cx: gx, cy: -19, r: 11, fill: "#aeb5bb", stroke: INK, "stroke-width": 1.6 }, g); } CS.showcar_c.glass.forEach((d) => PP(g, d, "#27313b", 2, { "fill-opacity": 0.8 })); });
      } };
    // box truck: a parked 7.5 t box lorry (≈ 8 m: 450 × 200 units), plain white box, roller shutter at the back
    VEH.box_truck = { L: 450, color: "#eceeed", cab: "#eceeed", wheels: [[-130, 24], [158, 24]], seats: { driver: [168, -86], passenger: [150, -86] },
      body: "M120,-30 L120,-170 L180,-170 Q198,-168 206,-146 L216,-98 Q226,-92 226,-76 L226,-30 Z", box: "M-226,-36 L-226,-200 L114,-200 L114,-36 Z",
      glass: "M130,-160 L178,-160 L192,-112 L130,-112 Z", chassis: "M-226,-36 L120,-36 L120,-26 L-226,-26 Z",
      detail: "M-170,-196 L-170,-40 M-110,-196 L-110,-40 M-50,-196 L-50,-40 M10,-196 L10,-40 M70,-196 L70,-40 M134,-108 L196,-108 L196,-36 M134,-108 L134,-36",
      extra: [["M-226,-200 L114,-200 L114,-190 L-226,-190 Z", "shade"], ["M-226,-48 L114,-48 L114,-36 L-226,-36 Z", "shade"], ["M-232,-196 L-226,-196 L-226,-40 L-232,-40 Z", "#9aa1a7"],
        ["M-228,-190 L-228,-46 M-228,-176 L-226,-176 M-228,-160 L-226,-160 M-228,-144 L-226,-144", "none"], ["M214,-140 L224,-142 L226,-114 L216,-112 Z", "#2e3134"], ["M218,-64 L226,-64 L226,-36 L218,-36 Z", "#2e3134"],
        ["M-226,-74 L-220,-74 L-220,-60 L-226,-60 Z", "#c8322a"], ["M30,-26 L100,-26 L100,-12 L30,-12 Z", "#8c9196"]],
      light: [222, -66], exhaust: [118, -30] };

    // ---------------------------------------------------------------- OBJ far_lights: THE LAP's headlights on the far hill
    // { type: "far_lights", path: [[x, y], …] (stage px, the far circuit), at, dur, size? (lamp radius px, 2.6), gap? (px between the
    //   pair, 5), glow? (halo radius px, 16), color? ("#fff4d6"), ease? ("none"), flashes? (n, 0), flashAt? (default at + dur),
    //   flashOn? (0.22 s), flashOff? (0.3 s), out? (true: dark after the flashes / the run), trail? (true), beam? (true), z? }
    // A pair of tiny bright dots runs the polyline at constant speed with a soft glow, a faint forward beam and a light trail;
    // going up-screen (away) it shows two red tail dots instead. At the end: `flashes` bright pulses, then out.
    OBJ.far_lights = {
      make(g, o) {
        const E = { g: el("g", {}, g) };
        E.trail = el("path", { fill: "none", stroke: o.color || "#fff4d6", "stroke-linecap": "round", opacity: 0 }, E.g);
        E.beam = el("path", { fill: o.color || "#fff4d6", opacity: 0 }, E.g);
        E.halo = el("circle", { r: 1, fill: o.color || "#fff4d6", opacity: 0 }, E.g); E.halo2 = el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, E.g);
        E.l = [0, 1].map(() => el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, E.g));
        const P = o.path || [[0, 0], [100, 0]]; let acc = 0; E.cum = [0]; for (let i = 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); E.cum.push(acc); } E.len = acc || 1; E.P = P;
        return E;
      },
      draw(E, o, t, on) {
        const at = o.at ?? 0, dur = o.dur ?? 6, n = o.flashes || 0, fa = o.flashAt ?? at + dur, fOn = o.flashOn ?? 0.22, fOff = o.flashOff ?? 0.3, end = n ? fa + n * (fOn + fOff) : at + dur;
        const vis = on && t >= at && (t < end || o.out === false);
        [E.trail, E.beam, E.halo, E.halo2, ...E.l].forEach((e) => e.setAttribute("opacity", 0)); if (!vis) return;
        const posAt = (tt) => { const u = (EASE[o.ease || "none"] || EASE.none)(clamp((tt - at) / dur, 0, 1)) * E.len; let i = 1; while (i < E.cum.length - 1 && E.cum[i] < u) i++; const k = (u - E.cum[i - 1]) / (E.cum[i] - E.cum[i - 1] || 1), a = E.P[i - 1], b = E.P[i]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), b[0] - a[0], b[1] - a[1]]; };
        const [x, y, dx, dy] = posAt(t), dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, sz = o.size ?? 2.6, gap = (o.gap ?? 5) * (0.3 + 0.7 * Math.abs(uy)), away = uy < -0.35 && !o.head_only;
        let flash = 1, inFlash = false;
        if (n && t >= fa) { const k = t - fa, per = fOn + fOff, m = k % per; inFlash = k < n * per; flash = inFlash ? (m < fOn ? 2.4 : 0) : o.out === false ? 1 : 0; }
        if (flash <= 0) return;
        const flk = 0.9 + 0.1 * Math.sin(t * 23), col = away ? "#ff4a3a" : "#ffffff", gl = (o.glow ?? 16) * (inFlash ? 1.7 : 1);
        const moving = t < at + dur;
        E.halo.setAttribute("cx", f1(x)); E.halo.setAttribute("cy", f1(y)); E.halo.setAttribute("r", f1(gl * flk)); E.halo.setAttribute("opacity", f2((away ? 0.22 : 0.3) * Math.min(1.6, flash)));
        E.halo2.setAttribute("cx", f1(x)); E.halo2.setAttribute("cy", f1(y)); E.halo2.setAttribute("r", f1(gl * 0.42 * flk)); E.halo2.setAttribute("opacity", f2((away ? 0.25 : 0.5) * Math.min(1.6, flash))); E.halo2.setAttribute("fill", away ? "#ffb0a6" : "#ffffff");
        E.l.forEach((e, i) => { e.setAttribute("cx", f1(x + (i ? 1 : -1) * gap * 0.5 * (Math.abs(uy) > 0.3 ? 1 : 0.3))); e.setAttribute("cy", f1(y + (i ? 1 : -1) * gap * 0.5 * (Math.abs(uy) > 0.3 ? 0 : 0.15))); e.setAttribute("r", f2(sz * (inFlash ? 1.5 : 1))); e.setAttribute("fill", col); e.setAttribute("opacity", 1); });
        if (o.beam !== false && !away && moving) { const L = 26 * sz, w = 9 * sz; E.beam.setAttribute("d", `M${f1(x)},${f1(y)} L${f1(x + ux * L - uy * w)},${f1(y + uy * L + ux * w)} L${f1(x + ux * L + uy * w)},${f1(y + uy * L - ux * w)} Z`); E.beam.setAttribute("opacity", 0.13); }
        if (o.trail !== false && moving) { const pts = []; for (let k = 0; k <= 8; k++) { const q = posAt(t - k * 0.05); pts.push(`${f1(q[0])},${f1(q[1])}`); } E.trail.setAttribute("d", "M" + pts.join(" L")); E.trail.setAttribute("stroke-width", f1(sz * 1.3)); E.trail.setAttribute("opacity", 0.28); E.trail.setAttribute("stroke", away ? "#ff5a4a" : o.color || "#fff4d6"); }
      } };

    // ---------------------------------------------------------------- OBJ turntable: the show-car turntable (a low disc turning)
    // { type: "turntable", x, y (the disc's centre on the floor), r (px, half its width), h? (px rim height, r × 0.07), rate? (deg/s,
    //   6), color? ("#cfd3d8"), rim? ("#7d848b"), led? (true: a thin light ring), spot? (false: a soft spotlight cone from above), z? }
    // Put the car (any kind, best showcar / roadster) at x, y − h with `turn_rate: <same rate>` so it swings slowly through its views.
    OBJ.turntable = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, r = o.r || 200, ry = r * 0.17, h = o.h ?? r * 0.07;
        if (o.spot) { E.spot = el("path", { d: `M${o.x - r * 0.25},${o.y - 1400} L${o.x + r * 0.25},${o.y - 1400} L${o.x + r * 1.05},${o.y - h} L${o.x - r * 1.05},${o.y - h} Z`, fill: "#fffbe8", opacity: 0.1 }, E.g); el("ellipse", { cx: o.x, cy: o.y - h, rx: r * 1.15, ry: ry * 1.25, fill: "#fffbe8", opacity: 0.12 }, E.g); }
        el("ellipse", { cx: o.x, cy: o.y + 2, rx: r * 1.03, ry: ry * 1.05, fill: "#000", opacity: 0.25 }, E.g);
        PP(E.g, `M${o.x - r},${o.y - h} L${o.x - r},${o.y} A${r},${ry} 0 0 0 ${o.x + r},${o.y} L${o.x + r},${o.y - h} Z`, o.rim || "#7d848b", 2.4);
        E.top = el("ellipse", { cx: o.x, cy: o.y - h, rx: r, ry, fill: o.color || "#cfd3d8", stroke: INK, "stroke-width": 2.4 }, E.g);
        E.marks = Array.from({ length: 16 }, () => el("path", { fill: "none", stroke: shadeHex(o.color || "#cfd3d8", 0.8), "stroke-width": 1.4 }, E.g));
        el("ellipse", { cx: o.x, cy: o.y - h, rx: r * 0.25, ry: ry * 0.25, fill: "none", stroke: shadeHex(o.color || "#cfd3d8", 0.75), "stroke-width": 1.4 }, E.g);
        if (o.led !== false) E.led = el("path", { d: `M${o.x - r},${o.y - h * 0.4} A${r},${ry} 0 0 0 ${o.x + r},${o.y - h * 0.4}`, fill: "none", stroke: "#e8f6ff", "stroke-width": 1.8, opacity: 0.85 }, E.g);
        E.r = r; E.ry = ry; E.h = h; return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return; o._z = o.z ?? o.y - E.h - 1;
        const a0 = (o.rate ?? 6) * t * D2R;
        E.marks.forEach((m, i) => { const a = a0 + (i * Math.PI * 2) / 16, c = Math.cos(a), s = Math.sin(a); m.setAttribute("d", `M${f1(o.x + c * E.r * 0.3)},${f1(o.y - E.h + s * E.ry * 0.3)} L${f1(o.x + c * E.r * 0.95)},${f1(o.y - E.h + s * E.ry * 0.95)}`); m.setAttribute("opacity", s > -0.2 ? 0.7 : 0.35); });
        if (E.led) E.led.setAttribute("opacity", f2(0.7 + 0.15 * Math.sin(t * 2)));
      } };

    // ---------------------------------------------------------------- OBJ dashboard: the POV cockpit (front: true; keep the camera still)
    // { type: "dashboard", style: "roadster"|"saloon"|"rally", x? (left, 0), y? (bottom, 1080), w? (1920), screen?: "TEXT" | [[t, "TEXT"], …]
    //   (the big line), sub?: same (the small line), battery?: pct | [[t, pct]], wheel?: [[t, deg]] (steering), hands?: true (white
    //   gloved hands on the rim), warn?: [[t0, t1]] (the screen blinks red), lit? (true: screen on), frame? (true: A-pillars + roof),
    //   night? (true: darker trim), shake?: [[t0, t1, amp]] (px) }
    OBJ.dashboard = {
      make(g, o) {
        const W = o.w || 1920, x0 = o.x ?? 0, y0 = o.y ?? 1080, st = o.style || "roadster", E = { g: el("g", { transform: `translate(${x0},${y0})` }, g), st };
        const dash = st === "rally" ? "#2a2c2b" : "#16181b", top = st === "rally" ? "#3a3c3a" : "#24272b", gid = uid(o, "g");
        const fl = el("filter", { id: gid, x: "-30%", y: "-30%", width: "160%", height: "160%" }, el("defs", {}, E.g)); el("feGaussianBlur", { stdDeviation: 7 }, fl);
        E.in = el("g", {}, E.g);
        if (o.frame !== false) {
          PP(E.in, `M0,-1090 L${W},-1090 L${W},-1010 C${W * 0.7},-990 ${W * 0.3},-990 0,-1010 Z`, "#101113", 3);
          PP(E.in, `M-10,-1012 L${W * 0.11},-1000 L${W * 0.02},-330 L-10,-330 Z`, "#131416", 3); PP(E.in, `M${W + 10},-1012 L${W * 0.89},-1000 L${W * 0.98},-330 L${W + 10},-330 Z`, "#131416", 3);
          PP(E.in, `M${W * 0.44},-1000 L${W * 0.56},-1000 L${W * 0.56},-930 C${W * 0.56},-918 ${W * 0.44},-918 ${W * 0.44},-930 Z`, "#1d2024", 3); el("path", { d: `M${W * 0.452},-990 L${W * 0.548},-990 L${W * 0.548},-936 L${W * 0.452},-936 Z`, fill: "#3a4652", opacity: 0.8 }, E.in);
          if (st === "rally") for (const [a, b] of [[[W * 0.06, -1000], [W * 0.16, -330]], [[W * 0.94, -1000], [W * 0.84, -330]]]) { el("path", { d: `M${a[0]},${a[1]} L${b[0]},${b[1]}`, stroke: INK, "stroke-width": 34, "stroke-linecap": "round" }, E.in); el("path", { d: `M${a[0]},${a[1]} L${b[0]},${b[1]}`, stroke: "#c9ccd1", "stroke-width": 26, "stroke-linecap": "round" }, E.in); el("path", { d: `M${a[0] + 6},${a[1]} L${b[0] + 6},${b[1]}`, stroke: "#ffffff", "stroke-width": 5, opacity: 0.5 }, E.in); }
        }
        PP(E.in, `M-10,-300 C${W * 0.25},-345 ${W * 0.75},-345 ${W + 10},-300 L${W + 10},10 L-10,10 Z`, dash, 3.4);
        el("path", { d: `M-10,-300 C${W * 0.25},-345 ${W * 0.75},-345 ${W + 10},-300 L${W + 10},-272 C${W * 0.75},-316 ${W * 0.25},-316 -10,-272 Z`, fill: top }, E.in);
        el("path", { d: `M0,-200 C${W * 0.3},-228 ${W * 0.7},-228 ${W},-200`, fill: "none", stroke: "#2e3236", "stroke-width": 3 }, E.in);
        if (st === "saloon") PP(E.in, `M${W * 0.05},-262 C${W * 0.3},-290 ${W * 0.7},-290 ${W * 0.95},-262 L${W * 0.95},-246 C${W * 0.7},-274 ${W * 0.3},-274 ${W * 0.05},-246 Z`, "#3b2e24", 1.6);
        // the screen
        E.scr = el("g", {}, E.in);
        const sc2 = st === "saloon" ? { x: W * 0.6, y: -440, w: 330, h: 430, r: 0 } : st === "rally" ? { x: W * 0.64, y: -360, w: 230, h: 90, r: -2 } : { x: W * 0.64, y: -400, w: 470, h: 280, r: -4 };
        E.sc = sc2;
        const S = el("g", { transform: `translate(${sc2.x},${sc2.y}) rotate(${sc2.r})` }, E.scr);
        PP(S, `M${-sc2.w / 2 - 14},${-sc2.h / 2 - 14} L${sc2.w / 2 + 14},${-sc2.h / 2 - 14} L${sc2.w / 2 + 14},${sc2.h / 2 + 14} L${-sc2.w / 2 - 14},${sc2.h / 2 + 14} Z`, "#0a0b0c", 3);
        if (st !== "rally") el("path", { d: `M-24,${sc2.h / 2 + 14} L-40,${sc2.h / 2 + 90} L40,${sc2.h / 2 + 90} L24,${sc2.h / 2 + 14} Z`, fill: "#0e0f11", stroke: INK, "stroke-width": 2 }, S);
        E.bg = el("rect", { x: -sc2.w / 2, y: -sc2.h / 2, width: sc2.w, height: sc2.h, rx: 6, fill: "#0b1824" }, S);
        E.glowR = el("rect", { x: -sc2.w / 2 - 10, y: -sc2.h / 2 - 10, width: sc2.w + 20, height: sc2.h + 20, rx: 12, fill: "#5fc8ff", opacity: 0.18, filter: `url(#${gid})` }, S); S.insertBefore(E.glowR, S.firstChild);
        const fs1 = st === "saloon" ? 50 : st === "rally" ? 34 : 62, fs2 = st === "rally" ? 20 : 30; E.fs1 = fs1; E.fs2 = fs2;
        E.t1g = { setAttribute() {}, set textContent(v) {} }; // the glow is a <use> of E.t1 (added after it): one text block for the checker
        E.t1 = el("text", { id: E.t1id = uid(o, "t1"), x: 0, y: st === "saloon" ? -80 : -sc2.h * 0.12, "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-weight": 700, "font-size": fs1, fill: "#effcff" }, S);
        { const u = el("use", { href: "#" + E.t1id, opacity: 0.9, filter: `url(#${gid})`, style: "fill:#7fe0ff" }, S); S.insertBefore(u, E.t1); E.t1u = u; }
        E.t2 = el("text", { x: 0, y: st === "saloon" ? -20 : sc2.h * 0.1, "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-weight": 500, "font-size": fs2, fill: "#9fd8ee" }, S);
        const by = st === "saloon" ? 70 : sc2.h * 0.3, bw = sc2.w * 0.62, bh = st === "rally" ? 12 : 26;
        E.bat = { g: el("g", {}, S), w: bw }; el("rect", { x: -bw / 2, y: by - bh / 2, width: bw, height: bh, rx: 4, fill: "none", stroke: "#9fd8ee", "stroke-width": 2.4 }, E.bat.g); el("rect", { x: bw / 2 + 2, y: by - bh / 4, width: 6, height: bh / 2, fill: "#9fd8ee" }, E.bat.g);
        E.bat.fill = el("rect", { x: -bw / 2 + 4, y: by - bh / 2 + 4, width: 1, height: bh - 8, rx: 2, fill: "#4fe08a" }, E.bat.g);
        E.bat.txt = el("text", { x: 0, y: by + bh / 2 + (st === "rally" ? 18 : 40), "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-weight": 700, "font-size": st === "rally" ? 18 : 32, fill: "#d8f6ff" }, E.bat.g);
        if (st === "saloon") { // instrument strip behind the wheel
          PP(E.in, `M${W * 0.27},-366 L${W * 0.39},-366 L${W * 0.395},-292 L${W * 0.265},-292 Z`, "#0a0b0c", 3); el("rect", { x: W * 0.274, y: -360, width: W * 0.112, height: 62, rx: 4, fill: "#0b1824" }, E.in);
          E.inst = el("text", { x: W * 0.33, y: -316, "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-weight": 700, "font-size": 34, fill: "#d8f6ff" }, E.in);
        }
        if (st === "rally") { // three round gauges in a binnacle + toggle switches
          PP(E.in, `M${W * 0.18},-330 C${W * 0.18},-430 ${W * 0.48},-430 ${W * 0.48},-330 Z`, "#1d1f1e", 3);
          E.needles = [];
          [[W * 0.24, -352, 44], [W * 0.33, -362, 56], [W * 0.42, -352, 44]].forEach(([gx, gy, gr]) => { el("circle", { cx: gx, cy: gy, r: gr, fill: "#0d0e0d", stroke: "#8e959b", "stroke-width": 4 }, E.in); for (let k = 0; k <= 8; k++) { const a = (-210 + k * 30) * D2R; el("path", { d: `M${f1(gx + Math.cos(a) * gr * 0.78)},${f1(gy + Math.sin(a) * gr * 0.78)} L${f1(gx + Math.cos(a) * gr * 0.92)},${f1(gy + Math.sin(a) * gr * 0.92)}`, stroke: "#e8e6df", "stroke-width": 2.4 }, E.in); } E.needles.push({ e: el("path", { stroke: "#ff6a3a", "stroke-width": 3.4, "stroke-linecap": "round" }, E.in), gx, gy, gr }); });
          for (let k = 0; k < 5; k++) { const sx = W * 0.56 + k * 30; el("rect", { x: sx - 9, y: -262, width: 18, height: 26, rx: 3, fill: "#0d0e0d", stroke: "#8e959b", "stroke-width": 2 }, E.in); el("path", { d: `M${sx},-249 L${sx + 4},-266`, stroke: "#d8d3c4", "stroke-width": 4, "stroke-linecap": "round" }, E.in); }
        }
        // steering wheel
        const wx = W * 0.33, wy = st === "rally" ? -140 : -120, wr = st === "rally" ? 250 : 290;
        E.wheel = el("g", {}, E.in); E.wc = [wx, wy];
        el("circle", { cx: 0, cy: 0, r: wr, fill: "none", stroke: INK, "stroke-width": 58 }, E.wheel);
        el("circle", { cx: 0, cy: 0, r: wr, fill: "none", stroke: st === "rally" ? "#2b2622" : "#1c1d1f", "stroke-width": 48 }, E.wheel);
        el("path", { d: `M${-wr * 0.72},${-wr * 0.66} A${wr},${wr} 0 0 1 ${wr * 0.72},${-wr * 0.66}`, fill: "none", stroke: "#4a4d52", "stroke-width": 6, opacity: 0.8, transform: "translate(0,-14)" }, E.wheel);
        for (const a of st === "rally" ? [180, 0, 90] : [190, -10, 90]) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); el("path", { d: `M${f1(c * 60)},${f1(s * 60)} L${f1(c * (wr - 20))},${f1(s * (wr - 20))}`, stroke: INK, "stroke-width": 46, "stroke-linecap": "round" }, E.wheel); el("path", { d: `M${f1(c * 60)},${f1(s * 60)} L${f1(c * (wr - 20))},${f1(s * (wr - 20))}`, stroke: st === "rally" ? "#8e959b" : "#2b2d31", "stroke-width": 36, "stroke-linecap": "round" }, E.wheel); }
        el("circle", { cx: 0, cy: 0, r: 82, fill: st === "rally" ? "#1d1f1e" : "#222428", stroke: INK, "stroke-width": 4 }, E.wheel);
        if (st !== "rally") el("circle", { cx: 0, cy: 0, r: 46, fill: "#2d3035", stroke: "#3a3e43", "stroke-width": 3 }, E.wheel);
        if (o.hands) { E.hands = [-1, 1].map((sx) => { const sl = PP(E.in, "M0,0", "#f3f2ee", 3.4), g2 = el("g", {}, E.in); PP(g2, "M-38,-18 C-42,14 -26,40 0,40 C26,40 42,14 38,-18 C26,-38 -26,-38 -38,-18 Z", "#ffffff", 3.4); el("path", { d: "M-22,-30 L-22,-4 M-6,-34 L-6,-6 M10,-33 L10,-6", stroke: "#c9c7c0", "stroke-width": 2.6, fill: "none" }, g2); PP(g2, `M${sx * 30},-6 C${sx * 44},-2 ${sx * 46},12 ${sx * 34},18 C${sx * 28},12 ${sx * 26},4 ${sx * 30},-6 Z`, "#ffffff", 2.6); return { sx, sl, g: g2, a0: (sx < 0 ? 200 : -20) * D2R }; }); E.wr = wr; }
        return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const txt = (k) => (typeof k === "string" ? k : Array.isArray(k) ? (k.filter((q) => t >= q[0]).pop() || [0, ""])[1] : "");
        const lit = o.lit !== false && (o.lit === true || o.lit === undefined || on27(o.lit, t)), warn = on27(o.warn, t) && (t * 2.6) % 1 < 0.55;
        const s1 = txt(o.screen), s2 = txt(o.sub);
        E.t1.textContent = lit ? s1 : ""; E.t1g.textContent = lit ? s1 : ""; E.t2.textContent = lit ? s2 : "";
        { const fit = (e, txt2, f0) => e.setAttribute("font-size", f1(Math.min(f0, (E.sc.w * 0.9) / (Math.max(1, txt2.length) * 0.62)))); fit(E.t1, s1, E.fs1); fit(E.t1g, s1, E.fs1); fit(E.t2, s2, E.fs2); } // monospace: the line always fits the screen
        E.scr.setAttribute("opacity", E.st === "rally" && !s1 && !s2 && o.battery == null ? 0 : 1);
        E.bg.setAttribute("fill", !lit ? "#060708" : warn ? "#4a0f0c" : "#0b1824"); E.glowR.setAttribute("opacity", lit ? (warn ? 0.35 : 0.18) : 0); E.glowR.setAttribute("fill", warn ? "#ff4a3a" : "#5fc8ff");
        E.t1.setAttribute("fill", warn ? "#ffe2dc" : "#effcff"); E.t1g.setAttribute("fill", warn ? "#ff6a50" : "#7fe0ff");
        const pct = o.battery == null ? null : clamp(keyAt(o.battery, t, 0), 0, 100);
        E.bat.g.setAttribute("opacity", lit && pct != null ? 1 : 0);
        if (pct != null) { E.bat.fill.setAttribute("width", f1(Math.max(1, (E.bat.w - 8) * pct / 100))); E.bat.fill.setAttribute("fill", pct > 40 ? "#4fe08a" : pct > 15 ? "#f2b83a" : "#ff5a3a"); E.bat.txt.textContent = Math.round(pct) + "%"; if (E.inst) E.inst.textContent = lit ? Math.round(pct) + "%" : ""; }
        if (E.needles) E.needles.forEach((N, i) => { const v = o.needles ? keyAt(o.needles[i] || 0, t, 0) : [0.2, 0.35, 0.5][i] + 0.02 * Math.sin(t * 9 + i), a = (-210 + 240 * clamp(v, 0, 1)) * D2R; N.e.setAttribute("d", `M${f1(N.gx)},${f1(N.gy)} L${f1(N.gx + Math.cos(a) * N.gr * 0.8)},${f1(N.gy + Math.sin(a) * N.gr * 0.8)}`); });
        const sh = (o.shake || []).find((q) => t >= q[0] && t < q[1]), amp = sh ? sh[2] ?? 6 : 0;
        E.in.setAttribute("transform", amp ? `translate(${f1(Math.sin(t * 71) * amp)},${f1(Math.cos(t * 53) * amp * 0.7)})` : "");
        const wd = keyAt(o.wheel, t, 0); E.wheel.setAttribute("transform", `translate(${E.wc[0]},${E.wc[1]}) rotate(${f1(wd)})`);
        if (E.hands) E.hands.forEach((Hh) => { const a = Hh.a0 + wd * D2R, hx = E.wc[0] + Math.cos(a) * E.wr, hy = E.wc[1] + Math.sin(a) * E.wr, bx = E.wc[0] + Hh.sx * 430, by = 60, nx = -(hy - by), ny = hx - bx, nl = Math.hypot(nx, ny) || 1, w0 = 34, w1 = 62;
          Hh.g.setAttribute("transform", `translate(${f1(hx)},${f1(hy)}) rotate(${f1(wd * 0.6)})`);
          Hh.sl.setAttribute("d", `M${f1(hx + (nx / nl) * w0)},${f1(hy + 24 + (ny / nl) * w0)} L${f1(bx + (nx / nl) * w1)},${f1(by + (ny / nl) * w1)} L${f1(bx - (nx / nl) * w1)},${f1(by - (ny / nl) * w1)} L${f1(hx - (nx / nl) * w0)},${f1(hy + 24 - (ny / nl) * w0)} Z`); });
      } };

    // ── H2-E027 v03 rally cars ── (rally driver × zombie, 2026-11-06). Guide: guide/cars.md "H2-E027 v03 rally cars". Additive:
    // three new VEH kinds drawn by this block's makeCar / drawCar (every key of the four cars works on them) + keys only they read.
    //   rally_red   — the red car: a LOW modern rally hatch (roof scoop, rear wing, box arches, mud flaps, gold calipers)
    //   rally_white — the white car: the old boxy rally hatch in white, FOUR round spotlights on the bonnet (`spots` blazes them)
    //   pickup_old  — the keeper's old sage-green pickup: cab + open bed + dented tailgate; seats driver, passenger, bed, bed2
    // New keys (these kinds): flat (tyres burst → on the rims), star (a bullet star in the glass), bonnet (raised), steam, limp
    // (gearbox gone: the car lurches), dead (lamps flicker out). `run` exhaust puffs come back (the cars block clears them).
    {
      const flare = (x) => `M${x + 26},-9 L${x + 26},-22 C${x + 26},-38 ${x + 15},-43 ${x},-43 C${x - 15},-43 ${x - 26},-38 ${x - 26},-22 L${x - 26},-9 L${x - 21},-9 L${x - 21},-18 A21,21 0 0 1 ${x + 21},-18 L${x + 21},-9 Z`;
      CS.rally_red = {
        L: 220, W: 100, nose: 110, tail: -108, color: "#c42a22", wheels: [[68, 18], [-68, 18]], arch: 21, rim: "star", rimCol: "#e9e9e6", spokeCol: "#f6f6f4", caliper: "#d9a21e", susp: 1.5, rideY: 0,
        body: `M104,-9 ${A(68, 21, -18, -9)} ${A(-68, 21, -18, -9)} L-102,-9 C-106,-9 -108,-12 -108,-17 L-108,-42 C-108,-47 -106,-50 -102,-52 L-82,-66 C-79,-68 -76,-69 -72,-69 L4,-69.5 C9,-69.5 12,-68.5 15,-66 L42,-47 L96,-40.5 C103,-39.5 108,-37 108,-31 L108,-16 C108,-12 106.5,-9 104,-9 Z`,
        glass: ["M39,-48 L15.5,-65.2 L-20,-65.2 L-20,-48.5 Z", "M-26,-65.2 L-73,-65.2 C-76,-65.2 -78,-64 -80,-62.5 L-92,-53 L-26,-49 Z"],
        lower: "M-140,-30 L140,-29 L140,10 L-140,10 Z",
        parts: [[flare(68), "shade"], [flare(-68), "shade"], ["M42,-14 L-42,-14 L-42,-9 L42,-9 Z", "#26292c"],
          ["M108,-22 L108,-16 C108,-12 106.5,-9 104,-9 L94,-9 L94,-22 Z", "#26292c"], ["M111,-9 L94,-9 L94,-6.5 L112,-6.5 Z", "#1d1f21"],
          ["M-108,-24 L-108,-17 C-108,-12 -106,-9 -102,-9 L-94,-9 L-94,-24 Z", "#26292c"],
          ["M-14,-69.5 L-11,-76.5 L7,-76.5 C9.5,-76.5 11,-75 11,-72.5 L11,-69.2 Z", null], ["M6,-75.4 L10,-74.6 L10,-70.4 L6,-70.4 Z", "dark"],
          ["M-99,-55 L-96,-55 L-96,-71 L-99,-71 Z", "dark"], ["M-117,-75 L-86,-76.5 L-85,-71.5 L-116,-70 Z", "dark"], ["M62,-44.6 L80,-43 L80,-40.8 L62,-42.4 Z", "dark"]],
        lines: [["M42,-46 L44,-15", "shade", 1.4], ["M-23,-48.5 L-23,-15", "shade", 1.4], ["M-104,-47 L41,-48", "lite", 1.4], ["M-90,-27 L92,-26", "shade", 1.2]],
        mirror: "M40,-48.5 L44,-54 L53,-54.5 C56,-54.5 56,-50 53,-49.5 Z",
        head: ["M95,-39.4 L106,-37.2 L107.4,-31.6 L96.4,-33.6 Z"], beamAt: [106, -34.5], tails: ["M-108,-47 L-104.5,-50 L-104.5,-40 L-108,-39.5 Z"], haz: [[99, -28], [-106, -31]],
        flaps: [[44, -15], [-92, -15]], exhaust: [-110, -13], smokeAt: [62, -12], belly: [-6, -10], steamAt: [84, -40],
        seats: { driver: [-4, -9.5], passenger: [-6, -9.5] }, seatLat: { driver: 0.22, passenger: -0.22 },
        crumple: { cut: 92, d: "M92,-41 L98,-44 L102,-38 L108,-39 L105,-31 L109,-24 L104,-17 L108,-10 L102,-9 L92,-9 Z", lines: "M94,-37 L102,-33 L96,-27 L103,-22", panel: "M56,-46 L88,-55 L94,-47 L64,-43 Z", crack: "M34,-54 L24,-59 L18,-64 M24,-59 L14,-57 L4,-61" },
        bonnet: { hinge: [42, -47], tip: [104, -39.5], bay: "M44,-46 L102,-39.5 L103,-33 L46,-40 Z" },
        fv: { W: 100, h: 37, b: 47, r: 69, wb: 40, wt: 31, xw: 40, xwt: 15, lamp: "slim", intake: true },
        rv: { W: 100, h: 44, b: 50, r: 68, wb: 38, wt: 31, xw: -100, xwt: -80, tail: "pair" }, rwing: true };
      CS.rally_white = { ...CS.rally, color: "#efede6", spots: [[58, -51], [71, -50], [84, -49], [97, -47.8]], fv: { ...CS.rally.fv, spots: false }, fv4: true, steamAt: [80, -46],
        bonnet: { hinge: [48, -52], tip: [99, -47], bay: "M50,-51 L98,-46 L100,-40 L52,-44 Z" } };
      CS.pickup_old = {
        L: 292, W: 112, nose: 146, tail: -147, color: "#8fa58a", wheels: [[92, 21], [-90, 21]], arch: 25, rim: "star", rimCol: "#d4d7d2", spokeCol: "#eef0ec", caliper: "#3b3f44", susp: 1.6, rideY: 0,
        body: `M140,-14 ${A(92, 25, -21, -14)} ${A(-90, 25, -21, -14)} L-140,-14 C-144,-14 -145.5,-17 -145.5,-21 L-145.5,-58 C-145.5,-60.5 -144,-61.5 -142,-61.5 L-40,-61.5 L-40,-64 L-36,-92 C-35.5,-95 -33,-96.5 -30,-96.5 L18,-96.5 C22,-96.5 24,-95 26,-92 L44,-64 L134,-61 C140,-61 143.5,-58 143.5,-54 L143.5,-22 C143.5,-17 142,-14 140,-14 Z`,
        glass: ["M38,-66.5 L22.5,-92 L-12,-92 L-12,-66.5 Z", "M-17,-66.5 L-17,-92 L-30,-92 C-31.5,-92 -32.3,-91 -32.6,-89.5 L-35.6,-66.5 Z"],
        lower: "M-170,-40 L170,-40 L170,10 L-170,10 Z",
        parts: [["M147,-31 L147,-17 C147,-14.5 145.5,-13 143,-13 L132,-13 L132,-31 Z", "#a9aeb2"], ["M-148,-30 L-148,-16 L-134,-16 L-134,-30 Z", "#a9aeb2"],
          ["M-40,-61.5 L-36.5,-61.5 L-36.5,-16 L-40,-16 Z", "dark"], ["M-145.5,-61.5 L-40,-61.5 L-40,-58 L-145.5,-58 Z", "shade"],
          ["M-6,-60 L4,-60 L4,-57.8 L-6,-57.8 Z", "#a9aeb2"], ["M141,-58 L143.5,-58 L143.5,-34 L141,-34 Z", "#a9aeb2"], ["M-62,-49 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 Z", "shade"]],
        lines: [["M44,-62 L46,-16", "shade", 1.4], ["M-15,-64 L-15,-16", "shade", 1.4], ["M-140,-60 L-140,-18", "shade", 1.4], ["M48,-62 L134,-59.5", "lite", 1.6],
          ["M-145.5,-54 C-142.4,-51 -142.4,-46 -145.5,-43", "shade", 1.2], ["M24,-66 L30,-76", "#6e7f6a", 1.2]],
        mirror: "M40,-68 L45,-73 L45,-82 L55,-82 L55,-71 L47,-71 Z",
        head: ["M139,-57 L143.5,-57 L143.5,-46 L139,-46 Z"], beamAt: [143, -51], tails: ["M-145.5,-57 L-142.5,-57 L-142.5,-44 L-145.5,-44 Z"], haz: [[140, -40], [-144, -40]],
        exhaust: [-148, -12], smokeAt: [100, -14], belly: [0, -14], steamAt: [120, -60],
        seats: { driver: [4, -27], passenger: [2, -27], bed: [-84, -44], bed2: [-118, -44] }, seatLat: { driver: 0.22, passenger: -0.22, bed: 0.2, bed2: -0.2 },
        crumple: { cut: 120, d: "M120,-60 L128,-64 L134,-57 L144,-58 L140,-48 L145,-38 L139,-29 L144,-20 L138,-14 L120,-14 Z", lines: "M124,-54 L134,-49 L127,-42 L136,-36", panel: "M80,-62 L116,-72 L124,-63 L90,-58 Z", crack: "M30,-74 L20,-80 L14,-86 M20,-80 L8,-78 L0,-82" },
        bonnet: { hinge: [44, -63], tip: [140, -60.5], bay: "M46,-62 L140,-59.5 L141,-52 L48,-56 Z" },
        fv: { W: 112, h: 58, b: 66, r: 96, wb: 46, wt: 40, xw: 42, xwt: 24, lamp: "rect", intake: true },
        rv: { W: 112, h: 61, b: 66, r: 96, wb: 40, wt: 38, xw: -36, xwt: -33, tail: "pair" }, dent: true };

      // ---- motion extras (pure functions of t)
      const flatOf = (o) => (o.flat == null || o.flat === false ? null : typeof o.flat === "object" ? { at: o.flat.at ?? 0, w: o.flat.wheels || "front" } : { at: o.flat === true ? -1e9 : o.flat, w: "front" });
      const flatIdx = (F) => (F.w === "both" ? [0, 1] : F.w === "rear" ? [1] : [0]);
      const FLAT_K = 0.26; // the tyre's share of the wheel radius: the rim drops by r × 0.26 onto the road
      function flatGeo(o, t, C) { // → { a (deg about the other axle, + nose down), dy (units down), rx (pivot x) } or null
        const F = flatOf(o); if (!F || t < F.at) return null;
        const [[xf, rf], [xr, rr]] = C.wheels, df = rf * FLAT_K, dr = rr * FLAT_K, wb = xf - xr, u = clamp((t - F.at) / 0.12, 0, 1);
        if (F.w === "both") return { a: 0, dy: ((df + dr) / 2) * u, rx: 0, ry: 0 };
        if (F.w === "rear") return { a: -(Math.atan(dr / wb) / D2R) * u, dy: 0, rx: xf, ry: -rf };
        return { a: (Math.atan(df / wb) / D2R) * u, dy: 0, rx: xr, ry: -rr };
      }
      function limpAt(o, t) { // gearbox gone: lurch after lurch (pitch deg, − nose up; judder units)
        if (!o.limp) return [0, 0];
        for (const r of o.limp) { const a = r[0], b = r[1] ?? 1e9; if (t < a || t >= b) continue;
          const per = r[2] || 0.62, u = t - a, n = Math.floor(u / per), k = u - n * per, amp = 0.75 + 0.5 * ((hash("lmp" + n + (o.id || "")) % 100) / 100), e = Math.min(1, u / 0.3, (b - t) / 0.3);
          const p = Math.exp(-k * 7) * Math.sin(Math.min(k, 0.5) * 2 * Math.PI * 1.6);
          return [-2.4 * amp * p * e, 1.6 * amp * Math.abs(p) * e + 0.5 * Math.sin(t * 47) * e]; }
        return [0, 0];
      }
      const deadK = (o, t) => { if (o.dead == null) return 1; const u = t - o.dead; if (u < 0) return 1; if (u >= 0.55) return 0; return Math.sin(u * 63) > -0.2 + u * 1.6 ? 1 - u * 0.9 : 0; };
      const fx27 = (o, t) => { const C = specOf(o), F = flatGeo(o, t, C), L = limpAt(o, t); return { C, F, L }; };

      // ---- make: the extras each car needs (only what its options ask for — nothing is added otherwise but the exhaust restore)
      function make27(V, o) {
        const c = V.c, C = c.C, col = c.col;
        V.puffs.forEach((p) => V.inner.insertBefore(p, c.side)); // the generic exhaust puffs (makeCar removed them for every kind but rally)
        if (C.fv4) { // four round spotlights on the bonnet, head-on (over the windscreen layer)
          c.f4g = el("g", {}, c.frontG); const h = C.fv.h;
          c.f4 = [-33, -11, 11, 33].map((x) => { el("rect", { x: x - 7.5, y: -h - 14, width: 15, height: 13, rx: 3.5, fill: "#26292c", stroke: INK, "stroke-width": 1.6 }, c.f4g); const halo = el("circle", { cx: x, cy: -h - 7.5, r: 30, fill: c.gr.w, opacity: 0 }, c.f4g); const lens = el("circle", { cx: x, cy: -h - 7.5, r: 5.4, fill: "#f2eedb", stroke: INK, "stroke-width": 1.2 }, c.f4g); return { lens, halo }; });
          c.frontG.appendChild(c.frontGlare);
        }
        if (C.rwing) { // the rear wing, tail-on: a dark plane over the hatch on two posts
          c.rwg = el("g", {}, c.rearG); const r = C.rv.r;
          for (const sx of [-1, 1]) PP(c.rwg, `M${sx * 18 - 2},${-r + 14} L${sx * 18 + 2},${-r + 14} L${sx * 18 + 2},${-r - 4} L${sx * 18 - 2},${-r - 4} Z`, "#1c1f23", 1.4);
          PP(c.rwg, `M-49,${-r - 9} L49,${-r - 9} L49,${-r - 3} L-49,${-r - 3} Z`, "#1c1f23", 1.8);
        }
        if (C.dent) { // the dented tailgate, tail-on: a pushed-in hollow with crease lines, + the tailgate handle
          const N = c.rear.nose, h = C.rv.h;
          const Y = (k) => f1(-h * k);
          el("path", { d: `M-31,${Y(0.6)} L-22,${Y(0.7)} L-10,${Y(0.66)} L-2,${Y(0.72)} L9,${Y(0.62)} L6,${Y(0.52)} L12,${Y(0.44)} L-1,${Y(0.4)} L-12,${Y(0.45)} L-24,${Y(0.41)} L-27,${Y(0.5)} Z`, fill: shadeHex(col, 0.84), stroke: "none" }, N);
          el("path", { d: `M-28,${Y(0.58)} L-15,${Y(0.53)} L-4,${Y(0.6)} L6,${Y(0.55)} M-15,${Y(0.53)} L-11,${Y(0.45)} M-4,${Y(0.6)} L-2,${Y(0.69)}`, fill: "none", stroke: shadeHex(col, 0.55), "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, N);
          el("path", { d: `M-26,${Y(0.62)} L-14,${Y(0.57)} L-5,${Y(0.64)}`, fill: "none", stroke: liteHex(col, 0.45), "stroke-width": 1, "stroke-linecap": "round" }, N);
          PP(N, `M-9,${-h + 6} L9,${-h + 6} L9,${-h + 10} L-9,${-h + 10} Z`, "#3a3e42", 1.2);
        }
        if (o.bonnet && C.bonnet) {
          const B = C.bonnet;
          c.bay = PP(c.bodyG, B.bay, "#1c1f23", 1.4, { opacity: 0 });
          c.bayIn = el("path", { d: B.bay, fill: "none", stroke: "#5a6066", "stroke-width": 1.2, "stroke-dasharray": "4 3", opacity: 0 }, c.bodyG);
          c.lidI = el("path", { fill: "none", stroke: INK, "stroke-width": 7.4, "stroke-linecap": "round", opacity: 0 }, c.bodyG);
          c.lidC = el("path", { fill: "none", stroke: col, "stroke-width": 4.6, "stroke-linecap": "round", opacity: 0 }, c.bodyG);
          if (c.spots) c.spotGs = c.spots.map((S) => S.lens.parentNode);
        }
        if (o.star != null) { // bullet stars in the glass
          const list = (Array.isArray(o.star) ? o.star : [o.star]).map((q) => (typeof q === "object" ? q : { at: q }));
          c.stars = list.map((q, k) => {
            const d = C.glass[q.win || 0], nums = d.match(/-?\d+(\.\d+)?/g).map(Number), xs = nums.filter((v, i) => !(i % 2)), ys = nums.filter((v, i) => i % 2);
            const x = q.x ?? (Math.min(...xs) * 0.35 + Math.max(...xs) * 0.65), y = q.y ?? (Math.min(...ys) * 0.6 + Math.max(...ys) * 0.4), r0 = rng(hash("star" + k + (o.id || "")));
            const g = el("g", { opacity: 0 }, c.glassG); let rays = "";
            for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI + r0() * 0.5, L = 4 + r0() * 6, m = 0.45 + r0() * 0.2; rays += `M${f1(x)},${f1(y)} L${f1(x + Math.cos(a) * L * m)},${f1(y + Math.sin(a) * L * m + 0.4)} L${f1(x + Math.cos(a) * L)},${f1(y + Math.sin(a) * L)} `; }
            el("path", { d: rays, fill: "none", stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.95 }, g);
            el("circle", { cx: x, cy: y, r: 3.2, fill: "none", stroke: "#e8f2f6", "stroke-width": 0.7, opacity: 0.8 }, g);
            el("circle", { cx: x, cy: y, r: 1.3, fill: "#1a1c1f", stroke: "#ffffff", "stroke-width": 0.6 }, g);
            const fl = el("circle", { cx: x, cy: y, r: 9, fill: c.gr.w, opacity: 0 }, c.glassG);
            return { g, fl, at: q.at ?? 0 };
          });
        }
        if (flatOf(o)) { // the burst tyres: rags of rubber round the rim (turn with it), the pop
          const F = flatOf(o);
          c.flat = flatIdx(F).map((i) => { const W = c.wheels[i], r = W.r, rg = el("g", { opacity: 0 }, W.sp); let d = ""; for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.3, a2 = a + 0.32; d += `M${f1(Math.cos(a) * r * 0.7)},${f1(Math.sin(a) * r * 0.7)} L${f1(Math.cos(a2) * r * 0.98)},${f1(Math.sin(a2) * r * 0.98)} `; }
            el("path", { d, fill: "none", stroke: INK, "stroke-width": 4.6, "stroke-linecap": "round" }, rg); el("path", { d, fill: "none", stroke: "#2b2b2b", "stroke-width": 2.6, "stroke-linecap": "round" }, rg);
            const pop = el("g", { opacity: 0 }, c.side); el("circle", { cx: W.cx, cy: -r * 0.5, r: r * 1.1, fill: "#d9d6cf", opacity: 0.55 }, pop);
            const bits = Array.from({ length: 9 }, (_, k) => el("path", { d: "M-2.4,-1 L2.6,-1.6 L2,1.4 L-2,1.2 Z", fill: "#1b1b1b", stroke: INK, "stroke-width": 0.5 }, pop));
            return { i, W, r, rg, pop, puff: pop.firstChild, bits, tyre: W.w.children ? W.w.children[0] : W.w.firstChild, ring: W.w.children ? W.w.children[1] : null };
          });
        }
        if (o.steam) c.steam = makePart(c.fxF, 30, "#eef2f4");
        if (o.limp) c.limpP = makePart(c.fxB, 10, "#4e5154");
      }

      // ---- draw: after drawCar
      function draw27(V, o, t, k) {
        const c = V.c, C = c.C, s = k.s, f = k.f, on = k.on, D = deadK(o, t);
        const { F, L } = fx27(o, t), comp = compAt(o, t, C);
        // body: limp judder + the drop onto a flat tyre (rotation about the sound axle)
        if (F || L[1]) V.body.setAttribute("transform", `translate(0,${f2(k.vib + comp + L[1] + (F ? F.dy : 0))})` + (F && F.a ? ` rotate(${f2(F.a)},${F.rx},${F.ry})` : ""));
        if (c.flat) { const Fo = flatOf(o), live = t >= Fo.at, tau = t - Fo.at, droop = droopAt(o, t, C);
          c.flat.forEach((Q) => {
            if (live) { Q.W.w.setAttribute("transform", `translate(${Q.W.cx},${f2(-Q.r * (1 - FLAT_K) + droop)})`); }
            if (Q.tyre) Q.tyre.setAttribute("r", f2(live ? Q.r * 0.75 : Q.r)); if (Q.ring) Q.ring.setAttribute("opacity", live ? 0 : 1);
            Q.rg.setAttribute("opacity", live ? 1 : 0);
            const pk = tau >= 0 && tau < 0.6; Q.pop.setAttribute("opacity", pk ? 1 : 0);
            if (pk) { Q.puff.setAttribute("opacity", f2(0.45 * (1 - tau / 0.6))); Q.puff.setAttribute("r", f1(Q.r * (0.5 + tau * 2))); Q.bits.forEach((b, j) => { const a = -0.3 - (j / 9) * 2.6, v = 140 + (j % 3) * 60, x = Q.W.cx + Math.cos(a) * v * tau, y = -Q.r * 0.4 + Math.sin(a) * v * tau + 0.5 * 600 * tau * tau; b.setAttribute("transform", `translate(${f1(x)},${f1(Math.min(0, y))}) rotate(${f1(j * 70 + tau * 900)})`); b.setAttribute("opacity", f2(1 - tau / 0.6)); }); }
          }); }
        // four front spots (rally_white head-on), the wing tail-on
        if (c.f4) { c.f4g.setAttribute("transform", c.front.nose.getAttribute("transform") || ""); const sp = on27(o.spots, t) && D > 0.5; c.f4.forEach((S) => { S.lens.setAttribute("fill", sp ? "#ffffff" : "#f2eedb"); S.halo.setAttribute("opacity", sp ? 1 : 0); }); }
        if (c.rwg) c.rwg.setAttribute("transform", c.rear.nose.getAttribute("transform") || "");
        // the engine dies: every lamp flickers out
        if (D < 1) {
          const off = D <= 0.5; if (off) { c.head.forEach((p) => p.setAttribute("fill", "#dfe8ee")); c.headGlow.setAttribute("opacity", 0); c.beam.setAttribute("opacity", 0); c.frontGlare.setAttribute("opacity", 0); c.front.lamps.forEach((p) => p.setAttribute("fill", "#dfe8ee")); c.tailGlow.setAttribute("opacity", 0); c.tail.forEach((p) => p.setAttribute("fill", "#8a1f1a")); c.rear.lamps.forEach((p) => p.setAttribute("fill", "#8a1f1a")); if (c.spots) { c.spots.forEach((S) => { S.lens.setAttribute("fill", "#f2eedb"); S.halo.setAttribute("opacity", 0); }); c.spotBeam.setAttribute("opacity", 0); } }
          else { c.headGlow.setAttribute("opacity", f2(Math.min(1, +c.headGlow.getAttribute("opacity") * D))); c.beam.setAttribute("opacity", f2(Math.min(1, +c.beam.getAttribute("opacity") * D))); if (c.spotBeam) c.spotBeam.setAttribute("opacity", f2(+c.spotBeam.getAttribute("opacity") * D)); }
        }
        // raised bonnet (the spot lamps on it rise with it)
        if (c.lidI) { const B = C.bonnet, v = clamp(keyAt(o.bonnet, t, 0), 0, 1), a = -58 * v * D2R, [hx, hy] = B.hinge, dx = B.tip[0] - hx, dy = B.tip[1] - hy, tx = hx + dx * Math.cos(a) - dy * Math.sin(a), ty = hy + dx * Math.sin(a) + dy * Math.cos(a), shown = v > 0.02;
          const d = `M${f1(hx)},${f1(hy)} L${f1(tx)},${f1(ty)}`; [c.lidI, c.lidC].forEach((e) => { e.setAttribute("d", d); e.setAttribute("opacity", shown ? 1 : 0); });
          c.bay.setAttribute("opacity", shown ? 1 : 0); c.bayIn.setAttribute("opacity", shown ? 0.8 : 0);
          if (c.spotGs) c.spotGs.forEach((g) => g.setAttribute("transform", shown ? `rotate(${f1(-58 * v)},${hx},${hy})` : ""));
        }
        // bullet stars
        if (c.stars) c.stars.forEach((S) => { const u = t - S.at; S.g.setAttribute("opacity", u >= 0 ? 1 : 0); S.fl.setAttribute("opacity", u >= 0 && u < 0.12 ? f2(1 - u / 0.12) : 0); });
        // world FX: steam pouring from under the bonnet (more with it open), dark gearbox puffs on each lurch
        const wpt = (tb, wx, wy) => { const [x, y] = tractorAt(o, tb), ss = o.s || sc(o, y), cyb = Math.cos(yawAt(o, tb) * D2R); return [x + f * wx * ss * cyb, y + wy * ss, ss]; };
        if (c.steam) { const at0 = C.steamAt || [C.nose * 0.75, -C.fv.h], open = c.lidI ? clamp(keyAt(o.bonnet, t, 0), 0, 1) : 0;
          runPart(c.steam, t, 0.06, 1.8, (tb, i) => (on27(o.steam, tb) ? wpt(tb, at0[0] + ((i * 37) % 11) - 5, at0[1] + (open > 0.3 ? -4 : 6)) : null), (e, q, u, age, r) => {
            const ss = q[2]; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 30 * ss + age * (o.wind ?? -22) * ss)); e.setAttribute("cy", f1(q[1] - age * (34 + 26 * open) * ss - (r * 8) * ss));
            e.setAttribute("r", f1((4 + age * 11 + r * 3) * ss)); e.setAttribute("opacity", f2(0.34 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (0.55 + 0.45 * r))); }); }
        if (c.limpP) runPart(c.limpP, t, 0.16, 1.1, (tb) => (Math.abs(limpAt(o, tb)[0]) > 1.2 ? wpt(tb, (C.belly || [0, -10])[0], -6) : null), (e, q, u, age, r) => { const ss = q[2]; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 18 * ss - age * 30 * ss * f)); e.setAttribute("cy", f1(q[1] - age * 16 * ss)); e.setAttribute("r", f1((4 + age * 12) * ss)); e.setAttribute("opacity", f2(0.5 * (1 - u))); });
        [c.steam, c.limpP].forEach((P2) => P2 && !on && P2.forEach((e) => e.setAttribute("opacity", 0)));
      }

      // ---- the VEH entries (same shape as the four cars')
      for (const kind of ["rally_red", "rally_white", "pickup_old"]) {
        const C = CS[kind], pk = kind === "pickup_old";
        const M = (VEH[kind] = { L: C.L, color: C.color, wheels: [], seats: { ...C.seats }, body: "M0,0", glass: "", light: C.beamAt, exhaust: C.exhaust || [C.tail, -12], pivot: [0, -20], sinkDepth: 22, vib: pk ? 1 : 0.8, e27: true,
          points: { nose: [C.nose, -20], tail: [C.tail, -20], roof: [0, -(C.fv.r)], window: [C.seats.driver[0], -(C.fv.b + 6)], wheel: [C.wheels[0][0], -C.wheels[0][1]], bed: pk ? [-90, -62] : undefined, tailgate: pk ? [C.tail, -40] : undefined } });
        M.seatPose = pk ? { driver: "drive", passenger: "sit_chair", bed: "sit_floor", bed2: "sit_floor" } : { driver: SIT27.drive, passenger: SIT27.ride, back: SIT27.ride, back2: SIT27.ride };
        M.rock = (o, t) => { const Cx = specOf(o); return (pitchAt(o, t, Cx) + limpAt(o, t)[0]) * Math.cos(yawAt(o, t) * D2R); };
        M.seatDy = (o, t) => { const Cx = specOf(o), F = flatGeo(o, t, Cx); let d = compAt(o, t, Cx) + limpAt(o, t)[1]; if (F) d += F.dy + (F.a ? Math.tan(F.a * D2R) * ((Cx.seats.driver[0]) - F.rx) : 0); return d; };
        M.seatFor = VEH.rally.seatFor; M.riderView = VEH.rally.riderView;
        M.makeTop = (V, o) => { makeCar(V, o); if (o.smoke) V.c.wsmoke = makePart(V.c.fxB, 24, "#6a6d70"); make27(V, o); };
        M.draw = (V, o, t, k) => { drawCar(V, o, t, k); draw27(V, o, t, k); };
      }
    }
    // ── H2-E027 v03 rally cars END ──
    C27 = { lift, yawAt, CS, specOf };
    // ── H2-E027 v03 opening: flight (2026-11-07) ── guide/cars.md "H2-E027 v03 opening". Additive: read only by a car with
    // `flypath`, `thrust_dir`, `thrust_power`, `retro` or `boost` (wrappers round VEH[kind].makeTop / draw / rock of the car kinds
    // + one hook line in tractorAt → C27.flyXY). Every other car draws exactly as before.
    //   flypath: { keys: [[tf, x, y, tilt?, s?], …] (FLIGHT time tf, stage px = tyre line, deg − = nose up, s = scale), off? (tf at
    //   the shot's t = 0; outside its keys the car holds the first / last key), v0? / v1?: [vx, vy] (px/s forced slopes at the first / last key), up? / land? (tf: wheels leave / touch),
    //   bob?: { amp (7 px), rate (0.75 Hz), from, to (tf), tilt (1.2 deg) }, surface?: y | [[x, y, "water"|"ground"], …] (the line
    //   under the car; default plates_meta[plate].surface), thrust? ([[tf0, tf1]] → o.thrust), thrust_dir?: "auto" | [[tf, deg]],
    //   thrust_power?: [[tf, 0..1.5]], retro?: tf | { at, dur, power } | [[tf0, tf1, power?]] (the range form inside flypath: validate reads every `at` as shot time), boost?: same, landing?: { comp, kick, bounce,
    //   dust, sparks } | false }. Top-level thrust_dir / thrust_power / retro / boost / surface = the same in SHOT time.
    {
      const FK = ["roadster", "rally", "saloon", "rocket", "showcar", "rally_red", "rally_white", "pickup_old"].filter((k) => VEH[k] && VEH[k].e27);
      const G_U = 545; // gravity in rig units / s² (9.81 m/s², 100 units = 1.8 m)
      const mono = (T, Y, v0, v1) => { // monotone cubic Hermite (Fritsch–Carlson): C1, no overshoot, flat keys stay flat
        const n = T.length, d = [], m = new Array(n).fill(0);
        for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / Math.max(1e-6, T[i + 1] - T[i]));
        m[0] = d[0]; m[n - 1] = d[n - 2];
        for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
        for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const k = 3 / Math.sqrt(h); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; } }
        if (v0 != null) m[0] = v0; if (v1 != null) m[n - 1] = v1;
        return (t) => {
          if (t <= T[0]) return Y[0]; if (t >= T[n - 1]) return Y[n - 1];
          let i = 0; while (i < n - 2 && t >= T[i + 1]) i++;
          const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
          return (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * Y[i + 1] + (u3 - u2) * h * m[i + 1];
        };
      };
      const shiftK = (k, dt) => (k === true || k == null ? k : typeof k === "number" ? k + dt : Array.isArray(k) ? k.map((r) => (Array.isArray(r) ? [r[0] + dt, r[1] == null ? r[1] : r[1] + dt] : typeof r === "number" ? r + dt : r)) : k);
      const FLY = (o) => {
        if (o._fly !== undefined) return o._fly;
        const F = o.flypath; if (!F || !Array.isArray(F.keys) || F.keys.length < 2) return (o._fly = null);
        const K = F.keys.slice().sort((a, b) => a[0] - b[0]), T = K.map((k) => k[0]), off = F.off || 0;
        const ch = (i, a, b) => (K.every((k) => typeof k[i] === "number") ? mono(T, K.map((k) => k[i]), a, b) : null);
        const R = { F, T, off, X: ch(1, F.v0 && F.v0[0], F.v1 && F.v1[0]), Y: ch(2, F.v0 && F.v0[1], F.v1 && F.v1[1]), A: ch(3), Sc: ch(4), t0: T[0], t1: T[T.length - 1] };
        o._fly = R;
        // in the air (wheels droop, no pitch from the speed) + the landing (springs, bounce, nose kick, dust, sparks): a hidden jump of h 0
        if (F.up != null && F.landing !== false) { const L = F.landing || {}, land = F.land ?? F.up + 1e4; o.jump = (o.jump || []).concat([{ at: F.up - off, dur: Math.max(0.05, land - F.up), h: 0, pitch: [0, 0], comp: L.comp ?? 9, kick: L.kick ?? 3, bounce: L.bounce ?? 6, dust: L.dust, sparks: L.sparks, _fly: true }]); }
        if (F.thrust != null && o.thrust == null) o.thrust = shiftK(F.thrust, -off);
        if (R.Sc && o.s == null) Object.defineProperty(o, "s", { get() { return o._flyS ?? R.Sc(R.t0); }, configurable: true, enumerable: false });
        return R;
      };
      const bobOf = (R, tf) => { const B = R.F.bob; if (!B) return [0, 0]; const a = B.from ?? R.t0, b = B.to ?? R.t1; if (tf <= a || tf >= b) return [0, 0]; const e = Math.min(1, (tf - a) / 0.6, (b - tf) / 0.6), ph = 2 * Math.PI * (B.rate ?? 0.75) * (tf - a); return [(B.amp ?? 7) * e * Math.sin(ph), (B.tilt ?? 1.2) * e * Math.cos(ph)]; };
      const flyXY = (o, t) => {
        const R = FLY(o); if (!R) return null;
        const tf = clamp(t + R.off, R.t0, R.t1); if (R.Sc) o._flyS = R.Sc(tf); // outside its keys the car holds the first / last key
        if (!R.X || !R.Y) return null;
        return [R.X(tf), R.Y(tf) + bobOf(R, tf)[0]];
      };
      const flyTilt = (o, t) => { const R = FLY(o); if (!R) return 0; const tf = clamp(t + R.off, R.t0, R.t1); return (R.A ? R.A(tf) : 0) + bobOf(R, tf)[1]; };
      C27.flyXY = flyXY;
      const sNow = (o, y) => (typeof o.s === "number" ? o.s : o._stage ? scaleAt(o._stage.plate, y) : 1);
      // retro / boost envelope: t | [t…] | { at, dur, power } | [[t0, t1]] → 0..power (attack 0.05 s, release 0.25 s)
      const envK = (sp, t, d0) => {
        if (sp == null || sp === false) return 0;
        if (Array.isArray(sp)) { let k = 0; for (const r of sp) k = Math.max(k, envK(Array.isArray(r) ? { at: r[0], dur: (r[1] ?? r[0] + d0) - r[0], power: r[2] } : r, t, d0)); return k; }
        const Q = typeof sp === "number" ? { at: sp } : sp, a = Q.at ?? 0, b = a + (Q.dur ?? d0);
        if (t < a || t > b + 0.25) return 0; return (Q.power ?? 1) * Math.min(1, (t - a) / 0.05) * (t <= b ? 1 : 1 - (t - b) / 0.25);
      };
      const isNew = (o) => !!(o.flypath || o.thrust_dir != null || o.thrust_power != null || o.retro != null || o.boost != null);
      // world thrust needed to fly the path (a − g), units/s²; null off the path
      const needF = (o, t) => {
        const R = FLY(o); if (!R || !R.X || !R.Y) return null;
        let ax = 0, ay = 0, n = 0; const h = 0.07;
        for (const dt of [-0.1, 0, 0.1]) { const tf = clamp(t + R.off + dt, R.t0 + h, R.t1 - h); if (R.t1 - R.t0 < 3 * h) break; ax += (R.X(tf + h) - 2 * R.X(tf) + R.X(tf - h)) / (h * h); ay += (R.Y(tf + h) - 2 * R.Y(tf) + R.Y(tf - h)) / (h * h); n++; }
        if (!n) return null; const s = sNow(o, R.Y(clamp(t + R.off, R.t0, R.t1))); return [ax / n / s, ay / n / s - G_U];
      };
      // the jets' state at t: on, dir (deg in the car frame: 0 = straight down, − = raked back, + = forward), pow, retro, boost, tl
      const thrOf = (o, t, C) => {
        const R = FLY(o), F = R ? R.F : {}, tf = t + (R ? R.off : 0), tl = vehTilt(VEH[o.kind], o, t).a, fx = o.face || 1;
        const on = !!(C.nozzles && on27(o.thrust, t));
        let dir = 0, pow = 1, auto = null;
        const wantAuto = o.thrust_dir === "auto" || (o.thrust_dir == null && R && (F.thrust_dir == null || F.thrust_dir === "auto"));
        if (wantAuto) { const N = needF(o, t); if (N) auto = N; }
        if (o.thrust_dir != null && o.thrust_dir !== "auto") dir = keyAt(o.thrust_dir, t, 0);
        else if (R && F.thrust_dir != null && F.thrust_dir !== "auto") dir = keyAt(F.thrust_dir, tf, 0);
        else if (auto) dir = clamp(Math.atan2(-auto[0] * fx, -auto[1]) / D2R + tl, -70, 70);
        if (o.thrust_power != null) pow = keyAt(o.thrust_power, t, 1);
        else if (R && F.thrust_power != null) pow = keyAt(F.thrust_power, tf, 1);
        else if (auto) pow = clamp(Math.hypot(auto[0], auto[1]) / G_U, 0.35, 1.5);
        const rk = Math.max(envK(o.retro, t, 0.5), R ? envK(F.retro, tf, 0.5) : 0), bk = Math.max(envK(o.boost, t, 0.6), R ? envK(F.boost, tf, 0.6) : 0);
        if (rk > 0) { const u = Math.min(1, rk); dir = lerp(dir, F.retro_dir ?? o.retro_dir ?? 38, u); pow = Math.max(pow, 1.25 * rk); }
        return { on, dir: clamp(dir, -80, 80), pow: clamp(pow, 0, 1.6), rk, bk, tl, ign: clamp((t - t0Of(o.thrust)) / 0.15, 0, 1) };
      };
      const surfOf = (o, x) => { // the line under the car at stage x → [y, kind] | null
        const R = FLY(o), S = o.surface ?? (R && R.F.surface) ?? (o._stage ? plateMeta(o._stage.plate).surface : null);
        if (S == null) return null; if (typeof S === "number") return [S, o.surface_kind || (R && R.F.surface_kind) || "ground"];
        if (!Array.isArray(S) || !S.length) return null;
        if (x <= S[0][0]) return [S[0][1], S[0][2] || "ground"]; for (let i = 0; i < S.length - 1; i++) if (x <= S[i + 1][0]) { const u = (x - S[i][0]) / Math.max(1e-6, S[i + 1][0] - S[i][0]); return [lerp(S[i][1], S[i + 1][1], u), S[i][2] || "ground"]; }
        const L = S[S.length - 1]; return [L[1], L[2] || "ground"];
      };
      // a car-frame point → world (with the tilt about the pivot)
      const wTilt = (o, tb, wx, wy) => { const [x, y] = tractorAt(o, tb), ss = sNow(o, y), cyb = Math.cos(yawAt(o, tb) * D2R), { a, pv } = vehTilt(VEH[o.kind], o, tb), r = a * D2R, dx = wx - pv[0], dy = wy - pv[1], rx = pv[0] + dx * Math.cos(r) - dy * Math.sin(r), ry = pv[1] + dx * Math.sin(r) + dy * Math.cos(r); return [x + (o.face || 1) * rx * ss * cyb, y + ry * ss, ss]; };
      const extraNz = (C) => ({ retro: [C.nose * 0.93, -13], boost: [C.tail * 0.97, -24] });
      // one jet drawn in the car frame (nozzle n, direction deg, length L)
      const jetD = (J, n, deg, L, w0, k) => {
        const a = deg * D2R, sx = Math.sin(a), sy = Math.cos(a), px = -sy, py = sx, w1 = w0 + 4 + L * 0.26, P = (u, w) => `${f1(n[0] + sx * L * u + px * w)},${f1(n[1] + sy * L * u + py * w)}`;
        J.pl.setAttribute("d", `M${P(0, w0)} L${P(1, w1)} Q${P(1.12, 0)} ${P(1, -w1)} L${P(0, -w0)} Z`); J.pl.setAttribute("opacity", f2(0.42 * k));
        J.co.setAttribute("d", `M${P(0, w0 * 0.55)} L${P(0.58, w0 * 0.9)} L${P(0.66, 0)} L${P(0.58, -w0 * 0.9)} L${P(0, -w0 * 0.55)} Z`); J.co.setAttribute("opacity", f2(0.95 * k));
        J.d.forEach((e, i) => { const u = 0.2 + i * 0.2; e.setAttribute("cx", f1(n[0] + sx * L * u)); e.setAttribute("cy", f1(n[1] + sy * L * u)); e.setAttribute("rx", f2(w0 * 0.6)); e.setAttribute("ry", f2(w0 * 0.6)); e.setAttribute("opacity", f2(0.8 * k)); });
        J.gl.setAttribute("cx", f1(n[0] + sx * 6)); J.gl.setAttribute("cy", f1(n[1] + sy * 6)); J.gl.setAttribute("r", f1(10 + L * 0.3)); J.gl.setAttribute("opacity", f2(0.85 * k));
      };
      const mkJet = (g, c) => ({ gl: el("circle", { r: 1, fill: c.soft("#dff1ff"), opacity: 0 }, g), pl: el("path", { d: "M0,0", fill: "#e6f4ff", opacity: 0 }, g), co: el("path", { d: "M0,0", fill: "#ffffff", opacity: 0 }, g), d: [0, 1].map(() => el("ellipse", { rx: 1, ry: 1, fill: "#ffffff", opacity: 0 }, g)) });
      function makeFly(V, o) {
        const c = V.c, C = c.C; if (!C.nozzles) return;
        c.fly = {}; const Q = c.fly, X = extraNz(C);
        Q.g = el("g", { opacity: 0 }, c.side); c.side.insertBefore(Q.g, c.side.firstChild); // behind the body (and the beams)
        Q.jets = C.nozzles.map(() => mkJet(Q.g, c)); Q.rj = mkJet(Q.g, c); Q.bj = mkJet(Q.g, c);
        // the extra bells of the package: a retro slot under the nose, a boost bell at the tail
        el("path", { d: `M${X.retro[0] - 5},${X.retro[1] - 3} L${X.retro[0] + 4},${X.retro[1] - 3} L${X.retro[0] + 5},${X.retro[1] + 2} L${X.retro[0] - 4},${X.retro[1] + 2} Z`, fill: "#1d2024", stroke: INK, "stroke-width": 1 }, c.bodyG);
        el("path", { d: `M${X.boost[0] + 3},${X.boost[1] - 4} L${X.boost[0] - 3},${X.boost[1] - 5} L${X.boost[0] - 3},${X.boost[1] + 5} L${X.boost[0] + 3},${X.boost[1] + 4} Z`, fill: "#1d2024", stroke: INK, "stroke-width": 1 }, c.bodyG);
        Q.rip = [0, 1, 2, 3].map(() => el("ellipse", { rx: 1, ry: 1, fill: "none", stroke: "#dbe9f0", "stroke-width": 2, opacity: 0 }, c.fxB));
        Q.foam = el("ellipse", { rx: 1, ry: 1, fill: c.soft("#eef6fa"), opacity: 0 }, c.fxB);
        Q.plume = makePart(c.fxB, 84, "#f4f8fb"); Q.retro = makePart(c.fxB, 36, "#f4f8fb"); Q.spray = makePart(c.fxF, 44, "#e8f2f7"); Q.water = makePart(c.fxB, 30, "#eef5f9");
      }
      function drawFly(V, o, t, k) {
        const c = V.c, C = c.C, Q = c.fly, on = k.on; if (!Q) return;
        const f = o.face || 1, X = extraNz(C), S = thrOf(o, t, C), fl = (i) => 0.86 + 0.14 * Math.sin(t * 61 + i * 2.3) + 0.07 * Math.sin(t * 97 + i);
        // the old jets + mist are replaced by this pass
        if (c.jets) c.jets.setAttribute("opacity", 0); c.mist.forEach((e) => e.setAttribute("opacity", 0));
        const any = S.on || S.rk > 0.01 || S.bk > 0.01;
        Q.g.setAttribute("opacity", any && on ? 1 : 0);
        Q.jets.forEach((J, i) => { const kk = S.on ? 1 : 0; if (!kk) { J.pl.setAttribute("opacity", 0); J.co.setAttribute("opacity", 0); J.gl.setAttribute("opacity", 0); J.d.forEach((e) => e.setAttribute("opacity", 0)); return; } jetD(J, C.nozzles[i], S.dir + (i - 1) * 3, (58 + 8 * Math.sin(i * 1.7)) * S.pow * fl(i) * S.ign, 4, Math.min(1, 0.55 + S.pow * 0.45)); });
        if (S.rk > 0.01) jetD(Q.rj, X.retro, 58, 74 * S.rk * fl(7), 3.4, Math.min(1, S.rk)); else [Q.rj.pl, Q.rj.co, Q.rj.gl, ...Q.rj.d].forEach((e) => e.setAttribute("opacity", 0));
        if (S.bk > 0.01) jetD(Q.bj, X.boost, -92, 86 * S.bk * fl(9), 4, Math.min(1, S.bk)); else [Q.bj.pl, Q.bj.co, Q.bj.gl, ...Q.bj.d].forEach((e) => e.setAttribute("opacity", 0));
        // the shadow on the line under the car (water or ground), fading with height
        const [x0, y0] = tractorAt(o, t), s = k.s, sf = surfOf(o, x0);
        if (sf) { const Hh = Math.max(0, sf[0] - y0), { a: tl, pv } = vehTilt(VEH[o.kind], o, t); c.shadow.setAttribute("transform", `rotate(${f2(-tl)},${pv[0]},${pv[1]}) translate(0,${f2(Hh / s)})`); c.shadow.setAttribute("opacity", f2((sf[1] === "water" ? 0.55 : 1) * 0.3 * clamp(1 - Hh / (420 * s), 0.12, 1))); }
        // world FX: the gas plume along each jet; where it meets the surface it spreads out (white mist on ground, spray on water)
        const nzAll = C.nozzles.length;
        const jw = (tb, i) => { const T = thrOf(o, tb, C); if (!T.on) return null; const nz = C.nozzles[i % nzAll], p = wTilt(o, tb, nz[0], nz[1]), wd = (T.dir - T.tl) * D2R; return [p[0], p[1], p[2], f * Math.sin(wd), Math.cos(wd), T.pow]; };
        const flow = (e, q, u, age, r, Vel, kDrag, rad, col, alpha) => {
          const ss = q[2], d = (Vel * ss * (1 - Math.exp(-kDrag * age))) / kDrag, dx = q[3], dy = q[4];
          let x = q[0] + dx * d + (r - 0.5) * 26 * ss, y = q[1] + dy * d;
          const sf2 = surfOf(o, x); let kind = sf2 ? sf2[1] : null;
          if (sf2 && dy > 0.05 && y > sf2[0]) { const dh = (sf2[0] - q[1]) / dy, sp = Math.max(0, d - dh) * 0.85; x = q[0] + dx * dh + (r < 0.5 ? -1 : 1) * sp + dx * sp * 0.4; y = sf2[0] - (6 + 26 * u) * ss - (kind === "water" ? 10 * u * ss : 0); }
          e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("r", f1(rad * ss * (0.45 + Math.sqrt(u)))); e.setAttribute("fill", c.soft(kind === "water" ? "#e4eff5" : col)); e.setAttribute("opacity", f2(alpha * Math.pow(1 - u, 0.75)));
        };
        runPart(Q.plume, t, 0.008, 0.68, (tb, i) => jw(tb, i), (e, q, u, age, r) => flow(e, q, u, age, r, 780 * Math.max(0.4, q[5]), 1.5, 30, "#f6f9fc", 0.62 * Math.min(1, 0.5 + q[5] * 0.5)));
        // the retro burst: a white cloud blown forward and down from under the nose
        runPart(Q.retro, t, 0.016, 0.55, (tb) => { const T = thrOf(o, tb, C); if (T.rk < 0.08) return null; const p = wTilt(o, tb, X.retro[0], X.retro[1]), wd = (58 - T.tl) * D2R; return [p[0], p[1], p[2], f * Math.sin(wd), Math.cos(wd), T.rk]; }, (e, q, u, age, r) => flow(e, q, u, age, r, 900 * Math.min(1.3, q[5]) * (0.7 + 0.6 * ((r * 5.3) % 1)), 3.8, 24, "#f6f9fc", 0.62 * Math.min(1, q[5])));
        // water under the jets: the impact point of the middle jet → a ring of spray + mist spreading outward + ripples
        const hitAt = (tb) => { const T = thrOf(o, tb, C); if (!T.on && T.rk < 0.08) return null; const mid = C.nozzles[Math.floor(nzAll / 2)], p = wTilt(o, tb, mid[0], mid[1]), wd = ((T.rk > 0.08 ? lerp(T.dir, 58, 0.5) : T.dir) - T.tl) * D2R, dx = f * Math.sin(wd), dy = Math.cos(wd); if (dy < 0.15) return null; let hx = p[0], sf3 = null; for (let it = 0; it < 3; it++) { sf3 = surfOf(o, hx); if (!sf3) return null; hx = p[0] + dx * (sf3[0] - p[1]) / dy; } sf3 = surfOf(o, hx); if (!sf3 || sf3[1] !== "water") return null; const dist = Math.hypot(hx - p[0], sf3[0] - p[1]), reach = 560 * p[2] * Math.max(T.pow, T.rk); const kk = clamp(1 - dist / reach, 0, 1) * Math.min(1.3, Math.max(T.pow, T.rk)); return kk > 0.03 ? [hx, sf3[0], p[2], kk, dx] : null; };
        runPart(Q.spray, t, 0.014, 0.85, (tb) => hitAt(tb), (e, q, u, age, r) => { const ss = q[2], kk = q[3], sx = r < 0.5 ? -1 : 1, r2 = (r * 7.3) % 1, vx = sx * (140 + 340 * r2) * ss * kk + q[4] * 120 * ss, vy = -(260 + 380 * ((r * 3.1) % 1)) * ss * kk, gy = 1500 * ss, x = q[0] + vx * age, y = Math.min(q[1], q[1] + vy * age + 0.5 * gy * age * age); e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("r", f1((1.8 + 2.6 * (1 - u)) * ss)); e.setAttribute("fill", "#eef7fb"); e.setAttribute("opacity", f2(0.9 * (1 - u) * Math.min(1, kk + 0.3))); });
        runPart(Q.water, t, 0.03, 1.2, (tb) => hitAt(tb), (e, q, u, age, r) => { const ss = q[2], kk = q[3], sx = r < 0.5 ? -1 : 1, x = q[0] + sx * (40 + 420 * Math.pow(u, 0.6)) * ss * (0.5 + 0.5 * kk) + (r - 0.5) * 30 * ss, y = q[1] - (8 + 34 * u) * ss * kk; e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("r", f1((14 + 56 * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft("#e8f1f6")); e.setAttribute("opacity", f2(0.7 * Math.pow(1 - u, 0.8) * Math.min(1, kk + 0.2))); });
        const hn = on ? hitAt(t) : null;
        Q.rip.forEach((e, i) => { if (!hn) { e.setAttribute("opacity", 0); return; } const u = (t * 1.3 + i / 4) % 1, ss = hn[2]; e.setAttribute("cx", f1(hn[0])); e.setAttribute("cy", f1(hn[1] + 2 * ss)); e.setAttribute("rx", f1((30 + 300 * u) * ss * (0.5 + 0.5 * hn[3]))); e.setAttribute("ry", f1((5 + 26 * u) * ss)); e.setAttribute("opacity", f2(0.6 * (1 - u) * Math.min(1, hn[3] + 0.2))); });
        if (hn) { const ss = hn[2]; Q.foam.setAttribute("cx", f1(hn[0])); Q.foam.setAttribute("cy", f1(hn[1])); Q.foam.setAttribute("rx", f1(110 * ss * (0.6 + 0.4 * hn[3]))); Q.foam.setAttribute("ry", f1(16 * ss)); Q.foam.setAttribute("opacity", f2(0.75 * Math.min(1, hn[3] + 0.2))); } else Q.foam.setAttribute("opacity", 0);
      }
      for (const kind of FK) {
        const M = VEH[kind], mt0 = M.makeTop, dr0 = M.draw, rk0 = M.rock;
        M.makeTop = (V, o) => { if (o.flypath) FLY(o); mt0(V, o); if (isNew(o)) makeFly(V, o); };
        M.draw = (V, o, t, k) => { dr0(V, o, t, k); if (isNew(o) && V.c && V.c.fly) drawFly(V, o, t, k); };
        M.rock = (o, t) => rk0(o, t) + (o.flypath ? flyTilt(o, t) * Math.cos(yawAt(o, t) * D2R) : 0);
        // for tools (pipeline/h2/flight-split.mjs): the flight state at shot time t
        M.flyState = (o, t) => { const R = FLY(o); if (!R) return null; const h = 0.01, lo = R.t0 - R.off, hi = R.t1 - R.off, ta = clamp(t - h, lo, hi), tb2 = clamp(t + h, lo, hi), a = flyXY(o, ta), p = flyXY(o, t), b = flyXY(o, tb2); if (a && b && tb2 > ta) { a.dt = tb2 - ta; } if (!a || !b || !p || !a.dt) return null; const s = typeof o.s === "number" ? o.s : null, T = VEH[kind].nozzles || specOf(o).nozzles ? thrOf(o, t, specOf(o)) : null; return { t, tf: t + R.off, x: p[0], y: p[1], vx: (b[0] - a[0]) / a.dt, vy: (b[1] - a[1]) / a.dt, s, tilt: flyTilt(o, t), dir: T ? T.dir : null, pow: T ? T.pow : null, retro: T ? T.rk : null }; };
      }
    }
    // ── H2-E027 v03 opening: flight END ──
  }
  // ── H2-E027 cars END ──
  // ── H2-E027 fixes (2026-11-04) ── any object `hud: true` stays fixed on screen while the camera moves (renderShot: the POV
  // dashboard over a camera push = the car surging forward). OBJ rush: { type: "rush", cx, cy (the vanishing point, stage px), at?,
  // until?, n? (26 streaks), speed? (1.4 runs / s), len? (0.35 of the radius), color? ("#ffffff"), alpha? (0.55), w? (2.2), hud?, seed? }
  // — thin speed streaks flying outward from the point the car drives at (draw it before the dashboard; give it `hud: true` too).
  OBJ.rush = {
    make(g, o) {
      const r = rng(hash("rush" + (o.seed ?? 0))), E = { L: [] };
      for (let i = 0; i < (o.n || 26); i++) E.L.push({ a: r() * Math.PI * 2, ph: r(), k: 0.7 + r() * 0.6, p: el("path", { d: "M0,0", stroke: o.color || "#ffffff", "stroke-width": (o.w || 2.2) * (0.6 + r() * 0.8), "stroke-linecap": "round", fill: "none", opacity: 0 }, g) });
      return E;
    },
    draw(E, o, t, on) {
      const R = 1250, a0 = o.at ?? 0, fin = Math.min(1, Math.max(0, (t - a0) / 0.25));
      for (const L of E.L) {
        if (!on) { L.p.setAttribute("opacity", 0); continue; }
        const u = (((t - a0) * (o.speed || 1.4) * L.k + L.ph) % 1 + 1) % 1, r0 = 60 + R * u * u, r1 = r0 * (1 + (o.len ?? 0.35) * (0.4 + u));
        const c = Math.cos(L.a), s = Math.sin(L.a);
        L.p.setAttribute("d", `M${(o.cx + c * r0).toFixed(1)},${(o.cy + s * r0 * 0.62).toFixed(1)} L${(o.cx + c * r1).toFixed(1)},${(o.cy + s * r1 * 0.62).toFixed(1)}`);
        L.p.setAttribute("opacity", ((o.alpha ?? 0.55) * fin * Math.min(1, u * 4) * (1 - u * 0.5)).toFixed(3));
      }
    } };
  // OBJ shaft_floors: the shaft's front wall seen from a descending goods lift — floor after floor slides UP past the cage: a
  // concrete slab edge with a yellow-black hazard strip, the shut landing door above it (two steel leaves, a thin warm light line
  // at the sill) and a big stencilled level mark beside it. { type: "shaft_floors", levels: ["4", "3", …] (top first), travel:
  // [[t, px], …] (how far the lift has gone down; the last step eases out = the lift settling), y0? (slab top of the first level at
  // travel 0, 1000), gap? (px between levels, 820), x0? (335), x1? (1585), clipY? (885: the cage floor's back edge — the slabs come
  // up from behind it), door? ([x, w], [700, 520]), label? (x, 520), color? }
  OBJ.shaft_floors = {
    make(g, o) {
      const x0 = o.x0 ?? 335, x1 = o.x1 ?? 1585, cid = "e27sf" + (N27F = N27F + 1), E = { F: [] };
      const cp = el("clipPath", { id: cid }, el("defs", {}, g)); el("rect", { x: x0, y: -400, width: x1 - x0, height: (o.clipY ?? 885) + 400 }, cp);
      const G = el("g", { "clip-path": `url(#${cid})` }, g), col = o.color || "#8a959b", [dx, dw] = o.door || [700, 520], lx = o.label ?? 520;
      (o.levels || ["4", "3", "2", "1"]).forEach((lv) => {
        const F = el("g", {}, G);
        el("rect", { x: x0, y: -330, width: x1 - x0, height: 330, fill: "#5d676c", opacity: 0.3 }, F); // the wall band above the slab
        el("rect", { x: dx, y: -262, width: dw, height: 248, fill: "#6f7b82", stroke: INK, "stroke-width": 3 }, F);
        el("path", { d: `M${dx + dw / 2},-262 L${dx + dw / 2},-14 M${dx + 18},-244 L${dx + dw / 2 - 18},-244 M${dx + dw / 2 + 18},-244 L${dx + dw - 18},-244`, stroke: "#2b3236", "stroke-width": 2.4, fill: "none" }, F);
        for (const wx of [dx + dw * 0.16, dx + dw * 0.62]) el("rect", { x: wx, y: -214, width: dw * 0.22, height: 70, fill: "#27323a", stroke: INK, "stroke-width": 2 }, F);
        el("path", { d: `M${dx + 6},-16 L${dx + dw - 6},-16`, stroke: "#ffcf80", "stroke-width": 3, opacity: 0.8 }, F);
        const T = el("text", { x: lx, y: -60, "text-anchor": "end", "font-family": "League Gothic, Impact, sans-serif", "font-size": 190, fill: "#d9dee1", opacity: 0.82, stroke: "#20272b", "stroke-width": 2 }, F); T.textContent = lv;
        el("rect", { x: x0, y: -16, width: x1 - x0, height: 16, fill: "#e0b23a", stroke: INK, "stroke-width": 2 }, F);
        let d = ""; for (let x = x0 - 20; x < x1; x += 44) d += `M${x},0 L${x + 16},-16 L${x + 32},-16 L${x + 16},0 Z `;
        el("path", { d, fill: "#1b1d1f" }, F);
        el("rect", { x: x0, y: 0, width: x1 - x0, height: 74, fill: col, stroke: INK, "stroke-width": 3 }, F);
        el("path", { d: `M${x0},22 L${x1},22 M${x0 + 140},40 L${x0 + 300},40 M${x1 - 420},52 L${x1 - 220},52`, stroke: shadeHex(col, 0.78), "stroke-width": 2, fill: "none" }, F);
        el("rect", { x: x0, y: 74, width: x1 - x0, height: 26, fill: shadeHex(col, 0.5), stroke: INK, "stroke-width": 2 }, F);
        E.F.push(F);
      });
      return E;
    },
    draw(E, o, t, on) {
      const K = o.travel || [[0, 0]]; let s = K[0][1];
      for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { const a = K[i], b = K[i + 1]; if (!b) { s = a[1]; break; } const u = clamp((t - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1); s = lerp(a[1], b[1], i === K.length - 2 ? 1 - Math.pow(1 - u, 2.2) : u); }
      E.F.forEach((F, k) => { const y = (o.y0 ?? 1000) + k * (o.gap ?? 820) - s; F.setAttribute("transform", `translate(0,${y.toFixed(1)})`); F.setAttribute("opacity", on && y > -150 && y < 1500 ? 1 : 0); });
    } };
  var N27F = 0;
  // ── H2-E027 fixes END ──
  // ── H2-E027 v03 opening: launch_screen (2026-11-07) ── guide/set-pieces.md "H2-E027 v03 opening". The LED video wall on the
  // launch stage: { type: "launch_screen", quad: [tl, tr, bl] (plates_meta screens), h? (local height of a 400-wide picture, 225),
  //   at? (film time 0), phases?: [[t, "show" | "glitch" | "static" | "off"], …] (default show; before the first phase = off),
  //   lines?: [[t, "TEXT"], …] (default TONIGHT. at + 1 / ONE FLIGHT. at + 2; League Gothic, white, the last two shown), loop? (9 s:
  //   one glide of the car), glow? (0.22: the wall's light spilling round it), seed? } — dark blue-black LED wall with a fine pixel
  //   grid and a slow light sweep; in "show" a big glowing white Roadster silhouette glides across on white thruster jets with a
  //   reflection line and a sparkle trail; "glitch" = tear bands, RGB split, frozen frame jumps, flicker; "static" = noise; "off" =
  //   black glass with a faint glint. Everything clipped to the quad.
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2);
    let NS = 0; const idS = (p) => `ls27${p}${++NS}`;
    const lsGrad = (defs, id, stops, lin) => { const g = el(lin ? "linearGradient" : "radialGradient", Object.assign({ id }, lin || {}), defs); stops.forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a ?? 1 }, g)); return `url(#${id})`; };
    // the silhouette (Roadster side view, nose +x, origin between the wheels on the tyre line; ≈ 238 × 67 units)
    const RS_BODY = "M110,-9 L93,-9 L93,-19 A23,23 0 0 0 47,-19 L47,-9 L-58,-9 L-58,-19 A23,23 0 0 0 -104,-19 L-104,-9 L-110,-9 C-116,-10 -118,-16 -118,-24 L-118,-36 C-118,-40 -116,-43 -112,-44 C-100,-48 -86,-54 -70,-59 C-50,-65 -28,-67 -10,-67 C4,-66 18,-58 32,-49 C56,-44 84,-40 104,-36 C114,-34 119,-30 119,-24 C119,-16 116,-10 110,-9 Z";
    const RS_GLASS = "M27,-50 C16,-57 4,-62 -10,-63.5 C-28,-64 -46,-61 -62,-56 L-56,-51 C-30,-50 0,-49.5 27,-50 Z";
    const RS_LINE = "M-104,-38.5 C-62,-42 2,-44 48,-41.8 C74,-40 94,-37.4 108,-34.6";
    const RS_NZ = [[-36, -9], [-6, -9], [24, -9]];
    function lsCar(g, fill, glass, glow) {
      if (glow) { el("path", { d: RS_BODY, fill: "none", stroke: "#8fc8ff", "stroke-width": 16, opacity: 0.16, "stroke-linejoin": "round" }, g); el("path", { d: RS_BODY, fill: "none", stroke: "#cfe8ff", "stroke-width": 7, opacity: 0.32, "stroke-linejoin": "round" }, g); }
      el("path", { d: RS_BODY, fill, stroke: glass ? "#ffffff" : "none", "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
      if (glass) { el("path", { d: RS_GLASS, fill: glass, opacity: 0.9 }, g); el("path", { d: RS_LINE, fill: "none", stroke: "#b9d4ee", "stroke-width": 1.6, "stroke-linecap": "round" }, g); }
      return [70, -81].map((cx) => { const w = el("g", { transform: `translate(${cx},-19)` }, g); el("circle", { r: 19, fill: glass ? "#0a1222" : fill, stroke: glass ? "#e8f3ff" : "none", "stroke-width": 2.2 }, w); if (glass) { el("circle", { r: 11, fill: "none", stroke: "#9fc2e6", "stroke-width": 1.6 }, w); el("path", { d: "M0,-11 L0,11 M-11,0 L11,0", stroke: "#9fc2e6", "stroke-width": 1.4, opacity: 0.7 }, w); } return w; });
    }
    function makeLS(g, o) {
      const W = 400, Hh = o.h || 225, [p0, p1, p3] = o.quad, r0 = rng(hash("ls27" + (o.seed ?? 0)));
      const M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]];
      const G = el("g", { transform: `matrix(${M.map((v) => v.toFixed(4)).join(",")})` }, g), E = { G, W, Hh }, defs = el("defs", {}, G);
      E.glow = el("rect", { x: -90, y: -70, width: W + 180, height: Hh + 150, rx: 70, fill: lsGrad(defs, idS("sp"), [[0, "#bcd8ff", 1], [0.45, "#bcd8ff", 0.35], [1, "#bcd8ff", 0]]), opacity: 0 }, G);
      const cid = idS("c"), cp = el("clipPath", { id: cid }, defs); el("rect", { x: 0, y: 0, width: W, height: Hh }, cp);
      const C = el("g", { "clip-path": `url(#${cid})` }, G);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#020306" }, C);
      E.contId = idS("ct"); E.cont = el("g", { id: E.contId }, C);
      const K = E.cont;
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: lsGrad(defs, idS("bg"), [[0, "#03060f"], [0.62, "#0a1834"], [1, "#050a16"]], { x1: 0, y1: 0, x2: 0, y2: 1 }) }, K);
      el("ellipse", { cx: W / 2, cy: Hh * 0.9, rx: W * 0.62, ry: Hh * 0.3, fill: lsGrad(defs, idS("hz"), [[0, "#2f6fb8", 0.55], [0.5, "#1c4a8a", 0.2], [1, "#0a1834", 0]]) }, K);
      let bk = ""; for (let i = 0; i < 34; i++) bk += circ(r0() * W, r0() * Hh * 0.7, 0.5 + r0() * 1.1); el("path", { d: bk, fill: "#bcd4ff", opacity: 0.45 }, K);
      E.floorY = Hh * 0.9; E.carY = Hh * 0.82;
      el("rect", { x: 0, y: f1(E.floorY), width: W, height: f1(Hh - E.floorY), fill: "#040912", opacity: 0.85 }, K);
      el("path", { d: `M0,${f1(E.floorY)} L${W},${f1(E.floorY)}`, stroke: lsGrad(defs, idS("fl"), [[0, "#9cc8ff", 0], [0.5, "#e8f4ff", 0.95], [1, "#9cc8ff", 0]], { x1: 0, y1: 0, x2: 1, y2: 0 }), "stroke-width": 1.6 }, K);
      // the light sweep (a soft diagonal band gliding across)
      E.sweep = el("path", { d: `M-40,0 L20,0 L-20,${Hh} L-80,${Hh} Z`, fill: "#ffffff", opacity: 0 }, K);
      // the reflection (a faint mirrored car under the floor line) + the car with its jets + the sparkle trail
      const rid = idS("rc"), rc = el("clipPath", { id: rid }, defs); el("rect", { x: 0, y: f1(E.floorY), width: W, height: f1(Hh - E.floorY) }, rc);
      E.reflG = el("g", { "clip-path": `url(#${rid})` }, K); E.refl = el("g", { opacity: 0.13 }, E.reflG); E.rW = lsCar(E.refl, "#dfeeff", null, false);
      E.spark = Array.from({ length: 30 }, () => ({ e: el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, K), a: r0(), b: r0(), c: r0() }));
      E.car = el("g", {}, K);
      E.cR = el("g", { opacity: 0 }, E.car); lsCar(E.cR, "#ff3a5c", null, false);
      E.cB = el("g", { opacity: 0 }, E.car); lsCar(E.cB, "#36e2ff", null, false);
      E.jets = RS_NZ.map(() => ({ gl: el("circle", { r: 14, fill: lsGrad(defs, idS("jg"), [[0, "#e6f4ff", 0.9], [0.5, "#bfe0ff", 0.3], [1, "#bfe0ff", 0]]), opacity: 0.9 }, E.car), pl: el("path", { d: "M0,0", fill: "#dcefff", opacity: 0.5 }, E.car), co: el("path", { d: "M0,0", fill: "#ffffff", opacity: 0.95 }, E.car) }));
      E.cW = el("g", {}, E.car); E.wW = lsCar(E.cW, "#ffffff", "#2a4466", true);
      // the words: three copies each (white + red / cyan for the RGB split), a soft glow under the white
      E.lines = (o.lines || [[(o.at || 0) + 1, "TONIGHT."], [(o.at || 0) + 2, "ONE FLIGHT."]]).map(([lt, s]) => {
        const mk = (fill, ex) => { const tx = el("text", Object.assign({ x: W / 2, y: 0, "font-family": "League Gothic, Impact, sans-serif", "font-size": 54, "letter-spacing": 2, fill, "text-anchor": "middle", opacity: 0 }, ex || {}), K); tx.textContent = s; return tx; };
        return { t: lt, gl: mk("#9fd0ff", { stroke: "#7fbfff", "stroke-width": 7, "stroke-linejoin": "round" }), r: mk("#ff3a5c"), b: mk("#36e2ff"), w: mk("#ffffff") };
      });
      // tear bands (glitch): slices of the picture shifted sideways
      E.bands = Array.from({ length: 5 }, () => { const bid = idS("tb"), bc = el("clipPath", { id: bid }, defs), br = el("rect", { x: 0, y: 0, width: W, height: 1 }, bc); const u = el("use", { href: `#${E.contId}`, "clip-path": `url(#${bid})`, opacity: 0 }, C); return { u, br }; });
      // static noise + the LED grid + off glass
      E.noise = el("g", { opacity: 0 }, C); E.nz = Array.from({ length: 110 }, () => el("rect", { x: 0, y: 0, width: 1, height: 1, fill: "#808080" }, E.noise)); E.roll = el("rect", { x: 0, y: 0, width: W, height: 16, fill: "#ffffff", opacity: 0.12 }, E.noise);
      const pid = idS("px"), pat = el("pattern", { id: pid, width: 3, height: 3, patternUnits: "userSpaceOnUse" }, defs); el("rect", { x: 0, y: 2.2, width: 3, height: 0.8, fill: "#000" }, pat); el("rect", { x: 2.2, y: 0, width: 0.8, height: 3, fill: "#000" }, pat);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: `url(#${pid})`, opacity: 0.26 }, C);
      E.off = el("g", { opacity: 0 }, C); el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#030405" }, E.off);
      el("path", { d: `M${W * 0.55},0 L${W * 0.68},0 L${W * 0.4},${Hh} L${W * 0.27},${Hh} Z`, fill: lsGrad(defs, idS("gl"), [[0, "#ffffff", 0], [0.5, "#ffffff", 0.09], [1, "#ffffff", 0]], { x1: 0, y1: 0, x2: 1, y2: 0 }) }, E.off);
      el("path", { d: `M${W * 0.75},0 L${W * 0.78},0 L${W * 0.5},${Hh} L${W * 0.47},${Hh} Z`, fill: "#ffffff", opacity: 0.04 }, E.off);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "none", stroke: "#08090b", "stroke-width": 4 }, G);
      return E;
    }
    const lsMode = (o, t) => { const P = o.phases; if (!P || !P.length) return "show"; let m = "off"; for (const [pt, md] of P) if (t >= pt) m = md; return m; };
    function drawLS(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const mode = lsMode(o, t), W = E.W, Hh = E.Hh, g = o.glow ?? 0.22, fr = Math.floor(t * 24), R = rng(hash("ls27f" + fr + ":" + (o.seed ?? 0)));
      const glitch = mode === "glitch", stat = mode === "static", off = mode === "off";
      let ft = t - (o.at || 0); if (glitch) ft -= (hash("ls27j" + Math.floor(t * 7)) % 6) * 0.16 + (t * 7 % 1) * 0.14; // frozen frame jumps
      const flick = glitch ? (R() < 0.12 ? 0.25 : 0.7 + 0.3 * R()) : 1;
      E.off.setAttribute("opacity", off ? 1 : 0); E.noise.setAttribute("opacity", stat ? 1 : glitch && R() < 0.25 ? 0.35 : 0);
      E.cont.setAttribute("opacity", off || stat ? 0 : f2(flick));
      E.glow.setAttribute("opacity", f2(off ? 0 : stat ? g * 0.7 * (0.8 + 0.2 * R()) : g * flick));
      if (stat || (glitch && E.noise.getAttribute("opacity") !== "0")) { const R2 = rng(hash("ls27n" + fr)); E.nz.forEach((e) => { const w = 4 + R2() * 40, h = 1 + R2() * 5, v = Math.floor(40 + R2() * 200); e.setAttribute("x", f1(R2() * W - 10)); e.setAttribute("y", f1(R2() * Hh)); e.setAttribute("width", f1(w)); e.setAttribute("height", f1(h)); e.setAttribute("fill", `rgb(${v},${v},${Math.min(255, v + 10)})`); }); E.roll.setAttribute("y", f1(((t * 70) % (Hh + 16)) - 16)); }
      // the light sweep
      { const u = ((ft / 6.5) % 1 + 1) % 1; E.sweep.setAttribute("transform", `translate(${f1(lerp(-60, W + 120, u))},0)`); E.sweep.setAttribute("opacity", f2(0.07 * Math.sin(Math.PI * u))); }
      // the car glides across on its jets
      const L = o.loop ?? 9, u = ((ft % L) + L) % L / L, fade = smooth(clamp(Math.min(u / 0.1, (1 - u) / 0.1), 0, 1)), sc0 = 0.86;
      const cx = lerp(W * 0.2, W * 0.8, u), cy = E.carY + Math.sin(ft * 2.1) * 1.8, tilt = Math.sin(ft * 1.3) * 1.2;
      const tr = `translate(${f1(cx)},${f1(cy)}) scale(${sc0}) rotate(${f2(tilt)})`;
      E.car.setAttribute("transform", tr); E.car.setAttribute("opacity", f2(fade));
      E.refl.setAttribute("transform", `translate(${f1(cx)},${f1(2 * E.floorY - cy)}) scale(${sc0},${-sc0})`); E.reflG.setAttribute("opacity", f2(fade));
      E.wW.forEach((w, i) => w.setAttribute("transform", `translate(${i ? -81 : 70},-19) rotate(${f1(ft * 260)})`));
      E.jets.forEach((J, i) => { const [nx, ny] = RS_NZ[i], fl = 0.85 + 0.15 * Math.sin(t * 53 + i * 2.1) + 0.06 * Math.sin(t * 91 + i), Lj = (E.floorY - E.carY) / sc0 * 0.95 * fl, bx = -Lj * 0.22;
        J.pl.setAttribute("d", `M${nx - 4},${ny} L${nx + 4},${ny} L${f1(nx + bx + 13)},${f1(ny + Lj)} L${f1(nx + bx - 13)},${f1(ny + Lj)} Z`);
        J.co.setAttribute("d", `M${nx - 2},${ny} L${nx + 2},${ny} L${f1(nx + bx * 0.55 + 3)},${f1(ny + Lj * 0.6)} L${f1(nx + bx * 0.55 - 3)},${f1(ny + Lj * 0.6)} Z`);
        J.gl.setAttribute("cx", f1(nx + bx)); J.gl.setAttribute("cy", f1(ny + Lj)); J.gl.setAttribute("r", f1(16 + 4 * fl)); });
      E.spark.forEach((S, i) => { const life = 1.4, ph = ((ft / life + S.a) % 1 + 1) % 1, born = ft - ph * life, bu = ((born % L) + L) % L / L, bx0 = lerp(W * 0.2, W * 0.8, bu) - 70 * sc0 + S.b * 30, by0 = E.carY - 6 - S.c * 26, x = bx0 - ph * (30 + S.b * 40), y = by0 + Math.sin(ph * 6 + i) * 2 - ph * 6;
        S.e.setAttribute("cx", f1(x)); S.e.setAttribute("cy", f1(y)); S.e.setAttribute("r", f2(0.6 + S.c * 1.2)); S.e.setAttribute("opacity", f2(fade * 0.9 * (1 - ph) * (S.a > 0.3 ? 1 : 0.5))); });
      // RGB split (glitch)
      const sh = glitch ? 2 + R() * 5 : 0; E.cR.setAttribute("opacity", glitch ? 0.6 : 0); E.cB.setAttribute("opacity", glitch ? 0.6 : 0);
      E.cR.setAttribute("transform", `translate(${f1(-sh / sc0)},0)`); E.cB.setAttribute("transform", `translate(${f1(sh / sc0)},${f1(R() * 2)})`);
      // the words: the last two that have come in, older on top
      const vis = E.lines.filter((q) => t >= q.t).slice(-2);
      E.lines.forEach((q) => { const k = vis.indexOf(q), a = k < 0 ? 0 : smooth(seg(t, q.t, q.t + 0.4)), y = Hh * (k <= 0 && vis.length > 1 ? 0.27 : vis.length > 1 ? 0.52 : 0.34) + (1 - a) * 8, sp = 2 + (1 - a) * 6;
        for (const [e, dx, op] of [[q.gl, 0, 0.32], [q.r, -sh, glitch ? 0.7 : 0], [q.b, sh, glitch ? 0.7 : 0], [q.w, 0, 1]]) { e.setAttribute("y", f1(y)); e.setAttribute("x", f1(W / 2 + dx)); e.setAttribute("letter-spacing", f1(sp)); e.setAttribute("opacity", f2(a * op)); } });
      // tear bands
      E.bands.forEach((B) => { if (!glitch || R() < 0.3) { B.u.setAttribute("opacity", 0); return; } const y = R() * Hh, h = 4 + R() * 24; B.br.setAttribute("y", f1(y)); B.br.setAttribute("height", f1(h)); B.u.setAttribute("transform", `translate(${f1((R() - 0.5) * 70)},0)`); B.u.setAttribute("opacity", f2(flick)); });
    }
    OBJ.launch_screen = { make: (g, o) => makeLS(g, o), draw: (E, o, t, on) => drawLS(E, o, t, on) };
  }
  // ── H2-E027 v03 opening: launch_screen END ──
  // ===== H2-E029 set pieces ===== (assassin × zombie, 2026-11-06, engine agent B). Guide: pipeline/h2/guide/set-pieces.md "H2-E029".
  // All additive: only shots that name these objects change. Shared hooks (tiny): renderShot calls `S.camMod(c, t)` when a shot has
  // one (B5 scope sway); the mount hook is chained on H2_E025.mount (no-op for shots without these objects). Objects:
  //   rope_drop (B1: the rope + its rider's seat — free drop, spin, brake bounce, swing, kick-in through a window), tower_face (B1: a
  //   code glass facade scrolling past), facade_blast (B1: a storey blowing out above: fire, glass shards, smoke), wade / floodwater /
  //   float_debris / underwater / grille (B2), stair_core (+ crowds bound to its flights) + door_dust (B3), slide_prop (B4),
  //   sight_hud style "rifle" + sway / beats / hold / fire (B5), fountain (B6), chain_ankle (B7: the chain from the cuff to a ring).
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const P29 = (p) => `${f1(p[0])},${f1(p[1])}`;
    const uid29 = (id, s) => `${String(id || "e29").replace(/[^a-zA-Z0-9_-]/g, "")}_${s}`;
    const kv29 = (v, t, d0) => (v == null ? d0 : typeof v === "number" ? v : keyAt(v, t, d0));
    // keyed with an ease per segment: [[t, v, ease?], …] — ease of the move that STARTS at that key ("in" | "out" | "inOut" | "none")
    function keyE29(K, t, d0) {
      if (K == null) return d0; if (typeof K === "number") return K; if (!K.length) return d0;
      if (t <= K[0][0]) return K[0][1];
      for (let i = 0; i < K.length - 1; i++) { const a = K[i], b = K[i + 1]; if (t < b[0]) { const u = clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1); return lerp(a[1], b[1], (EASE[a[2] || "inOut"] || EASE.inOut)(u)); } }
      return K[K.length - 1][1];
    }
    const grad29 = (defs, id, kind, stops, attrs) => { const g = el(kind, { id, ...(attrs || {}) }, defs); for (const [of, c, a] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, g); return `url(#${id})`; };
    function adopt29(E, o, S) { if (E._ad29 || !S) return; E._ad29 = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
    const toFront29 = (g, o) => { const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g); };
    const pth29 = (par, a) => el("path", { d: "M0,0", fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...a }, par);
    const setD29 = (p, d) => p.setAttribute("d", d || "M0,0");
    const rot29 = (v, deg) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
    const shade29 = (hex, k) => { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; };
    const hidden29 = {}; // invisible helper object types (sortable layers of a set piece), not listed in OBJ keys
    const defHidden29 = (name) => { if (!OBJ[name]) Object.defineProperty(OBJ, name, { value: { make: () => ({}), draw: () => {} }, enumerable: false }); hidden29[name] = true; };
    defHidden29("__layer29");
    // push an extra sortable layer (a group in the actors layer, sorted by its own z) for a set piece: returns { g, o }
    function layer29(S, z) { const o = { type: "__layer29", z }, g = el("g", {}, null); S.objs.push({ o, g, E: {}, sortable: true }); return { g, o }; }
    // an actor's body point in stage px — at "hand0" / "hand1" / "head" / "hip" / "ankle" / "ankle2" / "chest" / "back" / "mouth"
    // / [x, y] units — from the frame just drawn, or (tt given) computed at time tt (a non-riding actor: seek-safe)
    function bodyPx29(S, key, at, tt) {
      const A = S && S.actors[key]; if (!A) return null;
      let cur = A.cur, J = A.J;
      if (tt != null && !A.ride) { cur = actorState(A, tt, S.plate); J = actorJoints(A, cur, tt); }
      if (!cur || !J || !J.hand || !Number.isFinite(cur.x) || (tt == null && cur.hidden)) return null;
      const hs = (cur.rideS || cur.sNow || 1) * (A.spec.height || 1), f = cur.face || 1;
      let q;
      if (at === "mouth") { const off = rot29(J.view === "front" ? [0, 5.4] : [7.2, 4.6], J.head.ang || 0); q = [J.head.c[0] + off[0], J.head.c[1] + off[1]]; }
      else if (at === "ankle") q = J.foot[0]; else if (at === "ankle2") q = J.foot[1];
      else q = bodyPt(J, at || "chest");
      let v = [f * q[0] * hs, q[1] * hs];
      if (cur.rideRot && tt == null) v = rot29(v, cur.rideRot);
      return [cur.x + v[0], cur.y + v[1]];
    }
    // a point: [x, y] | { actor, at? | hand?, time? } | { obj, pt }
    function pt29(S, v, t) {
      if (v == null) return null;
      if (Array.isArray(v) && typeof v[0] === "number") return v;
      if (v.actor) return bodyPx29(S, v.actor, v.at || (v.hand != null ? "hand" + v.hand : "hand1"), v.time);
      if (v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t);
      return null;
    }
    const MU29 = 57; // rig units per metre (a figure 100 units ≈ 1.75 m)

    // ================================================================ rope_drop (B1)
    // { type: "rope_drop", id, top: [x, y] (the anchor: the rail the rope is clipped to; may be above the frame), x? (the hanging line
    //   x; default top x), y: [[t, hipY, ease?], …] | number (the rider's HIP y on the stage — a free drop = a big change in a short time;
    //   ease of each move: "in" falls faster and faster, "out" slows into the stop, "inOut" default), s? (rider scale px/unit; default
    //   the plate scale at the first hip y), face? (1: the rider faces +x at spin 0), spin?: turns/s | [[t, turns]] (slow turn round
    //   the rope: side → front → side (other way) → back; key it to a whole number by a brake), brake?: [t, …] (stop with a bounce:
    //   the rope stretches `bounce` px (0.35 m) and settles in two damped bounces; the rider plays rope_brake 0.7 s), bounce?,
    //   swing?: [{ at, dur? (1.6), out? (px away from the wall, 170), kick?: { win?: [x0, y0, x1, y1] (the pane: a glass_burst at
    //   at + dur from the feet), in? (px past the glass, 150), hide?: true, fall?, ground? } }] (pendulum out from the glass and
    //   back; with kick the feet go through the window at at + dur and the rider follows in and hides 0.3 s later), wall? (1: the
    //   glass is on the +x side of the rope), tail? (px of free rope below the brake hand, 240), color? (#1c1d20), w?, streaks?: true
    //   (speed lines while dropping faster than ~300 px/s), run?: [[t, px]] (distance dropped "off screen" — tower_face.scroll
    //   { rope: id } follows it), until }. Rider: an actor with `ride: "<id>", seat: "rider"` (fixed by the seat: no x / y / go
    //   needed while riding; poses come from the rope unless the actor has its own pose steps); rideOn to hand it back.
    const rdScale29 = (o, S) => o.s || (S ? scaleAt(S.plate, keyE29(o.y, 0, 600)) : 1);
    const rdRider29 = (o, S) => S && S.list.find((A) => A.ride === o.id);
    function rdState29(o, t, S) {
      const T = o.top || [960, -40], x0 = o.x ?? T[0], wall = o.wall ?? 1, s = rdScale29(o, S);
      const hyAt = (tt) => keyE29(o.y, tt, T[1] + 300);
      let hy = hyAt(t), bounce = 0, braking = false;
      for (const b of [].concat(o.brake || [])) { const tau = t - b; if (tau > 0 && tau < 2) bounce += (o.bounce ?? 20 * s) * Math.exp(-4.2 * tau) * Math.sin(9.5 * tau); if (tau >= -0.05 && tau < 0.7) braking = true; }
      const vy = (hyAt(t + 0.03) - hyAt(t - 0.03) + keyE29(o.run, t + 0.03, 0) - keyE29(o.run, t - 0.03, 0)) / 0.06;
      let dx = 0, phase = "hang", through = -1, kickW = null;
      for (const w of o.swing || []) {
        const a = w.at ?? 0, dur = w.dur ?? 1.6, out = w.out ?? 170, end = a + dur;
        if (t >= a && t <= end) { const u = (t - a) / dur; dx = -wall * out * Math.sin(Math.PI * u); phase = u < 0.45 ? "tuck" : u < 0.74 || !w.kick ? "back" : "kick"; }
        else if (w.kick && t > end) { const tau = t - end; through = tau; kickW = w; dx = wall * (w.kick.in ?? 150) * EASE.out(clamp(tau / 0.35, 0, 1)); phase = "kick"; }
      }
      const L = Math.max(40, hy - T[1]), th = Math.asin(clamp(dx / L, -0.95, 0.95));
      const H = [x0 + dx, T[1] + L * Math.cos(th) + bounce];
      const ang = Math.atan2(T[0] - H[0], H[1] - T[1]) / D2R; // the body hangs along the rope
      const spin = phase !== "hang" || braking ? 0 : typeof o.spin === "number" ? o.spin * t : kv29(o.spin, t, 0);
      return { T, H, s, wall, vy, phase, through, kickW, braking, ang, spin };
    }
    OBJ.rope_drop = {
      make(g, o, id) {
        toFront29(g, o);
        const E = { G: el("g", {}, g) };
        E.ink = pth29(E.G, { stroke: "#0c0c0d", "stroke-width": 1 }); E.core = pth29(E.G, { stroke: o.color || "#1c1d20", "stroke-width": 1 }); E.hi = pth29(E.G, { stroke: "#6c737b", "stroke-width": 1, opacity: 0.85 });
        E.dev = el("path", { d: "M0,0", fill: "#c9ced3", stroke: INK, "stroke-width": 1, "fill-rule": "evenodd" }, E.G);
        E.streaks = pth29(g, { stroke: "#eaf4ff", "stroke-width": 2, opacity: 0 });
        E.gb = [];
        for (const w of o.swing || []) if (w.kick && w.kick.win) {
          const b = w.kick.win, sub = { type: "glass_burst", box: b, at: (w.at ?? 0) + (w.dur ?? 1.6), from: w.kick.from || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], n: w.kick.n ?? 90, craze: 0.04, fall: w.kick.fall ?? 520, ground: w.kick.ground, seed: hash(String(id)) % 997 };
          E.gb.push({ o: sub, E: OBJ.glass_burst.make(el("g", {}, g), sub) });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); E.streaks.setAttribute("opacity", 0);
        for (const B of E.gb) OBJ.glass_burst.draw(B.E, B.o, t, on);
        if (!on) return;
        const st = rdState29(o, t, S), s = st.s, A = rdRider29(o, S), vis = A && A.cur && !A.cur.hidden && A.J && A.handPx && (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b);
        const w = o.w ?? Math.max(2.2, 2.4 * s), T = st.T;
        let d;
        if (vis) {
          const J = A.J, cur = A.cur, hs = (cur.rideS || s) * (A.spec.height || 1), f = cur.face || 1, side = J.view === "side";
          const px = (q) => { let v = [f * q[0] * hs, q[1] * hs]; if (cur.rideRot) v = rot29(v, cur.rideRot); return [cur.x + v[0], cur.y + v[1]]; };
          const pp = [-J.up[1], J.up[0]], dv = side ? [J.hip[0] + pp[0] * 3.8, J.hip[1] + pp[1] * 3.8 - 1] : [J.hip[0] + J.up[0] * 2, J.hip[1] + J.up[1] * 2];
          const G0 = A.handPx[0], D0 = px(dv), B0 = A.handPx[1], sway = Math.sin(t * 2.1) * 10 * s - clamp(st.vy * 0.02, -30, 30), tl = o.tail ?? 240;
          const Ee = [B0[0] + sway * 1.6, B0[1] + tl], Mq = [B0[0] + sway, B0[1] + tl * 0.55];
          d = `M${P29(T)} L${P29(G0)} L${P29(D0)} Q${P29([(D0[0] + B0[0]) / 2, Math.max(D0[1], B0[1]) + 3 * s])} ${P29(B0)} Q${P29(Mq)} ${P29(Ee)}`;
          // the descender: a small steel figure-8 along the rope at the front of the hip
          const a = Math.atan2(D0[1] - G0[1], D0[0] - G0[0]), r1 = 2.6 * hs, r2 = 1.6 * hs, c1 = [D0[0] - Math.cos(a) * r1 * 0.9, D0[1] - Math.sin(a) * r1 * 0.9];
          const ring = (c, r, k) => `M${f1(c[0] - r)},${f1(c[1])} a${f1(r)},${f1(r * k)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r * k)} 0 1,0 ${f1(-2 * r)},0 Z`;
          E.dev.setAttribute("d", `${ring(c1, r1, 1)} ${ring(c1, r1 * 0.5, 1)} ${ring(D0, r2, 1)} ${ring(D0, r2 * 0.45, 1)}`); E.dev.setAttribute("stroke-width", f2(Math.max(0.8, 0.6 * hs)));
          E.dev.setAttribute("opacity", 1);
        } else {
          // no rider (gone through the window, or none): the rope hangs free from the anchor, swaying
          const sw = Math.sin(t * 1.6) * 12, end = [st.H[0] + sw, st.H[1] + (o.tail ?? 240)];
          d = `M${P29(T)} Q${P29([(T[0] + end[0]) / 2 + sw * 0.6, (T[1] + end[1]) / 2])} ${P29(end)}`;
          E.dev.setAttribute("opacity", 0);
        }
        setD29(E.ink, d); setD29(E.core, d); setD29(E.hi, d);
        E.ink.setAttribute("stroke-width", f2(w + 1.6)); E.core.setAttribute("stroke-width", f2(w)); E.hi.setAttribute("stroke-width", f2(Math.max(0.8, w * 0.32)));
        // speed lines: the world rushing up past a fast drop
        const sp = Math.abs(st.vy), k = o.streaks === false ? 0 : clamp((sp - 280) / 900, 0, 1), span = 520 * Math.max(0.6, s);
        if (k > 0) {
          let sd = ""; const n = 12;
          for (let i = 0; i < n; i++) { const r = ((i * 0.618) % 1), x = st.H[0] + (r - 0.5) * 260 * Math.max(0.7, s) + (i % 2 ? 1 : -1) * 34 * s, ph = ((r * 7.3 + t * sp / span) % 1), y = st.H[1] + 140 * s - ph * span, len = (50 + sp * 0.1) * (0.6 + 0.4 * r) * Math.max(0.7, s); sd += `M${f1(x)},${f1(y)} L${f1(x)},${f1(y + len)} `; }
          E.streaks.setAttribute("d", sd); E.streaks.setAttribute("opacity", f3(0.55 * k)); E.streaks.setAttribute("stroke-width", f2(1.4 + 1.6 * k));
        }
      },
      seat(o, sk, t, S) {
        const st = rdState29(o, t, S), A = rdRider29(o, S), h = (A && A.spec.height) || 1, s = st.s, hs = s * h, f0 = o.face ?? (st.wall || 1);
        if (st.through > 0.3 && st.kickW && st.kickW.kick.hide !== false) return { x: NaN, y: NaN, s };
        let face = f0, pose;
        if (st.phase === "tuck") { pose = "rope_tuck"; face = st.wall; }
        else if (st.phase === "kick") { pose = "rope_kick"; face = st.wall; }
        else if (st.phase === "back") { pose = "rope_drop"; face = st.wall; }
        else if (st.braking) pose = "rope_brake";
        else {
          const q = (((st.spin % 1) + 1) % 1);
          if (q < 0.125 || q >= 0.875) pose = "rope_drop"; else if (q < 0.375) pose = "rope_drop_front"; else if (q < 0.625) { pose = "rope_drop"; face = -f0; } else pose = "rope_drop_back";
        }
        // hang along the rope (+ a small idle sway): rotate about the HIP, so the feet origin moves round it
        const r = st.ang + (st.phase === "hang" ? 2.2 * Math.sin(t * 1.7) : 0), off = rot29([0, 46 * hs], r);
        return { x: st.H[0] + off[0], y: st.H[1] + off[1], s, face, pose, rot: r, z: (o.z ?? st.H[1] + 60 * hs) };
      },
      point(E, o, name, t, S) { const st = rdState29(o, t, S); return name === "top" ? st.T : st.H; },
    };
    Object.defineProperty(OBJ.rope_drop, "run29", { value: (o, t) => keyE29(o.run, t, 0), enumerable: false });

    // ================================================================ tower_face (B1)
    // A code glass facade (the tower's glass side), drawn over the plate: { type: "tower_face", x0, x1, y0? (0), y1? (1080), view?:
    //   "front" (the face toward the camera: storeys of glass panes, the balcony fronts as bands) | "side" (edge-on: the face line at
    //   x0, the building to the right, balcony slabs + glass balustrades jutting out to the left), floor? (storey px, 150), bay? (pane
    //   px, front view, floor × 0.9), depth? (balcony depth px, side view, floor × 0.55), scroll?: [[t, px]] | { rope: "<rope_drop
    //   id>", k?: 1 } (how far the facade has slid UP: you are dropping past it), lit? (0.3 of the panes lit warm), color? (frame
    //   #2c3540), glass? (#1d3a55), slab? (#b9b8b2), balcony?: true, blown?: { floor: n (storey index counted from the top row at
    //   scroll 0), at? } (that storey black and burnt), smash?: [{ box: [x0, y0, x1, y1], at }] (panes in the box gone: a dark hole),
    //   seed? } — drawn in the back layer (behind the actors), clipped to its box.
    function tfScroll29(o, t, S) {
      const sc = o.scroll; if (sc == null) return 0;
      if (typeof sc === "number" || Array.isArray(sc)) return kv29(sc, t, 0);
      const ob = S && S.objs.find((x) => x.o.type === "rope_drop" && x.o.id === sc.rope);
      return ob ? OBJ.rope_drop.run29(ob.o, t) * (sc.k ?? 1) : 0;
    }
    OBJ.tower_face = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, x0 = o.x0 ?? 0, x1 = o.x1 ?? 1920, y0 = o.y0 ?? 0, y1 = o.y1 ?? 1080, fl = o.floor ?? 150, side = o.view === "side", dp = o.depth ?? fl * 0.55;
        const defs = el("defs", {}, E.G), cid = uid29(id, "tfc"), cx0 = side ? x0 - dp - 40 : x0;
        el("clipPath", { id: cid }, defs).appendChild(el("rect", { x: cx0, y: y0, width: x1 - cx0, height: y1 - y0 }, null));
        E.C = el("g", { "clip-path": `url(#${cid})` }, E.G);
        const col = o.color || "#2c3540", glass = side ? shade29(o.glass || "#1d3a55", 0.85) : o.glass || "#1d3a55", slab = o.slab || "#b9b8b2";
        E.gr = grad29(defs, uid29(id, "tfg"), "linearGradient", [[0, shade29(glass, 1.35), 1], [0.55, glass, 1], [1, shade29(glass, 0.7), 1]], { x1: 0, y1: 0, x2: 1, y2: 1 });
        E.litC = grad29(defs, uid29(id, "tfl"), "linearGradient", side ? [[0, "#e2b56a", 1], [0.7, "#c98f45", 1], [1, "#8f5f2e", 1]] : [[0, "#ffe2a0", 1], [0.65, "#efb45e", 1], [1, "#b9783a", 1]], { x1: 0, y1: 0, x2: 0.25, y2: 1 });
        const nR = Math.ceil((y1 - y0) / fl) + 3, bay = o.bay ?? fl * 0.9, nB = Math.ceil((x1 - x0) / bay) + 1;
        E.rows = Array.from({ length: nR }, () => {
          const R = { g: el("g", {}, E.C), panes: [] }, sh = Math.max(7, fl * 0.075), rh = side || o.balcony === false ? 0 : fl * 0.2, ph = fl - sh - rh;
          // the glass face: panes (lit warm or reflecting the night), mullions, the slab band at each floor
          for (let j = 0; j < nB; j++) {
            const x = x0 + j * bay;
            const p = el("rect", { x: x + 3, y: 3, width: bay - 6, height: ph - 4, fill: `url(#${uid29(id, "tfg")})` }, R.g);
            const rf = el("path", { d: `M${f1(x + bay * 0.18)},${f1(ph - 6)} L${f1(x + bay * 0.5)},${f1(5)} M${f1(x + bay * 0.34)},${f1(ph - 6)} L${f1(x + bay * 0.6)},${f1(ph * 0.3)}`, stroke: "#ffffff", "stroke-width": 2, opacity: 0.12 }, R.g);
            R.panes.push({ p, rf, x });
          }
          let mu = ""; for (let j = 0; j <= nB; j++) mu += `M${f1(x0 + j * bay)},0 L${f1(x0 + j * bay)},${f1(ph)} `;
          el("path", { d: mu + `M${f1(x0)},${f1(ph)} L${f1(x1)},${f1(ph)}`, stroke: col, "stroke-width": 5, fill: "none" }, R.g);
          if (rh) {
            el("rect", { x: x0, y: ph, width: x1 - x0, height: rh, fill: "#bfe0ee", opacity: 0.32 }, R.g); // glass balustrade (face on)
            el("path", { d: `M${f1(x0)},${f1(ph + 1)} L${f1(x1)},${f1(ph + 1)}`, stroke: INK, "stroke-width": 4.4 }, R.g);
            el("path", { d: `M${f1(x0)},${f1(ph + 1)} L${f1(x1)},${f1(ph + 1)}`, stroke: "#d4dadf", "stroke-width": 2.2 }, R.g);
            let po = ""; for (let j = 0; j <= nB; j++) po += `M${f1(x0 + j * bay)},${f1(ph)} L${f1(x0 + j * bay)},${f1(ph + rh)} `;
            el("path", { d: po, stroke: "#8e979e", "stroke-width": 2 }, R.g);
          }
          el("rect", { x: x0, y: fl - sh, width: x1 - x0, height: sh, fill: side ? shade29(slab, 0.82) : slab, stroke: INK, "stroke-width": 2 }, R.g);
          if (side && o.balcony !== false) { // the balconies on the face we see edge-on: slab + glass side panel + rail, jutting out past x0
            const rh2 = fl * 0.32;
            R.bal = el("g", {}, R.g);
            el("rect", { x: x0 - dp, y: fl - sh - rh2, width: dp, height: rh2, fill: "#bfe0ee", opacity: 0.38 }, R.bal);
            el("path", { d: `M${f1(x0 - dp)},${f1(fl - sh)} L${f1(x0)},${f1(fl - sh)} L${f1(x0)},${f1(fl)} L${f1(x0 - dp + 4)},${f1(fl)} Z`, fill: slab, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, R.bal);
            const rl = `M${f1(x0 - dp + 2)},${f1(fl - sh - rh2)} L${f1(x0)},${f1(fl - sh - rh2)} M${f1(x0 - dp + 3)},${f1(fl - sh - rh2)} L${f1(x0 - dp + 3)},${f1(fl - sh)}`;
            el("path", { d: rl, stroke: INK, "stroke-width": 4.6, "stroke-linecap": "round", fill: "none" }, R.bal);
            el("path", { d: rl, stroke: "#cfd5da", "stroke-width": 2.2, "stroke-linecap": "round", fill: "none" }, R.bal);
          }
          R.burn = el("path", { d: "M0,0", fill: "#0c0b0b", opacity: 0 }, R.g);
          return R;
        });
        if (side) el("path", { d: `M${f1(x0)},${f1(y0)} L${f1(x0)},${f1(y1)}`, stroke: INK, "stroke-width": 4 }, E.C); // the corner
        E.holes = (o.smash || []).map(() => el("rect", { fill: "#0b0d10", opacity: 0 }, E.C));
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const x0 = o.x0 ?? 0, x1 = o.x1 ?? 1920, y0 = o.y0 ?? 0, fl = o.floor ?? 150, sc = tfScroll29(o, t, S), base = Math.floor(sc / fl), frac = sc - base * fl;
        const lit = o.lit ?? 0.3, seed = o.seed ?? 7, side = o.view === "side";
        E.rows.forEach((R, k) => {
          const gi = base + k - 1, y = y0 + (k - 1) * fl - frac;
          R.g.setAttribute("transform", `translate(0,${f1(y)})`);
          R.panes.forEach((P, j) => { const on2 = (hash(`${seed}:${gi}:${j}`) % 1000) / 1000 < lit; P.p.setAttribute("fill", on2 ? E.litC : E.gr); P.rf.setAttribute("opacity", on2 ? 0.05 : 0.12); });
          if (R.bal && o.skip) R.bal.setAttribute("opacity", o.skip.includes(gi) ? 0 : 1);
          const B = o.blown, burnt = B && B.floor === gi && t >= (B.at ?? 0);
          if (burnt) { const sh = Math.max(7, fl * 0.075), ph = fl - sh - (side ? 0 : fl * 0.2); let d = `M${f1(side ? x0 : x0)},2`; for (let x = x0; x <= x1; x += 26) d += ` L${f1(x)},${f1(2 + (hash(`b${x}`) % 7))}`; d += ` L${f1(x1)},${f1(ph)}`; for (let x = x1; x >= x0; x -= 22) d += ` L${f1(x)},${f1(ph - (hash(`c${x}`) % 9))}`; R.burn.setAttribute("d", d + " Z"); R.burn.setAttribute("opacity", 0.96); }
          else R.burn.setAttribute("opacity", 0);
        });
        (o.smash || []).forEach((m, i) => { const b = m.box, r = E.holes[i]; r.setAttribute("x", b[0]); r.setAttribute("y", b[1]); r.setAttribute("width", b[2] - b[0]); r.setAttribute("height", b[3] - b[1]); r.setAttribute("opacity", t >= (m.at ?? 0) ? 0.94 : 0); });
      },
    };

    // ================================================================ facade_blast (B1)
    // A storey of a glass tower blowing out (the suite blast seen from the rope): { type: "facade_blast", box: [x0, y0, x1, y1] (the
    //   storey's window band on screen), at, n? (glass shards, 70), fall? (px the shards fall before they fade, 900), spread? (px/s
    //   sideways, 260), toward?: false (seen from below: the shards grow as they fall toward the camera), fire?: true (flames keep
    //   burning along the band), smoke?: true, char?: true (the band stays black and burnt), size? (fireball scale, 1), seed? } —
    //   white flash along the band, fireballs bursting out of the windows, tumbling glinting shards, lingering fire + smoke. Front.
    OBJ.facade_blast = {
      make(g, o, id) {
        toFront29(g, o);
        const b = o.box || [700, 200, 1220, 300], W = b[2] - b[0], Hb = b[3] - b[1], r = rng(hash("fb29" + (o.seed ?? 0) + id)), sz = o.size ?? 1;
        const E = { G: el("g", {}, g), b, W, Hb };
        E.char = el("path", { d: "M0,0", fill: "#0d0c0c", opacity: 0 }, E.G);
        E.fires = []; E.smokes = [];
        const nf = Math.max(1, Math.round(W / 170));
        if (o.fire !== false) for (let i = 0; i < nf; i++) { const so = { x: b[0] + (i + 0.5) * W / nf, y: b[3] - 2, w: W / nf * 0.8, h: Hb * 0.95, n: 4, grow: 0.6 }; E.fires.push({ o: so, E: OBJ.fire.make(el("g", {}, E.G), so, uid29(id, "fi" + i)), d: 0.25 + r() * 0.3 }); }
        if (o.smoke !== false) for (let i = 0; i < nf; i++) { const so = { x: b[0] + (i + 0.5) * W / nf, y: b[1] + Hb * 0.3, w: Math.min(110, W / nf * 0.55), h: Hb * 3.2, n: 6, period: 3.6, drift: 60, alpha: 0.42, color: "#34302f" }; E.smokes.push({ o: so, E: OBJ.smoke.make(el("g", {}, E.G), so, uid29(id, "sm" + i)) }); }
        E.flash = el("rect", { x: b[0] - 20, y: b[1] - 10, width: W + 40, height: Hb + 20, fill: "#fff6d8", opacity: 0 }, E.G);
        const lob = (n, col, k) => Array.from({ length: n }, () => ({ c: el("circle", { r: 1, fill: col, stroke: k === 0 ? "#6e180c" : "none", "stroke-width": 2.4, opacity: 0 }, E.G), x: b[0] + r() * W, a: -Math.PI / 2 + (r() - 0.5) * 2.4, d: (0.35 + r() * 0.7) * Hb * sz, s: (0.22 + r() * 0.36) * Hb * sz * (1 - 0.15 * k), dl: r() * 0.18, k }));
        E.lobes = [...lob(Math.round(nf * 2.2), "#b8361a", 0), ...lob(Math.round(nf * 2), "#ff8a2a", 1), ...lob(Math.round(nf * 1.4), "#ffd34a", 2), ...lob(Math.round(nf * 0.8), "#fff3c8", 3)];
        E.shards = Array.from({ length: o.n ?? 70 }, () => {
          const w = (8 + r() * 26) * sz, h = w * (0.5 + r() * 0.8), k = r();
          const d = `M${f1(-w / 2)},${f1(-h / 2)} L${f1(w * (0.2 + 0.3 * r()))},${f1(-h / 2 - h * 0.2 * r())} L${f1(w / 2)},${f1(h * (0.1 + 0.4 * r()))} L${f1(-w * 0.2)},${f1(h / 2)} Z`;
          return { p: el("path", { d, fill: "#cfe8f2", stroke: "#4f7f90", "stroke-width": 1, opacity: 0 }, E.G), x: b[0] + r() * W, y: b[1] + r() * Hb, vx: (r() - 0.5) * 2 * (o.spread ?? 260), vy: -40 - r() * 300, sp: (r() - 0.5) * 1100, dl: 0.02 + r() * 0.25, k };
        });
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const a = t - (o.at ?? 0), b = E.b, W = E.W, Hb = E.Hb;
        E.fires.forEach((F) => { F.o.at = (o.at ?? 0) + F.d; OBJ.fire.draw(F.E, F.o, t, a > F.d); });
        E.smokes.forEach((F) => { F.o.at = (o.at ?? 0) + 0.35; OBJ.smoke.draw(F.E, F.o, t, a > 0.35); });
        if (o.char !== false && a >= 0) { let d = `M${f1(b[0])},${f1(b[1] + 4)}`; for (let x = b[0]; x <= b[2]; x += 24) d += ` L${f1(x)},${f1(b[1] + (hash("u" + x) % 9))}`; d += ` L${f1(b[2])},${f1(b[3])}`; for (let x = b[2]; x >= b[0]; x -= 20) d += ` L${f1(x)},${f1(b[3] - (hash("v" + x) % 8))}`; E.char.setAttribute("d", d + " Z"); E.char.setAttribute("opacity", f3(0.96 * clamp(a / 0.08, 0, 1))); }
        else E.char.setAttribute("opacity", 0);
        E.flash.setAttribute("opacity", a >= 0 && a < 0.16 ? f3(0.9 * (1 - a / 0.16)) : 0);
        E.lobes.forEach((L, i) => {
          const u = a - L.dl; if (u < 0 || u > 1.6) { L.c.setAttribute("opacity", 0); return; }
          const grow = 1 - Math.exp(-u * 8), cool = clamp((u - 0.3) / 0.8, 0, 1), cx = L.x + Math.cos(L.a) * L.d * grow * 0.7, cy = (b[1] + b[3]) / 2 + Math.sin(L.a) * L.d * grow - Hb * 0.5 * u;
          if (L.k === 0) L.c.setAttribute("fill", cool > 0.35 ? "#4a3530" : "#b8361a");
          L.c.setAttribute("cx", f1(cx)); L.c.setAttribute("cy", f1(cy)); L.c.setAttribute("r", f1(Math.max(0.5, L.s * grow * (1 + 0.4 * u))));
          L.c.setAttribute("opacity", f3(clamp(1 - cool * (1.2 + 0.4 * L.k), 0, 1)));
        });
        const G = 1500, fall = o.fall ?? 900;
        E.shards.forEach((K) => {
          const u = a - K.dl; if (u < 0) { K.p.setAttribute("opacity", 0); return; }
          const x = K.x + K.vx * u, y = K.y + K.vy * u + 0.5 * G * u * u, ang = K.sp * u, gl = Math.abs(Math.cos(ang * D2R * 1.7 + K.k * 6));
          const sc = o.toward ? 1 + 1.6 * clamp((y - K.y) / fall, 0, 1) : 1, fade = clamp(1 - (y - K.y - fall * 0.75) / (fall * 0.25), 0, 1);
          K.p.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(ang)}) scale(${f2(sc)},${f2(sc * (0.25 + 0.75 * gl))})`);
          K.p.setAttribute("fill", gl > 0.85 ? "#ffffff" : "#bfe2ee"); K.p.setAttribute("opacity", f3(fade));
        });
      },
    };

    // ================================================================ wade (B2): one water line for everybody + the ring where each body meets it
    // { type: "wade", water?: y (THE WATER LINE in stage px: every actor / crowd member whose feet are below it is cut exactly there —
    //   no per-actor sink keys; a body climbing out rises out of it, one slipping back sinks into it, a swimmer treads with the line at
    //   the neck; an actor / crowd field `water: y` overrides the line for that one, e.g. a body nearer the camera), who?: [actor
    //   keys] (default: every actor; without `water`: every actor whose own sink has edge "water"), crowds?: true | false | [crowd
    //   indices], color? (#e9e2cf foam on brown water; clear water "#f2fbff"), alpha? (0.8), wake?: true (a V of ripples when the
    //   body moves), rings?: true (slow rings spreading out) } — a foam ellipse round the body at the line, rings spreading, a wake;
    //   each ring sorts just in front of its own body. Pair with `floodwater` (the opaque water in front of a half-sunk bus) and
    //   `plunge` (the splash when a body drops in).
    function wadeList29(o, S) {
      const L = [], wm = o.water != null;
      for (const A of S.list) { const sk = A.sink || (A.do || []).map((q) => q.sink).find((q) => q && typeof q === "object"); const ok = o.who ? o.who.includes(A.key) || o.who.includes(A.who) : wm || A.water != null || (sk && typeof sk === "object" && sk.edge === "water"); if (ok) L.push({ A, wl: A.water ?? o.water }); }
      if (o.crowds !== false) S.crowds.forEach((c, ci) => { const sk = c.C.sink; if (Array.isArray(o.crowds) ? o.crowds.includes(ci) : wm || c.C.water != null || (sk && typeof sk === "object" && sk.edge === "water")) c.m.forEach((m, mi) => L.push({ c, m, ci, mi, wl: c.C.water ?? o.water })); });
      return L;
    }
    const sinkDepth29 = (sk, t) => { if (!sk) return 0; const q = typeof sk === "number" ? { depth: sk } : sk; return q.to != null ? lerp(q.depth ?? 0, q.to, smooth(seg(t, q.at || 0, (q.at || 0) + (q.dur ?? 1)))) : q.depth ?? 0.5; };
    OBJ.wade = {
      make(g, o) { return { G: el("g", {}, g), R: null }; },
      draw(E, o, t, on, S) {
        if (!E.R) return;
        const sid = S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "");
        E.R.forEach((R) => {
          const it = R.it, F = it.A ? it.A.F : it.m.F, cur = it.A && it.A.cur;
          const tr = F.g.getAttribute("transform") || "", m = /translate\(([-\d.]+),([-\d.]+)\)(?:\s*rotate\([^)]*\))?\s*scale\(([-\d.]+),([-\d.]+)\)/.exec(tr);
          const hidden = (it.A && (!cur || cur.hidden)) || F.g.getAttribute("opacity") === "0" || !m;
          if (!on || hidden) { R.g.setAttribute("opacity", 0); return; }
          const x = +m[1], y = +m[2], s = Math.abs(+m[4]), f = Math.sign(+m[3]) || 1, h = F.spec.height || 1;
          let wy;
          if (it.wl != null) { // the shared water line: cut the body exactly there
            const dep = (y - it.wl) / (100 * h * s);
            applySink(F, dep > 0 ? { depth: Math.min(dep, 1.05), edge: "water" } : null, t, S.sinkDefs, it.A ? `${sid}a${it.A.key}`.replace(/[^a-zA-Z0-9_-]/g, "") : `${sid}c${it.ci}m${it.mi}`);
            if (dep <= 0.02 || dep >= 1) { R.g.setAttribute("opacity", 0); return; }
            wy = it.wl;
          } else { const sk = it.A ? cur && cur.sink : it.c.C.sink; if (!sk) { R.g.setAttribute("opacity", 0); return; } wy = y - sinkDepth29(sk, t) * 100 * h * s; }
          let vx = 0;
          if (it.A) { if (!it.A.ride) { const p = actorState(it.A, Math.max(0, t - 0.12), S.plate); if (Number.isFinite(p.x)) vx = (cur.x - p.x) / 0.12; } }
          else { const C = it.c.C, q = crowdState(C, it.m, crowdClock(C, Math.max(0, t - 0.12))); vx = (crowdState(C, it.m, crowdClock(C, t)).x - q.x) / 0.12; }
          const rx = 13 * s * h, ry = rx * 0.26, cx = x + f * 1.2 * s;
          let wk30 = 1; if (M30E(S)) for (const q of S.objs) if (q.o.type === "fuel_sheet" && q.E && q.E.rows30) for (const dy of [0, 24, 48]) { const ti = OBJ.fuel_sheet.ignAt(q.o, cx, wy + dy); if (ti != null && t > ti) wk30 = Math.min(wk30, 1 - smooth(clamp((t - ti) / 0.35, 0, 1))); } // motion 30: no foam / ripple rings on burning water
          if (wk30 <= 0.01) { R.g.setAttribute("opacity", 0); return; }
          R.g.setAttribute("opacity", f3((o.alpha ?? 0.8) * wk30)); R.o.z =(it.A && cur && cur.z != null ? cur.z : y) + 0.6;
          R.ring.setAttribute("d", `M${f1(cx - rx)},${f1(wy)} a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0 Z`);
          R.ring.setAttribute("stroke-width", f2(Math.max(1.4, 2.2 * s)));
          R.rr.forEach((p, k) => { if (o.rings === false) { p.setAttribute("opacity", 0); return; } const u = ((t * 0.55 + k * 0.5 + R.ph) % 1), r2 = rx * (1.15 + 1.6 * u); setD29(p, `M${f1(cx - r2)},${f1(wy)} a${f1(r2)},${f1(r2 * 0.26)} 0 1,0 ${f1(2 * r2)},0 a${f1(r2)},${f1(r2 * 0.26)} 0 1,0 ${f1(-2 * r2)},0 Z`); p.setAttribute("opacity", f3((1 - u) * 0.7)); });
          if (o.wake !== false && Math.abs(vx) > 18) { const d = Math.sign(vx), k = clamp(Math.abs(vx) / 140, 0, 1), L0 = rx * (1.4 + 2.2 * k); setD29(R.wake, `M${f1(cx + d * rx * 0.9)},${f1(wy)} L${f1(cx - d * L0)},${f1(wy - ry * 1.5 * k)} M${f1(cx + d * rx * 0.9)},${f1(wy)} L${f1(cx - d * L0)},${f1(wy + ry * 2.2 * k)}`); R.wake.setAttribute("opacity", f3(0.75 * k)); R.wake.setAttribute("stroke-width", f2(Math.max(1.2, 1.8 * s))); }
          else R.wake.setAttribute("opacity", 0);
        });
      },
    };
    function wadeMount29(S, ob) {
      const o = ob.o, col = o.color || "#e9e2cf";
      ob.E.R = wadeList29(o, S).map((it, i) => {
        const Lr = layer29(S, 0), g = el("g", { opacity: 0 }, Lr.g);
        return { it, g, o: Lr.o, ph: ((i * 0.618) % 1), ring: el("path", { d: "M0,0", fill: "none", stroke: col }, g), rr: [0, 1].map(() => el("path", { d: "M0,0", fill: "none", stroke: col, "stroke-width": 1.3 }, g)), wake: pth29(g, { stroke: col, opacity: 0 }) };
      });
    }

    // ================================================================ floodwater (B2): an opaque water band in front of things
    // { type: "floodwater", y (the surface), x0? (0), x1? (1920), y1? (1080: the bottom), color? (#6b5233 brown flood; "#2c3a3a"
    //   black water), alpha? (1), z? (its draw depth: things whose feet / ground y is above z are hidden below the surface — a
    //   half-sunk bus; default y1), ripples?: true, sheen?: true } — hides the lower part of code objects behind it (a bus, a car,
    //   a shop front); people IN the water use `sink: { depth, edge: "water" }` + `wade` instead.
    OBJ.floodwater = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, defs = el("defs", {}, E.G), c = o.color || "#6b5233";
        const gid = uid29(id, "fw"); E.fill = grad29(defs, gid, "linearGradient", [[0, shade29(c, 1.22), 1], [0.08, c, 1], [1, shade29(c, 0.72), 1]], { x1: 0, y1: 0, x2: 0, y2: 1 });
        E.body = el("rect", { fill: E.fill, opacity: o.alpha ?? 1 }, E.G);
        E.edge = pth29(E.G, { stroke: shade29(c, 1.55), "stroke-width": 2.4, opacity: 0.9 });
        E.rip = pth29(E.G, { stroke: shade29(c, 1.35), "stroke-width": 1.6, opacity: 0.6 });
        return E;
      },
      draw(E, o, t, on, S) {
        adopt29(E, o, S);
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const x0 = o.x0 ?? 0, x1 = o.x1 ?? 1920, y = o.y ?? 760, y1 = o.y1 ?? 1080;
        o._z = o.z ?? y1;
        E.body.setAttribute("x", x0); E.body.setAttribute("y", f1(y)); E.body.setAttribute("width", x1 - x0); E.body.setAttribute("height", f1(y1 - y));
        let d = `M${f1(x0)},${f1(y)}`; for (let x = x0; x <= x1; x += 24) d += ` L${f1(x)},${f1(y + 1.6 * Math.sin(x * 0.05 + t * 2.2))}`; setD29(E.edge, d);
        if (o.ripples !== false) { let r = ""; for (let i = 0; i < 26; i++) { const yy = y + 8 + ((i * 0.37) % 1) * (y1 - y - 10), w = 30 + ((i * 0.61) % 1) * 90, xx = x0 + (((i * 0.713) + t * 0.02 * (1 + (i % 3))) % 1) * (x1 - x0); r += `M${f1(xx)},${f1(yy)} q${f1(w / 4)},-3 ${f1(w / 2)},0 q${f1(w / 4)},3 ${f1(w / 2)},0 `; } setD29(E.rip, r); }
      },
    };

    // ================================================================ float_debris (B2): things floating on flood water
    // { type: "float_debris", items: [{ kind: "bin"|"suitcase"|"sign"|"crate"|"tyre"|"bag"|"plank"|"ball", x, y (the water line),
    //   s? (scale, 1 ≈ a figure's units at the plate scale), color?, drift? (px/s, + = right), rot? (deg), spin? (deg/s), at? }],
    //   s? (scale for all), drift? (px/s for all, 12), bob? (px, 4), color? } — each bobs, rocks and drifts, the part below the water
    //   line hidden, a ring round it. Shop signs are plain coloured boards (NO text).
    const DEBRIS29 = {
      bin: (g, c) => { el("path", { d: "M-9,-30 L9,-30 L7.5,0 L-7.5,0 Z", fill: c || "#2f5a3a", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, g); el("path", { d: "M-10.5,-30 L10.5,-30 L10.5,-34 L-10.5,-34 Z", fill: shade29(c || "#2f5a3a", 0.8), stroke: INK, "stroke-width": 1.6 }, g); },
      suitcase: (g, c) => { el("rect", { x: -16, y: -22, width: 32, height: 22, rx: 3, fill: c || "#8a2f3a", stroke: INK, "stroke-width": 1.6 }, g); el("path", { d: "M-5,-22 L-5,-26 L5,-26 L5,-22", fill: "none", stroke: INK, "stroke-width": 1.8 }, g); el("path", { d: "M-8,-20 L-8,-2 M8,-20 L8,-2", stroke: shade29(c || "#8a2f3a", 0.7), "stroke-width": 1.4 }, g); },
      sign: (g, c) => { el("rect", { x: -34, y: -14, width: 68, height: 14, rx: 1.5, fill: c || "#d8a23a", stroke: INK, "stroke-width": 1.6 }, g); el("rect", { x: -30, y: -11, width: 60, height: 8, fill: "none", stroke: shade29(c || "#d8a23a", 0.7), "stroke-width": 1.2 }, g); },
      crate: (g, c) => { el("rect", { x: -14, y: -16, width: 28, height: 16, fill: c || "#a8794a", stroke: INK, "stroke-width": 1.6 }, g); el("path", { d: "M-14,-8 L14,-8 M-5,-16 L-5,0 M5,-16 L5,0", stroke: shade29(c || "#a8794a", 0.7), "stroke-width": 1.2 }, g); },
      tyre: (g) => { el("ellipse", { cx: 0, cy: -2, rx: 16, ry: 5, fill: "#1d1e20", stroke: INK, "stroke-width": 1.6 }, g); el("ellipse", { cx: 0, cy: -2.6, rx: 8, ry: 2.4, fill: "#5b4a35" }, g); },
      bag: (g, c) => { el("path", { d: "M-12,0 C-14,-10 -8,-16 0,-16 C8,-16 14,-10 12,0 Z M-3,-16 L-1,-21 L3,-20 L2,-16", fill: c || "#1e1f22", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, g); el("path", { d: "M-6,-11 C-4,-13 -1,-13.6 2,-13", stroke: "#5a5e66", "stroke-width": 1, fill: "none" }, g); },
      plank: (g, c) => { el("rect", { x: -38, y: -5, width: 76, height: 5, fill: c || "#9a7a52", stroke: INK, "stroke-width": 1.4 }, g); },
      ball: (g, c) => { el("circle", { cx: 0, cy: -6, r: 8, fill: c || "#e8e2d4", stroke: INK, "stroke-width": 1.4 }, g); el("path", { d: "M-8,-6 C-3,-3 3,-3 8,-6", stroke: "#c9463a", "stroke-width": 1.4, fill: "none" }, g); },
    };
    OBJ.float_debris = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), it: [] }, defs = el("defs", {}, E.G);
        (o.items || []).forEach((it, i) => {
          const cid = uid29(id, "fd" + i), cr = el("rect", { x: -4000, y: -4000, width: 8000, height: 4000 }, el("clipPath", { id: cid, clipPathUnits: "userSpaceOnUse" }, defs));
          const C = el("g", { "clip-path": `url(#${cid})` }, E.G), body = el("g", {}, C);
          (DEBRIS29[it.kind] || DEBRIS29.crate)(body, it.color || o.color);
          E.it.push({ it, cr, body, ring: el("ellipse", { fill: "none", stroke: o.foam || "#e3dac6", "stroke-width": 1.6, opacity: 0.7 }, E.G), ph: (i * 1.37) % 6.28 });
        });
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        E.it.forEach((I) => {
          const it = I.it, s = (it.s ?? o.s ?? (S ? scaleAt(S.plate, it.y) : 1)), dr = it.drift ?? o.drift ?? 12, tt = Math.max(0, t - (it.at ?? 0));
          const x = it.x + dr * tt, bob = (o.bob ?? 4) * Math.sin(t * 1.9 + I.ph), y = it.y + bob * 0.5, rk = (it.rot ?? 0) + 6 * Math.sin(t * 1.3 + I.ph) + (it.spin ?? 0) * tt, sink = 4 * s;
          I.body.setAttribute("transform", `translate(${f1(x)},${f1(y + sink)}) rotate(${f1(rk)}) scale(${f3(s)})`);
          I.cr.setAttribute("y", f1(it.y - 4000)); I.cr.setAttribute("height", 4000 + bob * 0.3);
          I.ring.setAttribute("cx", f1(x)); I.ring.setAttribute("cy", f1(it.y)); I.ring.setAttribute("rx", f1(22 * s + 3 * Math.sin(t * 2 + I.ph))); I.ring.setAttribute("ry", f1(5 * s));
        });
      },
    };

    // ================================================================ underwater (B2)
    // { type: "underwater", color? (#123228), alpha? (0.55: the murk over the plate), haze? (0.16: a little murk over the figures),
    //   surface?: y (the bright rippling underside of the surface; omit when it is off frame), shafts? (5 light shafts from the
    //   surface, swaying), particles? (60 drifting specks), bubbles?: true | [actor keys] (a wobbling stream from each mouth),
    //   rate? (bubbles/s, 2.2), burst?: [[actor, t], …] (a big cough of bubbles: "your lungs burn"), at, until } — dark, murky, green
    //   brown; light from above; no gore.
    OBJ.underwater = {
      make(g, o, id) {
        const S = o._stage, E = { B: el("g", {}, g) }, defs = el("defs", {}, E.B), c = o.color || "#123228";
        E.F = el("g", {}, S && S.front ? S.front : g);
        E.tint = el("rect", { x: -400, y: -400, width: 2720, height: 1880, fill: c, opacity: o.alpha ?? 0.55 }, E.B);
        const sg = grad29(defs, uid29(id, "sh"), "linearGradient", [[0, "#cfe8c8", 0.42], [1, "#cfe8c8", 0]], { x1: 0, y1: 0, x2: 0, y2: 1 });
        E.shafts = Array.from({ length: o.shafts ?? 5 }, (_, i) => ({ p: el("path", { d: "M0,0", fill: sg, opacity: 0.5 }, E.B), x: 120 + ((i * 0.618) % 1) * 1680, w: 70 + ((i * 0.37) % 1) * 120, ph: i * 1.7 }));
        E.surf = pth29(E.B, { stroke: "#d8efd6", "stroke-width": 3, opacity: 0 }); E.surf2 = pth29(E.B, { stroke: "#9fcfb0", "stroke-width": 6, opacity: 0 });
        E.haze = el("rect", { x: -400, y: -400, width: 2720, height: 1880, fill: c, opacity: o.haze ?? 0.16 }, E.F);
        E.parts = pth29(E.F, { stroke: "#b9cdb0", "stroke-width": 2.6, opacity: 0.55 });
        E.bub = el("path", { d: "M0,0", fill: "none", stroke: "#e6f6ee", "stroke-width": 1.6, opacity: 0.9 }, E.F);
        E.bubHi = el("path", { d: "M0,0", fill: "#ffffff", opacity: 0.8 }, E.F);
        return E;
      },
      draw(E, o, t, on, S) {
        [E.B, E.F].forEach((x) => x.setAttribute("opacity", on ? 1 : 0)); if (!on) return;
        E.shafts.forEach((Sh) => { const top = o.surface ?? -40, sw = Math.sin(t * 0.35 + Sh.ph) * 60, x = Sh.x + sw, w = Sh.w * (0.85 + 0.15 * Math.sin(t * 0.8 + Sh.ph)), L = 1100; setD29(Sh.p, `M${f1(x - w / 2)},${f1(top)} L${f1(x + w / 2)},${f1(top)} L${f1(x + w * 1.4 + 160)},${f1(top + L)} L${f1(x + 160 - w * 0.6)},${f1(top + L)} Z`); Sh.p.setAttribute("opacity", f3(0.35 + 0.15 * Math.sin(t * 0.9 + Sh.ph * 2))); });
        if (o.surface != null) { let d = `M-200,${f1(o.surface)}`; for (let x = -200; x <= 2120; x += 30) d += ` L${x},${f1(o.surface + 5 * Math.sin(x * 0.02 + t * 1.6) + 3 * Math.sin(x * 0.051 - t * 2.3))}`; setD29(E.surf, d); setD29(E.surf2, d); E.surf.setAttribute("opacity", 0.85); E.surf2.setAttribute("opacity", 0.4); }
        let pd = ""; const np = o.particles ?? 60;
        for (let i = 0; i < np; i++) { const r1 = (i * 0.618) % 1, r2 = (i * 0.377) % 1, x = ((r1 * 1920 + t * (6 + 10 * r2)) % 2000) - 40, y = ((r2 * 1080 - t * (3 + 6 * r1) + 2000) % 1120) - 20; pd += `M${f1(x)},${f1(y)} l0.1,0.1 `; }
        setD29(E.parts, pd);
        const who = o.bubbles === false ? [] : Array.isArray(o.bubbles) ? o.bubbles : S.list.filter((A) => A.spec.kind !== "zombie").map((A) => A.key);
        let bd = "", hd = ""; const rate = o.rate ?? 2.2, life = 2.4;
        const addB = (m, tb, i, big) => { const age = t - tb; if (age < 0 || age > life) return; const r = (big ? 4 + (i % 3) * 2 : 1.6 + (i % 4) * 0.9) * (1 + age * 0.35), x = m[0] + Math.sin(age * 7 + i * 1.3) * (3 + age * 4) + (i % 2 ? 2 : -2) * age * 3, y = m[1] - age * (90 + 30 * (i % 3)) - age * age * 40; if (o.surface != null && y < o.surface) return; bd += `M${f1(x - r)},${f1(y)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z `; hd += `M${f1(x - r * 0.35)},${f1(y - r * 0.45)} a${f1(r * 0.25)},${f1(r * 0.25)} 0 1,0 0.1,0 Z `; };
        for (const k of who) {
          const m = bodyPx29(S, k, "mouth"); if (!m) continue;
          const n = Math.ceil(life * rate) + 1, c0 = Math.floor(t * rate);
          for (let j = 0; j < n; j++) { const c = c0 - j, tb = c / rate + ((hash(k + c) % 100) / 100) * 0.3 / rate; addB(m, tb, c & 7, false); }
        }
        for (const [k, tb0] of o.burst || []) { const m = bodyPx29(S, k, "mouth"); if (!m) continue; for (let i = 0; i < 14; i++) addB([m[0] + (i % 5 - 2) * 3, m[1]], tb0 + i * 0.04, i, true); }
        setD29(E.bub, bd); setD29(E.bubHi, hd);
      },
    };

    // ================================================================ grille (B2): a steel grille across the underpass (+ cloth caught on it)
    // { type: "grille", box: [x0, y0, x1, y1], bars? (9 vertical), rails? (3 horizontal), color? (#59606a), rust? (#7a4a2a),
    //   snag?: { actor, at (caught), cut? (t: the cloth is cut — the jacket stays on the bar), bar? (x of the bar it hooks), point?
    //   ("back"), color? (the cloth; default the actor's jacket colour) } } — the bars (round, highlighted), rails, bolts, a little
    //   rust; the snag = a stretched twist of cloth from the bar to the actor's back, after `cut` a limp jacket hanging on the bar,
    //   swaying. Swap the actor to a no-jacket variant at `cut` (two actor copies: hide / show).
    OBJ.grille = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, b = o.box || [1300, 120, 1700, 960], nb = o.bars ?? 9, nr = o.rails ?? 3, col = o.color || "#59606a";
        let bars = "", rails = "", bolts = "";
        for (let i = 0; i < nb; i++) { const x = lerp(b[0], b[2], (i + 0.5) / nb); bars += `M${f1(x)},${f1(b[1])} L${f1(x)},${f1(b[3])} `; }
        for (let j = 0; j < nr; j++) { const y = lerp(b[1], b[3], (j + 0.5) / nr); rails += `M${f1(b[0])},${f1(y)} L${f1(b[2])},${f1(y)} `; for (let i = 0; i < nb; i++) { const x = lerp(b[0], b[2], (i + 0.5) / nb); bolts += `M${f1(x - 3)},${f1(y)} a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 Z `; } }
        const frame = `M${f1(b[0])},${f1(b[1])} L${f1(b[2])},${f1(b[1])} L${f1(b[2])},${f1(b[3])} L${f1(b[0])},${f1(b[3])} Z`;
        el("path", { d: rails + frame, fill: "none", stroke: INK, "stroke-width": 14, "stroke-linejoin": "round" }, E.G);
        el("path", { d: rails + frame, fill: "none", stroke: col, "stroke-width": 9, "stroke-linejoin": "round" }, E.G);
        el("path", { d: bars, fill: "none", stroke: INK, "stroke-width": 11, "stroke-linecap": "butt" }, E.G);
        el("path", { d: bars, fill: "none", stroke: col, "stroke-width": 6.5 }, E.G);
        el("path", { d: bars, fill: "none", stroke: shade29(col, 1.6), "stroke-width": 1.6, transform: "translate(-1.6,0)", opacity: 0.8 }, E.G);
        el("path", { d: bolts, fill: shade29(col, 0.8), stroke: INK, "stroke-width": 1.2 }, E.G);
        if (o.rust !== false) { let rd = ""; const r = rng(hash("gr29" + id)); for (let i = 0; i < 18; i++) { const x = lerp(b[0], b[2], r()), y = lerp(b[1], b[3], r()); rd += `M${f1(x)},${f1(y)} l${f1(2 + r() * 3)},${f1(6 + r() * 14)} `; } el("path", { d: rd, stroke: o.rust || "#7a4a2a", "stroke-width": 2.4, opacity: 0.65, fill: "none" }, E.G); }
        if (o.snag) { const S = o._stage; E.sn = el("g", {}, S && S.front ? S.front : g); E.cloth = el("path", { d: "M0,0", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.sn); E.fold = pth29(E.sn, { stroke: "#c9d6ea", "stroke-width": 1.6, opacity: 0.55 }); }
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (E.sn) E.sn.setAttribute("opacity", 0);
        if (!on || !o.snag) return;
        const N = o.snag, A = S.actors[N.actor]; if (!A || t < (N.at ?? 0)) return;
        const b = o.box || [1300, 120, 1700, 960], nb = o.bars ?? 9, jc = ((A.spec.body || []).find((q) => q.type === "jacket") || {}).color, col = N.color || jc || "#1d2740";
        let bx = N.bar; if (bx == null) { const p0 = bodyPx29(S, N.actor, N.point || "back", N.at) || [b[0], (b[1] + b[3]) / 2]; let best = b[0], bd = 1e9; for (let i = 0; i < nb; i++) { const x = lerp(b[0], b[2], (i + 0.5) / nb); if (Math.abs(x - p0[0]) < bd) { bd = Math.abs(x - p0[0]); best = x; } } bx = best; }
        const hookY = (bodyPx29(S, N.actor, N.point || "back", N.at) || [0, (b[1] + b[3]) / 2])[1];
        E.sn.setAttribute("opacity", 1); E.cloth.setAttribute("fill", col);
        if (N.cut == null || t < N.cut) {
          const p = bodyPx29(S, N.actor, N.point || "back"); if (!p) { E.sn.setAttribute("opacity", 0); return; }
          const s = (A.cur.rideS || A.cur.sNow || 1), w = 12 * s, k = [bx, hookY], dx = p[0] - k[0], dy = p[1] - k[1], L = Math.hypot(dx, dy) || 1, n = [-dy / L * w, dx / L * w], m = [(k[0] + p[0]) / 2 + Math.sin(t * 9) * 2, (k[1] + p[1]) / 2];
          setD29(E.cloth, `M${P29([k[0] - 4, k[1] - 6])} Q${P29([m[0] + n[0] * 0.3, m[1] + n[1] * 0.3])} ${P29([p[0] + n[0], p[1] + n[1]])} L${P29([p[0] - n[0], p[1] - n[1]])} Q${P29([m[0] - n[0] * 0.3, m[1] - n[1] * 0.3])} ${P29([k[0] + 4, k[1] + 6])} Z`);
          setD29(E.fold, `M${P29(k)} Q${P29(m)} ${P29(p)}`);
        } else {
          // the jacket left on the bar: limp, two sleeves hanging, swaying in the murk
          const s = (A.cur && (A.cur.rideS || A.cur.sNow)) || 1, sw = Math.sin((t - N.cut) * 1.3) * 6 * s, x = bx, y = hookY, W = 13 * s, Hh = 30 * s;
          setD29(E.cloth, `M${f1(x - 3)},${f1(y - 4)} L${f1(x + 3)},${f1(y - 4)} L${f1(x + W + sw)},${f1(y + 4)} L${f1(x + W * 0.9 + sw * 1.4)},${f1(y + Hh)} L${f1(x + W * 0.3 + sw * 1.5)},${f1(y + Hh * 0.92)} L${f1(x - W * 0.3 + sw * 1.5)},${f1(y + Hh)} L${f1(x - W * 0.9 + sw * 1.3)},${f1(y + Hh * 0.95)} L${f1(x - W + sw)},${f1(y + 4)} Z`);
          setD29(E.fold, `M${f1(x)},${f1(y)} L${f1(x + sw * 1.4)},${f1(y + Hh * 0.9)}`);
        }
      },
    };

    // ================================================================ stair_core (B3): the service stair cut open — the Day 30 mass kill
    // { type: "stair_core", id, x0, x1 (the shaft's inner walls), y0 (the floor line of landing 0, the lowest shown), storey? (px floor
    //   to floor, 220), levels? (5: landings 0 … levels, one flight per storey, zig-zagging), start? ("left": the side of landing 0),
    //   landing? (px, 0.2 × the width), slab? (px, storey × 0.075), risers? (16), wall? (px, 46), s? (figure scale px/unit; default
    //   storey ÷ 171: a 3 m storey), color? (#a29d95 concrete), back? (#5d5a56), rail? (#3b4046), door? (#6c7177), doors?: true,
    //   lamps?: true, below?: true (one more flight going down out of the frame), above?: true,
    //   drop?: { at, from (the landing that stays below), to (the landing that stays above): flights from … to−1 and the landings
    //   between break into slabs and fall, slabs? (3 per flight), blast?: [x, y] (the charge: an explosion there at `at`), pile? (y
    //   the rubble comes to rest on; default landing `from`'s floor), dust? (s the cloud hangs, 7), size? (dust scale, 1) }, seed? }
    //   The dead ON the stair: a crowd with `on: "<core id>"` + `flights?: [i, …]` (default all) + `u?: [0.04, 0.72]` (the part of
    //   each flight they stand on) + `climb?` (px/s up the stair: they shamble up and turn at each landing) — the core places and
    //   draws them (the crowd's own area / go are ignored). On a falling flight they fall with their slab, tumble off and vanish into
    //   the dust. Actors: `ride: "<id>", seat: "f<i>:<u>"` (flight i at u, facing up it; rideFace -1 = down) or "l<i>:<u>" (landing i,
    //   u 0 = the wall … 1 = the stair edge). Layers: the core is drawn behind the figures; the dust in front.
    function scGeo29(o) {
      const x0 = o.x0 ?? 560, x1 = o.x1 ?? 1360, W = x1 - x0, H = o.storey ?? 220, lv = o.levels ?? 5, lw = o.landing ?? W * 0.2, sl = o.slab ?? H * 0.075;
      const y0 = o.y0 ?? 1000, nR = o.risers ?? 16, s = o.s ?? H / 171, st0 = o.start === "right" ? 1 : 0;
      const sideOf = (i) => (((i + st0) % 2) + 2) % 2 === 0 ? -1 : 1; // -1 = the landing is on the left wall
      const yL = (i) => y0 - i * H, edge = (i) => (sideOf(i) < 0 ? x0 + lw : x1 - lw);
      const fl = (i) => ({ xa: edge(i), ya: yL(i), xb: edge(i + 1), yb: yL(i + 1) });
      return { x0, x1, W, H, lv, lw, sl, y0, nR, s, sideOf, yL, edge, fl };
    }
    // the feet on flight i at u (snapped to a tread), facing up it
    function scFeet29(G, i, u) {
      const F = G.fl(i), k = clamp(Math.floor(u * G.nR), 0, G.nR - 1), run = (F.xb - F.xa) / G.nR, rise = G.H / G.nR;
      return { x: F.xa + (k + 0.5) * run, y: F.ya - (k + 1) * rise + 0.5, face: F.xb > F.xa ? 1 : -1 };
    }
    // the pieces that fall (flights from … to−1 cut into `slabs`, landings between): polygon points + centroid + timing
    function scPieces29(o, G) {
      if (o._pc29) return o._pc29;
      const D = o.drop; if (!D) return (o._pc29 = []);
      const r = rng(hash("sc29" + (o.seed ?? 0) + (o.id || ""))), np = D.slabs ?? 3, pc = [], rise = G.H / G.nR, th = G.sl * 1.25, s = G.s;
      const blastY = D.blast ? D.blast[1] : G.yL(Math.round((D.from + D.to) / 2));
      const g = 9.8 * MU29 * s, pileY = D.pile ?? G.yL(D.from);
      for (let i = D.from; i < D.to; i++) {
        const F = G.fl(i), dir = Math.sign(F.xb - F.xa);
        for (let j = 0; j < np; j++) {
          const k0 = Math.round(j * G.nR / np), k1 = Math.round((j + 1) * G.nR / np), run = (F.xb - F.xa) / G.nR, pts = [];
          pts.push([F.xa + k0 * run, F.ya - k0 * rise + th + 3 * (r() - 0.5)]);
          for (let k = k0; k < k1; k++) { pts.push([F.xa + k * run, F.ya - (k + 1) * rise]); pts.push([F.xa + (k + 1) * run, F.ya - (k + 1) * rise]); }
          pts.push([F.xa + k1 * run + dir * 2, F.ya - k1 * rise + th * 0.4]);
          for (let q = 3; q >= 1; q--) { const u = q / 4; pts.push([lerp(F.xa + k0 * run, F.xa + k1 * run, u) + (r() - 0.5) * 3, lerp(F.ya - k0 * rise, F.ya - k1 * rise, u) + th + (r() - 0.5) * 6]); }
          const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
          pc.push({ kind: "f", i, u0: k0 / G.nR, u1: k1 / G.nR, pts, c, rail: true });
        }
      }
      for (let i = D.from + 1; i < D.to; i++) {
        const sd = G.sideOf(i), xw = sd < 0 ? G.x0 : G.x1, xe = G.edge(i), y = G.yL(i), pts = [[xw, y], [xe, y], [xe + sd * 3, y + G.sl], [xw, y + G.sl + 2]];
        pc.push({ kind: "l", i, pts, c: [(xw + xe) / 2, y + G.sl / 2] });
      }
      // release order: the slabs nearest the charge go first; then fall with gravity, turning, onto the rubble pile
      const order = pc.map((p, k) => k).sort((a, b) => Math.abs(pc[a].c[1] - blastY) - Math.abs(pc[b].c[1] - blastY));
      order.forEach((k, n) => { const p = pc[k]; p.d = 0.06 + Math.abs(p.c[1] - blastY) / G.H * 0.16 + r() * 0.08; p.vx = ((G.x0 + G.x1) / 2 - p.c[0]) * 0.12 + (r() - 0.5) * 50; p.w = (r() - 0.5) * 260; p.g = g; });
      const byLand = pc.map((p, k) => ({ k, tl: p.d + Math.sqrt(Math.max(0, 2 * (pileY - p.c[1])) / g) })).sort((a, b) => a.tl - b.tl);
      byLand.forEach((q, n) => { const p = pc[q.k]; p.restY = pileY - G.sl * 0.6 - n * G.sl * 0.42 - (r() * G.sl * 0.5); p.restR = (r() - 0.5) * 50; p.tl = p.d + Math.sqrt(Math.max(1, 2 * (p.restY - p.c[1])) / g); });
      return (o._pc29 = pc);
    }
    // a piece's rigid motion at shot time t: { c (centre now), r (deg) }
    function scPieceAt29(o, p, t) {
      const D = o.drop, tau = t - (D.at ?? 0) - p.d;
      if (tau < 0) { const sh = t >= (D.at ?? 0) ? 1.6 * Math.sin(t * 61 + p.c[0]) : 0; return { c: [p.c[0] + sh, p.c[1]], r: 0, tau }; }
      const tl = p.tl - p.d;
      if (tau < tl) return { c: [p.c[0] + p.vx * tau, Math.min(p.restY, p.c[1] + 0.5 * p.g * tau * tau)], r: lerp(0, p.restR, tau / tl) + p.w * 0.05 * Math.sin(tau * 3), tau };
      const q = tau - tl;
      return { c: [p.c[0] + p.vx * tl, p.restY - 12 * Math.exp(-7 * q) * Math.abs(Math.sin(11 * q))], r: p.restR + 4 * Math.exp(-6 * q) * Math.sin(14 * q), tau };
    }
    const scMove29 = (pc, P, q) => { const v = rot29([q[0] - pc.c[0], q[1] - pc.c[1]], P.r); return [P.c[0] + v[0], P.c[1] + v[1]]; };
    // which piece carries a point on flight i at u / on landing i (null = it stays)
    function scCarrier29(o, G, kind, i, u) {
      const pc = scPieces29(o, G);
      return pc.find((p) => p.kind === kind && p.i === i && (kind === "l" || (u >= p.u0 - 1e-6 && u <= p.u1 + 1e-6))) || null;
    }
    // bound crowd: the members' path parameter v (flight index + u) at time t
    function scMember29(o, G, C, j, n, t) {
      const fls = C.flights || Array.from({ length: G.lv }, (_, i) => i), nf = fls.length, [ua, ub] = C.u || [0.04, 0.72];
      const per = Math.ceil(n / nf), q = Math.floor(j / nf), fi = fls[j % nf], jit = ((hash(`${C.seed ?? 0}:${j}`) % 1000) / 1000 - 0.5) * 0.5;
      let v = fi + ua + (ub - ua) * clamp((q + 0.5 + jit) / per, 0, 1);
      if (C.climb) { const F = G.fl(fi), v0 = v; v += (C.climb * Math.max(0, t - (C.climbAt ?? 0))) / Math.abs(F.xb - F.xa); v = Math.min(v, G.lv - 0.02);
        const D = o.drop; if (D && v0 < D.from && v >= D.from - 0.04) { const tA = (D.at ?? 0) + 0.1, vA = Math.min(v0 + (C.climb * Math.max(0, tA - (C.climbAt ?? 0))) / Math.abs(F.xb - F.xa), G.lv - 0.02); if (t >= tA && vA < D.from) v = Math.min(v, D.from - 0.05 - ((hash(`b${j}`) % 100) / 100) * 0.25); } }
      return v;
    }
    OBJ.stair_core = {
      make(g, o, id) {
        const G = scGeo29(o), E = { G: el("g", {}, g), id }, defs = el("defs", {}, E.G), r = rng(hash("scm" + (o.seed ?? 0)));
        const conc = o.color || "#a29d95", back = o.back || "#5d5a56", rail = o.rail || "#3b4046", door = o.door || "#6c7177";
        const yTop = G.yL(G.lv) - G.H * 1.2, yBot = G.y0 + G.H * 1.3;
        // back wall (formwork lines) + the cut side walls with the floor slabs through them
        el("rect", { x: G.x0, y: yTop, width: G.W, height: yBot - yTop, fill: back }, E.G);
        let fw = ""; for (let y = yTop; y < yBot; y += G.H / 5) fw += `M${f1(G.x0)},${f1(y)} L${f1(G.x1)},${f1(y)} `; for (let x = G.x0 + G.W / 7; x < G.x1; x += G.W / 7) fw += `M${f1(x)},${f1(yTop)} L${f1(x)},${f1(yBot)} `;
        el("path", { d: fw, stroke: shade29(back, 0.82), "stroke-width": 1.4, fill: "none", opacity: 0.6 }, E.G);
        const wl = o.wall ?? 46;
        for (const xw of [G.x0 - wl, G.x1]) { el("rect", { x: xw, y: yTop, width: wl, height: yBot - yTop, fill: shade29(conc, 0.86), stroke: INK, "stroke-width": 3 }, E.G); let h = ""; for (let y = yTop + 10; y < yBot; y += 26) h += `M${f1(xw + 4)},${f1(y + 14)} L${f1(xw + wl - 4)},${f1(y)} `; el("path", { d: h, stroke: shade29(conc, 0.68), "stroke-width": 1.4, fill: "none" }, E.G); }
        const lvMin = o.below === false ? 0 : -1, lvMax = o.above === false ? G.lv : G.lv + 1;
        for (let i = lvMin; i <= lvMax; i++) for (const xw of [G.x0 - wl, G.x1]) el("rect", { x: xw - 2, y: G.yL(i), width: wl + 4, height: G.sl, fill: conc, stroke: INK, "stroke-width": 2 }, E.G);
        // doors + lamps on the back wall over each landing (plain steel doors: no numbers)
        const lamp = grad29(defs, uid29(id, "lp"), "radialGradient", [[0, "#ffe9b0", 0.8], [1, "#ffe9b0", 0]]);
        for (let i = lvMin; i <= lvMax; i++) {
          const sd = G.sideOf(i), xc = sd < 0 ? G.x0 + G.lw * 0.5 : G.x1 - G.lw * 0.5, dw = Math.min(G.lw * 0.66, 64 * G.s), dh = 120 * G.s, y = G.yL(i);
          if (o.doors !== false) { el("rect", { x: xc - dw / 2 - 4, y: y - dh - 4, width: dw + 8, height: dh + 4, fill: shade29(door, 0.6), stroke: INK, "stroke-width": 2.2 }, E.G); el("rect", { x: xc - dw / 2, y: y - dh, width: dw, height: dh, fill: door, stroke: INK, "stroke-width": 1.6 }, E.G); el("path", { d: `M${f1(xc - dw * 0.38)},${f1(y - dh * 0.48)} L${f1(xc + dw * 0.3)},${f1(y - dh * 0.48)}`, stroke: "#c3c7cb", "stroke-width": 3, "stroke-linecap": "round" }, E.G); }
          if (o.lamps !== false) { el("ellipse", { cx: xc, cy: y - dh - 22 * G.s, rx: 34 * G.s, ry: 22 * G.s, fill: lamp }, E.G); el("rect", { x: xc - 7 * G.s, y: y - dh - 26 * G.s, width: 14 * G.s, height: 8 * G.s, rx: 3, fill: "#f5e7bd", stroke: INK, "stroke-width": 1.4 }, E.G); }
        }
        // the stair: landings + flights (+ the far-side rail), each element its own group so a falling one can move
        const pcs = scPieces29(o, G), falls = (kind, i) => pcs.some((p) => p.kind === kind && p.i === i);
        const D = o.drop, rise = G.H / G.nR, th = G.sl * 1.25;
        const flightD = (F, k0, k1) => { const run = (F.xb - F.xa) / G.nR; let d = `M${f1(F.xa + k0 * run)},${f1(F.ya - k0 * rise)}`; for (let k = k0; k < k1; k++) d += ` L${f1(F.xa + k * run)},${f1(F.ya - (k + 1) * rise)} L${f1(F.xa + (k + 1) * run)},${f1(F.ya - (k + 1) * rise)}`; return d + ` L${f1(F.xa + k1 * run)},${f1(F.ya - k1 * rise + th)} L${f1(F.xa + k0 * run)},${f1(F.ya - k0 * rise + th)} Z`; };
        const railD = (F, k0, k1) => { const run = (F.xb - F.xa) / G.nR, hR = 52 * G.s; let d = `M${f1(F.xa + (k0 + 0.5) * run)},${f1(F.ya - (k0 + 0.5) * rise - hR)} L${f1(F.xa + (k1 - 0.5) * run)},${f1(F.ya - (k1 - 0.5) * rise - hR)} `; for (let k = k0; k < k1; k += 3) d += `M${f1(F.xa + (k + 0.5) * run)},${f1(F.ya - (k + 1) * rise)} L${f1(F.xa + (k + 0.5) * run)},${f1(F.ya - (k + 0.5) * rise - hR)} `; return d; };
        const drawRail = (par, d) => { el("path", { d, stroke: INK, "stroke-width": Math.max(3, 4.6 * G.s), fill: "none", "stroke-linecap": "round" }, par); el("path", { d, stroke: rail === "#3b4046" ? "#9aa2a8" : rail, "stroke-width": Math.max(1.4, 2.2 * G.s), fill: "none", "stroke-linecap": "round" }, par); };
        E.fixed = el("g", {}, E.G);
        for (let i = lvMin; i <= lvMax; i++) {
          const sd = G.sideOf(i), xw = sd < 0 ? G.x0 : G.x1, xe = G.edge(i), y = G.yL(i);
          const broken = D && (i === D.from || i === D.to);
          if (!falls("l", i)) el("path", { d: `M${f1(xw)},${f1(y)} L${f1(xe)},${f1(y)} L${f1(xe + sd * 3)},${f1(y + G.sl)} L${f1(xw)},${f1(y + G.sl + 2)} Z`, fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.fixed);
          if (i < lvMax && !falls("f", i)) { const F = G.fl(i); drawRail(E.fixed, railD(F, 0, G.nR)); el("path", { d: flightD(F, 0, G.nR), fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.fixed); }
          if (broken) { const e = G.edge(i), sd2 = G.sideOf(i); E.stubs = E.stubs || []; E.stubs.push(el("path", { d: `M${f1(e)},${f1(y)} l${f1(-sd2 * 6)},${f1(G.sl * 0.4)} l${f1(sd2 * 8)},${f1(G.sl * 0.3)} l${f1(-sd2 * 5)},${f1(G.sl * 0.5)}`, stroke: INK, "stroke-width": 2.4, fill: "none", opacity: 0 }, E.fixed)); }
        }
        // the whole flights / landings that will fall, shown until they break (no seams before the drop)
        E.whole = el("g", {}, E.G);
        for (const p of pcs) if (p.kind === "f" && p.u0 === 0) { const F = G.fl(p.i); drawRail(E.whole, railD(F, 0, G.nR)); el("path", { d: flightD(F, 0, G.nR), fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.whole); }
        for (const p of pcs) if (p.kind === "l") el("path", { d: polyD(p.pts), fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.whole);
        E.pieces = pcs.map((p) => {
          const gp = el("g", { opacity: 0 }, E.G);
          if (p.kind === "f") { const F = G.fl(p.i), k0 = Math.round(p.u0 * G.nR), k1 = Math.round(p.u1 * G.nR); drawRail(gp, railD(F, k0, k1)); }
          el("path", { d: polyD(p.pts), fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, gp);
          el("path", { d: `M${P29(p.pts[0])} L${P29(p.c)}`, stroke: shade29(conc, 0.7), "stroke-width": 1.4, fill: "none" }, gp);
          return { p, g: gp };
        });
        E.rubble = el("path", { d: "M0,0", fill: shade29(conc, 0.78), stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round", opacity: 0 }, E.G);
        // dust (front): the charge's burst + the huge cloud billowing up from the pile; chips flying
        const S = o._stage; E.F = el("g", {}, S && S.front ? S.front : g);
        const du = grad29(defs, uid29(id, "du"), "radialGradient", [[0, "#bdb3a4", 0.95], [0.55, "#b0a698", 0.7], [1, "#a89e90", 0]]);
        const dcid = uid29(id, "dc"); el("clipPath", { id: dcid }, defs).appendChild(el("rect", { x: G.x0 - wl * 0.6, y: yTop, width: G.W + wl * 1.2, height: yBot - yTop }, null));
        const Fd = el("g", { "clip-path": `url(#${dcid})` }, E.F);
        E.chips = Array.from({ length: 26 }, () => { const w = (4 + r() * 9) * G.s; return { p: el("path", { d: `M${f1(-w)},${f1(-w * 0.5)} L${f1(w * 0.8)},${f1(-w * 0.7)} L${f1(w)},${f1(w * 0.4)} L${f1(-w * 0.6)},${f1(w * 0.6)} Z`, fill: r() < 0.5 ? conc : shade29(conc, 0.6), stroke: INK, "stroke-width": 1.2, opacity: 0 }, Fd), vx: (r() - 0.5) * 700, vy: -120 - r() * 420, sp: (r() - 0.5) * 900 }; });
        E.puffs = Array.from({ length: 44 }, (_, i) => ({ c: el("circle", { r: 1, fill: du, opacity: 0 }, Fd), i, a: r(), b: r(), cc: r() }));
        if (D && D.blast) { const xo = { x: D.blast[0], y: D.blast[1], at: D.at ?? 0, size: D.blastSize ?? G.H * 0.55, debris: 10, smoke: 2.5, seed: o.seed ?? 3, front: false }; E.xp = { o: xo, E: OBJ.explosion.make(el("g", {}, Fd), xo) }; }
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); E.F.setAttribute("opacity", on ? 1 : 0);
        if (E.xp) OBJ.explosion.draw(E.xp.E, E.xp.o, t, on);
        if (!on) return;
        const G = scGeo29(o), D = o.drop, pcs = scPieces29(o, G), at = D ? D.at ?? 0 : 1e9;
        const broke = D && t >= at + Math.min(...pcs.map((p) => p.d), 9);
        E.whole.setAttribute("opacity", broke ? 0 : 1);
        (E.stubs || []).forEach((p) => p.setAttribute("opacity", broke ? 1 : 0));
        E.pieces.forEach((Pc) => { if (!broke) { Pc.g.setAttribute("opacity", 0); return; } const P = scPieceAt29(o, Pc.p, t); Pc.g.setAttribute("opacity", 1); Pc.g.setAttribute("transform", `translate(${f1(P.c[0])},${f1(P.c[1])}) rotate(${f1(P.r)}) translate(${f1(-Pc.p.c[0])},${f1(-Pc.p.c[1])})`); });
        // the rubble mound grows under the landed slabs
        const pileY = D ? D.pile ?? G.yL(D.from) : 0;
        if (D && broke) { const tau = t - at, landed = pcs.filter((p) => tau > p.tl).length, hh = landed * G.sl * 0.42 * clamp(tau - Math.min(...pcs.map((p) => p.tl)), 0, 1); if (hh > 1) { let d = `M${f1(G.x0)},${f1(pileY + 2)}`; for (let k = 0; k <= 12; k++) { const x = lerp(G.x0, G.x1, k / 12), bump = Math.sin(k * 1.9 + 1) * 0.25 + 0.75 * Math.sin(Math.PI * k / 12); d += ` L${f1(x)},${f1(pileY - hh * bump - (hash("rb" + k) % 7))}`; } E.rubble.setAttribute("d", d + ` L${f1(G.x1)},${f1(pileY + 2)} Z`); E.rubble.setAttribute("opacity", 1); } else E.rubble.setAttribute("opacity", 0); }
        else E.rubble.setAttribute("opacity", 0);
        // the dead bound to the stair: placed, posed, carried down by their slab and lost in the dust
        for (const c of S.crowds) {
          const C = c.C; if (C.on !== o.id) continue;
          const z = C.kind === "zombie", n = c.m.length, sB = G.s * (C.scale || 1);
          c.m.forEach((m, j) => {
            const tz = crowdClock(C, t), v = scMember29(o, G, C, j, n, tz), fi = Math.min(G.lv - 1, Math.floor(v)), u = v - fi, ft = scFeet29(G, fi, u), face = C.face === "down" ? -ft.face : ft.face;
            let pose, x = ft.x, y = ft.y, rot = 0, alpha = 1;
            const moving = C.climb && v - scMember29(o, G, C, j, n, crowdClock(C, Math.max(0, t - 0.1))) > 1e-4;
            if (moving) { const F = G.fl(fi); pose = CYCLE.shamble(v * Math.abs(F.xb - F.xa) / strideAt("shamble", sB) + m.ph); }
            else { const sw = Math.sin((tz / m.per) * 2 * Math.PI + m.ph); pose = POSE.z_stand(); pose.sway = 2.4 * sw; pose.ht = 6; pose.arms = [{ a: 70 + 6 * sw, e: -8 }, { a: 64 - 6 * sw, e: -12 }]; if (!z) pose = POSE.stand(); }
            const pc = D && scCarrier29(o, G, "f", fi, u);
            if (pc && broke) {
              const tRel = at + pc.d, vR = scMember29(o, G, C, j, n, crowdClock(C, tRel)), fR = Math.min(G.lv - 1, Math.floor(vR)), q = scFeet29(G, fR, vR - fR), P = scPieceAt29(o, pc, t), tau = P.tau;
              if (tau >= 0) {
                const sep = Math.max(0, tau - 0.12), sd = (m.ph * 7) % 1 < 0.5 ? -1 : 1, p0 = scMove29(pc, P, [q.x, q.y]);
                x = p0[0] + sd * 40 * sB * sep; y = Math.min(p0[1] + 0.5 * pc.g * 0.25 * sep * sep, pileY + 30); rot = P.r + sd * 160 * sep * sep;
                pose = POSE.z_slip(); alpha = clamp(1 - (tau - (pc.tl - pc.d) + 0.3) / 0.35, 0, 1);
              }
            }
            m.cy = y + 0.5;
            draw(m.F, { x, y, s: sB, face, pose, expr: z ? "zombie" : "scared", t: tz, alpha, noShadow: !!rot });
            if (rot) m.F.g.setAttribute("transform", m.F.g.getAttribute("transform").replace(" scale(", ` rotate(${f1(rot)}) scale(`));
            m.F.g.setAttribute("opacity", f3(alpha));
          });
        }
        // dust + chips
        const tau = t - at, life = D ? D.dust ?? 4.5 : 0, sz = D ? D.size ?? 1 : 1, bp = D && D.blast ? D.blast : [(G.x0 + G.x1) / 2, D ? G.yL(Math.round((D.from + D.to) / 2)) : 0];
        const land0 = D ? Math.min(...pcs.map((p) => p.tl)) : 0;
        E.chips.forEach((K) => { if (!D || tau < 0 || tau > 2.4) { K.p.setAttribute("opacity", 0); return; } const x = bp[0] + K.vx * tau * G.s, y = Math.min(bp[1] + (K.vy * tau + 0.5 * 9.8 * MU29 * G.s * tau * tau) * G.s, pileY); K.p.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(K.sp * tau)})`); K.p.setAttribute("opacity", y >= pileY ? f3(clamp(1 - (tau - 1.6) / 0.8, 0, 1)) : 1); });
        E.puffs.forEach((Pf) => {
          if (!D || tau < 0) { Pf.c.setAttribute("opacity", 0); return; }
          let x, y, rr, al;
          if (Pf.i < 10) { const u = tau - Pf.i * 0.015, ang = Pf.a * 6.283; if (u < 0) { Pf.c.setAttribute("opacity", 0); return; } const k = 1 - Math.exp(-3 * u); x = bp[0] + Math.cos(ang) * G.H * 0.9 * k * sz; y = bp[1] + Math.sin(ang) * G.H * 0.5 * k - G.H * 0.15 * u; rr = G.H * (0.18 + 0.5 * Math.sqrt(u)) * sz; al = 0.85 * clamp(u / 0.1, 0, 1) * clamp(1 - (u - life * 0.3) / 1.6, 0, 1); }
          else { const u = tau - land0 - (Pf.i - 10) * 0.035; if (u < 0) { Pf.c.setAttribute("opacity", 0); return; } const k = 1 - Math.exp(-0.9 * u), lift = (0.6 + 3.2 * Pf.b) * G.H * k * sz; x = lerp(G.x0 + G.W * 0.06, G.x1 - G.W * 0.06, Pf.a) + Math.sin(u * 0.7 + Pf.cc * 6) * 20 + (Pf.cc - 0.5) * 80 * k; y = pileY - G.H * 0.1 - lift; rr = G.H * (0.25 + 0.75 * Math.sqrt(k)) * (0.7 + 0.5 * Pf.cc) * sz; al = 0.8 * clamp(u / 0.25, 0, 1) * clamp(1 - (u - life * 0.55) / (life * 0.45), 0, 1); y += G.H * 0.35 * smooth(clamp((u - life * 0.5) / (life * 0.5), 0, 1)); }
          Pf.c.setAttribute("cx", f1(x)); Pf.c.setAttribute("cy", f1(y)); Pf.c.setAttribute("r", f1(rr)); Pf.c.setAttribute("opacity", f3(al));
        });
      },
      seat(o, sk, t, S) {
        const G = scGeo29(o), m = /^([fl])(-?\d+)(?::([\d.]+))?$/.exec(String(sk || "f0:0.3")) || [0, "f", "0", "0.3"], kind = m[1], i = +m[2], u = m[3] != null ? +m[3] : 0.4;
        let x, y, face = 1;
        if (kind === "f") { const ft = scFeet29(G, i, u); x = ft.x; y = ft.y; face = ft.face; }
        else { const sd = G.sideOf(i), xw = sd < 0 ? G.x0 : G.x1, xe = G.edge(i); x = lerp(xw + sd * 0.0, xe, clamp(u, 0.05, 0.95)); y = G.yL(i); face = -sd; }
        let rot = 0;
        const pc = o.drop && scCarrier29(o, G, kind, i, u);
        if (pc) { const P = scPieceAt29(o, pc, t); if (P.tau >= 0) { const q = scMove29(pc, P, [x, y]); x = q[0]; y = q[1]; rot = P.r; } }
        return { x, y, s: G.s, face, z: y + 0.5, rot, pose: "stand" };
      },
      point(E, o, name) { const G = scGeo29(o), m = /^l(-?\d+)$/.exec(String(name || "")); if (m) { const i = +m[1], sd = G.sideOf(i); return [sd < 0 ? G.x0 + G.lw * 0.5 : G.x1 - G.lw * 0.5, G.yL(i)]; } return [(G.x0 + G.x1) / 2, G.y0]; },
    };

    // ================================================================ door_dust (B3): dust jetting out under the doors along a corridor
    // { type: "door_dust", doors: [[x, y, w], …] (each door's gap: centre x, floor y, door width), at, dur? (3: how long it pours),
    //   reach? (px it rolls out across the floor, 240), dir? (1 = toward the camera / down the screen; [dx, dy] a direction),
    //   stagger? (s between doors, 0.08), color? (#b9ae9e), n? (puffs per door, 12), height? (px, low: 60) } — low flat puffs
    //   shooting out of each gap, rolling and spreading over the carpet, a bright line of dust in the gap; settles after dur.
    OBJ.door_dust = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), D: [] }, defs = el("defs", {}, E.G), du = grad29(defs, uid29(id, "dd"), "radialGradient", [[0, o.color || "#b9ae9e", 0.9], [0.6, o.color || "#b9ae9e", 0.55], [1, o.color || "#b9ae9e", 0]]);
        (o.doors || []).forEach((d, k) => E.D.push({ d, k, gap: el("path", { d: "M0,0", stroke: "#d8cdbb", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, E.G), P: Array.from({ length: o.n ?? 12 }, (_, i) => ({ c: el("ellipse", { rx: 1, ry: 1, fill: du, opacity: 0 }, E.G), i, a: ((i * 0.618 + k * 0.33) % 1) })) }));
        return E;
      },
      draw(E, o, t, on, S) {
        adopt29(E, o, S);
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const dur = o.dur ?? 3, reach = o.reach ?? 240, hgt = o.height ?? 60, dr = Array.isArray(o.dir) ? o.dir : [0, o.dir ?? 1], dl = Math.hypot(dr[0], dr[1]) || 1;
        o._z = Math.max(...(o.doors || [[0, 0]]).map((d) => d[1])) + reach * 0.5;
        E.D.forEach((Dd) => {
          const [x, y, w] = Dd.d, a = (o.at ?? 0) + Dd.k * (o.stagger ?? 0.08), tau = t - a;
          Dd.gap.setAttribute("d", `M${f1(x - w / 2)},${f1(y)} L${f1(x + w / 2)},${f1(y)}`); Dd.gap.setAttribute("opacity", tau > 0 && tau < dur + 0.4 ? f3(0.8 * clamp(tau / 0.08, 0, 1) * clamp(1 - (tau - dur) / 0.4, 0, 1)) : 0);
          const life = 2.2, per = dur / Dd.P.length;
          Dd.P.forEach((P) => {
            let best = null;
            for (let c = 0; c < 3; c++) { const tb = P.i * per + c * dur; if (tb > dur) break; const age = tau - tb; if (age >= 0 && age <= life) best = age; }
            if (best == null || tau < 0) { P.c.setAttribute("opacity", 0); return; }
            const age = best, k = 1 - Math.exp(-2.6 * age), sx = (P.a - 0.5) * w * 1.6 * k, dist = reach * k * (0.7 + 0.5 * P.a);
            const cx = x + (P.a - 0.5) * w * 0.8 + dr[0] / dl * dist + sx, cy = y + dr[1] / dl * dist * 0.5 - hgt * 0.3 * k;
            const rx = w * (0.12 + 0.42 * k) * (0.8 + 0.4 * P.a), ry = Math.min(hgt * (0.3 + 0.7 * k), rx * 0.55);
            P.c.setAttribute("cx", f1(cx)); P.c.setAttribute("cy", f1(cy)); P.c.setAttribute("rx", f1(rx)); P.c.setAttribute("ry", f1(ry));
            P.c.setAttribute("opacity", f3(0.85 * clamp(age / 0.12, 0, 1) * clamp(1 - (age - life * 0.55) / (life * 0.45), 0, 1)));
          });
        });
      },
    };

    // ================================================================ slide_prop (B4): a prop sent skidding across the floor from the hand
    // { type: "slide_prop", prop? ("charge"), from: { actor, hand? (1) } | [x, y] (where it leaves the hand at `at`), to: [x, y] (where
    //   it stops, on the floor), at, dur? (0.9), spin? (deg it turns flat on the floor while sliding — seen side-on as the block
    //   narrowing and widening, 200), scale? (1: × the actor's figure scale),
    //   s? (px per prop unit when `from` is a point), light? / blink? (passed to the prop), until } — drops to the floor, skids
    //   (fast, slowing: ease out), wobbles and turns a little, a scuff of carpet dust at the start, then lies there. Hide the held one
    //   at `at` (actor step `prop: null`).
    OBJ.slide_prop = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.P = el("g", {}, E.G); (H.PROPS[o.prop || "charge"] || H.PROPS.charge)(E.P, o); E.dust = el("path", { d: "M0,0", fill: "#c9bfae", opacity: 0 }, E.G); return E; },
      draw(E, o, t, on, S) {
        adopt29(E, o, S);
        const a = o.at ?? 0;
        if (!on || t < a) { E.G.setAttribute("opacity", 0); return; }
        if (!E.from) {
          const v = o.from || [960, 900], A = v.actor && S.actors[v.actor], p = Array.isArray(v) ? v : bodyPx29(S, v.actor, "hand" + (v.hand ?? 1), a);
          const sc = A ? actorState(A, a, S.plate).sNow * (A.spec.height || 1) : o.s || scaleAt(S.plate, o.to[1]);
          E.from = p || o.to; E.sc = sc * (o.scale ?? 1);
        }
        E.G.setAttribute("opacity", 1);
        const dur = o.dur ?? 0.9, u = clamp((t - a) / dur, 0, 1), drop = clamp((t - a) / 0.12, 0, 1), e = 1 - Math.pow(1 - u, 2.6), f0 = E.from, to = o.to;
        const x = lerp(f0[0], to[0], e), y = lerp(lerp(f0[1], to[1], drop * drop), to[1], e) - 1.2 * E.sc, wob = (1 - u) * 5 * Math.sin((t - a) * 34), rot = (o.rot ?? 0) + wob, sx = 0.45 + 0.55 * Math.abs(Math.cos((o.spin ?? 200) * e * D2R));
        E.P.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(rot)}) scale(${f3(E.sc * sx)},${f3(E.sc)})`);
        if (E.P.__tick) E.P.__tick(t);
        o._z = to[1] + 1;
        const da = t - a - 0.1; if (da > 0 && da < 0.8) { let d = ""; for (let i = 0; i < 5; i++) { const px = lerp(f0[0], to[0], 0.15 + i * 0.08) + Math.sin(i * 2.3) * 6, r = (3 + da * 14) * (0.7 + 0.1 * i) * E.sc / 2; d += `M${f1(px - r)},${f1(to[1])} a${f1(r)},${f1(r * 0.5)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r * 0.5)} 0 1,0 ${f1(-2 * r)},0 Z `; } setD29(E.dust, d); E.dust.setAttribute("opacity", f3(0.6 * (1 - da / 0.8))); } else E.dust.setAttribute("opacity", 0);
      },
    };

    // ================================================================ chain_ankle (B7): the chain from an ankle to a ring in the floor
    // { type: "chain_ankle", actor, foot? (the cast body chain_ankle's foot, else 0), to: [x, y] (the ring bolt / the radiator pipe),
    //   len? (px of chain; default 1.4 × the distance at t = 0), link? (px, from the figure scale), anchor? ("ring" | "pipe" | "none"),
    //   color? (#8f969c), floor? (y the slack lies on; default the ring y) } — links along a hanging curve, the slack lying on the floor
    //   and swinging after a lunge; pulled taut (straight, off the floor) when the actor reaches the end — keep the actor's moves
    //   within len of the ring.
    OBJ.chain_ankle = {
      make(g, o) { const E = { G: el("g", {}, g), L: [] }; E.anc = el("g", {}, E.G); const c = o.color || "#8f969c";
        if ((o.anchor || "ring") === "ring") { el("ellipse", { cx: 0, cy: 0, rx: 9, ry: 3.4, fill: "#3a3d40", stroke: INK, "stroke-width": 1.4 }, E.anc); el("ellipse", { cx: 0, cy: -1.5, rx: 6, ry: 6.5, fill: "none", stroke: INK, "stroke-width": 3.6 }, E.anc); el("ellipse", { cx: 0, cy: -1.5, rx: 6, ry: 6.5, fill: "none", stroke: c, "stroke-width": 1.8 }, E.anc); }
        else if (o.anchor === "pipe") { el("rect", { x: -5, y: -60, width: 10, height: 62, fill: "#c7c3ba", stroke: INK, "stroke-width": 1.6 }, E.anc); el("rect", { x: -8, y: -4, width: 16, height: 5, fill: "#9a968d", stroke: INK, "stroke-width": 1.2 }, E.anc); }
        E.links = el("path", { d: "M0,0", fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, E.G); E.links2 = el("path", { d: "M0,0", fill: "none", stroke: c, "stroke-width": 1.6, "stroke-linecap": "round" }, E.G);
        return E; },
      draw(E, o, t, on, S) {
        adopt29(E, o, S);
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const A = S.actors[o.actor], B = o.to || [960, 980]; if (!A) return;
        const foot = o.foot ?? (((A.spec.body || []).find((q) => q.type === "chain_ankle") || {}).foot ?? 0), at = foot ? "ankle2" : "ankle";
        const P = bodyPx29(S, o.actor, at); if (!P) { E.G.setAttribute("opacity", 0); return; }
        const s = (A.cur.rideS || A.cur.sNow || 1), fy = o.floor ?? B[1];
        if (E.len == null) { const P0 = bodyPx29(S, o.actor, at, 0) || P; E.len = o.len ?? 1.4 * Math.hypot(P0[0] - B[0], P0[1] - B[1]) + 20 * s; }
        E.anc.setAttribute("transform", `translate(${f1(B[0])},${f1(B[1])}) scale(${f3(Math.max(0.6, s))})`);
        const dx = P[0] - B[0], dy = P[1] - B[1], d = Math.hypot(dx, dy) || 1, slack = Math.max(0, E.len - d), sag = Math.sqrt(3 * d * slack / 8);
        // swing: the slack lags the ankle's motion
        const Pp = A.ride ? P : bodyPx29(S, o.actor, at, Math.max(0, t - 0.18)) || P, swing = clamp((P[0] - Pp[0]) * 0.9, -60, 60);
        const n = Math.max(6, Math.round(E.len / Math.max(5, 7 * s))), lk = Math.max(2.4, 3.2 * s);
        let dd = "", prev = null;
        for (let i = 0; i <= n; i++) {
          const u = i / n, bx = lerp(B[0], P[0], u) - swing * Math.sin(Math.PI * u) * 0.6, by = lerp(B[1] - 2, P[1], u) + sag * 4 * u * (1 - u), y = Math.min(by, fy);
          if (prev) { const a = Math.atan2(y - prev[1], bx - prev[0]), mx = (bx + prev[0]) / 2, my = (y + prev[1]) / 2;
            dd += i % 2 ? `M${f1(mx - Math.cos(a) * lk)},${f1(my - Math.sin(a) * lk)} L${f1(mx + Math.cos(a) * lk)},${f1(my + Math.sin(a) * lk)} ` : `M${f1(mx - Math.cos(a) * lk)},${f1(my - Math.sin(a) * lk)} Q${f1(mx - Math.sin(a) * lk * 0.9)},${f1(my + Math.cos(a) * lk * 0.9)} ${f1(mx + Math.cos(a) * lk)},${f1(my + Math.sin(a) * lk)} Q${f1(mx + Math.sin(a) * lk * 0.9)},${f1(my - Math.cos(a) * lk * 0.9)} ${f1(mx - Math.cos(a) * lk)},${f1(my - Math.sin(a) * lk)} `; }
          prev = [bx, y];
        }
        setD29(E.links, dd); setD29(E.links2, dd); E.links.setAttribute("stroke-width", f2(Math.max(2, 2.8 * s))); E.links2.setAttribute("stroke-width", f2(Math.max(1, 1.3 * s)));
        o._z = Math.max(B[1], P[1]) + 0.3;
      },
    };

    // ================================================================ fountain (B6): the plaza's dancing fountain
    // { type: "fountain", x, y (the pool centre on the water), rx (pool radius px), ry? (rx × 0.3: the view's squash; seen from high
    //   above ≈ 0.6), rim? (stone lip px, rx × 0.07), jets? (12 round the ring), centre?: true (one tall jet in the middle), h? (px, the
    //   tallest jet, rx × 0.9), bpm? (118), show?: [[t, "wave" | "chase" | "pulse" | "burst" | "rise"]] (default: changes every 8
    //   beats), lights?: true, colors? (["#ff4fa0", "#4fc3ff", "#ffd34a", "#7cff7a", "#b06bff"]), off?: t (the show stops: jets fall
    //   in 0.6 s, lights out, the water settles — Day 15 blackout), still?: true (no show at all: flat water), green?: true (still
    //   green water with scum: Day 31), water? (colour), stone? (#cfc8bb), z?, seed? } — sorts as two layers: the back rim + water +
    //   far jets behind people standing in the pool, the front lip + near jets in front of them.
    const FT_COLS29 = ["#ff4fa0", "#4fc3ff", "#ffd34a", "#7cff7a", "#b06bff"];
    function ftHeight29(o, k, n, t, H) {
      if (o.still || o.green) return 0;
      const bpm = o.bpm ?? 118, beat = 60 / bpm, b = t / beat, ang = (k / n) * Math.PI * 2;
      let pat = "wave"; if (o.show) { for (const [tt, p] of o.show) if (t >= tt) pat = p; } else pat = ["wave", "chase", "pulse", "burst"][Math.floor(b / 8) % 4];
      let h;
      if (pat === "chase") { const c = (b * 1.5) % n, dd = Math.min(Math.abs(k - c), n - Math.abs(k - c)); h = 0.22 + 0.78 * Math.exp(-dd * dd / 1.4); }
      else if (pat === "pulse") h = 0.3 + 0.7 * Math.exp(-4 * (b % 1));
      else if (pat === "burst") h = k < 0 ? 1.15 : 0.25 + 0.2 * Math.sin(b * Math.PI);
      else if (pat === "rise") h = 0.2 + 0.8 * ((b / 4) % 1);
      else h = 0.55 + 0.45 * Math.sin(b * Math.PI * 0.5 - ang * 2);
      if (k < 0 && pat !== "burst") h = 0.75 + 0.25 * Math.sin(b * Math.PI * 0.5);
      let kill = 1; if (o.off != null) kill = 1 - smooth(clamp((t - o.off) / 0.6, 0, 1));
      return h * H * kill;
    }
    OBJ.fountain = {
      make(g, o, id) {
        const E = { id, made: false, B: el("g", {}, null), Fr: el("g", {}, null) }, rx = o.rx ?? 260, ry = o.ry ?? rx * 0.3, rim = o.rim ?? rx * 0.07, x = o.x ?? 960, y = o.y ?? 800, stone = o.stone || "#cfc8bb";
        const defs = el("defs", {}, E.B), wc = o.water || (o.green ? "#4f6a34" : "#2f5f7a");
        E.glowF = FT_COLS29.map((c, i) => grad29(defs, uid29(id, "fg" + i), "radialGradient", [[0, c, 0.75], [1, c, 0]]));
        // back: the outer rim's far half (top face), the water, the inner wall
        el("ellipse", { cx: x, cy: y, rx: rx * 1.08, ry: ry * 1.08 + rim * 0.2, fill: stone, stroke: INK, "stroke-width": 2.6 }, E.B);
        E.water = el("ellipse", { cx: x, cy: y + rim * 0.15, rx, ry, fill: wc, stroke: shade29(stone, 0.7), "stroke-width": 2 }, E.B);
        E.wglow = el("ellipse", { cx: x, cy: y, rx: rx * 0.9, ry: ry * 0.85, fill: E.glowF[1], opacity: 0 }, E.B);
        E.rip = pth29(E.B, { stroke: o.green ? "#7e9a52" : "#cfeaf5", "stroke-width": 1.6, opacity: 0.6 });
        if (o.green) { let sc = ""; const r = rng(hash("ft" + id)); for (let i = 0; i < 40; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 0.9; sc += `M${f1(x + Math.cos(a) * rx * q)},${f1(y + Math.sin(a) * ry * q)} l2,0.5 `; } el("path", { d: sc, stroke: "#93ad5e", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.7 }, E.B); }
        const n = o.jets ?? 12;
        const mkJet = (par) => ({ glow: el("ellipse", { rx: 1, ry: 1, opacity: 0 }, par), col: el("path", { d: "M0,0", fill: "#eaf7ff", stroke: "#9fd1ea", "stroke-width": 1.2, opacity: 0.92 }, par), core: el("path", { d: "M0,0", fill: "#ffffff", opacity: 0.85 }, par), drops: el("path", { d: "M0,0", fill: "#eaf7ff", opacity: 0.85 }, par) });
        E.jets = Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2, nx = x + Math.cos(a) * rx * 0.72, ny = y + Math.sin(a) * ry * 0.72; return { k, a, nx, ny, J: mkJet(Math.sin(a) > 0.05 ? E.Fr : E.B) }; });
        if (o.centre !== false) E.jets.push({ k: -1, a: 0, nx: x, ny: y, J: mkJet(E.B) });
        // front: the near lip of the rim (its side face) in front of whoever stands in the pool
        el("path", { d: `M${f1(x - rx * 1.08)},${f1(y)} A${f1(rx * 1.08)},${f1(ry * 1.08 + rim * 0.2)} 0 0,0 ${f1(x + rx * 1.08)},${f1(y)} L${f1(x + rx * 1.08)},${f1(y + rim)} A${f1(rx * 1.08)},${f1(ry * 1.08 + rim * 0.2)} 0 0,1 ${f1(x - rx * 1.08)},${f1(y + rim)} Z`, fill: shade29(stone, 0.82), stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.Fr);
        el("path", { d: `M${f1(x - rx)},${f1(y + rim * 0.15)} A${f1(rx)},${f1(ry)} 0 0,0 ${f1(x + rx)},${f1(y + rim * 0.15)}`, fill: "none", stroke: shade29(stone, 1.08), "stroke-width": Math.max(3, rim * 0.5) }, E.Fr);
        return E;
      },
      draw(E, o, t, on, S) {
        E.B.setAttribute("opacity", on ? 1 : 0); E.Fr.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const rx = o.rx ?? 260, ry = o.ry ?? rx * 0.3, H = o.h ?? rx * 0.9, cols = o.colors || FT_COLS29, n = o.jets ?? 12, bpm = o.bpm ?? 118, b = t / (60 / bpm);
        const lightK = o.lights === false || o.still || o.green ? 0 : o.off != null ? 1 - smooth(clamp((t - o.off) / 0.4, 0, 1)) : 1;
        const ci = (k) => Math.floor(b / 4 + (k < 0 ? 0 : k / 3)) % cols.length;
        E.wglow.setAttribute("fill", E.glowF[(FT_COLS29.indexOf(cols[ci(-1)]) + 5) % 5]); E.wglow.setAttribute("opacity", f3(0.45 * lightK));
        // ripples (the show stirs the pool; when it stops, the water settles)
        const stir = o.green ? 0.15 : o.still ? 0.3 : o.off != null ? lerp(1, 0.25, smooth(clamp((t - o.off) / 2.5, 0, 1))) : 1;
        let rd = ""; for (let i = 0; i < 9; i++) { const u = ((t * 0.4 * stir + i / 9) % 1), q = 0.2 + 0.75 * ((i * 0.618) % 1), a = i * 2.4; rd += `M${f1(o.x + Math.cos(a) * rx * q - 18 * u)},${f1(o.y + Math.sin(a) * ry * q)} q${f1(9 + 9 * u)},${f1(-2)} ${f1(18 + 18 * u)},0 `; }
        setD29(E.rip, rd); E.rip.setAttribute("opacity", f3(0.55 * stir));
        E.jets.forEach((Q) => {
          const h = ftHeight29(o, Q.k, n, t, Q.k < 0 ? H * 1.25 : H * 0.7), J = Q.J, col = cols[ci(Q.k) % cols.length], gi = FT_COLS29.indexOf(col);
          J.glow.setAttribute("cx", f1(Q.nx)); J.glow.setAttribute("cy", f1(Q.ny)); J.glow.setAttribute("rx", f1(rx * 0.16)); J.glow.setAttribute("ry", f1(ry * 0.3 + h * 0.15)); J.glow.setAttribute("fill", gi >= 0 ? E.glowF[gi] : E.glowF[0]); J.glow.setAttribute("opacity", f3(lightK * 0.8));
          if (h < 2) { ["col", "core", "drops"].forEach((k) => J[k].setAttribute("opacity", 0)); return; }
          const lean = Math.cos(Q.a) * h * 0.1 * (Q.k < 0 ? 0 : 1), w = Math.max(2.4, rx * 0.03) * (Q.k < 0 ? 1.5 : 1), tip = [Q.nx + lean, Q.ny - h], fl = Math.sin(t * 13 + Q.k) * w * 0.3;
          setD29(J.col, `M${f1(Q.nx - w)},${f1(Q.ny)} C${f1(Q.nx - w * 0.6 + lean * 0.4)},${f1(Q.ny - h * 0.6)} ${f1(tip[0] - w * 1.4 + fl)},${f1(tip[1] + w * 2)} ${f1(tip[0])},${f1(tip[1] - w * 0.6)} C${f1(tip[0] + w * 1.4 + fl)},${f1(tip[1] + w * 2)} ${f1(Q.nx + w * 0.6 + lean * 0.4)},${f1(Q.ny - h * 0.6)} ${f1(Q.nx + w)},${f1(Q.ny)} Z`);
          setD29(J.core, `M${f1(Q.nx - w * 0.3)},${f1(Q.ny)} L${f1(tip[0] - w * 0.2)},${f1(tip[1] + w)} L${f1(tip[0] + w * 0.2)},${f1(tip[1] + w)} L${f1(Q.nx + w * 0.3)},${f1(Q.ny)} Z`);
          let dd = ""; for (let i = 0; i < 6; i++) { const u = ((t * 1.6 + i / 6 + Q.k * 0.13) % 1), sx = (i % 2 ? 1 : -1) * (w * 1.2 + h * 0.18 * u), r = Math.max(1, w * 0.4); dd += `M${f1(tip[0] + sx - r)},${f1(tip[1] + h * 0.55 * u * u)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z `; }
          setD29(J.drops, dd);
          const lit = lightK > 0.05 ? col : "#eaf7ff"; J.col.setAttribute("fill", lightK > 0.05 ? shade29(lit, 1.1) : "#eaf7ff"); J.col.setAttribute("fill-opacity", f3(lightK > 0.05 ? 0.55 + 0.35 * (1 - lightK) : 0.85));
          ["col", "core", "drops"].forEach((k) => J[k].setAttribute("opacity", 0.92));
        });
      },
    };

    // ================================================================ sight_hud: style "rifle" + sway / beats / hold / fire (B5)
    // New fields on the old object (old shots unchanged): style?: "rifle" (a rifle scope: black outside the circle, a soft dark edge
    //   inside it, a thin black duplex crosshair with mil dots, no scales, no glow), r? (circle radius px, 470), sway?: px (breathing:
    //   a slow figure-8 of the view, 4.2 s; 0 = still), beats?: [t, …] | bpm? (heartbeat nudges: a quick double bump, lub-dub),
    //   beat? (px, 7), hold?: [[t0, t1]] (breath held out: the sway dies to 15 % in 0.8 s — "the still moment after breathing out"),
    //   fire?: t (the shot: a white flash, the view kicks up and settles; the reticle jolts) — sway / beats / fire move the CAMERA
    //   under the fixed scope (works with either style).
    {
      const sh0 = OBJ.sight_hud, mk0 = sh0.make, dr0 = sh0.draw;
      sh0.make = (g, o, id) => {
        if (o.style !== "rifle") return mk0(g, o, id);
        const S = o._stage, host = S && S.cam && S.cam.parentNode, R = o.r ?? 470, cx = 960, cy = 540;
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const defs = el("defs", {}, svg), vg = grad29(defs, uid29(id, "vg"), "radialGradient", [[0.78, "#000", 0], [0.93, "#000", 0.55], [1, "#000", 0.95]], { cx: 0.5, cy: 0.5, r: 0.5 });
        const hole = `M${cx - R},${cy} A${R},${R} 0 1,0 ${cx + R},${cy} A${R},${R} 0 1,0 ${cx - R},${cy} Z`;
        el("circle", { cx, cy, r: R + 1, fill: vg }, svg);
        el("path", { d: `M-20,-20 L1940,-20 L1940,1100 L-20,1100 Z ${hole}`, fill: "#000", "fill-rule": "evenodd" }, svg);
        const rg = el("g", {}, svg), col = o.color === "white" ? "#f2f2ee" : "#0a0a0a";
        const post = `M${cx - R},${cy} L${cx - R * 0.34},${cy} M${cx + R * 0.34},${cy} L${cx + R},${cy} M${cx},${cy + R} L${cx},${cy + R * 0.34}`;
        el("path", { d: post, stroke: col, "stroke-width": 9, fill: "none" }, rg);
        el("path", { d: `M${cx - R * 0.34},${cy} L${cx + R * 0.34},${cy} M${cx},${cy - R} L${cx},${cy + R * 0.34}`, stroke: col, "stroke-width": 1.8, fill: "none" }, rg);
        let md = ""; for (let i = 1; i <= 4; i++) for (const sg of [-1, 1]) { const d = i * R * 0.075; md += `M${cx + sg * d - 2.6},${cy} a2.6,2.6 0 1,0 5.2,0 a2.6,2.6 0 1,0 -5.2,0 Z M${cx - 2.6},${cy + sg * d} a2.6,2.6 0 1,0 5.2,0 a2.6,2.6 0 1,0 -5.2,0 Z `; }
        el("path", { d: md, fill: col }, rg);
        const flash = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#fffdf0", opacity: 0 }, svg);
        return { svg, rg, flash, rifle: true };
      };
      sh0.draw = (E, o, t, on) => {
        if (!E.rifle) return dr0(E, o, t, on);
        E.svg.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (!on) return;
        const f = o.fire, fa = f != null ? t - f : -1;
        E.flash.setAttribute("opacity", fa >= 0 && fa < 0.12 ? f3(0.85 * (1 - fa / 0.12)) : 0);
        E.rg.setAttribute("transform", fa >= 0 && fa < 0.5 ? `translate(${f1(3 * Math.sin(fa * 70) * (1 - fa / 0.5))},${f1(-6 * Math.exp(-8 * fa))})` : "");
      };
    }
    // the scope's camera motion (screen px, turned into stage px by the zoom): breathing figure-8, heartbeat nudges, the shot's kick
    function scopeSway29(o, t) {
      let k = 1; for (const [a, b] of o.hold || []) { if (t >= a) k = Math.min(k, lerp(1, 0.15, smooth(clamp((t - a) / 0.8, 0, 1)))); if (b != null && t >= b) k = Math.max(k, lerp(0.15, 1, smooth(clamp((t - b) / 0.8, 0, 1)))); }
      const A = (o.sway ?? 0) * k, ph = (t / 4.2) * 2 * Math.PI;
      let dx = A * Math.sin(ph), dy = A * 0.55 * Math.sin(2 * ph);
      const beats = o.beats || (o.bpm ? Array.from({ length: Math.ceil(30 * o.bpm / 60) }, (_, i) => i * 60 / o.bpm + 0.2) : []), B = o.beat ?? 7;
      for (const bt of beats) { const u = t - bt; if (u >= 0 && u < 0.5) dy += -B * (Math.exp(-((u - 0.03) ** 2) / 0.0012) + 0.6 * Math.exp(-((u - 0.2) ** 2) / 0.0012)); }
      if (o.fire != null) { const u = t - o.fire; if (u >= 0) { dy += -120 * Math.exp(-5 * u) * Math.cos(Math.min(u, 0.6) * 4); dx += 24 * Math.exp(-6 * u) * Math.sin(u * 18); } }
      return [dx, dy];
    }

    // ================================================================ mount hook: per-shot setup for these objects (no-op otherwise)
    function mount29(S) {
      for (const ob of [...S.objs]) {
        const o = ob.o;
        if (o.type === "wade") wadeMount29(S, ob);
        if (o.type === "fountain" && ob.E && ob.E.B) { const ry = o.ry ?? (o.rx ?? 260) * 0.3, y = o.z ?? o.y ?? 800; if (o.layer === "back") { ob.g.appendChild(ob.E.B); ob.g.appendChild(ob.E.Fr); } else { layer29(S, y - ry).g.appendChild(ob.E.B); layer29(S, y + ry + (o.rim ?? (o.rx ?? 260) * 0.07)).g.appendChild(ob.E.Fr); } }
        if (o.type === "sight_hud" && (o.sway || o.beats || o.bpm || o.fire != null)) { const m0 = S.camMod; S.camMod = (c, t) => { if (m0) m0(c, t); const on = t >= (o.at ?? 0) && (o.until == null || t < o.until); if (!on) return; const [dx, dy] = scopeSway29(o, t); c.x += dx / (c.z || 1); c.y += dy / (c.z || 1); }; }
      }
    }
    HOOKS.onMount("e029_set", { post: mount29 });
  }
  // ===== H2-E029 set pieces END =====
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
  // ---- H2-E030 engine pass A (2026-11-07) — strap_load (agent A's block; guide/cast-items.md "H2-E030")
  // { type: "strap_load", a: <actor key: the UPPER carrier — the strap from both his hands>, b: <actor key: the LOWER carrier — his
  //   forearms through the other loop>, load?: "water_drum" (default: a blue drum on its side) | "box" | { type: <prop>, c?: [x, y]
  //   (the prop's own centre, rig units), half? (its half-height under the strap), w? (half-width), rot? (deg), color? }, sag? (16
  //   rig units below the lower end), swing? (1 = the sway amount; 0 = still), jerk?: [t…] (the load jolts on the strap and swings
  //   hard; with `rail: "left" | "right"` it bangs against a rail on that side: an impact burst), color? (the strap, #1d1f22), s?, z? }
  // Drawn every frame between the two actors' hands (H2.strapLine), sorted just in front of the nearer carrier. Poses
  // strap_carry_top / strap_carry_bottom, cycles strap_top_walk / strap_bottom_walk (rig.js H2-E030 block).
  {
    const E30L = { water_drum: { type: "water_drum", c: [-1, 15.6], half: 8.6, w: 12, rot: 90 }, box: { type: null, half: 9, w: 11, rot: 0 } };
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
    const handMid = (A) => (A.handPx ? [(A.handPx[0][0] + A.handPx[1][0]) / 2, (A.handPx[0][1] + A.handPx[1][1]) / 2] : null);
    const forearmMid = (A) => {
      if (!A.J || !A.cur || !A.headPx) return handMid(A);
      const hs = (A.headPx[1] - A.cur.y) / (A.J.head.c[1] || -85), q = [0, 1].map((i) => lerp(A.J.elbow[i][0], A.J.hand[i][0], 0.6)), y = [0, 1].map((i) => lerp(A.J.elbow[i][1], A.J.hand[i][1], 0.6));
      return [A.cur.x + A.cur.face * ((q[0] + q[1]) / 2) * hs, A.cur.y + ((y[0] + y[1]) / 2) * hs];
    };
    OBJ.strap_load = {
      make: (g, o) => {
        const E = { G: el("g", {}, g) }, L0 = typeof o.load === "object" && o.load ? { ...(E30L[o.load.type] || {}), ...o.load } : E30L[o.load || "water_drum"] || E30L.water_drum;
        E.L = L0; E.LG = el("g", {}, E.G); E.LI = el("g", {}, E.LG);
        if (L0.type && H.PROPS[L0.type]) H.PROPS[L0.type](E.LI, { color: L0.color });
        else { el("path", { d: "M-11,-9 L11,-9 L11,9 L-11,9 Z", fill: L0.color || "#b98a55", stroke: H.INK, "stroke-width": 1, "stroke-linejoin": "round" }, E.LI); el("path", { d: "M-11,-9 L-8,-12 L14,-12 L11,-9 M11,9 L14,6 L14,-12", fill: "#9c7246", stroke: H.INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, E.LI); }
        E.ink = el("path", { fill: "none", stroke: H.INK, "stroke-linejoin": "round", "stroke-linecap": "round" }, E.G);
        E.col = el("path", { fill: "none", stroke: o.color || "#1d1f22", "stroke-linejoin": "round", "stroke-linecap": "round" }, E.G);
        E.loops = el("path", { fill: "none", stroke: H.INK, "stroke-linejoin": "round" }, E.G);
        E.bang = el("path", { fill: "none", stroke: "#fff3c4", "stroke-linecap": "round", opacity: 0 }, E.G);
        return E;
      },
      draw: (E, o, t, on, S) => {
        const A = S.actors[o.a], B = S.actors[o.b];
        if (!on || !A || !B || !A.cur || !B.cur) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        if (!E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob && o.layer !== "back") ob.sortable = true; }
        o._z = o.z ?? Math.max(A.cur.y, B.cur.y) + 0.5;
        const a = handMid(A), b = forearmMid(B); if (!a || !b) return;
        const hsOf = (X) => (X.J && X.headPx ? Math.abs((X.headPx[1] - X.cur.y) / (X.J.head.c[1] || -85)) : 0), s = o.s || (hsOf(A) && hsOf(B) ? (hsOf(A) + hsOf(B)) / 2 : scaleAt(S.plate, (A.cur.y + B.cur.y) / 2)), L0 = E.L; // the carriers' own size
        // the sway: a slow pendulum + every jerk's hard swing dying out (deterministic in t)
        let sw = (o.swing ?? 1) * 3.2 * Math.sin(t * 2.3 + 0.7), jy = 0, bangK = 0;
        for (const tj of o.jerk || []) { const tau = t - tj; if (tau < 0) continue; sw += 16 * Math.exp(-3.2 * tau) * Math.sin(tau * 9.5) * (o.rail === "left" ? -1 : 1); if (tau < 0.12) jy = 2.4 * s * Math.sin((tau / 0.12) * Math.PI); if (o.rail && tau < 0.22) bangK = Math.max(bangK, 1 - tau / 0.22); }
        const sag = o.sag ?? 16, R = H.strapLine(a, b, { s, sag, half: L0.half ?? 8.6, w: L0.w ?? 11, swing: sw, dx: Math.sin(sw * D2R) * sag * s * 0.6 });
        const c = [R.c[0], R.c[1] + jy];
        const ctr = L0.c || [0, 0];
        E.LI.setAttribute("transform", `translate(${f1(-ctr[0])},${f1(-ctr[1])})`);
        E.LG.setAttribute("transform", `translate(${f1(c[0])},${f1(c[1])}) rotate(${f1((L0.rot || 0) + sw)}) scale(${(s * (L0.scale || 1)).toFixed(3)})`);
        E.ink.setAttribute("d", R.d); E.col.setAttribute("d", R.d); E.ink.setAttribute("stroke-width", f1(2.7 * s)); E.col.setAttribute("stroke-width", f1(1.7 * s));
        E.loops.setAttribute("d", [a, b].map((p) => `M${f1(p[0] - 2.2 * s)},${f1(p[1])} a${f1(2.2 * s)},${f1(1.4 * s)} 0 1,0 ${f1(4.4 * s)},0 a${f1(2.2 * s)},${f1(1.4 * s)} 0 1,0 ${f1(-4.4 * s)},0`).join(" ")); E.loops.setAttribute("stroke-width", f1(1.1 * s));
        if (bangK > 0) { // the load bangs on the rail: a short white burst at its side
          const sd = o.rail === "left" ? -1 : 1, p = [c[0] + sd * (L0.w ?? 11) * s, c[1]]; let d = "";
          for (let i = 0; i < 6; i++) { const an = (-60 + i * 24) * D2R, r0 = 3 * s, r1 = (6 + 5 * (1 - bangK)) * s; d += `M${f1(p[0] + sd * Math.cos(an) * r0)},${f1(p[1] + Math.sin(an) * r0)} L${f1(p[0] + sd * Math.cos(an) * r1)},${f1(p[1] + Math.sin(an) * r1)} `; }
          E.bang.setAttribute("d", d); E.bang.setAttribute("stroke-width", f1(1.4 * s)); E.bang.setAttribute("opacity", bangK.toFixed(2));
        } else E.bang.setAttribute("opacity", 0);
      },
    };
  }
  // ---- H2-E030 engine pass A END
  // ===== H2-E030 set pieces (agent B) ===== (unemployed × zombie, 2026-11-07). Guides: guide/vehicles.md "H2-E030" (scooter),
  // guide/set-pieces.md "H2-E030" (roll_cage, coins, coin_carpet, scaffold, scaffold_hatch, phone_ui delivery, door_hands,
  // foil_blanket), guide/boats.md "H2-E030" (houseboat). All additive: new OBJ types / BOAT kind / phone app — a shot without them
  // renders exactly as before. Hooks: mount chained on H2_E025.mount (no-op for shots without these objects); OBJ.boat.draw and
  // OBJ.phone_ui make / draw wrapped (they call the old code untouched unless kind "houseboat" / app "delivery").
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const PK = (g, d, fill, w, ex) => el("path", Object.assign({ d, fill: fill || "none", stroke: INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, ex || {}), g);
    const LN = (g, d, col, wi, wc) => { const G = el("g", {}, g); if (wi) el("path", { d, fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); if (wc) el("path", { d, fill: "none", stroke: col, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); return G; };
    const kv30 = (v, t, d0) => (v == null ? d0 : typeof v === "number" ? v : v === true ? 1 : keyAt(v, t, d0));
    const tl30 = (v) => (v == null ? [] : typeof v === "number" ? [v] : v.map((q) => (Array.isArray(q) ? q[0] : q)));
    // a time list or ranges: [t…] (each `dur` s long) | [[t0, t1]…] → on at t?
    const on30 = (v, t, dur) => (v === true ? true : !v ? false : (Array.isArray(v) ? v : [v]).some((q) => (Array.isArray(q) ? t >= q[0] && t < q[1] : t >= q && t < q + dur)));
    const since30 = (v, t, dur) => { let a = -1; for (const q of Array.isArray(v) ? v : v != null ? [v] : []) { const t0 = Array.isArray(q) ? q[0] : q, t1 = Array.isArray(q) ? q[1] : q + dur; if (t >= t0 && t < t1) a = t - t0; } return a; };
    const hh30 = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const star30 = (cx, cy, r1, r2, n, rot) => { let d = ""; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r1 : r2, a = rot + (i * Math.PI) / n; d += `${i ? "L" : "M"}${f1(cx + Math.cos(a) * r)},${f1(cy + Math.sin(a) * r)} `; } return d + "Z"; };
    const defHidden30 = (name) => { if (!OBJ[name]) Object.defineProperty(OBJ, name, { value: { make: () => ({}), draw: () => {} }, enumerable: false }); };
    defHidden30("__layer30");
    const layer30 = (S, z) => { const o = { type: "__layer30", z }, g = el("g", {}, null); S.objs.push({ o, g, E: {}, sortable: true }); return { g, o }; };
    const sOf30 = (S, o, y, x) => (o.s || (S && S.plate ? scaleAt(S.plate, y, x) : 1)) * (o.scale || 1);
    // an actor's joint in stage px from the frame just drawn ("hand0" | "hand1" | "foot0" | "foot1" | "head" | "hip" | "neck")
    function jointPx30(S, key, at) {
      const A = S && S.actors[key]; if (!A || !A.cur || !A.J || A.cur.hidden) return null;
      const J = A.J, hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), f = A.cur.face || 1;
      const q = at === "hand0" ? J.hand[0] : at === "hand1" ? J.hand[1] : at === "foot0" ? J.foot[0] : at === "foot1" ? J.foot[1] : at === "hip" ? J.hip : at === "neck" ? J.neck : at === "head" ? J.head && J.head.c : J.hand[1];
      if (!q) return null;
      return [A.cur.x + f * q[0] * hs, A.cur.y + q[1] * hs];
    }

    // ---------------------------------------------------------------- shared: a path on the plate, measured in ground units
    // points (stage px) → a Catmull-Rom curve; length in rig units (px / the plate's scale at each piece), so a thing rolling along it
    // keeps a real ground speed while it shrinks into the distance / grows toward the camera
    function pathBuild30(pts, S, sFix) {
      const P = [], n = pts.length;
      for (let i = 0; i < n - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
        for (let k = 0; k < 16; k++) { const u = k / 16, u2 = u * u, u3 = u2 * u, q = [0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3)); if (p1[2] != null && p2[2] != null) q.push(lerp(p1[2], p2[2], u)); P.push(q); }
      }
      P.push(pts[n - 1].slice());
      const Lu = [0], Lp = [0];
      for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), sm = sFix || (P[i][2] != null ? (P[i][2] + P[i - 1][2]) / 2 : 0) || (S && S.plate ? scaleAt(S.plate, (P[i][1] + P[i - 1][1]) / 2, (P[i][0] + P[i - 1][0]) / 2) : 1) || 1; Lp.push(Lp[i - 1] + d); Lu.push(Lu[i - 1] + d / sm); }
      // the facing at each sample: the last clearly sideways heading (a stretch toward / away from the camera keeps it)
      const F = []; let fl = 0; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], d = Math.hypot(dx, b[1] - a[1]) || 1; if (Math.abs(dx / d) > 0.2) fl = dx > 0 ? 1 : -1; F.push(fl); }
      const f0 = F.find((v) => v) || 0; for (let i = 0; i < F.length && !F[i]; i++) F[i] = f0;
      return { P, Lu, Lp, F, total: Lu[Lu.length - 1] };
    }
    function pathAt30(B, l) {
      l = clamp(l, 0, B.total); let lo = 0, hi = B.Lu.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B.Lu[m] <= l) lo = m; else hi = m; }
      const a = B.P[lo], b = B.P[hi], u = (l - B.Lu[lo]) / Math.max(1e-6, B.Lu[hi] - B.Lu[lo]), tx = b[0] - a[0], ty = b[1] - a[1], d = Math.hypot(tx, ty) || 1;
      return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), tx: tx / d, ty: ty / d, lp: lerp(B.Lp[lo], B.Lp[hi], u), f: B.F[u < 0.5 ? lo : hi], i: lo, s: a[2] != null && b[2] != null ? lerp(a[2], b[2], u) : null };
    }
    const psc30 = (S, o, p) => (p.s != null && !o.s ? p.s * (o.scale || 1) : sOf30(S, o, p.y, p.x));
    const heading30 = (B, l) => { const p = pathAt30(B, l); return Math.atan2(p.ty, p.tx); };

    // ================================================================ scooter (E030 #1)
    // { type: "scooter", id, x, y (wheels on the ground), s?, face?, color? (#c8322a red; the young rider's teal #1f8a8a), box?: true
    //   (a cube delivery box on the rear rack), boxColor?, moves?: [{ at, dur, to: [x, y], ease? }] | path?: { points: [[x, y]…], at?,
    //   dur? (eased) | speed? (u/s, 260) + ramp? (s to reach it, 0.8) }, lean? (max deg, 14: leans into the path's curves by its speed),
    //   tilt?: [[t, deg]], run?: [[t0, t1]] | true (engine running), kickstart?: { at, tries? (2), gap? (0.7) } (coughs, catches on the
    //   last try → runs on), lights?: [[t0, t1]] | true (headlamp + beam), horn?: [t…] | [[t0, t1]] (ring waves at the bars), bump?:
    //   [t…] (the front wheel rides over something: the nose kicks up), fallen?: true | [[t, 0..1]] (lying on its side; with run the
    //   rear wheel spins and it roars: smoke, shake), pin?: "<actor>" (lies across that actor's legs: fallen, drawn in front of him),
    //   wreck?: true (twisted front wheel, bent bars, cracked shield), z? } — 100 × 80 rig units (a person = 100). Riders: `ride: "<id>"`,
    //   seat "rider" (driver) | "pillion" (back): poses ride_scooter / ride_scooter_pillion (feet on the floor / pegs, hands on the
    //   grips / round the rider's waist), carried, leaned and bumped with it.
    const SCO = { wr: 11, rear: -30, front: 33, seats: { rider: [-16, 0], pillion: [-33, 0] }, alias: { driver: "rider", back: "pillion", passenger: "pillion" }, exhaust: [-51, -17] };
    if (!POSE.ride_scooter) POSE.ride_scooter = () => ({ lean: 12, bob: -4, legs: [{ ik: [24, -17] }, { ik: [22, -17] }], arms: [{ ik: [29, -66], elbow: "down" }, { ik: [30, -67], elbow: "down" }] });
    if (!POSE.ride_scooter_pillion) POSE.ride_scooter_pillion = () => ({ lean: 6, bob: -5, legs: [{ ik: [19, -19] }, { ik: [17, -20] }], arms: [{ ik: [19, -62], elbow: "down" }, { ik: [21, -63], elbow: "down" }] });
    function scKick(o) { const K = o.kickstart; if (!K) return null; const n = K.tries ?? 2, gap = K.gap ?? 0.7, at = K.at ?? 0; return { tries: Array.from({ length: n }, (_, i) => at + i * gap), caught: at + (n - 1) * gap }; }
    function scRun(o, t) { if (o.run === true) return true; if (inRanges(Array.isArray(o.run) ? o.run : null, t)) return true; const K = scKick(o); return !!(K && t >= K.caught && (o.stop == null || t < o.stop)); }
    // C pass (2026-11-07): the kick-start lever and the rider's leg on it. Per try the rider's near foot lifts onto the lever
    // (scooter_kick_up, 0.3 s before), stamps it down at the try time (scooter_kickstart: the cough), holds, then lifts for the next
    // try or settles back on the floor once it catches. The lever pedal follows the sole while the foot is on it, else stands up.
    // A rider at seat "rider" gets this automatically unless the shot gives that actor its own pose steps (do: [{ pose }]).
    let SC30N = 0;
    const SC_KICK = { pivot: [-19, -15], len: 13.8, up: Math.atan2(-12, -7), down: Math.atan2(11, -8) - 2 * Math.PI, pedalUpY: -27, pedalDnY: -4 };
    function scKickKeys(o) {
      if (o._scKK) return o._scKK; const K = scKick(o), ks = [];
      if (K) K.tries.forEach((tk, i) => { const nx = K.tries[i + 1]; if (!i) ks.push([tk - 0.42, "R"]); ks.push([tk - 0.12, "U"], [tk, "D"], [tk + 0.16, "D"]); if (nx == null) ks.push([tk + 0.6, "R"]); else if (nx - 0.42 - (tk + 0.16) > 0.3) ks.push([nx - 0.42, "R"]); });
      return (o._scKK = ks);
    }
    const lp30 = (A, B, u) => { const L = (a, b) => (typeof a === "number" && typeof b === "number" ? lerp(a, b, u) : Array.isArray(a) && Array.isArray(b) && a.length === b.length ? a.map((v, i) => L(v, b[i])) : a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b) ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, k in a && k in b ? L(a[k], b[k]) : u < 0.5 ? a[k] ?? b[k] : b[k] ?? a[k]])) : u < 0.5 ? a : b); return L(A, B); };
    const scKP = (k) => { const R = POSE.ride_scooter(); if (k === "R") return R; const P = POSE[k === "U" ? "scooter_kick_up" : "scooter_kickstart"]; if (P) return P(); return { ...R, legs: [{ ik: k === "U" ? [-6, -38] : [-10, -8] }, R.legs[1]] }; };
    // the rider's pose at t (null outside the kick), and how far down the lever is (0 up … 1 stamped)
    function scKickAt(o, t) {
      const ks = scKickKeys(o); if (!ks.length || t < ks[0][0] || t >= ks[ks.length - 1][0]) return null;
      let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++;
      const [ta, a] = ks[i], [tb, b] = ks[i + 1], v = clamp((t - ta) / Math.max(1e-3, tb - ta), 0, 1), u = a === "U" && b === "D" ? EASE.in(v) : smooth(v);
      const pose = lp30(scKP(a), scKP(b), u), ft = pose.legs && pose.legs[0] && pose.legs[0].ik;
      let lever = 0; if (ft) { const sole = ft[1] + 4; lever = clamp((sole - SC_KICK.pedalUpY) / (SC_KICK.pedalDnY - SC_KICK.pedalUpY), 0, 1) * clamp((2 - ft[0]) / 8, 0, 1); }
      return { pose, lever };
    }
    // lying on its side (fallen): the side silhouette turned ~85° about its long axis onto the ground, toward the camera by default
    // (fallDir: -1 = away) — handlebar and seat toward the camera, the wheels flat ellipses, the near side 11 u off the ground
    function scFall30(o, lv) { const ph = lv * 85 * D2R, ky = o.fallSlant ?? 0.45, away = o.fallDir === -1; return { sy: Math.cos(ph) + (away ? 1 : -1) * ky * Math.sin(ph), yo: -14 * Math.sin(ph), ys: -5 * Math.sin(ph) }; }
    function scState(o, t, S) {
      if (o._scT === t && o._scS) return o._scS;
      let x = o.x, y = o.y, f = o.face || 1, rot = 0, dist = 0;
      if (o.path && o.path.points && o.path.points.length > 1) {
        const B = o._scB || (o._scB = pathBuild30(o.path.points, S, o.s)), a = o.path.at ?? 0;
        const lAt = (tt) => { if (o.path.dur) return B.total * (EASE[o.path.ease || "inOut"] || EASE.inOut)(seg(tt, a, a + o.path.dur)); const v = o.path.speed ?? 260, r = o.path.ramp ?? 0.8, u = Math.max(0, tt - a); return Math.min(B.total, v * (u < r ? (u * u) / (2 * r) : u - r / 2)); };
        const l = lAt(t), p = pathAt30(B, l); x = p.x; y = p.y; dist = p.lp; if (p.f) f = p.f; if (p.s != null && !o.s) o._scPs = p.s;
        if (o.lean !== 0) {
          const h = 0.05, vpx = Math.abs(pathAt30(B, lAt(t + h)).lp - pathAt30(B, lAt(t - h)).lp) / (2 * h), dl = 10;
          let dth = heading30(B, l + dl) - heading30(B, l - dl); dth = Math.atan2(Math.sin(dth), Math.cos(dth));
          const s0 = sOf30(S, o, y, x), dlp = Math.max(1, pathAt30(B, l + dl).lp - pathAt30(B, l - dl).lp), k = dth / dlp;
          rot = clamp(Math.atan((vpx * vpx * k) / (558 * s0)) / D2R, -(o.lean ?? 14), o.lean ?? 14);
        }
      } else if (!o.pin) { [x, y] = tractorAt(o, t); dist = x - o.x; }
      let lv = o.fallen === true || o.pin ? 1 : Array.isArray(o.fallen) ? clamp(keyAt(o.fallen, t, 0), 0, 1) : 0, z = o.z;
      if (o.pin && S) { const A = S.actors[o.pin], a0 = jointPx30(S, o.pin, "foot0"), a1 = jointPx30(S, o.pin, "foot1"); const hp = jointPx30(S, o.pin, "hip"); if (a0 && a1) { const fx = (a0[0] + a1[0]) / 2, dir = hp ? Math.sign(fx - hp[0]) || 1 : 1, s1 = sOf30(S, o, A.cur.y, fx); x = fx + dir * 22 * s1 + (o.dx || 0); y = Math.max(a0[1], a1[1]) + 3 + (o.dy || 0); z = o.z ?? (A.cur.z ?? A.cur.y) + 1; } }
      const s = o.path && o._scPs != null && !o.s ? o._scPs * (o.scale || 1) : sOf30(S, o, y, x), run = scRun(o, t);
      rot += keyAt(o.tilt, t, 0);
      // body motion (local units): engine vibration, kick-start coughs (a jolt + a dark puff), bumps (nose up about the rear wheel)
      let vib = run ? Math.sin(t * 88) * (lv > 0.5 ? 1.2 : 0.45) : 0, cough = -1;
      const K = scKick(o); if (K) for (const tk of K.tries) { const u = t - tk; if (u >= 0 && u < 0.45) { cough = u; vib += -Math.sin(Math.min(1, u / 0.12) * Math.PI) * 1.6 + (u > 0.12 ? Math.sin(u * 60) * 0.8 * (1 - u / 0.45) : 0); } }
      let bump = 0; for (const tb of tl30(o.bump)) { const u = t - tb; if (u >= 0 && u < 0.5) bump = Math.max(bump, 7 * Math.sin(Math.min(1, u / 0.12) * Math.PI / 2) * (u < 0.12 ? 1 : Math.max(0, 1 - (u - 0.12) / 0.38))); }
      const st = { x, y, s, f, rot, vib, cough, bump, lv, run, dist, z: z ?? y, fo: { fallSlant: o.fallSlant, fallDir: o.fallDir } };
      o._scT = t; o._scS = st; return st;
    }
    // a local point (scooter units) → stage px with this frame's transform
    function scPt(st, q) { let [x, y] = q; if (st.bump) { const r = -st.bump * D2R, dx = x - SCO.rear, c = Math.cos(r), sn = Math.sin(r); [x, y] = [SCO.rear + dx * c - y * sn, dx * sn + y * c]; } y += st.vib; if (st.lv) { const q = scFall30(st.fo || {}, st.lv); y = q.yo + y * q.sy; } const r = st.rot * D2R, px = st.f * x * st.s, py = y * st.s; return [st.x + px * Math.cos(r) - py * Math.sin(r), st.y + px * Math.sin(r) + py * Math.cos(r)]; }
    function makeScooter(g, o) {
      const E = { g: el("g", {}, g) }, col = o.color || "#c8322a", dk = shadeHex(col, 0.72), steel = "#9aa3ab";
      E.beam = el("path", { d: "M37,-63 L170,-86 L170,-26 Z", fill: "#fff3c0", opacity: 0 }, E.g);
      E.shadow = el("ellipse", { cx: -4, cy: 2, rx: 54, ry: 9, fill: "#000", opacity: 0 }, E.g);
      // lying on its side (C pass): a near-black copy of the body (<use>) under the upper side = the thickness of the machine
      E.slab = el("use", { opacity: 0, style: "filter:grayscale(1) brightness(0.28)" }, E.g);
      E.body = el("g", {}, E.g);
      { const bid = "sc30b" + (++SC30N); E.body.setAttribute("id", bid); E.slab.setAttribute("href", "#" + bid); }
      const B = E.body;
      // wheels (behind the body): tyre, grey rim, hub + three spokes that turn
      const wheel = (cx) => { const w = el("g", {}, B); el("circle", { r: SCO.wr, fill: "#222", stroke: INK, "stroke-width": 2.4 }, w); el("circle", { r: 6, fill: "#aeb5bb", stroke: INK, "stroke-width": 1.4 }, w); const sp = el("g", {}, w); for (let k = 0; k < 3; k++) el("path", { d: `M0,0 L${f1(5.5 * Math.cos(k * 2.094))},${f1(5.5 * Math.sin(k * 2.094))}`, stroke: INK, "stroke-width": 1.3 }, sp); el("circle", { r: 1.6, fill: INK }, w); return { w, sp, cx }; };
      E.wr = wheel(SCO.rear);
      if (o.wreck) { E.wf = { w: el("g", {}, B), sp: null, cx: SCO.front }; el("ellipse", { rx: SCO.wr, ry: 6, fill: "#222", stroke: INK, "stroke-width": 2.4, transform: "rotate(38)" }, E.wf.w); el("ellipse", { rx: 6, ry: 3, fill: "#aeb5bb", stroke: INK, "stroke-width": 1.4, transform: "rotate(38)" }, E.wf.w); }
      else E.wf = wheel(SCO.front);
      // exhaust under the rear (behind the body), the kick lever, the pillion peg
      LN(B, "M-12,-15 L-44,-14 C-48,-14 -50,-15 -51,-17", "#5b6166", 4.2, 2.2);
      PK(B, "M-18,-20 L-11,-20", "none", 2.4);
      // the body: rear cowl over the back wheel, step-through floor, leg shield up to the headset
      PK(B, "M-52,-26 C-54,-36 -50,-43 -42,-44 L-4,-44 C0,-43 2,-36 0,-27 L-1,-18 L21,-18 L25,-55 C26,-61 32,-62 34,-57 L35,-30 C35,-24 31,-20 26,-17 L22,-13 L-4,-13 C-10,-13 -14,-17 -18,-21 C-22,-25 -26,-26 -32,-26 Z", col, 2.6);
      el("path", { d: "M-1,-18 L21,-18 L22,-14 L-2,-14 Z", fill: "#2f3337" }, B); // the rubber floor mat
      el("path", { d: "M23,-24 L26.5,-52", stroke: dk, "stroke-width": 2.2, fill: "none", "stroke-linecap": "round" }, B);
      el("path", { d: "M-46,-30 C-40,-34 -20,-35 -6,-33", stroke: dk, "stroke-width": 1.6, fill: "none", "stroke-linecap": "round" }, B);
      if (o.wreck) PK(B, "M27,-50 L30,-44 L28,-40 L31,-35 M33,-48 L30,-44", "none", 1.4);
      // front mudguard, the fork
      PK(B, o.wreck ? "M25,-20 C27,-26 38,-30 44,-25 L42,-21 C38,-25 30,-24 28,-17 Z" : "M24,-20 C26,-27 40,-27 43,-19 L40,-17 C38,-23 28,-23 27,-17 Z", col, 2);
      LN(B, o.wreck ? "M34,-27 L31,-14" : "M34,-27 L33,-11", "#7b838a", 3.2, 1.4);
      // seat, rear rack (+ the delivery box), tail light
      PK(B, "M-42,-44 C-43,-48 -40,-50 -34,-50 L-6,-49 C-2,-49 -1,-46 -3,-44 Z", "#262626", 2);
      LN(B, "M-51,-49 L-32,-49 M-48,-49 L-45,-43", steel, 3, 1.6);
      if (o.box) { const bc = o.boxColor || "#e2ddd0"; PK(B, "M-56,-76 L-27,-76 L-27,-50 L-56,-50 Z", bc, 2.4); el("path", { d: "M-56,-71 L-27,-71", stroke: shadeHex(bc, 0.72), "stroke-width": 1.6 }, B); PK(B, "M-46,-79 L-37,-79", "none", 2.2); }
      el("rect", { x: -54.5, y: -38, width: 3.2, height: 6, rx: 1, fill: "#d23b2f", stroke: INK, "stroke-width": 1 }, B);
      // headset, headlamp, mirror, handlebar + grip (bent down when wrecked)
      PK(B, "M18,-62 L33,-64 C35,-64 36,-61 35,-59 L20,-57 Z", col, 2);
      E.lamp = el("circle", { cx: 35.6, cy: -61.4, r: 3.2, fill: "#cfd3d6", stroke: INK, "stroke-width": 1.3 }, B);
      LN(B, "M22,-63 L19,-76", "#5b6166", 2, 0.9); el("ellipse", { cx: 19, cy: -77.5, rx: 3.4, ry: 2.2, fill: "#cfd8de", stroke: INK, "stroke-width": 1.3 }, B);
      LN(B, o.wreck ? "M21,-62 L14,-58" : "M21,-62 L12,-66", "#5b6166", 3.6, 1.8);
      PK(B, o.wreck ? "M14,-58 L10,-56" : "M13,-66 L9,-67.5", "none", 4.6);
      E.grip = o.wreck ? [12, -57] : [11, -66.5];
      // the kick-start lever on the near side of the engine cover (C pass): steel arm + pedal, pivot boss
      E.lever = LN2(B, "#aeb5bb", 3.6, 1.6);
      el("circle", { cx: SC_KICK.pivot[0], cy: SC_KICK.pivot[1], r: 2.2, fill: "#5b6166", stroke: INK, "stroke-width": 1.2 }, B);
      // lying on its side: a dark copy of the silhouette near the ground under the upper side = the thickness of the machine (C pass)
      E.lamp.setAttribute("data-k", "lamp");
      // exhaust puffs, kick-start coughs, horn rings (local units)
      E.puffs = Array.from({ length: 6 }, () => el("circle", { r: 3, fill: "#8a8f94", opacity: 0 }, E.g));
      E.cough = Array.from({ length: 3 }, () => el("circle", { r: 4, fill: "#4a4d50", opacity: 0 }, E.g));
      E.rings = Array.from({ length: 3 }, () => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, E.g));
      return E;
    }
    function drawScooter(E, o, t, on, S) {
      E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const st = scState(o, t, S); o._z = st.z;
      const FL = st.lv ? scFall30(o, st.lv) : null;
      E.g.setAttribute("transform", `translate(${f2(st.x)},${f2(st.y)})` + (st.rot ? ` rotate(${f2(st.rot)})` : "") + ` scale(${f3(st.f * st.s)},${f3(st.s)})`);
      E.body.setAttribute("transform", (FL ? `translate(0,${f2(FL.yo)}) scale(1,${f3(FL.sy)}) ` : "") + (st.bump ? `rotate(${f2(-st.bump)},${SCO.rear},0) ` : "") + `translate(0,${f2(st.vib)})`);
      E.slab.setAttribute("opacity", FL && st.lv > 0.6 ? 1 : 0); if (FL) E.slab.setAttribute("transform", `translate(0,${f2(FL.ys - FL.yo)})`);
      E.shadow.setAttribute("opacity", f3(0.22 * st.lv)); E.shadow.setAttribute("ry", f1(3 + 9 * st.lv));
      { const kk = scKickAt(o, t), lv = kk ? kk.lever : 0, a = lerp(SC_KICK.up, SC_KICK.down, lv), [px, py] = SC_KICK.pivot, ex = px + Math.cos(a) * SC_KICK.len, ey = py + Math.sin(a) * SC_KICK.len, nx = -Math.sin(a) * 2.6, ny = Math.cos(a) * 2.6;
        setLN2(E.lever, `M${f1(px)},${f1(py)} L${f1(ex)},${f1(ey)} M${f1(ex - nx * 0.4 - 2.2)},${f1(ey - ny * 0.4)} L${f1(ex + 2.6)},${f1(ey)}`); }
      const roll = st.dist / (SCO.wr * st.s) / D2R * st.f, spin = st.lv > 0.5 && st.run ? t * 1700 : 0;
      E.wr.w.setAttribute("transform", `translate(${SCO.rear},${-SCO.wr})`); E.wr.sp.setAttribute("transform", `rotate(${f1(roll + spin)})`);
      E.wf.w.setAttribute("transform", `translate(${SCO.front},${-SCO.wr})`); if (E.wf.sp) E.wf.sp.setAttribute("transform", `rotate(${f1(roll)})`);
      const lit = on30(o.lights, t, 1e9) && st.lv < 0.5;
      E.lamp.setAttribute("fill", lit ? "#fff6c8" : "#cfd3d6"); E.beam.setAttribute("opacity", lit ? 0.22 : 0);
      const roar = st.run && st.lv > 0.5;
      const EX = FL ? [SCO.exhaust[0], FL.yo + SCO.exhaust[1] * FL.sy] : SCO.exhaust;
      E.puffs.forEach((p, k) => { const age = (t * (roar ? 2.2 : 1.5) + k / 6) % 1, [ex, ey] = EX; p.setAttribute("cx", f1(ex - age * (roar ? 34 : 22))); p.setAttribute("cy", f1(ey - age * (roar ? 22 : 12))); p.setAttribute("r", f1((roar ? 4 : 2.4) + age * (roar ? 12 : 7))); p.setAttribute("opacity", st.run ? f3((roar ? 0.6 : 0.42) * (1 - age)) : 0); });
      E.cough.forEach((p, k) => { const u = st.cough - k * 0.05; if (u < 0 || u > 0.7) { p.setAttribute("opacity", 0); return; } const [ex, ey] = EX; p.setAttribute("cx", f1(ex - 4 - u * 30 - k * 4)); p.setAttribute("cy", f1(ey - u * 14 - k * 2)); p.setAttribute("r", f1(4 + u * 16)); p.setAttribute("opacity", f3(0.75 * (1 - u / 0.7))); });
      const hs = since30(o.horn, t, 0.6);
      E.rings.forEach((p, i) => { if (hs < 0 || st.lv > 0.5) { p.setAttribute("opacity", 0); return; } const age = ((hs + i * 0.1) % 0.3) / 0.3, r = 4 + 12 * age; p.setAttribute("d", `M${f1(40 + r * 0.5)},${f1(-62 - r)} A${f1(r)},${f1(r)} 0 0,1 ${f1(40 + r * 0.5)},${f1(-62 + r)}`); p.setAttribute("opacity", f3(0.95 * (1 - age))); });
    }
    OBJ.scooter = {
      make: (g, o) => makeScooter(g, o),
      draw: (E, o, t, on, S) => drawScooter(E, o, t, on, S),
      seat(o, sk, t, S) {
        const k = SCO.alias[sk] || (SCO.seats[sk] ? sk : "rider"), st = scState(o, t, S), p = scPt(st, SCO.seats[k]);
        const kk = k === "rider" ? scKickAt(o, t) : null;
        return { x: p[0], y: p[1], s: st.s, face: st.f, rot: st.rot + (st.bump ? -st.f * st.bump : 0), z: st.z + (k === "rider" ? 1 : 0.6), pose: kk ? kk.pose : k === "rider" ? "ride_scooter" : "ride_scooter_pillion" };
      },
    };

    // ================================================================ roll_cage (E030 #2: the Day 27 mass kill) + coins + coin_carpet
    // { type: "roll_cage", id, path: [[x, y]…] (stage px: the ramp from where the cages stand down into the tunnel; a smooth curve
    //   through the points; size follows the plate's ground along it), t0? (0: the brake off / the shove of the first cage), count? (1),
    //   gap? (s between cages, 1.1), queue? (px: cages after the first wait in line behind the start; without it each appears at its
    //   start time), v0? (u/s, 30), acc? (u/s², 120: gathers speed down the slope, never slows), plough? (bodies a cage knocks down
    //   before it jams, 4), pile? (u: a later cage stops this far short of the one before, 40), tip? (deg, 55: how far a jammed cage
    //   tips over), crowds? (indexes of the stage crowds it hits; default all), crash? (u: radius of the dead killed where a cage jams,
    //   46; ×1.9 knocked down and getting up), coins? (true: each jammed cage's sacks burst into a `coins` spray; n per cage, 70),
    //   shake? (px, 4 per jam; false = none), tear?: { actor, hand? (1), at? } (the last cage tears out of that hand: a white impact
    //   star at the fist), state?: "crushed" (aftermath: every cage already jammed, tipped and burst at the path's end), s?, scale?,
    //   color? (#9aa3ab steel), sack? (#a39e91 canvas), face? } — a steel roll cage on four castors, mesh sides, two shelves, packed with
    //   grey canvas coin sacks (44 × 108 rig units ≈ 0.8 × 1.9 m). The dead in the path go down flat under it (the crowd kill events of
    //   the tank pass: thrown, lying still, eyes closed), the cage rattles, sways and leaves speed lines, jams in the pile, tips, its
    //   mesh buckles and the sacks split into silver hail. Each cage sorts with the actors at its own ground y.
    const RC = { w: 22, h: 108, dx: 13, dy: -9, base: -8 };
    const sackD = (cx, yb, w, h) => `M${f1(cx - w / 2)},${f1(yb)} C${f1(cx - w / 2 - 2)},${f1(yb - h * 0.62)} ${f1(cx - w * 0.32)},${f1(yb - h)} ${f1(cx - 3)},${f1(yb - h * 0.94)} L${f1(cx - 2)},${f1(yb - h - 4)} L${f1(cx + 2)},${f1(yb - h - 4)} L${f1(cx + 3)},${f1(yb - h * 0.94)} C${f1(cx + w * 0.32)},${f1(yb - h)} ${f1(cx + w / 2 + 2)},${f1(yb - h * 0.62)} ${f1(cx + w / 2)},${f1(yb)} Z`;
    const sackBurstD = (cx, yb, w, h) => `M${f1(cx - w / 2 - 3)},${f1(yb)} C${f1(cx - w / 2 - 2)},${f1(yb - h * 0.4)} ${f1(cx - w * 0.2)},${f1(yb - h * 0.55)} ${f1(cx - 2)},${f1(yb - h * 0.42)} L${f1(cx + 1)},${f1(yb - h * 0.58)} L${f1(cx + 4)},${f1(yb - h * 0.36)} C${f1(cx + w * 0.3)},${f1(yb - h * 0.5)} ${f1(cx + w / 2 + 3)},${f1(yb - h * 0.3)} ${f1(cx + w / 2 + 3)},${f1(yb)} Z`;
    // C pass (2026-11-07): the cage is a box in 3D (RC3: L along the travel × W across × H frame, on castors b high). Its long axis
    // follows the path heading on the ground — side view when the path runs across the frame, front / back view when it runs in depth,
    // every angle between — projected with the plate's depth slant (persp [ox, oy]: a step into depth moves ox toward the frame centre
    // and oy up the screen per unit); it scales with the path's own `s` (or the plate's ground). Faces turned away are drawn first
    // (dark, dim mesh), then the floor, shelves and sacks (deepest first, tipped with the cage), then the near mesh and frame.
    const RC3 = { L: 44, W: 40, H: 108, b: 8, lv: [10, 44, 77], sh: [42, 75] };
    const RC3F = { front: [[1, 2, 6, 5], "W"], back: [[0, 3, 7, 4], "W"], left: [[0, 1, 5, 4], "L"], right: [[3, 2, 6, 7], "L"] };
    const LN2 = (g, col, wi, wc) => ({ a: el("path", { fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), b: el("path", { fill: "none", stroke: col, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
    const setLN2 = (q, d) => { q.a.setAttribute("d", d); q.b.setAttribute("d", d); };
    function makeCage(o, k) {
      const G = el("g", {}, null), steel = o.color || "#9aa3ab", sk = o.sack || "#a39e91";
      const C = { G, k };
      C.spill = el("g", { opacity: 0 }, G);
      for (let i = 0; i < 26; i++) { const u = hh30(i, k + 3), v = hh30(i, k + 9); el("ellipse", { cx: f1(-30 + u * 64), cy: f1(-8 + v * 16), rx: 2.6, ry: 1.2, fill: "#d3d8dc", stroke: "#6b7379", "stroke-width": 0.5 }, C.spill); }
      C.speed = Array.from({ length: 4 }, () => el("path", { stroke: "#e8ecef", "stroke-width": 2.2, "stroke-linecap": "round", fill: "none", opacity: 0 }, G));
      C.cast = Array.from({ length: 4 }, () => { const w = el("g", {}, G); return { w, stem: el("path", { stroke: INK, "stroke-width": 2, fill: "none" }, w), c: el("circle", { r: 4, fill: "#262626", stroke: INK, "stroke-width": 1.4 }, w), sp: el("path", { stroke: "#8a9096", "stroke-width": 1.2, fill: "none" }, w) }; });
      C.backFill = el("path", { fill: "#2a2e31", opacity: 0.55 }, G);
      C.backMesh = el("path", { stroke: "#5d646a", "stroke-width": 0.9, fill: "none", opacity: 0.8 }, G);
      C.backEdge = LN2(G, shadeHex(steel, 0.78), 3.4, 1.6);
      C.floor = el("path", { fill: "#3b3f44", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, G);
      // three levels: (a shelf) + four sacks each (whole / burst), re-ordered by depth every frame
      C.lv = [0, 1, 2].map((j) => {
        const Lg = el("g", {}, G), shelf = j ? el("path", { fill: shadeHex(steel, 0.5), stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, Lg) : null, Sg = el("g", {}, Lg);
        const sacks = [0, 1, 2, 3].map((i) => {
          const g = el("g", {}, Sg), w = 19 + ((i + j) % 2) * 2, h = 27 - ((i + j * 2) % 3), col = (i + j) % 3 === 1 ? shadeHex(sk, 0.86) : sk;
          const whole = el("g", {}, g);
          PK(whole, sackD(0, 0, w, h), col, 1.8);
          el("path", { d: `M-3,${f1(-h + 5)} L3,${f1(-h + 4)}`, stroke: INK, "stroke-width": 1.6 }, whole);
          el("path", { d: `M${f1(-w * 0.28)},-3 C${f1(-w * 0.3)},${f1(-h * 0.4)} ${f1(-w * 0.15)},${f1(-h * 0.6)} -3,${f1(-h * 0.7)}`, stroke: shadeHex(col, 0.78), "stroke-width": 1.2, fill: "none" }, whole);
          const burst = el("g", { opacity: 0 }, g); PK(burst, sackBurstD(0, 0, w, h), col, 1.8);
          return { g, whole, burst, u: (i % 2 ? 1 : -1) * (RC3.L / 4 - 1), v: (i < 2 ? -1 : 1) * (RC3.W / 4 - 1) };
        });
        return { shelf, Sg, sacks };
      });
      C.floorF = el("path", { fill: "#3b3f44", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, G); // the base when it is turned to the camera (tipped)
      C.frontMesh = el("path", { stroke: "#4d5459", "stroke-width": 0.9, fill: "none", opacity: 0.9 }, G);
      C.frontEdge = LN2(G, steel, 4.2, 2);
      C.crumple = el("path", { stroke: INK, "stroke-width": 1.6, fill: "none", opacity: 0 }, G);
      C.dust = Array.from({ length: 7 }, () => el("ellipse", { fill: "#cdc4b2", opacity: 0 }, G));
      return C;
    }
    // the ground axes of a cage this frame: T = the travel direction on the ground (x across, d into depth), the projection slant
    function rcAxes30(o, q, twist) {
      const ox = o.persp ? o.persp[0] : clamp((960 - q.x) / 2400, -0.32, 0.32), oy = o.persp ? o.persp[1] : 0.38;
      let gx, gd;
      if (o.view != null) { const a = (typeof o.view === "number" ? o.view : { side: 0, front: 90, back: -90 }[o.view] ?? 0) * D2R, fx = Math.sign(q.tx) || o.face || 1; gx = Math.cos(a) * fx; gd = -Math.sin(a); }
      else { gd = -q.ty / oy; gx = q.tx - gd * ox; }
      if (Math.hypot(gx, gd) < 1e-6) gx = o.face || 1;
      const h = Math.atan2(gd, gx) + (twist || 0) * D2R;
      return { ox, oy, Tx: Math.cos(h), Td: Math.sin(h) };
    }
    // the cage run: pure function of the shot (computed once at mount): each cage's start, jam time / place, tip, its kills
    function rcPlan(o, S) {
      if (o._rcPlan) return o._rcPlan;
      const B = pathBuild30(o.path, S), n = o.count ?? 1, gap = o.gap ?? 1.1, t0 = o.t0 ?? 0, v0 = o.v0 ?? 30, acc = o.acc ?? 120, plough = o.plough ?? 4, pile = o.pile ?? 40;
      const crash = o.crash ?? 46, H = (S && S.shotDur) || 12, plan = { B, cages: [], ev: [] };
      const lOf = (u) => (u <= 0 ? 0 : v0 * u + 0.5 * acc * u * u);
      const crowds = S ? S.crowds.map((cw, ci) => ({ cw, ci })).filter(({ cw, ci }) => cw.C.kind !== "animal" && (!o.crowds || o.crowds.includes(ci))) : [];
      const dead = new Set();
      const memPos = (cw, m, t) => crowdState(cw.C, m, crowdClock(cw.C, t));
      let prevStop = null, prevS = null;
      for (let k = 0; k < n; k++) {
        const ts = t0 + k * gap, cg = { k, t0: ts, stopT: null, stopL: B.total, hits: 0, tipSign: 1, hh: hh30(k, 5) };
        if (o.state === "crushed") { cg.stopT = -1e9; cg.stopL = Math.max(0, B.total - k * pile * 0.9); const p = pathAt30(B, cg.stopL); cg.f = p.f || o.face || 1; cg.tipSign = cg.f * (k % 2 ? 0.7 : 1); cg.tipDir = k % 2 ? 0.7 : 1; plan.cages.push(cg); continue; }
        const lim = prevStop != null ? Math.max(0, prevStop - pile) : B.total;
        for (let t = ts; t < ts + 30 && t < H + 6; t += 1 / 60) {
          const l = lOf(t - ts);
          if (l >= lim) { cg.stopT = ts + (function () { let lo = 0, hi = t - ts; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (lOf(m) < lim) lo = m; else hi = m; } return hi; })(); cg.stopL = lim; break; }
          const p = pathAt30(B, l), s = psc30(S, o, p), rx = (RC.w + 8) * s, ry = Math.max(14 * s, Math.abs(p.ty) * 26 * s);
          for (const { cw, ci } of crowds) cw.m.forEach((m, i) => {
            const key = ci + ":" + i; if (dead.has(key)) return;
            const q = memPos(cw, m, t), ex = (q.x - p.x) / rx, ey = (q.y - p.y) / ry; if (ex * ex + ey * ey >= 1) return;
            dead.add(key); cg.hits++;
            const vel = acc * (t - ts) + v0, side = Math.abs(p.tx) > 0.3 ? Math.sign(p.tx) : q.x >= p.x ? 1 : -1, ms = scaleAt(S.plate, q.y, q.x, cw.C.ground) * (cw.C.scale || 1);
            plan.ev.push({ ci, i, e: { kind: "kill", t: crowdClock(cw.C, t), dir: side, u0: clamp(vel / 420, 0.22, 0.8), h: hh30(i, ci + 11), thr: 0.55, dy: p.ty * 22 * ms, lie: hh30(i, ci + 2) < 0.6 ? "lie_back" : "lie_side", _rc30: true, rs: (prevS = rcStyle30(o, "plough", hh30(i, ci * 7 + k * 13 + 31), vel, prevS)), ts: t, tx: p.tx, ty: p.ty, lh: l, _x: rcX30({ cg, plan, o, S }) } });
          });
          if (cg.hits >= plough) { cg.stopT = t + 0.08; cg.stopL = Math.min(B.total, lOf(t + 0.08 - ts)); break; }
        }
        if (cg.stopT == null) { let lo = 0, hi = 40; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lOf(m) < B.total) lo = m; else hi = m; } cg.stopT = ts + hi; cg.stopL = B.total; }
        const p = pathAt30(B, cg.stopL), s = psc30(S, o, p); cg.s = s; cg.f = p.f || o.face || 1; cg.tipSign = cg.f * (k % 3 === 2 ? -0.6 : 1); cg.tipDir = k % 3 === 2 ? -0.6 : 1; cg.vStop = v0 + acc * (cg.stopT - ts); cg.at = [p.x, p.y]; cg.tan = [p.tx, p.ty];
        // the jam: the dead round it go down (inside crash: killed; out to ×1.9: knocked onto their backsides, getting up)
        for (const { cw, ci } of crowds) cw.m.forEach((m, i) => {
          const key = ci + ":" + i; if (dead.has(key)) return;
          const q = memPos(cw, m, cg.stopT), d = Math.hypot((q.x - p.x) / s, ((q.y - p.y) / s) * 1.8); if (d >= crash * 1.9) return;
          const ms = scaleAt(S.plate, q.y, q.x, cw.C.ground) * (cw.C.scale || 1), dir = q.x >= p.x ? 1 : -1;
          if (d < crash) { dead.add(key); plan.ev.push({ ci, i, e: { kind: "kill", t: crowdClock(cw.C, cg.stopT + 0.03 + d / 900), dir, u0: 0.3 + 0.3 * (1 - d / crash), h: hh30(i, ci + 13), thr: 0.6, dy: (q.y - p.y) * 0.2, lie: hh30(i, ci + 4) < 0.5 ? "lie_back" : "lie_side", _rc30: true, rs: (prevS = rcStyle30(o, "jam", hh30(i, ci * 5 + k * 11 + 17), cg.vStop, prevS)), ts: cg.stopT + 0.03 + d / 900, jam: true, tx: p.tx, ty: p.ty, lh: cg.stopL, _x: rcX30({ cg, plan, o, S }) } }); }
          else plan.ev.push({ ci, i, e: { kind: "knock", t: crowdClock(cw.C, cg.stopT + 0.05 + d / 700), fall: 0.5, sit: 1 + 1.3 * hh30(i, ci + 17), rise: 1.1, px: dir * 18 * ms, py: (q.y - p.y) * 0.06, _rc30: true } });
        });
        prevStop = cg.stopL; plan.cages.push(cg);
      }
      return (o._rcPlan = plan);
    }
    function rcCageState(o, plan, cg, t, S) {
      const crushed = o.state === "crushed", ts = cg.t0, v0 = o.v0 ?? 30, acc = o.acc ?? 120;
      let l, v = 0, tau = -1;
      if (crushed) { l = cg.stopL; tau = 9; }
      else if (t < ts) l = 0; else if (t < cg.stopT) { const u = t - ts; l = v0 * u + 0.5 * acc * u * u; v = v0 + acc * u; } else { l = cg.stopL; tau = t - cg.stopT; }
      let p = pathAt30(plan.B, l);
      if (!crushed && t < ts && o.queue && cg.k > 0) { const a = plan.B.P[0], b = plan.B.P[Math.min(4, plan.B.P.length - 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; p = { ...p, x: a[0] - ((b[0] - a[0]) / d) * o.queue * cg.k, y: a[1] - ((b[1] - a[1]) / d) * o.queue * cg.k }; }
      const s = p.s != null ? p.s * (o.scale || 1) : sOf30(S, o, p.y, p.x), f = tau >= 0 ? cg.f : p.f || o.face || 1;
      return { x: p.x, y: p.y, s, f, l, v, tau, tx: p.tx, ty: p.ty, vis: crushed || cg.k === 0 || o.queue || t >= ts - 0.02 };
    }
    function drawCage(o, plan, C, t, S, layer) {
      const cg = plan.cages[C.k], q = rcCageState(o, plan, cg, t, S);
      C.G.setAttribute("opacity", q.vis ? 1 : 0); if (!q.vis) return;
      if (layer) layer.o.z = q.y + (q.tau >= 0 ? 0.5 : 0);
      const { L, W, H, b } = RC3;
      // jammed: tips about its leading (or, one in three, trailing) bottom edge — a fast fall, one bounce, settles — slews round a
      // little and its mesh buckles; rolling: a sway about the long axis and a rattle bounce
      let tip = 0, sway = 0, jy = 0, twist = 0;
      if (q.tau >= 0) {
        const T = (o.tip ?? 55) * (0.75 + 0.45 * cg.hh) * (cg.tipDir ?? 1), u = q.tau;
        tip = T * (u < 0.32 ? EASE.in(u / 0.32) : 1 - 0.12 * Math.sin(Math.min(1, (u - 0.32) / 0.3) * Math.PI) * Math.max(0, 1 - (u - 0.32) / 0.3));
        twist = (cg.hh - 0.5) * 44 * EASE.out(clamp(u / 0.3, 0, 1));
      } else if (q.v > 0) { sway = Math.sin(t * 11 + C.k * 1.7) * Math.min(4, q.v / 80); jy = Math.abs(Math.sin(t * 23 + C.k)) * Math.min(2.2, q.v / 140); }
      const bent = q.tau >= 0 ? clamp(q.tau / 0.3, 0, 1) : 0, X = rcAxes30(o, q, twist), Nx = -X.Td, Nd = X.Tx;
      const ta = tip * D2R, ct = Math.cos(ta), st = Math.sin(ta), pu = tip >= 0 ? L / 2 : -L / 2, sa = sway * D2R, cs = Math.cos(sa), ss = Math.sin(sa);
      // local (u along, v across, h up) → world (x, d, h) → screen units
      const W3 = (u, v, h) => {
        if (bent && h > b + 2) { const k = (h - b) / H; h = b + (h - b) * (1 - 0.07 * bent); u += 6 * bent * k * (tip >= 0 ? 1 : -1); v += 4 * bent * k * (cg.hh > 0.5 ? 1 : -1); }
        if (sway) { const v2 = v * cs - h * ss; h = v * ss + h * cs; v = v2; }
        h += jy;
        if (tip) { const du = u - pu; u = pu + du * ct + h * st; h = -du * st + h * ct; }
        return [u * X.Tx + v * Nx, u * X.Td + v * Nd, h];
      };
      const P2 = (w) => [w[0] + w[1] * X.ox, -w[2] - w[1] * X.oy];
      const V3 = [-X.ox, 1, -X.oy];
      const cw = [[-L / 2, -W / 2, b], [L / 2, -W / 2, b], [L / 2, W / 2, b], [-L / 2, W / 2, b]];
      const C3 = [...cw, ...cw.map((p) => [p[0], p[1], b + H])].map((p) => W3(p[0], p[1], p[2])), C2 = C3.map(P2);
      const mid3 = W3(0, 0, b + H / 2);
      C.G.setAttribute("transform", `translate(${f2(q.x)},${f2(q.y)}) scale(${f3(q.s)})`);
      const pt = (p) => `${f1(p[0])},${f1(p[1])}`, L2 = (a, c, u) => [lerp(a[0], c[0], u), lerp(a[1], c[1], u)];
      let bF = "", bM = "", bE = "", fM = "", fE = "", best = null;
      for (const [nm, [ix, kind]] of Object.entries(RC3F)) {
        const F = ix.map((i) => C3[i]), n = [0, 1, 2].map((j) => (F[0][j] + F[1][j] + F[2][j] + F[3][j]) / 4 - mid3[j]), dot = n[0] * V3[0] + n[1] * V3[1] + n[2] * V3[2];
        const [A, B, Cc, D] = ix.map((i) => C2[i]), n1 = Math.round((kind === "W" ? W : L) / 7), n3 = Math.round(H / 7);
        let m = ""; for (let i = 1; i < n1; i++) m += `M${pt(L2(A, B, i / n1))} L${pt(L2(D, Cc, i / n1))} `; for (let i = 1; i < n3; i++) m += `M${pt(L2(A, D, i / n3))} L${pt(L2(B, Cc, i / n3))} `;
        const e = `M${pt(A)} L${pt(B)} L${pt(Cc)} L${pt(D)} Z `;
        if (dot >= 0) { bF += e; bM += m; bE += e; } else { fM += m; fE += e; if (!best || dot < best.dot) best = { dot, A, B, Cc, D }; }
      }
      // the shelves' outline on the near faces + the open top's rim
      const shelfQ = (h) => [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]].map((p) => P2(W3(p[0], p[1], h)));
      const top = [4, 5, 6, 7].map((i) => C2[i]); fE += `M${pt(top[0])} L${pt(top[1])} L${pt(top[2])} L${pt(top[3])} Z `;
      C.backFill.setAttribute("d", bF); C.backMesh.setAttribute("d", bM); setLN2(C.backEdge, bE);
      { const fl = `M${pt(C2[0])} L${pt(C2[1])} L${pt(C2[2])} L${pt(C2[3])} Z`, n = [0, 1, 2].map((j) => (C3[0][j] + C3[1][j] + C3[2][j] + C3[3][j]) / 4 - mid3[j]), fr = n[0] * V3[0] + n[1] * V3[1] + n[2] * V3[2] < 0; C.floor.setAttribute("d", fr ? "" : fl); C.floorF.setAttribute("d", fr ? fl : ""); }
      C.frontMesh.setAttribute("d", fM); setLN2(C.frontEdge, fE);
      // shelves + sacks (deepest first; each sack stands up the cage's own up direction)
      const bur = q.tau >= 0.1 && o.coins !== false ? 1 : 0;
      C.lv.forEach((Lv, j) => {
        if (Lv.shelf) { const Q = shelfQ(RC3.sh[j - 1]); Lv.shelf.setAttribute("d", `M${pt(Q[0])} L${pt(Q[1])} L${pt(Q[2])} L${pt(Q[3])} Z`); }
        const hb = RC3.lv[j];
        Lv.sacks.map((sk) => { const w = W3(sk.u, sk.v, hb), up = W3(sk.u, sk.v, hb + 10), p = P2(w), p2 = P2(up); return { sk, d: w[1], p, a: Math.atan2(p2[0] - p[0], -(p2[1] - p[1])) / D2R }; })
          .sort((A2, B2) => B2.d - A2.d).forEach(({ sk, p, a }) => { Lv.Sg.appendChild(sk.g); sk.g.setAttribute("transform", `translate(${f1(p[0])},${f1(p[1])}) rotate(${f1(a)})`); sk.whole.setAttribute("opacity", 1 - bur); sk.burst.setAttribute("opacity", bur); });
      });
      // buckled mesh: two creases across the most open near side
      if (best && bent) { const { A, B, Cc, D } = best, Q = (u, v) => L2(L2(A, B, u), L2(D, Cc, u), v); C.crumple.setAttribute("d", `M${pt(Q(0.06, 0.32))} L${pt(Q(0.48, 0.47))} L${pt(Q(0.94, 0.38))} M${pt(Q(0.08, 0.72))} L${pt(Q(0.55, 0.6))} L${pt(Q(0.95, 0.8))}`); C.crumple.setAttribute("opacity", f2(bent)); }
      else C.crumple.setAttribute("opacity", 0);
      // castors (the frame bottom stands on them) — spokes turn with the distance rolled
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c], i) => { const Cw = C.cast[i], w0 = W3(a * (L / 2 - 4), c * (W / 2 - 4), 4), w1 = W3(a * (L / 2 - 4), c * (W / 2 - 4), b), p0 = P2(w0), p1 = P2(w1); Cw.stem.setAttribute("d", `M${pt(p0)} L${pt(p1)}`); Cw.c.setAttribute("cx", f1(p0[0])); Cw.c.setAttribute("cy", f1(p0[1])); Cw.sp.setAttribute("d", `M${f1(p0[0] - 2.6)},${f1(p0[1])} L${f1(p0[0] + 2.6)},${f1(p0[1])}`); Cw.sp.setAttribute("transform", `rotate(${f1((q.l / 4) / D2R)},${f1(p0[0])},${f1(p0[1])})`); });
      // speed lines trail from the back edge, against the travel on the screen
      const sp = clamp((q.v - 120) / 260, 0, 1), tdx = X.Tx + X.Td * X.ox, tdy = -X.Td * X.oy, tl = Math.hypot(tdx, tdy) || 1;
      C.speed.forEach((p, i) => { const h = 20 + i * 24, a = P2(W3(-L / 2, (i % 2 ? 1 : -1) * W * 0.3, h)), len = 30 + 40 * sp + (i % 2) * 14, ph = (t * 7 + i * 0.37) % 1, o0 = 8 + ph * 10; p.setAttribute("d", `M${f1(a[0] - (tdx / tl) * o0)},${f1(a[1] - (tdy / tl) * o0)} L${f1(a[0] - (tdx / tl) * (o0 + len))},${f1(a[1] - (tdy / tl) * (o0 + len))}`); p.setAttribute("opacity", f3(0.75 * sp * (1 - ph * 0.5))); });
      // the silver spill on the ground ahead of it once the sacks split
      if (bur) { const lead = P2([X.Tx * (L / 2 + 8), X.Td * (L / 2 + 8), 0]); C.spill.setAttribute("transform", `translate(${f1(lead[0])},${f1(lead[1])})`); C.spill.setAttribute("opacity", 1); } else C.spill.setAttribute("opacity", 0);
      // dust: kicked up where it jams
      C.dust.forEach((d, i) => { const u = q.tau - i * 0.03; if (u < 0 || u > 1.3) { d.setAttribute("opacity", 0); return; } const a = (i / 7) * Math.PI * 2, r = 10 + 46 * EASE.out(Math.min(1, u / 0.9)); d.setAttribute("cx", f1(Math.cos(a) * r * 1.1)); d.setAttribute("cy", f1(-6 - Math.abs(Math.sin(a)) * r * 0.35 - u * 10)); d.setAttribute("rx", f1(10 + 16 * u)); d.setAttribute("ry", f1(5 + 7 * u)); d.setAttribute("opacity", f3(0.55 * (1 - u / 1.3))); });
    }
    // C pass (2026-11-07): how the dead go down under a cage — varied like motion 8's fight falls, chosen per body (seeded) and
    // believable for a heavy steel cart: most knocked flat (backward when it faced the cage, forward when hit from behind), some
    // thrown ahead, some dragged down UNDER it (drawn behind the cage while it rolls over them / once it has jammed on them), a few
    // spun aside or folding to their knees. Every one lies still afterwards, eyes closed, a dry dust puff on the body at the hit
    // and on the ground where it lands. `falls` on the roll_cage: [names] (equal weights) | { name: weight } restricts / weights them.
    const RC_FALLS = {
      plough: { flat: 0.42, thrown: 0.2, under: 0.2, spin: 0.12, knees: 0.06 },
      jam: { crumple: 0.24, flat: 0.26, under: 0.22, knees: 0.14, spin: 0.08, thrown: 0.06 },
    };
    const RC_FALL_KEY = { thrown: ["thrown", 0.75], spin: ["spin", 0.72], crumple: ["crumple", 0.66], knees: ["knees", 0.9], under: ["fwd", 0.42] };
    function rcStyle30(o, kind, r, vel, prev) {
      let W = RC_FALLS[kind];
      if (Array.isArray(o.falls) && o.falls.length) W = Object.fromEntries(o.falls.filter((n) => RC_FALLS.jam[n] != null || n === "flat").map((n) => [n, 1]));
      else if (o.falls && typeof o.falls === "object") W = o.falls;
      W = { ...W }; if (kind === "plough" && W.thrown != null && vel > 260) W.thrown *= 1.8; // a fast cage throws more of them
      const names = Object.keys(W).filter((n) => W[n] > 0); if (!names.length) return "flat";
      const pick = (x) => { const tot = names.reduce((a, n) => a + W[n], 0); let acc = 0; for (const n of names) { acc += W[n] / tot; if (x < acc) return n; } return names[names.length - 1]; };
      let s = pick(r); if (s === prev && names.length > 1) s = pick((r + 0.37) % 1); // never the same fall twice in a row
      return s;
    }
    const SHUT30 = { eyes: "closed", mouth: "none", noBlink: true };
    const rcX30 = (ctx) => () => ctx; // the cage context of a kill event as a function (events stay JSON-safe: validate serializes the crowds)
    function rcFall30(C, m, e, tau, sh, dx, dy, plate, z) {
      const cs = crowdState(C, m, e.t - sh), x0 = cs.x + dx, y0 = cs.y + dy, ms = scaleAt(plate, y0, x0, C.ground) * (C.scale || 1);
      const f0 = cs.mv && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.phased && cs.P.face !== undefined ? phaseFace(cs.P, x0, m.face) : cs.dir || m.face || 1;
      const tx = e.tx || 0, ty = e.ty || 0, across = Math.abs(tx) > 0.3, tsx = Math.sign(tx) || e.dir || 1;
      let key, dur, face = f0, push = [0, 0], lift = 0;
      const sp = 0.5 + 0.5 * (e.u0 ?? 0.5), hh = e.h ?? 0.5;
      let rs = e.rs; if (rs === "thrown" && across && f0 === tsx) rs = "flat"; // thrown back only when it faced the cage
      if (rs === "flat") { const back = across ? f0 === -tsx : hh < 0.5; key = back ? "back" : "fwd"; dur = 0.62; push = [tx * 46 * sp + (across ? 0 : (back ? -f0 : f0) * 14), ty * 30 * sp]; }
      else if (rs === "under") { key = across && f0 === -tsx ? "back" : "fwd"; dur = 0.42; push = [tx * 18, ty * 14]; }
      else if (rs === "thrown") { [key, dur] = RC_FALL_KEY.thrown; push = [tx * 120 * sp + (across ? 0 : -f0 * 40), ty * 60 * sp]; lift = (24 + 40 * sp) * (0.8 + 0.4 * hh); }
      else if (rs === "spin") { [key, dur] = RC_FALL_KEY.spin; const side = e.dir || 1; push = [tx * 30 + side * (across ? 10 : 46), ty * 20 + (across ? 12 : 0)]; }
      else { [key, dur] = RC_FALL_KEY[rs] || RC_FALL_KEY.crumple; push = [tx * 12, ty * 8]; }
      if (e.jam) { push[0] += (e.dir || 1) * (8 + 22 * hh); push[1] += (hh - 0.5) * 10; } // the jam flings them out round the pile
      const J0 = joints(z ? POSE.z_stand() : POSE.stand()), J = downJ(key, tau, J0, dur), pu = EASE.out(clamp(tau / (dur * 0.7), 0, 1));
      const ul = clamp(tau / (dur * 0.55), 0, 1), hgt = lift ? lift * 4 * ul * (1 - ul) * ms : 0;
      const x = x0 + push[0] * ms * pu, y = y0 + push[1] * ms * pu;
      // under the cage: drawn behind it while it passes over / once it has jammed on top
      let cy = y;
      const X3 = e._x && e._x();
      if (e.rs === "under" && X3) { const tS = e.ts + tau, q = rcCageState(X3.o, X3.plan, X3.cg, tS, X3.S); if (q.tau >= 0 || q.l - e.lh < RC3.L * 1.6) cy = Math.min(y, q.y - 1); }
      m.cy = cy;
      draw(m.F, { x, y: y - hgt, s: ms, face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.14 ? SHUT30 : null, t: tau, noShadow: !!hgt });
      bodyPuff(m.F, J, tau, true);
      // ground dust where it lands
      if (!m.F._d30) m.F._d30 = el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g);
      const ua = tau - dur * 0.6;
      if (ua < 0 || ua > 0.7) m.F._d30.setAttribute("opacity", 0);
      else { m.F._d30.setAttribute("cx", f1(key === "back" || key === "thrown" || key === "spin" ? -18 : 18)); m.F._d30.setAttribute("cy", f1(-2 - 6 * ua)); m.F._d30.setAttribute("rx", f1(9 + 20 * ua)); m.F._d30.setAttribute("ry", f1(2.5 + 5 * ua)); m.F._d30.setAttribute("opacity", f3(0.45 * (1 - ua / 0.7))); }
    }
    // the crowd hook for crowds a cage hits: its own falls for the cage kills, the tank pass's memberHook for everything else
    function rcHook30(C, m, mi, tz, plate, z) {
      const ev = C._e25ev && C._e25ev[mi], G = H2_E025 && H2_E025._g25;
      const k = ev ? ev.findIndex((e) => e._rc30 && e.rs && e.kind === "kill") : -1;
      if (k < 0 || tz < ev[k].t) { if (m.F._d30) m.F._d30.setAttribute("opacity", 0); return G && G.memberHook ? G.memberHook(C, m, mi, tz, plate, z) : null; }
      let sh = 0, dx = 0, dy = 0;
      for (let i = 0; i < k; i++) { const e = ev[i]; if (e.kind !== "knock" || e.t > ev[k].t) continue; const D = e.fall + e.sit + e.rise, u = clamp((ev[k].t - e.t) / D, 0, 1); sh += D * u; dx += e.px * u; dy += e.py * u; }
      if (m.F._cp25) m.F.g.removeAttribute("clip-path");
      if (m.F._d25) m.F._d25.setAttribute("opacity", 0);
      rcFall30(C, m, ev[k], tz - ev[k].t, sh, dx, dy, plate, z);
      return true;
    }
    OBJ.roll_cage = {
      make(g, o) { const n = o.count ?? 1, E = { g: el("g", {}, g), cages: [] }; for (let k = 0; k < n; k++) E.cages.push(makeCage(o, k)); E.tear = el("path", { fill: "#ffffff", stroke: INK, "stroke-width": 1.4, opacity: 0 }, null); return E; },
      draw(E, o, t, on, S) {
        if (!o.path || o.path.length < 2) return;
        const plan = rcPlan(o, S);
        if (!E.mounted) rcLayers(E, o, S);
        E.g.setAttribute("opacity", on ? 1 : 0);
        E.cages.forEach((C) => { C.G.setAttribute("opacity", on ? 1 : 0); if (on) drawCage(o, plan, C, t, S, C.layer); });
        // the hand torn by the last cage: a white impact star at the fist for 0.25 s
        if (o.tear && on) { const T = o.tear, last = plan.cages[plan.cages.length - 1], ta = T.at ?? (last ? last.t0 + 0.12 : 0), u = t - ta, h = jointPx30(S, T.actor, "hand" + (T.hand ?? 1));
          if (h && u >= 0 && u < 0.28) { const A = S.actors[T.actor], s = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1); E.tear.setAttribute("d", star30(h[0], h[1], 2.5 * s * (1 + u * 3), 9 * s * (1 + u * 2), 7, u * 4)); E.tear.setAttribute("opacity", f3(1 - u / 0.28)); } else E.tear.setAttribute("opacity", 0); }
        else E.tear.setAttribute("opacity", 0);
      },
    };
    // mount: the crowd kill / knock events (the tank pass's per-member events: C._e25ev + C._e25 = memberHook), coins sprays, shakes
    function rcLayers(E, o, S) { E.mounted = true; E.cages.forEach((C) => { if (o.layer === "back") E.g.appendChild(C.G); else { const L = layer30(S, o.y ?? 0); L.g.appendChild(C.G); C.layer = L; } }); if (S.front) S.front.appendChild(E.tear); else E.g.appendChild(E.tear); }
    function rcMount(S, ob) {
      if (ob.E && !ob.E.mounted) rcLayers(ob.E, ob.o, S);
      const o = ob.o; if (!o.path || o.path.length < 2) return;
      o._rcPlan = null; const plan = rcPlan(o, S), G = H2_E025 && H2_E025._g25;
      if (o.state !== "crushed" && G && G.memberHook) {
        for (const cw of S.crowds) if (cw.C._e25ev) cw.C._e25ev.forEach((L, i) => { if (L) cw.C._e25ev[i] = L.filter((e) => !e._rc30); });
        for (const { ci, i, e } of plan.ev) { const C = S.crowds[ci].C; C._e25ev = C._e25ev || []; (C._e25ev[i] ||= []).push(e); }
        S.crowds.forEach((cw) => { const C = cw.C; if (C._e25ev && C._e25ev.some((L) => L && L.length)) { C._e25ev.forEach((L) => L && L.sort((a, b) => a.t - b.t)); C._e25 = rcHook30; } }); // C pass: rcHook30 draws the cage kills, memberHook the rest
      }
      const st = S.shot.stage;
      for (const cg of plan.cages) {
        if (o.state !== "crushed" && o.shake !== false && cg.stopT > 0) { st.fx = st.fx || {}; (st.fx.shake = st.fx.shake || []); if (!st.fx.shake.some((q) => q._rc30 && q[0] === cg.stopT)) { const sh = [cg.stopT, 0.3, typeof o.shake === "number" ? o.shake : 4]; sh._rc30 = true; st.fx.shake.push(sh); } }
        if (o.coins === false || o.state === "crushed") continue;
        const s = cg.s || sOf30(S, o, cg.at[1], cg.at[0]), co = { type: "coins", x: cg.at[0] + cg.f * 10 * s, y: cg.at[1] + 2, at: cg.stopT + 0.1, n: typeof o.coins === "number" ? o.coins : 70, dir: [cg.tan[0], cg.tan[1]], speed: 60 + Math.min(220, cg.vStop * 0.45), h0: 50, seed: (o.id || "rc") + cg.k, _stage: S, s };
        const g = el("g", {}, null); S.objs.push({ o: co, g, E: OBJ.coins.make(g, co, `${S.shot.id}rc${cg.k}`), sortable: true }); co.z = cg.at[1] + 3;
      }
    }

    // ---------------------------------------------------------------- coins: a burst of silver coins bouncing and rolling
    // { type: "coins", x, y (the ground point under the burst), at, n? (60), dir? ([dx, dy] screen direction of travel, or ±1; default
    //   [1, 0]), speed? (u/s, 160), spread? (deg, 55), h0? (u above the ground they start, 40), s?, scale?, size? (1), seed?, z? } — silver
    //   discs flung out of a burst sack: they fly flipping and glinting, bounce three or four times (each lower), roll on and settle
    //   flat, a few twinkling on. Sorted with the actors at y (`layer: "back"` / `front: true` to force). "Silver hail" down a ramp =
    //   the dir of the ramp + a big n (roll_cage spawns one per jammed cage).
    OBJ.coins = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g), C: [] }, n = o.n ?? 60, r0 = rng(hash("coins" + (o.seed ?? o.x + "_" + o.y)));
        for (let i = 0; i < n; i++) { const c = { e: el("ellipse", { fill: "#d3d8dc", stroke: "#5f676d", "stroke-width": 0.6, opacity: 0 }, E.g), gl: el("path", { fill: "#ffffff", opacity: 0 }, E.g), dt: r0() * 0.3, sp: 0.35 + r0() * 0.85, ang: (r0() - 0.5) * 2, up: 0.35 + r0() * 0.75, w: 7 + r0() * 14, ph: r0() * 6.28, tilt: (r0() - 0.5) * 120, tw: r0() }; E.C.push(c); }
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (o.layer !== "back" && !o.front && !E.ad) { E.ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
        o._z = o.z ?? o.y;
        const s = sOf30(S, o, o.y, o.x), d0 = Array.isArray(o.dir) ? o.dir : [o.dir ?? 1, 0], dl = Math.hypot(d0[0], d0[1]) || 1, ux = d0[0] / dl, uy = d0[1] / dl, nx = -uy, ny = ux;
        const sp = (o.speed ?? 160) * s, spread = (o.spread ?? 55) * D2R, g = 1500 * s, e = 0.42, h0 = (o.h0 ?? 40) * s, rr = 2.7 * (o.size ?? 1) * s, tc = 0.85;
        E.C.forEach((c) => {
          const u = t - (o.at ?? 0) - c.dt;
          if (u < 0) { c.e.setAttribute("opacity", 0); c.gl.setAttribute("opacity", 0); return; }
          const a = c.ang * spread, V = sp * c.sp, vx = Math.cos(a), vy = Math.sin(a), D = V * tc * (1 - Math.exp(-u / tc));
          const gx = o.x + (ux * vx + nx * vy) * D, gy = o.y + (uy * vx + ny * vy) * D * 0.55;
          // height: the first flight from h0, then bounces (restitution e), then on the ground
          let U = c.up * 520 * s, hgt = 0, tt = u, landed = false;
          const T0 = (U + Math.sqrt(U * U + 2 * g * h0)) / g;
          if (tt < T0) hgt = h0 + U * tt - 0.5 * g * tt * tt; else { tt -= T0; let vb = Math.sqrt(U * U + 2 * g * h0) * e, k = 0; while (k < 4) { const Tb = (2 * vb) / g; if (tt < Tb) { hgt = vb * tt - 0.5 * g * tt * tt; break; } tt -= Tb; vb *= e; k++; } if (k >= 4) landed = true; }
          const flying = !landed, spin = flying ? c.ph + u * (14 + c.w) : c.ph + (T0 + 1.2) * (14 + c.w), ry = flying ? Math.max(0.18, Math.abs(Math.cos(spin))) : 0.42;
          const sz = sOf30(S, o, gy, gx) / Math.max(1e-6, s) * rr;
          c.e.setAttribute("cx", f1(gx)); c.e.setAttribute("cy", f1(gy - hgt)); c.e.setAttribute("rx", f2(Math.max(1.3, sz))); c.e.setAttribute("ry", f2(Math.max(0.6, sz * ry)));
          c.e.setAttribute("transform", flying ? `rotate(${f1(c.tilt)},${f1(gx)},${f1(gy - hgt)})` : ""); c.e.setAttribute("opacity", 1);
          const glint = flying ? Math.abs(Math.cos(spin)) > 0.96 : Math.sin(t * (2 + c.tw * 3) + c.ph * 3) > 0.985;
          if (glint) { c.gl.setAttribute("d", star30(gx, gy - hgt, sz * 0.35, sz * 2.6, 4, 0.3)); c.gl.setAttribute("opacity", 0.95); } else c.gl.setAttribute("opacity", 0);
        });
      },
    };

    // ---------------------------------------------------------------- coin_carpet: a region of the ground covered in silver coins
    // { type: "coin_carpet", poly?: [[x, y]…] | area?: [x0, y0, x1, y1] (stage px of the ground), density? (1), tilt? (0.45: how flat
    //   the coins look — 0.3 a low eye, 0.7 looking down from high), glints? (60: twinkling sun stars), color? (#cfd4d8), alpha? (0.95),
    //   edge? (true: loose coins scattered along the border), seed? } — a carpet of silver discs sized by the plate's ground (smaller in
    //   the distance), dense enough to read as a field, with sun glints coming and going. In the back layer (people stand on it).
    OBJ.coin_carpet = {
      make(g, o) {
        const S = o._stage, poly = o.poly || (o.area ? [[o.area[0], o.area[1]], [o.area[2], o.area[1]], [o.area[2], o.area[3]], [o.area[0], o.area[3]]] : [[600, 700], [1300, 700], [1300, 900], [600, 900]]);
        const id = "cc30" + String(o.id || "c").replace(/[^a-zA-Z0-9_-]/g, "") + Math.round(poly[0][0]) + Math.round(poly[0][1]);
        const E = { g: el("g", {}, g), poly }, defs = el("defs", {}, E.g), cp = el("clipPath", { id: id + "cp" }, defs), pts = poly.map((p) => `${f1(p[0])},${f1(p[1])}`).join(" ");
        el("polygon", { points: pts }, cp);
        const col = o.color || "#cfd4d8", dark = shadeHex(col, 0.62), lite = shadeHex(col, 1.12), y0 = Math.min(...poly.map((p) => p[1])), y1 = Math.max(...poly.map((p) => p[1])), x0 = Math.min(...poly.map((p) => p[0])), x1 = Math.max(...poly.map((p) => p[0]));
        // a ragged rim: the fill drawn a little outside the line with a dashed silver edge, so it reads as heaped coins, not a sheet
        el("polygon", { points: pts, fill: "none", stroke: shadeHex(col, 0.92), "stroke-width": 6, "stroke-dasharray": "0.1 6.5", "stroke-linecap": "round", "stroke-linejoin": "round" }, E.g);
        const G = el("g", { "clip-path": `url(#${id}cp)`, opacity: o.alpha ?? 1 }, E.g);
        el("polygon", { points: pts, fill: shadeHex(col, 0.88) }, G);
        // big soft sheen patches (the sun on the heaped field: brighter and duller drifts)
        const rm = rng(hash(id + "m")), Wd = x1 - x0, Hd = y1 - y0;
        for (let i = 0; i < 26; i++) el("ellipse", { cx: f1(x0 + rm() * Wd), cy: f1(y0 + rm() * Hd), rx: f1(Wd * (0.06 + rm() * 0.12)), ry: f1(Hd * (0.04 + rm() * 0.08)), fill: rm() < 0.55 ? lite : dark, opacity: f2(0.3 + rm() * 0.25) }, G);
        // the coins: perspective bands, each a tile of overlapping discs (a rim shadow + face + a bright crescent) at the plate's size there
        const tilt = o.tilt ?? 0.45, dens = o.density ?? 1, sA = sOf30(S, o, y0, (x0 + x1) / 2), sB = sOf30(S, o, y1, (x0 + x1) / 2), nb = clamp(Math.ceil(Math.abs(Math.log(Math.max(1e-3, sB) / Math.max(1e-3, sA))) / Math.log(1.12)), 1, 14);
        for (let b = 0; b < nb; b++) {
          const ya = y0 + (Hd * b) / nb, yb = y0 + (Hd * (b + 1)) / nb, s = sOf30(S, o, (ya + yb) / 2, (x0 + x1) / 2), rc = Math.max(1.8, (2.6 * s) / Math.sqrt(dens)), W = rc * 8.5, Hh = W * tilt;
          const pid = `${id}p${b}`, pat = el("pattern", { id: pid, patternUnits: "userSpaceOnUse", width: f2(W), height: f2(Hh), x: f1(x0 + b * 3.7), y: f1(ya) }, defs);
          const r0 = rng(hash(pid)), sw = Math.max(0.25, 0.12 * rc);
          for (let i = 0; i < 36; i++) {
            const cx = r0() * W, cy = r0() * Hh, rx = rc * (0.85 + r0() * 0.3), ry = rx * tilt * (0.7 + r0() * 0.6), c2 = r0() < 0.25 ? lite : r0() < 0.4 ? shadeHex(col, 0.9) : col;
            const wr = [[0, 0]]; if (cx < rx) wr.push([W, 0]); if (cx > W - rx) wr.push([-W, 0]); if (cy < ry * 1.4) wr.push([0, Hh]); if (cy > Hh - ry * 1.4) wr.push([0, -Hh]);
            for (const [ox, oy] of wr) {
              el("ellipse", { cx: f2(cx + ox), cy: f2(cy + oy + ry * 0.35), rx: f2(rx), ry: f2(ry), fill: dark }, pat);
              el("ellipse", { cx: f2(cx + ox), cy: f2(cy + oy), rx: f2(rx), ry: f2(ry), fill: c2, stroke: "#6b7379", "stroke-width": f2(sw) }, pat);
              if (rx > 2.4) el("path", { d: `M${f2(cx + ox - rx * 0.6)},${f2(cy + oy - ry * 0.2)} Q${f2(cx + ox)},${f2(cy + oy - ry * 0.95)} ${f2(cx + ox + rx * 0.6)},${f2(cy + oy - ry * 0.2)}`, stroke: "#ffffff", "stroke-width": f2(sw * 1.3), fill: "none", opacity: 0.7 }, pat);
            }
          }
          el("rect", { x: f1(x0), y: f1(ya - 0.5), width: f1(Wd), height: f1(yb - ya + 1), fill: `url(#${pid})` }, G);
        }
        // loose coins spilling past the border
        if (o.edge !== false) { const r0 = rng(hash(id + "edge")); for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < L / 9; k++) { const u = r0(), x = lerp(a[0], b[0], u) + (r0() - 0.5) * 18, y = lerp(a[1], b[1], u) + (r0() - 0.5) * 10, s = sOf30(S, o, y, x), rx = Math.max(1.4, 16 * s * 0.17); el("ellipse", { cx: f1(x), cy: f1(y), rx: f2(rx), ry: f2(rx * tilt), fill: r0() < 0.3 ? lite : col, stroke: "#6b7379", "stroke-width": f2(Math.max(0.3, 0.8 * s)) }, E.g); } } }
        // glints: sun stars inside the polygon, each twinkling on its own phase (never smaller than a few px: they must read far off)
        const r1 = rng(hash(id + "gl")); E.gl = [];
        for (let i = 0, tries = 0; i < (o.glints ?? 60) && tries < 3000; tries++) { const x = lerp(x0, x1, r1()), y = lerp(y0, y1, r1()); if (!inPoly(poly, x, y)) continue; i++; E.gl.push({ e: el("path", { fill: "#ffffff", opacity: 0 }, E.g), x, y, ph: r1() * 6.28, rate: 1.4 + r1() * 2.2, s: sOf30(S, o, y, x) }); }
        return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        E.gl.forEach((q) => { const v = Math.sin(t * q.rate + q.ph); if (v < 0.8) { q.e.setAttribute("opacity", 0); return; } const k = (v - 0.8) / 0.2, R = Math.max(7, 10 * q.s) * k + 1; q.e.setAttribute("d", star30(q.x, q.y, Math.max(0.8, R * 0.14), R, 4, 0.2)); q.e.setAttribute("opacity", f3(0.95 * k)); });
      },
    };

    // ================================================================ houseboat (E030 #4): a narrowboat with a wooden cabin
    // boat { kind: "houseboat", color? (cabin #2f5d3a), hull? (#1e2124), trim? (window frames #e8dcc0), roof?, count? (1: a line of
    //   them roped together astern, each its own gentle bob), colors? ([cabin colour of each boat in the line]), gap? (u, 70),
    //   horn?: [t…] | [[t0, t1]] (ring waves from the cabin front), lamps?: true (the two lanterns on poles swing with the hull;
    //   `lights` lights them) + every boat key (run → exhaust from the stern pipe + wake; moves (backing off = moving against face);
    //   lights; tilt; bob) } — 940 × 150 rig units (≈ 16.5 m): low dark hull, raised bow, long cabin with a row of small windows, a
    //   chimney, a handrail along the roof, a low rail on the bow deck, a brass tiller. Seats: bow / sit1 (bow deck, standing / sitting),
    //   stern (at the tiller), roof / roof2 (standing on the cabin roof), side (on the gunwale). Lean out over the bow rail to grab
    //   someone in the water: rider at `bow` with pose lean_out_grab / lean_pull (+ grip) — the person hauled over is an actor at the
    //   hull side with sink edge "water", then `go` up onto the deck.
    BOAT.houseboat = { L: 940, lw: 3.4, color: "#2f5d3a", wl: [-462, 470], keel: 22, sway: 0.7, vRef: 60, exhaust: [-330, -134], navR: 4,
      seats: { bow: [372, -36], sit1: [400, -36], stern: [-424, -36], roof: [60, -126], roof2: [-150, -126], side: [180, -36] }, sit: ["sit1"],
      hooks: [[-300, -126], [300, -126]], nav: [] };
    // C pass (2026-11-07): each boat behind the lead is its own hull on a rope — its own bob and roll, a tow lag (it trails the lead's
    // moves by 0.45 s a boat: the gap opens up to 18 u when towed, closes up to 30 u when the lead slows or backs), the lead's pitch
    // echoed late, and a slow yaw (the hull swinging a little toward / away from the camera: it shortens by up to 5 %).
    // Seats on every boat: "<seat>@<index>" (index 0 = the lead; "bow@1" = the bow of the second boat, "roof@2" …).
    function hbFollow30(o, k, t, S, bp) {
      const M = BOAT.houseboat, gap = o.gap ?? 70, ph = (hash(String(o.id || "hb")) % 628) / 100, f = bp.f || 1, s = bp.s || 1;
      let lag = 0; for (let j = 1; j <= k; j++) { const d = ((boatXY(o, t - 0.45 * j)[0] - boatXY(o, t - 0.45 * (j - 1))[0]) * f) / s; lag += d < 0 ? 18 * Math.tanh(d / 18) : 30 * Math.tanh(d / 30); }
      const echo = boatPose(o, Math.max(0, t - 0.3 * k), S).rot - bp.rot;
      return { ox: -k * (M.L + gap), dx: lag, dy: 3 * Math.sin(t * 1.6 + ph * 1.3 + k * 2.3), a: 1.3 * Math.sin(t * 1.1 + ph + k * 1.9) + echo * f, sx: 1 - 0.025 * (1 + Math.sin(t * 0.7 + ph + k * 2.1)) };
    }
    const hbSub30 = (F2, q) => { const r = F2.a * D2R, x = q[0] * F2.sx, y = q[1]; return [F2.ox + F2.dx + x * Math.cos(r) - y * Math.sin(r), F2.dy + x * Math.sin(r) + y * Math.cos(r)]; };
    BOAT.houseboat.seatAt = (o, seat, t, S, bp) => {
      const m = /^([a-z0-9_]+)@(\d+)$/i.exec(String(seat || "")); if (!m) return null;
      const M = BOAT.houseboat, sk = M.seats[m[1]] ? m[1] : "bow", k = Math.min(+m[2], Math.max(1, o.count ?? 1) - 1);
      if (k <= 0) return { sk, p: boatPt(bp, M.seats[sk]), rot: 0 };
      const F2 = hbFollow30(o, k, t, S, bp); return { sk, p: boatPt(bp, hbSub30(F2, M.seats[sk])), rot: F2.a * bp.f };
    };
    function hbDraw30(H, o, col, k) {
      const hull = o.hull || "#1e2124", trim = o.trim || "#e8dcc0", roof = o.roof || shadeHex(col, 0.62), brass = "#b8903a";
      // hull: low, black, a raised bow sweeping up, a rounded counter stern; a lighter gunwale line + a black rubbing strake
      H.P("M-462,-34 L380,-34 C430,-34 462,-42 480,-56 C474,-22 456,6 420,18 L-430,18 C-458,10 -470,-10 -462,-34 Z", hull);
      H.line("M-460,-30 L382,-30 C430,-30 458,-38 474,-50", shadeHex(hull, 2.2), 0, 2.4);
      H.line("M-452,-8 L440,-8", INK, 0, 2.2);
      // cabin, roof overhang, doors at both ends, windows with cream frames
      H.P("M-360,-34 L-360,-112 Q-360,-118 -352,-118 L292,-118 Q300,-118 300,-112 L300,-34 Z", col);
      H.P("M-368,-118 L308,-118 L305,-127 L-366,-127 Z", roof);
      H.P("M-352,-40 L-352,-104 L-320,-104 L-320,-40 Z", shadeHex(col, 0.82), 2.2); H.line("M-336,-104 L-336,-40", INK, 0, 1.6);
      H.P("M262,-40 L262,-104 L292,-104 L292,-40 Z", shadeHex(col, 0.82), 2.2);
      for (let i = 0; i < 9; i++) { const x = -290 + i * 60; H.P(`M${x - 3},-104 L${x + 37},-104 L${x + 37},-66 L${x - 3},-66 Z`, trim, 2); H.glass(`M${x + 2},-99 L${x + 32},-99 L${x + 32},-71 L${x + 2},-71 Z`); }
      // handrail along the roof edge + posts, the chimney, the bow deck rail, fenders, the tiller
      H.line("M-344,-136 L284,-136", "#8a8f94", 3, 1.4); for (let x = -340; x <= 280; x += 104) H.line(`M${x},-127 L${x},-136`, "#8a8f94", 2.4, 1.1);
      H.P("M176,-127 L176,-152 L190,-152 L190,-127 Z", "#2a2a2a", 2); H.P("M174,-156 L192,-156 L192,-150 L174,-150 Z", brass, 1.6);
      H.line("M316,-36 L316,-62 M360,-38 L360,-64 M404,-40 L404,-66 M316,-62 L404,-66 L446,-60", "#8a8f94", 3, 1.4);
      for (const x of [-410, -60, 250]) H.P(`M${x - 7},-30 Q${x - 7},-36 ${x},-36 Q${x + 7},-36 ${x + 7},-30 L${x + 7},-14 Q${x + 7},-8 ${x},-8 Q${x - 7},-8 ${x - 7},-14 Z`, "#6a5236", 1.6);
      H.P("M478,-50 Q486,-46 484,-38 Q480,-30 472,-34 Z", "#6a5236", 1.6);
      H.line("M-452,-36 C-456,-52 -470,-60 -488,-62", brass, 5, 2.6);
      // lamp poles (bow + stern) with a bracket; the lanterns are separate groups that swing (made by the caller)
      H.line("M436,-40 L436,-122 L452,-122 M-440,-36 L-440,-120 L-456,-120", "#3b3f44", 3.4, 1.6);
    }
    BOAT_DRAW.houseboat = (H, M, o) => {
      const sub = (ox) => { const g = el("g", {}, H.g), base = H.g.children.length; return { g, ox, base }; };
      const adopt = (sb) => { const kids = Array.from(H.g.children).slice(sb.base); kids.forEach((c) => { if (c !== sb.g) sb.g.appendChild(c); }); };
      const n = Math.max(1, o.count ?? 1), gap = o.gap ?? 70, cols = o.colors || [], lead = o.color || M.color, X = { subs: [], lamps: [], ropes: [] };
      for (let k = 0; k < n; k++) {
        const ox = -k * (M.L + gap), sb = sub(ox), col = k ? cols[k] || cols[k % Math.max(1, cols.length)] || ["#7a2a2a", "#2a4a7a", "#5a4a2a"][(k - 1) % 3] : lead;
        hbDraw30(H, o, col, k); adopt(sb); sb.g.setAttribute("transform", `translate(${ox},0)`); X.subs.push(sb);
        if (o.lamps !== false) for (const [px, py] of [[452, -122], [-456, -120]]) { const lg = el("g", {}, sb.g); el("path", { d: "M0,0 L0,6", stroke: INK, "stroke-width": 1.6 }, lg); const halo = el("circle", { cx: 0, cy: 14, r: 22, fill: "#ffd98a", opacity: 0 }, lg); el("path", { d: "M-5,6 L5,6 L6,20 L-6,20 Z", fill: "#2e3236", stroke: INK, "stroke-width": 1.6 }, lg); const glass = el("path", { d: "M-3.4,8.5 L3.4,8.5 L4,17.5 L-4,17.5 Z", fill: "#e9d9a8" }, lg); X.lamps.push({ g: lg, px, py, k, halo, glass }); }
        if (k) { const r = el("path", { fill: "none", stroke: "#c9a96a", "stroke-width": 2.6, "stroke-linecap": "round" }, H.g); X.ropes.push({ e: r, k }); }
      }
      X.rings = Array.from({ length: 3 }, () => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, H.g));
      H.g.__hb30 = X;
    };
    {
      const bd0 = OBJ.boat.draw;
      OBJ.boat.draw = (B, o, t, on, S) => {
        const r = bd0(B, o, t, on, S);
        if (o.kind !== "houseboat" || !B.hull || !B.hull.__hb30) return r;
        const X = B.hull.__hb30, M = BOAT.houseboat, lit = inRanges(o.lights, t), ph = (hash(String(o.id || "hb")) % 628) / 100, bp = boatPose(o, t, S);
        // followers bob on their own (a small roll + heave about their middle), ropes sag between them
        X.subs.forEach((sb, k) => { if (!k) { sb.F = { ox: 0, dx: 0, dy: 0, a: 0, sx: 1 }; return; } const F2 = hbFollow30(o, k, t, S, bp); sb.F = F2; sb.g.setAttribute("transform", `translate(${f2(F2.ox + F2.dx)},${f2(F2.dy)}) rotate(${f2(F2.a)},0,0) scale(${f3(F2.sx)},1)`); sb.dy = F2.dy; sb.a = F2.a; });
        X.ropes.forEach((R) => { const k = R.k, A0 = hbSub30(X.subs[k - 1].F, [-452, -40]), B0 = hbSub30(X.subs[k].F, [476, -48]), rel = X.subs[k].F.dx - X.subs[k - 1].F.dx, sag = clamp(14 + rel * 0.6, 3, 34) * (0.9 + 0.1 * Math.sin(t * 1.3 + k)); /* towed: taut; slack when it closes up */ R.e.setAttribute("d", `M${f1(A0[0])},${f1(A0[1])} Q${f1((A0[0] + B0[0]) / 2)},${f1((A0[1] + B0[1]) / 2 + sag)} ${f1(B0[0])},${f1(B0[1])}`); });
        // lanterns: hang straight down whatever the hull does, swing a little behind its roll (pendulum lag)
        X.lamps.forEach((Lp) => { const sb = X.subs[Lp.k], roll = bp.rot + (sb.a || 0), sw = -roll * 1.6 + 6 * Math.sin(t * 2.3 + ph + Lp.px * 0.01) * (o.bob ?? 1); Lp.g.setAttribute("transform", `translate(${Lp.px},${Lp.py}) rotate(${f2(sw)})`); Lp.halo.setAttribute("opacity", lit ? 0.35 : 0); Lp.glass.setAttribute("fill", lit ? "#ffe8a0" : "#e9d9a8"); });
        const hs = since30(o.horn, t, 0.9);
        X.rings.forEach((p, i) => { if (hs < 0 || !on) { p.setAttribute("opacity", 0); return; } const age = ((hs + i * 0.12) % 0.36) / 0.36, rr = 10 + 40 * age; p.setAttribute("d", `M${f1(310 + rr * 0.5)},${f1(-120 - rr)} A${f1(rr)},${f1(rr)} 0 0,1 ${f1(310 + rr * 0.5)},${f1(-120 + rr * 0.6)}`); p.setAttribute("opacity", f3(0.95 * (1 - age))); });
        // a water edge under each follower (the lead has the engine's own)
        if (!X.edges) X.edges = X.subs.slice(1).map(() => el("path", { fill: "none", stroke: "#e2f1f6", "stroke-linecap": "round", opacity: 0.9 }, B.foam));
        X.edges.forEach((p, j) => { const F2 = X.subs[j + 1].F || { ox: X.subs[j + 1].ox, dx: 0, dy: 0, a: 0, sx: 1 }, a = boatPt(bp, hbSub30(F2, [M.wl[0], 0])), b = boatPt(bp, hbSub30(F2, [M.wl[1], 0])), lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); p.setAttribute("d", on ? `M${f1(lo)},${f1(bp.wy)} L${f1(hi)},${f1(bp.wy)}` : ""); p.setAttribute("stroke-width", f2(Math.max(1.2, M.L * 0.006 * bp.s))); });
        return r;
      };
    }

    // ================================================================ scaffold (cut-away frame) + scaffold_hatch (E030 #5)
    // { type: "scaffold", x, y (the ground line under the left standard), s?, bays? (3), bay? (u, 137 ≈ 2.4 m), lifts? (3), lift? (u, 114 ≈
    //   2 m), boards?: [lift numbers boarded] (default every lift), net?: true (green debris netting over the outer face), toe?: true,
    //   rail?: true (guard rail + mid rail on each boarded lift), braces?: true, color? (tube #8e979f), board? (#c49a5a), z?, layer? } — a
    //   tube-and-fitting scaffold in elevation: standards, ledgers, transoms (dots), facade braces, boards with toe boards, guard
    //   rails, couplers. Lift n's deck top is y − n × lift × s (stage px). Back layer by default (people climb and walk in front).
    function scafGeom(o, S) { const s = sOf30(S, o, o.y, o.x); return { s, bays: o.bays ?? 3, bay: o.bay ?? 137, lifts: o.lifts ?? 3, lift: o.lift ?? 114 }; }
    OBJ.scaffold = {
      make(g, o) {
        const S = o._stage, Gm = scafGeom(o, S), E = { g: el("g", {}, g) }, tube = o.color || "#8e979f", board = o.board || "#c49a5a", W = Gm.bays * Gm.bay, Hh = Gm.lifts * Gm.lift + 60;
        const G = el("g", { transform: `translate(${f1(o.x)},${f1(o.y)}) scale(${f3(Gm.s)})` }, E.g);
        const boards = o.boards || Array.from({ length: Gm.lifts }, (_, i) => i + 1);
        let st = "", led = "", br = "";
        for (let i = 0; i <= Gm.bays; i++) st += `M${i * Gm.bay},0 L${i * Gm.bay},${-Hh} `;
        for (let j = 1; j <= Gm.lifts; j++) led += `M-14,${-j * Gm.lift} L${W + 14},${-j * Gm.lift} `;
        if (o.braces !== false) for (let i = 0; i < Gm.bays; i += 2) for (let j = 0; j < Gm.lifts; j++) br += `M${i * Gm.bay},${-j * Gm.lift} L${(i + 1) * Gm.bay},${-(j + 1) * Gm.lift} `;
        LN(G, br, shadeHex(tube, 0.9), 4.2, 2);
        LN(G, st, tube, 5, 2.6);
        LN(G, led, tube, 4.6, 2.4);
        for (const j of boards) {
          const y = -j * Gm.lift;
          PK(G, `M-10,${y} L${W + 10},${y} L${W + 10},${y + 6} L-10,${y + 6} Z`, board, 1.8);
          let seam = ""; for (let x = 40; x < W; x += 96) seam += `M${x},${y} L${x},${y + 6} `; el("path", { d: seam, stroke: shadeHex(board, 0.7), "stroke-width": 1.2 }, G);
          if (o.toe !== false) PK(G, `M-10,${y} L${W + 10},${y} L${W + 10},${y - 9} L-10,${y - 9} Z`, shadeHex(board, 0.9), 1.6);
          if (o.rail !== false) LN(G, `M-12,${y - 57} L${W + 12},${y - 57} M-12,${y - 30} L${W + 12},${y - 30}`, tube, 3.8, 1.8);
        }
        let cp = ""; for (let i = 0; i <= Gm.bays; i++) for (let j = 1; j <= Gm.lifts; j++) cp += `M${i * Gm.bay - 3},${-j * Gm.lift - 3} L${i * Gm.bay + 3},${-j * Gm.lift - 3} L${i * Gm.bay + 3},${-j * Gm.lift + 3} L${i * Gm.bay - 3},${-j * Gm.lift + 3} Z `;
        el("path", { d: cp, fill: "#5b6166", stroke: INK, "stroke-width": 1 }, G);
        for (let i = 0; i <= Gm.bays; i++) PK(G, `M${i * Gm.bay - 9},0 L${i * Gm.bay + 9},0 L${i * Gm.bay + 9},-3 L${i * Gm.bay - 9},-3 Z`, "#5b6166", 1.4);
        if (o.net) { const ng = el("g", { opacity: 0.32 }, G); el("rect", { x: -16, y: -Hh, width: W + 32, height: Hh - 6, fill: o.netColor || "#3f7a4e" }, ng); let nl = ""; for (let x = -16; x < W + 16; x += 12) nl += `M${x},${-Hh} L${x},-6 `; el("path", { d: nl, stroke: "#20402a", "stroke-width": 0.8 }, ng); }
        return E;
      },
      draw(E, o, t, on) { E.g.setAttribute("opacity", on ? 1 : 0); o._z = o.z ?? o.y; },
    };
    // { type: "scaffold_hatch", x (the hinge end of the hatch), y (the deck top), s?, w? (u, 46 ≈ 0.8 m), hinge?: "left" | "right" (default
    //   left: the lid swings up and over toward the left), open?: [[t, 0..1]] | open: [t…] + shut: [t…] (each swing takes `dur`, 0.5 s), max?
    //   (deg, 105: open = past upright, resting back), deck?: [x0, x1] (stage px: draw a board deck round the hole; omit over a painted /
    //   `scaffold` deck), ladder?: true | { down? (u, 114), up? (u, 57), lean? (deg, 8) } (a ladder through the hole), color?, board?, z? }
    //   — a trap hatch in a scaffold board deck, side view: the lid (a board panel with a stop batten) swings about its hinge, a small dust
    //   tap + jolt when it bangs shut. The climber is an actor going up / down the ladder (`go` gait "climb", `offWalk`, fixed `s`) — he
    //   passes through the hole in front of the deck. Back layer by default (`layer: "actors"` + z to sort it).
    function hatchV(o, t) {
      if (Array.isArray(o.open) && o.open.length && Array.isArray(o.open[0])) return clamp(keyAt(o.open, t, 0), 0, 1);
      const ev = [...tl30(o.open).map((q) => [q, 1]), ...tl30(o.shut).map((q) => [q, 0])].sort((a, b) => a[0] - b[0]), d = o.dur ?? 0.5;
      let v = o.start ?? 0; for (const [q, to] of ev) { if (t < q) break; const u = clamp((t - q) / d, 0, 1); v = lerp(v, to, to ? EASE.inOut(u) : EASE.in(u)); }
      return v;
    }
    OBJ.scaffold_hatch = {
      make(g, o) {
        const S = o._stage, s = sOf30(S, o, o.y, o.x), w = o.w ?? 46, side = o.hinge === "right" ? -1 : 1, board = o.board || "#c49a5a", E = { g: el("g", {}, g), s, w, side };
        E.G = el("g", { transform: `translate(${f1(o.x)},${f1(o.y)}) scale(${f3(side * s)},${f3(s)})` }, E.g);
        if (o.ladder) { const L = o.ladder === true ? {} : o.ladder, dn = L.down ?? 114, up = L.up ?? 57, ln = (L.lean ?? 8) * D2R, cx = w * 0.5, x0 = cx + Math.tan(ln) * dn * 0.5, x1 = cx - Math.tan(ln) * up * 0.5;
          let d = `M${f1(x0 - 9)},${dn} L${f1(x1 - 9)},${-up} M${f1(x0 + 9)},${dn} L${f1(x1 + 9)},${-up}`; for (let y = dn - 12; y > -up; y -= 14) { const x = lerp(x0, x1, (dn - y) / (dn + up)); d += ` M${f1(x - 9)},${y} L${f1(x + 9)},${y}`; }
          LN(E.G, d, o.color || "#9aa3ab", 4.4, 2.2); }
        if (o.deck) { const [a, b] = o.deck, xa = (a - o.x) / (side * s), xb = (b - o.x) / (side * s), lo = Math.min(xa, xb), hi = Math.max(xa, xb); PK(E.G, `M${f1(lo)},0 L0,0 L0,6 L${f1(lo)},6 Z M${w},0 L${f1(hi)},0 L${f1(hi)},6 L${w},6 Z`, board, 1.8); }
        el("path", { d: `M1,0 L${w - 1},0 L${w - 1},6 L1,6 Z`, fill: "#141618", opacity: 0.85 }, E.G); // the dark hole
        E.lid = el("g", {}, E.G);
        const lc = o.lidColor || shadeHex(board, 0.78); PK(E.lid, `M0,-0.5 L${w},-0.5 L${w},6.5 L0,6.5 Z`, lc, 2.2); PK(E.lid, `M${w * 0.3},6.5 L${w * 0.3},10 L${w * 0.7},10 L${w * 0.7},6.5`, shadeHex(lc, 0.75), 1.4); el("path", { d: `M${w * 0.5},-0.5 L${w * 0.5},6.5`, stroke: shadeHex(lc, 0.7), "stroke-width": 1.2 }, E.lid); el("ellipse", { cx: w * 0.86, cy: -2.6, rx: 3.2, ry: 2.2, fill: "none", stroke: "#3b3f44", "stroke-width": 1.6 }, E.lid);
        PK(E.G, "M-3,-2 L3,-2 L3,3 L-3,3 Z", "#5b6166", 1.2); // the hinge
        E.dust = Array.from({ length: 6 }, () => el("ellipse", { fill: "#d8cfbb", opacity: 0 }, E.G));
        return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return; o._z = o.z ?? o.y;
        const v = hatchV(o, t), a = -(o.max ?? 105) * v;
        let jolt = 0, dust = -1; for (const q of tl30(o.shut)) { const u = t - q - (o.dur ?? 0.5); if (u >= 0 && u < 0.9) { dust = u; jolt = u < 0.15 ? Math.sin((u / 0.15) * Math.PI) * 1.2 : 0; } }
        if (Array.isArray(o.open) && o.open.length && Array.isArray(o.open[0])) for (let i = 1; i < o.open.length; i++) if (o.open[i][1] <= 0.02 && o.open[i - 1][1] > 0.3) { const u = t - o.open[i][0]; if (u >= 0 && u < 0.9) { dust = u; jolt = u < 0.15 ? Math.sin((u / 0.15) * Math.PI) * 1.2 : 0; } }
        E.lid.setAttribute("transform", `translate(0,${f2(-jolt)}) rotate(${f2(a)},0,0)`);
        E.dust.forEach((d, i) => { if (dust < 0) { d.setAttribute("opacity", 0); return; } const u = dust, x = (i / 5) * E.w, r = 3 + 10 * u; d.setAttribute("cx", f1(x + (i % 2 ? 4 : -4) * u * 3)); d.setAttribute("cy", f1(-2 - u * 8)); d.setAttribute("rx", f1(r * 1.3)); d.setAttribute("ry", f1(r * 0.6)); d.setAttribute("opacity", f3(0.6 * (1 - u / 0.9))); });
      },
    };

    // ================================================================ phone_ui app "delivery" (E030 #6): the green rider app
    // phone_ui { app: "delivery", order: { customer, dropoff, note?, fee?, at? (the order card slides in, default at + 0.5), buzz?: true }, accept?:
    //   t (the green button is pressed: ACCEPTED ✓), title? ("New order"), status? ("Online"), time?, hold?, x, y, w, at, front } — the
    //   phone (in hand to camera with `hold`, or a full-screen insert with a big w) shows the rider app: green header bar with the online
    //   switch, a map strip with the route, the NEW ORDER card (customer, drop-off line, note line, fee) and a big ACCEPT button with a
    //   countdown ring; the phone buzzes (shakes) as the order comes in. Text comes from the shot, English, short.
    {
      const mk0 = OBJ.phone_ui.make, dr0 = OBJ.phone_ui.draw;
      OBJ.phone_ui.make = (g, o, id) => {
        if (o.app !== "delivery") return mk0(g, o, id);
        const base = { ...o, app: undefined, messages: [], notice: undefined }; o._dl30 = base;
        const E = mk0(g, base, id), handG = o.hold ? E.G.children[E.G.children.length - 1] : null, x = o.x ?? 1380, y = o.y ?? 560, w = o.w || 430, h = w * 2.02, L = x - w / 2, T = y - h / 2, sx = L + 18, sw = w - 36, sy = T + 18, sh = h - 36, k = w / 430;
        const F = "Inter, 'Segoe UI', Arial, sans-serif", txt = (s, a, p) => { const tt = el("text", Object.assign({ "font-family": F }, a), p); tt.textContent = s; return tt; };
        const GR = "#19a34a", cpid = "dl30" + (id != null ? String(id).replace(/[^\w-]/g, "_") + "_" : "") + Math.round(sx) + Math.round(sy), cp = el("clipPath", { id: cpid }, el("defs", {}, E.G));
        el("rect", { x: sx, y: sy, width: sw, height: sh, rx: 44 * k }, cp);
        const A = el("g", { "clip-path": `url(#${cpid})` }, E.G), D = { A, k };
        E.G.setAttribute("data-layout-allow-overlap", ""); // the delivery screen is painted over the base chat screen on purpose (hyperframes check: content_overlap)
        el("rect", { x: sx, y: sy, width: sw, height: sh, fill: "#eef1ee" }, A);
        // header: status bar on green, app bar: menu, title, online switch
        el("rect", { x: sx, y: sy, width: sw, height: 150 * k, fill: GR }, A);
        txt(o.time || "12:41", { x: sx + 34 * k, y: sy + 38 * k, "font-size": 22 * k, "font-weight": 700, fill: "#ffffff" }, A);
        el("rect", { x: sx + sw / 2 - 52 * k, y: sy + 12 * k, width: 104 * k, height: 28 * k, rx: 14 * k, fill: "#000" }, A);
        for (let i = 0; i < 4; i++) el("rect", { x: sx + sw - 128 * k + i * 9 * k, y: sy + (34 - 6 - i * 4) * k, width: 6 * k, height: (6 + i * 4) * k, rx: 1, fill: "#ffffff" }, A);
        el("rect", { x: sx + sw - 82 * k, y: sy + 20 * k, width: 40 * k, height: 18 * k, rx: 5 * k, fill: "none", stroke: "#ffffff", "stroke-width": 2.5 * k }, A);
        el("rect", { x: sx + sw - 78 * k, y: sy + 24 * k, width: 22 * k, height: 10 * k, rx: 2, fill: "#ffffff" }, A);
        for (let i = 0; i < 3; i++) el("rect", { x: sx + 26 * k, y: sy + (78 + i * 11) * k, width: 30 * k, height: 4.5 * k, rx: 2 * k, fill: "#ffffff" }, A);
        txt(o.title || "Rider", { x: sx + 72 * k, y: sy + 100 * k, "font-size": 30 * k, "font-weight": 800, fill: "#ffffff" }, A);
        const onl = o.online !== false; // engine pass D: online: false = the switch off (grey, knob left, "Offline")
        el("rect", { x: sx + sw - 150 * k, y: sy + 76 * k, width: 126 * k, height: 40 * k, rx: 20 * k, fill: onl ? "#0f7a35" : "#7d8a80" }, A);
        el("circle", { cx: onl ? sx + sw - 46 * k : sx + sw - 128 * k, cy: sy + 96 * k, r: 16 * k, fill: "#ffffff" }, A);
        txt(o.status || (onl ? "Online" : "Offline"), { x: onl ? sx + sw - 138 * k : sx + sw - 106 * k, y: sy + 103 * k, "font-size": 17 * k, "font-weight": 700, fill: "#ffffff" }, A);
        // map strip: streets, a river, the route (dashed) from you (dot) to the drop-off pin
        const my = sy + 150 * k, mh = sh * 0.36;
        el("rect", { x: sx, y: my, width: sw, height: mh, fill: "#dfe7dc" }, A);
        el("path", { d: `M${sx},${my + mh * 0.72} C${sx + sw * 0.3},${my + mh * 0.6} ${sx + sw * 0.6},${my + mh * 0.95} ${sx + sw},${my + mh * 0.8}`, stroke: "#9cc7de", "stroke-width": 16 * k, fill: "none" }, A);
        let st = ""; for (let i = 1; i < 6; i++) st += `M${sx + (sw * i) / 6},${my} L${sx + (sw * i) / 6 + 30 * k},${my + mh} M${sx},${my + (mh * i) / 6} L${sx + sw},${my + (mh * i) / 6 - 20 * k} `;
        el("path", { d: st, stroke: "#ffffff", "stroke-width": 6 * k, fill: "none" }, A);
        const ax = sx + sw * 0.22, ay = my + mh * 0.62, bx = sx + sw * 0.74, by = my + mh * 0.3;
        D.route = el("path", { d: `M${ax},${ay} L${ax + sw * 0.18},${ay - mh * 0.05} L${bx - sw * 0.1},${by + mh * 0.18} L${bx},${by}`, stroke: GR, "stroke-width": 7 * k, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": `${14 * k} ${9 * k}`, opacity: 0 }, A);
        // engine pass D: the waiting pulse round the "you" dot (idle, online)
        D.pulse = [0, 1].map(() => el("circle", { cx: ax, cy: ay, r: 12 * k, fill: "none", stroke: GR, "stroke-width": 4 * k, opacity: 0 }, A));
        el("circle", { cx: ax, cy: ay, r: 12 * k, fill: "#2b7de9", stroke: "#ffffff", "stroke-width": 4 * k }, A);
        D.pin = el("g", { opacity: 0 }, A); el("path", { d: `M${bx},${by} C${bx - 18 * k},${by - 22 * k} ${bx - 18 * k},${by - 46 * k} ${bx},${by - 46 * k} C${bx + 18 * k},${by - 46 * k} ${bx + 18 * k},${by - 22 * k} ${bx},${by} Z`, fill: "#e5402f", stroke: "#ffffff", "stroke-width": 3 * k }, D.pin); el("circle", { cx: bx, cy: by - 31 * k, r: 6 * k, fill: "#ffffff" }, D.pin);
        // the order card (slides up over the map's lower edge)
        const O = o.order || {}, cy0 = my + mh - 30 * k, ch = sh - (cy0 - sy) - 20 * k;
        // engine pass D — the IDLE screen (no `order`, or before order.at): a waiting card under the order card — a green radar
        // ring, "No orders yet", "Waiting for orders nearby…", today's line (`idle: { title, line, sub }` override; offline: "You're
        // offline" / "Go online to get orders"); the order card covers it as it slides in.
        {
          const I = o.idle || {}, iy = cy0, cx = sx + sw / 2;
          D.idle = el("g", {}, A);
          el("rect", { x: sx + 14 * k, y: iy, width: sw - 28 * k, height: ch, rx: 26 * k, fill: "#ffffff", stroke: "#cfd6cf", "stroke-width": 2 * k }, D.idle);
          const ry = iy + 118 * k;
          D.radar = [0, 1, 2].map(() => el("circle", { cx, cy: ry, r: 20 * k, fill: "none", stroke: onl ? GR : "#9aa59c", "stroke-width": 3.5 * k, opacity: 0 }, D.idle));
          el("circle", { cx, cy: ry, r: 34 * k, fill: onl ? "#dff3e5" : "#e8ebe8" }, D.idle);
          // a small scooter-and-box glyph in the radar's centre (no text, no logo)
          const gx = cx, gy = ry + 6 * k, ic = onl ? GR : "#7d8a80";
          el("rect", { x: gx - 4 * k, y: gy - 30 * k, width: 20 * k, height: 16 * k, rx: 2 * k, fill: ic }, D.idle);
          el("path", { d: `M${gx - 20 * k},${gy - 2 * k} L${gx + 16 * k},${gy - 2 * k} L${gx + 20 * k},${gy - 20 * k}`, fill: "none", stroke: ic, "stroke-width": 5 * k, "stroke-linecap": "round", "stroke-linejoin": "round" }, D.idle);
          el("circle", { cx: gx - 16 * k, cy: gy + 4 * k, r: 7 * k, fill: "none", stroke: ic, "stroke-width": 4 * k }, D.idle);
          el("circle", { cx: gx + 16 * k, cy: gy + 4 * k, r: 7 * k, fill: "none", stroke: ic, "stroke-width": 4 * k }, D.idle);
          txt(I.title || (onl ? "No orders yet" : "You're offline"), { x: cx, y: ry + 92 * k, "font-size": 32 * k, "font-weight": 800, fill: "#1b1f22", "text-anchor": "middle" }, D.idle);
          txt(I.line || (onl ? "Waiting for orders nearby…" : "Go online to get orders"), { x: cx, y: ry + 132 * k, "font-size": 22 * k, fill: "#5a6166", "text-anchor": "middle" }, D.idle);
          const sub = I.sub ?? (onl ? "Today · 0 deliveries" : "");
          if (sub) { el("rect", { x: sx + 40 * k, y: ry + 162 * k, width: sw - 80 * k, height: 52 * k, rx: 26 * k, fill: "#f2f4f2" }, D.idle); txt(sub, { x: cx, y: ry + 196 * k, "font-size": 20 * k, "font-weight": 700, fill: "#4a5156", "text-anchor": "middle" }, D.idle); }
          D.onl = onl;
        }
        D.card = el("g", {}, A);
        el("rect", { x: sx + 14 * k, y: cy0, width: sw - 28 * k, height: ch, rx: 26 * k, fill: "#ffffff", stroke: "#cfd6cf", "stroke-width": 2 * k }, D.card);
        el("rect", { x: sx + 34 * k, y: cy0 + 26 * k, width: 150 * k, height: 34 * k, rx: 17 * k, fill: "#fde8c4" }, D.card);
        txt(String(O.label || "NEW ORDER").toUpperCase(), { x: sx + 109 * k, y: cy0 + 50 * k, "font-size": 18 * k, "font-weight": 800, fill: "#b8640a", "text-anchor": "middle" }, D.card);
        if (O.fee) txt(O.fee, { x: sx + sw - 38 * k, y: cy0 + 54 * k, "font-size": 30 * k, "font-weight": 800, fill: "#1b1f22", "text-anchor": "end" }, D.card);
        const wrap = (s, fs, maxW) => { const out = []; let ln = ""; for (const wd of String(s || "").split(/\s+/).filter(Boolean)) { const c = ln ? ln + " " + wd : wd; if (textWidth(c, fs) <= maxW || !ln) ln = c; else { out.push(ln); ln = wd; } } if (ln) out.push(ln); return out; };
        const tx = sx + 36 * k, maxW = sw - 72 * k; let ly = cy0 + 104 * k;
        wrap(O.customer || "Customer", 34 * k, maxW).slice(0, 1).forEach((l) => { txt(l, { x: tx, y: ly, "font-size": 34 * k, "font-weight": 800, fill: "#1b1f22" }, D.card); ly += 44 * k; });
        el("circle", { cx: tx + 9 * k, cy: ly - 8 * k, r: 9 * k, fill: "#e5402f" }, D.card);
        wrap(O.dropoff || "", 24 * k, maxW - 30 * k).slice(0, 2).forEach((l) => { txt(l, { x: tx + 30 * k, y: ly, "font-size": 24 * k, fill: "#3a4045" }, D.card); ly += 32 * k; });
        if (O.note) { ly += 6 * k; const nl = wrap("Note: " + O.note, 22 * k, maxW - 24 * k).slice(0, 3); el("rect", { x: tx - 8 * k, y: ly - 26 * k, width: maxW + 16 * k, height: nl.length * 30 * k + 16 * k, rx: 12 * k, fill: "#f2f4f2" }, D.card); nl.forEach((l) => { txt(l, { x: tx + 6 * k, y: ly, "font-size": 22 * k, "font-style": "italic", fill: "#4a5156" }, D.card); ly += 30 * k; }); }
        const bY = sy + sh - 110 * k;
        D.btn = el("rect", { x: sx + 34 * k, y: bY, width: sw - 68 * k, height: 76 * k, rx: 38 * k, fill: GR }, D.card);
        D.btnTxt = txt("ACCEPT", { x: sx + sw / 2, y: bY + 50 * k, "font-size": 30 * k, "font-weight": 800, fill: "#ffffff", "text-anchor": "middle" }, D.card);
        D.okTxt = txt("ACCEPTED ✓", { x: sx + sw / 2, y: bY + 50 * k, "font-size": 30 * k, "font-weight": 800, fill: "#ffffff", "text-anchor": "middle", opacity: 0 }, D.card);
        D.ring = el("circle", { cx: sx + sw - 80 * k, cy: bY + 38 * k, r: 22 * k, fill: "none", stroke: "#ffffff", "stroke-width": 5 * k, opacity: 0.9 }, D.card);
        D.ringC = 2 * Math.PI * 22 * k; D.ring.setAttribute("stroke-dasharray", `${f1(D.ringC)} ${f1(D.ringC)}`);
        D.cardY = sh; D.cy0 = cy0; D.x = x; D.y = y;
        if (handG) E.G.appendChild(handG); // the holding hand stays over the app
        E.dl30 = D; return E;
      };
      OBJ.phone_ui.draw = (E, o, t, on, S) => {
        if (!E.dl30) return dr0(E, o, t, on, S);
        dr0(E, o._dl30 || o, t, on, S);
        const D = E.dl30, k = D.k, O = o.order || {}, a0 = O.at ?? (o.at || 0) + 0.5, v = EASE.out(seg(t, a0, a0 + 0.35)), acc = o.accept;
        D.card.setAttribute("transform", `translate(0,${f1((1 - v) * 620 * k)})`);
        // engine pass D: no order = the idle screen only (no card, route, pin or buzz); with an order the idle card shows until it slides in
        const hasO = !!o.order, iv = hasO ? 1 - v : 1;
        D.card.setAttribute("opacity", hasO ? 1 : 0);
        D.idle.setAttribute("opacity", f2(iv > 0.02 ? 1 : 0));
        D.radar.forEach((c, i) => { const ph = (t * 0.7 + i / 3) % 1; c.setAttribute("r", f1((34 + 70 * ph) * k)); c.setAttribute("opacity", f3(D.onl && iv > 0.02 ? 0.7 * (1 - ph) : 0)); });
        D.pulse.forEach((c, i) => { const ph = (t * 0.9 + i / 2) % 1; c.setAttribute("r", f1((12 + 26 * ph) * k)); c.setAttribute("opacity", f3(D.onl && iv > 0.02 ? 0.8 * (1 - ph) : 0)); });
        D.route.setAttribute("opacity", hasO && v > 0.5 ? 1 : 0); D.pin.setAttribute("opacity", hasO && v > 0.5 ? 1 : 0);
        D.route.setAttribute("stroke-dashoffset", f1(-t * 40 * k));
        const pressed = acc != null && t >= acc, pu = acc != null ? t - acc : -1;
        D.btn.setAttribute("fill", pressed ? "#0f7a35" : "#19a34a"); D.btnTxt.setAttribute("opacity", pressed ? 0 : 1); D.okTxt.setAttribute("opacity", pressed ? 1 : 0);
        D.btn.setAttribute("transform", pu >= 0 && pu < 0.18 ? `translate(${f1(D.x)},${f1(D.y)}) scale(0.96) translate(${f1(-D.x)},${f1(-D.y)})` : "");
        const left = pressed ? 0 : clamp(1 - (t - a0) / (O.timer ?? 30), 0, 1); D.ring.setAttribute("stroke-dashoffset", f1(D.ringC * (1 - left))); D.ring.setAttribute("opacity", pressed ? 0 : 0.9);
        // buzz: the phone shakes in short bursts while the order waits (until accepted)
        const bu = t - a0; let sh = 0; if (hasO && O.buzz !== false && bu >= 0 && !pressed) { const ph = bu % 1.2; if (ph < 0.45) sh = Math.sin(ph * 95) * 3.2 * (1 - ph / 0.45); }
        const u = EASE.out(seg(t, o.at || 0, (o.at || 0) + 0.35));
        E.G.setAttribute("transform", `translate(${f2(sh)},${f1((1 - u) * 760)}) rotate(${f2(sh * 0.5)} ${D.x} ${D.y})`);
      };
    }

    // ================================================================ door_hands (E030 #7): arms of the dead through a closing gap
    // { type: "door_hands", doors?: ["<plates_meta door>", "<door>"] (the two leaves whose leading edges make the gap — slide or leaf
    //   kind, opened by the shot's slidedoor / hinge objects with those `door` names; one name = the gap between that leaf and its shut
    //   line) | gap?: { x, y (floor at the gap centre), h (px, door height), w: [[t, px]] (gap width keys) }, n? (3 arms), at?, until?,
    //   pull?: t (yanked back through the gap in 0.2 s: kicked / a door slam), side? (1: the arms reach out toward +x / the camera side;
    //   -1 the other way), reach? (u, 26), color? (grey-green hands #a9b8a3), s? } — bold black stick forearms pushed out through the gap
    //   at different heights, grey-green hands with long thin fingers clawing; the arms only fit while the gap is wider than an arm,
    //   wriggle, and are squeezed as it narrows. Drawn just in front of the doors.
    function leafEdge30(S, name, t, vFix) {
      const D = (plateMeta(S.plate).doors || {})[name]; if (!D) return null;
      const ob = vFix == null ? S.objs.find((x) => x.o.door === name && (x.o.type === "slidedoor" || x.o.type === "hinge")) : null, v = vFix != null ? vFix : ob ? clamp(keyAt(ob.o.open, t, 0), 0, 1) : 0, Q = D.quad;
      if (D.kind === "slide") { const k = (D.dir || 1) * (D.travel ?? 0.96) * v, u = (D.dir || 1) > 0 ? k : 1 + k; return [[lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)], [lerp(Q[3][0], Q[2][0], u), lerp(Q[3][1], Q[2][1], u)], (D.dir || 1) > 0 ? -1 : 1]; }
      if (D.kind === "leaf") { const hi = HINGE_OF[D.hinge || "left"], fr = [0, 1, 2, 3].filter((i) => hi[i] !== i), ph = (v * Math.PI) / 2; const P = fr.map((i) => { const Hh = Q[hi[i]], C = Q[i], Op = D.open[i]; return [Hh[0] + (C[0] - Hh[0]) * Math.cos(ph) + (Op[0] - Hh[0]) * Math.sin(ph), Hh[1] + (C[1] - Hh[1]) * Math.cos(ph) + (Op[1] - Hh[1]) * Math.sin(ph)]; }).sort((a, b) => a[1] - b[1]); return [P[0], P[1], D.hinge === "right" ? -1 : 1]; }
      return null;
    }
    // C pass (2026-11-07): each arm has an elbow (two bones solved like a puppet limb: upper arm out of the gap, elbow mostly hanging
    // low, forearm to the wrist) that lunges in and out, and a grey-green palm with four two-joint fingers + a thumb that open wide
    // and clutch shut on their own rhythm (`grab`: clutch rate in Hz, 1.6; fingers fly open when the arm is yanked back).
    OBJ.door_hands = {
      make(g, o) {
        const n = o.n ?? 3, E = { g: el("g", {}, g), A: [] }, col = o.color || "#a9b8a3", r0 = rng(hash("dh" + (o.id || "") + n));
        for (let i = 0; i < n; i++) {
          const G = el("g", {}, E.g);
          const arm = el("path", { fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, G);
          const fing = el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, G);
          const hand = el("ellipse", { rx: 3, ry: 2.4, fill: col, stroke: INK, "stroke-width": 1.4 }, G);
          E.A.push({ G, arm, hand, fing, u: 0.3 + (0.4 * (i + 0.5)) / n + (r0() - 0.5) * 0.08, ph: r0() * 6.28, len: 0.8 + r0() * 0.35, ang: (r0() - 0.5) * 50, lag: r0() * 0.25, bend: r0() < 0.75 ? 1 : -1, gr: 0.8 + r0() * 0.5, up: 0.4 + r0() * 0.15 });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        let top, bot, gw;
        if (o.doors && o.doors.length) {
          // one door: the gap runs from its moving edge to the line where that edge sits shut (the jamb it closes on)
          const a = leafEdge30(S, o.doors[0], t), b = o.doors[1] ? leafEdge30(S, o.doors[1], t) : leafEdge30(S, o.doors[0], t, 0); if (!a || !b) return;
          const e2 = b; top = [(a[0][0] + e2[0][0]) / 2, (a[0][1] + e2[0][1]) / 2]; bot = [(a[1][0] + e2[1][0]) / 2, (a[1][1] + e2[1][1]) / 2]; gw = b ? Math.abs(((a[0][0] + a[1][0]) - (b[0][0] + b[1][0])) / 2) : 0;
        } else if (o.gap) { const G = o.gap, w = kv30(G.w, t, 40); top = [G.x, G.y - G.h]; bot = [G.x, G.y]; gw = w; } else return;
        o._z = o.z ?? Math.max(top[1], bot[1]) + 2;
        const H = bot[1] - top[1], s = o.s || H / 120, side0 = o.side ?? (o.doors && o.doors.length > 1 ? 0 : 1), reach = (o.reach ?? 38) * s;
        const pulled = o.pull != null ? clamp((t - o.pull) / 0.2, 0, 1) : 0, fit = clamp((gw - 3.2 * s) / (8 * s), 0, 1), rate = o.grab ?? 1.6;
        const P = (q) => `${f1(q[0])},${f1(q[1])}`;
        E.A.forEach((A, i) => {
          const side = side0 === 0 ? (i % 2 ? 1 : -1) : side0, u0 = t - (o.at ?? 0) - A.lag, ext = clamp(u0 / 0.35, 0, 1) * fit * (1 - pulled);
          if (ext <= 0.02) { A.G.setAttribute("opacity", 0); return; }
          A.G.setAttribute("opacity", 1);
          const p = [lerp(top[0], bot[0], A.u), lerp(top[1], bot[1], A.u)], wig = Math.sin(t * 7 + A.ph) * 6, a = (A.ang + wig) * D2R;
          // two bones: the upper arm out of the gap, the forearm; the wrist lunges in and out so the elbow works
          const Lf = reach * A.len * 1.12, la = Lf * A.up * ext, lb = Lf * (1 - A.up) * ext, r = (la + lb) * (0.74 + 0.2 * (0.5 + 0.5 * Math.sin(t * 2.6 * A.gr + A.ph)));
          let dx = side * Math.cos(a), dy = Math.sin(a) * 0.6 + 0.15; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
          const w = [p[0] + dx * r, p[1] + dy * r], th = Math.acos(clamp((la * la + r * r - lb * lb) / Math.max(1e-6, 2 * la * r), -1, 1)), sg = A.bend * side;
          const ea = Math.atan2(dy, dx) + sg * th, e = [p[0] + Math.cos(ea) * la, p[1] + Math.sin(ea) * la];
          A.arm.setAttribute("d", `M${f1(p[0] - side * 4 * s)},${f1(p[1])} L${P(e)} L${P(w)}`); A.arm.setAttribute("stroke-width", f2(3.2 * s));
          // the hand: palm along the forearm, fingers clutching on the arm's own rhythm (wide open when it is yanked back)
          const fa = Math.atan2(w[1] - e[1], w[0] - e[0]), gc = pulled > 0 ? 0 : smooth(clamp(0.5 + 0.75 * Math.sin(t * rate * 2 * Math.PI * A.gr + A.ph), 0, 1)), cs = side;
          const hc = [w[0] + Math.cos(fa) * 2.4 * s, w[1] + Math.sin(fa) * 2.4 * s];
          A.hand.setAttribute("cx", f1(hc[0])); A.hand.setAttribute("cy", f1(hc[1])); A.hand.setAttribute("rx", f2(3.6 * s)); A.hand.setAttribute("ry", f2(2.7 * s)); A.hand.setAttribute("stroke-width", f2(1.3 * s));
          A.hand.setAttribute("transform", `rotate(${f1(fa / D2R)},${f1(hc[0])},${f1(hc[1])})`);
          let d = "";
          for (let j = 0; j < 4; j++) {
            const spread = lerp(0.34, 0.09, gc) * (j - 1.5), b0 = fa + spread + Math.sin(t * 9 + A.ph + j) * 0.06, k1 = lerp(0.15, 1.25, gc) * cs, l1 = (4.6 + (j === 1 || j === 2 ? 1 : 0)) * s, l2 = 3.8 * s;
            const base = [hc[0] + Math.cos(fa) * 2.6 * s + Math.cos(fa + Math.PI / 2) * (j - 1.5) * 1.2 * s, hc[1] + Math.sin(fa) * 2.6 * s + Math.sin(fa + Math.PI / 2) * (j - 1.5) * 1.2 * s];
            const m = [base[0] + Math.cos(b0 + k1 * 0.5) * l1, base[1] + Math.sin(b0 + k1 * 0.5) * l1], tip = [m[0] + Math.cos(b0 + k1 * 1.6) * l2, m[1] + Math.sin(b0 + k1 * 1.6) * l2];
            d += `M${P(base)} L${P(m)} L${P(tip)} `;
          }
          { const tb = fa - cs * lerp(1.0, 0.45, gc), tb2 = tb + cs * lerp(0.2, 0.9, gc), b = [hc[0] - Math.cos(fa) * 0.5 * s, hc[1] - Math.sin(fa) * 0.5 * s], m = [b[0] + Math.cos(tb) * 4 * s, b[1] + Math.sin(tb) * 4 * s], tip = [m[0] + Math.cos(tb2) * 3 * s, m[1] + Math.sin(tb2) * 3 * s]; d += `M${P(b)} L${P(m)} L${P(tip)}`; }
          A.fing.setAttribute("d", d); A.fing.setAttribute("stroke-width", f2(1.4 * s));
        });
      },
    };

    // ================================================================ foil_blanket (E030 #8): a silver emergency blanket on a body
    // { type: "foil_blanket", actor, at?, slide?: t (he sits up: the blanket slips down off the chest to the legs, then slides off onto the
    //   floor beside him over `dur`, 1.1 s), until?, color? (#c9ced3), gold?: true (the gold face showing) } — crinkled silver foil over a
    //   lying body from the neck to the feet, following the joints every frame (it rises and falls with the breathing / the twitch),
    //   creases and white highlights; after the slide it lies in a crumpled heap on the floor. Drawn just in front of the actor.
    OBJ.foil_blanket = {
      make(g, o) {
        const col = o.gold ? "#d9b75e" : o.color || "#c9ced3", E = { g: el("g", {}, g) };
        E.body = el("path", { fill: col, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.g);
        E.crease = el("path", { fill: "none", stroke: shadeHex(col, 0.7), "stroke-width": 1.1, "stroke-linecap": "round" }, E.g);
        E.hi = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.9 }, E.g);
        E.gl = el("path", { fill: "#ffffff", opacity: 0 }, E.g);
        return E;
      },
      draw(E, o, t, on, S) {
        const A = S.actors[o.actor]; if (!on || !A || !A.cur || !A.J || A.cur.hidden) { E.g.setAttribute("opacity", 0); return; }
        E.g.setAttribute("opacity", 1);
        const cur = A.cur, J = A.J, hs = (cur.rideS || cur.sNow || 1) * (A.spec.height || 1), f = cur.face || 1, P = (q) => [cur.x + f * q[0] * hs, cur.y + q[1] * hs];
        o._z = o.z ?? (cur.z ?? cur.y) + 0.5;
        const dur = o.dur ?? 1.1, u = o.slide != null ? clamp((t - o.slide) / dur, 0, 1) : 0, c = clamp(u / 0.45, 0, 1), off = clamp((u - 0.45) / 0.55, 0, 1);
        const neck = P(J.neck), hip = P(J.hip), kn = [P(J.knee[0]), P(J.knee[1])], ft = [P(J.foot[0]), P(J.foot[1])], gy = cur.y + 5 * hs;
        // the covered line: neck (or over the head: `head: true`) → hip → knees → feet (from the hip once it has slipped); the top
        // edge rides 11 u above the joints (a drape ≈ 0.2 m over the body)
        const head = o.head && J.head && J.head.c ? P(J.head.c) : null, top0 = head ? [head[0] + Math.sign(head[0] - hip[0] || -f) * 9 * hs, head[1]] : neck;
        const start = [lerp(top0[0], hip[0], c), lerp(top0[1], hip[1], c)], kneeT = kn[0][1] < kn[1][1] ? kn[0] : kn[1], footFar = Math.abs(ft[0][0] - hip[0]) > Math.abs(ft[1][0] - hip[0]) ? ft[0] : ft[1];
        const lift = 11 * hs, st0 = start, pts = [st0, [lerp(start[0], hip[0], 0.5), lerp(start[1], hip[1], 0.5)], hip, kneeT, footFar].map((p) => [p[0], p[1] - lift]);
        const end = [footFar[0] + Math.sign(footFar[0] - start[0] || f) * 7 * hs, gy];
        const beg = [st0[0] - Math.sign(footFar[0] - st0[0] || f) * 5 * hs, gy];
        // sliding off: the whole sheet drifts to the floor beside the legs and flattens into a heap
        const heap = [lerp(hip[0], footFar[0], 0.5) + f * 4 * hs, gy], k = EASE.inOut(off);
        const T = (p, i) => [lerp(p[0], heap[0] + (i - 3) * 9 * hs * (1 - 0.3 * k), k), lerp(p[1], gy - (i % 2 ? 7 : 3) * hs, k)];
        const top = [beg, ...pts, end].map((p, i) => T(p, i));
        let d = `M${f1(top[0][0])},${f1(gy)} L${f1(top[0][0])},${f1(top[0][1])}`;
        for (let i = 1; i < top.length; i++) { const a = top[i - 1], b = top[i], m = [(a[0] + b[0]) / 2 + Math.sin(i * 2.3 + t * 0.6) * 1.2 * hs, (a[1] + b[1]) / 2 - 2 * hs]; d += ` Q${f1(m[0])},${f1(m[1])} ${f1(b[0])},${f1(b[1])}`; }
        d += ` L${f1(top[top.length - 1][0])},${f1(gy)} Z`;
        E.body.setAttribute("d", d); E.body.setAttribute("stroke-width", f2(Math.max(1, 1.6 * hs)));
        // creases (fixed in the sheet: between the top points) + highlights
        let cr = "", hl = "";
        for (let i = 1; i < top.length - 1; i++) { const a = top[i], b = top[i + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; cr += `M${f1(a[0])},${f1(a[1] + 2 * hs)} L${f1(m[0] + 3 * hs)},${f1(gy - 2 * hs)} M${f1(m[0])},${f1(m[1] + 1 * hs)} L${f1(b[0] - 2 * hs)},${f1((m[1] + gy) / 2)} `; hl += `M${f1(a[0] + 2 * hs)},${f1(a[1] + 1.4 * hs)} L${f1(m[0])},${f1(m[1] + 1 * hs)} `; }
        E.crease.setAttribute("d", cr); E.crease.setAttribute("stroke-width", f2(Math.max(0.6, 1 * hs)));
        E.hi.setAttribute("d", hl); E.hi.setAttribute("stroke-width", f2(Math.max(0.8, 1.4 * hs)));
        const gv = Math.sin(t * 2.1 + 1.3); if (gv > 0.9) { const p = top[2]; E.gl.setAttribute("d", star30(p[0], p[1] + 1.5 * hs, 0.8 * hs, 5 * hs, 4, 0.3)); E.gl.setAttribute("opacity", f3((gv - 0.9) * 9)); } else E.gl.setAttribute("opacity", 0);
      },
    };

    // ---------------------------------------------------------------- mount: sortable layers + the cage run (no-op without these types)
    const SORT30 = new Set(["scooter", "foil_blanket", "door_hands", "coins"]);
    function mount30(S) {
      for (const ob of [...S.objs]) {
        const o = ob.o;
        if (SORT30.has(o.type) && o.layer !== "back" && !o.front) ob.sortable = true;
        if ((o.type === "scaffold" || o.type === "scaffold_hatch") && o.layer === "actors") ob.sortable = true;
        if (o.type === "roll_cage") rcMount(S, ob);
      }
    }
    HOOKS.onMount("e030_set", { post: mount30 });
  }
  // ===== H2-E030 set pieces (agent B) END =====
  // ---- H2-E030 engine pass D (2026-11-08) — stage `prop` at the plate's ground scale. Guide: guide/cast-items.md "H2-E030 engine pass D".
  // { type: "prop", prop, x, y, ground: true, scale? (× figure units, 1) } = the prop drawn at the size it has in a figure's hand at that
  //   floor spot (scaleAt the plate's ground at y) instead of the raw px `scale` (3): a hat on the floor = head-sized, a dropped tool = hand-sized.
  // A free-standing coat_stand (no `carry`) always fits: full height = the figure height at its feet × `size` (1 ≈ 1.75 m), standing
  //   upright with x, y = the bottom of its round base on the floor (`scale` is ignored; `fit: false` = the old raw-scale drawing).
  // Shots without `ground` / a free coat_stand go through the old make / draw untouched.
  {
    const mk0 = OBJ.prop.make, dr0 = OBJ.prop.draw;
    const STAND_H30D = 43.3, STAND_FOOT30D = 31.4; // rig.js PROPS.coat_stand: knob top −11.9 … base bottom 31.4
    const fitStand = (o) => (o.prop === "coat_stand" || o.prop === "pallet_stand") && o.fit !== false && !o.carry; // motion 13 pass: + pallet_stand (same frame)
    OBJ.prop.make = (g, o, id) => {
      if (!fitStand(o)) return mk0(g, o, id);
      const G = el("g", {}, g), inner = el("g", { transform: `translate(0,${-STAND_FOOT30D})` }, G);
      H.PROPS[o.prop](inner, o); return { G, d30: true };
    };
    OBJ.prop.draw = (E, o, t, on, S) => {
      const st = fitStand(o);
      if (!st && !o.ground) return dr0(E, o, t, on, S);
      const SS = S || o._stage, y = o.y, x = o.x, s0 = SS && SS.plate ? scaleAt(SS.plate, y, x) : 1;
      const sc = st ? (s0 * 100 * (o.size ?? 1)) / STAND_H30D : s0 * (o.scale ?? 1);
      return dr0(E, Object.assign({}, o, { scale: sc }), t, on, S);
    };
  }
  // ---- H2-E030 engine pass D END