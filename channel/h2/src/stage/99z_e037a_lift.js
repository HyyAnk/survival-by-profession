  // ================================================================ H2-E037 pass A · 1. THE SCISSOR LIFT (2026-11-29, no motion level) — guide/set-pieces.md "H2-E037 items"
  // OBJ scissor_lift { id, x, y (the floor point under the middle of its base), yaw? (deg, 0: its long side faces the camera, the platform's
  //   +x end to screen right; 90: end-on), len? (m, 2.6: the platform), wide? (m, 1.15), height?: m | [[t, m], …] (the DECK's height above the
  //   floor; folded 1.3; Day 0 = 9 — keys ease: a rise / a sink, the scissor arms fold), stages? (scissor pairs; default from the top height),
  //   color? ("#f2b51c" yellow), deck? ("#5f646a"), rail? (the rail colour; default color), sway?: [[t, amp (m, 0.25), dur? (2.6)], …] (a sway
  //   impulse: the platform rocks along its length and settles; bigger the higher it is), shake?: [[t0, t1, amp? (m, 0.04)]] (a fight on it:
  //   a rattle), jolt?: t | [t, …] (the emergency stop: the platform JOLTS — a hard dip, a bounce, a lurch), estop?: t (the red mushroom on
  //   the control box goes down + the amber beacon stops), beacon?: true (an amber beacon flashing while it moves), ctrl?: 1 | -1 (the end
  //   with the control box: +x end default), z? }
  //   Seats (actor `ride: "<lift id>", seat`): "deck" | "deck@u" | "deck@u@v" (standing on the platform: u along it 0..1, v across 0 near rail
  //   .. 1 far rail; default 0.5 / 0.5), "end" / "end0" (folded over the +x / −x end rail, hips on the top rail: pose slump_over — "he
  //   folds across the rail"; "end@v" = across). Riders move with the platform (rise / sink / sway / jolt) and sort between
  //   its far half and its near rail. A rider's `deck: [[t, u], …]` slides it along the platform (a lunge), `deckV` across.
  //   Points / gripPt: "ctrl" (the control box's lever: grip: { obj: "<lift id>", hand: 1 } = the hand on the controls), "estop".
  // OBJ lift_pov { at?, until?, rail?: true (the platform's guard rail across the bottom of the frame: top rail, mid rail, posts, toe board),
  //   color? (rail, "#f2b51c"), sink?: { at, dur? (6), by? (px, 280: how far the store slides up), zoom? (0.1: the push as the floor comes up) },
  //   drop?: [[t, 0..1]] (instead of sink: the sink progress keyed), sway?: [[t, deg (2.5), dur? (2.6)]], jolt?: t, hum?: true }
  //   — camera A ON the platform: the rail fixed in the foreground, the store sliding up past you as the lift sinks (a camera move down the
  //   plate: give the shot cam zoom ≥ 1.3 so the plate has room), the sway as a roll, the jolt as a hard dip. Frame-fixed (hud).
  //   H2Stage.E037A.liftEvents(S) → foley (lift-motor-hum, lift-estop-clunk, lift-jolt-clank, rail-rattle).
  {
    const X = E37A, { f1, f3, sm, kv, shade, UPM } = X;
    X.guard("scissor_lift"); X.guard("lift_pov");
    const LIFT = {
      geo(S, o, t) {
        const len = o.len ?? 2.6, wide = o.wide ?? 1.15;
        let H = Math.max(1.0, kv(o.height, t, 1.3));
        const hMax = Math.max(1.3, ...(Array.isArray(o.height) ? o.height.map((k) => k[1]) : [typeof o.height === "number" ? o.height : 1.3]));
        const n = o.stages ?? clamp(Math.ceil((hMax - 0.6) / 1.7), 2, 7);
        // jolt: a hard dip (0.14 m) + a bounce; sway: impulses along the length (amp grows with the height)
        let dip = 0, sx = 0, sz = 0;
        for (const tj of [].concat(o.jolt ?? [])) { const a = t - tj; if (a >= 0 && a < 1.2) dip += 0.16 * Math.exp(-a * 5) * Math.cos(a * 26) * (a < 0.04 ? a / 0.04 : 1); }
        const hk = clamp(H / 9, 0.15, 1.2);
        const sw = [...(o.sway || []), ...[].concat(o.jolt ?? []).map((tj) => [tj, 0.22, 2.2])];
        for (const [a0, amp, dur] of sw) { const a = t - a0, D = dur ?? 2.6; if (a < 0 || a > D) continue; const env = Math.sin(Math.min(1, a / 0.25) * Math.PI / 2) * (1 - a / D) ** 1.5; sx += (amp ?? 0.25) * hk * env * Math.sin(a * 2 * Math.PI * 0.85); sz += (amp ?? 0.25) * 0.35 * hk * env * Math.sin(a * 2 * Math.PI * 0.6 + 1); }
        for (const [a0, a1, amp] of o.shake || []) if (t >= a0 && t < a1) { sx += (amp ?? 0.04) * Math.sin(t * 37) * hk; sz += (amp ?? 0.04) * 0.6 * Math.cos(t * 29) * hk; }
        // moving: a little motor tremble
        const dH = Math.abs(kv(o.height, t + 0.05, H) - kv(o.height, t - 0.05, H)) / 0.1, mv = dH > 0.02;
        if (mv) sx += 0.006 * Math.sin(t * 61);
        H = H - dip;
        const Fm = X.frame(S, o.x, o.y, o.yaw ?? 0);
        // a point at local (x, y, z) metres, with the sway sheared in by its height
        const W = (p) => { const k = clamp(p[1] / Math.max(1, H), 0, 1.2); return Fm.W([p[0] + sx * k, p[1], p[2] + sz * k]); };
        return { len, wide, H, n, Fm, W, mv, dH, sx, sz, deckY: H, ctrl: o.ctrl ?? 1 };
      },
      deckPt(S, o, t, u, v, G) { G = G || LIFT.geo(S, o, t); const lx = (u - 0.5) * (G.len - 0.5), lz = (v - 0.5) * (G.wide - 0.35); const P3 = G.W([lx, G.H, lz]); return { P: X.pj(S, P3), s: X.sAt(P3), P3 }; },
      dirX(S, o, t, G) { G = G || LIFT.geo(S, o, t); const a = X.pj(S, G.W([0, G.H, 0])), b = X.pj(S, G.W([1, G.H, 0])); return Math.sign(b[0] - a[0]) || 1; },
      ctrlPt(S, o, t, G) { G = G || LIFT.geo(S, o, t); const ex = G.ctrl * (G.len / 2 - 0.12); return X.pj(S, G.W([ex, G.H + 1.02, -G.wide * 0.18])); },
    };
    OBJ.scissor_lift = {
      keys: X.keys("x", "y", "yaw", "len", "wide", "height", "stages", "color", "deck", "rail", "sway", "shake", "jolt", "estop", "beacon", "ctrl"),
      make(g, o, id) { const E = { G: el("g", {}, g), back: el("g", {}, null) }; E.FG = el("g", {}, E.G); E.BG = el("g", {}, E.back); E.fx = el("g", {}, E.G); return E; },
      seat(o, name, t, S) {
        S = S || o._stage; const G = LIFT.geo(S, o, t), nm = String(name || "deck"), parts = nm.split("@"), z0 = (o.z ?? o.y);
        const dx = LIFT.dirX(S, o, t, G);
        if (parts[0] === "end" || parts[0] === "end0") {
          // the hips ON the top rail (1.1 m: slump_over is built for a hip-high top ≈ 46 units) — the feet come off the deck a little
          const e = parts[0] === "end" ? 1 : -1, v = parts[1] != null ? +parts[1] : 0.5, lx = e * (G.len / 2 - 0.2), lz = (v - 0.5) * (G.wide - 0.35), P3 = G.W([lx, G.H, lz]), P = X.pj(S, P3), s = X.sAt(P3);
          return { x: P[0], y: P[1] - (1.1 * UPM - 48) * s, s, z: z0, face: e * dx, pose: "slump_over" };
        }
        const u = parts[1] != null ? +parts[1] : 0.5, v = parts[2] != null ? +parts[2] : 0.5, D = LIFT.deckPt(S, o, t, u, v, G);
        return { x: D.P[0], y: D.P[1], s: D.s, z: z0 - 0.2 * v, face: dx, pose: "stand" };
      },
      seatCur(o, A, cur, t, S, p) {
        if (A.deck || A.deckV) { // sliding along the platform (a lunge, a step back)
          const nm = String(A.seat || "deck").split("@"); if (nm[0] !== "deck") return;
          const u = X.kv(A.deck, t, nm[1] != null ? +nm[1] : 0.5), v = X.kv(A.deckV, t, nm[2] != null ? +nm[2] : 0.5), D = LIFT.deckPt(S, o, t, u, v);
          cur.x = D.P[0]; cur.y = D.P[1]; cur.rideS = D.s;
        }
        const posed = A.do && A.do.some((s2) => (s2.pose || s2.strike || s2.cycle) && s2.t <= t);
        if (!posed) cur.pose = p.pose || "stand";
        if ((p.pose === "slump_over") && !posed) { cur.pose = "slump_over"; cur.expr = cur.expr || "dead"; }
      },
      gripPt(o, t, S) { S = S || o._stage; return LIFT.ctrlPt(S, o, t); },
      point(E, o, name, t, S) { S = S || o._stage; if (name === "ctrl" || name === "estop") return LIFT.ctrlPt(S, o, t ?? 0); return null; },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return;
        X.sortWith(S, o, E); E.G.setAttribute("opacity", on ? 1 : 0); E.back.setAttribute("opacity", on ? 1 : 0);
        X.hid(o, "_z", (o.z ?? o.y) + 1);
        if (!on) return;
        const G = LIFT.geo(S, o, t), W = G.W, col = o.color || "#f2b51c", deckC = o.deck || "#5f646a", railC = o.rail || col;
        const s0 = scaleAt(S.plate, o.y, o.x), sw = clamp(1.1 * s0, 0.9, 3), back = [], front = [];
        const L2 = G.len / 2, Wd2 = G.wide / 2, bl = 2.3 / 2, bw = Math.min(Wd2, 0.58);
        // --- the base (chassis), wheels, the pothole guard
        X.box(S, back, W, [-bl, 0.14, -bw], [bl, 0.52, bw], { top: shade(col, -0.05), side: shade(col, -0.18), front: col }, sw, 0);
        X.box(S, back, W, [-bl + 0.1, 0.52, -bw + 0.12], [-bl + 0.62, 0.86, bw - 0.12], { top: "#3d4247", side: "#2c3034", front: "#34393e" }, sw, 0); // battery / pump box
        for (const ex of [-bl + 0.32, bl - 0.32]) for (const ez of [-bw - 0.02, bw + 0.02]) {
          const c3 = W([ex, 0.17, ez]), c = X.pj(S, c3), r = 0.17 * UPM * X.sAt(c3);
          back.push({ d: `M${f1(c[0] - r)},${f1(c[1])} a${f1(r)},${f1(r * 0.98)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r * 0.98)} 0 1,0 ${f1(-2 * r)},0`, fill: "#1d1f22", sw, z: Math.hypot(...c3) - 0.5 });
          back.push({ d: `M${f1(c[0] - r * 0.45)},${f1(c[1])} a${f1(r * 0.45)},${f1(r * 0.45)} 0 1,0 ${f1(r * 0.9)},0 a${f1(r * 0.45)},${f1(r * 0.45)} 0 1,0 ${f1(-r * 0.9)},0`, fill: "#8d9399", sw: sw * 0.6, z: Math.hypot(...c3) - 0.6 });
        }
        // --- the scissor arms: n stages, both sides; the rear pins fixed, the front pins slide (the stack folds as it sinks)
        const yb = 0.52, yt = G.H - 0.14, hs = Math.max(0.02, (yt - yb) / G.n), La = Math.min(2.1, G.len - 0.3), wx = Math.sqrt(Math.max(0.04, La * La - hs * hs)), xr = -wx / 2;
        const armC = shade(col, -0.04), armW = 0.11;
        for (const ez of [bw - 0.06, -bw + 0.06]) {
          for (let i = 0; i < G.n; i++) {
            const y0 = yb + i * hs, y1 = y0 + hs;
            X.bar(S, back, W, [xr, y0, ez], [xr + wx, y1, ez], armW, armC, sw, -0.2);
            X.bar(S, back, W, [xr + wx, y0, ez], [xr, y1, ez], armW, shade(armC, -0.12), sw, 0.2);
            const pc3 = W([0, y0 + hs / 2, ez]), pc = X.pj(S, pc3), pr = 0.05 * UPM * X.sAt(pc3);
            back.push({ d: `M${f1(pc[0] - pr)},${f1(pc[1])} a${f1(pr)},${f1(pr)} 0 1,0 ${f1(2 * pr)},0 a${f1(pr)},${f1(pr)} 0 1,0 ${f1(-2 * pr)},0`, fill: "#2b2e31", sw: sw * 0.6, z: Math.hypot(...pc3) - 1 });
          }
        }
        // cross tubes between the two sides at each pin row
        for (let i = 0; i <= G.n; i++) { const y = yb + i * hs; for (const ex of [xr, xr + wx]) X.bar(S, back, W, [ex, y, -bw + 0.06], [ex, y, bw - 0.06], 0.06, shade(col, -0.3), sw * 0.7, 0.4); }
        // --- the platform deck + the guard rails (far half behind the riders, the near long rail in front of them)
        const dk = X.box(S, back, W, [-L2, G.H - 0.16, -Wd2], [L2, G.H, Wd2], { top: deckC, side: shade(col, -0.1), front: col }, sw, 0);
        void dk;
        const rh = 1.1, posts = Math.max(3, Math.round(G.len / 0.8) + 1), rw = 0.045 * 1, railW = 0.05;
        const rail = (arr, a, b, w, c) => X.bar(S, arr, W, a, b, w, c, sw * 0.8);
        // near long side (z = −Wd2): in front
        for (let i = 0; i < posts; i++) { const ex = -L2 + 0.04 + (i * (G.len - 0.08)) / (posts - 1); rail(front, [ex, G.H, -Wd2 + 0.03], [ex, G.H + rh, -Wd2 + 0.03], rw, railC); rail(back, [ex, G.H, Wd2 - 0.03], [ex, G.H + rh, Wd2 - 0.03], rw, shade(railC, -0.18)); }
        for (const [hy, w] of [[rh, railW], [rh * 0.52, railW * 0.8]]) { rail(front, [-L2 + 0.04, G.H + hy, -Wd2 + 0.03], [L2 - 0.04, G.H + hy, -Wd2 + 0.03], w, railC); rail(back, [-L2 + 0.04, G.H + hy, Wd2 - 0.03], [L2 - 0.04, G.H + hy, Wd2 - 0.03], w, shade(railC, -0.18)); for (const ex of [-L2 + 0.04, L2 - 0.04]) rail(back, [ex, G.H + hy, -Wd2 + 0.03], [ex, G.H + hy, Wd2 - 0.03], w, shade(railC, -0.08)); }
        for (const ex of [-L2 + 0.04, L2 - 0.04]) rail(back, [ex, G.H, 0], [ex, G.H + rh, 0], rw, shade(railC, -0.08));
        X.box(S, front, W, [-L2 + 0.02, G.H, -Wd2 + 0.01], [L2 - 0.02, G.H + 0.15, -Wd2 + 0.05], { front: shade(col, -0.06), top: col, side: col }, sw * 0.8, 0); // toe board
        // --- the control box on the ctrl end rail: grey box, black lever, the red emergency-stop mushroom
        const ce = G.ctrl * (L2 - 0.12);
        X.box(S, back, W, [ce - 0.12, G.H + 0.86, -Wd2 * 0.36 - 0.12], [ce + 0.12, G.H + 1.06, -Wd2 * 0.36 + 0.12], { top: "#3a3f44", side: "#2b2f33", front: "#33383d" }, sw * 0.8, -2);
        const ep3 = W([ce, G.H + 1.1, -Wd2 * 0.36 + 0.05]), ep = X.pj(S, ep3), er = 0.05 * UPM * X.sAt(ep3), pushed = o.estop != null && t >= o.estop;
        back.push({ d: `M${f1(ep[0] - er)},${f1(ep[1] + (pushed ? er * 0.5 : 0))} a${f1(er)},${f1(er * 0.7)} 0 1,0 ${f1(2 * er)},0 a${f1(er)},${f1(er * 0.7)} 0 1,0 ${f1(-2 * er)},0`, fill: pushed ? "#a3241c" : "#e0362a", sw: sw * 0.7, z: Math.hypot(...ep3) - 3 });
        // --- the amber beacon on the base (flashing while it moves, until the stop)
        const bc3 = W([G.ctrl * (bl - 0.2), 0.62, -bw + 0.1]), bc = X.pj(S, bc3), br = 0.06 * UPM * X.sAt(bc3), lit = (o.beacon !== false) && G.mv && !pushed && Math.sin(t * 9) > 0;
        back.push({ d: `M${f1(bc[0] - br)},${f1(bc[1])} a${f1(br)},${f1(br)} 0 1,0 ${f1(2 * br)},0 a${f1(br)},${f1(br)} 0 1,0 ${f1(-2 * br)},0`, fill: lit ? "#ffbe3a" : "#8a5a1a", sw: sw * 0.6, z: Math.hypot(...bc3) - 2 });
        X.pool(E, E.BG, back, "PB"); X.pool(E, E.FG, front, "PF");
        // the stop's spark of light + the jolt dust off the base
        const fx = [];
        if (pushed && t - o.estop < 0.25) fx.push({ t: o.estop, x: ep[0], y: ep[1], r: er * 4, dur: 0.25, color: "#ffe0c0", op: 0.6, rise: 0 });
        for (const tj of [].concat(o.jolt ?? [])) { const b0 = X.pj(S, W([0, 0.1, -bw])); fx.push({ t: tj, x: b0[0] - 30 * s0, y: b0[1], r: 12 * s0, dur: 0.6 }, { t: tj + 0.03, x: b0[0] + 34 * s0, y: b0[1], r: 10 * s0, dur: 0.6, seed: 2 }); }
        X.puffs(E, E.fx, fx, t);
      },
    };
    // ---------------------------------------------------------------- POV: the rail in the foreground, the store sliding up
    function povU(o, t) { if (o.drop) return X.kv(o.drop, t, 0); const K = o.sink; if (!K) return 0; const a = K.at ?? 0, d = K.dur ?? 6; return sm((t - a) / d); }
    OBJ.lift_pov = {
      keys: X.keys("rail", "color", "sink", "drop", "sway", "jolt", "hum"),
      make(g, o, id) {
        const S = o._stage; o.hud = true; if (S && S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ }
        const E = { G: el("g", {}, g) }; E.P = []; return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || o.rail === false) return;
        const col = o.color || "#f2b51c", cmds = [];
        // jolt: the rail jumps with the frame (the camera hook moves the plate; the rail shakes against it)
        let jy = 0; if (o.jolt != null) { const a = t - o.jolt; if (a >= 0 && a < 1) jy = 26 * Math.exp(-a * 6) * Math.cos(a * 24); }
        const sway = (o.sway || []).reduce((m, [a0, amp, dur]) => { const a = t - a0, D = dur ?? 2.6; return a < 0 || a > D ? m : m + (amp ?? 2.5) * (1 - a / D) ** 1.5 * Math.sin(a * 2 * Math.PI * 0.85); }, 0);
        E.G.setAttribute("transform", `translate(0,${f1(jy)}) rotate(${f3(-sway * 0.4)} 960 1080)`);
        const top = 868, mid = 990, toe = 1060, P = (x, y) => f1(x) + "," + f1(y);
        const tube = (x0, y0, x1, y1, w, c) => { const n = [-(y1 - y0), x1 - x0], L = Math.hypot(...n) || 1, nx = (n[0] / L) * w / 2, ny = (n[1] / L) * w / 2; cmds.push({ d: `M${P(x0 + nx, y0 + ny)} L${P(x1 + nx, y1 + ny)} L${P(x1 - nx, y1 - ny)} L${P(x0 - nx, y0 - ny)} Z`, fill: c, sw: 3, z: 0 }); cmds.push({ d: `M${P(x0 + nx * 0.4, y0 + ny * 0.4 - w * 0.18)} L${P(x1 + nx * 0.4, y1 + ny * 0.4 - w * 0.18)}`, fill: "none", stroke: shade(c, 0.45), sw: Math.max(1.5, w * 0.16), z: -0.1 }); };
        // the deck edge (grey diamond plate) at the very bottom, the toe board, two posts, the mid rail, the top rail (the thickest, nearest)
        cmds.push({ d: `M-40,${toe} L1960,${toe} L1960,1140 L-40,1140 Z`, fill: "#4d5257", sw: 3, z: 3 });
        cmds.push({ d: `M-40,${toe - 34} L1960,${toe - 34} L1960,${toe + 4} L-40,${toe + 4} Z`, fill: shade(col, -0.12), sw: 3, z: 2 });
        for (const px of [250, 1690]) tube(px, top - 10, px + (px < 960 ? -18 : 18), toe - 30, 38, shade(col, -0.08));
        tube(-40, mid, 1960, mid + 6, 30, shade(col, -0.05));
        tube(-40, top, 1960, top - 8, 52, col);
        X.pool(E, E.G, cmds);
      },
    };
    HOOKS.onCam("e037a_lift_pov", (S, C, c, t, out) => {
      const ob = S.objs && S.objs.find((x) => x.o.type === "lift_pov"); if (!ob) return;
      const o = ob.o; if (!X.win(o.on, t) || (o.at != null && t < o.at) || (o.until != null && t >= o.until)) return;
      const u = povU(o, t), K = o.sink || {}, by = K.by ?? 280;
      c.y -= by * (1 - u) / Math.max(1, c.z); c.z *= 1 + (K.zoom ?? 0.1) * u;
      if (o.jolt != null) { const a = t - o.jolt; if (a >= 0 && a < 1) c.y -= 14 * Math.exp(-a * 6) * Math.cos(a * 24) / Math.max(1, c.z); }
      for (const [a0, amp, dur] of o.sway || []) { const a = t - a0, D = dur ?? 2.6; if (a >= 0 && a < D) out.roll += (amp ?? 2.5) * (1 - a / D) ** 1.5 * Math.sin(a * 2 * Math.PI * 0.85); }
      const dU = Math.abs(povU(o, t + 0.05) - povU(o, t - 0.05)); if (dU > 0.002) { c.x += Math.sin(t * 57) * 0.8; c.y += Math.cos(t * 49) * 0.6; } // the motor's tremble while it sinks
    }, 6);
    // foley: the lift's own events
    function liftEvents(S) {
      const ev = [], D = S.shotDur || 10;
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (o.type === "scissor_lift") {
          let moving = false, t0 = 0;
          for (let t = 0; t <= D + 1e-6; t += 0.1) { const h0 = X.kv(o.height, t - 0.05, 1), h1 = X.kv(o.height, t + 0.05, 1), m = Math.abs(h1 - h0) > 0.002; if (m && !moving) { moving = true; t0 = t; } if ((!m || t >= D - 0.05) && moving) { moving = false; ev.push({ T: t0, g: "lift-motor-hum", why: `${o.id || "lift"} ${kv(o.height, t, 1) > kv(o.height, t0, 1) ? "rises" : "sinks"}`, dur: +(t - t0).toFixed(2), x: o.x }); } }
          if (o.estop != null) ev.push({ T: o.estop, g: "lift-estop-clunk", why: "the emergency stop slammed", x: o.x });
          for (const tj of [].concat(o.jolt ?? [])) ev.push({ T: tj, g: "lift-jolt-clank", why: "the platform jolts to a halt", x: o.x });
          for (const [a] of o.sway || []) ev.push({ T: a, g: "rail-rattle", why: "the platform sways", x: o.x });
          for (const [a] of o.shake || []) ev.push({ T: a, g: "rail-rattle", why: "the fight shakes the platform", x: o.x });
        }
        if (o.type === "lift_pov") {
          const K = o.sink; if (K) ev.push({ T: K.at ?? 0, g: "lift-motor-hum", why: "the lift sinks (POV)", dur: K.dur ?? 6 });
          if (o.jolt != null) ev.push({ T: o.jolt, g: "lift-jolt-clank", why: "the platform jolts (POV)" });
          for (const [a] of o.sway || []) ev.push({ T: a, g: "rail-rattle", why: "the platform sways (POV)" });
        }
      }
      return ev;
    }
    X.LIFT = LIFT; X.liftEvents = liftEvents;
  }
