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
        E.ink = el("path", { fill: "none", stroke: INKV, "stroke-width": 7, "stroke-linecap": "round" }, E.G);
        E.str = el("path", { fill: "none", stroke: o.color || "#2c3035", "stroke-width": 4.2, "stroke-linecap": "round" }, E.G);
        E.clip = el("path", { fill: "#6e767d", stroke: INKV, "stroke-width": 1.3 }, E.G);
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const dr = o.drop ? smV((t - (o.drop.at ?? 0)) / Math.max(0.15, o.drop.dur ?? 0.6)) : 1;
        const L = (o.len ?? 190) * dr, sw = (o.sway ?? 1) * Math.sin(t * 2.1) * 9 * dr;
        const x0 = o.x ?? 960, y0 = o.y ?? 200, x1 = x0 + sw, y1 = y0 + L;
        const mx = (x0 + x1) * 0.5 - sw * 0.35, my = (y0 + y1) * 0.5;
        const d = `M${f1(x0)},${f1(y0)} Q${f1(mx)},${f1(my)} ${f1(x1)},${f1(y1)}`;
        E.ink.setAttribute("d", d); E.str.setAttribute("d", d);
        E.clip.setAttribute("d", `M${f1(x1 - 5)},${f1(y1)} L${f1(x1 + 5)},${f1(y1)} L${f1(x1 + 3)},${f1(y1 + 14)} L${f1(x1 - 3)},${f1(y1 + 14)} Z`);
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
  }
