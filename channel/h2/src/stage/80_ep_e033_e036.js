  // ---- H2-E033 engine pass O (island items, 2026-11-11)
  // Gull Island kit (guide: robots.md "H2-E033 island machines", boats.md "H2-E033", set-pieces.md "H2-E033 engine pass O"):
  // shuttle_cart (white rail cart: glide / stop / sliding door + lock light / riders / climbs away), cabin_pov (the cart's windscreen
  // POV frame over a landscape plate), harbour_robot (white tracked utility robot: brush roller, orange beacon, rolls off a quay) +
  // crowd phase `follow` (the dead trail a moving object), sluice_wheel, boat kind skiff, current `strength`, wall_notes, sketch,
  // scratches, glow `pattern`, face_scan, tablet_ui `cracked`, charge_set, hill_sink, wall_fall. All additive: a shot without these
  // types / fields renders exactly as before. Machines use the H2-E032 B 3-D kit (H2_E032B.kit). Mount chained on H2_E025.mount.
  let H2_E033O = null;
  if (H2_E032B && H2_E032B.kit) {
    const K = H2_E032B.kit, { view3, PJ, addMesh, DL } = H2_E032B;
    const { v3, I3, RY, RX, RZ, MM, MV, TF, TT, TP, TAB, mBox, mCyl, mCylX, mCylZ, mExtX, W0, DEPTH, decal, circ3, line3, faceOn, flushDL, baseMake, hideE, showE, pd, fxMake, fxBits, NS, RBC, HID, segU, smK, stepK, ranges, wrap180, trkAt } = K;
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const adoptO = (E, o, S) => { if (E._ad || !S) return; E._ad = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    // the horizon: plates_meta (horizon / ground) or, for an unmeasured plate, the shot's own `stage.grounds[0].ground`
    function hzO(S) {
      const m = plateMeta(S.plate); if (m.horizon != null) return m.horizon;
      const g = m.ground || (((S.shot && S.shot.stage && S.shot.stage.grounds) || [])[0] || {}).ground; if (!g || g.length < 2) return null;
      const [[y1, p1], [y2, p2]] = g; if (Math.abs(p2 - p1) < 0.5) return null; return y1 - (p1 * (y2 - y1)) / (p2 - p1);
    }
    function angO(S, o, x, y) {
      const F = plateMeta(S.plate).focal || 1300, yh = hzO(S);
      const el0 = o.el != null ? o.el : yh == null || Math.abs(y - yh) > 2.5 * F || yh < -150 || yh > 1350 ? 12 : clamp(Math.atan2(y - yh, F) / D2R, -40, 55);
      const az = o.az != null ? o.az : clamp(Math.atan2(x - 960, F) / D2R, -45, 45);
      return { az: az * D2R, el: el0 * D2R };
    }
    // moves: [{ t, to: [x, y] | points: [[x, y], …], dur? | speed? (px/s), ease? }] one after another, each from where the last ended;
    // or path: { points, at?, dur?, ease? }. Position by arc length along each polyline. `back: true` on a move = it travels tail first.
    function segsO(o) {
      if (o._ps) return o._ps;
      const list = (o.moves || []).filter((m) => !(m && m.to != null && !Array.isArray(m.to))).map((m) => ({ ...m, t: m.t ?? m.at ?? 0 })); // H2-E037 pass B: moves along a track (`to` = metres: coaster_train, train) are not screen paths (before: a crash)
      if (o.path && o.path.points) list.push({ t: o.path.at || 0, points: o.path.points, dur: o.path.dur, speed: o.path.speed, ease: o.path.ease });
      list.sort((a, b) => a.t - b.t);
      const start = o.x != null ? [o.x, o.y] : list.length && list[0].points ? list[0].points[0].slice() : [960, 800];
      let cur = start.slice(); const out = [];
      for (const m of list) {
        let pts = [cur.slice(), ...(m.points ? m.points.map((p) => p.slice()) : m.to ? [m.to.slice()] : [])];
        if (pts.length > 1 && Math.hypot(pts[1][0] - cur[0], pts[1][1] - cur[1]) < 1) pts.splice(1, 1);
        if (pts.length < 2) continue;
        const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const L = cum[cum.length - 1], dur = Math.max(0.05, m.dur ?? L / (m.speed || 120));
        out.push({ t0: m.t, t1: m.t + dur, pts, cum, L, ease: EASE[m.ease || "inOut"] || EASE.inOut, back: !!m.back });
        cur = pts[pts.length - 1].slice();
      }
      return HID(o, "_ps", { start, segs: out });
    }
    function pathAtO(o, t) {
      const P = segsO(o); let p = P.start;
      for (const s of P.segs) {
        if (t < s.t0) break;
        const d = s.ease(segU(t, s.t0, s.t1)) * s.L; let i = 1; while (i < s.cum.length - 1 && s.cum[i] < d) i++;
        const u = (d - s.cum[i - 1]) / Math.max(1e-6, s.cum[i] - s.cum[i - 1]); p = [lerp(s.pts[i - 1][0], s.pts[i][0], u), lerp(s.pts[i - 1][1], s.pts[i][1], u)];
      }
      return p;
    }
    // heading on the ground (deg: 0 = toward the lens, 90 = screen right) + distance travelled, sampled at 30 Hz once per mount
    function trackO(o, S, posFn, back) {
      if (o._trk && o._trk.S === S) return o._trk;
      const dt = 1 / 30, N = Math.ceil((S.shotDur + 0.5) / dt) + 2, D = [], Y = [];
      let prev = null, dist = 0, yaw = null, first = null;
      for (let i = 0; i < N; i++) {
        const p = posFn(i * dt), W = W0(S, p[0], p[1]);
        if (prev) { const dx = W[0] - prev[0], dz = W[2] - prev[2], dd = Math.hypot(dx, dz); dist += dd; if (dd > 0.02) { yaw = Math.atan2(dx, dz) / D2R + (back && back(i * dt) ? 180 : 0); if (first == null) first = yaw; } }
        D[i] = dist; Y[i] = yaw; prev = W;
      }
      const y0 = typeof o.yaw === "number" ? o.yaw : first != null ? first : o.face === -1 ? -90 : 90;
      for (let i = 0; i < N; i++) if (Y[i] == null) Y[i] = i ? Y[i - 1] : y0;
      for (let i = 1; i < N; i++) Y[i] = Y[i - 1] + wrap180(Y[i] - Y[i - 1]);
      const Ys = Y.map((v, i) => { let a = 0, n = 0; for (let k = -6; k <= 6; k++) { a += Y[clamp(i + k, 0, N - 1)]; n++; } return a / n; });
      return HID(o, "_trk", { S, dt, D, Y: Ys });
    }
    const speedO = (T, t) => (trkAt(T, T.D, t + 0.08) - trkAt(T, T.D, Math.max(0, t - 0.08))) / 0.16; // units / s
    const yawO = (o, T, t) => (typeof o.yaw === "number" || Array.isArray(o.yaw) ? smK(o.yaw, t, 90) : trkAt(T, T.Y, t));
    const ringArcs = (E, c, s, t, on, per = 0.55, col) => E.forEach((p, i) => {
      if (!on) { p.setAttribute("opacity", 0); return; }
      const k = Math.floor(i / 2), sd = i % 2 ? 1 : -1, age = ((t + (k * per) / 3) % per) / per, rr = (6 + 14 * age) * s, a0 = -50 * D2R, a1 = 30 * D2R;
      p.setAttribute("d", `M${f1(c[0] + sd * rr * Math.cos(a0))},${f1(c[1] + rr * Math.sin(a0))} A${f1(rr)},${f1(rr)} 0 0 ${sd > 0 ? 1 : 0} ${f1(c[0] + sd * rr * Math.cos(a1))},${f1(c[1] + rr * Math.sin(a1))}`);
      p.setAttribute("stroke-width", f2(Math.max(1.2, 1.2 * s))); p.setAttribute("opacity", f3(0.85 * (1 - age))); if (col) p.setAttribute("stroke", col);
    });

    // ================================================================ SHUTTLE_CART — the station's small white rail cart
    // { type: "shuttle_cart", id, x, y (the rail top under its middle, stage px) | path / moves (see segsO), s? | size?, yaw?: deg | keys
    //   (default from the travel), pitch?: deg | keys (+ = nose up: the climb), door?: [[t, 0..1]] (1 = slid open), door_side?: "left" |
    //   "right" (of the cart, default "right"), lock?: t (the lock light turns red, a bolt clunk), lockLight?: false, lights?: [[t0, t1]]
    //   (head lamps), speaker?: [[t0, t1]] (rings from the grille over the door), rail?: { points: [[x, y], …], posts?: px } (draw a
    //   single steel rail on low posts — only where the plate has none), color? ("#eef1f2"), trim? ("#2c3136"), glass? (0.3) }
    // Riders: actors with `ride: <id>`, `seat: "s1" | "s2" | "s3" | "s4"` (front left / front right / back left / back right), seated,
    // seen through the glass; the door side wall has a real opening when the door slides back. Sorted with the actors (its inside
    // behind the riders, its near walls / roof in front).
    const CART = { L: 80, W: 44, fl: 18, sill: 50, top: 104, roof: 114, dz0: 2, dz1: 46 };
    const CSEAT = { s1: [20, 24], s2: [-20, 24], s3: [20, -26], s4: [-20, -26] };
    function cartPos(o, t, S) { const p = pathAtO(o, t), s = (o.s || scaleAt(S.plate, p[1], p[0])) * (o.size || 1); return { x: p[0], y: p[1], s }; }
    function cartFrame(o, t, S) {
      const P = cartPos(o, t, S), T = trackO(o, S, (tt) => pathAtO(o, tt), (tt) => segsO(o).segs.some((q) => q.back && tt >= q.t0 && tt <= q.t1 + 0.05)), yaw = yawO(o, T, t), v = speedO(T, t);
      // a settle when it stops: the nose dips and comes back (decays), a faint rocking while it runs
      let dip = 0; for (const s of segsO(o).segs) { const tau = t - s.t1; if (tau > 0 && tau < 1.6) dip += -2.2 * Math.sin(tau * 9) * Math.exp(-tau * 3.4); }
      const pitch = smK(o.pitch, t, 0) + dip, bob = Math.min(1, v / 40) * 0.35 * Math.sin(t * 17);
      const A = angO(S, o, P.x, P.y), V = view3(A.az, A.el, P.s, P.x, P.y);
      const R = MM(RY(yaw * D2R), RX(-pitch * D2R)), Tc = TF(R, [0, bob, 0]);
      return { P, V, Tc, yaw, v };
    }
    function cartSeat(o, sk, t, S) {
      const F = cartFrame(o, t, S), q = CSEAT[sk] || CSEAT.s1, hip = TP(F.Tc, [q[0], CART.fl + 22 - 26, q[1] - 3]), sp = PJ(F.V, hip); // sit_chair: hip 26 over the feet, on the cushion (fl + 22)
      const a = PJ(F.V, TP(F.Tc, [0, CART.fl, 0])), b = PJ(F.V, TP(F.Tc, [0, CART.fl, 20])), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const toward = DEPTH(F.V, TP(F.Tc, [0, 0, 20])) > DEPTH(F.V, TP(F.Tc, [0, 0, 0]));
      const side = Math.abs(dx) / L > 0.42 || L < 2 * F.P.s;
      const pose = side ? "sit_chair" : { base: "sit_chair", view: toward ? "front" : "back" };
      return { x: sp[0], y: sp[1], s: F.P.s, z: (o.z ?? o._z ?? F.P.y) - 1, face: side ? (dx >= 0 ? 1 : -1) : 1, pose };
    }
    function makeCart(g, o, id) {
      const S = o._stage, E = baseMake(g, o, id);
      E.back = el("g", {}, g.parentNode || g);
      E.IN = { GB: el("g", {}, E.back), GM: el("g", {}, E.back), GF: el("g", {}, E.back) };
      E.glow = Array.from({ length: 3 }, () => el("circle", { opacity: 0 }, E.FXG));
      E.rings = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#fff3c4", "stroke-linecap": "round", opacity: 0 }, E.FXG));
      if (o.rail && o.rail.points && S && S.back) { // a single steel rail on low posts (stage 2-D, under everything)
        const R = el("g", {}, S.back), pts = o.rail.points, gap = o.rail.posts || 70;
        let d = ""; const posts = [];
        for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0); for (let u = 0; u < L; u += gap * (0.5 + 0.5 * scaleAt(S.plate, y0 + ((y1 - y0) * u) / L) / 1.8)) posts.push([x0 + ((x1 - x0) * u) / L, y0 + ((y1 - y0) * u) / L]); }
        for (const [x, y] of posts) { const s = scaleAt(S.plate, y, x), w = 5 * s, h = 14 * s; d += `M${f1(x - w)},${f1(y)}L${f1(x + w)},${f1(y)}L${f1(x + w * 0.8)},${f1(y + h)}L${f1(x - w * 0.8)},${f1(y + h)}Z`; }
        el("path", { d, fill: "#7d858c", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, R);
        const line = "M" + pts.map((p) => f1(p[0]) + "," + f1(p[1])).join("L");
        el("path", { d: line, fill: "none", stroke: INK, "stroke-width": 7, "stroke-linecap": "round", "stroke-linejoin": "round" }, R);
        el("path", { d: line, fill: "none", stroke: "#9aa3aa", "stroke-width": 3.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, R);
        el("path", { d: line, fill: "none", stroke: "#e6ebee", "stroke-width": 1.1, "stroke-linecap": "round", transform: "translate(0,-1.4)" }, R);
      }
      return E;
    }
    function drawCart(E, o, t, on, S) {
      if (!on) { hideE(E); E.back.setAttribute("opacity", 0); return; }
      showE(E); E.back.setAttribute("opacity", 1); adoptO(E, o, S);
      const F = cartFrame(o, t, S), { V, Tc, P } = F, s = P.s, col = o.color || "#eef1f2", trim = o.trim || "#2c3136", gl = o.glass ?? 0.3;
      o._z = o.z ?? P.y;
      const Din = DL(V, null), Dout = DL(V, null), c0 = DEPTH(V, TP(Tc, [0, 60, 0]));
      const put = (M, T, op, ctr) => addMesh(op.force || (DEPTH(V, TP(T, ctr || M.c)) > c0 + (op.bias || 0) ? Dout : Din), M, T, op);
      const putIn = (M, T, op) => addMesh(Din, M, T, op), putOut = (M, T, op) => addMesh(Dout, M, T, op);
      const W = CART.W, L = CART.L, fl = CART.fl, si = CART.sill, tp = CART.top, rf = CART.roof, ds = o.door_side === "left" ? 1 : -1;
      const dOpen = clamp(keyAt(o.door, t, 0), 0, 1), dz0 = CART.dz0, dz1 = CART.dz1, dw = dz1 - dz0;
      // ---- running gear (monorail bogie wrapped round the rail) + the floor
      putIn(mBox(-16, 16, 0, 12, -58, 58), Tc, { fill: "#3a4046", lw: 1.6, z: -6 });
      for (const zz of [-44, 44]) putIn(mBox(-18, 18, 2, 10, zz - 9, zz + 9), Tc, { fill: "#24282c", lw: 1.4, z: -5 });
      putIn(mBox(-W, W, 12, fl, -L + 6, L - 6), Tc, { fill: shadeHex(col, 0.86), lw: 1.8, z: -4 });
      // ---- the seats (inside)
      for (const k of Object.keys(CSEAT)) { const [sx, sz] = CSEAT[k]; putIn(mBox(sx - 15, sx + 15, fl, fl + 22, sz - 13, sz + 9), Tc, { fill: "#d9dcdd", lw: 1.4 }); putIn(mBox(sx - 15, sx + 15, fl + 22, fl + 74, sz - 17, sz - 11), Tc, { fill: "#e3e5e4", lw: 1.4, z: -1 }); }
      // ---- the side walls below the windows (the door side has an opening), noses, pillars, glass, roof
      const wall = (sx, z0, z1) => put(mBox(sx > 0 ? W - 3 : -W, sx > 0 ? W : -W + 3, fl, si, z0, z1), Tc, { fill: col, lw: 2 }, [sx * W, 34, (z0 + z1) / 2]);
      for (const sx of [1, -1]) {
        if (sx === ds) { wall(sx, -L + 26, dz0); wall(sx, dz1, L - 26); put(mBox(sx > 0 ? W - 3 : -W, sx > 0 ? W : -W + 3, si, tp, dz1, dz1 + 3), Tc, { fill: col, lw: 1.6 }, [sx * W, 70, dz1]); }
        else wall(sx, -L + 26, L - 26);
      }
      const nose = [[12, 54], [12, 74], [22, 79], [si, 79], [si, 54]], tail = [[12, -54], [si, -54], [si, -79], [22, -79], [12, -74]];
      put(mExtX("cartnose", nose, -W, W), Tc, { fill: col, lw: 2.1 }, [0, 34, 70]);
      put(mExtX("carttail", tail, -W, W), Tc, { fill: col, lw: 2.1 }, [0, 34, -70]);
      // pillars: A (raked windscreen), B (the door's rear edge / mid), C (rear)
      const pil = (a, b, r = 2.6) => put(mCylZ(r, r, 0, 1, 6), TAB(TP(Tc, a), TP(Tc, b), [0, 1, 0]), { fill: col, smooth: true, lw: 1.7 }, null);
      for (const sx of [1, -1]) { pil([sx * (W - 1.5), si, 78], [sx * (W - 1.5), tp, 62]); pil([sx * (W - 1.5), si, -78], [sx * (W - 1.5), tp, -72]); if (sx !== ds) pil([sx * (W - 1.5), si, (dz0 + dz1) / 2 - 22], [sx * (W - 1.5), tp, (dz0 + dz1) / 2 - 22], 2.2); else pil([sx * (W - 1.5), si, dz0], [sx * (W - 1.5), tp, dz0], 2.2); }
      // the roof: a white rim round a tinted glass panel (a panoramic roof: seated riders still read from a high camera)
      const rimO = { fill: col, lw: 1.8, force: Dout };
      addMesh(Dout, mExtX("cartroofF", [[tp, 40], [tp, 64], [tp + 5, 63], [rf, 56], [rf, 40]], -W - 1, W + 1), Tc, rimO);
      addMesh(Dout, mExtX("cartroofB", [[tp, -74], [tp, -50], [rf, -50], [rf, -66], [tp + 5, -73]], -W - 1, W + 1), Tc, rimO);
      for (const sx of [1, -1]) addMesh(Dout, mBox(sx > 0 ? W - 9 : -W - 1, sx > 0 ? W + 1 : -W + 9, tp, rf, -50, 40), Tc, rimO);
      { const yy = rf - 1.5, q = [[-W + 9, yy, -50], [W - 9, yy, -50], [W - 9, yy, 40], [-W + 9, yy, 40]].map((p) => PJ(V, TP(Tc, p))), up = MV(Tc.R, [0, 1, 0]);
        if (faceOn(Dout, up)) Dout.front.push({ z: DEPTH(V, TP(Tc, [0, rf, -5])) + 0.3, cmds: [{ d: pd(q), fill: "#7fa9bb", stroke: INK, sw: Math.max(0.8, 1.2 * s), op: gl + 0.12 }, { d: pd([q[0], [lerp(q[0][0], q[1][0], 0.25), lerp(q[0][1], q[1][1], 0.25)], [lerp(q[3][0], q[2][0], 0.4), lerp(q[3][1], q[2][1], 0.4)], q[3]]), fill: "#ffffff", stroke: "none", sw: 0, op: 0.12 }] }); }
      // the nose: a graphite bumper band + a cyan light bar between the lamps
      { const n = MV(Tc.R, [0, 0, 1]); if (faceOn(Dout, n)) { const q = [[-W + 2, 13, 79.6], [W - 2, 13, 79.6], [W - 2, 20, 79.6], [-W + 2, 20, 79.6]].map((p) => PJ(V, TP(Tc, p))); Dout.front.push({ z: c0 + 998, cmds: [{ d: pd(q), fill: trim, stroke: INK, sw: Math.max(0.6, 0.9 * s), op: 1 }] }); const a = PJ(V, TP(Tc, [-16, 30, 79.6])), b = PJ(V, TP(Tc, [16, 30, 79.6])); Dout.front.push({ z: c0 + 998, cmds: [{ d: `M${f1(a[0])},${f1(a[1])}L${f1(b[0])},${f1(b[1])}`, fill: "none", stroke: "#5fe3ff", sw: Math.max(0.8, 1.4 * s), op: 1 }] }); } }
      // glass (decals on the planes): windscreen, rear, the two sides (translucent; the near panes over the riders)
      const glass = (pts, n) => { const c = pts.reduce((a, p) => v3.add(a, v3.mul(p, 1 / pts.length)), [0, 0, 0]), nw = MV(Tc.R, n); if (!faceOn(Din, nw) && !faceOn(Din, v3.mul(nw, -1))) return; const near = DEPTH(V, TP(Tc, c)) > c0; const D = near ? Dout : Din; const q = pts.map((p) => PJ(V, TP(Tc, p))); D[near ? "front" : "back"].push({ z: DEPTH(V, TP(Tc, c)) + (near ? 0.5 : -0.5), cmds: [{ d: pd(q), fill: "#9cc4d4", stroke: INK, sw: Math.max(0.9, 1.3 * s), op: near ? gl + 0.08 : 0.5 }, { d: pd([q[0], v3.lerp([...q[0], 0], [...q[1], 0], 0.18).slice(0, 2), v3.lerp([...q[3], 0], [...q[2], 0], 0.32).slice(0, 2), q[3]]), fill: "#ffffff", stroke: "none", sw: 0, op: near ? 0.16 : 0.08 }] }); };
      glass([[-W + 1, si, 78], [W - 1, si, 78], [W - 1, tp, 62], [-W + 1, tp, 62]], [0, 0.35, 1]);
      glass([[W - 1, si, -78], [-W + 1, si, -78], [-W + 1, tp, -72], [W - 1, tp, -72]], [0, 0.1, -1]);
      for (const sx of [1, -1]) {
        const xx = sx * (W - 0.5);
        if (sx === ds) glass([[xx, si, -76], [xx, si, dz0 - 1], [xx, tp, dz0 - 1], [xx, tp, -71]], [sx, 0, 0]), glass([[xx, si, dz1 + 3], [xx, si, 77], [xx, tp, 63], [xx, tp, dz1 + 3]], [sx, 0, 0]);
        else glass([[xx, si, -76], [xx, si, 77], [xx, tp, 63], [xx, tp, -71]], [sx, 0, 0]);
      }
      // the sliding door: a white lower leaf + a framed glass upper, on the outside of the wall, slides toward the tail
      const dzS = -dOpen * (dw - 2), dxo = ds > 0 ? W : -W - 2.4, Td = TT(Tc, TF(I3, [0, 0, dzS]));
      const dLow = addMesh(Dout, mBox(dxo, dxo + 2.4, fl - 1, si, dz0, dz1), Td, { fill: col, lw: 1.9 });
      addMesh(Dout, mBox(dxo, dxo + 2.4, si, tp - 1, dz0, dz0 + 2.6), Td, { fill: col, lw: 1.2 });
      addMesh(Dout, mBox(dxo, dxo + 2.4, si, tp - 1, dz1 - 2.6, dz1), Td, { fill: col, lw: 1.2 });
      addMesh(Dout, mBox(dxo, dxo + 2.4, tp - 3, tp - 1, dz0, dz1), Td, { fill: col, lw: 1.2 });
      { const xx = ds > 0 ? dxo + 2.45 : dxo - 0.05, nw = MV(Tc.R, [ds, 0, 0]); if (faceOn(Dout, nw)) { const q = [[xx, si, dz0 + 2.6], [xx, si, dz1 - 2.6], [xx, tp - 3, dz1 - 2.6], [xx, tp - 3, dz0 + 2.6]].map((p) => PJ(V, TP(Td, p))); Dout.front.push({ z: DEPTH(V, TP(Td, [xx, 70, (dz0 + dz1) / 2])) + 0.8, cmds: [{ d: pd(q), fill: "#9cc4d4", stroke: INK, sw: Math.max(0.8, 1.1 * s), op: gl + 0.08 }] }); decal(Dout, dLow, TP(Td, [xx, 36, dz1 - 6]), { d: pd([[xx, 33, dz1 - 9], [xx, 33, dz1 - 4], [xx, 38, dz1 - 4], [xx, 38, dz1 - 9]].map((p) => PJ(V, TP(Td, p)))), fill: trim, stroke: INK, sw: Math.max(0.5, 0.6 * s) }); } }
      // trim: graphite skirt band + a cyan light line under the windows (both sides), the lock light by the door, head lamps
      const nearSide = faceOn(Dout, MV(Tc.R, [1, 0, 0])) ? 1 : -1, xs = nearSide * (W + 0.1);
      const lineOn = (a, b, c, w) => { const pa = PJ(V, TP(Tc, a)), pb = PJ(V, TP(Tc, b)); Dout.front.push({ z: c0 + 999, cmds: [{ d: `M${f1(pa[0])},${f1(pa[1])}L${f1(pb[0])},${f1(pb[1])}`, fill: "none", stroke: c, sw: Math.max(0.8, w * s), op: 1 }] }); };
      const segZ = nearSide === ds ? [[-L + 27, dz0 - 1], [dz1 + 1, L - 27]] : [[-L + 27, L - 27]];
      for (const [za, zb] of segZ) { lineOn([xs, 16, za], [xs, 16, zb], trim, 3.2); lineOn([xs, si - 1.5, za], [xs, si - 1.5, zb], "#5fe3ff", 1.1); }
      if (nearSide === ds) { lineOn([xs + nearSide * 2.5, 16, dz0 + dzS], [xs + nearSide * 2.5, 16, dz1 + dzS], trim, 3.2); lineOn([xs + nearSide * 2.5, si - 1.5, dz0 + dzS + 2], [xs + nearSide * 2.5, si - 1.5, dz1 + dzS - 2], "#5fe3ff", 1.1); }
      // the opening behind a slid door: dark threshold line on the floor edge
      if (dOpen > 0.05 && nearSide === ds) lineOn([xs, fl, dz0 + 1], [xs, fl, dz0 + (dw - 1) * dOpen], "#1a1d20", 2.2);
      flushDL(E.IN, Din); flushDL(E, Dout);
      // lights: the lock LED (green / red), head lamps, speaker rings
      const locked = o.lock != null && t >= o.lock;
      const lp = PJ(V, TP(Tc, [ds * (W + 0.3), 64, dz1 + 6])), lcol = locked ? RBC.red : RBC.green, vis = faceOn(Dout, MV(Tc.R, [ds, 0, 0]));
      const G0 = E.glow[0]; if (o.lockLight !== false && vis) { const blink = locked && t - o.lock < 0.5 ? (Math.floor((t - o.lock) / 0.1) % 2 ? 0.3 : 1) : 1; G0.setAttribute("cx", f1(lp[0])); G0.setAttribute("cy", f1(lp[1])); G0.setAttribute("r", f1(Math.max(2.2, 1.6 * s))); G0.setAttribute("fill", lcol); G0.setAttribute("opacity", f3(0.95 * blink)); } else G0.setAttribute("opacity", 0);
      const lit = inRanges(o.lights, t), front = faceOn(Dout, MV(Tc.R, [0, 0, 1]));
      [1, 2].forEach((k) => { const e = E.glow[k], p = PJ(V, TP(Tc, [(k === 1 ? 1 : -1) * 30, 30, 80])); if (lit && front) { e.setAttribute("cx", f1(p[0])); e.setAttribute("cy", f1(p[1])); e.setAttribute("r", f1(Math.max(4, 7 * s))); e.setAttribute("fill", "#eaffff"); e.setAttribute("opacity", 0.75); } else e.setAttribute("opacity", 0); });
      ringArcs(E.rings, PJ(V, TP(Tc, [ds * W, tp - 6, (dz0 + dz1) / 2])), s, t, inRanges(o.speaker, t));
    }
    OBJ.shuttle_cart = { make: makeCart, draw: drawCart, seat: (o, sk, t, S) => cartSeat(o, sk, t, S || o._stage) };

    // ================================================================ CABIN_POV — the cart's windscreen frame (screen space)
    // { type: "cabin_pov", style?: "cart", speed?: 0..1 | keys (0 = parked: the near rail posts still), sway?: 1 (amplitude), bumps?: [t, …]
    //   (a jolt), vp?: [x, y] (where the rail ahead disappears over the hill, default [1010, 690]), rail?: true (the single rail ahead + its posts flicking past),
    //   screen?: false | "blank" (the dash screen, dark), press?: [t, …] (a button lights for 0.3 s: "nothing you press works"),
    //   color? ("#e6e9ea"), at?, until? } — drawn in front, fixed on screen (hud): A-pillars, roof header, side window frames, the
    // dash with a blank screen and round buttons, parked wipers. The plate shows through the glass; give the plate a slow `cam` drift
    // (and `bay_from_hill`-style plates a pan) — the near posts + side streaks run faster = parallax.
    function makePov(g, o) {
      const S = o._stage; o.hud = true; if (!o.front && S && S.front) S.front.appendChild(g);
      const E = { G: el("g", {}, g) }, C = el("g", {}, E.G), col = o.color || "#e6e9ea", dk = shadeHex(col, 0.72), gr = "#3a4046";
      E.C = C;
      E.near = el("g", {}, C); // near layer: the rail ahead + posts (drawn first: the frame covers its ends)
      E.rail = el("path", { fill: "none", stroke: "#8b939a", "stroke-linecap": "round" }, E.near); E.railI = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.near);
      E.posts = Array.from({ length: 9 }, () => el("path", { fill: "#7d858c", stroke: INK, "stroke-linejoin": "round", opacity: 0 }, E.near));
      E.streak = Array.from({ length: 10 }, () => el("path", { fill: "none", stroke: "#dfe8e4", "stroke-linecap": "round", opacity: 0 }, E.near));
      // the cabin shell with three openings (windscreen + two side windows), evenodd
      const ws = "M300,40 L1620,40 Q1668,40 1674,88 L1716,770 L204,770 L246,88 Q252,40 300,40 Z";
      const sl = "M-40,120 L150,70 L176,78 L194,800 L-40,840 Z", sr = "M1960,120 L1770,70 L1744,78 L1726,800 L1960,840 Z";
      el("path", { d: `M-60,-60 L1980,-60 L1980,1140 L-60,1140 Z ${ws} ${sl} ${sr}`, fill: col, stroke: INK, "stroke-width": 4, "fill-rule": "evenodd", "stroke-linejoin": "round" }, C);
      // shading: the A-pillars a little darker toward the glass, inner seams
      el("path", { d: "M246,88 L204,770 L194,800 L176,78 Z M1674,88 L1716,770 L1726,800 L1744,78 Z", fill: dk, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, C);
      el("path", { d: "M150,70 L246,88 M1770,70 L1674,88", fill: "none", stroke: dk, "stroke-width": 3 }, C);
      el("path", { d: "M900,8 L1020,8 L1012,30 L908,30 Z", fill: gr, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, C); // a sensor pod (no mirror)
      el("circle", { cx: 960, cy: 19, r: 4, fill: "#5fe3ff" }, C);
      // the glass sheen (faint) over the windscreen
      el("path", { d: "M420,46 L520,46 L300,766 L200,766 Z M560,46 L600,46 L380,766 L340,766 Z", fill: "#ffffff", opacity: 0.06 }, C);
      // wipers parked along the bottom of the windscreen
      for (const [x0, x1] of [[520, 930], [990, 1400]]) { el("path", { d: `M${x0},758 L${x1},748`, stroke: INK, "stroke-width": 7, "stroke-linecap": "round" }, C); el("path", { d: `M${x0},758 L${x1},748`, stroke: "#2b2f33", "stroke-width": 3.5, "stroke-linecap": "round" }, C); el("circle", { cx: x0, cy: 759, r: 7, fill: gr, stroke: INK, "stroke-width": 2 }, C); }
      // the dash: a curved graphite top, the white body (darker toward the bottom), a console with a blank screen and round buttons
      el("path", { d: "M-60,820 C300,782 640,770 960,770 C1280,770 1620,782 1980,820 L1980,1140 L-60,1140 Z", fill: col, stroke: INK, "stroke-width": 4, "stroke-linejoin": "round" }, C);
      el("path", { d: "M-60,960 C400,930 1520,930 1980,960 L1980,1140 L-60,1140 Z", fill: shadeHex(col, 0.9), stroke: "none" }, C);
      el("path", { d: "M-60,820 C300,782 640,770 960,770 C1280,770 1620,782 1980,820 L1980,852 C1620,816 1280,806 960,806 C640,806 300,816 -60,852 Z", fill: gr, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, C);
      const C2 = el("g", { transform: "translate(960,985) scale(0.62) translate(-960,-760)" }, C);
      el("path", { d: "M720,640 C720,618 740,610 760,610 L1160,610 C1180,610 1200,618 1200,640 L1214,860 C1214,890 1190,900 1170,900 L750,900 C730,900 706,890 706,860 Z", fill: shadeHex(col, 0.9), stroke: INK, "stroke-width": 4.4, "stroke-linejoin": "round" }, C2);
      el("path", { d: "M820,646 L1100,646 Q1112,646 1112,658 L1112,792 Q1112,804 1100,804 L820,804 Q808,804 808,792 L808,658 Q808,646 820,646 Z", fill: "#1d2226", stroke: INK, "stroke-width": 4.4 }, C2);
      el("path", { d: "M826,652 L930,652 L860,798 L826,798 Z", fill: "#ffffff", opacity: 0.06 }, C2);
      E.btn = [];
      const bt = [[770, 670], [770, 712], [770, 754], [1150, 670], [1150, 712], [1150, 754], [880, 848], [920, 848], [960, 848], [1000, 848], [1040, 848]];
      for (const [x, y] of bt) { el("circle", { cx: x, cy: y, r: 13, fill: "#c9cdcf", stroke: INK, "stroke-width": 3 }, C2); E.btn.push(el("circle", { cx: x, cy: y, r: 7.5, fill: "#b9873d", stroke: "#5a4120", "stroke-width": 1.4 }, C2)); }
      for (const [x0] of [[260], [1320]]) for (let k = 0; k < 5; k++) el("path", { d: `M${x0 + k * 8},${888 + k} L${x0 + k * 8 + 220},${888 + k}`, stroke: dk, "stroke-width": 3, "stroke-linecap": "round" }, C); // vent slats
      E.glowB = el("circle", { r: 26, fill: "#ffcf6a", opacity: 0 }, C2);
      return E;
    }
    function drawPov(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const sp = clamp(smK(o.speed, t, 0.6), 0, 1), sw = o.sway ?? 1;
      let jolt = 0; for (const b of o.bumps || []) { const tau = t - b; if (tau > 0 && tau < 1.2) jolt += Math.sin(tau * 22) * Math.exp(-tau * 5) * 6; }
      const rot = sw * sp * (0.45 * Math.sin(t * 1.3) + 0.2 * Math.sin(t * 3.1 + 1)) + jolt * 0.08, dy = sw * sp * 2.2 * Math.sin(t * 5.3) + jolt;
      E.C.setAttribute("transform", `translate(0,${f2(dy)}) rotate(${f2(rot)},960,1080)`);
      // the rail ahead + posts flicking past (perspective: u² toward the viewer)
      const vp = o.vp || [1010, 690], bt = [930, 790];
      if (o.rail !== false) {
        const d = `M${f1(vp[0])},${f1(vp[1])} L${f1(bt[0])},${f1(bt[1] + 40)}`;
        E.rail.setAttribute("d", d); E.rail.setAttribute("stroke-width", 10); E.railI.setAttribute("d", d); E.railI.setAttribute("stroke-width", 1.5);
        const travel = Array.isArray(o.speed) ? povDist(o, t) : sp * t;
        E.posts.forEach((p, i) => {
          const u0 = ((travel * 1.6 + i / E.posts.length) % 1 + 1) % 1, u = u0 * u0, x = lerp(vp[0], bt[0], u), y = lerp(vp[1], bt[1] + 40, u), w = 2 + 30 * u, h = 3 + 40 * u;
          p.setAttribute("d", `M${f1(x - w)},${f1(y)} L${f1(x + w)},${f1(y)} L${f1(x + w * 0.8)},${f1(y + h)} L${f1(x - w * 0.8)},${f1(y + h)} Z`); p.setAttribute("stroke-width", f2(0.6 + 2 * u)); p.setAttribute("opacity", f3(Math.min(1, u0 * 6)));
        });
        E.rail.setAttribute("opacity", 1); E.railI.setAttribute("opacity", 0.8);
      } else { E.rail.setAttribute("opacity", 0); E.railI.setAttribute("opacity", 0); E.posts.forEach((p) => p.setAttribute("opacity", 0)); }
      // side-window streaks (the near grass rushing past), only when moving
      E.streak.forEach((p, i) => {
        if (sp < 0.05) { p.setAttribute("opacity", 0); return; }
        const sd = i % 2 ? 1 : -1, r = rng(hash("pov" + i)), y = 300 + 460 * r(), ph = ((t * (1.4 + r()) * sp + r()) % 1), x0 = sd < 0 ? 170 - ph * 220 : 1750 + ph * 220, len = 60 + 120 * sp;
        p.setAttribute("d", `M${f1(x0)},${f1(y)} L${f1(x0 - sd * len)},${f1(y + 6)}`); p.setAttribute("stroke-width", f2(2 + 3 * r())); p.setAttribute("opacity", f3(0.45 * sp * Math.sin(ph * Math.PI)));
      });
      // a pressed button lights for 0.3 s and goes dark again
      let pb = -1; (o.press || []).forEach((tp0, k) => { if (t >= tp0 && t < tp0 + 0.3) pb = k; });
      E.btn.forEach((b, k) => b.setAttribute("fill", pb >= 0 && k === (pb * 3 + 6) % E.btn.length ? "#ffd27a" : "#b9873d"));
      if (pb >= 0) { const k = (pb * 3 + 6) % E.btn.length, b = E.btn[k]; E.glowB.setAttribute("cx", b.getAttribute("cx")); E.glowB.setAttribute("cy", b.getAttribute("cy")); E.glowB.setAttribute("opacity", 0.35); } else E.glowB.setAttribute("opacity", 0);
    }
    function povDist(o, t) { let d = 0; const n = Math.ceil(t * 20); for (let i = 0; i < n; i++) d += clamp(smK(o.speed, (i + 0.5) / 20, 0.6), 0, 1) / 20; return d; }
    OBJ.cabin_pov = { make: (g, o) => makePov(g, o), draw: (E, o, t, on) => drawPov(E, o, t, on) };

    // ================================================================ HARBOUR_ROBOT — white tracked utility robot (brush + beacon)
    // { type: "harbour_robot", id, x, y (the track bottoms on the ground) | path / moves (segsO; `back: true` = reversing), s? | size?,
    //   yaw?: deg | keys, brush?: true | [[t0, t1]] (the front roller spins; default while it moves), beacon?: true | [[t0, t1]] (the orange
    //   rotating light: a beam sweeping round + a flash each time it faces the lens), lights?: [[t0, t1]] (white work lamps), color?
    //   ("#eef1f2"), trim? ("#2b3036"), fall?: { at, water (stage y of the surface below), drop? (px, default water − y), fwd? (px along
    //   its heading, 40 × s) } — at `at` it rolls over the edge: nose tips down about the front of the tracks, it drops (gravity),
    //   splash (a `plunge` at the water), sinks under the line; the beacon goes out under water. Sound: brush whir, beacon tick, splash.
    // The dead follow it with a crowd phase `{ at, behavior: "follow", obj: "<id>" }` (below).
    const RBT = { L: 46, W: 28, th: 22 };
    function robotPose(o, t, S) {
      const F = o.fall, tf = F ? F.at : 1e9, tt = Math.min(t, tf), p = pathAtO(o, tt), s = (o.s || scaleAt(S.plate, p[1], p[0])) * (o.size || 1);
      const T = trackO(o, S, (q) => pathAtO(o, Math.min(q, tf)), (q) => segsO(o).segs.some((g) => g.back && q >= g.t0 && q <= g.t1 + 0.05)), yaw = yawO(o, T, tt);
      let pitch = 0, dy = 0, dx = 0, sunk = 0, impact = null;
      if (F && t >= tf) {
        const k = s * 100 / 1.8, drop = F.drop ?? Math.max(10, (F.water ?? p[1] + 80 * s) - p[1]), tip = 0.38, g = 9.8 * k, td = Math.sqrt((2 * drop) / g), tau = t - tf;
        const fw = (F.fwd ?? 40) * s, hd = [Math.sin(yaw * D2R), -0.25 * Math.cos(yaw * D2R)];
        if (tau < tip) { const u = tau / tip; pitch = -32 * u * u; dx = fw * 0.4 * u; }
        else { const q = tau - tip; pitch = -32 - 58 * clamp(q / (td * 1.1), 0, 1) - (q > td ? 10 * Math.min(1, (q - td) / 0.5) : 0); dx = fw * (0.4 + 0.6 * clamp(q / td, 0, 1)); dy = Math.min(drop, 0.5 * g * q * q) + (q > td ? (q - td) * 60 * s : 0); if (q >= td) { sunk = clamp((q - td) / 0.9, 0, 1); impact = tf + tip + td; } }
        return { p, s, yaw, pitch, off: [hd[0] * dx, dy + hd[1] * dx], sunk, impact: tf + tip + td, water: F.water ?? p[1] + drop, T };
      }
      void impact;
      return { p, s, yaw, pitch, off: [0, 0], sunk: 0, impact: null, water: null, T };
    }
    function makeRobot(g, o, id) {
      const E = baseMake(g, o, id), cid = ("hrc" + id).replace(/[^\w-]/g, "");
      if (o.fall) { const cp = el("clipPath", { id: cid }, el("defs", {}, g)); E.clipR = el("rect", { x: -5000, y: -5000, width: 10000, height: 10000 }, cp); E.G.setAttribute("clip-path", `url(#${cid})`); }
      E.beam = el("path", { fill: "#ffa040", opacity: 0 }, E.FXG); E.halo = el("circle", { fill: "#ff9a2e", opacity: 0 }, E.FXG); E.halo2 = el("circle", { fill: "#fff2d6", opacity: 0 }, E.FXG);
      E.lamp = [0, 1].map(() => el("circle", { fill: "#eaffff", opacity: 0 }, E.FXG));
      return E;
    }
    function drawRobot(E, o, t, on, S) {
      if (!on) return hideE(E);
      showE(E); adoptO(E, o, S);
      const R0 = robotPose(o, t, S), { p, s, yaw, pitch } = R0, col = o.color || "#eef1f2", trim = o.trim || "#2b3036";
      o._z = o.z ?? p[1] + (o.fall && t >= o.fall.at ? 30 : 0);
      if (E.clipR) E.clipR.setAttribute("height", f1(R0.water != null ? 5000 + R0.water : 10000));
      const A = angO(S, o, p[0], p[1]), V = view3(A.az, A.el, s, p[0] + R0.off[0], p[1] + R0.off[1]), D = DL(V, null);
      const moving = speedO(R0.T, Math.min(t, o.fall ? o.fall.at : 1e9)) > 4 && !(o.fall && t >= o.fall.at);
      const run = moving ? 0.25 * Math.sin(t * 31) : 0;
      // the robot frame: yaw, then the nose tips down about the front of the tracks (fall)
      const piv = [0, 0, RBT.L], Rp = RX(pitch * D2R), Tb = TT(TF(RY(yaw * D2R), [0, run, 0]), TT(TF(I3, piv), TT(TF(Rp, [0, 0, 0]), TF(I3, v3.mul(piv, -1)))));
      const W = RBT.W, L = RBT.L, th = RBT.th, dist = trkAt(R0.T, R0.T.D, Math.min(t, o.fall ? o.fall.at : 1e9));
      // ---- tracks: graphite stadium sides, road wheels, moving tread marks
      const trk = [[0, -L + 9], [0, L - 9], [5, L - 2], [th / 2, L + 1], [th - 2, L - 2], [th, L - 9], [th, -L + 9], [th - 2, -L + 2], [th / 2, -L - 1], [5, -L + 2]];
      for (const sx of [1, -1]) {
        const x0 = sx > 0 ? W - 9 : -W, x1 = sx > 0 ? W : -W + 9, tr = addMesh(D, mExtX("hrtrack", trk, x0, x1), Tb, { fill: "#24282c", lw: 1.9 });
        const xs = sx > 0 ? x1 + 0.05 : x0 - 0.05, n = MV(Tb.R, [sx, 0, 0]);
        if (faceOn(D, n)) {
          for (const zz of [-L + 10, -L / 3, L / 3, L - 10]) circ3(D, tr, TP(Tb, [xs, th / 2, zz]), n, zz === -L + 10 || zz === L - 10 ? 7.5 : 6, { fill: "#4a5157", stroke: INK, sw: Math.max(0.6, 0.8 * s) }, 12);
          for (const zz of [-L + 10, -L / 3, L / 3, L - 10]) circ3(D, tr, TP(Tb, [xs + sx * 0.05, th / 2, zz]), n, 2.2, { fill: "#8d969d" }, 8);
          const gap = 6, ph = ((dist % gap) + gap) % gap; // tread lugs along the top + bottom runs
          for (let zz = -L + 9 + ph; zz < L - 9; zz += gap) { line3(D, tr, TP(Tb, [xs, th - 0.4, zz]), TP(Tb, [xs, th - 2.6, zz]), { stroke: "#55606a", sw: Math.max(0.5, 0.7 * s) }); line3(D, tr, TP(Tb, [xs, 0.4, -zz]), TP(Tb, [xs, 2.6, -zz]), { stroke: "#55606a", sw: Math.max(0.5, 0.7 * s) }); }
        }
      }
      // ---- body: white hull with a chamfered nose, a graphite belly band, cyan status lights, a sensor head on top
      const prof = [[th - 2, -L + 4], [th - 2, L - 8], [th + 14, L - 2], [th + 30, L - 12], [th + 34, L - 18], [th + 34, -L + 6], [th + 30, -L + 2]];
      const bd = addMesh(D, mExtX("hrbody", prof, -W + 9.5, W - 9.5), Tb, { fill: col, lw: 2.1 });
      for (const sx of [1, -1]) { const xs = sx * (W - 9.45), n = MV(Tb.R, [sx, 0, 0]); if (!faceOn(D, n)) continue;
        line3(D, bd, TP(Tb, [xs, th + 4, -L + 6]), TP(Tb, [xs, th + 4, L - 6]), { stroke: trim, sw: Math.max(1.2, 3.2 * s) });
        line3(D, bd, TP(Tb, [xs, th + 22, -L + 10]), TP(Tb, [xs, th + 22, L - 22]), { stroke: shadeHex(col, 0.7), sw: Math.max(0.5, 0.6 * s) });
        line3(D, bd, TP(Tb, [xs, th + 26, -L + 14]), TP(Tb, [xs, th + 26, -L + 30]), { stroke: "#5fe3ff", sw: Math.max(0.8, 1.6 * s) });
        line3(D, bd, TP(Tb, [xs, th + 12, -6]), TP(Tb, [xs, th + 12, 6]), { stroke: shadeHex(col, 0.62), sw: Math.max(0.5, 0.6 * s) }); }
      const hd = addMesh(D, mBox(-9, 9, th + 34, th + 44, L - 30, L - 16), Tb, { fill: trim, lw: 1.6 });
      { const n = MV(Tb.R, [0, 0, 1]); if (faceOn(D, n)) { const q = [[-6.5, th + 41.5, L - 15.9], [6.5, th + 41.5, L - 15.9], [6.5, th + 36.5, L - 15.9], [-6.5, th + 36.5, L - 15.9]].map((pp) => PJ(V, TP(Tb, pp))); decal(D, hd, TP(Tb, [0, th + 39, L - 15.9]), { d: pd(q), fill: "#1d3c4a", stroke: "#0d0f11", sw: Math.max(0.4, 0.5 * s) }); circ3(D, hd, TP(Tb, [0, th + 39, L - 15.85]), n, 1.4, { fill: "#5fe3ff" }, 10); } }
      // ---- the brush roller in front on two arms (spinning bristle tufts)
      const brushOn = o.brush === true || (Array.isArray(o.brush) ? inRanges(o.brush, t) : o.brush == null && moving);
      const br = 11, bz = L + 10, by = br + 1;
      for (const sx of [1, -1]) addMesh(D, mBox(sx > 0 ? W - 12 : -W + 8, sx > 0 ? W - 8 : -W + 12, by - 2, by + 3, L - 14, bz), Tb, { fill: trim, lw: 1.4 });
      const rl = addMesh(D, mCylX(br, br, -W + 6, W - 6, NS(br, s, 10, 18)), TT(Tb, TF(I3, [0, by, bz])), { fill: "#55697a", smooth: true, lw: 1.8 });
      { const spin = brushOn ? t * 14 : 0; // bristle tufts: short strokes over the roller face, turning
        for (let k = 0; k < 10; k++) { const a = spin + (k / 10) * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a), nv = MV(Tb.R, [0, sn, c]); if (DEPTH(V, nv) < 0.05) continue;
          for (const xx of [-W + 10, -8, 8, W - 10]) line3(D, rl, TP(Tb, [xx, by + sn * br, bz + c * br]), TP(Tb, [xx + 3, by + sn * (br + 3), bz + c * (br + 3)]), { stroke: "#cfe0ea", sw: Math.max(0.6, 1.1 * s) }); }
        for (const sx of [1, -1]) { const n = MV(Tb.R, [sx, 0, 0]); if (faceOn(D, n)) { circ3(D, rl, TP(Tb, [sx * (W - 5.95), by, bz]), n, br, { fill: "#2c353c", stroke: INK, sw: Math.max(0.6, 0.9 * s) }, 16); circ3(D, rl, TP(Tb, [sx * (W - 5.9), by, bz]), n, 2.5, { fill: "#8d969d" }, 8); for (let k = 0; k < 4; k++) { const a = (brushOn ? -t * 14 : 0) + k * Math.PI / 2; line3(D, rl, TP(Tb, [sx * (W - 5.9), by + 3 * Math.sin(a), bz + 3 * Math.cos(a)]), TP(Tb, [sx * (W - 5.9), by + 9.5 * Math.sin(a), bz + 9.5 * Math.cos(a)]), { stroke: "#6f7e88", sw: Math.max(0.5, 0.8 * s) }); } } }
      }
      // ---- the orange beacon on a short mast at the back of the deck
      const bOn = !R0.sunk && (o.beacon === true || o.beacon == null || inRanges(o.beacon, t)) && !(o.fall && R0.impact != null && t > R0.impact + 0.25);
      addMesh(D, mCyl(2, 2, th + 34, th + 42, 8), TT(Tb, TF(I3, [0, 0, -L + 14])), { fill: trim, smooth: true, lw: 1.3 });
      const bc = addMesh(D, mCyl(5.2, 4.6, th + 42, th + 50, NS(5.2, s, 10, 16)), TT(Tb, TF(I3, [0, 0, -L + 14])), { fill: bOn ? "#ff8a1e" : "#9a4d12", smooth: true, lw: 1.6 });
      addMesh(D, mCyl(4.6, 1.2, th + 50, th + 53, NS(5, s, 10, 14)), TT(Tb, TF(I3, [0, 0, -L + 14])), { fill: bOn ? "#ffa64a" : "#9a4d12", smooth: true, lw: 1.4 });
      const rot = t * 2 * Math.PI * 1.4; // 1.4 turns / s
      if (bOn) { const nb = [Math.sin(rot), 0, Math.cos(rot)], c3 = TP(Tb, [0, th + 46, -L + 14]); const nw = MV(Tb.R, nb); if (faceOn(D, nw)) circ3(D, bc, v3.add(c3, v3.mul(nw, 5)), nw, 2.6, { fill: "#fff1c8" }, 10); }
      flushDL(E, D);
      // beacon light: a beam wedge sweeping round (screen projection of the rotating direction) + a flash when it faces the lens
      const bP = PJ(V, TP(Tb, [0, th + 46, -L + 14])), dir3 = MV(Tb.R, [Math.sin(rot), 0, Math.cos(rot)]), toward = DEPTH(V, dir3), sx2 = dir3[0] * V.r[0] + dir3[2] * V.r[2];
      if (bOn) {
        const len = 260 * s, wdt = 0.32 + 0.4 * Math.max(0, toward), a0 = Math.atan2(-0.12, sx2 || 1e-3), ex = bP[0] + Math.cos(a0) * len * Math.abs(sx2), ey = bP[1] + Math.sin(a0) * len * 0.4;
        const pxv = -(ey - bP[1]), pyv = ex - bP[0], pl = Math.hypot(pxv, pyv) || 1, hw = len * wdt * 0.25;
        E.beam.setAttribute("d", `M${f1(bP[0])},${f1(bP[1])} L${f1(ex + (pxv / pl) * hw)},${f1(ey + (pyv / pl) * hw)} L${f1(ex - (pxv / pl) * hw)},${f1(ey - (pyv / pl) * hw)} Z`);
        E.beam.setAttribute("opacity", f3(0.16 * Math.abs(sx2)));
        const fl = Math.pow(Math.max(0, toward), 6);
        E.halo.setAttribute("cx", f1(bP[0])); E.halo.setAttribute("cy", f1(bP[1])); E.halo.setAttribute("r", f1(Math.max(8, (10 + 26 * fl) * s))); E.halo.setAttribute("opacity", f3(0.22 + 0.5 * fl));
        E.halo2.setAttribute("cx", f1(bP[0])); E.halo2.setAttribute("cy", f1(bP[1])); E.halo2.setAttribute("r", f1(Math.max(3, (3 + 8 * fl) * s))); E.halo2.setAttribute("opacity", f3(0.3 + 0.6 * fl));
      } else { E.beam.setAttribute("opacity", 0); E.halo.setAttribute("opacity", 0); E.halo2.setAttribute("opacity", 0); }
      const lit = inRanges(o.lights, t) && !R0.sunk;
      E.lamp.forEach((e, k) => { const q = PJ(V, TP(Tb, [(k ? 1 : -1) * 8, th + 30, L - 11])); if (lit && faceOn(D, MV(Tb.R, [0, 0.5, 1]))) { e.setAttribute("cx", f1(q[0])); e.setAttribute("cy", f1(q[1])); e.setAttribute("r", f1(Math.max(3, 4 * s))); e.setAttribute("opacity", 0.8); } else e.setAttribute("opacity", 0); });
      if (R0.sunk >= 1) hideE(E);
    }
    OBJ.harbour_robot = { make: makeRobot, draw: drawRobot, pos: (o, t, S) => { const R0 = robotPose(o, t, S || o._stage); return { x: R0.p[0] + R0.off[0], y: R0.p[1] + R0.off[1], gy: R0.p[1], s: R0.s }; } };

    // ---- where an object is at t (for crowd `follow`): its kind's pos, a vehicle's path, a path / moves, else its x, y
    function objPosO(S, id, t) {
      const ob = S.objs.find((q) => q.o.id === id && !q.o._parent); if (!ob) return null;
      const o = ob.o, D0 = OBJ[o.type];
      if (o.type === "vehicle") { const q = tractorAt(o, t); return [q[0], q[1]]; }
      if (D0 && D0.pos) { const q = D0.pos(o, t, S); return Array.isArray(q) ? q : [q.x, q.gy ?? q.y]; }
      if (o.path || o.moves) return pathAtO(o, t);
      return o.x != null ? [o.x, o.y] : null;
    }
    // ================================================================ crowd phase `follow` — the dead trail a moving object
    // { at, behavior: "follow", obj: "<object id>", lag? (s, 1.0: the first one's delay behind it), gap? (s, 0.35 between members, by
    //   how near each one starts), spread? (0.45: × each member's offset from the crowd area's middle, kept as the herd's shape),
    //   speed? (px/s to catch up, 70), gait? ("shamble" | "run"), until? (s: the object stops being followed — default when it falls /
    //   stops for good; they stop where they got to), arms?: true (reaching after it) } — each member walks to a point that trails the
    //   object's path by its own delay; after `until` (or a later phase `idle` / `still` / `move`) they stand there and a later `move`
    //   phase starts from where they stopped. Works with zombie and human crowds (not animals).
    function followMount(S) {
      S.crowds.forEach((cw) => {
        const C = cw.C; if (C.kind === "animal" || !(C.phases || []).some((p) => p.behavior === "follow") && C.behavior !== "follow") return;
        const ph = crowdPhases(C), fi = ph.findIndex((p) => p.behavior === "follow"); if (fi < 0) return;
        const P = ph[fi], t0 = P.at > -1e8 ? P.at : 0, tEnd = fi + 1 < ph.length ? ph[fi + 1].at : 1e9;
        const ob = S.objs.find((q) => q.o.id === P.obj); const oo = ob && ob.o;
        let until = P.until ?? (oo && oo.fall ? oo.fall.at : null);
        if (until == null && oo) { const segs = (oo.path || oo.moves) ? segsO(oo).segs : []; until = segs.length ? Math.max(...segs.map((q) => q.t1)) : 1e9; }
        const cx = (C.area[0] + C.area[2]) / 2, cy = (C.area[1] + C.area[3]) / 2, m0 = cw.m, o0 = objPosO(S, P.obj, t0) || [cx, cy];
        const st = m0.map((m) => { const cs = crowdState(C, m, t0); return [cs.x, cs.y]; });
        const order = st.map((p, i) => [Math.hypot(p[0] - o0[0], p[1] - o0[1]), i]).sort((a, b) => a[0] - b[0]);
        const rank = []; order.forEach(([, i], r) => (rank[i] = r));
        const dt = 1 / 30, N = Math.ceil((S.shotDur + 0.5) / dt) + 2, sp = P.speed ?? 70;
        const tracks = m0.map((m, i) => {
          const del = (P.lag ?? 1.0) + rank[i] * (P.gap ?? 0.35) + ((m.ph * 7) % 1) * 0.15, off = [(m.x - cx) * (P.spread ?? 0.45), (m.y - cy) * (P.spread ?? 0.45) * 0.6];
          const tgt = (tt) => { // the trailing point — never closer than `keep` (figure units) to where the object is now
            const q = objPosO(S, P.obj, clamp(tt - del, t0, until)) || o0, c = objPosO(S, P.obj, Math.min(tt, until)) || o0, kp = (P.keep ?? 85) * scaleAt(S.plate, c[1], c[0]);
            let x = q[0] + off[0], y = q[1] + off[1]; const dx = x - c[0], dy = (y - c[1]) * 1.8, dd = Math.hypot(dx, dy);
            if (dd < kp) { const ux = dd > 1 ? dx / dd : st[i][0] >= c[0] ? 1 : -1, uy = dd > 1 ? dy / dd : 0; x = c[0] + ux * kp; y = c[1] + (uy * kp) / 1.8; }
            return [x, y];
          };
          const ramp = Math.max(0.8, Math.hypot(tgt(t0 + 1)[0] - st[i][0], tgt(t0 + 1)[1] - st[i][1]) / sp);
          const X = [], Y = [], Dd = [0]; let px = null;
          for (let k = 0; k < N; k++) {
            const tt = clamp(k * dt, t0, tEnd), w = smooth(clamp((tt - t0) / ramp, 0, 1)), q = tgt(tt), x = lerp(st[i][0], q[0], w), y = lerp(st[i][1], q[1], w);
            X.push(x); Y.push(y); if (px) Dd.push(Dd[Dd.length - 1] + Math.hypot(x - px[0], y - px[1])); px = [x, y];
          }
          return { X, Y, D: Dd, dt };
        });
        HID(C, "_fol", { P, t0, tEnd, tracks, fi });
        const prev = C._e25;
        const fn = (C2, m, mi, tz, plate, z) => {
          const F = C2._fol, Tk = F && F.tracks[mi];
          if (!Tk || tz < F.t0) return prev ? prev(C2, m, mi, tz, plate, z) : null;
          const ph2 = crowdPhases(C2); let i = 0; for (let k = 1; k < ph2.length; k++) if (tz >= ph2[k].at) i = k;
          const Pc = ph2[i], u = clamp(tz / Tk.dt, 0, Tk.X.length - 1.001), j = Math.floor(u), fr = u - j;
          let x = lerp(Tk.X[j], Tk.X[j + 1], fr), y = lerp(Tk.Y[j], Tk.Y[j + 1], fr), d = lerp(Tk.D[j], Tk.D[j + 1], fr);
          const vx = Tk.X[Math.min(Tk.X.length - 1, j + 3)] - Tk.X[Math.max(0, j - 3)], spd = (Tk.D[Math.min(Tk.D.length - 1, j + 3)] - Tk.D[Math.max(0, j - 3)]) / (6 * Tk.dt);
          let face = Math.abs(vx) > 0.5 ? (vx > 0 ? 1 : -1) : (m._folF || m.face);
          // a later phase: move from here (as the default crowd code does it), or stand / turn
          if (i > F.fi) {
            if (Pc.behavior === "move" && Pc.go) { const g = Pc.go, cx2 = (C2.area[0] + C2.area[2]) / 2, cy2 = (C2.area[1] + C2.area[3]) / 2, u2 = clamp((tz - (g.at || 0) - m.delay) / ((g.dur || 4) * m.speedJ), 0, 1), tx = (g.to ? g.to[0] : x) + (m.x - cx2) * (g.spread ?? 0.6) * 0.5, ty = (g.to ? g.to[1] : y) + (m.y - cy2) * (g.spread ?? 0.6) * 0.3; const x2 = lerp(x, tx, u2), y2 = lerp(y, ty, u2); d += Math.hypot(x2 - x, y2 - y); if (u2 > 0 && u2 < 1) face = tx > x ? 1 : -1; x = x2; y = y2; }
            if (Pc.face !== undefined && !(Pc.behavior === "move" && Pc.go)) face = typeof Pc.face === "number" ? Pc.face : Array.isArray(Pc.face) ? (Pc.face[0] > x ? 1 : -1) : face;
          } else if (Pc.face !== undefined && spd < 6 && tz > F.t0 + 0.5) face = typeof Pc.face === "number" ? Pc.face : face;
          m._folF = face;
          const ms = scaleAt(plate, y, x, C2.ground) * (C2.scale || 1), gait = Pc.gait || F.P.gait || "shamble";
          const movingNow = (i === F.fi && spd > 6) || (i > F.fi && Pc.behavior === "move" && Pc.go && clamp((tz - (Pc.go.at || 0) - m.delay) / ((Pc.go.dur || 4) * m.speedJ), 0, 1) < 1 && tz >= (Pc.go.at || 0) + m.delay);
          const sw = Math.sin((tz / (m.per || 2)) * 6.283 + m.ph);
          let pose;
          if (movingNow) { pose = (CYCLE[gait] || CYCLE.shamble)(d / strideAt(gait, ms) + m.ph); if (z && F.P.arms !== false && gait === "shamble") pose.arms = [{ a: 82 + 6 * Math.sin(tz * 5 + m.ph), e: -8 }, { a: 74 - 6 * Math.sin(tz * 5 + m.ph), e: -12 }]; }
          else { pose = z ? (Pc.behavior === "still" ? POSE.z_still() : POSE.z_stand()) : POSE.stand(); pose.sway = 2.4 * sw; }
          m.cy = y;
          draw(m.F, { x, y, s: ms, face, pose, expr: z ? "zombie" : Pc.expr || C2.expr, t: tz });
          return true;
        };
        C._e25 = fn;
      });
    }

    const toFrontO = (g, o) => { const S = o._stage; try { if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g); } catch (e) { /* validator */ } };
    const numA = (e, k, d) => { const v = e && e.getAttribute ? parseFloat(e.getAttribute(k)) : NaN; return Number.isFinite(v) ? v : d; };
    // ================================================================ glow `pattern` — a light flashing a signal in groups
    // glow { …, pattern: [3, 3] (flashes per group), unit? (0.22 s on), off? (0.22 s dark between flashes), pause? (1.0 s between groups),
    //   rest? (2.2 s after the whole pattern before it repeats), loop? (true), at? } — "three, then three again". Without `pattern` = as before.
    function patternOn(o, t) {
      const P = o.pattern, u = o.unit ?? 0.22, f = o.off ?? 0.22, pa = o.pause ?? 1.0, rs = o.rest ?? 2.2, ev = [];
      let c = 0; P.forEach((n, gi) => { for (let k = 0; k < n; k++) { ev.push([c, c + u]); c += u + (k < n - 1 ? f : 0); } c += gi < P.length - 1 ? pa : rs; });
      let tt = t - (o.at ?? 0); if (tt < 0) return false; if (o.loop !== false) tt %= c; else if (tt > c) return false;
      return ev.some(([a, b]) => tt >= a && tt < b);
    }
    { const g0 = OBJ.glow.draw; OBJ.glow.draw = (E, o, t, on, S) => { g0(E, o, t, on, S); if (o.pattern && on) { const k = patternOn(o, t), op = numA(E.e, "opacity", o.alpha ?? 0.8); E.e.setAttribute("opacity", k ? op.toFixed(3) : 0); } }; }
    // ================================================================ current `strength` / `link` — the flow dying (a sluice closing)
    // current { …, strength?: 0..1 | [[t, v]] (1 = full flow), link?: "<sluice_wheel id>" (strength = 1 − its `turn`) } — the streaks slow
    // (their travel integrates the strength) and fade out as it drops. Without them = as before.
    { const c0 = OBJ.current.draw; const strO = (o, t) => { if (o.link) { const S = o._stage, ob = S && S.objs.find((q) => q.o.id === o.link); return ob ? 1 - clamp(keyAt(ob.o.turn, t, 0), 0, 1) : 1; } return clamp(smK(o.strength, t, 1), 0, 1); };
      OBJ.current.draw = (E, o, t, on, S) => {
        if (o.strength == null && !o.link) return c0(E, o, t, on, S);
        let tt = 0; const n = Math.ceil(Math.max(0, t) * 20); for (let i = 0; i < n; i++) tt += strO(o, (i + 0.5) / 20) / 20;
        c0(E, o, tt, on, S); const k = strO(o, t), fade = smooth(clamp(k / 0.35, 0, 1));
        for (const p of E.P) p.e.setAttribute("opacity", (numA(p.e, "opacity", 0) * fade).toFixed(3));
      }; }
    // ================================================================ tablet_ui `cracked` — a cracked corner, the screen still lit
    // tablet_ui { …, cracked?: true | "tr" | "tl" | "br" | "bl" (which corner; true = "tr"), crackSeed? } — a star of jagged cracks across one
    // corner of the glass, over the app (the app keeps drawing under it). The held prop `tablet { cracked: true }` is the rig's.
    { const m0 = OBJ.tablet_ui.make; OBJ.tablet_ui.make = (g, o, id) => { const E = m0(g, o, id); if (o.cracked && E && E.D) crackOverlay(E.D, E.W, E.H, o.cracked === true ? "tr" : o.cracked, o.crackSeed ?? 3); return E; }; }
    function crackOverlay(par, W, H, corner, seed) {
      const G = el("g", {}, par), r = rng(hash("crk" + seed)), sx = /l/.test(corner) ? -1 : 1, sy = /b/.test(corner) ? 1 : -1;
      const ox = sx * (W / 2 - W * 0.13), oy = sy * (H / 2 - H * 0.17), lines = [];
      for (let k = 0; k < 9; k++) { const a = (k / 9) * 2 * Math.PI + r() * 0.5, L = (0.25 + 0.75 * r()) * W * 0.26; let x = ox, y = oy, d = `M${f1(x)},${f1(y)}`; const segs = 4 + Math.floor(r() * 3); for (let j = 0; j < segs; j++) { const aa = a + (r() - 0.5) * 0.7; x += Math.cos(aa) * L / segs; y += Math.sin(aa) * L / segs; d += ` L${f1(x)},${f1(y)}`; } lines.push(d); }
      let ring = ""; for (const rr of [W * 0.035, W * 0.075]) { let first = true; for (let k = 0; k <= 9; k++) { const a = (k / 9) * 2 * Math.PI, q = rr * (0.8 + 0.4 * r()); ring += `${first ? "M" : "L"}${f1(ox + Math.cos(a) * q)},${f1(oy + Math.sin(a) * q * 0.9)}`; first = false; } }
      const D = lines.join(" ") + " " + ring;
      el("path", { d: D, fill: "none", stroke: "#0b0d0f", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.55 }, G);
      el("path", { d: D, fill: "none", stroke: "#eef6fb", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.9 }, G);
      el("circle", { cx: f1(ox), cy: f1(oy), r: f1(W * 0.014), fill: "#eef6fb", opacity: 0.85 }, G);
      return G;
    }
    // ================================================================ FACE_SCAN — a door / console opening "for her face"
    // { type: "face_scan", x, y (the face, stage px) | follow: "<actor>" (its head), r? (px, 34), at, dur? (1.1 s scanning), ok? (true: green
    //   tick ring | false: red, two blinks), panel?: [x, y] (the wall scanner: a small dark panel that lights cyan → green and throws a faint
    //   fan of light at the face), hold? (0.9 s the result stays) } — corner brackets round the face, a cyan scan line sweeping down and
    //   up, then the result. Pair with the door's `rolldoor` / `hinge` / `slidedoor` opening at at + dur and a soft chime.
    function makeScan(g, o) {
      toFrontO(g, o); const E = { G: el("g", { opacity: 0 }, g) };
      E.fan = el("path", { fill: "#5fe3ff", opacity: 0 }, E.G);
      E.pan = el("rect", { rx: 3, fill: "#1d2226", stroke: INK, "stroke-width": 2 }, E.G); E.panL = el("rect", { rx: 2 }, E.G);
      E.br = el("path", { fill: "none", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      E.ln = el("path", { fill: "none", stroke: "#bff6ff", "stroke-width": 3, "stroke-linecap": "round" }, E.G);
      E.ring = el("circle", { fill: "none", "stroke-width": 4 }, E.G); E.tick = el("path", { fill: "none", "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      return E;
    }
    function drawScan(E, o, t, on) {
      const a = o.at ?? 0, d = o.dur ?? 1.1, hold = o.hold ?? 0.9, tau = t - a;
      if (!on || tau < 0 || tau > d + hold + 0.3) { E.G.setAttribute("opacity", 0); return; }
      const fp = followPt(o), x = fp ? fp[0] : o.x, y = fp ? fp[1] : o.y, r = o.r ?? 34, done = tau >= d, ok = o.ok !== false;
      const col = !done ? "#5fe3ff" : ok ? "#59e08a" : Math.floor((tau - d) / 0.15) % 2 ? "#5a1b16" : "#ff3b2f";
      E.G.setAttribute("opacity", f3(clamp(tau / 0.15, 0, 1) * (1 - clamp((tau - d - hold) / 0.3, 0, 1))));
      const w = r, h = r * 1.2, k = r * 0.35;
      E.br.setAttribute("d", `M${f1(x - w)},${f1(y - h + k)} L${f1(x - w)},${f1(y - h)} L${f1(x - w + k)},${f1(y - h)} M${f1(x + w - k)},${f1(y - h)} L${f1(x + w)},${f1(y - h)} L${f1(x + w)},${f1(y - h + k)} M${f1(x + w)},${f1(y + h - k)} L${f1(x + w)},${f1(y + h)} L${f1(x + w - k)},${f1(y + h)} M${f1(x - w + k)},${f1(y + h)} L${f1(x - w)},${f1(y + h)} L${f1(x - w)},${f1(y + h - k)}`);
      E.br.setAttribute("stroke", col);
      if (!done) { const u = (tau / d) * 2, v = u < 1 ? u : 2 - u, ly = y - h + 2 * h * smooth(v); E.ln.setAttribute("d", `M${f1(x - w + 4)},${f1(ly)} L${f1(x + w - 4)},${f1(ly)}`); E.ln.setAttribute("opacity", 0.95); } else E.ln.setAttribute("opacity", 0);
      if (done) { const u = clamp((tau - d) / 0.5, 0, 1); E.ring.setAttribute("cx", f1(x)); E.ring.setAttribute("cy", f1(y)); E.ring.setAttribute("r", f1(r * (1.1 + 0.7 * u))); E.ring.setAttribute("stroke", col); E.ring.setAttribute("opacity", f3(1 - u));
        E.tick.setAttribute("d", ok ? `M${f1(x - r * 0.45)},${f1(y + r * 0.05)} L${f1(x - r * 0.1)},${f1(y + r * 0.4)} L${f1(x + r * 0.5)},${f1(y - r * 0.35)}` : `M${f1(x - r * 0.4)},${f1(y - r * 0.4)} L${f1(x + r * 0.4)},${f1(y + r * 0.4)} M${f1(x + r * 0.4)},${f1(y - r * 0.4)} L${f1(x - r * 0.4)},${f1(y + r * 0.4)}`); E.tick.setAttribute("stroke", col); E.tick.setAttribute("opacity", 0.95); }
      else { E.ring.setAttribute("opacity", 0); E.tick.setAttribute("opacity", 0); }
      if (o.panel) { const [px, py] = o.panel, pw = r * 0.7, ph2 = r * 0.9; E.pan.setAttribute("x", f1(px - pw / 2)); E.pan.setAttribute("y", f1(py - ph2 / 2)); E.pan.setAttribute("width", f1(pw)); E.pan.setAttribute("height", f1(ph2)); E.pan.setAttribute("opacity", 1);
        E.panL.setAttribute("x", f1(px - pw * 0.3)); E.panL.setAttribute("y", f1(py - ph2 * 0.3)); E.panL.setAttribute("width", f1(pw * 0.6)); E.panL.setAttribute("height", f1(ph2 * 0.35)); E.panL.setAttribute("fill", col); E.panL.setAttribute("opacity", 1);
        E.fan.setAttribute("d", `M${f1(px)},${f1(py)} L${f1(x - w * 0.8)},${f1(y - h * 0.7)} L${f1(x - w * 0.8)},${f1(y + h * 0.7)} Z`); E.fan.setAttribute("opacity", !done ? 0.12 : 0); E.fan.setAttribute("fill", col);
      } else { E.pan.setAttribute("opacity", 0); E.panL.setAttribute("opacity", 0); E.fan.setAttribute("opacity", 0); }
    }
    OBJ.face_scan = { make: (g, o) => makeScan(g, o), draw: (E, o, t, on) => drawScan(E, o, t, on) };
    // ================================================================ CHARGE_SET — quarry charges taped to a wall, wired up
    // { type: "charge_set", points: [[x, y], …] (each cluster on the wall, stage px), s? (px per figure unit: default the plate scale at
    //   each point), n? (3 red cylinders per cluster), color? ("#c8322a"), at? (the first cluster is there), step? (s, 0: wired one after
    //   another), wire_to?: [x, y] (where the wire runs off: the site radio / the firing box), armed?: t (each cap's LED blinks red from t),
    //   blast?: t (gone from t — pair with `explosion` / the collapse) } — 2-D, on the wall plane (back layer unless `layer: "actors"`).
    function makeCharges(g, o) {
      const E = { G: el("g", {}, g), C: [] }, col = o.color || "#c8322a", n = o.n ?? 3;
      E.wire = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G); E.wire2 = el("path", { fill: "none", stroke: "#b8322a", "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      for (const p of o.points || []) {
        const c = { g: el("g", {}, E.G) };
        for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 3.6; el("path", { d: `M${x - 1.6},-6 L${x + 1.6},-6 L${x + 1.6},6 L${x - 1.6},6 Z`, fill: col, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, c.g); el("ellipse", { cx: x, cy: -6, rx: 1.6, ry: 0.6, fill: shadeHex(col, 1.3), stroke: INK, "stroke-width": 0.4 }, c.g); el("path", { d: `M${x - 0.8},-4.6 L${x - 0.8},4.6`, stroke: shadeHex(col, 1.45), "stroke-width": 0.5, opacity: 0.8 }, c.g); }
        const hw = (n * 3.6) / 2 + 0.6; el("path", { d: `M${-hw},-1.4 L${hw},-1.4 L${hw},1.4 L${-hw},1.4 Z M${-hw},3.2 L${hw},3.2 L${hw},4.6 L${-hw},4.6 Z`, fill: "#9aa0a5", stroke: INK, "stroke-width": 0.45, opacity: 0.95 }, c.g); // grey tape bands
        el("path", { d: "M-1.6,-8.4 L1.6,-8.4 L1.6,-6 L-1.6,-6 Z", fill: "#1f2225", stroke: INK, "stroke-width": 0.45 }, c.g); // the cap
        c.led = el("circle", { cx: 0, cy: -7.2, r: 0.6, fill: "#5a1b16" }, c.g); c.halo = el("circle", { cx: 0, cy: -7.2, r: 2.2, fill: "#ff3b2f", opacity: 0 }, c.g);
        E.C.push(c);
      }
      return E;
    }
    function drawCharges(E, o, t, on, S) {
      if (o.layer === "actors") adoptO(E, o, S);
      const pts = o.points || [], a = o.at ?? 0, st = o.step ?? 0, gone = o.blast != null && t >= o.blast;
      E.G.setAttribute("opacity", on && !gone ? 1 : 0); if (!on || gone) return;
      o._z = o.z ?? Math.max(...pts.map((p) => p[1]));
      let wd = "", shown = [];
      pts.forEach((p, i) => { const c = E.C[i], vis = t >= a + i * st, s = o.s || scaleAt(S.plate, p[1] + 60, p[0]) * 0.9; c.g.setAttribute("opacity", vis ? 1 : 0); c.g.setAttribute("transform", `translate(${f1(p[0])},${f1(p[1])}) scale(${f3(s * 1.6)})`); if (vis) shown.push([p[0], p[1] - 8.4 * s * 1.6, s]);
        const arm = o.armed != null && t >= o.armed, bl = arm && Math.floor((t - o.armed) * 2.4 + i * 0.3) % 2 === 0; c.led.setAttribute("fill", bl ? "#ff5a4a" : "#5a1b16"); c.halo.setAttribute("opacity", bl ? 0.5 : 0); });
      const all = o.wire_to && shown.length === pts.length ? [...shown, [o.wire_to[0], o.wire_to[1], shown.length ? shown[shown.length - 1][2] : 1]] : shown;
      for (let i = 1; i < all.length; i++) { const [x0, y0, s0] = all[i - 1], [x1, y1] = all[i], sag = Math.max(10, 0.12 * Math.hypot(x1 - x0, y1 - y0)) + 6 * s0; wd += `${i === 1 ? `M${f1(x0)},${f1(y0)}` : ""} Q${f1((x0 + x1) / 2)},${f1(Math.max(y0, y1) + sag)} ${f1(x1)},${f1(y1)}`; }
      const sw = Math.max(1.2, 1.2 * (shown[0] ? shown[0][2] : 1));
      E.wire.setAttribute("d", wd); E.wire.setAttribute("stroke-width", f2(sw + 1.4)); E.wire2.setAttribute("d", wd); E.wire2.setAttribute("stroke-width", f2(sw));
    }
    OBJ.charge_set = { make: (g, o) => makeCharges(g, o), draw: (E, o, t, on, S) => drawCharges(E, o, t, on, S) };
    // ================================================================ WALL_NOTES — dated paper notes taped up a wall
    // { type: "wall_notes", notes: [{ x, y (centre), w? (px, 70), h? (w × 0.8), rot? (deg), date: "DAY 61", lines?: ["one line", …],
    //   color? ("#f1ead6"), ink? ("#23324a"), at? }], s? (× every size), flutter? (true: a faint stir), tape? (true) } — small cream notes
    // with a strip of tape, the date written big in the hand font, a line or two under it (short words: they must read). Sorted with
    // the plate (back layer); `front: true` draws them over the actors (a close insert).
    function makeNotes(g, o) {
      const E = { G: el("g", {}, g), N: [] }, k = o.s ?? 1;
      for (const nt of o.notes || []) {
        const w = (nt.w ?? 70) * k, h = (nt.h ?? w * 0.8), G = el("g", {}, E.G), ink = nt.ink || o.ink || "#23324a";
        el("path", { d: `M${f1(-w / 2 + 3)},${f1(-h / 2 + 4)} L${f1(w / 2 + 3)},${f1(-h / 2 + 4)} L${f1(w / 2 + 3)},${f1(h / 2 + 4)} L${f1(-w / 2 + 3)},${f1(h / 2 + 4)} Z`, fill: "#000", opacity: 0.22 }, G);
        el("path", { d: `M${f1(-w / 2)},${f1(-h / 2)} L${f1(w / 2)},${f1(-h / 2 + 1)} L${f1(w / 2 - 1)},${f1(h / 2)} L${f1(-w / 2 + 1)},${f1(h / 2 - 1)} Z`, fill: nt.color || "#f1ead6", stroke: INK, "stroke-width": Math.max(1, w * 0.02), "stroke-linejoin": "round" }, G);
        if (o.tape !== false) el("path", { d: `M${f1(-w * 0.18)},${f1(-h / 2 - h * 0.1)} L${f1(w * 0.2)},${f1(-h / 2 - h * 0.08)} L${f1(w * 0.19)},${f1(-h / 2 + h * 0.1)} L${f1(-w * 0.19)},${f1(-h / 2 + h * 0.09)} Z`, fill: "#e6d9b0", opacity: 0.85, stroke: "#9c8f6a", "stroke-width": 0.8 }, G);
        const fs = Math.max(8, h * 0.3), t1 = el("text", { x: 0, y: f1(-h / 2 + h * 0.42), "text-anchor": "middle", "font-family": "H2Hand, 'Segoe Print', cursive", "font-weight": 700, "font-size": f1(fs), fill: ink }, G); t1.textContent = nt.date || "";
        // 2026-11-11: date baseline 0.42 / lines 0.705 + 0.21 i (size 0.58) — the date and line text boxes no longer touch (hyperframes content_overlap)
        (nt.lines || []).slice(0, 2).forEach((ln, i) => { const tx = el("text", { x: 0, y: f1(-h / 2 + h * (0.705 + 0.21 * i)), "text-anchor": "middle", "font-family": "H2Hand, 'Segoe Print', cursive", "font-size": f1(fs * 0.58), fill: ink }, G); tx.textContent = ln; });
        E.N.push({ G, nt, ph: (hash(String(nt.date) + nt.x) % 100) / 16 });
      }
      return E;
    }
    function drawNotes(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      for (const N of E.N) { const nt = N.nt, vis = t >= (nt.at ?? -1e9), fl = o.flutter === false ? 0 : 0.8 * Math.sin(t * 1.7 + N.ph); N.G.setAttribute("opacity", vis ? 1 : 0); N.G.setAttribute("transform", `translate(${f1(nt.x)},${f1(nt.y)}) rotate(${f2((nt.rot ?? 0) + fl)})`); }
    }
    OBJ.wall_notes = { make: (g, o) => { if (o.front) toFrontO(g, o); return makeNotes(g, o); }, draw: (E, o, t, on) => drawNotes(E, o, t, on) };
    // ================================================================ SKETCH — a charcoal drawing on a wall, drawn stroke by stroke
    // { type: "sketch", x, y (top-left), w, h (px), art?: "lighthouse_stair" (built in) | strokes: [[[u, v], …], …] (polylines in 0..1 of the
    //   box), at, dur (s for the whole drawing; strokes in order, by length), color? ("#2b2a28"), width? (px, w × 0.008), rough? (true: a
    //   second faint pass beside each line), tip?: true (a small charcoal smudge at the drawing point) } — use it where a character draws
    //   (pose `write_board` facing the wall, the hand at the tip): "Mara draws the lighthouse stair on the wall".
    const SKETCH_ART = {
      lighthouse_stair: [
        [[0.25, 0.95], [0.75, 0.95]], [[0.38, 0.95], [0.42, 0.26]], [[0.62, 0.95], [0.58, 0.26]],
        [[0.47, 0.95], [0.47, 0.87], [0.53, 0.87], [0.53, 0.95]],
        [[0.57, 0.92], [0.43, 0.84], [0.57, 0.76], [0.43, 0.68], [0.57, 0.6], [0.43, 0.52], [0.57, 0.44], [0.43, 0.36], [0.55, 0.29]],
        [[0.35, 0.26], [0.65, 0.26]], [[0.36, 0.26], [0.36, 0.23], [0.64, 0.23], [0.64, 0.26]],
        [[0.44, 0.23], [0.44, 0.13], [0.56, 0.13], [0.56, 0.23]], [[0.42, 0.13], [0.5, 0.07], [0.58, 0.13]],
        [[0.59, 0.16], [0.8, 0.1]], [[0.59, 0.19], [0.82, 0.21]], [[0.41, 0.16], [0.2, 0.1]], [[0.41, 0.19], [0.18, 0.21]],
        [[0.3, 0.9], [0.3, 0.42]], [[0.27, 0.46], [0.3, 0.42], [0.33, 0.46]],
      ],
    };
    function makeSketch(g, o) {
      if (o.front) toFrontO(g, o);
      const E = { G: el("g", {}, g) }, col = o.color || "#2b2a28", w0 = o.width ?? Math.max(2, o.w * 0.008), r = rng(hash("sk" + (o.seed ?? 1)));
      const St = (o.strokes || SKETCH_ART[o.art || "lighthouse_stair"] || []).map((pl) => pl.map(([u, v]) => [o.x + u * o.w, o.y + v * o.h]));
      E.S = St.map((pl) => { const cum = [0]; for (let i = 1; i < pl.length; i++) cum.push(cum[i - 1] + Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1])); const jit = pl.map(() => [(r() - 0.5) * w0 * 1.6, (r() - 0.5) * w0 * 1.6]);
        return { pl, cum, L: cum[cum.length - 1], jit, a: el("path", { fill: "none", stroke: col, "stroke-width": f2(w0), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.88 }, E.G), b: o.rough === false ? null : el("path", { fill: "none", stroke: col, "stroke-width": f2(w0 * 0.55), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.4 }, E.G) }; });
      E.L = E.S.reduce((a, q) => a + q.L, 0); E.tip = el("circle", { r: f2(w0 * 1.3), fill: col, opacity: 0 }, E.G);
      return E;
    }
    const partD = (pl, cum, len, jit) => { let d = `M${f1(pl[0][0] + (jit ? jit[0][0] : 0))},${f1(pl[0][1] + (jit ? jit[0][1] : 0))}`, end = pl[0]; for (let i = 1; i < pl.length; i++) { if (cum[i] <= len) { end = pl[i]; d += ` L${f1(pl[i][0] + (jit ? jit[i][0] : 0))},${f1(pl[i][1] + (jit ? jit[i][1] : 0))}`; } else { const u = (len - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); end = [lerp(pl[i - 1][0], pl[i][0], u), lerp(pl[i - 1][1], pl[i][1], u)]; d += ` L${f1(end[0])},${f1(end[1])}`; break; } } return { d, end }; };
    function drawSketch(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const a = o.at ?? 0, d = o.dur ?? 6; let left = E.L * clamp((t - a) / d, 0, 1), tipP = null;
      for (const q of E.S) { if (left <= 0.01) { q.a.setAttribute("d", ""); if (q.b) q.b.setAttribute("d", ""); continue; } const ln = Math.min(q.L, left), R = partD(q.pl, q.cum, ln, null); q.a.setAttribute("d", R.d); if (q.b) q.b.setAttribute("d", partD(q.pl, q.cum, ln, q.jit).d); if (ln < q.L) tipP = R.end; left -= q.L; }
      if (tipP && o.tip !== false) { E.tip.setAttribute("cx", f1(tipP[0])); E.tip.setAttribute("cy", f1(tipP[1])); E.tip.setAttribute("opacity", 0.7); } else E.tip.setAttribute("opacity", 0);
      E.tipPt = tipP;
    }
    OBJ.sketch = { make: (g, o) => makeSketch(g, o), draw: (E, o, t, on) => drawSketch(E, o, t, on) };
    // ================================================================ SCRATCHES — fresh gouge marks on stone / a gate
    // { type: "scratches", x, y (top of the first mark), n? (3), len? (px, 46), angle? (deg from horizontal, 72), gap? (px, 10), w? (px, 4),
    //   at? (cut in then, one after another over `dur`), dur? (0.5), color? ("#ece4d2": pale fresh stone), dark? ("#2f2a25") } — tapered
    //   pale strokes with a thin dark lip: "three fresh scratch marks on the gate stone". Back layer (on the plate).
    function makeScr(g, o) { const E = { G: el("g", {}, g), M: [] }; for (let i = 0; i < (o.n ?? 3); i++) E.M.push({ dk: el("path", { fill: o.dark || "#2f2a25", opacity: 0.8 }, E.G), lt: el("path", { fill: o.color || "#ece4d2" }, E.G) }); return E; }
    function drawScr(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const n = E.M.length, L = o.len ?? 46, ang = (o.angle ?? 72) * D2R, gap = o.gap ?? 10, w = o.w ?? 4, a = o.at, d = o.dur ?? 0.5;
      E.M.forEach((M, i) => {
        const u = a == null ? 1 : clamp((t - a - (i * d) / n) / (d / n), 0, 1), x0 = o.x + i * gap, y0 = o.y + i * 2, dx = Math.cos(ang) * L * u, dy = Math.sin(ang) * L * u, nx = -Math.sin(ang), ny = Math.cos(ang);
        if (u <= 0) { M.dk.setAttribute("d", ""); M.lt.setAttribute("d", ""); return; }
        const tri = (k, ox, oy) => `M${f1(x0 + ox - nx * k * 0.15)},${f1(y0 + oy - ny * k * 0.15)} L${f1(x0 + ox + nx * k * 0.5)},${f1(y0 + oy + ny * k * 0.5)} L${f1(x0 + ox + dx * 0.55 + nx * k * 0.45)},${f1(y0 + oy + dy * 0.55 + ny * k * 0.45)} L${f1(x0 + ox + dx)},${f1(y0 + oy + dy)} L${f1(x0 + ox + dx * 0.5 - nx * k * 0.4)},${f1(y0 + oy + dy * 0.5 - ny * k * 0.4)} Z`;
        M.dk.setAttribute("d", tri(w, nx * 1.4, ny * 1.4)); M.lt.setAttribute("d", tri(w, 0, 0));
      });
    }
    OBJ.scratches = { make: (g, o) => makeScr(g, o), draw: (E, o, t, on) => drawScr(E, o, t, on) };
    // ================================================================ SLUICE_WHEEL — the iron handwheel that shuts a sluice gate
    // { type: "sluice_wheel", id, x, y (hub, stage px), r? (px rim radius, 46), tilt? (0..1: 1 = face-on, 0.35 = seen from the side; 0.9),
    //   turn?: [[t, 0..1]] (0 = open … 1 = shut), turns? (3 full turns over 0 → 1), dir? (1 = clockwise as seen), color? ("#3d4247"), rust?
    //   (true), stem? (px: the threaded stem down from the hub to the gate), gate?: { x, y (its top when open), w, h, drop (px it moves
    //   down when shut), color? } (a steel gate panel sliding down in its frame), spokes? (6), back?: colour (+ backAlpha: a disc inside
    //   the rim — over a wheel painted on the plate, so its still spokes do not show through; or hide it with `plate_patch`), z? } — sorted with the actors at y + r (`z` to put the
    //   turning figure behind it). Link a `current` to it (`link: "<id>"`) so the flow dies as it shuts. Turning: the actor in pose
    //   `heave` / `pull` with `hands` on the rim (two points opposite each other), cycle `crank` for a long turn.
    function makeSluice(g, o) {
      const E = { G: el("g", {}, g) }, col = o.color || "#3d4247";
      if (o.gate) { E.gate = el("path", { fill: o.gate.color || "#5c6670", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.G); E.gateL = el("path", { fill: "none", stroke: shadeHex(o.gate.color || "#5c6670", 0.7), "stroke-width": 1.6 }, E.G); }
      if (o.stem) { E.stemI = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G); E.stem = el("path", { fill: "none", stroke: "#8a9299", "stroke-linecap": "round" }, E.G); }
      if (o.back) E.back = el("ellipse", { fill: o.back, stroke: "none", opacity: o.backAlpha ?? 1 }, E.G); // hides a painted wheel's spokes
      E.rimI = el("ellipse", { fill: "none", stroke: INK }, E.G); E.rim = el("ellipse", { fill: "none", stroke: col }, E.G); E.rimH = el("ellipse", { fill: "none", stroke: shadeHex(col, 1.6), opacity: 0.6 }, E.G);
      E.spI = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G); E.sp = el("path", { fill: "none", stroke: col, "stroke-linecap": "round" }, E.G);
      E.hub = el("ellipse", { fill: shadeHex(col, 1.2), stroke: INK, "stroke-width": 2 }, E.G);
      E.knob = el("ellipse", { fill: "#6b4a2a", stroke: INK, "stroke-width": 2 }, E.G);
      E.rust = o.rust === false ? null : el("path", { fill: "none", stroke: "#8a4a22", "stroke-linecap": "round", opacity: 0.55 }, E.G);
      return E;
    }
    function drawSluice(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return; adoptO(E, o, S);
      const r = o.r ?? 46, ti = o.tilt ?? 0.9, v = clamp(keyAt(o.turn, t, 0), 0, 1), ang = v * (o.turns ?? 3) * 2 * Math.PI * (o.dir ?? 1), x = o.x, y = o.y, lw = Math.max(3, r * 0.12);
      o._z = o.z ?? y + r;
      const P = (a, rr) => [x + Math.cos(a) * rr * ti, y + Math.sin(a) * rr];
      if (E.gate) { const G = o.gate, gy = G.y + (G.drop ?? G.h * 0.8) * v; E.gate.setAttribute("d", `M${f1(G.x)},${f1(gy)} L${f1(G.x + G.w)},${f1(gy)} L${f1(G.x + G.w)},${f1(gy + G.h)} L${f1(G.x)},${f1(gy + G.h)} Z`); let dl = ""; for (let k = 1; k < 4; k++) dl += `M${f1(G.x + 4)},${f1(gy + (G.h * k) / 4)} L${f1(G.x + G.w - 4)},${f1(gy + (G.h * k) / 4)} `; E.gateL.setAttribute("d", dl); }
      if (E.stem) { const d = `M${f1(x)},${f1(y)} L${f1(x)},${f1(y + o.stem)}`; E.stemI.setAttribute("d", d); E.stemI.setAttribute("stroke-width", f1(lw * 0.9 + 2)); E.stem.setAttribute("d", d); E.stem.setAttribute("stroke-width", f1(lw * 0.9)); }
      for (const [e, w] of [[E.rimI, lw + 3], [E.rim, lw], [E.rimH, lw * 0.3]]) { e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("rx", f1(r * ti)); e.setAttribute("ry", f1(r)); e.setAttribute("stroke-width", f1(w)); }
      if (E.back) { E.back.setAttribute("cx", f1(x)); E.back.setAttribute("cy", f1(y)); E.back.setAttribute("rx", f1(r * ti)); E.back.setAttribute("ry", f1(r)); }
      const nsp = o.spokes ?? 6; let sd = ""; for (let k = 0; k < nsp; k++) { const a = ang + (k / nsp) * 2 * Math.PI, p0 = P(a, r * 0.16), p1 = P(a, r * 0.96); sd += `M${f1(p0[0])},${f1(p0[1])} L${f1(p1[0])},${f1(p1[1])} `; }
      E.spI.setAttribute("d", sd); E.spI.setAttribute("stroke-width", f1(lw * 0.7 + 2.6)); E.sp.setAttribute("d", sd); E.sp.setAttribute("stroke-width", f1(lw * 0.7));
      E.hub.setAttribute("cx", f1(x)); E.hub.setAttribute("cy", f1(y)); E.hub.setAttribute("rx", f1(r * 0.2 * ti)); E.hub.setAttribute("ry", f1(r * 0.2));
      const kp = P(ang + 0.3, r); E.knob.setAttribute("cx", f1(kp[0])); E.knob.setAttribute("cy", f1(kp[1])); E.knob.setAttribute("rx", f1(lw * 0.9 * ti + 1)); E.knob.setAttribute("ry", f1(lw * 0.9));
      if (E.rust) { let rd = ""; for (const a0 of [0.7, 2.5, 4.4]) { const a = ang + a0, p0 = P(a, r), p1 = P(a + 0.35, r); rd += `M${f1(p0[0])},${f1(p0[1])} L${f1(p1[0])},${f1(p1[1])} `; } E.rust.setAttribute("d", rd); E.rust.setAttribute("stroke-width", f1(lw * 0.6)); }
    }
    OBJ.sluice_wheel = { make: (g, o) => makeSluice(g, o), draw: (E, o, t, on, S) => drawSluice(E, o, t, on, S) };
    // ================================================================ boat kind `skiff` — a small white open motor boat with an outboard
    // boat { kind: "skiff", … every boat key (moves, run = outboard running: exhaust + wake, bob, tilt, turn, lights) , color? ("#f2f3f1"),
    //   boot? ("#2b3036": the rub strake + the boot stripe), motor? ("#2b3036") } — ≈ 4.8 m (L 270): low sheer rising to a raised bow, a
    // small centre console with a windscreen, a grab rail, the outboard on the transom (its leg down into the water). Seats: `helm`
    // (standing at the console), `bow` (forward — the dog: pose `paws_up` puts its head and paws over the bow), `sit1`, `stern`.
    BOAT.skiff = { L: 270, lw: 2.6, color: "#f2f3f1", wl: [-130, 136], keel: 14, sway: 1.25, vRef: 55, exhaust: [-150, -40], navR: 3,
      seats: { helm: [-40, -14], bow: [92, -18], sit1: [24, -14], stern: [-104, -12] }, sit: ["sit1", "stern"], alias: { sit2: "sit1", mid1: "sit1" },
      hands: { helm: [[17, -57], [19, -58]] }, gun: (x) => -28 - (x > 0 ? 14 : 2) * (x / 132) * (x / 132), hooks: [[-110, -40], [100, -50]], nav: [] };
    BOAT_DRAW.skiff = (H, M, o) => {
      const col = o.color || M.color, boot = o.boot || "#2b3036", mot = o.motor || "#2b3036", gy = M.gun;
      const sheer = (x0, x1, dy, n) => { let d = ""; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; d += `${i ? " L" : "M"}${f1(x)},${f1(gy(x) + dy)}`; } return d; };
      // the outboard motor on the transom (behind the hull side): cowling, leg into the water, a tiller
      H.P("M-150,-58 L-128,-60 L-124,-34 L-150,-32 Z", "#e9ebe9", 1.8); H.P("M-150,-40 L-124,-41 L-124,-34 L-150,-32 Z", mot, 1.4);
      H.P("M-144,-32 L-132,-32 L-134,14 L-142,14 Z", mot, 1.6); H.line("M-128,-50 L-104,-56", mot, 4.2, 2.2);
      // the far inner wall toward the bow, then the hull: square transom, curved keel, raised bow
      H.P(`M60,${f1(gy(60))} L130,${f1(gy(130) - 3)} L126,${f1(gy(126) + 6)} L60,${f1(gy(60) + 5)} Z`, shadeHex(col, 0.78), 1.4);
      H.P(`M-130,${f1(gy(-130))} L-128,8 C-60,16 50,16 96,8 C116,2 132,-14 136,${f1(gy(136))} ` + sheer(136, -130, 0, 26).replace(/^M/, "L") + " Z", col);
      H.line("M-127,0 C-60,6 50,6 100,0", boot, 0, 3);
      H.line(sheer(-130, 136, 0, 26), boot, M.lw + 2.6, 3);
      H.line(`M-130,${f1(gy(-130))} L-128,8`, shadeHex(col, 0.7), 0, 1.6);
      // the centre console with a windscreen + a grab rail on the bow
      H.P(`M-30,${f1(gy(-30))} L-28,-52 L-6,-54 L-4,${f1(gy(-4))} Z`, col, 1.8);
      H.glass("M-26,-52 L-18,-70 L-10,-70 L-8,-54 Z", null, true);
      H.line(`M70,${f1(gy(70) - 10)} L128,${f1(gy(128) - 10)} M76,${f1(gy(76))} L76,${f1(gy(76) - 10)} M122,${f1(gy(122))} L122,${f1(gy(122) - 10)}`, "#cfd5da", 3.6, 1.6);
    };

    // ================================================================ the fort collapse kit (Day 107): hill_sink, wall_fall, dust_wave
    // Reuses the plate itself (the painted hill / wall cut out of it and moved), code stones, and a puff dust cloud that hides the swap
    // to a painted after-state twin (`after` / a `plate_fade` in the next beat). Pair with `explosion` (the charge flash), `fx.shake`
    // (a collapse is a big world event: shake allowed), the crowd `kill` / burial, sfx `bridge-collapse` / `quarry-blast-boom`.
    let uidO = 0; const idO = (p) => `${p}${++uidO}`;
    const clipO = (par, d) => { const id = idO("o33c"), cp = el("clipPath", { id }, el("defs", {}, par)); el("path", { d }, cp); return `url(#${id})`; };
    const polyDO = (P) => "M" + P.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z";
    // dust: { x0, x1, y (base line), at, rise? (0.9 s), h? (px, 160), hang? (3.5 s), toward? (px the front rolls down-screen: at the camera),
    //   side? (px it spreads sideways), n? (26), color? ("#bdb2a0"), alpha? (0.9), grow? (1.6: puffs swell as they roll), seed? }
    function makeDust(par, n, col) { // soft puffs: a radial gradient (dense core → clear edge), a darker under-shade
      const id = idO("o33g"), gr = el("radialGradient", { id, cx: "50%", cy: "42%", r: "55%" }, el("defs", {}, par)), c = col || "#bdb2a0";
      el("stop", { offset: 0, "stop-color": shadeHex(c, 1.06), "stop-opacity": 0.95 }, gr); el("stop", { offset: 0.55, "stop-color": c, "stop-opacity": 0.8 }, gr); el("stop", { offset: 0.8, "stop-color": shadeHex(c, 0.88), "stop-opacity": 0.45 }, gr); el("stop", { offset: 1, "stop-color": shadeHex(c, 0.85), "stop-opacity": 0 }, gr);
      return Array.from({ length: n }, () => el("circle", { fill: `url(#${id})`, opacity: 0 }, par));
    }
    function polyTopY(P, x) { let best = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((x - a[0]) * (x - b[0]) > 0 || a[0] === b[0]) continue; const y = lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); if (best == null || y < best) best = y; } return best; }
    function drawDust(P, D, t) {
      const r = rng(hash("o33d" + (D.seed ?? 0))), a = D.at ?? 0, rise = D.rise ?? 0.9, h = D.h ?? 160, hang = D.hang ?? 3.5, tw = D.toward ?? 0, sd = D.side ?? 0, gr = D.grow ?? 1.6, al = D.alpha ?? 0.9;
      P.forEach((e, i) => {
        const u0 = r(), u1 = r(), u2 = r(), del = u2 * 0.45, tau = t - a - del;
        if (tau < 0) { e.setAttribute("opacity", 0); return; }
        const up = smooth(clamp(tau / rise, 0, 1)), roll = 1 - Math.exp(-tau / 1.4), xb = lerp(D.x0, D.x1, u0), yb = (D.yf && D.yf(xb)) ?? D.y, x = xb + (u0 - 0.5) * 2 * sd * roll, y = yb - h * up * (0.25 + 0.75 * u1) + tw * roll * (0.6 + 0.4 * u1);
        const R = (14 + 40 * u1) * (0.5 + 0.5 * up) * (1 + (gr - 1) * roll) * (D.k ?? 1), fade = clamp(1 - (tau - rise) / hang, 0, 1);
        e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("r", f1(R)); e.setAttribute("opacity", f3(al * Math.min(1, tau / 0.12) * fade * (0.55 + 0.45 * u1)));
      });
    }
    // ---- DUST_WAVE: { type: "dust_wave", x0, x1, y, at, … (the dust keys above) } — a dust cloud bursting off a line and rolling (over the
    //   actors: drawn in front). "Dust rolls over the courtyard": `toward` 300–500 px, `grow` 2, `hang` 4.
    OBJ.dust_wave = { make: (g, o) => { toFrontO(g, o); return { P: makeDust(el("g", {}, g), o.n ?? 26, o.color) }; }, draw: (E, o, t, on) => { if (!on) { E.P.forEach((e) => e.setAttribute("opacity", 0)); return; } drawDust(E.P, o, t); } };
    // ---- HILL_SINK: the painted hill drops into the ground over a blown vault
    // { type: "hill_sink", poly: [[x, y], …] (the hill mass on the plate: crest along the top, the ground line along the bottom), at, dur?
    //   (1.3 s), depth? (px the crest drops, 70), shake? (px shudder, 4), cracks?: true (dark cracks run across the slope 0.35 s before),
    //   dust?: false | { dust keys } (default: a thick cloud along the crest + a wave rolling from the bottom edge toward the camera),
    //   z? } — the whole plate is shifted down inside the hill's outline (the hill sinks, the land behind slides down over the gap), cut
    //   at the ground line. Back layer (the plate); the dust in front. Then fade to a twin painted after (plate_fade) under the dust.
    function makeHill(g, o) {
      const S = o._stage, E = { G: el("g", {}, g) }, xs = o.poly.map((p) => p[0]), ys = o.poly.map((p) => p[1]);
      E.W = el("g", { "clip-path": clipO(E.G, polyDO(o.poly)) }, E.G); E.M = el("g", {}, E.W); if (S) plateImage(S, E.M, {});
      E.cr = el("path", { fill: "none", stroke: "#1d1b18", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.W);
      { const r = rng(hash("o33h" + (o.seed ?? 0))), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); let d = ""; for (let k = 0; k < 6; k++) { let x = lerp(x0, x1, 0.1 + 0.8 * r()), y = lerp(y0, y1, 0.2 + 0.5 * r()); d += `M${f1(x)},${f1(y)}`; for (let j = 0; j < 5; j++) { x += (r() - 0.3) * 70; y += 10 + r() * 30; d += ` L${f1(x)},${f1(y)}`; } } E.crD = d; }
      E.bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      if (o.dust !== false && S && S.front) { const DG = el("g", {}, S.front); E.D1 = makeDust(DG, 40, (o.dust && o.dust.color) || "#bdb2a0"); E.D2 = makeDust(DG, 26, (o.dust && o.dust.color) || "#bdb2a0"); }
      return E;
    }
    function drawHill(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0);
      const a = o.at ?? 0, d = o.dur ?? 1.3, u = EASE.in(clamp((t - a) / d, 0, 1)), dep = (o.depth ?? 70) * u, sh = (o.shake ?? 4) * (t > a && t < a + d + 0.4 ? Math.sin(t * 61) * Math.exp(-(t - a) * 1.2) : 0);
      E.M.setAttribute("transform", `translate(${f2(sh)},${f2(dep)})`);
      const cu = clamp((t - a + 0.35) / 0.35, 0, 1); E.cr.setAttribute("d", cu > 0 ? E.crD : ""); E.cr.setAttribute("opacity", f3(0.85 * cu)); E.cr.setAttribute("stroke-width", f2(2 + 2 * cu));
      E.cr.setAttribute("stroke-dasharray", `${f1(400 * cu)} 2000`);
      if (E.D1) { const [x0, y0, x1, y1] = E.bounds, D = o.dust || {}; drawDust(E.D1, { x0, x1, y: y0, yf: (x) => { const q = polyTopY(o.poly, x); return q == null ? null : q + 10; }, at: a + 0.1, h: 70, hang: o.hang ?? 7, rise: 0.7, k: 2.2, side: 40, seed: 1, ...D }, t); drawDust(E.D2, { x0, x1, y: y1, at: a + 0.5, h: 60, toward: 380, side: 160, grow: 2.2, hang: 4.5, k: 1.8, seed: 2, ...(D.wave || {}) }, t); }
    }
    OBJ.hill_sink = { make: (g, o) => makeHill(g, o), draw: (E, o, t, on) => drawHill(E, o, t, on) };
    // ---- WALL_FALL: a high painted wall cracks and comes down in slabs
    // { type: "wall_fall", poly: [[x, y], …] (the wall section on the plate; its base along the bottom), base?: y (the ground at its foot;
    //   default the poly's lowest y), at (the fall starts), crack? (s of cracking before, 0.9), dur? (1.6), pieces? (6 vertical slabs),
    //   dir? (1 = toppling right / toward +x, −1 left, 0 = slumping straight down; default 0), toward? (0..1: how much the slabs fall at the
    //   camera, growing — 0.4), reveal_plate?: "<twin plate>" (shown where the wall was + over `reveal` while the dust hides it: the
    //   painted rubble; build / preview ship it, as for rack_fold), reveal?: [[x, y], …] (default the poly + 160 px below the base), back?: colour (sky behind when there is no `after`),
    //   blocks? (24 code stones bouncing out at the foot), color? ("#8b8579"), dust?: false | { dust keys }, seed? } — cut out of the plate
    //   (back layer), the stones and dust in front.
    function makeWallFall(g, o) {
      const S = o._stage, E = { G: el("g", {}, g), pcs: [] }, P = o.poly, xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = o.base ?? Math.max(...ys), n = o.pieces ?? 6;
      E.b = [x0, y0, x1, y1];
      const rev = o.reveal || [...P, [x1 + 40, y1 + 160], [x0 - 40, y1 + 160]];
      if (o.reveal_plate && S) { E.aft = el("g", { "clip-path": clipO(E.G, polyDO(rev)), opacity: 0 }, E.G); plateImage(S, E.aft, {}, o.reveal_plate); }
      else { E.bk = el("path", { d: polyDO(P), fill: o.back || "#9fb4ba", opacity: 0 }, E.G); }
      for (let i = 0; i < n; i++) {
        if (!E.PC) E.PC = el("g", { "clip-path": clipO(E.G, `M-9000,-9000L9000,-9000L9000,${f1(y1 + 24)}L-9000,${f1(y1 + 24)}Z`) }, E.G); // slabs vanish into the heap at the foot
        const sx0 = lerp(x0, x1, i / n) - (i ? 1 : 0), sx1 = lerp(x0, x1, (i + 1) / n) + 1, G = el("g", {}, E.PC), C1 = el("g", { "clip-path": clipO(G, polyDO(P)) }, G), C2 = el("g", { "clip-path": clipO(C1, `M${f1(sx0)},${f1(y0 - 50)}L${f1(sx1)},${f1(y0 - 50)}L${f1(sx1)},${f1(y1 + 5)}L${f1(sx0)},${f1(y1 + 5)}Z`) }, C1);
        if (S) plateImage(S, C2, {}); E.pcs.push({ G, cx: (sx0 + sx1) / 2, w: sx1 - sx0 });
      }
      E.cr = el("path", { fill: "none", stroke: "#1b1a17", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, el("g", { "clip-path": clipO(E.G, polyDO(P)) }, E.G));
      { const r = rng(hash("o33w" + (o.seed ?? 0))); let d = ""; for (let i = 1; i < n; i++) { let x = lerp(x0, x1, i / n), y = y0 + (y1 - y0) * (0.05 + 0.1 * r()); d += `M${f1(x)},${f1(y)}`; while (y < y1 - 6) { x += (r() - 0.5) * 22; y += 14 + r() * 22; d += ` L${f1(x)},${f1(Math.min(y, y1))}`; } } for (let k = 0; k < 5; k++) { let x = lerp(x0, x1, r()), y = lerp(y0, y1, 0.2 + 0.5 * r()); d += `M${f1(x)},${f1(y)}`; for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 60; y += (r() - 0.3) * 30; d += ` L${f1(x)},${f1(y)}`; } } E.crD = d; }
      const FG = S && S.front ? el("g", {}, S.front) : el("g", {}, g), col = o.color || "#8b8579";
      E.st = Array.from({ length: o.blocks ?? 24 }, (_, k) => { const r = rng(hash("o33b" + k + (o.seed ?? 0))); return { e: el("path", { fill: shadeHex(col, 0.8 + 0.4 * r()), stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, FG), u: r(), v: r(), w: r(), q: r() }; });
      if (o.dust !== false) E.D = makeDust(FG, 34, (o.dust && o.dust.color) || "#bdb2a0");
      return E;
    }
    function drawWallFall(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) { E.st.forEach((s) => s.e.setAttribute("opacity", 0)); if (E.D) E.D.forEach((e) => e.setAttribute("opacity", 0)); return; }
      const [x0, y0, x1, y1] = E.b, a = o.at ?? 0, cr = o.crack ?? 0.9, d = o.dur ?? 1.6, dir = o.dir ?? 0, tw = o.toward ?? 0.4, H = y1 - y0, sc = S ? scaleAt(S.plate, y1, (x0 + x1) / 2) : 1;
      const cu = clamp((t - (a - cr)) / cr, 0, 1); E.cr.setAttribute("d", cu > 0 && t < a + 0.3 ? E.crD : ""); E.cr.setAttribute("opacity", f3(0.9 * cu)); E.cr.setAttribute("stroke-width", f2(1.5 + 2.5 * cu)); E.cr.setAttribute("stroke-dasharray", `${f1(60 + 900 * cu)} 3000`);
      const g = 9.8 * sc * 100 / 1.8;
      E.pcs.forEach((p, i) => {
        const del = (((i * 7) % E.pcs.length) / E.pcs.length) * d * 0.35, tau = t - a - del;
        if (tau <= 0) { const q = t > a - cr ? Math.sin(t * 50 + i) * 1.2 * cu : 0; p.G.setAttribute("transform", `translate(${f2(q)},0)`); p.G.setAttribute("opacity", 1); return; }
        const fallY = 0.5 * g * tau * tau, rot = (dir || (i % 2 ? 1 : -1) * 0.25) * Math.min(80, 90 * tau / d) * (0.7 + 0.3 * ((i * 3) % 5) / 5), dx = dir * 40 * tau + (p.cx - (x0 + x1) / 2) * tw * 0.3 * tau;
        const piv = [p.cx, y1], s2 = 1 + tw * 0.25 * Math.min(1, tau / d);
        p.G.setAttribute("transform", `translate(${f2(dx)},${f2(Math.min(fallY, H * 1.2))}) rotate(${f2(rot)},${f1(piv[0])},${f1(piv[1])}) translate(${f1(piv[0])},${f1(piv[1])}) scale(${f3(s2)}) translate(${f1(-piv[0])},${f1(-piv[1])})`);
        p.G.setAttribute("opacity", f3(1 - clamp((tau - d * 0.55) / (d * 0.35), 0, 1)));
      });
      // behind: the after-state twin (or the sky) shows as the slabs come down — mostly under the dust
      const ra = smooth(clamp((t - a - 0.15) / (d * 0.9), 0, 1)); if (E.aft) E.aft.setAttribute("opacity", f3(ra)); if (E.bk) E.bk.setAttribute("opacity", f3(ra));
      // stones bouncing out at the foot
      E.st.forEach((s) => {
        const t0 = a + 0.15 + s.q * d * 0.8, tau = t - t0; if (tau < 0 || (E.aft && tau > 3.4)) { s.e.setAttribute("opacity", 0); return; }
        const sx = lerp(x0, x1, s.u), sy = y0 + H * (0.2 + 0.6 * s.v), land = y1 + (s.w - 0.2) * 70 * sc * (1 + tw), vx = (s.u - 0.5) * 140 * sc + dir * 60 * sc, fall = land - sy, tl = Math.sqrt((2 * Math.max(10, fall)) / g);
        let x, y, rt; if (tau < tl) { x = sx + vx * tau; y = sy + 0.5 * g * tau * tau; rt = 300 * tau * (s.w - 0.5); } else { const b = tau - tl, bh = 22 * sc * Math.exp(-b * 5) * Math.abs(Math.sin(b * 9)); x = sx + vx * tl + vx * 0.25 * (1 - Math.exp(-b * 4)); y = land - bh; rt = 300 * tl * (s.w - 0.5); }
        const w = (10 + 14 * s.w) * sc * (1 + tw * 0.6), h = w * (0.55 + 0.3 * s.v);
        s.e.setAttribute("d", `M${f1(-w / 2)},${f1(-h / 2)} L${f1(w / 2)},${f1(-h / 2 + 2)} L${f1(w / 2 - 2)},${f1(h / 2)} L${f1(-w / 2 + 1)},${f1(h / 2 - 1)} Z`);
        s.e.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(rt)})`); s.e.setAttribute("opacity", f3(E.aft ? 1 - clamp((tau - 2.8) / 0.6, 0, 1) : 1));
      });
      if (E.D) drawDust(E.D, { x0: x0 - 40, x1: x1 + 40, y: y1, at: a + 0.25, h: H * 0.8, rise: 0.9, toward: 260 * (0.5 + tw), side: 140, grow: 2, hang: 4.5, k: 1.9 * sc, seed: o.seed ?? 3, ...(o.dust || {}) }, t);
    }
    OBJ.wall_fall = { make: (g, o) => makeWallFall(g, o), draw: (E, o, t, on, S) => drawWallFall(E, o, t, on, S) };

    // ================================================================ hinge `glass` — a measured plate door drawn as see-through glass
    // hinge { door: "<measured leaf>", open, glass: true | { alpha? (0.22: how much of the painted leaf shows), frame? (0.07 of the
    //   leaf's width: the solid frame), rail?: v (0..1, a cross bar at that height; none by default), color? ("#a07a34" brass), tint?
    //   ("#cfe6ee"), tintAlpha? (0.14), reflect? (true: a pale diagonal streak) } } — the leaf (cut from the painting) turns see-through
    // inside a solid frame: a figure BEHIND it (feet above the door's z) shows through with a faint glass tint + reflection; a figure in
    // front can press its hands on it. Works with painted-open doors shut by code (the patch still hides the painted open leaf).
    function glassMake(E, o) {
      const G = o.glass === true ? {} : o.glass, R = el("g", {}, E.G), col = G.color || "#a07a34";
      E.gl = { G, tint: el("path", { fill: G.tint || "#cfe6ee", opacity: G.tintAlpha ?? 0.14 }, R), refl: el("path", { fill: "#ffffff", opacity: G.reflect === false ? 0 : 0.16 }, R),
        frame: el("path", { fill: col, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round", "fill-rule": "evenodd" }, R), hi: el("path", { fill: "none", stroke: shadeHex(col, 1.35), "stroke-width": 1.4, opacity: 0.8 }, R) };
    }
    function glassDraw(E, o, t, on) {
      const D = E.D, L = E.gl, G = L.G; if (!on) { for (const k of ["tint", "refl", "frame", "hi"]) L[k].setAttribute("d", ""); return; }
      let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 58) * (amp ?? 2) * (1 - (t - a) / d);
      const v = clamp(keyAt(o.open, t, 0), 0, 1), th = (v * Math.PI) / 2, c = Math.cos(th), sn = Math.sin(th), Q = D.quad, O = D.open, hc = HINGE_OF[D.hinge || "left"];
      const cur = Q.map((q, i) => { const H0 = Q[hc[i]]; if (hc[i] === i) return [q[0] + dx, q[1]]; return [H0[0] + (q[0] - H0[0]) * c + (O[i][0] - H0[0]) * sn + dx, H0[1] + (q[1] - H0[1]) * c + (O[i][1] - H0[1]) * sn]; });
      const B = (u, w) => { const a = [lerp(cur[0][0], cur[1][0], u), lerp(cur[0][1], cur[1][1], u)], b = [lerp(cur[3][0], cur[2][0], u), lerp(cur[3][1], cur[2][1], u)]; return [lerp(a[0], b[0], w), lerp(a[1], b[1], w)]; };
      const wpx = Math.hypot(cur[1][0] - cur[0][0], cur[1][1] - cur[0][1]), hpx = Math.hypot(cur[3][0] - cur[0][0], cur[3][1] - cur[0][1]), f = G.frame ?? 0.07, fv = Math.min(0.2, (f * Math.max(wpx, 20)) / Math.max(hpx, 1));
      const fu = wpx < 6 ? 0.45 : f, inner = [B(fu, fv), B(1 - fu, fv), B(1 - fu, 1 - fv), B(fu, 1 - fv)], P = (q) => "M" + q.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z";
      let fr = P(cur) + " " + P(inner.slice().reverse()); if (G.rail != null) { const r0 = G.rail - fv * 0.5, r1 = G.rail + fv * 0.5; fr += " " + P([B(fu, r0), B(1 - fu, r0), B(1 - fu, r1), B(fu, r1)]); }
      L.frame.setAttribute("d", fr); L.hi.setAttribute("d", P(inner)); L.tint.setAttribute("d", P(inner));
      L.refl.setAttribute("d", P([B(0.22, fv), B(0.42, fv), B(0.26, 1 - fv), B(0.08 + fu, 1 - fv)]));
      const al = G.alpha ?? 0.22; E.pieces.forEach((p) => p.g.setAttribute("opacity", f3(al)));
    }
    { const h0 = OBJ.hinge, hm = h0.make, hd = h0.draw;
      OBJ.hinge = { ...h0, make: (g, o, id) => { const E = hm(g, o, id); if (o.glass && E && E.plateDoor && E.D && E.D.kind === "leaf") glassMake(E, o); return E; }, draw: (E, o, t, on, S) => { const r = hd(E, o, t, on, S); if (E && E.gl) glassDraw(E, o, t, on); return r; } }; }

    // ---- H2-E033 O: more items are added above this line
    // ================================================================ mount (no-op for shots without these types / phases)
    const O_TYPES = new Set(["harbour_robot"]);
    function mountO(S) {
      const addO = (o, k) => { const g = el("g", {}, S.front); o._stage = S; S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}O${k}${S.objs.length}`), sortable: false }); };
      for (const ob of S.objs.slice()) {
        const o = ob.o;
        if (o.type === "harbour_robot" && o.fall && o.fall.splash !== false && !o._plg) { HID(o, "_plg", true); const R = robotPose(o, o.fall.at + 30, S); if (R.impact != null) { const q = robotPose(o, R.impact + 0.01, S); addO({ type: "plunge", x: q.p[0] + q.off[0], y: R.water, at: R.impact, size: o.fall.size ?? 1.4 }, "pl"); } }
      }
      void O_TYPES;
      if (S.crowds.some((cw) => (cw.C.phases || []).some((p) => p.behavior === "follow"))) followMount(S);
    }
    HOOKS.onMount("e033_island", { post: mountO });
    H2_E033O = { pathAtO, segsO, trackO, angO, hzO, objPosO }; // objPosO: H2-E033 pass 2C hook (follow `trail`)
  }
  // ---- H2-E033 engine pass O END
  // ---- H2-E033 engine pass 2C (crowds, objects, cast — 2026-11-11). Everything is OPT-IN (a new field); a shot without these fields
  // renders exactly as before. Guide: core §2 "crowd" (enter / restless / trail one-liners), guide/everyday-acting.md "Engine pass 2C",
  // guide/set-pieces.md "H2-E033 engine pass 2C", guide/boats.md (keepHands). Items:
  //   crowd phase `enter` (the dead walk into a door / tunnel mouth and dim away), follow `trail` (a herd strung out along the path of
  //   the object it follows), idle `restless` (a waiting crowd that lives), hinge `twin` (a moving door that hands off to a twin plate),
  //   paper / wall_notes `fit` (text scaled + wrapped to the sheet), actor `keepHands` (hands IK on top of every layer: in the water, in
  //   a grab). Variant combine `who: "id@a+b"` lives in rig.js resolve (agent F applied it). Mount chained on H2_E025.mount.
  {
    const f1c = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
    const nrm = (v) => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
    const spotC = (S, p) => (typeof p === "string" ? (plateMeta(S.plate).spots || {})[p] || null : Array.isArray(p) ? p : null);
    const hullC = (pts) => { // convex hull (monotone chain)
      const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
      for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    };

    // ================================================================ crowd phase `enter` — into a doorway / tunnel mouth
    // { at, behavior: "enter", to: [x, y] | "<spot>" (the mouth's floor point; alias `enter: { at: [x, y], … }`), w? (px: mouth width,
    //   0.45 figure heights), dir? ([0, -1]: the way in, up the screen = into the depth; [±1, 0] = a side door), depth? (px they walk in
    //   past the point, 0.35 figure heights), gap? (s between two going through, 0.55), lanes? (1), queue? (figure heights between the
    //   waiting ones, 0.24), gait? ("shamble" / "walk"), speed? (px/s, the gait's), fade? (s, 0.8: the last part of the walk-in fades),
    //   dark? ("#0b0c0e": the colour they dim into), shrink? (0.85: size at the end) } — each member walks to the mouth (nearest first),
    //   goes through one at a time (`gap`), the later ones queue a little behind it, pressing; going in it turns its back, darkens,
    //   shrinks and fades to nothing. Gone members stay gone. Crowd `kill` waves skip members while this phase runs.
    function enterMount(S, cw, k) {
      const C = cw.C, ph = crowdPhases(C), fi = ph.findIndex((p) => p.behavior === "enter"); if (fi < 0) return;
      const P = ph[fi], src = fi === 0 ? C : P, E0 = src.enter && typeof src.enter === "object" ? src.enter : {};
      const opt = (key, d) => src[key] ?? E0[key] ?? d;
      const M = spotC(S, Array.isArray(E0.at) || typeof E0.at === "string" ? E0.at : src.to || src.door); if (!M) return;
      const z = C.kind === "zombie", plate = S.plate, t0 = P.at > -1e8 ? P.at : 0, tEnd = fi + 1 < ph.length ? ph[fi + 1].at : 1e9;
      const Hh = (x, y) => 100 * scaleAt(plate, y, x, C.ground) * (C.scale || 1), H0 = Hh(M[0], M[1]);
      const dir = nrm(opt("dir", [0, -1])), depth = opt("depth", 0.35 * H0), w = opt("w", 0.45 * H0), lanes = Math.max(1, Math.round(opt("lanes", 1)));
      const gap = opt("gap", 0.55), qd = opt("queue", 0.24) * H0, gait = opt("gait", z ? "shamble" : "walk"), sp = opt("speed", SPEED[gait] || 60);
      const fade = opt("fade", 0.8), shrink = opt("shrink", 0.85), dark = opt("dark", "#0b0c0e"), inDur = Math.max(0.4, depth / (sp * 0.75));
      const dt = 1 / 30, N = Math.ceil((S.shotDur + 0.6) / dt) + 2, mem = cw.m;
      const st = mem.map((m) => { const c = crowdState(C, m, t0); return [c.x, c.y]; });
      const order = st.map((p, i) => [Math.hypot(p[0] - M[0], (p[1] - M[1]) * 1.6), i]).sort((a, b) => a[0] - b[0]), rank = [];
      order.forEach(([, i], r) => (rank[i] = r));
      const lane = (i) => rank[i] % lanes, lx = (i) => (lanes > 1 ? (lane(i) / (lanes - 1) - 0.5) * w * 0.6 : 0);
      const back = st.map((p, i) => nrm([p[0] - M[0] + ((mem[i].ph * 7) % 1 - 0.5) * 4, (p[1] - M[1]) * 1.2 + 0.001])); // the queue runs back the way each came
      const jit = mem.map((m) => (((m.ph * 13.7) % 1) - 0.5) * 0.35);
      const S0 = mem.map((m, i) => ({ p: st[i].slice(), mode: 0, te: 0, from: null })), free = new Array(lanes).fill(t0);
      const tr = mem.map(() => ({ X: [], Y: [], D: [], Mo: [], U: [] })), dist = mem.map(() => 0);
      for (let kk = 0; kk < N; kk++) {
        const tt = kk * dt;
        if (tt >= t0 && tt <= tEnd) {
          for (const [, i] of order) {
            const s0 = S0[i];
            if (s0.mode === 0) {
              const ahead = order.filter(([, j]) => rank[j] < rank[i] && S0[j].mode === 0 && (lanes === 1 || lane(j) === lane(i))).length;
              const gp = [M[0] + lx(i), M[1]], b = back[i], pr = [-b[1], b[0]];
              const tg = ahead === 0 ? gp : [gp[0] + b[0] * ahead * qd + pr[0] * jit[i] * H0, gp[1] + b[1] * ahead * qd * 0.55 + pr[1] * jit[i] * H0 * 0.4];
              const dx = tg[0] - s0.p[0], dy = tg[1] - s0.p[1], d = Math.hypot(dx, dy), stp = Math.min(d, sp * dt * (Hh(s0.p[0], s0.p[1]) / H0));
              if (d > 0.01) { s0.p[0] += (dx / d) * stp; s0.p[1] += (dy / d) * stp; dist[i] += stp; }
              if (ahead === 0 && Math.hypot(s0.p[0] - gp[0], s0.p[1] - gp[1]) < 0.12 * H0 + 1 && tt >= free[lane(i)]) { s0.mode = 1; s0.te = tt; s0.from = s0.p.slice(); free[lane(i)] = tt + gap; }
            } else if (s0.mode === 1) {
              const u = clamp((tt - s0.te) / inDur, 0, 1), q = [s0.from[0] + dir[0] * depth * u, s0.from[1] + dir[1] * depth * u];
              dist[i] += Math.hypot(q[0] - s0.p[0], q[1] - s0.p[1]); s0.p = q; if (u >= 1) s0.mode = 2;
            }
          }
        }
        mem.forEach((m, i) => { const s0 = S0[i], T = tr[i]; T.X.push(s0.p[0]); T.Y.push(s0.p[1]); T.D.push(dist[i]); T.Mo.push(tt < t0 ? -1 : s0.mode); T.U.push(s0.mode === 1 ? clamp((tt - s0.te) / inDur, 0, 1) : s0.mode === 2 ? 1 : 0); });
      }
      // the dimming: 10 colour-matrix steps toward `dark` (one filter each, shared by the crowd)
      const v = parseInt(String(dark).replace("#", "").padEnd(6, "0").slice(0, 6), 16), rgb = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((q) => q / 255);
      const defs = el("defs", {}, S.svg), uid = `${S.shot.id}c2en${k}`.replace(/[^a-zA-Z0-9_-]/g, ""), flt = [];
      for (let q = 1; q <= 10; q++) { const kq = q / 10, a = (1 - kq).toFixed(3), f = el("filter", { id: `${uid}f${q}`, "color-interpolation-filters": "sRGB" }, defs); el("feColorMatrix", { type: "matrix", values: `${a} 0 0 0 ${(rgb[0] * kq).toFixed(3)}  0 ${a} 0 0 ${(rgb[1] * kq).toFixed(3)}  0 0 ${a} 0 ${(rgb[2] * kq).toFixed(3)}  0 0 0 1 0` }, f); flt.push(`url(#${uid}f${q})`); }
      C._c2en = { t0, tr, dt, gait, dir, inDur, fade, shrink, flt, M };
      const prev = C._e25;
      const setDark = (m, kq) => { const q = Math.round(clamp(kq, 0, 1) * 10); if (m._c2d === q) return; m._c2d = q; if (q <= 0) { if (m.F.g.removeAttribute) m.F.g.removeAttribute("filter"); else m.F.g.setAttribute("filter", ""); } else m.F.g.setAttribute("filter", flt[q - 1]); };
      C._e25 = (C2, m, mi, tz, pl, zz) => {
        const T = C2._c2en, Tk = T && T.tr[mi];
        if (!Tk || tz < T.t0) { if (m._c2a) { m._c2a = 0; m.F.g.setAttribute("opacity", 1); setDark(m, 0); } return prev ? prev(C2, m, mi, tz, pl, zz) : null; }
        const u = clamp(tz / T.dt, 0, Tk.X.length - 1.001), j = Math.floor(u), fr = u - j, mo = Tk.Mo[Math.min(Tk.Mo.length - 1, j + (fr > 0.5 ? 1 : 0))];
        const x = lerp(Tk.X[j], Tk.X[j + 1], fr), y = lerp(Tk.Y[j], Tk.Y[j + 1], fr), d = lerp(Tk.D[j], Tk.D[j + 1], fr), ue = lerp(Tk.U[j], Tk.U[j + 1], fr);
        m._c2a = 1; m.cy = y;
        if (mo === 2) { m.F.g.setAttribute("opacity", 0); return true; }
        const j0 = Math.max(0, j - 3), j1 = Math.min(Tk.X.length - 1, j + 3), vx = (Tk.X[j1] - Tk.X[j0]) / ((j1 - j0) * T.dt || 1), vy = (Tk.Y[j1] - Tk.Y[j0]) / ((j1 - j0) * T.dt || 1), spd = Math.hypot(vx, vy);
        let ms = scaleAt(pl, y, x, C2.ground) * (C2.scale || 1), face = Math.abs(vx) > 4 ? (vx > 0 ? 1 : -1) : T.M[0] >= x ? 1 : -1, pose, alpha = 1, kd = 0;
        const g = GAIT[T.gait] || GAIT.walk, ph0 = d / strideAt(T.gait, ms) + m.ph;
        if (mo === 1) { // going in: back to the camera (or side-on through a side door), darker, smaller, fading
          ms *= lerp(1, T.shrink, ue); kd = smooth(clamp(ue / 0.6, 0, 1));
          const ff = clamp(T.fade / T.inDur, 0.2, 1); alpha = 1 - smooth(clamp((ue - (1 - ff)) / ff, 0, 1));
          if (Math.abs(T.dir[1]) >= Math.abs(T.dir[0])) pose = dWalk((tz - 0) * (DEPTH_CAD[T.gait] ?? 0.8) + m.ph, T.dir[1] < 0 ? "back" : "front", { run: T.gait === "run" || T.gait === "sprint" ? 1 : 0, zombie: !!zz });
          else { face = T.dir[0] > 0 ? 1 : -1; pose = CYCLE[g.cyc](ph0); }
        } else if (spd > 8) {
          if (M4() && Math.abs(vy) > 1.2 * Math.abs(vx)) pose = dWalk(tz * (DEPTH_CAD[T.gait] ?? 0.8) + m.ph, vy > 0 ? "front" : "back", { run: 0, zombie: !!zz });
          else pose = CYCLE[g.cyc](ph0);
          if (zz && !pose.view && T.gait === "shamble") pose.arms = [{ a: 82 + 6 * Math.sin(tz * 5 + m.ph), e: -8 }, { a: 74 - 6 * Math.sin(tz * 5 + m.ph), e: -12 }];
        } else { // waiting in the queue: pressing toward the mouth
          const w5 = Math.sin(tz * (4 + 2 * ((m.ph * 3) % 1)) + m.ph * 5);
          pose = zz ? POSE.z_stand() : POSE.stand();
          pose = { ...pose, lean: (pose.lean || 0) + (zz ? 9 + 4 * w5 : 3), ht: (pose.ht || 0) + (zz ? 6 + 3 * Math.max(0, w5) : 0), sway: 1.6 * w5 };
          if (zz) pose.arms = [{ a: 86 + 9 * w5, e: -8 }, { a: 78 - 9 * w5, e: -12 }];
        }
        draw(m.F, { x, y, s: ms, face, pose, expr: zz ? "zombie" : "worried", t: tz, noShadow: mo === 1 && ue > 0.5, alpha });
        setDark(m, kd);
        return true;
      };
    }

    // ================================================================ follow `trail` — a herd strung out along the path
    // crowd phase `follow` + `trail: true | { lanes? (2: side by side), width? (px across the path, 0.6 figure heights), spacing?
    //   (figure heights between ranks along the path, 0.62), speed? (px/s, ≥ 1.25 × the object's top speed) }` — instead of every member
    //   trailing its own copy of the object's path (a wide herd bunched / cut corners / overtook on a narrow path), each member takes a
    //   slot ON the object's own trail: `keep` behind the object, then rank after rank `spacing` apart, `lanes` abreast inside `width`;
    //   it walks there at a capped speed, never gets ahead of the object (held `keep` behind it) and keeps its distance from the others.
    //   Without `trail` = the pass-O follow as before.
    function trailMount(S, cw) {
      const C = cw.C, F = C._fol; if (!F || !F.tracks || !F.tracks[0] || !H2_E033O || !H2_E033O.objPosO) return;
      const P = F.P, TR = P.trail === true ? {} : P.trail, dt = F.tracks[0].dt, N = F.tracks[0].X.length, t0 = F.t0, tEnd = F.tEnd;
      const ob = S.objs.find((q) => q.o.id === P.obj), oo = ob && ob.o;
      let until = P.until ?? (oo && oo.fall ? oo.fall.at : null);
      if (until == null && oo) { const sg = (oo.path || oo.moves) ? H2_E033O.segsO(oo).segs : []; until = sg.length ? Math.max(...sg.map((q) => q.t1)) : 1e9; }
      const objAt = (t) => H2_E033O.objPosO(S, P.obj, t);
      const c0 = objAt(t0); if (!c0) return;
      const OX = [], OY = [], SO = [];
      for (let k = 0; k < N; k++) { const q = objAt(clamp(k * dt, t0, until)) || c0; OX.push(q[0]); OY.push(q[1]); SO.push(k ? SO[k - 1] + Math.hypot(q[0] - OX[k - 1], q[1] - OY[k - 1]) : 0); }
      let h0 = null; for (let k = 1; k < N && !h0; k++) if (Math.hypot(OX[k] - OX[0], OY[k] - OY[0]) > 3) h0 = nrm([OX[k] - OX[0], OY[k] - OY[0]]);
      h0 = h0 || [-1, 0];
      let vmax = 0; for (let k = 3; k < N; k++) vmax = Math.max(vmax, (SO[k] - SO[k - 3]) / (3 * dt));
      const atArc = (s) => { // a point + the path's heading at arc length s (before the start: back along the first heading)
        if (s <= 0) return { p: [OX[0] + h0[0] * s, OY[0] + h0[1] * s], h: h0 };
        let lo = 0, hi = N - 1; if (s >= SO[hi]) { let k = hi; while (k > 0 && SO[k] - SO[k - 1] < 1e-6) k--; const hh = k > 0 ? nrm([OX[k] - OX[k - 1], OY[k] - OY[k - 1]]) : h0; return { p: [OX[hi], OY[hi]], h: hh }; }
        while (hi - lo > 1) { const md = (lo + hi) >> 1; if (SO[md] < s) lo = md; else hi = md; }
        const L = SO[hi] - SO[lo] || 1, u = (s - SO[lo]) / L; return { p: [lerp(OX[lo], OX[hi], u), lerp(OY[lo], OY[hi], u)], h: nrm([OX[hi] - OX[lo] || h0[0] * 1e-3, OY[hi] - OY[lo] || h0[1] * 1e-3]) };
      };
      const pxU = (x, y) => scaleAt(S.plate, y, x, C.ground) * (C.scale || 1); // stage px per figure unit
      const mem = cw.m, st = mem.map((m) => { const q = crowdState(C, m, t0); return [q.x, q.y]; });
      const order = st.map((p, i) => [Math.hypot(p[0] - c0[0], p[1] - c0[1]), i]).sort((a, b) => a[0] - b[0]), rank = [];
      order.forEach(([, i], r) => (rank[i] = r));
      const L = Math.max(1, Math.round(TR.lanes ?? 2)), keepU = P.keep ?? 85, spU = (TR.spacing ?? 0.62) * 100, wU = TR.width != null ? null : 60;
      const vcap = TR.speed ?? Math.max(P.speed ?? 70, vmax * 1.25);
      const pos = st.map((p) => p.slice()), dist = mem.map(() => 0), out = mem.map(() => ({ X: [], Y: [], D: [], dt }));
      for (let k = 0; k < N; k++) {
        const tt = k * dt, kc = Math.round(clamp(tt, t0, Math.min(until, tEnd)) / dt), kk = Math.min(N - 1, kc);
        if (tt >= t0 && tt <= tEnd) {
          const cx = OX[kk], cy = OY[kk], pu = pxU(cx, cy), here = atArc(SO[kk]), hd = here.h;
          for (const [, i] of order) {
            const r = rank[i], slot = r % L, row = Math.floor(r / L), wPx = TR.width ?? wU * pu;
            const ad = (keepU + row * spU + (L > 1 ? slot * spU * 0.5 : 0)) * pu, A0 = atArc(SO[kk] - ad), nr = [-A0.h[1], A0.h[0]];
            const lat = (L > 1 ? (slot / (L - 1) - 0.5) * wPx : 0) + (((mem[i].ph * 13.7) % 1) - 0.5) * 0.18 * wPx;
            const tg = [A0.p[0] + nr[0] * lat, A0.p[1] + nr[1] * lat * 0.55];
            const dx = tg[0] - pos[i][0], dy = tg[1] - pos[i][1], d = Math.hypot(dx, dy), stp = Math.min(d, vcap * dt);
            if (d > 0.01) { pos[i][0] += (dx / d) * stp; pos[i][1] += (dy / d) * stp; }
            // never ahead of the object: held `keep` behind it along its heading
            const al = (pos[i][0] - cx) * hd[0] + (pos[i][1] - cy) * hd[1], kp = keepU * pu * 0.9;
            if (al > -kp && Math.abs((pos[i][0] - cx) * -hd[1] + (pos[i][1] - cy) * hd[0]) < 0.8 * 100 * pu) { const pb = Math.min(al + kp, vcap * 1.5 * dt); pos[i][0] -= hd[0] * pb; pos[i][1] -= hd[1] * pb; }
          }
          // keep apart (x, depth weighted)
          for (let a = 0; a < mem.length; a++) for (let b = a + 1; b < mem.length; b++) {
            const pa = pos[a], pb = pos[b], ms = 0.26 * 100 * pxU((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2), dx = pb[0] - pa[0], dy = (pb[1] - pa[1]) * 1.8, d = Math.hypot(dx, dy);
            if (d < ms && d > 1e-3) { const pu2 = (ms - d) / 2, ux = dx / d, uy = dy / d; pa[0] -= ux * pu2; pa[1] -= (uy * pu2) / 1.8; pb[0] += ux * pu2; pb[1] += (uy * pu2) / 1.8; }
            else if (d <= 1e-3) { pb[0] += ms * 0.5; }
          }
        }
        mem.forEach((m, i) => { const T = out[i], X = T.X, n = X.length; if (n) dist[i] += Math.hypot(pos[i][0] - X[n - 1], pos[i][1] - T.Y[n - 1]); X.push(pos[i][0]); T.Y.push(pos[i][1]); T.D.push(dist[i]); });
      }
      F.tracks = out;
    }

    // ================================================================ idle `restless` — a waiting crowd that lives
    // `restless: 0..1` on a zombie / human crowd (or on an `idle` phase; a phase `restless: 0` turns it off): each member shuffles its
    // feet (a step forward, a step back), bobs and snaps its head, reaches out harder now and then; the front third (toward the crowd's
    // `face`; `press?: 0..1` = that share) leans in and pushes forward in surges. Members keep their place (no drift); a crowd `kill` drops
    // them where they stand. Only idle members (not `still` / `bang` / moving). Without the field = the idle crowd as before.
    function restlessMount(S, cw) {
      const C = cw.C, mem = cw.m, prev = C._e25, J0 = joints(POSE.z_stand()), J0h = joints(POSE.stand());
      const fronts = (P) => { // the front share by the facing
        const key = JSON.stringify(P.face ?? C.face ?? null) + (P.press ?? C.press ?? 0.34);
        if (C._c2fr && C._c2fr.key === key) return C._c2fr.set;
        const f = P.face ?? C.face, share = P.press ?? C.press ?? 0.34, sc = mem.map((m, i) => [typeof f === "number" ? f * m.x : Array.isArray(f) ? -Math.hypot(m.x - f[0], (m.y - f[1]) * 1.6) : null, i]);
        const set = new Set(); if (sc[0] && sc[0][0] != null) sc.sort((a, b) => b[0] - a[0]).slice(0, Math.round(mem.length * share)).forEach(([, i]) => set.add(i));
        C._c2fr = { key, set }; return set;
      };
      C._e25 = (C2, m, mi, tz, pl, zz) => {
        const pr = prev ? prev(C2, m, mi, tz, pl, zz) : null; if (pr) return pr;
        const cs = crowdState(C2, m, tz), P = cs.P, beh = P.behavior || "idle", r = clamp(+(P.restless ?? C2.restless ?? 0), 0, 1);
        if (beh !== "idle" || !(r > 0) || cs.mv || C2.blast) return null;
        const K = C2.kill ? crowdKills(C2, mem)[mi] : null; if (K && tz >= K.t) return null;
        const fk = K ? clamp((K.t - tz) / 0.35, 0, 1) : 1; // the offsets die out before a kill (it falls where the crowd stands)
        const rr = (m.ph * 977.31) % 1, ph = m.ph, jerk = (C2.jerk || []).reduce((acc, a) => (tz >= a ? acc + Math.exp(-(tz - a) * 6) * Math.sin((tz - a) * 40) : acc), 0);
        let x = cs.x, y = cs.y, face = cs.phased && P.face !== undefined ? phaseFace(P, x, m.face) : cs.dir || m.face;
        const ms = scaleAt(pl, y, x, C2.ground) * (C2.scale || 1), sw = Math.sin((tz / m.per) * 2 * Math.PI + m.ph);
        // the feet: a short step forward, then back (cycles of `rate` steps/s, one foot after the other)
        const rate = (0.35 + 0.45 * r) * (0.8 + 0.4 * rr), p = tz * rate + ph, cy = Math.floor(p), f = p - cy, odd = ((cy % 2) + 2) % 2 === 1, dS = (4 + 6 * r) * fk;
        const mv = (a, b) => smooth(clamp((f - a) / (b - a), 0, 1)), lift = (a, b) => (f >= a && f < b ? Math.sin((Math.PI * (f - a)) / (b - a)) : 0);
        const oA = dS * (odd ? 1 - mv(0, 0.22) : mv(0, 0.22)), oB = dS * (odd ? 1 - mv(0.5, 0.72) : mv(0.5, 0.72)), avg = (oA + oB) / 2;
        const burstA = Math.pow(Math.max(0, Math.sin(tz * (0.8 + 0.5 * rr) + ph * 5)), 6) * r, burstB = Math.pow(Math.max(0, Math.sin(tz * (1.3 + 0.6 * rr) + ph * 3)), 10) * r;
        let push = 0; if (fronts(P).has(mi)) { const q = (((tz * (0.32 + 0.18 * rr) + ph * 0.7) % 1) + 1) % 1; push = r * fk * (q < 0.35 ? smooth(q / 0.35) : q < 0.6 ? 1 : 1 - smooth((q - 0.6) / 0.4)); }
        let pose, exprOver = null;
        if (zz && m.view === "back") {
          pose = POSE.z_back(); pose.sway = 2.6 * sw; pose.ht = 3 * sw + 6 * jerk + r * (2 * Math.sin(tz * 2.1 + ph * 2)) + 6 * burstB;
          pose.arms = [{ a: 24 + 4 * sw + 10 * burstA + 14 * push, e: -14 }, { a: 24 - 4 * sw + 8 * burstA + 14 * push, e: -14 }];
          x += face * avg * 0.35 * ms; y -= push * 0.05 * 100 * ms;
        } else if (zz) {
          pose = POSE.z_stand(); pose.sway = 2.6 * sw;
          pose.ht = 7 + 4 * jerk + r * 2.5 * Math.sin(tz * 2.1 + ph * 2) + 7 * burstB;
          pose.lean = (pose.lean || 0) + 5 * burstA + 12 * push;
          const reach = 72 + 6 * Math.sin((tz / m.per) * 2 * Math.PI + m.ph + 1) + r * 9 * Math.sin(tz * 3.3 + ph) + 22 * burstA + 14 * push;
          pose.arms = [{ a: Math.min(118, reach + 4), e: -8 - 10 * burstA }, { a: Math.min(112, reach - 4), e: -12 - 6 * burstA }];
          pose.legs = [0, 1].map((i) => ({ ik: [J0.foot[i][0] + (i ? oB : oA) - avg, -4 * (i ? lift(0.5, 0.72) : lift(0, 0.22)) * fk] }));
          x += face * (avg + push * 10) * ms;
        } else { // humans: weight shift, a step, a look round
          const hp = P.pose || "stand";
          pose = breathe(poseOf(hp === "mix" ? ["stand", "arms_crossed", "stand", "hands_to_face", "sit_floor"][Math.floor(m.ph) % 5] : hp), tz, m.F.id);
          if (hp === "stand" || hp === "mix" && Math.floor(m.ph) % 5 % 2 === 0) { pose = { ...pose, sway: (pose.sway || 0) + 2.2 * r * sw, lean: (pose.lean || 0) + 6 * push }; pose.legs = [0, 1].map((i) => ({ ik: [J0h.foot[i][0] + (i ? oB : oA) - avg, -3.5 * (i ? lift(0.5, 0.72) : lift(0, 0.22)) * fk] })); x += face * (avg + push * 6) * ms; }
          exprOver = { gaze: [1.4 * Math.sin(tz * 0.6 + ph * 2) * r, 0.4 * Math.sin(tz * 0.9 + ph) * r] };
          if (P.panic) pose = tremble(pose, tz, 1);
        }
        const lk = C2.look ? crowdLook(C2, m, tz, x, y, ms) : null;
        if (lk && lk.u > 0) {
          if (lk.front) { if (lk.u > 0.5) pose = zz ? POSE.z_front() : POSE.stand_front(); }
          else { pose = { ...pose, ht: lerp(pose.ht || 0, lk.ht, lk.u), lean: lk.lean != null ? lerp(pose.lean || 0, lk.lean, lk.u) : pose.lean }; exprOver = { gaze: lk.gaze.map((q) => q * lk.u) }; if (lk.face && lk.u > 0.5) face = lk.face; }
        }
        m.cy = y;
        draw(m.F, { x, y, s: ms, face, pose, expr: zz ? "zombie" : P.expr || "worried", exprOver, t: tz, noShadow: false });
        return true;
      };
    }

    // ================================================================ hinge `twin` — a moving painted door that hands off to a twin plate
    // hinge { door, open: [[t, v], …], twin: "<plate id>" | { plate, at? (s: the hand-off, default the last `open` key), dur? (s, 0 = a
    //   cut; > 0 a cross-fade), region? ([[x, y], …]: the plate area taken from the twin, default the hull of the door's closed + open
    //   quads + its patch, grown `pad` px, 6) } } — the leaf swings over the patched opening as before; at the hand-off the twin's own
    //   painting takes the door region (behind the figures) AND the finished leaf (sorted at the door's z: in front of figures behind
    //   it), the moving leaf, the patch and the cut-out occluders' copy of the old painting go — one door at every frame, no double.
    //   The twin must be pixel-locked to the plate (a `base` variant) with the door painted where `open` ends (shut → the closed quad).
    function twinMake(E, o, id) {
      const S = o._stage, D = E.D, TW = typeof o.twin === "string" ? { plate: o.twin } : o.twin; if (!S || !TW || !TW.plate) return;
      const keys = Array.isArray(o.open) ? o.open : null, T = TW.at ?? (keys && keys.length ? Math.max(...keys.map((q) => q[0])) : 0), vE = clamp(keyAt(o.open, 1e9, 0), 0, 1);
      const th = (vE * Math.PI) / 2, c = Math.cos(th), sn = Math.sin(th), Q = D.quad, O = D.open, hc = HINGE_OF[D.hinge || "left"];
      const fin = Q.map((q, i) => { const H0 = Q[hc[i]]; if (hc[i] === i) return q; return [H0[0] + (q[0] - H0[0]) * c + (O[i][0] - H0[0]) * sn, H0[1] + (q[1] - H0[1]) * c + (O[i][1] - H0[1]) * sn]; });
      const region = TW.region || grow(hullC([...Q, ...O, ...((D.patch && D.patch.poly) || [])]), TW.pad ?? 6), uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "tw";
      const defs = el("defs", {}, E.G), tint = S.shot.stage.tint;
      el("polygon", { points: region.map(P2).join(" ") }, el("clipPath", { id: uid + "r" }, defs));
      el("polygon", { points: grow(fin, 1).map(P2).join(" ") }, el("clipPath", { id: uid + "l" }, defs));
      const shade = (parent) => { if (!tint) return; S.fgTint.push(el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: tint.color || "#06142a", opacity: tint.alpha ?? 0.35 }, parent)); };
      const B = el("g", { "clip-path": `url(#${uid}r)`, opacity: 0 }, S.back || E.G); plateImage(S, B, {}, TW.plate); shade(B);
      const Lf = el("g", { "clip-path": `url(#${uid}l)`, opacity: 0 }, E.G);
      if (E.seeThrough) el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", TW.plate + "__iron").replace(/\.jpg$/, ".png"), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, Lf); // see-through: the twin's own ironwork
      else { plateImage(S, Lf, {}, TW.plate); shade(Lf); }
      E.tw = { T, dur: TW.dur ?? 0, plate: TW.plate, uid, B, Lf, fg: null };
    }
    function twinDraw(E, o, t, on, S) {
      const W = E.tw, k = !on ? 0 : W.dur > 0 ? smooth(clamp((t - W.T) / W.dur, 0, 1)) : t >= W.T ? 1 : 0;
      if (!W.fg && S && S.fg) W.fg = S.fg.map((f) => { const g2 = el("g", { "clip-path": `url(#${W.uid}r)`, opacity: 0 }, f.g); plateImage(S, g2, {}, W.plate); const tn = S.shot.stage.tint; if (tn) S.fgTint.push(el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: tn.color || "#06142a", opacity: tn.alpha ?? 0.35 }, g2)); return g2; });
      // a see-through (`seeThrough`) leaf painted OPEN: the patch hides the painted leaf while it moves (the plain seeThrough leaves it)
      if (E.seeThrough && E.under && E.D.painted === "open" && k < 1) { const v = clamp(keyAt(o.open, t, 0), 0, 1); E.under.setAttribute("opacity", on && v < 0.999 ? 1 : 0); }
      W.B.setAttribute("opacity", k.toFixed(3)); W.Lf.setAttribute("opacity", k.toFixed(3)); (W.fg || []).forEach((g2) => g2.setAttribute("opacity", k.toFixed(3)));
      if (k > 0) {
        if (k >= 1) { E.pieces.forEach((p) => p.g.setAttribute("opacity", 0)); if (E.under) E.under.setAttribute("opacity", 0); if (E.tint) E.tint.setAttribute("points", "0,0"); if (E.gl) for (const q of ["tint", "refl", "frame", "hi"]) E.gl[q].setAttribute("d", ""); }
        else E.pieces.forEach((p) => p.g.setAttribute("opacity", (1 - k).toFixed(3)));
      }
    }
    { const h0 = OBJ.hinge, hm = h0.make, hd = h0.draw;
      OBJ.hinge = { ...h0, make: (g, o, id) => { const E = hm(g, o, id); if (o.twin && E && E.plateDoor && E.D && E.D.kind === "leaf") twinMake(E, o, id); return E; }, draw: (E, o, t, on, S) => { const r = hd(E, o, t, on, S); if (E && E.tw) twinDraw(E, o, t, on, S || o._stage); return r; } }; }

    // ================================================================ paper / wall_notes `fit` — text that fits the sheet
    // paper { …, fit: true, s? (× w, h and the text) } — the hand-written text scales with the sheet and wraps to its width: the size is
    //   the largest ≤ `size` (30) × s at which the title + every line (wrapped) fit inside; margins, ruled lines, outline and shadow
    //   scale with it; a wrapped line writes on as one line (its rows one after another). wall_notes { …, fit: true } — each note's
    //   `s` scales its h too (not only w), the date and up to three wrapped lines shrink to the note's width / height. Without `fit` = as before.
    const hw = (s, z) => textWidth(s, z) * 1.12; // the hand font (Segoe Print) runs wider than the chat font
    const wrapC = (txt, size, maxW) => { const out = []; let cur = ""; for (const wd of String(txt).split(/\s+/).filter(Boolean)) { const nx = cur ? cur + " " + wd : wd; if (cur && hw(nx, size) > maxW) { out.push(cur); cur = wd; } else cur = nx; } if (cur || !out.length) out.push(cur); return out; };
    function makePaperFit(g, o, id) {
      const s = o.s ?? 1, w = (o.w || 520) * s, h = (o.h || 380) * s, nb = !!o.notebook, ink = o.ink || "#1f3d7a";
      const lines = [...(o.title ? [{ t: o.title, big: true }] : []), ...(o.lines || []).map((q) => ({ t: q, big: false }))];
      let fs = (o.size || 30) * s, rows = [];
      for (let it = 0; it < 40; it++) {
        const mL = Math.min(0.2 * w, (nb ? 64 : 30) * (fs / 30)), aw = w - mL - Math.max(6, 22 * (fs / 30));
        rows = []; lines.forEach((ln, li) => { const z = ln.big ? fs * 1.33 : fs, parts = wrapC(ln.t, z, aw); parts.forEach((q, pi) => rows.push({ t: q, big: ln.big, li, pi, np: parts.length })); });
        const need = fs * (2 + 1.53 * Math.max(0, rows.length - 1) + 0.67), wide = Math.max(0, ...rows.map((rw) => hw(rw.t, rw.big ? fs * 1.33 : fs)));
        if ((need <= h && wide <= aw) || fs < 5) { rows.mL = mL; break; }
        fs *= 0.94;
      }
      const u = Math.min(1, Math.max(0.25, Math.min(w / 520, h / 380) * 1.6)), G = el("g", { opacity: 0, transform: `translate(${o.x},${o.y}) rotate(${o.rot || 0})` }, g);
      el("rect", { x: -w / 2 + 8 * u, y: -h / 2 + 10 * u, width: w, height: h, fill: "#000", opacity: 0.25, rx: 4 * u }, G);
      el("rect", { x: -w / 2, y: -h / 2, width: w, height: h, fill: o.paper || "#f6f1e2", stroke: "#141414", "stroke-width": f1c(3 * u), rx: 4 * u }, G);
      const pitch = 1.53 * fs;
      for (let yy = -h / 2 + 2.33 * fs; yy < h / 2 - 0.67 * fs; yy += pitch) el("path", { d: `M${f1c(-w / 2 + 0.8 * fs)},${f1c(yy)} L${f1c(w / 2 - 0.8 * fs)},${f1c(yy)}`, stroke: "#b9c9dc", "stroke-width": f1c(2 * u) }, G);
      if (nb) el("path", { d: `M${f1c(-w / 2 + rows.mL * 0.78)},${-h / 2} L${f1c(-w / 2 + rows.mL * 0.78)},${h / 2}`, stroke: "#e39a9a", "stroke-width": f1c(2 * u) }, G);
      const out = [];
      rows.forEach((rw, i) => {
        const cpId = `${id}l${i}`, cp = el("clipPath", { id: cpId }, el("defs", {}, G)), r = el("rect", { x: -w / 2, y: -h / 2, width: 0, height: h }, cp);
        const tt = el("text", { x: f1c(-w / 2 + rows.mL), y: f1c(-h / 2 + 2 * fs + i * pitch), "font-family": "H2Hand, 'Segoe Print', cursive", "font-weight": 700, "font-size": f1c(rw.big ? fs * 1.33 : fs), fill: ink, "clip-path": `url(#${cpId})` }, G);
        tt.textContent = rw.t; out.push({ r, w, li: rw.li, pi: rw.pi, np: rw.np, x0: -w / 2 + rows.mL, tw: hw(rw.t, rw.big ? fs * 1.33 : fs) });
      });
      return { G, rows: out, fit: true, w };
    }
    function drawPaperFit(E, o, t, on) {
      const a = o.at || 0, u = EASE.out(seg(t, a, a + 0.3)), stp = o.step || 0.6;
      E.G.setAttribute("opacity", on ? u.toFixed(3) : 0);
      E.rows.forEach((row) => { const t0 = a + 0.3 + row.li * stp + (row.pi / row.np) * stp * 0.9, t1 = t0 + (stp * 0.9) / row.np; row.r.setAttribute("width", f1c((row.x0 + E.w / 2 + row.tw + 8) * smooth(seg(t, t0, t1)))); });
    }
    { const p0 = OBJ.paper; OBJ.paper = { ...p0, make: (g, o, id) => (o.fit ? makePaperFit(g, o, id) : p0.make(g, o, id)), draw: (E, o, t, on, S) => (E && E.fit ? drawPaperFit(E, o, t, on) : p0.draw(E, o, t, on, S)) }; }
    function makeNotesFit(g, o) {
      const E = { G: el("g", {}, g), N: [] }, k = o.s ?? 1;
      for (const nt of o.notes || []) {
        const w = (nt.w ?? 70) * k, h = (nt.h ?? (nt.w ?? 70) * 0.8) * k, G = el("g", {}, E.G), ink = nt.ink || o.ink || "#23324a", aw = w * 0.86;
        el("path", { d: `M${f1c(-w / 2 + 3 * k)},${f1c(-h / 2 + 4 * k)} L${f1c(w / 2 + 3 * k)},${f1c(-h / 2 + 4 * k)} L${f1c(w / 2 + 3 * k)},${f1c(h / 2 + 4 * k)} L${f1c(-w / 2 + 3 * k)},${f1c(h / 2 + 4 * k)} Z`, fill: "#000", opacity: 0.22 }, G);
        el("path", { d: `M${f1c(-w / 2)},${f1c(-h / 2)} L${f1c(w / 2)},${f1c(-h / 2 + 1)} L${f1c(w / 2 - 1)},${f1c(h / 2)} L${f1c(-w / 2 + 1)},${f1c(h / 2 - 1)} Z`, fill: nt.color || "#f1ead6", stroke: INK, "stroke-width": Math.max(1, w * 0.02), "stroke-linejoin": "round" }, G);
        if (o.tape !== false) el("path", { d: `M${f1c(-w * 0.18)},${f1c(-h / 2 - h * 0.1)} L${f1c(w * 0.2)},${f1c(-h / 2 - h * 0.08)} L${f1c(w * 0.19)},${f1c(-h / 2 + h * 0.1)} L${f1c(-w * 0.19)},${f1c(-h / 2 + h * 0.09)} Z`, fill: "#e6d9b0", opacity: 0.85, stroke: "#9c8f6a", "stroke-width": 0.8 }, G);
        let fsS = h * 0.3 * 0.58, rows = [];
        for (let it = 0; it < 40; it++) {
          rows = []; (nt.lines || []).forEach((ln) => rows.push(...wrapC(ln, fsS, aw)));
          const fsB = Math.min(fsS / 0.58, nt.date ? aw / Math.max(1e-3, hw(nt.date, 1)) : 1e9), need = (nt.date ? fsB * 1.08 : 0) + rows.length * fsS * 1.22 + h * 0.2;
          if ((need <= h && rows.length <= Math.max(3, (nt.lines || []).length) && rows.every((q) => hw(q, fsS) <= aw)) || fsS < 3) { rows.fsB = fsB; break; }
          fsS *= 0.94;
        }
        const fsB = rows.fsB ?? fsS / 0.58, blk = (nt.date ? fsB * 1.08 : 0) + rows.length * fsS * 1.22; let yy = -blk / 2 + (nt.date ? fsB * 0.86 : fsS);
        if (nt.date) { const t1 = el("text", { x: 0, y: f1c(yy), "text-anchor": "middle", "font-family": "H2Hand, 'Segoe Print', cursive", "font-weight": 700, "font-size": f1c(fsB), fill: ink }, G); t1.textContent = nt.date; yy += fsB * 0.22 + fsS * 1.08; }
        rows.forEach((ln) => { const tx = el("text", { x: 0, y: f1c(yy), "text-anchor": "middle", "font-family": "H2Hand, 'Segoe Print', cursive", "font-size": f1c(fsS), fill: ink }, G); tx.textContent = ln; yy += fsS * 1.22; });
        E.N.push({ G, nt, ph: (hash(String(nt.date) + nt.x) % 100) / 16 });
      }
      return E;
    }
    if (OBJ.wall_notes) { const n0 = OBJ.wall_notes; OBJ.wall_notes = { ...n0, make: (g, o, id) => { if (!o.fit) return n0.make(g, o, id); if (o.front) { const S = o._stage; try { if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g); } catch (e) { /* validator */ } } return makeNotesFit(g, o); } }; }

    // ================================================================ actor `keepHands` — hands IK over every pose layer
    // actor `keepHands: true | { blend? (s, 0.25), stretch? (1.5) }` — the `hands` targets (figure units) are laid on LAST, after the
    //   pose, the walk / depth walk, a turn, a grip, a grabbed / grab pose and the blends, so a hand put up stays up: a swimmer going
    //   under with one hand reaching out of the water (`sink`), the hero held from behind clawing at the air (`grabbed_back`). Each new
    //   `hands` eases in over `blend`; under water (`sink` > 0) an arm may stretch to `stretch` × its length so the hand clears the
    //   surface (the stretched part is below the waterline). With `keepHands` a vertical `go` while sinking is no depth walk and a
    //   face change no turn (the body only sinks). `hands: null` hands back to the pose. Without the field = as before.
    function keepHandsJ(A, st, J, t) {
      const K = A.keepHands === true ? {} : A.keepHands || {}, hs = st.hands; if (!hs || !J || !J.sh || !J.hand) return J;
      let t0 = -1e9; for (const q of A.do || []) if (q && q.hands !== undefined && typeof q.t === "number" && q.t <= t && q.t > t0) t0 = q.t;
      const u = smooth(clamp((t - t0) / (K.blend ?? 0.25), 0, 1)), sk = st.sink ? (typeof st.sink === "number" ? st.sink : st.sink.to != null ? lerp(st.sink.depth ?? 0, st.sink.to, smooth(seg(t, st.sink.at || 0, (st.sink.at || 0) + (st.sink.dur ?? 1)))) : st.sink.depth ?? 0.5) : 0;
      const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() }, side = !J.view || J.view === "side";
      hs.forEach((h, i) => {
        if (!h) return;
        const T = [lerp(J.hand[i][0], h[0], u), lerp(J.hand[i][1], h[1], u)], d = Math.hypot(T[0] - J.sh[0], T[1] - J.sh[1]), kL = sk > 0 ? clamp(d / (L0.upper + L0.lower - 0.5), 1, K.stretch ?? 1.5) : 1;
        const pref = side ? "down" : J.elbow[i][0] < J.sh[0] ? "left" : "right", [e, hh] = H.ik(J.sh, T, L0.upper * kL, L0.lower * kL, pref);
        out.elbow[i] = e; out.hand[i] = hh;
      });
      return out;
    }
    const L0 = { upper: 15, lower: 14 }; // rig.js L (arm segments, figure units)
    const sinkingC = (A) => !!(A.sink || (A.do || []).some((q) => q && q.sink));
    HOOKS.onJoints("e033_2c_keepHands", (A, st, t, depth, J) => (A.keepHands && st && st.hands && !(st.down && t >= st.down.t0) ? keepHandsJ(A, st, J, t) : J));
    { const dv0 = depthView; depthView = function (A, g, gait, from, to, t0, dur) { return A && A.keepHands && sinkingC(A) ? null : dv0(A, g, gait, from, to, t0, dur); }; }
    { const tn0 = turning; turning = function (A, st, t) { return A && A.keepHands && st && st.hands ? false : tn0(A, st, t); }; }

    // ================================================================ mount (no-op for shots without these phases)
    function mount2C(S) {
      S.crowds.forEach((cw, k) => {
        const C = cw.C; if (C.kind === "animal") return;
        const ph = crowdPhases(C);
        if (ph.some((p) => p.behavior === "enter")) enterMount(S, cw, k);
        if (C._fol && ph.some((p) => p.behavior === "follow" && p.trail)) trailMount(S, cw);
        if (C.restless || ph.some((p) => p.restless)) restlessMount(S, cw);
      });
    }
    HOOKS.onMount("e033_2c", { post: mount2C });
  }
  // ---- H2-E033 engine pass 2C END
  // ---- H2-E034 engine pass B2 (machines + fire road, 2026-11-12)
  // The ninja story's machines and set pieces. Guides: guide/trains.md "Diesel track trolley (H2-E034)", guide/set-pieces.md
  // "H2-E034 engine pass B2", guide/aircraft.md "Jet cockpit POV + decompression (H2-E034)". Everything is OPT-IN (a new type or a
  // new field); a shot without them renders exactly as before. Items: trolley `kind: "diesel"` (side view, engine start / run / smoke,
  // headlight beam, cab gauge `fuel`, throttle, seats driver / bed / bed2 + the dead grabbing on `seat: { pos, … }`), keypad (steel
  // keypad, cover levered open, code typed), heat (steel glowing red-hot), fire_jets (rows of wall nozzles: fire sweeps the tunnel,
  // sputters dry), downpour (rain pouring down a shaft: column, splash, spreading pool, mist), water `actor` / `aim` / `spray` (a hose
  // in the hand sweeping a door), smoke `fade` (dies out), pram (rocks, handle grip), cabin_pov `style: "jet"` (night cockpit POV),
  // decompress (loose things sucked out of an opening + wind lines + fog burst).
  {
    const fB = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), fB2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), fB3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const kB = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    const PB = (par, d, fill, w, extra) => el("path", { d, fill, stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par);
    const adoptB = (E, o, S) => { if (E._ad || !S) return; E._ad = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    const toFrontB = (g, o) => { const S = o._stage; try { if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g); } catch (e) { /* validator */ } };
    const gradB = (defs, id, stops, attrs, kind) => { const gr = el(kind || "linearGradient", { id, ...(attrs || {}) }, defs); stops.forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a ?? 1 }, gr)); return gr; };
    let uidB = 0; const idB = (p) => `b2${p}${(uidB++).toString(36)}`;

    // ================================================================ TROLLEY kind "diesel" — the small yellow track trolley
    // { type: "trolley", kind: "diesel", id, x, y (the RAIL TOP under its middle), s?, face? (1 = front to the right), cab? ("front":
    //   engine + big headlamp at the front end, the console, the driver's box seat, the long flat bed behind — as painted on the E034
    //   plates | "back": the flat bed in front, the driver standing at the console behind it, the engine at the back, a small lamp on
    //   the bed's front end), moves (as a train: [{ at, dur, to: [x, y], ease }]; moving against `face` = reversing), start?: t
    //   (cranks: a cough + a puff at t, dies, catches at t + 1.1 with a big black puff — "starts on the second try"), run?: [[t0, t1]]
    //   (engine running: shake, exhaust puffs; default from `start` to `stop`), stop?: t (engine off: a last puff), lights?: true |
    //   false | [[t0, t1]] (headlight + beam + red tail lamp; default = while running), beam?: px | false (the beam's length, 700),
    //   fuel?: 0..1 | [[t, v]] (the round gauge on the console; the insert = `fuel_gauge { screen: true, level }`), throttle?: [[t,
    //   -1..1]] (the lever; default follows the travel: forward 0.7, reversing −0.6, still 0), color? ("#c9a83a"), engine? (grey), z? }
    //   — ≈ 4 m long (224 units), deck 0.7 m up. Seats (`ride: "<id>"`): "driver" (cab front: on the box seat; cab back: standing at
    //   the console; one hand on the throttle knob), "bed" (standing on the flat bed: free to fight — give it `do` poses), "bed2"
    //   (crouched mid-bed), "bed_back" (standing at the bed's far end facing back). The dead grabbing on: `seat: { pos: "front" |
    //   "back" | "side", dx? (units from the middle along the facing), at?: t (the lunge onto it starts), from?: [x, y] (stage px where
    //   it stood: it lunges from there over 0.35 s), climb?: [t0, t1] (pulls itself up onto the deck, ends crouched on it), off?: t
    //   (lets go / killed there: drops beside the rail and is LEFT BEHIND as the trolley runs on), side?: "near" | "far" }` — pair
    //   `off` with a `down` step at the same t on that actor. `grip: { obj: "<id>" }` = the hand on the throttle knob.
    const DSL = { wr: 14, wx: 64, deck: -38, beam: -28, front: 112, rail: -58 };
    // the two layouts: cab "front" (as painted on the E034 depot plates: engine + big headlamp at the front end, the console, the
    // driver's box seat, the long flat bed behind) | cab "back" (the flat bed at the front, the driver standing at the console
    // behind it, the engine at the back; a small headlamp on the bed's front end)
    const dslLay = (o) => (o.cab === "back"
      ? { back: true, eng: [-108, -70], stack: -84, lamp: [DSL.front + 4, -48, 4.5], con: -36, gauge: [-36, -86], lever: [-44, -72], drv: -56, bedX: [-62, DSL.front], bed: 62, bed2: 20, bedBack: 2 }
      : { back: false, eng: [66, 106], stack: 80, lamp: [111, -60, 8], con: 54, gauge: [54, -84], lever: [46, -66], seat: [20, 40], drv: 29, bedX: [-DSL.front, 18], bed: -42, bed2: -8, bedBack: -90 });
    const dslRuns = (o) => {
      if (o._dslR) return o._dslR;
      let r = Array.isArray(o.run) ? o.run.map((x) => x.slice()) : o.run === true ? [[0, 1e9]] : [];
      if (o.start != null) r.push([o.start + 1.1, o.stop ?? 1e9]);
      else if (!o.run && o.stop != null) r.push([0, o.stop]);
      return HIDB(o, "_dslR", r);
    };
    const HIDB = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true, writable: true }); } catch (e) { o[k] = v; } return v; };
    function dslState(o, t, S) {
      const [x, y, s] = trainAt(o, t, S), [x0] = trainAt(o, 0, S), [xa] = trainAt(o, t - 0.1, S), [xb] = trainAt(o, t + 0.1, S), f = o.face || 1;
      const v = (f * (xb - xa)) / 0.2 / s; // units / s along the facing (− = reversing)
      const run = inRanges(dslRuns(o), t);
      let cough = 0; if (o.start != null) { const tau = t - o.start; if (tau >= 0 && tau < 0.55) cough = Math.sin((tau / 0.55) * Math.PI); }
      let catchK = 0; if (o.start != null) { const tau = t - o.start - 1.1; if (tau >= 0 && tau < 0.5) catchK = 1 - tau / 0.5; }
      const vib = run ? Math.sin(t * 57) * 0.55 + Math.sin(t * 23.3) * 0.35 + catchK * Math.sin(t * 40) * 1.6 : cough ? Math.sin(t * 45) * 1.2 * cough : 0;
      const lit = o.lights === false ? false : Array.isArray(o.lights) ? inRanges(o.lights, t) : o.lights === true ? true : run;
      const thr = o.throttle != null ? clamp(kB(o.throttle, t, 0), -1, 1) : run ? (Math.abs(v) < 3 ? 0 : v > 0 ? 0.7 : -0.6) : 0;
      return { x, y, s, f, v, run, cough, catchK, vib, lit, thr, travel: (f * (x - x0)) / s, Ly: dslLay(o) };
    }
    const knobDsl = (Ly, thr) => { const a = (Ly.back ? 1 : -1) * thr * 34 * D2R; return [Ly.lever[0] + 16 * Math.sin(a), Ly.lever[1] - 16 * Math.cos(a)]; };
    function makeDsl(g, o, id) {
      id = String(id || "dsl").replace(/[^a-zA-Z0-9_-]/g, "");
      const Ly = dslLay(o), col = o.color || "#c9a83a", dk = shadeHex(col, 0.72), lt = shadeHex(col, 1.14), steel = "#4a4e52", eng = o.engine || "#55595d", E = { dsl: true, G: el("g", {}, g) };
      const defs = el("defs", {}, E.G);
      gradB(defs, id + "bm", [[0, "#fff4c4", 0.5], [0.35, "#ffe9a0", 0.2], [1, "#ffe9a0", 0]]);
      gradB(defs, id + "hl", [[0, "#fff8d8", 0.9], [0.4, "#ffd88a", 0.35], [1, "#ffd88a", 0]], {}, "radialGradient");
      gradB(defs, id + "tl", [[0, "#ff5a4a", 0.8], [1, "#ff2a1a", 0]], {}, "radialGradient");
      gradB(defs, id + "sm", [[0, "#2a2b2e", 0.9], [0.6, "#3a3b3f", 0.55], [1, "#3a3b3f", 0]], {}, "radialGradient");
      E.beam = el("path", { fill: `url(#${id}bm)`, opacity: 0 }, E.G); // drawn first: under the trolley
      el("ellipse", { cx: 0, cy: 1.5, rx: 116, ry: 4.5, fill: "#000", opacity: 0.28 }, E.G);
      const C = (E.C = el("g", {}, E.G)), Q = (d, f, w, x, par) => PB(par || C, d, f, w, x);
      // wheels (spoked discs) + axle boxes
      E.W = [];
      for (const wx of [-DSL.wx, DSL.wx]) {
        Q(circ(wx, -DSL.wr, DSL.wr), "#26292c", 2.6);
        const wg = el("g", {}, C); Q(circ(0, 0, 10.5), "#4a5056", 1.2, null, wg); Q("M-9.5,0 L9.5,0 M0,-9.5 L0,9.5 M-6.7,-6.7 L6.7,6.7 M-6.7,6.7 L6.7,-6.7", "none", 0, { stroke: "#7b8288", "stroke-width": 2 }, wg); Q(circ(0, 0, 3.4), "#9aa1a7", 1, null, wg);
        E.W.push({ g: wg, x: wx });
      }
      // side frame: the yellow beam under the deck, the skirt panel between the wheels, the buffers
      Q(`M${-DSL.front},${DSL.deck} L${DSL.front},${DSL.deck} L${DSL.front},${DSL.beam} L${-DSL.front},${DSL.beam} Z`, col, 2.4);
      Q(`M${-DSL.front + 2},${DSL.deck + 1.6} L${DSL.front - 2},${DSL.deck + 1.6}`, "none", 0, { stroke: lt, "stroke-width": 1.6 });
      let rv = ""; for (let x = -DSL.front + 8; x <= DSL.front - 8; x += 16) rv += circ(x, DSL.beam - 4, 0.9); Q(rv, "#6b5a20", 0);
      Q(`M-44,${DSL.beam} L44,${DSL.beam} L40,-12 L-40,-12 Z`, col, 2.2);
      Q(rrect(-16, DSL.beam + 4, 16, -15, 1.2), "#4a4e52", 1.4);
      Q(`M${-DSL.wx - 16},${DSL.beam} L${-DSL.wx - 12},-18 L${-DSL.wx + 12},-18 L${-DSL.wx + 16},${DSL.beam} M${DSL.wx - 16},${DSL.beam} L${DSL.wx - 12},-18 L${DSL.wx + 12},-18 L${DSL.wx + 16},${DSL.beam}`, "none", 0, { stroke: dk, "stroke-width": 2.2 });
      for (const sd of [-1, 1]) { const bx = sd * DSL.front; Q(rrect(Math.min(bx, bx + sd * 8), -34, Math.max(bx, bx + sd * 8), -26, 1.4), steel, 1.6); Q(rrect(Math.min(bx + sd * 8, bx + sd * 11), -37, Math.max(bx + sd * 8, bx + sd * 11), -23, 1.2), "#2b2f33", 1.6); }
      // the deck top (a dark steel plate with rivets)
      Q(`M${-DSL.front},${DSL.deck} L${DSL.front},${DSL.deck} L${DSL.front},${DSL.deck - 3} L${-DSL.front},${DSL.deck - 3} Z`, "#6b6a5a", 1.4);
      // the low side rail along the flat bed (what the dead grab)
      const [b0, b1] = Ly.bedX, rx = [b0 + 6, (b0 + b1) / 2, b1 - 6];
      const rail = rx.map((x) => `M${fB(x)},${DSL.deck - 3} L${fB(x)},${DSL.rail}`).join(" ") + ` M${fB(rx[0])},${DSL.rail} L${fB(rx[2])},${DSL.rail}`;
      Q(rail, "none", 0, { stroke: INK, "stroke-width": 5.2 }); Q(rail, "none", 0, { stroke: col, "stroke-width": 2.8 });
      // the engine block (dark steel, a rounded boiler-like housing, a gearbox under it, a yellow guard rail round it) + the stack
      const [e0, e1] = Ly.eng, ef = Ly.back ? e0 : e1, eb = Ly.back ? e1 : e0, sg = Ly.back ? -1 : 1; // ef = its outer (end) face
      Q(`M${eb},${DSL.deck - 3} L${eb},-66 Q${eb},-78 ${eb + sg * 12},-78 L${ef - sg * 10},-78 Q${ef},-78 ${ef},-66 L${ef},${DSL.deck - 3} Z`, eng, 2.6);
      Q(`M${eb + sg * 6},-72 L${ef - sg * 8},-72`, "none", 0, { stroke: shadeHex(eng, 1.3), "stroke-width": 2 });
      Q(rrect(Math.min(eb, ef) + 8, -54, Math.max(eb, ef) - 8, DSL.deck - 3, 1.5), shadeHex(eng, 1.18), 1.8);
      let lv = ""; for (let k = 0; k < 3; k++) lv += `M${Math.min(eb, ef) + 12},${-50 + k * 4} L${Math.max(eb, ef) - 12},${-50 + k * 4} `; Q(lv, "none", 0, { stroke: shadeHex(eng, 0.75), "stroke-width": 1.4 });
      Q(`M${ef},-74 Q${ef + sg * 5},-64 ${ef},-52`, "none", 0, { stroke: shadeHex(eng, 0.7), "stroke-width": 3 });
      const gr = `M${eb - sg * 3},${DSL.deck - 3} L${eb - sg * 3},-56 L${ef + sg * 1},-56 L${ef + sg * 1},${DSL.deck - 3}`;
      Q(gr, "none", 0, { stroke: INK, "stroke-width": 4.6 }); Q(gr, "none", 0, { stroke: col, "stroke-width": 2.4 });
      Q(`M${Ly.stack - 3.5},-78 L${Ly.stack - 3.5},-108 L${Ly.stack + 3.5},-108 L${Ly.stack + 3.5},-78 Z`, "#2b2f33", 1.8);
      Q(rrect(Ly.stack - 5, -96, Ly.stack + 5, -93, 0.8), "#3b3f44", 1.2);
      E.flap = Q(`M${Ly.stack - 4.5},-108 L${Ly.stack + 4.5},-108`, "none", 0, { stroke: INK, "stroke-width": 3 });
      E.top = [Ly.stack, -110];
      // the driver's box seat (cab front only: a yellow box, a brown back toward the bed)
      if (Ly.seat) { const [s0, s1] = Ly.seat; Q(rrect(s0, -58, s1, DSL.deck - 3, 1.5), col, 2.2); Q(rrect(s0 - 2, -80, s0 + 4, -56, 2), "#7a4a2a", 2); Q(rrect(s0, -61, s1 + 1, -56, 1.5), "#7a4a2a", 1.8); }
      // the console pedestal (yellow, a slanted top) with the round fuel gauge and the throttle lever
      const cx = Ly.con;
      Q(`M${cx - 6},${DSL.deck - 3} L${cx - 6},-80 L${cx + 6},-88 L${cx + 6},${DSL.deck - 3} Z`, col, 2.2);
      Q(`M${cx - 4},-78 L${cx - 4},-46`, "none", 0, { stroke: dk, "stroke-width": 1.4 });
      E.lever = el("g", {}, C); PB(E.lever, "M0,0 L0,-16", "none", 0, { stroke: INK, "stroke-width": 3.6 }); PB(E.lever, "M0,0 L0,-16", "none", 0, { stroke: "#7b8288", "stroke-width": 1.8 }); PB(E.lever, circ(0, -17, 2.8), "#c8322a", 1.2);
      Q(circ(Ly.lever[0], Ly.lever[1], 2), "#2b2f33", 1);
      Q(circ(Ly.gauge[0], Ly.gauge[1], 7.2), "#3b3f44", 1.8); Q(circ(Ly.gauge[0], Ly.gauge[1], 5.8), "#101210", 0.8); // the dial
      { const [gx, gy] = Ly.gauge, A = (v, r) => [gx + r * Math.cos((150 + 240 * v) * D2R), gy + r * Math.sin((150 + 240 * v) * D2R)], p0 = A(0, 4.4), p1 = A(0.14, 4.4);
        PB(C, `M${fB2(p0[0])},${fB2(p0[1])} A4.4,4.4 0 0,1 ${fB2(p1[0])},${fB2(p1[1])}`, "none", 0, { stroke: "#d8402e", "stroke-width": 1.6, "stroke-linecap": "butt" });
        let tk = ""; for (let i = 0; i <= 4; i++) { const a = A(i / 4, 3.6), b = A(i / 4, 5.2); tk += `M${fB2(a[0])},${fB2(a[1])} L${fB2(b[0])},${fB2(b[1])} `; } PB(C, tk, "none", 0, { stroke: "#f2f2ea", "stroke-width": 0.7 }); }
      E.needle = PB(C, "M0,0", "none", 0, { stroke: "#ffe9a0", "stroke-width": 1.2 });
      // the headlight (front) + the red tail lamp (back)
      const [lx, ly, lr] = Ly.lamp;
      E.hlGlow = el("circle", { cx: lx + lr * 0.6, cy: ly, r: lr * 4.5, fill: `url(#${id}hl)`, opacity: 0 }, C);
      if (Ly.back) Q(`M${lx - 4},${DSL.deck - 3} L${lx - 4},${ly + 3} L${lx + 1},${ly + 3} L${lx + 1},${DSL.deck - 3} Z`, "#2b2f33", 1.4);
      Q(circ(lx, ly, lr + 1.6), "#2b2f33", 2);
      E.lens = Q(`M${fB(lx + 0.4)},${fB(ly - lr)} A${lr},${lr} 0 0,1 ${fB(lx + 0.4)},${fB(ly + lr)} Z`, "#8a8a7a", 1);
      E.lamp = [lx + lr * 0.6, ly];
      E.tlGlow = el("circle", { cx: -DSL.front - 4, cy: -44, r: 12, fill: `url(#${id}tl)`, opacity: 0 }, C);
      Q(rrect(-DSL.front - 2, -48, -DSL.front + 3, DSL.deck, 1), "#2b2f33", 1.2); E.tail = Q(circ(-DSL.front - 3, -44, 2.4), "#5a1a14", 1);
      // exhaust puffs (stage space)
      gradB(defs, id + "sl", [[0, "#8a8d92", 0.9], [0.6, "#7a7d82", 0.5], [1, "#7a7d82", 0]], {}, "radialGradient"); // running exhaust: grey, reads on a dark tunnel
      E.puffs = Array.from({ length: 9 }, (_, k) => ({ e: el("circle", { r: 1, fill: `url(#${id}sl)`, opacity: 0 }, E.G), s: (hash(id + "pf" + k) % 1000) / 1000 }));
      E.big = Array.from({ length: 3 }, () => el("circle", { r: 1, fill: `url(#${id}sm)`, opacity: 0 }, E.G));
      E.Ly = Ly;
      return E;
    }
    function drawDsl(E, o, t, on, S) {
      const q = dslState(o, t, S), Ly = E.Ly;
      o._z = o.z ?? q.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      E.G.setAttribute("transform", `translate(${fB(q.x)},${fB(q.y)}) scale(${(q.f * q.s).toFixed(4)},${q.s.toFixed(4)})`);
      E.C.setAttribute("transform", `translate(0,${fB2(q.vib * 0.5)})`);
      E.W.forEach((w) => w.g.setAttribute("transform", `translate(${w.x},${-DSL.wr}) rotate(${fB(q.travel / DSL.wr / D2R)})`));
      // gauge needle (0 = empty at lower left … 1 = full at lower right) + the lever
      const fv = clamp(kB(o.fuel, t, 0.55), 0, 1) + (q.run ? Math.sin(t * 31) * 0.01 : 0), na = (150 + 240 * fv) * D2R, [gx, gy] = Ly.gauge;
      E.needle.setAttribute("d", `M${fB2(gx)},${fB2(gy)} L${fB2(gx + 4.8 * Math.cos(na))},${fB2(gy + 4.8 * Math.sin(na))}`);
      E.lever.setAttribute("transform", `translate(${Ly.lever[0]},${Ly.lever[1]}) rotate(${fB((Ly.back ? 1 : -1) * q.thr * 34)})`);
      // lights
      const L = q.lit ? 1 : 0, bl = (o.beam ?? 700) / q.s, [lx, ly] = E.lamp, lr = Ly.lamp[2];
      E.lens.setAttribute("fill", L ? "#fff2b8" : "#8a8a7a"); E.hlGlow.setAttribute("opacity", L ? fB3(0.9 + 0.08 * Math.sin(t * 13)) : 0);
      E.tail.setAttribute("fill", L ? "#ff4a3a" : "#5a1a14"); E.tlGlow.setAttribute("opacity", L ? 0.9 : 0);
      if (L && o.beam !== false) { E.beam.setAttribute("d", `M${fB(lx)},${fB(ly - lr * 0.8)} L${fB(lx + bl)},${fB(ly - lr - bl * 0.08)} L${fB(lx + bl)},${fB(-2 + bl * 0.02)} L${fB(lx)},${fB(ly + lr * 0.8)} Z`); E.beam.setAttribute("opacity", 1); }
      else E.beam.setAttribute("opacity", 0);
      // exhaust: steady puffs while running (thicker with the throttle), black coughs at the start, a last puff at the stop
      const top = E.top, sp = Math.abs(q.v), back = -1 * Math.sign(q.v || 1);
      E.puffs.forEach((P, k) => {
        if (!q.run) { P.e.setAttribute("opacity", 0); return; }
        const per = 0.9, age = (((t / per + k / E.puffs.length + P.s * 0.1) % 1) + 1) % 1, r = 3 + age * (10 + 6 * Math.abs(q.thr)), drift = back * age * (10 + sp * 0.5) - 6 * age;
        P.e.setAttribute("cx", fB(top[0] + drift + (P.s - 0.5) * 4)); P.e.setAttribute("cy", fB(top[1] - age * 34));
        P.e.setAttribute("r", fB(r)); P.e.setAttribute("opacity", fB3((0.32 + 0.3 * Math.abs(q.thr)) * Math.sin(Math.min(1, age * 1.2) * Math.PI)));
      });
      const bursts = []; if (o.start != null) bursts.push([o.start + 0.12, 0.6], [o.start + 1.12, 1.2]); if (o.stop != null) bursts.push([o.stop, 0.7]);
      E.big.forEach((c, k) => {
        const B = bursts[k]; if (!B) { c.setAttribute("opacity", 0); return; }
        const age = (t - B[0]) / 1.4; if (age < 0 || age > 1) { c.setAttribute("opacity", 0); return; }
        c.setAttribute("cx", fB(top[0] - 8 * age)); c.setAttribute("cy", fB(top[1] - 6 - age * 40));
        c.setAttribute("r", fB(6 + 22 * B[1] * Math.sqrt(age))); c.setAttribute("opacity", fB3(0.9 * (1 - age)));
      });
      const fl = Math.abs(Math.sin(t * 19));
      E.flap.setAttribute("d", q.run || q.cough ? `M${Ly.stack - 4.5},-108 L${fB(Ly.stack + 4.5 - 2 * fl)},${fB(-110 - 3 * fl)}` : `M${Ly.stack - 4.5},-108 L${Ly.stack + 4.5},-108`);
    }
    // seats: positions in trolley units (x along the facing, y up from the rail top)
    function dslWorld(q, lx, ly) { return [q.x + q.f * lx * q.s, q.y + ly * q.s]; }
    // a rider's own `face` steps turn it round on the trolley (face −1 = toward the back end), relative to the trolley's facing
    const stepFaceDsl = (A, t) => { let f = 1; for (const s of (A && A.do) || []) { if (typeof s.t === "number" && s.t > t) break; if (s.face === 1 || s.face === -1) f = s.face; } return f; };
    function seatDsl(o, sk, t, S, A) {
      const p = seatDsl0(o, sk, t, S);
      if (!A && S && S.list) { const L = S.list.filter((a) => a.ride === o.id && a.seat === sk); if (L.length === 1) A = L[0]; }
      if (A && !(sk && typeof sk === "object")) {
        const sf = stepFaceDsl(A, t); p.face = p.face * sf;
        // lying on the bed (lie_*, sleep_curl, rest_*, quail…): the body runs back from the feet — lay it along the flat bed, head
        // toward the end it faces away from, so nobody hangs off the end
        let ps = null; for (const s of A.do || []) { if (typeof s.t === "number" && s.t > t) break; if (s.pose) ps = s.pose; }
        const pn = typeof ps === "string" ? ps : ps && typeof ps.base === "string" ? ps.base : ps && typeof ps.legs === "string" ? ps.legs : "";
        if (/^(lie|sleep|rest_|z_lie|z_prone|quail|tuck|hug_knees|sit_slump)/.test(pn) && /^bed/.test(String(sk || "bed"))) {
          const q = dslState(o, t, S), Ly = q.Ly, lx = sf > 0 ? Ly.bedX[1] - 10 : Ly.bedX[0] + 10; p.x = q.x + q.f * lx * q.s;
        }
      }
      return p;
    }
    // riders are positioned by their seat in renderShot, but blows / throws / grips read actorState: give a diesel-trolley rider its
    // seat there too (before, a rider had no stage x / y → a throw from the bed crashed, `samp` on an empty path)
    {
      const as0 = actorState;
      actorState = function (A, t, plate, depth) {
        const st = as0(A, t, plate, depth);
        if (!st || !A || typeof A.ride !== "string" || !CUR || !CUR.objs) return st;
        const ob = CUR.objs.find((x) => x.o.id === A.ride && x.o.type === "trolley" && x.o.kind === "diesel");
        if (!ob || !(A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b)) return st;
        const p = seatDsl(ob.o, A.seat, t, CUR, A);
        st.x = p.x; st.y = p.y; st.face = p.face * (A.rideFace || 1); st.rideS = p.s;
        if (!(A.do || []).some((s2) => s2.pose && s2.t <= t)) st.pose = p.pose;
        return st;
      };
    }
    function seatDsl0(o, sk, t, S) {
      const q = dslState(o, t, S), Ly = q.Ly, sway = q.run ? Math.sin(t * 3.1) * 1.2 : 0, dy = DSL.deck - 3 + q.vib * 0.5, zz = (o.z ?? q.y) + 1;
      if (sk && typeof sk === "object") return grabSeat(o, sk, t, S, q);
      if (sk === "driver") {
        const knob = knobDsl(Ly, q.thr), fx = Ly.drv, [x, y] = dslWorld(q, fx, dy), h = [knob[0] - fx - 0.6, knob[1] - dy + 1];
        const pose = Ly.back
          ? { lean: 6 + sway * 0.5, legs: [{ a: 8, k: 6 }, { a: -6, k: 4 }], arms: [{ ik: [h[0] - 2, h[1] + 3], elbow: "down" }, { ik: h, elbow: "down" }] }
          : { lean: -2 + sway * 0.4, bob: 26, legs: [{ ik: [19, 0], bend: "up" }, { ik: [17, 0], bend: "up" }], arms: [{ ik: [Ly.gauge[0] - fx - 8, Ly.gauge[1] - dy + 10], elbow: "down" }, { ik: h, elbow: "down" }] };
        return { x, y, s: q.s, face: q.f, z: zz, pose };
      }
      if (sk === "bed2") { const [x, y] = dslWorld(q, Ly.bed2, dy); return { x, y, s: q.s, face: q.f, z: zz, pose: { legs: "crouch", arms: "crouch", lean: 10 + sway } }; }
      const braced = (sw) => ({ lean: 5 + sw, bob: 3, legs: [{ a: 16, k: 18 }, { a: -14, k: 10 }], arms: [{ a: 22, e: 30 }, { a: -14, e: 26 }] }); // knees soft against the sway
      if (sk === "bed_back") { const [x, y] = dslWorld(q, Ly.bedBack, dy); return { x, y, s: q.s, face: -q.f, z: zz, pose: braced(-sway) }; }
      // "bed" (default): standing on the flat bed
      const [x, y] = dslWorld(q, Ly.bed, dy);
      return { x, y, s: q.s, face: q.f, z: zz, pose: braced(sway) };
    }
    // a dead one grabbing on: lunges from `from`, hangs on the front end / the side rail with its hands on the deck (feet dragging on
    // the sleepers), may climb up, and at `off` drops beside the rail and stays where it fell
    function grabSeat(o, G, t, S, q) {
      const Ly = q.Ly, end = G.pos === "back" ? -1 : 1, onEnd = (G.pos || "front") !== "side", dx = G.dx ?? (onEnd ? end * (DSL.front + 16) : (Ly.bedX[0] + Ly.bedX[1]) / 2), far = G.side === "far";
      const zz = (o.z ?? q.y) + (far ? -3 : 3), faceL = onEnd ? -end : 1; // on an end it faces the trolley; at the side it faces along
      const at = (tt) => {
        const qq = tt === t ? q : dslState(o, tt, S), c0 = G.climb ? smooth(seg(tt, G.climb[0], G.climb[1])) : 0;
        const lx = onEnd ? lerp(dx, end * (DSL.front - 12), c0) : dx, ly = lerp(onEnd ? 0 : far ? -8 : 10, DSL.deck - 3, c0) + qq.vib * 0.5 * c0; // at the side: feet on the ground beside the track
        return { qq, c0, p: dslWorld(qq, lx, ly) };
      };
      if (G.off != null && t >= G.off) { // let go: frozen where it fell off, settling to the rail level
        const A0 = at(G.off), u = smooth(seg(t, G.off, G.off + 0.3));
        const p = [A0.p[0] + q.f * end * 4 * q.s * u * (onEnd ? 1 : 0), lerp(A0.p[1], A0.qq.y + (far ? -14 : 30) * q.s, u)]; // off the side of the track (near / far), never under the wheels
        return { x: p[0], y: p[1], s: q.s, face: faceL * q.f, z: zz, pose: "z_stand" };
      }
      const A = at(t); let p = A.p;
      if (G.from && G.at != null) { const u = smooth(seg(t, G.at, G.at + 0.35)); p = [lerp(G.from[0], p[0], u), lerp(G.from[1], p[1], u)]; }
      const drag = Math.min(1, Math.abs(q.v) / 120), c0 = A.c0, ly = lerp(onEnd ? 0 : far ? -8 : 10, DSL.deck - 3, c0);
      // hands on the deck edge (an end) / on the side rail, in the figure's own units (x forward along its facing)
      const hands = onEnd ? [Math.abs(dx) - DSL.front + 6 - 6 * c0, DSL.deck - 2 - ly] : [6, DSL.rail - 1 - ly];
      let pose;
      if (c0 > 0.85) pose = { view: "side", lean: 48, bob: 22, ht: 12, legs: [{ ik: [8, 0] }, { ik: [-8, 0] }], arms: [{ ik: [20, -10], elbow: "down" }, { ik: [24, -12], elbow: "down" }] }; // crouched on the deck, clawing forward
      else pose = { view: "side", lean: 34 + 14 * drag + 16 * c0, bob: 4 + 10 * c0, ht: 6, legs: [{ a: -18 * drag - 12, k: 16 + 30 * c0 }, { a: -30 * drag - 6, k: 10 + 40 * c0 }],
        arms: [{ ik: [hands[0] + 3, hands[1] + 1], elbow: "down" }, { ik: [hands[0], hands[1]], elbow: "down" }] };
      return { x: p[0], y: p[1], s: q.s, face: faceL * q.f, z: zz, pose };
    }
    {
      const T0 = OBJ.trolley;
      OBJ.trolley = {
        ...T0,
        make: (g, o, id) => (o.kind === "diesel" ? makeDsl(g, o, id) : T0.make(g, o, id)),
        draw: (E, o, t, on, S) => (E && E.dsl ? drawDsl(E, o, t, on, S) : T0.draw(E, o, t, on, S)),
        seat: (o, sk, t, S) => (o.kind === "diesel" ? seatDsl(o, sk, t, S) : T0.seat(o, sk, t, S)),
        gripPt: (o, t, S) => { if (o.kind !== "diesel") return [o.x, o.y - 94 * (o.s || scaleAt(S.plate, o.y))]; const q = dslState(o, t, S); return dslWorld(q, ...knobDsl(q.Ly, q.thr)); },
      };
    }

    // ================================================================ KEYPAD — a steel keypad with a small screen
    // { type: "keypad", x, y (the plate's centre), w? (px: the steel plate's width, 46 — an insert close-up: 520), rot?, cover?:
    //   [[t, 0..1]] (the steel cover over the keys, hinged on its left edge: 0 shut … 1 levered open, swung out to the left; the screen
    //   stays visible), hud?: true (an insert close-up: fixed on screen while the camera moves), pry?: t (the cover pops:
    //   a spark + a jolt), code? ("4471"), keys?: [t0, t1] (the code keyed digit by digit: each key lights as it is pressed, the
    //   digits appear on the screen), stars?: true (the screen shows * instead of the digits), ok?: t (the screen turns green, a
    //   tick), screen? ("#7fd6a0" glow colour; idle screen shows a dim bar), glow?: true (a soft halo round the lit screen),
    //   front?: true, at, until } — plate 0.18 × 0.26 m: four corner bolts, a dark screen at the top, 12 keys (3 × 4).
    function makeKeypad(g, o, id) {
      if (o.front) toFrontB(g, o);
      id = String(id || "kp").replace(/[^a-zA-Z0-9_-]/g, "");
      const E = { G: el("g", {}, g) }, defs = el("defs", {}, E.G);
      gradB(defs, id + "st", [[0, "#9aa3aa"], [0.5, "#7d868d"], [1, "#5e666c"]], { x1: 0, y1: 0, x2: 1, y2: 1 });
      gradB(defs, id + "gl", [[0, o.screen || "#7fd6a0", 0.55], [1, o.screen || "#7fd6a0", 0]], {}, "radialGradient");
      const C = (E.C = el("g", {}, E.G)), Q = (d, f, w, x, par) => PB(par || C, d, f, w, x);
      E.halo = el("ellipse", { cx: 0, cy: -38, rx: 52, ry: 22, fill: `url(#${id}gl)`, opacity: 0 }, C);
      Q(rrect(-50, -72, 50, 72, 6), `url(#${id}st)`, 3.2);
      Q(rrect(-44, -66, 44, 66, 4), "none", 0, { stroke: "#aab2b8", "stroke-width": 1.4, fill: "none" });
      for (const [bx, by] of [[-42, -64], [42, -64], [-42, 64], [42, 64]]) { Q(circ(bx, by, 3.2), "#c9cdcf", 1.2); Q(`M${bx - 1.8},${by} L${bx + 1.8},${by}`, "none", 0, { stroke: "#4a5056", "stroke-width": 1 }); }
      Q(rrect(-36, -56, 36, -24, 3), "#121a16", 2.4);
      E.scr = Q(rrect(-33, -53, 33, -27, 2), "#1d2a24", 0);
      E.bar = el("rect", { x: -26, y: -42, width: 0, height: 3, fill: o.screen || "#7fd6a0", opacity: 0.5 }, C);
      E.txt = el("text", { x: 0, y: -33, "text-anchor": "middle", "font-family": "IBM Plex Mono, monospace", "font-size": 17, "font-weight": 700, fill: o.screen || "#7fd6a0", "letter-spacing": 3 }, C);
      E.tick = PB(C, "M-8,-41 L-2,-35 L10,-48", "none", 0, { stroke: "#9cff9c", "stroke-width": 3.4, opacity: 0 });
      E.keys = []; const lab = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
      lab.forEach((s, i) => {
        const cx = -24 + (i % 3) * 24, cy = -8 + Math.floor(i / 3) * 18, kg = el("g", {}, C);
        const k = Q(rrect(cx - 9, cy - 6.5, cx + 9, cy + 6.5, 2.2), "#d6dadc", 1.6, null, kg);
        el("text", { x: cx, y: cy + 3.6, "text-anchor": "middle", "font-family": "IBM Plex Mono, monospace", "font-size": 9.5, "font-weight": 700, fill: "#2b2f33" }, kg).textContent = s;
        E.keys.push({ k, g: kg, s });
      });
      // the cover: a hinged steel lid over the keys (hinge on its left edge, x −42); open = swung out to the left (flipped)
      E.cov = el("g", {}, C);
      E.covF = Q(rrect(-42, -20, 42, 66, 4), "#8a939a", 2.8, null, E.cov);
      Q("M-32,-12 L32,-12", "none", 0, { stroke: "#a9b1b7", "stroke-width": 2 }, E.cov); Q(rrect(30, 14, 36, 34, 1.5), "#5e666c", 1.4, null, E.cov);
      Q("M-42,-18 L-42,-2 M-42,48 L-42,64", "none", 0, { stroke: INK, "stroke-width": 4 }); // the hinge knuckles
      E.spark = Array.from({ length: 7 }, () => PB(C, "M0,0", "none", 0, { stroke: "#ffd27a", "stroke-width": 2, opacity: 0 }));
      return E;
    }
    function drawKeypad(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const sc = (o.w || 46) / 100, pry = o.pry ?? null;
      let jolt = 0; if (pry != null && t >= pry && t < pry + 0.3) jolt = Math.sin((t - pry) * 60) * 2 * (1 - (t - pry) / 0.3);
      E.G.setAttribute("transform", `translate(${fB(o.x ?? 960)},${fB(o.y ?? 540)}) rotate(${fB2(o.rot || 0)}) scale(${sc.toFixed(4)})`);
      E.C.setAttribute("transform", `translate(${fB2(jolt)},0)`);
      const cv = clamp(kB(o.cover, t, 0), 0, 1), ky = Math.cos(cv * Math.PI * 0.92); // 1 shut … −0.97 open (flipped out left of the hinge)
      E.cov.setAttribute("transform", `translate(-42,0) scale(${fB3(ky)},1) translate(42,0)`);
      E.cov.setAttribute("opacity", Math.abs(ky) < 0.02 ? 0 : 1); E.covF.setAttribute("fill", ky < 0 ? "#6e767c" : "#8a939a");
      // typing: digits pressed one by one in [t0, t1]
      const code = String(o.code ?? "4471"), ty = Array.isArray(o.keys) ? o.keys : null, n = code.length;
      let shown = 0, press = -1;
      if (ty) { const step = (ty[1] - ty[0]) / Math.max(1, n); for (let i = 0; i < n; i++) { const ti = ty[0] + i * step; if (t >= ti) shown = i + 1; if (t >= ti && t < ti + Math.min(0.22, step * 0.7)) press = i; } }
      E.keys.forEach((K) => { const hit = press >= 0 && K.s === code[press]; K.k.setAttribute("fill", hit ? "#fff3b0" : "#d6dadc"); K.g.setAttribute("transform", hit ? `translate(0,1)` : ""); });
      const ok = o.ok != null && t >= o.ok, lit = ty ? t >= ty[0] - 0.4 : true;
      E.scr.setAttribute("fill", ok ? "#1f4a2a" : lit ? "#1d3a2c" : "#1d2a24");
      E.txt.textContent = ok ? "" : shown ? (o.stars ? "*".repeat(shown) : code.slice(0, shown)) : "";
      E.bar.setAttribute("width", !shown && !ok && lit ? fB(52 * (0.5 + 0.5 * Math.sin(t * 3))) : 0);
      E.tick.setAttribute("opacity", ok ? 1 : 0);
      E.halo.setAttribute("opacity", o.glow === false ? 0 : lit ? fB3(0.75 + 0.1 * Math.sin(t * 7)) : 0.25);
      E.spark.forEach((p, i) => {
        const age = pry == null ? -1 : (t - pry) / 0.35;
        if (age < 0 || age > 1) { p.setAttribute("opacity", 0); return; }
        const a = (-150 + i * 22 + ((hash("kp" + i) % 30) - 15)) * D2R, r0 = 6 + 40 * age, r1 = r0 + 10;
        p.setAttribute("d", `M${fB(Math.cos(a) * r0)},${fB(-20 + Math.sin(a) * r0)} L${fB(Math.cos(a) * r1)},${fB(-20 + Math.sin(a) * r1)}`); p.setAttribute("opacity", fB3(1 - age));
      });
    }
    OBJ.keypad = { make: (g, o, id) => makeKeypad(g, o, id), draw: (E, o, t, on) => drawKeypad(E, o, t, on) };

    // ================================================================ HEAT — steel glowing red-hot
    // { type: "heat", poly: [[x, y], …] | box: [x0, y0, x1, y1], heat: [[t, 0..1]] (0 cold … 0.5 dull red … 1 orange-hot; or at + grow +
    //   die: [t, dur]), edge? (px, 0.12 of the size: the rim runs hotter), shimmer?: true (heat waves rising off it), halo?: true, at,
    //   until, front?: true } — the shield / plate / door painted on the plate turns red-hot where it is: a deep red wash, a hotter
    //   orange rim, a flicker, a soft halo and wavering heat lines above. Lay the poly tight on the painted steel.
    function makeHeat(g, o, id) {
      if (o.front) toFrontB(g, o);
      id = String(id || "ht").replace(/[^a-zA-Z0-9_-]/g, "");
      const pts = o.poly || (o.box ? [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]] : [[900, 400], [1020, 400], [1020, 700], [900, 700]]);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const d = "M" + pts.map((p) => `${fB(p[0])},${fB(p[1])}`).join(" L") + " Z", E = { G: el("g", {}, g), bb, d }, defs = el("defs", {}, E.G);
      const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, R = Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.75;
      gradB(defs, id + "c", [[0, "#ff7a2a", 0.95], [0.6, "#c8261a", 0.85], [1, "#7a1208", 0.8]], { gradientUnits: "userSpaceOnUse", cx, cy, r: R }, "radialGradient");
      gradB(defs, id + "h", [[0, "#ff5a1a", 0.5], [1, "#ff3a10", 0]], { gradientUnits: "userSpaceOnUse", cx, cy, r: R * 1.5 }, "radialGradient");
      E.halo = el("ellipse", { cx, cy, rx: (bb[2] - bb[0]) * 0.9 + 40, ry: (bb[3] - bb[1]) * 0.75 + 40, fill: `url(#${id}h)`, opacity: 0 }, E.G);
      E.body = el("path", { d, fill: `url(#${id}c)`, opacity: 0, style: "mix-blend-mode:screen" }, E.G);
      E.rim = el("path", { d, fill: "none", stroke: "#ffb04a", "stroke-linejoin": "round", opacity: 0 }, E.G);
      E.waves = Array.from({ length: 5 }, () => el("path", { fill: "none", stroke: "#ffd8a0", "stroke-width": 2, "stroke-linecap": "round", opacity: 0 }, E.G));
      return E;
    }
    function drawHeat(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      let h;
      if (o.heat != null) h = kB(o.heat, t, 0);
      else { const a = o.at || 0; h = o.grow ? smooth(seg(t, a, a + o.grow)) : 1; if (o.die) h *= 1 - smooth(seg(t, o.die[0], o.die[0] + (o.die[1] || 1.5))); }
      h = clamp(h, 0, 1);
      const fl = 1 + 0.06 * Math.sin(t * 11) + 0.04 * Math.sin(t * 27 + 1), bb = E.bb, w = bb[2] - bb[0], hh = bb[3] - bb[1];
      E.body.setAttribute("opacity", fB3(clamp(h * 1.1, 0, 0.92) * fl));
      E.rim.setAttribute("opacity", fB3(clamp((h - 0.25) * 1.4, 0, 0.95) * fl)); E.rim.setAttribute("stroke-width", fB(Math.max(2, (o.edge ?? Math.min(w, hh) * 0.12) * h)));
      E.halo.setAttribute("opacity", o.halo === false ? 0 : fB3(h * 0.85 * fl));
      E.waves.forEach((p, i) => {
        if (o.shimmer === false || h < 0.3) { p.setAttribute("opacity", 0); return; }
        const age = ((t * 0.7 + i / E.waves.length) % 1), x = bb[0] + w * (0.15 + 0.7 * ((i * 0.37) % 1)), y0 = bb[1] - age * hh * 0.5;
        let d = `M${fB(x)},${fB(y0)}`; for (let k = 1; k <= 4; k++) d += ` L${fB(x + Math.sin(t * 9 + k * 1.7 + i) * 4)},${fB(y0 - k * 9)}`;
        p.setAttribute("d", d); p.setAttribute("opacity", fB3(0.35 * h * Math.sin(age * Math.PI)));
      });
    }
    OBJ.heat = { make: (g, o, id) => makeHeat(g, o, id), draw: (E, o, t, on) => drawHeat(E, o, t, on) };

    // ================================================================ FIRE_JETS — wall nozzles shooting fire across a tunnel
    // { type: "fire_jets", jets?: [{ from: [x, y], to?: [x, y] | dir?: [dx, dy], len? (px), w? (px) }], rows?: [{ a: [x, y] (the nearest
    //   nozzle), b: [x, y] (the farthest), n (nozzles in the row), aim?: [x, y] (each jet points at this point) | dir?: [dx, dy] (all
    //   parallel: across the tunnel / along it), len? (px at a, 420), w? (px at a, 70), kb? (size at b ÷ size at a; default from the
    //   distances to `aim`), endX? (px: every jet of the row stops where it reaches this x — the shield / wall it hits — and splashes
    //   up and down that surface) }], at, sweep?: { dur (s for the opening to run the row), from?: "far" | "near" } (default: all open
    //   at `at`), until?: t (the fuel runs dry: every jet sputters out over `sputter` s, 0.9, a smoke puff at each nozzle), smoke?: true
    //   (dark smoke rolling off the flames), glow?: true (a warm halo on each), front?: true } — each jet = a licking tongue of flame +
    //   a stream of fire puffs flowing out of the nozzle, growing, red-orange outside, yellow inside. Pair with `plate_fade` to the
    //   painted fire twin, a warm `glow`, a crowd `kill` (order "far" / "near", the same dur) and the roar SFX.
    function fjList(o) {
      if (o._fj) return o._fj;
      const L = [];
      const cut = (p, d, len, endX) => (endX == null || Math.abs(d[0]) < 1e-3 ? { len, hit: false } : (() => { const l2 = (endX - p[0]) / d[0]; return l2 > 0 && l2 < len ? { len: l2, hit: true } : { len, hit: false }; })());
      for (const j of o.jets || []) { const d = j.to ? [j.to[0] - j.from[0], j.to[1] - j.from[1]] : j.dir || [1, 0], ln = j.to ? Math.hypot(d[0], d[1]) : j.len || 400, n = Math.hypot(d[0], d[1]) || 1, dd = [d[0] / n, d[1] / n], c = cut(j.from, dd, ln, j.endX); L.push({ p: j.from, d: dd, len: c.len, hit: c.hit, w: j.w || ln * 0.16, u: 0 }); }
      for (const R of o.rows || []) {
        const n = Math.max(1, R.n || 6), da = R.aim ? Math.hypot(R.aim[0] - R.a[0], R.aim[1] - R.a[1]) : 1, db = R.aim ? Math.hypot(R.aim[0] - R.b[0], R.aim[1] - R.b[1]) : 1, kb = R.kb ?? (R.aim ? clamp(db / Math.max(1, da), 0.05, 1) : 1);
        for (let i = 0; i < n; i++) {
          const u = n === 1 ? 0 : i / (n - 1), p = [lerp(R.a[0], R.b[0], u), lerp(R.a[1], R.b[1], u)], k = lerp(1, kb, u);
          let d = R.aim ? [R.aim[0] - p[0], R.aim[1] - p[1]] : R.dir || [1, 0]; const m = Math.hypot(d[0], d[1]) || 1; d = [d[0] / m, d[1] / m];
          const c = cut(p, d, (R.len || 420) * k, R.endX);
          L.push({ p, d, len: c.len, hit: c.hit, w: (R.w || 70) * k, u });
        }
      }
      return HIDB(o, "_fj", L);
    }
    const FJ_N = 9; // fire puffs per jet
    function makeFireJets(g, o, id) {
      if (o.front) toFrontB(g, o);
      id = String(id || "fj").replace(/[^a-zA-Z0-9_-]/g, "");
      const E = { G: el("g", {}, g), J: [] }, defs = el("defs", {}, E.G);
      gradB(defs, id + "g", [[0, "#ffb347", 0.55], [1, "#ff6a1a", 0]], {}, "radialGradient");
      gradB(defs, id + "s", [[0, "#3a2a24", 0.8], [0.6, "#4a3a34", 0.45], [1, "#4a3a34", 0]], {}, "radialGradient");
      gradB(defs, id + "o", [[0, "#ff8a2a", 0.95], [0.7, "#e2461a", 0.85], [1, "#c8361a", 0]], {}, "radialGradient");
      gradB(defs, id + "c", [[0, "#fff1a8", 1], [0.55, "#ffd25a", 0.9], [1, "#ffb347", 0]], {}, "radialGradient");
      const L = fjList(o);
      L.forEach((j, i) => {
        const r = rng(hash(id + "j" + i)), G = el("g", {}, E.G);
        const J = { G, j, s: r(), halo: el("ellipse", { fill: `url(#${id}g)`, opacity: 0 }, G), smoke: Array.from({ length: 3 }, () => el("circle", { r: 1, fill: `url(#${id}s)`, opacity: 0 }, G)),
          outer: el("path", { fill: "#d8401a", stroke: "#8f2410", "stroke-width": 1.2, "stroke-linejoin": "round", opacity: 0 }, G) };
        J.po = Array.from({ length: FJ_N }, () => el("circle", { r: 1, fill: `url(#${id}o)`, opacity: 0 }, G));
        J.mid = el("path", { fill: "#f2862a", opacity: 0 }, G);
        J.pc = Array.from({ length: FJ_N }, () => el("circle", { r: 1, fill: `url(#${id}c)`, opacity: 0 }, G));
        J.core = el("path", { fill: "#ffd25a", opacity: 0 }, G);
        J.splat = Array.from({ length: 4 }, () => el("path", { fill: "#f2762a", stroke: "#a8380f", "stroke-width": 1, opacity: 0 }, G));
        J.licks = Array.from({ length: 5 }, (_, m) => ({ p: el("path", { fill: "#f2762a", stroke: "#a8380f", "stroke-width": 1, "stroke-linejoin": "round", opacity: 0 }, G), c: el("path", { fill: "#ffd25a", opacity: 0 }, G), u: 0.22 + m * 0.16 + r() * 0.06, s: r() }));
        J.puff = el("circle", { r: 1, fill: `url(#${id}s)`, opacity: 0 }, G);
        E.J[i] = J;
      });
      // painter's order: far (higher on the screen / smaller) jets first
      L.map((j, i) => [j.w, i]).sort((a, b) => a[0] - b[0]).forEach(([, i]) => E.G.appendChild(E.J[i].G));
      return E;
    }
    // depth: each jet is its own piece sorted with the actors at its nozzle's y (the dead nearer than the jet stand in front of it)
    Object.defineProperty(OBJ, "__b2piece", { value: { make: () => ({}), draw: () => {} }, enumerable: false }); // internal: a sorted piece of an object (not a planner type)
    function sortJets(E, o, S) {
      if (E._sorted || !S || o.front || o.layer === "back") return; E._sorted = true;
      E.J.forEach((J) => S.objs.push({ o: { type: "__b2piece", z: o.z ?? J.j.p[1] }, g: J.G, E: {}, sortable: true }));
    }
    function drawFireJets(E, o, t, on, S) {
      sortJets(E, o, S);
      E.G.setAttribute("opacity", on ? 1 : 0); E.J.forEach((J) => J.G.setAttribute("opacity", on ? 1 : 0)); if (!on) return;
      const a = o.at || 0, sw = o.sweep || null, sput = o.sputter ?? 0.9, until = o.until;
      E.J.forEach((J, i) => {
        const j = J.j; let t0 = a;
        if (sw && sw.dur) t0 = a + (sw.from === "near" ? j.u : 1 - j.u) * sw.dur;
        let k = smooth(seg(t, t0, t0 + 0.3));
        if (until != null && t >= until) { const tau = (t - until) / sput, blip = tau < 1 ? (Math.sin(tau * 26 + J.s * 6) > 0.1 ? 1 : 0.25) : 0; k *= Math.max(0, 1 - tau) * blip; }
        const fl = 0.86 + 0.1 * Math.sin(t * (13 + J.s * 7) + J.s * 20) + 0.06 * Math.sin(t * (31 + J.s * 5) + i);
        const len = j.len * k * (j.hit ? 1 : fl), w = j.w * (0.55 + 0.45 * k), [px, py] = j.p, [dx, dy] = j.d, nx = -dy, ny = dx;
        const hide = () => { [J.outer, J.mid, J.core, J.halo].forEach((e) => e.setAttribute("opacity", 0)); J.po.concat(J.pc, J.smoke, J.splat, J.licks.map((x) => x.p), J.licks.map((x) => x.c)).forEach((c) => c.setAttribute("opacity", 0)); };
        if (k < 0.02) hide();
        else {
          const wob = (q) => Math.sin(t * (9 + J.s * 6) + q * 3 + i) * w * 0.2;
          const shape = (wk, lk) => { // a tongue: thin at the nozzle, swelling, ragged licking tip
            const P = (u, side) => { const ww = w * wk * (0.16 + 0.84 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.62)) * (u > 0.82 && !j.hit ? 1 - (u - 0.82) * 3 : 1), wv = wob(u) * u; return [px + dx * len * lk * u + nx * (side * ww + wv), py + dy * len * lk * u + ny * (side * ww + wv)]; };
            let d = "M" + P(0, 1).map(fB).join(","); for (let s2 = 1; s2 <= 8; s2++) d += " L" + P(s2 / 8, 1).map(fB).join(",");
            if (!j.hit) { const tip = [px + dx * len * lk * (1.05 + 0.05 * Math.sin(t * 17 + i)) + nx * wob(1.3), py + dy * len * lk * 1.05 + ny * wob(1.3)]; d += " L" + tip.map(fB).join(","); }
            for (let s2 = 8; s2 >= 0; s2--) d += " L" + P(s2 / 8, -1).map(fB).join(","); return d + " Z";
          };
          J.outer.setAttribute("d", shape(1, 1)); J.mid.setAttribute("d", shape(0.62, 0.92)); J.core.setAttribute("d", shape(0.26, 0.7));
          J.outer.setAttribute("opacity", 0.9); J.mid.setAttribute("opacity", 0.92); J.core.setAttribute("opacity", 0.92);
          // the flowing fire puffs (out of the nozzle, growing, licking up a little as they go)
          for (let m = 0; m < FJ_N; m++) {
            const age = (((t - t0) * (2.2 + J.s) + m / FJ_N + J.s) % 1 + 1) % 1, along = Math.min(age, 1), rr = w * (0.25 + 0.95 * Math.pow(along, 0.7)) * (0.85 + 0.3 * Math.sin(m * 2.1 + J.s * 9));
            const off = Math.sin(m * 1.7 + t * 6 + J.s * 5) * w * 0.35 * along, lift = -along * along * w * 0.5;
            const cx = px + dx * len * along + nx * off, cy = py + dy * len * along + ny * off + lift, fade = along > 0.8 ? (1 - along) * 5 : 1;
            J.po[m].setAttribute("cx", fB(cx)); J.po[m].setAttribute("cy", fB(cy)); J.po[m].setAttribute("r", fB(rr)); J.po[m].setAttribute("opacity", fB3(0.8 * fade * k));
            J.pc[m].setAttribute("cx", fB(cx - dx * rr * 0.15)); J.pc[m].setAttribute("cy", fB(cy - dy * rr * 0.15)); J.pc[m].setAttribute("r", fB(rr * 0.5)); J.pc[m].setAttribute("opacity", fB3(0.85 * fade * k * (along < 0.85 ? 1 : 0.5)));
          }
          // flames licking UP off the jet's top edge (fire rises): small flickering tongues
          const upS = ny < 0 ? 1 : -1;
          J.licks.forEach((Lk, m) => {
            if (Lk.u > (j.hit ? 1 : 0.92)) { Lk.p.setAttribute("opacity", 0); Lk.c.setAttribute("opacity", 0); return; }
            const ww = w * (0.16 + 0.84 * Math.sin(Math.min(1, Lk.u * 1.15) * Math.PI * 0.62)), bx = px + dx * len * Lk.u + nx * upS * ww * 0.7, by = py + dy * len * Lk.u + ny * upS * ww * 0.7;
            const fl2 = 0.6 + 0.4 * Math.abs(Math.sin(t * (7 + Lk.s * 6) + Lk.s * 11 + m)), hh = w * (0.7 + 0.6 * Lk.s) * fl2 * k, bw = w * 0.34, sway = Math.sin(t * (5 + Lk.s * 4) + m) * bw * 0.6 - dx * hh * 0.25;
            const tongue = (q) => `M${fB(bx - bw * q)},${fB(by)} C${fB(bx - bw * q * 1.1)},${fB(by - hh * q * 0.5)} ${fB(bx + sway * 0.6 - bw * 0.2 * q)},${fB(by - hh * q * 0.7)} ${fB(bx + sway)},${fB(by - hh * q)} C${fB(bx + sway * 0.6 + bw * 0.25 * q)},${fB(by - hh * q * 0.65)} ${fB(bx + bw * q * 1.1)},${fB(by - hh * q * 0.45)} ${fB(bx + bw * q)},${fB(by)} Z`;
            Lk.p.setAttribute("d", tongue(1)); Lk.c.setAttribute("d", tongue(0.5)); Lk.p.setAttribute("opacity", fB3(0.92 * k)); Lk.c.setAttribute("opacity", fB3(0.9 * k));
          });
          // splashing up and down the surface it hits
          J.splat.forEach((p, m) => {
            if (!j.hit) { p.setAttribute("opacity", 0); return; }
            const ex = px + dx * len, ey = py + dy * len, sd = m % 2 ? 1 : -1, hh = w * (1.1 + 0.5 * Math.sin(t * 11 + m * 2 + J.s * 7)) * (m < 2 ? 1 : 0.6), bw = w * 0.42;
            p.setAttribute("d", `M${fB(ex)},${fB(ey - bw * 0.5)} Q${fB(ex - dx * bw * 1.2)},${fB(ey + sd * hh * 0.5)} ${fB(ex - dx * bw * 0.3 + Math.sin(t * 9 + m) * 4)},${fB(ey + sd * hh)} Q${fB(ex - dx * bw * 0.1)},${fB(ey + sd * hh * 0.4)} ${fB(ex)},${fB(ey + bw * 0.5)} Z`);
            p.setAttribute("opacity", fB3(0.9 * k));
          });
          if (o.glow !== false) { const hx = px + dx * len * 0.55, hy = py + dy * len * 0.55; J.halo.setAttribute("cx", fB(hx)); J.halo.setAttribute("cy", fB(hy)); J.halo.setAttribute("rx", fB(len * 0.62 + w)); J.halo.setAttribute("ry", fB(w * 2.4)); J.halo.setAttribute("transform", `rotate(${fB(Math.atan2(dy, dx) / D2R)},${fB(hx)},${fB(hy)})`); J.halo.setAttribute("opacity", fB3(0.8 * k)); }
          J.smoke.forEach((c, m) => {
            if (o.smoke === false) { c.setAttribute("opacity", 0); return; }
            const age = ((t * 0.6 + m / 3 + J.s) % 1), along = 0.55 + 0.45 * age;
            c.setAttribute("cx", fB(px + dx * len * along)); c.setAttribute("cy", fB(py + dy * len * along - age * w * 2.4)); c.setAttribute("r", fB(w * (0.5 + 1.1 * age))); c.setAttribute("opacity", fB3(0.55 * k * Math.sin(age * Math.PI)));
          });
        }
        // the last smoke puff at the nozzle once it is dry
        const pa = until == null ? -1 : (t - until - sput * 0.6) / 1.8;
        if (pa >= 0 && pa <= 1) { J.puff.setAttribute("cx", fB(px + dx * j.w * 0.6)); J.puff.setAttribute("cy", fB(py - pa * j.w * 1.4)); J.puff.setAttribute("r", fB(j.w * (0.3 + 0.9 * pa))); J.puff.setAttribute("opacity", fB3(0.6 * (1 - pa))); }
        else J.puff.setAttribute("opacity", 0);
      });
    }
    OBJ.fire_jets = { make: (g, o, id) => makeFireJets(g, o, id), draw: (E, o, t, on, S) => drawFireJets(E, o, t, on, S) };

    // ================================================================ DOWNPOUR — rain pouring down a shaft like a waterfall
    // { type: "downpour", x (the shaft's centre), top (y where the water leaves the shaft mouth), y (the floor it lands on), w (px, the
    //   column at the top), spread? (1.35: × w at the floor), at, grow? (s, 0.8: the column falls in from the top), until?, stop? (s to
    //   thin and die after `until`, 1.2), n? (streaks, 14), color? ("#dcecf4"), alpha? (0.55), splash?: true (droplets jumping up,
    //   spray), pool?: px (a puddle that spreads to this half-width), poolGrow? (s, 4), mist?: true, light?: true (a pale light column
    //   behind the water), z?, front? } — sorted with the actors at `y` (people walk in front of / behind it). Pair with `precip`
    //   (rain outside) and a loud rain bed. The painted waterfall of a rain twin plate can be livened the same way.
    function makeDownpour(g, o, id) {
      if (o.front) toFrontB(g, o);
      id = String(id || "dp").replace(/[^a-zA-Z0-9_-]/g, "");
      const E = { G: el("g", {}, g) }, defs = el("defs", {}, E.G), c = o.color || "#dcecf4", r = rng(hash(id + "dp"));
      gradB(defs, id + "b", [[0, c, 0.15], [0.5, c, 0.55], [1, c, 0.15]], { x1: 0, y1: 0, x2: 1, y2: 0 });
      gradB(defs, id + "l", [[0, "#f4fbff", 0.0], [0.5, "#f4fbff", 0.22], [1, "#f4fbff", 0.0]], { x1: 0, y1: 0, x2: 1, y2: 0 });
      gradB(defs, id + "m", [[0, "#eef6fa", 0.7], [1, "#eef6fa", 0]], {}, "radialGradient");
      gradB(defs, id + "p", [[0, "#a9c2cf", 0.55], [0.75, "#8fb0c0", 0.35], [1, "#8fb0c0", 0]], {}, "radialGradient");
      E.pool = el("ellipse", { fill: `url(#${id}p)`, opacity: 0 }, E.G);
      E.rip = Array.from({ length: 6 }, () => el("ellipse", { fill: "none", stroke: "#e6f2f8", "stroke-width": 1.6, opacity: 0 }, E.G));
      E.light = el("path", { fill: `url(#${id}l)`, opacity: 0 }, E.G);
      E.body = el("path", { fill: `url(#${id}b)`, opacity: 0 }, E.G);
      E.st = Array.from({ length: o.n || 14 }, () => ({ e: el("path", { fill: "none", stroke: r() < 0.5 ? "#ffffff" : c, "stroke-linecap": "round", opacity: 0 }, E.G), u: r(), w: 1.2 + r() * 2.2, sp: 0.8 + r() * 0.5, dash: 30 + r() * 60 }));
      E.mist = el("ellipse", { fill: `url(#${id}m)`, opacity: 0 }, E.G);
      E.drops = Array.from({ length: 16 }, () => ({ e: el("circle", { r: 1, fill: "#f0f8fc", opacity: 0 }, E.G), u: r(), v: r(), s: r() }));
      return E;
    }
    function drawDownpour(E, o, t, on, S) {
      adoptB(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const a = o.at || 0, gr = o.grow ?? 0.8, top = o.top ?? 0, bot = o.y, H = Math.max(10, bot - top), w = o.w || 60, wb = w * (o.spread ?? 1.35), x = o.x;
      const fall = gr > 0 ? clamp((t - a) / gr, 0, 1) : 1, endY = top + H * fall; // the head of the water falling in
      let k = 1; if (o.until != null) k = 1 - smooth(seg(t, o.until, o.until + (o.stop ?? 1.2)));
      const tailY = o.until != null && t > o.until ? top + H * clamp((t - o.until) / Math.max(0.2, o.stop ?? 1.2), 0, 1) : top; // a stop: the water's tail falls away
      const al = o.alpha ?? 0.55, wAt = (yy) => lerp(w, wb, clamp((yy - top) / H, 0, 1)) * (0.6 + 0.4 * k);
      const body = `M${fB(x - wAt(tailY) / 2)},${fB(tailY)} L${fB(x + wAt(tailY) / 2)},${fB(tailY)} L${fB(x + wAt(endY) / 2)},${fB(endY)} L${fB(x - wAt(endY) / 2)},${fB(endY)} Z`;
      E.body.setAttribute("d", body); E.body.setAttribute("opacity", fall > 0 ? fB3(al * (0.85 + 0.15 * Math.sin(t * 7))) : 0);
      if (o.light !== false) { E.light.setAttribute("d", `M${fB(x - w * 0.7)},${fB(top)} L${fB(x + w * 0.7)},${fB(top)} L${fB(x + wb * 0.9)},${fB(bot)} L${fB(x - wb * 0.9)},${fB(bot)} Z`); E.light.setAttribute("opacity", fB3(0.9 * smooth(seg(t, a - 0.5, a + 0.5)))); }
      E.st.forEach((P) => {
        if (fall <= 0 || k <= 0.02) { P.e.setAttribute("opacity", 0); return; }
        const xs = lerp(-0.5, 0.5, P.u), y0 = tailY, y1 = endY, xa = x + xs * wAt(y0), xb = x + xs * wAt(y1) + Math.sin(t * 3 + P.u * 9) * 2;
        P.e.setAttribute("d", `M${fB(xa)},${fB(y0)} L${fB(xb)},${fB(y1)}`); P.e.setAttribute("stroke-width", fB2(P.w));
        P.e.setAttribute("stroke-dasharray", `${fB(P.dash)} ${fB(P.dash * 0.6)}`); P.e.setAttribute("stroke-dashoffset", fB(-t * 1400 * P.sp));
        P.e.setAttribute("opacity", fB3(0.75 * k));
      });
      const land = fall >= 1 ? k * smooth(seg(t, a + gr, a + gr + 0.25)) : 0;
      E.drops.forEach((D) => {
        if (o.splash === false || land <= 0.02) { D.e.setAttribute("opacity", 0); return; }
        const per = 0.5 + D.s * 0.35, age = ((t / per + D.v) % 1), side = D.u < 0.5 ? -1 : 1, vx = side * (40 + 90 * D.s) * (wb / 80), vy = 90 + 120 * D.v;
        D.e.setAttribute("cx", fB(x + (D.u - 0.5) * wb * 0.8 + vx * age)); D.e.setAttribute("cy", fB(bot - vy * age + 260 * age * age)); D.e.setAttribute("r", fB2(1.6 + 2.2 * D.s));
        D.e.setAttribute("opacity", fB3(0.85 * land * (1 - age)));
      });
      if (o.mist !== false) { E.mist.setAttribute("cx", fB(x)); E.mist.setAttribute("cy", fB(bot - 14)); E.mist.setAttribute("rx", fB(wb * 1.1 + 10 * Math.sin(t * 2))); E.mist.setAttribute("ry", fB(28 + wb * 0.18)); E.mist.setAttribute("opacity", fB3(0.6 * land)); }
      else E.mist.setAttribute("opacity", 0);
      const pr = o.pool ? o.pool * smooth(seg(t, a + gr, a + gr + (o.poolGrow ?? 4))) : 0;
      if (pr > 1) { E.pool.setAttribute("cx", fB(x)); E.pool.setAttribute("cy", fB(bot + 6)); E.pool.setAttribute("rx", fB(Math.max(pr, wb * 0.7))); E.pool.setAttribute("ry", fB(Math.max(pr, wb * 0.7) * 0.16)); E.pool.setAttribute("opacity", 0.9); }
      else E.pool.setAttribute("opacity", 0);
      E.rip.forEach((R, i) => {
        if (land <= 0.02) { R.setAttribute("opacity", 0); return; }
        const age = ((t * 1.3 + i / E.rip.length) % 1), rx0 = Math.max(pr, wb * 0.7), rx = wb * 0.35 + (rx0 - wb * 0.2) * age * 0.9, sx = ((i * 0.618) % 1 - 0.5) * wb * 0.6;
        R.setAttribute("cx", fB(x + sx)); R.setAttribute("cy", fB(bot + 4)); R.setAttribute("rx", fB(rx)); R.setAttribute("ry", fB(rx * 0.16)); R.setAttribute("opacity", fB3(0.6 * land * (1 - age)));
      });
    }
    OBJ.downpour = { make: (g, o, id) => makeDownpour(g, o, id), draw: (E, o, t, on, S) => drawDownpour(E, o, t, on, S) };

    // ================================================================ water `actor` / `aim` / `spray` — a hose in the hand
    // water { actor: "<id>", hand? (1), tip? (units past the hand along the forearm, 9: the hose_nozzle's mouth), to | aim: [[t, [x, y]],
    //   …] (the jet's landing point moves: sweep a door, then the carpet), spray?: true (a fan of fine side streams + droplets around
    //   the jet), …the old fields } — the jet leaves the held nozzle wherever the hand goes. Without these fields = the old jet.
    {
      const W0 = OBJ.water;
      const aimAt = (o, t) => { const K = o.aim; if (!K || !K.length) return o.to; let i = 0; while (i + 1 < K.length && t >= K[i + 1][0]) i++; const A = K[i], B = K[i + 1]; if (!B || t <= A[0]) return A[1]; const u = smooth(seg(t, A[0], B[0])); return [lerp(A[1][0], B[1][0], u), lerp(A[1][1], B[1][1], u)]; };
      const handTip = (o, t, S) => {
        const A = S && S.actors && S.actors[o.actor]; if (!A || !A.cur || A.cur.hidden) return null;
        const st = actorState(A, t, S.plate, 1); if (A.ride && A.cur && Number.isFinite(A.cur.x)) { st.x = A.cur.x; st.y = A.cur.y; st.face = A.cur.face; if (A.cur.rideS) st.sNow = A.cur.rideS; }
        const J = actorJoints(A, st, t, 1), hi = o.hand ?? 1, h = J.hand[hi], e = J.elbow[hi], hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1);
        const d = [h[0] - e[0], h[1] - e[1]], m = Math.hypot(d[0], d[1]) || 1, tip = o.tip ?? 9;
        return [st.x + st.face * (h[0] + (d[0] / m) * tip) * hs, st.y + (h[1] + (d[1] / m) * tip) * hs];
      };
      OBJ.water = {
        ...W0,
        make: (g, o, id) => {
          const E = W0.make(g, o, id);
          if (o.spray) { E.fan = Array.from({ length: 4 }, () => el("path", { fill: "none", stroke: o.core || "#e9fbff", "stroke-linecap": "round", "stroke-dasharray": "3 9", opacity: 0 }, g)); E.mist = Array.from({ length: 10 }, (_, k) => ({ e: el("circle", { r: 1, fill: "#e9fbff", opacity: 0 }, g), s: (hash("wsp" + k) % 1000) / 1000 })); }
          return E;
        },
        draw: (E, o, t, on, S) => {
          if (!o.actor && !o.aim && !o.spray) return W0.draw(E, o, t, on, S);
          const from = o.actor ? handTip(o, t, S) : o.from, to = aimAt(o, t) || o.to;
          if (!from || !to) { W0.draw(E, { ...o, from: [0, 0], to: [0, 0] }, t, false, S); (E.fan || []).forEach((p) => p.setAttribute("opacity", 0)); (E.mist || []).forEach((m) => m.e.setAttribute("opacity", 0)); return; }
          const o2 = { ...o, from, to }; W0.draw(E, o2, t, on, S);
          if (E.fan) {
            const k = o.grow ? smooth(seg(t, o.at || 0, (o.at || 0) + o.grow)) : 1, dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
            E.fan.forEach((p, i) => { const sd = (i % 2 ? 1 : -1) * (i < 2 ? 0.08 : 0.15), ex = from[0] + dx * k * 0.92 + nx * L * sd, ey = from[1] + dy * k * 0.92 + ny * L * sd; p.setAttribute("d", `M${fB(from[0])},${fB(from[1])} Q${fB((from[0] + ex) / 2 - (o.arc || 0) * 0)},${fB((from[1] + ey) / 2 - (o.arc || 0) * k)} ${fB(ex)},${fB(ey)}`); p.setAttribute("stroke-width", fB2((o.w || 10) * 0.25)); p.setAttribute("stroke-dashoffset", fB(-t * 300)); p.setAttribute("opacity", on ? 0.55 : 0); });
            E.mist.forEach((m) => { const age = ((t * 1.7 + m.s) % 1); m.e.setAttribute("cx", fB(to[0] + (m.s - 0.5) * 70 * age * 2)); m.e.setAttribute("cy", fB(to[1] - 50 * age * (1 - age) * 3)); m.e.setAttribute("r", fB2(1.5 + 2 * m.s)); m.e.setAttribute("opacity", on && k >= 1 ? fB3(0.8 * (1 - age)) : 0); });
          }
        },
      };
    }
    // ================================================================ smoke `fade: [t, dur]` — the smoke thins and dies out (a fire burnt out)
    {
      const S0 = OBJ.smoke;
      OBJ.smoke = { ...S0, draw: (E, o, t, on, S) => { S0.draw(E, o, t, on, S); if (!o.fade || !on) return; const k = 1 - smooth(seg(t, o.fade[0], o.fade[0] + (o.fade[1] ?? 2))); E.P.forEach((P) => P.e.setAttribute("opacity", fB3(parseFloat(P.e.getAttribute("opacity") || 0) * k))); } };
    }

    // ================================================================ PRAM — a classic pram (bassinet on springs, folding hood)
    // { type: "pram", id, x, y (wheels on the floor), s? | scale? (× the plate size at y), face? (1 = the handle on the LEFT: it is pushed
    //   to the right), color? ("#1f2f5a"), hood? (0..1, 1 = up), rock?: [t, …] | [[t, amp?]] (one rock: forward-back on its springs,
    //   1.4 s, amp × 1), roll?: [{ at, dur, to: [x, y], ease? }] (pushed: the wheels turn), z? } — ≈ 1 m tall to the handle. Sorted with
    //   the actors. `grip: { obj: "<pram id>", hand? }` puts a hand on the handle bar (it moves with the rock). An object, not a prop: put
    //   it where the plate's painted pram is NOT (or on a plate without one — the twin `corridor_pram_dawn` paints one in).
    const PRM = { wr: 7, wf: 13, wb: -15, tub: [-20, 22], tubY: [-44, -24], handle: [-30, -60] };
    function prmState(o, t, S) {
      let x = o.x, y = o.y; const s = o.s || (S ? scaleAt(S.plate, o.y) : 1) * (o.scale || 1), f = o.face || 1;
      let x0 = x; for (const m of o.roll || []) { if (t < m.at) break; const u = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2))); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; }
      let rk = 0;
      for (const R of o.rock || []) { const t0 = Array.isArray(R) ? R[0] : R, amp = Array.isArray(R) ? R[1] ?? 1 : 1, tau = t - t0; if (tau >= 0 && tau < 1.6) rk += amp * Math.sin(tau * 2 * Math.PI * 1.25) * Math.exp(-tau * 2.2) * Math.min(1, tau / 0.12); }
      return { x, y, s, f, rk, roll: (f * (x - x0)) / s };
    }
    function makePram(g, o, id) {
      const col = o.color || "#1f2f5a", dk = shadeHex(col, 0.7), lt = shadeHex(col, 1.35), E = { G: el("g", {}, g) };
      el("ellipse", { cx: 0, cy: 1, rx: 30, ry: 2.6, fill: "#000", opacity: 0.25 }, E.G);
      const C = (E.C = el("g", {}, E.G)), Q = (d, f, w, x, par) => PB(par || C, d, f, w, x);
      E.W = [];
      for (const wx of [PRM.wb, PRM.wf]) { const wg = el("g", {}, C); Q(circ(0, 0, PRM.wr), "#2a2c30", 1.8, null, wg); Q("M-6,0 L6,0 M0,-6 L0,6 M-4.2,-4.2 L4.2,4.2 M-4.2,4.2 L4.2,-4.2", "none", 0, { stroke: "#9aa1a7", "stroke-width": 0.9 }, wg); Q(circ(0, 0, 1.6), "#c9cdcf", 0.6, null, wg); E.W.push({ g: wg, x: wx }); }
      Q(`M${PRM.wb},${-PRM.wr} Q0,${-PRM.wr - 10} ${PRM.wf},${-PRM.wr} M${PRM.wb},${-PRM.wr} L-12,-22 M${PRM.wf},${-PRM.wr} L14,-22`, "none", 0, { stroke: "#9aa1a7", "stroke-width": 1.6 }); // chassis + springs
      Q(`M${PRM.wb},${-PRM.wr} L-12,-22 M${PRM.wf},${-PRM.wr} L14,-22`, "none", 0, { stroke: INK, "stroke-width": 0.6, "stroke-dasharray": "1.4 1.4" });
      E.B = el("g", {}, C); // the body on its springs (rocks)
      Q(`M${PRM.tub[0]},${PRM.tubY[0]} L${PRM.tub[1]},${PRM.tubY[0]} Q${PRM.tub[1] + 2},${PRM.tubY[1]} ${PRM.tub[1] - 6},${PRM.tubY[1]} L${PRM.tub[0] + 5},${PRM.tubY[1]} Q${PRM.tub[0] - 2},${PRM.tubY[1]} ${PRM.tub[0]},${PRM.tubY[0]} Z`, col, 2, null, E.B);
      Q(`M${PRM.tub[0] + 2},${PRM.tubY[0] + 3} L${PRM.tub[1] - 2},${PRM.tubY[0] + 3}`, "none", 0, { stroke: lt, "stroke-width": 1.2 }, E.B);
      E.hood = Q("M0,0", dk, 1.8, null, E.B);
      Q(`M${PRM.tub[0]},${PRM.tubY[0] + 2} L${PRM.handle[0]},${PRM.handle[1]}`, "none", 0, { stroke: INK, "stroke-width": 3.2 }, E.B); Q(`M${PRM.tub[0]},${PRM.tubY[0] + 2} L${PRM.handle[0]},${PRM.handle[1]}`, "none", 0, { stroke: "#c9cdcf", "stroke-width": 1.5 }, E.B);
      Q(rrect(PRM.handle[0] - 3.4, PRM.handle[1] - 1.8, PRM.handle[0] + 1.4, PRM.handle[1] + 1.8, 1.2), "#2a2c30", 1, null, E.B);
      return E;
    }
    function drawPram(E, o, t, on, S) {
      adoptB(E, o, S);
      const q = prmState(o, t, S); o._z = o.z ?? q.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      E.G.setAttribute("transform", `translate(${fB(q.x)},${fB(q.y)}) scale(${(q.f * q.s).toFixed(4)},${q.s.toFixed(4)})`);
      E.B.setAttribute("transform", `translate(${fB2(q.rk * 3)},${fB2(-Math.abs(q.rk) * 0.6)}) rotate(${fB2(q.rk * 2.5)},0,-24)`);
      E.W.forEach((w) => w.g.setAttribute("transform", `translate(${w.x},${-PRM.wr}) rotate(${fB((q.roll + q.rk * 3) / PRM.wr / D2R)})`));
      const hd = clamp(kB(o.hood, t, 1), 0, 1), x1 = PRM.tub[1], y0 = PRM.tubY[0], hx = lerp(x1 - 4, 0, hd);
      E.hood.setAttribute("d", `M${fB(hx)},${y0} Q${fB(hx + 2)},${fB(y0 - 22 * hd - 2)} ${fB(x1 - 2)},${fB(y0 - 20 * hd - 1)} L${x1 + 1},${y0} Z`);
    }
    OBJ.pram = {
      make: (g, o, id) => makePram(g, o, id), draw: (E, o, t, on, S) => drawPram(E, o, t, on, S),
      gripPt: (o, t, S) => { const q = prmState(o, t, S), hx = PRM.handle[0] + q.rk * 3, hy = PRM.handle[1]; return [q.x + q.f * hx * q.s, q.y + hy * q.s]; },
    };

    // ================================================================ cabin_pov `style: "jet"` — a small jet's cockpit at night (POV)
    // { type: "cabin_pov", style: "jet", bank?: deg | [[t, deg]] (the cockpit frame rolls the other way: the world banks; ± 10),
    //   pitch?: [[t, deg]] (the attitude display's horizon), shake?: [[t0, t1, px]], warn?: [[t0, t1]] (the master caution blinks red),
    //   lit?: 0..1 (instrument brightness, 1), glare?: true (the panel's reflection on the windscreen), yoke?: true, at, until } — drawn in
    //   front, fixed on screen (hud): dark frame, two windscreen panes + side windows, the glare shield, four glowing displays (attitude
    //   sky/ground, a map arc, engine dials, a route), round standby dials, green / amber lamps, the throttle quadrant, the two yokes.
    //   Put the city plate under it (`city_below_night`) with a slow `cam` drift; runway lights = `blink_lights`, fires = `glow` flicker.
    function makeJetPov(g, o) {
      const S = o._stage; o.hud = true; if (!o.front && S && S.front) S.front.appendChild(g);
      const id = idB("jp"), E = { G: el("g", {}, g), jet: true }, C = (E.C = el("g", {}, E.G)), defs = el("defs", {}, E.G), fr = o.color || "#262b31", dk = "#171a1e", Q = (d, f, w, x, par) => PB(par || C, d, f, w ?? 3, x);
      gradB(defs, id + "sk", [[0, "#2f8fe0"], [1, "#7cc4ff"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
      gradB(defs, id + "gd", [[0, "#9a6a3a"], [1, "#5a3a1e"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
      gradB(defs, id + "gl", [[0, "#7fe0ff", 0.35], [1, "#7fe0ff", 0]], {}, "radialGradient");
      // the frame: everything but the two windscreen panes + two side windows (evenodd)
      const wl = "M330,70 L930,90 L930,640 L250,640 Z", wr = "M990,90 L1590,70 L1670,640 L990,640 Z", sl = "M-40,170 L210,110 L180,620 L-40,660 Z", sr = "M1960,170 L1710,110 L1740,620 L1960,660 Z";
      Q(`M-80,-80 L2000,-80 L2000,1160 L-80,1160 Z ${wl} ${wr} ${sl} ${sr}`, fr, 4, { "fill-rule": "evenodd" });
      Q("M930,90 L990,90 L990,640 L930,640 Z", dk, 3); // the centre post
      Q("M250,640 L330,70 L210,110 L180,620 Z M1670,640 L1590,70 L1710,110 L1740,620 Z", "#1e2227", 3); // the A-pillars
      Q("M330,70 L930,90 M990,90 L1590,70", "none", 0, { stroke: "#3a4048", "stroke-width": 5 });
      E.glare = el("g", { opacity: 0 }, C); // the panel's reflection on the glass
      el("path", { d: "M420,560 L860,560 L860,600 L420,600 Z M1060,560 L1500,560 L1500,600 L1060,600 Z", fill: "#7fe0ff", opacity: 0.06 }, E.glare);
      el("path", { d: "M380,120 L450,120 L330,620 L280,620 Z M1470,120 L1540,120 L1630,620 L1580,620 Z", fill: "#ffffff", opacity: 0.035 }, E.glare);
      // the glare shield (a dark padded brow) + its underside light spill
      Q("M-60,650 C400,600 1520,600 1980,650 L1980,712 C1520,668 400,668 -60,712 Z", "#121417", 4);
      el("path", { d: "M80,712 C500,676 1420,676 1840,712 L1840,730 C1420,700 500,700 80,730 Z", fill: "#7fe0ff", opacity: 0.08 }, C);
      // the panel
      Q("M-60,708 C400,666 1520,666 1980,708 L1980,1160 L-60,1160 Z", "#2a2f36", 4);
      // four displays
      E.disp = [];
      const DX = [[250, 735, 230, 190], [520, 735, 230, 190], [1170, 735, 230, 190], [1440, 735, 230, 190]];
      DX.forEach(([x, y, w, h], i) => {
        Q(rrect(x - 10, y - 10, x + w + 10, y + h + 10, 8), "#1a1d21", 3);
        const cp = el("clipPath", { id: `${id}c${i}` }, defs); el("rect", { x, y, width: w, height: h }, cp);
        const G = el("g", { "clip-path": `url(#${id}c${i})` }, C); el("rect", { x, y, width: w, height: h, fill: "#06090c" }, G);
        E.disp.push({ G, x, y, w, h });
      });
      // display 0 + 3: attitude (sky / ground, horizon rotates with bank, pitch ladder), 1: map arc + route, 2: engine dials
      const att = (D) => { const R = el("g", {}, D.G); el("rect", { x: -400, y: -400, width: 800, height: 400, fill: `url(#${id}sk)` }, R); el("rect", { x: -400, y: 0, width: 800, height: 400, fill: `url(#${id}gd)` }, R); el("path", { d: "M-400,0 L400,0", stroke: "#ffffff", "stroke-width": 2.5 }, R); for (const p of [-40, -20, 20, 40]) el("path", { d: `M${-Math.abs(p) * 0.9},${p} L${Math.abs(p) * 0.9},${p}`, stroke: "#ffffff", "stroke-width": 1.6 }, R); el("path", { d: `M${D.x + D.w / 2 - 50},${D.y + D.h / 2} L${D.x + D.w / 2 - 14},${D.y + D.h / 2} L${D.x + D.w / 2 - 14},${D.y + D.h / 2 + 8} M${D.x + D.w / 2 + 50},${D.y + D.h / 2} L${D.x + D.w / 2 + 14},${D.y + D.h / 2} L${D.x + D.w / 2 + 14},${D.y + D.h / 2 + 8}`, fill: "none", stroke: "#ffd23a", "stroke-width": 4 }, D.G); el("rect", { x: D.x + 6, y: D.y + 20, width: 26, height: D.h - 40, fill: "#20262c", opacity: 0.85 }, D.G); el("rect", { x: D.x + D.w - 32, y: D.y + 20, width: 26, height: D.h - 40, fill: "#20262c", opacity: 0.85 }, D.G); return R; };
      E.att = [att(E.disp[0]), att(E.disp[3])];
      { const D = E.disp[1], cx = D.x + D.w / 2, cy = D.y + D.h - 20; for (const r of [60, 120]) el("path", { d: `M${cx - r},${cy} A${r},${r} 0 0,1 ${cx + r},${cy}`, fill: "none", stroke: "#e8e8e8", "stroke-width": 1.4, opacity: 0.6 }, D.G); E.route = el("path", { d: `M${cx},${cy} L${cx + 30},${cy - 70} L${cx + 10},${cy - 150}`, fill: "none", stroke: "#ff5ad8", "stroke-width": 3 }, D.G); el("path", { d: `M${cx - 8},${cy + 6} L${cx},${cy - 10} L${cx + 8},${cy + 6} Z`, fill: "#ffffff" }, D.G); E.blips = [0, 1, 2].map(() => el("circle", { r: 3, fill: "#4fe07a" }, D.G)); }
      { const D = E.disp[2]; E.eng = []; for (let k = 0; k < 2; k++) { const cx = D.x + 60 + k * 110, cy = D.y + 70; el("path", { d: `M${cx - 38},${cy} A38,38 0 1,1 ${cx + 27},${cy + 27}`, fill: "none", stroke: "#e8e8e8", "stroke-width": 2 }, D.G); E.eng.push({ n: el("path", { d: "M0,0", stroke: "#4fe07a", "stroke-width": 3.4 }, D.G), cx, cy }); } for (let k = 0; k < 4; k++) el("rect", { x: D.x + 20 + k * 52, y: D.y + 140, width: 36, height: 8 + ((k * 7) % 5) * 3, fill: k === 2 ? "#ffb23a" : "#4fe07a" }, D.G); }
      // standby dials, lamps, the master caution, the throttle quadrant, the yokes
      for (const [x, y] of [[830, 790], [1090, 790], [830, 900], [1090, 900]]) { Q(circ(x, y, 42), "#1a1d21", 3); el("circle", { cx: x, cy: y, r: 34, fill: "#0b0e11" }, C); let tk = ""; for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * Math.PI; tk += `M${fB(x + 26 * Math.cos(a))},${fB(y + 26 * Math.sin(a))} L${fB(x + 32 * Math.cos(a))},${fB(y + 32 * Math.sin(a))} `; } el("path", { d: tk, stroke: "#e8e8e8", "stroke-width": 2 }, C); el("path", { d: `M${x},${y} L${x + 18},${y - 18}`, stroke: "#ffffff", "stroke-width": 3 }, C); }
      E.lamps = []; for (let k = 0; k < 8; k++) { const x = 300 + k * 52 + (k >= 4 ? 760 : 0), y = 960; E.lamps.push(Q(rrect(x, y, x + 34, y + 16, 3), k % 3 === 0 ? "#ffb23a" : "#3fd06a", 2)); }
      E.mc = Q(rrect(900, 676, 1020, 702, 5), "#4a1a14", 2.4);
      Q("M840,1160 L860,980 L1060,980 L1080,1160 Z", "#1c2025", 3.4); E.thr = [0, 1].map((k) => { const G = el("g", {}, C); PB(G, `M${925 + k * 70},1000 L${925 + k * 70},1060`, "none", 0, { stroke: INK, "stroke-width": 9, "stroke-linecap": "round" }); PB(G, `M${925 + k * 70},1000 L${925 + k * 70},1060`, "none", 0, { stroke: "#8b939a", "stroke-width": 5, "stroke-linecap": "round" }); PB(G, rrect(905 + k * 70, 986, 945 + k * 70, 1004, 6), "#e8e8e8", 3); return G; });
      if (o.yoke !== false) for (const cx of [380, 1540]) { Q(`M${cx - 18},1160 L${cx - 14},1010 L${cx + 14},1010 L${cx + 18},1160 Z`, "#22262b", 3.4); Q(`M${cx - 120},990 Q${cx - 130},1050 ${cx - 90},1060 L${cx - 70},1060 Q${cx - 80},1030 ${cx - 60},1010 L${cx + 60},1010 Q${cx + 80},1030 ${cx + 70},1060 L${cx + 90},1060 Q${cx + 130},1050 ${cx + 120},990 Z`, "#2c3137", 3.4); }
      E.halo = el("ellipse", { cx: 960, cy: 830, rx: 900, ry: 200, fill: `url(#${id}gl)`, opacity: 0.25 }, C);
      return E;
    }
    function drawJetPov(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const bank = kB(o.bank, t, 0), pitch = kB(o.pitch, t, 0), lit = clamp(o.lit ?? 1, 0, 1);
      let sh = [0, 0]; for (const [a, b, px] of o.shake || []) if (t >= a && t < b) sh = [Math.sin(t * 47) * (px || 4), Math.sin(t * 39 + 1) * (px || 4) * 0.7];
      E.C.setAttribute("transform", `translate(${fB2(sh[0])},${fB2(sh[1])}) rotate(${fB2(-bank * 0.25)},960,1080)`);
      [0, 3].forEach((k, j) => { const D = E.disp[k]; E.att[j].setAttribute("transform", `translate(${D.x + D.w / 2},${fB(D.y + D.h / 2 + pitch * 3)}) rotate(${fB2(-bank)})`); });
      E.disp.forEach((D) => D.G.setAttribute("opacity", fB3(0.55 + 0.45 * lit)));
      E.eng.forEach((g2, k) => { const a = (-180 + 200 * (0.72 + 0.02 * Math.sin(t * 5 + k))) * D2R; g2.n.setAttribute("d", `M${g2.cx},${g2.cy} L${fB(g2.cx + 34 * Math.cos(a))},${fB(g2.cy + 34 * Math.sin(a))}`); });
      E.blips.forEach((b, k) => { const D = E.disp[1], u = ((t * 0.05 + k * 0.33) % 1); b.setAttribute("cx", fB(D.x + 40 + ((k * 61) % 150))); b.setAttribute("cy", fB(D.y + 30 + u * 140)); });
      const w = (o.warn || []).some(([a, b]) => t >= a && t < b) && Math.floor(t * 3) % 2 === 0;
      E.mc.setAttribute("fill", w ? "#ff3a2a" : "#4a1a14");
      E.glare.setAttribute("opacity", o.glare === false ? 0 : 1);
      E.halo.setAttribute("opacity", fB3(0.25 * lit));
    }
    {
      const P0 = OBJ.cabin_pov;
      if (P0) OBJ.cabin_pov = { ...P0, make: (g, o, id) => (o.style === "jet" ? makeJetPov(g, o) : P0.make(g, o, id)), draw: (E, o, t, on, S) => (E && E.jet ? drawJetPov(E, o, t, on) : P0.draw(E, o, t, on, S)) };
    }

    // ================================================================ DECOMPRESS — loose things sucked out of an opening
    // { type: "decompress", to: [x, y] (the opening: a burst door / window), at, area: [x0, y0, x1, y1] (where the loose things lie / float
    //   before), n? (22), s? (px per rig unit, as a figure there: default the plate's ground scale at the area), size? (× 1),
    //   kinds? (["paper", "napkin", "paper", "glass", "cup"] — cycled), dur? (s over which they go, nearest first,
    //   1.6), fly? (s each one takes to the opening, 0.7–1.2), out? (px they fly on past the opening before they are gone, 260), lines?:
    //   true (thin wind streaks streaming into the opening), fog?: true (the white condensation burst that fills the cabin at `at` and
    //   rushes out), until? (the wind lines stop), seed?, front? (true) } — papers and napkins flutter, glasses and cups tumble, each
    //   speeds up toward the opening, shrinks a little and is gone through it. Pair with the twin plate of the open door, `fx.shake`,
    //   people grabbing the seats (pose), the wind roar SFX.
    function makeDecomp(g, o, id) {
      if (o.front !== false) toFrontB(g, o);
      id = String(id || "dc").replace(/[^a-zA-Z0-9_-]/g, "");
      const E = { G: el("g", {}, g), I: [] }, defs = el("defs", {}, E.G), r = rng(hash(id + "dc" + (o.seed ?? "")));
      gradB(defs, id + "f", [[0, "#f4f8fb", 0.8], [0.6, "#eef4f8", 0.4], [1, "#eef4f8", 0]], {}, "radialGradient");
      E.fog = el("ellipse", { fill: `url(#${id}f)`, opacity: 0 }, E.G);
      E.lines = Array.from({ length: 16 }, () => ({ e: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, E.G), u: r(), v: r(), w: 1 + r() * 2 }));
      const kinds = o.kinds || ["paper", "napkin", "paper", "glass", "cup"], [x0, y0, x1, y1] = o.area || [300, 500, 1400, 800], n = o.n || 22, to = o.to || [100, 540];
      const S0 = o._stage, sc0 = (o.s ?? (S0 ? scaleAt(S0.plate, (y0 + y1) / 2) : 1.8)) * 0.75 * (o.size ?? 1); // things at the figures' scale (a sheet ≈ 0.3 m)
      for (let i = 0; i < n; i++) {
        const kind = kinds[i % kinds.length], p = [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)], G = el("g", {}, E.G), sz = (0.8 + r() * 0.5) * sc0;
        if (kind === "paper") { PB(G, "M-12,-15 L12,-15 L12,15 L-12,15 Z", "#f6f4ec", 1.6); PB(G, "M-8,-9 L8,-9 M-8,-4 L8,-4 M-8,1 L5,1 M-8,6 L7,6", "none", 0, { stroke: "#9aa1a7", "stroke-width": 1.1 }); }
        else if (kind === "napkin") PB(G, "M-10,-10 L10,-10 L10,10 L-10,10 Z M-10,-10 L10,10", "#ffffff", 1.4);
        else if (kind === "glass") { PB(G, "M-6,-14 L6,-14 L4,-2 Q0,2 -4,-2 Z", "#dff2fb", 1.4, { opacity: 0.95 }); PB(G, "M0,1 L0,10 M-5,11 L5,11", "none", 0, { stroke: INK, "stroke-width": 1.6 }); }
        else PB(G, "M-6,-8 L6,-8 L5,8 L-5,8 Z", "#f2e6d0", 1.4); // cup
        const d = Math.hypot(p[0] - to[0], p[1] - to[1]);
        E.I.push({ G, kind, p, d, sz, s: r(), side: r() < 0.5 ? -1 : 1 });
      }
      const dmax = Math.max(1, ...E.I.map((I) => I.d)), dmin = Math.min(...E.I.map((I) => I.d));
      E.I.forEach((I) => { I.delay = ((I.d - dmin) / Math.max(1, dmax - dmin)) * (o.dur ?? 1.6) * (0.75 + 0.5 * I.s); I.fly = 0.7 + 0.5 * I.s * (I.d / dmax); });
      return E;
    }
    function drawDecomp(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const a = o.at || 0, to = o.to || [100, 540], out = o.out ?? 260, [x0, y0, x1, y1] = o.area || [300, 500, 1400, 800];
      E.I.forEach((I) => {
        const ts = a + I.delay, u = clamp((t - ts) / I.fly, 0, 1.4);
        if (t < ts) { I.G.setAttribute("transform", `translate(${fB(I.p[0])},${fB(I.p[1])}) scale(${fB2(I.sz)}) rotate(${fB(I.s * 40 - 20)})`); I.G.setAttribute("opacity", 1); return; }
        const e = u * u, dx = to[0] - I.p[0], dy = to[1] - I.p[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        const bow = Math.sin(Math.min(1, e) * Math.PI) * I.side * (40 + 80 * I.s), lift = I.kind === "glass" || I.kind === "cup" ? 0 : Math.sin(e * Math.PI) * -30;
        let x = I.p[0] + dx * e + nx * bow, y = I.p[1] + dy * e + ny * bow + lift;
        if (e > 1) { const k = e - 1; x = to[0] + (dx / L) * out * k * 2.5; y = to[1] + (dy / L) * out * k * 2.5; }
        const rot = I.s * 40 + (t - ts) * (I.kind === "paper" || I.kind === "napkin" ? 520 : 760) * I.side, flut = I.kind === "paper" || I.kind === "napkin" ? 0.35 + 0.65 * Math.abs(Math.cos((t - ts) * 14 + I.s * 6)) : 1;
        const sc = I.sz * (1 - 0.35 * clamp(e, 0, 1)), alpha = e > 1 ? clamp(1 - (e - 1) * 2.5, 0, 1) : 1;
        I.G.setAttribute("transform", `translate(${fB(x)},${fB(y)}) rotate(${fB(rot)}) scale(${fB3(sc * flut)},${fB3(sc)})`); I.G.setAttribute("opacity", fB3(alpha));
      });
      const fk = o.fog === false ? 0 : smooth(seg(t, a, a + 0.15)) * (1 - smooth(seg(t, a + 0.3, a + 1.6)));
      if (fk > 0.005) { const u = smooth(seg(t, a + 0.2, a + 1.6)), cx = lerp((x0 + x1) / 2, to[0], u), cy = lerp((y0 + y1) / 2, to[1], u); E.fog.setAttribute("cx", fB(cx)); E.fog.setAttribute("cy", fB(cy)); E.fog.setAttribute("rx", fB(lerp((x1 - x0) * 0.75, 160, u))); E.fog.setAttribute("ry", fB(lerp((y1 - y0) * 1.2, 120, u))); E.fog.setAttribute("opacity", fB3(fk * 0.85)); }
      else E.fog.setAttribute("opacity", 0);
      const lk = o.lines === false ? 0 : smooth(seg(t, a, a + 0.3)) * (o.until != null ? 1 - smooth(seg(t, o.until, o.until + 0.6)) : 1);
      E.lines.forEach((Ln, i) => {
        if (lk < 0.01) { Ln.e.setAttribute("opacity", 0); return; }
        const sx = lerp(x0 - 100, x1 + 100, Ln.u), sy = lerp(y0 - 160, y1 + 60, Ln.v), age = ((t * 1.6 + Ln.u * 3) % 1), px = lerp(sx, to[0], age), py = lerp(sy, to[1], age), qx = lerp(sx, to[0], Math.max(0, age - 0.14)), qy = lerp(sy, to[1], Math.max(0, age - 0.14));
        Ln.e.setAttribute("d", `M${fB(qx)},${fB(qy)} L${fB(px)},${fB(py)}`); Ln.e.setAttribute("stroke-width", fB2(Ln.w)); Ln.e.setAttribute("opacity", fB3(0.5 * lk * Math.sin(age * Math.PI)));
      });
    }
    OBJ.decompress = { make: (g, o, id) => makeDecomp(g, o, id), draw: (E, o, t, on) => drawDecomp(E, o, t, on) };

    // ================================================================ slidedoor: a measured slide door written with words (H2-E034 plates)
    // plates_meta door { kind: "slide", dir: "right" | "left" (= 1 | −1), open_quad?: the opening once fully open (gives `travel` when it
    //   is missing), open_plate?: the twin painted open (the opening shows it unless the shot gives `insidePlate`) } — before, a word
    //   `dir` made the leaf vanish (NaN). Numbers / old doors are untouched.
    {
      const SD0 = OBJ.slidedoor;
      if (SD0) OBJ.slidedoor = { ...SD0, make: (g, o, id) => {
        const S = o._stage, D = S && (plateMeta(S.plate).doors || {})[o.door];
        if (D && D.kind === "slide") {
          if (typeof D.dir === "string") D.dir = /left/i.test(D.dir) ? -1 : 1;
          if (D.travel == null && Array.isArray(D.open_quad) && Array.isArray(D.quad)) { const w = D.quad[1][0] - D.quad[0][0]; if (Math.abs(w) > 1) D.travel = clamp((D.dir || 1) > 0 ? (D.open_quad[1][0] - D.quad[0][0]) / w : (D.quad[1][0] - D.open_quad[0][0]) / w, 0.05, 1); }
          if (!o.insidePlate && D.open_plate && D.painted !== "open" && D.open_plate !== S.plate) o.insidePlate = D.open_plate;
        }
        return SD0.make(g, o, id);
      } };
    }

    // ================================================================ a live camera feed on a screen no longer swallows the shot's actors
    // A `screen` / `tablet_ui` with a scene feed mounts a whole stage inside the tile — with its own `.h2-actors` layer, inside the
    // shot's back layer. The browser's svg.querySelector(".h2-actors") (depth-first) then found the TILE's layer first, and every actor
    // of the shot was drawn inside the monitor (or vanished). Each mounted stage now answers ".h2-<layer>" with its OWN direct child
    // layer (node's DOM stub already did: renders unchanged).
    {
      const ms0 = mountShot;
      mountShot = function (root, shot, dur) {
        const S = ms0(root, shot, dur), svg = S && S.svg;
        if (svg && typeof svg.querySelector === "function" && !svg.__b2q) {
          const q0 = svg.querySelector.bind(svg), own = {};
          for (const c of Array.from(svg.children || [])) { const cl = c.getAttribute && c.getAttribute("class"); if (cl && /^h2-/.test(cl) && !own[cl]) own[cl] = c; }
          try { svg.querySelector = (sel) => (typeof sel === "string" && sel[0] === "." && own[sel.slice(1)]) || q0(sel); svg.__b2q = true; } catch (e) { /* read-only DOM */ }
        }
        return S;
      };
    }

    // ================================================================ plate_fade over a plate with a painted margin (`__ext`)
    // A twin with plates_meta `ext` ([l, t, r, b]) fades in from its own `<twin>__ext.jpg` laid out like the base plate's margin, and the
    // sweep / mask span the whole extended picture — with the camera pulled back below zoom 1 the fade covers the margin too (before: a
    // 1920 × 1080 twin left the old margin showing round it, a seam). preview / build ship the twin's __ext.jpg. A twin without `ext` = as before.
    {
      const PF0 = OBJ.plate_fade;
      const extOf = (id) => { const m = ((data().plates || {})[id] || {}).ext, e = (Array.isArray(m) ? m : m > 0 ? [m, m, m, m] : [0, 0, 0, 0]).map((v) => Math.max(0, +v || 0)); return Math.max(...e) > 0 ? e : null; };
      if (PF0) OBJ.plate_fade = { ...PF0, make: (g, o, id) => {
        const c0 = window.H2_DATA && window.H2_DATA.cast, mE = c0 && /E(\d+)/.exec(c0.episode || ""), on34 = !!mE && +mE[1] >= 34; // from H2-E034 on (cast.json `episode`); rendered episodes keep the old fade unless `ext: true`
        const e = o.plate && o.ext !== false && (o.ext === true || on34) ? extOf(o.plate) : null; if (!e) return PF0.make(g, o, id);
        const uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "pf", defs = el("defs", {}, g), dir = o.dir || "right";
        const X0 = -7.5 - 1935 * e[0], Y0 = -1080 * e[1], W = 1935 * (1 + e[0] + e[2]), H = 1080 * (1 + e[1] + e[3]), X1 = X0 + W, Y1 = Y0 + H;
        const v = { right: [X0, 0, X1, 0], left: [X1, 0, X0, 0], down: [0, Y0, 0, Y1], up: [0, Y1, 0, Y0] }[dir] || [X0, 0, X1, 0];
        const lg = el("linearGradient", { id: uid + "g", gradientUnits: "userSpaceOnUse", x1: fB(v[0]), y1: fB(v[1]), x2: fB(v[2]), y2: fB(v[3]) }, defs);
        const st = [el("stop", { offset: 0, "stop-color": "#fff" }, lg), el("stop", { offset: 0, "stop-color": "#fff" }, lg), el("stop", { offset: 0, "stop-color": "#000" }, lg), el("stop", { offset: 1, "stop-color": "#000" }, lg)];
        const box = { x: fB(X0), y: fB(Y0), width: fB(W), height: fB(H) };
        const mask = el("mask", { id: uid + "m", maskUnits: "userSpaceOnUse", ...box }, defs);
        if (o.region) {
          const blur = el("filter", { id: uid + "b", x: "-10%", y: "-10%", width: "120%", height: "120%" }, defs); el("feGaussianBlur", { stdDeviation: o.regionSoft ?? 18 }, blur);
          const rm = el("mask", { id: uid + "r", maskUnits: "userSpaceOnUse", ...box }, defs);
          el("polygon", { points: o.region.map((p) => p.join(",")).join(" "), fill: "#fff", filter: `url(#${uid}b)` }, rm);
          el("rect", { ...box, fill: `url(#${uid}g)`, mask: `url(#${uid}r)` }, mask);
        } else el("rect", { ...box, fill: `url(#${uid}g)` }, mask);
        const base = data().plateUrl || "assets/img/h2/{id}.jpg", url = base.replace("{id}", o.plate);
        const img = el("image", { href: base.replace("{id}", o.plate + "__ext"), ...box, preserveAspectRatio: "none", mask: `url(#${uid}m)` }, g);
        return { st, img, uid, url, fgDone: false }; // the cut-out occluders keep the plain twin (inside the plate)
      } };
    }
  }
  // ---- H2-E034 engine pass B2 END
  // ---- H2-E034 engine pass B1 (ninja stage items, 2026-11-12)
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E034 engine pass B1" (blades: baseballs.md "Blades that stay in"). Additive: only new
  // fields / names act. Items: (1) blades that stay in — thrown kunai / shuriken stick in the body part they hit and ride it, `end:
  // "stick"` (in a wall / door), `end: "skid"` (sparks, spins away, lies), strike `leave: true`, step `pull`, actor / crowd `blades`;
  // ball `lie: true` (comes to rest lying flat). (2) `scratches` `glyph` / `strokes` — a mark cut into paint / stone / steel. (4) step
  // `ride_line` (hook slide / hand over hand along a `rope`), rope `loads`. (5) ladder `fall` + `go.arc`, step `cross_ladder`. (6) OBJ
  // dust_puffs. (7) step `fall_through` + OBJ glass_hole. (8) gait edge_walk. (9) OBJ tripwire + step `step_over`. (10) step
  // `slip_off`. (11) OBJ parachute + VEH bizjet. Mount: chained on H2_E025.mount after the E031 throws.
  {
    const fb1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), fb2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), fb3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const HIDb = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const nv2 = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const sgnb = (v) => (v < 0 ? -1 : 1);
    const MPUb = 0.018; // metres per rig unit
    const BLADES = new Set(["kunai", "shuriken"]);
    const HEADP = new Set(["head", "temple", "face", "jaw", "neck"]);
    const propOb = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    function propAtB(A, T, key) { let p = A[key] || null; for (const s of A.do || []) { if (s.t > T) break; if (s[key] !== undefined) p = s[key]; } return propOb(p); }
    function actorAtB(A, T) {
      const ta = aClock(A, T), st = actorState(A, ta, CUR ? CUR.plate : null), J = actorJoints(A, st, ta, 1), hs = (st.rideS || st.sNow || (A.s || scaleAt(CUR ? CUR.plate : null, st.y)) || 1) * (A.spec.height || 1), f = st.face || 1;
      return { st, J, hs, f, P: (q) => [st.x + f * q[0] * hs, st.y + q[1] * hs] };
    }
    const withCur = (S, fn) => { const prev = CUR; CUR = S; try { return fn(); } finally { CUR = prev; } };
    const segAngB = (J, part) => (HEADP.has(part) ? J.head.ang : Math.atan2(J.up[1], J.up[0]) / D2R);
    const segBaseB = (part) => (HEADP.has(part) ? 0 : -90);

    // ================================================================ (1) BLADES THAT STAY IN
    // a blade drawn in figure units: kunai tip at (0, 12.6) (grip toward −y); shuriken centred. Placed by its OUT direction d (unit,
    // figure frame: from the wound out of the body) and the surface point S.
    const KTIP = 12.6;
    function bladeEls(g, e) {
      const G = el("g", { opacity: 0 }, g), I = el("g", {}, G), a = { ...(e.args || {}) };
      for (const k of ["hand", "rot", "scale", "lying", "centered", "type"]) delete a[k];
      if (H.PROPS[e.type]) H.PROPS[e.type](I, a); else el("circle", { r: 2, fill: "#9aa0a6", stroke: INK, "stroke-width": 0.5 }, I);
      return { G, I };
    }
    // place one blade group: S = surface point, d = out direction, k = scale (figure units → the group's units), bury = units inside
    function placeBlade(B, type, args, Sp, d, k, bury) {
      if (type === "shuriken") {
        const n = args && +args.points === 8 ? 8 : 4, Ro = (n === 8 ? 3.2 : 3.6) * ((args && args.size) || 1) * k, C = [Sp[0] + d[0] * Ro * (1 - bury), Sp[1] + d[1] * Ro * (1 - bury)];
        const ang = Math.atan2(-d[1], -d[0]) / D2R - (n === 8 ? -90 : -45);
        B.G.setAttribute("transform", `translate(${fb2(C[0])},${fb2(C[1])}) rotate(${fb1(ang)}) scale(${fb3(k)})`);
      } else {
        const Tp = [Sp[0] - d[0] * bury * k, Sp[1] - d[1] * bury * k], th = Math.atan2(d[0], -d[1]) / D2R;
        B.G.setAttribute("transform", `translate(${fb2(Tp[0])},${fb2(Tp[1])}) rotate(${fb1(th)}) scale(${fb3(k)}) translate(0,${-KTIP})`);
      }
      B.G.setAttribute("opacity", 1);
    }
    const buryOf = (e) => e.depth ?? (e.type === "shuriken" ? 0.45 : HEADP.has(e.part) ? 5 : 4);
    function relOf(e) {
      return withCur(e.S, () => {
        let out = null, Z = null;
        if (e.obj) { // thrown: back along the flight at the hit
          const Q = H2_E031B.ballPath(e.obj, e.S), a = H2_E031B.pathAt(Q, 0.97), b = H2_E031B.pathAt(Q, 1);
          Z = actorAtB(e.B, Q.T1 - 0.004); out = nv2([a[0] - b[0], a[1] - b[1]]);
        } else if (e.melee) { // a blade left in by a blow: toward the attacker's elbow at the contact
          Z = actorAtB(e.B, e.from - 0.004); const Za = actorAtB(e.melee.A, e.from - 0.004), el2 = Za.P(Za.J.elbow[e.melee.hand] || Za.J.hand[e.melee.hand]), hp = Z.P(HEADP.has(e.part) ? Z.J.head.c : bodyPt(Z.J, e.part));
          out = nv2([el2[0] - hp[0], el2[1] - hp[1] - 0.001]);
        }
        if (!out || !Z) return 0;
        const of = [out[0] * Z.f, out[1]];
        return Math.atan2(of[1], of[0]) / D2R - segAngB(Z.J, e.part);
      });
    }
    const STB = {
      make: (F, a, g) => ({ g, els: [] }),
      draw: (oo, J, a, st) => {
        const t = st && st.t != null ? st.t : 0;
        a.list.forEach((e, i) => {
          const B = oo.els[i] || (oo.els[i] = bladeEls(oo.g, e));
          if (t < (e.from ?? -1e9) || (e.until != null && t >= e.until)) { B.G.setAttribute("opacity", 0); return; }
          let ang;
          if (e.obj || e.melee) { if (e.rel == null) e.rel = relOf(e); ang = segAngB(J, e.part) + e.rel; }
          else ang = e.world ? (e.angle ?? 180) : (e.angle ?? 180) + segAngB(J, e.part) - segBaseB(e.part);
          const tau = t - (e.from ?? -1e9);
          if ((e.obj || e.melee) && tau < 0.5) ang += 6 * Math.exp(-9 * tau) * Math.sin(tau * 55); // the short quiver as it bites
          const d = [Math.cos(ang * D2R), Math.sin(ang * D2R)], head = HEADP.has(e.part);
          let Sp = head ? [J.head.c[0] + d[0] * 9.4, J.head.c[1] + d[1] * 9.4] : (() => { const q = bodyPt(J, e.part); return [q[0] + d[0] * 1.2, q[1] + d[1] * 1.2]; })();
          if (e.until != null && t > e.until - 0.14) { const u = clamp((t - (e.until - 0.14)) / 0.14, 0, 1); Sp = [Sp[0] + d[0] * 7 * u, Sp[1] + d[1] * 7 * u]; } // pulled free
          placeBlade(B, e.type, e.args, Sp, d, e.scale ?? (e.type === "shuriken" ? 1.25 : 1), buryOf(e));
        });
      },
    };
    function bladesOn(F) {
      let x = F.acc.find((q) => q.def === STB);
      if (!x) { const gg = el("g", {}, F.g); const a = { type: "stuck_blades", list: [] }; x = { a, def: STB, o: STB.make(F, a, gg), g: gg }; F.acc.push(x); }
      return x.a.list;
    }
    // ---- the thrown blade after its end (ball wrapper): stuck in a body (drawn by the body), `stick` (in a wall), `skid` (deflected)
    // and the generic `lie: true` (a ball / prop that comes to rest lying flat)
    function sparkD(P, dir, u, k, n, seed) {
      const r = rng(hash("b1sp" + seed)); let d = "";
      for (let i = 0; i < n; i++) { const a = Math.atan2(dir[1], dir[0]) + (r() - 0.5) * 2.2, L = (5 + r() * 10) * k, r0 = L * (0.2 + 0.9 * u), r1 = r0 + L * (1 - u) * 0.8, sag = 6 * k * u * u;
        d += `M${fb1(P[0] + Math.cos(a) * r0)},${fb1(P[1] + Math.sin(a) * r0 + sag * 0.4)} L${fb1(P[0] + Math.cos(a) * r1)},${fb1(P[1] + Math.sin(a) * r1 + sag)} `; }
      return d;
    }
    function ballAfter(E, o, t, on, S) {
      const B = E.b1 || (E.b1 = {});
      const hideMine = () => { for (const k of ["stuck", "fly", "lie", "sp"]) if (B[k]) B[k].setAttribute("opacity", 0); };
      if (!on) return hideMine();
      const Q = H2_E031B.ballPath(o, S), mode = o._b1, s2 = t - Q.T1, k = Q.k1 * (o.size || 1), pr = o.prop || "baseball";
      const args = { ...(o.propArgs || {}) }; delete args.hand; delete args.rot; delete args.scale; delete args.centered; delete args.lying;
      const host = E.ground && E.ground !== E.g ? E.ground : E.g;
      if (s2 < 0) return hideMine();
      const flyEl = E.pg || (E.sph && E.sph.g);
      if (mode === "body" || mode === "stick" || mode === "skid") { if (flyEl) flyEl.setAttribute("opacity", 0); if (E.shadow) E.shadow.setAttribute("opacity", 0); }
      const a = H2_E031B.pathAt(Q, 0.97), b = H2_E031B.pathAt(Q, 1), vin = nv2([b[0] - a[0], b[1] - a[1]]);
      if (mode === "stick") {
        if (!B.stuck) { B.stuck = el("g", {}, host); B.stuckE = bladeEls(B.stuck, { type: pr, args }); }
        const wob = s2 < 0.5 ? 7 * Math.exp(-9 * s2) * Math.sin(s2 * 58) : 0, ang = Math.atan2(-vin[1], -vin[0]) + wob * D2R, d = [Math.cos(ang), Math.sin(ang)];
        placeBlade(B.stuckE, pr, args, Q.P1, d, k * (pr === "shuriken" ? 1.25 : 1), o.depth ?? (pr === "shuriken" ? 0.4 : 5.2));
        B.stuck.setAttribute("opacity", 1);
        if (E.gz) E.gz._z = o.z ?? (o.floor ?? Q.P1[1] + 60);
      }
      if (mode === "skid") {
        const R = o.skid || {}, dir = R.dir ?? sgnb(vin[0]), pxm = k / MPUb, floor = o.floor ?? (Array.isArray(o.rest) ? o.rest[1] : Q.P1[1] + 1.6 * pxm);
        const rest = Array.isArray(o.rest) ? o.rest : [Q.P1[0] + dir * (R.dist ?? 1.4) * pxm, floor], Tf = R.dur ?? 0.55, h = (R.up ?? 0.4) * pxm, slide = R.slide ?? 0.22;
        if (!B.fly) { B.fly = el("g", {}, E.g); const I = el("g", {}, B.fly); if (H.PROPS[pr]) H.PROPS[pr](I, { ...args, centered: true }); }
        if (!B.lie) { B.lie = el("g", {}, host); const I = el("g", {}, B.lie); if (H.PROPS[pr]) H.PROPS[pr](I, { ...args, lying: true }); }
        if (!B.sp) { B.sp = el("g", {}, E.g); B.spl = el("path", { fill: "none", stroke: "#ffd27a", "stroke-linecap": "round" }, B.sp); B.spc = el("path", { fill: "none", stroke: "#fff6d8", "stroke-linecap": "round" }, B.sp); }
        if (s2 < Tf) {
          const u = s2 / Tf, x = lerp(Q.P1[0], rest[0] - dir * slide * pxm * 0.5, u), y = lerp(Q.P1[1], rest[1] - 1.2 * k, u * u) - 4 * h * u * (1 - u);
          B.fly.setAttribute("transform", `translate(${fb1(x)},${fb1(y)}) rotate(${fb1(dir * (1300 * s2 - 600 * s2 * s2))}) scale(${fb3(k)})`); B.fly.setAttribute("opacity", 1); B.lie.setAttribute("opacity", 0);
        } else {
          const u = clamp((s2 - Tf) / 0.22, 0, 1), x = lerp(rest[0] - dir * slide * pxm * 0.5, rest[0], 1 - (1 - u) * (1 - u));
          B.fly.setAttribute("opacity", 0);
          B.lie.setAttribute("transform", `translate(${fb1(x)},${fb1(rest[1])}) scale(${fb3(dir * k)},${fb3(k)}) rotate(${fb1(R.rot ?? -8)})`); B.lie.setAttribute("opacity", 1);
          if (E.gz) E.gz._z = o.z ?? rest[1] + 1;
        }
        if (s2 < 0.32) { const u = s2 / 0.32, back = [-vin[0], -vin[1] - 0.6]; B.spl.setAttribute("d", sparkD(Q.P1, nv2(back), u, Math.max(0.8, k / 2.2), 10, String(o.t))); B.spl.setAttribute("stroke-width", fb2(Math.max(1.2, 0.5 * k))); B.spc.setAttribute("d", s2 < 0.07 ? `M${fb1(Q.P1[0] - 9 * k)},${fb1(Q.P1[1])} L${fb1(Q.P1[0] + 9 * k)},${fb1(Q.P1[1])} M${fb1(Q.P1[0])},${fb1(Q.P1[1] - 9 * k)} L${fb1(Q.P1[0])},${fb1(Q.P1[1] + 9 * k)}` : ""); B.spc.setAttribute("stroke-width", fb2(Math.max(1.4, 0.7 * k))); B.sp.setAttribute("opacity", fb3(1 - u * u)); }
        else B.sp.setAttribute("opacity", 0);
      }
      if (o.lie && mode !== "skid" && o._ap && o._ap.P) { // generic: once it has come to rest, it lies flat
        const P = o._ap.P, last = P.s[P.s.length - 1];
        if (!B.lie) { B.lie = el("g", { opacity: 0 }, host); const I = el("g", {}, B.lie); if (H.PROPS[pr]) H.PROPS[pr](I, { ...args, lying: true }); }
        if (s2 > P.dur + 0.02) { if (flyEl) flyEl.setAttribute("opacity", 0); const dir = sgnb(last[0] - Q.P1[0]); B.lie.setAttribute("transform", `translate(${fb1(last[0])},${fb1(last[1] + Q.R0 * Q.k1)}) scale(${fb3(dir * k)},${fb3(k)})`); B.lie.setAttribute("opacity", 1); }
        else B.lie.setAttribute("opacity", 0);
      }
    }
    if (OBJ.ball && H2_E031B) { const d0 = OBJ.ball.draw; OBJ.ball.draw = (E, o, t, on, S) => { d0(E, o, t, on, S); if (o._b1 || o.lie) ballAfter(E, o, t, on, S); }; } // OBJ.baseball is the same object

    // ================================================================ (2) THE MARK — scratches `glyph` / `strokes`
    // scratches { glyph: "circle_line" | strokes: [[[u, v], …], …] (−1..1 × r), x, y (centre), r? (px, 22), angle? (deg of the line,
    //   −24), surface?: "paint" | "stone" | "steel", w? (px groove width), color? / dark? (scratch / lip colours by surface), fresh?: true
    //   (pale dust round it), cut?: [t0, t1] (scratched in stroke by stroke), at? + fadeIn? (s: a slow fade-up), alpha?, rough? (0.035),
    //   seed? } — a small circle cut by one straight line (the school's mark), or any strokes, cut into the surface. Back layer (plate).
    const SURF = { paint: ["#ebe5d6", "#2d2925"], stone: ["#ece4d2", "#2f2a25"], steel: ["#e9eff3", "#22262b"] };
    function markStrokes(o) {
      const r = o.r ?? 22, R = rng(hash("b1mk" + (o.seed ?? 3))), rough = o.rough ?? 0.035, x = o.x ?? 960, y = o.y ?? 540;
      let S0 = o.strokes;
      if (!S0) { const n = 30, circ = []; for (let i = 0; i <= n; i++) { const a = -2.2 + (i / n) * (2 * Math.PI - 0.16); circ.push([Math.cos(a) * (1 + (R() - 0.5) * rough * 2), Math.sin(a) * (1 + (R() - 0.5) * rough * 2)]); } const la = (o.angle ?? -24) * D2R, L = 1.42; S0 = [circ, [[-Math.cos(la) * L, -Math.sin(la) * L], [Math.cos(la) * L + (R() - 0.5) * rough, Math.sin(la) * L + (R() - 0.5) * rough]]]; }
      return S0.map((s) => s.map(([u, v]) => [x + u * r, y + v * r]));
    }
    const polyLenB = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
    function makeMark(g, o) {
      const E = { _mark: true, G: el("g", {}, g) }, sf = SURF[o.surface || "paint"] || SURF.paint, r = o.r ?? 22, w = o.w ?? Math.max(1.6, r * 0.11);
      E.st = markStrokes(o); E.len = E.st.map(polyLenB);
      if (o.fresh) { const R = rng(hash("b1mkd" + (o.seed ?? 3))); E.halo = el("circle", { cx: o.x, cy: o.y, r: r * 1.25, fill: sf[0], opacity: 0.07 }, E.G); let d = ""; for (let i = 0; i < 26; i++) { const a = R() * 6.283, rr = r * (0.75 + R() * 0.75); d += `M${fb1(o.x + Math.cos(a) * rr)},${fb1(o.y + Math.sin(a) * rr * 0.9 + r * 0.12)} a${fb2(0.5 + R() * 0.9)},${fb2(0.5 + R() * 0.9)} 0 1,0 0.1,0 Z `; } E.dust = el("path", { d, fill: sf[0], opacity: 0.75 }, E.G); }
      const D = (p) => p.map((q, i) => `${i ? "L" : "M"}${fb1(q[0])},${fb1(q[1])}`).join(" ");
      E.S = E.st.map((p) => ({ lip: el("path", { d: D(p), fill: "none", stroke: o.dark || sf[1], "stroke-width": fb2(w * 1.25), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.85, transform: `translate(${fb2(-w * 0.32)},${fb2(-w * 0.32)})` }, E.G), cut: el("path", { d: D(p), fill: "none", stroke: o.color || sf[0], "stroke-width": fb2(w), "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G), hi: el("path", { d: D(p), fill: "none", stroke: "#ffffff", "stroke-width": fb2(w * 0.3), "stroke-linecap": "round", opacity: (o.surface === "steel" ? 0.7 : 0.25), transform: `translate(${fb2(w * 0.2)},${fb2(w * 0.2)})` }, E.G) }));
      E.tip = el("circle", { r: w * 0.9, fill: "#fffbe8", opacity: 0 }, E.G);
      return E;
    }
    function drawMark(E, o, t, on) {
      const a0 = o.at, fi = o.fadeIn ?? 0, vis = !on ? 0 : a0 != null && t < a0 ? 0 : fi > 0 && a0 != null ? smooth(clamp((t - a0) / fi, 0, 1)) : 1;
      E.G.setAttribute("opacity", fb3(vis * (o.alpha ?? 1))); if (!vis) return;
      const C = o.cut, tot = E.len.reduce((a, b) => a + b, 0) || 1;
      let done = C ? clamp((t - C[0]) / Math.max(0.05, C[1] - C[0]), 0, 1) * tot : tot, tipAt = null;
      E.S.forEach((P, i) => {
        const L = E.len[i], show = clamp(done, 0, L); done -= L;
        for (const p of [P.lip, P.cut, P.hi]) { p.setAttribute("stroke-dasharray", `${fb1(L + 2)} ${fb1(L + 2)}`); p.setAttribute("stroke-dashoffset", fb1(L + 2 - show)); }
        if (C && show > 0 && show < L) { let d = show; const p = E.st[i]; for (let j = 1; j < p.length; j++) { const l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); if (d <= l) { const u = l ? d / l : 0; tipAt = [lerp(p[j - 1][0], p[j][0], u), lerp(p[j - 1][1], p[j][1], u)]; break; } d -= l; } }
      });
      if (tipAt) { E.tip.setAttribute("cx", fb1(tipAt[0])); E.tip.setAttribute("cy", fb1(tipAt[1])); E.tip.setAttribute("opacity", 0.9); } else E.tip.setAttribute("opacity", 0);
      if (E.dust) { const k = C ? clamp((t - C[0]) / Math.max(0.05, C[1] - C[0]), 0, 1) : 1; E.dust.setAttribute("opacity", fb3(0.75 * k)); E.halo.setAttribute("opacity", fb3(0.07 * k)); }
    }
    if (OBJ.scratches) { const s0 = OBJ.scratches; OBJ.scratches = { make: (g, o) => (o.glyph || o.strokes ? makeMark(g, o) : s0.make(g, o)), draw: (E, o, t, on, S) => (E && E._mark ? drawMark(E, o, t, on) : s0.draw(E, o, t, on, S)) }; }

    // ================================================================ (4) LINES: rope `loads` + step `ride_line`
    // rope { …, id, loads?: [{ prop? ("sack"), from: t0, to: t1, rev?: true (travels from `to` toward `from` = hauled up to the cradle),
    //   scale? (3), dy? (px it hangs below the line, 10), keep?: true (stays at its end after t1; default it is taken off) }] } — several
    //   loads one after another on one line (sacks hauled up one at a time). Static ropes (array ends).
    function ropeGeo(o, t) {
      const A0 = Array.isArray(o.from) ? o.from : [0, 0], B = Array.isArray(o.to) ? o.to : A0, len = Math.hypot(B[0] - A0[0], B[1] - A0[1]);
      const sw = o.sway ? Math.sin((t / (o.sway.period || 2.2)) * 6.283) * (o.sway.amp || 14) : 0, sag = o.sag ?? len * 0.12;
      const mid = [(A0[0] + B[0]) / 2 + sw * 0.5, (A0[1] + B[1]) / 2 + sag + sw];
      return { A0, B, mid, at: (u) => [(1 - u) * (1 - u) * A0[0] + 2 * (1 - u) * u * mid[0] + u * u * B[0], (1 - u) * (1 - u) * A0[1] + 2 * (1 - u) * u * mid[1] + u * u * B[1]] };
    }
    if (OBJ.rope) {
      const r0 = OBJ.rope;
      OBJ.rope = {
        make: (g, o, id) => { const E = r0.make(g, o, id); if (Array.isArray(o.loads)) E._b1L = o.loads.map((Ld) => { const G = el("g", { opacity: 0 }, g), hook = el("path", { fill: "none", stroke: "#55595e", "stroke-width": 2.2, "stroke-linecap": "round" }, G), I = el("g", {}, G); const pp = Ld.prop || "sack"; if (H.PROPS[pp]) H.PROPS[pp](I, Ld.args || {}); return { G, hook, I }; }); return E; },
        draw: (E, o, t, on, S) => {
          r0.draw(E, o, t, on, S);
          if (!E._b1L) return;
          const Gm = ropeGeo(o, t);
          o.loads.forEach((Ld, i) => {
            const L = E._b1L[i], t0 = Ld.from ?? 0, t1 = Ld.to ?? t0 + 2, vis = on && t >= t0 && (t <= t1 || Ld.keep);
            if (!vis) { L.G.setAttribute("opacity", 0); return; }
            let u = smooth(clamp((t - t0) / Math.max(0.05, t1 - t0), 0, 1)); if (Ld.rev) u = 1 - u;
            const p = Gm.at(u), dy = Ld.dy ?? 10, sc = Ld.scale || 3, swing = (Ld.swing ?? 7) * Math.sin(t * 4.1 + i);
            L.hook.setAttribute("d", `M${fb1(p[0])},${fb1(p[1])} L${fb1(p[0] + Math.sin(swing * D2R) * dy)},${fb1(p[1] + dy)}`);
            L.I.setAttribute("transform", `translate(${fb1(p[0] + Math.sin(swing * D2R) * dy)},${fb1(p[1] + dy)}) rotate(${fb1(swing)}) scale(${fb2(sc)})`);
            L.G.setAttribute("opacity", 1);
          });
        },
      };
    }
    // step ride_line { rope: "<rope id>", from? (0..1 along the rope from its `from` end, 0), to? (1), dur? | speed? (px/s), style?: "hook"
    //   (hanging from the slide_hook, legs tucked — default) | "hands" (hand over hand, legs swinging) | "apron" (pose apron_slide), ease?
    //   ("in" for the hook: it speeds up; "none" for hands), hook?: false (no slide_hook prop put in the hands), n? (segments, 12) } — the
    //   actor (offWalk, fixed `s`; its y = the LINE) travels along the rope's curve (sag included), in the right pose / cycle.
    function rideLine(S, A, s) {
      const R = s.ride_line, ob = S.objs.find((q) => q.o.type === "rope" && q.o.id === R.rope); if (!ob) return [];
      const G = ropeGeo(ob.o, s.t), u0 = R.from ?? 0, u1 = R.to ?? 1, sty = R.style || "hook", n = Math.max(2, R.n ?? 12);
      const hangPose = sty !== "hook" && sty !== "hands" && POSE[sty] ? sty : "hook_slide";
      const pts = []; for (let i = 0; i <= 40; i++) pts.push(G.at(lerp(u0, u1, i / 40)));
      const len = polyLenB(pts), hs = (A.s || scaleAt(S.plate, pts[0][1])) * (A.spec.height || 1);
      const dur = R.dur ?? len / (R.speed ?? (sty === "hands" ? 34 * hs / 1.8 : 260 * hs / 1.8));
      const ez = EASE[R.ease || (sty === "hands" ? "none" : "in")] || EASE.none, out = [];
      if (sty === "hook" && R.hook !== false) { const p = propAtB(A, s.t, "prop"); if (!p || p.type !== "slide_hook") out.push({ t: s.t, prop: { type: "slide_hook" } }); }
      const at = (f) => { const d = f * len; let acc = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + l >= d || i === pts.length - 1) { const u = l ? clamp((d - acc) / l, 0, 1) : 1; return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; } acc += l; } return pts[pts.length - 1]; };
      const dirX = sgnb(pts[pts.length - 1][0] - pts[0][0]);
      for (let i = 1; i <= n; i++) {
        const ta = s.t + dur * (i - 1) / n, tb = s.t + dur * i / n, pa = at(ez((i - 1) / n)), pb = at(ez(i / n)), g = { to: pb, dur: tb - ta, ease: "none", face: dirX };
        if (sty === "hands") { const sl = Math.atan2(-(pb[1] - pa[1]), Math.abs(pb[0] - pa[0]) || 1) / D2R; g.cycle = "hand_over_hand"; g.cx = sl; g.rate = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) / Math.max(0.01, tb - ta) / (16 * hs); }
        else g.pose = hangPose; // style "hook" = hook_slide (NOT the rig pose `hook`); any other style = that hanging pose (apron_slide …)
        out.push({ t: ta, go: g });
      }
      if (sty !== "hands") out.push({ t: s.t, pose: hangPose, blend: 0.2 });
      if (sty === "hands") out.push({ t: s.t + dur, pose: "hang_line", blend: 0.3 });
      return out;
    }

    // ================================================================ (5) LADDER: `go.arc`, `fall` + step cross_ladder
    // ladder { …, go: { …, arc? (px: the moving end lifts on an arc — laid / thrown across a gap) }, fall?: { at, end?: "to" | "from" (the
    //   end kicked off its support: it drops first, 'to' default), dur? (1.1), floor?: y (it lands there, clatters and lies; default: it
    //   falls out of the picture), drop? (px it falls before it is gone, 900) } }
    function ladderEnds(o, t) {
      let A = o.from, B = o.to;
      if (o.go) { const u = EASE[o.go.ease || "inOut"](seg(t, o.go.at || 0, (o.go.at || 0) + (o.go.dur || 1))), lift = o.go.arc ? Math.sin(u * Math.PI) * o.go.arc : 0; if (o.go.from) A = [lerp(A[0], o.go.from[0], u), lerp(A[1], o.go.from[1], u) - (o.go.to ? 0 : lift)]; if (o.go.to) B = [lerp(B[0], o.go.to[0], u), lerp(B[1], o.go.to[1], u) - lift]; }
      return [A, B];
    }
    function ladderFall(o, t, S) {
      const F = o.fall, at = F.at ?? 0, [A1, B1] = ladderEnds(o, at), kickTo = F.end !== "from", K0 = kickTo ? B1 : A1, O0 = kickTo ? A1 : B1;
      const L = Math.hypot(K0[0] - O0[0], K0[1] - O0[1]) || 1, th0 = Math.atan2(K0[1] - O0[1], K0[0] - O0[0]), dur = F.dur ?? 1.1, tau = t - at, s0 = o.s || scaleAt(S.plate, Math.max(A1[1], B1[1]));
      const thDown = Math.PI / 2 * (Math.cos(th0) >= 0 ? 1 : 1), side = Math.cos(th0) >= 0 ? 1 : -1, tA = dur * 0.32, g = 545 * s0;
      const swing = (u) => th0 + (side > 0 ? 1 : -1) * Math.min(Math.abs(thDown - th0) * 0.9, 1.25) * u * u * (side > 0 ? Math.sign(thDown - th0) || 1 : -(Math.sign(thDown - th0) || 1)) * (side > 0 ? 1 : -1);
      const ends = (O, th) => { const K = [O[0] + Math.cos(th) * L, O[1] + Math.sin(th) * L]; return kickTo ? [O, K] : [K, O]; };
      if (tau < 0) return { ends: [A1, B1], s: s0, alpha: 1 };
      if (tau < tA) return { ends: ends(O0, swing(tau / tA)), s: s0, alpha: 1 };
      const thA = swing(1), C0 = [O0[0] + Math.cos(thA) * L / 2, O0[1] + Math.sin(thA) * L / 2], q = tau - tA, w = (side > 0 ? 1 : -1) * 1.6, vx = Math.cos(thA + Math.PI / 2) * 40;
      let C = [C0[0] + vx * q, C0[1] + 0.5 * g * q * q], th = thA + w * q;
      const half = (tt) => [Math.cos(tt) * L / 2, Math.sin(tt) * L / 2];
      if (F.floor != null) {
        // the moment the lowest end reaches the floor: then it clatters (a small bounce) and settles flat on the floor
        let qL = null; for (let qq = 0; qq < 4; qq += 0.01) { const Cy = C0[1] + 0.5 * g * qq * qq, h2 = half(thA + w * qq); if (Cy + Math.abs(h2[1]) >= F.floor) { qL = qq; break; } }
        if (qL != null && q >= qL) {
          const CL = [C0[0] + vx * qL, C0[1] + 0.5 * g * qL * qL], thL = thA + w * qL, u = clamp((q - qL) / 0.35, 0, 1), flat = Math.cos(thL) >= 0 ? 0 : Math.PI;
          const thN = lerp(thL, flat + (thL - flat > Math.PI ? 2 * Math.PI : 0), smooth(u)), bounce = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 10 * s0 * (1 - u), h3 = half(thN);
          const cy = lerp(CL[1], F.floor - Math.abs(h3[1]), smooth(u)) - bounce;
          return { ends: [[CL[0] - h3[0], cy - h3[1]], [CL[0] + h3[0], cy + h3[1]]], s: s0, alpha: 1, landed: q - qL };
        }
      }
      const h2 = half(th), alpha = F.floor == null && C[1] - C0[1] > (F.drop ?? 900) ? 0 : 1;
      return { ends: [[C[0] - h2[0], C[1] - h2[1]], [C[0] + h2[0], C[1] + h2[1]]], s: s0, alpha };
    }
    if (OBJ.ladder) {
      const l0 = OBJ.ladder;
      OBJ.ladder = {
        make: l0.make,
        draw: (E, o, t, on, S) => {
          if (!o.fall && !(o.go && o.go.arc)) return l0.draw(E, o, t, on, S);
          let ends, s = o.s, alpha = 1;
          if (o.fall) { const R = ladderFall(o, t, S); ends = R.ends; s = R.s; alpha = R.alpha; } else ends = ladderEnds(o, t);
          const o2 = { ...o, from: ends[0], to: ends[1], go: undefined, s: s || o.s };
          l0.draw(E, o2, t, on && alpha > 0, S); o._z = o.z ?? o2._z;
        },
      };
    }
    // step cross_ladder { ladder: "<ladder id>", from? (0.04), to? (0.96), dur?, gait? ("crawl"), tilt?: false } — crawling (or walking)
    // along a ladder / plank laid across a gap: the actor (offWalk, fixed `s`; its y = the ladder's line) goes from one end to the
    // other, the body tipped to the ladder's slope. Uses the ladder's ends after its `go`.
    function crossLadder(S, A, s) {
      const R = s.cross_ladder, ob = S.objs.find((q) => q.o.type === "ladder" && q.o.id === R.ladder); if (!ob) return [];
      const [L0, L1] = ladderEnds(ob.o, s.t), a = R.from ?? 0.04, b = R.to ?? 0.96, P0 = [lerp(L0[0], L1[0], a), lerp(L0[1], L1[1], a)], P1 = [lerp(L0[0], L1[0], b), lerp(L0[1], L1[1], b)];
      const gait = R.gait || "crawl", dist = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), dur = R.dur ?? Math.max(0.6, dist / (SPEED[gait] || 45)), slope = Math.atan2(P1[1] - P0[1], Math.abs(P1[0] - P0[0]) || 1) / D2R;
      const out = [{ t: s.t, go: { to: P1, gait, dur, ease: "none" } }];
      if (R.tilt !== false && Math.abs(slope) > 2) { out.push({ t: s.t - 0.05, tip: { to: slope, dur: 0.3 } }); out.push({ t: s.t + dur, tip: { to: 0, dur: 0.3 } }); }
      return out;
    }

    // ================================================================ (6) OBJ dust_puffs — dust rising from a floor line
    // { type: "dust_puffs", x0, x1, y (the floor the puffs rise from: the alley under a roof edge), at? (0), until?, rate? (puffs / s, 3) |
    //   times?: [t…], size? (px, 46), rise? (px, 70), color? ("#cfc8b8"), alpha? (0.55), clip?: y (only drawn above this line: below a
    //   roof edge it rises into view), seed? } — soft dust puffs, each grows, rises and fades over ~1.1 s (the herd landing below).
    OBJ.dust_puffs = {
      make: (g, o, id) => { const E = { g, P: [] }; if (o.clip != null) { const cid = String(id || "dp").replace(/[^a-zA-Z0-9_-]/g, "") + "b1c"; el("rect", { x: -4000, y: -4000, width: 9920, height: 4000 + o.clip }, el("clipPath", { id: cid }, el("defs", {}, g))); E.h = el("g", { "clip-path": `url(#${cid})` }, g); } else E.h = g; for (let i = 0; i < 12; i++) E.P.push([0, 1, 2].map(() => el("ellipse", { fill: o.color || "#cfc8b8", opacity: 0 }, E.h))); return E; },
      draw: (E, o, t, on) => {
        const times = o.times || (() => { const L = [], r = rng(hash("b1dp" + (o.seed ?? 1))), rate = o.rate ?? 3, a = o.at ?? 0, b = o.until ?? a + 30; for (let tt = a; tt < b; tt += 1 / rate) L.push(tt + (r() - 0.5) * 0.5 / rate); return L; })();
        const live = on ? times.map((tt, i) => [tt, i]).filter(([tt]) => t >= tt && t < tt + 1.1).slice(-12) : [];
        E.P.forEach((P, k) => {
          const L = live[k]; if (!L) { P.forEach((e) => e.setAttribute("opacity", 0)); return; }
          const [tt, i] = L, r = rng(hash("b1dpx" + (o.seed ?? 1) + ":" + i)), x = lerp(o.x0 ?? 0, o.x1 ?? 1920, r()), u = (t - tt) / 1.1, sz = (o.size ?? 46) * (0.7 + r() * 0.6);
          P.forEach((e, j) => { const sd = j - 1; e.setAttribute("cx", fb1(x + sd * sz * (0.35 + 0.6 * u))); e.setAttribute("cy", fb1(o.y - (o.rise ?? 70) * (1 - (1 - u) * (1 - u)) * (0.8 + 0.2 * j) - sz * 0.2)); e.setAttribute("rx", fb1(sz * (0.35 + 0.65 * u) * (j === 1 ? 1.2 : 0.9))); e.setAttribute("ry", fb1(sz * (0.25 + 0.45 * u))); e.setAttribute("opacity", fb3((o.alpha ?? 0.55) * Math.min(1, u * 6) * (1 - u))); });
        });
      },
    };

    // ================================================================ (7) FALL THROUGH + OBJ glass_hole
    // OBJ glass_hole { x, y (centre on the glass), w (px), h? (w × 0.32: the pane seen from the side / above), at, color? ("#14181c") } —
    // a jagged dark hole punched in a glass roof / skylight with pale broken edges; appears at `at`. Back layer (on the plate).
    OBJ.glass_hole = {
      make: (g, o) => { const r = rng(hash("b1gh" + (o.seed ?? o.x))), n = 13, w = o.w ?? 90, h = o.h ?? w * 0.32, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, rr = (i % 2 ? 0.62 + r() * 0.2 : 0.92 + r() * 0.16); pts.push([o.x + Math.cos(a) * w / 2 * rr, o.y + Math.sin(a) * h / 2 * rr]); } const d = pts.map((p, i) => `${i ? "L" : "M"}${fb1(p[0])},${fb1(p[1])}`).join(" ") + " Z"; const G = el("g", { opacity: 0 }, g); el("path", { d, fill: o.color || "#14181c", stroke: "#e8f2f6", "stroke-width": 2.2, "stroke-linejoin": "miter" }, G); el("path", { d, fill: "none", stroke: INK, "stroke-width": 0.9, opacity: 0.8 }, G); return { G }; },
      draw: (E, o, t, on) => E.G.setAttribute("opacity", on && t >= (o.at ?? 0) ? 1 : 0),
    };
    // step fall_through { dur? (0.5), depth? (px: how far it drops while it vanishes; default its own height), pose? ("z_fall" for the dead,
    //   "jump_air"), glass?: true | false (a glass_burst round the feet + a glass_hole), hole?: { w?, h? } } — the actor drops straight
    //   down through the surface it stands on (a skylight, rotten boards, ice): cut away at the surface line as it falls, then hidden.
    function fallThrough(S, A, s) {
      const R = s.fall_through === true ? {} : s.fall_through, Z = withCur(S, () => actorAtB(A, s.t)), x = Z.st.x, y = Z.st.y, h = (R.depth ?? Z.hs * 100), dur = R.dur ?? 0.5;
      const pose = R.pose || (A.spec.kind === "zombie" ? "z_fall" : "jump_air"), out = [];
      out.push({ t: s.t, pose, blend: 0.08 }, { t: s.t, go: { to: [x, y + h * 1.4], dur, ease: "inOut", pose } }, { t: s.t, sink: { depth: 0, edge: "straight", to: 1.4, dur, at: 0 } }, { t: s.t + dur + 0.02, hide: true });
      if (R.glass !== false) {
        const w = (R.hole && R.hole.w) || Z.hs * 70, hh = (R.hole && R.hole.h) || w * 0.32;
        S._b1obj.push({ type: "glass_hole", x, y: y - hh * 0.1, w, h: hh, at: s.t + 0.03 });
        S._b1obj.push({ type: "glass_burst", box: [x - w * 0.55, y - hh * 0.9, x + w * 0.55, y + hh * 0.3], at: s.t, from: [x, y], craze: 0.04, n: 46, fall: Z.hs * 70, seed: hash(A.key || "g") % 997 });
      }
      return out;
    }

    // ================================================================ (8) gait edge_walk (rig CYCLE.edge_walk)
    if (CYCLE.edge_walk) {
      let travel = 0, prev = null; for (let k = 0; k <= 240; k++) { const J = joints(CYCLE.edge_walk(k / 240)); if (prev) for (const i of [0, 1]) travel += Math.max(0, prev[i] - J.foot[i][0]); prev = [J.foot[0][0], J.foot[1][0]]; }
      GAIT.edge_walk = { stride: (travel > 5 ? travel : 60) * REF_S, cyc: "edge_walk" }; SPEED.edge_walk = 38; RAMP_GAITS.edge_walk = 0.4;
    }

    // ================================================================ (9) OBJ tripwire + step step_over
    // { type: "tripwire", from: [x, y], to: [x, y] (the thread's ends at ankle height), tin?: u (0..1 along, 0.5) | false, drop? (px string,
    //   14 × s), s? (px per rig unit for the tin), color? ("#e2dccb"), rattle?: [t…] (the tin jolts and swings: a small sound ring), touch?:
    //   [t…] (the thread is brushed: it dips, the tin jerks), layer?: "actors" + z? } — a fine thread with an empty tin hanging from it.
    OBJ.tripwire = {
      make: (g, o) => { const E = { th: el("path", { fill: "none", stroke: o.color || "#e2dccb", "stroke-width": 1.4, "stroke-linecap": "round" }, g), st: el("path", { fill: "none", stroke: o.color || "#e2dccb", "stroke-width": 1.1 }, g), tin: el("g", {}, g), rings: [0, 1].map(() => el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, g)) }; if (o.tin !== false) { if (H.PROPS.tin) H.PROPS.tin(E.tin, { open: true, empty: true }); else el("rect", { x: -3, y: -8, width: 6, height: 8, fill: "#b9bfc4", stroke: INK }, E.tin); } return E; },
      draw: (E, o, t, on, S) => {
        const vis = on ? 1 : 0; for (const k of ["th", "st", "tin"]) E[k].setAttribute("opacity", vis); if (!on) { E.rings.forEach((p) => p.setAttribute("opacity", 0)); return; }
        const A0 = o.from, B0 = o.to, s = o.s || scaleAt(S.plate, Math.max(A0[1], B0[1])), u = o.tin === false ? 0.5 : (typeof o.tin === "number" ? o.tin : 0.5);
        let dip = 0, sw = 0, ring = null;
        for (const tt of o.touch || []) { const q = t - tt; if (q >= 0 && q < 1.2) { dip += 5 * s * Math.exp(-5 * q) * Math.abs(Math.sin(q * 16)); sw += 18 * Math.exp(-3.5 * q) * Math.sin(q * 13); } }
        for (const tt of [].concat(o.rattle || [])) { const q = t - tt; if (q >= 0 && q < 1.6) { sw += 24 * Math.exp(-3 * q) * Math.sin(q * 15); dip += 2 * s * Math.exp(-6 * q); if (q < 0.7) ring = q / 0.7; } }
        const P = [lerp(A0[0], B0[0], u), lerp(A0[1], B0[1], u) + 1.2 * s + dip];
        E.th.setAttribute("d", `M${fb1(A0[0])},${fb1(A0[1])} Q${fb1(P[0])},${fb1(P[1] + 0.6 * s)} ${fb1(B0[0])},${fb1(B0[1])}`); E.th.setAttribute("stroke-width", fb2(Math.max(1.3, 0.45 * s)));
        if (o.tin !== false) { const dr = o.drop ?? 14 * s, a = sw * D2R, T = [P[0] + Math.sin(a) * dr, P[1] + Math.cos(a) * dr]; E.st.setAttribute("d", `M${fb1(P[0])},${fb1(P[1])} L${fb1(T[0])},${fb1(T[1])}`); E.st.setAttribute("stroke-width", fb2(Math.max(0.8, 0.25 * s))); E.tin.setAttribute("transform", `translate(${fb1(T[0])},${fb1(T[1])}) rotate(${fb1(sw * 1.2)}) scale(${fb3(s)}) translate(0,5)`); }
        E.rings.forEach((p, j) => { if (ring == null) { p.setAttribute("opacity", 0); return; } const r = (8 + 26 * ring) * s / 2, sd = j ? 1 : -1, c = [P[0], P[1] + 10 * s]; p.setAttribute("d", `M${fb1(c[0] + sd * r * 0.8)},${fb1(c[1] - r * 0.6)} Q${fb1(c[0] + sd * r * 1.15)},${fb1(c[1])} ${fb1(c[0] + sd * r * 0.8)},${fb1(c[1] + r * 0.6)}`); p.setAttribute("opacity", fb3(0.9 * (1 - ring))); });
        o._z = o.z ?? Math.max(A0[1], B0[1]) + 2 * s;
      },
    };
    // step step_over { dur? (1.1), d? (rig units moved across, 30) } — a careful high step over a thread / a low obstacle just ahead:
    // the lead knee lifts over (step_over_a), the body moves across (step_over_b: the trail knee follows), back to the pose before.
    function stepOver(S, A, s) {
      const R = s.step_over === true ? {} : s.step_over, dur = R.dur ?? 1.1, d = R.d ?? 30, before = poseBefore(A, s.t - 0.01), f = faceBefore(A, s.t);
      return [{ t: s.t, pose: "step_over_a", blend: 0.25 * dur }, { t: s.t + 0.34 * dur, pose: "step_over_b", blend: 0.24 * dur }, { t: s.t + 0.3 * dur, slide: { d: d * 0.6, dir: f, dur: 0.32 * dur } }, { t: s.t + 0.66 * dur, slide: { d: d * 0.4, dir: f, dur: 0.28 * dur } }, { t: s.t + 0.7 * dur, pose: typeof before === "string" && !/^step_over/.test(before) ? before : "stand", blend: 0.3 * dur }];
    }

    // ================================================================ (10) step slip_off — a worn item slips off and falls
    // step slip_off { item: "<body item type>" (stethoscope …), to: [x, y] (where it first hits: the floor / grating below), end? ("clang":
    //   steel ring, the dead turn | "land"), floor? (y it rests on, default to[1]), prop? (the falling prop, default = item), rest? } — the
    //   body item is gone from t; the prop falls from the neck (a ball object, `lie: true`: it comes to rest lying flat).
    function slipOff(S, A, s) {
      const R = s.slip_off, item = R.item || "stethoscope";
      (A._b1hide ||= {})[item] = s.t;
      const x = (A.F && A.F.acc || []).find((q) => q.a && q.a.type === item);
      const hwI = !x && A.F && A.F.wear ? (A.spec.headwear || []).findIndex((w) => w.type === item) : -1; // headwear (moto_helmet …): its paths are hidden from t
      if (hwI >= 0 && !(A.F.acc || []).some((q) => q.a && q.a.type === "b1_hw_off" && q.a.i === hwI)) {
        const F = A.F, els = () => [F.wear[hwI], (F.wearBand || [])[hwI], ...(((F.wearPeak || [])[hwI]) ? [F.wearPeak[hwI].e, F.wearPeak[hwI].ln, F.wearPeak[hwI].hi] : []), ...(F.wearDeco || []).filter((d) => d.w === A.spec.headwear[hwI]).flatMap((d) => [d.sh, d.num])].filter(Boolean);
        const a = { type: "b1_hw_off", i: hwI };
        F.acc.push({ a, def: { make: () => ({}), draw: (oo, J, aa, st) => { const gone = A._b1ev15 && A._b1ev15[item] ? b1Gone15(A, item, st && st.t) : st && st.t != null && st.t >= A._b1hide[item]; els().forEach((e) => e.setAttribute("opacity", gone ? 0 : 1)); } }, o: {}, g: el("g", {}, F.g) });
      }
      if (x && !x._b1w) { const d0 = x.def; x._b1w = true; x.def = { ...d0, draw: (oo, J, a, st, F) => { const gone = A._b1ev15 && A._b1ev15[item] ? b1Gone15(A, item, st && st.t) : st && st.t != null && A._b1hide[item] != null && st.t >= A._b1hide[item]; x.g.setAttribute("opacity", gone ? 0 : 1); if (!gone) d0.draw(oo, J, a, st, F); } }; }
      const Z = withCur(S, () => actorAtB(A, s.t)), P0 = Z.P(hwI >= 0 ? Z.J.head.c : Z.J.neck ? [Z.J.neck[0] + 3, Z.J.neck[1] + 6] : Z.J.sh); // headwear falls from the head
      // H2-E037 pass C: `color` / `propArgs` reach the falling prop (rope_hank { color } …); at motion 15 it takes the worn item's colour
      const col15 = R.color ?? (A._m15 ? (x && x.a && x.a.color) || (hwI >= 0 && A.spec.headwear[hwI].color) || null : null), pa15 = col15 != null || R.propArgs ? { ...(col15 != null ? { color: col15 } : {}), ...(R.propArgs || {}) } : null;
      const bo15 = { type: "ball", from: P0, s0: Z.hs, t: s.t + 0.02, to: R.to || [P0[0], P0[1] + 300], path: "down", end: R.end || "clang", floor: R.floor ?? (R.to ? R.to[1] : undefined), prop: R.prop || item, lie: true, rest: R.rest, fxScale: R.fxScale ?? 0.7, ringScale: R.ringScale ?? 0.8, ...(pa15 ? { propArgs: pa15 } : {}) };
      Object.defineProperty(bo15, "_slip15", { value: { A, item, t: s.t } }); // wear15: hidden when the item is worn again
      S._b1obj.push(bo15);
      return [];
    }

    // ================================================================ (11) OBJ parachute + VEH bizjet
    // parachute { follow: "<actor key>", open?: t (bursts out of the pack and fills; nothing before), collapse?: t (landed: it loses its
    //   shape and settles behind), dir?: ±1 (where it settles; default behind the actor), ground?: y (where it lies; default the actor's
    //   feet at `collapse`), water?: true + sink?: t (it lies on the water, then sinks), gather?: [t0, t1] (pulled in to a bundle at the
    //   hands), color? ("#3a3e44"), cells? (7), size? (1: span ≈ 2.5 × the figure's height), sway? (1), line? ("#c9cdd1") } — a dark ram-air
    //   canopy (front-on: a wide arc of cells) high over the jumper, its lines to the shoulders, two steering lines to the hands.
    OBJ.parachute = {
      make: (g, o) => { const c = o.color || "#3a3e44"; return { G: el("g", {}, g), lines: el("path", { fill: "none", stroke: o.line || "#c9cdd1", "stroke-width": 1, "stroke-linecap": "round", opacity: 0.85 }, g), tog: el("path", { fill: "none", stroke: o.line || "#c9cdd1", "stroke-width": 1, opacity: 0.85 }, g), can: el("path", { fill: c, stroke: INK, "stroke-linejoin": "round" }, g), cells: el("path", { fill: "none", stroke: shadeHex(c, 1.5), "stroke-linecap": "round" }, g), shade: el("path", { fill: shadeHex(c, 0.78), opacity: 0.9 }, g), puff: [0, 1, 2, 3].map(() => el("ellipse", { fill: "#d7dade", opacity: 0 }, g)), ring: el("ellipse", { fill: "none", stroke: "#e9eef2", opacity: 0 }, g), sleeve: el("path", { fill: c, stroke: INK, "stroke-linejoin": "round", opacity: 0 }, g) }; },
      draw: (E, o, t, on, S) => {
        const all = [E.lines, E.tog, E.can, E.cells, E.shade, E.sleeve, E.ring, ...E.puff], off = () => all.forEach((e) => e.setAttribute("opacity", 0));
        const A = S.actors[o.follow]; if (!on || !A || o.open == null || t < o.open) return off();
        const Z = withCur(S, () => actorAtB(A, t)); if (Z.st.hidden) return off();
        const hs = Z.hs, sz = o.size || 1, W = 250 * hs * sz, tau = t - o.open, sh = Z.P(Z.J.sh), hd = [Z.P(Z.J.hand[0]), Z.P(Z.J.hand[1])];
        let cx, base, wk = 1, bul = 1, alpha = 1, lieH = 0, ripple = null;
        const swing = (o.sway ?? 1) * 3 * Math.sin(t * 1.9) * D2R, Lh = 165 * hs * sz;
        if (o.collapse != null && t >= o.collapse) {
          const Zc = withCur(S, () => actorAtB(A, o.collapse)), u = clamp((t - o.collapse) / 1.3, 0, 1), e = smooth(u), dir = o.dir ?? -Zc.f, gy = o.ground ?? Zc.st.y;
          const up0 = [Zc.P(Zc.J.sh)[0], Zc.P(Zc.J.sh)[1] - Lh];
          cx = lerp(up0[0], Zc.st.x + dir * W * 0.62, e); base = lerp(up0[1], gy - 2 * hs, e * e); wk = lerp(1, 0.72, e); bul = lerp(1, 0.3, e); lieH = e;
          if (o.gather) { const g2 = clamp((t - o.gather[0]) / Math.max(0.1, o.gather[1] - o.gather[0]), 0, 1); wk *= 1 - 0.85 * smooth(g2); cx = lerp(cx, (hd[0][0] + hd[1][0]) / 2, smooth(g2)); base = lerp(base, (hd[0][1] + hd[1][1]) / 2 + 4 * hs, smooth(g2)); if (o.gather[1] <= t && o.hideBundle) alpha = 0; }
          if (o.water && o.sink != null && t >= o.sink) { const q = clamp((t - o.sink) / 1.6, 0, 1); alpha *= 1 - smooth(q); ripple = q; base += 6 * hs * q; }
        } else { cx = sh[0] + Math.sin(swing) * Lh; base = sh[1] - Math.cos(swing) * Lh; }
        // opening: a sleeve streaks up out of the pack (0–0.18 s), then the canopy fills from a narrow crumple (to 0.7 s) with a crack
        let sleeve = 0;
        if (tau < 0.18) { sleeve = tau / 0.18; wk = 0; }
        else if (tau < 0.75) { const u = (tau - 0.18) / 0.57; wk *= lerp(0.18, 1, 1 - Math.pow(1 - u, 3)) * (1 + 0.06 * Math.sin(u * 18) * (1 - u)); bul *= lerp(0.35, 1, u); }
        const n = o.cells ?? 7, w = W * wk, hb = 38 * hs * sz * bul, hb2 = 16 * hs * sz * bul * (1 - lieH * 0.6), x0 = cx - w / 2, x1 = cx + w / 2, by = base, tilt = lieH ? 0 : swing;
        const R2 = (x, y) => { const dx = x - cx, dy = y - by; return [cx + dx * Math.cos(tilt) - dy * Math.sin(tilt), by + dx * Math.sin(tilt) + dy * Math.cos(tilt)]; };
        const f = (p) => `${fb1(p[0])},${fb1(p[1])}`, topY = (u) => by - hb2 - hb * 4 * u * (1 - u) - (lieH ? 0 : 6 * hs), botY = (u) => by - hb2 * 0.0 - 10 * hs * sz * bul * 4 * u * (1 - u) * (1 - lieH);
        const crump = lieH > 0.3 ? (u) => (Math.sin(u * 23 + 1) * 3.2 + Math.sin(u * 9 + 2) * 3.6 - 5 * Math.sin(Math.PI * u)) * hs * lieH : () => 0; // a crumpled heap of cloth once it is down
        if (w > 2) {
          let d = `M${f(R2(x0, botY(0)))}`; for (let i = 1; i <= 24; i++) { const u = i / 24; d += ` L${f(R2(lerp(x0, x1, u), topY(u) + crump(u)))}`; } for (let i = 24; i >= 0; i--) { const u = i / 24; d += ` L${f(R2(lerp(x0, x1, u), botY(u) + crump(u) * 0.6))}`; } d += " Z";
          E.can.setAttribute("d", d); E.can.setAttribute("stroke-width", fb2(Math.max(1.2, 0.9 * hs))); E.can.setAttribute("opacity", alpha);
          let cd = "", sd = ""; for (let i = 1; i < n; i++) { const u = i / n; cd += `M${f(R2(lerp(x0, x1, u), topY(u) + crump(u) + 2))} L${f(R2(lerp(x0, x1, u), botY(u) - 1))} `; } E.cells.setAttribute("d", cd); E.cells.setAttribute("stroke-width", fb2(Math.max(0.8, 0.5 * hs))); E.cells.setAttribute("opacity", alpha * (1 - lieH * 0.5));
          for (let i = 0; i < n; i += 2) { const ua = i / n, ub = (i + 1) / n; sd += `M${f(R2(lerp(x0, x1, ua), botY(ua)))} L${f(R2(lerp(x0, x1, ua), lerp(topY(ua), botY(ua), 0.55)))} L${f(R2(lerp(x0, x1, ub), lerp(topY(ub), botY(ub), 0.55)))} L${f(R2(lerp(x0, x1, ub), botY(ub)))} Z `; } E.shade.setAttribute("d", sd); E.shade.setAttribute("opacity", alpha * 0.55 * (1 - lieH));
          // lines: from the bottom edge to the shoulders (slack curves once it is down), steering lines from the tail corners to the hands
          let ld = ""; const slack = lieH * 26 * hs; for (let i = 0; i <= n; i++) { const u = i / n, p = R2(lerp(x0, x1, u), botY(u)); ld += `M${f(p)} Q${f([(p[0] + sh[0]) / 2, (p[1] + sh[1]) / 2 + slack])} ${f(sh)} `; }
          E.lines.setAttribute("d", ld); E.lines.setAttribute("stroke-width", fb2(Math.max(0.7, 0.32 * hs))); E.lines.setAttribute("opacity", alpha * (o.gather && t > o.gather[1] ? 0 : 0.8));
          const tg = lieH > 0.5 ? "" : `M${f(R2(x0 + w * 0.04, botY(0.04)))} L${f(hd[0])} M${f(R2(x1 - w * 0.04, botY(0.96)))} L${f(hd[1])}`; E.tog.setAttribute("d", tg); E.tog.setAttribute("stroke-width", fb2(Math.max(0.7, 0.3 * hs))); E.tog.setAttribute("opacity", alpha * 0.8);
        } else ["can", "cells", "shade", "lines", "tog"].forEach((k) => E[k].setAttribute("opacity", 0));
        if (sleeve > 0 && sleeve <= 1) { const top = [lerp(sh[0], cx, sleeve), lerp(sh[1], base - 20 * hs, sleeve)], q = 6 * hs; E.sleeve.setAttribute("d", `M${f([sh[0] - q * 0.5, sh[1]])} Q${f([top[0] - q, (sh[1] + top[1]) / 2])} ${f([top[0], top[1]])} Q${f([top[0] + q, (sh[1] + top[1]) / 2])} ${f([sh[0] + q * 0.5, sh[1]])} Z`); E.sleeve.setAttribute("stroke-width", fb2(0.7 * hs)); E.sleeve.setAttribute("opacity", 1); } else E.sleeve.setAttribute("opacity", 0);
        // the pack bursting at 0 and the crack of the canopy filling (~0.3 s): small pale puffs
        E.puff.forEach((p, i) => { const tt = i < 2 ? 0 : 0.3, q = (tau - tt) / 0.5, at = i < 2 ? sh : [cx, base - 18 * hs * sz]; if (q < 0 || q > 1 || (o.collapse != null && t >= o.collapse)) { p.setAttribute("opacity", 0); return; } const sd = (i % 2 ? 1 : -1); p.setAttribute("cx", fb1(at[0] + sd * (6 + 30 * q) * hs * (i < 2 ? 0.4 : 1))); p.setAttribute("cy", fb1(at[1] - 4 * hs * q)); p.setAttribute("rx", fb1((5 + 16 * q) * hs * (i < 2 ? 0.5 : 1))); p.setAttribute("ry", fb1((3 + 7 * q) * hs * (i < 2 ? 0.5 : 1))); p.setAttribute("opacity", fb3(0.55 * (1 - q))); });
        if (ripple != null && ripple < 1) { E.ring.setAttribute("cx", fb1(cx)); E.ring.setAttribute("cy", fb1(base + 4 * hs)); E.ring.setAttribute("rx", fb1(w * (0.4 + 0.5 * ripple))); E.ring.setAttribute("ry", fb1(6 * hs * (1 + ripple))); E.ring.setAttribute("stroke-width", fb2(1.5 * hs)); E.ring.setAttribute("opacity", fb3(0.6 * (1 - ripple))); } else E.ring.setAttribute("opacity", 0);
      },
    };
    // VEH bizjet — a small private business jet (≈ 17 m), nose to the right: slim fuselage, swept low wing, two engines on the rear
    // fuselage, T-tail; a row of small oval windows; the rear cabin door (`door: [[t, 1]]` = the dark open doorway, + `doorLight: true`
    // a warm cabin glow spilling out); nav lights (a steady red / green tip light, white strobes double-flashing, a red beacon) blink
    // whenever `nav` is not false. In flight: `gear: false`. Riders: seat `door` (standing in the doorway), `cabin`.
    if (!VEH.bizjet) VEH.bizjet = {
      L: 1000, color: "#eceeed", wheels: [[372, 16], [-70, 20], [-30, 20]], seats: { door: [-96, -112], cabin: [140, -110] },
      body: "M505,-148 C503,-176 482,-196 440,-204 L-260,-210 C-350,-210 -430,-204 -500,-188 L-506,-176 C-450,-150 -360,-118 -260,-104 L360,-96 C440,-98 500,-118 505,-148 Z",
      glass: "M446,-196 L486,-178 L474,-170 L432,-182 Z",
      glassFill: "#2e3a46", glassAlpha: 0.95,
      extra: [["M-300,-208 L-420,-372 L-490,-372 L-462,-196 Z", "tail"], ["M-404,-366 L-520,-344 L-536,-332 L-430,-354 Z", "tail"],
        ["M150,-104 L-60,-58 L-150,-58 L10,-112 Z", "#d9dcdc"],
        ["M-170,-226 L-340,-226 C-372,-226 -384,-212 -384,-196 C-384,-180 -372,-168 -340,-168 L-170,-168 C-150,-170 -140,-184 -140,-198 C-140,-212 -150,-224 -170,-226 Z", "#d4d8da"],
        ["M-146,-222 C-136,-212 -136,-182 -146,-172 C-152,-184 -152,-210 -146,-222 Z", "#2b2f33"], ["M-250,-168 L-270,-206 L-240,-206 L-222,-168 Z", "#c3c7c9"]],
      windowsDark: (() => { let d = ""; for (let x = -20; x <= 300; x += 54) d += `M${x},-184 C${x},-192 ${x + 18},-192 ${x + 18},-184 L${x + 18},-170 C${x + 18},-162 ${x},-162 ${x},-170 Z `; return d; })(),
      detail: "M-126,-198 L-66,-198 L-66,-112 L-126,-112 Z M380,-200 L380,-100", doorRect: [-126, -198, -66, -112],
      legs: "M372,-96 L372,-16 M-50,-104 L-50,-20", light: [500, -140], exhaust: [-388, -196], pivot: [-50, 0], vib: 0.2,
      make: (V, o) => {
        V.b1 = { glow: el("path", { d: "M-126,-198 L-66,-198 L-30,-90 L-170,-90 Z", fill: "#ffd98a", opacity: 0 }, V.body),
          tip: el("circle", { cx: -132, cy: -60, r: 6, fill: "#ff4a3a", stroke: INK, "stroke-width": 1.4 }, V.body), tipH: el("circle", { cx: -132, cy: -60, r: 26, fill: "#ff4a3a", opacity: 0.35 }, V.body),
          strobes: [[-136, -62], [-500, -186]].map(([x, y]) => el("circle", { cx: x, cy: y, r: 13, fill: "#ffffff", opacity: 0 }, V.body)), strobeH: [[-136, -62], [-500, -186]].map(([x, y]) => el("circle", { cx: x, cy: y, r: 34, fill: "#eef6ff", opacity: 0 }, V.body)), beacon: el("circle", { cx: -40, cy: -212, r: 16, fill: "#ff3b2f", opacity: 0 }, V.body) };
      },
      draw: (V, o, t) => {
        const B = V.b1; if (!B) return; const nav = o.nav !== false;
        B.glow.setAttribute("opacity", o.doorLight && clamp(keyAt(o.door, t, 0), 0, 1) > 0.5 ? 0.35 : 0);
        B.tip.setAttribute("opacity", nav ? 1 : 0.5); B.tipH.setAttribute("opacity", nav ? 0.35 : 0);
        const ph = (t * 0.9) % 1, st = nav && (ph < 0.05 || (ph > 0.11 && ph < 0.16)); B.strobes.forEach((e) => e.setAttribute("opacity", st ? 1 : 0)); B.strobeH.forEach((e) => e.setAttribute("opacity", st ? 0.35 : 0));
        B.beacon.setAttribute("opacity", nav && ((t * 1.1 + 0.4) % 1) < 0.15 ? 0.5 : 0);
      },
    };

    // ================================================================ mount: steps → poses / moves / objects; blades → bodies
    function addObjB1(S, o) {
      const inActors = o.layer === "actors", isFront = o.type === "glass_burst" || o.front === true;
      const g = el("g", {}, isFront ? S.front : inActors ? null : S.back || S.front); o._stage = S;
      const ob = { o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}b1_${S.objs.length}`), sortable: inActors }; S.objs.push(ob); return ob;
    }
    function b1Mount(S) {
      const prevCur = CUR; CUR = S;
      try {
        S._b1obj = [];
        // steps that expand into other steps / objects
        for (const A of S.list) {
          if (!(A.do || []).some((s) => s.ride_line || s.cross_ladder || s.fall_through || s.step_over || s.slip_off)) continue;
          const extra = [];
          for (const s of A.do) {
            if (s.ride_line) extra.push(...rideLine(S, A, s));
            if (s.cross_ladder) extra.push(...crossLadder(S, A, s));
            if (s.fall_through) extra.push(...fallThrough(S, A, s));
            if (s.step_over) extra.push(...stepOver(S, A, s));
            if (s.slip_off) extra.push(...slipOff(S, A, s));
          }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
        for (const o of S._b1obj) addObjB1(S, o);
        const newBalls = S._b1obj.filter((o) => o.type === "ball");
        S._b1obj = null;
        // the new balls (slip_off) get their flight + clang hooks as the E031 throws do
        if (newBalls.length && H2_E031B) { for (const o of newBalls) { HIDb(o, "_bp", null); const Q = H2_E031B.ballPath(o, S); o.flight = Q.F; HIDb(o, "_bp", null); HIDb(o, "_ap", null); if (o.end === "clang" && o.turn !== false) { const P1 = Q.P1; S.crowds.forEach((c) => { const C = c.C; if (C.kind && C.kind !== "zombie") return; C.look = [...(C.look || []), { at: Q.T1 + 0.06, to: [P1[0], P1[1]], dur: 0.3, spread: 0.45 }].sort((a, b) => (a.at || 0) - (b.at || 0)); C.jerk = [...(C.jerk || []), Q.T1 + 0.02]; }); } } }
        // (1a) placed blades: actor `blades`, crowd `blades`
        for (const A of S.list) if (Array.isArray(A.blades) && A.F) for (const b of A.blades) bladesOn(A.F).push({ type: b.type || "shuriken", args: b, part: b.part || "head", angle: b.angle, world: !!b.world, depth: b.depth, scale: b.scale });
        S.crowds.forEach((c, ci) => {
          const C = c.C; if (!C.blades) return; const B = C.blades, R = rng(hash("b1bl" + (B.seed ?? ci) + (S.seed ?? S.shot.id))), n = B.n ?? Math.round(c.m.length * (B.frac ?? 1));
          const idx = c.m.map((m, i) => [i, R()]).sort((a, b) => a[1] - b[1]).slice(0, n).map((x) => x[0]);
          for (const i of idx) bladesOn(c.m[i].F).push({ type: B.type || "shuriken", args: B, part: B.part || "head", angle: (B.angle ?? 180) + (R() - 0.5) * (B.spread ?? 30), world: !!B.world, depth: B.depth, scale: B.scale });
        });
        // (1b) thrown blades: stuck in the body they hit (`stick: false` = the old pop-off), `end: "stick"` / `"skid"`
        for (const ob of S.objs) {
          const o = ob.o; if ((o.type !== "ball" && o.type !== "baseball") || o.t == null || !H2_E031B) continue;
          const blade = BLADES.has(o.prop) || o.stick === true;
          if (o.end === "stick") { HIDb(o, "_b1", "stick"); continue; }
          if (o.end === "skid") {
            HIDb(o, "_b1", "skid"); HIDb(o, "_bp", null); const Q = H2_E031B.ballPath(o, S); HIDb(o, "_bp", null);
            if (Q.B && o.hit !== false) { const a = H2_E031B.pathAt(Q, 0.97), b = H2_E031B.pathAt(Q, 1); (Q.B.do ||= []).push({ t: Q.T1, hit: { kind: "melee", pt: "head", weight: "light", down: false, stop: false, push: 2, dir: sgnb(b[0] - a[0]), ...(typeof o.hit === "object" ? o.hit : {}) } }); Q.B.do.sort((x, y) => x.t - y.t); }
            continue;
          }
          if (!blade || o.stick === false) continue;
          HIDb(o, "_bp", null); const Q = H2_E031B.ballPath(o, S); HIDb(o, "_bp", null); HIDb(o, "_ap", null);
          if (Q.end === "hit" && Q.B && Q.B.F && Q.B.spec.kind !== "animal") { HIDb(o, "_b1", "body"); bladesOn(Q.B.F).push({ obj: o, S, B: Q.B, type: o.prop || "kunai", args: o.propArgs || {}, part: Q.part === "temple" || Q.part === "face" || Q.part === "jaw" ? "head" : Q.part, from: Q.T1, depth: o.depth }); }
        }
        // (1c) melee: strike `leave: true` — the blade stays in at the contact (the hand empties)
        for (const A of S.list) {
          const extra = [];
          for (const s of A.do || []) {
            const K = s.strike; if (!K || !K.leave) continue;
            const B = S.actors[K.target]; if (!B || !B.F) continue;
            const p1 = propAtB(A, s.t - 0.01, "prop"), p2 = propAtB(A, s.t - 0.01, "prop2"), hand = K.hand ?? (p1 && BLADES.has(p1.type) ? 1 : p2 && BLADES.has(p2.type) ? 0 : 1), key = hand === 0 ? "prop2" : "prop", held = hand === 0 ? p2 : p1;
            if (!held) continue;
            extra.push({ t: s.t + 0.03, [key]: null });
            bladesOn(B.F).push({ melee: { A, hand }, S, B, type: held.type, args: held, part: typeof K.leave === "string" ? K.leave : K.pt === "temple" || K.pt === "face" || !K.pt ? "head" : K.pt, from: s.t });
          }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
        // (1d) step pull: { t, pull: "<key>" | { from: "<key>", hand? (1) } } — the last blade stuck in that body comes out into the hand
        for (const A of S.list) {
          const extra = [];
          for (const s of A.do || []) {
            if (!s.pull || (typeof s.pull !== "string" && !s.pull.from)) continue;
            const key = typeof s.pull === "string" ? s.pull : s.pull.from, hand = (typeof s.pull === "object" && s.pull.hand) ?? 1, B = S.actors[key]; if (!B || !B.F) continue;
            const list = bladesOn(B.F).filter((e) => (e.from ?? -1e9) <= s.t && e.until == null); const e = list[list.length - 1]; if (!e) continue;
            e.until = s.t + 0.14;
            const a = { ...(e.args || {}) }; delete a.part; delete a.angle; delete a.world; delete a.depth; delete a.n; delete a.frac; delete a.spread; delete a.seed;
            if (!(A.do || []).some((q) => q._b1pull && Math.abs(q.t - (s.t + 0.14)) < 1e-6)) extra.push({ t: s.t + 0.14, [hand === 0 ? "prop2" : "prop"]: { ...a, type: e.type } }); // b1Pre already put it in the hand
          }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
      } finally { CUR = prevCur; }
    }
    // pre-pass (before the E031 throws and the CQB draws read the steps):
    //  · step `draw_kunai: true | { hand?: 0 | 1 | "both" ("both"), to?, dur?, prop? }` and a `draw_knives` by a figure wearing
    //    `kunai_belt` (no knife_sheaths) = the CQB knife draw with kunai (the hand behind to the small of the back; the belt shows one
    //    handle fewer for each held kunai)
    //  · step `pull`: the blade is in the hand from t + 0.14 (so a later `throw` throws IT): its type / look = `pull.prop`, else the last
    //    blade thrown at / left in that target, else that target's placed `blades`, else a kunai
    function b1Pre(S) {
      for (const A of S.list) {
        if (!(A.do || []).some((s) => s.draw_kunai || s.draw_knives || (s.pull && (typeof s.pull === "string" || s.pull.from)))) continue;
        const body = (A.spec && A.spec.body) || [], belt = body.find((b) => b.type === "kunai_belt"), sheaths = body.some((b) => b.type === "knife_sheaths");
        const extra = [];
        // the draw is written out here (the E031 throw step reads the hand before the CQB kit would expand a draw_knives): the same keys
        // as the CQB draw — knife_draw_both (hands behind to the small of the back), the kunai in the hand(s) at 0.2, into `to` at 0.24
        A.do = A.do.map((s) => {
          if (!(s.draw_kunai || (s.draw_knives && belt && !sheaths))) return s;
          const D0 = s.draw_kunai || s.draw_knives, D = D0 === true ? {} : D0, k = (D.dur ?? 0.45) / 0.45, hd = D.hand ?? "both", t = s.t, kn = { type: "kunai", ...(D.prop || {}) };
          if (hd === "both") extra.push({ t, pose: "knife_draw_both", blend: 0.16 * k }, { t: t + 0.2 * k, prop: kn, prop2: kn }, { t: t + 0.24 * k, pose: D.to || "twin_guard", blend: 0.2 * k });
          else extra.push({ t, ["arm" + hd]: { pose: "knife_draw_both", blend: 0.16 * k } }, { t: t + 0.2 * k, [hd ? "prop" : "prop2"]: kn }, { t: t + 0.24 * k, ["arm" + hd]: D.to ? { pose: D.to, blend: 0.2 * k } : null, armBlend: 0.2 * k });
          const n = { ...s }; delete n.draw_kunai; delete n.draw_knives; return n;
        });
        for (const s of A.do) {
          if (!s.pull || (typeof s.pull !== "string" && !s.pull.from)) continue;
          const key = typeof s.pull === "string" ? s.pull : s.pull.from, hand = (typeof s.pull === "object" && s.pull.hand) ?? 1;
          let blade = typeof s.pull === "object" && s.pull.prop ? propOb(s.pull.prop) : null;
          if (!blade) for (const B of S.list) for (const q of B.do || []) {
            if (q.t > s.t) break;
            const to = q.throw && q.throw.to; if (to && !Array.isArray(to) && to.actor === key) { const p = q.throw.prop ? propOb(q.throw.prop) : propAtB(B, q.t - 0.01, q.throw.hand === 0 ? "prop2" : "prop") || propAtB(B, q.t - 0.01, "prop2"); if (p && BLADES.has(p.type)) blade = p; }
            if (q.strike && q.strike.leave && q.strike.target === key) { const p = propAtB(B, q.t - 0.01, q.strike.hand === 0 ? "prop2" : "prop"); if (p && BLADES.has(p.type)) blade = p; }
          }
          if (!blade) { const T = S.actors[key], bl = T && Array.isArray(T.blades) ? T.blades[T.blades.length - 1] : null; blade = bl ? { type: bl.type || "shuriken", ...(bl.points ? { points: bl.points } : {}) } : { type: "kunai" }; }
          const a = { ...blade }; delete a.hand;
          extra.push({ t: s.t + 0.14, [hand === 0 ? "prop2" : "prop"]: a, _b1pull: true });
        }
        if (extra.length) A.do = [...A.do, ...extra].sort((x, y) => x.t - y.t);
      }
    }
    HOOKS.onMount("e034_b1", { pre: b1Pre, post: b1Mount });
  }
  // ---- H2-E034 engine pass B1 END
  // ---- H2-E034 engine pass C (reviewers' items, 2026-11-12) — guides: set-pieces.md "H2-E034 engine pass C". Opt-in except (2) / (4):
  // (1) memory flash `objects` (code objects drawn in the flash, under its memory look, following its camera); (2) a prop given again in
  // a later step keeps the earlier one's LOOK options (wrap, suppressor, scope, color, points, size, short) unless it names them; (3) glow
  // `over: true` / `layer: "front"` (drawn over the figures, `blend` "screen" by default: it lights faces); (4) see the guide: a door inside
  // an occluder needs a `z` above that occluder (data, not engine — a lower measured z keeps doors behind passers-by elsewhere).
  {
    const LOOK = ["wrap", "suppressor", "scope", "color", "points", "size", "short"];
    const asObj = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    function cPre(S) {
      for (const A of S.list) {
        if (!(A.do || []).some((s) => s.prop !== undefined || s.prop2 !== undefined)) continue;
        const cur = { prop: asObj(A.prop), prop2: asObj(A.prop2) };
        A.do = A.do.map((s) => {
          let n = s;
          for (const k of ["prop", "prop2"]) {
            if (s[k] === undefined) continue;
            const p = asObj(s[k]), c = cur[k];
            if (p && c && p.type === c.type) { const keep = {}; for (const L of LOOK) if (c[L] !== undefined && p[L] === undefined) keep[L] = c[L]; if (Object.keys(keep).length) { if (n === s) n = { ...s }; n[k] = { ...keep, ...p }; } }
            cur[k] = asObj(n[k]);
          }
          return n;
        });
      }
    }
    // (1) flash objects: one proxy object per flash draws its own objects in the flash's svg (made like the flash figures' svg)
    OBJ.c_flash_objs = {
      make: () => ({}),
      draw: (E, o, t, on, S) => {
        const fe = o._fe, f = fe.f, a = f.at || 0, d0 = f.dur ?? 1, d = a + d0 > S.shotDur - 0.5 ? S.shotDur - a + 1 : d0, vis = on && t >= a && t < a + d;
        if (!fe.figs || !fe.figs.length) { const C = f.cam || {}, A0 = C.from || [960, 540, 1], B0 = C.to || A0, u = smooth(clamp((t - a) / d, 0, 1)), z = Math.max(1, lerp(A0[2] || 1, B0[2] || 1, u)), x = clamp(lerp(A0[0], B0[0], u), 960 / z, 1920 - 960 / z), y = clamp(lerp(A0[1], B0[1], u), 540 / z, 1080 - 540 / z); fe.sv.style.transform = `translate(${(960 - x * z).toFixed(1)}px, ${(540 - y * z).toFixed(1)}px) scale(${z.toFixed(4)})`; }
        const p0 = S.plate; S.plate = f.plate; // scale / ground lookups read the FLASH plate
        try { for (const sub of o._subs) OBJ[sub.o.type].draw(sub.E, sub.o, t, vis, S); } finally { S.plate = p0; }
      },
    };
    function flashObjs(S) {
      (S.flashEls || []).forEach((fe, k) => {
        const FO = fe.f.objects; if (!FO || !FO.length || !fe.img || !fe.el) return;
        try {
          if (!fe.sv) { const sv = el("svg", { viewBox: "0 0 1920 1080", preserveAspectRatio: "none", width: 1935, height: 1080 }); sv.setAttribute("style", "position:absolute;left:-7.5px;top:0;width:1935px;height:1080px;transform-origin:0 0;overflow:visible"); fe.el.insertBefore(sv, fe.img.nextSibling); fe.sv = sv; }
          const p0 = S.plate; S.plate = fe.f.plate;
          const subs = FO.filter((o0) => OBJ[o0.type]).map((o0, j) => { const o = { ...o0, front: false }; Object.defineProperty(o, "_stage", { value: S, writable: true, configurable: true, enumerable: false }); const g = el("g", {}, fe.sv); return { o, E: OBJ[o.type].make(g, o, `${S.shot.id}fl${k}o${j}`) }; });
          S.plate = p0;
          const po = { type: "c_flash_objs" }; Object.defineProperty(po, "_fe", { value: fe, enumerable: false }); Object.defineProperty(po, "_subs", { value: subs, enumerable: false });
          S.objs.push({ o: po, g: el("g", {}, fe.sv), E: {}, sortable: false });
        } catch (e) { /* no flash DOM (validator) */ }
      });
    }
    function cPost(S) {
      flashObjs(S);
      // (5) `soft_lie: true` on a crowd / an actor: its lying bodies' tops are drawn body-shaped (rig pass C), not the box laid flat
      S.crowds.forEach((c) => { if (c.C.soft_lie) c.m.forEach((m) => { if (m.F) m.F.softLie = true; }); });
      for (const A of S.list) if (A.soft_lie && A.F) A.F.softLie = true;
      // (3) glow over the figures: into the front layer, blended so it lights what is under it
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "glow" || !(o.over || o.layer === "front") || !S.front || !ob.g) continue;
        if (ob.g.parentNode !== S.front) S.front.appendChild(ob.g);
        if (o.blend !== false) ob.g.setAttribute("style", `mix-blend-mode:${o.blend || "screen"}`);
      }
    }
    // (4) a plate door inside an occluder: never below that occluder (its measured z lost to the occluder's copy of the closed door)
    // (4) no engine change: a measured door `z` below the occluder that holds it is the plate data (guide: set-pieces.md "pass C")
    HOOKS.onMount("e034_c", { pre: cPre, post: cPost });
  }
  // ---- H2-E034 engine pass C END
  // ---- H2-E035 engine pass A (stage, 2026-11-15) — guide/cast-items.md "Cast items (H2-E035 chef)": phone_ui `case: "<colour>" | "clear"`
  // (a case rim round the held-up phone: navy …, clear = a pale translucent rim) and `color` (the phone body, default near-black #15191c;
  // "#f2f2ee" = a white phone). Opt-in: a phone_ui without them is built exactly as before.
  {
    const mk35 = OBJ.phone_ui.make;
    OBJ.phone_ui.make = (g, o, id) => {
      const r = mk35(g, o, id);
      if (o && (o.case || o.color)) {
        const st = [g]; let body = null;
        while (st.length && !body) { const n = st.shift(); if (n.tagName === "rect" && n.getAttribute("fill") === "#15191c") body = n; else st.push(...Array.from(n.children || [])); }
        if (body) {
          const k = (+body.getAttribute("width") || 430) / 430;
          if (o.color) body.setAttribute("fill", o.color);
          if (o.case) { const cl = o.case === "clear"; body.setAttribute("stroke", cl ? "#dfeef4" : o.case); body.setAttribute("stroke-width", (cl ? 14 : 18) * k); if (cl) body.setAttribute("stroke-opacity", 0.7);
            const e = 10.4 * k, rim = el("rect", { x: +body.getAttribute("x") - e, y: +body.getAttribute("y") - e, width: +body.getAttribute("width") + 2 * e, height: +body.getAttribute("height") + 2 * e, rx: +body.getAttribute("rx") + e, fill: INK }, null); body.parentNode.insertBefore(rim, body); } // the ink line just outside the case
        }
      }
      return r;
    };
  }
  // ---- H2-E035 engine pass A END (stage)
  // ---- H2-E035 engine pass B (chef set pieces, 2026-11-15) — guide/set-pieces.md "Set pieces (H2-E035 chef)". Everything is OPT-IN:
  // new types (plate_drop, mullions, door_rack, porthole, food_lift, hand_wheel, vent_air) or a new field on an old object (rope `style:
  // "strap"`, plate_fade `flicker`, paper `chalk`, glass_burst `bulge` / `shards`, plate_patch `shake`, prop `clip` / `ring`, hinge `sway`,
  // stage `doors` (demo-only door measurements), cam `sway`). A shot without them is built and drawn exactly as before.
  {
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const P2b = (p) => q1(p[0]) + "," + q1(p[1]);
    const polyB = (P) => "M" + P.map(P2b).join(" L") + " Z";
    let uB = 0; const idB = (p) => `e35b${p}${++uB}`;
    const clipB = (par, d) => { const id = idB("c"); el("path", { d }, el("clipPath", { id }, el("defs", {}, par))); return `url(#${id})`; };
    const bboxB = (P) => { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const circB = (x, y, r) => `M${q1(x - r)},${q1(y)} a${q1(r)},${q1(r)} 0 1,0 ${q1(2 * r)},0 a${q1(r)},${q1(r)} 0 1,0 ${q1(-2 * r)},0 Z `;
    const ellB = (x, y, rx, ry) => `M${q1(x - rx)},${q1(y)} a${q1(rx)},${q1(ry)} 0 1,0 ${q1(2 * rx)},0 a${q1(rx)},${q1(ry)} 0 1,0 ${q1(-2 * rx)},0 Z `;
    const noiseB = (n, s) => { const x = Math.sin(n * 127.1 + (s || 0) * 311.7) * 43758.5453; return x - Math.floor(x); };
    const kvB = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    const ptB = (S, v, t) => { if (Array.isArray(v)) return v; if (v && v.actor && S.actors[v.actor] && S.actors[v.actor].handPx) return S.actors[v.actor].handPx[v.hand ?? 1]; if (v && v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t); return null; };
    // 2-D affine matrices [a, b, c, d, e, f] (SVG order: x' = a x + c y + e, y' = b x + d y + f)
    const MI = [1, 0, 0, 1, 0, 0];
    const Mmul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
    const MT = (x, y) => [1, 0, 0, 1, x, y];
    const MR = (deg, cx, cy) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return Mmul(MT(cx, cy), Mmul([c, s, -s, c, 0, 0], MT(-cx, -cy))); };
    const MS = (sx, sy, cx, cy) => Mmul(MT(cx, cy), Mmul([sx, 0, 0, sy, 0, 0], MT(-cx, -cy)));
    const Mpt = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
    const Mstr = (M) => `matrix(${M.map((v, i) => (i < 4 ? q3(v) : q1(v))).join(",")})`;
    // soft dust puffs (own copy of the E033 kit's cloud: a radial-gradient core, puffs rising off a line and rolling toward the camera)
    function dustMakeB(par, n, col) {
      const id = idB("dg"), gr = el("radialGradient", { id, cx: "50%", cy: "42%", r: "55%" }, el("defs", {}, par)), c = col || "#bdb2a0";
      el("stop", { offset: 0, "stop-color": shadeHex(c, 1.06), "stop-opacity": 0.95 }, gr); el("stop", { offset: 0.55, "stop-color": c, "stop-opacity": 0.8 }, gr); el("stop", { offset: 0.8, "stop-color": shadeHex(c, 0.88), "stop-opacity": 0.45 }, gr); el("stop", { offset: 1, "stop-color": shadeHex(c, 0.85), "stop-opacity": 0 }, gr);
      return Array.from({ length: n }, () => el("circle", { fill: `url(#${id})`, opacity: 0 }, par));
    }
    function dustDrawB(P, D, t) {
      const r = rng(hash("e35bd" + (D.seed ?? 0))), a = D.at ?? 0, rise = D.rise ?? 0.9, h = D.h ?? 160, hang = D.hang ?? 3.5, tw = D.toward ?? 0, sd = D.side ?? 0, gr = D.grow ?? 1.6, al = D.alpha ?? 0.9;
      P.forEach((e) => {
        const u0 = r(), u1 = r(), u2 = r(), tau = t - a - u2 * 0.45;
        if (tau < 0) { e.setAttribute("opacity", 0); return; }
        const up = smooth(clamp(tau / rise, 0, 1)), roll = 1 - Math.exp(-tau / 1.4), xb = lerp(D.x0, D.x1, u0), x = xb + (u0 - 0.5) * 2 * sd * roll, y = D.y - h * up * (0.25 + 0.75 * u1) + tw * roll * (0.6 + 0.4 * u1);
        const R = (14 + 40 * u1) * (0.5 + 0.5 * up) * (1 + (gr - 1) * roll) * (D.k ?? 1), fade = clamp(1 - (tau - rise) / hang, 0, 1);
        e.setAttribute("cx", q1(x)); e.setAttribute("cy", q1(y)); e.setAttribute("r", q1(R)); e.setAttribute("opacity", q3(al * Math.min(1, tau / 0.12) * fade * (0.55 + 0.45 * u1)));
      });
    }
    const plateImgB = (S, par, plate) => plateImage(S, par, {}, plate);

    // ================================================================ (1) PLATE_DROP — a painted thing cut out of the plate falls
    // { type: "plate_drop", id?, poly: [[x, y], …] (the hanging thing, measured on the plate) | pieces: [{ poly, delay?, dur?, dy?, dx?, rot?,
    //   scale?, pivot?, bounce?, topple? }] (several cut pieces: the screen + the speaker stacks), at (it lets go), dur? (0.75 s free fall),
    //   dy? (px it drops; or floor?: y = where its bottom edge stops), dx?, rot? (deg at the floor, + = clockwise), scale? (end scale; < 1 =
    //   it falls AWAY from the camera, seen from above), pivot? ([x, y] of rot / scale; default the bottom middle), release?: { side: "left" |
    //   "right" (the side that lets go first), t? (0.18 s it hangs from the other corner), deg? (7) }, hang?: { deg? (0.6), period? (3) }
    //   (a slow sway before `at`; + pivot?: [x, y] (default the top middle), phase?), hole?: "always" (the gap behind is
    //   filled from the start: a painted thing that only SWINGS — `hang` with no `at` (default 1e9): a hatch lid rocking in the swell), bounce? (px, 10), topple?: { dur? (0.45), k? (0.24: how flat the fallen slab looks) } (after the floor it
    //   slaps over toward the camera: its back, dark, ends up facing us), reveal_plate?: "<twin painted after>" (fills where it hung, from
    //   `at`; build / preview ship it), reveal?: poly (default the pieces' outlines), patch?: [dx, dy] (no twin: the plate copied from that
    //   offset fills the gap; with reveal_plate too, the gap takes the patch and the twin comes only with the settle — a view from
    //   above where the wreck lies inside the outline it hung in), back? (colour when neither), settle?: { at?, dur? } | false (the whole picture crossfades to reveal_plate:
    //   default 0.9 s after the last impact, 1.4 s), cover?: poly (from the settle on, the twin's wreck inside this outline is drawn IN
    //   FRONT of the crowd: the bodies killed under it are hidden), dust?: false | { dust keys } (a big wave along the floor at the last
    //   impact), debris? (n, 30), shake? (px, 14 — added to fx.shake at the last impact; false = none), shadow?: true (a dark pool on the
    //   floor line grows under it), front: true (over the crowd: side views) | layer: "actors" + z (sorted: seen from above, behind a truss
    //   occluder / the hero), seed? }. Points (rope `to: { obj, pt }`): "tl" "tr" "bl" "br" "top" "centre" | [x, y] (a plate point on the
    //   piece) | "p1:tl" (piece 1). OBJ.plate_drop.impact(o) = the last impact time (for the crowd `kill` wave).
    const dropPieces = (o) => (o.pieces || [{ poly: o.poly || [[0, 0], [10, 0], [10, 10], [0, 10]] }]).map((p, i) => ({ ...p, i }));
    function dropTimes(o, p) {
      const a = (o.at ?? (o.hang || o.lean != null || (o.pieces || []).some((q) => q.lean != null) ? 1e9 : 0)) + (p.delay ?? 0), L = o.release ? o.release.t ?? 0.18 : 0, d = p.dur ?? o.dur ?? 0.75, T = p.topple ?? o.topple, td = T ? T.dur ?? 0.45 : 0, hit = a + L + d;
      return { a, L, d, f0: a + L, hit, t0: hit + 0.08, td, end: T ? hit + 0.08 + td : hit, T };
    }
    function dropMatrix(o, p, t) {
      const bb = bboxB(p.poly), cx = (bb[0] + bb[2]) / 2, top = bb[1], bot = bb[3], tm = dropTimes(o, p);
      const lk = p.lean ?? o.lean, lp = p.leanPivot || o.leanPivot || [cx, bot], LN = lk != null ? MR(kvB(lk, Math.min(t, tm.a), 0), lp[0], lp[1]) : null; // H2-E036 pass B (opt-in): `lean` keys tilt it before the release; the fall goes on from there
      if (t < tm.a) { const Mh = o.hang ? MR(Math.sin((t * 2 * Math.PI) / (o.hang.period ?? 3) + (o.hang.phase ?? 0)) * (o.hang.deg ?? 0.6), (o.hang.pivot || [cx, top])[0], (o.hang.pivot || [cx, top])[1]) : MI; return { M: LN ? Mmul(Mh, LN) : Mh, dark: 0 }; }
      let lr = 0, M = MI;
      if (o.release) { const left = (o.release.side || "left") === "left", deg = o.release.deg ?? 7; lr = (left ? -1 : 1) * deg * EASE.in(clamp((t - tm.a) / Math.max(0.01, tm.L), 0, 1)); M = MR(lr, left ? bb[2] : bb[0], top); }
      const dy = p.dy ?? o.dy ?? (o.floor != null ? o.floor - bot : 300), dx = p.dx ?? o.dx ?? 0, r1 = p.rot ?? o.rot ?? lr, sc1 = p.scale ?? o.scale ?? 1, piv = p.pivot || o.pivot || [cx, bot];
      const u = clamp((t - tm.f0) / tm.d, 0, 1), g = u * u;
      let yy = dy * g; const xx = dx * g;
      const B = p.bounce ?? o.bounce ?? 10;
      if (t > tm.hit) { const b = t - tm.hit; yy -= B * Math.abs(Math.sin((b * Math.PI) / 0.16)) * Math.exp(-b * 7); }
      let dark = 0, F = MI;
      if (tm.T && t > tm.t0) {
        const ph = EASE.in(clamp((t - tm.t0) / tm.td, 0, 1)) * Math.PI / 2, k = tm.T.k ?? 0.24, sy = Math.cos(ph) - k * Math.sin(ph);
        F = MS(1 + 0.05 * (ph / (Math.PI / 2)), Math.abs(sy) < 0.004 ? 0.004 : sy, cx, bot); dark = clamp(-sy / k, 0, 1) * 0.78;
        if (t > tm.end) { const b = t - tm.end; yy -= B * 0.4 * Math.abs(Math.sin((b * Math.PI) / 0.12)) * Math.exp(-b * 9); }
      }
      M = Mmul(MT(xx, yy), Mmul(MR((r1 - lr) * g, piv[0], piv[1]), Mmul(MS(lerp(1, sc1, g), lerp(1, sc1, g), piv[0], piv[1]), Mmul(M, F))));
      if (LN) M = Mmul(M, LN);
      return { M, dark };
    }
    const dropImpact = (o) => Math.max(...dropPieces(o).map((p) => dropTimes(o, p).end));
    function padPoly(P, pad) { const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]); return P.map((p) => { const dx = p[0] - c[0], dy = p[1] - c[1], L = Math.hypot(dx, dy) || 1; return [p[0] + (dx / L) * pad, p[1] + (dy / L) * pad]; }); }
    function makeDrop(g, o) {
      const S = o._stage, E = { pcs: [], G: el("g", {}, g) }, pcs = dropPieces(o);
      const B = (S && S.back) || g;
      // behind: the gap where it hung (the twin / an offset copy / a dark colour), from `at`
      E.hole = el("g", { opacity: 0 }, B);
      const rev = o.reveal ? [o.reveal] : pcs.map((p) => padPoly(p.poly, o.pad ?? 3));
      const hd = rev.map(polyB).join(" ");
      if (o.reveal_plate && !o.patch && S) { const C = el("g", { "clip-path": clipB(E.hole, hd) }, E.hole); plateImgB(S, C, o.reveal_plate); }
      else if (o.patch && S) { const C = el("g", { "clip-path": clipB(E.hole, hd) }, E.hole), T = el("g", { transform: `translate(${q1(-o.patch[0])},${q1(-o.patch[1])})` }, C); plateImage(S, T, {}); }
      else el("path", { d: hd, fill: o.back || "#0d1015" }, E.hole);
      // the whole picture crossfades to the twin as the dust settles
      if (o.reveal_plate && o.settle !== false && S) { E.set = el("g", { opacity: 0 }, B); plateImgB(S, E.set, o.reveal_plate); }
      // the pieces: the plate cut by each outline, moved by its matrix
      for (const p of pcs) {
        const G = el("g", {}, E.G), C = el("g", { "clip-path": clipB(G, polyB(p.poly)) }, G);
        if (S) plateImage(S, C, {});
        const dk = el("path", { d: polyB(p.poly), fill: "#07090b", opacity: 0 }, G);
        E.pcs.push({ p, G, dk });
      }
      const FR = (o.front && S && S.front) || g; // debris / dust / cover: over everything for a front drop, else sorted with the piece
      if (o.cover && o.reveal_plate && S) { E.cov = el("g", { opacity: 0, "clip-path": clipB(FR, polyB(o.cover)) }, FR); plateImgB(S, E.cov, o.reveal_plate); }
      if (o.shadow && o.floor != null) E.sh = el("ellipse", { fill: "#000", opacity: 0 }, B);
      // debris + dust at the last impact (front: they fly over the crowd)
      const DG = el("g", {}, FR), r = rng(hash("e35bdeb" + (o.seed ?? 0)));
      E.deb = Array.from({ length: o.debris ?? 30 }, () => ({ e: el("path", { d: "M0,0", fill: r() < 0.5 ? "#15181b" : "#3a4046", stroke: INK, "stroke-width": 1.2, opacity: 0 }, DG), u: r(), v: r(), w: r(), q: r() }));
      if (o.dust !== false) { E.D1 = dustMakeB(DG, 34, (o.dust && o.dust.color) || "#a39d93"); E.D2 = dustMakeB(DG, 18, (o.dust && o.dust.color) || "#a39d93"); }
      // the shake at the impact (a collapse: allowed)
      if (o.shake !== false && S && S.shot && S.shot.stage) { const st = S.shot.stage, ti = dropImpact(o); st.fx = { ...(st.fx || {}) }; st.fx.shake = (st.fx.shake || []).concat([[ti, 0.9, o.shake ?? 14], [ti + 0.9, 1.2, (o.shake ?? 14) * 0.25]]); }
      return E;
    }
    function drawDrop(E, o, t, on0, S) {
      const on = o.until == null || t < o.until; void on0; // drawn before `at` too (it hangs there; ropes hang from its points): `at` = the release
      const a0 = Math.min(...dropPieces(o).map((p) => dropTimes(o, p).a)), ti = dropImpact(o);
      const st = o.settle === false ? null : { at: (o.settle && o.settle.at) ?? ti + 0.9, dur: (o.settle && o.settle.dur) ?? 1.4 }, su = st ? smooth(clamp((t - st.at) / st.dur, 0, 1)) : 0;
      E.hole.setAttribute("opacity", on && (t >= a0 || o.hole === "always") ? 1 : 0);
      if (E.set) E.set.setAttribute("opacity", on ? q3(su) : 0);
      if (E.cov) E.cov.setAttribute("opacity", on ? q3(su) : 0);
      E.G.setAttribute("opacity", on ? q3(1 - (E.set ? su : 0)) : 0);
      let lowY = -1e9, x0 = 1e9, x1 = -1e9;
      for (const P of E.pcs) {
        const { M, dark } = dropMatrix(o, P.p, t);
        P.G.setAttribute("transform", Mstr(M)); P.dk.setAttribute("opacity", q3(dark));
        for (const q of P.p.poly) { const m = Mpt(M, q); lowY = Math.max(lowY, m[1]); x0 = Math.min(x0, m[0]); x1 = Math.max(x1, m[0]); }
      }
      if (E.sh) { const bb = bboxB(E.pcs[0].p.poly), u = clamp((t - a0) / Math.max(0.1, ti - a0), 0, 1); E.sh.setAttribute("cx", q1((x0 + x1) / 2)); E.sh.setAttribute("cy", q1(o.floor)); E.sh.setAttribute("rx", q1((bb[2] - bb[0]) * (0.35 + 0.25 * u))); E.sh.setAttribute("ry", q1(18 + 30 * u)); E.sh.setAttribute("opacity", on && t >= a0 && t < ti + 0.2 ? q3(0.18 + 0.4 * u * u) : 0); }
      const fy = o.floor ?? lowY, sc = S ? scaleAt(S.plate, Math.min(1079, fy), (x0 + x1) / 2) : 1;
      E.deb.forEach((d) => {
        const tau = t - ti - d.q * 0.12; if (!on || tau < 0 || tau > 4) { d.e.setAttribute("opacity", 0); return; }
        const G = 2400, vx = (d.u - 0.5) * 900 * (0.4 + d.w), vy = -260 - 520 * d.v, x0d = lerp(x0, x1, d.u), land = fy + (d.w - 0.3) * 60;
        const tl = (-vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, land - fy))) / G; let x, y;
        if (tau < tl) { x = x0d + vx * tau; y = fy + vy * tau + 0.5 * G * tau * tau; } else { x = x0d + vx * tl + vx * 0.08 * (1 - Math.exp(-(tau - tl) * 5)); y = land; }
        const w = (6 + 16 * d.w) * Math.max(0.5, sc), h = w * (0.4 + 0.5 * d.v), rt = 500 * Math.min(tau, tl) * (d.w - 0.5);
        d.e.setAttribute("d", `M${q1(-w / 2)},${q1(-h / 2)} L${q1(w / 2)},${q1(-h / 3)} L${q1(w / 3)},${q1(h / 2)} L${q1(-w / 2)},${q1(h / 3)} Z`);
        d.e.setAttribute("transform", `translate(${q1(x)},${q1(y)}) rotate(${q1(rt)})`); d.e.setAttribute("opacity", q3(1 - clamp((tau - 3.2) / 0.8, 0, 1)));
      });
      if (E.D1) { const D = o.dust || {}, w = x1 - x0; const kd = (D.size ?? 1) * Math.max(0.5, Math.min(1.4, sc)); dustDrawB(E.D1, { x0: x0 - w * 0.05, x1: x1 + w * 0.05, y: fy, at: ti - 0.02, h: Math.max(60, w * 0.12), rise: 0.6, toward: 120, side: w * 0.12, grow: 1.7, hang: 2.6, alpha: 0.72, k: 0.95 * kd, seed: (o.seed ?? 0) + 1, ...D }, on ? t : -99); dustDrawB(E.D2, { x0: x0, x1: x1, y: fy, at: ti + 0.12, h: 40, rise: 0.8, toward: 280, side: w * 0.25, grow: 2, hang: 2.2, alpha: 0.5, k: 0.8 * kd, seed: (o.seed ?? 0) + 2, ...(D.wave || {}) }, on ? t : -99); }
    }
    OBJ.plate_drop = { make: (g, o) => makeDrop(g, o), draw: (E, o, t, on, S) => drawDrop(E, o, t, on, S || o._stage),
      impact: (o) => dropImpact(o),
      point(E, o, name, t) {
        const pcs = dropPieces(o); let nm = name, i = 0; const m = typeof name === "string" && /^p(\d+):(.+)$/.exec(name); if (m) { i = +m[1]; nm = m[2]; }
        const p = pcs[Math.min(i, pcs.length - 1)], bb = bboxB(p.poly), cx = (bb[0] + bb[2]) / 2;
        const loc = Array.isArray(nm) ? nm : { tl: [bb[0], bb[1]], tr: [bb[2], bb[1]], bl: [bb[0], bb[3]], br: [bb[2], bb[3]], top: [cx, bb[1]], bottom: [cx, bb[3]], centre: [cx, (bb[1] + bb[3]) / 2] }[nm] || [cx, bb[1]];
        return Mpt(dropMatrix(o, p, t).M, loc);
      } };

    // ================================================================ (1b) rope `style: "strap"` — an orange ratchet strap that frays and snaps
    // rope { style: "strap", from, to ([x, y] | { actor, hand } | { obj, pt }), w? (7), color? ("#e8742a"), sag? (default slight), ratchet?:
    //   u (0..1 along it, 0.25; false = none: the steel ratchet buckle), cut? (u of the fray / snap, 0.6), fray?: 0..1 | [[t, v]] (the band
    //   thins at the cut, loose fibres stick out), snap?: t (it parts at the cut: the upper end whips back up toward `from`, the lower end
    //   swings down from `to` — and follows `to` when that is a falling plate_drop point), whip?: [x, y] | { actor, hand } (the upper end
    //   lashes across that point first, 0.1 s: the hero's palm), lowerFor? (s the lower end stays after the snap, 0.9: it goes down with the
    //   load; a long value keeps it swinging from a fixed `to`) }
    function strapGeo(A, B, sag) { const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag]; return (u) => [(1 - u) * (1 - u) * A[0] + 2 * (1 - u) * u * mid[0] + u * u * B[0], (1 - u) * (1 - u) * A[1] + 2 * (1 - u) * u * mid[1] + u * u * B[1]]; }
    function makeStrap(g, o) {
      const G = el("g", { opacity: 0 }, g), col = o.color || "#e8742a", w = o.w || 7;
      const mk = () => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": w + 2.6, "stroke-linecap": "butt", "stroke-linejoin": "round" }, G), band: el("path", { fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "butt", "stroke-linejoin": "round" }, G), hi: el("path", { fill: "none", stroke: shadeHex(col, 1.32), "stroke-width": Math.max(1, w * 0.18), opacity: 0.8 }, G) });
      const E = { G, w, col, up: mk(), lo: mk(), thin: el("path", { fill: "none", stroke: col, "stroke-width": w * 0.4 }, G), fib: el("path", { fill: "none", stroke: shadeHex(col, 1.12), "stroke-width": 1.1, "stroke-linecap": "round" }, G) };
      if (o.ratchet !== false) { E.rat = el("g", {}, G); el("path", { d: "M-9,-6 L9,-6 L9,6 L-9,6 Z", fill: "#8d969d", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.rat); el("path", { d: "M-6,-6 L-2,-13 L8,-13 L9,-6", fill: "#6c747b", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.rat); el("path", { d: "M-7,0 L7,0", stroke: "#c7ced3", "stroke-width": 1.4 }, E.rat); }
      return E;
    }
    function drawStrap(E, o, t, on, S) {
      if (!on) { E.G.setAttribute("opacity", 0); return; }
      const A = ptB(S, o.from, t) || [0, 0], B = ptB(S, o.to, t) || A, L = Math.hypot(B[0] - A[0], B[1] - A[1]), sag = o.sag ?? L * 0.03, f = strapGeo(A, B, sag), cu = o.cut ?? 0.6, fr = clamp(kvB(o.fray, t, 0), 0, 1), w = E.w;
      const line = (u0, u1, n = 14) => { let d = ""; for (let i = 0; i <= n; i++) { const p = f(lerp(u0, u1, i / n)); d += (i ? " L" : "M") + P2b(p); } return d; };
      const setP = (P, d) => { P.ink.setAttribute("d", d); P.band.setAttribute("d", d); P.hi.setAttribute("d", d); };
      const z = 0.025 + 0.02 * fr; // half-length of the fray zone (u)
      const snapT = o.snap, snapped = snapT != null && t >= snapT;
      if (!snapped) {
        setP(E.up, line(0, cu - (fr > 0 ? z : 0))); setP(E.lo, line(cu + (fr > 0 ? z : 0), 1));
        for (const k of ["ink", "band", "hi"]) E.lo[k].setAttribute("opacity", 1);
        if (fr > 0) {
          E.thin.setAttribute("d", line(cu - z, cu + z, 4)); E.thin.setAttribute("stroke-width", q2(w * (1 - 0.8 * fr))); E.thin.setAttribute("opacity", 1);
          const r = rng(hash("e35bf" + (o.seed ?? 0))); let d = ""; const n = Math.round(4 + 8 * fr);
          for (let i = 0; i < n; i++) { const u = cu + (r() - 0.5) * 2 * z, p = f(u), q = f(Math.min(1, u + 0.01)), tx = q[0] - p[0], ty = q[1] - p[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, s = r() < 0.5 ? -1 : 1, len = (w * 0.5 + 3 + r() * 7) * (0.4 + fr); d += `M${P2b([p[0] + nx * s * w * 0.2, p[1] + ny * s * w * 0.2])} L${P2b([p[0] + nx * s * len + tx / tl * (r() - 0.5) * 6, p[1] + ny * s * len + ty / tl * (r() - 0.5) * 6])} `; }
          E.fib.setAttribute("d", d); E.fib.setAttribute("opacity", 1);
        } else { E.thin.setAttribute("opacity", 0); E.fib.setAttribute("opacity", 0); }
      } else {
        E.thin.setAttribute("opacity", 0);
        const tau = t - snapT, C0 = f(cu), W = o.whip ? ptB(S, o.whip, t) : null, Lu = Math.hypot(C0[0] - A[0], C0[1] - A[1]);
        // upper end: (whip) → recoil up toward the anchor, curling and swinging, settling as a short hanging tail
        let C, curl;
        if (W && tau < 0.1) { const k = EASE.out(tau / 0.1); C = [lerp(C0[0], W[0], k), lerp(C0[1], W[1], k)]; curl = 0.25 * k; }
        else {
          const b = Math.max(0, tau - (W ? 0.1 : 0)), S0 = W || C0, len = Lu * (0.32 + 0.68 * Math.exp(-b * 7)) , a0 = Math.atan2(S0[1] - A[1], S0[0] - A[0]), aH = Math.PI / 2;
          const ang = aH + (a0 - aH) * Math.exp(-b * 2.2) * Math.cos(b * 9);
          C = [A[0] + Math.cos(ang) * len, A[1] + Math.sin(ang) * len]; curl = 0.35 * Math.exp(-b * 3) * Math.sin(b * 14);
        }
        const mx = (A[0] + C[0]) / 2, my = (A[1] + C[1]) / 2, nx = -(C[1] - A[1]), ny = C[0] - A[0];
        setP(E.up, `M${P2b(A)} Q${P2b([mx + nx * curl, my + ny * curl])} ${P2b(C)}`);
        // lower end: hangs from `to` and swings down (pendulum, damped)
        const Ll = Math.hypot(B[0] - C0[0], B[1] - C0[1]), b0 = Math.atan2(C0[1] - B[1], C0[0] - B[0]), bH = Math.PI / 2, angL = bH + (b0 - bH) * Math.exp(-tau * 2.6) * Math.cos(tau * 6.5);
        const D = [B[0] + Math.cos(angL) * Ll, B[1] + Math.sin(angL) * Ll];
        setP(E.lo, `M${P2b(D)} Q${P2b([(D[0] + B[0]) / 2 + 6 * Math.sin(tau * 7), (D[1] + B[1]) / 2])} ${P2b(B)}`);
        const lf = o.lowerFor ?? 0.9, la = q3(clamp(1 - (tau - lf) / 0.25, 0, 1)); for (const k of ["ink", "band", "hi"]) E.lo[k].setAttribute("opacity", la); // the lower end goes down with the load (under the wreck / out of frame)
        const r = rng(hash("e35bf" + (o.seed ?? 0))); let d = ""; for (const P of [C, D]) for (let i = 0; i < 6; i++) d += `M${P2b(P)} l${q1((r() - 0.5) * 14)},${q1((r() - 0.2) * 12)} `; E.fib.setAttribute("d", d); E.fib.setAttribute("opacity", 1);
      }
      if (E.rat) { const u = o.ratchet ?? 0.25, p = f(u), q = f(Math.min(1, u + 0.02)), ang = Math.atan2(q[1] - p[1], q[0] - p[0]) / D2R, vis = !snapped || u < cu; let P = p; if (snapped && u < cu) { const tau = t - snapT, k = Math.exp(-tau * 7); P = [lerp(A[0], p[0], 0.32 + 0.68 * k), lerp(A[1], p[1], 0.32 + 0.68 * k)]; } E.rat.setAttribute("transform", `translate(${P2b(P)}) rotate(${q1(ang - 90)}) scale(${q2(w / 7)})`); E.rat.setAttribute("opacity", vis ? 1 : 0); }
      E.G.setAttribute("opacity", 1);
    }
    if (OBJ.rope) { const r0 = OBJ.rope; OBJ.rope = { ...r0, make: (g, o, id) => (o.style === "strap" ? { _strap: makeStrap(g, o) } : r0.make(g, o, id)), draw: (E, o, t, on, S) => (E && E._strap ? drawStrap(E._strap, o, t, on, S || o._stage) : r0.draw(E, o, t, on, S)) }; }

    // ================================================================ (2) MULLIONS — window mullions + warm reflections sliding past (a turning floor)
    // { type: "mullions", region?: [[x, y], …] (only inside: a hall's glass wall; default the whole frame), gap? (px between mullions, 260),
    //   w? (px, 26), color? ("#161c22"), edge? ("#55636e": the lit side), speed? (px/s; + = they slide right, −70), bars?: true (false = the
    //   reflections only), refl?: true | false | { n? (5 per gap), color? ("#ffcf8a"), alpha? (0.13) }, stop?: { at, dur? (2.6), shudder?
    //   (px, 7) } (eases to a dead stop with a shudder), start?: { at, dur? (2) } (eases up from standing still), tilt? (deg), alpha?, y0? /
    //   y1? (the bars' span, default the frame / region) } — behind the actors. Pair the slide with a slow camera pan the OTHER way.
    function mulOff(o, t) {
      const v = o.speed ?? -70, S0 = o.start, St = o.stop, pts = [];
      if (S0) pts.push([S0.at ?? 0, 0], [(S0.at ?? 0) + (S0.dur ?? 2), 1]);
      if (St) pts.push([St.at ?? 0, 1], [(St.at ?? 0) + (St.dur ?? 2.6), 0]);
      let x = v * t, y = 0;
      if (pts.length) {
        pts.sort((p, q) => p[0] - q[0]);
        const kAt = (q) => { if (q <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (q <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (q - pts[i - 1][0]) / Math.max(1e-6, pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
        const xs = [0, ...pts.map((p) => p[0]).filter((q) => q > 0 && q < t), Math.max(0, t)]; x = 0;
        for (let i = 1; i < xs.length; i++) x += v * (xs[i] - xs[i - 1]) * (kAt(xs[i - 1]) + kAt(xs[i])) / 2;
      }
      if (St && t > (St.at ?? 0) + (St.dur ?? 2.6) * 0.7) { const b = t - ((St.at ?? 0) + (St.dur ?? 2.6) * 0.7), A = St.shudder ?? 7; x += A * Math.exp(-b * 3.2) * Math.sin(b * 2 * Math.PI * 6.5); y = A * 0.35 * Math.exp(-b * 3.2) * Math.sin(b * 2 * Math.PI * 9.1); }
      return [x, y];
    }
    function makeMullions(g, o) {
      const E = { G: el("g", {}, g) }; const R = o.region ? el("g", { "clip-path": clipB(E.G, polyB(o.region)) }, E.G) : E.G;
      const bb = o.region ? bboxB(o.region) : [0, 0, 1920, 1080]; E.bb = bb;
      E.gap = o.gap ?? 260; E.n = Math.ceil((bb[2] - bb[0]) / E.gap) + 3;
      const rf = o.refl === false ? null : o.refl === true || o.refl == null ? {} : o.refl;
      if (rf) { const gid = idB("rg"), gr = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: 1, y2: 0 }, el("defs", {}, R)), c = rf.color || "#ffcf8a"; el("stop", { offset: 0, "stop-color": c, "stop-opacity": 0 }, gr); el("stop", { offset: 0.5, "stop-color": c, "stop-opacity": 1 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, gr);
        const r = rng(hash("e35bm" + (o.seed ?? 0))), k = rf.n ?? 2; E.rf = Array.from({ length: E.n * k }, (_, i) => ({ e: el("path", { d: "M0,0", fill: `url(#${gid})`, opacity: 0 }, R), u: (Math.floor(i / k) + r()) , w: 18 + r() * 60, a: (rf.alpha ?? 0.13) * (0.5 + r()), sk: 30 + r() * 80, y0: r() * 0.3, y1: 0.7 + r() * 0.3 })); }
      if (o.bars !== false) { E.bars = Array.from({ length: E.n }, () => ({ b: el("path", { d: "M0,0", fill: o.color || "#161c22", stroke: INK, "stroke-width": 1.4 }, R), h: el("path", { d: "M0,0", fill: "none", stroke: o.edge || "#55636e", "stroke-width": 2 }, R) })); }
      E.tilt = Math.tan((o.tilt || 0) * D2R);
      return E;
    }
    function drawMullions(E, o, t, on) {
      E.G.setAttribute("opacity", on ? o.alpha ?? 1 : 0); if (!on) return;
      const [ox, oy] = mulOff(o, t), bb = E.bb, y0 = o.y0 ?? bb[1] - 20, y1 = o.y1 ?? bb[3] + 20, gp = E.gap, w = o.w ?? 26, span = E.n * gp, H = y1 - y0, tl = E.tilt * H;
      const wrap = (x) => bb[0] - gp + ((((x - (bb[0] - gp)) % span) + span) % span);
      if (E.bars) E.bars.forEach((B, i) => { const x = wrap(bb[0] + i * gp + ox); B.b.setAttribute("d", polyB([[x - w / 2 + tl, y0 + oy], [x + w / 2 + tl, y0 + oy], [x + w / 2, y1 + oy], [x - w / 2, y1 + oy]])); B.h.setAttribute("d", `M${P2b([x + w / 2 - 2 + tl, y0 + oy])} L${P2b([x + w / 2 - 2, y1 + oy])}`); });
      if (E.rf) E.rf.forEach((R) => { const x = wrap(bb[0] + R.u * gp + ox * 0.85), ya = y0 + H * R.y0 + oy, yb = y0 + H * R.y1 + oy; R.e.setAttribute("d", polyB([[x, ya], [x + R.w, ya], [x + R.w - R.sk, yb], [x - R.sk, yb]])); R.e.setAttribute("opacity", q3(R.a)); });
    }
    OBJ.mullions = { make: (g, o) => makeMullions(g, o), draw: (E, o, t, on) => drawMullions(E, o, t, on) };

    // ---- (2b) plate_fade `flicker: [[t0, t1], …]` (+ `flickerRate`? 9 Hz, `seed`?): inside each window the faded picture stutters on and off
    //   (lights failing / coming back); outside the windows the fade runs as written.
    if (OBJ.plate_fade) { const f0 = OBJ.plate_fade; OBJ.plate_fade = { ...f0, draw: (E, o, t, on, S) => { f0.draw(E, o, t, on, S); if (!o.flicker || !on || !E || !E.img) return; const w = o.flicker.find(([a, b]) => t >= a && t < b); if (!w) return; const n = Math.floor((t - w[0]) * (o.flickerRate ?? 9)), lit = noiseB(n, o.seed ?? 3) > 0.45; if (lit && E.st) { E.st[0].setAttribute("stop-color", "#fff"); E.st[1].setAttribute("offset", 1); E.st[2].setAttribute("offset", 1); } E.img.setAttribute("opacity", lit ? 1 : 0); (E.fg || []).forEach((im) => im.setAttribute("opacity", lit ? 1 : 0)); } }; }

    // ================================================================ (3) DOOR_RACK — a tall wheeled steel shelf rack (the plate's wall rack, pulled across doors)
    // { type: "door_rack", x, y (the floor under the middle of its FRONT: the castors), w (px, front posts outside), h (px, castor top →
    //   top shelf), shelves? (4), depth? (0.16 of w: the back posts seen offset right), depthY? (0.25: and up by that share of it), color?
    //   ("#a3adb4"), lay?: "upright" | "side" (on its side: a long low bar), moves?: [{ at, dur, to: [x, y], ease? }] (pulled off the wall and
    //   rolled across: it rocks on its castors while it rolls), bend?: 0..1 | [[t, v]] (the middle bows toward the camera; > 0.6 the shelves
    //   crease), skid?: [[t, px]] (slides toward the camera, down-screen, eased: "a hand's width" ≈ 20 px), dx?: [[t, px]] (sideways), shake?:
    //   [[t, dur, amp]] (a door hit: it rattles), z? (default its floor y) } — sorted with the actors at its castors. Matches the kitchen_doors
    //   wall rack (solid steel shelves with a front lip, round posts, four castors): plates kitchen_doors_norack_* have it removed.
    const rackAt = (o, t) => { let x = o.x, y = o.y, mv = 0; for (const m of o.moves || []) { if (t < m.at) break; const u = EASE[m.ease || "inOut"](clamp((t - m.at) / Math.max(0.01, m.dur ?? 1.5), 0, 1)); if (u < 1 && u > 0) mv = Math.sin(u * Math.PI); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; } return [x, y, mv]; };
    function makeRack(g, o) {
      const G = el("g", {}, g), col = o.color || "#a3adb4", E = { G, col };
      const P = (fill, sw, ex) => el("path", { d: "M0,0", fill: fill || "none", stroke: fill === null ? "none" : INK, "stroke-width": sw, "stroke-linejoin": "round", "stroke-linecap": "round", ...(ex || {}) }, G);
      E.bpost = P(shadeHex(col, 0.72), 2); E.top = P(shadeHex(col, 1.12), 1.8); E.lip = P(col, 2.4); E.lipHi = el("path", { d: "M0,0", fill: "none", stroke: shadeHex(col, 1.3), "stroke-width": 1.4 }, G);
      E.crease = el("path", { d: "M0,0", fill: "none", stroke: shadeHex(col, 1.4), "stroke-width": 1.6, "stroke-linecap": "round" }, G);
      E.post = P(col, 2.4); E.postHi = el("path", { d: "M0,0", fill: "none", stroke: shadeHex(col, 1.3), "stroke-width": 1.6 }, G);
      E.wh = P("#2a2e32", 1.6); E.hub = el("path", { d: "M0,0", fill: "#8a9298" }, G);
      return E;
    }
    function drawRack(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); o._z = o.z ?? rackAt(o, t)[1]; if (!on) return;
      const side = o.lay === "side", W = side ? o.h : o.w, Hh = side ? o.w : o.h, n = o.shelves ?? 4, dd = (o.depth ?? 0.16) * o.w, dy = -dd * (o.depthY ?? 0.25), bend = clamp(kvB(o.bend, t, 0), 0, 1);
      let jx = 0, jy = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; jx += Math.sin((t - a) * 63) * (amp ?? 3) * k; jy += Math.cos((t - a) * 47) * (amp ?? 3) * 0.35 * k; }
      const [mx0, my0, mv] = rackAt(o, t), rock = mv * Math.sin(t * 9) * 1.6;
      const sk = kvB(o.skid, t, 0), sx = kvB(o.dx, t, 0), x = mx0 + sx + jx, yb = my0 + sk + jy, s = 1 + sk / 900, wr = 0.03 * Hh * s, x0 = x - (W / 2) * s, x1 = x + (W / 2) * s, top = yb - wr * 2.2 - Hh * s, bot = yb - wr * 2.2;
      const B = bend * Hh * 0.075 * s, kink = bend > 0.6 ? (bend - 0.6) / 0.4 : 0, lh = Math.max(6, 0.05 * Hh * s), pw = Math.max(5, 0.045 * W * s);
      const shelfY = (i) => lerp(bot - lh * 0.3, top, i / Math.max(1, n - 1));
      const mid = (x0 + x1) / 2, bowAt = (u, k) => B * k * 4 * u * (1 - u) + kink * 6 * s * k * Math.max(0, 1 - Math.abs(u - 0.5) * 4);
      const edge = (yy, k, off) => { let d = ""; for (let j = 0; j <= 16; j++) { const u = j / 16; d += (j ? " L" : "M") + P2b([lerp(x0, x1, u), yy + off + bowAt(u, k)]); } return d; };
      const edgeR = (yy, k, off) => { let d = ""; for (let j = 16; j >= 0; j--) { const u = j / 16; d += " L" + P2b([lerp(x0, x1, u), yy + off + bowAt(u, k)]); } return d; };
      let dl = "", dt = "", dh = "";
      for (let i = 0; i < n; i++) { const yy = shelfY(i), k = 0.55 + 0.45 * Math.sin((Math.PI * (i + 0.5)) / n);
        dt += `M${P2b([x0, yy])} L${P2b([x0 + dd * s, yy + dy * s])} L${P2b([x1 + dd * s, yy + dy * s])} L${P2b([x1, yy])} Z `;
        dl += edge(yy, k, 0) + edgeR(yy, k, lh).replace(/^ L/, " L") + " Z "; dh += edge(yy, k, 1.5) + " "; }
      const backP = (xx) => `M${P2b([xx + dd * s - pw * 0.4, top + dy * s])} L${P2b([xx + dd * s + pw * 0.4, top + dy * s])} L${P2b([xx + dd * s + pw * 0.4, yb - wr * 1.4 + dy * s])} L${P2b([xx + dd * s - pw * 0.4, yb - wr * 1.4 + dy * s])} Z `;
      const frontP = (xx) => `M${P2b([xx - pw / 2, top - 2])} L${P2b([xx + pw / 2, top - 2])} L${P2b([xx + pw / 2, yb - wr * 1.4])} L${P2b([xx - pw / 2, yb - wr * 1.4])} Z `;
      const cr = kink > 0 ? [1, 2].map((i) => `M${P2b([mid - 10 * s, shelfY(i) + B])} l${q1(10 * s)},${q1(8 * s * kink)} l${q1(10 * s)},${q1(-8 * s * kink)}`).join(" ") : "";
      let wh = "", hb = ""; for (const [xx, yy] of [[x0, yb], [x1, yb], [x0 + dd * s, yb + dy * s * 0.6], [x1 + dd * s, yb + dy * s * 0.6]]) { wh += circB(xx, yy - wr, wr); hb += circB(xx, yy - wr, wr * 0.35); }
      E.G.setAttribute("transform", (side ? `rotate(90 ${q1(x)} ${q1((top + yb) / 2)}) ` : "") + (rock ? `rotate(${q2(rock)} ${q1(x)} ${q1(yb)})` : ""));
      E.bpost.setAttribute("d", backP(x0) + backP(x1)); E.top.setAttribute("d", dt); E.lip.setAttribute("d", dl); E.lipHi.setAttribute("d", dh); E.crease.setAttribute("d", cr || "M0,0");
      E.post.setAttribute("d", frontP(x0) + frontP(x1)); E.postHi.setAttribute("d", `M${P2b([x0 - pw * 0.15, top + 4])} L${P2b([x0 - pw * 0.15, bot])} M${P2b([x1 - pw * 0.15, top + 4])} L${P2b([x1 - pw * 0.15, bot])}`); E.wh.setAttribute("d", wh); E.hub.setAttribute("d", hb);
    }
    OBJ.door_rack = { make: (g, o) => makeRack(g, o), draw: (E, o, t, on) => drawRack(E, o, t, on) };

    // ================================================================ (3b) PORTHOLE — grey faces at a round door window, the glass cracking
    // { type: "porthole", x, y, r (the GLASS circle on the plate, px), faces?: [{ at?, until?, dx? / dy? (× r from the centre), s? (× r,
    //   head size 0.55), palm?: true, press?: [[t0, t1]] (squashed on the glass) }], actors?: ["<key>", …] (W01 actors standing behind the
    //   door: drawn only inside the glass circle — give them z below the porthole's), tint? (0.28: the glass over them), crack?: { at, dur?
    //   (0.45), x?, y? (the hit point, default just above the middle), len? (1.6 r) }, bang?: [[t, dur, amp]] (the door shakes: give its
    //   hinge the same `shake`), z? (default y + 6 r ≈ the door's floor) } — sorted with the actors; the painted ring stays.
    function makePort(g, o) {
      const E = { G: el("g", {}, g) }, C = el("g", { "clip-path": clipB(E.G, circB(o.x, o.y, o.r)) }, E.G);
      const r = rng(hash("e35bp" + (o.seed ?? 0)));
      E.F = (o.faces || []).map(() => { const G = el("g", { opacity: 0 }, C); const hd = el("path", { d: circB(0, 0, 10), fill: "#9aa596", stroke: INK, "stroke-width": 2.2 }, G); el("path", { d: circB(-3.5, -1, 1.5) + circB(3.5, -1, 1.5), fill: INK }, G); el("path", { d: "M-3.2,5 L3.2,5", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, G); const palm = el("path", { d: ellB(13, -4, 4.5, 6), fill: "#9aa596", stroke: INK, "stroke-width": 1.8 }, G); return { G, hd, palm, ph: r() * 6 }; });
      E.tint = el("path", { d: circB(o.x, o.y, o.r), fill: "#1b2a33", opacity: 0 }, C);
      E.sheen = el("path", { d: `M${P2b([o.x - o.r * 0.55, o.y - o.r * 0.25])} Q${P2b([o.x - o.r * 0.4, o.y - o.r * 0.7])} ${P2b([o.x + o.r * 0.05, o.y - o.r * 0.78])}`, fill: "none", stroke: "#ffffff", "stroke-width": Math.max(2, o.r * 0.1), "stroke-linecap": "round", opacity: 0.32 }, C);
      if (o.crack && OBJ.glass_crack) { const K = o.crack, cg = el("g", {}, C); E.ck = { o: { type: "glass_crack", x: K.x ?? o.x + o.r * 0.1, y: K.y ?? o.y - o.r * 0.2, len: K.len ?? o.r * 1.6, seed: K.seed ?? 4, w: K.w, grow: [[K.at ?? 0, 0], [(K.at ?? 0) + (K.dur ?? 0.45), 1]] } }; E.ck.E = OBJ.glass_crack.make(cg, E.ck.o); }
      return E;
    }
    function drawPort(E, o, t, on, S) {
      let jx = 0; for (const [a, d, amp] of o.bang || []) if (t >= a && t < a + d) jx += Math.sin((t - a) * 58) * (amp ?? 2) * (1 - (t - a) / d);
      E.G.setAttribute("opacity", on ? 1 : 0); E.G.setAttribute("transform", jx ? `translate(${q2(jx)},0)` : ""); o._z = o.z ?? o.y + 6 * o.r;
      (o.faces || []).forEach((f, i) => {
        const F = E.F[i], vis = on && t >= (f.at ?? -1e9) && t < (f.until ?? 1e9), pr = (f.press || []).some(([a, b]) => t >= a && t < b), hs = (o.r * (f.s ?? 0.55)) / 10;
        const x = o.x + (f.dx ?? 0) * o.r + Math.sin(t * 1.3 + F.ph) * o.r * 0.03, y = o.y + (f.dy ?? 0.1) * o.r + Math.sin(t * 1.7 + F.ph) * o.r * 0.04;
        F.G.setAttribute("opacity", vis ? 1 : 0); F.G.setAttribute("transform", `translate(${q1(x)},${q1(y)}) scale(${q3(hs * (pr ? 1.1 : 1))},${q3(hs * (pr ? 0.94 : 1))})`); F.palm.setAttribute("opacity", f.palm === false ? 0 : 1);
      });
      E.tint.setAttribute("opacity", (o.actors || []).length || (o.faces || []).length ? q3(o.tint ?? 0.28) : 0);
      if (E.ck) OBJ.glass_crack.draw(E.ck.E, E.ck.o, t, on && t >= (o.crack.at ?? 0), S);
      // the W01 actors behind the door: seen only inside the glass (the clip in each figure's own units, like the wall kit)
      for (const k of o.actors || []) {
        const A = S && S.actors[k]; if (!A || !A.F || !A.cur) continue; const F = A.F, c = A.cur;
        if (!F._e35p) { const id = idB("pc"); F._e35p = el("path", {}, el("clipPath", { id }, el("defs", {}, S.svg))); F._e35pId = id; }
        const s = (c.rideS || c.sNow || 1) * (A.spec.height || 1), fc = c.face === -1 ? -1 : 1, rr = o.r / s;
        F._e35p.setAttribute("d", circB((o.x + jx - c.x) / (fc * s), (o.y - c.y) / s, rr));
        F.g.setAttribute("clip-path", `url(#${F._e35pId})`);
      }
    }
    OBJ.porthole = { make: (g, o) => makePort(g, o), draw: (E, o, t, on, S) => drawPort(E, o, t, on, S || o._stage) };

    // ================================================================ (4) FOOD_LIFT — the dumbwaiter: its hatch door, the car, a folded rider
    // Painted hatch (the car painted inside): { type: "food_lift", id, hatch: [x0, y0, x1, y1] (the opening), car?: [[t, dy]] (px the
    //   painted car is moved, + = down: it leaves through the floor / arrives from above — cut from the plate, the shaft dark behind),
    //   door?: [[t, 0..1]] (1 = up as painted, 0 = shut) + strip: [x0, y0, x1, y1] (the painted door's bottom edge showing at the top of
    //   the opening — the moving door is that strip with the panel above it stretched from its top rows), shaft? ("#121619") }.
    // Code car (a cutaway): { x, y: number | [[t, y]] (the car's floor, its middle), w, h (px), cable?: y (top of the cable), color? }.
    // Both: bell?: { x, y, rings: [t…] | [[t0, t1]], box?: [x0, y0, x1, y1] (the painted bell, jiggled) }, button?: { x, y, r? (7), on:
    //   [[t0, t1]] | t (lit from t) , color? ("#ff6a3a") }, squeal?: [[t0, t1]] (the car judders), z? (sorted: default the hatch's bottom
    //   + 1 m). Riders: actor `ride: "<id>"`, `seat: "in"` (folded: pose `hug_knees`, sized into the car; `fit`? on the object = × size)
    //   — cut to the opening, the door shuts over them. gripPt / point "button"; points "bell", "car".
    function liftCarDy(o, t) { let dy = kvB(o.car, t, 0), dx = 0; if (inRanges(o.squeal, t)) { dx = Math.sin(t * 71) * 1.4; dy += Math.cos(t * 53) * 1.1; } return [dx, dy]; }
    function liftCodeY(o, t) { return kvB(o.y, t, 0); }
    function liftBox(o, t) { // the car's box now: [x0, y0, x1, y1]
      const [dx, dy] = liftCarDy(o, t);
      if (o.hatch) { const h = o.hatch; return [h[0] + dx, h[1] + dy, h[2] + dx, h[3] + dy]; }
      const y = liftCodeY(o, t) + dy; return [o.x - o.w / 2 + dx, y - o.h, o.x + o.w / 2 + dx, y];
    }
    function makeLift(g, o) {
      const S = o._stage, E = { G: el("g", {}, g), back: el("g", {}, null) };
      if (o.hatch) {
        const h = o.hatch, hd = polyB([[h[0], h[1]], [h[2], h[1]], [h[2], h[3]], [h[0], h[3]]]);
        const cy0 = o.strip ? o.strip[3] : h[1], hc = polyB([[h[0], cy0], [h[2], cy0], [h[2], h[3]], [h[0], h[3]]]);
        E.carG = el("g", { "clip-path": clipB(E.back, hc), opacity: 0 }, E.back);
        el("path", { d: hc, fill: o.shaft || "#121619" }, E.carG);
        // guide rails + the cable in the empty shaft
        el("path", { d: `M${q1(h[0] + 6)},${q1(h[1] - 400)} L${q1(h[0] + 6)},${q1(h[3] + 400)} M${q1(h[2] - 6)},${q1(h[1] - 400)} L${q1(h[2] - 6)},${q1(h[3] + 400)}`, stroke: "#3a4248", "stroke-width": 3 }, E.carG);
        E.car = el("g", {}, E.carG); const C = el("g", { "clip-path": clipB(E.car, hc) }, E.car); if (S) plateImage(S, C, {});
        E.cable = el("path", { d: "M0,0", stroke: "#8a9298", "stroke-width": 2 }, E.carG);
        if (o.door) { const s = o.strip || [h[0], h[1], h[2], h[1] + (h[3] - h[1]) * 0.12]; E.doorG = el("g", { "clip-path": clipB(E.G, hd) }, E.G); E.pr = o.panelRows ? o.panelRows[0] : s[3] - 7; E.panel = el("g", {}, E.doorG); const pc = el("g", { "clip-path": clipB(E.panel, polyB([[s[0], E.pr], [s[2], E.pr], [s[2], E.pr + 3], [s[0], E.pr + 3]])) }, E.panel); if (S) plateImage(S, pc, {}); E.strip = el("g", {}, E.doorG); const sc = el("g", { "clip-path": clipB(E.strip, polyB([[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]])) }, E.strip); if (S) plateImage(S, sc, {}); E.s = s; }
      } else {
        const col = o.color || "#9aa3a9"; E.car = el("g", {}, E.back);
        E.cable = el("path", { d: "M0,0", stroke: "#2b3035", "stroke-width": 2.4 }, E.back);
        E.body = el("path", { d: "M0,0", fill: col, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.car);
        E.inner = el("path", { d: "M0,0", fill: shadeHex(col, 0.55), stroke: INK, "stroke-width": 1.2 }, E.car);
        E.hl = el("path", { d: "M0,0", fill: "none", stroke: shadeHex(col, 1.3), "stroke-width": 1.6 }, E.car);
      }
      const FR = E.G;
      if (o.bell) { const b = o.bell; if (b.box && S) { E.bellG = el("g", {}, FR); const C = el("g", { "clip-path": clipB(E.bellG, polyB([[b.box[0], b.box[1]], [b.box[2], b.box[1]], [b.box[2], b.box[3]], [b.box[0], b.box[3]]])) }, E.bellG); plateImage(S, C, {}); } E.bellR = OBJ.ringwaves.make(el("g", {}, FR), { color: "#fff3c4" }); }
      if (o.button) { const b = o.button; E.btn = el("g", { opacity: 0 }, FR); const id = idB("bg"), gr = el("radialGradient", { id }, el("defs", {}, E.btn)); el("stop", { offset: 0, "stop-color": b.color || "#ff6a3a", "stop-opacity": 0.85 }, gr); el("stop", { offset: 1, "stop-color": b.color || "#ff6a3a", "stop-opacity": 0 }, gr); el("circle", { cx: b.x, cy: b.y, r: (b.r ?? 7) * 4, fill: `url(#${id})` }, E.btn); el("circle", { cx: b.x, cy: b.y, r: b.r ?? 7, fill: shadeHex(b.color || "#ff6a3a", 1.25), stroke: INK, "stroke-width": 1.2 }, E.btn); }
      return E;
    }
    function drawLift(E, o, t, on, S) {
      const h = o.hatch; o._z = o.z ?? (h ? h[3] + 220 : liftCodeY(o, 0) + 40);
      E.G.setAttribute("opacity", on ? 1 : 0); E.back.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const bx = liftBox(o, t);
      if (h) {
        const moved = Math.abs(bx[1] - h[1]) > 0.4 || Math.abs(bx[0] - h[0]) > 0.4;
        E.carG.setAttribute("opacity", moved ? 1 : 0); E.car.setAttribute("transform", `translate(${q1(bx[0] - h[0])},${q1(bx[1] - h[1])})`);
        E.cable.setAttribute("d", `M${q1((h[0] + h[2]) / 2)},${q1(h[1] - 400)} L${q1((bx[0] + bx[2]) / 2)},${q1(bx[1])}`);
        if (E.doorG) { const v = clamp(kvB(o.door, t, 1), 0, 1), s = E.s, Hh = h[3] - s[3], off = (1 - v) * Hh, top = h[1], sb = s[3] + off; // the strip rides down; the panel above it fills from the opening's top to the strip
          E.strip.setAttribute("transform", `translate(0,${q1(off)})`); const ph = Math.max(0.01, s[1] + off - top);
          E.panel.setAttribute("transform", `translate(0,${q1(top)}) scale(1,${q3(ph / 3)}) translate(0,${q1(-E.pr)})`); E.panel.setAttribute("opacity", off > 0.5 ? 1 : 0); E.strip.setAttribute("opacity", off > 0.5 ? 1 : 0); void sb; }
      } else {
        const [x0, y0, x1, y1] = bx, ww = x1 - x0, hh = y1 - y0, lip = Math.min(ww, hh) * 0.08;
        E.body.setAttribute("d", polyB([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])); E.inner.setAttribute("d", polyB([[x0 + lip, y0 + lip], [x1 - lip, y0 + lip], [x1 - lip, y1 - lip], [x0 + lip, y1 - lip]])); E.hl.setAttribute("d", `M${P2b([x0 + 2, y0 + 2])} L${P2b([x1 - 2, y0 + 2])}`);
        E.cable.setAttribute("d", `M${q1((x0 + x1) / 2)},${q1(o.cable ?? y0 - 600)} L${q1((x0 + x1) / 2)},${q1(y0)}`);
      }
      if (E.bellR) { const b = o.bell, rs = b.rings || [], ring = rs.some((r) => (Array.isArray(r) ? t >= r[0] && t < r[1] : t >= r && t < r + 0.7)); OBJ.ringwaves.draw(E.bellR, { x: b.x, y: b.y, scale: b.scale ?? 0.8 }, t, ring); if (E.bellG) E.bellG.setAttribute("transform", ring ? `rotate(${q2(Math.sin(t * 46) * 5)} ${q1(b.x)} ${q1(b.box ? b.box[1] : b.y - 20)})` : ""); }
      if (E.btn) { const b = o.button, lit = typeof b.on === "number" ? t >= b.on : inRanges(b.on, t); E.btn.setAttribute("opacity", lit ? 1 : 0); }
      // riders: cut to the opening (the wall round the hatch hides the rest)
      if (h && S) for (const A of S.list || []) {
        if (A.ride !== o.id || !A.F || !A.cur || !Number.isFinite(A.cur.x)) continue; const F = A.F, c = A.cur;
        if (!F._e35l) { const id = idB("lc"); F._e35l = el("path", {}, el("clipPath", { id }, el("defs", {}, S.svg))); F._e35lId = id; }
        const s = (c.rideS || c.sNow || 1) * (A.spec.height || 1), fc = c.face === -1 ? -1 : 1, P = [[h[0], h[1]], [h[2], h[1]], [h[2], h[3]], [h[0], h[3]]];
        F._e35l.setAttribute("d", "M" + P.map(([x, y]) => `${q2((x - c.x) / (fc * s))},${q2((y - c.y) / s)}`).join(" L") + " Z"); F.g.setAttribute("clip-path", `url(#${F._e35lId})`);
      }
    }
    OBJ.food_lift = { make: (g, o) => makeLift(g, o), draw: (E, o, t, on, S) => drawLift(E, o, t, on, S || o._stage),
      seat(o, seat, t) { const b = liftBox(o, t), ih = b[3] - b[1], s = ((ih * 0.92) / 58) * (o.fit ?? 1); return { x: (b[0] + b[2]) / 2 - 2 * s, y: b[3] - ih * 0.04, s, face: o.face ?? 1, z: (o.z ?? (o.hatch ? o.hatch[3] + 220 : b[3] + 40)) - 1, pose: "hug_knees" }; },
      gripPt(o) { return o.button ? [o.button.x, o.button.y] : [o.x || 0, o.y || 0]; },
      point(E, o, name, t) { if (name === "button" && o.button) return [o.button.x, o.button.y]; if (name === "bell" && o.bell) return [o.bell.x, o.bell.y]; const b = liftBox(o, t); return [(b[0] + b[2]) / 2, b[3]]; } };

    // ================================================================ (5) HAND_WHEEL — a red iron hand wheel laid over the painted one, turning
    // { type: "hand_wheel", id, x, y (the hub, measured), r (the rim's OUTER radius, px), rim? (px thickness, 0.14 r), spokes? (6), angle0?
    //   (deg of the first spoke; 0 = right, + = clockwise), handle? (px: the spoke handles' outer end, 1.3 r), crank?: { angle, r } (the
    //   crank knob at that angle / radius at rest; its point turns with the wheel), turn?: [[t0, t1, turns]] (+ = clockwise, eased), color?
    //   ("#8f3a2f"), hub? (px, 0.36 r: the dark hub plate), back?: colour | false (hides the painted wheel: a disc of the wall colour to just past
    //   the rim + a band over each painted handle + the painted crank; default "#5b636c" — sample the wall), backR? (px, r + 7), shaft?: { to: [x, y], w? (14) } (the axle redrawn from the hub, under the wheel),
    //   label?: { text ("\n" = a new line), x, y (centre), w, h, size?, color? ("#2a2a28"), font?: "mono" | "hand" } (written on the plain
    //   enamel plate),
    //   squeal?: [[t0, t1]] (small judder) } — the actor's hand follows the crank: grip: { obj: "<id>", hand }.
    function wheelAng(o, t) { let a = 0; for (const [t0, t1, n] of o.turn || []) a += 360 * n * smooth(clamp((t - t0) / Math.max(0.01, t1 - t0), 0, 1)); if (inRanges(o.squeal, t)) a += Math.sin(t * 60) * 0.8; return a; }
    function wheelCrank(o, t) { const c = o.crank || { angle: (o.angle0 ?? -90) + 30, r: o.r * 1.32 }, a = (c.angle + wheelAng(o, t)) * D2R; return [o.x + Math.cos(a) * c.r, o.y + Math.sin(a) * c.r]; }
    function makeWheel(g, o) {
      const E = { G: el("g", {}, g) }, R = o.r, col = o.color || "#8f3a2f", hb = o.hub ?? R * 0.36, hl = o.handle ?? R * 1.3, rimW = o.rim ?? R * 0.14;
      if (o.back !== false) { // the painted wheel hidden under a wall-coloured cover: the disc to just past the rim + each painted handle + the painted crank (not a full disc to the handle ends: a gear / pipe close by stays)
        const c = o.back || "#5b636c", fid = idB("wf"), fe = el("filter", { id: fid, x: "-20%", y: "-20%", width: "140%", height: "140%" }, el("defs", {}, E.G)); el("feGaussianBlur", { stdDeviation: 1.6 }, fe);
        const BG = el("g", { filter: `url(#${fid})` }, E.G), n0 = o.spokes ?? 6, a00 = o.angle0 ?? -90; el("circle", { cx: o.x, cy: o.y, r: o.backR ?? R + 7, fill: c }, BG);
        let dh = ""; for (let i = 0; i < n0; i++) { const a = (a00 + (360 * i) / n0) * D2R; dh += `M${P2b([o.x + Math.cos(a) * R, o.y + Math.sin(a) * R])} L${P2b([o.x + Math.cos(a) * (hl + 5), o.y + Math.sin(a) * (hl + 5)])} `; }
        el("path", { d: dh, stroke: c, "stroke-width": R * 0.1 + 12, "stroke-linecap": "round", fill: "none" }, BG);
        if (o.crank) { const a = o.crank.angle * D2R; el("circle", { cx: o.x + Math.cos(a) * o.crank.r, cy: o.y + Math.sin(a) * o.crank.r, r: R * 0.13, fill: c }, BG); } }
      if (o.shaft) { const s = o.shaft, w = s.w ?? 14, d = `M${q1(o.x)},${q1(o.y)} L${q1(s.to[0])},${q1(s.to[1])}`; el("path", { d, stroke: INK, "stroke-width": w + 3, "stroke-linecap": "butt" }, E.G); el("path", { d, stroke: "#7d868d", "stroke-width": w, "stroke-linecap": "butt" }, E.G); el("path", { d: `M${q1(o.x)},${q1(o.y - w * 0.22)} L${q1(s.to[0])},${q1(s.to[1] - w * 0.22)}`, stroke: "#aab2b8", "stroke-width": w * 0.22 }, E.G); }
      E.W = el("g", {}, E.G);
      el("path", { d: circB(o.x, o.y, hb), fill: shadeHex(col, 0.8), stroke: INK, "stroke-width": 2.4 }, E.W);
      const n = o.spokes ?? 6, a0 = o.angle0 ?? -90; let sp = "", hd = "";
      for (let i = 0; i < n; i++) { const a = (a0 + (360 * i) / n) * D2R, c = Math.cos(a), s = Math.sin(a); sp += `M${P2b([o.x + c * hb * 0.3, o.y + s * hb * 0.3])} L${P2b([o.x + c * (R - rimW * 0.5), o.y + s * (R - rimW * 0.5)])} `; hd += `M${P2b([o.x + c * (R + 1), o.y + s * (R + 1)])} L${P2b([o.x + c * hl, o.y + s * hl])} `; }
      const st = (d, w, c, cap) => el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": cap || "round" }, E.W);
      st(sp, R * 0.075 + 3, INK); st(sp, R * 0.075, col);
      st(hd, R * 0.1 + 3, INK); st(hd, R * 0.1, col); st(hd, R * 0.025, shadeHex(col, 1.3));
      el("path", { d: circB(o.x, o.y, R - rimW / 2), fill: "none", stroke: INK, "stroke-width": rimW + 3 }, E.W);
      el("path", { d: circB(o.x, o.y, R - rimW / 2), fill: "none", stroke: col, "stroke-width": rimW }, E.W);
      el("path", { d: circB(o.x, o.y, R - rimW * 0.75), fill: "none", stroke: shadeHex(col, 1.28), "stroke-width": Math.max(1, rimW * 0.18), "stroke-dasharray": `${q1(R * 0.9)} ${q1(R * 0.5)}` }, E.W);
      el("path", { d: circB(o.x, o.y, hb * 0.38), fill: col, stroke: INK, "stroke-width": 2.2 }, E.W); el("path", { d: circB(o.x, o.y, hb * 0.12), fill: INK }, E.W);
      if (o.crank !== false) { E.crank = el("g", {}, E.G); el("path", { d: circB(0, 0, R * 0.075), fill: shadeHex(col, 0.85), stroke: INK, "stroke-width": 2 }, E.crank); el("path", { d: circB(0, 0, R * 0.03), fill: INK }, E.crank); }
      if (o.label) { const L = o.label, rows = String(L.text).split(/\n|\\n/), n = rows.length, sz = L.size ?? Math.min((L.h * 0.62) / n, (L.w * 1.62) / Math.max(4, ...rows.map((r) => r.length))); rows.forEach((row, i) => { const tx = el("text", { x: L.x, y: q1(L.y + sz * 0.36 + (i - (n - 1) / 2) * sz * 1.12), "text-anchor": "middle", "font-family": L.font === "hand" ? "H2Hand, 'Segoe Print', cursive" : "IBM Plex Mono, monospace", "font-weight": 700, "font-size": q1(sz), fill: L.color || "#2a2a28", "letter-spacing": L.font === "hand" ? 0 : 1 }, E.G); tx.textContent = row; }); }
      return E;
    }
    function drawWheel(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      E.W.setAttribute("transform", `rotate(${q2(wheelAng(o, t))} ${q1(o.x)} ${q1(o.y)})`);
      if (E.crank) { const p = wheelCrank(o, t); E.crank.setAttribute("transform", `translate(${P2b(p)})`); }
    }
    OBJ.hand_wheel = { make: (g, o) => makeWheel(g, o), draw: (E, o, t, on) => drawWheel(E, o, t, on), gripPt: (o, t) => wheelCrank(o, t), point: (E, o, name, t) => (name === "hub" ? [o.x, o.y] : wheelCrank(o, t)) };

    // ================================================================ (6) paper `chalk: true` — chalk writing on a blackboard, letter by letter
    // paper { chalk: true, x, y (the CENTRE of the writing area, as paper), w, h, title?, lines: […], write?: [t0, t1] (every letter appears in
    //   order over that span; default at … at + 0.08 s a letter), size? (px, 38), color? ("#efeee6"), rot?, align?: "left" | "centre",
    //   lead? (line height × size, 1.25), spacing? (letter spacing × size, 0.04 — raise it on a rotated board so the letters' boxes
    //   do not overlap for hyperframes check) } — no sheet: white chalk letters with a broken, dusty stroke and a faint smudge.
    function makeChalk(g, o, id) {
      const w = o.w || 520, h = o.h || 300, sz = o.size || 38, lh = sz * (o.lead ?? 1.25), G = el("g", { transform: `translate(${q1(o.x)},${q1(o.y)}) rotate(${o.rot || 0})` }, g), defs = el("defs", {}, G);
      const fid = idB("ch"), F = el("filter", { id: fid, x: "-5%", y: "-20%", width: "110%", height: "140%" }, defs);
      el("feTurbulence", { type: "fractalNoise", baseFrequency: q3(1.6 / Math.max(10, sz) * 6), numOctaves: 2, seed: 7, result: "n" }, F);
      el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.6", result: "a" }, F);
      el("feComposite", { in: "SourceGraphic", in2: "a", operator: "in", result: "c" }, F);
      el("feDisplacementMap", { in: "c", in2: "n", scale: q1(sz * 0.05), xChannelSelector: "R", yChannelSelector: "G" }, F);
      const bid = idB("cb"), Bf = el("filter", { id: bid, x: "-10%", y: "-30%", width: "120%", height: "160%" }, defs); el("feGaussianBlur", { stdDeviation: q1(sz * 0.12) }, Bf);
      const rows = [o.title, ...(o.lines || [])].filter((s) => s != null).map(String);
      const x0 = o.align === "centre" ? 0 : -w / 2 + sz * 0.3, anchor = o.align === "centre" ? "middle" : "start", y0 = -h / 2 + sz * 1.05;
      const smudge = el("g", { filter: `url(#${bid})`, opacity: 0.22 }, G), inkId = idB("ci"), ink = el("g", { id: inkId, filter: `url(#${fid})` }, G), chars = [];
      // 2026-11-15: the smudge is a <use> clone of the ink (it mirrors each letter's live opacity) — one set of text elements only, so
      // `hyperframes check` sees no content_overlap (the old second text layer overlapped the first by design).
      el("use", { href: `#${inkId}` }, smudge);
      rows.forEach((row, i) => {
        const big = o.title != null && i === 0, s2 = big ? sz * 1.15 : sz, y = y0 + i * lh;
        for (const L of [ink]) { const tx = el("text", { x: q1(x0), y: q1(y), "text-anchor": anchor, "font-family": "H2Hand, 'Segoe Print', cursive", "font-weight": 700, "font-size": q1(s2), fill: o.color || "#efeee6", "letter-spacing": q1(s2 * (o.spacing ?? 0.04)) }, L); for (const ch of row) { const sp = el("tspan", { "fill-opacity": 0 }, tx); sp.textContent = ch; if (L === ink) chars.push({ sp, sm: null, ch }); else chars.push({ sp, sm: true, ch }); } }
      });
      return { G, chars, chalk: true };
    }
    function drawChalk(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const ink = E.chars.filter((c) => !c.sm), sm = E.chars.filter((c) => c.sm), n = Math.max(1, ink.filter((c) => c.ch.trim()).length);
      const w = o.write || [o.at ?? 0, (o.at ?? 0) + n * 0.08]; let k = 0;
      ink.forEach((c, i) => { const t0 = lerp(w[0], w[1], k / n), a = c.ch.trim() ? clamp((t - t0) / 0.06, 0, 1) : t >= t0 ? 1 : 0; if (c.ch.trim()) k++; c.sp.setAttribute("fill-opacity", q3(a)); c.sp.setAttribute("visibility", a > 0 ? "visible" : "hidden"); if (sm[i]) sm[i].sp.setAttribute("fill-opacity", q3(a)); });
    }
    if (OBJ.paper) { const p0 = OBJ.paper; OBJ.paper = { ...p0, make: (g, o, id) => (o.chalk ? makeChalk(g, o, id) : p0.make(g, o, id)), draw: (E, o, t, on, S) => (E && E.chalk ? drawChalk(E, o, t, on) : p0.draw(E, o, t, on, S)) }; }

    // ================================================================ (7) glass_burst `bulge` + `shards` — a tall glass screen giving way to a crowd
    // glass_burst { …, bulge?: { at, dur? (until the burst), px? (14) } (the pane strains first: a bowed white sheen + strain lines, the
    //   steel frame creaks — the painted pane stays), shards?: { n? (14), size? (px, 22), slide? (px, 320: they skid across the floor toward
    //   the camera), ground?: y (the floor line; default the burst's `ground` or the pane's bottom) } }
    if (OBJ.glass_burst) {
      const gb0 = OBJ.glass_burst;
      const quadOf = (o) => o.pane || (o.box && [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]]) || [[0, 0], [100, 0], [100, 100], [0, 100]];
      OBJ.glass_burst = { ...gb0, make: (g, o, id) => {
        const E = gb0.make(g, o, id); if (!o.bulge && !o.shards) return E; const Q = quadOf(o), X = { Q };
        if (o.bulge) { X.bg = el("g", { opacity: 0 }, g); X.sheen = el("path", { d: "M0,0", fill: "none", stroke: "#ffffff", "stroke-width": 6, "stroke-linecap": "round", opacity: 0.5 }, X.bg); X.sheen2 = el("path", { d: "M0,0", fill: "none", stroke: "#ffffff", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0.6 }, X.bg); X.strain = el("path", { d: "M0,0", fill: "none", stroke: "#eaf6fb", "stroke-width": 1.2, opacity: 0.8 }, X.bg); X.tint = el("path", { d: polyB(Q), fill: "#cfe8f2", opacity: 0 }, X.bg); }
        if (o.shards) { const r = rng(hash("e35bs" + (o.seed ?? 0))), sh = o.shards, n = sh.n ?? 14; X.sh = Array.from({ length: n }, () => { const s = (sh.size ?? 22) * (0.5 + r()), d = `M${q1(-s * 0.5)},${q1(-s * 0.2)} L${q1(s * 0.1)},${q1(-s * 0.6)} L${q1(s * 0.55)},${q1(s * 0.15)} L${q1(-s * 0.1)},${q1(s * 0.5)} Z`; const e = el("path", { d, fill: "#d8eef5", "fill-opacity": 0.75, stroke: "#ffffff", "stroke-width": 1.4, opacity: 0 }, g); return { e, u: r(), v: r(), w: r(), q: r() }; }); }
        E._e35 = X; return E; },
        draw: (E, o, t, on, S) => {
          gb0.draw(E, o, t, on, S); const X = E && E._e35; if (!X) return; const Q = X.Q, a = o.at ?? 0, b = a + (o.craze ?? 0.22);
          const at = (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
          if (X.bg) { const B = o.bulge, b0 = B.at ?? a - 1.2, b1 = B.dur != null ? b0 + B.dur : a, k = (o.until == null || t < o.until) && t >= b0 && t < b ? smooth(clamp((t - b0) / Math.max(0.05, b1 - b0), 0, 1)) : 0, px = (B.px ?? 14) * k * (1 + 0.15 * Math.sin(t * 13));
            X.bg.setAttribute("opacity", k > 0 ? 1 : 0);
            const arc = (u, v0, v1) => { const p0 = at(u, v0), p1 = at(u, v1), m = at(u + 0.04, (v0 + v1) / 2); return `M${P2b(p0)} Q${P2b([m[0] + px * 2.2, m[1]])} ${P2b(p1)}`; };
            X.sheen.setAttribute("d", arc(0.3, 0.12, 0.88)); X.sheen2.setAttribute("d", arc(0.42, 0.2, 0.75)); X.tint.setAttribute("opacity", q3(0.12 * k));
            const r = rng(hash("e35bk" + (o.seed ?? 0))); let d = ""; for (let i = 0; i < 9; i++) { const p = at(0.15 + 0.7 * r(), 0.15 + 0.7 * r()); if (r() > k) continue; d += `M${P2b(p)} l${q1((r() - 0.5) * 60 * k)},${q1((r() - 0.5) * 60 * k)} `; } X.strain.setAttribute("d", d || "M0,0"); }
          if (X.sh) { const sh = o.shards, gY = sh.ground ?? o.ground ?? Math.max(Q[2][1], Q[3][1]), sl = sh.slide ?? 320, F = o.from || Q[3];
            X.sh.forEach((s) => { const tau = t - b - s.q * 0.1; if (!on || tau < 0) { s.e.setAttribute("opacity", 0); return; } const p0 = at(s.u, 0.2 + 0.7 * s.v), G = 2400, vx = (p0[0] - F[0]) * 0.6 + (s.w - 0.5) * 300, vy = -120 - s.w * 200, tl = (-vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, gY - p0[1]))) / G; let x, y, rt;
              if (tau < tl) { x = p0[0] + vx * tau; y = p0[1] + vy * tau + 0.5 * G * tau * tau; rt = 400 * tau * (s.w - 0.5); } else { const b2 = tau - tl, k = 1 - Math.exp(-b2 * 2.6); x = p0[0] + vx * tl + (vx * 0.5 + (s.u - 0.5) * 160) * k; y = gY + sl * (0.4 + 0.6 * s.v) * k; rt = 400 * tl * (s.w - 0.5) + 90 * k * (s.v - 0.5); }
              s.e.setAttribute("transform", `translate(${q1(x)},${q1(y)}) rotate(${q1(rt)}) scale(1,${tau < tl ? 1 : 0.55})`); s.e.setAttribute("opacity", 1); }); }
        } };
    }

    // ================================================================ (8) plate_patch `shake` + VENT_AIR
    // plate_patch { …, shake?: [[t0, t1, amp]] } — the patched piece of the plate rattles (an extraction hood roaring, a locked hatch jolted
    //   from below: `from: [0, 0]` = the painted thing itself; amp px 1–3).
    if (OBJ.plate_patch) { const pp0 = OBJ.plate_patch; OBJ.plate_patch = { ...pp0, draw: (E, o, t, on, S) => { pp0.draw(E, o, t, on, S); if (!o.shake || !E || !E.img) return; let dx = 0, dy = 0; for (const [a, b, amp] of o.shake) if (t >= a && t < b) { const k = smooth(clamp((t - a) / 0.12, 0, 1)) * smooth(clamp((b - t) / 0.12, 0, 1)); dx += Math.sin(t * 157) * (amp ?? 1.5) * k; dy += Math.cos(t * 131) * (amp ?? 1.5) * 0.6 * k; } if (dx || dy) E.img.setAttribute("transform", `translate(${q2(dx)},${q2(dy)}) ${E.base}`); else if (!o.rock) E.img.setAttribute("transform", E.base); } }; }
    // { type: "vent_air", area: [x0, y0, x1, y1] (where the air lines run), to?: [x, y] (they stream INTO that intake: sucked up a hood) |
    //   dir?: "up" | "down" | "left" | "right" (default up), on?: [[t0, t1]] (or at / until), n? (12), speed? (px/s, 240), len? (px, 90), wave?
    //   (px, 6), color? ("#ffffff"), alpha? (0.22), seed? } — faint wavy air lines (a roaring extraction hood, a fan, a vent blowing).
    function makeAir(g, o) { const r = rng(hash("e35ba" + (o.seed ?? 0))), G = el("g", {}, g); return { G, L: Array.from({ length: o.n ?? 12 }, () => ({ e: el("path", { d: "M0,0", fill: "none", stroke: o.color || "#ffffff", "stroke-width": 1.6 + r() * 1.4, "stroke-linecap": "round", opacity: 0 }, G), u: r(), v: r(), w: r() })) }; }
    function drawAir(E, o, t, on) {
      const live = on && (!o.on || inRanges(o.on, t)); E.G.setAttribute("opacity", live ? 1 : 0); if (!live) return;
      const [x0, y0, x1, y1] = o.area, sp = o.speed ?? 240, len = o.len ?? 90, wv = o.wave ?? 6, dir = o.dir || "up", al = o.alpha ?? 0.22;
      E.L.forEach((l, i) => {
        const cyc = (Math.abs(dir === "left" || dir === "right" ? x1 - x0 : y1 - y0) + len) / sp, ph = (((t + l.u * cyc) % cyc) + cyc) % cyc / cyc;
        let pts = [];
        for (let k = 0; k <= 6; k++) { const s = ph - (k / 6) * (len / (Math.abs(dir === "left" || dir === "right" ? x1 - x0 : y1 - y0) + len)); const along = clamp(s, 0, 1), across = l.v + Math.sin(t * 5 + k * 0.9 + i) * (wv / Math.max(1, dir === "up" || dir === "down" ? x1 - x0 : y1 - y0));
          let p = dir === "up" ? [lerp(x0, x1, across), lerp(y1, y0, along)] : dir === "down" ? [lerp(x0, x1, across), lerp(y0, y1, along)] : dir === "left" ? [lerp(x1, x0, along), lerp(y0, y1, across)] : [lerp(x0, x1, along), lerp(y0, y1, across)];
          if (o.to) p = [lerp(p[0], o.to[0], along * along * 0.85), lerp(p[1], o.to[1], along * along * 0.5)]; pts.push(p); }
        l.e.setAttribute("d", "M" + pts.map(P2b).join(" L")); l.e.setAttribute("opacity", q3(al * Math.sin(Math.PI * ph) * (0.6 + 0.4 * l.w)));
      });
    }
    OBJ.vent_air = { make: (g, o) => makeAir(g, o), draw: (E, o, t, on) => drawAir(E, o, t, on) };

    // ================================================================ (9) prop `clip` + `ring` — a free prop that vanishes into / shoots out of a chute, ringing
    // prop { …, clip?: [[x, y], …] (drawn only inside this outline), hide?: [[x, y], …] (NOT drawn inside this outline: the chute's
    //   inside beyond its mouth — the phone slides in and is gone), ring?: [[t0, t1]] (sound rings + a
    //   bright screen glow ride on the prop: a phone ringing where it landed), glowColor? ("#cfe8ff") }
    if (OBJ.prop) {
      const pr0 = OBJ.prop;
      OBJ.prop = { ...pr0, make: (g, o, id) => {
        if (!o.clip && !o.hide && !o.ring) return pr0.make(g, o, id);
        let outer = g;
        if (o.clip) outer = el("g", { "clip-path": clipB(outer, polyB(o.clip)) }, outer);
        if (o.hide) { const cid = idB("ph"); el("path", { d: "M-4000,-4000 L6000,-4000 L6000,5000 L-4000,5000 Z " + polyB(o.hide), "clip-rule": "evenodd" }, el("clipPath", { id: cid }, el("defs", {}, outer))); outer = el("g", { "clip-path": `url(#${cid})` }, outer); }
        const E = pr0.make(outer, o, id) || {};
        if (o.ring) { E._e35r = OBJ.ringwaves.make(el("g", {}, g), { color: "#fff3c4" }); E._e35g = OBJ.glow.make(el("g", {}, g), { r: 46, color: o.glowColor || "#cfe8ff" }, idB("pg")); }
        return E; },
        draw: (E, o, t, on, S) => {
          pr0.draw(E, o, t, on, S); if (!E || !E._e35r) return;
          let x = o.x, y = o.y; if (o.go) { const u = EASE[o.go.ease || "out"](seg(t, o.go.at || 0, (o.go.at || 0) + (o.go.dur || 0.6))); x = lerp(o.x, o.go.to[0], u); y = lerp(o.y, o.go.to[1], u) - Math.sin(u * Math.PI) * (o.go.arc || 0); }
          const ring = on && inRanges(o.ring, t); OBJ.ringwaves.draw(E._e35r, { x, y: y - 14, scale: o.ringScale ?? 0.7 }, t, ring); OBJ.glow.draw(E._e35g, { x, y, alpha: 0.7, pulse: 2.2 }, t, ring);
        } };
    }

    // ================================================================ (4b) slidedoor `dir: "up" | "down"` — a hatch door sliding vertically (food lifts)
    // plates_meta door { kind: "slide", dir: "up" (opening = the panel slides UP into the wall above, hidden by the hatch frame) | "down",
    //   quad (the opening), travel? (1), painted: "closed" (the panel is painted shut: it is cut from the plate and moved) | "open" (painted
    //   slid away: `strip: [x0, y0, x1, y1]` = its bottom edge still showing at the top of the opening — the moving panel is that strip with
    //   the steel above it stretched from 3 rows of it: panelRows? [y] (default the strip's bottom − 7, under the handle)), inside? (the dark behind a painted-shut panel) } → { type: "slidedoor",
    //   door, open: [[t, 0..1]] (1 = open), z? } — before: only dir −1 / 1 (sideways). Sorted at the opening's sill (give a rider-carrying
    //   food_lift's door a z above the food_lift's).
    if (OBJ.slidedoor) {
      const sd0 = OBJ.slidedoor, vD = (o) => { const S = o._stage, D = S && (plateMeta(S.plate).doors || {})[o.door]; return D && D.kind === "slide" && (D.dir === "up" || D.dir === "down") ? D : null; };
      OBJ.slidedoor = { ...sd0, make: (g, o, id) => {
        const D = vD(o); if (!D) return sd0.make(g, o, id); const S = o._stage, bb = bboxB(D.quad), qd = polyB(D.quad), E = { _v: true, D, bb, G: el("g", { "clip-path": clipB(g, qd) }, g) };
        if (D.painted === "open") { const s = D.strip || [bb[0], bb[1], bb[2], bb[1] + (bb[3] - bb[1]) * 0.15]; E.s = s; E.pr = D.panelRows ? D.panelRows[0] : s[3] - 7; E.panel = el("g", {}, E.G); const pc = el("g", { "clip-path": clipB(E.panel, polyB([[s[0], E.pr], [s[2], E.pr], [s[2], E.pr + 3], [s[0], E.pr + 3]])) }, E.panel); plateImage(S, pc, {}); E.strip = el("g", {}, E.G); const sc = el("g", { "clip-path": clipB(E.strip, polyB([[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]])) }, E.strip); plateImage(S, sc, {}); }
        else { const ip13 = M13() ? o.insidePlate || (D.open_plate && D.open_plate !== S.plate ? D.open_plate : null) : null; // M13: a rising shutter uncovers `insidePlate` (or the door's open_plate), not a flat colour
          if (ip13) { E.under = el("g", { opacity: 0 }, E.G); plateImage(S, E.under, {}, ip13); const tn = S.shot.stage.tint; if (tn) S.fgTint.push(el("path", { d: qd, fill: tn.color || "#06142a", opacity: tn.alpha ?? 0.35 }, E.under)); }
          else E.under = el("path", { d: qd, fill: D.inside || "#1d2226", opacity: 0 }, E.G); E.leaf = el("g", {}, E.G); plateImage(S, el("g", { "clip-path": clipB(E.leaf, qd) }, E.leaf), {}); E.lip = el("path", { d: `M${q1(bb[0])},${q1(bb[3])} L${q1(bb[2])},${q1(bb[3])}`, stroke: INK, "stroke-width": 2.2 }, E.leaf); }
        return E; },
        draw: (E, o, t, on, S) => {
          if (!E || !E._v) return sd0.draw(E, o, t, on, S); const D = E.D, bb = E.bb, H = bb[3] - bb[1], v = clamp(kvB(o.open, t, D.painted === "open" ? 1 : 0), 0, 1), sg = D.dir === "down" ? -1 : 1, tr = D.travel ?? 1;
          o._z = o.z ?? D.z ?? bb[3]; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          if (E.strip) { const s = E.s, sh = s[3] - s[1]; // painted open: the strip's bottom edge comes down from the top (up-door) / up from the sill (down-door)
            const off = sg > 0 ? (1 - v) * tr * (H - sh) : -(1 - v) * tr * (H - sh), vis = (1 - v) > 0.004;
            E.strip.setAttribute("transform", `translate(0,${q1(off)})`); E.strip.setAttribute("opacity", vis ? 1 : 0); E.panel.setAttribute("opacity", vis && sg > 0 ? 1 : 0);
            const ph = Math.max(0.01, s[1] + off - bb[1]); E.panel.setAttribute("transform", `translate(0,${q1(bb[1])}) scale(1,${q3(ph / 3)}) translate(0,${q1(-E.pr)})`); }
          else { E.leaf.setAttribute("transform", `translate(0,${q1(-sg * v * tr * H)})`); E.under.setAttribute("opacity", v > 0.002 ? 1 : 0); }
        } };
    }
    // ---- (4c) food_lift `door_ref: "<plates_meta slide door>"` (its quad = the hatch, its strip = the door strip) and `cover: [{ box:
    //   [x0, y0, x1, y1], from?: [dx, dy] | color? }]` — pieces of the painted car hidden (the middle shelf of kitchen_pass_lit's car: the
    //   back wall copied from just above, `from: [0, -40]`), moving with the car; a folded rider then sits on a clean floor.
    if (OBJ.food_lift) {
      const fl0 = OBJ.food_lift, refD = (o) => { if (!o.door_ref || o.hatch) return o; const S = o._stage, D = S && (plateMeta(S.plate).doors || {})[o.door_ref]; if (!D || !D.quad) return o; const bb = bboxB(D.quad); o.hatch = bb; if (!o.strip && D.strip) o.strip = D.strip; return o; };
      OBJ.food_lift = { ...fl0, make: (g, o, id) => { refD(o); const E = fl0.make(g, o, id); const S = o._stage;
        if (o.cover && E.car) for (const c of o.cover) { const b = c.box, d = polyB([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]); if (c.color || !S) el("path", { d, fill: c.color || "#56606a" }, E.car); else { const C = el("g", { "clip-path": clipB(E.car, d) }, E.car), f = c.from || [0, -40]; plateImage(S, el("g", { transform: `translate(${q1(-f[0])},${q1(-f[1])})` }, C), {}); } }
        if (o.cover && E.carG) E._cov = true; return E; },
        draw: (E, o, t, on, S) => { fl0.draw(E, o, t, on, S); if (E && E._cov && on) E.carG.setAttribute("opacity", 1); } };
    }
    // ================================================================ (3c) hinge `axis: "top"` = the existing leaf door `hinge: "top"` (servery17's flap) — nothing new:
    //   measure the flap as a leaf with hinge "top" (its `open` corners = the swung-up free edge); `{ type: "hinge", door: "hatch_flap", open }`.
    // ================================================================ (10) hinge `sway`, stage `doors`, cam `sway`
    // hinge { …, sway?: { amp (0..1 of a 90° swing), period? (s, 3.2), at?, phase? } } — the leaf swings back and forth round its `open`
    //   (a hatch cover rocking in the swell). Works on measured plate doors and on code hinges.
    if (OBJ.hinge) { const h0 = OBJ.hinge; OBJ.hinge = { ...h0, draw: (E, o, t, on, S) => { if (!o.sway) return h0.draw(E, o, t, on, S); const W = o.sway, k0 = o.open, v = clamp(kvB(k0, t, 0) + (W.amp ?? 0.1) * Math.sin(((t - (W.at ?? 0)) * 2 * Math.PI) / (W.period ?? 3.2) + (W.phase ?? 0)), 0, 1); o.open = [[0, v]]; try { return h0.draw(E, o, t, on, S); } finally { o.open = k0; } } }; }
    // stage.doors: { name: <door like plates_meta.doors> } — a door measured for ONE shot (demo / test shots; the episode's doors belong in
    //   plates_meta). Used only when the plate's meta has no door of that name.
    for (const ty of ["hinge", "rolldoor", "slidedoor", "shutter"]) if (OBJ[ty]) { const d0 = OBJ[ty]; OBJ[ty] = { ...d0, make: (g, o, id) => { const S = o._stage, sd = S && S.shot && S.shot.stage && S.shot.stage.doors; if (sd && typeof o.door === "string" && sd[o.door]) { const P = (data().plates = data().plates || {}), m = (P[S.plate] = P[S.plate] || {}); m.doors = m.doors || {}; if (!m.doors[o.door]) m.doors[o.door] = sd[o.door]; } return d0.make(g, o, id); } }; }
    // cam.sway: { roll? (deg, 0.5), period? (s, 7), heave? (px, 0: the picture rises and falls), phase? } — a deck rocking: the whole picture
    //   rolls slowly about the frame centre (it becomes cam.roll keys; the view zooms in just enough to keep the corners on the plate).
    // door_rack / porthole / food_lift are sorted with the actors (by their z) unless `layer: "back"` / `front: true` (mountShot's list of
    // sorted types is the core's; the flag is set here, after the objects are made)
    const SORT35 = new Set(["door_rack", "porthole", "food_lift"]);
    HOOKS.onMount("e035_sort", { post: (S) => { for (const ob of S.objs) if (SORT35.has(ob.o.type) && !ob.sortable && ob.o.layer !== "back" && !ob.o.front) ob.sortable = true; } });
    HOOKS.onMount("e035_sway", { post: (S) => { const st = S.shot.stage, C = st && st.cam, W = C && C.sway; if (!W) return;
      const per = W.period ?? 7, amp = W.roll ?? 0.5, ph = W.phase ?? 0, dur = S.shotDur || 4;
      if (C.roll == null && amp) { const K = []; for (let t = 0; t <= dur + 0.5; t += 0.1) K.push([+t.toFixed(2), +(amp * Math.sin((t * 2 * Math.PI) / per + ph)).toFixed(3)]); st.cam = { ...C, roll: K }; }
      if (W.heave) { const c0 = S.camMod; S.camMod = (c, t) => { if (c0) c0(c, t); c.y += W.heave * Math.sin((t * 2 * Math.PI) / per + ph + 1.2); }; } } });
  }
  // ---- H2-E035 engine pass B END (stage)
  // ---- H2-E035 engine pass C (2026-11-15) — guide/cast-items.md "Engine pass C (H2-E035 chef)": phone_ui app "music" (a music player)
  // and app "lock" (the lock screen), phone_ui `battery` / `lowBattery` on EVERY phone screen (chat and all apps), beam `kind: "phone"`
  // (a phone torch). Opt-in: a phone_ui without these fields, a beam without `kind` whose actor's phone has no `torch` are unchanged.
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const FNT = "Inter, 'Segoe UI', Arial, sans-serif";
    const geo = (o) => { const x = o.x ?? 1380, y = o.y ?? 560, w = o.w || 430, h = w * 2.02, L = x - w / 2, T = y - h / 2; return { x, y, w, h, L, T, sx: L + 18, sw: w - 36, sy: T + 18, sh: h - 36, k: w / 430 }; };
    const mkTxt = (s, a, p) => { const t = el("text", Object.assign({ "font-family": FNT }, a), p); t.textContent = s; return t; };
    // playing: true | false | [[t0, t1], …] (intervals) | [[t, bool], …] (keys, as the video app) → intervals from `a`
    const ivs = (v, a) => {
      if (v == null || v === true) return [[a, Infinity]];
      if (v === false || !Array.isArray(v) || !v.length) return [];
      if (typeof v[0][1] === "boolean") { const out = []; v.forEach((kk, i) => { if (kk[1]) out.push([Math.max(a, kk[0]), i + 1 < v.length ? v[i + 1][0] : Infinity]); }); return out; }
      return v.map((w) => [w[0], w[1] ?? Infinity]);
    };
    const inIv = (I, t) => I.some((w) => t >= w[0] && t < w[1]);
    const played = (I, a, t) => I.reduce((s, w) => s + Math.max(0, Math.min(t, w[1]) - Math.max(w[0], a)), 0);
    const fmt = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    // the standard status bar (same geometry as every phone_ui screen, so `battery` finds it)
    const statusBar = (G, P, col, time, sig) => {
      const { sx, sy, sw, k } = P;
      if (time) mkTxt(time, { x: sx + 34 * k, y: sy + 38 * k, "font-size": 22 * k, "font-weight": 700, fill: col }, G);
      el("rect", { x: sx + sw / 2 - 52 * k, y: sy + 12 * k, width: 104 * k, height: 28 * k, rx: 14 * k, fill: "#000" }, G);
      const bars = Array.from({ length: 4 }, (_, i) => el("rect", { x: sx + sw - 128 * k + i * 9 * k, y: sy + (34 - 6 - i * 4) * k, width: 6 * k, height: (6 + i * 4) * k, rx: 1, fill: col }, G));
      el("rect", { x: sx + sw - 82 * k, y: sy + 20 * k, width: 40 * k, height: 18 * k, rx: 5 * k, fill: "none", stroke: col, "stroke-width": 2.5 * k }, G);
      el("rect", { x: sx + sw - 78 * k, y: sy + 24 * k, width: 24 * k, height: 10 * k, rx: 2, fill: col }, G);
      return bars;
    };
    const sigAt = (o, t) => Math.round(Array.isArray(o.signal) ? o.signal.reduce((v, [tt, n]) => (t >= tt ? n : v), o.signal[0]?.[1] ?? 4) : o.signal ?? 4);
    // a notification card (lock screen list / music banner): notice = "text" | { title?, text, at?, until?, icon?: "battery" | "msg" | "bell", when? ("now") }
    const noticeCard = (G, P, n, y, dark) => {
      const { sx, sw, k } = P, N = typeof n === "string" ? { text: n } : n, C = el("g", { opacity: 0 }, G), h = N.title ? 92 * k : 72 * k;
      el("rect", { x: sx + 16 * k, y, width: sw - 32 * k, height: h, rx: 22 * k, fill: dark ? "#1d2433" : "#2a3448", opacity: 0.93 }, C);
      const ix = sx + 36 * k, iy = y + h / 2 - 22 * k, ic = N.icon || "bell", icol = ic === "battery" ? "#ff3b30" : ic === "msg" ? "#34c759" : "#8e96a3";
      el("rect", { x: ix, y: iy, width: 44 * k, height: 44 * k, rx: 11 * k, fill: icol }, C);
      if (ic === "battery") { el("rect", { x: ix + 8 * k, y: iy + 15 * k, width: 25 * k, height: 14 * k, rx: 3 * k, fill: "none", stroke: "#fff", "stroke-width": 2.4 * k }, C); el("rect", { x: ix + 34 * k, y: iy + 19 * k, width: 3 * k, height: 6 * k, rx: 1, fill: "#fff" }, C); el("rect", { x: ix + 11 * k, y: iy + 18 * k, width: 4 * k, height: 8 * k, fill: "#fff" }, C); }
      else if (ic === "msg") el("path", { d: `M${ix + 22 * k},${iy + 10 * k} C${ix + 34 * k},${iy + 10 * k} ${ix + 36 * k},${iy + 30 * k} ${ix + 22 * k},${iy + 30 * k} L${ix + 14 * k},${iy + 35 * k} L${ix + 15 * k},${iy + 28 * k} C${ix + 6 * k},${iy + 24 * k} ${ix + 9 * k},${iy + 10 * k} ${ix + 22 * k},${iy + 10 * k} Z`, fill: "#fff" }, C);
      else el("path", { d: `M${ix + 22 * k},${iy + 9 * k} C${ix + 31 * k},${iy + 9 * k} ${ix + 32 * k},${iy + 18 * k} ${ix + 32 * k},${iy + 26 * k} L${ix + 35 * k},${iy + 31 * k} L${ix + 9 * k},${iy + 31 * k} L${ix + 12 * k},${iy + 26 * k} C${ix + 12 * k},${iy + 18 * k} ${ix + 13 * k},${iy + 9 * k} ${ix + 22 * k},${iy + 9 * k} Z M${ix + 18 * k},${iy + 34 * k} L${ix + 26 * k},${iy + 34 * k}`, fill: "#fff", stroke: "#fff", "stroke-width": 2 * k }, C);
      const tx = ix + 60 * k, maxW = sw - 32 * k - 60 * k - 44 * k - 30 * k;
      const fit = (s, fs) => { let str = String(s || ""); while (str.length > 1 && textWidth(str, fs) > maxW) str = str.slice(0, -2) + "…"; return str; };
      if (N.title) { mkTxt(fit(N.title, 20 * k), { x: tx, y: y + 38 * k, "font-size": 20 * k, "font-weight": 700, fill: "#ffffff" }, C); mkTxt(fit(N.text, 19 * k), { x: tx, y: y + 68 * k, "font-size": 19 * k, fill: "#dfe5ef" }, C); }
      else mkTxt(fit(N.text, 20 * k), { x: tx, y: y + h / 2 + 7 * k, "font-size": 20 * k, "font-weight": 700, fill: "#ffffff" }, C);
      mkTxt(N.when || "now", { x: sx + sw - 34 * k, y: y + 34 * k, "font-size": 15 * k, fill: "#aab3c2", "text-anchor": "end" }, C);
      return { C, N };
    };
    const noticeDraw = (n, t, a0, slide) => { const na = n.N.at ?? a0, v = t >= na && (n.N.until == null || t < n.N.until) ? smooth(seg(t, na, na + 0.3)) : 0; n.C.setAttribute("opacity", f3(v)); n.C.setAttribute("transform", `translate(0,${f1((1 - v) * slide)})`); };
    // the base phone (body, case, hand) = the old chat phone with no messages; the app is painted over its screen
    const baseOf = (o) => ({ ...o, app: undefined, messages: [], notice: undefined, battery: undefined, lowBattery: undefined });
    const appLayer = (E, P, id, tag) => {
      const { sx, sy, sw, sh, k } = P, cpid = tag + (id != null ? String(id).replace(/[^\w-]/g, "_") + "_" : "") + Math.round(sx) + Math.round(sy), cp = el("clipPath", { id: cpid }, el("defs", {}, E.G));
      el("rect", { x: sx, y: sy, width: sw, height: sh, rx: 44 * k }, cp);
      E.G.setAttribute("data-layout-allow-overlap", ""); // painted over the base chat screen on purpose (hyperframes check: content_overlap)
      return { A: el("g", { "clip-path": `url(#${cpid})` }, E.G), cpid };
    };
    const grad = (defs, gid, cols, x2, y2) => { const lg = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: x2 ?? 0, y2: y2 ?? 1 }, defs); cols.forEach((c, i) => el("stop", { offset: i / Math.max(1, cols.length - 1), "stop-color": c }, lg)); return `url(#${gid})`; };

    const mk0 = OBJ.phone_ui.make, dr0 = OBJ.phone_ui.draw;
    // ================================================================ app "music"
    // phone_ui { app: "music", title ("Song"), artist, source? ("Party Mix": "PLAYING FROM" line), art? ("<insert id>") | artColors? ([c0,
    //   c1] soft gradient square, default warm orange → rose), bg? ([top, bottom]), len? (s, 214), pos? (s at `at`, 0), playing?: true |
    //   false | [[t0, t1], …] | [[t, bool], …] (default true; `paused: true` = false), device? ("PARTY SPEAKER": the connected pill; "" =
    //   none), accent? ("#4ade80" pill), thumb?: true | [[t0, t1]] (a stick thumb hovering over play; it taps at every play/pause change and
    //   at taps?: [t…]), notice? (a banner sliding down: "text" | { title, text, at, until, icon }), time, signal, battery, lowBattery, hold,
    //   color / case, x, y, w, at, front }
    const mkMusic = (g, o, id) => {
      const base = baseOf(o); o._c35 = base;
      const E = mk0(g, base, id), handG = o.hold ? E.G.children[E.G.children.length - 1] : null, P = geo(o), { sx, sy, sw, sh, k } = P;
      const { A, cpid } = appLayer(E, P, id, "mu35"), defs = el("defs", {}, A), M = { k };
      const bg = o.bg || ["#3b2442", "#0d0b12"];
      el("rect", { x: sx, y: sy, width: sw, height: sh, fill: grad(defs, cpid + "bg", bg) }, A);
      M.bars = statusBar(A, P, "#ffffff", o.time || "21:14");
      // header: chevron, PLAYING FROM / source, •••
      el("path", { d: `M${sx + 30 * k},${sy + 88 * k} L${sx + 42 * k},${sy + 100 * k} L${sx + 54 * k},${sy + 88 * k}`, fill: "none", stroke: "#fff", "stroke-width": 3.4 * k, "stroke-linecap": "round", "stroke-linejoin": "round" }, A);
      mkTxt("PLAYING FROM", { x: sx + sw / 2, y: sy + 84 * k, "font-size": 13 * k, "font-weight": 700, fill: "#c8c0d6", "text-anchor": "middle", "letter-spacing": 1.5 * k }, A);
      mkTxt(o.source || "Party Mix", { x: sx + sw / 2, y: sy + 106 * k, "font-size": 18 * k, "font-weight": 700, fill: "#ffffff", "text-anchor": "middle" }, A);
      mkTxt("•••", { x: sx + sw - 30 * k, y: sy + 100 * k, "font-size": 22 * k, fill: "#ffffff", "text-anchor": "end" }, A);
      // album art
      const ax = sx + 42 * k, ay = sy + 136 * k, aw = sw - 84 * k, acp = cpid + "art", ac = el("clipPath", { id: acp }, defs);
      el("rect", { x: ax, y: ay, width: aw, height: aw, rx: 18 * k }, ac);
      const AR = el("g", { "clip-path": `url(#${acp})` }, A);
      if (o.art) el("image", { href: (data().insertUrl || "assets/img/h2/inserts/{id}.jpg").replace("{id}", o.art), x: ax, y: ay, width: aw, height: aw, preserveAspectRatio: "xMidYMid slice" }, AR);
      else {
        const ac2 = o.artColors || ["#f2a65a", "#c8416e"];
        el("rect", { x: ax, y: ay, width: aw, height: aw, fill: grad(defs, cpid + "ag", ac2, 1, 1) }, AR);
        el("circle", { cx: ax + aw * 0.68, cy: ay + aw * 0.36, r: aw * 0.3, fill: "#ffffff", opacity: 0.16 }, AR);
        el("circle", { cx: ax + aw * 0.3, cy: ay + aw * 0.74, r: aw * 0.42, fill: ac2[1], opacity: 0.45 }, AR);
        el("circle", { cx: ax + aw * 0.68, cy: ay + aw * 0.36, r: aw * 0.14, fill: "#fff3e0", opacity: 0.35 }, AR);
      }
      el("rect", { x: ax, y: ay, width: aw, height: aw, rx: 18 * k, fill: "none", stroke: "#000", "stroke-opacity": 0.25, "stroke-width": 2 * k }, A);
      // title + artist + heart
      const ty = ay + aw + 54 * k, tmax = aw - 46 * k, tt = String(o.title || "Song"), tfs = Math.min(32 * k, tmax / Math.max(1, textWidth(tt, 1)));
      mkTxt(tt, { x: ax, y: ty, "font-size": tfs, "font-weight": 800, fill: "#ffffff" }, A);
      mkTxt(String(o.artist || ""), { x: ax, y: ty + 34 * k, "font-size": 22 * k, fill: "#c8c2d6" }, A);
      const hx = ax + aw - 16 * k, hy = ty - 10 * k;
      el("path", { d: `M${hx},${hy + 12 * k} C${hx - 22 * k},${hy - 3 * k} ${hx - 16 * k},${hy - 20 * k} ${hx},${hy - 9 * k} C${hx + 16 * k},${hy - 20 * k} ${hx + 22 * k},${hy - 3 * k} ${hx},${hy + 12 * k} Z`, fill: o.liked ? (o.accent || "#4ade80") : "none", stroke: o.liked ? "none" : "#ffffff", "stroke-width": 2.6 * k, "stroke-linejoin": "round" }, A);
      // progress bar + times
      const py = ty + 74 * k, px0 = ax, px1 = ax + aw;
      el("rect", { x: px0, y: py - 3 * k, width: aw, height: 6 * k, rx: 3 * k, fill: "#ffffff", opacity: 0.28 }, A);
      M.bar = el("rect", { x: px0, y: py - 3 * k, width: 0, height: 6 * k, rx: 3 * k, fill: "#ffffff" }, A);
      M.knob = el("circle", { cx: px0, cy: py, r: 8 * k, fill: "#ffffff" }, A);
      M.el = mkTxt("0:00", { x: px0, y: py + 30 * k, "font-size": 16 * k, fill: "#c8c2d6" }, A);
      M.rem = mkTxt("-0:00", { x: px1, y: py + 30 * k, "font-size": 16 * k, fill: "#c8c2d6", "text-anchor": "end" }, A);
      M.p = [px0, px1];
      // controls: shuffle, prev, PLAY / PAUSE, next, repeat
      const cx = sx + sw / 2, cy = py + 100 * k, gc = { fill: "none", stroke: "#bdb6cc", "stroke-width": 3 * k, "stroke-linecap": "round", "stroke-linejoin": "round" };
      const shx = cx - 160 * k; el("path", { d: `M${shx - 14 * k},${cy - 9 * k} L${shx - 4 * k},${cy - 9 * k} L${shx + 6 * k},${cy + 9 * k} L${shx + 14 * k},${cy + 9 * k} M${shx - 14 * k},${cy + 9 * k} L${shx - 4 * k},${cy + 9 * k} L${shx + 6 * k},${cy - 9 * k} L${shx + 14 * k},${cy - 9 * k} M${shx + 9 * k},${cy - 14 * k} L${shx + 14 * k},${cy - 9 * k} L${shx + 9 * k},${cy - 4 * k} M${shx + 9 * k},${cy + 4 * k} L${shx + 14 * k},${cy + 9 * k} L${shx + 9 * k},${cy + 14 * k}`, ...gc }, A);
      const rpx = cx + 160 * k; el("path", { d: `M${rpx - 14 * k},${cy + 2 * k} L${rpx - 14 * k},${cy - 8 * k} L${rpx + 12 * k},${cy - 8 * k} M${rpx + 7 * k},${cy - 13 * k} L${rpx + 12 * k},${cy - 8 * k} L${rpx + 7 * k},${cy - 3 * k} M${rpx + 14 * k},${cy - 2 * k} L${rpx + 14 * k},${cy + 8 * k} L${rpx - 12 * k},${cy + 8 * k} M${rpx - 7 * k},${cy + 3 * k} L${rpx - 12 * k},${cy + 8 * k} L${rpx - 7 * k},${cy + 13 * k}`, ...gc }, A);
      const pvx = cx - 92 * k, nxx = cx + 92 * k;
      el("path", { d: `M${pvx + 14 * k},${cy - 15 * k} L${pvx - 6 * k},${cy} L${pvx + 14 * k},${cy + 15 * k} Z M${pvx - 9 * k},${cy - 15 * k} L${pvx - 5 * k},${cy - 15 * k} L${pvx - 5 * k},${cy + 15 * k} L${pvx - 9 * k},${cy + 15 * k} Z`, fill: "#ffffff" }, A);
      el("path", { d: `M${nxx - 14 * k},${cy - 15 * k} L${nxx + 6 * k},${cy} L${nxx - 14 * k},${cy + 15 * k} Z M${nxx + 9 * k},${cy - 15 * k} L${nxx + 5 * k},${cy - 15 * k} L${nxx + 5 * k},${cy + 15 * k} L${nxx + 9 * k},${cy + 15 * k} Z`, fill: "#ffffff" }, A);
      M.btn = el("g", {}, A);
      el("circle", { cx, cy, r: 42 * k, fill: "#ffffff" }, M.btn);
      M.play = el("path", { d: `M${cx - 11 * k},${cy - 18 * k} L${cx + 20 * k},${cy} L${cx - 11 * k},${cy + 18 * k} Z`, fill: "#15121a", "stroke-linejoin": "round" }, M.btn);
      M.pause = el("path", { d: `M${cx - 14 * k},${cy - 17 * k} h${9 * k} v${34 * k} h${-9 * k} Z M${cx + 5 * k},${cy - 17 * k} h${9 * k} v${34 * k} h${-9 * k} Z`, fill: "#15121a" }, M.btn);
      M.ripple = el("circle", { cx, cy, r: 42 * k, fill: "none", stroke: "#ffffff", "stroke-width": 3 * k, opacity: 0 }, A);
      M.c = [cx, cy];
      // the connected-device pill (speaker glyph, name, 3 equaliser bars while playing)
      if (o.device !== "") {
        const dv = String(o.device || "PARTY SPEAKER").toUpperCase(), fs = 16 * k, pw = textWidth(dv, fs) + 92 * k, pyy = cy + 70 * k, pxx = cx - pw / 2, ac = o.accent || "#4ade80";
        el("rect", { x: pxx, y: pyy, width: pw, height: 38 * k, rx: 19 * k, fill: ac }, A);
        const gx = pxx + 22 * k, gy = pyy + 19 * k;
        el("rect", { x: gx - 7 * k, y: gy - 11 * k, width: 15 * k, height: 22 * k, rx: 4 * k, fill: "none", stroke: "#0d2b18", "stroke-width": 2.2 * k }, A);
        el("circle", { cx: gx + 0.5 * k, cy: gy + 3 * k, r: 4 * k, fill: "none", stroke: "#0d2b18", "stroke-width": 2 * k }, A);
        el("circle", { cx: gx + 0.5 * k, cy: gy - 6 * k, r: 1.5 * k, fill: "#0d2b18" }, A);
        mkTxt(dv, { x: gx + 18 * k, y: gy + 6 * k, "font-size": fs, "font-weight": 800, fill: "#0d2b18", "letter-spacing": 0.5 * k }, A);
        M.eq = [0, 1, 2].map((i) => el("rect", { x: pxx + pw - 34 * k + i * 7 * k, y: gy - 8 * k, width: 4 * k, height: 16 * k, rx: 1.5 * k, fill: "#0d2b18" }, A));
        M.eqBase = gy + 8 * k;
      }
      el("rect", { x: sx + sw / 2 - 66 * k, y: sy + sh - 18 * k, width: 132 * k, height: 6 * k, rx: 3 * k, fill: "#ffffff", opacity: 0.75 }, A);
      if (o.notice) M.notice = noticeCard(A, P, o.notice, sy + 50 * k, true);
      // the thumb (bold ink, round tip) hovering over play
      if (o.thumb) { M.thumb = el("g", { opacity: 0 }, E.G); M.thPath = el("path", { fill: "none", stroke: INK, "stroke-width": 30 * k, "stroke-linecap": "round" }, M.thumb); }
      M.I = ivs(o.paused ? false : o.playing, o.at || 0);
      M.taps = [...M.I.flatMap((w) => [w[0], w[1]]).filter((tt) => Number.isFinite(tt) && tt > (o.at || 0) + 0.05), ...(o.taps || [])];
      M.P = P;
      if (handG) E.G.appendChild(handG);
      E.mu35 = M; return E;
    };
    const drMusic = (E, o, t, on, S) => {
      dr0(E, o._c35 || o, t, on, S);
      const M = E.mu35, k = M.k, a = o.at || 0, len = o.len ?? 214, cur = Math.min(len, (o.pos || 0) + played(M.I, a, t)), pl = inIv(M.I, t) && cur < len;
      const u = cur / len, bx = lerp(M.p[0], M.p[1], u);
      M.bar.setAttribute("width", f1(Math.max(0, bx - M.p[0]))); M.knob.setAttribute("cx", f1(bx));
      M.el.textContent = fmt(cur); M.rem.textContent = "-" + fmt(len - cur);
      M.play.setAttribute("opacity", pl ? 0 : 1); M.pause.setAttribute("opacity", pl ? 1 : 0);
      if (M.eq) M.eq.forEach((r, i) => { const hh = pl ? (6 + 10 * Math.abs(Math.sin(t * (7 + i * 2.3) + i * 1.7))) * k : 4 * k; r.setAttribute("height", f1(hh)); r.setAttribute("y", f1(M.eqBase - hh)); });
      // a tap: the button dips, a ring spreads, the thumb tip presses onto it
      let press = 0, rip = -1;
      for (const tp of M.taps) { const d = t - tp; if (d > -0.14 && d < 0.2) press = Math.max(press, d < 0 ? 1 + d / 0.14 : 1 - d / 0.2); if (d >= 0 && d < 0.4) rip = d / 0.4; }
      const [cx, cy] = M.c, sc = 1 - 0.07 * press;
      M.btn.setAttribute("transform", press ? `translate(${f1(cx)},${f1(cy)}) scale(${f3(sc)}) translate(${f1(-cx)},${f1(-cy)})` : "");
      M.ripple.setAttribute("r", f1((42 + 30 * Math.max(0, rip)) * k)); M.ripple.setAttribute("opacity", rip >= 0 ? f3(0.7 * (1 - rip)) : 0);
      if (M.notice) noticeDraw(M.notice, t, a, -60 * k);
      if (M.thumb) {
        const vis = o.thumb === true || (Array.isArray(o.thumb) && o.thumb.some((w) => t >= w[0] && t < w[1]));
        M.thumb.setAttribute("opacity", vis ? 1 : 0);
        if (vis) { const P = M.P, hov = 1 - press, tx = cx + (22 + 6 * Math.sin(t * 2.1)) * hov * k, ty = cy + (30 + 4 * Math.sin(t * 1.7 + 1)) * hov * k, bx0 = P.sx + P.sw + 250 * k, by0 = cy + 330 * k; M.thPath.setAttribute("d", `M${f1(bx0)},${f1(by0)} C${f1(P.sx + P.sw + 90 * k)},${f1(cy + 120 * k)} ${f1(tx + 70 * k)},${f1(ty + 30 * k)} ${f1(tx)},${f1(ty)}`); }
      }
    };
    // ================================================================ app "lock"
    // phone_ui { app: "lock", time ("04:12": the big clock), date ("Saturday 14 June"), carrier? (status-bar left text, ""), wall?: [top,
    //   bottom] colours | wallpaper?: "<insert id>", notice? ("text" | { title, text, at, until, icon: "battery" | "msg" | "bell", when } |
    //   [ … ] — cards under the clock; with lowBattery and no notice: "Low Battery · N% battery remaining"; notice: false = none), torch?:
    //   true | [[t0, t1]] (the torch button lit white), battery, lowBattery, signal, hold, color / case, x, y, w, at, front }
    const mkLock = (g, o, id) => {
      const base = baseOf(o); o._c35 = base;
      const E = mk0(g, base, id), handG = o.hold ? E.G.children[E.G.children.length - 1] : null, P = geo(o), { sx, sy, sw, sh, k } = P;
      const { A, cpid } = appLayer(E, P, id, "lk35"), defs = el("defs", {}, A), K = { k };
      el("rect", { x: sx, y: sy, width: sw, height: sh, fill: grad(defs, cpid + "bg", o.wall || ["#22345a", "#0a0f1c"]) }, A);
      if (o.wallpaper) el("image", { href: (data().insertUrl || "assets/img/h2/inserts/{id}.jpg").replace("{id}", o.wallpaper), x: sx, y: sy, width: sw, height: sh, preserveAspectRatio: "xMidYMid slice", opacity: 0.85 }, A);
      else { el("circle", { cx: sx + sw * 0.85, cy: sy + sh * 0.72, r: sw * 0.55, fill: "#3a5a8a", opacity: 0.22 }, A); el("circle", { cx: sx + sw * 0.1, cy: sy + sh * 0.95, r: sw * 0.5, fill: "#1a2a48", opacity: 0.5 }, A); }
      K.bars = statusBar(A, P, "#ffffff", o.carrier || "");
      const lx = sx + sw / 2, ly = sy + 88 * k;
      el("path", { d: `M${lx - 8 * k},${ly - 2 * k} L${lx - 8 * k},${ly - 9 * k} A${8 * k},${8 * k} 0 0 1 ${lx + 8 * k},${ly - 9 * k} L${lx + 8 * k},${ly - 2 * k}`, fill: "none", stroke: "#fff", "stroke-width": 3 * k }, A);
      el("rect", { x: lx - 12 * k, y: ly - 3 * k, width: 24 * k, height: 18 * k, rx: 4 * k, fill: "#fff" }, A);
      mkTxt(o.date || "Saturday 14 June", { x: lx, y: sy + 148 * k, "font-size": 24 * k, "font-weight": 600, fill: "#e8edf6", "text-anchor": "middle" }, A);
      const tm = String(o.time || "04:12"), tfs = Math.min(112 * k, (sw - 40 * k) / Math.max(1, textWidth(tm, 1)));
      mkTxt(tm, { x: lx, y: sy + 258 * k, "font-size": tfs, "font-weight": 700, fill: "#ffffff", "text-anchor": "middle", "letter-spacing": -2 * k }, A);
      let ns = o.notice === false ? [] : o.notice == null ? [] : Array.isArray(o.notice) ? o.notice : [o.notice];
      if (o.notice == null && o.lowBattery) { const pc = Math.round(keyAt(o.battery, o.at || 0, 4)); ns = [{ title: "Low Battery", text: `${pc}% battery remaining`, icon: "battery" }]; }
      let ny = sy + 300 * k; K.ns = ns.map((n) => { const c = noticeCard(A, P, n, ny, false); ny += (c.N.title ? 92 : 72) * k + 12 * k; return c; });
      // torch + camera buttons, home bar
      const by = sy + sh - 84 * k, tx = sx + 62 * k, cx2 = sx + sw - 62 * k;
      K.tBg = el("circle", { cx: tx, cy: by, r: 32 * k, fill: "#000", opacity: 0.4 }, A);
      K.tIc = el("path", { d: `M${tx - 7 * k},${by - 16 * k} L${tx + 7 * k},${by - 16 * k} L${tx + 7 * k},${by - 9 * k} L${tx + 4 * k},${by - 3 * k} L${tx + 4 * k},${by + 16 * k} L${tx - 4 * k},${by + 16 * k} L${tx - 4 * k},${by - 3 * k} L${tx - 7 * k},${by - 9 * k} Z M${tx},${by + 2 * k} L${tx},${by + 7 * k}`, fill: "none", stroke: "#fff", "stroke-width": 2.6 * k, "stroke-linejoin": "round", "stroke-linecap": "round" }, A);
      el("circle", { cx: cx2, cy: by, r: 32 * k, fill: "#000", opacity: 0.4 }, A);
      el("path", { d: `M${cx2 - 15 * k},${by - 8 * k} L${cx2 - 7 * k},${by - 8 * k} L${cx2 - 4 * k},${by - 13 * k} L${cx2 + 4 * k},${by - 13 * k} L${cx2 + 7 * k},${by - 8 * k} L${cx2 + 15 * k},${by - 8 * k} L${cx2 + 15 * k},${by + 12 * k} L${cx2 - 15 * k},${by + 12 * k} Z`, fill: "none", stroke: "#fff", "stroke-width": 2.6 * k, "stroke-linejoin": "round" }, A);
      el("circle", { cx: cx2, cy: by + 2 * k, r: 5.5 * k, fill: "none", stroke: "#fff", "stroke-width": 2.6 * k }, A);
      el("rect", { x: sx + sw / 2 - 66 * k, y: sy + sh - 18 * k, width: 132 * k, height: 6 * k, rx: 3 * k, fill: "#ffffff", opacity: 0.8 }, A);
      if (handG) E.G.appendChild(handG);
      E.lk35 = K; return E;
    };
    const drLock = (E, o, t, on, S) => {
      dr0(E, o._c35 || o, t, on, S);
      const K = E.lk35, a = o.at || 0;
      K.ns.forEach((n, i) => noticeDraw(n, t, a + 0.3 + i * 0.25, -24 * K.k));
      const tOn = o.torch === true || (Array.isArray(o.torch) && o.torch.some((w) => t >= w[0] && t < w[1]));
      K.tBg.setAttribute("fill", tOn ? "#ffffff" : "#000"); K.tBg.setAttribute("opacity", tOn ? 0.95 : 0.4); K.tIc.setAttribute("stroke", tOn ? "#15181e" : "#ffffff");
    };
    OBJ.phone_ui.make = (g, o, id) => (o.app === "music" ? mkMusic(g, o, id) : o.app === "lock" ? mkLock(g, o, id) : mk0(g, o, id));
    OBJ.phone_ui.draw = (E, o, t, on, S) => {
      if (E.mu35) drMusic(E, o, t, on, S); else if (E.lk35) drLock(E, o, t, on, S); else dr0(E, o, t, on, S);
      if (E.mu35 || E.lk35) { const sig = sigAt(o, t), B = (E.mu35 || E.lk35).bars; B.forEach((b, i) => b.setAttribute("opacity", i < sig ? 1 : 0.3)); }
    };

    // ================================================================ battery on every phone screen
    // phone_ui `battery: pct | [[t, pct], …]` (+ `lowBattery?: true | false`, default pct ≤ 20) — each status bar shows the level: the
    // battery icon filled to pct, "N%" left of it (the signal bars move left); low = icon + figure in red (#ff3b30). Chat and every app.
    {
      const mkB = OBJ.phone_ui.make, drB = OBJ.phone_ui.draw;
      OBJ.phone_ui.make = (g, o, id) => {
        if (o.battery == null) return mkB(g, o, id);
        const kids = () => Array.from(g.children || g.childNodes || []), n0 = kids().length, E = mkB(g, o, id), P = geo(o), { sx, sy, sw, k } = P, near = (a, b) => Math.abs(a - b) < 0.6;
        const fresh = kids().slice(n0), rects = [], texts = [];
        const walk = (n) => { if (n.tagName === "rect") rects.push(n); else if (n.tagName === "text") texts.push(n); for (const c of Array.from(n.children || [])) walk(c); };
        fresh.forEach(walk);
        const num = (n, a) => +n.getAttribute(a);
        const outs = rects.filter((r) => r.getAttribute("fill") === "none" && near(num(r, "x"), sx + sw - 82 * k) && near(num(r, "y"), sy + 20 * k) && near(num(r, "width"), 40 * k));
        const fills = rects.filter((r) => near(num(r, "x"), sx + sw - 78 * k) && near(num(r, "y"), sy + 24 * k) && near(num(r, "height"), 10 * k));
        rects.filter((r) => near(num(r, "width"), 6 * k) && num(r, "x") > sx + sw - 129 * k && num(r, "x") < sx + sw - 99 * k && num(r, "y") < sy + 40 * k).forEach((r) => r.setAttribute("x", f1(num(r, "x") - 56 * k)));
        texts.filter((x) => x.getAttribute("text-anchor") === "end" && near(num(x, "x"), sx + sw - 140 * k)).forEach((x) => x.setAttribute("x", f1(num(x, "x") - 56 * k)));
        const B = { k, outs: outs.map((r) => ({ r, col: r.getAttribute("stroke") || "#ffffff", txt: mkTxt("", { x: sx + sw - 90 * k, y: sy + 37 * k, "font-size": 19 * k, "font-weight": 700, fill: r.getAttribute("stroke") || "#ffffff", "text-anchor": "end" }, r.parentNode) })), fills: fills.map((r) => ({ r, col: r.getAttribute("fill") })) };
        if (E) E.bat35 = B;
        return E;
      };
      OBJ.phone_ui.draw = (E, o, t, on, S) => {
        drB(E, o, t, on, S);
        const B = E && E.bat35; if (!B) return;
        const pct = clamp(Math.round(keyAt(o.battery, t, 100)), 0, 100), low = o.lowBattery ?? pct <= 20, red = "#ff3b30";
        B.outs.forEach((x) => { x.r.setAttribute("stroke", low ? red : x.col); x.txt.textContent = pct + "%"; x.txt.setAttribute("fill", low ? red : x.col); });
        B.fills.forEach((x, i) => { x.r.setAttribute("width", f1(Math.max(3, 32 * pct / 100) * B.k)); x.r.setAttribute("fill", low ? red : (B.outs[0] && B.outs[i] ? B.outs[i].col : x.col)); });
      };
    }

    // ================================================================ beam `kind: "phone"` — a phone torch
    // beam { follow, kind: "phone", hand?, aim? | angle? (deg below level, 12), len? (300), spread? (150: short, wide), until… } — from the
    // actor's hand, a short wide soft cool-white cone + a small bloom at the phone; it is lit only while the held phone's `torch` is (true
    // or [[t0, t1]] intervals; no `torch` field = always). Also implied (no `kind` needed) when the actor holds a phone with `torch` set.
    {
      const bm = OBJ.beam.make, bd = OBJ.beam.draw;
      OBJ.beam.draw = (E, o, t, on, S) => {
        const A = S && S.actors[o.follow], pr = A && A.cur && A.cur.prop, prO = pr && typeof pr === "object" ? pr : null;
        const isPh = o.kind === "phone" || (o.kind == null && prO && prO.type === "phone" && prO.torch);
        if (!isPh) return bd(E, o, t, on, S);
        if (!E.ph35) { E.ph35 = { bloom: el("circle", { r: 8, fill: "#ffffff", opacity: 0 }, E.p.parentNode), halo: el("circle", { r: 22, fill: "#f4f8ff", opacity: 0 }, E.p.parentNode) }; Array.from(E.gr.children).forEach((s, i) => { s.setAttribute("stop-color", "#f4f8ff"); s.setAttribute("stop-opacity", i ? 0 : 0.5); }); }
        const hand = o.hand ?? (prO && prO.hand != null ? prO.hand : 1);
        bd(E, { ...o, from: o.from || "hand", hand, len: o.len || 300, spread: o.spread || 150, angle: o.angle ?? 12 }, t, on, S);
        const tv = prO && prO.type === "phone" && prO.torch != null ? prO.torch === true || (Array.isArray(prO.torch) && prO.torch.some((w) => t >= w[0] && t < w[1])) : true;
        const lit = on && tv && A && A.handPx;
        E.p.setAttribute("opacity", lit ? 1 : 0);
        if (lit) { const f = A.cur.face, sc = (A.s || scaleAt(S.plate, A.cur.y)) * (A.spec.height || 1), hp = A.handPx[hand] || A.handPx[1], x = hp[0] + f * 6 * sc, y = hp[1]; [E.ph35.bloom, E.ph35.halo].forEach((c, i) => { c.setAttribute("cx", f1(x)); c.setAttribute("cy", f1(y)); c.setAttribute("r", f1((i ? 9 : 3) * sc)); c.setAttribute("opacity", i ? 0.35 : 0.95); }); }
        else { E.ph35.bloom.setAttribute("opacity", 0); E.ph35.halo.setAttribute("opacity", 0); }
      };
      void bm;
    }
  }
  // ---- H2-E035 engine pass C END (stage)
  // ---- H2-E036 engine pass A (SWAT items, 2026-11-15) — guide/cast-items.md "Cast items (H2-E036 SWAT)": stage objects flash_burst
  // (a flashbang going off) and flare_shot (the flare pistol's burning flare on its arc). New object types only — nothing old changes.
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    // ---- flash_burst { x, y (the can on the floor), at, size? (px, 220: the white flash radius), smoke?: false, ring?: false, seed? }
    // A stun grenade going off: a blinding white core + a big white halo and a ring of short white rays (0–0.12 s), fading over
    // ≈ 0.6 s, then a low grey smoke cloud rolling out and up (≈ 3 s). No fireball, no debris. Pair it with fx.flash [[at, 0.25,
    // "#ffffff"]] for the whole frame going white, sfx flashbang-bang.
    const mkBurst = (g, o) => {
      const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
      const r = rng(hash("e36fb" + (o.seed ?? 0) + (o.x | 0))), E = { G: el("g", { opacity: 0 }, g) };
      E.smoke = Array.from({ length: 8 }, (_, i) => ({ c: el("circle", { fill: "#bdb9b2", opacity: 0 }, E.G), dx: (r() - 0.5) * 2.2, k: i / 8, w: 0.7 + r() * 0.6 }));
      E.halo = el("circle", { fill: "#ffffff", opacity: 0 }, E.G);
      E.halo2 = el("circle", { fill: "#fff8dc", opacity: 0 }, E.G);
      E.rays = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, E.G);
      E.ring = el("ellipse", { fill: "none", stroke: "#ffffff", opacity: 0 }, E.G);
      E.core = el("circle", { fill: "#ffffff", opacity: 0 }, E.G);
      return E;
    };
    const drawBurst = (E, o, t, on) => {
      const a = o.at ?? 0, u = t - a;
      if (!on || u < 0 || u > 4) { E.G.setAttribute("opacity", 0); return; }
      E.G.setAttribute("opacity", 1);
      const R = o.size ?? 220, x = o.x, y = o.y;
      const fl = u < 0.06 ? u / 0.06 : Math.max(0, 1 - (u - 0.06) / 0.55);
      E.core.setAttribute("cx", f1(x)); E.core.setAttribute("cy", f1(y - R * 0.05)); E.core.setAttribute("r", f1(R * (0.16 + 0.1 * fl))); E.core.setAttribute("opacity", f3(Math.min(1, fl * 1.2)));
      E.halo.setAttribute("cx", f1(x)); E.halo.setAttribute("cy", f1(y - R * 0.08)); E.halo.setAttribute("r", f1(R * (0.55 + 0.45 * Math.min(1, u / 0.1)))); E.halo.setAttribute("opacity", f3(0.85 * fl * fl));
      E.halo2.setAttribute("cx", f1(x)); E.halo2.setAttribute("cy", f1(y - R * 0.08)); E.halo2.setAttribute("r", f1(R * 1.25)); E.halo2.setAttribute("opacity", f3(0.35 * fl));
      if (u < 0.3) {
        let d = ""; const N = 14, L0 = R * 0.3, rr = rng(hash("e36fbr" + (o.seed ?? 0) + (o.x | 0)));
        for (let i = 0; i < N; i++) { const th = (i / N) * Math.PI * 2 + 0.2 + (rr() - 0.5) * 0.3, L1 = R * (0.5 + 0.35 * rr() + 0.5 * Math.min(1, u / 0.12)); d += `M${f1(x + Math.cos(th) * L0)},${f1(y - R * 0.08 + Math.sin(th) * L0 * 0.8)} L${f1(x + Math.cos(th) * L1)},${f1(y - R * 0.08 + Math.sin(th) * L1 * 0.8)} `; }
        E.rays.setAttribute("d", d); E.rays.setAttribute("stroke-width", f1(R * 0.035)); E.rays.setAttribute("opacity", f3(1 - u / 0.3));
      } else E.rays.setAttribute("opacity", 0);
      if (o.ring !== false && u < 0.5) { const k = u / 0.5; E.ring.setAttribute("cx", f1(x)); E.ring.setAttribute("cy", f1(y)); E.ring.setAttribute("rx", f1(R * (0.3 + 1.4 * k))); E.ring.setAttribute("ry", f1(R * (0.08 + 0.3 * k))); E.ring.setAttribute("stroke-width", f1(R * 0.03 * (1 - k))); E.ring.setAttribute("opacity", f3(0.9 * (1 - k))); }
      else E.ring.setAttribute("opacity", 0);
      E.smoke.forEach((s) => {
        if (o.smoke === false) { s.c.setAttribute("opacity", 0); return; }
        const v = u - 0.08 - s.k * 0.25; if (v < 0) { s.c.setAttribute("opacity", 0); return; }
        const k = Math.min(1, v / 3.2);
        s.c.setAttribute("cx", f1(x + s.dx * R * (0.25 + 0.5 * Math.sqrt(k)))); s.c.setAttribute("cy", f1(y - R * (0.05 + 0.45 * k * s.w)));
        s.c.setAttribute("r", f1(R * (0.12 + 0.3 * Math.sqrt(k)) * s.w)); s.c.setAttribute("opacity", f3(0.55 * Math.min(1, v / 0.2) * (1 - k)));
      });
    };
    OBJ.flash_burst = { make: (g, o) => mkBurst(g, o), draw: (E, o, t, on) => drawBurst(E, o, t, on) };

    // ---- flare_shot { actor? (the shooter: the flare leaves his gun's muzzle) | from?: [x, y], to: [x, y], at, dur? (0.9 s), arc? (px
    // above the straight line at mid-flight, 140), color? (#ff4a1a), size? (px, 12), burn? (s it keeps burning where it lands, 4),
    // trail?: false, seed? } — a signal flare on its arc: a white-hot core in a red-orange ball with a glow, a smoke trail behind it,
    // then burning and sputtering on the ground at `to` (sparks + a flickering glow). Keep the shooter still while it flies.
    const mkFlare = (g, o) => {
      const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
      const col = o.color || "#ff4a1a", E = { G: el("g", { opacity: 0 }, g) };
      E.trail = Array.from({ length: 14 }, () => el("circle", { fill: "#d6d2cb", opacity: 0 }, E.G));
      E.streak = el("path", { fill: "none", stroke: col, "stroke-linecap": "round", opacity: 0 }, E.G);
      E.glow = el("circle", { fill: col, opacity: 0 }, E.G);
      E.ball = el("circle", { fill: col, opacity: 0 }, E.G);
      E.core = el("circle", { fill: "#fff3c8", opacity: 0 }, E.G);
      E.sparks = el("path", { fill: "none", stroke: "#ffd27a", "stroke-linecap": "round", opacity: 0 }, E.G);
      return E;
    };
    const flareFrom = (E, o, t, S, early) => {
      if (o.from) return o.from;
      if (o.actor && S && (early || !E.last) && typeof muzzleNow === "function") { const M = muzzleNow({ actor: o.actor, _stage: S }, t, S); if (M) { E.last = M.p; return M.p; } }
      return E.last || o.to || [0, 0];
    };
    const drawFlare = (E, o, t, on, S) => {
      const a = o.at ?? 0, T = o.dur ?? 0.9, burn = o.burn ?? 4, u0 = t - a;
      if (!on || u0 < 0 || u0 > T + burn) { E.G.setAttribute("opacity", 0); return; }
      E.G.setAttribute("opacity", 1);
      const p0 = flareFrom(E, o, t, S, u0 < 0.06), p1 = o.to || [p0[0] + 600, p0[1]], arc = o.arc ?? 140, sz = o.size ?? 15;
      const at = (u) => [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u - 4 * arc * u * (1 - u)];
      const u = Math.min(1, u0 / T), p = at(u), r = rng(hash("e36fl" + Math.floor(t * 30) + (o.seed ?? 0)));
      const fl = 0.85 + 0.3 * r();
      E.glow.setAttribute("cx", f1(p[0])); E.glow.setAttribute("cy", f1(p[1])); E.glow.setAttribute("r", f1(sz * 3.4 * fl)); E.glow.setAttribute("opacity", f3(0.28));
      E.ball.setAttribute("cx", f1(p[0])); E.ball.setAttribute("cy", f1(p[1])); E.ball.setAttribute("r", f1(sz * fl)); E.ball.setAttribute("opacity", 1);
      E.core.setAttribute("cx", f1(p[0])); E.core.setAttribute("cy", f1(p[1])); E.core.setAttribute("r", f1(sz * 0.5 * fl)); E.core.setAttribute("opacity", 1);
      // smoke trail: a puff left behind every T / 14 s along the path, each rising, growing and fading on its own clock (≈ 1.6 s)
      E.trail.forEach((c, k) => {
        const tk = (k + 0.5) * T / E.trail.length, age = u0 - tk;
        if (o.trail === false || age < 0 || age > 1.6) { c.setAttribute("opacity", 0); return; }
        const q = at(tk / T);
        c.setAttribute("cx", f1(q[0])); c.setAttribute("cy", f1(q[1] - age * 22)); c.setAttribute("r", f1(sz * (0.45 + age * 1.5))); c.setAttribute("opacity", f3(0.5 * (1 - age / 1.6)));
      });
      if (u < 1) { const q = at(Math.max(0, u - 0.07)); E.streak.setAttribute("d", `M${f1(q[0])},${f1(q[1])} L${f1(p[0])},${f1(p[1])}`); E.streak.setAttribute("stroke-width", f1(sz * 0.9)); E.streak.setAttribute("opacity", 0.75); }
      else E.streak.setAttribute("opacity", 0);
      if (u >= 1) {
        let d = ""; for (let i = 0; i < 7; i++) { const th = -Math.PI * (0.15 + 0.7 * r()), L = sz * (1.2 + 2.2 * r()); d += `M${f1(p[0])},${f1(p[1])} L${f1(p[0] + Math.cos(th) * L)},${f1(p[1] + Math.sin(th) * L)} `; }
        E.sparks.setAttribute("d", d); E.sparks.setAttribute("stroke-width", f1(sz * 0.18)); E.sparks.setAttribute("opacity", f3(Math.max(0, 1 - (u0 - T) / burn)));
      } else E.sparks.setAttribute("opacity", 0);
    };
    OBJ.flare_shot = { make: (g, o) => mkFlare(g, o), draw: (E, o, t, on, S) => drawFlare(E, o, t, on, S || o._stage) };
    // aimed gunfire (gunfire target) keeps these gun poses and only turns their bore (else it falls back to "aim")
    ["mg_prone", "mg_kneel", "shield_aim"].forEach((k) => AIM_POSES.add(k));
  }
  // ---- H2-E036 engine pass A END (stage)
  // ---- H2-E036 engine pass B (SWAT set pieces, 2026-11-15) — guides: vehicles.md "H2-E036 engine pass B" (swat_truck, box_truck
  // `view: "rear"`), set-pieces.md "Set pieces (H2-E036 SWAT)" (fuel_sheet + crowd kill `fire`, fire_sectors, strip_curtain, cargo_box,
  // plate_patch `bulge` / `thumps`, plate_drop `lean` (in the E035 block), drone_hud + cams feed `hud: "drone"`). Everything is OPT-IN:
  // new names or a new field; a shot without them is built and drawn exactly as before (box_truck side view: make / draw return at once).
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => r1(p[0]) + "," + r1(p[1]);
    const polyD = (P) => "M" + P.map(pp).join(" L") + " Z";
    const sid = (id, s) => String(id || "e36b").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const kvC = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : typeof k === "boolean" ? (k ? 1 : 0) : keyAt(k, t, d0));
    const onC = (k, t) => k === true || (Array.isArray(k) && k.length && Array.isArray(k[0]) && k.some(([a, b]) => t >= a && t < (b ?? 1e9)));
    const inPolyC = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
    const bboxC = (P) => { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const adoptC = (E, o) => { const S = o._stage; if (!S || o.layer === "back" || E._ad) return; const ob = S.objs.find((x) => x.E === E); if (ob) { ob.sortable = true; E._ad = true; } };
    const toFront = (g, o) => { const S = o._stage; if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g); };
    const radial = (defs, id, stops) => { const gr = el("radialGradient", { id }, defs); for (const [of, c, a] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr); return `url(#${id})`; };
    // a flame tongue (base centre cx, base y, half width bw, height hh, sway px)
    const tongueC = (cx, base, bw, hh, sway) => { const tx = cx + sway * 1.6, ty = base - hh; return `M${r1(cx - bw)},${r1(base)} C${r1(cx - bw * 1.25)},${r1(base - hh * 0.45)} ${r1(cx - bw * 0.3 + sway * 0.6)},${r1(base - hh * 0.62)} ${r1(tx - bw * 0.35)},${r1(base - hh * 0.86)} Q${r1(tx - bw * 0.05)},${r1(base - hh * 1.02)} ${r1(tx)},${r1(ty)} C${r1(tx + bw * 0.1)},${r1(base - hh * 0.8)} ${r1(cx + bw * 0.55 + sway * 0.4)},${r1(base - hh * 0.66)} ${r1(cx + bw * 0.7)},${r1(base - hh * 0.42)} C${r1(cx + bw * 1.2)},${r1(base - hh * 0.25)} ${r1(cx + bw * 1.05)},${r1(base - hh * 0.05)} ${r1(cx + bw)},${r1(base)} Z`; };

    // ================================================================ (1) swat_truck — the dark-blue armoured police truck (side view)
    // { type: "vehicle", kind: "swat_truck", id, x, y (wheels on the ground), s?, face? (1 = nose right), color? (#1f3150; Hale's convoy:
    //   matte grey "#3d4247"), moves, run, lights, hazard, tilt + pivot, beacon?: true | [[t0, t1]] (the red / blue light bar),
    //   hatch?: [[t, 0..1]] (roof hatch lid), rear?: [[t, 0..1]] (the rear doors swing out), rock?: amount | [[t, amount]] (thumps of a herd
    //   against its side: 1 ≈ ±1°), soot?: 0..1 | [[t, v]] (scorched black, the airport fire), laptop?: true | [[t0, t1]] (the screen
    //   glowing on the dash, behind the windscreen), reverse?: [[t0, t1]] (white reversing lamps) }
    // Seats: driver, passenger, back, back2 (seated, heads in the small armoured windows), hatch (standing up through the roof hatch:
    // waist hidden by the roof), roof (standing on the roof, drawn in front), rear (standing at the open rear doors, in front), step.
    const swThump = (t, seed) => aaThump(t, seed);
    VEH.swat_truck = { L: 360, color: "#1f3150", wheels: [[-112, 28], [118, 28]], glassFill: "#151b24", glassAlpha: 0.9, vib: 0.55,
      seats: { driver: [40, -60], passenger: [16, -60], back: [-52, -62], back2: [-102, -62], hatch: [-58, -110], roof: [-128, -160], rear: [-208, 0], step: [-176, 0] },
      front: ["roof", "rear", "step"], seatPose: { driver: "sit_chair", passenger: "sit_chair", back: "sit_chair", back2: "sit_chair", hatch: "stand", roof: "stand", rear: "stand", step: "stand" },
      body: "M-180,-34 L-180,-150 Q-180,-160 -170,-160 L58,-160 Q66,-160 70,-154 L104,-120 L160,-114 Q174,-112 176,-100 L178,-34 Z",
      glass: "M20,-150 L56,-150 Q60,-150 60,-146 L60,-122 Q60,-118 56,-118 L20,-118 Q16,-118 16,-122 L16,-146 Q16,-150 20,-150 Z M66,-151 L72,-151 L100,-121 L66,-121 Z M-122,-144 L-96,-144 L-96,-128 L-122,-128 Z M-68,-144 L-42,-144 L-42,-128 L-68,-128 Z",
      hatchAt: [-86, -34, -160], light: [174, -82], exhaust: [-176, -30], pivot: [0, 0],
      rock(o, t) { const amt = typeof o.rock === "number" ? o.rock : keyAt(o.rock, t, 0); return amt ? amt * 1.15 * swThump(t, "sw" + (o.id || "")) : 0; },
      pivotAt(a) { return a > 0 ? [146, 0] : [-142, 0]; },
      make(V, o, P) {
        const B = V.body, col = o.color || this.color, dark = shadeHex(col, 0.66), lite = shadeHex(col, 1.35), id = sid(o.id, "sw") + Math.round((o.x || 0) * 10);
        // wheel arches (dark, under the wheels), armour seams, bolts, doors, steps, ram, rails
        el("path", { d: "M-150,-34 A38,38 0 0 1 -74,-34 Z M80,-34 A38,38 0 0 1 156,-34 Z", fill: "#111417", stroke: INK, "stroke-width": 2 }, B);
        // the rear face (owner 2026-11-17, H2-E036: "the SWAT truck has no rear door"): a narrow 3/4 strip of the back behind the side,
        // with the two rear doors — centre split, small armoured windows, handles, hinges — and the step under them
        P("M-180,-160 L-208,-154 L-208,-40 L-180,-34 Z", shadeHex(col, 0.74), 2.2);
        el("path", { d: "M-194,-157 L-194,-37", stroke: INK, "stroke-width": 2 }, B);
        P("M-205,-142 L-197,-143.5 L-197,-128 L-205,-127 Z M-191,-144.5 L-183,-146 L-183,-130 L-191,-129 Z", "#151b24", 1.2);
        P("M-199,-97 L-196,-97.4 L-196,-88 L-199,-87.6 Z M-192,-98 L-189,-98.4 L-189,-89 L-192,-88.6 Z", "#0f1215", 1);
        P("M-210,-138 L-207,-138 L-207,-128 L-210,-128 Z M-210,-70 L-207,-70 L-207,-60 L-210,-60 Z", "#2a2e33", 1);
        P("M-214,-38 L-180,-33 L-180,-27 L-216,-32 Z", "#2a2d31", 1.6);
        P("M-180,-50 L178,-50 L178,-34 L-180,-34 Z", dark, 2);
        el("path", { d: "M-176,-98 L174,-98 M8,-156 L8,-50 M68,-150 L68,-50 M-28,-158 L-28,-50 M-150,-158 L-150,-50", fill: "none", stroke: dark, "stroke-width": 2 }, B);
        let bolts = ""; for (let x = -172; x < 172; x += 16) bolts += `M${x},-102 l0.01,0 M${x},-55 l0.01,0 `;
        el("path", { d: bolts, stroke: shadeHex(col, 0.5), "stroke-width": 3.2, "stroke-linecap": "round" }, B);
        P("M50,-92 L62,-92 L62,-87 L50,-87 Z M-20,-92 L-8,-92 L-8,-87 L-20,-87 Z", "#0f1215", 1.2); // door handles
        for (const cx of [-108, -55]) { el("circle", { cx, cy: -110, r: 4.2, fill: "#2a2e33", stroke: INK, "stroke-width": 1.4 }, B); } // gun-port plugs
        P("M4,-34 L74,-34 L74,-28 L4,-28 Z", "#2a2d31", 1.6); // running board
        P("M176,-90 L194,-92 L198,-36 L176,-34 Z", "#26292d", 2.2); el("path", { d: "M180,-78 L194,-79 M180,-62 L195,-62 M181,-46 L196,-47", stroke: "#4a4f55", "stroke-width": 2 }, B); // ram bumper
        P("M-190,-46 L-180,-46 L-180,-32 L-190,-32 Z", "#26292d", 1.6); // rear bumper
        el("path", { d: "M-150,-160 L-150,-166 L30,-166 L30,-160 M-100,-166 L-100,-160 M-40,-166 L-40,-160", fill: "none", stroke: INK, "stroke-width": 3 }, B); // roof rail
        el("path", { d: "M-6,-160 L-12,-206", stroke: INK, "stroke-width": 2 }, B); // antenna
        P("M74,-142 L86,-144 L88,-128 L76,-126 Z", "#1a1d21", 1.6); // mirror
        P("M66,-156 L74,-156 L74,-150 L66,-150 Z", "#d8dde0", 1.4); // spot lamp
        // the light bar on the cab roof: red (left) + blue (right)
        P("M18,-170 L60,-170 L60,-160 L18,-160 Z", "#2b2f34", 1.8);
        const hd = el("defs", {}, B);
        V.swLamp = [["#8a1f1a", "#ff4a3a", 22], ["#1f3f8f", "#5aa8ff", 40]].map(([c0, c1, x0], i) => ({ c0, c1, halo: el("circle", { cx: x0 + 9, cy: -173, r: 26, fill: radial(hd, id + "h" + i, [[0, c1, 0.9], [0.45, c1, 0.35], [1, c1, 0]]), opacity: 0 }, B), lamp: el("path", { d: `M${x0},-178 L${x0 + 18},-178 L${x0 + 18},-169 L${x0},-169 Z`, fill: c0, stroke: INK, "stroke-width": 1.6 }, B) }));
        // reversing lamps
        V.swRev = el("circle", { cx: -178, cy: -66, r: 16, fill: "#fffbe6", opacity: 0 }, B); el("path", { d: "M-182,-70 L-177,-70 L-177,-61 L-182,-61 Z", fill: "#e9ecec", stroke: INK, "stroke-width": 1.2 }, B);
        el("path", { d: "M-182,-84 L-177,-84 L-177,-75 L-182,-75 Z", fill: "#9a2a22", stroke: INK, "stroke-width": 1.2 }, B);
        // the laptop on the dash (seen through the windscreen)
        V.swLap = el("g", { opacity: 0 }, B);
        el("ellipse", { cx: 78, cy: -130, rx: 11, ry: 8, fill: "#8fd8ff", opacity: 0.3 }, V.swLap);
        el("path", { d: "M70,-136 L80,-137 L81,-125 L71,-124 Z", fill: "#bfeaff", stroke: INK, "stroke-width": 1 }, V.swLap);
        el("path", { d: "M72,-133 L79,-134 M72,-130 L78,-131 M72,-127 L79,-128", stroke: "#3b6f90", "stroke-width": 0.8 }, V.swLap);
        // rear doors: the doorway sliver + the near leaf swinging out (its pale inner face)
        // (2026-11-17) the doorway fills the rear face: dark inside, a bench and the far wall's dim edge show through
        V.swRearIn = el("g", { opacity: 0 }, B);
        el("path", { d: "M-182,-156 L-206,-151 L-206,-42 L-182,-37 Z", fill: "#0e1114", stroke: INK, "stroke-width": 1.6 }, V.swRearIn);
        el("path", { d: "M-204,-80 L-184,-78 L-184,-72 L-204,-74 Z", fill: "#2b3138" }, V.swRearIn);
        el("path", { d: "M-186,-150 L-186,-40", stroke: "#2b3138", "stroke-width": 2 }, V.swRearIn);
        V.swLeaf = el("path", { fill: shadeHex(col, 1.18), stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round", opacity: 0 }, B);
        // soot: dark scorch clipped to the body
        const cid = id + "c", cp = el("clipPath", { id: cid }, el("defs", {}, B)); el("path", { d: this.body }, cp);
        V.swSoot = el("g", { "clip-path": `url(#${cid})`, opacity: 0 }, B);
        const r = rng(hash(id + "soot"));
        el("rect", { x: -190, y: -170, width: 380, height: 140, fill: "#121212", opacity: 0.45 }, V.swSoot);
        for (let i = 0; i < 16; i++) el("ellipse", { cx: r1(-180 + r() * 360), cy: r1(-150 + r() * 110), rx: r1(20 + r() * 40), ry: r1(10 + r() * 22), fill: "#0b0b0b", opacity: r3(0.35 + r() * 0.4) }, V.swSoot);
        for (let i = 0; i < 9; i++) { const x = -170 + r() * 330; el("path", { d: `M${r1(x)},-160 C${r1(x + 6)},-140 ${r1(x - 4)},-128 ${r1(x + 3)},-108`, stroke: "#0b0b0b", "stroke-width": r1(4 + r() * 6), fill: "none", opacity: 0.5 }, V.swSoot); }
        void lite;
      },
      draw(V, o, t, k) {
        const amt = typeof o.rock === "number" ? o.rock : keyAt(o.rock, t, 0), jy = amt ? -amt * 1.4 * Math.abs(swThump(t, "sw" + (o.id || ""))) : 0;
        if (jy) V.body.setAttribute("transform", `translate(0,${(k.vib + jy).toFixed(2)})`);
        const bOn = onC(o.beacon, t), ph = (t * 3) % 1;
        V.swLamp.forEach((L, i) => { const lit = bOn && (i === 0 ? ph < 0.5 : ph >= 0.5); L.lamp.setAttribute("fill", lit ? L.c1 : L.c0); L.halo.setAttribute("opacity", lit ? 0.85 : 0); });
        V.swRev.setAttribute("opacity", onC(o.reverse, t) ? 0.55 : 0);
        V.swLap.setAttribute("opacity", onC(o.laptop, t) ? r3(0.92 + 0.08 * Math.sin(t * 7)) : 0);
        const v = clamp(kvC(o.rear, t, 0), 0, 1), w = 44 * smooth(v);
        V.swRearIn.setAttribute("opacity", v > 0.02 ? 1 : 0); V.swLeaf.setAttribute("opacity", v > 0.02 ? 1 : 0);
        // the leaf hangs on the rear face's outer edge and swings out (its pale inner face + small window)
        V.swLeaf.setAttribute("d", `M-208,-154 L${r1(-208 - w)},${r1(-150 + 5 * v)} L${r1(-208 - w)},${r1(-46 - 5 * v)} L-208,-40 Z M${r1(-208 - w * 0.75)},${r1(-141 + 4 * v)} L${r1(-208 - w * 0.3)},${r1(-142 + 2 * v)} L${r1(-208 - w * 0.3)},${r1(-127 + 2 * v)} L${r1(-208 - w * 0.75)},${r1(-126 + 4 * v)} Z`);
        V.swSoot.setAttribute("opacity", r3(clamp(kvC(o.soot, t, 0), 0, 1)));
      },
    };

    // ================================================================ (2) box_truck `view: "rear"` — the box lorry seen tail-on
    // { type: "vehicle", kind: "box_truck", view: "rear", id, x, y (tyres on the ground), s?, color? (#eceeed), moves (into the depth:
    //   the plate's scale shrinks it), shutter?: [[t, 0..1]] (the roller shutter: 1 = rolled up, the box open), load?: "crates" | "sacks"
    //   | "mixed" | false (the white blue-sealed crates + rice sacks inside), lamp?: true (a weak ceiling lamp inside), lights?: [[t0, t1]]
    //   (tail lamps), brake?: [[t0, t1]] (bright), tilt: [[t, deg]] + pivot: [±82, 0] (tipping onto its side: + = to the right), split?: t
    //   (the box bursts: cracks, the shutter pops, crates + sacks spill out and slide, rice fans out, dust), spill?: { n? (9), sacks? (4),
    //   dir? (±1, default the tip side), reach? (px, 260), drop? (px below the wheels where they land, 30) }, seed? }
    // Seats (rear view): tail (standing on the box floor at the tailgate), in1 / in2 (inside, left / right), floor (sitting on the box
    // floor: sit_floor — Rhea tied), hang (hanging on the tailgate, climbing in: drawn in front, climb_hold). Side view: unchanged.
    const BT = VEH.box_truck;
    if (BT && !BT.make && !BT.draw) {
      const BTR = { tail: [0, -54], in1: [-36, -62], in2: [36, -62], floor: [-34, -56], hang: [0, -8] };
      BT.front = ["hang"];
      BT.seats = { ...BT.seats, tail: [-236, -36], in1: [-196, -40], in2: [-160, -40], floor: [-200, -38], hang: [-240, 0] }; // side view: at the back end (the rear view uses seatFor)
      BT.seatPose = { floor: "sit_floor", hang: "climb_hold" };
      BT.seatFor = (o, sk) => (o.view === "rear" ? BTR[sk] || BTR.tail : null);
      const crateAt = (G, x, y, k, seal) => { // a white cold crate (bottom-centre x, y, size k)
        const w = 18 * k, h = 13 * k;
        el("path", { d: `M${r1(x - w / 2)},${r1(y - h)} L${r1(x + w / 2)},${r1(y - h)} L${r1(x + w / 2)},${r1(y)} L${r1(x - w / 2)},${r1(y)} Z`, fill: "#f2f3f0", stroke: INK, "stroke-width": 1.2 }, G);
        el("path", { d: `M${r1(x - w / 2)},${r1(y - h * 0.78)} L${r1(x + w / 2)},${r1(y - h * 0.78)}`, stroke: "#b9bdbf", "stroke-width": 0.8 }, G);
        el("path", { d: `M${r1(x)},${r1(y - h)} L${r1(x)},${r1(y - h * 0.45)}`, stroke: seal, "stroke-width": r1(1.8 * k) }, G);
        el("circle", { cx: r1(x), cy: r1(y - h * 0.42), r: r1(1.9 * k), fill: seal, stroke: INK, "stroke-width": 0.6 }, G);
      };
      const sackAt = (G, x, y, k) => el("path", { d: `M${r1(x - 11 * k)},${r1(y)} C${r1(x - 13 * k)},${r1(y - 9 * k)} ${r1(x - 8 * k)},${r1(y - 13 * k)} ${r1(x)},${r1(y - 12 * k)} C${r1(x + 9 * k)},${r1(y - 13 * k)} ${r1(x + 13 * k)},${r1(y - 8 * k)} ${r1(x + 11 * k)},${r1(y)} Z`, fill: "#d9cfae", stroke: INK, "stroke-width": 1.1 }, G);
      BT.make = function (V, o) {
        if (o.view !== "rear") return;
        const B = V.body, col = o.color || "#eceeed", seal = o.seal || "#1e7bff", id = sid(o.id, "bt") + Math.round((o.x || 0) * 10);
        Array.from(B.children || B.childNodes || []).forEach((n) => n.setAttribute && n.setAttribute("opacity", 0));
        const kids = Array.from((V.inner && (V.inner.children || V.inner.childNodes)) || []); if (kids[0] && kids[0].setAttribute) kids[0].setAttribute("rx", 96);
        // the inside of the box (back layer, behind the riders)
        V.back = el("g", {}, null); V.backIn = el("g", {}, V.back); const BI = V.backIn;
        el("path", { d: "M-64,-198 L64,-198 L44,-180 L-44,-180 Z", fill: "#2a2d31" }, BI);
        el("path", { d: "M-64,-198 L-44,-180 L-44,-86 L-64,-58 Z", fill: "#4c5258" }, BI);
        el("path", { d: "M64,-198 L44,-180 L44,-86 L64,-58 Z", fill: "#41474c" }, BI);
        el("path", { d: "M-44,-180 L44,-180 L44,-86 L-44,-86 Z", fill: "#596067" }, BI);
        el("path", { d: "M-64,-58 L-44,-86 L44,-86 L64,-58 Z", fill: "#6e757b" }, BI);
        el("path", { d: "M-54,-190 L-54,-72 M54,-190 L54,-72 M-44,-150 L44,-150", stroke: "#363b40", "stroke-width": 1.4 }, BI);
        V.btLamp = el("g", { opacity: o.lamp ? 1 : 0 }, BI);
        el("ellipse", { cx: 0, cy: -170, rx: 46, ry: 26, fill: "#fff2c4", opacity: 0.22 }, V.btLamp); el("path", { d: "M-8,-182 L8,-182 L8,-178 L-8,-178 Z", fill: "#fff6d8", stroke: INK, "stroke-width": 1 }, V.btLamp);
        const ld = o.load === undefined ? "mixed" : o.load;
        if (ld && ld !== "sacks") { for (const [x, y, k] of [[-30, -86, 0.8], [-12, -86, 0.8], [6, -86, 0.8], [24, -86, 0.8], [-21, -96.4, 0.8], [-3, -96.4, 0.8], [15, -96.4, 0.8], [-52, -62, 1], [-52, -75, 1], [-34, -64, 0.95]]) crateAt(BI, x, y, k, seal); }
        if (ld && ld !== "crates") { for (const [x, y, k] of [[46, -62, 1], [36, -64, 0.95], [50, -73, 0.95], [40, -76, 0.9], [30, -86, 0.8]]) sackAt(BI, x, y, k); }
        // the rear face (frame round the opening), sill, bumper, lamps, tyres, mirrors
        const F = el("g", {}, B); V.btF = F;
        el("path", { d: "M-76,-206 L76,-206 L76,-52 L-76,-52 Z M-64,-196 L-64,-58 L64,-58 L64,-196 Z", fill: col, "fill-rule": "evenodd", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, F);
        el("path", { d: "M-78,-211 L78,-211 L76,-204 L-76,-204 Z", fill: shadeHex(col, 0.8), stroke: INK, "stroke-width": 2 }, F);
        el("path", { d: "M-70,-200 L-70,-56 M70,-200 L70,-56", stroke: shadeHex(col, 0.72), "stroke-width": 2.4 }, F);
        el("path", { d: "M-70,-58 L70,-58 L70,-50 L-70,-50 Z", fill: "#8c9196", stroke: INK, "stroke-width": 1.6 }, F);
        el("path", { d: "M-60,-40 L60,-40 L60,-22 L-60,-22 Z", fill: "#1b1d20" }, F);
        el("path", { d: "M-82,-49 L82,-49 L82,-39 L-82,-39 Z", fill: "#2e3134", stroke: INK, "stroke-width": 1.8 }, F);
        el("path", { d: "M-24,-37 L24,-37 L24,-31 L-24,-31 Z", fill: "#6a7076", stroke: INK, "stroke-width": 1.2 }, F);
        for (const sx of [-1, 1]) {
          el("path", { d: `M${-80 * sx},-46 L${-44 * sx},-46 L${-44 * sx},0 L${-80 * sx},0 Z`, fill: "#202224", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, F);
          el("path", { d: `M${-62 * sx},-44 L${-62 * sx},-2`, stroke: "#3a3d40", "stroke-width": 1.6 }, F);
          el("path", { d: `M${-76 * sx},-150 L${-90 * sx},-152 M${-95 * sx},-162 L${-88 * sx},-162 L${-88 * sx},-134 L${-95 * sx},-134 Z`, fill: "#26292c", stroke: INK, "stroke-width": 2 }, F);
        }
        V.btLamps = [-1, 1].map((sx) => ({ halo: el("circle", { cx: 70 * sx, cy: -66, r: 18, fill: "#ff3b2f", opacity: 0 }, F), lamp: el("path", { d: `M${r1(66 * sx - 5)},-74 L${r1(66 * sx + 5)},-74 L${r1(66 * sx + 5)},-60 L${r1(66 * sx - 5)},-60 Z`, fill: "#8a1f1a", stroke: INK, "stroke-width": 1.2 }, F) }));
        // the roller shutter (clipped to the opening)
        const cid = id + "sh", cp = el("clipPath", { id: cid }, el("defs", {}, F)); el("path", { d: "M-64,-196 L64,-196 L64,-58 L-64,-58 Z" }, cp);
        const SG = el("g", { "clip-path": `url(#${cid})` }, F);
        V.btShut = el("path", { fill: shadeHex(col, 0.93), stroke: INK, "stroke-width": 1.6 }, SG);
        V.btSlats = el("path", { fill: "none", stroke: shadeHex(col, 0.7), "stroke-width": 1.4 }, SG);
        V.btBar = el("path", { fill: "none", stroke: "#4a4f55", "stroke-width": 4, "stroke-linecap": "round" }, SG);
        // split cracks
        V.btCrack = el("path", { d: "M-76,-150 L-68,-142 L-74,-130 L-66,-118 L-73,-104 M76,-188 L68,-176 L75,-166 L67,-150 M-40,-206 L-30,-198 L-18,-205 L-4,-197 L10,-206 L24,-198 M-76,-90 L-68,-84 L-75,-74", fill: "none", stroke: "#1b1d20", "stroke-width": 2.6, "stroke-linejoin": "round", opacity: 0 }, F);
        // the spill: crates + sacks in STAGE space (in front of the truck), dust
        if (o.split != null) {
          const SP = o.spill || {}, r = rng(hash(id + "spill" + (o.seed ?? 0))), n = SP.n ?? 9, ns = SP.sacks ?? 4;
          V.btSp = el("g", {}, V.g.parentNode);
          const dg = radial(el("defs", {}, V.btSp), id + "dg", [[0, "#c4bcad", 0.85], [0.6, "#b9b2a4", 0.5], [1, "#b0a998", 0]]);
          V.btDust = Array.from({ length: 16 }, (_, i) => ({ c: el("circle", { fill: dg, opacity: 0 }, V.btSp), u: r(), v: r(), d: i * 0.03 }));
          V.btPcs = Array.from({ length: n + ns }, (_, i) => {
            const sack = i >= n, G = el("g", { opacity: 0 }, V.btSp);
            if (sack) sackAt(G, 0, 6, 1); else crateAt(G, 0, 6.5, 1, seal);
            const rice = sack ? el("ellipse", { fill: "#f4f1e6", stroke: "#d8d2bf", "stroke-width": 0.8, opacity: 0 }, V.btSp) : null;
            return { G, sack, rice, u: r() * 2 - 1, h: r(), sp: (r() - 0.5) * 720, del: r() * 0.35, reach: 0.35 + r() * 0.65, dz: r(), side: (r() - 0.5) * 0.6 };
          });
        }
      };
      BT.draw = function (V, o, t, k) {
        if (o.view !== "rear") return;
        V.wheels.forEach((wh) => wh.w.setAttribute("opacity", 0)); V.light.setAttribute("opacity", 0); V.glow.setAttribute("opacity", 0); V.haz.forEach((H) => { H.lamp.setAttribute("opacity", 0); H.halo.setAttribute("opacity", 0); });
        V.back.setAttribute("transform", `${V.g.getAttribute("transform") || ""} ${V.body.getAttribute("transform") || ""}`); V.back.setAttribute("opacity", k.on ? 1 : 0);
        const sp = o.split, popped = sp != null && t >= sp, pv = popped ? smooth(clamp((t - sp) / 0.18, 0, 1)) : 0;
        const v = Math.max(clamp(kvC(o.shutter, t, 0), 0, 1), pv), yb = -196 + 138 * (1 - v);
        V.btShut.setAttribute("d", v < 0.995 ? `M-64,-200 L64,-200 L64,${r1(yb)} L-64,${r1(yb)} Z` : "");
        let sl = ""; for (let y = yb - 10; y > -196; y -= 10) sl += `M-64,${r1(y)} L64,${r1(y)} `; V.btSlats.setAttribute("d", v < 0.995 ? sl : "");
        V.btBar.setAttribute("d", v < 0.995 ? `M-64,${r1(yb - 1)} L64,${r1(yb - 1)} M-8,${r1(yb - 4)} L8,${r1(yb - 4)}` : "");
        const br = onC(o.brake, t), li = onC(o.lights, t) || br;
        V.btLamps.forEach((L) => { L.lamp.setAttribute("fill", br ? "#ff6a5a" : li ? "#d8392c" : "#8a1f1a"); L.halo.setAttribute("opacity", br ? 0.5 : li ? 0.22 : 0); });
        V.btCrack.setAttribute("opacity", popped ? 1 : 0);
        if (!V.btSp) return;
        // spill origin = the opening, carried by the vehicle's pose at the split
        const M = VEH.box_truck, { a, pv: piv } = vehTilt(M, o, sp), [X, Y] = tractorAt(o, sp), S = o._stage || CUR, s = o.s || (S ? scaleAt(S.plate, Y, M13() ? X : undefined) : 1), f = o.face || 1, ra = a * D2R;
        const toStage = (q) => { const dx = q[0] - piv[0], dy = q[1] - piv[1], qx = piv[0] + dx * Math.cos(ra) - dy * Math.sin(ra), qy = piv[1] + dx * Math.sin(ra) + dy * Math.cos(ra); return [X + f * s * qx, Y + s * qy]; };
        const SP = o.spill || {}, dir = SP.dir ?? (a > 0.5 ? 1 : a < -0.5 ? -1 : 1), reach = (SP.reach ?? 260), gY = Y + (SP.drop ?? 30) * s;
        V.btPcs.forEach((P) => {
          const tau = t - sp - P.del;
          if (!k.on || tau < 0) { P.G.setAttribute("opacity", 0); if (P.rice) P.rice.setAttribute("opacity", 0); return; }
          const o0 = toStage([P.u * 52, -70 - P.h * 90]), x1 = o0[0] + dir * reach * P.reach + P.side * 120 * s, y1 = gY + P.dz * 14 * s;
          const T = 0.55, u = clamp(tau / T, 0, 1), slide = tau > T ? 1 - Math.exp(-(tau - T) * 5) : 0;
          const x = lerp(o0[0], x1, u) + dir * 40 * s * slide, y = lerp(o0[1], y1, u * u) - 90 * s * Math.sin(Math.PI * u) * 0.6;
          const sp0 = P.sack ? P.sp * 0.4 : P.sp, rotT = sp0 * T, tgt = P.sack ? rotT * 0.2 : Math.round(rotT / 90) * 90, rot = tau < T ? sp0 * tau : lerp(rotT, tgt, smooth(clamp((tau - T) / 0.22, 0, 1)));
          P.G.setAttribute("opacity", 1); P.G.setAttribute("transform", `translate(${r1(x)},${r1(y)}) rotate(${r1(rot)}) scale(${r3(s * 1.15)})`);
          if (P.rice) { const g2 = clamp((tau - T) / 1.2, 0, 1); P.rice.setAttribute("cx", r1(x + dir * 18 * s * g2)); P.rice.setAttribute("cy", r1(y + 4 * s)); P.rice.setAttribute("rx", r1(3 + 13 * s * g2)); P.rice.setAttribute("ry", r1(1.5 + 3.5 * s * g2)); P.rice.setAttribute("opacity", g2 > 0 ? 0.95 : 0); }
        });
        V.btDust.forEach((D) => {
          const tau = t - sp - D.d; if (!k.on || tau < 0 || tau > 3) { D.c.setAttribute("opacity", 0); return; }
          const b = toStage([-80 + D.u * 160, -10]), up = 1 - Math.exp(-tau * 1.6);
          D.c.setAttribute("cx", r1(b[0] + (D.u - 0.5) * 160 * s * up)); D.c.setAttribute("cy", r1(gY - (20 + 70 * D.v) * s * up)); D.c.setAttribute("r", r1((18 + 40 * D.v) * s * (0.5 + up))); D.c.setAttribute("opacity", r3(0.9 * Math.min(1, tau / 0.12) * (1 - tau / 3)));
        });
      };
    }

    // ================================================================ (3) fuel_sheet — spilled jet fuel spreading, lit, a wall of fire
    // { type: "fuel_sheet", id, poly: [[x, y], …] (the sheet at full spread, measured on the plate), from: [x, y] (the source: the pits /
    //   the hose), at (it starts to run), dur? (4 s to fill the outline), persp? (0.45: how flat the ground is seen — y distances count
    //   ÷ persp, so it spreads wide, not tall), color? ("#3a4250"), alpha? (0.5), sheen?: true (rainbow film + drifting glints), edge?
    //   (0.06: wobble of the wet front), ignite?: { at, from? (default `from`), speed? (px/s along the ground, 520), h? (flame height in
    //   figure units at that spot, 1.5), w? (width factor, 1), n? (flame tongues, 80), smoke?: true, glow?: true, front?: true (the
    //   white-hot line racing ahead), die?: [t, dur] }, burnt?: true (the sheet goes black under the fire), flames?: "front" | "back",
    //   seed? }
    // The sheet lies on the ground (behind the actors); the flames, glow and smoke are drawn over them (`flames: "back"` = behind).
    // Crowd `kill: { fire: "<fuel_sheet id>", frac?, style?, fall?, fx? }` = each member drops when the fire front reaches it (members
    // never on the sheet live). OBJ.fuel_sheet.ignAt(o, x, y) = when the fire reaches that point (null = never).
    const fsK = (o) => o.persp ?? 0.45;
    const fsDist = (o, a, b) => Math.hypot(b[0] - a[0], (b[1] - a[1]) / fsK(o));
    const fsFrom = (o) => o.from || (() => { const b = bboxC(o.poly); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; })();
    const fsRmax = (o, c) => Math.max(...o.poly.map((p) => fsDist(o, c, p))) * 1.04;
    const fsR = (o, t) => { const u = clamp((t - (o.at ?? 0)) / (o.dur ?? 4), 0, 1); return fsRmax(o, fsFrom(o)) * (1 - (1 - u) * (1 - u)); };
    const fsWetAt = (o, p) => { const R = fsRmax(o, fsFrom(o)), d = fsDist(o, fsFrom(o), p) / R; return d >= 1 ? 1e9 : (o.at ?? 0) + (1 - Math.sqrt(1 - d)) * (o.dur ?? 4); };
    const fsIgnAt = (o, p) => { const I = o.ignite; if (!I || !inPolyC(o.poly, p[0], p[1])) return null; const f = I.from || fsFrom(o); return Math.max(I.at + fsDist(o, f, p) / (I.speed ?? 520), fsWetAt(o, p) + 0.05); };
    const fsBlob = (c, R, k, edge, ph, t) => { const n = 60, P = []; for (let i = 0; i < n; i++) { const th = (i / n) * Math.PI * 2, rr = R * (1 + edge * (0.6 * Math.sin(3 * th + ph) + 0.4 * Math.sin(7 * th + ph * 2.3 + t * 0.6))); P.push([c[0] + Math.cos(th) * rr, c[1] + Math.sin(th) * rr * k]); } return polyD(P); };
    OBJ.fuel_sheet = {
      ignAt: (o, x, y) => fsIgnAt(o, [x, y]),
      make(g, o, id) {
        const S = o._stage, E = {}, u = sid(id, "fs"), defs = el("defs", {}, g), r = rng(hash(u + (o.seed ?? 0))), bb = bboxC(o.poly);
        E.bb = bb;
        el("path", { d: polyD(o.poly) }, el("clipPath", { id: u + "p" }, defs));
        E.blobC = el("path", { d: "M0,0" }, el("clipPath", { id: u + "b" }, defs));
        E.fireC = el("path", { d: "M0,0" }, el("clipPath", { id: u + "f" }, defs));
        const lg = el("linearGradient", { id: u + "rb", x1: 0, y1: 0, x2: 1, y2: 0.25, spreadMethod: "reflect" }, defs);
        [["#ff6ad5", 0], ["#ffd45a", 0.2], ["#6affb4", 0.4], ["#5ab4ff", 0.6], ["#b06aff", 0.8], ["#ff6ad5", 1]].forEach(([c, of]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": 0.55 }, lg));
        E.lg = lg;
        // motion 30 (H2-E018 fix pass E2; set-pieces.md "Fire on still water (motion 30)"): the sheet's edge is SOFT (the outline ∩ the
        // spread, ragged by noise and blurred — `soft?` px, 10; `ragged?` px, 26) and the sheen is a thin-film rainbow (oily swirls of
        // magenta / gold / green / cyan / violet drifting slowly) instead of a pink gradient wash
        const m30 = M30E(S); let G1, G2;
        if (m30) {
          const pad = 90, reg = { filterUnits: "userSpaceOnUse", x: bb[0] - pad, y: bb[1] - pad, width: bb[2] - bb[0] + 2 * pad, height: bb[3] - bb[1] + 2 * pad };
          const sf = el("filter", { id: u + "sf", ...reg }, defs);
          el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.011 0.03", numOctaves: 2, seed: (o.seed ?? 0) + 3, result: "n" }, sf);
          el("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: o.ragged ?? 26, xChannelSelector: "R", yChannelSelector: "G", result: "d" }, sf);
          el("feGaussianBlur", { in: "d", stdDeviation: o.soft ?? 10 }, sf);
          const mk = el("mask", { id: u + "sm", maskUnits: "userSpaceOnUse", x: reg.x, y: reg.y, width: reg.width, height: reg.height }, defs);
          el("path", { d: polyD(o.poly), fill: "#fff", "clip-path": `url(#${u}b)` }, el("g", { filter: `url(#${u}sf)` }, mk));
          G1 = el("g", { mask: `url(#${u}sm)` }, g); G2 = el("g", {}, G1);
          if (o.sheen !== false) {
            const ir = el("filter", { id: u + "ir", ...reg }, defs);
            el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.0042 0.013", numOctaves: 2, seed: (o.seed ?? 0) + 11, result: "t" }, ir);
            E.irOff = el("feOffset", { in: "t", dx: 0, dy: 0, result: "o" }, ir);
            el("feColorMatrix", { in: "o", type: "matrix", values: "3.2 0 0 0 -1.1 3.2 0 0 0 -1.1 3.2 0 0 0 -1.1 0 0 0 0 1", result: "s" }, ir);
            const ct = el("feComponentTransfer", { in: "s" }, ir);
            el("feFuncR", { type: "table", tableValues: "1 0.4 0.22 0.95 0.3 0.3 1 0.45" }, ct);
            el("feFuncG", { type: "table", tableValues: "0.4 0.95 0.45 0.3 0.92 0.4 0.32 0.9" }, ct);
            el("feFuncB", { type: "table", tableValues: "0.6 0.3 1 0.45 0.35 1 0.5 0.3" }, ct);
            E.ir30 = el("rect", { x: reg.x, y: reg.y, width: reg.width, height: reg.height, fill: "#fff", filter: `url(#${u}ir)`, opacity: o.sheen === "strong" ? 0.25 : 0.17 }, G2);
          }
        } else { G1 = el("g", { "clip-path": `url(#${u}p)` }, g); G2 = el("g", { "clip-path": `url(#${u}b)` }, G1); }
        E.G = G1;
        el("rect", { x: bb[0] - 20, y: bb[1] - 20, width: bb[2] - bb[0] + 40, height: bb[3] - bb[1] + 40, fill: o.color || "#434a55", opacity: o.alpha ?? 0.42 }, G2);
        if (E.ir30) G2.appendChild(E.ir30); // the rainbow film over the dark sheet
        E.sheen = o.sheen === false || m30 ? null : el("rect", { x: bb[0] - 20, y: bb[1] - 20, width: bb[2] - bb[0] + 40, height: bb[3] - bb[1] + 40, fill: `url(#${u}rb)`, opacity: o.sheen === "strong" ? 0.3 : 0.15 }, G2);
        E.glints = o.sheen === false ? [] : Array.from({ length: 14 }, () => ({ e: el("ellipse", { fill: "#ffffff", opacity: 0 }, G2), x: bb[0] + r() * (bb[2] - bb[0]), y: bb[1] + r() * (bb[3] - bb[1]), ph: r() * 6, w: 10 + r() * 30 }));
        E.edgeL = el("path", { fill: "none", stroke: "#20242b", "stroke-width": 3, opacity: 0.4 }, G2);
        if (M13() && o.burnt !== false) { // M13: the char after the fire — a soft, uneven edge (the outline warped by noise + blurred, outside the
          // sheet's hard clip), blotchy (darker scorch, grey ash), its tone from the sheet's `color`; `char: { color?, alpha? (0.72), soft? (18 px), ragged? (120 px) }`
          const C = o.char || {}, mixH = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), ch = (v, sh) => (v >> sh) & 255, m = (sh) => Math.round(ch(pa, sh) * (1 - k) + ch(pb, sh) * k); return "#" + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); };
          const cc = C.color || mixH(/^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : "#434a55", "#0e0e0f", 0.7), pad = 260;
          const F = el("filter", { id: u + "cf", filterUnits: "userSpaceOnUse", x: bb[0] - pad, y: bb[1] - pad, width: bb[2] - bb[0] + 2 * pad, height: bb[3] - bb[1] + 2 * pad }, defs);
          el("feTurbulence", { type: "fractalNoise", baseFrequency: 0.009, numOctaves: 3, seed: (o.seed ?? 0) + 7, result: "n" }, F);
          el("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: C.ragged ?? 120, xChannelSelector: "R", yChannelSelector: "G", result: "d" }, F);
          el("feGaussianBlur", { in: "d", stdDeviation: C.soft ?? 18 }, F);
          const mk = el("mask", { id: u + "cm", maskUnits: "userSpaceOnUse", x: bb[0] - pad, y: bb[1] - pad, width: bb[2] - bb[0] + 2 * pad, height: bb[3] - bb[1] + 2 * pad }, defs);
          el("path", { d: polyD(o.poly), fill: "#fff", filter: `url(#${u}cf)` }, mk);
          const bl = el("filter", { id: u + "cb", x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs); el("feGaussianBlur", { stdDeviation: 16 }, bl);
          E.c13 = el("g", { mask: `url(#${u}cm)`, opacity: 0 }, g);
          E.burnt = el("g", { "clip-path": `url(#${u}f)`, opacity: 0 }, E.c13);
          el("rect", { x: bb[0] - pad, y: bb[1] - pad, width: bb[2] - bb[0] + 2 * pad, height: bb[3] - bb[1] + 2 * pad, fill: cc, opacity: C.alpha ?? 0.72 }, E.burnt);
          const W = bb[2] - bb[0], Hh = bb[3] - bb[1], nB = Math.max(6, Math.round(W / 120));
          for (let i = 0; i < nB; i++) { const ash = i % 3 === 2; el("ellipse", { cx: bb[0] + r() * W, cy: bb[1] + r() * Hh, rx: (40 + r() * 90) * (ash ? 0.6 : 1), ry: (16 + r() * 34) * (ash ? 0.6 : 1), fill: ash ? "#77797b" : "#070708", opacity: ash ? 0.25 : 0.5, filter: `url(#${u}cb)` }, E.burnt); }
        } else {
        E.burnt = el("g", { "clip-path": `url(#${u}f)`, opacity: 0 }, G2);
        el("rect", { x: bb[0] - 20, y: bb[1] - 20, width: bb[2] - bb[0] + 40, height: bb[3] - bb[1] + 40, fill: "#16110d", opacity: 0.78 }, E.burnt);
        el("rect", { x: bb[0] - 20, y: bb[1] - 20, width: bb[2] - bb[0] + 40, height: bb[3] - bb[1] + 40, fill: "#ff6a1a", opacity: 0.16 }, E.burnt);
        }
        const I = o.ignite;
        if (I) {
          const FG = el("g", {}, g); if (o.flames !== "back") toFront(FG, o);
          const fd = el("defs", {}, FG);
          E.glow = I.glow === false ? null : el("ellipse", { fill: radial(fd, u + "gl", [[0, "#ffb347", 0.7], [0.5, "#ff6a1a", 0.32], [1, "#ff3a0a", 0]]), opacity: 0 }, FG);
          const FL = el("g", { "clip-path": `url(#${u}p)` }, FG);
          E.ring = I.front === false ? null : el("path", { fill: "none", stroke: "#ffd27a", "stroke-width": 16, "stroke-linejoin": "round", opacity: 0 }, el("g", { "clip-path": `url(#${u}b)` }, FL));
          // flame points inside the outline (seeded), far → near
          const n = I.n ?? 80, pts = []; let guard = 0;
          while (pts.length < n && guard++ < n * 60) { const x = bb[0] + r() * (bb[2] - bb[0]), y = bb[1] + r() * (bb[3] - bb[1]); if (inPolyC(o.poly, x, y)) pts.push([x, y]); }
          pts.sort((a, b) => a[1] - b[1]);
          // flames sorted with the figures in depth bands (default): a body in front of a band is drawn over its flames, one behind it
          // burns behind them; `flames: "front"` = every flame over the figures (one layer)
          const nb = o.flames === "front" || o.flames === "back" || !S || !S.objs ? 1 : Math.max(1, I.bands ?? 9), bh = (bb[3] - bb[1]) / nb;
          const bands = Array.from({ length: nb }, (_, k) => {
            if (nb === 1) return el("g", {}, FG);
            const bg = el("g", {}, null), z = bb[1] + (k + 1) * bh;
            S.objs.push({ o: { type: "__fs_band", z, _stage: S }, g: bg, E: {}, sortable: true });
            return bg;
          });
          // motion 30: a CONTINUOUS sheet of fire — rows of joined flame fringes across the whole lit area (one path per row and layer:
          // outline, outer, mid, core), each tongue lit when the front reaches it, surging tallest AT the front (a running wall of fire)
          // and settling to a low burning carpet behind it; a glowing bed on the sheet under them. `ignite.sheet: false` = units only.
          if (m30 && I.sheet !== false && M13()) {
            const rr = rng(hash(u + "r30")), K3 = F13.kit(fd, u + "r30"), Hcap = (yy, xx) => { const sc = S && S.plate ? scaleAt(S.plate, yy, xx) : 1; let h = (I.h ?? 1) * 100 * sc; if (I.hmax) h = Math.min(h, I.hmax); else if (S && S.m17) h = Math.min(h, 330); return h; };
            const lg30 = (id, st) => { const gr = el("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, fd); st.forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr)); return `url(#${id})`; };
            const G30 = { o: lg30(u + "r30o", [[0, "#b02a10", 0.25], [0.2, "#d23c17", 0.75], [0.5, "#ef7224", 0.97], [1, "#ffac3a", 1]]), l: lg30(u + "r30l", [[0, "#8a200b", 0.1], [0.25, "#8a200b", 0.55], [1, "#8a200b", 0.85]]) }; // translucent tips
            const RL = bands.map((B) => { const L = { l: el("g", {}, B), o: el("g", {}, B), m: el("g", {}, B), c: el("g", { filter: K3.soft }, B) }; return L; });
            const y0 = bb[1], y1 = bb[3], xm = (bb[0] + bb[2]) / 2, rows = [];
            let yy = y0 + 2; const dyMin = (y1 - y0) / (I.rows ?? 42);
            while (yy <= y1) {
              const H = Hcap(yy, xm), dy = Math.max(dyMin, 4, H * 0.3), sp = Math.max(9, (bb[2] - bb[0]) / 220, H * 0.46 * (I.w ?? 1)), xs = [], ti = [], hv = [], ph = [], yj = [], wv = [], mg = [], pt = [], fq = [], tl = [];
              // the front is RAGGED: a smooth noise (± ~0.3 s) on each tongue's catch time, so the lit edge is never a clean ellipse
              const rag = (x, y2) => (Math.sin(x * 0.011 + y2 * 0.023 + 1.3) + 0.6 * Math.sin(x * 0.027 - y2 * 0.041 + 4.1) + 0.4 * Math.sin(x * 0.061 + y2 * 0.07)) * (I.ragged ?? 0.16);
              for (let x = bb[0] + sp * 0.5 * rr(); x <= bb[2]; x += sp * (0.75 + 0.5 * rr())) { const q = [x, yy]; yj.push((rr() - 0.5) * dy * 1.4); if (!inPolyC(o.poly, q[0], q[1])) { xs.push(x); ti.push(null); hv.push(0); ph.push(0); continue; } const t0 = fsIgnAt(o, q); xs.push(x); ti.push(t0 == null ? null : Math.max(I.at ?? 0, t0 + rag(x, yy) + (I.ragged ?? 0.16) * 1.1 + 0.08 * rr())); hv.push(0.38 + 0.8 * rr() * rr() + 0.25 * rr()); ph.push(rr() * 40);
                // varied tongues (coordinator follow-up): height (≈ 1 in 8 a tall lick that throws flicks), width, some merged into wide
                // licks (a high valley to the next), own flicker rate, and a settle level after the front passes (≈ 30 % go out = patchy)
                const tall = rr() < 0.13; if (tall) hv[hv.length - 1] *= 1.55 + 0.5 * rr(); else hv[hv.length - 1] *= 0.7 + 0.5 * rr();
                tl[xs.length - 1] = tall; wv[xs.length - 1] = 0.6 + 1.1 * rr() * rr() + (tall ? 0.35 : 0); mg[xs.length - 1] = rr() < 0.22; { const pn = Math.sin(x * 0.012 + yy * 0.047 + (o.seed ?? 0) * 2.1) + 0.7 * Math.sin(x * 0.029 - yy * 0.083 + 1.7) + 0.4 * Math.sin(x * 0.067 + yy * 0.11 + 4.2); pt[xs.length - 1] = pn > 0.35 ? 0.85 + 0.6 * rr() : pn > -0.25 ? (rr() < 0.5 ? 0 : 0.3 + 0.3 * rr()) : 0; /* burning PATCHES (clustered), bare glowing water between */ } fq[xs.length - 1] = 6 + 9 * rr(); }
              if (ti.some((v) => v != null)) { const bi = Math.min(nb - 1, Math.max(0, Math.floor((yy - bb[1]) / bh))), L = RL[bi];
                rows.push({ y: yy, H, sp, xs, ti, hv, ph, yj, wv, mg, pt, fq, tl, el: { l: el("path", { fill: G30.l, stroke: G30.l, "stroke-width": 1.2, "stroke-linejoin": "round", opacity: 0 }, L.l), o: el("path", { fill: G30.o, opacity: 0 }, L.o), m: el("path", { fill: K3.mid, opacity: 0 }, L.m), c: el("path", { fill: "#fff3b4", opacity: 0 }, L.c) } }); }
              yy += dy;
            }
            E.rows30 = rows;
            if (E.ring) { if (E.ring.remove) E.ring.remove(); else if (E.ring.parentNode) E.ring.parentNode.removeChild(E.ring); E.ring = null; } // (node validator DOM has no .remove) the surge of the rows IS the front (no clean white ellipse)
            // the burning bed on the sheet (behind the figures): the lit area glows orange under the flames
            E.bed30 = el("g", { mask: `url(#${u}sm)`, opacity: 0 }, g); E.bedC30 = el("path", { d: "M0,0" }, el("clipPath", { id: u + "bf" }, defs)); // the bed trails the flame front (no glow ahead of it)
            el("rect", { x: bb[0] - 40, y: bb[1] - 40, width: bb[2] - bb[0] + 80, height: bb[3] - bb[1] + 80, fill: "#ff7a24", opacity: 0.42 }, el("g", { "clip-path": `url(#${u}bf)` }, el("g", { filter: (() => { const F = el("filter", { id: u + "bd30", x: "-20%", y: "-40%", width: "140%", height: "180%" }, fd); el("feGaussianBlur", { stdDeviation: 18 }, F); return `url(#${u}bd30)`; })() }, E.bed30)));
          }
          if (M13()) { // M13 painted fire (F13): per band a bed / outer / mid / soft-core layer; heavier smoke; embers
            E.m13 = true; E.m17 = !!(S && S.m17); const K = F13.kit(fd, u), BL = bands.map((B) => (E.m17 ? F17 : F13).layers(B, K));
            E.fl = pts.map((p) => {
              const sc = S && S.plate ? scaleAt(S.plate, p[1], p[0]) : 1, bi = Math.min(nb - 1, Math.floor((p[1] - bb[1]) / bh));
              let h = (I.h ?? 1) * 100 * sc * (0.6 + 0.8 * r()); // H2-E036 fix pass: `ignite.hmax` (stage px) caps the flames near the lens (no figure-tall wall; varied, never a flat top)
              if (I.hmax) h = Math.min(h, I.hmax * (0.78 + 0.44 * ((p[0] * 0.0137 + p[1] * 0.0071) % 1)));
              else if (S && S.m17) h = Math.min(h, 330 * (0.78 + 0.44 * ((p[0] * 0.0137 + p[1] * 0.0071) % 1))); // M17: a near-lens cap (≈ 0.3 of the frame)
              return { p, ti: fsIgnAt(o, p), h, s: r(), U: S && S.m17 ? F17.unit(BL[bi], K) : F13.unit(BL[bi], K) };
            });
            E.smoke = I.smoke === false ? [] : Array.from({ length: 54 }, (_, j) => ({ e: el("circle", { fill: radial(fd, u + "sm" + j, j % 4 === 3 ? [[0, "#36363b", 0.92], [0.6, "#3c3c42", 0.75], [0.85, "#45454b", 0.35], [1, "#4a4a50", 0]] : [[0, "#121214", 0.97], [0.6, "#1c1c20", 0.86], [0.85, "#26262b", 0.42], [1, "#2e2e33", 0]]), opacity: 0 }, FG), j, s: r() }));
            E.emb = F13.embers(FG, Math.min(60, Math.round(n * 0.4)), u);
          } else {
          E.fl = pts.map((p) => {
            const sc = S && S.plate ? scaleAt(S.plate, p[1], p[0]) : 1, BG = bands[Math.min(nb - 1, Math.floor((p[1] - bb[1]) / bh))];
            return { p, ti: fsIgnAt(o, p), h: (I.h ?? 1) * 100 * sc * (0.65 + 0.7 * r()), s: r(), o: el("path", { fill: r() < 0.5 ? "#f2762a" : "#ee6422", stroke: "#a8380f", "stroke-width": 1.1, opacity: 0 }, BG), i: el("path", { fill: "#ffd25a", opacity: 0 }, BG) };
          });
          E.smoke = I.smoke === false ? [] : Array.from({ length: 34 }, (_, j) => ({ e: el("circle", { fill: radial(fd, u + "sm" + j, [[0, "#1f1f22", 0.95], [0.65, "#2a2a2e", 0.6], [1, "#333338", 0]]), opacity: 0 }, FG), j, s: r() }));
          }
        }
        return E;
      },
      draw(E, o, t, on) {
        const k = fsK(o), c = fsFrom(o), R = fsR(o, t), I = o.ignite, ed = o.edge ?? 0.06, ph = (o.seed ?? 0) * 1.7 + 0.4;
        E.G.setAttribute("opacity", on && t >= (o.at ?? 0) ? 1 : 0);
        if (E.c13) E.c13.setAttribute("opacity", on && t >= (o.at ?? 0) ? 1 : 0); // M13 char layer
        if (!on) { if (E.fl) { E.fl.forEach((F) => { if (F.U) (E.m17 ? F17 : F13).hideU(F.U); else { F.o.setAttribute("opacity", 0); F.i.setAttribute("opacity", 0); } }); if (E.emb) E.emb.forEach((P) => P.e.setAttribute("opacity", 0)); E.smoke.forEach((P) => P.e.setAttribute("opacity", 0)); if (E.glow) E.glow.setAttribute("opacity", 0); if (E.ring) E.ring.setAttribute("opacity", 0); } if (E.rows30) E.rows30.forEach((R) => { for (const e of Object.values(R.el)) e.setAttribute("opacity", 0); }); if (E.bed30) E.bed30.setAttribute("opacity", 0); return; }
        const bd = fsBlob(c, Math.max(1, R), k, ed, ph, t); E.blobC.setAttribute("d", bd); E.edgeL.setAttribute("d", bd);
        if (E.sheen) E.lg.setAttribute("gradientTransform", `translate(${r3(Math.sin(t * 0.21) * 0.15)},0) rotate(${r1(8 + Math.sin(t * 0.13) * 6)})`);
        if (E.irOff) { E.irOff.setAttribute("dx", r1(t * 6 + Math.sin(t * 0.3) * 10)); E.irOff.setAttribute("dy", r1(t * 1.2)); } // motion 30: the film drifts
        E.glints.forEach((G) => { const tw = Math.max(0, Math.sin(t * 1.3 + G.ph)); G.e.setAttribute("cx", r1(G.x + Math.sin(t * 0.3 + G.ph) * 12)); G.e.setAttribute("cy", r1(G.y)); G.e.setAttribute("rx", r1(G.w * (0.5 + 0.5 * tw))); G.e.setAttribute("ry", r1(1.6 + tw * 1.4)); G.e.setAttribute("opacity", r3(0.5 * tw * tw)); });
        if (!I) return;
        const ia = I.at ?? 0, die = I.die ? 1 - smooth(clamp((t - I.die[0]) / (I.die[1] ?? 2), 0, 1)) : 1, fF = I.from || c, FR = Math.max(0, (t - ia) * (I.speed ?? 520));
        E.fireC.setAttribute("d", t >= ia ? fsBlob(fF, Math.max(1, FR), k, 0.05, ph + 2, t) : "M0,0");
        E.burnt.setAttribute("opacity", o.burnt === false || t < ia ? 0 : 1);
        const Rm = fsRmax(o, fF);
        if (E.ring) { const live = t >= ia && FR < Rm; E.ring.setAttribute("d", live ? fsBlob(fF, Math.max(1, FR), k, 0.05, ph + 2, t) : "M0,0"); E.ring.setAttribute("opacity", live ? r3(0.4 * (1 - FR / Rm * 0.5)) : 0); }
        let lit = 0, sx = 0, sy = 0;
        if (E.m13) { // M13 painted fire
          const src = [], wl = clamp((I.wind ?? 40) / 160, -0.5, 0.5);
          if (E.bed30) { E.bed30.setAttribute("opacity", t >= ia ? r3(die * (0.62 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 2.9))) : 0); const FB = FR - (I.speed ?? 520) * 0.35; E.bedC30.setAttribute("d", FB > 1 ? fsBlob(fF, FB, k, 0.08, ph + 2, t) : "M0,0"); }
          if (E.rows30) { // motion 30: the continuous fire sheet (rows of joined flame fringes)
            const f1 = (v) => String(Math.round(v * 10) / 10), low = I.low ?? 0.45, burn = I.burn ?? 4;
            const grow = (a) => (a < 0.22 ? smooth(a / 0.22) * 1.45 : a < 0.9 ? 1.45 - 0.45 * smooth((a - 0.22) / 0.68) : 1 - (1 - low) * smooth(clamp((a - 0.9) / burn, 0, 1)));
            for (const R of E.rows30) {
              const n = R.xs.length, h = new Array(n), y = R.y, sp = R.sp;
              // the surge at the front (every tongue up), then each settles to its own patch level (`low` × 0 … 1.25, ≈ 30 % out) and
              // breathes slowly: dense at the front, low and patchy over the burnt water behind; each tongue flickers at its own rate
              const hAt = (i, a) => { if (a < 0.9) return grow(a); const tg = low * (R.pt[i] ?? 1), k = smooth(clamp((a - 0.9) / burn, 0, 1)); return (1.0 - (1.0 - tg) * k) * (1 - 0.3 * k * (0.5 + 0.5 * Math.sin(t * 1.3 + R.ph[i]))); };
              for (let i = 0; i < n; i++) { const ti = R.ti[i], a = ti == null ? -1 : t - ti, fq = R.fq[i] ?? 8; h[i] = a < 0 || die <= 0.01 ? 0 : R.H * R.hv[i] * hAt(i, a) * die * Math.min(1, a / 0.08) * (0.78 + 0.14 * Math.sin(t * fq + R.ph[i]) + 0.08 * Math.sin(t * fq * 2.3 + R.ph[i] * 1.7)); }
              const drop = (x, yy, r) => `M${f1(x)},${f1(yy - 3.2 * r)} C${f1(x + 0.3 * r)},${f1(yy - 1.7 * r)} ${f1(x + r)},${f1(yy - 0.8 * r)} ${f1(x + r)},${f1(yy)} A${f1(r)},${f1(r)} 0 0 1 ${f1(x - r)},${f1(yy)} C${f1(x - r)},${f1(yy - 0.8 * r)} ${f1(x - 0.3 * r)},${f1(yy - 1.7 * r)} ${f1(x)},${f1(yy - 3.2 * r)} Z`;
              const build = (kh) => {
                let d = "", i = 0, fl = ""; const thr = Math.max(0.8, R.H * 0.22 * kh), yb = (q) => y + R.yj[q], hw = (q) => sp * 0.36 * (R.wv[q] || 1);
                while (i < n) {
                  if (!(h[i] * kh > thr)) { i++; continue; }
                  let j = i, ymax = yb(i); while (j + 1 < n && h[j + 1] * kh > thr) { j++; ymax = Math.max(ymax, yb(j)); }
                  const cw = (q) => Math.min(hw(q), h[q] * kh * 0.42 + 1), x0 = R.xs[i] - cw(i) * 1.4, x1 = R.xs[j] + cw(j) * 1.4; let px = x0, py = yb(i), hm = 0; for (let q = i; q <= j; q++) hm = Math.max(hm, h[q] * kh); d += `M${f1(x0)},${f1(py)}`;
                  for (let q = i; q <= j; q++) {
                    const hh = h[q] * kh, w = Math.min(hw(q), hh * 0.42 + 1), sw = (wl + 0.35 * Math.sin(t * (3.4 + R.hv[q] * 2) + R.ph[q])) * w * 1.4 * Math.min(1, hh / (R.H * kh + 1)), tx = R.xs[q] + sw, ty = yb(q) - hh;
                    d += ` C${f1(px + (tx - px) * 0.1)},${f1(py - (py - ty) * 0.5)} ${f1(tx - w)},${f1(ty + hh * 0.34)} ${f1(tx)},${f1(ty)}`;
                    const fv = (R.ph[q] * 0.37) % 1, vx = q < j ? (R.xs[q] + R.xs[q + 1]) / 2 : x1, vy = q < j ? (yb(q) + yb(q + 1)) / 2 - Math.min(hh, h[q + 1] * kh) * (R.mg[q] && hh > R.H * kh * 0.6 ? 0.7 + 0.18 * fv : 0.16 + 0.32 * fv) : yb(j);
                    d += ` C${f1(tx + w)},${f1(ty + hh * 0.34)} ${f1(vx - (vx - tx) * 0.1)},${f1(vy - (vy - ty) * 0.5)} ${f1(vx)},${f1(vy)}`;
                    px = vx; py = vy;
                    // a tall lick throws a flick: a tip breaks off and rises, shrinking (not every cycle)
                    if (kh === 1 && R.tl[q] && hh > R.H * 0.5) { const per = 0.45 + 0.35 * ((R.ph[q] * 0.53) % 1), cy = Math.floor(t / per + R.ph[q]), u = (t / per + R.ph[q]) % 1; if (((R.ph[q] * 13 + cy * 0.37) % 1) < 0.6) fl += " " + drop(tx + wl * w * 2 * u + Math.sin(t * 7 + R.ph[q]) * w * 0.2, ty - hh * 0.06 - u * hh * 0.45, Math.max(1, w * 0.42 * (1 - u * 0.65))); }
                  }
                  d += ` Q${f1((x0 + x1) / 2)},${f1(ymax + Math.min(sp * 0.2, hm * 0.12))} ${f1(x0)},${f1(yb(i))}Z`;
                  i = j + 1;
                }
                return d + fl;
              };
              const dO = build(1), on3 = dO ? 1 : 0;
              R.el.l.setAttribute("d", dO || "M0,0"); R.el.o.setAttribute("d", dO || "M0,0"); R.el.m.setAttribute("d", on3 ? build(0.64) || "M0,0" : "M0,0"); R.el.c.setAttribute("d", on3 ? build(0.32) || "M0,0" : "M0,0");
              R.el.l.setAttribute("opacity", on3 * 0.95); R.el.o.setAttribute("opacity", on3 * 0.97); R.el.m.setAttribute("opacity", on3 * 0.95); R.el.c.setAttribute("opacity", on3 * 0.55);
            }
          }
          E.fl.forEach((F, i) => {
            const a = F.ti == null ? -1 : t - F.ti;
            if (a < 0 || die <= 0.01) { (E.m17 ? F17 : F13).hideU(F.U); return; }
            if (E.rows30 && (i % 3 !== 0 || (a > 1.2 && Math.sin(F.p[0] * 0.012 + F.p[1] * 0.047 + (o.seed ?? 0) * 2.1) + 0.7 * Math.sin(F.p[0] * 0.029 - F.p[1] * 0.083 + 1.7) < -0.1))) { (E.m17 ? F17 : F13).hideU(F.U); return; } // motion 30: over the rows only every third unit burns (the taller licks), and none in a burnt-out patch
            lit++; sx += F.p[0]; sy += F.p[1];
            const low = I.low ?? 0.45, ov = E.m17 ? 1.12 : 1.3, grow = a < 0.3 ? smooth(a / 0.3) * ov : a < 0.8 ? ov - (E.m17 ? 0.12 : 0.3) * smooth((a - 0.3) / 0.5) : 1 - (1 - low) * smooth(clamp((a - 0.8) / (I.burn ?? 4), 0, 1));
            const hh = F.h * grow * die, bw = F.h * (E.m17 ? 0.27 : 0.4) * (I.w ?? 1) * (0.85 + 0.3 * grow / ov);
            (E.m17 ? F17 : F13).drawU(F.U, F.p[0], F.p[1], bw, hh, t + i * 0.37, F.s, wl, Math.min(1, a / 0.12));
            if (i % 2 === 0) src.push({ x: F.p[0], y: F.p[1], h: hh });
          });
          F13.drawEmbers(E.emb, src, t, ia, I.wind ?? 40, die, E.bb.join(","));
          if (E.glow) { const bb = E.bb, fr = lit / Math.max(1, E.fl.length); E.glow.setAttribute("cx", r1(lit ? sx / lit : (bb[0] + bb[2]) / 2)); E.glow.setAttribute("cy", r1(lit ? sy / lit - 60 : bb[1])); E.glow.setAttribute("rx", r1((bb[2] - bb[0]) * (0.4 + 0.45 * fr))); E.glow.setAttribute("ry", r1((bb[3] - bb[1]) * 1.3 + 260 * fr)); E.glow.setAttribute("opacity", r3(0.62 * Math.min(1, fr * 3) * die * (0.88 + 0.12 * Math.sin(t * 9) * Math.sin(t * 3.1)))); }
          const per = 4.2;
          E.smoke.forEach((P) => {
            const tt = t - ia - P.s * per; if (tt < 0) { P.e.setAttribute("opacity", 0); return; }
            const cyc = Math.floor(tt / per), age = (tt % per) / per, rr = rng(hash("fsm" + P.j + ":" + cyc)), cand = E.fl.filter((F) => F.ti != null && F.ti <= ia + P.s * per + cyc * per);
            if (!cand.length) { P.e.setAttribute("opacity", 0); return; }
            const F = cand[Math.floor(rr() * cand.length)], h = F.h;
            // H2-E036 fix pass: `ignite.smokeClear: { box: [x0, y0, x1, y1], at? }` — from `at` (an in-shot cut) no smoke rises from the flames
            // inside box (a reframe on the figures there is not lost under the smoke); every other puff is unchanged
            const SC = I.smokeClear; if (SC && t >= (SC.at ?? -1e9) && F.p[0] >= SC.box[0] && F.p[0] <= SC.box[2] && F.p[1] >= SC.box[1] && F.p[1] <= SC.box[3]) { P.e.setAttribute("opacity", 0); return; }
            P.e.setAttribute("cx", r1(F.p[0] + (I.wind ?? 40) * age * per * (0.8 + 0.6 * rr()) + Math.sin(t * 0.7 + P.j) * 14));
            P.e.setAttribute("cy", r1(F.p[1] - h * (0.9 + 6.2 * age)));
            P.e.setAttribute("r", r1(h * (0.42 + 2.1 * age) * (0.8 + 0.4 * rr())));
            P.e.setAttribute("opacity", r3(0.8 * Math.min(1, age * 6) * Math.min(1, (1 - age) * 2.2) * (0.45 + 0.55 * die)));
          });
          return;
        }
        E.fl.forEach((F, i) => {
          const a = F.ti == null ? -1 : t - F.ti;
          if (a < 0 || die <= 0.01) { F.o.setAttribute("opacity", 0); F.i.setAttribute("opacity", 0); return; }
          lit++; sx += F.p[0]; sy += F.p[1];
          const low = I.low ?? 0.45, grow = a < 0.3 ? smooth(a / 0.3) * 1.3 : a < 0.8 ? 1.3 - 0.3 * smooth((a - 0.3) / 0.5) : 1 - (1 - low) * smooth(clamp((a - 0.8) / (I.burn ?? 4), 0, 1)), fl = 0.8 + 0.2 * Math.sin(t * (7 + F.s * 6) + F.s * 30) + 0.08 * Math.sin(t * (19 + F.s * 9) + i);
          const hh = F.h * grow * fl * die, bw = F.h * 0.3 * (I.w ?? 1), sw = Math.sin(t * (4 + F.s * 3) + i * 1.7) * bw * 0.5;
          F.o.setAttribute("d", tongueC(F.p[0], F.p[1], bw, hh, sw)); F.i.setAttribute("d", tongueC(F.p[0], F.p[1], bw * 0.45, hh * 0.5, sw * 0.6));
          F.o.setAttribute("opacity", 0.93); F.i.setAttribute("opacity", 0.95);
        });
        if (E.glow) { const bb = E.bb, fr = lit / Math.max(1, E.fl.length); E.glow.setAttribute("cx", r1(lit ? sx / lit : (bb[0] + bb[2]) / 2)); E.glow.setAttribute("cy", r1(lit ? sy / lit - 60 : bb[1])); E.glow.setAttribute("rx", r1((bb[2] - bb[0]) * (0.35 + 0.4 * fr))); E.glow.setAttribute("ry", r1((bb[3] - bb[1]) * 1.2 + 220 * fr)); E.glow.setAttribute("opacity", r3(0.55 * Math.min(1, fr * 3) * die * (0.9 + 0.1 * Math.sin(t * 9)))); }
        const per = 3.4;
        E.smoke.forEach((P) => {
          const tt = t - ia - P.s * per; if (tt < 0) { P.e.setAttribute("opacity", 0); return; }
          const cyc = Math.floor(tt / per), age = (tt % per) / per, rr = rng(hash("fsm" + P.j + ":" + cyc)), cand = E.fl.filter((F) => F.ti != null && F.ti <= ia + P.s * per + cyc * per);
          if (!cand.length) { P.e.setAttribute("opacity", 0); return; }
          const F = cand[Math.floor(rr() * cand.length)], h = F.h;
          P.e.setAttribute("cx", r1(F.p[0] + (I.wind ?? 40) * age * per + Math.sin(t * 0.8 + P.j) * 10)); P.e.setAttribute("cy", r1(F.p[1] - h * (0.7 + 4.2 * age)));
          P.e.setAttribute("r", r1(h * (0.35 + 1.5 * age))); P.e.setAttribute("opacity", r3(0.78 * Math.sin(Math.min(1, age * 1.2) * Math.PI) * (0.4 + 0.6 * die)));
        });
      },
    };
    Object.defineProperty(OBJ, "__fs_band", { enumerable: false, value: { make: () => ({}), draw: () => {} } }); // a depth band of a fuel_sheet's flames (sorted)
    // crowd kill `{ fire: "<fuel_sheet id>" }` (hooked in crowdKills: opt-in)
    Object.defineProperty(OBJ, "__fireKills", { enumerable: false, value: (C, members, W, out, stateOf, styleOf) => {
      const S = CUR, ob = S && S.objs.find((x) => x.o.type === "fuel_sheet" && x.o.id === W.fire), o = ob && ob.o; if (!o || !o.ignite) return;
      const I = o.ignite, f = I.from || fsFrom(o), span = fsRmax(o, f) / (I.speed ?? 520) + (o.dur ?? 4) + 1.5, frac = W.frac ?? 1;
      members.forEach((m, i) => {
        if (out[i] != null || ((m.ph * 613.7) % 1) >= frac) return;
        for (let tt = I.at; tt <= I.at + span; tt += 0.08) {
          const p = stateOf(C, m, tt), ta = fsIgnAt(o, [p.x, p.y]);
          if (ta != null && ta <= tt) { out[i] = { t: tt + ((m.ph * 131.7) % 1) * (W.jitter ?? 0.25), style: W.style && W.style !== "mix" ? W.style : styleOf(m.ph), fx: W.fx !== false, dur: W.fall ?? 0.8 }; break; }
        }
      });
    } });

    // ================================================================ (4) fire_sectors — interlocking fields of fire from a firing line
    // { type: "fire_sectors", shooters: [[x, y], …] (each rifle on the rail, NEAR), far: [[x0, y0], [x1, y1]] (the far edge the sectors
    //   reach, split evenly — or ends: [[x, y], …] n + 1 points), overlap? (0.15 of a sector each side: neighbours overlap), at?, until?,
    //   grow? (0.9 s: the wedges draw out from the rail), colors? (["#ffd34a", "#8fd8ff"] alternate), alpha? (0.12), lines?: true (dashed
    //   sector edges), hold?: [[x, y], …] (the line the herd breaks against: dashed white), actors?: ["<key>", …] (sector i flares for a
    //   moment at each round that actor's `gunfire` fires), flash? (0.2 extra alpha) } — on the ground, behind the figures.
    OBJ.fire_sectors = {
      make(g, o) {
        const n = (o.shooters || []).length, E = { G: el("g", { opacity: 0 }, g) };
        E.w = Array.from({ length: n }, (_, i) => el("path", { fill: (o.colors || ["#ffd34a", "#8fd8ff"])[i % (o.colors || [0, 0]).length], opacity: o.alpha ?? 0.12 }, E.G));
        E.ln = o.lines === false ? null : el("path", { fill: "none", stroke: "#fff8dc", "stroke-width": 2.2, "stroke-dasharray": "14 10", opacity: 0.55 }, E.G);
        E.hold = o.hold ? el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 3.4, "stroke-dasharray": "22 14", opacity: 0 }, E.G) : null;
        return E;
      },
      draw(E, o, t, on) {
        const a = o.at ?? 0, fade = smooth(clamp((t - a) / 0.5, 0, 1)), sh = o.shooters || [], n = sh.length;
        E.G.setAttribute("opacity", on && n ? r3(fade) : 0); if (!on || !n) return;
        const ends = o.ends || Array.from({ length: n + 1 }, (_, i) => [lerp(o.far[0][0], o.far[1][0], i / n), lerp(o.far[0][1], o.far[1][1], i / n)]);
        const gr = smooth(clamp((t - a) / (o.grow ?? 0.9), 0, 1)), ov = o.overlap ?? 0.15;
        if (!E.shots && o.actors && o._stage) E.shots = o.actors.map((key) => { const ts = []; for (const ob of o._stage.objs) if (ob.o.type === "gunfire" && ob.o.actor === key) ts.push(...shotTimes(ob.o)); return ts; });
        let ln = "";
        sh.forEach((P, i) => {
          const q0 = ends[i], q1 = ends[i + 1], dx = q1[0] - q0[0], dy = q1[1] - q0[1];
          const A = [q0[0] - dx * ov, q0[1] - dy * ov], Bp = [q1[0] + dx * ov, q1[1] + dy * ov], L = (q) => [lerp(P[0], q[0], gr), lerp(P[1], q[1], gr)];
          E.w[i].setAttribute("d", polyD([P, L(A), L(Bp)]));
          const fl = E.shots && E.shots[i] && E.shots[i].some((s) => t >= s && t < s + 0.12);
          E.w[i].setAttribute("opacity", r3((o.alpha ?? 0.12) + (fl ? o.flash ?? 0.2 : 0)));
          ln += `M${pp(P)} L${pp(L(A))} M${pp(P)} L${pp(L(Bp))} `;
        });
        if (E.ln) E.ln.setAttribute("d", ln);
        if (E.hold) { E.hold.setAttribute("d", "M" + o.hold.map(pp).join(" L")); E.hold.setAttribute("opacity", r3(0.7 * smooth(clamp((t - a - (o.grow ?? 0.9)) / 0.4, 0, 1)))); }
      },
    };

    // ================================================================ (5) strip_curtain — hanging steel / PVC flaps in a doorway
    // { type: "strip_curtain", quad: [tl, tr, br, bl] (the curtain plane, measured: top rail + the strips' bottom ends), n? (9), color?
    //   ("#5d666e"), alpha? (1; clear PVC ≈ 0.5), inside?: "<colour>" | false (filled behind the strips — covers the painted ones; daylight
    //   beyond: a light colour), part?: true (any actor / crowd member whose feet are inside the doorway's span pushes the strips aside),
    //   reach? (px, 60: how far a body pushes), burst?: t | [t…] (they fling apart and swing back), sway? (px, 2), dir? (1), z?, layer? }
    // Sorted with the figures at the bottom line (z = the lower bottom corner unless given) — a figure passing through shows the strips
    // parted round him.
    OBJ.strip_curtain = {
      make(g, o) {
        const n = o.n ?? 9, E = { G: el("g", {}, g) };
        E.in = o.inside === false ? null : el("path", { d: polyD(o.quad), fill: o.inside || "#1d2226" }, E.G);
        E.st = Array.from({ length: n }, (_, i) => ({ p: el("path", { fill: o.color || "#5d666e", "fill-opacity": o.alpha ?? 1, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, E.G), hl: el("path", { fill: "none", stroke: shadeHex(o.color || "#5d666e", 1.45), "stroke-width": 1.2, opacity: 0.6 }, E.G), i }));
        o._z = o.z ?? Math.max(o.quad[2][1], o.quad[3][1]);
        return E;
      },
      draw(E, o, t, on, S0) {
        adoptC(E, o); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const S = S0 || o._stage, [tl, tr, br, bl] = o.quad, n = E.st.length, wU = 1 / n, reach = o.reach ?? 60;
        const xs = o.quad.map((q) => q[0]), x0 = Math.min(...xs) - reach, x1 = Math.max(...xs) + reach, yTop = Math.min(tl[1], tr[1]), yBot = Math.max(bl[1], br[1]) + 50;
        const bodies = [];
        if (o.part !== false && S) {
          for (const A of Object.values(S.actors || {})) { const c = A.cur; if (c && c.x >= x0 && c.x <= x1 && c.y >= yTop && c.y <= yBot) bodies.push([c.x, (c.rideS || c.sNow || 1)]); }
          for (const cr of S.crowds || []) for (const m of cr.m) { const p = crowdState(cr.C, m, t); if (p && p.x >= x0 && p.x <= x1 && p.y >= yTop && p.y <= yBot) bodies.push([p.x, 1]); }
        }
        const bursts = o.burst == null ? [] : Array.isArray(o.burst) ? o.burst : [o.burst];
        E.st.forEach((T) => {
          const u0 = T.i * wU + wU * 0.06, u1 = (T.i + 1) * wU - wU * 0.06, um = (u0 + u1) / 2;
          const P = (A, B, u) => [lerp(A[0], B[0], u), lerp(A[1], B[1], u)], t0 = P(tl, tr, u0), t1 = P(tl, tr, u1), b0 = P(bl, br, u0), b1 = P(bl, br, u1), bm = P(bl, br, um), sw = Math.abs(b1[0] - b0[0]);
          let dx = Math.sin(t * 1.3 + T.i * 1.9) * (o.sway ?? 2), lift = 0;
          for (const [bx, bs] of bodies) { const d = bm[0] - bx, R = reach * bs + sw; if (Math.abs(d) < R) { const k = 1 - Math.abs(d) / R; dx += Math.sign(d || 1) * k * (R * 0.85); lift += k * 26 * bs; } }
          for (const b of bursts) { const a = t - b; if (a >= 0 && a < 4) dx += (um < 0.5 ? -1 : 1) * (o.dir ?? 1) * sw * 2.6 * Math.exp(-a * 2.1) * Math.cos(a * 6.5 + T.i * 0.35); }
          const d = [dx, -lift], B0 = [b0[0] + d[0], b0[1] + d[1]], B1 = [b1[0] + d[0], b1[1] + d[1]], C0 = [(t0[0] + b0[0]) / 2 + d[0] * 0.25, (t0[1] + b0[1]) / 2], C1 = [(t1[0] + b1[0]) / 2 + d[0] * 0.25, (t1[1] + b1[1]) / 2];
          T.p.setAttribute("d", `M${pp(t0)} Q${pp(C0)} ${pp(B0)} L${pp(B1)} Q${pp(C1)} ${pp(t1)} Z`);
          const tm = P(tl, tr, um), Bm = [(B0[0] + B1[0]) / 2, (B0[1] + B1[1]) / 2], Cm = [(tm[0] + bm[0]) / 2 + d[0] * 0.25, (tm[1] + bm[1]) / 2];
          T.hl.setAttribute("d", `M${pp(tm)} Q${pp(Cm)} ${pp(Bm)}`);
        });
      },
    };

    // ================================================================ (6) cargo_box — a silver ribbed air-cargo / shipping container
    // { type: "cargo_box", id?, x, y (the ground under the middle of its near face), s? (else the plate's scale there), view? ("long" | "end"),
    //   len? (units, long side 330 ≈ 6 m), h? (units, 140), wide? (units, end face 140), depth? (units: the other face seen in 3/4 — + = it
    //   recedes to the right, − to the left; 0 = flat), top? (units: the roof seen from above, 0), color? ("#c3c9ce"), moves?: [{ at, dur, to,
    //   ease? }] (slid / pushed: key the forklift with the same timing), grind?: true (dust + a scrape at the base and a judder while it
    //   moves), tilt?: [[t, deg]], pivot? ([x, 0] units, default the bottom middle), shake?: [[t, dur, amp]], z?, layer? } — sorted with the figures.
    OBJ.cargo_box = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, col = o.color || "#c3c9ce", dark = shadeHex(col, 0.72), end = o.view === "end", L = end ? o.wide ?? 140 : o.len ?? 330, H = o.h ?? 140, dp = o.depth ?? 0, tp = o.top ?? 0;
        E.sh = el("ellipse", { cx: 0, cy: 0, rx: L * 0.55, ry: 5, fill: "#000", opacity: 0.22 }, E.G);
        E.B = el("g", {}, E.G);
        const P = (d, f, w) => el("path", { d, fill: f, stroke: INK, "stroke-width": w ?? 2.4, "stroke-linejoin": "round" }, E.B);
        const x0 = -L / 2, x1 = L / 2, sx = Math.sign(dp) || 1, ax = dp, ay = -Math.abs(dp) * 0.35 - tp;
        if (dp) { const xe = sx > 0 ? x1 : x0; P(`M${xe},0 L${xe},${-H} L${xe + ax},${-H + ay} L${xe + ax},${ay} Z`, shadeHex(col, 0.84)); let rb = ""; for (let k = 1; k < 6; k++) { const u = k / 6; rb += `M${r1(xe + ax * u)},${r1(ay * u)} L${r1(xe + ax * u)},${r1(-H + ay * u)} `; } el("path", { d: rb, stroke: dark, "stroke-width": 1.4, fill: "none" }, E.B); }
        if (tp || dp) P(`M${x0},${-H} L${x1},${-H} L${x1 + ax},${-H + ay} L${x0 + ax},${-H + ay} Z`, shadeHex(col, 1.08));
        P(`M${x0},0 L${x0},${-H} L${x1},${-H} L${x1},0 Z`, col);
        let rib = ""; if (!end) for (let x = x0 + 14; x < x1 - 8; x += 13) rib += `M${r1(x)},${-H + 10} L${r1(x)},-8 `;
        el("path", { d: rib, stroke: dark, "stroke-width": 2, fill: "none" }, E.B);
        if (!end) el("path", { d: rib.replace(/M(-?[\d.]+)/g, (m0, a) => `M${r1(+a + 3.5)}`).replace(/L(-?[\d.]+)/g, (m0, a) => `L${r1(+a + 3.5)}`), stroke: shadeHex(col, 1.18), "stroke-width": 1.4, fill: "none" }, E.B);
        P(`M${x0},${-H} L${x1},${-H} L${x1},${-H + 9} L${x0},${-H + 9} Z M${x0},-8 L${x1},-8 L${x1},0 L${x0},0 Z`, shadeHex(col, 0.8), 1.8);
        P(`M${x0},0 L${x0},${-H} L${x0 + 8},${-H} L${x0 + 8},0 Z M${x1 - 8},0 L${x1 - 8},${-H} L${x1},${-H} L${x1},0 Z`, shadeHex(col, 0.78), 1.8);
        if (end) { el("path", { d: `M0,${-H + 9} L0,-8 M${r1(-L * 0.3)},${-H + 12} L${r1(-L * 0.3)},-11 M${r1(-L * 0.12)},${-H + 12} L${r1(-L * 0.12)},-11 M${r1(L * 0.12)},${-H + 12} L${r1(L * 0.12)},-11 M${r1(L * 0.3)},${-H + 12} L${r1(L * 0.3)},-11`, stroke: "#4f565c", "stroke-width": 2.6, fill: "none" }, E.B); el("path", { d: `M${r1(-L * 0.36)},${r1(-H * 0.45)} L${r1(-L * 0.06)},${r1(-H * 0.45)} M${r1(L * 0.06)},${r1(-H * 0.45)} L${r1(L * 0.36)},${r1(-H * 0.45)}`, stroke: "#4f565c", "stroke-width": 3, fill: "none" }, E.B); }
        if (o.grind) { const r = rng(hash(sid(id, "cb"))); E.dust = Array.from({ length: 10 }, () => ({ c: el("circle", { fill: "#b8b1a2", opacity: 0 }, g), u: r(), v: r() })); E.scr = el("path", { fill: "none", stroke: "#6f6a60", "stroke-width": 2, opacity: 0 }, g); }
        E.L = L; o._z = o.z ?? o.y;
        return E;
      },
      draw(E, o, t, on, S0) {
        adoptC(E, o); const S = S0 || o._stage, [x, y] = tractorAt(o, t), s = o.s || (S ? scaleAt(S.plate, y, x) : 1);
        o._z = o.z ?? y;
        const mv = (o.moves || []).some((m) => t >= m.at && t < m.at + (m.dur || 2));
        let jx = 0, jy = 0; if (o.grind && mv) { jx = Math.sin(t * 61) * 1.2; jy = -Math.abs(Math.sin(t * 47)) * 1.4; }
        for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; jx += Math.sin((t - a) * 58) * (amp ?? 2) * k; jy += Math.cos((t - a) * 47) * (amp ?? 2) * 0.4 * k; }
        const tl = kvC(o.tilt, t, 0), pv = o.pivot || [0, 0];
        E.G.setAttribute("transform", `translate(${r1(x + jx)},${r1(y + jy)}) scale(${r3(s)})` + (tl ? ` rotate(${r1(tl)},${pv[0]},${pv[1]})` : ""));
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (E.dust) {
          E.dust.forEach((D, i) => { const ph = (t * 1.6 + D.u) % 1, show = on && mv; D.c.setAttribute("cx", r1(x + (D.u - 0.5) * E.L * s + (ph - 0.5) * 30 * s)); D.c.setAttribute("cy", r1(y - ph * 30 * s)); D.c.setAttribute("r", r1((6 + 16 * ph) * s)); D.c.setAttribute("opacity", show ? r3(0.5 * (1 - ph)) : 0); void i; });
          E.scr.setAttribute("d", `M${r1(x - E.L * 0.5 * s)},${r1(y + 1)} L${r1(x + E.L * 0.5 * s)},${r1(y + 1)}`); E.scr.setAttribute("opacity", on && mv ? 0.6 : 0);
        }
      },
    };

    // ================================================================ (7) plate_patch `bulge` / `thumps` — a painted thing pushed from behind
    // plate_patch { region, from: [0, 0], bulge?: px | [[t, px]] (the patch swells outward by that many px at its edge — the steel door
    //   bowing toward the camera), thumps?: [t…] | [[t, px]] (a shove from behind: a quick swell of 6 px (or px) that springs back),
    //   pivot?: [x, y] (the centre it swells from, default the region's centre) } — the door, its window and handle are all cut from the plate.
    if (OBJ.plate_patch) {
      const pq0 = OBJ.plate_patch;
      OBJ.plate_patch = { ...pq0, draw: (E, o, t, on, S) => {
        pq0.draw(E, o, t, on, S);
        if ((o.bulge == null && !o.thumps) || !E || !E.img) return;
        const P = o.region || (o.box ? [[o.box[0], o.box[1]], [o.box[2], o.box[3]]] : [[0, 0], [1, 1]]), bb = bboxC(P), c = o.bulgeAt || [(bb[0] + bb[2]) / 2, bb[3]], half = Math.max(8, Math.min(bb[2] - bb[0], bb[3] - bb[1]) / 2);
        let px = kvC(o.bulge, t, 0);
        for (const th of o.thumps || []) { const [tt, amp] = Array.isArray(th) ? th : [th, 6], a = t - tt; if (a >= 0 && a < 0.8) px += amp * (a < 0.07 ? a / 0.07 : Math.exp(-(a - 0.07) * 7) * Math.cos((a - 0.07) * 18)); }
        const cur = o.shake || o.rock ? E.img.getAttribute("transform") || "" : E.base || "";
        if (!px) { E.img.setAttribute("transform", cur); return; }
        const k = 1 + px / half, ky = 1 + (0.5 * px) / half; // swells from its foot (stays on the floor), less in height
        E.img.setAttribute("transform", `translate(${r1(c[0])},${r1(c[1])}) scale(${r3(k)},${r3(ky)}) translate(${r1(-c[0])},${r1(-c[1])}) ${cur}`);
      } };
    }

    // ================================================================ (8) drone_hud + cams feed `hud: "drone"` — the drone camera's OSD
    // { type: "drone_hud", at?, until?, alt? (m, number | [[t, m]], 120), bat? (%, number | [[t, %]], 78), speed? (m/s, 0), heading? (deg |
    //   [[t, deg]], 40), clock? ("15:10:00", ticks), label? ("DRONE 1"), rec?: true, size? (1), color? ("#f2f6f2") } — fixed over the camera
    //   (the camera may drift under it): corner brackets, a centre reticle, a compass tape, REC + clock, battery, ALT / SPD, GPS bars.
    //   Tablet: `tablet_ui { app: "cams", feeds: [{ label, scene | shot, hud: "drone", alt?, bat?, heading?, tint: false, scan: false,
    //   noise: false, vignette: false, rec: false, grade: false }] }` puts the same OSD on that tile.
    const clockC = (c, t) => { const m = /^(\d+):(\d+)(?::(\d+))?$/.exec(c || "15:10:00"); if (!m) return c || ""; let s = +m[1] * 3600 + +m[2] * 60 + +(m[3] || 0) + Math.floor(t); s %= 86400; const z = (v) => String(v).padStart(2, "0"); return `${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`; };
    function hudMake(G, o) {
      const H = { G }, c = o.color || "#f2f6f2", T = (x, y, fs, anchor) => { const e = el("text", { x, y, "font-size": fs, fill: c, "font-family": "IBM Plex Mono, monospace", "font-weight": 600, "text-anchor": anchor || "start", stroke: "#000", "stroke-width": 0.35, "paint-order": "stroke" }, G); return e; };
      H.br = el("path", { fill: "none", stroke: c, "stroke-width": 3, opacity: 0.9 }, G);
      H.ret = el("path", { fill: "none", stroke: c, "stroke-width": 2, opacity: 0.9 }, G);
      H.tape = el("path", { fill: "none", stroke: c, "stroke-width": 1.6, opacity: 0.85 }, G);
      H.rec = el("circle", { r: 7, fill: "#ff3b30" }, G);
      H.tRec = T(0, 0, 18); H.tClk = T(0, 0, 18); H.tBat = T(0, 0, 18, "end"); H.tAlt = T(0, 0, 20); H.tLab = T(0, 0, 16); H.tHd = T(0, 0, 16, "middle"); H.tGps = T(0, 0, 16, "end");
      H.bat = el("path", { fill: "none", stroke: c, "stroke-width": 2 }, G); H.batF = el("path", { fill: c }, G);
      H.tRec.textContent = "REC"; H.tLab.textContent = o.label || "DRONE 1"; H.tGps.textContent = "GPS 14 SAT";
      return H;
    }
    function hudDraw(H, o, t, w, h, k) {
      const m = 34 * k, L = 60 * k, fsz = (v) => r1(v * k);
      H.br.setAttribute("d", `M${r1(m)},${r1(m + L)} L${r1(m)},${r1(m)} L${r1(m + L)},${r1(m)} M${r1(w - m - L)},${r1(m)} L${r1(w - m)},${r1(m)} L${r1(w - m)},${r1(m + L)} M${r1(w - m)},${r1(h - m - L)} L${r1(w - m)},${r1(h - m)} L${r1(w - m - L)},${r1(h - m)} M${r1(m + L)},${r1(h - m)} L${r1(m)},${r1(h - m)} L${r1(m)},${r1(h - m - L)}`);
      H.br.setAttribute("stroke-width", r1(3 * k));
      const cx = w / 2, cy = h / 2, a = 22 * k, b = 9 * k;
      H.ret.setAttribute("d", `M${r1(cx - a)},${r1(cy)} L${r1(cx - b)},${r1(cy)} M${r1(cx + b)},${r1(cy)} L${r1(cx + a)},${r1(cy)} M${r1(cx)},${r1(cy - a)} L${r1(cx)},${r1(cy - b)} M${r1(cx)},${r1(cy + b)} L${r1(cx)},${r1(cy + a)}`); H.ret.setAttribute("stroke-width", r1(2 * k));
      const hd = kvC(o.heading, t, 40), tw = 360 * k, ty = m + 22 * k; let tp = `M${r1(cx - tw / 2)},${r1(ty)} L${r1(cx + tw / 2)},${r1(ty)} `;
      for (let d = Math.ceil((hd - 45) / 5) * 5; d <= hd + 45; d += 5) { const x = cx + ((d - hd) / 45) * (tw / 2), long = d % 15 === 0; tp += `M${r1(x)},${r1(ty)} L${r1(x)},${r1(ty + (long ? 12 : 6) * k)} `; }
      tp += `M${r1(cx)},${r1(ty + 14 * k)} L${r1(cx - 6 * k)},${r1(ty + 24 * k)} L${r1(cx + 6 * k)},${r1(ty + 24 * k)} Z`;
      H.tape.setAttribute("d", tp); H.tape.setAttribute("stroke-width", r1(1.6 * k));
      const hh = ((Math.round(hd) % 360) + 360) % 360; H.tHd.textContent = String(hh).padStart(3, "0") + "°"; H.tHd.setAttribute("x", r1(cx)); H.tHd.setAttribute("y", r1(ty + 42 * k)); H.tHd.setAttribute("font-size", fsz(16));
      const x0 = m + 14 * k, y0 = m + 28 * k;
      H.rec.setAttribute("cx", r1(x0 + 6 * k)); H.rec.setAttribute("cy", r1(y0 - 6 * k)); H.rec.setAttribute("r", r1(7 * k)); H.rec.setAttribute("opacity", o.rec === false ? 0 : (t * 1.3) % 1 < 0.55 ? 1 : 0.2);
      H.tRec.setAttribute("x", r1(x0 + 18 * k)); H.tRec.setAttribute("y", r1(y0)); H.tRec.setAttribute("font-size", fsz(18)); H.tRec.setAttribute("opacity", o.rec === false ? 0 : 1);
      H.tClk.textContent = clockC(o.clock, t); H.tClk.setAttribute("x", r1(x0 + 66 * k)); H.tClk.setAttribute("y", r1(y0)); H.tClk.setAttribute("font-size", fsz(18));
      const bat = Math.round(clamp(kvC(o.bat, t, 78), 0, 100)), bx = w - m - 14 * k, by = y0;
      H.tBat.textContent = bat + "%"; H.tBat.setAttribute("x", r1(bx - 46 * k)); H.tBat.setAttribute("y", r1(by)); H.tBat.setAttribute("font-size", fsz(18));
      H.bat.setAttribute("d", `M${r1(bx - 38 * k)},${r1(by - 14 * k)} L${r1(bx - 4 * k)},${r1(by - 14 * k)} L${r1(bx - 4 * k)},${r1(by + 1 * k)} L${r1(bx - 38 * k)},${r1(by + 1 * k)} Z M${r1(bx - 2 * k)},${r1(by - 9 * k)} L${r1(bx)},${r1(by - 9 * k)} L${r1(bx)},${r1(by - 4 * k)} L${r1(bx - 2 * k)},${r1(by - 4 * k)}`);
      H.bat.setAttribute("stroke-width", r1(2 * k));
      const fw = 30 * k * bat / 100; H.batF.setAttribute("d", `M${r1(bx - 36 * k)},${r1(by - 12 * k)} L${r1(bx - 36 * k + fw)},${r1(by - 12 * k)} L${r1(bx - 36 * k + fw)},${r1(by - 1 * k)} L${r1(bx - 36 * k)},${r1(by - 1 * k)} Z`); H.batF.setAttribute("fill", bat <= 20 ? "#ff3b30" : o.color || "#f2f6f2");
      const alt = kvC(o.alt, t, 120), spd = kvC(o.speed, t, 0), yb = h - m - 16 * k;
      H.tAlt.textContent = `ALT ${Math.round(alt)} M   SPD ${spd.toFixed(1)} M/S`; H.tAlt.setAttribute("x", r1(m + 14 * k)); H.tAlt.setAttribute("y", r1(yb)); H.tAlt.setAttribute("font-size", fsz(20));
      H.tLab.setAttribute("x", r1(m + 14 * k)); H.tLab.setAttribute("y", r1(yb - 28 * k)); H.tLab.setAttribute("font-size", fsz(16));
      H.tGps.setAttribute("x", r1(w - m - 14 * k)); H.tGps.setAttribute("y", r1(yb)); H.tGps.setAttribute("font-size", fsz(16));
    }
    OBJ.drone_hud = {
      make(g, o, id) {
        const S = o._stage, E = {};
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); ((S && S.cam && S.cam.parentNode) || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        E.svg = svg; E.G = el("g", { opacity: 0 }, svg); E.H = hudMake(E.G, o); void id;
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (on) hudDraw(E.H, o, t - (o.at ?? 0), 1920, 1080, o.size ?? 1.5);
      },
    };
    { // the tablet's camera grid: feeds with `hud: "drone"` get the OSD over their tile (other feeds / grids untouched)
      const APPS = OBJ.__tabApps;
      if (APPS && APPS.cams) {
        const c0 = APPS.cams;
        APPS.cams = {
          make(G, W, H, o, id) {
            const E = c0.make(G, W, H, o, id);
            if (E && E.cells && (o.feeds || []).some((f) => f && f.hud === "drone")) E.cells.forEach((C) => { if (C.F && C.F.hud === "drone") { C.hud = hudMake(el("g", {}, C.in), C.F); C.hud.tLab.setAttribute("opacity", 0); } });
            return E;
          },
          draw(E, o, t, on, S) {
            c0.draw(E, o, t, on, S);
            if (E && E.cells) E.cells.forEach((C) => { if (!C.hud) return; const w = +C.clipR.getAttribute("width"), h = +C.clipR.getAttribute("height"); hudDraw(C.hud, C.F, t, w, h, Math.max(0.35, w / 1920) * (C.F.hudSize ?? 1.6)); });
          },
        };
      }
    }
  }
  // ---- H2-E036 F08 truck crush (motion 13, 2026-11-16) — guide vehicles.md "Trucks run the dead down (motion 13)". A crowd `crush
  // { vehicle }` on a truck pushes front / rear wheel bumps onto the vehicle (vo._b25, as on the tank); every road vehicle that has no
  // bumps keeps its rock exactly as before (no _b25 = no change), and below motion 13 the crush code never targets a truck geometry.
  {
    const bumpAt = (o, t) => { let a = 0; for (const b of o._b25 || []) { const u = t - b.t; if (u >= 0 && u < 0.9) a += b.sg * (b.amp ?? 0.9) * (u < 0.3 ? Math.sin((Math.PI * u) / 0.3) : -0.35 * Math.exp(-(u - 0.3) * 6) * Math.sin(((u - 0.3) * Math.PI) / 0.2)); } const cap = o.bumpMax ?? 2; return Math.max(-cap, Math.min(cap, a)); }; // a packed crowd: many bumps at once never tip it more than ±2°
    for (const k of Object.keys(VEH)) {
      if (k === "tank") continue;
      const M = VEH[k], r0 = M.rock;
      if (!r0 && M.pivotAt) continue; // keeps vehTilt's pivot choice unchanged
      M.rock = function (o, t) { const a = r0 ? r0.call(this, o, t) : 0; return o && o._b25 && o._b25.length ? a + bumpAt(o, t) : a; };
    }
    if (VEH.swat_truck) VEH.swat_truck.crushGeo = { nose: 198, tail: -190, cl: 182, ch: 44, half: 92 };
    // `swing: { at, dur? (0.9), min? (0.16) }` on a side-view road vehicle (motion 13): the U-turn seen from high — the drawing narrows
    // to edge-on and opens out mirrored (cos curve; the side flips at the half-way point), so a truck that faced right ends facing LEFT.
    // The data `face` is unchanged (riders keep their seats: hide them for the swing); continue in the next shot with the opposite face.
    if (OBJ.vehicle) {
      const d0 = OBJ.vehicle.draw;
      OBJ.vehicle.draw = (V, o, t, on, S) => {
        const r = d0(V, o, t, on, S);
        if (o.swing && M13() && V && V.g) {
          const W = o.swing, a = W.at ?? 0, du = W.dur ?? 0.9;
          if (t > a) {
            const u = Math.min(1, (t - a) / du), c = Math.cos(Math.PI * u), k = (c >= 0 ? 1 : -1) * Math.max(W.min ?? 0.16, Math.abs(c));
            const tr = V.g.getAttribute("transform") || "";
            V.g.setAttribute("transform", tr.replace(/scale\(([-\d.]+),([-\d.]+)\)/, (m, sx, sy) => `scale(${(+sx * k).toFixed(3)},${sy})`));
          }
        }
        return r;
      };
    }
  }
  // ---- H2-E036 engine pass B END (stage)