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

  // ================================================================ H2-E025 (tank commander, 2026-11-02): THE TANK
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E025 tank)". Pieces here:
  //   VEH tank        a main battle tank in side view: hull 7.7 m (430 units, a person = 100 = 1.8 m), turret roof 2.5 m, 120 mm
  //                   gun ≈ 5.2 m long (muzzle ≈ 2.8 m past the hull nose); plain olive steel, no numbers / markings / text.
  //                   Moving tracks (7 road wheels, sprocket, idler, return rollers, side skirts), turret yaw, gun elevation,
  //                   commander / loader / driver hatches, a roof machine gun, tool rack + sledgehammer, stowed tow cables,
  //                   start smoke, dust, mud (sink + lip + spray), ruts, thermal hot spots. `view: "front"` = head-on.
  //   OBJ tow_cable   a thick steel tow cable from a tank's hitch to a point / moving point (slack on the ground → taut)
  //   OBJ smoke_wall  the exhaust smoke screen (also vehicle key smoke_screen): a soft dense white wall rolling out, drifting,
  //                   thinning; figures inside are veiled by how deep they stand in it (depth slices sorted with the actors)
  //   OBJ sight_hud   the gunner's sight overlay, fixed to the frame (vignette, reticle, range ticks; no text)
  //   OBJ fuel_gauge  a round fuel dial (needle, red zone, pump glyph; no letters)
  //   look "thermal"  stage.look: the plate goes dark grey, the living glow white, the dead flat grey (actor / crowd / vehicle
  //                   `thermal: "hot"|"cold"|"off"` overrides; also usable without the look)
  let H2_E025 = null;
  {
    // rig units, ground y = 0, front = +x (face 1)
    const TK = { sp: [-194, -36, 22], id: [196, -39, 19], rw: [-160, -108, -56, -4, 48, 100, 152], rwY: -26, rwR: 19, rr: [-126, -16, 94], rrY: -54, rrR: 6,
      cx: -22, gp: [80, -118], glen: 290, mg: [-6, -158], by: -5.5 };
    const P2 = (c, r, a) => [c[0] + r * Math.cos(a * D2R), c[1] + r * Math.sin(a * D2R)];
    const fx2 = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    // the track belt's centre line, clockwise on screen (top run rear → front, round the idler, bottom run back, round the sprocket)
    const BELT = (() => {
      const [sx, sy, sr] = TK.sp, [ix, iy, ir] = TK.id, Rs = sr + 4, Ri = ir + 4, by = TK.by;
      const a1 = P2([ix, iy], Ri, 50), s1 = P2([sx, sy], Rs, 135), b0 = [TK.rw[6] + 8, by], b1 = [TK.rw[0] - 6, by];
      const d = `M${sx},${sy - Rs} L${ix},${iy - Ri} A${Ri},${Ri} 0 0,1 ${fx2(a1)} L${fx2(b0)} L${fx2(b1)} L${fx2(s1)} A${Rs},${Rs} 0 0,1 ${sx},${sy - Rs} Z`;
      const L = (ix - sx) + Ri * (140 * D2R) + Math.hypot(b0[0] - a1[0], b0[1] - a1[1]) + (b0[0] - b1[0]) + Math.hypot(s1[0] - b1[0], s1[1] - b1[1]) + Rs * (135 * D2R);
      const n = Math.round(L / 8.6), p = L / n;
      return { d, L, p };
    })();
    const OLIVE = "#5b6340";
    // the tank's own point (hull rig units, or a turret point with turret: true) → stage px at time t
    function tankPt(o, t, S, q, turret) {
      const M = VEH.tank, [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1;
      const { a: tl, pv } = vehTilt(M, o, t), sd = o.sink ? clamp(keyAt(o.sink, t, 0), 0, 1) * M.sinkDepth : 0;
      let px = q[0], py = q[1];
      if (turret) { const sx = turretSx(o, t); px = TK.cx + (px - TK.cx) * sx; }
      py += sd;
      if (tl) { const r = tl * D2R, dx = px - pv[0], dy = py - pv[1]; px = pv[0] + dx * Math.cos(r) - dy * Math.sin(r); py = pv[1] + dx * Math.sin(r) + dy * Math.cos(r); }
      return [x + f * px * s, y + py * s, s, f];
    }
    // turret yaw: the turret's side squeezes a little (to 0.8) and mirrors past 90°; the gun foreshortens with cos(yaw)
    const turretSx = (o, t) => { const c = Math.cos(keyAt(o.turret, t, 0) * D2R); return (c < 0 ? -1 : 1) * Math.max(0.8, Math.abs(c)); };
    // the roof machine gun now (keys gun / yaw / glow like the apc): elevation, foreshortening, recoil, rounds fired
    function mgPose(o, t) {
      const elev = keyAt(o.gun, t, -4), yaw = keyAt(o.yaw, t, 0), c = Math.max(0.15, Math.cos(yaw * D2R));
      let kick = 0, fired = 0;
      const S = CUR;
      if (S && o.id) for (const ob of S.objs) if (ob.o.type === "gunfire" && ob.o.vehicle === o.id && ob.o.weapon !== "main" && ob.o.weapon !== "coax") for (const s of shotTimes(ob.o)) { if (s <= t) { fired++; const a = t - s; if (a < 0.08) kick = Math.min(kick, -2.4 * (1 - a / 0.08)); } }
      return { elev, yaw, c, kick, fired };
    }
    // mounted weapon for gunfire / grips: the roof MG (default) or weapon "main" (the 120 mm gun's muzzle; fired by OBJ main_gun, block "H2-E025 GUN")
    function tankGun(o, t, S, weapon) {
      let at;
      if (weapon === "main") {
        const yaw = keyAt(o.turret, t, 0), c = Math.cos(yaw * D2R), sx = turretSx(o, t), k = (Math.abs(c) < 0.1 ? Math.sign(c || 1) * 0.1 : c) / sx, r = keyAt(o.elev, t, -3) * D2R;
        at = (q) => tankPt(o, t, S, [TK.gp[0] + q[0] * k * Math.cos(r) - q[1] * Math.sin(r), TK.gp[1] + q[0] * k * Math.sin(r) + q[1] * Math.cos(r)], true);
        const p = at([TK.glen, 0]), p0 = at([TK.glen - 20, 0]);
        return { p: p.slice(0, 2), eject: p0.slice(0, 2), grip: p0.slice(0, 2), ang: Math.atan2(p[1] - p0[1], p[0] - p0[0]) / D2R, k: p[2], f: p[3], floor: tractorAt(o, t)[1] };
      }
      const g = mgPose(o, t), r = g.elev * D2R;
      at = (q) => { const qx = q[0] * g.c; return tankPt(o, t, S, [TK.mg[0] + g.kick + qx * Math.cos(r) - q[1] * Math.sin(r), TK.mg[1] + qx * Math.sin(r) + q[1] * Math.cos(r)], true); };
      const p = at([64, 0]), p0 = at([40, 0]);
      return { p: p.slice(0, 2), eject: at([4, 6]).slice(0, 2), grip: at([-15, 1]).slice(0, 2), ang: Math.atan2(p[1] - p0[1], p[0] - p0[0]) / D2R, k: p[2], f: p[3], floor: tractorAt(o, t)[1] };
    }
    // is a rider in that seat now? (hatch lids open by themselves for a rider)
    const seatTaken = (o, sk, t) => !!(CUR && o.id && CUR.list.some((A) => A.ride === o.id && (A.seat || "driver") === sk && (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b) && !(A.cur && A.cur.hidden)));
    const rim = { lean: 4, ht: 0, legs: [{ a: 4, k: 2 }, { a: -4, k: 2 }], arms: [{ ik: [15, -50], elbow: "down" }, { ik: [19, -49], elbow: "down" }] };

    VEH.tank = { L: 430, color: OLIVE, wheels: [], glass: "", glassAlpha: 0, sinkDepth: 34, vib: 0.7, pivot: [0, 0],
      seats: { hatch: [-40, -98], hatch2: [11, -95], driver: [126, -14], deck: [-150, -99], deck2: [-186, -99], deck3: [-120, -99], glacis: [182, -82] },
      front: ["deck", "deck2", "deck3", "glacis"],
      seatPose: { hatch: rim, hatch2: rim, driver: "stand", deck: "stand", deck2: "sit_floor", deck3: "crouch", glacis: "crouch" },
      hitch: [-220, -50], hitchFront: [216, -50],
      // the hull (down to the belly behind the running gear, so riders' legs never show between the wheels)
      body: "M-206,-8 L-212,-60 L-216,-92 L-206,-99 L146,-99 L214,-70 L212,-56 L198,-40 L196,-8 Z",
      light: [203, -80], exhaust: [-214, -88],
      make(V, o) {
        const col = o.color || OLIVE, dk = shadeHex(col, 0.72), dk2 = shadeHex(col, 0.55), lt = shadeHex(col, 1.18), B = V.body;
        const P = (d, fill, w, par) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, par || B);
        const Ln = (d, stroke, w, par) => el("path", { d, fill: "none", stroke, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, par || B);
        if (o.engine && !o.run) o.run = o.engine;
        if (o.view === "front") return makeFront(V, o, col, dk, dk2, lt, P, Ln);
        el("ellipse", { cx: 0, cy: 1, rx: 232, ry: 5, fill: "#000", opacity: 0.24 }, B);
        // hull side: a darker lower band, the engine deck louvres, rear exhaust grille, tow hooks, headlight guard, glacis edge
        P("M-212,-60 L-216,-92 L-206,-99 L146,-99 L214,-70 L212,-60 Z", col, 0);
        Ln("M-204,-96 L144,-96", lt, 1.6);
        P("M-202,-99 L-202,-104 L-114,-104 L-114,-99 Z", dk, 2);
        Ln("M-192,-103 L-192,-100 M-180,-103 L-180,-100 M-168,-103 L-168,-100 M-156,-103 L-156,-100 M-144,-103 L-144,-100 M-132,-103 L-132,-100 M-122,-103 L-122,-100", INK, 1.2);
        P("M-219,-94 L-213,-94 L-213,-70 L-219,-70 Z", "#2b2e22", 1.8);
        Ln("M-218,-89 L-214,-89 M-218,-84 L-214,-84 M-218,-79 L-214,-79 M-218,-74 L-214,-74", "#6b6e64", 1.1);
        Ln("M-212,-55 L-223,-55 L-223,-45 L-216,-45 M212,-55 L222,-55 L222,-45 L215,-45", INK, 3.2);
        P("M194,-74 L208,-74 L210,-86 L196,-86 Z", dk, 1.8);
        Ln("M146,-99 L214,-70", shadeHex(col, 0.85), 2.2);
        // tool rack on the hull side: two clamps + the sledgehammer (`sledge: false | [[t, 0]]` = ripped off), a track bar,
        // a shovel, and the two stowed tow cables (`cables: [[t, 0]]` = taken off for towing)
        V.cab = el("g", {}, B);
        for (const [d, w] of [["M-96,-92 L132,-92", 5.2], ["M-30,-77 L136,-77", 5.2]]) { Ln(d, INK, w + 2.6, V.cab); Ln(d, "#6c7277", w, V.cab); Ln(d, "#9aa0a4", 1.1, V.cab).setAttribute("stroke-dasharray", "3 4"); }
        for (const [cx, cy] of [[-100, -92], [136, -92], [-34, -77], [140, -77]]) el("ellipse", { cx, cy, rx: 5, ry: 3.6, fill: "none", stroke: INK, "stroke-width": 2.4 }, V.cab);
        Ln("M-110,-81 L-44,-81", INK, 5); Ln("M-110,-81 L-44,-81", "#4b4f3a", 2.6);
        P("M-44,-84 L-36,-84 L-34,-78 L-44,-78 Z", "#3b3f44", 1.4);
        V.sledge = el("g", {}, B);
        Ln("M-178,-86 L-124,-86", INK, 5.4, V.sledge); Ln("M-178,-86 L-124,-86", "#c39a5e", 3, V.sledge);
        P("M-128,-94 L-114,-94 L-114,-78 L-128,-78 Z", "#4a4f55", 2, V.sledge);
        Ln("M-126,-91 L-116,-91", "#8a9298", 1.3, V.sledge);
        P("M-172,-90 L-166,-90 L-166,-82 L-172,-82 Z M-146,-90 L-140,-90 L-140,-82 L-146,-82 Z", dk2, 1.6);
        // running gear (back to front): belt interior, belt, return rollers, road wheels, sprocket, idler, skirts
        P(BELT.d, "#24261f", 0);
        V.belt0 = el("path", { d: BELT.d, fill: "none", stroke: INK, "stroke-width": 12, "stroke-linejoin": "round" }, B);
        V.belt1 = el("path", { d: BELT.d, fill: "none", stroke: "#4a4c45", "stroke-width": 7.6, "stroke-linejoin": "round" }, B);
        V.belt2 = el("path", { d: BELT.d, fill: "none", stroke: INK, "stroke-width": 8.4, "stroke-dasharray": `${(BELT.p * 0.3).toFixed(3)} ${(BELT.p * 0.7).toFixed(3)}` }, B);
        V.belt3 = el("path", { d: BELT.d, fill: "none", stroke: "#73766c", "stroke-width": 1.4, "stroke-dasharray": `${(BELT.p * 0.5).toFixed(3)} ${(BELT.p * 0.5).toFixed(3)}` }, B);
        V.tw = [];
        const wheel = (cx, cy, r, kind) => {
          const w = el("g", { transform: `translate(${cx},${cy})` }, B), sp = el("g", {}, w);
          el("circle", { r, fill: "#2a2c28", stroke: INK, "stroke-width": 2.4 }, w);
          el("circle", { r: r * (kind === "sp" ? 0.8 : 0.74), fill: kind === "rr" ? "#4a4c45" : dk, stroke: INK, "stroke-width": 1.6 }, w);
          w.appendChild(sp);
          if (kind === "sp") for (let k = 0; k < 11; k++) { const a = (k / 11) * 360; el("rect", { x: r - 3, y: -2.6, width: 6, height: 5.2, fill: "#3a3c36", stroke: INK, "stroke-width": 1.1, transform: `rotate(${a.toFixed(1)})` }, sp); }
          if (kind !== "rr") for (let k = 0; k < 3; k++) { const a = (k / 3) * 6.2832; el("ellipse", { cx: (r * 0.43 * Math.cos(a)).toFixed(2), cy: (r * 0.43 * Math.sin(a)).toFixed(2), rx: r * 0.17, ry: r * 0.13, fill: "#1d1f1a", transform: `rotate(${((a / D2R) + 90).toFixed(1)},${(r * 0.43 * Math.cos(a)).toFixed(2)},${(r * 0.43 * Math.sin(a)).toFixed(2)})` }, sp); }
          for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.2832 + 0.5; el("circle", { cx: (r * 0.24 * Math.cos(a)).toFixed(2), cy: (r * 0.24 * Math.sin(a)).toFixed(2), r: r * 0.045 + 0.3, fill: INK }, sp); }
          el("circle", { r: r * 0.16, fill: "#8a8f86", stroke: INK, "stroke-width": 1.2 }, w);
          V.tw.push({ sp, r });
        };
        for (const x of TK.rr) wheel(x, TK.rrY, TK.rrR, "rr");
        for (const x of TK.rw) wheel(x, TK.rwY, TK.rwR, "rw");
        wheel(TK.sp[0], TK.sp[1], TK.sp[2], "sp"); wheel(TK.id[0], TK.id[1], TK.id[2], "id");
        // mud on the running gear: clipped to the belt loop (2026-11-03: unclipped, its square ends showed past the sprocket / idler
        // as a pale see-through box under the tracks)
        { const mid = "tkm" + String(o.id || "t").replace(/[^a-zA-Z0-9_-]/g, "") + (VEH.tank._n = (VEH.tank._n || 0) + 1); el("path", { d: BELT.d }, el("clipPath", { id: mid }, el("defs", {}, B)));
          V.mudBand = el("path", { d: `M${TK.sp[0] - 26},-30 C-150,-46 150,-46 ${TK.id[0] + 24},-30 L${TK.id[0] + 24},-2 L${TK.sp[0] - 26},-2 Z`, fill: "#4e3f30", opacity: 0, "clip-path": `url(#${mid})` }, B); }
        if (o.skirts !== false) {
          P("M-204,-73 L186,-73 L204,-62 L201,-43 L-199,-43 L-205,-52 Z", shadeHex(col, 0.93), 2.6);
          Ln("M-150,-72 L-150,-44 M-86,-72 L-86,-44 M-22,-72 L-22,-44 M42,-72 L42,-44 M106,-72 L106,-44 M168,-72 L168,-44", dk, 1.8);
          P("M-199,-46 L201,-46 L201,-42 L-199,-42 Z", "#26281f", 1.2);
          Ln("M-200,-69 L184,-69", lt, 1.3);
        }
        // turret (yaw squeezes / mirrors it about the ring centre)
        V.tur = el("g", {}, B);
        V.gunBack = el("g", {}, V.tur);
        P("M-108,-99 L86,-99 L86,-103 L-108,-103 Z", "#2b2e22", 1.6, V.tur);
        Ln("M-130,-138 L-142,-252 M-112,-138 L-118,-232", INK, 1.7, V.tur);
        P("M-150,-104 L-154,-128 L-142,-139 L30,-139 L100,-120 L100,-108 L88,-101 L-108,-101 L-114,-104 Z", col, 2.8, V.tur);
        P("M-150,-104 L-152,-116 L98,-116 L100,-108 L88,-101 L-108,-101 L-114,-104 Z", shadeHex(col, 0.9), 0, V.tur);
        Ln("M-150,-104 L-154,-128 L-142,-139 L30,-139 L100,-120 L100,-108 L88,-101 L-108,-101 L-114,-104 Z", INK, 2.8, V.tur);
        Ln("M-140,-136 L28,-136", lt, 1.5, V.tur);
        Ln("M-60,-118 L-60,-104 M10,-118 L10,-104", dk, 1.5, V.tur);
        // stowage basket on the bustle + a rolled tarp, smoke dischargers on the cheek, gunner's sight, commander's sight
        P("M-176,-106 L-176,-128 L-152,-128 L-150,-106 Z", "none", 2, V.tur);
        P("M-174,-118 C-174,-126 -156,-126 -156,-118 C-156,-110 -174,-110 -174,-118 Z", "#6b6a4a", 1.6, V.tur);
        Ln("M-176,-117 L-152,-117 M-168,-128 L-168,-106 M-160,-128 L-160,-106", INK, 1.2, V.tur);
        for (const [x, y] of [[46, -126], [56, -126], [66, -126], [50, -133], [60, -133]]) P(`M${x},${y} L${x + 8},${y - 3} L${x + 9},${y + 2} L${x + 1},${y + 5} Z`, dk, 1.2, V.tur);
        P("M38,-139 L38,-148 L62,-148 L68,-139 Z", dk, 2, V.tur);
        P("M61,-147 L66,-147 L70,-140 L64,-140 Z", "#1b2026", 1.2, V.tur);
        P("M-86,-139 L-86,-151 L-72,-151 L-70,-139 Z", dk, 2, V.tur);
        P("M-74,-150 L-71,-150 L-69,-142 L-72,-142 Z", "#1b2026", 1, V.tur);
        // hatches: commander's cupola (+ roof MG on its pintle), loader's hatch, (driver's hatch on the hull roof below)
        P("M-62,-139 L-60,-146 L-20,-146 L-18,-139 Z", dk, 2.2, V.tur);
        P("M-56,-146 L-50,-146 L-50,-149 L-56,-149 Z M-32,-146 L-26,-146 L-26,-149 L-32,-149 Z", "#1b2026", 1, V.tur);
        P("M-4,-139 L-2,-143 L24,-143 L26,-139 Z", dk, 2, V.tur);
        const lid = (hx, hy, w, par) => { const g = el("g", {}, par || V.tur); P(`M0,0 L${w},0 L${w - 2},-4 Q${w / 2},-8.5 2,-4 Z`, col, 2, g); Ln(`M${w * 0.3},-5.5 L${w * 0.7},-5.5`, lt, 1.2, g); return { g, hx, hy }; };
        V.lidC = lid(-60, -146, 40); V.lidL = lid(-2, -143, 26);
        V.lidD = lid(110, -99, 30, B);
        el("path", { d: "M110,-99 L140,-99", stroke: "#1b1d17", "stroke-width": 2.5 }, B);
        Ln("M-10,-146 L-8,-158", INK, 5, V.tur); Ln("M-10,-146 L-8,-158", "#3a3f2b", 2.6, V.tur);
        V.mg = el("g", {}, V.tur);
        const G = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 1.7, "stroke-linejoin": "round", "stroke-linecap": "round" }, V.mg);
        G("M-4,4 L8,4 L8,14 L-4,14 Z", dk2);
        V.mgBelt = el("path", { d: "M-2,4 C0,-1 3,-2 5,-3", fill: "none", stroke: "#c9962e", "stroke-width": 3, "stroke-dasharray": "1.6 1", "stroke-linecap": "butt" }, V.mg);
        G("M-10,-5.5 L16,-5.5 L16,5.5 L-10,5.5 Z", "#2b2e31");
        G("M-15,-4 L-10,-4 M-15,4 L-10,4 M-16,-6 L-16,-2 M-16,2 L-16,6", "none", 2.3);
        G("M16,-4 L40,-4 L40,4 L16,4 Z", "#3a3e42");
        for (let x = 19; x < 39; x += 4.6) el("circle", { cx: x, cy: 0, r: 1.1, fill: "#14161a" }, V.mg);
        V.mgGlow = el("path", { d: "M40,0 L60,0", stroke: "#ff5a1a", "stroke-width": 8, "stroke-linecap": "round", opacity: 0 }, V.mg);
        V.mgBarrel = el("path", { d: "M40,0 L60,0", stroke: "#2b2e31", "stroke-width": 3.2, "stroke-linecap": "round" }, V.mg);
        G("M59,-2.4 L64,-2.4 L64,2.4 L59,2.4 Z", "#1c1e20", 1.1);
        G("M3,-5.5 L3,-8.5 L7,-8.5 L7,-5.5", "none", 1.3);
        // the 120 mm gun: mantlet, thermal sleeve, fume extractor, muzzle (`turret` yaw foreshortens it; `elev` raises it)
        V.gun = el("g", {}, V.tur);
        P("M8,-12 L28,-12 L30,12 L8,12 Z", dk, 2.4, V.gun);
        P("M28,-5 L120,-4.4 L120,4.4 L28,5 Z M164,-4 L282,-3.4 L282,3.4 L164,4 Z", col, 2.4, V.gun);
        P("M120,-6.6 Q142,-8 164,-6.4 L164,6.4 Q142,8 120,6.6 Z", dk, 2.4, V.gun);
        P("M280,-4.6 L291,-4.6 L291,4.6 L280,4.6 Z", dk2, 2.2, V.gun);
        Ln("M60,-5 L60,5 M92,-4.7 L92,4.7 M210,-3.8 L210,3.8 M246,-3.6 L246,3.6", dk2, 1.3, V.gun);
        Ln("M30,-2.6 L118,-2.2 M166,-2.2 L278,-1.8", lt, 1.1, V.gun);
        V.gunFront = el("g", {}, V.tur);
        V.bore = el("g", { opacity: 0 }, V.tur);
        el("circle", { r: 7.5, fill: dk2, stroke: INK, "stroke-width": 2.4 }, V.bore); el("circle", { r: 4, fill: "#0c0d0b" }, V.bore);
        V.gunFront.appendChild(V.gun);
      },
      makeTop(V, o) {
        if (o.view === "front") return;
        // mud lip over the cut (sink), mud spray from the tracks, dust, the start-up smoke, thermal hot spots — all outside the clip
        const g = el("g", {}, V.g), fid = "tkb" + String(o.id || "t").replace(/[^a-zA-Z0-9_-]/g, "") + (VEH.tank._n = (VEH.tank._n || 0) + 1);
        { const fl = el("filter", { id: fid, x: "-60%", y: "-60%", width: "220%", height: "220%" }, el("defs", {}, g)); el("feGaussianBlur", { stdDeviation: 4 }, fl); }
        V.ruts = el("path", { fill: "none", stroke: "#2e2a22", "stroke-width": 3.2, opacity: 0 }, g);
        V.lip = el("path", { fill: "#4d3e2f", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round", opacity: 0 }, g);
        V.lipHi = el("path", { fill: "none", stroke: "#94806a", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g);
        const soft = el("g", { filter: `url(#${fid})` }, g);
        V.dust = Array.from({ length: 7 }, () => el("circle", { fill: "#b9ad95", opacity: 0 }, soft));
        V.mud = Array.from({ length: 16 }, () => el("ellipse", { fill: "#4a3b2c", stroke: INK, "stroke-width": 0.8, opacity: 0 }, g));
        V.burst = Array.from({ length: 6 }, () => el("circle", { fill: "#4d4d50", opacity: 0 }, soft));
        V.hot = el("g", { opacity: 0 }, g);
        for (const [cx, cy, rx, ry, a] of [[-160, -101, 70, 16, 0.25], [-160, -101, 50, 10, 0.45], [-160, -101, 30, 6, 0.8], [-216, -84, 24, 24, 0.3], [-216, -84, 12, 14, 0.85], [TK.sp[0], TK.sp[1], 26, 26, 0.3]]) el("ellipse", { cx, cy, rx, ry, fill: "#ffffff", opacity: a }, V.hot);
      },
      draw(V, o, t, k) {
        if (o.view === "front") return drawFront(V, o, t, k);
        const { s, f, x } = k, d = ((x - o.x) * f) / s, xb = tractorAt(o, t - 0.1)[0], vloc = ((x - xb) * f) / s / 0.1, moving = Math.abs(vloc) > 4, sg = Math.sign(vloc) || 1;
        // tracks: every wheel turns by the distance rolled; the links run round the belt (top run forward, bottom run still)
        V.tw.forEach((w) => w.sp.setAttribute("transform", `rotate(${(d / w.r / D2R).toFixed(2)})`));
        const off = (-d).toFixed(2); [V.belt2, V.belt3].forEach((p) => p.setAttribute("stroke-dashoffset", off));
        // turret yaw + gun elevation
        const yaw = keyAt(o.turret, t, 0), c = Math.cos(yaw * D2R), sx = turretSx(o, t), gk = (Math.abs(c) < 0.1 ? Math.sign(c || 1) * 0.1 : c) / sx, el0 = keyAt(o.elev, t, -3);
        V.tur.setAttribute("transform", `translate(${TK.cx},0) scale(${sx.toFixed(3)},1) translate(${-TK.cx},0)`);
        V.gun.setAttribute("transform", `translate(${TK.gp[0]},${TK.gp[1]}) rotate(${el0.toFixed(2)}) scale(${gk.toFixed(3)},1)`);
        const want = Math.sin(yaw * D2R) < -0.05 ? V.gunBack : V.gunFront; if (V.gun.parentNode !== want) want.appendChild(V.gun);
        { const r = el0 * D2R, mx = TK.gp[0] + TK.glen * gk * Math.cos(r), my = TK.gp[1] + TK.glen * gk * Math.sin(r); V.bore.setAttribute("transform", `translate(${mx.toFixed(1)},${my.toFixed(1)}) scale(${(1 / Math.abs(sx)).toFixed(3)},1)`); V.bore.setAttribute("opacity", clamp(1 - Math.abs(c) / 0.35, 0, 1).toFixed(3)); }
        // roof MG
        const g = mgPose(o, t);
        V.mg.setAttribute("transform", `translate(${(TK.mg[0] + g.kick).toFixed(2)},${TK.mg[1]}) rotate(${g.elev.toFixed(2)}) scale(${g.c.toFixed(3)},1)`);
        const gl = clamp(keyAt(o.glow, t, 0), 0, 1);
        V.mgGlow.setAttribute("opacity", (0.55 * gl).toFixed(3));
        V.mgBarrel.setAttribute("stroke", gl > 0.02 ? "#" + [0, 2, 4].map((i) => Math.round(lerp(parseInt("2b2e31".slice(i, i + 2), 16), parseInt("ff7a2a".slice(i, i + 2), 16), gl)).toString(16).padStart(2, "0")).join("") : "#2b2e31");
        V.mgBelt.setAttribute("stroke-dashoffset", (-(g.fired * 2.6) % 26).toFixed(2));
        // hatch lids: open for a rider unless keyed (hatchOpen / hatch2Open / driverOpen: [[t, 0..1]])
        for (const [L, key, sk, ang] of [[V.lidC, "hatchOpen", "hatch", -108], [V.lidL, "hatch2Open", "hatch2", -108], [V.lidD, "driverOpen", "driver", -100]]) {
          const v = clamp(o[key] != null ? (Array.isArray(o[key]) ? keyAt(o[key], t, 0) : +o[key]) : seatTaken(o, sk, t) ? 1 : 0, 0, 1);
          L.g.setAttribute("transform", `translate(${L.hx},${L.hy}) rotate(${(v * ang).toFixed(2)})`);
        }
        // the sledgehammer on its rack, the stowed cables
        const shown = (k) => (k === false ? 0 : typeof k === "number" ? (k > 0.5 ? 1 : 0) : !Array.isArray(k) || !k.length || t < k[0][0] ? 1 : keyAt(k, t, 1) > 0.5 ? 1 : 0); // a plain number = constant (2026-11-03)
        V.sledge.setAttribute("opacity", shown(o.sledge));
        V.cab.setAttribute("opacity", shown(o.cables));
        // mud: lip over the cut, mud on the running gear, spray while moving
        const sv = o.sink ? clamp(keyAt(o.sink, t, 0), 0, 1) : 0, muddy = o.mud ? 1 : sv > 0.01 ? 1 : clamp(keyAt(Array.isArray(o.muddy) || typeof o.muddy === "number" ? o.muddy : o.muddy === true ? 1 : null, t, 0), 0, 1);
        V.mudBand.setAttribute("opacity", (0.55 * muddy).toFixed(3));
        if (sv > 0.01) {
          const h = 5 + 13 * sv, N = 18, X0 = -244, X1 = 244, top = (xx, i) => { const e = Math.min(1, (X1 - Math.abs(xx)) / 26), j = 0.7 + 0.3 * Math.sin(i * 2.7 + 1.3) + 0.25 * Math.exp(-Math.pow((Math.abs(xx) - 222) / 16, 2)); return -h * e * j; };
          let dd = `M${X0},2`, hi = "";
          for (let i = 0; i < N; i++) { const xa = X0 + (i * (X1 - X0)) / N, xb = X0 + ((i + 1) * (X1 - X0)) / N, xm = (xa + xb) / 2, ya = top(xa, i), yb = top(xb, i + 1); dd += ` Q${xm.toFixed(1)},${(Math.min(ya, yb) - h * 0.35).toFixed(1)} ${xb.toFixed(1)},${yb.toFixed(1)}`; if (i % 3 === 1 && Math.abs(xm) < 220) hi += `M${(xm - 6).toFixed(1)},${(Math.min(ya, yb) + 1.5).toFixed(1)} Q${xm.toFixed(1)},${(Math.min(ya, yb) - 0.5).toFixed(1)} ${(xm + 6).toFixed(1)},${(Math.min(ya, yb) + 1.5).toFixed(1)} `; }
          V.lip.setAttribute("d", dd + ` L${X1},2 Z`); V.lipHi.setAttribute("d", hi); V.lip.setAttribute("opacity", 1); V.lipHi.setAttribute("opacity", 0.9);
        } else { V.lip.setAttribute("opacity", 0); V.lipHi.setAttribute("opacity", 0); }
        const spd = clamp(Math.abs(vloc) / 120, 0, 1), sprayOn = moving && muddy > 0.3;
        V.mud.forEach((p, i) => {
          const u = (t * 1.7 + i / 16) % 1, x0 = (sg > 0 ? -150 : 150) + ((i * 53) % 300) * -sg * 0.3, up = 30 + (i % 5) * 9;
          p.setAttribute("cx", (x0 - sg * u * (40 + (i % 4) * 14)).toFixed(1)); p.setAttribute("cy", (-6 - up * 4 * u * (1 - u) * 1.2).toFixed(1));
          p.setAttribute("rx", (2.2 + (i % 3)).toFixed(1)); p.setAttribute("ry", (1.6 + (i % 2)).toFixed(1));
          p.setAttribute("opacity", sprayOn ? (spd * (1 - u * 0.7)).toFixed(3) : 0);
        });
        const dustOn = moving && !sprayOn && o.dust !== false;
        V.dust.forEach((p, i) => {
          const u = (t * 1.1 + i / 7) % 1;
          p.setAttribute("cx", ((sg > 0 ? -214 : 214) - sg * (u * 140 + (i % 3) * 10)).toFixed(1)); p.setAttribute("cy", (-6 - u * 34).toFixed(1));
          p.setAttribute("r", (9 + u * 34).toFixed(1)); p.setAttribute("opacity", dustOn ? (0.34 * spd * (1 - u)).toFixed(3) : 0);
        });
        // the start: a fat dark cloud from the exhaust for ~2 s at the start of every run range
        const st0 = (o.run || []).map((r) => r[0]).filter((a) => t >= a && t < a + 2.2).pop();
        V.burst.forEach((p, i) => {
          const u = st0 == null ? -1 : (t - st0 - i * 0.12) / 1.7;
          if (u < 0 || u > 1) return p.setAttribute("opacity", 0);
          p.setAttribute("cx", (-218 - u * (60 + i * 12)).toFixed(1)); p.setAttribute("cy", (-90 - u * (70 + i * 10)).toFixed(1));
          p.setAttribute("r", (8 + u * (30 + i * 6)).toFixed(1)); p.setAttribute("opacity", (0.5 * (1 - u)).toFixed(3));
        });
        // ruts behind (`ruts: true`): two dark lines on the ground from where it started
        if (o.ruts && Math.abs(d) > 20) { const a = d > 0 ? -226 - d : 226, b = d > 0 ? -226 : 226 - d; V.ruts.setAttribute("d", `M${a.toFixed(1)},0 L${b.toFixed(1)},0 M${a.toFixed(1)},4 L${b.toFixed(1)},4`); V.ruts.setAttribute("opacity", 0.75); } else V.ruts.setAttribute("opacity", 0);
        // thermal: engine deck + exhaust white-hot while the engine runs (or thermal: "hot")
        const th = CUR && CUR.shot.stage.look === "thermal" && o.thermal !== "off";
        V.hot.setAttribute("opacity", (th || o.thermal === "hot") && (o.thermal === "hot" || inRanges(o.run, t) || inRanges(o.warm, t)) ? 1 : 0);
      },
      gunAt: (o, t, S, weapon) => tankGun(o, t, S, weapon),
    };

    // ---- front view (`view: "front"`): head-on, 3.7 m wide (206 units), for a tank coming out of a tunnel mouth at you.
    // Tracks either side (links running down while it comes on), hull front + glacis, turret front, the gun end-on (a ring),
    // headlights (`lights`), hatches as bumps (riders: seat hatch / hatch2 / driver behind the body, drawn waist-up / head-out).
    function makeFront(V, o, col, dk, dk2, lt, P, Ln) {
      const B = V.body;
      while (B.firstChild) B.removeChild(B.firstChild); // the side hull drawn by makeVehicle
      el("ellipse", { cx: 0, cy: 1, rx: 120, ry: 6, fill: "#000", opacity: 0.26 }, B);
      V.fl = [];
      for (const sx of [-1, 1]) {
        const x0 = sx * 72, x1 = sx * 104;
        P(`M${x0},-2 L${x1},-2 L${x1},-64 L${x0},-64 Z`, "#2a2c28", 2.6);
        const links = el("path", { d: `M${(x0 + x1) / 2},-2 L${(x0 + x1) / 2},-64`, fill: "none", stroke: "#4a4c45", "stroke-width": Math.abs(x1 - x0) - 6, "stroke-dasharray": "3 4" }, B);
        V.fl.push(links);
        P(`M${sx * 70},-62 L${sx * 108},-62 L${sx * 108},-74 L${sx * 70},-74 Z`, shadeHex(col, 0.93), 2.2);
      }
      P("M-72,-8 L72,-8 L76,-58 L-76,-58 Z", dk, 2.4);
      P("M-100,-74 L100,-74 L96,-100 L-96,-100 Z", col, 2.6);
      Ln("M-92,-96 L92,-96", lt, 1.4);
      P("M-30,-60 L30,-60 L28,-50 L-28,-50 Z", dk2, 1.6);
      V.fLights = [-84, 84].map((lx) => ({ halo: el("circle", { cx: lx, cy: -84, r: 15, fill: "#fff2b0", opacity: 0 }, B), lamp: el("circle", { cx: lx, cy: -84, r: 5, fill: "#cfd3d6", stroke: INK, "stroke-width": 1.5 }, B) }));
      P("M-8,-108 L8,-108 L8,-100 L-8,-100 Z", dk, 1.6);
      P("M-78,-102 L78,-102 L70,-138 L-70,-138 Z", col, 2.8);
      P("M-70,-138 L70,-138 L66,-141 L-66,-141 Z", lt, 1.4);
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) P(`M${sx * (52 + k * 7) - 3},-126 L${sx * (52 + k * 7) + 3},-126 L${sx * (52 + k * 7) + 3},-120 L${sx * (52 + k * 7) - 3},-120 Z`, dk, 1);
      P("M-24,-130 L24,-130 L24,-104 L-24,-104 Z", dk, 2.4);
      P("M24,-148 L46,-148 L46,-138 L24,-138 Z", dk, 1.8);
      el("rect", { x: 28, y: -146, width: 14, height: 5, fill: "#1b2026" }, B);
      P("M-50,-146 L-20,-146 L-20,-139 L-50,-139 Z", dk, 1.8);
      // the gun end-on: the barrel's underside rising from the mantlet to the muzzle ring at its true height (2026-11-03: was at
      // the mantlet's middle, where a head-out driver's head covered it)
      V.fbar = el("rect", { x: -4.4, y: -118, width: 8.8, height: 0, fill: col, stroke: INK, "stroke-width": 2 }, B);
      V.fbore = el("g", { transform: "translate(0,-117)" }, B);
      el("circle", { r: 9, fill: dk2, stroke: INK, "stroke-width": 2.6 }, V.fbore); el("circle", { r: 5, fill: "#0c0d0b" }, V.fbore);
    }
    const fMuzzleY = (o, t) => TK.gp[1] + TK.glen * Math.sin(clamp(keyAt(o.elev, t, -3), -20, 10) * D2R);
    function drawFront(V, o, t, k) {
      const [, y] = tractorAt(o, t), yb = tractorAt(o, t - 0.1)[1], v = (y - yb) / 0.1 / k.s;
      const d = (y - o.y) / k.s * 3;
      V.fl.forEach((p) => p.setAttribute("stroke-dashoffset", (-d).toFixed(2)));
      const lit = inRanges(o.lights, t); V.fLights.forEach((L) => { L.lamp.setAttribute("fill", lit ? "#fff6c8" : "#cfd3d6"); L.halo.setAttribute("opacity", lit ? 0.6 : 0); });
      { const my = fMuzzleY(o, t); V.fbore.setAttribute("transform", `translate(0,${my.toFixed(1)})`); V.fbar.setAttribute("y", Math.min(my, TK.gp[1]).toFixed(1)); V.fbar.setAttribute("height", Math.abs(my - TK.gp[1]).toFixed(1)); }
      if (V.light) V.light.setAttribute("opacity", 0); if (V.glow) V.glow.setAttribute("opacity", 0); if (V.haz) V.haz.forEach((H) => { H.lamp.setAttribute("opacity", 0); H.halo.setAttribute("opacity", 0); });
      return v;
    }
    // front-view seats (2026-11-03): the riders are drawn IN FRONT of the body and cut away below their hatch rim (riderCut): hatch /
    // hatch2 = waist-up out of the turret hatches, driver = head and shoulders out of the hull roof in front of the turret (the muzzle
    // ring stays in front of him: a hole in the cut). Default poses face the camera (a pose step replaces them). Deck / glacis seats
    // have no front-view place (not supported: use the side view).
    const FRONT_SEATS = { hatch: [-36, -96, -146], hatch2: [36, -98, -148], driver: [0, -27, -100] };
    const FRONT_RIM = { view: "front", legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 20, e: 40 }, { a: 20, e: 40 }] }; // hands resting on the rim
    VEH.tank.seatFor = (o, sk) => (o.view === "front" ? (FRONT_SEATS[sk] || FRONT_SEATS.hatch).slice(0, 2) : null);
    VEH.tank.riderCut = (o, sk, t) => {
      if (o.view !== "front") return null;
      const q = FRONT_SEATS[sk] || FRONT_SEATS.hatch;
      return { y: q[2], holes: [[0, fMuzzleY(o, t), 10.4]], pose: sk === "driver" ? "stand_front" : FRONT_RIM };
    };
    VEH.tank._k = { makeFront, drawFront, FRONT_SEATS, FRONT_RIM, fMuzzleY, tankPt, TK, turretSx }; // for block "H2-E025 COAX+TURN"

    // ---- OBJ tow_cable: { type: "tow_cable", from?: { vehicle, at?: "hitch"|"front"|[x, y] (hull units) } (default the hitch of
    //   `vehicle`), vehicle?: "<tank id>", to: [x, y] | [[t, [x, y]], …] (a dragged end that moves: the carriage, the span's nose) |
    //   { actor, hand? } | { vehicle, at }, taut?: [[t, 0..1]] (0 = slack, lying on the ground; 1 = straight, humming), ground?: y
    //   (where the slack lies; default just under the lower end), w? (px; default ≈ 3 cm at the tank's scale), at, until }
    //   — thick steel (ink + grey core + twisted strands), an eye at each end. Drawn in front (front: false = with the plate).
    function cablePt(v, t, S, o) {
      if (Array.isArray(v)) { if (v.length && Array.isArray(v[0])) { const K = v; let p = K[0][1]; for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { const n = K[i + 1]; p = n && t < n[0] ? [0, 1].map((j) => lerp(K[i][1][j], n[1][j], smooth(seg(t, K[i][0], n[0])))) : K[i][1]; } return t < K[0][0] ? K[0][1] : p; } return v; }
      if (v && v.vehicle && CUR) { const ob = S.objs.find((q) => q.o.id === v.vehicle); if (ob) { const M = VEH[ob.o.kind] || VEH.tank, q = Array.isArray(v.at) ? v.at : v.at === "front" ? (M.hitchFront || [M.L / 2, -40]) : (M.hitch || [-M.L / 2, -40]); const p = ob.o.kind === "tank" ? tankPt(ob.o, t, S, q) : (() => { const [x, y] = tractorAt(ob.o, t), s = ob.o.s || scaleAt(S.plate, y, M13() ? x : undefined); return [x + (ob.o.face || 1) * q[0] * s, y + q[1] * s, s]; })(); o._s = p[2]; return [p[0], p[1]]; } }
      if (v && v.actor && S.actors[v.actor] && S.actors[v.actor].handPx) return S.actors[v.actor].handPx[v.hand ?? 1];
      return null;
    }
    OBJ.tow_cable = {
      make: (g, o) => { try { if (o.front !== false && o._stage && o._stage.front) o._stage.front.appendChild(g); } catch (e) { /* validator */ }
        return { ink: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, g), core: el("path", { fill: "none", stroke: "#8e9499", "stroke-linecap": "round" }, g), lay: el("path", { fill: "none", stroke: "#cfd3d6", "stroke-linecap": "butt" }, g), eyes: [0, 1].map(() => el("ellipse", { fill: "none", stroke: INK }, g)) }; },
      draw: (E, o, t, on, S) => {
        const A = cablePt(o.from || { vehicle: o.vehicle, at: "hitch" }, t, S, o), B2 = cablePt(o.to, t, S, o);
        if (!on || !A || !B2) { [E.ink, E.core, E.lay, ...E.eyes].forEach((e) => e.setAttribute("opacity", 0)); return; }
        const len = Math.hypot(B2[0] - A[0], B2[1] - A[1]), u = smooth(clamp(keyAt(o.taut, t, 1), 0, 1)), w = o.w || Math.max(3.5, 2.8 * (o._s || 1.5));
        const g0 = o.ground ?? Math.max(A[1], B2[1]) + 6, slackY = (4 * g0 - A[1] - B2[1]) / 2;
        let cx = (A[0] + B2[0]) / 2, cy = lerp(slackY, (A[1] + B2[1]) / 2 + len * 0.01, u);
        if (u > 0.95 && o.thrum !== false) cy += Math.sin(t * 47) * 0.9 * w * (u - 0.95) * 20;
        const d = `M${fx2(A)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${fx2(B2)}`;
        E.ink.setAttribute("d", d); E.ink.setAttribute("stroke-width", (w + 3).toFixed(1));
        E.core.setAttribute("d", d); E.core.setAttribute("stroke-width", w.toFixed(1));
        E.lay.setAttribute("d", d); E.lay.setAttribute("stroke-width", (w * 0.32).toFixed(1)); E.lay.setAttribute("stroke-dasharray", `${(w * 0.7).toFixed(1)} ${(w * 0.9).toFixed(1)}`);
        [A, B2].forEach((p, i) => { const e = E.eyes[i]; e.setAttribute("cx", p[0].toFixed(1)); e.setAttribute("cy", p[1].toFixed(1)); e.setAttribute("rx", (w * 1.5).toFixed(1)); e.setAttribute("ry", (w * 1.1).toFixed(1)); e.setAttribute("stroke-width", (w * 0.6).toFixed(1)); e.setAttribute("opacity", 1); });
        [E.ink, E.core, E.lay].forEach((e) => e.setAttribute("opacity", 1));
      },
    };

    // ---- OBJ smoke_wall: { type: "smoke_wall", vehicle?: "<tank id>" (the source = its exhaust, emitted along its path) | from:
    //   [x, y] (the source on the ground), at (emission starts), emit? (s it pours, 3), pre? (s it has already poured before the
    //   shot: a later shot of the same screen), until?, dir? (−1 | 1: the way it rolls out; default behind the tank), len? (px it
    //   reaches, ≈ 1600 × the tank's s), h? (px tall, ≈ 520 × s), depth? (px of ground band it covers toward the back, ≈ h / 4),
    //   wind? (px/s drift, 10), grow? (s for the far end to roll out, 4), thin?: [t0, t1] (thins to a haze), alpha? (0.5: each
    //   veil slice), slices? (3), n? (blobs per slice, 22), seed? }
    //   A soft dense white wall: an opaque back layer hides the plate, and `slices` veils sorted with the actors at depths across
    //   the band — a figure deeper in the smoke stands behind more of them (grey shape an arm's length away), one in front of the
    //   wall is clear. Vehicle key `smoke_screen: [[t0, t1]]` (+ `smoke: { …these fields }`) makes one for a tank.
    function smokeGeo(o, S) {
      let src, sy, s = 1.5, dir = o.dir;
      const vo = o.vehicle && (S.shot.stage.objects || []).find((q) => q.id === o.vehicle && q.type === "vehicle");
      if (vo) { const v = vo, [, y] = tractorAt(v, o.at ?? 0); s = v.s || scaleAt(S.plate, y); sy = y; dir = dir || -(v.face || 1); src = (tt) => { const M = VEH[v.kind] || VEH.tank, q = M.exhaust || [-M.L / 2, -60]; const p = v.kind === "tank" ? tankPt(v, tt, S, q) : (() => { const [x2, y2] = tractorAt(v, tt), s2 = v.s || scaleAt(S.plate, y2, M13() ? x2 : undefined); return [x2 + (v.face || 1) * q[0] * s2, y2 + q[1] * s2]; })(); return [p[0], p[1], tractorAt(v, tt)[1]]; }; }
      else { const f = o.from || [960, 800]; sy = f[1]; try { s = scaleAt(S.plate, sy); } catch (e) { s = 1.5; } dir = dir || -1; src = () => [f[0], f[1] - 60 * s, f[1]]; }
      const h = o.h || 520 * s, len = o.len || 1600 * s, depth = o.depth || h * 0.26;
      return { src, sy, s, dir, h, len, depth };
    }
    OBJ.smoke_slice = { make: () => ({}), draw: () => {} };
    OBJ.smoke_wall = {
      make: (g, o, id) => {
        const S = o._stage, Gm = smokeGeo(o, S), r = rng(hash("smw" + (o.seed ?? 0) + (o.vehicle || ""))), K = o.slices || 3, n = o.n || 22;
        const uid = String(id || "smw").replace(/[^a-zA-Z0-9_-]/g, "");
        const defs = el("defs", {}, g);
        const filt = (k, sd) => { const fl = el("filter", { id: uid + k, x: "-40%", y: "-40%", width: "180%", height: "180%" }, defs); el("feGaussianBlur", { stdDeviation: sd.toFixed(1) }, fl); return `url(#${uid}${k})`; };
        const blob = (layer, bin) => {
          const u = r(), dist = Gm.len * Math.pow(u, 0.85), te = (o.at ?? 0) + (o.emit ?? 3) * (1 - u) * 0.95 + r() * 0.2;
          const yb = bin == null ? Gm.sy - Gm.depth * (0.2 + 0.9 * r()) : Gm.sy - Gm.depth + (bin + r()) * (Gm.depth * 1.35) / K;
          const R = Gm.h * (0.17 + 0.17 * r()) * (layer ? 1.25 : 1), lift = Math.pow(r(), 1.4) * (Gm.h - R * 0.9);
          const shade = 236 + Math.round(16 * (lift / Gm.h)) + Math.round(r() * 4);
          const c = el("circle", { fill: r() < 0.7 ? `url(#${uid}gr${shade > 246 ? 1 : 0})` : `rgb(${shade - 10},${shade - 8},${shade - 8})`, opacity: 0 }, null);
          return { c, dist: dist + (r() - 0.5) * R * 0.6, te, yb, R, lift, ph: r() * 6.3, travel: (o.grow ?? 4) * (0.35 + 0.65 * u) + 0.6 };
        };
        for (const [k, a, b] of [[0, "#fbfcfb", "#c9ced1"], [1, "#ffffff", "#dde1e3"]]) { const gr = el("radialGradient", { id: uid + "gr" + k, cx: "0.38", cy: "0.32", r: "0.75" }, defs); el("stop", { offset: "0", "stop-color": a }, gr); el("stop", { offset: "0.55", "stop-color": a }, gr); el("stop", { offset: "1", "stop-color": b }, gr); }
        const body = el("path", { fill: "#eceeee", opacity: 0, filter: filt("bd", Gm.h * 0.06) }, g);
        const back = el("g", { filter: filt("b", Gm.h * 0.05) }, g), BB = Array.from({ length: Math.round(n * 1.3) }, () => blob(1, null));
        BB.forEach((b) => back.appendChild(b.c));
        const slices = [];
        for (let k = 0; k < K; k++) {
          const sg = el("g", { filter: filt("s" + k, Gm.h * 0.045) }, null), bl = Array.from({ length: n }, () => blob(0, k));
          bl.forEach((b) => sg.appendChild(b.c));
          const z = Gm.sy - Gm.depth + ((k + 1) * (Gm.depth * 1.35)) / K;
          const so = { type: "smoke_slice", _z: z, at: -1e9 };
          S.objs.push({ o: so, g: sg, E: {}, sortable: true });
          slices.push({ g: sg, bl });
        }
        return { Gm, body, back, BB, slices };
      },
      draw: (E, o, t, on, S) => {
        const Gm = E.Gm, te0 = t + (o.pre || 0), thin = o.thin ? 1 - 0.82 * smooth(seg(t, o.thin[0], o.thin[1])) : 1;
        const put = (b, a0) => {
          const a = te0 - b.te;
          if (!on || a < 0) { b.c.setAttribute("opacity", 0); return; }
          const [ex, ey, gy] = Gm.src(Math.min(b.te, t)), p = 1 - Math.pow(1 - clamp(a / b.travel, 0, 1), 2.2);
          const yb = b.yb + (gy - Gm.sy), tx = ex + Gm.dir * b.dist, ty = yb - b.lift - b.R * 0.55;
          const x = lerp(ex, tx, p) + Gm.dir * (o.wind ?? 10) * a + Math.cos(a * 0.45 + b.ph) * b.R * 0.07, y = lerp(ey, ty, p) + Math.sin(a * 0.6 + b.ph) * b.R * 0.05 - a * 1.5;
          const R = lerp(b.R * 0.12, b.R, 1 - Math.pow(1 - clamp(a / (b.travel + 1.2), 0, 1), 2));
          b.c.setAttribute("cx", x.toFixed(1)); b.c.setAttribute("cy", y.toFixed(1)); b.c.setAttribute("r", R.toFixed(1));
          b.c.setAttribute("opacity", (a0 * clamp(a * 2.5, 0, 1) * thin).toFixed(3));
        };
        E.BB.forEach((b) => put(b, 0.96));
        { // the body: from the source out to how far the screen has rolled, a little under the billows' tops
          const a = te0 - (o.at ?? 0), u = 1 - Math.pow(1 - clamp(a / ((o.emit ?? 3) * 0.6 + (o.grow ?? 4) * 0.8), 0, 1), 2);
          if (!on || a <= 0.3) E.body.setAttribute("opacity", 0);
          else { const [ex, , gy] = Gm.src(Math.min(t, (o.at ?? 0) + (o.emit ?? 3))), far = ex + Gm.dir * (Gm.len * 0.92 * u + (o.wind ?? 10) * a), x0 = Math.min(ex, far), x1 = Math.max(ex, far), yb = gy - Gm.depth * 0.15, yt = gy - Gm.h * 0.76 * Math.min(1, u * 1.4), rr = Math.min(Gm.h * 0.2, (x1 - x0) / 2);
            E.body.setAttribute("d", `M${(x0 + rr).toFixed(1)},${yt.toFixed(1)} L${(x1 - rr).toFixed(1)},${yt.toFixed(1)} Q${x1.toFixed(1)},${yt.toFixed(1)} ${x1.toFixed(1)},${(yt + rr).toFixed(1)} L${x1.toFixed(1)},${yb.toFixed(1)} L${x0.toFixed(1)},${yb.toFixed(1)} L${x0.toFixed(1)},${(yt + rr).toFixed(1)} Q${x0.toFixed(1)},${yt.toFixed(1)} ${(x0 + rr).toFixed(1)},${yt.toFixed(1)} Z`);
            E.body.setAttribute("opacity", (0.97 * clamp((a - 0.3) * 2, 0, 1) * thin).toFixed(3)); }
        }
        E.slices.forEach((sl) => sl.bl.forEach((b) => put(b, o.alpha ?? 0.5)));
      },
    };

    // ---- OBJ sight_hud: { type: "sight_hud", shape?: "round"|"wide", color? (#8dffa6 green | "white"), range?: [[t, 0..1]] (the
    //   range marker on the bottom scale), elev?: [[t, 0..1]] (the marker on the left scale), lock?: [[t0, t1]] (target brackets
    //   blink round the centre), rec?: false (the blinking dot), at, until } — fixed to the frame over the shot (camera moves under
    //   it): a dark round (or wide) field, a reticle with a gap, range ticks, stadia marks, scales. No text. Pair with look "thermal".
    OBJ.sight_hud = {
      make: (g, o) => {
        const S = o._stage, host = S && S.cam && S.cam.parentNode, col = o.color === "white" ? "#f2f6f2" : o.color || "#8dffa6";
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const wide = o.shape === "wide", cx = 960, cy = 540, R = 500;
        const hole = wide ? `M150,110 L1770,110 Q1810,110 1810,150 L1810,930 Q1810,970 1770,970 L150,970 Q110,970 110,930 L110,150 Q110,110 150,110 Z` : `M${cx - R},${cy} A${R},${R} 0 1,0 ${cx + R},${cy} A${R},${R} 0 1,0 ${cx - R},${cy} Z`;
        el("path", { d: `M-10,-10 L1930,-10 L1930,1090 L-10,1090 Z ${hole}`, fill: "#040605", "fill-rule": "evenodd", opacity: 0.96 }, svg);
        el("path", { d: hole, fill: "none", stroke: "#000", "stroke-width": 90, opacity: 0.35 }, svg);
        el("path", { d: hole, fill: "none", stroke: col, "stroke-width": 2.4, opacity: 0.55 }, svg);
        let scan = ""; for (let y = 120; y < 970; y += 6) scan += `M100,${y} L1820,${y} `;
        el("path", { d: scan, stroke: "#000", "stroke-width": 1.2, opacity: 0.1 }, svg);
        const L = (d, w, op) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "square", opacity: op ?? 0.95 }, svg);
        const ink = (d, w) => el("path", { d, fill: "none", stroke: "#000", "stroke-width": w, "stroke-linecap": "square", opacity: 0.55 }, svg);
        const ret = `M${cx - 430},${cy} L${cx - 46},${cy} M${cx + 46},${cy} L${cx + 430},${cy} M${cx},${cy + 46} L${cx},${cy + 400} M${cx},${cy - 46} L${cx},${cy - 300}`;
        ink(ret, 7); L(ret, 3);
        let tk = ""; for (let i = 1; i <= 9; i++) { const hh = i % 3 === 0 ? 22 : 12; tk += `M${cx - 46 - i * 42},${cy - hh} L${cx - 46 - i * 42},${cy} M${cx + 46 + i * 42},${cy - hh} L${cx + 46 + i * 42},${cy} `; }
        ink(tk, 5); L(tk, 2.2);
        let sd = ""; for (const [dy, w] of [[80, 40], [130, 30], [180, 22], [230, 16]]) sd += `M${cx - w},${cy + dy} L${cx + w},${cy + dy} `;
        ink(sd, 5); L(sd, 2.2);
        const ch = `M${cx - 16},${cy + 20} L${cx},${cy + 4} L${cx + 16},${cy + 20}`; ink(ch, 6); L(ch, 2.6);
        el("circle", { cx, cy, r: 3.2, fill: col }, svg);
        let ls = ""; for (let i = 0; i <= 12; i++) ls += `M${cx - 470},${cy - 240 + i * 40} L${cx - 470 + (i % 4 === 0 ? 26 : 14)},${cy - 240 + i * 40} `;
        L(ls + `M${cx - 470},${cy - 240} L${cx - 470},${cy + 240}`, 2, 0.75);
        let bs = ""; for (let i = 0; i <= 16; i++) bs += `M${cx - 320 + i * 40},${cy + 452} L${cx - 320 + i * 40},${cy + 452 - (i % 4 === 0 ? 24 : 12)} `;
        L(bs + `M${cx - 320},${cy + 452} L${cx + 320},${cy + 452}`, 2, 0.75);
        const range = el("path", { d: "M-12,0 L12,0 L0,-16 Z", fill: col }, svg), elev = el("path", { d: "M0,-12 L0,12 L16,0 Z", fill: col }, svg);
        const lock = el("path", { d: `M${cx - 150},${cy - 110} l0,40 M${cx - 150},${cy - 110} l40,0 M${cx + 150},${cy - 110} l0,40 M${cx + 150},${cy - 110} l-40,0 M${cx - 150},${cy + 110} l0,-40 M${cx - 150},${cy + 110} l40,0 M${cx + 150},${cy + 110} l0,-40 M${cx + 150},${cy + 110} l-40,0`, fill: "none", stroke: col, "stroke-width": 3.4, opacity: 0 }, svg);
        const rec = el("circle", { cx: cx + 330, cy: cy - 330, r: 9, fill: col, opacity: 0 }, svg);
        return { svg, range, elev, lock, rec, cx, cy };
      },
      draw: (E, o, t, on) => {
        E.svg.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (!on) return;
        E.range.setAttribute("transform", `translate(${(E.cx - 320 + 640 * clamp(keyAt(o.range, t, 0.4), 0, 1)).toFixed(1)},${E.cy + 478})`);
        E.elev.setAttribute("transform", `translate(${E.cx - 500},${(E.cy + 240 - 480 * clamp(keyAt(o.elev, t, 0.5), 0, 1)).toFixed(1)})`);
        E.lock.setAttribute("opacity", inRanges(o.lock, t) && (t * 3) % 1 < 0.6 ? 0.95 : 0);
        E.rec.setAttribute("opacity", o.rec === false ? 0 : (t * 1.2) % 1 < 0.5 ? 0.9 : 0.15);
      },
    };

    // ---- OBJ fuel_gauge: { type: "fuel_gauge", x, y (dial centre), r? (px, 90), level: [[t, 0..1]] (needle; eased between keys),
    //   run?: [[t0, t1]] (the needle trembles: engine on), screen?: true (pinned to the frame instead of the stage), at, until } —
    //   a dark round dial: white ticks over a 240° sweep (long at empty, half, full), a red zone at empty, a pump glyph, a
    //   yellow-white needle. No letters. Drawn in front.
    OBJ.fuel_gauge = {
      make: (g, o) => {
        const S = o._stage;
        let host = g;
        if (o.screen) { const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null); try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none"); (S.cam.parentNode || g).appendChild(svg); } catch (e) { g.appendChild(svg); } host = svg; }
        else { try { if (o.front !== false && S && S.front) S.front.appendChild(g); } catch (e) { /* validator */ } }
        const G = el("g", {}, host), ang = (v) => (150 + 240 * v) * D2R, pt = (v, r) => [Math.cos(ang(v)) * r, Math.sin(ang(v)) * r];
        el("circle", { r: 100, fill: "#2e322a", stroke: INK, "stroke-width": 7 }, G);
        el("circle", { r: 88, fill: "#101210", stroke: "#4a5040", "stroke-width": 3 }, G);
        const a0 = pt(0, 74), a1 = pt(0.125, 74);
        el("path", { d: `M${fx2(a0)} A74,74 0 0,1 ${fx2(a1)}`, fill: "none", stroke: "#d8402e", "stroke-width": 12 }, G);
        let tk = ""; for (let i = 0; i <= 8; i++) { const v = i / 8, big = i % 4 === 0, p0 = pt(v, big ? 58 : 66), p1 = pt(v, 80); tk += `M${fx2(p0)} L${fx2(p1)} `; }
        el("path", { d: tk, stroke: "#f2f2ea", "stroke-width": 4.5, "stroke-linecap": "round" }, G);
        el("path", { d: "M-12,52 L4,52 L4,26 L-12,26 Z M4,32 L12,36 L12,48 L16,48 M-9,30 L1,30 L1,38 L-9,38 Z", fill: "none", stroke: "#f2f2ea", "stroke-width": 3, "stroke-linejoin": "round" }, G);
        const nd = el("path", { d: "M-10,0 L70,-2.2 L74,0 L70,2.2 Z", fill: "#ffe9a0", stroke: INK, "stroke-width": 1.5 }, G);
        el("circle", { r: 10, fill: "#3a3f34", stroke: INK, "stroke-width": 2 }, G);
        el("ellipse", { cx: -30, cy: -50, rx: 40, ry: 16, fill: "#ffffff", opacity: 0.07, transform: "rotate(-25,-30,-50)" }, G);
        return { G, nd, ang };
      },
      draw: (E, o, t, on) => {
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const v = clamp(keyAt(o.level, t, 0.5), 0, 1) + (inRanges(o.run, t) ? Math.sin(t * 31) * 0.006 : 0);
        E.G.setAttribute("transform", `translate(${o.x ?? 960},${o.y ?? 540}) scale(${((o.r || 90) / 100).toFixed(3)})`);
        E.nd.setAttribute("transform", `rotate(${(E.ang(v) / D2R).toFixed(2)})`);
      },
    };

    // ---- thermal look (mount): plate → dark grey; living → white-hot glow; dead / cold steel → flat grey
    function mount(S) {
      const st = S.shot.stage;
      for (const ob of [...S.objs]) { const o = ob.o; if (o.type === "vehicle" && o.smoke_screen) for (const [a, b] of o.smoke_screen) { const so = { type: "smoke_wall", vehicle: o.id, at: a, emit: Math.max(0.6, (b ?? a + 3) - a), ...(o.smoke || {}) }; so._stage = S; const g = el("g", {}, S.back); S.objs.push({ o: so, g, E: OBJ.smoke_wall.make(g, so, `${S.shot.id}sm${a}`), sortable: false }); } }
      const look = st.look === "thermal";
      const want = look || (st.actors || []).some((a) => a.thermal) || (st.crowd || []).some((c) => c.thermal) || (st.objects || []).some((o) => o.thermal);
      if (!want) return;
      const id = S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "") + "th", defs = el("defs", {}, S.svg);
      { const f = el("filter", { id: id + "hot", x: "-60%", y: "-40%", width: "220%", height: "180%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { in: "SourceAlpha", type: "matrix", values: "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0", result: "w" }, f);
        el("feMorphology", { in: "w", operator: "dilate", radius: "1.2", result: "wd" }, f);
        el("feGaussianBlur", { in: "wd", stdDeviation: "7", result: "gl" }, f);
        const m = el("feMerge", {}, f); for (const n of ["gl", "gl", "wd"]) el("feMergeNode", { in: n }, m); }
      { const f = el("filter", { id: id + "cold", x: "-10%", y: "-10%", width: "120%", height: "120%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { type: "matrix", values: "0.074 0.25 0.025 0 0.2  0.074 0.25 0.025 0 0.2  0.074 0.25 0.025 0 0.2  0 0 0 0.94 0" }, f); }
      // SP01 v13b (2026-11-20): the plate cut-outs can take EXACTLY the plate's CSS grade — grayscale(1) brightness(0.45) contrast(1.1)
      // = one sRGB matrix (0.2126 / 0.7152 / 0.0722 × 0.495, − 0.05) + the same 1 px blur, on the cut-out's IMAGE (a filter on the
      // clipped group blurred inside the polygon only: hard lighter edges); the old matrix (+ 0.03, no blur) left light patches.
      // OPT-IN (any `stage.thermal` object, regress c32_old: the E025 demo keeps the old one) — older shots keep the old matrix on the group.
      // SP01 v13b: stage.thermal = { dead?: "cold" (the dead run as cold as the night: near-invisible, only a very dark faint outline,
      // deadAlpha? 0.2 — 0 hides them) | "grey" (default: the old flat grey), plateDoors? (true: hinge / rolldoor / slidedoor / shutter_drop
      // take the plate grade, not the grey "cold" one — they are pieces of the plate) }; `thermal: {}` = only the exact cut-out grade.
      const TH = st.thermal && typeof st.thermal === "object" ? st.thermal : null, deadCold = !!(TH && TH.dead === "cold");
      if (TH) { const f = el("filter", { id: id + "plate", x: "-2%", y: "-2%", width: "104%", height: "104%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { type: "matrix", values: "0.105237 0.354024 0.035739 0 -0.05  0.105237 0.354024 0.035739 0 -0.05  0.105237 0.354024 0.035739 0 -0.05  0 0 0 1 0" }, f);
        el("feGaussianBlur", { stdDeviation: 1 }, f); }
      else { const f = el("filter", { id: id + "plate", x: "0", y: "0", width: "100%", height: "100%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { type: "matrix", values: "0.10 0.34 0.035 0 0.03  0.10 0.34 0.035 0 0.03  0.10 0.34 0.035 0 0.03  0 0 0 1 0" }, f); }
      if (deadCold) { const k = Math.max(0, TH.deadAlpha ?? 0.2), f = el("filter", { id: id + "deadcold", x: "-10%", y: "-10%", width: "120%", height: "120%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { type: "matrix", values: `0 0 0 0 0.02  0 0 0 0 0.02  0 0 0 0 0.025  ${(-0.2126 * k).toFixed(4)} ${(-0.7152 * k).toFixed(4)} ${(-0.0722 * k).toFixed(4)} ${k.toFixed(4)} 0` }, f); }
      const fl = (mode) => `url(#${id}${mode})`;
      if (look) {
        try { const img = S.cam.querySelector(".h2plate"); if (img && img.style) img.style.filter = "grayscale(1) brightness(0.45) contrast(1.1) blur(1px)"; } catch (e) { /* validator */ }
        S.fg.forEach((f) => (TH && f.img ? f.img : f.g).setAttribute("filter", fl("plate")));
      }
      const zc = (kind) => (kind === "zombie" ? (deadCold ? "deadcold" : "cold") : "hot");
      for (const A of S.list) { const m = A.thermal ?? (look ? zc(A.spec.kind) : null); if (m && m !== "off") A.F.g.setAttribute("filter", fl(m === "cold" && deadCold && A.spec.kind === "zombie" ? "deadcold" : m)); }
      for (const c of S.crowds) { const m = c.C.thermal ?? (look ? (c.C.kind === "animal" ? "hot" : zc(c.C.kind)) : null); if (m && m !== "off") c.m.forEach((mm) => mm.F.g.setAttribute("filter", fl(m === "cold" && deadCold && c.C.kind === "zombie" ? "deadcold" : m))); }
      for (const ob of S.objs) {
        const o = ob.o; if (/^(smoke_wall|smoke_slice|sight_hud|fuel_gauge|gunfire|bullet_hit|glow|label)$/.test(o.type)) continue;
        if (look && TH && TH.plateDoors !== false && o.thermal == null && /^(hinge|rolldoor|slidedoor|shutter_drop)$/.test(o.type)) { if (ob.g) ob.g.setAttribute("filter", fl("plate")); if (ob.E && ob.E.under && ob.E.under !== ob.g) ob.E.under.setAttribute("filter", fl("plate")); continue; }
        const m = o.thermal ?? (look && (ob.sortable || o.type === "vehicle") ? "cold" : null); if (!m || m === "off") continue;
        if (o.type === "vehicle" && o.kind === "tank" && ob.E && ob.E.body) ob.E.body.setAttribute("filter", fl("cold"));
        else if (ob.g) ob.g.setAttribute("filter", fl(m));
      }
    }
    HOOKS.onMount("e025_tank", { post: mount });
    H2_E025 = { mount: (S) => HOOKS.runMount(S), tankPt, tankGun };
  }
  // recoil: every shot of an actor's gunfire kicks the shooter (jolt steps merged into its timeline)
  function addRecoil(S) {
    for (const ob of S.objs) {
      const o = ob.o; if (o.type !== "gunfire" || !o.actor || o.recoil === false) continue;
      const A = S.actors[o.actor]; if (!A) continue;
      const F = FIRE[fireKind(o)] || FIRE.rifle, k = (A._lv && A._lv.gun && LEVELS[A._lv.gun].recoil) || 1; // motion 10: the kick by the shooter's gun level
      const rec = shotTimes(o).map((t) => ({ t, jolt: k === 1 ? { ...F.recoil } : { ...F.recoil, ...(F.recoil.lean != null ? { lean: F.recoil.lean * k } : {}), ...(F.recoil.ht != null ? { ht: F.recoil.ht * k } : {}) } }));
      A.do = [...(A.do || []), ...rec].sort((a, b) => a.t - b.t);
    }
  }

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
  function bodyEdit15(spec, a) {
    const hide = new Set(a.body_hide || []), out = { ...spec };
    out.body = (spec.body || []).filter((b) => !hide.has(b.type)).concat((a.body_add || []).map((b) => (typeof b === "string" ? { type: b } : { ...b })));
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
      dx += dir * push * hb * (1 - (1 - u) * (1 - u)); any = true;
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
  const e30G = (o) => { if (o && o.oneHand === false) return false; if (o && o.oneHand === true) return true; const c = window.H2_DATA && window.H2_DATA.cast, m = c && /E(\d+)/.exec(c.episode || ""); return (!!m && +m[1] >= 30) || !!(CUR && CUR.m37); }; // M37: every episode at motion 37 aims a one-hand gun by the scale on its OWN ground (was: id ≥ E030 only — a roof shooter aimed low)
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
            extra.push({ t: t0, slide: { d: Math.abs(fb[2]), dir: sd * Math.sign(fb[2]), dur: T - t0 } });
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
          if (Math.abs(dx) > 2) { extra.push({ t: t0, slide: { d: Math.abs(dx) / hs, dir: Math.sign(dx), dur: T - t0 } }); shifted += dx; }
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
          if (Math.abs(dx) > 2) { extra.push({ t: tB13, slide: { d: Math.abs(dx) / hs, dir: Math.sign(dx), dur: T - tB13 } }); shifted += dx; }
        } else if (B && K.pose && K.step !== false) {
          const xa = spotBefore(A, T).x + shifted, xb = spotBefore(B, T).x + (M8() && K._afterFin ? ((knockAt(S, B, T) || {}).dx || 0) : 0), side = Math.sign(xb - xa) || 1, fs = side * faceBefore(A, T); // motion 8: where a set-up blow pushed it
          const RP = M8() && K._varied && !K._noAlign ? K._varied : K.pose; // motion 8: a varied blow steps in as the written one, then _dx eases it
          const J = joints(poseOf(RP)), xs = [...J.hand, ...J.foot].map((q) => q[0] * fs);
          // H2-E023 (2026-10-31): a pose with `reachTip` (the staff_* poses) also reaches with the held tool's end, that many units
          // along the prop forearm past the fist (− = the back end)
          // H2-E026: a sword pose reaches along its blade (H.toolTip; the old forearm rule for every other tool)
          { const rt = poseOf(RP).reachTip; if (rt != null) xs.push(H.toolTip(J, rt, K.hand)[0] * fs); else if (K.tool) xs.push(H.toolTip(J, K.tool, K.hand ?? 1)[0] * fs); } // H2-E029 CQB kit: K.hand = the striking hand's blade; fight matrix: `tool` = the weapon's end
          const hs = hsStrike(S, A, T), hb = hsStrike(S, B, T);
          const need = Math.max(...xs) * hs + 2 * hb - (K.clash && H2_E026SW ? H2_E026SW.clashBack(B, T, K.pose) * hb : 0) - (K._fin ? 3 * hb : 0), gap = Math.abs(xb - xa); // H2-E026: a clash stops at the other blade; motion 8: a set-up kick lands IN the body
          if (gap - need > 4) {
            const t0 = T - W.swing - (K.wind ? W.wind * 0.5 : 0.14);
            extra.push({ t: t0, slide: { d: (gap - need) / hs, dir: side, dur: T - t0 } });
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
