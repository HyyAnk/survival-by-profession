  // ---- H2-E030 engine pass G (2026-11-08): ONE-HAND PISTOL FIRE THAT TURNS THE SHOOTER (guide/close-quarters.md "Aimed pistol
  // fire"). Before it, a gunfire WITHOUT `turn: false` gave a pistol the long-gun aim pose (`aim`, motion 7 `aim_ground` at a low
  // target): the pistol sat at the shoulder in a rifle stance, the support hand reaching past its muzzle — aimed down a stairwell
  // it read as pointing UP (most of all facing left). Now a pistol in the gun hand turns the shooter to each target and the CQB
  // kit aims the ARM along the line of fire (cqbAimArm: the arm layer `pistol_aim` | gunfire `pose`, angle from the live hand,
  // arm kick, the arm down `hold` s after the last round) — the same picture as `turn: false`, facing either way.
  // Also: the aim scale is read on the shooter's / target's own ground (`ground` line / go ground: landings, stair flights, decks)
  // and the actor's `scale` — the plate's main ground gave 10–20° errors on a sub-ground.
  // Gate: from H2-E030 on (h2/cast.json `episode` ≥ E030); gunfire `oneHand: true` opts an older episode in, `oneHand: false`
  // keeps the old long-gun stance.
  const e30G = (o) => { if (o && o.oneHand === false) return false; if (o && o.oneHand === true) return true; return epSince("oneHandAim") || !!(CUR && CUR.m37); }; // M37: every episode at motion 37 aims a one-hand gun by the scale on its OWN ground (was: id ≥ E030 only — a roof shooter aimed low)
  function groundBefore(A, T) { // the ground line an actor stands on at T (`ground` steps, a go that names its ground)
    let g = A.ground ?? null;
    for (const s of A.do || []) { if (s.t > T) break; if (s.ground !== undefined) g = s.ground; if (s.go && s.go.ground !== undefined) g = s.go.ground; }
    return g;
  }
  const aimHs = (S, A, T, x, y) => (A.s || scaleAt(S.plate, y, x, groundBefore(A, T)) * (A.scale || 1)) * (A.spec.height || 1) * (M13() ? resizeMul13(S, A, T) : 1);
  // M13 (E036 F09 2026-11-16): the size of a figure AT time T — where it stands then (its walks), on the ground it is on then and
  // with its `resize` steps (as actorState sizes it). Before, strikes / auto blows / step-ins / aim read the size at the shot's
  // start (`A.s || scaleAt(plate, A.y)`): a dead one resized from the deck onto the floor was struck as if it were still small
  // (blows ≈ 15 rig units high / low). resizeMul13 = the resize multiplier alone (callers that size the place themselves).
  function resizeMul13(S, A, T) {
    let mul = 1, an = null;
    const at = (q, tt) => lerp(q.from, q.to, EASE[q.ease || "inOut"](clamp((tt - q.t0) / Math.max(0.01, q.dur), 0, 1)));
    for (const s of A.do || []) {
      if (s.t > T) break;
      if (!s.resize) continue;
      const cm = an ? at(an, s.t) : mul, [x, y] = posBefore(A, s.t), base = A.s || scaleAt(S.plate, y, x, groundBefore(A, s.t)) * (A.scale || 1);
      const to = s.resize.s != null ? s.resize.s / base : s.resize.scale ?? cm;
      an = { from: cm, to, t0: s.t, dur: s.resize.dur ?? 0.6, ease: s.resize.ease }; mul = to;
    }
    return an ? at(an, T) : mul;
  }
  function hsT13(S, A, T) {
    const R = rideSpot13(A, T); if (R) return R.s * (A.spec.height || 1);
    const [x, y] = posBefore(A, T);
    return (A.s || scaleAt(S.plate, y, x, groundBefore(A, T)) * (A.scale || 1)) * (A.spec.height || 1) * resizeMul13(S, A, T);
  }
  // the old start-of-shot size below motion 13 (every older episode stays identical)
  const BACK13_STEP = 24; // M13: the most an auto blow steps BACK (rig units; over ≥ 0.28 s: a step out, never a jump)
  const hsStrike = (S, A, T) => (M13() ? hsT13(S, A, T) : (A.s || scaleAt(S.plate, A.y)) * (A.spec.height || 1));
  // a figure standing on a stair flight (ground `steps`, motion 6) is lowered onto its treads: its shoulder / hands / head move with
  // it (the aim reads them from there, as the renderer's slopeFeet → stairFeet draws them)
  function aimJ(S, X, T, x, y, f, hs, J) {
    if (!M6() || !J || J.air) return J;
    const G = groundEntry(S.plate, x, y, groundBefore(X, T)); if (!G || !(G.steps > 0) || !G.line || G.line.length < 2) return J;
    try { return stairFeet(X, { x, face: f, sNow: hs / (X.spec.height || 1) }, J, G); } catch (e) { return J; }
  }
  function pistolTurn(S, o, A) { // true: a one-hand pistol fired with the body turned to its targets (the arm aimed by cqbAimArm)
    if (o.turn === false || !H2_E029CQB || !e30G(o)) return false;
    const ts = shotTimes(o); if (!ts.length) return false;
    const hA = H2_E029CQB.heldAt, p1 = hA(A, ts[0], "prop"), p2 = hA(A, ts[0], "prop2");
    const gun = o.hand === 0 ? p2 : o.hand === 1 ? p1 : p1 && isGun(p1.type) ? p1 : p2 && isGun(p2.type) ? p2 : null;
    if (!gun || gun.type !== "pistol") return false;
    const tg = gunTargets(o), lead = o.lead ?? 0.2, extra = [];
    let f0 = null;
    ts.forEach((T, i) => {
      const g = tg[i]; if (g == null) return;
      const B = typeof g === "string" ? S.actors[g] : null;
      let tx;
      if (B) { const [bx, by] = posBefore(B, T), hb = aimHs(S, B, T, bx, by), kn = knockAt(S, B, T), q = bodyPt(kn && kn.J ? kn.J : joints(poseOf(poseBefore(B, T))), o.pt || "head"); tx = bx + faceBefore(B, T) * q[0] * hb + (kn ? kn.dx : 0); const wh = woHead(B, T); if (wh) tx = wh[0]; }
      else if (Array.isArray(g)) tx = g[0];
      else return;
      const ax = posBefore(A, T)[0], f = Math.sign(tx - ax) || faceBefore(A, T), t0 = Math.max(0, T - lead - 0.06);
      if (f !== (f0 ?? faceBefore(A, t0))) extra.push({ t: t0, face: f });
      f0 = f;
    });
    if (extra.length) A.do = [...(A.do || []), ...extra].sort((a, b) => a.t - b.t);
    return true;
  }
  function aimGunfire(S) {
    const st = S.shot.stage;
    for (const ob of S.objs) {
      const o = ob.o;
      if (o.type !== "gunfire" || !o.actor || (o.target == null && !o.targets)) continue;
      if (o.turn === false && H2_E029CQB) { H2_E029CQB.aimArm(S, o); continue; } // H2-E029 CQB kit: only the gun arm aims (the body keeps its facing and pose)
      const A = S.actors[o.actor];
      if (!A) continue;
      if (pistolTurn(S, o, A)) { H2_E029CQB.aimArm(S, o); continue; } // H2-E030 G: a one-hand pistol — turn to the target, aim the arm
      const E30 = e30G(o); // H2-E030 G: the aim scale on the actors' own grounds
      const ts = shotTimes(o), tg = (o._tg = gunTargets(o)), lead = o.lead ?? 0.28, extra = [];
      let lastKey = null, lastAng = null;
      const dead = new Set(); // a second round into a body already dropped makes no new hit
      ts.forEach((T, i) => {
        const g = tg[i];
        if (g == null) return;
        const B = typeof g === "string" ? S.actors[g] : null;
        const [ax, ay] = posBefore(A, T), R13 = rideSpot13(A, T), hs = R13 ? R13.s * (A.spec.height || 1) : E30 ? aimHs(S, A, T, ax, ay) : (A.s || scaleAt(S.plate, ay)) * (A.spec.height || 1); // M13: a rider's scale = its vehicle's
        let tx, ty;
        if (B) {
          const [bx, by] = posBefore(B, T), hb = E30 ? aimHs(S, B, T, bx, by) : (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1), fb = faceBefore(B, T), kn = knockAt(S, B, T);
          const q = bodyPt(kn && kn.J ? kn.J : E30 ? aimJ(S, B, T, bx, by, fb, hb, joints(poseOf(poseBefore(B, T)))) : joints(poseOf(poseBefore(B, T))), o.pt || "head"); // H2-E030 G: on its treads
          tx = bx + fb * q[0] * hb + (kn ? kn.dx : 0); ty = by + q[1] * hb;
          { const wh = woHead(B, T); if (wh) [tx, ty] = wh; } // wall kit: still in the hole
          { ty += emergeOff(B, T, 100 * (B.spec.height || 1) * hb); } // ground-fight kit: still coming up through the floor
        } else if (Array.isArray(g)) [tx, ty] = g;
        else return;
        const f = Math.sign(tx - ax) || faceBefore(A, T);
        // the bore angle about the trigger hand of the aim pose (deg, 0 = level, + = muzzle down)
        const P = poseBefore(A, T - lead);
        let base = typeof P === "string" && AIM_POSES.has(P) ? P : P && typeof P === "object" && AIM_POSES.has(P.base) ? P.base : "aim";
        if (M7() && base === "aim" && B && ty > ay - 35 * hs && !R13) base = "aim_ground"; // M13: a seated rider aims down without the lean-in // motion 7: a body on the floor — lean in and aim down
        const h = (E30 ? aimJ(S, A, T, ax, ay, f, hs, joints(poseOf(base))) : joints(poseOf(base))).hand[1], hx = ax + f * h[0] * hs, hy = ay + h[1] * hs; // H2-E030 G: on its treads
        const ang = Math.atan2(ty - hy, Math.abs(tx - hx)) / D2R;
        const key = (B ? g : g.join(",")) + f;
        if (o.aim !== false && (key !== lastKey || lastAng == null || Math.abs(ang - lastAng) > 2.5)) {
          const t0 = Math.max(0, T - lead);
          if (faceBefore(A, t0) !== f) extra.push({ t: t0, face: f });
          extra.push({ t: t0, pose: { base, aim: +ang.toFixed(1), ...(P && typeof P === "object" && P.view ? { view: P.view, yaw: P.yaw } : {}) }, blend: Math.min(lead, 0.22) }); // H2-E031 pass 2: a back-view shooter stays in back view
          lastKey = key; lastAng = ang;
        }
        if (B && o.hit !== false && !dead.has(g) && !B._shotDead) {
          const fly = Math.max(0.02, (Math.hypot(tx - hx, ty - hy) - 60) / 5200), kill = o.kill !== false;
          if (kill) { dead.add(g); B._shotDead = true; }
          (B.do ||= []).push({ t: T + fly, hit: { kind: "bullet", weight: kill ? "kill" : "light", pt: o.pt || "head", down: kill ? gunFall(S, A, T, B, T + fly) : false, dir: f, by: A.key, stop: kill, fx: false, ...lyingHit(B, T), ...(o.hit || {}) } }); // no white kill flash: a volley would strobe the frame
          B.do.sort((a, b) => a.t - b.t);
        }
      });
      if (extra.length) A.do = [...(A.do || []), ...extra].sort((a, b) => a.t - b.t);
    }
  }
  // the live point a round of shot i flies to (null: along the bore)
  function gunTargetPt(o, i, S) {
    const g = o._tg ? o._tg[i] : null;
    if (g == null) return Array.isArray(o.tracer) ? o.tracer : null;
    if (Array.isArray(g)) return g;
    const B = S.actors[g];
    if (!B || !B.J || !B.cur) return null;
    const hb = (B.cur.rideS || B.cur.sNow || 1) * (B.spec.height || 1), q = bodyPt(B.J, o.pt || "head");
    return [B.cur.x + B.cur.face * q[0] * hb, B.cur.y + q[1] * hb];
  }
  // FIGHT MATRIX (2026-11-07, guide/fight-matrix.md): a strike `pose: "auto"` (+ optional `weapon`, `hand`) takes the blow of the
  // weapon in that hand (prop / prop2 at the strike, or `weapon`; empty hands = boots) whose striking point is nearest the target's
  // head — its height above the attacker's feet in the attacker's units (a stair below / above, a crouch, a body on the floor →
  // the family's floor blow). It writes the pose, its wind-up (unless given), `tool` (how far the weapon reaches past the fist:
  // step-in and reach-check use it) and a smear on the weapon's end into the step (marked `_auto`), so every later pass and
  // reach-check see an ordinary strike.
  // HERO DOWN KIT (2026-11-07): step `fall: "back" | "front" | { style?: back, then?: "supine_guard" | "z_prone_reach"…, dur?: 0.8 }`
  // knocks a living actor down ALIVE (eyes open) and leaves it in the floor pose `then` (default: on its back, propped up, guarding;
  // face down: z_prone for the dead, crawl for the living) — the poses of the floor fight follow from there; `rise` gets it up.
  function expandFalls(S) {
    for (const A of S.list) {
      const add = [];
      for (const q of A.do || []) {
        if (!q.fall) continue;
        const F = typeof q.fall === "string" ? { style: q.fall } : q.fall, style = F.style || "back", dur = F.dur ?? 0.8;
        const then = F.then || (style === "back" ? "supine_guard" : A.spec.kind === "zombie" ? "z_prone_reach" : "crawl");
        add.push({ t: q.t, down: { style: style === "front" ? "fwd" : style, alive: true, dur } }, { t: q.t + dur + 0.02, down: null, pose: then, blend: 0.12 });
        // the next `rise` climbs back into the pose held before the fall (a rise blends into the current pose: not the floor pose)
        const up = (A.do || []).find((r) => r.rise && r.t > q.t + dur);
        if (up) add.push({ t: up.t + 0.001, pose: F.after || poseBefore(A, q.t), blend: 0.01 });
      }
      if (add.length) A.do = [...A.do.filter((q) => !q.fall), ...add].sort((a, b) => a.t - b.t);
    }
  }
  // FIGHT VARIETY (motion 8, guide/fight-variety.md): a deterministic 0..1 number per (shot, actor, time, salt)
  const vrnd = (S, A, T, salt) => (hash(`${S.seed ?? S.shot.id}|${A.key}|${Math.round(T * 1000)}|${salt}`) % 10007) / 10007;
  const V_FLOW = { side: ["back", "down", "thrust"], back: ["side", "thrust", "down"], down: ["thrust", "side", "up"], thrust: ["side", "down", "up", "back"], up: ["down", "side", "back"] };
  // of the blows that fit the head (each with its knee fit), never the one just used; one that flows on from it (a forehand
  // into a backhand, a chop into a thrust) weighs more; the planner's own blow a little more
  function pickVariant(S, A, T, list, prev, own) {
    if (!list.length) return null;
    const pool = list.length > 1 && prev ? list.filter((c) => c.pose !== prev.pose) : list;
    const w = pool.map((c) => 1 + (prev && (V_FLOW[prev.kind] || []).includes(c.kind) ? 1.4 : 0) + (own && c.pose === own ? 0.4 : 0) - (prev && c.kind === prev.kind ? 0.5 : 0));
    let r = vrnd(S, A, T, "blow") * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  // the knees bend (or straighten a little) so the striking point meets the head; the feet stay (a `<blow>~d8` / `~u4` pose)
  function fitBlow(pose, sp, headY, fam) {
    const dyFit = clamp(headY - sp[1], -6, M8() ? 10 : 16);
    if (fam === "sword" || Math.abs(dyFit) <= 4) return { pose, sp: sp.slice() };
    // H2-E045 pass C (motion 55: shot / cast motion ≥ 55 via H2.MATRIX.E45C.on): an arm placed by `ik` (figure space) stayed where it was while the
    // knees bent, so the striking point did not drop with the body — the ik targets now move with it (variant name `…~d5k`)
    const P00 = (window.H2 && window.H2.MATRIX && window.H2.MATRIX.E45C && window.H2.MATRIX.E45C.on) ? POSE[pose]() : null;
    if (P00 && (P00.arms || []).some((ar) => ar && ar.ik)) {
      const nk = `${pose}~${dyFit > 0 ? "d" : "u"}${Math.round(Math.abs(dyFit))}k`;
      if (!POSE[nk]) { const J0 = joints(P00); POSE[nk] = () => { const P = POSE[pose](); return { ...P, legs: J0.foot.map((ft, i) => ({ ik: [ft[0], ft[1]], ...((P00.legs || [])[i] && P00.legs[i].bend ? { bend: P00.legs[i].bend } : {}) })), bob: (P00.bob || 0) + dyFit, arms: (P.arms || []).map((ar) => (ar && ar.ik ? { ...ar, ik: [ar.ik[0], ar.ik[1] + dyFit] } : ar)) }; }; }
      return { pose: nk, sp: [sp[0], sp[1] + dyFit] };
    }
    const name = `${pose}~${dyFit > 0 ? "d" : "u"}${Math.round(Math.abs(dyFit))}`;
    if (!POSE[name]) { const P0 = POSE[pose](), J0 = joints(P0); POSE[name] = () => ({ ...POSE[pose](), legs: J0.foot.map((ft, i) => ({ ik: [ft[0], ft[1]], ...((P0.legs || [])[i] && P0.legs[i].bend ? { bend: P0.legs[i].bend } : {}) })), bob: (P0.bob || 0) + dyFit }); }
    return { pose: name, sp: [sp[0], sp[1] + dyFit] };
  }
  // motion 8: the same blow again, delivered differently — another stance (a deep lunge, weight back, the rear heel up: the feet
  // move, the arms and the weapon at the contact do not) and, for a sword, another wind-up (high, drawn to the side, low): a new
  // arc into the very same contact. `<blow>~s1..3`.
  const V_STANCE = [null, [{ ik: [29, 0] }, { ik: [-23, 0] }], [{ ik: [13, 0] }, { ik: [-28, 0] }], [{ ik: [22, 0] }, { ik: [-10, -7] }]]; // within the legs' reach (feet stay down; s3 = stepping through, the rear foot up)
  const V_SWIND = { sword_cut_down: ["sword_high", "sword_raise_high", "sword_side_wind"], sword_cut_side: ["sword_side_wind", "sword_high", "sword_low"], sword_thrust: ["sword_thrust_wind", "sword_low", "sword_side_wind"], sword_mid: ["sword_side_wind", "sword_low", "sword_high"] };
  function restyleBlow(pose, k) {
    const base = pose.split("~")[0], name = `${pose}~s${k}`;
    if (!POSE[base] && !POSE[pose]) return pose;
    if (!POSE[name]) { const src = POSE[pose] ? pose : base; POSE[name] = () => ({ ...POSE[src](), legs: V_STANCE[k].map((l) => ({ ...l })) }); }
    return name;
  }
  function restyleWind(pose, wind, k) {
    const b = pose.split("~")[0], l = /_l$/.test(b), key = l ? b.slice(0, -2) : b, alts = V_SWIND[key];
    if (!alts) return wind;
    const c = alts.map((w) => (l && POSE[w + "_l"] ? w + "_l" : w)).filter((w) => POSE[w] && w !== wind);
    return c.length ? c[(k - 1) % c.length] : wind;
  }
  function resolveAutoBlows(S) {
    const M = H.MATRIX; if (!M) return;
    const m8 = M8() && M.candidates;
    for (const A of S.list) {
      let prev = null; // motion 8: the blow this actor used last in the shot
      const steps = (A.do || []).filter((q) => q.strike).sort((a, b) => a.t - b.t);
      for (const q of steps) {
      const K = q.strike;
      const B = K.target && S.actors[K.target], T = q.t;
      const inHand = (h) => { let p = h === 0 ? A.prop2 : A.prop; for (const r of A.do) { if (r.t > T) break; if (h === 0 && r.prop2 !== undefined) p = r.prop2; if (h !== 0 && r.prop !== undefined) p = r.prop; } return (typeof p === "string" ? p : p && p.type) || null; };
      const headOf = (pt) => {
        let headY = pt && pt !== "head" ? -58 : -84, lying = false, dist = null;
        if (B) {
          const [, ay] = posBefore(A, T), [, by] = posBefore(B, T), hs = M13() ? hsT13(S, A, T) : (A.s || scaleAt(S.plate, ay)) * (A.spec.height || 1), hb = M13() ? hsT13(S, B, T) : (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1);
          let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
          const kn = knockAt(S, B, T), Jb = kn && kn.J ? kn.J : joints(Pb), em = (B.do || []).find((r) => r.emerge && r.t <= T); // motion 7: knocked down by a planned blow
          lying = !!(Pb.rot || Pb.squashY) || Jb.head.c[1] > -30 || (!!em && (T - em.t) / ((em.emerge && em.emerge.dur) || 1.8) < 0.8);
          headY = ((by + (pt && pt !== "head" ? bodyPt(Jb, pt)[1] : Jb.head.c[1]) * hb) - ay) / hs; // the point the blow is aimed at
          if (M8() && (em || (B.do || []).some((r) => r.emerge && r.emerge.below != null)) && !(Pb.rot || Pb.squashY)) { const off = emergeOff(B, T, 100 * (B.spec.height || 1) * hb); if (off > 0) { headY += off / hs; lying = headY > -30; } } // motion 8: how high it has come
          if (M13()) { const bx = posBefore(B, T)[0], fb = faceBefore(B, T), xh = bx + fb * Jb.head.c[0] * hb + (kn ? kn.dx : 0) + slidesBefore(B, T, hb), xa = posBefore(A, T)[0] + slidesBefore(A, T, hs); dist = Math.abs(xh - xa) / hs; } // M13: how far the head is (attacker units)
        }
        return { headY, lying, dist };
      };
      // M13 (E036 F13): the variety pick stays; only when the blow it chose would need more than BACK13_STEP (24) units of step BACK (the target is
      // closer than that blow reaches) one of the family's blows that land from here is taken instead (the least used; none: the
      // pick stays). A held spot (`step: false`) keeps its pick (it does not step).
      const BACK13 = BACK13_STEP;
      const byDist13 = (c, L, dist) => {
        if (!M13() || !c || dist == null || K.step === false || L.length < 2) return c;
        const need = (v) => v.sp[0] - 9 - dist;
        if (need(c) <= BACK13) return c;
        const ok = L.filter((v) => need(v) <= BACK13);
        if (!ok.length) return c; // none lands from here: the pick stays (the capped step back; reach-check reports a target placed too close)
        // the least used of those in this fighter's shot so far (the swap must not turn every close blow into the one short blow)
        const used = (v) => steps.filter((r) => r !== q && r.t < T && typeof r.strike.pose === "string" && r.strike.pose.split("~")[0] === v.pose).length, u0 = Math.min(...ok.map(used));
        return pickVariant(S, A, T, ok.filter((v) => used(v) === u0), prev, c.pose);
      };
      // the blows of a family that fit this head (motion 8)
      const fits = (fam, headY, len, o14) => M.candidates(fam, headY, 30, len, o14).map((c) => { const dy = headY - c.sp[1], res = fam === "sword" ? dy : dy - clamp(dy, -6, 10); return Math.abs(res) <= (fam === "sword" ? 11 : 4) ? c : null; }).filter(Boolean);
      if (K.pose !== "auto") {
        // motion 8: a blow written by hand from a weapon family takes a variant of the same height (never the one just used)
        const duel = !!(B && B.spec.kind !== "zombie") || !!K.clash; // a duel with the living / blade on blade: its blows are kept (only restyled)
        if (!m8 || typeof K.pose !== "string" || K.vary === false || K.ground || K._fin || K.combo || (M14() && KICK14[K.pose.split("~")[0]] && (K.weight || "heavy") !== "kill")) { /* M14: a written kick stays a kick (no body-blow variant) */ if (typeof K.pose === "string" && !(M14() && KICK14[K.pose.split("~")[0]])) prev = { pose: K.pose.split("~")[0], kind: M.blowKind(K.pose) }; continue; } // M14: a kick between two weapon blows does not count as the last blow
        let base = K.pose.split("~")[0], suf = "";
        if (/_l$/.test(base) && M.FAMILY_OF[base.slice(0, -2)] === "sword") { suf = "_l"; base = base.slice(0, -2); }
        let fam = M.FAMILY_OF[base];
        // a written `cross` with a lab_point in the striking hand IS the point thrust (H2-E018's convention before the point family)
        if (!fam && base === "cross" && K.hand !== 0) { const w = M.WEAPON[inHand(1)]; if (w && w.fam === "point") fam = "point"; }
        // motion 9: a written shove (no kill) at a dead one takes a body-blow variant; below motion 9 it is kept as written
        if (fam === "body" && !(M9() && B && B.spec.kind === "zombie" && (K.weight || "heavy") !== "kill" && !K.clash)) fam = null;
        if (!fam) { prev = { pose: base + suf, kind: M.blowKind(base) }; continue; }
        if (fam === "sword" || duel) { // a written sword blow / a duel blow keeps its blow (the sword kit stages the fight); repeated, it is restyled
          if (fam === "boot" || /kick|knee|stomp|stamp/.test(base)) { prev = { pose: base + suf, base: base + suf, kind: M.blowKind(base), k: 0 }; continue; } // a kick: its legs ARE the blow
          if (prev && prev.base === base + suf) { const ko = [1, 2, 3].filter((x) => x !== prev.k), k = ko[Math.floor(vrnd(S, A, T, "rs") * ko.length)]; q.strike = { ...K, pose: restyleBlow(K.pose, k), ...(K.wind ? { wind: restyleWind(K.pose, K.wind, k) } : {}), _restyled: k }; prev = { pose: q.strike.pose, base: base + suf, kind: M.blowKind(base), k }; }
          else { const k0 = prev ? 0 : Math.floor(vrnd(S, A, T, "rs0") * 4); // the shot's first one: a stance of its own (neighbouring shots differ)
            if (k0) { q.strike = { ...K, pose: restyleBlow(K.pose, k0), ...(K.wind ? { wind: restyleWind(K.pose, K.wind, k0) } : {}), _restyled: k0 }; }
            prev = { pose: q.strike.pose, base: base + suf, kind: M.blowKind(base), k: k0 }; }
          continue;
        }
        if (fam === "knife" && /_l$/.test(base)) fam = "knife_l";
        const ty = inHand(K.hand === 0 ? 0 : 1), W0 = M.WEAPON[ty], len = fam === "body" ? 0 : W0 && W0.len ? W0.len : M.FLEN[fam];
        if (fam === "bar" && W0 && W0.fam === "bat") fam = "bat";
        if (B && headOf(K.pt).lying) { prev = { pose: base + suf, kind: M.blowKind(base) }; continue; }
        // the striking point stays where the written blow's is (≤ 7 across, ≤ 6 up / down): the planner's spot and step-in, and
        // so its reach, stay valid — only the blow's shape changes
        const sp0 = M.strikePoint(base, M.famKind(fam), len), hi = fam === "knife_l" ? 0 : 1, h0 = joints(POSE[base]()).hand[hi], far = fam === "sword" || fam === "staff" || fam === "sledge" || fam === "point" || fam === "body" || !!(M.FAR && M.FAR[fam]); // H2-E020 v05: M.FAR (pole)
        // the attacker is placed as for the WRITTEN blow (its step-in / its spot), then eased across so the variant's contact point
        // lands where the written one's did: the weapon's end (sword, staff, sledge, knife), else the striking hand / foot (bar,
        // long gun, boot — what reach-check measures); the variant must be at the same height (± 7, the knees take the rest)
        const held = K.step === false || !B, byTip = far || fam === "knife" || fam === "knife_l", foot = fam === "boot";
        const refOf = (pz, sp) => (byTip ? sp : foot ? M.strikePoint(pz, "boot", 0) : joints(POSE[pz]()).hand[hi]), r0 = refOf(base, sp0);
        const club = (pz) => /^gun_club/.test(pz); // the long gun swung by the barrel: its end strikes, not the hands
        const list = M.candidates(fam, sp0[1], 7, len).filter((c) => { if (suf && !POSE[c.pose + suf]) return false; if (fam === "longgun" && club(c.pose) !== club(base)) return false;
          const h = joints(POSE[c.pose]()).hand[hi];
          if (fam === "knife" || fam === "knife_l") return Math.hypot(c.sp[0] - sp0[0], c.sp[1] - sp0[1]) <= 7 && Math.hypot(h[0] - h0[0], h[1] - h0[1]) <= 7; // the CQB kit places its knives itself: the blade and the hand where the written ones are
          return far || club(base) ? Math.hypot(c.sp[0] - sp0[0], c.sp[1] - sp0[1]) <= 8 : Math.abs(h[1] - h0[1]) <= 9; }).filter((c) => !(M10() && (E32_FWD.has(ty) || ty === "hedge_slasher") && c.kind === "thrust")); // a long blade / shaft: only a blow that ends where the written one does (H2-E032 engine pass 2: an axe never jabs — motion 10 varies it among the chops)
        const c = pickVariant(S, A, T, list, prev, base);
        if (!c || (prev && prev.base === c.pose + suf)) { // nothing else fits: the same blow, restyled (never a kick: its legs ARE the blow)
          if (prev && prev.base === base + suf && fam !== "boot" && !/kick|knee|stomp|stamp/.test(base)) { const ko = [1, 2, 3].filter((x) => x !== prev.k), k = ko[Math.floor(vrnd(S, A, T, "rs") * ko.length)]; q.strike = { ...K, pose: restyleBlow(K.pose, k), _restyled: k }; prev = { pose: q.strike.pose, base: base + suf, kind: M.blowKind(base), k }; }
          else prev = { pose: base + suf, base: base + suf, kind: M.blowKind(base), k: 0 };
          continue;
        }
        const f = c.pose === base ? { pose: K.pose } : fitBlow(c.pose + suf, c.sp, sp0[1], fam); // the knees bring its point to the written blow's height
        let wnd = K.wind !== undefined && K.wind !== false ? { wind: POSE[c.wind + suf] ? c.wind + suf : c.wind } : {};
        // motion 9: a body blow written without a wind-up gets the variant's own when the fight leaves 0.6 s since the last blow
        if (fam === "body" && c.pose === base) wnd = {}; // the shove itself keeps its own (or none)
        else if (fam === "body") { const pT = Math.max(-9, ...steps.filter((r) => r !== q && r.t < T).map((r) => r.t)); wnd = c.wind && T - pT >= 0.6 && T >= 0.45 ? { wind: c.wind } : {}; }
        q.strike = { ...K, pose: f.pose, ...wnd, _kind: c.kind, _varied: K.pose, _wind0: K.wind, ...(fam === "knife" || fam === "knife_l" ? { _noAlign: true } : {}), ...(len && fam !== "longgun" && fam !== "boot" ? { _len: len } : {}) };
        prev = { pose: c.pose + suf, base: c.pose + suf, kind: c.kind, k: 0 };
        continue;
      }
      // no hand given: the hand that holds a fighting weapon (CQB knife hands carry the blade in prop2 = hand 0)
      const hand = K.hand ?? (!M.WEAPON[inHand(1)] && M.WEAPON[inHand(0)] ? 0 : 1), p = inHand(hand);
      if (K.hand == null && hand === 0) K.hand = 0;
      const type = K.weapon !== undefined ? K.weapon : p;
      const { headY, lying, dist } = headOf();
      let b = M.pickBlow(type, headY, { lying, hand });
      if (!b) continue;
      let kind = null;
      // motion 26 fix (2026-11-21, H2-E038 Cass's hedge_slasher): at motion 26 an auto blow with `vary: false` keeps the fight matrix's
      // own pick (no variety, so no motion-26 bar_overhead2 / whip / upper / lunge either)
      if (m8 && !lying && !(S._m26 && K.vary === false)) { // motion 8: any blow of the family that fits the head, not the one just used
        const fam = b.fam === "knife" && hand === 0 ? "knife_l" : b.fam;
        let L13 = fits(fam, headY, b.tool || undefined, M14() && dist != null && dist < 46 ? { close: true } : undefined).filter((v) => !(M10() && (E32_FWD.has(type) || type === "hedge_slasher") && v.kind === "thrust"));
        // motion 26 fix: the new motion-26 blows (rig H2.M26.V) reach further / shorter than the family's own (bar_overhead2 with a len-46
        // slasher: 83 units vs 58–78) — one is a candidate only when, from where the fighter stands, its end lands at least as well as the
        // matrix's pick (the step-in it would need: forward up to 18 units from the target's feet, back at most BACK13_STEP; ± 2 units)
        if (S._m26 && dist != null && B && H.M26 && H.M26.V) {
          const N26 = new Set([].concat(...Object.values(H.M26.V)).map((v) => v[0]));
          const hs = hsT13(S, A, T), hb = hsT13(S, B, T), xa = posBefore(A, T)[0] + slidesBefore(A, T, hs), feetU = Math.abs(posBefore(B, T)[0] - xa) / hs, room = Math.max(0, feetU - 18 * hb / hs);
          const res26 = (sp) => { const need = dist - (sp[0] - 9); return K.step === false ? Math.abs(need) : need > 0 ? Math.max(0, need - room) : Math.max(0, -need - BACK13_STEP); };
          const r0 = res26(b.sp); L13 = L13.filter((v) => !N26.has(v.pose) || res26(v.sp) <= r0 + 2);
        }
        const c = byDist13(pickVariant(S, A, T, L13, prev, b.pose), L13, dist); // M13: byDist13 // H2-E032 engine pass 2: an axe chops (no jab / thrust variant at motion 10)
        if (c) { b = { ...b, pose: c.pose, wind: c.wind, sp: c.sp }; kind = c.kind; }
      }
      // between two blows of the family (a kneeling head, a stair-and-a-half): the knees bend (or straighten a little) so the
      // striking point meets the head — the feet stay where they are (a variant pose `<blow>~d8` / `~u4` is registered once)
      let pose = b.pose, sp = b.sp.slice();
      if (!lying) ({ pose, sp } = fitBlow(b.pose, b.sp, headY, b.fam));
      q.strike = { ...K, pose, _sp: sp, ...(K.wind === undefined ? { wind: b.wind } : {}), pt: K.pt || "head", ...(b.tool && K.tool === undefined ? { tool: b.tool } : {}),
        ...(b.ground ? { ground: true } : {}), ...(K.smear === undefined && b.tool ? { smear: { hand: b.fam === "knife" ? hand : 1, tip: b.tool } } : {}), _auto: true, ...(kind ? { _kind: kind } : {}) };
      prev = { pose: b.pose, kind: kind || M.blowKind(b.pose) };
      }
    }
  }
  // ---- H2-E033 engine pass 2F (fights, guns, poses, 2026-11-11) — guides: guide/fight-matrix.md "On a stair (pass 2F)",
  // guide/close-quarters.md "Hand-0 pistol aim (pass 2F)", guide/ground-fights.md "Rest shapes (pass 2F)" + "Bodies on steep
  // stairs (pass 2F)". Every item is OPT-IN — a new field (gunfire `aim_fix`, strike `slope_fix`, strike / hit / down / tumble /
  // fall_off `rest`, crowd `rest`) or `motion: 11` in h2/cast.json (then on unless the field says false). No field at motion ≤ 10 =
  // every frame exactly as before. Hooks elsewhere are marked "2F hook".
  const M11 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 11); };
  const H2_E033F = (() => {
    const F = {};
    const RIG = () => H.F2 || null;
    // ---- item 2: a pistol in hand 0 aims its own forearm (cqbAimArm reads `pose0` for hand-0 rounds when `aim_fix`)
    F.aim0 = (o) => o.aim_fix === true || (M11() && o.aim_fix !== false);
    F.pose0 = (name) => (typeof name === "string" && POSE[name + "_l"] ? name + "_l" : name);
    // ---- item 3: strikes on a sloped ground line (a stair flight) — step in ALONG the line, sized on the attacker's own ground; an
    // auto blow is re-picked for the head (a body blow: the CHEST) as seen from the spot it steps to; the target's push follows its line
    const slopeOn = (K) => K.slope_fix === true || (M11() && K.slope_fix !== false);
    const ends = (G) => [G.line[0], G.line[G.line.length - 1]];
    const sloped = (G) => { if (!G || !G.line || G.line.length < 2) return false; const [a, b] = ends(G); return Math.abs(b[1] - a[1]) > 0.12 * Math.abs(b[0] - a[0]) + 4; };
    const flatX = (G) => { const [a, b] = ends(G); return Math.abs(b[0] - a[0]) < 0.3 * Math.abs(b[1] - a[1]); }; // a flight running up the screen: no x slide along it
    const lineDY = (G, x0, x1) => (G && G.line && G.line.length >= 2 && !flatX(G) ? polyLineY(G.line, x1) - polyLineY(G.line, x0) : 0);
    function slopeStrikes(S) {
      const M = H.MATRIX; if (!M) return;
      for (const A of S.list) {
        const steps = (A.do || []).filter((q) => q.strike && q.strike.target && !q.strike.clash && !q.strike.combo).sort((a, b) => a.t - b.t);
        let acc = 0, lastT = -Infinity;
        for (const q of steps) {
          const K = q.strike, T = q.t, B = S.actors[K.target];
          if ((A.do || []).some((g) => g.go && g.t > lastT && g.t <= T)) acc = 0; // a go lands on its own spot
          lastT = T;
          if (!B || !slopeOn(K) || K.step === false || K._fin) continue;
          const [ax0, ay0] = posBefore(A, T), gA = groundBefore(A, T), GA = groundEntry(S.plate, ax0, ay0, gA);
          const [bx, by] = posBefore(B, T), gB = groundBefore(B, T), GB = groundEntry(S.plate, bx, by, gB);
          if (!sloped(GA) && !sloped(GB)) continue;
          const mA13 = M13() ? resizeMul13(S, A, T) : 1, hsA = (x, y) => (A.s || scaleAt(S.plate, y, x, gA) * (A.scale || 1)) * (A.spec.height || 1) * mA13, hs0 = hsA(ax0, ay0); // M13: with its resize at T
          const inHand = (h) => { let p = h === 0 ? A.prop2 : A.prop; for (const r of A.do) { if (r.t > T) break; if (h === 0 && r.prop2 !== undefined) p = r.prop2; if (h !== 0 && r.prop !== undefined) p = r.prop; } return (typeof p === "string" ? p : p && p.type) || null; };
          const hb = aimHs(S, B, T, bx, by), fb = faceBefore(B, T), kn = knockAt(S, B, T), auto = K.pose === "auto";
          const hand = K.hand ?? (!M.WEAPON[inHand(1)] && M.WEAPON[inHand(0)] ? 0 : 1), type = K.weapon !== undefined ? K.weapon : inHand(hand);
          let Pb, Jb, lying, pt, P, x, y, pose, sp, b;
          for (let pass = 0; pass < 2; pass++) {
          try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
          Jb = aimJ(S, B, T, bx, by, fb, hb, kn && kn.J ? kn.J : joints(Pb)); lying = !!(Pb.rot || Pb.squashY) || Jb.head.c[1] > -30;
          const body = !lying && (K.weight || "heavy") !== "kill" && K.pt == null; pt = K.pt || (body ? "chest" : "head");
          const qb = bodyPt(Jb, pt); P = [bx + fb * qb[0] * hb + (kn ? kn.dx : 0) + slidesBefore(B, T, hb), by + qb[1] * hb + (M14() && kn && kn.dx && sloped(GB) ? lineDY(GB, bx, bx + kn.dx) : 0)]; // M14: a knockdown's push runs along the flight (up / down the treads)
          x = ax0 + acc; y = ay0 + lineDY(GA, ax0, x); pose = K.pose; sp = null; b = null;
          let err = 0;
          if (auto) { // search the spots along the line between here and 22 units short of its feet: at each the blow for that height,
            // and how far its striking point lands from the ideal contact (≈ 9 units into the head / chest); the nearest wins
            const x0 = x, s0 = Math.sign(P[0] - x0) || faceBefore(A, T), xEnd = bx - s0 * 22 * hsA(bx, by);
            let best = null;
            for (let i = 0; i <= 30; i++) {
              const cx = x0 + ((xEnd - x0) * i) / 30; if ((xEnd - x0) * s0 < 0 && i) break; // already closer than the limit: stay
              const cy = ay0 + lineDY(GA, ax0, cx), hs = hsA(cx, cy), side = Math.sign(P[0] - cx) || s0, hY = (P[1] - cy) / hs;
              const bb = M.pickBlow(type, hY, { lying, hand }); if (!bb) break;
              const f = lying ? { pose: bb.pose, sp: bb.sp } : fitBlow(bb.pose, bb.sp, hY, bb.fam);
              let drop = 0; try { const J1 = joints(POSE[f.pose]()), J2 = aimJ(S, A, T, cx, cy, side, hs, J1); drop = J2.hip[1] - J1.hip[1]; } catch (e) { drop = 0; } // motion 6: lowered onto its treads
              const e = Math.hypot(cx + side * f.sp[0] * hs - (P[0] + side * 9 * hs), cy + (f.sp[1] + drop) * hs - P[1]) / hs + Math.abs(cx - x0) / hs * 0.02; // a hair for each unit walked
              if (!best || e < best.e) best = { e, x: cx, y: cy, b: bb, pose: f.pose, sp: f.sp };
            }
            if (best) { x = best.x; y = best.y; b = best.b; pose = best.pose; sp = best.sp; err = best.e; }
          }
          for (let k = 0; k < 4 && !auto; k++) {
            const hs = hsA(x, y), side = Math.sign(P[0] - x) || faceBefore(A, T);
            let nx;
            { // a written blow: its furthest hand / foot / weapon end meets the body (the old step-in rule, along the line)
              let PP; try { PP = poseOf(K.pose); } catch (e) { PP = null; } if (!PP) break;
              const J = joints(PP), xs = [...J.hand, ...J.foot].map((p) => p[0]), rt = PP.reachTip ?? K.tool;
              if (rt != null) xs.push(H.toolTip(J, rt, K.hand ?? 1)[0]);
              nx = bx - side * (Math.max(...xs) * hs + 2 * hb);
            }
            if ((bx - nx) * side < 22 * hs) nx = bx - side * 22 * hs; // never onto its feet
            x = nx; y = ay0 + lineDY(GA, ax0, nx);
          }
          // a dead one standing treads ABOVE, its head over the highest blow of the weapon: it lunges DOWN at the one below just before
          // the blow (z_reach_down: its head drops into reach), and the blow is placed again
          const hsE = hsA(x, y);
          if (pass || !auto || !b || lying || !sp || err < 8 || B.spec.kind !== "zombie" || (P[1] - y) / hsE > sp[1] - 4 || (B.do || []).some((r) => (r.pose || r.go || r.down) && r.t > T - 0.7 && r.t <= T)) break;
          { const was = poseBefore(B, T - 0.43); (B.do ||= []).push({ t: +(T - 0.42).toFixed(3), pose: "z_reach_down", blend: 0.28 });
            if ((K.weight || "heavy") !== "kill" && !B.do.some((r) => r.pose && r.t > T)) B.do.push({ t: +(T + 0.75).toFixed(3), pose: was, blend: 0.4 }); // a body blow: it straightens again
            B.do.sort((a, b2) => a.t - b2.t); }
          }
          if (auto && !b) continue;
          const W = strikeW(K.weight, K.tempo), side = Math.sign(P[0] - x) || faceBefore(A, T), wind = auto ? (K.wind === undefined ? b.wind : K.wind) : K.wind;
          const dx = x - (ax0 + acc), t0 = T - W.swing - (wind ? W.wind * 0.5 : 0.14), add = [];
          if (side !== faceBefore(A, T)) add.push({ t: T - W.swing - (wind ? W.wind : 0) - 0.06, face: side });
          if (Math.abs(dx) > 2) { add.push({ t: t0, slide: { d: Math.abs(dx) / hs0, dir: Math.sign(dx), dur: Math.max(0.08, T - t0), along: true } }); acc += dx; }
          q.strike = { ...K, pose, pt, step: false, vary: false, _f2: true, hit: { along: true, ...(K.hit || {}) },
            ...(auto ? { _auto: true, _sp: sp, ...(K.wind === undefined ? { wind: b.wind } : {}), ...(b.tool && K.tool === undefined ? { tool: b.tool } : {}), ...(b.ground ? { ground: true } : {}),
              ...(K.smear === undefined && b.tool ? { smear: { hand: b.fam === "knife" ? hand : 1, tip: b.tool } } : {}) } : {}) };
          if (add.length) A.do = [...A.do, ...add].sort((a, b2) => a.t - b2.t);
        }
      }
    }
    // a slide marked `along` keeps the body on its ground line (actorState, after the slides: y follows the line's height at the new x)
    F.along = (A, st, x0, plate) => {
      if (!st.slides || st.x === x0 || !st.slides.some((q) => q.along)) return;
      const G = groundEntry(plate, x0, st.y, st.ground);
      st.y += lineDY(G, x0, st.x);
    };
    // ---- item 5: tumble / fall_off with `rest` (or motion 11): a tumble with no `to` rolls DOWN its flight (`treads`, default 3) and
    // ends lying on the treads; the end of a tumble / fall_off onto a flight takes the stair rest (not the rigid tip)
    function tumbleTo(S, A, s) {
      const D = s.tumble; if (!D || D.to || !(D.rest != null ? D.rest !== false : M11())) return;
      const [x0, y0] = posBefore(A, s.t), G = groundEntry(S.plate, x0, y0, groundBefore(A, s.t)); if (!G || !G.line || G.line.length < 2) return;
      const pts = G.line, low = pts[0][1] >= pts[pts.length - 1][1] ? 0 : pts.length - 1, n = Math.max(1, G.steps || 10), len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
      let rem = (D.treads ?? 3) * len / n, i = pts.reduce((bi, p, j) => (Math.hypot(p[0] - x0, p[1] - y0) < Math.hypot(pts[bi][0] - x0, pts[bi][1] - y0) ? j : bi), 0);
      let cur = [x0, y0 + (polyLineY(pts, x0) - y0) * (flatX(G) ? 0 : 1)]; const dirI = low > i ? 1 : -1;
      while (rem > 0 && i !== low) { const nx = pts[i + dirI], d = Math.hypot(nx[0] - cur[0], nx[1] - cur[1]); if (d >= rem) { cur = [cur[0] + (nx[0] - cur[0]) * rem / d, cur[1] + (nx[1] - cur[1]) * rem / d]; rem = 0; break; } rem -= d; cur = nx.slice(); i += dirI; }
      s.tumble = { ...D, to: [Math.round(cur[0]), Math.round(cur[1])], rest: D.rest ?? "style" };
    }
    F.pre = (S) => {
      for (const A of S.list) for (const s of A.do || []) if (s.tumble && typeof s.tumble === "object") tumbleTo(S, A, s);
      slopeStrikes(S);
    };
    // ---- item 4: REST SHAPES. A kill fall with `rest` ("style" | "mixed" | a rest pose name | { against: x }) ends in the rest shape
    // its style gives (rig H2.F2.REST: on the back / face down / curled / folded over the knees …), head ahead when the blow drives it
    // forward, behind when back, a seeded variation per body; `against: x` = driven back to the wall at stage x, slumped against it
    F.restOn = (D) => (D.rest != null ? D.rest !== false : M11() && !D.alive);
    F.hit = (S, A, H0, T, push, down) => {
      const R = down && (typeof down === "object" ? down.rest : undefined), rest = H0.rest !== undefined ? H0.rest : R;
      const against = rest && typeof rest === "object" && rest.against != null ? rest.against : null;
      if (!H0.along && rest == null && !(M11() && down)) return null;
      const out = { push, along: !!H0.along };
      if (down && (rest != null ? rest !== false : M11())) {
        const f = faceBefore(A, T), dir = H0.dir || -f;
        out.D = { rest: rest ?? "style", restAhead: Math.sign(dir) === f };
        if (against != null) { // driven back onto the wall: the back (≈ 9 units behind the root) on it, then slumped down it
          const [x0, y0] = posBefore(A, T), hb = (A.s || scaleAt(S.plate, y0, x0, groundBefore(A, T)) * (A.scale || 1)) * (A.spec.height || 1);
          const want = against + f * 9 * hb; out.push = Math.abs(want - x0) / hb; out.dir = Math.sign(want - x0) || -f;
          out.D.style = "wall_slump"; out.D.restAhead = false; out.D.rest = "slump_wall";
        }
      }
      return out;
    };
    DOWN.wall_slump = [["hit_chest", 0.1], [{ lean: -30, bob: 10, ht: -12, legs: [{ a: 24, k: 30 }, { a: -10, k: 24 }], arms: [{ a: 40, e: 40 }, { a: 20, e: 50 }] }, 0.32],
      [{ lean: -22, bob: 30, ht: 14, legs: [{ ik: [30, -1], bend: "up" }, { ik: [20, -1], bend: "up" }], arms: [{ a: 16, e: 20 }, { a: -4, e: 14 }] }, 0.6], ["slump_wall", 0.9]];
    LOW_SKIP.wall_slump = 1;
    const vOf = (key) => (hash(key) % 1000) / 1000;
    function restKey(style, rest, ahead, v) {
      const T = RIG() && RIG().REST, R = T && T[style];
      // H2-E036 fix pass (motion 13 syntax, 2026-11-16): `rest: "rest_curl~v3"` pins the rest variant (0–5) — the same body keeps the same
      // shape across cuts (the variant is otherwise hashed from the shot id). Only shots that write the suffix are touched.
      const pin = typeof rest === "string" ? /^((?:rest_|slump_)\w+)~v([0-5])$/.exec(rest) : null;
      if (pin && POSE[pin[1]]) { const pn = `${pin[1]}~v${pin[2]}`; if (!POSE[pn]) POSE[pn] = () => POSE[pin[1]]((+pin[2] + 0.5) / 6);
        const base = DOWN[style] ? style : "fold", k = `${base}~${pn}`;
        if (!DOWN[k]) { const K0 = DOWN[base]; DOWN[k] = K0.length ? [...K0.slice(0, -1), [pn, K0[K0.length - 1][1]]] : [[pn, 0.3]]; if (LOW_SKIP[base]) LOW_SKIP[k] = LOW_SKIP[base]; }
        return k; }
      let name = typeof rest === "string" && /^(rest_|slump_)/.test(rest) && POSE[rest] ? rest : null;
      if (!name) { if (!R) return style;
        const L = ahead === true && R[1] ? R[1] : ahead === false && R[0] ? R[0] : R[0] && R[1] ? (v < 0.5 ? R[0] : R[1]) : R[0] || R[1];
        name = L[Math.floor(((v * 7.31) % 1) * L.length)]; }
      const vq = Math.floor(((v * 13.7) % 1) * 6), pn = `${name}~v${vq}`;
      if (!POSE[pn]) POSE[pn] = () => POSE[name]((vq + 0.5) / 6);
      const base = DOWN[style] ? style : "fold", k = `${base}~${pn}`;
      if (!DOWN[k]) { const K0 = DOWN[base]; DOWN[k] = K0.length ? [...K0.slice(0, -1), [pn, K0[K0.length - 1][1]]] : [[pn, 0.3]]; if (LOW_SKIP[base]) LOW_SKIP[k] = LOW_SKIP[base]; }
      return k;
    }
    // the down style an actor's fall is drawn with (actorJoints, 2F hook): the style itself unless the fall has a rest
    F.downStyle = (A, D) => {
      const s = D.style || "fold";
      if (D.alive || !F.restOn(D)) return s;
      if (A._r2F && A._r2F.t0 === D.t0 && A._r2F.s === s) return A._r2F.k;
      const k = restKey(s, D.rest ?? "style", D.restAhead, vOf(`${CUR ? CUR.seed ?? CUR.shot.id : ""}|${A.key}|${Math.round((D.t0 || 0) * 1000)}`));
      A._r2F = { t0: D.t0, s, k };
      return k;
    };
    // crowd `rest: "mixed"` (or a rest name): its kill waves and its `lie` members rest in mixed shapes (crowd hooks)
    F.crowdStyle = (C, m, K) => { if (!K._r2F) K._r2F = restKey(K.style || "fold", C.rest, undefined, vOf(`${C.seed ?? ""}|${m.ph}|${K.t}`)); return K._r2F; };
    const LIE_MIX = ["rest_back", "rest_curl", "rest_front_reach", "rest_back_knee", "rest_front_leg", "rest_back_arms"];
    F.crowdLie = (C, m) => { const v = vOf(`${C.seed ?? ""}|lie|${m.ph}`), name = typeof C.rest === "string" && POSE[C.rest] ? C.rest : LIE_MIX[Math.floor(v * LIE_MIX.length) % LIE_MIX.length]; return POSE[name](((v * 13.7) % 1)); };
    // ---- item 5: the rest on a STEEP / curved flight: across ONE tread (flat), kept inside the flight's band (its poly, else centred on the
    // line); a gentler flight keeps the bent-along-the-noses rest (stairRestFall)
    function segAt(G, X, Y) { let best = null, bd = 1e9; const P = G.line; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(a[0] + u * dx - X, a[1] + u * dy - Y); if (d < bd) { bd = d; best = [a, b]; } } return best; }
    const monoX = (P) => { let s = 0; for (let i = 1; i < P.length; i++) { const d = Math.sign(P[i][0] - P[i - 1][0]); if (d && s && d !== s) return false; if (d) s = d; } return true; };
    function polyRow(poly, y) { const xs = []; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y)) xs.push(xi + ((xj - xi) * (y - yi)) / (yj - yi)); } return xs.length >= 2 ? [Math.min(...xs), Math.max(...xs)] : null; }
    F.stairRest = (Jd, Jend, tau, dur, X, Y, f, hs, plate, gid) => {
      if (!plate || !lyingJ(Jend)) return null;
      const G = stairGround(plate, X, Y, gid); if (!G) return null;
      const sg = segAt(G, X, Y), steep = !monoX(G.line) || (sg && Math.abs(sg[1][0] - sg[0][0]) < 0.8 * Math.abs(sg[1][1] - sg[0][1]));
      if (!steep) { F.strictRail = true; try { return stairRestFall(Jd, Jend, tau, dur, X, Y, f, hs, plate, gid); } finally { F.strictRail = false; } }
      const w = dur === 0 ? 1 : smooth(clamp((tau - 0.35 * (dur || 0.9)) / (0.65 * (dur || 0.9)), 0, 1));
      if (w <= 0) return Jd;
      const pts = [Jend.head.c, Jend.hip, ...Jend.foot, ...Jend.hand, ...Jend.knee], xs = pts.map((p) => X + f * p[0] * hs);
      const lo = Math.min(...xs) - 9 * hs, hi = Math.max(...xs) + 9 * hs; // the head's rim
      let band = G.poly ? polyRow(G.poly, Y - 4 * hs) : null;
      if (!band) { const lx = sg ? (sg[0][0] + sg[1][0]) / 2 : X; band = [lx - (hi - lo) / 2 - 6, lx + (hi - lo) / 2 + 6]; }
      let dx = 0; if (hi - lo >= band[1] - band[0] - 8) dx = (band[0] + band[1]) / 2 - (lo + hi) / 2; else if (lo < band[0] + 4) dx = band[0] + 4 - lo; else if (hi > band[1] - 4) dx = band[1] - 4 - hi;
      const u = dx / (f * hs), sh = (p) => [p[0] + u, p[1]], R = { ...Jend, hip: sh(Jend.hip), neck: sh(Jend.neck), sh: sh(Jend.sh), head: { ...Jend.head, c: sh(Jend.head.c) } };
      for (const k of ["knee", "foot", "toe", "elbow", "hand"]) R[k] = Jend[k].map(sh);
      R.air = true;
      return w >= 1 ? R : blendJ(Jd, R, w);
    };
    return F;
  })();
  // ---- H2-E033 engine pass 2F END
  function addStrikes(S) {
    const st = S.shot.stage;
    let made = 0;
    const addObj = (o) => { const g = el("g", {}, S.front); o._stage = S; S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}hit${made++}`), sortable: false }); };
    const hold = (A, T, W) => { (A.holds ||= []).push([T, W.hold, W.catch]); A.holds.sort((a, b) => a[0] - b[0]); };
    aimGunfire(S);
    // 0) combos → one strike per hit
    for (const A of S.list) {
      const extra = [];
      for (const s of A.do || []) {
        if (!s.combo) continue;
        const C = s.combo, hits = C.hits || [];
        let T = s.t;
        hits.forEach((h, i) => {
          const H = typeof h === "string" ? { pose: h } : h, last = i === hits.length - 1;
          if (i) T += H.gap ?? C.gap ?? 0.3;
          extra.push({ t: T, strike: { target: C.target, pt: C.pt, smear: C.smear, ...(C.tempo ? { tempo: C.tempo } : {}), ...H, weight: H.weight || (last ? C.weight || "heavy" : C.each || "light"),
            down: last ? C.down : false, recover: last ? C.recover : false } });
        });
      }
      if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
    }
    // 1) attackers: wind-up, swing, recover; the victim gets its hit
    for (const A of S.list) {
      const extra = [];
      let shifted = 0, lastT = -Infinity; // px this attacker has already stepped in (a combo closes the distance once)
      let pT = -Infinity, pW = null; // motion 10: this fighter's last blow (a slower level's wind-up never starts inside it)
      for (const s of A.do || []) {
        if (!s.strike) continue;
        let K = s.strike; const T = s.t;
        if (M14()) K = s.strike = kick14(S, A, T, K, pT); // M14: a written kick at a dead one knocks it down (hit.getup) from its chamber
        let W = vTiming(S, A, T, K, strikeW(K.weight, K.tempo)); // let: a ground blow may default its fall (flat)
        if (A._lv && pW && K.wind) { const room = T - pT - pW.hold - W.swing - 0.03; if (W.wind > room) { const w2 = Math.max(0.06, room); W = { ...W, wind: w2, windBlend: Math.min(W.windBlend, w2) }; } }
        // H2-E023 2026-11-02: a `go` between two strikes lands on its own absolute spot — the earlier step-ins no longer offset it
        if ((A.do || []).some((g) => g.go && g.t > lastT && g.t <= T)) shifted = 0;
        lastT = T;
        const B = K.target && S.actors[K.target];
        if (M8() && K._fin && B) { // the set-up blow that fits now (none: dropped), eased in / out to the chest
          const kq = (A.do || []).find((r) => r.strike && r.strike._afterFin && r.strike.target === K.target && r.t > T), kp = kq && (() => { try { return poseOf(kq.strike.pose); } catch (e) { return null; } })();
          const strictFin = !!(kp && kp.cqb) || !!K._held, fb = finBlow(S, A, B, T, shifted, strictFin, !!K._miss); if (!fb) { s.strike = null; continue; }
          K = { ...K, pose: fb[0], wind: fb[1] || undefined, step: false, ...(fb[3] && M10() ? { tool: fb[3] } : {}) }; s.strike = K;
          if (M14() && KICK14[fb[0]] && K.hit && K.hit.push) { K = { ...K, hit: { ...K.hit, push: 18, pose: "hit_gut" } }; s.strike = K; } // M14: the set-up kick drives it back a step (folded), the kill steps in // motion 10: the long weapon's end is the striking point
          if (Math.abs(fb[2]) > 0.5) { const sd = Math.sign(spotBefore(B, T).x - (spotBefore(A, T).x + shifted)) || faceBefore(A, T), hsf = hsStrike(S, A, T), t0 = T - W.swing - (K.wind ? W.wind * 0.5 : 0.14);
            extra.push({ t: t0, slide: { d: Math.abs(fb[2]), dir: sd * Math.sign(fb[2]), dur: T - t0, ...(strictFin ? {} : { _si: T }) } });
            if (strictFin) extra.push({ t: T + W.hold + 0.02, slide: { d: Math.abs(fb[2]), dir: -sd * Math.sign(fb[2]), dur: 0.16 } }); // back out to the held spot
            else shifted += sd * Math.sign(fb[2]) * Math.abs(fb[2]) * hsf; }
        }
        pT = T; pW = W;
        // step in (owner review 2026-10-31: a kick landed short of the head): the blow's reach is read off its pose — the
        // furthest hand / foot toward the target — and the attacker slides in during the wind-up / swing until that hand or foot
        // meets the target's body. `step: false` keeps the planned spot.
        let PGK = null; try { PGK = K.pose ? poseOf(K.pose) : null; } catch (e) { PGK = null; }
        const groundBlow = B && PGK && K.step !== false && (K.ground === true || (K.ground !== false && (PGK.ground || (M7() && targetLow(B, T)))));
        if (groundBlow) { // ground-fight kit: the striking point (blade / tool end / foot, the lowest-forward one) lands ON the head
          const sa = spotBefore(A, T), xa = sa.x + shifted, sb = spotBefore(B, T), hs = hsStrike(S, A, T), hb = hsStrike(S, B, T);
          let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
          const kn26 = S._m26 ? knockAt(S, B, T) : null; // motion 26: a body knocked down by a planned blow (a trip) is found where it lies
          const Jb = kn26 && kn26.J ? (kn26.J.head.c[1] > -50 ? joints(POSE.lie_back()) : kn26.J) : joints(Pb), q = bodyPt(Jb, K.pt || "head"), xHead = sb.x + sb.f * q[0] * hb + (kn26 ? (kn26.dx || 0) + slidesBefore(B, T, hb) : 0); // (head nearly down: where it will lie)
          if (kn26 && kn26.J && !Pb.rot && !Pb.squashY && Jb.head.c[1] > -30) { K = { ...K, hit: { lean: 0, ht: 0, push: 0, ...(K.hit || {}) } }; if (K.down === undefined) K.down = "still"; }
          // a body lying across the screen: the attacker takes the HEAD end (the side away from its body), wherever it stood
          const bodyDir = Math.abs(Jb.head.c[0] - Jb.hip[0]) > 25 ? Math.sign(sb.f * (Jb.hip[0] - Jb.head.c[0])) : 0;
          const Ja = joints(PGK), hi = K.hand ?? (PGK.cqb && PGK.cqb.hand) ?? 1;
          const low = [...Ja.hand, ...Ja.foot].filter((p) => p[1] > -26).sort((a, b) => b[0] - a[0]);
          const sp = PGK.reachTip != null ? H.toolTip(Ja, PGK.reachTip, hi) : K.tool ? H.toolTip(Ja, K.tool, hi) : low[0] || Ja.hand[1];
          // motion 26: a long weapon (its end > 75 units out: staff, fork, pole) thrusts along the body from the side it stands on — no walk round the head
          const side = kn26 && sp[0] > 75 ? Math.sign(xHead - xa) || sa.f : bodyDir ? bodyDir : Math.sign(xHead - xa) || sa.f;
          const want = xHead - side * (sp[0] + (kn26 && kn26.J ? 5 : 0)) * hs, dx = want - xa, t0 = T - W.swing - (K.wind ? W.wind * 0.5 : 0.14); // motion 26: a knocked-down body — a step clear of its head
          if (side !== sa.f) extra.push({ t: T - W.swing - (K.wind ? W.wind : 0) - 0.06, face: side });
          if (Math.abs(dx) > 2) { extra.push({ t: t0, slide: { d: Math.abs(dx) / hs, dir: Math.sign(dx), dur: T - t0, _si: T } }); shifted += dx; }
          if (Pb.squashY) { K = { ...K, hit: { lean: 0, ht: 0, push: 0, ...(K.hit || {}) } }; if (K.down === undefined) K.down = "still"; } // lying along the depth
          else if (Pb.rot) { // a body already on the floor: the blow drives the head DOWN (no throw back, no slide), then it goes still where it lies
            K = { ...K, hit: { lean: Pb.rot > 0 ? 6 : 0, ht: Pb.rot > 0 ? 10 : 0, push: 0, ...(K.hit || {}) } };
            if (K.down === undefined) K.down = Pb.rot > 0 ? "flat" : "flat_back";
          }
        } else if (B && (K._auto || K._place33) && K._sp && K.step !== false) { // motion 33: a named weapon blow is placed the same way // fight matrix: the weapon's end on the head (a crouching one's head is well ahead of its feet)
          const sa = spotBefore(A, T), xa = sa.x + shifted, sb = spotBefore(B, T), hs = hsStrike(S, A, T), hb = hsStrike(S, B, T);
          let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
          const xb13 = M13() ? posBefore(B, T)[0] : sb.x; // M13: where it IS at the blow (a run in progress stops there), not where its run ends
          const kn = knockAt(S, B, T), qh = bodyPt(kn && kn.J ? kn.J : joints(Pb), K.pt || "head"), xHead = xb13 + sb.f * qh[0] * hb + (kn ? kn.dx : 0) + slidesBefore(B, T, hb), side = Math.sign(xHead - xa) || sa.f;
          // the point ≈ 9 units INTO the head: the kill recoil throws the head back onto it (the rule of every placed blow)
          let want = xHead - side * ((K._sp[0] - 9) * hs), dx = want - xa;
          const t0 = T - W.swing - (K.wind ? W.wind * 0.5 : 0.14);
          // M13 (E036 F13 sh_s4_030_2: a halligan jab at a dead one 20 units away slid You 42 units = 123 px BACK in 0.19 s, a jump):
          // the step only closes the gap — at most a half step (6 units) back when the blow is long for the distance, never in past
          // 18 units from its feet (resolveAutoBlows already prefers the blows that fit the distance)
          let tB13 = t0; // M13: a step back starts with the wind-up (a half step out, not a jump in the swing's 2–3 frames)
          if (M13()) { if (dx * side < 0) { dx = -side * Math.min(Math.abs(dx), BACK13_STEP * hs); tB13 = T - Math.max(W.swing + (K.wind ? W.wind : 0.2), 0.28); } else { const room = Math.max(0, Math.abs(xb13 + (M14() && kn ? kn.dx : 0) - xa) - 18 * hb); dx = side * Math.min(Math.abs(dx), room); } want = xa + dx; }
          if (side !== sa.f) extra.push({ t: T - W.swing - (K.wind ? W.wind : 0) - 0.06, face: side });
          if (Math.abs(dx) > 2) { extra.push({ t: tB13, slide: { d: Math.abs(dx) / hs, dir: Math.sign(dx), dur: T - tB13, _si: T } }); shifted += dx; }
        } else if (B && K.pose && K.step !== false) {
          const xa = spotBefore(A, T).x + shifted, xb = spotBefore(B, T).x + ((M8() && K._afterFin) || S.m54 ? ((knockAt(S, B, T) || {}).dx || 0) + (S.m54 ? slidesLive54(B, T, hsStrike(S, B, T)) : 0) : 0) /* motion 54 (99zo_e041F_pole.js): every written blow steps in to where earlier knock-backs left it */, side = Math.sign(xb - xa) || 1, fs = side * faceBefore(A, T); // motion 8: where a set-up blow pushed it
          const RP = M8() && K._varied && !K._noAlign ? K._varied : K.pose; // motion 8: a varied blow steps in as the written one, then _dx eases it
          const J = joints(poseOf(RP)), xs = [...J.hand, ...J.foot].map((q) => q[0] * fs);
          // H2-E023 (2026-10-31): a pose with `reachTip` (the staff_* poses) also reaches with the held tool's end, that many units
          // along the prop forearm past the fist (− = the back end)
          // H2-E026: a sword pose reaches along its blade (H.toolTip; the old forearm rule for every other tool)
          { const rt = poseOf(RP).reachTip; if (rt != null) xs.push(H.toolTip(J, rt, K.hand)[0] * fs); else if (K.tool) xs.push(H.toolTip(J, K.tool, K.hand ?? 1)[0] * fs); } // H2-E029 CQB kit: K.hand = the striking hand's blade; fight matrix: `tool` = the weapon's end
          const hs = hsStrike(S, A, T), hb = hsStrike(S, B, T);
          const need = Math.max(...xs) * hs + 2 * hb + (K._sh40 || 0) * hs /* motion 40: a riot shield in hand 0 reaches ≈ 12 past the fist */ - (K.clash && H2_E026SW ? H2_E026SW.clashBack(B, T, K.pose) * hb : 0) - (K._fin ? 3 * hb : 0), gap = Math.abs(xb - xa); // H2-E026: a clash stops at the other blade; motion 8: a set-up kick lands IN the body
          if (gap - need > 4) {
            const t0 = T - W.swing - (K.wind ? W.wind * 0.5 : 0.14);
            extra.push({ t: t0, slide: { d: (gap - need) / hs, dir: side, dur: T - t0, _si: T } }); // _si: a step-in for the blow at T (motion 50 folds a long one into the go before it)
            shifted += side * (gap - need);
          }
        }
        if (M8() && B && K._varied && K._varied !== K.pose && !groundBlow && !K._noAlign && !K._place33) { // (motion 33: placed by its own point) // motion 8: a varied blow lands where the written one did
          const sa = spotBefore(A, T), sb = spotBefore(B, T), xa1 = sa.x + shifted, f = Math.sign(sb.x - xa1) || sa.f, ya = posBefore(A, T)[1], yb = posBefore(B, T)[1];
          const hsx = hsStrike(S, A, T), hb = hsStrike(S, B, T);
          let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
          const kn = knockAt(S, B, T), q = bodyPt(kn && kn.J ? kn.J : joints(Pb), K.pt || "head"), hx = ((sb.x + sb.f * q[0] * hb + (kn ? kn.dx : 0)) - xa1) * f / hsx, hy = ((yb + q[1] * hb) - ya) / hsx;
          // as reach-check measures it: the nearest of the hands, feet and the weapon's end to the struck point; the variant is eased
          // (± 16 units) to land at least as well as the written blow, else the written blow stays
          const pts = (pz) => { const P = poseOf(pz), J = joints(P), ch = K.hand ?? (P.cqb && P.cqb.hand != null ? P.cqb.hand : null);
            if (ch != null && H.CQB) { const held = ch === 0 ? A.prop2 : A.prop, ty = held && (typeof held === "string" ? held : held.type), ln = ty === "combat_knife" || ty === "kunai" /* H2-E034 A */ ? H.CQB.knifeLen(typeof held === "object" ? held : {}) : P.reachTip ?? K._len; return [J.hand[ch], ...(ln ? [H.toolTip(J, ln, ch)] : [])]; } // the CQB kit: that hand and its blade
            const o = [...J.hand, ...J.foot]; const rt = P.reachTip ?? K._len; if (rt) o.push(H.toolTip(J, rt, K.hand)); return o; };
          // the written blow's contact = its point nearest the struck point; the variant's point nearest THAT point is put on it (an
          // error in where the head will be moves both alike); more than 5 units off in height, or 16 across: the written blow
          const L0 = pts(K._varied), L1 = pts(K.pose), dh = (p) => Math.hypot(p[0] - hx, p[1] - hy);
          const p0 = L0.reduce((m, p) => (dh(p) < dh(m) ? p : m), L0[0]), p1 = L1.reduce((m, p) => (Math.hypot(p[0] - p0[0], p[1] - p0[1]) < Math.hypot(m[0] - p0[0], m[1] - p0[1]) ? p : m), L1[0]);
          let dx = p0[0] - p1[0];
          const nearAt = (L, x) => Math.min(...L.map((p) => Math.hypot(p[0] + x - hx, p[1] - hy)));
          if (Math.abs(p0[1] - p1[1]) > 5 || Math.abs(dx) > 16 || nearAt(L1, dx) > nearAt(L0, 0) + (K.step === false ? 0.5 : 2)) { K = { ...K, pose: K._varied, wind: K._wind0, _kind: undefined }; dx = 0; }
          if (Math.abs(dx) > 0.5) { const t0 = T - W.swing - 0.12; extra.push({ t: t0, slide: { d: Math.abs(dx), dir: f * Math.sign(dx), dur: T - t0 } }); shifted += f * Math.sign(dx) * Math.abs(dx) * hsx;
            // a held-spot blow (step: false: a stair, a doorway, a line held) eases back onto its spot in the recovery — otherwise the
            // eases add up blow after blow and the next held blows land short (H2-E018 stair fights, 2026-11-07)
            if (K.step === false && !K._fin) { const t1 = T + W.hold + W.follow; extra.push({ t: t1, slide: { d: Math.abs(dx), dir: -f * Math.sign(dx), dur: Math.max(0.12, W.recBlend || 0.2) } }); shifted -= f * Math.sign(dx) * Math.abs(dx) * hsx; } }
        }
        const before = poseBefore(A, T - W.swing - (K.wind ? W.wind : 0));
        if (M8() && K._fin && B) { const sd = Math.sign(spotBefore(B, T).x - (spotBefore(A, T).x + shifted)) || faceBefore(A, T); if (sd !== faceBefore(A, T)) extra.push({ t: T - W.swing - (K.wind ? W.wind : 0) - 0.08, face: sd }); } // a set-up blow turns to it first
        if (K.wind) extra.push({ t: T - W.swing - W.wind, pose: kickBar14(A, T, K.wind), blend: W.windBlend }); // M14: kickBar14
        if (M8() && K.wind && !K._fin) extra.push({ t: T - W.swing - W.wind, jolt: { lean: (vrnd(S, A, T, "jl") - 0.5) * 10, ht: (vrnd(S, A, T, "jh") - 0.5) * 8, dur: W.wind, in: Math.max(0.04, W.wind * 0.6) } }); // motion 8: each wind-up a little different (gone by the swing: the contact stays exact)
        if (K.pose) extra.push({ t: T - W.swing, pose: kickBar14(A, T, K.pose), blend: W.swing, ...(K.grip ? { grip: K.grip } : {}) });
        if (K.recover !== false) extra.push({ t: T + W.hold + W.follow, pose: K.recover || before, blend: W.recBlend, ...(K.grip ? { grip: null } : {}) });
        if (K.smear) addObj({ type: "trail", actor: A.key, hand: K.smear.hand ?? 1, foot: K.smear.foot, tip: K.smear.tip, at: T - W.swing - 0.02, until: T + 0.001, len: K.smear.len ?? 0.12 });
        // ground-fight kit: any blow at a body in one of the kit's floor poses (written by hand, without `ground`): driven down, goes flat
        if (B && !K.clash && !groundBlow) { const pb = poseBefore(B, T); if (typeof pb === "string" && GK_FLOOR.has(pb)) { const lh = lyingHit(B, T, K.weight === "kill"); K = { ...K, hit: { ...lh, ...(K.hit || {}) }, ...(K.down === undefined && lh.down ? { down: lh.down } : {}) }; } }
        // ground-fight kit: a blow at a standing dead one's LEGS (pt knee / knee2 / foot / ankle; `down: "legs"`, or by itself at
        // motion 7) cuts them from under it: it drops onto its hands, face down, and stays alive on the floor (a crawler, z_prone_reach)
        if (B && !K.clash && (K.down === "legs" || (K.down === undefined && M7() && /^(knee2?|foot2?|ankle|heel)$/.test(K.pt || "") && !targetLow(B, T)))) {
          K = { ...K, down: { style: "legs", alive: true, dur: 0.9 }, weight: K.weight === "kill" ? "heavy" : K.weight };
          const W2 = strikeW(K.weight, K.tempo), tEnd = T + W2.hold + 0.02 + 0.9 + 0.03;
          (B.do ||= []).push({ t: tEnd, down: null, pose: "z_prone_reach", blend: 0.05 });
          // it falls forward a body length: driven back as it drops so its head lands in front of the attacker, not under it
          const sa2 = spotBefore(A, T), sb2 = spotBefore(B, T), side2 = Math.sign(sb2.x - sa2.x) || sa2.f;
          const hs2 = hsStrike(S, A, T), hb2 = hsStrike(S, B, T);
          const headX = sb2.x - side2 * 84 * hb2, safe = sa2.x + shifted + side2 * 44 * hs2, need = (safe - headX) * side2;
          if (need > 0) B.do.push({ t: T + 0.04, slide: { d: need / hb2, dir: side2, dur: 0.7 } });
          B.do.sort((a, b) => a.t - b.t);
        }
        // motion 8: a kill's fall follows the blow (a chop crumples it, a swing spins it, a thrust drops it to its knees, a rising
        // blow throws it back), never the same fall twice running in the shot
        if (M8() && B && !K.clash && !groundBlow && K.down === undefined && (K.weight || "heavy") === "kill" && (K.pt || "head") === "head" && !(K.hit && K.hit.down !== undefined) && !targetLow(B, T)) {
          const pool = V_FALL[K._kind || (H.MATRIX ? H.MATRIX.blowKind(K.pose) : "thrust")] || ["back"];
          let fst = pool[Math.floor(vrnd(S, A, T, "fall") * pool.length)];
          if (fst === S._lastFall && pool.length > 1) fst = pool[(pool.indexOf(fst) + 1) % pool.length];
          S._lastFall = fst;
          K = { ...K, down: fst, ...(fst === "thrown" ? { hit: { push: 34, ...(K.hit || {}) } } : {}) };
        } else if (M8() && B && !K.clash && !groundBlow && typeof K.down === "string" && V_ALT[K.down] && (K.weight || "heavy") === "kill" && !K._keep36) { // (motion 36: a fall fixed for a later blow stays)
          // a fall written by hand: kept, unless it repeats the last kill's fall — then one of the same direction
          let fst = K.down;
          if (fst === S._lastFall) { const alt = V_ALT[fst]; fst = alt[1 + Math.floor(vrnd(S, A, T, "falt") * (alt.length - 1))]; K = { ...K, down: fst }; }
          S._lastFall = fst;
        }
        if (B && !K.clash && !K._miss) { // H2-E026: a clash (blade on blade) does not hit the body — H2_E026SW.post stages it; motion 10: a miss hits nothing
          const dir = Math.sign(spotBefore(B, T).x - spotBefore(A, T).x) || faceBefore(A, T);
          (B.do ||= []).push({ t: T, hit: { weight: K.weight || "heavy", pt: K.pt, down: K.down, dir, by: A.key, cam: K.cam, ...(K.tempo ? { tempo: K.tempo } : {}), ...(K.rest !== undefined ? { rest: K.rest } : {}), ...(M13() && K.flash !== undefined ? { flash13: K.flash } : {}), ...(M13() && K.hero ? { hero: true } : {}), ...(K.hit || {}) } }); // 2F hook: `rest`; M13: the strike's flash / hero
          B.do.sort((a, b) => a.t - b.t);
        }
        if (K.stop !== false && !K._miss) hold(A, T, W);
        // motion 10: an ORDINARY fighter's heavy blow / miss carries the body on past the contact (pulled off balance), then back
        if (A._lv && A._lv.over && B && !K.clash && !groundBlow && (K._miss || (K.weight || "heavy") !== "light"))
          extra.push({ t: T + (K._miss ? 0.01 : W.hold), jolt: { lean: K._miss ? 15 : 8, ht: K._miss ? 4 : 2, dur: K._miss ? 0.5 : 0.38, in: 0.1 } });
        // motion 8: now and then a half step back out of the blow (not before a held-spot blow, not when this actor fires later)
        const ordB = !!(A._lv && A._lv.over); // motion 10: an ORDINARY fighter backs off after every blow it has time for (fear, finding its feet), then goes in again
        if (M8() && B && K.step !== false && !groundBlow && !K.clash && !K._fin && vrnd(S, A, T, "bs") < (ordB ? 1 : 0.34)) {
          const nx = (A.do || []).find((r) => r.strike && r.t > T + 0.01), fires = S.objs.some((ob) => ob.o.type === "gunfire" && ob.o.actor === A.key && (ob.o.shots || []).some((x) => (typeof x === "number" ? x : x && x.t) > T));
          const walks = (A.do || []).some((g) => g.go && g.t > T - 0.05 && g.t < T + 1.0); // a walk soon after would swallow it
          const side = Math.sign(spotBefore(B, T).x - (spotBefore(A, T).x + shifted)) || faceBefore(A, T), NB = nx && nx.strike.target && S.actors[nx.strike.target];
          const sameSide = !NB || nx.t - T > 1.5 || Math.sign(spotBefore(NB, nx.t).x - (spotBefore(A, T).x + shifted)) === side; // never back toward the next one
          if (!fires && !walks && sameSide && (!nx || (nx.t - T > (ordB ? 0.9 : 0.55) && nx.strike.step !== false))) {
            const hs = hsStrike(S, A, T), bd = ordB ? 13 : 7;
            extra.push({ t: T + W.hold + W.follow * 0.5, slide: { d: bd, dir: -side, dur: ordB ? 0.4 : 0.28 } }); shifted -= side * bd * hs;
          }
        }
      }
      if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
    }
    // 2) victims: recoil on the contact frame, hit-stop, the fall, impact, camera
    for (const A of S.list) {
      const extra = [];
      for (const s of A.do || []) {
        if (!s.hit) continue;
        const H = s.hit, W = strikeW(H.weight, H.tempo), T = s.t, kind = H.kind || "melee";
        // the recoil is already full on the contact frame (it starts a hair before T), so the hit-stop holds the struck body
        extra.push({ t: T - 0.012, jolt: { lean: H.lean ?? W.lean, ht: H.ht ?? W.ht, dur: W.jdur, in: 0.01 } });
        const down = H.down !== undefined ? H.down : W.down;
        if (H.pose) { // snapped into the reaction; a body left standing comes back to what it was doing
          const back = poseBefore(A, T - 0.02);
          // after the hit-stop (the contact frame shows the blow landing, not a head already gone)
          extra.push({ t: T + 0.001, pose: H.pose, blend: 0.07 });
          if (!down) extra.push({ t: T + W.hold + 0.45, pose: back, blend: 0.4 });
        }
        // a knockdown (getup) drives the body back two stumbling steps as it sits down; a kill only rocks it
        const knock = down && H.getup != null && !H.lie;
        let push = H.push ?? (knock ? KNOCK_PUSH : W.push);
        const R2F = H2_E033F.hit(S, A, H, T, push, knock || H.getup != null ? null : down); // 2F hook: the push along a stair line, rest shapes, `against` a wall
        if (R2F) push = R2F.push;
        if (push) extra.push({ t: T, slide: { d: push, dir: (R2F && R2F.dir) || H.dir || -faceBefore(A, T), dur: knock ? 0.5 : 0.3, ...(R2F && R2F.along ? { along: true } : {}) } });
        if (down) { // getup: s sitting before it climbs back up (a body blow fells the dead; it does not kill them)
          const D = typeof down === "string" ? { style: down } : { ...down }, td = T + (H.stop === false ? 0.03 : W.hold) + 0.02;
          if (R2F && R2F.D) Object.assign(D, R2F.D); // 2F hook
          if (H.getup != null) D.alive = true;
          if (knock) D.style = "sit"; // `lie: true` keeps the old flat fall (and push) for a knockdown
          if (M13() && (D.style === "spin" || D.style === "knees") && runAt13(A, T)) D.skip13 = 1; // M13: a runner skips the upright first key
          extra.push({ t: td, down: D });
          if (H.getup != null) extra.push({ t: td + (D.dur ?? 0.9) + H.getup, rise: { dur: H.riseDur || 1.1 } });
        }
        if (H.stop !== false) { hold(A, T, W); for (const k of H.with || []) if (S.actors[k]) hold(S.actors[k], T, W); }
        // M13: a kill's burst sits on the head (kills are head blows) with a small white glow of its own (the blow's flash, local)
        const kill13 = M13() && kind !== "bullet" && (H.weight || "heavy") === "kill", glow13 = M13() && kind !== "bullet" && H.flash13 !== false && W.flash ? ((H.weight || "heavy") === "kill" ? 1 : 0.6) : 0;
        if (H.impact !== false) addObj(kind === "bullet" ? { type: "bullet_hit", actor: A.key, pt: H.pt || "chest", at: [T], kind: "body", size: W.impact * 0.8 } : { type: "impact", actor: A.key, pt: H.pt || (kill13 ? "head" : "chest"), at: T, size: W.impact, ...(glow13 ? { glow: glow13 } : {}) });
        if (H.fx !== false) {
          const fx = (st.fx ||= {}), dir = H.dir || -faceBefore(A, T);
          // the camera stays still on a blow (owner 2026-10-31: shake is kept for collapses and big world events — the fights
          // are a small part of a big story); `cam: true` on the strike / hit brings the impact shake + push-in back for one
          if (H.cam && W.shake) (fx.hitshake ||= []).push([T, W.shake, dir]);
          if (H.cam && W.punch) (fx.punch ||= []).push([T, 0.32, W.punch]);
          // no full-frame white flash for a bullet hit (H2-E025 owner review: a far body shot flashing the whole screen reads as a glitch)
          // M13 (E036 re-fight 2026-11-16, owner: every blow and round must read): no full-frame white on a blow — the flash is the
          // local glow above + the dry dust puff (killPuffs13); only a marked hero blow (`cam: true` / `hero: true`) adds a very faint,
          // very short frame tint (≤ 0.1, 0.05 s; a strike's numeric `flash` lowers it, `flash: false` drops it and the glow)
          if (M13()) { if ((H.cam || H.hero) && W.flash && kind !== "bullet" && H.flash13 !== false) (fx.flash ||= []).push([T, 0.05, "#fff", Math.min(0.1, typeof H.flash13 === "number" ? H.flash13 : 0.08)]); }
          else if (W.flash && kind !== "bullet") (fx.flash ||= []).push([T, 0.09, "#fff", W.flash]);
        }
      }
      // motion 7: a kill while it is still down from a knockdown cancels the climb back up that knockdown scheduled
      if (M7() && extra.length) { const k = extra.filter((q) => q.down && !q.down.alive).map((q) => q.t); if (k.length) { const t1 = Math.min(...k); for (let i = extra.length - 1; i >= 0; i--) if (extra[i].rise && extra[i].t > t1) extra.splice(i, 1); } }
      if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
    }
  }
