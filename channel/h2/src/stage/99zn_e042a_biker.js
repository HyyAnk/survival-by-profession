  // ================================================================ H2-E042 ENGINE PASS A (stage, 2026-12-02, no motion level)
  // Outlaw Biker kit — guide/vehicles.md "Cruiser & flatbed ramp (H2-E042)", guide/set-pieces.md "H2-E042 items (pass A)".
  // Strictly additive (new kinds, object types & opt-in keys only — zero change to existing shots):
  //   · 3-D vehicle `cruiser`: heavy custom outlaw motorcycle (wb 96, tall raked forks, wide bars, teardrop tank, V-twin / electric drive,
  //     dual wrapped exhaust, removable leather saddlebags / crash bars / rack via `stripped`, `baffle`, `chalk` 3 bars on tank, `bent`,
  //     `wobble` tank-slapper on landing, `rack_gun`). Works with motion-27 steps (`mount`/`dismount`/`jump`/`skid`/`wheelie`) + motion-52 `saddle52`.
  //   · 3-D vehicle `flatbed_ramp`: highway flatbed tow truck with tilted steel rollback deck (`ramp: 0..1`, default 0.72) for Day 1 launch.
  //   · `sight_hud { style: "green_dot" }`: crossbow green-dot optic HUD with drop stadia, breathing sway, heartbeat, hold & shot jolt.
  //   · OBJ `bolt_cam`: Cold Open arrow-cam — close-up spinning steel crossbow bolt with white vanes, air-shear speed lines & passing wrecks.
  //   · Workshop / story micro-objects: `weld_arc`, `lathe`, `stair_funnel`, `chalk_bars`, `ricochet`.
  //   · `H2Stage.E042A.events(S)` → foley.mjs.
  {
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const f2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hid42 = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const rnd42 = (s) => (hash(String(s)) % 100003) / 100003;
    const onRange42 = (r, t) => r === true || (typeof r === "number" ? t >= r : Array.isArray(r) && r.some((w) => Array.isArray(w) ? t >= w[0] && t <= (w[1] ?? 1e9) : t >= w));
    const kv42 = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);

    // ================================================================ 1. 3-D VEHICLE `cruiser` (Motion 27 two-wheeler extension)
    if (V24 && V24.kit && V24.KIND && !V24.KIND.cruiser) {
      const K3 = V24.kit, { TT2, Tl, Tpiv, RYl, RZl, loft, box, ring8, N8, circ, cylX, plateXY, shift, lampQ, wheelSet, cab, interior, mirrorArm, polyD, circD, PLASTIC, CHROME, TYRE } = K3;
      const Q = {
        wb: 96, rF: 19, rR: 18, tw: 9, seatY: 42, col: "#1f2125", lamp: "head", stand: 12,
        head: [-22, 46], hipX: -14, peg: [16, 17], pil: [-37, 46], pilPeg: [-24, 20], barsOff: [-11, 10], lean: 4, cruiser: true,
      };
      if (V24.TW) V24.TW.cruiser = Q;
      const xF = Q.wb / 2, xR = -Q.wb / 2, hd = [xF + Q.head[0], Q.rF + Q.head[1], 0];
      const headT = (o, t, P) => Tpiv(RYl(-(P.steer || 0) * 1.15 * D2R), [hd[0], 0, 0]);
      const Kc = {
        twoW: true, TW: Q, L: Q.wb + Q.rF + Q.rR, W: 26, halfW: 13, foot: [xR - Q.rR, xF + Q.rF, -13, 13], wb: Q.wb, pivot: [0, 0, 0],
        vib: 0.45, sinkDepth: 10, color: Q.col,
        seats: { driver: [-14, Q.seatY - 12, 0], pillion: [-37, Q.seatY - 9, 0] },
        seatPose: { driver: "tw_moto", pillion: "tw_pillion" }, front: [],
        points: { front: [xF + Q.rF, Q.rF, 0], rear: [xR - Q.rR, Q.rR, 0], seat: [-14, Q.seatY, 0], bars: [hd[0] - 11, hd[1] + 10, 0], rearC: [xR, 0, 0], frontC: [xF, 0, 0] },
        exhaust: { p: [xR - 10, Q.rR * 0.8, 10], back: 18, up: 0.35, size: 0.75 },
        beam: [xF + 14, 24], smokeAt: [0, 30, 0], xF, xR, hd,
        build(o) {
          const col = o.color || (o.electric ? "#7c8288" : Q.col);
          const stripped = !!o.stripped, elec = !!o.electric, baffled = !!o.baffle;
          const parts = [], lines = [], steel = (c, w) => ({ col: c || "#2a2d31", w: w || 2.4, inkW: 1.6 });
          const front = (M, mat, dec) => parts.push({ M, mat, dec, T: headT });
          // tall raked dual front forks + triple tree + wide swept cruiser handlebars
          const fork = [[xF, Q.rF, 0], [hd[0], hd[1], 0]];
          lines.push({ pts: [fork.map((p) => [p[0], p[1], -5]), fork.map((p) => [p[0], p[1], 5])], st: steel(elec ? "#3c4046" : "#b8bfc6", 2.9), T: headT });
          const bar = [[hd[0] - 12, hd[1] + 11, -28], [hd[0] - 4, hd[1] + 10, -11], [hd[0] - 2, hd[1] + 9, 0], [hd[0] - 4, hd[1] + 10, 11], [hd[0] - 12, hd[1] + 11, 28]];
          lines.push({ pts: [bar], st: steel("#1b1d20", 2.5), T: headT });
          // round headlamp + front cruiser fender
          front(shift(cylX(5.8, -3.5, 3.5, 12), [hd[0] + 6, hd[1] - 5, 0]), { fill: elec ? "#2c3035" : "#222428", lw: 1.5 }, [
            { p: circ(12, (a) => [3.7, Math.cos(a) * 4.8, Math.sin(a) * 4.8]).map((p) => [p[0] + hd[0] + 6, p[1] + hd[1] - 5, p[2]]), n: [1, 0, 0], role: "head", halo: 13, stroke: INK, sw: 0.6 },
          ]);
          front(plateXY([xF - Q.rF * 0.95, Q.rF * 1.48], [xF + Q.rF * 0.72, Q.rF * 1.4], 1.8, -4.8, 4.8), { fill: col, lw: 1.3 });
          // sculpted teardrop fuel tank + optional 3 diagonal white chalk bars (Nora / Old Mac's silent bike)
          const tankY = Q.seatY + 3;
          const tDec = [];
          if (o.chalk) {
            for (const s of [-1, 1]) {
              for (let k = 0; k < 3; k++) {
                const bx = 2 + k * 5.2;
                tDec.push({ p: [[bx, tankY - 1, s * 10.6], [bx + 3.2, tankY + 6.5, s * 10.6]], n: [0, 0, s], open: true, stroke: "#f6f4ee", sw: 2.0 });
              }
            }
          } else {
            for (const s of [-1, 1]) tDec.push({ p: [[2, tankY + 2, s * 10.4], [hd[0] - 10, tankY + 5.5, s * 10.4]], n: [0, 0, s], open: true, stroke: "#4a4f57", sw: 1.1 });
          }
          parts.push({
            M: loft([
              ring8(-4, hd[0] - 5, -9, 9, tankY - 7, 7, 3),
              ring8(-2, hd[0] - 8, -10.4, 10.4, tankY + 3, 8, 5),
              ring8(2, hd[0] - 12, -6.5, 6.5, tankY + 8.5, 6, 4),
            ], N8),
            mat: { fill: col, lw: 2.0 }, dec: tDec,
          });
          // low stepped cruiser saddle (driver scoop + pillion pad)
          parts.push({ M: loft([ring8(-44, -2, -8, 8, Q.seatY - 3, 4, 6), ring8(-44, -4, -8.5, 8.5, Q.seatY + 2.5, 5, 7)], N8), mat: { fill: "#17181b", lw: 1.6 } });
          // rear fender + tail lamp (red)
          parts.push({ M: loft([ring8(xR - 2, -32, -7, 7, Q.rR + 10, 2, 7), ring8(xR + 2, -34, -6.5, 6.5, Q.seatY - 2, 3, 7)], N8), mat: { fill: col, lw: 1.6 }, dec: [lampQ(xR - 2.2, Q.rR + 12, Q.rR + 16.5, -4, 4, -1, "tail", 9)] });
          // engine block: V-twin cylinders + round chrome air cleaner (or enclosed hybrid belt-drive casing when electric: true)
          if (elec) {
            parts.push({ M: box(-18, 20, Q.rR - 1, Q.seatY - 7, -8.5, 8.5, 4, 4), mat: { fill: "#2e3238", lw: 1.8 }, dec: [{ p: [[-10, Q.rR + 6, 8.7], [12, Q.rR + 6, 8.7], [12, Q.rR + 15, 8.7], [-10, Q.rR + 15, 8.7]], n: [0, 0, 1], fill: "#4b525a", stroke: INK, sw: 0.6 }] });
          } else {
            parts.push({
              M: loft([ring8(-18, 22, -9.5, 9.5, Q.rR - 1, 5, 5), ring8(-14, 24, -8.5, 8.5, Q.seatY - 5, 6, 5)], N8),
              mat: { fill: "#2e3136", lw: 1.8 },
              dec: [
                { p: circ(10, (a) => [4 + 6.2 * Math.cos(a), Q.rR + 13 + 6.2 * Math.sin(a), 9.7]), n: [0, 0, 1], fill: CHROME, stroke: INK, sw: 0.7 },
                { p: [[-12, Q.rR + 8, 9.6], [16, Q.rR + 14, 9.6]], n: [0, 0, 1], open: true, stroke: "#6f767e", sw: 0.9 },
                { p: [[-10, Q.rR + 16, 9.6], [18, Q.rR + 21, 9.6]], n: [0, 0, 1], open: true, stroke: "#6f767e", sw: 0.9 },
              ],
            });
          }
          // swing arm + twin rear shocks (sagged slightly when bent: true)
          const shY = o.bent ? Q.seatY - 12 : Q.seatY - 7;
          lines.push({ pts: [[[xR, Q.rR, -7], [-10, Q.rR + 4, -7]], [[xR, Q.rR, 7], [-10, Q.rR + 4, 7]], [[xR + 2, Q.rR + 2, -7], [-26, shY, -7]], [[xR + 2, Q.rR + 2, 7], [-26, shY, 7]]], st: steel("#2a2d31", 2.3) });
          // dual wrapped exhaust pipes (skipped when electric: true)
          if (!elec) {
            const pCol = baffled ? "#464a50" : "#5c574d";
            parts.push({ M: shift(cylX(3.3, xR - 10, 10, 10), [0, Q.rR * 0.78, 10.2]), mat: { fill: pCol, smooth: true, lw: 1.3 } });
            parts.push({ M: shift(cylX(2.9, xR - 8, 8, 10), [0, Q.rR * 1.18, 10.4]), mat: { fill: pCol, smooth: true, lw: 1.2 } });
            if (!baffled) {
              // heat-wrap stripes along open pipes
              lines.push({ pts: [[-36, -28, -20, -12, -4].map((x) => [[x, Q.rR * 0.65, 13.5], [x + 3, Q.rR * 0.95, 13.5]])].flat(), st: steel("#2c2a27", 1.1) });
            }
          }
          // removable outlaw gear (hidden when stripped: true for Day 51-55 ten-metre bridge jump)
          if (!stripped) {
            // leather saddlebags flanking the rear wheel
            for (const s of [-1, 1]) {
              parts.push({
                M: box(xR - 4, xR + 24, Q.rR + 4, Q.rR + 22, s > 0 ? 8.5 : -17.5, s > 0 ? 17.5 : -8.5, 3, 3),
                mat: { fill: "#1b1c1f", lw: 1.5 },
                dec: [{ p: [[xR - 2, Q.rR + 16, s * 17.7], [xR + 22, Q.rR + 16, s * 17.7]], n: [0, 0, s], open: true, stroke: "#484c52", sw: 1.0 }],
              });
            }
            // front engine crash bars + rear steel luggage rack
            lines.push({ pts: [[[22, Q.rR + 14, -17], [22, Q.rR - 1, -17], [16, Q.rR - 1, -9]], [[22, Q.rR + 14, 17], [22, Q.rR - 1, 17], [16, Q.rR - 1, 9]], [[xR - 8, Q.seatY - 1, -8], [xR - 8, Q.seatY - 1, 8], [-38, Q.seatY - 1, 8], [-38, Q.seatY - 1, -8]]], st: steel("#9ca3aa", 2.0) });
            if (o.rack_gun) {
              parts.push({ M: box(xR - 2, xR + 20, Q.rR + 21, Q.rR + 26, 9, 15, 1, 1), mat: { fill: "#383b40", lw: 1.2 } });
            }
          }
          // spoked cruiser tyres (fat rear tyre)
          const half = (x, r, steer, tw) => [{ x, r, w: tw / 2, z: tw / 4, steer, spokes: 8, rimK: 0.62 }, { x, r, w: tw / 2, z: -tw / 4, steer, spokes: 8, rimK: 0.62 }];
          const wheels = wheelSet([...half(xF, Q.rF, 1, 7.6), ...half(xR, Q.rR, 0, 10.2)], o.tyre || TYRE, o.rims || "#b8bfc6");
          for (const w of wheels) if (w.steer) w.headX = hd[0];
          return {
            parts, lines, wheels,
            extra(E, o2, t, P, D) {
              if (V24.tw27Extra) V24.tw27Extra(E, o2, t, P, D, Kc);
              // open-pipe heavy exhaust puffs when unbaffled & running (Day 0-5 & Day 53-55 open throttle!)
              if (!o2.baffle && !o2.electric && P.run && Math.abs(P.v) > 10) {
                const ex = P.spt([xR - 12, Q.rR * 0.85, 11]);
                for (let k = 0; k < 4; k++) {
                  const age = (t * 2.8 + k / 4) % 1;
                  D.fx.push({ d: circD([ex[0] - P.face * age * 46 * P.s, ex[1] - age * 14 * P.s], (3.2 + 9 * age) * P.s), fill: "#5a5d62", op: 0.42 * (1 - age), stroke: "none", sw: 0 });
                }
              }
            },
          };
        },
      };
      V24.KIND.cruiser = Kc;
      VEH.cruiser = {
        L: Kc.L, seats: { driver: [-14, -46], pillion: [-37, -46] }, seatPose: { driver: "sit_chair", pillion: "sit_chair" },
        wheels: [[-xF, Q.rR], [xF, Q.rF]], twoW: true,
        crushGeo: { nose: xF + Q.rF + 4, tail: -xF - Q.rR - 4, wf: xF, wr: -xF, half: 12, cl: Kc.L / 2, ch: Q.rF + 6 },
      };
      Object.defineProperty(VEH.cruiser, "m24seats", { value: ["driver", "pillion"], enumerable: false, configurable: true });

      // ================================================================ 2. 3-D VEHICLE `flatbed_ramp` (Day 1 flatbed tow-truck launch ramp)
      if (!V24.KIND.flatbed_ramp) {
        const W2 = 60, Lf = 450;
        const rampDeg = (o, t) => clamp(kv42(o.ramp, t, 0.72), 0, 1) * 16.5;
        const rampT = (o, t) => Tpiv(RZl(rampDeg(o, t) * D2R), [-185, 36, 0]); // tilts back edge down to ground, nose up
        V24.KIND.flatbed_ramp = {
          L: Lf, W: 2 * W2, halfW: W2, foot: [-222, 224, -W2, W2], wb: 266, pivot: [0, 0, 0], vib: 0.45, sinkDepth: 16, color: "#c97a24",
          seats: { driver: [148, 52, -26], passenger: [148, 52, 26] }, seatPose: { driver: "drive", passenger: "sit_chair" }, front: [], cabin: [148, 76, 0],
          points: { nose: [224, 34, 0], tail: [-222, 10, 0], roof: [148, 134, 0], ramp_foot: [-220, 4, 0], ramp_lip: [74, 88, 0], door: (o) => [146, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (W2 + 14)] },
          exhaust: { p: [84, 130, -W2 + 8], back: 8, up: 1.2 }, beam: [224, 48], smokeAt: [190, 68, 0],
          build(o) {
            const col = o.color || "#c97a24", parts = [], lines = [], steel = "#525860", dk = "#272a2e";
            // chassis frame rails + cab bonnet + cab glass house + amber beacon bar
            parts.push({ M: box(-198, 218, 22, 36, -W2 + 8, W2 - 8, 4, 4), mat: { fill: dk, lw: 1.5 } });
            parts.push({
              M: loft([ring8(168, 222, -W2 + 4, W2 - 4, 30, 8, 0), ring8(168, 218, -W2 + 5, W2 - 5, 74, 10, 0)], N8),
              mat: { fill: col, lw: 1.8 },
              dec: [
                lampQ(221.8, 38, 52, -W2 + 8, -W2 + 20, 1, "head", 12), lampQ(221.8, 38, 52, W2 - 20, W2 - 8, 1, "head", 12),
                { p: [[221.8, 38, -32], [221.8, 38, 32], [221.8, 66, 32], [221.8, 66, -32]], n: [1, 0, 0], fill: "#2b2f33", stroke: INK, sw: 0.7 },
              ],
            });
            cab(parts, o, { x0: 94, x1: 170, w: W2 - 2, y0: 32, belt: 76, roof: 130, xr: 152, tum: 4, col, door: [104, 166], mull: [], rearGlass: true, gcf: 6, gcr: 2, roofC: col });
            // amber roof beacon bar
            parts.push({ M: box(118, 134, 130, 138, -28, 28, 2, 2), mat: { fill: "#2b2e33", lw: 1.3 }, dec: [{ p: [[120, 138.2, -25], [132, 138.2, -25], [132, 138.2, 25], [120, 138.2, 25]], n: [0, 1, 0], role: "amber", halo: 16 }] });
            // tilted rollback steel flatbed deck (hinged near rear axle: tilts up at front, rear edge meets ground!)
            parts.push({
              M: box(-220, 84, 34, 44, -W2 - 2, W2 + 2, 2, 0),
              T: rampT,
              mat: { fill: steel, lw: 1.8 },
              dec: [
                { p: [[-216, 44.3, -W2 + 4], [80, 44.3, -W2 + 4], [80, 44.3, W2 - 4], [-216, 44.3, W2 - 4]], n: [0, 1, 0], fill: "#626972", stroke: INK, sw: 0.6 },
                { p: [[-218, 36, W2 + 2.2], [82, 36, W2 + 2.2], [82, 43, W2 + 2.2], [-218, 43, W2 + 2.2]], n: [0, 0, 1], fill: "#d49a2a", stroke: INK, sw: 0.5 },
                { p: [[-218, 36, -W2 - 2.2], [82, 36, -W2 - 2.2], [82, 43, -W2 - 2.2], [-218, 43, -W2 - 2.2]], n: [0, 0, -1], fill: "#d49a2a", stroke: INK, sw: 0.5 },
              ],
            });
            // tapered steel tail ramp lip at back of rollback deck
            parts.push({ M: plateXY([-238, 34], [-218, 42], 3.5, -W2, W2), T: rampT, mat: { fill: "#40454c", lw: 1.4 } });
            // steel headboard + winch drum at front of bed
            parts.push({ M: box(76, 84, 44, 96, -W2 + 4, W2 - 4, 1, 1), T: rampT, mat: { fill: dk, lw: 1.5 } });
            for (const s of [-1, 1]) mirrorArm(parts, 162, 84, W2 + 4, s, PLASTIC);
            interior(o, parts, lines, { rows: [{ x: 136 }], sz: 28, sw: 28, y0: 46, h: 40, dx0: 158, dx1: 168, dy: 76, dz: W2 - 6 });
            const wheels = wheelSet([
              { x: 164, r: 24, w: 20, z: W2 - 12, steer: 1, spokes: 6 }, { x: 164, r: 24, w: 20, z: -W2 + 12, steer: 1, spokes: 6 },
              { x: -104, r: 24, w: 24, z: W2 - 14, spokes: 6 }, { x: -104, r: 24, w: 24, z: -W2 + 14, spokes: 6 },
            ], o.tyre || TYRE, o.rims || "#aeb5bc");
            return { parts, lines, wheels };
          },
        };
        VEH.flatbed_ramp = { L: Lf, seats: { driver: [148, -60], passenger: [148, -60] }, wheels: [[-104, 24], [164, 24]] };
        Object.defineProperty(VEH.flatbed_ramp, "m24seats", { value: ["driver", "passenger"], enumerable: false, configurable: true });
        // always render flatbed_ramp in 3-D (no flat 2-D drawing)
        const Fv = OBJ.vehicle, mkV = Fv.make;
        Fv.make = (g, o, id) => { if (o && o.type === "vehicle" && o.kind === "flatbed_ramp" && o.mesh == null) hid42(o, "mesh", true); return mkV(g, o, id); };
      }
    }

    // ================================================================ 3. `sight_hud { style: "green_dot" }` (Cold Open & Crossbow optic)
    if (OBJ.sight_hud) {
      const shPrev = OBJ.sight_hud, mk0 = shPrev.make, dr0 = shPrev.draw;
      shPrev.make = (g, o, id) => {
        if (!o || o.style !== "green_dot") return mk0(g, o, id);
        const S = o._stage, host = S && S.cam && S.cam.parentNode, R = o.r ?? 440, cx = 960, cy = 540;
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const uid = "gd42_" + String(id || "s").replace(/[^a-zA-Z0-9_-]/g, "");
        const defs = el("defs", {}, svg);
        // dark optic tube bezel vignette
        const vg = el("radialGradient", { id: uid + "vg", cx: 0.5, cy: 0.5, r: 0.5 }, defs);
        for (const [of, c, a] of [[0.72, "#000", 0], [0.90, "#05120a", 0.52], [1, "#000", 0.96]]) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, vg);
        const dotG = el("radialGradient", { id: uid + "dot", cx: 0.5, cy: 0.5, r: 0.5 }, defs);
        const col = o.color || "#3cff72";
        for (const [of, c, a] of [[0, "#eaffef", 1], [0.22, col, 0.95], [0.55, col, 0.35], [1, col, 0]]) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, dotG);
        const hole = `M${cx - R},${cy} A${R},${R} 0 1,0 ${cx + R},${cy} A${R},${R} 0 1,0 ${cx - R},${cy} Z`;
        el("circle", { cx, cy, r: R + 2, fill: `url(#${uid}vg)` }, svg);
        // subtle emerald glass tint across lens
        el("circle", { cx, cy, r: R, fill: "#10321b", opacity: 0.1 }, svg);
        el("path", { d: `M-20,-20 L1940,-20 L1940,1100 L-20,1100 Z ${hole}`, fill: "#060708", "fill-rule": "evenodd" }, svg);
        // matte hooded bezel ring
        el("circle", { cx, cy, r: R + 6, fill: "none", stroke: "#1c2024", "stroke-width": 14 }, svg);
        const rg = el("g", {}, svg);
        // fine crossbow drop-reticle lines + horizontal stadia ticks (no numbers)
        el("path", { d: `M${cx - R},${cy} L${cx - 56},${cy} M${cx + 56},${cy} L${cx + R},${cy} M${cx},${cy + 42} L${cx},${cy + R}`, stroke: "#0c0f0d", "stroke-width": 3.4, fill: "none", opacity: 0.85 }, rg);
        let stadia = "";
        for (const [dy, w] of [[42, 46], [96, 34], [156, 24], [220, 16]]) stadia += `M${cx - w},${cy + dy} L${cx + w},${cy + dy} `;
        el("path", { d: stadia, stroke: "#0c0f0d", "stroke-width": 2.6, fill: "none", opacity: 0.85 }, rg);
        // glowing green optic dot + soft bloom + small illuminated green ticks
        const dg = el("g", {}, rg);
        el("circle", { cx, cy, r: o.halo ?? 26, fill: `url(#${uid}dot)` }, dg);
        el("circle", { cx, cy, r: o.dotR ?? 6.5, fill: col, stroke: "#d9ffe2", "stroke-width": 1.4 }, dg);
        el("path", { d: `M${cx - 34},${cy} L${cx - 16},${cy} M${cx + 16},${cy} L${cx + 34},${cy} M${cx},${cy + 16} L${cx},${cy + 32}`, stroke: col, "stroke-width": 2.2, opacity: 0.85 }, dg);
        const fl = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#e6fff0", opacity: 0 }, svg);
        return { svg, rg, dg, fl, greenDot: true, cx, cy };
      };
      shPrev.draw = (E, o, t, on, S) => {
        if (!E || !E.greenDot) return dr0(E, o, t, on, S);
        E.svg.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        // breathing sway + heartbeat + breath hold + bolt-release jolt (matches rifle sight_hud grammar!)
        const hold = (o.hold || []).some((r) => t >= r[0] && t <= r[1]);
        const swayAmp = (o.sway ?? 18) * (hold ? 0.16 : 1);
        let sx = swayAmp * Math.sin(t * 1.5), sy = swayAmp * 0.55 * Math.sin(t * 3.0 + 0.4);
        if (o.bpm || o.beats) {
          const beats = o.beats || (() => { const out = [], step = 60 / (o.bpm || 72); for (let bt = 0; bt < 30; bt += step) out.push(bt); return out; })();
          for (const bt of beats) { const u = t - bt; if (u >= 0 && u < 0.28) sy -= (o.beat ?? 5) * (Math.exp(-u * 26) * Math.sin(u * 45)); }
        }
        let jx = 0, jy = 0, flOp = 0;
        if (o.fire != null) {
          const u = t - o.fire;
          if (u >= 0 && u < 0.35) {
            const k = Math.exp(-u * 14) * Math.sin(u * 38);
            jy = -28 * k; jx = 8 * k;
            if (o.flash && u < 0.08) flOp = 0.55 * (1 - u / 0.08);
          }
        }
        E.rg.setAttribute("transform", `translate(${f1(sx + jx)},${f1(sy + jy)})`);
        const pulse = 0.92 + 0.08 * Math.sin(t * 11);
        E.dg.setAttribute("opacity", f3(pulse));
        E.fl.setAttribute("opacity", f3(flOp));
      };
    }

    // ================================================================ 4. OBJ `bolt_cam` (Cold Open Arrow-Cam tracking shot)
    if (!OBJ.bolt_cam) {
      OBJ.bolt_cam = {
        make(g, o) {
          const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
          const root = el("g", {}, g);
          const passG = el("g", {}, root);
          const streaks = Array.from({ length: 18 }, () => el("path", { fill: "none", stroke: "#eef4f8", "stroke-linecap": "round", opacity: 0 }, root));
          const boltG = el("g", {}, root);
          // steel shaft + broadhead tip + 3 spinning white fletching vanes
          const shadow = el("path", { fill: "none", stroke: "#0d0f12", "stroke-linecap": "round", opacity: 0.35 }, boltG);
          const shaft = el("path", { fill: "#282c32", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, boltG);
          const sheen = el("path", { fill: "none", stroke: "#9aa4ae", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.8 }, boltG);
          const tip = el("path", { fill: "#cfd6dc", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, boltG);
          const tipEdge = el("path", { fill: "#f4f8fb", opacity: 0.85 }, boltG);
          const vanes = Array.from({ length: 3 }, () => el("path", { fill: o.vanes || "#f5f4ee", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, boltG));
          const wake = el("path", { fill: "none", stroke: "#e2edf4", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, boltG);
          const passEls = (o.pass || []).map((p) => ({
            p,
            g: el("g", { opacity: 0 }, passG),
            body: null,
          }));
          for (const pe of passEls) {
            const c = pe.p.color || "#3a4048";
            // blurred wrecked car silhouette zipping past camera
            el("path", { d: "M-240,40 L-230,-30 L-130,-95 L90,-95 L165,-30 L245,-15 L255,40 Z", fill: c, stroke: INK, "stroke-width": 3.5, "stroke-linejoin": "round" }, pe.g);
            el("path", { d: "M-120,-84 L80,-84 L135,-34 L-160,-34 Z", fill: "#1b2228", opacity: 0.72 }, pe.g);
          }
          return { root, passEls, streaks, boltG, shadow, shaft, sheen, tip, tipEdge, vanes, wake };
        },
        draw(E, o, t, on) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          const t0 = o.at ?? 0, dur = Math.max(0.2, o.dur ?? 2.0), u = clamp((t - t0) / dur, 0, 1);
          if (t < t0 || (o.hit != null && t > o.hit + 0.08)) { E.root.setAttribute("opacity", 0); return; }
          const dir = o.dir ?? 1, s = o.s ?? 1;
          const x0 = o.from ? o.from[0] : (dir > 0 ? 520 : 1400), y0 = o.from ? o.from[1] : 560;
          const x1 = o.to ? o.to[0] : (dir > 0 ? 1160 : 760), y1 = o.to ? o.to[1] : 510;
          const cx = lerp(x0, x1, smooth(u)), cy = lerp(y0, y1, smooth(u)) + Math.sin(t * 28) * 3.5;
          const ang = (o.ang ?? (Math.atan2(y1 - y0, x1 - x0) / D2R)) + Math.sin(t * 19) * 0.8;
          // perspective bolt geometry: thicker near the tail (camera-close), tapering sharply forward to broadhead tip
          E.boltG.setAttribute("transform", `translate(${f1(cx)},${f1(cy)}) rotate(${f2(ang)}) scale(${f2(s * dir)},${f2(s)})`);
          E.shadow.setAttribute("d", "M-260,12 L190,4"); E.shadow.setAttribute("stroke-width", "12");
          E.shaft.setAttribute("d", "M-240,-10 L145,-4.5 L145,4.5 L-240,10 Z");
          E.sheen.setAttribute("d", "M-230,-4.5 L140,-2");
          E.tip.setAttribute("d", "M140,-14 L216,0 L140,14 L154,0 Z");
          E.tipEdge.setAttribute("d", "M154,-6 L210,0 L154,0 Z");
          // 3 spinning white fletching vanes near tail (-230..-130)
          const spin = t * (o.spin ?? 22);
          for (let i = 0; i < 3; i++) {
            const ph = spin + (i * Math.PI * 2) / 3, h = Math.sin(ph) * 44, vis = Math.abs(h) > 3;
            E.vanes[i].setAttribute("opacity", vis ? f2(0.75 + 0.25 * Math.abs(Math.sin(ph))) : 0);
            if (vis) E.vanes[i].setAttribute("d", `M-232,${f1(Math.sign(h) * 8)} L-214,${f1(h)} L-144,${f1(h * 0.78)} L-134,${f1(Math.sign(h) * 6)} Z`);
          }
          // trailing air-shear wake + background speed lines
          E.wake.setAttribute("d", `M-246,-18 L-480,${f1(-24 + Math.sin(t * 40) * 4)} M-246,18 L-460,${f1(22 - Math.sin(t * 36) * 4)}`);
          E.wake.setAttribute("opacity", "0.52");
          const sp = (o.speed ?? 1) * 2600;
          E.streaks.forEach((st, i) => {
            const r1 = rnd42("bs" + i), r2 = rnd42("by" + i), len = 140 + 260 * r1;
            const px = ((r1 * 2400 - dir * t * sp * (0.7 + 0.6 * r2)) % 2400 + 2400) % 2400 - 240;
            const py = 120 + r2 * 840;
            st.setAttribute("d", `M${f1(px)},${f1(py)} L${f1(px - dir * len)},${f1(py + (y1 - y0) * 0.04)}`);
            st.setAttribute("stroke-width", f1(1.4 + 2.2 * r1));
            st.setAttribute("opacity", f2(0.22 + 0.35 * r1));
          });
          // passing wrecked cars zipping past in foreground/midground
          for (const pe of E.passEls) {
            const pt0 = pe.p.t ?? 0.3, pd = pe.p.dur ?? 0.32, pu = (t - pt0) / pd;
            if (pu < 0 || pu > 1) { pe.g.setAttribute("opacity", 0); continue; }
            const px = lerp(dir > 0 ? 2260 : -340, dir > 0 ? -380 : 2300, pu);
            const py = pe.p.y ?? 760, ps = pe.p.s ?? 1.45;
            pe.g.setAttribute("opacity", f2(0.88 * Math.sin(pu * Math.PI)));
            pe.g.setAttribute("transform", `translate(${f1(px)},${f1(py)}) scale(${f2(ps)})`);
          }
        },
      };
    }

    // ================================================================ 5. WORKSHOP & STORY MICRO-OBJECTS
    // ---- OBJ `weld_arc`: blinding blue-white welding arc + gravity-arcing sparks (Day 2, 5, 7, 23)
    if (!OBJ.weld_arc) {
      OBJ.weld_arc = {
        make(g, o) {
          const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
          const root = el("g", {}, g), uid = "wa42_" + Math.floor(rnd42(String(o.id || "w") + (o.x || 0)) * 1e6);
          const defs = el("defs", {}, root), gr = el("radialGradient", { id: uid }, defs);
          for (const [of, c, a] of [[0, "#ffffff", 1], [0.2, "#bfe8ff", 0.85], [0.55, "#4da6ff", 0.35], [1, "#2a76ff", 0]]) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr);
          const halo = el("circle", { fill: `url(#${uid})`, opacity: 0 }, root);
          const core = el("path", { fill: "#ffffff", stroke: "#8ed4ff", "stroke-width": 1.2, opacity: 0 }, root);
          const sparks = Array.from({ length: o.sparks ?? 16 }, () => el("path", { fill: "none", "stroke-linecap": "round", opacity: 0 }, root));
          return { root, halo, core, sparks };
        },
        draw(E, o, t, on, S) {
          const lit = on && onRange42(o.on ?? true, t);
          if (!lit) { E.halo.setAttribute("opacity", 0); E.core.setAttribute("opacity", 0); E.sparks.forEach((e) => e.setAttribute("opacity", 0)); return; }
          let x = o.x ?? 960, y = o.y ?? 640;
          if (o.follow && S && S.actors && S.actors[o.follow]) {
            const A = S.actors[o.follow], c = A.cur;
            if (c && A.J && A.J.hand && A.J.hand[1]) {
              const hs = (c.rideS || c.sNow || 1) * ((A.spec && A.spec.height) || 1), f = c.face || 1, h = A.J.hand[1], e = A.J.elbow[1];
              const vx = h[0] - e[0], vy = h[1] - e[1], L = Math.hypot(vx, vy) || 1;
              x = c.x + f * (h[0] + (vx / L) * 20) * hs; y = c.y + (h[1] + (vy / L) * 20) * hs;
            }
          }
          const sc = (o.size ?? 1) * (o.s || (S ? scaleAt(S.plate, y, x) : 1));
          const flk = 0.65 + 0.35 * Math.sin(t * 73) * Math.cos(t * 41);
          E.halo.setAttribute("cx", f1(x)); E.halo.setAttribute("cy", f1(y)); E.halo.setAttribute("r", f1(58 * sc * (0.85 + 0.3 * flk))); E.halo.setAttribute("opacity", f2(0.82 * flk));
          // spiky bright arc star
          let sd = "";
          for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + t * 9, r = (i % 2 ? 5.5 : 15 + 7 * flk) * sc; sd += (i ? "L" : "M") + f1(x + Math.cos(a) * r) + "," + f1(y + Math.sin(a) * r); }
          E.core.setAttribute("d", sd + "Z"); E.core.setAttribute("opacity", f2(0.95));
          E.sparks.forEach((sp, i) => {
            const r1 = rnd42("ws1" + i), r2 = rnd42("ws2" + i), cyc = 0.28 + 0.32 * r1, age = ((t + r2 * 2) % cyc) / cyc;
            const ang = -Math.PI * (0.1 + 0.8 * r2) + (r1 - 0.5) * 1.1, spd = (75 + 145 * r1) * sc;
            const px = x + Math.cos(ang) * spd * age, py = y + Math.sin(ang) * spd * age + 190 * sc * age * age;
            const vx = Math.cos(ang) * spd * 0.045, vy = (Math.sin(ang) * spd + 380 * sc * age) * 0.045;
            sp.setAttribute("d", `M${f1(px)},${f1(py)} L${f1(px - vx)},${f1(py - vy)}`);
            sp.setAttribute("stroke", age < 0.35 ? "#fff6cc" : "#ff9b2e");
            sp.setAttribute("stroke-width", f1(Math.max(1, 2.2 * sc * (1 - age * 0.6))));
            sp.setAttribute("opacity", f2(0.92 * (1 - age)));
          });
        },
      };
    }

    // ---- OBJ `lathe`: muffled benchtop metal lathe turning steel bolts (Day 11)
    if (!OBJ.lathe) {
      OBJ.lathe = {
        make(g, o) {
          const root = el("g", {}, g);
          const S = o._stage; if (S) { const ob = S.objs.find((x) => x.o === o); if (ob) ob.sortable = true; }
          const col = o.color || "#4f6268";
          // bench + lathe bed + headstock + tailstock + chuck + spinning steel rod
          el("path", { d: "M-62,0 L-62,-44 L62,-44 L62,0 L54,0 L54,-36 L-54,-36 L-54,0 Z", fill: "#59483a", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, root);
          el("path", { d: "M-52,-44 L52,-44 L52,-54 L-52,-54 Z", fill: "#383d42", stroke: INK, "stroke-width": 1.6 }, root);
          el("path", { d: "M-52,-54 L-52,-82 L-24,-82 L-22,-54 Z", fill: col, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, root);
          el("path", { d: "M34,-54 L34,-74 L50,-74 L50,-54 Z", fill: col, stroke: INK, "stroke-width": 1.6 }, root);
          const chuck = el("path", { d: "M-22,-74 L-12,-74 L-12,-60 L-22,-60 Z", fill: "#8f98a0", stroke: INK, "stroke-width": 1.4 }, root);
          const rod = el("path", { d: "M-12,-68.5 L34,-68.5 L34,-65.5 L-12,-65.5 Z", fill: "#c6ced6", stroke: INK, "stroke-width": 1.0 }, root);
          const carriage = el("path", { d: "M-2,-52 L14,-52 L14,-64 L-2,-64 Z", fill: "#2d3236", stroke: INK, "stroke-width": 1.4 }, root);
          const chips = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#d9e4ec", "stroke-width": 1.2, "stroke-linecap": "round", opacity: 0 }, root));
          const tarp = o.tarp ? el("path", { d: "M-70,-112 Q0,-120 70,-112 L74,-52 Q66,-58 60,-46 L-60,-46 Q-66,-58 -74,-52 Z", fill: "#4b5a4e", "fill-opacity": 0.42, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, root) : null;
          return { root, chuck, rod, carriage, chips, tarp };
        },
        draw(E, o, t, on, S) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          const x = o.x ?? 960, y = o.y ?? 800, sc = o.s || (S ? scaleAt(S.plate, y, x) : 1), f = o.face || 1;
          const run = onRange42(o.run ?? true, t);
          const vib = run ? Math.sin(t * 95) * 0.6 : 0;
          E.root.setAttribute("transform", `translate(${f1(x)},${f1(y + vib)}) scale(${f2(sc * f)},${f2(sc)})`);
          const dx = run ? Math.sin(t * 1.4) * 14 : 0;
          E.carriage.setAttribute("transform", `translate(${f1(dx)},0)`);
          E.chips.forEach((c, i) => {
            if (!run) { c.setAttribute("opacity", 0); return; }
            const r = rnd42("lc" + i), age = ((t * 3.1 + r * 3) % 1), cx = 6 + dx + (r - 0.5) * 28 * age, cy = -66 - 16 * age + 34 * age * age;
            c.setAttribute("d", `M${f1(cx)},${f1(cy)} L${f1(cx + 3)},${f1(cy + 2)}`);
            c.setAttribute("opacity", f2(0.85 * (1 - age)));
          });
          hid42(o, "_z", o.z ?? y);
        },
      };
    }

    // ---- OBJ `stair_funnel`: tangled scrap bike frames & wire forming a 1-body-wide stairwell choke (Day 9 & 13)
    if (!OBJ.stair_funnel) {
      OBJ.stair_funnel = {
        make(g, o) {
          const root = el("g", {}, g);
          const n = Math.max(2, o.n ?? 4);
          const a = o.from || [640, 860], b = o.to || [1060, 560], sc = o.s ?? 1;
          for (let i = 0; i < n; i++) {
            const u = i / Math.max(1, n - 1), px = lerp(a[0], b[0], u), py = lerp(a[1], b[1], u), side = i % 2 ? 1 : -1;
            const fg = el("g", { transform: `translate(${f1(px)},${f1(py)}) rotate(${f1(side * (18 + 14 * rnd42("sf" + i)))}) scale(${f2(sc)})` }, root);
            // scrap motorcycle frame tubes + bent wheel rim
            el("circle", { cx: side * 26, cy: -14, r: 22, fill: "none", stroke: "#2b2e33", "stroke-width": 4.2 }, fg);
            el("circle", { cx: side * 26, cy: -14, r: 17, fill: "none", stroke: "#6c737a", "stroke-width": 1.6 }, fg);
            el("path", { d: `M${side * 26},-14 L${-side * 18},-34 L${side * 8},-52 L${side * 34},-44 Z M${-side * 18},-34 L${-side * 28},2`, fill: "none", stroke: INK, "stroke-width": 4.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, fg);
            el("path", { d: `M${side * 26},-14 L${-side * 18},-34 L${side * 8},-52 L${side * 34},-44 Z M${-side * 18},-34 L${-side * 28},2`, fill: "none", stroke: "#5d646b", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, fg);
          }
          // coiled barbed wire tying frames across the stair edges
          let wd = "";
          for (let k = 0; k < 18; k++) { const u = k / 17, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) - 24 * sc; wd += (k ? "L" : "M") + f1(x + (k % 2 ? 18 : -18) * sc) + "," + f1(y + (k % 3 - 1) * 10 * sc); }
          el("path", { d: wd, fill: "none", stroke: "#2d3136", "stroke-width": 1.8, "stroke-dasharray": "6,4" }, root);
          return { root, a, b };
        },
        draw(E, o, t, on) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          const sh = onRange42(o.shake, t) ? Math.sin(t * 42) * 2.5 : 0;
          E.root.setAttribute("transform", sh ? `translate(${f1(sh)},${f1(sh * 0.4)})` : "");
          hid42(o, "_z", o.z ?? Math.max(E.a[1], E.b[1]));
        },
      };
    }

    // ---- OBJ `chalk_bars`: three parallel diagonal white chalk marks — Black Pines safe-road sign (Day 5–60)
    if (!OBJ.chalk_bars) {
      OBJ.chalk_bars = {
        make(g, o) {
          const root = el("g", {}, g), col = o.color || "#f4f2ec";
          const bars = [-16, 0, 16].map((dx, i) => ({
            main: el("path", { d: `M${dx - 6},22 L${dx + 8},-22`, fill: "none", stroke: col, "stroke-width": 6.4, "stroke-linecap": "round", "stroke-dasharray": "48", "stroke-dashoffset": "0" }, root),
            dust: el("path", { d: `M${dx - 4},19 L${dx + 9},-19`, fill: "none", stroke: "#ffffff", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0.55 }, root),
            i,
          }));
          return { root, bars };
        },
        draw(E, o, t, on) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          const x = o.x ?? 960, y = o.y ?? 540, s = o.s ?? 1, rot = o.rot ?? 0;
          E.root.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(rot)}) scale(${f2(s)})`);
          if (o.draw) {
            const a = o.draw.at ?? 0, d = Math.max(0.2, o.draw.dur ?? 1.2);
            E.bars.forEach((b, i) => {
              const u = clamp((t - (a + (i * d) / 3)) / (d / 3), 0, 1);
              b.main.setAttribute("stroke-dashoffset", f1(48 * (1 - u)));
              b.dust.setAttribute("opacity", f2(0.55 * u));
            });
          }
          hid42(o, "_z", o.z ?? y);
        },
      };
    }

    // ---- OBJ `ricochet`: metallic bullet ricochet spark burst + bouncing streak off car hoods / rock (Day 1, 41, 49)
    if (!OBJ.ricochet) {
      OBJ.ricochet = {
        make(g, o) {
          const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
          const root = el("g", {}, g);
          const items = (o.hits || []).map((h, i) => ({
            h,
            flash: el("circle", { fill: "#fff7c8", opacity: 0 }, root),
            streak: el("path", { fill: "none", stroke: h.color || "#ffbe4a", "stroke-linecap": "round", opacity: 0 }, root),
            sparks: Array.from({ length: 7 }, () => el("path", { fill: "none", stroke: "#ffd86b", "stroke-linecap": "round", opacity: 0 }, root)),
            i,
          }));
          return { root, items };
        },
        draw(E, o, t, on) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          for (const it of E.items) {
            const h = it.h, a = t - (h.t ?? 0), dur = h.dur ?? 0.28;
            if (a < 0 || a > dur) { it.flash.setAttribute("opacity", 0); it.streak.setAttribute("opacity", 0); it.sparks.forEach((e) => e.setAttribute("opacity", 0)); continue; }
            const u = a / dur, sz = h.size ?? 1, dir = h.dir ?? 1, x = h.x ?? 960, y = h.y ?? 700;
            it.flash.setAttribute("cx", f1(x)); it.flash.setAttribute("cy", f1(y)); it.flash.setAttribute("r", f1((14 * (1 - u) + 3) * sz)); it.flash.setAttribute("opacity", f2(a < 0.06 ? 0.95 : 0.7 * (1 - u)));
            // ricochet tracer glancing upward off metal hood
            const ang = (h.ang ?? -26) * D2R, d0 = u * 110 * sz, d1 = Math.min(180 * sz, d0 + 68 * sz * (1 - u * 0.5));
            it.streak.setAttribute("d", `M${f1(x + dir * Math.cos(ang) * d0)},${f1(y + Math.sin(ang) * d0)} L${f1(x + dir * Math.cos(ang) * d1)},${f1(y + Math.sin(ang) * d1)}`);
            it.streak.setAttribute("stroke-width", f1(2.6 * sz * (1 - u * 0.6)));
            it.streak.setAttribute("opacity", f2(0.95 * (1 - u)));
            it.sparks.forEach((sp, k) => {
              const r = rnd42(`rc${it.i}_${k}`), sa = -Math.PI * (0.08 + 0.84 * r), spd = (65 + 110 * r) * sz;
              const sx = x + Math.cos(sa) * spd * u, sy = y + Math.sin(sa) * spd * u + 140 * sz * u * u;
              sp.setAttribute("d", `M${f1(sx)},${f1(sy)} L${f1(sx - Math.cos(sa) * 10 * sz)},${f1(sy - Math.sin(sa) * 10 * sz)}`);
              sp.setAttribute("stroke-width", f1(1.8 * sz * (1 - u * 0.5)));
              sp.setAttribute("opacity", f2(0.9 * (1 - u)));
            });
          }
        },
      };
    }

    // ================================================================ 6. FOLEY EVENTS (`H2Stage.E042A.events(S)`)
    function events42A(S) {
      const out = [];
      if (!S) return out;
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o) continue;
        if (o.type === "bolt_cam" && o.mode !== "bullet_time") out.push({ T: o.at ?? 0, g: "arrow-flight", vol: 0.95, why: "bolt_cam whoosh", key: (o.id || "bc") + "_fl", x: 960 });
        if (o.type === "weld_arc") {
          const wins = Array.isArray(o.on) ? o.on : [[0, S.shotDur || 4]];
          for (const w of wins) if (Array.isArray(w)) out.push({ T: w[0], g: "arc-crackle", vol: 0.72, why: "welding arc crackle", key: (o.id || "wa") + "_" + w[0], x: o.x ?? 960 });
        }
        if (o.type === "ricochet") {
          for (const h of o.hits || []) out.push({ T: h.t ?? 0, g: "lk-ricochet", vol: 0.78, why: "bullet ricochet off steel", key: `rc_${h.t}_${h.x}`, x: h.x ?? 960 });
        }
        if (o.type === "vehicle" && o.kind === "cruiser") {
          for (const wb of [].concat(o.wobble || [])) out.push({ T: wb.at ?? 0, g: "cp-scrape-metal", vol: 0.78, why: "cruiser landing wobble skid", key: (o.id || "cr") + "_wb_" + (wb.at ?? 0), x: o.x ?? 960 });
        }
      }
      return out;
    }
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.E042A = { events: events42A };
  }
  // ---- H2-E042 engine pass A (stage) END
