  // ---------------------------------------------------------------- STRIKE (2026-10-30, timing from ref & the ngquegod notes)
  // A blow as one step instead of five: slow (wind-up held) → FAST (the swing, 2–3 frames) → STOP (hit-stop: the two bodies
  // freeze on the contact frame while the impact, shake and flash keep playing) → slow (follow-through, recover). Numbers at
  // 30 fps; the victim snaps into its recoil on the contact frame (no ease). Weights:
  const STRIKE = {
    light: { wind: 0.22, windBlend: 0.16, swing: 0.07, hold: 0.067, catch: 0.13, follow: 0.25, recBlend: 0.4, shake: 3, punch: 0.02, flash: 0, impact: 0.7, lean: -12, ht: -4, jdur: 0.35, push: 0 },
    heavy: { wind: 0.36, windBlend: 0.22, swing: 0.1, hold: 0.1, catch: 0.2, follow: 0.4, recBlend: 0.5, shake: 6, punch: 0.04, flash: 0.28, impact: 1, lean: -20, ht: -10, jdur: 0.45, push: 8 },
    kill: { wind: 0.42, windBlend: 0.24, swing: 0.1, hold: 0.167, catch: 0.27, follow: 0.55, recBlend: 0.6, shake: 9, punch: 0.055, flash: 0.42, impact: 1.2, lean: -24, ht: -14, jdur: 0.5, push: 12, down: "back" },
  };
  // H2-E029 owner review 2026-11-06 ("the fights hesitate — life-or-death fights never stop and wait"): tempo "fierce" on a
  // strike / combo / hit = the same blow without the held wind-up and the long hit-stop: a snap wind-up, a 2-frame stop, a short
  // follow-through that flows straight into the next move. Absent = the old cinematic timing (older episodes stay identical).
  // motion 8: each blow its own wind-up and follow-through length (the contact frame stays where it was planned)
  function vTiming(S, A, T, K, W) {
    if (!M8() || K._fin) return W;
    const f1 = 0.85 + 0.35 * vrnd(S, A, T, "tw"), f2 = 0.8 + 0.45 * vrnd(S, A, T, "tf");
    return { ...W, wind: W.wind * f1, windBlend: W.windBlend * f1, follow: W.follow * f2, recBlend: W.recBlend * f2 };
  }
  function strikeW(weight, tempo) {
    const b = STRIKE[weight || "heavy"] || STRIKE.heavy;
    // motion 10 (combat levels): SKILLED "firm" = a beat more weight than the snap; ORDINARY "rough" = a long, wide wind-up and a
    // follow-through that carries on (applyLevels writes them; written by hand they work at any level)
    if (tempo === "firm") return { ...b, wind: b.wind * 0.62, windBlend: b.windBlend * 0.7, hold: Math.min(b.hold, 0.1), catch: b.catch * 0.6, follow: b.follow * 0.72, recBlend: b.recBlend * 0.7 };
    if (tempo === "rough") return { ...b, wind: b.wind * 0.85, windBlend: b.windBlend * 0.9, hold: Math.min(b.hold, 0.1), catch: b.catch * 0.7, follow: b.follow * 1.05, recBlend: b.recBlend * 0.95 };
    if (tempo !== "fierce") return b;
    return { ...b, wind: b.wind * 0.4, windBlend: b.windBlend * 0.5, hold: Math.min(b.hold, 0.067), catch: b.catch * 0.4, follow: b.follow * 0.5, recBlend: b.recBlend * 0.5 };
  }
  // an actor's own clock: frozen through each hit-stop [t0, hold], then running fast for `catch` s until it is back on the
  // shot clock (later steps, gunfire and SFX stay where they were planned)
  function aClock(A, t) {
    for (const [a, h, c] of A.holds || []) {
      if (t < a) continue;
      if (t < a + h) return a;
      if (t < a + h + c) return a + (t - a - h) * (h + c) / c;
    }
    return t;
  }
  // the pose an actor holds just before time t (the pose a striker recovers to)
  // M13: a rider of a vehicle / tractor (`ride` + `seat`) aims from its seat — where the seat is at t (stage px), its scale and face
  // (before motion 13 the aiming code took the rider's unset x, y as 0, 0: rounds from a seat went wild — E036 sh_s1_131/132)
  let TW27_SPOT = null; // motion 27 fix: a two-wheeler's rider is placed by the 3-D machine (set in the stage block "motion 27: riders")
  function rideSpot13(A, t) {
    const R = A._ride13; if (!R || !M13()) return null;
    if (A.rideOn && !A.rideOn.some(([a, b]) => t >= a && t < b)) return null;
    if (TW27_SPOT) { const q = TW27_SPOT(A, R.o, t); if (q) return q; }
    const o = R.o, veh = o.type === "vehicle", [tx, ty] = tractorAt(o, t), ts = o.s || scaleAt(R.plate, ty, tx), f = o.face || 1, sk = A.seat || "driver";
    const MV = veh ? VEH[o.kind || "van"] || VEH.van : null, seats = MV ? MV.seats : { driver: [-20, -34], back: [-44, -14], back2: [-54, -14] };
    const seat = (MV && MV.seatFor && MV.seatFor(o, sk, t)) || seats[sk] || seats.driver, sx = seat[0] + (A.seatDx || 0), sy = seat[1] + (A.seatDy || 0);
    const sits = sk === "driver" || sk === "passenger" || sk === "front" || /^s\d$/.test(sk);
    return { x: tx + f * sx * ts, y: ty + sy * ts, s: ts, face: f, pose: (MV && MV.seatPose && MV.seatPose[sk]) || (sits ? "sit_chair" : "stand") };
  }
  function poseBefore(A, t) {
    if (A._m15) { const R = fallRest15(A, t); if (R) return R.pose; } // M15: lying where its fall_off / tumble left it
    if (A._d36 && t >= A._d36.t) return A._d36.pose; // motion 36: killed earlier in the shot, lying where it fell
    if (A._ride13 && M13() && !A.pose && !(A.do || []).some((s) => s.pose && s.t < t)) { const R = rideSpot13(A, t); if (R) return R.pose; } // M13: the seat's pose
    let p = A.pose || (A.spec.kind === "zombie" ? "z_stand" : "stand");
    for (const s of A.do || []) { if (s.t >= t) break; if (s.pose) p = s.pose; } // a go ends back in the pose held before it
    return p;
  }
  // where an actor is headed and which way it faces at time t (a go counts from its start: enough for a direction)
  function spotBefore(A, t) {
    if (A._ride13 && M13()) { const R = rideSpot13(A, t); if (R) return { f: R.face, x: R.x }; } // M13: a rider faces with its vehicle
    let f = A.face || 1, x = A.x ?? 0;
    for (const s of A.do || []) {
      if (s.t > t) break;
      if (s.face !== undefined) f = s.face;
      if (s.go && s.go.to) { const nx = s.go.to[0]; f = s.go.face !== undefined ? s.go.face : Math.abs(nx - x) > 2 ? Math.sign(nx - x) : f; x = nx; }
    }
    if (A._m15) { const R = fallRest15(A, t); if (R) x = R.x; } // M15: where the fallen body lies
    if (A._d36 && t >= A._d36.t) x = A._d36.x; // motion 36
    return { f, x };
  }
  const faceBefore = (A, t) => spotBefore(A, t).f;
  // Step `strike` on the attacker (step t = the contact moment):
  //   { target: "<actor key>", pose: "<the blow>", wind?: "<wind-up pose>", recover?: "<pose after>" | false,
  //     weight?: "light"|"heavy"|"kill" (heavy), pt?: "head"|"chest"… (chest), down?: style | false, smear?: { tip?, hand? },
  //     grip?: { actor, at, hand } (the free hand holds the target through the blow; let go on recover), stop?: false,
  //     hit?: { …extra fields for the target's hit } }   smear.foot: 0|1 = a kick's arc (foot 1 = the rear leg)
  // Step `combo` on the attacker (step t = the FIRST contact): { target, hits: ["jab", "cross", { pose: "roundhouse", wind:
  //     "roundhouse_load", pt: "head" }, …], gap?: 0.3 (s between contacts; a hit object may give its own `gap` before it),
  //     each?: "light" (the weight of every hit but the last), weight?: "heavy" (the last), pt?, down?, smear?, recover? }
  //     → one strike per hit: no recover between them, the target recoils on each, only the last one fells it.
  // Step `hit` on the victim (step t = contact; a strike adds it for you; on its own = a bullet or a thrown object landing):
  //   { weight?, pt?, kind?: "melee"|"bullet" (melee: impact burst; bullet: dry body puff), down?: style | false (kill → "back"),
  //     dir?: ±1 (the blow travels → right / left; default away from the attacker), lean?, ht?, fx?: false, impact?: false,
  //     stop?: false (no hit-stop), with?: ["<key>"] (others frozen with it — the shooter of a point-blank shot),
  //     pose?: "hit_head"|"hit_gut"|… (the body snaps into it on contact), push?: rig units knocked back (heavy 8, kill 12),
  //     getup?: s (knocked down, NOT killed: driven back `push` (24) and sat down hard on its backside — style "sit", eyes open —
  //     it sits that long after the fall, then scrambles up: step `rise`; `lie: true` keeps the `down` style instead) }
  const KNOCK_PUSH = 24; // rig units a knockdown drives the body back
  // H2-E018 rev (owner 2026-11-03: "the soldiers fire the wrong way, the rounds never hit the dead"): gunfire that AIMS.
  //   gunfire { actor, shots | bursts, target?: "<actor key>" | [x, y], targets?: [one per shot: key | [x, y] | null (= the last)],
  //     pt?: "head" (where an actor target is hit), kill?: true (an actor target drops: W01 rule, a head shot kills),
  //     hit?: { …extra hit fields } | false (a body hit: jolt only), aim?: false (keep the planned pose), lead?: 0.28 (s the gun
  //     swings onto a new target before its shot) }
  // → before each shot the shooter turns to face the target and its gun pose takes the bore angle from the trigger hand to the
  //   target point (a mix pose { base: <its aim pose>, aim }); the tracer runs to the target's LIVE point and stops there; an
  //   actor target gets a bullet `hit` when the round arrives (5200 px/s). A point target is a round into the crowd / ground.
  const AIM_POSES = new Set(["aim", "aim_up", "aim_down", "aim_kneel", "hip_fire", "aim_ground"]);
  // ---- M15 (H2-E037 engine pass C, 2026-11-19; guide/ground-fights.md "Motion 15: blows at a body after fall_off"): after a
  // `fall_off` / `tumble` with `to` has landed, the body's place for aiming (posBefore / spotBefore / poseBefore: the fight matrix's
  // head lookup, strike step-ins, rounds) is where it LIES (the renderer's end of cqbMove: x = to ± 46 units, y = to[1], lie_back /
  // lie_front) — before, those read its START point (E037 F09: a blow at a body thrown off a bank found no head). Mid-fall and
  // without `to` (fell out of the frame): unchanged. A walk written after the landing takes over again.
  const lieOf15 = (raw) => { let best = null; for (const b of [-90, 90]) { const k = Math.round((raw - b) / 360), v = b + 360 * k; if (best == null || Math.abs(v - raw) < Math.abs(best - raw)) best = v; } return best; };
  function fallRest15(A, t) {
    const L = A.do || [];
    if (!A._fr15 || A._fr15.n !== L.length || A._fr15.L !== L) A._fr15 = { n: L.length, L, steps: L.filter((s) => { const D = s.fall_off || s.tumble; return D && typeof D === "object" && Array.isArray(D.to); }), memo: new Map() };
    let hit = null, end = -Infinity;
    for (const s of A._fr15.steps) { const D = s.fall_off || s.tumble, e = s.t + (D.dur ?? (s.fall_off ? 0.8 : 0.9)); if (e <= t + 1e-9 && e >= end) { hit = s; end = e; } }
    if (!hit || L.some((q) => q.go && q.t > end && q.t <= t)) return null;
    let R = A._fr15.memo.get(hit); if (R) return R;
    const D = hit.fall_off || hit.tumble, to = D.to, f = faceBefore(A, hit.t) || 1, g = groundBefore(A, hit.t);
    const hs1 = (D.s || (A.s || scaleAt(A._plate15, to[1], to[0], g) * (A.scale || 1))) * (A.spec.height || 1);
    let back = true;
    if (hit.fall_off) { const dir = D.dir ?? -1, spin = D.spin ?? (M13() ? 0 : 0.5), rEnd = lieOf15(dir * (100 + 360 * spin)); back = ((rEnd % 360) + 360) % 360 === 270; }
    R = { x: to[0] + f * (back ? 46 : -46) * hs1, y: to[1], pose: back ? "lie_back" : "lie_front", face: f, t: end };
    A._fr15.memo.set(hit, R);
    return R;
  }
  // H2-E037 pass C (any motion level, only when written): actor `body_add: [{ type, … }]` = body items worn in THIS shot only (the
  // cast's chest radio on one shot, a rope coil a variant lacks); `body_hide: ["<type>", …]` = cast body items / headwear left off
  // in this shot. The approved cast spec is never edited (a copy for this actor).
  // H2-E045 pass E (motion ≥ 55, the `m55` arg): actor `loadout: { slots: [ { slot, item, … } ] }` (or the shorthand `{ belt: "ice_axe" }`)
  // = this shot's slots MERGED into the figure's loadout slot by slot (the actor's entry wins, `empty: true` clears one); a `body_add`
  // loadout merges the same way. Before, an actor `loadout` key was ignored and a second loadout item was unknown to the stow / draw plan
  // (a belt item never drew at t = 0, a later `draw` warned "draw from an empty slot").
  function loadoutMerge45(body, a) {
    const L = a.loadout, add = !L ? [] : Array.isArray(L) ? L : Array.isArray(L.slots) ? L.slots : typeof L === "object" ? Object.entries(L).filter(([k]) => k !== "type").map(([slot, item]) => (typeof item === "string" ? { slot, item } : { slot, ...item })) : [];
    const los = body.filter((b) => b && b.type === "loadout");
    if (!add.length && los.length < 2) return body;
    const m = new Map(); for (const lo of los) for (const s of lo.slots || []) m.set(s.slot, { ...s }); for (const s of add) if (s && s.slot) m.set(s.slot, { ...s });
    const i0 = body.findIndex((b) => b && b.type === "loadout"), out = body.filter((b) => !(b && b.type === "loadout"));
    out.splice(i0 < 0 ? out.length : i0, 0, { ...(los[0] || {}), type: "loadout", slots: [...m.values()] });
    return out;
  }
  function bodyEdit15(spec, a, m55) {
    const hide = new Set(a.body_hide || []), out = { ...spec };
    out.body = (spec.body || []).filter((b) => !hide.has(b.type)).concat((a.body_add || []).map((b) => (typeof b === "string" ? { type: b } : { ...b })));
    if (m55) out.body = loadoutMerge45(out.body, a);
    if (spec.headwear && hide.size) out.headwear = spec.headwear.filter((w) => !hide.has(w.type));
    return out;
  }
  function posBefore(A, t) { // where an actor stands at time t (its walks interpolated linearly: enough to aim)
    if (A._m15) { const R = fallRest15(A, t); if (R) return [R.x, R.y]; } // M15: lying where its fall_off / tumble left it
    if (A._d36 && t >= A._d36.t) return [A._d36.x, A._d36.y]; // motion 36: killed earlier, lying where it fell
    if (A._ride13 && M13()) { const R = rideSpot13(A, t); if (R) return [R.x, R.y]; } // M13: a rider is on its seat
    let x = A.x ?? 0, y = A.y ?? 0;
    for (const s of A.do || []) {
      if (s.t > t) break;
      if (s.go && s.go.to) { const gd = s.go.dur || (M10() && s.go.speed ? Math.max(0.2, Math.hypot(s.go.to[0] - x, (s.go.to[1] ?? y) - y) / s.go.speed) : 1); const u = clamp((t - s.t) / Math.max(0.01, gd), 0, 1); /* motion 10: a speed walk aims right (2026-11-09, E032 s4_006) */ x = lerp(x, s.go.to[0], u); y = lerp(y, s.go.to[1] ?? y, u); if (u < 1) break; }
    }
    return [x, y];
  }
  function gunTargets(o) {
    const ts = shotTimes(o), list = o.targets || [];
    let cur = o.target ?? null;
    return ts.map((t, i) => { if (list[i] != null) cur = list[i]; return cur; });
  }
  // motion 7 (hero-down kit): rounds aimed before the melee blows are expanded — a body knocked down by a planned blow (strike
  // with `hit.getup`) is where the push leaves it and in the pose of its fall / sit / climb at T (the renderer's downJ / RISE)
  function knockAt(S, B, T) {
    if (!M7()) return null;
    let best = null, dx = 0, any = false;
    for (const A of S.list) for (const q of A.do || []) {
      const K = q.strike; if (!K || K.target !== B.key || q.t >= T || K.clash) continue;
      const H = K.hit || {}, W = strikeW(K.weight, K.tempo), T0 = q.t, lie = !!H.lie;
      const down = H.down !== undefined ? H.down : K.down !== undefined ? K.down : W.down, knock = !!down && H.getup != null && !lie;
      const push = H.push ?? (knock ? KNOCK_PUSH : W.push); if (!push) continue;
      const dir = H.dir || Math.sign(spotBefore(B, T0).x - spotBefore(A, T0).x) || faceBefore(A, T0);
      const hb = M14() ? hsT13(S, B, T0) : (B.s || scaleAt(S.plate, posBefore(B, T0)[1])) * (B.spec.height || 1), u = clamp((T - T0) / (knock ? 0.5 : 0.3), 0, 1); // M14: its size where it stands (a stair / deck ground), as the push is drawn
      if (!(S.m54 && (B.do || []).some((g) => g.go && g.go.to && g.t > T0 && g.t <= T))) { dx += dir * push * hb * (1 - (1 - u) * (1 - u)); any = true; } // motion 54 (99zo_e041F_pole.js): a later go of the body folds the push in (the renderer drops the slides at each go)
      if (H.getup != null && down && (!best || T0 > best.T0)) best = { T0, K, H, W, down, lie };
    }
    if (!any && !best) return null;
    if (!best) return { dx, J: null };
    const { T0, H, W, down, lie } = best;
    const D = typeof down === "string" ? { style: down } : { ...down }; if (!lie) D.style = "sit";
    const td = T0 + W.hold + 0.02, dd = D.dur ?? 0.9, tr = td + dd + H.getup, rd = H.riseDur || 1.1;
    let J0; try { J0 = joints(poseOf(poseBefore(B, T0))); } catch (e) { J0 = joints(POSE.z_stand()); }
    if (T < td) return { dx, J: J0 };
    if (T < tr) return { dx, J: downJ(D.style, Math.min(T - td, dd * 2), J0, dd) };
    if (T >= tr + rd) return { dx, J: J0 };
    const u = (T - tr) / rd, Kr = RISE[D.style] || RISE.fold, keys = [...Kr.map((n) => joints(typeof n === "string" ? POSE[n]() : n)), J0], at = [0, 0.38, 0.72, 1];
    let i = 0; while (i < at.length - 2 && u > at[i + 1]) i++;
    return { dx, J: blendJ(keys[i], keys[i + 1], smooth(clamp((u - at[i]) / (at[i + 1] - at[i]), 0, 1))) };
  }
  // motion 7: how far the explicit `slide` steps before T have carried a body (stage px) — spotBefore counts only its walks
  // wall kit: where the head of one coming out of a wall hole is at T (stage px), or null when it is out
  function woHead(B, T) {
    const G = B && B._woG; if (!G) return null;
    const q = (T - G.t0) / G.dur; if (q < 0 || q >= (G.low ? 0.6 : 0.5)) return null;
    const sc = lerp(0.72, 1, smooth(clamp(q / (G.low ? 0.6 : 0.5), 0, 1)));
    return G.low ? [G.hx, G.fy - 50 * G.hs * sc] : [G.hx, G.hy - 25 * G.hs * sc];
  }
  // motion 8: a round's kill fall — varied, never the same twice running in the shot (else "back", as always)
  // M13: a dead one RUNNING at the hit (a go with gait run / sprint) takes a fall that carries it on (fwd / crumple / fold): spin and
  // knees held a runner upright ~0.5 s (E036 F20); B / TB = the target and the hit time (callers before motion 13 pass neither)
  const V_RUNFALL13 = ["fwd", "crumple", "fold"];
  function runAt13(A, T) {
    let r = false;
    for (const q of A.do || []) { if (q.t > T) break; if (q.go && q.go.to) { const g = q.go.gait || "walk", d = q.go.dur ?? 1; r = (g === "run" || g === "sprint") && T < q.t + d; } }
    return r;
  }
  function gunFall(S, A, T, B, TB) {
    if (!M8()) return "back";
    if (M13() && B && runAt13(B, TB ?? T)) { let r = V_RUNFALL13[Math.floor(vrnd(S, A, T, "gfall") * V_RUNFALL13.length)]; if (r === S._lastGunFall) r = V_RUNFALL13[(V_RUNFALL13.indexOf(r) + 1) % V_RUNFALL13.length]; return (S._lastGunFall = r); }
    let st = V_GUNFALL[Math.floor(vrnd(S, A, T, "gfall") * V_GUNFALL.length)];
    if (st === S._lastGunFall) st = V_GUNFALL[(V_GUNFALL.indexOf(st) + 1) % V_GUNFALL.length];
    return (S._lastGunFall = st);
  }
  // motion 8: finishers — about one kill in four (strike `finisher: true` forces one, `false` none) is set up by a body blow
  // 0.5 s before it (a front / side kick, a shove, a knee: no fall, it reels back a step) when the dead one stands still in
  // reach long enough and nothing else hits it then; written as an ordinary light strike (`_fin`)
  // the set-up blow that fits the gap at its time (the step-in only steps IN): the longest of a front kick, a shove, a knee that
  // does not reach past the body, sometimes the next one down
  function finBlow(S, A, B, T, shifted, strict, miss) {
    const xa = spotBefore(A, T).x + shifted, xb = spotBefore(B, T).x, hs = hsStrike(S, A, T), hb = hsStrike(S, B, T);
    let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
    const cq = bodyPt(joints(Pb), "chest"), sb = spotBefore(B, T), pb = posBefore(B, T), side = Math.sign(xb - xa) || 1;
    const dist = ((pb[0] + sb.f * cq[0] * hb - xa) * side) / hs; // to its chest where it is now (a dead one leans in; it may still be coming), attacker units
    const chest = ((posBefore(B, T)[1] + cq[1] * hb) - posBefore(A, T)[1]) / hs; // its chest height
    // its trunk (shoulder → hip) in attacker units, as reach-check measures a body blow
    const Jb5 = joints(Pb), tr = [Jb5.sh, Jb5.hip].map((q) => [dist + ((q[0] - cq[0]) * sb.f * side * hb) / hs, chest + ((q[1] - cq[1]) * hb) / hs]);
    const segD = (q) => { const [a, b] = tr, vx = b[0] - a[0], vy = b[1] - a[1], u = Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(q[0] - a[0] - u * vx, q[1] - a[1] - u * vy); };
    // a long weapon sets the kill up with itself (the bar's end into the gut, a staff thrust, a sledge into the ribs) at its own
    // reach; empty hands / a knife with a kick, a shove or a knee
    let p = A.prop; for (const r of A.do) { if (r.t > T) break; if (r.prop !== undefined) p = r.prop; }
    const ty = (typeof p === "string" ? p : p && p.type) || null, W0 = H.MATRIX && H.MATRIX.WEAPON[ty], fam = W0 && W0.fam;
    const LONG = { bar: [["bar_jab", "bar_jab_wind"]], bat: [["bar_jab", "bar_jab_wind"]], staff: [["staff_thrust", "staff_ready"]], sledge: [["sledge_mid", "sledge_swing_wind"]], longgun: [["butt_strike", "butt_wind"]], ...((H.MATRIX && H.MATRIX.SETUP) || {}) }; // + H2-E020 v05: the families' own set-ups (pole: chest jab / sweep)
    const tipOf = (pz) => { if (LONG[fam]) return H.MATRIX.strikePoint(pz, fam === "bat" ? "bar" : fam, W0.len || 0); const J = joints(POSE[pz]()), L = [...J.hand, ...J.foot, ...(/knee/.test(pz) ? J.knee : [])]; return L.reduce((m, q) => (q[0] > m[0] ? q : m), L[0]); };
    if (fam && !LONG[fam] && fam !== "knife") return null; // a sword: none
    let opts = (LONG[fam] || [["front_kick", "front_kick_load"], ["shove", null], ["knee_strike", null]]).map(([pz, w]) => { const q = tipOf(pz); return { pz, w, r: q[0], y: q[1] }; }).filter((o) => Math.abs(o.y - chest) <= (LONG[fam] ? 14 : 9));
    // M14: a long bar (ELITE / SKILLED) also sets the kill up with a KICK - a push / front kick to the chest drives it back a step and the
    // head blow steps in after it (the foot is its striking point)
    const k14 = M14() && !miss && W0 && H.MATRIX.M14 && H.MATRIX.M14.longBar(fam, W0.len) && !!A._lv && A._lv.level !== "ORDINARY";
    if (k14) opts = opts.concat([["push_kick", "front_kick_load"], ["front_kick", "front_kick_load"]].map(([pz, w]) => { const J = joints(POSE[pz]()), q = J.foot.reduce((m, f) => (f[0] > m[0] ? f : m), J.foot[0]); return { pz, w, r: q[0], y: q[1], kick: 1 }; }).filter((o) => Math.abs(o.y - chest) <= 12));
    if (!opts.length) return null; // nothing lands on the chest from here: no set-up blow
    // placed both ways (like an auto blow): the attacker eases in or out so the blow's end sinks ~4 units into the chest
    const want = dist + 4, ranked = opts.map((o) => ({ ...o, dx: want - o.r })).sort((x, y) => Math.abs(x.dx) - Math.abs(y.dx));
    let pick = !strict && ranked.length > 1 && vrnd(S, A, T, "fk") < 0.3 && Math.abs(ranked[1].dx) < 20 ? ranked[1] : ranked[0];
    if (k14) { const kk = ranked.find((o) => o.kick && Math.abs(o.dx) < 22); if (kk && vrnd(S, A, T, "fk14") < 0.6) pick = kk; } // M14: a kick, 3 set-ups in 5
    // motion 10: a miss — its end stops ≥ 9 units short of the body: eased back when the dead one is close, swung at the air (no step
    // toward it) when it is still coming
    const tl = LONG[fam] && W0 && W0.len ? W0.len : null; // the weapon's reach past the fist (reach-check measures the blow by it)
    if (miss) return [pick.pz, pick.w, Math.min(0, Math.max(-22, pick.dx - 13)), tl];
    if (Math.abs(pick.dx) > (strict ? 22 : 35)) return null; // strict (the kill after it is held / placed by its kit): it steps back out before the kill
    // check it as reach-check will: the nearest hand / foot / knee / weapon end to the chest after the ease, ≤ 5 units
    { const J = joints(POSE[pick.pz]()), L = [...J.hand, ...J.foot, ...(/knee/.test(pick.pz) ? J.knee : [])]; if (LONG[fam]) L.push(tipOf(pick.pz));
      const near = Math.min(...L.map((q) => segD([q[0] + pick.dx, q[1]])));
      if (near > 9) return null; } // (reach-check takes the body's half thickness off: ≈ gap ≤ 6)
    return [pick.pz, pick.w, pick.dx, pick.kick ? null : tl]; // M14: a kick strikes with the foot (no tool reach)
  }
  function addFinishers(S) {
    if (!M8()) return;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const M = H.MATRIX;
    for (const A of S.list) {
      if (A.spec.kind === "zombie" || A.spec.kind === "animal") continue;
      const strikes = (A.do || []).filter((q) => q.strike).sort((a, b) => a.t - b.t), add = [];
      for (const q of strikes) {
        const K = q.strike, T = q.t, B = K.target && S.actors[K.target];
        if (!B || K.finisher === false || K._fin || K.clash || K.combo || K.ground || (K.weight || "heavy") !== "kill") continue;
        if (K.finisher !== true && vrnd(S, A, T, "fin") >= Math.max(A._lv ? A._lv.fin : 0.25, M14() ? crowd14(S, A, B, T) : 0)) continue; // motion 10: the rate by the combat level; M14: crowd14
        // motion 10: an ORDINARY fighter's set-up often falls short — a panicked early swing, so the dead one may still be coming at it
        const miss = !!(A._lv && A._lv.miss && vrnd(S, A, T, "miss") < A._lv.miss);
        // a relentless fight leaves no full second: the set-up fits in half the gap since this attacker's last blow (0.32–0.5 s)
        const prevT = Math.max(-1, ...strikes.filter((r) => r !== q && r.t < T).map((r) => r.t));
        if (T < 0.7 || T - prevT < 0.72 || strikes.some((r) => r !== q && r.t >= T && r.t < T + 0.05)) continue;
        const lead = clamp((T - prevT) / 2, 0.32, 0.5), tSet = T - lead;
        if (S.list.some((X) => (X.do || []).some((r) => r !== q && ((r.strike && r.strike.target === B.key) || (r.hit && X === B)) && r.t > tSet - 0.25 && r.t < T))) continue;
        // it may still be coming (a stop-kick into its charge), but not fast: ≤ 40 units between the set-up and the kill
        const p0 = posBefore(B, tSet), p1 = posBefore(B, T), hbB = (B.s || scaleAt(S.plate, p1[1])) * (B.spec.height || 1);
        if ((A.ground || null) !== (B.ground || null) || B.ride || A.ride || (B.do || []).some((r) => r.on || r.attach || r.ride) || // not on one floor: its height cannot be read
            (B.do || []).some((r) => (r.go && (r.go.arc || r.go.gait === "jump" || (r.go.cycle && !miss)) && r.t < T && r.t + (r.go.dur || 1) > tSet - 0.1) || ((r.down || r.rise) && r.t > tSet - 1.6 && r.t < T)) || // leaping, down or getting up
            (!miss && Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) > 20 * hbB) || targetLow(B, T) || B._woG || (B.do || []).some((r) => r.emerge && r.t < T)) continue;
        { let pw = A.prop; for (const r of A.do) { if (r.t > T) break; if (r.prop !== undefined) pw = r.prop; } const tw = (typeof pw === "string" ? pw : pw && pw.type) || null, Wl = M && M.WEAPON[tw];
          const pa = posBefore(A, tSet), hsA = (A.s || scaleAt(S.plate, pa[1])) * (A.spec.height || 1); if (Math.abs(p0[0] - pa[0]) > (70 * (miss ? 1.9 : 1) + ((Wl && Wl.len) || 0)) * hsA || Math.abs(p0[1] - pa[1]) > 20 * hsA) continue; } // within reach and a step (where it is then)
        { const pA0 = posBefore(A, tSet - 0.2), pA1 = posBefore(A, T); // the attacker set
          if (Math.hypot(pA0[0] - pA1[0], pA0[1] - pA1[1]) > 4 || (A.do || []).some((r) => (r.slide || r.go || r.face !== undefined) && r.t > tSet - 0.2 && r.t < T)) continue; }
        if ((S.shot.stage.objects || []).some((o) => o.type === "gunfire" && ((o.target === B.key) || (o.targets || []).includes(B.key)) && (o.shots || []).some((x) => { const tt = typeof x === "number" ? x : x && x.t; return tt > tSet - 0.5 && tt < T + 0.3; }))) continue; // being shot then
        let p = A.prop; for (const r of A.do) { if (r.t > T) break; if (r.prop !== undefined) p = r.prop; }
        const ty = (typeof p === "string" ? p : p && p.type) || null, W0 = M && M.WEAPON[ty];
        if (W0 && W0.fam === "sword") continue; // the sword kit stages its own fights
        const pose = "front_kick", wind = "front_kick_load"; // phase 1 picks the blow that fits the real gap (finBlow)
        q.strike = { ...K, _afterFin: true }; // the kill steps in to where the set-up blow drove it
        const held = K.step === false; // a held-spot kill: the set-up blow must not move it (no push) — nor the attacker (strict)
        add.push({ t: +tSet.toFixed(3), strike: { target: B.key, pose, ...(held ? { _held: true } : {}), ...(wind ? { wind } : {}), weight: "light", pt: "chest", hit: { push: held || miss ? 0 : 10 }, ...(K.tempo ? { tempo: K.tempo } : {}), _fin: true, ...(miss ? { _miss: true } : {}) } });
      }
      if (add.length) A.do = [...A.do, ...add].sort((a, b) => a.t - b.t);
    }
  }
  // ---- M14 (H2-E036 engine pass M14, 2026-11-18; guide/fight-variety.md "Motion 14") — kicks in melee
  const KICK14 = { push_kick: "front_kick_load", front_kick: "front_kick_load", side_kick: "side_kick_load", back_kick: "back_kick_load" };
  const SPACE14 = { ELITE: 0.6, SKILLED: 0.4, SPECIAL: 0.6 }; // the rate of a space-maker kick where one fits
  // the long bar (halligan, pry bar, steel bar, axe: len ≥ 30) in hand 1 at T, else null
  function longBar14(A, T) {
    let p = A.prop; for (const r of A.do || []) { if (r.t > T) break; if (r.prop !== undefined) p = r.prop; }
    const ty = (typeof p === "string" ? p : p && p.type) || null, W = ty && H.MATRIX && H.MATRIX.WEAPON[ty];
    return W && H.MATRIX.M14 && H.MATRIX.M14.longBar(W.fam, W.len) ? W : null;
  }
  // a kicker holding a long bar kicks with the bar cocked high (the rig's hk_* twin); anything else stays as named
  function kickBar14(A, T, pose) {
    if (!M14() || typeof pose !== "string" || !H.MATRIX.M14 || !longBar14(A, T)) return pose;
    return H.MATRIX.M14.kickBar(pose) || pose;
  }
  // a written kick (push / front / side / back kick, not a kill) at a dead one: a KNOCKDOWN — driven back and sat down hard, it climbs
  // back up after `knock` s (default 1.2; `knock: false` = the old push only); its chamber as the wind-up when the fight leaves 0.45 s
  function kick14(S, A, T, K, pT) {
    const base = typeof K.pose === "string" ? K.pose.split("~")[0].replace(/^hk_/, "") : null, B = K.target && S.actors[K.target];
    if (!base || !KICK14[base] || !B || B.spec.kind !== "zombie" || K._fin || K.clash || K.combo || (K.weight || "heavy") === "kill" || K.knock === false) return K;
    if (K._varied && !KICK14[String(K._varied).split("~")[0]]) return K; // a shove varied into a push kick (motion 9) stays a push
    const H0 = K.hit || {}, out = { ...K, pt: K.pt || "chest" };
    if (H0.getup === undefined && !H0.lie) { out.hit = { ...H0, getup: typeof K.knock === "number" ? K.knock : 1.2 }; if (K.down === undefined && H0.down === undefined) out.down = "back"; } // a knockdown needs a fall (style sit)
    if (K.wind === undefined && T - pT >= 0.45 && T >= 0.4) out.wind = KICK14[base];
    return out;
  }
  // is another dead one standing close to the attacker at T (a second one on him)? → the set-up rate for a long-bar kill rises to 0.4
  function crowd14(S, A, B, T) {
    if (!A._lv || A._lv.level === "ORDINARY" || !longBar14(A, T)) return 0;
    const [ax, ay] = posBefore(A, T), hs = hsStrike(S, A, T);
    for (const C of S.list) {
      if (C === B || C === A || C.spec.kind !== "zombie" || C.hidden) continue;
      if ((C.do || []).some((r) => r.t < T && (r.down || r.emerge || r.wall_out))) continue;
      if (S.list.some((X) => (X.do || []).some((r) => r.strike && r.strike.target === C.key && r.t < T && (r.strike.weight || "heavy") === "kill"))) continue; // dead already
      const [cx, cy] = posBefore(C, T);
      if (Math.abs(cx - ax) <= 110 * hs && Math.abs(cy - ay) <= 30 * hs) return 0.4;
    }
    return 0;
  }
  // SPACE-MAKER KICKS (M14, ELITE / SKILLED, any melee weapon but a sword): a second dead one that is close gets a kick that knocks it
  // down while the hero deals with the first — placed only where it fits exactly (the dead one standing still at kick range, nothing
  // else happening to it, any later blow at it `pose: "auto"`, which finds it where the kick left it):
  //  · BACK KICK — killing B in front, C stands right behind him: 0.6 s before the kill the heel goes back into C's chest
  //  · PUSH KICK — after killing B, the next one (C, struck next with `pose: "auto"` ≥ 0.95 s later) is at kick range: ~0.5 s after
  //    the kill a push kick sits it down, and the next blow steps in and finishes it on the floor (kick → step in → head blow)
  // `space: false` on the kill strike forbids one; `space: true` asks for one wherever it fits.
  function addSpaceKicks14(S) {
    const M = H.MATRIX;
    const busy = (C, t0, t1) => (C.do || []).some((r) => r.t > t0 && r.t < t1) || S.list.some((X) => X !== C && (X.do || []).some((r) => (r.strike && r.strike.target === C.key) && r.t > t0 && r.t < t1)) ||
      (S.shot.stage.objects || []).some((o) => o.type === "gunfire" && ((o.target === C.key) || (o.targets || []).includes(C.key)) && (o.shots || []).some((x) => { const tt = typeof x === "number" ? x : x && x.t; return tt > t0 && tt < t1; }));
    const still = (C, t0, t1) => { const p0 = posBefore(C, t0), p1 = posBefore(C, t1); return Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) < 0.5 && !(C.do || []).some((r) => r.go && r.t < t1 && r.t + (r.go.dur || 1) > t0); };
    const standing = (C, T) => { if (C.ride || C._woG || targetLow(C, T) || knockAt(S, C, T)) return false; return !(C.do || []).some((r) => r.t <= T && (r.down || r.emerge || r.on || r.attach || r.cycle)); };
    const laterAuto = (C, t0) => S.list.every((X) => (X.do || []).every((r) => !(r.strike && r.strike.target === C.key && r.t >= t0) || r.strike.pose === "auto"));
    const dead = (C, T) => S.list.some((X) => (X.do || []).some((r) => r.strike && r.strike.target === C.key && r.t < T && (r.strike.weight || "heavy") === "kill"));
    for (const A of S.list) {
      if (!A._lv || !SPACE14[A._lv.level] || A.spec.kind === "zombie" || A.ride) continue;
      const strikes = (A.do || []).filter((q) => q.strike).sort((a, b) => a.t - b.t), add = [];
      for (let i = 0; i < strikes.length; i++) {
        const q = strikes[i], K = q.strike, T = q.t, B = K.target && S.actors[K.target];
        if (!B || B.spec.kind !== "zombie" || K.space === false || K._fin || K.clash || K.combo || K.ground || (K.weight || "heavy") !== "kill") continue;
        let pw = A.prop; for (const r of A.do) { if (r.t > T) break; if (r.prop !== undefined) pw = r.prop; }
        const ty = (typeof pw === "string" ? pw : pw && pw.type) || null, Wp = ty && M.WEAPON[ty]; if (Wp && Wp.fam === "sword") continue;
        const hs = hsStrike(S, A, T), face = faceBefore(A, T), [ax, ay] = posBefore(A, T), prevT = i ? strikes[i - 1].t : -9, nextQ = strikes[i + 1];
        if ((A.do || []).some((r) => r.go && r.t < T + 0.8 && r.t + (r.go.dur || 1) > T - 0.8)) continue; // the attacker set (not walking)
        const rate = K.space === true ? 1 : SPACE14[A._lv.level];
        const kickAt = (C, tK, pose, wind, side, step) => {
          const killW = strikeW("kill", K.tempo), kickW = strikeW("heavy", K.tempo);
          const nextWind = side < 0 ? T - killW.swing - killW.wind * 1.25 : nextQ ? nextQ.t - killW.swing - killW.wind * 1.25 : 99;
          const rec = nextWind > tK + kickW.hold + kickW.follow * 1.25 + 0.05; // room to recover before the next wind-up, else it flows straight into it
          return { t: +tK.toFixed(3), strike: { target: C.key, pose, wind, weight: "heavy", pt: "chest", vary: false, finisher: false, _space14: 1, down: "back", ...(step ? {} : { step: false }), ...(rec ? {} : { recover: false }), ...(K.tempo ? { tempo: K.tempo } : {}), hit: { getup: 0.9 } } };
        };
        // the BACK KICK at one right behind (B in front)
        const tB = T - 0.6;
        if (tB > 0.5 && T - prevT >= 1.0 && Math.sign(posBefore(B, T)[0] - ax) === face && !(A.do || []).some((r) => (r.face !== undefined || r.slide) && r.t > tB - 0.4 && r.t < T)) {
          const J = joints(POSE.back_kick()), heel = J.foot.reduce((m, f) => (f[0] < m[0] ? f : m), J.foot[0]);
          for (const C of S.list) {
            if (C === B || C === A || C.spec.kind !== "zombie" || dead(C, tB) || !standing(C, tB) || (C.ground || null) !== (A.ground || null)) continue;
            const [cx, cy] = posBefore(C, tB), hc = hsStrike(S, C, tB); if (Math.sign(cx - ax) !== -face || Math.abs(cy - ay) > 12 * hs) continue;
            let Pc; try { Pc = poseOf(poseBefore(C, tB)); } catch (e) { Pc = POSE.z_stand(); }
            // the heel in "behind" units: x measured away from the face (back = +), so the back kick's heel [−46, −45] becomes [46, −45]
            const Jc = joints(Pc), fc = faceBefore(C, tB), u = (p) => [((cx + fc * p[0] * hc) - ax) * -face / hs, ((cy + p[1] * hc) - ay) / hs], a = u(Jc.sh), b = u(Jc.hip), hl = [-heel[0], heel[1]];
            // the trunk's x at the heel's height (shoulder → hip): the hero eases back ≤ 14 units (or in ≤ 8) so the heel lands 2 units
            // into it, and eases back onto his spot after the kick (the kill in front lands as written)
            const w = (hl[1] - a[1]) / ((b[1] - a[1]) || 1); if (w < -0.15 || w > 1.15) continue; // the heel at its chest / belly height
            const ease = a[0] + Math.max(0, Math.min(1, w)) * (b[0] - a[0]) + 2 - hl[0]; if (ease < -8 || ease > 14) continue;
            const tEnd = tB + 0.1 + 0.9 + 0.9 + 1.1 + 0.2;
            if (busy(C, tB - 0.3, tEnd) || !still(C, tB - 0.3, tEnd) || !laterAuto(C, tB) || vrnd(S, A, tB, "sk3") >= rate) continue;
            add.push(kickAt(C, tB, "back_kick", "back_kick_load", -1, false));
            if (Math.abs(ease) > 0.5) { const kw = strikeW("heavy", K.tempo); add.push({ t: +(tB - kw.swing - 0.16).toFixed(3), slide: { d: +Math.abs(ease).toFixed(2), dir: -face * Math.sign(ease), dur: 0.16 } }, { t: +(tB + kw.hold + 0.04).toFixed(3), slide: { d: +Math.abs(ease).toFixed(2), dir: face * Math.sign(ease), dur: 0.2 } }); }
            break;
          }
        }
        // the PUSH KICK at the next one after the kill
        const C = nextQ && nextQ.strike && nextQ.strike.target && S.actors[nextQ.strike.target];
        if (C && C !== B && C.spec.kind === "zombie" && nextQ.strike.pose === "auto" && (nextQ.strike.weight || "heavy") === "kill" && nextQ.t - T >= 0.95) {
          const tK = T + Math.max(0.5, Math.min(0.62, (nextQ.t - T) * 0.45));
          if (nextQ.t - tK < 0.45 || (C.ground || null) !== (A.ground || null) || !standing(C, tK) || dead(C, tK)) continue;
          const [cx, cy] = posBefore(C, tK); if (Math.sign(cx - ax) !== faceBefore(A, tK) || Math.abs(cy - ay) > 12 * hs) continue;
          const d = Math.abs(cx - ax) / hs; if (d < 36 || d > 80) continue; // the feet 36–80 units apart: the kick's own step-in closes the rest
          if (busy(C, tK - 0.3, nextQ.t - 0.01) || !still(C, tK - 0.3, nextQ.t) || !laterAuto(C, tK) || vrnd(S, A, tK, "sk2") >= rate) continue;
          const k = kickAt(C, tK, "push_kick", "front_kick_load", 1, true), td = tK + 0.12; k.strike.hit.getup = +Math.max(0.3, Math.min(1.2, nextQ.t - (td + 0.9) + 0.4)).toFixed(2);
          add.push(k);
        }
      }
      if (add.length) A.do = [...A.do, ...add].sort((a, b) => a.t - b.t);
    }
  }
  function slidesBefore(B, T, hb) {
    if (!M7()) return 0;
    let dx = 0;
    for (const q of B.do || []) { if (q.t >= T) break; if (q.slide) { const u = clamp((T - q.t) / (q.slide.dur ?? 0.35), 0, 1); dx += (q.slide.dir ?? faceBefore(B, q.t)) * (q.slide.d ?? 10) * hb * (1 - (1 - u) * (1 - u)); } }
    return dx;
  }