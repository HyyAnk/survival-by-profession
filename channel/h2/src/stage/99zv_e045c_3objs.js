  // ================================================================ H2-E045 ENGINE PASS C · 3 · small objects (stage, 2026-12-06, no motion level: new names / keys)
  // Guide: pipeline/h2/guide/barricades.md "H2-E045 pass C — bench, chair break, stretcher on furniture". Shots without them draw as before.
  //   furniture `kind: "bench"` — a short plain wooden bench, 83 × 20 × 25 units (≈ 1.5 m long, seat 0.45 m): plank seat + two plank legs
  //     (every furniture key: moves / lay / tilt / topple / stack, a pair_carry load `bench`). A pew is 220 long.
  //   furniture `break: { at, dir? ("back" | "front" | "left" | "right": where the back flies, "back"), dur? (0.5) }` on a `kind: "chair"` —
  //     at `at` the back (the two rear posts above the seat + the rail) snaps off and topples to the floor; the seat on its four short legs
  //     stays. H2Stage.E045A.events → foley `cp-crash-wood` at `at`, `panel-drop` at at + dur (existing groups).
  //   OBJ stretcher45 { x, y (the floor point under its middle), len? (110 units ≈ 2 m), lift? (25: the top of what it lies on — a pew /
  //     bench seat 25, a table 42, the floor 0), rot? (deg, 0 = level, along the screen), color? (canvas "#6b7356"), pole? ("#7a5a3a"), z? }
  //     — a canvas stretcher (two poles + the canvas) lying ON furniture: it sorts just in front of the furniture standing at the same y
  //     (o.z = y + 1). The one lying on it: `pose: "lie_back"`, `y` = the stretcher's y − lift × the figure scale there, `s` = that scale,
  //     `z` = the stretcher's y + 2 (an actor `z` sorts it; else the furniture at its feet line would cover it).
  //   LAP HOLD (rig poses lap_hold45 / lap_hold_floor45): a staff-family prop (staff, broom, pitchfork, spear / pole, processional cross …)
  //     is drawn along the forearm — this pre hook turns it level for the pose (prop `rot` = −the pose's forearm angle) for the steps / the
  //     actor pose that name a lap pose; a gun lies level by the pose's `aim: 0`.
  {
    const B46 = window.H2Stage && window.H2Stage.B46, FURc = B46 && B46.FUR;
    const hidD = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    if (FURc && !FURc.bench) {
      const W = 83, D = 20;
      FURc.bench = { W, D, H: 25, body: "#8a6440", top: "#9c7450", dark: "#5e4228", parts: [
        { c: [0, 22, 0], s: [W, 3, D], col: "top" }, // the seat plank
        { c: [-(W / 2 - 8), 0, 0], s: [3, 22, D - 4], col: "body" }, { c: [W / 2 - 8, 0, 0], s: [3, 22, D - 4], col: "body" }, // two plank legs
        { c: [0, 8, 0], s: [W - 22, 3, 2], col: "dark" }, // the stretcher rail between the legs
      ] };
    }
    if (FURc && FURc.chair && !FURc.chair_seat45c) {
      FURc.chair_seat45c = { ...FURc.chair, parts: [
        { c: [0, 22, 0], s: [25, 3, 25], col: "top" }, { c: [-10.5, 0, -10.5], s: [2.4, 22, 2.4], col: "body" }, { c: [10.5, 0, -10.5], s: [2.4, 22, 2.4], col: "body" },
        { c: [-10.5, 0, 10.5], s: [2.4, 25.5, 2.4], col: "body" }, { c: [10.5, 0, 10.5], s: [2.4, 24.5, 2.4], col: "body" }] }; // the rear legs: broken stubs
      FURc.chair_back45c = { ...FURc.chair, W: 25, D: 3, parts: [
        { c: [0, 0, 10.5], s: [0.01, 0.01, 0.01], col: "dark" }, // keeps the floor under it (the piece stands where it broke off)
        { c: [-10.5, 25.5, 10.5], s: [2.4, 24.5, 2.4], col: "body" }, { c: [10.5, 24.5, 10.5], s: [2.4, 25.5, 2.4], col: "body" }, { c: [0, 38, 10.8], s: [21, 11, 2], col: "body" }] };
    }
    if (typeof PC25 !== "undefined" && PC25 && PC25.LOAD && PC25.LOAD.pew && !PC25.LOAD.bench) PC25.LOAD.bench = { ...PC25.LOAD.pew, span: 75 };

    // ---- the chair break → three pieces (the whole chair until `at`, then the seat + the back that topples)
    function preBreak(S) {
      for (const ob of (S.objs || []).slice()) {
        const o = ob.o; if (!o || o.type !== "furniture" || o.kind !== "chair" || !o.break || o._brk45) continue;
        const B = typeof o.break === "object" ? o.break : { at: +o.break }; if (!Number.isFinite(B.at)) continue;
        hidD(o, "_brk45", true);
        const at = B.at, dur = B.dur ?? 0.5, dir = /^(front|left|right)$/.test(B.dir || "") ? B.dir : "back";
        const base = { ...o }; delete base.break; delete base.topple; delete base.until; delete base.at;
        o.until = Math.min(o.until ?? 1e9, at);
        const mk = (q) => { hidD(q, "_stage", S); const g = el("g", {}); if (ob.g && ob.g.parentNode && !ob.sortable) ob.g.parentNode.appendChild(g); const nb = { o: q, g, E: OBJ.furniture.make(g, q, `${o.id || "chair"}_brk45_${q.kind}`), sortable: ob.sortable }; S.objs.push(nb); return nb; };
        mk({ ...base, kind: "chair_seat45c", at });
        mk({ ...base, kind: "chair_back45c", at, topple: { at: at + 0.02, dur, dir } });
        (S._brk45 || hidD(S, "_brk45", [])).push({ at, dur, x: o.x, y: o.y });
      }
    }

    // ---- OBJ stretcher45
    OBJ.stretcher45 = {
      make(g, o) { const G = el("g", {}, g); return { G, far: el("path", { fill: "none", "stroke-linecap": "round" }, G), cv: el("path", { "stroke-linejoin": "round" }, G), near: el("path", { fill: "none", "stroke-linecap": "round" }, G) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        if (!E.d) {
          const s = scaleAt(S.plate, o.y, o.x), L = (o.len ?? 110) * s, lift = (o.lift ?? 25) * s, r = (o.rot || 0) * D2R, ca = Math.cos(r), sa = Math.sin(r);
          const P = (u, h, dz) => { const x = u * L / 2; return [o.x + x * ca, o.y + x * sa - lift - h * s - dz * s]; }; // dz: the far pole, up the screen
          const f = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`, cU = 0.82; // the canvas spans 82 % of the poles
          const near = `M${f(P(-1, 1.5, 0))} L${f(P(1, 1.5, 0))}`, far = `M${f(P(-1, 1.5, 5))} L${f(P(1, 1.5, 5))}`;
          const cv = `M${f(P(-cU, 2.2, 0))} L${f(P(cU, 2.2, 0))} L${f(P(cU, 2.2, 5))} L${f(P(-cU, 2.2, 5))} Z`;
          E.far.setAttribute("d", far); E.near.setAttribute("d", near); E.cv.setAttribute("d", cv);
          const lw = Math.max(1.2, 2.6 * s); E.far.setAttribute("stroke", o.pole || "#7a5a3a"); E.near.setAttribute("stroke", o.pole || "#7a5a3a"); E.far.setAttribute("stroke-width", lw.toFixed(2)); E.near.setAttribute("stroke-width", (lw * 1.15).toFixed(2));
          E.cv.setAttribute("fill", o.color || "#6b7356"); E.cv.setAttribute("stroke", INK); E.cv.setAttribute("stroke-width", Math.max(0.8, 1.4 * s).toFixed(2));
          E.d = true;
        }
      },
    };
    // ---- the lap hold: a forearm-drawn long prop turned level for the lap poses
    const LAP = /^lap_hold(_floor)?45$/, LONGP = new Set(["staff", "broom", "pitchfork", "knife_pole", "pike_pole", "spear", "processional_cross", "boat_hook", "pole"]);
    const lapRot = {};
    const rotFor = (pz) => { if (lapRot[pz] != null) return lapRot[pz]; const J = joints(POSE[pz]()), h = J.hand[1], e = J.elbow[1]; return (lapRot[pz] = Math.round(-Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R * 10) / 10); };
    const longP = (p) => { const ty = !p ? null : typeof p === "string" ? p : p.type; if (!ty || (H.isGun && H.isGun(ty))) return false; const W = H.MATRIX && H.MATRIX.WEAPON && H.MATRIX.WEAPON[ty]; return LONGP.has(ty) || !!(W && (W.fam === "staff" || W.fam === "pole")); };
    const asObj = (p) => (typeof p === "string" ? { type: p } : { ...p });
    function preLap(S) {
      for (const A of S.list || []) {
        const L = A.do || [], anyLap = (typeof A.pose === "string" && LAP.test(A.pose)) || L.some((q) => q && typeof q.pose === "string" && LAP.test(q.pose)); if (!anyLap) continue;
        let p1 = A.prop ?? null, inLap = typeof A.pose === "string" && LAP.test(A.pose) ? A.pose : null, base = p1;
        if (inLap && longP(p1)) A.prop = { ...asObj(p1), rot: rotFor(A.pose) };
        const out = [];
        for (const q of L.slice().sort((a, b) => (a.t ?? 0) - (b.t ?? 0))) {
          if (!q) { out.push(q); continue; }
          let n = q;
          if (q.prop !== undefined) { base = q.prop; if (inLap && longP(base)) n = { ...n, prop: { ...asObj(base), rot: rotFor(inLap) } }; }
          if (typeof q.pose === "string" || (q.pose && typeof q.pose === "object")) {
            const lap = typeof q.pose === "string" && LAP.test(q.pose) ? q.pose : null;
            if (lap && longP(base)) { n = { ...n, prop: { ...asObj(base), rot: rotFor(lap) } }; inLap = lap; }
            else if (inLap) { if (longP(base) && n.prop === undefined) n = { ...n, prop: base }; inLap = null; }
          }
          out.push(n);
        }
        A.do = out;
      }
    }
    HOOKS.onMount("e045c_objs", { pre: (S) => {
      try { preBreak(S); } catch (e) { /* keep safe */ }
      try { preLap(S); } catch (e) { /* keep safe */ }
      for (const ob of S.objs || []) if (ob.o && ob.o.type === "stretcher45" && !ob.sortable) { ob.sortable = true; if (ob.o.z == null) hidD(ob.o, "_z", (ob.o.y || 0) + 1); if (ob.g && ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); }
    } });
    // foley: the crack + the knock of the broken back
    const EV = window.H2Stage && window.H2Stage.__E45A;
    if (EV && EV.fns) EV.fns.push((S) => (S && S._brk45 ? S._brk45.flatMap((b) => [{ T: b.at, g: "cp-crash-wood", vol: 0.75, why: "chair back snaps", x: b.x }, { T: b.at + b.dur, g: "panel-drop", vol: 0.55, why: "chair back lands", x: b.x }]) : []));
  }
