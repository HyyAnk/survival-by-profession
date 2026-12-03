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
    if (o._dv43) return o._dv43.hull2d(t); // H2-E043 pass A: a boat on a `davit` (99zp_e043a)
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
      const fr = (o._dv43 && o._dv43.heads(t)) || o.hang.from || [bp.x, bp.y - 300 * s], two = Array.isArray(fr[0]);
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