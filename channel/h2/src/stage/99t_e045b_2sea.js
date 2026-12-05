  // ================================================================ H2-E045 ENGINE PASS B · 2 · CROWD SEA ON A BRIDGE / IN A FIRE / ON A CURVED BAND (stage,
  // 2026-12-05, no motion level). Guide: pipeline/h2/guide/set-pieces.md "crowd_sea on / kill / band (H2-E045 pass B)". OPT-IN keys on
  // `crowd_sea` (a sea without them draws exactly as before):
  //   ride: "<suspension_bridge id>" (not `on`: that key is every object's visibility window) — the sea rides the deck (its quad = the deck): sways, sags, rolls with it; members slide off the low side
  //     and fall, and all go with the deck when it drops (they vanish below the bridge's `gorge`).
  //   kill: { fire: "<fuel_sheet | path_fire id>" | [ids], front?: { from: [x, y], speed (px/s, 220), at, persp? (0.45) }, frac? (1: share
  //     of the reached that drop), flame? (true: a small flame flick as each one goes), heap? (true: a dark burnt band where they fell),
  //     embers? (true), sink? (0.5 s) } — each member drops when the fire front reaches its feet (members never on the sheet live).
  //   band: { path: [[x, y], …] (the band's centre line, FAR end first), w: px | [far px, near px] } — the members laid on a curved band
  //     (the crowd surging up a curving ramp) instead of the straight quad; `quad` may be left out (made from the band's ends).
  {
    const E45 = (window.H2Stage && window.H2Stage.E045B) || {};
    if (window.H2Stage) window.H2Stage.E045B = E45;
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const hz = (s) => (hash(String(s)) % 100003) / 100003;
    // a band → the arclength table of its centre line
    function bandTab(B) { const P = B.path, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, cum, L: cum[cum.length - 1] || 1 }; }
    function bandAt(T, s) { const d = clamp(s, 0, 1) * T.L; let i = 1; while (i < T.P.length - 1 && T.cum[i] < d) i++; const a = T.P[i - 1], b = T.P[i], k = (d - T.cum[i - 1]) / Math.max(1e-6, T.cum[i] - T.cum[i - 1]), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return { p: [lerp(a[0], b[0], k), lerp(a[1], b[1], k)], n: [-dy / l, dx / l] }; }
    const bandW = (B, v) => (Array.isArray(B.w) ? lerp(B.w[0], B.w[1], v) : B.w ?? 120);
    function quadOfBand(B) { const T = bandTab(B), a = bandAt(T, 0), b = bandAt(T, 1), w0 = bandW(B, 0) / 2, w1 = bandW(B, 1) / 2; const L = (q, w, sgn) => [q.p[0] + sgn * q.n[0] * w, q.p[1] + sgn * q.n[1] * w]; return [L(a, w0, -1), L(a, w0, 1), L(b, w1, 1), L(b, w1, -1)]; }
    function invQuad(Q, p) { // bilinear inverse of [farL, farR, nearR, nearL] → [across 0..1, along 0 far … 1 near]
      let a = 0.5, b = 0.5; const X = (aa, bb) => { const F = [lerp(Q[0][0], Q[1][0], aa), lerp(Q[0][1], Q[1][1], aa)], N = [lerp(Q[3][0], Q[2][0], aa), lerp(Q[3][1], Q[2][1], aa)]; return [lerp(F[0], N[0], bb), lerp(F[1], N[1], bb)]; };
      for (let i = 0; i < 10; i++) { const q = X(a, b), qa = X(a + 1e-3, b), qb = X(a, b + 1e-3), J = [(qa[0] - q[0]) / 1e-3, (qa[1] - q[1]) / 1e-3, (qb[0] - q[0]) / 1e-3, (qb[1] - q[1]) / 1e-3], det = J[0] * J[3] - J[2] * J[1]; if (Math.abs(det) < 1e-9) break; const ex = p[0] - q[0], ey = p[1] - q[1]; a += (J[3] * ex - J[2] * ey) / det; b += (-J[1] * ex + J[0] * ey) / det; }
      return [a, b];
    }
    const members = (E) => E.all || E.P || [];
    // the fire time at each member's feet (lazy: the fuel sheets of a path_fire exist after the mount)
    function fireTimes(E, o, S) {
      if (E._ft45) return E._ft45;
      const K = o.kill, ids = K.fire == null ? [] : Array.isArray(K.fire) ? K.fire : [K.fire], sheets = [];
      for (const id of ids) for (const q of (S && S.objs) || []) if (q.o.type === "fuel_sheet" && (q.o.id === id || String(q.o.id || "").startsWith(id + "#"))) sheets.push(q.o);
      const Fr = K.front, frac = K.frac ?? 1, M = new Map();
      for (const P of members(E)) {
        const x = P.x0 ?? P.x, y = P.y0 ?? P.y; let tI = null;
        for (const so of sheets) { let v = null; try { v = OBJ.fuel_sheet.ignAt(so, x, y); } catch (e) { v = null; } if (Number.isFinite(v) && (tI == null || v < tI)) tI = v; }
        if (Fr && Fr.from) { const v = (Fr.at ?? 0) + Math.hypot(x - Fr.from[0], (y - Fr.from[1]) / (Fr.persp ?? 0.45)) / Math.max(1, Fr.speed ?? 220); if (tI == null || v < tI) tI = v; }
        if (tI != null && hz((o.id || "sea") + ":" + (P.k ?? 0) + ":k") < frac) M.set(P, tI + hz((P.k ?? 0) + "j") * 0.12);
      }
      return (E._ft45 = M);
    }
    const base = OBJ.crowd_sea;
    OBJ.crowd_sea = {
      ...base,
      make(g, o, id) {
        if (o.band && Array.isArray(o.band.path) && o.band.path.length >= 2 && !o.quad) o.quad = quadOfBand(o.band);
        const E = base.make(g, o, id);
        if (o.band && Array.isArray(o.band.path) && o.band.path.length >= 2) { // lay every member onto the curved band
          const T = bandTab(o.band);
          for (const P of members(E)) { const [a, b] = invQuad(o.quad, [P.x, P.y]), q = bandAt(T, clamp(b, 0, 1)), w = bandW(o.band, clamp(b, 0, 1)); P.x = q.p[0] + q.n[0] * (a - 0.5) * w; P.y = q.p[1] + q.n[1] * (a - 0.5) * w; }
          if (E.P) E.P.sort((p, q) => p.y - q.y);
        }
        if (o.ride || o.kill) {
          for (const P of members(E)) { hid(P, "x0", P.x); hid(P, "y0", P.y); }
          if (o.kill) { E.heap45 = el("path", { fill: "#2a2420", stroke: "none", opacity: 0.85 }, null); E.G.insertBefore(E.heap45, E.G.firstChild); E.emb45 = el("path", { fill: "#ff9a3a", stroke: "none" }, E.G); E.fl45 = el("path", { fill: "#ffae2e", stroke: "#c2481a", "stroke-width": 0.6 }, E.G); E.flc45 = el("path", { fill: "#fff1a6", stroke: "none" }, E.G); }
        }
        return E;
      },
      draw(E, o, t, on) {
        if (!(o.ride || o.kill) || !E.G) return base.draw(E, o, t, on);
        const S = o._stage, all = members(E), BR = E45.bridge, bo = o.ride && S ? (S.objs || []).find((q) => q.o.type === "suspension_bridge" && q.o.id === o.ride) : null;
        const dead = new Set(); let heap = "", emb = "", fl = "", flc = "";
        const FT = o.kill && on ? fireTimes(E, o, S) : null, K = o.kill || {}, sinkD = K.sink ?? 0.5;
        for (const P of all) {
          let x = P.x0, y = P.y0;
          if (bo && BR) { const R = BR.move(bo.o, S, [x, y], t, `${o.ride}s${P.k ?? 0}`, P); if (R.gone) { dead.add(P); continue; } x = R.p[0]; y = R.p[1]; }
          const tI = FT ? FT.get(P) : null;
          if (tI != null && t >= tI) {
            const a = t - tI, s = P.sz || 10;
            if (K.heap !== false) heap += `M${f1(x - s * 0.24)},${f1(y)} Q${f1(x)},${f1(y - s * 0.16)} ${f1(x + s * 0.24)},${f1(y)} Z `;
            if (K.embers !== false && a < 5 && Math.sin(t * 11 + (P.k ?? 0) * 1.7) > 0.2) { const r = Math.max(0.5, s * 0.03) * (1 - a / 5); emb += `M${f1(x - r)},${f1(y - s * 0.05)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z `; }
            if (K.flame !== false && a < sinkD + 0.35) { const k = Math.sin(Math.PI * clamp(a / (sinkD + 0.35), 0, 1)), h = s * (0.55 + 0.25 * Math.sin(t * 23 + (P.k ?? 0))) * k, w = s * 0.12 * (0.6 + k * 0.4); if (h > 0.5) { const fx = x + Math.sin(t * 17 + (P.k ?? 0)) * s * 0.03, fy = y - s * 0.1; fl += `M${f1(fx - w)},${f1(fy)} Q${f1(fx - w)},${f1(fy - h * 0.5)} ${f1(fx)},${f1(fy - h)} Q${f1(fx + w)},${f1(fy - h * 0.5)} ${f1(fx + w)},${f1(fy)} Z `; flc += `M${f1(fx - w * 0.45)},${f1(fy)} Q${f1(fx - w * 0.4)},${f1(fy - h * 0.3)} ${f1(fx)},${f1(fy - h * 0.55)} Q${f1(fx + w * 0.4)},${f1(fy - h * 0.3)} ${f1(fx + w * 0.45)},${f1(fy)} Z `; } }
            if (a >= sinkD) { dead.add(P); continue; }
            y += sm(a / sinkD) * s * 0.7; // going down
          }
          P.x = x; P.y = y;
        }
        // draw the living with the base sea (the dropped / fallen ones taken out for this frame), then restore the rest positions
        let saved = null;
        if (dead.size) {
          if (E.L) { saved = E.L.map((Ly) => Ly.rows); E.L.forEach((Ly) => { Ly.rows = Ly.rows.map((r) => r.filter((P) => !dead.has(P))); }); }
          else if (E.P) { saved = E.P; E.P = E.P.filter((P) => !dead.has(P)); }
        }
        try { base.draw(E, o, t, on); } finally {
          if (saved) { if (E.L) E.L.forEach((Ly, i) => { Ly.rows = saved[i]; }); else E.P = saved; }
          for (const P of all) { P.x = P.x0; P.y = P.y0; }
        }
        if (E.heap45) { E.heap45.setAttribute("d", on ? heap : ""); E.emb45.setAttribute("d", on ? emb : ""); E.fl45.setAttribute("d", on ? fl : ""); E.flc45.setAttribute("d", on ? flc : ""); }
      },
    };
    E45.seaFireTimes = (S, o) => { const ob = S && (S.objs || []).find((q) => q.o === o); return ob && ob.E && o.kill ? fireTimes(ob.E, o, S) : null; };
  }
