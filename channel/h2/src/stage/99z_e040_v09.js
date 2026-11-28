  // ================================================================ H2-E040 v09 ENGINE EXTRAS · TRANSPORT PLANE, PARACHUTE SWARM, SLING, CAP (stage, 2026-11-26)
  // Opt-in by OBJ type only (zero effect on existing regress/smoke sets):
  //   OBJ transport_plane · OBJ chute_wave · OBJ rifle_sling · OBJ loose_cap
  {
    const f1 = (v) => (Math.round(v * 10) / 10).toString(), pt = (p) => f1(p[0]) + "," + f1(p[1]);
    const INKV = typeof INK !== "undefined" ? INK : "#141414";
    const rndV = (s) => (hash(String(s)) % 100003) / 100003;
    const smV = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

    OBJ.transport_plane = {
      make(g, o) {
        const E = { G: el("g", {}, g), c: o.color || "#6d747a" };
        E.wingF = el("path", { fill: shadeHex(E.c, 0.8), stroke: INKV, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.G);
        E.tail = el("path", { fill: shadeHex(E.c, 0.86), stroke: INKV, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.G);
        E.ramp = el("path", { fill: shadeHex(E.c, 0.65), stroke: INKV, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.G);
        E.hold = el("path", { fill: "#5a1410", stroke: INKV, "stroke-width": 1.1 }, E.G);
        E.holdGlow = el("ellipse", { cx: -162, cy: 4, rx: 22, ry: 9, fill: "#ff5a36", opacity: 0 }, E.G);
        E.fuse = el("path", { fill: E.c, stroke: INKV, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.G);
        E.shade = el("path", { fill: shadeHex(E.c, 0.68), stroke: "none", opacity: 0.7 }, E.G);
        E.rim = el("path", { fill: "#ff9d4a", stroke: "none", opacity: 0.24 }, E.G);
        E.glass = el("path", { fill: "#1b2430", stroke: INKV, "stroke-width": 1.2 }, E.G);
        E.wingN = el("path", { fill: shadeHex(E.c, 1.06), stroke: INKV, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.G);
        E.engs = el("path", { fill: shadeHex(E.c, 0.72), stroke: INKV, "stroke-width": 1.2 }, E.G);
        E.props = el("path", { fill: "none", stroke: "#d4dce3", "stroke-width": 1.4, opacity: 0.65, "stroke-linecap": "round" }, E.G);
        E.strobe = el("circle", { r: 6, fill: "#ffffff", opacity: 0 }, E.G);
        E.nav = el("circle", { r: 3.5, fill: "#ff4433", opacity: 0.9 }, E.G);
        E.drops = el("g", {}, g);
        E.pool = [];
        E.jpool = [];
        return E;
      },
      draw(E, o, t, on) {
        const T = t + (o.tOffset ?? 0);
        const s = o.s ?? 0.55, fc = o.face ?? 1, t0 = o.at ?? 0, du = Math.max(0.2, o.dur ?? 8);
        const planeVis = on && (!o.hideOff || (T >= t0 - 0.15 && T <= t0 + du + 0.35));
        E.G.setAttribute("opacity", planeVis ? 1 : 0);
        E.drops.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        let x = o.x ?? 420, y = o.y ?? 120;
        if (o.from && o.to) {
          const u = clamp((T - t0) / du, 0, 1);
          x = o.from[0] + (o.to[0] - o.from[0]) * u;
          y = o.from[1] + (o.to[1] - o.from[1]) * u;
        }
        const rOpen = Array.isArray(o.ramp) ? keyAt(o.ramp, T, 1) : (o.ramp ?? 1);
        if (planeVis) {
          const pitch = Math.sin(T * 1.1) * 0.6, bob = Math.sin(T * 1.7) * 1.8;
          E.G.setAttribute("transform", `translate(${f1(x)},${f1(y + bob)}) scale(${f1(s * fc)},${f1(s)}) rotate(${f1(pitch)})`);
          E.wingF.setAttribute("d", "M-20,-34 L120,-62 L180,-56 L30,-22 Z");
          E.tail.setAttribute("d", "M-175,-28 L-232,-128 L-264,-128 L-230,-20 Z M-220,-124 L-284,-136 L-296,-126 L-236,-110 Z M-188,-32 L-252,-42 L-262,-32 L-198,-20 Z");
          E.fuse.setAttribute("d", "M-220,-18 C-214,-34 -180,-40 -120,-42 L130,-42 C188,-42 224,-34 246,-14 C252,-6 248,6 232,10 C196,18 120,20 30,20 L-120,20 C-152,20 -184,12 -214,-2 Z");
          E.shade.setAttribute("d", "M-150,2 C-100,12 100,12 232,4 C226,12 180,18 30,20 L-120,20 C-150,20 -180,12 -204,2 Z");
          E.rim.setAttribute("d", "M-160,12 Q40,22 228,10 L216,16 Q40,24 -150,18 Z");
          if (rOpen > 0.05) {
            E.hold.setAttribute("d", "M-142,2 L-192,-10 L-172,12 L-138,16 Z");
            E.holdGlow.setAttribute("opacity", f1(0.45 * clamp(rOpen, 0, 1)));
            E.ramp.setAttribute("d", `M-142,16 L${f1(-142 - 68 * rOpen)},${f1(16 + 22 * rOpen)} L${f1(-134 - 66 * rOpen)},${f1(22 + 24 * rOpen)} L-134,18 Z`);
          } else {
            E.hold.setAttribute("d", ""); E.holdGlow.setAttribute("opacity", 0); E.ramp.setAttribute("d", "");
          }
          E.glass.setAttribute("d", "M204,-32 L236,-22 L242,-12 L202,-14 Z M184,-32 L198,-32 L198,-14 L184,-14 Z");
          E.wingN.setAttribute("d", "M-55,-38 L78,-38 L-90,14 L-156,10 Z");
          E.engs.setAttribute("d", "M18,-20 L58,-20 L58,-2 L18,-2 Z M-46,-4 L-10,-4 L-10,12 L-46,12 Z");
          const ph = (T * 28) % (Math.PI * 2), p1 = 18 * Math.abs(Math.sin(ph)), p2 = 16 * Math.abs(Math.cos(ph));
          E.props.setAttribute("d", `M60,${f1(-11 - p1)} L60,${f1(-11 + p1)} M-8,${f1(4 - p2)} L-8,${f1(4 + p2)}`);
          const stOn = ((T * 1.1) % 1) < 0.14;
          E.strobe.setAttribute("cx", "-244"); E.strobe.setAttribute("cy", "-128"); E.strobe.setAttribute("opacity", stOn ? 0.95 : 0);
          E.nav.setAttribute("cx", "-136"); E.nav.setAttribute("cy", "11");
        }
        const dr = o.drops;
        let idx = 0, jIdx = 0;
        if (dr && dr.n > 0 && dr.beacon) {
          // Enhanced continuous drop stream with glowing yellow/red chem-light beacons + crisp stick jumpers & canopies
          const n = dr.n, rate = dr.rate ?? 7.2, seed = dr.seed || "dp", rim = dr.rim || "#ffb85c";
          const maxAge = dr.maxAge ?? 58, openT = dr.openDelay ?? 0.48, scMul = dr.scale ?? 1.32;
          const colors = (dr.beacon && Array.isArray(dr.beacon.colors)) ? dr.beacon.colors : ["#ffe14d", "#ff4b3a"];
          const teamSize = dr.teamSize ?? 5, vy = dr.vy ?? 19, spread = dr.spread ?? 22;
          const getJ = () => {
            let J = E.jpool[jIdx];
            if (!J) {
              const jg = el("g", {}, E.drops);
              J = {
                g: jg,
                halo: el("circle", { stroke: "none" }, jg),
                lines: el("path", { fill: "none", "stroke-linecap": "round" }, jg),
                canopy: el("path", { "stroke-linejoin": "round" }, jg),
                body: el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, jg),
                head: el("circle", { fill: "#f4f1ea", stroke: INKV }, jg),
                dot: el("circle", { stroke: "none" }, jg),
                core: el("circle", { fill: "#fffbe8", stroke: "none" }, jg),
              };
              E.jpool.push(J);
            }
            jIdx++; return J;
          };
          for (let i = 0; i < n; i++) {
            const lane = i % 2 ? 1 : -1;
            const dt = (dr.start ?? dr.at ?? 0) + i / rate + rndV(seed + i) * 0.14;
            const age = T - dt;
            if (age < 0 || age > maxAge) continue;
            const uRel = (o.from && o.to) ? clamp((dt - t0) / du, 0, 1) : 0;
            const rx = o.from && o.to ? o.from[0] + (o.to[0] - o.from[0]) * uRel : x;
            const ry = o.from && o.to ? o.from[1] + (o.to[1] - o.from[1]) * uRel : y;
            const lipX = rx + fc * (-180 * s), lipY = ry + (32 + lane * 4) * s;
            const team = Math.floor(i / teamSize);
            const tDrift = (rndV(seed + "td" + team) - 0.5) * spread * 1.25;
            const iDrift = (rndV(seed + "dx" + i) - 0.5) * spread * 0.85 + lane * 6;
            const rs = rndV(seed + "rs" + i);
            const openA = Math.max(0, age - openT);
            // Smooth perspective descent: brisk initial drop, eases gently so canopies stay visible over the city
            const effA = Math.min(openA, 16) + Math.max(0, openA - 16) * 0.34;
            const freeFallY = Math.min(age, openT);
            const swayX = openA > 0 ? Math.sin(T * (0.85 + rs * 0.55) + i * 1.37) * 8.5 * Math.min(1, openA / 0.8) : 0;
            const jx = lipX + (tDrift + iDrift) * (effA * 0.55) - fc * (10 * Math.min(age, 1.4)) + swayX;
            const vyMul = 0.68 + 0.68 * rndV(seed + "vy" + team) + 0.18 * rs;
            const jy = lipY + (56 * freeFallY * freeFallY + 20 * freeFallY) + vy * vyMul * effA;
            if (jy > 1120 || jx < -80 || jx > 2000) continue;
            const openK = age < openT ? 0 : smV((age - openT) / 0.36);
            const depthBoost = 0.85 + 0.38 * clamp((jy - 180) / 720, 0, 1);
            const ps = s * scMul * (0.76 + 0.36 * rndV(seed + "s" + i)) * depthBoost;
            const colIdx = (team + (i % 3 === 0 ? 1 : 0)) % colors.length;
            const col = colors[colIdx];
            const isRed = colIdx === 1;
            const pulse = 0.86 + 0.24 * Math.sin(T * (3.6 + rs * 2.2) + i * 1.9);
            const J = getJ();
            J.g.setAttribute("opacity", 1);
            // Soft beacon glow halo around the paratrooper
            J.halo.setAttribute("cx", f1(jx)); J.halo.setAttribute("cy", f1(jy + 2 * ps));
            J.halo.setAttribute("r", f1((openK > 0.2 ? 10.5 : 8.2) * ps * pulse));
            J.halo.setAttribute("fill", col);
            J.halo.setAttribute("opacity", f1((isRed ? 0.44 : 0.4) * (0.85 + 0.15 * pulse)));
            // Stick-figure jumper (white head + dark limbs)
            J.body.setAttribute("d", `M${f1(jx)},${f1(jy + 2 * ps)} L${f1(jx)},${f1(jy + 10.5 * ps)} M${f1(jx - 3.2 * ps)},${f1(jy + 4.8 * ps)} L${f1(jx + 3.2 * ps)},${f1(jy + 4.8 * ps)} M${f1(jx)},${f1(jy + 10.5 * ps)} L${f1(jx - 2.2 * ps)},${f1(jy + 14 * ps)} M${f1(jx)},${f1(jy + 10.5 * ps)} L${f1(jx + 2.2 * ps)},${f1(jy + 14 * ps)}`);
            J.body.setAttribute("stroke", INKV); J.body.setAttribute("stroke-width", f1(1.9 * ps));
            J.head.setAttribute("cx", f1(jx)); J.head.setAttribute("cy", f1(jy));
            J.head.setAttribute("r", f1(2.2 * ps)); J.head.setAttribute("stroke-width", f1(1.0 * ps));
            // Bright yellow/red chem-light marker dot on chest/pack + white-hot core
            J.dot.setAttribute("cx", f1(jx + 2.2 * ps)); J.dot.setAttribute("cy", f1(jy + 4.6 * ps));
            J.dot.setAttribute("r", f1(3.1 * ps * (0.92 + 0.12 * pulse))); J.dot.setAttribute("fill", col); J.dot.setAttribute("opacity", 0.96);
            J.core.setAttribute("cx", f1(jx + 2.2 * ps)); J.core.setAttribute("cy", f1(jy + 4.6 * ps));
            J.core.setAttribute("r", f1(1.35 * ps)); J.core.setAttribute("opacity", 0.92);
            // Blooming canopy + crisp lines
            if (openK > 0.04) {
              const w = 21 * ps * openK, h = 8.2 * ps * openK, cy = jy - 15.5 * ps;
              J.canopy.setAttribute("d", `M${f1(jx - w)},${f1(cy + h)} Q${f1(jx)},${f1(cy - h * 1.05)} ${f1(jx + w)},${f1(cy + h)} L${f1(jx + w * 0.86)},${f1(cy + h + 3 * ps)} Q${f1(jx)},${f1(cy + 0.5 * ps)} ${f1(jx - w * 0.86)},${f1(cy + h + 3 * ps)} Z`);
              J.canopy.setAttribute("fill", "#2e3540"); J.canopy.setAttribute("stroke", rim);
              J.canopy.setAttribute("stroke-width", f1(1.7 * ps)); J.canopy.setAttribute("opacity", f1(0.96 * openK));
              J.lines.setAttribute("d", `M${f1(jx - w * 0.86)},${f1(cy + h + 2.5 * ps)} L${f1(jx)},${f1(jy + 1 * ps)} M${f1(jx + w * 0.86)},${f1(cy + h + 2.5 * ps)} L${f1(jx)},${f1(jy + 1 * ps)}`);
              J.lines.setAttribute("stroke", "#d5dce3"); J.lines.setAttribute("stroke-width", f1(0.8 * ps)); J.lines.setAttribute("opacity", f1(0.75 * openK));
            } else {
              J.canopy.setAttribute("opacity", 0); J.lines.setAttribute("opacity", 0);
            }
          }
        } else if (dr && dr.n > 0) {
          const n = dr.n, rate = dr.rate ?? 4.5, seed = dr.seed || "dp", rim = dr.rim || "#ff9a48";
          const getEl = () => {
            let p = E.pool[idx];
            if (!p) { p = el("path", { "stroke-linecap": "round", "stroke-linejoin": "round" }, E.drops); E.pool.push(p); }
            idx++; return p;
          };
          for (let i = 0; i < n; i++) {
            const dt = (dr.at ?? -2) + i / rate + rndV(seed + i) * 0.15;
            const age = T - dt;
            if (age < 0 || age > 12) continue;
            const uRel = (o.from && o.to) ? clamp((dt - t0) / du, 0, 1) : clamp((T - t0) / du, 0, 1);
            const rx = o.from && o.to ? o.from[0] + (o.to[0] - o.from[0]) * uRel : x;
            const ry = o.from && o.to ? o.from[1] + (o.to[1] - o.from[1]) * uRel : y;
            const lipX = rx + fc * (-180 * s), lipY = ry + 32 * s;
            const openT = dr.openDelay ?? 0.55;
            const driftX = (rndV(seed + "dx" + i) - 0.5) * 44 * Math.max(0, age - openT) - fc * (12 * age);
            const jx = lipX + driftX, jy = lipY + (age < openT ? 58 * age * age + 18 * age : 58 * openT * openT + 18 * openT + 26 * (age - openT));
            const openK = age < openT ? 0 : smV((age - openT) / 0.35);
            const ps = s * (0.7 + 0.5 * rndV(seed + "s" + i));
            const jp = getEl();
            jp.setAttribute("d", `M${f1(jx)},${f1(jy)} L${f1(jx)},${f1(jy + 9 * ps)} M${f1(jx - 3 * ps)},${f1(jy + 3 * ps)} L${f1(jx + 3 * ps)},${f1(jy + 3 * ps)}`);
            jp.setAttribute("stroke", "#141414"); jp.setAttribute("stroke-width", f1(2 * ps)); jp.setAttribute("fill", "none"); jp.setAttribute("opacity", 1);
            if (openK > 0.05) {
              const w = 18 * ps * openK, h = 7 * ps * openK, cy = jy - 14 * ps;
              const cp = getEl();
              cp.setAttribute("d", `M${f1(jx - w)},${f1(cy + h)} Q${f1(jx)},${f1(cy - h)} ${f1(jx + w)},${f1(cy + h)} L${f1(jx + w * 0.85)},${f1(cy + h + 2.5 * ps)} Q${f1(jx)},${f1(cy)} ${f1(jx - w * 0.85)},${f1(cy + h + 2.5 * ps)} Z`);
              cp.setAttribute("fill", "#272b30"); cp.setAttribute("stroke", rim); cp.setAttribute("stroke-width", f1(1.3 * ps)); cp.setAttribute("opacity", f1(0.95 * openK));
              const lp = getEl();
              lp.setAttribute("d", `M${f1(jx - w * 0.85)},${f1(cy + h + 2 * ps)} L${f1(jx)},${f1(jy)} M${f1(jx + w * 0.85)},${f1(cy + h + 2 * ps)} L${f1(jx)},${f1(jy)}`);
              lp.setAttribute("stroke", "#9ca2a8"); lp.setAttribute("stroke-width", f1(0.6 * ps)); lp.setAttribute("fill", "none"); lp.setAttribute("opacity", f1(0.65 * openK));
            }
          }
        }
        for (; idx < E.pool.length; idx++) E.pool[idx].setAttribute("opacity", 0);
        for (; jIdx < E.jpool.length; jIdx++) E.jpool[jIdx].g.setAttribute("opacity", 0);
      },
    };

    OBJ.chute_wave = {
      make(g, o) {
        const E = { G: el("g", {}, g), items: [] };
        const n = o.n ?? 90, seed = o.seed || "cw";
        const [x0, y0, x1, y1] = o.area || [120, 130, 1780, 620];
        const [s0, s1] = o.s || [0.32, 0.9];
        const bColors = (o.beacon && Array.isArray(o.beacon.colors)) ? o.beacon.colors : ["#ffe14d", "#ff4b3a"];
        for (let i = 0; i < n; i++) {
          const rx = rndV(seed + "x" + i), ry = rndV(seed + "y" + i), rs = rndV(seed + "z" + i);
          const sc = s0 + (s1 - s0) * (0.25 + 0.75 * ry);
          const bx = x0 + (x1 - x0) * rx, by = y0 + (y1 - y0) * ry;
          const isHero = o.heroIdx != null && i === o.heroIdx;
          const ig = el("g", {}, E.G);
          let halo = null;
          if (o.beacon) {
            const col = isHero ? "#ffe45e" : bColors[i % bColors.length];
            halo = el("circle", { cx: 0, cy: f1(10 * sc), r: f1((isHero ? 15 : 11.5) * sc), fill: col, opacity: isHero ? 0.52 : 0.42 }, ig);
          }
          el("path", { d: `M${f1(-16 * sc)},${f1(-8 * sc)} L0,${f1(7 * sc)} M${f1(16 * sc)},${f1(-8 * sc)} L0,${f1(7 * sc)}`, stroke: o.beacon ? "#dce2e8" : "#b7bdc4", "stroke-width": f1(0.9 * sc), opacity: o.beacon ? 0.78 : 0.65 }, ig);
          el("path", { d: `M0,${f1(7 * sc)} L0,${f1(16 * sc)} M${f1(-3.2 * sc)},${f1(10 * sc)} L${f1(3.2 * sc)},${f1(10 * sc)}`, stroke: INKV, "stroke-width": f1(2.2 * sc), "stroke-linecap": "round" }, ig);
          if (o.beacon) {
            const col = isHero ? "#ffe45e" : bColors[i % bColors.length];
            el("circle", { cx: 0, cy: f1(6 * sc), r: f1(2.4 * sc), fill: "#f4f1ea", stroke: INKV, "stroke-width": f1(1.1 * sc) }, ig);
            el("circle", { cx: f1(2.4 * sc), cy: f1(10 * sc), r: f1((isHero ? 4.2 : 3.2) * sc), fill: col, opacity: 0.96 }, ig);
            el("circle", { cx: f1(2.4 * sc), cy: f1(10 * sc), r: f1((isHero ? 1.8 : 1.4) * sc), fill: "#fffbe8", opacity: 0.95 }, ig);
          }
          el("path", { d: `M${f1(-18 * sc)},${f1(-8 * sc)} Q0,${f1(-16 * sc)} ${f1(18 * sc)},${f1(-8 * sc)} L${f1(15 * sc)},${f1(-5 * sc)} Q0,${f1(-10 * sc)} ${f1(-15 * sc)},${f1(-5 * sc)} Z`, fill: isHero ? "#232830" : "#2d3238", stroke: o.rim || (o.beacon ? "#ffb85c" : "#ff9a48"), "stroke-width": f1((isHero ? 2.4 : o.beacon ? 1.8 : 1.3) * sc) }, ig);
          E.items.push({ ig, halo, bx, by, sc, rx, ry, rs, isHero });
        }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const spd = o.speed ?? 12;
        for (const it of E.items) {
          const dx = Math.sin(t * (0.7 + it.rs * 0.6) + it.rx * 6.28) * 10 * it.sc + spd * t * (0.15 + 0.1 * it.rs);
          const dy = t * spd * (0.45 + 0.35 * it.sc);
          it.ig.setAttribute("transform", `translate(${f1(it.bx + dx)},${f1(it.by + dy)})`);
          if (it.halo) {
            const p = 0.85 + 0.25 * Math.sin(t * (3.8 + it.rs * 2) + it.rx * 12);
            it.halo.setAttribute("r", f1((it.isHero ? 15 : 11.5) * it.sc * p));
          }
        }
      },
    };

    OBJ.rifle_sling = {
      make(g, o) {
        const E = { G: el("g", {}, g) };
        E.ink = el("path", { fill: "none", stroke: INKV, "stroke-width": 7.5, "stroke-linecap": "round" }, E.G);
        E.str = el("path", { fill: "none", stroke: o.color || "#3a3f36", "stroke-width": 4.4, "stroke-linecap": "round" }, E.G);
        E.stitch = el("path", { fill: "none", stroke: "#596054", "stroke-width": 1.3, "stroke-dasharray": "5 5", "stroke-linecap": "round" }, E.G);
        E.clip = el("path", { fill: "#7a828a", stroke: INKV, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.G);
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const dr = o.drop ? smV((t - (o.drop.at ?? 0)) / Math.max(0.15, o.drop.dur ?? 0.6)) : 1;
        const rt = o.retract ? 1 - smV((t - (o.retract.at ?? 1e9)) / Math.max(0.15, o.retract.dur ?? 0.8)) : 1;
        const ext = Math.max(0.02, dr * rt);
        let tug = 0;
        if (o.brush && t >= o.brush.at && t <= o.brush.at + (o.brush.dur ?? 1.2)) {
          const u = (t - o.brush.at) / (o.brush.dur ?? 1.2);
          tug = Math.sin(u * Math.PI * 5) * (1 - u) * 14;
        }
        const L = (o.len ?? 190) * ext;
        const sw = ((o.sway ?? 1) * Math.sin(t * 2.3) * 10 + tug) * ext;
        const x0 = o.x ?? 960, y0 = o.y ?? 200, x1 = x0 + sw, y1 = y0 + L;
        const mx = (x0 + x1) * 0.5 - sw * 0.45 + Math.cos(t * 1.9) * 4 * ext, my = (y0 + y1) * 0.5;
        const d = `M${f1(x0)},${f1(y0)} Q${f1(mx)},${f1(my)} ${f1(x1)},${f1(y1)}`;
        E.ink.setAttribute("d", d); E.str.setAttribute("d", d); E.stitch.setAttribute("d", d);
        E.clip.setAttribute("d", `M${f1(x1 - 5.5)},${f1(y1 - 2)} L${f1(x1 + 5.5)},${f1(y1 - 2)} L${f1(x1 + 4)},${f1(y1 + 13)} Q${f1(x1)},${f1(y1 + 17)} ${f1(x1 - 4)},${f1(y1 + 13)} Z`);
      },
    };

    // Motion-detector / tactical target tracking bracket following one or more live actors in a crowd
    // { type: "track_box", targets: ["fam_dad", ...], label?: "FAMILY (4)", color?: "#56f5a8", at?: t0, until?: t1, pad?: [18, 16] }
    OBJ.track_box = {
      make(g, o) {
        const col = o.color || "#56f5a8";
        const E = { G: el("g", {}, g), col };
        E.fill = el("rect", { fill: col, "fill-opacity": 0.08, stroke: col, "stroke-width": 1.1, "stroke-opacity": 0.45, "stroke-dasharray": "6 5", rx: 2 }, E.G);
        E.corners = el("path", { fill: "none", stroke: col, "stroke-width": 2.8, "stroke-linecap": "square" }, E.G);
        E.tagBg = el("rect", { fill: "#0a1014", "fill-opacity": 0.78, stroke: col, "stroke-width": 1.2, rx: 3 }, E.G);
        E.dot = el("circle", { r: 3.4, fill: col }, E.G);
        E.lbl = el("text", { fill: col, "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 13, "letter-spacing": "0.06em" }, E.G);
        E.lbl.textContent = o.label || "TRACK";
        return E;
      },
      draw(E, o, t, on, S) {
        if (!on) { E.G.setAttribute("opacity", 0); return; }
        const keys = Array.isArray(o.targets) ? o.targets : (o.target ? [o.target] : []);
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, found = 0;
        for (const k of keys) {
          const A = S && S.actors && S.actors[k];
          if (!A || !A.cur || A.cur.hidden || (A.cur.alpha ?? 1) < 0.08 || !Number.isFinite(A.cur.x)) continue;
          const sc = (A.cur.rideS || A.cur.sNow || 1) * ((A.spec && A.spec.height) || 1);
          const h = 112 * sc, w = 24 * sc;
          const ax = A.cur.x, ay = A.cur.y;
          x0 = Math.min(x0, ax - w); x1 = Math.max(x1, ax + w);
          y0 = Math.min(y0, ay - h); y1 = Math.max(y1, ay + 8 * sc);
          found++;
        }
        if (!found) { E.G.setAttribute("opacity", 0); return; }
        const camZ = (S && S._camNow && S._camNow.z) || 1;
        const inv = 1 / Math.max(0.5, camZ);
        const padX = (o.pad && o.pad[0] != null ? o.pad[0] : 18) * inv;
        const padY = (o.pad && o.pad[1] != null ? o.pad[1] : 14) * inv;
        x0 -= padX; x1 += padX; y0 -= padY; y1 += padY * 0.65;
        const minW = 54 * inv, minH = 68 * inv;
        if (x1 - x0 < minW) { const cx = (x0 + x1) * 0.5; x0 = cx - minW * 0.5; x1 = cx + minW * 0.5; }
        if (y1 - y0 < minH) { const cy = (y0 + y1) * 0.5; y0 = cy - minH * 0.5; y1 = cy + minH * 0.5; }
        const w = x1 - x0, h = y1 - y0, cLen = Math.min(18 * inv, w * 0.3, h * 0.3);
        const fi = o.at != null ? smV((t - o.at) / 0.25) : 1;
        const fo = o.until != null ? 1 - smV((t - (o.until - 0.25)) / 0.25) : 1;
        E.G.setAttribute("opacity", f1(Math.max(0, Math.min(1, fi * fo))));
        E.fill.setAttribute("x", f1(x0)); E.fill.setAttribute("y", f1(y0));
        E.fill.setAttribute("width", f1(w)); E.fill.setAttribute("height", f1(h));
        E.fill.setAttribute("stroke-width", f1(1.1 * inv));
        E.fill.setAttribute("stroke-dasharray", `${f1(6 * inv)} ${f1(5 * inv)}`);
        const d = `M${f1(x0)},${f1(y0 + cLen)} L${f1(x0)},${f1(y0)} L${f1(x0 + cLen)},${f1(y0)} ` +
          `M${f1(x1 - cLen)},${f1(y0)} L${f1(x1)},${f1(y0)} L${f1(x1)},${f1(y0 + cLen)} ` +
          `M${f1(x0)},${f1(y1 - cLen)} L${f1(x0)},${f1(y1)} L${f1(x0 + cLen)},${f1(y1)} ` +
          `M${f1(x1 - cLen)},${f1(y1)} L${f1(x1)},${f1(y1)} L${f1(x1)},${f1(y1 - cLen)}`;
        E.corners.setAttribute("d", d);
        E.corners.setAttribute("stroke-width", f1(2.8 * inv));
        const txt = o.label || "TRACK";
        const fs = 12.5 * inv, tw = (txt.length * 7.8 + 24) * inv, th = 21 * inv;
        const tx = x0, ty = y0 - th - 5 * inv;
        E.tagBg.setAttribute("x", f1(tx)); E.tagBg.setAttribute("y", f1(ty));
        E.tagBg.setAttribute("width", f1(tw)); E.tagBg.setAttribute("height", f1(th));
        E.tagBg.setAttribute("stroke-width", f1(1.2 * inv)); E.tagBg.setAttribute("rx", f1(3 * inv));
        E.dot.setAttribute("cx", f1(tx + 9 * inv)); E.dot.setAttribute("cy", f1(ty + th * 0.5));
        E.dot.setAttribute("r", f1(3.2 * inv));
        E.dot.setAttribute("opacity", Math.sin(t * 7.5) > -0.25 ? "1" : "0.25");
        E.lbl.setAttribute("x", f1(tx + 17 * inv)); E.lbl.setAttribute("y", f1(ty + th * 0.72));
        E.lbl.setAttribute("font-size", f1(fs));
      },
    };

    // Animated tactical motion-graphic briefing panel (owner 2026-11-28: break up long talk-only scenes with visual diagrams/callouts)
    // { type: "tactical_card", hud?: true, mode: "ramp_chart"|"compare"|"countdown"|"signal_map", x, y, w, h, at?, until?, title?, ... }
    OBJ.tactical_card = {
      make(g, o) {
        const W = o.w ?? 520, H = o.h ?? 310, mode = o.mode || "ramp_chart";
        const acc = o.accent || (mode === "signal_map" ? "#ff6b57" : mode === "countdown" ? "#56f5a8" : "#ffcf48");
        const E = { G: el("g", {}, g), W, H, mode, acc };
        el("rect", { x: 6, y: 8, width: W, height: H, rx: 8, fill: "#000", "fill-opacity": 0.42 }, E.G);
        el("rect", { x: 0, y: 0, width: W, height: H, rx: 7, fill: "#0e151d", "fill-opacity": 0.92, stroke: acc, "stroke-width": 2.2 }, E.G);
        el("rect", { x: 0, y: 0, width: W, height: 40, rx: 7, fill: "#182430" }, E.G);
        el("line", { x1: 0, y1: 40, x2: W, y2: 40, stroke: acc, "stroke-width": 1.4, "stroke-opacity": 0.65 }, E.G);
        E.dot = el("circle", { cx: 20, cy: 20, r: 5, fill: acc }, E.G);
        const ttl = el("text", { x: 34, y: 26, fill: "#f2f6fa", "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 16, "letter-spacing": "0.06em" }, E.G);
        ttl.textContent = o.title || "TACTICAL BRIEF";

        if (mode === "ramp_chart") {
          // Wall cross-section on right + animated rising body-ramp slope + day ticks
          const gx = 30, gy = 68, gw = W - 60, gh = H - 118;
          el("line", { x1: gx, y1: gy + gh, x2: gx + gw, y2: gy + gh, stroke: "#6c7f92", "stroke-width": 2 }, E.G);
          el("line", { x1: gx, y1: gy, x2: gx + gw - 74, y2: gy, stroke: "#ff5c4d", "stroke-width": 1.6, "stroke-dasharray": "6 5" }, E.G);
          const topL = el("text", { x: gx + 4, y: gy - 6, fill: "#ff7d70", "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 12.5 }, E.G);
          topL.textContent = "WALL CREST · 10 m (BREACH LINE)";
          // Stacked containers on right
          const wx = gx + gw - 72;
          const cols = ["#4b6978", "#6d453d", "#486552"];
          for (let i = 0; i < 3; i++) {
            const cy = gy + i * (gh / 3);
            el("rect", { x: wx, y: cy + 2, width: 70, height: gh / 3 - 4, fill: cols[i], stroke: "#0b0f13", "stroke-width": 2 }, E.G);
            for (let k = 1; k < 5; k++) el("line", { x1: wx + k * 14, y1: cy + 5, x2: wx + k * 14, y2: cy + gh / 3 - 5, stroke: "#0b0f13", "stroke-width": 1, "stroke-opacity": 0.45 }, E.G);
          }
          // Animated ramp polygon + stroke + readout
          E.rampFill = el("polygon", { fill: "#d67a3e", "fill-opacity": 0.45 }, E.G);
          E.rampLine = el("polyline", { fill: "none", stroke: "#ffcf48", "stroke-width": 3.4, "stroke-linecap": "round" }, E.G);
          E.bars = [];
          const nDays = 9;
          for (let i = 0; i < nDays; i++) {
            const bx = gx + 12 + i * ((wx - gx - 26) / nDays);
            const r = el("rect", { x: f1(bx), y: f1(gy + gh), width: 18, height: 0, fill: i >= 7 ? "#ff5c4d" : "#ffcf48", "fill-opacity": 0.85, rx: 2 }, E.G);
            E.bars.push({ r, bx, gy, gh, frac: (0.48 + (i + 1) * (0.52 / nDays)) });
          }
          E.meter = el("text", { x: gx, y: H - 18, fill: "#ffcf48", "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 15 }, E.G);
          E.gx = gx; E.gy = gy; E.wx = wx; E.gh = gh;
        } else if (mode === "compare") {
          const hw = (W - 44) / 2, topY = 58, bh = H - 78;
          E.boxL = el("g", {}, E.G);
          el("rect", { x: 16, y: topY, width: hw, height: bh, rx: 6, fill: "#2a1215", stroke: "#ff5c4d", "stroke-width": 2 }, E.boxL);
          const hl = el("text", { x: 28, y: topY + 30, fill: "#ff786b", "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 16 }, E.boxL);
          hl.textContent = o.leftTitle || "STOP FIRING";
          (o.leftLines || ["BREACH TONIGHT", "Wall falls in hours", "Civilians overrun"]).forEach((ln, i) => {
            const tx = el("text", { x: 28, y: topY + 66 + i * 32, fill: i === 0 ? "#ffffff" : "#d8c0c0", "font-family": "'Inter', sans-serif", "font-weight": i === 0 ? 700 : 500, "font-size": i === 0 ? 15.5 : 14 }, E.boxL);
            tx.textContent = "• " + ln;
          });
          E.boxR = el("g", {}, E.G);
          const rx = 28 + hw;
          el("rect", { x: rx, y: topY, width: hw, height: bh, rx: 6, fill: "#262010", stroke: "#ffcf48", "stroke-width": 2 }, E.boxR);
          const hr = el("text", { x: rx + 12, y: topY + 30, fill: "#ffcf48", "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 16 }, E.boxR);
          hr.textContent = o.rightTitle || "KEEP FIRING";
          (o.rightLines || ["RAMP +1 m / NIGHT", "Breach in 9–10 days", "Buys evacuation time"]).forEach((ln, i) => {
            const tx = el("text", { x: rx + 12, y: topY + 66 + i * 32, fill: i === 0 ? "#ffffff" : "#e5dec8", "font-family": "'Inter', sans-serif", "font-weight": i === 0 ? 700 : 500, "font-size": i === 0 ? 15.5 : 14 }, E.boxR);
            tx.textContent = "• " + ln;
          });
        } else if (mode === "countdown") {
          const big = el("text", { x: 24, y: 94, fill: "#56f5a8", "font-family": "'IBM Plex Mono', monospace", "font-weight": 800, "font-size": 31, "letter-spacing": "0.02em" }, E.G);
          big.textContent = o.headline || "9 NIGHTS TO LAST LIFT";
          const sub = el("text", { x: 24, y: 126, fill: "#d4e3ee", "font-family": "'IBM Plex Mono', monospace", "font-size": 14.5 }, E.G);
          sub.textContent = o.sub || "DAY 21  →  FINAL FLIGHT: DAY 30";
          const bx = 24, by = 152, bw = W - 48, bh = 28;
          el("rect", { x: bx, y: by, width: bw, height: bh, rx: 4, fill: "#1a2733", stroke: "#476075", "stroke-width": 1.5 }, E.G);
          E.prog = el("rect", { x: bx + 2, y: by + 2, width: 0, height: bh - 4, rx: 3, fill: "#56f5a8" }, E.G);
          E.bw = bw - 4;
          E.foot = el("text", { x: 24, y: by + 60, fill: "#ffcf48", "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 15 }, E.G);
          E.foot.textContent = o.footer || "EACH NIGHT HELD = +3,000 EVACUATED";
        } else if (mode === "signal_map") {
          const cx = W * 0.5, cy = 40 + (H - 76) * 0.52, maxR = Math.min(W * 0.4, (H - 82) * 0.46);
          E.cx = cx; E.cy = cy; E.maxR = maxR;
          // Subtle radar grid
          for (const f of [0.35, 0.68, 1.0]) el("circle", { cx: f1(cx), cy: f1(cy), r: f1(maxR * f), fill: "none", stroke: "#31495c", "stroke-width": 1.1, "stroke-dasharray": "4 4" }, E.G);
          el("line", { x1: f1(cx - maxR), y1: f1(cy), x2: f1(cx + maxR), y2: f1(cy), stroke: "#283d4e", "stroke-width": 1 }, E.G);
          el("line", { x1: f1(cx), y1: f1(cy - maxR), x2: f1(cx), y2: f1(cy + maxR), stroke: "#283d4e", "stroke-width": 1 }, E.G);
          E.rings = [0, 1, 2].map(() => el("circle", { cx: f1(cx), cy: f1(cy), r: 10, fill: "none", stroke: "#ffcf48", "stroke-width": 2 }, E.G));
          el("rect", { x: f1(cx - 10), y: f1(cy - 10), width: 20, height: 20, rx: 3, fill: "#ffcf48", stroke: "#0a0e12", "stroke-width": 2 }, E.G);
          const ct = el("text", { x: f1(cx + 15), y: f1(cy + 4), fill: "#ffcf48", "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 12 }, E.G);
          ct.textContent = "CITADEL PA";
          // Converging dead dots (red) + optional survivor dots (emerald)
          const mkDots = (n, col, seedOff) => Array.from({ length: n }, (_, i) => {
            const ang = (i / n) * Math.PI * 2 + seedOff;
            const r0 = maxR * (0.72 + ((i * 37) % 28) / 100);
            return { el: el("circle", { r: 4.2, fill: col, stroke: "#0a0e12", "stroke-width": 1 }, E.G), ang, r0, sp: 0.14 + (i % 4) * 0.04 };
          });
          E.deadDots = mkDots(14, "#ff5c4d", 0.2);
          E.liveDots = mkDots(7, "#56f5a8", 0.65);
          // Legend at bottom
          el("circle", { cx: 24, cy: H - 19, r: 4.5, fill: "#ff5c4d" }, E.G);
          const l1 = el("text", { x: 35, y: H - 14, fill: "#ff9d94", "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 12.5 }, E.G);
          l1.textContent = "DEAD DRAWN IN";
          E.liveLeg = el("g", {}, E.G);
          el("circle", { cx: W * 0.48, cy: H - 19, r: 4.5, fill: "#56f5a8" }, E.liveLeg);
          const l2 = el("text", { x: W * 0.48 + 11, y: H - 14, fill: "#56f5a8", "font-family": "'IBM Plex Mono', monospace", "font-weight": 700, "font-size": 12.5 }, E.liveLeg);
          l2.textContent = "SURVIVORS GUIDED IN";
        }
        return E;
      },
      draw(E, o, t, on) {
        if (!on) { E.G.setAttribute("opacity", 0); return; }
        const t0 = o.at ?? 0, dt = Math.max(0, t - t0);
        const fi = smV(dt / 0.35), fo = o.until != null ? 1 - smV((t - (o.until - 0.3)) / 0.3) : 1;
        E.G.setAttribute("opacity", f1(Math.max(0, Math.min(1, fi * fo))));
        const slideY = (1 - fi) * 18;
        E.G.setAttribute("transform", `translate(${f1(o.x ?? 1320)},${f1((o.y ?? 70) + slideY)})`);
        E.dot.setAttribute("opacity", Math.sin(t * 7) > -0.2 ? "1" : "0.3");
        if (E.mode === "ramp_chart") {
          const p = smV(dt / (o.animDur ?? 3.6));
          const curTopY = E.gy + E.gh * (1 - (0.48 + 0.52 * p));
          E.rampFill.setAttribute("points", `${f1(E.gx)},${f1(E.gy + E.gh)} ${f1(E.wx)},${f1(curTopY)} ${f1(E.wx)},${f1(E.gy + E.gh)}`);
          E.rampLine.setAttribute("points", `${f1(E.gx)},${f1(E.gy + E.gh)} ${f1(E.wx)},${f1(curTopY)}`);
          E.bars.forEach((b, i) => {
            const bp = smV((p * E.bars.length - i) / 1.2);
            const h = E.gh * b.frac * bp;
            b.r.setAttribute("y", f1(b.gy + E.gh - h));
            b.r.setAttribute("height", f1(Math.max(0, h)));
          });
          const m = (5.0 + 5.0 * p).toFixed(1), day = Math.round(21 + 9 * p);
          E.meter.textContent = `DAY ${day}  ·  RAMP: ${m} m / 10.0 m  (+1 m/NIGHT)`;
        } else if (E.mode === "compare") {
          const ph = o.phase ?? 2;
          E.boxL.setAttribute("opacity", f1(smV(dt / 0.35)));
          E.boxR.setAttribute("opacity", ph >= 2 ? f1(smV((dt - (o.rightAt ?? 0.45)) / 0.4)) : "0.18");
        } else if (E.mode === "countdown") {
          const p = smV(dt / (o.animDur ?? 2.8));
          E.prog.setAttribute("width", f1(E.bw * (0.2 + 0.8 * p)));
        } else if (E.mode === "signal_map") {
          E.rings.forEach((r, i) => {
            const u = ((t * 0.55 + i / 3) % 1);
            r.setAttribute("r", f1(12 + u * E.maxR * 0.96));
            r.setAttribute("stroke-opacity", f1((1 - u) * 0.78));
          });
          const moveDots = (arr, show) => arr.forEach((d) => {
            d.el.setAttribute("opacity", show ? "0.95" : "0");
            if (!show) return;
            const prog = (dt * d.sp) % 0.78;
            const rr = Math.max(18, d.r0 * (1 - prog * 0.72));
            d.el.setAttribute("cx", f1(E.cx + Math.cos(d.ang) * rr));
            d.el.setAttribute("cy", f1(E.cy + Math.sin(d.ang) * rr));
          });
          moveDots(E.deadDots, true);
          const showLive = o.showSurvivors === true || (typeof o.showSurvivors === "number" && dt >= o.showSurvivors);
          moveDots(E.liveDots, showLive);
          E.liveLeg.setAttribute("opacity", showLive ? "1" : "0.2");
        }
      },
    };

    OBJ.loose_cap = {
      make(g, o) {
        const E = { G: el("g", {}, g) };
        el("path", { d: "M-12,2 C-13,-7 -7,-11 0,-11 C7,-10 12,-7 15,-4 L18,-2 C18,1 13,2 10,1 L-12,2 Z", fill: o.color || "#5c4a38", stroke: INKV, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.G);
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        let x = o.x ?? 960, y = o.y ?? 600, r = o.rot ?? 18;
        for (const m of o.moves || []) {
          if (t >= m.at) {
            const u = smV((t - m.at) / Math.max(0.1, m.dur ?? 1));
            x = x + (m.to[0] - x) * u; y = y + (m.to[1] - y) * u;
            if (m.rot != null) r = r + (m.rot - r) * u;
          }
        }
        const s = o.s ?? 1.2;
        E.G.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(r)}) scale(${f1(s)})`);
      },
    };

    // =========================================================================
    // OBJ.ship_hull_board — Close-alongside Hospital Ship + Fishing Trawler boarding set
    // (owner 2026-11-28, H2-E040 ending rescue): crisp layered marine-steel hospital ship
    // hull, glowing portholes, green band, iconic Red Crosses, warm overhead deck floodlights,
    // open main-deck boarding gate (x=920..1040, deck y=335) with 3-bar safety rail, AND
    // foreground blue fishing trawler tucked flush alongside the hull (deck y=858) with
    // rubber fenders, taut mooring rope, wheelhouse, heaped nets, and gentle ocean swell!
    // Use 4 sortable layers so actors sit accurately behind rails & inside the trawler:
    //   part: "hull" (z=330) | "ship_rail" (z=348) | "trawler_back" (z=845) | "trawler_front" (z=878)
    // =========================================================================
    OBJ.ship_hull_board = {
      make(g, o) {
        const part = o.part || "hull";
        const E = { G: el("g", {}, g), part };
        const I = INKV;
        const deckY = o.deckY ?? 335;
        const wlY = o.wlY ?? 925;
        const gateL = o.gateL ?? 920, gateR = o.gateR ?? 1040;
        const tDeckY = o.tDeckY ?? 858;
        if (part === "hull") {
          // 1. Recessed white hospital superstructure & warm ward windows behind main weather deck (y = 0..deckY)
          el("rect", { x: 430, y: 185, width: 1550, height: deckY - 185, fill: "#dfe4e0", stroke: I, "stroke-width": 3 }, E.G);
          el("rect", { x: 540, y: 65, width: 1440, height: 122, fill: "#e8ece8", stroke: I, "stroke-width": 2.8 }, E.G);
          // Funnel stack on far right
          el("path", { d: "M1685,68 L1700,-18 L1820,-18 L1835,68 Z", fill: "#eef0ec", stroke: I, "stroke-width": 3 }, E.G);
          el("path", { d: "M1696,6 L1824,6 L1828,32 L1692,32 Z", fill: "#c8322a", stroke: I, "stroke-width": 2 }, E.G);
          // Warm lit hospital ward & bridge windows
          for (let wx = 480; wx <= 1880; wx += 92) {
            el("rect", { x: wx, y: 215, width: 62, height: 34, rx: 3, fill: "#ffd984", stroke: I, "stroke-width": 2 }, E.G);
            el("line", { x1: wx + 31, y1: 215, x2: wx + 31, y2: 249, stroke: "#6c5930", "stroke-width": 1.4 }, E.G);
          }
          for (let wx = 590; wx <= 1600; wx += 110) {
            el("rect", { x: wx, y: 98, width: 78, height: 38, rx: 3, fill: "#ffdf95", stroke: I, "stroke-width": 2 }, E.G);
          }
          // Watertight cabin doors on promenade bulkhead
          for (const dx of [730, 1235, 1650]) {
            el("rect", { x: dx, y: 230, width: 46, height: deckY - 235, rx: 4, fill: "#c5ccc8", stroke: I, "stroke-width": 2.2 }, E.G);
            el("circle", { cx: dx + 23, cy: 254, r: 9, fill: "#ffd984", stroke: I, "stroke-width": 1.6 }, E.G);
          }
          // Overhead promenade overhang shadow & weather deck floor strip
          el("rect", { x: 430, y: 185, width: 1550, height: 14, fill: "#28333c", opacity: 0.32 }, E.G);
          el("rect", { x: 240, y: deckY - 14, width: 1740, height: 22, fill: "#b5b8b0", stroke: I, "stroke-width": 2 }, E.G);

          // 2. Massive white steel hull side (sweeping naval bow curve on left x=240..325, stretching off-screen right)
          el("path", { d: `M240,${deckY} L1980,${deckY} L1980,${wlY} L325,${wlY} Q272,${(deckY + wlY) * 0.52} 240,${deckY} Z`, fill: "#edf0eb", stroke: I, "stroke-width": 3.6, "stroke-linejoin": "round" }, E.G);
          // Subtle hull shading gradient near waterline & below sheer
          el("path", { d: `M244,${deckY + 2} L1980,${deckY + 2} L1980,${deckY + 34} L248,${deckY + 34} Z`, fill: "#30404d", opacity: 0.14 }, E.G);
          // Dark red anti-fouling boot stripe at waterline
          el("path", { d: `M314,${wlY - 52} L1980,${wlY - 52} L1980,${wlY} L325,${wlY} Z`, fill: "#8c2b26", stroke: I, "stroke-width": 2.8 }, E.G);
          // Emerald green hospital stripe
          el("path", { d: "M279,635 L1980,635 L1980,685 L286,685 Z", fill: "#398856", stroke: I, "stroke-width": 2.6 }, E.G);
          // Subtle welded marine steel plate seams (horizontal & vertical)
          for (const sy of [460, 560, 770]) {
            el("line", { x1: 268 + (sy - 335) * 0.12, y1: sy, x2: 1980, y2: sy, stroke: "#b8c0bc", "stroke-width": 1.4, opacity: 0.7 }, E.G);
          }
          for (let sx = 420; sx <= 1900; sx += 180) {
            el("line", { x1: sx, y1: deckY + 6, x2: sx, y2: wlY - 54, stroke: "#b8c0bc", "stroke-width": 1.2, opacity: 0.5 }, E.G);
          }
          // Giant iconic Red Crosses on white hull (clear of rope ladder at x=980!)
          const drawCross = (cx, cy, a, b) => {
            const d = `M${cx - b},${cy - a} H${cx + b} V${cy - b} H${cx + a} V${cy + b} H${cx + b} V${cy + a} H${cx - b} V${cy + b} H${cx - a} V${cy - b} H${cx - b} Z`;
            el("path", { d, fill: "#c82e26", stroke: I, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.G);
          };
          drawCross(1450, 505, 88, 30);
          drawCross(565, 505, 62, 22);
          // Warm glowing hull portholes
          for (const px of [415, 725, 835, 1140, 1255, 1655, 1775, 1890]) {
            el("circle", { cx: px, cy: 425, r: 16, fill: "#5a6369", stroke: I, "stroke-width": 2.4 }, E.G);
            el("circle", { cx: px, cy: 425, r: 11, fill: "#f4cf7a", stroke: I, "stroke-width": 1.4 }, E.G);
          }
          // Heavy boarding-gate steel cleats where rope ladder ties off
          for (const cx of [gateL + 35, gateR - 35]) {
            el("rect", { x: cx - 10, y: deckY - 12, width: 20, height: 14, rx: 3, fill: "#40484e", stroke: I, "stroke-width": 2 }, E.G);
          }
          // Soft warm overhead deck floodlight cones illuminating the boarding gate & ladder
          el("polygon", { points: `${gateL + 60},190 ${gateL - 120},${wlY} ${gateR + 120},${wlY}`, fill: "#ffe7a3", opacity: 0.11 }, E.G);
          el("circle", { cx: gateL + 60, cy: 194, r: 9, fill: "#fff4cf", stroke: I, "stroke-width": 1.8 }, E.G);
          // Animated waterline sea foam along the ship hull
          E.foam = el("path", { fill: "none", stroke: "#d9e8e6", "stroke-width": 5, "stroke-linecap": "round", opacity: 0.72 }, E.G);
          E.wlY = wlY;
        } else if (part === "ship_rail") {
          // 3-bar white naval safety railing IN FRONT of people on weather deck (open boarding gate x=gateL..gateR!)
          const drawSeg = (x0, x1) => {
            for (const ry of [deckY - 68, deckY - 45, deckY - 22]) {
              el("line", { x1: x0, y1: ry, x2: x1, y2: ry, stroke: I, "stroke-width": 5.5, "stroke-linecap": "round" }, E.G);
              el("line", { x1: x0, y1: ry, x2: x1, y2: ry, stroke: "#eef2ef", "stroke-width": 2.8, "stroke-linecap": "round" }, E.G);
            }
            for (let x = x0; x <= x1; x += 78) {
              el("line", { x1: x, y1: deckY - 70, x2: x, y2: deckY + 2, stroke: I, "stroke-width": 5 }, E.G);
              el("line", { x1: x, y1: deckY - 70, x2: x, y2: deckY + 2, stroke: "#e2e7e4", "stroke-width": 2.4 }, E.G);
            }
            // End gate post
            for (const ex of [x0, x1]) {
              el("line", { x1: ex, y1: deckY - 74, x2: ex, y2: deckY + 4, stroke: I, "stroke-width": 7 }, E.G);
              el("line", { x1: ex, y1: deckY - 74, x2: ex, y2: deckY + 4, stroke: "#eef2ef", "stroke-width": 3.4 }, E.G);
            }
          };
          drawSeg(242, gateL);
          drawSeg(gateR, 1978);
          // Orange/white life rings hung on the rail right beside the open boarding gate
          for (const rx of [gateL - 62, gateR + 62]) {
            el("circle", { cx: rx, cy: deckY - 38, r: 20, fill: "none", stroke: I, "stroke-width": 11 }, E.G);
            el("circle", { cx: rx, cy: deckY - 38, r: 20, fill: "none", stroke: "#e35d2c", "stroke-width": 7.2 }, E.G);
            el("circle", { cx: rx, cy: deckY - 38, r: 20, fill: "none", stroke: "#f7f5ee", "stroke-width": 7.2, "stroke-dasharray": "9 22" }, E.G);
          }
          // Swung-open boarding gate panel angled slightly inward on left post
          el("path", { d: `M${gateL},${deckY - 68} L${gateL - 26},${deckY - 78} L${gateL - 26},${deckY - 12} L${gateL},${deckY - 4} Z`, fill: "none", stroke: I, "stroke-width": 4.2 }, E.G);
          el("path", { d: `M${gateL},${deckY - 68} L${gateL - 26},${deckY - 78} L${gateL - 26},${deckY - 12} L${gateL},${deckY - 4} Z`, fill: "none", stroke: "#eef2ef", "stroke-width": 2 }, E.G);
        } else if (part === "trawler_back") {
          // Fishing trawler cabin, mast, heaped fishing net, and wooden deck surface BEHIND crew standing on deck!
          E.B = el("g", {}, E.G);
          // Stern net mound with orange floats
          el("path", { d: `M108,${tDeckY} Q130,${tDeckY - 68} 175,${tDeckY - 64} Q215,${tDeckY - 58} 228,${tDeckY} Z`, fill: "#2c5746", stroke: I, "stroke-width": 3 }, E.B);
          for (const [fx, fy] of [[135, tDeckY - 46], [158, tDeckY - 58], [182, tDeckY - 56], [202, tDeckY - 44]]) {
            el("circle", { cx: fx, cy: fy, r: 6, fill: "#e89c36", stroke: I, "stroke-width": 1.8 }, E.B);
          }
          // Weathered white trawler wheelhouse (left side x=215..415)
          el("path", { d: `M215,${tDeckY} L215,${tDeckY - 185} L398,${tDeckY - 185} L420,${tDeckY - 105} L420,${tDeckY} Z`, fill: "#dddcd4", stroke: I, "stroke-width": 3.4, "stroke-linejoin": "round" }, E.B);
          el("rect", { x: 205, y: tDeckY - 196, width: 204, height: 14, rx: 3, fill: "#2b4f73", stroke: I, "stroke-width": 2.6 }, E.B);
          // Warm wheelhouse windows
          el("rect", { x: 238, y: tDeckY - 165, width: 58, height: 48, rx: 3, fill: "#f4cf7a", stroke: I, "stroke-width": 2.2 }, E.B);
          el("polygon", { points: `312,${tDeckY - 165} 382,${tDeckY - 165} 398,${tDeckY - 117} 312,${tDeckY - 117}`, fill: "#f4cf7a", stroke: I, "stroke-width": 2.2 }, E.B);
          // Wheelhouse mast & warm deck lamp
          el("line", { x1: 285, y1: tDeckY - 196, x2: 285, y2: tDeckY - 295, stroke: I, "stroke-width": 6 }, E.B);
          el("line", { x1: 285, y1: tDeckY - 196, x2: 285, y2: tDeckY - 295, stroke: "#c4c8cc", "stroke-width": 2.8 }, E.B);
          el("line", { x1: 250, y1: tDeckY - 255, x2: 320, y2: tDeckY - 255, stroke: I, "stroke-width": 4 }, E.B);
          el("circle", { cx: 285, cy: tDeckY - 298, r: 5.5, fill: "#fff2a8", stroke: I, "stroke-width": 1.6 }, E.B);
          // Far wooden gunwale & planked deck strip (x=100..952)
          el("path", { d: `M100,${tDeckY - 14} L946,${tDeckY - 18} L956,${tDeckY + 14} L106,${tDeckY + 14} Z`, fill: "#7a6750", stroke: I, "stroke-width": 2.4 }, E.B);
          // Taut mooring rope tying trawler bow to hospital ship hull ring
          el("line", { x1: 938, y1: tDeckY - 24, x2: 1068, y2: 752, stroke: I, "stroke-width": 6.2, "stroke-linecap": "round" }, E.B);
          el("line", { x1: 938, y1: tDeckY - 24, x2: 1068, y2: 752, stroke: "#d4c49e", "stroke-width": 3.2, "stroke-linecap": "round" }, E.B);
          el("circle", { cx: 1068, cy: 752, r: 8, fill: "#465058", stroke: I, "stroke-width": 2.2 }, E.B);
        } else if (part === "trawler_front") {
          // Blue fishing trawler near gunwale bulwark + rubber fenders + ocean foam IN FRONT of ankles on deck!
          E.B = el("g", {}, E.G);
          // Main blue steel hull + wooden cap rail (x=88..958, y=tDeckY-30..965)
          el("path", { d: `M92,${tDeckY - 26} L958,${tDeckY - 36} Q945,${tDeckY + 55} 902,962 L126,962 Q94,905 92,${tDeckY - 26} Z`, fill: "#2c5a84", stroke: I, "stroke-width": 3.8, "stroke-linejoin": "round" }, E.B);
          // White upper sheer stripe & timber rub-rail
          el("path", { d: `M92,${tDeckY - 26} L958,${tDeckY - 36} L956,${tDeckY - 18} L93,${tDeckY - 8} Z`, fill: "#8c6947", stroke: I, "stroke-width": 2.4 }, E.B);
          el("path", { d: `M95,${tDeckY + 16} L946,${tDeckY + 8} L942,${tDeckY + 24} L98,${tDeckY + 32} Z`, fill: "#dde2e6", stroke: I, "stroke-width": 2 }, E.B);
          // Dark red waterline boot on trawler
          el("path", { d: "M116,932 L916,932 L902,962 L126,962 Z", fill: "#7a2c28", stroke: I, "stroke-width": 2.4 }, E.B);
          // Heavy black rubber ship fenders squeezed between trawler bow and white ship hull!
          for (const [fx, fy] of [[918, tDeckY + 8], [948, tDeckY + 4]]) {
            el("line", { x1: fx, y1: tDeckY - 32, x2: fx, y2: fy - 18, stroke: I, "stroke-width": 3.2 }, E.B);
            el("rect", { x: fx - 12, y: fy - 18, width: 24, height: 54, rx: 11, fill: "#1e2328", stroke: I, "stroke-width": 2.6 }, E.B);
            el("line", { x1: fx - 5, y1: fy - 8, x2: fx - 5, y2: fy + 24, stroke: "#475059", "stroke-width": 2.4, "stroke-linecap": "round" }, E.B);
          }
          // Animated bow & hull sea foam
          E.foam = el("path", { fill: "none", stroke: "#d9eae8", "stroke-width": 5, "stroke-linecap": "round", opacity: 0.78 }, E.B);
        }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const zMap = { hull: 330, ship_rail: 348, trawler_back: 845, trawler_front: 878 };
        o._z = o.z ?? zMap[E.part] ?? 330;
        if (E.part === "hull" && E.foam) {
          const y = E.wlY + 3, ph = t * 1.9;
          let d = "";
          for (let x = 315; x <= 1940; x += 110) {
            const dy = Math.sin(ph + x * 0.015) * 3.2;
            d += `M${x},${f1(y + dy)} Q${x + 42},${f1(y - 4 + dy)} ${x + 84},${f1(y + dy)} `;
          }
          E.foam.setAttribute("d", d);
        } else if ((E.part === "trawler_back" || E.part === "trawler_front") && E.B) {
          // Gentle ocean swell bob on trawler (±2.8 px vertical, ±0.35° pitch) — subtle & grounded!
          const bob = Math.sin(t * 1.55) * 2.8, pitch = Math.sin(t * 1.15 + 0.6) * 0.32;
          E.B.setAttribute("transform", `translate(0,${f1(bob)}) rotate(${f1(pitch)},520,900)`);
          if (E.foam) {
            const ph = t * 2.2;
            let d = "";
            for (let x = 115; x <= 905; x += 95) {
              const dy = Math.sin(ph + x * 0.02) * 2.8;
              d += `M${x},${f1(962 + dy)} Q${x + 36},${f1(957 + dy)} ${x + 72},${f1(962 + dy)} `;
            }
            E.foam.setAttribute("d", d);
          }
        }
      },
    };
    HOOKS.onMount("e040_ship_board", {
      pre: (S) => {
        for (const ob of S.objs || []) if (ob.o.type === "ship_hull_board") ob.sortable = true;
      },
    });
  }
