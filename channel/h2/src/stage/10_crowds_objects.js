  // ---------------------------------------------------------------- crowds
  function buildCrowd(svg, C, plate, k) {
    const world = data().world, cast = data().cast;
    const r = rng(hash(`crowd:${C.seed ?? k}:${plate}`));
    const n = C.n || 10, [x0, y0, x1, y1] = C.area || [200, 700, 1700, 900];
    const pts = [];
    for (let i = 0; i < n; i++) {
      let best = null, bd = -1;
      for (let tries = 0; tries < 12; tries++) {
        const p = [lerp(x0, x1, r()), lerp(y0, y1, r())];
        const d = Math.min(...pts.map((q) => Math.hypot((q[0] - p[0]) / 1.4, q[1] - p[1])), 999);
        if (d > bd) { bd = d; best = p; }
      }
      pts.push(best);
    }
    pts.sort((a, b) => a[1] - b[1]);
    const mix = C.kind === "zombie" ? (world.crowd_mix?.[C.mix || "street"] || Object.keys(world.variants)) : null;
    return pts.map((p, i) => {
      let spec;
      if (C.kind === "animal") { const w = Array.isArray(C.who) ? C.who[i % C.who.length] : C.who || (C.species ? C.species : "ewe"); spec = { ...(C.species && !C.who ? { kind: "animal", species: C.species } : resolve(cast, w, world)), id: `${w}#${(C.seed ?? k) * 100 + i}` }; if (H.E038 && (C.species || C.coats || C.calves || C.bell)) spec = H.E038.crowdSpec(C, i, spec); } // H2-E038 pass A: species / coats / calves / bell
      else if (C.kind === "zombie") { const v = (C.who && C.who[i]) || mix[Math.floor(r() * mix.length)]; spec = resolve(cast, v, world, (C.seed ?? k) * 100 + i); }
      else if (C.mix && !(C.who && C.who[i]) && OBJ.__e38liveMix && (spec = OBJ.__e38liveMix(C, world, cast, r, i))) { /* H2-E038 pass A: a living crowd from a living world mix */ }
      else spec = (C.who && C.who[i]) ? resolve(cast, C.who[i], world) : generic(cast, (C.seed ?? k) * 100 + i);
      let face = C.face;
      let view = C.view || "side";
      if (Array.isArray(face)) { const dx = face[0] - p[0], dy = face[1] - p[1]; face = dx >= 0 ? 1 : -1; if (C.view === "auto" || !C.view) view = Math.abs(dx) < Math.abs(dy) * 0.9 && dy < 0 ? "back" : "side"; }
      if (face === undefined) face = r() < 0.5 ? 1 : -1;
      const F = figure(svg, spec, { tag: `:c${k}:${i}` });
      return { F, x: p[0], y: p[1], face, view, ph: r() * 6.28, per: 2.2 + r() * 1.4, delay: r() * (C.stagger || 0), speedJ: 0.85 + r() * 0.3 };
    });
  }
  function crowdClock(C, t) { // freeze intervals: the crowd's own clock stops dead
    let tz = t;
    for (const [a, b] of C.freeze || []) { if (t > a) tz -= Math.min(t, b) - a; }
    return tz;
  }
  // crowd look (engine pass 2026-10-21): C.look = [{ at, to: "up"|"down"|"camera"|[x, y], dur?, spread? }] — the heads turn
  // toward a point / up at the glass / down / to the camera, one after another (spread = s of lag across the crowd)
  function crowdLook(C, m, t, x, y, s) {
    let cur = null, lag = 0;
    for (const e of C.look || []) { const lg = (m.ph / 6.283) * (e.spread ?? 0.35); if (t >= (e.at || 0) + lg) { cur = e; lag = lg; } }
    if (!cur) return null;
    const u = smooth(seg(t, (cur.at || 0) + lag, (cur.at || 0) + lag + (cur.dur ?? 0.35)));
    if (cur.to === "up") return { u, ht: -40, lean: -4, gaze: [0.3, -2.3], neck: 30 };
    if (cur.to === "down") return { u, ht: 18, gaze: [0, 1.2], neck: -40 };
    if (cur.to === "camera") return { u, front: true };
    const [tx, ty] = cur.to, hy = y - 88 * s, a = Math.atan2(hy - ty, Math.abs(tx - x) + 1) / D2R;
    return { u, face: tx >= x ? 1 : -1, ht: clamp(-a * 0.8, -40, 24), lean: a > 25 ? -2 : null, gaze: [1.4, clamp(-a / 30, -2.3, 1.5)], neck: clamp(a * 0.8, -40, 40) };
  }
  // A2 (engine pass 4): a crowd changes what it does inside one shot. C.phases = [{ at, behavior, go?, face?, pose?, panic?,
  // expr? }] — each phase starts where the last one left the crowd (a move phase stops where its members got to when the next
  // phase begins). go.at is relative to the phase start; go.away: [x, y] (+ go.dist) sends every member AWAY from a point
  // (scatter / flee) instead of toward go.to.
  function crowdPhases(C) {
    if (C._ph) return C._ph;
    const base = { at: -1e9, behavior: C.behavior, go: C.go, pose: C.pose, panic: C.panic, expr: C.expr, face: C.face, amp: C.amp, cycle: C.cycle };
    const list = [base].concat((C.phases || []).map((p) => ({ ...base, face: undefined, ...p, go: p.go ? { ...p.go, at: (p.at || 0) + (p.go.at || 0) } : { at: p.at || 0 } })));
    list.sort((a, b) => a.at - b.at);
    return (C._ph = list);
  }
  function crowdState(C, m, tz) {
    if (C._st18b) { const r18 = C._st18b(C, m, tz); if (r18) return r18; } // motion 18 pass B: a reacting member's displacement (set only on motion-18 crowds with reactions)
    if (C._st38) { const r38 = C._st38(C, m, tz); if (r38) return r38; } // H2-E038 pass B (opt-in): crowd phases `paths` / `heave`
    const ph = crowdPhases(C), cx = (C.area[0] + C.area[2]) / 2, cy = (C.area[1] + C.area[3]) / 2;
    let x = m.x, y = m.y, cur = ph[0], mv = null, dir = 0, fromY = null;
    for (let i = 0; i < ph.length; i++) {
      const p = ph[i];
      if (i > 0 && tz < p.at) break;
      cur = p; mv = null;
      if (p.behavior !== "move" && p.behavior !== "pour") continue;
      const end = i + 1 < ph.length ? ph[i + 1].at : Infinity, g = p.go || {}, tt = Math.min(tz, end);
      const t0 = (g.at || 0) + m.delay, dur = (g.dur || 4) * m.speedJ, u = clamp((tt - t0) / dur, 0, 1);
      let tx, ty;
      if (g.away) { const dx = x - g.away[0], dy = y - g.away[1], L = Math.hypot(dx, dy) || 1, d = (g.dist || 600) * (0.8 + 0.4 * ((m.ph * 7) % 1)); tx = x + (dx / L) * d; ty = y + (dy / L) * d * 0.35; }
      else { tx = (g.to ? g.to[0] : x) + (m.x - cx) * (g.spread ?? 0.6); ty = (g.to ? g.to[1] : y) + (m.y - cy) * (g.spread ?? 0.6); }
      const sx = x, sy = y;
      fromY = sy;
      x = lerp(sx, tx, u); y = lerp(sy, ty, u) - (g.arc ? Math.sin(u * Math.PI) * g.arc : 0); // COMBAT: arc = spilling over a car
      mv = tz < end ? { u, sx, sy, tx, ty, gait: g.gait, end: g.end, t0, dur } : null;
      if (u > 0 && Math.abs(tx - sx) > 2) dir = tx > sx ? 1 : -1; // after arriving they keep facing the way they went
    }
    return { x, y, P: cur, mv, dir, phased: cur !== ph[0], fromY };
  }
  function crowdCycle(P, m, tz) {
    const c = P.cycle; if (!c) return null;
    const C2 = typeof c === "string" ? { name: c } : c; if (!CYCLE[C2.name]) return null;
    const r1 = (m.ph * 977.31) % 1, r2 = (m.ph * 131.7) % 1;
    if (r1 >= (C2.share ?? 1) || tz < (C2.from ?? -1e9)) return null;
    return { name: C2.name, ph: (tz - (C2.from ?? 0)) * (C2.rate ?? 3) * (0.85 + 0.3 * r2) + m.ph / 6.283 };
  }
  const phaseFace = (P, x, fallback) => (Array.isArray(P.face) ? (P.face[0] >= x ? 1 : -1) : typeof P.face === "number" ? P.face : fallback);
  // ===== SWARM (2026-11-07, guide/ground-fights.md "Swarmed"): a zombie crowd phase `{ behavior: "swarm", at, on: "<actor key>" |
  // [x, y], dur? (1.2 s each run-in), stagger? (0.12 s between members, nearest first), ring? (0.3 figure heights: the first
  // layer's distance), gait? ("run"), shove?: [t, …] (the hero shoves: the first layer is driven out and leans back, then presses
  // in again) }`. Members take slots round the target: left / right by where they start, three to a layer (one a little behind,
  // one level, one in front: the front ones hide the hero), further layers behind; they run in, then press: leaning in, hands
  // clawing at the target's chest, heads bobbing to bite. Crowd `kill` waves drop them where they press.
  function swarmAt(C, members, mi, m, P, tz, plate) {
    const A = CUR && typeof P.on === "string" ? CUR.actors[P.on] : null;
    const hx = A && A.cur ? A.cur.x : Array.isArray(P.on) ? P.on[0] : null, hy = A && A.cur ? A.cur.y : Array.isArray(P.on) ? P.on[1] : null;
    if (hx == null || !Number.isFinite(hx)) return null;
    if (!C._sw || C._sw.key !== P.at) {
      const st0 = members.map((q, i) => { const s = crowdState(C, q, P.at - 0.001); return { i, x: s.x, y: s.y, d: Math.abs(s.x - hx) + Math.abs(s.y - hy) * 0.5 }; }).sort((a, b) => a.d - b.d);
      const cnt = { "-1": 0, 1: 0 }, slots = [];
      st0.forEach((q, k) => { const side = Math.sign(q.x - hx) || (k % 2 ? 1 : -1), n = cnt[side]++; slots[q.i] = { side, layer: Math.floor(n / 3), n: n % 3, x0: q.x, y0: q.y, rank: k }; });
      C._sw = { key: P.at, slots };
    }
    const S0 = C._sw.slots[mi]; if (!S0) return null;
    const Hh = 100 * scaleAt(plate, hy, hx, C.ground) * (C.scale || 1);
    const ring = (P.ring ?? 0.3) + S0.layer * 0.26 + [0.04, 0, 0.07][S0.n], dyK = [-0.07, 0.03, 0.12][S0.n] + S0.layer * 0.02;
    const sx = hx + S0.side * ring * Hh, sy = hy + dyK * Hh;
    const delay = S0.rank * (P.stagger ?? 0.12), dur = (P.dur ?? 1.2) * (0.8 + 0.4 * ((m.ph * 7) % 1)), u = clamp((tz - P.at - delay) / dur, 0, 1), e = u * u * (3 - 2 * u);
    let x = lerp(S0.x0, sx, e), y = lerp(S0.y0, sy, e);
    const ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1);
    if (u < 1) {
      const gait = P.gait || "run", g = GAIT[gait] || GAIT.walk;
      return { x, y, face: Math.sign(sx - S0.x0) || -S0.side, pose: u > 0 ? CYCLE[g.cyc](Math.hypot(x - S0.x0, y - S0.y0) / strideAt(gait, ms) + m.ph) : POSE.z_stand() };
    }
    let push = 0;
    for (const ts of P.shove || []) { const v = tz - ts; if (v >= 0 && v < 1.4) push = Math.max(push, (S0.layer === 0 ? 1 : 0.45) * (v < 0.12 ? v / 0.12 : Math.exp(-(v - 0.12) * 2.6))); }
    const w = Math.sin(tz * (5 + 2 * ((m.ph * 3) % 1)) + m.ph * 5), face = -S0.side;
    x += S0.side * (push * 30 - 1.5 - 1.5 * w) * ms; // pressing in; a shove drives it out
    const dxL = Math.abs(hx - x) / ms;
    const arms = S0.layer === 0 && dxL < 46
      ? [{ ik: [dxL - 12 + 3 * w, -58 + 4 * w], elbow: "down" }, { ik: [dxL - 7, -66 - 3 * w], elbow: "down" }]
      : [{ a: 84 + 8 * w, e: -10 }, { a: 76 - 8 * w, e: -14 }];
    return { x, y, face, pose: { lean: 16 + 5 * w - 34 * push, ht: 6 + 7 * Math.max(0, w) - 10 * push, bob: 2, legs: [{ ik: [14, 0] }, { ik: [-16, 0] }], arms } };
  }
  function drawCrowd(C, members, t, plate) {
    const tz0 = crowdClock(C, t);
    const z = C.kind === "zombie";
    const jerk = (C.jerk || []).reduce((acc, a) => (t >= a ? acc + Math.exp(-(t - a) * 6) * Math.sin((t - a) * 40) : acc), 0);
    if (C.kind === "animal") return drawAnimalCrowd(C, members, t, tz0, plate, jerk);
    const kills = C.kill ? crowdKills(C, members) : null;
    const blasts = C.blast ? crowdBlast(C, members, plate) : null; // H2-E022: the afterburner blast
    for (const [mi, m] of members.entries()) {
      // H2-E025 v03.1 (block "H2-E025 GUN"): HE bursts / run over — the member drawn by its events (true), or a clock shift + offset
      // after it was knocked down and got up again
      const e25 = C._e25 ? C._e25(C, m, mi, tz0, plate, z) : null;
      if (e25 === true) continue;
      const tz = e25 ? e25.tz : tz0;
      if (blasts && blasts[mi] && tz >= blasts[mi].t) { drawBlasted(C, m, blasts[mi], tz, plate, z); continue; }
      if (m.F._dust) m.F._dust.setAttribute("opacity", 0);
      const K = kills && kills[mi];
      if (K && K.burn && tz >= K.t && OBJ.__e38crowdBurn && OBJ.__e38crowdBurn(C, members, mi, m, K, tz, plate, z)) continue; // H2-E038 pass A: a burning member runs on, then drops
      if (K && tz >= K.t) { // COMBAT: put down — frozen where it was hit, falling, then lying still with closed eyes
        const cs0 = crowdState(C, m, K.t), tau = tz - K.t, sw0 = z && cs0.P.behavior === "swarm" ? swarmAt(C, members, mi, m, cs0.P, K.t, plate) : null; // swarm: where it pressed
        const x0 = sw0 ? sw0.x : cs0.x, y0 = sw0 ? sw0.y : cs0.y, f0 = sw0 ? sw0.face : cs0.mv && cs0.mv.u < 1 ? (cs0.mv.tx > cs0.mv.sx ? 1 : -1) : cs0.phased && cs0.P.face !== undefined ? phaseFace(cs0.P, x0, m.face) : cs0.dir || m.face;
        const J0k = joints(z ? POSE.z_stand() : POSE.stand()), ms = scaleAt(plate, y0, x0, C.ground) * (C.scale || 1);
        const cSty = C.rest ? H2_E033F.crowdStyle(C, m, K) : K.style; // 2F hook: crowd `rest: "mixed"` (rest shapes)
        let J = downJ(cSty, tau, J0k, K.dur);
        if (stairsOn(C.stairs)) J = (C.rest ? H2_E033F.stairRest : stairRestFall)(J, downJ(cSty, 99, J0k, K.dur), tau, K.dur, x0, y0, f0, ms * ((m.F.spec && m.F.spec.height) || 1), plate, C.ground) || J; // H2-E030 E: on the stair treads
        m.cy = y0;
        draw(m.F, { x: x0, y: y0, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", exprOver: downExpr(tau, K.dur), t: tz, noShadow: false });
        bodyPuff(m.F, J, tau, K.fx);
        if (K.drag30 && OBJ.__m30drag) OBJ.__m30drag.member(C, m, mi, K, tau); // motion 30 E4: sinks below the crowd line
        continue;
      }
      if (m.F._d30 && OBJ.__m30drag) OBJ.__m30drag.off(m); // motion 30 E4: seeking back before the drag
      if (m.F._puff) bodyPuff(m.F, null, -1, false);
      m._cyc = null;
      const cs = crowdState(C, m, tz), P = cs.P;
      let x = cs.x + (e25 ? e25.dx : 0), y = cs.y + (e25 ? e25.dy : 0), pose, riseJ = null, face = cs.phased && P.face !== undefined ? phaseFace(P, x, m.face) : cs.dir || m.face;
      const sw = Math.sin((tz / m.per) * 2 * Math.PI + m.ph);
      const beh = P.behavior || "idle";
      if (z && beh === "swarm") { const r = swarmAt(C, members, mi, m, P, tz, plate); if (r) { x = r.x; y = r.y; face = r.face; pose = r.pose; } } // swarm kit
      if (!pose && cs.mv && cs.mv.u > 0 && cs.mv.u < 1) {
        const mv = cs.mv, gait = mv.gait || (z ? "shamble" : "walk");
        face = mv.tx > mv.sx ? 1 : -1;
        pose = CYCLE[(GAIT[gait] || GAIT.walk).cyc](Math.hypot(x - mv.sx, y - mv.sy) / strideAt(gait, scaleAt(plate, y, x, C.ground) * (C.scale || 1)) + m.ph);
        if (M4() && DEPTH_CAD[gait] && Math.abs(mv.ty - mv.sy) > (M5() ? 1.0 : 1.5) * Math.abs(mv.tx - mv.sx) && Math.abs(mv.ty - mv.sy) > 40) // motion 4: a crowd member walking toward / away
          pose = dWalk((tz - (mv.t0 || 0)) * DEPTH_CAD[gait] + m.ph, mv.ty > mv.sy ? "front" : "back", { run: gait === "run" || gait === "sprint" ? 1 : 0, zombie: !!z });
      }
      if (!pose) {
        if (z) {
          if (beh === "bang") { pose = (m.view === "back" && OBJ.__bang31 && OBJ.__bang31(tz, m, jerk, C)) || POSE.z_bang(); if (!pose._b31) pose.arms = pose.arms.map((a, i) => ({ ...a, a: a.a + 14 * Math.sin(tz * 7 + m.ph + i * 2) })); } // H2-E031 pass 2B: view "back" bangs with its back to the camera
          else if (beh === "crouch") pose = POSE.z_crouch_over();
          // H2-E012: the starved dead lying still in the grass ("lie"), and sitting up and getting to their feet one after
          // another ("rise": each member starts within P.spread s (default 1.4) of the phase, lie → sit → stand over P.blend s, 1.6)
          else if (beh === "lie") { pose = C.rest ? H2_E033F.crowdLie(C, m) : POSE.lie_side(); pose.lean = (pose.lean || 0) + 1.2 * sw; } // 2F hook: `rest: "mixed"` = mixed lies
          else if (beh === "rise") {
            const d0 = (P.at > -1e8 ? P.at : 0) + ((m.ph * 7) % 1) * (P.spread ?? 1.4), u = clamp((tz - d0) / (P.blend ?? 1.6), 0, 1);
            const A = POSE.lie_side(), B = POSE.sit_floor(), Cz = POSE.z_stand();
            riseJ = u < 0.5 ? blendJ(joints(A), joints(B), smooth(u * 2)) : blendJ(joints(B), joints(Cz), smooth(u * 2 - 1));
            pose = u < 0.5 ? A : Cz;
          }
          else if (beh === "still") {
            // H2-E010: the dead that have stopped hearing — arms hanging, a slight slump, head low, only a breathing sway.
            // A phase into "still" lowers the reaching arms over `blend` s (default 1.2) instead of snapping.
            const u = Math.min(1, Math.max(0, (tz - (P.at || 0)) / (P.blend ?? 1.2)));
            const reach = 72 + 6 * Math.sin((tz / m.per) * 2 * Math.PI + m.ph + 1), lerpA = (a, b) => a + (b - a) * u;
            if (m.view === "back") { pose = POSE.z_back(); pose.sway = 1.2 * sw; pose.ht = 8 + 6 * jerk; pose.arms = [{ a: lerpA(24, 4 + sw), e: lerpA(-14, 2) }, { a: lerpA(24, 4 - sw), e: lerpA(-14, 2) }]; }
            else { pose = POSE.z_still(); pose.sway = 1.2 * sw; pose.ht = lerpA(7, 12) + 4 * jerk; pose.lean = lerpA(18, 9); pose.arms = [{ a: lerpA(reach + 4, 7 + 2 * sw), e: lerpA(-8, 7) }, { a: lerpA(reach - 4, -3 - 2 * sw), e: lerpA(-12, 9) }]; }
          }
          else if (m.view === "back") { pose = POSE.z_back(); pose.sway = 2.6 * sw; pose.ht = 3 * sw + 6 * jerk; pose.arms = [{ a: 24 + 4 * sw, e: -14 }, { a: 24 - 4 * sw, e: -14 }]; }
          else { pose = POSE.z_stand(); pose.sway = 2.6 * sw; pose.ht = 7 + 4 * jerk; const reach = 72 + 6 * Math.sin((tz / m.per) * 2 * Math.PI + m.ph + 1); pose.arms = [{ a: reach + 4, e: -8 }, { a: reach - 4, e: -12 }]; }
        } else {
          const hp = P.pose || "stand";
          pose = breathe(poseOf(hp === "mix" ? ["stand", "arms_crossed", "stand", "hands_to_face", "sit_floor"][Math.floor(m.ph) % 5] : hp), tz, m.F.id);
          // H2-E026 fixes: a human crowd on a cycle — `cycle: "clap" | { name, rate? (3), share? (0..1 of the members, 1), from? }`
          // (on the crowd or a phase); each member its own phase and a ±15 % rate; the rest keep `pose`
          const cy = crowdCycle(P, m, tz);
          if (cy) { pose = CYCLE[cy.name](cy.ph, { view: m.view === "front" ? "front" : undefined }); m._cyc = cy; } else m._cyc = null;
          if (P.panic) pose = tremble(pose, tz, 1);
        }
      }
      if (C._rx18) { const q18 = C._rx18(C, m, mi, tz, cs, x, y, face, pose, plate, z); if (q18) { x = q18.x; y = q18.y; face = q18.face; pose = q18.pose; if (q18.J) riseJ = q18.J; } } // motion 18 pass B: reaction / gait-variety pose (set only on motion-18 crowds)
      m.cy = y;
      const ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1), lk = C.look ? crowdLook(C, m, t, x, y, ms) : null;
      let exprOver = null;
      if (lk && lk.u > 0) {
        if (lk.front) { if (lk.u > 0.5) pose = z ? POSE.z_front() : m._cyc ? CYCLE[m._cyc.name](m._cyc.ph, { view: "front" }) : POSE.stand_front(); }
        else { pose = { ...pose, ht: lerp(pose.ht || 0, lk.ht, lk.u), lean: lk.lean != null ? lerp(pose.lean || 0, lk.lean, lk.u) : pose.lean }; exprOver = { gaze: lk.gaze.map((v) => v * lk.u) }; if (lk.face && lk.u > 0.5 && !(beh === "move" || beh === "pour")) face = lk.face; }
      }
      if (C._wx) { const q = C._wx(C, m, tz, x, y, face, pose); if (q) pose = q; } // weather pass (99x_weather.js): the dead lean / stagger in the wind
      const csec = M3() && cs.mv ? secCrowd(cs.mv, tz, ms, Math.hypot(x - cs.mv.sx, y - cs.mv.sy) / strideAt(cs.mv.gait || (z ? "shamble" : "walk"), ms * 1) + m.ph) : null; // motion 3
      draw(m.F, { x, y, s: ms, face, pose, joints: riseJ || undefined, expr: z ? "zombie" : P.expr || "worried", exprOver, t: tz, noShadow: false, freeArm: m._cyc ? "both" : undefined, ...(csec ? { sec: csec } : {}) });
    }
  }

  // animal crowds (H2-E005): a flock / herd. behavior: graze (default: heads down and up, a few standing alert) | alert
  // (every head up, facing C.face) | lie | mill (drifting about) | move (go:{to, at, dur, gait walk|trot|run, spread})
  function drawAnimalCrowd(C, members, t, tz, plate, jerk) {
    for (const m of members) {
      const cs = crowdState(C, m, tz), P = cs.P, beh = P.behavior || "graze";
      let x = cs.x, y = cs.y, face = cs.phased && P.face !== undefined ? phaseFace(P, x, m.face) : cs.dir || m.face, pose;
      // a bird flying off keeps its take-off size (its y is in the air, not a foot line)
      const flying = (P.behavior === "move" || P.behavior === "pour") && (P.go || {}).gait === "fly" && cs.fromY != null;
      const s = scaleAt(plate, flying ? cs.fromY : y, x, C.ground) * (C.scale || 1), kit = H.animalKit(m.F.spec.species), sp = kit.sp;
      const cyc = (name, dist) => kit.cycle(name)(dist / (sp.stride * s * (ASTRIDE[name] || 1)) + m.ph);
      if (beh === "move" || beh === "pour") {
        const mv = cs.mv, g = P.go || {};
        // birds take off with go.gait "fly" (wings beat on the clock; give the move an `arc` via go.to above the ground)
        if (mv && mv.u > 0 && mv.u < 1) { if (Math.abs(mv.tx - mv.sx) > 2) face = mv.tx > mv.sx ? 1 : -1; pose = mv.gait === "fly" && kit.cycle("fly", true) ? kit.cycle("fly")(tz * FLAP_RATE + m.ph) : cyc(kit.cycle(mv.gait, true) ? mv.gait : "walk", Math.hypot(x - mv.sx, y - mv.sy)); }
        else pose = kit.pose(g.end || "stand");
      } else if (beh === "mill") {
        const amp = P.amp || 26, w = (2 * Math.PI) / (m.per * 4), ph = tz * w + m.ph;
        x = cs.x + amp * Math.sin(ph); face = Math.cos(ph) >= 0 ? 1 : -1;
        pose = cyc("walk", Math.abs(amp * Math.sin(ph)) + tz * 6);
      } else if (beh === "lie") pose = kit.pose(m.ph > 3 ? "lie" : "lie_head_down");
      else if (beh === "alert" || beh === "bunch" || beh === "stare") pose = kit.pose("alert");
      else if (kit.bird && (beh === "perch" || beh === "call" || beh === "flap")) pose = beh === "perch" ? kit.pose("perch") : kit.cycle(beh)(tz * (beh === "flap" ? FLAP_RATE : 1.4) + m.ph);
      else if (H.E038 && H.E038.abeh[beh]) pose = H.E038.abeh[beh](kit, tz, m, P); // H2-E038 pass A: bawl / drink / slam / tangled
      else { // graze: each one lifts its head now and then (birds peck)
        const up = Math.sin(tz / (m.per * 2.2) + m.ph * 3) > (C.upShare != null ? 1 - 2 * C.upShare : 0.35);
        pose = kit.pose(up ? "stand" : "graze");
      }
      if (jerk > 0.05) pose = { ...pose, neck: (pose.neck ?? 34) + 30 * jerk };
      if (Array.isArray(C.face) && beh !== "move" && beh !== "pour" && beh !== "mill") face = C.face[0] >= x ? 1 : -1;
      m.cy = y;
      const lk = C.look ? crowdLook(C, m, t, x, y, s) : null;
      if (lk && lk.u > 0 && !lk.front) { pose = { ...pose, neck: lerp(pose.neck ?? 34, lk.neck, lk.u) }; if (lk.face && lk.u > 0.5 && beh !== "move" && beh !== "mill") face = lk.face; }
      draw(m.F, { x, y, s, face, pose, t: tz + m.ph, noShadow: false });
    }
  }

  // text width estimate for the chat app's font (Inter, em widths per character, a little generous) — deterministic, so
  // validate / preview / render wrap the same way
  const EMW = { " ": 0.27, ".": 0.28, ",": 0.28, "'": 0.24, "’": 0.24, "!": 0.3, ":": 0.28, ";": 0.28, "-": 0.42, "?": 0.52, "\"": 0.42, "(": 0.36, ")": 0.36,
    i: 0.26, j: 0.27, l: 0.26, f: 0.35, t: 0.37, r: 0.39, s: 0.52, c: 0.55, z: 0.52, x: 0.54, v: 0.54, y: 0.54, k: 0.55, a: 0.57, e: 0.58, g: 0.62, b: 0.62, d: 0.62, h: 0.6, n: 0.6, o: 0.6, p: 0.62, q: 0.62, u: 0.6, w: 0.8, m: 0.9,
    I: 0.29, J: 0.52, L: 0.54, M: 0.88, W: 0.98, "✓": 0.62 };
  function textWidth(str, size) { let w = 0; for (const ch of String(str)) w += EMW[ch] ?? (/[A-Z]/.test(ch) ? 0.7 : /[0-9]/.test(ch) ? 0.62 : 0.62); return w * size * 1.04; }

  // ---------------------------------------------------------------- objects
  // H2-E010: an object with `follow: <actor>` sits on that actor every frame — `from: "head"` (default) | "hand" (+ `hand`
  // 0|1, default 1) | "feet", nudged by `dx` / `dy` stage px (a phone glowing in the hand, song rings from a moving singer)
  const followPt = (o) => {
    if (!o.follow || !o._stage) return null;
    const A = o._stage.actors[o.follow];
    if (!A || !A.headPx) return null;
    const p = o.from === "hand" ? (A.handPx || [])[o.hand ?? 1] || A.headPx : o.from === "feet" ? (A.feetPx || A.headPx) : A.headPx;
    return [p[0] + (o.dx || 0), p[1] + (o.dy || 0)];
  };
  // ---- phone_ui apps (H2-E014 rev 3): o.app = "weather" (rain radar) | "alarm". Built over the phone's screen with its own
  // light-on-dark status bar; signal keys / notice work as in the chat.
  //   weather: { place ("Ravelin"), loaded? (s: "Loading radar…" until then), move?: [from, to] (the storm cell's path across the
  //     map, 0..1 of its width, default [-0.35, 0.55]; moveEnd = when it arrives, s), days? (["Now","Tue","Wed","Thu"]), day ("Thu"), headline ("Storm ·
  //     heavy rain"), detail ("Gusts 70 km/h · 40 mm"), updated ("23:58") }
  //   alarm: { alarm ("04:00"), label ("Capsule"), setAt? (s: the switch flips on), rings? ("Rings in 3 h 58 min"), others? ([["06:30",
  //     "Ward round"], …]) }
  // H2-E025 p05: a stick-figure hand holding the phone up to the camera (o.hold: "left" | "right"): the arm (a bold ink line
  // from below the frame), the round fist on the phone's lower side and the thumb across the bezel
  function phoneHand(G, o, P) {
    if (!o.hold) return;
    const { L, T, w, h, k } = P, side = o.hold === "left" ? -1 : 1, ex = side > 0 ? L + w + 6 * k : L - 6 * k, ey = T + h * 0.7;
    const HG = el("g", {}, G), lw = 30 * k;
    el("path", { d: `M${ex + side * 150 * k},${T + h + 520 * k} C${ex + side * 140 * k},${T + h + 200 * k} ${ex + side * 70 * k},${ey + 120 * k} ${ex},${ey}`, stroke: "#141414", "stroke-width": lw, fill: "none", "stroke-linecap": "round" }, HG);
    el("circle", { cx: ex, cy: ey, r: 34 * k, fill: "#141414" }, HG);
    el("path", { d: `M${ex},${ey - 20 * k} L${ex - side * 46 * k},${ey - 58 * k}`, stroke: "#141414", "stroke-width": 22 * k, "stroke-linecap": "round" }, HG);
    for (const dy of [-6, 22, 50]) el("path", { d: `M${ex},${ey + dy * k} L${ex - side * 26 * k},${ey + (dy + 6) * k}`, stroke: "#141414", "stroke-width": 18 * k, "stroke-linecap": "round" }, HG);
  }
  function phoneApp(o, G, P) {
    const { sx, sy, sw, sh, k, txt } = P, A = { kind: o.app };
    const scr = el("g", {}, G);
    const cpid = "app" + Math.round(sx) + Math.round(sy) + o.app, cp = el("clipPath", { id: cpid }, el("defs", {}, scr));
    el("rect", { x: sx, y: sy, width: sw, height: sh, rx: 44 * k }, cp);
    const S = el("g", { "clip-path": `url(#${cpid})` }, scr);
    const dark = o.app === "alarm" ? "#0d0f12" : o.app === "photos" ? "#000000" : "#0f1c2b";
    el("rect", { x: sx, y: sy, width: sw, height: sh, fill: dark }, S);
    // status bar (light): time, notch, signal, battery
    txt(o.time || "23:58", { x: sx + 34 * k, y: sy + 38 * k, "font-size": 22 * k, "font-weight": 700, fill: "#f2f5f7" }, S);
    el("rect", { x: sx + sw / 2 - 52 * k, y: sy + 12 * k, width: 104 * k, height: 28 * k, rx: 14 * k, fill: "#000" }, S);
    A.bars = Array.from({ length: 4 }, (_, i) => el("rect", { x: sx + sw - 128 * k + i * 9 * k, y: sy + (34 - 6 - i * 4) * k, width: 6 * k, height: (6 + i * 4) * k, rx: 1, fill: "#f2f5f7" }, S));
    el("rect", { x: sx + sw - 82 * k, y: sy + 20 * k, width: 40 * k, height: 18 * k, rx: 5 * k, fill: "none", stroke: "#f2f5f7", "stroke-width": 2.5 * k }, S);
    el("rect", { x: sx + sw - 78 * k, y: sy + 24 * k, width: 12 * k, height: 10 * k, rx: 2, fill: "#e8b33a" }, S);
    A.noSvc = txt("No service", { x: sx + sw - 140 * k, y: sy + 38 * k, "font-size": 18 * k, fill: "#c9d2d8", "text-anchor": "end", opacity: 0 }, S);
    if (o.app === "weather") {
      txt(o.place || "Ravelin", { x: sx + 26 * k, y: sy + 92 * k, "font-size": 34 * k, "font-weight": 700, fill: "#ffffff" }, S);
      txt("Rain radar", { x: sx + 26 * k, y: sy + 120 * k, "font-size": 20 * k, fill: "#9fb3c6" }, S);
      A.live = el("g", { opacity: 0 }, S);
      el("rect", { x: sx + sw - 96 * k, y: sy + 74 * k, width: 70 * k, height: 28 * k, rx: 14 * k, fill: "#d93a2e" }, A.live);
      txt("LIVE", { x: sx + sw - 61 * k, y: sy + 94 * k, "font-size": 17 * k, "font-weight": 700, fill: "#fff", "text-anchor": "middle" }, A.live);
      // the map: land, parks, a street grid, the river with its island and two bridges, the hospital pin
      const mx = sx + 14 * k, my = sy + 138 * k, mw = sw - 28 * k, mh = 470 * k, mid = cpid + "m", mcp = el("clipPath", { id: mid }, el("defs", {}, S));
      el("rect", { x: mx, y: my, width: mw, height: mh, rx: 18 * k }, mcp);
      const M = el("g", { "clip-path": `url(#${mid})` }, S);
      el("rect", { x: mx, y: my, width: mw, height: mh, fill: "#1e2b34" }, M);
      for (const [px, py, r] of [[0.18, 0.2, 40], [0.78, 0.74, 52], [0.86, 0.18, 30], [0.12, 0.82, 36]]) el("ellipse", { cx: mx + px * mw, cy: my + py * mh, rx: r * k, ry: r * 0.7 * k, fill: "#22382c" }, M);
      let gd = "";
      for (let i = 1; i < 9; i++) gd += `M${mx + (i / 9) * mw + Math.sin(i) * 6 * k},${my} L${mx + (i / 9) * mw - Math.cos(i) * 10 * k},${my + mh} `;
      for (let j = 1; j < 11; j++) gd += `M${mx},${my + (j / 11) * mh} L${mx + mw},${my + (j / 11) * mh + Math.sin(j * 1.7) * 8 * k} `;
      el("path", { d: gd, stroke: "#2c3b45", "stroke-width": 2 * k, fill: "none" }, M);
      el("path", { d: `M${mx - 10 * k},${my + 0.62 * mh} C${mx + 0.25 * mw},${my + 0.48 * mh} ${mx + 0.45 * mw},${my + 0.72 * mh} ${mx + 0.6 * mw},${my + 0.6 * mh} S${mx + 0.9 * mw},${my + 0.38 * mh} ${mx + mw + 10 * k},${my + 0.44 * mh}`, stroke: "#2a5878", "stroke-width": 30 * k, fill: "none", "stroke-linecap": "round" }, M);
      el("ellipse", { cx: mx + 0.52 * mw, cy: my + 0.64 * mh, rx: 22 * k, ry: 12 * k, fill: "#26343d", stroke: "#3c4d58", "stroke-width": 1.5 * k }, M);
      el("path", { d: `M${mx + 0.36 * mw},${my + 0.5 * mh} L${mx + 0.44 * mw},${my + 0.74 * mh} M${mx + 0.66 * mw},${my + 0.45 * mh} L${mx + 0.7 * mw},${my + 0.68 * mh}`, stroke: "#4a5b66", "stroke-width": 5 * k, "stroke-linecap": "round" }, M);
      txt("RAVELIN", { x: mx + 0.5 * mw, y: my + 0.3 * mh, "font-size": 15 * k, "font-weight": 700, fill: "#6f8796", "text-anchor": "middle", "letter-spacing": 4 * k }, M);
      // the storm: one big cell (green → yellow → orange → red core) + a trailing small one
      const blob = (r, wob, seed) => { let d = ""; for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2, rr = r * (1 + wob * Math.sin(a * 3 + seed) + wob * 0.6 * Math.cos(a * 5 + seed * 2)); d += (i ? "L" : "M") + (Math.cos(a) * rr * 1.25).toFixed(1) + "," + (Math.sin(a) * rr).toFixed(1) + " "; } return d + "Z"; };
      A.cell = el("g", {}, M);
      [[150, 0.14, "#3fae4f", 0.5], [104, 0.18, "#e8cf3a", 0.6], [64, 0.22, "#ec7a2a", 0.72], [30, 0.26, "#d93a2e", 0.85]].forEach(([r, w, c, al], i) => el("path", { d: blob(r * k, w, i + 1), fill: c, opacity: al }, A.cell));
      const c2 = el("g", { transform: `translate(${-170 * k},${70 * k})` }, A.cell);
      [[62, "#3fae4f", 0.45], [34, "#e8cf3a", 0.55]].forEach(([r, c, al], i) => el("path", { d: blob(r * k, 0.2, i + 4), fill: c, opacity: al }, c2));
      A.map = { mx, my, mw, mh };
      // the hospital pin (white, a red cross) over the storm
      const hx = mx + 0.58 * mw, hy = my + 0.52 * mh;
      el("path", { d: `M${hx},${hy + 22 * k} C${hx - 6 * k},${hy + 10 * k} ${hx - 16 * k},${hy + 2 * k} ${hx - 16 * k},${hy - 8 * k} A${16 * k},${16 * k} 0 1 1 ${hx + 16 * k},${hy - 8 * k} C${hx + 16 * k},${hy + 2 * k} ${hx + 6 * k},${hy + 10 * k} ${hx},${hy + 22 * k} Z`, fill: "#ffffff", stroke: "#0f1c2b", "stroke-width": 2 * k }, M);
      el("path", { d: `M${hx - 7 * k},${hy - 8 * k} L${hx + 7 * k},${hy - 8 * k} M${hx},${hy - 15 * k} L${hx},${hy - 1 * k}`, stroke: "#d93a2e", "stroke-width": 4 * k }, M);
      txt("You", { x: hx + 22 * k, y: hy - 2 * k, "font-size": 16 * k, "font-weight": 700, fill: "#ffffff" }, M);
      // loading veil
      A.load = el("g", {}, M);
      el("rect", { x: mx, y: my, width: mw, height: mh, fill: "#0f1c2b", opacity: 0.82 }, A.load);
      A.spin = el("path", { d: `M${mx + mw / 2},${my + mh / 2 - 26 * k} A${26 * k},${26 * k} 0 1 1 ${mx + mw / 2 - 26 * k},${my + mh / 2}`, stroke: "#9fb3c6", "stroke-width": 5 * k, fill: "none", "stroke-linecap": "round" }, A.load);
      txt("Loading radar…", { x: mx + mw / 2, y: my + mh / 2 + 56 * k, "font-size": 20 * k, fill: "#c9d6e0", "text-anchor": "middle" }, A.load);
      // timeline with its playhead
      const ty = sy + 640 * k, days = o.days || ["Now", "Tue", "Wed", "Thu"];
      el("path", { d: `M${sx + 30 * k},${ty} L${sx + sw - 30 * k},${ty}`, stroke: "#30475a", "stroke-width": 6 * k, "stroke-linecap": "round" }, S);
      days.forEach((d, i) => { const x = sx + 30 * k + (i / (days.length - 1)) * (sw - 60 * k); el("circle", { cx: x, cy: ty, r: 4 * k, fill: "#6f8796" }, S); txt(d, { x, y: ty + 30 * k, "font-size": 17 * k, fill: i === days.length - 1 ? "#ffd25a" : "#9fb3c6", "font-weight": i === days.length - 1 ? 700 : 400, "text-anchor": "middle" }, S); });
      A.head = el("circle", { cx: sx + 30 * k, cy: ty, r: 11 * k, fill: "#ffffff", stroke: "#2f6f9a", "stroke-width": 3 * k }, S);
      A.tl = [sx + 30 * k, sx + sw - 30 * k];
      // forecast card: rain cloud icon, day, headline, detail
      const cy = sy + 694 * k;
      el("rect", { x: sx + 16 * k, y: cy, width: sw - 32 * k, height: 112 * k, rx: 20 * k, fill: "#16283a", stroke: "#24405a", "stroke-width": 2 * k }, S);
      const ix = sx + 64 * k, iy = cy + 50 * k;
      el("path", { d: `M${ix - 26 * k},${iy + 8 * k} A${14 * k},${14 * k} 0 0 1 ${ix - 18 * k},${iy - 14 * k} A${18 * k},${18 * k} 0 0 1 ${ix + 14 * k},${iy - 16 * k} A${14 * k},${14 * k} 0 0 1 ${ix + 26 * k},${iy + 8 * k} Z`, fill: "#c9d6e0" }, S);
      el("path", { d: `M${ix - 14 * k},${iy + 16 * k} l-5,14 M${ix},${iy + 16 * k} l-5,14 M${ix + 14 * k},${iy + 16 * k} l-5,14`, stroke: "#5aa8ff", "stroke-width": 3.4 * k, "stroke-linecap": "round" }, S);
      txt((o.day || "Thu").toUpperCase(), { x: sx + 108 * k, y: cy + 38 * k, "font-size": 18 * k, "font-weight": 700, fill: "#ffd25a", "letter-spacing": 2 * k }, S);
      txt(o.headline || "Storm · heavy rain", { x: sx + 108 * k, y: cy + 70 * k, "font-size": 26 * k, "font-weight": 700, fill: "#ffffff" }, S);
      txt(o.detail || "Gusts 70 km/h · 40 mm", { x: sx + 108 * k, y: cy + 98 * k, "font-size": 18 * k, fill: "#9fb3c6" }, S);
      A.upd = txt("Updated " + (o.updated || o.time || "23:58"), { x: sx + sw / 2, y: sy + sh - 22 * k, "font-size": 16 * k, fill: "#6f8796", "text-anchor": "middle" }, S);
    } else if (o.app === "photos") {
      // H2-E025 p05 (2026-11-03): the phone's photo viewer showing a photo of a monitor (Tully's photo of the signal tower's
      // train log, Day 13). { app: "photos", date? ("19:58"), log: { title, rows: ["15:30 …" | { time, text, red }] },
      // zoom?: [[t, k]] (pinch zoom on the selected row), hold?: "left"|"right" (a hand holding the phone, see phoneHand) }
      const mono = "IBM Plex Mono, monospace";
      txt("‹", { x: sx + 22 * k, y: sy + 100 * k, "font-size": 50 * k, fill: "#4da3ff" }, S);
      txt("Photos", { x: sx + 52 * k, y: sy + 94 * k, "font-size": 26 * k, fill: "#4da3ff" }, S);
      txt(o.date || "19:58", { x: sx + sw / 2 + 30 * k, y: sy + 94 * k, "font-size": 22 * k, "font-weight": 700, fill: "#f2f5f7", "text-anchor": "middle" }, S);
      txt("•••", { x: sx + sw - 34 * k, y: sy + 92 * k, "font-size": 24 * k, fill: "#4da3ff", "text-anchor": "end" }, S);
      // the photo: a dim control room, the log monitor shot slightly askew
      const px = sx, py = sy + 122 * k, pw = sw, ph = Math.min(sh - 330 * k, sw * 1.18), pid = cpid + "ph", pcp = el("clipPath", { id: pid }, el("defs", {}, S));
      el("rect", { x: px, y: py, width: pw, height: ph }, pcp);
      const PH = el("g", { "clip-path": `url(#${pid})` }, S), Z = el("g", {}, PH);
      el("rect", { x: px, y: py, width: pw, height: ph, fill: "#1c262d" }, Z);
      el("rect", { x: px, y: py + ph * 0.78, width: pw, height: ph * 0.22, fill: "#2a3238" }, Z);
      for (let i = 0; i < 6; i++) el("rect", { x: px + (i * 0.18 + 0.02) * pw, y: py + ph * 0.82, width: 0.12 * pw, height: 6 * k, rx: 3 * k, fill: "#3b454c" }, Z);
      const lg = o.log || {}, rows = (lg.rows || []).map((r) => (typeof r === "string" ? { time: r.slice(0, 5), text: r.slice(5).trim() } : r));
      const mx = px + 0.07 * pw, my = py + 0.07 * ph, mw = pw * 0.86, mh = ph * 0.7;
      const MON = el("g", { transform: `rotate(-2.2 ${(mx + mw / 2).toFixed(1)} ${(my + mh / 2).toFixed(1)})` }, Z);
      el("rect", { x: mx - 14 * k, y: my - 14 * k, width: mw + 28 * k, height: mh + 28 * k, rx: 10 * k, fill: "#0d0f11", stroke: "#2e3336", "stroke-width": 2 * k }, MON);
      el("rect", { x: mx, y: my, width: mw, height: mh, fill: "#08121a" }, MON);
      const fs = Math.min(30 * k, mw / 15.5), lh = fs * 1.28, tx0 = mx + 14 * k;
      let yy = my + 10 * k;
      if (lg.title) { el("rect", { x: mx, y: yy - 4 * k, width: mw, height: lh * 1.1, fill: "#1d3a4e" }, MON); txt(lg.title, { x: tx0, y: yy + lh * 0.78, "font-family": mono, "font-weight": 700, "font-size": fs, fill: "#bfe3ff" }, MON); yy += lh * 1.3; }
      const sel = lg.select ?? rows.findIndex((r) => r.red), maxW = mw - 28 * k - fs * 3.4;
      A.selY = yy;
      rows.forEach((r, i) => {
        const words = String(r.text || "").split(/\s+/).filter(Boolean), lines = []; let ln = "";
        for (const w of words) { const c = ln ? ln + " " + w : w; if (c.length * fs * 0.61 <= maxW || !ln) ln = c; else { lines.push(ln); ln = w; } }
        if (ln) lines.push(ln);
        const hgt = lines.length * lh + 8 * k, red = !!r.red;
        if (i === sel) { el("rect", { x: mx + 4 * k, y: yy - 2 * k, width: mw - 8 * k, height: hgt, rx: 4 * k, fill: red ? "#4a0e0e" : "#173246", stroke: red ? "#ff4a3a" : "none", "stroke-width": 2.5 * k }, MON); A.selY = yy + hgt / 2; }
        const col = r.color || (red ? "#ff5a4a" : "#cfeee0");
        txt(r.time || "", { x: tx0, y: yy + lh * 0.8, "font-family": mono, "font-weight": 700, "font-size": fs, fill: col }, MON);
        lines.forEach((l, j) => txt(l, { x: tx0 + fs * 3.4, y: yy + lh * 0.8 + j * lh, "font-family": mono, "font-weight": 700, "font-size": fs, fill: col }, MON));
        yy += hgt + 6 * k;
      });
      for (let y2 = my; y2 < my + mh; y2 += 5 * k) el("rect", { x: mx, y: y2, width: mw, height: 1.4 * k, fill: "#000", opacity: 0.18 }, MON);
      el("path", { d: `M${mx + mw * 0.58},${my} L${mx + mw * 0.72},${my} L${mx + mw * 0.44},${my + mh} L${mx + mw * 0.3},${my + mh} Z`, fill: "#ffffff", opacity: 0.06 }, MON);
      A.zoomG = Z; A.zc = [px + pw / 2, py + ph / 2]; A.ph = [py, ph];
      // thumbnails + toolbar
      const ty = py + ph + 24 * k, tw = (sw - 40 * k) / 7;
      for (let i = 0; i < 7; i++) el("rect", { x: sx + 20 * k + i * tw + 2 * k, y: ty, width: tw - 4 * k, height: tw - 4 * k, rx: 4 * k, fill: ["#3a4650", "#2b3640", "#08121a", "#4a4036", "#33403a", "#2e3a48", "#3c3c44"][i], stroke: i === 2 ? "#ffffff" : "none", "stroke-width": 3 * k }, S);
      const by = sy + sh - 52 * k, ic = { stroke: "#4da3ff", "stroke-width": 3.2 * k, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
      const bx = (f) => sx + sw * f;
      el("path", { d: `M${bx(0.14) - 12 * k},${by - 6 * k} L${bx(0.14) - 12 * k},${by + 14 * k} L${bx(0.14) + 12 * k},${by + 14 * k} L${bx(0.14) + 12 * k},${by - 6 * k} M${bx(0.14)},${by + 4 * k} L${bx(0.14)},${by - 20 * k} M${bx(0.14) - 8 * k},${by - 12 * k} L${bx(0.14)},${by - 20 * k} L${bx(0.14) + 8 * k},${by - 12 * k}`, ...ic }, S);
      el("path", { d: `M${bx(0.38)},${by + 14 * k} C${bx(0.38) - 26 * k},${by - 2 * k} ${bx(0.38) - 14 * k},${by - 22 * k} ${bx(0.38)},${by - 8 * k} C${bx(0.38) + 14 * k},${by - 22 * k} ${bx(0.38) + 26 * k},${by - 2 * k} ${bx(0.38)},${by + 14 * k} Z`, ...ic }, S);
      el("circle", { cx: bx(0.62), cy: by - 2 * k, r: 15 * k, ...ic }, S); el("path", { d: `M${bx(0.62)},${by - 3 * k} L${bx(0.62)},${by + 7 * k} M${bx(0.62)},${by - 10 * k} L${bx(0.62)},${by - 9 * k}`, ...ic }, S);
      el("path", { d: `M${bx(0.86) - 13 * k},${by - 12 * k} L${bx(0.86) + 13 * k},${by - 12 * k} M${bx(0.86) - 10 * k},${by - 12 * k} L${bx(0.86) - 8 * k},${by + 14 * k} L${bx(0.86) + 8 * k},${by + 14 * k} L${bx(0.86) + 10 * k},${by - 12 * k} M${bx(0.86) - 5 * k},${by - 12 * k} L${bx(0.86) - 5 * k},${by - 17 * k} L${bx(0.86) + 5 * k},${by - 17 * k} L${bx(0.86) + 5 * k},${by - 12 * k}`, ...ic }, S);
    } else if (o.app === "video") {
      // H2-E026 fixes: a video player (a posted clip playing). { app: "video", clip: "<insert id>", channel ("Kingsford Live"),
      // title (caption), len (s, 42), start? (s into the clip at `at`, 0), playing?: true | false | [[t, bool]], views?: "…" |
      // [[t, n]] (counts up), likes?, comments?, kb?: [k0, k1] (slow Ken-Burns zoom over kbDur s, [1, 1.08]) | false, pan?: [dx,
      // dy] (px drift), jitter? (px of hand-held shake, 1.2), kbDur? (6), align? ("xMidYMid": which part of the picture the slice
      // keeps; "xMinYMid" = its left side), bigPlay?: false (no big ▶ over the paused picture) }
      A.vid = {};
      const PG = el("g", {}, S), cx0 = sx + sw / 2, cy0 = sy + sh / 2;
      S.insertBefore(PG, S.firstChild.nextSibling); // under the status bar
      A.vid.pic = el("g", {}, PG);
      const url = o.clip ? (data().insertUrl || "assets/img/h2/inserts/{id}.jpg").replace("{id}", o.clip) : null;
      if (url) el("image", { href: url, x: sx, y: sy, width: sw, height: sh, preserveAspectRatio: (o.align || "xMidYMid") + " slice" }, A.vid.pic); // align: "xMinYMid" keeps the picture's left side
      else el("rect", { x: sx, y: sy, width: sw, height: sh, fill: "#2a2f33" }, A.vid.pic);
      A.vid.c = [cx0, cy0];
      // legibility: dark gradients top and bottom
      const gid = cpid + "vg", defs = el("defs", {}, S);
      const lg = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      [[0, 0.75], [0.16, 0], [0.62, 0], [1, 0.85]].forEach(([of, a]) => el("stop", { offset: of, "stop-color": "#000", "stop-opacity": a }, lg));
      el("rect", { x: sx, y: sy, width: sw, height: sh, fill: `url(#${gid})` }, PG);
      // top bar: back chevron, channel · length
      const fmt = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
      A.vid.fmt = fmt;
      txt("‹", { x: sx + 20 * k, y: sy + 104 * k, "font-size": 48 * k, fill: "#ffffff", "data-layout-ignore": "" }, S);
      txt(`${o.channel || o.from || "Kingsford Live"} · ${fmt(o.len ?? 42)}`, { x: sx + 54 * k, y: sy + 96 * k, "font-size": 25 * k, "font-weight": 700, fill: "#ffffff", "data-layout-ignore": "" }, S);
      // right rail: like, comment, share
      const rx = sx + sw - 48 * k, ic = { fill: "#ffffff", stroke: "#000", "stroke-width": 1.2 * k, "stroke-opacity": 0.4 };
      const hy = sy + sh * 0.5;
      el("path", { d: `M${rx},${hy + 16 * k} C${rx - 30 * k},${hy - 4 * k} ${rx - 22 * k},${hy - 26 * k} ${rx},${hy - 12 * k} C${rx + 22 * k},${hy - 26 * k} ${rx + 30 * k},${hy - 4 * k} ${rx},${hy + 16 * k} Z`, ...ic, fill: "#ff3b5c" }, S);
      txt(o.likes || "312K", { x: rx, y: hy + 44 * k, "font-size": 17 * k, "font-weight": 700, fill: "#fff", "text-anchor": "middle" }, S);
      const by2 = hy + 100 * k;
      el("path", { d: `M${rx - 22 * k},${by2 - 16 * k} h${44 * k} v${28 * k} h${-26 * k} l${-12 * k},${10 * k} v${-10 * k} h${-6 * k} Z`, ...ic }, S);
      txt(o.comments || "48K", { x: rx, y: by2 + 40 * k, "font-size": 17 * k, "font-weight": 700, fill: "#fff", "text-anchor": "middle" }, S);
      const sy3 = by2 + 96 * k;
      el("path", { d: `M${rx - 20 * k},${sy3 + 12 * k} C${rx - 16 * k},${sy3 - 8 * k} ${rx},${sy3 - 10 * k} ${rx + 6 * k},${sy3 - 10 * k} v${-10 * k} l${18 * k},${16 * k} l${-18 * k},${16 * k} v${-10 * k} C${rx - 4 * k},${sy3 + 2 * k} ${rx - 14 * k},${sy3 + 4 * k} ${rx - 20 * k},${sy3 + 12 * k} Z`, ...ic }, S);
      // caption: channel handle, title (wrapped), views
      const fs = 23 * k, maxW = sw - 120 * k, words = String(o.title || "").split(/\s+/).filter(Boolean), lines = [];
      let ln = ""; for (const w of words) { const c = ln ? ln + " " + w : w; if (textWidth(c, fs) <= maxW || !ln) ln = c; else { lines.push(ln); ln = w; } } if (ln) lines.push(ln);
      const capY = sy + sh - 150 * k - lines.length * 30 * k;
      txt("@" + String(o.channel || o.from || "Kingsford Live").toLowerCase().replace(/\s+/g, ""), { x: sx + 24 * k, y: capY, "font-size": 22 * k, "font-weight": 700, fill: "#ffffff" }, S);
      lines.slice(0, 3).forEach((l, i) => txt(l, { x: sx + 24 * k, y: capY + 32 * k + i * 30 * k, "font-size": fs, fill: "#f2f2f2" }, S));
      A.vid.views = txt(typeof o.views === "string" ? o.views : "", { x: sx + 24 * k, y: sy + sh - 100 * k, "font-size": 20 * k, "font-weight": 700, fill: "#ffd25a" }, S);
      // the progress bar, play / pause glyph, elapsed / total
      const bx0 = sx + 70 * k, bx1 = sx + sw - 24 * k, byy = sy + sh - 48 * k;
      el("rect", { x: bx0, y: byy - 3 * k, width: bx1 - bx0, height: 6 * k, rx: 3 * k, fill: "#ffffff", opacity: 0.35 }, S);
      A.vid.bar = el("rect", { x: bx0, y: byy - 3 * k, width: 0, height: 6 * k, rx: 3 * k, fill: "#ff3b3b" }, S);
      A.vid.knob = el("circle", { cx: bx0, cy: byy, r: 9 * k, fill: "#ffffff" }, S);
      A.vid.b = [bx0, bx1];
      A.vid.time = txt("0:00 / " + fmt(o.len ?? 42), { x: bx0, y: byy - 16 * k, "font-size": 18 * k, "font-weight": 700, fill: "#ffffff" }, S);
      const gx = sx + 36 * k;
      A.vid.pause = el("path", { d: `M${gx - 9 * k},${byy - 11 * k} v${22 * k} M${gx + 7 * k},${byy - 11 * k} v${22 * k}`, stroke: "#fff", "stroke-width": 6 * k, "stroke-linecap": "round" }, S);
      A.vid.play = el("path", { d: `M${gx - 9 * k},${byy - 12 * k} L${gx + 12 * k},${byy} L${gx - 9 * k},${byy + 12 * k} Z`, fill: "#fff" }, S);
      A.vid.big = el("g", { opacity: 0 }, S);
      el("circle", { cx: cx0, cy: cy0, r: 62 * k, fill: "#000", opacity: 0.45 }, A.vid.big);
      el("path", { d: `M${cx0 - 20 * k},${cy0 - 32 * k} L${cx0 + 34 * k},${cy0} L${cx0 - 20 * k},${cy0 + 32 * k} Z`, fill: "#fff" }, A.vid.big);
    } else {
      txt("Alarm", { x: sx + 26 * k, y: sy + 96 * k, "font-size": 36 * k, "font-weight": 700, fill: "#ffffff" }, S);
      txt("+", { x: sx + sw - 44 * k, y: sy + 98 * k, "font-size": 44 * k, fill: "#ff9f0a", "text-anchor": "middle" }, S);
      const cy = sy + 130 * k;
      el("rect", { x: sx + 16 * k, y: cy, width: sw - 32 * k, height: 250 * k, rx: 24 * k, fill: "#1c1f24" }, S);
      A.big = txt(o.alarm || "04:00", { x: sx + 34 * k, y: cy + 128 * k, "font-size": 78 * k, "font-weight": 300, fill: "#ffffff" }, S);
      txt(o.label || "Capsule", { x: sx + 38 * k, y: cy + 172 * k, "font-size": 22 * k, fill: "#c3cad0" }, S);
      const days = ["M", "T", "W", "T", "F", "S", "S"];
      days.forEach((d, i) => { const x = sx + 50 * k + i * 44 * k, on = i === (o.today ?? 3); el("circle", { cx: x, cy: cy + 214 * k, r: 16 * k, fill: on ? "#ff9f0a" : "#2a2e34" }, S); txt(d, { x, y: cy + 220 * k, "font-size": 16 * k, "font-weight": 700, fill: on ? "#1c1f24" : "#8a929a", "text-anchor": "middle" }, S); });
      // the switch: grey off → green on at setAt
      const swx = sx + sw - 96 * k, swy = cy + 80 * k;
      A.track = el("rect", { x: swx, y: swy, width: 72 * k, height: 42 * k, rx: 21 * k, fill: "#3a3f46" }, S);
      A.knob = el("circle", { cx: swx + 21 * k, cy: swy + 21 * k, r: 18 * k, fill: "#ffffff" }, S);
      A.sw = [swx + 21 * k, swx + 51 * k];
      A.rings = txt(o.rings || "Rings in 3 h 58 min", { x: sx + sw / 2, y: cy + 290 * k, "font-size": 20 * k, fill: "#ff9f0a", "text-anchor": "middle", opacity: 0 }, S);
      (o.others || [["06:30", "Ward round"], ["07:15", "Theatre list"]]).forEach(([tm, lb], i) => {
        const yy = cy + 330 * k + i * 112 * k;
        el("rect", { x: sx + 16 * k, y: yy, width: sw - 32 * k, height: 96 * k, rx: 20 * k, fill: "#16181c" }, S);
        txt(tm, { x: sx + 34 * k, y: yy + 58 * k, "font-size": 44 * k, "font-weight": 300, fill: "#5c636b" }, S);
        txt(lb, { x: sx + 34 * k, y: yy + 84 * k, "font-size": 17 * k, fill: "#5c636b" }, S);
        el("rect", { x: sx + sw - 104 * k, y: yy + 28 * k, width: 72 * k, height: 42 * k, rx: 21 * k, fill: "#2a2e34" }, S);
        el("circle", { cx: sx + sw - 83 * k, cy: yy + 49 * k, r: 18 * k, fill: "#8a929a" }, S);
      });
    }
    if (o.notice) { A.notice = el("g", { opacity: 0 }, S); const nw = sw - 60 * k, ny = sy + sh * 0.42; el("rect", { x: sx + 30 * k, y: ny, width: nw, height: 64 * k, rx: 32 * k, fill: "#3a4045", opacity: 0.94 }, A.notice); txt(o.notice.text || "No service", { x: sx + sw / 2, y: ny + 41 * k, "font-size": 24 * k, "font-weight": 700, fill: "#fff", "text-anchor": "middle" }, A.notice); }
    return { G, app: A, k };
  }
  function phoneAppDraw(E, o, t) {
    const A = E.app, a = o.at || 0;
    const sig = Math.round(Array.isArray(o.signal) ? o.signal.reduce((v, [tt, n]) => (t >= tt ? n : v), o.signal[0]?.[1] ?? 3) : o.signal ?? 3);
    A.bars.forEach((b, i) => b.setAttribute("fill", i < sig ? "#f2f5f7" : "#4a525a"));
    A.noSvc.setAttribute("opacity", sig <= 0 ? 1 : 0);
    if (A.notice) { const na = o.notice.at ?? 0; A.notice.setAttribute("opacity", t >= na && (o.notice.until == null || t < o.notice.until) ? smooth(seg(t, na, na + 0.2)).toFixed(3) : 0); }
    if (A.kind === "photos") {
      let zk = 1; const Zk = o.zoom || []; for (let i = 0; i < Zk.length; i++) { const [tt, v] = Zk[i], nx = Zk[i + 1]; if (t >= tt) zk = nx && t < nx[0] ? lerp(v, nx[1], smooth(seg(t, tt, nx[0]))) : v; }
      const cx = A.zc[0], cy = A.selY ?? A.zc[1];
      A.zoomG.setAttribute("transform", zk === 1 ? "" : `translate(${cx.toFixed(1)},${cy.toFixed(1)}) scale(${zk.toFixed(3)}) translate(${(-cx).toFixed(1)},${(-cy).toFixed(1)})`);
      return;
    }
    if (A.kind === "video") {
      const V = A.vid, P = o.playing === undefined ? true : o.playing, keys = Array.isArray(P) ? P : [[a, !!P]];
      // elapsed = clip time played since `at` (paused stretches stop it); playing now?
      let el2 = 0, on = false;
      for (let i = 0; i < keys.length; i++) { const t0 = Math.max(a, keys[i][0]), t1 = i + 1 < keys.length ? keys[i + 1][0] : Infinity; if (t >= t0) { on = !!keys[i][1]; if (on) el2 += Math.max(0, Math.min(t, t1) - t0); } }
      const len = o.len ?? 42, cur = Math.min(len, (o.start || 0) + el2);
      V.time.textContent = `${V.fmt(cur)} / ${V.fmt(len)}`;
      const u = cur / len, bx = lerp(V.b[0], V.b[1], u);
      V.bar.setAttribute("width", Math.max(0, bx - V.b[0]).toFixed(1)); V.knob.setAttribute("cx", bx.toFixed(1));
      V.pause.setAttribute("opacity", on ? 1 : 0); V.play.setAttribute("opacity", on ? 0 : 1); V.big.setAttribute("opacity", on || o.bigPlay === false ? 0 : 1);
      const kb = o.kb === false ? [1, 1] : o.kb || [1, 1.08], ku = smooth(clamp((t - a) / (o.kbDur ?? 6), 0, 1)), sc = lerp(kb[0], kb[1], ku), pn0 = o.pan || [0, 0];
      // pan: [dx, dy] (drift from 0) | [[x0, y0], [x1, y1]] (from → to), px, over kbDur
      const po = Array.isArray(pn0[0]) ? [lerp(pn0[0][0], pn0[1][0], ku), lerp(pn0[0][1], pn0[1][1], ku)] : [pn0[0] * ku, pn0[1] * ku];
      const jit = on ? (o.jitter ?? 1.2) : 0, jx = jit * (Math.sin(t * 7.3) + 0.5 * Math.sin(t * 13.1)), jy = jit * (Math.sin(t * 6.1 + 1) + 0.5 * Math.sin(t * 11.7 + 2));
      const [cx, cy] = V.c;
      V.pic.setAttribute("transform", `translate(${(cx + po[0] + jx).toFixed(1)},${(cy + po[1] + jy).toFixed(1)}) scale(${sc.toFixed(4)}) translate(${(-cx).toFixed(1)},${(-cy).toFixed(1)})`);
      if (Array.isArray(o.views)) { const K = o.views; let n = K[0][1]; for (let i = 0; i < K.length; i++) { const nx = K[i + 1]; if (t >= K[i][0]) n = nx && t < nx[0] ? lerp(K[i][1], nx[1], smooth(seg(t, K[i][0], nx[0]))) : K[i][1]; } V.views.textContent = Math.round(n).toLocaleString("en-US") + " views"; }
      return;
    }
    if (A.kind === "weather") {
      const ld = o.loaded ?? a + 0.9, lv = 1 - smooth(seg(t, ld, ld + 0.35));
      A.load.setAttribute("opacity", lv.toFixed(3)); A.spin.setAttribute("transform", `rotate(${((t * 300) % 360).toFixed(1)} ${A.map.mx + A.map.mw / 2} ${A.map.my + A.map.mh / 2})`);
      A.live.setAttribute("opacity", t >= ld && sig > 0 ? 1 : 0);
      const mv = o.move || [-0.35, 0.55], end = o.moveEnd ?? a + 6, u = smooth(seg(t, ld, end));
      const cx = A.map.mx + A.map.mw * lerp(mv[0], mv[1], u), cyy = A.map.my + A.map.mh * (0.42 + 0.05 * Math.sin(u * 3));
      A.cell.setAttribute("transform", `translate(${cx.toFixed(1)},${cyy.toFixed(1)}) rotate(${(u * 12).toFixed(1)})`);
      A.head.setAttribute("cx", lerp(A.tl[0], A.tl[1], u).toFixed(1));
    } else {
      const on = o.setAt == null ? 1 : smooth(seg(t, o.setAt, o.setAt + 0.25));
      A.knob.setAttribute("cx", lerp(A.sw[0], A.sw[1], on).toFixed(1));
      A.track.setAttribute("fill", on > 0.5 ? "#34c759" : "#3a3f46");
      A.rings.setAttribute("opacity", on.toFixed(3));
    }
  }
  const OBJ = {
    // ground-fight kit: a dark hole in the floor (a plate without a hatch / hole for an `emerge`): { x, y, w?, at?, until? } or
    // { actor } (its stage spot, sized to it). Fades in over 0.25 s, out over 0.4 s.
    // wall kit: the hole the dead come out of (injected for every wall_out step; or by hand: { type: "wall_hole", actor })
    wall_hole: {
      make: (g, o) => ({ g, hole: el("path", { fill: "#0b0a0c", stroke: "#000", "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, g), rim: el("path", { fill: "none", stroke: o.rim || "#b9ad9c", "stroke-width": 2.6, "stroke-linecap": "round", opacity: 0 }, g), cracks: el("path", { fill: "none", stroke: "#2a2622", "stroke-width": 1.3, "stroke-linecap": "round", opacity: 0 }, g), rubble: el("path", { fill: o.rubble || "#9d9283", stroke: "#000", "stroke-width": 1.2, opacity: 0 }, g), chunks: Array.from({ length: 9 }, () => el("path", { fill: o.rubble || "#a89c8c", stroke: "#000", "stroke-width": 1, opacity: 0 }, g)), dust: Array.from({ length: 5 }, () => el("circle", { fill: "#c9bfb1", opacity: 0 }, g)) }),
      draw: (E, o, t, on, S) => {
        const A = o.actor && S.actors[o.actor], G = A && A._woG;
        if (!G) return;
        const k = !G.brk || t >= G.t0 ? 1 : 0, pts = wallHolePts(G), R = (P) => P.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`);
        E.hole.setAttribute("d", "M" + R(pts).join(" L") + " Z"); E.hole.setAttribute("opacity", k);
        E.rim.setAttribute("d", "M" + R(pts.slice(8)).join(" L") + " L" + R(pts.slice(0, 3)).join(" L")); E.rim.setAttribute("opacity", 0.85 * k);
        let cr = ""; for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 + 0.4, p0 = pts[Math.floor((i / 5) * pts.length)], r = (0.25 + 0.2 * ((G.seed >> i) & 1)) * G.w; cr += `M${p0[0].toFixed(1)},${p0[1].toFixed(1)} l${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.8).toFixed(1)} l${(Math.cos(a + 0.5) * r * 0.4).toFixed(1)},${(Math.sin(a + 0.5) * r * 0.4).toFixed(1)} `; }
        E.cracks.setAttribute("d", cr); E.cracks.setAttribute("opacity", 0.8 * k);
        if (!G.low) { const y = G.fy, x = G.hx, w = G.w * 0.5; E.rubble.setAttribute("d", `M${(x - w).toFixed(1)},${y.toFixed(1)} l${(w * 0.3).toFixed(1)},${(-w * 0.18).toFixed(1)} l${(w * 0.35).toFixed(1)},${(w * 0.1).toFixed(1)} l${(w * 0.4).toFixed(1)},${(-w * 0.22).toFixed(1)} l${(w * 0.5).toFixed(1)},${(w * 0.16).toFixed(1)} l${(w * 0.45).toFixed(1)},${(w * 0.14).toFixed(1)} Z`); E.rubble.setAttribute("opacity", k * (G.brk ? smooth(clamp((t - G.t0) / 0.5, 0, 1)) : 1)); }
        // break: plaster chunks burst toward the camera and fall, a dust puff
        const u = t - G.t0;
        E.chunks.forEach((c, i) => {
          if (!G.brk || u < 0 || u > 1.6) { c.setAttribute("opacity", 0); return; }
          const a = (i / 9) * 6.2832 + 0.3, v = 0.55 + 0.45 * ((G.seed >> (i % 8)) & 1), x = G.hx + Math.cos(a) * G.w * (0.3 + 1.1 * v * u), y = Math.min(G.fy + (i % 3) * 2 * G.hs, G.hy + Math.sin(a) * G.h * (0.25 + 0.6 * v * u) + 300 * u * u * G.hs), r = (3 + (i % 3) * 2) * G.hs;
          c.setAttribute("d", `M${(x - r).toFixed(1)},${y.toFixed(1)} l${r.toFixed(1)},${(-r).toFixed(1)} l${r.toFixed(1)},${(r * 0.7).toFixed(1)} l${(-r * 0.6).toFixed(1)},${(r * 0.8).toFixed(1)} Z`); c.setAttribute("opacity", (1 - smooth(clamp((u - 1.2) / 0.4, 0, 1))).toFixed(3));
        });
        E.dust.forEach((c, i) => { if (!G.brk || u < 0 || u > 1.4) { c.setAttribute("opacity", 0); return; } const a = (i / 5) * 6.2832; c.setAttribute("cx", (G.hx + Math.cos(a) * G.w * 0.5 * (0.6 + u)).toFixed(1)); c.setAttribute("cy", (G.hy + Math.sin(a) * G.h * 0.4 * (0.6 + u)).toFixed(1)); c.setAttribute("r", ((4 + 9 * u) * G.hs).toFixed(1)); c.setAttribute("opacity", (0.35 * (1 - u / 1.4)).toFixed(3)); });
      },
    },
    floor_hole: {
      make: (g, o) => ({ e: el("ellipse", { fill: o.color || "#14100d", stroke: "#000", "stroke-width": 1.4, opacity: 0 }, g), r: el("path", { fill: "none", stroke: o.rim || "#5d554c", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, g) }),
      draw: (E, o, t, on, S) => {
        const A = o.actor && S.actors[o.actor];
        let x = o.x, y = o.y, w = o.w;
        if (A) { const hs = scaleAt(S.plate, A.y) * (A.spec.height || 1); x = A.x; y = A.y; w = w || 46 * hs; }
        if (x == null || !w) return;
        const k = clamp((t - (o.at ?? -9)) / 0.25, 0, 1) * clamp(((o.until ?? 1e9) - t) / 0.4, 0, 1), rx = w / 2, ry = w * 0.16;
        E.e.setAttribute("cx", x.toFixed(1)); E.e.setAttribute("cy", y.toFixed(1)); E.e.setAttribute("rx", rx.toFixed(1)); E.e.setAttribute("ry", ry.toFixed(1)); E.e.setAttribute("opacity", k.toFixed(3));
        E.r.setAttribute("d", `M${(x - rx).toFixed(1)},${y.toFixed(1)} A${rx.toFixed(1)},${ry.toFixed(1)} 0 0,0 ${(x + rx).toFixed(1)},${y.toFixed(1)}`); E.r.setAttribute("opacity", (k * 0.9).toFixed(3));
      },
    },
    ringwaves: {
      make: (g, o) => ({ arcs: Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: o.color || "#fff3c4", "stroke-linecap": "round", opacity: 0 }, g)) }),
      draw: (E, o0, t, on) => {
        const fp = followPt(o0), o = fp ? { ...o0, x: fp[0], y: fp[1] } : o0;
        if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) { E.arcs.forEach((p) => p.setAttribute("opacity", 0)); return; } // the followed actor has no point yet (before its first frame)
        const n = 3, sc = o.scale || 1, period = o.period || 0.66;
        /* motion 10 (2026-11-09, E032): nested notes [[t0, t1], …] = time windows (t1 > t0) or a [cycle, on] pattern (t1 <= t0) — before, nested notes never rendered */
        const nn = M10() && Array.isArray(o.notes) && Array.isArray(o.notes[0]) ? o.notes : null;
        const notes = nn ? nn.some(([a0, a1]) => (a1 > a0 ? t >= a0 && t <= a1 : ((t - (o.at || 0)) % (a0 || 2.3)) < (a1 || 1.05))) : o.notes ? ((t - (o.at || 0)) % (o.notes[0] || 2.3)) < (o.notes[1] || 1.05) : true;
        for (let k = 0; k < n; k++) {
          const age = ((t + k * (period / n)) % period) / period, r = (14 + 46 * age) * sc, op = on && notes ? (1 - age) * 0.9 : 0;
          [-1, 1].forEach((s, j) => {
            const p = E.arcs[k * 2 + j], a0 = -38 * D2R, a1 = 38 * D2R;
            p.setAttribute("d", `M${(o.x + s * r * Math.cos(a0)).toFixed(1)},${(o.y + r * Math.sin(a0)).toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 ${s > 0 ? 1 : 0} ${(o.x + s * r * Math.cos(a1)).toFixed(1)},${(o.y + r * Math.sin(a1)).toFixed(1)}`);
            p.setAttribute("opacity", op.toFixed(3)); p.setAttribute("stroke-width", (4 * sc).toFixed(2));
          });
        }
      },
    },
    glow: {
      make: (g, o, id) => { const d = el("defs", {}, g), gr = el("radialGradient", { id: id + "g" }, d); el("stop", { offset: 0, "stop-color": o.color || "#fff2b0", "stop-opacity": 0.9 }, gr); el("stop", { offset: 1, "stop-color": o.color || "#fff2b0", "stop-opacity": 0 }, gr); return { e: el("ellipse", { cx: o.x ?? 0, cy: o.y ?? 0, rx: o.r || 120, ry: (o.r || 120) * (o.squash || 0.7), fill: `url(#${id}g)`, opacity: 0 }, g) }; },
      draw: (E, o, t, on) => { const p = o.pulse ? 0.75 + 0.25 * Math.sin(t * (o.pulse * 6.28)) : 1, fl = o.flicker ? (Math.sin(t * 37) > 0.93 ? 0.4 : 1) : 1, cd = o.code ? (codeOn(t, o.at ?? 0, o.code === true ? 1 : o.code) ? 1 : 0) : 1; E.e.setAttribute("opacity", on ? ((o.alpha ?? 0.8) * p * fl * cd).toFixed(3) : 0); const fp = followPt(o); if (fp) { E.e.setAttribute("cx", fp[0].toFixed(1)); E.e.setAttribute("cy", fp[1].toFixed(1)); } },
    },
    label: {
      make: (g, o) => { const t = el("text", { x: o.x, y: o.y, "font-family": o.font === "hand" ? "H2Hand, 'Segoe Print', cursive" : "IBM Plex Mono, monospace", "font-weight": 700, "font-size": o.size || 40, fill: o.color || "#fff6e0", stroke: "#141414", "stroke-width": (o.size || 40) / 6, "paint-order": "stroke", "text-anchor": o.anchor || "middle", "letter-spacing": o.font === "hand" ? 0 : 2, opacity: 0 }, g); t.textContent = o.text; return { t }; },
      draw: (E, o, t, on) => { const a = o.at || 0, u = smooth(seg(t, a, a + 0.25)); E.t.setAttribute("opacity", on ? u.toFixed(3) : 0); E.t.setAttribute("transform", `translate(0,${((1 - u) * 10).toFixed(1)})`); },
    },
    route: {
      make: (g, o) => ({ p: el("path", { fill: "none", stroke: o.color || "#fff6e0", "stroke-width": o.w || 5, "stroke-dasharray": "22 16", "stroke-linecap": "round", opacity: 0 }, g) }),
      draw: (E, o, t, on) => {
        const a = o.at || 0, u = smooth(seg(t, a, a + (o.dur || 1.5))), pts = o.points, L = [0];
        for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const tot = L[L.length - 1] * u; let d = `M${pts[0][0]},${pts[0][1]}`;
        for (let i = 1; i < pts.length; i++) { if (L[i] <= tot) d += ` L${pts[i][0]},${pts[i][1]}`; else { const k = (tot - L[i - 1]) / (L[i] - L[i - 1] || 1); d += ` L${lerp(pts[i - 1][0], pts[i][0], k).toFixed(1)},${lerp(pts[i - 1][1], pts[i][1], k).toFixed(1)}`; break; } }
        E.p.setAttribute("d", d); E.p.setAttribute("opacity", on && t >= a ? 1 : 0);
      },
    },
    measure: {
      make: (g, o) => { const G = el("g", { opacity: 0 }, g); const d = `M${o.x},${o.y1} L${o.x},${o.y2} M${o.x - 14},${o.y1 + 12} L${o.x},${o.y1} L${o.x + 14},${o.y1 + 12} M${o.x - 14},${o.y2 - 12} L${o.x},${o.y2} L${o.x + 14},${o.y2 - 12}`; el("path", { d, fill: "none", stroke: "#141414", "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); el("path", { d, fill: "none", stroke: "#fff6e0", "stroke-width": 4.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); const tx = el("text", { x: o.x + 26, y: (o.y1 + o.y2) / 2 + 14, "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": 40, fill: "#fff6e0", stroke: "#141414", "stroke-width": 7, "paint-order": "stroke" }, G); tx.textContent = o.text || ""; return { G }; },
      draw: (E, o, t, on) => E.G.setAttribute("opacity", on ? smooth(seg(t, o.at || 0, (o.at || 0) + 0.3)).toFixed(3) : 0),
    },
    tally: {
      make: (g, o) => ({ m: Array.from({ length: o.n || 3 }, (_, k) => { const G = el("g", { opacity: 0 }, g), d = `M${o.x + k * 17},${o.y} l-3,36`; el("path", { d, fill: "none", stroke: "#141414", "stroke-width": 9, "stroke-linecap": "round" }, G); el("path", { d, fill: "none", stroke: "#fff6e0", "stroke-width": 4.5, "stroke-linecap": "round" }, G); return G; }) }),
      draw: (E, o, t, on) => E.m.forEach((G, k) => G.setAttribute("opacity", on ? smooth(seg(t, (o.at || 0) + k * (o.step || 1), (o.at || 0) + k * (o.step || 1) + 0.2)).toFixed(3) : 0)),
    },
    prop: {
      make: (g, o) => { const G = el("g", {}, g); H.PROPS[o.prop](G, o); return { G }; },
      draw: (E, o, t, on) => {
        let x = o.x, y = o.y, rot = o.rot || 0;
        if (o.go) { const u = EASE[o.go.ease || "out"](seg(t, o.go.at || 0, (o.go.at || 0) + (o.go.dur || 0.6))); x = lerp(o.x, o.go.to[0], u); y = lerp(o.y, o.go.to[1], u) - Math.sin(u * Math.PI) * (o.go.arc || 0); rot += (o.go.spin || 0) * u; }
        // H2-E013: rattle / shake: [[t0, t1]] or [[t, dur, amp]] — the prop jiggles about its origin (padlocks on a door handle;
        // a drawing that opts in with g.__tickFree jiggles its own parts too)
        let amp = 0;
        for (const r of o.rattle || o.shake || []) if (r.length >= 3 ? t >= r[0] && t < r[0] + r[1] : t >= r[0] && t < r[1]) amp = Math.max(amp, r.length >= 3 ? r[2] ?? 1 : 1);
        if (amp) rot += amp * (4 * Math.sin(t * 23) + 2 * Math.sin(t * 37 + 1));
        if (E.G.__tickFree) E.G.__tick(t, amp);
        // flip: true mirrors the drawing (H2-E006: the grand piano's keyboard on the left)
        E.G.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${o.flip ? `${-(o.scale || 3)},${o.scale || 3}` : o.scale || 3})`); E.G.setAttribute("opacity", on ? 1 : 0);
      },
    },
    // H2-E005 (construction worker): a spray of sparks where the disc cutter screams through steel. { x, y | follow: "<actor>"
    // (from the bottom of the disc_cutter that actor holds, else from its near hand), angle? (deg in the facing frame: 0 =
    // forward, 90 = down; default 135 = back and down), spread? (deg, 55), len? (px, 110), n? (26), rate? (bursts/s), at, until }
    sparks: {
      make: (g, o) => {
        const r = rng(hash("sparks" + (o.seed || 0) + (o.follow || ""))), n = o.n || 26;
        return { glow: el("circle", { r: 9, fill: "#ffe9a0", opacity: 0 }, g), P: Array.from({ length: n }, () => ({ e: el("path", { stroke: r() < 0.5 ? "#ffd25a" : "#fff2b0", "stroke-width": 1.6 + r() * 1.4, "stroke-linecap": "round", opacity: 0 }, g), a: r() - 0.5, ph: r(), v: 0.6 + r() * 0.6, l: 0.7 + r() * 0.6 })) };
      },
      draw: (E, o, t, on, S) => {
        let x = o.x, y = o.y, face = o.face || 1, k = 1;
        const A = o.follow && S.actors[o.follow];
        if (A && A.cur && A.handPx) {
          face = A.cur.face || 1;
          const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), pr = A.F.prop, hand = pr && pr.hand != null && pr.hand !== "mouth" ? pr.hand : 1, h = A.handPx[hand] || A.handPx[1];
          k = hs / 2.4;
          if (pr && pr.type === "disc_cutter") { const sc = (pr.scale || 1) * hs, q = H.add([0, 0], [34.5, 10.2]), rr = ((pr.rot || 0) * Math.PI) / 180, qx = q[0] * Math.cos(rr) - q[1] * Math.sin(rr), qy = q[0] * Math.sin(rr) + q[1] * Math.cos(rr); x = h[0] + face * qx * sc; y = h[1] + qy * sc; }
          else { x = h[0]; y = h[1]; }
        }
        const base = ((o.angle ?? 135) * Math.PI) / 180, spread = ((o.spread ?? 55) * Math.PI) / 180, len = (o.len || 110) * (o.follow ? k : 1), rate = o.rate || 2.4;
        E.glow.setAttribute("cx", x.toFixed(1)); E.glow.setAttribute("cy", y.toFixed(1)); E.glow.setAttribute("r", (9 * (o.follow ? k : 1)).toFixed(1));
        E.glow.setAttribute("opacity", on ? (0.45 + 0.25 * Math.sin(t * 47)).toFixed(3) : 0);
        E.P.forEach((p) => {
          if (!on) { p.e.setAttribute("opacity", 0); return; }
          const u = (t * rate * p.v + p.ph) % 1, a = base + p.a * spread, dx = face * Math.cos(a), dy = Math.sin(a);
          const d0 = u * len, d1 = d0 + 16 * p.l * (o.follow ? k : 1), sag = u * u * len * 0.25;
          p.e.setAttribute("d", `M${(x + dx * d0).toFixed(1)},${(y + dy * d0 + sag).toFixed(1)} L${(x + dx * d1).toFixed(1)},${(y + dy * d1 + sag * 1.1).toFixed(1)}`);
          p.e.setAttribute("opacity", (1 - u).toFixed(3));
        });
      },
    },
    // FIGHTS (2026-10-21): a contact burst where a blow lands. { x, y | actor + pt (bodyPt name: "chest", "knee", "head",
    // "hand1"…), at, dur? (0.28), size? (1), color? } — short white strokes flying out + a ring, gone in a quarter second
    // M13 `glow`: 0..1 — a small soft white flash AT the contact (two discs, ≈ 0.12 s) under the strokes: the blow's flash, local
    // (no full-frame white on routine kills — E036 2026-11-16)
    impact: {
      make: (g, o) => ({ ...(o.glow ? { G0: el("circle", { fill: "#fffbea", opacity: 0 }, g), G1: el("circle", { fill: "#ffffff", opacity: 0 }, g) } : {}), ring: el("circle", { fill: "none", stroke: o.color || "#fff6e0", opacity: 0 }, g), L: Array.from({ length: 9 }, () => el("path", { fill: "none", stroke: o.color || "#fff6e0", "stroke-linecap": "round", opacity: 0 }, g)), I: Array.from({ length: 9 }, () => el("path", { fill: "none", stroke: "#141414", "stroke-linecap": "round", opacity: 0 }, g)) }),
      draw: (E, o, t, on, S) => {
        const a = o.at || 0, d = o.dur ?? 0.28, u = (t - a) / d, vis = on && u >= 0 && u <= 1;
        let x = o.x, y = o.y, k = o.size || 1;
        const A = o.actor && S.actors[o.actor];
        if (A && A.J && A.cur) { const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), q = bodyPt(A.J, o.pt || "chest"); x = A.cur.x + A.cur.face * q[0] * hs + (o.dx || 0); y = A.cur.y + q[1] * hs + (o.dy || 0); k *= hs / 2.6; }
        if (E.G0) { const ug = on && x != null ? (t - a) / 0.12 : -1; if (ug < 0 || ug > 1) { E.G0.setAttribute("opacity", 0); E.G1.setAttribute("opacity", 0); }
          else { const g0 = o.glow * (1 - ug) * (1 - ug), eg = 1 - (1 - ug) * (1 - ug); for (const [c, r, al] of [[E.G0, (16 + 14 * eg) * k, 0.38], [E.G1, (7 + 5 * eg) * k, 0.85]]) { c.setAttribute("cx", x.toFixed(1)); c.setAttribute("cy", y.toFixed(1)); c.setAttribute("r", r.toFixed(1)); c.setAttribute("opacity", (al * g0).toFixed(3)); } } }
        if (!vis || x == null) { E.ring.setAttribute("opacity", 0); E.L.forEach((p) => p.setAttribute("opacity", 0)); E.I.forEach((p) => p.setAttribute("opacity", 0)); return; }
        const e = 1 - (1 - u) * (1 - u);
        E.ring.setAttribute("cx", x.toFixed(1)); E.ring.setAttribute("cy", y.toFixed(1)); E.ring.setAttribute("r", (8 + 34 * e) * k);
        E.ring.setAttribute("stroke-width", (3.2 * (1 - u) * k + 0.5).toFixed(2)); E.ring.setAttribute("opacity", (0.85 * (1 - u)).toFixed(3));
        E.L.forEach((p, i) => {
          const ang = (i / 9) * 6.283 + 0.35 + (i % 2) * 0.2, r0 = (10 + 30 * e) * k, r1 = r0 + (14 + (i % 3) * 6) * (1 - u * 0.6) * k;
          const dd = `M${(x + Math.cos(ang) * r0).toFixed(1)},${(y + Math.sin(ang) * r0).toFixed(1)} L${(x + Math.cos(ang) * r1).toFixed(1)},${(y + Math.sin(ang) * r1).toFixed(1)}`;
          E.I[i].setAttribute("d", dd); E.I[i].setAttribute("stroke-width", (5.4 * k).toFixed(2)); E.I[i].setAttribute("opacity", (0.8 * (1 - u)).toFixed(3));
          p.setAttribute("d", dd); p.setAttribute("stroke-width", (2.8 * k).toFixed(2)); p.setAttribute("opacity", (1 - u).toFixed(3));
        });
      },
    },
    // FIGHTS: the motion arc of a swing — the path of an actor's hand (or of the held tool's tip `tip` units along it) over
    // the last `len` seconds, a tapering pale smear. { actor, hand? (1), tip? (units: pry bar ≈ 34, bat ≈ 44), at, until, len? }
    // foot: 0|1 = the arc of a kicking foot instead of a hand (2026-10-31)
    trail: {
      make: (g, o) => ({ P: Array.from({ length: 7 }, () => el("path", { fill: "none", stroke: o.color || "#f4f1e8", "stroke-linecap": "round", opacity: 0 }, g)) }),
      draw: (E, o, t, on, S) => {
        const A = o.actor && S.actors[o.actor];
        if (!on || !A || !A.cur || A.cur.hidden) { E.P.forEach((p) => p.setAttribute("opacity", 0)); return; }
        const len = o.len ?? 0.16, n = E.P.length + 1, pts = [], ta = aClock(A, t);
        for (let i = 0; i < n; i++) {
          const tt = ta - len * (1 - i / (n - 1)), st = actorState(A, tt, S.plate, 1), J = actorJoints(A, st, tt, 1), hs = st.sNow * (A.spec.height || 1);
          const hi = o.hand ?? 1, h = o.foot != null ? J.foot[o.foot] : J.hand[hi], e = J.elbow[hi];
          let q = h;
          if (o.tip && o.foot == null && (J.sw || J.cqb) && H.toolTip) q = H.toolTip(J, o.tip, J.cqb ? hi : undefined); // H2-E026 sword kit: the arc of the blade point / pommel (H2-E029: a knife / the club of either hand)
          else if (o.tip && o.foot == null) {
            const pr = st.prop && typeof st.prop === "object" ? st.prop : {}, up = pr.upright || (carryRule(st.prop, A) || {}).upright;
            const ang = ((up ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (st.propRotNow || 0)) * D2R;
            q = [h[0] - Math.sin(ang) * o.tip, h[1] + Math.cos(ang) * o.tip];
          }
          // H2-E034 2026-11-13: a rider (`ride`: trolley bed, vehicle seat) has no own path, so its past state is NaN (sh_s9_012: 8 kunai
          // arcs drawn as "MNaN,NaN"); place the arc on the seat where the vehicle carries it this frame (it moves little in `len`)
          if (!(Number.isFinite(st.x) && Number.isFinite(st.y) && Number.isFinite(hs)) && A.cur && Number.isFinite(A.cur.x)) {
            const rs = (A.cur.rideS ?? A.cur.sNow ?? 1) * (A.spec.height || 1), rf = A.cur.face || st.face || 1;
            pts.push([A.cur.x + rf * q[0] * rs, A.cur.y + q[1] * rs]);
          } else pts.push([st.x + st.face * q[0] * hs, st.y + q[1] * hs]);
        }
        if (pts.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) { E.P.forEach((p) => p.setAttribute("opacity", 0)); return; }
        const k = (A.cur.sNow || 1) * (A.spec.height || 1);
        E.P.forEach((p, i) => {
          const a = pts[i], b = pts[i + 1];
          p.setAttribute("d", `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)}`);
          p.setAttribute("stroke-width", (k * (0.6 + 2.2 * (i / E.P.length))).toFixed(2));
          p.setAttribute("opacity", (0.6 * (i + 1) / E.P.length).toFixed(3));
        });
      },
    },
    bike: {
      make: (g, o) => makeBike(g, o),
      draw: (E, o, t, on, S) => {
        let x = o.x, y = o.y, s = o.s;
        if (o.with) { const A = S.actors[o.with]; if (A && A.cur) { s = s || scaleAt(S.plate, A.cur.y) * (A.spec.height || 1); x = A.cur.x + (o.dx ?? -8) * s * (A.cur.face || 1); y = A.cur.y - 8; o._face = A.cur.face; o._z = A.cur.y - 1; } }
        s = s || scaleAt(S.plate, y);
        drawBike(E, x, y, s, o.face || o._face || 1); E.g.setAttribute("opacity", on ? 1 : 0);
        if (E.extra) E.extra(o, t, s); // H2-E020: lying on its side, the bell ringing
      },
    },
    // falling hail / rain / snow over the stage (H2-E005): { kind: "hail"|"rain"|"snow", n?, area?: [x0,y0,x1,y1], speed?
    // (px/s), angle? (deg from vertical), size?, color?, alpha?, grow? (s to full density), front?: true to fall over actors }
    // H2-E014: stop?: t (the fall thins out over `fade` s, default 3, and has stopped by t); rain `sheet: true` = a wind-driven
    // downpour that turns the scene grey: dense long streaks (n default 900, angle 20), gust curtains sweeping across, splashes
    // on the ground band `ground: [y0, y1]` (default the bottom 18 % of the area) and a grey wash (`wash`, default 0.5).
    precip: {
      make: (g, o) => {
        const k = o.kind || "hail", sheet = k === "rain" && o.sheet, n = o.n || (sheet ? 900 : k === "rain" ? 160 : k === "snow" ? 110 : 120), r = rng(hash("precip" + k + (o.seed || 0)));
        const col = o.color || (sheet ? "#d6e0e8" : k === "rain" ? "#cfe3f2" : "#f4f8fb");
        const E = { k, sheet };
        if (sheet) {
          const [x0, y0, x1, y1] = o.area || [0, 0, 1920, 1080];
          E.wash = el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: o.washColor || "#8d9aa4", opacity: 0 }, g);
          E.cur = Array.from({ length: 12 }, () => el("path", { fill: "#e4eaef", opacity: 0 }, g)); // 4 gusts × 3 nested bands (soft edges)
        }
        E.P = Array.from({ length: n }, () => ({ e: k === "rain" ? el("path", { stroke: col, "stroke-width": sheet ? 1.2 + r() * 1.8 : 2, "stroke-linecap": "round", opacity: 0 }, g) : el("circle", { fill: col, stroke: k === "hail" ? "#9fb6c6" : "none", "stroke-width": 0.8, opacity: 0 }, g), u: r(), v: r(), s: 0.6 + r() * 0.8, l: 0.6 + r() * 0.8 }));
        if (sheet) E.spl = Array.from({ length: o.splashes ?? 90 }, () => ({ e: el("path", { fill: "none", stroke: "#eef3f6", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g), u: r(), v: r(), ph: r() }));
        return E;
      },
      draw: (E, o, t, on) => {
        const [x0, y0, x1, y1] = o.area || [0, 0, 1920, 1080], H = y1 - y0, W = x1 - x0;
        const sp = o.speed || (E.k === "snow" ? 90 : E.sheet ? 2100 : E.k === "rain" ? 1500 : 1100), ang = (o.angle ?? (E.k === "snow" ? 8 : E.sheet ? 20 : 12)) * D2R, sz = o.size || (E.k === "hail" ? 4.5 : 3);
        const stopK = o.stop != null ? 1 - smooth(seg(t, o.stop - (o.fade ?? 3), o.stop)) : 1;
        const dens = (o.grow ? smooth(seg(t, o.at || 0, (o.at || 0) + o.grow)) : 1) * stopK, al = o.alpha ?? (E.sheet ? 0.7 : 0.9);
        const len = E.sheet ? 70 : 26;
        E.P.forEach((p, i) => {
          const life = H / (sp * p.s), ph = ((t / life) + p.v) % 1, y = y0 + ph * H, x = x0 + ((p.u * W + Math.tan(ang) * ph * H + (E.k === "snow" ? 14 * Math.sin(t * 1.3 + i) : 0)) % W + W) % W;
          const vis = on && i / E.P.length < dens;
          if (E.k === "rain") { const L = len * (E.sheet ? p.l : 1); p.e.setAttribute("d", `M${x.toFixed(1)},${y.toFixed(1)} l${(Math.tan(ang) * L).toFixed(1)},${L.toFixed(1)}`); }
          else { p.e.setAttribute("cx", x.toFixed(1)); p.e.setAttribute("cy", y.toFixed(1)); p.e.setAttribute("r", (sz * p.s).toFixed(2)); }
          p.e.setAttribute("opacity", vis ? al.toFixed(2) : 0);
        });
        if (!E.sheet) return;
        const k = on ? dens : 0;
        E.wash.setAttribute("opacity", ((o.wash ?? 0.5) * k).toFixed(3));
        // gust curtains: wide pale slanted bands drifting across with the wind
        E.cur.forEach((c, j) => {
          const i = Math.floor(j / 3), q = 1 - (j % 3) * 0.3, u = ((t * 0.11 + i * 0.27) % 1), w = W * (0.12 + 0.05 * i), cx = x0 - W * 0.3 + u * W * 1.6 + w * (1 - q) / 2, ww = w * q, sk = Math.tan(ang) * H;
          c.setAttribute("d", `M${(cx - sk / 2).toFixed(1)},${y0} L${(cx - sk / 2 + ww).toFixed(1)},${y0} L${(cx + sk / 2 + ww * 1.3).toFixed(1)},${y1} L${(cx + sk / 2 - ww * 0.3).toFixed(1)},${y1} Z`);
          c.setAttribute("opacity", (k * 0.08 * Math.sin(u * Math.PI)).toFixed(3));
        });
        const [g0, g1] = o.ground || [y1 - H * 0.18, y1];
        E.spl.forEach((p, i) => {
          const a = ((t * 2.6 + p.ph) % 1), x = x0 + p.u * W, y = g0 + p.v * (g1 - g0), r = (2 + a * 9) * (0.6 + 0.6 * (y - g0) / Math.max(1, g1 - g0));
          p.e.setAttribute("d", `M${(x - r).toFixed(1)},${y.toFixed(1)} Q${x.toFixed(1)},${(y - r * 0.9).toFixed(1)} ${(x + r).toFixed(1)},${y.toFixed(1)}`);
          p.e.setAttribute("opacity", (i / E.spl.length < k ? 0.75 * (1 - a) : 0).toFixed(3));
        });
      },
    },
    vehicle: { make: (g, o, id) => makeVehicle(g, o, id), draw: (E, o, t, on, S) => drawVehicle(E, o, t, on, S) },
    boat: { make: (g, o, id) => makeBoat(g, o, id), draw: (E, o, t, on, S) => drawBoat(E, o, t, on, S) },
    train: { make: (g, o, id) => makeTrain(g, o, id), draw: (E, o, t, on, S) => drawTrain(E, o, t, on, S) },
    flood: { make: (g, o, id) => makeFlood(g, o, id), draw: (E, o, t, on, S) => drawFlood(E, o, t, on, S) },
    hinge: { make: (g, o, id) => (o.door ? makePlateDoor(g, o, id) : makeHinge(g, o)), draw: (E, o, t, on) => (E.plateDoor ? drawPlateDoor(E, o, t, on) : drawHinge(E, o, t, on)) },
    // H2-E013: a round bus mirror on a post (sorted with the actors), a sun glint / flash streak (front), a ladder between two points
    mirror: { make: (g, o, id) => makeMirror(g, o, id), draw: (E, o, t, on, S) => drawMirror(E, o, t, on, S) },
    glint: { make: (g, o) => makeGlint(g, o), draw: (E, o, t, on) => drawGlint(E, o, t, on) },
    ladder: { make: (g, o) => makeLadder(g, o), draw: (E, o, t, on, S) => drawLadder(E, o, t, on, S) },
    // H2-E014: the hand-cranked air-raid siren (`gripPt` = its crank knob, for actor grips) and the endoscopy scope cart
    hand_siren: { make: (g, o, id) => makeSiren(g, o, id), draw: (E, o, t, on, S) => drawSiren(E, o, t, on, S), gripPt: (o, t, S) => sirenGeom(o, t, S).grip },
    scope_cart: { make: (g, o, id) => makeScopeCart(g, o, id), draw: (E, o, t, on, S) => drawScopeCart(E, o, t, on, S) },
    tractor: {
      make: (g, o) => makeTractor(g, o),
      draw: (E, o, t, on, S) => {
        const [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1;
        const run = (o.run || []).some(([a, b]) => t >= a && t < b);
        const vib = run ? Math.sin(t * 90) * 0.6 : 0;
        o._z = o.z ?? y;
        E.g.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
        E.body.setAttribute("transform", `translate(0,${vib.toFixed(2)})`);
        E.wheels.forEach((wh) => { wh.w.setAttribute("transform", `translate(${wh.cx},${wh.cy})`); wh.sp.setAttribute("transform", `rotate(${((x - o.x) / (wh.r * s) / D2R * f).toFixed(1)})`); });
        E.puffs.forEach((p, k) => { const age = ((t * 1.6 + k / 4) % 1); p.setAttribute("cx", (34 - age * 10).toFixed(1)); p.setAttribute("cy", (-92 - age * 26).toFixed(1)); p.setAttribute("r", (3 + age * 7).toFixed(1)); p.setAttribute("opacity", run ? (0.7 * (1 - age)).toFixed(3) : 0); });
        E.g.setAttribute("opacity", on ? 1 : 0);
      },
    },
    phone_ui: {
      // a phone held up to the camera with a real messaging screen.
      // { from, time, status:"online"|"typing", x, y, w, at, front:true,
      //   messages: [ { from:"them"|"me", text?, photo?: "<insert id>", time, at } ]   (legacy: text / photo:true) }
      make: (g, o) => {
        const G = el("g", { opacity: 0 }, g), x = o.x ?? 1380, y = o.y ?? 560, w = o.w || 430, h = w * 2.02;
        const L = x - w / 2, T = y - h / 2, sx = L + 18, sw = w - 36, sy = T + 18, sh = h - 36, k = w / 430;
        const F = "Inter, 'Segoe UI', Arial, sans-serif";
        const txt = (s, a, p) => { const t = el("text", Object.assign({ "font-family": F }, a), p); t.textContent = s; return t; };
        const body = el("g", {}, G);
        el("rect", { x: L - 4, y: T + h * 0.18, width: 8, height: 70 * k, rx: 3, fill: "#0d1012" }, body);
        el("rect", { x: L, y: T, width: w, height: h, rx: 58 * k, fill: "#15191c", stroke: "#141414", "stroke-width": 8 }, body);
        el("rect", { x: sx, y: sy, width: sw, height: sh, rx: 44 * k, fill: "#ece5dd" }, body);
        // chat wallpaper dots
        for (let i = 0; i < 70; i++) { const px = sx + 20 + ((i * 97) % (sw - 40)), py = sy + 150 * k + ((i * 61) % (sh - 260 * k)); el("circle", { cx: px, cy: py, r: 2.2 * k, fill: "#d9cfc4" }, body); }
        // status bar
        txt(o.time || "05:58", { x: sx + 34 * k, y: sy + 38 * k, "font-size": 22 * k, "font-weight": 700, fill: "#1b1f22", ...(o.app ? { "data-layout-ignore": "" } : {}) }, body); // an app draws its own clock over it
        el("rect", { x: sx + sw / 2 - 52 * k, y: sy + 12 * k, width: 104 * k, height: 28 * k, rx: 14 * k, fill: "#0d1012" }, body);
        // signal (engine pass 5): o.signal = 0..4 bars or keys [[t, n], …]; at 0 every bar greys out and the line under the
        // contact name reads "No service";
        // o.notice = { text, at, until? } a grey pill across the chat ("Call failed", "No service", "Message not sent")
        const bars = Array.from({ length: 4 }, (_, i) => el("rect", { x: sx + sw - 128 * k + i * 9 * k, y: sy + (34 - 6 - i * 4) * k, width: 6 * k, height: (6 + i * 4) * k, rx: 1, fill: "#9aa1a6" }, body));
        el("rect", { x: sx + sw - 82 * k, y: sy + 20 * k, width: 40 * k, height: 18 * k, rx: 5 * k, fill: "none", stroke: "#1b1f22", "stroke-width": 2.5 * k }, body);
        el("rect", { x: sx + sw - 78 * k, y: sy + 24 * k, width: 9 * k, height: 10 * k, rx: 2, fill: "#d23b2f" }, body);
        // an app instead of the chat (weather radar, alarm)
        if (o.app) { const RA = phoneApp(o, G, { sx, sy, sw, sh, k, txt }); phoneHand(G, o, { L, T, w, h, k }); return RA; }
        // header
        el("rect", { x: sx, y: sy + 52 * k, width: sw, height: 88 * k, fill: "#1f6b52" }, body);
        txt("‹", { x: sx + 18 * k, y: sy + 110 * k, "font-size": 48 * k, fill: "#fff" }, body);
        const ax = sx + 82 * k, ay = sy + 96 * k, ar = 28 * k;
        el("circle", { cx: ax, cy: ay, r: ar, fill: "#cfe6dc" }, body);
        el("circle", { cx: ax, cy: ay + 4 * k, r: 17 * k, fill: "#fff", stroke: "#141414", "stroke-width": 2.5 * k }, body);
        el("path", { d: `M${ax - 17 * k},${ay + 2 * k} C${ax - 18 * k},${ay - 14 * k} ${ax + 18 * k},${ay - 14 * k} ${ax + 17 * k},${ay + 2 * k} C${ax + 8 * k},${ay - 6 * k} ${ax - 8 * k},${ay - 6 * k} ${ax - 17 * k},${ay + 2 * k} Z`, fill: o.avatarHair || "#a5532f", stroke: "#141414", "stroke-width": 2 * k }, body);
        el("circle", { cx: ax + 2 * k, cy: ay - 16 * k, r: 7 * k, fill: o.avatarHair || "#a5532f", stroke: "#141414", "stroke-width": 2 * k }, body);
        el("circle", { cx: ax - 5 * k, cy: ay + 5 * k, r: 2.2 * k, fill: "#141414" }, body); el("circle", { cx: ax + 6 * k, cy: ay + 5 * k, r: 2.2 * k, fill: "#141414" }, body);
        txt(o.from || "Zoe", { x: sx + 124 * k, y: sy + 92 * k, "font-size": 30 * k, "font-weight": 700, fill: "#fff" }, body);
        const sub = txt(o.status === "typing" ? "typing…" : "online", { x: sx + 124 * k, y: sy + 122 * k, "font-size": 20 * k, fill: "#eef9f4" }, body);
        // input bar
        el("rect", { x: sx + 16 * k, y: sy + sh - 74 * k, width: sw - 96 * k, height: 54 * k, rx: 27 * k, fill: "#fff" }, body);
        txt("Message", { x: sx + 44 * k, y: sy + sh - 38 * k, "font-size": 22 * k, fill: "#5f666b" }, body);
        el("circle", { cx: sx + sw - 46 * k, cy: sy + sh - 47 * k, r: 27 * k, fill: "#2f8f6f" }, body);
        el("rect", { x: sx + sw - 52 * k, y: sy + sh - 62 * k, width: 12 * k, height: 22 * k, rx: 6 * k, fill: "#fff" }, body);
        // messages, laid out from the top of the chat area
        const msgs = o.messages || [o.photo ? { from: "them", photo: o.photo === true ? null : o.photo, time: o.time, at: (o.at || 0) + 0.45 } : { from: "them", text: o.text || "", time: o.time, at: (o.at || 0) + 0.45 }];
        let cy = sy + 172 * k;
        const cTop = sy + 146 * k, cBot = sy + sh - 86 * k;
        const ccp = el("clipPath", { id: "chat" + Math.round(x) + Math.round(y) + msgs.length }, el("defs", {}, G));
        el("rect", { x: sx, y: cTop, width: sw, height: cBot - cTop }, ccp);
        const CH = el("g", { "clip-path": `url(#${ccp.getAttribute("id")})` }, G), SC = el("g", {}, CH);
        const items = msgs.map((m) => {
          const MG = el("g", { opacity: 0 }, SC), me = m.from === "me", bw = sw - 110 * k;
          let bh, content = [];
          if (m.photo !== undefined) {
            const ph = bw * 1.15;
            bh = ph + 46 * k;
            const bx = me ? sx + sw - bw - 22 * k : sx + 22 * k;
            el("rect", { x: bx, y: cy, width: bw, height: bh, rx: 16 * k, fill: me ? "#d9fdd3" : "#fff" }, MG);
            const id = "ph" + Math.round(cy) + Math.round(bx);
            const cp = el("clipPath", { id }, el("defs", {}, MG));
            el("rect", { x: bx + 7 * k, y: cy + 7 * k, width: bw - 14 * k, height: ph, rx: 11 * k }, cp);
            const url = m.photo ? (data().insertUrl || "assets/img/h2/inserts/{id}.jpg").replace("{id}", m.photo) : null;
            if (url) el("image", { href: url, x: bx + 7 * k, y: cy + 7 * k, width: bw - 14 * k, height: ph, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#${id})` }, MG);
            else el("rect", { x: bx + 7 * k, y: cy + 7 * k, width: bw - 14 * k, height: ph, rx: 11 * k, fill: "#2a2f33" }, MG);
            txt(m.time || "", { x: bx + bw - 16 * k, y: cy + bh - 14 * k, "font-size": 18 * k, fill: "#5f666b", "text-anchor": "end" }, MG);
          } else {
            // wrap by the measured width of the words (2026-10-21: the old 24-character rule let lines run out of the bubble
            // and off the screen); a word wider than the bubble is split
            const fs = 26 * k, maxW = bw - 36 * k, fits = (w) => textWidth(w, fs) <= maxW, lines = [];
            let line = "";
            for (let w of String(m.text || "").split(/\s+/).filter(Boolean)) {
              while (!fits(w)) { let i = w.length - 1; while (i > 1 && !fits(w.slice(0, i))) i--; if (line) { lines.push(line); line = ""; } lines.push(w.slice(0, i)); w = w.slice(i); }
              const cand = line ? line + " " + w : w;
              if (fits(cand)) line = cand; else { lines.push(line); line = w; }
            }
            if (line || !lines.length) lines.push(line);
            bh = 34 * k + lines.length * 34 * k + 18 * k;
            const stampW = textWidth((m.time || "") + (me ? " ✓✓" : ""), 17 * k) + 32 * k;
            const tw = Math.min(bw, Math.max(stampW, 36 * k + Math.max(...lines.map((l) => textWidth(l, fs)))));
            const bx = me ? sx + sw - tw - 22 * k : sx + 22 * k;
            el("rect", { x: bx, y: cy, width: tw, height: bh, rx: 16 * k, fill: me ? "#d9fdd3" : "#fff" }, MG);
            el("path", { d: me ? `M${bx + tw - 6 * k},${cy} l${16 * k},0 l${-16 * k},${16 * k} Z` : `M${bx + 6 * k},${cy} l${-16 * k},0 l${16 * k},${16 * k} Z`, fill: me ? "#d9fdd3" : "#fff" }, MG);
            lines.forEach((ln, i) => txt(ln.trim(), { x: bx + 18 * k, y: cy + 38 * k + i * 34 * k, "font-size": 26 * k, fill: "#1b1f22" }, MG));
            txt((m.time || "") + (me ? " ✓✓" : ""), { x: bx + tw - 14 * k, y: cy + bh - 12 * k, "font-size": 17 * k, fill: me ? "#17668f" : "#5f666b", "text-anchor": "end" }, MG);
          }
          const it = { MG, m, top: cy, h: bh };
          cy += bh + 16 * k;
          return it;
        });
        const dots = el("g", { opacity: 0 }, SC);
        el("rect", { x: sx + 22 * k, y: 0, width: 92 * k, height: 50 * k, rx: 25 * k, fill: "#fff", class: "tybg" }, dots);
        const dd = [0, 1, 2].map((i) => el("circle", { cx: sx + 46 * k + i * 22 * k, cy: 0, r: 6 * k, fill: "#8a9298" }, dots));
        // scroll: every arrival pushes the chat up so the newest bubble (plus typing dots) sits above the input bar
        const at0 = o.at || 0;
        let prev = 0;
        const scroll = items.map((it) => { const need = Math.max(0, it.top + it.h + 70 * k - cBot); const r = { at: it.m.at ?? at0 + 0.45, from: prev, to: Math.max(prev, need) }; prev = r.to; return r; });
        let notice = null;
        // motion 37 (2026-11-23, E038 backlog "a notice clears the bubbles"): over a thread the pill sits just above the input bar and
        // the chat scrolls up so the newest bubble ends above it (it covered the middle of the thread)
        const n37 = !!(o.notice && o._stage && o._stage.m37 && o.messages && o.messages.length), ny37 = cBot - 76 * k;
        if (o.notice) { notice = el("g", { opacity: 0 }, G); const nw = sw - 60 * k, ny = n37 ? ny37 : sy + sh * 0.42; el("rect", { x: sx + 30 * k, y: ny, width: nw, height: 64 * k, rx: 32 * k, fill: "#3a4045", opacity: 0.92 }, notice); txt(o.notice.text || "No service", { x: sx + sw / 2, y: ny + 42 * k, "font-size": 26 * k, "font-weight": 700, fill: "#ffffff", "text-anchor": "middle" }, notice); }
        phoneHand(G, o, { L, T, w, h, k });
        return { G, items, dots, dd, sub, k, sy, SC, scroll, bars, notice, n37: n37 ? ny37 - 14 * k : null };
      },
      draw: (E, o, t, on) => {
        const a = o.at || 0, u = EASE.out(seg(t, a, a + 0.35));
        if (E.app) { E.G.setAttribute("opacity", on ? 1 : 0); E.G.setAttribute("transform", `translate(0,${((1 - u) * 760).toFixed(1)})`); phoneAppDraw(E, o, t); return; }
        let shake = 0;
        E.items.forEach((it) => { const ma = it.m.at ?? a + 0.45; if (t >= ma && t < ma + 0.45) shake = Math.sin((t - ma) * 90) * 2.2 * (1 - (t - ma) / 0.45); });
        E.G.setAttribute("opacity", on ? 1 : 0);
        E.G.setAttribute("transform", `translate(${shake.toFixed(2)},${((1 - u) * 760).toFixed(1)}) rotate(${(shake * 0.4).toFixed(2)} ${o.x ?? 1380} ${o.y ?? 560})`);
        let typing = null;
        E.items.forEach((it) => {
          const ma = it.m.at ?? a + 0.45, v = smooth(seg(t, ma, ma + 0.2));
          it.MG.setAttribute("opacity", v.toFixed(3)); it.MG.setAttribute("transform", `translate(0,${((1 - v) * 18).toFixed(1)})`);
          if (it.m.typing !== false && t >= ma - 0.9 && t < ma && !(it.m.from === "me")) typing = it;
        });
        E.dots.setAttribute("opacity", typing ? 1 : 0);
        if (typing) { const yy = typing.top + 25 * E.k; E.dots.children[0].setAttribute("y", (yy - 25 * E.k).toFixed(1)); E.dd.forEach((c, i) => c.setAttribute("cy", (yy - 6 * E.k * Math.max(0, Math.sin(t * 9 - i * 0.9))).toFixed(1))); }
        E.sub.textContent = typing ? "typing…" : "online";
        const sig = Math.round(Array.isArray(o.signal) ? o.signal.reduce((v, [tt, n]) => (t >= tt ? n : v), o.signal[0]?.[1] ?? 2) : o.signal ?? 2);
        E.bars.forEach((b, i) => b.setAttribute("fill", i < sig ? "#1b1f22" : "#c4c9cd"));
        if (sig <= 0 && !typing) E.sub.textContent = "No service";
        if (E.notice) { const na = o.notice.at ?? 0; E.notice.setAttribute("opacity", t >= na && (o.notice.until == null || t < o.notice.until) ? smooth(seg(t, na, na + 0.2)).toFixed(3) : 0); }
        let sc = 0;
        for (const r of E.scroll) { if (t >= r.at - 0.9) sc = lerp(r.from, r.to, smooth(seg(t, r.at - 0.9, r.at - 0.6))); }
        if (E.n37 != null) { const na = o.notice.at ?? 0; if (t >= na && (o.notice.until == null || t < o.notice.until)) { const last = E.items.filter((it) => t >= (it.m.at ?? a + 0.45)).pop(); if (last) sc += Math.max(0, last.top + last.h - sc - E.n37) * smooth(seg(t, na, na + 0.3)); } } // M37: room for the pill
        E.SC.setAttribute("transform", `translate(0,${(-sc).toFixed(1)})`);
      },
    },
    screen: {
      // a monitor / TV / tablet face mapped onto the plate: quad = [top-left, top-right, bottom-left] in stage px.
      // content: insert (picture), lines (text rows), or ui:"vitals"; glow + scanlines; on/off by at/until/flicker.
      make: (g, o, id) => {
        const W = 400, Hh = o.h || 300;
        let G, GO;
        if (o.quad4) { const Q4 = quad4Host(g, o.quad4, W, Hh, id, o.slices); GO = Q4.G; G = Q4.H; } // H2-E035: 4-corner perspective face
        else {
          const [p0, p1, p3] = o.quad, M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]];
          G = GO = el("g", { opacity: 0, transform: `matrix(${M.map((v) => v.toFixed(4)).join(",")})` }, g);
        }
        const cp = el("clipPath", { id: id + "s" }, el("defs", {}, G));
        el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 6 }, cp);
        const C = el("g", { "clip-path": `url(#${id}s)` }, G);
        // quad4: the opaque backing is ONE stage-px polygon under the mesh — inside a mesh piece it would bleed through the picture's
        // edge texels where a piece overlaps its neighbour (dark hairlines)
        if (o.quad4) GO.insertBefore(el("polygon", { points: o.quad4.map(([x, y]) => `${x},${y}`).join(" "), fill: o.bg || "#0b1a22" }), GO.firstChild);
        else el("rect", { x: 0, y: 0, width: W, height: Hh, fill: o.bg || "#0b1a22" }, C);
        if (o.insert) el("image", { href: (data().insertUrl || "assets/img/h2/inserts/{id}.jpg").replace("{id}", o.insert), x: 0, y: 0, width: W, height: Hh, preserveAspectRatio: "xMidYMid slice" }, C);
        const rows = [];
        if (o.ui === "vitals") {
          el("path", { d: "M10,110 L80,110 L95,60 L110,160 L125,110 L200,110 L215,70 L230,150 L245,110 L390,110", fill: "none", stroke: "#53e08a", "stroke-width": 5, class: "ecg" }, C);
          [["HR", "--", "#53e08a"], ["SpO2", "--", "#5ad2f0"]].forEach(([k, v, c], i) => { const t1 = el("text", { x: 20 + i * 200, y: 230, "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": 34, fill: c }, C); t1.textContent = k + " " + v; });
        }
        (o.lines || []).forEach((ln, i) => { const t = el("text", { x: 22, y: 50 + i * 46, "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": o.size || 32, fill: o.color || "#cfeee0", opacity: 0 }, C); t.textContent = ln; rows.push(t); });
        if (o.quad4) { let d = ""; for (let y = 0; y < Hh; y += 6) d += `M0,${y}h${W}v2h${-W}z`; el("path", { d, fill: "#000", opacity: 0.12 }, C); } // one path: the mesh re-draws the host per piece
        else for (let y = 0; y < Hh; y += 6) el("rect", { x: 0, y, width: W, height: 2, fill: "#000", opacity: 0.12 }, C);
        if (o.quad4) quad4Frame(GO, o.quad4, W); else el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "url(#none)", stroke: "#141414", "stroke-width": 6, rx: 6 }, G);
        // the glow lives inside the screen's own (matrix-mapped) group so it sits around the monitor
        const glow = el("rect", { x: -30, y: -30, width: W + 60, height: Hh + 60, rx: 40, fill: o.glowColor || "#bfe9ff", opacity: 0 }, G);
        if (o.quad4) { G.removeChild(glow); return { G: GO, rows, glow: quad4Glow(GO, o.quad4, o.glowColor || "#bfe9ff") }; }
        G.insertBefore(glow, G.firstChild);
        return { G: GO, rows, glow };
      },
      draw: (E, o, t, on) => {
        const fl = o.flicker ? (Math.sin(t * 41) > 0.9 ? 0.55 : 1) : 1;
        E.G.setAttribute("opacity", on ? (fl * (o.alpha ?? 1)).toFixed(3) : 0);
        E.glow.setAttribute("opacity", on && o.glow !== false ? (0.12 * fl).toFixed(3) : 0);
        E.rows.forEach((r, i) => r.setAttribute("opacity", on ? smooth(seg(t, (o.at || 0) + 0.2 + i * (o.step || 0.35), (o.at || 0) + 0.35 + i * (o.step || 0.35))).toFixed(3) : 0));
      },
    },
    paper: {
      // a sheet of paper / note / notebook page; handwritten lines write on one by one. {x, y, w, h, rot, title?, lines:[…], at, step, ink}
      make: (g, o, id) => {
        const w = o.w || 520, h = o.h || 380, G = el("g", { opacity: 0, transform: `translate(${o.x},${o.y}) rotate(${o.rot || 0})` }, g);
        el("rect", { x: -w / 2 + 8, y: -h / 2 + 10, width: w, height: h, fill: "#000", opacity: 0.25, rx: 4 }, G);
        el("rect", { x: -w / 2, y: -h / 2, width: w, height: h, fill: o.paper || "#f6f1e2", stroke: "#141414", "stroke-width": 3, rx: 4 }, G);
        for (let yy = -h / 2 + 70; yy < h / 2 - 20; yy += 46) el("path", { d: `M${-w / 2 + 24},${yy} L${w / 2 - 24},${yy}`, stroke: "#b9c9dc", "stroke-width": 2 }, G);
        if (o.notebook) el("path", { d: `M${-w / 2 + 50},${-h / 2} L${-w / 2 + 50},${h / 2}`, stroke: "#e39a9a", "stroke-width": 2 }, G);
        const rows = [];
        const mk = (s, i, big) => { const cpId = `${id}l${i}`; const cp = el("clipPath", { id: cpId }, el("defs", {}, G)); const r = el("rect", { x: -w / 2, y: -h / 2, width: 0, height: h }, cp); const tt = el("text", { x: -w / 2 + (o.notebook ? 64 : 30), y: -h / 2 + 60 + i * 46, "font-family": "H2Hand, 'Segoe Print', cursive", "font-weight": 700, "font-size": big ? 40 : o.size || 30, fill: o.ink || "#1f3d7a", "clip-path": `url(#${cpId})` }, G); tt.textContent = s; rows.push({ r, w }); };
        let i = 0; if (o.title) mk(o.title, i++, true); (o.lines || []).forEach((s) => mk(s, i++, false));
        return { G, rows };
      },
      draw: (E, o, t, on) => {
        const a = o.at || 0, u = EASE.out(seg(t, a, a + 0.3));
        E.G.setAttribute("opacity", on ? u.toFixed(3) : 0);
        E.rows.forEach((row, i) => { const t0 = a + 0.3 + i * (o.step || 0.6); row.r.setAttribute("width", (row.w * smooth(seg(t, t0, t0 + (o.step || 0.6) * 0.9))).toFixed(1)); });
      },
    },
    doors: {
      // two sliding glass panels inside an opening (x, y top-left, w, h); open: [[t, amount 0..1], …]
      // H2-E022: `opaque: true` = two steel leaves (no see-through; `fill` default #7b8288) sliding apart the same way
      // 2026-11-23 (E018 backlog "glass doors draw semi-transparent leaves while opening": the plate's painted closed panels showed
      // through the moving glass): `behind: "#hex"` fills the gap the leaves open (the room / dark beyond) and the plate under each
      // leaf's travel; `glass: 0..1` = the panels' opacity (0.45)
      make: (g, o) => { const G = el("g", {}, g); const gap = o.behind ? el("rect", { y: o.y, width: 0, height: o.h, fill: o.behind }, G) : null; const mk = () => el("rect", { y: o.y, width: o.w / 2, height: o.h, fill: o.fill || (o.opaque ? "#7b8288" : "#bfe3ea"), "fill-opacity": o.opaque ? 1 : o.glass ?? 0.45, stroke: o.opaque ? "#3f454a" : "#3c5a62", "stroke-width": 3 }, G); return { G, gap, a: mk(), b: mk() }; },
      draw: (E, o, t, on) => {
        const k = (o.open || [[0, 0]]); let v = k[0][1];
        for (let i = 0; i < k.length; i++) { if (t >= k[i][0]) { const nx = k[i + 1]; v = nx && t < nx[0] ? lerp(k[i][1], nx[1], smooth(seg(t, k[i][0], nx[0]))) : k[i][1]; } }
        const off = (o.w / 2) * v * 0.92;
        E.a.setAttribute("x", (o.x - off).toFixed(1)); E.b.setAttribute("x", (o.x + o.w / 2 + off).toFixed(1)); E.G.setAttribute("opacity", on ? 1 : 0);
        if (E.gap) { E.gap.setAttribute("x", (o.x + o.w / 2 - off).toFixed(1)); E.gap.setAttribute("width", Math.max(0, 2 * off).toFixed(1)); }
      },
    },
    crack: {
      make: (g, o) => { const r = rng(hash("crack" + o.x + o.y)), P = []; const c = [o.x + o.w * 0.5, o.y + o.h * 0.3]; for (let k = 0; k < 9; k++) { let p = c.slice(), d = `M${p[0].toFixed(0)},${p[1].toFixed(0)}`; const ang = (k / 9) * 6.28 + r(); for (let j = 0; j < 5; j++) { p = [p[0] + Math.cos(ang + (r() - 0.5)) * o.w * 0.14, p[1] + Math.sin(ang + (r() - 0.5)) * o.h * 0.14]; d += ` L${p[0].toFixed(0)},${p[1].toFixed(0)}`; } P.push(el("path", { d, fill: "none", stroke: "#f4fbff", "stroke-width": 3, "stroke-linecap": "round", "stroke-dasharray": 2000, "stroke-dashoffset": 2000 }, g)); } return { P }; },
      draw: (E, o, t, on) => E.P.forEach((p, k) => { const u = seg(t, (o.at || 0) + k * 0.02, (o.at || 0) + (o.dur || 0.5)); p.setAttribute("stroke-dashoffset", (2000 - 900 * u).toFixed(0)); p.setAttribute("opacity", on ? 1 : 0); }),
    },
    word: {
      // painted / written word revealed left to right (roof paint, whiteboard)
      make: (g, o, id) => { const d = el("defs", {}, g), cp = el("clipPath", { id: id + "c" }, d); const r = el("rect", { x: o.x - 2000, y: o.y - 400, width: 0, height: 800 }, cp); const t = el("text", { x: o.x, y: o.y, "font-family": o.font === "hand" ? "H2Hand, 'Segoe Print', cursive" : "League Gothic, Impact, sans-serif", "font-size": o.size || 120, fill: o.color || "#c8322b", "text-anchor": o.anchor || "middle", transform: o.skew ? `skewX(${o.skew})` : "", "clip-path": `url(#${id}c)`, "letter-spacing": o.spacing || 4 }, g); t.textContent = o.text; return { t, r }; },
      draw: (E, o, t, on) => { const u = seg(t, o.at || 0, (o.at || 0) + (o.dur || 1.5)); E.r.setAttribute("x", (o.x - (o.reach || 1200)).toFixed(0)); E.r.setAttribute("width", ((o.reach || 1200) * 2 * u).toFixed(0)); E.t.setAttribute("opacity", on ? (o.alpha ?? 0.92) : 0); },
    },
    splash: {
      make: (g, o) => ({ r: [0, 1, 2].map(() => el("ellipse", { cx: o.x, cy: o.y, fill: "none", stroke: "#e8fbff", "stroke-width": 4, opacity: 0 }, g)) }),
      draw: (E, o, t, on) => E.r.forEach((e, k) => { const u = seg(t, (o.at || 0) + k * 0.12, (o.at || 0) + 0.9 + k * 0.12); e.setAttribute("rx", (10 + 90 * u).toFixed(1)); e.setAttribute("ry", (4 + 22 * u).toFixed(1)); e.setAttribute("opacity", on && u > 0 && u < 1 ? (1 - u).toFixed(3) : 0); }),
    },
    footprints: {
      make: (g, o) => ({ p: (o.points || []).map(([x, y], i) => el("ellipse", { cx: x, cy: y, rx: o.size || 9, ry: (o.size || 9) * 0.45, fill: "#2c4a5c", opacity: 0, transform: `rotate(${i % 2 ? 8 : -8} ${x} ${y})` }, g)) }),
      draw: (E, o, t, on) => E.p.forEach((e) => e.setAttribute("opacity", on ? o.alpha ?? 0.45 : 0)),
    },
    beam: {
      // a torch beam: { follow, from?: "hand"|"head" (default: the hand when the actor holds a `torch`, else the head — a
      //   head torch), hand?: 0|1, aim?: [x, y] (stage point) | angle? (deg below level, default 18), len?, spread? }
      make: (g, o, id) => { const d = el("defs", {}, g), gr = el("linearGradient", { id: id + "b", gradientUnits: "userSpaceOnUse" }, d); el("stop", { offset: 0, "stop-color": "#fff6d0", "stop-opacity": 0.6 }, gr); el("stop", { offset: 1, "stop-color": "#fff6d0", "stop-opacity": 0 }, gr); return { p: el("path", { fill: `url(#${id}b)`, opacity: 0 }, g), gr }; },
      draw: (E, o, t, on, S) => {
        const A = S.actors[o.follow]; if (!A || !A.headPx) return;
        const pr = A.cur && A.cur.prop, held = pr && (typeof pr === "string" ? pr : pr.type) === "torch";
        const hand = o.hand ?? (pr && typeof pr === "object" && pr.hand != null ? pr.hand : 1), useHand = (o.from || (held ? "hand" : "head")) === "hand" && A.handPx;
        const f = A.cur.face, sc = (A.s || scaleAt(S.plate, A.cur.y)) * (A.spec.height || 1);
        const mouth = hand === "mouth";
        const ox = mouth ? A.headPx[0] + f * 16 * sc : useHand ? A.handPx[hand][0] + f * 6 * sc : A.headPx[0] + f * 14, oy = mouth ? A.headPx[1] + 5 * sc : useHand ? A.handPx[hand][1] : A.headPx[1] - 10;
        let dx = f, dy = Math.tan((o.angle ?? 18) * D2R);
        if (o.aim) { dx = o.aim[0] - ox; dy = o.aim[1] - oy; }
        const L0 = Math.hypot(dx, dy) || 1, ux = dx / L0, uy = dy / L0, len = o.len || 520, sp = o.spread || 120;
        const ex = ox + ux * len, ey = oy + uy * len, px = -uy * sp, py = ux * sp;
        E.p.setAttribute("d", `M${ox.toFixed(1)},${oy.toFixed(1)} L${(ex + px).toFixed(1)},${(ey + py).toFixed(1)} L${(ex - px).toFixed(1)},${(ey - py).toFixed(1)} Z`);
        E.gr.setAttribute("x1", ox.toFixed(1)); E.gr.setAttribute("y1", oy.toFixed(1)); E.gr.setAttribute("x2", ex.toFixed(1)); E.gr.setAttribute("y2", ey.toFixed(1));
        E.p.setAttribute("opacity", on ? 1 : 0);
      },
    },
    bubble: {
      // thought bubble with props inside (reference style): items: [{prop, dx, dy, at}]
      make: (g, o) => { const G = el("g", { opacity: 0 }, g), w = o.w || 520, h = o.h || 300, x = o.x, y = o.y; let d = ""; const n = 12; for (let k = 0; k < n; k++) { const a = (k / n) * 6.28, px = x + Math.cos(a) * w / 2, py = y + Math.sin(a) * h / 2; d += `${k ? "" : "M" + (px).toFixed(0) + "," + py.toFixed(0)} A${(w * 0.16).toFixed(0)},${(h * 0.2).toFixed(0)} 0 0 1 ${(x + Math.cos(a + 6.28 / n) * w / 2).toFixed(0)},${(y + Math.sin(a + 6.28 / n) * h / 2).toFixed(0)} `; } el("path", { d: d + "Z", fill: "#ffffff", stroke: "#141414", "stroke-width": 6 }, G); [[0.36, 0.62, 30], [0.42, 0.74, 18]].forEach(([u, v, r]) => el("circle", { cx: x - w * u, cy: y + h * v, r, fill: "#fff", stroke: "#141414", "stroke-width": 5 }, G)); const items = (o.items || []).map((it) => { const ig = el("g", { opacity: 0 }, G); H.PROPS[it.prop](ig); ig.setAttribute("transform", `translate(${x + (it.dx || 0)},${y + (it.dy || 0)}) scale(${it.scale || 6})`); return { ig, it }; }); return { G, items }; },
      draw: (E, o, t, on) => { const a = o.at || 0, u = EASE.out(seg(t, a, a + 0.3)); E.G.setAttribute("opacity", on ? u.toFixed(3) : 0); E.items.forEach(({ ig, it }) => ig.setAttribute("opacity", smooth(seg(t, a + (it.at ?? 0.4), a + (it.at ?? 0.4) + 0.25)).toFixed(3))); },
    },
    // ---- H2-E001 effects (2026-10-17). Background-style drawing: soft fills + thin coloured outlines, never bold black. ----
    fire: {
      // licking flames on a base line: { x, y (base centre), w, h, n?, at, until, grow? (s to full), die? [t, dur], glow? }
      // two layers (dark red back, orange front + yellow cores) of uneven tongues on a rounded ember bed
      make: (g, o, id) => {
        if (!o.gas && (o._m17 || (o._stage && o._stage.m17))) { // M17: units sized from the height (≈ 0.5 h apart), slender licking tongues + flicks
          const w = o.w || 160, h = o.h || 140, n = clamp(Math.max(o.n || 0, Math.round(w / (0.5 * h))), 2, 48), G = el("g", {}, g), d = el("defs", {}, G), gr = el("radialGradient", { id: id + "fg" }, d);
          el("stop", { offset: 0, "stop-color": "#ffcf5a", "stop-opacity": 0.7 }, gr); el("stop", { offset: 1, "stop-color": "#ff7a1a", "stop-opacity": 0 }, gr);
          const glow = el("ellipse", { fill: `url(#${id}fg)`, opacity: 0 }, G), K = F13.kit(d, id), L = F17.layers(G, K), r = rng(hash(id + "fire"));
          const U = Array.from({ length: n }, () => ({ U: F17.unit(L, K), s: r(), hv: 0.6 + 0.4 * r(), dx: (r() - 0.5) * 0.5 }));
          return { m13: true, m17: true, G, glow, U, L, emb: F13.embers(G, Math.max(4, Math.min(40, n * 2)), id) };
        }
        if (M13() && !o.gas) { // M13 painted fire (F13): overlapping multi-tongue flames on a glowing bed, soft cores, embers
          const n = o.n || Math.max(3, Math.round((o.w || 160) / 45)), G = el("g", {}, g), d = el("defs", {}, G), gr = el("radialGradient", { id: id + "fg" }, d);
          el("stop", { offset: 0, "stop-color": "#ffcf5a", "stop-opacity": 0.7 }, gr); el("stop", { offset: 1, "stop-color": "#ff7a1a", "stop-opacity": 0 }, gr);
          const glow = el("ellipse", { fill: `url(#${id}fg)`, opacity: 0 }, G), K = F13.kit(d, id), L = F13.layers(G, K), r = rng(hash(id + "fire"));
          const U = Array.from({ length: n }, (_, i) => ({ U: F13.unit(L, K), s: r(), hv: 0.55 + 0.45 * r(), dx: (r() - 0.5) * 0.5 }));
          return { m13: true, G, glow, U, emb: F13.embers(G, Math.max(4, n * 2), id) };
        }
        const n = o.n || Math.max(3, Math.round((o.w || 160) / 45)), G = el("g", {}, g), d = el("defs", {}, G), gr = el("radialGradient", { id: id + "fg" }, d);
        // `gas: true` (H2-E010): a blue gas-hob / camping-stove flame instead of a wood fire
        const C = o.gas ? { g0: "#bfe4ff", g1: "#3a7bff", back: ["#2a5bd8", "#1a3c8f"], front: ["#5aa8ff", "#2a5bd8"], core: "#e4f4ff", bed: ["#3a6fe0", "#1a3c8f"] }
          : { g0: "#ffcf5a", g1: "#ff7a1a", back: ["#c8361a", "#8f2410"], front: ["#f2762a", "#a8380f"], core: "#ffd25a", bed: ["#e9501c", "#8f2410"] };
        el("stop", { offset: 0, "stop-color": C.g0, "stop-opacity": 0.7 }, gr); el("stop", { offset: 1, "stop-color": C.g1, "stop-opacity": 0 }, gr);
        const glow = el("ellipse", { fill: `url(#${id}fg)`, opacity: 0 }, G);
        const r = rng(hash(id + "fire"));
        const mk = (fill, stroke) => el("path", { fill, stroke: stroke || "none", "stroke-width": 1.2, "stroke-linejoin": "round" }, G);
        const back = Array.from({ length: n + 1 }, () => ({ p: mk(...C.back), s: r(), hv: 0.55 + 0.45 * r() }));
        const front = Array.from({ length: n }, () => ({ p: mk(...C.front), core: null, s: r(), hv: 0.35 + 0.55 * r() }));
        front.forEach((T) => { T.core = mk(C.core); });
        const bed = mk(...C.bed);
        return { G, glow, back, front, bed };
      },
      draw: (E, o, t, on) => {
        const a = o.at || 0, w = o.w || 160, h = o.h || 140;
        let k = o.grow ? smooth(seg(t, a, a + o.grow)) : 1;
        if (o.die) k *= 1 - smooth(seg(t, o.die[0], o.die[0] + (o.die[1] || 1)));
        E.G.setAttribute("opacity", on && k > 0.01 ? 1 : 0);
        E.glow.setAttribute("cx", o.x); E.glow.setAttribute("cy", (o.y - h * 0.35).toFixed(1)); E.glow.setAttribute("rx", (w * 0.9).toFixed(1)); E.glow.setAttribute("ry", (h * 0.85).toFixed(1));
        E.glow.setAttribute("opacity", o.glow === false ? 0 : ((0.5 + 0.15 * Math.sin(t * 9)) * k).toFixed(3));
        if (E.m17) { // M17: slender units, half width 0.16–0.34 of the full height, kept inside the fire's width
          const n = E.U.length, src = [], bw0 = clamp((w / n) * 0.64, h * 0.2, h * 0.34), span = Math.max(0, w - bw0);
          if (E.nb17 === undefined) { // M17 fire ROW (owner 2026-11-20, E038 15:21 "far fire line jagged"): fires side by side on one line = one front —
            // no edge dip and units reaching the edge on a side that touches a neighbour (no mounds with dark gaps between them)
            E.nb17 = null; const S = o._stage, me = S && S.objs ? S.objs.find((b) => b.o === o) : null;
            if (me) { let L = false, R = false; for (const b of S.objs) { const q = b.o; if (b === me || q.type !== "fire" || q.gas || !b.E || !b.E.m17) continue; const qw = q.w || 160, qh = q.h || 140;
              if (Math.abs(q.y - o.y) > Math.max(h, qh) * 0.2 || Math.abs(qh - h) > Math.max(h, qh) * 0.4) continue; const gap = Math.abs(q.x - o.x) - (qw + w) / 2; if (gap > Math.min(w, qw) * 0.15) continue;
              if (q.x < o.x) L = true; else R = true; } if (L || R) E.nb17 = { L, R }; }
          }
          const nb = E.nb17, xl = nb ? o.x - w / 2 + (nb.L ? 0 : bw0 / 2) : 0, xr = nb ? o.x + w / 2 - (nb.R ? 0 : bw0 / 2) : 0;
          E.U.forEach((T, i) => {
            const u = n === 1 ? 0.5 : clamp((i + 0.5 + T.dx) / n, 0, 1), cx = nb ? xl + u * (xr - xl) : o.x - span / 2 + u * span;
            const ue = nb ? ((u < 0.5 && nb.L) || (u >= 0.5 && nb.R) ? 0.5 : u) : u, edge = 1 - Math.pow(Math.abs(ue - 0.5) * 2, 2) * 0.55;
            const hh = h * k * (nb ? 0.8 + (T.hv - 0.6) * 0.5 : T.hv) * edge, bw = bw0 * (0.85 + 0.3 * T.s) * (0.55 + 0.45 * k);
            F17.drawU(T.U, cx, o.y, bw, hh, t + i * 0.41, T.s, 0.08, k > 0.01 ? 1 : 0);
            src.push({ x: cx, y: o.y, h: hh });
          });
          F13.drawEmbers(E.emb, src, t, a, 25, k, String(o.x) + "," + o.y);
          return;
        }
        if (E.m13) { // M13 painted fire
          const n = E.U.length, src = [];
          E.U.forEach((T, i) => {
            const u = n === 1 ? 0.5 : (i + 0.5 + T.dx) / n, cx = o.x - w / 2 + u * w, edge = 1 - Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.5;
            const hh = h * k * T.hv * edge, bw = (w / n) * 0.78;
            F13.drawU(T.U, cx, o.y, bw, hh, t + i * 0.41, T.s, 0.08, k > 0.01 ? 1 : 0);
            src.push({ x: cx, y: o.y, h: hh });
          });
          F13.drawEmbers(E.emb, src, t, a, 25, k, String(o.x) + "," + o.y);
          return;
        }
        const f = (P) => `${P[0].toFixed(1)},${P[1].toFixed(1)}`;
        const tongue = (cx, base, bw, hh, sway) => { const tip = [cx + sway * 1.6, base - hh]; return `M${f([cx - bw, base])} C${f([cx - bw * 1.25, base - hh * 0.45])} ${f([cx - bw * 0.3 + sway * 0.6, base - hh * 0.62])} ${f([tip[0] - bw * 0.35, base - hh * 0.86])} Q${f([tip[0] - bw * 0.05, base - hh * 1.02])} ${f(tip)} C${f([tip[0] + bw * 0.1, base - hh * 0.8])} ${f([cx + bw * 0.55 + sway * 0.4, base - hh * 0.66])} ${f([cx + bw * 0.7, base - hh * 0.42])} C${f([cx + bw * 1.2, base - hh * 0.25])} ${f([cx + bw * 1.05, base - hh * 0.05])} ${f([cx + bw, base])} Z`; };
        const lay = (L, scaleH, baseY, off) => {
          const n = L.length;
          L.forEach((T, i) => {
            const u = n === 1 ? 0.5 : (i + off) / (n - 1 + off * 2), cx = o.x - w / 2 + u * w;
            const edge = 1 - Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.55;
            const fl = 0.8 + 0.2 * Math.sin(t * (6 + T.s * 6) + T.s * 30) + 0.08 * Math.sin(t * (19 + T.s * 9) + i);
            const hh = h * scaleH * k * T.hv * edge * fl, bw = (w / n) * 0.62, sway = Math.sin(t * (4 + T.s * 3) + i * 1.7) * bw * 0.5;
            T.p.setAttribute("d", tongue(cx, baseY, bw, hh, sway));
            if (T.core) T.core.setAttribute("d", tongue(cx, baseY, bw * 0.45, hh * 0.5, sway * 0.6));
          });
        };
        lay(E.back, 1.0, o.y - 2, 0.5);
        lay(E.front, 0.8, o.y, 0);
        const bh = Math.max(6, h * 0.08) * k;
        E.bed.setAttribute("d", `M${o.x - w / 2 - 6},${o.y} C${o.x - w / 2 - 4},${(o.y - bh).toFixed(1)} ${o.x + w / 2 + 4},${(o.y - bh).toFixed(1)} ${o.x + w / 2 + 6},${o.y} C${o.x + w / 4},${(o.y + bh * 0.5).toFixed(1)} ${o.x - w / 4},${(o.y + bh * 0.5).toFixed(1)} ${o.x - w / 2 - 6},${o.y} Z`);
      },
    },
    smoke: {
      // rising, swelling, fading puffs: { x, y (source), w (source width), h (rise), n?, period?, drift? (px over the rise), color?, alpha?, at, until, thick? }
      make: (g, o, id) => {
        const d = el("defs", {}, g), gr = el("radialGradient", { id: id + "sm" }, d);
        el("stop", { offset: 0, "stop-color": o.color || "#46464b", "stop-opacity": 1 }, gr); el("stop", { offset: 0.65, "stop-color": o.color || "#46464b", "stop-opacity": 0.6 }, gr); el("stop", { offset: 1, "stop-color": o.color || "#46464b", "stop-opacity": 0 }, gr);
        const n = o.n || 9;
        return { P: Array.from({ length: n }, (_, k) => ({ e: el("circle", { fill: `url(#${id}sm)`, opacity: 0 }, g), s: (hash(id + "p" + k) % 1000) / 1000 })) };
      },
      draw: (E, o, t, on) => {
        const a = o.at || 0, per = o.period || 3.2, n = E.P.length, h = o.h || 300, w = o.w || 80, dr = o.drift ?? 60, base = (o.alpha ?? 0.72) * (o.thick ? 1.25 : 1);
        const fin = smooth(seg(t, a, a + 0.6));
        E.P.forEach((P, k) => {
          const age = (((t - a) / per + k / n + P.s * 0.13) % 1 + 1) % 1, r = (w * 0.35 + age * w * 1.1) * (0.8 + P.s * 0.4);
          const x = o.x + (P.s - 0.5) * w * 0.6 + dr * age + Math.sin(t * 0.9 + k) * 6, y = o.y - age * h;
          P.e.setAttribute("cx", x.toFixed(1)); P.e.setAttribute("cy", y.toFixed(1)); P.e.setAttribute("r", r.toFixed(1));
          P.e.setAttribute("opacity", on ? (base * fin * Math.sin(Math.min(1, age * 1.15) * Math.PI) * (t - a < age * per ? 0 : 1)).toFixed(3) : 0);
        });
      },
    },
    water: {
      // a jet / pour: { from:[x,y], to:[x,y], arc? (px bow upward, negative sags), w?, at, until, grow? (s), splash? }
      // color / core (engine pass 3): grain "#d9b75e" / "#f4e2a6", diesel "#c8322a" / "#f08a6a", milk "#f4f2ec" / "#ffffff"
      make: (g, o) => ({ body: el("path", { fill: "none", stroke: o.color || "#8fd0ef", "stroke-linecap": "round", opacity: 0 }, g), core: el("path", { fill: "none", stroke: o.core || "#e9fbff", "stroke-linecap": "round", "stroke-dasharray": "18 26", opacity: 0 }, g), sp: [0, 1, 2].map(() => el("ellipse", { fill: "none", stroke: o.core || "#e8fbff", "stroke-width": 3, opacity: 0 }, g)) }),
      draw: (E, o, t, on) => {
        const a = o.at || 0, k = o.grow ? smooth(seg(t, a, a + o.grow)) : 1, [x0, y0] = o.from, [x1, y1] = o.to;
        const ex = lerp(x0, x1, k), ey = lerp(y0, y1, k), cx = (x0 + ex) / 2, cy = (y0 + ey) / 2 - (o.arc || 0) * k;
        const d = `M${x0},${y0} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`, w = o.w || 10;
        E.body.setAttribute("d", d); E.core.setAttribute("d", d);
        E.body.setAttribute("stroke-width", w); E.core.setAttribute("stroke-width", (w * 0.35).toFixed(1));
        E.core.setAttribute("stroke-dashoffset", (-t * 420).toFixed(0));
        E.body.setAttribute("opacity", on ? 0.85 : 0); E.core.setAttribute("opacity", on ? 0.9 : 0);
        E.sp.forEach((e, i) => { const u = ((t * 1.6 + i / 3) % 1); e.setAttribute("cx", x1); e.setAttribute("cy", y1); e.setAttribute("rx", (w + 30 * u).toFixed(1)); e.setAttribute("ry", (w * 0.4 + 9 * u).toFixed(1)); e.setAttribute("opacity", on && o.splash !== false && k >= 1 ? (0.8 * (1 - u)).toFixed(3) : 0); });
      },
    },
    // POUR (H2-E014 rev 3): liquid from a container to a receiver, never a free line.
    // { actor (holds the container: jug, teapot, bottle_water, mug, steel_bottle), hand?, into?: <index of a `prop` object in this
    //   shot: mug, bottle_water — its mouth> | to: [x, y] (the receiver's mouth), at, until, tilt? (deg, per container), rise?
    //   (s to tip, 0.55), color? / core? (tea "#a8651f" / "#d9a05a"), w? (px, from the figure size) }
    //   — the container tips forward over `rise`; once it is past ~70 % of the tilt the stream leaves the SPOUT, falls on a
    //   gravity curve, thins as it falls and lands in the mouth (small splash + rings); at `until` it tips back, the stream
    //   breaks off at the spout and the tail falls in, a drip follows.
    // { from: [x, y] (a tap / pipe mouth), into | to, at, until } — a fixed source: the stream falls STRAIGHT down from it (the
    //   receiver must be under it; validate warns), no tilt.
    pour: {
      make: (g, o) => ({ body: el("path", { fill: o.color || "#8fd0ef", opacity: 0 }, g), core: el("path", { fill: "none", stroke: o.core || "#e9fbff", "stroke-linecap": "round", "stroke-dasharray": "10 14", opacity: 0 }, g),
        rings: [0, 1].map(() => el("ellipse", { fill: "none", stroke: o.core || "#e9fbff", opacity: 0 }, g)), drops: [0, 1, 2, 3].map(() => el("circle", { fill: o.color || "#8fd0ef", opacity: 0 }, g)) }),
      draw: (E, o, t, on, S) => {
        const hide = () => { E.body.setAttribute("opacity", 0); E.core.setAttribute("opacity", 0); E.rings.forEach((r) => r.setAttribute("opacity", 0)); E.drops.forEach((d) => d.setAttribute("opacity", 0)); };
        const a = o.at || 0, b = o.until ?? (o.from ? 1e9 : a + 2), rise = o.rise ?? 0.55, fixed = !!o.from; // a tap runs to the end of the shot unless until
        let P0, k = 1;
        if (fixed) P0 = o.from;
        else {
          const A = S.actors[o.actor];
          if (!A || !A.cur || A.cur.hidden) return hide();
          const st = actorState(A, t, S.plate, 1), J = actorJoints(A, st, t, 1), pr = st.prop && typeof st.prop === "object" ? st.prop : { type: st.prop };
          const hi = pr.hand != null && pr.hand !== "mouth" ? pr.hand : 1, h = J.hand[hi], e = J.elbow[hi], hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1);
          const up = pr.upright ?? (H.PROP_UPRIGHT.has(pr.type) || !!(carryRule(pr) || {}).upright), sp = (POUR[o.prop || pr.type] || {}).spout || [0, -6], sc = pr.scale || 1;
          const ang = ((up ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (st.propRotNow || 0)) * D2R;
          const q = [h[0] + (sp[0] * Math.cos(ang) - sp[1] * Math.sin(ang)) * sc, h[1] + (sp[0] * Math.sin(ang) + sp[1] * Math.cos(ang)) * sc];
          P0 = [st.x + st.face * q[0] * hs, st.y + q[1] * hs]; k = hs / 2.6;
        }
        let P1 = o.to;
        if (o.into != null) { const R = (S.objs.find((x, i) => i === o.into) || {}).o; if (R) { const m = R.mouth || MOUTH[R.prop] || [0, -6], s3 = R.scale || 3; P1 = [R.x + m[0] * s3, R.y + m[1] * s3]; } }
        if (!P1) return hide();
        if (fixed) P1 = [P0[0], P1[1]];
        // flow window: from ~70 % of the tilt to the start of the tip back (a fixed source: at → until)
        const f0 = fixed ? a : a + rise * 0.72, f1 = fixed ? b : b + rise * 0.18;
        const head = smooth(seg(t, f0, f0 + 0.14)), tail = smooth(seg(t, f1, f1 + 0.16));
        if (!on || t < f0 || tail >= 1) {
          // a last drip from the spout after the pour
          const dd = t - f1 - 0.2;
          E.drops.forEach((d, i) => { const u = dd - i * 0.45; const vis = on && !fixed && u > 0 && u < 0.4 && i < 2; d.setAttribute("cx", P0[0].toFixed(1)); d.setAttribute("cy", (P0[1] + (P1[1] - P0[1]) * Math.min(1, u * u * 6)).toFixed(1)); d.setAttribute("r", (1.6 * k).toFixed(2)); d.setAttribute("opacity", vis ? 0.9 : 0); });
          E.body.setAttribute("opacity", 0); E.core.setAttribute("opacity", 0); E.rings.forEach((r) => r.setAttribute("opacity", 0)); return;
        }
        // gravity curve: leaves the spout moving forward, accelerates down (x linear, y quadratic in u)
        const w0 = o.w ?? Math.max(2.4, 3.2 * k), n = 14, L = [], R2 = [], dx = P1[0] - P0[0], dy = P1[1] - P0[1];
        const at = (u) => [P0[0] + dx * u + Math.sin(t * 19 + u * 7) * 0.35 * w0 * u, P0[1] + (fixed ? dy * u : dy * u * u)];
        for (let i = 0; i <= n; i++) {
          const u = tail + (head - tail) * (i / n), p = at(u), pn = at(Math.min(1, u + 0.02)), ln = Math.hypot(pn[0] - p[0], pn[1] - p[1]) || 1;
          const nx = -(pn[1] - p[1]) / ln, ny = (pn[0] - p[0]) / ln, w = w0 * (1 - 0.4 * u) * 0.5;
          L.push([p[0] + nx * w, p[1] + ny * w]); R2.push([p[0] - nx * w, p[1] - ny * w]);
        }
        const poly = L.concat(R2.reverse()).map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ") + " Z";
        E.body.setAttribute("d", poly); E.body.setAttribute("opacity", 0.9);
        const c0 = at(tail + (head - tail) * 0.05), c1 = at(tail + (head - tail) * 0.5), c2 = at(head);
        E.core.setAttribute("d", `M${c0[0].toFixed(1)},${c0[1].toFixed(1)} Q${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)}`);
        E.core.setAttribute("stroke-width", (w0 * 0.28).toFixed(2)); E.core.setAttribute("stroke-dashoffset", (-t * 260).toFixed(0)); E.core.setAttribute("opacity", 0.85);
        // where it lands: rings in the mouth + a couple of hopping droplets (only while the stream reaches it)
        const land = head >= 1 && tail <= 0, mw = (o.into != null ? (MOUTH[((S.objs.find((x, i) => i === o.into) || {}).o || {}).prop] || [0, 0, 2.4])[2] * (((S.objs.find((x, i) => i === o.into) || {}).o || {}).scale || 3) : 7 * k);
        E.rings.forEach((r, i) => { const u = (t * 2.2 + i * 0.5) % 1; r.setAttribute("cx", P1[0].toFixed(1)); r.setAttribute("cy", P1[1].toFixed(1)); r.setAttribute("rx", (mw * (0.35 + 0.65 * u)).toFixed(1)); r.setAttribute("ry", (mw * 0.28 * (0.35 + 0.65 * u)).toFixed(1)); r.setAttribute("stroke-width", (1.4 * k).toFixed(2)); r.setAttribute("opacity", land ? (0.8 * (1 - u)).toFixed(3) : 0); });
        E.drops.forEach((d, i) => { const u = (t * 2.6 + i * 0.27) % 1, side = i % 2 ? 1 : -1; d.setAttribute("cx", (P1[0] + side * mw * 0.6 * u).toFixed(1)); d.setAttribute("cy", (P1[1] - Math.sin(u * Math.PI) * 6 * k).toFixed(1)); d.setAttribute("r", (1.1 * k).toFixed(2)); d.setAttribute("opacity", land && i < 3 ? (0.85 * (1 - u)).toFixed(3) : 0); });
      },
    },
    // PLATE FADE (H2-E014 rev 3, owner 2026-10-26: "darkening with black blocks is ugly — use the AI twin without lights and
    // fade it in over the lit one in one direction"): { plate: "<twin plate id: same camera, lights off>", at, dur, dir?:
    // "right" (default: the dark sweeps left → right) | "left" | "down" | "up", feather? (0..1 of the frame, 0.22: the soft edge),
    // beats? (n: the sweep moves in n pushes with pauses — district by district), to? (0..1, how far the sweep gets, default 1),
    // region?: [[x, y], …] (only inside this polygon, stage px; e.g. the city behind the helipad, not the pad), out?: t | { at, dur?, beats? }
    // (2026-11-23: the twin pulls back the way it came — power back on; dur defaults to `dur`) }
    // The twin must be a `base` variant of the shot's plate (plate_lock keeps it aligned). The cut-out occluders of the shot get
    // the same fade. dur 0 = already out at `at`.
    plate_fade: {
      make: (g, o, id) => {
        const uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "pf", defs = el("defs", {}, g), dir = o.dir || "right";
        const v = { right: [0, 0, 1920, 0], left: [1920, 0, 0, 0], down: [0, 0, 0, 1080], up: [0, 1080, 0, 0] }[dir] || [0, 0, 1920, 0];
        const lg = el("linearGradient", { id: uid + "g", gradientUnits: "userSpaceOnUse", x1: v[0], y1: v[1], x2: v[2], y2: v[3] }, defs);
        const st = [el("stop", { offset: 0, "stop-color": "#fff" }, lg), el("stop", { offset: 0, "stop-color": "#fff" }, lg), el("stop", { offset: 0, "stop-color": "#000" }, lg), el("stop", { offset: 1, "stop-color": "#000" }, lg)];
        const mask = el("mask", { id: uid + "m", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 1920, height: 1080 }, defs);
        if (o.region) {
          const blur = el("filter", { id: uid + "b", x: "-10%", y: "-10%", width: "120%", height: "120%" }, defs); el("feGaussianBlur", { stdDeviation: o.regionSoft ?? 18 }, blur);
          const rm = el("mask", { id: uid + "r", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 1920, height: 1080 }, defs);
          el("polygon", { points: o.region.map((p) => p.join(",")).join(" "), fill: "#fff", filter: `url(#${uid}b)` }, rm);
          el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: `url(#${uid}g)`, mask: `url(#${uid}r)` }, mask);
        } else el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: `url(#${uid}g)` }, mask);
        const url = (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", o.plate);
        const img = el("image", { href: url, x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none", mask: `url(#${uid}m)` }, g);
        return { st, img, uid, url, fgDone: false };
      },
      draw: (E, o, t, on, S) => {
        // the occluders cut from the plate get the dark twin too (added once, inside each cut-out's clip)
        if (!E.fgDone && S && S.fg) { E.fg = S.fg.map((f) => el("image", { href: E.url, x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none", mask: `url(#${E.uid}m)` }, f.g)); E.fgDone = true; }
        const a = o.at || 0, d = o.dur ?? 3, n = o.beats || 0, fe = o.feather ?? 0.22, end = o.to ?? 1;
        let u = d > 0 ? clamp((t - a) / d, 0, 1) : t >= a ? 1 : 0;
        if (n > 1 && u > 0 && u < 1) { const k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k; u = (k + smooth(clamp(f / 0.45, 0, 1))) / n; } else u = smooth(u);
        // the soft edge travels from before the frame (nothing dark) to past it (all dark), stopping at `to`
        let p = -fe + (1 + 2 * fe) * u * end + (end < 1 ? 0 : 0);
        // 2026-11-23: `out: t | { at, dur?, beats? }` — the twin pulls back the way it came (the lights come back on, last out first on)
        if (o.out != null) { const O = typeof o.out === "number" ? { at: o.out } : o.out, od = O.dur ?? d, ob = O.beats || 0; let v = od > 0 ? clamp((t - (O.at ?? 0)) / od, 0, 1) : t >= (O.at ?? 0) ? 1 : 0; if (ob > 1 && v > 0 && v < 1) { const k = Math.min(ob - 1, Math.floor(v * ob)), f = v * ob - k; v = (k + smooth(clamp(f / 0.45, 0, 1))) / ob; } else v = smooth(v); p -= (p + fe) * v; }
        const o1 = clamp(p - fe / 2, 0, 1), o2 = clamp(p + fe / 2, 0, 1);
        E.st[1].setAttribute("offset", o1.toFixed(4)); E.st[2].setAttribute("offset", Math.max(o1, o2).toFixed(4));
        if (p - fe / 2 <= 0) E.st[0].setAttribute("stop-color", p + fe / 2 <= 0 ? "#000" : "#fff"); else E.st[0].setAttribute("stop-color", "#fff");
        const vis = on && t >= a - 0.01 ? 1 : 0;
        E.img.setAttribute("opacity", vis);
        (E.fg || []).forEach((im) => im.setAttribute("opacity", vis));
      },
    },
    // a wall / tank tap (H2-E014 rev 3): { x, y (the spout mouth), face? (1 = the pipe comes from the left wall), s? (px per
    // unit, 3), color? (brass "#c9a24a"), open?: [[t, 0..1]] (the cross handle turns) } — pair it with a `pour` { from: [x, y] }
    tap: {
      make: (g, o) => {
        const G = el("g", {}, g), c = o.color || "#c9a24a", dk = shadeHex(c, 0.68);
        const pipe = (d, w) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); };
        el("path", { d: "M-15,-15 L-11,-15 L-11,-5 L-15,-5 Z", fill: dk, stroke: INK, "stroke-width": 0.8 }, G);
        pipe("M-11,-10 L-1,-10 Q2,-10 2,-6 L2,-1", 3.2);
        el("path", { d: "M0,-1.4 L4,-1.4 L4,0 L0,0 Z", fill: dk, stroke: INK, "stroke-width": 0.6 }, G);
        el("path", { d: "M-6,-10 L-6,-15", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round" }, G);
        const H2 = el("g", {}, G);
        pipe("M-10,-16 L-2,-16", 1.6);
        el("circle", { cx: -6, cy: -16, r: 1.6, fill: c, stroke: INK, "stroke-width": 0.7 }, H2);
        el("path", { d: "M-9,-10.6 L-1,-10.6", stroke: shadeHex(c, 1.3), "stroke-width": 0.7, "stroke-linecap": "round" }, G);
        return { G, H2 };
      },
      draw: (E, o, t, on) => {
        const s3 = o.s || 3, f = o.face || 1, op = keyAt(o.open, t, 0);
        E.G.setAttribute("transform", `translate(${o.x - 2 * s3 * f},${o.y}) scale(${s3 * f},${s3})`); E.G.setAttribute("opacity", on ? 1 : 0);
        E.H2.setAttribute("transform", `rotate(${(op * 90).toFixed(1)} -6 -16)`);
      },
    },
    rope: {
      // { from:[x,y] | {actor, hand}, to:[x,y] | {actor, hand}, sag?, w?, color?, at, until,
      //   throw?: { at, dur, arc } (the free end flies from `from` to `to`), sway?: { amp, period },
      //   load?: { prop, scale, from: t0, to: t1, swing? } (a bag / can travels along the rope) }
      // style (engine pass 3): "rope" (default) | "chain" (steel links) | "hose" (thick black rubber)
      make: (g, o) => ({ ink: o.style === "hose" || o.style === "chain" ? el("path", { fill: "none", stroke: o.style === "hose" ? "#141414" : "#4f565b", "stroke-width": (o.w || (o.style === "hose" ? 8 : 6)) + (o.style === "hose" ? 3 : 0), "stroke-linecap": "round", "stroke-dasharray": o.style === "chain" ? "7 3" : "none", opacity: 0 }, g) : null,
        p: el("path", { fill: "none", stroke: o.color || (o.style === "hose" ? "#2b2f33" : o.style === "chain" ? "#a9b0b5" : "#c8b07a"), "stroke-width": o.w || (o.style === "hose" ? 8 : o.style === "chain" ? 3 : 4), "stroke-linecap": "round", "stroke-dasharray": o.style === "chain" ? "7 3" : "none", opacity: 0 }, g), L: o.load ? (() => { const G = el("g", {}, g); H.PROPS[o.load.prop](G, o.load); return G; })() : null }),
      draw: (E, o, t, on, S) => {
        const pt = (v, def) => { if (Array.isArray(v)) return v; if (v && v.actor && v.at === "reel" && S.actors[v.actor]) { const A = S.actors[v.actor], q = A.F && A.F.prop && A.F.prop.g && A.F.prop.g.__geo && A.F.prop.g.__geo.reel; if (q && A.cur) { const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1); return [A.cur.x + (A.cur.face || 1) * q[0] * hs, A.cur.y + q[1] * hs]; } } /* H2-E024: the fishing bow's reel */ if (v && v.actor && S.actors[v.actor] && S.actors[v.actor].handPx) return S.actors[v.actor].handPx[v.hand ?? 1]; if (v && v.obj && OBJ.__point) { const q = OBJ.__point(S, v.obj, v.pt ?? v.at, t); if (q) return q; } /* H2-E025: a point on an object */ return def; };
        const A0 = pt(o.from, [0, 0]), B0 = pt(o.to, A0);
        let B = B0, sagK = 1;
        if (o.throw) { const u = EASE.out(seg(t, o.throw.at ?? o.at ?? 0, (o.throw.at ?? o.at ?? 0) + (o.throw.dur || 0.8))); B = [lerp(A0[0], B0[0], u), lerp(A0[1], B0[1], u) - Math.sin(u * Math.PI) * (o.throw.arc ?? 140)]; sagK = u; }
        const len = Math.hypot(B[0] - A0[0], B[1] - A0[1]), sw = o.sway ? Math.sin((t / (o.sway.period || 2.2)) * 6.283) * (o.sway.amp || 14) : 0;
        const sag = (o.sag ?? len * 0.12) * sagK, mid = [(A0[0] + B[0]) / 2 + sw * 0.5, (A0[1] + B[1]) / 2 + sag + sw];
        E.p.setAttribute("d", `M${A0[0].toFixed(1)},${A0[1].toFixed(1)} Q${mid[0].toFixed(1)},${mid[1].toFixed(1)} ${B[0].toFixed(1)},${B[1].toFixed(1)}`);
        E.p.setAttribute("opacity", on ? 1 : 0);
        if (E.ink) { E.ink.setAttribute("d", E.p.getAttribute("d")); E.ink.setAttribute("opacity", on ? 1 : 0); }
        if (E.L) {
          const Ld = o.load, u = Ld.from != null ? smooth(seg(t, Ld.from, Ld.to ?? Ld.from + 2)) : 0, q = (k) => ((1 - u) * (1 - u) * A0[k] + 2 * (1 - u) * u * mid[k] + u * u * B[k]);
          const swing = (Ld.swing ?? 8) * Math.sin(t * 4.2);
          E.L.setAttribute("transform", `translate(${q(0).toFixed(1)},${q(1).toFixed(1)}) rotate(${swing.toFixed(1)}) scale(${Ld.scale || 3})`);
          E.L.setAttribute("opacity", on ? 1 : 0);
        }
      },
    },
    rolldoor: {
      // corrugated steel roll-up door over an opening, in the plate's perspective:
      // { quad: [tl, tr, br, bl] (the closed door's corners) | x, y, w, h, open: [[t, 0..1], …], color?, alpha?,
      //   shake?: [[t, dur, amp]] (booms from outside), bulge?: px (the bottom bows inward) }
      make: (g, o, id) => { if (o.door) return makePlateDoor(g, o, id); const G = el("g", {}, g); const panel = el("path", { fill: o.color || "#737b80", stroke: "#4f565b", "stroke-width": 2, "stroke-linejoin": "round" }, G); const slats = el("path", { fill: "none", stroke: "#5c6368", "stroke-width": 1.6 }, G); const bar = el("path", { fill: "none", stroke: "#3f454a", "stroke-width": 7, "stroke-linecap": "round" }, G); return { G, panel, slats, bar }; },
      draw: (E, o, t, on) => {
        if (E.plateDoor) return drawPlateDoor(E, o, t, on);
        const k = o.open || [[0, 0]]; let v = k[0][1];
        for (let i = 0; i < k.length; i++) if (t >= k[i][0]) { const nx = k[i + 1]; v = nx && t < nx[0] ? lerp(k[i][1], nx[1], smooth(seg(t, k[i][0], nx[0]))) : k[i][1]; }
        let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 60) * (amp ?? 2) * (1 - (t - a) / d);
        const Q = o.quad || [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]];
        const [tl, tr, br, bl] = Q.map((q) => [q[0] + dx, q[1]]), c = 1 - v;
        const L = (u) => [lerp(tl[0], bl[0], u), lerp(tl[1], bl[1], u)], R = (u) => [lerp(tr[0], br[0], u), lerp(tr[1], br[1], u)];
        const lb = L(c), rb = R(c), bg = o.bulge || 0, mid = [(lb[0] + rb[0]) / 2, (lb[1] + rb[1]) / 2 + bg];
        const f = (P) => `${P[0].toFixed(1)},${P[1].toFixed(1)}`;
        E.panel.setAttribute("d", `M${f(tl)} L${f(tr)} L${f(rb)} Q${f(mid)} ${f(lb)} Z`);
        E.panel.setAttribute("fill-opacity", o.alpha ?? 1);
        let sl = ""; const n = Math.max(2, Math.round(Math.hypot(bl[0] - tl[0], bl[1] - tl[1]) / 16));
        for (let i = 1; i < n; i++) { const u = (i / n); if (u >= c - 0.01) break; sl += `M${f(L(u))} L${f(R(u))} `; }
        E.slats.setAttribute("d", sl);
        E.bar.setAttribute("d", c > 0.01 ? `M${f(lb)} Q${f(mid)} ${f(rb)}` : "");
        E.G.setAttribute("opacity", on && c > 0.01 ? 1 : 0);
      },
    },
    shape: {
      // moving shapes (engine pass 5): keys: [[t, { x?, y?, rot?, scale?, scaleX?, scaleY?, alpha? }], …] (offsets from where `d` is drawn,
      // rot/scale about `origin: [x, y]`, default the path's start point), eased between keys; `ease` per shape
      make: (g, o) => ({ p: el("path", { d: o.d, fill: o.fill || "none", stroke: o.stroke || "#141414", "stroke-width": o.w || 4, opacity: 0, "stroke-linejoin": "round", "stroke-linecap": "round" }, g) }),
      draw: (E, o, t, on) => {
        let tr = { x: 0, y: 0, rot: 0, scale: 1, alpha: o.alpha ?? 1 };
        if (o.keys && o.keys.length) {
          const K = o.keys, val = (i) => ({ ...tr, ...K[i][1] });
          if (t <= K[0][0]) tr = val(0);
          else if (t >= K[K.length - 1][0]) tr = val(K.length - 1);
          else for (let i = 0; i < K.length - 1; i++) if (t >= K[i][0] && t < K[i + 1][0]) { const a = val(i), b = val(i + 1), u = EASE[o.ease || "inOut"](seg(t, K[i][0], K[i + 1][0])); tr = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), rot: lerp(a.rot, b.rot, u), scale: lerp(a.scale, b.scale, u), alpha: lerp(a.alpha, b.alpha, u), ...(a.scaleX != null || b.scaleX != null ? { scaleX: lerp(a.scaleX ?? a.scale, b.scaleX ?? b.scale, u) } : {}), ...(a.scaleY != null || b.scaleY != null ? { scaleY: lerp(a.scaleY ?? a.scale, b.scaleY ?? b.scale, u) } : {}) }; break; }
          const m0 = /M\s*(-?[\d.]+)[ ,](-?[\d.]+)/.exec(o.d || ""), org = o.origin || (m0 ? [+m0[1], +m0[2]] : [0, 0]);
          E.p.setAttribute("transform", `translate(${(tr.x + org[0]).toFixed(1)},${(tr.y + org[1]).toFixed(1)}) rotate(${tr.rot.toFixed(1)}) scale(${tr.scaleX != null || tr.scaleY != null ? `${(tr.scaleX ?? tr.scale).toFixed(3)},${(tr.scaleY ?? tr.scale).toFixed(3)}` : tr.scale.toFixed(3)}) translate(${-org[0]},${-org[1]})`); // debt pass 3: keys may scale one axis (scaleX / scaleY: a cloth unfurling)
        }
        E.p.setAttribute("opacity", on ? tr.alpha : 0);
      },
    },
  };
