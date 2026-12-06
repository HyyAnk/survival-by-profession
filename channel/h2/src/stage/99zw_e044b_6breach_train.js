  // ================================================================ H2-E044 ENGINE PASS B · 6 · DAY 27 1956 BRICK INFILL BREACH (`brick_breach`)
  // & DAY 0 ARRIVING 17:46 CODE METRO (`train` `headsign: "NOT IN SERVICE"` + `driver` cab silhouette)
  // (stage, 2026-12-06, no motion level). Guide: pipeline/h2/guide/set-pieces.md & trains.md "H2-E044 pass B".
  // Strictly OPT-IN: `OBJ.brick_breach` is a new object type; `OBJ.train` without `headsign`/`driver` renders byte-identically.
  {
    const E44 = (window.H2Stage && window.H2Stage.E044B) || {};
    if (window.H2Stage) window.H2Stage.E044B = E44;
    const b1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const b2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const b3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const bP = (p) => `${b1(p[0])},${b1(p[1])}`;
    const polyB = (pts) => "M" + pts.map(bP).join(" L") + " Z";
    const smB = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

    // ================================================================ 1. OBJ `brick_breach` — 1956 Single-Brick Infill under Intact Arch
    // { type: "brick_breach", id?, quad: [tl, tr, br, bl] (the chalked rectangular breach inside the intact arch on `north_tube_west_intact`),
    //   hits?: [t, ...] (pickaxe blows -> mortar dust puffs + stepped mortar cracks),
    //   firstBrick?: t (sh_s4_067: ONE brick falls through into the dark store, leaving a dark brick-sized hole!),
    //   openAt?: t (sh_s4_068: a dozen bricks tumble inward/downward opening the ragged doorway while the arch above stays untouched!),
    //   holePlate?: "<twin>" (e.g. "north_tube_west_hole" revealed inside the ragged opening!),
    //   rubble?: true, brickColor?: "#8f3f31", z? }
    function bbQuad(o) {
      if (Array.isArray(o.quad) && o.quad.length === 4) return o.quad.map((p) => [+p[0] || 0, +p[1] || 0]);
      const b = o.box || [560, 340, 820, 820];
      return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]];
    }
    const bbMap = (Q, u, v) => {
      const top = [lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)];
      const bot = [lerp(Q[3][0], Q[2][0], u), lerp(Q[3][1], Q[2][1], u)];
      return [lerp(top[0], bot[0], v), lerp(top[1], bot[1], v)];
    };

    // Stepped jagged masonry hole polygon inside `quad` (leaves curved arch above `quad[0]..quad[1]` 100% untouched!)
    function raggedHolePoly(Q) {
      const uv = [
        [0.14, 0.05], [0.34, 0.02], [0.68, 0.03], [0.88, 0.07],
        [0.94, 0.22], [0.89, 0.38], [0.96, 0.56], [0.91, 0.76], [0.95, 0.99],
        [0.05, 0.99], [0.09, 0.78], [0.04, 0.58], [0.11, 0.40], [0.06, 0.20],
      ];
      return uv.map(([u, v]) => bbMap(Q, u, v));
    }

    OBJ.brick_breach = {
      make(g, o, id) {
        const S = o._stage, uid = String(id || "bb").replace(/[^a-zA-Z0-9_-]/g, "") + "bb44";
        const Q = bbQuad(o), r = rng(hash("bb44" + uid + (o.seed ?? 0)));
        const bCol = o.brickColor || "#8f3f31", bDark = "#662a20", mCol = o.mortarColor || "#bfb6a6";
        const E = { G: el("g", {}, g), uid, Q, bricks: [], hitPuffs: [], openPuffs: [] };
        const defs = el("defs", {}, E.G);

        const holePts = raggedHolePoly(Q);
        const cpHole = el("clipPath", { id: uid + "hc" }, defs);
        el("path", { d: polyB(holePts) }, cpHole);

        // Full breach opening: either reveals `holePlate` (`north_tube_west_hole`) or draws deep dark store void, always framed by stepped broken brick jambs!
        E.openG = el("g", { opacity: 0 }, E.G);
        if (o.holePlate && S) {
          const pg = el("g", { "clip-path": `url(#${uid}hc)` }, E.openG);
          plateImage(S, pg, {}, o.holePlate);
        } else {
          el("path", { d: polyB(holePts), fill: "#0c0f14", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.openG);
        }
        // Stepped broken brick courses along left & right jambs of the hole so the breach edge always reads as broken masonry
        {
          let jambD = "";
          for (let k = 0; k < 10; k++) {
            const v0 = 0.08 + k * 0.088, v1 = v0 + 0.055;
            const pL0 = bbMap(Q, 0.02, v0), pL1 = bbMap(Q, 0.12 + (k % 2) * 0.04, v1);
            const pR0 = bbMap(Q, 0.88 - (k % 2) * 0.04, v0), pR1 = bbMap(Q, 0.98, v1);
            jambD += `M${b1(pL0[0])},${b1(pL0[1])} L${b1(pL1[0])},${b1(pL0[1])} L${b1(pL1[0])},${b1(pL1[1])} L${b1(pL0[0])},${b1(pL1[1])} Z `;
            jambD += `M${b1(pR0[0])},${b1(pR0[1])} L${b1(pR1[0])},${b1(pR0[1])} L${b1(pR1[0])},${b1(pR1[1])} L${b1(pR0[0])},${b1(pR1[1])} Z `;
          }
          el("path", { d: jambD, fill: bCol, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.openG);
        }
        el("path", { d: polyB(holePts), fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.openG);

        // Stepped mortar cracks growing with pickaxe `hits`
        E.cracks = el("path", { fill: "none", stroke: "#1c1816", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G);
        // Single-brick dark hole (`firstBrick` on sh_s4_067!) + that 1 brick tumbling inward
        const fbQ = [bbMap(Q, 0.41, 0.38), bbMap(Q, 0.59, 0.38), bbMap(Q, 0.59, 0.45), bbMap(Q, 0.41, 0.45)];
        E.oneHole = el("path", { d: polyB(fbQ), fill: "#0a0d12", stroke: INK, "stroke-width": 2.0, opacity: 0 }, E.G);
        E.oneBrick = el("path", { fill: bCol, stroke: INK, "stroke-width": 1.6, opacity: 0 }, E.G);

        // 14 tumbling red bricks at `openAt` -> settling into floor rubble heap (`rubble !== false`)
        const bw0 = Math.max(14, Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) * 0.14);
        const bh0 = Math.max(7, bw0 * 0.46);
        for (let i = 0; i < 14; i++) {
          const u0 = 0.16 + 0.68 * ((i * 0.37 + r() * 0.2) % 1);
          const v0 = 0.12 + 0.72 * Math.floor(i / 3) / 4.5 + (r() - 0.5) * 0.08;
          const p0 = bbMap(Q, u0, clamp(v0, 0.08, 0.88));
          const floorPt = bbMap(Q, clamp(u0 + (r() - 0.5) * 0.65, -0.1, 1.1), 0.98 + 0.06 * r());
          E.bricks.push({
            p0,
            floorPt,
            dly: (i * 0.025) + r() * 0.09,
            vx: (floorPt[0] - p0[0]) * 1.35,
            vy: -45 - 85 * r(),
            rot0: (r() - 0.5) * 18,
            spin: (r() - 0.5) * 440,
            inward: i % 3 === 0, // 1 in 3 tumbles away into the dark store (shrinks & fades inside hole)
            bw: bw0 * (0.85 + 0.28 * r()),
            bh: bh0 * (0.85 + 0.28 * r()),
            e: el("path", { fill: i % 2 ? bCol : bDark, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, E.G),
          });
        }

        E.hitPuffs = Array.from({ length: 6 }, () => ({ dx: (r() - 0.5) * 55, dy: (r() - 0.5) * 45, r0: 10 + 14 * r(), e: el("circle", { fill: mCol, opacity: 0 }, E.G) }));
        E.openPuffs = Array.from({ length: 12 }, (_, i) => ({ u: i / 11, dx: (r() - 0.5) * 110, dy: -20 - 80 * r(), r0: 18 + 26 * r(), e: el("circle", { fill: i % 2 ? mCol : "#9e8e80", opacity: 0 }, E.G) }));
        return E;
      },
      draw(E, o, t, on, S) {
        if (o.layer === "actors" && S && S.actL && E.G.parentNode !== S.actL) { o.sortable = true; S.actL.appendChild(E.G); }
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const Q = E.Q;
        o._z = o.z ?? Math.max(Q[2][1], Q[3][1]) - 2;

        const hits = (o.hits || []).filter((th) => t >= th);
        const tFirst = o.firstBrick, tOpen = o.openAt;
        const isOpen = tOpen != null && t >= tOpen;
        const hasFirst = !isOpen && tFirst != null && t >= tFirst;

        // Progressive mortar cracks before full breach
        if (!isOpen && (hits.length > 0 || hasFirst)) {
          const nC = Math.min(4, hits.length + (hasFirst ? 2 : 0));
          let cd = "";
          const paths = [
            [[0.40, 0.38], [0.40, 0.30], [0.52, 0.30], [0.52, 0.22]],
            [[0.59, 0.42], [0.68, 0.42], [0.68, 0.52], [0.78, 0.52]],
            [[0.41, 0.45], [0.30, 0.45], [0.30, 0.60], [0.22, 0.60]],
            [[0.50, 0.45], [0.50, 0.58], [0.62, 0.58], [0.62, 0.74]],
          ];
          for (let i = 0; i < nC; i++) cd += "M" + paths[i].map(([u, v]) => bP(bbMap(Q, u, v))).join(" L") + " ";
          E.cracks.setAttribute("d", cd);
          E.cracks.setAttribute("opacity", 0.9);
        } else E.cracks.setAttribute("opacity", 0);

        // Pickaxe blow mortar puffs (`hits`)
        const lastHit = hits.length ? hits[hits.length - 1] : null;
        E.hitPuffs.forEach((pf, idx) => {
          const dt = lastHit != null ? t - lastHit : -1;
          if (dt < 0 || dt > 0.55) { pf.e.setAttribute("opacity", 0); return; }
          const c = bbMap(Q, 0.5, 0.42), u = dt / 0.55;
          pf.e.setAttribute("cx", b1(c[0] + pf.dx * Math.sqrt(u) + (idx - 2.5) * 6));
          pf.e.setAttribute("cy", b1(c[1] + pf.dy * u - 10 * u));
          pf.e.setAttribute("r", b1(pf.r0 * (0.4 + 0.85 * Math.sqrt(u))));
          pf.e.setAttribute("opacity", b3(0.76 * (1 - u)));
        });

        // `firstBrick` (1 brick knocked through into the dark store!)
        E.oneHole.setAttribute("opacity", hasFirst ? 1 : 0);
        if (hasFirst) {
          const dt1 = t - tFirst;
          if (dt1 < 0.65) {
            const p0 = bbMap(Q, 0.5, 0.415), sc1 = Math.max(0.25, 1 - dt1 * 1.15);
            const bx = p0[0] + 14 * dt1, by = p0[1] + 25 * dt1 + 0.5 * 620 * dt1 * dt1;
            const hw = 16 * sc1, hh = 8 * sc1, a = dt1 * 4.2, ca = Math.cos(a), sa = Math.sin(a);
            const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([qx, qy]) => [bx + qx * ca - qy * sa, by + qx * sa + qy * ca]);
            E.oneBrick.setAttribute("d", polyB(pts));
            E.oneBrick.setAttribute("opacity", b3(1 - smB((dt1 - 0.3) / 0.35)));
          } else E.oneBrick.setAttribute("opacity", 0);
        } else E.oneBrick.setAttribute("opacity", 0);

        // `openAt`: dozen bricks tumble down/inward revealing `north_tube_west_hole` under the intact arch!
        E.openG.setAttribute("opacity", isOpen ? 1 : 0);
        E.bricks.forEach((bk) => {
          if (!isOpen) { bk.e.setAttribute("opacity", 0); return; }
          const dt = t - tOpen - bk.dly;
          if (dt < 0) { bk.e.setAttribute("opacity", 0); return; }
          const tFall = 0.52, u = clamp(dt / tFall, 0, 1);
          const x = lerp(bk.p0[0], bk.floorPt[0], u), y = u >= 1 ? bk.floorPt[1] : bk.p0[1] + bk.vy * dt + (bk.floorPt[1] - bk.p0[1] - bk.vy * tFall) * u * u;
          const sc = bk.inward ? lerp(1, 0.45, u) : 1;
          if (bk.inward && dt > tFall) { bk.e.setAttribute("opacity", 0); return; }
          if (!bk.inward && o.rubble === false && dt > tFall + 0.15) { bk.e.setAttribute("opacity", 0); return; }
          const ang = (bk.rot0 + bk.spin * Math.min(dt, tFall)) * D2R, ca = Math.cos(ang), sa = Math.sin(ang);
          const hw = bk.bw * 0.5 * sc, hh = bk.bh * 0.5 * sc;
          const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([qx, qy]) => [x + qx * ca - qy * sa, y + qx * sa + qy * ca]);
          bk.e.setAttribute("d", polyB(pts));
          bk.e.setAttribute("opacity", bk.inward ? b3(1 - u * 0.85) : 1);
        });

        E.openPuffs.forEach((pf) => {
          if (!isOpen) { pf.e.setAttribute("opacity", 0); return; }
          const dt = t - tOpen;
          if (dt < 0 || dt > 1.45) { pf.e.setAttribute("opacity", 0); return; }
          const u = dt / 1.45, p0 = bbMap(Q, 0.2 + 0.6 * pf.u, 0.72);
          pf.e.setAttribute("cx", b1(p0[0] + pf.dx * Math.sqrt(u)));
          pf.e.setAttribute("cy", b1(p0[1] + pf.dy * u));
          pf.e.setAttribute("r", b1(pf.r0 * (0.45 + 1.05 * Math.sqrt(u))));
          pf.e.setAttribute("opacity", b3(0.74 * (1 - u)));
        });
      },
      point(E, o) {
        return bbMap(bbQuad(o), 0.5, 0.55);
      },
    };

    // ================================================================ 2. `OBJ.train` opt-in `headsign` ("NOT IN SERVICE") & `driver` silhouette
    // `headsign?: string` (glowing amber LED destination box on cab front & side frieze, auto counter-flipped when `face < 0` so text NEVER mirrors!)
    // `driver?: true | { pose?: "controls" | "slump", claw?: bool }` (belted dead cab driver behind cab window on Day 0 arriving 17:46!)
    if (OBJ.train && !OBJ.train._e44bTrain) {
      const baseTr = OBJ.train;
      OBJ.train = {
        ...baseTr,
        make(svg, o, id) {
          const T = baseTr.make(svg, o, id);
          if (!(o && (o.headsign || o.driver)) || !T || !T.body) return T;
          const uid = (T.uid || String(id || "tr").replace(/[^a-zA-Z0-9_-]/g, "")) + "e44";
          const defs = T.g ? (T.g.querySelector("defs") || el("defs", {}, T.g)) : el("defs", {}, svg);

          // Helper to attach front-face LED headsign + windscreen driver silhouette
          const attachFront = (parent, tag) => {
            const fg = el("g", {}, parent);
            if (o.driver) {
              const cpW = el("clipPath", { id: uid + "fdr" + tag }, defs);
              el("path", { d: "M-62,-196 L-5,-198 L-5,-146 L-64,-143 Z M5,-198 L62,-196 L64,-143 L5,-146 Z" }, cpW);
              const dg = el("g", { "clip-path": `url(#${uid}fdr${tag})` }, fg);
              // Driver seated on cab seat behind windscreen (`x = -32`), diagonal belt across chest
              el("path", { d: "M-46,-142 L-44,-166 Q-32,-173 -20,-166 L-18,-142 Z", fill: "#232830", stroke: INK, "stroke-width": 2.0 }, dg);
              el("path", { d: "M-44,-166 L-20,-144", stroke: "#111317", "stroke-width": 3.4 }, dg); // diagonal cab belt
              el("circle", { cx: -32, cy: -178, r: 9.5, fill: "#9fb09c", stroke: INK, "stroke-width": 2.0 }, dg);
              el("circle", { cx: -35, cy: -179.5, r: 1.8, fill: "#f4f6f2" }, dg);
              el("circle", { cx: -29, cy: -179.5, r: 1.8, fill: "#f4f6f2" }, dg);
            }
            if (o.headsign) {
              const hsG = el("g", {}, fg);
              el("rect", { x: -50, y: -211, width: 100, height: 14, rx: 2.5, fill: "#0e1115", stroke: INK, "stroke-width": 2.0 }, hsG);
              const tx = el("text", { x: 0, y: -201.2, "text-anchor": "middle", "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": 9.2, fill: "#ffb636", "letter-spacing": 0.4 }, hsG);
              tx.textContent = String(o.headsign);
            }
            return fg;
          };

          if (T.front) {
            T._e44Front = attachFront(T.body, "m");
            return T;
          }

          // Side-view arriving metro (`line1_bench_lit` with `face: -1` or `1`):
          //  (a) `driver` seated behind the front cab side window (`[-122, -178] .. [-58, -124]`), upright in diagonal seatbelt!
          if (o.driver) {
            const cpCab = el("clipPath", { id: uid + "sdr" }, defs);
            el("path", { d: "M-122,-178 L-58,-178 L-58,-124 L-122,-124 Z" }, cpCab);
            const dg = el("g", { "clip-path": `url(#${uid}sdr)` }, T.body);
            // Dark cab interior backdrop + control console at nose (`x = -62`)
            el("rect", { x: -124, y: -180, width: 68, height: 58, fill: "#131920" }, dg);
            el("path", { d: "M-58,-124 L-72,-124 L-68,-144 L-58,-148 Z", fill: "#282e36", stroke: INK, "stroke-width": 1.6 }, dg);
            // High-back driver seat + Leon Varga's torso + diagonal seatbelt holding him upright + grey-green zombie head & clawing arm!
            el("path", { d: "M-114,-124 L-108,-166 L-101,-166 L-104,-124 Z", fill: "#2c323b", stroke: INK, "stroke-width": 1.6 }, dg);
            const slump = typeof o.driver === "object" && o.driver.pose === "slump" ? 5 : 0;
            el("path", { d: `M-104,-124 L${b1(-98 + slump)},-152 Q${b1(-91 + slump)},-156 ${b1(-85 + slump)},-150 L-86,-124 Z`, fill: "#2b3542", stroke: INK, "stroke-width": 2.0 }, dg);
            el("path", { d: `M-105,-154 L-85,-128`, stroke: "#101215", "stroke-width": 3.4, "stroke-linecap": "round" }, dg); // seatbelt!
            T._e44DrvArm = el("path", { fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round" }, dg);
            el("circle", { cx: -90 + slump, cy: -161 + slump * 0.4, r: 9.5, fill: "#a6b5a0", stroke: INK, "stroke-width": 2.1 }, dg);
            el("circle", { cx: -86 + slump, cy: -162.5 + slump * 0.4, r: 1.9, fill: "#f4f6f2" }, dg);
            el("circle", { cx: -84.5 + slump, cy: -156.5 + slump * 0.4, r: 1.6, fill: "#5a1a1a" }, dg);
            // Subtle cab window reflection over driver so he clearly sits INSIDE behind the glass
            el("path", { d: "M-114,-128 L-96,-174 L-88,-174 L-106,-128 Z", fill: "#ffffff", opacity: 0.12 }, dg);
          }

          //  (b) `headsign`: glowing amber LED destination box on side frieze (`cx = -255, cy = -187`) + nose brow indicator!
          if (o.headsign) {
            // Angled glowing amber nose-brow LED strip visible in side profile
            el("path", { d: "M-38,-202 L-14,-192 L-16,-184 L-40,-194 Z", fill: "#111418", stroke: INK, "stroke-width": 1.8 }, T.body);
            el("path", { d: "M-35,-198 L-17,-190", stroke: "#ffb636", "stroke-width": 3.0, "stroke-linecap": "round" }, T.body);
            // Side destination LED board (counter-scaled around `cx = -255` when `face < 0` so text NEVER mirrors!)
            const cx = -258, cy = -186;
            const sg = el("g", { transform: `translate(${cx},${cy})` }, T.body);
            el("rect", { x: -88, y: -11.5, width: 176, height: 23, rx: 3, fill: "#0e1115", stroke: INK, "stroke-width": 2.2 }, sg);
            const tx = el("text", { x: 0, y: 4.8, "text-anchor": "middle", "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": 13.8, fill: "#ffb636", "letter-spacing": 0.5 }, sg);
            tx.textContent = String(o.headsign);
            T._e44Sign = { sg, cx, cy };
          }
          if (T.faceG) attachFront(T.faceG, "p");
          return T;
        },
        draw(T, o, t, on, S) {
          baseTr.draw(T, o, t, on, S);
          if (!on || !T) return;
          if (T._e44Sign) {
            const f = o.face || 1;
            T._e44Sign.sg.setAttribute("transform", `translate(${T._e44Sign.cx},${T._e44Sign.cy}) scale(${f < 0 ? -1 : 1},1)`);
          }
          if (T._e44DrvArm) {
            const claw = !(typeof o.driver === "object" && o.driver.claw === false);
            const sw = claw ? Math.sin(t * 5.4) * 3.5 : 0;
            T._e44DrvArm.setAttribute("d", `M-90,-147 L-76,${b1(-146 + sw * 0.5)} L-64,${b1(-149 - sw)}`);
          }
        },
        _e44bTrain: true,
      };
    }

    E44.breach = { bbQuad, raggedHolePoly };
  }
