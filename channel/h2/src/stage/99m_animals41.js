  // ================================================================ ANIMALS PACKAGES 2 + 3, 2026-11-23 — stage side (rig: 98b_animals41.js)
  // Guide: pipeline/h2/guide/animals-farm-site.md "Animals packages 2 + 3 (motion 41)". Gate S.m41 (cast.json → motion 41, or a shot's
  // stage.motion 41) for what changes shots already built: idle life (gaze / ears / tail), three-quarter views on a slanting walk, a view
  // step turning through the three-quarter, the gallop seen from behind / head-on (body roll, haunches). Opt-in at any level (new keys):
  //  - an animal's `life: true | false | { wag?, look?, alarm? }`, `view: "q_front" | "q_back"` (three-quarter toward / away from the camera)
  //  - a person's `lead: "<dog>" | { dog, len? (80 units ≈ 1.4 m), hand? (1), heel? (true: the dog walks at heel through the holder's walks),
  //    side? ("near" | "far"), color? }` (also as steps { t, lead } / { t, lead: null } = unclipped)
  //  - a person's `holding: "<animal>"` (+ `hold_how`) and steps `hold_animal: { target, how?: "arms" | "under_arm" | "up", dur? (0.8) }` /
  //    `put_animal: { to?: [x, y], dur? (0.7) }` — picked up from the ground (a crouch, both hands to it), carried, set down.
  {
    const isAnimal = (A) => !!(A && A.spec && A.spec.kind === "animal");
    const sOf = (S, A, y) => (A.s || scaleAt(S.plate, y)) * (A.spec.height || 1);
    const sp41 = (A) => (window.H2.SPECIES[A.spec.species] || window.H2.SPECIES.sheep);
    const CALM = new Set(["stand", "alert", "graze", "look_back", "sit"]);
    const STEP_LEAD = (q) => q.lead !== undefined;
    function leadOf(v, t0) { if (!v) return null; const K = typeof v === "string" ? { dog: v } : v; return K.dog ? { ...K, t0 } : null; }
    function pre(S) {
      for (const P of S.list) if (!isAnimal(P) && (P.lead || P.holding || (P.do || []).some((q) => q.lead !== undefined || q.hold_animal || q.put_animal))) Object.defineProperty(P, "_S41", { value: S, configurable: true, enumerable: false }); // its own shot for the joint pass (CUR is the last rendered one while mounting)
      // ---- leads: windows per holder; the dog walks at heel (its own goes win)
      S._ld41 = [];
      for (const P of S.list) {
        if (isAnimal(P)) continue;
        const wins = []; let cur = leadOf(P.lead, -1e9);
        for (const q of (P.do || []).filter((q) => typeof q.t === "number" && STEP_LEAD(q)).sort((a, b) => a.t - b.t)) { if (cur) wins.push({ ...cur, t1: q.t }); cur = leadOf(q.lead, q.t); }
        if (cur) wins.push({ ...cur, t1: 1e9 });
        for (const w of wins) {
          const D = S.actors[w.dog]; if (!isAnimal(D)) continue;
          const L = { P, D, ...w, hand: w.hand ?? 1, len: w.len ?? 80 }; S._ld41.push(L);
          Object.defineProperty(P, "_ld41", { value: [...(P._ld41 || []), L], configurable: true, enumerable: false });
          Object.defineProperty(D, "_dl41", { value: [...(D._dl41 || []), L], configurable: true, enumerable: false }); // the dog: held at the lead's end
          if (!D._mt39) Object.defineProperty(D, "_mt39", { value: { c41: true }, configurable: true, enumerable: false });
          if (w.heel === false || (D.do || []).some((q) => q.go && q.t >= w.t0 && q.t < w.t1)) continue;
          const add = [];
          for (const q of (P.do || []).filter((q) => q.go && typeof q.t === "number" && q.t >= w.t0 && q.t < w.t1)) {
            const st = actorState(P, q.t + 1e-4, S.plate), mv = st.moving; if (!mv) continue;
            const dx = mv.to[0] - mv.from[0], f = Math.sign(dx) || st.face || 1, hs = sOf(S, P, mv.to[1]), sd = w.side === "far" ? -1 : 1;
            const g = /run|sprint/.test(mv.gait || "") ? "run" : mv.gait === "jog" ? "trot" : "walk";
            add.push({ t: q.t + 0.12, go: { to: [mv.to[0] + f * 16 * hs, mv.to[1] + sd * 10 * hs], dur: Math.max(0.3, mv.dur), gait: g, face: f } });
          }
          if (add.length) D.do = [...(D.do || []), ...add].sort((a, b) => a.t - b.t);
        }
      }
      if (S._ld41.length) { const o = { type: "__lead41", z: -1e4 }, g = el("g", {}, null); S.objs.push({ o, g, E: { g, S }, sortable: true }); }
      // ---- carrying an animal: holder windows, the animal's ride hook, the holder's crouch to pick it up / set it down
      for (const P of S.list) {
        if (isAnimal(P)) continue;
        const ev = (P.do || []).filter((q) => typeof q.t === "number" && (q.hold_animal || q.put_animal)).sort((a, b) => a.t - b.t);
        if (!ev.length && !P.holding) continue;
        const wins = []; let w = P.holding && S.actors[P.holding] ? { a: P.holding, how: P.hold_how || "arms", t0: -1e9, dur: 0 } : null;
        const inj = [];
        for (const q of ev) {
          if (q.hold_animal) { const K = typeof q.hold_animal === "string" ? { target: q.hold_animal } : q.hold_animal; if (!S.actors[K.target]) continue; if (w) wins.push({ ...w, t1: q.t, pdur: 0 }); w = { a: K.target, how: K.how || "arms", t0: q.t, dur: K.dur ?? 0.8 }; inj.push([q.t, w.dur]); }
          if (q.put_animal && w) { const K = q.put_animal === true ? {} : q.put_animal; wins.push({ ...w, t1: q.t, pdur: K.dur ?? 0.7, to: K.to }); inj.push([q.t, K.dur ?? 0.7]); w = null; }
        }
        if (w) wins.push({ ...w, t1: 1e9, pdur: 0 });
        if (!wins.length) continue;
        for (const [T, d] of inj) { const back = poseBefore(P, T) || "stand"; P.do.push({ t: T, pose: "crouch", blend: d * 0.45, _a41: true }, { t: T + d * 0.55, pose: back === "crouch" ? "stand" : back, blend: d * 0.45, _a41: true }); }
        P.do = (P.do || []).sort((a, b) => a.t - b.t);
        Object.defineProperty(P, "_hd41", { value: wins, configurable: true, enumerable: false });
        for (const W of wins) {
          const A = S.actors[W.a]; if (!isAnimal(A)) continue;
          const C = A._c41 || { by: P.key, wins: [] }; C.wins.push(W);
          Object.defineProperty(A, "_c41", { value: C, configurable: true, enumerable: false });
          if (!A._mt39) Object.defineProperty(A, "_mt39", { value: { c41: true }, configurable: true, enumerable: false });
          if (W.t1 < 1e9) { // set down: where it lands, its later steps go on from there
            const [px, py] = posBefore(P, W.t1 + W.pdur), f = faceBefore(P, W.t1) || 1, hs = sOf(S, P, py);
            W.land = Array.isArray(W.to) ? W.to : [px + f * 24 * hs, py + 2];
            A.do = [...(A.do || []), { t: W.t1 + W.pdur - 0.002, go: { to: W.land, dur: 0.001 } }, { t: W.t1 + W.pdur - 0.001, pose: "stand", blend: 0.25, face: f }].sort((a, b) => a.t - b.t);
          }
        }
      }
    }
    function post(S) { // a holder is drawn before the animal it holds (the animal sits in this frame's hands)
      const held = S.list.filter((A) => A._c41 && S.actors[A._c41.by]); if (!held.length) return;
      const out = (S._haulOrder || S.list).filter((A) => !held.includes(A));
      for (const A of held) { const i = out.indexOf(S.actors[A._c41.by]); out.splice(i < 0 ? out.length : i + 1, 0, A); }
      S._haulOrder = out;
    }
    HOOKS.onMount("animals41", { pre, post });
    // ---- the holder's hands: to the animal (picking up), round it (carrying), out to the dog (a taut lead) — joint post-pass
    const W41 = (P, t) => { for (const W of P._hd41 || []) if (t >= W.t0 && t < W.t1 + W.pdur) return W; return null; };
    function holdK(W, t) { // 0 → 1: hands to the animal (reach) → round it (carry); null = not holding
      if (t < W.t0 + W.dur) { const u = (t - W.t0) / W.dur; return { reach: smooth(clamp(u / 0.45, 0, 1)), carry: smooth(clamp((u - 0.45) / 0.55, 0, 1)) }; }
      if (t < W.t1) return { reach: 1, carry: 1 };
      const u = (t - W.t1) / Math.max(0.01, W.pdur); return { reach: 1 - smooth(clamp((u - 0.55) / 0.45, 0, 1)), carry: 1 - smooth(clamp(u / 0.55, 0, 1)) };
    }
    HOOKS.onJoints("animals41", (A, st, t, depth, J) => {
      if (!A || !st || !J || !J.sh || !J.hand || !J.elbow || (!A._hd41 && !A._ld41)) return J;
      const CUR = A._S41; if (!CUR) return J;
      const side = !J.view || J.view === "side", up = J.up || [0, -1], fw = [-up[1], up[0]], dn = [-up[0], -up[1]];
      const at = (a, b) => [J.sh[0] + fw[0] * a + dn[0] * b, J.sh[1] + fw[1] * a + dn[1] * b];
      const hsP = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1;
      const fig = (px) => [((px[0] - st.x) * f) / hsP, (px[1] - st.y) / hsP];
      let out = null;
      const set = (i, G, w) => { if (!(w > 0.001)) return; out = out || { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() }; const [e, h] = H.ik(J.sh, G, H.L.upper, H.L.lower, side ? "down" : i ? "right" : "left"); const L2 = (p, q) => [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w]; out.elbow[i] = L2(J.elbow[i], e); out.hand[i] = L2(J.hand[i], h); };
      const W = W41(A, t);
      if (W) {
        const K = holdK(W, t), B = CUR.actors[W.a];
        const carryT = side ? (W.how === "under_arm" ? [[J.hand[0], 0], at(7, 27)] : W.how === "up" ? [at(14, 9), at(16, 8)] : [at(5, 19.5), at(13, 18)]) : [[J.sh[0] - 5, J.sh[1] + 18], [J.sh[0] + 5, J.sh[1] + 18]];
        let reachT = null;
        if (B && K.carry < 1) { const bs = actorState(B, t, CUR.plate), hb = sOf(CUR, B, bs.y), sp = sp41(B), y = bs.y - (sp.bird ? sp.legU + sp.legL + sp.bh * 0.6 : sp.legU + sp.legL + sp.bh * 0.8) * hb; const p = fig([bs.x, y]); reachT = [[p[0] - 3, p[1]], [p[0] + 3, p[1]]]; }
        for (const i of [0, 1]) {
          const c = carryT[i]; if (Array.isArray(c[0])) continue; // under the arm: the far hand stays as the pose has it
          const r = reachT ? reachT[i] : c, G = [r[0] + (c[0] - r[0]) * K.carry, r[1] + (c[1] - r[1]) * K.carry];
          set(i, G, Math.max(K.reach, K.carry));
        }
      }
      for (const L of A._ld41 || []) {
        if (t < L.t0 || t >= L.t1) continue;
        const D = L.D, ds = actorState(D, t, CUR.plate), sp = sp41(D), hd = sOf(CUR, D, ds.y);
        const col = [ds.x + (ds.face || 1) * (sp.bl * 0.42 + sp.neckLen * 0.4) * hd, ds.y - (sp.legU + sp.legL + sp.bh * 0.8) * hd];
        const c = fig(col), slack = side ? at(9, 25) : [J.sh[0] + (L.hand ? 9 : -9), J.sh[1] + 24];
        const d = [c[0] - J.sh[0], c[1] - J.sh[1]], dl = Math.hypot(d[0], d[1]) || 1, dist = Math.hypot(col[0] - (st.x + f * J.hand[L.hand][0] * hsP), col[1] - (st.y + J.hand[L.hand][1] * hsP)) / hsP;
        const tf = side ? smooth(clamp((dist - 0.8 * L.len) / (0.2 * L.len), 0, 1)) : 0, taut = [J.sh[0] + (d[0] / dl) * 27, J.sh[1] + (d[1] / dl) * 27];
        set(L.hand, [slack[0] + (taut[0] - slack[0]) * tf, slack[1] + (taut[1] - slack[1]) * tf], 1);
      }
      return out || J;
    });
    // ---- the carried animal: in this frame's hands (the holder was drawn first)
    function carry(S, A, cur, t) {
      const C = A._c41, P = C && S.actors[C.by]; let W = null;
      for (const w of (C && C.wins) || []) if (t >= w.t0 && t < w.t1 + w.pdur) W = w;
      if (!W || !P || !P.cur || !P.handPx || P.cur.hidden) return;
      const K = holdK(W, t), k = K.carry; if (!(k > 0)) return;
      const sP = P.cur.rideS || P.cur.sNow || 1, hs = sP * (A.spec.height || 1), f = P.cur.face || 1, sp = sp41(A), [h0, h1] = P.handPx;
      let x, y, pose;
      if (W.how === "under_arm") { x = h1[0] - f * 3 * hs; y = h1[1] - 0.5 * hs; pose = sp.bird ? "perch" : "held"; }
      else if (W.how === "up" && !sp.bird) { const pt = window.H2.animalPts(A.spec, "dangle"); x = (h0[0] + h1[0]) / 2 - f * pt.withers[0] * hs; y = (h0[1] + h1[1]) / 2 - pt.withers[1] * hs + 1.5 * hs; pose = "dangle"; }
      else { x = (h0[0] + h1[0]) / 2 - f * 1.5 * hs; y = (h0[1] + h1[1]) / 2 - 0.4 * hs; pose = sp.bird ? "perch" : "held"; }
      if (k < 1) { x = cur.x + (x - cur.x) * k; y = cur.y + (y - cur.y) * k; }
      const back = P.J && P.J.view === "back";
      cur.x = x; cur.y = y; cur.rideS = sP; cur.face = f; cur.z = (P.cur.z ?? P.z ?? P.cur.y) + (back ? -0.5 : 0.5);
      if (k > 0.5) { cur.pose = pose; cur.moving = null; cur.cyc = null; }
      cur.noShadow41 = k > 0.2;
    }
    // ---- a dog on a lead never gets further than the lead: held at its end (a walk / run keeps its legs going: it pulls, scrabbling)
    function leash(S, D, cur, t) {
      for (const L of D._dl41) {
        if (t < L.t0 || t >= L.t1) continue;
        const ps = actorState(L.P, t, S.plate); if (ps.hidden || !Number.isFinite(ps.x)) continue;
        const hP = (ps.rideS || ps.sNow || 1) * (L.P.spec.height || 1), hD = sOf(S, D, cur.y), sp = sp41(D), fd = cur.face || 1, fp = ps.face || 1;
        const hand = [ps.x + fp * 18 * hP, ps.y - 52 * hP], off = (sp.bl * 0.42 + sp.neckLen * 0.4) * hD, col = [cur.x + fd * off, cur.y - (sp.legU + sp.legL + sp.bh * 0.8) * hD];
        const R = L.len * hP, dy = col[1] - hand[1], dxMax = Math.sqrt(Math.max(0, R * R - dy * dy)), dx = col[0] - hand[0];
        if (Math.abs(dx) <= dxMax) continue;
        cur.x = hand[0] + Math.sign(dx) * dxMax - fd * off; cur.lead41 = true;
        if (!cur.moving && !cur.cyc && (cur.pose === "stand" || cur.pose === "alert")) cur.pose = "strain";
      }
    }
    // ---- life, three-quarter views, the gait from behind / head-on (wraps 99j's view + ride)
    const V39 = H2_ANIM39.view, R39 = H2_ANIM39.ride;
    function viewStep(A, t) { let v = A.view ?? null, vt = -1e9, pv = null; for (const q of A.do || []) { if (typeof q.t !== "number" || q.t > t) break; if (q.view !== undefined) { pv = v; v = q.view; vt = q.t; } } return { v, vt, pv }; }
    const FB = (v) => v === "front" || v === "back";
    function life(S, A, cur, t) {
      const L = A.life, on = L === true || (L && typeof L === "object") || (S.m41 && L !== false);
      if (!on) return null;
      const O = L && typeof L === "object" ? L : {}, sp = sp41(A); if (sp.bird) return null;
      const hs = (cur.rideS || cur.sNow || 1) * (A.spec.height || 1), f = cur.face || 1, hx = cur.x + f * sp.bl * 0.5 * hs, hy = cur.y - (sp.legU + sp.legL + sp.bh) * hs;
      const pname = typeof cur.pose === "string" ? cur.pose : null, calm = !cur.moving && !cur.cyc && (!pname || CALM.has(pname));
      let best = null, bd = 1e9, alarm = 0;
      const look = typeof cur.look === "string" && S.actors[cur.look] ? S.actors[cur.look] : null;
      // the others where they are at t (their own state, not last frame's drawing: the picture never depends on the render order)
      for (const B of look ? [look] : S.list) {
        if (B === A || isAnimal(B) || !B.spec || (B._mt39 && B._mt39.horse === A.key)) continue; // never its own rider
        const bs = actorState(B, t, S.plate); if (bs.hidden || bs.down || !Number.isFinite(bs.x)) continue;
        const d = Math.hypot(bs.x - cur.x, (bs.y - cur.y) * 2.2) / hs;
        if (!look && d > 520) continue;
        if (B.spec.kind === "zombie" && O.alarm !== false) alarm = Math.max(alarm, clamp(1 - (d - 120) / 260, 0, 1));
        if (d < bd) { bd = d; best = { B, hp: [bs.x, bs.y - 86 * (bs.rideS || bs.sNow || 1) * (B.spec.height || 1)] }; }
      }
      let lk = null;
      if (best && O.look !== false) lk = [((best.hp[0] - hx) * f) / hs, (best.hp[1] - hy) / hs];
      return { look: lk, alarm, friend: !!best && !alarm && bd < 260 && O.wag !== false && best.B.spec.kind !== "zombie", calm };
    }
    function view41(S, A, cur, t) {
      const r = V39(S, A, cur, t);
      if (cur.noShadow41) r.noShadow = true;
      const vs = viewStep(A, t), m = S.m41;
      if (vs.v === "q_front" || vs.v === "q_back") r.q41 = { dir: vs.v === "q_front" ? "front" : "back", k: 1 };
      else if (m && !r.view && cur.moving && cur.moving.from && cur.moving.to && (vs.v == null || vs.v === "auto")) { // a slanting walk: three-quarter
        const dx = cur.moving.to[0] - cur.moving.from[0], dy = cur.moving.to[1] - cur.moving.from[1], q = Math.abs(dy) / (Math.abs(dx) + 1e-6);
        if (q > 0.35 && Math.abs(dy) > 8) r.q41 = { dir: dy > 0 ? "front" : "back", k: clamp((q - 0.35) / 0.5, 0.35, 1), skew: clamp(Math.atan(q) / D2R * 0.7, 8, 26), kx: clamp(1 - 0.32 * q, 0.6, 0.9) };
      }
      if (m && vs.vt > -1e9 && t - vs.vt < 0.3) { // a view step turns through the three-quarter (≈ 0.3 s) instead of a cut
        const u = (t - vs.vt) / 0.3, was = FB(vs.pv) ? vs.pv : null, now = FB(vs.v) ? vs.v : null;
        if (now && !was && u < 0.5) { delete r.view; r.q41 = { dir: now, k: 0.4 + 1.2 * u }; }
        else if (was && !now && !r.q41) r.q41 = { dir: was, k: 1 - u };
      }
      if (m && FB(r.view) && cur.moving) r.g41 = true;
      if (!r.view && !A._c41) { const L = life(S, A, cur, t); if (L) r.life41 = L; }
      return r;
    }
    H2_ANIM39 = { ...H2_ANIM39, view: view41, ride: (S, A, cur, t) => { if (A._c41) carry(S, A, cur, t); if (A._dl41) leash(S, A, cur, t); if (A._mt39 && !A._mt39.c41) R39(S, A, cur, t); } };
    // ---- the lead: a rope from the holder's hand to the dog's collar, hanging slack or drawn taut; behind both figures
    const q1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0);
    function collarPx(D) {
      const F = D.F, cur = D.cur, s = cur.rideS || cur.sNow || 1, hs = s * (D.spec.height || 1), f = cur.face || 1;
      if (F._fb39on && F.headPt) return [cur.x + F.headPt[0] * hs, cur.y + (F.headPt[1] + 3) * hs];
      if (!F.nb41 || !F.hc41) return D.headPx;
      const c = [F.nb41[0] + (F.hc41[0] - F.nb41[0]) * 0.72, F.nb41[1] + (F.hc41[1] - F.nb41[1]) * 0.72 + 0.4];
      if (F.q41) return [cur.x + f * hs * F.q41.kx * c[0], cur.y + hs * (c[1] + c[0] * Math.tan(F.q41.sk * D2R))];
      return [cur.x + f * c[0] * hs, cur.y + c[1] * hs];
    }
    Object.defineProperty(OBJ, "__lead41", { enumerable: false, value: {
      make: () => ({}),
      draw(E, o, t, on, S) {
        const g = E.g; if (!E.paths) E.paths = [];
        let n = 0, zMin = 1e9;
        for (const L of S._ld41 || []) {
          const P = L.P, D = L.D; if (t < L.t0 || t >= L.t1 || !P.cur || !D.cur || P.cur.hidden || D.cur.hidden || !P.handPx) continue;
          const h = P.handPx[L.hand] || P.handPx[1], c = collarPx(D); if (!h || !c) continue;
          const hs = P.hsNow || 1, len = L.len * hs, d = Math.hypot(c[0] - h[0], c[1] - h[1]), sag = d < len ? Math.sqrt((3 * Math.max(1, d) * (len - d)) / 8) : 0;
          const mid = [(h[0] + c[0]) / 2, (h[1] + c[1]) / 2 + 2 * sag], w = Math.max(0.9, 1.25 * hs);
          const dd = `M${q1(h[0])},${q1(h[1])} Q${q1(mid[0])},${q1(mid[1])} ${q1(c[0])},${q1(c[1])}`;
          const ps = E.paths[n] || (E.paths[n] = { ink: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, g), col: el("path", { fill: "none", "stroke-linecap": "round" }, g), ring: el("circle", { fill: "none" }, g) });
          ps.ink.setAttribute("d", dd); ps.ink.setAttribute("stroke-width", q1(w + 1)); ps.col.setAttribute("d", dd); ps.col.setAttribute("stroke", L.color || "#8a2c1f"); ps.col.setAttribute("stroke-width", q1(w));
          ps.ring.setAttribute("cx", q1(c[0])); ps.ring.setAttribute("cy", q1(c[1])); ps.ring.setAttribute("r", q1(1.3 * hs)); ps.ring.setAttribute("stroke", INK); ps.ring.setAttribute("stroke-width", q1(0.8 * hs));
          for (const e of [ps.ink, ps.col, ps.ring]) e.setAttribute("opacity", Math.min(P.cur.alpha ?? 1, D.cur.alpha ?? 1));
          zMin = Math.min(zMin, P.cur.z ?? P.z ?? P.cur.y, D.cur.z ?? D.z ?? D.cur.y); n++;
        }
        for (let i = n; i < E.paths.length; i++) for (const e of [E.paths[i].ink, E.paths[i].col, E.paths[i].ring]) e.setAttribute("opacity", 0);
        o.z = n ? zMin - 0.01 : -1e4;
      },
    } });
  }
