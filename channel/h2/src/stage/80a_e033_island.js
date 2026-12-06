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
    //   Kit 2026-11-23 (E038 MK2: the pile dragged the catwalk + back wall down with it): `drag: false` (the default at motion 42) = the pile
    //   sinks as ONE piece inside its own outline — whatever is painted above the crest (a wall, a catwalk) stays put; the strip it leaves
    //   at the top shows the plate there in deep shadow (or a flat `gap: "#hex"`); `hold: [[x, y], …] | [poly, …]` = parts inside the outline
    //   that stay as painted, in front (a catwalk deck crossing the pile). `drag: true` = the old way at any level.
    function makeHill(g, o) {
      const S = o._stage, E = { G: el("g", {}, g) }, xs = o.poly.map((p) => p[0]), ys = o.poly.map((p) => p[1]);
      E.W = el("g", { "clip-path": clipO(E.G, polyDO(o.poly)) }, E.G);
      E.keep = o.drag === false || (o.drag == null && !!(S && S.m42));
      if (E.keep) {
        const holds = Array.isArray(o.hold) && o.hold.length ? (Array.isArray(o.hold[0][0]) ? o.hold : [o.hold]) : [], hd = holds.map(polyDO).join(" ");
        if (o.gap) el("path", { d: polyDO(o.poly), fill: o.gap }, E.W); // the gap: a flat colour …
        else { const fid = idO("o33k"), f = el("filter", { id: fid, "color-interpolation-filters": "sRGB" }, el("defs", {}, E.W)); el("feColorMatrix", { type: "matrix", values: "0.3 0 0 0 0.012  0 0.28 0 0 0.01  0 0 0.26 0 0.008  0 0 0 1 0" }, f); const gg = el("g", { filter: `url(#${fid})` }, E.W); if (S) plateImage(S, gg, {}); } // … or the unshifted plate in deep shadow (a hollow)
        E.M = el("g", {}, E.W);
        let inner = el("g", { "clip-path": clipO(E.M, polyDO(o.poly)) }, E.M); // the pile moves inside its own outline …
        if (hd) { const cid = idO("o33c"), cp = el("clipPath", { id: cid }, el("defs", {}, E.M)); el("path", { d: "M-6000,-6000L8000,-6000L8000,8000L-6000,8000Z " + hd, "clip-rule": "evenodd" }, cp); inner = el("g", { "clip-path": `url(#${cid})` }, inner); } // … minus `hold`
        if (S) plateImage(S, inner, {});
        if (hd) { const hg = el("g", { "clip-path": clipO(E.W, hd) }, E.W); if (S) plateImage(S, hg, {}); } // `hold` polygons (a catwalk deck across the pile) stay as painted, in front
      }
      else { E.M = el("g", {}, E.W); if (S) plateImage(S, E.M, {}); }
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
      // H2-E045 pass E (motion ≥ 55): a glass leaf painted CLOSED and still shut shows the painting's own frame — the code frame, tint and
      // streak fade in over the first 6 % of the swing (look2 11:31: a grey outlined rectangle over a shut glass ward door)
      if (o._stage && o._stage.m55 && D.painted !== "open") { const k = smooth(clamp(v / 0.06, 0, 1)); L.frame.setAttribute("opacity", f3(k)); L.hi.setAttribute("opacity", f3(0.8 * k)); L.refl.setAttribute("opacity", f3((G.reflect === false ? 0 : 0.16) * k)); L.tint.setAttribute("opacity", f3((G.tintAlpha ?? 0.14) * k)); }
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