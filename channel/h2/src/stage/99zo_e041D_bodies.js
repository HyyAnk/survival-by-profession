  // ================================================================ BODIES ON THE FLOOR (H2-E041 engine pass, group D, motion 54, 2026-12-02)
  // Review gaps of H2-E041 (h2/review_notes.md + fights/F13.handoff.md "Engine notes"): a supported actor that goes down, a person
  // hauled by the collar on its feet, a body that sits up / gets up where it lies and into the pose asked, poses while on the floor,
  // custom pose objects. Gate S.m54 (cast.json `motion` ≥ 54 or the shot's `stage.motion`); below it nothing here runs. (The one
  // ungated piece — the support let-go recursion, "Maximum call stack size exceeded" — is a crash fix inside 92_motion_19_23.js
  // `riderState` / `once20`.) Guide: pipeline/h2/guide/injuries.md "Bodies on the floor (motion 54)".
  //  1. pose objects with RAW legs / arms ({ legs: [{ ik … }], arms: "point" }, { base: "sit_floor", arms: [{ a, e }] }): the mixer kept only
  //     the string parts and stood the figure on the stand legs — now the raw arrays are used (actor `pose`, step `pose`, `go.pose`).
  //  2. `down` on an actor under `support` (or on its helper): the support lets go at that moment (an automatic `support: null` on the
  //     helper) and the fall starts from the leaning pose where she hung on his arm — before, the down waited for the let-go.
  //  3. `drag { target, alive: true, to }` on a STANDING target: hauled backward on its feet by the collar — the dragger steps behind it
  //     (on the `to` side), grips the shoulders, walks backward (cycle cqb_drag) and the target stumbles backward with him (attached,
  //     reversed walk cycle, leaning back), then stands in its pose; `lie: true` keeps the old floor drag. Lying / seated / kneeling
  //     targets: the CQB floor drag as before (60a).
  //  4. a `down` that takes a lying body (an alive `down` lying flat, or the end of a floor `drag`) into a non-lying style (`sit`,
  //     `blast_kneel` …) keeps the HIP where it lay: the root slides by the lying hip (step `slide`, dur 0.001) and the joints hook pins
  //     the hip through the transition — before, it sat up at its feet end (≈ 46 units off, "sits up far right of where the drag left
  //     his head", E041 sh_s5_047).
  //  5. `rise: "<pose>"` | `rise: { to: "<pose>", dur? }`: gets up INTO that pose (sit_floor, kneel, crouch, stand …): from the body as it
  //     lies (not a stock lying key), through the stock rise keys that are lower than the pose, keeping the hip, then the pose holds.
  //  6. a `pose` step while the actor is down (alive): a LOW pose (sitting, kneeling, crouching, lying — head under ≈ 72 % of the
  //     standing height) moves the body into it from where it lies (= a short rise into that pose, dur ≈ 2 × blend, 0.4–1.1 s); a
  //     standing pose lends only its ARMS to the body on the floor (point / hands_up / push from the floor), blended over `blend`, until
  //     the next down / rise / `down: null`. Before, every pose step was ignored while down. Dead bodies (`down` not alive): unchanged.
  {
    const hidD = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const hs54 = (S, A, x, y) => (A.s || scaleAt(S.plate, y, x) * (A.scale || 1)) * ((A.spec && A.spec.height) || 1);
    const pj54 = (p) => { try { return joints(poseOf(p)); } catch (e) { return null; } };
    const LOW54 = -72; // head y (rig units, feet = 0, standing ≈ −86) below which a pose is "low"
    const isLow54 = (J) => !!J && J.head.c[1] > LOW54;
    const alive54 = (v) => !!(v && typeof v === "object" && v.alive);
    const styleOf54 = (v) => (typeof v === "string" ? v : (v && v.style) || "fold");
    const endJ54 = (style) => { try { const K = DOWN[style] || DOWN.fold; if (!K || !K.length) return null; const p = K[K.length - 1][0]; return joints(typeof p === "string" ? POSE[p]() : p); } catch (e) { return null; } };
    const flat54 = (J) => !!J && Math.abs(J.sh[1] - J.hip[1]) < 0.45 * Math.abs(J.sh[0] - J.hip[0]) + 2;
    const rk54 = (t) => (+t).toFixed(4);
    const byT = (a, b) => (a.t ?? 0) - (b.t ?? 0);
    const sortDo = (A) => { A.do = (A.do || []).slice().sort(byT); };
    // translate every joint point by dx (rig units, the figure's own frame)
    const PTS = ["hip", "neck", "sh"], ARR = ["knee", "foot", "toe", "elbow", "hand"];
    const shiftJ54 = (J, dx) => {
      if (!J || !dx) return J;
      const o = { ...J }, f = (p) => (Array.isArray(p) && p.length >= 2 ? [p[0] + dx, p[1], ...p.slice(2)] : p);
      for (const k of PTS) if (J[k]) o[k] = f(J[k]);
      for (const k of ARR) if (Array.isArray(J[k])) o[k] = J[k].map(f);
      if (J.head) o.head = { ...J.head, c: f(J.head.c) };
      return o;
    };
    const lerpP = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    // the arms of a standing pose grafted onto the body as it is (shoulder-relative, no turn: a point stays a point at the target)
    const graft54 = (J, Jp) => {
      if (!J || !Jp || !J.elbow || !J.hand || !Jp.elbow || !Jp.hand) return J;
      const o = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
      for (const i of [0, 1]) { if (!Jp.elbow[i] || !Jp.hand[i] || !J.elbow[i]) continue; o.elbow[i] = [J.sh[0] + Jp.elbow[i][0] - Jp.sh[0], J.sh[1] + Jp.elbow[i][1] - Jp.sh[1]]; o.hand[i] = [J.sh[0] + Jp.hand[i][0] - Jp.sh[0], J.sh[1] + Jp.hand[i][1] - Jp.sh[1]]; }
      return o;
    };
    const armsMix54 = (Ja, Jb, u) => { if (u >= 1) return Jb; if (u <= 0) return Ja; const o = { ...Jb, elbow: Jb.elbow.slice(), hand: Jb.hand.slice() }; for (const i of [0, 1]) { if (Ja.elbow[i] && Jb.elbow[i]) o.elbow[i] = lerpP(Ja.elbow[i], Jb.elbow[i], u); if (Ja.hand[i] && Jb.hand[i]) o.hand[i] = lerpP(Ja.hand[i], Jb.hand[i], u); } return o; };
    // 1. raw legs / arms inside a mix pose object
    const RAW54 = (p) => !!p && typeof p === "object" && !Array.isArray(p) && (Array.isArray(p.legs) || Array.isArray(p.arms)) && (typeof p.base === "string" || typeof p.legs === "string" || typeof p.arms === "string");
    const norm54 = (p) => {
      if (!RAW54(p)) return p;
      const { legs, arms, ...r } = p, m = { ...r };
      if (typeof legs === "string") m.legs = legs;
      if (typeof arms === "string") m.arms = arms;
      let out; try { out = { ...mixPose(m) }; } catch (e) { return p; }
      if (Array.isArray(legs)) out.legs = legs.map((x) => (x && typeof x === "object" ? { ...x } : x));
      if (Array.isArray(arms)) out.arms = arms.map((x) => (x && typeof x === "object" ? { ...x } : x));
      return out;
    };
    // the last alive / dead down written on B at t (a rise / down null clears it)
    const downAt54 = (B, t) => { let D = null; for (const s of (B.do || []).slice().sort(byT)) { if (s.t > t) break; if (s.down !== undefined) D = s.down ? { v: s.down, t: s.t } : null; if (s.rise) D = null; } return D; };

    function pre54(S) {
      if (!S.m54) return;
      const P54 = (A) => A._d54 || hidD(A, "_d54", { rises: new Map(), arms: [], j0: new Map() });
      // 1. pose objects
      for (const A of S.list) {
        if (!A || !A.spec) continue;
        if (RAW54(A.pose)) A.pose = norm54(A.pose);
        if (Array.isArray(A.do) && A.do.some((s) => RAW54(s.pose) || (s.go && RAW54(s.go.pose)))) A.do = A.do.map((s) => (RAW54(s.pose) || (s.go && RAW54(s.go.pose)) ? { ...s, ...(RAW54(s.pose) ? { pose: norm54(s.pose) } : {}), ...(s.go && RAW54(s.go.pose) ? { go: { ...s.go, pose: norm54(s.go.pose) } } : {}) } : s));
      }
      // 2. a down under support: the helper lets go at that moment
      const hand54 = [];
      for (const A of S.list) {
        if (!Array.isArray(A.do) || !A.do.some((s) => s.support !== undefined)) continue;
        const L = A.do.slice().sort(byT), spans = []; let open = null;
        for (const s of L) if (s.support !== undefined) { if (s.support && S.actors[s.support.target] && S.actors[s.support.target] !== A) { if (open) open.t1 = s.t; open = { B: S.actors[s.support.target], t0: s.t, t1: Infinity }; spans.push(open); } else if (!s.support && open) { open.t1 = s.t; open = null; } }
        const cuts = [];
        for (const U of spans) {
          const dn = (X) => { const q = (X.do || []).filter((s) => s.down && s.t > U.t0 + 1e-6 && s.t < U.t1 - 1e-6).sort(byT)[0]; return q ? q.t : Infinity; };
          const tb = dn(U.B), ta = dn(A), tc = Math.min(tb, ta);
          if (!Number.isFinite(tc)) continue;
          cuts.push({ t: tc, support: null, _sp54: 1 });
          if (tb <= ta) hand54.push({ by: A.key, tgt: U.B.key, t: tc });
        }
        if (cuts.length) A.do = [...A.do, ...cuts].sort(byT);
      }
      hidD(S, "_hand54", hand54);
      // 3. drag { alive } on a standing target: hauled backward on its feet
      const floorDrags = []; // [{ B, t }] floor drags the CQB kit will expand (the body lies from t + 0.3)
      for (const A of S.list) {
        if (!Array.isArray(A.do) || !A.do.some((s) => s.drag)) continue;
        let changed = false; const dragAdd = [];
        const out = A.do.map((s) => {
          const D = s.drag; if (!D || !D.target || !Array.isArray(D.to)) return s;
          const B = S.actors[D.target]; if (!B || B === A) return s;
          const t = s.t, pb = poseBefore(B, t), Jb = pj54(pb);
          if (!D.alive || D.lie || downAt54(B, t) || !Jb || isLow54(Jb)) { floorDrags.push({ B, t, alive: !!D.alive }); return s; }
          const [ax0, ay0] = posBefore(A, t), [bx, by] = posBefore(B, t), hs = hs54(S, A, ax0, ay0), hb = hs54(S, B, bx, by);
          const dir = Math.sign(D.to[0] - bx) || -faceBefore(B, t) || 1, fA = -dir;
          const ax = Math.round(bx + dir * 20 * hb), ay = by, d0 = Math.hypot(ax - ax0, ay - ay0);
          const ta = d0 > 3 ? clamp(d0 / (140 * hs), 0.25, 1.2) : 0, tg = t + ta, t1 = tg + 0.3;
          const dist = Math.hypot(D.to[0] - ax, D.to[1] - ay), dur = D.dur ?? Math.max(0.6, dist / (60 * hs));
          const add = [];
          if (ta) add.push({ t, go: { to: [ax, ay], dur: +ta.toFixed(3) } });
          add.push({ t: tg, face: fA, grip: { actor: B.key, at: "shoulders", hand: D.hand ?? "both" }, pose: "drag_back", blend: 0.2 }, { t: t1, go: { to: D.to, dur: +dur.toFixed(3), gait: "walk", cycle: "cqb_drag", face: fA, ease: "inOut" } }, { t: t1 + dur, grip: null }, { t: t1 + dur + 0.05, pose: D.end || "stand", blend: 0.35 });
          let rate = 1; try { rate = (dist / dur) / strideAt("walk", hb / ((B.spec && B.spec.height) || 1)); } catch (e) { rate = 1; }
          const bAdd = [{ t: tg, face: fA, jolt: { lean: -6, ht: -2, dur: 0.25 } }, { t: t1, attach: { to: A.key, dx: Math.round(bx - ax), dy: Math.round(by - ay), blend: 0.05 }, cycle: { name: "walk", rate: -clamp(rate, 0.5, 1.6), lean: -10, swing: 14, knee: 20 } }, { t: t1 + dur, attach: null }, { t: t1 + dur + 0.02, pose: poseBefore(B, t1 + dur + 0.02), blend: 0.3 }];
          B.do = [...(B.do || []), ...bAdd].sort(byT);
          dragAdd.push(...add);
          changed = true;
          const { drag, ...rest } = s;
          return Object.keys(rest).length > 1 ? rest : null;
        }).filter(Boolean);
        if (changed) A.do = [...out, ...dragAdd].sort(byT);
      }
      // 4–6. sit-ups keep the hip, rises into a pose, poses while down
      for (const A of S.list) {
        if (!Array.isArray(A.do) || !A.spec || A.spec.kind === "animal" || A.turned || A.do.some((s) => s.turn || s.fall)) continue;
        const virt = floorDrags.filter((d) => d.B === A).map((d) => ({ t: d.t + 0.3, virt: { style: "back", alive: d.alive } }));
        if (!A.do.some((s) => s.down || s.rise) && !virt.length) continue;
        const L = [...A.do.slice().sort(byT), ...virt].sort(byT), P = P54(A), add = [], repl = new Map();
        let dn = null, armsOpen = [];
        const closeArms = (t) => { for (const e of armsOpen) e.te = t; armsOpen = []; };
        const riseInfo = (t, to, styleFrom, fromJ) => {
          const Jt = pj54(to); if (!Jt) return null;
          const fromEnd = styleFrom ? endJ54(styleFrom) : fromJ || null, shiftU = fromEnd ? fromEnd.hip[0] - Jt.hip[0] : 0;
          const K = (styleFrom && (RISE[styleFrom] || (flat54(fromEnd) ? RISE.back : RISE.fold))) || [];
          const mids = K.slice(1).filter((n) => { const Jm = pj54(n); return Jm && Jm.head.c[1] > Jt.head.c[1] + 3; });
          const R = { to, mids, shiftU: Math.abs(shiftU) > 4 ? shiftU : 0 };
          P.rises.set(rk54(t), R);
          if (R.shiftU) add.push({ t, slide: { d: +R.shiftU.toFixed(2), dir: faceBefore(A, t) || 1, dur: 0.001 }, _d54: 1 });
          return R;
        };
        for (const s of L) {
          if (s.virt) { closeArms(s.t); dn = { v: s.virt, t: s.t }; continue; }
          if (s.down !== undefined) {
            closeArms(s.t);
            if (s.down && dn && alive54(dn.v)) { // from lying (alive) into a style that does not lie flat: keep the hip
              const J0 = endJ54(styleOf54(dn.v)), J1 = endJ54(styleOf54(s.down));
              if (flat54(J0) && J1 && !flat54(J1) && Math.abs(J0.hip[0] - J1.hip[0]) > 4) {
                const sh = +(J0.hip[0] - J1.hip[0]).toFixed(2), D = typeof s.down === "string" ? { style: s.down } : { ...s.down };
                repl.set(s, { ...s, down: { ...D, _pin54: sh } });
                add.push({ t: s.t, slide: { d: sh, dir: faceBefore(A, s.t) || 1, dur: 0.001 }, _d54: 1 });
              }
            }
            dn = s.down ? { v: s.down, t: s.t } : null;
            continue;
          }
          if (s.rise) {
            closeArms(s.t);
            const to = typeof s.rise === "string" ? s.rise : s.rise && typeof s.rise === "object" ? s.rise.to : null;
            const Jfrom = !dn && to ? pj54(poseBefore(A, s.t)) : null; // not down: from a floor pose (sit_floor → kneel …)
            if (to && (dn || isLow54(Jfrom)) && pj54(to)) {
              const R = riseInfo(s.t, to, dn ? styleOf54(dn.v) : null, Jfrom);
              if (R && s.pose === undefined) add.push({ t: s.t, pose: to, blend: 0.001, _d54: 1 });
              if (R && typeof s.rise === "string") repl.set(s, { ...s, rise: { dur: 1.1 } });
            }
            dn = null;
            continue;
          }
          if (s.pose !== undefined && s.pose !== null && !s.go && dn && alive54(dn.v) && s.t > dn.t + 1e-6) {
            const Jt = pj54(s.pose); if (!Jt) continue;
            if (isLow54(Jt)) { // into a floor pose from where it lies
              closeArms(s.t);
              const dur = clamp((s.blend ?? 0.25) * 2, 0.4, 1.1);
              riseInfo(s.t, s.pose, styleOf54(dn.v));
              add.push({ t: s.t, rise: { dur: +dur.toFixed(3) }, _d54: 1 });
              repl.set(s, { ...s, blend: 0.001 });
              dn = null;
            } else { // its arms only
              closeArms(s.t);
              const e = { t: s.t, te: Infinity, J: Jt, blend: s.blend ?? 0.25 };
              P.arms.push(e); armsOpen.push(e);
            }
          }
        }
        if (add.length || repl.size) A.do = [...A.do.map((s) => repl.get(s) || s), ...add].sort(byT);
      }
    }
    function post54(S) {
      if (!S.m54) return;
      for (const h of S._hand54 || []) { // the supported one's own down takes over at once (no let-go blend: it falls from her lean)
        const B = S.actors[h.tgt], P = B && B._m20, U = P && P.sups.find((u) => u.by === h.by && Math.abs(u.t1 - h.t) < 1e-6);
        if (U) U.tEnd = U.t1 + 1e-4;
      }
    }
    HOOKS.onMount("e041D_bodies", { pre: pre54, post: post54 });

    // the body as it lay just before a rise (cached per rise)
    const startJ54 = (A, P, t0, depth) => {
      const k = rk54(t0) + ":" + (depth ? 1 : 0);
      if (!P.j0.has(k)) { P.j0.set(k, null); const s0 = actorState(A, t0 - 0.001, CUR.plate, (depth || 0) + 1); P.j0.set(k, actorJoints(A, s0, t0 - 0.001, (depth || 0) + 1)); }
      return P.j0.get(k);
    };
    HOOKS.onJoints("e041D_bodies", (A, st, t, depth, J) => {
      if (!CUR || !CUR.m54 || !J || !st || !A) return J;
      const P = A._d54; if (!P) return J;
      if (st.rise && t >= st.rise.t0 && t < st.rise.t0 + st.rise.dur) { // 5 / 6: the rise into the pose asked
        const R = P.rises.get(rk54(st.rise.t0)); if (!R) return J;
        const J0 = startJ54(A, P, st.rise.t0, depth); if (!J0 || !J0.hip) return J;
        const J1 = actorJoints(A, { ...st, rise: null }, t, depth), keys = [shiftJ54(J0, -R.shiftU), ...(R.midJ || (R.midJ = R.mids.map((n) => pj54(n)).filter(Boolean))), J1];
        const at = keys.length === 4 ? [0, 0.38, 0.72, 1] : keys.map((_, i) => i / (keys.length - 1)), u = (t - st.rise.t0) / st.rise.dur;
        let i = 0; while (i < at.length - 2 && u > at[i + 1]) i++;
        return blendJ(keys[i], keys[i + 1], smooth(clamp((u - at[i]) / (at[i + 1] - at[i]), 0, 1)));
      }
      const D = st.down;
      if (!D || t < D.t0) return J;
      if (D._pin54 && J.hip) { // 4: the hip stays where it lay (the root slid by the lying hip at t0)
        const J0 = A._dj && A._dj.t0 === D.t0 && A._dj.J && A._dj.J.hip ? A._dj.J : null;
        const c = J0 ? J0.hip[0] - D._pin54 : 0;
        J = shiftJ54(J, c - J.hip[0]);
      }
      if (D.alive && P.arms.length) { // 6: a standing pose's arms on the body on the floor
        const e = P.arms.find((q) => q.t <= t && t < q.te);
        if (e) { // blended from the arms before it (the previous pose's, closed by this one, or the body's own)
          const prev = P.arms.find((q) => q !== e && Math.abs(q.te - e.t) < 1e-6), u = smooth(clamp((t - e.t) / Math.max(0.01, e.blend), 0, 1));
          J = armsMix54(prev ? graft54(J, prev.J) : J, graft54(J, e.J), u);
        }
      }
      return J;
    });
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.BODIES54 = { norm: norm54, info(S) { return (S && S.list || []).filter((A) => A._d54).map((A) => ({ key: A.key, rises: [...A._d54.rises.entries()].map(([t, R]) => ({ t: +t, to: R.to, mids: R.mids, shift: R.shiftU })), arms: A._d54.arms.map((e) => ({ t: e.t, te: e.te })) })); } };
  }
