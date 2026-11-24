  // ================================================================ H2-E039 ENGINE PASS B · THE SCRAPYARD + ACT 2 (stage, 2026-11-23)
  // Arms Dealer × Zombie, Parts 6–10. Guide: pipeline/h2/guide/set-pieces.md "H2-E039 pass B". Opt-in by name only (no motion level):
  //   OBJ car_stack (+ tip) · OBJ stack_fall (the domino chain, camera rumble, crowd kill wave `crush`) · forklift `mast` + steps `fork_lift` /
  //   `fork_tilt` · OBJ site_cabin (+ crush) · OBJ car_drop (a crushed car on a crane hook, let go) · OBJ crane_levers + step `levers` · OBJ
  //   cage (+ riders, rattle, open) · OBJ rung_snap · OBJ tin_fire · OBJ wall_calendar · OBJ cast_shadow · steps `tie_hands` / `boost` /
  //   `catch_one` / `check_gun` / `hand_over` · step `takedown` `how: "choke" | "haft"` (a living man taken from behind, no blade) ·
  //   H2Stage.E039B.events(S) (foley).
  {
    const f1 = (v) => (Math.round(v * 10) / 10).toString(), f3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const pt = (p) => f1(p[0]) + "," + f1(p[1]);
    const hidR = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const kvR = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
    const winR = (w, t) => (w === true ? true : Array.isArray(w) ? (typeof w[0] === "number" ? w.some((a) => t >= a && t < a + 0.6) : w.some(([a, b]) => t >= a && t < b)) : false);
    const rndR = (s) => (hash(String(s)) % 100003) / 100003;
    const pathR = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const pxR = (S, x, y, m) => (m * 100 / 1.8) * scaleAt(S ? S.plate : null, y, x); // metres → px on the floor at (x, y)
    const lerpPR = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const circR = (c, r) => `M${f1(c[0] - r)},${f1(c[1])} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z `;
    const sortR = (S, o, z) => { if (!S) return; if (!o._srt39b) { const ob = S.objs.find((x) => x.o === o); if (ob) { ob.sortable = true; if (ob.g.parentNode) try { ob.g.parentNode.removeChild(ob.g); } catch (e) { /* */ } } hidR(o, "_srt39b", true); } hidR(o, "_z", z); };
    const frontR = (S, g) => { if (S && S.front && g.parentNode !== S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ } };
    const blurR = (S, E, g, sd, key) => { if (E["_bl" + key]) return; E["_bl" + key] = true; try { const D = S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg)), id = (E.uid || "e39b") + key, f = el("filter", { id, x: "-40%", y: "-40%", width: "180%", height: "180%" }, D); el("feGaussianBlur", { stdDeviation: f1(sd) }, f); g.setAttribute("filter", `url(#${id})`); } catch (e) { /* validator DOM */ } };
    const uidR = (id, tag) => String(id || tag).replace(/[^a-zA-Z0-9_-]/g, "") + tag;
    const guardR = (k) => { if (OBJ[k]) throw new Error("H2 stage: E039 pass B object name taken: " + k); };
    // a reusable pool of paths in a group (one frame's shapes: [{ d, fill, stroke, sw, op }])
    const poolR = (E, key, g, list) => {
      const P = E[key] || (E[key] = []);
      list.forEach((q, i) => { let p = P[i]; if (!p) { p = el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, g); P.push(p); } p.setAttribute("d", q.d || "M0,0"); p.setAttribute("fill", q.fill || "none"); p.setAttribute("stroke", q.stroke || "none"); p.setAttribute("stroke-width", f1(q.sw || 0)); p.setAttribute("opacity", f3(q.op ?? 1)); });
      for (let i = list.length; i < P.length; i++) P[i].setAttribute("opacity", 0);
    };
    const mixR = (a, b, u) => "#" + [0, 2, 4].map((i) => Math.round(lerp(parseInt(a.slice(1 + i, 3 + i), 16), parseInt(b.slice(1 + i, 3 + i), 16), clamp(u, 0, 1))).toString(16).padStart(2, "0")).join("");

    // ================================================================ 1. car_stack — a column of crushed cars over a measured footprint
    // OBJ car_stack { id, from, to (the foot of its LANE face, on screen: one end → the other: a section of the wall), h? (m, 7.5), n? (5 layers),
    //   cols? (1: cars side by side along the lane face per layer), depth? (m, 4.3: a car's length — the cars lie ACROSS the lane, their sides
    //   to the camera on the near end, their noses to the lane, as the plates paint the walls), show?: "tip" (drawn only once it starts to go:
    //   over a painted wall, the painted stack stays until then), colors?: [hex…], shade? (0.78: the night / dawn light on it), seed?, eye? (m, 1.7: the camera height),
    //   dir?: -1 | 1 (the lane side on screen: default toward the frame's middle), tip?: { t, lean? (0.7 s of creak), dur? (1.3 s topple),
    //   reach? (m: where its top lands across the lane; default h), dir?, away?: true (it goes over AWAY from its lane face: pushed from the
    //   lane side, e.g. by the forklift's forks — the pivot is its back edge) }, fade?: [t, dur] (the code stack fades out: hand-off to a twin
    //   plate under the dust), dust?: s (4.5) | false, dustColor?, z? } — drawn as boxes in the plate's perspective: each car a box (its lane
    //   side = a car side: body, glasshouse, windows, wheels; the near end = its nose / tail; the dark gaps between), the stack standing over
    //   the painted wall. tip: it creaks and leans, then goes over INTO the lane (gravity: slow start, fast end), the cars separate and tumble
    //   as it lands, bounce, settle into a heap across the lane, a dust cloud rolls up off it. Lay `from` / `to` on the painted stack's foot.
    guardR("car_stack");
    const CAR_COLS = ["#8e4a3f", "#b9b4a8", "#6f7880", "#9a8f78", "#5d6b7a", "#a3593f", "#cfcabd", "#7b6a58", "#55614f", "#8a8f93"];
    function csGeo(o, S) {
      if (o._csg && o._csg.S === S) return o._csg.G;
      let a = o.from || [1300, 820], b = o.to || [1220, 760]; const mid = lerpPR(a, b, 0.5);
      const k0 = (l) => { const p = lerpPR(a, b, l); return pxR(S, p[0], p[1], 1); };
      const T = o.tip || {}, dir0 = o.dir ?? (mid[0] > 960 ? -1 : 1), D0 = o.depth ?? 4.3;
      // tip.away: it goes over AWAY from the lane face (pushed from the lane side: the forklift): the pivot is the back edge
      let dir = T.dir ?? dir0; if (T.away) { dir = -dir0; a = [a[0] - dir0 * D0 * k0(0), a[1]]; b = [b[0] - dir0 * D0 * k0(1), b[1]]; }
      const k = (l) => { const p = lerpPR(a, b, l); return pxR(S, p[0], p[1], 1); };
      const nearL = a[1] >= b[1] ? 0 : 1, kN = k(nearL), pN = nearL ? b : a;
      const H = o.h ?? 7.5, D = o.depth ?? 4.3, n = Math.max(1, Math.round(o.n ?? 5)), Lm = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1, (k(0) + k(1)) / 2));
      const camA = Math.max(0.6, ((S && S.W ? S.W / 2 : 960) - pN[0]) * dir / kN); // the camera across the lane from this foot (m)
      const G = { a, b, k, nearL, dir, H, D, n, Lm, camA, reach: T.reach ?? H, eye: o.eye ?? 1.7 };
      hidR(o, "_csg", { S, G }); return G;
    }
    const csT0 = (o) => (o.tip && o.tip.t != null ? o.tip.t : o._tip39b ?? null);
    const csLean = (o) => (o.tip && o.tip.lean) ?? 0.7, csDur = (o) => (o.tip && o.tip.dur) ?? 1.3;
    const csLand = (o) => { const t0 = csT0(o); return t0 == null ? null : t0 + csLean(o) + csDur(o); };
    function csTheta(o, t) { // the column's angle (deg) from upright toward the lane
      const t0 = csT0(o); if (t0 == null || t < t0) return 0; const u = t - t0, L = csLean(o), Dd = csDur(o);
      if (u < L) { const v = u / L; return 4.5 * v * v * (3 - 2 * v) + 0.9 * Math.sin(u * 31) * v; }
      const w = (u - L) / Dd; return w < 1 ? 4.5 + 85.5 * w * w : 90;
    }
    function csThetaInv(o, th) { const t0 = csT0(o); if (t0 == null) return null; if (th <= 4.5) return t0 + csLean(o) * clamp(th / 4.5, 0, 1); return t0 + csLean(o) + csDur(o) * Math.sqrt(clamp((th - 4.5) / 85.5, 0, 1)); }
    // a slab's 3-D pose: column rotation θ about the lane-side foot edge; on the way over the cars come loose (slide out, turn), on the
    // ground they bounce and settle, never under the ground
    function csSlab(o, G, kk, t) {
      const th = csTheta(o, t), land = csLand(o), n = G.n, h0 = (G.H * kk) / n, h1 = (G.H * (kk + 1)) / n, hs = h1 - h0, hc = (h0 + h1) / 2, cA = -G.D / 2, sd = (o.seed ?? o.id ?? "cs") + "", r1 = rndR(sd + "r" + kk), r2 = rndR(sd + "q" + kk);
      // A: the rigid column going over (the cars working loose: a little slide out along it, a little turn)
      let sep = 0, phi = 0; if (th > 35) { const u = (th - 35) / 55; sep = u * u * kk * 0.07 * hs; phi = u * u * (kk / n) * (r1 - 0.35) * 26; }
      const T = th * D2R, cxA = cA * Math.cos(T) + (hc + sep) * Math.sin(T), cvA = (hc + sep) * Math.cos(T) - cA * Math.sin(T), rotA = th + phi;
      // B: where each car comes to rest — the column breaks up past ≈ 50°, the cars flop over flat (on their wheels or on their roofs),
      // spread across the lane and heaped two deep, never left standing on their noses
      let cx = cxA, cv = cvA, rot = rotA, lift = 0;
      if (land != null) {
        const tD = csThetaInv(o, 50), tR = land + 0.3, w0 = clamp((t - tD) / Math.max(0.05, tR - tD), 0, 1), w = w0 * w0 * (3 - 2 * w0);
        if (w > 0) {
          const roof = rndR(sd + "rho" + kk) > 0.5, rho = (roof ? 180 : 0) + (rndR(sd + "tl" + kk) - 0.5) * 22;
          const aR = G.D / 2 + Math.max(0, G.reach + 0.4 - G.D / 2) * (kk + 0.5) / n + (r2 - 0.5) * 0.7, vR = hs / 2 + (kk % 2 && kk < n - 1 ? hs * 0.78 : 0) + (kk === n - 1 && n > 2 ? hs * 0.35 : 0);
          cx = lerp(cxA, aR, w); cv = lerp(cvA, vR, w) + Math.sin(Math.PI * w) * 0.35 * hs * (kk / n); rot = lerp(rotA, rho, w);
        }
        if (t >= land) { const u = t - land; lift = Math.abs(Math.sin(u * 12 + r1 * 3)) * Math.exp(-u * 6) * 0.3 * (0.4 + 0.6 * kk / Math.max(1, n - 1)); }
      }
      return { th, h0, h1, hc, cA, cx, cv, rot, lift };
    }
    function csMap(G, P, l, aL, vL) { // a box-local point (l 0..1 along, aL ∈ [−D, 0] across, vL up) → [screen, 3-D (l m, a, v)]
      const r = P.rot * D2R, x0 = aL - P.cA, y0 = vL - P.hc;
      const A2 = P.cx + x0 * Math.cos(r) + y0 * Math.sin(r), V2 = P.cv - x0 * Math.sin(r) + y0 * Math.cos(r) + P.lift + (P.vfix || 0);
      const p = lerpPR(G.a, G.b, l), k = G.k(l);
      return [[p[0] + G.dir * A2 * k, p[1] - V2 * k], [l * G.Lm, A2, V2]];
    }
    // the car side drawn on a box face (x 0..1 along, y 0..1 up the car; metres in the face: Lm × slab height)
    function carSide(seed, crush) {
      const sq = 0.86 - 0.18 * crush, R = (n) => rndR(seed + n), cab0 = 0.2 + 0.06 * R("c0"), cab1 = 0.78 + 0.05 * R("c1"), roofY = Math.min(0.97, 0.56 + 0.42 * sq);
      const body = [[0.01, 0.06], [0.99, 0.06], [1.0, 0.3], [0.96, 0.54], [cab1, 0.57], [cab1 - 0.07, roofY], [cab0 + 0.08, roofY], [cab0, 0.57], [0.04, 0.53], [0.0, 0.3]];
      const wins = [[[cab0 + 0.04, 0.6], [0.5 - 0.01, 0.6], [0.5 - 0.01, roofY - 0.06], [cab0 + 0.09, roofY - 0.06]], [[0.5 + 0.02, 0.6], [cab1 - 0.04, 0.6], [cab1 - 0.09, roofY - 0.06], [0.5 + 0.02, roofY - 0.06]]];
      return { body, wins, wheels: [0.2 + 0.02 * R("w0"), 0.8 - 0.02 * R("w1")], sill: [[0.04, 0.24], [0.96, 0.24]] };
    }
    OBJ.car_stack = {
      make(g, o, id) { const E = { G: el("g", {}, g), uid: uidR(id || o.id, "cs") }; E.body = el("g", {}, E.G); E.dust = el("g", {}, null); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const G = csGeo(o, S), near = lerpPR(G.a, G.b, G.nearL);
        sortR(S, o, o.z ?? near[1] + 1); frontR(S, E.dust);
        const fd = o.fade || o._fade39b, fo = fd ? clamp(1 - (t - fd[0]) / Math.max(0.05, fd[1] ?? 1.2), 0, 1) : 1;
        const shown = on && !(o.show === "tip" && (csT0(o) == null || t < csT0(o) - 0.02));
        E.G.setAttribute("opacity", shown ? f3(fo) : 0); E.dust.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const cam = [G.nearL ? G.Lm + 9 : -9, G.camA, G.eye], sh = o.shade ?? 0.78, cols = o.colors || CAR_COLS, items = [];
        const swk = Math.max(0.7, Math.min(2.6, 0.028 * G.k(G.nearL))), seed0 = o.seed ?? o.id ?? "cs";
        // the groan: a shudder through the whole stack while it starts to go
        const th0 = csTheta(o, t), t0 = csT0(o), shud = t0 != null && t >= t0 && t < t0 + csLean(o) + csDur(o) * 0.4 ? Math.sin(t * 47) * 1.2 : 0;
        E.body.setAttribute("transform", shud ? `translate(${f1(shud)},0)` : "");
        for (let kk = 0; kk < G.n; kk++) {
          const P = csSlab(o, G, kk, t), cIdx = Math.floor(rndR(seed0 + "col" + kk) * cols.length), col = shadeHex(cols[cIdx], sh), seed = seed0 + ":" + kk;
          // keep it above the ground
          let minV = Infinity; for (const l of [0, 1]) for (const aL of [-G.D, 0]) for (const vL of [P.h0, P.h1]) minV = Math.min(minV, csMap(G, P, l, aL, vL)[1][2]);
          P.vfix = minV < 0 ? -minV : 0;
          const F = (l, aL, vL) => csMap(G, P, l, aL, vL);
          // the six faces: outward normal check against the camera (3-D local metres), painter's order by distance
          const faces = [
            { k: "lane", q: [[0, 0, P.h0], [1, 0, P.h0], [1, 0, P.h1], [0, 0, P.h1]], n: [0, 1, 0] },
            { k: "back", q: [[1, -G.D, P.h0], [0, -G.D, P.h0], [0, -G.D, P.h1], [1, -G.D, P.h1]], n: [0, -1, 0] },
            { k: "top", q: [[0, -G.D, P.h1], [0, 0, P.h1], [1, 0, P.h1], [1, -G.D, P.h1]], n: [0, 0, 1] },
            { k: "bot", q: [[0, 0, P.h0], [0, -G.D, P.h0], [1, -G.D, P.h0], [1, 0, P.h0]], n: [0, 0, -1] },
            { k: "e0", q: [[0, -G.D, P.h0], [0, 0, P.h0], [0, 0, P.h1], [0, -G.D, P.h1]], n: [-1, 0, 0] },
            { k: "e1", q: [[1, 0, P.h0], [1, -G.D, P.h0], [1, -G.D, P.h1], [1, 0, P.h1]], n: [1, 0, 0] },
          ];
          const rotN = (nn) => { const r = P.rot * D2R; return [nn[0], nn[1] * Math.cos(r) + nn[2] * Math.sin(r), nn[2] * Math.cos(r) - nn[1] * Math.sin(r)]; };
          for (const fc of faces) {
            const M = fc.q.map(([l, aL, vL]) => F(l, aL, vL)), W = M.map((m) => m[1]);
            const c = [(W[0][0] + W[2][0]) / 2, (W[0][1] + W[2][1]) / 2, (W[0][2] + W[2][2]) / 2];
            const nrm = rotN(fc.n);
            const toC = [cam[0] - c[0], cam[1] - c[1], cam[2] - c[2]], dd = nrm[0] * toC[0] + nrm[1] * toC[1] + nrm[2] * toC[2];
            if (dd <= 0) continue;
            const dist = Math.hypot(toC[0], toC[1], toC[2]), scr = M.map((m) => m[0]);
            const solid = fc.k === "top" || fc.k === "bot" || fc.k === "back";
            const grp = { dist, list: solid ? [{ d: "M" + scr.map(pt).join("L") + "Z", fill: fc.k === "bot" ? shadeHex(col, 0.42) : shadeHex(col, fc.k === "top" ? 0.86 : 0.62), stroke: INK, sw: swk }] : [] };
            // the cars lie ACROSS the lane (as the plates paint them): their SIDES face the camera on the end faces, their noses / tails
            // face the lane (`cols` cars side by side along the lane face)
            if (fc.k === "e0" || fc.k === "e1") { // a car side
              const cs = carSide(seed, 0.4 + 0.5 * rndR(seed + "k")), lE = fc.k === "e0" ? 0 : 1, flip = (G.dir > 0) !== (fc.k === "e1");
              const m2 = (x, y) => F(lE, -G.D * (flip ? x : 1 - x), P.h0 + y * (P.h1 - P.h0))[0];
              grp.list.push({ d: "M" + cs.body.map(([x, y]) => pt(m2(x, y))).join("L") + "Z", fill: col, stroke: INK, sw: swk });
              grp.list.push({ d: cs.wins.map((w) => "M" + w.map(([x, y]) => pt(m2(x, y))).join("L") + "Z").join(" "), fill: shadeHex("#2b3a46", sh + 0.1), stroke: INK, sw: swk * 0.6 });
              grp.list.push({ d: "M" + pt(m2(cs.sill[0][0], cs.sill[0][1])) + "L" + pt(m2(cs.sill[1][0], cs.sill[1][1])) + " M" + pt(m2(0.5, 0.54)) + "L" + pt(m2(0.5, 0.18)), stroke: shadeHex(col, 0.62), sw: swk * 0.8 });
              let wd = "", hd = ""; for (const wx of cs.wheels) { const p1 = [], p2 = []; for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2; p1.push(m2(wx + 0.085 * Math.cos(an), 0.15 + 0.19 * Math.sin(an))); p2.push(m2(wx + 0.035 * Math.cos(an), 0.15 + 0.08 * Math.sin(an))); } wd += "M" + p1.map(pt).join("L") + "Z "; hd += "M" + p2.map(pt).join("L") + "Z "; }
              grp.list.push({ d: wd, fill: "#151618", stroke: INK, sw: swk * 0.7 }, { d: hd, fill: shadeHex("#8a9096", sh + 0.1) });
              if (rndR(seed + "dent") > 0.5) { const dx = 0.3 * rndR(seed + "d1"); grp.list.push({ d: "M" + pt(m2(0.3 + dx, 0.42)) + "L" + pt(m2(0.36 + dx, 0.3)) + "L" + pt(m2(0.44 + dx, 0.4)), stroke: shadeHex(col, 0.55), sw: swk * 0.7 }); }
            } else if (fc.k === "lane") { // the noses / tails of the cars in this layer
              const nc = Math.max(1, Math.round(o.cols ?? 1)), aF = fc.k === "back" ? -G.D : 0, CL = o.colors || CAR_COLS;
              for (let ci = 0; ci < nc; ci++) {
                const cc = shadeHex(CL[Math.floor(rndR(seed + "cc" + ci) * CL.length)], sh * (fc.k === "back" ? 0.7 : 0.85)), at = (x, y) => F((ci + 0.04 + 0.92 * x) / nc, aF, P.h0 + y * (P.h1 - P.h0))[0];
                grp.list.push({ d: "M" + [[0.02, 0.08], [0.98, 0.08], [0.98, 0.5], [0.82, 0.56], [0.18, 0.56], [0.02, 0.5]].map(([x, y]) => pt(at(x, y))).join("L") + "Z", fill: cc, stroke: INK, sw: swk });
                grp.list.push({ d: "M" + [[0.2, 0.58], [0.8, 0.58], [0.72, 0.86], [0.28, 0.86]].map(([x, y]) => pt(at(x, y))).join("L") + "Z", fill: shadeHex("#2b3a46", sh), stroke: INK, sw: swk * 0.6 });
                grp.list.push({ d: [[0.14, 0.36], [0.86, 0.36]].map(([x, y]) => circR(at(x, y), Math.max(0.8, 0.045 * G.k(ci / nc)))).join(""), fill: shadeHex("#e8e2c8", sh + 0.05), stroke: INK, sw: swk * 0.5 });
              }
            } else if (fc.k === "top") { // a roof seen from above (a lying car's side / a top car's roof): a darker roof panel
              const at = (x, y) => F(x, -G.D * y, P.h1)[0];
              grp.list.push({ d: "M" + [[0.3, 0.12], [0.72, 0.12], [0.72, 0.88], [0.3, 0.88]].map(([x, y]) => pt(at(x, y))).join("L") + "Z", fill: shadeHex(col, 0.78), stroke: INK, sw: swk * 0.6 });
            }
            items.push(grp);
          }
        }
        items.sort((p, q) => q.dist - p.dist);
        poolR(E, "pool", E.body, [].concat(...items.map((q) => q.list)));
        // dust off the landing: a cloud rolling up from the heap, hanging, settling
        const land = csLand(o), dl = o.dust === false ? 0 : typeof o.dust === "number" ? o.dust : 4.5, dc = o.dustColor || "#8a877e";
        blurR(S, E, E.dust, Math.max(1.5, 0.09 * G.k(G.nearL)), "d");
        const pd = [];
        if (land != null && dl > 0 && t >= land - 0.15 && t < land + dl + 1) {
          const u = t - land + 0.15;
          for (let i = 0; i < 30; i++) { // billows off the heap (rising, thinning) + a low skirt rolling out along the ground
            const r1 = rndR(seed0 + "dx" + i), r2 = rndR(seed0 + "dy" + i), r3 = rndR(seed0 + "dz" + i), l = 0.03 + 0.94 * r1, aa = G.reach * (0.05 + 0.95 * r2), k = G.k(l), base = lerpPR(G.a, G.b, l), low = i % 3 === 0;
            const rise = low ? 0.25 + 0.4 * r3 : (0.8 + 3.2 * r3) * (1 - Math.exp(-u * (0.9 + 0.8 * r2))), x = base[0] + G.dir * (aa + (low ? 1.6 : 0.5) * u * (r2 - 0.3)) * k + Math.sin(u * 0.8 + i) * 0.2 * k, y = base[1] - rise * k + (low ? 0.15 * k * Math.min(u, 2) : 0);
            const R = (low ? 0.55 + 0.5 * Math.min(u, 3) : 0.35 + 0.55 * r3 + 0.45 * Math.min(u, 3)) * k, op = (low ? 0.32 : 0.26) * clamp(u / 0.25, 0, 1) * clamp(1 - (u - dl * 0.4) / (dl * 0.65), 0, 1) * (0.6 + 0.4 * r1);
            if (op > 0.01) pd.push({ d: low ? `M${f1(x - R * 1.6)},${f1(y)} a${f1(R * 1.6)},${f1(R * 0.7)} 0 1,0 ${f1(3.2 * R)},0 a${f1(R * 1.6)},${f1(R * 0.7)} 0 1,0 ${f1(-3.2 * R)},0 Z` : circR([x, y], R), fill: i % 4 ? dc : shadeHex(dc, 1.15), op });
          }
        }
        poolR(E, "dpool", E.dust, pd);
      },
      point(E, o, name, t, S) { S = S || o._stage; const G = csGeo(o, S); const l = name === "far" ? 1 - G.nearL : G.nearL; const p = lerpPR(G.a, G.b, name === "mid" || name == null ? 0.5 : l); return [p[0], p[1] - G.k(0.5) * (name === "top" ? G.H : 0.3)]; },
    };
    // the dead flattened under a falling stack: knees buckle, flat on the face (the cars land on top)
    if (!DOWN.crush) DOWN.crush = [[{ lean: 30, bob: 20, ht: 12, legs: [{ a: 46, k: 80 }, { a: -14, k: 66 }], arms: [{ a: 150, e: 16 }, { a: 128, e: 26 }] }, 0.35], ["lie_front", 0.75]];

    // ================================================================ stack_fall — the chain along the lane
    // OBJ stack_fall { id, stacks: ["<car_stack id>", …] (in falling order: the first is the one the forklift tips), start (t of the first
    //   tip), gap? (s, 0.05: the next stack starts to go when the one before is 35 % of its way down + gap — they knock each other over,
    //   ≈ 0.7 s apart), lean? (the first stack's creak, 0.9) / lean2? (the others', 0.25) / dur? (1.25) (each stack's tip
    //   unless it has its own), shake?: px (5) | false (a camera rumble on every landing: collapses only), fade?: { at, dur? (1.2) } (every code
    //   stack fades: pair it with a plate_fade to the fallen twin at the same at / dur, under the dust) }.
    // Crowd kill wave `crush: "<stack_fall id>" | true` (any crowd: `kill: [{ crush: "sf" }]` or with other waves): every member standing
    //   under a stack that goes over is flattened as its top comes down past head height (style "crush", a dust puff); the rest stay up.
    guardR("stack_fall");
    OBJ.stack_fall = { make: () => ({}), draw: () => {} };
    function sfStacks(S, o) { return (o.stacks || []).map((id) => { const ob = S.objs.find((x) => x.o.type === "car_stack" && x.o.id === id); return ob ? ob.o : null; }).filter(Boolean); }
    function crushKills(S, C, members, W, out) {
      const sfs = S.objs.filter((x) => x.o.type === "stack_fall" && (W.crush === true || x.o.id === W.crush)).map((x) => x.o);
      const stacks = sfs.length ? [].concat(...sfs.map((o) => sfStacks(S, o))) : S.objs.filter((x) => x.o.type === "car_stack").map((x) => x.o);
      members.forEach((m, i) => {
        if (out[i] != null && W.over !== true) return; let best = null;
        for (const o of stacks) {
          const t0 = csT0(o); if (t0 == null) continue; const G = csGeo(o, S), tl = csLand(o), p = crowdState(C, m, tl - 0.3), dy = G.b[1] - G.a[1];
          const l = Math.abs(dy) > 1 ? (p.y - G.a[1]) / dy : (p.x - G.a[0]) / ((G.b[0] - G.a[0]) || 1); if (l < -0.08 || l > 1.08) continue;
          const f = lerpPR(G.a, G.b, clamp(l, 0, 1)), d = ((p.x - f[0]) * G.dir) / G.k(clamp(l, 0, 1)); if (d < -0.3 || d > G.reach + 0.5) continue;
          const tk = csThetaInv(o, Math.atan2(Math.max(0.1, d), 1.5) / D2R) + ((m.ph * 131.7) % 1) * 0.05;
          if (best == null || tk < best) best = tk;
        }
        const sd = S.shotDur ?? S.dur; if (best != null && (sd == null || best <= sd + 0.05) && (out[i] == null || best < out[i].t)) out[i] = { t: best, style: W.style || "crush", fx: W.fx !== false, dur: W.fall ?? 0.42 };
      });
    }
    function preSF(S) {
      const st = S.shot.stage || (S.shot.stage = {});
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "stack_fall") continue;
        const L = sfStacks(S, o); let t = o.start ?? 0;
        L.forEach((c, i) => {
          if (c.tip && c.tip.t != null) { t = c.tip.t; } else { hidR(c, "_tip39b", t); if (!c.tip) hidR(c, "tip", { lean: i === 0 ? o.lean ?? 0.9 : o.lean2 ?? 0.25, dur: o.dur ?? 1.25 }); }
          const land = csLand(c); if (o.fade) hidR(c, "_fade39b", [o.fade.at ?? o.fade[0], o.fade.dur ?? o.fade[1] ?? 1.2]);
          if (o.shake !== false && land != null) { st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; const sh = [land, 0.5, typeof o.shake === "number" ? o.shake : 5]; if (!st.fx.shake.some((q) => q[0] === sh[0])) st.fx.shake.push(sh); }
          // the domino: the next one starts to go when this one is ≈ 35 % of its way down (+ gap): a fast run along the walls
          t = csT0(c) + csLean(c) + csDur(c) * 0.35 + (o.gap ?? 0.05);
        });
      }
    }

    // ================================================================ 2. the forklift: mast tilt + steps
    // vehicle forklift `mast: [[t, deg]]` (the forks tipped: − = tips up / back, + = forward and down) · steps on its DRIVER (ride: "<forklift>")
    // or on anyone with `veh`: `fork_lift: { to? (1), dur? (1.2), veh? }` (the forks driven up: hand on the lever, the hydraulics whine) ·
    // `fork_tilt: { deg? (−8), dur? (0.8), veh? }`.
    if (VEH.forklift && !VEH.forklift._m39b) {
      const fk = VEH.forklift, dr0 = fk.draw;
      fk.draw = function (V, o, t, k) {
        // the lift keys a fork_lift step wrote are read by the forklift's own draw (put in place for the call only)
        if (o._lift39b) { const keep = o.lift; o.lift = o._lift39b; try { if (dr0) dr0.call(this, V, o, t, k); } finally { o.lift = keep; } } else if (dr0) dr0.call(this, V, o, t, k);
        const M = o._mast39b || o.mast; if (!M || !V.forks) return;
        const deg = kvR(M, t, 0), v = clamp(keyAt(o._lift39b || o.lift || [[0, 0]], t, 0), 0, 1);
        V.forks.setAttribute("transform", `rotate(${f1(deg)},70,-8) translate(0,${(-v * 150).toFixed(1)})`);
      };
      Object.defineProperty(fk, "_m39b", { value: true, enumerable: false });
    }

    // ================================================================ 3. the crane drop: site_cabin, car_drop, crane_levers
    // OBJ site_cabin { id, x, y (the front wall's foot, middle), w? (m, 6), h? (m, 2.6), d? (m, 2.4), side?: 1 | −1 (the end wall seen on
    //   that side), color? ("#8f8170" weathered boards / steel), roof? ("#6b6f72"), trim? ("#4d5256"), shade? (0.72: the night on it), door?: u (0.18: along the front), windows?: true,
    //   lit?: true | [[t0, t1]] (a weak lamp inside), crush?: t (the roof caves in a V, the walls fold out and flat in 0.35 s, glass bursts,
    //   dust: a car dropped on it sets this by itself), dust?, cover?: { box | region, from: [dx, dy], feather?, at? (the crush + 0.1) } (the
    //   PAINTED cabin wiped with the plate's own texture under the dust — a plate_patch drawn inside this object, under the code cabin: a
    //   free plate_patch object sits above sorted objects and would hide the wreck too), z? } — an old portable site cabin seen
    //   three-quarter (front + end + roof). Over a painted cabin: lay x / y / w / h on it; or hand off to a crushed twin plate (plate_fade).
    guardR("site_cabin");
    function scGeo(o, S) { const k = pxR(S, o.x, o.y, 1), W = (o.w ?? 6) * k, Hh = (o.h ?? 2.6) * k, Dd = (o.d ?? 2.4) * k, sd = o.side ?? 1; return { k, W, H: Hh, x0: o.x - W / 2, x1: o.x + W / 2, y: o.y, dv: [sd * 0.42 * Dd, -0.3 * Dd], sd }; }
    const scCrushT = (o) => o.crush ?? o._crush39b ?? null;
    function scSquash(o, t) { const c = scCrushT(o); if (c == null || t < c) return 0; const u = (t - c) / 0.36; return u >= 1 ? 1 : u * u * (3 - 2 * u); }
    OBJ.site_cabin = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), uid: uidR(id || o.id, "sc") };
        // cover: the painted cabin wiped with the plate's own texture once it is crushed (a plate_patch INSIDE this sorted group, under the code cabin)
        if (o.cover && OBJ.plate_patch) { E.cov = el("g", {}, E.G); E.co = { type: "plate_patch", ...o.cover }; E.co._stage = o._stage; try { E.coE = OBJ.plate_patch.make(E.cov, E.co); } catch (e) { E.co = null; } }
        E.body = el("g", {}, E.G); E.fx = el("g", {}, null); E.dust = el("g", {}, null); return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const G = scGeo(o, S), q = scSquash(o, t), c0 = scCrushT(o);
        sortR(S, o, o.z ?? o.y); frontR(S, E.dust); frontR(S, E.fx);
        E.G.setAttribute("opacity", on ? 1 : 0); E.dust.setAttribute("opacity", on ? 1 : 0); E.fx.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (E.co && E.coE) { const ca = o.cover.at ?? (c0 != null ? c0 + 0.1 : 1e9); E.co.at = ca; if (E.co.fade == null) E.co.fade = 0.25; OBJ.plate_patch.draw(E.coE, E.co, t, t >= ca, S); }
        const shC = o.shade ?? 0.72, col = shadeHex(o.color || "#8f8170", shC), roofC = shadeHex(o.roof || "#6b6f72", shC), trim = shadeHex(o.trim || "#4d5256", shC), sw = Math.max(1, 0.04 * G.k), list = [];
        // crushed: the height goes to ≈ 18 %, the walls bulge out and lean, the roof sags in a V
        const Hn = G.H * (1 - 0.82 * q), bulge = 0.08 * q * G.W, vee = (0.2 * G.H) * q * (1 - q * 0.4), x0 = G.x0 - bulge, x1 = G.x1 + bulge, y = G.y, dv = G.dv, lean = 0.12 * q * G.H;
        const fr = [[x0, y], [x1, y], [x1 + lean, y - Hn], [x0 - lean * 0.6, y - Hn]], mid = [(fr[2][0] + fr[3][0]) / 2, y - Hn + vee];
        // end wall + roof (behind the front)
        const endX = G.sd > 0 ? x1 : x0, endTop = G.sd > 0 ? fr[2] : fr[3];
        list.push({ d: "M" + pt([endX, y]) + "L" + pt([endX + dv[0], y + dv[1]]) + "L" + pt([endTop[0] + dv[0], endTop[1] + dv[1]]) + "L" + pt(endTop) + "Z", fill: shadeHex(col, 0.78), stroke: INK, sw });
        list.push({ d: "M" + pt(fr[3]) + "L" + pt(mid) + "L" + pt(fr[2]) + "L" + pt([fr[2][0] + dv[0], fr[2][1] + dv[1]]) + "L" + pt([mid[0] + dv[0], mid[1] + dv[1]]) + "L" + pt([fr[3][0] + dv[0], fr[3][1] + dv[1]]) + "Z", fill: roofC, stroke: INK, sw });
        // the front wall (two halves when it is folding: the V of the roof drags the middle down)
        list.push({ d: "M" + pt(fr[0]) + "L" + pt(fr[1]) + "L" + pt(fr[2]) + "L" + pt(mid) + "L" + pt(fr[3]) + "Z", fill: col, stroke: INK, sw });
        // ribs (the corrugated steel), a base rail, the door, windows
        let rb = ""; for (let i = 1; i < 12; i++) { const u = i / 12, xb = lerp(x0, x1, u), top = u < 0.5 ? lerpPR(fr[3], mid, u * 2) : lerpPR(mid, fr[2], u * 2 - 1); rb += `M${f1(xb)},${f1(y - 2)} L${f1(top[0])},${f1(top[1] + 3)} `; }
        list.push({ d: rb, stroke: shadeHex(col, 0.84), sw: sw * 0.6 });
        list.push({ d: `M${f1(x0)},${f1(y - 0.06 * G.k)} L${f1(x1)},${f1(y - 0.06 * G.k)}`, stroke: trim, sw: sw * 2.2 });
        const fh = Hn / G.H, du = o.door ?? 0.18, dx = lerp(x0, x1, du), dw = 0.9 * G.k * (1 + 0.1 * q), dh = 2.0 * G.k * fh;
        list.push({ d: `M${f1(dx - dw / 2)},${f1(y)} L${f1(dx + dw / 2)},${f1(y)} L${f1(dx + dw / 2 + lean * 0.3)},${f1(y - dh)} L${f1(dx - dw / 2 + lean * 0.3)},${f1(y - dh)} Z`, fill: shadeHex(trim, 1.05), stroke: INK, sw });
        const lit = o.lit === true || winR(o.lit, t), glass = q > 0.3 ? "#15181b" : lit ? "#e8b860" : "#2d3a44";
        if (o.windows !== false) for (const wu of [0.42, 0.62, 0.82]) { const wx = lerp(x0, x1, wu), ww = 0.7 * G.k, wy0 = y - 1.0 * G.k * fh, wy1 = y - 1.9 * G.k * fh; list.push({ d: `M${f1(wx - ww / 2)},${f1(wy0)} L${f1(wx + ww / 2)},${f1(wy0)} L${f1(wx + ww / 2 + lean * 0.5)},${f1(wy1)} L${f1(wx - ww / 2 + lean * 0.5)},${f1(wy1)} Z`, fill: glass, stroke: INK, sw: sw * 0.8 }); if (q < 0.3) list.push({ d: `M${f1(wx)},${f1(wy0)} L${f1(wx + lean * 0.5)},${f1(wy1)}`, stroke: trim, sw: sw * 0.7 }); }
        // folded: crumple lines, the roof sheet kinked over the top
        if (q > 0.2) { let cr = ""; for (let i = 0; i < 7; i++) { const u = rndR((o.id || "sc") + "cr" + i), xx = lerp(x0, x1, u); cr += `M${f1(xx - 0.3 * G.k)},${f1(y - Hn * 0.3)} L${f1(xx)},${f1(y - Hn * 0.7)} L${f1(xx + 0.4 * G.k)},${f1(y - Hn * 0.4)} `; } list.push({ d: cr, stroke: INK, sw: sw * 0.8, op: q }); }
        poolR(E, "pool", E.body, list);
        // the crash: glass shards burst out, a dust burst from under it that rolls out and hangs
        const fx = [], dust = [];
        if (c0 != null && t >= c0) {
          const u = t - c0;
          if (u < 0.9) for (let i = 0; i < 16; i++) { const r1 = rndR("sg" + i), an = -Math.PI * (0.1 + 0.8 * r1), sp = (2 + 4 * rndR("sv" + i)) * G.k, sx = lerp(x0, x1, 0.35 + 0.5 * rndR("sx" + i)), px = sx + Math.cos(an) * sp * u, py = y - 1.4 * G.k + Math.sin(an) * sp * u + 4.9 * G.k * u * u; if (py > y + 4) continue; const r = Math.max(1, 0.06 * G.k); fx.push({ d: `M${f1(px - r)},${f1(py)} L${f1(px)},${f1(py - r * 1.6)} L${f1(px + r)},${f1(py)} Z`, fill: "#cfe2ea", stroke: INK, sw: 0.5, op: 1 - u / 0.9 }); }
          if (o.dust !== false) for (let i = 0; i < 16; i++) { const r1 = rndR("cd" + i), r2 = rndR("ce" + i), side = i % 2 ? 1 : -1, rx = lerp(x0, x1, r1) + side * (0.6 + 2.2 * (1 - Math.exp(-u * 1.6))) * G.k * r2 * 1.5, ry = y - (0.3 + 1.6 * r2) * G.k * (1 - Math.exp(-u * 1.2)), R = (0.4 + 0.6 * r2 + 0.45 * Math.min(u, 2.5)) * G.k, op = 0.2 * clamp(u / 0.12, 0, 1) * clamp(1 - (u - 0.8) / 2.2, 0, 1); if (op > 0.01) dust.push({ d: circR([rx, ry], R), fill: i % 3 ? "#8f8a7f" : "#a39d90", op }); }
        }
        blurR(S, E, E.dust, Math.max(2, 0.16 * G.k), "d");
        poolR(E, "fpool", E.fx, fx); poolR(E, "dpool", E.dust, dust);
      },
      point(E, o, name, t, S) { S = S || o._stage; const G = scGeo(o, S), q = scSquash(o, t ?? 0), Hn = G.H * (1 - 0.82 * q); if (name === "door") return [lerp(G.x0, G.x1, o.door ?? 0.18), G.y]; return [o.x + G.dv[0] * 0.5, G.y - Hn + G.dv[1] * 0.5 + 0.2 * G.H * q]; },
      light29(o, t, S) { const lit = o.lit === true || winR(o.lit, t); if (!lit || scSquash(o, t) > 0.3) return null; const G = scGeo(o, S); return [{ x: o.x + G.W * 0.2, y: o.y - 1.4 * G.k, c: "#e8b860", r: 220, k: 0.35 }]; },
    };
    // OBJ car_drop { id, hook: "<crane_hook id>" (it hangs from that hook: crane_hook WITHOUT a load), pt? ("hook"), drop?: t (let go),
    //   onto?: "<site_cabin id>" (lands on its roof: the cabin's crush is set to the impact) | land?: y (the ground it lands on), w? (m, 4.2),
    //   h? (m, 1.0: a crushed car), color? ("#8e4a3f"), shade? (0.85), chains? (m, 1.4) } — a crushed car slab on four chains under the hook,
    //   swinging with it; let go it falls (gravity), lands, bounces once and settles on what it crushed.
    guardR("car_drop");
    function cdState(o, S, t) {
      const hp = OBJ.__point ? OBJ.__point(S, o.hook, o.pt || "hook", t) : null, cab = o.onto ? (S.objs.find((x) => x.o.type === "site_cabin" && x.o.id === o.onto) || {}).o : null;
      const gy = cab ? cab.y : o.land ?? 900, k = pxR(S, cab ? cab.x : (hp || [960])[0], gy, 1), ch = (o.chains ?? 1.4) * k, H = (o.h ?? 1.0) * k, W = (o.w ?? 4.2) * k;
      const drop = o.drop, hp0 = drop != null && OBJ.__point ? OBJ.__point(S, o.hook, o.pt || "hook", drop) : hp;
      if (drop == null || t < drop || !hp0) { const p = hp || [960, 300]; return { c: [p[0], p[1] + ch + H / 2], rot: 0, k, W, H, hp: p, hang: true, ch }; }
      const top0 = hp0[1] + ch + H / 2, cabTop = cab ? (() => { const G = scGeo(cab, S); return cab.y - G.H + G.dv[1] * 0.5 - H / 2; })() : gy - H / 2, g = 9.8 * k;
      const ti = Math.sqrt(Math.max(0, 2 * (cabTop - top0) / g)), u = t - drop, x = hp0[0] + (cab ? (cab.x + scGeo(cab, S).dv[0] * 0.5 - hp0[0]) * Math.min(1, u / Math.max(0.05, ti)) * 0.15 : 0);
      if (u < ti) return { c: [x, top0 + 0.5 * g * u * u], rot: u * 6, k, W, H, hp: hp0, ti, ch };
      const w = u - ti, floor = cab ? (() => { const G = scGeo(cab, S), q = scSquash(cab, t); return cab.y - G.H * (1 - 0.82 * q) + G.dv[1] * 0.5 + 0.16 * G.H * q - H / 2; })() : gy - H / 2, b = Math.abs(Math.sin(w * 11)) * Math.exp(-w * 7) * 0.25 * k;
      return { c: [x, floor - b], rot: 6 * ti * Math.exp(-w * 4) + (rndR((o.id || "cd") + "r") - 0.5) * 6 * (1 - Math.exp(-w * 4)), k, W, H, hp: hp0, ti, ch, landed: true };
    }
    // view: "top" (the POV from the crane cab: the car seen from ABOVE, falling AWAY from the lens onto the cabin's roof) { from: [x, y] (where it
    //   hangs on screen), to: [x, y] (the cabin roof's middle on screen), size? (px: the car's length at the start, 420), d0? (m below the lens
    //   at the start, 4), d1? (m to the roof, 22), drop, yaw? (deg on screen, 8) } — perspective shrink with gravity; a dust burst on impact.
    // dust?: true (default) — a dust burst where it lands (both views).
    function cdTop(o, t) {
      const d0 = o.d0 ?? 4, d1 = o.d1 ?? 22, g = 9.8, dr = o.drop; let d = d0, landed = false, sway = 0;
      if (dr == null || t < dr) sway = Math.sin(t * 1.3) * 0.012; else { const u = t - dr; d = d0 + 0.5 * g * u * u; if (d >= d1) { d = d1; landed = true; } }
      const w = (1 / d0 - 1 / d) / (1 / d0 - 1 / d1), from = o.from || [960, 700], to = o.to || [760, 420];
      return { c: [lerp(from[0], to[0], w) + sway * 300, lerp(from[1], to[1], w)], sc: d0 / d, landed, tl: dr == null ? null : dr + Math.sqrt(2 * (d1 - d0) / g) };
    }
    OBJ.car_drop = {
      make(g, o, id) { const E = { G: el("g", {}, g), uid: uidR(id || o.id, "cd") }; E.ch = el("g", {}, E.G); E.car = el("g", {}, E.G); E.dust = el("g", {}, null); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        if (o.view === "top") { // from the cab, straight down
          const q = cdTop(o, t), L = (o.size ?? 420) * q.sc, col = shadeHex(o.color || "#8e4a3f", o.shade ?? 0.72), ya = (o.yaw ?? 8) * D2R, sw = Math.max(0.8, 3 * q.sc);
          sortR(S, o, o.z ?? 2000); frontR(S, E.G); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          const tr = (x, y) => [q.c[0] + (x * Math.cos(ya) - y * Math.sin(ya)) * L, q.c[1] + (x * Math.sin(ya) + y * Math.cos(ya)) * L];
          const rr = (x0, y0, x1, y1, r) => { const P = []; for (const [cx, cy, a0] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]]) for (let i = 0; i <= 3; i++) { const an = (a0 + i * 30) * D2R; P.push(tr(cx + Math.cos(an) * r, cy + Math.sin(an) * r)); } return "M" + P.map(pt).join("L") + "Z"; };
          const list = [{ d: rr(-0.5, -0.22, 0.5, 0.22, 0.07), fill: col, stroke: INK, sw }, { d: rr(-0.2, -0.17, 0.24, 0.17, 0.05), fill: shadeHex(col, 0.8), stroke: INK, sw: sw * 0.7 }, { d: "M" + [[0.24, -0.17], [0.36, -0.15], [0.36, 0.15], [0.24, 0.17]].map(([x, y]) => pt(tr(x, y))).join("L") + "Z", fill: "#1f2a33", stroke: INK, sw: sw * 0.6 }, { d: "M" + [[-0.2, -0.17], [-0.3, -0.15], [-0.3, 0.15], [-0.2, 0.17]].map(([x, y]) => pt(tr(x, y))).join("L") + "Z", fill: "#1f2a33", stroke: INK, sw: sw * 0.6 }, { d: "M" + pt(tr(-0.5, -0.05)) + "L" + pt(tr(-0.38, 0.02)) + "L" + pt(tr(-0.27, -0.06)) + " M" + pt(tr(0.42, 0.12)) + "L" + pt(tr(0.33, 0.05)), stroke: INK, sw: sw * 0.6 },
            { d: "M" + pt(tr(-0.17, -0.12)) + "L" + pt(tr(0.2, -0.12)), stroke: shadeHex(col, 1.35), sw: sw * 1.2, op: 0.7 }, { d: "M" + pt(tr(0.36, -0.2)) + "L" + pt(tr(0.48, -0.19)) + " M" + pt(tr(0.36, 0.2)) + "L" + pt(tr(0.48, 0.19)), stroke: "#e8e2c8", sw: sw * 1.4 }];
          if (!q.landed && o.drop != null && t < o.drop + 0.4) { const hp = o.from || q.c; list.push({ d: `M${pt([hp[0], hp[1] - 600])} L${pt(tr(-0.3, 0))} M${pt([hp[0], hp[1] - 600])} L${pt(tr(0.3, 0))}`, stroke: "#8d949a", sw: Math.max(1, 2.4 * q.sc), op: o.drop != null && t >= o.drop ? 0 : 1 }); }
          poolR(E, "pool", E.car, list); cdDust(E, o, S, t, q.tl, q.c, L * 0.5, true); return;
        }
        const st = cdState(o, S, t); sortR(S, o, o.z ?? (st.landed && o.onto ? (S.objs.find((x) => x.o.id === o.onto) || { o: { y: st.c[1] + 999 } }).o.y + 0.5 : st.c[1] + st.H / 2 + 600));
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const col = shadeHex(o.color || "#8e4a3f", o.shade ?? 0.85), sw = Math.max(1, 0.04 * st.k), { W, H } = st, cs = carSide((o.id || "cd") + "c", 0.9);
        const tr = (x, y) => { const a = st.rot * D2R, X = (x - 0.5) * W, Y = (0.5 - y) * H; return [st.c[0] + X * Math.cos(a) - Y * Math.sin(a), st.c[1] + X * Math.sin(a) + Y * Math.cos(a)]; };
        const list = [];
        list.push({ d: "M" + [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => pt(tr(x, y * 0.95))).join("L") + "Z", fill: "#262a2e", stroke: INK, sw });
        list.push({ d: "M" + cs.body.map(([x, y]) => pt(tr(x, y))).join("L") + "Z", fill: col, stroke: INK, sw });
        list.push({ d: cs.wins.map((w) => "M" + w.map(([x, y]) => pt(tr(x, y))).join("L") + "Z").join(" "), fill: "#1f2a33", stroke: INK, sw: sw * 0.6 });
        let wd = ""; for (const wx of cs.wheels) { const pp = []; for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2; pp.push(tr(wx + 0.07 * Math.cos(an), 0.15 + 0.17 * Math.sin(an))); } wd += "M" + pp.map(pt).join("L") + "Z "; }
        list.push({ d: wd, fill: "#151618", stroke: INK, sw: sw * 0.7 });
        poolR(E, "pool", E.car, list);
        // the chains: four legs from the hook to the car's corners while it hangs (a slack pair falls away with the hook)
        const cl = [];
        if (st.hang || (st.ti != null && t - o.drop < 0.25)) {
          const hp = st.hp, rel = st.hang ? 0 : (t - o.drop) / 0.25, a = tr(0.12, 1), b = tr(0.88, 1), m1 = tr(0.3, 1), m2 = tr(0.7, 1);
          const d = st.hang ? `M${pt(hp)} L${pt(a)} M${pt(hp)} L${pt(m1)} M${pt(hp)} L${pt(m2)} M${pt(hp)} L${pt(b)}` : `M${pt(hp)} L${pt([hp[0] - 6, hp[1] + st.ch * (1 - rel * 0.3)])} M${pt(hp)} L${pt([hp[0] + 6, hp[1] + st.ch * (1 - rel * 0.3)])}`;
          cl.push({ d, stroke: INK, sw: Math.max(2, 0.07 * st.k) }, { d, stroke: "#8d949a", sw: Math.max(1, 0.035 * st.k) });
          for (const q of cl) q.dash = true;
        }
        poolR(E, "cpool", E.ch, cl);
        (E.cpool || []).forEach((p) => p.setAttribute("stroke-dasharray", `${f1(Math.max(2, 0.08 * st.k))} ${f1(Math.max(1, 0.03 * st.k))}`));
        cdDust(E, o, S, t, st.ti != null && !o.onto ? o.drop + st.ti : null, [st.c[0], st.c[1] + st.H / 2], st.W * 0.6, false); // onto a cabin: the cabin's own dust
      },
      point(E, o, name, t, S) { const st = cdState(o, S || o._stage, t ?? 0); return st.c; },
    };
    function cdDust(E, o, S, t, tl, c, R0, top) {
      frontR(S, E.dust); E.dust.setAttribute("opacity", 1); blurR(S, E, E.dust, Math.max(2, R0 * 0.06), "d"); const pd = [];
      if (o.dust !== false && tl != null && t >= tl) { const u = t - tl; for (let i = 0; i < 16; i++) { const an = (i / 16) * Math.PI * 2 + rndR("cdd" + i), rr = R0 * (0.4 + 1.6 * (1 - Math.exp(-u * 1.8))) * (0.7 + 0.5 * rndR("cde" + i)), x = c[0] + Math.cos(an) * rr, y = c[1] + Math.sin(an) * rr * (top ? 0.8 : 0.3) - (top ? 0 : R0 * 0.5 * (1 - Math.exp(-u))), R = R0 * (0.2 + 0.24 * Math.min(u, 2)), op = 0.3 * clamp(u / 0.1, 0, 1) * clamp(1 - (u - 1.4) / 2.4, 0, 1); if (op > 0.01) pd.push({ d: circR([x, y], R), fill: i % 3 ? "#8f8a7f" : "#a39d90", op }); } }
      poolR(E, "dpool", E.dust, pd);
    }
    // OBJ crane_levers { id, x, y (the console's front top edge, middle), s? (px per unit: the operator's figure scale, default the floor at y
    //   + 120), l?: [[t, −1..1]], r?: [[t, −1..1]] (each joystick pushed: − = back, + = forward), color? ("#3b3f44") } — the crane cab's
    //   console with two joysticks (black knobs, a red release button on the right one). Step `levers: "<crane_levers id>" | { obj, until? }`
    //   on the seated operator (pose lever_sit): both hands ride the knobs.
    guardR("crane_levers");
    function clKnob(o, side, t, S) { const s = o.s || scaleAt(S.plate, o.y + 120, o.x), v = clamp(kvR(side ? o.r : o.l, t, 0), -1, 1), bx = o.x + (side ? 14 : -14) * s, by = o.y, L = 20 * s, a = v * 26 * D2R; return { base: [bx, by], knob: [bx + Math.sin(a) * L, by - Math.cos(a) * L], s }; }
    OBJ.crane_levers = {
      make(g) { const E = { G: el("g", {}, g) }; return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; sortR(S, o, o.z ?? o.y + 40); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const L = clKnob(o, 0, t, S), R = clKnob(o, 1, t, S), s = L.s, col = o.color || "#3b3f44", list = [];
        list.push({ d: `M${f1(o.x - 30 * s)},${f1(o.y)} L${f1(o.x + 30 * s)},${f1(o.y)} L${f1(o.x + 34 * s)},${f1(o.y + 26 * s)} L${f1(o.x - 34 * s)},${f1(o.y + 26 * s)} Z`, fill: col, stroke: INK, sw: 1.6 });
        list.push({ d: `M${f1(o.x - 22 * s)},${f1(o.y + 6 * s)} L${f1(o.x - 8 * s)},${f1(o.y + 6 * s)} L${f1(o.x - 8 * s)},${f1(o.y + 14 * s)} L${f1(o.x - 22 * s)},${f1(o.y + 14 * s)} Z`, fill: "#5d8f6a", stroke: INK, sw: 0.8, op: 0.9 });
        for (const K of [L, R]) { list.push({ d: `M${pt(K.base)} L${pt(K.knob)}`, stroke: INK, sw: 4 * s + 1 }, { d: `M${pt(K.base)} L${pt(K.knob)}`, stroke: "#8b9196", sw: 2 * s }); list.push({ d: circR(K.knob, 3.6 * s), fill: "#1b1c1e", stroke: INK, sw: 1 }); }
        list.push({ d: circR([R.knob[0] + 1.2 * s, R.knob[1] - 3 * s], 1.3 * s), fill: "#d23b2a" });
        poolR(E, "pool", E.G, list);
      },
      point(E, o, name, t, S) { S = S || o._stage; return clKnob(o, name === "r" || name === "right" ? 1 : 0, t ?? 0, S).knob; },
    };

    // ================================================================ 4. the cage on the gate post
    // OBJ cage { id, hang: [x, y] (where its chain hangs from: the post's arm end), ground?: y (the ground under it: sizes it; hang.y + 300),
    //   len? (m, 0.8: chain to the roof), w? (m, 1.5), h? (m, 1.7), d? (m, 1.1), color? ("#5d6368"), mesh? ("#aab1b6"), riders?: ["<key>", …]
    //   (the people inside: write them standing on the cage floor — they swing with it), rattle?: [[t0, t1]] | [t…] (the crew shaking it: it
    //   swings hard, the chain jumps), open?: [[t, 0..1]] (the door — the front's left half — swings open), lock?: true (a padlock on the door:
    //   `padlock_snap` for the axe on it), sway? (deg, 1.2: idle) } — a steel mesh box on a chain: back + floor behind the people, the front
    //   mesh + frame in front of them (thin lines: the faces read through it).
    guardR("cage");
    function cgGeo(o, S, t) {
      const hp = o.hang || [1500, 300], gy = o.ground ?? hp[1] + 300, k = pxR(S, hp[0], gy, 1), W = (o.w ?? 1.5) * k, Hh = (o.h ?? 1.7) * k, Dd = (o.d ?? 1.1) * k, len = (o.len ?? 0.8) * k;
      let sw = (o.sway ?? 1.2) * Math.sin(t * 1.1);
      const rt = o.rattle; if (Array.isArray(rt)) for (const w of rt) { const [a, b] = Array.isArray(w) ? w : [w, w + 0.8]; if (t >= a && t < b + 1.2) { const e = t < b ? Math.min(1, (t - a) / 0.15) : Math.exp(-(t - b) * 3); sw += e * (5.5 * Math.sin(t * 9.3) + 2.5 * Math.sin(t * 17)); } }
      const a = sw * D2R, rot = (p) => { const dx = p[0] - hp[0], dy = p[1] - hp[1]; return [hp[0] + dx * Math.cos(a) - dy * Math.sin(a), hp[1] + dx * Math.sin(a) + dy * Math.cos(a)]; };
      const yt = hp[1] + len, yb = yt + Hh, dv = [0.36 * Dd, -0.26 * Dd];
      return { k, W, H: Hh, Dd, hp, yt, yb, dv, rot, sw, floor: rot([hp[0], yb]), floor0: [hp[0], yb] };
    }
    OBJ.cage = {
      make(g, o, id) { const E = { G: el("g", {}, g), uid: uidR(id || o.id, "cg") }; E.front = el("g", {}, null); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const G = cgGeo(o, S, t), R = G.rot, k = G.k, x0 = G.hp[0] - G.W / 2, x1 = G.hp[0] + G.W / 2, yt = G.yt, yb = G.yb, dv = G.dv;
        sortR(S, o, o.z ?? yb + dv[1] - 3);
        if (!E._fr) { E._fr = true; const go = { type: "__cagefront39" }; hidR(go, "_E", E); hidR(go, "_z", (o.z ?? yb) + 3); const g2 = el("g", {}, null); g2.appendChild(E.front); S.objs.push({ o: go, g: g2, E: {}, sortable: true }); }
        E.G.setAttribute("opacity", on ? 1 : 0); E.front.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const col = o.color || "#5d6368", mc = o.mesh || "#aab1b6", sw = Math.max(1.2, 0.05 * k), grid = 0.16 * k, Q = (p) => pt(R(p)), back = [], front = [];
        const b = (p) => [p[0] + dv[0], p[1] + dv[1]];
        // behind: the back face, the left side, the floor, the roof underside — mesh + frame
        const BF = [b([x0, yt]), b([x1, yt]), b([x1, yb]), b([x0, yb])];
        back.push({ d: "M" + BF.map(Q).join("L") + "Z", fill: "#1d2124", stroke: "none", op: 0.35 });
        back.push({ d: `M${Q([x0, yb])} L${Q([x1, yb])} L${Q(b([x1, yb]))} L${Q(b([x0, yb]))} Z`, fill: shadeHex(col, 0.7), stroke: INK, sw });
        let md = ""; for (let x = x0 + grid; x < x1 - 1; x += grid) md += `M${Q(b([x, yt]))} L${Q(b([x, yb]))} `; for (let y = yt + grid; y < yb - 1; y += grid) md += `M${Q(b([x0, y]))} L${Q(b([x1, y]))} `;
        back.push({ d: md, stroke: shadeHex(mc, 0.7), sw: sw * 0.45, op: 0.75 });
        back.push({ d: "M" + BF.map(Q).join("L") + "Z", stroke: INK, sw: sw * 1.4 }, { d: "M" + BF.map(Q).join("L") + "Z", stroke: col, sw: sw * 0.7 });
        poolR(E, "bpool", E.G, back);
        // in front: the chain + bridle, the right side, the front mesh, the frame, the door (left half of the front), the lock
        const op = clamp(kvR(o.open, t, 0), 0, 1), dx0 = x0, dx1 = (x0 + x1) / 2, cosA = Math.cos(op * 0.48 * Math.PI);
        const top = [[x0, yt], [x1, yt], b([x1, yt]), b([x0, yt])];
        let chd = `M${pt(G.hp)} L${Q([G.hp[0], yt - 0.32 * k])} `; for (const c of top) chd += `M${Q([G.hp[0], yt - 0.32 * k])} L${Q(c)} `;
        front.push({ d: chd, stroke: INK, sw: sw * 1.6, dash: true }, { d: chd, stroke: "#8d949a", sw: sw * 0.8, dash: true });
        let rs = ""; for (let i = 1; i < 6; i++) { const u = i / 6; rs += `M${Q(lerpPR([x1, yt], b([x1, yt]), u))} L${Q(lerpPR([x1, yb], b([x1, yb]), u))} `; } for (let y = yt + grid; y < yb - 1; y += grid) rs += `M${Q([x1, y])} L${Q(b([x1, y]))} `;
        front.push({ d: rs, stroke: mc, sw: sw * 0.45, op: 0.8 });
        let fm = ""; for (let x = dx1 + grid; x < x1 - 1; x += grid) fm += `M${Q([x, yt])} L${Q([x, yb])} `; for (let y = yt + grid; y < yb - 1; y += grid) fm += `M${Q([dx1, y])} L${Q([x1, y])} `;
        // the door: hinged at the left edge, swinging out (its width foreshortens)
        const dw = (dx1 - dx0) * cosA, dRight = dx0 + dw, dOut = (dx1 - dx0) * Math.sin(op * 0.48 * Math.PI) * 0.35;
        for (let x = dx0 + grid; x < dRight - 1; x += grid * Math.max(0.2, cosA)) fm += `M${Q([x, yt + dOut * (x - dx0) / Math.max(1, dw)])} L${Q([x, yb + dOut * (x - dx0) / Math.max(1, dw)])} `;
        for (let y = yt + grid; y < yb - 1; y += grid) fm += `M${Q([dx0, y])} L${Q([dRight, y + dOut])} `;
        front.push({ d: fm, stroke: mc, sw: sw * 0.45, op: 0.82 });
        const frm = `M${Q([x0, yt])} L${Q([x1, yt])} L${Q(b([x1, yt]))} L${Q(b([x0, yt]))} Z M${Q([x1, yt])} L${Q([x1, yb])} L${Q(b([x1, yb]))} L${Q(b([x1, yt]))} M${Q([x0, yt])} L${Q([x0, yb])} L${Q([x1, yb])} M${Q([dx1, yt])} L${Q([dx1, yb])} M${Q([dx0, yt])} L${Q([dRight, yt + dOut])} L${Q([dRight, yb + dOut])} L${Q([dx0, yb])}`;
        front.push({ d: frm, stroke: INK, sw: sw * 1.6 }, { d: frm, stroke: col, sw: sw * 0.8 });
        if (o.lock !== false && op < 0.05) { const lc = R([dx1 - 0.06 * k, (yt + yb) / 2]), r = 0.07 * k; front.push({ d: `M${f1(lc[0] - r)},${f1(lc[1])} L${f1(lc[0] + r)},${f1(lc[1])} L${f1(lc[0] + r)},${f1(lc[1] + 1.4 * r)} L${f1(lc[0] - r)},${f1(lc[1] + 1.4 * r)} Z`, fill: "#d9a93a", stroke: INK, sw: 0.8 }); }
        poolR(E, "fpool", E.front, front);
        (E.fpool || []).forEach((p, i) => p.setAttribute("stroke-dasharray", front[i] && front[i].dash ? `${f1(Math.max(2, 0.07 * k))} ${f1(Math.max(1, 0.03 * k))}` : "none"));
      },
      point(E, o, name, t, S) { S = S || o._stage; const G = cgGeo(o, S, t ?? 0); if (name === "lock" || name === "door") return G.rot([G.hp[0] - 0.06 * G.k, (G.yt + G.yb) / 2]); return G.floor; },
    };
    OBJ.__cagefront39 = { make: () => ({}), draw: (E, o, t, on) => { if (o._E && o._E.front) o._E.front.setAttribute("opacity", on ? 1 : 0); } };

    // ================================================================ 5. small Act 2 objects
    // OBJ rung_snap { x, y (the rung's middle), w? (px, 44), at (it snaps), floor? (y: where the loose half lands; y + 260), color? ("#9aa1a7"),
    //   s? } — a steel rung drawn over the painted one that snaps in the middle: both halves jerk down, one tears free and falls, a spark.
    guardR("rung_snap");
    OBJ.rung_snap = {
      make(g) { return { G: el("g", {}, g) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; sortR(S, o, o.z ?? o.y + 400); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const w = o.w ?? 44, s = o.s || Math.max(0.6, w / 44), col = o.color || "#9aa1a7", x0 = o.x - w / 2, x1 = o.x + w / 2, y = o.y, list = [], at = o.at;
        const bar = (a, b) => { list.push({ d: `M${pt(a)} L${pt(b)}`, stroke: INK, sw: 5.2 * s }, { d: `M${pt(a)} L${pt(b)}`, stroke: col, sw: 2.8 * s }); };
        if (at == null || t < at) bar([x0, y], [x1, y]);
        else {
          const u = t - at, dn = Math.min(1, u / 0.08) * 0.42, fl = o.floor ?? y + 260, g = 2400;
          const mL = [o.x - 2 * s, y + Math.sin(dn) * w * 0.5]; bar([x0, y], mL); // the left half stays on its rail, bent down
          const fall = Math.min(fl - y, 0.5 * g * Math.max(0, u - 0.06) ** 2), b2 = u > 0.06 ? Math.abs(Math.sin((u - 0.06) * 14)) * Math.exp(-(u - 0.06) * 5) * 8 : 0, ang = Math.min(1.3, u * 4);
          const c = [o.x + w * 0.25 + u * 30, y + fall - b2], hl = w * 0.27; bar([c[0] - hl * Math.cos(ang), c[1] - hl * Math.sin(ang)], [c[0] + hl * Math.cos(ang), c[1] + hl * Math.sin(ang)]);
          if (u < 0.22) { const r0 = 3 * s, r1 = (6 + 30 * u) * s; let d = ""; for (let i = 0; i < 8; i++) { const an = i * 0.785 + 0.3; d += `M${f1(o.x + Math.cos(an) * r0)},${f1(y + Math.sin(an) * r0)} L${f1(o.x + Math.cos(an) * r1)},${f1(y + Math.sin(an) * r1)} `; } list.push({ d, stroke: "#fff3b0", sw: 1.6 * s, op: 1 - u / 0.22 }); }
        }
        poolR(E, "pool", E.G, list);
      },
    };
    // OBJ tin_fire { x, y (the fire's foot), s? (px per unit; the floor's), lit?: true | [[t0, t1]], boil?: t (bubbles + steam from then), water?:
    //   true } — a fire no bigger than a hand between two stones, twigs, a dented tin of water on the stones (steam once it boils).
    guardR("tin_fire");
    OBJ.tin_fire = {
      make(g) { const E = { G: el("g", {}, g) }; E.steam = el("g", {}, null); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const s = o.s || scaleAt(S.plate, o.y, o.x), x = o.x, y = o.y, lit = o.lit === undefined || o.lit === true || winR(o.lit, t), list = [];
        sortR(S, o, o.z ?? y); frontR(S, E.steam); E.G.setAttribute("opacity", on ? 1 : 0); E.steam.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        list.push({ d: `M${f1(x - 13 * s)},${f1(y)} Q${f1(x - 13 * s)},${f1(y - 7 * s)} ${f1(x - 7 * s)},${f1(y - 7 * s)} Q${f1(x - 4 * s)},${f1(y - 6 * s)} ${f1(x - 4 * s)},${f1(y)} Z M${f1(x + 4 * s)},${f1(y)} Q${f1(x + 4 * s)},${f1(y - 6 * s)} ${f1(x + 8 * s)},${f1(y - 7 * s)} Q${f1(x + 13 * s)},${f1(y - 7 * s)} ${f1(x + 13 * s)},${f1(y)} Z`, fill: "#7a7770", stroke: INK, sw: 1.1 * s });
        list.push({ d: `M${f1(x - 6 * s)},${f1(y)} L${f1(x + 5 * s)},${f1(y - 3 * s)} M${f1(x - 5 * s)},${f1(y - 3 * s)} L${f1(x + 6 * s)},${f1(y)}`, stroke: "#5a3d24", sw: 1.4 * s });
        if (lit) { let fd = ""; for (let i = 0; i < 3; i++) { const fx = x + (i - 1) * 2.6 * s, hh = (6 + 3 * Math.abs(Math.sin(t * (7 + i) + i))) * s; fd += `M${f1(fx - 2.2 * s)},${f1(y - 1)} Q${f1(fx - 1 * s)},${f1(y - hh * 0.6)} ${f1(fx + Math.sin(t * 5 + i) * s)},${f1(y - hh)} Q${f1(fx + 1.2 * s)},${f1(y - hh * 0.5)} ${f1(fx + 2.2 * s)},${f1(y - 1)} Z `; } list.push({ d: fd, fill: "#ffa23a", stroke: "#c7471a", sw: 0.6 * s }); }
        const ty = y - 7 * s, tw = 6 * s, th = 9 * s; list.push({ d: `M${f1(x - tw)},${f1(ty)} L${f1(x + tw)},${f1(ty)} L${f1(x + tw)},${f1(ty - th)} L${f1(x - tw)},${f1(ty - th)} Z`, fill: "#a7adb1", stroke: INK, sw: 1.1 * s });
        list.push({ d: `M${f1(x - tw)},${f1(ty - th * 0.35)} L${f1(x + tw)},${f1(ty - th * 0.35)} M${f1(x - tw)},${f1(ty - th * 0.7)} L${f1(x + tw)},${f1(ty - th * 0.7)}`, stroke: "#7d8387", sw: 0.6 * s });
        list.push({ d: `M${f1(x - tw)},${f1(ty - th)} Q${f1(x)},${f1(ty - th + 1.6 * s)} ${f1(x + tw)},${f1(ty - th)} Q${f1(x)},${f1(ty - th - 1.6 * s)} ${f1(x - tw)},${f1(ty - th)} Z`, fill: o.water === false ? "#2a2d30" : "#9fb8c2", stroke: INK, sw: 0.8 * s });
        poolR(E, "pool", E.G, list);
        const sm = []; if (o.boil != null && t >= o.boil) { const u = t - o.boil; for (let i = 0; i < 6; i++) { const age = (t * 0.6 + i / 6) % 1; sm.push({ d: circR([x + Math.sin(t * 1.3 + i) * 3 * s + age * 6 * s, ty - th - age * 34 * s], (2 + 6 * age) * s), fill: "#eef1f2", op: 0.5 * (1 - age) * clamp(u / 1.5, 0, 1) }); } for (let i = 0; i < 3; i++) { const ph = (t * 2.4 + i * 0.33) % 1; sm.push({ d: circR([x + (i - 1) * 2.6 * s, ty - th - 0.4 * s - ph * 1.2 * s], 0.7 * s), fill: "#e8f2f6", stroke: INK, sw: 0.3, op: clamp(u, 0, 1) * (1 - ph) }); } }
        poolR(E, "spool", E.steam, sm);
      },
      light29(o, t, S) { const lit = o.lit === undefined || o.lit === true || winR(o.lit, t); if (!lit) return null; const s = o.s || scaleAt(S.plate, o.y, o.x); return [{ x: o.x, y: o.y - 8 * s, c: "#ff9a4a", r: 240, k: 0.75 }]; },
    };
    // OBJ wall_calendar { x, y (its nail), w? (px, 56), h? (px, 78), turn?: t (turned to the wall: it flips over on its nail to the blank
    //   back), mark?: [col, row] (one day ringed red: [3, 2]), color? ("#f2ede0"), art? ("#7aa86a") } — a family calendar on a nail: a picture
    //   block over a grid of days (no text), one day ringed.
    guardR("wall_calendar");
    OBJ.wall_calendar = {
      make(g) { return { G: el("g", {}, g) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; sortR(S, o, o.z ?? -1); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const w = o.w ?? 56, h = o.h ?? 78, x = o.x, y = o.y + 3, list = [];
        const u = o.turn != null ? clamp((t - o.turn) / 0.42, 0, 1) : 0, sx = Math.cos(u * Math.PI), sk = Math.sin(u * Math.PI) * 6, back = sx < 0, W = (w / 2) * Math.abs(sx);
        list.push({ d: `M${f1(x - 2)},${f1(o.y)} L${f1(x + 2)},${f1(o.y)}`, stroke: INK, sw: 2.4 });
        list.push({ d: `M${f1(x - W)},${f1(y)} L${f1(x + W)},${f1(y)} L${f1(x + W)},${f1(y + h - sk)} L${f1(x - W)},${f1(y + h + sk)} Z`, fill: back ? "#d9d3c4" : o.color || "#f2ede0", stroke: INK, sw: 1.3 });
        if (!back && W > 4) {
          const X = (v) => x + (v - 0.5) * 2 * W;
          list.push({ d: `M${f1(X(0.1))},${f1(y + 0.06 * h)} L${f1(X(0.9))},${f1(y + 0.06 * h)} L${f1(X(0.9))},${f1(y + 0.4 * h)} L${f1(X(0.1))},${f1(y + 0.4 * h)} Z`, fill: "#9cc4dc", stroke: INK, sw: 0.8 });
          list.push({ d: `M${f1(X(0.1))},${f1(y + 0.4 * h)} Q${f1(X(0.35))},${f1(y + 0.2 * h)} ${f1(X(0.6))},${f1(y + 0.34 * h)} Q${f1(X(0.78))},${f1(y + 0.26 * h)} ${f1(X(0.9))},${f1(y + 0.32 * h)} L${f1(X(0.9))},${f1(y + 0.4 * h)} Z`, fill: o.art || "#7aa86a" });
          let gd = ""; for (let c = 0; c <= 7; c++) gd += `M${f1(X(0.1 + 0.8 * c / 7))},${f1(y + 0.46 * h)} L${f1(X(0.1 + 0.8 * c / 7))},${f1(y + 0.92 * h)} `; for (let r = 0; r <= 5; r++) gd += `M${f1(X(0.1))},${f1(y + 0.46 * h + (0.46 * h * r) / 5)} L${f1(X(0.9))},${f1(y + 0.46 * h + (0.46 * h * r) / 5)} `;
          list.push({ d: gd, stroke: "#8b8578", sw: 0.6 });
          const mk = o.mark || [3, 2], mc = [X(0.1 + 0.8 * (mk[0] + 0.5) / 7), y + 0.46 * h + 0.46 * h * (mk[1] + 0.5) / 5];
          list.push({ d: circR(mc, Math.max(2.4, 0.05 * h) * Math.abs(sx)), stroke: "#c8322a", sw: 1.2 });
        }
        poolR(E, "pool", E.G, list);
      },
    };
    // OBJ cast_shadow { actor, to?: [dx, dy] (where the head's shadow falls, per unit of the figure's height: [0.1, −0.32] = a long shadow
    //   up-screen, away from the camera; [−0.6, 0.05] = to the left), alpha? (0.34), color? ("#14161a"), from?, until? } — the actor's own
    //   shadow on the ground, from its real joints (it walks with it): "your shadow points north".
    guardR("cast_shadow");
    function shadowDraw(E, o, t, S) {
      const A = S.actors && S.actors[o.actor], cur = A && A.cur, J = A && A.J;
      const vis = cur && J && J.hip && J.knee && !cur.hidden && (o.from == null || t >= o.from) && (o.until == null || t < o.until);
      E.G.setAttribute("opacity", vis ? f3(o.alpha ?? 0.34) : 0); if (!vis) return;
      const hs = A.hsNow || 1, f = cur.face || 1, to = o.to || [0.1, -0.32], col = o.color || "#14161a";
      const P2 = (q) => { const hx = f * q[0] * hs, hh = -q[1] * hs; return [cur.x + hx * 0.35 + to[0] * hh, cur.y + to[1] * hh + hx * 0.08]; };
      const seg = (a, b) => `M${pt(P2(a))} L${pt(P2(b))} `;
      let d = ""; for (const i of [0, 1]) { d += seg(J.hip, J.knee[i]) + seg(J.knee[i], J.foot[i]) + seg(J.sh, J.elbow[i]) + seg(J.elbow[i], J.hand[i]); } d += seg(J.hip, J.neck);
      E.p.setAttribute("d", d); E.p.setAttribute("stroke", col); E.p.setAttribute("stroke-width", f1(Math.max(2, 5.5 * hs)));
      const hc = P2(J.head.c), rx = Math.max(2, 9 * hs * Math.max(0.4, Math.hypot(to[0], to[1]) * 1.2)), ry = Math.max(1.5, 8 * hs * 0.6);
      const an = Math.atan2(to[1], to[0]) / D2R; E.h.setAttribute("d", `M${f1(hc[0] - rx)},${f1(hc[1])} a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0 Z`); E.h.setAttribute("transform", `rotate(${f1(an)},${f1(hc[0])},${f1(hc[1])})`); E.h.setAttribute("fill", col);
    }
    OBJ.cast_shadow = {
      make(g) { const E = { G: el("g", {}, g) }; E.p = pathR(E.G, {}); E.h = el("path", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const A = S.actors && S.actors[o.actor]; hidR(o, "_E39b", on ? E : null);
        if (!on || !A) { E.G.setAttribute("opacity", 0); return; }
        sortR(S, o, posBefore(A, t)[1] - 0.5); // under its actor, by where it walks
      },
    };
    HOOKS.onFrame("e039_cast_shadow", (S, t) => { if (!S || !S.objs) return; for (const ob of S.objs) if (ob.o && ob.o.type === "cast_shadow" && ob.o._E39b) shadowDraw(ob.o._E39b, ob.o, t, S); }, 40);

    // ================================================================ 6. steps + mount
    // step `tie_hands: { target, dur? (2.2) }` — he kneels at the man lying face down (tie_kneel ↔ tie_kneel2: the knot worked), the man's hands
    //   go behind his back (lie_front_tied) and a rope loop shows on the wrists at 60 % (prop wrist_rope); write the tier beside the target.
    // step `boost: { target, dur? (1.1), to?: [x, y] (where the child's foot ends: a rung; default 0.8 m up), climb?: [x, y] (then on up the
    //   ladder: gait climb_back, 0.8 s per metre) }` — the hands cupped at the ladder's foot, the child's foot in them, lifted to the rungs.
    // step `catch_one: { target, drop? (px, 40) }` — the target (a child on the ladder) slips down `drop` px, his free arm shoots up and
    //   grips her wrist (grip hand 1 → her hand 1): she hangs from it (pose hang_grip).
    // step `check_gun: true | { dur? (1.8) }` — a long gun checked by feel: tipped up, the head over the port, `pump`, sighted along, ready.
    // step `hand_over: { to, prop? (the giver's prop), dur? (0.9) }` — arm out (offer), the receiver's hand comes up, the prop changes hands.
    // step `levers: "<crane_levers id>" | { obj, until? }` — seated at the console: both hands on the knobs (they follow the levers).
    // step `takedown: { target, how: "choke" | "haft", turn?: false }` — a LIVING man taken from behind with no blade (motion-26 takedown keeps
    //   the knife version): the sneak, a hand over his mouth, then choke = the arm round his neck, a short struggle, he sags and is lowered (eyes
    //   closed, no blood) · haft = one blow of the weapon's back / haft to the head, he drops. Needs no motion level.
    const objByR = (S, id, type) => { const ob = S.objs.find((x) => x.o.id === id && (!type || x.o.type === type)); return ob ? ob.o : null; };
    function preR(S) {
      for (const ob of S.objs) { const o = ob.o; if (o._s39b !== S) { hidR(o, "_s39b", S); for (const k of ["_lift39b", "_mast39b", "_crush39b", "_tip39b", "_fade39b", "_csg"]) if (o[k] !== undefined) hidR(o, k, undefined); } } // a fresh mount starts clean
      preSF(S);
      for (const A of S.list) {
        const L = A.do || []; if (!L.some((q) => q && (q.tie_hands || q.boost || q.catch_one || q.check_gun || q.hand_over || q.levers || q.fork_lift || q.fork_tilt || (q.takedown && q.takedown.how)))) continue;
        const add = [], keep = [];
        for (const q of L) {
          if (!q || typeof q.t !== "number") { keep.push(q); continue; }
          const T = q.t, B = (k) => S.actors[k];
          if (q.takedown && q.takedown.how && B(q.takedown.target)) { // our version: consumed here, the motion-26 pass never sees it
            const W = q.takedown, Tg = B(W.target), [tx, ty] = posBefore(Tg, T - 0.4), [ax, ay] = posBefore(A, T - 0.4), s = scaleAt(S.plate, ty, tx) * ((A.spec && A.spec.height) || 1);
            let tf = (Tg.do || []).filter((r) => r.face != null && r.t <= T).map((r) => r.face).pop() ?? Tg.face ?? 1; const away = Math.sign(tx - ax) || tf;
            const last = L.filter((r) => r !== q && typeof r.t === "number" && r.t < T - 0.5).reduce((m, r) => Math.max(m, r.t + ((r.go && r.go.dur) || 0)), 0), t0 = Math.max(last, T - 0.4 - 3);
            if (W.turn !== false && tf !== away) { Tg.do = (Tg.do || []).concat([{ t: Math.max(0, t0 - 0.05), face: away }]).sort((a, b) => a.t - b.t); tf = away; }
            const spot = [tx - tf * 19 * s, ty + 0.5]; if (Math.hypot(spot[0] - ax, spot[1] - ay) > 3) add.push({ t: t0, go: { to: spot, dur: Math.max(0.3, T - 0.4 - t0), gait: "sneak", face: tf } }); else add.push({ t: T - 0.42, face: tf });
            const rest = { ...q }; delete rest.takedown; if (Object.keys(rest).length > 1) add.push(rest);
            if (W.how === "choke") {
              add.push({ t: T - 0.35, pose: "stealth_hold", blend: 0.2, grip: { actor: W.target, at: "head", hand: 0 } }, { t: T, pose: "choke_hold", blend: 0.16, grip: null });
              Tg.do = (Tg.do || []).concat([{ t: T + 0.02, pose: "resist", blend: 0.12, tremble: 0.9, expr: "shock" }]).sort((a, b) => a.t - b.t);
              add.push({ t: T + 1.0, strike: { target: W.target, pose: "choke_hold", wind: "choke_hold", weight: "kill", pt: "head", down: "knees", vary: false, finisher: false, recover: "lower_body", hit: { push: 0 }, fx: false } });
            } else {
              add.push({ t: T - 0.35, pose: "stealth_hold", blend: 0.2, grip: { actor: W.target, at: "head", hand: 0 } });
              add.push({ t: T, strike: { target: W.target, pose: "butt_strike", wind: "butt_wind", weight: "kill", pt: "head", down: "crumple", vary: false, finisher: false, grip: null, hit: { push: 2 } } });
            }
            continue;
          }
          if (q.tie_hands && B(q.tie_hands.target)) {
            const W = q.tie_hands, Tg = B(W.target), du = W.dur ?? 2.2;
            for (let k = 0; T + k * 0.36 < T + du; k++) add.push({ t: T + k * 0.36, pose: k % 2 ? "tie_kneel2" : "tie_kneel", blend: k ? 0.16 : 0.35 });
            add.push({ t: T + du, pose: "stand", blend: 0.45 });
            Tg.do = (Tg.do || []).concat([{ t: T + 0.2, pose: "lie_front_tied", blend: 0.6 }, { t: T + du * 0.6, prop: { type: "wrist_rope" } }]).sort((a, b) => a.t - b.t);
          }
          if (q.boost && B(q.boost.target)) {
            const W = q.boost, Tg = B(W.target), du = W.dur ?? 1.1, [tx, ty] = posBefore(Tg, T), ks = scaleAt(S.plate, ty, tx), to = W.to || [tx, ty - pxR(S, tx, ty, 0.8)];
            add.push({ t: T, pose: "boost_low", blend: 0.25 }, { t: T + 0.45 * du, pose: "boost_high", blend: 0.35 }, { t: T + du + 0.2, pose: "stand", blend: 0.45 });
            const tg = [{ t: T + 0.15 * du, pose: "boost_step", blend: 0.22 }, { t: T + 0.45 * du, go: { to, dur: 0.45 * du, gait: "climb_back", offWalk: true } }];
            if (W.climb) tg.push({ t: T + 0.9 * du, go: { to: W.climb, dur: Math.max(0.6, 0.8 * Math.abs(to[1] - W.climb[1]) / Math.max(1, pxR(S, tx, ty, 1))), gait: "climb_back", offWalk: true } });
            void ks; Tg.do = (Tg.do || []).concat(tg).sort((a, b) => a.t - b.t);
          }
          if (q.catch_one && B(q.catch_one.target)) {
            const W = q.catch_one, Tg = B(W.target), [tx, ty] = posBefore(Tg, T), dr = W.drop ?? 40;
            Tg.do = (Tg.do || []).concat([{ t: T - 0.12, go: { to: [tx, ty + dr], dur: 0.16, gait: "climb_back", offWalk: true } }, { t: T - 0.1, pose: "hang_grip", blend: 0.1, expr: "terrified" }]).sort((a, b) => a.t - b.t);
            add.push({ t: T - 0.08, pose: "catch_one_hand", blend: 0.1, grip: { actor: W.target, at: "hand1", hand: 1 } });
          }
          if (q.check_gun) {
            const W = q.check_gun === true ? {} : q.check_gun, du = W.dur ?? 1.8;
            add.push({ t: T, pose: "check_chamber", blend: 0.35 }, { t: T + 0.45 * du, pump: true }, { t: T + 0.7 * du, pose: "aim", blend: 0.3 }, { t: T + du, pose: "ready", blend: 0.35 });
          }
          if (q.hand_over && B(q.hand_over.to)) {
            const W = q.hand_over, Rv = B(W.to), du = W.dur ?? 0.9, pr = W.prop || (L.filter((r) => r.prop !== undefined && r.t <= T).map((r) => r.prop).pop() ?? A.prop);
            add.push({ t: T, pose: "offer", blend: 0.3 }, { t: T + 0.55 * du, prop: null }, { t: T + du, pose: "stand", blend: 0.4 });
            Rv.do = (Rv.do || []).concat([{ t: T + 0.25 * du, pose: "offer", blend: 0.3 }, { t: T + 0.55 * du, prop: pr || null }, { t: T + du + 0.1, pose: "stand", blend: 0.4 }]).sort((a, b) => a.t - b.t);
          }
          if (q.levers) { const W = typeof q.levers === "string" ? { obj: q.levers } : q.levers, lo = objByR(S, W.obj, "crane_levers"); if (lo) { (A._lv39b || hidR(A, "_lv39b", [])).push({ t: T, until: W.until ?? 1e9, o: lo }); add.push({ t: T, pose: "lever_sit", blend: 0.3 }); } }
          if (q.fork_lift || q.fork_tilt) {
            const W = q.fork_lift || q.fork_tilt, vid = W.veh || (typeof A.ride === "string" ? A.ride : null), vo = vid ? objByR(S, vid, "vehicle") : null;
            if (vo && vo.kind === "forklift") {
              if (q.fork_lift) { const keys = vo._lift39b || hidR(vo, "_lift39b", Array.isArray(vo.lift) ? vo.lift.slice() : [[0, typeof vo.lift === "number" ? vo.lift : 0]]); const cur = keyAt(keys, T, 0); keys.push([T, cur], [T + (W.dur ?? 1.2), W.to ?? 1]); keys.sort((a, b) => a[0] - b[0]); }
              if (q.fork_tilt) { const keys = vo._mast39b || hidR(vo, "_mast39b", Array.isArray(vo.mast) ? vo.mast.slice() : [[0, 0]]); const cur = keyAt(keys, T, 0); keys.push([T, cur], [T + (W.dur ?? 0.8), W.deg ?? -8]); keys.sort((a, b) => a[0] - b[0]); }
              (S._fork39b || hidR(S, "_fork39b", [])).push({ t: T, dur: W.dur ?? (q.fork_lift ? 1.2 : 0.8), kind: q.fork_lift ? "lift" : "tilt", veh: vo.id });
            }
          }
          const rest = { ...q }; let mine = false; for (const k of ["tie_hands", "boost", "catch_one", "check_gun", "hand_over", "levers", "fork_lift", "fork_tilt"]) if (rest[k] !== undefined) { delete rest[k]; mine = true; }
          if (!mine) keep.push(q); else if (Object.keys(rest).length > 1) keep.push(rest);
        }
        A.do = keep.concat(add).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
      // car_drop onto a cabin: the cabin's crush at the impact
      for (const ob of S.objs) { const o = ob.o; if (o.type !== "car_drop" || o.drop == null || !o.onto) continue; const cab = objByR(S, o.onto, "site_cabin"); if (!cab || cab.crush != null) continue; const st = cdState(o, S, o.drop + 0.001); if (st.ti != null) hidR(cab, "_crush39b", o.drop + st.ti); }
      // a cabin crushed: a short camera jolt (a big impact)
      for (const ob of S.objs) { const o = ob.o; if (o.type !== "site_cabin" || o.shake === false) continue; const c = scCrushT(o); if (c == null) continue; const st = S.shot.stage || {}; st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; if (!st.fx.shake.some((q) => q[0] === c)) st.fx.shake.push([c, 0.35, typeof o.shake === "number" ? o.shake : 4]); }
    }
    function postR(S) { // crowd waves `crush` (after every mount pre, which may reset the kill cache)
      for (const cw of S.crowds || []) {
        const C = cw.C, waves = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : []; if (!waves.some((w) => w && w.crush)) continue;
        const others = waves.filter((w) => !(w && w.crush)), save = C.kill;
        try { C.kill = others.length ? others : null; hidR(C, "_kills", null); const out = (C.kill ? crowdKills(C, cw.m) : new Array(cw.m.length).fill(null)).slice(); for (const W of waves) if (W && W.crush) crushKills(S, C, cw.m, W, out); C.kill = save; hidR(C, "_kills", out); }
        catch (e) { C.kill = save; }
      }
    }
    HOOKS.onMount("e039_scrapyard", { pre: (S) => { try { preR(S); } catch (e) { /* a broken opt-in field must not stop the shot */ } }, post: (S) => { try { postR(S); } catch (e) { /* */ } } });
    // hands on the crane levers; cage riders swing with the cage
    HOOKS.onJoints("e039_levers_cage", (A, st, t, depth, J) => {
      if (!A || !st || !J || !J.sh) return J; const S = CUR; if (!S) return J;
      if (!A._cg39b) { let cg = null; for (const ob of S.objs) if (ob.o.type === "cage" && Array.isArray(ob.o.riders) && ob.o.riders.includes(A.key)) cg = ob.o; hidR(A, "_cg39b", cg || false); }
      if (A._cg39b && !st._cgdx39b) { const G = cgGeo(A._cg39b, S, t); st.x += G.floor[0] - G.floor0[0]; st.y += G.floor[1] - G.floor0[1]; st._cgdx39b = true; }
      if (A._lv39b && (!J.view || J.view === "side")) for (const w of A._lv39b) {
        if (t < w.t + 0.2 || t > w.until) continue;
        const hs = (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1), f = st.face || 1, loc = (p) => [(p[0] - st.x) / (hs * f), (p[1] - st.y) / hs];
        const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
        [0, 1].forEach((i) => { const G0 = loc(clKnob(w.o, f > 0 ? i : 1 - i, t, S).knob), d = [G0[0] - J.sh[0], G0[1] - J.sh[1]], Lr = Math.hypot(d[0], d[1]) || 1, kk = Math.min(1, (H.L.upper + H.L.lower - 0.6) / Lr), [e, h] = H.ik(J.sh, [J.sh[0] + d[0] * kk, J.sh[1] + d[1] * kk], H.L.upper, H.L.lower, "down"); out.elbow[i] = e; out.hand[i] = h; });
        return out;
      }
      return J;
    });

    // ================================================================ 7. foley events (read by pipeline/h2/foley.mjs)
    function eventsR(S) {
      const ev = [], dur = S.shotDur || 10;
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o) continue;
        if (o.type === "car_stack") { const t0 = csT0(o), tl = csLand(o), x = ((o.from || [960])[0] + (o.to || [960])[0]) / 2; if (t0 != null) { ev.push({ T: t0, g: "stack-groan", why: "the stack of cars groans and starts to lean", key: "csg" + (o.id || x), x, vol: 0.9 }); ev.push({ T: tl, g: "stack-crash", why: "a stack of crushed cars crashes down into the lane", key: "csc" + (o.id || x), x, vol: 1 }); ev.push({ T: tl + 0.15, g: "dust-rumble", why: "steel settling, dust rolling off the heap", key: "csd" + (o.id || x), x, vol: 0.6 }); } }
        if (o.type === "site_cabin") { const c = scCrushT(o); if (c != null) ev.push({ T: c, g: "cabin-crash", why: "the site cabin folds flat under the dropped car", key: "scc" + (o.id || ""), x: o.x, vol: 1 }); }
        if (o.type === "car_drop" && o.drop != null) ev.push({ T: o.drop, g: "chain-release", why: "the crane lets the car go: chains rattle free", key: "cdr" + (o.id || ""), vol: 0.9 });
        if (o.type === "car_drop" && o.drop != null && (o.view === "top" || !o.onto)) { const tl = o.view === "top" ? cdTop(o, o.drop).tl : (() => { const st = cdState(o, S, o.drop + 0.001); return st.ti != null ? o.drop + st.ti : null; })(); if (tl != null) ev.push({ T: tl, g: "cabin-crash", why: "the dropped car lands: steel on steel, far below", key: "cdl" + (o.id || ""), vol: o.view === "top" ? 0.7 : 1 }); }
        if (o.type === "crane_levers") for (const key of ["l", "r"]) { const K = o[key]; if (Array.isArray(K)) for (let i = 1; i < K.length; i++) if (Math.abs(K[i][1] - K[i - 1][1]) > 0.3) ev.push({ T: K[i - 1][0], g: "crane-slew", why: "the crane's motors whine as the jib swings", key: "cls" + key + i, x: o.x, vol: 0.7 }); }
        if (o.type === "cage") { for (const w of Array.isArray(o.rattle) ? o.rattle : []) { const [a, b] = Array.isArray(w) ? w : [w, w + 0.8]; for (let T = a; T < Math.min(b, dur); T += 0.9) ev.push({ T, g: "chain-rattle", why: "the crew rattle the cage on its chain", key: "cgr" + T.toFixed(2), x: (o.hang || [960])[0], vol: 0.9 }); } const op = Array.isArray(o.open) ? (o.open.find(([, v]) => v > 0.05) || null) : null; if (op) ev.push({ T: Math.max(0, op[0] - 0.05), g: "gate-roll", why: "the cage door swings open", key: "cgo", x: (o.hang || [960])[0], vol: 0.6 }); }
        if (o.type === "rung_snap" && o.at != null) ev.push({ T: o.at, g: "rung-snap", why: "a ladder rung snaps", key: "rs" + o.at, x: o.x, vol: 1 });
        if (o.type === "wall_calendar" && o.turn != null) ev.push({ T: o.turn, g: "paper-flip", why: "the calendar turned to the wall", key: "wc", x: o.x, vol: 0.5 });
        if (o.type === "tin_fire" && o.boil != null) ev.push({ T: o.boil, g: "water-boil", why: "the tin of water comes to the boil", key: "tfb", x: o.x, vol: 0.5 });
      }
      for (const f of S._fork39b || []) { ev.push({ T: f.t, g: "forklift-hydraulic", why: f.kind === "lift" ? "the forks whine up on the hydraulics" : "the mast tilts on its rams", key: "fk" + f.t, vol: 0.9 }); }
      for (const ob of S.objs || []) { const o = ob.o; if (o && o.type === "vehicle" && o.kind === "forklift" && (o.run === true || Array.isArray(o.run))) { const a = Array.isArray(o.run) ? o.run[0][0] : 0; ev.push({ T: a, g: "forklift-engine", why: "the old forklift's diesel running", key: "fke" + (o.id || ""), x: o.x, vol: 0.7 }); } }
      for (const A of S.list) for (const q of A.do || []) {
        if (typeof q.t !== "number") continue;
        if (q.pose === "tie_kneel" && !(A.do || []).some((r) => r.pose === "tie_kneel" && r.t < q.t)) ev.push({ T: q.t + 0.3, g: "rope-tie", why: `${A.key} ties the man's hands`, key: A.key + "tie" + q.t, actor: A.key, vol: 0.6 });
        if (q.pose === "boost_high") ev.push({ T: q.t, g: "boost-grunt", why: `${A.key} boosts a child up to the rungs`, key: A.key + "bst" + q.t, actor: A.key, vol: 0.5 });
      }
      return ev.filter((e) => Number.isFinite(e.T));
    }
    H2Stage.E039B = { events: eventsR, stackTheta: csTheta, stackLand: csLand, cabinCrush: scCrushT, carDrop: cdState };
  }
  // ---- H2-E039 engine pass B END
