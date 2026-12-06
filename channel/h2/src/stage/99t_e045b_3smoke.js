  // ================================================================ H2-E045 ENGINE PASS B · 3 · SMOKE PATH + FOG FROM BELOW (stage, 2026-12-05, no motion level)
  // Guide: pipeline/h2/guide/blasts-smoke.md "smoke_path / fog_bank from below (H2-E045 pass B)". OPT-IN: a new object type + a new
  // `fog_bank.from` value (every other fog_bank draws as before).
  //   OBJ smoke_path { path: [[x, y], …] (the route the smoke's head travels: from the fire, UP the cliff face, into the window), from?:
  //     [[x, y], …] (the fire line: plumes rise from it and join the stream at path[0]), at? (0), speed? (px/s the head climbs, 140), w? (px:
  //     the stream's width at its foot, 150), grow? (1.8: width × at the head), density? (0.85), color? ("#3d3936"), edge? ("#262322"),
  //     reverse?: { at, to: [[x, y], …] (the wind swings round: the stream bends at its head and pours along `to` — down into the grotto),
  //     speed? }, fill?: "<room_smoke id>" (that room_smoke starts filling when the head arrives at the end of the route), until?, fade? (3),
  //     front?: true (over the figures; default behind) }
  //   fog_bank { from: "below", edge? (y: the rim it comes up over, default `bottom`), top? (y it climbs to, 300), … } — the cloud rises from
  //     behind / below an edge (the col) and spills over toward the camera: far layers first, a billowing top edge climbing.
  {
    const E45 = (window.H2Stage && window.H2Stage.E045B) || {};
    if (window.H2Stage) window.H2Stage.E045B = E45;
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const tab = (P) => { const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, cum, L: cum[cum.length - 1] || 0 }; };
    const at = (T, d) => { if (T.P.length < 2) return T.P[0] || [0, 0]; d = clamp(d, 0, T.L); let i = 1; while (i < T.P.length - 1 && T.cum[i] < d) i++; const a = T.P[i - 1], b = T.P[i], k = (d - T.cum[i - 1]) / Math.max(1e-6, T.cum[i] - T.cum[i - 1]); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
    // the route at t (the path, or the path up to the bend + the new way once the wind turns) and the head length on it
    function route(o) {
      if (o._sp45) return o._sp45;
      const T0 = tab(o.path || []), sp = o.speed ?? 140, a0 = o.at ?? 0, R = o.reverse;
      let T = T0, bendL = null, tArr;
      if (R && Array.isArray(R.to) && R.to.length >= 1 && Number.isFinite(R.at)) {
        bendL = Math.min(T0.L, Math.max(0, (R.at - a0) * sp));
        const head = at(T0, bendL), pts = [], to = R.to;
        for (let i = 0; i < T0.P.length; i++) if (T0.cum[i] < bendL) pts.push(T0.P[i]);
        pts.push(head); for (const p of to) pts.push(p);
        T = tab(pts);
        tArr = R.at + Math.max(0, T.L - bendL) / Math.max(1, R.speed ?? sp);
      } else tArr = a0 + T0.L / Math.max(1, sp);
      const v = { T, bendL, tArr, sp, a0 };
      Object.defineProperty(o, "_sp45", { value: v, configurable: true, writable: true, enumerable: false });
      return v;
    }
    function headL(o, t) { const R = route(o); if (t < R.a0) return 0; if (R.bendL == null || t < o.reverse.at) return Math.min(R.T.L, (t - R.a0) * R.sp); return Math.min(R.T.L, R.bendL + (t - o.reverse.at) * (o.reverse.speed ?? R.sp)); }
    E45.smokeArrive = (o) => route(o).tArr;
    const cloud = (cx, cy, r, ph) => { let d = ""; const n = 12; for (let i = 0; i <= n; i++) { const an = (i / n) * Math.PI * 2, rr = r * (0.82 + 0.18 * Math.sin(an * 3 + ph)), x = cx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * 0.86; d += (i ? " L" : "M") + `${f1(x)},${f1(y)}`; } return d + " Z "; };
    OBJ.smoke_path = {
      make(g, o, id) {
        const uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "spb", c = o.color || "#3d3936", w0 = o.w ?? 150;
        const d = el("defs", {}, g), f = el("filter", { id: uid, x: "-30%", y: "-30%", width: "160%", height: "160%" }, d); el("feGaussianBlur", { stdDeviation: Math.max(2, Math.round(w0 * (o.soft ?? 0.13))) }, f); // E045 pass D: soft billows (was w × 0.05: a hard-edged column)
        const E = { G: el("g", { opacity: 0, filter: `url(#${uid})` }, g) };
        E.halo = el("path", { fill: o.edge || "#262322", stroke: "none", opacity: 0.4 }, E.G);
        E.body = el("path", { fill: c, stroke: "none" }, E.G);
        E.lite = el("path", { fill: "#6a645e", stroke: "none", opacity: 0.45 }, E.G);
        return E;
      },
      draw(E, o, t, on) {
        const R = route(o), L = headL(o, t);
        const fade = o.until != null ? 1 - sm((t - o.until) / (o.fade ?? 3)) : 1;
        if (!on || t < R.a0 || fade <= 0) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", f3((o.density ?? 0.85) * fade * sm((t - R.a0) / 0.8)));
        const w0 = o.w ?? 150, gr = o.grow ?? 1.8, step = Math.max(10, w0 * 0.28);
        let d = "", lt = "", hl = "";
        // the stream: puffs along the route, flowing (each puff drifts forward along the route and swells), thinning at the head
        const flow = ((t - R.a0) * R.sp * 0.45) % step;
        for (let s = -step + flow, i = 0; s < L; s += step, i++) {
          if (s < 0) continue;
          const p = at(R.T, s), v = R.T.L ? s / R.T.L : 0, r = (w0 / 2) * lerp(1, gr, v) * (0.85 + 0.15 * Math.sin(i * 1.7 + t * 0.9)), head = clamp((L - s) / (w0 * 0.9), 0.25, 1);
          const wob = Math.sin(t * 1.3 + s * 0.02) * r * 0.25;
          d += cloud(p[0] + wob, p[1], r * head, i + t * 0.5); hl += cloud(p[0] + wob * 1.3, p[1] + r * 0.08, r * head * 1.3, i * 1.3 + t * 0.4);
          if (i % 2 === 0) lt += cloud(p[0] + wob - r * 0.2, p[1] - r * 0.25, r * head * 0.45, i * 2.1);
        }
        // the plumes from the fire line, rising into the foot of the stream
        if (Array.isArray(o.from) && o.from.length && R.T.P.length) {
          const T = tab(o.from), n = Math.max(3, Math.round(T.L / Math.max(40, w0 * 0.8))), foot = R.T.P[0];
          for (let k = 0; k <= n; k++) {
            const b = at(T, (k / n) * T.L), m = 6;
            for (let j = 0; j < m; j++) { const u = ((j / m) + (t - R.a0) * 0.35 + k * 0.13) % 1, rise = sm(clamp((t - R.a0) / 1.2, 0, 1)), q = [lerp(b[0], foot[0], u * u), lerp(b[1], foot[1], u) - Math.sin(Math.PI * u) * w0 * 0.3], r = (w0 * 0.22) * (0.6 + u) * rise; if (r > 1) d += cloud(q[0], q[1], r, k + j); }
          }
        }
        E.body.setAttribute("d", d); E.lite.setAttribute("d", lt); E.halo.setAttribute("d", hl);
      },
    };
    // smoke_path `fill`: the named room_smoke starts filling when the head arrives
    HOOKS.onMount("e045b_smoke_fill", { post(S) {
      for (const ob of S.objs || []) { const o = ob.o; if (!o || o.type !== "smoke_path" || !o.fill) continue; const rs = (S.objs || []).find((q) => q.o.id === o.fill && q.o.type === "room_smoke"); if (rs) rs.o.at = Math.round(route(o).tArr * 1000) / 1000; }
    } });

    // ---------------------------------------------------------------- fog_bank from "below"
    const fb = OBJ.fog_bank;
    if (fb) OBJ.fog_bank = {
      ...fb,
      draw(E, o, t, on) {
        if (o.from !== "below") return fb.draw(E, o, t, on);
        const n = E.L.length, a = o.at ?? 0, du = o.dur ?? 6, top = o.top ?? 300, edge = o.edge ?? o.bottom ?? 1080, dens = o.density ?? 0.85, al = 1 - Math.pow(1 - dens, 1 / Math.max(1, n));
        const fade = o.until != null ? 1 - sm((t - o.until) / (o.fade ?? 3)) : 1;
        E.L.forEach((Ly, i) => {
          const lag = (i / Math.max(1, n)) * du * 0.35, u = clamp((t - a - lag) / du, 0, 1), eu = sm(u), zb = Math.max(Ly.z + 30, edge + 20);
          if (!on || !(u > 0)) { Ly.G.setAttribute("opacity", 0); return; }
          const fy = lerp(edge + 30, top, eu); // the rising top edge
          Ly.G.setAttribute("opacity", f3(al * fade * clamp((edge + 30 - fy) / 160, 0, 1)));
          let d = `M-80,${f1(zb)} L-80,${f1(fy)} `; const m = 14;
          for (let k = 0; k <= m; k++) { const x = -80 + (k / m) * 2080, y = fy + Math.sin(k * 1.7 + t * 0.6 + i) * 34 - Math.abs(Math.sin(k * 0.9 + i * 2 + t * 0.25)) * 46; d += `L${f1(x)},${f1(y)} `; }
          d += `L2000,${f1(zb)} Z`;
          Ly.body.setAttribute("d", d);
          Ly.puffs.forEach((Pf, k) => { const xF = lerp(-100, 2020, ((k + 0.5) / Ly.puffs.length + Math.sin(t * 0.05 + k) * 0.03)), yF = fy + 10 - Math.abs(Math.sin(t * 0.4 + k * 1.3 + i)) * 50; Pf.setAttribute("cx", f1(xF)); Pf.setAttribute("cy", f1(yF)); Pf.setAttribute("rx", f1(130 + 40 * Math.sin(t * 0.4 + k))); Pf.setAttribute("ry", f1(70 + 25 * Math.sin(t * 0.5 + k * 2))); });
        });
      },
    };
  }
