  // ---- H2-E034 engine pass B2 (machines + fire road, 2026-11-12)
  // The ninja story's machines and set pieces. Guides: guide/trains.md "Diesel track trolley (H2-E034)", guide/set-pieces.md
  // "H2-E034 engine pass B2", guide/aircraft.md "Jet cockpit POV + decompression (H2-E034)". Everything is OPT-IN (a new type or a
  // new field); a shot without them renders exactly as before. Items: trolley `kind: "diesel"` (side view, engine start / run / smoke,
  // headlight beam, cab gauge `fuel`, throttle, seats driver / bed / bed2 + the dead grabbing on `seat: { pos, … }`), keypad (steel
  // keypad, cover levered open, code typed), heat (steel glowing red-hot), fire_jets (rows of wall nozzles: fire sweeps the tunnel,
  // sputters dry), downpour (rain pouring down a shaft: column, splash, spreading pool, mist), water `actor` / `aim` / `spray` (a hose
  // in the hand sweeping a door), smoke `fade` (dies out), pram (rocks, handle grip), cabin_pov `style: "jet"` (night cockpit POV),
  // decompress (loose things sucked out of an opening + wind lines + fog burst).
  {
    const fB = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), fB2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), fB3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const kB = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    const PB = (par, d, fill, w, extra) => el("path", { d, fill, stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par);
    const adoptB = (E, o, S) => { if (E._ad || !S) return; E._ad = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    const toFrontB = (g, o) => { const S = o._stage; try { if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g); } catch (e) { /* validator */ } };
    const gradB = (defs, id, stops, attrs, kind) => { const gr = el(kind || "linearGradient", { id, ...(attrs || {}) }, defs); stops.forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a ?? 1 }, gr)); return gr; };
    let uidB = 0; const idB = (p) => `b2${p}${(uidB++).toString(36)}`;

    // ================================================================ TROLLEY kind "diesel" — the small yellow track trolley
    // { type: "trolley", kind: "diesel", id, x, y (the RAIL TOP under its middle), s?, face? (1 = front to the right), cab? ("front":
    //   engine + big headlamp at the front end, the console, the driver's box seat, the long flat bed behind — as painted on the E034
    //   plates | "back": the flat bed in front, the driver standing at the console behind it, the engine at the back, a small lamp on
    //   the bed's front end), moves (as a train: [{ at, dur, to: [x, y], ease }]; moving against `face` = reversing), start?: t
    //   (cranks: a cough + a puff at t, dies, catches at t + 1.1 with a big black puff — "starts on the second try"), run?: [[t0, t1]]
    //   (engine running: shake, exhaust puffs; default from `start` to `stop`), stop?: t (engine off: a last puff), lights?: true |
    //   false | [[t0, t1]] (headlight + beam + red tail lamp; default = while running), beam?: px | false (the beam's length, 700),
    //   fuel?: 0..1 | [[t, v]] (the round gauge on the console; the insert = `fuel_gauge { screen: true, level }`), throttle?: [[t,
    //   -1..1]] (the lever; default follows the travel: forward 0.7, reversing −0.6, still 0), color? ("#c9a83a"), engine? (grey), z? }
    //   — ≈ 4 m long (224 units), deck 0.7 m up. Seats (`ride: "<id>"`): "driver" (cab front: on the box seat; cab back: standing at
    //   the console; one hand on the throttle knob), "bed" (standing on the flat bed: free to fight — give it `do` poses), "bed2"
    //   (crouched mid-bed), "bed_back" (standing at the bed's far end facing back). The dead grabbing on: `seat: { pos: "front" |
    //   "back" | "side", dx? (units from the middle along the facing), at?: t (the lunge onto it starts), from?: [x, y] (stage px where
    //   it stood: it lunges from there over 0.35 s), climb?: [t0, t1] (pulls itself up onto the deck, ends crouched on it), off?: t
    //   (lets go / killed there: drops beside the rail and is LEFT BEHIND as the trolley runs on), side?: "near" | "far" }` — pair
    //   `off` with a `down` step at the same t on that actor. `grip: { obj: "<id>" }` = the hand on the throttle knob.
    const DSL = { wr: 14, wx: 64, deck: -38, beam: -28, front: 112, rail: -58 };
    // the two layouts: cab "front" (as painted on the E034 depot plates: engine + big headlamp at the front end, the console, the
    // driver's box seat, the long flat bed behind) | cab "back" (the flat bed at the front, the driver standing at the console
    // behind it, the engine at the back; a small headlamp on the bed's front end)
    const dslLay = (o) => (o.cab === "back"
      ? { back: true, eng: [-108, -70], stack: -84, lamp: [DSL.front + 4, -48, 4.5], con: -36, gauge: [-36, -86], lever: [-44, -72], drv: -56, bedX: [-62, DSL.front], bed: 62, bed2: 20, bedBack: 2 }
      : { back: false, eng: [66, 106], stack: 80, lamp: [111, -60, 8], con: 54, gauge: [54, -84], lever: [46, -66], seat: [20, 40], drv: 29, bedX: [-DSL.front, 18], bed: -42, bed2: -8, bedBack: -90 });
    const dslRuns = (o) => {
      if (o._dslR) return o._dslR;
      let r = Array.isArray(o.run) ? o.run.map((x) => x.slice()) : o.run === true ? [[0, 1e9]] : [];
      if (o.start != null) r.push([o.start + 1.1, o.stop ?? 1e9]);
      else if (!o.run && o.stop != null) r.push([0, o.stop]);
      return HIDB(o, "_dslR", r);
    };
    const HIDB = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true, writable: true }); } catch (e) { o[k] = v; } return v; };
    function dslState(o, t, S) {
      const [x, y, s] = trainAt(o, t, S), [x0] = trainAt(o, 0, S), [xa] = trainAt(o, t - 0.1, S), [xb] = trainAt(o, t + 0.1, S), f = o.face || 1;
      const v = (f * (xb - xa)) / 0.2 / s; // units / s along the facing (− = reversing)
      const run = inRanges(dslRuns(o), t);
      let cough = 0; if (o.start != null) { const tau = t - o.start; if (tau >= 0 && tau < 0.55) cough = Math.sin((tau / 0.55) * Math.PI); }
      let catchK = 0; if (o.start != null) { const tau = t - o.start - 1.1; if (tau >= 0 && tau < 0.5) catchK = 1 - tau / 0.5; }
      const vib = run ? Math.sin(t * 57) * 0.55 + Math.sin(t * 23.3) * 0.35 + catchK * Math.sin(t * 40) * 1.6 : cough ? Math.sin(t * 45) * 1.2 * cough : 0;
      const lit = o.lights === false ? false : Array.isArray(o.lights) ? inRanges(o.lights, t) : o.lights === true ? true : run;
      const thr = o.throttle != null ? clamp(kB(o.throttle, t, 0), -1, 1) : run ? (Math.abs(v) < 3 ? 0 : v > 0 ? 0.7 : -0.6) : 0;
      return { x, y, s, f, v, run, cough, catchK, vib, lit, thr, travel: (f * (x - x0)) / s, Ly: dslLay(o) };
    }
    const knobDsl = (Ly, thr) => { const a = (Ly.back ? 1 : -1) * thr * 34 * D2R; return [Ly.lever[0] + 16 * Math.sin(a), Ly.lever[1] - 16 * Math.cos(a)]; };
    function makeDsl(g, o, id) {
      id = String(id || "dsl").replace(/[^a-zA-Z0-9_-]/g, "");
      const Ly = dslLay(o), col = o.color || "#c9a83a", dk = shadeHex(col, 0.72), lt = shadeHex(col, 1.14), steel = "#4a4e52", eng = o.engine || "#55595d", E = { dsl: true, G: el("g", {}, g) };
      const defs = el("defs", {}, E.G);
      gradB(defs, id + "bm", [[0, "#fff4c4", 0.5], [0.35, "#ffe9a0", 0.2], [1, "#ffe9a0", 0]]);
      gradB(defs, id + "hl", [[0, "#fff8d8", 0.9], [0.4, "#ffd88a", 0.35], [1, "#ffd88a", 0]], {}, "radialGradient");
      gradB(defs, id + "tl", [[0, "#ff5a4a", 0.8], [1, "#ff2a1a", 0]], {}, "radialGradient");
      gradB(defs, id + "sm", [[0, "#2a2b2e", 0.9], [0.6, "#3a3b3f", 0.55], [1, "#3a3b3f", 0]], {}, "radialGradient");
      E.beam = el("path", { fill: `url(#${id}bm)`, opacity: 0 }, E.G); // drawn first: under the trolley
      el("ellipse", { cx: 0, cy: 1.5, rx: 116, ry: 4.5, fill: "#000", opacity: 0.28 }, E.G);
      const C = (E.C = el("g", {}, E.G)), Q = (d, f, w, x, par) => PB(par || C, d, f, w, x);
      // wheels (spoked discs) + axle boxes
      E.W = [];
      for (const wx of [-DSL.wx, DSL.wx]) {
        Q(circ(wx, -DSL.wr, DSL.wr), "#26292c", 2.6);
        const wg = el("g", {}, C); Q(circ(0, 0, 10.5), "#4a5056", 1.2, null, wg); Q("M-9.5,0 L9.5,0 M0,-9.5 L0,9.5 M-6.7,-6.7 L6.7,6.7 M-6.7,6.7 L6.7,-6.7", "none", 0, { stroke: "#7b8288", "stroke-width": 2 }, wg); Q(circ(0, 0, 3.4), "#9aa1a7", 1, null, wg);
        E.W.push({ g: wg, x: wx });
      }
      // side frame: the yellow beam under the deck, the skirt panel between the wheels, the buffers
      Q(`M${-DSL.front},${DSL.deck} L${DSL.front},${DSL.deck} L${DSL.front},${DSL.beam} L${-DSL.front},${DSL.beam} Z`, col, 2.4);
      Q(`M${-DSL.front + 2},${DSL.deck + 1.6} L${DSL.front - 2},${DSL.deck + 1.6}`, "none", 0, { stroke: lt, "stroke-width": 1.6 });
      let rv = ""; for (let x = -DSL.front + 8; x <= DSL.front - 8; x += 16) rv += circ(x, DSL.beam - 4, 0.9); Q(rv, "#6b5a20", 0);
      Q(`M-44,${DSL.beam} L44,${DSL.beam} L40,-12 L-40,-12 Z`, col, 2.2);
      Q(rrect(-16, DSL.beam + 4, 16, -15, 1.2), "#4a4e52", 1.4);
      Q(`M${-DSL.wx - 16},${DSL.beam} L${-DSL.wx - 12},-18 L${-DSL.wx + 12},-18 L${-DSL.wx + 16},${DSL.beam} M${DSL.wx - 16},${DSL.beam} L${DSL.wx - 12},-18 L${DSL.wx + 12},-18 L${DSL.wx + 16},${DSL.beam}`, "none", 0, { stroke: dk, "stroke-width": 2.2 });
      for (const sd of [-1, 1]) { const bx = sd * DSL.front; Q(rrect(Math.min(bx, bx + sd * 8), -34, Math.max(bx, bx + sd * 8), -26, 1.4), steel, 1.6); Q(rrect(Math.min(bx + sd * 8, bx + sd * 11), -37, Math.max(bx + sd * 8, bx + sd * 11), -23, 1.2), "#2b2f33", 1.6); }
      // the deck top (a dark steel plate with rivets)
      Q(`M${-DSL.front},${DSL.deck} L${DSL.front},${DSL.deck} L${DSL.front},${DSL.deck - 3} L${-DSL.front},${DSL.deck - 3} Z`, "#6b6a5a", 1.4);
      // the low side rail along the flat bed (what the dead grab)
      const [b0, b1] = Ly.bedX, rx = [b0 + 6, (b0 + b1) / 2, b1 - 6];
      const rail = rx.map((x) => `M${fB(x)},${DSL.deck - 3} L${fB(x)},${DSL.rail}`).join(" ") + ` M${fB(rx[0])},${DSL.rail} L${fB(rx[2])},${DSL.rail}`;
      Q(rail, "none", 0, { stroke: INK, "stroke-width": 5.2 }); Q(rail, "none", 0, { stroke: col, "stroke-width": 2.8 });
      // the engine block (dark steel, a rounded boiler-like housing, a gearbox under it, a yellow guard rail round it) + the stack
      const [e0, e1] = Ly.eng, ef = Ly.back ? e0 : e1, eb = Ly.back ? e1 : e0, sg = Ly.back ? -1 : 1; // ef = its outer (end) face
      Q(`M${eb},${DSL.deck - 3} L${eb},-66 Q${eb},-78 ${eb + sg * 12},-78 L${ef - sg * 10},-78 Q${ef},-78 ${ef},-66 L${ef},${DSL.deck - 3} Z`, eng, 2.6);
      Q(`M${eb + sg * 6},-72 L${ef - sg * 8},-72`, "none", 0, { stroke: shadeHex(eng, 1.3), "stroke-width": 2 });
      Q(rrect(Math.min(eb, ef) + 8, -54, Math.max(eb, ef) - 8, DSL.deck - 3, 1.5), shadeHex(eng, 1.18), 1.8);
      let lv = ""; for (let k = 0; k < 3; k++) lv += `M${Math.min(eb, ef) + 12},${-50 + k * 4} L${Math.max(eb, ef) - 12},${-50 + k * 4} `; Q(lv, "none", 0, { stroke: shadeHex(eng, 0.75), "stroke-width": 1.4 });
      Q(`M${ef},-74 Q${ef + sg * 5},-64 ${ef},-52`, "none", 0, { stroke: shadeHex(eng, 0.7), "stroke-width": 3 });
      const gr = `M${eb - sg * 3},${DSL.deck - 3} L${eb - sg * 3},-56 L${ef + sg * 1},-56 L${ef + sg * 1},${DSL.deck - 3}`;
      Q(gr, "none", 0, { stroke: INK, "stroke-width": 4.6 }); Q(gr, "none", 0, { stroke: col, "stroke-width": 2.4 });
      Q(`M${Ly.stack - 3.5},-78 L${Ly.stack - 3.5},-108 L${Ly.stack + 3.5},-108 L${Ly.stack + 3.5},-78 Z`, "#2b2f33", 1.8);
      Q(rrect(Ly.stack - 5, -96, Ly.stack + 5, -93, 0.8), "#3b3f44", 1.2);
      E.flap = Q(`M${Ly.stack - 4.5},-108 L${Ly.stack + 4.5},-108`, "none", 0, { stroke: INK, "stroke-width": 3 });
      E.top = [Ly.stack, -110];
      // the driver's box seat (cab front only: a yellow box, a brown back toward the bed)
      if (Ly.seat) { const [s0, s1] = Ly.seat; Q(rrect(s0, -58, s1, DSL.deck - 3, 1.5), col, 2.2); Q(rrect(s0 - 2, -80, s0 + 4, -56, 2), "#7a4a2a", 2); Q(rrect(s0, -61, s1 + 1, -56, 1.5), "#7a4a2a", 1.8); }
      // the console pedestal (yellow, a slanted top) with the round fuel gauge and the throttle lever
      const cx = Ly.con;
      Q(`M${cx - 6},${DSL.deck - 3} L${cx - 6},-80 L${cx + 6},-88 L${cx + 6},${DSL.deck - 3} Z`, col, 2.2);
      Q(`M${cx - 4},-78 L${cx - 4},-46`, "none", 0, { stroke: dk, "stroke-width": 1.4 });
      E.lever = el("g", {}, C); PB(E.lever, "M0,0 L0,-16", "none", 0, { stroke: INK, "stroke-width": 3.6 }); PB(E.lever, "M0,0 L0,-16", "none", 0, { stroke: "#7b8288", "stroke-width": 1.8 }); PB(E.lever, circ(0, -17, 2.8), "#c8322a", 1.2);
      Q(circ(Ly.lever[0], Ly.lever[1], 2), "#2b2f33", 1);
      Q(circ(Ly.gauge[0], Ly.gauge[1], 7.2), "#3b3f44", 1.8); Q(circ(Ly.gauge[0], Ly.gauge[1], 5.8), "#101210", 0.8); // the dial
      { const [gx, gy] = Ly.gauge, A = (v, r) => [gx + r * Math.cos((150 + 240 * v) * D2R), gy + r * Math.sin((150 + 240 * v) * D2R)], p0 = A(0, 4.4), p1 = A(0.14, 4.4);
        PB(C, `M${fB2(p0[0])},${fB2(p0[1])} A4.4,4.4 0 0,1 ${fB2(p1[0])},${fB2(p1[1])}`, "none", 0, { stroke: "#d8402e", "stroke-width": 1.6, "stroke-linecap": "butt" });
        let tk = ""; for (let i = 0; i <= 4; i++) { const a = A(i / 4, 3.6), b = A(i / 4, 5.2); tk += `M${fB2(a[0])},${fB2(a[1])} L${fB2(b[0])},${fB2(b[1])} `; } PB(C, tk, "none", 0, { stroke: "#f2f2ea", "stroke-width": 0.7 }); }
      E.needle = PB(C, "M0,0", "none", 0, { stroke: "#ffe9a0", "stroke-width": 1.2 });
      // the headlight (front) + the red tail lamp (back)
      const [lx, ly, lr] = Ly.lamp;
      E.hlGlow = el("circle", { cx: lx + lr * 0.6, cy: ly, r: lr * 4.5, fill: `url(#${id}hl)`, opacity: 0 }, C);
      if (Ly.back) Q(`M${lx - 4},${DSL.deck - 3} L${lx - 4},${ly + 3} L${lx + 1},${ly + 3} L${lx + 1},${DSL.deck - 3} Z`, "#2b2f33", 1.4);
      Q(circ(lx, ly, lr + 1.6), "#2b2f33", 2);
      E.lens = Q(`M${fB(lx + 0.4)},${fB(ly - lr)} A${lr},${lr} 0 0,1 ${fB(lx + 0.4)},${fB(ly + lr)} Z`, "#8a8a7a", 1);
      E.lamp = [lx + lr * 0.6, ly];
      E.tlGlow = el("circle", { cx: -DSL.front - 4, cy: -44, r: 12, fill: `url(#${id}tl)`, opacity: 0 }, C);
      Q(rrect(-DSL.front - 2, -48, -DSL.front + 3, DSL.deck, 1), "#2b2f33", 1.2); E.tail = Q(circ(-DSL.front - 3, -44, 2.4), "#5a1a14", 1);
      // exhaust puffs (stage space)
      gradB(defs, id + "sl", [[0, "#8a8d92", 0.9], [0.6, "#7a7d82", 0.5], [1, "#7a7d82", 0]], {}, "radialGradient"); // running exhaust: grey, reads on a dark tunnel
      E.puffs = Array.from({ length: 9 }, (_, k) => ({ e: el("circle", { r: 1, fill: `url(#${id}sl)`, opacity: 0 }, E.G), s: (hash(id + "pf" + k) % 1000) / 1000 }));
      E.big = Array.from({ length: 3 }, () => el("circle", { r: 1, fill: `url(#${id}sm)`, opacity: 0 }, E.G));
      E.Ly = Ly;
      return E;
    }
    function drawDsl(E, o, t, on, S) {
      const q = dslState(o, t, S), Ly = E.Ly;
      o._z = o.z ?? q.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      E.G.setAttribute("transform", `translate(${fB(q.x)},${fB(q.y)}) scale(${(q.f * q.s).toFixed(4)},${q.s.toFixed(4)})`);
      E.C.setAttribute("transform", `translate(0,${fB2(q.vib * 0.5)})`);
      E.W.forEach((w) => w.g.setAttribute("transform", `translate(${w.x},${-DSL.wr}) rotate(${fB(q.travel / DSL.wr / D2R)})`));
      // gauge needle (0 = empty at lower left … 1 = full at lower right) + the lever
      const fv = clamp(kB(o.fuel, t, 0.55), 0, 1) + (q.run ? Math.sin(t * 31) * 0.01 : 0), na = (150 + 240 * fv) * D2R, [gx, gy] = Ly.gauge;
      E.needle.setAttribute("d", `M${fB2(gx)},${fB2(gy)} L${fB2(gx + 4.8 * Math.cos(na))},${fB2(gy + 4.8 * Math.sin(na))}`);
      E.lever.setAttribute("transform", `translate(${Ly.lever[0]},${Ly.lever[1]}) rotate(${fB((Ly.back ? 1 : -1) * q.thr * 34)})`);
      // lights
      const L = q.lit ? 1 : 0, bl = (o.beam ?? 700) / q.s, [lx, ly] = E.lamp, lr = Ly.lamp[2];
      E.lens.setAttribute("fill", L ? "#fff2b8" : "#8a8a7a"); E.hlGlow.setAttribute("opacity", L ? fB3(0.9 + 0.08 * Math.sin(t * 13)) : 0);
      E.tail.setAttribute("fill", L ? "#ff4a3a" : "#5a1a14"); E.tlGlow.setAttribute("opacity", L ? 0.9 : 0);
      if (L && o.beam !== false) { E.beam.setAttribute("d", `M${fB(lx)},${fB(ly - lr * 0.8)} L${fB(lx + bl)},${fB(ly - lr - bl * 0.08)} L${fB(lx + bl)},${fB(-2 + bl * 0.02)} L${fB(lx)},${fB(ly + lr * 0.8)} Z`); E.beam.setAttribute("opacity", 1); }
      else E.beam.setAttribute("opacity", 0);
      // exhaust: steady puffs while running (thicker with the throttle), black coughs at the start, a last puff at the stop
      const top = E.top, sp = Math.abs(q.v), back = -1 * Math.sign(q.v || 1);
      E.puffs.forEach((P, k) => {
        if (!q.run) { P.e.setAttribute("opacity", 0); return; }
        const per = 0.9, age = (((t / per + k / E.puffs.length + P.s * 0.1) % 1) + 1) % 1, r = 3 + age * (10 + 6 * Math.abs(q.thr)), drift = back * age * (10 + sp * 0.5) - 6 * age;
        P.e.setAttribute("cx", fB(top[0] + drift + (P.s - 0.5) * 4)); P.e.setAttribute("cy", fB(top[1] - age * 34));
        P.e.setAttribute("r", fB(r)); P.e.setAttribute("opacity", fB3((0.32 + 0.3 * Math.abs(q.thr)) * Math.sin(Math.min(1, age * 1.2) * Math.PI)));
      });
      const bursts = []; if (o.start != null) bursts.push([o.start + 0.12, 0.6], [o.start + 1.12, 1.2]); if (o.stop != null) bursts.push([o.stop, 0.7]);
      E.big.forEach((c, k) => {
        const B = bursts[k]; if (!B) { c.setAttribute("opacity", 0); return; }
        const age = (t - B[0]) / 1.4; if (age < 0 || age > 1) { c.setAttribute("opacity", 0); return; }
        c.setAttribute("cx", fB(top[0] - 8 * age)); c.setAttribute("cy", fB(top[1] - 6 - age * 40));
        c.setAttribute("r", fB(6 + 22 * B[1] * Math.sqrt(age))); c.setAttribute("opacity", fB3(0.9 * (1 - age)));
      });
      const fl = Math.abs(Math.sin(t * 19));
      E.flap.setAttribute("d", q.run || q.cough ? `M${Ly.stack - 4.5},-108 L${fB(Ly.stack + 4.5 - 2 * fl)},${fB(-110 - 3 * fl)}` : `M${Ly.stack - 4.5},-108 L${Ly.stack + 4.5},-108`);
    }
    // seats: positions in trolley units (x along the facing, y up from the rail top)
    function dslWorld(q, lx, ly) { return [q.x + q.f * lx * q.s, q.y + ly * q.s]; }
    // a rider's own `face` steps turn it round on the trolley (face −1 = toward the back end), relative to the trolley's facing
    const stepFaceDsl = (A, t) => { let f = 1; for (const s of (A && A.do) || []) { if (typeof s.t === "number" && s.t > t) break; if (s.face === 1 || s.face === -1) f = s.face; } return f; };
    function seatDsl(o, sk, t, S, A) {
      const p = seatDsl0(o, sk, t, S);
      if (!A && S && S.list) { const L = S.list.filter((a) => a.ride === o.id && a.seat === sk); if (L.length === 1) A = L[0]; }
      if (A && !(sk && typeof sk === "object")) {
        const sf = stepFaceDsl(A, t); p.face = p.face * sf;
        // lying on the bed (lie_*, sleep_curl, rest_*, quail…): the body runs back from the feet — lay it along the flat bed, head
        // toward the end it faces away from, so nobody hangs off the end
        let ps = null; for (const s of A.do || []) { if (typeof s.t === "number" && s.t > t) break; if (s.pose) ps = s.pose; }
        const pn = typeof ps === "string" ? ps : ps && typeof ps.base === "string" ? ps.base : ps && typeof ps.legs === "string" ? ps.legs : "";
        if (/^(lie|sleep|rest_|z_lie|z_prone|quail|tuck|hug_knees|sit_slump)/.test(pn) && /^bed/.test(String(sk || "bed"))) {
          const q = dslState(o, t, S), Ly = q.Ly, lx = sf > 0 ? Ly.bedX[1] - 10 : Ly.bedX[0] + 10; p.x = q.x + q.f * lx * q.s;
        }
      }
      return p;
    }
    // riders are positioned by their seat in renderShot, but blows / throws / grips read actorState: give a diesel-trolley rider its
    // seat there too (before, a rider had no stage x / y → a throw from the bed crashed, `samp` on an empty path)
    {
      const as0 = actorState;
      actorState = function (A, t, plate, depth) {
        const st = as0(A, t, plate, depth);
        if (!st || !A || typeof A.ride !== "string" || !CUR || !CUR.objs) return st;
        const ob = CUR.objs.find((x) => x.o.id === A.ride && x.o.type === "trolley" && x.o.kind === "diesel");
        if (!ob || !(A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b)) return st;
        const p = seatDsl(ob.o, A.seat, t, CUR, A);
        st.x = p.x; st.y = p.y; st.face = p.face * (A.rideFace || 1); st.rideS = p.s;
        if (!(A.do || []).some((s2) => s2.pose && s2.t <= t)) st.pose = p.pose;
        return st;
      };
    }
    function seatDsl0(o, sk, t, S) {
      const q = dslState(o, t, S), Ly = q.Ly, sway = q.run ? Math.sin(t * 3.1) * 1.2 : 0, dy = DSL.deck - 3 + q.vib * 0.5, zz = (o.z ?? q.y) + 1;
      if (sk && typeof sk === "object") return grabSeat(o, sk, t, S, q);
      if (sk === "driver") {
        const knob = knobDsl(Ly, q.thr), fx = Ly.drv, [x, y] = dslWorld(q, fx, dy), h = [knob[0] - fx - 0.6, knob[1] - dy + 1];
        const pose = Ly.back
          ? { lean: 6 + sway * 0.5, legs: [{ a: 8, k: 6 }, { a: -6, k: 4 }], arms: [{ ik: [h[0] - 2, h[1] + 3], elbow: "down" }, { ik: h, elbow: "down" }] }
          : { lean: -2 + sway * 0.4, bob: 26, legs: [{ ik: [19, 0], bend: "up" }, { ik: [17, 0], bend: "up" }], arms: [{ ik: [Ly.gauge[0] - fx - 8, Ly.gauge[1] - dy + 10], elbow: "down" }, { ik: h, elbow: "down" }] };
        return { x, y, s: q.s, face: q.f, z: zz, pose };
      }
      if (sk === "bed2") { const [x, y] = dslWorld(q, Ly.bed2, dy); return { x, y, s: q.s, face: q.f, z: zz, pose: { legs: "crouch", arms: "crouch", lean: 10 + sway } }; }
      const braced = (sw) => ({ lean: 5 + sw, bob: 3, legs: [{ a: 16, k: 18 }, { a: -14, k: 10 }], arms: [{ a: 22, e: 30 }, { a: -14, e: 26 }] }); // knees soft against the sway
      if (sk === "bed_back") { const [x, y] = dslWorld(q, Ly.bedBack, dy); return { x, y, s: q.s, face: -q.f, z: zz, pose: braced(-sway) }; }
      // "bed" (default): standing on the flat bed
      const [x, y] = dslWorld(q, Ly.bed, dy);
      return { x, y, s: q.s, face: q.f, z: zz, pose: braced(sway) };
    }
    // a dead one grabbing on: lunges from `from`, hangs on the front end / the side rail with its hands on the deck (feet dragging on
    // the sleepers), may climb up, and at `off` drops beside the rail and stays where it fell
    function grabSeat(o, G, t, S, q) {
      const Ly = q.Ly, end = G.pos === "back" ? -1 : 1, onEnd = (G.pos || "front") !== "side", dx = G.dx ?? (onEnd ? end * (DSL.front + 16) : (Ly.bedX[0] + Ly.bedX[1]) / 2), far = G.side === "far";
      const zz = (o.z ?? q.y) + (far ? -3 : 3), faceL = onEnd ? -end : 1; // on an end it faces the trolley; at the side it faces along
      const at = (tt) => {
        const qq = tt === t ? q : dslState(o, tt, S), c0 = G.climb ? smooth(seg(tt, G.climb[0], G.climb[1])) : 0;
        const lx = onEnd ? lerp(dx, end * (DSL.front - 12), c0) : dx, ly = lerp(onEnd ? 0 : far ? -8 : 10, DSL.deck - 3, c0) + qq.vib * 0.5 * c0; // at the side: feet on the ground beside the track
        return { qq, c0, p: dslWorld(qq, lx, ly) };
      };
      if (G.off != null && t >= G.off) { // let go: frozen where it fell off, settling to the rail level
        const A0 = at(G.off), u = smooth(seg(t, G.off, G.off + 0.3));
        const p = [A0.p[0] + q.f * end * 4 * q.s * u * (onEnd ? 1 : 0), lerp(A0.p[1], A0.qq.y + (far ? -14 : 30) * q.s, u)]; // off the side of the track (near / far), never under the wheels
        return { x: p[0], y: p[1], s: q.s, face: faceL * q.f, z: zz, pose: "z_stand" };
      }
      const A = at(t); let p = A.p;
      if (G.from && G.at != null) { const u = smooth(seg(t, G.at, G.at + 0.35)); p = [lerp(G.from[0], p[0], u), lerp(G.from[1], p[1], u)]; }
      const drag = Math.min(1, Math.abs(q.v) / 120), c0 = A.c0, ly = lerp(onEnd ? 0 : far ? -8 : 10, DSL.deck - 3, c0);
      // hands on the deck edge (an end) / on the side rail, in the figure's own units (x forward along its facing)
      const hands = onEnd ? [Math.abs(dx) - DSL.front + 6 - 6 * c0, DSL.deck - 2 - ly] : [6, DSL.rail - 1 - ly];
      let pose;
      if (c0 > 0.85) pose = { view: "side", lean: 48, bob: 22, ht: 12, legs: [{ ik: [8, 0] }, { ik: [-8, 0] }], arms: [{ ik: [20, -10], elbow: "down" }, { ik: [24, -12], elbow: "down" }] }; // crouched on the deck, clawing forward
      else pose = { view: "side", lean: 34 + 14 * drag + 16 * c0, bob: 4 + 10 * c0, ht: 6, legs: [{ a: -18 * drag - 12, k: 16 + 30 * c0 }, { a: -30 * drag - 6, k: 10 + 40 * c0 }],
        arms: [{ ik: [hands[0] + 3, hands[1] + 1], elbow: "down" }, { ik: [hands[0], hands[1]], elbow: "down" }] };
      return { x: p[0], y: p[1], s: q.s, face: faceL * q.f, z: zz, pose };
    }
    {
      const T0 = OBJ.trolley;
      OBJ.trolley = {
        ...T0,
        make: (g, o, id) => (o.kind === "diesel" ? makeDsl(g, o, id) : T0.make(g, o, id)),
        draw: (E, o, t, on, S) => (E && E.dsl ? drawDsl(E, o, t, on, S) : T0.draw(E, o, t, on, S)),
        seat: (o, sk, t, S) => (o.kind === "diesel" ? seatDsl(o, sk, t, S) : T0.seat(o, sk, t, S)),
        gripPt: (o, t, S) => { if (o.kind !== "diesel") return [o.x, o.y - 94 * (o.s || scaleAt(S.plate, o.y))]; const q = dslState(o, t, S); return dslWorld(q, ...knobDsl(q.Ly, q.thr)); },
      };
    }

    // ================================================================ KEYPAD — a steel keypad with a small screen
    // { type: "keypad", x, y (the plate's centre), w? (px: the steel plate's width, 46 — an insert close-up: 520), rot?, cover?:
    //   [[t, 0..1]] (the steel cover over the keys, hinged on its left edge: 0 shut … 1 levered open, swung out to the left; the screen
    //   stays visible), hud?: true (an insert close-up: fixed on screen while the camera moves), pry?: t (the cover pops:
    //   a spark + a jolt), code? ("4471"), keys?: [t0, t1] (the code keyed digit by digit: each key lights as it is pressed, the
    //   digits appear on the screen), stars?: true (the screen shows * instead of the digits), ok?: t (the screen turns green, a
    //   tick), screen? ("#7fd6a0" glow colour; idle screen shows a dim bar), glow?: true (a soft halo round the lit screen),
    //   front?: true, at, until } — plate 0.18 × 0.26 m: four corner bolts, a dark screen at the top, 12 keys (3 × 4).
    function makeKeypad(g, o, id) {
      if (o.front) toFrontB(g, o);
      id = String(id || "kp").replace(/[^a-zA-Z0-9_-]/g, "");
      const E = { G: el("g", {}, g) }, defs = el("defs", {}, E.G);
      gradB(defs, id + "st", [[0, "#9aa3aa"], [0.5, "#7d868d"], [1, "#5e666c"]], { x1: 0, y1: 0, x2: 1, y2: 1 });
      gradB(defs, id + "gl", [[0, o.screen || "#7fd6a0", 0.55], [1, o.screen || "#7fd6a0", 0]], {}, "radialGradient");
      const C = (E.C = el("g", {}, E.G)), Q = (d, f, w, x, par) => PB(par || C, d, f, w, x);
      E.halo = el("ellipse", { cx: 0, cy: -38, rx: 52, ry: 22, fill: `url(#${id}gl)`, opacity: 0 }, C);
      Q(rrect(-50, -72, 50, 72, 6), `url(#${id}st)`, 3.2);
      Q(rrect(-44, -66, 44, 66, 4), "none", 0, { stroke: "#aab2b8", "stroke-width": 1.4, fill: "none" });
      for (const [bx, by] of [[-42, -64], [42, -64], [-42, 64], [42, 64]]) { Q(circ(bx, by, 3.2), "#c9cdcf", 1.2); Q(`M${bx - 1.8},${by} L${bx + 1.8},${by}`, "none", 0, { stroke: "#4a5056", "stroke-width": 1 }); }
      Q(rrect(-36, -56, 36, -24, 3), "#121a16", 2.4);
      E.scr = Q(rrect(-33, -53, 33, -27, 2), "#1d2a24", 0);
      E.bar = el("rect", { x: -26, y: -42, width: 0, height: 3, fill: o.screen || "#7fd6a0", opacity: 0.5 }, C);
      E.txt = el("text", { x: 0, y: -33, "text-anchor": "middle", "font-family": "IBM Plex Mono, monospace", "font-size": 17, "font-weight": 700, fill: o.screen || "#7fd6a0", "letter-spacing": 3 }, C);
      E.tick = PB(C, "M-8,-41 L-2,-35 L10,-48", "none", 0, { stroke: "#9cff9c", "stroke-width": 3.4, opacity: 0 });
      E.keys = []; const lab = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
      lab.forEach((s, i) => {
        const cx = -24 + (i % 3) * 24, cy = -8 + Math.floor(i / 3) * 18, kg = el("g", {}, C);
        const k = Q(rrect(cx - 9, cy - 6.5, cx + 9, cy + 6.5, 2.2), "#d6dadc", 1.6, null, kg);
        el("text", { x: cx, y: cy + 3.6, "text-anchor": "middle", "font-family": "IBM Plex Mono, monospace", "font-size": 9.5, "font-weight": 700, fill: "#2b2f33" }, kg).textContent = s;
        E.keys.push({ k, g: kg, s });
      });
      // the cover: a hinged steel lid over the keys (hinge on its left edge, x −42); open = swung out to the left (flipped)
      E.cov = el("g", {}, C);
      E.covF = Q(rrect(-42, -20, 42, 66, 4), "#8a939a", 2.8, null, E.cov);
      Q("M-32,-12 L32,-12", "none", 0, { stroke: "#a9b1b7", "stroke-width": 2 }, E.cov); Q(rrect(30, 14, 36, 34, 1.5), "#5e666c", 1.4, null, E.cov);
      Q("M-42,-18 L-42,-2 M-42,48 L-42,64", "none", 0, { stroke: INK, "stroke-width": 4 }); // the hinge knuckles
      E.spark = Array.from({ length: 7 }, () => PB(C, "M0,0", "none", 0, { stroke: "#ffd27a", "stroke-width": 2, opacity: 0 }));
      return E;
    }
    function drawKeypad(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const sc = (o.w || 46) / 100, pry = o.pry ?? null;
      let jolt = 0; if (pry != null && t >= pry && t < pry + 0.3) jolt = Math.sin((t - pry) * 60) * 2 * (1 - (t - pry) / 0.3);
      E.G.setAttribute("transform", `translate(${fB(o.x ?? 960)},${fB(o.y ?? 540)}) rotate(${fB2(o.rot || 0)}) scale(${sc.toFixed(4)})`);
      E.C.setAttribute("transform", `translate(${fB2(jolt)},0)`);
      const cv = clamp(kB(o.cover, t, 0), 0, 1), ky = Math.cos(cv * Math.PI * 0.92); // 1 shut … −0.97 open (flipped out left of the hinge)
      E.cov.setAttribute("transform", `translate(-42,0) scale(${fB3(ky)},1) translate(42,0)`);
      E.cov.setAttribute("opacity", Math.abs(ky) < 0.02 ? 0 : 1); E.covF.setAttribute("fill", ky < 0 ? "#6e767c" : "#8a939a");
      // typing: digits pressed one by one in [t0, t1]
      const code = String(o.code ?? "4471"), ty = Array.isArray(o.keys) ? o.keys : null, n = code.length;
      let shown = 0, press = -1;
      if (ty) { const step = (ty[1] - ty[0]) / Math.max(1, n); for (let i = 0; i < n; i++) { const ti = ty[0] + i * step; if (t >= ti) shown = i + 1; if (t >= ti && t < ti + Math.min(0.22, step * 0.7)) press = i; } }
      E.keys.forEach((K) => { const hit = press >= 0 && K.s === code[press]; K.k.setAttribute("fill", hit ? "#fff3b0" : "#d6dadc"); K.g.setAttribute("transform", hit ? `translate(0,1)` : ""); });
      const ok = o.ok != null && t >= o.ok, lit = ty ? t >= ty[0] - 0.4 : true;
      E.scr.setAttribute("fill", ok ? "#1f4a2a" : lit ? "#1d3a2c" : "#1d2a24");
      E.txt.textContent = ok ? "" : shown ? (o.stars ? "*".repeat(shown) : code.slice(0, shown)) : "";
      E.bar.setAttribute("width", !shown && !ok && lit ? fB(52 * (0.5 + 0.5 * Math.sin(t * 3))) : 0);
      E.tick.setAttribute("opacity", ok ? 1 : 0);
      E.halo.setAttribute("opacity", o.glow === false ? 0 : lit ? fB3(0.75 + 0.1 * Math.sin(t * 7)) : 0.25);
      E.spark.forEach((p, i) => {
        const age = pry == null ? -1 : (t - pry) / 0.35;
        if (age < 0 || age > 1) { p.setAttribute("opacity", 0); return; }
        const a = (-150 + i * 22 + ((hash("kp" + i) % 30) - 15)) * D2R, r0 = 6 + 40 * age, r1 = r0 + 10;
        p.setAttribute("d", `M${fB(Math.cos(a) * r0)},${fB(-20 + Math.sin(a) * r0)} L${fB(Math.cos(a) * r1)},${fB(-20 + Math.sin(a) * r1)}`); p.setAttribute("opacity", fB3(1 - age));
      });
    }
    OBJ.keypad = { make: (g, o, id) => makeKeypad(g, o, id), draw: (E, o, t, on) => drawKeypad(E, o, t, on) };

    // ================================================================ HEAT — steel glowing red-hot
    // { type: "heat", poly: [[x, y], …] | box: [x0, y0, x1, y1], heat: [[t, 0..1]] (0 cold … 0.5 dull red … 1 orange-hot; or at + grow +
    //   die: [t, dur]), edge? (px, 0.12 of the size: the rim runs hotter), shimmer?: true (heat waves rising off it), halo?: true, at,
    //   until, front?: true } — the shield / plate / door painted on the plate turns red-hot where it is: a deep red wash, a hotter
    //   orange rim, a flicker, a soft halo and wavering heat lines above. Lay the poly tight on the painted steel.
    function makeHeat(g, o, id) {
      if (o.front) toFrontB(g, o);
      id = String(id || "ht").replace(/[^a-zA-Z0-9_-]/g, "");
      const pts = o.poly || (o.box ? [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]] : [[900, 400], [1020, 400], [1020, 700], [900, 700]]);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const d = "M" + pts.map((p) => `${fB(p[0])},${fB(p[1])}`).join(" L") + " Z", E = { G: el("g", {}, g), bb, d }, defs = el("defs", {}, E.G);
      const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, R = Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.75;
      gradB(defs, id + "c", [[0, "#ff7a2a", 0.95], [0.6, "#c8261a", 0.85], [1, "#7a1208", 0.8]], { gradientUnits: "userSpaceOnUse", cx, cy, r: R }, "radialGradient");
      gradB(defs, id + "h", [[0, "#ff5a1a", 0.5], [1, "#ff3a10", 0]], { gradientUnits: "userSpaceOnUse", cx, cy, r: R * 1.5 }, "radialGradient");
      E.halo = el("ellipse", { cx, cy, rx: (bb[2] - bb[0]) * 0.9 + 40, ry: (bb[3] - bb[1]) * 0.75 + 40, fill: `url(#${id}h)`, opacity: 0 }, E.G);
      E.body = el("path", { d, fill: `url(#${id}c)`, opacity: 0, style: "mix-blend-mode:screen" }, E.G);
      E.rim = el("path", { d, fill: "none", stroke: "#ffb04a", "stroke-linejoin": "round", opacity: 0 }, E.G);
      E.waves = Array.from({ length: 5 }, () => el("path", { fill: "none", stroke: "#ffd8a0", "stroke-width": 2, "stroke-linecap": "round", opacity: 0 }, E.G));
      return E;
    }
    function drawHeat(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      let h;
      if (o.heat != null) h = kB(o.heat, t, 0);
      else { const a = o.at || 0; h = o.grow ? smooth(seg(t, a, a + o.grow)) : 1; if (o.die) h *= 1 - smooth(seg(t, o.die[0], o.die[0] + (o.die[1] || 1.5))); }
      h = clamp(h, 0, 1);
      const fl = 1 + 0.06 * Math.sin(t * 11) + 0.04 * Math.sin(t * 27 + 1), bb = E.bb, w = bb[2] - bb[0], hh = bb[3] - bb[1];
      E.body.setAttribute("opacity", fB3(clamp(h * 1.1, 0, 0.92) * fl));
      E.rim.setAttribute("opacity", fB3(clamp((h - 0.25) * 1.4, 0, 0.95) * fl)); E.rim.setAttribute("stroke-width", fB(Math.max(2, (o.edge ?? Math.min(w, hh) * 0.12) * h)));
      E.halo.setAttribute("opacity", o.halo === false ? 0 : fB3(h * 0.85 * fl));
      E.waves.forEach((p, i) => {
        if (o.shimmer === false || h < 0.3) { p.setAttribute("opacity", 0); return; }
        const age = ((t * 0.7 + i / E.waves.length) % 1), x = bb[0] + w * (0.15 + 0.7 * ((i * 0.37) % 1)), y0 = bb[1] - age * hh * 0.5;
        let d = `M${fB(x)},${fB(y0)}`; for (let k = 1; k <= 4; k++) d += ` L${fB(x + Math.sin(t * 9 + k * 1.7 + i) * 4)},${fB(y0 - k * 9)}`;
        p.setAttribute("d", d); p.setAttribute("opacity", fB3(0.35 * h * Math.sin(age * Math.PI)));
      });
    }
    OBJ.heat = { make: (g, o, id) => makeHeat(g, o, id), draw: (E, o, t, on) => drawHeat(E, o, t, on) };

    // ================================================================ FIRE_JETS — wall nozzles shooting fire across a tunnel
    // { type: "fire_jets", jets?: [{ from: [x, y], to?: [x, y] | dir?: [dx, dy], len? (px), w? (px) }], rows?: [{ a: [x, y] (the nearest
    //   nozzle), b: [x, y] (the farthest), n (nozzles in the row), aim?: [x, y] (each jet points at this point) | dir?: [dx, dy] (all
    //   parallel: across the tunnel / along it), len? (px at a, 420), w? (px at a, 70), kb? (size at b ÷ size at a; default from the
    //   distances to `aim`), endX? (px: every jet of the row stops where it reaches this x — the shield / wall it hits — and splashes
    //   up and down that surface) }], at, sweep?: { dur (s for the opening to run the row), from?: "far" | "near" } (default: all open
    //   at `at`), until?: t (the fuel runs dry: every jet sputters out over `sputter` s, 0.9, a smoke puff at each nozzle), smoke?: true
    //   (dark smoke rolling off the flames), glow?: true (a warm halo on each), front?: true } — each jet = a licking tongue of flame +
    //   a stream of fire puffs flowing out of the nozzle, growing, red-orange outside, yellow inside. Pair with `plate_fade` to the
    //   painted fire twin, a warm `glow`, a crowd `kill` (order "far" / "near", the same dur) and the roar SFX.
    function fjList(o) {
      if (o._fj) return o._fj;
      const L = [];
      const cut = (p, d, len, endX) => (endX == null || Math.abs(d[0]) < 1e-3 ? { len, hit: false } : (() => { const l2 = (endX - p[0]) / d[0]; return l2 > 0 && l2 < len ? { len: l2, hit: true } : { len, hit: false }; })());
      for (const j of o.jets || []) { const d = j.to ? [j.to[0] - j.from[0], j.to[1] - j.from[1]] : j.dir || [1, 0], ln = j.to ? Math.hypot(d[0], d[1]) : j.len || 400, n = Math.hypot(d[0], d[1]) || 1, dd = [d[0] / n, d[1] / n], c = cut(j.from, dd, ln, j.endX); L.push({ p: j.from, d: dd, len: c.len, hit: c.hit, w: j.w || ln * 0.16, u: 0 }); }
      for (const R of o.rows || []) {
        const n = Math.max(1, R.n || 6), da = R.aim ? Math.hypot(R.aim[0] - R.a[0], R.aim[1] - R.a[1]) : 1, db = R.aim ? Math.hypot(R.aim[0] - R.b[0], R.aim[1] - R.b[1]) : 1, kb = R.kb ?? (R.aim ? clamp(db / Math.max(1, da), 0.05, 1) : 1);
        for (let i = 0; i < n; i++) {
          const u = n === 1 ? 0 : i / (n - 1), p = [lerp(R.a[0], R.b[0], u), lerp(R.a[1], R.b[1], u)], k = lerp(1, kb, u);
          let d = R.aim ? [R.aim[0] - p[0], R.aim[1] - p[1]] : R.dir || [1, 0]; const m = Math.hypot(d[0], d[1]) || 1; d = [d[0] / m, d[1] / m];
          const c = cut(p, d, (R.len || 420) * k, R.endX);
          L.push({ p, d, len: c.len, hit: c.hit, w: (R.w || 70) * k, u });
        }
      }
      return HIDB(o, "_fj", L);
    }
    const FJ_N = 9; // fire puffs per jet
    function makeFireJets(g, o, id) {
      if (o.front) toFrontB(g, o);
      id = String(id || "fj").replace(/[^a-zA-Z0-9_-]/g, "");
      const E = { G: el("g", {}, g), J: [] }, defs = el("defs", {}, E.G);
      gradB(defs, id + "g", [[0, "#ffb347", 0.55], [1, "#ff6a1a", 0]], {}, "radialGradient");
      gradB(defs, id + "s", [[0, "#3a2a24", 0.8], [0.6, "#4a3a34", 0.45], [1, "#4a3a34", 0]], {}, "radialGradient");
      gradB(defs, id + "o", [[0, "#ff8a2a", 0.95], [0.7, "#e2461a", 0.85], [1, "#c8361a", 0]], {}, "radialGradient");
      gradB(defs, id + "c", [[0, "#fff1a8", 1], [0.55, "#ffd25a", 0.9], [1, "#ffb347", 0]], {}, "radialGradient");
      const L = fjList(o);
      L.forEach((j, i) => {
        const r = rng(hash(id + "j" + i)), G = el("g", {}, E.G);
        const J = { G, j, s: r(), halo: el("ellipse", { fill: `url(#${id}g)`, opacity: 0 }, G), smoke: Array.from({ length: 3 }, () => el("circle", { r: 1, fill: `url(#${id}s)`, opacity: 0 }, G)),
          outer: el("path", { fill: "#d8401a", stroke: "#8f2410", "stroke-width": 1.2, "stroke-linejoin": "round", opacity: 0 }, G) };
        J.po = Array.from({ length: FJ_N }, () => el("circle", { r: 1, fill: `url(#${id}o)`, opacity: 0 }, G));
        J.mid = el("path", { fill: "#f2862a", opacity: 0 }, G);
        J.pc = Array.from({ length: FJ_N }, () => el("circle", { r: 1, fill: `url(#${id}c)`, opacity: 0 }, G));
        J.core = el("path", { fill: "#ffd25a", opacity: 0 }, G);
        J.splat = Array.from({ length: 4 }, () => el("path", { fill: "#f2762a", stroke: "#a8380f", "stroke-width": 1, opacity: 0 }, G));
        J.licks = Array.from({ length: 5 }, (_, m) => ({ p: el("path", { fill: "#f2762a", stroke: "#a8380f", "stroke-width": 1, "stroke-linejoin": "round", opacity: 0 }, G), c: el("path", { fill: "#ffd25a", opacity: 0 }, G), u: 0.22 + m * 0.16 + r() * 0.06, s: r() }));
        J.puff = el("circle", { r: 1, fill: `url(#${id}s)`, opacity: 0 }, G);
        E.J[i] = J;
      });
      // painter's order: far (higher on the screen / smaller) jets first
      L.map((j, i) => [j.w, i]).sort((a, b) => a[0] - b[0]).forEach(([, i]) => E.G.appendChild(E.J[i].G));
      return E;
    }
    // depth: each jet is its own piece sorted with the actors at its nozzle's y (the dead nearer than the jet stand in front of it)
    Object.defineProperty(OBJ, "__b2piece", { value: { make: () => ({}), draw: () => {} }, enumerable: false }); // internal: a sorted piece of an object (not a planner type)
    function sortJets(E, o, S) {
      if (E._sorted || !S || o.front || o.layer === "back") return; E._sorted = true;
      E.J.forEach((J) => S.objs.push({ o: { type: "__b2piece", z: o.z ?? J.j.p[1] }, g: J.G, E: {}, sortable: true }));
    }
    function drawFireJets(E, o, t, on, S) {
      sortJets(E, o, S);
      E.G.setAttribute("opacity", on ? 1 : 0); E.J.forEach((J) => J.G.setAttribute("opacity", on ? 1 : 0)); if (!on) return;
      const a = o.at || 0, sw = o.sweep || null, sput = o.sputter ?? 0.9, until = o.until;
      E.J.forEach((J, i) => {
        const j = J.j; let t0 = a;
        if (sw && sw.dur) t0 = a + (sw.from === "near" ? j.u : 1 - j.u) * sw.dur;
        let k = smooth(seg(t, t0, t0 + 0.3));
        if (until != null && t >= until) { const tau = (t - until) / sput, blip = tau < 1 ? (Math.sin(tau * 26 + J.s * 6) > 0.1 ? 1 : 0.25) : 0; k *= Math.max(0, 1 - tau) * blip; }
        const fl = 0.86 + 0.1 * Math.sin(t * (13 + J.s * 7) + J.s * 20) + 0.06 * Math.sin(t * (31 + J.s * 5) + i);
        const len = j.len * k * (j.hit ? 1 : fl), w = j.w * (0.55 + 0.45 * k), [px, py] = j.p, [dx, dy] = j.d, nx = -dy, ny = dx;
        const hide = () => { [J.outer, J.mid, J.core, J.halo].forEach((e) => e.setAttribute("opacity", 0)); J.po.concat(J.pc, J.smoke, J.splat, J.licks.map((x) => x.p), J.licks.map((x) => x.c)).forEach((c) => c.setAttribute("opacity", 0)); };
        if (k < 0.02) hide();
        else {
          const wob = (q) => Math.sin(t * (9 + J.s * 6) + q * 3 + i) * w * 0.2;
          const shape = (wk, lk) => { // a tongue: thin at the nozzle, swelling, ragged licking tip
            const P = (u, side) => { const ww = w * wk * (0.16 + 0.84 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.62)) * (u > 0.82 && !j.hit ? 1 - (u - 0.82) * 3 : 1), wv = wob(u) * u; return [px + dx * len * lk * u + nx * (side * ww + wv), py + dy * len * lk * u + ny * (side * ww + wv)]; };
            let d = "M" + P(0, 1).map(fB).join(","); for (let s2 = 1; s2 <= 8; s2++) d += " L" + P(s2 / 8, 1).map(fB).join(",");
            if (!j.hit) { const tip = [px + dx * len * lk * (1.05 + 0.05 * Math.sin(t * 17 + i)) + nx * wob(1.3), py + dy * len * lk * 1.05 + ny * wob(1.3)]; d += " L" + tip.map(fB).join(","); }
            for (let s2 = 8; s2 >= 0; s2--) d += " L" + P(s2 / 8, -1).map(fB).join(","); return d + " Z";
          };
          J.outer.setAttribute("d", shape(1, 1)); J.mid.setAttribute("d", shape(0.62, 0.92)); J.core.setAttribute("d", shape(0.26, 0.7));
          J.outer.setAttribute("opacity", 0.9); J.mid.setAttribute("opacity", 0.92); J.core.setAttribute("opacity", 0.92);
          // the flowing fire puffs (out of the nozzle, growing, licking up a little as they go)
          for (let m = 0; m < FJ_N; m++) {
            const age = (((t - t0) * (2.2 + J.s) + m / FJ_N + J.s) % 1 + 1) % 1, along = Math.min(age, 1), rr = w * (0.25 + 0.95 * Math.pow(along, 0.7)) * (0.85 + 0.3 * Math.sin(m * 2.1 + J.s * 9));
            const off = Math.sin(m * 1.7 + t * 6 + J.s * 5) * w * 0.35 * along, lift = -along * along * w * 0.5;
            const cx = px + dx * len * along + nx * off, cy = py + dy * len * along + ny * off + lift, fade = along > 0.8 ? (1 - along) * 5 : 1;
            J.po[m].setAttribute("cx", fB(cx)); J.po[m].setAttribute("cy", fB(cy)); J.po[m].setAttribute("r", fB(rr)); J.po[m].setAttribute("opacity", fB3(0.8 * fade * k));
            J.pc[m].setAttribute("cx", fB(cx - dx * rr * 0.15)); J.pc[m].setAttribute("cy", fB(cy - dy * rr * 0.15)); J.pc[m].setAttribute("r", fB(rr * 0.5)); J.pc[m].setAttribute("opacity", fB3(0.85 * fade * k * (along < 0.85 ? 1 : 0.5)));
          }
          // flames licking UP off the jet's top edge (fire rises): small flickering tongues
          const upS = ny < 0 ? 1 : -1;
          J.licks.forEach((Lk, m) => {
            if (Lk.u > (j.hit ? 1 : 0.92)) { Lk.p.setAttribute("opacity", 0); Lk.c.setAttribute("opacity", 0); return; }
            const ww = w * (0.16 + 0.84 * Math.sin(Math.min(1, Lk.u * 1.15) * Math.PI * 0.62)), bx = px + dx * len * Lk.u + nx * upS * ww * 0.7, by = py + dy * len * Lk.u + ny * upS * ww * 0.7;
            const fl2 = 0.6 + 0.4 * Math.abs(Math.sin(t * (7 + Lk.s * 6) + Lk.s * 11 + m)), hh = w * (0.7 + 0.6 * Lk.s) * fl2 * k, bw = w * 0.34, sway = Math.sin(t * (5 + Lk.s * 4) + m) * bw * 0.6 - dx * hh * 0.25;
            const tongue = (q) => `M${fB(bx - bw * q)},${fB(by)} C${fB(bx - bw * q * 1.1)},${fB(by - hh * q * 0.5)} ${fB(bx + sway * 0.6 - bw * 0.2 * q)},${fB(by - hh * q * 0.7)} ${fB(bx + sway)},${fB(by - hh * q)} C${fB(bx + sway * 0.6 + bw * 0.25 * q)},${fB(by - hh * q * 0.65)} ${fB(bx + bw * q * 1.1)},${fB(by - hh * q * 0.45)} ${fB(bx + bw * q)},${fB(by)} Z`;
            Lk.p.setAttribute("d", tongue(1)); Lk.c.setAttribute("d", tongue(0.5)); Lk.p.setAttribute("opacity", fB3(0.92 * k)); Lk.c.setAttribute("opacity", fB3(0.9 * k));
          });
          // splashing up and down the surface it hits
          J.splat.forEach((p, m) => {
            if (!j.hit) { p.setAttribute("opacity", 0); return; }
            const ex = px + dx * len, ey = py + dy * len, sd = m % 2 ? 1 : -1, hh = w * (1.1 + 0.5 * Math.sin(t * 11 + m * 2 + J.s * 7)) * (m < 2 ? 1 : 0.6), bw = w * 0.42;
            p.setAttribute("d", `M${fB(ex)},${fB(ey - bw * 0.5)} Q${fB(ex - dx * bw * 1.2)},${fB(ey + sd * hh * 0.5)} ${fB(ex - dx * bw * 0.3 + Math.sin(t * 9 + m) * 4)},${fB(ey + sd * hh)} Q${fB(ex - dx * bw * 0.1)},${fB(ey + sd * hh * 0.4)} ${fB(ex)},${fB(ey + bw * 0.5)} Z`);
            p.setAttribute("opacity", fB3(0.9 * k));
          });
          if (o.glow !== false) { const hx = px + dx * len * 0.55, hy = py + dy * len * 0.55; J.halo.setAttribute("cx", fB(hx)); J.halo.setAttribute("cy", fB(hy)); J.halo.setAttribute("rx", fB(len * 0.62 + w)); J.halo.setAttribute("ry", fB(w * 2.4)); J.halo.setAttribute("transform", `rotate(${fB(Math.atan2(dy, dx) / D2R)},${fB(hx)},${fB(hy)})`); J.halo.setAttribute("opacity", fB3(0.8 * k)); }
          J.smoke.forEach((c, m) => {
            if (o.smoke === false) { c.setAttribute("opacity", 0); return; }
            const age = ((t * 0.6 + m / 3 + J.s) % 1), along = 0.55 + 0.45 * age;
            c.setAttribute("cx", fB(px + dx * len * along)); c.setAttribute("cy", fB(py + dy * len * along - age * w * 2.4)); c.setAttribute("r", fB(w * (0.5 + 1.1 * age))); c.setAttribute("opacity", fB3(0.55 * k * Math.sin(age * Math.PI)));
          });
        }
        // the last smoke puff at the nozzle once it is dry
        const pa = until == null ? -1 : (t - until - sput * 0.6) / 1.8;
        if (pa >= 0 && pa <= 1) { J.puff.setAttribute("cx", fB(px + dx * j.w * 0.6)); J.puff.setAttribute("cy", fB(py - pa * j.w * 1.4)); J.puff.setAttribute("r", fB(j.w * (0.3 + 0.9 * pa))); J.puff.setAttribute("opacity", fB3(0.6 * (1 - pa))); }
        else J.puff.setAttribute("opacity", 0);
      });
    }
    OBJ.fire_jets = { make: (g, o, id) => makeFireJets(g, o, id), draw: (E, o, t, on, S) => drawFireJets(E, o, t, on, S) };

    // ================================================================ DOWNPOUR — rain pouring down a shaft like a waterfall
    // { type: "downpour", x (the shaft's centre), top (y where the water leaves the shaft mouth), y (the floor it lands on), w (px, the
    //   column at the top), spread? (1.35: × w at the floor), at, grow? (s, 0.8: the column falls in from the top), until?, stop? (s to
    //   thin and die after `until`, 1.2), n? (streaks, 14), color? ("#dcecf4"), alpha? (0.55), splash?: true (droplets jumping up,
    //   spray), pool?: px (a puddle that spreads to this half-width), poolGrow? (s, 4), mist?: true, light?: true (a pale light column
    //   behind the water), z?, front? } — sorted with the actors at `y` (people walk in front of / behind it). Pair with `precip`
    //   (rain outside) and a loud rain bed. The painted waterfall of a rain twin plate can be livened the same way.
    function makeDownpour(g, o, id) {
      if (o.front) toFrontB(g, o);
      id = String(id || "dp").replace(/[^a-zA-Z0-9_-]/g, "");
      const E = { G: el("g", {}, g) }, defs = el("defs", {}, E.G), c = o.color || "#dcecf4", r = rng(hash(id + "dp"));
      gradB(defs, id + "b", [[0, c, 0.15], [0.5, c, 0.55], [1, c, 0.15]], { x1: 0, y1: 0, x2: 1, y2: 0 });
      gradB(defs, id + "l", [[0, "#f4fbff", 0.0], [0.5, "#f4fbff", 0.22], [1, "#f4fbff", 0.0]], { x1: 0, y1: 0, x2: 1, y2: 0 });
      gradB(defs, id + "m", [[0, "#eef6fa", 0.7], [1, "#eef6fa", 0]], {}, "radialGradient");
      gradB(defs, id + "p", [[0, "#a9c2cf", 0.55], [0.75, "#8fb0c0", 0.35], [1, "#8fb0c0", 0]], {}, "radialGradient");
      E.pool = el("ellipse", { fill: `url(#${id}p)`, opacity: 0 }, E.G);
      E.rip = Array.from({ length: 6 }, () => el("ellipse", { fill: "none", stroke: "#e6f2f8", "stroke-width": 1.6, opacity: 0 }, E.G));
      E.light = el("path", { fill: `url(#${id}l)`, opacity: 0 }, E.G);
      E.body = el("path", { fill: `url(#${id}b)`, opacity: 0 }, E.G);
      E.st = Array.from({ length: o.n || 14 }, () => ({ e: el("path", { fill: "none", stroke: r() < 0.5 ? "#ffffff" : c, "stroke-linecap": "round", opacity: 0 }, E.G), u: r(), w: 1.2 + r() * 2.2, sp: 0.8 + r() * 0.5, dash: 30 + r() * 60 }));
      E.mist = el("ellipse", { fill: `url(#${id}m)`, opacity: 0 }, E.G);
      E.drops = Array.from({ length: 16 }, () => ({ e: el("circle", { r: 1, fill: "#f0f8fc", opacity: 0 }, E.G), u: r(), v: r(), s: r() }));
      return E;
    }
    function drawDownpour(E, o, t, on, S) {
      adoptB(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const a = o.at || 0, gr = o.grow ?? 0.8, top = o.top ?? 0, bot = o.y, H = Math.max(10, bot - top), w = o.w || 60, wb = w * (o.spread ?? 1.35), x = o.x;
      const fall = gr > 0 ? clamp((t - a) / gr, 0, 1) : 1, endY = top + H * fall; // the head of the water falling in
      let k = 1; if (o.until != null) k = 1 - smooth(seg(t, o.until, o.until + (o.stop ?? 1.2)));
      const tailY = o.until != null && t > o.until ? top + H * clamp((t - o.until) / Math.max(0.2, o.stop ?? 1.2), 0, 1) : top; // a stop: the water's tail falls away
      const al = o.alpha ?? 0.55, wAt = (yy) => lerp(w, wb, clamp((yy - top) / H, 0, 1)) * (0.6 + 0.4 * k);
      const body = `M${fB(x - wAt(tailY) / 2)},${fB(tailY)} L${fB(x + wAt(tailY) / 2)},${fB(tailY)} L${fB(x + wAt(endY) / 2)},${fB(endY)} L${fB(x - wAt(endY) / 2)},${fB(endY)} Z`;
      E.body.setAttribute("d", body); E.body.setAttribute("opacity", fall > 0 ? fB3(al * (0.85 + 0.15 * Math.sin(t * 7))) : 0);
      if (o.light !== false) { E.light.setAttribute("d", `M${fB(x - w * 0.7)},${fB(top)} L${fB(x + w * 0.7)},${fB(top)} L${fB(x + wb * 0.9)},${fB(bot)} L${fB(x - wb * 0.9)},${fB(bot)} Z`); E.light.setAttribute("opacity", fB3(0.9 * smooth(seg(t, a - 0.5, a + 0.5)))); }
      E.st.forEach((P) => {
        if (fall <= 0 || k <= 0.02) { P.e.setAttribute("opacity", 0); return; }
        const xs = lerp(-0.5, 0.5, P.u), y0 = tailY, y1 = endY, xa = x + xs * wAt(y0), xb = x + xs * wAt(y1) + Math.sin(t * 3 + P.u * 9) * 2;
        P.e.setAttribute("d", `M${fB(xa)},${fB(y0)} L${fB(xb)},${fB(y1)}`); P.e.setAttribute("stroke-width", fB2(P.w));
        P.e.setAttribute("stroke-dasharray", `${fB(P.dash)} ${fB(P.dash * 0.6)}`); P.e.setAttribute("stroke-dashoffset", fB(-t * 1400 * P.sp));
        P.e.setAttribute("opacity", fB3(0.75 * k));
      });
      const land = fall >= 1 ? k * smooth(seg(t, a + gr, a + gr + 0.25)) : 0;
      E.drops.forEach((D) => {
        if (o.splash === false || land <= 0.02) { D.e.setAttribute("opacity", 0); return; }
        const per = 0.5 + D.s * 0.35, age = ((t / per + D.v) % 1), side = D.u < 0.5 ? -1 : 1, vx = side * (40 + 90 * D.s) * (wb / 80), vy = 90 + 120 * D.v;
        D.e.setAttribute("cx", fB(x + (D.u - 0.5) * wb * 0.8 + vx * age)); D.e.setAttribute("cy", fB(bot - vy * age + 260 * age * age)); D.e.setAttribute("r", fB2(1.6 + 2.2 * D.s));
        D.e.setAttribute("opacity", fB3(0.85 * land * (1 - age)));
      });
      if (o.mist !== false) { E.mist.setAttribute("cx", fB(x)); E.mist.setAttribute("cy", fB(bot - 14)); E.mist.setAttribute("rx", fB(wb * 1.1 + 10 * Math.sin(t * 2))); E.mist.setAttribute("ry", fB(28 + wb * 0.18)); E.mist.setAttribute("opacity", fB3(0.6 * land)); }
      else E.mist.setAttribute("opacity", 0);
      const pr = o.pool ? o.pool * smooth(seg(t, a + gr, a + gr + (o.poolGrow ?? 4))) : 0;
      if (pr > 1) { E.pool.setAttribute("cx", fB(x)); E.pool.setAttribute("cy", fB(bot + 6)); E.pool.setAttribute("rx", fB(Math.max(pr, wb * 0.7))); E.pool.setAttribute("ry", fB(Math.max(pr, wb * 0.7) * 0.16)); E.pool.setAttribute("opacity", 0.9); }
      else E.pool.setAttribute("opacity", 0);
      E.rip.forEach((R, i) => {
        if (land <= 0.02) { R.setAttribute("opacity", 0); return; }
        const age = ((t * 1.3 + i / E.rip.length) % 1), rx0 = Math.max(pr, wb * 0.7), rx = wb * 0.35 + (rx0 - wb * 0.2) * age * 0.9, sx = ((i * 0.618) % 1 - 0.5) * wb * 0.6;
        R.setAttribute("cx", fB(x + sx)); R.setAttribute("cy", fB(bot + 4)); R.setAttribute("rx", fB(rx)); R.setAttribute("ry", fB(rx * 0.16)); R.setAttribute("opacity", fB3(0.6 * land * (1 - age)));
      });
    }
    OBJ.downpour = { make: (g, o, id) => makeDownpour(g, o, id), draw: (E, o, t, on, S) => drawDownpour(E, o, t, on, S) };

    // ================================================================ water `actor` / `aim` / `spray` — a hose in the hand
    // water { actor: "<id>", hand? (1), tip? (units past the hand along the forearm, 9: the hose_nozzle's mouth), to | aim: [[t, [x, y]],
    //   …] (the jet's landing point moves: sweep a door, then the carpet), spray?: true (a fan of fine side streams + droplets around
    //   the jet), …the old fields } — the jet leaves the held nozzle wherever the hand goes. Without these fields = the old jet.
    {
      const W0 = OBJ.water;
      const aimAt = (o, t) => { const K = o.aim; if (!K || !K.length) return o.to; let i = 0; while (i + 1 < K.length && t >= K[i + 1][0]) i++; const A = K[i], B = K[i + 1]; if (!B || t <= A[0]) return A[1]; const u = smooth(seg(t, A[0], B[0])); return [lerp(A[1][0], B[1][0], u), lerp(A[1][1], B[1][1], u)]; };
      const handTip = (o, t, S) => {
        const A = S && S.actors && S.actors[o.actor]; if (!A || !A.cur || A.cur.hidden) return null;
        const st = actorState(A, t, S.plate, 1); if (A.ride && A.cur && Number.isFinite(A.cur.x)) { st.x = A.cur.x; st.y = A.cur.y; st.face = A.cur.face; if (A.cur.rideS) st.sNow = A.cur.rideS; }
        const J = actorJoints(A, st, t, 1), hi = o.hand ?? 1, h = J.hand[hi], e = J.elbow[hi], hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1);
        const d = [h[0] - e[0], h[1] - e[1]], m = Math.hypot(d[0], d[1]) || 1, tip = o.tip ?? 9;
        return [st.x + st.face * (h[0] + (d[0] / m) * tip) * hs, st.y + (h[1] + (d[1] / m) * tip) * hs];
      };
      OBJ.water = {
        ...W0,
        make: (g, o, id) => {
          const E = W0.make(g, o, id);
          if (o.spray) { E.fan = Array.from({ length: 4 }, () => el("path", { fill: "none", stroke: o.core || "#e9fbff", "stroke-linecap": "round", "stroke-dasharray": "3 9", opacity: 0 }, g)); E.mist = Array.from({ length: 10 }, (_, k) => ({ e: el("circle", { r: 1, fill: "#e9fbff", opacity: 0 }, g), s: (hash("wsp" + k) % 1000) / 1000 })); }
          return E;
        },
        draw: (E, o, t, on, S) => {
          if (!o.actor && !o.aim && !o.spray) return W0.draw(E, o, t, on, S);
          const from = o.actor ? handTip(o, t, S) : o.from, to = aimAt(o, t) || o.to;
          if (!from || !to) { W0.draw(E, { ...o, from: [0, 0], to: [0, 0] }, t, false, S); (E.fan || []).forEach((p) => p.setAttribute("opacity", 0)); (E.mist || []).forEach((m) => m.e.setAttribute("opacity", 0)); return; }
          const o2 = { ...o, from, to }; W0.draw(E, o2, t, on, S);
          if (E.fan) {
            const k = o.grow ? smooth(seg(t, o.at || 0, (o.at || 0) + o.grow)) : 1, dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
            E.fan.forEach((p, i) => { const sd = (i % 2 ? 1 : -1) * (i < 2 ? 0.08 : 0.15), ex = from[0] + dx * k * 0.92 + nx * L * sd, ey = from[1] + dy * k * 0.92 + ny * L * sd; p.setAttribute("d", `M${fB(from[0])},${fB(from[1])} Q${fB((from[0] + ex) / 2 - (o.arc || 0) * 0)},${fB((from[1] + ey) / 2 - (o.arc || 0) * k)} ${fB(ex)},${fB(ey)}`); p.setAttribute("stroke-width", fB2((o.w || 10) * 0.25)); p.setAttribute("stroke-dashoffset", fB(-t * 300)); p.setAttribute("opacity", on ? 0.55 : 0); });
            E.mist.forEach((m) => { const age = ((t * 1.7 + m.s) % 1); m.e.setAttribute("cx", fB(to[0] + (m.s - 0.5) * 70 * age * 2)); m.e.setAttribute("cy", fB(to[1] - 50 * age * (1 - age) * 3)); m.e.setAttribute("r", fB2(1.5 + 2 * m.s)); m.e.setAttribute("opacity", on && k >= 1 ? fB3(0.8 * (1 - age)) : 0); });
          }
        },
      };
    }
    // ================================================================ smoke `fade: [t, dur]` — the smoke thins and dies out (a fire burnt out)
    {
      const S0 = OBJ.smoke;
      OBJ.smoke = { ...S0, draw: (E, o, t, on, S) => { S0.draw(E, o, t, on, S); if (!o.fade || !on) return; const k = 1 - smooth(seg(t, o.fade[0], o.fade[0] + (o.fade[1] ?? 2))); E.P.forEach((P) => P.e.setAttribute("opacity", fB3(parseFloat(P.e.getAttribute("opacity") || 0) * k))); } };
    }

    // ================================================================ PRAM — a classic pram (bassinet on springs, folding hood)
    // { type: "pram", id, x, y (wheels on the floor), s? | scale? (× the plate size at y), face? (1 = the handle on the LEFT: it is pushed
    //   to the right), color? ("#1f2f5a"), hood? (0..1, 1 = up), rock?: [t, …] | [[t, amp?]] (one rock: forward-back on its springs,
    //   1.4 s, amp × 1), roll?: [{ at, dur, to: [x, y], ease? }] (pushed: the wheels turn), z? } — ≈ 1 m tall to the handle. Sorted with
    //   the actors. `grip: { obj: "<pram id>", hand? }` puts a hand on the handle bar (it moves with the rock). An object, not a prop: put
    //   it where the plate's painted pram is NOT (or on a plate without one — the twin `corridor_pram_dawn` paints one in).
    const PRM = { wr: 7, wf: 13, wb: -15, tub: [-20, 22], tubY: [-44, -24], handle: [-30, -60] };
    function prmState(o, t, S) {
      let x = o.x, y = o.y; const s = o.s || (S ? scaleAt(S.plate, o.y) : 1) * (o.scale || 1), f = o.face || 1;
      let x0 = x; for (const m of o.roll || []) { if (t < m.at) break; const u = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2))); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; }
      let rk = 0;
      for (const R of o.rock || []) { const t0 = Array.isArray(R) ? R[0] : R, amp = Array.isArray(R) ? R[1] ?? 1 : 1, tau = t - t0; if (tau >= 0 && tau < 1.6) rk += amp * Math.sin(tau * 2 * Math.PI * 1.25) * Math.exp(-tau * 2.2) * Math.min(1, tau / 0.12); }
      return { x, y, s, f, rk, roll: (f * (x - x0)) / s };
    }
    function makePram(g, o, id) {
      const col = o.color || "#1f2f5a", dk = shadeHex(col, 0.7), lt = shadeHex(col, 1.35), E = { G: el("g", {}, g) };
      el("ellipse", { cx: 0, cy: 1, rx: 30, ry: 2.6, fill: "#000", opacity: 0.25 }, E.G);
      const C = (E.C = el("g", {}, E.G)), Q = (d, f, w, x, par) => PB(par || C, d, f, w, x);
      E.W = [];
      for (const wx of [PRM.wb, PRM.wf]) { const wg = el("g", {}, C); Q(circ(0, 0, PRM.wr), "#2a2c30", 1.8, null, wg); Q("M-6,0 L6,0 M0,-6 L0,6 M-4.2,-4.2 L4.2,4.2 M-4.2,4.2 L4.2,-4.2", "none", 0, { stroke: "#9aa1a7", "stroke-width": 0.9 }, wg); Q(circ(0, 0, 1.6), "#c9cdcf", 0.6, null, wg); E.W.push({ g: wg, x: wx }); }
      Q(`M${PRM.wb},${-PRM.wr} Q0,${-PRM.wr - 10} ${PRM.wf},${-PRM.wr} M${PRM.wb},${-PRM.wr} L-12,-22 M${PRM.wf},${-PRM.wr} L14,-22`, "none", 0, { stroke: "#9aa1a7", "stroke-width": 1.6 }); // chassis + springs
      Q(`M${PRM.wb},${-PRM.wr} L-12,-22 M${PRM.wf},${-PRM.wr} L14,-22`, "none", 0, { stroke: INK, "stroke-width": 0.6, "stroke-dasharray": "1.4 1.4" });
      E.B = el("g", {}, C); // the body on its springs (rocks)
      Q(`M${PRM.tub[0]},${PRM.tubY[0]} L${PRM.tub[1]},${PRM.tubY[0]} Q${PRM.tub[1] + 2},${PRM.tubY[1]} ${PRM.tub[1] - 6},${PRM.tubY[1]} L${PRM.tub[0] + 5},${PRM.tubY[1]} Q${PRM.tub[0] - 2},${PRM.tubY[1]} ${PRM.tub[0]},${PRM.tubY[0]} Z`, col, 2, null, E.B);
      Q(`M${PRM.tub[0] + 2},${PRM.tubY[0] + 3} L${PRM.tub[1] - 2},${PRM.tubY[0] + 3}`, "none", 0, { stroke: lt, "stroke-width": 1.2 }, E.B);
      E.hood = Q("M0,0", dk, 1.8, null, E.B);
      Q(`M${PRM.tub[0]},${PRM.tubY[0] + 2} L${PRM.handle[0]},${PRM.handle[1]}`, "none", 0, { stroke: INK, "stroke-width": 3.2 }, E.B); Q(`M${PRM.tub[0]},${PRM.tubY[0] + 2} L${PRM.handle[0]},${PRM.handle[1]}`, "none", 0, { stroke: "#c9cdcf", "stroke-width": 1.5 }, E.B);
      Q(rrect(PRM.handle[0] - 3.4, PRM.handle[1] - 1.8, PRM.handle[0] + 1.4, PRM.handle[1] + 1.8, 1.2), "#2a2c30", 1, null, E.B);
      return E;
    }
    function drawPram(E, o, t, on, S) {
      adoptB(E, o, S);
      const q = prmState(o, t, S); o._z = o.z ?? q.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      E.G.setAttribute("transform", `translate(${fB(q.x)},${fB(q.y)}) scale(${(q.f * q.s).toFixed(4)},${q.s.toFixed(4)})`);
      E.B.setAttribute("transform", `translate(${fB2(q.rk * 3)},${fB2(-Math.abs(q.rk) * 0.6)}) rotate(${fB2(q.rk * 2.5)},0,-24)`);
      E.W.forEach((w) => w.g.setAttribute("transform", `translate(${w.x},${-PRM.wr}) rotate(${fB((q.roll + q.rk * 3) / PRM.wr / D2R)})`));
      const hd = clamp(kB(o.hood, t, 1), 0, 1), x1 = PRM.tub[1], y0 = PRM.tubY[0], hx = lerp(x1 - 4, 0, hd);
      E.hood.setAttribute("d", `M${fB(hx)},${y0} Q${fB(hx + 2)},${fB(y0 - 22 * hd - 2)} ${fB(x1 - 2)},${fB(y0 - 20 * hd - 1)} L${x1 + 1},${y0} Z`);
    }
    OBJ.pram = {
      make: (g, o, id) => makePram(g, o, id), draw: (E, o, t, on, S) => drawPram(E, o, t, on, S),
      gripPt: (o, t, S) => { const q = prmState(o, t, S), hx = PRM.handle[0] + q.rk * 3, hy = PRM.handle[1]; return [q.x + q.f * hx * q.s, q.y + hy * q.s]; },
    };

    // ================================================================ cabin_pov `style: "jet"` — a small jet's cockpit at night (POV)
    // { type: "cabin_pov", style: "jet", bank?: deg | [[t, deg]] (the cockpit frame rolls the other way: the world banks; ± 10),
    //   pitch?: [[t, deg]] (the attitude display's horizon), shake?: [[t0, t1, px]], warn?: [[t0, t1]] (the master caution blinks red),
    //   lit?: 0..1 (instrument brightness, 1), glare?: true (the panel's reflection on the windscreen), yoke?: true, at, until } — drawn in
    //   front, fixed on screen (hud): dark frame, two windscreen panes + side windows, the glare shield, four glowing displays (attitude
    //   sky/ground, a map arc, engine dials, a route), round standby dials, green / amber lamps, the throttle quadrant, the two yokes.
    //   Put the city plate under it (`city_below_night`) with a slow `cam` drift; runway lights = `blink_lights`, fires = `glow` flicker.
    function makeJetPov(g, o) {
      const S = o._stage; o.hud = true; if (!o.front && S && S.front) S.front.appendChild(g);
      const id = idB("jp"), E = { G: el("g", {}, g), jet: true }, C = (E.C = el("g", {}, E.G)), defs = el("defs", {}, E.G), fr = o.color || "#262b31", dk = "#171a1e", Q = (d, f, w, x, par) => PB(par || C, d, f, w ?? 3, x);
      gradB(defs, id + "sk", [[0, "#2f8fe0"], [1, "#7cc4ff"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
      gradB(defs, id + "gd", [[0, "#9a6a3a"], [1, "#5a3a1e"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
      gradB(defs, id + "gl", [[0, "#7fe0ff", 0.35], [1, "#7fe0ff", 0]], {}, "radialGradient");
      // the frame: everything but the two windscreen panes + two side windows (evenodd)
      const wl = "M330,70 L930,90 L930,640 L250,640 Z", wr = "M990,90 L1590,70 L1670,640 L990,640 Z", sl = "M-40,170 L210,110 L180,620 L-40,660 Z", sr = "M1960,170 L1710,110 L1740,620 L1960,660 Z";
      Q(`M-80,-80 L2000,-80 L2000,1160 L-80,1160 Z ${wl} ${wr} ${sl} ${sr}`, fr, 4, { "fill-rule": "evenodd" });
      Q("M930,90 L990,90 L990,640 L930,640 Z", dk, 3); // the centre post
      Q("M250,640 L330,70 L210,110 L180,620 Z M1670,640 L1590,70 L1710,110 L1740,620 Z", "#1e2227", 3); // the A-pillars
      Q("M330,70 L930,90 M990,90 L1590,70", "none", 0, { stroke: "#3a4048", "stroke-width": 5 });
      E.glare = el("g", { opacity: 0 }, C); // the panel's reflection on the glass
      el("path", { d: "M420,560 L860,560 L860,600 L420,600 Z M1060,560 L1500,560 L1500,600 L1060,600 Z", fill: "#7fe0ff", opacity: 0.06 }, E.glare);
      el("path", { d: "M380,120 L450,120 L330,620 L280,620 Z M1470,120 L1540,120 L1630,620 L1580,620 Z", fill: "#ffffff", opacity: 0.035 }, E.glare);
      // the glare shield (a dark padded brow) + its underside light spill
      Q("M-60,650 C400,600 1520,600 1980,650 L1980,712 C1520,668 400,668 -60,712 Z", "#121417", 4);
      el("path", { d: "M80,712 C500,676 1420,676 1840,712 L1840,730 C1420,700 500,700 80,730 Z", fill: "#7fe0ff", opacity: 0.08 }, C);
      // the panel
      Q("M-60,708 C400,666 1520,666 1980,708 L1980,1160 L-60,1160 Z", "#2a2f36", 4);
      // four displays
      E.disp = [];
      const DX = [[250, 735, 230, 190], [520, 735, 230, 190], [1170, 735, 230, 190], [1440, 735, 230, 190]];
      DX.forEach(([x, y, w, h], i) => {
        Q(rrect(x - 10, y - 10, x + w + 10, y + h + 10, 8), "#1a1d21", 3);
        const cp = el("clipPath", { id: `${id}c${i}` }, defs); el("rect", { x, y, width: w, height: h }, cp);
        const G = el("g", { "clip-path": `url(#${id}c${i})` }, C); el("rect", { x, y, width: w, height: h, fill: "#06090c" }, G);
        E.disp.push({ G, x, y, w, h });
      });
      // display 0 + 3: attitude (sky / ground, horizon rotates with bank, pitch ladder), 1: map arc + route, 2: engine dials
      const att = (D) => { const R = el("g", {}, D.G); el("rect", { x: -400, y: -400, width: 800, height: 400, fill: `url(#${id}sk)` }, R); el("rect", { x: -400, y: 0, width: 800, height: 400, fill: `url(#${id}gd)` }, R); el("path", { d: "M-400,0 L400,0", stroke: "#ffffff", "stroke-width": 2.5 }, R); for (const p of [-40, -20, 20, 40]) el("path", { d: `M${-Math.abs(p) * 0.9},${p} L${Math.abs(p) * 0.9},${p}`, stroke: "#ffffff", "stroke-width": 1.6 }, R); el("path", { d: `M${D.x + D.w / 2 - 50},${D.y + D.h / 2} L${D.x + D.w / 2 - 14},${D.y + D.h / 2} L${D.x + D.w / 2 - 14},${D.y + D.h / 2 + 8} M${D.x + D.w / 2 + 50},${D.y + D.h / 2} L${D.x + D.w / 2 + 14},${D.y + D.h / 2} L${D.x + D.w / 2 + 14},${D.y + D.h / 2 + 8}`, fill: "none", stroke: "#ffd23a", "stroke-width": 4 }, D.G); el("rect", { x: D.x + 6, y: D.y + 20, width: 26, height: D.h - 40, fill: "#20262c", opacity: 0.85 }, D.G); el("rect", { x: D.x + D.w - 32, y: D.y + 20, width: 26, height: D.h - 40, fill: "#20262c", opacity: 0.85 }, D.G); return R; };
      E.att = [att(E.disp[0]), att(E.disp[3])];
      { const D = E.disp[1], cx = D.x + D.w / 2, cy = D.y + D.h - 20; for (const r of [60, 120]) el("path", { d: `M${cx - r},${cy} A${r},${r} 0 0,1 ${cx + r},${cy}`, fill: "none", stroke: "#e8e8e8", "stroke-width": 1.4, opacity: 0.6 }, D.G); E.route = el("path", { d: `M${cx},${cy} L${cx + 30},${cy - 70} L${cx + 10},${cy - 150}`, fill: "none", stroke: "#ff5ad8", "stroke-width": 3 }, D.G); el("path", { d: `M${cx - 8},${cy + 6} L${cx},${cy - 10} L${cx + 8},${cy + 6} Z`, fill: "#ffffff" }, D.G); E.blips = [0, 1, 2].map(() => el("circle", { r: 3, fill: "#4fe07a" }, D.G)); }
      { const D = E.disp[2]; E.eng = []; for (let k = 0; k < 2; k++) { const cx = D.x + 60 + k * 110, cy = D.y + 70; el("path", { d: `M${cx - 38},${cy} A38,38 0 1,1 ${cx + 27},${cy + 27}`, fill: "none", stroke: "#e8e8e8", "stroke-width": 2 }, D.G); E.eng.push({ n: el("path", { d: "M0,0", stroke: "#4fe07a", "stroke-width": 3.4 }, D.G), cx, cy }); } for (let k = 0; k < 4; k++) el("rect", { x: D.x + 20 + k * 52, y: D.y + 140, width: 36, height: 8 + ((k * 7) % 5) * 3, fill: k === 2 ? "#ffb23a" : "#4fe07a" }, D.G); }
      // standby dials, lamps, the master caution, the throttle quadrant, the yokes
      for (const [x, y] of [[830, 790], [1090, 790], [830, 900], [1090, 900]]) { Q(circ(x, y, 42), "#1a1d21", 3); el("circle", { cx: x, cy: y, r: 34, fill: "#0b0e11" }, C); let tk = ""; for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * Math.PI; tk += `M${fB(x + 26 * Math.cos(a))},${fB(y + 26 * Math.sin(a))} L${fB(x + 32 * Math.cos(a))},${fB(y + 32 * Math.sin(a))} `; } el("path", { d: tk, stroke: "#e8e8e8", "stroke-width": 2 }, C); el("path", { d: `M${x},${y} L${x + 18},${y - 18}`, stroke: "#ffffff", "stroke-width": 3 }, C); }
      E.lamps = []; for (let k = 0; k < 8; k++) { const x = 300 + k * 52 + (k >= 4 ? 760 : 0), y = 960; E.lamps.push(Q(rrect(x, y, x + 34, y + 16, 3), k % 3 === 0 ? "#ffb23a" : "#3fd06a", 2)); }
      E.mc = Q(rrect(900, 676, 1020, 702, 5), "#4a1a14", 2.4);
      Q("M840,1160 L860,980 L1060,980 L1080,1160 Z", "#1c2025", 3.4); E.thr = [0, 1].map((k) => { const G = el("g", {}, C); PB(G, `M${925 + k * 70},1000 L${925 + k * 70},1060`, "none", 0, { stroke: INK, "stroke-width": 9, "stroke-linecap": "round" }); PB(G, `M${925 + k * 70},1000 L${925 + k * 70},1060`, "none", 0, { stroke: "#8b939a", "stroke-width": 5, "stroke-linecap": "round" }); PB(G, rrect(905 + k * 70, 986, 945 + k * 70, 1004, 6), "#e8e8e8", 3); return G; });
      if (o.yoke !== false) for (const cx of [380, 1540]) { Q(`M${cx - 18},1160 L${cx - 14},1010 L${cx + 14},1010 L${cx + 18},1160 Z`, "#22262b", 3.4); Q(`M${cx - 120},990 Q${cx - 130},1050 ${cx - 90},1060 L${cx - 70},1060 Q${cx - 80},1030 ${cx - 60},1010 L${cx + 60},1010 Q${cx + 80},1030 ${cx + 70},1060 L${cx + 90},1060 Q${cx + 130},1050 ${cx + 120},990 Z`, "#2c3137", 3.4); }
      E.halo = el("ellipse", { cx: 960, cy: 830, rx: 900, ry: 200, fill: `url(#${id}gl)`, opacity: 0.25 }, C);
      return E;
    }
    function drawJetPov(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const bank = kB(o.bank, t, 0), pitch = kB(o.pitch, t, 0), lit = clamp(o.lit ?? 1, 0, 1);
      let sh = [0, 0]; for (const [a, b, px] of o.shake || []) if (t >= a && t < b) sh = [Math.sin(t * 47) * (px || 4), Math.sin(t * 39 + 1) * (px || 4) * 0.7];
      E.C.setAttribute("transform", `translate(${fB2(sh[0])},${fB2(sh[1])}) rotate(${fB2(-bank * 0.25)},960,1080)`);
      [0, 3].forEach((k, j) => { const D = E.disp[k]; E.att[j].setAttribute("transform", `translate(${D.x + D.w / 2},${fB(D.y + D.h / 2 + pitch * 3)}) rotate(${fB2(-bank)})`); });
      E.disp.forEach((D) => D.G.setAttribute("opacity", fB3(0.55 + 0.45 * lit)));
      E.eng.forEach((g2, k) => { const a = (-180 + 200 * (0.72 + 0.02 * Math.sin(t * 5 + k))) * D2R; g2.n.setAttribute("d", `M${g2.cx},${g2.cy} L${fB(g2.cx + 34 * Math.cos(a))},${fB(g2.cy + 34 * Math.sin(a))}`); });
      E.blips.forEach((b, k) => { const D = E.disp[1], u = ((t * 0.05 + k * 0.33) % 1); b.setAttribute("cx", fB(D.x + 40 + ((k * 61) % 150))); b.setAttribute("cy", fB(D.y + 30 + u * 140)); });
      const w = (o.warn || []).some(([a, b]) => t >= a && t < b) && Math.floor(t * 3) % 2 === 0;
      E.mc.setAttribute("fill", w ? "#ff3a2a" : "#4a1a14");
      E.glare.setAttribute("opacity", o.glare === false ? 0 : 1);
      E.halo.setAttribute("opacity", fB3(0.25 * lit));
    }
    {
      const P0 = OBJ.cabin_pov;
      if (P0) OBJ.cabin_pov = { ...P0, make: (g, o, id) => (o.style === "jet" ? makeJetPov(g, o) : P0.make(g, o, id)), draw: (E, o, t, on, S) => (E && E.jet ? drawJetPov(E, o, t, on) : P0.draw(E, o, t, on, S)) };
    }

    // ================================================================ DECOMPRESS — loose things sucked out of an opening
    // { type: "decompress", to: [x, y] (the opening: a burst door / window), at, area: [x0, y0, x1, y1] (where the loose things lie / float
    //   before), n? (22), s? (px per rig unit, as a figure there: default the plate's ground scale at the area), size? (× 1),
    //   kinds? (["paper", "napkin", "paper", "glass", "cup"] — cycled), dur? (s over which they go, nearest first,
    //   1.6), fly? (s each one takes to the opening, 0.7–1.2), out? (px they fly on past the opening before they are gone, 260), lines?:
    //   true (thin wind streaks streaming into the opening), fog?: true (the white condensation burst that fills the cabin at `at` and
    //   rushes out), until? (the wind lines stop), seed?, front? (true) } — papers and napkins flutter, glasses and cups tumble, each
    //   speeds up toward the opening, shrinks a little and is gone through it. Pair with the twin plate of the open door, `fx.shake`,
    //   people grabbing the seats (pose), the wind roar SFX.
    function makeDecomp(g, o, id) {
      if (o.front !== false) toFrontB(g, o);
      id = String(id || "dc").replace(/[^a-zA-Z0-9_-]/g, "");
      const E = { G: el("g", {}, g), I: [] }, defs = el("defs", {}, E.G), r = rng(hash(id + "dc" + (o.seed ?? "")));
      gradB(defs, id + "f", [[0, "#f4f8fb", 0.8], [0.6, "#eef4f8", 0.4], [1, "#eef4f8", 0]], {}, "radialGradient");
      E.fog = el("ellipse", { fill: `url(#${id}f)`, opacity: 0 }, E.G);
      E.lines = Array.from({ length: 16 }, () => ({ e: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, E.G), u: r(), v: r(), w: 1 + r() * 2 }));
      const kinds = o.kinds || ["paper", "napkin", "paper", "glass", "cup"], [x0, y0, x1, y1] = o.area || [300, 500, 1400, 800], n = o.n || 22, to = o.to || [100, 540];
      const S0 = o._stage, sc0 = (o.s ?? (S0 ? scaleAt(S0.plate, (y0 + y1) / 2) : 1.8)) * 0.75 * (o.size ?? 1); // things at the figures' scale (a sheet ≈ 0.3 m)
      for (let i = 0; i < n; i++) {
        const kind = kinds[i % kinds.length], p = [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)], G = el("g", {}, E.G), sz = (0.8 + r() * 0.5) * sc0;
        if (kind === "paper") { PB(G, "M-12,-15 L12,-15 L12,15 L-12,15 Z", "#f6f4ec", 1.6); PB(G, "M-8,-9 L8,-9 M-8,-4 L8,-4 M-8,1 L5,1 M-8,6 L7,6", "none", 0, { stroke: "#9aa1a7", "stroke-width": 1.1 }); }
        else if (kind === "napkin") PB(G, "M-10,-10 L10,-10 L10,10 L-10,10 Z M-10,-10 L10,10", "#ffffff", 1.4);
        else if (kind === "glass") { PB(G, "M-6,-14 L6,-14 L4,-2 Q0,2 -4,-2 Z", "#dff2fb", 1.4, { opacity: 0.95 }); PB(G, "M0,1 L0,10 M-5,11 L5,11", "none", 0, { stroke: INK, "stroke-width": 1.6 }); }
        else PB(G, "M-6,-8 L6,-8 L5,8 L-5,8 Z", "#f2e6d0", 1.4); // cup
        const d = Math.hypot(p[0] - to[0], p[1] - to[1]);
        E.I.push({ G, kind, p, d, sz, s: r(), side: r() < 0.5 ? -1 : 1 });
      }
      const dmax = Math.max(1, ...E.I.map((I) => I.d)), dmin = Math.min(...E.I.map((I) => I.d));
      E.I.forEach((I) => { I.delay = ((I.d - dmin) / Math.max(1, dmax - dmin)) * (o.dur ?? 1.6) * (0.75 + 0.5 * I.s); I.fly = 0.7 + 0.5 * I.s * (I.d / dmax); });
      return E;
    }
    function drawDecomp(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const a = o.at || 0, to = o.to || [100, 540], out = o.out ?? 260, [x0, y0, x1, y1] = o.area || [300, 500, 1400, 800];
      E.I.forEach((I) => {
        const ts = a + I.delay, u = clamp((t - ts) / I.fly, 0, 1.4);
        if (t < ts) { I.G.setAttribute("transform", `translate(${fB(I.p[0])},${fB(I.p[1])}) scale(${fB2(I.sz)}) rotate(${fB(I.s * 40 - 20)})`); I.G.setAttribute("opacity", 1); return; }
        const e = u * u, dx = to[0] - I.p[0], dy = to[1] - I.p[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        const bow = Math.sin(Math.min(1, e) * Math.PI) * I.side * (40 + 80 * I.s), lift = I.kind === "glass" || I.kind === "cup" ? 0 : Math.sin(e * Math.PI) * -30;
        let x = I.p[0] + dx * e + nx * bow, y = I.p[1] + dy * e + ny * bow + lift;
        if (e > 1) { const k = e - 1; x = to[0] + (dx / L) * out * k * 2.5; y = to[1] + (dy / L) * out * k * 2.5; }
        const rot = I.s * 40 + (t - ts) * (I.kind === "paper" || I.kind === "napkin" ? 520 : 760) * I.side, flut = I.kind === "paper" || I.kind === "napkin" ? 0.35 + 0.65 * Math.abs(Math.cos((t - ts) * 14 + I.s * 6)) : 1;
        const sc = I.sz * (1 - 0.35 * clamp(e, 0, 1)), alpha = e > 1 ? clamp(1 - (e - 1) * 2.5, 0, 1) : 1;
        I.G.setAttribute("transform", `translate(${fB(x)},${fB(y)}) rotate(${fB(rot)}) scale(${fB3(sc * flut)},${fB3(sc)})`); I.G.setAttribute("opacity", fB3(alpha));
      });
      const fk = o.fog === false ? 0 : smooth(seg(t, a, a + 0.15)) * (1 - smooth(seg(t, a + 0.3, a + 1.6)));
      if (fk > 0.005) { const u = smooth(seg(t, a + 0.2, a + 1.6)), cx = lerp((x0 + x1) / 2, to[0], u), cy = lerp((y0 + y1) / 2, to[1], u); E.fog.setAttribute("cx", fB(cx)); E.fog.setAttribute("cy", fB(cy)); E.fog.setAttribute("rx", fB(lerp((x1 - x0) * 0.75, 160, u))); E.fog.setAttribute("ry", fB(lerp((y1 - y0) * 1.2, 120, u))); E.fog.setAttribute("opacity", fB3(fk * 0.85)); }
      else E.fog.setAttribute("opacity", 0);
      const lk = o.lines === false ? 0 : smooth(seg(t, a, a + 0.3)) * (o.until != null ? 1 - smooth(seg(t, o.until, o.until + 0.6)) : 1);
      E.lines.forEach((Ln, i) => {
        if (lk < 0.01) { Ln.e.setAttribute("opacity", 0); return; }
        const sx = lerp(x0 - 100, x1 + 100, Ln.u), sy = lerp(y0 - 160, y1 + 60, Ln.v), age = ((t * 1.6 + Ln.u * 3) % 1), px = lerp(sx, to[0], age), py = lerp(sy, to[1], age), qx = lerp(sx, to[0], Math.max(0, age - 0.14)), qy = lerp(sy, to[1], Math.max(0, age - 0.14));
        Ln.e.setAttribute("d", `M${fB(qx)},${fB(qy)} L${fB(px)},${fB(py)}`); Ln.e.setAttribute("stroke-width", fB2(Ln.w)); Ln.e.setAttribute("opacity", fB3(0.5 * lk * Math.sin(age * Math.PI)));
      });
    }
    OBJ.decompress = { make: (g, o, id) => makeDecomp(g, o, id), draw: (E, o, t, on) => drawDecomp(E, o, t, on) };

    // ================================================================ slidedoor: a measured slide door written with words (H2-E034 plates)
    // plates_meta door { kind: "slide", dir: "right" | "left" (= 1 | −1), open_quad?: the opening once fully open (gives `travel` when it
    //   is missing), open_plate?: the twin painted open (the opening shows it unless the shot gives `insidePlate`) } — before, a word
    //   `dir` made the leaf vanish (NaN). Numbers / old doors are untouched.
    {
      const SD0 = OBJ.slidedoor;
      if (SD0) OBJ.slidedoor = { ...SD0, make: (g, o, id) => {
        const S = o._stage, D = S && (plateMeta(S.plate).doors || {})[o.door];
        if (D && D.kind === "slide") {
          if (typeof D.dir === "string") D.dir = /left/i.test(D.dir) ? -1 : 1;
          if (D.travel == null && Array.isArray(D.open_quad) && Array.isArray(D.quad)) { const w = D.quad[1][0] - D.quad[0][0]; if (Math.abs(w) > 1) D.travel = clamp((D.dir || 1) > 0 ? (D.open_quad[1][0] - D.quad[0][0]) / w : (D.quad[1][0] - D.open_quad[0][0]) / w, 0.05, 1); }
          if (!o.insidePlate && D.open_plate && D.painted !== "open" && D.open_plate !== S.plate) o.insidePlate = D.open_plate;
        }
        return SD0.make(g, o, id);
      } };
    }

    // ================================================================ a live camera feed on a screen no longer swallows the shot's actors
    // A `screen` / `tablet_ui` with a scene feed mounts a whole stage inside the tile — with its own `.h2-actors` layer, inside the
    // shot's back layer. The browser's svg.querySelector(".h2-actors") (depth-first) then found the TILE's layer first, and every actor
    // of the shot was drawn inside the monitor (or vanished). Each mounted stage now answers ".h2-<layer>" with its OWN direct child
    // layer (node's DOM stub already did: renders unchanged).
    {
      const ms0 = mountShot;
      mountShot = function (root, shot, dur) {
        const S = ms0(root, shot, dur), svg = S && S.svg;
        if (svg && typeof svg.querySelector === "function" && !svg.__b2q) {
          const q0 = svg.querySelector.bind(svg), own = {};
          for (const c of Array.from(svg.children || [])) { const cl = c.getAttribute && c.getAttribute("class"); if (cl && /^h2-/.test(cl) && !own[cl]) own[cl] = c; }
          try { svg.querySelector = (sel) => (typeof sel === "string" && sel[0] === "." && own[sel.slice(1)]) || q0(sel); svg.__b2q = true; } catch (e) { /* read-only DOM */ }
        }
        return S;
      };
    }

    // ================================================================ plate_fade over a plate with a painted margin (`__ext`)
    // A twin with plates_meta `ext` ([l, t, r, b]) fades in from its own `<twin>__ext.jpg` laid out like the base plate's margin, and the
    // sweep / mask span the whole extended picture — with the camera pulled back below zoom 1 the fade covers the margin too (before: a
    // 1920 × 1080 twin left the old margin showing round it, a seam). preview / build ship the twin's __ext.jpg. A twin without `ext` = as before.
    {
      const PF0 = OBJ.plate_fade;
      const extOf = (id) => { const m = ((data().plates || {})[id] || {}).ext, e = (Array.isArray(m) ? m : m > 0 ? [m, m, m, m] : [0, 0, 0, 0]).map((v) => Math.max(0, +v || 0)); return Math.max(...e) > 0 ? e : null; };
      if (PF0) OBJ.plate_fade = { ...PF0, make: (g, o, id) => {
        const c0 = window.H2_DATA && window.H2_DATA.cast, mE = c0 && /E(\d+)/.exec(c0.episode || ""), on34 = !!mE && +mE[1] >= 34; // from H2-E034 on (cast.json `episode`); rendered episodes keep the old fade unless `ext: true`
        const e = o.plate && o.ext !== false && (o.ext === true || on34) ? extOf(o.plate) : null; if (!e) return PF0.make(g, o, id);
        const uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "pf", defs = el("defs", {}, g), dir = o.dir || "right";
        const X0 = -7.5 - 1935 * e[0], Y0 = -1080 * e[1], W = 1935 * (1 + e[0] + e[2]), H = 1080 * (1 + e[1] + e[3]), X1 = X0 + W, Y1 = Y0 + H;
        const v = { right: [X0, 0, X1, 0], left: [X1, 0, X0, 0], down: [0, Y0, 0, Y1], up: [0, Y1, 0, Y0] }[dir] || [X0, 0, X1, 0];
        const lg = el("linearGradient", { id: uid + "g", gradientUnits: "userSpaceOnUse", x1: fB(v[0]), y1: fB(v[1]), x2: fB(v[2]), y2: fB(v[3]) }, defs);
        const st = [el("stop", { offset: 0, "stop-color": "#fff" }, lg), el("stop", { offset: 0, "stop-color": "#fff" }, lg), el("stop", { offset: 0, "stop-color": "#000" }, lg), el("stop", { offset: 1, "stop-color": "#000" }, lg)];
        const box = { x: fB(X0), y: fB(Y0), width: fB(W), height: fB(H) };
        const mask = el("mask", { id: uid + "m", maskUnits: "userSpaceOnUse", ...box }, defs);
        if (o.region) {
          const blur = el("filter", { id: uid + "b", x: "-10%", y: "-10%", width: "120%", height: "120%" }, defs); el("feGaussianBlur", { stdDeviation: o.regionSoft ?? 18 }, blur);
          const rm = el("mask", { id: uid + "r", maskUnits: "userSpaceOnUse", ...box }, defs);
          el("polygon", { points: o.region.map((p) => p.join(",")).join(" "), fill: "#fff", filter: `url(#${uid}b)` }, rm);
          el("rect", { ...box, fill: `url(#${uid}g)`, mask: `url(#${uid}r)` }, mask);
        } else el("rect", { ...box, fill: `url(#${uid}g)` }, mask);
        const base = data().plateUrl || "assets/img/h2/{id}.jpg", url = base.replace("{id}", o.plate);
        const img = el("image", { href: base.replace("{id}", o.plate + "__ext"), ...box, preserveAspectRatio: "none", mask: `url(#${uid}m)` }, g);
        return { st, img, uid, url, fgDone: false }; // the cut-out occluders keep the plain twin (inside the plate)
      } };
    }
  }
  // ---- H2-E034 engine pass B2 END