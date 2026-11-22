  // ---- motion 32 (2026-11-22): the FIRE EXTINGUISHER KIT, stage side (rig side: src/rig/95_motion_32_extinguisher.js; guide:
  // pipeline/h2/guide/extinguisher.md). Gate: cast motion ≥ 32 or the shot's `stage.motion: 32` (S.m32, decided in mountShot).
  //  1. EXT32.norm(stage) — runs in mountShot on the shot's own copy, before anything is built. For an actor while it holds a
  //     fire_extinguisher (its `prop`, or a step's `prop`): the prop gets `grip: "auto"` (the rig decides carry / spray / ram from the
  //     pose; `hang` / `hand: 0` dropped — the handle is in hand 1), and the plan's old shorthand becomes the real handling:
  //       pose point (with an ext_blast following it) → ext_spray · pull → ext_pin · carry_front → ext_guard ·
  //       a wind-up held as a pose (swing_wind, bar_*_wind) → the ext wind-up of the same kind ·
  //       a strike written with a bar / bat / club blow → the ext blow of the same KIND (thrust → ext_ram, down → ext_smash,
  //       side / back → ext_hook, up → ext_upper, a low blow → ext_ram_low, a floor blow → ext_drop), its wind-up with it.
  //     A prop that already has a `grip`, kicks, shoves and `pose: "auto"` (the matrix family `ext`) are left as written.
  //  2. ext_blast — leaves from the NOZZLE in the free hand (rig g.__nz) and, without `to`, goes where the nozzle points (2.4 figure
  //     heights); `target: "<actor key>"` aims at that actor's head; `empty: t` = the bottle runs dry (three weak spurts, then nothing);
  //     `kind: "co2"` = a whiter, smaller cloud. `nozzle: false` = the old hand origin. Below motion 32 nothing changes.
  const EXT32S = (() => {
    const isExt = (p) => !!p && (p === "fire_extinguisher" || p.type === "fire_extinguisher");
    const fix = (p, keepHand) => {
      if (p === "fire_extinguisher") return { type: p, grip: "auto" };
      if (!p || p.type !== "fire_extinguisher" || p.grip) return p;
      const q = { ...p, grip: "auto" }; delete q.hang; if (q.hand === 0 && !keepHand) delete q.hand;
      return q;
    };
    const WIND = { swing_wind: "ext_hook_wind", bar_swing_wind: "ext_hook_wind", bar_chop_wind: "ext_overhead", bar_backhand_wind: "ext_hook_wind", bar_jab_wind: "ext_ram_wind", bar_low_wind: "ext_ram_wind", bar_ground_wind: "ext_lift" };
    const CLUBBY = /^(swing_|bar_)/;
    function mapStrike(K) {
      const M = H.MATRIX, X = H.EXT32; if (!M || !X || !K || typeof K.pose !== "string" || K.pose === "auto" || /^ext_/.test(K.pose)) return;
      const base = K.pose.split("~")[0], fam = M.FAMILY_OF[base];
      if (!(fam === "bar" || fam === "bat" || CLUBBY.test(base))) return;
      let kind = /ground|floor/.test(base) ? "floor" : M.blowKind(base);
      if (kind !== "floor" && /_low$|^bar_low/.test(base)) kind = "low";
      const [p, w] = X.BY_KIND[kind] || X.BY_KIND.thrust;
      K._ext32 = K.pose; K.pose = p; if (K.wind) K.wind = w; K.tool = X.LEN;
      if (K.smear && typeof K.smear === "object" && K.smear.tip != null) K.smear = { ...K.smear, tip: X.LEN };
    }
    // motion 36 (owner 2026-11-22): an ext pose on other legs — `{ legs: "kneel", arms: "ext_spray" }` / `{ base: "ext_guard", legs: … }` —
    // becomes ONE registered pose "<ext pose>~on_<legs>": those legs, the ext pose's arms with every IK hand target moved by how far the
    // shoulder dropped (the hands came down with the body; before, they stayed at standing height), and its `cqb` (club / nozzle in hand) and
    // `reachTip` kept (the mixer dropped them: the nozzle fell out of the hand on one knee).
    function comp36(extP, legs) {
      const nm = `${extP}~on_${legs}`;
      if (!POSE[nm] && POSE[extP] && POSE[legs]) POSE[nm] = () => {
        const E = POSE[extP](), L = POSE[legs](), out = { ...E, legs: L.legs, bob: L.bob || 0 };
        if (L.ht != null) out.ht = L.ht;
        const dS = (() => { const a = joints({ ...E, arms: [{ a: 8, e: 8 }, { a: -6, e: 10 }] }).sh, b = joints({ ...out, arms: [{ a: 8, e: 8 }, { a: -6, e: 10 }] }).sh; return [b[0] - a[0], b[1] - a[1]]; })();
        out.arms = (E.arms || []).map((r) => (r && Array.isArray(r.ik) ? { ...r, ik: [r.ik[0] + dS[0], r.ik[1] + dS[1]] } : r));
        return out;
      };
      return POSE[nm] ? nm : extP;
    }
    function norm(st, m36) {
      const blastBy = new Set((st.objects || []).filter((o) => o && o.type === "ext_blast" && o.follow).map((o) => o.follow));
      for (const A of st.actors || []) {
        if (!A) continue;
        if (m36) { // motion 36: the bottle held in the OTHER hand (prop2) — the handle goes to hand 1 (the striking hand of every ext pose),
          // whatever hand 1 held goes to hand 0, for the whole shot (strike / smear hands follow)
          const in0 = isExt(A.prop2) || (A.do || []).some((q) => q && isExt(q.prop2)), in1 = isExt(A.prop) || (A.do || []).some((q) => q && isExt(q.prop));
          if (in0 && !in1) {
            const p1 = A.prop; A.prop = A.prop2; if (p1 === undefined) delete A.prop2; else A.prop2 = p1;
            for (const q of A.do || []) {
              if (!q || typeof q !== "object") continue;
              const h1 = "prop" in q, h2 = "prop2" in q, v1 = q.prop, v2 = q.prop2;
              delete q.prop; delete q.prop2; if (h2) q.prop = v2; if (h1) q.prop2 = v1;
              if (q.strike && typeof q.strike === "object") { const K = { ...q.strike }; if (K.hand != null) K.hand = 1 - K.hand; if (K.smear && typeof K.smear === "object" && K.smear.hand != null) K.smear = { ...K.smear, hand: 1 - K.smear.hand }; q.strike = K; }
            }
            A._x36swap = true;
          }
        }
        const keepHand = !!(A.prop2 || (A.do || []).some((q) => q && q.prop2));
        const key = A.key || A.who;
        A.prop = fix(A.prop, keepHand);
        let held = A.prop;
        const poseMap = (p) => {
          if (m36 && p && typeof p === "object" && typeof p.legs === "string") { // motion 36: an ext pose on kneeling (any) legs
            const ap = typeof p.arms === "string" ? p.arms : typeof p.base === "string" ? p.base : null, ext = ap ? (ap === "point" ? (blastBy.has(key) ? "ext_spray" : null) : ap === "carry_front" ? "ext_guard" : /^ext_/.test(ap) ? ap : null) : null;
            if (ext) return comp36(ext, p.legs);
          }
          if (typeof p !== "string") return p;
          if (p === "point") return blastBy.has(key) ? "ext_spray" : p;
          if (p === "pull") return "ext_pin";
          if (p === "carry_front") return "ext_guard";
          if (WIND[p]) return WIND[p];
          return p;
        };
        if (isExt(held) && A.pose) A.pose = poseMap(A.pose);
        const steps = (A.do || []).filter((q) => q && typeof q === "object").map((q, i) => ({ q, i })).sort((a, b) => (+a.q.t || 0) - (+b.q.t || 0) || a.i - b.i);
        if (isExt(held)) A._m32 = true;
        if (m36) A._m36 = true; // motion 36: the spray-move hook reads the starting pose / kneeling composites
        for (const { q } of steps) {
          if ("prop" in q) { q.prop = fix(q.prop, keepHand); held = q.prop; }
          if (!isExt(held)) continue;
          A._m32 = true;
          if (q.pose) q.pose = poseMap(q.pose);
          if (q.strike) mapStrike(q.strike);
        }
      }
    }
    // ---- ext_blast from the nozzle
    const d0 = OBJ.ext_blast.draw;
    OBJ.ext_blast.draw = (E, o, t, on, S) => {
      if (!(S && S.m32) || o.nozzle === false) return d0(E, o, t, on, S);
      let o2 = o;
      if (o.empty != null) { // the bottle runs dry: every burst stops at `empty`, then three weak spurts
        const e = +o.empty, sp = (o.spray || [[o.at ?? 0, (o.at ?? 0) + 1.2]]).filter(([a]) => a < e).map(([a, b]) => [a, Math.min(b, e)]);
        o2 = { ...o2, spray: sp.concat([[e + 0.12, e + 0.2], [e + 0.34, e + 0.39], [e + 0.6, e + 0.63]]), size: (o.size || 1) };
      }
      if (o.kind === "co2") o2 = { ...o2, color: o.color || "#ffffff", size: (o2.size || 1) * 0.85 };
      const A = o.follow && S.actors[o.follow], nz = A && A.F && A.F.prop && A.F.prop.g && A.F.prop.g.__nz;
      if (!A || !A.cur || !nz) return d0(E, o2, t, on, S);
      if (nz.w < 0.3) { // the nozzle is not in his hand (a wind-up, a regrip): the burst stops here, its cloud lingers where it was aimed
        const sp = o2.spray || [[o.at ?? 0, (o.at ?? 0) + 1.2]];
        o2 = { ...o2, spray: sp.map(([a, b]) => (t >= a && t < b ? [a, Math.max(a + 0.01, t)] : [a, b])) };
      }
      const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), f = A.cur.face || 1;
      const p = [A.cur.x + f * nz.p[0] * hs, A.cur.y + nz.p[1] * hs], d = [f * nz.d[0], nz.d[1]];
      let q = o.to;
      const T = o.target && S.actors[o.target];
      if (T && T.headPx) q = T.headPx;
      if (q && S.m36) { // motion 36: whoever stands in the jet between the nozzle and the aim point takes the burst (a target or a fixed point)
        const L0 = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / L0, (q[1] - p[1]) / L0];
        let best = L0;
        if (Math.abs(u[0]) >= 0.15) for (const B of S.list) {
          if (B === A || B === T || !B.cur || B.cur.hidden || !B.headPx) continue;
          const k = (B.cur.x - p[0]) / u[0]; if (!(k > 0 && k < best - 8)) continue;
          const yy = p[1] + u[1] * k, hB = Math.max(1, B.cur.y - B.headPx[1]);
          if (yy >= B.headPx[1] - 0.16 * hB && yy <= B.cur.y) best = k;
        }
        if (best < L0) q = [p[0] + u[0] * best, p[1] + u[1] * best];
      }
      if (!q) { // where the nozzle points, 2.4 figure heights — or the first body standing in the jet (it bursts on him)
        let best = 240 * hs;
        for (const B of S.list) {
          if (B === A || !B.cur || B.cur.hidden || !B.headPx || Math.abs(d[0]) < 0.15) continue;
          const k = (B.cur.x - p[0]) / d[0]; if (!(k > 0 && k < best)) continue;
          const yy = p[1] + d[1] * k, hB = Math.max(1, B.cur.y - B.headPx[1]);
          if (yy >= B.headPx[1] - 0.16 * hB && yy <= B.cur.y) best = k;
        }
        q = [p[0] + d[0] * best, p[1] + d[1] * best];
      }
      // a burst on a body close by is a smaller cloud (it used to be sized for a jet into open air), and every cloud is thinner — the
      // dead one inside stays visible, reeling (`cloud`: its opacity factor, 0.6)
      const sc = o.s || (S.plate ? scaleAt(S.plate, A.cur.y) : 1), L = Math.hypot(q[0] - p[0], q[1] - p[1]), kL = clamp(L / (170 * hs), 0.5, 1);
      d0(E, { ...o2, follow: undefined, x: p[0], y: p[1], to: q, face: f, s: sc, size: (o2.size || 1) * kL }, t, on, S);
      const kc = o.cloud ?? 0.6;
      if (on && kc !== 1) for (const c of E.c || []) { const v = +c.getAttribute("opacity"); if (v > 0) c.setAttribute("opacity", (v * kc).toFixed(3)); }
      return;
    };
    // ---- spraying on the move: once a spray pose (cqb.nz) has blended in, the arms keep it — measured from the shoulder — while the
    // legs walk / back away (the walk cycle would swing the nozzle arm and let go of the nozzle). Actors marked by norm() only.
    const SPRAY = new Set(["ext_spray", "ext_spray_high", "ext_spray_low"]);
    HOOKS.onJoints("m32_sprayMove", (A, st, t, depth, J) => {
      if (!A || !A._m32 || !st || !J || !J.sh || !J.hand || (J.cqb && J.cqb.nz >= 0.99)) return J;
      const L = (A._m32p ||= (A.do || []).filter((q) => q && typeof q.pose === "string" && typeof q.t === "number").sort((a, b) => a.t - b.t));
      let s = null; for (const q of L) { if (q.t <= t) s = q; else break; }
      if (!s && A._m36 && typeof A.pose === "string") s = { t: -9, pose: A.pose, blend: 0 }; // motion 36: the spray pose it starts the shot in
      if (!s || !SPRAY.has(A._m36 ? s.pose.split("~")[0] : s.pose) || t < s.t + (s.blend ?? 0.2)) return J;
      const Jp = H.joints(H.POSE[s.pose]()), d = [J.sh[0] - Jp.sh[0], J.sh[1] - Jp.sh[1]], M = (p) => [p[0] + d[0], p[1] + d[1]];
      return { ...J, elbow: Jp.elbow.map(M), hand: Jp.hand.map(M), cqb: { ...(J.cqb || {}), nz: 1 } };
    });
    return { norm, mapStrike };
  })();
  // ---- motion 32 END (stage)
