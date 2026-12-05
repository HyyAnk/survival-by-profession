  // ================================================================ H2-E045 ENGINE PASS A · 1. the rite + bites (stage, no motion level, 2026-12-05)
  // guide/everyday-acting.md "H2-E045 pass A — the rite" + guide/fights-combat.md "H2-E045 pass A — bites". OPT-IN step keys only; shots
  // without them draw exactly as before.
  //   step `anoint: "<actor>" | { target, mode?: "oil" | "cross" (oil: the oil stock in hand 0, opened first, a soft gleam left on the forehead
  //     for 3 s), dur? (2.2), kneel?: true | false (auto: a lying / sitting-on-the-floor / kneeling / downed target = kneel) }` — the near hand
  //     reaches the target's forehead and the thumb traces a small cross (down, then across); the pose (anoint_kneel45 / anoint_stand45) and the
  //     facing are set for the step, the pose before comes back at the end. Works on a lying, seated or standing target, living or dead.
  //   step `bless: true | "self" | { over?: "self" | "<actor>" | [x, y], dur? (1.6) }` — the sign of the cross: `self` = forehead → chest → far
  //     shoulder → near shoulder; `over` = the hand raised in front (pose bless45) traces a cross in the air (down, then across), turned to `over`.
  //   step on a DEAD actor `bite: { target, at?: "hand" | "forearm" | "neck" | "shoulder" | "face" (hand), dur? (0.8), tear?: t, arm? (1) }` —
  //     the head locks on the body point (the pair meet halfway for a hand / forearm: the victim's arm is pulled to the teeth, the dead's hands
  //     grab it), a chewing judder, then at `tear` (else t + dur) the victim tears free: a dust puff, the victim's pose `clutch_arm` (hand /
  //     forearm) for 0.9 s, the dead jerks back. Cartoon: no blood. Place them within reach (≤ ≈ 0.35 heights apart).
  //   step on a DEAD actor `drag_back: { target, at?: "ankle" | "leg" | "collar" (ankle), to: [x, y], dur? (2) }` — the floor drag of the
  //     close-quarters kit done by the dead (= `drag { alive: true, lie: true }`): it grips at t + 0.3 and walks backward to `to`; the victim
  //     (lying — give it a `down` first) slides along clawing at the ground (both arms reaching past the head, alternating). Lay the victim feet toward `to` (a lying
  //     figure's head points to −face: victim `face` = the sign of to.x − its x), else `H2Stage.E045A.warn(S)` lists it.
  {
    const hidE = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const fE = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const PE = (p) => `${fE(p[0])},${fE(p[1])}`;
    const byT = (a, b) => (a.t ?? 0) - (b.t ?? 0);
    const smE = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const L2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const hsOf = (A, st) => (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1);
    const ik2 = (A, T, l1, l2) => {
      const dx = T[0] - A[0], dy = T[1] - A[1], dist = Math.hypot(dx, dy) || 0.001, d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
      const base = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
      const c1 = [A[0] + l1 * Math.cos(base + al), A[1] + l1 * Math.sin(base + al)], c2 = [A[0] + l1 * Math.cos(base - al), A[1] + l1 * Math.sin(base - al)];
      const mid = c1[1] > c2[1] ? c1 : c2, end = dist > l1 + l2 ? [A[0] + (dx / dist) * (l1 + l2 - 0.01), A[1] + (dy / dist) * (l1 + l2 - 0.01)] : T;
      return [mid, end];
    };
    const armTo = (J, O, i, T, w) => { // arm i of O (a copy of J) reaches T (local units) with weight w
      if (!(w > 0)) return;
      const l1 = Math.hypot(J.elbow[i][0] - J.sh[0], J.elbow[i][1] - J.sh[1]) || 15, l2 = Math.hypot(J.hand[i][0] - J.elbow[i][0], J.hand[i][1] - J.elbow[i][1]) || 14;
      const [e, h] = ik2(J.sh, L2(J.hand[i], T, w), l1, l2); O.elbow[i] = e; O.hand[i] = h;
    };
    const copyJ = (J) => ({ ...J, elbow: J.elbow.slice(), hand: J.hand.slice() });
    const poseName = (p) => (typeof p === "string" ? p : p && typeof p === "object" ? String(p.base || p.name || "") : "");
    const prop2Before = (A, t) => { let p = A.prop2 ?? null; for (const s of A.do || []) { if ((s.t ?? 0) >= t) break; if (s.prop2 !== undefined) p = s.prop2; } return p; };
    const LOW = /lie|prone|flat|supine|sit_floor|kneel|z_lie|dead|down|crawl|slump/;
    const lowAt = (B, t) => { // a body on the floor at t (lying / kneeling / downed and not risen)
      let low = LOW.test(poseName(B.pose)) || !!B.down;
      for (const s of (B.do || []).slice().sort(byT)) { if ((s.t ?? 0) > t) break; if (s.down) low = true; if (s.rise) low = false; if (s.pose !== undefined && !s.down) low = LOW.test(poseName(s.pose)); }
      return low;
    };
    let prev45 = null; // the joints chain up to (not including) this pass: the "natural" joints of another actor
    const natOf = (B, t, depth) => { try { const bs = actorState(B, t, CUR.plate, (depth || 0) + 1); if (!bs || !Number.isFinite(bs.x)) return null; const J = prev45 ? prev45(B, bs, t, (depth || 0) + 1) : actorJoints(B, bs, t, (depth || 0) + 1); return J ? { bs, J, hs: hsOf(B, bs) } : null; } catch (e) { return null; } };
    const wpt = (O, p) => [O.bs.x + (O.bs.face || 1) * p[0] * O.hs, O.bs.y + p[1] * O.hs];
    const toL = (st, hs, p) => [(p[0] - st.x) / ((st.face || 1) * hs), (p[1] - st.y) / hs];
    const ptOf = (J, at, arm) => { const i = arm === 0 ? 0 : 1; switch (at) { case "forearm": return L2(J.elbow[i], J.hand[i], 0.55); case "neck": return J.neck; case "shoulder": return [J.sh[0] + 1.5, J.sh[1] + 1]; case "face": return [J.head.c[0] + 7, J.head.c[1] + 1]; default: return J.hand[i]; } };
    const mouthOf = (J) => [J.head.c[0] + 7, J.head.c[1] + 2.5];

    // ================================================================ mount pre: the step keys → ordinary steps + records for the joints hook
    function preRite(S) {
      for (const A of S.list || []) {
        if (!A || !Array.isArray(A.do)) continue;
        const animal = A.spec && A.spec.kind === "animal";
        if (!A.do.some((q) => q && (q.anoint || q.bless || (!animal && (q.bite || q.drag_back))))) continue;
        const add = [];
        A.do = A.do.map((q) => {
          if (!q) return q;
          const t = q.t ?? 0;
          if (q.anoint) { // ---- the anointing
            const C = typeof q.anoint === "string" ? { target: q.anoint } : q.anoint, { anoint, ...rest } = q, B = S.actors[C.target];
            if (!B || B === A) { (S._e45warn || hidE(S, "_e45warn", [])).push(`anoint: no target "${C.target}"`); return rest; }
            const dur = Math.max(0.8, C.dur ?? 2.2), mode = C.mode === "cross" ? "cross" : "oil", kneel = C.kneel ?? lowAt(B, t);
            const pa = posBefore(A, t), pb = posBefore(B, t), back = poseBefore(A, t) || "stand";
            if (rest.pose === undefined) { rest.pose = kneel ? "anoint_kneel45" : "anoint_stand45"; rest.blend = rest.blend ?? 0.4; }
            if (rest.face === undefined && Math.abs(pb[0] - pa[0]) > 2) rest.face = pb[0] > pa[0] ? 1 : -1;
            if (mode === "oil") { const p2 = prop2Before(A, t); rest.prop2 = { type: "oil_stock", scale: 1.3 }; add.push({ t: +(t + 0.35).toFixed(3), prop2: { type: "oil_stock", open: true, scale: 1.3 } }, { t: +(t + dur).toFixed(3), prop2: p2 }); }
            add.push({ t: +(t + dur).toFixed(3), pose: back, blend: 0.45 });
            hidE(A, "_an45", [...(A._an45 || []), { t0: t, dur, B, mode }]);
            return rest;
          }
          if (q.bless) { // ---- the sign of the cross
            const C = q.bless === true || q.bless === "self" ? { over: "self" } : typeof q.bless === "string" ? { over: q.bless } : q.bless, { bless, ...rest } = q;
            const dur = Math.max(0.8, C.dur ?? 1.6), self = !C.over || C.over === "self", back = poseBefore(A, t) || "stand";
            if (rest.pose === undefined) { rest.pose = self ? "stand" : "bless45"; rest.blend = rest.blend ?? 0.3; }
            if (!self && rest.face === undefined) { const pa = posBefore(A, t), tp = Array.isArray(C.over) ? C.over : S.actors[C.over] ? posBefore(S.actors[C.over], t) : null; if (tp && Math.abs(tp[0] - pa[0]) > 2) rest.face = tp[0] > pa[0] ? 1 : -1; }
            add.push({ t: +(t + dur).toFixed(3), pose: back, blend: 0.35 });
            hidE(A, "_bl45", [...(A._bl45 || []), { t0: t, dur, self }]);
            return rest;
          }
          if (animal) return q;
          if (q.bite) { // ---- the bite latch
            const C = q.bite, { bite, ...rest } = q, B = S.actors[C.target];
            if (!B || B === A) { (S._e45warn || hidE(S, "_e45warn", [])).push(`bite: no target "${C.target}"`); return rest; }
            const at = C.at || "hand", t1 = C.tear ?? t + (C.dur ?? 0.8), arm = C.arm === 0 ? 0 : 1, pa = posBefore(A, t), pb = posBefore(B, t), back = poseBefore(A, t) || "z_stand";
            if (rest.pose === undefined) { rest.pose = "bite45"; rest.blend = 0.14; }
            if (rest.face === undefined && Math.abs(pb[0] - pa[0]) > 2) rest.face = pb[0] > pa[0] ? 1 : -1;
            add.push({ t: +(t1 + 0.02).toFixed(3), pose: back, blend: 0.3 });
            const R = { t0: t, t1, A, B, at, arm, torn: C.tear != null };
            if (C.tear != null && /hand|forearm/.test(at)) { const bb = poseBefore(B, t1) || "stand"; B.do = [...(B.do || []), { t: +t1.toFixed(3), pose: "clutch_arm", blend: 0.14 }, { t: +(t1 + 0.9).toFixed(3), pose: bb, blend: 0.4 }].sort(byT); }
            hidE(A, "_bt45", [...(A._bt45 || []), R]); hidE(B, "_btv45", [...(B._btv45 || []), R]);
            return rest;
          }
          if (q.drag_back) { // ---- the dead drag a living one back by the ankle
            const C = q.drag_back, { drag_back, ...rest } = q, B = S.actors[C.target];
            if (!B || B === A || !Array.isArray(C.to)) { (S._e45warn || hidE(S, "_e45warn", [])).push(`drag_back: no target / to`); return rest; }
            const dur = C.dur ?? 2;
            rest.drag = { target: C.target, at: C.at === "leg" ? "ankle" : C.at || "ankle", to: C.to, dur, alive: true, lie: true, ...(C.end ? { end: C.end } : {}) };
            hidE(B, "_db45", [...(B._db45 || []), { t0: t + 0.45, t1: t + 0.45 + dur, A }]);
            const dir = Math.sign(C.to[0] - (B.x ?? 0)); // a lying figure's head points to -face: the feet must lead toward `to`
            if (dir && (B.face ?? 1) !== dir) (S._e45warn || hidE(S, "_e45warn", [])).push(`drag_back: ${C.target} lies head-first toward 'to' (give it face ${dir})`);
            return rest;
          }
          return q;
        });
        if (add.length) A.do = [...A.do, ...add].sort(byT);
      }
    }

    // ================================================================ joints: the anointing hand, the blessing hand, the bite latch, the clawing victim
    prev45 = HOOKS.onJoints("e045a_rite", (A, st, t, depth, J) => {
      if (!A || !st || !J || !J.hand || !CUR || (depth || 0) > 2) return J;
      if (!A._an45 && !A._bl45 && !A._bt45 && !A._btv45 && !A._db45) return J;
      try {
        const hs = hsOf(A, st);
        if (A._an45) {
          const R = A._an45.find((r) => t >= r.t0 && t < r.t0 + r.dur);
          if (R) {
            const u = (t - R.t0) / R.dur, w = smE(u / 0.25) * (1 - smE((u - 0.85) / 0.15)), O = natOf(R.B, t, depth);
            if (O && w > 0) {
              const k = O.hs / hs, fh = toL(st, hs, wpt(O, O.J.head.c)), p = clamp((u - 0.3) / 0.5, 0, 1);
              const off = p < 0.5 ? [0, lerp(-3, 3, smE(p / 0.5)) * k] : [lerp(-2.6, 2.6, smE((p - 0.5) / 0.5)) * k, -0.4 * k];
              const X = copyJ(J); armTo(J, X, 1, [fh[0] + off[0] - 1.2, fh[1] + off[1] - 0.8], w); return X;
            }
          }
        }
        if (A._bl45) {
          const R = A._bl45.find((r) => t >= r.t0 && t < r.t0 + r.dur);
          if (R) {
            const u = (t - R.t0) / R.dur, w = smE(u / 0.15) * (1 - smE((u - 0.85) / 0.15)), sh = J.sh;
            const path = R.self
              ? [[J.head.c[0] + 4.5, J.head.c[1] + 3], [L2(J.sh, J.hip, 0.32)[0] + 5.5, L2(J.sh, J.hip, 0.32)[1]], [sh[0] + 2, sh[1] + 1.5], [sh[0] + 6.5, sh[1] + 2.2]]
              : [[sh[0] + 17, sh[1] - 11], [sh[0] + 17, sh[1] + 7], [sh[0] + 11, sh[1] - 2], [sh[0] + 23, sh[1] - 2]];
            const segs = [[0.15, 0.4, 0, 1], [0.4, 0.6, 1, 2], [0.6, 0.8, 2, 3]];
            let T = path[0]; for (const [a, b, i0, i1] of segs) if (u >= a) T = L2(path[i0], path[i1], smE((u - a) / (b - a)));
            if (R.self && u >= 0.4 && u < 0.6) T = [T[0], T[1]]; // (far shoulder: the hand crosses the chest)
            const X = copyJ(J); armTo(J, X, 1, T, w); return X;
          }
        }
        if (A._bt45) { // the dead biting
          const R = A._bt45.find((r) => t >= r.t0 + 0.06 && t < r.t1 + 0.14);
          if (R) {
            const O = natOf(R.B, t, depth);
            if (O) {
              const w = smE((t - R.t0) / 0.16) * (1 - smE((t - R.t1) / 0.12)), bp = wpt(O, ptOf(O.J, R.at, R.arm)), mw = wpt({ bs: st, hs }, mouthOf(J));
              const M = /hand|forearm/.test(R.at) ? L2(bp, mw, 0.5) : bp, ML = toL(st, hs, M), mo = mouthOf(J);
              let d = [ML[0] - mo[0], ML[1] - mo[1]]; const dl = Math.hypot(d[0], d[1]); if (dl > 16) d = [d[0] * 16 / dl, d[1] * 16 / dl];
              const chew = t < R.t1 ? Math.sin(t * 34) * 0.7 : 0, dx = d[0] * w, dy = d[1] * w + chew * w;
              const sh = (p) => [p[0] + dx, p[1] + dy];
              const X = { ...J, neck: sh(J.neck), sh: sh(J.sh), elbow: J.elbow.map(sh), hand: J.hand.map(sh), head: { ...J.head, c: sh(J.head.c) } };
              const gw = w * (t < R.t1 ? 1 : 0.4); armTo(X, X, 0, [ML[0] - 3, ML[1] + 4], gw); armTo(X, X, 1, [ML[0] - 1, ML[1] + 6], gw);
              return X;
            }
          }
        }
        if (A._btv45) { // the bitten: the arm pulled to the teeth / both hands pushing the head off
          const R = A._btv45.find((r) => t >= r.t0 + 0.06 && t < r.t1 + 0.1);
          if (R) {
            const O = natOf(R.A, t, depth);
            if (O) {
              const w = smE((t - R.t0) / 0.16) * (1 - smE((t - R.t1) / 0.1)), X = copyJ(J);
              if (/hand|forearm/.test(R.at)) {
                const bp = wpt({ bs: st, hs }, ptOf(J, R.at, R.arm)), mw = wpt(O, mouthOf(O.J)), M = toL(st, hs, L2(bp, mw, 0.5)), cur = ptOf(J, R.at, R.arm);
                const tug = Math.sin(t * 19) * 1.4, i = R.arm, hT = [J.hand[i][0] + (M[0] - cur[0]) - tug, J.hand[i][1] + (M[1] - cur[1])];
                armTo(J, X, i, hT, w);
              } else {
                const hd = toL(st, hs, wpt(O, O.J.head.c)); armTo(J, X, 0, [hd[0] - 2, hd[1] + 2], w); armTo(J, X, 1, [hd[0] - 1, hd[1] - 1], w);
              }
              return X;
            }
          }
        }
        if (A._db45) { // dragged back along the floor: both arms reach past the head, clawing in turn
          const R = A._db45.find((r) => t >= r.t0 && t < r.t1 + 0.2);
          if (R) {
            const w = smE((t - R.t0) / 0.3) * (1 - smE((t - R.t1) / 0.2)), ax = [J.head.c[0] - J.hip[0], J.head.c[1] - J.hip[1]], L = Math.hypot(ax[0], ax[1]) || 1, d = [ax[0] / L, ax[1] / L], n = [-d[1], d[0]];
            const k = Math.sin((t - R.t0) * 7), X = copyJ(J);
            armTo(J, X, 0, [J.head.c[0] + d[0] * (12 + 3 * k) + n[0] * 2.5, J.head.c[1] + d[1] * (12 + 3 * k) + n[1] * 2.5], w);
            armTo(J, X, 1, [J.head.c[0] + d[0] * (12 - 3 * k) - n[0] * 2.5, J.head.c[1] + d[1] * (12 - 3 * k) - n[1] * 2.5], w);
            return X;
          }
        }
      } catch (e) { /* keep the frame */ }
      return J;
    });

    // ================================================================ objects: the oil's gleam on the forehead, the puff where a bite tears free
    const PA = (g, a) => el("path", Object.assign({ "stroke-linecap": "round", "stroke-linejoin": "round" }, a || {}), g);
    OBJ.__an45 = {
      make: (g) => ({ G: g, glow: PA(g, { fill: "#fff2c2", stroke: "none" }), x: PA(g, { fill: "none", stroke: "#fffbe8" }) }),
      draw(E, o, t) {
        const R = o._R, B = R.B, ts = R.t0 + R.dur * 0.62, a = t - ts, on = a >= 0 && a < 3.2 && B.J && B.cur && B.hsNow && !B.cur.hidden;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const c = B.cur, hs = B.hsNow, J = B.J, hc = [c.x + (c.face || 1) * J.head.c[0] * hs, c.y + J.head.c[1] * hs], r = 3.2 * hs, op = clamp(a / 0.3, 0, 1) * (1 - smE((a - 1.2) / 2));
        E.glow.setAttribute("d", `M${fE(hc[0] - r)},${fE(hc[1] - r * 0.3)} a${fE(r)},${fE(r * 0.55)} 0 1,0 ${fE(2 * r)},0 a${fE(r)},${fE(r * 0.55)} 0 1,0 ${fE(-2 * r)},0 Z`);
        E.glow.setAttribute("opacity", fE(0.55 * op));
        const k = 1.6 * hs; E.x.setAttribute("d", `M${PE([hc[0], hc[1] - 1.6 * k])} L${PE([hc[0], hc[1] + 0.6 * k])} M${PE([hc[0] - 0.9 * k, hc[1] - 0.6 * k])} L${PE([hc[0] + 0.9 * k, hc[1] - 0.6 * k])}`);
        E.x.setAttribute("stroke-width", fE(Math.max(0.6, 0.35 * hs))); E.x.setAttribute("opacity", fE(0.9 * op));
        o._z = c.y + 1;
      },
    };
    OBJ.__bt45 = {
      make: (g) => ({ G: g, p: [0, 1, 2, 3].map(() => PA(g, { fill: "#d9d2c3", stroke: "#8a8478" })) }),
      draw(E, o, t) {
        const R = o._R, a = t - R.t1, B = R.B, on = R.torn && a >= 0 && a < 0.6 && B.J && B.cur && B.hsNow;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const c = B.cur, hs = B.hsNow, p = ptOf(B.J, R.at, R.arm), P0 = [c.x + (c.face || 1) * p[0] * hs, c.y + p[1] * hs], u = a / 0.6;
        E.p.forEach((e, i) => { const an = (i * 97 + 20) * D2R, rr = (2 + 7 * u) * hs * 0.5, cx = P0[0] + Math.cos(an) * rr, cy = P0[1] + Math.sin(an) * rr * 0.7, r = (1.4 + 2.4 * u) * hs * 0.5; e.setAttribute("d", `M${fE(cx - r)},${fE(cy)} a${fE(r)},${fE(r)} 0 1,0 ${fE(2 * r)},0 a${fE(r)},${fE(r)} 0 1,0 ${fE(-2 * r)},0 Z`); e.setAttribute("stroke-width", fE(Math.max(0.4, 0.25 * hs))); e.setAttribute("opacity", fE(0.85 * (1 - u))); });
        o._z = c.y + 1;
      },
    };
    function postRite(S) {
      for (const A of S.list || []) {
        for (const R of A._an45 || []) if (R.mode === "oil") { const o = { type: "__an45", _stage: S }; hidE(o, "_R", R); const g = el("g", {}, S.back); S.objs.push({ o, g, E: OBJ.__an45.make(g, o), sortable: true }); }
        for (const R of A._bt45 || []) if (R.torn) { const o = { type: "__bt45", _stage: S }; hidE(o, "_R", R); const g = el("g", {}, S.back); S.objs.push({ o, g, E: OBJ.__bt45.make(g, o), sortable: true }); }
      }
    }
    for (const k of ["__an45", "__bt45"]) { const v = OBJ[k]; delete OBJ[k]; Object.defineProperty(OBJ, k, { value: v, enumerable: false, configurable: true, writable: true }); } // internal: not plannable types
    HOOKS.onMount("e045a_rite", { pre: (S) => { try { preRite(S); } catch (e) { /* keep safe */ } }, post: (S) => { try { postRite(S); } catch (e) { /* keep safe */ } } });
    // foley (H2Stage.E045A.events, the export in 99zu_e045a_9events.js)
    const E45 = (window.H2Stage.__E45A = window.H2Stage.__E45A || { fns: [] });
    E45.fns.push((S) => {
      const out = [];
      for (const A of S.list || []) {
        for (const R of A._an45 || []) if (R.mode === "oil") out.push({ T: R.t0 + 0.35, g: "rs-cuff-click", vol: 0.25, why: "oil stock opened", x: A.cur ? A.cur.x : null });
        for (const R of A._bt45 || []) { out.push({ T: R.t0 + 0.1, g: "e45-bite", vol: 0.7, why: "bite latch", x: A.cur ? A.cur.x : null }); if (R.torn) out.push({ T: R.t1, g: "e45-bite", vol: 0.6, why: "torn free", x: A.cur ? A.cur.x : null }); }
      }
      return out;
    });
  }
