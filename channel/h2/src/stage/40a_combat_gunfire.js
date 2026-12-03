  // ================================================================ COMBAT (H2-E021 soldier, 2026-10-30)
  // README 2026-10-29: the dead are put down on screen (≥ 2 rescue kills per video + one job-based mass kill) — cartoon-like,
  // never gory: no blood, no wounds; a hit is a dry dust puff, the body drops and lies still with closed eyes.
  // Guide: H2_SHOT_GUIDE "Combat". Pieces here:
  //   gunArms      a gun in hand is carried at the ready through walks, runs and plain poses (arm 1 at the chest, muzzle low)
  //   down step    { t, down: "back"|"fwd"|"fold" | { style, dur? (0.9) } } — hit → knees / fall → lying still, eyes closed
  //   on step      { t, on: { actor, at?: "shoulders", dx?, dy? } | null } — a body carried across the shoulders (pose draped)
  //   crowd kill   C.kill = { at, dur, n | frac, order: near|sweep|far|front|random, from, dir, style, fx } (or an array of waves)
  //   gunfire      muzzle flash, smoke, ejected brass, tracers and recoil for an actor's gun or a vehicle's mounted gun
  //   bullet_hit   a dry puff where a round lands: body | ground | metal | water | glass
  //   glass_crack  a crack running across glass, growing with keys (the lobby glass, Day 21 → 30)
  //   VEH apc      an olive armoured car with a roof hatch and a heavy machine gun (gun / yaw / glow keys, gunner seat "hatch")
  //   VEH army_truck  an olive army truck with a canvas tilt
  const { GUN, isGun, gunMuzzle } = H;
  function gunArms(pose, st) {
    const pr = st.prop, type = pr && (typeof pr === "string" ? pr : pr.type);
    if (!type || !isGun(type) || type === "pistol" || pose.aim != null || pose.gunFree) return pose;
    if (typeof pr === "object" && (pr.hold === "free" || (pr.hand ?? 1) !== 1)) return pose;
    return { ...pose, gunHold: (typeof pr === "object" && pr.hold) || "ready" };
  }
  // the fall: key poses after the hit (times for a 0.9 s fall; `dur` scales them)
  const DOWN = {
    back: [["hit_chest", 0.1], ["fall_back", 0.42], ["lie_back", 0.8]],
    fwd: [[{ lean: 30, bob: 4, ht: 20, legs: [{ a: 20, k: 30 }, { a: -24, k: 16 }], arms: [{ a: -40, e: 20 }, { a: -50, e: 30 }] }, 0.1], ["fold", 0.46], ["lie_front", 0.84]],
    fold: [[{ lean: 8, ht: 24, bob: 6, legs: [{ a: 10, k: 30 }, { a: -8, k: 24 }], arms: [{ a: 30, e: 20 }, { a: 20, e: 30 }] }, 0.12], ["fold", 0.5], ["lie_side", 0.88]],
    // ground-fight kit: a body already on the floor — killed face down / on its back: one jolt, then flat and still
    flat: [[{ lean: -6, rot: 90, pivot: [0, 0], lift: 0, ht: -60, legs: [{ a: 6, k: 10 }, { a: -4, k: 12 }], arms: [{ ik: [-8, -90], elbow: "fwd" }, { ik: [-4, -80], elbow: "fwd" }] }, 0.06], ["z_prone_dead", 0.34]],
    still: [], // ground-fight kit: stays exactly as it was hit (the eyes close) — a body lying along the depth
    legs: [["z_legs_buckle", 0.22], [{ lean: 64, bob: 24, ht: -20, legs: [{ ik: [8, 0], bend: "fwd" }, { ik: [-12, 0], bend: "fwd" }], arms: [{ ik: [30, -2], elbow: "down" }, { ik: [26, -2], elbow: "down" }] }, 0.5], ["z_prone_reach", 0.86]],
    flat_back: [[{ lean: 0, rot: -90, pivot: [0, 0], lift: 0, ht: 14, legs: [{ a: 8, k: 20 }, { a: 4, k: 10 }], arms: [{ a: 100, e: -10 }, { a: 80, e: -20 }] }, 0.06], ["lie_back", 0.34]],
  };
  // knocked down, not killed (owner 2026-10-31): the blow drives it back a few stumbling steps and it sits down hard on its
  // backside, hands propped behind — never laid out flat like the dead — so it can scramble straight back up
  const SIT_BACK = { lean: -18, bob: 41, legs: [{ ik: [38, -1], bend: "up" }, { ik: [28, -1], bend: "up" }], arms: [{ a: -38, e: -4 }, { a: -30, e: -2 }] };
  DOWN.sit = [[{ lean: -22, bob: 6, ht: -10, legs: [{ a: 26, k: 24 }, { a: -14, k: 30 }], arms: [{ a: 70, e: 24 }, { a: 52, e: 34 }] }, 0.12],
    [{ lean: -20, bob: 26, ht: -6, legs: [{ a: 62, k: 86 }, { a: 44, k: 74 }], arms: [{ a: 30, e: 20 }, { a: -10, e: 10 }] }, 0.32],
    [SIT_BACK, 0.48], [{ ...SIT_BACK, lean: -12 }, 0.6]];
  // getting back up from each fall: the lying pose, then two stages, then the pose it rises into
  const RISE = { back: ["lie_back", "sit_floor", "crouch"], fwd: ["lie_front", "crawl", "kneel"], fold: ["lie_side", "kneel", "crouch"],
    sit: [{ ...SIT_BACK, lean: -12 }, { lean: 26, bob: 36, legs: [{ ik: [22, -1], bend: "up" }, { ik: [12, -1], bend: "up" }], arms: [{ a: 40, e: 30 }, { a: 30, e: 36 }] }, "crouch"] };
  RISE.side = RISE.fold;
  function downJ(style, tau, J0, dur, skip) {
    let K = DOWN[style] || DOWN.fold; const k = (dur ?? 0.9) / 0.9;
    if (skip) K = K.slice(skip); // M13: a runner's spin / knees fall starts at its second key (no upright beat)
    // motion 7: a body already low (kneeling over someone, crouched) skips the standing recoil keys — it does not pop up first
    if (M7() && J0 && J0.head && J0.head.c[1] > -62 && LOW_SKIP[style]) K = K.slice(LOW_SKIP[style]);
    let J = J0, prevT = 0;
    for (const [p, at] of K) {
      const T = at * k, Jn = joints(typeof p === "string" ? POSE[p]() : p);
      if (tau >= T) { J = Jn; prevT = T; continue; }
      return blendJ(J, Jn, smooth(clamp((tau - prevT) / Math.max(0.01, T - prevT), 0, 1)));
    }
    return J;
  }
  const LOW_SKIP = { back: 1, fwd: 1, fold: 1, sit: 2, spin: 1, knees: 1, thrown: 1 };
  // motion 8 (fight variety, guide/fight-variety.md): falls that follow the blow — crumple (a chop from above: the legs go,
  // straight down, curled on its side), knees (a thrust: onto its knees, a beat, then over), spin (a swing: twisted round,
  // arms flung, onto its back), thrown (a rising blow / a kick: lifted back, lands flat further off)
  DOWN.crumple = [[{ lean: 6, bob: 20, ht: 28, legs: [{ a: 24, k: 46 }, { a: -8, k: 40 }], arms: [{ a: 12, e: 10 }, { a: 6, e: 14 }] }, 0.16], [{ lean: 34, bob: 44, ht: 20, legs: [{ a: 74, k: 124 }, { a: 44, k: 116 }], arms: [{ a: 36, e: 20 }, { a: 24, e: 30 }] }, 0.46], ["lie_side", 0.86]];
  DOWN.knees = [[{ lean: -4, bob: 8, ht: 24, legs: [{ a: 14, k: 22 }, { a: -8, k: 18 }], arms: [{ a: 24, e: 14 }, { a: 16, e: 12 }] }, 0.12], [{ lean: 12, bob: 36, ht: 26, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ a: 16, e: 6 }, { a: 8, e: 10 }] }, 0.4], [{ lean: 16, bob: 36, ht: 30, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ a: 14, e: 6 }, { a: 6, e: 10 }] }, 0.6], ["lie_side", 0.95]];
  DOWN.spin = [[{ lean: -10, bob: 4, ht: 30, legs: [{ a: 18, k: 8 }, { a: -24, k: 6 }], arms: [{ a: 150, e: 20 }, { a: -50, e: 10 }] }, 0.12], [{ lean: 36, bob: 16, ht: -16, legs: [{ a: -14, k: 30 }, { a: 34, k: 54 }], arms: [{ a: 130, e: 40 }, { a: 60, e: 20 }] }, 0.42], ["lie_back", 0.86]];
  DOWN.thrown = [["hit_chest", 0.06], [{ lean: -58, bob: 8, ht: -24, legs: [{ a: 54, k: 18 }, { a: 34, k: 30 }], arms: [{ a: 160, e: 10 }, { a: 140, e: 22 }] }, 0.3], ["lie_back", 0.62]];
  const V_FALL = { down: ["crumple", "knees", "fold"], side: ["spin", "fold", "back"], back: ["spin", "fold", "crumple"], thrust: ["back", "knees", "thrown"], up: ["thrown", "back", "spin"] };
  const V_GUNFALL = ["back", "knees", "crumple", "spin", "fold"];
  const V_ALT = { back: ["back", "spin", "thrown"], fold: ["fold", "crumple", "knees"], fwd: ["fwd", "knees", "crumple"] };
  const downStyleOf = (seedish) => (M8() ? ["back", "fold", "fwd", "crumple", "knees", "spin"][Math.floor(Math.abs(seedish * 7.13) % 6)] : ["back", "fold", "fwd", "fold"][Math.floor(Math.abs(seedish * 7.13) % 4)]); // motion 8: more falls in a crowd kill
  // the dead eyes close once a body has dropped (a puppet "switched off", not a wound)
  const downExpr = (tau, dur) => (tau > (dur ?? 0.9) * 0.55 ? { eyes: "closed", mouth: "none", noBlink: true } : null);
  function crowdKills(C, members) {
    if (C._kills && C._kills.length === members.length) return C._kills;
    const out = new Array(members.length).fill(null);
    const waves = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : [];
    for (const W of waves) {
      const pre38 = W.burn ? out.slice() : null; // H2-E038 pass A: kill `burn`
      if (W.fire && OBJ.__fireKills) { OBJ.__fireKills(C, members, W, out, crowdState, downStyleOf); if (pre38 && OBJ.__e38burn) OBJ.__e38burn(W, out, pre38); continue; } // H2-E036 pass B (opt-in): killed when the fuel_sheet's fire reaches them
      if (W.train && OBJ.__trainKills) { OBJ.__trainKills(C, members, W, out); continue; } // H2-E037 pass B (opt-in): killed when the coaster_train's leading end reaches them
      if ((W.trample || W.sink) && OBJ.__e38bKills) { OBJ.__e38bKills(C, members, W, out); continue; } // H2-E038 pass B (opt-in): trampled by a herd / sucked into a grain funnel
      if (W.harvest && OBJ.__hvKills) { OBJ.__hvKills(C, members, W, out); continue; } // H2-E038 v08 (opt-in): taken down by a combine harvester header
      if (W.shock && OBJ.__sp01Ekills) { OBJ.__sp01Ekills(C, members, W, out); continue; } // H2-SP01 pass E (opt-in): folded into the water by a water_surge
      if (W.under && OBJ.__e19cKills) { OBJ.__e19cKills(C, members, W, out, crowdState, downStyleOf); continue; } // H2-E019 pass C (opt-in): buried by the roof_fold slab that lands on them
      if (W.sweep && OBJ.__e43sweep) { OBJ.__e43sweep(C, members, W, out); continue; } // H2-E043 pass B (opt-in): under the moving plate_piece's leading edge (99zq_e043B_1launch.js)
      const at = W.at || 0, dur = W.dur ?? 3, from = W.from || [960, 600];
      const alive = members.map((m, i) => i).filter((i) => out[i] == null);
      const key = (i) => {
        const m = members[i], p = crowdState(C, m, at);
        switch (W.order || "near") {
          case "sweep": return (W.dir || 1) * p.x;
          case "far": return -Math.hypot(p.x - from[0], (p.y - from[1]) * 1.6);
          case "front": return -p.y;
          case "random": return (m.ph * 977.31) % 1;
          default: return Math.hypot(p.x - from[0], (p.y - from[1]) * 1.6);
        }
      };
      const ks = alive.map((i) => [i, key(i)]).sort((a, b) => a[1] - b[1]);
      const n = Math.min(ks.length, W.n ?? Math.round(ks.length * (W.frac ?? 1)));
      ks.slice(0, n).forEach(([i], r) => {
        const m = members[i], jit = ((m.ph * 131.7) % 1) * (W.jitter ?? 0.12);
        out[i] = { t: at + (n > 1 ? (dur * r) / (n - 1) : 0) + jit, style: W.style && W.style !== "mix" ? W.style : downStyleOf(m.ph), fx: W.fx !== false, dur: W.fall ?? 0.8 };
      });
      if (W.drag && C._m30 && OBJ.__m30drag) OBJ.__m30drag.wave(W, ks.slice(0, n).map(([i]) => i), out); // motion 30 E4 (opt-in): dragged down into the crowd
      if (pre38 && OBJ.__e38burn) OBJ.__e38burn(W, out, pre38); // H2-E038 pass A
    }
    if (C._m18 && OBJ.__m18A) OBJ.__m18A.vary(C, members, out); // motion 18 pass A: plain / fire waves — no fall style over 40 %, a dense wave spread to ≤ 12 kills/s
    return (C._kills = out);
  }
  // a dry dust puff on a body (figure units, inside the figure group): no blood, gone in a fifth of a second
  function bodyPuff(F, J, tau, show) {
    if (!F._puff) { F._puff = el("path", { fill: "none", stroke: "#e7e0cf", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, F.g); F._puffC = el("circle", { fill: "#d8cfbb", opacity: 0 }, F.g); }
    if (!show || tau < 0 || tau > 0.22) { F._puff.setAttribute("opacity", 0); F._puffC.setAttribute("opacity", 0); return; }
    const c = bodyPt(J, "chest"), u = tau / 0.22, r = 3 + 9 * u;
    let d = "";
    for (let k = 0; k < 6; k++) { const a = -1.3 + k * 0.52, r0 = r * 0.6, r1 = r * 1.15; d += `M${(c[0] + Math.cos(a) * r0).toFixed(1)},${(c[1] + Math.sin(a) * r0).toFixed(1)} L${(c[0] + Math.cos(a) * r1).toFixed(1)},${(c[1] + Math.sin(a) * r1).toFixed(1)} `; }
    F._puff.setAttribute("d", d); F._puff.setAttribute("opacity", (1 - u).toFixed(3));
    F._puffC.setAttribute("cx", c[0].toFixed(1)); F._puffC.setAttribute("cy", c[1].toFixed(1)); F._puffC.setAttribute("r", (r * 0.7).toFixed(1)); F._puffC.setAttribute("opacity", (0.55 * (1 - u)).toFixed(3));
  }

  // ---- gunfire
  // { type: "gunfire", actor | vehicle: "<vehicle object id>", kind?: rifle|silenced|shotgun|pistol|hmg (default: the held gun's),
  //   shots: [t…], bursts: [[t0, n, gap?]] (gap default: rifle 0.11, hmg 0.085), tracer?: true | [x, y] | false (hmg: every 3rd), tracerBack?: true (tracers behind the actors),
  //   brass?: false, floor?: y (where the brass lands; default the shooter's feet / the vehicle's wheels), recoil?: false,
  //   size?: 1 (flash), smoke?: false, brassLife?: s (2.5) }
  const FIRE = {
    rifle: { gap: 0.11, flash: 0.05, size: 1, brass: [2.2, 0.9], recoil: { lean: -4, ht: -3, dur: 0.15 }, smoke: 0.3 },
    silenced: { gap: 0.4, flash: 0.1, size: 0.35, brass: [2.4, 0.9], recoil: { lean: -3, ht: -2, dur: 0.14 }, smoke: 0.22, quiet: true },
    shotgun: { gap: 0.6, flash: 0.08, size: 1.5, brass: [3, 1.4], recoil: { lean: -12, ht: -6, dur: 0.32 }, smoke: 0.5, red: true },
    pistol: { gap: 0.25, flash: 0.04, size: 0.7, brass: [1.6, 0.8], recoil: { lean: -2, ht: -4, dur: 0.12 }, smoke: 0.2 },
    hmg: { gap: 0.085, flash: 0.06, size: 1.6, brass: [4, 1.6], recoil: { lean: -2.5, ht: -1, dur: 0.1 }, smoke: 0.45, tracerEvery: 3 },
    // H2-E022 crossbow: no flash, smoke or brass — the bolt itself flies (to `tracer: [x, y]` in 0.14 s, else straight on)
    bolt: { gap: 1.6, flash: 0, size: 0, brass: [0, 0], recoil: { lean: -2, ht: -2, dur: 0.12 }, smoke: 0, bolt: true },
  };
  function shotTimes(o) {
    if (o._ts) return o._ts;
    const kind = fireKind(o), F = FIRE[kind] || FIRE.rifle, out = [...(o.shots || [])];
    for (const [t0, n, gap] of o.bursts || []) for (let i = 0; i < n; i++) out.push(t0 + i * (gap ?? F.gap));
    return (o._ts = out.sort((a, b) => a - b));
  }
  function fireKind(o) {
    if (o.kind) return o.kind;
    if (o.vehicle) return "hmg";
    if (H2_E029CQB) { const k2 = H2_E029CQB.kind2(o); if (k2) return k2; } // H2-E029 CQB kit: the gun in hand 0
    const A = o._stage && o._stage.actors[o.actor], pr = A && (A.prop || (A.do || []).map((s) => s.prop).find((p) => p));
    const type = pr && (typeof pr === "string" ? pr : pr.type);
    if (pr && typeof pr === "object" && pr.suppressor && GUN[type] && GUN[type].kind !== "shotgun") return "silenced"; // H2-E032 engine pass A: a suppressed carbine / pistol fires `silenced`
    return (GUN[type] && GUN[type].kind) || "rifle";
  }
  // where the shot leaves: stage point, world angle (deg, 0 = right, + = down), eject port, px per unit
  function muzzleNow(o, t, S) {
    if (o.vehicle) { const ob = S.objs.find((x) => x.o.id === o.vehicle); return ob ? vehGun(ob.o, t, S, o.weapon) : null; }
    const A = S.actors[o.actor];
    if (!A || !A.J || !A.cur || A.cur.hidden) return null;
    const prop = (H2_E029CQB && H2_E029CQB.gunProp(A, o)) || (A.cur.prop ? (typeof A.cur.prop === "string" ? { type: A.cur.prop, hand: 1 } : A.cur.prop) : null), m = gunMuzzle(A.J, prop); // H2-E029 CQB kit: a gun in hand 0 (prop2)
    if (!m) return null;
    const hs = (A.cur.rideS || A.cur.sNow) * (A.spec.height || 1), f = A.cur.face || 1;
    const P2 = (q) => [A.cur.x + f * q[0] * hs, A.cur.y + q[1] * hs];
    return { p: P2(m.p), eject: P2(m.eject), ang: f > 0 ? m.ang : 180 - m.ang, k: hs, f, floor: A.cur.y };
  }
  function makeGunfire(g, o) {
    const E = { g };
    E.smoke = Array.from({ length: 8 }, () => el("circle", { fill: "#cfcac0", opacity: 0 }, g));
    // `tracerBack: true` (2026-11-23, E029 backlog): the tracers run in the BACK layer (behind every actor / occluder, e.g. rounds passing
    // behind the people in the foreground) while the flash, smoke and brass stay with the gun
    const tg = o.tracerBack && o._stage && o._stage.back ? el("g", {}, o._stage.back) : g;
    E.tr = Array.from({ length: 4 }, () => ({ o: el("path", { fill: "none", stroke: "#ffb347", "stroke-linecap": "round", opacity: 0 }, tg), i: el("path", { fill: "none", stroke: "#fff6c8", "stroke-linecap": "round", opacity: 0 }, tg) }));
    E.brass = Array.from({ length: o.vehicle ? 60 : 26 }, () => el("rect", { fill: "#d9a63a", stroke: "#6b4a12", opacity: 0 }, g));
    E.halo = el("circle", { fill: "#ffd77a", opacity: 0 }, g);
    E.star = el("path", { fill: "#ffc23a", stroke: "#f07d1a", "stroke-width": 1, "stroke-linejoin": "round", opacity: 0 }, g);
    E.core = el("path", { fill: "#fffbe6", opacity: 0 }, g);
    E.puff = el("circle", { fill: "#e9e4d8", opacity: 0 }, g);
    E.bolt = el("path", { fill: "none", stroke: "#2b2b2b", "stroke-linecap": "round", opacity: 0 }, g); E.vanes = el("path", { fill: "#f2f2ee", stroke: "#141414", opacity: 0 }, g);
    return E;
  }
  function drawGunfire(E, o, t, on, S) {
    const hideAll = () => { [E.halo, E.star, E.core, E.puff].forEach((e) => e.setAttribute("opacity", 0)); E.smoke.forEach((e) => e.setAttribute("opacity", 0)); E.brass.forEach((e) => e.setAttribute("opacity", 0)); E.tr.forEach((x) => { x.o.setAttribute("opacity", 0); x.i.setAttribute("opacity", 0); }); };
    const M = on ? muzzleNow(o, t, S) : null;
    if (!M) { hideAll(); E.bolt.setAttribute("opacity", 0); E.vanes.setAttribute("opacity", 0); return; }
    const kind = fireKind(o), F = FIRE[kind] || FIRE.rifle, ts = shotTimes(o), k = M.k, a = M.ang * D2R, dir = [Math.cos(a), Math.sin(a)];
    let last = -1; for (let i = 0; i < ts.length; i++) if (ts[i] <= t) last = i; else break;
    // muzzle flash: a spiked star along the bore (bigger forward), a white core, a warm halo — or the silenced rifle's little puff
    const age = last >= 0 ? t - ts[last] : 99, fd = F.flash;
    if (age < fd && !F.quiet) {
      const sz = (o.size ?? 1) * F.size * k, r = rng(hash("mf" + last + (o.actor || o.vehicle)));
      let d = "";
      const N = 9;
      for (let i = 0; i < N * 2; i++) {
        const th = (i / (N * 2)) * Math.PI * 2, out = i % 2 === 0;
        const fwd = Math.max(0, Math.cos(th)), len = out ? (3 + 6 * fwd * fwd + 2.4 * r()) : 1.4 + 0.6 * fwd;
        const lx = Math.cos(th) * len * (out ? 1 + 1.2 * fwd : 1), ly = Math.sin(th) * len * 0.62;
        const x = M.p[0] + (lx + 2) * sz * dir[0] - ly * sz * dir[1], y = M.p[1] + (lx + 2) * sz * dir[1] + ly * sz * dir[0];
        d += (i ? " L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
      }
      E.star.setAttribute("d", d + " Z"); E.star.setAttribute("opacity", 1); E.star.setAttribute("fill", F.red ? "#ff9a3a" : "#ffc23a");
      const cx = M.p[0] + 3 * sz * dir[0], cy = M.p[1] + 3 * sz * dir[1];
      E.core.setAttribute("d", `M${(cx - 2.6 * sz).toFixed(1)},${cy.toFixed(1)} a${(2.6 * sz).toFixed(1)},${(1.7 * sz).toFixed(1)} 0 1,0 ${(5.2 * sz).toFixed(1)},0 a${(2.6 * sz).toFixed(1)},${(1.7 * sz).toFixed(1)} 0 1,0 ${(-5.2 * sz).toFixed(1)},0 Z`); E.core.setAttribute("opacity", 1);
      E.halo.setAttribute("cx", cx.toFixed(1)); E.halo.setAttribute("cy", cy.toFixed(1)); E.halo.setAttribute("r", (13 * sz).toFixed(1)); E.halo.setAttribute("opacity", (0.35 * (1 - age / fd)).toFixed(3));
    } else { E.star.setAttribute("opacity", 0); E.core.setAttribute("opacity", 0); E.halo.setAttribute("opacity", 0); }
    // H2-E022: the crossbow bolt in flight (dark shaft, white vanes): to the `tracer` point in 0.14 s, else 0.3 s straight on
    if (F.bolt && last >= 0 && o.boltFly !== false) { // archery 2026-11-23: boltFly false = the bolt is an OBJ arrow (crossbow `shoot`)
      if (!E._bolt || E._bolt.i !== last) { let dv = [Math.cos(M.ang * D2R), Math.sin(M.ang * D2R)], L = 2400; if (Array.isArray(o.tracer)) { const dx = o.tracer[0] - M.p[0], dy = o.tracer[1] - M.p[1]; L = Math.hypot(dx, dy) || 1; dv = [dx / L, dy / L]; } E._bolt = { i: last, p0: M.p.slice(), dv, L, T: Array.isArray(o.tracer) ? 0.14 : 0.3 }; }
      const B = E._bolt, u = (t - ts[last]) / B.T;
      if (u >= 0 && u <= 1) {
        const k = M.k, hd = [B.p0[0] + B.dv[0] * B.L * u, B.p0[1] + B.dv[1] * B.L * u], tl = [hd[0] - B.dv[0] * 20 * k, hd[1] - B.dv[1] * 20 * k], nx = -B.dv[1], ny = B.dv[0];
        E.bolt.setAttribute("d", `M${tl[0].toFixed(1)},${tl[1].toFixed(1)} L${hd[0].toFixed(1)},${hd[1].toFixed(1)}`); E.bolt.setAttribute("stroke-width", (1.1 * k).toFixed(2)); E.bolt.setAttribute("opacity", 1);
        const v = (a, b) => `${(tl[0] + B.dv[0] * a * k + nx * b * k).toFixed(1)},${(tl[1] + B.dv[1] * a * k + ny * b * k).toFixed(1)}`;
        E.vanes.setAttribute("d", `M${v(0, 0)} L${v(3.4, 0)} L${v(0.6, -1.8)} Z M${v(0, 0)} L${v(3.4, 0)} L${v(0.6, 1.8)} Z`); E.vanes.setAttribute("stroke-width", (0.3 * k).toFixed(2)); E.vanes.setAttribute("opacity", 1);
      } else { E.bolt.setAttribute("opacity", 0); E.vanes.setAttribute("opacity", 0); }
    } else { E.bolt.setAttribute("opacity", 0); E.vanes.setAttribute("opacity", 0); }
    // the silenced cough: a small pale puff at the muzzle
    if (F.quiet && age < 0.25) { const u = age / 0.25, sz = k * (o.size ?? 1); E.puff.setAttribute("cx", (M.p[0] + dir[0] * (2 + 6 * u) * sz).toFixed(1)); E.puff.setAttribute("cy", (M.p[1] + dir[1] * (2 + 6 * u) * sz - 2 * u * sz).toFixed(1)); E.puff.setAttribute("r", ((1.5 + 4 * u) * sz).toFixed(1)); E.puff.setAttribute("opacity", (0.7 * (1 - u)).toFixed(3)); }
    else E.puff.setAttribute("opacity", 0);
    // smoke: one drifting puff per recent shot
    E.smoke.forEach((c, j) => {
      const i = last - j, sa = i >= 0 ? t - ts[i] : 99, life = 1.4;
      if (o.smoke === false || sa > life) { c.setAttribute("opacity", 0); return; }
      const u = sa / life, sp = (6 + 16 * Math.sqrt(u)) * k;
      c.setAttribute("cx", (M.p[0] + dir[0] * sp).toFixed(1)); c.setAttribute("cy", (M.p[1] + dir[1] * sp - 22 * u * k).toFixed(1));
      c.setAttribute("r", ((2 + 9 * u) * k * (F.quiet ? 0.6 : 1)).toFixed(1)); c.setAttribute("opacity", (F.smoke * (1 - u)).toFixed(3));
    });
    // tracers: a hot streak running out along the bore (every shot if `tracer`, every 3rd on a heavy gun)
    const trOn = o.tracer === false || F.bolt ? 0 : o.tracer || o._tg ? 1 : F.tracerEvery || 0;
    const trIdx = [];
    if (trOn) for (let i = last; i >= 0 && trIdx.length < E.tr.length; i--) { if (t - ts[i] > 0.14) break; if (trOn === 1 || i % trOn === 0) trIdx.push(i); }
    E.tr.forEach((x, j) => {
      const i = trIdx[j], sa = i != null ? t - ts[i] : 99;
      if (!trOn || sa > 0.14) { x.o.setAttribute("opacity", 0); x.i.setAttribute("opacity", 0); return; }
      let dv = dir, Lt = Infinity; const tp = gunTargetPt(o, i, S); if (tp) { const dx = tp[0] - M.p[0], dy = tp[1] - M.p[1], L = Math.hypot(dx, dy) || 1; dv = [dx / L, dy / L]; Lt = L; }
      // H2-E022 rev 3 (owner: "the rounds don't go at the dead"): a tracer aimed at a point stops there — it never flies on past
      const head = Math.min(Lt, 60 + sa * 5200), tail = Math.max(0, Math.min(head - 20, 60 + sa * 5200 - 150));
      const d = `M${(M.p[0] + dv[0] * tail).toFixed(1)},${(M.p[1] + dv[1] * tail).toFixed(1)} L${(M.p[0] + dv[0] * head).toFixed(1)},${(M.p[1] + dv[1] * head).toFixed(1)}`;
      x.o.setAttribute("d", d); x.i.setAttribute("d", d); x.o.setAttribute("stroke-width", (2.4 * k).toFixed(2)); x.i.setAttribute("stroke-width", (1 * k).toFixed(2));
      x.o.setAttribute("opacity", 0.8); x.i.setAttribute("opacity", 1);
    });
    // brass: each case jumps out of the ejection port, tumbles, lands and lies (a heavy gun pours a stream of them)
    const life = o.brassLife ?? 2.5, floor = o.floor ?? M.floor, [bw, bh] = F.brass;
    E.brass.forEach((c, j) => {
      const n = E.brass.length, i = last - ((last - j) % n + n) % n; // the newest shot that uses this slot
      const sa = i >= 0 && i <= last ? t - ts[i] : 99;
      if (o.brass === false || F.bolt || sa > life || sa < 0) { c.setAttribute("opacity", 0); return; }
      const r = rng(hash("br" + i + (o.actor || o.vehicle))), back = -M.f;
      const vx = back * (55 + 50 * r()) * k / 2.6, vy = -(80 + 60 * r()) * k / 2.6, gr = 700 * k / 2.6;
      const tl = (-vy + Math.sqrt(vy * vy + 2 * gr * Math.max(0, floor - M.eject[1]))) / gr; // time to the floor
      let x, y, rot;
      if (sa < tl) { x = M.eject[0] + vx * sa; y = M.eject[1] + vy * sa + 0.5 * gr * sa * sa; rot = sa * 1400 * (r() < 0.5 ? 1 : -1); }
      else { const s2 = sa - tl, slide = 1 - Math.exp(-s2 * 6); x = M.eject[0] + vx * tl + back * 9 * k * slide * (0.4 + r()); y = floor - (s2 < 0.18 ? Math.sin((s2 / 0.18) * Math.PI) * 3 * k : 0); rot = (tl * 1400 + r() * 180) % 180; }
      c.setAttribute("x", (-bw * k / 2).toFixed(2)); c.setAttribute("y", (-bh * k / 2).toFixed(2)); c.setAttribute("width", (bw * k).toFixed(2)); c.setAttribute("height", (bh * k).toFixed(2));
      c.setAttribute("stroke-width", (0.25 * k).toFixed(2)); c.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)})`);
      c.setAttribute("opacity", 1);
    });
  }

  // ---- bullet_hit: { x, y | actor + pt?: "chest"|"head"…, at: t | [t…], kind: body|ground|metal|water|glass, size?: 1 }
  function makeHit(g) { return { ring: el("circle", { fill: "none", stroke: "#efe7d4", opacity: 0 }, g), cl: el("circle", { fill: "#cbbfa6", opacity: 0 }, g), L: Array.from({ length: 8 }, () => el("path", { fill: "none", stroke: "#8a7a5c", "stroke-linecap": "round", opacity: 0 }, g)) }; }
  function drawHit(E, o, t, on, S) {
    const ats = Array.isArray(o.at) ? o.at : [o.at || 0];
    let a = null; for (const v of ats) if (t >= v && t - v < 0.5) a = v;
    const off = () => { E.ring.setAttribute("opacity", 0); E.cl.setAttribute("opacity", 0); E.L.forEach((p) => p.setAttribute("opacity", 0)); };
    if (!on || a == null) return off();
    let x = o.x, y = o.y, k = o.size || 1;
    const A = o.actor && S.actors[o.actor];
    if (A && A.J && A.cur) { const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), q = bodyPt(A.J, o.pt || "chest"); x = A.cur.x + A.cur.face * q[0] * hs; y = A.cur.y + q[1] * hs; k *= hs / 2.6; }
    else k *= (o.s || scaleAt(S.plate, y)) / 2.6;
    // a round into an actor with no drawn body this frame (still hidden — e.g. a crowd hand-off shown after the round — or not posed
    // yet) and no x / y of its own: no puff (it threw on x.toFixed, 2026-12-03 unpop crash)
    if (!Number.isFinite(x) || !Number.isFinite(y)) return off();
    const kind = o.kind || (A ? "body" : "ground"), u = (t - a) / (kind === "ground" || kind === "water" ? 0.5 : 0.25);
    if (u > 1) return off();
    const e = 1 - (1 - u) * (1 - u);
    const col = { body: ["#efe7d4", "#d8cfbb"], ground: ["#d9c7a0", "#b9a47a"], metal: ["#fff1a8", "#ffd25a"], water: ["#f4fbff", "#d6ecf6"], glass: ["#f4fbff", "#cfe6f2"] }[kind] || ["#efe7d4", "#d8cfbb"];
    E.ring.setAttribute("stroke", col[0]); E.cl.setAttribute("fill", col[1]);
    if (kind === "ground" || kind === "water") {
      // a spurt that jumps up and falls back (the sand jumps a metre ahead of the boot)
      E.ring.setAttribute("opacity", 0);
      E.cl.setAttribute("cx", x.toFixed(1)); E.cl.setAttribute("cy", (y - 10 * k * e).toFixed(1)); E.cl.setAttribute("r", ((4 + 10 * e) * k).toFixed(1)); E.cl.setAttribute("opacity", (0.75 * (1 - u)).toFixed(3));
      E.L.forEach((p, i) => { const ang = -Math.PI / 2 + (i - 3.5) * 0.18, h = (16 + (i % 3) * 7) * k * Math.sin(Math.min(1, u * 1.4) * Math.PI); p.setAttribute("d", `M${(x + Math.cos(ang) * 3 * k).toFixed(1)},${y.toFixed(1)} L${(x + Math.cos(ang) * h * 0.9).toFixed(1)},${(y + Math.sin(ang) * h).toFixed(1)}`); p.setAttribute("stroke", kind === "water" ? "#f4fbff" : "#b9a47a"); p.setAttribute("stroke-width", (2.2 * k).toFixed(2)); p.setAttribute("opacity", (1 - u).toFixed(3)); });
      return;
    }
    E.ring.setAttribute("cx", x.toFixed(1)); E.ring.setAttribute("cy", y.toFixed(1)); E.ring.setAttribute("r", ((3 + 14 * e) * k).toFixed(1)); E.ring.setAttribute("stroke-width", ((2.4 * (1 - u) + 0.4) * k).toFixed(2)); E.ring.setAttribute("opacity", (0.9 * (1 - u)).toFixed(3));
    E.cl.setAttribute("cx", x.toFixed(1)); E.cl.setAttribute("cy", y.toFixed(1)); E.cl.setAttribute("r", ((2 + 7 * e) * k).toFixed(1)); E.cl.setAttribute("opacity", (0.6 * (1 - u)).toFixed(3));
    E.L.forEach((p, i) => { const ang = (i / 8) * 6.283 + 0.4, r0 = (3 + 8 * e) * k, r1 = r0 + (kind === "metal" ? 12 : 6) * k * (1 - u * 0.5); p.setAttribute("d", `M${(x + Math.cos(ang) * r0).toFixed(1)},${(y + Math.sin(ang) * r0).toFixed(1)} L${(x + Math.cos(ang) * r1).toFixed(1)},${(y + Math.sin(ang) * r1).toFixed(1)}`); p.setAttribute("stroke", kind === "metal" ? "#ffd25a" : "#a99a7c"); p.setAttribute("stroke-width", (1.4 * k).toFixed(2)); p.setAttribute("opacity", (1 - u).toFixed(3)); });
  }

  // ---- glass_crack (the old `crack` = a quick radial star): { x, y, len (px), grow: [[t, 0..1]] (default fully grown), seed?, w?: px, color?, dir?: deg (main direction) }
  function makeCrack(g, o) {
    const r = rng(hash("crack" + (o.seed ?? 1))), segs = [], L = o.len || 300, main = ((o.dir ?? r() * 360) * Math.PI) / 180;
    const grow = (x, y, ang, len, depth, d0) => {
      let px = x, py = y, done = 0;
      while (done < len) {
        const st = Math.min(len - done, 10 + r() * 22), na = ang + (r() - 0.5) * 0.9, nx = px + Math.cos(na) * st, ny = py + Math.sin(na) * st;
        segs.push({ a: [px, py], b: [nx, ny], d0: d0 + done, d1: d0 + done + st, w: Math.max(0.6, 2.2 - depth * 0.7) });
        if (depth < 2 && r() < 0.28) grow(nx, ny, na + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.7), (len - done) * (0.3 + r() * 0.3), depth + 1, d0 + done + st);
        px = nx; py = ny; done += st;
      }
    };
    grow(o.x, o.y, main, L * 0.55, 0, 0); grow(o.x, o.y, main + Math.PI + (r() - 0.5) * 0.6, L * 0.45, 0, 0);
    if (o.star !== false) for (let i = 0; i < 4; i++) grow(o.x, o.y, main + 1 + i * 1.4 + r() * 0.4, L * 0.08, 2, 0);
    const P2 = segs.map(() => ({ s: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g), d: el("path", { fill: "none", stroke: o.color || "#5a6872", "stroke-linecap": "round", opacity: 0 }, g) }));
    return { segs, P: P2, max: Math.max(...segs.map((s) => s.d1)) };
  }
  function drawCrack(E, o, t, on) {
    const v = on ? clamp(keyAt(o.grow, t, 1), 0, 1) * E.max : 0, w = o.w || 1;
    E.segs.forEach((s, i) => {
      const p = E.P[i];
      if (v <= s.d0) { p.s.setAttribute("opacity", 0); p.d.setAttribute("opacity", 0); return; }
      const u = clamp((v - s.d0) / (s.d1 - s.d0), 0, 1), b = [lerp(s.a[0], s.b[0], u), lerp(s.a[1], s.b[1], u)];
      const d = `M${s.a[0].toFixed(1)},${s.a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)}`;
      p.s.setAttribute("d", d); p.d.setAttribute("d", d);
      p.s.setAttribute("stroke-width", (s.w * w * 2.4).toFixed(2)); p.s.setAttribute("opacity", 0.55);
      p.d.setAttribute("stroke-width", (s.w * w).toFixed(2)); p.d.setAttribute("opacity", 0.9);
    });
  }

  // ---- vehicles: the platoon's armoured car (olive, four big wheels, sloped glacis, roof hatch + heavy machine gun on a
  // pintle, ammunition boxes behind the hatch) and the convoy's army truck (olive cab, canvas tilt over the cargo bed).
  // apc keys: gun: [[t, elevation deg (− = up)]], yaw: [[t, deg]] (the barrel swung toward / away from camera: it shortens),
  // glow: [[t, 0..1]] (the barrel heating red), hatch seat "hatch" = the gunner standing waist-up (pose gunner; grip:
  // { obj: "<apc id>", hand: "both" } puts both hands on the spade grips as the gun moves), seat "roof" = standing on the roof.
  VEH.apc = { L: 340, color: "#5b6340", wheels: [[-122, 27], [-52, 27], [54, 27], [124, 27]], seats: { driver: [96, -64], hatch: [-46, -76], roof: [-100, -121], back: [-130, -60] },
    seatPose: { hatch: "gunner", roof: "stand", back: "sit_chair", driver: "sit_chair" },
    body: "M-168,-24 L-170,-106 L-152,-121 L66,-121 L134,-94 L169,-72 L170,-42 L160,-24 Z",
    glass: "M72,-114 L98,-114 L104,-106 L72,-106 Z M110,-102 L124,-102 L131,-95 L111,-95 Z",
    detail: "M-112,-119 L-112,-30 M64,-119 L64,-30 M-168,-70 L168,-70 M-150,-104 L-118,-104 L-118,-46 L-150,-46 Z",
    extra: [["M-168,-58 L169,-58 L170,-42 L160,-24 L-168,-24 Z", "shade"],
      ["M-155,-24 A33,33 0 0,1 -89,-24 Z M-85,-24 A33,33 0 0,1 -19,-24 Z M21,-24 A33,33 0 0,1 87,-24 Z M91,-24 A33,33 0 0,1 157,-24 Z", "#24271b"],
      ["M-64,-106 L4,-106 L4,-86 L-64,-86 Z", "#4b5236"], ["M-60,-102 L0,-102 M-30,-106 L-30,-86", "none"],
      ["M150,-72 L163,-72 L163,-61 L150,-61 Z", "#e9eef2"], ["M146,-75 L166,-75 M146,-58 L166,-58", "none"],
      ["M36,-127 L58,-127 L58,-121 L36,-121 Z", "#3a3f2b"], ["M40,-133 L44,-127 M48,-133 L52,-127", "none"],
      ["M-66,-125 L-26,-125 L-26,-121 L-66,-121 Z", "#3a3f2b"], ["M-68,-125 L-72,-152 L-62,-155 L-58,-125 Z", "#5b6340"],
      ["M-118,-137 L-86,-137 L-86,-121 L-118,-121 Z M-112,-151 L-84,-151 L-84,-137 L-112,-137 Z", "#556038"], ["M-108,-140 L-96,-140 M-102,-154 L-90,-154", "none"],
      ["M-171,-98 L-161,-98 L-161,-64 L-171,-64 Z", "#4b5236"], ["M168,-36 L176,-36 L176,-28 L168,-28 Z M-176,-36 L-168,-36 L-168,-28 L-176,-28 Z", "#2b2f22"]],
    light: [160, -66], exhaust: [-168, -34], glassFill: "#1b2026", glassAlpha: 0.9,
    gun: { pivot: [-22, -150], len: 68, grip: [-15, 1], eject: [2, 7] },
    make(V, o) {
      V.mast = el("path", { d: "M-140,-121 L-150,-236", stroke: INK, "stroke-width": 2, fill: "none" }, V.body);
      el("path", { d: "M-25,-121 L-23,-146", stroke: INK, "stroke-width": 7, "stroke-linecap": "round" }, V.body);
      el("path", { d: "M-25,-121 L-23,-146", stroke: "#3a3f2b", "stroke-width": 4, "stroke-linecap": "round" }, V.body);
      V.hgun = el("g", {}, V.body);
      const G = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 1.8, "stroke-linejoin": "round", "stroke-linecap": "round" }, V.hgun);
      G("M-6,4 L6,4 L6,16 L-6,16 Z", "#556038"); // ammo can on the cradle
      V.belt = el("path", { d: "M-4,4 C-2,-1 2,-2 4,-3", fill: "none", stroke: "#c9962e", "stroke-width": 3.2, "stroke-dasharray": "1.6 1", "stroke-linecap": "butt" }, V.hgun);
      G("M-10,-6 L17,-6 L17,6 L-10,6 Z", "#2b2e31"); // receiver
      G("M-15,-4 L-10,-4 M-15,4 L-10,4 M-16,-6 L-16,-2 M-16,2 L-16,6", "none", 2.4); // spade grips
      G("M17,-4.4 L41,-4.4 L41,4.4 L17,4.4 Z", "#3a3e42"); // perforated barrel jacket
      for (let x = 20; x < 40; x += 4.6) el("circle", { cx: x, cy: 0, r: 1.2, fill: "#14161a" }, V.hgun);
      V.hbarrelGlow = el("path", { d: "M41,0 L63,0", stroke: "#ff5a1a", "stroke-width": 8, "stroke-linecap": "round", opacity: 0 }, V.hgun);
      V.hbarrel = el("path", { d: "M41,0 L63,0", stroke: "#2b2e31", "stroke-width": 3.4, "stroke-linecap": "round" }, V.hgun);
      G("M62,-2.6 L68,-2.6 L68,2.6 L62,2.6 Z", "#1c1e20", 1.2); // flash hider
      G("M4,-6 L4,-9 L8,-9 L8,-6", "none", 1.4); // rear sight
    },
    draw(V, o, t) {
      const g = vehGunPose(o, t);
      V.hgun.setAttribute("transform", `translate(${(V.M.gun.pivot[0] + g.kick).toFixed(2)},${V.M.gun.pivot[1]}) rotate(${g.elev.toFixed(2)}) scale(${g.c.toFixed(3)},1)`);
      const gl = clamp(keyAt(o.glow, t, 0), 0, 1);
      V.hbarrelGlow.setAttribute("opacity", (0.55 * gl).toFixed(3));
      const mix = (a, b, u) => "#" + [0, 2, 4].map((i) => Math.round(lerp(parseInt(a.slice(1 + i, 3 + i), 16), parseInt(b.slice(1 + i, 3 + i), 16), u)).toString(16).padStart(2, "0")).join("");
      V.hbarrel.setAttribute("stroke", mix("#2b2e31", "#ff7a2a", gl));
      V.belt.setAttribute("stroke-dashoffset", (-(g.fired * 2.6) % 26).toFixed(2));
    } };
  // the mounted gun now: elevation, yaw foreshortening, recoil kick from the gunfire objects that name this vehicle
  function vehGunPose(o, t) {
    const elev = keyAt(o.gun, t, -4), yaw = keyAt(o.yaw, t, 0), c = Math.max(0.15, Math.cos(yaw * D2R));
    let kick = 0, fired = 0;
    const S = CUR;
    if (S && o.id) for (const ob of S.objs) if (ob.o.type === "gunfire" && ob.o.vehicle === o.id) { const ts = shotTimes(ob.o); for (const s of ts) { if (s <= t) { fired++; const a = t - s; if (a < 0.08) kick = Math.min(kick, -3 * (1 - a / 0.08)); } } }
    return { elev, yaw, c, kick, fired };
  }
  function vehGun(o, t, S, weapon) {
    const M = VEH[o.kind || "van"]; if (M && M.gunAt) return M.gunAt(o, t, S, weapon); if (!M || !M.gun) return null; // H2-E025: the tank's roof MG / main gun
    const [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1, g = vehGunPose(o, t), r = g.elev * D2R;
    const pv = [M.gun.pivot[0] + g.kick, M.gun.pivot[1]];
    const at = (q) => { const qx = q[0] * g.c; return [x + f * (pv[0] + qx * Math.cos(r) - q[1] * Math.sin(r)) * s, y + (pv[1] + qx * Math.sin(r) + q[1] * Math.cos(r)) * s]; };
    return { p: at([M.gun.len, 0]), eject: at(M.gun.eject), grip: at(M.gun.grip), ang: f > 0 ? g.elev : 180 - g.elev, k: s, f, floor: y };
  }
  VEH.army_truck = { L: 430, color: "#6b7048", cab: "#4f5636", wheels: [[-150, 26], [-92, 26], [150, 26]], seats: { driver: [158, -86], back: [-150, -60], back2: [-90, -60] },
    seatPose: { back: "sit_chair", back2: "sit_chair" },
    body: "M110,-30 L110,-152 L176,-152 Q190,-150 196,-132 L204,-98 Q212,-92 212,-76 L212,-30 Z",
    box: "M-212,-46 L-212,-196 Q-208,-208 -196,-208 L94,-208 Q106,-208 108,-196 L108,-46 Z",
    boxRibs: "M-150,-206 L-150,-50 M-80,-207 L-80,-50 M-10,-207 L-10,-50 M60,-206 L60,-50",
    glass: "M120,-142 L172,-142 L184,-106 L120,-106 Z", chassis: "M-212,-46 L110,-46 L110,-34 L-212,-34 Z",
    extra: [["M-212,-70 L108,-70 L108,-46 L-212,-46 Z", "#565b39"], ["M200,-60 L214,-60 L214,-44 L200,-44 Z", "#2b2f22"], ["M126,-84 L142,-84 L142,-78 L126,-78 Z", "#2b2f22"]],
    light: [206, -70], exhaust: [108, -36] };
  OBJ.vehicle.gripPt = (o, t, S) => { const g = vehGun(o, t, S); return g ? g.grip : [o.x, o.y]; };
  OBJ.gunfire = { make: (g, o) => makeGunfire(g, o), draw: (E, o, t, on, S) => drawGunfire(E, o, t, on, S) };
  OBJ.bullet_hit = { make: (g, o) => makeHit(g, o), draw: (E, o, t, on, S) => drawHit(E, o, t, on, S) };
  OBJ.glass_crack = { make: (g, o) => makeCrack(g, o), draw: (E, o, t, on) => drawCrack(E, o, t, on) };
