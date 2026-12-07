  // ================================================================ H2-E046 ENGINE PASS · RIOT POLICE & CANAL LOCK RIG ITEMS (2026-12-07, opt-in)
  // Guide: pipeline/h2/guide/e046-pass.md.
  // Strictly 100% OPT-IN: shots & cast without these new props/options/poses render byte-identically.
  //   1. PROP `riot_shield` opt-in `scorch?: true | "#hex"` (diagonal petrol-bomb scorch across the shield face)
  //      and `crack?: true | number | [t0, t1]` (rim-to-rim jagged crack across the scorch, static or timed propagation).
  //   2. PROP `windlass` `{ color?, sleeve?, lying? }` — L-shaped canal lock crank iron (wooden handle sleeve, 90° forged throw, square spindle socket).
  //   3. PROP `evidence_bag` opt-in `inside?: "machete" | "knife" | "pistol" | ...`, `tag?: "#c8322a" | true` (unchanged when omitted).
  //   4. POSES / CYCLES: `lock_sit` (astride a canal lock balance beam), `crank_paddle` (pose + two-hand cranking cycle).
  {
    const n46 = (v) => (Math.round(v * 100) / 100).toString();
    const ink46 = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const ln46 = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    let uid46 = 0;

    // ---------------------------------------------------------------- 1. riot_shield { scorch, crack }
    if (PROPS.riot_shield) {
      const rsPrev = PROPS.riot_shield;
      PROPS.riot_shield = (g, o) => {
        if (!o || (o.scorch == null && o.crack == null)) return rsPrev(g, o);
        const oBase = { ...o };
        delete oBase.scorch;
        delete oBase.crack;
        rsPrev(g, oBase);

        if (o.lying) {
          if (o.scorch) {
            const scCol = typeof o.scorch === "string" ? o.scorch : (o.scorch && o.scorch.color) || "#16181b";
            ln46(g, "M-16,-2.1 L10,-2.3", scCol, 2.2, { opacity: 0.72 });
          }
          if (o.crack) {
            ln46(g, "M-2,-2.6 L1,-0.2", INK, 0.9);
            ln46(g, "M-1.5,-2.6 L1.4,-0.2", "#eef6fa", 0.45, { opacity: 0.85 });
          }
          return;
        }

        // Clip scorch soot & cracks strictly to the upright shield face (`M-1,-36 L13,-34 L13,24 L-1,27 Z`)
        const cid = `e46rs_${++uid46}`;
        const defs = el("defs", {}, g);
        const cp = el("clipPath", { id: cid }, defs);
        el("path", { d: "M-0.4,-35.2 L12.4,-33.4 L12.4,23.4 L-0.4,26.2 Z" }, cp);
        const ov = el("g", { "clip-path": `url(#${cid})` }, g);

        if (o.scorch) {
          const scCol = typeof o.scorch === "string" ? o.scorch : (o.scorch && o.scorch.color) || "#16181b";
          // Warm amber heat-char edge + dense diagonal petrol-bomb soot smudge from upper-left toward lower-right rim
          el("path", {
            d: "M-1.5,-30 C2,-31 7,-27 11,-21 C14,-16 14,-8 12,-3 C9,0 4,-2 1,-6 C-2,-11 -2.5,-22 -1.5,-30 Z",
            fill: "#4a3018",
            "fill-opacity": 0.3,
          }, ov);
          el("path", {
            d: "M-1,-28 C2.5,-29 6.5,-24 9.5,-19 C12.5,-14 13.5,-8.5 12,-5.5 C10,-3 5,-5 2,-9.5 C-0.5,-13.5 -1.8,-21 -1,-28 Z",
            fill: scCol,
            "fill-opacity": 0.78,
          }, ov);
          // Secondary soot streaks & feathered char tongues
          el("path", {
            d: "M0.5,-25 C3.5,-24 7,-19 10.5,-13 C11.5,-11 10.2,-9 7.5,-11.5 C4.5,-14.5 1.5,-19 0.5,-25 Z",
            fill: "#0b0c0e",
            "fill-opacity": 0.55,
          }, ov);
          ln46(ov, "M0.5,-28 C3,-29.5 6,-26.5 8,-23.5 M6,-8 C8,-5.5 11,-5 12.2,-7", scCol, 1.1, { opacity: 0.6 });
        }

        if (o.crack) {
          const crG = el("g", {}, ov);
          // Main rim-to-rim jagged crack across the scorched zone + secondary fracture branches + bright edge glint
          const mainD = "M-1,-18 L2.6,-16.2 L4.9,-13.4 L7.8,-14.1 L10.2,-10.6 L13,-9.2";
          const br1D = "M4.9,-13.4 L2.4,-8.6 L0.4,-4.2 L-0.8,-2";
          const br2D = "M7.8,-14.1 L10.4,-19.2 L12.2,-23.4";
          const glintD = "M-0.6,-17.4 L2.8,-15.6 L5.1,-12.8 L8,-13.5 L10.4,-10 L12.8,-8.7";

          const pGlint = ln46(crG, glintD, "#f2f9fc", 0.65, { opacity: 0.9 });
          const pMain = ln46(crG, mainD, INK, 1.35);
          const pBr1 = ln46(crG, br1D, INK, 0.85);
          const pBr2 = ln46(crG, br2D, INK, 0.75);
          const flash = el("circle", { cx: 5.2, cy: -13.4, r: 2.2, fill: "#ffffff", opacity: 0 }, crG);

          if (o.crack !== true) {
            const t0 = Array.isArray(o.crack) ? +o.crack[0] : +o.crack;
            const t1 = Array.isArray(o.crack) && o.crack[1] != null ? +o.crack[1] : t0 + 0.18;
            const dur = Math.max(0.02, t1 - t0);
            const setCr = (t) => {
              if (!Number.isFinite(t0) || t < t0) {
                crG.setAttribute("opacity", 0);
                return;
              }
              const u = clamp01((t - t0) / dur);
              crG.setAttribute("opacity", 1);
              pMain.setAttribute("stroke-dasharray", "28");
              pMain.setAttribute("stroke-dashoffset", n46(28 * (1 - u)));
              pGlint.setAttribute("stroke-dasharray", "28");
              pGlint.setAttribute("stroke-dashoffset", n46(28 * (1 - u)));
              const bu = clamp01((u - 0.35) / 0.65);
              pBr1.setAttribute("opacity", n46(bu));
              pBr2.setAttribute("opacity", n46(bu));
              const ft = t - t0;
              flash.setAttribute("opacity", ft >= 0 && ft < 0.14 ? n46(0.95 * (1 - ft / 0.14)) : 0);
            };
            const prevTick = g.__tick;
            g.__tick = (t, amp) => {
              if (prevTick) prevTick(t, amp);
              setCr(t || 0);
            };
            g.__tickFree = true;
            setCr(0);
          }
        }
      };
    }

    // ---------------------------------------------------------------- 2. PROP windlass (L-shaped canal lock crank iron)
    if (PROPS.windlass) throw new Error("H2 rig: E046 prop name taken: windlass");
    PROPS.windlass = (g, o) => {
      o = o || {};
      const metal = o.color || "#4b525a";
      const sleeve = o.sleeve || "#9a6a3c";
      const G = o.lying ? el("g", { transform: "translate(-9,-2) rotate(-90)" }, g) : g;
      // Forged L-crank arm along +y and perpendicular square socket arm along +x
      ln46(G, "M0,2 L0,13.5 L8.5,13.5", INK, 3.3);
      ln46(G, "M0,2 L0,13.5 L8.5,13.5", metal, 1.8);
      ln46(G, "M-0.4,3.5 L-0.4,12.8 L7.5,12.8", "#8f98a2", 0.55, { opacity: 0.75 });
      // Tapered square lock-spindle socket cup at the tip
      ink46(G, "M7.8,11.6 L11.4,11.1 L11.4,15.9 L7.8,15.4 Z", "#383d43", 0.85);
      ln46(G, "M11.2,12.1 L11.2,14.9", "#101214", 0.7);
      // Spinning wooden hand grip sleeve centred at the fist origin (0, 0)
      ink46(G, "M-1.7,-3.6 L1.7,-3.6 L1.7,3.4 L-1.7,3.4 Z", sleeve, 0.8);
      ln46(G, "M-0.5,-2.6 L-0.5,2.4", "#c99762", 0.45, { opacity: 0.8 });
    };

    // ---------------------------------------------------------------- 3. PROP evidence_bag { inside, tag }
    if (PROPS.evidence_bag) {
      const ebPrev = PROPS.evidence_bag;
      PROPS.evidence_bag = (g, o) => {
        if (!o || (!o.inside && !o.tag)) return ebPrev(g, o);
        const tagCol = typeof o.tag === "string" ? o.tag : "#c8322a";
        const inside = String(o.inside || "");
        const isLong = inside === "machete" || inside === "crowbar" || inside === "baton";
        const bx0 = isLong ? -6.2 : -4.8;
        const bx1 = isLong ? 7.2 : 5.6;
        const by0 = isLong ? -2 : -1.2;
        const by1 = isLong ? 22 : 11;

        // Back translucent polythene layer
        el("path", {
          d: `M${bx0},${by0} L${bx1},${by0} L${bx1 + 0.8},${by1} L${bx0 - 0.8},${by1} Z`,
          fill: "#dce6eb",
          "fill-opacity": 0.42,
        }, g);

        // Contents drawn inside the clear bag
        if (inside === "machete") {
          // Dark handle at top-left, heavy curved-tip steel blade angling down inside the bag
          const mg = el("g", {}, g);
          ink46(mg, "M-3.4,3.4 L-1.2,1.6 L1.4,5.4 L-0.9,7.1 Z", "#232528", 0.7);
          ink46(mg, "M-0.4,6.4 L1.2,5.3 L5.4,18.2 C5.2,20.1 3.6,20.8 2.2,19.4 Z", "#7c848c", 0.75);
          ln46(mg, "M1.1,6.2 L4.9,17.9", "#e5eaee", 0.65, { opacity: 0.9 });
          // Subtle dried dark-soot smudge on the blade edge (cartoon, never gore)
          ln46(mg, "M1.8,12.5 L3.3,16.5", "#3a3632", 0.85, { opacity: 0.55 });
        } else if (inside && PROPS[inside]) {
          const ig = el("g", { transform: `translate(0.5,${n46((by0 + by1) * 0.48)}) scale(0.55)` }, g);
          PROPS[inside](ig, typeof o.insideOpt === "object" ? o.insideOpt : undefined);
        } else {
          el("rect", { x: -1.8, y: 3.8, width: 4.6, height: 3.2, rx: 0.6, fill: "#4a4f55", stroke: INK, "stroke-width": 0.55 }, g);
        }

        // Front semi-transparent polythene envelope + outline + highlight fold
        ink46(g, `M${bx0},${by0} L${bx1},${by0} L${bx1 + 0.8},${by1} L${bx0 - 0.8},${by1} Z`, "#eef6fa", 0.85, { "fill-opacity": 0.44 });
        el("rect", { x: bx0 - 0.1, y: by0 + 1.2, width: (bx1 - bx0) + 0.2, height: 1.8, fill: tagCol, stroke: INK, "stroke-width": 0.45 }, g);
        // Small white evidence tag label (ruled lines, no text)
        const lx = bx0 + 1.6, ly = by0 + 4.4;
        ink46(g, `M${lx},${ly} L${lx + 5.6},${ly} L${lx + 5.6},${ly + 3.2} L${lx},${ly + 3.2} Z`, "#f6f4ec", 0.4);
        ln46(g, `M${lx + 0.8},${ly + 1.1} L${lx + 4.7},${ly + 1.1} M${lx + 0.8},${ly + 2.2} L${lx + 3.9},${ly + 2.2}`, "#7a8088", 0.35);
        ln46(g, `M${bx1 - 1.3},${by0 + 4} L${bx1 - 0.8},${by1 - 2.5}`, "#ffffff", 0.65, { opacity: 0.72 });
      };
    }

    // ---------------------------------------------------------------- 4. POSES & CYCLES (canal lock beam sit + two-hand paddle crank)
    if (!POSE.lock_sit) {
      POSE.lock_sit = () => ({
        lean: 4,
        bob: 34,
        ht: 2,
        legs: [{ a: 46, k: 56 }, { a: -22, k: 54 }],
        arms: [{ a: 32, e: 24 }, { a: 40, e: 20 }],
      });
    }
    if (!POSE.crank_paddle) {
      POSE.crank_paddle = () => ({
        lean: 16,
        bob: 5,
        ht: 4,
        legs: [{ a: 20, k: 16 }, { a: -18, k: 8 }],
        arms: [{ ik: [15, -55], elbow: "down" }, { ik: [19, -57], elbow: "down" }],
      });
    }
    if (!CYCLE.crank_paddle) {
      CYCLE.crank_paddle = (u) => {
        const th = u * 2 * Math.PI;
        const cx = 18 + 5.8 * Math.cos(th);
        const cy = -56 + 5.8 * Math.sin(th);
        return {
          lean: 16 + 3.2 * Math.cos(th),
          bob: 5 + 1.4 * Math.sin(th),
          ht: 4,
          legs: [{ a: 20, k: 16 + 2 * Math.sin(th) }, { a: -18, k: 8 - 1.5 * Math.sin(th) }],
          arms: [
            { ik: [cx - 3.2, cy + 1.5], elbow: "down" },
            { ik: [cx, cy], elbow: "down" },
          ],
        };
      };
    }
  }
  // ---- H2-E046 rig pass END
