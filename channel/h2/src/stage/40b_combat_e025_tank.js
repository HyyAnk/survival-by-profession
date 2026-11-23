  // ================================================================ H2-E025 (tank commander, 2026-11-02): THE TANK
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E025 tank)". Pieces here:
  //   VEH tank        a main battle tank in side view: hull 7.7 m (430 units, a person = 100 = 1.8 m), turret roof 2.5 m, 120 mm
  //                   gun ≈ 5.2 m long (muzzle ≈ 2.8 m past the hull nose); plain olive steel, no numbers / markings / text.
  //                   Moving tracks (7 road wheels, sprocket, idler, return rollers, side skirts), turret yaw, gun elevation,
  //                   commander / loader / driver hatches, a roof machine gun, tool rack + sledgehammer, stowed tow cables,
  //                   start smoke, dust, mud (sink + lip + spray), ruts, thermal hot spots. `view: "front"` = head-on.
  //   OBJ tow_cable   a thick steel tow cable from a tank's hitch to a point / moving point (slack on the ground → taut)
  //   OBJ smoke_wall  the exhaust smoke screen (also vehicle key smoke_screen): a soft dense white wall rolling out, drifting,
  //                   thinning; figures inside are veiled by how deep they stand in it (depth slices sorted with the actors)
  //   OBJ sight_hud   the gunner's sight overlay, fixed to the frame (vignette, reticle, range ticks; no text)
  //   OBJ fuel_gauge  a round fuel dial (needle, red zone, pump glyph; no letters)
  //   look "thermal"  stage.look: the plate goes dark grey, the living glow white, the dead flat grey (actor / crowd / vehicle
  //                   `thermal: "hot"|"cold"|"off"` overrides; also usable without the look)
  let H2_E025 = null;
  {
    // rig units, ground y = 0, front = +x (face 1)
    const TK = { sp: [-194, -36, 22], id: [196, -39, 19], rw: [-160, -108, -56, -4, 48, 100, 152], rwY: -26, rwR: 19, rr: [-126, -16, 94], rrY: -54, rrR: 6,
      cx: -22, gp: [80, -118], glen: 290, mg: [-6, -158], by: -5.5 };
    const P2 = (c, r, a) => [c[0] + r * Math.cos(a * D2R), c[1] + r * Math.sin(a * D2R)];
    const fx2 = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    // the track belt's centre line, clockwise on screen (top run rear → front, round the idler, bottom run back, round the sprocket)
    const BELT = (() => {
      const [sx, sy, sr] = TK.sp, [ix, iy, ir] = TK.id, Rs = sr + 4, Ri = ir + 4, by = TK.by;
      const a1 = P2([ix, iy], Ri, 50), s1 = P2([sx, sy], Rs, 135), b0 = [TK.rw[6] + 8, by], b1 = [TK.rw[0] - 6, by];
      const d = `M${sx},${sy - Rs} L${ix},${iy - Ri} A${Ri},${Ri} 0 0,1 ${fx2(a1)} L${fx2(b0)} L${fx2(b1)} L${fx2(s1)} A${Rs},${Rs} 0 0,1 ${sx},${sy - Rs} Z`;
      const L = (ix - sx) + Ri * (140 * D2R) + Math.hypot(b0[0] - a1[0], b0[1] - a1[1]) + (b0[0] - b1[0]) + Math.hypot(s1[0] - b1[0], s1[1] - b1[1]) + Rs * (135 * D2R);
      const n = Math.round(L / 8.6), p = L / n;
      return { d, L, p };
    })();
    const OLIVE = "#5b6340";
    // the tank's own point (hull rig units, or a turret point with turret: true) → stage px at time t
    function tankPt(o, t, S, q, turret) {
      const M = VEH.tank, [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1;
      const { a: tl, pv } = vehTilt(M, o, t), sd = o.sink ? clamp(keyAt(o.sink, t, 0), 0, 1) * M.sinkDepth : 0;
      let px = q[0], py = q[1];
      if (turret) { const sx = turretSx(o, t); px = TK.cx + (px - TK.cx) * sx; }
      py += sd;
      if (tl) { const r = tl * D2R, dx = px - pv[0], dy = py - pv[1]; px = pv[0] + dx * Math.cos(r) - dy * Math.sin(r); py = pv[1] + dx * Math.sin(r) + dy * Math.cos(r); }
      return [x + f * px * s, y + py * s, s, f];
    }
    // turret yaw: the turret's side squeezes a little (to 0.8) and mirrors past 90°; the gun foreshortens with cos(yaw)
    const turretSx = (o, t) => { const c = Math.cos(keyAt(o.turret, t, 0) * D2R); return (c < 0 ? -1 : 1) * Math.max(0.8, Math.abs(c)); };
    // the roof machine gun now (keys gun / yaw / glow like the apc): elevation, foreshortening, recoil, rounds fired
    function mgPose(o, t) {
      const elev = keyAt(o.gun, t, -4), yaw = keyAt(o.yaw, t, 0), c = Math.max(0.15, Math.cos(yaw * D2R));
      let kick = 0, fired = 0;
      const S = CUR;
      if (S && o.id) for (const ob of S.objs) if (ob.o.type === "gunfire" && ob.o.vehicle === o.id && ob.o.weapon !== "main" && ob.o.weapon !== "coax") for (const s of shotTimes(ob.o)) { if (s <= t) { fired++; const a = t - s; if (a < 0.08) kick = Math.min(kick, -2.4 * (1 - a / 0.08)); } }
      return { elev, yaw, c, kick, fired };
    }
    // mounted weapon for gunfire / grips: the roof MG (default) or weapon "main" (the 120 mm gun's muzzle; fired by OBJ main_gun, block "H2-E025 GUN")
    function tankGun(o, t, S, weapon) {
      let at;
      if (weapon === "main") {
        const yaw = keyAt(o.turret, t, 0), c = Math.cos(yaw * D2R), sx = turretSx(o, t), k = (Math.abs(c) < 0.1 ? Math.sign(c || 1) * 0.1 : c) / sx, r = keyAt(o.elev, t, -3) * D2R;
        at = (q) => tankPt(o, t, S, [TK.gp[0] + q[0] * k * Math.cos(r) - q[1] * Math.sin(r), TK.gp[1] + q[0] * k * Math.sin(r) + q[1] * Math.cos(r)], true);
        const p = at([TK.glen, 0]), p0 = at([TK.glen - 20, 0]);
        return { p: p.slice(0, 2), eject: p0.slice(0, 2), grip: p0.slice(0, 2), ang: Math.atan2(p[1] - p0[1], p[0] - p0[0]) / D2R, k: p[2], f: p[3], floor: tractorAt(o, t)[1] };
      }
      const g = mgPose(o, t), r = g.elev * D2R;
      at = (q) => { const qx = q[0] * g.c; return tankPt(o, t, S, [TK.mg[0] + g.kick + qx * Math.cos(r) - q[1] * Math.sin(r), TK.mg[1] + qx * Math.sin(r) + q[1] * Math.cos(r)], true); };
      const p = at([64, 0]), p0 = at([40, 0]);
      return { p: p.slice(0, 2), eject: at([4, 6]).slice(0, 2), grip: at([-15, 1]).slice(0, 2), ang: Math.atan2(p[1] - p0[1], p[0] - p0[0]) / D2R, k: p[2], f: p[3], floor: tractorAt(o, t)[1] };
    }
    // is a rider in that seat now? (hatch lids open by themselves for a rider)
    const seatTaken = (o, sk, t) => !!(CUR && o.id && CUR.list.some((A) => A.ride === o.id && (A.seat || "driver") === sk && (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b) && !(A.cur && A.cur.hidden)));
    const rim = { lean: 4, ht: 0, legs: [{ a: 4, k: 2 }, { a: -4, k: 2 }], arms: [{ ik: [15, -50], elbow: "down" }, { ik: [19, -49], elbow: "down" }] };

    VEH.tank = { L: 430, color: OLIVE, wheels: [], glass: "", glassAlpha: 0, sinkDepth: 34, vib: 0.7, pivot: [0, 0],
      seats: { hatch: [-40, -98], hatch2: [11, -95], driver: [126, -14], deck: [-150, -99], deck2: [-186, -99], deck3: [-120, -99], glacis: [182, -82] },
      front: ["deck", "deck2", "deck3", "glacis"],
      seatPose: { hatch: rim, hatch2: rim, driver: "stand", deck: "stand", deck2: "sit_floor", deck3: "crouch", glacis: "crouch" },
      hitch: [-220, -50], hitchFront: [216, -50],
      // the hull (down to the belly behind the running gear, so riders' legs never show between the wheels)
      body: "M-206,-8 L-212,-60 L-216,-92 L-206,-99 L146,-99 L214,-70 L212,-56 L198,-40 L196,-8 Z",
      light: [203, -80], exhaust: [-214, -88],
      make(V, o) {
        const col = o.color || OLIVE, dk = shadeHex(col, 0.72), dk2 = shadeHex(col, 0.55), lt = shadeHex(col, 1.18), B = V.body;
        const P = (d, fill, w, par) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, par || B);
        const Ln = (d, stroke, w, par) => el("path", { d, fill: "none", stroke, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, par || B);
        if (o.engine && !o.run) o.run = o.engine;
        if (o.view === "front") return makeFront(V, o, col, dk, dk2, lt, P, Ln);
        el("ellipse", { cx: 0, cy: 1, rx: 232, ry: 5, fill: "#000", opacity: 0.24 }, B);
        // hull side: a darker lower band, the engine deck louvres, rear exhaust grille, tow hooks, headlight guard, glacis edge
        P("M-212,-60 L-216,-92 L-206,-99 L146,-99 L214,-70 L212,-60 Z", col, 0);
        Ln("M-204,-96 L144,-96", lt, 1.6);
        P("M-202,-99 L-202,-104 L-114,-104 L-114,-99 Z", dk, 2);
        Ln("M-192,-103 L-192,-100 M-180,-103 L-180,-100 M-168,-103 L-168,-100 M-156,-103 L-156,-100 M-144,-103 L-144,-100 M-132,-103 L-132,-100 M-122,-103 L-122,-100", INK, 1.2);
        P("M-219,-94 L-213,-94 L-213,-70 L-219,-70 Z", "#2b2e22", 1.8);
        Ln("M-218,-89 L-214,-89 M-218,-84 L-214,-84 M-218,-79 L-214,-79 M-218,-74 L-214,-74", "#6b6e64", 1.1);
        Ln("M-212,-55 L-223,-55 L-223,-45 L-216,-45 M212,-55 L222,-55 L222,-45 L215,-45", INK, 3.2);
        P("M194,-74 L208,-74 L210,-86 L196,-86 Z", dk, 1.8);
        Ln("M146,-99 L214,-70", shadeHex(col, 0.85), 2.2);
        // tool rack on the hull side: two clamps + the sledgehammer (`sledge: false | [[t, 0]]` = ripped off), a track bar,
        // a shovel, and the two stowed tow cables (`cables: [[t, 0]]` = taken off for towing)
        V.cab = el("g", {}, B);
        for (const [d, w] of [["M-96,-92 L132,-92", 5.2], ["M-30,-77 L136,-77", 5.2]]) { Ln(d, INK, w + 2.6, V.cab); Ln(d, "#6c7277", w, V.cab); Ln(d, "#9aa0a4", 1.1, V.cab).setAttribute("stroke-dasharray", "3 4"); }
        for (const [cx, cy] of [[-100, -92], [136, -92], [-34, -77], [140, -77]]) el("ellipse", { cx, cy, rx: 5, ry: 3.6, fill: "none", stroke: INK, "stroke-width": 2.4 }, V.cab);
        Ln("M-110,-81 L-44,-81", INK, 5); Ln("M-110,-81 L-44,-81", "#4b4f3a", 2.6);
        P("M-44,-84 L-36,-84 L-34,-78 L-44,-78 Z", "#3b3f44", 1.4);
        V.sledge = el("g", {}, B);
        Ln("M-178,-86 L-124,-86", INK, 5.4, V.sledge); Ln("M-178,-86 L-124,-86", "#c39a5e", 3, V.sledge);
        P("M-128,-94 L-114,-94 L-114,-78 L-128,-78 Z", "#4a4f55", 2, V.sledge);
        Ln("M-126,-91 L-116,-91", "#8a9298", 1.3, V.sledge);
        P("M-172,-90 L-166,-90 L-166,-82 L-172,-82 Z M-146,-90 L-140,-90 L-140,-82 L-146,-82 Z", dk2, 1.6);
        // running gear (back to front): belt interior, belt, return rollers, road wheels, sprocket, idler, skirts
        P(BELT.d, "#24261f", 0);
        V.belt0 = el("path", { d: BELT.d, fill: "none", stroke: INK, "stroke-width": 12, "stroke-linejoin": "round" }, B);
        V.belt1 = el("path", { d: BELT.d, fill: "none", stroke: "#4a4c45", "stroke-width": 7.6, "stroke-linejoin": "round" }, B);
        V.belt2 = el("path", { d: BELT.d, fill: "none", stroke: INK, "stroke-width": 8.4, "stroke-dasharray": `${(BELT.p * 0.3).toFixed(3)} ${(BELT.p * 0.7).toFixed(3)}` }, B);
        V.belt3 = el("path", { d: BELT.d, fill: "none", stroke: "#73766c", "stroke-width": 1.4, "stroke-dasharray": `${(BELT.p * 0.5).toFixed(3)} ${(BELT.p * 0.5).toFixed(3)}` }, B);
        V.tw = [];
        const wheel = (cx, cy, r, kind) => {
          const w = el("g", { transform: `translate(${cx},${cy})` }, B), sp = el("g", {}, w);
          el("circle", { r, fill: "#2a2c28", stroke: INK, "stroke-width": 2.4 }, w);
          el("circle", { r: r * (kind === "sp" ? 0.8 : 0.74), fill: kind === "rr" ? "#4a4c45" : dk, stroke: INK, "stroke-width": 1.6 }, w);
          w.appendChild(sp);
          if (kind === "sp") for (let k = 0; k < 11; k++) { const a = (k / 11) * 360; el("rect", { x: r - 3, y: -2.6, width: 6, height: 5.2, fill: "#3a3c36", stroke: INK, "stroke-width": 1.1, transform: `rotate(${a.toFixed(1)})` }, sp); }
          if (kind !== "rr") for (let k = 0; k < 3; k++) { const a = (k / 3) * 6.2832; el("ellipse", { cx: (r * 0.43 * Math.cos(a)).toFixed(2), cy: (r * 0.43 * Math.sin(a)).toFixed(2), rx: r * 0.17, ry: r * 0.13, fill: "#1d1f1a", transform: `rotate(${((a / D2R) + 90).toFixed(1)},${(r * 0.43 * Math.cos(a)).toFixed(2)},${(r * 0.43 * Math.sin(a)).toFixed(2)})` }, sp); }
          for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.2832 + 0.5; el("circle", { cx: (r * 0.24 * Math.cos(a)).toFixed(2), cy: (r * 0.24 * Math.sin(a)).toFixed(2), r: r * 0.045 + 0.3, fill: INK }, sp); }
          el("circle", { r: r * 0.16, fill: "#8a8f86", stroke: INK, "stroke-width": 1.2 }, w);
          V.tw.push({ sp, r });
        };
        for (const x of TK.rr) wheel(x, TK.rrY, TK.rrR, "rr");
        for (const x of TK.rw) wheel(x, TK.rwY, TK.rwR, "rw");
        wheel(TK.sp[0], TK.sp[1], TK.sp[2], "sp"); wheel(TK.id[0], TK.id[1], TK.id[2], "id");
        // mud on the running gear: clipped to the belt loop (2026-11-03: unclipped, its square ends showed past the sprocket / idler
        // as a pale see-through box under the tracks)
        { const mid = "tkm" + String(o.id || "t").replace(/[^a-zA-Z0-9_-]/g, "") + (VEH.tank._n = (VEH.tank._n || 0) + 1); el("path", { d: BELT.d }, el("clipPath", { id: mid }, el("defs", {}, B)));
          V.mudBand = el("path", { d: `M${TK.sp[0] - 26},-30 C-150,-46 150,-46 ${TK.id[0] + 24},-30 L${TK.id[0] + 24},-2 L${TK.sp[0] - 26},-2 Z`, fill: "#4e3f30", opacity: 0, "clip-path": `url(#${mid})` }, B); }
        if (o.skirts !== false) {
          P("M-204,-73 L186,-73 L204,-62 L201,-43 L-199,-43 L-205,-52 Z", shadeHex(col, 0.93), 2.6);
          Ln("M-150,-72 L-150,-44 M-86,-72 L-86,-44 M-22,-72 L-22,-44 M42,-72 L42,-44 M106,-72 L106,-44 M168,-72 L168,-44", dk, 1.8);
          P("M-199,-46 L201,-46 L201,-42 L-199,-42 Z", "#26281f", 1.2);
          Ln("M-200,-69 L184,-69", lt, 1.3);
        }
        // turret (yaw squeezes / mirrors it about the ring centre)
        V.tur = el("g", {}, B);
        V.gunBack = el("g", {}, V.tur);
        P("M-108,-99 L86,-99 L86,-103 L-108,-103 Z", "#2b2e22", 1.6, V.tur);
        Ln("M-130,-138 L-142,-252 M-112,-138 L-118,-232", INK, 1.7, V.tur);
        P("M-150,-104 L-154,-128 L-142,-139 L30,-139 L100,-120 L100,-108 L88,-101 L-108,-101 L-114,-104 Z", col, 2.8, V.tur);
        P("M-150,-104 L-152,-116 L98,-116 L100,-108 L88,-101 L-108,-101 L-114,-104 Z", shadeHex(col, 0.9), 0, V.tur);
        Ln("M-150,-104 L-154,-128 L-142,-139 L30,-139 L100,-120 L100,-108 L88,-101 L-108,-101 L-114,-104 Z", INK, 2.8, V.tur);
        Ln("M-140,-136 L28,-136", lt, 1.5, V.tur);
        Ln("M-60,-118 L-60,-104 M10,-118 L10,-104", dk, 1.5, V.tur);
        // stowage basket on the bustle + a rolled tarp, smoke dischargers on the cheek, gunner's sight, commander's sight
        P("M-176,-106 L-176,-128 L-152,-128 L-150,-106 Z", "none", 2, V.tur);
        P("M-174,-118 C-174,-126 -156,-126 -156,-118 C-156,-110 -174,-110 -174,-118 Z", "#6b6a4a", 1.6, V.tur);
        Ln("M-176,-117 L-152,-117 M-168,-128 L-168,-106 M-160,-128 L-160,-106", INK, 1.2, V.tur);
        for (const [x, y] of [[46, -126], [56, -126], [66, -126], [50, -133], [60, -133]]) P(`M${x},${y} L${x + 8},${y - 3} L${x + 9},${y + 2} L${x + 1},${y + 5} Z`, dk, 1.2, V.tur);
        P("M38,-139 L38,-148 L62,-148 L68,-139 Z", dk, 2, V.tur);
        P("M61,-147 L66,-147 L70,-140 L64,-140 Z", "#1b2026", 1.2, V.tur);
        P("M-86,-139 L-86,-151 L-72,-151 L-70,-139 Z", dk, 2, V.tur);
        P("M-74,-150 L-71,-150 L-69,-142 L-72,-142 Z", "#1b2026", 1, V.tur);
        // hatches: commander's cupola (+ roof MG on its pintle), loader's hatch, (driver's hatch on the hull roof below)
        P("M-62,-139 L-60,-146 L-20,-146 L-18,-139 Z", dk, 2.2, V.tur);
        P("M-56,-146 L-50,-146 L-50,-149 L-56,-149 Z M-32,-146 L-26,-146 L-26,-149 L-32,-149 Z", "#1b2026", 1, V.tur);
        P("M-4,-139 L-2,-143 L24,-143 L26,-139 Z", dk, 2, V.tur);
        const lid = (hx, hy, w, par) => { const g = el("g", {}, par || V.tur); P(`M0,0 L${w},0 L${w - 2},-4 Q${w / 2},-8.5 2,-4 Z`, col, 2, g); Ln(`M${w * 0.3},-5.5 L${w * 0.7},-5.5`, lt, 1.2, g); return { g, hx, hy }; };
        V.lidC = lid(-60, -146, 40); V.lidL = lid(-2, -143, 26);
        V.lidD = lid(110, -99, 30, B);
        el("path", { d: "M110,-99 L140,-99", stroke: "#1b1d17", "stroke-width": 2.5 }, B);
        Ln("M-10,-146 L-8,-158", INK, 5, V.tur); Ln("M-10,-146 L-8,-158", "#3a3f2b", 2.6, V.tur);
        V.mg = el("g", {}, V.tur);
        const G = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 1.7, "stroke-linejoin": "round", "stroke-linecap": "round" }, V.mg);
        G("M-4,4 L8,4 L8,14 L-4,14 Z", dk2);
        V.mgBelt = el("path", { d: "M-2,4 C0,-1 3,-2 5,-3", fill: "none", stroke: "#c9962e", "stroke-width": 3, "stroke-dasharray": "1.6 1", "stroke-linecap": "butt" }, V.mg);
        G("M-10,-5.5 L16,-5.5 L16,5.5 L-10,5.5 Z", "#2b2e31");
        G("M-15,-4 L-10,-4 M-15,4 L-10,4 M-16,-6 L-16,-2 M-16,2 L-16,6", "none", 2.3);
        G("M16,-4 L40,-4 L40,4 L16,4 Z", "#3a3e42");
        for (let x = 19; x < 39; x += 4.6) el("circle", { cx: x, cy: 0, r: 1.1, fill: "#14161a" }, V.mg);
        V.mgGlow = el("path", { d: "M40,0 L60,0", stroke: "#ff5a1a", "stroke-width": 8, "stroke-linecap": "round", opacity: 0 }, V.mg);
        V.mgBarrel = el("path", { d: "M40,0 L60,0", stroke: "#2b2e31", "stroke-width": 3.2, "stroke-linecap": "round" }, V.mg);
        G("M59,-2.4 L64,-2.4 L64,2.4 L59,2.4 Z", "#1c1e20", 1.1);
        G("M3,-5.5 L3,-8.5 L7,-8.5 L7,-5.5", "none", 1.3);
        // the 120 mm gun: mantlet, thermal sleeve, fume extractor, muzzle (`turret` yaw foreshortens it; `elev` raises it)
        V.gun = el("g", {}, V.tur);
        P("M8,-12 L28,-12 L30,12 L8,12 Z", dk, 2.4, V.gun);
        P("M28,-5 L120,-4.4 L120,4.4 L28,5 Z M164,-4 L282,-3.4 L282,3.4 L164,4 Z", col, 2.4, V.gun);
        P("M120,-6.6 Q142,-8 164,-6.4 L164,6.4 Q142,8 120,6.6 Z", dk, 2.4, V.gun);
        P("M280,-4.6 L291,-4.6 L291,4.6 L280,4.6 Z", dk2, 2.2, V.gun);
        Ln("M60,-5 L60,5 M92,-4.7 L92,4.7 M210,-3.8 L210,3.8 M246,-3.6 L246,3.6", dk2, 1.3, V.gun);
        Ln("M30,-2.6 L118,-2.2 M166,-2.2 L278,-1.8", lt, 1.1, V.gun);
        V.gunFront = el("g", {}, V.tur);
        V.bore = el("g", { opacity: 0 }, V.tur);
        el("circle", { r: 7.5, fill: dk2, stroke: INK, "stroke-width": 2.4 }, V.bore); el("circle", { r: 4, fill: "#0c0d0b" }, V.bore);
        V.gunFront.appendChild(V.gun);
      },
      makeTop(V, o) {
        if (o.view === "front") return;
        // mud lip over the cut (sink), mud spray from the tracks, dust, the start-up smoke, thermal hot spots — all outside the clip
        const g = el("g", {}, V.g), fid = "tkb" + String(o.id || "t").replace(/[^a-zA-Z0-9_-]/g, "") + (VEH.tank._n = (VEH.tank._n || 0) + 1);
        { const fl = el("filter", { id: fid, x: "-60%", y: "-60%", width: "220%", height: "220%" }, el("defs", {}, g)); el("feGaussianBlur", { stdDeviation: 4 }, fl); }
        V.ruts = el("path", { fill: "none", stroke: "#2e2a22", "stroke-width": 3.2, opacity: 0 }, g);
        V.lip = el("path", { fill: "#4d3e2f", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round", opacity: 0 }, g);
        V.lipHi = el("path", { fill: "none", stroke: "#94806a", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g);
        const soft = el("g", { filter: `url(#${fid})` }, g);
        V.dust = Array.from({ length: 7 }, () => el("circle", { fill: "#b9ad95", opacity: 0 }, soft));
        V.mud = Array.from({ length: 16 }, () => el("ellipse", { fill: "#4a3b2c", stroke: INK, "stroke-width": 0.8, opacity: 0 }, g));
        V.burst = Array.from({ length: 6 }, () => el("circle", { fill: "#4d4d50", opacity: 0 }, soft));
        V.hot = el("g", { opacity: 0 }, g);
        for (const [cx, cy, rx, ry, a] of [[-160, -101, 70, 16, 0.25], [-160, -101, 50, 10, 0.45], [-160, -101, 30, 6, 0.8], [-216, -84, 24, 24, 0.3], [-216, -84, 12, 14, 0.85], [TK.sp[0], TK.sp[1], 26, 26, 0.3]]) el("ellipse", { cx, cy, rx, ry, fill: "#ffffff", opacity: a }, V.hot);
      },
      draw(V, o, t, k) {
        if (o.view === "front") return drawFront(V, o, t, k);
        const { s, f, x } = k, d = ((x - o.x) * f) / s, xb = tractorAt(o, t - 0.1)[0], vloc = ((x - xb) * f) / s / 0.1, moving = Math.abs(vloc) > 4, sg = Math.sign(vloc) || 1;
        // tracks: every wheel turns by the distance rolled; the links run round the belt (top run forward, bottom run still)
        V.tw.forEach((w) => w.sp.setAttribute("transform", `rotate(${(d / w.r / D2R).toFixed(2)})`));
        const off = (-d).toFixed(2); [V.belt2, V.belt3].forEach((p) => p.setAttribute("stroke-dashoffset", off));
        // turret yaw + gun elevation
        const yaw = keyAt(o.turret, t, 0), c = Math.cos(yaw * D2R), sx = turretSx(o, t), gk = (Math.abs(c) < 0.1 ? Math.sign(c || 1) * 0.1 : c) / sx, el0 = keyAt(o.elev, t, -3);
        V.tur.setAttribute("transform", `translate(${TK.cx},0) scale(${sx.toFixed(3)},1) translate(${-TK.cx},0)`);
        V.gun.setAttribute("transform", `translate(${TK.gp[0]},${TK.gp[1]}) rotate(${el0.toFixed(2)}) scale(${gk.toFixed(3)},1)`);
        const want = Math.sin(yaw * D2R) < -0.05 ? V.gunBack : V.gunFront; if (V.gun.parentNode !== want) want.appendChild(V.gun);
        { const r = el0 * D2R, mx = TK.gp[0] + TK.glen * gk * Math.cos(r), my = TK.gp[1] + TK.glen * gk * Math.sin(r); V.bore.setAttribute("transform", `translate(${mx.toFixed(1)},${my.toFixed(1)}) scale(${(1 / Math.abs(sx)).toFixed(3)},1)`); V.bore.setAttribute("opacity", clamp(1 - Math.abs(c) / 0.35, 0, 1).toFixed(3)); }
        // roof MG
        const g = mgPose(o, t);
        V.mg.setAttribute("transform", `translate(${(TK.mg[0] + g.kick).toFixed(2)},${TK.mg[1]}) rotate(${g.elev.toFixed(2)}) scale(${g.c.toFixed(3)},1)`);
        const gl = clamp(keyAt(o.glow, t, 0), 0, 1);
        V.mgGlow.setAttribute("opacity", (0.55 * gl).toFixed(3));
        V.mgBarrel.setAttribute("stroke", gl > 0.02 ? "#" + [0, 2, 4].map((i) => Math.round(lerp(parseInt("2b2e31".slice(i, i + 2), 16), parseInt("ff7a2a".slice(i, i + 2), 16), gl)).toString(16).padStart(2, "0")).join("") : "#2b2e31");
        V.mgBelt.setAttribute("stroke-dashoffset", (-(g.fired * 2.6) % 26).toFixed(2));
        // hatch lids: open for a rider unless keyed (hatchOpen / hatch2Open / driverOpen: [[t, 0..1]])
        for (const [L, key, sk, ang] of [[V.lidC, "hatchOpen", "hatch", -108], [V.lidL, "hatch2Open", "hatch2", -108], [V.lidD, "driverOpen", "driver", -100]]) {
          const v = clamp(o[key] != null ? (Array.isArray(o[key]) ? keyAt(o[key], t, 0) : +o[key]) : seatTaken(o, sk, t) ? 1 : 0, 0, 1);
          L.g.setAttribute("transform", `translate(${L.hx},${L.hy}) rotate(${(v * ang).toFixed(2)})`);
        }
        // the sledgehammer on its rack, the stowed cables
        const shown = (k) => (k === false ? 0 : typeof k === "number" ? (k > 0.5 ? 1 : 0) : !Array.isArray(k) || !k.length || t < k[0][0] ? 1 : keyAt(k, t, 1) > 0.5 ? 1 : 0); // a plain number = constant (2026-11-03)
        V.sledge.setAttribute("opacity", shown(o.sledge));
        V.cab.setAttribute("opacity", shown(o.cables));
        // mud: lip over the cut, mud on the running gear, spray while moving
        const sv = o.sink ? clamp(keyAt(o.sink, t, 0), 0, 1) : 0, muddy = o.mud ? 1 : sv > 0.01 ? 1 : clamp(keyAt(Array.isArray(o.muddy) || typeof o.muddy === "number" ? o.muddy : o.muddy === true ? 1 : null, t, 0), 0, 1);
        V.mudBand.setAttribute("opacity", (0.55 * muddy).toFixed(3));
        if (sv > 0.01) {
          const h = 5 + 13 * sv, N = 18, X0 = -244, X1 = 244, top = (xx, i) => { const e = Math.min(1, (X1 - Math.abs(xx)) / 26), j = 0.7 + 0.3 * Math.sin(i * 2.7 + 1.3) + 0.25 * Math.exp(-Math.pow((Math.abs(xx) - 222) / 16, 2)); return -h * e * j; };
          let dd = `M${X0},2`, hi = "";
          for (let i = 0; i < N; i++) { const xa = X0 + (i * (X1 - X0)) / N, xb = X0 + ((i + 1) * (X1 - X0)) / N, xm = (xa + xb) / 2, ya = top(xa, i), yb = top(xb, i + 1); dd += ` Q${xm.toFixed(1)},${(Math.min(ya, yb) - h * 0.35).toFixed(1)} ${xb.toFixed(1)},${yb.toFixed(1)}`; if (i % 3 === 1 && Math.abs(xm) < 220) hi += `M${(xm - 6).toFixed(1)},${(Math.min(ya, yb) + 1.5).toFixed(1)} Q${xm.toFixed(1)},${(Math.min(ya, yb) - 0.5).toFixed(1)} ${(xm + 6).toFixed(1)},${(Math.min(ya, yb) + 1.5).toFixed(1)} `; }
          V.lip.setAttribute("d", dd + ` L${X1},2 Z`); V.lipHi.setAttribute("d", hi); V.lip.setAttribute("opacity", 1); V.lipHi.setAttribute("opacity", 0.9);
        } else { V.lip.setAttribute("opacity", 0); V.lipHi.setAttribute("opacity", 0); }
        const spd = clamp(Math.abs(vloc) / 120, 0, 1), sprayOn = moving && muddy > 0.3;
        V.mud.forEach((p, i) => {
          const u = (t * 1.7 + i / 16) % 1, x0 = (sg > 0 ? -150 : 150) + ((i * 53) % 300) * -sg * 0.3, up = 30 + (i % 5) * 9;
          p.setAttribute("cx", (x0 - sg * u * (40 + (i % 4) * 14)).toFixed(1)); p.setAttribute("cy", (-6 - up * 4 * u * (1 - u) * 1.2).toFixed(1));
          p.setAttribute("rx", (2.2 + (i % 3)).toFixed(1)); p.setAttribute("ry", (1.6 + (i % 2)).toFixed(1));
          p.setAttribute("opacity", sprayOn ? (spd * (1 - u * 0.7)).toFixed(3) : 0);
        });
        const dustOn = moving && !sprayOn && o.dust !== false;
        V.dust.forEach((p, i) => {
          const u = (t * 1.1 + i / 7) % 1;
          p.setAttribute("cx", ((sg > 0 ? -214 : 214) - sg * (u * 140 + (i % 3) * 10)).toFixed(1)); p.setAttribute("cy", (-6 - u * 34).toFixed(1));
          p.setAttribute("r", (9 + u * 34).toFixed(1)); p.setAttribute("opacity", dustOn ? (0.34 * spd * (1 - u)).toFixed(3) : 0);
        });
        // the start: a fat dark cloud from the exhaust for ~2 s at the start of every run range
        const st0 = (o.run || []).map((r) => r[0]).filter((a) => t >= a && t < a + 2.2).pop();
        V.burst.forEach((p, i) => {
          const u = st0 == null ? -1 : (t - st0 - i * 0.12) / 1.7;
          if (u < 0 || u > 1) return p.setAttribute("opacity", 0);
          p.setAttribute("cx", (-218 - u * (60 + i * 12)).toFixed(1)); p.setAttribute("cy", (-90 - u * (70 + i * 10)).toFixed(1));
          p.setAttribute("r", (8 + u * (30 + i * 6)).toFixed(1)); p.setAttribute("opacity", (0.5 * (1 - u)).toFixed(3));
        });
        // ruts behind (`ruts: true`): two dark lines on the ground from where it started
        if (o.ruts && Math.abs(d) > 20) { const a = d > 0 ? -226 - d : 226, b = d > 0 ? -226 : 226 - d; V.ruts.setAttribute("d", `M${a.toFixed(1)},0 L${b.toFixed(1)},0 M${a.toFixed(1)},4 L${b.toFixed(1)},4`); V.ruts.setAttribute("opacity", 0.75); } else V.ruts.setAttribute("opacity", 0);
        // thermal: engine deck + exhaust white-hot while the engine runs (or thermal: "hot")
        const th = CUR && CUR.shot.stage.look === "thermal" && o.thermal !== "off";
        V.hot.setAttribute("opacity", (th || o.thermal === "hot") && (o.thermal === "hot" || inRanges(o.run, t) || inRanges(o.warm, t)) ? 1 : 0);
      },
      gunAt: (o, t, S, weapon) => tankGun(o, t, S, weapon),
    };

    // ---- front view (`view: "front"`): head-on, 3.7 m wide (206 units), for a tank coming out of a tunnel mouth at you.
    // Tracks either side (links running down while it comes on), hull front + glacis, turret front, the gun end-on (a ring),
    // headlights (`lights`), hatches as bumps (riders: seat hatch / hatch2 / driver behind the body, drawn waist-up / head-out).
    function makeFront(V, o, col, dk, dk2, lt, P, Ln) {
      const B = V.body;
      while (B.firstChild) B.removeChild(B.firstChild); // the side hull drawn by makeVehicle
      el("ellipse", { cx: 0, cy: 1, rx: 120, ry: 6, fill: "#000", opacity: 0.26 }, B);
      V.fl = [];
      for (const sx of [-1, 1]) {
        const x0 = sx * 72, x1 = sx * 104;
        P(`M${x0},-2 L${x1},-2 L${x1},-64 L${x0},-64 Z`, "#2a2c28", 2.6);
        const links = el("path", { d: `M${(x0 + x1) / 2},-2 L${(x0 + x1) / 2},-64`, fill: "none", stroke: "#4a4c45", "stroke-width": Math.abs(x1 - x0) - 6, "stroke-dasharray": "3 4" }, B);
        V.fl.push(links);
        P(`M${sx * 70},-62 L${sx * 108},-62 L${sx * 108},-74 L${sx * 70},-74 Z`, shadeHex(col, 0.93), 2.2);
      }
      P("M-72,-8 L72,-8 L76,-58 L-76,-58 Z", dk, 2.4);
      P("M-100,-74 L100,-74 L96,-100 L-96,-100 Z", col, 2.6);
      Ln("M-92,-96 L92,-96", lt, 1.4);
      P("M-30,-60 L30,-60 L28,-50 L-28,-50 Z", dk2, 1.6);
      V.fLights = [-84, 84].map((lx) => ({ halo: el("circle", { cx: lx, cy: -84, r: 15, fill: "#fff2b0", opacity: 0 }, B), lamp: el("circle", { cx: lx, cy: -84, r: 5, fill: "#cfd3d6", stroke: INK, "stroke-width": 1.5 }, B) }));
      P("M-8,-108 L8,-108 L8,-100 L-8,-100 Z", dk, 1.6);
      P("M-78,-102 L78,-102 L70,-138 L-70,-138 Z", col, 2.8);
      P("M-70,-138 L70,-138 L66,-141 L-66,-141 Z", lt, 1.4);
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) P(`M${sx * (52 + k * 7) - 3},-126 L${sx * (52 + k * 7) + 3},-126 L${sx * (52 + k * 7) + 3},-120 L${sx * (52 + k * 7) - 3},-120 Z`, dk, 1);
      P("M-24,-130 L24,-130 L24,-104 L-24,-104 Z", dk, 2.4);
      P("M24,-148 L46,-148 L46,-138 L24,-138 Z", dk, 1.8);
      el("rect", { x: 28, y: -146, width: 14, height: 5, fill: "#1b2026" }, B);
      P("M-50,-146 L-20,-146 L-20,-139 L-50,-139 Z", dk, 1.8);
      // the gun end-on: the barrel's underside rising from the mantlet to the muzzle ring at its true height (2026-11-03: was at
      // the mantlet's middle, where a head-out driver's head covered it)
      V.fbar = el("rect", { x: -4.4, y: -118, width: 8.8, height: 0, fill: col, stroke: INK, "stroke-width": 2 }, B);
      V.fbore = el("g", { transform: "translate(0,-117)" }, B);
      el("circle", { r: 9, fill: dk2, stroke: INK, "stroke-width": 2.6 }, V.fbore); el("circle", { r: 5, fill: "#0c0d0b" }, V.fbore);
    }
    const fMuzzleY = (o, t) => TK.gp[1] + TK.glen * Math.sin(clamp(keyAt(o.elev, t, -3), -20, 10) * D2R);
    function drawFront(V, o, t, k) {
      const [, y] = tractorAt(o, t), yb = tractorAt(o, t - 0.1)[1], v = (y - yb) / 0.1 / k.s;
      const d = (y - o.y) / k.s * 3;
      V.fl.forEach((p) => p.setAttribute("stroke-dashoffset", (-d).toFixed(2)));
      const lit = inRanges(o.lights, t); V.fLights.forEach((L) => { L.lamp.setAttribute("fill", lit ? "#fff6c8" : "#cfd3d6"); L.halo.setAttribute("opacity", lit ? 0.6 : 0); });
      { const my = fMuzzleY(o, t); V.fbore.setAttribute("transform", `translate(0,${my.toFixed(1)})`); V.fbar.setAttribute("y", Math.min(my, TK.gp[1]).toFixed(1)); V.fbar.setAttribute("height", Math.abs(my - TK.gp[1]).toFixed(1)); }
      if (V.light) V.light.setAttribute("opacity", 0); if (V.glow) V.glow.setAttribute("opacity", 0); if (V.haz) V.haz.forEach((H) => { H.lamp.setAttribute("opacity", 0); H.halo.setAttribute("opacity", 0); });
      return v;
    }
    // front-view seats (2026-11-03): the riders are drawn IN FRONT of the body and cut away below their hatch rim (riderCut): hatch /
    // hatch2 = waist-up out of the turret hatches, driver = head and shoulders out of the hull roof in front of the turret (the muzzle
    // ring stays in front of him: a hole in the cut). Default poses face the camera (a pose step replaces them). Deck / glacis seats
    // have no front-view place (not supported: use the side view).
    const FRONT_SEATS = { hatch: [-36, -96, -146], hatch2: [36, -98, -148], driver: [0, -27, -100] };
    const FRONT_RIM = { view: "front", legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 20, e: 40 }, { a: 20, e: 40 }] }; // hands resting on the rim
    VEH.tank.seatFor = (o, sk) => (o.view === "front" ? (FRONT_SEATS[sk] || FRONT_SEATS.hatch).slice(0, 2) : null);
    VEH.tank.riderCut = (o, sk, t) => {
      if (o.view !== "front") return null;
      const q = FRONT_SEATS[sk] || FRONT_SEATS.hatch;
      return { y: q[2], holes: [[0, fMuzzleY(o, t), 10.4]], pose: sk === "driver" ? "stand_front" : FRONT_RIM };
    };
    VEH.tank._k = { makeFront, drawFront, FRONT_SEATS, FRONT_RIM, fMuzzleY, tankPt, TK, turretSx }; // for block "H2-E025 COAX+TURN"

    // ---- OBJ tow_cable: { type: "tow_cable", from?: { vehicle, at?: "hitch"|"front"|[x, y] (hull units) } (default the hitch of
    //   `vehicle`), vehicle?: "<tank id>", to: [x, y] | [[t, [x, y]], …] (a dragged end that moves: the carriage, the span's nose) |
    //   { actor, hand? } | { vehicle, at }, taut?: [[t, 0..1]] (0 = slack, lying on the ground; 1 = straight, humming), ground?: y
    //   (where the slack lies; default just under the lower end), w? (px; default ≈ 3 cm at the tank's scale), at, until }
    //   — thick steel (ink + grey core + twisted strands), an eye at each end. Drawn in front (front: false = with the plate).
    function cablePt(v, t, S, o) {
      if (Array.isArray(v)) { if (v.length && Array.isArray(v[0])) { const K = v; let p = K[0][1]; for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { const n = K[i + 1]; p = n && t < n[0] ? [0, 1].map((j) => lerp(K[i][1][j], n[1][j], smooth(seg(t, K[i][0], n[0])))) : K[i][1]; } return t < K[0][0] ? K[0][1] : p; } return v; }
      if (v && v.vehicle && CUR) { const ob = S.objs.find((q) => q.o.id === v.vehicle); if (ob) { const M = VEH[ob.o.kind] || VEH.tank, q = Array.isArray(v.at) ? v.at : v.at === "front" ? (M.hitchFront || [M.L / 2, -40]) : (M.hitch || [-M.L / 2, -40]); const p = ob.o.kind === "tank" ? tankPt(ob.o, t, S, q) : (() => { const [x, y] = tractorAt(ob.o, t), s = ob.o.s || scaleAt(S.plate, y, M13() ? x : undefined); return [x + (ob.o.face || 1) * q[0] * s, y + q[1] * s, s]; })(); o._s = p[2]; return [p[0], p[1]]; } }
      if (v && v.actor && S.actors[v.actor] && S.actors[v.actor].handPx) return S.actors[v.actor].handPx[v.hand ?? 1];
      return null;
    }
    OBJ.tow_cable = {
      make: (g, o) => { try { if (o.front !== false && o._stage && o._stage.front) o._stage.front.appendChild(g); } catch (e) { /* validator */ }
        return { ink: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, g), core: el("path", { fill: "none", stroke: "#8e9499", "stroke-linecap": "round" }, g), lay: el("path", { fill: "none", stroke: "#cfd3d6", "stroke-linecap": "butt" }, g), eyes: [0, 1].map(() => el("ellipse", { fill: "none", stroke: INK }, g)) }; },
      draw: (E, o, t, on, S) => {
        const A = cablePt(o.from || { vehicle: o.vehicle, at: "hitch" }, t, S, o), B2 = cablePt(o.to, t, S, o);
        if (!on || !A || !B2) { [E.ink, E.core, E.lay, ...E.eyes].forEach((e) => e.setAttribute("opacity", 0)); return; }
        const len = Math.hypot(B2[0] - A[0], B2[1] - A[1]), u = smooth(clamp(keyAt(o.taut, t, 1), 0, 1)), w = o.w || Math.max(3.5, 2.8 * (o._s || 1.5));
        const g0 = o.ground ?? Math.max(A[1], B2[1]) + 6, slackY = (4 * g0 - A[1] - B2[1]) / 2;
        let cx = (A[0] + B2[0]) / 2, cy = lerp(slackY, (A[1] + B2[1]) / 2 + len * 0.01, u);
        if (u > 0.95 && o.thrum !== false) cy += Math.sin(t * 47) * 0.9 * w * (u - 0.95) * 20;
        const d = `M${fx2(A)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${fx2(B2)}`;
        E.ink.setAttribute("d", d); E.ink.setAttribute("stroke-width", (w + 3).toFixed(1));
        E.core.setAttribute("d", d); E.core.setAttribute("stroke-width", w.toFixed(1));
        E.lay.setAttribute("d", d); E.lay.setAttribute("stroke-width", (w * 0.32).toFixed(1)); E.lay.setAttribute("stroke-dasharray", `${(w * 0.7).toFixed(1)} ${(w * 0.9).toFixed(1)}`);
        [A, B2].forEach((p, i) => { const e = E.eyes[i]; e.setAttribute("cx", p[0].toFixed(1)); e.setAttribute("cy", p[1].toFixed(1)); e.setAttribute("rx", (w * 1.5).toFixed(1)); e.setAttribute("ry", (w * 1.1).toFixed(1)); e.setAttribute("stroke-width", (w * 0.6).toFixed(1)); e.setAttribute("opacity", 1); });
        [E.ink, E.core, E.lay].forEach((e) => e.setAttribute("opacity", 1));
      },
    };

    // ---- OBJ smoke_wall: { type: "smoke_wall", vehicle?: "<tank id>" (the source = its exhaust, emitted along its path) | from:
    //   [x, y] (the source on the ground), at (emission starts), emit? (s it pours, 3), pre? (s it has already poured before the
    //   shot: a later shot of the same screen), until?, dir? (−1 | 1: the way it rolls out; default behind the tank), len? (px it
    //   reaches, ≈ 1600 × the tank's s), h? (px tall, ≈ 520 × s), depth? (px of ground band it covers toward the back, ≈ h / 4),
    //   wind? (px/s drift, 10), grow? (s for the far end to roll out, 4), thin?: [t0, t1] (thins to a haze), alpha? (0.5: each
    //   veil slice), slices? (3), n? (blobs per slice, 22), seed? }
    //   A soft dense white wall: an opaque back layer hides the plate, and `slices` veils sorted with the actors at depths across
    //   the band — a figure deeper in the smoke stands behind more of them (grey shape an arm's length away), one in front of the
    //   wall is clear. Vehicle key `smoke_screen: [[t0, t1]]` (+ `smoke: { …these fields }`) makes one for a tank.
    function smokeGeo(o, S) {
      let src, sy, s = 1.5, dir = o.dir;
      const vo = o.vehicle && (S.shot.stage.objects || []).find((q) => q.id === o.vehicle && q.type === "vehicle");
      if (vo) { const v = vo, [, y] = tractorAt(v, o.at ?? 0); s = v.s || scaleAt(S.plate, y); sy = y; dir = dir || -(v.face || 1); src = (tt) => { const M = VEH[v.kind] || VEH.tank, q = M.exhaust || [-M.L / 2, -60]; const p = v.kind === "tank" ? tankPt(v, tt, S, q) : (() => { const [x2, y2] = tractorAt(v, tt), s2 = v.s || scaleAt(S.plate, y2, M13() ? x2 : undefined); return [x2 + (v.face || 1) * q[0] * s2, y2 + q[1] * s2]; })(); return [p[0], p[1], tractorAt(v, tt)[1]]; }; }
      else { const f = o.from || [960, 800]; sy = f[1]; try { s = scaleAt(S.plate, sy); } catch (e) { s = 1.5; } dir = dir || -1; src = () => [f[0], f[1] - 60 * s, f[1]]; }
      const h = o.h || 520 * s, len = o.len || 1600 * s, depth = o.depth || h * 0.26;
      return { src, sy, s, dir, h, len, depth };
    }
    OBJ.smoke_slice = { make: () => ({}), draw: () => {} };
    OBJ.smoke_wall = {
      make: (g, o, id) => {
        const S = o._stage, Gm = smokeGeo(o, S), r = rng(hash("smw" + (o.seed ?? 0) + (o.vehicle || ""))), K = o.slices || 3, n = o.n || 22;
        const uid = String(id || "smw").replace(/[^a-zA-Z0-9_-]/g, "");
        const defs = el("defs", {}, g);
        const filt = (k, sd) => { const fl = el("filter", { id: uid + k, x: "-40%", y: "-40%", width: "180%", height: "180%" }, defs); el("feGaussianBlur", { stdDeviation: sd.toFixed(1) }, fl); return `url(#${uid}${k})`; };
        const blob = (layer, bin) => {
          const u = r(), dist = Gm.len * Math.pow(u, 0.85), te = (o.at ?? 0) + (o.emit ?? 3) * (1 - u) * 0.95 + r() * 0.2;
          const yb = bin == null ? Gm.sy - Gm.depth * (0.2 + 0.9 * r()) : Gm.sy - Gm.depth + (bin + r()) * (Gm.depth * 1.35) / K;
          const R = Gm.h * (0.17 + 0.17 * r()) * (layer ? 1.25 : 1), lift = Math.pow(r(), 1.4) * (Gm.h - R * 0.9);
          const shade = 236 + Math.round(16 * (lift / Gm.h)) + Math.round(r() * 4);
          const c = el("circle", { fill: r() < 0.7 ? `url(#${uid}gr${shade > 246 ? 1 : 0})` : `rgb(${shade - 10},${shade - 8},${shade - 8})`, opacity: 0 }, null);
          return { c, dist: dist + (r() - 0.5) * R * 0.6, te, yb, R, lift, ph: r() * 6.3, travel: (o.grow ?? 4) * (0.35 + 0.65 * u) + 0.6 };
        };
        for (const [k, a, b] of [[0, "#fbfcfb", "#c9ced1"], [1, "#ffffff", "#dde1e3"]]) { const gr = el("radialGradient", { id: uid + "gr" + k, cx: "0.38", cy: "0.32", r: "0.75" }, defs); el("stop", { offset: "0", "stop-color": a }, gr); el("stop", { offset: "0.55", "stop-color": a }, gr); el("stop", { offset: "1", "stop-color": b }, gr); }
        const body = el("path", { fill: "#eceeee", opacity: 0, filter: filt("bd", Gm.h * 0.06) }, g);
        const back = el("g", { filter: filt("b", Gm.h * 0.05) }, g), BB = Array.from({ length: Math.round(n * 1.3) }, () => blob(1, null));
        BB.forEach((b) => back.appendChild(b.c));
        const slices = [];
        for (let k = 0; k < K; k++) {
          const sg = el("g", { filter: filt("s" + k, Gm.h * 0.045) }, null), bl = Array.from({ length: n }, () => blob(0, k));
          bl.forEach((b) => sg.appendChild(b.c));
          const z = Gm.sy - Gm.depth + ((k + 1) * (Gm.depth * 1.35)) / K;
          const so = { type: "smoke_slice", _z: z, at: -1e9 };
          S.objs.push({ o: so, g: sg, E: {}, sortable: true });
          slices.push({ g: sg, bl });
        }
        return { Gm, body, back, BB, slices };
      },
      draw: (E, o, t, on, S) => {
        const Gm = E.Gm, te0 = t + (o.pre || 0), thin = o.thin ? 1 - 0.82 * smooth(seg(t, o.thin[0], o.thin[1])) : 1;
        const put = (b, a0) => {
          const a = te0 - b.te;
          if (!on || a < 0) { b.c.setAttribute("opacity", 0); return; }
          const [ex, ey, gy] = Gm.src(Math.min(b.te, t)), p = 1 - Math.pow(1 - clamp(a / b.travel, 0, 1), 2.2);
          const yb = b.yb + (gy - Gm.sy), tx = ex + Gm.dir * b.dist, ty = yb - b.lift - b.R * 0.55;
          const x = lerp(ex, tx, p) + Gm.dir * (o.wind ?? 10) * a + Math.cos(a * 0.45 + b.ph) * b.R * 0.07, y = lerp(ey, ty, p) + Math.sin(a * 0.6 + b.ph) * b.R * 0.05 - a * 1.5;
          const R = lerp(b.R * 0.12, b.R, 1 - Math.pow(1 - clamp(a / (b.travel + 1.2), 0, 1), 2));
          b.c.setAttribute("cx", x.toFixed(1)); b.c.setAttribute("cy", y.toFixed(1)); b.c.setAttribute("r", R.toFixed(1));
          b.c.setAttribute("opacity", (a0 * clamp(a * 2.5, 0, 1) * thin).toFixed(3));
        };
        E.BB.forEach((b) => put(b, 0.96));
        { // the body: from the source out to how far the screen has rolled, a little under the billows' tops
          const a = te0 - (o.at ?? 0), u = 1 - Math.pow(1 - clamp(a / ((o.emit ?? 3) * 0.6 + (o.grow ?? 4) * 0.8), 0, 1), 2);
          if (!on || a <= 0.3) E.body.setAttribute("opacity", 0);
          else { const [ex, , gy] = Gm.src(Math.min(t, (o.at ?? 0) + (o.emit ?? 3))), far = ex + Gm.dir * (Gm.len * 0.92 * u + (o.wind ?? 10) * a), x0 = Math.min(ex, far), x1 = Math.max(ex, far), yb = gy - Gm.depth * 0.15, yt = gy - Gm.h * 0.76 * Math.min(1, u * 1.4), rr = Math.min(Gm.h * 0.2, (x1 - x0) / 2);
            E.body.setAttribute("d", `M${(x0 + rr).toFixed(1)},${yt.toFixed(1)} L${(x1 - rr).toFixed(1)},${yt.toFixed(1)} Q${x1.toFixed(1)},${yt.toFixed(1)} ${x1.toFixed(1)},${(yt + rr).toFixed(1)} L${x1.toFixed(1)},${yb.toFixed(1)} L${x0.toFixed(1)},${yb.toFixed(1)} L${x0.toFixed(1)},${(yt + rr).toFixed(1)} Q${x0.toFixed(1)},${yt.toFixed(1)} ${(x0 + rr).toFixed(1)},${yt.toFixed(1)} Z`);
            E.body.setAttribute("opacity", (0.97 * clamp((a - 0.3) * 2, 0, 1) * thin).toFixed(3)); }
        }
        E.slices.forEach((sl) => sl.bl.forEach((b) => put(b, o.alpha ?? 0.5)));
      },
    };

    // ---- OBJ sight_hud: { type: "sight_hud", shape?: "round"|"wide", color? (#8dffa6 green | "white"), range?: [[t, 0..1]] (the
    //   range marker on the bottom scale), elev?: [[t, 0..1]] (the marker on the left scale), lock?: [[t0, t1]] (target brackets
    //   blink round the centre), rec?: false (the blinking dot), at, until } — fixed to the frame over the shot (camera moves under
    //   it): a dark round (or wide) field, a reticle with a gap, range ticks, stadia marks, scales. No text. Pair with look "thermal".
    OBJ.sight_hud = {
      make: (g, o) => {
        const S = o._stage, host = S && S.cam && S.cam.parentNode, col = o.color === "white" ? "#f2f6f2" : o.color || "#8dffa6";
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const wide = o.shape === "wide", cx = 960, cy = 540, R = 500;
        const hole = wide ? `M150,110 L1770,110 Q1810,110 1810,150 L1810,930 Q1810,970 1770,970 L150,970 Q110,970 110,930 L110,150 Q110,110 150,110 Z` : `M${cx - R},${cy} A${R},${R} 0 1,0 ${cx + R},${cy} A${R},${R} 0 1,0 ${cx - R},${cy} Z`;
        el("path", { d: `M-10,-10 L1930,-10 L1930,1090 L-10,1090 Z ${hole}`, fill: "#040605", "fill-rule": "evenodd", opacity: 0.96 }, svg);
        el("path", { d: hole, fill: "none", stroke: "#000", "stroke-width": 90, opacity: 0.35 }, svg);
        el("path", { d: hole, fill: "none", stroke: col, "stroke-width": 2.4, opacity: 0.55 }, svg);
        let scan = ""; for (let y = 120; y < 970; y += 6) scan += `M100,${y} L1820,${y} `;
        el("path", { d: scan, stroke: "#000", "stroke-width": 1.2, opacity: 0.1 }, svg);
        const L = (d, w, op) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "square", opacity: op ?? 0.95 }, svg);
        const ink = (d, w) => el("path", { d, fill: "none", stroke: "#000", "stroke-width": w, "stroke-linecap": "square", opacity: 0.55 }, svg);
        const ret = `M${cx - 430},${cy} L${cx - 46},${cy} M${cx + 46},${cy} L${cx + 430},${cy} M${cx},${cy + 46} L${cx},${cy + 400} M${cx},${cy - 46} L${cx},${cy - 300}`;
        ink(ret, 7); L(ret, 3);
        let tk = ""; for (let i = 1; i <= 9; i++) { const hh = i % 3 === 0 ? 22 : 12; tk += `M${cx - 46 - i * 42},${cy - hh} L${cx - 46 - i * 42},${cy} M${cx + 46 + i * 42},${cy - hh} L${cx + 46 + i * 42},${cy} `; }
        ink(tk, 5); L(tk, 2.2);
        let sd = ""; for (const [dy, w] of [[80, 40], [130, 30], [180, 22], [230, 16]]) sd += `M${cx - w},${cy + dy} L${cx + w},${cy + dy} `;
        ink(sd, 5); L(sd, 2.2);
        const ch = `M${cx - 16},${cy + 20} L${cx},${cy + 4} L${cx + 16},${cy + 20}`; ink(ch, 6); L(ch, 2.6);
        el("circle", { cx, cy, r: 3.2, fill: col }, svg);
        let ls = ""; for (let i = 0; i <= 12; i++) ls += `M${cx - 470},${cy - 240 + i * 40} L${cx - 470 + (i % 4 === 0 ? 26 : 14)},${cy - 240 + i * 40} `;
        L(ls + `M${cx - 470},${cy - 240} L${cx - 470},${cy + 240}`, 2, 0.75);
        let bs = ""; for (let i = 0; i <= 16; i++) bs += `M${cx - 320 + i * 40},${cy + 452} L${cx - 320 + i * 40},${cy + 452 - (i % 4 === 0 ? 24 : 12)} `;
        L(bs + `M${cx - 320},${cy + 452} L${cx + 320},${cy + 452}`, 2, 0.75);
        const range = el("path", { d: "M-12,0 L12,0 L0,-16 Z", fill: col }, svg), elev = el("path", { d: "M0,-12 L0,12 L16,0 Z", fill: col }, svg);
        const lock = el("path", { d: `M${cx - 150},${cy - 110} l0,40 M${cx - 150},${cy - 110} l40,0 M${cx + 150},${cy - 110} l0,40 M${cx + 150},${cy - 110} l-40,0 M${cx - 150},${cy + 110} l0,-40 M${cx - 150},${cy + 110} l40,0 M${cx + 150},${cy + 110} l0,-40 M${cx + 150},${cy + 110} l-40,0`, fill: "none", stroke: col, "stroke-width": 3.4, opacity: 0 }, svg);
        const rec = el("circle", { cx: cx + 330, cy: cy - 330, r: 9, fill: col, opacity: 0 }, svg);
        return { svg, range, elev, lock, rec, cx, cy };
      },
      draw: (E, o, t, on) => {
        E.svg.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (!on) return;
        E.range.setAttribute("transform", `translate(${(E.cx - 320 + 640 * clamp(keyAt(o.range, t, 0.4), 0, 1)).toFixed(1)},${E.cy + 478})`);
        E.elev.setAttribute("transform", `translate(${E.cx - 500},${(E.cy + 240 - 480 * clamp(keyAt(o.elev, t, 0.5), 0, 1)).toFixed(1)})`);
        E.lock.setAttribute("opacity", inRanges(o.lock, t) && (t * 3) % 1 < 0.6 ? 0.95 : 0);
        E.rec.setAttribute("opacity", o.rec === false ? 0 : (t * 1.2) % 1 < 0.5 ? 0.9 : 0.15);
      },
    };

    // ---- OBJ fuel_gauge: { type: "fuel_gauge", x, y (dial centre), r? (px, 90), level: [[t, 0..1]] (needle; eased between keys),
    //   run?: [[t0, t1]] (the needle trembles: engine on), screen?: true (pinned to the frame instead of the stage), at, until } —
    //   a dark round dial: white ticks over a 240° sweep (long at empty, half, full), a red zone at empty, a pump glyph, a
    //   yellow-white needle. No letters. Drawn in front.
    OBJ.fuel_gauge = {
      make: (g, o) => {
        const S = o._stage;
        let host = g;
        if (o.screen) { const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null); try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none"); (S.cam.parentNode || g).appendChild(svg); } catch (e) { g.appendChild(svg); } host = svg; }
        else { try { if (o.front !== false && S && S.front) S.front.appendChild(g); } catch (e) { /* validator */ } }
        const G = el("g", {}, host), ang = (v) => (150 + 240 * v) * D2R, pt = (v, r) => [Math.cos(ang(v)) * r, Math.sin(ang(v)) * r];
        el("circle", { r: 100, fill: "#2e322a", stroke: INK, "stroke-width": 7 }, G);
        el("circle", { r: 88, fill: "#101210", stroke: "#4a5040", "stroke-width": 3 }, G);
        const a0 = pt(0, 74), a1 = pt(0.125, 74);
        el("path", { d: `M${fx2(a0)} A74,74 0 0,1 ${fx2(a1)}`, fill: "none", stroke: "#d8402e", "stroke-width": 12 }, G);
        let tk = ""; for (let i = 0; i <= 8; i++) { const v = i / 8, big = i % 4 === 0, p0 = pt(v, big ? 58 : 66), p1 = pt(v, 80); tk += `M${fx2(p0)} L${fx2(p1)} `; }
        el("path", { d: tk, stroke: "#f2f2ea", "stroke-width": 4.5, "stroke-linecap": "round" }, G);
        el("path", { d: "M-12,52 L4,52 L4,26 L-12,26 Z M4,32 L12,36 L12,48 L16,48 M-9,30 L1,30 L1,38 L-9,38 Z", fill: "none", stroke: "#f2f2ea", "stroke-width": 3, "stroke-linejoin": "round" }, G);
        const nd = el("path", { d: "M-10,0 L70,-2.2 L74,0 L70,2.2 Z", fill: "#ffe9a0", stroke: INK, "stroke-width": 1.5 }, G);
        el("circle", { r: 10, fill: "#3a3f34", stroke: INK, "stroke-width": 2 }, G);
        el("ellipse", { cx: -30, cy: -50, rx: 40, ry: 16, fill: "#ffffff", opacity: 0.07, transform: "rotate(-25,-30,-50)" }, G);
        return { G, nd, ang };
      },
      draw: (E, o, t, on) => {
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const v = clamp(keyAt(o.level, t, 0.5), 0, 1) + (inRanges(o.run, t) ? Math.sin(t * 31) * 0.006 : 0);
        E.G.setAttribute("transform", `translate(${o.x ?? 960},${o.y ?? 540}) scale(${((o.r || 90) / 100).toFixed(3)})`);
        E.nd.setAttribute("transform", `rotate(${(E.ang(v) / D2R).toFixed(2)})`);
      },
    };

    // ---- thermal look (mount): plate → dark grey; living → white-hot glow; dead / cold steel → flat grey
    function mount(S) {
      const st = S.shot.stage;
      for (const ob of [...S.objs]) { const o = ob.o; if (o.type === "vehicle" && o.smoke_screen) for (const [a, b] of o.smoke_screen) { const so = { type: "smoke_wall", vehicle: o.id, at: a, emit: Math.max(0.6, (b ?? a + 3) - a), ...(o.smoke || {}) }; so._stage = S; const g = el("g", {}, S.back); S.objs.push({ o: so, g, E: OBJ.smoke_wall.make(g, so, `${S.shot.id}sm${a}`), sortable: false }); } }
      const look = st.look === "thermal";
      const want = look || (st.actors || []).some((a) => a.thermal) || (st.crowd || []).some((c) => c.thermal) || (st.objects || []).some((o) => o.thermal);
      if (!want) return;
      const id = S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "") + "th", defs = el("defs", {}, S.svg);
      { const f = el("filter", { id: id + "hot", x: "-60%", y: "-40%", width: "220%", height: "180%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { in: "SourceAlpha", type: "matrix", values: "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0", result: "w" }, f);
        el("feMorphology", { in: "w", operator: "dilate", radius: "1.2", result: "wd" }, f);
        el("feGaussianBlur", { in: "wd", stdDeviation: "7", result: "gl" }, f);
        const m = el("feMerge", {}, f); for (const n of ["gl", "gl", "wd"]) el("feMergeNode", { in: n }, m); }
      { const f = el("filter", { id: id + "cold", x: "-10%", y: "-10%", width: "120%", height: "120%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { type: "matrix", values: "0.074 0.25 0.025 0 0.2  0.074 0.25 0.025 0 0.2  0.074 0.25 0.025 0 0.2  0 0 0 0.94 0" }, f); }
      // SP01 v13b (2026-11-20): the plate cut-outs can take EXACTLY the plate's CSS grade — grayscale(1) brightness(0.45) contrast(1.1)
      // = one sRGB matrix (0.2126 / 0.7152 / 0.0722 × 0.495, − 0.05) + the same 1 px blur, on the cut-out's IMAGE (a filter on the
      // clipped group blurred inside the polygon only: hard lighter edges); the old matrix (+ 0.03, no blur) left light patches.
      // OPT-IN (any `stage.thermal` object, regress c32_old: the E025 demo keeps the old one) — older shots keep the old matrix on the group.
      // SP01 v13b: stage.thermal = { dead?: "cold" (the dead run as cold as the night: near-invisible, only a very dark faint outline,
      // deadAlpha? 0.2 — 0 hides them) | "grey" (default: the old flat grey), plateDoors? (true: hinge / rolldoor / slidedoor / shutter_drop
      // take the plate grade, not the grey "cold" one — they are pieces of the plate) }; `thermal: {}` = only the exact cut-out grade.
      const TH = st.thermal && typeof st.thermal === "object" ? st.thermal : look && S.m42 ? {} : null, deadCold = !!(TH && TH.dead === "cold"); // motion 42: the exact cut-out grade without writing `thermal: {}`
      if (TH) { const f = el("filter", { id: id + "plate", x: "-2%", y: "-2%", width: "104%", height: "104%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { type: "matrix", values: "0.105237 0.354024 0.035739 0 -0.05  0.105237 0.354024 0.035739 0 -0.05  0.105237 0.354024 0.035739 0 -0.05  0 0 0 1 0" }, f);
        el("feGaussianBlur", { stdDeviation: 1 }, f); }
      else { const f = el("filter", { id: id + "plate", x: "0", y: "0", width: "100%", height: "100%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { type: "matrix", values: "0.10 0.34 0.035 0 0.03  0.10 0.34 0.035 0 0.03  0.10 0.34 0.035 0 0.03  0 0 0 1 0" }, f); }
      if (deadCold) { const k = Math.max(0, TH.deadAlpha ?? 0.2), f = el("filter", { id: id + "deadcold", x: "-10%", y: "-10%", width: "120%", height: "120%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { type: "matrix", values: `0 0 0 0 0.02  0 0 0 0 0.02  0 0 0 0 0.025  ${(-0.2126 * k).toFixed(4)} ${(-0.7152 * k).toFixed(4)} ${(-0.0722 * k).toFixed(4)} ${k.toFixed(4)} 0` }, f); }
      const fl = (mode) => `url(#${id}${mode})`;
      if (look) {
        try { const img = S.cam.querySelector(".h2plate"); if (img && img.style) img.style.filter = "grayscale(1) brightness(0.45) contrast(1.1) blur(1px)"; } catch (e) { /* validator */ }
        S.fg.forEach((f) => (TH && f.img ? f.img : f.g).setAttribute("filter", fl("plate")));
      }
      const zc = (kind) => (kind === "zombie" ? (deadCold ? "deadcold" : "cold") : "hot");
      for (const A of S.list) { const m = A.thermal ?? (look ? zc(A.spec.kind) : null); if (m && m !== "off") A.F.g.setAttribute("filter", fl(m === "cold" && deadCold && A.spec.kind === "zombie" ? "deadcold" : m)); }
      for (const c of S.crowds) { const m = c.C.thermal ?? (look ? (c.C.kind === "animal" ? "hot" : zc(c.C.kind)) : null); if (m && m !== "off") c.m.forEach((mm) => mm.F.g.setAttribute("filter", fl(m === "cold" && deadCold && c.C.kind === "zombie" ? "deadcold" : m))); }
      for (const ob of S.objs) {
        const o = ob.o; if (/^(smoke_wall|smoke_slice|sight_hud|fuel_gauge|gunfire|bullet_hit|glow|label)$/.test(o.type)) continue;
        if (look && TH && TH.plateDoors !== false && o.thermal == null && /^(hinge|rolldoor|slidedoor|shutter_drop)$/.test(o.type)) { if (ob.g) ob.g.setAttribute("filter", fl("plate")); if (ob.E && ob.E.under && ob.E.under !== ob.g) ob.E.under.setAttribute("filter", fl("plate")); continue; }
        const m = o.thermal ?? (look && (ob.sortable || o.type === "vehicle") ? "cold" : null); if (!m || m === "off") continue;
        if (o.type === "vehicle" && o.kind === "tank" && ob.E && ob.E.body) ob.E.body.setAttribute("filter", fl("cold"));
        else if (ob.g) ob.g.setAttribute("filter", fl(m));
      }
    }
    HOOKS.onMount("e025_tank", { post: mount });
    H2_E025 = { mount: (S) => HOOKS.runMount(S), tankPt, tankGun };
  }
  // recoil: every shot of an actor's gunfire kicks the shooter (jolt steps merged into its timeline)
  function addRecoil(S) {
    for (const ob of S.objs) {
      const o = ob.o; if (o.type !== "gunfire" || !o.actor || o.recoil === false) continue;
      const A = S.actors[o.actor]; if (!A) continue;
      const F = FIRE[fireKind(o)] || FIRE.rifle, k = (A._lv && A._lv.gun && LEVELS[A._lv.gun].recoil) || 1; // motion 10: the kick by the shooter's gun level
      const rec = shotTimes(o).map((t) => ({ t, jolt: k === 1 ? { ...F.recoil } : { ...F.recoil, ...(F.recoil.lean != null ? { lean: F.recoil.lean * k } : {}), ...(F.recoil.ht != null ? { ht: F.recoil.ht * k } : {}) } }));
      A.do = [...(A.do || []), ...rec].sort((a, b) => a.t - b.t);
    }
  }
