  // ---------------------------------------------------------------- e-bike (rig units)
  const INK = "#141414";
  // H2-E020: o.style "pedal" = a plain pedal bicycle (black frame, chainring + crank + chain, no battery); o.color = the frame;
  // o.bell: [t, …] (a ring burst ≈ 0.6 s each) | [[t0, t1]] (ringing) — a silver bell on the bar + sound arcs; o.lie: true |
  // [[t, 0..1]] = knocked over, lying on its side on the ground (a man pinned under it: an actor lying under, bike z above him)
  function makeBike(svg, o) {
    o = o || {};
    const g0 = el("g", {}, svg), B = { g: g0, wheels: [] }, g = el("g", {}, g0), pedal = o.style === "pedal";
    B.in = g;
    el("ellipse", { cx: 0, cy: 0.5, rx: 44, ry: 3, fill: "#000", opacity: 0.18 }, g);
    for (const cx of [-31, 31]) {
      const w = el("g", {}, g);
      el("circle", { r: 19, fill: "none", stroke: INK, "stroke-width": 3.2 }, w);
      el("circle", { r: 15.5, fill: "none", stroke: "#8c959c", "stroke-width": 1 }, w);
      const sp = el("g", {}, w);
      for (let k = 0; k < 6; k++) { const an = k * 30 * D2R; el("line", { x1: (-15 * Math.cos(an)).toFixed(2), y1: (-15 * Math.sin(an)).toFixed(2), x2: (15 * Math.cos(an)).toFixed(2), y2: (15 * Math.sin(an)).toFixed(2), stroke: "#6f777d", "stroke-width": 0.7 }, sp); }
      el("circle", { r: 2, fill: "#3b4247", stroke: INK, "stroke-width": 0.8 }, w);
      B.wheels.push({ w, sp, cx });
    }
    const frame = "M-31,-19 L0,-20 L-11,-46 Z M-11,-46 L24,-44 L0,-20 M24,-44 L31,-19";
    el("path", { d: frame, fill: "none", stroke: INK, "stroke-width": 4.6, "stroke-linejoin": "round" }, g);
    el("path", { d: frame, fill: "none", stroke: o.color || (pedal ? "#3a3d42" : "#2f6f78"), "stroke-width": 2.4, "stroke-linejoin": "round" }, g);
    if (!pedal) el("path", { d: "M20,-40.5 L4,-23.5 L1,-27 L16.5,-43 Z", fill: "#30363b", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
    else { // chain from the chainring to the rear hub, the crank and its pedal
      el("path", { d: "M0,-25.6 L-31,-21.4 M0,-14.4 L-31,-16.6", fill: "none", stroke: "#4a4f55", "stroke-width": 0.9 }, g);
      el("circle", { cx: 0, cy: -20, r: 5.6, fill: "none", stroke: INK, "stroke-width": 1.6 }, g);
      el("path", { d: "M0,-20 L4.6,-12.6 M1.6,-12.6 L7.6,-12.6", fill: "none", stroke: INK, "stroke-width": 2, "stroke-linecap": "round" }, g);
    }
    el("path", { d: "M-11,-46 L-12.5,-50 M-18,-51.5 C-14,-53 -9,-53 -6,-51.5 C-9,-49.6 -15,-49.6 -18,-51.5 Z", fill: "#222", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, g);
    el("path", { d: "M24,-44 L22.5,-55 L17,-56.5", fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, g);
    el("circle", { cx: 26.6, cy: -47.5, r: 1.8, fill: "#ffe39a", stroke: INK, "stroke-width": 0.8 }, g);
    el("circle", { cx: 0, cy: -20, r: 3.4, fill: "#3b4247", stroke: INK, "stroke-width": 1 }, g);
    if (o.bell) {
      B.bell = el("path", { d: "M17.2,-57.4 C17.2,-60.6 21.4,-60.6 21.4,-57.4 Z", fill: "#cfd5da", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
      B.rings = Array.from({ length: 4 }, () => el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g0));
    }
    B.extra = (ob, t, sc) => {
      const lv = ob.lie === true ? 1 : Array.isArray(ob.lie) ? clamp(keyAt(ob.lie, t, 0), 0, 1) : 0;
      g.setAttribute("transform", lv > 0 ? `scale(1,${(1 - 0.62 * lv).toFixed(3)}) skewX(${(-24 * lv).toFixed(1)})` : "");
      if (!B.rings) return;
      const bl = ob.bell, ring = Array.isArray(bl) && bl.some((q) => (Array.isArray(q) ? t >= q[0] && t < q[1] : t >= q && t < q + 0.6));
      B.bell.setAttribute("transform", ring ? `rotate(${(Math.sin(t * 60) * 8).toFixed(1)},19.3,-57.4)` : "");
      B.rings.forEach((p, i) => {
        const k = Math.floor(i / 2), sd = i % 2 ? 1 : -1, age = ((t + k * 0.12) % 0.24) / 0.24, r = 4 + 9 * age;
        p.setAttribute("opacity", ring && lv < 0.5 ? (0.9 * (1 - age)).toFixed(3) : 0);
        if (ring) p.setAttribute("d", `M${(19.3 + sd * r * 0.8).toFixed(1)},${(-63 - r * 0.6).toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 ${sd > 0 ? 1 : 0} ${(19.3 + sd * r).toFixed(1)},${(-60 + r * 0.2).toFixed(1)}`);
      });
    };
    return B;
  }
  function drawBike(B, x, y, s, face) {
    B.g.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(face * s).toFixed(3)},${s.toFixed(3)})`);
    const rot = (x / (19 * s)) / D2R * face;
    B.wheels.forEach((wh) => { wh.w.setAttribute("transform", `translate(${wh.cx},-19)`); wh.sp.setAttribute("transform", `rotate(${rot.toFixed(2)})`); });
  }
  const BIKE = { seat: [-12, -51.5], grip: [17.5, -56.5] };

  // ---------------------------------------------------------------- old red tractor, no cab (H2-E005; rig units, faces right)
  // object { type:"tractor", x, y, s?, face?, color?, moves:[{at, dur, to:[x,y], ease?}], run:[[t0,t1]] (engine on: shake +
  // exhaust puffs) }. A driver is an actor with pose "sit_chair" placed at TRACTOR.seat (scaled) and the same moves.
  const TRACTOR = { seat: [-20, -60], wheel: [4, -76] };
  function makeTractor(svg, o) {
    const g = el("g", {}, svg), T = { g, wheels: [], puffs: [] }, red = o.color || "#c8322a";
    el("ellipse", { cx: 6, cy: 0.5, rx: 58, ry: 3.4, fill: "#000", opacity: 0.2 }, g);
    T.body = el("g", {}, g);
    el("path", { d: "M-6,-66 L46,-62 L48,-38 L-2,-36 Z", fill: red, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, T.body);
    el("path", { d: "M44,-60 L50,-58 L51,-40 L46,-38 Z", fill: "#3b3f44", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, T.body);
    el("path", { d: "M-6,-38 L30,-36 L28,-24 L-8,-26 Z", fill: "#5b6166", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, T.body);
    el("path", { d: "M34,-63 L34,-90", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, T.body);
    el("path", { d: "M8,-62 L2,-76", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, T.body);
    el("ellipse", { cx: 2, cy: -77, rx: 6.5, ry: 2, fill: "none", stroke: INK, "stroke-width": 2.2 }, T.body);
    el("path", { d: "M-20,-40 L-20,-56 M-28,-58 L-12,-58", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, T.body);
    el("path", { d: "M-28,-60 C-28,-64 -12,-64 -12,-60 Z", fill: "#3b3f44", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, T.body);
    const wheel = (cx, cy, r) => { const w = el("g", {}, g); el("circle", { r, fill: "#262626", stroke: INK, "stroke-width": 3 }, w); el("circle", { r: r * 0.55, fill: red, stroke: INK, "stroke-width": 2 }, w); const sp = el("g", {}, w); for (let k = 0; k < 4; k++) el("circle", { cx: (r * 0.36 * Math.cos(k * 1.5708)).toFixed(2), cy: (r * 0.36 * Math.sin(k * 1.5708)).toFixed(2), r: r * 0.07, fill: INK }, sp); el("circle", { r: r * 0.16, fill: "#8a9196", stroke: INK, "stroke-width": 1.4 }, w); T.wheels.push({ w, sp, cx, cy, r }); };
    wheel(-18, -30, 30); wheel(36, -16, 16);
    el("path", { d: "M-52,-34 C-50,-64 14,-66 16,-34", fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M-52,-34 C-50,-64 14,-66 16,-34", fill: "none", stroke: red, "stroke-width": 3.4, "stroke-linecap": "round" }, g);
    for (let k = 0; k < 4; k++) T.puffs.push(el("circle", { r: 4, fill: "#5a5a5e", opacity: 0 }, g));
    return T;
  }
  function tractorAt(o, t) {
    // H2-E022: `tow: "<tug id>"` — a towed vehicle (the fighter) follows the tug's tow-bar eye with its own tow point
    if (o.tow && CUR) { const ob = CUR.objs.find((q) => q.o.id === o.tow && q.o !== o); const MT = ob && VEH[ob.o.kind], MF = VEH[o.kind]; if (MT && MT.hitch && MF) { const [tx, ty] = tractorAt(ob.o, t), sT = ob.o.s || scaleAt(CUR.plate, ty, M13() ? tx : undefined), hx = tx + (ob.o.face || 1) * MT.hitch[0] * sT, sF = o.s || scaleAt(CUR.plate, ty, M13() ? tx : undefined); return [hx - (o.face || 1) * (MF.towPt || [0, 0])[0] * sF, ty]; } }
    let x = o.x, y = o.y;
    for (const m of o.moves || []) { if (t < m.at) break; const u = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2))); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; }
    if ((o.path || o.legs) && o._v24 && V24) { const p = V24.pathXY(o, t); if (p) { x = p[0]; y = p[1]; } } // motion 24: a 3-D vehicle's `path` (block "motion 24 pass: 3-D vehicles"); motion 30: `legs`
    // H2-E022 rev 2: fly: true | { bob (px, 7), surge (px, 5), rate (1), ph } — an aircraft riding the air: a slow float up and down
    // and a small drift fore and aft (riders follow; pitch comes from VEH.rock)
    if (o.fly) { const F = o.fly === true ? {} : o.fly, r = F.rate ?? 1, ph = F.ph ?? (hash(String(o.id || "f")) % 100) / 16; y += (F.bob ?? 7) * (Math.sin(t * 1.9 * r + ph) * 0.7 + Math.sin(t * 0.83 * r + ph * 2) * 0.5); x += (F.surge ?? 5) * Math.sin(t * 0.61 * r + ph); }
    if (o.flypath && C27 && C27.flyXY) { const p = C27.flyXY(o, t); if (p) { x = p[0]; y = p[1]; } } // H2-E027 v03 opening: flypath keys (block "H2-E027 v03 opening: flight")
    if (o.jump || o.float) y -= car27Lift(o, t); // H2-E027 cars: jump arc / float bob (block "H2-E027 cars")
    if (o.kind && VEH[o.kind] && VEH[o.kind].posAt) return VEH[o.kind].posAt(o, t, x, y); // H2-E032 C: a kind's own path (utility_heli hover / crash)
    return [x, y];
  }

  // ---------------------------------------------------------------- road vehicles (engine pass 2026-10-21; rig units, face right)
  // object { type:"vehicle", kind: "car"|"van"|"pickup"|"recovery"|"lorry"|"livestock"|"plough", x, y (wheels on the ground),
  //   s?, face?, color?, cabColor?, glass? (0..1, default 0.6: riders behind it show through), moves:[{at, dur, to:[x,y], ease?}],
  //   run:[[t0,t1]] (engine on: shake + exhaust), lights:[[t0,t1]], beacon:[[t0,t1]] (flashing orange roof light),
  //   ramp:[[t, 0..1]] (livestock: 1 = rear ramp down on the ground, 0 = shut), blade (plough), z? }
  // Riders: actors with `ride: <vehicle id>` and `seat` (a key of VEH[kind].seats) sit/stand inside, drawn behind the body.
  // the blast-signal code (H2-E008): three short flashes then one long, repeating (rate 1 = a 4.4 s cycle; 2 = twice as fast)
  const codeOn = (t, t0, rate) => { const c = (t - t0) * (rate || 1); if (c < 0) return false; const m = c % 4.4; return m < 0.3 || (m >= 0.6 && m < 0.9) || (m >= 1.2 && m < 1.5) || (m >= 1.8 && m < 3.0); };
  const VEH = {
    car: { L: 250, color: "#5c7fa8", wheels: [[-78, 20], [80, 20]], seats: { driver: [24, -11], passenger: [-26, -11] },
      body: "M-122,-20 L-122,-50 Q-118,-58 -100,-60 L-64,-62 L-40,-88 L44,-88 L72,-62 L112,-58 Q124,-54 124,-40 L124,-20 Z",
      glass: "M-56,-63 L-36,-84 L-4,-84 L-4,-63 Z M2,-63 L2,-84 L40,-84 L64,-63 Z", light: [118, -46], exhaust: [-120, -22] },
    van: { L: 310, color: "#eef0ee", wheels: [[-100, 21], [100, 21]], seats: { driver: [102, -40] },
      body: "M-152,-18 L-152,-142 L84,-142 Q104,-140 116,-120 L140,-80 Q152,-74 154,-60 L154,-18 Z",
      glass: "M88,-132 L104,-130 L132,-84 L88,-84 Z", detail: "M70,-138 L70,-22 M-10,-138 L-10,-22 M-150,-112 L-10,-112",
      // H2-E015 (owner 2026-10-28 "too sparse"): a real panel van — darker lower panel, wheel arches, sliding-door rail, handles,
      // bumpers, mirror, tail light ("shade" = the body colour darkened)
      extra: [["M-152,-48 L154,-48 L154,-18 L-152,-18 Z", "shade"], ["M-129,-18 A29,29 0 0,1 -71,-18 Z M71,-18 A29,29 0 0,1 129,-18 Z", "#1c1e20"],
        ["M48,-76 L62,-76 L62,-71 L48,-71 Z M-30,-76 L-16,-76 L-16,-71 L-30,-71 Z", "#8c9196"], ["M138,-36 L157,-36 L157,-18 L138,-18 Z M-157,-36 L-138,-36 L-138,-18 L-157,-18 Z", "#34373a"],
        ["M94,-100 L112,-105 L114,-91 L97,-88 Z", "#2e3134"], ["M-154,-74 L-147,-74 L-147,-50 L-154,-50 Z", "#c8322a"], ["M-150,-142 L82,-142 L82,-138 L-150,-138 Z", "shade"],
        ["M-10,-48 L-10,-22 M70,-48 L70,-22", "none"]],
      light: [148, -54], exhaust: [-150, -20] },
    pickup: { L: 310, color: "#7a8a6a", wheels: [[-102, 21], [102, 21]], seats: { driver: [44, -37], bed: [-80, -44], bed2: [-122, -44] },
      body: "M-10,-18 L-10,-128 L70,-128 Q84,-126 92,-104 L104,-84 L146,-80 Q156,-76 156,-62 L156,-18 Z M-152,-18 L-152,-74 L-10,-74 L-10,-18 Z",
      glass: "M4,-118 L66,-118 L84,-88 L4,-88 Z", light: [150, -60], exhaust: [-150, -20] },
    recovery: { L: 452, color: "#e8761e", cab: "#e8761e", wheels: [[-150, 26], [-80, 26], [186, 26]], seats: { driver: [178, -76], bed: [-40, -84] },
      body: "M130,-24 L130,-176 L208,-176 Q222,-172 228,-150 L236,-104 Q246,-98 246,-80 L246,-24 Z", bed: "M-206,-24 L-206,-64 L130,-64 L130,-24 Z",
      glass: "M142,-166 L204,-166 L216,-118 L142,-118 Z", boom: "M-150,-64 L-188,-150 L-226,-142 M-226,-142 L-226,-108", drum: [-130, -82, 12],
      light: [240, -70], exhaust: [128, -30], beaconAt: [168, -182] },
    lorry: { L: 600, color: "#d9dcd8", cab: "#3b6fb0", wheels: [[-238, 26], [-180, 26], [246, 26]], seats: { driver: [232, -92] },
      body: "M190,-34 L190,-196 L262,-196 Q280,-192 286,-168 L292,-110 Q300,-102 300,-84 L300,-34 Z", box: "M-300,-40 L-300,-226 L182,-226 L182,-40 Z",
      glass: "M200,-186 L258,-186 L270,-130 L200,-130 Z", chassis: "M-300,-40 L190,-40 L190,-30 L-300,-30 Z", light: [294, -74], exhaust: [186, -36],
      // H2-E020 owner review: the box read as a blank white slab in wide shots — panel seams, top/bottom rails, a cab wind
      // deflector, door, mirror, grille, step, fuel tank and rear lights (no text, no logos)
      detail: "M-240,-214 L-240,-52 M-180,-214 L-180,-52 M-120,-214 L-120,-52 M-60,-214 L-60,-52 M0,-214 L0,-52 M60,-214 L60,-52 M120,-214 L120,-52 M204,-128 L268,-128 L268,-44 M204,-128 L204,-44 M248,-112 L260,-112",
      extra: [["M-300,-226 L182,-226 L182,-214 L-300,-214 Z", "shade"], ["M-300,-52 L182,-52 L182,-40 L-300,-40 Z", "shade"], ["M190,-196 L190,-224 L244,-220 L262,-196 Z", "#2f5a92"],
        ["M286,-160 L298,-162 L300,-132 L288,-130 Z", "#2e3134"], ["M292,-98 L300,-98 L300,-60 L292,-60 Z", "#2e3134"], ["M196,-56 L226,-56 L226,-48 L196,-48 Z", "#3b3f44"],
        ["M24,-30 L120,-30 L120,-10 L24,-10 Z", "#8c9196"], ["M-300,-74 L-292,-74 L-292,-60 L-300,-60 Z", "#c8322a"]] },
    plough: { L: 470, color: "#e8b21e", cab: "#e8b21e", wheels: [[-150, 26], [-80, 26], [186, 26]], seats: { driver: [178, -76], back: [-60, -84], back2: [-120, -84] },
      body: "M130,-24 L130,-176 L208,-176 Q222,-172 228,-150 L236,-104 Q246,-98 246,-80 L246,-24 Z", bed: "M-206,-24 L-206,-70 L130,-70 L130,-24 Z",
      glass: "M142,-166 L204,-166 L216,-118 L142,-118 Z", blade: "M250,-12 C262,-60 268,-110 300,-136 L312,-130 C286,-104 280,-58 272,-6 Z",
      light: [240, -70], exhaust: [128, -30], beaconAt: [168, -182] },
  };
  // H2-E008: "haul" = a two-storey mine haul truck (≈ 7 m tall, wheels taller than a man): tipper body over the rear wheels,
  // canopy over the cab, cab up on the front deck reached by a steep steel ladder from the front bumper (ladder foot at
  // [432, 0], top at [392, -300]); work lights on the cab roof: `flash: [[t0, t1, rate?]]` = the blast code (three short, one
  // long) with a big halo, `lights` = headlamps. Seats: cab (stand at the wheel, seen through the glass), deck (the walkway).
  // "heli" = a small far helicopter (body + spinning rotor), y = its belly, no wheels: move it with `moves`, `run` spins it.
  VEH.haul = { L: 900, color: "#e3b02a", cab: "#e3b02a", wheels: [[-250, 104], [250, 104]], seats: { cab: [306, -274], deck: [210, -302], deck2: [400, -302] }, front: ["deck", "deck2"],
    chassis: "M-420,-118 L420,-118 L420,-160 L-420,-160 Z",
    box: "M-450,-178 L-470,-408 L360,-440 L380,-470 L190,-462 L196,-178 Z",
    body: "M150,-60 L150,-300 L430,-300 L444,-160 L440,-60 Z M246,-300 L246,-404 L356,-404 L376,-300 Z",
    glass: "M262,-388 L344,-388 L360,-318 L262,-318 Z",
    detail: "M168,-260 L428,-260 M300,-240 L300,-80 M330,-240 L330,-80 M360,-240 L360,-80 M390,-240 L390,-80",
    rail: "M150,-300 L150,-340 L246,-340 M376,-340 L430,-340 L430,-300 M150,-322 L246,-322 M376,-322 L430,-322",
    boxRibs: "M-420,-196 L-436,-392 M-300,-196 L-310,-398 M-180,-196 L-186,-404 M-60,-196 L-62,-410 M60,-196 L60,-416 M-450,-186 L196,-186 M-466,-392 L190,-430",
    ladder: [[432, 0], [392, -300]], roofLights: [[270, -410], [334, -410]], light: [438, -200], exhaust: [200, -470] };
  VEH.heli = { L: 160, color: "#3b4652", wheels: [], seats: {}, body: "M-20,-8 C-30,-8 -34,-24 -24,-34 L40,-36 C58,-34 64,-22 58,-12 C52,-6 40,-6 30,-8 Z M-24,-28 L-80,-24 L-84,-36 L-74,-36 L-66,-30 L-24,-34 Z",
    glass: "M34,-32 C48,-32 56,-26 56,-16 L36,-16 Z", detail: "M-10,-6 L-14,0 M30,-6 L34,0 M-20,0 L44,0", rotor: [10, -40, 70], light: [58, -16], exhaust: [-24, -30] };
  VEH.livestock = { ...VEH.lorry, detail: undefined, extra: undefined, color: "#b9bdb8", cab: "#7a1f1f", slats: true, rampHinge: [-300, -40], rampLen: 176, seats: { driver: [232, -92] } }; // keeps its earlier look (the lorry's H2-E020 details are not its)
  // H2-E007: "ambulance" = a white box ambulance (cab right), a red side band (matches the painted Kiln Lane fleet), two blue roof beacons (`beacon` ranges
  // flash them blue), rear doors at the back (left): `rear: [[t, 0..1]]` (0 = shut, 1 = wide open: a dark empty body + the leaf).
  VEH.ambulance = { L: 320, color: "#f4f4f0", wheels: [[-100, 21], [96, 21]], seats: { driver: [104, -46], back: [-96, -40] },
    body: "M-160,-18 L-160,-170 L70,-170 L70,-18 Z M70,-18 L70,-130 Q92,-128 104,-110 L132,-76 Q150,-70 152,-56 L152,-18 Z",
    glass: "M78,-122 L98,-120 L124,-80 L78,-80 Z", detail: "M-40,-166 L-40,-24 M-128,-166 L-128,-24",
    bands: [["M-158,-74 L145,-74 L150,-56 L-158,-56 Z", "#c8322a"]],
    beacons: [[-142, -170], [52, -170]], rearDoor: true, light: [148, -46], exhaust: [-158, -20] };
  // H2-E012 (police officer): "police_car" = a white patrol car with a plain blue side band and a blue roof light bar (`beacon`
  // flashes it); "riot_van" = the white police van of the Wend Bridge roadblock (the ambulance body, plain blue band, blue roof
  // beacons, rear doors `rear: [[t, 0..1]]`). No lettering (look rule).
  // H2-E015 (bodyguard): "armoured" = the ambassador's black armoured SUV (tall boxy body, dark tinted glass); seats driver,
  // passenger, back, back2. White crew vans = kind "van"; Larkspur's green delivery vans = kind "van" + color "#2f7d4a".
  // H2-E015 (owner 2026-10-28: "too sparse"): the ambassador's black armoured luxury SUV — gloss shoulder band, chrome window
  // line, roof rails, door seams + handles, mirror, side step, wheel arches, headlight, grille edge, tail light. `door: [[t, 0..1]]`
  // swings the DRIVER's door (hinged at the A-pillar) toward the camera and shows the empty cab behind it (seat + wheel).
  VEH.armoured = { L: 284, color: "#16181b", wheels: [[-86, 23], [90, 23]], seats: { driver: [34, -44], passenger: [6, -44], back: [-46, -44], back2: [-76, -44] },
    body: "M-140,-22 L-141,-98 Q-140,-114 -128,-116.2 L34,-116.2 Q46,-116 52,-108.4 L76,-81 L128,-74 Q139,-71.5 141,-60 L142,-22 Z",
    glass: "M-126,-86 L-126,-105 Q-125,-109.5 -118,-109.5 L-92,-109.5 L-92,-86 Z M-86,-86 L-86,-109.5 L-12,-109.5 L-12,-86 Z M-6,-86 L-6,-109.5 L32,-109.5 Q42,-109.5 48,-102.8 L67,-86 Z",
    detail: "M-89,-111.8 L-89,-28 M-9,-111.8 L-9,-28 M76,-83.8 L77,-30",
    extra: [["M-115,-22 A29,29 0 0,1 -57,-22 Z M61,-22 A29,29 0 0,1 119,-22 Z", "#0b0c0d"], ["M-139,-82.6 L80,-82.6 L84,-78.2 L-139,-78.2 Z", "#2b3036"],
      ["M-128,-86 L72,-86 L75,-83.2 L-128,-83.2 Z", "#b7bec5"], ["M-114,-121.8 L36,-121.8 L36,-118.5 L-114,-118.5 Z M-104,-118.5 L-100,-118.5 L-100,-116.2 L-104,-116.2 Z M22,-118.5 L26,-118.5 L26,-116.2 L22,-116.2 Z", "#8c949c"],
      ["M-36,-74.8 L-22,-74.8 L-22,-70.9 L-36,-70.9 Z M46,-74.8 L60,-74.8 L60,-70.9 L46,-70.9 Z", "#b7bec5"], ["M-100,-29 L104,-29 L104,-23 L-100,-23 Z", "#2b2f34"],
      ["M66,-92.7 L82,-98.3 L85,-86 L69,-82.6 Z", "#16181b"], ["M127,-71.4 L141,-67 L141,-60.2 L130,-61.4 Z", "#e9eef2"], ["M139,-58 L142,-58 L142,-37.8 L139,-37.8 Z", "#b7bec5"],
      ["M-142,-92.7 L-136,-92.7 L-136,-68.1 L-142,-68.1 Z", "#b0221c"], ["M128,-37.8 L146,-37.8 L146,-22 L128,-22 Z M-145,-37.8 L-128,-37.8 L-128,-22 L-145,-22 Z", "#26292d"]],
    seatPose: { back: "sit_chair", back2: "sit_chair" },
    glassFill: "#20262c", glassAlpha: 0.9, light: [136, -61], exhaust: [-139, -22],
    doorShape: [[-9, -112], [32, -112], [44, -110], [50, -104], [67, -86], [73, -80], [77, -30], [-9, -30]],
    doorWin: [[-5, -108.5], [31, -108.5], [45, -102], [62, -87.5], [-5, -87.5]],
    make(V) {
      V.cab = el("g", { opacity: 0 }, V.body);
      el("path", { d: "M-9,-112 L32,-112 Q44,-112 50,-104 L72,-82 L77,-30 L-9,-30 Z", fill: "#0c0e10", stroke: INK, "stroke-width": 2 }, V.cab);
      el("path", { d: "M-2,-47.9 L2,-97.2 Q3,-103.9 10,-103.9 L17,-103.9 Q22,-102.8 21,-96.1 L19,-47.9 Z M4,-107.3 L18,-107.3 Q21,-107.3 21,-103.9 L4,-103.9 Z", fill: "#3a2c22", stroke: "#000", "stroke-width": 1.2 }, V.cab);
      el("path", { d: "M-2,-50.2 L44,-50.2 L46,-41.2 L-4,-41.2 Z", fill: "#4a382b", stroke: "#000", "stroke-width": 1.2 }, V.cab);
      el("ellipse", { cx: 54, cy: -74.8, rx: 3.8, ry: 13.4, fill: "none", stroke: "#6b7076", "stroke-width": 2.6 }, V.cab);
      el("path", { d: "M54,-74.8 L68,-65.8 M60,-86 L76,-81.5", stroke: "#2b2f34", "stroke-width": 3, fill: "none" }, V.cab);
      V.leaf = el("path", { fill: "#2a3037", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round", opacity: 0 }, V.body);
      V.leafWin = el("path", { fill: "#20262c", "fill-opacity": 0.92, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, V.body);
      V.leafLine = el("path", { fill: "none", stroke: "#b7bec5", "stroke-width": 2.2, opacity: 0 }, V.body);
      V.leafEdge = el("path", { fill: "none", stroke: "#3d434a", "stroke-width": 5, "stroke-linecap": "butt", opacity: 0 }, V.body);
    },
    draw(V, o, t) {
      const v = clamp(keyAt(o.door, t, 0), 0, 1), on = v > 0.01;
      [V.cab, V.leaf, V.leafWin, V.leafLine, V.leafEdge].forEach((e) => e.setAttribute("opacity", on ? 1 : 0));
      if (!on) return;
      const th = v * 50 * D2R, k = Math.sin(th), hx = 77, W = 86;
      const pr = ([px, py]) => { const d = (hx - px) / W; return [hx - (hx - px) * Math.cos(th), py * (1 + 0.3 * k * d) + 16 * k * d]; };
      const poly = (pts) => "M" + pts.map((p) => pr(p).map((c) => c.toFixed(1)).join(",")).join(" L") + " Z";
      V.leaf.setAttribute("d", poly(V.M.doorShape)); V.leafWin.setAttribute("d", poly(V.M.doorWin));
      const e0 = pr([-9, -112]), e1 = pr([-9, -30]); V.leafEdge.setAttribute("d", `M${(e0[0] - 2.5).toFixed(1)},${e0[1].toFixed(1)} L${(e1[0] - 2.5).toFixed(1)},${e1[1].toFixed(1)}`);
      const a = pr([-6, -84]), b = pr([72, -84]); V.leafLine.setAttribute("d", `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)}`);
    } };
  VEH.police_car = { ...VEH.car, color: "#f2f2ee", bands: [["M-122,-44 L124,-44 L124,-34 L-122,-34 Z", "#2a4fa0"]], beacons: [[-14, -88], [14, -88]] };
  VEH.riot_van = { ...VEH.ambulance, bands: [["M-158,-74 L145,-74 L150,-56 L-158,-56 Z", "#2a4fa0"]] };
  // H2-E009 (pilot, airport, 2026-10-22). Rig units: a person = 100 tall, nose / cab to the right, wheels on y = 0.
  // "jet" = a white short-haul twin jet (≈ 35 m: 1960 × 670 units — give it a small `s` in wide shots, the plate's ground
  //   line at its wheels sizes it otherwise): coloured tail fin (`tail`, default navy), engines under the wings, two doors.
  //   Fields: `shade: [[t, 0..1]]` the sun shade on the cockpit side window (1 = pulled across / closed, 0 = open: the dark glass
  //   shows), `slides: [[t0,t1]]` the grey evacuation slides hanging from both doors to the ground, `door: [[t, 0..1]]` front door
  //   open (a dark opening), `run: [[t0,t1]]` engines turning (heat haze puffs behind the engines, a red beacon flashing top and
  //   bottom, a slight shake), `lights` (landing light), `gear: false` (wheels up: a jet in the sky), `tilt: [[t, deg]]` pitch
  //   (− = nose up for the take-off rotation; turns about the main wheels).
  // "bus" = a white airline crew minibus (≈ 7.6 m: 420 × 166 units) with side windows (riders show through), a square roof
  //   hatch (`hatch: [[t, 0..1]]` lid opening), a coloured side band (`band`, default airline blue; the hotel shuttle = another
  //   colour), `tilt` (rocking / tipping about a wheel: + = the rear lifts, − = the front lifts), `door: [[t, 0..1]]` the front
  //   side door open. Seats: driver, front (beside the driver), s1..s4 (seated rows), a1 / a2 (standing in the aisle), hatch
  //   (standing in the roof hatch: chest up above the roof), roof / roof2 (standing ON the roof, drawn in front).
  // "forklift" = a yellow warehouse forklift (200 × 205 units): `lift: [[t, 0..1]]` raises the forks, `load: true | [[t0,t1]]`
  //   a pallet of shrink-wrapped water on the forks, `beacon` = the amber light flashing (reversing: it beeps — add the sound),
  //   seat driver (seen through the open frame).
  // "stairs" = an airport airstairs truck: a small cab with a long stair rising to the rear, top platform ≈ the jet's door sill.
  // Every vehicle: `hazard: [[t0,t1]]` = the indicator lamps front and back flash orange (a car alarm), `tilt`, `pivot` override.
  VEH.jet = { L: 1960, color: "#f4f4f0", wheels: [[790, 30], [-120, 34], [-46, 34]], seats: { cockpit: [905, -214] },
    body: "M940,-150 C985,-160 1000,-215 985,-245 C962,-298 900,-328 820,-330 L-640,-330 C-760,-330 -900,-302 -975,-272 L-982,-250 C-900,-204 -760,-152 -640,-132 L-450,-120 L820,-120 C880,-122 920,-135 940,-150 Z",
    glass: "M902,-302 L956,-284 L974,-254 L916,-262 Z M858,-306 L894,-302 L910,-262 L858,-265 Z",
    glassFill: "#2e3a46", glassAlpha: 0.95,
    // rev 2 (owner 2026-10-31 "too simple"): the near wing and tailplane seen from a little above (swept down-back), a big
    // turbofan under the wing with its inlet lip and fan, pylon, wing-root fairing; livery + belly + lights in make()
    extra: [["M-610,-330 L-830,-668 L-948,-668 L-905,-296 Z", "tail"], ["M-736,-286 L-930,-226 L-982,-226 L-874,-292 Z", "#e6e7e3"],
      ["M380,-150 L-250,-22 L-398,-22 L-246,-138 Z", "#e6e7e3"], ["M-372,-22 L-430,-96 L-404,-96 L-346,-22 Z", "tail"],
      ["M110,-150 L250,-150 L230,-118 L120,-118 Z", "#c9ccc9"],
      ["M40,-122 L300,-124 C330,-122 344,-104 344,-82 C344,-58 330,-40 300,-38 L40,-40 C20,-44 10,-60 10,-80 C10,-102 20,-118 40,-122 Z", "#d9dcdf"],
      ["M334,-118 C350,-108 352,-52 334,-44 C326,-64 326,-98 334,-118 Z", "#2b2f33"], ["M10,-96 L-34,-86 L-34,-74 L10,-64 Z", "#9aa1a7"]],
    windowsDark: (() => { let d = ""; for (let x = -560; x <= 740; x += 44) { if (x > 700 || (x > -540 && x < -500)) continue; d += `M${x},-282 L${x + 16},-282 Q${x + 20},-282 ${x + 20},-276 L${x + 20},-258 Q${x + 20},-252 ${x + 16},-252 L${x},-252 Q${x - 4},-252 ${x - 4},-258 L${x - 4},-276 Q${x - 4},-282 ${x},-282 Z `; } return d; })(),
    detail: "M752,-300 L816,-300 L816,-152 L752,-152 Z M-588,-300 L-528,-300 L-528,-148 L-588,-148 Z M-640,-132 L-640,-330",
    legs: "M790,-120 L790,-30 M-83,-120 L-83,-34 M-120,-34 L-46,-34", shadeWin: [858, -306, 910, -262], doorRect: [752, -300, 816, -152],
    slides: ["M752,-152 L816,-152 L900,0 L660,0 Z", "M-588,-148 L-528,-148 L-450,0 L-690,0 Z"], beaconsRed: [[-150, -334], [-150, -118]],
    light: [960, -158], exhaust: [-4, -80], exhaustBack: true, pivot: [-83, 0], vib: 0.25, rock: (o, t) => (CUR && VEH.fighter ? VEH.fighter.rock(o, t) : 0) };
  VEH.bus = { L: 420, color: "#f4f4f0", wheels: [[-130, 22], [125, 22]],
    seats: { driver: [150, -58], front: [118, -58], s1: [60, -56], s2: [0, -56], s3: [-60, -56], s4: [-120, -56], a1: [20, -24], a2: [-80, -24], hatch: [0, -110], roof: [0, -162], roof2: [-90, -160] }, front: ["roof", "roof2"],
    body: "M-205,-20 L-205,-158 L120,-158 Q150,-156 168,-130 L196,-86 Q208,-80 208,-62 L208,-20 Z",
    glass: "M128,-148 Q148,-146 162,-124 L186,-88 L128,-88 Z M-192,-146 L-130,-146 L-130,-96 L-192,-96 Z M-120,-146 L-58,-146 L-58,-96 L-120,-96 Z M-48,-146 L14,-146 L14,-96 L-48,-96 Z M24,-146 L86,-146 L86,-96 L24,-96 Z",
    bands: [["M-205,-80 L203,-80 L208,-64 L-205,-64 Z", "band"]], bandColor: "#2c5aa0",
    detail: "M92,-146 L92,-24 M120,-146 L120,-24", hatchAt: [-30, 30, -158], doorRect: [92, -146, 120, -24],
    light: [204, -50], exhaust: [-205, -24] };
  VEH.forklift = { L: 210, color: "#f2b81e", wheels: [[-58, 18], [44, 22]], seats: { driver: [-14, -50] },
    body: "M-98,-16 L-98,-82 Q-98,-94 -84,-94 L-44,-94 L-34,-62 L60,-62 L60,-16 Z",
    glass: "M-30,-60 L-29,-61 L-28,-60 Z", glassAlpha: 0,
    extra: [["M62,-206 L78,-206 L78,-8 L62,-8 Z", "#3b3f44"]],
    frame: "M-42,-94 L-42,-158 L44,-158 L58,-64 M-42,-158 L-60,-158",
    forks: "M78,-16 L156,-16 L156,-8 L78,-8 Z M78,-60 L84,-60 L84,-8 L78,-8 Z", beaconAt: [-28, -164],
    light: [60, -56], exhaust: [-98, -20] };
  VEH.stairs = { L: 400, color: "#f4f4f0", wheels: [[-120, 20], [118, 20]], seats: { driver: [148, -52] },
    body: "M-180,-20 L-180,-40 L120,-40 L120,-112 L170,-112 Q184,-108 188,-90 L194,-40 L194,-20 Z",
    glass: "M128,-104 L168,-104 Q178,-100 180,-86 L184,-66 L128,-66 Z",
    extra: [["M110,-40 L-150,-214 L-196,-214 L-196,-200 L-152,-200 L100,-30 Z", "#c9ccc9"]],
    detail: "M-196,-214 L-196,-270 L-150,-270 L-150,-214 M-150,-270 L104,-96 M-196,-242 L-150,-242",
    steps: [[110, -40], [-150, -214], 12], light: [190, -50], exhaust: [-180, -24] };
  // ---------------------------------------------------------------- H2-E013 (bus driver, Greystone High, 2026-10-24)
  // "school_bus" = THE hero vehicle: a big yellow conventional ("Type C") school bus in side view, 700 × 185 rig units (a person
  //   = 100: ≈ 12 m long, 3.2 m to the roof): engine hood at the front, black bumpers, two black rub rails, a long row of side
  //   windows, the windscreen corner, a folding front door, a rear emergency door, a roof hatch, big round crossview mirrors on
  //   stalks at the hood's front corners + side mirrors by the windscreen. Fields: door: [[t, 0..1]] (the two glass leaves fold
  //   open: a dark stairwell), door_glass: false (the door's glass smashed out: jagged empty frames), rear: [[t, 0..1]] (the
  //   rear door swings open: a dark doorway), hatch: [[t, 0..1]] (the roof-hatch lid lifts), mirrors: false (every stalk bare —
  //   "unbolted, not smashed": the bracket arms stay), sag: [[t, 0..1]] (tyres let down: the body sinks 10 units, the tyres
  //   flatten), rims: true | [[t0, t1]] (tyres shredded to the rims, rags of rubber; sparks: true = sparks at the rims while it
  //   moves), stacked: true (the back windows packed with sacks to the roof), lights (headlights + a lit cabin), hazard, run,
  //   moves (reversing = against `face`), tilt + pivot, color. Seats: driver (at the wheel behind the windscreen), front, s1..s8
  //   (seated along the windows, front → back), a1..a3 (standing in the aisle), rear (in the rear doorway), step (on the door
  //   steps), hatch (standing up through the hatch, chest above the roof), hatch_kneel (kneeling at the open hatch, half out of
  //   it, forearms on the roof), roof / roof2 (standing on the roof), roof_kneel (kneeling on the roof by the hatch).
  // "tow_truck" = Dutch's heavy wrecker (≈ 8.5 m: 490 × 172 units to the cab roof): a dark red cab (`color`, default #8e2a22), red
  //   lockers, a steel boom crane on the back with a cable and hook — crane: [[t, 0..1]] (0 = boom stowed low along the bed,
  //   1 = raised high: tip ≈ 345 units up), beacon (the two amber roof lights flash), run, lights, moves, tilt, sink: [[t, 0..1]]
  //   (any vehicle: sinks to its axles in soft ground — everything below the ground line is cut away). Seats: driver, cab_roof
  //   (standing on the cab roof, drawn in front).
  const busDisc = (g, cx, cy, rx, ry, depth) => {
    // a round convex mirror seen 3/4: the dark housing peeking on the back side (depth), the black rubber rim, the silvery face
    el("ellipse", { cx: (cx - depth).toFixed(1), cy, rx: (rx * 1.02).toFixed(1), ry: (ry * 1.02).toFixed(1), fill: "#2b2f33", stroke: INK, "stroke-width": 2.2 }, g);
    el("ellipse", { cx, cy, rx, ry, fill: "#1c1e21", stroke: INK, "stroke-width": 2.2 }, g);
    el("ellipse", { cx, cy, rx: (rx * 0.82).toFixed(1), ry: (ry * 0.82).toFixed(1), fill: "#c4d0d7" }, g);
    el("ellipse", { cx: (cx + rx * 0.1).toFixed(1), cy: (cy - ry * 0.1).toFixed(1), rx: (rx * 0.6).toFixed(1), ry: (ry * 0.6).toFixed(1), fill: "#e6edf1" }, g);
    el("path", { d: `M${(cx - rx * 0.62).toFixed(1)},${(cy - ry * 0.18).toFixed(1)} Q${(cx - rx * 0.56).toFixed(1)},${(cy - ry * 0.56).toFixed(1)} ${(cx - rx * 0.16).toFixed(1)},${(cy - ry * 0.64).toFixed(1)}`, fill: "none", stroke: "#ffffff", "stroke-width": Math.max(1.2, ry * 0.1).toFixed(1), "stroke-linecap": "round" }, g);
  };
  const stalk = (g, d, w) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": (w || 3.6) + 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: "#2b2f33", "stroke-width": w || 3.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); };
  const SB_WIN = Array.from({ length: 9 }, (_, k) => -308 + k * 54); // left edges of the 9 side windows (44 wide), y −160 … −104
  VEH.school_bus = { L: 700, color: "#f2b51c", wheels: [[282, 28], [-170, 28]],
    seats: { driver: [236, -72], front: [146, -72], s1: [92, -72], s2: [38, -72], s3: [-16, -72], s4: [-70, -72], s5: [-124, -72], s6: [-178, -72], s7: [-232, -72], s8: [-286, -72],
      a1: [70, -58], a2: [-46, -58], a3: [-152, -58], rear: [-330, -48], step: [204, -40], hatch: [-17, -137], hatch_kneel: [-17, -160], roof: [-90, -185], roof2: [-210, -185], roof_kneel: [40, -185] },
    front: ["rear", "step", "roof", "roof2", "roof_kneel"], seatPose: { roof_kneel: "kneel", hatch_kneel: "hatch_lean" },
    // the door opening is a hole in the body (the leaves are drawn over it); the windows, the windscreen corner and the rear
    // door's window are glass holes (riders behind the body show through them)
    body: "M-346,-30 L-346,-171 Q-346,-185 -332,-185 L236,-185 Q250,-185 250,-171 L250,-104 L330,-100 Q346,-98 347,-84 L347,-36 L316,-30 A34,34 0 0,0 248,-30 L-136,-30 A34,34 0 0,0 -204,-30 Z M184,-168 L222,-168 L222,-34 L184,-34 Z",
    glass: SB_WIN.map((x) => `M${x + 4},-160 L${x + 40},-160 Q${x + 44},-160 ${x + 44},-156 L${x + 44},-108 Q${x + 44},-104 ${x + 40},-104 L${x + 4},-104 Q${x},-104 ${x},-108 L${x},-156 Q${x},-160 ${x + 4},-160 Z`).join(" ") + " M228,-170 L244,-170 Q248,-170 248,-166 L248,-112 L228,-112 Z M-338,-162 L-322,-162 L-322,-120 L-338,-120 Z",
    hatchAt: [-40, 6, -185], light: [343, -74], exhaust: [-344, -26], vib: 0.7,
    make(V, o, P) {
      const B = V.body, col = o.color || this.color, dk = shadeHex(col, 0.62);
      el("path", { d: "M-42,-186 L8,-186", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, B); // the hatch frame on the roof
      // rub rails (black, broken by the door), the hood crease, the grille, the bumpers, the rear emergency door's outline
      el("path", { d: "M-346,-99 L184,-99 M222,-99 L250,-99 M-346,-63 L184,-63 M222,-63 L250,-63", fill: "none", stroke: "#141414", "stroke-width": 6.4 }, B);
      el("path", { d: "M-344,-100.8 L182,-100.8 M-344,-64.8 L182,-64.8", fill: "none", stroke: "#55585c", "stroke-width": 1 }, B);
      el("path", { d: "M254,-100.4 L330,-96.6 M262,-52 C270,-74 304,-76 314,-50", fill: "none", stroke: shadeHex(col, 0.74), "stroke-width": 2 }, B);
      P("M341,-90 L347,-90 L347,-46 L341,-46 Z", "#2b2b2b", 1.4);
      P("M334,-47 L356,-47 Q361,-47 361,-42 L361,-33 Q361,-28 356,-28 L334,-28 Z", "#1c1e21", 2);
      P("M-344,-49 L-358,-49 Q-362,-49 -362,-45 L-362,-34 Q-362,-30 -358,-30 L-344,-30 Z", "#1c1e21", 2);
      el("path", { d: "M-343,-171 L-315,-171 L-315,-36 L-343,-36", fill: "none", stroke: dk, "stroke-width": 2.2 }, B);
      // rear emergency door: a dark doorway + the leaf swinging out (rear: [[t, 0..1]])
      V.sbRearIn = el("path", { d: "M-344,-171 L-315,-171 L-315,-35 L-344,-35 Z", fill: "#23272b", opacity: 0 }, B);
      V.sbRearLeaf = el("path", { fill: col, stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round", opacity: 0 }, B);
      V.sbRearWin = el("path", { fill: "#2e3a46", stroke: INK, "stroke-width": 1.4, opacity: 0 }, B);
      // the folding front door: a dark stairwell behind two black-framed glass leaves
      V.sbDoorIn = el("g", { opacity: 0 }, B);
      el("path", { d: "M184,-168 L222,-168 L222,-34 L184,-34 Z", fill: "#23272b" }, V.sbDoorIn);
      el("path", { d: "M186,-50 L220,-50 M186,-68 L216,-68 M186,-86 L212,-86", fill: "none", stroke: "#5a6066", "stroke-width": 2.4 }, V.sbDoorIn);
      const broken = o.door_glass === false;
      V.leaves = [0, 1].map(() => ({ gl: el("path", { fill: "#9fc3d2", "fill-opacity": broken ? 0 : 0.42 }, B), sh: broken ? el("path", { fill: "#cfe3ea", "fill-opacity": 0.85, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, B) : null, fr: el("path", { fill: "none", stroke: "#1c1e21", "stroke-width": 3.4, "stroke-linejoin": "round" }, B) }));
      // the back windows packed with sacks to the roof
      if (o.stacked) for (const x of SB_WIN.slice(0, 2)) for (const [dx, dy, rx, ry] of [[12, -122, 12, 10], [32, -126, 11, 13], [22, -148, 13, 10], [8, -152, 8, 7], [36, -150, 8, 9]]) el("ellipse", { cx: x + dx, cy: dy, rx, ry, fill: "#d8c48e", stroke: INK, "stroke-width": 1.6 }, B);
      // mirrors: the far-side crossview + side mirror first (behind), then the near ones. mirrors: false = bare stalks
      const bare = o.mirrors === false, plate = (x, y) => el("circle", { cx: x, cy: y, r: 2.6, fill: "#3a3f44", stroke: INK, "stroke-width": 1.2 }, B);
      stalk(B, "M314,-98 L332,-114 L346,-124"); stalk(B, "M250,-158 L258,-160");
      if (bare) { plate(346, -124); plate(258, -160); }
      else { busDisc(B, 352, -134, 10.6, 12.6, 3.2); P("M256,-176 L264,-176 Q266,-176 266,-174 L266,-146 Q266,-144 264,-144 L256,-144 Z", "#1c1e21", 2); }
      stalk(B, "M326,-97 L346,-110 L362,-118"); stalk(B, "M250,-150 L264,-150");
      if (bare) { plate(362, -118); plate(264, -150); }
      else {
        busDisc(B, 370, -127, 11.4, 13.4, 3.6);
        P("M262,-170 L272,-170 Q274,-170 274,-167 L274,-135 Q274,-132 272,-132 L262,-132 Q260,-132 260,-135 L260,-167 Q260,-170 262,-170 Z", "#1c1e21", 2);
        el("path", { d: "M263.4,-167 L270.6,-167 L270.6,-135 L263.4,-135 Z", fill: "#c4d0d7" }, B);
        el("path", { d: "M264.6,-150 L269,-160", stroke: "#ffffff", "stroke-width": 1.2, "stroke-linecap": "round" }, B);
      }
    },
    makeTop(V) {
      // shredded tyres: the rims (a steel disc on the ground with rags of rubber) replace the wheels while `rims` is on
      V.rims = this.wheels.map(([cx, r]) => { const G = el("g", { opacity: 0 }, V.inner); const rr = r * 0.62;
        el("path", { d: `M${-rr - 3},0 C${-rr - 6},-4 ${-rr - 4},-9 ${-rr},-8 M${rr},-6 C${rr + 5},-8 ${rr + 7},-3 ${rr + 4},1 M${-rr * 0.4},${rr * 0.55} C${-rr * 0.6},${rr + 3} ${rr * 0.2},${rr + 4} ${rr * 0.5},${rr * 0.8}`, fill: "none", stroke: "#1c1c1c", "stroke-width": 3.2, "stroke-linecap": "round" }, G);
        el("circle", { r: rr, fill: "#9aa1a7", stroke: INK, "stroke-width": 2.5 }, G); el("circle", { r: rr * 0.42, fill: "#6e767c", stroke: INK, "stroke-width": 1.4 }, G);
        for (let k = 0; k < 5; k++) el("circle", { cx: (rr * 0.62 * Math.cos(k * 1.2566)).toFixed(1), cy: (rr * 0.62 * Math.sin(k * 1.2566)).toFixed(1), r: 1.4, fill: INK }, G);
        return { G, cx, rr }; });
      V.sparkP = Array.from({ length: 10 }, () => el("path", { stroke: "#ffd25a", "stroke-width": 1.8, "stroke-linecap": "round", opacity: 0 }, V.inner));
    },
    drop(o, t) { return o.rims === true || inRanges(o.rims, t) ? 11 : 10 * clamp(keyAt(o.sag, t, 0), 0, 1); },
    seatDy(o, t) { return this.drop(o, t); },
    draw(V, o, t, k) {
      const rimOn = o.rims === true || inRanges(o.rims, t), sg = clamp(keyAt(o.sag, t, 0), 0, 1), drop = this.drop(o, t);
      V.body.setAttribute("transform", `translate(0,${(k.vib + drop).toFixed(2)})`);
      // tyres let down: flattened and bulging, the bottom stays on the ground
      V.wheels.forEach((wh) => { const q = 1 - 0.2 * sg; wh.w.setAttribute("opacity", rimOn ? 0 : 1); if (sg > 0.001) wh.w.setAttribute("transform", `translate(${wh.cx},${(-wh.r * q).toFixed(2)}) scale(${(1 + 0.1 * sg).toFixed(3)},${q.toFixed(3)})`); });
      V.rims.forEach((R) => { R.G.setAttribute("opacity", rimOn ? 1 : 0); R.G.setAttribute("transform", `translate(${R.cx},${(-R.rr).toFixed(1)}) rotate(${(((k.x - o.x) / (R.rr * k.s)) / D2R * k.f).toFixed(1)})`); });
      const moving = Math.abs(tractorAt(o, t)[0] - tractorAt(o, t - 0.06)[0]) > 0.5, sp = rimOn && o.sparks && moving;
      V.sparkP.forEach((p, i) => { if (!sp) { p.setAttribute("opacity", 0); return; } const R = V.rims[i % V.rims.length], u = (t * 3.1 + i * 0.37) % 1, a = (200 + (i * 37) % 50) * D2R, x0 = R.cx - 4, d0 = 4 + u * 40;
        p.setAttribute("d", `M${(x0 + Math.cos(a) * d0).toFixed(1)},${(Math.sin(a) * d0 * 0.4 - 1).toFixed(1)} l${(Math.cos(a) * 8).toFixed(1)},${(Math.sin(a) * 3).toFixed(1)}`); p.setAttribute("opacity", (1 - u).toFixed(2)); });
      // the folding door: the two leaves fold toward the jambs; the stairwell behind
      const dv = clamp(keyAt(o.door, t, 0), 0, 1), w = 19 * (1 - 0.84 * dv), f = (v) => v.toFixed(1);
      V.sbDoorIn.setAttribute("opacity", dv > 0.02 ? 1 : 0);
      [[184, 184 + w], [222 - w, 222]].forEach(([a, b], i) => {
        const L = V.leaves[i];
        L.fr.setAttribute("d", `M${f(a)},-167 L${f(b)},-167 L${f(b)},-35 L${f(a)},-35 Z M${f(a)},-95 L${f(b)},-95`);
        L.gl.setAttribute("d", `M${f(a + 1.6)},-165 L${f(b - 1.6)},-165 L${f(b - 1.6)},-97 L${f(a + 1.6)},-97 Z M${f(a + 1.6)},-93 L${f(b - 1.6)},-93 L${f(b - 1.6)},-37 L${f(a + 1.6)},-37 Z`);
        if (L.sh) { const ww = b - a; L.sh.setAttribute("d", ww < 4 ? "" : `M${f(a + 1.6)},-165 L${f(a + 1.6 + ww * 0.5)},-165 L${f(a + 1.6)},-150 Z M${f(b - 1.6)},-97 L${f(b - 1.6)},-112 L${f(b - 1.6 - ww * 0.4)},-97 Z M${f(a + 1.6)},-93 L${f(a + 1.6 + ww * 0.35)},-93 L${f(a + 1.6)},-84 Z M${f(b - 1.6)},-37 L${f(b - 1.6 - ww * 0.55)},-37 L${f(b - 1.6)},-46 Z`); }
      });
      // rear emergency door
      const rv = clamp(keyAt(o.rear, t, 0), 0, 1), rw = 30 * rv, on = rv > 0.02;
      [V.sbRearIn, V.sbRearLeaf, V.sbRearWin].forEach((e) => e.setAttribute("opacity", on ? 1 : 0));
      if (on) { V.sbRearLeaf.setAttribute("d", `M-346,-172 L${f(-346 - rw)},${f(-168 + 4 * rv)} L${f(-346 - rw)},${f(-38 - 4 * rv)} L-346,-34 Z`); V.sbRearWin.setAttribute("d", `M${f(-346 - rw * 0.2)},-160 L${f(-346 - rw * 0.85)},${f(-158 + 3 * rv)} L${f(-346 - rw * 0.85)},-122 L${f(-346 - rw * 0.2)},-121 Z`); }
      // a lit cabin: the windows glow warm
      const lit = inRanges(o.lights, t);
      V.glass.setAttribute("fill", lit ? "#ffe3a0" : "#8fb3c4"); V.glass.setAttribute("fill-opacity", lit ? 0.5 : o.glass ?? 0.35);
    },
  };
  // Dutch's tow truck: the boom pivots on the turret at TT.pivot; 0 = stowed back along the bed, 1 = raised high
  const TT = { pivot: [8, -120], len: 250, a0: 174, a1: 116, cable: [26, 96] };
  VEH.tow_truck = { L: 490, color: "#8e2a22", wheels: [[196, 27], [-112, 27], [-170, 27]],
    seats: { driver: [106, -77], cab_roof: [108, -172] }, front: ["cab_roof"],
    chassis: "M-238,-58 L64,-58 L64,-36 L-238,-36 Z",
    box: "M-150,-98 L56,-98 L56,-58 L-150,-58 Z",
    body: "M60,-36 L60,-164 Q60,-172 68,-172 L144,-172 Q154,-172 158,-162 L170,-118 L226,-114 Q240,-112 242,-98 L242,-42 L226,-36 A30,30 0 0,0 166,-36 Z",
    glass: "M74,-162 L140,-162 L154,-124 L74,-124 Z",
    light: [238, -80], exhaust: [54, -204], vib: 0.8,
    make(V, o, P) {
      const B = V.body, col = o.color || this.color;
      el("path", { d: "M-80,-96 L-80,-60 M-12,-96 L-12,-60", fill: "none", stroke: shadeHex(col, 0.66), "stroke-width": 2.2 }, B); // locker doors
      el("path", { d: "M166,-108 L230,-104", fill: "none", stroke: shadeHex(col, 0.7), "stroke-width": 2 }, B);
      P("M-250,-60 L-232,-60 L-232,-34 L-250,-34 Z", "#3b3f44", 2); // the underlift at the back
      P("M234,-48 L250,-48 L250,-32 L234,-32 Z", "#1c1e21", 2); // front bumper
      el("path", { d: "M54,-40 L54,-196", stroke: INK, "stroke-width": 7 }, B); el("path", { d: "M54,-40 L54,-196", stroke: "#7a8086", "stroke-width": 3.6 }, B); // exhaust stack
      P("M-24,-96 L36,-96 L30,-130 L-18,-130 Z", "#5d646b", 2.2); // the crane turret
      V.ram = [el("path", { stroke: INK, "stroke-width": 8, "stroke-linecap": "round" }, B), el("path", { stroke: "#c9cfd4", "stroke-width": 4.4, "stroke-linecap": "round" }, B)];
      V.boom = el("path", { fill: "#9aa1a7", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, B);
      V.boomIn = el("path", { fill: "none", stroke: "#6e767c", "stroke-width": 2 }, B);
      V.cable = el("path", { fill: "none", stroke: "#26292c", "stroke-width": 1.8 }, B);
      V.hook = [el("path", { fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, B), el("path", { fill: "none", stroke: "#8e959b", "stroke-width": 3.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, B)];
      V.sheave = el("circle", { r: 6, fill: "#5d646b", stroke: INK, "stroke-width": 2 }, B);
      el("circle", { cx: TT.pivot[0], cy: TT.pivot[1], r: 5, fill: "#3a3f44", stroke: INK, "stroke-width": 2 }, B);
      V.amber = [[84, -172], [134, -172]].map(([bx, by]) => ({ halo: el("circle", { cx: bx, cy: by - 8, r: 17, fill: "#ffb12a", opacity: 0 }, B), lamp: el("path", { d: `M${bx - 8},${by} L${bx - 5},${by - 9} L${bx + 5},${by - 9} L${bx + 8},${by} Z`, fill: "#b8742a", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, B) }));
    },
    draw(V, o, t) {
      const v = clamp(keyAt(o.crane, t, 0), 0, 1), a = lerp(TT.a0, TT.a1, smooth(v)) * D2R, [px, py] = TT.pivot, dir = [Math.cos(a), -Math.sin(a)], nn = [-dir[1], dir[0]];
      const tip = [px + dir[0] * TT.len, py + dir[1] * TT.len], pt = (k, w) => `${(px + dir[0] * k + nn[0] * w).toFixed(1)},${(py + dir[1] * k + nn[1] * w).toFixed(1)}`;
      V.boom.setAttribute("d", `M${pt(-8, 9)} L${pt(TT.len, 6)} L${pt(TT.len, -6)} L${pt(-8, -9)} Z`);
      V.boomIn.setAttribute("d", `M${pt(TT.len * 0.52, 3)} L${pt(TT.len - 4, 3)} M${pt(TT.len * 0.52, 6.6)} L${pt(TT.len * 0.52, -6.6)}`);
      const rt = [px + dir[0] * TT.len * 0.36, py + dir[1] * TT.len * 0.36];
      V.ram.forEach((e) => e.setAttribute("d", `M24,-100 L${rt[0].toFixed(1)},${rt[1].toFixed(1)}`));
      V.sheave.setAttribute("cx", tip[0].toFixed(1)); V.sheave.setAttribute("cy", tip[1].toFixed(1));
      const cl = lerp(TT.cable[0], TT.cable[1], v), hx = tip[0] - 0.5, hy = tip[1] + 5 + cl, f = (q) => q.toFixed(1);
      V.cable.setAttribute("d", `M${f(hx)},${f(tip[1] + 5)} L${f(hx)},${f(hy)}`);
      const hd = `M${f(hx)},${f(hy)} L${f(hx)},${f(hy + 6)} C${f(hx)},${f(hy + 17)} ${f(hx + 11)},${f(hy + 17)} ${f(hx + 11)},${f(hy + 7.6)} L${f(hx + 8.2)},${f(hy + 4.8)}`;
      V.hook.forEach((e) => e.setAttribute("d", hd));
      const bon = inRanges(o.beacon, t);
      V.amber.forEach((A, k) => { const lt = bon && Math.sin(t * 11 + k * Math.PI) > 0; A.lamp.setAttribute("fill", lt ? "#ffcf5a" : "#b8742a"); A.halo.setAttribute("opacity", lt ? 0.42 : 0); });
    },
  };
  // ---------------------------------------------------------------- H2-E014 (surgeon, Ravelin General, 2026-10-25)
  // "air_ambulance" = the hospital's medical helicopter in side view (AW169 class: ≈ 14.6 m nose to fin = 820 rig units, cabin
  //   roof y −174 ≈ 3.1 m, rotor hub y −234 ≈ 4.2 m, main rotor Ø 672 ≈ 12 m), nose to the right, skids ON y (the pad surface).
  //   Plain red (#c8322a) with a white lower band, dark windows, no text. Fields: run: [[t0, t1]] (rotor spins up over 2.5 s,
  //   at speed = a blurred disc + faint blades, winds down over 6 s after t1; no run = spinning, rotor: false = stopped blades
  //   drooping), door: 0..1 | [[t, 0..1]] (the sliding cabin door runs back along its rail: the dark cabin shows), rock: amount |
  //   [[t, amount]] (the body rocks on its skids, irregular jerks — something thrashing inside; 1 ≈ ±3°), beacon / light: true |
  //   [[t0, t1]] (red anti-collision beacons flash; default: while the rotor turns), lights (landing light), wash: true (rotor
  //   downwash on the pad: rippling rings + spray streaks, stronger near the ground), pad: y (the ground under it while it flies,
  //   default the lowest y of its moves), stretcher: true (a stretcher in the cabin), moves (land: start high, move down onto y),
  //   tilt, face. Seats: pilot / copilot (behind the cockpit glass), door / door2 (standing in the cabin, seen through the open
  //   door), stretcher (lying on the cabin stretcher: pose lie_back, feet forward), sill (sitting on the door sill, legs out, drawn
  //   in front). The cabin interior is a back layer (z − 2) so riders sit between it and the body.
  const AA = { hub: [40, -234], R: 336, tail: [-484, -198], tr: 44, rps: 2.3 };
  const spinAt = (o, t) => {
    if (o.rotor === false) return { v: 0, rev: 0 };
    if (!o.run) return { v: 1, rev: t * AA.rps };
    let v = 0, rev = 0; const U = 2.5, D = 6, dt = 1 / 30;
    for (const [a, b] of o.run) {
      if (t < a) continue;
      const sp = (tt) => { const tau = tt - a; if (tt <= b) return Math.min(1, tau / U); const vb = Math.min(1, (b - a) / U); return Math.max(0, vb * (1 - (tt - b) / D)); };
      v = Math.max(v, sp(t));
      const end = Math.min(t, b + D);
      for (let tt = a; tt < end; tt += dt) rev += sp(tt + Math.min(dt, end - tt) / 2) * Math.min(dt, end - tt) * AA.rps;
    }
    return { v, rev };
  };
  // rev 2 (owner 2026-10-25: "rocks unrealistically, not detailed enough"): an H145 / AW169-like EMS shape — round nose with a
  //   deep windscreen + chin window, cockpit door, big sliding cabin door, rear cabin window, smooth engine cowling with intake,
  //   exhaust and mast fairing, tapered boom, stabiliser with end plate, fin + ventral fin + tail skid; shading = a light roof
  //   band, the white lower band with a dark accent stripe and a soft belly shadow (all clipped to the body), glass glints;
  //   slimmer skids, small beacons, rotor blades with white tips, a soft-edged rotor disc. `rock` = something heavy thrashing
  //   inside: irregular thumps, each a short damped sway on the skids (1 ≈ ±0.9°), not a constant shake.
  const AA_BODY = "M-160,-40 L190,-40 C250,-40 296,-48 320,-70 C334,-84 335,-104 323,-118 C306,-140 284,-160 262,-170 C252,-175 243,-176 232,-176 L-120,-176 C-150,-176 -172,-170 -192,-156 L-430,-150 C-440,-150 -446,-146 -446,-139 L-446,-129 C-446,-124 -442,-121 -436,-121 L-268,-112 C-222,-104 -190,-84 -176,-60 C-170,-48 -166,-40 -160,-40 Z";
  const AA_DOORHOLE = "M-50,-150 L96,-150 L96,-44 L-36,-44 L-50,-62 Z";
  // the thrashing: a thump every ~0.4–0.9 s (seeded), each a damped 3.2 Hz sway; pure in t
  const aaThump = (t, seed) => {
    let v = 0; const P = 0.62, k0 = Math.floor(t / P);
    for (let k = k0 - 4; k <= k0; k++) {
      const h = (hash(seed + ":" + k) % 1000) / 1000, h2 = (hash(seed + "s" + k) % 1000) / 1000;
      const tk = k * P + P * 0.7 * h, u = t - tk;
      if (u < 0 || h2 < 0.18) continue; // some beats skip: it is not a rhythm
      v += (h2 < 0.59 ? -1 : 1) * (0.45 + 0.55 * h2) * Math.exp(-u / 0.3) * Math.sin(2 * Math.PI * 3.2 * u);
    }
    return v;
  };
  VEH.air_ambulance = { L: 820, color: "#c8322a", wheels: [], glassFill: "#27313b", glassAlpha: 0.8, vib: 0.35, pivot: [30, 0], sinkDepth: 6,
    seats: { pilot: [234, -46], copilot: [196, -46], door: [46, -46], door2: [-4, -46], stretcher: [92, -60], sill: [64, -2] },
    front: ["sill"], seatPose: { pilot: "sit_chair", copilot: "sit_chair", stretcher: "lie_back", sill: "sit_chair" },
    body: AA_BODY + " " + AA_DOORHOLE,
    glass: "M252,-168 C266,-166 292,-148 312,-122 C318,-113 314,-106 304,-106 L258,-106 Q252,-106 252,-112 Z M184,-164 L236,-164 Q242,-164 242,-158 L242,-112 Q242,-106 236,-106 L184,-106 Q178,-106 178,-112 L178,-158 Q178,-164 184,-164 Z M-142,-150 L-84,-150 Q-74,-150 -74,-140 L-74,-112 Q-74,-102 -84,-102 L-142,-102 Q-152,-102 -152,-112 L-152,-140 Q-152,-150 -142,-150 Z",
    light: [306, -52], exhaust: [-176, -194],
    rock(o, t) {
      const amt = typeof o.rock === "number" ? o.rock : keyAt(o.rock, t, 0);
      return amt ? amt * 0.9 * aaThump(t, "aa" + (o.id || "")) : 0;
    },
    pivotAt(a) { return a > 0 ? [214, 0] : [-142, 0]; },
    make(V, o, P) {
      const B = V.body, col = o.color || this.color, lite = shadeHex(col, 1.2), dark = shadeHex(col, 0.62);
      const tube = (d, c, w, parent) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 4.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent || B); return el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent || B); };
      // the far skid + its cross tubes: behind the body
      const far = el("g", {}, null); B.insertBefore(far, B.firstChild);
      tube("M-128,-12 L206,-12 Q232,-12 244,-28", "#7d858b", 4.4, far); tube("M-76,-12 C-78,-26 -76,-36 -68,-42 M150,-12 C150,-26 152,-36 160,-42", "#7d858b", 4, far);
      // paint inside the body outline: light roof band, white lower band + dark accent stripe, soft belly shadow (door opening cut out)
      const cid = "aa" + String(o.id || "h").replace(/[^a-zA-Z0-9_-]/g, "") + (VEH.air_ambulance._n = (VEH.air_ambulance._n || 0) + 1), cp = el("clipPath", { id: cid }, el("defs", {}, B));
      el("path", { d: AA_BODY + " " + AA_DOORHOLE, "clip-rule": "evenodd" }, cp);
      const paint = el("g", { "clip-path": `url(#${cid})` }, B), cut = "";
      el("path", { d: "M-460,-180 L340,-180 L340,-166 L-460,-166 Z" + cut, fill: lite, "fill-rule": "evenodd" }, paint);
      el("path", { d: "M-200,-74 L340,-74 L340,0 L-200,0 Z" + cut, fill: "#f4f4f0", "fill-rule": "evenodd" }, paint);
      el("path", { d: "M-200,-81 L340,-81 L340,-74 L-200,-74 Z" + cut, fill: "#30363b", "fill-rule": "evenodd" }, paint);
      el("path", { d: "M-200,-50 L340,-50 L340,0 L-200,0 Z" + cut, fill: "#d9dad3", "fill-rule": "evenodd" }, paint);
      el("path", { d: AA_BODY, fill: "none", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, B);
      // chin window (under the windscreen, in the white band)
      el("path", { d: "M270,-90 C284,-89 297,-84 305,-77 C299,-69 290,-65 281,-65 L272,-65 Q268,-65 268,-69 L268,-86 Q268,-90 270,-90 Z", fill: "#3a4856", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, B);
      // engine cowling (light top line), intake, exhaust, mast fairing, antenna
      P("M-182,-174 C-172,-198 -134,-212 -72,-214 L112,-214 C152,-212 178,-198 198,-176 Z", col);
      el("path", { d: "M-150,-196 C-120,-207 -80,-210 -30,-210 L100,-210", fill: "none", stroke: lite, "stroke-width": 3.4, "stroke-linecap": "round" }, B);
      P("M122,-207 L156,-207 Q167,-201 171,-191 L122,-191 Z", "#2b2f33", 2);
      el("path", { d: "M130,-205 L130,-193 M138,-205 L138,-193 M146,-205 L146,-193 M154,-204 L154,-193", stroke: "#5d646b", "stroke-width": 1.6 }, B);
      P("M-148,-205 L-178,-201 Q-184,-200 -184,-194 Q-184,-188 -178,-188 L-148,-190 Z", "#3a3f44", 2.2);
      P("M12,-213 C14,-227 66,-227 68,-213 Z", shadeHex(col, 0.88), 2.4);
      el("path", { d: "M-104,-213 L-96,-229", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, B);
      // tail: stabiliser + end plate, fin, ventral fin, tail skid
      P("M-352,-128 L-408,-134 Q-414,-134 -414,-128 L-414,-124 Q-414,-118 -408,-118 L-352,-118 Z", col, 2.4);
      P("M-404,-148 L-396,-148 L-393,-106 L-401,-106 Z", col, 2);
      P("M-424,-149 C-440,-196 -460,-244 -480,-272 Q-486,-280 -496,-280 L-510,-280 Q-520,-280 -518,-270 L-502,-152 Q-500,-140 -488,-136 L-446,-127 Z", col);
      el("path", { d: "M-436,-160 C-450,-200 -466,-236 -484,-262", fill: "none", stroke: lite, "stroke-width": 3, "stroke-linecap": "round" }, B);
      P("M-466,-127 L-476,-108 Q-478,-103 -472,-103 L-466,-103 L-454,-125 Z", col, 2.2);
      // panel lines, the door rail, cockpit door handle, a step
      el("path", { d: "M172,-170 L172,-44 M248,-174 L248,-106 M-160,-174 L-164,-82 M-196,-156 L-260,-113 M-60,-212 L-60,-178 M60,-213 L60,-178 M-300,-145 L-300,-116", fill: "none", stroke: shadeHex(col, 0.72), "stroke-width": 1.8 }, B);
      el("path", { d: "M-206,-160 L100,-160", fill: "none", stroke: "#3a3f44", "stroke-width": 2.6, "stroke-linecap": "round" }, B);
      el("path", { d: "M182,-96 L196,-96", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, B);
      // glass glints
      el("path", { d: "M272,-160 L294,-139 L287,-135 L265,-156 Z M192,-158 L206,-158 L188,-122 L184,-128 Z M-134,-146 L-122,-146 L-144,-112 L-147,-120 Z", fill: "#ffffff", opacity: 0.22 }, B);
      // the sliding door: red panel with the stripe, white band, belly shadow, a big rounded window, handle
      V.aaDoor = el("g", {}, B);
      const DOOR = "M0,-152 L146,-152 L146,-42 L14,-42 L0,-62 Z";
      V.aaDoorP = [el("path", { d: DOOR, fill: col }, V.aaDoor),
        el("path", { d: "M0,-74 L146,-74 L146,-42 L14,-42 L0,-62 Z", fill: "#f4f4f0" }, V.aaDoor),
        el("path", { d: "M0,-81 L146,-81 L146,-74 L0,-74 Z", fill: "#30363b" }, V.aaDoor),
        el("path", { d: "M8,-50 L146,-50 L146,-42 L14,-42 Z", fill: "#d9dad3" }, V.aaDoor),
        el("path", { d: "M0,-152 L146,-152 L146,-146 L0,-146 Z", fill: lite }, V.aaDoor),
        el("path", { d: "M24,-140 L104,-140 Q114,-140 114,-130 L114,-104 Q114,-94 104,-94 L24,-94 Q14,-94 14,-104 L14,-130 Q14,-140 24,-140 Z", fill: "#27313b", stroke: INK, "stroke-width": 2 }, V.aaDoor),
        el("path", { d: "M28,-134 L40,-134 L22,-102 L20,-110 Z", fill: "#ffffff", opacity: 0.22 }, V.aaDoor),
        el("path", { d: "M130,-108 L130,-92", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, V.aaDoor),
        el("path", { d: DOOR, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, V.aaDoor)];
      // near skid + cross tubes + boarding step
      tube("M-142,-4 L214,-4 Q242,-4 254,-22", "#c9cfd4", 5); tube("M-90,-4 C-92,-22 -88,-34 -80,-42 M146,-4 C146,-22 150,-34 158,-42", "#c9cfd4", 4.6);
      tube("M132,-20 L160,-20", "#9aa3aa", 3.2);
      // red anti-collision beacons (roof, belly, fin top): small lamps, a soft halo when they flash
      V.aaBeac = [[-30, -216], [40, -39], [-506, -282]].map(([bx, by]) => ({ halo: el("circle", { cx: bx, cy: by, r: 16, fill: "#ff3b2f", opacity: 0 }, B), lamp: el("circle", { cx: bx, cy: by, r: 4.5, fill: "#8a1f1a", stroke: INK, "stroke-width": 1.4 }, B) }));
      // main rotor: a soft-edged blur disc, four blades with white tips, the mast + hub; the tail rotor on the fin
      const [hx, hy] = AA.hub, [tx, ty] = AA.tail, gid = cid + "d", lg = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: 1, y2: 0 }, el("defs", {}, B));
      [[0, 0], [0.1, 0.85], [0.5, 0.55], [0.9, 0.85], [1, 0]].forEach(([of, op]) => el("stop", { offset: of, "stop-color": "#e6ebee", "stop-opacity": op }, lg));
      V.aaDisc = el("ellipse", { cx: hx, cy: hy, rx: AA.R, ry: 12, fill: `url(#${gid})`, opacity: 0 }, B);
      V.aaTDisc = el("circle", { cx: tx, cy: ty, r: AA.tr, fill: "#e6ebee", stroke: "#f4f6f7", "stroke-width": 1.2, opacity: 0 }, B);
      V.aaTBl = [0, 1].map(() => [el("path", { fill: "none", stroke: INK, "stroke-width": 5.2, "stroke-linecap": "round" }, B), el("path", { fill: "none", stroke: "#4a5057", "stroke-width": 2.4, "stroke-linecap": "round" }, B)]);
      el("circle", { cx: tx, cy: ty, r: 5, fill: "#3a3f44", stroke: INK, "stroke-width": 1.8 }, B);
      P(`M${hx - 5},-224 L${hx + 5},-224 L${hx + 5},${hy + 2} L${hx - 5},${hy + 2} Z`, "#3a3f44", 2);
      V.aaBl = [0, 1, 2, 3].map(() => [el("path", { fill: "none", stroke: INK, "stroke-width": 7.6, "stroke-linecap": "round" }, B), el("path", { fill: "none", stroke: "#3a3f44", "stroke-width": 4, "stroke-linecap": "round" }, B)]);
      V.aaTip = [0, 1, 2, 3].map(() => el("path", { fill: "none", stroke: "#f2f2ee", "stroke-width": 4, "stroke-linecap": "butt" }, B));
      el("ellipse", { cx: hx, cy: hy, rx: 14, ry: 6, fill: "#5d646b", stroke: INK, "stroke-width": 2.2 }, B);
      // the cabin interior (a back layer, behind the riders): dark cabin, the far-side window, the floor, a seat, the stretcher
      V.back = el("g", {}, null); V.backIn = el("g", {}, V.back);
      const BI = V.backIn;
      // rev 5 (owner 2026-10-28: the grip at 0:10 was unreadable): a lit EMS cabin — pale walls, a ceiling light strip — so the black
      // stick limbs inside read against it
      el("path", { d: "M-56,-156 L102,-156 L102,-42 L-56,-42 Z", fill: "#b9c3c9" }, BI);
      el("path", { d: "M-56,-156 L102,-156 L102,-140 L-56,-140 Z", fill: "#e9eef0" }, BI);
      el("path", { d: "M-56,-90 L102,-90 L102,-42 L-56,-42 Z", fill: "#9ea9b0" }, BI);
      el("path", { d: "M0,-138 L58,-138 L58,-100 L0,-100 Z", fill: "#6d7f8c", opacity: 0.5 }, BI);
      el("path", { d: "M-56,-148 L102,-148", stroke: "#3a3f44", "stroke-width": 3 }, BI);
      el("path", { d: "M-56,-47 L102,-47 L102,-42 L-56,-42 Z", fill: "#3a3f44" }, BI);
      el("path", { d: "M74,-124 L90,-124 L90,-66 L74,-66 Z M70,-66 L96,-66 L96,-58 L70,-58 Z", fill: "#2a3e58", stroke: "#0e1012", "stroke-width": 1.6 }, BI);
      if (o.stretcher) {
        el("path", { d: "M-30,-56 L-24,-47 M88,-56 L82,-47 M-30,-56 L88,-56", fill: "none", stroke: "#9aa3aa", "stroke-width": 3 }, BI);
        el("path", { d: "M-36,-64 L96,-64 Q100,-64 100,-60 L100,-56 L-36,-56 Q-40,-56 -40,-60 Q-40,-64 -36,-64 Z", fill: "#ecebe6", stroke: "#0e1012", "stroke-width": 1.6 }, BI);
        el("path", { d: "M10,-64 L14,-56 M56,-64 L60,-56", stroke: "#e07a2a", "stroke-width": 2.4 }, BI);
      }
      // the pad under it: shadow, downwash rings and spray streaks (a ground group, not carried by the body)
      V.gnd = el("g", {}, null); V.g.parentNode.insertBefore(V.gnd, V.g);
      V.aaShadow = el("ellipse", { cx: 40, cy: 0, rx: 380, ry: 15, fill: "#000", opacity: 0.2 }, V.gnd);
      V.aaRip = Array.from({ length: 6 }, () => el("ellipse", { cx: 40, cy: 0, fill: "none", stroke: "#eef3f5", opacity: 0 }, V.gnd));
      const r = rng(hash("aawash" + (o.id || "")));
      V.aaSpray = Array.from({ length: 18 }, (_, i) => ({ e: el("path", { fill: "none", stroke: "#f2f6f8", "stroke-linecap": "round", opacity: 0 }, V.gnd), side: i % 2 ? 1 : -1, ph: r(), v: 0.7 + r() * 0.6, dy: -2 - r() * 10 }));
    },
    draw(V, o, t, k) {
      const sp = spinAt(o, t), f1 = (v) => v.toFixed(1);
      // rocking jolts lift the body a little as well
      const amt = typeof o.rock === "number" ? o.rock : keyAt(o.rock, t, 0), jy = amt ? -amt * 1.2 * Math.abs(aaThump(t, "aa" + (o.id || ""))) : 0;
      const tr = `translate(0,${(k.vib + jy).toFixed(2)})`;
      V.body.setAttribute("transform", tr); V.backIn.setAttribute("transform", tr);
      V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0);
      // door slides back along the rail
      const dv = clamp(typeof o.door === "number" ? o.door : keyAt(o.door, t, 0), 0, 1);
      V.aaDoor.setAttribute("transform", `translate(${f1(-50 - 116 * smooth(dv))},0)`);
      // main rotor: blades (side projection) fade as the disc builds up; stopped blades droop
      const [hx, hy] = AA.hub, a0 = sp.rev * 2 * Math.PI, v = sp.v;
      V.aaDisc.setAttribute("opacity", (0.75 * smooth(clamp((v - 0.2) / 0.6, 0, 1))).toFixed(3));
      const bo = v > 0.75 ? 0.28 : 1 - 0.72 * smooth(clamp((v - 0.3) / 0.45, 0, 1));
      V.aaBl.forEach((pp, i) => {
        const a = v === 0 ? Math.PI / 4 + (i * Math.PI) / 2 + 0.35 : a0 + (i * Math.PI) / 2, cx = Math.cos(a), sy = Math.sin(a);
        const droop = (1 - smooth(clamp(v / 0.4, 0, 1))) * 16 * Math.abs(cx);
        const d = `M${hx},${hy} Q${f1(hx + AA.R * 0.5 * cx)},${f1(hy + 6 * sy + droop * 0.3)} ${f1(hx + AA.R * cx)},${f1(hy + 11 * sy + droop)}`;
        pp.forEach((e) => { e.setAttribute("d", d); e.setAttribute("opacity", bo.toFixed(3)); });
        // white tip on the outer 14 % of the blade (same curve as the blade)
        const q = (u) => [hx + AA.R * u * cx, hy + 11 * u * u * sy + droop * u * u], [ax, ay] = q(0.86), [bx, by] = q(0.995);
        V.aaTip[i].setAttribute("d", `M${f1(ax)},${f1(ay)} L${f1(bx)},${f1(by)}`); V.aaTip[i].setAttribute("opacity", bo.toFixed(3));
      });
      const [tx, ty] = AA.tail, ta = a0 * 4.6;
      V.aaTDisc.setAttribute("opacity", (0.16 * smooth(clamp((v - 0.2) / 0.6, 0, 1))).toFixed(3));
      V.aaTBl.forEach((pp, i) => { const a = (v === 0 ? 0.5 : ta) + (i * Math.PI) / 2, d = `M${f1(tx - AA.tr * Math.cos(a))},${f1(ty - AA.tr * Math.sin(a))} L${f1(tx + AA.tr * Math.cos(a))},${f1(ty + AA.tr * Math.sin(a))}`; pp.forEach((e) => { e.setAttribute("d", d); e.setAttribute("opacity", bo.toFixed(3)); }); });
      // beacons
      const bon = o.beacon || o.light ? o.beacon === true || o.light === true || inRanges(o.beacon, t) || inRanges(Array.isArray(o.light) ? o.light : null, t) : v > 0.3;
      V.aaBeac.forEach((R, i) => { const lit = bon && (t * 1.15 + i * 0.37) % 1 < 0.13; R.lamp.setAttribute("fill", lit ? "#ff5a4a" : "#8a1f1a"); R.halo.setAttribute("opacity", lit ? 0.5 : 0); });
      // the pad: shadow + downwash, scaled by the height above it
      const gy = o.pad ?? Math.max(o.y, ...(o.moves || []).map((m) => m.to[1])), h = Math.max(0, (gy - k.y) / k.s);
      V.gnd.setAttribute("transform", `translate(${k.x.toFixed(2)},${gy.toFixed(2)}) scale(${(k.f * k.s).toFixed(3)},${k.s.toFixed(3)})`);
      V.gnd.setAttribute("opacity", k.on ? 1 : 0);
      const near = clamp(1 - h / 900, 0, 1);
      V.aaShadow.setAttribute("rx", (380 * (0.6 + 0.4 * near)).toFixed(1)); V.aaShadow.setAttribute("opacity", (0.22 * near).toFixed(3));
      const w = o.wash ? v * clamp(1 - h / 700, 0, 1) : 0;
      V.aaRip.forEach((e, i) => { const age = (t * 0.9 + i / 6) % 1, r = 120 + age * 520; e.setAttribute("rx", r.toFixed(1)); e.setAttribute("ry", (r * 0.055).toFixed(1)); e.setAttribute("stroke-width", (5 * (1 - age) + 1).toFixed(2)); e.setAttribute("opacity", (w * 0.7 * Math.sin(age * Math.PI)).toFixed(3)); });
      V.aaSpray.forEach((p) => { const u = (t * 1.3 * p.v + p.ph) % 1, x0 = 40 + p.side * (90 + u * 520), len = 26 + 30 * u; p.e.setAttribute("d", `M${f1(x0)},${f1(p.dy * (1 - u) - 3 * u)} l${f1(p.side * len)},${f1(-4 - 6 * u)}`); p.e.setAttribute("stroke-width", (3 * (1 - u) + 0.8).toFixed(2)); p.e.setAttribute("opacity", (w * 0.8 * (1 - u)).toFixed(3)); });
    },
  };
  const vehTilt = (M, o, t) => { const a = keyAt(o.tilt, t, 0) + (M.rock ? M.rock(o, t) : 0); return { a, pv: o.pivot || (M.pivotFor && M.pivotFor(o, t)) || (M.pivotAt && M.rock && o.rock ? M.pivotAt(a) : M.pivot) || [0, 0] }; }; // H2-E032 C: M.pivotFor (utility_heli: hub in the air, skid end when it hangs)
  // H2-E011 (owner script rev 2026-10-25): "fire_engine" = a red fire engine with a turntable ladder on its roof (≈ 9 m: 460 × 200
  // units, cab right). `ladder: [[t, 0..1]]` raises the ladder from lying flat on the roof (0) to ≈ 65° (1) about its pivot at the
  // rear turntable; `extend: [[t, 0..1]]` slides the fly section out; `beacon` flashes two blue roof lamps. Seats: driver.
  VEH.fire_engine = { L: 460, color: "#c8322a", wheels: [[-150, 24], [-70, 24], [150, 24]], seats: { driver: [172, -66] },
    body: "M-226,-22 L-226,-150 L110,-150 L110,-22 Z M110,-22 L110,-170 L190,-170 Q210,-168 216,-148 L228,-96 Q236,-90 236,-72 L236,-22 Z",
    glass: "M124,-160 L188,-160 Q200,-158 204,-146 L214,-104 L124,-104 Z",
    bands: [["M-226,-62 L236,-62 L236,-52 L-226,-52 Z", "#f2f2ee"]],
    detail: "M-150,-146 L-150,-26 M-70,-146 L-70,-26 M10,-146 L10,-26 M-220,-120 L104,-120 M-220,-90 L104,-90",
    extra: [["M-160,-150 L-160,-166 L-110,-166 L-110,-150 Z", "#3b3f44"], ["M-226,-30 L236,-30 L236,-22 L-226,-22 Z", "#2b2f33"]],
    fireLadder: { pivot: [-136, -168], len: 330, w: 26, max: 65 },
    beacons: [[130, -170], [178, -170]], light: [232, -60], exhaust: [-224, -24] };
  const shadeHex = (hex, k) => { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; };
  function makeVehicle(svg, o, id) {
    // `water: y` (H2-E008): everything below that stage y is cut away (a truck standing in a lake)
    let host = svg;
    if (o.water != null) { const cid = String(id || "v").replace(/[^a-zA-Z0-9_-]/g, "") + "vw", d = el("defs", {}, svg), cp = el("clipPath", { id: cid }, d); el("rect", { x: -20000, y: -20000, width: 40000, height: 20000 + o.water }, cp); host = el("g", { "clip-path": `url(#${cid})` }, svg); }
    // `sink: [[t, 0..1]]` (H2-E013): the vehicle sinks to its axles — the inner group slides down under a clip at the ground line
    const M = VEH[o.kind || "van"] || VEH.van, G0 = el("g", {}, host);
    let g = G0;
    if (o.sink) { const cid = String(id || "v").replace(/[^a-zA-Z0-9_-]/g, "") + "vs", cp = el("clipPath", { id: cid }, el("defs", {}, G0)); el("rect", { x: -5000, y: -5000, width: 10000, height: 5001 }, cp); g = el("g", {}, el("g", { "clip-path": `url(#${cid})` }, G0)); }
    const V = { g: G0, inner: g, M, wheels: [], puffs: [] };
    const col = o.color || M.color, cab = o.cabColor || M.cab || col, lw = 3;
    el("ellipse", { cx: 0, cy: 0.5, rx: M.L * 0.52, ry: 4, fill: "#000", opacity: M.wheels.length && o.gear !== false && !o.fly ? 0.2 : 0 }, g); // H2-E022 rev 3: no ground shadow under an aircraft in the air (it read as a black bar under the airliner)
    V.body = el("g", {}, g);
    const P = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? lw, "stroke-linejoin": "round", "stroke-linecap": "round" }, V.body);
    if (M.legs) { V.legs = el("g", {}, V.body); el("path", { d: M.legs, fill: "none", stroke: INK, "stroke-width": 12, "stroke-linecap": "round" }, V.legs); el("path", { d: M.legs, fill: "none", stroke: "#9aa1a7", "stroke-width": 7, "stroke-linecap": "round" }, V.legs); }
    if (M.chassis) P(M.chassis, "#3b3f44", 2);
    if (M.box) {
      P(M.box, col);
      if (M.slats) for (const yy of [-200, -172, -144, -116, -88, -60]) el("path", { d: `M-286,${yy} L170,${yy}`, stroke: shadeHex(col, 0.55), "stroke-width": 5, "stroke-dasharray": "34 10", fill: "none" }, V.body);
      if (M.slats) el("path", { d: "M146,-168 L174,-168 L174,-52 L146,-52 Z", fill: "none", stroke: INK, "stroke-width": 2 }, V.body); // the little groom's door
    }
    if (M.bed) P(M.bed, "#4a4f55");
    if (M.boxRibs) { el("path", { d: M.boxRibs, fill: "none", stroke: shadeHex(col, 0.72), "stroke-width": 9, "stroke-linecap": "round" }, V.body); el("path", { d: M.boxRibs, fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, V.body); }
    if (M.boom) { el("path", { d: M.boom, fill: "none", stroke: INK, "stroke-width": 8, "stroke-linecap": "round", "stroke-linejoin": "round" }, V.body); el("path", { d: M.boom, fill: "none", stroke: shadeHex(cab, 0.8), "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, V.body); }
    if (M.drum) el("circle", { cx: M.drum[0], cy: M.drum[1], r: M.drum[2], fill: "#5b6166", stroke: INK, "stroke-width": 2 }, V.body);
    // the windows are holes in the body (riders sit behind the vehicle), then tinted glass over them
    P(M.body + " " + M.glass, M.box || M.bed ? cab : col).setAttribute("fill-rule", "evenodd");
    if (M.detail) el("path", { d: M.detail, fill: "none", stroke: shadeHex(col, 0.7), "stroke-width": 2 }, V.body);
    if (M.bands) for (const [d, c] of M.bands) el("path", { d, fill: c === "band" ? o.band || M.bandColor : c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, V.body);
    if (M.livery) M.livery(V, o, col); // H2-E022: paint clipped to the body (airliner belly, cheatline, nose), drawn under the extras
    // H2-E009: extra filled parts drawn over the body (jet fin = `tail` colour, wing, engine; forklift mast; airstairs), dark
    // passenger windows, door outlines, the sun shade, the evacuation slides, red beacons, the bus roof-hatch lid, forks
    if (M.extra) for (const [d, c] of M.extra) P(d, c === "tail" ? o.tail || "#1d2a44" : c === "shade" ? shadeHex(col, 0.84) : c, c === "shade" ? 0 : undefined);
    if (M.windowsDark) el("path", { d: M.windowsDark, fill: "#2e3a46", stroke: INK, "stroke-width": 1.4 }, V.body);
    if (M.doorRect) { const [x0, y0, x1, y1] = M.doorRect; V.doorIn = el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: "#1d2126", stroke: INK, "stroke-width": 2, opacity: 0 }, V.body); }
    if (M.steps) { const [[x0, y0], [x1, y1], n] = M.steps; let d = ""; for (let k = 1; k < n; k++) { const u = k / n, xx = lerp(x0, x1, u), yy = lerp(y0, y1, u); d += `M${xx.toFixed(1)},${yy.toFixed(1)} L${(xx - 22).toFixed(1)},${yy.toFixed(1)} `; } el("path", { d, fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, V.body); }
    if (M.frame) { el("path", { d: M.frame, fill: "none", stroke: INK, "stroke-width": 8, "stroke-linecap": "round", "stroke-linejoin": "round" }, V.body); el("path", { d: M.frame, fill: "none", stroke: "#3b3f44", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, V.body); }
    if (M.forks) { V.forks = el("g", {}, V.body); el("path", { d: M.forks, fill: "#3b3f44", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, V.forks); V.pallet = el("g", { opacity: 0 }, V.forks); el("path", { d: "M84,-16 L160,-16 L160,-28 L84,-28 Z", fill: "#b08a52", stroke: INK, "stroke-width": 1.6 }, V.pallet); el("path", { d: "M86,-28 L158,-28 L158,-96 L86,-96 Z", fill: "#cfe6f2", "fill-opacity": 0.92, stroke: INK, "stroke-width": 1.8 }, V.pallet); el("path", { d: "M98,-30 L98,-94 M110,-30 L110,-94 M122,-30 L122,-94 M134,-30 L134,-94 M146,-30 L146,-94 M88,-62 L156,-62", fill: "none", stroke: "#8fb3c4", "stroke-width": 1.4 }, V.pallet); }
    if (M.hatchAt) V.lid = el("path", { fill: col, stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, V.body);
    if (M.fireLadder) { // turntable + ladder (two rails, rungs) + fly section, rotating about the turntable pivot
      const F = M.fireLadder, [px, py] = F.pivot;
      el("path", { d: `M${px - 26},${py + 2} L${px + 26},${py + 2} L${px + 18},${py - 10} L${px - 18},${py - 10} Z`, fill: "#3b3f44", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, V.body);
      V.ladG = el("g", {}, V.body); V.flyG = el("g", {}, V.ladG);
      const rails = (x0, x1, w) => { let d = `M${x0},${-w / 2} L${x1},${-w / 2} M${x0},${w / 2} L${x1},${w / 2}`; for (let x = x0 + 14; x < x1; x += 22) d += ` M${x},${-w / 2} L${x},${w / 2}`; return d; };
      for (const [g, x0, x1, w] of [[V.flyG, 40, F.len * 0.95, F.w * 0.7], [V.ladG, 0, F.len, F.w]]) {
        el("path", { d: rails(x0, x1, w), fill: "none", stroke: INK, "stroke-width": 7, "stroke-linecap": "round" }, g);
        el("path", { d: rails(x0, x1, w), fill: "none", stroke: "#c9ccd1", "stroke-width": 3.4, "stroke-linecap": "round" }, g);
      }
    }
    if (M.beaconsRed) V.red = M.beaconsRed.map(([bx, by]) => ({ halo: el("circle", { cx: bx, cy: by, r: 28, fill: "#ff3b2f", opacity: 0 }, V.body), lamp: el("circle", { cx: bx, cy: by, r: 7, fill: "#8a1f1a", stroke: INK, "stroke-width": 1.6 }, V.body) }));
    if (M.beacons) V.blue = M.beacons.map(([bx, by]) => ({ halo: el("circle", { cx: bx, cy: by - 6, r: 34, fill: "#5aa8ff", opacity: 0 }, V.body), lamp: el("path", { d: `M${bx - 11},${by} L${bx - 8},${by - 12} L${bx + 8},${by - 12} L${bx + 11},${by} Z`, fill: "#2f5fb0", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, V.body) }));
    if (M.rearDoor) { V.rearIn = el("path", { d: "M-157,-166 L-126,-166 L-126,-22 L-157,-22 Z", fill: "#23272b", opacity: 0 }, V.body); V.rearLeaf = el("path", { fill: "#f4f4f0", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round", opacity: 0 }, V.body); }
    if (M.blade && o.blade !== false) P(M.blade, "#5b6166");
    if (M.rail) el("path", { d: M.rail, fill: "none", stroke: INK, "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, V.body);
    if (M.ladder) { const [[x0, y0], [x1, y1]] = M.ladder, n = 11; let d = `M${x0 - 14},${y0} L${x1 - 14},${y1} M${x0 + 14},${y0} L${x1 + 14},${y1}`; for (let k = 1; k < n; k++) { const u = k / n, xx = lerp(x0, x1, u), yy = lerp(y0, y1, u); d += ` M${(xx - 14).toFixed(1)},${yy.toFixed(1)} L${(xx + 14).toFixed(1)},${yy.toFixed(1)}`; } el("path", { d, fill: "none", stroke: INK, "stroke-width": 4.4, "stroke-linecap": "round" }, V.body); el("path", { d, fill: "none", stroke: "#b8bfc5", "stroke-width": 2, "stroke-linecap": "round" }, V.body); }
    if (M.roofLights) V.roof = M.roofLights.map(([lx, ly]) => ({ halo: el("circle", { cx: lx, cy: ly, r: 150, fill: "#fff4c4", opacity: 0 }, V.body), halo2: el("circle", { cx: lx, cy: ly, r: 60, fill: "#fffbe6", opacity: 0 }, V.body), lamp: el("rect", { x: lx - 14, y: ly - 10, width: 28, height: 16, rx: 3, fill: "#cfd3d6", stroke: INK, "stroke-width": 2.5 }, V.body) }));
    if (M.rotor) { V.rotor = el("path", { fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, V.body); el("path", { d: `M${M.rotor[0]},${M.rotor[1]} L${M.rotor[0]},${M.rotor[1] + 6}`, stroke: INK, "stroke-width": 3 }, V.body); }
    V.glass = el("path", { d: M.glass, fill: M.glassFill || "#8fb3c4", "fill-opacity": o.glass ?? M.glassAlpha ?? 0.35, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, V.body);
    if (M.shadeWin) { const [x0, y0, x1, y1] = M.shadeWin; V.shade = el("path", { fill: "#efe8d2", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, V.body); V.shadeBox = [x0, y0, x1, y1]; }
    if (M.slides) V.slides = M.slides.map((d) => el("path", { d, fill: "#b9bdc0", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round", opacity: 0 }, V.body));
    if (M.make) M.make(V, o, P); // H2-E013: a kind's own parts over the glass (school bus door / mirrors / rails, tow-truck crane)
    { const rear = [-(M.L * 0.49), M.light[1]]; V.haz = [M.light, rear].map(([hx, hy]) => ({ halo: el("circle", { cx: hx, cy: hy, r: 26, fill: "#ffb12a", opacity: 0 }, V.body), lamp: el("circle", { cx: hx, cy: hy, r: 5, fill: "#b8742a", stroke: INK, "stroke-width": 1.4, opacity: 0 }, V.body) })); }
    V.light = el("circle", { cx: M.light[0], cy: M.light[1], r: 5, fill: "#fff2c0", stroke: INK, "stroke-width": 1.5 }, V.body);
    V.glow = el("ellipse", { cx: M.light[0] + 40, cy: M.light[1] + 6, rx: 70, ry: 18, fill: "#fff2b0", opacity: 0 }, V.body);
    if (M.beaconAt) V.beacon = el("path", { d: `M${M.beaconAt[0] - 9},${M.beaconAt[1] + 6} L${M.beaconAt[0] - 6},${M.beaconAt[1] - 4} L${M.beaconAt[0] + 6},${M.beaconAt[1] - 4} L${M.beaconAt[0] + 9},${M.beaconAt[1] + 6} Z`, fill: "#f2a23a", stroke: INK, "stroke-width": 1.5 }, V.body);
    if (M.rampHinge) { V.rampInk = el("path", { fill: "none", stroke: INK, "stroke-width": 16, "stroke-linecap": "butt" }, g); V.ramp = el("path", { fill: "none", stroke: shadeHex(col, 0.62), "stroke-width": 11, "stroke-linecap": "butt" }, g); }
    for (const [cx, r] of M.wheels) { const w = el("g", {}, g); el("circle", { r, fill: "#222", stroke: INK, "stroke-width": 2.5 }, w); el("circle", { r: r * 0.5, fill: "#9aa1a7", stroke: INK, "stroke-width": 1.5 }, w); const sp = el("g", {}, w); for (let k = 0; k < 5; k++) el("circle", { cx: (r * 0.3 * Math.cos(k * 1.2566)).toFixed(2), cy: (r * 0.3 * Math.sin(k * 1.2566)).toFixed(2), r: r * 0.06, fill: INK }, sp); V.wheels.push({ w, sp, cx, r }); }
    for (let k = 0; k < 4; k++) V.puffs.push(el("circle", { r: 4, fill: "#6a6a6e", opacity: 0 }, g));
    if (M.makeTop) M.makeTop(V, o);
    return V;
  }
  const keyAt = (k, t, d0) => { if (typeof k === "number") return k; if (!k || !k.length) return d0; /* H2-E025: a plain number = a constant key */ let v = k[0][1]; for (let i = 0; i < k.length; i++) if (t >= k[i][0]) { const nx = k[i + 1]; v = nx && t < nx[0] ? lerp(k[i][1], nx[1], smooth(seg(t, k[i][0], nx[0]))) : k[i][1]; } return t < k[0][0] ? k[0][1] : v; };
  const inRanges = (rs, t) => (rs || []).some(([a, b]) => t >= a && t < b);
  function drawVehicle(V, o, t, on, S) {
    const M = V.M, [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1;
    const run = inRanges(o.run, t), vib = run ? Math.sin(t * 80) * 0.8 * (M.vib ?? 1) : 0;
    o._z = o.z ?? y;
    const { a: tl, pv } = vehTilt(M, o, t); // H2-E014: + the kind's own rocking (air_ambulance `rock`)
    V.g.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})` + (tl ? ` rotate(${tl.toFixed(2)},${pv[0]},${pv[1]})` : ""));
    if (V.legs || o.gear === false) { const up = o.gear === false; if (V.legs) V.legs.setAttribute("opacity", up ? 0 : 1); V.wheels.forEach((wh) => wh.w.setAttribute("opacity", up ? 0 : 1)); }
    if (V.shade) { const v = clamp(keyAt(o.shade, t, 1), 0, 1), [x0, y0, x1, y1] = V.shadeBox, xr = x0 + (x1 - x0) * v; V.shade.setAttribute("d", v > 0.02 ? `M${x0},${y0} L${xr.toFixed(1)},${(y0 + (y1 - y0) * 0.08 * v).toFixed(1)} L${xr.toFixed(1)},${y1} L${x0},${y1} Z` : ""); }
    if (V.doorIn) V.doorIn.setAttribute("opacity", clamp(keyAt(o.door, t, 0), 0, 1));
    if (V.slides) V.slides.forEach((p) => p.setAttribute("opacity", inRanges(o.slides, t) ? 1 : 0));
    if (V.red) V.red.forEach((R, k) => { const lit = run && (t * 1.1 + k * 0.5) % 1 < 0.14; R.lamp.setAttribute("fill", lit ? "#ff5a4a" : "#8a1f1a"); R.halo.setAttribute("opacity", lit ? 0.45 : 0); });
    if (V.ladG) { const F = M.fireLadder, a = clamp(keyAt(o.ladder, t, 0), 0, 1) * F.max, e = clamp(keyAt(o.extend, t, 0), 0, 1); V.ladG.setAttribute("transform", `translate(${F.pivot[0]},${F.pivot[1] - 12}) rotate(${(-a).toFixed(2)}) translate(${(-F.len * 0.08).toFixed(1)},0)`); V.flyG.setAttribute("transform", `translate(${(e * F.len * 0.55).toFixed(1)},0)`); }
    if (V.lid) { const v = clamp(keyAt(o.hatch, t, 0), 0, 1), [x0, x1, yy] = M.hatchAt, a = v * 1.9, w = x1 - x0; V.lid.setAttribute("d", `M${x0},${yy} L${(x0 + w * Math.cos(a)).toFixed(1)},${(yy - w * Math.sin(a)).toFixed(1)} L${(x0 + w * Math.cos(a) + 6 * Math.sin(a)).toFixed(1)},${(yy - w * Math.sin(a) - 6 * Math.cos(a) + 0).toFixed(1)} L${(x0 + 6 * Math.sin(a) * 0).toFixed(1)},${(yy - 6).toFixed(1)} Z`); }
    if (V.forks) { const v = clamp(keyAt(o.lift, t, 0), 0, 1); V.forks.setAttribute("transform", `translate(0,${(-v * 150).toFixed(1)})`); V.pallet.setAttribute("opacity", o.load === true || inRanges(Array.isArray(o.load) ? o.load : null, t) ? 1 : 0); }
    { const hz = inRanges(o.hazard, t) && (t * 2.2) % 1 < 0.5; V.haz.forEach((H) => { H.lamp.setAttribute("opacity", inRanges(o.hazard, t) ? 1 : 0); H.lamp.setAttribute("fill", hz ? "#ffcf5a" : "#b8742a"); H.halo.setAttribute("opacity", hz ? 0.5 : 0); }); }
    V.body.setAttribute("transform", `translate(0,${vib.toFixed(2)})`);
    V.wheels.forEach((wh) => { wh.w.setAttribute("transform", `translate(${wh.cx},${-wh.r})`); wh.sp.setAttribute("transform", `rotate(${((x - o.x) / (wh.r * s) / D2R * f).toFixed(1)})`); });
    const lit = inRanges(o.lights, t); V.light.setAttribute("fill", lit ? "#fff6c8" : "#cfd3d6"); V.glow.setAttribute("opacity", lit ? 0.55 : 0);
    if (M.draw) M.draw(V, o, t, { vib, s, f, x, y, on }); // H2-E013 kinds: door, mirrors, sag / rims, crane, beacons
    if (V.inner !== V.g) V.inner.setAttribute("transform", `translate(0,${(clamp(keyAt(o.sink, t, 0), 0, 1) * (M.sinkDepth ?? Math.max(...M.wheels.map((w) => w[1]), 20))).toFixed(2)})`);
    if (V.beacon) V.beacon.setAttribute("fill", inRanges(o.beacon, t) && Math.sin(t * 12) > 0 ? "#ffb12a" : "#b8742a");
    if (V.blue) { const on2 = inRanges(o.beacon, t); V.blue.forEach((B, k) => { const lit3 = on2 && Math.sin(t * 12 + k * Math.PI) > 0; B.lamp.setAttribute("fill", lit3 ? "#8fd0ff" : "#2f5fb0"); B.halo.setAttribute("opacity", lit3 ? 0.35 : 0); }); }
    if (V.rearIn) { const v = keyAt(o.rear, t, 0), w = 46 * v; V.rearIn.setAttribute("opacity", v > 0.02 ? 1 : 0); V.rearLeaf.setAttribute("opacity", v > 0.02 ? 1 : 0); V.rearLeaf.setAttribute("d", `M-160,-168 L${(-160 - w).toFixed(1)},${(-162 + 4 * v).toFixed(1)} L${(-160 - w).toFixed(1)},${(-28 - 4 * v).toFixed(1)} L-160,-22 Z`); }
    if (V.roof) { const fr = (o.flash || []).find(([a, b]) => t >= a && t < b), lit2 = fr ? codeOn(t, fr[0], fr[2] || 1) : false; V.roof.forEach((R) => { R.lamp.setAttribute("fill", lit2 ? "#fffbe6" : "#cfd3d6"); R.halo.setAttribute("opacity", lit2 ? 0.32 : 0); R.halo2.setAttribute("opacity", lit2 ? 0.6 : 0); }); }
    if (V.rotor) { const [rx, ry, rl] = M.rotor, w = inRanges(o.run, t) || !o.run ? Math.cos(t * 40) : 1; V.rotor.setAttribute("d", `M${(rx - rl * w).toFixed(1)},${ry} L${(rx + rl * w).toFixed(1)},${ry}`); }
    if (V.ramp) { // the rear ramp turns about its bottom hinge: shut = standing up, open = sloping down to the ground
      const v = keyAt(o.ramp, t, 0), [hx, hy] = M.rampHinge, phi = v * Math.acos(hy / M.rampLen);
      const d = `M${hx},${hy} L${(hx - Math.sin(phi) * M.rampLen).toFixed(1)},${(hy - Math.cos(phi) * M.rampLen).toFixed(1)}`;
      V.ramp.setAttribute("d", d); V.rampInk.setAttribute("d", d);
    }
    if (M.exhaustBack) { V.puffs.forEach((p, k) => { const age = (t * 1.2 + k / 4) % 1; p.setAttribute("cx", (M.exhaust[0] - age * 220).toFixed(1)); p.setAttribute("cy", (M.exhaust[1] - age * 10).toFixed(1)); p.setAttribute("r", (14 + age * 46).toFixed(1)); p.setAttribute("fill", "#d9dde0"); p.setAttribute("opacity", run ? (0.38 * (1 - age)).toFixed(3) : 0); }); V.g.setAttribute("opacity", on ? 1 : 0); return; }
    V.puffs.forEach((p, k) => { const age = (t * 1.4 + k / 4) % 1; p.setAttribute("cx", (M.exhaust[0] - age * 30).toFixed(1)); p.setAttribute("cy", (M.exhaust[1] - age * 16).toFixed(1)); p.setAttribute("r", (3 + age * 8).toFixed(1)); p.setAttribute("opacity", run ? (0.6 * (1 - age)).toFixed(3) : 0); });
    V.g.setAttribute("opacity", on ? 1 : 0);
  }

  // ---------------------------------------------------------------- boats (H2-E006, 2026-10-21; rig units, bow to the right)
  // object { type:"boat", id, kind: "launch"|"lifeboat"|"cruiser"|"rowboat"|"trawler"|"ferry", x, y (the WATERLINE under the hull's middle), s?, face?
  //   (1 = bow to the right), color?, glass? (0..1), moves:[{at, dur, to:[x,y], ease?}], run:[[t0,t1]] (engine on: vibration,
  //   exhaust puffs, a white wake astern + a bow wave while it moves), bob?: amp (default 1 = rises/falls and rocks gently on the
  //   swell; 0 = still), tilt?:[[t, deg]] (heel / roll keys, + = clockwise on screen: a capsize lurch), lights?:[[t0,t1]] (nav
  //   lights + lit windows), hang?: { from: [x, y] (davit head: the falls hang straight down to the hooks) | [[x,y],[x,y]] (one
  //   top per fall), until: t (afloat after it), water?: y (default: the lowest y of the moves) }, turn?: [[t, face]] (swing
  //   round to face ±1 around t, e.g. a boat circling with nobody at the wheel), z? }
  // The hull below the waterline is cut away (stage y of the water; while hanging the cut is the water y, so a boat lowered
  // with a `moves` step sinks into it); a thin pale edge runs along the hull at the water. Sorted with the actors at the
  // waterline y. Size = the plate's ground line at the water y (or `s`). Riders: actors with `ride: <boat id>` + `seat`
  // (BOAT[kind].seats), carried and rocked with the hull, drawn just behind it (the hull / roof / wheelhouse hides their lower
  // body; windows show them); `rideOn: [[t0,t1]]` limits it, `rideFace: -1` faces the stern.
  const BOAT = {
    launch: { L: 380, lw: 3, color: "#1f2f5a", wl: [-180, 176], keel: 30, sway: 1, vRef: 70, exhaust: [-184, -26], navR: 4.2,
      seats: { helm: [-50, -14], bow: [126, -32], stern: [-150, -16], sit1: [-96, -16], sit2: [16, -16] }, sit: ["sit1", "sit2"],
      hands: { helm: [[16, -62], [18.5, -63]] }, hooks: [[-110, -126], [80, -60]], nav: [[-62, -152, "#fff6d8"], [-16, -130, "#3fd17a"]] },
    // partly enclosed lifeboat (owner 2026-10-21, replaces the totally enclosed one): short white canopies over the bow and the
    // stern helm, a long OPEN cockpit amidships behind a low gunwale (riders show from the waist up), oars at row1 / row2
    lifeboat: { L: 450, lw: 3, color: "#f26b1d", roof: "#f4f4f0", wl: [-218, 220], keel: 36, sway: 1, vRef: 50, exhaust: [-224, -58], navR: 4.6,
      seats: { helm: [-150, -8], mid1: [-100, -24], mid2: [-58, -24], mid3: [-16, -24], row1: [36, -24], row2: [82, -24], lean: [20, -8] },
      sit: ["mid1", "mid2", "mid3", "row1", "row2"], alias: { hatch: "helm", hatch2: "mid1", inside1: "mid2", inside2: "mid3" },
      hands: { helm: [[15, -58], [17, -59]] }, handsIdle: true, oars: ["row1", "row2"], faceAft: ["row1", "row2"], lock: -16, leanSeat: "lean",
      gun: (x) => -44 - (x < 0 ? 8 : 16) * (x / 226) * (x / 226), // the gunwale (sheer) line
      hooks: [[-198, -104], [160, -113]], nav: [[-200, -106, "#fff6d8"]] },
    // H2-E014 rev 2: a small white river cabin cruiser (≈ 9 m): flared bow, navy boot stripe + red sheer line, forward cabin
    // with ports and a raked windscreen, open cockpit aft under a navy canopy, helm console, bow rail, stern pennant, fenders
    cruiser: { L: 460, lw: 3, color: "#f4f4f0", boot: "#1f2f5a", wl: [-216, 200], keel: 28, sway: 1, vRef: 60, exhaust: [-222, -20], navR: 4,
      seats: { helm: [-62, -16], bow: [150, -40], stern: [-170, -18], sit1: [-130, -18] }, sit: ["sit1"],
      hands: { helm: [[-40, -66], [-38, -67]] }, hooks: [[-120, -132], [80, -108]], nav: [[-112, -140, "#fff6d8"], [150, -66, "#3fd17a"]] },
    // H2-E016 (lawyer): a small open aluminium rowing boat (≈ 4 m): low sheer rising to the bow, square transom, riveted seam,
    // one rower amidships facing aft (row) + bow / stern seats; riders show from the waist up; oars only while `row` runs
    rowboat: { L: 240, lw: 2.6, color: "#a9b2ba", wl: [-114, 112], keel: 14, sway: 1.3, vRef: 30, exhaust: [-118, -20], navR: 3,
      seats: { row: [-4, -8], bow: [70, -10], stern: [-78, -8] }, sit: ["row", "bow", "stern"], alias: { helm: "stern", sit1: "bow" },
      handsIdle: true, oars: ["row"], faceAft: ["row"], lock: -14,
      gun: (x) => -30 - (x > 0 ? 12 : 3) * (x / 120) * (x / 120),
      hooks: [[-90, -40], [90, -48]], nav: [] },
    trawler: { L: 1100, lw: 5, color: "#1f3a30", wl: [-522, 470], keel: 46, sway: 0.6, vRef: 90, exhaust: [164, -352], navR: 7,
      seats: { wheel: [240, -150], deck1: [-120, -58], deck2: [-220, -57], deck3: [-300, -56] },
      hooks: [[-470, -360], [132, -480]], nav: [[132, -490, "#fff6d8"], [338, -270, "#3fd17a"]] },
    ferry: { L: 2500, lw: 9, color: "#f2f2ee", band: "#1f3a6e", wl: [-1236, 1150], keel: 60, sway: 0.15, vRef: 160, exhaust: [-470, -790], navR: 10,
      seats: { deck1: [-200, -560], deck2: [0, -562], deck3: [200, -563] }, hooks: [[-400, -580], [400, -580]], nav: [[620, -846, "#fff6d8"], [800, -612, "#3fd17a"]] },
  };
  const BOAT_DRAW = {
    launch(H, M, o) {
      const col = o.color || M.color, wh = "#f4f4f0";
      H.line("M-128,-118 L-125,-40", wh, 4.6, 2.4);
      H.line("M-62,-122 L-62,-150", "#cfd5da", 2.6, 1.2);
      H.P("M-46,-40 L-45,-70 L-25,-74 L-20,-40 Z", wh);
      H.line("M-26,-76 a7,7 0 1,0 -14,0 a7,7 0 1,0 14,0 M-33,-83 L-33,-69 M-40,-76 L-26,-76", INK, 2.4, 0);
      H.glass("M-5,-50 L-21,-120 L-33,-120 L-18,-50 Z", null, true);
      H.P("M-136,-114 L-20,-123 C-14,-123.6 -12,-126 -14,-128.6 L-134,-121 C-138,-120.4 -139,-116 -136,-114 Z", wh);
      H.P("M-186,-42 C-60,-44 120,-48 198,-60 C188,-30 172,4 150,16 C80,32 -120,32 -180,26 Z", col);
      H.line("M-178,-30 C-60,-32 110,-36 186,-46", shadeHex(col, 1.9), 0, 1.4);
      H.line("M-185,-42 C-60,-44 120,-48 197,-60", wh, M.lw + 2.8, 2.8);
      H.line("M70,-52 L70,-64 L188,-73 L191,-60 M110,-54 L110,-67 M150,-57 L150,-70", "#cfd5da", 2.8, 1.3);
    },
    cruiser(H, M, o) {
      const col = o.color || M.color, boot = o.boot || M.boot, red = o.stripe || "#c8322a", chrome = "#cfd5da";
      // canopy frame + navy canopy over the open cockpit, the helm console with the wheel edge-on
      H.line("M-188,-122 L-198,-46 M-46,-122 L-42,-50", chrome, 4.4, 2.2);
      H.P("M-196,-122 C-156,-138 -78,-140 -36,-128 L-40,-118 C-82,-128 -152,-128 -192,-114 Z", boot);
      H.line("M-186,-121 C-150,-132 -84,-133 -46,-125", shadeHex(boot, 1.8), 0, 1.6);
      H.P("M-76,-48 L-74,-74 L-52,-77 L-48,-48 Z", col);
      H.line("M-44,-80 a8,8 0 1,0 -16,0 a8,8 0 1,0 16,0", INK, 2.4, 0);
      // forward cabin: white house, three ports, raked windscreen, a roof grab rail
      H.P("M-34,-48 L-30,-100 Q-28,-108 -20,-108 L84,-108 C108,-108 130,-94 150,-66 L154,-58 C100,-54 30,-50 -34,-48 Z", col);
      H.glass("M98,-102 C114,-100 128,-90 140,-72 L102,-72 Q98,-72 98,-76 Z", null, false);
      for (const x of [-14, 22, 58]) H.glass(`M${x},-92 L${x + 26},-92 Q${x + 30},-92 ${x + 30},-88 L${x + 30},-78 Q${x + 30},-74 ${x + 26},-74 L${x},-74 Q${x - 4},-74 ${x - 4},-78 L${x - 4},-88 Q${x - 4},-92 ${x},-92 Z`, null, false);
      H.line("M-18,-114 L-18,-108 M70,-114 L70,-108 M-24,-114 L76,-114", chrome, 3.8, 1.8);
      // hull: white topsides, red sheer line, navy boot stripe at the water, the gunwale edge
      H.P("M-224,-46 C-80,-48 120,-54 228,-74 C220,-40 200,-6 172,14 C90,30 -140,30 -214,22 Q-228,8 -224,-46 Z", col);
      H.P("M-219,-4 C-80,-5 100,-7 194,-11 C188,-2 182,5 176,9 C90,24 -140,24 -214,18 Z", boot, 0);
      H.line("M-219,-4 C-80,-5 100,-7 194,-11", INK, 1.6, 0);
      H.line("M-222,-34 C-80,-36 120,-42 222,-60", red, 0, 3.2);
      H.line("M-225,-46 C-80,-48 120,-54 227,-74", col, M.lw + 2.8, 2.8);
      // bow rail, stern pennant (no marks), two fenders
      H.line("M64,-58 L64,-70 L212,-84 L216,-72 M110,-61 L110,-74 M160,-66 L160,-79", chrome, 2.8, 1.3);
      H.line("M-218,-46 L-228,-100", "#8a8f94", 3.4, 1.6);
      H.P("M-228,-100 L-200,-94 L-228,-86 Z", red, 2);
      for (const x of [-150, -10]) H.P(`M${x - 6},-40 Q${x - 6},-46 ${x},-46 Q${x + 6},-46 ${x + 6},-40 L${x + 6},-24 Q${x + 6},-18 ${x},-18 Q${x - 6},-18 ${x - 6},-24 Z`, "#e9e9e4", 2);
    },
    lifeboat(H, M, o) {
      const col = o.color || M.color, roof = o.roofColor || M.roof, gy = M.gun, f1 = (v) => v.toFixed(1);
      const sheer = (x0, x1, dy, n) => { let d = ""; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; d += `${i ? " L" : "M"}${f1(x)},${f1(gy(x) + dy)}`; } return d; };
      const port = (cx, cy, r) => `M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0 Z`;
      // stern hood over the helm, with a porthole; the helm console (wheel seen edge-on, compass binnacle on top)
      H.P("M-168,-48 L-168,-90 C-170,-101 -184,-106 -200,-104 C-216,-101 -227,-86 -226,-53 Z", roof);
      H.glass(port(-196, -84, 6));
      H.line("M-168,-90 L-168,-48", shadeHex(roof, 0.78), 0, 2);
      H.P("M-127,-46 L-127,-62 L-110,-62 L-110,-46 Z", roof);
      H.P("M-124,-62 C-124,-71 -113,-71 -113,-62 Z", "#3a3f44", 2);
      H.glass("M-122.5,-63 C-122.5,-69 -114.5,-69 -114.5,-63 Z", "#bfe3ee", true);
      H.line("M-133,-66 L-127,-64", INK, 3, 0);
      H.line("M-133,-75.5 C-129.6,-75.5 -129.6,-56.5 -133,-56.5 C-136.4,-56.5 -136.4,-75.5 -133,-75.5 Z", "#8a5a33", 4.6, 2.2);
      // bow canopy (≈ the first quarter), two portholes, a dark rim along its open aft end
      H.P("M116,-49 L116,-98 C118,-110 136,-114 160,-113 C196,-111 222,-94 229,-61 Z", roof);
      H.glass(port(150, -93, 6.5) + " " + port(184, -88, 6.5));
      H.line("M116,-98 L116,-49", shadeHex(roof, 0.7), 0, 2.4);
      // hull: orange, rounded stern, raised bow; white rubbing strake under the gunwale, grab-line festoons, gunwale cap
      H.P(`M-224,${f1(gy(-224))} C-228,-16 -214,18 -190,28 C-100,38 100,38 192,26 C216,14 232,-22 228,${f1(gy(228))} ` + sheer(228, -224, 0, 32).replace(/^M/, "L") + " Z", col);
      H.line("M-212,8 C-100,-2 100,-2 214,-8", shadeHex(col, 1.3), 0, 1.4);
      let gl = ""; for (let x = -186; x < 180; x += 61) { const a = gy(x) + 30, b = gy(x + 61) + 30; gl += `M${x},${f1(a)} Q${x + 30.5},${f1((a + b) / 2 + 9)} ${x + 61},${f1(b)} `; }
      H.line(gl, "#ece6d6", 3.6, 1.7);
      H.line(sheer(-219, 225, 15, 32), "#f4f4f0", M.lw + 6.5, 6.5);
      H.line(sheer(-223, 227, 0, 32), shadeHex(col, 0.72), M.lw + 3, 3);
      // rowlocks on the gunwale beside the rowing seats
      for (const sk of M.oars) { const x = M.seats[sk][0] + M.lock, y = gy(x); H.line(`M${x - 4},${f1(y - 7)} L${x - 4},${f1(y)} L${x + 4},${f1(y)} L${x + 4},${f1(y - 7)}`, "#6a7076", 4.2, 2); }
    },
    rowboat(H, M, o) {
      const col = o.color || M.color, gy = M.gun, f1 = (v) => v.toFixed(1);
      const sheer = (x0, x1, dy, n) => { let d = ""; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; d += `${i ? " L" : "M"}${f1(x)},${f1(gy(x) + dy)}`; } return d; };
      // the far side's inner wall (seen over the near gunwale toward the bow), then the hull: square transom, curved keel, raised bow
      H.P(`M60,${f1(gy(60))} L118,${f1(gy(118) - 3)} L114,${f1(gy(114) + 6)} L60,${f1(gy(60) + 5)} Z`, shadeHex(col, 0.72), 1.6);
      H.P(`M-118,${f1(gy(-118))} L-116,8 C-60,16 50,16 92,8 C110,2 120,-14 122,${f1(gy(122))} ` + sheer(122, -118, 0, 24).replace(/^M/, "L") + " Z", col);
      H.line("M-114,-6 C-60,0 50,0 104,-6", shadeHex(col, 0.8), 0, 1.4);
      let rv = ""; for (let x = -104; x <= 96; x += 16) rv += `M${x},${f1(gy(x) + 8)} l0.01,0 `;
      H.line(rv, shadeHex(col, 0.6), 0, 2.2);
      H.line(sheer(-118, 122, 0, 24), shadeHex(col, 0.62), M.lw + 2.2, 2.4);
      H.line(`M-118,${f1(gy(-118))} L-116,8`, shadeHex(col, 0.62), 0, 2);
      for (const sk of M.oars) { const x = M.seats[sk][0] + M.lock, y = gy(x); H.line(`M${x - 3},${f1(y - 6)} L${x - 3},${f1(y)} L${x + 3},${f1(y)} L${x + 3},${f1(y - 6)}`, "#6a7076", 3.6, 1.8); }
    },
    trawler(H, M, o) {
      const col = o.color || M.color, wh = "#f2f2ee";
      H.line("M132,-260 L132,-484 M102,-430 L162,-430", wh, 9, 5);
      H.line("M-520,-80 L-500,-360 L-436,-360 L-424,-80", "#e3b53a", 13, 7.5);
      el("circle", { cx: -370, cy: -146, r: 36, fill: "#3a3f44", stroke: INK, "stroke-width": M.lw }, H.g);
      el("circle", { cx: -370, cy: -146, r: 25, fill: "#4f7f5a", stroke: INK, "stroke-width": 2.4 }, H.g);
      el("circle", { cx: -370, cy: -146, r: 7, fill: "#8e959b", stroke: INK, "stroke-width": 2 }, H.g);
      const win = "M166,-258 L216,-260 L216,-212 L166,-210 Z M228,-260 L280,-262 L280,-214 L228,-212 Z M292,-262 L318,-263 L330,-216 L292,-214 Z";
      H.P("M146,-70 L146,-286 L322,-294 L352,-70 Z " + win, wh).setAttribute("fill-rule", "evenodd");
      H.glass(win);
      H.P("M136,-282 L328,-292 L336,-304 L132,-294 Z", wh);
      H.P("M152,-294 L150,-346 L177,-348 L178,-294 Z", "#2b2f33");
      H.P("M-540,-92 C-200,-92 300,-110 560,-176 C540,-100 500,-20 430,20 C200,46 -300,46 -500,30 C-530,10 -542,-40 -540,-92 Z", col);
      H.line("M-520,-56 C-200,-58 300,-74 520,-120", shadeHex(col, 1.9), 0, 2);
      H.line("M-538,-92 C-200,-92 300,-110 556,-175", wh, M.lw + 3.6, 3.6);
    },
    ferry(H, M, o) {
      const col = o.color || M.color, band = o.bandColor || M.band, dark = "#2d4660";
      H.line("M620,-650 L620,-846 M590,-790 L650,-790", INK, 8, 0);
      H.P("M-560,-556 L-540,-770 L-400,-770 L-380,-556 Z", col);
      H.P("M-545,-728 L-540,-770 L-400,-770 L-396,-728 Z", band);
      const row = (x0, x1, step, w, y0, y1) => { let d = ""; for (let x = x0; x <= x1; x += step) d += `M${x},${y0} L${x + w},${y0} L${x + w},${y1} L${x},${y1} Z `; return d; };
      H.P("M-1000,-240 L-1000,-420 L940,-430 L1040,-250 Z", col);
      H.glass(row(-960, 880, 64, 36, -392, -350), dark);
      H.P("M-700,-410 L-700,-560 L700,-566 L760,-410 Z", col);
      H.glass(row(-660, 620, 72, 40, -526, -484), dark);
      H.P("M440,-560 L440,-652 L760,-658 L802,-560 Z", col);
      H.glass("M466,-634 L768,-640 L782,-598 L466,-596 Z", dark);
      let rail = "M-700,-612 L436,-616"; for (let x = -680; x <= 420; x += 110) rail += ` M${x},-562 L${x},-613`;
      H.line(rail, col, 5, 2.2);
      H.P("M-1250,-250 L-1236,30 C-600,48 600,48 1120,30 C1200,10 1240,-120 1262,-280 C600,-268 -600,-262 -1250,-250 Z", col);
      H.P("M-1238,-70 C-600,-68 600,-70 1212,-86 C1196,-40 1176,0 1150,22 L-1236,22 Z", band, 0);
      H.line("M-1250,-250 L-1236,30 C-600,48 600,48 1120,30 C1200,10 1240,-120 1262,-280", INK, M.lw, 0);
      H.line("M-1240,-180 C-600,-176 600,-182 1230,-200", shadeHex(col, 0.78), 0, 3);
    },
  };
  function makeBoat(svg, o, id) {
    const M = BOAT[o.kind || "launch"] || BOAT.launch, g = el("g", {}, svg), B = { g, M, glass: [], nav: [], puffs: [], wake: [] };
    const cid = String(id || "boat").replace(/[^a-zA-Z0-9_-]/g, "") + "wl", defs = el("defs", {}, g), cp = el("clipPath", { id: cid }, defs);
    B.cut = el("rect", { x: -20000, y: -20000, width: 40000, height: 0 }, cp);
    B.falls = el("path", { fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, g);
    B.blocks = el("path", { fill: "#2b2f33", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    // circling / trail wake (H2-E014 rev 2): a curved foam trail along the path just sailed, drawn under the hull
    if (o.circle || o.trail) { const tg = el("g", {}, g); B.trail = Array.from({ length: 28 }, () => el("path", { fill: "none", stroke: "#eef6f8", "stroke-linecap": "butt", "stroke-linejoin": "round", opacity: 0 }, tg)); }
    const clipG = el("g", { "clip-path": `url(#${cid})` }, g);
    B.hull = el("g", {}, clipG);
    const H = { g: B.hull,
      P: (d, fill, w) => el("path", { d, fill, stroke: w === 0 ? "none" : INK, "stroke-width": w ?? M.lw, "stroke-linejoin": "round", "stroke-linecap": "round" }, B.hull),
      line: (d, col, wi, wc) => { if (wi) el("path", { d, fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, B.hull); if (wc) el("path", { d, fill: "none", stroke: col, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, B.hull); },
      glass: (d, fill, noLight) => { const p = el("path", { d, fill: fill || "#8fb3c4", "fill-opacity": fill ? 0.95 : o.glass ?? 0.4, stroke: INK, "stroke-width": M.lw * 0.7, "stroke-linejoin": "round" }, B.hull); p._f = fill || "#8fb3c4"; p._a = fill ? 0.95 : o.glass ?? 0.4; if (!noLight) B.glass.push(p); return p; } };
    (BOAT_DRAW[o.kind || "launch"] || BOAT_DRAW.launch)(H, M, o);
    // oars (lifeboat row1 / row2): shaft from the rower's fists through the rowlock down to the blade in the water (in front
    // of the hull side, cut at the water line); drawn only while that rider rows
    if (M.oars) B.oars = M.oars.map((seat) => ({ seat, ink: el("path", { fill: "none", stroke: INK, "stroke-width": 5.6, "stroke-linecap": "round" }, B.hull),
      wood: el("path", { fill: "none", stroke: "#c99a5c", "stroke-width": 2.8, "stroke-linecap": "round" }, B.hull),
      blade: el("path", { fill: "#c99a5c", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, B.hull) }));
    const r = M.navR || 5;
    for (const [nx, ny, c] of M.nav) B.nav.push([el("circle", { cx: nx, cy: ny, r: r * 2.6, fill: c, opacity: 0 }, B.hull), el("circle", { cx: nx, cy: ny, r, fill: "#9aa1a7", stroke: INK, "stroke-width": M.lw * 0.5 }, B.hull), c]);
    for (let k = 0; k < 4; k++) B.puffs.push(el("circle", { r: 4, fill: "#5a5a5e", opacity: 0 }, B.hull));
    B.foam = el("g", {}, g);
    B.band = [0, 1, 2, 3].map(() => el("path", { fill: "#eef6f8", opacity: 0 }, B.foam));
    B.edge = el("path", { fill: "none", stroke: "#e2f1f6", "stroke-linecap": "round", opacity: 0.9 }, B.foam);
    B.wash = el("ellipse", { fill: "#f4f8fa", opacity: 0 }, B.foam);
    for (let k = 0; k < 9; k++) B.wake.push(el("ellipse", { fill: "#f7fafb", opacity: 0 }, B.foam));
    B.bowLine = el("path", { fill: "none", stroke: "#f4f8fa", "stroke-linecap": "round", opacity: 0 }, B.foam);
    B.bowWave = el("path", { fill: "#f4f8fa", stroke: "#cfe3ea", "stroke-width": 1, opacity: 0 }, B.foam);
    return B;
  }
  // boat field turn: [[t, face]] (H2-E014 rev 2) — the hull swings round to the new heading over 1.2 s around each t (it narrows
  // to end-on and widens again the other way: a boat turning, seen side-on); keys in time order
  function boatTurn(o, t) {
    let f = o.face || 1;
    for (const [tk, fv] of o.turn) f = lerp(f, fv, smooth(seg(t, tk - 0.6, tk + 0.6)));
    return Math.abs(f) < 0.04 ? (f < 0 ? -0.04 : 0.04) : f;
  }
  // boat field circle (H2-E014 rev 2): { cx, cy, rx, ry, period (s per lap), phase? (0..1), dir? (1 | -1) } — the boat goes round a
  //   flat ellipse on the water (rx across, ry = the depth squash); broadside on the near / far side, end-on at the left / right
  //   ends, where it swings through; the hull never gets thinner than 20 % (bow / stern seen almost head-on); heel? (deg,
  //   default 4: the lean into the turn, seen when it is end-on)
  function boatXY(o, t) {
    if (!o.circle) return tractorAt(o, t);
    const C = o.circle, th = 2 * Math.PI * ((C.phase || 0) + (C.dir || 1) * t / (C.period || 20));
    return [C.cx + C.rx * Math.cos(th), C.cy + C.ry * Math.sin(th)];
  }
  function circleFace(o, t) {
    const C = o.circle, th = 2 * Math.PI * ((C.phase || 0) + (C.dir || 1) * t / (C.period || 20)), f = -(C.dir || 1) * Math.sin(th);
    return (f < 0 ? -1 : 1) * (0.2 + 0.8 * Math.abs(f));
  }
  // the heel into the turn: the boat leans toward the circle's centre — seen as a roll when it is end-on (at the ends)
  const circleHeel = (o, t) => { const C = o.circle; return C ? -(C.heel ?? 4) * Math.cos(2 * Math.PI * ((C.phase || 0) + (C.dir || 1) * t / (C.period || 20))) : 0; };
  // where the boat is now: waterline point (x, y with the swell), water y (wy), size, roll; pure in t (riders use it too)
  function boatPose(o, t, S) {
    const M = BOAT[o.kind || "launch"] || BOAT.launch, [x, y] = boatXY(o, t), f = o.circle ? circleFace(o, t) : o.turn ? boatTurn(o, t) : o.face || 1, Hg = o.hang;
    const hanging = !!Hg && t < (Hg.until ?? 1e9);
    const water = Hg ? Hg.water ?? Math.max(o.y, ...(o.moves || []).map((m) => m.to[1])) : y;
    const s = o.s || scaleAt(S.plate, Hg ? water : y), ph = (hash(String(o.id || o.kind || "boat")) % 628) / 100;
    const amp = hanging ? 0 : (o.bob ?? 1) * M.sway, run = inRanges(o.run, t), vib = run ? Math.sin(t * 70) * 0.5 : 0;
    const dy = (amp * 2.6 * Math.sin(t * 1.8 + ph) + vib) * s;
    const rot = amp * 1.2 * Math.sin(t * 1.3 + ph * 1.7) + keyAt(o.tilt, t, 0) + circleHeel(o, t) + (hanging ? 0.6 * Math.sin(t * 1.2 + ph) : 0);
    // speed: along x (a circling boat: over the ground, the depth squash undone)
    const [xp, yp] = boatXY(o, o.circle ? t - 0.1 : Math.max(0, t - 0.1)), C0 = o.circle;
    const v = t > 0.1 || C0 ? (C0 ? Math.hypot(x - xp, ((y - yp) * C0.rx) / Math.max(1, C0.ry)) : Math.abs(x - xp)) / 0.1 / s : 0;
    // rowing (lifeboat `row`): while it moves, the hull surges ahead on each drive and eases on the recovery
    const rw = hanging ? null : rowAt(o, t), surge = rw ? -f * s * 3.2 * Math.cos(2 * Math.PI * rw.ph) * rw.env * clamp(v / 8, 0, 1) : 0;
    return { x: x + surge, y: y + dy, wy: hanging ? water : y, s, f, rot, run, v, hanging, M, rowing: !!rw };
  }
  // boat field row: [[t0,t1]] — the rowers (row1 / row2 riders) row from t0 at rowRate strokes a second (default 0.55)
  function rowAt(o, t) {
    for (const [a, b] of o.row || []) if (t >= a && t < b) { const rate = o.rowRate || 0.55; return { t0: a, rate, ph: (t - a) * rate, env: smooth(seg(t, a, a + 0.5)) * (1 - smooth(seg(t, b - 0.5, b))) }; }
    return null;
  }
  const boatPt = (bp, q) => { const a = bp.rot * D2R, px = bp.f * q[0] * bp.s, py = q[1] * bp.s; return [bp.x + px * Math.cos(a) - py * Math.sin(a), bp.y + px * Math.sin(a) + py * Math.cos(a)]; };
  function drawBoat(B, o, t, on, S) {
    const bp = boatPose(o, t, S), M = B.M, s = bp.s, f = bp.f, L = M.L, wy = bp.wy;
    o._z = o.z ?? wy;
    B.hull.setAttribute("transform", `translate(${bp.x.toFixed(2)},${bp.y.toFixed(2)}) rotate(${bp.rot.toFixed(2)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
    B.cut.setAttribute("height", (wy + 20000).toFixed(1));
    const lit = inRanges(o.lights, t);
    B.glass.forEach((p) => { p.setAttribute("fill", lit ? "#ffd98a" : p._f); p.setAttribute("fill-opacity", lit ? 0.6 : p._a); });
    B.nav.forEach(([halo, dot, c]) => { halo.setAttribute("opacity", lit ? 0.3 : 0); dot.setAttribute("fill", lit ? c : "#9aa1a7"); });
    // falls from the davit while hanging: straight wires up from the two roof hooks, a small block at each hook
    if (o.hang && bp.hanging) {
      const fr = o.hang.from || [bp.x, bp.y - 300 * s], two = Array.isArray(fr[0]);
      const hk = M.hooks.map((h) => boatPt(bp, h)).sort((a, b) => a[0] - b[0]), tops = two ? fr.slice().sort((a, b) => a[0] - b[0]) : hk.map((h) => [h[0], fr[1]]);
      B.falls.setAttribute("d", hk.map((h, i) => `M${h[0].toFixed(1)},${h[1].toFixed(1)} L${tops[i][0].toFixed(1)},${tops[i][1].toFixed(1)}`).join(" "));
      B.falls.setAttribute("stroke-width", Math.max(1.4, 2.4 * s).toFixed(2));
      const b = 5 * s; B.blocks.setAttribute("d", hk.map((h) => `M${(h[0] - b).toFixed(1)},${(h[1] - 3 * b).toFixed(1)} L${(h[0] + b).toFixed(1)},${(h[1] - 3 * b).toFixed(1)} L${(h[0] + b).toFixed(1)},${(h[1] - b).toFixed(1)} L${(h[0] - b).toFixed(1)},${(h[1] - b).toFixed(1)} Z`).join(" "));
    } else { B.falls.setAttribute("d", ""); B.blocks.setAttribute("d", ""); }
    // water edge along the hull, wake astern, bow wave
    const inWater = boatPt(bp, [0, M.keel])[1] > wy + 1, xs = boatPt(bp, [M.wl[0], 0])[0], xb = boatPt(bp, [M.wl[1], 0])[0];
    const lo = Math.min(xs, xb), hi = Math.max(xs, xb);
    B.edge.setAttribute("d", inWater ? `M${lo.toFixed(1)},${wy.toFixed(1)} Q${((lo + hi) / 2).toFixed(1)},${(wy + 1.4 * s).toFixed(1)} ${hi.toFixed(1)},${wy.toFixed(1)}` : "");
    B.edge.setAttribute("stroke-width", Math.max(1.2, L * 0.006 * s).toFixed(2));
    const k = clamp(bp.v / (M.vRef || 60), 0, 1), wakeOn = (bp.run || (bp.rowing && k > 0.05)) && inWater && on;
    B.wash.setAttribute("cx", (xs - f * 0.02 * L * s).toFixed(1)); B.wash.setAttribute("cy", (wy + 0.004 * L * s).toFixed(1));
    B.wash.setAttribute("rx", ((0.05 + 0.006 * Math.sin(t * 9)) * L * s).toFixed(1)); B.wash.setAttribute("ry", (0.011 * L * s).toFixed(1)); B.wash.setAttribute("opacity", wakeOn ? 0.85 : 0);
    // the wake: a flat foam band on the water astern, widening and fading, with foam patches drifting back along it
    const len = (0.14 + 0.55 * k) * L * s * (bp.run ? 1 : 0.45), Ls = L * s; // rowing only: a short wake
    B.band.forEach((p, j) => {
      const a = j / 4, b = (j + 1) / 4, wA = (0.005 + 0.014 * a) * Ls, wB = (0.005 + 0.014 * b) * Ls, xA = xs - f * a * len, xB = xs - f * b * len;
      p.setAttribute("d", `M${xA.toFixed(1)},${(wy - 0.4 * wA).toFixed(1)} L${xB.toFixed(1)},${(wy - 0.4 * wB).toFixed(1)} L${xB.toFixed(1)},${(wy + wB).toFixed(1)} L${xA.toFixed(1)},${(wy + wA).toFixed(1)} Z`);
      p.setAttribute("opacity", wakeOn && !B.trail ? (0.55 * (1 - a)).toFixed(3) : 0);
    });
    if (B.trail) { // the foam trail: the stern's path over the last few seconds, widening and fading with age
      const n = B.trail.length, span = o.circle ? (o.circle.period || 20) * 0.4 : 4, dt = span / n, Ls0 = L * s;
      const sternAt = (tt) => { const q = boatPose(o, tt, S); return [q.x - q.f * 0.42 * L * q.s, q.wy]; };
      let prev = sternAt(t);
      B.trail.forEach((p, i) => {
        const age = (i + 1) / n, cur = sternAt(t - (i + 1) * dt);
        p.setAttribute("d", `M${prev[0].toFixed(1)},${prev[1].toFixed(1)} L${cur[0].toFixed(1)},${cur[1].toFixed(1)}`);
        p.setAttribute("stroke-width", Math.max(1, (0.02 + 0.075 * age) * Ls0).toFixed(2));
        p.setAttribute("opacity", wakeOn ? (0.6 * Math.pow(1 - age, 1.6)).toFixed(3) : 0);
        prev = cur;
      });
    }
    B.wake.forEach((p, i) => {
      const u = (t * 0.45 + i / B.wake.length) % 1, j = (i * 0.618) % 1, xx = xs - f * u * len, yy = wy + (0.002 + 0.008 * u) * Ls * (j - 0.3);
      p.setAttribute("cx", xx.toFixed(1)); p.setAttribute("cy", yy.toFixed(1));
      p.setAttribute("rx", Math.max(1.5, (0.012 + 0.02 * u) * Ls * (0.7 + 0.6 * j)).toFixed(1)); p.setAttribute("ry", Math.max(0.8, 0.004 * Ls * (1 + u)).toFixed(1));
      p.setAttribute("opacity", wakeOn && !B.trail ? (0.85 * Math.pow(1 - u, 1.3)).toFixed(3) : 0);
    });
    const bl = 0.32 * Ls * k;
    B.bowLine.setAttribute("d", `M${xb.toFixed(1)},${(wy - 0.003 * Ls).toFixed(1)} Q${(xb - f * bl * 0.5).toFixed(1)},${(wy - 0.008 * Ls).toFixed(1)} ${(xb - f * bl).toFixed(1)},${(wy - 0.001 * Ls).toFixed(1)}`);
    B.bowLine.setAttribute("stroke-width", Math.max(1, 0.008 * Ls).toFixed(2)); B.bowLine.setAttribute("opacity", on && inWater && k > 0.05 ? (0.8 * k).toFixed(3) : 0);
    const bw = 0.09 * L * s, bh = 0.045 * L * s * k;
    B.bowWave.setAttribute("d", `M${(xb - f * bw).toFixed(1)},${wy.toFixed(1)} Q${(xb + f * 0.1 * bw).toFixed(1)},${(wy - 1.6 * bh).toFixed(1)} ${(xb + f * 0.38 * bw).toFixed(1)},${(wy + 0.3 * bh).toFixed(1)} Q${(xb - f * 0.1 * bw).toFixed(1)},${(wy - 0.3 * bh).toFixed(1)} ${(xb - f * bw).toFixed(1)},${wy.toFixed(1)} Z`);
    B.bowWave.setAttribute("opacity", on && inWater && k > 0.05 ? (0.92 * k).toFixed(3) : 0);
    // exhaust (boat units: drifts aft and up)
    B.puffs.forEach((p, i) => { const age = (t * 1.3 + i / 4) % 1; p.setAttribute("cx", (M.exhaust[0] - age * 0.05 * L).toFixed(1)); p.setAttribute("cy", (M.exhaust[1] - age * 0.03 * L).toFixed(1)); p.setAttribute("r", ((0.008 + 0.02 * age) * L).toFixed(1)); p.setAttribute("opacity", bp.run ? (0.55 * (1 - age)).toFixed(3) : 0); });
    // oars: the rider's fists (stage px, drawn this frame) back into boat units; the shaft runs straight from the fists through
    // the rowlock to the blade — in the water on the drive, lifted clear on the recovery (from the rider's row phase)
    if (B.oars) B.oars.forEach((O) => {
      const A = (S.list || []).find((a) => a.cur && a.cur.boatId === o.id && a.cur.boatSeat === O.seat && !a.cur.hidden && a.handPx);
      const c = A && A.cur.cyc && A.cur.cyc.name === "row" ? A.cur.cyc : null;
      if (!c || !on) { O.ink.setAttribute("d", ""); O.wood.setAttribute("d", ""); O.blade.setAttribute("d", ""); return; }
      const a = -bp.rot * D2R, loc = (q) => { const dx = q[0] - bp.x, dy = q[1] - bp.y; return [(dx * Math.cos(a) - dy * Math.sin(a)) / (f * s), (dx * Math.sin(a) + dy * Math.cos(a)) / s]; };
      const h0 = loc(A.handPx[0]), h1 = loc(A.handPx[1]), Hd = [(h0[0] + h1[0]) / 2, (h0[1] + h1[1]) / 2];
      const rx = M.seats[O.seat][0] + M.lock, R = [rx, M.gun(rx) - 4];
      const p = ((((t - c.t0) * (c.rate || 1)) % 1) + 1) % 1, inW = smooth(seg(p, 0, 0.07)) * (1 - smooth(seg(p, 0.4, 0.52)));
      const Wy = lerp(-9, 18, inW), kk = clamp((Wy - R[1]) / Math.max(6, R[1] - Hd[1]), 1, 6), W = [R[0] + (R[0] - Hd[0]) * kk, Wy];
      const dl = Math.hypot(W[0] - Hd[0], W[1] - Hd[1]) || 1, ux = (W[0] - Hd[0]) / dl, uy = (W[1] - Hd[1]) / dl, H0 = [Hd[0] - ux * 5, Hd[1] - uy * 5];
      const d = `M${H0[0].toFixed(1)},${H0[1].toFixed(1)} L${W[0].toFixed(1)},${W[1].toFixed(1)}`;
      O.ink.setAttribute("d", d); O.wood.setAttribute("d", d);
      const bw = lerp(4, 6, inW), B0 = [W[0] - ux * 26, W[1] - uy * 26], nx = -uy * bw, ny = ux * bw;
      O.blade.setAttribute("d", `M${(B0[0] + nx * 0.5).toFixed(1)},${(B0[1] + ny * 0.5).toFixed(1)} L${(W[0] + nx).toFixed(1)},${(W[1] + ny).toFixed(1)} Q${(W[0] + ux * 3).toFixed(1)},${(W[1] + uy * 3).toFixed(1)} ${(W[0] - nx).toFixed(1)},${(W[1] - ny).toFixed(1)} L${(B0[0] - nx * 0.5).toFixed(1)},${(B0[1] - ny * 0.5).toFixed(1)} Z`);
    });
    B.g.setAttribute("opacity", on ? 1 : 0);
  }

  // ---------------------------------------------------------------- trains (H2-E011 train conductor, 2026-10-24; rig units: a person = 100)
  // object { type:"train", id, kind: "diesel"|"express"|"sleeper"|"commuter"|"freight_loco", view: "side"|"front", x, y (the RAIL TOP;
  //   side view: x = the FRONT end of the train, the nose; front view: x = the centre of the cab face), s?, face? (side: 1 = front
  //   to the right), cars?, color?, band?, roof?, doorColor?, panel?, stripe?, moves: [{ at, dur, to: [x, y], s?, ease? }],
  //   head: [[t0,t1]] (headlight BLAZING: lamp + huge glare + beam cone ahead; glare: 0..1), dim: [[t0,t1]] (headlights on, no
  //   glare), lights: [[t0,t1]] (every carriage window lit warm + warm spill under the train), cab_lights, dead: true|[[t0,t1]]
  //   (the windows packed with the dead; deadCars: [n…] 1-based, deadFace: 1 front | -1 rear | 0 camera, seen: 0..1),
  //   doors: [{ car (1-based, -1 = last, "all"), door?: 0|1|"both", open: [[t, 0..1]] }], tail: [[t0,t1]] (red tail lamps),
  //   run: [[t0,t1]] (vibration + roof exhaust on diesel / freight), beam?: false, beamLen?, rails?: true, glass?, z? }
  // A carriage ≈ 23 m = 1150–1200 units long, the body 210 units tall above the rail (a train ≈ 3.9 m). Riders: actors with
  // `ride: <train id>` + `seat`: "cab" (behind the front cab window), "rear_cab" (the back cab: a train backing out), "door" (in
  // the first open door of `doors`, else car 1's front door; drawn in front of the body). Front view: "cab" / "cab2" (behind
  // the windscreen, left / right).
  const TRAIN = {
    diesel: { color: "#2f5a3e", roof: "#41474c", door: "#3c6b4b", panel: "#f2c418", stripe: "#e2d8b4", cars: 3, Lc: 1150, nose: "flat", rearCab: true,
      win: 104, winGap: 16, doorsAt: [0.2, 0.8], exhaust: true, cabZone: 200, front: { heads: [[0, -104]], big: 10, markers: [[-50, -72], [50, -72]] }, headSide: [-3, -104] },
    express: { color: "#f2f2ee", roof: "#a3a9ae", door: "#f2f2ee", band: "#23272b", cars: 5, Lc: 1200, nose: "slope", rearCab: true, win: 118, winGap: 14,
      doorsAt: [0.07, 0.93], cabZone: 380, front: { heads: [[-44, -84], [44, -84]], big: 9, markers: [[-56, -60], [56, -60]] }, headSide: [-14, -76] },
    sleeper: { color: "#1f2f5a", loco: "#1a2950", roof: "#383e44", door: "#24366a", stripe: "#c9a85a", panel: "#f2c418", cars: 6, Lc: 1200, locoL: 1000, locoFirst: true,
      nose: "flat", rearCab: false, win: 70, winGap: 80, winY: [-154, -108], doorsAt: [0.06, 0.94], cabZone: 200, front: { heads: [[-46, -86], [46, -86]], big: 9, markers: [[0, -196]] }, headSide: [-2, -86] },
    commuter: { color: "#eef0ee", roof: "#9aa1a7", door: "#2c5aa0", panel: "#f2c418", cars: 4, Lc: 1150, nose: "flat", rearCab: true, win: 110, winGap: 16,
      doorsAt: [0.3, 0.7], cabZone: 200, front: { heads: [[-46, -92], [46, -92]], big: 9, markers: [[-46, -70], [46, -70]] }, headSide: [-3, -92] },
    freight_loco: { color: "#e8761e", loco: "#e8761e", lower: "#5b6166", roof: "#5b6166", cars: 1, Lc: 1150, locoL: 1150, allLoco: true, nose: "loco", rearCab: true,
      axles: 3, cabZone: 200, front: { heads: [[-46, -88], [46, -88]], big: 9, markers: [[-46, -66], [46, -66]], buffers: true }, headSide: [-2, -88] },
  };
  const TR_TOP = -205, TR_BOT = -40, TR_GAP = 26, TR_DOOR = 37, TR_FLOOR = -52, TR_DTOP = -166; // door top ≈ 2 m above the floor
  const trRanges = (v) => (v === true ? [[-1e9, 1e9]] : Array.isArray(v) ? v : null);
  const trRamp = (v, t, a, b) => { let k = 0; for (const [t0, t1] of trRanges(v) || []) if (t >= t0 && t <= t1 + b) k = Math.max(k, Math.min(smooth(clamp((t - t0) / a, 0, 1)), 1 - smooth(clamp((t - t1) / b, 0, 1)))); return k; };
  // end profiles, bottom → top, dx ≤ 0 from the end of the car (sampled curves: one polyline)
  const qPts = (p0, c, p1, n) => Array.from({ length: n }, (_, i) => { const u = (i + 1) / n, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u; return [a * p0[0] + b * c[0] + d * p1[0], a * p0[1] + b * c[1] + d * p1[1]]; });
  const cPts = (p0, c1, c2, p1, n) => Array.from({ length: n }, (_, i) => { const u = (i + 1) / n, v = 1 - u; return [v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0], v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1]]; });
  const TR_END = {
    plain: [[0, TR_BOT], [0, -197], [-2, -202], [-8, TR_TOP]],
    flat: [[0, TR_BOT], [0, -142], ...qPts([0, -142], [-4, -194], [-42, TR_TOP], 8)],
    loco: [[0, TR_BOT], [0, -184], ...qPts([0, -184], [0, TR_TOP], [-20, TR_TOP], 5)],
    slope: [[-54, TR_BOT], ...qPts([-54, TR_BOT], [-4, -42], [0, -64], 5), ...cPts([0, -64], [-20, -110], [-130, -194], [-300, TR_TOP], 14)],
  };
  // how far back from the end the profile reaches the roof (perspective: the roof slab stops there, the end face leans by it)
  const TR_INSET = { plain: 8, flat: 42, loco: 20, slope: 300 };
  const TR_ROOF_INSET = { plain: 8, flat: 48, loco: 24, slope: 430 }; // the roof slab stops a bit earlier (it is seen from above, wider than the profile)
  // the cab side window (a hole: a rider behind it shows) and the cab door, per end type (dx from the end)
  const TR_CAB = {
    flat: { win: [[-122, -178], [-58, -178], [-58, -124], [-122, -124]], door: [-186, -142] },
    loco: { win: [[-104, -182], [-34, -182], [-34, -126], [-104, -126]], door: [-162, -120] },
    slope: { win: [[-92, -134], [-196, -186], [-250, -194], [-252, -150], [-132, -134]], door: [-336, -298] },
  };
  function trainCars(o) {
    const K = TRAIN[o.kind] || TRAIN.diesel, n = Math.max(1, Math.round(o.cars ?? K.cars)), out = [];
    let xa = 0;
    for (let k = 0; k < n; k++) {
      const loco = !!K.allLoco || (!!K.locoFirst && k === 0), L = loco ? K.locoL : K.Lc, xb = xa - L;
      const cabF = loco || k === 0, cabR = loco || (k === n - 1 && K.rearCab);
      const car = { k, xa, xb, L, loco, nf: cabF ? (loco ? "loco" : K.nose) : "plain", nr: cabR ? (loco ? "loco" : K.nose) : "plain", doors: [], wins: [] };
      if (!loco) {
        const zf = cabF ? K.cabZone : 40, zr = cabR ? K.cabZone : 40;
        car.doors = K.doorsAt.map((u) => clamp(xa - L * u, xb + zr + TR_DOOR + 22, xa - zf - TR_DOOR - 22));
        const cuts = car.doors.map((c) => [c - TR_DOOR - 18, c + TR_DOOR + 18]).sort((p, q) => p[0] - q[0]);
        let a = xb + zr + 8; const free = [];
        for (const [c0, c1] of cuts) { if (c0 > a) free.push([a, c0]); a = Math.max(a, c1); }
        if (xa - zf - 8 > a) free.push([a, xa - zf - 8]);
        const w = K.win, g = K.winGap;
        for (const [p, q] of free) { const m = Math.floor((q - p + g) / (w + g)); if (m < 1) continue; const tot = m * w + (m - 1) * g, s0 = p + (q - p - tot) / 2; for (let i = 0; i < m; i++) car.wins.push([s0 + i * (w + g), s0 + i * (w + g) + w]); }
      }
      out.push(car); xa = xb - TR_GAP;
    }
    return out;
  }
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const rrect = (a, y0, b, y1, r) => `M${f1(a + r)},${f1(y0)} L${f1(b - r)},${f1(y0)} Q${f1(b)},${f1(y0)} ${f1(b)},${f1(y0 + r)} L${f1(b)},${f1(y1 - r)} Q${f1(b)},${f1(y1)} ${f1(b - r)},${f1(y1)} L${f1(a + r)},${f1(y1)} Q${f1(a)},${f1(y1)} ${f1(a)},${f1(y1 - r)} L${f1(a)},${f1(y0 + r)} Q${f1(a)},${f1(y0)} ${f1(a + r)},${f1(y0)} Z `;
  const circ = (x, y, r) => `M${f1(x - r)},${f1(y)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z `;
  const polyD = (pts) => "M" + pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(" L") + " Z ";
  const zHeads = () => ((data().world || {}).head_fills || ["#a9b8a3", "#b3bfac", "#9fb09c", "#b8c2b0"]);
  // packed dead behind glass: heads shoulder to shoulder in [a, b], two rows, some with dark coat shoulders (path strings)
  function trDeadRows(a, b, y0, y1, r, fe, acc) {
    const step = 21;
    for (let row = 0; row < 2; row++) {
      const back = row === 0, hr = back ? 9 : 10.5, cy = back ? TR_FLOOR - 97 : TR_FLOOR - 90 + 4 * r();
      for (let x = a - 6 + (back ? step / 2 : 0) + r() * 6; x < b + 8; x += step + (r() - 0.5) * 5) {
        const yy = cy + (r() - 0.5) * 6, c = Math.floor(r() * 4);
        if (back) acc.back[c] += circ(x, yy, hr);
        else {
          if (r() < 0.3) acc.coat += `M${f1(x - 12)},${f1(y1 + 6)} L${f1(x - 11)},${f1(yy + 15)} Q${f1(x)},${f1(yy + 9)} ${f1(x + 11)},${f1(yy + 15)} L${f1(x + 12)},${f1(y1 + 6)} Z `;
          else acc.line += `M${f1(x)},${f1(yy + hr)} L${f1(x + fe * 1.5)},${f1(y1 + 6)} M${f1(x - 10)},${f1(yy + 20)} Q${f1(x)},${f1(yy + 14)} ${f1(x + 10)},${f1(yy + 20)} `;
          acc.front[c] += circ(x, yy, hr);
          const ex = fe ? x + fe * 3.2 : x;
          acc.eyes += circ(ex - 3.4, yy - 1.5, 2.1) + circ(ex + 3.4, yy - 1.5, 2.1);
          acc.mouth += circ(ex + fe * 1.5, yy + 5, 1.7);
        }
      }
    }
  }
  // the dead standing in an open doorway (centre c): three rows of stick zombies, shoulder to shoulder, facing fe
  function trDeadDoor(G, c, fe, r, fills) {
    const P = (d, a) => el("path", { d, ...a }, G), ft = TR_FLOOR;
    // the packed mass behind: dark bodies to the floor, two rows of heads over it (back row darkest)
    let mass = `M${f1(c - 48)},${ft + 6} L${f1(c - 48)},-136 `;
    for (let i = 0; i <= 6; i++) { const x = c - 48 + i * 16; mass += `Q${f1(x + 8)},${f1(-142 - 3 * r())} ${f1(x + 16)},-134 `; }
    P(mass + `L${f1(c + 48)},${ft + 6} Z`, { fill: "#2c332d" });
    const rows = [{ n: 5, hr: 8.5, hy: ft - 99, k: 0.5, w: 1.8, dx: 19 }, { n: 4, hr: 9.5, hy: ft - 95, k: 0.72, w: 2.2, dx: 22 }, { n: 3, hr: 10.5, hy: ft - 90, k: 1, w: 3, dx: 25, body: true }];
    rows.forEach((R, ri) => {
      const heads = ["", "", "", ""]; let lines = "", coat = "", eyes = "", mouth = "";
      for (let i = 0; i < R.n; i++) {
        const x = c + (i - (R.n - 1) / 2) * R.dx + (r() - 0.5) * 4 + (ri === 1 ? 5 : 0), hy = R.hy + (r() - 0.5) * 5, ci = Math.floor(r() * 4);
        if (R.body) {
          const hip = hy + 50;
          if (r() < 0.34) coat += `M${f1(x - 11)},${f1(hip + 6)} L${f1(x - 10)},${f1(hy + 17)} Q${f1(x)},${f1(hy + 11)} ${f1(x + 10)},${f1(hy + 17)} L${f1(x + 11)},${f1(hip + 6)} Z `;
          lines += `M${f1(x)},${f1(hy + R.hr)} L${f1(x + fe * 2)},${f1(hip)} M${f1(x + fe * 2)},${f1(hip)} L${f1(x + fe * 7)},${f1(ft)} M${f1(x + fe * 2)},${f1(hip)} L${f1(x - fe * 4)},${f1(ft)} `;
          lines += `M${f1(x + fe)},${f1(hy + 19)} L${f1(x + fe * 15)},${f1(hy + 27)} L${f1(x + fe * 26)},${f1(hy + 24 + 4 * r())} `;
        } else coat += `M${f1(x - R.dx / 2)},${f1(hy + 26)} L${f1(x - R.dx / 2 + 1)},${f1(hy + 14)} Q${f1(x)},${f1(hy + 8)} ${f1(x + R.dx / 2 - 1)},${f1(hy + 14)} L${f1(x + R.dx / 2)},${f1(hy + 26)} Z `;
        heads[ci] += circ(x, hy, R.hr);
        const ex = fe ? x + fe * 3.4 : x;
        eyes += circ(ex - 3.3, hy - 1.4, R.hr * 0.2) + circ(ex + 3.3, hy - 1.4, R.hr * 0.2); mouth += circ(ex + fe * 1.5, hy + 5, R.hr * 0.17);
      }
      if (coat) P(coat, { fill: shadeHex("#2b302c", R.k * 0.5 + 0.55), stroke: INK, "stroke-width": R.w * 0.7, "stroke-linejoin": "round" });
      if (lines) P(lines, { fill: "none", stroke: INK, "stroke-width": R.w, "stroke-linecap": "round", "stroke-linejoin": "round" });
      heads.forEach((d, ci) => d && P(d, { fill: shadeHex(fills[ci % fills.length], R.k), stroke: INK, "stroke-width": R.w * 0.75 }));
      P(eyes, { fill: shadeHex("#f4f6f2", R.k * 0.5 + 0.5) }); P(mouth, { fill: "#5a1a1a" });
    });
  }
  function trGrad(defs, id, kind, stops, attrs) { const g = el(kind, { id, ...attrs }, defs); for (const [o2, c, a] of stops) el("stop", { offset: o2, "stop-color": c, "stop-opacity": a }, g); return `url(#${id})`; }
  function makeTrain(svg, o, id) {
    const K = TRAIN[o.kind] || TRAIN.diesel, front = o.view === "front", uid = String(id || "tr").replace(/[^a-zA-Z0-9_-]/g, "") + "t";
    const col = o.color || K.color, roof = o.roof || K.roof, locoCol = o.color || K.loco || col, doorCol = o.doorColor || K.door || col, glareCol = "#fffdf2";
    const S0 = o._stage, layerOf = (n) => (S0 && S0.svg && S0.svg.querySelector(".h2-" + n)) || svg;
    const T = { K, front, g: el("g", {}, svg), puffs: [], doors: [], lamps: [], tails: [], faceLamps: [], faceTails: [], glassEls: [], fgHalos: [], uid };
    const faceMode = front || !!o.track;
    const defs = el("defs", {}, T.g);
    // light that lives OVER the plate but UNDER the figures (back layer): glare halo, beam cone, warm spill; a small hot bloom
    // over everything (front layer)
    T.back = el("g", {}, layerOf("back")); T.bloomG = el("g", {}, layerOf("front"));
    const bdefs = el("defs", {}, T.back);
    T.haloFill = trGrad(bdefs, uid + "h", "radialGradient", [[0, glareCol, 0.97], [0.07, glareCol, 0.88], [0.2, glareCol, 0.55], [0.45, "#f4f0dc", 0.22], [0.75, "#e8e6d8", 0.07], [1, "#e8e6d8", 0]]);
    T.bloomFill = trGrad(bdefs, uid + "b", "radialGradient", [[0, "#ffffff", 1], [0.25, "#ffffff", 0.85], [0.6, glareCol, 0.25], [1, glareCol, 0]]);
    T.cars = front ? [] : trainCars(o);
    const hs = faceMode ? K.front.heads : [K.headSide];
    const hc = [hs.reduce((a, p) => a + p[0], 0) / hs.length, hs.reduce((a, p) => a + p[1], 0) / hs.length];
    T.hc = hc;
    const gl = clamp(o.glare ?? 1, 0, 1.5), R = (faceMode ? 1500 : 950) * (0.55 + 0.45 * gl);
    T.halo = el("circle", { cx: hc[0], cy: hc[1], r: R, fill: T.haloFill, opacity: 0 }, T.back);
    T.haloR = R;
    if (!faceMode && o.beam !== false) {
      const L = (o.beamLen || 2600) * (0.6 + 0.4 * gl), [lx, ly] = hc;
      T.beam = el("path", { d: `M${lx},${ly - 10} L${lx + L},${ly - 0.16 * L} L${lx + L},${f1(20)} L${lx + 120},${f1(20)} L${lx},${ly + 12} Z`, fill: trGrad(bdefs, uid + "c", "linearGradient", [[0, glareCol, 0.8], [0.25, glareCol, 0.42], [0.7, glareCol, 0.12], [1, glareCol, 0]], { gradientUnits: "userSpaceOnUse", x1: lx, y1: 0, x2: lx + L, y2: 0 }), opacity: 0 }, T.back);
      T.pool = el("ellipse", { cx: lx + 0.3 * L, cy: 6, rx: 0.36 * L, ry: 26, fill: trGrad(bdefs, uid + "p", "radialGradient", [[0, glareCol, 0.6], [1, glareCol, 0]]), opacity: 0 }, T.back);
    }
    T.bloom = el("circle", { cx: hc[0], cy: hc[1], r: faceMode ? 170 : 120, fill: T.bloomFill, opacity: 0 }, T.bloomG);
    const P = (d, fill, w, parent, extra) => el("path", { d, fill, stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 3.2, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, parent || T.body);
    if (o.rails && !o.track) { // two rails + sleepers at the rail line, across the whole stage (stage coordinates: drawn once at o.y)
      const yy = o.y, sR = o.s || (S0 ? scaleAt(S0.plate, o.y) : 1); let d = ""; for (let x = -2000; x < 4000; x += 40 * sR) d += `M${f1(x)},${f1(yy + 2)} L${f1(x + 22 * sR)},${f1(yy + 2)} `;
      el("path", { d, stroke: "#3a332c", "stroke-width": Math.max(2, 7 * sR), fill: "none" }, layerOf("back"));
      el("path", { d: `M-2000,${f1(yy)} L4000,${f1(yy)}`, stroke: "#8e959b", "stroke-width": Math.max(1.5, 3 * sR), fill: "none" }, layerOf("back"));
    }
    T.body = el("g", {}, T.g);
    // ---------------- the cab face head-on (≈ 150 × 220 units): windscreen, panel, lamps, coupler — front view, and the near end
    // face of a perspective train (`track`)
    const buildFace = (parent, tag) => {
      const Q = (d, fill, w, par, extra) => P(d, fill, w, par || parent, extra);
        const fr = K.front, ex = o.kind === "express";
        el("ellipse", { cx: 0, cy: 1, rx: 92, ry: 6, fill: "#000", opacity: 0.25 }, parent);
        Q("M-70,-34 L-70,0 L-52,0 L-52,-34 Z M52,-34 L52,0 L70,0 L70,-34 Z", "#26292c", 2.4); // wheels / bogie ends
        Q("M-80,-40 L80,-40 L76,-20 L-76,-20 Z", "#2b2f33", 2.6);
        const bodyD = ex ? "M-76,-36 L-76,-150 C-74,-198 -42,-214 0,-214 C42,-214 74,-198 76,-150 L76,-36 Z" : o.kind === "freight_loco" ? "M-78,-36 L-78,-192 Q-76,-210 -56,-212 L56,-212 Q76,-210 78,-192 L78,-36 Z" : "M-76,-36 L-76,-180 Q-73,-208 -42,-213 L42,-213 Q73,-208 76,-180 L76,-36 Z";
        const ws = ex ? "M-60,-186 C-30,-199 30,-199 60,-186 L64,-148 C30,-140 -30,-140 -64,-148 Z" : "M-62,-196 L-5,-198 L-5,-146 L-64,-143 Z M5,-198 L62,-196 L64,-143 L5,-146 Z";
        T.cabFill = Q(bodyD + " " + ws, front && o.kind === "freight_loco" ? locoCol : col, 3.4); T.cabFill.setAttribute("fill-rule", "evenodd");
        el("clipPath", { id: uid + "fc" + tag }, defs).appendChild(el("path", { d: bodyD }, null));
        const deco = el("g", { "clip-path": `url(#${uid}fc${tag})` }, parent);
        if (o.kind === "freight_loco") Q("M-90,-36 L90,-36 L90,-112 L-90,-112 Z", o.lower || K.lower, 0, deco);
        if (K.panel && !ex) Q(`M-90,-36 L90,-36 L90,${o.kind === "diesel" ? -138 : -134} L-90,${o.kind === "diesel" ? -138 : -134} Z`, o.panel || K.panel, 0, deco);
        if (!ex) { // roof dome a shade darker, a light edge down the left side (the cab face's rounded corner catching the light)
          Q("M-90,-196 L90,-196 L90,-240 L-90,-240 Z", o.roof || K.roof, 0, deco);
          Q("M-72,-178 L-72,-44", "none", 0, deco, { stroke: "#ffffff", "stroke-opacity": 0.22, "stroke-width": 4 });
        }
        if (ex) { Q("M-90,-36 L90,-36 L90,-58 L-90,-58 Z", o.band || K.band, 0, deco); Q("M-58,-128 C-30,-118 30,-118 58,-128 L62,-104 C30,-96 -30,-96 -62,-104 Z", "#e3e4e0", 0, deco); }
        if (o.kind === "sleeper") Q("M-90,-140 L90,-140 L90,-146 L-90,-146 Z", o.stripe || K.stripe, 0, deco);
        Q(bodyD, "none", 3.4);
        if (ex) Q("M-30,-212 L-28,-204 L28,-204 L30,-212 Z", "#1d2024", 2); // destination blind / roof edge
        else {
          Q(rrect(-24, -209, 24, -199, 2.5), "#15191c", 2); Q("M-17,-204 L17,-204", "none", 0, null, { stroke: "#e8e2c8", "stroke-opacity": 0.35, "stroke-width": 2.4 }); // destination blind (no lettering)
          // grab rails beside the windscreen and under it, on little stand-offs
          Q("M-70,-150 L-70,-104 M70,-150 L70,-104 M-34,-132 L34,-132", "none", 0, null, { stroke: "#3b3f44", "stroke-width": 3.4, "stroke-linecap": "round" });
          Q("M-70,-146 L-74,-146 M-70,-108 L-74,-108 M70,-146 L74,-146 M70,-108 L74,-108", "none", 0, null, { stroke: "#3b3f44", "stroke-width": 2 });
        }
        if (o.kind === "diesel" || o.kind === "sleeper") Q("M-24,-213 L-30,-226 L-14,-226 L-18,-213 Z M24,-213 L30,-226 L14,-226 L18,-213 Z", "#5b6166", 2); // roof horns
        if (ex) Q("M-14,-36 L14,-36 L10,-24 L-10,-24 Z", "#2b2f33", 2.4); // coupler
        else {
          // buffer beam across the bottom, two round buffers on stocks, a coupler hook, brake / main air hoses
          Q("M-82,-52 L82,-52 L82,-34 L-82,-34 Z", "#1f2326", 2.6);
          for (const bx of [-58, 58]) { Q(`M${bx - 6},-48 L${bx + 6},-48 L${bx + 6},-30 L${bx - 6},-30 Z`, "#3b3f44", 1.8); Q(circ(bx, -38, 9.5), "#5b6166", 2.2); Q(circ(bx, -38, 4), "#8a9196", 1.2); }
          Q("M-9,-46 L9,-46 L9,-34 L4,-26 L-4,-26 L-9,-34 Z M-3,-26 L-3,-20 L3,-20 L3,-26 Z", "#2b2f33", 2.2);
          Q("M-30,-40 Q-34,-28 -26,-22 M30,-40 Q34,-28 26,-22", "none", 0, null, { stroke: "#b8322a", "stroke-width": 3.4, "stroke-linecap": "round" });
          Q("M-22,-40 Q-24,-30 -18,-25 M22,-40 Q24,-30 18,-25", "none", 0, null, { stroke: "#e3b52a", "stroke-width": 3, "stroke-linecap": "round" });
        }
        if (fr.buffers && ex) for (const bx of [-56, 56]) Q(`M${bx - 12},-48 L${bx + 12},-48 L${bx + 12},-32 L${bx - 12},-32 Z`, "#3b3f44", 2);
        T.glassEls.push(Q(ws, "#1c252d", 2.2, null, { "fill-opacity": o.glass ?? (ex ? 0.55 : 0.9) })); // a dark cab behind the glass
        if (!ex) {
          Q(ws, "none", 0, null, { stroke: "#15191c", "stroke-width": 5.2, "stroke-linejoin": "round" }); Q(ws, "none", 2.2); // rubber surround
          Q("M-50,-196 L-24,-178 L-22,-176 M14,-196 L40,-178 L42,-176", "none", 0, null, { stroke: "#ffffff", "stroke-opacity": 0.28, "stroke-width": 5, "stroke-linecap": "round" }); // reflection
          Q("M-34,-146 L-54,-176 M34,-146 L14,-176", "none", 0, null, { stroke: "#15191c", "stroke-width": 2.6, "stroke-linecap": "round" }); // wipers
        }
        for (const [lx, ly] of fr.heads) {
          if (!ex) { Q(circ(lx, ly, fr.big + 7), "#1d2024", 2.4); Q(`M${lx - fr.big - 8},${ly - 2} Q${lx},${ly - fr.big - 16} ${lx + fr.big + 8},${ly - 2} L${lx + fr.big + 6},${ly - 5} Q${lx},${ly - fr.big - 11} ${lx - fr.big - 6},${ly - 5} Z`, "#2b2f33", 1.6); } // housing + visor
          T.faceLamps.push({ ring: Q(circ(lx, ly, fr.big + 3), ex ? "#3b3f44" : "#c9cdd1", 2.4), e: Q(circ(lx, ly, fr.big), "#cfd3d6", 1.6) });
        }
        for (const [mx, my] of fr.markers) { Q(circ(mx, my, 6.5), "#3b3f44", 2); T.faceTails.push({ e: Q(circ(mx, my, 4.4), "#cfd3d6", 1.2), halo: el("circle", { cx: mx, cy: my, r: 26, fill: "#ff3b2f", opacity: 0 }, parent), x: mx, y: my }); }
    };
    if (K.e16) return K.e16.make(T, o, { P, defs, uid }); // H2-E016 v04: shunter / stone_wagons draw themselves (side, front, track)
    if (front) { buildFace(T.body, ""); return T; }
    // ---------------- side view: cars from the nose (x = 0) backwards
    const cars = T.cars, last = cars[cars.length - 1];
    T.len = -last.xb;
    el("rect", { x: last.xb, y: -3, width: T.len, height: 7, fill: "#000", opacity: 0.25 }, T.body);
    if (o.lights && !o.track) T.spill = el("rect", { x: last.xb + 40, y: -8, width: T.len - 80, height: 70, fill: trGrad(bdefs, uid + "s", "linearGradient", [[0, "#ffcf6a", 0.55], [1, "#ffcf6a", 0]], { x1: 0, y1: 0, x2: 0, y2: 1 }), opacity: 0 }, T.back);
    // underframe (H2-E011 review, owner 2026-10-24: "draw the trains carefully"): bellows gangways between cars, equipment boxes
    // and a fuel tank under each car, bogie frames with axle boxes and coil springs, wheels with a tyre rim and hub
    let gang = "", gangRib = "", under = "", boxes = "", boxLines = "", tank = "", bog = "", axb = "", spr = "", wheels = "", rims = "", hubs = "";
    cars.forEach((c, i) => {
      if (i) {
        gang += `M${f1(c.xa - 4)},-186 L${f1(c.xa + TR_GAP + 4)},-186 L${f1(c.xa + TR_GAP + 4)},-58 L${f1(c.xa - 4)},-58 Z M${f1(c.xa - 2)},-52 L${f1(c.xa + TR_GAP + 2)},-52 L${f1(c.xa + TR_GAP + 2)},-42 L${f1(c.xa - 2)},-42 Z `;
        for (let x = c.xa + 1; x < c.xa + TR_GAP; x += 5) gangRib += `M${f1(x)},-182 L${f1(x)},-62 `;
      }
      const Bo = c.loco ? 235 : 205, ax = K.axles === 3 ? [-98, 0, 98] : [-72, 72], fw = K.axles === 3 ? 140 : 108;
      const u0 = c.xb + Bo + fw + 22, u1 = c.xa - Bo - fw - 22;
      under += `M${f1(u0 - 4)},${TR_BOT} L${f1(u1 + 4)},${TR_BOT} L${f1(u1)},-34 L${f1(u0)},-34 Z `;
      // three equipment boxes + (diesel / loco) a rounded fuel tank in the middle
      const span = u1 - u0, wB = span * 0.2;
      for (const [a, w, h] of [[u0 + span * 0.04, wB, 26], [u0 + span * 0.62, wB * 0.8, 22], [u0 + span * 0.82, wB * 0.7, 28]]) {
        boxes += `M${f1(a)},-34 L${f1(a + w)},-34 L${f1(a + w)},${f1(-34 + h)} L${f1(a)},${f1(-34 + h)} Z `;
        boxLines += `M${f1(a + w * 0.33)},-31 L${f1(a + w * 0.33)},${f1(-36 + h)} M${f1(a + w * 0.66)},-31 L${f1(a + w * 0.66)},${f1(-36 + h)} `;
      }
      if (K.exhaust || c.loco) tank += rrect(u0 + span * 0.28, -33, u0 + span * 0.58, -12, 9);
      for (const bc of [c.xa - Bo, c.xb + Bo]) {
        bog += `M${f1(bc - fw)},-42 L${f1(bc + fw)},-42 L${f1(bc + fw - 6)},-24 L${f1(bc + 22)},-24 L${f1(bc + 12)},-32 L${f1(bc - 12)},-32 L${f1(bc - 22)},-24 L${f1(bc - fw + 6)},-24 Z `;
        for (const a2 of ax) {
          wheels += circ(bc + a2, -21, 21); rims += circ(bc + a2, -21, 16.5); hubs += circ(bc + a2, -21, 6);
          axb += rrect(bc + a2 - 9, -33, bc + a2 + 9, -21, 2.5);
          spr += `M${f1(bc + a2 - 6)},-41 L${f1(bc + a2 + 6)},-39 L${f1(bc + a2 - 6)},-37 L${f1(bc + a2 + 6)},-35 L${f1(bc + a2 - 6)},-33 `;
        }
      }
    });
    if (gang) { P(gang, "#1d2024", 2.2); P(gangRib, "none", 0, null, { stroke: "#3a3f44", "stroke-width": 1.6 }); }
    P(under, "#262a2e", 2.4);
    P(boxes, "#3a3f44", 2); P(boxLines, "none", 0, null, { stroke: "#26292c", "stroke-width": 1.4 });
    if (tank) P(tank, "#30353a", 2.2);
    P(wheels, "#1c1e20", 2.6); P(rims, "none", 0, null, { stroke: "#5b6166", "stroke-width": 2.2 }); P(hubs, "#9aa1a7", 1.6);
    P(bog, "#34393e", 2.6); P(axb, "#4a5055", 1.8); P(spr, "none", 0, null, { stroke: "#7a8187", "stroke-width": 2 });
    // bodies: one path per colour, cab windows as holes (riders stand behind them)
    const bodyD = { car: "", loco: "" }, holes = [], roofD = [], decoClip = [];
    const endPts = (x, dir, type) => TR_END[type].map(([dx, y]) => [x + dir * dx, y]);
    cars.forEach((c) => {
      const F = endPts(c.xa, 1, c.nf), Rr = endPts(c.xb, -1, c.nr).reverse();
      const pts = [...F, ...Rr];
      const d = polyD(pts);
      bodyD[c.loco ? "loco" : "car"] += d; decoClip.push(d);
      roofD.push([Rr[0][0], F[F.length - 1][0]]);
      for (const [type, x, dir] of [[c.nf, c.xa, 1], [c.nr, c.xb, -1]]) if (TR_CAB[type]) holes.push(polyD(TR_CAB[type].win.map(([dx, y]) => [x + dir * dx, y])));
    });
    const holeD = holes.join(" ");
    if (bodyD.car) P(bodyD.car + " " + holeD, col).setAttribute("fill-rule", "evenodd");
    if (bodyD.loco) P(bodyD.loco + " " + holeD, locoCol).setAttribute("fill-rule", "evenodd");
    const cp = el("clipPath", { id: uid + "bc" }, defs); el("path", { d: decoClip.join(" ") }, cp);
    const deco = el("g", { "clip-path": `url(#${uid}bc)` }, T.body);
    const span = (y0, y1) => `M${f1(last.xb - 10)},${y0} L10,${y0} L10,${y1} L${f1(last.xb - 10)},${y1} Z`;
    if (K.lower || o.lower) P(span(-116, TR_BOT + 2), o.lower || K.lower, 0, deco);
    else P(span(-78, TR_BOT + 2), shadeHex(col, parseInt(col.slice(1, 3), 16) > 200 ? 0.9 : 0.8), 0, deco); // the skirt below the waist, a shade darker
    P(span(-200, -194), shadeHex(col, parseInt(col.slice(1, 3), 16) > 200 ? 0.86 : 1.22), 0, deco); // cant rail under the roof edge
    if (K.band || o.band) cars.forEach((c) => {
      if (c.loco) return;
      const a = c.nr === "slope" ? c.xb + 300 : c.xb, b = c.nf === "slope" ? c.xa - 300 : c.xa;
      let d = `M${f1(a)},-166 L${f1(b)},-166 L${f1(b)},-95 L${f1(a)},-95 Z `;
      const nose = [[-300, -166], [-250, -192], [-196, -188], [-92, -136], [-58, -108], [-54, -95], [-300, -95]];
      if (c.nf === "slope") d += polyD(nose.map(([dx, yy]) => [c.xa + dx, yy]));
      if (c.nr === "slope") d += polyD(nose.map(([dx, yy]) => [c.xb - dx, yy]));
      P(d, o.band || K.band, 0, deco);
    });
    if (K.stripe || o.stripe) P(span(-94, -88), o.stripe || K.stripe, 0, deco);
    if (K.panel || o.panel) { let d = ""; for (const c of cars) { if (c.nf === "flat" || c.nf === "loco") d += `M${f1(c.xa - 30)},-150 L${f1(c.xa + 10)},-150 L${f1(c.xa + 10)},${TR_BOT + 2} L${f1(c.xa - 30)},${TR_BOT + 2} Z `; if (c.nr === "flat" || c.nr === "loco") d += `M${f1(c.xb + 30)},-150 L${f1(c.xb - 10)},-150 L${f1(c.xb - 10)},${TR_BOT + 2} L${f1(c.xb + 30)},${TR_BOT + 2} Z `; } if (d) P(d, o.panel || K.panel, 0, deco); }
    P(decoClip.join(" ") + " " + holeD, "none", 3.4);
    P(roofD.map(([a, b]) => `M${f1(a + 2)},${TR_TOP} L${f1(a + 10)},-213 L${f1(b - 10)},-213 L${f1(b - 2)},${TR_TOP} Z`).join(" "), roof, 2.4);
    // static doors (bi-parting leaves with windows) unless an entry in `doors` animates them
    const animated = new Set();
    const doorList = [];
    for (const D of o.doors || []) {
      const cs = D.car === "all" ? cars.map((c) => c.k) : [((D.car ?? 1) < 0 ? cars.length + D.car : (D.car ?? 1) - 1)];
      for (const ck of cs) { const c = cars[clamp(ck, 0, cars.length - 1)]; if (!c || !c.doors.length) continue; const which = D.door === 0 || D.door === 1 ? [D.door] : [0, 1]; for (const w of which) if (c.doors[w] != null) { const key = c.k + ":" + w; if (!animated.has(key)) { animated.add(key); doorList.push({ c, w, cx: c.doors[w], open: D.open || [[0, 1]] }); } } }
    }
    T.doorList = doorList;
    let dS = "", dWin = [];
    cars.forEach((c) => c.doors.forEach((cx, w) => { if (animated.has(c.k + ":" + w)) return; dS += `M${f1(cx - TR_DOOR)},${TR_DTOP} L${f1(cx + TR_DOOR)},${TR_DTOP} L${f1(cx + TR_DOOR)},${TR_FLOOR + 4} L${f1(cx - TR_DOOR)},${TR_FLOOR + 4} Z `; dWin.push([cx - TR_DOOR + 7, cx - 5], [cx + 5, cx + TR_DOOR - 7]); }));
    if (dS) { P(dS, doorCol, 2.4); P(cars.flatMap((c) => c.doors.filter((_, w) => !animated.has(c.k + ":" + w)).map((cx) => `M${f1(cx)},${TR_DTOP} L${f1(cx)},${TR_FLOOR + 4} `)).join(""), "none", 1.8); }
    // door furniture on every door (static or sliding): a step under the sill, handles either side of the gap
    { let st = "", hd = ""; cars.forEach((c) => c.doors.forEach((cx) => { st += `M${f1(cx - TR_DOOR - 4)},${TR_FLOOR + 4} L${f1(cx + TR_DOOR + 4)},${TR_FLOOR + 4} L${f1(cx + TR_DOOR)},${TR_FLOOR + 11} L${f1(cx - TR_DOOR)},${TR_FLOOR + 11} Z `; if (!animated.has(c.k + ":" + c.doors.indexOf(cx))) hd += `M${f1(cx - 9)},-112 L${f1(cx - 9)},-92 M${f1(cx + 9)},-112 L${f1(cx + 9)},-92 `; }));
      if (st) T.doorSteps = P(st, "#2b2f33", 1.8); if (hd) T.doorHandles = hd; }
    // windows: warm/dark interior → the packed dead (clipped to the glass) → a glass sheen over them → frames
    const wy = o.winY || K.winY || [-158, -102], dwY = [-156, -110];
    let winD = "", dwinD = "";
    cars.forEach((c) => c.wins.forEach(([a, b]) => { winD += rrect(a, wy[0], b, wy[1], 8); }));
    dWin.forEach(([a, b]) => { dwinD += rrect(a, dwY[0], b, dwY[1], 5); });
    const allWin = winD + dwinD;
    if (allWin) {
      T.inside = P(allWin, "#0d1317", 0);
      const deadOn = o.dead === true || Array.isArray(o.dead);
      if (deadOn) {
        el("clipPath", { id: uid + "wc" }, defs).appendChild(el("path", { d: allWin }, null));
        T.dead = el("g", { "clip-path": `url(#${uid}wc)`, opacity: 0 }, T.body);
        const r = rng(hash("trdead" + (o.id || "") + (o.seed || 0))), fe = o.deadFace ?? 1, acc = { back: ["", "", "", ""], front: ["", "", "", ""], coat: "", line: "", eyes: "", mouth: "" };
        const only = o.deadCars ? new Set(o.deadCars.map((n) => (n < 0 ? cars.length + n : n - 1))) : null;
        cars.forEach((c) => { if (only && !only.has(c.k)) return; c.wins.forEach(([a, b]) => trDeadRows(a, b, wy[0], wy[1], r, fe, acc)); });
        dWin.forEach(([a, b]) => { const c = cars.find((q) => a <= q.xa && a >= q.xb); if (!only || (c && only.has(c.k))) trDeadRows(a, b, dwY[0], dwY[1], r, fe, acc); });
        const fills = zHeads();
        acc.back.forEach((d, i) => d && P(d, shadeHex(fills[i % fills.length], 0.62), 1.6, T.dead));
        if (acc.coat) P(acc.coat, "#262b28", 1.8, T.dead);
        if (acc.line) P(acc.line, "none", 2.6, T.dead);
        acc.front.forEach((d, i) => d && P(d, fills[i % fills.length], 2, T.dead));
        P(acc.eyes, "#f4f6f2", 0, T.dead); P(acc.mouth, "#5a1a1a", 0, T.dead);
      }
      T.sheen = P(allWin, "#1a2530", 0, null, { "fill-opacity": 0.55 });
      // a soft diagonal reflection across each pane (hidden when the carriage is lit)
      let gl2 = "";
      cars.forEach((c) => c.wins.forEach(([a, b]) => { const w = b - a; gl2 += `M${f1(a + w * 0.18)},${wy[1] - 4} L${f1(a + w * 0.42)},${wy[0] + 4} L${f1(a + w * 0.52)},${wy[0] + 4} L${f1(a + w * 0.28)},${wy[1] - 4} Z `; }));
      if (gl2) T.glint = P(gl2, "#ffffff", 0, null, { "fill-opacity": 0.08 });
      P(winD, "none", 0, null, { stroke: "#15191c", "stroke-width": 4.2 }); // rubber surround
      P(allWin, "none", 2.2);
    }
    // details: cab doors, panel seams, loco grilles
    let det = "";
    cars.forEach((c) => {
      for (const [type, x, dir] of [[c.nf, c.xa, 1], [c.nr, c.xb, -1]]) { const C = TR_CAB[type]; if (!C) continue; const [d0, d1] = C.door; det += `M${f1(x + dir * d0)},-172 L${f1(x + dir * d1)},-172 L${f1(x + dir * d1)},-56 L${f1(x + dir * d0)},-56 Z ` + rrect(Math.min(x + dir * d0, x + dir * d1) + 8, -162, Math.max(x + dir * d0, x + dir * d1) - 8, -126, 4); }
      if (c.loco) { const g0 = c.xb + 230, g1 = c.xa - 230; for (let x = g0; x < g1; x += 16) det += `M${f1(x)},-188 L${f1(x)},-132 `; det += `M${f1(g0 - 8)},-192 L${f1(g1 + 8)},-192 L${f1(g1 + 8)},-128 L${f1(g0 - 8)},-128 Z `; }
      else det += `M${f1(c.xb + 6)},-78 L${f1(c.xa - 6)},-78 `;
    });
    P(det, "none", 0, null, { stroke: shadeHex(col, parseInt(col.slice(1, 3), 16) > 200 ? 0.66 : 0.55), "stroke-width": 2.2 });
    if (T.doorHandles) P(T.doorHandles, "none", 0, null, { stroke: "#3b3f44", "stroke-width": 3.2, "stroke-linecap": "round" });
    // cab glass over the holes
    T.glassEls.push(P(holeD, "#2a3540", 2.2, null, { "fill-opacity": o.glass ?? 0.45 }));
    // animated doors: dark/lit opening (+ the packed dead), two leaves sliding apart
    doorList.forEach((D, j) => {
      const c0 = D.cx, Dg = el("g", {}, T.body), ccp = el("clipPath", { id: uid + "dc" + j }, defs), gapR = el("rect", { x: c0, y: TR_DTOP - 2, width: 0, height: TR_FLOOR - TR_DTOP + 8 }, ccp);
      const inside = el("rect", { x: c0 - TR_DOOR, y: TR_DTOP, width: 2 * TR_DOOR, height: TR_FLOOR + 4 - TR_DTOP, fill: "#0c1013" }, el("g", { "clip-path": `url(#${uid}dc${j})` }, Dg));
      let deadG = null;
      if (o.dead === true || Array.isArray(o.dead)) { const only = o.deadCars ? o.deadCars.map((n) => (n < 0 ? cars.length + n : n - 1)) : null; if (!only || only.includes(D.c.k)) { deadG = el("g", { "clip-path": `url(#${uid}dc${j})` }, Dg); trDeadDoor(deadG, c0, o.deadFace ?? 1, rng(hash("trdoor" + j + (o.id || ""))), zHeads()); } }
      const shade = el("rect", { x: c0 - TR_DOOR, y: TR_DTOP, width: 2 * TR_DOOR, height: TR_FLOOR + 4 - TR_DTOP, fill: "#06090b", opacity: 0 }, el("g", { "clip-path": `url(#${uid}dc${j})` }, Dg));
      const leaf = (sgn) => { const g = el("g", {}, Dg), x0 = sgn < 0 ? c0 - TR_DOOR : c0, x1 = sgn < 0 ? c0 : c0 + TR_DOOR; P(`M${f1(x0)},${TR_DTOP} L${f1(x1)},${TR_DTOP} L${f1(x1)},${TR_FLOOR + 4} L${f1(x0)},${TR_FLOOR + 4} Z`, doorCol, 2.4, g); const wv = P(rrect(x0 + (sgn < 0 ? 7 : 5), dwY[0], x1 - (sgn < 0 ? 5 : 7), dwY[1], 5), "#1a2530", 2, g, { "fill-opacity": 0.9 }); const hx = sgn < 0 ? x1 - 9 : x0 + 9; P(`M${f1(hx)},-112 L${f1(hx)},-92`, "none", 0, g, { stroke: "#3b3f44", "stroke-width": 3.2, "stroke-linecap": "round" }); return { g, wv }; };
      T.doors.push({ D, gapR, inside, deadG, shade, L: leaf(-1), Rt: leaf(1) });
    });
    // lamps: headlight + marker at the nose, red tail lamps at the back end
    const [hx, hy] = K.headSide;
    T.lamps.push({ ring: P(circ(hx, hy, 9.5), "#3b3f44", 2), e: P(circ(hx, hy, 6.5), "#cfd3d6", 1.4) });
    const tx = last.xb + (last.nr === "slope" ? 6 : 3);
    for (const ty of [-64]) { P(circ(tx, ty, 6), "#3b3f44", 1.8); T.tails.push({ e: P(circ(tx, ty, 4), "#7a1f1a", 1.2), halo: el("circle", { cx: tx, cy: ty, r: 30, fill: "#ff3b2f", opacity: 0 }, T.body), x: tx, y: ty }); }
    if (K.exhaust || o.kind === "freight_loco") cars.forEach((c) => { const ex2 = c.loco ? (c.xa + c.xb) / 2 : c.xa - 300; for (let k = 0; k < 3; k++) T.puffs.push({ e: el("circle", { r: 8, fill: "#4a4c50", opacity: 0 }, T.body), x: ex2, k }); P(`M${f1(ex2 - 9)},-213 L${f1(ex2 - 7)},-224 L${f1(ex2 + 7)},-224 L${f1(ex2 + 9)},-213 Z`, "#2b2f33", 1.8); });
    if (o.track) { // perspective: the side drawing becomes a stencil, shown through slices mapped onto the receding side face
      T.persp = true; T.geo = trackGeo(o);
      T.body.setAttribute("id", uid + "sd");
      el("defs", {}, T.g).appendChild(T.body);
      T.roofP = el("path", { fill: roof, stroke: INK, "stroke-linejoin": "round", opacity: 0 }, T.g);
      // a pool of slices, cut per frame from the near end (each spans a change of depth that keeps the error ≤ ~4 px on screen); each slice = two triangles with
      // an exact affine map at their corners (rail line and roof line stay continuous: no saw-tooth), slice 0 nearest, on top
      // Two passes (Chrome antialiases every clip edge, so one pass shows hairline seams of the plate between slices — owner
      // 2026-10-25 "flicker"): pass 2 (grid offset by half a step) is drawn underneath, pass 1 on top; each pass's seams fall on
      // the other's solid interiors.
      // memory (owner 2026-10-25: 4 render workers reached 3–6 GB each): every slice is a <use> of the WHOLE side drawing, so the
      // pool stays small — ~140 slices cover a frame (≈ 22 px each near the camera, `sliceStep` far away); the second, staggered
      // seam pass is opt-in (`seamPass: true`): Chrome's clip seams are ~2 % in luminance, invisible in the encoded video
      const NS = Math.max(o.slices || 0, 280);
      // the pools are built LAZILY while the shot is on screen and torn down when it is off (memory, owner 2026-10-25: every
      // mounted train used to keep hundreds of full copies of its side drawing alive in every render worker → 5–6 GB each)
      T.poolMax = NS;
      T.mkSlice = (pool, tag, parent) => { const i = pool.length; const tri = [0, 1, 2, 3].map((j) => { const cp = el("clipPath", { id: uid + "sl" + tag + i + "_" + j }, defs); const u = el("use", { href: `#${uid}sd`, "clip-path": `url(#${uid}sl${tag}${i}_${j})`, opacity: 0 }, null); parent.insertBefore(u, parent.firstChild); return { cp, r: el("polygon", { points: "0,0" }, cp), u }; }); const S2 = { tri }; pool.push(S2); return S2; };
      T.freePool = (pool) => { for (const x of pool) for (const q of x.tri) { q.u.remove(); q.cp.remove(); } pool.length = 0; };
      T.pjG = el("g", {}, T.g); T.pjDefs = defs; T.pjFree = () => pjFree(T);
      T.slicesG = el("g", {}, T.g); T.slices2G = o.seamPass ? el("g", {}, T.g) : null;
      T.slices = []; T.slices2 = [];
      if (T.slices2G) T.g.insertBefore(T.slices2G, T.slicesG);
      T.faceG = el("g", {}, T.g); buildFace(T.faceG, "p");
    }
    return T;
  }
  // ---------------- perspective projector (owner 2026-10-26: "diagonal lines all over the trains"): the side drawing is no longer
  // shown through clipped slices (Chrome antialiases every clip edge → a visible seam every slice + saw teeth at the bands); every
  // shape of the side drawing is flattened to polylines once, then each frame its points go through the TRUE perspective of the
  // track (exact on straight and curved track), clipped at the near plane, and written as one plain path — no seams at all.
  // Strokes are scaled by the local depth (sub-paths grouped by scale so a far car is not drawn with a near car's line weight).
  const PJ_TAGS = new Set(["path", "rect", "circle", "ellipse", "polygon", "line"]);
  function pjParseD(d) { // → [{ pts: [[x,y]…], closed }] (M L H V Q C A Z, absolute + relative; arcs: circular)
    const out = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0;
    const tok = String(d).match(/[MLHVQCAZmlhvqcaz]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/g) || [];
    let i = 0, cmd = "";
    const num = () => parseFloat(tok[i++]);
    const start = (px, py) => { cur = { pts: [[px, py]], closed: false }; out.push(cur); sx = px; sy = py; };
    const add = (px, py) => { if (!cur) start(x, y); cur.pts.push([px, py]); };
    while (i < tok.length) {
      if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === "Z") { if (cur) { cur.closed = true; x = sx; y = sy; cur = null; } continue; }
      if (C === "M") { const px = num() + (rel ? x : 0), py = num() + (rel ? y : 0); start(px, py); x = px; y = py; cmd = rel ? "l" : "L"; continue; }
      if (C === "L") { const px = num() + (rel ? x : 0), py = num() + (rel ? y : 0); add(px, py); x = px; y = py; continue; }
      if (C === "H") { const px = num() + (rel ? x : 0); add(px, y); x = px; continue; }
      if (C === "V") { const py = num() + (rel ? y : 0); add(x, py); y = py; continue; }
      if (C === "Q") { const cx = num() + (rel ? x : 0), cy = num() + (rel ? y : 0), px = num() + (rel ? x : 0), py = num() + (rel ? y : 0); for (let k = 1; k <= 8; k++) { const u = k / 8, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; add(a * x + b * cx + c * px, a * y + b * cy + c * py); } x = px; y = py; continue; }
      if (C === "C") { const c1x = num() + (rel ? x : 0), c1y = num() + (rel ? y : 0), c2x = num() + (rel ? x : 0), c2y = num() + (rel ? y : 0), px = num() + (rel ? x : 0), py = num() + (rel ? y : 0); for (let k = 1; k <= 10; k++) { const u = k / 10, v = 1 - u; add(v * v * v * x + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * px, v * v * v * y + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * py); } x = px; y = py; continue; }
      if (C === "A") { const r = num(); num(); num(); const large = num(), sweep = num(), px = num() + (rel ? x : 0), py = num() + (rel ? y : 0);
        const mx = (x + px) / 2, my = (y + py) / 2, dx = px - x, dy = py - y, dd = Math.hypot(dx, dy) || 1e-6, h = Math.sqrt(Math.max(0, r * r - (dd / 2) * (dd / 2)));
        const sgn = large === sweep ? -1 : 1, cx = mx - (sgn * h * dy) / dd, cy = my + (sgn * h * dx) / dd;
        let a0 = Math.atan2(y - cy, x - cx), a1 = Math.atan2(py - cy, px - cx), da = a1 - a0;
        if (sweep && da < 0) da += 2 * Math.PI; if (!sweep && da > 0) da -= 2 * Math.PI;
        const n = Math.max(4, Math.ceil(Math.abs(da) / 0.35)); for (let k = 1; k <= n; k++) { const a = a0 + (da * k) / n; add(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x = px; y = py; continue; }
      i++; // unknown token: skip
    }
    return out;
  }
  function pjShape(e) { // local geometry of a source element (its own attributes, no transform)
    const tag = e.tagName, A = (k, d0) => { const v = e.getAttribute(k); return v == null ? d0 : parseFloat(v); };
    if (tag === "path") return pjParseD(e.getAttribute("d") || "");
    if (tag === "rect") { const x = A("x", 0), y = A("y", 0), w = A("width", 0), h = A("height", 0); return w > 0 && h > 0 ? [{ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true }] : []; }
    if (tag === "circle" || tag === "ellipse") { const cx = A("cx", 0), cy = A("cy", 0), rx = tag === "circle" ? A("r", 0) : A("rx", 0), ry = tag === "circle" ? rx : A("ry", 0), n = 18, pts = []; for (let k = 0; k < n; k++) { const a = (2 * Math.PI * k) / n; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return rx > 0 ? [{ pts, closed: true }] : []; }
    if (tag === "polygon") { const v = (e.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number), pts = []; for (let k = 0; k + 1 < v.length; k += 2) pts.push([v[k], v[k + 1]]); return pts.length > 2 ? [{ pts, closed: true }] : []; }
    if (tag === "line") return [{ pts: [[A("x1", 0), A("y1", 0)], [A("x2", 0), A("y2", 0)]], closed: false }];
    return [];
  }
  const pjMul = (M, N) => [M[0] * N[0] + M[2] * N[1], M[1] * N[0] + M[3] * N[1], M[0] * N[2] + M[2] * N[3], M[1] * N[2] + M[3] * N[3], M[0] * N[4] + M[2] * N[5] + M[4], M[1] * N[4] + M[3] * N[5] + M[5]];
  const pjMat = (tr) => { // translate(a,b) / matrix(a b c d e f) / scale(k) → [a,b,c,d,e,f]
    let M = [1, 0, 0, 1, 0, 0];
    for (const m of String(tr || "").matchAll(/(translate|matrix|scale)\(([^)]*)\)/g)) {
      const v = m[2].split(/[\s,]+/).filter(Boolean).map(Number); let N = [1, 0, 0, 1, 0, 0];
      if (m[1] === "translate") N = [1, 0, 0, 1, v[0] || 0, v[1] || 0]; else if (m[1] === "scale") N = [v[0], 0, 0, v[1] ?? v[0], 0, 0]; else N = v;
      M = pjMul(M, N);
    }
    return M;
  };
  const pjApply = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
  const PJ_ATTRS = ["fill", "fill-opacity", "stroke", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "fill-rule", "stroke-dasharray"];
  function pjBuild(T, defs, uid) { // mirror the side drawing's tree once (shapes → groups of plain paths; clipPaths → projected clipPaths)
    const clipMap = new Map(); let nc = 0;
    const findClip = (id) => { const q = (n) => { if (!n || !n.children) return null; for (const c of n.children) { if (c.getAttribute && c.getAttribute("id") === id) return c; const r = q(c); if (r) return r; } return null; }; return q(T.g); };
    const mapClip = (ref) => { const m = /url\(#([^)]+)\)/.exec(ref || ""); if (!m) return null; if (!clipMap.has(m[1])) { const cp = el("clipPath", { id: uid + "pc" + nc++ }, defs); clipMap.set(m[1], { src: findClip(m[1]), cp, path: el("path", {}, cp) }); } return clipMap.get(m[1]); };
    const nodes = [];
    const walk = (src, parent) => {
      for (const c of [...src.children]) {
        const tag = c.tagName;
        if (tag === "defs" || tag === "clipPath" || tag === "linearGradient" || tag === "radialGradient") continue;
        const cl = c.getAttribute("clip-path");
        if (tag === "g") { const g = el("g", {}, parent); nodes.push({ src: c, g, kind: "g", clip: cl ? mapClip(cl) : null }); walk(c, g); continue; }
        if (!PJ_TAGS.has(tag)) continue;
        const g = el("g", {}, parent);
        nodes.push({ src: c, g, kind: "shape", paths: [], local: null, clip: cl ? mapClip(cl) : null });
      }
    };
    walk(T.body, T.pjG);
    T.pj = { nodes, clipMap };
  }
  // local polylines → near-plane clipped, projected path strings (one per sub-path, with its mean scale)
  function pjProject(Q, subs, M, near) {
    const res = [];
    for (const sp of subs) {
      const P = sp.pts.map((p) => pjApply(M, p)), nP = P.length; if (!nP) continue;
      const segs = sp.closed ? nP : nP - 1, dense = [P[0]];
      for (let k = 0; k < segs; k++) { const a = P[k], b = P[(k + 1) % nP], n = Math.min(60, Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / 48))); for (let j = 1; j <= n; j++) dense.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }
      if (sp.closed) dense.pop();
      const q3 = dense.map((p) => Q.p3(p[0], p[1]));
      const inside = (q) => q[2] >= near, cut = (a, b) => { const u = (near - a[2]) / (b[2] - a[2]); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, near]; };
      const pts3 = [];
      if (sp.closed) { for (let k = 0; k < q3.length; k++) { const a = q3[k], b = q3[(k + 1) % q3.length]; if (inside(a)) { pts3.push(a); if (!inside(b)) pts3.push(cut(a, b)); } else if (inside(b)) pts3.push(cut(a, b)); } }
      else { for (let k = 0; k < q3.length; k++) { const a = q3[k]; if (inside(a)) { if (k && !inside(q3[k - 1])) pts3.push(cut(q3[k - 1], a)); pts3.push(a); } else if (k && inside(q3[k - 1])) pts3.push(cut(q3[k - 1], a)); } }
      if (pts3.length < 2) continue;
      const pr = pts3.map((q) => trProj(Q.G, q)).filter(Boolean); if (pr.length < 2) continue;
      let sS = 0, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (const p of pr) { sS += p[2]; if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
      if (maxX < -400 || minX > 2320 || maxY < -400 || minY > 1480) continue; // off frame
      res.push({ d: "M" + pr.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L") + (sp.closed ? " Z " : " "), s: sS / pr.length });
    }
    return res;
  }
  function pjDraw(T, Q) {
    const near = Q.G.F / 9; // nothing nearer than where a person would be ≈ 9× the plate scale
    const matOf = (e) => { const chain = []; for (let n = e; n && n !== T.body.parentNode; n = n.parentNode) chain.unshift(n); let M = [1, 0, 0, 1, 0, 0]; for (const n of chain) M = pjMul(M, pjMat(n.getAttribute && n.getAttribute("transform"))); return M; };
    for (const [, C] of T.pj.clipMap) { if (!C.src) continue; let d = ""; for (const c of C.src.children) d += pjProject(Q, pjShape(c), matOf(c), near).map((x) => x.d).join(""); C.path.setAttribute("d", d || "M-9,-9 L-9,-8 L-8,-8 Z"); }
    for (const N of T.pj.nodes) {
      const src = N.src, op = src.getAttribute("opacity");
      if (N.kind === "g") { N.g.setAttribute("opacity", op == null ? 1 : op); if (N.clip) N.g.setAttribute("clip-path", `url(#${N.clip.cp.getAttribute("id")})`); continue; }
      if (op != null && +op <= 0.001) { N.g.setAttribute("opacity", 0); continue; }
      N.g.setAttribute("opacity", op == null ? 1 : op);
      if (N.clip) N.g.setAttribute("clip-path", `url(#${N.clip.cp.getAttribute("id")})`);
      const dNow = src.getAttribute("d") || src.getAttribute("width") || src.getAttribute("points") || src.getAttribute("r");
      if (!N.local || dNow !== N.dSeen) { N.local = pjShape(src); N.dSeen = dNow; }
      const res = pjProject(Q, N.local, matOf(src), near);
      const sw = parseFloat(src.getAttribute("stroke-width") || "0"), stroked = sw > 0 && (src.getAttribute("stroke") || "none") !== "none";
      const groups = new Map();
      for (const r of res) { const key = stroked ? Math.round(Math.log(r.s) / 0.18) : 0; if (!groups.has(key)) groups.set(key, { d: "", s: 0, n: 0 }); const G2 = groups.get(key); G2.d += r.d; G2.s += r.s; G2.n++; }
      let k = 0;
      for (const [, G2] of groups) {
        let pth = N.paths[k]; if (!pth) { pth = el("path", {}, N.g); N.paths.push(pth); }
        for (const a of PJ_ATTRS) { const v = src.getAttribute(a); if (v == null) pth.removeAttribute(a); else pth.setAttribute(a, v); }
        if (src.getAttribute("fill") == null) pth.setAttribute("fill", "#000");
        pth.setAttribute("d", G2.d); pth.setAttribute("stroke-width", stroked ? ((sw * G2.s) / G2.n).toFixed(2) : 0);
        k++;
      }
      for (; k < N.paths.length; k++) N.paths[k].setAttribute("d", "M-9,-9 Z");
    }
  }
  // free the projected nodes of a shot that left the screen (memory)
  function pjFree(T) { if (!T.pj) return; while (T.pjG.firstChild) T.pjG.removeChild(T.pjG.firstChild); for (const [, C] of T.pj.clipMap) C.cp.remove(); T.pj = null; }
  // perspective track (H2-E011, 2026-10-24): track = [[x, y, s], …] — the rail centre line on the ground at two (or more) depths
  // with the figure scale there. Screen x, y are linear in s along a straight line, so the line is lifted to 3D (camera at the
  // origin, the principal point at x 960 and the horizon at the line's vanishing point): X = (x−cx)/s, Y = (y−cy)/s, Z = F/s
  // (rig units). F (px) only sets how long the line is in metres: `trackLen` (metres from the first to the last point) solves
  // it, else `focal` (default 1700). Distances along the line are then real train lengths.
  function trackGeo(o) {
    const pts = o.track, cx = 960;
    let cy = 540;
    if (pts.length >= 2 && Math.abs(pts[0][2] - pts[1][2]) > 0.02 * pts[0][2]) cy = pts[0][1] - (pts[0][2] * (pts[1][1] - pts[0][1])) / (pts[1][2] - pts[0][2]);
    const mk = (F) => pts.map(([x, y, s]) => [(x - cx) / s, (y - cy) / s, F / s]);
    const lenOf = (Q) => { let L = 0; for (let i = 1; i < Q.length; i++) L += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]); return L; };
    let F = o.focal || 1700;
    if (o.trackLen) { const want = o.trackLen * 55.6; let a = 20, b = 1e5; for (let k = 0; k < 70; k++) { const m = (a + b) / 2; if (lenOf(mk(m)) < want) a = m; else b = m; } F = (a + b) / 2; }
    const P3 = mk(F), cum = [0];
    for (let i = 1; i < P3.length; i++) cum.push(cum[i - 1] + Math.hypot(P3[i][0] - P3[i - 1][0], P3[i][1] - P3[i - 1][1], P3[i][2] - P3[i - 1][2]));
    return { F, cx, cy, P3, cum, L: cum[cum.length - 1] || 1 };
  }
  function trackPt(G, d) { // 3D point at distance d (rig units) from the first point, extrapolated past both ends
    const P3 = G.P3, c = G.cum; let i = 0;
    while (i < P3.length - 2 && d > c[i + 1]) i++;
    const a = P3[i], b = P3[i + 1], L = c[i + 1] - c[i] || 1, u = (d - c[i]) / L;
    return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], dir: [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L] };
  }
  const trProj = (G, q) => (q[2] > G.F * 0.01 ? [G.cx + (G.F * q[0]) / q[2], G.cy + (G.F * q[1]) / q[2], G.F / q[2]] : null);
  function trackU(o, t) { let u = o.pos ?? 0; for (const m of o.moves || []) { if (t < m.at) break; if (typeof m.to !== "number") continue; const k = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2))); u = lerp(u, m.to, k); if (k < 1) break; } return u; }
  // the train on its track now: side-face points, the near end face and the front face mappings (local → stage matrices)
  function trPersp(T, o, t) {
    const G = T.geo, f = o.face || 1, dF = trackU(o, t) * G.L, last = T.cars[T.cars.length - 1];
    const dOf = (lx) => (f > 0 ? dF - lx : dF + lx);
    // the side facing the camera is judged at the train point FARTHEST in front of the camera: the middle of the train can be
    // behind the camera (a train entering past the lens), where x/z changes sign and flipped the side every few frames — the
    // whole train jumped sideways ~1.5 m (owner 2026-10-24, H2-E011 viaduct)
    const mid = [0, last.xb / 2, last.xb].map((lx) => trackPt(G, dOf(lx))).reduce((a, b) => (b.p[2] > a.p[2] ? b : a));
    const nrm = (dir) => { const l = Math.hypot(dir[0], dir[2]) || 1; return [dir[2] / l, 0, -dir[0] / l]; };
    let n0 = nrm(mid.dir), sg = -mid.p[0] * n0[0] - mid.p[2] * n0[2] > 0 ? 1 : -1;
    if (o.side === "left" || o.side === "right") { const q = mid.p, xa = (q[0] + n0[0] * 75) / (q[2] + n0[2] * 75), xb = (q[0] - n0[0] * 75) / (q[2] - n0[2] * 75); sg = (o.side === "left") === xa < xb ? 1 : -1; }
    const at3 = (d, lat, h) => { const { p, dir } = trackPt(G, d), n = nrm(dir); return [p[0] + n[0] * sg * lat, p[1] + h, p[2] + n[2] * sg * lat]; };
    const pt = (lx, h, lat) => trProj(G, at3(dOf(lx), lat ?? 75, h));
    // inset (track units, signed toward the body): a sloped nose leans back — the face's top sits `inset` behind its foot, so the
    // head-on face lies on the slope instead of standing as a full-height block at the tip (owner 2026-10-24, H2-E011 review)
    const faceAt = (d, inset) => { // local face coords (x −75…75, y up) → stage; +x to the right on screen
      const L0 = trProj(G, at3(d, -75, 0)), R0 = trProj(G, at3(d, 75, 0)), T0 = trProj(G, at3(d + (inset || 0), 0, -210));
      if (!L0 || !R0 || !T0) return null;
      const [l, r] = L0[0] <= R0[0] ? [L0, R0] : [R0, L0], c = trProj(G, at3(d, 0, 0));
      return { m: affine([[-75, 0], [75, 0], [0, -210]], [l, r, T0]), base: c, s: c[2] };
    };
    const nearD = f > 0 ? dF : dF + last.xb, ins = (type) => TR_INSET[type] || 0;
    // the body runs toward +d from the near end; from the front end it runs toward +d when arriving (f > 0), −d when leaving
    const nearIns = ins(f > 0 ? T.cars[0].nf : last.nr), frontIns = ins(T.cars[0].nf) * (f > 0 ? 1 : -1);
    const p3 = (lx, h, lat) => at3(dOf(lx), lat ?? 75, h);
    return { G, f, dF, dOf, pt, p3, faceAt, nearD, near: faceAt(nearD, nearIns), frontFace: faceAt(dF, frontIns), sg };
  }
  // where the train is now (stage): x, y (rail), s — moves may carry `s` (a front view growing as it comes at the camera)
  function trainAt(o, t, S) {
    let x = o.x, y = o.y, s = o.s ?? null;
    for (const m of o.moves || []) {
      if (t < m.at) break;
      const u = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2)));
      if (m.s != null) { const s0 = s ?? scaleAt(S.plate, y); s = lerp(s0, m.s, u); }
      x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u);
      if (u < 1) break;
    }
    return [x, y, s ?? scaleAt(S.plate, y)];
  }
  function drawTrain(T, o, t, on, S) {
    const run = inRanges(trRanges(o.run), t), vib = run ? Math.sin(t * 62) * 0.7 + Math.sin(t * 23) * 0.4 : 0;
    let tr, glow = 1, bloomK = 1, faceIsFront = T.front;
    if (T.persp && !on) { if (T.slices.length) T.freePool(T.slices); if (T.slices2.length) T.freePool(T.slices2); if (T.pj) pjFree(T); }
    if (T.persp) { // perspective: slices of the side drawing on the receding side face, the near end face, the glare at the front
      const Q = trPersp(T, o, t);
      faceIsFront = Q.f > 0;
      T.g.setAttribute("transform", "");
      const slicePass = (POOL, off, tag, parent) => { if (!on) return; const last = T.cars[T.cars.length - 1], lxN = Q.f > 0 ? 6 : last.xb - 6, lxF = Q.f > 0 ? last.xb - 6 : 6, dirL = Math.sign(lxF - lxN);
        let lx = lxN, k = 0, guard = 0;
        // slices are spent only on the part of the train that is on screen: a stretch behind the camera, too close to it or
        // fully off frame is skipped without using a slice (else the pool ran out near the camera and the last slice
        // smeared the whole far train into one wedge — owner 2026-10-24, H2-E011 viaduct)
        const offScreen = (q) => q.every((r2) => r2.every((v) => v && v[0] < -260)) || q.every((r2) => r2.every((v) => v && v[0] > 2180)) || q.every((r2) => r2.every((v) => v && v[1] > 1340));
        while (k < T.poolMax && (lx - lxF) * dirL < 0 && guard++ < 4000) {
          // slice edges sit on a FIXED grid in the train's own units (every STEP units along the train), so they travel with the
          // train: an edge recomputed from the moving near end slid across the nose every few frames and the affine error made
          // the train jump and warp (owner 2026-10-24: "flickering, distorting, jerky" on the viaduct)
          // the step shrinks near the camera (a power of two, so every grid is a refinement of the coarser one and stays fixed
          // on the train): about 22 screen px per slice, never coarser than `sliceStep`
          const sLoc = Math.max(0.01, trackPt(Q.G, Q.dOf(lx)).p[2] > 0 ? Q.G.F / trackPt(Q.G, Q.dOf(lx)).p[2] : 1);
          const STEP = clamp(2 ** Math.floor(Math.log2(26 / sLoc)), 4, o.sliceStep || 256); // 13–26 screen px per slice, near and far
          const offS = off % STEP;
          let nx = dirL > 0 ? (Math.floor((lx - offS) / STEP + 1e-9) + 1) * STEP + offS : (Math.ceil((lx - offS) / STEP - 1e-9) - 1) * STEP + offS;
          if ((nx - lxF) * dirL > 0) nx = lxF;
          const l0 = Math.min(lx, nx), l1 = Math.max(lx, nx);
          // two height bands (rail → waist, waist → roof), each two triangles: exact at the rail, the waist and the roof line.
          // The lower triangle's clip covers its whole band rectangle and the upper one is drawn over it, so the antialiased
          // diagonal never shows the plate through (thin "/" hairlines across the body with small slices)
          const ys = [0, -105, -210], q = ys.map((yy) => [Q.pt(l0, yy), Q.pt(l1, yy)]);
          if (q.some((r2) => !r2[0] || !r2[1] || r2[0][2] > 6 || r2[1][2] > 6) || offScreen(q)) { lx = nx; continue; }
          const L = POOL[k] || T.mkSlice(POOL, tag, parent); k++;
          // each band = two exact triangles meeting on the diagonal, overlapping their neighbours by ~1.5 screen px only (a wide
          // overlap shows the neighbour's slightly different affine as saw teeth along the roof and waist lines near the camera)
          const ppu = Math.max(0.05, Math.hypot(q[0][1][0] - q[0][0][0], q[0][1][1] - q[0][0][1]) / Math.max(1, l1 - l0)), ov = clamp(1.5 / ppu, 0.6, 3);
          const x0 = f1(l0 - ov), x1 = f1(l1 + ov);
          for (let bnd = 0; bnd < 2; bnd++) {
            const yb = ys[bnd], yt = ys[bnd + 1], A = L.tri[bnd * 2], B = L.tri[bnd * 2 + 1], lo = bnd === 0 ? 100 : yb + ov, hi = bnd === 1 ? -480 : yt - ov;
            A.r.setAttribute("points", `${x0},${f1(yb + ov)} ${x1},${f1(yt + ov)} ${x1},${f1(lo)} ${x0},${f1(lo)}`); // below the diagonal
            B.r.setAttribute("points", `${x0},${f1(hi)} ${x1},${f1(hi)} ${x1},${f1(yt - ov)} ${x0},${f1(yb - ov)}`); // above it
            A.u.setAttribute("transform", affine([[l0, yb], [l1, yb], [l1, yt]], [q[bnd][0], q[bnd][1], q[bnd + 1][1]]));
            B.u.setAttribute("transform", affine([[l0, yb], [l1, yt], [l0, yt]], [q[bnd][0], q[bnd + 1][1], q[bnd + 1][0]]));
            A.u.setAttribute("opacity", 1); B.u.setAttribute("opacity", 1);
          }
          lx = nx;
        }
        if ((lx - lxF) * dirL < 0 && k >= T.poolMax && !T._warnedSlices) { T._warnedSlices = true; console.warn("[train] slice pool exhausted: raise `slices`", o.id, "at lx", Math.round(lx), "of", Math.round(lxF), "s", (Q.G.F / Math.max(1, trackPt(Q.G, Q.dOf(lx)).p[2])).toFixed(2)); }
        for (; k < POOL.length; k++) POOL[k].tri.forEach((q) => q.u.setAttribute("opacity", 0));
      };
      const hidePool = (POOL) => POOL.forEach((x) => x.tri.forEach((q) => q.u.setAttribute("opacity", 0)));
      if (o.slicesMode) { // the old clipped-slice renderer (kept for comparison only)
        if (o.debugPass === 2) hidePool(T.slices); else slicePass(T.slices, 0, "a", T.slicesG);
        if (T.slices2G) { if (o.debugPass === 1) hidePool(T.slices2); else slicePass(T.slices2, (o.sliceStep || 40) / 2, "b", T.slices2G); }
      } else if (on) { if (!T.pj) pjBuild(T, T.pjDefs, T.uid); T.pjQ = Q; } // projected at the END of drawTrain (after lights / doors / dead update)
      const roofUp = trackPt(Q.G, Q.dF).p[1] - 213 > 0; // camera above the roof: its top shows (a signal box, a footbridge)
      if (roofUp) {
        let d = "", sw = 0;
        // the roof of each car sampled along its length (a single quad smears when one end is near the camera): only the part
        // in front of the near limit is drawn
        for (const c of T.cars) {
          const ra = c.xa - (TR_ROOF_INSET[c.nf] || 0), rb = c.xb + (TR_ROOF_INSET[c.nr] || 0), n = 12, e1 = [], e2 = [];
          for (let i = 0; i <= n; i++) { const lx = ra + ((rb - ra) * i) / n, a = Q.pt(lx, -207, 70), b = Q.pt(lx, -207, -70); if (!a || !b || a[2] > 3.2 || b[2] > 3.2) continue; e1.push(a); e2.push(b); }
          if (e1.length < 2) continue; d += polyD([...e1, ...e2.reverse()]); sw = Math.max(sw, e1[0][2]);
        }
        T.roofP.setAttribute("d", d); T.roofP.setAttribute("stroke-width", Math.max(1, 2.4 * sw).toFixed(2)); T.roofP.setAttribute("opacity", 1);
      } else T.roofP.setAttribute("opacity", 0);
      if (Q.near) { T.faceG.setAttribute("transform", Q.near.m); T.faceG.setAttribute("opacity", 1); } else T.faceG.setAttribute("opacity", 0);
      tr = Q.frontFace ? Q.frontFace.m : "scale(0)";
      if (!faceIsFront) { glow = 0.35; bloomK = 0; }
      o._z = o.z ?? (Q.near ? Q.near.base[1] : 0);
    } else {
      const [x, y, s] = trainAt(o, t, S), f = T.front ? 1 : o.face || 1;
      o._z = o.z ?? y;
      tr = `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(f * s).toFixed(4)},${s.toFixed(4)})`;
      T.g.setAttribute("transform", tr);
    }
    T.back.setAttribute("transform", tr); T.bloomG.setAttribute("transform", tr);
    T.body.setAttribute("transform", `translate(0,${vib.toFixed(2)})`);
    const vis = on ? 1 : 0;
    T.g.setAttribute("opacity", vis); T.back.setAttribute("opacity", vis); T.bloomG.setAttribute("opacity", vis);
    // headlight: full glare (head) or dipped (dim)
    const gl = clamp(o.glare ?? 1, 0, 1.5), hk = trRamp(o.head, t, 0.12, 0.25) * (1 + 0.025 * Math.sin(t * 23)), dk = trRamp(o.dim, t, 0.1, 0.2);
    const lampK = Math.max(hk, dk * 0.8), lampOn = (L, yes) => L.e.setAttribute("fill", yes && lampK > 0.05 ? "#fffef6" : "#cfd3d6");
    T.lamps.forEach((L) => lampOn(L, true)); T.faceLamps.forEach((L) => lampOn(L, faceIsFront));
    T.halo.setAttribute("opacity", (glow * (clamp(hk * Math.min(1, gl), 0, 1) + dk * 0.12)).toFixed(3));
    T.halo.setAttribute("r", (T.haloR * (hk > 0.01 ? 1 : 0.25)).toFixed(1));
    if (T.beam) { T.beam.setAttribute("opacity", Math.max(hk * Math.min(1, gl), dk * 0.3).toFixed(3)); T.pool.setAttribute("opacity", (hk * 0.9 + dk * 0.2).toFixed(3)); }
    T.bloom.setAttribute("opacity", (bloomK * Math.max(hk * Math.min(1, 0.4 + gl * 0.6), dk * 0.35)).toFixed(3));
    // the glare also lights the plate pieces used as occluders (they are redrawn over the back layer)
    if (!T.fgDone && S.fg) { T.fgDone = true; S.fg.forEach((F) => { const g = el("g", {}, F.g), c = el("circle", { cx: T.hc[0], cy: T.hc[1], r: T.haloR, fill: T.haloFill, opacity: 0 }, g); T.fgHalos.push({ g, c }); }); }
    T.fgHalos.forEach((H2) => { H2.g.setAttribute("transform", tr); H2.c.setAttribute("opacity", on ? T.halo.getAttribute("opacity") : 0); H2.c.setAttribute("r", T.halo.getAttribute("r")); });
    // tail / marker lamps (side: red lamps at the back end; the end face: markers white with the headlights, red as tail lamps)
    const tk = inRanges(trRanges(o.tail), t);
    T.tails.forEach((L) => { L.e.setAttribute("fill", tk ? "#ff4a3a" : "#7a1f1a"); L.halo.setAttribute("opacity", tk ? 0.5 : 0); });
    T.faceTails.forEach((L) => { L.e.setAttribute("fill", tk ? "#ff4a3a" : faceIsFront && lampK > 0.05 ? "#fff6d8" : "#cfd3d6"); L.halo.setAttribute("opacity", tk ? 0.5 : 0); });
    const cabLit = inRanges(trRanges(o.cab_lights), t);
    T.glassEls.forEach((g) => g.setAttribute("fill", cabLit ? "#ffd98a" : "#2a3540"));
    if (T.front) return;
    // carriage lights + the dead behind the glass
    const lit = trRamp(o.lights, t, 0.15, 0.15), deadOn = o.dead === true || inRanges(o.dead, t);
    const seen = o.seen ?? lerp(0.16, 0.55, clamp(hk * gl, 0, 1));
    if (T.inside) T.inside.setAttribute("fill", lit > 0.5 ? "#ffd36e" : "#0d1317");
    if (T.dead) T.dead.setAttribute("opacity", deadOn ? 1 : 0);
    if (T.glint) T.glint.setAttribute("fill-opacity", lit > 0.5 ? 0.04 : 0.09);
    if (T.sheen) {
      if (lit > 0.5) { T.sheen.setAttribute("fill", "#fff4d0"); T.sheen.setAttribute("fill-opacity", 0.12); }
      else { T.sheen.setAttribute("fill", deadOn ? "#0b1116" : "#1a2530"); T.sheen.setAttribute("fill-opacity", (deadOn ? 1 - seen : 0.55).toFixed(3)); }
    }
    if (T.spill) T.spill.setAttribute("opacity", (lit * 0.9).toFixed(3));
    // doors
    T.doors.forEach((Dd) => {
      const v = clamp(keyAt(Dd.D.open, t, 0), 0, 1), c0 = Dd.D.cx, w = TR_DOOR * v;
      Dd.gapR.setAttribute("x", f1(c0 - w)); Dd.gapR.setAttribute("width", f1(2 * w));
      Dd.L.g.setAttribute("transform", `translate(${f1(-(TR_DOOR + 2) * v)},0)`); Dd.Rt.g.setAttribute("transform", `translate(${f1((TR_DOOR + 2) * v)},0)`);
      Dd.inside.setAttribute("fill", lit > 0.5 ? "#f2cf7c" : "#0c1013");
      if (Dd.deadG) Dd.deadG.setAttribute("opacity", deadOn ? 1 : 0);
      const ds = lit > 0.5 ? 1 : o.seen != null ? Math.max(o.seen, 0.3) : lerp(0.5, 0.88, clamp(hk * gl, 0, 1));
      Dd.shade.setAttribute("opacity", (1 - ds).toFixed(3));
      [Dd.L, Dd.Rt].forEach((Lf) => { Lf.wv.setAttribute("fill", lit > 0.5 ? "#ffd36e" : "#1a2530"); });
    });
    // roof exhaust while the engine runs (drifts back, away from the direction of travel)
    T.puffs.forEach((p) => { const age = (t * 0.9 + p.k / 3) % 1; p.e.setAttribute("cx", f1(p.x - age * 70)); p.e.setAttribute("cy", f1(-226 - age * 90)); p.e.setAttribute("r", f1(8 + age * 26)); p.e.setAttribute("opacity", run ? (0.55 * (1 - age)).toFixed(3) : 0); });
    if (T.e16tick) T.e16tick(t, on, S); // H2-E016 v04: wheels / rods / brake wheels / derail / tops
    if (T.pjQ) { pjDraw(T, T.pjQ); T.pjQ = null; }
  }
  // rider seat on a train (stage px): side "cab" / "rear_cab" / "door"; front "cab" / "cab2"
  function trainSeat(T, o, seat, t, S) {
    if (T.K.e16 && T.K.e16.seat) return T.K.e16.seat(T, o, seat, t, S); // H2-E016 v04: the shunter's own seats
    if (T.persp) { // perspective: cab behind the near end's windscreen (arriving), door = the first open door on the side face
      const Q = trPersp(T, o, t), z = o.z ?? (Q.near ? Q.near.base[1] : 0);
      if (seat === "door") { const D = T.doorList[0], c0 = T.cars[0], cx = D ? D.cx : c0.doors[0] != null ? c0.doors[0] : c0.xa - 300, p = Q.pt(cx, TR_FLOOR, 75) || [0, 0, 1]; return { x: p[0], y: p[1], s: p[2], face: Q.f, z: z + 1, pose: "stand" }; }
      const E = Q.near || Q.frontFace, m = E ? /matrix\(([^)]+)\)/.exec(E.m)[1].split(" ").map(Number) : [1, 0, 0, 1, 0, 0], lx = seat === "cab2" ? 30 : -30, ly = -104;
      return { x: m[0] * lx + m[2] * ly + m[4], y: m[1] * lx + m[3] * ly + m[5], s: E ? E.s : 1, face: 1, z: z - 1, pose: "stand_front" };
    }
    const [x, y, s] = trainAt(o, t, S), f = T.front ? 1 : o.face || 1, z = o.z ?? y;
    if (T.front) { const dx = seat === "cab2" ? 30 : -30; return { x: x + dx * s, y: y - 104 * s, s, face: 1, z: z - 1, pose: "stand_front" }; }
    const K = T.K, c0 = T.cars[0], cl = T.cars[T.cars.length - 1];
    if (seat === "door") {
      const D = T.doorList[0], cx = D ? D.cx : c0.doors[0] != null ? c0.doors[0] : c0.xa - 300;
      return { x: x + f * cx * s, y: y + TR_FLOOR * s, s, face: f, z: z + 1, pose: "stand" };
    }
    const rear = seat === "rear_cab", type = rear ? cl.nr : c0.nf, C = TR_CAB[type] || TR_CAB.flat;
    const wx = C.win.reduce((a, p) => a + p[0], 0) / C.win.length, lift = type === "slope" ? -78 : -56;
    const lx = rear ? cl.xb - wx : c0.xa + wx;
    return { x: x + f * lx * s, y: y + lift * s, s, face: rear ? -f : f, z: z - 1, pose: "stand" };
  }
  // ---------------------------------------------------------------- H2-E016 v04 (2026-11-02, lawyer — the railway in Act 2)
  // Train kinds "shunter" (a green class-08-style diesel shunting engine, `plough: true` = a steel snowplough on the front) and
  // "stone_wagons" (a rake of open four-wheeled mineral wagons heaped with crushed stone: brake wheels wound off one by one, a
  // runaway, a derail), drawn by their own makers through the TRAIN[kind].e16 hooks (make / tick / seat) so side view, front view,
  // perspective `track`, moves, head, run, tail and riders all go through the normal train object. Plus OBJ trolley (the
  // platelayers' hand-pumped rail trolley, two riders pumping the see-saw handle).
  //   shunter: ≈ 9 m = 515 units over the buffers (x = 0 the front buffers; the plough reaches 46 further), long bonnet in front
  //   (top 152), cab at the rear (roof 224), six 1.15 m wheels with coupling rods. Riders (seat): side "cab" (behind the cab side
  //   window), "door" (standing in the cab doorway, drawn in front — with `cabDoor` open; pose "lean_cab" leans out of it),
  //   front view / perspective "cab" | "cab2" (behind the cab front windows, over the bonnet). Fields: color, roof, plough,
  //   chevrons (default true: yellow/black buffer beams), cabDoor: true | [[t, 0..1]], plus every train field.
  //   stone_wagons: wagons 6.5 m = 370 over the buffers (body 330, sides 142 high + the stone heap ≈ 172), cars 30 (1–40), no
  //   locomotive. brakes: [[t, n], …] = how many brake wheels are wound OFF by t (linear between keys; wagon k's wheel spins
  //   0.6 s while it comes off, its brake blocks pull off the wheels); brakeFrom: "front" (default: wagon 1 = the front) | "rear".
  //   derail: { at, dur? (2.4), n? (5 front wagons) } = the front wagons pitch, drop off the rail and slide apart, stone spills,
  //   dust rolls up (end the rake's moves near `at` with ease "out"). seed, color (one colour for every wagon).
  const SHU = { L: 515, wx: [-170, -270, -370], wr: 33, crank: 13, bonX: -38, cabX: [-330, -486], top: -152, wall: -212, foot: -72, door: [-422, -470] };
  const WAG = { L: 330, buf: 20, pitch: 370, wr: 27, axle: 82, side: -142 };
  const e16Mat = (deg, cx, cy, dx, dy, sy) => { // rotate `deg` about (cx, cy) after squashing y by sy about it, then move (dx, dy) — as a matrix() (the perspective projector reads translate / matrix / scale only)
    const r = deg * D2R, c = Math.cos(r), s = Math.sin(r), k = sy ?? 1, a = c, b = s, cc = -s * k, d = c * k;
    return `matrix(${a.toFixed(5)} ${b.toFixed(5)} ${cc.toFixed(5)} ${d.toFixed(5)} ${(cx + (dx || 0) - a * cx - cc * cy).toFixed(2)} ${(cy + (dy || 0) - b * cx - d * cy).toFixed(2)})`;
  };
  // the forward distance (rig units) the train has run since t = 0: wheel spin, rods
  function e16Travel(T, o, t, S) {
    if (T.persp) return -(o.face || 1) * (trackU(o, t) - trackU(o, 0)) * T.geo.L;
    const [x, , s] = trainAt(o, t, S), [x0] = trainAt(o, 0, S);
    return ((o.face || 1) * (x - x0)) / (s || 1);
  }
  // perspective set-up for the H2-E016 kinds (as makeTrain's `track` branch, projector only)
  function e16Persp(T, o, C, nearFace) {
    T.persp = true; T.geo = trackGeo(o);
    T.body.setAttribute("id", T.uid + "sd");
    el("defs", {}, T.g).appendChild(T.body);
    T.e16Tops = el("g", {}, T.g);
    T.roofP = el("path", { fill: "none", opacity: 0 }, T.g); // the generic box roof stays invisible: e16Tops draws the real tops
    T.poolMax = 0; T.mkSlice = () => null; T.freePool = (pool) => { pool.length = 0; };
    T.e16Far = el("g", {}, T.g); // a face standing behind the near one (the shunter's cab front over the bonnet)
    T.pjG = el("g", {}, T.g); T.pjDefs = C.defs; T.pjFree = () => pjFree(T);
    T.slicesG = el("g", {}, T.g); T.slices2G = null; T.slices = []; T.slices2 = [];
    T.faceG = el("g", {}, T.g); nearFace(T.faceG);
  }
  // tops seen from above in perspective: [{ a, b (local x range), h (height, units), w (half width), fill, skip? }]
  function e16DrawTops(T, o, t, Q, tops) {
    if (!T.e16TopP) T.e16TopP = tops.map((q) => el("path", { fill: q.fill, stroke: INK, "stroke-linejoin": "round" }, T.e16Tops));
    const y0 = trackPt(Q.G, Q.dF).p[1];
    tops.forEach((q, i) => {
      const P = T.e16TopP[i];
      if (q.skip || !(y0 - q.h > 0)) { P.setAttribute("opacity", 0); return; }
      const e1 = [], e2 = []; let sw = 0;
      for (let k = 0; k <= 8; k++) { const lx = q.a + ((q.b - q.a) * k) / 8, a = Q.pt(lx, -q.h, q.w), b = Q.pt(lx, -q.h, -q.w); if (!a || !b || a[2] > 3.2 || b[2] > 3.2) continue; e1.push(a); e2.push(b); sw = Math.max(sw, a[2]); }
      if (e1.length < 2) { P.setAttribute("opacity", 0); return; }
      P.setAttribute("d", polyD([...e1, ...e2.reverse()])); P.setAttribute("stroke-width", Math.max(0.8, 2.2 * sw).toFixed(2)); P.setAttribute("opacity", 1);
    });
  }
  const e16Q = (G) => (d, fill, w, extra, par) => el("path", { d, fill, stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 3, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par || G);
  // a two-tone rail line (ink under a lighter core): handrails, posts
  const e16Rail = (Q, d, w, c) => { Q(d, "none", 0, { stroke: INK, "stroke-width": w + 2.4 }); Q(d, "none", 0, { stroke: c, "stroke-width": w }); };
  // buffer beam with yellow/black chevrons (face coords), buffers, coupling hook, hoses
  function e16Beam(T, Q, G, y0, y1, chevrons, tag) {
    Q(`M-80,${y1} L80,${y1} L80,${y0} L-80,${y0} Z`, chevrons ? "#e3b52a" : "#b8322a", 2.4);
    if (chevrons) {
      const cp = el("clipPath", { id: T.uid + "cv" + tag }, el("defs", {}, G)); el("path", { d: `M-80,${y1} L80,${y1} L80,${y0} L-80,${y0} Z` }, cp);
      let d = ""; const h = y1 - y0;
      for (let k = 0; k < 8; k++) { const c = k * 24 - 4; d += polyD([[c, y0], [c + 11, y0], [c + 11 + h * 0.5, y1], [c + h * 0.5, y1]]) + polyD([[-c, y0], [-c - 11, y0], [-c - 11 - h * 0.5, y1], [-c - h * 0.5, y1]]); }
      Q(d, "#18191b", 0, { "clip-path": `url(#${T.uid}cv${tag})` });
      Q(`M-80,${y1} L80,${y1} L80,${y0} L-80,${y0} Z`, "none", 2.4);
    }
    const by = (y0 + y1) / 2;
    for (const bx of [-56, 56]) { Q(rrect(bx - 7, by - 7, bx + 7, by + 7, 2), "#3b3f44", 1.8); Q(circ(bx, by, 12), "#5b6166", 2.2); Q(circ(bx, by, 5), "#8a9196", 1.2); }
    Q(`M-8,${by - 6} L8,${by - 6} L8,${by + 4} L3,${by + 11} L-3,${by + 11} L-8,${by + 4} Z`, "#2b2f33", 2);
    Q(`M-26,${y0} Q-30,${y0 + 12} -22,${y0 + 18} M26,${y0} Q30,${y0 + 12} 22,${y0 + 18}`, "none", 0, { stroke: "#b8322a", "stroke-width": 3.2 });
  }
  // ---- the shunter's faces (face coords: x −75…75 across, y up from the rail top 0). mode: "front" (front view: cab + bonnet),
  // "bonnet" (perspective near face — the cab front is drawn apart, 330 back), "cab" (that cab front), "rear" (the cab's back end)
  function e16ShFace(T, o, G, mode) {
    const col = o.color || "#2f6b3a", Q = e16Q(G), cab = mode !== "bonnet", low = mode !== "cab", chev = o.chevrons !== false;
    if (mode === "front") el("ellipse", { cx: 0, cy: 1, rx: 92, ry: 6, fill: "#000", opacity: 0.25 }, G);
    if (cab) {
      const wins = mode === "rear" ? "M-62,-202 L-16,-202 L-16,-160 L-62,-160 Z M16,-202 L62,-202 L62,-160 L16,-160 Z " : "M-66,-204 L-14,-204 L-14,-164 L-66,-164 Z M14,-204 L66,-204 L66,-164 L14,-164 Z ";
      const wb = mode === "cab" ? -150 : -84, wall = `M-75,${wb} L-75,-206 Q-74,-213 -66,-214 L66,-214 Q74,-213 75,-206 L75,${wb} Z `;
      Q(wall + wins, col, 3.2).setAttribute("fill-rule", "evenodd");
      Q("M-75,-150 L75,-150", "none", 0, { stroke: shadeHex(col, 0.62), "stroke-width": 2 }); // waist seam
      Q("M-81,-210 Q-79,-224 -62,-226 L62,-226 Q79,-224 81,-210 Z", o.roof || "#3a3f44", 2.4); // roof overhang
      Q("M-70,-217 L70,-217", "none", 0, { stroke: "#5b6166", "stroke-width": 2 }); // rain strip
      Q(wins, "none", 0, { stroke: "#15191c", "stroke-width": 5 });
      T.glassEls.push(Q(wins, "#2a3540", 2.2, { "fill-opacity": o.glass ?? 0.45 }));
      Q(wins, "none", 2.2);
      Q("M-58,-202 L-38,-186 M22,-202 L42,-186", "none", 0, { stroke: "#ffffff", "stroke-opacity": 0.25, "stroke-width": 4 });
      Q("M-40,-164 L-58,-186 M40,-164 L22,-186", "none", 0, { stroke: "#15191c", "stroke-width": 2.4 }); // wipers
      if (mode === "rear") { e16Rail(Q, "M-70,-96 L-70,-150 M70,-96 L70,-150", 2.4, "#d9dcdf"); Q(rrect(-30, -140, 30, -100, 3), shadeHex(col, 0.85), 2); Q("M-30,-120 L30,-120", "none", 0, { stroke: shadeHex(col, 0.6), "stroke-width": 1.6 }); }
    }
    if (low) {
      if (mode === "front") { Q("M-50,-66 L-50,0 L-38,0 L-38,-66 Z M38,-66 L38,0 L50,0 L50,-66 Z", "#1c1e20", 2.2); Q("M-38,-44 L38,-44 L38,-36 L-38,-36 Z", "#2b2f33", 1.6); } // wheels edge-on (flat front view only: in perspective the first axle is 170 back)
      else Q("M-46,-50 L46,-50 L40,-30 L-40,-30 Z", "#16191b", 0, { opacity: 0.7 }); // the dark underframe behind the beam
      Q("M-78,-80 L78,-80 L78,-88 L-78,-88 Z", "#23272b", 2.4); // footplate edge
      e16Beam(T, Q, G, -50, -80, chev, mode);
    }
    if (mode === "front" || mode === "bonnet") {
      Q("M-62,-88 L-62,-141 Q-62,-153 -50,-153 L50,-153 Q62,-153 62,-141 L62,-88 Z", col, 3.2); // bonnet front
      Q("M-58,-148 L-58,-94", "none", 0, { stroke: "#ffffff", "stroke-opacity": 0.2, "stroke-width": 4 });
      Q(rrect(-44, -134, 44, -94, 3), "#1f2427", 2.2); // radiator grille
      let sl = ""; for (let y = -129; y <= -99; y += 5) sl += `M-40,${y} L40,${y} `;
      Q(sl, "none", 0, { stroke: "#4f565c", "stroke-width": 2.2 }); Q("M0,-134 L0,-94", "none", 0, { stroke: "#15191c", "stroke-width": 2.4 });
      Q("M-6,-153 L-5,-172 L5,-172 L6,-153 Z", "#2b2f33", 2); Q("M-8,-175 L8,-175 L8,-171 L-8,-171 Z", "#1d2024", 1.6); // exhaust stack
      e16Rail(Q, "M-68,-92 L-68,-148 M68,-92 L68,-148", 2.4, "#d9dcdf"); // grab rails on the walkway corners
      Q(circ(0, -144, 7.5), "#1d2024", 2.2);
      T.faceLamps.push({ ring: Q(circ(0, -144, 6), "#c9cdd1", 2), e: Q(circ(0, -144, 4.4), "#cfd3d6", 1.4) });
    }
    if (low) for (const [mx, my] of mode === "rear" ? [[-52, -100], [52, -100], [0, -94]] : [[-52, -100], [52, -100]]) {
      Q(circ(mx, my, 6), "#3b3f44", 2);
      if (mode === "rear" && mx === 0) { T.faceLamps.push({ ring: Q(circ(mx, my, 5), "#c9cdd1", 1.6), e: Q(circ(mx, my, 3.6), "#cfd3d6", 1.2) }); continue; }
      T.faceTails.push({ e: Q(circ(mx, my, 4.2), "#cfd3d6", 1.2), halo: el("circle", { cx: mx, cy: my, r: 26, fill: "#ff3b2f", opacity: 0 }, G), x: mx, y: my });
    }
    if (o.plough && (mode === "front" || mode === "bonnet")) { // the snowplough head-on: a V wedge, the ridge toward you
      Q("M-90,-12 L0,2 L0,-100 L-84,-86 Z", "#a4abb1", 2.8); Q("M0,2 L90,-12 L84,-86 L0,-100 Z", "#5f676e", 2.8); // lit / shaded halves
      Q("M-90,-12 L0,2 L90,-12 L90,-21 L0,-7 L-90,-21 Z", "#2f3337", 2); // cutting edge
      Q("M-84,-86 L0,-100 L84,-86 L85,-79 L0,-92 L-85,-79 Z", "#40454a", 2); // the rolled top lip
      for (const [y, c] of [[-34, "#7f878d"], [-60, "#7f878d"]]) { const d = `M-87,${y - 8} L0,${y + 6} L87,${y - 8}`; Q(d, "none", 0, { stroke: INK, "stroke-width": 4.6 }); Q(d, "none", 0, { stroke: c, "stroke-width": 2.2 }); }
      Q("M0,2 L0,-100", "none", 0, { stroke: INK, "stroke-width": 3.4 }); Q("M-4,-6 L-4,-90", "none", 0, { stroke: "#ffffff", "stroke-opacity": 0.4, "stroke-width": 2.6 });
      Q("M-80,-20 L-70,-76 M-60,-17 L-52,-79", "none", 0, { stroke: "#ffffff", "stroke-opacity": 0.14, "stroke-width": 5 }); // a cold sheen on the lit half
      let rv = ""; for (let y = -16; y > -90; y -= 12) rv += circ(-8, y, 1.8) + circ(8, y, 1.8);
      for (const x of [-66, -36, 36, 66]) rv += circ(x, -42 + Math.abs(x) * 0.16 + 6, 1.8) + circ(x, -68 + Math.abs(x) * 0.16 + 6, 1.8);
      Q(rv, "#d4d8db", 0.8);
    }
  }
  // ---- the shunter's side drawing (local: x = 0 the front buffers, to −515; y = 0 the rail top)
  function e16ShSide(T, o, C) {
    const col = o.color || "#2f6b3a", dk = shadeHex(col, 0.6), P = C.P, B = T.body, side = !o.track;
    el("rect", { x: -515, y: -3, width: 515, height: 7, fill: "#000", opacity: 0.25 }, B);
    if (side) { // the cab interior behind the window and doorway (back layer: behind a rider in the cab, over the plate)
      P("M-338,-200 L-478,-200 L-478,-78 L-338,-78 Z", "#20272d", 0, T.back);
      P("M-352,-190 L-384,-190 L-384,-160 L-352,-160 Z", "#2c353d", 0, T.back); // the far side window
    }
    P("M-36,-72 L-482,-72 L-482,-42 L-36,-42 Z", "#262a2e", 2.4); // frames
    let holes = ""; for (const x of [-120, -220, -320, -420]) holes += rrect(x - 14, -64, x + 14, -50, 6);
    P(holes, "#15181b", 1.4);
    T.e16Wheels = [];
    for (const wx of SHU.wx) { // wheels: tyre, spoked centre, counterweight + crank boss (turn), hub
      P(circ(wx, -SHU.wr, SHU.wr), "#1c1e20", 2.6); P(circ(wx, -SHU.wr, SHU.wr - 4), "none", 0, null, { stroke: "#5b6166", "stroke-width": 2 });
      const g = el("g", {}, B); let sp = "";
      for (let k = 0; k < 12; k++) { const a = (k * 30 + 15) * D2R; sp += `M${f1(7 * Math.cos(a))},${f1(7 * Math.sin(a))} L${f1(26 * Math.cos(a))},${f1(26 * Math.sin(a))} `; }
      P(circ(0, 0, 27), "#30353a", 1.2, g); P(sp, "none", 0, g, { stroke: "#596067", "stroke-width": 2.6 });
      P("M-24,-12 A26,26 0 0,0 -24,12 L-14,8 A16,16 0 0,1 -14,-8 Z", "#23272b", 1.6, g); // counterweight (opposite the crank)
      P(circ(SHU.crank, 0, 6), "#6b7278", 1.6, g); P(circ(0, 0, 6.5), "#9aa1a7", 1.6, g);
      T.e16Wheels.push({ g, x: wx, y: -SHU.wr, r: SHU.wr });
    }
    T.e16Rod = el("g", {}, B); // the coupling rod over the crank pins (moves round with them)
    { const x0 = SHU.wx[2], x1 = SHU.wx[0], y = -SHU.wr; P(rrect(x0 - 6, y - 4.5, x1 + 6, y + 4.5, 4), "#a3aab0", 2, T.e16Rod); for (const x of SHU.wx) { P(circ(x, y, 6.5), "#8a9196", 1.8, T.e16Rod); P(circ(x, y, 2.4), "#3b3f44", 0, T.e16Rod); } }
    P("M-30,-72 L-490,-72 L-490,-84 L-30,-84 Z", "#23272b", 2.4); // footplate / valance
    P("M-34,-82 L-486,-82", "none", 0, null, { stroke: "#5b6166", "stroke-width": 1.6 });
    // steps under the cab door and at the front
    e16Rail((d, f, w, extra) => P(d, f, w, null, extra), "M-428,-72 L-428,-30 M-464,-72 L-464,-30 M-44,-72 L-44,-46 M-64,-72 L-64,-46", 1.8, "#3b3f44");
    P("M-432,-52 L-460,-52 L-460,-47 L-432,-47 Z M-432,-32 L-460,-32 L-460,-27 L-432,-27 Z M-40,-50 L-68,-50 L-68,-45 L-40,-45 Z", "#5b6166", 1.6);
    // buffer beams + buffers, front and rear
    for (const [a, sg] of [[-22, 1], [-493, -1]]) {
      P(polyD([[a, -88], [a - sg * 8, -88], [a - sg * 8, -46], [a, -46]]), o.chevrons === false ? "#b8322a" : "#e3b52a", 2.2);
      P(polyD([[a, -66], [a + sg * 14, -66], [a + sg * 14, -54], [a, -54]]), "#3b3f44", 1.8);
      P(polyD([[a + sg * 14, -73], [a + sg * 21, -73], [a + sg * 22, -47], [a + sg * 14, -47]]), "#5b6166", 2);
      P(`M${a + sg * 4},-58 L${a + sg * 12},-58 L${a + sg * 12},-52`, "none", 0, null, { stroke: "#2b2f33", "stroke-width": 3.2 }); // hook
    }
    // bonnet: doors with louvres, handles, hinges, a top edge
    P(`M${SHU.bonX},-84 L${SHU.bonX},-140 Q${SHU.bonX},-152 ${SHU.bonX - 12},-152 L-330,-152 L-330,-84 Z`, col, 3.2);
    P(`M${SHU.bonX - 10},-148 L-326,-148`, "none", 0, null, { stroke: "#ffffff", "stroke-opacity": 0.18, "stroke-width": 3 });
    const doors = [[-48, -110], [-116, -178], [-184, -246], [-252, -322]];
    let dd = "", lv = "", hd = "", hg = "";
    doors.forEach(([a, b], i) => {
      dd += rrect(b, -144, a, -92, 3);
      if (i < 2) for (let y = -134; y <= -102; y += 6) lv += `M${f1(b + 9)},${y} L${f1(a - 9)},${y} `;
      hd += `M${f1(a - 6)},-124 L${f1(a - 6)},-112 `; hg += rrect(b + 1, -136, b + 6, -130, 1) + rrect(b + 1, -106, b + 6, -100, 1);
    });
    P(dd, "none", 0, null, { stroke: dk, "stroke-width": 2.2 });
    P(lv, "none", 0, null, { stroke: shadeHex(col, 0.42), "stroke-width": 2.6 });
    P(hd, "none", 0, null, { stroke: "#c9cdd1", "stroke-width": 2.6 }); P(hg, "#3b3f44", 0.8);
    let rv = ""; for (let x = -46; x > -326; x -= 14) rv += circ(x, -88, 1.3); P(rv, shadeHex(col, 0.5), 0);
    P("M-118,-152 L-117,-172 L-105,-172 L-104,-152 Z", "#2b2f33", 2); P("M-121,-176 L-101,-176 L-101,-171 L-121,-171 Z", "#1d2024", 1.6); // exhaust stack
    // headlamp at the bonnet's front top (seen side-on), a lamp bracket
    P("M-46,-150 L-34,-150 L-34,-137 L-46,-137 Z", "#1d2024", 1.8);
    T.lamps.push({ ring: P(circ(-33, -143.5, 5.5), "#3b3f44", 1.6), e: P(circ(-33, -143.5, 3.8), "#cfd3d6", 1.2) });
    // cab: wall with the side window + doorway holes, door leaf, roof, grab rails
    const [c0, c1] = SHU.cabX, win = "M-342,-198 L-394,-198 L-394,-150 L-342,-150 Z ", dw = `M${SHU.door[0]},-200 L${SHU.door[1]},-200 L${SHU.door[1]},-84 L${SHU.door[0]},-84 Z `;
    P(`M${c0},-84 L${c0},${SHU.wall} L${c1},${SHU.wall} L${c1},-84 Z ` + win + dw, col, 3.2).setAttribute("fill-rule", "evenodd");
    P(`M${c0},-150 L${SHU.door[0]},-150 M${SHU.door[1]},-150 L${c1},-150`, "none", 0, null, { stroke: dk, "stroke-width": 2 });
    P(rrect(-478, -196, -474, -156, 1.5), "#2a3540", 1.4); // a slit window behind the door
    P(win, "none", 0, null, { stroke: "#15191c", "stroke-width": 5 });
    T.glassEls.push(P(win, "#2a3540", 2.2, null, { "fill-opacity": o.glass ?? 0.45 }));
    P("M-350,-150 L-372,-198", "none", 0, null, { stroke: "#ffffff", "stroke-opacity": 0.22, "stroke-width": 5 });
    if (side) { P(dw, "#2c353d", 0, T.back); P(`M${SHU.door[0] - 6},-190 L${SHU.door[1] + 6},-190 L${SHU.door[1] + 6},-150 L${SHU.door[0] - 6},-150 Z`, "#45525c", 0, T.back); } // the doorway's inside: the far door's window (back layer)
    T.e16Door = el("g", {}, B); // the door leaf: hinged at its rear edge, swings out (narrows toward the hinge)
    { const [a, b] = SHU.door, dwin = `M${a - 8},-192 L${b + 8},-192 L${b + 8},-152 L${a - 8},-152 Z`;
      P(`M${a},-200 L${b},-200 L${b},-84 L${a},-84 Z ` + dwin, col, 2.6, T.e16Door).setAttribute("fill-rule", "evenodd");
      T.glassEls.push(P(dwin, "#2a3540", 2, T.e16Door, { "fill-opacity": o.glass ?? 0.45 }));
      P(`M${a - 6},-122 L${a - 6},-110`, "none", 0, T.e16Door, { stroke: "#c9cdd1", "stroke-width": 2.8 });
      P(`M${a - 8},-140 L${b + 8},-140`, "none", 0, T.e16Door, { stroke: shadeHex(col, 0.62), "stroke-width": 1.6 }); }
    P(`M${c0 + 4},${SHU.wall} Q${c0 + 2},-224 ${c0 - 10},-224 L${c1 + 10},-224 Q${c1 - 2},-224 ${c1 - 6},${SHU.wall} Z`, o.roof || "#3a3f44", 2.4);
    P(`M${c0 - 8},-218 L${c1 + 8},-218`, "none", 0, null, { stroke: "#5b6166", "stroke-width": 1.8 });
    e16Rail((d, f, w, extra) => P(d, f, w, null, extra), `M${SHU.door[0] + 6},-96 L${SHU.door[0] + 6},-176 M${SHU.door[1] - 6},-96 L${SHU.door[1] - 6},-176 M-336,-96 L-336,-140`, 2.4, "#d9dcdf");
    // rear marker / tail lamp
    P(circ(c1 - 1, -100, 6), "#3b3f44", 1.8);
    T.tails.push({ e: P(circ(c1 - 1, -100, 4), "#7a1f1a", 1.2), halo: el("circle", { cx: c1 - 1, cy: -100, r: 30, fill: "#ff3b2f", opacity: 0 }, B), x: c1 - 1, y: -100 });
    // exhaust puffs: drawTrain moves them from y −226; this group lifts that to the stack top (−176)
    const pg = el("g", { transform: "translate(0,50)" }, B);
    for (let k = 0; k < 3; k++) T.puffs.push({ e: el("circle", { r: 8, fill: "#4a4c50", opacity: 0 }, pg), x: -111, k });
    if (o.plough) { // the snowplough, side-on: a steel wedge from the rail head up to the footplate, bolted to the buffer beam
      const qb = (u) => [(1 - u) * (1 - u) * 52 + 2 * u * (1 - u) * 2 + u * u * -4, (1 - u) * (1 - u) * -3 + 2 * u * (1 - u) * -16 + u * u * -100];
      const sx = (y) => { let lo = 0, hi = 1; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (qb(m)[1] > y) lo = m; else hi = m; } return qb((lo + hi) / 2)[0]; };
      P("M-26,-3 L52,-3 Q2,-16 -4,-100 L-26,-100 Z", "#737b82", 3); // the curved mouldboard, side-on (it flares forward at the rail)
      P("M-26,-3 L52,-3 L40,-11 L-26,-11 Z", "#2f3337", 2); // cutting edge
      P("M-26,-100 L-4,-100 L-3,-93 L-26,-93 Z", "#40454a", 1.8); // top lip
      let rb = ""; for (const y of [-34, -60, -82]) rb += `M-26,${y} L${f1(sx(y))},${y} `;
      P(rb, "none", 0, null, { stroke: INK, "stroke-width": 4.4 }); P(rb, "none", 0, null, { stroke: "#5b6268", "stroke-width": 2.2 });
      P("M44,-7 Q4,-20 1,-92", "none", 0, null, { stroke: "#ffffff", "stroke-opacity": 0.32, "stroke-width": 2.6 });
      P("M-26,-30 L-34,-48 M-26,-70 L-34,-82", "none", 0, null, { stroke: INK, "stroke-width": 4 }); // brackets to the buffer beam
      let rv2 = ""; for (let y = -20; y > -92; y -= 12) rv2 += circ(-20, y, 1.8); P(rv2, "#c9cdd1", 0.8);
    }
    if (o.track) e16Persp(T, o, C, (G) => e16ShFace(T, o, G, (o.face || 1) > 0 ? "bonnet" : "rear"));
    if (o.track && (o.face || 1) > 0) e16ShFace(T, o, T.e16Far, "cab");
    T.e16tick = (t, on, S) => {
      const tr = e16Travel(T, o, t, S), ph = tr / SHU.wr;
      T.e16Wheels.forEach((w) => w.g.setAttribute("transform", e16Mat(ph / D2R, 0, 0, w.x, w.y)));
      T.e16Rod.setAttribute("transform", `translate(${f1(SHU.crank * Math.cos(ph))},${f1(SHU.crank * Math.sin(ph))})`);
      const dv = smooth(clamp(o.cabDoor === true ? 1 : keyAt(o.cabDoor, t, 0), 0, 1)), hx = SHU.door[1];
      T.e16Door.setAttribute("transform", `matrix(${(1 - 0.82 * dv).toFixed(4)} 0 0 1 ${f1(hx * 0.82 * dv)} 0)`);
      if (T.persp && on) {
        const Q = trPersp(T, o, t);
        e16DrawTops(T, o, t, Q, [{ a: SHU.bonX - 10, b: -330, h: 152, w: 60, fill: shadeHex(col, 0.85) }, { a: -326, b: -490, h: 224, w: 78, fill: o.roof || "#3a3f44" }]);
        const m = Q.f > 0 ? Q.faceAt(Q.dOf(-330), 0) : null;
        if (m) { T.e16Far.setAttribute("transform", m.m); T.e16Far.setAttribute("opacity", 1); } else T.e16Far.setAttribute("opacity", 0);
      }
    };
    return T;
  }
  // ---- stone wagons
  function e16WagFace(T, o, G, colr, rear, flat) { // a wagon end head-on (face coords); flat = front view (wheels show under it)
    const Q = e16Q(G);
    if (flat) { el("ellipse", { cx: 0, cy: 1, rx: 88, ry: 6, fill: "#000", opacity: 0.25 }, G); Q("M-50,-54 L-50,0 L-39,0 L-39,-54 Z M39,-54 L39,0 L50,0 L50,-54 Z", "#1c1e20", 2.2); Q("M-39,-30 L39,-30 L39,-23 L-39,-23 Z", "#2b2f33", 1.4); }
    else Q("M-44,-44 L44,-44 L38,-26 L-38,-26 Z", "#16191b", 0, { opacity: 0.7 });
    Q("M-72,-58 L72,-58 L72,-44 L-72,-44 Z", "#2b2f33", 2.2); // headstock
    Q("M-75,-56 L-75,-142 L75,-142 L75,-56 Z", colr, 3);
    Q("M-40,-142 L-40,-58 M0,-142 L0,-58 M40,-142 L40,-58", "none", 0, { stroke: INK, "stroke-width": 7.6 });
    Q("M-40,-142 L-40,-58 M0,-142 L0,-58 M40,-142 L40,-58", "none", 0, { stroke: shadeHex(colr, 0.8), "stroke-width": 5 });
    Q("M-75,-100 L75,-100", "none", 0, { stroke: shadeHex(colr, 0.7), "stroke-width": 2.4 });
    Q("M-78,-149 L78,-149 L78,-141 L-78,-141 Z", shadeHex(colr, 0.7), 2);
    Q("M-73,-149 C-50,-166 -20,-174 0,-174 C24,-174 52,-165 73,-149 Z", "#c9c7c0", 2.6);
    let st = ""; const r = rng(hash("wf" + (o.id || "") + (rear ? 1 : 0)));
    for (let k = 0; k < 26; k++) { const x = (r() - 0.5) * 128, top = -149 - 24 * (1 - (x / 73) ** 2); st += circ(x, -150 + (top + 152) * r(), 1.6 + 2.2 * r()); }
    Q(st, "#9e9c95", 0);
    for (const bx of [-54, 54]) { Q(rrect(bx - 7, -67, bx + 7, -53, 2), "#3b3f44", 1.8); Q(circ(bx, -60, 12), "#5b6166", 2.2); Q(circ(bx, -60, 5), "#8a9196", 1.2); }
    Q("M-7,-66 L7,-66 L7,-56 L3,-50 L-3,-50 L-7,-56 Z", "#2b2f33", 2);
    Q("M-3,-50 C-6,-40 6,-38 3,-30", "none", 0, { stroke: "#3b3f44", "stroke-width": 3 });
    if (rear) { e16Rail(Q, "M62,-74 L62,-168", 2.6, "#3b3f44"); Q("M58,-190 Q66,-172 58,-154 Q54,-172 58,-190 Z", "#b8322a", 2); }
  }
  function e16Wagons(T, o, C) {
    const P = C.P, B = T.body, n = clamp(Math.round(o.cars ?? 30), 1, 40), r = rng(hash("wag" + (o.id || "") + (o.seed || 0)));
    const pal = o.color ? [o.color] : ["#7a8086", "#7e5740", "#6d7378", "#86603f", "#5f666c", "#7f6a58"];
    el("rect", { x: -n * WAG.pitch, y: -3, width: n * WAG.pitch, height: 7, fill: "#000", opacity: 0.25 }, B);
    T.cars = []; T.e16W = [];
    for (let i = 0; i < n; i++) {
      const xa = -WAG.buf - i * WAG.pitch, xb = xa - WAG.L, xm = (xa + xb) / 2, colr = pal[Math.floor(r() * pal.length)], g = el("g", {}, B), W = { i, xa, xb, xm, g, colr, wheels: [], shoes: [] };
      const Q = e16Q(g);
      T.cars.push({ k: i, xa: xa + WAG.buf, xb: xb - WAG.buf, L: WAG.pitch, nf: "plain", nr: "plain", doors: [], wins: [] });
      // running gear: wheels (spokes turn), W-irons, axleboxes, springs, brake blocks
      for (const [wx, inw] of [[xa - WAG.axle, -1], [xb + WAG.axle, 1]]) {
        Q(circ(wx, -WAG.wr, WAG.wr), "#1c1e20", 2.4);
        const wg = el("g", {}, g); let sp = "";
        for (let k = 0; k < 6; k++) { const a = k * 60 * D2R; sp += `M${f1(5 * Math.cos(a))},${f1(5 * Math.sin(a))} L${f1(21 * Math.cos(a))},${f1(21 * Math.sin(a))} `; }
        Q(circ(0, 0, 22.5), "#33383d", 1.2, null, wg); Q(sp, "none", 0, { stroke: "#5d646a", "stroke-width": 3.2 }, wg); Q(circ(0, 0, 5), "#9aa1a7", 1.4, null, wg);
        W.wheels.push({ g: wg, x: wx });
        const sh = el("g", {}, g); Q(`M${f1(wx + inw * 29)},-41 Q${f1(wx + inw * 33)},-27 ${f1(wx + inw * 29)},-13 L${f1(wx + inw * 35)},-14 Q${f1(wx + inw * 39)},-27 ${f1(wx + inw * 35)},-40 Z`, "#3b3f44", 1.6, null, sh);
        Q(`M${f1(wx + inw * 33)},-40 L${f1(wx + inw * 38)},-50`, "none", 0, { stroke: INK, "stroke-width": 2 }, sh);
        W.shoes.push({ g: sh, dir: inw });
        Q(`M${f1(wx - 26)},-48 L${f1(wx - 11)},-22 L${f1(wx + 11)},-22 L${f1(wx + 26)},-48`, "none", 0, { stroke: INK, "stroke-width": 5 });
        Q(`M${f1(wx - 26)},-48 L${f1(wx - 11)},-22 L${f1(wx + 11)},-22 L${f1(wx + 26)},-48`, "none", 0, { stroke: "#4a5056", "stroke-width": 2.6 });
        Q(rrect(wx - 9, -38, wx + 9, -22, 2), "#3b3f44", 1.6);
        Q(`M${f1(wx - 30)},-46 Q${f1(wx)},-34 ${f1(wx + 30)},-46`, "none", 0, { stroke: INK, "stroke-width": 5.2 });
        Q(`M${f1(wx - 30)},-46 Q${f1(wx)},-34 ${f1(wx + 30)},-46`, "none", 0, { stroke: "#6b7278", "stroke-width": 2.8 });
      }
      Q(`M${xa},-56 L${xb},-56 L${xb},-44 L${xa},-44 Z`, "#2b2f33", 2.2); // solebar
      let rv = ""; for (let x = xb + 10; x < xa - 6; x += 18) rv += circ(x, -50, 1.3); Q(rv, "#5b6166", 0);
      for (const [a, sg] of [[xa, 1], [xb, -1]]) { // buffers
        Q(polyD([[a, -65], [a + sg * 14, -65], [a + sg * 14, -55], [a, -55]]), "#3b3f44", 1.8);
        Q(polyD([[a + sg * 14, -72], [a + sg * 20, -72], [a + sg * 20, -47], [a + sg * 14, -47]]), "#5b6166", 2);
      }
      if (i < n - 1) Q(`M${xb - 2},-58 Q${xb - 20},-46 ${xb - 38},-58`, "none", 0, { stroke: "#3b3f44", "stroke-width": 3, "stroke-dasharray": "5 2" }); // coupling chain
      // body: sides, ribs, middle door with straps, capping, corner plates, rust
      Q(`M${xa},-56 L${xa},${WAG.side} L${xb},${WAG.side} L${xb},-56 Z`, colr, 3);
      { let ru = ""; for (let k = 0; k < 2 + Math.floor(r() * 4); k++) { const x = xb + 16 + r() * (WAG.L - 32), w = 2.5 + r() * 4, L = 18 + r() * 46; ru += `M${f1(x - w)},${WAG.side + 1} L${f1(x + w)},${WAG.side + 1} L${f1(x + w * 0.4)},${f1(WAG.side + 1 + L)} L${f1(x - w * 0.3)},${f1(WAG.side + 1 + L * 0.8)} Z `; } Q(ru, "#6e3a20", 0, { opacity: 0.42 }); } // rust streaks under the capping
      let rib = ""; for (const u of [0.11, 0.25, 0.75, 0.89]) { const x = xb + WAG.L * u; rib += `M${f1(x - 3.5)},${WAG.side} L${f1(x + 3.5)},${WAG.side} L${f1(x + 3.5)},-56 L${f1(x - 3.5)},-56 Z `; }
      Q(rib, shadeHex(colr, 0.8), 1.6);
      Q(`M${f1(xm - 38)},-60 L${f1(xm + 38)},-60 L${f1(xm + 38)},-138 L${f1(xm - 38)},-138 Z`, "none", 0, { stroke: shadeHex(colr, 0.58), "stroke-width": 2.4 });
      Q(`M${f1(xm - 44)},-78 L${f1(xm + 30)},-78 M${f1(xm - 44)},-120 L${f1(xm + 30)},-120`, "none", 0, { stroke: "#2b2f33", "stroke-width": 3.6 });
      Q(`M${f1(xm + 28)},-64 L${f1(xm + 40)},-58`, "none", 0, { stroke: "#d9dcdf", "stroke-width": 2.6 }); // door catch
      Q(`M${xa},-56 L${xa},${WAG.side} L${xa - 9},${WAG.side} L${xa - 9},-56 Z M${xb},-56 L${xb},${WAG.side} L${xb + 9},${WAG.side} L${xb + 9},-56 Z`, shadeHex(colr, 0.74), 1.6);
      Q(`M${xa + 2},-148 L${xb - 2},-148 L${xb - 2},${WAG.side} L${xa + 2},${WAG.side} Z`, shadeHex(colr, 0.7), 2);
      // the heap of crushed stone over the sides
      const hp = -172 - r() * 10;
      Q(`M${xa - 1},-147 C${f1(xa - 40)},-160 ${f1(xa - 90)},${f1(hp)} ${f1(xm)},${f1(hp - 2)} C${f1(xb + 90)},${f1(hp)} ${f1(xb + 40)},-160 ${xb + 1},-147 Z`, "#c9c7c0", 2.6);
      let s1 = "", s2 = "";
      for (let k = 0; k < 30; k++) { const u = r(), x = xb + 8 + u * (WAG.L - 16), top = -147 + (hp + 147) * Math.sin(Math.PI * u) ** 0.6, y = -149 + (top + 151) * r(), rr = 1.4 + 2 * r(); if (k % 3) s1 += circ(x, y, rr); else s2 += circ(x, y, rr); }
      Q(s1, "#9e9c95", 0); Q(s2, "#e6e4de", 0);
      // the brake wheel on its post at the back end (spins while it is wound off)
      const px = xb - 8;
      e16Rail(Q, `M${px},-74 L${px},-170 M${xb},-136 L${px},-136`, 2.8, "#3b3f44");
      const bw = el("g", {}, g); let bsp = "";
      for (let k = 0; k < 5; k++) { const a = (k * 72 - 90) * D2R; bsp += `M0,0 L${f1(16 * Math.cos(a))},${f1(16 * Math.sin(a))} `; }
      Q(bsp, "none", 0, { stroke: INK, "stroke-width": 2.6 }, bw);
      Q(circ(0, 0, 16.5), "none", 0, { stroke: INK, "stroke-width": 6 }, bw); Q(circ(0, 0, 16.5), "none", 0, { stroke: "#b8322a", "stroke-width": 3.4 }, bw);
      Q(circ(0, 0, 3.6), "#9aa1a7", 1.4, null, bw); Q(circ(16.5, 0, 3.4), "#e8e2c8", 1.2, null, bw);
      W.bw = { g: bw, x: px, y: -172 };
      T.e16W.push(W);
    }
    // brake release times (wagon order: brakeFrom), derail: dust + flying stones over the front wagons
    const keys = (o.brakes || []).slice().sort((a, b) => a[0] - b[0]);
    const relT = (k) => { if (!keys.length) return Infinity; if (keys[0][1] >= k) return -Infinity; for (let j = 1; j < keys.length; j++) { const [t0, n0] = keys[j - 1], [t1, n1] = keys[j]; if (n1 >= k && n0 < k) return t0 + ((k - n0) / (n1 - n0)) * (t1 - t0); } return Infinity; };
    T.e16W.forEach((W) => { const ord = o.brakeFrom === "rear" ? n - W.i : W.i + 1; W.rel = relT(ord); });
    const D = o.derail, nD = D ? clamp(Math.round(D.n ?? 5), 1, n) : 0;
    if (D) {
      T.e16Dust = []; T.e16Stones = [];
      const dg = el("g", {}, B), x0 = T.e16W[0].xa + 80, x1 = T.e16W[nD - 1].xb - 40, dd = el("defs", {}, dg), dcol = ["#cdbf9f", "#b9ad94", "#ddd5c4"];
      dcol.forEach((c, k) => { const gr = el("radialGradient", { id: T.uid + "dg" + k }, dd); [[0, 0.95], [0.45, 0.8], [0.75, 0.38], [1, 0]].forEach(([of, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr)); });
      // the stone that pours out of each derailed wagon: a mound on the ground growing as it tips (under the dust)
      T.e16Spill = T.e16W.slice(0, nD).map((W) => ({ W, p: el("path", { d: "M0,0", fill: "#c2bfb7", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, dg), dots: el("path", { d: "M0,0", fill: "#8f8c85" }, dg) }));
      for (let k = 0; k < 34; k++) { const g = el("g", {}, dg), x = x1 + r() * (x0 - x1); T.e16Dust.push({ g, c: el("circle", { r: 1, fill: `url(#${T.uid}dg${k % 3})`, opacity: 0 }, g), x, y: -8 - r() * 80, t: (D.at || 0) + ((x0 - x) / Math.max(1, x0 - x1)) * 0.5 + r() * 0.45, R: 70 + r() * 95, v: [(r() - 0.25) * 50, -8 - r() * 26] }); }
      for (let k = 0; k < 60; k++) { const W = T.e16W[k % nD], g = el("g", {}, dg), rr = 3.2 + 3.6 * r(); el("path", { d: polyD([[-rr, 0], [-rr * 0.3, -rr], [rr, -rr * 0.6], [rr * 0.7, rr * 0.7], [-rr * 0.4, rr]]), fill: r() < 0.5 ? "#c9c7c0" : "#a9a69e", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); T.e16Stones.push({ g, x: W.xb + 30 + r() * (WAG.L - 60), y: -158, vx: 70 + r() * 170, vy: -90 - r() * 150, t: (D.at || 0) + W.i * 0.1 + 0.15 + r() * 0.5, gy: -2 - r() * 12, W }); }
    }
    T.e16DerailW = T.e16W.slice(0, nD).map((W, j) => ({ W, sg: j % 2 ? -1 : 1, h: r(), h2: r() }));
    if (o.track) e16Persp(T, o, C, (G) => { const W = (o.face || 1) > 0 ? T.e16W[0] : T.e16W[n - 1]; e16WagFace(T, o, G, W.colr, (o.face || 1) < 0); });
    T.e16tick = (t, on, S) => {
      const D2 = o.derail, at = D2 ? D2.at || 0 : Infinity, dur = D2 ? D2.dur || 2.4 : 1, tr = e16Travel(T, o, Math.min(t, at), S);
      for (const W of T.e16W) {
        W.wheels.forEach((w) => w.g.setAttribute("transform", e16Mat(tr / WAG.wr / D2R, 0, 0, w.x, -WAG.wr)));
        const u = W.rel === -Infinity ? 1 : W.rel === Infinity ? 0 : seg(t, W.rel - 0.6, W.rel);
        W.bw.g.setAttribute("transform", e16Mat(-1080 * smooth(u), 0, 0, W.bw.x, W.bw.y));
        W.shoes.forEach((s) => s.g.setAttribute("transform", `translate(${f1(s.dir * 6 * smooth(u))},0)`));
      }
      T.e16DerailW.forEach(({ W, sg, h, h2 }) => {
        const u = clamp((t - at - W.i * 0.12) / dur, 0, 1), e = 1 - Math.pow(1 - u, 2.4), jolt = u > 0 ? Math.exp(-6 * (t - at - W.i * 0.12)) * Math.sin((t - at) * 30) * 2 : 0;
        if (u <= 0) { W.g.removeAttribute("transform"); return; }
        const rot = (W.i === 0 ? 22 : sg * (10 + 12 * h)) * e + jolt, slide = (34 + (T.e16DerailW.length - W.i) * 22) * e, drop = 34 * Math.min(1, e * 1.6);
        W._slide = slide; W._e = e;
        W.g.setAttribute("transform", e16Mat(rot, W.xm, 0, slide, drop, 1 - 0.32 * h2 * e));
      });
      if (T.e16Dust) {
        T.e16Spill.forEach(({ W, p, dots }) => {
          const e = t > at ? W._e || 0 : 0; if (e <= 0.02) { p.setAttribute("d", "M0,0"); dots.setAttribute("d", "M0,0"); return; }
          const mx = W.xm + (W._slide || 0) + 30, w = 150 * e, hh = 34 * e;
          p.setAttribute("d", `M${f1(mx - w)},6 C${f1(mx - w * 0.5)},${f1(6 - hh * 1.1)} ${f1(mx + w * 0.35)},${f1(6 - hh * 1.25)} ${f1(mx + w)},6 Z`);
          let dd2 = ""; for (let k = 0; k < 12; k++) { const u = ((k * 0.618) % 1) * 1.6 - 0.8; dd2 += circ(mx + u * w, 6 - hh * (0.15 + 0.6 * ((k * 0.37) % 1)) * (1 - u * u), 2.4 * e + 0.6); } dots.setAttribute("d", dd2);
        });
        T.e16Dust.forEach((p) => { const a = t - p.t; if (a < 0) { p.c.setAttribute("opacity", 0); return; } const g2 = 1 - Math.exp(-a * 2); p.c.setAttribute("r", f1(20 + p.R * g2)); p.c.setAttribute("opacity", (0.9 * Math.min(1, a / 0.25) * Math.exp(-Math.max(0, a - 0.9) * 0.35)).toFixed(3)); p.g.setAttribute("transform", `translate(${f1(p.x + p.v[0] * a)},${f1(p.y + p.v[1] * a)})`); });
        T.e16Stones.forEach((p) => {
          const a = t - p.t; if (a < 0) { p.g.setAttribute("opacity", 0); return; }
          const tl = (-p.vy + Math.sqrt(p.vy * p.vy + 2 * 700 * (p.gy - p.y))) / 700, aa = Math.min(a, tl), xs = p.x + p.vx * aa, ys = p.y + p.vy * aa + 350 * aa * aa;
          p.g.setAttribute("opacity", 1); p.g.setAttribute("transform", e16Mat(aa * 540, 0, 0, xs, ys));
        });
      }
      if (T.persp && on) {
        const Q = trPersp(T, o, t);
        e16DrawTops(T, o, t, Q, T.e16W.map((W) => ({ a: W.xa - 4, b: W.xb + 4, h: 150, w: 70, fill: "#c9c7c0", skip: D2 && W.i < nD && t > at })));
      }
    };
    return T;
  }
  // riders on the shunter: side cab / door, front + perspective cab / cab2 (behind the cab front windows, over the bonnet)
  function e16ShSeat(T, o, seat, t, S) {
    if (T.persp) {
      const Q = trPersp(T, o, t), z = o.z ?? (Q.near ? Q.near.base[1] : 0);
      if (seat === "door" || seat === "cab_side") { const p = Q.pt(-446, -76, 75) || [0, 0, 1]; return { x: p[0], y: p[1], s: p[2], face: Q.f, z: seat === "door" ? z + 1 : z - 1, pose: "stand" }; }
      const E = Q.f > 0 ? Q.faceAt(Q.dOf(-350), 0) : Q.near, m = E ? /matrix\(([^)]+)\)/.exec(E.m)[1].split(" ").map(Number) : [1, 0, 0, 1, 0, 0], lx = seat === "cab2" ? 30 : -30, ly = -100;
      return { x: m[0] * lx + m[2] * ly + m[4], y: m[1] * lx + m[3] * ly + m[5], s: E ? E.s : 1, face: 1, z: z - 1, pose: Q.f > 0 ? "stand_front" : "stand_back" };
    }
    const [x, y, s] = trainAt(o, t, S), f = T.front ? 1 : o.face || 1, z = o.z ?? y;
    if (T.front) { const dx = seat === "cab2" ? 30 : -30; return { x: x + dx * s, y: y - 100 * s, s, face: 1, z: z - 1, pose: "stand_front" }; }
    if (seat === "door") return { x: x + f * -446 * s, y: y - 84 * s, s, face: f, z: z + 1, pose: "stand" };
    return { x: x + f * -370 * s, y: y - 84 * s, s, face: f, z: z - 1, pose: "stand" };
  }
  Object.assign(TRAIN, {
    shunter: { color: "#2f6b3a", roof: "#3a3f44", cars: 1, allLoco: true, locoL: SHU.L, Lc: SHU.L, nose: "loco", front: { heads: [[0, -144]], big: 6, markers: [] }, headSide: [-33, -143.5],
      e16: { make: (T, o, C) => (T.front ? (e16ShFace(T, o, T.body, "front"), T) : e16ShSide(T, o, C)), seat: e16ShSeat } },
    stone_wagons: { color: "#7a8086", roof: "#c9c7c0", cars: 30, Lc: WAG.pitch, doorsAt: [], nose: "plain", front: { heads: [[0, -100]], big: 0, markers: [] }, headSide: [0, -100],
      e16: { make: (T, o, C) => (T.front ? (e16WagFace(T, o, T.body, o.color || "#7a8086", false, true), T) : e16Wagons(T, o, C)) } },
  });

  // ---- OBJ trolley (H2-E016 v04): the platelayers' hand-pumped rail trolley. { type: "trolley", id, x, y (the RAIL TOP under its
  //   middle), s?, face? (1 = front to the right), moves: [{ at, dur, to: [x, y], ease? }] (as a train), pump: true | [[t0, t1]]
  //   (the see-saw handle pumps; rate? strokes/s, 1.1; amp? deg, 20), jam?: t (it stops dead: the moves freeze there, the deck
  //   pitches forward and bounces, the riders lurch, a puff of dust at the front wheel), color? (the deck wood), rails?: true, z? }
  //   ≈ 2.6 m deck (148 units), wheels r 12, handle pivot 94 above the rail, handle ends ±48. Riders: `ride: "<id>"`, seat "rear"
  //   (at the back end, facing forward) / "front" (at the front end, facing back): standing on the deck, both hands on their end
  //   of the handle, bending into each down-stroke. A `do` pose step overrides the pumping pose.
  const TRO = { wr: 12, wx: 46, deck: -36, py: -94, arm: 48, stand: 63 };
  function troState(o, t, S) {
    const jam = o.jam, tt = jam != null ? Math.min(t, jam) : t, [x, y, s] = trainAt(o, tt, S), [x0] = trainAt(o, 0, S), f = o.face || 1;
    const amp = o.amp ?? 20, rate = o.rate ?? 1.1, rs = o.pump === true ? [[0, 1e9]] : Array.isArray(o.pump) ? o.pump : [];
    let ang = 0, ph = 0;
    for (const [a, b] of rs) {
      if (t < a) continue;
      const end = Math.min(b, jam ?? 1e9), te = Math.min(t, end); ph = 2 * Math.PI * rate * (te - a);
      const v = Math.sin(ph) * amp * smooth(clamp((te - a) / 0.35, 0, 1));
      ang = t <= end || end === jam ? v : v * (1 - smooth(seg(t, end, end + 0.6)));
    }
    const tau = jam != null ? t - jam : -1, pitch = tau >= 0 ? 8 * Math.exp(-5 * tau) * Math.sin(Math.min(tau, 1.4) * 21) : 0;
    const lurch = tau >= 0 ? 26 * Math.exp(-3.2 * tau) * Math.min(1, tau / 0.07) : 0;
    return { x, y, s, f, ang, ph, pitch, lurch, tau, travel: (f * (x - x0)) / s };
  }
  function makeTrolley(g, o) {
    const E = { G: el("g", {}, g) }, C = el("g", {}, E.G), Q = e16Q(C), wood = o.color || "#a8784a";
    E.C = C;
    if (o.rails) { const S0 = o._stage, sR = o.s || (S0 ? scaleAt(S0.plate, o.y) : 1), yy = o.y; let d = ""; for (let x = -2000; x < 4000; x += 40 * sR) d += `M${f1(x)},${f1(yy + 2)} L${f1(x + 22 * sR)},${f1(yy + 2)} `; const L = (S0 && S0.svg && S0.svg.querySelector(".h2-back")) || g; el("path", { d, stroke: "#3a332c", "stroke-width": Math.max(2, 7 * sR), fill: "none" }, L); el("path", { d: `M-2000,${f1(yy)} L4000,${f1(yy)}`, stroke: "#8e959b", "stroke-width": Math.max(1.5, 3 * sR), fill: "none" }, L); }
    el("ellipse", { cx: 0, cy: 1, rx: 84, ry: 4, fill: "#000", opacity: 0.25 }, C);
    E.rod = Q("M0,0", "none", 0, { stroke: INK, "stroke-width": 5.4 }); E.rod2 = Q("M0,0", "none", 0, { stroke: "#6b7278", "stroke-width": 3 });
    E.gear = el("g", {}, C); { let d = ""; for (let k = 0; k < 14; k++) { const a0 = (k / 14) * 2 * Math.PI, a1 = a0 + 0.22; d += `${k ? "L" : "M"}${f1(11 * Math.cos(a0))},${f1(11 * Math.sin(a0))} L${f1(14 * Math.cos(a0 + 0.06))},${f1(14 * Math.sin(a0 + 0.06))} L${f1(14 * Math.cos(a1))},${f1(14 * Math.sin(a1))} L${f1(11 * Math.cos(a1 + 0.06))},${f1(11 * Math.sin(a1 + 0.06))} `; } Q(d + "Z", "#4a5056", 1.6, null, E.gear); Q(circ(0, 0, 4), "#9aa1a7", 1.2, null, E.gear); Q(circ(7, 0, 2.6), "#2b2f33", 1, null, E.gear); }
    Q("M-62,-24 L62,-24 L62,-30 L-62,-30 Z", "#3b3f44", 2); // the iron frame
    E.W = [];
    for (const wx of [-TRO.wx, TRO.wx]) {
      Q(circ(wx, -TRO.wr, TRO.wr), "#1c1e20", 2.2);
      const wg = el("g", {}, C); Q(circ(0, 0, 9), "#4a5056", 1, null, wg); Q("M-8,0 L8,0 M0,-8 L0,8", "none", 0, { stroke: "#6b7278", "stroke-width": 2.4 }, wg); Q(circ(0, 0, 3), "#9aa1a7", 1, null, wg);
      E.W.push({ g: wg, x: wx });
      Q(rrect(wx - 6, -28, wx + 6, -18, 1.5), "#2b2f33", 1.4); // axle box
    }
    Q(`M-74,${TRO.deck} L74,${TRO.deck} L74,-27 L-74,-27 Z`, wood, 2.4); // the deck's edge board
    Q("M-70,-32 L70,-32", "none", 0, { stroke: shadeHex(wood, 0.72), "stroke-width": 1.4 });
    let bl = ""; for (let x = -64; x <= 64; x += 32) bl += circ(x, -31.5, 1.5); Q(bl, "#3b3f44", 0);
    Q(`M-74,${TRO.deck} L74,${TRO.deck} L74,${TRO.deck - 4} L-74,${TRO.deck - 4} Z`, shadeHex(wood, 1.12), 1.6); // deck top planks
    let pl = ""; for (let x = -60; x <= 60; x += 15) pl += `M${x},${TRO.deck - 4} L${x},${TRO.deck} `; Q(pl, "none", 0, { stroke: shadeHex(wood, 0.7), "stroke-width": 1.2 });
    // the A-frame + pivot bearing
    e16Rail(Q, `M-26,${TRO.deck - 2} L0,${TRO.py} L26,${TRO.deck - 2} M-14,-64 L14,-64`, 3.4, "#3b3f44");
    E.beam = el("g", {}, C);
    e16Rail((d, f, w, extra) => Q(d, f, w, extra, E.beam), `M${-TRO.arm},0 L${TRO.arm},0`, 4, "#4a5056");
    for (const ex of [-TRO.arm, TRO.arm]) { Q(rrect(ex - 3, -3.6, ex + 3, 3.6, 1.4), "#8b5a2b", 1.4, null, E.beam); }
    Q(circ(0, 0, 5.5), "#9aa1a7", 1.8, null, E.beam); Q(circ(0, 0, 2), "#2b2f33", 0, null, E.beam);
    E.dust = Array.from({ length: 4 }, (_, k) => el("circle", { r: 1, fill: ["#cdbf9f", "#b9ad94"][k % 2], opacity: 0 }, C));
    return E;
  }
  function drawTrolley(E, o, t, on, S) {
    const q = troState(o, t, S);
    o._z = o.z ?? q.y;
    E.G.setAttribute("transform", `translate(${q.x.toFixed(1)},${q.y.toFixed(1)}) scale(${(q.f * q.s).toFixed(4)},${q.s.toFixed(4)})`);
    E.C.setAttribute("transform", e16Mat(q.pitch, TRO.wx, 0, 0, 0));
    E.beam.setAttribute("transform", e16Mat(q.ang, 0, 0, 0, TRO.py));
    E.W.forEach((w) => w.g.setAttribute("transform", e16Mat(q.travel / TRO.wr / D2R, 0, 0, w.x, -TRO.wr)));
    E.gear.setAttribute("transform", e16Mat(q.ph / D2R, 0, 0, 0, -16));
    const a = q.ang * D2R, bp = [14 * Math.cos(a), TRO.py + 14 * Math.sin(a)], cp = [7 * Math.cos(q.ph), -16 + 7 * Math.sin(q.ph)], rd = `M${f1(bp[0])},${f1(bp[1])} L${f1(cp[0])},${f1(cp[1])}`;
    E.rod.setAttribute("d", rd); E.rod2.setAttribute("d", rd);
    E.dust.forEach((c, k) => { const a2 = q.tau - k * 0.05; if (a2 < 0 || a2 > 1.6) { c.setAttribute("opacity", 0); return; } c.setAttribute("cx", f1(TRO.wx + 6 + k * 7 + a2 * 18)); c.setAttribute("cy", f1(-6 - k * 4 - a2 * 14)); c.setAttribute("r", f1(5 + a2 * 22)); c.setAttribute("opacity", (0.7 * (1 - a2 / 1.6)).toFixed(3)); });
    E.G.setAttribute("opacity", on ? 1 : 0);
  }
  OBJ.trolley = {
    make: (g, o) => makeTrolley(g, o),
    draw: (E, o, t, on, S) => drawTrolley(E, o, t, on, S),
    seat(o, sk, t, S) {
      const q = troState(o, t, S), front = sk === "front", lx = front ? TRO.stand : -TRO.stand, a = q.ang * D2R;
      const end = front ? [TRO.arm * Math.cos(a), TRO.py + TRO.arm * Math.sin(a)] : [-TRO.arm * Math.cos(a), TRO.py - TRO.arm * Math.sin(a)];
      const fwd = Math.abs(lx - end[0]), hy = end[1] - TRO.deck, down = clamp((hy + 76) / 36, 0, 1);
      const pr = q.pitch * D2R, rot = (p) => [TRO.wx + (p[0] - TRO.wx) * Math.cos(pr) - p[1] * Math.sin(pr), (p[0] - TRO.wx) * Math.sin(pr) + p[1] * Math.cos(pr)];
      const ft = rot([lx, TRO.deck]), lean = 8 + 20 * down + (front ? -0.6 : 1) * q.lurch;
      const pose = { lean, bob: 3 + 9 * down, ht: -6, legs: [{ a: 14, k: 8 + 16 * down }, { a: -12, k: 4 + 10 * down }], arms: [{ ik: [fwd - 1.4, hy + 0.8], elbow: "down" }, { ik: [fwd, hy], elbow: "down" }] };
      return { x: q.x + q.f * ft[0] * q.s, y: q.y + ft[1] * q.s, s: q.s, face: front ? -q.f : q.f, rot: q.f * q.pitch, z: (o.z ?? q.y) + 1, pose };
    },
  };
  // flood (H2-E011): a full-frame wash — "the concourse turns white". { color?, alpha? (0.85), at, dur? (fade in, 0.4), off?
  //   (fade out from), out? (fade-out s, 0.6), keys?: [[t, alpha]] (overrides at/dur/until), from?: [x, y] (radial: brightest
  //   there, `edge` × alpha at the frame edges, default 0.45), front?: true (over the figures too; default: over the plate only,
  //   the figures stay crisp dark silhouettes) }
  function makeFlood(g, o, id) {
    const uid = String(id || "fl").replace(/[^a-zA-Z0-9_-]/g, "") + "f", c = o.color || "#fffdf2";
    let fill = c;
    if (o.from) { const d = el("defs", {}, g), gr = el("radialGradient", { id: uid, gradientUnits: "userSpaceOnUse", cx: o.from[0], cy: o.from[1], r: o.r || 1500 }, d); el("stop", { offset: 0, "stop-color": c, "stop-opacity": 1 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": o.edge ?? 0.45 }, gr); fill = `url(#${uid})`; }
    return { e: el("rect", { x: -4000, y: -3000, width: 10000, height: 7000, fill, opacity: 0 }, g), fill, fg: [] };
  }
  function drawFlood(F, o, t, on, S) {
    // a back-layer wash must also cover the plate pieces redrawn as occluders (else they stay dark patches)
    if (!F.fgDone && S && S.fg && !o.front) { F.fgDone = true; S.fg.forEach((G2) => F.fg.push(el("rect", { x: -4000, y: -3000, width: 10000, height: 7000, fill: F.fill, opacity: 0 }, G2.g))); }
    const A = o.alpha ?? 0.85;
    let v;
    if (o.keys && o.keys.length) v = keyAt(o.keys, t, 0);
    else { const a = o.at ?? 0, d = o.dur ?? 0.4; v = A * smooth(clamp((t - a) / Math.max(0.01, d), 0, 1)); if (o.off != null) v *= 1 - smooth(clamp((t - o.off) / Math.max(0.01, o.out ?? 0.6), 0, 1)); }
    F.e.setAttribute("opacity", on ? clamp(v, 0, 1).toFixed(3) : 0);
    F.fg.forEach((r) => r.setAttribute("opacity", F.e.getAttribute("opacity")));
  }

  // ---------------------------------------------------------------- hinged doors and gates (engine pass 2026-10-21, stage px)
  // object { type:"hinge", kind: "door"|"steel"|"field_gate"|"bars", x, y (hinge foot), w, h, side: 1 (opens to the right of
  //   the hinge) | -1, open:[[t, 0..1]] (0 shut, 1 swung ~85° open), toward?: true (swings toward the camera: the free edge
  //   grows), color?, shake?:[[t,dur,amp]], z? } — sorted with the actors at z = y (people walk in front / behind it).
  // ---------------------------------------------------------------- H2-E013 (bus driver): mirrors on posts, sun glints, ladders
  // mirror = a round bus crossview mirror bolted to a post: { type: "mirror", x, y (the post foot on the ground), h? (mount height
  //   in figure units, default 120; ≈ 90 = face height of one of the dead beating at its own face), post?: "lamp" | "barrier" |
  //   "pillar" | "none" (the plate paints the post), s?, face? (1 = the bracket sticks out and the mirror turns to the right),
  //   turn? (0 = face-on to the camera … 0.6; default 0.3), swing?: [[t, deg]] (it swings on its bracket), shake?: [[t0, t1]]
  //   (rattling under blows), flash?: [[t0, t1]] (a sun glint star on its face), tape?: true (blue tape round the bracket),
  //   reflect?: true (a faint blurred grey-green dead head inside the face), z? } — sorted with the actors at its foot y.
  // ---------------------------------------------------------------- H2-E014 objects: hand siren, scope cart
  // "hand_siren" = a big old round hand-cranked air-raid siren on a short iron tripod (rig units, a person = 100: drum Ø ≈ 0.7 m
  //   centred 80 units up, the crank hub at [12, −61] ≈ waist height). { x, y (feet of the stand), s? (px per unit) | scale? (×
  //   the plate size at y, default 1), face? (1 = crank on the right), color? (#4f5a52), crank: [[t0, t1, rate?]] (rev/s, default
  //   1.2: the handle turns, the rotor spins up behind the slots and coasts down ≈ 2.5 s after), rings: true | number (ring size ×,
  //   expanding sound rings both sides of the drum while the rotor runs), ringColor? }. Grip: an actor step `grip: { obj:
  //   "<siren id>", hand?: 1 | 0 | "both" }` puts the hand(s) on the crank knob every frame (the arm turns with it).
  const SIREN = { hub: [12, -61], r: 11, drum: [0, -80], R: 23, h: 24 };
  function sirenSpin(o, t) {
    // crank turns (rev) and the rotor speed 0..1 (follows the crank with lag, coasts down when it stops)
    let rev = 0, v = 0, rot = 0; const dt = 1 / 30;
    for (const [a, b, rate] of o.crank || []) {
      if (t < a) continue; const rr = rate || 1.2;
      rev += rr * (Math.min(t, b) - a);
      const vs = (tt) => (tt <= b ? Math.min(1, (tt - a) / 1.2) : Math.max(0, Math.min(1, (b - a) / 1.2) * (1 - (tt - b) / 2.5)));
      v = Math.max(v, vs(t));
      const end = Math.min(t, b + 2.5); for (let tt = a; tt < end; tt += dt) rot += vs(tt) * Math.min(dt, end - tt) * 7 * (rr / 1.2);
    }
    return { rev, v, rot };
  }
  function sirenGeom(o, t, S) {
    const s = o.s || (S ? scaleAt(S.plate, o.y) : 1) * (o.scale || 1), f = o.face || 1, sp = sirenSpin(o, t), th = sp.rev * 2 * Math.PI + (o.phase || 0);
    const g = [SIREN.hub[0] + SIREN.r * Math.cos(th), SIREN.hub[1] + SIREN.r * Math.sin(th)];
    return { s, f, sp, th, g, grip: [o.x + f * g[0] * s, o.y + g[1] * s] };
  }
  function makeSiren(svg, o, id) {
    const g = el("g", {}, svg), col = o.color || "#4f5a52", dk = shadeHex(col, 0.7), lt = shadeHex(col, 1.25), iron = "#3d4440", rust = "#8a4a2a";
    const P = (d, fill, w, par) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, par || g);
    const bar = (d, c, w) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); };
    const E = { g };
    // tripod (far leg first), column, gearbox
    bar("M0,-42 L5,-1", shadeHex(iron, 0.75), 2.6);
    bar("M0,-42 L-21,-1 M0,-42 L21,-1", iron, 3.2);
    P("M-25,-2.4 L-17,-2.4 L-17,0 L-25,0 Z M17,-2.4 L25,-2.4 L25,0 L17,0 Z", iron, 1.2);
    bar("M0,-56 L0,-40", iron, 4.4);
    P("M-10,-67 L10,-67 L10,-55 L-10,-55 Z", col, 2);
    el("path", { d: "M-10,-58 L10,-58", stroke: dk, "stroke-width": 1.2 }, g);
    // the drum: dark inside, the rotor vanes moving behind the slots, then the shell with its vertical slots (clip = slots)
    const cid = String(id || "siren").replace(/[^a-zA-Z0-9_-]/g, "") + "sl", defs = el("defs", {}, g), cp = el("clipPath", { id: cid }, defs);
    const [dx, dy] = SIREN.drum, R = SIREN.R, y0 = dy - SIREN.h / 2, y1 = dy + SIREN.h / 2, n = 18;
    let slots = "";
    for (let k = 0; k < n; k++) { const ph = (k + 0.5) * (2 * Math.PI / n); if (Math.cos(ph) < 0.15) continue; const xc = dx + R * Math.sin(ph), w = 3.2 * Math.cos(ph); slots += `M${(xc - w / 2).toFixed(2)},${(y0 + 4).toFixed(1)} L${(xc + w / 2).toFixed(2)},${(y0 + 4).toFixed(1)} L${(xc + w / 2).toFixed(2)},${(y1 - 4).toFixed(1)} L${(xc - w / 2).toFixed(2)},${(y1 - 4).toFixed(1)} Z `; }
    el("path", { d: slots }, cp);
    P(`M${dx - R},${y1} L${dx - R},${y0} L${dx + R},${y0} L${dx + R},${y1} Z`, col, 2.4);
    const inner = el("g", { "clip-path": `url(#${cid})` }, g);
    el("rect", { x: dx - R, y: y0, width: 2 * R, height: SIREN.h, fill: "#141816" }, inner);
    E.vanes = Array.from({ length: 8 }, () => el("rect", { y: y0 + 3, height: SIREN.h - 6, fill: "#9aa29c" }, inner));
    E.blur = el("rect", { x: dx - R, y: y0, width: 2 * R, height: SIREN.h, fill: "#7d857f", opacity: 0 }, inner);
    el("path", { d: slots, fill: "none", stroke: INK, "stroke-width": 0.9 }, g);
    // top band, bottom flange, the domed cap with its knob; shading + rust
    P(`M${dx - R - 1.5},${y0 + 3} L${dx + R + 1.5},${y0 + 3} L${dx + R + 1.5},${y0 - 1} L${dx - R - 1.5},${y0 - 1} Z`, lt, 1.6);
    P(`M${dx - R - 2},${y1 + 2} L${dx + R + 2},${y1 + 2} L${dx + R + 2},${y1 - 2} L${dx - R - 2},${y1 - 2} Z`, lt, 1.6);
    P(`M${dx - R + 1},${y0 - 1} C${dx - R + 3},${y0 - 9} ${dx - 10},${y0 - 12} ${dx},${y0 - 12} C${dx + 10},${y0 - 12} ${dx + R - 3},${y0 - 9} ${dx + R - 1},${y0 - 1} Z`, col, 2.2);
    P(`M${dx - 3},${y0 - 11} L${dx - 2.4},${y0 - 16} L${dx + 2.4},${y0 - 16} L${dx + 3},${y0 - 11} Z`, iron, 1.4);
    el("path", { d: `M${dx + R - 4},${y0 + 1} L${dx + R - 4},${y1 - 1}`, stroke: dk, "stroke-width": 3, opacity: 0.6 }, g);
    el("path", { d: `M${dx - 11},${y0 - 6} C${dx - 5},${y0 - 10} ${dx + 5},${y0 - 10} ${dx + 10},${y0 - 8}`, fill: "none", stroke: lt, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
    for (const [rx, ry, a, b] of [[-14, -86, 2.6, 1.6], [7, -71, 3.2, 1.4], [-6, -99, 2.2, 1.2], [3, -63, 2, 1.2], [-12, -22, 1.6, 2.4], [13, -14, 1.4, 2]]) el("ellipse", { cx: rx, cy: ry, rx: a, ry: b, fill: rust, opacity: 0.75 }, g);
    // the crank: hub on the gearbox side, the arm, the wooden knob (drawn per frame)
    E.arm = [el("path", { fill: "none", stroke: INK, "stroke-width": 5.2, "stroke-linecap": "round" }, g), el("path", { fill: "none", stroke: "#6e767c", "stroke-width": 2.8, "stroke-linecap": "round" }, g)];
    el("circle", { cx: SIREN.hub[0], cy: SIREN.hub[1], r: 3.2, fill: iron, stroke: INK, "stroke-width": 1.4 }, g);
    E.knob = el("ellipse", { rx: 3, ry: 3.6, fill: "#6b4a2f", stroke: INK, "stroke-width": 1.4 }, g);
    if (o.rings) { const rg = el("g", {}, svg); E.rings = OBJ.ringwaves.make(rg, { color: o.ringColor || "#fff3c4" }); }
    return E;
  }
  function drawSiren(E, o, t, on, S) {
    const G = sirenGeom(o, t, S), { s, f, sp, g } = G, f1 = (v) => v.toFixed(2);
    E.g.setAttribute("transform", `translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
    E.g.setAttribute("opacity", on ? 1 : 0);
    E.arm.forEach((e) => e.setAttribute("d", `M${SIREN.hub[0]},${SIREN.hub[1]} L${f1(g[0])},${f1(g[1])}`));
    E.knob.setAttribute("cx", f1(g[0])); E.knob.setAttribute("cy", f1(g[1]));
    const R = SIREN.R - 2;
    E.vanes.forEach((v, k) => { const ph = sp.rot * 2 * Math.PI + (k * Math.PI) / 4, c = Math.cos(ph), w = 2.6 * Math.max(0.2, Math.abs(c)); v.setAttribute("x", f1(SIREN.drum[0] + R * Math.sin(ph) - w / 2)); v.setAttribute("width", f1(w)); v.setAttribute("opacity", c > 0 ? 1 : 0); });
    E.blur.setAttribute("opacity", (0.75 * smooth(clamp((sp.v - 0.3) / 0.5, 0, 1))).toFixed(3));
    if (E.rings) {
      const sc = (typeof o.rings === "number" ? o.rings : 1) * s * 2.1, [dx, dy] = SIREN.drum;
      OBJ.ringwaves.draw(E.rings, { x: o.x + f * dx * s, y: o.y + dy * s, scale: sc, period: 0.5 + 0.4 * (1 - sp.v) }, t, on && sp.v > 0.15);
      E.rings.arcs.forEach((p) => p.setAttribute("opacity", (+p.getAttribute("opacity") * Math.min(1, sp.v * 1.4)).toFixed(3)));
    }
  }

  // "scope_cart" = a hospital endoscopy tower on four castors (rig units: ≈ 1.75 m = 100 tall; the monitor at the top, screen
  //   32 × 20 units), a processor + light-source box on the shelves, the black scope cable from the light source to `cable: [x, y]`
  //   (stage px; it drops to the floor, loops, runs along the floor — e.g. to the gap under a door). { x, y (castors on the floor),
  //   s? | scale?, face?, feed: "off" | "feet" | "stair" | "landing" | "kitchen", turn?: t (feed "feet": at t the feet turn and run
  //   out of the strip), cable? }. The screen = a round green-tinted endoscope image with a vignette and a slight barrel bend,
  //   moving (swaying feet / heads, scope wobble). screen_only: true = the monitor alone, big, centred on x, y, `w` px wide
  //   (default 960) — a close-up insert of the feed.
  const FEED_W = 160, FEED_H = 100;
  function buildFeed(G, o, id) {
    const kind = o.feed || "off", defs = el("defs", {}, G), uid = String(id || "feed").replace(/[^a-zA-Z0-9_-]/g, "");
    const r = rng(hash("feed" + kind + (o.seed || 0)));
    const sc = el("clipPath", { id: uid + "s" }, defs); el("rect", { x: 0, y: 0, width: FEED_W, height: FEED_H }, sc);
    G = el("g", { "clip-path": `url(#${uid}s)` }, G);
    el("rect", { x: 0, y: 0, width: FEED_W, height: FEED_H, fill: "#050606" }, G);
    if (kind === "off") { el("path", { d: "M18,0 L60,0 L22,100 L0,100 L0,40 Z", fill: "#ffffff", opacity: 0.05 }, G); return () => {}; }
    const cc = el("clipPath", { id: uid + "c" }, defs); el("circle", { cx: 80, cy: 50, r: 62 }, cc);
    const vg = el("radialGradient", { id: uid + "v", cx: 0.5, cy: 0.5, r: 0.5 }, defs);
    for (const [of, a] of [[0.5, 0], [0.8, 0.5], [1, 0.95]]) el("stop", { offset: of, "stop-color": "#000", "stop-opacity": a }, vg);
    const view = el("g", { "clip-path": `url(#${uid}c)` }, G), W = el("g", {}, view);
    const bend = (x, y) => [x, y - (y - 50) * Math.pow((x - 80) / 80, 2) * 0.28]; // barrel bend: off-centre lines bow toward the middle
    const pth = (pts) => pts.map((p, i) => { const q = bend(p[0], p[1]); return `${i ? "L" : "M"}${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join(" ");
    const band = (yTop, yBot, n) => { const a = [], b = []; for (let i = 0; i <= n; i++) { const x = -10 + (180 * i) / n; a.push([x, yTop]); b.push([x, yBot]); } return pth(a.concat(b.reverse())) + " Z"; };
    let upd = () => {};
    if (kind === "feet") {
      // under the door at floor level: the black door bottom, a narrow strip of light, a dozen pairs of grey-green shins + feet
      el("path", { d: band(40, 74, 24), fill: "#eef6d0" }, W);
      el("path", { d: band(66, 74, 24), fill: "#b9c79a" }, W); // the lit floor beyond
      const pairs = Array.from({ length: 12 }, (_, i) => ({ x: 8 + (i + r() * 0.7) * 12.4, z: 0.75 + r() * 0.5, ph: r() * 6.28, fr: 0.7 + r() * 0.6, dir: r() < 0.5 ? 1 : -1, d: r() * 0.5, lean: (r() - 0.5) * 6, sk: el("g", {}, W) }));
      pairs.sort((a, b) => a.z - b.z);
      pairs.forEach((p) => { p.sk.parentNode.appendChild(p.sk); p.legs = [0, 1].map(() => ({ sh: el("path", { fill: "#6f8268", stroke: "#141a12", "stroke-width": 0.9, "stroke-linejoin": "round" }, p.sk), ft: el("path", { fill: "#56644f", stroke: "#1a2018", "stroke-width": 0.9, "stroke-linejoin": "round" }, p.sk) })); });
      el("path", { d: band(-20, 57, 24), fill: "#0a0c0b" }, W); // the door
      el("path", { d: pth(Array.from({ length: 25 }, (_, i) => [-10 + i * 7.5, 57])), fill: "none", stroke: "#2a302c", "stroke-width": 1.4 }, W);
      el("path", { d: band(74, 130, 24), fill: "#151a16" }, W); // our side of the floor
      el("path", { d: band(74, 82, 24), fill: "#3a4636", opacity: 0.7 }, W); // the light spilling onto it
      upd = (t) => {
        pairs.forEach((p, i) => {
          const tt = o.turn != null ? t - (o.turn + p.d * 0.6) : -1, gone = tt > 0, dir = gone ? 1 : p.dir;
          const run = gone ? Math.pow(tt, 1.6) * 120 + tt * 30 : 0, k = p.z * (gone ? Math.max(0.6, 1 - tt * 0.3) : 1);
          const fy = 73 - (1 - p.z) * 6;
          p.legs.forEach((L, j) => {
            const sw = gone ? Math.sin(tt * 14 + j * Math.PI) * 5 : Math.sin(t * p.fr * 2.2 + p.ph + j * 0.9) * 1.6, bx = p.x + run + (j ? 3.6 : -1.2) * k + sw * k * 0.4;
            const lift = gone ? Math.max(0, Math.sin(tt * 14 + j * Math.PI)) * 3 * k : Math.max(0, Math.sin(t * p.fr * 1.3 + p.ph + j * Math.PI)) * 0.8;
            const top = [bx - sw * k * 1.6 + p.lean, 30], an = [bx, fy - 4 * k - lift];
            L.sh.setAttribute("d", pth([[top[0] - 1.5 * k, top[1]], [top[0] + 1.5 * k, top[1]], [an[0] + 1.3 * k, an[1]], [an[0] - 1.3 * k, an[1]]]) + " Z");
            L.ft.setAttribute("d", pth([[an[0] - 1.6 * k * dir, an[1] - 0.6], [an[0] + 1.4 * k * dir, an[1] - 0.4], [an[0] + 3.4 * k * dir, an[1] + 1.8 * k], [an[0] + 5.6 * k * dir, an[1] + 2.6 * k], [an[0] + 6.4 * k * dir, an[1] + 3.4 * k], [an[0] + 6 * k * dir, an[1] + 4 * k], [an[0] - 1.6 * k * dir, an[1] + 4 * k], [an[0] - 2.4 * k * dir, an[1] + 2.6 * k]]) + " Z");
          });
        });
      };
    } else if (kind === "stair") {
      // looking up a dark stairwell: flights zig-zagging away, each landing packed with dead heads and shoulders
      el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#0b0f0d" }, W);
      el("path", { d: pth([[-10, 100], [40, 70], [120, 70], [60, 44], [96, 44], [74, 30], [84, 30]]), fill: "none", stroke: "#3c4a40", "stroke-width": 2.2 }, W);
      el("path", { d: pth([[170, 96], [128, 72], [36, 72], [92, 46], [64, 46], [86, 32], [76, 32]]), fill: "none", stroke: "#2c3830", "stroke-width": 1.6 }, W);
      const rows = [[30, 3.4, 11, 0.35], [46, 5.6, 9, 0.55], [72, 9, 7, 0.9]], heads = [];
      for (const [ry, hr, n, lit] of rows) for (let i = 0; i < n; i++) {
        const x = 80 + (i - (n - 1) / 2) * hr * 2.3 + (r() - 0.5) * hr, y = ry + (r() - 0.5) * hr * 0.8, hg = el("g", {}, W);
        el("path", { d: `M${x - hr * 1.6},${y + hr * 3} C${x - hr * 1.5},${y + hr * 1.3} ${x + hr * 1.5},${y + hr * 1.3} ${x + hr * 1.6},${y + hr * 3} Z`, fill: shadeHex("#2c3530", 0.6 + lit * 0.5), stroke: "#060807", "stroke-width": 0.8 }, hg);
        el("circle", { cx: x, cy: y, r: hr, fill: shadeHex("#7d8f74", 0.45 + lit * 0.6), stroke: "#060807", "stroke-width": 0.8 }, hg);
        if (r() < 0.7) for (const ex of [-0.35, 0.35]) el("circle", { cx: x + ex * hr, cy: y - hr * 0.1, r: Math.max(0.35, hr * 0.12), fill: "#060807" }, hg);
        heads.push({ g: hg, ph: r() * 6.28, a: hr * 0.12 });
      }
      upd = (t) => heads.forEach((h) => h.g.setAttribute("transform", `translate(${(Math.sin(t * 1.3 + h.ph) * h.a * 3).toFixed(2)},${(Math.sin(t * 2.1 + h.ph) * h.a).toFixed(2)})`));
    } else if (kind === "landing") {
      // a dim landing: back wall, floor in perspective, the stair rail; two dead standing, swaying
      el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#1a211c" }, W);
      el("path", { d: pth([[-10, 66], [170, 66], [170, 110], [-10, 110]]) + " Z", fill: "#2f3a31" }, W);
      el("path", { d: pth([[30, 66], [0, 100]]) + " " + pth([[130, 66], [160, 100]]) + " " + pth([[-10, 66], [170, 66]]), fill: "none", stroke: "#45524a", "stroke-width": 1.2 }, W);
      el("path", { d: pth([[112, 40], [170, 70]]) + " " + pth([[120, 40], [120, 66]]), fill: "none", stroke: "#52605a", "stroke-width": 2 }, W);
      const dead = [[62, 68, 1], [96, 70, 1.12]].map(([x, y, k], i) => { const dg = el("g", {}, W);
        el("path", { d: `M${x},${y - 34 * k} L${x},${y - 14 * k} M${x},${y - 14 * k} L${x - 4 * k},${y} M${x},${y - 14 * k} L${x + 4 * k},${y} M${x},${y - 29 * k} L${x + 11 * k},${y - 27 * k} M${x},${y - 29 * k} L${x + 10 * k},${y - 24 * k}`, fill: "none", stroke: "#070908", "stroke-width": 2.4 * k, "stroke-linecap": "round" }, dg);
        el("circle", { cx: x + 1 * k, cy: y - 40 * k, r: 6.4 * k, fill: "#8a9c80", stroke: "#070908", "stroke-width": 1.4 * k }, dg);
        for (const ex of [1.6, 4.4]) el("circle", { cx: x + ex * k, cy: y - 41 * k, r: 0.8 * k, fill: "#070908" }, dg);
        return { g: dg, x, y, ph: i * 2.1 }; });
      upd = (t) => dead.forEach((d) => d.g.setAttribute("transform", `rotate(${(Math.sin(t * 1.1 + d.ph) * 3).toFixed(2)},${d.x},${d.y})`));
    } else if (kind === "kitchen") {
      // a ward kitchen floor: tiles in perspective, base cupboards, the fridge corner, a cup on its side
      el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#27302a" }, W);
      el("path", { d: pth([[-10, 46], [170, 46], [170, 110], [-10, 110]]) + " Z", fill: "#8e9a8a" }, W);
      let tl = ""; for (let i = -6; i <= 6; i++) tl += pth([[80 + i * 9, 46], [80 + i * 30, 104]]) + " "; for (const y of [52, 60, 71, 86]) tl += pth([[-10, y], [170, y]]) + " ";
      el("path", { d: tl, fill: "none", stroke: "#5d6a5c", "stroke-width": 0.9 }, W);
      el("path", { d: pth([[-10, 10], [44, 18], [44, 50], [-10, 58]]) + " Z", fill: "#c9cfc4", stroke: "#2a302c", "stroke-width": 1 }, W);
      el("path", { d: pth([[14, 14], [14, 54]]) + " " + pth([[30, 16], [30, 52]]), fill: "none", stroke: "#6d776c", "stroke-width": 1 }, W);
      el("path", { d: pth([[126, 6], [170, 0], [170, 60], [126, 50]]) + " Z", fill: "#dfe3dc", stroke: "#2a302c", "stroke-width": 1 }, W);
      el("path", { d: "M90,74 L100,70 L104,78 L94,82 Z", fill: "#f0efe8", stroke: "#2a302c", "stroke-width": 0.8 }, W);
      el("ellipse", { cx: 104, cy: 74, rx: 2, ry: 4, fill: "#d8d6cc", stroke: "#2a302c", "stroke-width": 0.8, transform: "rotate(-24,104,74)" }, W);
    }
    // the endoscope look: green tint, a hot centre, the round vignette, a thin bright rim; a faint flicker band
    el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#3fbf6a", opacity: 0.22, style: "mix-blend-mode:multiply" }, view);
    el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#9dffb0", opacity: 0.08 }, view);
    el("circle", { cx: 80, cy: 50, r: 62, fill: `url(#${uid}v)` }, view);
    el("circle", { cx: 80, cy: 50, r: 61.6, fill: "none", stroke: "#b9f0c4", "stroke-width": 0.7, opacity: 0.35 }, G);
    const fl = el("rect", { x: 0, width: 160, height: 1.6, fill: "#d8ffe0", opacity: 0 }, view);
    return (t) => {
      upd(t);
      W.setAttribute("transform", `translate(${(Math.sin(t * 0.9) * 1.2 + Math.sin(t * 2.3) * 0.4).toFixed(2)},${(Math.sin(t * 1.3 + 1) * 0.8).toFixed(2)})`);
      const u = (t * 0.37) % 1; fl.setAttribute("y", (u * 110 - 5).toFixed(1)); fl.setAttribute("opacity", (0.07 + 0.04 * Math.sin(t * 31)).toFixed(3));
    };
  }
  function makeScopeCart(svg, o, id) {
    const E = { g: el("g", {}, svg) };
    const P = (d, fill, w, par) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 1.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, par || E.g);
    if (o.screen_only) {
      // the monitor alone, big: a dark bezel round the 16:10 screen
      E.mon = el("g", {}, svg);
      P("M-6,-6 L166,-6 Q172,-6 172,0 L172,100 Q172,106 166,106 L-6,106 Q-12,106 -12,100 L-12,0 Q-12,-6 -6,-6 Z", "#2b2f33", 1.6, E.mon);
      E.upd = buildFeed(el("g", {}, E.mon), o, id);
      P("M150,101.6 L156,101.6", "none", 1, E.mon).setAttribute("stroke", "#5aa86a");
      return E;
    }
    E.cable = [el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg), el("path", { fill: "none", stroke: "#26292c", "stroke-linecap": "round", "stroke-linejoin": "round" }, svg)];
    const c = el("g", {}, E.g), body = "#e3e6e2", post = "#c9cfd4";
    // far castors, base, near castors
    for (const x of [-11, 15]) { P(`M${x},-7 L${x},-4`, "none", 1.4, c); el("circle", { cx: x, cy: -2.6, r: 2.6, fill: "#3a3f44", stroke: INK, "stroke-width": 1.2 }, c); }
    P("M-19,-11 L19,-11 L19,-6 L-19,-6 Z", body, 1.6, c);
    for (const x of [-15, 13]) { P(`M${x},-7 L${x},-4 L${x - 1.6},-4`, "none", 1.4, c); el("circle", { cx: x - 1.6, cy: -2.6, r: 2.6, fill: "#2b2f33", stroke: INK, "stroke-width": 1.2 }, c); el("circle", { cx: x - 1.6, cy: -2.6, r: 0.9, fill: "#9aa1a7" }, c); }
    // the two posts, shelves, boxes, the keyboard tray, the monitor
    for (const x of [-15, 13]) P(`M${x - 1.4},-74 L${x + 1.4},-74 L${x + 1.4},-11 L${x - 1.4},-11 Z`, post, 1.2, c);
    P("M-17,-30 L17,-30 L17,-14 L-17,-14 Z", body, 1.6, c);
    el("circle", { cx: 9, cy: -22, r: 3.4, fill: "#2b2f33", stroke: INK, "stroke-width": 1 }, c);
    el("circle", { cx: 9, cy: -22, r: 1.4, fill: "#e9f6ff" }, c);
    el("path", { d: "M-13,-20 L-3,-20", stroke: "#9aa1a7", "stroke-width": 2.2, "stroke-linecap": "round" }, c);
    P("M-17,-48 L17,-48 L17,-34 L-17,-34 Z", body, 1.6, c);
    P("M-13,-45 L-1,-45 L-1,-39 L-13,-39 Z", "#1f3a2a", 0.8, c);
    for (const x of [4, 8, 12]) el("circle", { cx: x, cy: -41, r: 1, fill: x === 4 ? "#5ad07a" : "#9aa1a7" }, c);
    P("M-18,-58 L20,-58 L20,-55 L-18,-55 Z", "#cfd3d6", 1.2, c);
    P("M-13,-61 L13,-61 L15,-58 L-15,-58 Z", "#3a3f44", 1, c);
    // the scope itself hung on a hook on the post: the control head and a coil of its tube
    P("M15,-70 L19,-70", "none", 1.6, c);
    el("ellipse", { cx: 20, cy: -60, rx: 4.4, ry: 8, fill: "none", stroke: INK, "stroke-width": 2.4 }, c); el("ellipse", { cx: 20, cy: -60, rx: 4.4, ry: 8, fill: "none", stroke: "#26292c", "stroke-width": 1.2 }, c);
    P("M17,-74 L21,-74 L22,-66 L18,-66 Z", "#3a3f44", 1, c);
    P("M-2,-78 L2,-78 L2,-74 L-2,-74 Z", "#3a3f44", 1, c);
    P("M-18,-102 L18,-102 L18,-78 L-18,-78 Z", "#2b2f33", 1.6, c);
    const f = o.face || 1;
    E.screen = el("g", { transform: f < 0 ? "translate(16,-100) scale(-0.2,0.2)" : "translate(-16,-100) scale(0.2,0.2)" }, c);
    E.upd = buildFeed(E.screen, o, id);
    return E;
  }
  function drawScopeCart(E, o, t, on, S) {
    if (o.screen_only) {
      const w = o.w || 960, k = w / FEED_W;
      E.mon.setAttribute("transform", `translate(${(o.x - w / 2).toFixed(1)},${(o.y - (FEED_H * k) / 2).toFixed(1)}) scale(${k.toFixed(4)})`);
      E.mon.setAttribute("opacity", on ? 1 : 0); E.g.setAttribute("opacity", 0);
      if (on) E.upd(t);
      return;
    }
    const s = o.s || scaleAt(S.plate, o.y) * (o.scale || 1), f = o.face || 1;
    E.g.setAttribute("transform", `translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
    E.g.setAttribute("opacity", on ? 1 : 0);
    if (on) E.upd(t);
    const show = on && o.cable;
    E.cable.forEach((p, i) => { p.setAttribute("opacity", show ? 1 : 0); p.setAttribute("stroke-width", ((i ? 1.3 : 2.9) * s).toFixed(2)); });
    if (!show) return;
    // light-source port → down to the floor → one loop → along the floor to the end point
    const px = o.x + f * 9 * s, py = o.y - 22 * s, [ex, ey] = o.cable, fy = o.y - 0.8 * s, dir = Math.sign(ex - px) || f, lx = px + dir * 26 * s, lr = 7 * s;
    const d = `M${px.toFixed(1)},${py.toFixed(1)} C${(px + dir * 8 * s).toFixed(1)},${(py + 4 * s).toFixed(1)} ${(px + dir * 8 * s).toFixed(1)},${fy.toFixed(1)} ${(px + dir * 16 * s).toFixed(1)},${fy.toFixed(1)}`
      + ` L${lx.toFixed(1)},${fy.toFixed(1)} C${(lx + dir * lr * 1.4).toFixed(1)},${fy.toFixed(1)} ${(lx + dir * lr * 1.4).toFixed(1)},${(fy - lr * 1.6).toFixed(1)} ${lx.toFixed(1)},${(fy - lr * 1.6).toFixed(1)} C${(lx - dir * lr * 1.2).toFixed(1)},${(fy - lr * 1.6).toFixed(1)} ${(lx - dir * lr * 0.8).toFixed(1)},${(fy - 0.4 * s).toFixed(1)} ${(lx + dir * lr * 0.4).toFixed(1)},${(fy - 0.2 * s).toFixed(1)}`
      + ` C${((lx + ex) / 2).toFixed(1)},${(fy + 1.2 * s).toFixed(1)} ${((lx + ex) / 2).toFixed(1)},${(ey + 0.6 * s).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
    E.cable.forEach((p) => p.setAttribute("d", d));
  }

  function makeMirror(svg, o, id) {
    const G = el("g", {}, svg), post = o.post || "lamp", h = o.h ?? 120, turn = clamp(o.turn ?? 0.3, 0, 0.7);
    const line = (d, w, c) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); };
    let px = 0;
    if (post === "lamp") { line("M0,0 L0,-300 C0,-316 20,-320 36,-316", 5, "#6c747a"); el("path", { d: "M30,-320 L52,-315 L50,-307 L32,-310 Z", fill: "#3a3f44", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, G); px = 3.6; }
    else if (post === "barrier") { const top = Math.max(104, h + 12); el("path", { d: `M-7,0 L7,0 L6,${-top} L-6,${-top} Z`, fill: "#c9cdd0", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, G); el("path", { d: `M-10,${-top} L10,${-top} L10,${-top - 20} L-10,${-top - 20} Z`, fill: "#5a5f64", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, G); px = 7; }
    else if (post === "pillar") { el("path", { d: `M-18,0 L18,0 L18,${-(h + 90)} L-18,${-(h + 90)} Z`, fill: "#b9b6ad", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, G); px = 18; }
    const SG = el("g", {}, G), C = [px + 24, -h], rx = 13 * (1 - turn), ry = 13, depth = 1.2 + 5 * turn;
    // the bracket: a clamp on the post and a short black arm out to the back of the disc
    el("path", { d: `M${px - 1},${-h - 6} L${px + 4},${-h - 6} L${px + 4},${-h + 8} L${px - 1},${-h + 8} Z`, fill: "#2b2f33", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, SG);
    const arm = `M${px + 3},${-h + 2} L${px + 12},${-h + 1} L${C[0] - depth - rx * 0.4},${-h}`;
    el("path", { d: arm, fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, SG);
    el("path", { d: arm, fill: "none", stroke: "#2b2f33", "stroke-width": 3.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, SG);
    if (o.tape) el("path", { d: `M${px + 7},${-h - 2.4} L${px + 11},${-h - 2.6} L${px + 11},${-h + 4} L${px + 7},${-h + 4.2} Z`, fill: "#2f6fd0", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, SG);
    // housing, rubber rim, silvery convex face (+ the dead face inside it), sheen and a curved shine
    el("ellipse", { cx: C[0] - depth, cy: C[1], rx: rx * 1.02 + 0.6, ry: ry * 1.02, fill: "#2b2f33", stroke: INK, "stroke-width": 2.4 }, SG);
    el("ellipse", { cx: C[0], cy: C[1], rx, ry, fill: "#1c1e21", stroke: INK, "stroke-width": 2.6 }, SG);
    el("ellipse", { cx: C[0], cy: C[1], rx: rx * 0.82, ry: ry * 0.82, fill: "#d2dde3" }, SG);
    let R = null;
    if (o.reflect) {
      const cid = String(id || "m").replace(/[^a-zA-Z0-9_-]/g, "") + "mr", cp = el("clipPath", { id: cid }, el("defs", {}, SG));
      el("ellipse", { cx: C[0], cy: C[1], rx: rx * 0.82, ry: ry * 0.82 }, cp);
      const RG = el("g", { "clip-path": `url(#${cid})` }, SG); R = el("g", {}, RG);
      for (const [r, op] of [[6.6, 0.18], [5.2, 0.26], [4, 0.34]]) el("circle", { cx: C[0], cy: C[1] - 1.6, r, fill: "#7f9479", opacity: op }, R);
      el("ellipse", { cx: C[0], cy: C[1] + 9, rx: 9, ry: 4.6, fill: "#5a6458", opacity: 0.3 }, R);
      el("circle", { cx: C[0] - 1.6, cy: C[1] - 2.4, r: 0.9, fill: "#f4f6f2", opacity: 0.55 }, R); el("circle", { cx: C[0] + 1.8, cy: C[1] - 2.4, r: 0.9, fill: "#f4f6f2", opacity: 0.55 }, R);
    }
    el("ellipse", { cx: C[0] + rx * 0.12, cy: C[1] - ry * 0.12, rx: rx * 0.5, ry: ry * 0.5, fill: "#f2f6f8", opacity: 0.55 }, SG);
    el("path", { d: `M${(C[0] - rx * 0.62).toFixed(1)},${(C[1] - ry * 0.16).toFixed(1)} Q${(C[0] - rx * 0.56).toFixed(1)},${(C[1] - ry * 0.56).toFixed(1)} ${(C[0] - rx * 0.14).toFixed(1)},${(C[1] - ry * 0.64).toFixed(1)}`, fill: "none", stroke: "#ffffff", "stroke-width": 1.6, "stroke-linecap": "round" }, SG);
    // the sun glint (flash): a four-point star with a soft halo on the face
    const GL = el("g", { opacity: 0 }, SG), gc = [C[0] - rx * 0.3, C[1] - ry * 0.4];
    el("circle", { cx: gc[0], cy: gc[1], r: 16, fill: "#fffbe6", opacity: 0.35 }, GL); el("circle", { cx: gc[0], cy: gc[1], r: 7, fill: "#ffffff", opacity: 0.6 }, GL);
    el("path", { d: `M${gc[0] - 26},${gc[1]} L${gc[0] + 26},${gc[1]} M${gc[0]},${gc[1] - 26} L${gc[0]},${gc[1] + 26} M${gc[0] - 9},${gc[1] - 9} L${gc[0] + 9},${gc[1] + 9} M${gc[0] - 9},${gc[1] + 9} L${gc[0] + 9},${gc[1] - 9}`, fill: "none", stroke: "#ffffff", "stroke-width": 2.2, "stroke-linecap": "round" }, GL);
    return { G, SG, R, GL, gc, pv: [px + 2, -h] };
  }
  function drawMirror(E, o, t, on, S) {
    const s = o.s || scaleAt(S.plate, o.y), f = o.face || 1;
    o._z = o.z ?? o.y;
    E.G.setAttribute("transform", `translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
    const sh = inRanges(o.shake, t) ? 4 * Math.sin(t * 38) + 2.4 * Math.sin(t * 61 + 1) : 0, a = keyAt(o.swing, t, 0) + sh;
    E.SG.setAttribute("transform", a ? `rotate(${a.toFixed(2)},${E.pv[0]},${E.pv[1]})` : "");
    if (E.R) E.R.setAttribute("transform", `translate(${(1.2 * Math.sin(t * 7)).toFixed(2)},${(0.6 * Math.sin(t * 11)).toFixed(2)})`);
    const fl = inRanges(o.flash, t), k = fl ? 0.75 + 0.25 * Math.sin(t * 14) : 0;
    E.GL.setAttribute("opacity", fl ? k.toFixed(3) : 0);
    E.GL.setAttribute("transform", fl ? `translate(${E.gc[0].toFixed(1)},${E.gc[1].toFixed(1)}) scale(${k.toFixed(3)}) translate(${(-E.gc[0]).toFixed(1)},${(-E.gc[1]).toFixed(1)})` : "");
    E.G.setAttribute("opacity", on ? 1 : 0);
  }
  // glint = a sun flash off a mirror: { type: "glint", x, y, at, dur?, size? (px, default 40), to?: [x, y] (the flash streaks
  //   across to there — "a flash goes skimming across the city"), blinks?: n (blinks n times in `dur`: a far answering flash),
  //   color? } — drawn in front.
  function makeGlint(g, o) {
    const c = o.color || "#fffbe6", G = el("g", { opacity: 0 }, g);
    return { G, halo: el("circle", { r: 1, fill: c, opacity: 0.32 }, G), halo2: el("circle", { r: 1, fill: "#ffffff", opacity: 0.55 }, G), rays: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round" }, G), core: el("circle", { r: 1, fill: "#ffffff" }, G), streak: el("path", { fill: "none", stroke: c, "stroke-linecap": "round", opacity: 0 }, g), streak2: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g) };
  }
  function drawGlint(E, o, t, on) {
    const a = o.at || 0, d = o.dur ?? (o.to ? 1.2 : 0.6), u = (t - a) / d, sz = o.size || 40, f = (v) => v.toFixed(1);
    if (!on || u < 0 || u > 1) { E.G.setAttribute("opacity", 0); E.streak.setAttribute("opacity", 0); E.streak2.setAttribute("opacity", 0); return; }
    const fp = o.follow ? followPt({ from: "hand", ...o }) : null; // H2-E019: follow: "<actor>" (from: "hand" default | "head", hand, dx, dy)
    let x = fp ? fp[0] : o.x, y = fp ? fp[1] : o.y, k;
    if (o.blinks) { const ph = (u * o.blinks) % 1; k = ph < 0.55 ? Math.sin((ph / 0.55) * Math.PI) : 0; }
    else if (o.to) {
      const e = EASE.inOut(u), x0 = fp ? fp[0] : o.x, y0 = fp ? fp[1] : o.y, p = (q) => [lerp(x0, o.to[0], q), lerp(y0, o.to[1], q)], hd = p(e), tl = p(Math.max(0, e - 0.28));
      x = hd[0]; y = hd[1]; k = Math.min(1, u * 10, (1 - u) * 5);
      for (const [S2, w] of [[E.streak, sz * 0.32], [E.streak2, sz * 0.1]]) { S2.setAttribute("d", `M${f(tl[0])},${f(tl[1])} L${f(hd[0])},${f(hd[1])}`); S2.setAttribute("stroke-width", f(w)); S2.setAttribute("opacity", (0.75 * k).toFixed(3)); }
    } else k = Math.pow(Math.sin(u * Math.PI), 0.6);
    const L = sz * (0.35 + 0.65 * k), L2 = L * 0.38;
    E.halo.setAttribute("cx", f(x)); E.halo.setAttribute("cy", f(y)); E.halo.setAttribute("r", f(L * 0.7));
    E.halo2.setAttribute("cx", f(x)); E.halo2.setAttribute("cy", f(y)); E.halo2.setAttribute("r", f(L * 0.26));
    E.core.setAttribute("cx", f(x)); E.core.setAttribute("cy", f(y)); E.core.setAttribute("r", f(sz * 0.07 + 1));
    E.rays.setAttribute("d", `M${f(x - L)},${f(y)} L${f(x + L)},${f(y)} M${f(x)},${f(y - L)} L${f(x)},${f(y + L)} M${f(x - L2)},${f(y - L2)} L${f(x + L2)},${f(y + L2)} M${f(x - L2)},${f(y + L2)} L${f(x + L2)},${f(y - L2)}`);
    E.rays.setAttribute("stroke-width", f(Math.max(1.4, sz * 0.05)));
    E.G.setAttribute("opacity", k.toFixed(3));
  }
  // ladder = an aluminium ladder between two stage points: { type: "ladder", from: [x, y], to: [x, y], s? (figure size there;
  //   default the plate's ground at the lower end), w? (rail spacing, figure units, 16), color?, go?: { at, dur, from?, to?,
  //   ease? } (the ends move: lowered from the roof onto the bus), layer: "actors" + z? to sort it with the figures (default:
  //   behind every actor) } — lies, leans or bridges two roofs.
  function makeLadder(g, o) { const p = () => el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, g), q = () => el("path", { fill: "none", stroke: o.color || "#c9cfd4", "stroke-linecap": "round" }, g); return { rI: p(), rC: q(), sI: p(), sC: q() }; }
  function drawLadder(E, o, t, on, S) {
    let A = o.from, B = o.to;
    if (o.go) { const u = EASE[o.go.ease || "inOut"](seg(t, o.go.at || 0, (o.go.at || 0) + (o.go.dur || 1))); if (o.go.from) A = [lerp(A[0], o.go.from[0], u), lerp(A[1], o.go.from[1], u)]; if (o.go.to) B = [lerp(B[0], o.go.to[0], u), lerp(B[1], o.go.to[1], u)]; }
    const s = o.s || scaleAt(S.plate, Math.max(A[1], B[1])), v = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(v[0], v[1]) || 1, n = [-v[1] / L, v[0] / L], w = ((o.w || 16) * s) / 2, f = (q) => q.toFixed(1);
    o._z = o.z ?? Math.max(A[1], B[1]);
    const rails = `M${f(A[0] + n[0] * w)},${f(A[1] + n[1] * w)} L${f(B[0] + n[0] * w)},${f(B[1] + n[1] * w)} M${f(A[0] - n[0] * w)},${f(A[1] - n[1] * w)} L${f(B[0] - n[0] * w)},${f(B[1] - n[1] * w)}`;
    let rungs = ""; const m = Math.max(2, Math.round(L / (16.6 * s)));
    for (let k = 1; k < m; k++) { const c = [A[0] + (v[0] * k) / m, A[1] + (v[1] * k) / m]; rungs += `M${f(c[0] + n[0] * w)},${f(c[1] + n[1] * w)} L${f(c[0] - n[0] * w)},${f(c[1] - n[1] * w)} `; }
    E.rI.setAttribute("d", rails); E.rC.setAttribute("d", rails); E.sI.setAttribute("d", rungs); E.sC.setAttribute("d", rungs);
    E.rI.setAttribute("stroke-width", f(3.4 * s)); E.rC.setAttribute("stroke-width", f(1.9 * s)); E.sI.setAttribute("stroke-width", f(2.6 * s)); E.sC.setAttribute("stroke-width", f(1.3 * s));
    for (const e of [E.rI, E.rC, E.sI, E.sC]) e.setAttribute("opacity", on ? 1 : 0);
  }
  function makeHinge(svg, o) {
    const g = el("g", {}, svg), k = o.kind || "door";
    const col = o.color || { door: "#7a5233", steel: "#8a9196", field_gate: "#b39a6e", bars: "#8e959b" }[k] || "#7a5233", line = shadeHex(col, 0.55);
    const H = { g, k, col, line };
    if (k === "door" || k === "steel") { H.panel = el("path", { fill: col, stroke: line, "stroke-width": 3, "stroke-linejoin": "round" }, g); H.lines = el("path", { fill: "none", stroke: line, "stroke-width": 2 }, g); H.knob = el("path", { fill: "none", stroke: shadeHex(col, 0.35), "stroke-width": 5, "stroke-linecap": "round" }, g); }
    else H.frame = el("path", { fill: "none", stroke: line, "stroke-width": k === "bars" ? 5 : 7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), H.fill = el("path", { fill: "none", stroke: col, "stroke-width": k === "bars" ? 2.6 : 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    return H;
  }
  function drawHinge(H, o, t, on) {
    let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 55) * (amp ?? 2) * (1 - (t - a) / d);
    const v = keyAt(o.open, t, 0), ang = v * 85 * D2R, side = o.side || 1, w = o.w || 120, h = o.h || 220;
    const fx = o.x + dx + side * w * Math.cos(ang), grow = 1 + (o.toward ? 0.14 : -0.1) * Math.sin(ang), dy = (h * (grow - 1)) / 2;
    const hb = [o.x + dx, o.y], ht = [o.x + dx, o.y - h], fb = [fx, o.y + dy * 0.6], ft = [fx, o.y - h - dy];
    const L = (u, a, b) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], Q = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    const At = (u, vv) => L(vv, L(u, hb, fb), L(u, ht, ft)); // u along the width (0 hinge → 1 free edge), vv up the height
    if (H.panel) {
      H.panel.setAttribute("d", `M${Q(hb)} L${Q(fb)} L${Q(ft)} L${Q(ht)} Z`);
      const insets = H.k === "steel" ? [0.33, 0.66].map((vv) => `M${Q(At(0.04, vv))} L${Q(At(0.96, vv))}`).join(" ") : `M${Q(At(0.15, 0.1))} L${Q(At(0.85, 0.1))} L${Q(At(0.85, 0.45))} L${Q(At(0.15, 0.45))} Z M${Q(At(0.15, 0.55))} L${Q(At(0.85, 0.55))} L${Q(At(0.85, 0.9))} L${Q(At(0.15, 0.9))} Z`;
      H.lines.setAttribute("d", insets);
      H.knob.setAttribute("d", H.k === "steel" ? `M${Q(At(0.2, 0.47))} L${Q(At(0.9, 0.47))}` : `M${Q(At(0.88, 0.48))} L${Q(At(0.9, 0.48))}`);
    } else {
      const parts = [`M${Q(hb)} L${Q(ht)}`, `M${Q(fb)} L${Q(ft)}`];
      if (H.k === "bars") { parts.push(`M${Q(At(0, 0.04))} L${Q(At(1, 0.04))}`, `M${Q(At(0, 0.97))} L${Q(At(1, 0.97))}`); for (let i = 1; i < 9; i++) parts.push(`M${Q(At(i / 9, 0.04))} L${Q(At(i / 9, 0.97))}`); }
      else { for (const vv of [0.1, 0.3, 0.5, 0.7, 0.92]) parts.push(`M${Q(At(0, vv))} L${Q(At(1, vv))}`); parts.push(`M${Q(At(0.02, 0.1))} L${Q(At(0.98, 0.92))}`); }
      const d = parts.join(" "); H.frame.setAttribute("d", d); H.fill.setAttribute("d", d);
    }
    o._z = o.z ?? o.y;
    H.g.setAttribute("opacity", on ? 1 : 0);
  }

  // ---------------------------------------------------------------- plate doors (2026-10-21, owner: a door that moves must
  // match the painted door's shape, angle and look). The door is MEASURED once per plate in plates_meta[plate].doors[name]
  // (pipeline/h2/plate_zoom.py) and a shot only names it: rolldoor { door, open, shake } / hinge { door, open, shake }.
  // The moving door is cut from the plate itself (its painted slats / leaf), so it keeps the painting's lines, colours and
  // light (night and dawn variants included), and every edge follows the measured perspective.
  //   roll: { kind: "roll", quad: [tl, tr, br, bl] (top = where the painted curtain's bottom strip starts, bottom = the floor),
  //          rail: u (height of that bottom strip — rail + handle — as a fraction of the quad's height),
  //          src: { quad (the painted slats above it), slats: n, cycle?: how many of the lowest painted slats the moving
  //          curtain repeats (default 1: one evenly lit slat, no banding) } }   open 1 = as painted, 0 = shut to the floor
  //   leaf: { kind: "leaf", quad: closed corners [tl, tr, br, bl], hinge: "left"|"right"|"top"|"bottom", open: the corners
  //          swung 90° (same order; the hinge corners repeat), painted: "closed"|"open" (what the plate shows), inside?: colour
  //          of the opening behind a painted-closed door, patch?: { poly?, from: [dx, dy] } (plate copied from an offset over
  //          a painted-open leaf once it moves: asphalt under a lorry ramp), tex?: { u, v } (clean part of the painted leaf),
  //          z? }   open 0 = closed, 1 = 90°
  function affine(src, dst) { // the matrix taking three src points onto three dst points
    const [[x1, y1], [x2, y2], [x3, y3]] = src, det = x1 * (y2 - y3) - x2 * (y1 - y3) + x3 * (y1 - y2) || 1e-9;
    const inv = [[(y2 - y3) / det, (y3 - y1) / det, (y1 - y2) / det], [(x3 - x2) / det, (x1 - x3) / det, (x2 - x1) / det], [(x2 * y3 - x3 * y2) / det, (x3 * y1 - x1 * y3) / det, (x1 * y2 - x2 * y1) / det]];
    const row = (k) => [0, 1, 2].map((r) => dst[0][k] * inv[r][0] + dst[1][k] * inv[r][1] + dst[2][k] * inv[r][2]);
    const X = row(0), Y = row(1);
    return `matrix(${X[0].toFixed(5)} ${Y[0].toFixed(5)} ${X[1].toFixed(5)} ${Y[1].toFixed(5)} ${X[2].toFixed(2)} ${Y[2].toFixed(2)})`;
  }
  const P2 = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const grow = (pts, px) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); return pts.map((p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + ((p[0] - c[0]) / d) * px, p[1] + ((p[1] - c[1]) / d) * px]; }); };
  function plateImage(S, parent, attrs, plate) { return el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", plate || S.plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none", ...attrs }, parent); }
  function texPiece(S, parent, defs, id, iron, plate) { // a piece of the plate clipped to a moving polygon and mapped by an affine matrix
    const cp = el("clipPath", { id }, defs), poly = el("polygon", { points: "0,0" }, cp);
    const g = el("g", { "clip-path": `url(#${id})`, opacity: 0 }, parent);
    // H2-E015 `seeThrough`: the plate's `<plate>__iron.png` (only the dark ironwork, transparent gaps; pipeline/h2/iron.py)
    const img = iron ? el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", S.plate + "__iron").replace(/\.jpg$/, ".png"), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, g) : plateImage(S, g, {}, plate);
    return { poly, img, g };
  }
  const HINGE_OF = { left: [0, 0, 3, 3], right: [1, 1, 2, 2], top: [0, 1, 1, 0], bottom: [3, 2, 2, 3] }; // hinge corner per corner
  function makePlateDoor(g, o, id) {
    const S = o._stage, D = (plateMeta(S.plate).doors || {})[o.door];
    if (!D) throw new Error(`door "${o.door}" is not measured on plate ${S.plate} (plates_meta.doors)`);
    id = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
    const E = { plateDoor: true, D, G: el("g", {}, g), pieces: [] }, defs = el("defs", {}, E.G), tint = S.shot.stage.tint;
    const shade = (parent, pts) => { if (!tint) return null; const r = el("polygon", { points: pts || "0,0", fill: tint.color || "#06142a", opacity: tint.alpha ?? 0.35 }, parent); S.fgTint.push(r); return r; };
    if (D.kind === "roll") {
      const Q = D.quad, SQ = D.src.quad, hL = Q[3][1] - Q[0][1], hR = Q[2][1] - Q[1][1];
      E.uTop = Math.min((SQ[0][1] - Q[0][1]) / hL, (SQ[1][1] - Q[1][1]) / hR); // the painted slats' top, in the quad's u
      E.s = ((SQ[3][1] - SQ[0][1]) / hL + (SQ[2][1] - SQ[1][1]) / hR) / 2 / D.src.slats; // one slat, in u
      const n = Math.ceil((D.rail + 1 - E.uTop) / E.s) + 2;
      // src.plate (H2-E019): slats from a pixel-locked twin painted SHUT (a plate painted rolled-up shows none)
      for (let k = 0; k <= n; k++) E.pieces.push(texPiece(S, E.G, defs, `${id}d${k}`, false, D.src.plate));
    } else {
      E.under = el("g", {}, S.back || E.G);
      const udefs = el("defs", {}, E.under), poly = (D.patch && D.patch.poly) || D.open;
      if (D.painted === "open") {
        const cp = el("clipPath", { id: `${id}pt` }, udefs); el("polygon", { points: poly.map(P2).join(" ") }, cp);
        const pg = el("g", { "clip-path": `url(#${id}pt)` }, E.under), f = (D.patch && D.patch.from) || [0, 40];
        plateImage(S, pg, { transform: `translate(${-f[0]},${-f[1]})` });
        shade(pg);
      } else if (o.insidePlate) {
        // H2-E010: the opening shows another plate of the same camera (a variant with the gate painted open) instead of a flat colour
        const cp = el("clipPath", { id: `${id}ip` }, udefs); el("polygon", { points: D.quad.map(P2).join(" ") }, cp);
        const pg = el("g", { "clip-path": `url(#${id}ip)` }, E.under);
        el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", o.insidePlate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, pg);
        shade(pg);
      } else if (o.interior || D.interior) interior15(S, E.under, udefs, id, D, o.interior || D.interior, shade); // H2-E037 pass C
      else el("polygon", { points: D.quad.map(P2).join(" "), fill: D.inside || "#16191c" }, E.under);
      E.under.setAttribute("opacity", 0);
      // H2-E015: `seeThrough: true` (a gate leaf) moves only the ironwork (the plate's __iron.png) and leaves no flat opening, so a
      // crowd pressed on the far side shows between the bars; pair it with the shot's `fgOff: ["bars"]` (no doubled ironwork)
      E.seeThrough = !!o.seeThrough;
      E.pieces.push(texPiece(S, E.G, defs, `${id}a`, E.seeThrough), texPiece(S, E.G, defs, `${id}b`, E.seeThrough));
    }
    E.tint = shade(E.G);
    return E;
  }
  // ---- H2-E037 engine pass C (2026-11-19; H2_SHOT_GUIDE "Doors that move", guide/set-pieces.md "A door that opens onto a room"):
  // hinge `interior` (object field, or the door's plates_meta field) on a door painted CLOSED — what the opening shows instead of a flat
  // colour (`inside`). `interior: true | { color? (D.inside | "#16191c"), floor? (0.24: the threshold light's depth, 0 = none),
  // light? ("#c9b48a": the light falling in from this side), jamb? (true: the wall's thickness on the hinge side), plate?: "<plate id>",
  // src?: [x0, y0, x1, y1] (that plate's region, stage px, mapped onto the opening; default the door's own box) }` — a dark room going
  // back (darker at the top), the outside light lying on its floor past the threshold, the jamb; with `plate` a cut of any painted
  // plate (a dark corridor, a store room — another place's plate, or a twin) fills the opening, dimmed by the shot's tint.
  function interior15(S, under, defs, id, D, I, shade) {
    I = I === true ? {} : I;
    const Q = D.quad, col = I.color || D.inside || "#16191c", pts = Q.map(P2).join(" ");
    const lp = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    if (I.plate) {
      const cp = el("clipPath", { id: `${id}i15` }, defs); el("polygon", { points: pts }, cp);
      const pg = el("g", { "clip-path": `url(#${id}i15)` }, under), xs = Q.map((q) => q[0]), ys = Q.map((q) => q[1]);
      const R = I.src || [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      el("polygon", { points: pts, fill: col }, pg);
      const im = el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", I.plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, pg);
      im.setAttribute("transform", affine([[R[0], R[1]], [R[2], R[1]], [R[0], R[3]]], [Q[0], Q[1], Q[3]]));
      shade(pg);
      return;
    }
    const gid = `${id}g15`, gr = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: "0", "stop-color": shadeCol15(col, 0.55) }, gr); el("stop", { offset: "0.7", "stop-color": col }, gr); el("stop", { offset: "1", "stop-color": shadeCol15(col, 1.25) }, gr);
    const ys = Q.map((q) => q[1]);
    gr.setAttribute("gradientUnits", "userSpaceOnUse"); gr.setAttribute("x1", 0); gr.setAttribute("x2", 0); gr.setAttribute("y1", Math.min(...ys)); gr.setAttribute("y2", Math.max(...ys));
    el("polygon", { points: pts, fill: `url(#${gid})` }, under);
    const fl = I.floor ?? 0.24;
    if (fl > 0) { const [tl, tr, br, bl] = Q, a = lp(bl, tl, fl * 0.35), b = lp(br, tr, fl * 0.35), c = lp(lp(bl, br, 0.12), lp(tl, tr, 0.12), fl), d = lp(lp(bl, br, 0.88), lp(tl, tr, 0.88), fl); el("polygon", { points: [bl, br, b, d, c, a].map(P2).join(" "), fill: I.light || "#c9b48a", opacity: 0.22 }, under); }
    if (I.jamb !== false) { const hc = HINGE_OF[D.hinge || "left"], hi = [0, 1, 2, 3].filter((i) => hc[i] === i); if (hi.length === 2) { const [p, q] = hi.map((i) => Q[i]), mid = Q.reduce((m, r) => [m[0] + r[0] / 4, m[1] + r[1] / 4], [0, 0]), w = 0.09; el("polygon", { points: [p, q, lp(q, mid, w * 2), lp(p, mid, w * 2)].map(P2).join(" "), fill: shadeCol15(col, 1.7), opacity: 0.85 }, under); } }
    el("polygon", { points: pts, fill: "none", stroke: INK, "stroke-width": 1.2, opacity: 0.6 }, under);
  }
  function shadeCol15(hex, k) { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex)); if (!m) return hex; const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k)))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); }
  function drawPlateDoor(E, o, t, on) {
    const D = E.D;
    // H2-E025 (2026-11-03): a door painted ON an occluded object (a cabin / building cut out as a plate occluder: all four door
    // corners inside its polygon) used to stay hidden under that occluder (it sorts by its own z, which is ≈ the door's); now the
    // door + its dark opening draw just above the occluder (o.z still overrides)
    if (E.cover === undefined && D.kind !== "roll" && o._stage) {
      E.cover = null;
      const st = o._stage.shot.stage, off = new Set(st.fgOff || []), fgs = ((plateMeta(o._stage.plate).fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []);
      for (const f of fgs) if (f.z != null && f.poly && D.quad.every((p) => inPoly(f.poly, p[0], p[1]))) E.cover = Math.max(E.cover ?? -1e9, f.z);
      if (E.cover != null && E.under && E.under.parentNode !== E.G) E.G.insertBefore(E.under, E.G.firstChild);
    }
    let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 58) * (amp ?? 2) * (1 - (t - a) / d);
    const v = clamp(keyAt(o.open, t, D.kind === "roll" ? 1 : 0), 0, 1);
    const hide = (p) => p.g.setAttribute("opacity", 0);
    if (D.kind === "roll") {
      const [tl, tr, br, bl] = D.quad, QL = (u) => [lerp(tl[0], bl[0], u), lerp(tl[1], bl[1], u)], QR = (u) => [lerp(tr[0], br[0], u), lerp(tr[1], br[1], u)];
      const L = (u) => { const p = QL(u); return [p[0] + dx, p[1]]; }, R = (u) => { const p = QR(u); return [p[0] + dx, p[1]]; };
      const [stl, str, sbr, sbl] = D.src.quad, SL = (w) => [lerp(stl[0], sbl[0], w), lerp(stl[1], sbl[1], w)], SR = (w) => [lerp(str[0], sbr[0], w), lerp(str[1], sbr[1], w)];
      // the curtain's bottom: as painted at open 1, on the floor at 0; strips stack up from it (rail first, then slats that
      // cycle through the painted ones), so the slats travel with the curtain
      const b = D.rail + (1 - D.rail) * (1 - v), shown = on && v < 0.999, n = D.src.slats, cyc = D.src.cycle || 1;
      E.pieces.forEach((p, k) => {
        let u0, u1, src;
        if (k === 0) { u0 = b - D.rail; u1 = b; src = D.src.plate ? [QL(1 - D.rail), QR(1 - D.rail), QL(1)] : [QL(0), QR(0), QL(D.rail)]; } // the twin paints the rail on the floor
        else { u1 = b - D.rail - (k - 1) * E.s; u0 = u1 - E.s; const j = (k - 1) % cyc, w0 = 1 - (j + 1) / n, w1 = 1 - j / n; src = [SL(w0), SR(w0), SL(w1)]; }
        if (!shown || u1 <= E.uTop) return hide(p);
        const top = Math.max(u0, E.uTop) - 0.002;
        p.poly.setAttribute("points", [L(top), R(top), R(u1), L(u1)].map(P2).join(" "));
        p.img.setAttribute("transform", affine(src, [L(u0), R(u0), L(u1)]));
        p.g.setAttribute("opacity", 1);
      });
      if (E.tint) E.tint.setAttribute("points", shown ? [L(E.uTop), R(E.uTop), R(b), L(b)].map(P2).join(" ") : "0,0");
      return;
    }
    // H2-E022 slide: { kind: "slide", quad: the closed leaf [tl, tr, br, bl], dir: -1 | 1 (slides toward the quad's left / right
    // edge), travel?: 0.96 (of its own width), inside? } — the painted leaf slides along the wall's line (its top and bottom
    // edges extended), opaque, uncovering the opening (inside colour / insidePlate); two leaves = two doors sliding apart
    if (D.kind === "slide") {
      const Q = D.quad, k = (D.dir || 1) * (D.travel ?? 0.96) * v, top = (u) => [lerp(Q[0][0], Q[1][0], u) + dx, lerp(Q[0][1], Q[1][1], u)], bot = (u) => [lerp(Q[3][0], Q[2][0], u) + dx, lerp(Q[3][1], Q[2][1], u)];
      const cur = [top(k), top(1 + k), bot(1 + k), bot(k)], tris = [[0, 1, 3], [1, 2, 3]];
      E.pieces.forEach((p, i) => { const T = tris[i]; p.poly.setAttribute("points", grow(T.map((j) => cur[j]), 0.7).map(P2).join(" ")); p.img.setAttribute("transform", affine(T.map((j) => Q[j]), T.map((j) => cur[j]))); p.g.setAttribute("opacity", on ? 1 : 0); });
      if (E.tint) E.tint.setAttribute("points", on ? cur.map(P2).join(" ") : "0,0");
      E.under.setAttribute("opacity", on && v > 0.001 ? 1 : 0);
      o._z = o.z ?? D.z ?? Math.max(Q[2][1], Q[3][1], E.cover != null ? E.cover + 0.5 : -1e9);
      return;
    }
    // leaf: each free corner runs on the ellipse through its closed and 90°-open positions (an affine view of the swing),
    // the leaf is the painted one (closed or open) mapped onto the moving corners in two triangles
    const th = (v * Math.PI) / 2, c = Math.cos(th), sn = Math.sin(th), Q = D.quad, O = D.open, hc = HINGE_OF[D.hinge || "left"];
    const cur = Q.map((q, i) => { const H = Q[hc[i]]; if (hc[i] === i) return [q[0] + dx, q[1]]; return [H[0] + (q[0] - H[0]) * c + (O[i][0] - H[0]) * sn + dx, H[1] + (q[1] - H[1]) * c + (O[i][1] - H[1]) * sn]; });
    // H2-E016 (2026-11-21): a leaf with a non-finite corner (bad shake / open key) hides for that frame instead of drawing NaN
    if (!cur.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) { E.pieces.forEach(hide); if (E.tint) E.tint.setAttribute("points", "0,0"); return; }
    // tex: { u: [a, b], v: [c, d] } takes only a clean part of the painted leaf (u across tl→tr, v down tl→bl) — e.g. the
    // part a painted barrier does not cover — stretched over the whole leaf
    let src = D.painted === "open" ? O : Q;
    if (D.tex) { const [a, b] = D.tex.u || [0, 1], [c2, d2] = D.tex.v || [0, 1], B = (u, w) => { const t0 = [lerp(src[0][0], src[1][0], u), lerp(src[0][1], src[1][1], u)], b0 = [lerp(src[3][0], src[2][0], u), lerp(src[3][1], src[2][1], u)]; return [lerp(t0[0], b0[0], w), lerp(t0[1], b0[1], w)]; }; src = [B(a, c2), B(b, c2), B(b, d2), B(a, d2)]; }
    const tris = [[0, 1, 3], [1, 2, 3]];
    E.pieces.forEach((p, k) => { const T = tris[k]; p.poly.setAttribute("points", grow(T.map((i) => cur[i]), 0.7).map(P2).join(" ")); p.img.setAttribute("transform", affine(T.map((i) => src[i]), T.map((i) => cur[i]))); p.g.setAttribute("opacity", on ? 1 : 0); });
    if (E.tint) E.tint.setAttribute("points", on ? cur.map(P2).join(" ") : "0,0");
    E.under.setAttribute("opacity", on && !E.seeThrough && (D.painted === "open" ? v < 0.999 : v > 0.001) ? 1 : 0);
    o._z = o.z ?? D.z ?? Math.max(...[0, 1, 2, 3].filter((i) => hc[i] === i).map((i) => Q[i][1]), E.cover != null ? E.cover + 0.5 : -1e9);
  }
