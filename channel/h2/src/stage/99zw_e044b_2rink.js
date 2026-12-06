  // ================================================================ H2-E044 ENGINE PASS B · 2 · KELLSIDE ICE RINK MASS KILL #2:
  // `roof_fold` (`sag`, `v_fold`, `horn`, `cover`/`settle`), `crowd_sea.kill.under` (~400 dead), & OBJ `horn_panel`
  // (stage, 2026-12-06, no motion level). Guide: pipeline/h2/guide/set-pieces.md "H2-E044 pass B".
  // Strictly OPT-IN: untouched `roof_fold`, `crowd_sea`, and `crowd` shots render byte-identical.
  {
    const E44 = (window.H2Stage && window.H2Stage.E044B) || {};
    if (window.H2Stage) window.H2Stage.E044B = E44;
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const rP = (p) => `${r1(p[0])},${r1(p[1])}`;
    const polyR = (pts) => "M" + pts.map(rP).join(" L") + " Z";
    const hidR = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const smR = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const hzR = (s) => (hash(String(s)) % 100003) / 100003;
    const kvR = (k, t, d0) => {
      if (k == null) return d0;
      if (typeof k === "number") return k;
      if (!Array.isArray(k) || !k.length) return d0;
      if (t <= k[0][0]) return k[0][1];
      for (let i = 0; i < k.length - 1; i++) {
        if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smR((t - k[i][0]) / Math.max(0.01, k[i + 1][0] - k[i][0])));
      }
      return k[k.length - 1][1];
    };
    const inRngR = (r, t) => r === true || (typeof r === "number" ? t >= r : Array.isArray(r) && r.some((w) => (Array.isArray(w) ? t >= w[0] && t <= (w[1] ?? 1e9) : t >= w)));

    // ---------------------------------------------------------------- V-Fold + Sag + Scoreboard/Horn Geometry
    function vfSpec(o) {
      if (o._vf44) return o._vf44;
      const V = o.v_fold || null;
      const at = o.at ?? 9999; // pre-collapse shots (Day 47 sag check) may omit `at` so roof never collapses!
      const Lq = (V && V.left) || [[120, 70], [960, 88], [960, 148], [120, 132]];
      const Rq = (V && V.right) || [[960, 88], [1800, 70], [1800, 132], [960, 148]];
      const hx = (V && V.hinge_x) ?? (Lq[1][0] + Rq[0][0]) / 2;
      const hy0 = (Lq[2][1] + Rq[3][1]) / 2;
      const eaveL = [(Lq[0][0] + Lq[3][0]) / 2, (Lq[0][1] + Lq[3][1]) / 2];
      const eaveR = [(Rq[1][0] + Rq[2][0]) / 2, (Rq[1][1] + Rq[2][1]) / 2];
      const landY = (V && V.land_y) ?? (o.floor ? (o.floor[0] + o.floor[1]) / 2 : 800);
      const hold = (V && V.hold) ?? 0.30, fall = (V && V.fall) ?? 0.68;
      const tLand = at + hold + fall;
      const landBox = (V && V.land) || [Math.min(eaveL[0], Lq[0][0]) + 40, landY - 120, Math.max(eaveR[0], Rq[1][0]) - 40, landY + 95];
      return hidR(o, "_vf44", { hasV: !!V, Lq, Rq, hx, hy0, eaveL, eaveR, at, hold, fall, tLand, landY, landBox, snow: !V || V.snow !== false, snowCol: (V && V.snowColor) || "#dde5ee" });
    }

    function sagPxAt(o, t) {
      const G = vfSpec(o);
      const base = kvR(o.sag, t, o.v_fold ? 18 : 0);
      if (t < G.at - 0.85) return base;
      if (t < G.at) return base + 16 * smR((t - (G.at - 0.85)) / 0.85);
      return base + 16;
    }

    // State of the V-fold at time t:
    //   ph 0 (t < at): intact truss bowing smoothly by `sagPx` at mid-span `hx`
    //   ph 1 (at <= t < at+hold): centre hinge buckles sharply downward while outer eaves still hang onto the walls
    //   ph 2 (at+hold <= t < tLand): entire wide-span roof folds inward in ONE V-piece, centre hitting `landY` first & outer eaves tearing free and dropping in
    //   ph 3 (t >= tLand): folded steel V-trough + snow heap resting across the rink floor
    function vfState(o, t) {
      const G = vfSpec(o), sag = sagPxAt(o, t);
      if (!G.hasV || t < G.at) {
        return { G, ph: 0, sag, uB: 0, uF: 0, midY: G.hy0 + sag, eaveDrop: 0, inPull: 0 };
      }
      const uB = smR((t - G.at) / Math.max(0.04, G.hold));
      const uF = clamp((t - (G.at + G.hold)) / Math.max(0.05, G.fall), 0, 1);
      const gF = uF * uF; // gravitational acceleration
      const midBuckle = sag + 58 * uB;
      const midY = lerp(G.hy0 + midBuckle, G.landY - 14, clamp(gF * 1.12, 0, 1));
      // Outer eaves tear loose partway through the V-fold and crash down to form the V-wings on the ice
      const uE = clamp((uF - 0.18) / 0.82, 0, 1);
      const eaveDrop = (G.landY - 95 - G.eaveL[1]) * (uE * uE);
      const inPull = (90 * uB + 145 * smR(uF)); // eaves pull inward as the roof folds into a V
      return { G, ph: t >= G.tLand ? 3 : t >= G.at + G.hold ? 2 : 1, sag, uB, uF, midY, eaveDrop, inPull };
    }

    // Map any point [x, y] on the left (`side = -1`) or right (`side = +1`) half of the roof at time t
    function vfMapPt(St, side, p) {
      const { G, ph, sag, midY, eaveDrop, inPull } = St;
      const ex = side < 0 ? G.eaveL[0] : G.eaveR[0], ey0 = side < 0 ? G.eaveL[1] : G.eaveR[1];
      const span = Math.max(1, Math.abs(G.hx - ex));
      // u = 0 at outer wall eave, u = 1 at mid-span centre hinge
      const u = clamp(Math.abs(p[0] - ex) / span, 0, 1);
      const dyLocal = p[1] - lerp(ey0, G.hy0, u);
      if (ph === 0) {
        const bow = Math.sin(Math.PI * 0.5 * u) ** 1.25 * sag;
        return [p[0], lerp(ey0, G.hy0, u) + bow + dyLocal];
      }
      const curEx = ex - side * inPull, curEy = ey0 + eaveDrop;
      const curHx = G.hx, curHy = midY;
      const bx = lerp(curEx, curHx, u), by = lerp(curEy, curHy, u);
      const ang = Math.atan2(curHy - curEy, curHx - curEx) - Math.atan2(G.hy0 - ey0, G.hx - ex);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      return [bx - dyLocal * sa, by + dyLocal * ca];
    }

    // When does the V-fold crush a figure standing at [x, y] on the ice?
    function vfCrushTime(o, x, y, pad = 28) {
      const G = vfSpec(o);
      if (!G.hasV) return null;
      const B = G.landBox;
      if (x < B[0] - pad || x > B[2] + pad || y < B[1] - pad || y > B[3] + pad) return null;
      const halfSpan = Math.max(1, (B[2] - B[0]) / 2);
      const distMid = clamp(Math.abs(x - G.hx) / halfSpan, 0, 1);
      // Centre hinge hits the ice slightly before the outer wings slap down!
      return G.at + G.hold + G.fall * (0.72 + 0.28 * distMid);
    }

    function hornPosAt(o, t) {
      const H = o.horn;
      if (!H) return null;
      const St = vfState(o, t), G = St.G;
      const hx = H.x ?? G.hx, hyRest = H.y ?? (G.hy0 + 54);
      const hangLen = hyRest - G.hy0;
      const pTop = vfMapPt(St, -1, [hx, G.hy0]);
      const y = Math.min(G.landY - 8, pTop[1] + hangLen * (St.ph >= 2 ? lerp(1, 0.25, St.uF) : 1));
      const tilt = St.ph >= 1 ? Math.sin(St.uF * 5) * 14 * (1 - St.uF * 0.5) + St.uF * 18 : 0;
      const buryAt = H.buryAt ?? (G.hasV ? G.at + G.hold + G.fall * 0.82 : 1e9);
      return { x: pTop[0], y, topY: pTop[1], tilt, buryAt, muffled: clamp((t - buryAt) / 0.45, 0, 1) };
    }

    const usesRinkFold = (o) => !!(o && (o.sag != null || o.v_fold || o.horn || o.cover || o.settle));

    Object.defineProperty(OBJ, "__rf44V", { enumerable: false, configurable: true, value: { make: () => ({}), draw: () => {} } });
    if (OBJ.roof_fold && !OBJ.roof_fold._e44b) {
      const baseRF = OBJ.roof_fold;
      OBJ.roof_fold = {
        ...baseRF,
        times(o) {
          const T = baseRF.times(o);
          if (!o || !o.v_fold) return T;
          const G = vfSpec(o);
          return {
            ...T,
            creak: Math.min(T.creak, G.at - (o.creak ?? 0.85)),
            roar: Math.min(T.roar, G.at),
            lands: [...(T.lands || []), G.tLand],
            patter: Math.max(T.patter || 0, G.tLand + 0.45),
          };
        },
        make(g, o, id) {
          if (!usesRinkFold(o)) return baseRF.make(g, o, id);
          const S = o._stage, uid = String(id || "rf").replace(/[^a-zA-Z0-9_-]/g, "") + "rf44";
          // If `v_fold` is used without columns/slabs, suppress base default debris rain unless requested, and let our V-fold drive the shake
          const hadShake = o.shake;
          if (o.v_fold && !(o.slabs && o.slabs.length)) hidR(o, "wall", o.wall ?? false);
          const E = baseRF.make(g, o, id);
          E._e44 = true;
          const B = (S && S.back) || g, FR = (S && S.front) || g;
          const G = vfSpec(o), r = rng(hash("vf44" + uid + (o.seed ?? 0)));

          // Optional `cover` (back twin shown behind opened sky) & `settle` (twin plate crossfaded in after collapse, e.g. `rink_collapsed_night`)
          if (o.cover && S && S.back) {
            const C = typeof o.cover === "string" ? { plate: o.cover } : o.cover, cg = el("g", { opacity: 0 }, null);
            if (C.poly && C.poly.length > 2) {
              const d = el("defs", {}, cg), cp = el("clipPath", { id: uid + "cv" }, d);
              el("path", { d: polyR(C.poly) }, cp);
              cg.setAttribute("clip-path", `url(#${uid}cv)`);
            }
            plateImage(S, cg, {}, C.plate);
            S.back.insertBefore(cg, S.back.firstChild);
            E.cov44 = cg;
          }
          if (o.settle && S && S.back) {
            const Stl = typeof o.settle === "string" ? { plate: o.settle } : o.settle, sg = el("g", { opacity: 0 }, B);
            plateImage(S, sg, {}, Stl.plate);
            E.settle44 = { g: sg, cfg: Stl };
          }

          // Sky opening behind V-fold (covers full upper truss zone down to eave bottoms once V-fold tears open)
          if (G.hasV) {
            const skyCol = o.sky || "#0d1520";
            const topY = Math.min(0, G.Lq[0][1] - 40);
            const holePoly = [[G.Lq[0][0], topY], [G.Rq[1][0], topY], G.Rq[2], G.Rq[3], G.Lq[3], G.Lq[0]];
            E.vHole = el("path", { d: polyR(holePoly), fill: skyCol, opacity: 0 }, B);
          }

          // Sortable mid-rink layer for V-fold halves, snow avalanche, and hanging scoreboard/horn (sorts OVER the crushed dead!)
          const zFold = o.z ?? (G.landBox[3] + 2);
          E.vLayer = el("g", {}, null);
          E.vObj = { type: "__rf44V", z: zFold };
          if (S && S.objs) S.objs.push({ o: E.vObj, g: E.vLayer, E: {}, sortable: true });
          else g.appendChild(E.vLayer);

          // Pre-collapse / folding steel truss & V-fold halves
          E.trussG = el("g", {}, E.vLayer);
          E.deckL = el("path", { fill: "#2a313a", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round", opacity: G.hasV ? 1 : 0 }, E.trussG);
          E.deckR = el("path", { fill: "#262d36", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round", opacity: G.hasV ? 1 : 0 }, E.trussG);
          E.snowCapL = el("path", { fill: G.snowCol, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round", opacity: 0 }, E.trussG);
          E.snowCapR = el("path", { fill: G.snowCol, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round", opacity: 0 }, E.trussG);
          E.webs = el("path", { fill: "none", stroke: "#48525e", "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.trussG);
          E.chords = el("path", { fill: "none", stroke: INK, "stroke-width": 4.4, "stroke-linecap": "round" }, E.trussG);
          E.chordsIn = el("path", { fill: "none", stroke: "#636e7b", "stroke-width": 2.2, "stroke-linecap": "round" }, E.trussG);

          // Creak grit specks before collapse + massive wet-snow dump sheets & slush cloud on V-fold!
          E.grit = Array.from({ length: 14 }, () => ({ u: 0.25 + 0.5 * r(), ph: r() * 6.28, sp: 180 + 220 * r(), e: el("circle", { r: 2.2, fill: "#c8d2dc", opacity: 0 }, E.trussG) }));
          E.snowSheets = Array.from({ length: G.hasV && G.snow ? 28 : 0 }, () => ({
            side: r() < 0.5 ? -1 : 1,
            u: 0.08 + 0.88 * r(),
            dly: r() * 0.36,
            w: 22 + 48 * r(),
            h: 16 + 34 * r(),
            vx: (r() - 0.5) * 160,
            e: el("path", { fill: r() < 0.45 ? "#eef3f8" : G.snowCol, stroke: "#8a99a8", "stroke-width": 1.1, opacity: 0 }, E.vLayer),
          }));
          E.vHeap = el("g", { opacity: 0 }, E.vLayer);
          E.vHeapSteel = el("path", { fill: "#2e353e", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.vHeap);
          E.vHeapSnow = el("path", { fill: G.snowCol, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.vHeap);
          E.vHeapSlush = el("path", { fill: "#eef4fa", stroke: "none", opacity: 0.85 }, E.vHeap);
          E.vHeapRibs = el("path", { fill: "none", stroke: "#3a424c", "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.vHeap);

          // Soft snow/slush impact billow puffs in front layer (soft radial gradient, NEVER hard soap-bubble circle strokes!)
          const fdefs = el("defs", {}, FR);
          const puffGrad = el("radialGradient", { id: uid + "spg" }, fdefs);
          el("stop", { offset: "0%", "stop-color": "#f0f5fa", "stop-opacity": 0.82 }, puffGrad);
          el("stop", { offset: "58%", "stop-color": "#cfdbe6", "stop-opacity": 0.45 }, puffGrad);
          el("stop", { offset: "100%", "stop-color": "#bccad8", "stop-opacity": 0 }, puffGrad);
          E.snowSpray = Array.from({ length: G.hasV && G.snow ? 22 : 0 }, (_, i) => ({
            u: i / 21,
            r0: 36 + 52 * r(),
            dx: (r() - 0.5) * 260,
            dy: -45 - 135 * r(),
            dly: r() * 0.22,
            e: el("circle", { fill: `url(#${uid}spg)`, stroke: "none", opacity: 0 }, FR),
          }));

          // Hanging centre-ice Scoreboard + Red Goal Horns + Wire + Sound-Wave Arcs
          if (o.horn) {
            E.hornWire = el("path", { fill: "none", stroke: "#1f2328", "stroke-width": 2.2 }, E.vLayer);
            E.hornCables = el("path", { fill: "none", stroke: "#454d56", "stroke-width": 2.0 }, E.vLayer);
            E.hornG = el("g", {}, E.vLayer);
            const hw = (o.horn.w ?? 76) / 2, hh = (o.horn.h ?? 44) / 2;
            // Dark scoreboard cube
            el("path", { d: `M${-hw},${-hh} L${hw},${-hh} L${hw},${hh} L${-hw},${hh} Z`, fill: "#1d2228", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.hornG);
            el("path", { d: `M${-hw + 6},${-hh + 6} L${-4},${-hh + 6} L${-4},${hh - 6} L${-hw + 6},${hh - 6} Z M4,${-hh + 6} L${hw - 6},${-hh + 6} L${hw - 6},${hh - 6} L4,${hh - 6} Z`, fill: "#101418", stroke: "#3b434c", "stroke-width": 1.2 }, E.hornG);
            // Twin red goal-horn trumpets mounted on top/sides of the scoreboard
            el("path", { d: `M-12,${-hh} L-28,${-hh - 13} L-28,${-hh + 1} L-12,${-hh + 4} Z M12,${-hh} L28,${-hh - 13} L28,${-hh + 1} L12,${-hh + 4} Z`, fill: "#c82e29", stroke: INK, "stroke-width": 2.0, "stroke-linejoin": "round" }, E.hornG);
            E.hornLed = el("circle", { cx: 0, cy: -hh + 3, r: 3.4, fill: "#521816" }, E.hornG);
            E.hornArcs = el("path", { fill: "none", stroke: "#ffd8cc", "stroke-linecap": "round", opacity: 0 }, FR);
            E.hornSnow = el("path", { d: `M${-hw - 14},${hh + 4} Q${-hw * 0.4},${-hh - 12} 0,${-hh - 6} Q${hw * 0.5},${-hh - 14} ${hw + 16},${hh + 4} Z`, fill: G.snowCol, stroke: INK, "stroke-width": 1.8, opacity: 0 }, E.hornG);
          }

          if (G.hasV && hadShake !== false && S && S.shot && S.shot.stage) {
            const stg = S.shot.stage;
            stg.fx = stg.fx || {};
            stg.fx.shake = [...(stg.fx.shake || []), [G.at, 0.5, 7], [G.tLand - 0.05, 1.35, typeof hadShake === "number" ? hadShake : 18]];
          }
          return E;
        },
        draw(E, o, t, on0, S) {
          baseRF.draw(E, o, t, on0, S);
          if (!E || !E._e44) return;
          const on = on0 && (o.until == null || t < o.until);
          const St = vfState(o, t), G = St.G;
          if (E.vLayer) E.vLayer.setAttribute("opacity", on ? 1 : 0);
          if (E.cov44) E.cov44.setAttribute("opacity", on && G.hasV && t >= G.at + 0.06 ? 1 : 0);
          if (E.vHole) E.vHole.setAttribute("opacity", on && G.hasV && t >= G.at + 0.06 ? 1 : 0);

          let settleU = 0;
          if (E.settle44) {
            const scfg = E.settle44.cfg, sa = scfg.at ?? (G.tLand + 0.35), sd = scfg.dur ?? 1.1;
            settleU = on ? smR((t - sa) / Math.max(0.05, sd)) : 0;
            E.settle44.g.setAttribute("opacity", r3(settleU));
          }
          if (!on) {
            if (E.hornArcs) E.hornArcs.setAttribute("opacity", 0);
            E.snowSpray.forEach((p) => p.e.setAttribute("opacity", 0));
            return;
          }

          // Draw bowed steel truss + V-fold roof panels
          const nBay = 7;
          let cd = "", wd = "";
          const sideTruss = (side, Q) => {
            const topP = [], botP = [];
            for (let i = 0; i <= nBay; i++) {
              const u = i / nBay;
              const pT0 = side < 0 ? [lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)] : [lerp(Q[1][0], Q[0][0], u), lerp(Q[1][1], Q[0][1], u)];
              const pB0 = side < 0 ? [lerp(Q[3][0], Q[2][0], u), lerp(Q[3][1], Q[2][1], u)] : [lerp(Q[2][0], Q[3][0], u), lerp(Q[2][1], Q[3][1], u)];
              topP.push(vfMapPt(St, side, pT0));
              botP.push(vfMapPt(St, side, pB0));
            }
            cd += "M" + topP.map(rP).join(" L") + " M" + botP.map(rP).join(" L") + " ";
            for (let i = 0; i <= nBay; i++) {
              wd += `M${rP(topP[i])} L${rP(botP[i])} `;
              if (i < nBay) wd += `M${rP(topP[i])} L${rP(botP[i + 1])} `;
            }
            return { topP, botP, poly: [...topP, ...botP.slice().reverse()] };
          };
          const TL = sideTruss(-1, G.Lq), TR = sideTruss(1, G.Rq);
          const trussOp = 1 - settleU * 0.95;
          E.trussG.setAttribute("opacity", r3(trussOp));
          E.chords.setAttribute("d", cd);
          E.chordsIn.setAttribute("d", cd);
          E.webs.setAttribute("d", wd);

          if (G.hasV && St.ph >= 1) {
            E.deckL.setAttribute("d", polyR(TL.poly));
            E.deckR.setAttribute("d", polyR(TR.poly));
            E.deckL.setAttribute("opacity", r3(1 - smR((t - G.tLand) / 0.22)));
            E.deckR.setAttribute("opacity", r3(1 - smR((t - G.tLand) / 0.22)));
            if (G.snow) {
              const snowBand = (topP) => {
                const up = topP.map(([px, py], idx) => [px, py - (16 + 10 * Math.sin((idx / nBay) * Math.PI)) * (1 - St.uF * 0.5)]);
                return polyR([...up, ...topP.slice().reverse()]);
              };
              E.snowCapL.setAttribute("d", snowBand(TL.topP));
              E.snowCapR.setAttribute("d", snowBand(TR.topP));
              E.snowCapL.setAttribute("opacity", r3(smR((t - G.at) / 0.12) * (1 - smR((t - G.tLand) / 0.25))));
              E.snowCapR.setAttribute("opacity", r3(smR((t - G.at) / 0.12) * (1 - smR((t - G.tLand) / 0.25))));
            }
          } else {
            // Pre-collapse (`t < at`): snow is outside on the roof — show ONLY the bowed open steel truss chords & webs inside!
            E.deckL.setAttribute("opacity", 0);
            E.deckR.setAttribute("opacity", 0);
            E.snowCapL.setAttribute("opacity", 0);
            E.snowCapR.setAttribute("opacity", 0);
          }

          // Pre-collapse frost/rust grit shedding from sagging mid-span
          E.grit.forEach((gr, gi) => {
            const active = St.sag > 6 && t < G.at;
            if (!active) { gr.e.setAttribute("opacity", 0); return; }
            const cyc = (t * 0.85 + gi * 0.23) % 1;
            const px = lerp(G.eaveL[0], G.eaveR[0], gr.u);
            const p0 = vfMapPt(St, px < G.hx ? -1 : 1, [px, G.hy0]);
            gr.e.setAttribute("cx", r1(p0[0] + Math.sin(t * 3 + gr.ph) * 4));
            gr.e.setAttribute("cy", r1(p0[1] + cyc * gr.sp));
            gr.e.setAttribute("opacity", r3(0.75 * (1 - cyc)));
          });

          // Falling wet-snow slabs during the V-fold
          E.snowSheets.forEach((sh) => {
            const t0 = G.at + sh.dly;
            if (t < t0 || t > G.tLand + 0.55) { sh.e.setAttribute("opacity", 0); return; }
            const dt = t - t0;
            const ex = sh.side < 0 ? G.eaveL[0] : G.eaveR[0];
            const px0 = lerp(ex, G.hx, sh.u), pStart = vfMapPt(vfState(o, t0), sh.side, [px0, G.hy0 - 10]);
            const x = pStart[0] + sh.vx * dt, y = Math.min(G.landY + 12, pStart[1] + 95 * dt + 0.5 * 1450 * dt * dt);
            const hw = sh.w * 0.5, hh = sh.h * 0.5 * (y >= G.landY ? 0.35 : 1);
            sh.e.setAttribute("d", `M${r1(x - hw)},${r1(y)} Q${r1(x)},${r1(y - hh * 1.4)} ${r1(x + hw)},${r1(y)} Q${r1(x)},${r1(y + hh * 0.5)} ${r1(x - hw)},${r1(y)} Z`);
            sh.e.setAttribute("opacity", r3((1 - smR((t - (G.tLand + 0.15)) / 0.4)) * (1 - settleU)));
          });

          // Landed V-folded steel + sculpted 50-day wet-snow mound + protruding bent truss ribs across the rink
          if (G.hasV && t >= G.tLand - 0.08) {
            const hu = smR((t - (G.tLand - 0.08)) / 0.28);
            const [bx0, by0, bx1, by1] = G.landBox, spanW = bx1 - bx0;
            const midX = G.hx;
            E.vHeapSteel.setAttribute("d", polyR([
              [bx0 - 24, by1 - 8], [bx0 + 18, by0 - 18], [bx0 + spanW * 0.26, by0 + 18],
              [midX, by0 + 52], [bx1 - spanW * 0.26, by0 + 18], [bx1 - 18, by0 - 18], [bx1 + 24, by1 - 8],
            ]));
            // Sculpted multi-hump snowdrift in V-shape (higher at the folded wings, deep V-saddle in the middle over the buried horn!)
            const snPts = [[bx0 - 16, by1 + 4]];
            for (let i = 0; i <= 14; i++) {
              const u = i / 14, x = lerp(bx0 - 8, bx1 + 8, u);
              const wing = Math.abs(u - 0.5) * 2; // 1 at outer wings, 0 at centre V-crease
              const bump = Math.sin(u * 19 + 0.7) * 9 + Math.cos(u * 11) * 6;
              const y = lerp(by0 + 56, by0 - 8, Math.pow(wing, 0.75)) + bump + (i === 0 || i === 14 ? 46 : 0);
              snPts.push([x, Math.min(by1 + 2, y)]);
            }
            snPts.push([bx1 + 16, by1 + 4]);
            E.vHeapSnow.setAttribute("d", polyR(snPts));
            E.vHeapSlush.setAttribute("d", `M${r1(bx0 + 55)},${r1(by1 - 4)} Q${r1(midX)},${r1(by0 + 62)} ${r1(bx1 - 55)},${r1(by1 - 4)} Z`);
            // Bent steel truss chords sticking out of the V-wings
            let rb = `M${r1(bx0 + 22)},${r1(by0 - 12)} L${r1(midX - 38)},${r1(by0 + 48)} M${r1(bx1 - 22)},${r1(by0 - 12)} L${r1(midX + 38)},${r1(by0 + 48)} `;
            for (const f of [0.14, 0.28, 0.72, 0.86]) {
              const rx = lerp(bx0, bx1, f), ry = lerp(by0 + 48, by0 + 4, Math.abs(f - 0.5) * 1.8);
              rb += `M${r1(rx)},${r1(ry + 18)} L${r1(rx + (f < 0.5 ? -18 : 18))},${r1(ry - 16)} `;
            }
            E.vHeapRibs.setAttribute("d", rb);
            E.vHeap.setAttribute("opacity", r3(hu * (1 - settleU * 0.92)));
          } else E.vHeap.setAttribute("opacity", 0);

          // Snow impact billow cloud
          E.snowSpray.forEach((sp) => {
            const t0 = G.tLand - 0.06 + sp.dly;
            if (t < t0 || t > t0 + 2.8) { sp.e.setAttribute("opacity", 0); return; }
            const u = clamp((t - t0) / 2.8, 0, 1), e = 1 - Math.pow(1 - u, 2.4);
            const x = lerp(G.landBox[0], G.landBox[2], sp.u) + sp.dx * e;
            const y = G.landY + sp.dy * e + 28 * u * u;
            sp.e.setAttribute("cx", r1(x));
            sp.e.setAttribute("cy", r1(y));
            sp.e.setAttribute("r", r1(sp.r0 * (0.45 + 1.15 * e)));
            sp.e.setAttribute("opacity", r3(0.78 * (1 - smR((u - 0.35) / 0.65))));
          });

          // Centre scoreboard + red goal horn + muffling sound waves
          if (o.horn && E.hornG) {
            const H = o.horn, hp = hornPosAt(o, t), hw = (H.w ?? 76) / 2;
            E.hornG.setAttribute("transform", `translate(${r1(hp.x)},${r1(hp.y)}) rotate(${r2(hp.tilt)})`);
            E.hornG.setAttribute("opacity", r3(1 - settleU * 0.85));
            E.hornCables.setAttribute("d", `M${r1(hp.x - hw * 0.65)},${r1(hp.topY)} L${r1(hp.x - hw * 0.65)},${r1(hp.y - 18)} M${r1(hp.x + hw * 0.65)},${r1(hp.topY)} L${r1(hp.x + hw * 0.65)},${r1(hp.y - 18)}`);
            E.hornCables.setAttribute("opacity", r3((St.ph >= 2 ? 1 - St.uF : 1) * (1 - settleU)));
            if (H.wireTo) {
              const [wx, wy] = H.wireTo, sagW = 24 + St.uF * 60;
              E.hornWire.setAttribute("d", `M${r1(wx)},${r1(wy)} Q${r1((wx + hp.x) / 2)},${r1((wy + hp.y) / 2 + sagW)} ${r1(hp.x)},${r1(hp.y - 12)}`);
              E.hornWire.setAttribute("opacity", r3(1 - settleU));
            } else E.hornWire.setAttribute("d", "");

            const hornOn = inRngR(H.on ?? true, t) && hp.muffled < 1;
            const amp = hornOn ? 1 - hp.muffled : 0;
            E.hornLed.setAttribute("fill", amp > 0.05 ? "#ff453a" : "#521816");
            E.hornSnow.setAttribute("opacity", r3(hp.muffled));
            if (amp > 0.02) {
              let ad = "";
              for (const dir of [-1, 1]) {
                for (let k = 0; k < 3; k++) {
                  const ph = ((t * 2.4) + k / 3) % 1;
                  // As `hp.muffled` rises 0 -> 1, the horn sound arcs shrink & choke under the snow!
                  const R = (24 + (145 * (1 - 0.72 * hp.muffled)) * ph), half = 0.52 * (1 - 0.35 * hp.muffled);
                  const ay = hp.y - 18;
                  ad += `M${r1(hp.x + dir * R * Math.cos(half))},${r1(ay - R * Math.sin(half))} A${r1(R)},${r1(R)} 0 0,${dir > 0 ? 1 : 0} ${r1(hp.x + dir * R * Math.cos(half))},${r1(ay + R * Math.sin(half))} `;
                }
              }
              E.hornArcs.setAttribute("d", ad);
              E.hornArcs.setAttribute("stroke-width", r2(2.2 + 2.4 * amp));
              E.hornArcs.setAttribute("opacity", r3(0.82 * amp));
            } else E.hornArcs.setAttribute("opacity", 0);
          }
        },
        point(E, o, name, t) {
          if (usesRinkFold(o)) {
            const St = vfState(o, t ?? 0), G = St.G;
            if (name === "sag" || name === "mid" || name === "hinge") return vfMapPt(St, -1, [G.hx, G.hy0]);
            if (name === "horn" && o.horn) { const hp = hornPosAt(o, t ?? 0); return [hp.x, hp.y]; }
          }
          return baseRF.point ? baseRF.point(E, o, name, t) : null;
        },
        _e44b: true,
      };
    }

    // Mount post hook: `crowd` `kill: { under: "<roof_fold id>" }` when `roof_fold` uses `v_fold`
    const FALL_STYLES_R = ["back", "fold", "fwd", "crumple", "knees", "spin"];
    function postRinkCrowdUnder(S) {
      for (const cw of S.crowds || []) {
        const C = cw.C, members = cw.m;
        if (!C || !C.kill || !members || !members.length) continue;
        const waves = Array.isArray(C.kill) ? C.kill : [C.kill];
        const vWaves = waves.filter((W) => W && W.under && (S.objs || []).some((x) => x.o.type === "roof_fold" && x.o.id === W.under && x.o.v_fold));
        if (!vWaves.length) continue;
        const out = (C._kills && C._kills.length === members.length) ? C._kills.slice() : new Array(members.length).fill(null);
        const sd = S.shotDur ?? S.dur;
        for (const W of vWaves) {
          const ob = (S.objs || []).find((x) => x.o.type === "roof_fold" && x.o.id === W.under), rf = ob && ob.o;
          if (!rf) continue;
          const G = vfSpec(rf), pad = W.pad ?? 28, frac = W.frac ?? 1;
          members.forEach((m, i) => {
            if (out[i] != null || ((m.ph * 613.7) % 1) >= frac) return;
            const p = crowdState(C, m, crowdClock(C, G.tLand));
            let tk = vfCrushTime(rf, p.x, p.y, pad);
            if (tk == null && W.at != null) tk = W.at + ((m.ph * 977.31) % 1) * (W.dur ?? 0.8);
            if (tk != null) tk += ((m.ph * 131.7) % 1) * (W.jitter ?? 0.08) - 0.04;
            if (tk != null && sd != null && tk > sd + 0.05) tk = null;
            if (tk != null) {
              const sty = W.style && W.style !== "mix" ? W.style : FALL_STYLES_R[Math.floor(Math.abs(m.ph * 7.13) % FALL_STYLES_R.length)];
              out[i] = { t: crowdClock(C, tk), style: sty, fx: W.fx !== false, dur: W.fall ?? 0.42 };
            }
          });
        }
        hidR(C, "_kills", out);
      }
    }

    // ---------------------------------------------------------------- `crowd_sea` opt-in `kill: { under: "<roof_fold id>" }` (~400 dead on the ice!)
    function seaUnderTimes(E, o, S) {
      if (E._ut44 && E._ut44S === S) return E._ut44;
      const K = o.kill || {}, rfOb = S && (S.objs || []).find((q) => q.o.type === "roof_fold" && q.o.id === K.under);
      const rf = rfOb && rfOb.o, M = new Map();
      if (!rf) return M;
      const all = E.all || E.P || [], pad = K.pad ?? 28, frac = K.frac ?? 1;
      const slabs = (rf.slabs || []).map((s) => {
        const xs = s.poly.map((p) => p[0]), ys = s.poly.map((p) => p[1]);
        const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        const land = s.land || [b[0], 900, b[2], 980];
        const t0 = (rf.at ?? 0) + (s.t ?? 1.0), tl = t0 + (s.hold ?? 0.34) + (s.fall ?? 0.55);
        return { land, tl };
      });
      for (const P of all) {
        const x = P.x0 ?? P.x, y = P.y0 ?? P.y;
        if (hzR((o.id || "sea") + ":" + (P.k ?? 0) + ":u") >= frac) continue;
        let tC = rf.v_fold ? vfCrushTime(rf, x, y, pad) : null;
        if (tC == null) {
          for (const s of slabs) {
            const B = s.land;
            if (x >= B[0] - pad && x <= B[2] + pad && y >= B[1] - pad && y <= B[3] + pad) {
              if (tC == null || s.tl < tC) tC = s.tl;
            }
          }
        }
        if (tC == null && K.at != null) tC = K.at + hzR((P.k ?? 0) + "ua") * (K.dur ?? 0.6);
        if (tC != null) M.set(P, tC + (hzR((P.k ?? 0) + "uj") - 0.5) * 0.10);
      }
      E._ut44S = S;
      return (E._ut44 = M);
    }

    if (OBJ.crowd_sea && !OBJ.crowd_sea._e44bUnder) {
      const baseCS = OBJ.crowd_sea;
      OBJ.crowd_sea = {
        ...baseCS,
        make(g, o, id) {
          const E = baseCS.make(g, o, id);
          if (o && o.kill && o.kill.under && E && E.G) {
            for (const P of E.all || E.P || []) {
              if (P.x0 == null) hidR(P, "x0", P.x);
              if (P.y0 == null) hidR(P, "y0", P.y);
            }
            E.uHeap44 = el("path", { fill: "#282e35", stroke: "none", opacity: 0.86 }, null);
            E.G.insertBefore(E.uHeap44, E.G.firstChild);
            E.uSnow44 = el("path", { fill: "#dce4ec", stroke: "none", opacity: 0.85 }, E.G);
          }
          return E;
        },
        draw(E, o, t, on) {
          if (!(o && o.kill && o.kill.under) || !E || !E.G) return baseCS.draw(E, o, t, on);
          const S = o._stage, all = E.all || E.P || [];
          const UT = on ? seaUnderTimes(E, o, S) : null, K = o.kill || {}, sinkD = K.sink ?? 0.36;
          const dead = new Set();
          let heap = "", snow = "";
          for (const P of all) {
            const x = P.x0 ?? P.x, y0 = P.y0 ?? P.y, tC = UT ? UT.get(P) : null;
            if (tC != null && t >= tC) {
              const a = t - tC, s = P.sz || 12;
              if (K.heap !== false) heap += `M${r1(x - s * 0.28)},${r1(y0)} Q${r1(x)},${r1(y0 - s * 0.18)} ${r1(x + s * 0.28)},${r1(y0)} Z `;
              if (K.snow !== false && a < sinkD + 0.5) {
                const k = Math.sin(Math.PI * clamp(a / (sinkD + 0.5), 0, 1)), rad = Math.max(1.2, s * 0.26 * k);
                snow += `M${r1(x - rad)},${r1(y0 - s * 0.08)} a${r1(rad)},${r1(rad * 0.65)} 0 1,0 ${r1(2 * rad)},0 a${r1(rad)},${r1(rad * 0.65)} 0 1,0 ${r1(-2 * rad)},0 Z `;
              }
              if (a >= sinkD) { dead.add(P); continue; }
              P.x = x;
              P.y = y0 + smR(a / sinkD) * s * 0.82;
              continue;
            }
            P.x = x;
            P.y = y0;
          }
          let saved = null;
          if (dead.size) {
            if (E.L) { saved = E.L.map((Ly) => Ly.rows); E.L.forEach((Ly) => { Ly.rows = Ly.rows.map((row) => row.filter((P) => !dead.has(P))); }); }
            else if (E.P) { saved = E.P; E.P = E.P.filter((P) => !dead.has(P)); }
          }
          try { baseCS.draw(E, o, t, on); } finally {
            if (saved) { if (E.L) E.L.forEach((Ly, i) => { Ly.rows = saved[i]; }); else E.P = saved; }
            for (const P of all) { P.x = P.x0; P.y = P.y0; }
          }
          if (E.uHeap44) {
            E.uHeap44.setAttribute("d", on ? heap : "");
            E.uSnow44.setAttribute("d", on ? snow : "");
          }
        },
        _e44bUnder: true,
      };
    }

    // ================================================================ OBJ `horn_panel` — Rink Control Booth Switch + Resurfacer Battery
    // { type: "horn_panel", id?, x, y (panel centre, stage px), s? (1), battery?: true | [bx, by] (12V resurfacer battery + jumper leads),
    //   wire?: true | [wx, wy] (cable running up toward the centre horn), switchAt?: t, on?: [[t0, t1]] | bool, by?: "<actor>", hand?: 1,
    //   front?, layer?, z? }
    OBJ.horn_panel = {
      make(g, o) {
        const S0 = o._stage;
        if (o.front && S0 && S0.front) S0.front.appendChild(g);
        const E = { G: el("g", {}, g) };
        E.cable = el("path", { fill: "none", stroke: "#1c2026", "stroke-width": 3.2, "stroke-linecap": "round" }, E.G);
        E.leads = el("path", { fill: "none", stroke: "#b82e28", "stroke-width": 2.6, "stroke-linecap": "round" }, E.G);
        E.leadsBlk = el("path", { fill: "none", stroke: "#23272d", "stroke-width": 2.6, "stroke-linecap": "round" }, E.G);
        // Steel control box
        E.box = el("g", {}, E.G);
        el("path", { d: "M-26,-32 L26,-32 L26,28 L-26,28 Z", fill: "#505862", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.box);
        el("path", { d: "M-20,-26 L20,-26 L20,22 L-20,22 Z", fill: "#3b424a", stroke: INK, "stroke-width": 1.4 }, E.box);
        E.ledHalo = el("circle", { cx: 0, cy: -14, r: 12, fill: "#ff3b30", opacity: 0 }, E.box);
        E.led = el("circle", { cx: 0, cy: -14, r: 4.5, fill: "#5a1d1a", stroke: INK, "stroke-width": 1.4 }, E.box);
        // Red horn toggle lever
        el("circle", { cx: 0, cy: 5, r: 6.5, fill: "#23272c", stroke: INK, "stroke-width": 1.6 }, E.box);
        E.lever = el("path", { fill: "#d1322c", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.box);
        // Heavy 12V ice-resurfacer battery
        if (o.battery !== false) {
          E.bat = el("g", {}, E.G);
          el("path", { d: "M-30,-18 L30,-18 L30,20 L-30,20 Z", fill: "#22262b", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.bat);
          el("path", { d: "M-32,-22 L32,-22 L30,-16 L-30,-16 Z", fill: "#363c44", stroke: INK, "stroke-width": 2.0, "stroke-linejoin": "round" }, E.bat);
          // Positive (red) & Negative (grey) terminal clamps
          el("path", { d: "M-19,-28 L-11,-28 L-11,-22 L-19,-22 Z", fill: "#cc2e28", stroke: INK, "stroke-width": 1.5 }, E.bat);
          el("path", { d: "M11,-28 L19,-28 L19,-22 L11,-22 Z", fill: "#7a828c", stroke: INK, "stroke-width": 1.5 }, E.bat);
          el("path", { d: "M-18,-4 L18,-4 L18,8 L-18,8 Z", fill: "#d8cfc0", stroke: INK, "stroke-width": 1.2 }, E.bat);
        }
        E.spark = el("path", { fill: "none", stroke: "#ffe47a", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on, S) {
        if (o.layer === "actors" && S && S.actL && E.G.parentNode !== S.actL) { o.sortable = true; S.actL.appendChild(E.G); }
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const sc = o.s ?? 1, x = o.x ?? 960, y = o.y ?? 620;
        o._z = o.z ?? (y + 30 * sc);
        E.box.setAttribute("transform", `translate(${r1(x)},${r1(y)}) scale(${r2(sc)})`);
        const swOn = o.switchAt != null ? t >= o.switchAt : inRngR(o.on, t);
        const uSw = o.switchAt != null ? smR((t - (o.switchAt - 0.12)) / 0.22) : swOn ? 1 : 0;
        const ly = lerp(14, -6, uSw);
        E.lever.setAttribute("d", `M-4,5 L4,5 L6,${r1(ly)} L-6,${r1(ly)} Z`);
        E.led.setAttribute("fill", swOn ? "#ff453a" : "#5a1d1a");
        E.ledHalo.setAttribute("opacity", swOn ? r3(0.45 + 0.12 * Math.sin(t * 14)) : 0);

        if (E.bat) {
          const [bx, by] = Array.isArray(o.battery) ? o.battery : [x + 56 * sc, y + 34 * sc];
          E.bat.setAttribute("transform", `translate(${r1(bx)},${r1(by)}) scale(${r2(sc)})`);
          E.leads.setAttribute("d", `M${r1(bx - 15 * sc)},${r1(by - 26 * sc)} Q${r1((bx + x) / 2)},${r1(by + 12 * sc)} ${r1(x - 10 * sc)},${r1(y + 26 * sc)}`);
          E.leads.setAttribute("stroke-width", r2(Math.max(1.6, 2.6 * sc)));
          E.leadsBlk.setAttribute("d", `M${r1(bx + 15 * sc)},${r1(by - 26 * sc)} Q${r1((bx + x) / 2 + 10 * sc)},${r1(by + 18 * sc)} ${r1(x + 10 * sc)},${r1(y + 26 * sc)}`);
          E.leadsBlk.setAttribute("stroke-width", r2(Math.max(1.6, 2.6 * sc)));
          if (o.switchAt != null && t >= o.switchAt - 0.04 && t <= o.switchAt + 0.22) {
            const sx = bx - 15 * sc, sy = by - 27 * sc;
            E.spark.setAttribute("d", `M${r1(sx - 9 * sc)},${r1(sy - 7 * sc)} L${r1(sx + 8 * sc)},${r1(sy + 5 * sc)} M${r1(sx + 7 * sc)},${r1(sy - 9 * sc)} L${r1(sx - 6 * sc)},${r1(sy + 7 * sc)}`);
            E.spark.setAttribute("opacity", 0.95);
          } else E.spark.setAttribute("opacity", 0);
        }
        if (o.wire) {
          const [wx, wy] = Array.isArray(o.wire) ? o.wire : [x - 120 * sc, y - 160 * sc];
          E.cable.setAttribute("d", `M${r1(x)},${r1(y - 30 * sc)} Q${r1(lerp(x, wx, 0.45))},${r1(lerp(y, wy, 0.35))} ${r1(wx)},${r1(wy)}`);
          E.cable.setAttribute("stroke-width", r2(Math.max(1.8, 3.2 * sc)));
        } else E.cable.setAttribute("d", "");
      },
      gripPt(o) {
        const sc = o.s ?? 1;
        return [(o.x ?? 960), (o.y ?? 620) + 4 * sc];
      },
      point(E, o, name) {
        const sc = o.s ?? 1, x = o.x ?? 960, y = o.y ?? 620;
        if (name === "battery") return Array.isArray(o.battery) ? o.battery : [x + 56 * sc, y + 34 * sc];
        return [x, y + 4 * sc];
      },
    };

    // Mount pre hook: `horn_panel` `by: "<actor>"` auto-reaches to throw the switch at `switchAt`
    HOOKS.onMount("e044b_rink", {
      pre(S) {
        let seq = 0;
        for (const ob of S.objs || []) {
          const o = ob.o;
          if (!o || o.type !== "horn_panel" || !o.by || o.switchAt == null) continue;
          const A = S.actors && S.actors[o.by];
          if (!A) continue;
          if (!o.id) hidR(o, "id", `__hp44_${seq++}`);
          const hand = o.hand ?? 1, ts = o.switchAt;
          const add = [
            { t: Math.max(0, ts - 0.32), grip: { obj: o.id, hand, blend: 0.24, elbow: "down" }, _auto: true, _hp44: o.id },
            { t: ts + 0.25, grip: null, _auto: true, _hp44: o.id },
          ];
          A.do = [...(A.do || []).filter((q) => q._hp44 !== o.id), ...add].sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
        }
      },
      post(S) {
        try { postRinkCrowdUnder(S); } catch (e) { /* safe */ }
      },
    });

    E44.rink = { vfSpec, vfState, sagPxAt, hornPosAt, vfCrushTime };
  }
