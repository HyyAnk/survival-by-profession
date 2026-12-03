  // ================================================================ H2-E043 ENGINE PASS B · 2 · CHAINS: drag chains + the windlass run (stage, 2026-12-04)
  // Guide: pipeline/h2/guide/boats.md "H2-E043 pass B — windlass + drag chains". No motion level: new object types + steps only.
  //   OBJ drag_chain { id, pile: [x, y] (the heap's foot), to: [x, y] | { obj: "<id>", pt?: "<anchor>" } (a plate_piece anchor rides the hull),
  //     slack? (px, 0.6 × the start distance: the chain in the heap), rip? (t | false; default when it pays out fully), heap? (9 loops),
  //     k? (px per unit: link size), color? ("#6b4630"), dust? (true), drag? (true: the torn heap is dragged after the hull) }
  //     — a heap of heavy chain shackled to the hull: as she slides it pays out (the heap shrinks), goes taut and TEARS its pile off its bed
  //       (rust burst, loops thrown, links whipping), then the end is dragged along behind her. H2Stage.E043B.ripTimes(S) = { id: t }.
  //   OBJ windlass_run { id, path: [[x, y]…] (the PAINTED chain: gypsy → hawse pipe), brake?: { x, y, r, tilt? (0.42), rot? (deg), spokes? (6),
  //     color? }, run?: [[t0, t1]] (default: from a brake_release step to the next brake_set), speed? (links/s, 16), stop?: t (the shudder; default
  //     the run's end), sparks?: true | false | [x, y], rust?: true | false | { dir: [dx, dy] }, link? (px), color?, k? }
  //     — moving links over the painted chain, the roar (motion streak), sparks at the gypsy + the hawse, rust blowing across the deck, a shudder
  //       when it stops; the brake handwheel spun loose / heaved shut.
  //   Steps `{ t, brake_release: "<windlass id>" | { obj, dur? } }` / `{ t, brake_set: … }` — both hands on the wheel's rim, a hard spin (release)
  //     / a heave (set); the wheel turns with the hands. The actor stands at the wheel (the planner places it; the hands reach by IK).
  {
    const E43 = (window.H2Stage && window.H2Stage.E043B) || {};
    if (window.H2Stage) window.H2Stage.E043B = E43;
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const rnd = (s) => (hash(String(s)) % 100003) / 100003;
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const circ = (c, rx, ry) => `M${f1(c[0] - rx)},${f1(c[1])} a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(-2 * rx)},0 Z`;
    const ell = (c, rx, ry, a) => { const ca = Math.cos(a), sa = Math.sin(a), pts = []; for (let i = 0; i < 12; i++) { const th = (i / 12) * 2 * Math.PI, x = rx * Math.cos(th), y = ry * Math.sin(th); pts.push([c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]); } return "M" + pts.map((p) => f1(p[0]) + "," + f1(p[1])).join(" L") + " Z"; };
    const P = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const pool = (E, key, g, list) => { const A = E[key] || (E[key] = []); for (let i = 0; i < list.length; i++) { const q = list[i], e = A[i] || (A[i] = P(g, {})); e.setAttribute("d", q.d); e.setAttribute("fill", q.fill || "none"); e.setAttribute("stroke", q.stroke || "none"); e.setAttribute("stroke-width", f1(q.sw ?? 0)); e.setAttribute("opacity", f3(q.op ?? 1)); } for (let i = list.length; i < A.length; i++) A[i].setAttribute("opacity", 0); };
    const INK = "#141414";
    const kOf = (o, S, p) => o.k ?? clamp(scaleAt(S ? S.plate : null, p[1], p[0]), 0.5, 6); // px per figure unit at that point
    // a point spec: [x, y] | { obj, pt?, dx?, dy? } (an object's named point at t)
    function ptAt(S, spec, t) {
      if (Array.isArray(spec)) return spec;
      if (spec && spec.obj && S) { const ob = S.objs.find((x) => x.o.id === spec.obj); if (ob && OBJ[ob.o.type] && OBJ[ob.o.type].point) { const p = OBJ[ob.o.type].point(ob.E, ob.o, spec.pt || "pin", t, S); if (p) return [p[0] + (spec.dx || 0), p[1] + (spec.dy || 0)]; } if (ob && Number.isFinite(ob.o.x)) return [ob.o.x + (spec.dx || 0), (ob.o.y ?? 0) + (spec.dy || 0)]; }
      return null;
    }
    // ---- a chain drawn along a polyline (link dashes), from code: the ink under, the colour over
    function chainLine(list, pts, k, col, op) {
      const d = "M" + pts.map((p) => f1(p[0]) + "," + f1(p[1])).join(" L");
      list.push({ d, stroke: INK, sw: 1.35 * k + 1.1, op }, { d, stroke: col, sw: 1.35 * k, op });
      list.push({ d, stroke: "#2a1d14", sw: 0.5 * k, op: 0.55 * op });
    }

    // ================================================================ drag_chain
    function dcGeo(o, S) {
      if (o._dc43 && o._dc43.S === S) return o._dc43;
      const A = o.pile, B0 = ptAt(S, o.to, 0) || [A[0] + 200, A[1]], d0 = Math.hypot(B0[0] - A[0], B0[1] - A[1]), slack = o.slack ?? d0 * 0.6, L = d0 + slack, dur = S.shotDur || 30;
      let tr = typeof o.rip === "number" ? o.rip : null;
      if (o.rip !== false && tr == null) for (let t = 0; t <= dur + 1e-6; t += 1 / 60) { const B = ptAt(S, o.to, t); if (B && Math.hypot(B[0] - A[0], B[1] - A[1]) >= L) { tr = Math.round(t * 60) / 60; break; } }
      return hid(o, "_dc43", { S, A, d0, slack, L, tr });
    }
    OBJ.drag_chain = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.lo = el("g", {}, E.G); E.hi = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !o.pile) return;
        const G = dcGeo(o, S), A = G.A, B = ptAt(S, o.to, t) || A, k = kOf(o, S, A), col = o.color || "#6b4630", lo = [], hi = [], n = o.heap ?? 9;
        const d = Math.hypot(B[0] - A[0], B[1] - A[1]), ripped = G.tr != null && t >= G.tr, u = [(B[0] - A[0]) / (d || 1), (B[1] - A[1]) / (d || 1)], nrm = [-u[1], u[0]];
        // the heap: shrinks as it pays out (whole before the hull moves)
        const frac = ripped ? 0 : 1 - clamp((d - G.d0) / Math.max(1, G.slack), 0, 1), Wh = 14 * k, Hh = 7 * k;
        lo.push({ d: circ([A[0], A[1] + 0.5 * k], Wh * (0.7 + 0.5 * Math.max(frac, 0.15)), 2.4 * k), fill: "#000", op: 0.28 });
        const loops = (cnt, c, sc, tag, fly) => { for (let i = 0; i < cnt; i++) { const r1 = rnd(tag + i), r2 = rnd(tag + "b" + i), h = (i / Math.max(1, cnt - 1)) * sc; let p = [c[0] + (r1 - 0.5) * Wh * (1.1 - h * 0.7), c[1] - h * Hh - 0.6 * k], a = (r2 - 0.5) * 1.6; if (fly) { const w = fly.v, dir = fly.dir; p = [p[0] + dir[0] * (60 + 90 * r1) * w * k / 4 + (r2 - 0.5) * 40 * w * k / 4, p[1] + dir[1] * (60 + 90 * r1) * w * k / 4 - (90 * r2 * w - 160 * w * w) * k / 4]; a += w * 8 * (r1 - 0.5); if (p[1] > c[1]) p[1] = c[1]; } const e = ell(p, 2.1 * k, 1.05 * k, a); hi.push({ d: e, stroke: INK, sw: 1.2 * k + 1, op: 1 }, { d: e, stroke: col, sw: 1.0 * k, op: 1 }); } };
        if (!ripped) loops(Math.max(1, Math.ceil(n * Math.max(frac, 0.12))), A, Math.max(frac, 0.12), (o.id || "dc") + "h", null);
        // the line: lying out from the heap to the shackle; taut it quivers; after the rip it whips and drags the torn end
        let E0 = A;
        if (ripped) { const v = t - G.tr; E0 = d > G.L ? [B[0] - u[0] * G.L, B[1] - u[1] * G.L] : A; if (o.drag === false) E0 = A; if (v < 1.2) loops(Math.max(2, Math.round(n * 0.6)), A, 0.5, (o.id || "dc") + "f", { v: Math.min(v, 1.2), dir: u }); loops(3, E0, 0.3, (o.id || "dc") + "e", null); }
        const pts = [], N = 16, quiv = !ripped && G.tr != null && t > G.tr - 0.35 ? 1.4 * k * 0.25 * Math.sin(t * 160) : 0, whip = ripped ? 7 * k * Math.exp(-(t - G.tr) * 3.2) : 0;
        for (let i = 0; i <= N; i++) { const s = i / N, p = [E0[0] + (B[0] - E0[0]) * s, E0[1] + (B[1] - E0[1]) * s], w = Math.sin(Math.PI * s) * (quiv + whip * Math.sin(s * 9.4 - (t - (G.tr || 0)) * 38)); pts.push([p[0] + nrm[0] * w, p[1] + nrm[1] * w]); }
        chainLine(lo, pts, k, col, 1);
        // the shackle at the hull
        lo.push({ d: circ(B, 1.7 * k, 1.4 * k), stroke: INK, sw: 1.2 * k + 1 }, { d: circ(B, 1.7 * k, 1.4 * k), stroke: "#8c8f8a", sw: 0.9 * k });
        // rust burst + dust at the rip; a dust trail behind the dragged end
        if (ripped && o.dust !== false) {
          const v = t - G.tr, life = clamp(v / 0.08, 0, 1) * clamp(1 - (v - 0.5) / 1.6, 0, 1);
          for (let i = 0; i < 12; i++) { const r1 = rnd((o.id || "dc") + "r" + i), r2 = rnd((o.id || "dc") + "s" + i), gr = 1 - Math.exp(-v * (2 + r2)); if (life > 0.01) hi.push({ d: circ([A[0] + (r1 - 0.5) * 30 * k * (0.4 + gr), A[1] - (4 + 18 * r2) * k * gr], (3 + 6 * r2 + 6 * gr) * k, (2.4 + 4 * r1 + 4 * gr) * k), fill: i % 3 ? "#8a5f3e" : "#a98b6c", op: 0.4 * life }); }
          if (o.drag !== false && v > 0.2) for (let i = 0; i < 5; i++) { const r1 = rnd((o.id || "dc") + "t" + i), back = (6 + 14 * i) * k; hi.push({ d: circ([E0[0] - u[0] * back + (r1 - 0.5) * 6 * k, E0[1] - 2 * k - r1 * 4 * k], (3 + 2 * i) * k, (2 + 1.4 * i) * k), fill: "#9d8a72", op: 0.22 * clamp(1 - i / 5, 0, 1) }); }
        }
        pool(E, "l", E.lo, lo); pool(E, "h", E.hi, hi);
      },
      point(E, o, name, t, S) { S = S || o._stage; const G = dcGeo(o, S); return name === "to" ? ptAt(S, o.to, t ?? 0) : G.A; },
    };
    E43.ripTimes = (S) => { const out = {}; for (const ob of (S && S.objs) || []) if (ob.o.type === "drag_chain" && ob.o.pile) { const G = dcGeo(ob.o, S); if (G.tr != null) out[ob.o.id || "drag_chain"] = G.tr; } return out; };

    // ================================================================ windlass_run
    function wlGeo(o) {
      if (o._wlg43) return o._wlg43; const pts = o.path || [], cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const at = (s) => { s = clamp(s, 0, cum[cum.length - 1]); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const a = pts[i - 1], b = pts[i], w = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return { p: [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w], ang: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
      return hid(o, "_wlg43", { pts, L: cum[cum.length - 1], at });
    }
    // the run's windows: written `run`, else from the brake steps (release → the next set)
    function wlRuns(o, S) {
      if (o._wlr43 && o._wlr43.S === S) return o._wlr43.R; let R = Array.isArray(o.run) ? o.run.map((r) => [r[0], r[1] ?? 1e9]) : [];
      if (!R.length) { const ev = (o._br43 || []).slice().sort((a, b) => a.t - b.t); for (const e of ev) { if (e.kind === "release") R.push([e.t + 0.12, 1e9]); else if (R.length && R[R.length - 1][1] >= 1e9) R[R.length - 1][1] = e.t + 0.1; } }
      if (o.stop != null && R.length) R[R.length - 1][1] = Math.min(R[R.length - 1][1], o.stop);
      hid(o, "_wlr43", { S, R }); return R;
    }
    // links/s at t (spins up heavy, stops hard) and the run's offset (links) — integrated by closed form per window
    function wlOff(o, S, t) {
      const R = wlRuns(o, S), v0 = o.speed ?? 16, up = 0.8, dn = 0.18; let off = 0, v = 0, sh = 0, stopT = null;
      for (const [a, b] of R) {
        if (t <= a) break; const te = Math.min(t, b), tu = Math.min(te, a + up) - a; // the ramp: v = v0 (u/up)²
        off += v0 * (tu * tu * tu) / (3 * up * up); if (te > a + up) off += v0 * (te - a - up);
        v = v0 * Math.min(1, ((te - a) / up) ** 2);
        if (t > b) { const tb = Math.min(t - b, dn), vb = v0 * Math.min(1, ((b - a) / up) ** 2); off += vb * (tb - (tb * tb) / (2 * dn)); v = vb * Math.max(0, 1 - (t - b) / dn); stopT = b; }
      }
      if (stopT != null && t > stopT) { const w = t - stopT; sh = 0.35 * Math.sin(w * 34) * Math.exp(-w * 7); }
      return { off: off + sh, v, stopT, running: R.some(([a, b]) => t > a && t < b + dn) };
    }
    // the brake handwheel's angle (deg): a hard spin at a release, a heave at a set
    function wheelAng(o, t) { let a = 0; for (const e of o._br43 || []) { if (t < e.t - 0.3) continue; if (e.kind === "release") a += -120 * (1 - Math.pow(1 - clamp((t - e.t + 0.15) / 0.45, 0, 1), 2)); else a += 160 * sm((t - e.t + 0.25) / 0.6); } return a; }
    function rimPt(o, th) { const Bk = o.brake, rx = Bk.r, ry = Bk.r * (Bk.tilt ?? 0.42), rot = (Bk.rot ?? 0) * D2R, x = rx * Math.cos(th), y = ry * Math.sin(th); return [Bk.x + x * Math.cos(rot) - y * Math.sin(rot), Bk.y + x * Math.sin(rot) + y * Math.cos(rot)]; }
    OBJ.windlass_run = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.c = el("g", {}, E.G); E.w = el("g", {}, E.G); E.fx = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = wlGeo(o), cl = [], wl = [], fx = [];
        if (G.pts.length >= 2) {
          const lk = o.link ?? Math.max(8, kOf(o, S, G.pts[0]) * 8), col = o.color || "#6e4a32", R = wlOff(o, S, t), fast = clamp((R.v - 5) / 9, 0, 1), sp = lk;
          // the dark bed over the painted chain, then the links (alternately face-on and edge-on), blurred into a streak when fast
          const bed = "M" + G.pts.map((p) => f1(p[0]) + "," + f1(p[1])).join(" L");
          cl.push({ d: bed, stroke: "#231b16", sw: lk * 0.95, op: 1 });
          const shift = ((R.off * sp) % (2 * sp) + 2 * sp) % (2 * sp), nL = Math.ceil(G.L / sp) + 2;
          let dF = "", dE = "";
          for (let i = -2; i <= nL; i++) {
            const s = i * sp + shift; if (s < -sp * 0.5 || s > G.L + sp * 0.5) continue; const q = G.at(s), ca = Math.cos(q.ang), sa = Math.sin(q.ang);
            if (i % 2 === 0) dF += ell(q.p, sp * 0.62, sp * 0.34, q.ang) + " ";
            else { const hx = sp * 0.58, hy = sp * 0.12; dE += `M${f1(q.p[0] - ca * hx + sa * hy)},${f1(q.p[1] - sa * hx - ca * hy)} L${f1(q.p[0] + ca * hx + sa * hy)},${f1(q.p[1] + sa * hx - ca * hy)} L${f1(q.p[0] + ca * hx - sa * hy)},${f1(q.p[1] + sa * hx + ca * hy)} L${f1(q.p[0] - ca * hx - sa * hy)},${f1(q.p[1] - sa * hx + ca * hy)} Z `; }
          }
          const lop = 1 - 0.55 * fast;
          cl.push({ d: dF || "M0,0", stroke: INK, sw: sp * 0.26 + 1, op: lop }, { d: dF || "M0,0", stroke: col, sw: sp * 0.18, op: lop }, { d: dE || "M0,0", fill: col, stroke: INK, sw: 1.1, op: lop });
          if (fast > 0) { cl.push({ d: bed, stroke: col, sw: sp * 0.62, op: 0.55 * fast }, { d: bed, stroke: "#b07a52", sw: sp * 0.14, op: 0.35 * fast }); }
          // sparks at the gypsy and the hawse; rust blowing off the links across the deck
          const run = R.running && R.v > 1.5, gy = Array.isArray(o.sparks) ? o.sparks : G.pts[Math.min(1, G.pts.length - 1)], hw = G.pts[G.pts.length - 1], fr = Math.floor(t * 30);
          if (run && o.sparks !== false) for (const [pp, tag] of [[gy, "g"], [hw, "h"]]) { const nS = Math.round(3 + 7 * clamp(R.v / (o.speed ?? 16), 0, 1)); for (let i = 0; i < nS; i++) { const r1 = rnd(tag + fr + ":" + i), r2 = rnd(tag + "b" + fr + ":" + i), a = -Math.PI * (0.1 + 0.8 * r1), len = (10 + 26 * r2) * (lk / 10), x1 = pp[0] + Math.cos(a) * len * 0.3, y1 = pp[1] + Math.sin(a) * len * 0.3; fx.push({ d: `M${f1(x1)},${f1(y1)} L${f1(x1 + Math.cos(a) * len)},${f1(y1 + Math.sin(a) * len + len * 0.3)}`, stroke: i % 3 ? "#ffd36a" : "#fff4c8", sw: 1.6 + r2, op: 0.95 }); } }
          if (o.rust !== false) { const wd = o.rust && o.rust.dir ? o.rust.dir : [70, -12]; for (let j = 0; j < 44; j++) { const tj = (fr - j) / 30, Rj = wlOff(o, S, tj); if (!(Rj.running && Rj.v > 2)) continue; const r1 = rnd("rs" + (fr - j)), r2 = rnd("rt" + (fr - j)), q = G.at(r1 * G.L), age = t - tj, x = q.p[0] + wd[0] * age + (r2 - 0.5) * 30 * age, y = q.p[1] + wd[1] * age - 14 * age + 20 * age * age; fx.push({ d: circ([x, y], (1.6 + 3 * r2) * (1 + age * 1.5), (1.2 + 2 * r1) * (1 + age * 1.5)), fill: j % 3 ? "#8a5a3a" : "#a57a55", op: 0.6 * clamp(1 - age / 1.45, 0, 1) }); } }
          // the stop: a jolt cloud of rust at the gypsy
          if (R.stopT != null && t > R.stopT && t < R.stopT + 1.6 && o.rust !== false) { const w = t - R.stopT, life = clamp(1 - w / 1.6, 0, 1); for (let i = 0; i < 7; i++) { const r1 = rnd("st" + i); fx.push({ d: circ([gy[0] + (r1 - 0.5) * 40 * (0.5 + w), gy[1] - 10 * w * (0.5 + r1)], (8 + 10 * r1) * (0.6 + w), (6 + 7 * r1) * (0.6 + w)), fill: "#8f6f55", op: 0.3 * life }); } }
        }
        // the brake handwheel
        if (o.brake) {
          const Bk = o.brake, a0 = wheelAng(o, t) * D2R, ns = Bk.spokes ?? 6, wc = Bk.color || "#56635d";
          let rim = ""; for (let i = 0; i <= 24; i++) { const p = rimPt(o, (i / 24) * 2 * Math.PI); rim += `${i ? "L" : "M"}${f1(p[0])},${f1(p[1])} `; }
          let sk = ""; for (let i = 0; i < ns; i++) { const p = rimPt(o, a0 + (i / ns) * 2 * Math.PI); sk += `M${f1(Bk.x)},${f1(Bk.y)} L${f1(p[0])},${f1(p[1])} `; }
          const rw = Math.max(3, Bk.r * 0.12);
          wl.push({ d: sk, stroke: INK, sw: rw * 0.7 + 1.6 }, { d: sk, stroke: wc, sw: rw * 0.7 }, { d: rim, stroke: INK, sw: rw + 2.2 }, { d: rim, stroke: wc, sw: rw }, { d: rim, stroke: "#8fa098", sw: rw * 0.3, op: 0.7 }, { d: circ([Bk.x, Bk.y], rw * 1.3, rw * 1.3 * (Bk.tilt ?? 0.42) + rw * 0.4), fill: wc, stroke: INK, sw: 1.6 });
        }
        pool(E, "c", E.c, cl); pool(E, "w", E.w, wl); pool(E, "f", E.fx, fx);
      },
      point(E, o, name, t) { if (name === "brake" && o.brake) return [o.brake.x, o.brake.y]; if (name === "rim" && o.brake) return rimPt(o, -Math.PI / 2 + wheelAng(o, t ?? 0) * D2R); const G = wlGeo(o); return G.pts[name === "hawse" ? G.pts.length - 1 : Math.min(1, G.pts.length - 1)] || [0, 0]; },
    };
    E43.windlass = (S, id) => { const ob = S && S.objs.find((x) => x.o.type === "windlass_run" && (!id || x.o.id === id)); if (!ob) return null; const R = wlRuns(ob.o, S); return { runs: R.map((r) => r.slice()), brakes: (ob.o._br43 || []).map((e) => ({ ...e })) }; };

    // ---- the brake steps → the windlass's brake events + the hands on the rim (joints hook)
    HOOKS.onMount("e043b_chains", {
      pre(S) {
        for (const ob of S.objs) { const o = ob.o; if (o.type === "windlass_run") { hid(o, "_br43", []); hid(o, "_wlr43", null); } if (o.type === "drag_chain") hid(o, "_dc43", null); }
        for (const A of S.list) {
          if (!A || !(A.do || []).some((q) => q && (q.brake_release || q.brake_set))) continue;
          const keep = [];
          for (const q of A.do) {
            if (!q || !(q.brake_release || q.brake_set)) { keep.push(q); continue; }
            const kind = q.brake_release ? "release" : "set", spec = q.brake_release || q.brake_set, id = typeof spec === "string" ? spec : spec.obj, ob = S.objs.find((x) => x.o.type === "windlass_run" && (id == null || x.o.id === id));
            const { brake_release, brake_set, ...rest } = q; if (Object.keys(rest).length > 1) keep.push(rest);
            if (!ob || !ob.o.brake) { (S._e43warn || hid(S, "_e43warn", [])).push(`${A.key}: ${kind === "release" ? "brake_release" : "brake_set"} — no windlass_run "${id}" with a brake`); continue; }
            ob.o._br43.push({ t: q.t, kind, actor: A.key });
            (A._br43 || hid(A, "_br43", [])).push({ t: q.t, kind, o: ob.o, dur: (typeof spec === "object" && spec.dur) || (kind === "release" ? 0.55 : 0.8) });
          }
          A.do = keep;
        }
      },
    });
    HOOKS.onJoints("e043b_brake", (A, st, t, depth, J) => {
      if (!A || !A._br43 || !J || !J.sh || st.down) return J;
      for (const B of A._br43) {
        const t0 = B.t - 0.35, t1 = B.t + B.dur; if (t < t0 || t > t1 + 0.3) continue;
        const env = sm((t - t0) / 0.25) * sm((t1 + 0.3 - t) / 0.3); if (env <= 0) continue;
        const hs = (st.sNow || 1) * ((A.spec && A.spec.height) || 1), f = st.face || 1, o = B.o, wa = wheelAng(o, Math.min(t, t1)) * D2R;
        const rel = (p) => [((p[0] - st.x) / hs) * f, (p[1] - st.y) / hs];
        const out = { ...J, hip: J.hip.slice(), neck: J.neck.slice(), sh: J.sh.slice(), head: { ...J.head, c: J.head.c.slice() }, elbow: J.elbow.slice(), hand: J.hand.slice() };
        // the body: bent into a release spin, heaving back on a set
        const u = (t - B.t) / B.dur, lean = (B.kind === "release" ? 16 * Math.sin(Math.PI * clamp((t - t0) / (t1 - t0), 0, 1)) : -12 * Math.sin(Math.PI * clamp(u * 1.6, 0, 1)) + 10 * sm((t - t0) / 0.3) * (1 - sm(u * 2))) * env;
        if (lean) { const c = out.hip, r = lean * D2R, R = (p) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; }; out.neck = R(out.neck); out.sh = R(out.sh); out.head.c = R(out.head.c); }
        for (let i = 0; i < 2; i++) {
          const tg = rel(rimPt(o, -Math.PI / 2 + wa + (i ? 0.55 : -0.55))), cur = J.hand[i], g = [cur[0] + (tg[0] - cur[0]) * env, cur[1] + (tg[1] - cur[1]) * env];
          const [e, h] = H.ik(out.sh, g, 15, 14, "down"); out.elbow[i] = e; out.hand[i] = h;
        }
        return out;
      }
      return J;
    });
  }
