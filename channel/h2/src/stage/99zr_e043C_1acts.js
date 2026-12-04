  // ================================================================ H2-E043 ENGINE PASS C · 1. acting steps (stage, no motion level, 2026-12-05)
  // guide/everyday-acting.md "H2-E043 pass C — counts, hangs, two-man carry". OPT-IN step keys only; shots without them draw as before.
  //   step `count_shells: n | { n, every? (0.45 s a shell), keep?: true }` — the gun (prop, hand 1) held low across the waist, the shells thumbed
  //     out of the tube one by one into the lead hand's palm (prop2 `shells_palm` n = 1 … n), then the palm raised to the chest and looked at.
  //     `keep: false` = 1.2 s later the shells are gone again (prop2 back) and the held pose returns.
  //   step `count: { look?: ["<actor>" | [x, y], …], n? (without look), every? (0.6 s), hand? (0: prop2 | 1: prop), from? (1) }` — a hand raised
  //     at the shoulder counting on its fingers (prop `count_fingers` 1 … 5, then round again), the head turning to each person in turn.
  //   drag key `lift: true | "<pose>"` (with `alive: true`) — the target is crouched / kneeling (a dead one on top of someone): it is yanked up
  //     onto its feet (z_stand / stand, or that pose) as the dragger grips, then hauled backward on its feet by the collar (the motion-54 standing
  //     haul) instead of the floor drag.
  //   step `strap_hang: { from: [x, y] | { actor, at? ("hand1") }, len? (6 units strap below the anchor to the hands), sway? (7 deg), strap? ("#6a5f3a" |
  //     false), until?, pull?: "<actor>", release?: t }` — hanging below a rail / a hand by a bag strap: the arms straight up on the strap, the body
  //     swinging under the anchor and dying out; the strap drawn from the anchor to the chest. `pull` = that actor (a dead one) hangs from his feet
  //     below him; at `release` it drops away.
  //   support key `with: "<actor>"` (two-man carry) — a second helper on her other side: he walks with the first (his walks copied, offset), his
  //     arm round her waist, her other arm over his shoulders, her bad leg (`leg`: 0 | 1, default 1) held off the ground (`hop: false` = not).
  //   free `by: "hand"` (restraints kit, 99u): fingers picking at the knot; here: the rope falls away from the bind and lies on the floor
  //     (`drop: false` = not drawn, `drop: { until }`).
  {
    const hidC = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const fC = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const PC = (p) => `${fC(p[0])},${fC(p[1])}`;
    const byT = (a, b) => (a.t ?? 0) - (b.t ?? 0);
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const hsOf = (A, st) => (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1);
    const pxH = (S, A, p) => 100 * scaleAt(S.plate, p[1], p[0]) * (A.scale || 1) * ((A.spec && A.spec.height) || 1); // figure px height at a point
    const mapJ = (J, f) => {
      const O = { ...J, hip: f(J.hip), neck: f(J.neck), sh: f(J.sh), knee: J.knee.map(f), foot: J.foot.map(f), toe: (J.toe || []).map(f), elbow: J.elbow.map(f), hand: J.hand.map(f) };
      if (J.head) O.head = { ...J.head, c: f(J.head.c) };
      return O;
    };
    const rotP = (c, deg) => { const a = deg * D2R, ca = Math.cos(a), sa = Math.sin(a); return (p) => [c[0] + (p[0] - c[0]) * ca - (p[1] - c[1]) * sa, c[1] + (p[0] - c[0]) * sa + (p[1] - c[1]) * ca]; };
    const ik2 = (A, T, l1, l2) => { // two bones from A to T, the elbow / knee bent down-and-out
      const dx = T[0] - A[0], dy = T[1] - A[1], dist = Math.hypot(dx, dy) || 0.001, d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
      const base = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
      const c1 = [A[0] + l1 * Math.cos(base + al), A[1] + l1 * Math.sin(base + al)], c2 = [A[0] + l1 * Math.cos(base - al), A[1] + l1 * Math.sin(base - al)];
      const mid = c1[1] > c2[1] ? c1 : c2, end = dist > l1 + l2 ? [A[0] + (dx / dist) * (l1 + l2 - 0.01), A[1] + (dy / dist) * (l1 + l2 - 0.01)] : T;
      return [mid, end];
    };
    const L2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const prop2Before = (A, t) => { let p = A.prop2 ?? null; for (const s of A.do || []) { if ((s.t ?? 0) >= t) break; if (s.prop2 !== undefined) p = s.prop2; } return p; };
    const propBefore = (A, t) => { let p = A.prop ?? null; for (const s of A.do || []) { if ((s.t ?? 0) >= t) break; if (s.prop !== undefined) p = s.prop; } return p; };
    // another actor's joints / px point at t, computed (not this frame's cache: seek-safe)
    const otherJ = (B, t, depth) => { try { const bs = actorState(B, t, CUR.plate, depth + 1); if (!bs || !Number.isFinite(bs.x)) return null; return { bs, J: actorJoints(B, bs, t, depth + 1), hs: hsOf(B, bs) }; } catch (e) { return null; } };
    const wpt = (O, p) => [O.bs.x + (O.bs.face || 1) * p[0] * O.hs, O.bs.y + p[1] * O.hs];

    // ================================================================ mount (pre: runs before the restraints / motion-20 / motion-54 kits)
    function preActs(S) {
      for (const A of S.list || []) {
        if (!A || !Array.isArray(A.do)) continue;
        const has = A.do.some((q) => q && (q.count_shells != null || q.count || q.strap_hang || (q.drag && q.drag.lift) || (q.support && q.support.with)));
        if (!has) continue;
        const add = [];
        A.do = A.do.map((q) => {
          if (!q) return q;
          const t = q.t ?? 0;
          if (q.count_shells != null) { // ---- shells thumbed out and counted
            const C = typeof q.count_shells === "number" ? { n: q.count_shells } : q.count_shells || {}, { count_shells, ...rest } = q;
            const n = clamp(Math.round(C.n ?? 5), 1, 8), ev = C.every ?? 0.45, p2 = prop2Before(A, t), back = poseBefore(A, t);
            if (rest.pose === undefined) { rest.pose = "shell_thumb43"; rest.blend = 0.3; }
            if (rest.look === undefined) rest.look = [0.3, 0.9];
            for (let k = 1; k <= n; k++) add.push({ t: +(t + 0.4 + (k - 1) * ev).toFixed(3), prop2: { type: "shells_palm", n: k, scale: C.scale ?? 1.4 }, jolt: { lean: 2, dur: 0.16, in: 0.04 } });
            const tE = t + 0.4 + (n - 1) * ev + 0.35;
            add.push({ t: +tE.toFixed(3), pose: "shell_look43", blend: 0.35, look: [0.35, 1] });
            if (C.keep === false) add.push({ t: +(tE + 1.2).toFixed(3), prop2: p2, pose: back, blend: 0.4 });
            hidC(A, "_cs43", [...(A._cs43 || []), { t, n, ev }]);
            return rest;
          }
          if (q.count) { // ---- counting heads on the fingers
            const C = q.count === true ? {} : q.count, { count, ...rest } = q, look = Array.isArray(C.look) ? C.look : [], n = look.length || clamp(Math.round(C.n ?? 3), 1, 20), ev = C.every ?? 0.6, hand = C.hand === 1 ? 1 : 0;
            const key = hand ? "prop" : "prop2", prev = hand ? propBefore(A, t) : prop2Before(A, t), here = posBefore(A, t), f = faceBefore(A, t) || 1, hp = here[1] - 0.86 * pxH(S, A, here);
            rest.hands = hand ? [null, [15, -77]] : [[15, -77], null];
            for (let i = 0; i < n; i++) {
              const ti = +(t + 0.25 + i * ev).toFixed(3), st = { t: ti, [key]: { type: "count_fingers", scale: C.scale ?? 1.3, n: (((C.from ?? 1) - 1 + i) % 5) + 1 } }, L = look[i];
              let tp = null; if (typeof L === "string" && S.actors[L]) { const T = S.actors[L], p = posBefore(T, ti); tp = [p[0], p[1] - 0.8 * pxH(S, T, p)]; } else if (Array.isArray(L)) tp = L;
              if (tp) { const dx = (tp[0] - here[0]) * f, dy = tp[1] - hp, d = Math.hypot(dx, dy) || 1; st.look = [+clamp((dx / d) * 1.4, -2.2, 2.2).toFixed(2), +clamp((dy / d) * 1.4, -1.6, 1.6).toFixed(2)]; }
              add.push(st);
            }
            add.push({ t: +(t + 0.25 + n * ev).toFixed(3), hands: null, [key]: prev });
            return rest;
          }
          if (q.drag && q.drag.lift && q.drag.alive && q.drag.target && S.actors[q.drag.target]) { // ---- the crouched dead one yanked up first
            const B = S.actors[q.drag.target], pose = typeof q.drag.lift === "string" ? q.drag.lift : B.spec && B.spec.kind === "zombie" ? "z_stand" : "stand";
            B.do = [...(B.do || []), { t: +Math.max(0, t - 0.01).toFixed(3), pose, blend: q.drag.liftDur ?? 0.45 }].sort(byT);
            return q;
          }
          if (q.strap_hang) { // ---- hanging under a rail by a strap
            const Hs = q.strap_hang, { strap_hang, ...rest } = q;
            if (rest.pose === undefined) { rest.pose = "hang_strap43"; rest.blend = 0.3; }
            hidC(A, "_hang43", [...(A._hang43 || []), { t, ...Hs }]);
            if (Hs.pull && S.actors[Hs.pull] && S.actors[Hs.pull] !== A) { const D = S.actors[Hs.pull]; D.do = [...(D.do || []), { t, pose: "hang_strap43", blend: 0.3 }].sort(byT); hidC(D, "_hpull43", { by: A, t, release: Hs.release ?? null, until: Hs.until ?? null }); }
            return rest;
          }
          if (q.support && q.support.with && S.actors[q.support.with] && S.actors[q.support.target]) { // ---- two-man carry: the second helper
            const C = S.actors[q.support.with], B = S.actors[q.support.target]; if (C === A || C === B) return q;
            const stops = A.do.filter((s) => s && s.support === null && (s.t ?? 0) > t).map((s) => s.t), t1 = stops.length ? Math.min(...stops) : Infinity;
            const side = q.support.side === "far" ? -1 : 1, pa = posBefore(A, t), g1 = A.do.find((g) => g && g.go && g.go.to && (g.t ?? 0) >= t && (g.t ?? 0) < t1), F = (g1 && Math.sign(g1.go.to[0] - pa[0])) || faceBefore(A, t) || 1, u = pxH(S, A, pa) / 100, off = [F * 10 * u, side * 8 * u]; // he walks a little ahead of her, on her other side
            const slot = [pa[0] + off[0], pa[1] + off[1]], pc = posBefore(C, t), d0 = Math.hypot(slot[0] - pc[0], slot[1] - pc[1]), ta = d0 > 4 * u ? clamp(d0 / (140 * u), 0.25, 1.0) : 0;
            const cAdd = [];
            if (ta) cAdd.push({ t, go: { to: [Math.round(slot[0]), Math.round(slot[1])], dur: +ta.toFixed(3), gait: "walk" } });
            cAdd.push({ t: +(t + ta + 0.05).toFixed(3), face: F, pose: "stand", blend: 0.2, grip: { actor: B.key, at: "waist", hand: 0, blend: 0.3 } });
            for (const g of A.do) if (g && g.go && g.go.to && (g.t ?? 0) >= t && (g.t ?? 0) < t1) cAdd.push({ t: +Math.max((g.t ?? 0) + 0.02, t + ta + 0.06).toFixed(3), go: { ...g.go, to: [Math.round(g.go.to[0] + off[0]), Math.round((g.go.to[1] ?? pa[1]) + off[1])] } });
            if (Number.isFinite(t1)) cAdd.push({ t: +t1.toFixed(3), grip: null });
            C.do = [...(C.do || []), ...cAdd].sort(byT);
            hidC(B, "_two43", { A, C, t0: t, t1, leg: q.support.leg === 0 ? 0 : 1, hop: q.support.hop !== false });
            return q;
          }
          return q;
        });
        if (add.length) A.do = [...A.do, ...add].sort(byT);
      }
    }

    // ================================================================ joints: hanging bodies, the two-man carry
    HOOKS.onJoints("e043c_acts", (A, st, t, depth, J) => {
      if (!A || !st || !J || !J.hand || !CUR || (depth || 0) > 2) return J;
      try {
        if (A._hang43) {
          const H = A._hang43.filter((h) => t >= h.t && (h.until == null || t < h.until)).pop();
          if (H) {
            const hs = hsOf(A, st), f = st.face || 1;
            let aw = Array.isArray(H.from) ? H.from : null;
            if (!aw && H.from && H.from.actor && CUR.actors[H.from.actor] && CUR.actors[H.from.actor] !== A) { const O = otherJ(CUR.actors[H.from.actor], t, depth || 0); if (O) aw = wpt(O, bodyPt(O.J, H.from.at || "hand1")); }
            if (aw) {
              const aL = [(aw[0] - st.x) / (f * hs), (aw[1] - st.y) / hs], hm = L2(J.hand[0], J.hand[1], 0.5), tg = [aL[0], aL[1] + (H.len ?? 6)], w = sm((t - H.t) / 0.4);
              let O = mapJ(J, (p) => [p[0] + (tg[0] - hm[0]) * w, p[1] + (tg[1] - hm[1]) * w]);
              const tau = t - H.t, th = (H.sway ?? 7) * Math.exp(-tau * 0.7) * Math.sin(tau * 2.4) * w;
              if (th) { const R = rotP(aL, th); O = mapJ(O, R); }
              O.air = true; return O;
            }
          }
        }
        if (A._hpull43) {
          const P = A._hpull43;
          if (t >= P.t && (P.until == null || t < P.until)) {
            const O = otherJ(P.by, Math.min(t, P.release ?? t), depth || 0);
            if (O) {
              const hs = hsOf(A, st), f = st.face || 1, fw = wpt(O, L2(O.J.foot[0], O.J.foot[1], 0.5)), fL = [(fw[0] - st.x) / (f * hs), (fw[1] - st.y) / hs];
              const hm = L2(J.hand[0], J.hand[1], 0.5), w = sm((t - P.t) / 0.4), tau = P.release != null ? Math.max(0, t - P.release) : 0, drop = 280 * tau * tau;
              const X = mapJ(J, (p) => [p[0] + (fL[0] - hm[0]) * w, p[1] + (fL[1] - hm[1]) * w + drop + (tau > 1.3 ? 4000 : 0)]);
              X.air = true; return X;
            }
          }
        }
        if (A._two43) {
          const T2 = A._two43, w = Math.min(sm((t - T2.t0 - 0.3) / 0.4), 1 - sm((t - T2.t1) / 0.3));
          if (w > 0) {
            let O = { ...J, knee: J.knee.slice(), foot: J.foot.slice(), toe: (J.toe || []).slice(), elbow: J.elbow.slice(), hand: J.hand.slice() };
            if (T2.hop) { // the bad leg held off the ground, bent back at the knee
              const i = T2.leg, kn = [J.hip[0] + 3, J.hip[1] + 18], ft = [kn[0] - 9, kn[1] + 9];
              O.knee[i] = L2(J.knee[i], kn, w); O.foot[i] = L2(J.foot[i], ft, w); if (O.toe[i]) O.toe[i] = L2(J.toe[i], [ft[0] + 2.4, ft[1] + 0.4], w);
            }
            if (J.view === "side" || !J.view) { // her other arm over the second helper's shoulders
              const C = otherJ(T2.C, t, depth || 0);
              if (C) {
                const hs = hsOf(A, st), f = st.face || 1, cw = wpt(C, bodyPt(C.J, "shoulders")), cL = [(cw[0] - st.x) / (f * hs), (cw[1] - st.y) / hs];
                const tgt = L2(J.hand[1], cL, w), l1 = Math.hypot(J.elbow[1][0] - J.sh[0], J.elbow[1][1] - J.sh[1]) || 15, l2 = Math.hypot(J.hand[1][0] - J.elbow[1][0], J.hand[1][1] - J.elbow[1][1]) || 14;
                const [e, h] = ik2(J.sh, tgt, l1, l2); O.elbow[1] = e; O.hand[1] = h;
              }
            }
            return O;
          }
        }
      } catch (e) { /* keep the frame */ }
      return J;
    });

    // ================================================================ objects: the strap of a hanging body, the rope fallen from an untied knot
    const P1 = (g, a) => el("path", Object.assign({ fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, a || {}), g);
    OBJ.__hang43 = {
      make: (g) => ({ G: g, i: P1(g, { stroke: INK }), s: P1(g, {}) }),
      draw(E, o, t) {
        const A = o._A, H = o._H, on = t >= H.t && (H.until == null || t < H.until) && A.J && A.cur && A.hsNow;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        let aw = Array.isArray(H.from) ? H.from : null;
        if (!aw && H.from && H.from.actor) { const B = o._stage.actors[H.from.actor]; if (B && B.handPx && B.J) { const at = H.from.at || "hand1"; aw = /^hand[01]$/.test(at) ? B.handPx[+at.slice(4)] : [B.cur.x + B.cur.face * bodyPt(B.J, at)[0] * B.hsNow, B.cur.y + bodyPt(B.J, at)[1] * B.hsNow]; } }
        if (!aw) { E.G.setAttribute("opacity", 0); return; }
        const c = A.cur, hs = A.hsNow, J = A.J, ch = L2(J.sh, J.hip, 0.35), cw = [c.x + c.face * ch[0] * hs, c.y + ch[1] * hs], k = hs; // px per figure unit
        const d = `M${PC(aw)} L${PC(cw)} L${PC([c.x + c.face * (J.hip[0] - 4) * hs, c.y + J.hip[1] * hs])}`;
        E.i.setAttribute("d", d); E.i.setAttribute("stroke-width", fC(Math.max(1.6, 1.3 * k + 1.6))); E.s.setAttribute("d", d); E.s.setAttribute("stroke", H.strap || "#6a5f3a"); E.s.setAttribute("stroke-width", fC(Math.max(1, 1.3 * k)));
        o._z = c.y + 0.3;
      },
    };
    OBJ.__untie43 = {
      make: (g) => ({ G: g, i: P1(g, { stroke: INK }), s: P1(g, {}) }),
      draw(E, o, t) {
        const R = o._R, B = R.B, on = t >= R.rel && (R.until == null || t < R.until) && B.J && B.cur && B.hsNow;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const c = B.cur, hs = B.hsNow, J = B.J, f = c.face || 1, W = (p) => [c.x + f * p[0] * hs, c.y + p[1] * hs], k = hs; // px per figure unit
        const b = R.what === "ankles" ? L2(J.foot[0], J.foot[1], 0.5) : L2(J.hand[0], J.hand[1], 0.5), b0 = W([b[0], b[1] - 1]), floor = c.y + 0.5 * k;
        const u = sm((t - R.rel) / 0.4), y = lerp(b0[1], floor, u * u), x = b0[0] + f * hs * u, r = 3.2 * k, flat = lerp(0.8, 0.28, u);
        let d = ""; for (let i = 0; i < 3; i++) { const cx = x + (i - 1) * r * 0.7, cy = y - r * flat - i * 0.3 * k; d += `M${fC(cx - r)},${fC(cy)} a${fC(r)},${fC(r * flat)} 0 1,0 ${fC(2 * r)},0 a${fC(r)},${fC(r * flat)} 0 1,0 ${fC(-2 * r)},0 `; } // three loose loops
        d += `M${fC(x + r * 1.6)},${fC(y - r * flat)} q${fC(r * 1.4)},${fC(r * 0.2)} ${fC(r * 2.6)},${fC(r * flat * 0.8 + 1)}`;
        E.i.setAttribute("d", d); E.i.setAttribute("stroke-width", fC(Math.max(1.6, 0.9 * k + 1.5))); E.s.setAttribute("d", d); E.s.setAttribute("stroke", R.color || "#c9b48a"); E.s.setAttribute("stroke-width", fC(Math.max(0.9, 0.9 * k)));
        o._z = c.y + 1;
      },
    };
    function postActs(S) {
      for (const A of S.list || []) for (const H of A._hang43 || []) if (H.strap !== false && H.from) { const o = { type: "__hang43", _stage: S }; hidC(o, "_A", A); hidC(o, "_H", H); const g = el("g", {}, S.back); S.objs.push({ o, g, E: OBJ.__hang43.make(g, o), sortable: true }); }
      // free by hand: the rope falls away (read from the shot's own steps — the restraints kit removes the step)
      for (const a of (S.shot && S.shot.stage && S.shot.stage.actors) || []) {
        const key = a.key || String(a.who || "").split("@")[0];
        for (const q of a.do || []) {
          if (!q || !q.free || typeof q.free !== "object" || q.free.by !== "hand" || q.free.drop === false) continue;
          const B = S.actors[q.free.target || key]; if (!B) continue;
          const rel = (q.t ?? 0) + (q.free.dur ?? 2.0), dr = typeof q.free.drop === "object" ? q.free.drop : {};
          const o = { type: "__untie43", _stage: S }; hidC(o, "_R", { B, rel, what: q.free.what || "hands", until: dr.until ?? null, color: dr.color || null });
          const g = el("g", {}, S.back); S.objs.push({ o, g, E: OBJ.__untie43.make(g, o), sortable: true });
        }
      }
    }
    for (const k of ["__hang43", "__untie43"]) { const v = OBJ[k]; delete OBJ[k]; Object.defineProperty(OBJ, k, { value: v, enumerable: false, configurable: true, writable: true }); } // internal: not plannable types
    HOOKS.onMount("e043c_acts", { pre: (S) => { try { preActs(S); } catch (e) { /* keep safe */ } }, post: (S) => { try { postActs(S); } catch (e) { /* keep safe */ } } });
    if (E043A && E043A.evA) E043A.evA.push((S) => { // foley: chained into H2Stage.E043A.events (existing kit groups only)
      const out = [];
      for (const A of S.list || []) {
        for (const c of A._cs43 || []) for (let k = 0; k < c.n; k++) out.push({ T: c.t + 0.4 + k * c.ev, g: "rs-cuff-click", why: "a shell thumbed out of the tube", actor: A.key, x: A.x, vol: 0.5 });
        for (const H of A._hang43 || []) out.push({ T: H.t + 0.1, g: "rs-rope-creak", why: "the strap takes his weight", actor: A.key, x: A.x, vol: 0.6 });
        const lit = new Set(); for (const p of [A.prop, A.prop2, ...(A.do || []).flatMap((s) => (s ? [s.prop, s.prop2] : []))]) if (p && typeof p === "object" && p.type === "hand_flares" && typeof p.lit === "number") lit.add(p.lit);
        for (const T of lit) { out.push({ T, g: "match-strike", why: "the hand flare struck on its cap", actor: A.key, x: A.x, vol: 0.7 }); out.push({ T: T + 0.12, g: "e40-flare-hiss", why: "the red flare burning", actor: A.key, x: A.x, vol: 0.6 }); }
      }
      return out;
    });
  }
