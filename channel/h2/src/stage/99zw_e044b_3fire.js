  // ================================================================ H2-E044 ENGINE PASS B · 3 · 1938 WOODEN ESCALATOR TRENCH-EFFECT CHIMNEY FIRE
  // (Mass Kill #1, ~400 dead; stage, 2026-12-06, no motion level). Guide: pipeline/h2/guide/blasts-smoke.md & set-pieces.md "H2-E044 pass B".
  // Strictly OPT-IN: new object type `OBJ.trench_fire` + opt-in fire-id lookup in `crowd.kill.fire` and `crowd_sea.kill.fire`.
  {
    const E44 = (window.H2Stage && window.H2Stage.E044B) || {};
    if (window.H2Stage) window.H2Stage.E044B = E44;
    const t1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const t2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const t3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const tP = (p) => `${t1(p[0])},${t1(p[1])}`;
    const polyT = (pts) => "M" + pts.map(tP).join(" L") + " Z";
    const hidT = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const smT = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const hzT = (s) => (hash(String(s)) % 100003) / 100003;

    // ---------------------------------------------------------------- Trench Shaft Geometry & Coanda Acceleration
    // `quad: [nearL, nearR, farR, farL]` — `nearL..nearR` = lowest wooden step at the lobby foot; `farL..farR` = receding ticket-hall arch at top.
    function tfGeo(o) {
      if (o._tf44) return o._tf44;
      const Q = Array.isArray(o.quad) && o.quad.length === 4 ? o.quad.map((p) => [+p[0] || 0, +p[1] || 0]) : [[620, 880], [1300, 880], [1070, 210], [850, 210]];
      const [nL, nR, fR, fL] = Q;
      const wNear = Math.max(8, Math.hypot(nR[0] - nL[0], nR[1] - nL[1]));
      const wFar = Math.max(4, Math.hypot(fR[0] - fL[0], fR[1] - fL[1]));
      const nMid = [(nL[0] + nR[0]) / 2, (nL[1] + nR[1]) / 2];
      const fMid = [(fL[0] + fR[0]) / 2, (fL[1] + fR[1]) / 2];
      const dx = fMid[0] - nMid[0], dy = fMid[1] - nMid[1], Lpx = Math.max(10, Math.hypot(dx, dy));
      const dir = [dx / Lpx, dy / Lpx]; // unit screen vector up the shaft
      const at = o.at ?? 0, delay = o.delay ?? 1.2, runDur = Math.max(0.2, o.runDur ?? 2.4);
      const tRun = at + delay, tTop = tRun + runDur;
      // Perspective ratio `perspR = wNear / wFar`: world distance `u` (0..1) -> screen fraction `s` (bunches near the far arch)
      const perspR = clamp(wNear / wFar, 1, 8);
      const uToScreen = (u) => { u = clamp(u, 0, 1); return (u * perspR) / (1 + u * (perspR - 1)); };
      const screenToU = (s) => { s = clamp(s, 0, 1); return s / Math.max(1e-5, perspR - s * (perspR - 1)); };
      const pt = (s, a) => {
        const L = [lerp(nL[0], fL[0], s), lerp(nL[1], fL[1], s)];
        const R = [lerp(nR[0], fR[0], s), lerp(nR[1], fR[1], s)];
        return [lerp(L[0], R[0], a), lerp(L[1], R[1], a)];
      };
      const widthAt = (s) => lerp(wNear, wFar, s);
      return hidT(o, "_tf44", { Q, nL, nR, fR, fL, wNear, wFar, nMid, fMid, dir, Lpx, at, delay, runDur, tRun, tTop, perspR, uToScreen, screenToU, pt, widthAt });
    }

    // Coanda trench effect: fire lies flat along the 30° wooden trough and accelerates quadratically (`u = tau^1.65`) up the shaft!
    function tfFrontU(o, t) {
      const G = tfGeo(o);
      if (t < G.at) return -1;
      if (t < G.tRun) return 0.045 * smT((t - G.at) / Math.max(0.05, G.delay));
      return clamp(0.045 + 0.955 * Math.pow(clamp((t - G.tRun) / G.runDur, 0, 1), 1.65), 0, 1);
    }

    // Inverse bilinear projection of stage point `[x, y]` onto `[nL, nR, fR, fL]` -> `[across 0..1, screenAlong 0..1]`
    function invShaft(G, x, y) {
      let a = 0.5, s = 0.5;
      for (let i = 0; i < 10; i++) {
        const q = G.pt(s, a), qa = G.pt(s, a + 1e-3), qs = G.pt(s + 1e-3, a);
        const j0 = (qa[0] - q[0]) / 1e-3, j1 = (qa[1] - q[1]) / 1e-3, j2 = (qs[0] - q[0]) / 1e-3, j3 = (qs[1] - q[1]) / 1e-3;
        const det = j0 * j3 - j2 * j1;
        if (Math.abs(det) < 1e-8) break;
        const ex = x - q[0], ey = y - q[1];
        a += (j3 * ex - j2 * ey) / det;
        s += (-j1 * ex + j0 * ey) / det;
      }
      return [a, s];
    }

    // Exact time when the racing trench flame sheet reaches `[x, y]` (null = outside shaft)
    function tfIgnAt(o, x, y) {
      const G = tfGeo(o);
      const [a, s] = invShaft(G, x, y);
      const padA = o.padAcross ?? 0.22;
      if (a < -padA || a > 1 + padA || s < -0.08 || s > 1.06) return null;
      const u = G.screenToU(clamp(s, 0, 1));
      if (u <= 0.045) return G.at + G.delay * clamp(u / 0.045, 0.15, 1);
      return G.tRun + G.runDur * Math.pow(clamp((u - 0.045) / 0.955, 0, 1), 1 / 1.65);
    }

    function radGrad(defs, id, stops) {
      const g = el("radialGradient", { id }, defs);
      for (const [of, c, op] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": op }, g);
      return `url(#${id})`;
    }

    Object.defineProperty(OBJ, "__tf44R", { enumerable: false, configurable: true, value: { make: () => ({}), draw: () => {} } });
    OBJ.trench_fire = {
      ignAt: (o, x, y) => tfIgnAt(o, x, y),
      times: (o) => { const G = tfGeo(o); return { flare: G.at, rush: G.tRun, top: G.tTop }; },
      make(g, o, id) {
        const S = o._stage, uid = String(id || "tf").replace(/[^a-zA-Z0-9_-]/g, "") + "tf44";
        const G = tfGeo(o), r = rng(hash("tf44" + uid + (o.seed ?? 0)));
        const B = (S && S.back) || g, FR = (S && S.front) || g;
        const E = { G: el("g", {}, g), uid, rows: [], streaks: [], smoke: [], blastU: [] };
        const defs = el("defs", {}, E.G);

        // Optional fire-lit plate twin (`shaft_up_fire` / `lobby_fire`) fading in as the trench fire climbs!
        if (o.twin && S && S.back) {
          const Tw = typeof o.twin === "string" ? { plate: o.twin } : o.twin, tg = el("g", { opacity: 0 }, B);
          plateImage(S, tg, {}, Tw.plate);
          E.twin = { g: tg, cfg: Tw };
        }

        // Warm lobby/shaft draft glare in back layer + char + molten trench sheet clipped to the shaft quad
        E.backG = el("g", {}, B);
        const bdefs = el("defs", {}, E.backG);
        const glareFill = radGrad(bdefs, uid + "gl", [[0, "#ff922e", 0.62], [0.4, "#e85818", 0.34], [0.75, "#9c280a", 0.12], [1, "#9c280a", 0]]);
        E.footGlare = el("ellipse", { cx: G.nMid[0], cy: G.nMid[1] + 24, rx: G.wNear * 0.95, ry: Math.max(90, G.wNear * 0.42), fill: glareFill, opacity: 0 }, E.backG);

        const cpShaft = el("clipPath", { id: uid + "qc" }, bdefs);
        el("path", { d: polyT(G.Q) }, cpShaft);
        const shBack = el("g", { "clip-path": `url(#${uid}qc)` }, E.backG);
        const bedBlur = el("filter", { id: uid + "bb", x: "-30%", y: "-30%", width: "160%", height: "160%" }, bdefs);
        el("feGaussianBlur", { stdDeviation: 10 }, bedBlur);
        E.charP = el("path", { fill: "#130e0b", opacity: 0.78 }, shBack);
        E.sheetOuter = el("path", { fill: "#e85418", filter: `url(#${uid}bb)`, opacity: 0.88 }, shBack);
        E.sheetCore = el("path", { fill: "#ffbe42", filter: `url(#${uid}bb)`, opacity: 0.82 }, shBack);

        // Sputtering red-white road flare under the lowest wooden step (`flare !== false`)
        if (o.flare !== false) {
          const fp = Array.isArray(o.flare) ? o.flare : [G.nMid[0], G.nMid[1] - 4];
          E.flarePt = fp;
          E.flareG = el("g", { opacity: 0 }, B);
          el("circle", { cx: fp[0], cy: fp[1], r: 54, fill: radGrad(bdefs, uid + "flh", [[0, "#ff4a3a", 0.72], [0.45, "#ff3b28", 0.26], [1, "#ff3b28", 0]]) }, E.flareG);
          el("path", { d: `M${t1(fp[0] - 9)},${t1(fp[1] + 2)} L${t1(fp[0] + 9)},${t1(fp[1] - 2)}`, stroke: "#b82820", "stroke-width": 4.2, "stroke-linecap": "round" }, E.flareG);
          E.flareCore = el("circle", { cx: fp[0] + 9, cy: fp[1] - 2, r: 6.5, fill: "#fff5ee" }, E.flareG);
          E.flareSparks = el("path", { fill: "none", stroke: "#ffd2b8", "stroke-width": 1.8, "stroke-linecap": "round" }, E.flareG);
        }

        // Perspective-foreshortened F13 painted flame rows sorted by depth `y` so dead in front silhouette against flames behind, and flames in front lick over dead behind!
        const K13 = F13.kit(defs, uid);
        const nRows = o.rows ?? 22;
        for (let ri = 0; ri < nRows; ri++) {
          // Sample denser near the far arch in world space -> smooth screen spacing
          const u = (ri + 0.35) / nRows, s = G.uToScreen(u);
          const mid = G.pt(s, 0.5), wRow = G.widthAt(s);
          const rowG = el("g", {}, null);
          const zRow = (o.z != null ? o.z : mid[1]) + 0.4;
          if (S && S.objs) S.objs.push({ o: { type: "__tf44R", z: zRow }, g: rowG, E: {}, sortable: true });
          else E.G.appendChild(rowG);
          const L13 = F13.layers(rowG, K13);
          const nU = clamp(Math.round(3 + (wRow / 95)), 3, 9);
          const units = [];
          for (let j = 0; j < nU; j++) {
            const a = (j + 0.5 + (r() - 0.5) * 0.45) / nU;
            const p = G.pt(s, clamp(a, 0.05, 0.95));
            // Foreshortened height: proportional to row width on screen so the receding shaft shrinks cleanly to the arch!
            const hBase = Math.max(10, wRow * (0.34 + 0.24 * r()) * (o.h ?? 1));
            const bw = Math.max(4, (wRow / nU) * (0.58 + 0.32 * r()));
            const tCatch = tfIgnAt(o, p[0], p[1]) + (r() - 0.5) * 0.08;
            units.push({ p, hBase, bw, tCatch, seed: r(), U: F13.unit(L13, K13), a });
          }
          E.rows.push({ u, s, mid, wRow, rowG, units });
        }

        // Ticket-hall arch flashover / `mouth_blast` at the top of the shaft (`topBlast !== false`)
        if (o.topBlast !== false) {
          const TB = typeof o.topBlast === "object" && o.topBlast ? o.topBlast : {};
          const bx = TB.x ?? G.fMid[0], by = TB.y ?? G.fMid[1], bw = TB.w ?? Math.max(90, G.wFar * 1.45), bh = TB.h ?? Math.max(85, G.wFar * 1.15);
          E.tbCfg = { bx, by, bw, bh };
          E.tbG = el("g", { opacity: 0 }, FR);
          const tdefs = el("defs", {}, E.tbG);
          E.tbGlow = el("ellipse", { cx: bx, cy: by - bh * 0.2, rx: bw * 1.5, ry: bh * 1.35, fill: radGrad(tdefs, uid + "tbg", [[0, "#ffd875", 0.82], [0.45, "#f0681e", 0.42], [1, "#a82408", 0]]) }, E.tbG);
          const tbK = F13.kit(tdefs, uid + "tb"), tbL = F13.layers(E.tbG, tbK);
          for (let k = 0; k < 5; k++) {
            const u = (k - 2) / 2.2;
            E.blastU.push({ x: bx + u * bw * 0.42, y: by + Math.abs(u) * 8, bw: bw * (0.28 - Math.abs(u) * 0.05), h: bh * (1.15 - Math.abs(u) * 0.22), seed: r(), U: F13.unit(tbL, tbK) });
          }
        }

        // Front-layer upslope embers, black chimney smoke billows, and lobby air-inrush draft streaks
        E.frontG = el("g", {}, FR);
        const fdefs = el("defs", {}, E.frontG);
        const smDark = radGrad(fdefs, uid + "smd", [[0, "#181a1f", 0.52], [0.55, "#24272e", 0.28], [1, "#2e323a", 0]]);
        if (o.smoke !== false) {
          E.smoke = Array.from({ length: 22 }, (_, i) => ({ i, s: r(), a: (i % 2 ? 0.88 : 0.12) + (r() - 0.5) * 0.22, e: el("circle", { fill: smDark, opacity: 0 }, E.frontG) }));
        }
        E.embers = F13.embers(E.frontG, 42, uid + "em");
        if (o.draft !== false) {
          E.draftP = el("path", { fill: "none", stroke: "#ffcf8a", "stroke-width": 1.8, "stroke-linecap": "round", opacity: 0 }, E.frontG);
        }
        return E;
      },
      draw(E, o, t, on, S) {
        const G = tfGeo(o), vis = on && t >= G.at - 0.05;
        E.G.setAttribute("opacity", vis ? 1 : 0);
        E.backG.setAttribute("opacity", vis ? 1 : 0);
        E.frontG.setAttribute("opacity", vis ? 1 : 0);
        for (const R of E.rows) R.rowG.setAttribute("opacity", vis ? 1 : 0);
        if (!vis) {
          if (E.twin) E.twin.g.setAttribute("opacity", 0);
          if (E.tbG) E.tbG.setAttribute("opacity", 0);
          for (const R of E.rows) for (const u of R.units) F13.hideU(u.U);
          return;
        }

        const uFront = tfFrontU(o, t), sFront = G.uToScreen(Math.max(0, uFront));

        // Fire-lit twin crossfade (`shaft_up_fire` / `lobby_fire`)
        if (E.twin) {
          const tc = E.twin.cfg, ta = tc.at ?? G.tRun, td = tc.dur ?? (G.runDur * 0.75);
          E.twin.g.setAttribute("opacity", t3(smT((t - ta) / Math.max(0.1, td))));
        }

        // Sputtering road flare under the lowest wooden step
        if (E.flareG) {
          const flOp = clamp((t - G.at) / 0.12, 0, 1) * (1 - 0.55 * smT((t - (G.tRun + 1.2)) / 2.0));
          E.flareG.setAttribute("opacity", t3(flOp));
          const [fx, fy] = E.flarePt;
          E.flareCore.setAttribute("r", t1(5.5 + 2.2 * Math.sin(t * 37)));
          let sp = "";
          for (let k = 0; k < 5; k++) {
            const an = -0.3 - (k * 0.52) + Math.sin(t * 19 + k) * 0.25, r0 = 4 + ((t * 28 + k * 7) % 18);
            sp += `M${t1(fx + 9 + Math.cos(an) * r0 * 0.4)},${t1(fy - 2 + Math.sin(an) * r0 * 0.4)} L${t1(fx + 9 + Math.cos(an) * r0)},${t1(fy - 2 + Math.sin(an) * r0)} `;
          }
          E.flareSparks.setAttribute("d", sp);
        }

        // Molten Coanda trench bed hugging the 30° slope up to `sFront` (with ragged noisy flame front)
        if (sFront > 0.005) {
          const topPts = [];
          for (let i = 0; i <= 10; i++) {
            const a = i / 10, jag = Math.sin(a * 9 + t * 14) * 0.028 * (1 - sFront * 0.4);
            topPts.push(G.pt(clamp(sFront + jag, 0, 1), a));
          }
          const bedPoly = [G.nL, G.nR, ...topPts.slice().reverse()];
          E.charP.setAttribute("d", polyT(bedPoly));
          E.sheetOuter.setAttribute("d", polyT(bedPoly));
          const corePts = [];
          for (let i = 0; i <= 8; i++) {
            const a = 0.12 + 0.76 * (i / 8);
            corePts.push(G.pt(clamp(sFront * 0.92 + Math.sin(a * 7 + t * 18) * 0.02, 0, 1), a));
          }
          E.sheetCore.setAttribute("d", polyT([G.pt(0, 0.12), G.pt(0, 0.88), ...corePts.slice().reverse()]));
          E.footGlare.setAttribute("opacity", t3((0.35 + 0.65 * smT((t - G.tRun) / 0.9)) * (0.9 + 0.1 * Math.sin(t * 13))));
        } else {
          E.charP.setAttribute("d", "");
          E.sheetOuter.setAttribute("d", "");
          E.sheetCore.setAttribute("d", "");
          E.footGlare.setAttribute("opacity", t3(0.22 * smT((t - G.at) / 0.4)));
        }

        // Perspective-scaled F13 flame rows leaning upslope along `G.dir`!
        const lean = clamp(G.dir[0] * 1.45, -0.95, 0.95);
        const embSrc = [];
        for (const R of E.rows) {
          for (const u of R.units) {
            const dt = t - u.tCatch;
            if (dt < 0) { F13.hideU(u.U); continue; }
            // Surge tall as the trench front passes, then burn steady up the wooden steps
            const surge = dt < 0.28 ? smT(dt / 0.28) * 1.35 : dt < 0.9 ? lerp(1.35, 1.0, smT((dt - 0.28) / 0.62)) : 0.92;
            const hh = u.hBase * surge;
            // Lean flames inward + upslope toward the ticket-hall chimney arch!
            const sp = lean + (0.5 - u.a) * 0.35;
            F13.drawU(u.U, u.p[0], u.p[1], u.bw, hh, t, u.seed, sp, 1);
            if (embSrc.length < 36) embSrc.push({ x: u.p[0], y: u.p[1], h: hh });
          }
        }

        // Top ticket-hall `mouth_blast` eruption when the trench sheet reaches the arch!
        if (E.tbG && E.tbCfg) {
          const dtB = t - (G.tTop - 0.12);
          if (dtB <= 0) {
            E.tbG.setAttribute("opacity", 0);
            E.blastU.forEach((b) => F13.hideU(b.U));
          } else {
            const opB = smT(dtB / 0.28);
            E.tbG.setAttribute("opacity", t3(opB));
            const pulse = 1 + 0.22 * Math.sin(dtB * 9) * Math.exp(-dtB * 0.5);
            E.blastU.forEach((b) => {
              F13.drawU(b.U, b.x, b.y, b.bw * pulse, b.h * opB * pulse, t * 1.15, b.seed, G.dir[0] * 0.6, opB);
            });
          }
        }

        // Upslope chimney embers + rolling black smoke + lobby air-inrush draft streaks at the foot
        F13.drawEmbers(E.embers, embSrc, t, G.at, G.dir[0] * 110, 0.95, E.uid);
        E.smoke.forEach((sm) => {
          const per = 2.8, tt = t - (G.tRun + 0.15) - sm.s * per;
          if (tt < 0 || uFront < 0.08) { sm.e.setAttribute("opacity", 0); return; }
          const age = (tt % per) / per;
          // Distribute along `[0 .. sFront * 0.96]` without clamping all puffs onto a single point at the arch!
          const sPos = ((sm.s + age * 0.42) % 1) * Math.min(0.96, sFront);
          const p = G.pt(sPos, sm.a), wR = G.widthAt(sPos);
          const sideOut = (sm.a - 0.5) * wR * (0.45 + 0.65 * age);
          sm.e.setAttribute("cx", t1(p[0] + sideOut + G.dir[0] * age * 35 + Math.sin(t * 1.8 + sm.i) * 8));
          sm.e.setAttribute("cy", t1(p[1] - wR * 0.34 - age * 125 * (wR / G.wNear + 0.35)));
          sm.e.setAttribute("r", t1(clamp(wR * (0.11 + 0.18 * age), 14, 92)));
          sm.e.setAttribute("opacity", t3(0.46 * Math.sin(Math.PI * clamp(age, 0, 1))));
        });

        if (E.draftP) {
          const drOn = t >= G.tRun;
          if (!drOn) E.draftP.setAttribute("opacity", 0);
          else {
            let dd = "";
            for (let k = 0; k < 6; k++) {
              const cyc = (t * 2.1 + k / 6) % 1, a = 0.12 + 0.76 * ((k * 0.37) % 1);
              const target = G.pt(0.06, a);
              const start = [target[0] - G.dir[0] * 130 + (a - 0.5) * 90, target[1] - G.dir[1] * 95 + 35];
              const p0 = [lerp(start[0], target[0], cyc * 0.65), lerp(start[1], target[1], cyc * 0.65)];
              const p1 = [lerp(start[0], target[0], Math.min(1, cyc * 0.65 + 0.28)), lerp(start[1], target[1], Math.min(1, cyc * 0.65 + 0.28))];
              dd += `M${tP(p0)} L${tP(p1)} `;
            }
            E.draftP.setAttribute("d", dd);
            E.draftP.setAttribute("opacity", t3(0.38 * smT((t - G.tRun) / 0.6)));
          }
        }
      },
      point(E, o, name) {
        const G = tfGeo(o);
        if (name === "top" || name === "arch") return G.fMid;
        return G.nMid;
      },
    };

    // ---------------------------------------------------------------- Hook `trench_fire` into `crowd.kill.fire` (via onMount post) AND `crowd_sea.kill.fire`!
    const FALL_STYLES_T = ["back", "fold", "fwd", "crumple", "knees", "spin"];
    HOOKS.onMount("e044b_trench", {
      post(S) {
        try {
          for (const cw of S.crowds || []) {
            const C = cw.C, members = cw.m;
            if (!C || !C.kill || !members || !members.length) continue;
            const waves = Array.isArray(C.kill) ? C.kill : [C.kill];
            const tWaves = waves.filter((W) => W && W.fire && (S.objs || []).some((x) => x.o.type === "trench_fire" && x.o.id === W.fire));
            if (!tWaves.length) continue;
            const out = (C._kills && C._kills.length === members.length) ? C._kills.slice() : new Array(members.length).fill(null);
            const sd = S.shotDur ?? S.dur;
            for (const W of tWaves) {
              const ob = (S.objs || []).find((x) => x.o.type === "trench_fire" && x.o.id === W.fire), tf = ob && ob.o;
              if (!tf) continue;
              const frac = W.frac ?? 1;
              members.forEach((m, i) => {
                if (out[i] != null || ((m.ph * 613.7) % 1) >= frac) return;
                const p0 = crowdState(C, m, crowdClock(C, tf.at ?? 0));
                let ti = tfIgnAt(tf, p0.x, p0.y);
                if (ti != null) {
                  const p1 = crowdState(C, m, crowdClock(C, ti));
                  const ti2 = tfIgnAt(tf, p1.x, p1.y);
                  if (ti2 != null) ti = ti2;
                  ti += 0.14 + ((m.ph * 131.7) % 1) * (W.jitter ?? 0.16);
                }
                if (ti != null && sd != null && ti > sd + 0.05) ti = null;
                if (ti != null) {
                  const sty = W.style && W.style !== "mix" ? W.style : FALL_STYLES_T[Math.floor(Math.abs(m.ph * 7.13) % FALL_STYLES_T.length)];
                  out[i] = { t: crowdClock(C, ti), style: sty, fx: W.fx !== false, dur: W.fall ?? 0.65 };
                }
              });
            }
            hidT(C, "_kills", out);
          }
        } catch (e) { /* safe */ }
      },
    });

    if (OBJ.crowd_sea && !OBJ.crowd_sea._e44bTrench) {
      const baseCS = OBJ.crowd_sea;
      OBJ.crowd_sea = {
        ...baseCS,
        draw(E, o, t, on) {
          if (on && o && o.kill && o.kill.fire != null && E && !E._tf44Done) {
            const S = o._stage, ids = Array.isArray(o.kill.fire) ? o.kill.fire : [o.kill.fire];
            const tfs = (S && S.objs ? S.objs : []).filter((q) => q.o.type === "trench_fire" && ids.includes(q.o.id)).map((q) => q.o);
            if (tfs.length) {
              const E45 = window.H2Stage && window.H2Stage.E045B;
              const M = (E45 && E45.seaFireTimes ? E45.seaFireTimes(S, o) : null) || new Map();
              const frac = o.kill.frac ?? 1;
              for (const P of E.all || E.P || []) {
                const x = P.x0 ?? P.x, y = P.y0 ?? P.y;
                if (hzT((o.id || "sea") + ":" + (P.k ?? 0) + ":tf") >= frac) continue;
                let best = M.has(P) ? M.get(P) : null;
                for (const tf of tfs) {
                  const ti = tfIgnAt(tf, x, y);
                  if (Number.isFinite(ti) && (best == null || ti < best)) best = ti + hzT((P.k ?? 0) + "tfj") * 0.14;
                }
                if (best != null) M.set(P, best);
              }
              E._ft45 = M;
              E._tf44Done = true;
            }
          }
          return baseCS.draw(E, o, t, on);
        },
        _e44bTrench: true,
      };
    }

    E44.trenchFire = { tfGeo, tfFrontU, tfIgnAt };
  }
