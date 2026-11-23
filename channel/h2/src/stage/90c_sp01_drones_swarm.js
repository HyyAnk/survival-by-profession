  // ---- H2-SP01 engine pass C (white drones, the swarm, the cleave stroke, 2026-11-19) — guides: robots.md "H2-SP01 drones and the swarm
  // (engine pass C)", fights-combat.md "Cleave — one stroke through two or three". OPT-IN: a shot changes only with a `drone` of
  // `model: "sp01"`, one of the objects drone_swarm / drone_wrecks / drone_belly, a strike `cleave`, or a strike / gunfire whose target is
  // a drone's id (that did nothing before). The old E032 drone (no model) is drawn by its own code, untouched.
  // Drone (model "sp01"): smooth white saucer shell, four arms to ducted rotors, the pale-blue ring of light round its waist (a bright dash
  // turning), a dark sensor eye, a graphite belly plate (text: `belly`); `armed` = a short black gun under the belly that aims and fires
  // AT targets (tracers, flash, the rounds' effects scheduled at mount), `speaker` = a grille puck that pulses with a voice, `sweep` = a
  // searching cone of pale-blue light on the ground. Damage: `shot` (sparks, an arm flies off, smoke, spins down, lies as a wreck), `cut`
  // (sliced in two along the blade: two halves fall, the cut edges glow), `burn` (flames + black smoke on the white shell), `fall` (where
  // and how it comes down), `wreck` (lying on the floor, variants). Positions are pure functions of t (seek-safe); everything decided at
  // mount (H2_E025.mount chain: preC runs before every kit).
  {
    const KT = H2_E032B && H2_E032B.kit;
    if (KT) {
      const { view3, PJ, addMesh, DL } = H2_E032B;
      const { v3, I3, RY, RX, RZ, MM, MV, TF, TT, TP, TAB, mCyl, mCylZ, mDome, rbAngles, DEPTH, circ3, flushDL, fxMake, fxBits, HID } = KT;
      const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
      const INKC = "#141414";
      const SHC = (H.SP01 && H.SP01.SH) || { fill: "#eef3f6", seam: "#7fd3ff", glow: "#9fe6ff", ring: "#2f9fd6" };
      const pthC = (g, attrs) => el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs }, g);
      const LIGHTC = { blue: SHC.glow, red: "#ff4a3a", amber: "#ffb43a", white: "#f4fbff", off: "#3b4a54" };
      const isSp = (o) => !!(o && (o.model === "sp01" || o._sw));
      const segU = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
      const ease = (k, u) => (k === "none" || k === "linear" ? u : k === "in" ? u * u : k === "out" ? 1 - (1 - u) * (1 - u) : smooth(u));
      const stepKC = (k, t, d0) => { if (k == null) return d0; if (!Array.isArray(k)) return k; let v = d0; for (const q of k) if (t >= q[0]) v = q[1]; return v; };
      const rangesC = (r) => (!r ? [] : r === true ? [[-1e9, 1e9]] : Array.isArray(r[0]) ? r : typeof r[0] === "number" && r.length === 2 ? [r] : []);
      const inR = (r, t) => rangesC(r).some(([a, b]) => t >= a && t < b);
      // ---------------------------------------------------------------- motion: path (catmull-rom by arc length) / moves / wander / swarm
      function pathOf(o, P) {
        const key = "_pthC"; if (o[key] && o[key].P === P) return o[key];
        const pts = [];
        for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 16; k++) { const u = k / 16, u2 = u * u, u3 = u2 * u; pts.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3))); } }
        pts.push(P[P.length - 1].slice());
        const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        return HID(o, key, { P, pts, L });
      }
      function alongPath(o, Pth, u) {
        const Q = pathOf(o, Pth.points), tot = Q.L[Q.L.length - 1] * u; let i = 1; while (i < Q.L.length - 1 && Q.L[i] < tot) i++;
        const k = (tot - Q.L[i - 1]) / Math.max(1e-6, Q.L[i] - Q.L[i - 1]); return [lerp(Q.pts[i - 1][0], Q.pts[i][0], k), lerp(Q.pts[i - 1][1], Q.pts[i][1], k)];
      }
      const pathU = (Pth, t) => { const a = Pth.at || 0, d = Pth.dur || 3; return ease(Pth.ease || "inOut", segU(t, a, a + d)); };
      function wanderAt(W, t, x0, y0, seed) {
        const ar = W.area || [x0 - 220, y0 - 60, x0 + 220, y0 + 60], cx = (ar[0] + ar[2]) / 2, cy = (ar[1] + ar[3]) / 2, ax = Math.abs(ar[2] - ar[0]) / 2, ay = Math.abs(ar[3] - ar[1]) / 2;
        const r = rng(hash("wander" + (W.seed ?? seed ?? 0))), p = [r(), r(), r(), r()].map((v) => v * 6.283), w = ((W.speed ?? 60) / Math.max(40, ax)) * 0.62;
        return [cx + ax * (0.76 * Math.sin(w * t + p[0]) + 0.24 * Math.sin(2.31 * w * t + p[1])), cy + ay * (0.68 * Math.sin(0.83 * w * t + p[2]) + 0.32 * Math.sin(1.87 * w * t + p[3]))];
      }
      // a swarm's leader at time tau: its path, or the object / actor it follows (+ lead offset)
      function leaderAt(SW, tau, S) {
        if (SW.path && SW.path.points && SW.path.points.length > 1) return alongPath(SW, SW.path, pathU(SW.path, tau));
        if (SW.follow && S) {
          const A = S.actors[SW.follow]; if (A) { const p = posBefore(A, tau); return [p[0] + (SW.dx || 0), p[1] - (SW.above ?? 160)]; }
          const ob = S.objs.find((q) => q.o.id === SW.follow && q.o !== SW); const O = ob && ob.o;
          if (O && OBJ[O.type] && OBJ[O.type].pos) { const P = OBJ[O.type].pos(O, tau, S); if (P) return [P.x + (SW.dx || 0), P.y - (SW.above ?? 60)]; }
          if (O && O.moves && O.moves.length) { const mv = O.moves[0]; if (Array.isArray(mv)) return [keyAt(O.moves.map((q) => [q[0], q[1]]), tau, O.x), keyAt(O.moves.map((q) => [q[0], q[2]]), tau, O.y) - (SW.above ?? 60)];
            let x = O.x ?? 960, y = O.y ?? 600; for (const m of O.moves) { if (!m || !m.to) continue; const a = m.at ?? m.t ?? 0, d = m.dur ?? 1; if (tau < a) break; const u = smooth(segU(tau, a, a + d)); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; } return [x + (SW.dx || 0), y - (SW.above ?? 60)]; }
          if (O && O.x != null) return [O.x, O.y - (SW.above ?? 60)];
        }
        return [SW.x ?? 960, SW.y ?? 300];
      }
      // a member of a drone_swarm: the leader `lag` s ago + its own place in the cloud (orbiting slowly: `swirl`), squeezed toward `into`
      function swPos(o, t, S) {
        const M = o._sw, SW = M.sw, tau = t - M.lag, L = leaderAt(SW, tau, S);
        const sp = Array.isArray(SW.spread) ? SW.spread : [SW.spread ?? 150, (SW.spread ?? 150) * 0.45], a = M.ph + (SW.swirl ?? 0.5) * t * M.dir;
        let ox = sp[0] * M.rr * Math.cos(a), oy = sp[1] * M.rr * Math.sin(a) + 6 * Math.sin(t * (1.3 + M.rr) + M.ph * 3);
        let gone = false, k = 1;
        const IN = SW.into;
        if (IN && IN.point) { const d = Math.hypot(L[0] - IN.point[0], L[1] - IN.point[1]), r0 = IN.r ?? 320; k = clamp(d / r0, 0, 1); k = k * k * (3 - 2 * k); ox *= k; oy *= k;
          const tEnd = IN.at ?? (SW.path ? (SW.path.at || 0) + (SW.path.dur || 3) : 1e9); if (tau >= tEnd - 0.02) gone = true; }
        let fade = 1; if (IN && IN.point) { const tEnd = IN.at ?? (SW.path ? (SW.path.at || 0) + (SW.path.dur || 3) : 1e9); fade = clamp((tEnd - tau) / 0.22, 0, 1); }
        return { x: L[0] + ox, y: L[1] + oy, gone, k, fade };
      }
      function baseAt(o, t, S) {
        if (o._sw) { const P = swPos(o, t, S); return [P.x, P.y, P]; }
        let x = o.x ?? 960, y = o.y ?? 300;
        if (o.path && o.path.points && o.path.points.length > 1) [x, y] = alongPath(o, o.path, pathU(o.path, t));
        else if (o.moves && o.moves.length) { x = keyAt(o.moves.map((q) => [q[0], q[1]]), t, x); y = keyAt(o.moves.map((q) => [q[0], q[2]]), t, y); }
        if (o.wander) [x, y] = wanderAt(o.wander, t, x, y, o.id);
        return [x, y, null];
      }
      const sizeOf = (o) => (o.size ?? (o._sw && o._sw.sw.size) ?? 1) * (o._sw ? o._sw.sc : 1);
      function scaleOf(o, S, x, y) {
        let s = o.s ?? (o._sw && o._sw.sw.s) ?? (S ? scaleAt(S.plate, o.ground ?? (o._sw && o._sw.sw.ground) ?? y, x) : 1.6);
        if (!Number.isFinite(s) || s <= 0) s = 0.6;
        s *= sizeOf(o); const mp = o.minPx ?? (o._sw && o._sw.sw.minPx) ?? 14; if (30 * s < mp) s = mp / 30;
        return s;
      }
      // ---------------------------------------------------------------- the damage timeline (decided at mount; pure in t)
      function deathOf(o) {
        if (o._dth !== undefined) return o._dth;
        const c = o.cut ?? (o._cutAuto && o._cutAuto.t), sh = o.shot ?? o._shotAuto, tb = o.tumble && o.tumble.at;
        const L = [c != null ? { t: c, kind: "cut" } : null, sh != null ? { t: sh, kind: "shot" } : null, tb != null ? { t: tb, kind: "tumble" } : null].filter(Boolean).sort((a, b) => a.t - b.t);
        return HID(o, "_dth", L[0] || null);
      }
      const burnFrom = (o) => (o.burn === true ? -1e9 : typeof o.burn === "number" ? o.burn : o.burn && o.burn.at != null ? o.burn.at : null);
      // the flight state (alive): position with hover bob, scale, yaw / pitch / roll (lean into travel)
      function flyAt(o, t, S) {
        const [x0, y0, M] = baseAt(o, t, S), s = scaleOf(o, S, x0, y0), bob = (o.bob ?? 1) * 1.5 * s * Math.sin(t * 2 * Math.PI * 0.7 + (o._sw ? o._sw.ph * 2 : 0.6));
        return { x: x0, y: y0 + (o.wreck || o.landed ? 0 : bob), s, M };
      }
      function velAt(o, t, S) { const h = 0.06, a = flyAt(o, t - h, S), b = flyAt(o, t + h, S); return [(b.x - a.x) / (2 * h), (b.y - a.y) / (2 * h)]; }
      // the fall after a shot / tumble: from where it was hit to the floor (`fall: { to: [x, y] | floor, dx, dur, spin, rest }`)
      function fallPlan(o, S) {
        if (o._fp) return o._fp;
        const D = deathOf(o); if (!D || D.kind === "cut") return HID(o, "_fp", null);
        const F = { ...(o.fall || {}), ...(D.kind === "tumble" ? o.tumble : {}) }, P0 = flyAt(o, D.t, S), v = velAt(o, D.t - 0.05, S), s = P0.s;
        const floor = F.to ? F.to[1] : F.floor ?? o.floor ?? (o.ground ?? Math.min(1060, P0.y + 420));
        const H0 = Math.max(10, floor - P0.y), g = 544 * s, dur = F.dur ?? clamp(1.3 * Math.sqrt((2 * H0) / g), 0.55, 3.4);
        const r = rng(hash("dfall" + (o.id || "") + D.t)), dirX = Math.sign(v[0]) || (r() < 0.5 ? -1 : 1);
        const x1 = F.to ? F.to[0] : P0.x + (F.dx ?? clamp(v[0] * 0.55, -320, 320) + dirX * 40 * s);
        const rest = F.rest ?? (r() < 0.3 ? "belly" : r() < 0.5 ? "side" : r() < 0.5 ? "flat" : "tilt"), spin = F.spin ?? (D.kind === "tumble" ? 1.4 : 2.2);
        return HID(o, "_fp", { t0: D.t, P0, floor, x1, dur, s, rest, spin, tumble: D.kind === "tumble", yaw0: smK(o.yaw, D.t, 22), restYaw: (r() - 0.5) * 120, side: r() < 0.5 ? -1 : 1 });
      }
      const smK = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
      const REST = { belly: [0, 176], side: [8, 26], tilt: [16, 12], flat: [3, 5] }; // [pitch, roll] of a wreck lying on the floor
      // the whole state at t: where, how big, the orientation, what it is doing
      function spState(o, t, S) {
        if (o.wreck) { const s = scaleOf(o, S, o.x ?? 960, o.y ?? 900), W = WRECK_C[(o.variant ?? 0) % WRECK_C.length], R = REST[W.rest] || REST.side;
          return { mode: "wreck", x: o.x ?? 960, y: (o.y ?? 900) - (W.rest === "belly" ? 2.6 : W.rest === "flat" ? 3.2 : 4.6) * s, gy: o.y ?? 900, s, yaw: o.yaw ?? 20, pitch: R[0] * (o.face === -1 ? -1 : 1), roll: R[1], still: true, W }; }
        const D = deathOf(o);
        if (!D || t < D.t) {
          const P = flyAt(o, t, S), v = velAt(o, t, S);
          const lean = o.tilt === false ? 0 : clamp((v[0] / P.s) * 0.06, -12, 12), hit = (o._hits || []).reduce((m, ht) => (t >= ht && t - ht < 0.35 ? Math.max(m, 1 - (t - ht) / 0.35) : m), 0);
          return { mode: o.landed ? "landed" : "fly", x: P.x, y: P.y, s: P.s, yaw: smK(o.yaw, t, 22) + 14 * hit * Math.sin(t * 60), pitch: clamp(-v[1] / P.s * 0.05, -12, 12) + 9 * hit, roll: lean + 10 * hit * Math.sin(t * 47), still: !!o.landed, M: P.M, v };
        }
        if (D.kind === "cut") { const P = flyAt(o, D.t, S); return { mode: "cut", x: P.x, y: P.y, s: P.s, yaw: smK(o.yaw, D.t, 22), pitch: 0, roll: 0, tc: D.t, still: false }; }
        const F = fallPlan(o, S), tau = t - F.t0, u = clamp(tau / F.dur, 0, 1), s = F.s;
        if (u < 1) {
          const yy = F.P0.y + (F.floor - (F.rest === "belly" ? 2.6 : 5.5) * s - F.P0.y) * Math.pow(u, 1.65), sp = 6 * s * (1 - u) * Math.sin(tau * 9);
          const yaw = F.yaw0 + F.spin * 360 * tau * (0.5 + 0.5 * u), roll = F.tumble ? F.side * 300 * tau : 30 * Math.sin(tau * 6.3) + 24 * u * F.side, pitch = F.tumble ? 40 * Math.sin(tau * 4) : 18 * Math.sin(tau * 4.4 + 1);
          return { mode: "fall", x: lerp(F.P0.x, F.x1, u) + sp, y: yy, s, yaw, pitch, roll, still: false, slow: 1 - u * 0.6, u };
        }
        const t2 = tau - F.dur, b = t2 < 0.32 ? Math.sin((t2 / 0.32) * Math.PI) * (1 - t2 / 0.32) * 9 * s : 0, R = REST[F.rest] || REST.side;
        return { mode: "down", x: F.x1, y: F.floor - (F.rest === "belly" ? 2.6 : F.rest === "flat" ? 3.2 : 4.6) * s - b, gy: F.floor, s, yaw: F.yaw0 + F.spin * 360 * F.dur * 0.75 + F.restYaw * 0, pitch: R[0], roll: R[1] * (F.side > 0 ? 1 : -1) * (F.rest === "belly" ? 1 : 1), still: true, tl: t2 };
      }
      const WRECK_C = [ // drone wreck variants (lying on the floor)
        { rest: "side", arms: [1] }, { rest: "belly", arms: [] }, { rest: "tilt", arms: [0, 2] }, { rest: "flat", arms: [2, 3], halves: true },
        { rest: "belly", arms: [3], burnt: 1 }, { rest: "flat", arms: [1, 3], crushed: true },
      ];
      // ---------------------------------------------------------------- 3-D body
      // look = { col, burnt (0..1), still, gone: Set of arm indices, ring: colour | null, ringPh, armed, speaker, t, s, belly }
      function bodyDL(D, T0, L) {
        const V = D.V, s = V.s, col = L.burnt ? shadeHex(L.col, 1 - 0.55 * L.burnt) : L.col, gry = shadeHex(col, 0.82), dk = L.burnt > 0.5 ? "#232426" : "#2e3338";
        const SY = (k) => [1, 0, 0, 0, k, 0, 0, 0, 1];
        // shell: top dome (squashed), waist band, bottom bowl, belly plate
        const dome = addMesh(D, mDome(8.0, 0, 14, 4), TT(T0, TF(SY(0.5), [0, 0.45, 0])), { fill: col, smooth: true, lw: 1.5, amb: 0.74 });
        addMesh(D, mCyl(8.3, 8.3, -0.55, 0.5, 22), T0, { fill: gry, smooth: true, lw: 1.2, amb: 0.72 });
        const bowl = addMesh(D, mCyl(5.6, 8.1, -2.6, -0.55, 20), T0, { fill: col, smooth: true, lw: 1.35, amb: 0.76 });
        const belly = addMesh(D, mCyl(4.6, 4.6, -3.05, -2.55, 16), T0, { fill: dk, smooth: true, lw: 1.1 });
        // a dark sensor eye on the front of the band + a seam on the dome
        { const n = MV(T0.R, [0, 0.15, 1]); circ3(D, dome, TP(T0, [0, 0.95, 7.3]), v3.norm(n), 1.35, { fill: "#16222b", stroke: INKC, sw: Math.max(0.35, 0.45 * s) }, 10);
          circ3(D, dome, TP(T0, [0, 1.0, 7.5]), v3.norm(n), 0.5, { fill: L.ring && L.ring !== LIGHTC.off ? L.ring : "#2a3a44" }, 8); }
        // arms, motor pods, ducted rotors
        const AR = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
        AR.forEach(([mx, mz], i) => {
          if (L.gone && L.gone.has(i)) { const st = TP(T0, [mx * 6.2, -0.2, mz * 6.2]), stp = PJ(V, st); D.front.push({ z: DEPTH(V, st) + 0.3, cmds: [{ d: `M${f1(stp[0] - 1.2 * s)},${f1(stp[1])}l${f1(1.4 * s)},${f1(-1 * s)}l${f1(1 * s)},${f1(1.6 * s)}`, stroke: INKC, sw: Math.max(0.8, 0.9 * s) }] }); return; }
          const M0 = TP(T0, [mx * 4.8, -0.1, mz * 4.8]), M1 = TP(T0, [mx * 11.4, 0.6, mz * 11.4]);
          addMesh(D, mCylZ(0.95, 0.7, 0, 1, 6), TAB(M0, M1), { fill: col, smooth: true, lw: 1.0, amb: 0.7 });
          addMesh(D, mCyl(1.35, 1.2, -0.7, 0.9, 8), TT(T0, TF(I3, [mx * 11.4, 0.4, mz * 11.4])), { fill: dk, smooth: true, lw: 0.9 });
          const c = TP(T0, [mx * 11.4, 1.2, mz * 11.4]), b1 = v3.norm(MV(T0.R, [1, 0, 0])), b2 = v3.norm(MV(T0.R, [0, 0, 1]));
          const ring = (rr, a0, a1, N, cc = c) => { const q = []; for (let k = 0; k <= N; k++) { const a = a0 + (k / N) * (a1 - a0); q.push(PJ(V, v3.add(cc, v3.add(v3.mul(b1, rr * Math.cos(a)), v3.mul(b2, rr * Math.sin(a)))))); } return q; };
          const pd = (q, close = true) => "M" + q.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + (close ? "Z" : "");
          const part = { z: DEPTH(V, c) + 0.5, cmds: [] }; D.front.push(part);
          if (!L.still) {
            part.cmds.push({ d: pd(ring(5.1, 0, 2 * Math.PI, 20)), fill: "#e8f0f4", stroke: "none", op: 0.42 });
            const ph = L.t * 31 * (L.slow ?? 1) + mx * 1.3 + mz * 0.7;
            for (let k = 0; k < 2; k++) part.cmds.push({ d: pd(ring(4.4, ph + k * Math.PI, ph + k * Math.PI + 0.85, 6), false), stroke: "#ffffff", sw: Math.max(0.6, 0.85 * s), op: 0.8 });
          } else {
            const a = mx * 0.6 + mz * 1.1, e1 = v3.add(c, v3.add(v3.mul(b1, 4.6 * Math.cos(a)), v3.mul(b2, 4.6 * Math.sin(a)))), e2 = v3.add(c, v3.add(v3.mul(b1, -4.6 * Math.cos(a)), v3.mul(b2, -4.6 * Math.sin(a))));
            const p1 = PJ(V, e1), p2 = PJ(V, e2), d = `M${f1(p1[0])},${f1(p1[1])}L${f1(p2[0])},${f1(p2[1])}`;
            part.cmds.push({ d, stroke: INKC, sw: Math.max(1.3, 1.7 * s) }, { d, stroke: "#5a6168", sw: Math.max(0.6, 0.85 * s) });
          }
          // the duct: a white guard ring (bold ink + white), its near half drawn over the blades
          const brk = L.broken ? (hash(String(L.seed) + i) % 100) / 100 : -1, duct = brk >= 0 ? pd(ring(5.6, brk * 6.283, brk * 6.283 + 3.6 + 1.6 * brk, 16), false) : pd(ring(5.6, 0, 2 * Math.PI, 22));
          part.cmds.push({ d: duct, fill: "none", stroke: INKC, sw: Math.max(1.3, 2.1 * s) }, { d: duct, fill: "none", stroke: L.burnt > 0.5 ? "#6d6a66" : col, sw: Math.max(0.6, 1.05 * s) });
        });
        // the ring of light round the waist (front half; a bright dash turning) — dark when off
        { const c = TP(T0, [0, 0, 0]), zc = DEPTH(V, c), b1 = v3.norm(MV(T0.R, [1, 0, 0])), b2 = v3.norm(MV(T0.R, [0, 0, 1])), on = L.ring && L.ring !== LIGHTC.off;
          const pts = []; for (let k = 0; k <= 40; k++) { const a = (k / 40) * 2 * Math.PI, p3 = v3.add(c, v3.add(v3.mul(b1, 8.42 * Math.cos(a)), v3.mul(b2, 8.42 * Math.sin(a)))); pts.push({ a, p: PJ(V, p3), z: DEPTH(V, p3) - zc }); }
          const runs = []; let cur = null; for (const q of pts) { if (q.z >= -0.4) { if (!cur) runs.push((cur = [])); cur.push(q); } else cur = null; }
          const part = { z: zc + 9, cmds: [] }; D.front.push(part);
          for (const R of runs) { if (R.length < 2) continue; const d = "M" + R.map((q) => f1(q.p[0]) + "," + f1(q.p[1])).join("L");
            if (on) part.cmds.push({ d, stroke: L.ring, sw: Math.max(2.4, 4.2 * s), op: 0.42 * (L.ringK ?? 1) }, { d, stroke: SHC.ring, sw: Math.max(1.2, 1.7 * s), op: 0.9 * (L.ringK ?? 1) }, { d, stroke: "#eafcff", sw: Math.max(0.6, 0.8 * s), op: (L.ringK ?? 1) });
            else part.cmds.push({ d, stroke: "#3b4a54", sw: Math.max(0.6, 0.9 * s) }); }
          if (on) { const ph = ((L.ringPh % 1) + 1) % 1 * 2 * Math.PI, dash = pts.filter((q) => { const da = Math.atan2(Math.sin(q.a - ph), Math.cos(q.a - ph)); return Math.abs(da) < 0.45 && q.z >= -0.4; });
            if (dash.length > 1) part.cmds.push({ d: "M" + dash.map((q) => f1(q.p[0]) + "," + f1(q.p[1])).join("L"), stroke: "#ffffff", sw: Math.max(1.2, 1.7 * s), op: 0.95 * (L.ringK ?? 1) }); }
        }
        // speaker puck / gun mount under the belly
        const bp = TP(T0, [0, -3.0, 0]), out = { belly: bp, bellyN: MV(T0.R, [0, -1, 0]), mount: null, spk: null };
        if (L.speaker) { const sp = addMesh(D, mCyl(3.0, 3.0, -4.3, -2.9, 14), T0, { fill: "#24282c", smooth: true, lw: 1.3 }); const n = MV(T0.R, [0, -1, 0]); for (const rr of [2.3, 1.5, 0.7]) circ3(D, sp, TP(T0, [0, -4.35, 0]), n, rr, { fill: "none", stroke: "#4a5058", sw: Math.max(0.4, 0.5 * s) }, 12); out.spk = TP(T0, [0, -4.3, 0]); }
        if (L.armed) { addMesh(D, mCyl(1.7, 1.3, -4.3, -2.9, 10), T0, { fill: "#1f2327", smooth: true, lw: 1.1 }); out.mount = TP(T0, [0, -4.0, 0]); }
        // belly text (seen from below)
        out.bellyText = L.belly && v3.dot(out.bellyN, V.v) > 0.08 ? { c: TP(T0, [0, -3.0, 0]), ex: MV(T0.R, [1, 0, 0]), ez: MV(T0.R, [0, 0, -1]) } : null;
        void belly; void bowl;
        return out;
      }
      // the cheap far drone (a few px across): projected ellipses only
      function glyph(E, st, L, V) {
        const s = st.s, c = PJ(V, [0, 0, 0]), ell = (r, y) => { const q = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * Math.PI; q.push(PJ(V, [r * Math.cos(a), y, r * Math.sin(a)])); } return "M" + q.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z"; };
        let rot = ""; for (const [mx, mz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const q = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * Math.PI; q.push(PJ(V, [mx * 11.4 + 5.4 * Math.cos(a), 1.2, mz * 11.4 + 5.4 * Math.sin(a)])); } rot += "M" + q.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z"; }
        let arms = ""; for (const [mx, mz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const a = PJ(V, [mx * 3, 0, mz * 3]), b = PJ(V, [mx * 11.4, 0.6, mz * 11.4]); arms += `M${f1(a[0])},${f1(a[1])}L${f1(b[0])},${f1(b[1])}`; }
        E.gR.setAttribute("d", rot); E.gR.setAttribute("stroke-width", f2(Math.max(0.5, 0.7 * s))); E.gR.setAttribute("fill", L.still ? "none" : "#f2f7fa"); E.gR.setAttribute("stroke", "#7d8a93");
        E.gA.setAttribute("d", arms); E.gA.setAttribute("stroke-width", f2(Math.max(0.8, 1.5 * s))); E.gA.setAttribute("stroke", L.burnt > 0.5 ? "#3a3a3a" : "#c9d3d9");
        E.gB.setAttribute("d", ell(8.2, 0.3)); E.gB.setAttribute("fill", L.burnt ? shadeHex(L.col, 1 - 0.55 * L.burnt) : "#ffffff"); E.gB.setAttribute("stroke-width", f2(Math.max(0.6, 0.9 * s))); E.gB.setAttribute("stroke", s * 32 < 16 ? "#5d6a73" : INKC);
        const on = L.ring && L.ring !== LIGHTC.off; E.gL.setAttribute("d", ell(8.5, 0)); E.gL.setAttribute("stroke", on ? L.ring : "#3b4a54"); E.gL.setAttribute("stroke-width", f2(Math.max(0.8, 1.5 * s))); E.gL.setAttribute("opacity", on ? f2(0.9 * (L.ringK ?? 1)) : 0.6);
        E.gU.setAttribute("d", ell(4.8, -2.6)); E.gU.setAttribute("stroke-width", f2(Math.max(0.4, 0.5 * s))); E.gU.setAttribute("opacity", s * 32 < 16 ? 0 : 1);
        void c;
      }
      // ---------------------------------------------------------------- the drone's elements
      function makeSp(g, o, id) {
        const S = o._stage, E = { sp: true, g, id: String(id).replace(/[^\w-]/g, "") };
        E.G = el("g", {}, g);
        if (o._sw && o._sw.sw.rise && o._sw.sw.rise.y != null) { const cid = `${E.id}rc`, cp = el("clipPath", { id: cid }, el("defs", {}, g)); el("rect", { x: -20000, y: -20000, width: 40000, height: 20000 + o._sw.sw.rise.y }, cp); E.G.setAttribute("clip-path", `url(#${cid})`); }
        E.smk = el("g", {}, E.G); { const d = el("defs", {}, E.smk); for (const [k, c] of [["b", "#1f1e1e"], ["g", "#6a6e72"]]) { const gr = el("radialGradient", { id: `${E.id}sm${k}` }, d); el("stop", { offset: 0, "stop-color": c, "stop-opacity": 1 }, gr); el("stop", { offset: 0.6, "stop-color": c, "stop-opacity": 0.65 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, gr); } }
        E.smP = Array.from({ length: 18 }, () => el("circle", { opacity: 0 }, E.smk));
        E.cone = el("g", {}, E.G); E.coneP = pthC(E.cone, { fill: SHC.glow, stroke: "none", opacity: 0 }); E.spotP = pthC(E.cone, { fill: SHC.glow, stroke: "#c8f3ff", opacity: 0 }); E.scanP = pthC(E.cone, { stroke: "#e9fbff", opacity: 0 });
        // two halves (a cut) share the draw list; the whole drone uses half 0 unclipped
        E.H = [0, 1].map((k) => { const outer = el("g", {}, E.G), cp = el("clipPath", { id: `${E.id}dh${k}` }, el("defs", {}, outer)), cpp = el("path", { d: "" }, cp), inner = el("g", {}, outer);
          const h = { outer, inner, cpp, GB: el("g", {}, inner), GM: el("g", {}, inner), GF: el("g", {}, inner) }; h.edgeG = pthC(inner, { stroke: "#ffb54a", opacity: 0 }); h.edge = pthC(inner, { stroke: "#fff4d0", opacity: 0 }); return h; });
        E.txt = el("text", { "font-family": "League Gothic, Impact, sans-serif", fill: "#f4f7f9", "text-anchor": "middle", "dominant-baseline": "middle", opacity: 0 }, E.G);
        E.gl = el("g", {}, E.G); E.gR = pthC(E.gl, { stroke: INKC }); E.gA = pthC(E.gl, { stroke: INKC }); E.gB = pthC(E.gl, { stroke: INKC }); E.gU = pthC(E.gl, { fill: "#2e3338", stroke: INKC }); E.gL = pthC(E.gl, {});
        E.gun = el("g", {}, E.G); E.gunB = pthC(E.gun, { fill: "#16191c", stroke: INKC }); E.gunR = pthC(E.gun, { fill: "#2a2f34", stroke: INKC });
        E.fireG = el("g", {}, E.G); E.fo = { type: "fire", x: 0, y: 0, w: 20, h: 26, n: 3, glow: false, at: 0 }; E.fire = OBJ.fire.make(E.fireG, E.fo, `${E.id}fi`);
        E.rings = Array.from({ length: 6 }, () => pthC(E.G, { stroke: "#dff7ff", opacity: 0 }));
        E.decal = pthC(E.G, { stroke: "#2b2a28", opacity: 0 }); E.scorch = el("g", {}, E.G); E.scP = Array.from({ length: 4 }, () => el("ellipse", { fill: "#1e1d1c", opacity: 0 }, E.scorch));
        // effects in front of everything: tracers, the muzzle flash, gun smoke, bits flying off, the hit flash
        E.FX = el("g", {}, S && S.front ? S.front : E.G);
        E.X = fxMake(E.FX, 1);
        E.trO = [0, 1, 2].map(() => pthC(E.FX, { stroke: "#ffb347", opacity: 0 })); E.trI = [0, 1, 2].map(() => pthC(E.FX, { stroke: "#fff6c8", opacity: 0 }));
        E.mfl = pthC(E.FX, { fill: "#ffd25a", stroke: "#f07d1a", opacity: 0 }); E.mco = el("circle", { fill: "#fffbe6", opacity: 0 }, E.FX);
        E.gsm = Array.from({ length: 6 }, () => el("circle", { fill: "#cfcac0", opacity: 0 }, E.FX));
        E.bits = Array.from({ length: 10 }, () => pthC(E.FX, { stroke: INKC, opacity: 0 }));
        E.hfl = pthC(E.FX, { fill: "#fff6d0", stroke: "#ffc23a", opacity: 0 });
        return E;
      }
      const hideAll = (E) => { E.G.setAttribute("opacity", 0); E.FX.setAttribute("opacity", 0); };
      function lightAt(o, t, st) {
        const D = deathOf(o), bf = burnFrom(o);
        if (st.mode === "wreck" || st.mode === "down" || st.mode === "cut") return { c: LIGHTC.off, k: 1 };
        if (st.mode === "fall") { const u = st.u || 0; return { c: Math.sin(t * 37) > 0.2 && u < 0.5 ? LIGHTC.blue : LIGHTC.off, k: 0.8 }; }
        if (bf != null && t >= bf) return { c: Math.sin(t * 29) > -0.1 ? SHC.glow : LIGHTC.off, k: 0.7 };
        let v = stepKC(o.light, t, "blue"); if (v === "flicker") v = Math.sin(t * 31) > 0 ? "blue" : "off";
        const talk = inR(o.talk, t) ? 0.55 + 0.45 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)) : 1;
        void D; return { c: LIGHTC[v] || v, k: talk };
      }
      // the gun's screen angle (deg; 90 = straight down): at the round's target before / while firing, else its rest / `aim` keys / `track`
      function gunAng(o, t, st, S, mount) {
        const rest = o.aim != null ? smK(o.aim, t, 70) : st.v && Math.abs(st.v[0]) > 20 ? (st.v[0] > 0 ? 62 : 118) : 75;
        let best = null, w = 0;
        const R = o._rd || [];
        for (let i = 0; i < R.length; i++) { const r = R[i]; if (t < r.t - 0.45 || t > r.t + 0.35) continue; const k = t < r.t ? smooth(clamp((t - (r.t - 0.45)) / 0.3, 0, 1)) : smooth(clamp(1 - (t - r.t - 0.15) / 0.2, 0, 1)); if (k > w) { w = k; best = r; } }
        let A = rest;
        if (best) { const p = tgPtC(S, best.tg, t); if (p) A = Math.atan2(p[1] - mount[1], p[0] - mount[0]) / D2R; }
        else if (o.track) { const T = o.track, live = t >= (T.from ?? -1e9) && t <= (T.until ?? 1e9); if (live) { const p = tgPtC(S, typeof T === "string" ? { a: T, pt: "head" } : tgSpecC(S, T.actor || T.obj || T.point, T), t); if (p) { A = Math.atan2(p[1] - mount[1], p[0] - mount[0]) / D2R; w = 1; } } }
        const a = ((A % 360) + 360) % 360, cl = a > 200 && a < 340 ? (a < 270 ? 200 : 340) : a; // never up through the body
        if (!w) return rest;
        const diff = ((cl - rest + 540) % 360) - 180; return rest + diff * w;
      }
      // a target spec → { a: actor key, pt, miss } | { obj } | { p }
      function tgSpecC(S, v, o) {
        if (v == null) return null;
        if (typeof v === "string") { if (S.actors[v]) return { a: v, pt: (o && o.pt) || "head" }; if (S.objs.some((q) => q.o.id === v)) return { obj: v }; return null; }
        if (Array.isArray(v)) return { p: v };
        if (v.actor) return { a: v.actor, pt: v.pt || (o && o.pt) || "head", miss: v.miss, hit: v.hit, disarm: v.disarm, sp: v };
        if (v.obj) return { obj: v.obj };
        if (v.point) return { p: v.point };
        return null;
      }
      function tgPtC(S, g, t) {
        if (!g) return null;
        if (g.p) return g.p;
        if (g.a) { const B = S.actors[g.a]; if (B && B.J && B.cur) { const hb = (B.cur.rideS || B.cur.sNow || 1) * (B.spec.height || 1), q = bodyPt(B.J, g.pt || "head"); return [B.cur.x + B.cur.face * q[0] * hb, B.cur.y + q[1] * hb - (g.mi || 0) * hb]; } return null; }
        if (g.obj) { const ob = S.objs.find((q) => q.o.id === g.obj); const O = ob && ob.o; if (O && OBJ[O.type] && OBJ[O.type].pos) { const P = OBJ[O.type].pos(O, Math.min(t, g.until ?? 1e9), S); if (P) return [P.x, P.y]; } }
        return null;
      }
      function drawSp(E, o, t, on, S) {
        if (!on) return hideAll(E);
        const st = spState(o, t, S);
        if (st.M && st.M.gone) return hideAll(E);
        E.G.setAttribute("opacity", st.M ? f2(st.M.fade) : 1); E.FX.setAttribute("opacity", 1);
        o._z = o.z ?? (o._sw ? o._sw.sw.z ?? (o._sw.sw.ground ?? 300) : st.gy ?? o.ground ?? st.y + 400);
        const s = st.s, A0 = rbAngles(S, o, st.x, st.y), el0 = A0.el / D2R, elv = o.el != null ? o.el : st.mode === "wreck" || st.mode === "down" ? Math.max(el0, 22) : o.below ? Math.min(el0, -16) : clamp(Math.max(el0, 20), 20, 42); // seen a little from above (the white shell + the ring read); below: true = from under (the belly)
        const V = view3(A0.az, elv * D2R, s, st.x, st.y), yaw = st.yaw - A0.az / D2R;
        const T0 = TF(MM(MM(RY(yaw * D2R), RX(st.pitch * D2R)), RZ(st.roll * D2R)), [0, 0, 0]);
        const LT = lightAt(o, t, st), bf = burnFrom(o), D = deathOf(o);
        const burning = bf != null && t >= bf, burnt = clamp(o.burnt ?? (st.W && st.W.burnt) ?? (burning ? Math.min(1, (t - Math.max(bf, -5)) / 2.5) * 0.85 : 0), 0, 1);
        const gone = new Set(st.W ? st.W.arms : []); if (D && D.kind === "shot" && t >= D.t) gone.add(hash(String(o.id)) % 4); if (o.armsGone) o.armsGone.forEach((i) => gone.add(i));
        const L = { col: o.color || SHC.fill, burnt, still: st.still, broken: st.mode === "wreck" || st.mode === "down", seed: o.seed ?? o.id, gone, ring: LT.c, ringK: LT.k, ringPh: t * (o.spin ?? 0.55) + (o._sw ? o._sw.ph : 0), armed: !!(o.armed ?? (o._sw && o._sw.sw.armed)), speaker: !!o.speaker, t, slow: st.slow, belly: o.belly };
        E._s = s;
        const px = 32 * s, lod = px < (o.lodPx ?? 26) && st.mode !== "cut";
        // --- body (3-D, or the far glyph)
        const H0 = E.H[0], H1 = E.H[1];
        let geo = null;
        if (lod) { E.gl.setAttribute("opacity", 1); for (const h of E.H) h.outer.setAttribute("opacity", 0); glyph(E, st, L, V); E.txt.setAttribute("opacity", 0); }
        else {
          E.gl.setAttribute("opacity", 0);
          const Dl = DL(V, null); geo = bodyDL(Dl, T0, L);
          if (st.mode === "cut" || (st.mode === "wreck" && st.W && st.W.halves)) {
            // the two halves: one draw list, clipped either side of the blade's line, each falling and turning on its own
            const C = o._cutAuto || {}, ang = (C.ang ?? o.cutAng ?? -8) * D2R, d = [Math.cos(ang), Math.sin(ang)], n = [-d[1], d[0]], c = [st.x, st.y], BIG = 400 * s;
            const wk = st.mode === "wreck", tau = wk ? 99 : t - st.tc, F = o.fall || {}, floor = F.floor ?? o.floor ?? (o.ground ?? Math.min(1060, st.y + 420)), g = 544 * s, H00 = Math.max(10, floor - st.y), dur = F.dur ?? clamp(1.25 * Math.sqrt((2 * H00) / g), 0.5, 3.2);
            for (const [k, h] of [[0, H0], [1, H1]]) {
              const sg = k ? 1 : -1, poly = [[c[0] - d[0] * BIG, c[1] - d[1] * BIG], [c[0] + d[0] * BIG, c[1] + d[1] * BIG], [c[0] + d[0] * BIG + n[0] * sg * BIG, c[1] + d[1] * BIG + n[1] * sg * BIG], [c[0] - d[0] * BIG + n[0] * sg * BIG, c[1] - d[1] * BIG + n[1] * sg * BIG]];
              h.cpp.setAttribute("d", "M" + poly.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z"); h.inner.setAttribute("clip-path", `url(#${E.id}dh${k})`);
              const dk = dur * (k ? 0.92 : 1.06), u = clamp(tau / dk, 0, 1), sep = (3 + 14 * Math.min(1, tau / 0.35)) * s, drift = wk ? sg * 9 * s : (C.dir || 1) * (k ? 34 : 18) * s * u + n[0] * sg * sep;
              const yy = wk ? 0 : (H00 - 4 * s) * Math.pow(u, 1.7) + n[1] * sg * sep * (1 - u), rot = wk ? sg * (k ? 14 : 9) : sg * (360 * (k ? 1 : -1) * Math.pow(u, 0.8) + (k ? 10 : -7) * u), bounce = !wk && tau > dk && tau - dk < 0.25 ? -Math.sin(((tau - dk) / 0.25) * Math.PI) * 5 * s : 0;
              h.outer.setAttribute("transform", `translate(${f1(drift)},${f1(yy + bounce)}) rotate(${f1(rot)},${f1(c[0])},${f1(c[1])})`); h.outer.setAttribute("opacity", 1);
              const hot = clamp(1 - tau / 2.4, 0, 1), eo = [c[0] + n[0] * sg * 0.7 * s, c[1] + n[1] * sg * 0.7 * s], ed = `M${f1(eo[0] - d[0] * 9 * s)},${f1(eo[1] - d[1] * 9 * s)}L${f1(eo[0] + d[0] * 9 * s)},${f1(eo[1] + d[1] * 9 * s)}`;
              h.edge.setAttribute("d", ed); h.edgeG.setAttribute("d", ed); h.edge.setAttribute("stroke-width", f2(1.1 * s)); h.edgeG.setAttribute("stroke-width", f2(3 * s));
              h.edge.setAttribute("stroke", hot > 0.6 ? "#ffffff" : hot > 0.25 ? "#ffd27a" : "#5a3a24"); h.edge.setAttribute("opacity", f2(0.25 + 0.75 * hot)); h.edgeG.setAttribute("opacity", f2(0.55 * hot));
              flushDL(h, Dl);
            }
            E.txt.setAttribute("opacity", 0);
          } else {
            H0.outer.setAttribute("opacity", 1); H0.outer.removeAttribute("transform"); H0.inner.removeAttribute("clip-path"); H0.edge.setAttribute("opacity", 0); H0.edgeG.setAttribute("opacity", 0);
            H1.outer.setAttribute("opacity", 0);
            flushDL(H0, Dl);
            // belly text (seen from below / a wreck belly up)
            if (geo.bellyText && px > 40) { const B = geo.bellyText, c = PJ(V, B.c), ex = PJ(V, v3.add(B.c, B.ex)), ez = PJ(V, v3.add(B.c, B.ez)), a = [(ex[0] - c[0]), (ex[1] - c[1])], b = [(ez[0] - c[0]), (ez[1] - c[1])];
              E.txt.textContent = String(o.belly).split("·").pop().trim(); E.txt.setAttribute("font-size", "1.6"); E.txt.setAttribute("transform", `matrix(${f3(a[0])},${f3(a[1])},${f3(b[0])},${f3(b[1])},${f1(c[0])},${f1(c[1])})`); E.txt.setAttribute("opacity", 0.95); }
            else E.txt.setAttribute("opacity", 0);
          }
        }
        // --- damage decals: cracks + scorch (the shell after a shot / burning / a wreck)
        const dmg = (D && t >= D.t && D.kind !== "cut") || st.mode === "wreck" ? 1 : 0;
        if ((dmg || burnt > 0.2) && !lod && st.mode !== "cut") {
          const r = rng(hash("dcr" + (o.id || "") + (o.seed || 0))); let d = "";
          for (let i = 0; i < 2 + dmg; i++) { let x = st.x + (r() - 0.5) * 10 * s, y = st.y - (0.5 + r() * 2.5) * s; d += `M${f1(x)},${f1(y)}`; for (let j = 0; j < 3; j++) { x += (r() - 0.5) * 5 * s; y += (r() - 0.2) * 2.2 * s; d += `L${f1(x)},${f1(y)}`; } }
          E.decal.setAttribute("d", d); E.decal.setAttribute("stroke-width", f2(Math.max(0.5, 0.5 * s))); E.decal.setAttribute("opacity", 0.85);
          E.scP.forEach((c, i) => { if (i >= Math.round(1 + burnt * 3)) { c.setAttribute("opacity", 0); return; } c.setAttribute("cx", f1(st.x + (r() - 0.5) * 9 * s)); c.setAttribute("cy", f1(st.y - r() * 2 * s)); c.setAttribute("rx", f1((1.5 + 2 * r()) * s)); c.setAttribute("ry", f1((0.8 + r()) * s)); c.setAttribute("opacity", f2(0.25 + 0.35 * burnt)); });
        } else { E.decal.setAttribute("opacity", 0); E.scP.forEach((c) => c.setAttribute("opacity", 0)); }
        // --- the gun under the belly (2-D, aims in screen space)
        if (L.armed && st.mode !== "cut") {
          const mt = geo && geo.mount ? PJ(V, geo.mount) : [st.x, st.y + 3.6 * s], ang = st.mode === "fly" ? gunAng(o, t, st, S, mt) : 100 + 40 * Math.sin(t * 3), a = ang * D2R, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
          const gl = (lod ? 7 : 8.5) * s, gw = Math.max(1.2, 1.25 * s), q = (u, v) => [mt[0] + d[0] * u + n[0] * v, mt[1] + d[1] * u + n[1] * v];
          const bar = [q(1.6 * s, -gw / 2), q(gl, -gw / 2), q(gl, gw / 2), q(1.6 * s, gw / 2)], rc = [q(-1.8 * s, -1.4 * s), q(2.8 * s, -1.4 * s), q(2.8 * s, 1.4 * s), q(-1.8 * s, 1.4 * s)];
          E.gunB.setAttribute("d", "M" + bar.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z"); E.gunR.setAttribute("d", "M" + rc.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z");
          E.gunB.setAttribute("stroke-width", f2(Math.max(0.5, 0.45 * s))); E.gunR.setAttribute("stroke-width", f2(Math.max(0.5, 0.55 * s))); E.gun.setAttribute("opacity", 1);
          E._muz = q(gl + 0.4 * s, 0); E._mdir = d;
        } else { E.gun.setAttribute("opacity", 0); E._muz = null; }
        // --- searching cone of light on the ground
        drawSweep(E, o, t, st, S);
        // --- speaker pulses (a voice: uneven rings out of the grille)
        { const talking = inR(o.talk, t) && st.mode === "fly", c = geo && geo.spk ? PJ(V, geo.spk) : [st.x, st.y + 4 * s];
          E.rings.forEach((p, i) => { if (!talking) { p.setAttribute("opacity", 0); return; } const per = 0.62, age = ((t + i * per / 3) % per) / per, amp = 0.5 + 0.5 * Math.abs(Math.sin(t * 6.1 + i)), sd = i % 2 ? 1 : -1, rr = Math.max(7, (6 + 16 * age) * s);
            const a0 = 20 * D2R, a1 = 80 * D2R; p.setAttribute("d", `M${f1(c[0] + sd * rr * Math.cos(a0))},${f1(c[1] + rr * Math.sin(a0))} A${f1(rr)},${f1(rr)} 0 0 ${sd > 0 ? 1 : 0} ${f1(c[0] + sd * rr * Math.cos(a1))},${f1(c[1] + rr * Math.sin(a1))}`);
            p.setAttribute("stroke-width", f2(Math.max(1.3, 1.1 * s))); p.setAttribute("opacity", f3(0.85 * (1 - age) * amp)); }); }
        // --- fire on the shell + black smoke trail (burning)
        const fireOn = burning && st.mode !== "cut" ? 1 : st.mode === "cut" && burning ? 1 : 0;
        if (fireOn) { const k = Math.min(1, (t - Math.max(bf, -5)) / 0.6), down = st.mode === "down" || st.mode === "wreck" ? (o.fire === false ? 0 : 0.7) : 1;
          E.fo.x = st.x; E.fo.y = st.y + 1.5 * s; E.fo.w = 15 * s * (st.mode === "fall" ? 1.15 : 1); E.fo.h = 19 * s * k * down; E.fo.at = Math.max(bf, -5); E.fo.n = 3;
          OBJ.fire.draw(E.fire, E.fo, t, down > 0); }
        else OBJ.fire.draw(E.fire, E.fo, t, false);
        drawSmoke(E, o, t, st, S, burning, bf);
        // --- rounds the drone fires: muzzle flash, tracers to the target, gun smoke
        drawRounds(E, o, t, S);
        // --- hit sparks, the shot burst, landing dust, bits flying off
        drawHits(E, o, t, st, S);
      }
      function drawSweep(E, o, t, st, S) {
        const W = o.sweep; if (!W || st.mode !== "fly") { E.cone.setAttribute("opacity", 0); return; }
        const C = W === true ? {} : W; if (C.on && !inR(C.on, t)) { E.cone.setAttribute("opacity", 0); return; }
        const s = st.s, floor = C.floor ?? o.ground ?? Math.min(1070, st.y + 300), H0 = Math.max(30, floor - st.y), amp = (C.amp ?? 26) * D2R, wid = (C.width ?? 15) * D2R;
        let a = amp * Math.sin(t * 2 * Math.PI * (C.rate ?? 0.22) + (C.phase ?? 0));
        for (const h of C.hold || []) { const [t0, t1, hx] = h, k = smooth(clamp((t - t0) / 0.5, 0, 1)) * smooth(clamp((t1 - t) / 0.5, 0, 1)); if (k > 0) { const ah = Math.atan2(hx - st.x, H0); a = lerp(a, ah, k); } }
        const cx = st.x + Math.tan(a) * H0, rx = Math.max(20 * s, Math.tan(wid) * H0 / Math.cos(a)), ry = rx * (C.flat ?? 0.26), top = [st.x, st.y + 3.5 * s];
        E.coneP.setAttribute("d", `M${f1(top[0] - 1.6 * s)},${f1(top[1])}L${f1(cx - rx)},${f1(floor)}A${f1(rx)},${f1(ry)} 0 0 0 ${f1(cx + rx)},${f1(floor)}L${f1(top[0] + 1.6 * s)},${f1(top[1])}Z`); E.coneP.setAttribute("opacity", f2(C.alpha ?? 0.13));
        E.spotP.setAttribute("d", `M${f1(cx - rx)},${f1(floor)}A${f1(rx)},${f1(ry)} 0 1 0 ${f1(cx + rx)},${f1(floor)}A${f1(rx)},${f1(ry)} 0 1 0 ${f1(cx - rx)},${f1(floor)}Z`); E.spotP.setAttribute("opacity", f2((C.alpha ?? 0.13) * 1.6)); E.spotP.setAttribute("stroke-width", f2(Math.max(0.8, 0.8 * s)));
        const sl = ((t * 1.7) % 1) * 2 - 1; E.scanP.setAttribute("d", `M${f1(cx + sl * rx * 0.95)},${f1(floor - ry * Math.sqrt(Math.max(0, 1 - sl * sl)) * 0.95)}L${f1(cx + sl * rx * 0.95)},${f1(floor + ry * Math.sqrt(Math.max(0, 1 - sl * sl)) * 0.95)}`); E.scanP.setAttribute("stroke-width", f2(Math.max(0.8, 0.9 * s))); E.scanP.setAttribute("opacity", 0.7);
        E.cone.setAttribute("opacity", 1);
      }
      function drawSmoke(E, o, t, st, S, burning, bf) {
        // puffs born on a fixed grid of times (seek-safe) at the drone's position then, rising and swelling: black while burning, grey after a shot
        const D = deathOf(o), from = burning ? Math.max(bf, -5) : D && D.kind === "shot" ? D.t : D && D.kind === "cut" ? D.t : o.wreck && o.smoke ? -5 : null; // a smoking wreck: grey wisps
        if (from == null || t < from) { E.smP.forEach((c) => c.setAttribute("opacity", 0)); return; }
        const dt = 0.075, n = E.smP.length, i0 = Math.floor(t / dt), dark = `url(#${E.id}sm${burning ? "b" : "g"})`;
        E.smP.forEach((c, j) => {
          const tb = (i0 - j) * dt, age = t - tb; if (tb < from || age > n * dt) { c.setAttribute("opacity", 0); return; }
          const P = spState(o, tb, S), u = age / (n * dt), life = st.mode === "down" || st.mode === "wreck" ? 0.6 : 1;
          if (P.M && P.M.gone) { c.setAttribute("opacity", 0); return; }
          c.setAttribute("cx", f1(P.x + Math.sin(tb * 7) * 3 * P.s + 10 * P.s * u)); c.setAttribute("cy", f1(P.y - 6 * P.s - 34 * P.s * u)); c.setAttribute("r", f1((4 + 12 * u) * P.s * (burning ? 1.25 : 0.85)));
          c.setAttribute("fill", dark); c.setAttribute("opacity", f3((burning ? 0.75 : 0.5) * (1 - u) * Math.min(1, age * 8) * life));
        });
      }
      function drawRounds(E, o, t, S) {
        const R = o._rd || []; let last = -1; for (let i = 0; i < R.length; i++) if (R[i].t <= t) last = i;
        const age = last >= 0 ? t - R[last].t : 99, m = E._muz, d = E._mdir;
        if (m && age < 0.06) { const sz = (E._s || 1.6) * 0.95, r = rng(hash("dmf" + last)); let p = ""; for (let i = 0; i < 14; i++) { const th = (i / 14) * 6.283, fw = Math.max(0, Math.cos(th)), L = (i % 2 ? 1.6 : 3 + 6 * fw * fw + 2 * r()) * sz; const lx = Math.cos(th) * L, ly = Math.sin(th) * L * 0.6; p += (i ? "L" : "M") + f1(m[0] + lx * d[0] - ly * d[1]) + "," + f1(m[1] + lx * d[1] + ly * d[0]); }
          E.mfl.setAttribute("d", p + "Z"); E.mfl.setAttribute("stroke-width", f2(Math.max(0.6, 0.5 * sz))); E.mfl.setAttribute("opacity", 1); E.mco.setAttribute("cx", f1(m[0] + d[0] * 2 * sz)); E.mco.setAttribute("cy", f1(m[1] + d[1] * 2 * sz)); E.mco.setAttribute("r", f1(1.8 * sz)); E.mco.setAttribute("opacity", 1); }
        else { E.mfl.setAttribute("opacity", 0); E.mco.setAttribute("opacity", 0); }
        // tracers of the last three rounds: from where the muzzle was to the target's live point, stopping there
        for (let j = 0; j < 3; j++) { const i = last - j, x = E.trO[j], y = E.trI[j]; if (i < 0 || !m) { x.setAttribute("opacity", 0); y.setAttribute("opacity", 0); continue; }
          const r = R[i], sa = t - r.t; if (sa > 0.14 || o.tracer === false) { x.setAttribute("opacity", 0); y.setAttribute("opacity", 0); continue; }
          let tp = tgPtC(S, r.tg, t); if (!tp) tp = [m[0] + d[0] * 1600, m[1] + d[1] * 1600]; if (r.tg && r.tg.mi && r.tg.a) tp = [tp[0] + (r.tg.mx || 0), tp[1]];
          const dx = tp[0] - m[0], dy = tp[1] - m[1], Lt = Math.hypot(dx, dy) || 1, dv = [dx / Lt, dy / Lt], head = Math.min(Lt * (r.tg && r.tg.mi ? 1.35 : 1), 20 + sa * 5200), tail = Math.max(0, head - 160);
          const dd = `M${f1(m[0] + dv[0] * tail)},${f1(m[1] + dv[1] * tail)}L${f1(m[0] + dv[0] * head)},${f1(m[1] + dv[1] * head)}`; x.setAttribute("d", dd); y.setAttribute("d", dd);
          x.setAttribute("stroke-width", f2(2.6)); y.setAttribute("stroke-width", f2(1.1)); x.setAttribute("opacity", 0.85); y.setAttribute("opacity", 1); }
        E.gsm.forEach((c, j) => { const i = last - j, sa = i >= 0 ? t - R[i].t : 99; if (!m || sa > 1.0) { c.setAttribute("opacity", 0); return; } const u = sa / 1.0;
          c.setAttribute("cx", f1(m[0] + d[0] * 6 * u)); c.setAttribute("cy", f1(m[1] + d[1] * 6 * u - 14 * u)); c.setAttribute("r", f1(2 + 6 * u)); c.setAttribute("opacity", f3(0.28 * (1 - u))); });
      }
      function drawHits(E, o, t, st, S) {
        const ev = [], D = deathOf(o), s = st.s;
        for (const ht of o._hits || []) if (t >= ht && t - ht < 0.6) { const P = spState(o, ht, S); ev.push({ t: ht, x: P.x, y: P.y, k: s / 2.2, n: 8, seed: (o.id || "d") + "h" + ht, kind: "spark" }); }
        if (D && t >= D.t) {
          const P = spState(o, D.t - 1e-4, S);
          if (t - D.t < 0.7) ev.push({ t: D.t, x: P.x, y: P.y, k: s / 1.6, n: 14, seed: (o.id || "d") + "d", kind: "spark", ...(D.kind === "cut" ? { spread: [-200, 20] } : {}) });
          if (D.kind !== "cut") { const F = fallPlan(o, S); if (F && t >= F.t0 + F.dur && t - F.t0 - F.dur < 1.2) { ev.push({ t: F.t0 + F.dur, x: F.x1, y: F.floor, k: s / 1.6, n: 6, seed: (o.id || "d") + "ld", kind: "dust", spread: [-170, -10] }); ev.push({ t: F.t0 + F.dur, x: F.x1, y: F.floor - 3 * s, k: s / 2, n: 7, seed: (o.id || "d") + "ls", kind: "spark" }); } }
        }
        fxBits(E.X, t, ev);
        // the shot: a flash, an arm with its rotor and white shards flying off (they land on the floor)
        if (D && D.kind !== "tumble" && t >= D.t) {
          const age = t - D.t, P0 = spState(o, D.t - 1e-4, S), c = [P0.x, P0.y], floor = (fallPlan(o, S) || {}).floor ?? o.floor ?? Math.min(1060, c[1] + 420), r = rng(hash("dbits" + (o.id || "d")));
          if (age < 0.1 && D.kind === "shot") { let p = ""; for (let i = 0; i < 16; i++) { const th = (i / 16) * 6.283, L = (i % 2 ? 4 : 11 + 4 * r()) * s * (1 + age * 5); p += (i ? "L" : "M") + f1(c[0] + Math.cos(th) * L) + "," + f1(c[1] + Math.sin(th) * L); } E.hfl.setAttribute("d", p + "Z"); E.hfl.setAttribute("stroke-width", f2(Math.max(0.8, 0.8 * s))); E.hfl.setAttribute("opacity", 1); }
          else E.hfl.setAttribute("opacity", 0);
          E.bits.forEach((b, i) => {
            if (D.kind === "cut" && i < 1) { b.setAttribute("opacity", 0); return; }
            const big = i === 0, vx0 = (r() - 0.5) * 300 * s / 2, vy0 = -(60 + 150 * r()) * s / 2, g2 = 540 * s / 2, sz = (big ? 5 : 1.2 + 1.8 * r()) * s, sp = (r() - 0.5) * 1300;
            const tl = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * g2 * Math.max(1, floor - c[1]))) / g2, T = Math.min(age, tl), x = c[0] + vx0 * T, y = Math.min(floor, c[1] + vy0 * T + 0.5 * g2 * T * T), an = sp * T;
            if (big) b.setAttribute("d", `M${f1(-sz)},${f1(-0.5 * s)}L${f1(sz * 0.4)},${f1(-0.5 * s)}A${f1(sz * 0.6)},${f1(sz * 0.2)} 0 1,1 ${f1(sz * 0.4)},${f1(0.5 * s)}L${f1(-sz)},${f1(0.5 * s)}Z`);
            else { const k = 3 + (i % 2); let d = ""; for (let j = 0; j < k; j++) { const a = (j / k) * 6.283 + i, L = sz * (0.6 + 0.5 * ((i * 7 + j * 3) % 5) / 5); d += (j ? "L" : "M") + f1(Math.cos(a) * L) + "," + f1(Math.sin(a) * L); } b.setAttribute("d", d + "Z"); }
            b.setAttribute("fill", i % 4 === 3 ? "#2e3338" : o.color || SHC.fill); b.setAttribute("stroke-width", f2(Math.max(0.5, 0.5 * s)));
            b.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(an)})`); b.setAttribute("opacity", y > 1100 ? 0 : 1);
          });
        } else { E.hfl.setAttribute("opacity", 0); E.bits.forEach((b) => b.setAttribute("opacity", 0)); }
      }
      // ---------------------------------------------------------------- OBJ.drone: the sp01 model beside the old one (untouched)
      {
        const d0 = OBJ.drone;
        OBJ.drone = {
          ...d0,
          make: (g, o, id) => (isSp(o) ? makeSp(g, o, id) : d0.make(g, o, id)),
          draw: (E, o, t, on, S) => (E && E.sp ? drawSp(E, o, t, on, S) : d0.draw(E, o, t, on, S)),
          pos: (o, t, S) => { if (!isSp(o)) return d0.pos(o, t, S); const st = spState(o, t, S); return { x: st.x, y: st.y, s: st.s, gy: st.gy ?? o.ground ?? null }; },
        };
      }
      // ---------------------------------------------------------------- OBJ.drone_swarm (the container: a soft humming haze round the cloud)
      OBJ.drone_swarm = {
        make: (g, o, id) => { const E = { g }; const d = el("defs", {}, g), gr = el("radialGradient", { id: `${String(id).replace(/[^\w-]/g, "")}hz` }, d); el("stop", { offset: 0, "stop-color": "#ffffff", "stop-opacity": 0.8 }, gr); el("stop", { offset: 1, "stop-color": "#dff4ff", "stop-opacity": 0 }, gr);
          E.hz = el("ellipse", { fill: `url(#${String(id).replace(/[^\w-]/g, "")}hz)`, opacity: 0 }, g); return E; },
        draw: (E, o, t, on, S) => {
          if (!on || o.haze === false) { E.hz.setAttribute("opacity", 0); return; }
          const lagM = (o._lagMean ?? 0.6), L = leaderAt(o, t - lagM, S), sp = Array.isArray(o.spread) ? o.spread : [o.spread ?? 150, (o.spread ?? 150) * 0.45];
          let k = 1; if (o.into && o.into.point) { const d = Math.hypot(L[0] - o.into.point[0], L[1] - o.into.point[1]); k = clamp(d / (o.into.r ?? 320), 0.15, 1); const tEnd = (o.into.at ?? (o.path ? (o.path.at || 0) + (o.path.dur || 3) : 1e9)) + (o._lagMax ?? 1); if (t > tEnd) k = 0; }
          if (o.rise && o.rise.y != null && L[1] > o.rise.y + sp[1]) k = 0;
          E.hz.setAttribute("cx", f1(L[0])); E.hz.setAttribute("cy", f1(L[1])); E.hz.setAttribute("rx", f1(sp[0] * 1.45 * k + 1)); E.hz.setAttribute("ry", f1(sp[1] * 1.6 * k + 1)); E.hz.setAttribute("opacity", f2((o.haze ?? 0.5) * k * (0.85 + 0.15 * Math.sin(t * 9))));
        },
      };
      OBJ.drone_wrecks = { make: (g) => ({ g }), draw: () => {} };
      // ---------------------------------------------------------------- OBJ.drone_belly — the close insert: the wreck lying belly up, the stencil legible
      // { x, y (centre, screen px), w (px across the rotor guards, 980), rot? (deg, -8), text?: [line1, line2] | "a · b", burnt? (0.35),
      //   cracked? (true), smoke? (true), gun? (true), broken?: [arm indices] ([1]), at?, until? } — drawn flat, seen from straight above
      OBJ.drone_belly = {
        make: (g, o, id) => {
          const E = { G: el("g", {}, g) }, G = E.G, w = o.w ?? 980, k = w / 100, br = new Set(o.broken ?? [1]), r = rng(hash("belly" + (o.seed ?? 3)));
          const P = (d, a) => pthC(G, { d, ...a });
          // shadow
          el("ellipse", { cx: 0, cy: 4 * k, rx: 47 * k, ry: 44 * k, fill: "#000", opacity: 0.28 }, G);
          // arms + rotor guards (one snapped: the arm bent, the guard cracked open)
          [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([mx, my], i) => {
            const hx = mx * 31 * k, hy = my * 31 * k, b = br.has(i);
            const ex = b ? hx * 0.8 + my * 6 * k : hx, ey = b ? hy * 0.8 - mx * 4 * k : hy;
            P(`M${f1(mx * 12 * k)},${f1(my * 12 * k)}L${f1(ex)},${f1(ey)}`, { stroke: INKC, "stroke-width": f2(6.4 * k) }); P(`M${f1(mx * 12 * k)},${f1(my * 12 * k)}L${f1(ex)},${f1(ey)}`, { stroke: SHC.fill, "stroke-width": f2(4.2 * k) });
            const rr = 15.5 * k;
            if (!b) { el("circle", { cx: f1(ex), cy: f1(ey), r: f1(rr), fill: "#dfe6ea", "fill-opacity": 0.35, stroke: INKC, "stroke-width": f2(2.4 * k) }, G); el("circle", { cx: f1(ex), cy: f1(ey), r: f1(rr), fill: "none", stroke: SHC.fill, "stroke-width": f2(1.2 * k) }, G);
              const a = r() * 3; P(`M${f1(ex - Math.cos(a) * 13 * k)},${f1(ey - Math.sin(a) * 13 * k)}L${f1(ex + Math.cos(a) * 13 * k)},${f1(ey + Math.sin(a) * 13 * k)}`, { stroke: INKC, "stroke-width": f2(2.6 * k) }); }
            else { const arc = `M${f1(ex + rr * Math.cos(-1.1))},${f1(ey + rr * Math.sin(-1.1))}A${f1(rr)},${f1(rr)} 0 1,1 ${f1(ex + rr * Math.cos(2.0))},${f1(ey + rr * Math.sin(2.0))}`; P(arc, { stroke: INKC, "stroke-width": f2(2.4 * k) }); P(arc, { stroke: SHC.fill, "stroke-width": f2(1.1 * k) }); P(`M${f1(ex - 6 * k)},${f1(ey + 2 * k)}L${f1(ex + 7 * k)},${f1(ey - 3 * k)}`, { stroke: INKC, "stroke-width": f2(2.2 * k) }); }
            el("circle", { cx: f1(ex), cy: f1(ey), r: f1(4 * k), fill: "#2e3338", stroke: INKC, "stroke-width": f2(1.4 * k) }, G);
          });
          // the shell rim, the dead light ring, the belly bowl
          el("circle", { cx: 0, cy: 0, r: f1(27 * k), fill: SHC.fill, stroke: INKC, "stroke-width": f2(2.6 * k) }, G);
          el("circle", { cx: 0, cy: 0, r: f1(25.2 * k), fill: "none", stroke: "#4e6b7b", "stroke-width": f2(1.5 * k) }, G);
          el("circle", { cx: 0, cy: 0, r: f1(22.6 * k), fill: "#e3e9ed", stroke: "#9aa6ae", "stroke-width": f2(0.8 * k) }, G);
          // the graphite belly plate with the stencil
          P(`M${f1(-20 * k)},${f1(-8 * k)}Q${f1(-20 * k)},${f1(-10.5 * k)} ${f1(-17.5 * k)},${f1(-10.5 * k)}L${f1(17.5 * k)},${f1(-10.5 * k)}Q${f1(20 * k)},${f1(-10.5 * k)} ${f1(20 * k)},${f1(-8 * k)}L${f1(20 * k)},${f1(8 * k)}Q${f1(20 * k)},${f1(10.5 * k)} ${f1(17.5 * k)},${f1(10.5 * k)}L${f1(-17.5 * k)},${f1(10.5 * k)}Q${f1(-20 * k)},${f1(10.5 * k)} ${f1(-20 * k)},${f1(8 * k)}Z`, { fill: "#2e3338", stroke: INKC, "stroke-width": f2(1.6 * k) });
          for (const [x, y] of [[-18.3, -8.8], [18.3, -8.8], [-18.3, 8.8], [18.3, 8.8]]) el("circle", { cx: f1(x * k), cy: f1(y * k), r: f1(0.7 * k), fill: "#7d868d" }, G);
          const lines = Array.isArray(o.text) ? o.text : String(o.text ?? "NORTHGATE AERIAL WORKS · UNIT 0114").split("·").map((q) => q.trim());
          lines.forEach((ln, i) => { const tx = el("text", { x: 0, y: f1((lines.length === 1 ? 0 : i === 0 ? -3.6 : 4.4) * k), "font-family": "League Gothic, Impact, sans-serif", "font-size": f1((i === 0 ? 4.6 : 7.2) * k), textLength: f1((i === 0 ? 34 : Math.min(30, ln.length * 3.3)) * k), lengthAdjust: "spacingAndGlyphs", fill: "#f2f5f7", "text-anchor": "middle", "dominant-baseline": "middle" }, G); tx.textContent = ln; });
          // the gun stub (a short black gun under the belly, now pointing at nothing)
          if (o.gun !== false) { P(`M0,${f1(15 * k)}L${f1(13 * k)},${f1(29 * k)}`, { stroke: INKC, "stroke-width": f2(4.4 * k) }); P(`M0,${f1(15 * k)}L${f1(13 * k)},${f1(29 * k)}`, { stroke: "#1b1e21", "stroke-width": f2(2.6 * k) }); el("circle", { cx: 0, cy: f1(15 * k), r: f1(3.4 * k), fill: "#1f2327", stroke: INKC, "stroke-width": f2(1.2 * k) }, G); }
          // scorch + cracks (never across the letters)
          const bt = o.burnt ?? 0.35;
          for (let i = 0; i < 5; i++) { const a = r() * 6.283, d = (18 + 6 * r()) * k; el("ellipse", { cx: f1(Math.cos(a) * d), cy: f1(Math.sin(a) * d), rx: f1((4 + 5 * r()) * k), ry: f1((2.5 + 3 * r()) * k), fill: "#1e1d1c", opacity: f2(0.35 * bt + 0.15), transform: `rotate(${f1(a / D2R)},${f1(Math.cos(a) * d)},${f1(Math.sin(a) * d)})` }, G); }
          if (o.cracked !== false) { let d = ""; for (let i = 0; i < 4; i++) { const a = r() * 6.283; let x = Math.cos(a) * 24 * k, y = Math.sin(a) * 24 * k; d += `M${f1(x)},${f1(y)}`; for (let j = 0; j < 3; j++) { x -= Math.cos(a) * (1.6 + r() * 1.5) * k + (r() - 0.5) * 2 * k; y -= Math.sin(a) * (1.6 + r() * 1.5) * k + (r() - 0.5) * 2 * k; d += `L${f1(x)},${f1(y)}`; } } P(d, { stroke: INKC, "stroke-width": f2(0.9 * k) }); }
          E.sm = o.smoke === false ? [] : [0, 1, 2, 3].map(() => el("circle", { fill: "#6a6b6c", opacity: 0 }, g));
          return E;
        },
        draw: (E, o, t, on) => {
          const w = o.w ?? 980, k = w / 100;
          E.G.setAttribute("transform", `translate(${f1(o.x ?? 960)},${f1(o.y ?? 560)}) rotate(${f1(o.rot ?? -8)})`); E.G.setAttribute("opacity", on ? 1 : 0);
          E.sm.forEach((c, i) => { if (!on) { c.setAttribute("opacity", 0); return; } const u = ((t / 3 + i / 4) % 1 + 1) % 1; c.setAttribute("cx", f1((o.x ?? 960) - 30 * k + 8 * k * Math.sin(u * 4 + i))); c.setAttribute("cy", f1((o.y ?? 560) - 22 * k - 40 * k * u)); c.setAttribute("r", f1((4 + 12 * u) * k)); c.setAttribute("opacity", f2(0.3 * (1 - u) * Math.min(1, u * 5))); });
        },
      };
      // ---------------------------------------------------------------- mount (before every kit)
      const keyOfC = (a) => a.key;
      function propAtC(A, T) { let p = A.prop || null; for (const q of A.do || []) { if (q.t > T + 1e-6) break; if (q.prop !== undefined) p = q.prop; } return p; }
      const isBotC = (A) => !!(A && A.spec && (A.spec.body || []).some((b) => b && b.type === "security_robot"));
      const isMachine = (A) => !!(A && A.spec && (A.spec.body || []).some((b) => b && (b.type === "machine_shell" || b.type === "security_robot")));
      let addN = 0;
      const addObjC = (S, o, sortable, layer) => { o._stage = S; const g = el("g", {}, layer === "front" ? S.front : sortable ? null : S.back); S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}sc${addN++}`), sortable }); return o; };
      const FALL_C = { side: ["spin", "fold", "back", "crumple", "knees"], back: ["fold", "spin", "crumple", "back", "knees"], down: ["crumple", "knees", "fold", "spin", "back"], thrust: ["back", "knees", "fold", "spin", "crumple"], up: ["back", "spin", "fold", "crumple", "knees"] };
      function preC(S) {
        const st = S.shot.stage || {};
        const hasCleave = S.list.some((A) => (A.do || []).some((q) => q.strike && Array.isArray(q.strike.cleave) && q.strike.cleave.length));
        const drones = () => S.objs.filter((ob) => ob.o.type === "drone" && !ob.o._parent).map((ob) => ob.o);
        if (!hasCleave && !S.objs.some((ob) => ob.o.type === "drone_swarm" || ob.o.type === "drone_wrecks" || (ob.o.type === "drone" && (isSp(ob.o) || ob.o.id)))) return;
        // 1) containers → drones (swarm members, scattered wrecks): each its own object, sorted with the actors
        for (const ob of S.objs.slice()) {
          const o = ob.o;
          if (o.type === "drone_swarm" && !o._done) {
            HID(o, "_done", true);
            const n = o.n ?? 60, r = rng(hash("swarm" + (o.seed ?? o.id ?? 1))), gap = o.gap ?? 0.028, lag0 = o.lag ?? 0.15, sc = o.depth || [0.72, 1.12], memb = [];
            for (let i = 0; i < n; i++) {
              const rank = i, rr = Math.sqrt(r()), lag = lag0 + rank * gap * (0.6 + 0.8 * r()), M = { sw: o, i, lag, rr, ph: r() * 6.283, dir: r() < 0.5 ? -1 : 1, sc: lerp(sc[0], sc[1], r()) };
              const ov = (o.members || {})[String(i + 1)] || {};
              memb.push({ type: "drone", model: "sp01", id: `${o.id || "sw"}${i + 1}`, armed: o.armed, light: o.light, burn: o.burn, lodPx: o.lodPx, yaw: Math.round(r() * 360), ...ov, _swi: M });
            }
            HID(o, "_lagMean", lag0 + (n * gap) / 2); HID(o, "_lagMax", lag0 + n * gap * 1.4);
            ob.sortable = false;
            memb.forEach((m) => { const M = m._swi; delete m._swi; HID(m, "_sw", M); addObjC(S, m, o.layer !== "back" && !o.front, o.layer === "back" ? "back" : o.front ? "front" : null); });
          }
          if (o.type === "drone_wrecks" && !o._done) {
            HID(o, "_done", true);
            const r = rng(hash("dwrecks" + (o.seed ?? o.id ?? 1))), out = [], vars = Array.isArray(o.variants) && o.variants.length ? o.variants : WRECK_C.map((_, i) => i);
            const one = (x, y, i) => ({ type: "drone", model: "sp01", wreck: true, id: `${o.id || "dw"}${i + 1}`, x, y, variant: vars[Math.floor(r() * vars.length)], yaw: Math.round(r() * 360), face: r() < 0.5 ? -1 : 1, burnt: r() < (o.burnt ?? 0.85) ? 0.6 + 0.4 * r() : 0, burn: r() < (o.fire ?? 0.12) ? true : undefined, smoke: r() < (o.smoke ?? 0.3), size: (o.size ?? 1) * (0.85 + 0.3 * r()), seed: Math.floor(r() * 1e6) });
            if (Array.isArray(o.rows)) for (const R of o.rows) { const nn = R.n || 6, g2 = (R.x1 - R.x0) / Math.max(1, nn); for (let i = 0; i < nn; i++) out.push(one(R.x0 + g2 * (i + 0.2 + 0.6 * r()), R.y + (r() - 0.5) * (R.jitter ?? 14), out.length)); }
            else if (Array.isArray(o.area)) { const [x0, y0, x1, y1] = o.area, nn = o.n || 12, pts = []; for (let i = 0, tries = 0; i < nn && tries < nn * 40; tries++) { const x = x0 + (x1 - x0) * r(), y = y0 + (y1 - y0) * r(), k = scaleAt(S.plate, y, x) * (o.size ?? 1); if (pts.some(([px, py]) => Math.abs(px - x) < 26 * k && Math.abs(py - y) < 8 * k)) continue; pts.push([x, y]); out.push(one(x, y, i)); i++; } }
            out.forEach((w) => addObjC(S, w, true, null));
          }
        }
        // 2) every sp01 drone: smoke on wrecks, the scale for its effects
        const DR = drones(), byId = new Map(DR.filter((o) => o.id).map((o) => [o.id, o]));
        const dPos = (o, T) => OBJ.drone.pos(o, T, S);
        // 3) hero gunfire at a drone: rounds at its live point, sparks + a jolt on each, it dies at the last round of its first run
        for (const ob of S.objs) {
          const o = ob.o; if (o.type !== "gunfire" || !o.actor || (o.target == null && !o.targets && !o._spOrig)) continue;
          const src = o._spOrig || { target: o.target, targets: o.targets }, ts = shotTimes(o), list = src.targets || []; let cur = src.target ?? null, any = false;
          const tg = ts.map((T, i) => { if (list[i] != null) cur = list[i]; return cur; });
          if (!tg.some((g) => typeof g === "string" && byId.has(g) && !S.actors[g])) continue;
          const A = S.actors[o.actor], pts = tg.map((g, i) => { if (typeof g === "string" && byId.has(g) && !S.actors[g]) { any = true; const P = dPos(byId.get(g), ts[i] + 0.04); return [Math.round(P.x), Math.round(P.y)]; } return g; });
          if (!any) continue;
          if (!o._spOrig) HID(o, "_spOrig", src); o.targets = pts; o.target = pts[0];
          const runs = new Map();
          tg.forEach((g, i) => { if (!(typeof g === "string" && byId.has(g))) return; const D = byId.get(g); if (!runs.has(g)) runs.set(g, []); const R = runs.get(g); if (!R.length || i - R[R.length - 1].i === 1) R.push({ i, t: ts[i] }); else R.done = true; });
          for (const [g, R] of runs) {
            const D = byId.get(g), ax = A ? posBefore(A, R[0].t)[0] : 960, fly = (T) => Math.max(0.02, Math.hypot(dPos(D, T).x - ax, 300) / 5200);
            const hits = R.map((q) => q.t + fly(q.t)), kill = o.kill !== false;
            if (isSp(D)) { if (kill && D.shot == null && D._shotAuto == null && D.cut == null) { HID(D, "_shotAuto", hits[hits.length - 1]); HID(D, "_hits", [...(D._hits || []), ...hits.slice(0, -1)]); } else HID(D, "_hits", [...(D._hits || []), ...hits]); HID(D, "_dth", undefined); HID(D, "_fp", null); }
            else if (kill && D.burst == null) D._burstAuto = hits[hits.length - 1];
          }
        }
        // 4) a blade strike at a drone: it is cut in two at the contact (the cut along the blade); `pose: "auto"` → the cut for its height
        for (const A of S.list) { if (!(A.do || []).some((q) => q.strike && typeof q.strike.target === "string" && !S.actors[q.strike.target] && byId.has(q.strike.target))) continue;
          const add = []; A.do = A.do.map((q0) => { const K = q0.strike; if (!K || typeof K.target !== "string" || S.actors[K.target] || !byId.has(K.target)) return q0; const q = { ...q0 };
          const D = byId.get(K.target), T = q.t, P = dPos(D, T), [ax, ay] = posBefore(A, T), hs = (A.s || scaleAt(S.plate, ay, ax)) * (A.spec.height || 1), f = Math.sign(P.x - ax) || 1;
          if (!K.pose || K.pose === "auto") { const h = (ay - P.y) / hs, C = h > 122 ? ["sword_cut_rise", "sword_low"] : h > 98 ? ["sword_cut_over", "sword_side_wind"] : h > 66 ? ["sword_cut_side", "sword_side_wind"] : h > 40 ? ["sword_mid", "sword_side_wind"] : ["sword_cut_low", "sword_high"];
            q.strike = { ...K, pose: C[0], wind: K.wind ?? C[1], vary: false, finisher: false, _air: true }; }
          else q.strike = { vary: false, finisher: false, ...K, _air: true };
          if (faceBefore(A, T - 0.3) !== f && !(A.do || []).some((r) => r.face != null && Math.abs(r.t - (T - 0.3)) < 0.2)) add.push({ t: T - 0.32, face: f });
          let ang = -8; try { const J = joints(poseOf(q.strike.pose)); if (J.sw) ang = f > 0 ? J.sw.aim : 180 - J.sw.aim; } catch (e) { /* keep */ }
          if (isSp(D) && D.cut == null && D._cutAuto == null) { HID(D, "_cutAuto", { t: T + 0.01, by: A.key, ang, dir: f }); HID(D, "_dth", undefined); }
          else if (!isSp(D) && D.burst == null) D._burstAuto = T + 0.01;
          return q; });
          if (add.length) A.do = [...A.do, ...add].sort((a, b) => a.t - b.t); }
        // 5) armed drones' rounds: AT targets (a dead one drops; a living one: over its head unless hit: true — sparks on a machine, a jolt;
        //    disarm: the held gun spins out of the hands and lands), a point (a spurt: hitKind), another drone (shot down)
        for (const o of DR) {
          if (!isSp(o) || !(o.fire || o.shots)) continue;
          const rate = o.rate ?? 7, ts = [];
          for (const w of rangesC(o.fire)) for (let t = w[0]; t < w[1] - 1e-6; t += 1 / rate) ts.push(+t.toFixed(4));
          for (const t of o.shots || []) ts.push(t);
          ts.sort((a, b) => a - b);
          const list = o.targets || []; let cur = o.target ?? null; const R = [], done = new Set(), D0 = deathOf(o);
          ts.forEach((T, i) => { if (D0 && T >= D0.t && !(o.fireFalling && D0.kind !== "cut")) return; if (list[i] != null) cur = list[i]; const g = tgSpecC(S, cur, o); R.push({ t: T, tg: g }); });
          HID(o, "_rd", R);
          for (const r of R) {
            const g = r.tg; if (!g) continue;
            const P = dPos(o, r.t);
            if (g.a) {
              const B = S.actors[g.a]; if (!B) continue;
              const [bx, by] = posBefore(B, r.t), fly = Math.max(0.03, Math.hypot(bx - P.x, by - P.y) / 5200), Th = r.t + fly, dir = Math.sign(bx - P.x) || 1;
              const dead = B.spec.kind === "zombie" || /^z_|^zo_/.test(B.who || "");
              if (dead && o.kill !== false) { if (done.has(g.a) || B._shotDead) continue; done.add(g.a); B._shotDead = true; B.do = [...(B.do || []), { t: Th, hit: { kind: "bullet", weight: "kill", pt: g.pt || "head", down: o.fall || "back", dir, stop: true, fx: false } }].sort((a, b) => a.t - b.t); continue; }
              const sp = g.sp || {};
              if (g.disarm || sp.disarm) {
                if (done.has("dis:" + g.a)) continue; done.add("dis:" + g.a);
                const pr = propAtC(B, Th); if (!pr) continue;
                const ty = typeof pr === "string" ? pr : pr.type, hb = (B.s || scaleAt(S.plate, by, bx)) * (B.spec.height || 1), fb = faceBefore(B, Th);
                let hp = [bx + fb * 24 * hb, by - 62 * hb]; try { const J = joints(poseOf(poseBefore(B, Th))); hp = [bx + fb * J.hand[1][0] * hb, by + J.hand[1][1] * hb]; } catch (e) { /* keep */ }
                const land = sp.to || [hp[0] + dir * (70 + 40 * (hash(g.a) % 3)) * hb / 1.8, by + 6 * hb];
                B.do = [...(B.do || []), { t: Th, prop: null }, { t: Th, hit: { kind: "bullet", weight: "light", pt: "chest", down: false, stop: false, fx: false, impact: false, dir, ...(sp.pose ? { pose: sp.pose } : {}) } }].sort((a, b) => a.t - b.t);
                addObjC(S, { type: "prop", prop: ty, x: hp[0], y: hp[1], scale: hb, rot: 0, flip: fb < 0, at: Th, go: { at: Th, dur: 0.75, to: land, arc: 60 * hb / 1.8, spin: dir * 560, ease: "in" } }, true, null);
                addObjC(S, { type: "robot_fx", kind: "hit", x: hp[0], y: hp[1], at: Th, dir: -dir, size: hb, floor: by }, false, "front");
                continue;
              }
              if (g.hit || sp.hit || o.kill === true) {
                const hb = (B.s || scaleAt(S.plate, by, bx)) * (B.spec.height || 1);
                let q2 = [6, -86]; try { q2 = bodyPt(joints(poseOf(poseBefore(B, Th))), g.pt || "head"); } catch (e) { /* keep */ }
                const fb = faceBefore(B, Th), hp = [bx + fb * q2[0] * hb, by + q2[1] * hb];
                if (isMachine(B)) addObjC(S, { type: "robot_fx", kind: "hit", x: hp[0], y: hp[1], at: Th, dir: -dir, size: hb, floor: by, sparks: 10, shards: 2 }, false, "front");
                if (!done.has("hit:" + g.a)) { done.add("hit:" + g.a); B.do = [...(B.do || []), { t: Th, hit: { kind: "bullet", weight: "light", pt: g.pt || "head", down: false, stop: false, fx: false, dir, ...(isMachine(B) ? { impact: false } : {}), ...(sp.hitStep || {}) } }].sort((a, b) => a.t - b.t); }
                continue;
              }
              g.mi = sp.miss ?? o.miss ?? 18; g.mx = ((hash(String(r.t)) % 21) - 10);
            } else if (g.obj) {
              const D2 = byId.get(g.obj); if (D2 && isSp(D2) && o.kill !== false && !done.has("o:" + g.obj) && D2.shot == null && D2._shotAuto == null) { done.add("o:" + g.obj); HID(D2, "_shotAuto", r.t + 0.06); HID(D2, "_dth", undefined); HID(D2, "_fp", null); }
            } else if (g.p && o.spurts !== false) addObjC(S, { type: "bullet_hit", x: g.p[0], y: g.p[1], at: r.t + 0.06, kind: o.hitKind || "ground", size: o.hitSize }, false, "front");
          }
        }
        // 6) the cleave: ONE stroke through two or three — each named dead one is hit as the blade passes it (gap apart), each with its
        //    own kill fall; robots are cut (rcut, default waist). The stroke itself is an ordinary strike at its `target`.
        if (hasCleave) for (const A of S.list) {
          if (!(A.do || []).some((q) => q.strike && Array.isArray(q.strike.cleave) && q.strike.cleave.length)) continue;
          A.do = A.do.map((q0) => {
            const K = q0.strike; if (!K || !Array.isArray(K.cleave) || !K.cleave.length) return q0; const q = { ...q0 };
            const T = q.t, gap = K.cleaveGap ?? 0.05, kind = H.MATRIX && K.pose ? H.MATRIX.blowKind(K.pose) : "side", pool = FALL_C[kind] || FALL_C.side;
            const r0 = Math.floor(((hash(`${S.shot.id}|${A.key}|${Math.round(T * 1000)}|cleave`) % 1000) / 1000) * pool.length);
            const K2 = { vary: false, finisher: false, weight: "kill", pt: "head", ...K };
            const main = S.actors[K.target];
            if (K2.down === undefined && main && !isBotC(main)) K2.down = pool[r0 % pool.length];
            q.strike = K2;
            const used = new Set([K2.down]);
            K.cleave.forEach((key, i) => {
              const B = S.actors[key]; if (!B || B === A) return;
              let fst = pool[(r0 + 1 + i) % pool.length]; for (let j = 0; used.has(fst) && j < pool.length; j++) fst = pool[(r0 + 2 + i + j) % pool.length]; used.add(fst);
              const Tb = T + (i + 1) * gap, dir = Math.sign(posBefore(B, Tb)[0] - posBefore(A, Tb)[0]) || faceBefore(A, T);
              const hit = { kind: "melee", weight: "kill", pt: "head", down: fst, dir, by: A.key, cleave: true, ...(K.tempo ? { tempo: K.tempo } : {}), ...(isBotC(B) ? { rcut: (Array.isArray(K.cleaveCut) ? K.cleaveCut[i] : K.cleaveCut) || ["chest", "waist", "head"][(i + (K.cut === "chest" ? 1 : 0)) % 3], down: undefined } : {}) };
              B.do = [...(B.do || []), { t: Tb, hit }].sort((a, b) => a.t - b.t);
            });
            return q;
          });
        }
      }
      HOOKS.onMount("sp01_c", { pre: preC });
    }
  }
  // ---- H2-SP01 engine pass C END (stage)