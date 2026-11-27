  // ================================================================ H2-E040 ENGINE PASS A · THE CONTAINER WALL, THE RAMP, THE GUNS, CITADEL BITS (stage, 2026-11-25)
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E040 items" (+ fights-combat.md for lane_fire / mg_post). Opt-in by name only (no motion
  // level): new object types and step keys; a shot that names none of them draws exactly as before.
  //   OBJ container · OBJ body_ramp · OBJ wall_pour · OBJ razor_wire · OBJ sandbags · OBJ mg_post · OBJ lane_fire · OBJ horn_speaker ·
  //   OBJ plank_bridge (+ the joints hook that bows a crosser) · step pole_push · H2Stage.E040A.events(S) (foley)
  {
    const f1 = (v) => (Math.round(v * 10) / 10).toString(), pt = (p) => f1(p[0]) + "," + f1(p[1]);
    const hidW = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const kvW = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
    const winW = (w, t) => (w === true ? true : Array.isArray(w) ? w.some(([a, b]) => t >= a && t < (b ?? 1e9)) : false);
    const smW = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const rndW = (s) => (hash(String(s)) % 100003) / 100003;
    const lerpP = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const pxM = (S, x, y, m) => ((m * 100) / 1.8) * scaleAt(S ? S.plate : null, y, x);
    const pathW = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const INKW = typeof INK !== "undefined" ? INK : "#141414";
    const sortW = (S, o, z) => { if (!S) return; if (!o._srtW) { const ob = S.objs.find((x) => x.o === o); if (ob) { ob.sortable = true; if (ob.g.parentNode) try { ob.g.parentNode.removeChild(ob.g); } catch (e) { /* */ } } hidW(o, "_srtW", true); } hidW(o, "_z", z); };
    const guardW = (k) => { if (OBJ[k]) throw new Error("H2 stage: E040 object name taken: " + k); };
    const circ = (c, r) => `M${f1(c[0] - r)},${f1(c[1])} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z`;
    const deadCols = ["#6d7580", "#7b6a58", "#5d6b7a", "#8a8f93", "#55614f", "#9a8a6e", "#4f5a66", "#a29486", "#6a5f74", "#c9c3b4"];
    // a lying stick body (the body_pile glyph in W01 clothes): head, trunk, bent limbs; k = px per unit
    function bodyGlyph(list, c, k, an, seed, col, burnt) {
      const r1 = rndW(seed + "a"), r2 = rndW(seed + "b"), r3 = rndW(seed + "c"), fl = r1 > 0.5 ? 1 : -1, ca = Math.cos(an), sa = Math.sin(an), P = (x, y) => [c[0] + (fl * x * ca - y * sa) * k, c[1] + (fl * x * sa + y * ca) * k];
      const limbs = `M${pt(P(-18, 0))} L${pt(P(-8 + 12 * r1, -12 + 4 * r2))} L${pt(P(2 + 14 * r2, -18 + 10 * r3))} M${pt(P(-18, 0))} L${pt(P(-10 + 10 * r3, 10))} L${pt(P(-2 + 8 * r1, 16 - 6 * r2))} M${pt(P(2, 0))} L${pt(P(16, -4 + 8 * r3))} L${pt(P(32, -2 + 10 * r1 - 5))} M${pt(P(2, 0))} L${pt(P(17, 5))} L${pt(P(30 + 4 * r2, 10 + 6 * r3))}`;
      const head = burnt ? "#5a5f55" : "#a9b89a";
      list.push({ d: limbs, stroke: INKW, sw: 3.2 * k }, { d: limbs, stroke: burnt ? "#3a3a36" : "#7d8a74", sw: 1.5 * k }, { d: `M${pt(P(-22, 0))} L${pt(P(2, 0))}`, stroke: INKW, sw: 7.4 * k }, { d: `M${pt(P(-22, 0))} L${pt(P(2, 0))}`, stroke: burnt ? shadeHex(col, 0.5) : col, sw: 5.2 * k }, { d: circ(P(-30, 0), 6.8 * k), fill: head, stroke: INKW, sw: 1.4 * k });
    }
    function poolDraw(E, key, G, cmds) {
      const pool = (E[key] ||= []); let i = 0;
      for (const c of cmds) { let e = pool[i]; if (!e) { e = el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, G); pool.push(e); } e.setAttribute("d", c.d); e.setAttribute("fill", c.fill || "none"); e.setAttribute("stroke", c.stroke || "none"); e.setAttribute("stroke-width", f1(Math.max(0.3, c.sw || 0))); e.setAttribute("opacity", c.op == null ? 1 : (+c.op).toFixed(3)); if (c.fo != null) e.setAttribute("fill-opacity", (+c.fo).toFixed(3)); else e.removeAttribute("fill-opacity"); i++; }
      for (; i < pool.length; i++) pool[i].setAttribute("d", "");
    }

    // ================================================================ 1. container — ISO shipping containers in 3-D (a box, a row, a stack)
    // { type: "container", id, x, y (the ground point under the middle of the row's footprint), s? (figure scale there), yaw? (deg: 0 = the long
    //   side faces the camera, 90 = an end faces it; ± turns), len? (m, 6.1: 20 ft | 12.2: 40 ft), n? (1: boxes end to end), gap? (m, 0), stack?
    //   (1: tiers), colors? (["#a3402f", "#2f5f8f", "#5b7f4a", "#8c8f91", "#b36b2c"], cycled box by box), rust? (0.5), doors?: { end? (1: the +x end,
    //   the right end at yaw 0; −1 the other), box? (index along the row, 0), tier? (0), open?: 0..1 | [[t, v]] | { at, dur? (0.6), open? (1),
    //   close? (t: slammed shut, 0.25 s) }, leaves?: "both" | "left" | "right" }, tip?: { at, dur? (1.5), tier? (0 = the whole stack goes; 1 = only
    //   the top tier), side?: "near" | "far" (it falls toward / away from the camera), boxes?: [i…] (which boxes of the row; all), dust?: true,
    //   shake?: 4 | false }, z? }
    // The doors open outward about their corner posts (the dark inside shows); a tip rocks, goes over about its bottom edge and lands on its
    // side with a bounce and a dust burst (a top tier drops down to the ground). Points: `door` (the doorway's middle, on the ground).
    guardW("container");
    const U = 100 / 1.8;
    const CT = { W: 2.44 * U, H: 2.59 * U };
    function ctCam(o) { const C = H2Stage.E040H && H2Stage.E040H.cam; return C ? C(o) : null; }
    function ctBase(o, S) {
      const K3 = V24 && V24.kit; if (!K3) return null; const C = ctCam(o); if (!C) return null;
      const w = K3.toW(C, o.x ?? 960, o.y ?? 900), sCam = C.F / w[1], sReq = o.s || scaleAt(S.plate, o.y ?? 900, o.x ?? 960), kS = sReq / sCam, ps = (o.yaw ?? 0) * D2R;
      const fwd = [Math.cos(ps), 0, -Math.sin(ps)], rgt = [-Math.sin(ps), 0, -Math.cos(ps)];
      return { C, kS, c: [w[0], 0, w[1]], Ry: [fwd[0], 0, rgt[0], 0, 1, 0, fwd[2], 0, rgt[2]], fwd, rgt };
    }
    const ctLen = (o) => (o.len ?? 6.1) * U, ctGap = (o) => (o.gap ?? 0) * U;
    function doorV(o, t) {
      const d = o.doors && o.doors.open; if (d == null) return 0; if (typeof d === "number" || Array.isArray(d)) return clamp(kvW(d, t, 0), 0, 1.4);
      let v = (d.open ?? 1) * smW((t - (d.at ?? 0)) / (d.dur ?? 0.6)); if (d.close != null && t >= d.close) v *= Math.max(0, 1 - (t - d.close) / 0.22); return v;
    }
    function tipT(o, B, tier, box) { // the extra transform of a tipping box (local, about its edge), + its drop
      const T = o.tip; if (!T || tier < (T.tier ?? 0) || (T.boxes && !T.boxes.includes(box))) return null;
      return T;
    }
    OBJ.container = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.GB = el("g", {}, E.G); E.GF = el("g", {}, E.G); E.GX = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const K3 = V24 && V24.kit, B = ctBase(o, S); if (!K3 || !B) return;
        const { v3, MV, MM, TT2, TPt, Tl, RXl, PJ, box, addPart, addLines, sortZ } = K3;
        sortW(S, o, o.z ?? (o.y ?? 900) + 2);
        const L = ctLen(o), gp = ctGap(o), n = o.n ?? 1, st = o.stack ?? 1, tot = n * L + (n - 1) * gp, cols = o.colors || ["#a3402f", "#2f5f8f", "#5b7f4a", "#8c8f91", "#b36b2c"];
        const T0 = { R: B.Ry.map((x) => x * B.kS), t: B.c, k: B.kS }, D = { C: B.C, cam: [0, B.C.Hc, 0], front: [], back: [], fx: [], bg: [], lamp: () => null, cabD: null };
        const toCam = v3.sub(D.cam, B.c), nearSide = v3.dot(B.rgt, toCam) >= 0 ? 1 : -1;
        const tp = o.tip, tu = tp ? clamp((t - tp.at) / (tp.dur ?? 1.5), 0, 1) : 0, tside = tp ? (tp.side === "far" ? -nearSide : nearSide) : 1;
        let landed = false;
        for (let j = 0; j < st; j++) for (let i = 0; i < n; i++) {
          const x0 = -tot / 2 + i * (L + gp), x1 = x0 + L, y0 = j * CT.H, y1 = y0 + CT.H, hw = CT.W / 2, col = cols[(i + j * 3) % cols.length];
          let T = T0;
          const TP = tipT(o, B, j, i);
          if (TP && t > TP.at) { // rock, then over about the bottom edge on the falling side; a top tier drops down to the ground
            const lean = tu < 0.18 ? 6 * Math.sin((tu / 0.18) * Math.PI) * 0.5 : 0, a = (tu < 0.18 ? lean : 3 + 87 * Math.pow((tu - 0.18) / 0.82, 1.6)) * D2R * tside;
            const j0 = TP.tier ?? 0, e0 = j0 * CT.H, pv = [0, e0, tside * hw], drop = j0 > 0 ? e0 * smW((tu - 0.55) / 0.45) : 0, bounce = tu >= 1 ? 0 : 0;
            const Rx = RXl(-a), tl = v3.sub(pv, MV(Rx, pv));
            T = TT2(T0, { R: Rx, t: [tl[0], tl[1] - drop - bounce, tl[2] + (j0 > 0 ? tside * hw * 0.6 * smW((tu - 0.5) / 0.5) : 0)], k: 1 });
            if (tu >= 1) landed = true;
          }
          const hasDoor = o.doors && (o.doors.box ?? 0) === i && (o.doors.tier ?? 0) === j, end = (o.doors && o.doors.end) ?? 1, dv = hasDoor ? doorV(o, t) : 0;
          const skip = dv > 0.02 ? [end > 0 ? "F0" : "B0"] : [];
          const dec = [], dk = shadeHex(col, 0.62), lt = shadeHex(col, 1.18);
          for (const s of [-1, 1]) {
            for (let x = x0 + 14; x < x1 - 10; x += 18) dec.push({ p: [[x, y0 + 8, s * (hw + 0.5)], [x, y1 - 8, s * (hw + 0.5)]], n: [0, 0, s], open: true, stroke: (Math.round((x - x0) / 18) % 2 ? dk : lt), sw: 1.1 });
            dec.push({ p: [[x0 + 4, y1 - 6, s * (hw + 0.6)], [x1 - 4, y1 - 6, s * (hw + 0.6)]], n: [0, 0, s], open: true, stroke: dk, sw: 2 }, { p: [[x0 + 4, y0 + 6, s * (hw + 0.6)], [x1 - 4, y0 + 6, s * (hw + 0.6)]], n: [0, 0, s], open: true, stroke: dk, sw: 2 });
            if ((o.rust ?? 0.5) > 0) for (let k = 0; k < 3; k++) { const rx = x0 + L * (0.15 + 0.7 * rndW(o.id + "r" + i + j + s + k)), ry = y0 + CT.H * (0.2 + 0.6 * rndW(o.id + "q" + i + j + s + k)); dec.push({ p: [[rx, ry, s * (hw + 0.7)], [rx + 8, ry + 14, s * (hw + 0.7)], [rx - 3, ry + 30, s * (hw + 0.7)]], n: [0, 0, s], fill: "#7a3e22", op: 0.35 * (o.rust ?? 0.5) }); }
          }
          for (const ex of [x0, x1]) { const sx = ex === x1 ? 1 : -1; if (hasDoor && sx === end && dv > 0.02) continue; for (const z of [-hw + 12, -hw / 3, hw / 3, hw - 12]) dec.push({ p: [[ex + sx * 0.5, y0 + 10, z], [ex + sx * 0.5, y1 - 10, z]], n: [sx, 0, 0], open: true, stroke: dk, sw: hasDoor && sx === end ? 2.2 : 1 }); if (hasDoor && sx === end) dec.push({ p: [[ex + sx * 0.5, y0 + 4, 0], [ex + sx * 0.5, y1 - 4, 0]], n: [sx, 0, 0], open: true, stroke: INKW, sw: 1.4 }); }
          addPart(D, box(x0, x1, y0, y1, -hw, hw), T, { fill: col, inner: dv > 0.02, innerFill: "#1a1c1e", skip, lw: 2.4 }, dec);
          if (hasDoor && dv > 0.02) { // two leaves hinged at the end's corner posts, swinging out
            const ex = end > 0 ? x1 : x0, ang = Math.min(1, dv) * 172 * D2R;
            for (const s of [-1, 1]) {
              if (o.doors.leaves === "left" && s > 0) continue; if (o.doors.leaves === "right" && s < 0) continue;
              const hz = s * hw, fe = [ex + end * Math.sin(ang) * hw, hz - s * Math.cos(ang) * hw], nrm = [end * Math.cos(ang) * 2, -s * -Math.sin(ang) * 2 * 0];
              const q = [[ex, y0 + 3, hz], [fe[0], y0 + 3, fe[1]], [fe[0], y1 - 3, fe[1]], [ex, y1 - 3, hz]];
              const off = (p) => [p[0] + nrm[0], p[1], p[2] + s * Math.sin(ang) * 2];
              const M = { v: [...q, ...q.map(off)], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], fk: ["a", "b", "c", "d", "e", "f"] }; M.c = [(ex + fe[0]) / 2, (y0 + y1) / 2, (hz + fe[1]) / 2];
              const ld = []; for (const u of [0.3, 0.7]) ld.push({ p: [v3.lerp(q[0], q[1], u), v3.lerp(q[3], q[2], u)], open: true, stroke: "#2a2c2e", sw: 1.8 });
              addPart(D, M, T, { fill: shadeHex(col, 0.92), lw: 1.6 }, ld);
            }
          }
        }
        if (tp && o.tip.dust !== false) { const u = (t - tp.at - (tp.dur ?? 1.5) * 0.85) / 2.2; if (u > 0 && u < 1) { const cg = PJ(B.C, TPt(T0, [0, 0, tside * CT.H])), s0 = (B.kS * B.C.F) / Math.max(30, TPt(T0, [0, 0, tside * CT.H])[2]); for (let k = 0; k < 16; k++) { const a = rndW(o.id + "d" + k), b = rndW(o.id + "h" + k), x = cg[0] + (a - 0.5) * tot * s0 * (0.6 + 0.8 * u) * (0.7 + 0.6 * b), y = cg[1] - (10 + 90 * b) * s0 * u; D.fx.push({ d: circ([x, y], (14 + (40 + 40 * b) * u) * s0), fill: k % 3 ? "#a89c86" : "#8c826f", op: (0.35 + 0.25 * b) * (1 - u), stroke: "none", sw: 0 }); } } }
        void landed; void addLines; void MM; void Tl;
        poolDraw(E, "pB", E.GB, sortZ(D.back).map((c) => ({ ...c, fo: c.fo })));
        poolDraw(E, "pF", E.GF, sortZ(D.front));
        poolDraw(E, "pX", E.GX, D.fx);
      },
    };

    // ================================================================ 2. body_ramp — the slope of bodies against the outside of a wall, growing by day
    // { type: "body_ramp", id, foot: [[x, y], [x, y]] (the wall's foot line on the ground), toe?: [[x, y], [x, y]] (where the slope meets the
    //   ground; default the foot line moved toward the camera by 0.7 × the wall's height in px), wall? (m, 5.2: the wall's height), h: 0..1 |
    //   [[t, v]] (the ramp's height at the wall as a part of it: 0.5 = halfway, 0.92 = a body's length from the top, 1 = over the top), burnt?:
    //   [[t, 0..1]] | true (charred where it burned), smoke?: true, seed?, density? (1), climb?: true (a stage ground of `id`: a crowd / actor
    //   with `ground: "<id>"` keeps the toe's size while it walks up the slope), z? }
    // — a long mound of tangled bodies (heads, bent arms and legs every which way, W01 clothes), a dark mass under them, rising from the toe
    // to the wall (a slight concave profile); at h ≥ 1 its crest spills over the wall's top line.
    guardW("body_ramp");
    function rampGeo(o, S, t) {
      const f = o.foot || [[400, 800], [1500, 800]], mid = lerpP(f[0], f[1], 0.5), Hw = pxM(S, mid[0], mid[1], o.wall ?? 5.2), h = clamp(kvW(o.h, t, 0.5), 0, 1.08);
      const toe = o.toe || f.map((p) => [p[0], p[1] + 0.7 * Hw]);
      return { f, toe, Hw, h, mid };
    }
    OBJ.body_ramp = {
      make(g) { const E = { G: el("g", {}, g) }; E.mass = el("path", { stroke: "none", fill: "#1c1b18" }, E.G); E.bod = el("g", {}, E.G); E.sm = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const R = rampGeo(o, S, t), { f, toe, Hw, h } = R; sortW(S, o, o.z ?? Math.min(f[0][1], f[1][1]) + 1); // behind whoever stands on it (sorted at the wall's foot)
        if (h < 0.01) { poolDraw(E, "pb", E.bod, []); E.mass.setAttribute("d", ""); return; }
        // the surface: rows from the toe (v 0) up to the crest at the wall (v 1); its height there = h × wall; a soft concave profile
        const ht = h * Hw, prof = (v) => Math.pow(v, 1.25), surf = (u, v) => { const a = lerpP(toe[0], toe[1], u), b = lerpP(f[0], f[1], u), g = lerpP(a, b, v), wob = 0.04 * Math.sin(u * 19 + (o.seed || 0)) * ht; return [g[0], g[1] - ht * prof(v) * (1 - 0.18 * Math.pow(Math.abs(u - 0.5) * 2, 6)) - wob * v]; };
        const top = [], bot = []; for (let i = 0; i <= 30; i++) { const u = i / 30; top.push(surf(u, 1)); bot.push(lerpP(toe[0], toe[1], u)); }
        const edgeL = [], edgeR = []; for (let k = 0; k <= 10; k++) { edgeL.push(surf(0, k / 10)); edgeR.push(surf(1, k / 10)); }
        E.mass.setAttribute("d", "M" + bot.map(pt).join("L") + "L" + edgeR.map(pt).join("L") + "L" + top.slice().reverse().map(pt).join("L") + "L" + edgeL.slice().reverse().map(pt).join("L") + "Z"); E.mass.setAttribute("opacity", 0.72);
        const burnt = o.burnt === true ? 1 : kvW(o.burnt, t, 0), cmds = [], ms = scaleAt(S.plate, R.mid[1], R.mid[0]);
        const dens = o.density ?? 0.7, len = Math.hypot(f[1][0] - f[0][0], f[1][1] - f[0][1]), rows = Math.max(3, Math.round((ht + Math.abs(toe[0][1] - f[0][1])) / (9 * ms) * dens));
        const items = [];
        for (let r = 0; r < rows; r++) {
          const v = (r + 0.5) / rows, ya = surf(0.5, v)[1], kk = scaleAt(S.plate, Math.max(ya, f[0][1]), R.mid[0]) * 0.95, per = Math.max(2, Math.round(len / (40 * kk) * dens));
          for (let i = 0; i < per; i++) { const seed = (o.seed || 0) + "r" + r + "_" + i, u = (i + 0.2 + 0.6 * rndW(seed + "u")) / per, p = surf(u, v); items.push({ p, v, k: kk * (0.9 + 0.2 * rndW(seed + "k")), an: (rndW(seed + "a") - 0.5) * 1.3 + (rndW(seed + "b") > 0.8 ? 1.4 : 0), seed, col: deadCols[Math.floor(rndW(seed + "c") * deadCols.length * 0.999)] }); }
        }
        items.sort((a, b) => a.v - b.v).reverse(); // the crest first, the toe (nearest) last
        for (const it of items) bodyGlyph(cmds, it.p, it.k, it.an, it.seed, it.col, burnt > rndW(it.seed + "x"));
        poolDraw(E, "pb", E.bod, cmds);
        // smoke off a burnt ramp
        const sm = []; if ((o.smoke ?? burnt > 0) && burnt > 0) for (let k = 0; k < 12; k++) { const u = rndW("rs" + k), p = surf(0.1 + 0.8 * u, 0.6), age = (t * 0.18 + rndW("ra" + k)) % 1; sm.push({ d: circ([p[0] + 40 * age * ms, p[1] - 260 * age * ms], (14 + 50 * age) * ms), fill: "#4a4c4e", op: 0.45 * (1 - age) * burnt }); }
        poolDraw(E, "ps", E.sm, sm);
      },
    };

    // ================================================================ 3. wall_pour — the dead pouring over a wall's top like a breaking wave
    // { type: "wall_pour", top: [[x, y], [x, y]] (the wall's top line, on screen), foot: [[x, y], [x, y]] (its foot line on our side), at?, until?,
    //   rate? (per second, 14), run?: [x, y] (where they run on to after the drop: the lane toward the camera), runFor? (s, 1.6), size? (1), seed? }
    // — glyph dead (W01 heads, clothes, arms forward) heaving up over the top edge, toppling, dropping down the face, landing in a crouch and
    // running on toward `run`; cheap (hundreds). Pair with crowds that start where they land for the near rows.
    guardW("wall_pour");
    OBJ.wall_pour = {
      make(g) { const E = { G: el("g", {}, g) }; return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const tp = o.top || [[700, 600], [1200, 600]], ft = o.foot || tp.map((p) => [p[0], p[1] + 300]), a0 = o.at ?? 0, rate = o.rate ?? 14, cmds = [], until = o.until ?? 1e9, run = o.run, runFor = o.runFor ?? 1.6;
        const N = Math.ceil((Math.min(t, until) - a0) * rate);
        for (let i = Math.max(0, N - Math.ceil(rate * (2.6 + runFor))); i < N; i++) {
          const born = a0 + i / rate, tau = t - born; if (tau < 0) continue; const seed = (o.seed || 0) + "p" + i, u = rndW(seed + "u"), T0 = lerpP(tp[0], tp[1], u), F0 = lerpP(ft[0], ft[1], u), ms = scaleAt(S.plate, F0[1], F0[0]) * (o.size ?? 1) * (0.9 + 0.2 * rndW(seed + "s"));
          let x, y, rot, pose;
          if (tau < 0.35) { const e = tau / 0.35; x = T0[0]; y = T0[1] + (1 - e) * 30 * ms; rot = -30 * e; pose = "up"; }
          else if (tau < 0.95) { const e = (tau - 0.35) / 0.6; x = T0[0] + (F0[0] - T0[0]) * e + Math.sin(e * Math.PI) * 14 * ms; y = T0[1] + (F0[1] - T0[1]) * e * e; rot = -30 - 200 * e * (rndW(seed + "r") > 0.5 ? 1 : 0.4); pose = "fall"; }
          else if (tau < 1.2) { x = F0[0]; y = F0[1]; rot = 0; pose = "crouch"; }
          else { const e = clamp((tau - 1.2) / runFor, 0, 1); if (!run || e >= 1) { if (e >= 1 && run) continue; x = F0[0]; y = F0[1]; pose = "crouch"; rot = 0; } else { const tg = [run[0] + (u - 0.5) * 300 * ms, run[1]]; x = F0[0] + (tg[0] - F0[0]) * e; y = F0[1] + (tg[1] - F0[1]) * e; pose = "run"; rot = 0; } }
          const k = ms * (pose === "run" ? 1 + 0.6 * clamp((tau - 1.2) / runFor, 0, 1) * (run ? Math.max(0, (run[1] - F0[1]) / 400) : 0) : 1), ph = tau * 7 + u * 9, col = deadCols[Math.floor(rndW(seed + "c") * deadCols.length * 0.999)];
          const R = (dx, dy) => { const r = rot * D2R; return [x + (dx * Math.cos(r) - dy * Math.sin(r)) * k, y + (dx * Math.sin(r) + dy * Math.cos(r)) * k]; };
          const legA = pose === "run" ? 26 * Math.sin(ph) : pose === "crouch" ? 30 : 10, armY = pose === "up" ? -96 : -62;
          const body = `M${pt(R(0, -78))} L${pt(R(0, -40))} M${pt(R(0, -40))} L${pt(R(Math.sin(legA * D2R) * 40, -40 + Math.cos(legA * D2R) * 40 * (pose === "crouch" ? 0.6 : 1)))} M${pt(R(0, -40))} L${pt(R(-Math.sin(legA * D2R) * 40, -40 + Math.cos(legA * D2R) * 40 * (pose === "crouch" ? 0.6 : 1)))} M${pt(R(0, -70))} L${pt(R(22, armY))} M${pt(R(0, -70))} L${pt(R(26, armY + 6))}`;
          cmds.push({ d: body, stroke: INKW, sw: 4.2 * k }, { d: `M${pt(R(0, -76))} L${pt(R(0, -44))}`, stroke: col, sw: 3 * k }, { d: circ(R(0, -88), 9 * k), fill: "#a9b89a", stroke: INKW, sw: 1.6 * k });
        }
        poolDraw(E, "pp", E.G, cmds);
      },
    };

    // ================================================================ 4. razor_wire — concertina coils on steel stakes along a foot line
    // { type: "razor_wire", id, from, to (the foot line), h? (m, 0.9: a coil's height), rows? (1 | 2: two side by side + one on top), stakes?
    //   (m between stakes, 3), color? ("#a7b0b6"), glint?: true (the floodlights catch the blades), bury?: 0..1 | [[t, v]] (bodies piled over
    //   it: the coils sink under a band of bodies), shake?: [[t0, t1]] (the dead pressing on it: it trembles), z? }
    guardW("razor_wire");
    OBJ.razor_wire = {
      make(g) { const E = { G: el("g", {}, g) }; E.gb = el("g", {}, E.G); E.gw = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const a = o.from || [400, 900], b = o.to || [1500, 900], mid = lerpP(a, b, 0.5), Hc = pxM(S, mid[0], mid[1], o.h ?? 0.9), L = Math.hypot(b[0] - a[0], b[1] - a[1]); sortW(S, o, o.z ?? Math.max(a[1], b[1]) + 1);
        const col = o.color || "#a7b0b6", shake = winW(o.shake, t) ? 1.6 * Math.sin(t * 47) : 0, bury = clamp(kvW(o.bury, t, 0), 0, 1), cmds = [], bodies = [];
        const coils = (o.rows ?? 1) >= 2 ? [[-0.55, 0, 1], [0.55, 0, 1], [0, 0.82, 0.92]] : [[0, 0, 1]];
        const nLoops = Math.max(4, Math.round(L / (Hc * 0.42)));
        for (const [dz, dy, sc] of coils) {
          const r = (Hc / 2) * sc, back = [], front = [];
          for (let i = 0; i <= nLoops * 16; i++) { const s = i / 16, u = s / nLoops, an = s * 2 * Math.PI, p = lerpP(a, b, u), cx = p[0] + dz * r * 0.6, cy = p[1] - r - dy * 2 * r + dz * r * 0.25 + shake; const q = [cx + Math.sin(an) * r * 0.32, cy - Math.cos(an) * r]; (Math.cos(an) > 0 ? back : front).push([q, i]); }
          let db = "", df = "", last = -9; for (const [q, i] of back) { db += (i === last + 1 ? "L" : "M") + pt(q); last = i; } last = -9; for (const [q, i] of front) { df += (i === last + 1 ? "L" : "M") + pt(q); last = i; }
          const sw = Math.max(0.7, Hc * 0.012);
          cmds.push({ d: db, stroke: shadeHex(col, 0.55), sw }, { d: df, stroke: INKW, sw: sw * 2.1 }, { d: df, stroke: col, sw: sw * 1.1 });
          let bd = ""; for (let i = 0; i < nLoops * 6; i++) { const s = (i + 0.5) / 6, u = s / nLoops, an = s * 2 * Math.PI, p = lerpP(a, b, u), cx = p[0] + dz * r * 0.6, cy = p[1] - r - dy * 2 * r + dz * r * 0.25, q = [cx + Math.sin(an) * r * 0.32, cy - Math.cos(an) * r], tk = r * 0.09; bd += `M${pt([q[0] - tk, q[1] - tk * 0.4])} L${pt([q[0] + tk, q[1] + tk * 0.4])} `; }
          cmds.push({ d: bd, stroke: col, sw: sw * 1.2 });
          if (o.glint !== false) for (let k = 0; k < Math.round(nLoops / 2); k++) { const ph = (t * 0.6 + rndW("gl" + k + dz)) % 1; if (ph > 0.12) continue; const u = rndW("gu" + k + dz), p = lerpP(a, b, u); cmds.push({ d: circ([p[0], p[1] - r * (1 + Math.sin(k)) - dy * 2 * r], r * 0.08 * (1 - ph / 0.12) + 0.8), fill: "#ffffff", op: 0.9 }); }
        }
        const nSt = Math.max(2, Math.round(L / pxM(S, mid[0], mid[1], o.stakes ?? 3))); let sd = "";
        for (let i = 0; i <= nSt; i++) { const p = lerpP(a, b, i / nSt); sd += `M${pt(p)} L${pt([p[0], p[1] - Hc * ((o.rows ?? 1) >= 2 ? 1.7 : 1.05)])} `; }
        cmds.unshift({ d: sd, stroke: INKW, sw: Math.max(1, Hc * 0.05) }, { d: sd, stroke: "#5e6366", sw: Math.max(0.6, Hc * 0.03) });
        if (bury > 0.01) { const per = Math.max(3, Math.round(L / (pxM(S, mid[0], mid[1], 0.9)))), rws = Math.max(1, Math.round(bury * 4)); for (let r = 0; r < rws; r++) for (let i = 0; i < per; i++) { const sd2 = "bw" + r + "_" + i, u = (i + rndW(sd2)) / per, p = lerpP(a, b, u), k = scaleAt(S.plate, p[1], p[0]) * 0.9; bodyGlyph(bodies, [p[0], p[1] - (r + 0.5) * Hc * 0.42 * bury - 4 * k], k, (rndW(sd2 + "a") - 0.5) * 1.2, sd2, deadCols[i % deadCols.length], false); } }
        poolDraw(E, "pw", E.gw, cmds); poolDraw(E, "pb", E.gb, []); poolDraw(E, "pb2", E.G, bodies);
      },
    };

    // ================================================================ 5. sandbags — a sandbag wall along a line, or a ring (an MG pit)
    // { type: "sandbags", id, from, to (the foot line) | ring?: { x, y, r (m, 1.5), open? (deg gap toward the camera: 0) }, h? (m, 1.0), color?
    //   ("#b9a57a"), z? } — rows of rounded bags laid like bricks in the plate's perspective (bigger near), each row a little in from the one under it.
    guardW("sandbags");
    OBJ.sandbags = {
      make(g) { return { G: el("g", {}, g) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const col = o.color || "#b9a57a", cmds = []; let pts;
        if (o.ring) { // a ring (or its far / near half: `half`), one bag per segment
          const R0 = o.ring, rr = R0.r ?? 1.5, gap = (R0.open ?? 0) * D2R, cx = R0.x, cy = R0.y, rx = pxM(S, cx, cy, rr), ry = rx * (R0.flat ?? 0.32);
          // screen y = cy + sin(a)·ry: the near half is a ∈ (0, π), the far half (π, 2π); the opening is centred on a = π/2 (toward the camera)
          const arcs = R0.half === "far" ? [[Math.PI, 2 * Math.PI]] : R0.half === "near" ? (gap > 0 ? [[0, Math.PI / 2 - gap / 2], [Math.PI / 2 + gap / 2, Math.PI]] : [[0, Math.PI]]) : [[Math.PI / 2 + gap / 2, Math.PI / 2 + 2 * Math.PI - gap / 2]];
          const arcPts = ([a0, a1]) => { const nSeg = Math.max(1, Math.round(((a1 - a0) * rr) / 0.72)), q = []; for (let i = 0; i <= nSeg; i++) { const a = a0 + (a1 - a0) * (i / nSeg); q.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return q; };
          pts = arcPts(arcs[0]); hidW(o, "_pts2", arcs[1] ? arcPts(arcs[1]) : null);
          sortW(S, o, o.z ?? (R0.half === "far" ? cy - 8 : cy + ry));
        }
        else { const a = o.from || [600, 900], b = o.to || [1300, 900]; pts = [a, b]; sortW(S, o, o.z ?? Math.max(a[1], b[1]) + 1); }
        const segs = []; for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]); if (o._pts2) for (let i = 0; i < o._pts2.length - 1; i++) segs.push([o._pts2[i], o._pts2[i + 1]]);
        const ref = pts[Math.floor(pts.length / 2)], hpx = pxM(S, ref[0], ref[1], o.h ?? 1.0), rows = Math.max(2, Math.round((o.h ?? 1.0) / 0.2));
        const bags = [];
        for (let r = 0; r < rows; r++) for (const [p, q] of segs) {
          const k = scaleAt(S.plate, p[1], p[0]), bl = pxM(S, p[0], p[1], 0.62), L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / bl)), off = r % 2 && !o.ring ? 0.5 : 0;
          for (let i = 0; i < n; i++) { const u0 = (i + off) / n, u1 = Math.min(1, (i + off + 1) / n); if (u0 >= 1) continue; const c0 = lerpP(p, q, u0), c1 = lerpP(p, q, u1), y = -(r + 0.5) * (hpx / rows); bags.push({ c0: [c0[0], c0[1] + y], c1: [c1[0], c1[1] + y], th: hpx / rows, r, k, yy: (c0[1] + c1[1]) / 2 }); }
        }
        bags.sort((x, y) => x.r - y.r || x.yy - y.yy);
        for (const g of bags) { const dx = g.c1[0] - g.c0[0], dy = g.c1[1] - g.c0[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, h = g.th * 0.62, sh = Math.min(L * 0.22, h); const A = [g.c0[0] + dx * 0.04, g.c0[1] + dy * 0.04], B = [g.c1[0] - dx * 0.04, g.c1[1] - dy * 0.04]; const d = `M${pt([A[0] + sh * dx / L, A[1] - h + sh * dy / L])} L${pt([B[0] - sh * dx / L, B[1] - h - sh * dy / L])} Q${pt([B[0] + dx * 0.02, B[1] - h])} ${pt([B[0], B[1] - h * 0.1])} Q${pt([B[0] + dx * 0.02, B[1] + h * 0.6])} ${pt([B[0] - sh * dx / L, B[1] + h * 0.55])} L${pt([A[0] + sh * dx / L, A[1] + h * 0.55])} Q${pt([A[0] - dx * 0.02, A[1] + h * 0.6])} ${pt([A[0], A[1] - h * 0.1])} Q${pt([A[0] - dx * 0.02, A[1] - h])} ${pt([A[0] + sh * dx / L, A[1] - h + sh * dy / L])} Z`; void nx; void ny; cmds.push({ d, fill: shadeHex(col, 0.86 + 0.14 * rndW("sb" + g.r + g.yy)), stroke: INKW, sw: Math.max(0.8, 1.6 * g.k) }); cmds.push({ d: `M${pt([A[0] + sh * dx / L, A[1] - h * 0.55])} L${pt([B[0] - sh * dx / L, B[1] - h * 0.55])}`, stroke: shadeHex(col, 1.15), sw: Math.max(0.6, 1.4 * g.k) }); }
        poolDraw(E, "pc", E.G, cmds);
      },
    };

    // ================================================================ 6. mg_post — a machine gun on a tripod behind sandbags (a wall top, a tower)
    // { type: "mg_post", id, x, y (the gun's foot), s?, face? (±1), aim?: [x, y] | [[t, [x, y]]] (where it points), ring?: true | { r, open }
    //   (a sandbag ring round it), fire?: [[t0, t1]] (bursts), rate? (rounds/s, 11), tracer? (every 4th), dry?: t (the belt runs out: a click, the
    //   bursts stop), feed?: [[t, dur]] (a new belt: the gun is silent while the gunner feeds it), kill?: true | [crowd index…] (rounds drop the
    //   crowd members nearest the aim point), spread? (px, 50), impacts?: true, z? } — seat `gunner` (an actor `ride: "<id>", seat: "gunner"`:
    //   kneeling behind it, hands on the grips). A gun firing from off the frame (over the lens, from the towers behind the camera) = lane_fire.
    // ================================================================ 7. lane_fire — machine-gun fire into a lane from guns on or off the frame
    // { type: "lane_fire", guns: [{ from: [x, y] (the muzzle; may be off the frame: tracers come over the lens) | post: "<mg_post id>", walk?:
    //   [[t, [x, y]]] (the aim point walking: the radio calls), aim?: [x, y], fire?: [[t0, t1]], rate? (11), dry?: t, feed?: [[t, dur]], spread?
    //   (px, 60), color? (tracer "#ffd27a") }], kill?: true | [crowd index…] (every round has a chance to drop the member nearest its impact:
    //   kill waves written for you), killRate? (0.45: kills per round), impacts?: true, z? }
    // Tracers (every 4th round) streak from the muzzle to the impact; impacts = dust kicks + sparks on the ground round the aim point; brass
    // and the flash at a muzzle on the frame; `dry` stops a gun (a click), `feed` silences it for the feed.
    guardW("mg_post"); guardW("lane_fire");
    function gunRounds(G, t0, t1) { // round times in [t0, t1] (absolute) honouring fire / dry / feed
      const rate = G.rate ?? 11, out = [];
      for (const [a, b] of G.fire || [[0, 1e9]]) { for (let k = 0; ; k++) { const tr = a + k / rate; if (tr >= b || tr > t1) break; if (tr < t0) continue; if (G.dry != null && tr >= G.dry && !(G.feed || []).some(([f, d]) => tr >= f + (d ?? 1.6) && f >= G.dry)) continue; if ((G.feed || []).some(([f, d]) => tr >= f && tr < f + (d ?? 1.6))) continue; out.push(tr); } }
      return out;
    }
    const aimOf = (G, t) => { if (!G.walk && (G._self || G._post)) return aimPt(G._post || G, t); if (G.walk) { let p = G.walk[0][1]; for (let i = 0; i < G.walk.length; i++) { const [k, q] = G.walk[i]; if (t >= k) { const nx = G.walk[i + 1]; p = nx && t < nx[0] ? lerpP(q, nx[1], smW((t - k) / (nx[0] - k))) : q; } } return p; } return G.aim || [960, 700]; };
    const impactOf = (G, tr, k) => { const p = aimOf(G, tr), sp = G.spread ?? 60; return [p[0] + (rndW("ix" + k + tr.toFixed(3)) - 0.5) * 2 * sp, p[1] + (rndW("iy" + k + tr.toFixed(3)) - 0.5) * sp * 0.5]; };
    function mgMuzzle(o, t, S) { const s = o.s || scaleAt(S.plate, o.y, o.x), A = aimPt(o, t), an = Math.atan2(A[1] - (o.y - 46 * s), A[0] - o.x), L = 62 * s; return { p: [o.x + Math.cos(an) * L, o.y - 46 * s + Math.sin(an) * L], an, s, f: Math.cos(an) >= 0 ? 1 : -1 }; }
    function aimPt(o, t) { if (Array.isArray(o.aim) && Array.isArray(o.aim[0]) && Array.isArray(o.aim[0][1])) return aimOf({ walk: o.aim }, t); return o.aim || [o.x + (o.face ?? 1) * 600, o.y + 40]; }
    function gunsOf(o, S) {
      if (o.type === "mg_post") return [{ ...o, post: o.id, _self: true }];
      return (o.guns || []).map((G) => { if (!G.post) return G; const ob = S.objs.find((x) => x.o.id === G.post && x.o.type === "mg_post"); return ob ? { ...ob.o, ...G, _post: ob.o } : G; });
    }
    function gunFrom(G, t, S) { if (G._self || G._post) { const P = G._post || G; return mgMuzzle(P, t, S).p; } return G.from || [960, 1300]; }
    function fireDraw(E, o, t, S, cmds, fx) {
      const guns = gunsOf(o, S);
      guns.forEach((G, gi) => {
        const rs = gunRounds(G, t - 0.4, t), from = gunFrom(G, t, S), col = G.color || "#ffd27a", tr = G.tracer ?? 4;
        rs.forEach((tr0, k) => {
          const age = t - tr0, idx = Math.round(tr0 * (G.rate ?? 11)), imp = impactOf(G, tr0, gi), fly = 0.12;
          if (idx % tr === 0 && age < fly) { // a tracer: thick and bright near the muzzle (the lens), a thin streak at the far end
            const u0 = Math.max(0, age / fly - 0.4), u1 = Math.min(1, age / fly + 0.06), p0 = lerpP(from, imp, u0), p1 = lerpP(from, imp, u1), near = 1 - 0.7 * u0, w0 = (G.width ?? 7) * near;
            cmds.push({ d: `M${pt(p0)} L${pt(p1)}`, stroke: col, sw: w0 * 2.2, op: 0.25 }, { d: `M${pt(p0)} L${pt(p1)}`, stroke: col, sw: w0, op: 0.95 }, { d: `M${pt(p0)} L${pt(p1)}`, stroke: "#fff6dc", sw: w0 * 0.4, op: 1 });
          }
          if (o.impacts !== false && age >= fly && age < fly + 0.4) { const u = (age - fly) / 0.4, ks = scaleAt(S.plate, imp[1], imp[0]), j = (k % 3) - 1; fx.push({ d: circ([imp[0] + j * 6 * ks, imp[1] - 26 * ks * u], (7 + 26 * u) * ks), fill: "#b3a68e", op: 0.75 * (1 - u) }, { d: circ([imp[0] - j * 9 * ks, imp[1] - 12 * ks * u], (5 + 16 * u) * ks), fill: "#8f8573", op: 0.6 * (1 - u) }); if (u < 0.3) fx.push({ d: `M${pt([imp[0] - 10 * ks, imp[1] - 2])} L${pt([imp[0] + 10 * ks, imp[1] - 22 * ks])} M${pt([imp[0] + 8 * ks, imp[1] - 1])} L${pt([imp[0] - 6 * ks, imp[1] - 24 * ks])} M${pt([imp[0], imp[1]])} L${pt([imp[0] + 2 * ks, imp[1] - 28 * ks])}`, stroke: "#ffe7a0", sw: 2 * ks, op: 1 - u * 3.3 }); }
          if ((G._self || G._post) && age < 0.05) { const P = G._post || G, m = mgMuzzle(P, t, S), r = 26 * m.s; cmds.push({ d: `M${pt(m.p)} L${pt([m.p[0] + Math.cos(m.an) * r * 1.6, m.p[1] + Math.sin(m.an) * r * 1.6])} L${pt([m.p[0] + Math.cos(m.an + 0.5) * r * 0.7, m.p[1] + Math.sin(m.an + 0.5) * r * 0.7])} Z M${pt(m.p)} L${pt([m.p[0] + Math.cos(m.an - 0.5) * r * 0.7, m.p[1] + Math.sin(m.an - 0.5) * r * 0.7])} L${pt([m.p[0] + Math.cos(m.an) * r, m.p[1] + Math.sin(m.an) * r])} Z`, fill: "#ffd66a", stroke: "#fff3c4", sw: 1, op: 1 }); }
        });
      });
    }
    OBJ.mg_post = {
      make(g) { const E = { G: el("g", {}, g) }; E.gun = el("g", {}, E.G); E.fx = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        sortW(S, o, o.z ?? o.y + 1);
        const m = mgMuzzle(o, t, S), s = m.s, base = [o.x, o.y - 46 * s], an = m.an, cmds = [], fx = [];
        const rs = gunRounds(o, t - 0.06, t), kick = rs.length ? -3 * s : 0, ca = Math.cos(an), sa = Math.sin(an), P = (x, y) => [base[0] + (x + kick) * ca - y * sa, base[1] + (x + kick) * sa + y * ca];
        // tripod legs, the receiver, the barrel + flash hider, the grips, the belt box + a belt hanging
        cmds.push({ d: `M${pt([o.x, o.y - 44 * s])} L${pt([o.x - 26 * s, o.y])} M${pt([o.x, o.y - 44 * s])} L${pt([o.x + 24 * s, o.y])} M${pt([o.x, o.y - 44 * s])} L${pt([o.x - 4 * s, o.y + 6 * s])}`, stroke: INKW, sw: 3.2 * s });
        cmds.push({ d: `M${pt(P(-26, -7))} L${pt(P(16, -7))} L${pt(P(16, 7))} L${pt(P(-26, 7))} Z`, fill: "#2a2d30", stroke: INKW, sw: 1.4 * s });
        cmds.push({ d: `M${pt(P(16, 0))} L${pt(P(62, 0))}`, stroke: INKW, sw: 6 * s }, { d: `M${pt(P(16, 0))} L${pt(P(62, 0))}`, stroke: "#3a3e42", sw: 3.6 * s }, { d: `M${pt(P(-26, 2))} L${pt(P(-36, 12))}`, stroke: INKW, sw: 3.4 * s });
        const dry = o.dry != null && t >= o.dry && !(o.feed || []).some(([f, d]) => t >= f + (d ?? 1.6) && f >= o.dry);
        cmds.push({ d: `M${pt(P(-8, 8))} L${pt(P(6, 8))} L${pt(P(6, 26))} L${pt(P(-8, 26))} Z`, fill: "#4a5236", stroke: INKW, sw: 1.2 * s });
        if (!dry) cmds.push({ d: `M${pt(P(-4, 7))} Q${pt(P(-14, 22))} ${pt(P(-6, 30))}`, stroke: "#c9a24a", sw: 3 * s });
        if (o.ring) { /* a sandbag ring is its own sandbags object (mount writes it) */ }
        // brass: little bright flicks to the side for each recent round
        for (const tr0 of gunRounds(o, t - 0.35, t)) { const u = (t - tr0) / 0.35, k = Math.round(tr0 * 37) % 5; fx.push({ d: `M${pt([base[0] + (8 - 30 * u) * s * (o.face ?? 1), base[1] - (20 - 60 * u * u) * s + k])} l${f1(3 * s)},${f1(1.5 * s)}`, stroke: "#e0b050", sw: 2 * s, op: 1 - u }); }
        fireDraw(E, o, t, S, fx, fx);
        poolDraw(E, "pg", E.gun, cmds); poolDraw(E, "pf", E.fx, fx);
      },
      seat(o, sk, t, S) { S = S || o._stage; const s = o.s || scaleAt(S.plate, o.y, o.x), f = (aimPt(o, t)[0] >= o.x ? 1 : -1); return { x: o.x - f * 46 * s, y: o.y + 2, s, face: f, z: (o.z ?? o.y) + 0.5, pose: "mg_kneel" }; },
    };
    OBJ.lane_fire = {
      make(g, o) { const S = o._stage; if (S && S.front) try { S.front.appendChild(g); } catch (e) { /* */ } const E = { G: el("g", {}, g) }; E.a = el("g", {}, E.G); E.b = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) { S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return; const cmds = [], fx = []; fireDraw(E, o, t, S, cmds, fx); poolDraw(E, "pa", E.a, fx); poolDraw(E, "pb", E.b, cmds); },
    };

    // ================================================================ 8. horn_speaker — grey civil-defence horn speakers on a pole / a tower
    // { type: "horn_speaker", id, x, y (the pole's foot; with h: 0 the cluster itself), h? (m, 6), s?, horns? (3), face? (1 | −1 | 0: the
    //   cluster's turn), talk?: [[t0, t1]] (the PA is on: the horn mouths pulse, sound rings go out), color? ("#8e959a"), z? } — "Proceed to the
    //   northeast evacuation point." = a `talk` window + the voice line / SFX `pa-evac-loop`; silent = no window.
    guardW("horn_speaker");
    OBJ.horn_speaker = {
      make(g) { return { G: el("g", {}, g) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = o.s || scaleAt(S.plate, o.y, o.x), Hp = ((o.h ?? 6) * 100) / 1.8 * s, top = [o.x, o.y - Hp], col = o.color || "#8e959a", cmds = [], n = o.horns ?? 3, f = o.face ?? 1;
        sortW(S, o, o.z ?? o.y);
        if (Hp > 1) cmds.push({ d: `M${pt([o.x, o.y])} L${pt(top)}`, stroke: INKW, sw: 6 * s }, { d: `M${pt([o.x, o.y])} L${pt(top)}`, stroke: "#6e7478", sw: 3.6 * s });
        const talk = winW(o.talk, t), pulse = talk ? 1 + 0.06 * Math.sin(t * 38) : 1;
        for (let i = 0; i < n; i++) {
          const a = (n === 1 ? 0 : (i / (n - 1) - 0.5) * 2.2) + (f === 0 ? 0 : f < 0 ? Math.PI : 0), dir = [Math.cos(a), Math.sin(a) * 0.35 - 0.12], L = 34 * s, R0 = 4 * s, R1 = 14 * s * pulse;
          const b = [top[0] + dir[0] * 6 * s, top[1] + dir[1] * 6 * s - 4 * s * i % 2], e = [b[0] + dir[0] * L, b[1] + dir[1] * L], nx = -dir[1], ny = dir[0];
          cmds.push({ d: `M${pt([b[0] + nx * R0, b[1] + ny * R0])} L${pt([e[0] + nx * R1, e[1] + ny * R1])} L${pt([e[0] - nx * R1, e[1] - ny * R1])} L${pt([b[0] - nx * R0, b[1] - ny * R0])} Z`, fill: col, stroke: INKW, sw: 1.6 * s });
          cmds.push({ d: `M${pt([e[0] + nx * R1, e[1] + ny * R1])} Q${pt([e[0] + dir[0] * 4 * s, e[1] + dir[1] * 4 * s])} ${pt([e[0] - nx * R1, e[1] - ny * R1])}`, stroke: shadeHex(col, 0.55), sw: 2.2 * s });
          if (talk) for (let k = 0; k < 3; k++) { const ph = (t * 1.6 + k / 3) % 1, rr = (16 + 90 * ph) * s, c = [e[0] + dir[0] * rr * 0.6, e[1] + dir[1] * rr * 0.6]; cmds.push({ d: `M${pt([c[0] + nx * rr * 0.5, c[1] + ny * rr * 0.5])} Q${pt([c[0] + dir[0] * rr * 0.4, c[1] + dir[1] * rr * 0.4])} ${pt([c[0] - nx * rr * 0.5, c[1] - ny * rr * 0.5])}`, stroke: "#e8edf0", sw: 1.6 * s, op: 0.6 * (1 - ph) }); }
        }
        cmds.push({ d: circ(top, 6 * s), fill: "#5e6468", stroke: INKW, sw: 1.4 * s });
        poolDraw(E, "ph", E.G, cmds);
      },
    };

    // ================================================================ 9. plank_bridge — a plank across a gap between two roofs, bowing under whoever is on it
    // { type: "plank_bridge", id, from, to (its two rest points on the edges, on screen), w? (m, 0.3), color? ("#a7834f"), load?: ["<actor key>",
    //   …] (they cross it: it bows under each, `sag` m at the middle per person (0.14)), bounce?: true, drop?: t (it slides off and falls: gone
    //   below), z? } — a thick board in perspective (top face, the near edge, the grain) with a dark gap shadow under it. A crosser: an actor
    //   walking / crawling `go` from `from` to `to` (+ `load`): his feet follow the bowed board.
    guardW("plank_bridge");
    function plankSag(o, S, t, u) { // px down at u (0..1) along the plank
      if (!o.load || !S || !S.actors) return 0; let d = 0; const a = o.from, b = o.to, L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
      for (const k of o.load) { const A = S.actors[k]; if (!A || !A.cur || A.cur.x == null) continue; const v = clamp(((A.cur.x - a[0]) * (b[0] - a[0]) + (A.cur.y - a[1]) * (b[1] - a[1])) / L2, 0, 1); if (v <= 0.01 || v >= 0.99) continue; const mid = lerpP(a, b, 0.5), sg = pxM(S, mid[0], mid[1], o.sag ?? 0.14) * Math.sin(Math.PI * v) * (1 + (o.bounce !== false ? 0.15 * Math.sin(t * 9) : 0)); d += sg * (u <= v ? u / v : (1 - u) / (1 - v)); }
      return d;
    }
    OBJ.plank_bridge = {
      make(g) { return { G: el("g", {}, g) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const a = o.from || [700, 700], b = o.to || [1200, 700], mid = lerpP(a, b, 0.5), wpx = pxM(S, mid[0], mid[1], o.w ?? 0.3), th = Math.max(3, wpx * 0.28), col = o.color || "#a7834f", cmds = [];
        sortW(S, o, o.z ?? Math.max(a[1], b[1]) - 0.5);
        let dropY = 0, rot = 0; if (o.drop != null && t >= o.drop) { const u = t - o.drop; dropY = 900 * u * u; rot = 30 * u; }
        const N = 16, topE = [], botE = [], under = [];
        for (let i = 0; i <= N; i++) { const u = i / N, p = lerpP(a, b, u), sg = plankSag(o, S, t, u) + dropY; topE.push([p[0], p[1] + sg - wpx * 0.35]); botE.push([p[0], p[1] + sg + wpx * 0.35 * 0]); under.push([p[0], p[1] + sg + th]); }
        void rot;
        cmds.push({ d: "M" + botE.map(pt).join("L") + "L" + under.slice().reverse().map(pt).join("L") + "Z", fill: shadeHex(col, 0.66), stroke: INKW, sw: 1.6 });
        cmds.push({ d: "M" + topE.map(pt).join("L") + "L" + botE.slice().reverse().map(pt).join("L") + "Z", fill: col, stroke: INKW, sw: 2 });
        for (let k = 1; k < 3; k++) { const g2 = topE.map((p, i) => lerpP(p, botE[i], k / 3)); cmds.push({ d: "M" + g2.map(pt).join("L"), stroke: shadeHex(col, 0.78), sw: 1 }); }
        poolDraw(E, "pp", E.G, cmds);
      },
    };
    // a crosser's feet follow the bowed plank (joints moved down by the sag at his place — NEVER shift unit vector `up`!)
    HOOKS.onJoints("e040a_plank", (A, st, t, depth, J) => {
      const S = (typeof CUR !== "undefined" && CUR) || null; if (!S || !J || !J.hip || !S.objs) return J;
      for (const ob of S.objs) { const o = ob.o; if (o.type !== "plank_bridge" || !o.load || !o.load.includes(A.key)) continue; const a = o.from, b = o.to, L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, v = clamp(((st.x - a[0]) * (b[0] - a[0]) + (st.y - a[1]) * (b[1] - a[1])) / L2, 0, 1); if (v <= 0.01 || v >= 0.99) continue; const sg = plankSag(o, S, t, v), hs = (st.sNow || 1) * (A.spec.height || 1); if (!(hs > 0)) continue; const dy = sg / hs, mv = (q) => [q[0], q[1] + dy]; return { ...J, hip: mv(J.hip), neck: mv(J.neck), sh: mv(J.sh), knee: J.knee.map(mv), foot: J.foot.map(mv), toe: J.toe.map(mv), elbow: J.elbow.map(mv), hand: J.hand.map(mv), head: { ...J.head, c: mv(J.head.c) } }; }
      return J;
    });

    // ================================================================ mount: lane / mg kill waves, mg rings, pole_push steps, ramp grounds
    // step `pole_push: "<target key>" | { target, dur? (0.5), fall?: { to?: [x, y] | null, drop? (px, 900), dur? (0.9), spin? } }` — the actor (a
    //   `light_pole` in both hands) cocks it back, drives the steel end into the climber's chest at t, recovers; the climber goes over backward off
    //   the wall top (`fall_off`: down the ramp / out of the frame).
    HOOKS.onMount("e040a_wall", {
      pre(S) {
        const st = (S.shot && S.shot.stage) || {};
        // the ramp grounds (climbers keep the toe's size)
        for (const ob of S.objs) { const o = ob.o; if (o.type === "body_ramp" && o.climb !== false && o.id) { const R = rampGeo(o, S, 0), m = lerpP(R.toe[0], R.toe[1], 0.5), px = scaleAt(S.plate, m[1], m[0]) * 100; st.grounds = (st.grounds || []).concat([{ id: o.id, only: true, ground: [[0, px], [2000, px]] }]); STAGE_GROUNDS = st.grounds; } }
        // sandbag rings round mg posts
        for (const ob of S.objs.slice()) { const o = ob.o; if (o.type !== "mg_post" || !o.ring || o._ring40) continue; hidW(o, "_ring40", true); const R = o.ring === true ? {} : o.ring; for (const half of ["far", "near"]) { const so = { type: "sandbags", ring: { x: o.x - (o.face ?? 1) * 10, y: o.y + 4, r: R.r ?? 1.4, open: R.open ?? 0, half }, h: R.h ?? 0.6, color: R.color }; so._stage = S; const g = el("g", {}, null); S.objs.push({ o: so, g, E: OBJ.sandbags.make(g, so), sortable: true }); } }
        // kills: every round of a gun with `kill` has a chance to drop the crowd member nearest its impact → crowd kill waves
        for (const ob of S.objs) {
          const o = ob.o; if ((o.type !== "lane_fire" && o.type !== "mg_post") || !o.kill || o._kw40) continue; hidW(o, "_kw40", true);
          const idx = o.kill === true ? S.crowds.map((c, i) => i).filter((i) => S.crowds[i].C.kind !== "human") : o.kill; const kr = o.killRate ?? 0.45;
          for (const [gi, G] of gunsOf(o, S).entries()) {
            const rounds = gunRounds(G, 0, S.shotDur || 12); let acc = 0;
            for (let k = 0; k < rounds.length; k += 6) { const tr = rounds[k], n = Math.floor((acc += kr * Math.min(6, rounds.length - k))); acc -= n; if (n < 1) continue; const imp = impactOf(G, tr, gi);
              for (const ci of idx) { const C = S.crowds[ci] && S.crowds[ci].C; if (!C) continue; const W = { at: tr + 0.12, dur: 6 / (G.rate ?? 11), n: Math.max(1, Math.round(n / idx.length)), order: "near", from: imp, jitter: 0.05 }; C.kill = (C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : []).concat([W]); hidW(C, "_kills", null); } }
          }
        }
        // an mg_post's gunner feeds the belt during each `feed` window (mg_feed), kneels on the gun again after
        for (const A of S.list) { if (!A.ride || A._mgf40) continue; const ob = S.objs.find((x) => x.o.id === A.ride && x.o.type === "mg_post"); if (!ob || !(ob.o.feed || []).length) continue; hidW(A, "_mgf40", true); const add = []; for (const [f, d] of ob.o.feed) add.push({ t: f, pose: "mg_feed", blend: 0.2 }, { t: f + (d ?? 1.6), pose: "mg_kneel", blend: 0.25 }); A.do = (A.do || []).concat(add).sort((x, y) => (x.t ?? 0) - (y.t ?? 0)); }
        // pole_push steps
        for (const A of S.list) {
          const L = A.do || []; if (!L.some((q) => q && q.pole_push)) continue; const add = [];
          for (const q of L) {
            if (!q || !q.pole_push || typeof q.t !== "number") continue; const P = typeof q.pole_push === "string" ? { target: q.pole_push } : q.pole_push, T = q.t, du = P.dur ?? 0.5;
            add.push({ t: T - 0.32, pose: "pole_thrust_wind", blend: 0.16 }, { t: T, pose: "pole_mid", blend: 0.07 }, { t: T + du, pose: "pole_ready", blend: 0.3 });
            const V = S.actors[P.target]; if (V) { const F = P.fall || {}; (V.do = (V.do || []).slice()).push({ t: T + 0.02, fall_off: { to: F.to ?? null, drop: F.drop ?? 900, dur: F.dur ?? 0.9, spin: F.spin ?? 0.35 } }); V.do.sort((x, y) => (x.t ?? 0) - (y.t ?? 0)); }
            (A._pp40 || hidW(A, "_pp40", [])).push(T);
          }
          A.do = L.concat(add).sort((x, y) => (x.t ?? 0) - (y.t ?? 0));
        }
      },
    });

    // ================================================================ foley events (pipeline/h2/foley.mjs reads H2Stage.E040A.events(S))
    function eventsW(S) {
      const ev = [];
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (o.type === "container") { const d = o.doors && o.doors.open; if (d && typeof d === "object" && !Array.isArray(d)) { ev.push({ t: d.at ?? 0, kind: "container_door_open", x: o.x }); if (d.close != null) ev.push({ t: d.close + 0.2, kind: "container_door_slam", x: o.x }); } if (o.tip) { ev.push({ t: o.tip.at, kind: "container_creak", x: o.x }); ev.push({ t: o.tip.at + (o.tip.dur ?? 1.5) * 0.95, kind: "container_crash", x: o.x }); } }
        if (o.type === "mg_post" || o.type === "lane_fire") for (const G of gunsOf(o, S)) { for (const [a, b] of G.fire || []) ev.push({ t: a, kind: "mg_burst", x: (G.from || [o.x ?? 960])[0], dur: Math.min(b, 60) - a, rate: G.rate ?? 11, far: !G._self && !G._post }); if (G.dry != null) ev.push({ t: G.dry, kind: "mg_dry_click", x: o.x ?? 960 }); for (const [f, d] of G.feed || []) ev.push({ t: f, kind: "mg_belt_feed", x: o.x ?? 960, dur: d ?? 1.6 }); }
        if (o.type === "horn_speaker") for (const [a, b] of o.talk || []) ev.push({ t: a, kind: "pa_speaker", x: o.x, dur: Math.min(b, 60) - a });
        if (o.type === "wall_pour") ev.push({ t: o.at ?? 0, kind: "horde_pour", x: (o.top || [[960]])[0][0], dur: (o.until ?? 8) - (o.at ?? 0) });
        if (o.type === "plank_bridge" && o.load) ev.push({ t: 0, kind: "plank_creak", x: o.from[0] });
        if (o.type === "canopy_pov") ev.push({ t: o.at ?? 0, kind: "canopy_flap_loop", x: 960 });
        if (o.type === "parachute" && o.cut != null) ev.push({ t: o.cut, kind: "canopy_cut", x: 960 });
      }
      for (const A of S.list || []) for (const T of A._pp40 || []) ev.push({ t: T, kind: "pole_shove", x: A.x ?? 960 });
      const H = H2Stage.E040H; if (H && H.events) ev.push(...H.events(S));
      // → the foley format { T, g (kit group), x, vol, why, key }; loops / long bursts become a cue every ≈ 2.4 s
      const G = { rotor_start: "heli-spinup", rotor_stop: "heli-winddown", rotor_loop: "heli-rotor", ramp_motor: "heli-ramp", rotor_wash: "heli-wash", rotor_strain: "heli-strain", heli_tail_strike: "heli-tail-strike", heli_impact: "heli-crash", heli_fall_whine: "heli-fall",
        container_door_open: "container-door", container_door_slam: "container-slam", container_creak: "stack-groan", container_crash: "container-crash", mg_burst: "mg-burst", mg_dry_click: "gun-dry", mg_belt_feed: "belt-feed", pa_speaker: "pa-call",
        horde_pour: "horde-pour", plank_creak: "plank-creak", canopy_flap_loop: "canopy-flap", canopy_cut: "canopy-cut", pole_shove: "pole-shove" };
      const LOOP = { rotor_loop: 1, rotor_wash: 1, mg_burst: 1, pa_speaker: 1, horde_pour: 1, canopy_flap_loop: 1, rotor_strain: 1 }, out = [];
      for (const e of ev) {
        const g = G[e.kind]; if (!g) continue; const vol = e.far ? 0.55 : e.kind === "rotor_wash" || e.kind === "canopy_flap_loop" ? 0.5 : 0.85;
        if (LOOP[e.kind]) { const end = Math.min(e.until ?? e.t + (e.dur ?? 2.4), e.t + 60); for (let T = e.t, k = 0; T < end - 0.2; T += 2.4, k++) out.push({ T, g, x: e.x, vol, why: e.kind.replace(/_/g, " "), key: `e40${e.kind}${k}_${Math.round(e.x || 0)}` }); }
        else out.push({ T: e.t, g, x: e.x, vol, why: e.kind.replace(/_/g, " "), key: `e40${e.kind}_${Math.round((e.t || 0) * 100)}_${Math.round(e.x || 0)}` });
      }
      return out.sort((a, b) => a.T - b.T);
    }
    window.H2Stage = window.H2Stage || {};
    H2Stage.E040A = { events: eventsW, gunRounds, rampGeo, plankSag };
  }
