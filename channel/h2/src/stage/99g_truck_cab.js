  // ---- car_cabin body "truck" (engine pass 2026-11-24, owner on H2-E018 24:38–26:47: "the scene inside the truck is not reasonable —
  // redo it in more detail and more accurately; improve the engine's in-car scenes too"). Guide: pipeline/h2/guide/car-interior.md
  // "Army-truck cab". Additive, no motion level: only a car_cabin with `body: "truck"` reaches this code (99f dispatches through
  // CAB37.BODIES), every other cabin draws as before.
  //
  // A forward-control (cab-over) military truck cab with a CREW row, olive like the exterior `army_truck`: a tall boxy cab, a flat upright
  // two-pane windscreen, a steel dashboard with gauges, a near-horizontal steering wheel, a gear lever, a front bench (driver / mid /
  // passenger) and a crew bench behind it (back = behind the driver, back2 = behind the passenger, back3 = middle), the rear wall with a
  // small window into the canvas-covered bed. British army: right-hand drive by default (`rhd: false` = the wheel on the left).
  // The fittings are part of the drawing (they sit on their surfaces and ride with the cab — never loose props in the air):
  //   fit: { radio?: true | { talk?: [[t0, t1]] } (a radio set on the dashboard; talk = its lamp blinks + sound rings from the speaker),
  //          rack?: "rifle" | true | "empty" | false (a rifle rack on the rear wall above the crew bench; "rifle" = the rifle in it),
  //          extinguishers?: 0 | 1 | 2 (blue-band extinguishers clipped to the back of the front bench), band?: "#2f6fd0",
  //          box?: true | { out?: 0..1 | [[t, v]], open?: 0..1 | [[t, v]], mags?: 6, rations?: true } (the steel box under the passenger
  //               place; out = slid forward from under the seat, open = the lid up: magazines + a rations crate inside),
  //          can?: true | "#hex" (a 10 L water can on the floor between the rows, passenger side),
  //          lap?: [{ seat, item?: "retort_stand" | "carbine", rot?, dx? }] (a long thing lying across a seated rider's thighs; side view),
  //          card?: { at, to?: "passenger", off?: 0.8 } (the driver takes one hand off the wheel `off` s before `at`, reaches across, lets the laminated card go at `at`: it drops into that lap),
  //          crew?: false (a short two-door cab: no crew row) }
  //   ground?: stage y of the road under the wheels (side view; default: the wheels on y ≈ 980)
  // Views: side (the near wall cut away like a set section: floor, feet, benches, the box under the seat; the cab + the front of the
  // canvas-covered bed, the front wheel turning), front (from ahead of the truck through the two panes: the front bench, the crew behind,
  // the rifle rack on the rear wall), rear (from the crew bench looking forward: the front bench back with its extinguishers, the
  // dashboard, the radio, the windscreen with the road coming at you).
  {
    const C = window.H2Stage && window.H2Stage.CAB37;
    if (C) {
      const { pthC, ptsD, rndD, ellD, tone, r1, r2, r3, kvC } = C.U;
      const FLOOR = 35, FX = 16, BX = -54, GROUND = 107, WR = 30, FRONT_AX = 22, REAR_AX = [-236, -298];
      const OLIVE = "#4f5636", CANVAS = "#6b7048", BEDC = "#565b39", STEEL = "#5b6447", VINYL = "#2f3326", DASHC = "#3a4031", FLOORC = "#3c4033";
      const rhdOf = (o) => o.rhd ?? true;
      const fitOf = (o) => o.fit || {};
      const crewOf = (o) => fitOf(o).crew !== false;
      // the rack: "rifle" | true | { gun?: true, until?: t (the rifle is lifted out at t) } = a rifle in it; "empty" = the bare rack
      const rackGun = (o) => { const R = fitOf(o).rack; return R === "rifle" || R === true || (R && typeof R === "object" && R.gun !== false); };
      const SEATS_T = ["driver", "mid", "passenger", "back", "back2", "back3"];
      const isFront = (sk) => sk === "driver" || sk === "passenger" || sk === "mid";
      // a seat's side of the truck: "L" (the truck's left) | "R" | "M" (middle)
      const sideOf = (o, sk) => { if (sk === "mid" || sk === "back3") return "M"; const rhd = rhdOf(o); const drvSide = rhd ? "R" : "L"; return sk === "driver" || sk === "back" ? drvSide : drvSide === "R" ? "L" : "R"; };

      // seated pose on the high bench: thighs level, shins upright, feet flat on the floor, hands on the thighs
      Object.assign(POSE, {
        truck_sit: () => ({ lean: -4, bob: 23, legs: [{ ik: [24, -1], bend: "up" }, { ik: [21, -1], bend: "up" }], arms: [{ ik: [12, -27], elbow: "down" }, { ik: [15, -28], elbow: "down" }] }),
      });
      const LEGS_T = { side: "truck_sit", front: "car_front", rear: "car_back" };

      // ------------------------------------------------------------------ geometry
      function seatGeo(o, sk) {
        const view = o.view || "side", sd = sideOf(o, sk), row = isFront(sk) ? 0 : 1;
        if (view === "side") {
          const nearSide = (o.face || 1) > 0 ? "L" : "R"; // nose to screen right = the camera sees the truck's left side
          const lane = sd === "M" ? "mid" : sd === nearSide ? "near" : "far", dz = lane === "near" ? 0 : lane === "mid" ? 1 : 2;
          return { x: (row ? BX : FX) - 5 * dz, y: FLOOR - 2 * dz, k: 1 - 0.05 * dz, lane, row };
        }
        if (view === "front") { // from ahead: the truck's left is screen RIGHT
          const sx = sd === "M" ? 0 : sd === "L" ? 1 : -1;
          if (!row) return { x: 36 * sx, y: 36, k: 1, lane: "front", row };
          return { x: 17 * sx, y: 22, k: 0.8, lane: "back", row };
        }
        const sx = sd === "M" ? 0 : sd === "L" ? -1 : 1; // rear: the truck's left is screen LEFT
        if (!row) return { x: 36 * sx, y: 30, k: 1, lane: "front", row };
        if (sd === "M") return { x: 0, y: 100, k: 1.25, lane: "back", row };
        return { x: 82 * sx, y: 100, k: 1.1, lane: "back", row };
      }
      function wheelGeo(o) {
        const view = o.view || "side", g = seatGeo(o, "driver");
        if (view === "side") return { c: [g.x + 20 * g.k, g.y - 44 * g.k], k: g.k, lane: g.lane, tilt: -28, rx: 13, ry: 2.4 };
        if (view === "front") return { c: [g.x, 0.5], k: 1, rx: 15, ry: 4.2 };
        return { c: [g.x, 5], k: 1, rx: 15, ry: 4.2 };
      }
      // a point on the steering-wheel rim (local), q = angle round the rim
      function rimPt(o, q, t) {
        const view = o.view || "side", W = wheelGeo(o), c = W.c, steer = kvC(o.steer, t, 0);
        if (view === "side") { const a = W.tilt * D2R, ex = W.rx * W.k * Math.cos(q + steer * 1.4), ey = W.ry * W.k * Math.sin(q + steer * 1.4); return [c[0] + ex * Math.cos(a) - ey * Math.sin(a), c[1] + ex * Math.sin(a) + ey * Math.cos(a)]; }
        const a = steer * 120 * D2R * (view === "rear" ? 1 : -1);
        return [c[0] + W.rx * Math.cos(q + a), c[1] + W.ry * Math.sin(q + a)];
      }
      // the card: where the driver's free hand reaches and where the card lands (local)
      function cardGeo(o) {
        const view = o.view || "side", F = fitOf(o).card, to = (F && F.to) || "passenger", G = seatGeo(o, to), D = seatGeo(o, "driver");
        if (view === "side") return { reach: [D.x + 15 * D.k, D.y - 32 * D.k], lap: [G.x + 11 * G.k, G.y - 26 * G.k] };
        if (view === "front") return { reach: [D.x * 0.3, -4], lap: [G.x * 0.9, 12] };
        return { reach: [D.x * 0.35, -9], lap: [G.x * 0.9, 8] };
      }
      const cardPhase = (o, t) => { const F = fitOf(o).card; if (!F || F.at == null) return null; return t - F.at; };
      const cardOff = (o) => Math.max(0.6, +(fitOf(o).card.off ?? 0.8)); // seconds the hand is off the wheel before it lets go
      const ease = (u) => smooth(clamp(u, 0, 1));
      function seatPose(o, sk, t) {
        const view = o.view || "side", G = seatGeo(o, sk);
        if (sk !== "driver" || o.hands === false) return LEGS_T[view];
        const k = G.k, rel = (p) => [(p[0] - G.x) / k, (p[1] - G.y) / k];
        let H0, H1;
        if (view === "side") { H0 = rimPt(o, Math.PI / 2 + 0.38, t); H1 = rimPt(o, Math.PI / 2 - 0.38, t); }
        else { H0 = rimPt(o, Math.PI + 0.3, t); H1 = rimPt(o, -0.3, t); }
        // the card: the passenger-side hand leaves the rim, reaches across, lets go, comes back
        const u = cardPhase(o, t);
        if (u != null && u > -cardOff(o) && u < 0.75) {
          const cg = cardGeo(o), w = u < 0 ? ease((u + cardOff(o)) / 0.55) : 1 - ease((u - 0.12) / 0.55);
          const iFree = view === "side" ? 1 : (view === "front" ? (G.x < 0 ? 1 : 0) : (G.x > 0 ? 0 : 1));
          const Hb = iFree ? H1 : H0, Hn = [lerp(Hb[0], cg.reach[0], w), lerp(Hb[1], cg.reach[1], w) - Math.sin(Math.PI * w) * 3];
          if (iFree) H1 = Hn; else H0 = Hn;
        }
        if (view === "side") return { lean: -2, bob: 23, legs: [{ ik: [26, -3], bend: "up" }, { ik: [23, -1], bend: "up" }], arms: [{ ik: rel(H0), elbow: "down" }, { ik: rel(H1), elbow: "down" }] };
        if (view === "front") return { view: "front", bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: rel(H0) }, { ik: rel(H1) }] };
        return { view: "back", bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: rel(H0) }, { ik: rel(H1) }] };
      }
      const xyOf = (o, s) => {
        const view = o.view || "side";
        if (view === "side") return [o.x ?? 960 + 4 * s * (o.face || 1), o.y ?? (o.ground != null ? o.ground - GROUND * s : 438)];
        return [o.x ?? 960, o.y ?? (view === "front" ? 640 : 540)];
      };

      // ------------------------------------------------------------------ shared bits
      const cols = (o) => {
        const n = !!o.night, col = o.color || OLIVE;
        return { col, n, trim: o.trim || (n ? "#2b3024" : STEEL), seatC: o.seat || (n ? "#1f2219" : VINYL), lining: o.lining || (n ? "#4a5040" : "#7d856a"), dash: n ? "#22261d" : DASHC, floor: n ? "#25281f" : FLOORC, canvas: CANVAS, bed: BEDC };
      };
      // a red extinguisher with a blue band, standing (local units, base at y0), in two clip straps
      function extinguisher(par, x, y0, k, band, clips) {
        const w = 3.4 * k, h = 26 * k, top = y0 - h;
        pthC(par, rndD(x - w, top, x + w, y0, 2.6 * k), "#c3352b", 0.32);
        pthC(par, ptsD([[x - w, top + h * 0.38], [x + w, top + h * 0.38], [x + w, top + h * 0.38 + 3.2 * k], [x - w, top + h * 0.38 + 3.2 * k]]), band || "#2f6fd0", 0.22);
        pthC(par, `M${r2(x - w + 1 * k)},${r2(top + 3 * k)} L${r2(x - w + 1 * k)},${r2(y0 - 3 * k)}`, "none", 0.7 * k, { stroke: "#e2685d" });
        pthC(par, ptsD([[x - 1.6 * k, top], [x + 1.6 * k, top], [x + 1.4 * k, top - 2.6 * k], [x - 1.4 * k, top - 2.6 * k]]), "#1e2022", 0.25); // valve
        pthC(par, `M${r2(x - 1 * k)},${r2(top - 2.4 * k)} L${r2(x + 4.4 * k)},${r2(top - 4.2 * k)}`, "none", 1.1 * k, { stroke: "#1e2022" }); // handle
        pthC(par, `M${r2(x + 1.4 * k)},${r2(top - 1.6 * k)} Q${r2(x + 6 * k)},${r2(top + 2 * k)} ${r2(x + w + 0.6 * k)},${r2(top + 9 * k)}`, "none", 0.9 * k, { stroke: "#1e2022" }); // hose
        if (clips) for (const v of [0.22, 0.72]) pthC(par, ptsD([[x - w - 0.8 * k, top + h * v], [x + w + 0.8 * k, top + h * v], [x + w + 0.8 * k, top + h * v + 1.8 * k], [x - w - 0.8 * k, top + h * v + 1.8 * k]]), "#24271f", 0.2);
      }
      // the radio set on the dashboard, seen from behind the seats (front panel) or from the side
      function radioSet(par, x, y, k, face) {
        const R = { lamp: null, dial: null, rings: null, c: [x, y] };
        if (face === "panel") {
          pthC(par, rndD(x - 11 * k, y - 8 * k, x + 11 * k, y + 1 * k, 1 * k), "#3d4433", 0.32);
          pthC(par, rndD(x - 9.5 * k, y - 6.8 * k, x - 1 * k, y - 1.2 * k, 0.6 * k), "#1a1d17", 0.2);
          R.dial = pthC(par, rndD(x - 8.6 * k, y - 6 * k, x - 1.9 * k, y - 2 * k, 0.4 * k), "#53604a", 0);
          for (const [dx, rr] of [[3, 1.7], [7.4, 1.7]]) { pthC(par, ellD(x + dx * k, y - 4 * k, rr * k, rr * k), "#22251d", 0.22); pthC(par, `M${r2(x + dx * k)},${r2(y - 4 * k)} L${r2(x + dx * k)},${r2(y - 5.5 * k)}`, "none", 0.4 * k, { stroke: "#c9cfc0" }); }
          R.lamp = pthC(par, ellD(x + 9.4 * k, y - 6.6 * k, 0.75 * k, 0.75 * k), "#5a1d18", 0.15);
          for (let i = 0; i < 4; i++) pthC(par, `M${r2(x + (1.2 + i * 1.6) * k)},${r2(y - 0.6 * k)} L${r2(x + (1.2 + i * 1.6) * k)},${r2(y - 1.8 * k)}`, "none", 0.35 * k, { stroke: "#15170f" }); // speaker grille
          // the handset on its hook at the side, a coiled cord
          pthC(par, rndD(x + 11.5 * k, y - 7 * k, x + 14.5 * k, y + 1.5 * k, 1.2 * k), "#191b16", 0.25);
          pthC(par, `M${r2(x + 13 * k)},${r2(y + 1.5 * k)} q${r2(1.4 * k)},${r2(1.2 * k)} 0,${r2(2.4 * k)} q${r2(-1.4 * k)},${r2(1.2 * k)} 0,${r2(2.4 * k)} q${r2(1.4 * k)},${r2(1.2 * k)} 0,${r2(2.4 * k)}`, "none", 0.45 * k, { stroke: "#191b16" });
          pthC(par, `M${r2(x - 9 * k)},${r2(y - 8 * k)} L${r2(x - 11 * k)},${r2(y - 18 * k)}`, "none", 0.5 * k, { stroke: "#191b16" }); // aerial lead
        } else if (face === "side") { // edge-on box on the dash top (side view)
          pthC(par, rndD(x - 6 * k, y - 9 * k, x + 6 * k, y, 0.8 * k), "#3d4433", 0.3);
          pthC(par, rndD(x - 7.2 * k, y - 8 * k, x - 6 * k, y - 1 * k, 0.3 * k), "#1a1d17", 0.15);
          R.lamp = pthC(par, ellD(x - 6.6 * k, y - 7 * k, 0.7 * k, 0.7 * k), "#5a1d18", 0.12);
          pthC(par, rndD(x - 9.6 * k, y - 6 * k, x - 7.8 * k, y + 2 * k, 0.8 * k), "#191b16", 0.2); // handset
          pthC(par, `M${r2(x - 8.7 * k)},${r2(y + 2 * k)} q${r2(1 * k)},${r2(1.2 * k)} 0,${r2(2.4 * k)} q${r2(-1 * k)},${r2(1.2 * k)} 0,${r2(2.4 * k)}`, "none", 0.4 * k, { stroke: "#191b16" });
          pthC(par, `M${r2(x + 4 * k)},${r2(y - 9 * k)} L${r2(x + 6 * k)},${r2(y - 20 * k)}`, "none", 0.45 * k, { stroke: "#191b16" });
          R.c = [x - 7 * k, y - 4 * k];
        } else { // its back (front view, through the glass)
          pthC(par, rndD(x - 10 * k, y - 7 * k, x + 10 * k, y + 1 * k, 1 * k), "#353b2d", 0.3);
          pthC(par, `M${r2(x - 6 * k)},${r2(y - 3 * k)} L${r2(x + 6 * k)},${r2(y - 3 * k)}`, "none", 0.4 * k, { stroke: "#20231b" });
          pthC(par, `M${r2(x + 8 * k)},${r2(y - 7 * k)} L${r2(x + 10 * k)},${r2(y - 17 * k)}`, "none", 0.5 * k, { stroke: "#191b16" });
        }
        R.rings = el("g", { opacity: 0 }, par);
        R.ringP = [0, 1, 2].map(() => pthC(R.rings, "", "none", 0.35 * k, { stroke: "#e7efd9" }));
        R.k = k;
        return R;
      }
      function drawRadio(R, o, t) {
        if (!R) return;
        const F = fitOf(o).radio, talk = F && typeof F === "object" && Array.isArray(F.talk) ? F.talk : null;
        const on = talk && talk.some(([a, b]) => t >= a && t < b);
        if (R.lamp) R.lamp.setAttribute("fill", on && Math.sin(t * 31) + Math.sin(t * 13) > -0.4 ? "#ff5a44" : "#5a1d18");
        if (R.dial) R.dial.setAttribute("fill", on ? "#c7f0a8" : o.night ? "#7fae6a" : "#53604a");
        if (!on) { R.rings.setAttribute("opacity", 0); return; }
        R.rings.setAttribute("opacity", 0.85);
        R.ringP.forEach((p, i) => { const u = ((t * 1.6 + i / 3) % 1), rr = (2 + u * 9) * R.k; p.setAttribute("d", `M${r2(R.c[0] - rr)},${r2(R.c[1])} a${r2(rr)},${r2(rr * 0.8)} 0 0,1 ${r2(2 * rr)},0`); p.setAttribute("opacity", r3(1 - u)); });
      }
      // a laminated card (local), corner at (x, y), angle a
      function cardPath(x, y, a, k) { const c = Math.cos(a), s = Math.sin(a), P = [[-4.5, -3], [4.5, -3], [4.5, 3], [-4.5, 3]].map(([u, v]) => [x + (u * c - v * s) * k, y + (u * s + v * c) * k]); return ptsD(P); }

      // ------------------------------------------------------------------ side view: the near wall cut away (a set section)
      function buildSide(E, o, L, g, K) {
        const P = cols(o), F = fitOf(o), crew = crewOf(o), backX = crew ? -80 : -14, f = o.face || 1;
        const FAR = L(-10), BENCH = L(-8), EXT = L(-7.9), MIDL = L(-4.72), WHEEL = L(wheelGeo(o).lane === "near" ? -4.5 : -4.85);
        E.glassL = L(-9.6);
        void f;
        // ---- the far wall (faces the camera): door panels with their windows cut out, B-pillar, headliner, the dash, the floor
        const frontWin = [[6, -14], [57, -14], [57, -49], [53, -53], [6, -53]], backWin = [[-74, -16], [-12, -16], [-12, -51], [-74, -51]];
        const wall = [[backX, -58], [64, -58], [66, -14], [66, FLOOR], [backX, FLOOR]];
        pthC(FAR, ptsD(wall) + " " + ptsD(frontWin) + (crew ? " " + ptsD(backWin) : ""), P.trim, 0.32, { "fill-rule": "evenodd" });
        pthC(FAR, `M0,-56 L0,${FLOOR - 4} M${crew ? -80 + 3 : backX + 3},-12 L64,-12`, "none", 0.22, { stroke: tone(P.trim, 0.62) }); // door seam, belt line
        pthC(FAR, ptsD([[-3.5, -58], [3, -58], [3, FLOOR - 6], [-3.5, FLOOR - 6]]), tone(P.trim, 0.86), 0.25); // B-pillar
        for (const [x0, x1] of crew ? [[6, 57], [-74, -12]] : [[6, 57]]) { pthC(FAR, ptsD([[x0 + 4, 4], [x1 - 6, 4], [x1 - 7, 16], [x0 + 5, 16]]), tone(P.trim, 0.8), 0.2); pthC(FAR, `M${x1 - 12},-6 L${x1 - 5},-6`, "none", 0.9, { stroke: "#1f2219" }); } // door pockets + handles
        for (let x = backX + 6; x < 62; x += 9) pthC(FAR, ellD(x, -10, 0.35, 0.35), tone(P.trim, 0.55), 0); // rivets under the belt
        pthC(FAR, "M6.5,-14 L56.5,-14 M-73.5,-16 L-12.5,-16", "none", 0.6, { stroke: "#cfe3ea", opacity: crew ? 0.55 : 0 });
        pthC(FAR, ptsD([[backX, -58], [64, -58], [63.6, -55.5], [backX, -55.5]]), P.lining, 0.2); // headliner
        pthC(FAR, "M20,-55.5 Q25,-51 30,-55.5 M-46,-55.5 Q-41,-51 -36,-55.5", "none", 0.5, { stroke: tone(P.trim, 0.6) }); // grab handles
        E.dome = pthC(FAR, "M-8,-55.6 L2,-55.6 L1,-53.6 L-7,-53.6 Z", o.night ? "#ffe9b8" : "#d9dcd6", 0.12);
        // the windscreen edge-on (the front wall is glass above the dash)
        pthC(FAR, "M64,-58 L66,-14", "none", 1.1, { stroke: "#cfe3ea", opacity: 0.65 });
        // the floor: ribbed steel, its top face seen a little from above (far edge higher)
        pthC(FAR, ptsD([[backX, FLOOR - 6], [66, FLOOR - 6], [66, FLOOR], [backX, FLOOR]]), P.floor, 0.25);
        for (let x = backX + 5; x < 64; x += 7) pthC(FAR, `M${x},${FLOOR - 5.4} L${x - 1},${FLOOR - 0.6}`, "none", 0.25, { stroke: tone(P.floor, 0.7) });
        // the dashboard: a flat steel top, the instrument face slanting down to the footwell, the kick panel to the floor
        pthC(FAR, ptsD([[45, -16], [66, -16], [66, FLOOR - 6], [57, FLOOR - 6], [55, 6], [49, 4]]), P.dash, 0.32);
        pthC(FAR, "M45,-16 L49,4", "none", 0.6, { stroke: tone(P.dash, 1.6) });
        E.dashGlow = pthC(FAR, ellD(46.6, -9.5, 0.9, 2.2) + " " + ellD(47.8, -3, 0.9, 2.2), o.night ? "#9fe3b8" : "#d9ddcf", 0.18);
        if (F.radio) E.radio = radioSet(FAR, 57, -16, 1, "side");
        // ---- the benches (one piece across the cab — every rider sits ON it): cushion with its top face, the backrest, the steel base
        const bench = (dx, row) => { // dx = the seat root x of that row (the hip sits a little ahead of the backrest)
          const q = (P0) => P0.map(([x, y]) => [x + dx, y]);
          pthC(BENCH, ptsD(q([[-11, 20], [-11, 13], [17, 12], [19.5, 14.5], [19.5, 20]])), P.seatC, 0.32);
          pthC(BENCH, ptsD(q([[-13, 9], [15, 8.4], [17, 12], [-11, 13]])), tone(P.seatC, 1.35), 0.25); // the cushion's top face
          pthC(BENCH, ptsD(q([[-10, 13], [-16, -22], [-23, -21], [-18, 20]])), P.seatC, 0.32); // backrest
          pthC(BENCH, ptsD(q([[-16, -22], [-23, -21], [-22, -25], [-15.5, -26]])), tone(P.seatC, 1.3), 0.22);
          pthC(BENCH, `M${-13.5 + dx},-4 L${-20 + dx},-3.5 M${-12 + dx},6 L${-18.5 + dx},6.5`, "none", 0.22, { stroke: tone(P.seatC, 1.6) }); // vinyl seams
          pthC(BENCH, ptsD(q([[-11, 20], [19, 20], [19, FLOOR - 1], [-11, FLOOR - 1]])), tone(P.trim, 0.9), 0.3); // steel base
          pthC(BENCH, ptsD(q([[-7, 22], [16, 22], [16, FLOOR - 2.5], [-7, FLOOR - 2.5]])), "#1b1d16", 0.2); // the dark space under the seat
          void row;
        };
        bench(FX, 0); if (crew) bench(BX, 1);
        // the cab's rear wall edge (behind the crew bench, or right behind the front bench in a short cab), the rifle rack edge-on
        pthC(BENCH, ptsD([[backX - 0.5, -58], [backX + 2.5, -58], [backX + 2.5, FLOOR - 6], [backX - 0.5, FLOOR - 6]]), tone(P.trim, 0.75), 0.25);
        if (F.rack) { pthC(BENCH, ptsD([[backX + 2.5, -46], [backX + 6, -46], [backX + 6, -43], [backX + 2.5, -43]]) + " " + ptsD([[backX + 2.5, -36], [backX + 6, -36], [backX + 6, -33], [backX + 2.5, -33]]), "#24271f", 0.2); if (rackGun(o)) E.rackGun = pthC(BENCH, ptsD([[backX + 3, -45], [backX + 5.6, -45], [backX + 5.2, -34], [backX + 3.4, -34]]), "#2b2e31", 0.25); }
        // ---- extinguishers clipped to the back of the front bench (far one a little back / up), the gear lever, the water can
        const nE = F.extinguishers ?? 0;
        const brk = (x, y0, k) => { for (const v of [0.22, 0.72]) { const y = y0 - 26 * k + 26 * k * v + 0.9 * k; pthC(EXT, ptsD([[x + 3.4 * k, y - 0.8], [FX - 18 - (y < 0 ? 3 : 1), y - 0.8], [FX - 18 - (y < 0 ? 3 : 1), y + 0.8], [x + 3.4 * k, y + 0.8]]), "#24271f", 0.18); } };
        if (nE >= 2) { brk(FX - 31, 6, 0.92); extinguisher(EXT, FX - 31, 6, 0.92, F.band, true); }
        if (nE >= 1) { brk(FX - 27, 8, 1); extinguisher(EXT, FX - 27, 8, 1, F.band, true); }
        pthC(MIDL, "M36,30 L31,-1", "none", 1.3, { stroke: "#1c1e1a" }); pthC(MIDL, ellD(30.8, -2.2, 2, 1.8), "#1c1e1a", 0.2); // gear lever on the hump
        pthC(MIDL, ptsD([[30, 30], [44, 30], [45, 33.6], [29, 33.6]]), tone(P.floor, 0.8), 0.2);
        // the steering wheel: the column up from the floor, the near-horizontal rim (drawCabin draws it edge-on), the hub
        const W0 = wheelGeo(o), c = W0.c;
        pthC(WHEEL, `M${r2(c[0] + 18)},${r2(c[1] + 24)} L${r2(c[0])},${r2(c[1])}`, "none", 2.4, { stroke: "#1d2019" });
        E.wheelRim = pthC(WHEEL, "", "none", 1.35, { stroke: "#181a15" });
        pthC(WHEEL, ellD(c[0], c[1], 2, 1.4), "#2b2f27", 0.2);
        // ---- per-lane layers (the box under the passenger place, the can, the laps, the card) — sorted with their riders
        const zLane = (lane) => (lane === "near" ? -4.05 : lane === "mid" ? -4.75 : -4.85), zRider = (lane) => (lane === "near" ? -4 : lane === "mid" ? -4.7 : -4.8);
        const pg = seatGeo(o, "passenger");
        if (F.box) {
          const BL = L(zLane(pg.lane)), B = typeof F.box === "object" ? F.box : {};
          E.box = { g: el("g", {}, BL), B, gx: pg.x, gy: pg.y, k: pg.k }; // drawn relative to the passenger's root x (box x −4..18 under the cushion)
          const bg = E.box.g;
          E.box.mags = el("g", {}, bg);
          const nM = B.mags ?? 6;
          for (let i = 0; i < nM; i++) pthC(E.box.mags, ptsD([[-2 + i * 2.2, 17.5], [-0.4 + i * 2.2, 17.5], [0 + i * 2.2, 23], [-1.6 + i * 2.2, 23]]), "#1a1c1d", 0.2);
          if (B.rations !== false) { pthC(E.box.mags, ptsD([[11, 18.5], [17, 18.5], [17, 23], [11, 23]]), "#8b8458", 0.22); pthC(E.box.mags, "M11,20.6 L17,20.6", "none", 0.25, { stroke: "#5d5838" }); }
          E.box.body = pthC(bg, ptsD([[-4, 22], [18, 22], [18, FLOOR - 1], [-4, FLOOR - 1]]), "#55603f", 0.3);
          pthC(bg, "M-2,26.5 L16,26.5", "none", 0.25, { stroke: "#3b4430" });
          pthC(bg, "M10,29 L16,29", "none", 0.9, { stroke: "#20231a" }); // handle at the front
          E.box.lid = pthC(bg, "", "#5c6845", 0.3);
        }
        if (F.can) { const CL = L(zLane(pg.lane)); const cc = typeof F.can === "string" ? F.can : "#2f5fa8"; const x0 = FX - 40 + (pg.x - FX), y1 = FLOOR - 0.5 + (pg.y - FLOOR); pthC(CL, rndD(x0, y1 - 15, x0 + 10, y1, 1.4), cc, 0.3); pthC(CL, ptsD([[x0 + 2, y1 - 15], [x0 + 6, y1 - 15], [x0 + 5.5, y1 - 18], [x0 + 2.5, y1 - 18]]), tone(cc, 0.7), 0.22); pthC(CL, `M${x0 + 1.5},${y1 - 10} L${x0 + 8.5},${y1 - 10}`, "none", 0.3, { stroke: tone(cc, 1.4) }); }
        E.laps = (F.lap || []).map((Lp) => {
          const G = seatGeo(o, Lp.seat || "back"), LL = L(zRider(G.lane) + 0.02, false), gg = el("g", {}, LL), inner = el("g", {}, gg);
          const item = Lp.item || "retort_stand";
          if (H.PROPS[item]) H.PROPS[item](inner, { ...(Lp.props || {}) });
          inner.setAttribute("transform", item === "retort_stand" ? `translate(${r2(Lp.dx ?? 12)},-28.5) rotate(${Lp.rot ?? 90}) scale(0.9)` : `translate(${r2(Lp.dx ?? -2)},-27.5) rotate(${Lp.rot ?? 0}) scale(0.9)`);
          return { Lp, g: gg };
        });
        if (F.card) { const CL = L(zRider(pg.lane) + 0.03, true); E.card = pthC(CL, "", "#f3f1e6", 0.28); E.cardL = CL; }
        // ---- the outside of the truck (front layer): roof skin, the front face, the cut edges, the floor slab, chassis, wheels, the bed
        const col = P.col, hl = tone(col, 1.25), dk = tone(col, 0.75);
        pthC(g, ptsD([[backX - 4, -64], [70, -64], [72, -60], [72, -57], [backX - 4, -57]]), col, 0.34); // roof skin (cut)
        pthC(g, `M${backX - 2},-62.6 L68,-62.6`, "none", 0.5, { stroke: hl });
        pthC(g, ptsD([[backX - 4, -57], [backX, -57], [backX, FLOOR], [backX - 4, FLOOR]]), col, 0.3); // rear wall (cut)
        pthC(g, ptsD([[66, -14], [72, -14], [72.5, 66], [66.5, 66]]), col, 0.34); // front face below the glass (cut)
        pthC(g, ptsD([[66, -57], [68.5, -57], [70.5, -14], [67.5, -14]]), "none", 0.32, { stroke: INK }); // the windscreen pane edge-on
        pthC(g, "M67.4,-55 L69.6,-16", "none", 0.8, { stroke: "#d8ecf2", opacity: 0.7 });
        pthC(g, ptsD([[backX - 4, FLOOR], [72.5, FLOOR], [72.5, 45], [backX - 4, 45]]), dk, 0.34); // floor slab
        pthC(g, ptsD([[66, 44], [74, 44], [75, 60], [66.5, 62]]), col, 0.3); // the lower front
        pthC(g, ptsD([[64, 58], [77, 58], [77, 66], [64, 66]]), "#2a2d24", 0.3); // bumper
        pthC(g, ptsD([[72.5, 30], [75.5, 30], [75.5, 40], [72.5, 40]]), "#f1f0e2", 0.25); // headlamp (side)
        pthC(g, ptsD([[-520, 52], [64, 52], [64, 60], [-520, 60]]), "#26291f", 0.3); // chassis rail
        // the front wheel under the cab: the arch / mudguard, the tyre (rolls with the drive)
        pthC(g, `M${FRONT_AX - 37},${GROUND - WR - 2} A37,37 0 0,1 ${FRONT_AX + 37},${GROUND - WR - 2} L${FRONT_AX + 33},${GROUND - WR - 2} A33,33 0 0,0 ${FRONT_AX - 33},${GROUND - WR - 2} Z`, dk, 0.3);
        // steps under the doors
        for (const [x0, x1] of crew ? [[44, 62], [-40, -16]] : [[44, 62]]) { pthC(g, `M${x0},45 L${x0},76 M${x1},45 L${x1},76`, "none", 1.4, { stroke: "#25281f" }); for (const y of [58, 74]) pthC(g, ptsD([[x0 - 1, y], [x1 + 1, y], [x1 + 1, y + 2.6], [x0 - 1, y + 2.6]]), "#33372c", 0.25); }
        // the bed behind the cab: dropside planks, the canvas tilt over hoops (rope eyes), a locker, the tandem rear wheels
        const bx = backX - 8;
        pthC(g, ptsD([[-560, 12], [bx, 12], [bx, 50], [-560, 50]]), P.bed, 0.34);
        for (const y of [24, 37]) pthC(g, `M-560,${y} L${bx},${y}`, "none", 0.3, { stroke: tone(P.bed, 0.62) });
        pthC(g, `M-560,-70 L${bx - 10},-70 Q${bx},-70 ${bx},-60 L${bx},12 L-560,12 Z`, P.canvas, 0.36);
        for (let x = bx - 50; x > -560; x -= 56) pthC(g, `M${x},-69 L${x},11`, "none", 0.5, { stroke: tone(P.canvas, 0.68) });
        for (let x = bx - 12; x > -560; x -= 15) pthC(g, ptsD([[x, 7], [x + 2.5, 7], [x + 2.5, 10], [x, 10]]), "#3d4029", 0);
        pthC(g, `M-560,-66 L${bx - 9},-66`, "none", 0.5, { stroke: tone(P.canvas, 1.22) });
        pthC(g, ptsD([[-170, 54], [-112, 54], [-112, 74], [-170, 74]]), tone(P.bed, 0.85), 0.3);
        for (const ax of REAR_AX) pthC(g, `M${ax - 36},${GROUND - WR - 1} A36,36 0 0,1 ${ax + 36},${GROUND - WR - 1} Z`, "#15170f", 0);
        const wheel = (cx) => { const wg = el("g", {}, g); pthC(wg, ellD(0, 0, WR, WR), "#191b16", 0.42); for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * Math.PI; pthC(wg, `M${r2(27 * Math.cos(a))},${r2(27 * Math.sin(a))} L${r2(30.5 * Math.cos(a))},${r2(30.5 * Math.sin(a))}`, "none", 2.2, { stroke: "#191b16" }); } pthC(wg, ellD(0, 0, 14, 14), "#555c45", 0.3); const sp = el("g", {}, wg); for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * Math.PI; pthC(sp, ellD(9.5 * Math.cos(a), 9.5 * Math.sin(a), 1.3, 1.3), "#2b2f24", 0.15); } pthC(wg, ellD(0, 0, 4.5, 4.5), "#3a3f30", 0.25); return { wg, sp, cx, cy: GROUND - WR }; };
        E.wheels = [FRONT_AX, ...REAR_AX].map(wheel);
        E.wheelR = WR;
        E.tail = pthC(g, `M${-560},20 L${-556},20 L${-556},28 L${-560},28 Z`, "#9b2a22", 0);
        E.beam = el("path", { d: "M75,6 L190,-4 L190,18 Z", fill: "#fff4cf", opacity: 0 }, g);
        E.W = { front: frontWin, back: crew ? backWin : frontWin };
        // the ground shadow under the truck (in the far layer, under everything)
        el("ellipse", { cx: -60, cy: GROUND + 1, rx: 260, ry: 4.5, fill: "#000", opacity: 0.3 }, FAR);
      }

      // ------------------------------------------------------------------ front view: from ahead of the truck, through the two panes
      const FW_T = { win: [[-62, -46], [62, -46], [64, 6], [-64, 6]] };
      const PANES = [[[-62, -46], [-3, -46], [-3, 6], [-64, 6]], [[3, -46], [62, -46], [64, 6], [3, 6]]];
      function buildFront(E, o, L, g, K) {
        const P = cols(o), F = fitOf(o), crew = crewOf(o), rhd = rhdOf(o);
        const BACK = L(-12), FSEAT = L(-8), WHEEL = L(-5), DASH = L(-4);
        E.glassL = L(-2);
        { const cp = el("clipPath", { id: K.cid + "fw" }, K.defs); el("path", { d: PANES.map((Q) => ptsD(Q)).join(" ") }, cp); for (const ly of [BACK, FSEAT, WHEEL, DASH]) ly.setAttribute("clip-path", `url(#${K.cid}fw)`); }
        // the inside seen through the glass: headliner, the side walls, the rear wall with its small window (the bed's canvas behind), the rack
        pthC(BACK, ptsD([[-70, -50], [70, -50], [70, 20], [-70, 20]]), tone(P.trim, 0.95), 0.25);
        pthC(BACK, ptsD([[-70, -50], [70, -50], [48, -40], [-48, -40]]), P.lining, 0.25); // headliner receding
        pthC(BACK, "M-48,-40 L-48,20 M48,-40 L48,20", "none", 0.35, { stroke: tone(P.trim, 0.65) }); // the rear corners
        pthC(BACK, ptsD([[-48, -40], [48, -40], [48, 20], [-48, 20]]), tone(P.trim, 1.06), 0.25); // the rear wall
        pthC(BACK, rndD(-13, -22, 13, -12, 1.5), "#2b2e20", 0.3); pthC(BACK, "M-10,-20 L-6,-14", "none", 0.5, { stroke: "#4b5038" }); // rear window (the tilt inside)
        if (F.rack) { // on the rear wall above the passenger-side crew place (the passenger can reach up behind for it)
          const rx = 20 * (rhd ? 1 : -1);
          pthC(BACK, ptsD([[rx - 19, -39.5], [rx + 19, -39.5], [rx + 19, -36.5], [rx - 19, -36.5]]), "#3b3f30", 0.25); // the rack rail
          for (const bx of [rx - 14, rx + 12]) pthC(BACK, `M${bx},-36.5 L${bx},-31.5 L${bx + 2.5},-31.5`, "none", 0.9, { stroke: "#1f2219" }); // its hooks
          if (rackGun(o)) { const rg = el("g", { transform: `translate(${rx - 6.5},-31) scale(0.72)` }, BACK); H.PROPS.carbine(rg, {}); E.rackGun = rg; }
        }
        if (crew) { // the crew bench back (behind the crew riders)
          pthC(BACK, ptsD([[-42, -12], [42, -12], [43, 16], [-43, 16]]), P.seatC, 0.3);
          pthC(BACK, "M-14,-11 L-14,15 M14,-11 L14,15", "none", 0.25, { stroke: tone(P.seatC, 1.5) });
        }
        // the front bench back (behind the front riders), three places
        pthC(FSEAT, rndD(-60, -18, 60, 22, 3), P.seatC, 0.32);
        pthC(FSEAT, "M-19,-16 L-19,20 M19,-16 L19,20", "none", 0.25, { stroke: tone(P.seatC, 1.5) });
        pthC(FSEAT, "M-58,-16 L58,-16", "none", 0.4, { stroke: tone(P.seatC, 1.45) });
        // the steering wheel (near flat): column, rim, spokes (turn with steer)
        const c = wheelGeo(o).c;
        pthC(WHEEL, `M${c[0]},${c[1]} L${c[0] + (rhd ? 3 : -3)},${c[1] + 12}`, "none", 3, { stroke: "#181a15" });
        E.wheelRim = pthC(WHEEL, ellD(c[0], c[1], 15, 4.2), "none", 1.6, { stroke: "#181a15" });
        E.wheelSp = pthC(WHEEL, "", "none", 1, { stroke: "#24271f" }); E.wheelC = c; E.wheelRx = 15; E.wheelRy = 4.2;
        // the dashboard across the bottom of the panes: flat steel, gauges (backs), the radio set's back in the middle
        pthC(DASH, ptsD([[-70, 3], [70, 3], [70, 20], [-70, 20]]), P.dash, 0.32);
        pthC(DASH, "M-70,4.4 L70,4.4", "none", 0.5, { stroke: tone(P.dash, 1.7) });
        if (F.radio) E.radio = radioSet(DASH, 14 * (rhd ? 1 : -1), 3.2, 0.9, "back");
        E.dashGlow = el("ellipse", { cx: c[0], cy: 2, rx: 12, ry: 4, fill: "#9fe3b8", opacity: o.night ? 0.16 : 0 }, DASH);
        // the cab front (front layer): the flat face round the panes, the centre pillar, the roof edge + marker lamps, grille, headlamps,
        // bumper, the wheels below, mirrors on arms, the parked wipers
        const col = P.col, hl = tone(col, 1.25), dk = tone(col, 0.78);
        const face = [[-74, -58], [74, -58], [76, -54], [76, 74], [-76, 74], [-76, -54]];
        pthC(g, ptsD(face) + " " + PANES.map((Q) => ptsD(Q)).join(" "), col, 0.36, { "fill-rule": "evenodd" });
        pthC(g, "M-72,-55.5 L72,-55.5", "none", 0.6, { stroke: hl });
        for (const x of [-30, 0, 30]) pthC(g, ptsD([[x - 3, -57.6], [x + 3, -57.6], [x + 3, -55], [x - 3, -55]]), "#e7b04a", 0.2); // roof marker lamps
        pthC(g, "M-66,8 L66,8", "none", 0.4, { stroke: dk });
        pthC(g, ptsD([[-30, 16], [30, 16], [30, 44], [-30, 44]]), tone(col, 0.82), 0.32); // grille: vertical slots
        for (let x = -26; x <= 26; x += 6.5) pthC(g, ptsD([[x - 1.4, 19], [x + 1.4, 19], [x + 1.4, 41], [x - 1.4, 41]]), "#1d2019", 0.2);
        pthC(g, "M-60,12 L60,12", "none", 0.35, { stroke: dk });
        for (const sx of [-1, 1]) {
          pthC(g, ellD(57 * sx, 33, 8.5, 8.5), "#2b2e26", 0.32); pthC(g, ellD(57 * sx, 33, 6, 6), "#eceee2", 0.28); // headlamp in its bezel
          for (const a of [-0.7, 0, 0.7]) pthC(g, `M${r2(57 * sx + 7 * Math.sin(a))},${r2(33 - 7 * Math.cos(a))} L${r2(57 * sx + 7 * Math.sin(a))},${r2(33 + 7 * Math.cos(a))}`, "none", 0.5, { stroke: "#2b2e26" }); // brush guard
          pthC(g, rndD(Math.min(52 * sx, 60 * sx), 45, Math.max(52 * sx, 60 * sx), 48.5, 1), "#e7943a", 0.2); // indicator
          pthC(g, `M${74 * sx},-30 L${90 * sx},-34 M${74 * sx},-8 L${90 * sx},-14`, "none", 1.2, { stroke: "#1f2219" }); // mirror arms
          pthC(g, rndD(Math.min(86 * sx, 96 * sx), -44, Math.max(86 * sx, 96 * sx), -10, 1.6), "#20231b", 0.3);
          pthC(g, rndD(Math.min(87.6 * sx, 94.4 * sx), -42, Math.max(87.6 * sx, 94.4 * sx), -12, 1), "#9fb6c0", 0.2);
          pthC(g, ptsD([[52 * sx, 74], [72 * sx, 74], [74 * sx, 118], [50 * sx, 118]]), "#191b16", 0.32); // the tyres below
          pthC(g, ptsD([[46 * sx, 60], [78 * sx, 60], [79 * sx, 70], [45 * sx, 70]]), dk, 0.3); // mudguards
        }
        pthC(g, ptsD([[-82, 56], [82, 56], [82, 66], [-82, 66]]), "#2a2d24", 0.34); // bumper
        pthC(g, ptsD([[-6, 58], [6, 58], [6, 64], [-6, 64]]), "#1c1e18", 0.2); // tow jaw
        pthC(g, ptsD([[-3, -46], [3, -46], [3, 6], [-3, 6]]), col, 0.3); // the centre pillar
        E.wipers = [0, 1].map(() => pthC(E.glassL, "", "none", 0.9, { stroke: "#16191b" }));
        E.wipe = { base: 5, px: [-58, 6], len: 46 };
        { const cp = el("clipPath", { id: K.cid + "gw" }, K.defs); el("path", { d: PANES.map((Q) => ptsD(Q)).join(" ") }, cp); E.glassL.setAttribute("clip-path", `url(#${K.cid}gw)`); }
        E.FW = FW_T;
        if (F.card) { E.card = pthC(L(-5.5), "", "#f3f1e6", 0.28); }
      }

      // ------------------------------------------------------------------ rear view: from the crew bench, looking forward
      const RW_T = { win: [[-60, -44], [60, -44], [62, -6], [-62, -6]], left: [[-70, -42], [-140, -50], [-140, 2], [-72, -4]], right: [[70, -42], [140, -50], [140, 2], [72, -4]] };
      function buildRear(E, o, L, g, K) {
        const P = cols(o), F = fitOf(o), rhd = rhdOf(o);
        E.glassL = L(-15);
        const SHELL = L(-12), FSEAT = L(-6);
        const wins = [[[-60, -44], [-3, -44], [-3, -6], [-62, -6]], [[3, -44], [60, -44], [62, -6], [3, -6]], RW_T.left, RW_T.right];
        pthC(SHELL, ptsD([[-150, -90], [150, -90], [150, 90], [-150, 90]]) + " " + wins.map((Q) => ptsD(Q)).join(" "), P.trim, 0.3, { "fill-rule": "evenodd" });
        pthC(SHELL, ptsD([[-150, -90], [150, -90], [150, -52], [62, -44], [-62, -44], [-150, -52]]), P.lining, 0.3); // headliner
        pthC(SHELL, ptsD([[-3, -44], [3, -44], [3, -6], [-3, -6]]), tone(P.trim, 0.85), 0.25); // centre pillar
        pthC(SHELL, "M-60,-44 L-62,-6 M60,-44 L62,-6", "none", 1.6, { stroke: tone(P.trim, 0.78) });
        pthC(SHELL, ptsD([[-62, -45], [-72, -42], [-72, -4], [-62, -6]]) + " " + ptsD([[62, -45], [72, -42], [72, -4], [62, -6]]), tone(P.trim, 0.85), 0.25); // A-pillars
        E.dome = pthC(SHELL, "M-6,-49 L6,-49 L5,-46 L-5,-46 Z", o.night ? "#ffe9b8" : "#d9dcd6", 0.2);
        for (const sx of [-1, 1]) pthC(SHELL, `M${r1(sx * 84)},-46 Q${r1(sx * 92)},-41 ${r1(sx * 100)},-47`, "none", 0.7, { stroke: tone(P.trim, 0.6) }); // grab handles
        // the dashboard: flat steel, the instrument cluster before the driver, switches, the radio set in the middle, the gear lever
        const dsx = rhd ? 1 : -1;
        pthC(SHELL, ptsD([[-72, -6], [72, -6], [74, 18], [-74, 18]]), P.dash, 0.32);
        pthC(SHELL, "M-72,-4.8 L72,-4.8", "none", 0.5, { stroke: tone(P.dash, 1.7) });
        pthC(SHELL, rndD(36 * dsx - 13, -4, 36 * dsx + 13, 5, 1.5), "#1d2019", 0.25);
        E.dashGlow = el("ellipse", { cx: 36 * dsx, cy: 0, rx: 12, ry: 4, fill: "#9fe3b8", opacity: o.night ? 0.3 : 0 }, SHELL);
        for (const dx of [-7, 0, 7]) { pthC(SHELL, ellD(36 * dsx + dx, 0.5, 2.6, 2.6), "#e3e6da", 0.22); pthC(SHELL, `M${36 * dsx + dx},0.5 L${36 * dsx + dx + 1.6},-0.8`, "none", 0.35, { stroke: "#1b1d17" }); }
        for (let i = 0; i < 5; i++) pthC(SHELL, ellD(-36 * dsx - 10 + i * 5, 2, 0.9, 0.9), "#191b16", 0.15); // switches
        if (F.radio) E.radio = radioSet(SHELL, -16 * dsx, -5.6, 1.25, "panel");
        const c = wheelGeo(o).c;
        pthC(SHELL, `M${c[0]},${c[1]} L${c[0]},${c[1] + 10}`, "none", 3, { stroke: "#181a15" });
        E.wheelRim = pthC(SHELL, ellD(c[0], c[1], 15, 4.2), "none", 1.6, { stroke: "#181a15" }); E.wheelSp = pthC(SHELL, "", "none", 1, { stroke: "#24271f" }); E.wheelC = c; E.wheelRx = 15; E.wheelRy = 4.2;
        pthC(SHELL, "M0,-44 L0,-40 M-8,-40 L8,-40 L7.5,-35.5 L-7.5,-35.5 Z", "#2a2e26", 0.25); // mirror
        // the front bench back between the camera and the front riders (one piece, three places), extinguishers clipped on it, the lever
        { const LV = L(-9.5); pthC(LV, `M${r1(17 * dsx)},2 L${r1(16 * dsx)},-13`, "none", 1.4, { stroke: "#1c1e1a" }); pthC(LV, ellD(16 * dsx, -14.2, 2.2, 1.8), "#1c1e1a", 0.2); }
        pthC(FSEAT, `M-62,4 Q-62,-3 -55,-3 L55,-3 Q62,-3 62,4 L64,90 L-64,90 Z`, P.seatC, 0.34);
        pthC(FSEAT, "M-21,-1 L-21,88 M21,-1 L21,88", "none", 0.3, { stroke: tone(P.seatC, 1.5) });
        pthC(FSEAT, "M-58,1 L58,1", "none", 0.5, { stroke: tone(P.seatC, 1.45) });
        const nE = F.extinguishers ?? 0;
        if (nE >= 1) extinguisher(FSEAT, -30, 44, 1.3, F.band, true);
        if (nE >= 2) extinguisher(FSEAT, 30, 44, 1.3, F.band, true);
        // near frame (front layer): the roof edge and the door pillars at the frame edges
        pthC(g, ptsD([[-150, -90], [150, -90], [150, -58], [-150, -58]]), tone(P.lining, 0.86), 0.3);
        pthC(g, ptsD([[-150, -62], [-100, -56], [-102, 90], [-150, 90]]) + " " + ptsD([[150, -62], [100, -56], [102, 90], [150, 90]]), tone(P.trim, 0.9), 0.32);
        E.wipers = [0, 1].map(() => pthC(E.glassL, "", "none", 1, { stroke: "#16191b" }));
        E.wipe = { base: -7, px: [56, -6], len: 46 };
        { const cp = el("clipPath", { id: K.cid + "gw" }, K.defs); el("path", { d: wins.map((Q) => ptsD(Q)).join(" ") }, cp); E.glassL.setAttribute("clip-path", `url(#${K.cid}gw)`); }
        E.RW = RW_T;
        if (F.card) { E.card = pthC(L(-8.8), "", "#f3f1e6", 0.28); }
      }

      // ------------------------------------------------------------------ per frame: the box, the radio, the laps, the card
      function draw(E, o, t, on, S, T) {
        drawRadio(E.radio, o, t);
        if (E.rackGun) { const R = fitOf(o).rack; E.rackGun.setAttribute("opacity", R && typeof R === "object" && R.until != null && t >= R.until ? 0 : 1); }
        if (E.box) {
          const B = E.box.B, out = clamp(kvC(B.out, t, 0), 0, 1), op = clamp(kvC(B.open, t, 0), 0, 1), dx = out * 22;
          const k = E.box.k;
          E.box.g.setAttribute("transform", `translate(${r2(E.box.gx + dx * k)},${r2(E.box.gy)}) scale(${r3(k)}) translate(0,${-FLOOR})`);
          const a = -op * 82 * D2R, hx = -4, hy = 22, len = 22; // the lid hinged at the back edge, swung up (leaning a little forward, clear of the cushion)
          const P2 = [[0, 0], [len, 0], [len, -2], [0, -2]].map(([u, v]) => [hx + u * Math.cos(a) - v * Math.sin(a), hy + u * Math.sin(a) + v * Math.cos(a)]);
          E.box.lid.setAttribute("d", ptsD(P2));
          E.box.mags.setAttribute("opacity", op > 0.25 ? 1 : 0);
        }
        if (E.laps && E.laps.length) for (const Lq of E.laps) {
          const p = C.seatAt(o, Lq.Lp.seat || "back", t, S);
          Lq.g.setAttribute("transform", `translate(${r2(p.x)},${r2(p.y)}) rotate(${r2(p.rot || 0)}) scale(${r3(p.face * p.s)},${r3(p.s)})`);
        }
        if (E.card) {
          const u = cardPhase(o, t), cg = cardGeo(o), view = o.view || "side";
          if (u == null || u < -cardOff(o)) { E.card.setAttribute("d", ""); }
          else {
            const D = seatGeo(o, "driver"), Hrest = view === "side" ? rimPt(o, Math.PI / 2 - 0.38, t) : rimPt(o, view === "front" ? (D.x < 0 ? -0.3 : Math.PI + 0.3) : (D.x > 0 ? Math.PI + 0.3 : -0.3), t);
            let x, y, a;
            if (u < 0) { const w = ease((u + cardOff(o)) / 0.55); x = lerp(Hrest[0], cg.reach[0], w); y = lerp(Hrest[1], cg.reach[1], w) - Math.sin(Math.PI * w) * 3; a = 0.3; }
            else { const w = clamp(u / 0.4, 0, 1), we = w * w; x = lerp(cg.reach[0], cg.lap[0], w); y = lerp(cg.reach[1], cg.lap[1], we) - Math.sin(Math.PI * w) * 4; a = 0.3 + w * 0.5; }
            E.card.setAttribute("d", cardPath(x, y, a, view === "side" ? 0.9 : 1.1));
          }
        }
        void T;
      }

      C.BODIES.truck = {
        seats: SEATS_T, legs: LEGS_T,
        s: { side: 5.6, front: 9, rear: 9 },
        xy: xyOf, seatGeo, wheelGeo, seatPose,
        build: (E, o, L, g, K) => { const v = o.view || "side"; if (v === "side") buildSide(E, o, L, g, K); else if (v === "front") buildFront(E, o, L, g, K); else buildRear(E, o, L, g, K); },
        draw,
      };
    }
  }
  // ---- car_cabin body "truck" END
