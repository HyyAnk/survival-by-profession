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