  // ================================================================ H2-E041 engine pass, group E (motion 54, 2026-12-02) — plates / stage
  // guide/aircraft.md "Plates, doors, cut-outs (motion 54)", guide/weather.md "Indoor cut-aways (motion 54)". Every change reads S.m54
  // (h2/cast.json motion ≥ 54 or stage.motion ≥ 54); an older shot draws exactly as before.
  //   1. OBJ window_rows: `rows: "plate"` (or none) = the plate's measured rows (plates_meta[plate].jet.rows + plates_meta[plate].window_rows),
  //      a row by name ("upper" | { row: "upper", …overrides }), the plates_meta form { y, from: x, to: x, n, xs?, w?, h? } accepted; `painted`
  //      defaults to plates_meta[plate].jet.painted. (Before, a row written in the plates_meta form drew nothing: NaN corners.)
  //   2. A plate door (hinge / slidedoor / rolldoor with `door`): the object's own `inside` colour wins over plates_meta's (it was ignored:
  //      an open door on a painted-closed cut-away drew the default near-black hole).
  //   3. Weather on an indoor plate: the figures are never wet (no drips / foot splashes from the weather's rain), and a cut-away's
  //      `dry` region (stage.weather.dry or plates_meta[plate].dry: one polygon or a list) keeps the rain OUT of the cabin while it falls
  //      round the hull (indoor + dry = rain drawn outside the polygons, no ground splashes).
  //   4. Crowd `s` = alias of `scale` (a crowd's size factor).
  //   5. OBJ `cutout` — an opening in the plate a figure is seen through / passes through (a window or hatch on a hull, a hole in a wall):
  //      { type: "cutout", poly: [[x, y]…] (the opening, plate px), inside?: colour ("#151a20") | false, insidePlate?: "<plate id>",
  //        rim?: colour ("#1a1f2b") | false, rimW? (2.4), within?: ["<actor key>", …] (figures INSIDE: only what shows in the opening is
  //        drawn), pass?: [{ who, at, dur? (0.7) }] (a figure going in: from `at` its body above the sill shows only in the opening while
  //        what is still below the sill hangs outside; after at + dur it is inside = `within`), sill?: y (the opening's lowest y), at?, until? }
  //      Pair with step `haul { by: "<the one inside>", from: "collar", to: [x, y inside], over: <sill y> }` (boats.md "Haul").
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0);
    const hid54 = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const on54 = (o) => !!(o && o._stage && o._stage.m54);
    const isPt = (p) => Array.isArray(p) && p.length >= 2 && typeof p[0] === "number";
    const polysOf = (v) => (!Array.isArray(v) || !v.length ? [] : isPt(v[0]) ? [v] : v.filter((q) => Array.isArray(q) && q.length >= 3 && isPt(q[0])));
    const ptsD = (P) => "M" + P.map((p) => `${r1(p[0])},${r1(p[1])}`).join(" L") + " Z";

    // ---------------------------------------------------------------- 1. window_rows from the plate's measured rows
    const WR0 = OBJ.window_rows;
    function wrRows(o, S) {
      const pm = plateMeta(S.plate) || {}, J = pm.jet || {}, src = { ...(J.rows || {}), ...(pm.window_rows || {}) };
      const list = o.rows == null || o.rows === "plate" || o.rows === true ? Object.keys(src) : typeof o.rows === "string" ? [o.rows] : Array.isArray(o.rows) ? o.rows : [];
      const out = [];
      for (const r of list) {
        let q = typeof r === "string" ? { row: r } : r && typeof r === "object" ? r : null; if (!q) continue;
        if (q.row != null) { const b = src[q.row]; if (!b) { (S._e54warn || hid54(S, "_e54warn", [])).push(`window_rows: no row "${q.row}" on plate ${S.plate}`); continue; } q = { ...b, ...q }; }
        q = { ...q };
        if (typeof q.from === "number") q.from = [q.from, q.y ?? 0];
        if (typeof q.to === "number") q.to = [q.to, q.y ?? (Array.isArray(q.from) ? q.from[1] : 0)];
        if (!isPt(q.from) || !isPt(q.to)) continue;
        if (q.n == null && !(Array.isArray(q.xs) && q.xs.length)) q.n = 30;
        out.push(q);
      }
      return out;
    }
    if (WR0) OBJ.window_rows = {
      ...WR0,
      make(g, o, id) {
        const S = o._stage; if (!on54(o)) return WR0.make(g, o, id);
        const pm = plateMeta(S.plate) || {}, n = { ...o, rows: wrRows(o, S), painted: o.painted !== undefined ? o.painted : (pm.jet && pm.jet.painted) || undefined };
        const E = WR0.make(g, n, id); E._n54 = n; return E;
      },
      draw(E, o, t, on, S) { return WR0.draw(E, E._n54 || o, t, on, S); },
    };
    // the plate's own occluder of the painted jet (fg `jet`, z 800 on runway_jet_side_*) used to cover the rows (back layer): the rows
    // now sort with the figures just in front of the occluders under them (or at `z`), so the windows sit ON the painted hull
    const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) c = !c; } return c; };
    HOOKS.onMount("e041E_rows", { post: (S) => {
      if (!S.m54) return;
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "window_rows" || ob.sortable || !ob.E || !ob.E._n54) continue;
        let z = Number.isFinite(o.z) ? o.z : null;
        if (z == null) { const pts = ob.E._n54.rows.flatMap((r) => [r.from, r.to, [(r.from[0] + r.to[0]) / 2, (r.from[1] + r.to[1]) / 2]]);
          for (const f of S.fg || []) if (Number.isFinite(f.z) && Array.isArray(f.poly) && pts.some((p) => inPoly(f.poly, p[0], p[1]))) z = Math.max(z ?? -1e9, f.z + 0.5); }
        if (z == null) continue;
        hid54(o, "_z", z); if (ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); ob.sortable = true;
      }
    } });

    // ---------------------------------------------------------------- 2. a plate door's own `inside` colour
    for (const k of ["hinge", "slidedoor", "rolldoor"]) {
      const H0 = OBJ[k]; if (!H0) continue;
      OBJ[k] = { ...H0, make(g, o, id) {
        const S = o._stage, D = on54(o) && o.door && typeof o.inside === "string" ? (plateMeta(S.plate).doors || {})[o.door] : null;
        if (!D) return H0.make(g, o, id);
        const had = Object.prototype.hasOwnProperty.call(D, "inside"), old = D.inside; D.inside = o.inside;
        try { return H0.make(g, o, id); } finally { if (had) D.inside = old; else delete D.inside; }
      } };
    }

    // ---------------------------------------------------------------- 3. weather indoors: dry figures, rain kept out of a cut-away's cabin
    const PR0 = OBJ.precip;
    if (PR0) OBJ.precip = {
      ...PR0,
      make(g, o, id) {
        const W = o._wx, S = o._stage;
        if (!W || !S || !S.m54) return PR0.make(g, o, id);
        if (W.indoor && o.kind === "rain") o.kind = "rain_indoor"; // the water pass reads `rain` precip: figures under a roof stay dry
        const dry = polysOf(W.c.dry != null ? W.c.dry : (plateMeta(S.plate) || {}).dry);
        if (!dry.length) return PR0.make(g, o, id);
        const uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "dry", cp = el("clipPath", { id: uid }, el("defs", {}, g)), B = W.box;
        el("path", { d: `M${r1(B[0])},${r1(B[1])} L${r1(B[2])},${r1(B[1])} L${r1(B[2])},${r1(B[3])} L${r1(B[0])},${r1(B[3])} Z ` + dry.map(ptsD).join(" "), "clip-rule": "evenodd" }, cp);
        g.setAttribute("clip-path", `url(#${uid})`);
        hid54(o, "_dry54", true);
        const E = PR0.make(g, o, id);
        if (W.indoor && E && E.spl) E.spl = null; // no ground splashes in the sky round a cut-away
        return E;
      },
      draw(E, o, t, on, S) {
        const W = o._wx;
        if (!o._dry54 || !W || !W.indoor || W.windows) return PR0.draw(E, o, t, on, S);
        W.windows = [W.box]; // the cut-away's outside: rain everywhere the clip lets it show
        try { return PR0.draw(E, o, t, on, S); } finally { W.windows = null; }
      },
    };

    // ---------------------------------------------------------------- 4. crowd `s` = `scale`
    HOOKS.onMount("e041E_crowd_s", { pre: (S) => { if (!S.m54) return; for (const cw of S.crowds || []) { const C = cw.C; if (C && C.scale == null && Number.isFinite(+C.s) && +C.s > 0) hid54(C, "scale", +C.s); } } });

    // ---------------------------------------------------------------- 5. OBJ cutout: an opening figures are seen through / pass through
    // a pass's window [at, dur]: written, or from the figure's `haul` by one of the figures inside (the "over" phase: 0.6–1 of the haul)
    function passWin(ps, A, o) {
      if (ps.at != null) return [ps.at, ps.dur ?? 0.7];
      const q = (A.do || []).find((r) => r.haul && (o.within || []).includes(r.haul.by)); if (!q) return [0, ps.dur ?? 0.7];
      const D = q.haul.dur ?? 1.4; return [q.t + 0.6 * D, ps.dur ?? 0.4 * D];
    }
    const TRF = /translate\(\s*(-?[\d.e+-]+)[ ,]+(-?[\d.e+-]+)\s*\)\s*scale\(\s*(-?[\d.e+-]+)[ ,]+(-?[\d.e+-]+)\s*\)/;
    OBJ.cutout = {
      make(g, o, id) {
        const S = o._stage, E = { g: el("g", {}, g), uid: String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "cu" }, P = o.poly || [];
        if (!(P.length >= 3)) return E;
        E.sill = o.sill ?? Math.max(...P.map((p) => p[1]));
        if (o.insidePlate) { const cp = el("clipPath", { id: E.uid + "ip" }, el("defs", {}, E.g)); el("path", { d: ptsD(P) }, cp); el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", o.insidePlate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, el("g", { "clip-path": `url(#${E.uid}ip)` }, E.g)); }
        else if (o.inside !== false) el("path", { d: ptsD(P), fill: o.inside || "#151a20" }, E.g);
        if (o.rim !== false) el("path", { d: ptsD(P), fill: "none", stroke: o.rim || "#1a1f2b", "stroke-width": o.rimW ?? 2.4, "stroke-linejoin": "round" }, E.g);
        // one clip per clipped actor (figure units: rebuilt from its transform every frame)
        E.cl = {};
        const keys = new Set([...(o.within || []), ...(o.pass || []).map((p) => p && p.who).filter(Boolean)]);
        const defs = el("defs", {}, E.g);
        for (const k of keys) { const cid = `${E.uid}a${String(k).replace(/[^a-zA-Z0-9_-]/g, "")}`, cp = el("clipPath", { id: cid }, defs); E.cl[k] = { cid, path: el("path", { d: "M0,0" }, cp), on: false }; }
        if (!S || !S.m54) E.cl = {};
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0);
        const P = o.poly || []; if (!(P.length >= 3)) return;
        for (const [k, C] of Object.entries(E.cl || {})) {
          const A = S.actors && S.actors[k], F = A && A.F;
          if (!F || !F.g) continue;
          const ps = (o.pass || []).find((p) => p && p.who === k), pw = ps ? passWin(ps, A, o) : null;
          const inside = (o.within || []).includes(k) || (pw && t >= pw[0] + pw[1]), passing = pw && t >= pw[0] && !inside;
          const want = on && (inside || passing) && !F._sinkOn && !F._leanOn;
          if (!want) { if (C.on) { F.g.removeAttribute ? F.g.removeAttribute("clip-path") : F.g.setAttribute("clip-path", ""); C.on = false; } continue; }
          const m = TRF.exec(F.g.getAttribute("transform") || ""); if (!m) continue;
          const tx = +m[1], ty = +m[2], sx = +m[3] || 1, sy = +m[4] || 1, L = (x, y) => `${r1((x - tx) / sx)},${r1((y - ty) / sy)}`;
          let d = "M" + P.map((p) => L(p[0], p[1])).join(" L") + " Z";
          if (passing) { // + everything below the sill (what still hangs outside) + the outside on the side it comes from, the hull edge
            // closing in behind it (from the opening's far edge past its near edge); wound like the opening: a union under nonzero
            if (E.wind == null) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } E.wind = a >= 0 ? 1 : -1; }
            const xs = P.map((p) => p[0]), xL = Math.min(...xs), xR = Math.max(...xs), cx = (xL + xR) / 2;
            if (C.side == null || C.t0 !== pw[0]) { C.t0 = pw[0]; C.side = ps.from === "right" ? 1 : ps.from === "left" ? -1 : A.cur && Number.isFinite(A.cur.x) && A.cur.x > cx ? 1 : -1; }
            const u = smooth(clamp((t - pw[0]) / Math.max(0.05, pw[1]), 0, 1)), y0 = E.sill, w = xR - xL;
            const edge = C.side < 0 ? lerp(xR, xL - 0.6 * w, u) : lerp(xL, xR + 0.6 * w, u);
            const rects = [[[-4000, y0], [6000, y0], [6000, 6000], [-4000, 6000]], C.side < 0 ? [[-4000, -4000], [edge, -4000], [edge, y0], [-4000, y0]] : [[edge, -4000], [6000, -4000], [6000, y0], [edge, y0]]];
            for (const R of rects) { if (E.wind < 0) R.reverse(); d += " M" + R.map((p) => L(p[0], p[1])).join(" L") + " Z"; } }
          C.path.setAttribute("d", d);
          if (!C.on) { F.g.setAttribute("clip-path", `url(#${C.cid})`); C.on = true; }
        }
      },
    };
  }
