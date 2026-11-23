  // ── H2-E027 cars ── (F1 driver × zombie, 2026-11-03). Guide: H2_SHOT_GUIDE "Engine pass (H2-E027 cars)".
  // VEH roadster · rally · saloon · rocket · showcar (style a|b|c|d) · transporter · box_truck; OBJ far_lights · dashboard ·
  // turntable. The four story cars are drawn by this block (body, glass, rims, lamps, views, FX); every generic vehicle key still
  // works (moves / run / lights / hazard / tilt / pivot / sink / water / z / riders). Shared hook outside the block (one line in
  // tractorAt): car27Lift(o, t) = the jump arc / float bob in stage px (up = +).
  var C27 = null;
  function car27Lift(o, t) { return C27 && (o.jump || o.float) ? C27.lift(o, t) : 0; }
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2);
    let N27 = 0;
    const uid = (o, k) => "c27" + k + String(o.id || "v").replace(/[^a-zA-Z0-9_-]/g, "") + (N27 = N27 + 1);
    const on27 = (k, t) => k === true || (typeof k === "number" ? t >= k : Array.isArray(k) && k.some((r) => (Array.isArray(r) ? t >= r[0] && t < (r[1] ?? 1e9) : t >= r)));
    const t0Of = (k) => (typeof k === "number" ? k : Array.isArray(k) && k.length ? (Array.isArray(k[0]) ? k[0][0] : k[0]) : -1e9);
    const PP = (g, d, fill, w, ex) => el("path", Object.assign({ d, fill: fill || "none", stroke: INK, "stroke-width": w ?? 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }, ex || {}), g);
    // wheel arch, drawn while the outline runs right → left along the bottom: a half circle of radius R over the wheel centre
    const A = (x, R, yc, yb) => `L${x + R},${yb} L${x + R},${yc} A${R},${R} 0 0 0 ${x - R},${yc} L${x - R},${yb}`;
    const sc = (o, y) => o.s || (o._stage ? scaleAt(o._stage.plate, y) : 1);

    // ---------------------------------------------------------------- car specs (rig units: a person = 100 = 1.8 m; nose → +x)
    // body: outline with the arches cut; glass: window pieces (holes: riders behind show through); parts: [d, fill] over the body
    // ("shade" = body colour darkened, "lite" = lightened, "glass", "dark", "trim", any colour); lines: [d, colour, width] seams;
    // lower: the shaded lower body (clipped to the body); head / tail: lamp shapes; beamAt: headlight beam origin; haz: side
    // indicator points [front, rear]; nozzles: thruster bells under the floor; fv / rv: the head-on / tail-on drawing.
    const CS = {};
    CS.roadster = {
      L: 238, W: 110, nose: 119, tail: -118, color: "#f2f3f1", roofCol: "#1c1f23", wheels: [[70, 19], [-81, 19]], arch: 23, rim: "aero", rimCol: "#373c42", spokeCol: "#b9c0c6", caliper: "#c8322a",
      body: `M110,-9 ${A(70, 23, -19, -9)} ${A(-81, 23, -19, -9)} L-110,-9 C-116,-10 -118,-16 -118,-24 L-118,-36 C-118,-40 -116,-43 -112,-44 C-100,-48 -86,-54 -70,-59 C-50,-65 -28,-67 -10,-67 C4,-66 18,-58 32,-49 C56,-44 84,-40 104,-36 C114,-34 119,-30 119,-24 C119,-16 116,-10 110,-9 Z`,
      glass: ["M27,-50 C16,-57 4,-62 -10,-63.5 C-28,-64 -46,-61 -62,-56 L-56,-51 C-30,-50 0,-49.5 27,-50 Z"],
      lower: "M-140,-35 C-80,-38 -20,-40 40,-39 C72,-38 100,-35 140,-31 L140,10 L-140,10 Z",
      parts: [["M22,-53 C10,-61 -4,-65.6 -12,-66.2 C-32,-66.6 -52,-63 -68,-57.5 L-63,-55.4 C-47,-60.6 -29,-63.6 -10,-63.5 C4,-62 15,-57 19,-51.6 Z", "dark"],
        ["M47,-9 L47,-14 C20,-15.5 -30,-15.5 -58,-14 L-58,-9 Z", "#2a2e33"], ["M-50,-33 C-42,-37 -31,-37.5 -26,-34.5 C-33,-31.5 -43,-30.5 -50,-33 Z", "dark"],
        ["M106,-17 C110,-17.5 114,-19 117.5,-21 L117.5,-14.5 C113,-12 109,-11.5 105,-12.5 Z", "dark"], ["M-104,-9 L-111,-9 C-116,-10 -118,-14 -118,-19 L-106,-16.5 Z", "dark"],
        ["M-62,-9 L-26,-9 L-28,-6.5 L-60,-6.5 Z", "#1d2024"]],
      lines: [["M31,-47 C27,-36 26,-22 28,-13", "shade", 1.3], ["M-44,-49 C-46,-37 -46,-24 -44,-13", "shade", 1.3], ["M-104,-38.5 C-62,-42 2,-44 48,-41.8 C74,-40 94,-37.4 108,-34.6", "lite", 1.6]],
      mirror: "M31,-50.5 L35,-55.5 L45,-56 C49,-56 49.5,-51.5 45.5,-50.6 Z",
      head: ["M99,-37.4 C106,-37.8 112,-36.2 116.4,-32.8 L113.6,-30.8 C108.6,-33 103.6,-34.2 98.4,-34.6 Z"], beamAt: [115, -32],
      tails: ["M-117.6,-40.4 L-111.4,-44.2 L-106.6,-43.6 L-114,-38.6 Z"], haz: [[100, -27], [-114, -33]],
      nozzles: [[-36, -9], [-6, -9], [24, -9]], smokeAt: [70, -10],
      seats: { driver: [-14, -6.5], passenger: [-16, -6.5] }, seatLat: { driver: 0.22, passenger: -0.22 },
      crumple: { cut: 86, d: "M86,-41 C92,-46 96,-38 100,-44 C104,-39 108,-42 110,-35 C114,-31 108,-28 112,-24 C106,-21 110,-16 104,-12 L94,-11 L94,-19 A23,23 0 0 0 86,-30 Z",
        lines: "M88,-38 L96,-34 L92,-29 L100,-25 M90,-23 L98,-20", panel: "M60,-45 L84,-56 L92,-50 L72,-41 Z", crack: "M18,-51 L8,-56 L2,-60 M8,-56 L-2,-54 L-12,-57 M8,-56 L10,-62" },
      fv: { W: 110, h: 30, b: 47, r: 66, wb: 44, wt: 33, xw: 30, xwt: -6, lamp: "slim", intake: true },
      rv: { W: 110, h: 38, b: 45, r: 63, wb: 40, wt: 31, xw: -100, xwt: -55, tail: "bar" } };
    CS.rally = {
      L: 212, W: 96, nose: 106, tail: -106, color: "#1f5a38", wheels: [[64, 17], [-66, 17]], arch: 21, rim: "cross", rimCol: "#ece9df", spokeCol: "#d8d3c4", caliper: "#3b3f44", susp: 1.8, rideY: 0,
      body: `M100,-10 ${A(64, 21, -17, -10)} ${A(-66, 21, -17, -10)} L-100,-10 C-104,-10 -105.5,-13 -105.5,-18 L-105.5,-49 L-102,-57 L-93,-71 C-90,-75 -87,-77.5 -81,-77.5 L8,-78 C14,-78 18,-77 21.5,-74 L48,-52 L98,-47 C103,-46 105.5,-44 105.5,-40 L105.5,-16 C105.5,-12 103,-10 100,-10 Z`,
      glass: ["M45,-53.5 L20.5,-73.2 L-19,-73.2 L-19,-53.5 Z", "M-25.5,-73.2 L-79,-73.2 C-83,-73.2 -86,-71 -88,-67.5 L-93.5,-58.5 L-25.5,-54.5 Z"],
      lower: "M-140,-36 L140,-38 L140,10 L-140,10 Z",
      parts: [[`M90,-10 L90,-21 C90,-37 79,-44 64,-44 C49,-44 38,-37 38,-21 L38,-10 L43,-10 ${"L43,-17 A21,21 0 0 1 85,-17"} L85,-10 Z`, "shade"],
        [`M-40,-10 L-40,-21 C-40,-37 -51,-44 -66,-44 C-81,-44 -92,-37 -92,-21 L-92,-10 L-87,-10 L-87,-17 A21,21 0 0 1 -45,-17 L-45,-10 Z`, "shade"],
        ["M-7,-78 L-4.5,-86.5 L15,-86.5 C18,-86.5 20,-84.5 20,-81.5 L20,-78 Z", null], ["M13.5,-85 L18.6,-84 L18.6,-80 L13.5,-80 Z", "dark"],
        ["M105.5,-27 L105.5,-16 C105.5,-12 103,-10 100,-10 L90.5,-10 L90.5,-27 Z", "#26292c"], ["M-105.5,-27 L-105.5,-16 C-105.5,-12 -103,-10 -100,-10 L-92.5,-10 L-92.5,-27 Z", "#26292c"],
        ["M38,-14 L-40,-14 L-40,-10 L38,-10 Z", "#26292c"], ["M100,-41 L105.5,-41 L105.5,-33 L100,-33 Z", "#f2eedb"], ["M-17,-50 L-9,-50 L-9,-47.6 L-17,-47.6 Z", "#26292c"],
        ["M-103,-46 L-99,-46 L-99,-37 L-103,-37 Z", "#b0221c"], ["M-100,-12 L-112,-12 L-112,-9 L-100,-9 Z", "#6b7076"]],
      lines: [["M45,-50 L47,-15", "shade", 1.4], ["M-21.5,-53 L-21.5,-15", "shade", 1.4], ["M-24,-55 L-75,-72", "#9aa1a7", 2.2], ["M-102,-48 L44,-49", "lite", 1.4]],
      mirror: "M45,-53 L49,-59 L58,-59.5 C61,-59.5 61,-55 58,-54.5 Z",
      head: ["M100,-41 L105.5,-41 L105.5,-33 L100,-33 Z"], beamAt: [105, -37], tails: ["M-103,-46 L-99,-46 L-99,-37 L-103,-37 Z"], haz: [[101, -30], [-104, -32]],
      spots: [[84, -48], [96, -47.5]], flaps: [[40, -15], [-90, -15]], exhaust: [-108, -13], smokeAt: [60, -12], belly: [-6, -10],
      seats: { driver: [-6, -14.5], passenger: [-8, -14.5] }, seatLat: { driver: 0.22, passenger: -0.22 },
      crumple: { cut: 90, d: "M90,-48 L96,-52 L100,-46 L106,-47 L103,-38 L107,-31 L102,-24 L106,-16 L100,-10 L90,-10 Z", lines: "M92,-44 L100,-40 L94,-34 L101,-29", panel: "M58,-50 L88,-60 L94,-52 L66,-46 Z", crack: "M38,-58 L28,-64 L22,-70 M28,-64 L18,-62 L8,-66" },
      fv: { W: 96, h: 40, b: 50, r: 77, wb: 38, wt: 32, xw: 46, xwt: 22, lamp: "rect", intake: true, spots: true },
      rv: { W: 96, h: 46, b: 52, r: 76, wb: 38, wt: 33, xw: -100, xwt: -86, tail: "pair" } };
    CS.saloon = {
      L: 280, W: 112, nose: 140, tail: -139, color: "#15171a", wheels: [[88, 20], [-86, 20]], arch: 24, rim: "aero", rimCol: "#2a2e33", spokeCol: "#8e979f", caliper: "#3b3f44",
      body: `M134,-10 ${A(88, 24, -20, -10)} ${A(-86, 24, -20, -10)} L-132,-10 C-137,-11 -139,-16 -139,-24 L-139,-44 C-139,-50 -136,-53 -130,-54 C-112,-58 -96,-66 -76,-74 C-56,-80 -30,-81 -6,-80.5 C14,-79 28,-72 46,-58 C70,-54 104,-51 124,-46 C134,-43 140,-38 140,-30 L140,-22 C140,-14 138,-10 134,-10 Z`,
      glass: ["M41.5,-58.5 C30,-68 18,-75 3,-76.4 L-14,-76.6 L-14,-58.5 Z", "M-20,-58.5 L-20,-76.6 C-40,-76.4 -58,-74 -72,-69 C-80,-66 -86,-63 -93,-59 Z"],
      glassCol: "#1a2129", trim: "#c4cbd1",
      lower: "M-160,-40 C-80,-42 0,-44 60,-43 C100,-42 130,-40 160,-36 L160,10 L-160,10 Z",
      parts: [["M64,-10 L64,-15 C20,-16 -30,-16 -62,-15 L-62,-10 Z", "#0b0c0d"], ["M128,-18 C132,-18 136,-19 139,-21 L139,-14 C135,-12 131,-11.5 127,-12.5 Z", "#0b0c0d"],
        ["M30,-52.4 L40,-52.4 L40,-50.6 L30,-50.6 Z M-34,-53 L-24,-53 L-24,-51.2 L-34,-51.2 Z", "trim"]],
      lines: [["M44,-55 C47,-40 48,-26 48,-15", "#3a4047", 1.3], ["M-17,-58 L-16,-15", "#3a4047", 1.3], ["M-96,-57 C-90,-46 -89,-30 -90,-16", "#3a4047", 1.3],
        ["M-128,-50.5 C-80,-54 10,-56 70,-52.5 C100,-50.5 120,-47.5 132,-43", "#5b646d", 2], ["M-130,-30 C-60,-31 40,-32 130,-30", "#262a2f", 1.6]],
      mirror: "M44,-58 L50,-64 L62,-64.5 C66,-64.5 66,-59.5 62,-58.6 Z",
      head: ["M123,-47.2 C130,-46.4 136,-43.4 139.4,-38.6 L136.4,-36.4 C132.4,-40 127.4,-42.6 121,-44.2 Z"], beamAt: [138, -40],
      tails: ["M-139,-46.5 L-131,-53.2 L-124,-53.8 L-136,-44.2 Z"], haz: [[124, -36], [-136, -40]], smokeAt: [90, -12],
      seats: { driver: [-6, -17], passenger: [-8, -17], back: [-62, -17], back2: [-64, -17] }, seatLat: { driver: 0.22, passenger: -0.22, back: 0.22, back2: -0.22 },
      crumple: { cut: 112, d: "M112,-50 C118,-54 122,-46 128,-50 C132,-44 138,-46 136,-38 C140,-32 134,-28 138,-22 C134,-18 136,-12 130,-10 L112,-10 L112,-20 Z", lines: "M114,-46 L122,-40 L116,-34 L126,-30", panel: "M84,-52 L110,-62 L118,-55 L94,-48 Z", crack: "M30,-60 L20,-66 L12,-72 M20,-66 L8,-64 L-2,-68" },
      fv: { W: 112, h: 34, b: 55, r: 80, wb: 46, wt: 36, xw: 44, xwt: -2, lamp: "slim", intake: false },
      rv: { W: 112, h: 44, b: 56, r: 78, wb: 42, wt: 34, xw: -126, xwt: -70, tail: "bar" } };
    CS.rocket = {
      L: 258, W: 106, nose: 129, tail: -129, color: "#f4f4f2", wheels: [[78, 18], [-84, 18]], arch: 22, rim: "spoke10", rimCol: "#1f2226", spokeCol: "#c9ced3", caliper: "#e0a21a",
      body: `M120,-8 ${A(78, 22, -18, -8)} ${A(-84, 22, -18, -8)} L-124,-8 C-128,-9 -129.5,-12 -129.5,-18 L-128,-38 C-110,-42 -80,-44 -50,-44 L-36,-44 L-31,-67 C-30,-70.5 -23,-70.5 -21.5,-67 L-14,-44.5 L-10,-41 L22,-40 C34,-40 46,-38 60,-34.5 C80,-30 104,-24 122,-18 C127,-16 129.5,-13 128.5,-10 L120,-8 Z`,
      glass: ["M22,-40 L31,-51 L41,-50 L37,-40 Z"], glassCol: "#3f5866", glassAlpha: 0.45,
      lower: "M-150,-17 L150,-13 L150,10 L-150,10 Z", lowerCol: "#202326",
      parts: [["M-12,-41.6 L-15,-57 C-15.4,-60 -11,-61 -9,-58 L-3.5,-41.6 Z", "#2b2f34"], ["M-1,-41.6 L1,-46 L12,-46 L18,-41 Z", "#1a1c1f"],
        ["M10,-31 C14,-35 22,-35 26,-31 L24,-22 L12,-22 Z", "dark"], ["M128.5,-9.5 L58,-9.5 L58,-6 L131,-6 Z", "#1a1c1f"],
        ["M-133,-71.5 L-96,-69.5 L-96,-64 L-133,-65 Z", "#1a1c1f"], ["M-136,-78 L-129,-78 L-127,-56 L-133.5,-56 Z", null]],
      lines: [["M-116,-40 L-115,-65 M-104,-41 L-103,-65", INK, 3], ["M-8,-57 C-4,-50 -1,-45 1,-41.6 M-11,-55 C-8,-49 -6,-45 -5,-41.6", "#c8322a", 1.5],
        ["M14,-47.5 L8,-41.6", "#2b2f34", 2.4], ["M-120,-36 C-70,-40 0,-38 60,-33", "lite", 1.4]],
      wheelIn: [12, -50, 2.6, 7.5],
      head: ["M104,-27 L118.5,-21 L116.5,-19 L102.5,-24 Z"], beamAt: [117, -21], tails: ["M-129.5,-30 L-126,-30 L-126,-24 L-129.5,-24 Z"], haz: [[110, -21], [-128, -27]],
      nozzles: [[44, -8], [24, -8], [4, -8], [-16, -8], [-36, -8]], smokeAt: [80, -10],
      seats: { driver: [-10, -12] }, seatLat: { driver: 0 },
      fv: { W: 106, h: 22, b: 30, r: 70, wb: 12, wt: 9, xw: 26, xwt: -24, lamp: "slim", intake: true, open: true },
      rv: { W: 106, h: 34, b: 40, r: 72, wb: 50, wt: 50, xw: -118, tail: "pair", wing: true } };
    // show cars (the hall's 400: generic modern shapes, any `color`)
    CS.showcar_a = { // hatchback
      L: 232, W: 100, nose: 116, tail: -116, color: "#b8322c", wheels: [[72, 18], [-74, 18]], arch: 22, rim: "star", rimCol: "#c6ccd2", spokeCol: "#e5e9ec", caliper: "#3b3f44",
      body: `M110,-10 ${A(72, 22, -18, -10)} ${A(-74, 22, -18, -10)} L-110,-10 C-114,-11 -116,-14 -116,-20 L-116,-50 C-116,-58 -112,-64 -106,-70 C-98,-78 -90,-82 -78,-83 L-6,-83.5 C6,-83 14,-80 22,-74 L46,-54 C70,-50 96,-47 108,-43 C114,-41 116.5,-37 116.5,-30 L116.5,-20 C116.5,-14 114,-10 110,-10 Z`,
      glass: ["M43,-55 L20,-72.6 C14,-77 8,-79 -2,-79.4 L-14,-79.4 L-14,-55 Z", "M-20,-55 L-20,-79.4 L-76,-79 C-86,-78 -94,-73 -100,-64 L-104,-56 Z"],
      lower: "M-150,-36 L150,-38 L150,10 L-150,10 Z",
      parts: [["M48,-10 L48,-15 L-48,-15 L-48,-10 Z", "#26292c"], ["M108,-26 L116.5,-26 L116.5,-18 C116.5,-13 113,-10 108,-10 Z", "#26292c"], ["M30,-50 L40,-50 L40,-48 L30,-48 Z M-36,-51 L-26,-51 L-26,-49 L-36,-49 Z", "trim"]],
      lines: [["M44,-52 L46,-15", "shade", 1.3], ["M-17,-55 L-16,-15", "shade", 1.3], ["M-112,-46 C-60,-48 40,-49 110,-42", "lite", 1.6]],
      mirror: "M43,-55 L48,-61 L58,-61.5 C61,-61.5 61,-56.5 58,-55.5 Z",
      head: ["M102,-45 L113,-41.6 L114,-36 L102,-38 Z"], beamAt: [113, -39], tails: ["M-116,-56 L-111,-56 L-111,-44 L-116,-44 Z"], haz: [[104, -32], [-114, -40]],
      seats: { driver: [-8, -16], passenger: [-10, -16], back: [-62, -16] }, seatLat: { driver: 0.22, passenger: -0.22, back: 0 },
      fv: { W: 100, h: 40, b: 56, r: 83, wb: 42, wt: 36, xw: 44, xwt: 18, lamp: "rect", intake: true }, rv: { W: 100, h: 52, b: 58, r: 82, wb: 42, wt: 38, xw: -110, xwt: -94, tail: "pair" } };
    CS.showcar_b = { // SUV
      L: 268, W: 112, nose: 134, tail: -134, color: "#3b5f86", wheels: [[86, 22], [-86, 22]], arch: 27, rim: "star", rimCol: "#c6ccd2", spokeCol: "#e5e9ec", caliper: "#3b3f44", rideY: -4,
      body: `M128,-14 ${A(86, 27, -22, -14)} ${A(-86, 27, -22, -14)} L-128,-14 C-132,-15 -134,-18 -134,-24 L-134,-62 C-134,-74 -130,-86 -120,-94 L-110,-98 L12,-98.5 C22,-98 30,-94 38,-86 L58,-64 C88,-62 112,-60 124,-56 C131,-54 134,-49 134,-42 L134,-24 C134,-18 132,-14 128,-14 Z`,
      glass: ["M54,-65 L34,-86 C28,-91 22,-94 12,-94.4 L-16,-94.4 L-16,-65 Z", "M-22,-65 L-22,-94.4 L-82,-94.4 L-82,-65 Z", "M-88,-65 L-88,-94.4 L-110,-94.2 C-118,-93 -124,-88 -126,-80 L-128,-65 Z"],
      lower: "M-160,-44 L160,-46 L160,10 L-160,10 Z", rails: "M-112,-101 L6,-101.5",
      parts: [["M59,-14 L59,-22 L-59,-22 L-59,-14 Z", "#26292c"], ["M124,-34 L134,-34 L134,-24 C134,-18 132,-14 128,-14 L118,-14 Z", "#26292c"], ["M-134,-34 L-120,-34 L-118,-14 L-128,-14 C-132,-15 -134,-18 -134,-24 Z", "#26292c"], ["M40,-60 L50,-60 L50,-58 L40,-58 Z M-40,-61 L-30,-61 L-30,-59 L-40,-59 Z", "trim"]],
      lines: [["M56,-62 L58,-24", "shade", 1.3], ["M-19,-65 L-18,-24", "shade", 1.3], ["M-85,-65 L-84,-24", "shade", 1.3], ["M-130,-58 C-60,-60 60,-61 128,-54", "lite", 1.6]],
      mirror: "M54,-65 L60,-72 L71,-72.5 C74,-72.5 74,-67 71,-66 Z",
      head: ["M118,-58 L131,-54 L132.6,-48 L118,-50 Z"], beamAt: [131, -51], tails: ["M-134,-72 L-129,-72 L-129,-56 L-134,-56 Z"], haz: [[122, -44], [-132, -50]],
      seats: { driver: [-10, -28], passenger: [-12, -28], back: [-62, -28] }, seatLat: { driver: 0.22, passenger: -0.22, back: 0 },
      fv: { W: 112, h: 52, b: 66, r: 98, wb: 48, wt: 44, xw: 56, xwt: 30, lamp: "rect", intake: true }, rv: { W: 112, h: 60, b: 66, r: 97, wb: 48, wt: 46, xw: -128, xwt: -116, tail: "pair" } };
    CS.showcar_c = { // coupe / sports
      L: 250, W: 108, nose: 125, tail: -124, color: "#e8b21e", wheels: [[76, 19], [-82, 19]], arch: 23, rim: "spoke10", rimCol: "#2a2e33", spokeCol: "#c9ced3", caliper: "#c8322a",
      body: `M118,-9 ${A(76, 23, -19, -9)} ${A(-82, 23, -19, -9)} L-118,-9 C-122,-10 -124,-14 -124,-20 L-124,-40 C-124,-45 -121,-48 -116,-49 C-100,-54 -82,-62 -60,-68 C-40,-72 -20,-72 -4,-70 C10,-68 22,-60 36,-50 C60,-46 90,-42 112,-37 C120,-35 125,-31 125,-24 L125,-18 C125,-13 122,-9 118,-9 Z`,
      glass: ["M31,-51.6 C20,-59 10,-65 -4,-67 L-16,-67.4 L-16,-51.6 Z", "M-22,-51.6 L-22,-67.6 C-38,-67.6 -54,-65 -66,-60 L-74,-55 Z"],
      lower: "M-150,-34 C-80,-36 0,-38 60,-37 C100,-36 120,-33 150,-30 L150,10 L-150,10 Z",
      parts: [["M53,-9 L53,-14 L-59,-14 L-59,-9 Z", "#1d2024"], ["M112,-18 C117,-18 121,-19 124.5,-21 L124.5,-14 C120,-11 116,-10.5 112,-11 Z", "dark"], ["M-40,-34 C-32,-38 -22,-38 -18,-35 C-26,-32 -34,-31 -40,-34 Z", "dark"]],
      lines: [["M34,-48 C31,-36 31,-24 32,-13", "shade", 1.3], ["M-19,-51 L-18,-13", "shade", 1.3], ["M-118,-44 C-60,-47 30,-48 116,-35", "lite", 1.6]],
      mirror: "M34,-51 L39,-57 L49,-57.5 C52,-57.5 52,-52.5 49,-51.6 Z",
      head: ["M104,-40 C112,-39 118,-37 123,-33 L120,-31 C114,-34 108,-36 102,-36.6 Z"], beamAt: [121, -33], tails: ["M-124,-44 L-118,-48.6 L-112,-48.6 L-120,-42 Z"], haz: [[108, -28], [-121, -37]],
      seats: { driver: [-12, -9], passenger: [-14, -9] }, seatLat: { driver: 0.22, passenger: -0.22 },
      fv: { W: 108, h: 32, b: 49, r: 70, wb: 44, wt: 32, xw: 34, xwt: -2, lamp: "slim", intake: true }, rv: { W: 108, h: 40, b: 48, r: 68, wb: 40, wt: 30, xw: -112, xwt: -62, tail: "bar" } };
    CS.showcar_d = { ...CS.saloon, color: "#d9dde0", glassCol: "#2a3540" };

    const SHOW_COL = { a: "#b8322c", b: "#3b5f86", c: "#e8b21e", d: "#d9dde0" };
    const specOf = (o) => (o.kind === "showcar" ? CS["showcar_" + (CS["showcar_" + (o.style || "a")] ? o.style || "a" : "a")] : CS[o.kind]);
    const colOf = (o, C) => o.color || (o.kind === "showcar" ? SHOW_COL[o.style || "a"] || C.color : C.color);
    const tone = (c, col) => (c === "shade" ? shadeHex(col, 0.8) : c === "lite" ? liteHex(col, 0.35) : c === "dark" ? "#1c1f23" : c === "glass" ? "#27313b" : c === "trim" ? "#c4cbd1" : c == null ? col : c);
    function liteHex(hex, k) { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; }

    // ---------------------------------------------------------------- motion (all pure functions of t)
    function lift(o, t) {
      let L = 0;
      for (const j of o.jump || []) {
        const a = j.at ?? 0, d = j.dur || 1, h = j.h ?? 120, tau = t - a; if (tau < 0) continue;
        if (tau <= d) L += h * 4 * (tau / d) * (1 - tau / d);
        else { const b = j.bounce ?? Math.min(h * 0.12, 26), k = tau - d; if (k > 0.05 && k < 0.37) L += b * Math.sin((Math.PI * (k - 0.05)) / 0.32); }
      }
      for (const r of o.float || []) if (t >= r[0] && t < r[1]) { const amp = r[2] ?? 5, e = Math.min(1, (t - r[0]) / 0.8, (r[1] - t) / 0.8); L += amp * e * (Math.sin(t * 2.1) * 0.7 + Math.sin(t * 3.3 + 1) * 0.3 + 0.6); }
      return L;
    }
    const xAt = (o, t) => tractorAt(o, t)[0];
    const speedAt = (o, t) => (xAt(o, t + 0.03) - xAt(o, t - 0.03)) / 0.06;
    const accAt = (o, t) => (speedAt(o, t + 0.16) - speedAt(o, t - 0.16)) / 0.32;
    function yawAt(o, t) {
      let y = { front: 90, rear: -90, three_quarter: 32, rear_quarter: -32, side: 0 }[o.view] ?? 0;
      if (o.yaw != null) y += keyAt(o.yaw, t, 0);
      if (o.turn_rate) y += o.turn_rate * t + (o.turn_ph || 0);
      for (const sp of o.spin || []) if (t >= sp.at) { const u = clamp((t - sp.at) / (sp.dur || 1.2), 0, 1); y += (sp.turns ?? 1) * 360 * (sp.dir ?? 1) * (EASE[sp.ease || "out"] || EASE.out)(u); }
      return y;
    }
    const inJump = (o, t) => (o.jump || []).some((j) => t >= j.at && t <= j.at + (j.dur || 1));
    function pitchAt(o, t, C) {
      let p = 0;
      if (o.pitch !== false) { const s = sc(o, o.y), a = accAt(o, t) * (o.face || 1); if (!inJump(o, t)) p += clamp((-a / s) * 0.006 * (o.pitch_k ?? 1), -5, 5) * (C.susp ? 1.4 : 1); }
      for (const j of o.jump || []) {
        const tau = t - j.at, d = j.dur || 1, [p0, p1] = j.pitch || [-8, 4];
        if (tau >= 0 && tau <= d) p += lerp(p0, p1, Math.pow(tau / d, 1.6));
        else if (tau > d && tau < d + 1.6) { const k = tau - d; p += p1 * Math.exp(-k * 9) + (j.kick ?? 3) * (C.susp ? 1.6 : 1) * Math.exp(-k * 4.5) * Math.sin((k * 2 * Math.PI) / 0.46); }
      }
      for (const r of o.float || []) if (t >= r[0] && t < r[1]) p += 2.2 * Math.sin(t * 1.7 + 0.5);
      return p;
    }
    function compAt(o, t, C) { // body down on the springs (units, + = down)
      let c = 0; const k = C.susp || 1;
      for (const j of o.jump || []) { const tau = t - j.at - (j.dur || 1), K = (j.comp ?? 8) * k; if (tau >= 0 && tau < 1.6) c += K * Math.exp(-tau * 4.5) * Math.cos((tau * 2 * Math.PI) / 0.46) * Math.min(1, tau / 0.04); }
      const w = typeof o.wreck === "number" ? t - o.wreck : -1; if (w >= 0 && w < 0.8) c += 5 * Math.exp(-w * 7) * Math.cos(w * 30);
      for (const b of o.bump || []) { const tau = t - b; if (tau >= 0 && tau < 1) c += 5 * k * Math.exp(-tau * 6) * Math.sin(tau * 22); } // bump: [t…] a kerb / pothole
      return c;
    }
    function droopAt(o, t, C) { let d = 0; for (const j of o.jump || []) { const tau = t - j.at, D = j.dur || 1; if (tau > 0 && tau < D) d += 5 * (C.susp || 1) * Math.min(1, tau / 0.12, (D - tau) / 0.06); } return d; }
    // wheel turn (deg) = distance rolled; `lock: [[t0, t1]]` wheels locked (a skid), `wheelspin: [[t0, t1]]` spinning on the spot
    function wheelRot(o, t, r, s) {
      let d = xAt(o, t) - o.x;
      for (const [a, b] of o.lock || []) if (t > a) d -= xAt(o, Math.min(t, b)) - xAt(o, a);
      let rot = (d / (r * s) / D2R) * (o.face || 1);
      for (const [a, b] of o.wheelspin || []) if (t > a) rot += 1500 * (Math.min(t, b) - a);
      return rot;
    }

    // ---------------------------------------------------------------- particles (world space, seek-safe ring of slots)
    // src(tb) → [x, y, s, dirx] | null: where a particle born at tb starts; the slot's look comes from kind
    function makePart(g, n, fill, line) { return Array.from({ length: n }, () => (line ? el("path", { fill: "none", stroke: fill, "stroke-width": 2, "stroke-linecap": "round", opacity: 0 }, g) : el("circle", { r: 1, fill, opacity: 0 }, g))); }
    function runPart(P, t, dt, life, src, look) {
      const N = P.length, per = N * dt;
      P.forEach((e, i) => {
        const tb = t - ((((t - i * dt) % per) + per) % per), age = t - tb;
        const q = age <= life ? src(tb, i) : null;
        if (!q) { e.setAttribute("opacity", 0); return; }
        look(e, q, age / life, age, hash("p" + i + ":" + Math.round(tb / per)) % 1000 / 1000, i);
      });
    }

    // ---------------------------------------------------------------- the head-on / tail-on drawing (W wide, nose layer + cabin layer)
    function makeFace(G, C, col, fv, back, V, ga) { // ga: the windscreen / rear glass opacity (2026-11-04: from the car's `glass`, riders behind show through)
      const w2 = fv.W / 2, h = fv.h, b = fv.b, r = fv.r, wb = fv.wb, wt = fv.wt, R = C.wheels[0][1], F = { nose: el("g", {}, G), cab: el("g", {}, G), lamps: [], haz: [], glare: [] };
      const N = F.nose, Cb = F.cab, dk = shadeHex(col, 0.72);
      F.quad = PP(G, "M0,0", liteHex(col, col === "#15171a" ? 0.1 : 0.16), 2); G.insertBefore(F.quad, N);
      F.tyres = [-1, 1].map((sx) => el("rect", { x: f1(sx * (w2 - 9) - 8), y: f1(-2 * R * 0.94), width: 16, height: f1(2 * R * 0.94), rx: 4, fill: "#1b1b1b", stroke: INK, "stroke-width": 1.8 }, N));
      const ry = (C.rideY || 0) - 7;
      PP(N, `M${-w2},${ry - 5} C${-w2},${-h * 0.6} ${-w2 + 2},${-h} ${-w2 + 14},${-h} L${w2 - 14},${-h} C${w2 - 2},${-h} ${w2},${-h * 0.6} ${w2},${ry - 5} C${w2},${ry - 1} ${w2 - 3},${ry} ${w2 - 8},${ry} L${-w2 + 8},${ry} C${-w2 + 3},${ry} ${-w2},${ry - 1} ${-w2},${ry - 5} Z`, col, 2.4);
      PP(N, `M${-w2 + 4},${ry - 2} L${w2 - 4},${ry - 2} L${w2 - 6},${ry + 2} L${-w2 + 6},${ry + 2} Z`, "#1a1c1f", 1.4);
      if (!back) {
        if (fv.intake) PP(N, `M${-w2 * 0.5},${ry - 4} L${-w2 * 0.58},${-h * 0.45} L${w2 * 0.58},${-h * 0.45} L${w2 * 0.5},${ry - 4} Z`, "#1c1f22", 1.6);
        for (const sx of [-1, 1]) {
          const d = fv.lamp === "rect" ? `M${sx * (w2 - 5)},${-h + 4} L${sx * (w2 - 22)},${-h + 4} L${sx * (w2 - 22)},${-h + 12} L${sx * (w2 - 5)},${-h + 12} Z` : `M${sx * (w2 - 4)},${-h + 3} L${sx * (w2 - 27)},${-h + 5} L${sx * (w2 - 25)},${-h + 9} L${sx * (w2 - 6)},${-h + 8} Z`;
          F.lamps.push(PP(N, d, "#dfe8ee", 1.4)); F.glare.push([sx * (w2 - 15), -h + 7]);
          F.haz.push(el("circle", { cx: sx * (w2 - 6), cy: -h * 0.42, r: 2.6, fill: "#b8742a", stroke: INK, "stroke-width": 0.8 }, N));
        }
        if (fv.spots) for (const sx of [-1, 1]) { el("rect", { x: sx * 13 - 7, y: -h - 13, width: 14, height: 12, rx: 3, fill: "#26292c", stroke: INK, "stroke-width": 1.6 }, N); F.lamps.push(el("circle", { cx: sx * 13, cy: -h - 7, r: 5.2, fill: "#f2eedb", stroke: INK, "stroke-width": 1.2 }, N)); F.glare.push([sx * 13, -h - 7, 1]); }
      } else {
        PP(N, `M${-w2 * 0.6},${ry - 3} L${-w2 * 0.66},${-h * 0.35} L${w2 * 0.66},${-h * 0.35} L${w2 * 0.6},${ry - 3} Z`, "#1c1f22", 1.6);
        if (fv.tail === "bar") F.lamps.push(PP(N, `M${-w2 + 5},${-h + 4} L${w2 - 5},${-h + 4} L${w2 - 7},${-h + 9} L${-w2 + 7},${-h + 9} Z`, "#8a1f1a", 1.4));
        else for (const sx of [-1, 1]) F.lamps.push(PP(N, `M${sx * (w2 - 4)},${-h + 3} L${sx * (w2 - 17)},${-h + 3} L${sx * (w2 - 17)},${-h + 14} L${sx * (w2 - 4)},${-h + 14} Z`, "#8a1f1a", 1.4));
        for (const sx of [-1, 1]) F.haz.push(el("circle", { cx: sx * (w2 - 8), cy: -h + 17, r: 2.6, fill: "#b8742a", stroke: INK, "stroke-width": 0.8 }, N));
        if (fv.wing) { PP(Cb, `M${-w2 + 2},${-r + 2} L${w2 - 2},${-r + 2} L${w2 - 2},${-r + 9} L${-w2 + 2},${-r + 9} Z`, "#1a1c1f", 2); for (const sx of [-1, 1]) PP(Cb, `M${sx * (w2 - 1)},${-r - 4} L${sx * (w2 - 7)},${-r - 4} L${sx * (w2 - 7)},${-b} L${sx * (w2 - 1)},${-b} Z`, col, 1.8); for (const sx of [-1, 1]) el("path", { d: `M${sx * 14},${-b} L${sx * 14},${-r + 9}`, stroke: INK, "stroke-width": 3 }, Cb); }
      }
      if (fv.open && !back) { // the prototype: aeroscreen + roll hoop, no roof (empty cockpit)
        PP(Cb, `M-30,${-b} L-24,${-b - 9} L24,${-b - 9} L30,${-b} Z`, "#3f5866", 1.6, { "fill-opacity": 0.5 });
        PP(Cb, `M-9,${-b} L-7,${-r} C-7,${-r - 3} 7,${-r - 3} 7,${-r} L9,${-b} Z`, col, 2.2);
      } else if (!fv.wing) {
        F.glass = PP(Cb, `M${-wb},${-b} L${-wt},${-r + 3} L${wt},${-r + 3} L${wb},${-b} Z`, C.glassCol || "#1d2329", 1.8, { "fill-opacity": ga ?? 0.92 });
        PP(Cb, `M${-wt - 1},${-r + 4} C${-wt},${-r} ${-wt + 4},${-r - 0.5} ${-wt + 8},${-r - 0.5} L${wt - 8},${-r - 0.5} C${wt - 4},${-r - 0.5} ${wt},${-r} ${wt + 1},${-r + 4} Z`, C.roofCol || col, 1.8);
        for (const sx of [-1, 1]) el("path", { d: `M${sx * wb},${-b} L${sx * wt},${-r + 3}`, stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, Cb);
        el("path", { d: `M${-wb * 0.4},${-b - 3} L${-wt * 0.05},${-r + 6} M${-wb * 0.15},${-b - 3} L${wt * 0.2},${-r + 6}`, stroke: "#ffffff", "stroke-width": 1.6, opacity: 0.16, fill: "none" }, Cb);
        if (!back && C.mirror) for (const sx of [-1, 1]) { el("path", { d: `M${sx * (wb + 2)},${-b - 2} L${sx * (wb + 7)},${-b - 4}`, stroke: INK, "stroke-width": 2 }, Cb); el("ellipse", { cx: sx * (wb + 10), cy: -b - 5, rx: 5.5, ry: 3.8, fill: col, stroke: INK, "stroke-width": 1.6 }, Cb); }
      }
      return F;
    }

    // ---------------------------------------------------------------- one car: make / draw (hooked into makeVehicle / drawVehicle)
    function rim(g, C, r) {
      const R = r * 0.68, sp = el("g", {}, g), st = C.rim;
      el("circle", { r: R, fill: C.rimCol, stroke: INK, "stroke-width": 1.6 }, g);
      el("path", { d: `M${f1(-R * 0.55)},${f1(-R * 0.5)} A${f1(R * 0.78)},${f1(R * 0.78)} 0 0 1 ${f1(R * 0.62)},${f1(-R * 0.38)}`, stroke: C.caliper, "stroke-width": f1(R * 0.26), fill: "none", "stroke-linecap": "round" }, g);
      g.appendChild(sp);
      const n = st === "spoke10" ? 10 : st === "cross" ? 4 : st === "star" ? 6 : 5;
      for (let k = 0; k < n; k++) {
        const a = (k * 2 * Math.PI) / n, c = Math.cos(a), s = Math.sin(a);
        if (st === "aero") el("path", { d: `M${f1(c * R * 0.22)},${f1(s * R * 0.22)} Q${f1(c * R * 0.6 - s * R * 0.32)},${f1(s * R * 0.6 + c * R * 0.32)} ${f1(c * R * 0.92 - s * R * 0.16)},${f1(s * R * 0.92 + c * R * 0.16)}`, stroke: C.spokeCol, "stroke-width": f1(R * 0.3), fill: "none", "stroke-linecap": "round" }, sp);
        else el("path", { d: `M${f1(c * R * 0.2)},${f1(s * R * 0.2)} L${f1(c * R * 0.9)},${f1(s * R * 0.9)}`, stroke: C.spokeCol, "stroke-width": f1(st === "spoke10" ? R * 0.12 : st === "cross" ? R * 0.34 : R * 0.2), "stroke-linecap": "round" }, sp);
      }
      el("circle", { r: R * 0.24, fill: "#8a9197", stroke: INK, "stroke-width": 1 }, sp);
      el("circle", { r: R * 0.06, fill: INK }, sp);
      const blur = el("circle", { r: R * 0.84, fill: "none", stroke: C.spokeCol, "stroke-width": f1(R * 0.5), opacity: 0 }, g);
      el("circle", { r: R, fill: "none", stroke: INK, "stroke-width": 1.4 }, g);
      return { sp, blur };
    }
    function makeCar(V, o) {
      const C = specOf(o), col = colOf(o, C), B = V.body, c = (V.c = { C, col, W: [] });
      // makeVehicle's own generic parts of this kind are replaced: clear them
      while (B.firstChild) B.removeChild(B.firstChild);
      if (o.kind !== "rally") V.puffs.forEach((p) => p.parentNode && p.parentNode.removeChild(p)); // removeChild: the node checkers' fake DOM has no Element.remove()
      if (o.jump && o.s == null && o._stage) o.s = scaleAt(o._stage.plate, o.y); // a jumping car keeps the scale of its start line
      const host = V.g.parentNode, gdefs = el("defs", {}, B);
      const softs = {}; c.soft = (col2) => { if (softs[col2]) return softs[col2]; const id = uid(o, "s"), rg = el("radialGradient", { id }, gdefs); el("stop", { offset: "0", "stop-color": col2, "stop-opacity": 1 }, rg); el("stop", { offset: "0.55", "stop-color": col2, "stop-opacity": 0.7 }, rg); el("stop", { offset: "1", "stop-color": col2, "stop-opacity": 0 }, rg); return (softs[col2] = "url(#" + id + ")"); };
      c.lin = (x0, x1, col2, a0) => { const id = uid(o, "l"), lg = el("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: x0, y1: 0, x2: x1, y2: 0 }, gdefs); el("stop", { offset: "0", "stop-color": col2, "stop-opacity": a0 }, lg); el("stop", { offset: "0.45", "stop-color": col2, "stop-opacity": a0 * 0.45 }, lg); el("stop", { offset: "1", "stop-color": col2, "stop-opacity": 0 }, lg); return "url(#" + id + ")"; };
      c.gr = {}; for (const [k, col2] of [["w", "#fff8de"], ["a", "#ffb12a"], ["r", "#ff3a2a"]]) { const id = uid(o, "g" + k), rg = el("radialGradient", { id }, gdefs); el("stop", { offset: "0", "stop-color": col2, "stop-opacity": 0.95 }, rg); el("stop", { offset: "0.35", "stop-color": col2, "stop-opacity": 0.45 }, rg); el("stop", { offset: "1", "stop-color": col2, "stop-opacity": 0 }, rg); c.gr[k] = "url(#" + id + ")"; }
      c.fxB = el("g", {}, host); host.insertBefore(c.fxB, V.g); // world-space FX behind the car (smoke, mist, dust)
      c.fxF = el("g", {}, host); // in front (sparks, spray)
      c.shadow = el("ellipse", { cx: 0, cy: 0.5, rx: C.L * 0.5, ry: 4.5, fill: "#000", opacity: 0.28 }, V.inner); V.inner.insertBefore(c.shadow, V.inner.firstChild);
      c.side = el("g", {}, V.inner); c.side.appendChild(B);
      c.bodyG = el("g", {}, B);
      const bid = uid(o, "b"), cp = el("clipPath", { id: bid }, el("defs", {}, B)); el("path", { d: C.body }, cp);
      // beams first (behind the body): two soft layers ahead of the headlight
      c.beam = el("g", { opacity: 0 }, c.side); c.side.insertBefore(c.beam, B);
      const [bx, by] = C.beamAt;
      el("path", { d: `M${bx},${by - 3} L${bx + 900},${by - 70} L${bx + 900},${by + 110} Z`, fill: c.lin(bx, bx + 900, "#fff4c8", 0.3) }, c.beam);
      el("path", { d: `M${bx},${by - 2} L${bx + 420},${by - 22} L${bx + 420},${by + 40} Z`, fill: c.lin(bx, bx + 420, "#ffffff", 0.35) }, c.beam);
      // the thrust jets (under the floor, behind the body)
      if (C.nozzles) { c.jets = el("g", { opacity: 0 }, c.side); c.side.insertBefore(c.jets, B); c.jetEls = C.nozzles.map(() => ({ out: el("path", { fill: "#eaf6ff", opacity: 0.55 }, c.jets), core: el("path", { fill: "#ffffff", opacity: 0.95 }, c.jets), st: el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 1.4, opacity: 0.7 }, c.jets) })); }
      // body
      const G0 = (c.intact = el("g", {}, c.bodyG));
      c.mainPath = PP(G0, C.body + " " + C.glass.join(" "), col, 2.6); c.mainPath.setAttribute("fill-rule", "evenodd");
      if (C.lower) el("path", { d: C.lower, fill: C.lowerCol || shadeHex(col, 0.86), "clip-path": `url(#${bid})`, opacity: C.lowerCol ? 1 : 0.9 }, G0);
      if (o.kind === "showcar" || o.sheen) { c.sheen = el("path", { d: "M-20,-120 L10,-120 L-30,20 L-60,20 Z", fill: "#ffffff", opacity: 0, "clip-path": `url(#${bid})` }, G0); }
      if (C.rails) el("path", { d: C.rails, stroke: INK, "stroke-width": 3.4, fill: "none", "stroke-linecap": "round" }, G0);
      for (const [d, f] of C.parts || []) PP(G0, d, tone(f, col), 1.6);
      for (const [d, k, w] of C.lines || []) el("path", { d, fill: "none", stroke: tone(k, col), "stroke-width": w || 1.4, "stroke-linecap": "round" }, G0);
      PP(G0, C.body, "none", 2.6); // the outline again over the parts
      // glass (separate pieces so one can burst / fill)
      c.glassG = el("g", {}, c.bodyG);
      c.glass = C.glass.map((d) => PP(c.glassG, d, C.glassCol || "#1d2329", 1.8, { "fill-opacity": o.glass ?? C.glassAlpha ?? 0.78, stroke: C.trim ? C.trim : INK, "stroke-width": C.trim ? 2.2 : 1.8 }));
      c.glassShine = C.glass.map((d) => el("path", { d, fill: "none", stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.25 }, c.glassG));
      if (C.wheelIn) { const [wx, wy, rx, ry] = C.wheelIn; el("ellipse", { cx: wx, cy: wy, rx, ry, fill: "none", stroke: "#1a1c1f", "stroke-width": 2.4 }, c.bodyG); }
      // water filling the cabin (fill) + broken glass (burst)
      if (o.fill) { const fid = uid(o, "f"), fc = el("clipPath", { id: fid }, el("defs", {}, B)); el("path", { d: C.glass.join(" ") }, fc); c.fillG = el("g", { "clip-path": `url(#${fid})` }, c.bodyG); c.fillR = el("rect", { x: -400, y: 0, width: 800, height: 400, fill: o.fill_color || "#5e6b4c", opacity: 0.82 }, c.fillG); c.fillL = el("path", { fill: "none", stroke: "#c9d2b8", "stroke-width": 1.4, opacity: 0.8 }, c.fillG); }
      if (o.burst != null) { const bz = typeof o.burst === "object" ? o.burst : { at: o.burst }; c.burst = bz; const d = C.glass[bz.win || 0], r0 = rng(hash("bst" + (o.id || ""))); c.crack = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 1, opacity: 0 }, c.glassG); c.jag = el("path", { fill: "none", stroke: "#cfeaf2", "stroke-width": 1.4, opacity: 0 }, c.glassG); c.crumbs = Array.from({ length: 26 }, () => ({ e: el("path", { d: `M-2,-1 L1.5,-2 L2,1 L-1,2 Z`, fill: r0() < 0.4 ? "#ffffff" : "#cfeaf2", stroke: "#7fa9b6", "stroke-width": 0.4, opacity: 0 }, c.glassG), u: r0(), v: r0(), vx: (r0() - 0.5) * 120, vy: -40 - r0() * 80, sp: (r0() - 0.5) * 700 })); c.burstBox = d.match(/-?\d+(\.\d+)?/g).map(Number); }
      // mirror, lamps, spots, hazards
      if (C.mirror) c.mirror = PP(c.bodyG, C.mirror, col === "#15171a" ? "#15171a" : col, 1.6);
      c.head = (C.head || []).map((d) => PP(c.bodyG, d, "#dfe8ee", 1.4));
      c.headGlow = el("circle", { cx: C.beamAt[0] - 2, cy: C.beamAt[1], r: 26, fill: c.gr.w, opacity: 0 }, c.bodyG);
      c.tail = (C.tails || []).map((d) => PP(c.bodyG, d, "#8a1f1a", 1.2));
      c.tailGlow = el("ellipse", { cx: C.tails ? C.tails[0].match(/-?\d+(\.\d+)?/g).map(Number)[0] : -C.L / 2, cy: C.tails ? C.tails[0].match(/-?\d+(\.\d+)?/g).map(Number)[1] + 2 : -30, rx: 16, ry: 12, fill: c.gr.r, opacity: 0 }, c.bodyG);
      c.haz = (C.haz || []).map(([hx, hy]) => ({ halo: el("circle", { cx: hx, cy: hy, r: 18, fill: c.gr.a, opacity: 0 }, c.bodyG), lamp: el("circle", { cx: hx, cy: hy, r: 2.8, fill: "#b8742a", stroke: INK, "stroke-width": 0.8 }, c.bodyG) }));
      if (C.spots) c.spots = C.spots.map(([sx, sy], i) => { const g = el("g", {}, c.bodyG); el("path", { d: `M${sx},${sy} L${sx},${sy - 6}`, stroke: INK, "stroke-width": 2.6 }, g); const halo = el("circle", { cx: sx + 2, cy: sy - 12, r: 34, fill: c.gr.w, opacity: 0 }, g); el("circle", { cx: sx, cy: sy - 12, r: 6.8, fill: "#c9ced3", stroke: INK, "stroke-width": 1.6 }, g); const lens = el("circle", { cx: sx + 0.6, cy: sy - 12, r: 4.6, fill: "#f2eedb", stroke: "#6b7076", "stroke-width": 0.8 }, g); return { lens, halo }; });
      if (C.spots) { c.spotBeam = el("g", { opacity: 0 }, c.side); c.side.insertBefore(c.spotBeam, B); const [sx, sy] = C.spots[1]; el("path", { d: `M${sx},${sy - 12} L${sx + 1100},${sy - 150} L${sx + 1100},${sy + 130} Z`, fill: c.lin(sx, sx + 1100, "#fffbe8", 0.32) }, c.spotBeam); el("path", { d: `M${sx},${sy - 12} L${sx + 500},${sy - 50} L${sx + 500},${sy + 30} Z`, fill: c.lin(sx, sx + 500, "#ffffff", 0.35) }, c.spotBeam); }
      // wreck: the crumpled nose over a clipped body
      if (o.wreck != null && o.wreck !== false && C.crumple) {
        const K = C.crumple, wid = uid(o, "w"), wc = el("clipPath", { id: wid }, el("defs", {}, B)); el("rect", { x: -400, y: -300, width: 400 + K.cut, height: 400 }, wc); c.wclip = wid;
        c.wreckG = el("g", { opacity: 0 }, c.bodyG);
        PP(c.wreckG, K.panel, shadeHex(col, 0.95), 2); PP(c.wreckG, K.d, shadeHex(col, 0.9), 2.4); el("path", { d: K.lines, fill: "none", stroke: shadeHex(col, 0.55), "stroke-width": 1.4 }, c.wreckG);
        el("path", { d: K.crack, fill: "none", stroke: "#e8f2f6", "stroke-width": 1.1 }, c.wreckG);
      }
      // wheels (own rims), mud flaps
      c.wheels = C.wheels.map(([cx, r], i) => { const w = el("g", {}, c.side); el("circle", { r, fill: "#1b1b1b", stroke: INK, "stroke-width": 2.2 }, w); el("circle", { r: r * 0.86, fill: "none", stroke: "#34383c", "stroke-width": 1.2 }, w); const R = rim(w, C, r); return { w, cx, r, front: i === 0, ...R }; });
      if (C.flaps) c.flaps = C.flaps.map(([fx, fy]) => PP(c.side, `M${fx - 2.5},${fy} L${fx + 2.5},${fy} L${fx + 2.5},${fy + 14} L${fx - 2.5},${fy + 14} Z`, "#1d1f21", 1.4));
      // head-on / tail-on views
      c.front = makeFace(el("g", { opacity: 0 }, V.inner), C, col, C.fv, false, V, o.glass != null ? Math.min(0.92, o.glass + 0.15) : undefined); c.frontG = c.front.nose.parentNode;
      c.rear = makeFace(el("g", { opacity: 0 }, V.inner), C, col, C.rv, true, V, o.glass != null ? Math.min(0.92, o.glass + 0.15) : undefined); c.rearG = c.rear.nose.parentNode;
      c.frontGlare = el("g", { opacity: 0 }, c.frontG); c.front.glare.forEach(([gx, gy, sp]) => { el("circle", { cx: gx, cy: gy, r: sp ? 34 : 44, fill: c.gr.w, opacity: 0.7 }, c.frontGlare); el("circle", { cx: gx, cy: gy, r: sp ? 4 : 5, fill: "#ffffff", opacity: 0.95 }, c.frontGlare); });
      // world FX pools
      c.smoke = makePart(c.fxB, 34, "#9aa0a4"); c.mist = makePart(c.fxB, 40, "#f4f8fb"); c.dust = makePart(c.fxB, 26, "#b9b2a6");
      if (o.water != null) { c.foam = el("path", { fill: "none", stroke: "#dfe9e4", "stroke-width": 2.6, "stroke-linecap": "round", opacity: 0 }, c.fxF); c.rip = [0, 1, 2].map(() => el("ellipse", { fill: "none", stroke: "#cfdcd6", "stroke-width": 1.6, opacity: 0 }, c.fxF)); }
      if (o.wet) { el("path", { d: C.body, fill: "none", stroke: "#ffffff", "stroke-width": 2, "stroke-dasharray": "14 30", opacity: 0.45, "clip-path": `url(#${bid})`, transform: "translate(0,3)" }, G0); const r0 = rng(hash("wet" + (o.id || ""))); for (let k = 0; k < 26; k++) el("circle", { cx: f1(-C.L * 0.45 + r0() * C.L * 0.9), cy: f1(-8 - r0() * (C.fv.r - 10)), r: f1(0.8 + r0() * 1.4), fill: "#ffffff", opacity: 0.55, "clip-path": `url(#${bid})` }, G0); }
      c.spark = makePart(c.fxF, 30, "#ffe08a", true); c.spray = makePart(c.fxF, 40, "#e4f1f6"); c.drops = makePart(c.fxF, 8, "#14110c");
      return c;
    }
    function drawCar(V, o, t, k) {
      const c = V.c, C = c.C, s = k.s, f = k.f, on = k.on;
      const L0 = lift(o, t), yaw = yawAt(o, t), cy = Math.cos(yaw * D2R), sy = Math.sin(yaw * D2R);
      o._z = o.z ?? k.y + L0;
      [c.fxB, c.fxF].forEach((g) => g.setAttribute("opacity", on ? 1 : 0));
      // the side drawing narrows with the yaw; the nose / tail face grows beside it
      const xs = -(cy < 0 ? -1 : 1) * (C.W / 2) * sy;
      c.side.setAttribute("transform", `translate(${f2(xs)},0) scale(${Math.abs(cy) < 0.012 ? 0.012 : cy.toFixed(4)},1)`);
      c.side.setAttribute("opacity", Math.abs(cy) < 0.012 ? 0 : 1);
      const fo = sy > 0.012, ro = sy < -0.012;
      { const sideTop = Math.abs(cy) >= Math.abs(sy); if (c.sideTop !== sideTop) { if (sideTop) V.inner.appendChild(c.side); else { V.inner.appendChild(c.frontG); V.inner.appendChild(c.rearG); } c.sideTop = sideTop; } } // the nearer face is drawn on top
      const fa = smooth(clamp((Math.abs(sy) - 0.08) / 0.22, 0, 1));
      c.frontG.setAttribute("opacity", fo ? f2(fa) : 0); c.rearG.setAttribute("opacity", ro ? f2(fa) : 0);
      const quad = (F, fv, xn) => { const a = Math.abs(sy), h = fv.h, b = fv.b, w = fv.W / 2 - 14; F.quad.setAttribute("d", "M" + f1(xn * cy - w * a) + "," + -h + " L" + f1(F.bc - fv.wb * a) + "," + -b + " L" + f1(F.bc + fv.wb * a) + "," + -b + " L" + f1(xn * cy + w * a) + "," + -h + " Z"); };
      const sgn = xs < 0 ? -1 : 1, cabM = (fv) => { const a = Math.abs(sy), m2 = Math.min(1, 2 * Math.abs(cy)), bc = fv.xw * cy + sgn * (fv.W / 2 - fv.wb) * a * m2, tc = (fv.xwt ?? fv.xw) * cy + sgn * (fv.W / 2 - fv.wt) * a * m2, k = (tc - bc) / (fv.b - fv.r); return [`matrix(${a.toFixed(4)},0,${k.toFixed(4)},1,${f2(bc + k * fv.b)},0)`, bc]; };
      if (fo) { c.front.nose.setAttribute("transform", `translate(${f2(C.nose * cy)},0) scale(${sy.toFixed(4)},1)`); const [m, bc] = cabM(C.fv); c.front.cab.setAttribute("transform", m); c.front.bc = bc; c.frontGlare.setAttribute("transform", c.front.nose.getAttribute("transform")); }
      if (ro) { c.rear.nose.setAttribute("transform", `translate(${f2(C.tail * cy)},0) scale(${(-sy).toFixed(4)},1)`); const [m, bc] = cabM(C.rv); c.rear.cab.setAttribute("transform", m); c.rear.bc = bc; }
      if (fo) quad(c.front, C.fv, C.nose); if (ro) quad(c.rear, C.rv, C.tail);
      { const hideNear = Math.abs(cy) > 0.3; [c.front, c.rear].forEach((F, j) => { const sxScr = 1; F.tyres.forEach((e, i) => e.setAttribute("opacity", hideNear && (i === 0 ? -1 : 1) * sxScr === sgn ? 0 : 1)); }); } // the near tyre is the side drawing's wheel
      // shadow stays on the ground under a jump (counter the lift and the pitch)
      const { a: tl, pv } = vehTilt(C._M || VEH[o.kind], o, t);
      c.shadow.setAttribute("transform", `rotate(${f2(-tl)},${pv[0]},${pv[1]}) translate(0,${f2(L0 / s)})`);
      c.shadow.setAttribute("rx", f1((C.L / 2) * Math.abs(cy) + (C.W / 2) * Math.abs(sy) + 4)); c.shadow.setAttribute("opacity", f2(0.3 * clamp(1 - L0 / (90 * s), 0.15, 1)));
      // springs: compression on landings, droop in the air
      const comp = compAt(o, t, C), droop = droopAt(o, t, C);
      V.body.setAttribute("transform", `translate(0,${f2(k.vib + comp)})`);
      const v = speedAt(o, t) / s, spin = o.wheelspin && o.wheelspin.some(([a, b]) => t >= a && t < b);
      const bentOn = o.bent != null && on27(o.bent, t);
      c.wheels.forEach((W) => {
        const rot = wheelRot(o, t, W.r, s), wob = W.front && bentOn ? 7 * Math.sin(rot * D2R) : 0;
        W.w.setAttribute("transform", `translate(${W.cx},${f2(-W.r + droop)})` + (W.front && bentOn ? ` rotate(${f2(wob)}) scale(0.82,1)` : ""));
        W.sp.setAttribute("transform", `rotate(${f1(rot)})`);
        const bl = clamp((Math.abs(v) - 260) / 500, 0, 0.85) || (spin ? 0.8 : 0); W.blur.setAttribute("opacity", f2(bl)); W.sp.setAttribute("opacity", f2(1 - bl * 0.75));
      });
      if (c.flaps) c.flaps.forEach((p, i) => { const [fx, fy] = C.flaps[i]; p.setAttribute("transform", `rotate(${f1(clamp(-v * 0.02, -26, 0) + (comp - droop) * 0.8)},${fx},${fy})`); });
      // lamps
      const lit = on27(o.lights, t) || (o.lights_on ?? false), acc = accAt(o, t) * f / s, brake = acc < -120 && Math.abs(v) > 20;
      const wreckOn = o.wreck != null && o.wreck !== false && on27(o.wreck, t);
      c.head.forEach((p) => p.setAttribute("fill", lit && !wreckOn ? "#fff8dc" : "#dfe8ee"));
      c.headGlow.setAttribute("opacity", lit && !wreckOn ? 1 : 0);
      c.beam.setAttribute("opacity", lit && !wreckOn && o.beam !== false ? 1 : 0);
      c.tail.forEach((p) => p.setAttribute("fill", lit || brake ? "#ff4a36" : "#8a1f1a")); c.tailGlow.setAttribute("opacity", brake ? 1 : lit ? 0.6 : 0);
      c.frontGlare.setAttribute("opacity", lit && !wreckOn ? 1 : 0); c.front.lamps.forEach((p) => p.setAttribute("fill", lit ? "#fff8dc" : "#dfe8ee")); c.rear.lamps.forEach((p) => p.setAttribute("fill", lit || brake ? "#ff4a36" : "#8a1f1a"));
      if (c.spots) { const sp = on27(o.spots, t); c.spots.forEach((S) => { S.lens.setAttribute("fill", sp ? "#ffffff" : "#f2eedb"); S.halo.setAttribute("opacity", sp ? 1 : 0); }); c.spotBeam.setAttribute("opacity", sp && o.beam !== false ? 1 : 0); }
      { const hzOn = on27(o.hazard, t), hz = hzOn && (t * 2.2) % 1 < 0.5; c.haz.forEach((H) => { H.lamp.setAttribute("fill", hz ? "#ffcf5a" : "#b8742a"); H.halo.setAttribute("opacity", hz ? 1 : 0); }); c.front.haz.concat(c.rear.haz).forEach((e) => e.setAttribute("fill", hz ? "#ffcf5a" : "#b8742a")); }
      // generic hazard / light elements of makeVehicle stay hidden (they were cleared)
      // sheen (show cars under the hall spotlights): a soft light band gliding across the body
      if (c.sheen) { const ph = ((t * 0.12 + (hash(String(o.id || "s")) % 100) / 100) % 1); c.sheen.setAttribute("transform", `translate(${f1(lerp(-C.L * 0.8, C.L * 0.8, ph))},0)`); c.sheen.setAttribute("opacity", f2(0.22 * Math.sin(ph * Math.PI))); }
      // wreck (from t), mirror twisted off
      if (c.wreckG) { c.wreckG.setAttribute("opacity", wreckOn ? 1 : 0); c.intact.setAttribute("clip-path", wreckOn ? `url(#${c.wclip})` : "none"); }
      if (c.mirror) c.mirror.setAttribute("opacity", o.mirror === false || (typeof o.mirror === "number" && t >= o.mirror) ? 0 : 1);
      // water inside (fill: [[t, 0..1]] of the window height), level kept horizontal on screen
      if (c.fillG) { const u = clamp(keyAt(o.fill, t, 0), 0, 1), lvl = lerp(-10, Math.min(...C.glass.join(" ").match(/-?\d+(\.\d+)?/g).map(Number).filter((q, i) => i % 2)) - 2, u); c.fillR.setAttribute("y", f1(lvl)); c.fillR.setAttribute("transform", `rotate(${f2(-tl)},0,${f1(lvl)})`); c.fillL.setAttribute("d", u > 0.02 ? `M-300,${f1(lvl + Math.sin(t * 4) * 0.8)} L300,${f1(lvl - Math.sin(t * 4) * 0.8)}` : ""); c.fillL.setAttribute("transform", `rotate(${f2(-tl)},0,${f1(lvl)})`); c.fillG.setAttribute("opacity", u > 0.01 ? 1 : 0); }
      if (c.burst) {
        const a = c.burst.at, tau = t - a, i = c.burst.win || 0, gp = c.glass[i], bb = c.burstBox, xs2 = bb.filter((q, j) => !(j % 2)), ys2 = bb.filter((q, j) => j % 2), x0 = Math.min(...xs2), x1 = Math.max(...xs2), y0 = Math.min(...ys2), y1 = Math.max(...ys2);
        gp.setAttribute("fill-opacity", tau >= 0 ? 0.3 : o.glass ?? C.glassAlpha ?? 0.78); c.glassShine[i].setAttribute("opacity", tau >= 0 ? 0 : 0.25);
        c.crack.setAttribute("opacity", tau > -0.18 && tau < 0 ? 0.9 : 0);
        if (tau > -0.18) c.crack.setAttribute("d", `M${f1(x0 + 6)},${f1(y1 - 3)} L${f1((x0 + x1) / 2)},${f1((y0 + y1) / 2)} L${f1(x1 - 4)},${f1(y0 + 3)} M${f1((x0 + x1) / 2)},${f1((y0 + y1) / 2)} L${f1(x0 + 4)},${f1(y0 + 4)} M${f1((x0 + x1) / 2)},${f1((y0 + y1) / 2)} L${f1(x1 - 6)},${f1(y1 - 2)}`);
        c.jag.setAttribute("opacity", tau >= 0 ? 1 : 0); c.jag.setAttribute("d", `M${f1(x0 + 2)},${f1(y1 - 1)} L${f1(x0 + 6)},${f1(y1 - 5)} L${f1(x0 + 10)},${f1(y1 - 2)} L${f1(x0 + 15)},${f1(y1 - 6)} L${f1(x0 + 20)},${f1(y1 - 1.5)} M${f1(x1 - 3)},${f1(y0 + 2)} L${f1(x1 - 7)},${f1(y0 + 7)} L${f1(x1 - 4)},${f1(y0 + 10)}`);
        c.crumbs.forEach((q) => { if (tau < 0 || tau > 0.6) { q.e.setAttribute("opacity", 0); return; } const x = lerp(x0, x1, q.u) + q.vx * 2.4 * tau, y = lerp(y0, y1, q.v) + q.vy * 1.6 * tau + 0.5 * 1400 * tau * tau; q.e.setAttribute("opacity", f2(1 - tau / 0.6)); q.e.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(q.sp * tau)}) scale(1.6)`); });
      }
      // thrust: white cold-gas jets (+ the roar of mist and streaks in the world)
      const thr = C.nozzles && on27(o.thrust, t);
      if (c.jets) {
        c.jets.setAttribute("opacity", thr && on ? 1 : 0);
        if (thr) { const t0 = t0Of(o.thrust), ign = clamp((t - t0) / 0.15, 0, 1), back = clamp(v / 900, -1, 1);
          c.jetEls.forEach((J, i) => { const [nx, ny] = C.nozzles[i], fl = 0.85 + 0.15 * Math.sin(t * 61 + i * 2.3) + 0.08 * Math.sin(t * 97 + i), Lj = (46 + 10 * Math.sin(i * 1.7)) * fl * ign, bx = -back * Lj * 0.55;
            J.out.setAttribute("d", `M${nx - 4},${ny} L${nx + 4},${ny} L${f1(nx + bx + 10)},${f1(ny + Lj)} L${f1(nx + bx - 10)},${f1(ny + Lj)} Z`);
            J.core.setAttribute("d", `M${nx - 2},${ny} L${nx + 2},${ny} L${f1(nx + bx * 0.6 + 3)},${f1(ny + Lj * 0.6)} L${f1(nx + bx * 0.6 - 3)},${f1(ny + Lj * 0.6)} Z`);
            J.st.setAttribute("d", `M${f1(nx + bx * 0.3 - 6)},${f1(ny + Lj * 0.3)} L${f1(nx + bx * 1.2 - 9)},${f1(ny + Lj * 1.3)} M${f1(nx + bx * 0.3 + 6)},${f1(ny + Lj * 0.35)} L${f1(nx + bx * 1.2 + 8)},${f1(ny + Lj * 1.2)}`); });
        }
      }
      // world FX
      const P = (tb) => { const [x, y] = tractorAt(o, tb), ss = o.s || sc(o, y); return [x, y, ss, Math.cos(yawAt(o, tb) * D2R)]; };
      const ground = (tb) => { const [x, y] = tractorAt(o, tb); return y + lift(o, tb); };
      const wpt = (tb, wx, wy) => { const [x, y, ss, cyb] = P(tb); return [x + f * wx * ss * cyb, y + wy * ss, ss]; };
      const spinning = (tb) => o.water == null && !o.float && (o.spin || []).some((q) => tb >= q.at && tb < q.at + (q.dur || 1.2) * 0.8);
      // tyre smoke (tyre_smoke ranges, every spin, braking with locked wheels — not on a wet road: spray instead)
      runPart(c.smoke, t, 0.04, 1.6, (tb, i) => { if (on27(o.spray, tb) || !(on27(o.tyre_smoke, tb) || spinning(tb) || (o.lock && on27(o.lock, tb) && Math.abs(speedAt(o, tb)) > 40))) return null; const W = C.wheels[i % 2 ? 1 : 0]; return wpt(tb, W[0], 0); }, (e, q, u, age, r) => { const ss = q[2]; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 50 * ss + (r - 0.5) * age * 60 * ss)); e.setAttribute("cy", f1(q[1] - 8 * ss - age * 30 * ss)); e.setAttribute("r", f1((12 + 52 * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft(o.smoke_color || "#eef0f1")); e.setAttribute("opacity", f2(0.9 * Math.pow(1 - u, 0.8))); });
      // the thrusters' cold gas: white mist shot down, hitting the ground and rolling out both ways (the white roar)
      runPart(c.mist, t, 0.016, 1.1, (tb, i) => { if (!(C.nozzles && on27(o.thrust, tb))) return null; const nz = C.nozzles[i % C.nozzles.length], q = wpt(tb, nz[0], nz[1]); return [q[0], q[1], q[2], ground(tb)]; }, (e, q, u, age, r) => { const ss = q[2], drop = Math.max(0, q[3] - q[1]), d = age * 700 * ss, fall = Math.min(drop, d), spread = Math.max(0, d - drop) * 0.7; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 36 * ss + (r < 0.5 ? -1 : 1) * spread - (o.face || 1) * age * 80 * ss)); e.setAttribute("cy", f1(q[1] + fall - spread * 0.1 - (d > drop ? age * 20 * ss : 0))); e.setAttribute("r", f1((10 + 44 * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft("#f6f9fc")); e.setAttribute("opacity", f2(0.95 * Math.pow(1 - u, 0.7))); });
      // landing dust (+ a ground burst when the thrusters light)
      runPart(c.dust, t, 0.014, 1.4, (tb, i) => { for (const j of o.jump || []) { const tl2 = j.at + (j.dur || 1); if (tb >= tl2 && tb < tl2 + 0.2 && j.dust !== false) { const W = C.wheels[i % 2]; return wpt(tb, W[0], 0).concat([0, 0, j.dust]); } } const t0 = C.nozzles && t0Of(o.thrust); if (C.nozzles && o.thrust && tb >= t0 && tb < t0 + 0.3) { const q = wpt(tb, 0, 0); return [q[0], ground(tb), q[2], 0, 1]; } return null; }, (e, q, u, age, r) => { const ss = q[2], white = q[4], sx = r < 0.5 ? -1 : 1; e.setAttribute("cx", f1(q[0] + sx * (white ? 320 : 150) * ss * Math.pow(u, 0.6) + (r - 0.5) * 30 * ss)); e.setAttribute("cy", f1(q[1] - 10 * ss - age * 16 * ss)); e.setAttribute("r", f1((10 + (white ? 64 : 40) * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft(white ? "#f6f9fc" : typeof q[5] === "string" ? q[5] : o.dust || "#bdb6aa")); e.setAttribute("opacity", f2((white ? 0.95 : 0.85) * Math.pow(1 - u, 0.8))); });
      // sparks: landings (j.sparks !== false), sparks: [[t0, t1]] (a wheel / the belly on the road), wreck impact
      runPart(c.spark, t, 0.012, 0.32, (tb, i) => { let src = null; for (const j of o.jump || []) { const tl2 = j.at + (j.dur || 1); if (j.sparks !== false && tb >= tl2 && tb < tl2 + 0.14) src = C.wheels[i % 2][0]; } if (on27(o.sparks, tb)) src = C.wheels[0][0]; if (typeof o.wreck === "number" && tb >= o.wreck && tb < o.wreck + 0.12) src = C.nose * 0.9; return src == null ? null : wpt(tb, src, -2); }, (e, q, u, age, r) => { const ss = q[2], dir = -(o.face || 1), vx = dir * (300 + r * 500) * ss, vy = -(120 + ((r * 7) % 1) * 280) * ss, x = q[0] + vx * age, y = q[1] + vy * age + 0.5 * 1800 * ss * age * age; e.setAttribute("d", `M${f1(x)},${f1(y)} L${f1(x - vx * 0.03)},${f1(y - (vy + 1800 * ss * age) * 0.03)}`); e.setAttribute("stroke-width", f1(2.2 * ss)); e.setAttribute("opacity", f2(1 - u)); });
      // water spray from the tyres (spray: [[t0, t1]]): a fan of droplets thrown back and up + a soft wet mist
      runPart(c.spray, t, 0.012, 0.7, (tb, i) => { if (!on27(o.spray, tb)) return null; const W = C.wheels[i % 2]; return wpt(tb, W[0] - (o.face || 1) * W[1] * 0.6, -W[1] * 0.3).concat([speedAt(o, tb)]); }, (e, q, u, age, r) => { const ss = q[2], sp = q[3], k = clamp(Math.abs(sp) / (500 * ss) + 0.25, 0.25, 1.5), mist = r > 0.62, vx = -sp * (mist ? 0.25 : 0.45) + (r - 0.5) * 180 * ss, vy = -(120 + r * 260) * ss * k, x = q[0] + vx * age, y = Math.min(q[1] + 30 * ss, q[1] + vy * age + 0.5 * 1500 * ss * age * age); e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("r", f1(mist ? (8 + 30 * u) * ss : (1.6 + 3 * u) * ss)); e.setAttribute("fill", mist ? c.soft("#dcebf2") : "#eef7fb"); e.setAttribute("opacity", f2((mist ? 0.7 : 0.9) * (1 - u) * Math.min(1, k + 0.2))); });
      // oil drips (oil: true | [[t0, t1]]): drops from the belly to the ground
      runPart(c.drops, t, 0.45, 0.9, (tb) => { if (!o.oil || !on27(o.oil, tb)) return null; const bl = C.belly || [0, -9]; return wpt(tb, bl[0], bl[1]).concat([ground(tb)]); }, (e, q, u, age) => { const ss = q[2], y = q[1] + 0.5 * 1200 * ss * age * age, land = y >= q[3]; e.setAttribute("cx", f1(q[0])); e.setAttribute("cy", f1(land ? q[3] : y)); e.setAttribute("r", f1(land ? 3.2 * ss : 1.6 * ss)); e.setAttribute("opacity", f2(land ? 0.8 * (1 - u) : 0.95)); });
      drawSmoke(c, o, t, wpt, s);
      if (c.foam) { const [x, y] = tractorAt(o, t), Lw = ((C.L / 2) * Math.abs(cy) + (C.W / 2) * Math.abs(sy)) * s, wy = o.water, deep = y + 4 * s > wy; c.foam.setAttribute("opacity", on && deep ? 0.85 : 0); c.foam.setAttribute("d", `M${f1(x - Lw * 1.02)},${f1(wy)} Q${f1(x - Lw * 0.5)},${f1(wy - 3 * s + Math.sin(t * 5) * 1.5 * s)} ${f1(x)},${f1(wy - 1)} T${f1(x + Lw * 1.02)},${f1(wy)}`); c.rip.forEach((e, i) => { const u = ((t * 0.6 + i / 3) % 1); e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(wy + 2 * s)); e.setAttribute("rx", f1(Lw * (1.05 + u * 0.7))); e.setAttribute("ry", f1((4 + u * 10) * s)); e.setAttribute("opacity", on && deep ? f2(0.55 * (1 - u)) : 0); }); }
    }
    function drawSmoke(c, o, t, wpt) {
      if (!c.wsmoke) return;
      runPart(c.wsmoke, t, 0.1, 2.6, (tb) => (on27(o.smoke, tb) ? wpt(tb, c.C.smokeAt[0], c.C.smokeAt[1]) : null), (e, q, u, age, r) => { const ss = q[2]; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 22 * ss + age * (o.wind ?? -16) * ss)); e.setAttribute("cy", f1(q[1] - age * 52 * ss)); e.setAttribute("r", f1((9 + 38 * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft(u < 0.35 ? "#3e4144" : "#6b6f72")); e.setAttribute("opacity", f2(0.85 * Math.pow(1 - u, 0.9))); });
    }

    // ---------------------------------------------------------------- the VEH entries
    // seated poses for the low cars (root = the cabin floor: hip 10 above it, reclined 10°, legs stretched forward)
    const SIT27 = { drive: { lean: -10, bob: 36, legs: [{ ik: [38, -4], bend: "up" }, { ik: [35, -3], bend: "up" }], arms: [{ ik: [24, -38], elbow: "down" }, { ik: [22, -37], elbow: "down" }] },
      ride: { lean: -10, bob: 36, legs: [{ ik: [38, -4], bend: "up" }, { ik: [35, -3], bend: "up" }], arms: [{ ik: [14, -16], elbow: "down" }, { ik: [12, -15], elbow: "down" }] } };
    const CAR_KINDS = ["roadster", "rally", "saloon", "rocket", "showcar"];
    for (const kind of CAR_KINDS) {
      const C = kind === "showcar" ? CS.showcar_a : CS[kind];
      const M = (VEH[kind] = { L: C.L, color: C.color, wheels: [], seats: { ...C.seats }, body: "M0,0", glass: "", light: C.beamAt, exhaust: C.exhaust || [C.tail, -12], pivot: [0, -20], sinkDepth: 22, vib: kind === "rally" ? 0.8 : 0.25, e27: true,
        points: { nose: [C.nose, -20], tail: [C.tail, -20], roof: [0, -(C.fv.r)], window: [C.seats.driver[0], -(C.fv.b + 6)], wheel: [C.wheels[0][0], -C.wheels[0][1]] } });
      // the drivers sit, hands forward to the wheel (the rest sit_chair)
      M.seatPose = { driver: SIT27.drive, passenger: SIT27.ride, back: SIT27.ride, back2: SIT27.ride };
      M.rock = (o, t) => { const Cx = specOf(o); return pitchAt(o, t, Cx) * Math.cos(yawAt(o, t) * D2R); };
      M.seatDy = (o, t) => compAt(o, t, specOf(o));
      M.seatFor = (o, sk, t) => { const Cx = specOf(o), st = Cx.seats[sk] || Cx.seats.driver; if (!st) return null; const y = yawAt(o, t), cyw = Math.cos(y * D2R), syw = Math.sin(y * D2R), lat = ((Cx.seatLat || {})[sk] || 0) * Cx.W;
        // 2026-11-04: a front / back rider (riderView) sits upright — sink it so the head (+ a helmet) stays under the head-on / tail-on roof
        let dy = 0; if (Math.abs(cyw) <= 0.45 && Cx.fv && Cx.rv) { const R = syw > 0 ? Cx.fv.r : Cx.rv.r, top = st[1] - 64.5; if (top < -(R - 2)) dy = Math.min(14, -(R - 2) - top); }
        return [st[0] * cyw - lat * syw, st[1] + dy]; };
      // 2026-11-04: in a head-on / tail-on view (spins, swing-ins) the riders turn into front / back figures (hands to the wheel or
      // the lap) instead of side figures whose legs and arms poke out of the narrow body
      M.riderView = (o, sk, t) => {
        const y = yawAt(o, t), c = Math.cos(y * D2R);
        if (Math.abs(c) > 0.45) return null;
        const view = Math.sin(y * D2R) > 0 ? "front" : "back", drv = sk === "driver";
        return { view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: drv ? [{ ik: [-12, -40] }, { ik: [12, -40] }] : [{ ik: [-9, -18] }, { ik: [9, -18] }] };
      };
      M.makeTop = (V, o) => { makeCar(V, o); if (o.smoke) V.c.wsmoke = makePart(V.c.fxB, 24, "#6a6d70"); };
      M.draw = (V, o, t, k) => drawCar(V, o, t, k);
      if (kind === "showcar") M.seats = { driver: [-8, -16], passenger: [-10, -16], back: [-62, -16] };
    }
    VEH.saloon.seats = { ...CS.saloon.seats };

    // ---------------------------------------------------------------- transporter (two-deck car carrier) + box truck (generic parts)
    // transporter: 940 × 230 units (≈ 17 m), cab right, the two decks carry `cars` (colours, default 6) as plain shapes
    VEH.transporter = { L: 940, color: "#c8322a", wheels: [[400, 26], [300, 26], [-260, 26], [-326, 26], [-392, 26]], seats: { driver: [380, -96] },
      body: "M330,-34 L330,-200 L418,-200 Q436,-196 444,-172 L456,-112 Q466,-104 466,-86 L466,-34 Z", glass: "M342,-190 L414,-190 L428,-128 L342,-128 Z",
      chassis: "M-466,-40 L330,-40 L330,-28 L-466,-28 Z",
      extra: [["M330,-200 L330,-222 L398,-218 L418,-200 Z", "#a82a22"], ["M456,-160 L470,-162 L472,-130 L458,-128 Z", "#2e3134"], ["M336,-58 L372,-58 L372,-48 L336,-48 Z", "#3b3f44"], ["M462,-60 L470,-60 L470,-36 L462,-36 Z", "#2e3134"]],
      light: [460, -74], exhaust: [326, -40], pivot: [0, 0],
      make(V, o) {
        const D = el("g", {}, V.body), col = o.deck || "#cfd3d6", dk = shadeHex(col, 0.7);
        const beam = (d, w) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 3.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, D); el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, D); };
        beam("M-466,-46 L326,-46", 8); beam("M-456,-150 L250,-150 L326,-178", 7); beam("M-456,-222 L240,-222", 4);
        for (const x of [-446, -330, -214, -98, 18, 134, 240]) beam(`M${x},-46 L${x},-222`, 4.5);
        for (const x of [-388, -272, -156, -40, 76, 188]) el("path", { d: `M${x},-150 L${x + 50},-222 M${x},-46 L${x + 50},-150`, stroke: dk, "stroke-width": 2.4 }, D);
        const cars = o.cars || ["#b8322c", "#f2f3f1", "#3b5f86", "#1f2226", "#e8b21e", "#7a8a6a"];
        const slots = [[-380, -50], [-150, -50], [80, -50], [-370, -154], [-140, -154], [80, -158]];
        cars.slice(0, 6).forEach((cc, i) => { const [x, y] = slots[i], g = el("g", { transform: `translate(${x},${y}) scale(0.78)` }, D); PP(g, CS.showcar_c.body + " " + CS.showcar_c.glass.join(" "), cc, 3).setAttribute("fill-rule", "evenodd"); for (const gx of [76, -82]) { el("circle", { cx: gx, cy: -19, r: 19, fill: "#1b1b1b", stroke: INK, "stroke-width": 2.4 }, g); el("circle", { cx: gx, cy: -19, r: 11, fill: "#aeb5bb", stroke: INK, "stroke-width": 1.6 }, g); } CS.showcar_c.glass.forEach((d) => PP(g, d, "#27313b", 2, { "fill-opacity": 0.8 })); });
      } };
    // box truck: a parked 7.5 t box lorry (≈ 8 m: 450 × 200 units), plain white box, roller shutter at the back
    VEH.box_truck = { L: 450, color: "#eceeed", cab: "#eceeed", wheels: [[-130, 24], [158, 24]], seats: { driver: [168, -86], passenger: [150, -86] },
      body: "M120,-30 L120,-170 L180,-170 Q198,-168 206,-146 L216,-98 Q226,-92 226,-76 L226,-30 Z", box: "M-226,-36 L-226,-200 L114,-200 L114,-36 Z",
      glass: "M130,-160 L178,-160 L192,-112 L130,-112 Z", chassis: "M-226,-36 L120,-36 L120,-26 L-226,-26 Z",
      detail: "M-170,-196 L-170,-40 M-110,-196 L-110,-40 M-50,-196 L-50,-40 M10,-196 L10,-40 M70,-196 L70,-40 M134,-108 L196,-108 L196,-36 M134,-108 L134,-36",
      extra: [["M-226,-200 L114,-200 L114,-190 L-226,-190 Z", "shade"], ["M-226,-48 L114,-48 L114,-36 L-226,-36 Z", "shade"], ["M-232,-196 L-226,-196 L-226,-40 L-232,-40 Z", "#9aa1a7"],
        ["M-228,-190 L-228,-46 M-228,-176 L-226,-176 M-228,-160 L-226,-160 M-228,-144 L-226,-144", "none"], ["M214,-140 L224,-142 L226,-114 L216,-112 Z", "#2e3134"], ["M218,-64 L226,-64 L226,-36 L218,-36 Z", "#2e3134"],
        ["M-226,-74 L-220,-74 L-220,-60 L-226,-60 Z", "#c8322a"], ["M30,-26 L100,-26 L100,-12 L30,-12 Z", "#8c9196"]],
      light: [222, -66], exhaust: [118, -30] };

    // ---------------------------------------------------------------- OBJ far_lights: THE LAP's headlights on the far hill
    // { type: "far_lights", path: [[x, y], …] (stage px, the far circuit), at, dur, size? (lamp radius px, 2.6), gap? (px between the
    //   pair, 5), glow? (halo radius px, 16), color? ("#fff4d6"), ease? ("none"), flashes? (n, 0), flashAt? (default at + dur),
    //   flashOn? (0.22 s), flashOff? (0.3 s), out? (true: dark after the flashes / the run), trail? (true), beam? (true), z? }
    // A pair of tiny bright dots runs the polyline at constant speed with a soft glow, a faint forward beam and a light trail;
    // going up-screen (away) it shows two red tail dots instead. At the end: `flashes` bright pulses, then out.
    OBJ.far_lights = {
      make(g, o) {
        const E = { g: el("g", {}, g) };
        E.trail = el("path", { fill: "none", stroke: o.color || "#fff4d6", "stroke-linecap": "round", opacity: 0 }, E.g);
        E.beam = el("path", { fill: o.color || "#fff4d6", opacity: 0 }, E.g);
        E.halo = el("circle", { r: 1, fill: o.color || "#fff4d6", opacity: 0 }, E.g); E.halo2 = el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, E.g);
        E.l = [0, 1].map(() => el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, E.g));
        const P = o.path || [[0, 0], [100, 0]]; let acc = 0; E.cum = [0]; for (let i = 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); E.cum.push(acc); } E.len = acc || 1; E.P = P;
        return E;
      },
      draw(E, o, t, on) {
        const at = o.at ?? 0, dur = o.dur ?? 6, n = o.flashes || 0, fa = o.flashAt ?? at + dur, fOn = o.flashOn ?? 0.22, fOff = o.flashOff ?? 0.3, end = n ? fa + n * (fOn + fOff) : at + dur;
        const vis = on && t >= at && (t < end || o.out === false);
        [E.trail, E.beam, E.halo, E.halo2, ...E.l].forEach((e) => e.setAttribute("opacity", 0)); if (!vis) return;
        const posAt = (tt) => { const u = (EASE[o.ease || "none"] || EASE.none)(clamp((tt - at) / dur, 0, 1)) * E.len; let i = 1; while (i < E.cum.length - 1 && E.cum[i] < u) i++; const k = (u - E.cum[i - 1]) / (E.cum[i] - E.cum[i - 1] || 1), a = E.P[i - 1], b = E.P[i]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), b[0] - a[0], b[1] - a[1]]; };
        const [x, y, dx, dy] = posAt(t), dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, sz = o.size ?? 2.6, gap = (o.gap ?? 5) * (0.3 + 0.7 * Math.abs(uy)), away = uy < -0.35 && !o.head_only;
        let flash = 1, inFlash = false;
        if (n && t >= fa) { const k = t - fa, per = fOn + fOff, m = k % per; inFlash = k < n * per; flash = inFlash ? (m < fOn ? 2.4 : 0) : o.out === false ? 1 : 0; }
        if (flash <= 0) return;
        const flk = 0.9 + 0.1 * Math.sin(t * 23), col = away ? "#ff4a3a" : "#ffffff", gl = (o.glow ?? 16) * (inFlash ? 1.7 : 1);
        const moving = t < at + dur;
        E.halo.setAttribute("cx", f1(x)); E.halo.setAttribute("cy", f1(y)); E.halo.setAttribute("r", f1(gl * flk)); E.halo.setAttribute("opacity", f2((away ? 0.22 : 0.3) * Math.min(1.6, flash)));
        E.halo2.setAttribute("cx", f1(x)); E.halo2.setAttribute("cy", f1(y)); E.halo2.setAttribute("r", f1(gl * 0.42 * flk)); E.halo2.setAttribute("opacity", f2((away ? 0.25 : 0.5) * Math.min(1.6, flash))); E.halo2.setAttribute("fill", away ? "#ffb0a6" : "#ffffff");
        E.l.forEach((e, i) => { e.setAttribute("cx", f1(x + (i ? 1 : -1) * gap * 0.5 * (Math.abs(uy) > 0.3 ? 1 : 0.3))); e.setAttribute("cy", f1(y + (i ? 1 : -1) * gap * 0.5 * (Math.abs(uy) > 0.3 ? 0 : 0.15))); e.setAttribute("r", f2(sz * (inFlash ? 1.5 : 1))); e.setAttribute("fill", col); e.setAttribute("opacity", 1); });
        if (o.beam !== false && !away && moving) { const L = 26 * sz, w = 9 * sz; E.beam.setAttribute("d", `M${f1(x)},${f1(y)} L${f1(x + ux * L - uy * w)},${f1(y + uy * L + ux * w)} L${f1(x + ux * L + uy * w)},${f1(y + uy * L - ux * w)} Z`); E.beam.setAttribute("opacity", 0.13); }
        if (o.trail !== false && moving) { const pts = []; for (let k = 0; k <= 8; k++) { const q = posAt(t - k * 0.05); pts.push(`${f1(q[0])},${f1(q[1])}`); } E.trail.setAttribute("d", "M" + pts.join(" L")); E.trail.setAttribute("stroke-width", f1(sz * 1.3)); E.trail.setAttribute("opacity", 0.28); E.trail.setAttribute("stroke", away ? "#ff5a4a" : o.color || "#fff4d6"); }
      } };

    // ---------------------------------------------------------------- OBJ turntable: the show-car turntable (a low disc turning)
    // { type: "turntable", x, y (the disc's centre on the floor), r (px, half its width), h? (px rim height, r × 0.07), rate? (deg/s,
    //   6), color? ("#cfd3d8"), rim? ("#7d848b"), led? (true: a thin light ring), spot? (false: a soft spotlight cone from above), z? }
    // Put the car (any kind, best showcar / roadster) at x, y − h with `turn_rate: <same rate>` so it swings slowly through its views.
    OBJ.turntable = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, r = o.r || 200, ry = r * 0.17, h = o.h ?? r * 0.07;
        if (o.spot) { E.spot = el("path", { d: `M${o.x - r * 0.25},${o.y - 1400} L${o.x + r * 0.25},${o.y - 1400} L${o.x + r * 1.05},${o.y - h} L${o.x - r * 1.05},${o.y - h} Z`, fill: "#fffbe8", opacity: 0.1 }, E.g); el("ellipse", { cx: o.x, cy: o.y - h, rx: r * 1.15, ry: ry * 1.25, fill: "#fffbe8", opacity: 0.12 }, E.g); }
        el("ellipse", { cx: o.x, cy: o.y + 2, rx: r * 1.03, ry: ry * 1.05, fill: "#000", opacity: 0.25 }, E.g);
        PP(E.g, `M${o.x - r},${o.y - h} L${o.x - r},${o.y} A${r},${ry} 0 0 0 ${o.x + r},${o.y} L${o.x + r},${o.y - h} Z`, o.rim || "#7d848b", 2.4);
        E.top = el("ellipse", { cx: o.x, cy: o.y - h, rx: r, ry, fill: o.color || "#cfd3d8", stroke: INK, "stroke-width": 2.4 }, E.g);
        E.marks = Array.from({ length: 16 }, () => el("path", { fill: "none", stroke: shadeHex(o.color || "#cfd3d8", 0.8), "stroke-width": 1.4 }, E.g));
        el("ellipse", { cx: o.x, cy: o.y - h, rx: r * 0.25, ry: ry * 0.25, fill: "none", stroke: shadeHex(o.color || "#cfd3d8", 0.75), "stroke-width": 1.4 }, E.g);
        if (o.led !== false) E.led = el("path", { d: `M${o.x - r},${o.y - h * 0.4} A${r},${ry} 0 0 0 ${o.x + r},${o.y - h * 0.4}`, fill: "none", stroke: "#e8f6ff", "stroke-width": 1.8, opacity: 0.85 }, E.g);
        E.r = r; E.ry = ry; E.h = h; return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return; o._z = o.z ?? o.y - E.h - 1;
        const a0 = (o.rate ?? 6) * t * D2R;
        E.marks.forEach((m, i) => { const a = a0 + (i * Math.PI * 2) / 16, c = Math.cos(a), s = Math.sin(a); m.setAttribute("d", `M${f1(o.x + c * E.r * 0.3)},${f1(o.y - E.h + s * E.ry * 0.3)} L${f1(o.x + c * E.r * 0.95)},${f1(o.y - E.h + s * E.ry * 0.95)}`); m.setAttribute("opacity", s > -0.2 ? 0.7 : 0.35); });
        if (E.led) E.led.setAttribute("opacity", f2(0.7 + 0.15 * Math.sin(t * 2)));
      } };

    // ---------------------------------------------------------------- OBJ dashboard: the POV cockpit (front: true; keep the camera still)
    // { type: "dashboard", style: "roadster"|"saloon"|"rally", x? (left, 0), y? (bottom, 1080), w? (1920), screen?: "TEXT" | [[t, "TEXT"], …]
    //   (the big line), sub?: same (the small line), battery?: pct | [[t, pct]], wheel?: [[t, deg]] (steering), hands?: true (white
    //   gloved hands on the rim), warn?: [[t0, t1]] (the screen blinks red), lit? (true: screen on), frame? (true: A-pillars + roof),
    //   night? (true: darker trim), shake?: [[t0, t1, amp]] (px) }
    OBJ.dashboard = {
      make(g, o) {
        const W = o.w || 1920, x0 = o.x ?? 0, y0 = o.y ?? 1080, st = o.style || "roadster", E = { g: el("g", { transform: `translate(${x0},${y0})` }, g), st };
        const dash = st === "rally" ? "#2a2c2b" : "#16181b", top = st === "rally" ? "#3a3c3a" : "#24272b", gid = uid(o, "g");
        const fl = el("filter", { id: gid, x: "-30%", y: "-30%", width: "160%", height: "160%" }, el("defs", {}, E.g)); el("feGaussianBlur", { stdDeviation: 7 }, fl);
        E.in = el("g", {}, E.g);
        if (o.frame !== false) {
          PP(E.in, `M0,-1090 L${W},-1090 L${W},-1010 C${W * 0.7},-990 ${W * 0.3},-990 0,-1010 Z`, "#101113", 3);
          PP(E.in, `M-10,-1012 L${W * 0.11},-1000 L${W * 0.02},-330 L-10,-330 Z`, "#131416", 3); PP(E.in, `M${W + 10},-1012 L${W * 0.89},-1000 L${W * 0.98},-330 L${W + 10},-330 Z`, "#131416", 3);
          PP(E.in, `M${W * 0.44},-1000 L${W * 0.56},-1000 L${W * 0.56},-930 C${W * 0.56},-918 ${W * 0.44},-918 ${W * 0.44},-930 Z`, "#1d2024", 3); el("path", { d: `M${W * 0.452},-990 L${W * 0.548},-990 L${W * 0.548},-936 L${W * 0.452},-936 Z`, fill: "#3a4652", opacity: 0.8 }, E.in);
          if (st === "rally") for (const [a, b] of [[[W * 0.06, -1000], [W * 0.16, -330]], [[W * 0.94, -1000], [W * 0.84, -330]]]) { el("path", { d: `M${a[0]},${a[1]} L${b[0]},${b[1]}`, stroke: INK, "stroke-width": 34, "stroke-linecap": "round" }, E.in); el("path", { d: `M${a[0]},${a[1]} L${b[0]},${b[1]}`, stroke: "#c9ccd1", "stroke-width": 26, "stroke-linecap": "round" }, E.in); el("path", { d: `M${a[0] + 6},${a[1]} L${b[0] + 6},${b[1]}`, stroke: "#ffffff", "stroke-width": 5, opacity: 0.5 }, E.in); }
        }
        PP(E.in, `M-10,-300 C${W * 0.25},-345 ${W * 0.75},-345 ${W + 10},-300 L${W + 10},10 L-10,10 Z`, dash, 3.4);
        el("path", { d: `M-10,-300 C${W * 0.25},-345 ${W * 0.75},-345 ${W + 10},-300 L${W + 10},-272 C${W * 0.75},-316 ${W * 0.25},-316 -10,-272 Z`, fill: top }, E.in);
        el("path", { d: `M0,-200 C${W * 0.3},-228 ${W * 0.7},-228 ${W},-200`, fill: "none", stroke: "#2e3236", "stroke-width": 3 }, E.in);
        if (st === "saloon") PP(E.in, `M${W * 0.05},-262 C${W * 0.3},-290 ${W * 0.7},-290 ${W * 0.95},-262 L${W * 0.95},-246 C${W * 0.7},-274 ${W * 0.3},-274 ${W * 0.05},-246 Z`, "#3b2e24", 1.6);
        // the screen
        E.scr = el("g", {}, E.in);
        const sc2 = st === "saloon" ? { x: W * 0.6, y: -440, w: 330, h: 430, r: 0 } : st === "rally" ? { x: W * 0.64, y: -360, w: 230, h: 90, r: -2 } : { x: W * 0.64, y: -400, w: 470, h: 280, r: -4 };
        E.sc = sc2;
        const S = el("g", { transform: `translate(${sc2.x},${sc2.y}) rotate(${sc2.r})` }, E.scr);
        PP(S, `M${-sc2.w / 2 - 14},${-sc2.h / 2 - 14} L${sc2.w / 2 + 14},${-sc2.h / 2 - 14} L${sc2.w / 2 + 14},${sc2.h / 2 + 14} L${-sc2.w / 2 - 14},${sc2.h / 2 + 14} Z`, "#0a0b0c", 3);
        if (st !== "rally") el("path", { d: `M-24,${sc2.h / 2 + 14} L-40,${sc2.h / 2 + 90} L40,${sc2.h / 2 + 90} L24,${sc2.h / 2 + 14} Z`, fill: "#0e0f11", stroke: INK, "stroke-width": 2 }, S);
        E.bg = el("rect", { x: -sc2.w / 2, y: -sc2.h / 2, width: sc2.w, height: sc2.h, rx: 6, fill: "#0b1824" }, S);
        E.glowR = el("rect", { x: -sc2.w / 2 - 10, y: -sc2.h / 2 - 10, width: sc2.w + 20, height: sc2.h + 20, rx: 12, fill: "#5fc8ff", opacity: 0.18, filter: `url(#${gid})` }, S); S.insertBefore(E.glowR, S.firstChild);
        const fs1 = st === "saloon" ? 50 : st === "rally" ? 34 : 62, fs2 = st === "rally" ? 20 : 30; E.fs1 = fs1; E.fs2 = fs2;
        E.t1g = { setAttribute() {}, set textContent(v) {} }; // the glow is a <use> of E.t1 (added after it): one text block for the checker
        E.t1 = el("text", { id: E.t1id = uid(o, "t1"), x: 0, y: st === "saloon" ? -80 : -sc2.h * 0.12, "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-weight": 700, "font-size": fs1, fill: "#effcff" }, S);
        { const u = el("use", { href: "#" + E.t1id, opacity: 0.9, filter: `url(#${gid})`, style: "fill:#7fe0ff" }, S); S.insertBefore(u, E.t1); E.t1u = u; }
        E.t2 = el("text", { x: 0, y: st === "saloon" ? -20 : sc2.h * 0.1, "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-weight": 500, "font-size": fs2, fill: "#9fd8ee" }, S);
        const by = st === "saloon" ? 70 : sc2.h * 0.3, bw = sc2.w * 0.62, bh = st === "rally" ? 12 : 26;
        E.bat = { g: el("g", {}, S), w: bw }; el("rect", { x: -bw / 2, y: by - bh / 2, width: bw, height: bh, rx: 4, fill: "none", stroke: "#9fd8ee", "stroke-width": 2.4 }, E.bat.g); el("rect", { x: bw / 2 + 2, y: by - bh / 4, width: 6, height: bh / 2, fill: "#9fd8ee" }, E.bat.g);
        E.bat.fill = el("rect", { x: -bw / 2 + 4, y: by - bh / 2 + 4, width: 1, height: bh - 8, rx: 2, fill: "#4fe08a" }, E.bat.g);
        E.bat.txt = el("text", { x: 0, y: by + bh / 2 + (st === "rally" ? 18 : 40), "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-weight": 700, "font-size": st === "rally" ? 18 : 32, fill: "#d8f6ff" }, E.bat.g);
        if (st === "saloon") { // instrument strip behind the wheel
          PP(E.in, `M${W * 0.27},-366 L${W * 0.39},-366 L${W * 0.395},-292 L${W * 0.265},-292 Z`, "#0a0b0c", 3); el("rect", { x: W * 0.274, y: -360, width: W * 0.112, height: 62, rx: 4, fill: "#0b1824" }, E.in);
          E.inst = el("text", { x: W * 0.33, y: -316, "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-weight": 700, "font-size": 34, fill: "#d8f6ff" }, E.in);
        }
        if (st === "rally") { // three round gauges in a binnacle + toggle switches
          PP(E.in, `M${W * 0.18},-330 C${W * 0.18},-430 ${W * 0.48},-430 ${W * 0.48},-330 Z`, "#1d1f1e", 3);
          E.needles = [];
          [[W * 0.24, -352, 44], [W * 0.33, -362, 56], [W * 0.42, -352, 44]].forEach(([gx, gy, gr]) => { el("circle", { cx: gx, cy: gy, r: gr, fill: "#0d0e0d", stroke: "#8e959b", "stroke-width": 4 }, E.in); for (let k = 0; k <= 8; k++) { const a = (-210 + k * 30) * D2R; el("path", { d: `M${f1(gx + Math.cos(a) * gr * 0.78)},${f1(gy + Math.sin(a) * gr * 0.78)} L${f1(gx + Math.cos(a) * gr * 0.92)},${f1(gy + Math.sin(a) * gr * 0.92)}`, stroke: "#e8e6df", "stroke-width": 2.4 }, E.in); } E.needles.push({ e: el("path", { stroke: "#ff6a3a", "stroke-width": 3.4, "stroke-linecap": "round" }, E.in), gx, gy, gr }); });
          for (let k = 0; k < 5; k++) { const sx = W * 0.56 + k * 30; el("rect", { x: sx - 9, y: -262, width: 18, height: 26, rx: 3, fill: "#0d0e0d", stroke: "#8e959b", "stroke-width": 2 }, E.in); el("path", { d: `M${sx},-249 L${sx + 4},-266`, stroke: "#d8d3c4", "stroke-width": 4, "stroke-linecap": "round" }, E.in); }
        }
        // steering wheel
        const wx = W * 0.33, wy = st === "rally" ? -140 : -120, wr = st === "rally" ? 250 : 290;
        E.wheel = el("g", {}, E.in); E.wc = [wx, wy];
        el("circle", { cx: 0, cy: 0, r: wr, fill: "none", stroke: INK, "stroke-width": 58 }, E.wheel);
        el("circle", { cx: 0, cy: 0, r: wr, fill: "none", stroke: st === "rally" ? "#2b2622" : "#1c1d1f", "stroke-width": 48 }, E.wheel);
        el("path", { d: `M${-wr * 0.72},${-wr * 0.66} A${wr},${wr} 0 0 1 ${wr * 0.72},${-wr * 0.66}`, fill: "none", stroke: "#4a4d52", "stroke-width": 6, opacity: 0.8, transform: "translate(0,-14)" }, E.wheel);
        for (const a of st === "rally" ? [180, 0, 90] : [190, -10, 90]) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); el("path", { d: `M${f1(c * 60)},${f1(s * 60)} L${f1(c * (wr - 20))},${f1(s * (wr - 20))}`, stroke: INK, "stroke-width": 46, "stroke-linecap": "round" }, E.wheel); el("path", { d: `M${f1(c * 60)},${f1(s * 60)} L${f1(c * (wr - 20))},${f1(s * (wr - 20))}`, stroke: st === "rally" ? "#8e959b" : "#2b2d31", "stroke-width": 36, "stroke-linecap": "round" }, E.wheel); }
        el("circle", { cx: 0, cy: 0, r: 82, fill: st === "rally" ? "#1d1f1e" : "#222428", stroke: INK, "stroke-width": 4 }, E.wheel);
        if (st !== "rally") el("circle", { cx: 0, cy: 0, r: 46, fill: "#2d3035", stroke: "#3a3e43", "stroke-width": 3 }, E.wheel);
        if (o.hands) { E.hands = [-1, 1].map((sx) => { const sl = PP(E.in, "M0,0", "#f3f2ee", 3.4), g2 = el("g", {}, E.in); PP(g2, "M-38,-18 C-42,14 -26,40 0,40 C26,40 42,14 38,-18 C26,-38 -26,-38 -38,-18 Z", "#ffffff", 3.4); el("path", { d: "M-22,-30 L-22,-4 M-6,-34 L-6,-6 M10,-33 L10,-6", stroke: "#c9c7c0", "stroke-width": 2.6, fill: "none" }, g2); PP(g2, `M${sx * 30},-6 C${sx * 44},-2 ${sx * 46},12 ${sx * 34},18 C${sx * 28},12 ${sx * 26},4 ${sx * 30},-6 Z`, "#ffffff", 2.6); return { sx, sl, g: g2, a0: (sx < 0 ? 200 : -20) * D2R }; }); E.wr = wr; }
        return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const txt = (k) => (typeof k === "string" ? k : Array.isArray(k) ? (k.filter((q) => t >= q[0]).pop() || [0, ""])[1] : "");
        const lit = o.lit !== false && (o.lit === true || o.lit === undefined || on27(o.lit, t)), warn = on27(o.warn, t) && (t * 2.6) % 1 < 0.55;
        const s1 = txt(o.screen), s2 = txt(o.sub);
        E.t1.textContent = lit ? s1 : ""; E.t1g.textContent = lit ? s1 : ""; E.t2.textContent = lit ? s2 : "";
        { const fit = (e, txt2, f0) => e.setAttribute("font-size", f1(Math.min(f0, (E.sc.w * 0.9) / (Math.max(1, txt2.length) * 0.62)))); fit(E.t1, s1, E.fs1); fit(E.t1g, s1, E.fs1); fit(E.t2, s2, E.fs2); } // monospace: the line always fits the screen
        E.scr.setAttribute("opacity", E.st === "rally" && !s1 && !s2 && o.battery == null ? 0 : 1);
        E.bg.setAttribute("fill", !lit ? "#060708" : warn ? "#4a0f0c" : "#0b1824"); E.glowR.setAttribute("opacity", lit ? (warn ? 0.35 : 0.18) : 0); E.glowR.setAttribute("fill", warn ? "#ff4a3a" : "#5fc8ff");
        E.t1.setAttribute("fill", warn ? "#ffe2dc" : "#effcff"); E.t1g.setAttribute("fill", warn ? "#ff6a50" : "#7fe0ff");
        const pct = o.battery == null ? null : clamp(keyAt(o.battery, t, 0), 0, 100);
        E.bat.g.setAttribute("opacity", lit && pct != null ? 1 : 0);
        if (pct != null) { E.bat.fill.setAttribute("width", f1(Math.max(1, (E.bat.w - 8) * pct / 100))); E.bat.fill.setAttribute("fill", pct > 40 ? "#4fe08a" : pct > 15 ? "#f2b83a" : "#ff5a3a"); E.bat.txt.textContent = Math.round(pct) + "%"; if (E.inst) E.inst.textContent = lit ? Math.round(pct) + "%" : ""; }
        if (E.needles) E.needles.forEach((N, i) => { const v = o.needles ? keyAt(o.needles[i] || 0, t, 0) : [0.2, 0.35, 0.5][i] + 0.02 * Math.sin(t * 9 + i), a = (-210 + 240 * clamp(v, 0, 1)) * D2R; N.e.setAttribute("d", `M${f1(N.gx)},${f1(N.gy)} L${f1(N.gx + Math.cos(a) * N.gr * 0.8)},${f1(N.gy + Math.sin(a) * N.gr * 0.8)}`); });
        const sh = (o.shake || []).find((q) => t >= q[0] && t < q[1]), amp = sh ? sh[2] ?? 6 : 0;
        E.in.setAttribute("transform", amp ? `translate(${f1(Math.sin(t * 71) * amp)},${f1(Math.cos(t * 53) * amp * 0.7)})` : "");
        const wd = keyAt(o.wheel, t, 0); E.wheel.setAttribute("transform", `translate(${E.wc[0]},${E.wc[1]}) rotate(${f1(wd)})`);
        if (E.hands) E.hands.forEach((Hh) => { const a = Hh.a0 + wd * D2R, hx = E.wc[0] + Math.cos(a) * E.wr, hy = E.wc[1] + Math.sin(a) * E.wr, bx = E.wc[0] + Hh.sx * 430, by = 60, nx = -(hy - by), ny = hx - bx, nl = Math.hypot(nx, ny) || 1, w0 = 34, w1 = 62;
          Hh.g.setAttribute("transform", `translate(${f1(hx)},${f1(hy)}) rotate(${f1(wd * 0.6)})`);
          Hh.sl.setAttribute("d", `M${f1(hx + (nx / nl) * w0)},${f1(hy + 24 + (ny / nl) * w0)} L${f1(bx + (nx / nl) * w1)},${f1(by + (ny / nl) * w1)} L${f1(bx - (nx / nl) * w1)},${f1(by - (ny / nl) * w1)} L${f1(hx - (nx / nl) * w0)},${f1(hy + 24 - (ny / nl) * w0)} Z`); });
      } };

    // ── H2-E027 v03 rally cars ── (rally driver × zombie, 2026-11-06). Guide: guide/cars.md "H2-E027 v03 rally cars". Additive:
    // three new VEH kinds drawn by this block's makeCar / drawCar (every key of the four cars works on them) + keys only they read.
    //   rally_red   — the red car: a LOW modern rally hatch (roof scoop, rear wing, box arches, mud flaps, gold calipers)
    //   rally_white — the white car: the old boxy rally hatch in white, FOUR round spotlights on the bonnet (`spots` blazes them)
    //   pickup_old  — the keeper's old sage-green pickup: cab + open bed + dented tailgate; seats driver, passenger, bed, bed2
    // New keys (these kinds): flat (tyres burst → on the rims), star (a bullet star in the glass), bonnet (raised), steam, limp
    // (gearbox gone: the car lurches), dead (lamps flicker out). `run` exhaust puffs come back (the cars block clears them).
    {
      const flare = (x) => `M${x + 26},-9 L${x + 26},-22 C${x + 26},-38 ${x + 15},-43 ${x},-43 C${x - 15},-43 ${x - 26},-38 ${x - 26},-22 L${x - 26},-9 L${x - 21},-9 L${x - 21},-18 A21,21 0 0 1 ${x + 21},-18 L${x + 21},-9 Z`;
      CS.rally_red = {
        L: 220, W: 100, nose: 110, tail: -108, color: "#c42a22", wheels: [[68, 18], [-68, 18]], arch: 21, rim: "star", rimCol: "#e9e9e6", spokeCol: "#f6f6f4", caliper: "#d9a21e", susp: 1.5, rideY: 0,
        body: `M104,-9 ${A(68, 21, -18, -9)} ${A(-68, 21, -18, -9)} L-102,-9 C-106,-9 -108,-12 -108,-17 L-108,-42 C-108,-47 -106,-50 -102,-52 L-82,-66 C-79,-68 -76,-69 -72,-69 L4,-69.5 C9,-69.5 12,-68.5 15,-66 L42,-47 L96,-40.5 C103,-39.5 108,-37 108,-31 L108,-16 C108,-12 106.5,-9 104,-9 Z`,
        glass: ["M39,-48 L15.5,-65.2 L-20,-65.2 L-20,-48.5 Z", "M-26,-65.2 L-73,-65.2 C-76,-65.2 -78,-64 -80,-62.5 L-92,-53 L-26,-49 Z"],
        lower: "M-140,-30 L140,-29 L140,10 L-140,10 Z",
        parts: [[flare(68), "shade"], [flare(-68), "shade"], ["M42,-14 L-42,-14 L-42,-9 L42,-9 Z", "#26292c"],
          ["M108,-22 L108,-16 C108,-12 106.5,-9 104,-9 L94,-9 L94,-22 Z", "#26292c"], ["M111,-9 L94,-9 L94,-6.5 L112,-6.5 Z", "#1d1f21"],
          ["M-108,-24 L-108,-17 C-108,-12 -106,-9 -102,-9 L-94,-9 L-94,-24 Z", "#26292c"],
          ["M-14,-69.5 L-11,-76.5 L7,-76.5 C9.5,-76.5 11,-75 11,-72.5 L11,-69.2 Z", null], ["M6,-75.4 L10,-74.6 L10,-70.4 L6,-70.4 Z", "dark"],
          ["M-99,-55 L-96,-55 L-96,-71 L-99,-71 Z", "dark"], ["M-117,-75 L-86,-76.5 L-85,-71.5 L-116,-70 Z", "dark"], ["M62,-44.6 L80,-43 L80,-40.8 L62,-42.4 Z", "dark"]],
        lines: [["M42,-46 L44,-15", "shade", 1.4], ["M-23,-48.5 L-23,-15", "shade", 1.4], ["M-104,-47 L41,-48", "lite", 1.4], ["M-90,-27 L92,-26", "shade", 1.2]],
        mirror: "M40,-48.5 L44,-54 L53,-54.5 C56,-54.5 56,-50 53,-49.5 Z",
        head: ["M95,-39.4 L106,-37.2 L107.4,-31.6 L96.4,-33.6 Z"], beamAt: [106, -34.5], tails: ["M-108,-47 L-104.5,-50 L-104.5,-40 L-108,-39.5 Z"], haz: [[99, -28], [-106, -31]],
        flaps: [[44, -15], [-92, -15]], exhaust: [-110, -13], smokeAt: [62, -12], belly: [-6, -10], steamAt: [84, -40],
        seats: { driver: [-4, -9.5], passenger: [-6, -9.5] }, seatLat: { driver: 0.22, passenger: -0.22 },
        crumple: { cut: 92, d: "M92,-41 L98,-44 L102,-38 L108,-39 L105,-31 L109,-24 L104,-17 L108,-10 L102,-9 L92,-9 Z", lines: "M94,-37 L102,-33 L96,-27 L103,-22", panel: "M56,-46 L88,-55 L94,-47 L64,-43 Z", crack: "M34,-54 L24,-59 L18,-64 M24,-59 L14,-57 L4,-61" },
        bonnet: { hinge: [42, -47], tip: [104, -39.5], bay: "M44,-46 L102,-39.5 L103,-33 L46,-40 Z" },
        fv: { W: 100, h: 37, b: 47, r: 69, wb: 40, wt: 31, xw: 40, xwt: 15, lamp: "slim", intake: true },
        rv: { W: 100, h: 44, b: 50, r: 68, wb: 38, wt: 31, xw: -100, xwt: -80, tail: "pair" }, rwing: true };
      CS.rally_white = { ...CS.rally, color: "#efede6", spots: [[58, -51], [71, -50], [84, -49], [97, -47.8]], fv: { ...CS.rally.fv, spots: false }, fv4: true, steamAt: [80, -46],
        bonnet: { hinge: [48, -52], tip: [99, -47], bay: "M50,-51 L98,-46 L100,-40 L52,-44 Z" } };
      CS.pickup_old = {
        L: 292, W: 112, nose: 146, tail: -147, color: "#8fa58a", wheels: [[92, 21], [-90, 21]], arch: 25, rim: "star", rimCol: "#d4d7d2", spokeCol: "#eef0ec", caliper: "#3b3f44", susp: 1.6, rideY: 0,
        body: `M140,-14 ${A(92, 25, -21, -14)} ${A(-90, 25, -21, -14)} L-140,-14 C-144,-14 -145.5,-17 -145.5,-21 L-145.5,-58 C-145.5,-60.5 -144,-61.5 -142,-61.5 L-40,-61.5 L-40,-64 L-36,-92 C-35.5,-95 -33,-96.5 -30,-96.5 L18,-96.5 C22,-96.5 24,-95 26,-92 L44,-64 L134,-61 C140,-61 143.5,-58 143.5,-54 L143.5,-22 C143.5,-17 142,-14 140,-14 Z`,
        glass: ["M38,-66.5 L22.5,-92 L-12,-92 L-12,-66.5 Z", "M-17,-66.5 L-17,-92 L-30,-92 C-31.5,-92 -32.3,-91 -32.6,-89.5 L-35.6,-66.5 Z"],
        lower: "M-170,-40 L170,-40 L170,10 L-170,10 Z",
        parts: [["M147,-31 L147,-17 C147,-14.5 145.5,-13 143,-13 L132,-13 L132,-31 Z", "#a9aeb2"], ["M-148,-30 L-148,-16 L-134,-16 L-134,-30 Z", "#a9aeb2"],
          ["M-40,-61.5 L-36.5,-61.5 L-36.5,-16 L-40,-16 Z", "dark"], ["M-145.5,-61.5 L-40,-61.5 L-40,-58 L-145.5,-58 Z", "shade"],
          ["M-6,-60 L4,-60 L4,-57.8 L-6,-57.8 Z", "#a9aeb2"], ["M141,-58 L143.5,-58 L143.5,-34 L141,-34 Z", "#a9aeb2"], ["M-62,-49 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 Z", "shade"]],
        lines: [["M44,-62 L46,-16", "shade", 1.4], ["M-15,-64 L-15,-16", "shade", 1.4], ["M-140,-60 L-140,-18", "shade", 1.4], ["M48,-62 L134,-59.5", "lite", 1.6],
          ["M-145.5,-54 C-142.4,-51 -142.4,-46 -145.5,-43", "shade", 1.2], ["M24,-66 L30,-76", "#6e7f6a", 1.2]],
        mirror: "M40,-68 L45,-73 L45,-82 L55,-82 L55,-71 L47,-71 Z",
        head: ["M139,-57 L143.5,-57 L143.5,-46 L139,-46 Z"], beamAt: [143, -51], tails: ["M-145.5,-57 L-142.5,-57 L-142.5,-44 L-145.5,-44 Z"], haz: [[140, -40], [-144, -40]],
        exhaust: [-148, -12], smokeAt: [100, -14], belly: [0, -14], steamAt: [120, -60],
        seats: { driver: [4, -27], passenger: [2, -27], bed: [-84, -44], bed2: [-118, -44] }, seatLat: { driver: 0.22, passenger: -0.22, bed: 0.2, bed2: -0.2 },
        crumple: { cut: 120, d: "M120,-60 L128,-64 L134,-57 L144,-58 L140,-48 L145,-38 L139,-29 L144,-20 L138,-14 L120,-14 Z", lines: "M124,-54 L134,-49 L127,-42 L136,-36", panel: "M80,-62 L116,-72 L124,-63 L90,-58 Z", crack: "M30,-74 L20,-80 L14,-86 M20,-80 L8,-78 L0,-82" },
        bonnet: { hinge: [44, -63], tip: [140, -60.5], bay: "M46,-62 L140,-59.5 L141,-52 L48,-56 Z" },
        fv: { W: 112, h: 58, b: 66, r: 96, wb: 46, wt: 40, xw: 42, xwt: 24, lamp: "rect", intake: true },
        rv: { W: 112, h: 61, b: 66, r: 96, wb: 40, wt: 38, xw: -36, xwt: -33, tail: "pair" }, dent: true };

      // ---- motion extras (pure functions of t)
      const flatOf = (o) => (o.flat == null || o.flat === false ? null : typeof o.flat === "object" ? { at: o.flat.at ?? 0, w: o.flat.wheels || "front" } : { at: o.flat === true ? -1e9 : o.flat, w: "front" });
      const flatIdx = (F) => (F.w === "both" ? [0, 1] : F.w === "rear" ? [1] : [0]);
      const FLAT_K = 0.26; // the tyre's share of the wheel radius: the rim drops by r × 0.26 onto the road
      function flatGeo(o, t, C) { // → { a (deg about the other axle, + nose down), dy (units down), rx (pivot x) } or null
        const F = flatOf(o); if (!F || t < F.at) return null;
        const [[xf, rf], [xr, rr]] = C.wheels, df = rf * FLAT_K, dr = rr * FLAT_K, wb = xf - xr, u = clamp((t - F.at) / 0.12, 0, 1);
        if (F.w === "both") return { a: 0, dy: ((df + dr) / 2) * u, rx: 0, ry: 0 };
        if (F.w === "rear") return { a: -(Math.atan(dr / wb) / D2R) * u, dy: 0, rx: xf, ry: -rf };
        return { a: (Math.atan(df / wb) / D2R) * u, dy: 0, rx: xr, ry: -rr };
      }
      function limpAt(o, t) { // gearbox gone: lurch after lurch (pitch deg, − nose up; judder units)
        if (!o.limp) return [0, 0];
        for (const r of o.limp) { const a = r[0], b = r[1] ?? 1e9; if (t < a || t >= b) continue;
          const per = r[2] || 0.62, u = t - a, n = Math.floor(u / per), k = u - n * per, amp = 0.75 + 0.5 * ((hash("lmp" + n + (o.id || "")) % 100) / 100), e = Math.min(1, u / 0.3, (b - t) / 0.3);
          const p = Math.exp(-k * 7) * Math.sin(Math.min(k, 0.5) * 2 * Math.PI * 1.6);
          return [-2.4 * amp * p * e, 1.6 * amp * Math.abs(p) * e + 0.5 * Math.sin(t * 47) * e]; }
        return [0, 0];
      }
      const deadK = (o, t) => { if (o.dead == null) return 1; const u = t - o.dead; if (u < 0) return 1; if (u >= 0.55) return 0; return Math.sin(u * 63) > -0.2 + u * 1.6 ? 1 - u * 0.9 : 0; };
      const fx27 = (o, t) => { const C = specOf(o), F = flatGeo(o, t, C), L = limpAt(o, t); return { C, F, L }; };

      // ---- make: the extras each car needs (only what its options ask for — nothing is added otherwise but the exhaust restore)
      function make27(V, o) {
        const c = V.c, C = c.C, col = c.col;
        V.puffs.forEach((p) => V.inner.insertBefore(p, c.side)); // the generic exhaust puffs (makeCar removed them for every kind but rally)
        if (C.fv4) { // four round spotlights on the bonnet, head-on (over the windscreen layer)
          c.f4g = el("g", {}, c.frontG); const h = C.fv.h;
          c.f4 = [-33, -11, 11, 33].map((x) => { el("rect", { x: x - 7.5, y: -h - 14, width: 15, height: 13, rx: 3.5, fill: "#26292c", stroke: INK, "stroke-width": 1.6 }, c.f4g); const halo = el("circle", { cx: x, cy: -h - 7.5, r: 30, fill: c.gr.w, opacity: 0 }, c.f4g); const lens = el("circle", { cx: x, cy: -h - 7.5, r: 5.4, fill: "#f2eedb", stroke: INK, "stroke-width": 1.2 }, c.f4g); return { lens, halo }; });
          c.frontG.appendChild(c.frontGlare);
        }
        if (C.rwing) { // the rear wing, tail-on: a dark plane over the hatch on two posts
          c.rwg = el("g", {}, c.rearG); const r = C.rv.r;
          for (const sx of [-1, 1]) PP(c.rwg, `M${sx * 18 - 2},${-r + 14} L${sx * 18 + 2},${-r + 14} L${sx * 18 + 2},${-r - 4} L${sx * 18 - 2},${-r - 4} Z`, "#1c1f23", 1.4);
          PP(c.rwg, `M-49,${-r - 9} L49,${-r - 9} L49,${-r - 3} L-49,${-r - 3} Z`, "#1c1f23", 1.8);
        }
        if (C.dent) { // the dented tailgate, tail-on: a pushed-in hollow with crease lines, + the tailgate handle
          const N = c.rear.nose, h = C.rv.h;
          const Y = (k) => f1(-h * k);
          el("path", { d: `M-31,${Y(0.6)} L-22,${Y(0.7)} L-10,${Y(0.66)} L-2,${Y(0.72)} L9,${Y(0.62)} L6,${Y(0.52)} L12,${Y(0.44)} L-1,${Y(0.4)} L-12,${Y(0.45)} L-24,${Y(0.41)} L-27,${Y(0.5)} Z`, fill: shadeHex(col, 0.84), stroke: "none" }, N);
          el("path", { d: `M-28,${Y(0.58)} L-15,${Y(0.53)} L-4,${Y(0.6)} L6,${Y(0.55)} M-15,${Y(0.53)} L-11,${Y(0.45)} M-4,${Y(0.6)} L-2,${Y(0.69)}`, fill: "none", stroke: shadeHex(col, 0.55), "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, N);
          el("path", { d: `M-26,${Y(0.62)} L-14,${Y(0.57)} L-5,${Y(0.64)}`, fill: "none", stroke: liteHex(col, 0.45), "stroke-width": 1, "stroke-linecap": "round" }, N);
          PP(N, `M-9,${-h + 6} L9,${-h + 6} L9,${-h + 10} L-9,${-h + 10} Z`, "#3a3e42", 1.2);
        }
        if (o.bonnet && C.bonnet) {
          const B = C.bonnet;
          c.bay = PP(c.bodyG, B.bay, "#1c1f23", 1.4, { opacity: 0 });
          c.bayIn = el("path", { d: B.bay, fill: "none", stroke: "#5a6066", "stroke-width": 1.2, "stroke-dasharray": "4 3", opacity: 0 }, c.bodyG);
          c.lidI = el("path", { fill: "none", stroke: INK, "stroke-width": 7.4, "stroke-linecap": "round", opacity: 0 }, c.bodyG);
          c.lidC = el("path", { fill: "none", stroke: col, "stroke-width": 4.6, "stroke-linecap": "round", opacity: 0 }, c.bodyG);
          if (c.spots) c.spotGs = c.spots.map((S) => S.lens.parentNode);
        }
        if (o.star != null) { // bullet stars in the glass
          const list = (Array.isArray(o.star) ? o.star : [o.star]).map((q) => (typeof q === "object" ? q : { at: q }));
          c.stars = list.map((q, k) => {
            const d = C.glass[q.win || 0], nums = d.match(/-?\d+(\.\d+)?/g).map(Number), xs = nums.filter((v, i) => !(i % 2)), ys = nums.filter((v, i) => i % 2);
            const x = q.x ?? (Math.min(...xs) * 0.35 + Math.max(...xs) * 0.65), y = q.y ?? (Math.min(...ys) * 0.6 + Math.max(...ys) * 0.4), r0 = rng(hash("star" + k + (o.id || "")));
            const g = el("g", { opacity: 0 }, c.glassG); let rays = "";
            for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI + r0() * 0.5, L = 4 + r0() * 6, m = 0.45 + r0() * 0.2; rays += `M${f1(x)},${f1(y)} L${f1(x + Math.cos(a) * L * m)},${f1(y + Math.sin(a) * L * m + 0.4)} L${f1(x + Math.cos(a) * L)},${f1(y + Math.sin(a) * L)} `; }
            el("path", { d: rays, fill: "none", stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.95 }, g);
            el("circle", { cx: x, cy: y, r: 3.2, fill: "none", stroke: "#e8f2f6", "stroke-width": 0.7, opacity: 0.8 }, g);
            el("circle", { cx: x, cy: y, r: 1.3, fill: "#1a1c1f", stroke: "#ffffff", "stroke-width": 0.6 }, g);
            const fl = el("circle", { cx: x, cy: y, r: 9, fill: c.gr.w, opacity: 0 }, c.glassG);
            return { g, fl, at: q.at ?? 0 };
          });
        }
        if (flatOf(o)) { // the burst tyres: rags of rubber round the rim (turn with it), the pop
          const F = flatOf(o);
          c.flat = flatIdx(F).map((i) => { const W = c.wheels[i], r = W.r, rg = el("g", { opacity: 0 }, W.sp); let d = ""; for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.3, a2 = a + 0.32; d += `M${f1(Math.cos(a) * r * 0.7)},${f1(Math.sin(a) * r * 0.7)} L${f1(Math.cos(a2) * r * 0.98)},${f1(Math.sin(a2) * r * 0.98)} `; }
            el("path", { d, fill: "none", stroke: INK, "stroke-width": 4.6, "stroke-linecap": "round" }, rg); el("path", { d, fill: "none", stroke: "#2b2b2b", "stroke-width": 2.6, "stroke-linecap": "round" }, rg);
            const pop = el("g", { opacity: 0 }, c.side); el("circle", { cx: W.cx, cy: -r * 0.5, r: r * 1.1, fill: "#d9d6cf", opacity: 0.55 }, pop);
            const bits = Array.from({ length: 9 }, (_, k) => el("path", { d: "M-2.4,-1 L2.6,-1.6 L2,1.4 L-2,1.2 Z", fill: "#1b1b1b", stroke: INK, "stroke-width": 0.5 }, pop));
            return { i, W, r, rg, pop, puff: pop.firstChild, bits, tyre: W.w.children ? W.w.children[0] : W.w.firstChild, ring: W.w.children ? W.w.children[1] : null };
          });
        }
        if (o.steam) c.steam = makePart(c.fxF, 30, "#eef2f4");
        if (o.limp) c.limpP = makePart(c.fxB, 10, "#4e5154");
      }

      // ---- draw: after drawCar
      function draw27(V, o, t, k) {
        const c = V.c, C = c.C, s = k.s, f = k.f, on = k.on, D = deadK(o, t);
        const { F, L } = fx27(o, t), comp = compAt(o, t, C);
        // body: limp judder + the drop onto a flat tyre (rotation about the sound axle)
        if (F || L[1]) V.body.setAttribute("transform", `translate(0,${f2(k.vib + comp + L[1] + (F ? F.dy : 0))})` + (F && F.a ? ` rotate(${f2(F.a)},${F.rx},${F.ry})` : ""));
        if (c.flat) { const Fo = flatOf(o), live = t >= Fo.at, tau = t - Fo.at, droop = droopAt(o, t, C);
          c.flat.forEach((Q) => {
            if (live) { Q.W.w.setAttribute("transform", `translate(${Q.W.cx},${f2(-Q.r * (1 - FLAT_K) + droop)})`); }
            if (Q.tyre) Q.tyre.setAttribute("r", f2(live ? Q.r * 0.75 : Q.r)); if (Q.ring) Q.ring.setAttribute("opacity", live ? 0 : 1);
            Q.rg.setAttribute("opacity", live ? 1 : 0);
            const pk = tau >= 0 && tau < 0.6; Q.pop.setAttribute("opacity", pk ? 1 : 0);
            if (pk) { Q.puff.setAttribute("opacity", f2(0.45 * (1 - tau / 0.6))); Q.puff.setAttribute("r", f1(Q.r * (0.5 + tau * 2))); Q.bits.forEach((b, j) => { const a = -0.3 - (j / 9) * 2.6, v = 140 + (j % 3) * 60, x = Q.W.cx + Math.cos(a) * v * tau, y = -Q.r * 0.4 + Math.sin(a) * v * tau + 0.5 * 600 * tau * tau; b.setAttribute("transform", `translate(${f1(x)},${f1(Math.min(0, y))}) rotate(${f1(j * 70 + tau * 900)})`); b.setAttribute("opacity", f2(1 - tau / 0.6)); }); }
          }); }
        // four front spots (rally_white head-on), the wing tail-on
        if (c.f4) { c.f4g.setAttribute("transform", c.front.nose.getAttribute("transform") || ""); const sp = on27(o.spots, t) && D > 0.5; c.f4.forEach((S) => { S.lens.setAttribute("fill", sp ? "#ffffff" : "#f2eedb"); S.halo.setAttribute("opacity", sp ? 1 : 0); }); }
        if (c.rwg) c.rwg.setAttribute("transform", c.rear.nose.getAttribute("transform") || "");
        // the engine dies: every lamp flickers out
        if (D < 1) {
          const off = D <= 0.5; if (off) { c.head.forEach((p) => p.setAttribute("fill", "#dfe8ee")); c.headGlow.setAttribute("opacity", 0); c.beam.setAttribute("opacity", 0); c.frontGlare.setAttribute("opacity", 0); c.front.lamps.forEach((p) => p.setAttribute("fill", "#dfe8ee")); c.tailGlow.setAttribute("opacity", 0); c.tail.forEach((p) => p.setAttribute("fill", "#8a1f1a")); c.rear.lamps.forEach((p) => p.setAttribute("fill", "#8a1f1a")); if (c.spots) { c.spots.forEach((S) => { S.lens.setAttribute("fill", "#f2eedb"); S.halo.setAttribute("opacity", 0); }); c.spotBeam.setAttribute("opacity", 0); } }
          else { c.headGlow.setAttribute("opacity", f2(Math.min(1, +c.headGlow.getAttribute("opacity") * D))); c.beam.setAttribute("opacity", f2(Math.min(1, +c.beam.getAttribute("opacity") * D))); if (c.spotBeam) c.spotBeam.setAttribute("opacity", f2(+c.spotBeam.getAttribute("opacity") * D)); }
        }
        // raised bonnet (the spot lamps on it rise with it)
        if (c.lidI) { const B = C.bonnet, v = clamp(keyAt(o.bonnet, t, 0), 0, 1), a = -58 * v * D2R, [hx, hy] = B.hinge, dx = B.tip[0] - hx, dy = B.tip[1] - hy, tx = hx + dx * Math.cos(a) - dy * Math.sin(a), ty = hy + dx * Math.sin(a) + dy * Math.cos(a), shown = v > 0.02;
          const d = `M${f1(hx)},${f1(hy)} L${f1(tx)},${f1(ty)}`; [c.lidI, c.lidC].forEach((e) => { e.setAttribute("d", d); e.setAttribute("opacity", shown ? 1 : 0); });
          c.bay.setAttribute("opacity", shown ? 1 : 0); c.bayIn.setAttribute("opacity", shown ? 0.8 : 0);
          if (c.spotGs) c.spotGs.forEach((g) => g.setAttribute("transform", shown ? `rotate(${f1(-58 * v)},${hx},${hy})` : ""));
        }
        // bullet stars
        if (c.stars) c.stars.forEach((S) => { const u = t - S.at; S.g.setAttribute("opacity", u >= 0 ? 1 : 0); S.fl.setAttribute("opacity", u >= 0 && u < 0.12 ? f2(1 - u / 0.12) : 0); });
        // world FX: steam pouring from under the bonnet (more with it open), dark gearbox puffs on each lurch
        const wpt = (tb, wx, wy) => { const [x, y] = tractorAt(o, tb), ss = o.s || sc(o, y), cyb = Math.cos(yawAt(o, tb) * D2R); return [x + f * wx * ss * cyb, y + wy * ss, ss]; };
        if (c.steam) { const at0 = C.steamAt || [C.nose * 0.75, -C.fv.h], open = c.lidI ? clamp(keyAt(o.bonnet, t, 0), 0, 1) : 0;
          runPart(c.steam, t, 0.06, 1.8, (tb, i) => (on27(o.steam, tb) ? wpt(tb, at0[0] + ((i * 37) % 11) - 5, at0[1] + (open > 0.3 ? -4 : 6)) : null), (e, q, u, age, r) => {
            const ss = q[2]; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 30 * ss + age * (o.wind ?? -22) * ss)); e.setAttribute("cy", f1(q[1] - age * (34 + 26 * open) * ss - (r * 8) * ss));
            e.setAttribute("r", f1((4 + age * 11 + r * 3) * ss)); e.setAttribute("opacity", f2(0.34 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (0.55 + 0.45 * r))); }); }
        if (c.limpP) runPart(c.limpP, t, 0.16, 1.1, (tb) => (Math.abs(limpAt(o, tb)[0]) > 1.2 ? wpt(tb, (C.belly || [0, -10])[0], -6) : null), (e, q, u, age, r) => { const ss = q[2]; e.setAttribute("cx", f1(q[0] + (r - 0.5) * 18 * ss - age * 30 * ss * f)); e.setAttribute("cy", f1(q[1] - age * 16 * ss)); e.setAttribute("r", f1((4 + age * 12) * ss)); e.setAttribute("opacity", f2(0.5 * (1 - u))); });
        [c.steam, c.limpP].forEach((P2) => P2 && !on && P2.forEach((e) => e.setAttribute("opacity", 0)));
      }

      // ---- the VEH entries (same shape as the four cars')
      for (const kind of ["rally_red", "rally_white", "pickup_old"]) {
        const C = CS[kind], pk = kind === "pickup_old";
        const M = (VEH[kind] = { L: C.L, color: C.color, wheels: [], seats: { ...C.seats }, body: "M0,0", glass: "", light: C.beamAt, exhaust: C.exhaust || [C.tail, -12], pivot: [0, -20], sinkDepth: 22, vib: pk ? 1 : 0.8, e27: true,
          points: { nose: [C.nose, -20], tail: [C.tail, -20], roof: [0, -(C.fv.r)], window: [C.seats.driver[0], -(C.fv.b + 6)], wheel: [C.wheels[0][0], -C.wheels[0][1]], bed: pk ? [-90, -62] : undefined, tailgate: pk ? [C.tail, -40] : undefined } });
        M.seatPose = pk ? { driver: "drive", passenger: "sit_chair", bed: "sit_floor", bed2: "sit_floor" } : { driver: SIT27.drive, passenger: SIT27.ride, back: SIT27.ride, back2: SIT27.ride };
        M.rock = (o, t) => { const Cx = specOf(o); return (pitchAt(o, t, Cx) + limpAt(o, t)[0]) * Math.cos(yawAt(o, t) * D2R); };
        M.seatDy = (o, t) => { const Cx = specOf(o), F = flatGeo(o, t, Cx); let d = compAt(o, t, Cx) + limpAt(o, t)[1]; if (F) d += F.dy + (F.a ? Math.tan(F.a * D2R) * ((Cx.seats.driver[0]) - F.rx) : 0); return d; };
        M.seatFor = VEH.rally.seatFor; M.riderView = VEH.rally.riderView;
        M.makeTop = (V, o) => { makeCar(V, o); if (o.smoke) V.c.wsmoke = makePart(V.c.fxB, 24, "#6a6d70"); make27(V, o); };
        M.draw = (V, o, t, k) => { drawCar(V, o, t, k); draw27(V, o, t, k); };
      }
    }
    // ── H2-E027 v03 rally cars END ──
    C27 = { lift, yawAt, CS, specOf };
    // ── H2-E027 v03 opening: flight (2026-11-07) ── guide/cars.md "H2-E027 v03 opening". Additive: read only by a car with
    // `flypath`, `thrust_dir`, `thrust_power`, `retro` or `boost` (wrappers round VEH[kind].makeTop / draw / rock of the car kinds
    // + one hook line in tractorAt → C27.flyXY). Every other car draws exactly as before.
    //   flypath: { keys: [[tf, x, y, tilt?, s?], …] (FLIGHT time tf, stage px = tyre line, deg − = nose up, s = scale), off? (tf at
    //   the shot's t = 0; outside its keys the car holds the first / last key), v0? / v1?: [vx, vy] (px/s forced slopes at the first / last key), up? / land? (tf: wheels leave / touch),
    //   bob?: { amp (7 px), rate (0.75 Hz), from, to (tf), tilt (1.2 deg) }, surface?: y | [[x, y, "water"|"ground"], …] (the line
    //   under the car; default plates_meta[plate].surface), thrust? ([[tf0, tf1]] → o.thrust), thrust_dir?: "auto" | [[tf, deg]],
    //   thrust_power?: [[tf, 0..1.5]], retro?: tf | { at, dur, power } | [[tf0, tf1, power?]] (the range form inside flypath: validate reads every `at` as shot time), boost?: same, landing?: { comp, kick, bounce,
    //   dust, sparks } | false }. Top-level thrust_dir / thrust_power / retro / boost / surface = the same in SHOT time.
    {
      const FK = ["roadster", "rally", "saloon", "rocket", "showcar", "rally_red", "rally_white", "pickup_old"].filter((k) => VEH[k] && VEH[k].e27);
      const G_U = 545; // gravity in rig units / s² (9.81 m/s², 100 units = 1.8 m)
      const mono = (T, Y, v0, v1) => { // monotone cubic Hermite (Fritsch–Carlson): C1, no overshoot, flat keys stay flat
        const n = T.length, d = [], m = new Array(n).fill(0);
        for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / Math.max(1e-6, T[i + 1] - T[i]));
        m[0] = d[0]; m[n - 1] = d[n - 2];
        for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
        for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const k = 3 / Math.sqrt(h); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; } }
        if (v0 != null) m[0] = v0; if (v1 != null) m[n - 1] = v1;
        return (t) => {
          if (t <= T[0]) return Y[0]; if (t >= T[n - 1]) return Y[n - 1];
          let i = 0; while (i < n - 2 && t >= T[i + 1]) i++;
          const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
          return (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * Y[i + 1] + (u3 - u2) * h * m[i + 1];
        };
      };
      const shiftK = (k, dt) => (k === true || k == null ? k : typeof k === "number" ? k + dt : Array.isArray(k) ? k.map((r) => (Array.isArray(r) ? [r[0] + dt, r[1] == null ? r[1] : r[1] + dt] : typeof r === "number" ? r + dt : r)) : k);
      const FLY = (o) => {
        if (o._fly !== undefined) return o._fly;
        const F = o.flypath; if (!F || !Array.isArray(F.keys) || F.keys.length < 2) return (o._fly = null);
        const K = F.keys.slice().sort((a, b) => a[0] - b[0]), T = K.map((k) => k[0]), off = F.off || 0;
        const ch = (i, a, b) => (K.every((k) => typeof k[i] === "number") ? mono(T, K.map((k) => k[i]), a, b) : null);
        const R = { F, T, off, X: ch(1, F.v0 && F.v0[0], F.v1 && F.v1[0]), Y: ch(2, F.v0 && F.v0[1], F.v1 && F.v1[1]), A: ch(3), Sc: ch(4), t0: T[0], t1: T[T.length - 1] };
        o._fly = R;
        // in the air (wheels droop, no pitch from the speed) + the landing (springs, bounce, nose kick, dust, sparks): a hidden jump of h 0
        if (F.up != null && F.landing !== false) { const L = F.landing || {}, land = F.land ?? F.up + 1e4; o.jump = (o.jump || []).concat([{ at: F.up - off, dur: Math.max(0.05, land - F.up), h: 0, pitch: [0, 0], comp: L.comp ?? 9, kick: L.kick ?? 3, bounce: L.bounce ?? 6, dust: L.dust, sparks: L.sparks, _fly: true }]); }
        if (F.thrust != null && o.thrust == null) o.thrust = shiftK(F.thrust, -off);
        if (R.Sc && o.s == null) Object.defineProperty(o, "s", { get() { return o._flyS ?? R.Sc(R.t0); }, configurable: true, enumerable: false });
        return R;
      };
      const bobOf = (R, tf) => { const B = R.F.bob; if (!B) return [0, 0]; const a = B.from ?? R.t0, b = B.to ?? R.t1; if (tf <= a || tf >= b) return [0, 0]; const e = Math.min(1, (tf - a) / 0.6, (b - tf) / 0.6), ph = 2 * Math.PI * (B.rate ?? 0.75) * (tf - a); return [(B.amp ?? 7) * e * Math.sin(ph), (B.tilt ?? 1.2) * e * Math.cos(ph)]; };
      const flyXY = (o, t) => {
        const R = FLY(o); if (!R) return null;
        const tf = clamp(t + R.off, R.t0, R.t1); if (R.Sc) o._flyS = R.Sc(tf); // outside its keys the car holds the first / last key
        if (!R.X || !R.Y) return null;
        return [R.X(tf), R.Y(tf) + bobOf(R, tf)[0]];
      };
      const flyTilt = (o, t) => { const R = FLY(o); if (!R) return 0; const tf = clamp(t + R.off, R.t0, R.t1); return (R.A ? R.A(tf) : 0) + bobOf(R, tf)[1]; };
      C27.flyXY = flyXY;
      const sNow = (o, y) => (typeof o.s === "number" ? o.s : o._stage ? scaleAt(o._stage.plate, y) : 1);
      // retro / boost envelope: t | [t…] | { at, dur, power } | [[t0, t1]] → 0..power (attack 0.05 s, release 0.25 s)
      const envK = (sp, t, d0) => {
        if (sp == null || sp === false) return 0;
        if (Array.isArray(sp)) { let k = 0; for (const r of sp) k = Math.max(k, envK(Array.isArray(r) ? { at: r[0], dur: (r[1] ?? r[0] + d0) - r[0], power: r[2] } : r, t, d0)); return k; }
        const Q = typeof sp === "number" ? { at: sp } : sp, a = Q.at ?? 0, b = a + (Q.dur ?? d0);
        if (t < a || t > b + 0.25) return 0; return (Q.power ?? 1) * Math.min(1, (t - a) / 0.05) * (t <= b ? 1 : 1 - (t - b) / 0.25);
      };
      const isNew = (o) => !!(o.flypath || o.thrust_dir != null || o.thrust_power != null || o.retro != null || o.boost != null);
      // world thrust needed to fly the path (a − g), units/s²; null off the path
      const needF = (o, t) => {
        const R = FLY(o); if (!R || !R.X || !R.Y) return null;
        let ax = 0, ay = 0, n = 0; const h = 0.07;
        for (const dt of [-0.1, 0, 0.1]) { const tf = clamp(t + R.off + dt, R.t0 + h, R.t1 - h); if (R.t1 - R.t0 < 3 * h) break; ax += (R.X(tf + h) - 2 * R.X(tf) + R.X(tf - h)) / (h * h); ay += (R.Y(tf + h) - 2 * R.Y(tf) + R.Y(tf - h)) / (h * h); n++; }
        if (!n) return null; const s = sNow(o, R.Y(clamp(t + R.off, R.t0, R.t1))); return [ax / n / s, ay / n / s - G_U];
      };
      // the jets' state at t: on, dir (deg in the car frame: 0 = straight down, − = raked back, + = forward), pow, retro, boost, tl
      const thrOf = (o, t, C) => {
        const R = FLY(o), F = R ? R.F : {}, tf = t + (R ? R.off : 0), tl = vehTilt(VEH[o.kind], o, t).a, fx = o.face || 1;
        const on = !!(C.nozzles && on27(o.thrust, t));
        let dir = 0, pow = 1, auto = null;
        const wantAuto = o.thrust_dir === "auto" || (o.thrust_dir == null && R && (F.thrust_dir == null || F.thrust_dir === "auto"));
        if (wantAuto) { const N = needF(o, t); if (N) auto = N; }
        if (o.thrust_dir != null && o.thrust_dir !== "auto") dir = keyAt(o.thrust_dir, t, 0);
        else if (R && F.thrust_dir != null && F.thrust_dir !== "auto") dir = keyAt(F.thrust_dir, tf, 0);
        else if (auto) dir = clamp(Math.atan2(-auto[0] * fx, -auto[1]) / D2R + tl, -70, 70);
        if (o.thrust_power != null) pow = keyAt(o.thrust_power, t, 1);
        else if (R && F.thrust_power != null) pow = keyAt(F.thrust_power, tf, 1);
        else if (auto) pow = clamp(Math.hypot(auto[0], auto[1]) / G_U, 0.35, 1.5);
        const rk = Math.max(envK(o.retro, t, 0.5), R ? envK(F.retro, tf, 0.5) : 0), bk = Math.max(envK(o.boost, t, 0.6), R ? envK(F.boost, tf, 0.6) : 0);
        if (rk > 0) { const u = Math.min(1, rk); dir = lerp(dir, F.retro_dir ?? o.retro_dir ?? 38, u); pow = Math.max(pow, 1.25 * rk); }
        return { on, dir: clamp(dir, -80, 80), pow: clamp(pow, 0, 1.6), rk, bk, tl, ign: clamp((t - t0Of(o.thrust)) / 0.15, 0, 1) };
      };
      const surfOf = (o, x) => { // the line under the car at stage x → [y, kind] | null
        const R = FLY(o), S = o.surface ?? (R && R.F.surface) ?? (o._stage ? plateMeta(o._stage.plate).surface : null);
        if (S == null) return null; if (typeof S === "number") return [S, o.surface_kind || (R && R.F.surface_kind) || "ground"];
        if (!Array.isArray(S) || !S.length) return null;
        if (x <= S[0][0]) return [S[0][1], S[0][2] || "ground"]; for (let i = 0; i < S.length - 1; i++) if (x <= S[i + 1][0]) { const u = (x - S[i][0]) / Math.max(1e-6, S[i + 1][0] - S[i][0]); return [lerp(S[i][1], S[i + 1][1], u), S[i][2] || "ground"]; }
        const L = S[S.length - 1]; return [L[1], L[2] || "ground"];
      };
      // a car-frame point → world (with the tilt about the pivot)
      const wTilt = (o, tb, wx, wy) => { const [x, y] = tractorAt(o, tb), ss = sNow(o, y), cyb = Math.cos(yawAt(o, tb) * D2R), { a, pv } = vehTilt(VEH[o.kind], o, tb), r = a * D2R, dx = wx - pv[0], dy = wy - pv[1], rx = pv[0] + dx * Math.cos(r) - dy * Math.sin(r), ry = pv[1] + dx * Math.sin(r) + dy * Math.cos(r); return [x + (o.face || 1) * rx * ss * cyb, y + ry * ss, ss]; };
      const extraNz = (C) => ({ retro: [C.nose * 0.93, -13], boost: [C.tail * 0.97, -24] });
      // one jet drawn in the car frame (nozzle n, direction deg, length L)
      const jetD = (J, n, deg, L, w0, k) => {
        const a = deg * D2R, sx = Math.sin(a), sy = Math.cos(a), px = -sy, py = sx, w1 = w0 + 4 + L * 0.26, P = (u, w) => `${f1(n[0] + sx * L * u + px * w)},${f1(n[1] + sy * L * u + py * w)}`;
        J.pl.setAttribute("d", `M${P(0, w0)} L${P(1, w1)} Q${P(1.12, 0)} ${P(1, -w1)} L${P(0, -w0)} Z`); J.pl.setAttribute("opacity", f2(0.42 * k));
        J.co.setAttribute("d", `M${P(0, w0 * 0.55)} L${P(0.58, w0 * 0.9)} L${P(0.66, 0)} L${P(0.58, -w0 * 0.9)} L${P(0, -w0 * 0.55)} Z`); J.co.setAttribute("opacity", f2(0.95 * k));
        J.d.forEach((e, i) => { const u = 0.2 + i * 0.2; e.setAttribute("cx", f1(n[0] + sx * L * u)); e.setAttribute("cy", f1(n[1] + sy * L * u)); e.setAttribute("rx", f2(w0 * 0.6)); e.setAttribute("ry", f2(w0 * 0.6)); e.setAttribute("opacity", f2(0.8 * k)); });
        J.gl.setAttribute("cx", f1(n[0] + sx * 6)); J.gl.setAttribute("cy", f1(n[1] + sy * 6)); J.gl.setAttribute("r", f1(10 + L * 0.3)); J.gl.setAttribute("opacity", f2(0.85 * k));
      };
      const mkJet = (g, c) => ({ gl: el("circle", { r: 1, fill: c.soft("#dff1ff"), opacity: 0 }, g), pl: el("path", { d: "M0,0", fill: "#e6f4ff", opacity: 0 }, g), co: el("path", { d: "M0,0", fill: "#ffffff", opacity: 0 }, g), d: [0, 1].map(() => el("ellipse", { rx: 1, ry: 1, fill: "#ffffff", opacity: 0 }, g)) });
      function makeFly(V, o) {
        const c = V.c, C = c.C; if (!C.nozzles) return;
        c.fly = {}; const Q = c.fly, X = extraNz(C);
        Q.g = el("g", { opacity: 0 }, c.side); c.side.insertBefore(Q.g, c.side.firstChild); // behind the body (and the beams)
        Q.jets = C.nozzles.map(() => mkJet(Q.g, c)); Q.rj = mkJet(Q.g, c); Q.bj = mkJet(Q.g, c);
        // the extra bells of the package: a retro slot under the nose, a boost bell at the tail
        el("path", { d: `M${X.retro[0] - 5},${X.retro[1] - 3} L${X.retro[0] + 4},${X.retro[1] - 3} L${X.retro[0] + 5},${X.retro[1] + 2} L${X.retro[0] - 4},${X.retro[1] + 2} Z`, fill: "#1d2024", stroke: INK, "stroke-width": 1 }, c.bodyG);
        el("path", { d: `M${X.boost[0] + 3},${X.boost[1] - 4} L${X.boost[0] - 3},${X.boost[1] - 5} L${X.boost[0] - 3},${X.boost[1] + 5} L${X.boost[0] + 3},${X.boost[1] + 4} Z`, fill: "#1d2024", stroke: INK, "stroke-width": 1 }, c.bodyG);
        Q.rip = [0, 1, 2, 3].map(() => el("ellipse", { rx: 1, ry: 1, fill: "none", stroke: "#dbe9f0", "stroke-width": 2, opacity: 0 }, c.fxB));
        Q.foam = el("ellipse", { rx: 1, ry: 1, fill: c.soft("#eef6fa"), opacity: 0 }, c.fxB);
        Q.plume = makePart(c.fxB, 84, "#f4f8fb"); Q.retro = makePart(c.fxB, 36, "#f4f8fb"); Q.spray = makePart(c.fxF, 44, "#e8f2f7"); Q.water = makePart(c.fxB, 30, "#eef5f9");
      }
      function drawFly(V, o, t, k) {
        const c = V.c, C = c.C, Q = c.fly, on = k.on; if (!Q) return;
        const f = o.face || 1, X = extraNz(C), S = thrOf(o, t, C), fl = (i) => 0.86 + 0.14 * Math.sin(t * 61 + i * 2.3) + 0.07 * Math.sin(t * 97 + i);
        // the old jets + mist are replaced by this pass
        if (c.jets) c.jets.setAttribute("opacity", 0); c.mist.forEach((e) => e.setAttribute("opacity", 0));
        const any = S.on || S.rk > 0.01 || S.bk > 0.01;
        Q.g.setAttribute("opacity", any && on ? 1 : 0);
        Q.jets.forEach((J, i) => { const kk = S.on ? 1 : 0; if (!kk) { J.pl.setAttribute("opacity", 0); J.co.setAttribute("opacity", 0); J.gl.setAttribute("opacity", 0); J.d.forEach((e) => e.setAttribute("opacity", 0)); return; } jetD(J, C.nozzles[i], S.dir + (i - 1) * 3, (58 + 8 * Math.sin(i * 1.7)) * S.pow * fl(i) * S.ign, 4, Math.min(1, 0.55 + S.pow * 0.45)); });
        if (S.rk > 0.01) jetD(Q.rj, X.retro, 58, 74 * S.rk * fl(7), 3.4, Math.min(1, S.rk)); else [Q.rj.pl, Q.rj.co, Q.rj.gl, ...Q.rj.d].forEach((e) => e.setAttribute("opacity", 0));
        if (S.bk > 0.01) jetD(Q.bj, X.boost, -92, 86 * S.bk * fl(9), 4, Math.min(1, S.bk)); else [Q.bj.pl, Q.bj.co, Q.bj.gl, ...Q.bj.d].forEach((e) => e.setAttribute("opacity", 0));
        // the shadow on the line under the car (water or ground), fading with height
        const [x0, y0] = tractorAt(o, t), s = k.s, sf = surfOf(o, x0);
        if (sf) { const Hh = Math.max(0, sf[0] - y0), { a: tl, pv } = vehTilt(VEH[o.kind], o, t); c.shadow.setAttribute("transform", `rotate(${f2(-tl)},${pv[0]},${pv[1]}) translate(0,${f2(Hh / s)})`); c.shadow.setAttribute("opacity", f2((sf[1] === "water" ? 0.55 : 1) * 0.3 * clamp(1 - Hh / (420 * s), 0.12, 1))); }
        // world FX: the gas plume along each jet; where it meets the surface it spreads out (white mist on ground, spray on water)
        const nzAll = C.nozzles.length;
        const jw = (tb, i) => { const T = thrOf(o, tb, C); if (!T.on) return null; const nz = C.nozzles[i % nzAll], p = wTilt(o, tb, nz[0], nz[1]), wd = (T.dir - T.tl) * D2R; return [p[0], p[1], p[2], f * Math.sin(wd), Math.cos(wd), T.pow]; };
        const flow = (e, q, u, age, r, Vel, kDrag, rad, col, alpha) => {
          const ss = q[2], d = (Vel * ss * (1 - Math.exp(-kDrag * age))) / kDrag, dx = q[3], dy = q[4];
          let x = q[0] + dx * d + (r - 0.5) * 26 * ss, y = q[1] + dy * d;
          const sf2 = surfOf(o, x); let kind = sf2 ? sf2[1] : null;
          if (sf2 && dy > 0.05 && y > sf2[0]) { const dh = (sf2[0] - q[1]) / dy, sp = Math.max(0, d - dh) * 0.85; x = q[0] + dx * dh + (r < 0.5 ? -1 : 1) * sp + dx * sp * 0.4; y = sf2[0] - (6 + 26 * u) * ss - (kind === "water" ? 10 * u * ss : 0); }
          e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("r", f1(rad * ss * (0.45 + Math.sqrt(u)))); e.setAttribute("fill", c.soft(kind === "water" ? "#e4eff5" : col)); e.setAttribute("opacity", f2(alpha * Math.pow(1 - u, 0.75)));
        };
        runPart(Q.plume, t, 0.008, 0.68, (tb, i) => jw(tb, i), (e, q, u, age, r) => flow(e, q, u, age, r, 780 * Math.max(0.4, q[5]), 1.5, 30, "#f6f9fc", 0.62 * Math.min(1, 0.5 + q[5] * 0.5)));
        // the retro burst: a white cloud blown forward and down from under the nose
        runPart(Q.retro, t, 0.016, 0.55, (tb) => { const T = thrOf(o, tb, C); if (T.rk < 0.08) return null; const p = wTilt(o, tb, X.retro[0], X.retro[1]), wd = (58 - T.tl) * D2R; return [p[0], p[1], p[2], f * Math.sin(wd), Math.cos(wd), T.rk]; }, (e, q, u, age, r) => flow(e, q, u, age, r, 900 * Math.min(1.3, q[5]) * (0.7 + 0.6 * ((r * 5.3) % 1)), 3.8, 24, "#f6f9fc", 0.62 * Math.min(1, q[5])));
        // water under the jets: the impact point of the middle jet → a ring of spray + mist spreading outward + ripples
        const hitAt = (tb) => { const T = thrOf(o, tb, C); if (!T.on && T.rk < 0.08) return null; const mid = C.nozzles[Math.floor(nzAll / 2)], p = wTilt(o, tb, mid[0], mid[1]), wd = ((T.rk > 0.08 ? lerp(T.dir, 58, 0.5) : T.dir) - T.tl) * D2R, dx = f * Math.sin(wd), dy = Math.cos(wd); if (dy < 0.15) return null; let hx = p[0], sf3 = null; for (let it = 0; it < 3; it++) { sf3 = surfOf(o, hx); if (!sf3) return null; hx = p[0] + dx * (sf3[0] - p[1]) / dy; } sf3 = surfOf(o, hx); if (!sf3 || sf3[1] !== "water") return null; const dist = Math.hypot(hx - p[0], sf3[0] - p[1]), reach = 560 * p[2] * Math.max(T.pow, T.rk); const kk = clamp(1 - dist / reach, 0, 1) * Math.min(1.3, Math.max(T.pow, T.rk)); return kk > 0.03 ? [hx, sf3[0], p[2], kk, dx] : null; };
        runPart(Q.spray, t, 0.014, 0.85, (tb) => hitAt(tb), (e, q, u, age, r) => { const ss = q[2], kk = q[3], sx = r < 0.5 ? -1 : 1, r2 = (r * 7.3) % 1, vx = sx * (140 + 340 * r2) * ss * kk + q[4] * 120 * ss, vy = -(260 + 380 * ((r * 3.1) % 1)) * ss * kk, gy = 1500 * ss, x = q[0] + vx * age, y = Math.min(q[1], q[1] + vy * age + 0.5 * gy * age * age); e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("r", f1((1.8 + 2.6 * (1 - u)) * ss)); e.setAttribute("fill", "#eef7fb"); e.setAttribute("opacity", f2(0.9 * (1 - u) * Math.min(1, kk + 0.3))); });
        runPart(Q.water, t, 0.03, 1.2, (tb) => hitAt(tb), (e, q, u, age, r) => { const ss = q[2], kk = q[3], sx = r < 0.5 ? -1 : 1, x = q[0] + sx * (40 + 420 * Math.pow(u, 0.6)) * ss * (0.5 + 0.5 * kk) + (r - 0.5) * 30 * ss, y = q[1] - (8 + 34 * u) * ss * kk; e.setAttribute("cx", f1(x)); e.setAttribute("cy", f1(y)); e.setAttribute("r", f1((14 + 56 * Math.sqrt(u)) * ss)); e.setAttribute("fill", c.soft("#e8f1f6")); e.setAttribute("opacity", f2(0.7 * Math.pow(1 - u, 0.8) * Math.min(1, kk + 0.2))); });
        const hn = on ? hitAt(t) : null;
        Q.rip.forEach((e, i) => { if (!hn) { e.setAttribute("opacity", 0); return; } const u = (t * 1.3 + i / 4) % 1, ss = hn[2]; e.setAttribute("cx", f1(hn[0])); e.setAttribute("cy", f1(hn[1] + 2 * ss)); e.setAttribute("rx", f1((30 + 300 * u) * ss * (0.5 + 0.5 * hn[3]))); e.setAttribute("ry", f1((5 + 26 * u) * ss)); e.setAttribute("opacity", f2(0.6 * (1 - u) * Math.min(1, hn[3] + 0.2))); });
        if (hn) { const ss = hn[2]; Q.foam.setAttribute("cx", f1(hn[0])); Q.foam.setAttribute("cy", f1(hn[1])); Q.foam.setAttribute("rx", f1(110 * ss * (0.6 + 0.4 * hn[3]))); Q.foam.setAttribute("ry", f1(16 * ss)); Q.foam.setAttribute("opacity", f2(0.75 * Math.min(1, hn[3] + 0.2))); } else Q.foam.setAttribute("opacity", 0);
      }
      for (const kind of FK) {
        const M = VEH[kind], mt0 = M.makeTop, dr0 = M.draw, rk0 = M.rock;
        M.makeTop = (V, o) => { if (o.flypath) FLY(o); mt0(V, o); if (isNew(o)) makeFly(V, o); };
        M.draw = (V, o, t, k) => { dr0(V, o, t, k); if (isNew(o) && V.c && V.c.fly) drawFly(V, o, t, k); };
        M.rock = (o, t) => rk0(o, t) + (o.flypath ? flyTilt(o, t) * Math.cos(yawAt(o, t) * D2R) : 0);
        // for tools (pipeline/h2/flight-split.mjs): the flight state at shot time t
        M.flyState = (o, t) => { const R = FLY(o); if (!R) return null; const h = 0.01, lo = R.t0 - R.off, hi = R.t1 - R.off, ta = clamp(t - h, lo, hi), tb2 = clamp(t + h, lo, hi), a = flyXY(o, ta), p = flyXY(o, t), b = flyXY(o, tb2); if (a && b && tb2 > ta) { a.dt = tb2 - ta; } if (!a || !b || !p || !a.dt) return null; const s = typeof o.s === "number" ? o.s : null, T = VEH[kind].nozzles || specOf(o).nozzles ? thrOf(o, t, specOf(o)) : null; return { t, tf: t + R.off, x: p[0], y: p[1], vx: (b[0] - a[0]) / a.dt, vy: (b[1] - a[1]) / a.dt, s, tilt: flyTilt(o, t), dir: T ? T.dir : null, pow: T ? T.pow : null, retro: T ? T.rk : null }; };
      }
    }
    // ── H2-E027 v03 opening: flight END ──
  }
  // ── H2-E027 cars END ──
  // ── H2-E027 fixes (2026-11-04) ── any object `hud: true` stays fixed on screen while the camera moves (renderShot: the POV
  // dashboard over a camera push = the car surging forward). OBJ rush: { type: "rush", cx, cy (the vanishing point, stage px), at?,
  // until?, n? (26 streaks), speed? (1.4 runs / s), len? (0.35 of the radius), color? ("#ffffff"), alpha? (0.55), w? (2.2), hud?, seed? }
  // — thin speed streaks flying outward from the point the car drives at (draw it before the dashboard; give it `hud: true` too).
  OBJ.rush = {
    make(g, o) {
      const r = rng(hash("rush" + (o.seed ?? 0))), E = { L: [] };
      for (let i = 0; i < (o.n || 26); i++) E.L.push({ a: r() * Math.PI * 2, ph: r(), k: 0.7 + r() * 0.6, p: el("path", { d: "M0,0", stroke: o.color || "#ffffff", "stroke-width": (o.w || 2.2) * (0.6 + r() * 0.8), "stroke-linecap": "round", fill: "none", opacity: 0 }, g) });
      return E;
    },
    draw(E, o, t, on) {
      const R = 1250, a0 = o.at ?? 0, fin = Math.min(1, Math.max(0, (t - a0) / 0.25));
      for (const L of E.L) {
        if (!on) { L.p.setAttribute("opacity", 0); continue; }
        const u = (((t - a0) * (o.speed || 1.4) * L.k + L.ph) % 1 + 1) % 1, r0 = 60 + R * u * u, r1 = r0 * (1 + (o.len ?? 0.35) * (0.4 + u));
        const c = Math.cos(L.a), s = Math.sin(L.a);
        L.p.setAttribute("d", `M${(o.cx + c * r0).toFixed(1)},${(o.cy + s * r0 * 0.62).toFixed(1)} L${(o.cx + c * r1).toFixed(1)},${(o.cy + s * r1 * 0.62).toFixed(1)}`);
        L.p.setAttribute("opacity", ((o.alpha ?? 0.55) * fin * Math.min(1, u * 4) * (1 - u * 0.5)).toFixed(3));
      }
    } };
  // OBJ shaft_floors: the shaft's front wall seen from a descending goods lift — floor after floor slides UP past the cage: a
  // concrete slab edge with a yellow-black hazard strip, the shut landing door above it (two steel leaves, a thin warm light line
  // at the sill) and a big stencilled level mark beside it. { type: "shaft_floors", levels: ["4", "3", …] (top first), travel:
  // [[t, px], …] (how far the lift has gone down; the last step eases out = the lift settling), y0? (slab top of the first level at
  // travel 0, 1000), gap? (px between levels, 820), x0? (335), x1? (1585), clipY? (885: the cage floor's back edge — the slabs come
  // up from behind it), door? ([x, w], [700, 520]), label? (x, 520), color? }
  OBJ.shaft_floors = {
    make(g, o) {
      const x0 = o.x0 ?? 335, x1 = o.x1 ?? 1585, cid = "e27sf" + (N27F = N27F + 1), E = { F: [] };
      const cp = el("clipPath", { id: cid }, el("defs", {}, g)); el("rect", { x: x0, y: -400, width: x1 - x0, height: (o.clipY ?? 885) + 400 }, cp);
      const G = el("g", { "clip-path": `url(#${cid})` }, g), col = o.color || "#8a959b", [dx, dw] = o.door || [700, 520], lx = o.label ?? 520;
      (o.levels || ["4", "3", "2", "1"]).forEach((lv) => {
        const F = el("g", {}, G);
        el("rect", { x: x0, y: -330, width: x1 - x0, height: 330, fill: "#5d676c", opacity: 0.3 }, F); // the wall band above the slab
        el("rect", { x: dx, y: -262, width: dw, height: 248, fill: "#6f7b82", stroke: INK, "stroke-width": 3 }, F);
        el("path", { d: `M${dx + dw / 2},-262 L${dx + dw / 2},-14 M${dx + 18},-244 L${dx + dw / 2 - 18},-244 M${dx + dw / 2 + 18},-244 L${dx + dw - 18},-244`, stroke: "#2b3236", "stroke-width": 2.4, fill: "none" }, F);
        for (const wx of [dx + dw * 0.16, dx + dw * 0.62]) el("rect", { x: wx, y: -214, width: dw * 0.22, height: 70, fill: "#27323a", stroke: INK, "stroke-width": 2 }, F);
        el("path", { d: `M${dx + 6},-16 L${dx + dw - 6},-16`, stroke: "#ffcf80", "stroke-width": 3, opacity: 0.8 }, F);
        const T = el("text", { x: lx, y: -60, "text-anchor": "end", "font-family": "League Gothic, Impact, sans-serif", "font-size": 190, fill: "#d9dee1", opacity: 0.82, stroke: "#20272b", "stroke-width": 2 }, F); T.textContent = lv;
        el("rect", { x: x0, y: -16, width: x1 - x0, height: 16, fill: "#e0b23a", stroke: INK, "stroke-width": 2 }, F);
        let d = ""; for (let x = x0 - 20; x < x1; x += 44) d += `M${x},0 L${x + 16},-16 L${x + 32},-16 L${x + 16},0 Z `;
        el("path", { d, fill: "#1b1d1f" }, F);
        el("rect", { x: x0, y: 0, width: x1 - x0, height: 74, fill: col, stroke: INK, "stroke-width": 3 }, F);
        el("path", { d: `M${x0},22 L${x1},22 M${x0 + 140},40 L${x0 + 300},40 M${x1 - 420},52 L${x1 - 220},52`, stroke: shadeHex(col, 0.78), "stroke-width": 2, fill: "none" }, F);
        el("rect", { x: x0, y: 74, width: x1 - x0, height: 26, fill: shadeHex(col, 0.5), stroke: INK, "stroke-width": 2 }, F);
        E.F.push(F);
      });
      return E;
    },
    draw(E, o, t, on) {
      const K = o.travel || [[0, 0]]; let s = K[0][1];
      for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { const a = K[i], b = K[i + 1]; if (!b) { s = a[1]; break; } const u = clamp((t - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1); s = lerp(a[1], b[1], i === K.length - 2 ? 1 - Math.pow(1 - u, 2.2) : u); }
      E.F.forEach((F, k) => { const y = (o.y0 ?? 1000) + k * (o.gap ?? 820) - s; F.setAttribute("transform", `translate(0,${y.toFixed(1)})`); F.setAttribute("opacity", on && y > -150 && y < 1500 ? 1 : 0); });
    } };
  var N27F = 0;
  // ── H2-E027 fixes END ──
  // ── H2-E027 v03 opening: launch_screen (2026-11-07) ── guide/set-pieces.md "H2-E027 v03 opening". The LED video wall on the
  // launch stage: { type: "launch_screen", quad: [tl, tr, bl] (plates_meta screens), h? (local height of a 400-wide picture, 225),
  //   at? (film time 0), phases?: [[t, "show" | "glitch" | "static" | "off"], …] (default show; before the first phase = off),
  //   lines?: [[t, "TEXT"], …] (default TONIGHT. at + 1 / ONE FLIGHT. at + 2; League Gothic, white, the last two shown), loop? (9 s:
  //   one glide of the car), glow? (0.22: the wall's light spilling round it), seed? } — dark blue-black LED wall with a fine pixel
  //   grid and a slow light sweep; in "show" a big glowing white Roadster silhouette glides across on white thruster jets with a
  //   reflection line and a sparkle trail; "glitch" = tear bands, RGB split, frozen frame jumps, flicker; "static" = noise; "off" =
  //   black glass with a faint glint. Everything clipped to the quad.
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2);
    let NS = 0; const idS = (p) => `ls27${p}${++NS}`;
    const lsGrad = (defs, id, stops, lin) => { const g = el(lin ? "linearGradient" : "radialGradient", Object.assign({ id }, lin || {}), defs); stops.forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a ?? 1 }, g)); return `url(#${id})`; };
    // the silhouette (Roadster side view, nose +x, origin between the wheels on the tyre line; ≈ 238 × 67 units)
    const RS_BODY = "M110,-9 L93,-9 L93,-19 A23,23 0 0 0 47,-19 L47,-9 L-58,-9 L-58,-19 A23,23 0 0 0 -104,-19 L-104,-9 L-110,-9 C-116,-10 -118,-16 -118,-24 L-118,-36 C-118,-40 -116,-43 -112,-44 C-100,-48 -86,-54 -70,-59 C-50,-65 -28,-67 -10,-67 C4,-66 18,-58 32,-49 C56,-44 84,-40 104,-36 C114,-34 119,-30 119,-24 C119,-16 116,-10 110,-9 Z";
    const RS_GLASS = "M27,-50 C16,-57 4,-62 -10,-63.5 C-28,-64 -46,-61 -62,-56 L-56,-51 C-30,-50 0,-49.5 27,-50 Z";
    const RS_LINE = "M-104,-38.5 C-62,-42 2,-44 48,-41.8 C74,-40 94,-37.4 108,-34.6";
    const RS_NZ = [[-36, -9], [-6, -9], [24, -9]];
    function lsCar(g, fill, glass, glow) {
      if (glow) { el("path", { d: RS_BODY, fill: "none", stroke: "#8fc8ff", "stroke-width": 16, opacity: 0.16, "stroke-linejoin": "round" }, g); el("path", { d: RS_BODY, fill: "none", stroke: "#cfe8ff", "stroke-width": 7, opacity: 0.32, "stroke-linejoin": "round" }, g); }
      el("path", { d: RS_BODY, fill, stroke: glass ? "#ffffff" : "none", "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
      if (glass) { el("path", { d: RS_GLASS, fill: glass, opacity: 0.9 }, g); el("path", { d: RS_LINE, fill: "none", stroke: "#b9d4ee", "stroke-width": 1.6, "stroke-linecap": "round" }, g); }
      return [70, -81].map((cx) => { const w = el("g", { transform: `translate(${cx},-19)` }, g); el("circle", { r: 19, fill: glass ? "#0a1222" : fill, stroke: glass ? "#e8f3ff" : "none", "stroke-width": 2.2 }, w); if (glass) { el("circle", { r: 11, fill: "none", stroke: "#9fc2e6", "stroke-width": 1.6 }, w); el("path", { d: "M0,-11 L0,11 M-11,0 L11,0", stroke: "#9fc2e6", "stroke-width": 1.4, opacity: 0.7 }, w); } return w; });
    }
    function makeLS(g, o) {
      const W = 400, Hh = o.h || 225, [p0, p1, p3] = o.quad, r0 = rng(hash("ls27" + (o.seed ?? 0)));
      const M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]];
      const G = el("g", { transform: `matrix(${M.map((v) => v.toFixed(4)).join(",")})` }, g), E = { G, W, Hh }, defs = el("defs", {}, G);
      E.glow = el("rect", { x: -90, y: -70, width: W + 180, height: Hh + 150, rx: 70, fill: lsGrad(defs, idS("sp"), [[0, "#bcd8ff", 1], [0.45, "#bcd8ff", 0.35], [1, "#bcd8ff", 0]]), opacity: 0 }, G);
      const cid = idS("c"), cp = el("clipPath", { id: cid }, defs); el("rect", { x: 0, y: 0, width: W, height: Hh }, cp);
      const C = el("g", { "clip-path": `url(#${cid})` }, G);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#020306" }, C);
      E.contId = idS("ct"); E.cont = el("g", { id: E.contId }, C);
      const K = E.cont;
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: lsGrad(defs, idS("bg"), [[0, "#03060f"], [0.62, "#0a1834"], [1, "#050a16"]], { x1: 0, y1: 0, x2: 0, y2: 1 }) }, K);
      el("ellipse", { cx: W / 2, cy: Hh * 0.9, rx: W * 0.62, ry: Hh * 0.3, fill: lsGrad(defs, idS("hz"), [[0, "#2f6fb8", 0.55], [0.5, "#1c4a8a", 0.2], [1, "#0a1834", 0]]) }, K);
      let bk = ""; for (let i = 0; i < 34; i++) bk += circ(r0() * W, r0() * Hh * 0.7, 0.5 + r0() * 1.1); el("path", { d: bk, fill: "#bcd4ff", opacity: 0.45 }, K);
      E.floorY = Hh * 0.9; E.carY = Hh * 0.82;
      el("rect", { x: 0, y: f1(E.floorY), width: W, height: f1(Hh - E.floorY), fill: "#040912", opacity: 0.85 }, K);
      el("path", { d: `M0,${f1(E.floorY)} L${W},${f1(E.floorY)}`, stroke: lsGrad(defs, idS("fl"), [[0, "#9cc8ff", 0], [0.5, "#e8f4ff", 0.95], [1, "#9cc8ff", 0]], { x1: 0, y1: 0, x2: 1, y2: 0 }), "stroke-width": 1.6 }, K);
      // the light sweep (a soft diagonal band gliding across)
      E.sweep = el("path", { d: `M-40,0 L20,0 L-20,${Hh} L-80,${Hh} Z`, fill: "#ffffff", opacity: 0 }, K);
      // the reflection (a faint mirrored car under the floor line) + the car with its jets + the sparkle trail
      const rid = idS("rc"), rc = el("clipPath", { id: rid }, defs); el("rect", { x: 0, y: f1(E.floorY), width: W, height: f1(Hh - E.floorY) }, rc);
      E.reflG = el("g", { "clip-path": `url(#${rid})` }, K); E.refl = el("g", { opacity: 0.13 }, E.reflG); E.rW = lsCar(E.refl, "#dfeeff", null, false);
      E.spark = Array.from({ length: 30 }, () => ({ e: el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, K), a: r0(), b: r0(), c: r0() }));
      E.car = el("g", {}, K);
      E.cR = el("g", { opacity: 0 }, E.car); lsCar(E.cR, "#ff3a5c", null, false);
      E.cB = el("g", { opacity: 0 }, E.car); lsCar(E.cB, "#36e2ff", null, false);
      E.jets = RS_NZ.map(() => ({ gl: el("circle", { r: 14, fill: lsGrad(defs, idS("jg"), [[0, "#e6f4ff", 0.9], [0.5, "#bfe0ff", 0.3], [1, "#bfe0ff", 0]]), opacity: 0.9 }, E.car), pl: el("path", { d: "M0,0", fill: "#dcefff", opacity: 0.5 }, E.car), co: el("path", { d: "M0,0", fill: "#ffffff", opacity: 0.95 }, E.car) }));
      E.cW = el("g", {}, E.car); E.wW = lsCar(E.cW, "#ffffff", "#2a4466", true);
      // the words: three copies each (white + red / cyan for the RGB split), a soft glow under the white
      E.lines = (o.lines || [[(o.at || 0) + 1, "TONIGHT."], [(o.at || 0) + 2, "ONE FLIGHT."]]).map(([lt, s]) => {
        const mk = (fill, ex) => { const tx = el("text", Object.assign({ x: W / 2, y: 0, "font-family": "League Gothic, Impact, sans-serif", "font-size": 54, "letter-spacing": 2, fill, "text-anchor": "middle", opacity: 0 }, ex || {}), K); tx.textContent = s; return tx; };
        return { t: lt, gl: mk("#9fd0ff", { stroke: "#7fbfff", "stroke-width": 7, "stroke-linejoin": "round" }), r: mk("#ff3a5c"), b: mk("#36e2ff"), w: mk("#ffffff") };
      });
      // tear bands (glitch): slices of the picture shifted sideways
      E.bands = Array.from({ length: 5 }, () => { const bid = idS("tb"), bc = el("clipPath", { id: bid }, defs), br = el("rect", { x: 0, y: 0, width: W, height: 1 }, bc); const u = el("use", { href: `#${E.contId}`, "clip-path": `url(#${bid})`, opacity: 0 }, C); return { u, br }; });
      // static noise + the LED grid + off glass
      E.noise = el("g", { opacity: 0 }, C); E.nz = Array.from({ length: 110 }, () => el("rect", { x: 0, y: 0, width: 1, height: 1, fill: "#808080" }, E.noise)); E.roll = el("rect", { x: 0, y: 0, width: W, height: 16, fill: "#ffffff", opacity: 0.12 }, E.noise);
      const pid = idS("px"), pat = el("pattern", { id: pid, width: 3, height: 3, patternUnits: "userSpaceOnUse" }, defs); el("rect", { x: 0, y: 2.2, width: 3, height: 0.8, fill: "#000" }, pat); el("rect", { x: 2.2, y: 0, width: 0.8, height: 3, fill: "#000" }, pat);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: `url(#${pid})`, opacity: 0.26 }, C);
      E.off = el("g", { opacity: 0 }, C); el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#030405" }, E.off);
      el("path", { d: `M${W * 0.55},0 L${W * 0.68},0 L${W * 0.4},${Hh} L${W * 0.27},${Hh} Z`, fill: lsGrad(defs, idS("gl"), [[0, "#ffffff", 0], [0.5, "#ffffff", 0.09], [1, "#ffffff", 0]], { x1: 0, y1: 0, x2: 1, y2: 0 }) }, E.off);
      el("path", { d: `M${W * 0.75},0 L${W * 0.78},0 L${W * 0.5},${Hh} L${W * 0.47},${Hh} Z`, fill: "#ffffff", opacity: 0.04 }, E.off);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "none", stroke: "#08090b", "stroke-width": 4 }, G);
      return E;
    }
    const lsMode = (o, t) => { const P = o.phases; if (!P || !P.length) return "show"; let m = "off"; for (const [pt, md] of P) if (t >= pt) m = md; return m; };
    function drawLS(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const mode = lsMode(o, t), W = E.W, Hh = E.Hh, g = o.glow ?? 0.22, fr = Math.floor(t * 24), R = rng(hash("ls27f" + fr + ":" + (o.seed ?? 0)));
      const glitch = mode === "glitch", stat = mode === "static", off = mode === "off";
      let ft = t - (o.at || 0); if (glitch) ft -= (hash("ls27j" + Math.floor(t * 7)) % 6) * 0.16 + (t * 7 % 1) * 0.14; // frozen frame jumps
      const flick = glitch ? (R() < 0.12 ? 0.25 : 0.7 + 0.3 * R()) : 1;
      E.off.setAttribute("opacity", off ? 1 : 0); E.noise.setAttribute("opacity", stat ? 1 : glitch && R() < 0.25 ? 0.35 : 0);
      E.cont.setAttribute("opacity", off || stat ? 0 : f2(flick));
      E.glow.setAttribute("opacity", f2(off ? 0 : stat ? g * 0.7 * (0.8 + 0.2 * R()) : g * flick));
      if (stat || (glitch && E.noise.getAttribute("opacity") !== "0")) { const R2 = rng(hash("ls27n" + fr)); E.nz.forEach((e) => { const w = 4 + R2() * 40, h = 1 + R2() * 5, v = Math.floor(40 + R2() * 200); e.setAttribute("x", f1(R2() * W - 10)); e.setAttribute("y", f1(R2() * Hh)); e.setAttribute("width", f1(w)); e.setAttribute("height", f1(h)); e.setAttribute("fill", `rgb(${v},${v},${Math.min(255, v + 10)})`); }); E.roll.setAttribute("y", f1(((t * 70) % (Hh + 16)) - 16)); }
      // the light sweep
      { const u = ((ft / 6.5) % 1 + 1) % 1; E.sweep.setAttribute("transform", `translate(${f1(lerp(-60, W + 120, u))},0)`); E.sweep.setAttribute("opacity", f2(0.07 * Math.sin(Math.PI * u))); }
      // the car glides across on its jets
      const L = o.loop ?? 9, u = ((ft % L) + L) % L / L, fade = smooth(clamp(Math.min(u / 0.1, (1 - u) / 0.1), 0, 1)), sc0 = 0.86;
      const cx = lerp(W * 0.2, W * 0.8, u), cy = E.carY + Math.sin(ft * 2.1) * 1.8, tilt = Math.sin(ft * 1.3) * 1.2;
      const tr = `translate(${f1(cx)},${f1(cy)}) scale(${sc0}) rotate(${f2(tilt)})`;
      E.car.setAttribute("transform", tr); E.car.setAttribute("opacity", f2(fade));
      E.refl.setAttribute("transform", `translate(${f1(cx)},${f1(2 * E.floorY - cy)}) scale(${sc0},${-sc0})`); E.reflG.setAttribute("opacity", f2(fade));
      E.wW.forEach((w, i) => w.setAttribute("transform", `translate(${i ? -81 : 70},-19) rotate(${f1(ft * 260)})`));
      E.jets.forEach((J, i) => { const [nx, ny] = RS_NZ[i], fl = 0.85 + 0.15 * Math.sin(t * 53 + i * 2.1) + 0.06 * Math.sin(t * 91 + i), Lj = (E.floorY - E.carY) / sc0 * 0.95 * fl, bx = -Lj * 0.22;
        J.pl.setAttribute("d", `M${nx - 4},${ny} L${nx + 4},${ny} L${f1(nx + bx + 13)},${f1(ny + Lj)} L${f1(nx + bx - 13)},${f1(ny + Lj)} Z`);
        J.co.setAttribute("d", `M${nx - 2},${ny} L${nx + 2},${ny} L${f1(nx + bx * 0.55 + 3)},${f1(ny + Lj * 0.6)} L${f1(nx + bx * 0.55 - 3)},${f1(ny + Lj * 0.6)} Z`);
        J.gl.setAttribute("cx", f1(nx + bx)); J.gl.setAttribute("cy", f1(ny + Lj)); J.gl.setAttribute("r", f1(16 + 4 * fl)); });
      E.spark.forEach((S, i) => { const life = 1.4, ph = ((ft / life + S.a) % 1 + 1) % 1, born = ft - ph * life, bu = ((born % L) + L) % L / L, bx0 = lerp(W * 0.2, W * 0.8, bu) - 70 * sc0 + S.b * 30, by0 = E.carY - 6 - S.c * 26, x = bx0 - ph * (30 + S.b * 40), y = by0 + Math.sin(ph * 6 + i) * 2 - ph * 6;
        S.e.setAttribute("cx", f1(x)); S.e.setAttribute("cy", f1(y)); S.e.setAttribute("r", f2(0.6 + S.c * 1.2)); S.e.setAttribute("opacity", f2(fade * 0.9 * (1 - ph) * (S.a > 0.3 ? 1 : 0.5))); });
      // RGB split (glitch)
      const sh = glitch ? 2 + R() * 5 : 0; E.cR.setAttribute("opacity", glitch ? 0.6 : 0); E.cB.setAttribute("opacity", glitch ? 0.6 : 0);
      E.cR.setAttribute("transform", `translate(${f1(-sh / sc0)},0)`); E.cB.setAttribute("transform", `translate(${f1(sh / sc0)},${f1(R() * 2)})`);
      // the words: the last two that have come in, older on top
      const vis = E.lines.filter((q) => t >= q.t).slice(-2);
      E.lines.forEach((q) => { const k = vis.indexOf(q), a = k < 0 ? 0 : smooth(seg(t, q.t, q.t + 0.4)), y = Hh * (k <= 0 && vis.length > 1 ? 0.27 : vis.length > 1 ? 0.52 : 0.34) + (1 - a) * 8, sp = 2 + (1 - a) * 6;
        for (const [e, dx, op] of [[q.gl, 0, 0.32], [q.r, -sh, glitch ? 0.7 : 0], [q.b, sh, glitch ? 0.7 : 0], [q.w, 0, 1]]) { e.setAttribute("y", f1(y)); e.setAttribute("x", f1(W / 2 + dx)); e.setAttribute("letter-spacing", f1(sp)); e.setAttribute("opacity", f2(a * op)); } });
      // tear bands
      E.bands.forEach((B) => { if (!glitch || R() < 0.3) { B.u.setAttribute("opacity", 0); return; } const y = R() * Hh, h = 4 + R() * 24; B.br.setAttribute("y", f1(y)); B.br.setAttribute("height", f1(h)); B.u.setAttribute("transform", `translate(${f1((R() - 0.5) * 70)},0)`); B.u.setAttribute("opacity", f2(flick)); });
    }
    OBJ.launch_screen = { make: (g, o) => makeLS(g, o), draw: (E, o, t, on) => drawLS(E, o, t, on) };
  }
  // ── H2-E027 v03 opening: launch_screen END ──