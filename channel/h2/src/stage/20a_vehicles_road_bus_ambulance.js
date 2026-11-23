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
