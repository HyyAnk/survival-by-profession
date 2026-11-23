  // ---- H2-E018 v13 FIGHT FIXES (2026-11-23, engine agent; the v13 weak-spot list `episodes/H2-E018_teacher_zombie/h2/v13_weakspots.md`).
  // No new motion level (37 / 38 belong to other passes): items 1 + 3 are OPT-IN (a new pose name / a new field, any level); the exact
  // fixes 2 + 4 touch only a case whose output was clearly broken and apply at cast / shot motion ≥ 36 (H2-E018's level) or with the
  // shot's `stage.fix18: true` — every episode rendered below 36 stays frame-identical. Guide: pipeline/h2/guide/fight-matrix.md "Bayonet thrusts", fight-variety.md "Motion 26" (pin hold /
  // fork fend), set-pieces.md "Occluder jolts", fights-combat.md "v13 small fixes". Two one-line calls in 30_shot_runtime.js mountShot:
  // FIX18.afterAuto(S) (after M33S.place, before addStrikes) and FIX18.afterStrikes(S) (right after addStrikes: tiny goes, pin holds).
  //  1. BAYONET THRUSTS (opt-in): a strike `pose: "bayo"` — or `pose: "auto"` while hand 1 holds a `carbine` / rifle with `bayonet: true` —
  //     is a bayonet thrust aimed and placed by the struck point like a motion-33 named blow: the rifle raised / lowered so the thrust is
  //     LEVEL or a little raised at a head across a bench / cabinet top (never the steep `aim_up`), the blade's point ≈ 9 units INTO the
  //     head / chest along the thrust; the attacker steps in (≤ 18 units from its feet) / back (≤ 24, the motion-13 caps) to that range,
  //     or with `step: false` (a held spot: a bench, a doorway) the arms and the rifle make the reach from where he stands. Poses
  //     `bayo_thrust~x..y..a..` / `bayo_wind~…` (made on first use; reach-check measures the blade by the `thrust` in the name). A body on
  //     the floor = a downward thrust. Written `aim` / `aim_up` + `tool` strikes stay as they were.
  //  2. PIN HOLD (exact fix, motion 26): the bearer of a `pin` follows the pinned body from where his landed thrust left him (the step-in /
  //     step back of the blow was dropped: a fork stepped back 24 units then walked 70 px INTO the body) and holds the LANDED blow's pose
  //     (it held the family's `staff_thrust`, not the fitted / auto blow that landed). A FORK FEND (pitchfork, tines-first frame) is
  //     placed by the drawn tines, not along the forearm (it landed ~7 units deep).
  //  3. OCCLUDER JOLTS (opt-in): a plate cut-out shakes / tilts a few px about its base — `stage.fg_fx: { <fg id>: { jolt: [[t, px, dur?
  //     (0.35)]], rock: [[t, deg, dur? (0.7)]], pivot?: [x, y] } }`, or the same keys on a `stage.fg` piece of the shot.
  //  4. Small fixes (exact): a `go` shorter than 20 px inside a blow's wind-up that left the striker facing AWAY at the contact keeps
  //     facing the target; a blow at a dead one in
  //     `z_on_top` (crouched over a body) is a standing blow placed from the attacker's own side (no walk round to the "head end" across
  //     the body under it); a `go` while `look_far` is held keeps the shading hand up during the walk.
  const FIX18 = (() => {
    const TAU = 2 * Math.PI, BAYO_TIP = [40.4, -1.2]; // rig.js PROPS.carbine `bayonet`: the blade's point in the gun frame
    const LONGGUN = new Set(["carbine", "rifle", "marksman", "shotgun", "ak", "smg"]);
    const typeOf = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    const heldObj = (A, h, T) => { let p = h === 0 ? A.prop2 : A.prop; for (const r of A.do || []) { if (r.t > T) break; if (h === 0 && r.prop2 !== undefined) p = r.prop2; if (h !== 0 && r.prop !== undefined) p = r.prop; } return p || null; };
    const bayoHeld = (A, T) => { const p = heldObj(A, 1, T); return p && typeof p === "object" && p.bayonet && LONGGUN.has(p.type) && (p.hand ?? 1) === 1 ? p : null; };
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    // ---- 1. bayonet poses: the rifle at the cheek / chest / hip (hand 1 at x, y), the gun angle a (deg, + = muzzle down) about it
    const LUNGE = [{ a: 24, k: 14 }, { a: -26, k: 4 }];
    function bayoPose(x, y, a, wind) {
      const P0 = POSE.aim(), low = y > -56;
      return { ...P0, lean: wind ? -2 : low ? 14 : 8, ht: wind ? 0 : low ? 10 : 4, bob: low ? 8 : 0, legs: wind ? P0.legs : low ? [{ a: 30, k: 34 }, { a: -24, k: 10 }] : LUNGE, arms: [P0.arms[0], { ik: [x, y], elbow: "down" }], aim: a };
    }
    const reg = (kind, x, y, a) => {
      const nm = `bayo_${kind}~x${x}y${y}a${a}`;
      if (!POSE[nm]) POSE[nm] = () => bayoPose(x, y, a, kind === "wind");
      return nm;
    };
    // a body on the floor: the rifle drives DOWN along the forearm (aim = the forearm's angle, `reachTip` 40.4 = the blade's point), so the
    // ground-fight step-in (the striking point ON the head) places it — no 18-unit cap at a body lying along the floor
    const foreAng = (x, y) => { const J = joints(bayoPose(x, y, 0, false)); return Math.atan2(J.hand[1][1] - J.elbow[1][1], J.hand[1][0] - J.elbow[1][0]) / D2R; };
    const regDown = (x, y) => {
      const nm = `bayo_down~x${x}y${y}`;
      if (!POSE[nm]) { const a = +foreAng(x, y).toFixed(1); POSE[nm] = () => ({ ...bayoPose(x, y, a, false), reachTip: BAYO_TIP[0] }); }
      return nm;
    };
    function solveDown(hy) {
      let best = null;
      for (let y = -66; y <= -30; y += 2) for (let x = 6; x <= 24; x += 2) {
        const J = joints(bayoPose(x, y, 0, false)), h = J.hand[1], e = J.elbow[1], a = Math.atan2(h[1] - e[1], h[0] - e[0]);
        if (a < 15 * D2R || a > 78 * D2R) continue;
        const ty = h[1] + BAYO_TIP[0] * Math.sin(a), err = Math.abs(ty - (hy + 1)) + Math.abs(x - 14) * 0.08;
        if (!best || err < best.err) best = { x, y, err };
      }
      return best;
    }
    if (!POSE.bayo) POSE.bayo = () => bayoPose(14, -80, 0, false); // the placeholder until the mount resolves it (a level thrust)
    if (!POSE.bayo_thrust) POSE.bayo_thrust = () => bayoPose(14, -80, 0, false);
    if (!POSE.bayo_wind) POSE.bayo_wind = () => bayoPose(2, -78, 0, true);
    // the head (or pt) of B at T in A's units: height above A's feet (− = up) and the horizontal distance (as motion 33's aimAt)
    function aimAt(S, A, B, T, pt) {
      const [ax, ay] = posBefore(A, T), [bx, by] = posBefore(B, T);
      const hs = M13() ? hsT13(S, A, T) : (A.s || scaleAt(S.plate, ay)) * (A.spec.height || 1), hb = M13() ? hsT13(S, B, T) : (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1);
      let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
      const kn = knockAt(S, B, T), Jb = kn && kn.J ? kn.J : joints(Pb);
      const lying = !!(Pb.rot || Pb.squashY) || Jb.head.c[1] > -30;
      const q = pt && pt !== "head" ? bodyPt(Jb, pt) : Jb.head.c;
      const xh = bx + faceBefore(B, T) * q[0] * hb + (kn ? kn.dx || 0 : 0) + slidesBefore(B, T, hb), xa = ax + slidesBefore(A, T, hs);
      return { y: ((by + q[1] * hb) - ay) / hs, lying, dist: Math.abs(xh - xa) / hs };
    }
    // solve the thrust for a struck point hy units above the feet; dist = the held distance (step: false) or null (he steps to range)
    function solve(hy, dist) {
      let x = 14, L = 31.4, a = 0, h = [x, 0], rel = 0;
      const yT = clamp(Math.round(hy + 3), -88, -44);
      for (let it = 0; it < 3; it++) {
        const J = joints(bayoPose(x, yT, 0, false)); h = J.hand[1];
        const dy = hy - h[1];
        L = clamp(Math.max(L, Math.abs(dy) / 0.92), 24, 40);
        const r = Math.hypot(L, BAYO_TIP[1]), phi = Math.atan2(-BAYO_TIP[1], L);
        a = clamp((Math.asin(clamp(dy / r, -1, 1)) + phi) / D2R, -32, 72);
        const ar = a * D2R; rel = h[0] + L * Math.cos(ar) - BAYO_TIP[1] * Math.sin(ar);
        if (dist == null) break;
        const miss = dist - rel; if (Math.abs(miss) < 0.6) break;
        const nx = clamp(x + miss, 2, 24); L = clamp(L + (miss - (nx - x)), 24, 40.4); x = nx;
      }
      return { x: Math.round(x), y: yT, a: Math.round(a), rel, L };
    }
    function bayonets(S) {
      for (const A of S.list) {
        for (const q of A.do || []) {
          const K = q.strike; if (!K || K.pose !== "bayo" || !K.target) continue;
          const B = S.actors[K.target], T = q.t;
          if (!B || !bayoHeld(A, T)) { (S._m26warn || []).push && S._m26warn && S._m26warn.push(`${A.key}: strike "bayo" at ${T} without a bayonet carbine in hand 1 — a level thrust`); continue; }
          const aim = aimAt(S, A, B, T, K.pt || "head"), held = K.step === false;
          if (aim.lying) { // a downward thrust at a body on the floor (placed by the ground step-in, or from the held spot)
            const d = solveDown(aim.y); if (!d) continue;
            const pose = regDown(d.x, d.y), { tool, hand, ...rest0 } = K;
            q.strike = { ...rest0, pose, ...(K.wind === false ? {} : { wind: K.wind && K.wind !== "low_ready" ? K.wind : reg("wind", Math.max(0, d.x - 10), Math.max(-70, d.y - 12), 30) }), ground: true, vary: false, _kind: "down", _bayo18: [+aim.y.toFixed(1), +aim.dist.toFixed(1), "floor"] };
            continue;
          }
          const sv = solve(aim.y, held ? aim.dist : null);
          const pose = reg("thrust", sv.x, sv.y, sv.a), wind = K.wind === false ? false : K.wind && K.wind !== "bayo_wind" && K.wind !== "low_ready" ? K.wind : reg("wind", Math.max(0, sv.x - 12), sv.y + 2, sv.a);
          const { tool, hand, ...rest } = K;
          q.strike = { ...rest, pose, ...(wind ? { wind } : {}), ground: false, vary: false, _kind: "thrust", _place33: true, _sp: [sv.rel + 9, aim.y], _bayo18: [+aim.y.toFixed(1), +aim.dist.toFixed(1), sv.a] };
        }
      }
    }
    // the mount pre hook: an `auto` blow with a bayonet carbine in hand 1 is a bayonet thrust (resolved after the auto blows)
    function markBayo(S) {
      for (const A of S.list) for (const q of A.do || []) {
        const K = q.strike; if (!K || K.pose !== "auto" || K.bayonet === false || !K.target) continue;
        const h = K.hand ?? 1; if (h !== 1 || K.weapon) continue;
        if (bayoHeld(A, q.t)) q.strike = { ...K, pose: "bayo", _bayoAuto: true };
      }
    }
    HOOKS.onMount("fix18_bayo", { pre: markBayo });
    // ---- 4a. a tiny go (< 20 px, no `face` written) that starts after the blow's turn to its target (inside the wind-up) left the striker
    // facing AWAY at the contact: that go keeps facing the target (only where the contact facing is wrong; runs after addStrikes)
    function tinyGo(S) {
      for (const A of S.list) {
        const L = A.do || [];
        for (const s of L) {
          const K = s.strike, B = K && K.target && S.actors[K.target]; if (!B || K.clash) continue;
          const T = s.t, side = Math.sign(posBefore(B, T)[0] - posBefore(A, T)[0]); if (!side || faceBefore(A, T) === side) continue;
          let gi = -1; for (let i = 0; i < L.length; i++) { const r = L[i]; if (r.t > T) break; if (r.face !== undefined) gi = -1; if (r.go && r.go.to) gi = r.go.face !== undefined ? -1 : i; }
          if (gi < 0) continue;
          const g = L[gi], dx = g.go.to[0] - posBefore(A, g.t - 1e-4)[0];
          if (g.go.back || Math.abs(dx) <= 2 || Math.abs(dx) >= 20 || g.t < T - 1.2) continue;
          L[gi] = { ...g, go: { ...g.go, face: side } };
        }
      }
    }
    // ---- 4c. a dead one in z_on_top (crouched over a body): not a body on the floor
    function onTop(S) {
      for (const A of S.list) for (const q of A.do || []) {
        const K = q.strike, B = K && K.target && S.actors[K.target]; if (!B || K.ground !== undefined || K.step === false || poseBefore(B, q.t) !== "z_on_top") continue;
        let Pa, Pk; try { Pa = poseOf(poseBefore(A, q.t)); Pk = poseOf(K.pose); } catch (e) { continue; }
        if (Pa.rot || joints(Pa).head.c[1] > -60) continue; // the attacker on the floor (a kick off from under it): as written
        if (Pk.ground || (M7() && targetLow(B, q.t))) q.strike = { ...K, ground: false, _onTop18: true }; // it would take the floor step-in
      }
    }
    // ---- 4d. a go while look_far is held: the shading hand stays up (an arm-1 layer for the walk)
    function lookFar(S) {
      for (const A of S.list) {
        if (A.spec.kind === "zombie" || !(A.do || []).some((q) => q.go)) continue;
        const add = [];
        for (const g of A.do) {
          if (!g.go || g.go.pose || g.go.cycle || g.pose) continue;
          const P = poseBefore(A, g.t);
          if (!(P === "look_far" || (P && typeof P === "object" && P.arms === "look_far"))) continue;
          if ((A.do || []).some((r) => r.arm1 !== undefined && r.t <= g.t + (g.go.dur || 0.5))) continue; // a layer of its own: as written
          const dur = g.go.dur || 0.5;
          add.push({ t: g.t, arm1: { pose: "look_far", blend: 0.01 } }, { t: g.t + dur, arm1: null, armBlend: 0.05 });
        }
        if (add.length) A.do = [...A.do, ...add].sort((a, b) => a.t - b.t);
      }
    }
    // ---- 2b. the pitchfork (tines-first frame: cast motion ≥ 16 / `fight: true`) in a motion-26 FEND / PIN thrust: a fend's tines land ON
    // the chest (2 units in, not the placed blows' 9: a shove, not a stab); too close for the fork (the placed step back is capped at 24
    // units: the tines ran 40 units through the body) → a quick step back first, as the other long weapons' keepRange does
    const isFend26 = (K) => !!(K.hit && K.hit.pose === "stagger" && K.hit.push === 0 && K.down === false && K.pt === "chest" && K.recover !== false);
    const isPin26 = (K) => !!(K.hit && K.hit.pose === "z_pin_wall" && K.recover === false);
    function forkThrusts(S) {
      const c = window.H2_DATA && window.H2_DATA.cast;
      for (const A of S.list) {
        const add = [];
        for (const q of A.do || []) {
          const K = q.strike; if (!K || !K.target || K.step === false || !K._sp || !(K._place33 || K._auto) || K._fork18) continue;
          const fend = isFend26(K), pin = isPin26(K); if (!fend && !pin) continue;
          const pr = heldObj(A, 1, q.t); if (typeOf(pr) !== "pitchfork" || !((c && c.motion >= 16) || (pr && pr.fight))) continue;
          const B = S.actors[K.target]; if (!B) continue;
          let sp0 = K._sp[0];
          if (fend) { // the drawn tine tips (rig.js PROPS.pitchfork fight frame: 70 past the fist along J.aim, 66 at motion 37) ON the body line
            let P; try { P = poseOf(K.pose); } catch (e) { P = null; }
            if (P && P.aim != null) {
              const J = joints(P), tl = ((S.m37 ? 66 : 70) * ((pr && pr.scale) || 1)), ar = J.aim * D2R, tip = [J.hand[1][0] + tl * Math.cos(ar), J.hand[1][1] + tl * Math.sin(ar)];
              let Pb; try { Pb = poseOf(poseBefore(B, q.t)); } catch (e) { Pb = POSE.z_stand(); }
              const Jb = joints(Pb), cp = bodyPt(Jb, "chest"), u = clamp((tip[1] - Jb.neck[1]) / ((Jb.hip[1] - Jb.neck[1]) || 1), 0, 1), lx = Jb.neck[0] + (Jb.hip[0] - Jb.neck[0]) * u;
              sp0 = tip[0] + 6 + (lx - cp[0]); // (+ 6: measured on the drawn frame — the tips on the line ± 1.5, the idle sway included)
            }
          }
          q.strike = { ...K, _sp: [sp0, K._sp[1]], _fork18: true };
          const aim = aimAt(S, A, B, q.t, K.pt || "chest"), back = sp0 - 9 - aim.dist;
          if (back <= BACK13_STEP - 2) continue;
          const t1 = q.t - 0.32, prev = (A.do || []).filter((r) => r !== q && r.t < q.t && (r.go || r.strike)).reduce((m, r) => Math.max(m, r.t + ((r.go && r.go.dur) || (r.strike ? 0.3 : 0))), 0);
          const t0 = Math.max(prev, t1 - 0.3), dur = t1 - t0; if (dur < 0.12) continue;
          const [ax, ay] = posBefore(A, t0), hs = M13() ? hsT13(S, A, t0) : (A.s || scaleAt(S.plate, ay)) * (A.spec.height || 1), dir = Math.sign(posBefore(B, q.t)[0] - ax) || faceBefore(A, q.t) || 1;
          add.push({ t: t0, go: { to: [ax - dir * (back - 6) * hs, ay], dur, gait: "walk", face: dir } });
        }
        if (add.length) A.do = [...A.do, ...add].sort((a, b) => a.t - b.t);
      }
    }
    // the exact fixes (tiny go, z_on_top, look_far walk, pin hold, fork fend / step back) apply at cast / shot motion ≥ 36 (the level
    // H2-E018 is built at; every episode rendered below it stays frame-identical) or with the shot's `stage.fix18: true`
    const ON = (S) => !!(S.m36 || (S.shot && S.shot.stage && S.shot.stage.fix18));
    function afterAuto(S) {
      bayonets(S);
      if (!ON(S)) return;
      onTop(S);
      forkThrusts(S);
      lookFar(S);
    }
    // ---- 2a. the pin hold (after addStrikes: the step-in slides are known)
    function afterStrikes(S) {
      if (!ON(S)) return;
      tinyGo(S);
      for (const A of S.list) {
        const L = A.do || [];
        for (const q of L) {
          const K = q.strike; if (!K || !K.target || K.recover !== false || !K.hit || K.hit.pose !== "z_pin_wall") continue;
          const T = q.t, gi = L.findIndex((r) => r.go && Math.abs(r.t - (T + 0.04)) < 1e-6 && r.go.dur === 0.22);
          if (gi < 0) continue;
          const g = L[gi], hs = hsStrike(S, A, T), B = S.actors[K.target];
          // where the landed thrust left him: his spot (the last go before it) + the step-in slides after that go
          const lastGo = L.filter((r) => r.go && r.t < T).reduce((m, r) => Math.max(m, r.t), -Infinity);
          let sx = 0; for (const r of L) { if (r.t >= g.t) break; if (r.slide && r.t > lastGo) { const u = clamp((g.t - r.t) / (r.slide.dur ?? 0.35), 0, 1); sx += (r.slide.dir ?? faceBefore(A, r.t)) * (r.slide.d ?? 10) * hs * (1 - (1 - u) * (1 - u)); } }
          const bg = B && (B.do || []).find((r) => r.go && r.go.pose === "z_pin_wall" && Math.abs(r.t - (T + 0.02)) < 1e-6);
          const disp = bg ? bg.go.to[0] - posBefore(B, T)[0] : null;
          const want = disp == null ? g.go.to[0] + sx : posBefore(A, T)[0] + sx + disp, sl = want - g.go.to[0];
          const pose = K.pose, fixPose = typeof pose === "string" && g.go.pose !== pose;
          if (Math.abs(sl) <= 2 && !fixPose) continue;
          L[gi] = { ...g, go: { ...g.go, to: [g.go.to[0] + sl, g.go.to[1]], ...(fixPose ? { pose } : {}) } };
          if (fixPose) { const pi = L.findIndex((r) => !r.go && !r.strike && typeof r.pose === "string" && Math.abs(r.t - (T + 0.27)) < 1e-6); if (pi >= 0) L[pi] = { ...L[pi], pose }; }
          // a later step-in of his (the bearer's own head blow) was measured from the old hold spot: take the shift off it
          if (Math.abs(sl) > 2) {
            const nGo = L.findIndex((r, k) => k > gi && r.go);
            const si = L.findIndex((r, k) => k > gi && (nGo < 0 || k < nGo) && r.slide);
            if (si >= 0) { const s0 = L[si].slide, hs2 = hsStrike(S, A, L[si].t), d0 = (s0.dir ?? faceBefore(A, L[si].t)) * (s0.d ?? 10) * hs2, d1 = d0 - sl; L[si] = { ...L[si], slide: { ...s0, d: Math.abs(d1) / hs2, dir: Math.sign(d1) || 1 } }; }
          }
        }
      }
    }
    // ---- 3. occluder jolts / rocks (a frame hook: a transform on the cut-out's group, none outside the keys' windows)
    function fgList(S) {
      const st = S.shot.stage || {}, FX = st.fg_fx || {};
      const shotFg = st.fg || [];
      if (!Object.keys(FX).length && !shotFg.some((f) => f.jolt || f.rock)) return null;
      const off = new Set(st.fgOff || []);
      const fgs = ((plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id))).concat(shotFg);
      const out = [];
      fgs.forEach((f, k) => {
        const own = shotFg.includes(f) ? f : {}, fx = (f.id && FX[f.id]) || {};
        const jolt = [...(own.jolt || []), ...(fx.jolt || [])], rock = [...(own.rock || []), ...(fx.rock || [])];
        if ((!jolt.length && !rock.length) || !S.fg[k]) return;
        const ys = f.poly.map((p) => p[1]), xs = f.poly.map((p) => p[0]);
        const pv = fx.pivot || own.pivot || [(Math.min(...xs) + Math.max(...xs)) / 2, Math.max(...ys)];
        out.push({ g: S.fg[k].g, jolt, rock, pv, last: null });
      });
      return out.length ? out : null;
    }
    function fgAt(e, t) {
      let x = 0, y = 0, r = 0, on = false;
      for (const k of e.jolt) {
        const [t0, amp, dur = 0.35, dir = 1] = k, tau = t - t0; if (tau < 0 || tau > dur) continue;
        on = true; const u = tau / dur, d = amp * dir * Math.exp(-4 * u) * Math.cos(TAU * 7 * tau) * smooth(clamp(tau / 0.03, 0, 1)) * (1 - u);
        x += d; y -= Math.abs(d) * 0.25; r += d * 0.12;
      }
      for (const k of e.rock) {
        const [t0, deg, dur = 0.7] = k, tau = t - t0; if (tau < 0 || tau > dur) continue;
        on = true; const u = tau / dur; r += 1.7 * deg * Math.exp(-3 * u) * Math.sin(TAU * 1.25 * u) * (1 - u * u);
      }
      if (!on) return null;
      return `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(3)} ${e.pv[0].toFixed(1)} ${e.pv[1].toFixed(1)})`;
    }
    function fgFrame(S, t) {
      if (!S || !S.fg || !S.fg.length) return;
      let L = S._fx18fg; if (L === undefined) L = hid(S, "_fx18fg", fgList(S));
      if (!L) return;
      for (const e of L) { const tr = fgAt(e, t); if (tr === e.last) continue; e.last = tr; if (tr) e.g.setAttribute("transform", tr); else e.g.removeAttribute("transform"); } // t = the stage clock
    }
    HOOKS.onFrame("fix18_fgfx", fgFrame, 5);
    return { afterAuto, afterStrikes, solve };
  })();
  // ---- H2-E018 v13 FIGHT FIXES END (stage)
