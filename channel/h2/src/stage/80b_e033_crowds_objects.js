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
      const setDark = (m, kq) => { if (m._c2b === undefined) m._c2b = m.F.g.getAttribute("filter") || null; if (m._c2b) return; /* kit 2026-11-23: a thermal (or any) filter set at mount stays on — the fade still dims them */ const q = Math.round(clamp(kq, 0, 1) * 10); if (m._c2d === q) return; m._c2d = q; if (q <= 0) { if (m.F.g.removeAttribute) m.F.g.removeAttribute("filter"); else m.F.g.setAttribute("filter", ""); } else m.F.g.setAttribute("filter", flt[q - 1]); };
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