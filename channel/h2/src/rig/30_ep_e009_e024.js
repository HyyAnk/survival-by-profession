  // ---------------------------------------------------------------- H2-E009 (pilot, airport, 2026-10-22)
  // Hair: buzz (a bleached-blond buzz cut: a thin even cap hugging the skull, a few clipped texture strokes) and dreads_up
  // (thick grey dreadlocks gathered up into a bundle on the crown, rope grooves). Facewear: moustache `handlebar: true` (a
  // thick moustache whose ends sweep out and curl down past the mouth corners). Body: guitar_case (a soft black guitar case
  // slung on the back, neck over the shoulder; strap across the chest in front view), neck_pillow (a U-shaped travel pillow
  // round the neck). Props: guitar (held by the neck along the forearm, body forward — swung like a club), golf_club (shaft
  // along the forearm, steel head at the tip), walking_stick (a crook-handled cane, carried upright: foot on the floor),
  // megaphone_orange (Clara's bright orange cabin megaphone with its siren button), whisky (an amber duty-free bottle,
  // upright), box_tins (a cardboard box of tins in both hands), cushion (a seat cushion, both hands).
  HAIR.buzz = {
    side: "M-9.8,-2 A10,10 0 0,1 9.17,-4 C6,-6 2,-6.4 -1,-6 C-5,-5.4 -8,-4 -9.8,-2 Z",
    front: "M-9.6,-2.8 A10,10 0 0,1 9.6,-2.8 C7.6,-5.4 4,-6.2 0,-6.2 C-4,-6.2 -7.6,-5.4 -9.6,-2.8 Z",
    back: "M-10,0.6 A10,10 0 0,1 10,0.6 C9.2,5.6 5.4,8.8 0,9.2 C-5.4,8.8 -9.2,5.6 -10,0.6 Z",
  };
  // dreads_up: thick locks gathered into a lumpy bundle on the crown (grooves + a tie), the hairline scalloped (lock ends)
  HAIR.dreads_up = {
    side: "M-10.5,-0.4 C-11.4,-9 -6,-12.4 0,-12.2 C6,-12.4 10.8,-9 10.4,-2.6 L9,-5.4 L7.6,-3 L6.2,-6.2 L4.4,-3.8 L2.8,-6.6 L0.8,-4.2 L-0.8,-6.8 L-2.8,-4.4 L-4.4,-6.6 L-6.2,-3.8 L-7.8,-5.6 L-9.2,-2.2 Z M-7.4,-11.2 C-9,-13.8 -8.2,-17 -6,-17.4 C-5.4,-19.8 -2.8,-20.4 -1.5999999999999999,-18.8 C-0.5999999999999999,-20.6 2.2,-20.2 2.6,-17.8 C4.6,-17.8 6,-15.2 4.800000000000001,-11.2 Z",
    front: "M-10.4,-1.4 C-11.2,-9.6 -5.6,-12.4 0,-12.4 C5.6,-12.4 11.2,-9.6 10.4,-1.4 L9,-4.6 L7.4,-2.6 L5.8,-5.6 L4,-3.6 L2.2,-6.2 L0,-4.2 L-2.2,-6.2 L-4,-3.6 L-5.8,-5.6 L-7.4,-2.6 L-9,-4.6 Z M-6,-11.2 C-7.6,-13.8 -6.8,-17 -4.6,-17.4 C-4,-19.8 -1.4,-20.4 -0.2,-18.8 C0.8,-20.6 3.6,-20.2 4,-17.8 C6,-17.8 7.4,-15.2 6.2,-11.2 Z",
    back: "M-10.6,2.4 C-11.6,-9 -5.6,-12.4 0,-12.4 C5.6,-12.4 11.6,-9 10.6,2.4 C6.6,4 -6.6,4 -10.6,2.4 Z M-6,-11.2 C-7.6,-13.8 -6.8,-17 -4.6,-17.4 C-4,-19.8 -1.4,-20.4 -0.2,-18.8 C0.8,-20.6 3.6,-20.2 4,-17.8 C6,-17.8 7.4,-15.2 6.2,-11.2 Z",
    lines: { side: "M-6,-8 L-5.4,-11 M-2,-9 L-1.6,-11.8 M2,-9.2 L2.2,-11.8 M6,-8 L6.2,-10.8 M-5.4,-12.4 L4.6,-12.4 M-4,-13 L-4.6,-16.8 M-1.2,-13 L-1.4,-18.4 M1.8,-13 L2.2,-18 M4.2,-13 L4.6,-16.6", front: "M-6,-8 L-5.6,-11 M-2,-9 L-1.8,-11.8 M2,-9 L1.8,-11.8 M6,-8 L5.6,-11 M-5.4,-12.4 L5.4,-12.4 M-3.4,-13 L-4,-16.8 M-0.6,-13 L-0.6,-18.6 M2.4,-13 L3,-18 M4.8,-13 L5.4,-16", back: "M-7,0 L-6,-10 M-3.4,1 L-2.6,-11 M0,1.4 L0,-11.6 M3.4,1 L2.6,-11 M7,0 L6,-10 M-5.4,-12.4 L5.4,-12.4 M-3,-13 L-3.6,-17 M0,-13 L0,-18.6 M3,-13 L3.6,-17" },
  };
  FACEWEAR.moustache.handlebar = {
    side: "M-0.6,4 C-0.2,2 2,1.2 4,1.6 C6,1.1 8.6,1.4 10.3,2.3 C10.8,3.6 10.2,4.7 8.9,4.8 C7.6,4.9 6.6,4.6 5.6,4.8 C4.2,5.4 3.4,7 3.8,8.6 C2.2,8.4 0.8,6.6 1.4,4.8 C0.6,5 -0.2,4.8 -0.6,4 Z",
    front: "M-5.8,3.8 C-5.4,1.8 -3,1.4 -1.2,1.8 C-0.6,1.9 -0.2,2.2 0,2.4 C0.2,2.2 0.6,1.9 1.2,1.8 C3,1.4 5.4,1.8 5.8,3.8 C6.2,4.6 7.4,4.4 8.2,3.2 C8.8,5 8,7 6,7 C4.6,7 4,6 3.6,5 C2.4,4.6 1.2,4.6 0,4.9 C-1.2,4.6 -2.4,4.6 -3.6,5 C-4,6 -4.6,7 -6,7 C-8,7 -8.8,5 -8.2,3.2 C-7.4,4.4 -6.2,4.6 -5.8,3.8 Z",
    back: "",
  };
  BODY.guitar_case = {
    make: (F, a, g) => ({ body: el("path", { fill: a.color || "#1d1d1f", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), st: el("path", { fill: "none", stroke: "#3b3f44", "stroke-width": 1.4, "stroke-linecap": "round" }, g) }),
    draw: (o, J) => {
      const u = J.up, perp = [-u[1], u[0]], back = J.view === "back", front = J.view === "front";
      // the case lies along the back from below the hip (the wide body) to above the shoulder (the neck end)
      const off = front || back ? 0 : -6.4;
      const base = add(add(J.hip, mul(u, -4)), mul(perp, off)), top = add(add(J.sh, mul(u, 12)), mul(perp, off + 1.6));
      const ax = sub(top, base), Ln = Math.hypot(ax[0], ax[1]) || 1, d = mul(ax, 1 / Ln), n = [-d[1], d[0]];
      const at = (s, w) => add(add(base, mul(d, s * Ln)), mul(n, w));
      const pts = [[0, -5.6], [0.18, -6.4], [0.36, -4.6], [0.5, -5.2], [0.62, -2.6], [1, -2], [1, 2], [0.62, 2.6], [0.5, 5.2], [0.36, 4.6], [0.18, 6.4], [0, 5.6]];
      const q = pts.map(([s, w]) => at(s, w));
      o.body.setAttribute("d", `M${P(q[0])} ` + q.slice(1).map((p) => `L${P(p)}`).join(" ") + ` C${P(at(-0.1, 5))} ${P(at(-0.1, -5))} ${P(q[0])} Z`);
      o.body.setAttribute("opacity", front ? 0 : 1);
      o.st.setAttribute("d", front ? `M${P(add(J.sh, mul(perp, 5)))} L${P(add(J.hip, mul(perp, -5)))}` : J.view === "side" ? `M${P(add(J.sh, mul(perp, 1)))} L${P(add(lerpP(J.sh, J.hip, 0.7), mul(perp, 3.6)))}` : "");
    },
  };
  BODY.neck_pillow = {
    make: (F, a, g) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 6.6, "stroke-linecap": "round" }, g), col: el("path", { fill: "none", stroke: a.color || "#7aa7c7", "stroke-width": 4.6, "stroke-linecap": "round" }, g) }),
    draw: (o, J) => {
      const n = J.neck, side = J.view === "side", back = J.view === "back";
      const d = side ? `M${P(add(n, [-4.6, -1.6]))} Q${P(add(n, [-1, 4.4]))} ${P(add(n, [4.4, 1.4]))}` : back ? `M${P(add(n, [-6, 0.4]))} Q${P(add(n, [0, -2.4]))} ${P(add(n, [6, 0.4]))}` : `M${P(add(n, [-6.2, -2]))} Q${P(add(n, [-6, 4.6]))} ${P(add(n, [-1.6, 4.8]))} M${P(add(n, [6.2, -2]))} Q${P(add(n, [6, 4.6]))} ${P(add(n, [1.6, 4.8]))}`;
      o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
    },
  };
  PROPS.guitar = (g) => {
    pole(g, "M-4,0 L16,0", "#6b4426", 3, 1.6);
    el("path", { d: "M-7,-1.6 L-3.4,-1.8 L-3.4,1.8 L-7,1.6 Z", fill: "#3a2614", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M15,0 C15,-6 18,-7.4 21,-6.4 C23,-5.8 24,-5.4 26,-6.8 C30,-9.4 35,-7 35,0 C35,7 30,9.4 26,6.8 C24,5.4 23,5.8 21,6.4 C18,7.4 15,6 15,0 Z", fill: "#c98a3e", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 23.4, cy: 0, r: 2, fill: "#2b1a0e", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M29,-2.4 L30,-2.4 L30,2.4 L29,2.4 Z", fill: "#2b1a0e" }, g);
  };
  PROPS.golf_club = (g) => {
    pole(g, "M-3,0 L33,0", "#b8bfc5", 2, 1);
    el("path", { d: "M-5,-1.3 L3,-1.3 L3,1.3 L-5,1.3 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M32,-1.2 L37,-1.6 C38.6,-1.6 39,0 38.6,2.6 L37.4,5 C36.6,5.6 35.6,5.2 35.6,4.2 L35.4,1.2 L32,1.2 Z", fill: "#9aa3aa", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
  };
  PROPS.walking_stick = (g) => {
    pole(g, "M2,45 L2,-1 C2,-5.4 -4,-5.6 -4.4,-1.6", "#5a3a22", 3.1, 1.7);
    el("path", { d: "M0.8,43 L3.2,43 L3.4,46 L0.6,46 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.5 }, g);
  };
  PROPS.megaphone_orange = (g) => {
    el("path", { d: "M-1.4,-1.6 L1.6,-1.6 L1.6,5.4 L-1.4,5.4 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-3,-3.2 L4,-3.2 L14,-8.4 L14,6.2 L4,1.2 L-3,1.2 Z", fill: "#ff7a1a", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M14,-8.4 C15.6,-6 15.6,3.8 14,6.2", fill: "#2b2f33", stroke: INK, "stroke-width": 0.9 }, g);
    el("circle", { cx: 1.2, cy: -1, r: 1, fill: "#f4f4f0", stroke: INK, "stroke-width": 0.5 }, g);
  };
  PROPS.whisky = (g) => {
    el("path", { d: "M-2.6,-1 L2.6,-1 L2.8,9.6 C2.8,10.8 -2.8,10.8 -2.8,9.6 Z", fill: "#c47a1e", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1,-1 L-1,-5 L1,-5 L1,-1 Z", fill: "#c47a1e", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.2,-5 L1.2,-5 L1.2,-6.6 L-1.2,-6.6 Z", fill: "#2b2b2b", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M-2.8,3 L2.8,3 L2.8,6.6 L-2.8,6.6 Z", fill: "#f1e7cf", stroke: INK, "stroke-width": 0.5 }, g);
  };
  PROPS.box_tins = (g) => {
    el("path", { d: "M-10,-2 L10,-2 L10,9 L-10,9 Z", fill: "#c9a46a", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    for (const x of [-6.4, -1.4, 3.6]) el("path", { d: `M${x},-2 L${x},-5.6 L${x + 3.6},-5.6 L${x + 3.6},-2`, fill: "#b8bfc5", stroke: INK, "stroke-width": 0.7 }, g);
  };
  PROPS.cushion = (g) => {
    el("path", { d: "M-11,-1 C-11,-3 -9,-3.4 0,-3.4 C9,-3.4 11,-3 11,-1 L11,6 C11,8 9,8.4 0,8.4 C-9,8.4 -11,8 -11,6 Z", fill: "#2f4f7a", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
  };

  // a wristwatch held up by its strap (hung on the dashboard as a free prop): black strap loop, round steel face
  PROPS.watch = (g) => {
    el("path", { d: "M-1.6,-0.4 C-4,-4 -2.4,-9 0,-9 C2.4,-9 4,-4 1.6,-0.4 M-1.4,6 L-1.4,12 L1.4,12 L1.4,6", fill: "none", stroke: "#1c1c1c", "stroke-width": 1.4, "stroke-linecap": "round" }, g);
    el("circle", { cx: 0, cy: 3, r: 3.4, fill: "#f4f4f0", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M0,3 L0,1 M0,3 L1.4,3.6", stroke: INK, "stroke-width": 0.6, "stroke-linecap": "round" }, g);
  };

  // ---------------------------------------------------------------- H2-E010 (singer, stadium, 2026-10-22)
  // Hair: twin_braids (women's set v2 style: one cap with a centre parting + two short braids hanging to the shoulders,
  // a braid behind the nape in side view). Headwear: cat_ears (a thin headband with two cat ears; `shield` = the inner-ear
  // colour — light-up: add a `glow` following the actor in the dark). Body: earpiece (a coiled clear wire from the ear down
  // into the collar), lanyard_passes (a lanyard with a fat fan of laminated passes, `keys: true` adds the van keys on it),
  // bow_tie, glow_sticks (a neon loop round the neck with a soft halo). Props: mic_gold (gold wireless microphone, grille
  // forward), rake (a steel garden rake, swung like a club), laptop (a battered open laptop, 3/4 view, lit screen — free prop
  // on knees / floor or held flat), cable_jack (a black cable with a gold jack plug held out), gloves (a pair of gardening
  // gloves hanging), marker (a black marker pen), pass_card (one laminated pass held up; `text` = handwriting, "\n" = new
  // line). Species pigeon (a small grey bird: crowds of them burst off the roofs, gait "fly").
  HAIR.twin_braids = {
    side: "M-9.8,2 C-11.6,-6.6 -6,-12.6 0.6,-12.2 C6.6,-12 10.8,-8.6 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.4 -4.4,-2.6 C-5,-0.6 -6.4,1.6 -8.2,5.6 A10,10 0 0,1 -9.8,2 Z",
    front: "M-9.8,1.6 C-11.8,-6.4 -6.6,-12.8 0,-12.8 C6.6,-12.8 11.8,-6.4 9.8,1.6 C9,-2.6 7.4,-5.6 4.4,-6.6 C2.6,-7.2 1,-7.6 0,-9.6 C-1,-7.6 -2.6,-7.2 -4.4,-6.6 C-7.4,-5.6 -9,-2.6 -9.8,1.6 Z",
    back: "M-10,1 C-11,-8 -6,-12.8 0,-12.8 C6,-12.8 11,-8 10,1 A10,10 0 0,1 -10,1 Z",
    under: {
      side: "M-8.4,-2.6 C-11.6,-2.4 -13.2,0.4 -12.6,3 C-13.6,4.4 -13.4,6.6 -12.4,7.6 C-13.4,9 -13.2,11.2 -12,12.2 L-11.8,14.6 C-11.6,16.2 -9.4,16.2 -9.2,14.6 L-9,12.2 C-7.8,11.2 -7.6,9 -8.6,7.6 C-7.6,6.6 -7.4,4.4 -8.4,3 C-7.8,1.4 -6.8,-0.6 -5.6,-2 Z",
      front: "M-9.6,-2 C-12.4,0 -12.8,2.4 -12.2,4 C-12.8,5.6 -12.6,7.6 -11.6,8.6 C-12.4,10 -12.2,12 -11.2,13 L-11,15.4 C-10.8,16.8 -8.8,16.8 -8.6,15.4 L-8.4,13 C-7.4,12 -7.2,10 -8,8.6 C-7.2,7.6 -7,5.6 -7.8,4 C-7.4,2.4 -7.4,0.6 -7.6,-1 Z M9.6,-2 C12.4,0 12.8,2.4 12.2,4 C12.8,5.6 12.6,7.6 11.6,8.6 C12.4,10 12.2,12 11.2,13 L11,15.4 C10.8,16.8 8.8,16.8 8.6,15.4 L8.4,13 C7.4,12 7.2,10 8,8.6 C7.2,7.6 7,5.6 7.8,4 C7.4,2.4 7.4,0.6 7.6,-1 Z",
      back: "M-8.6,2 C-10.6,3.6 -10.8,6 -10.2,7.4 C-10.8,9 -10.6,11 -9.6,12 L-9.4,15 C-9.2,16.4 -7.2,16.4 -7,15 L-6.8,12 C-5.8,11 -5.6,9 -6.4,7.4 C-5.8,6 -5.8,3.8 -6.4,2.4 Z M8.6,2 C10.6,3.6 10.8,6 10.2,7.4 C10.8,9 10.6,11 9.6,12 L9.4,15 C9.2,16.4 7.2,16.4 7,15 L6.8,12 C5.8,11 5.6,9 6.4,7.4 C5.8,6 5.8,3.8 6.4,2.4 Z",
    },
    lines: {
      side: "M0.6,-12.2 C-3,-11 -6,-8 -7.8,-4 M-12.6,3 L-9.2,3.4 M-12.4,7.6 L-8.6,7.8 M-12,12.2 L-9,12.2 M-11.8,14.6 L-9.2,14.6",
      front: "M0,-12.6 L0,-9.6 M-12.2,4 L-9.6,4 M-11.6,8.6 L-8,8.6 M-11.2,13 L-8.4,13 M-11,15.2 L-8.6,15.2 M12.2,4 L9.6,4 M11.6,8.6 L8,8.6 M11.2,13 L8.4,13 M11,15.2 L8.6,15.2",
      back: "M0,-12.6 L0,0.6 M-10.2,7.4 L-6.4,7.4 M-9.6,12 L-6.8,12 M-9.4,14.8 L-7,14.8 M10.2,7.4 L6.4,7.4 M9.6,12 L6.8,12 M9.4,14.8 L7,14.8",
    },
  };
  HEADWEAR.cat_ears = {
    side: "M-8.8,-5.6 C-6.6,-11.2 1.6,-13.2 7.6,-8.8 L6.8,-7.6 C1.8,-11.4 -5.4,-10.2 -7.6,-5 Z M-5.8,-10.6 L-4.8,-18 L-0.8,-12.4 Z M1.2,-12.6 L4.4,-18 L6.6,-10.8 Z",
    front: "M-10.2,-5 C-9,-13.8 9,-13.8 10.2,-5 L8.8,-5 C7.6,-12.2 -7.6,-12.2 -8.8,-5 Z M-8.6,-9.6 L-9,-18.4 L-2.8,-12.4 Z M8.6,-9.6 L9,-18.4 L2.8,-12.4 Z",
    back: "M-10.2,-5 C-9,-13.8 9,-13.8 10.2,-5 L8.8,-5 C7.6,-12.2 -7.6,-12.2 -8.8,-5 Z M-8.6,-9.6 L-9,-18.4 L-2.8,-12.4 Z M8.6,-9.6 L9,-18.4 L2.8,-12.4 Z",
    deco: {
      side: "M-4.6,-11.4 L-4.2,-15.6 L-2,-12.4 Z M2.4,-12.4 L4.2,-15.6 L5.2,-11.4 Z",
      front: "M-7.6,-10.6 L-7.9,-15.8 L-4.2,-12.2 Z M7.6,-10.6 L7.9,-15.8 L4.2,-12.2 Z",
      back: "",
    },
  };
  Object.assign(BODY, {
    // a coiled clear earpiece wire from behind the ear down into the collar (bodyguard)
    earpiece: {
      make: (F, a, g) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: a.color || "#e6e4dc", "stroke-width": 0.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), bud: el("circle", { r: 1.3, fill: a.color || "#e6e4dc", stroke: INK, "stroke-width": 0.7 }, g) }),
      draw: (o, J) => {
        if (J.view === "back") { o.ink.setAttribute("d", ""); o.col.setAttribute("d", ""); o.bud.setAttribute("opacity", 0); return; }
        const side = J.view === "side", hc = J.head.c;
        const A = add(hc, side ? [-1.6, 2.6] : [-9.2, 2.4]), B = add(J.neck, side ? [-3.2, 3.4] : [-4.6, 3]);
        const d0 = sub(B, A), Ln = Math.hypot(d0[0], d0[1]) || 1, nn = [-d0[1] / Ln, d0[0] / Ln];
        let d = `M${P(A)}`;
        for (let i = 1; i <= 14; i++) { const u = i / 14, w = i < 14 ? 1.1 * Math.sin(u * Math.PI * 7) : 0; d += ` L${P(add(add(A, mul(d0, u)), mul(nn, w)))}`; }
        o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
        o.bud.setAttribute("opacity", 1); o.bud.setAttribute("cx", n2(A[0])); o.bud.setAttribute("cy", n2(A[1]));
      },
      over: true,
    },
    // a lanyard with a fat fan of laminated passes (+ the van keys when a.keys)
    lanyard_passes: {
      make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: a.color || "#1d1d1f", "stroke-width": 1.4, "stroke-linecap": "round" }, g), cards: [a.c1 || "#f4f2ea", a.c2 || "#f2d65a", a.c3 || "#8fc3e8"].map((c) => el("path", { fill: c, stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g)), k: a.keys ? el("path", { fill: a.keyColor || "#d9b24a", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g) : null }),
      draw: (o, J) => {
        const n = J.neck, tip = add(J.sh, [J.view === "side" ? 2.4 : 0.4, 11.4]);
        if (J.view === "back") { o.cord.setAttribute("d", `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.cards.forEach((c) => c.setAttribute("d", "")); if (o.k) o.k.setAttribute("d", ""); return; }
        o.cord.setAttribute("d", `M${P(add(n, [-3.6, 0.6]))} L${P(tip)} L${P(add(n, [3.6, 0.6]))}`);
        const card = (ang, dx) => { const c = add(tip, [dx, 0]), r = ang * D2R, pt = (x, y) => P(add(c, rotP([x, y], [0, 0], r))); return `M${pt(-2.4, 0.6)} L${pt(2.4, 0.6)} L${pt(2.4, 7)} L${pt(-2.4, 7)} Z`; };
        o.cards[0].setAttribute("d", card(-16, -0.8)); o.cards[1].setAttribute("d", card(10, 0.8)); o.cards[2].setAttribute("d", card(-2, 0));
        if (o.k) { const kx = tip[0] + 2.6, ky = tip[1] + 0.4; o.k.setAttribute("d", `M${n2(kx - 1.4)},${n2(ky + 1.4)} a1.4,1.4 0 1,0 2.8,0 a1.4,1.4 0 1,0 -2.8,0 Z M${n2(kx + 0.6)},${n2(ky + 2.4)} L${n2(kx + 1.6)},${n2(ky + 2.4)} L${n2(kx + 1.6)},${n2(ky + 6.6)} L${n2(kx + 2.6)},${n2(ky + 6.6)} L${n2(kx + 2.6)},${n2(ky + 5.8)} L${n2(kx + 1.6)},${n2(ky + 5.8)} L${n2(kx + 0.6)},${n2(ky + 6.6)} Z`); }
      },
      over: true,
    },
    bow_tie: {
      make: (F, a, g) => ({ b: el("path", { fill: a.color || "#141414", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g) }),
      draw: (o, J) => {
        if (J.view === "back") { o.b.setAttribute("d", ""); return; }
        const c = add(J.neck, J.view === "side" ? [1.8, 1.6] : [0, 1.8]), w = J.view === "side" ? 1.8 : 3;
        o.b.setAttribute("d", `M${n2(c[0])},${n2(c[1])} L${n2(c[0] - w)},${n2(c[1] - 1.5)} L${n2(c[0] - w)},${n2(c[1] + 1.5)} Z M${n2(c[0])},${n2(c[1])} L${n2(c[0] + w)},${n2(c[1] - 1.5)} L${n2(c[0] + w)},${n2(c[1] + 1.5)} Z`);
      },
      over: true,
    },
    // festival glow sticks: a neon loop round the neck with a soft halo
    glow_sticks: {
      make: (F, a, g) => ({ halo: el("path", { fill: "none", stroke: a.color || "#7dff6a", "stroke-width": 4, "stroke-linecap": "round", opacity: 0.35 }, g), core: el("path", { fill: "none", stroke: a.color || "#7dff6a", "stroke-width": 1.4, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const n = J.neck, side = J.view === "side", back = J.view === "back";
        const d = side ? `M${P(add(n, [-3.6, -0.6]))} Q${P(add(n, [0.6, 6.4]))} ${P(add(n, [3.6, 0.6]))}` : back ? `M${P(add(n, [-5.4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [5.4, 0.4]))}` : `M${P(add(n, [-5.4, -0.4]))} Q${P(add(n, [0, 9]))} ${P(add(n, [5.4, -0.4]))}`;
        o.halo.setAttribute("d", d); o.core.setAttribute("d", d);
      },
      over: true,
    },
  });
  // a glass jar of amber honey with a gold lid (the singer's rider, the café box) — `jar` stays the red jam jar
  PROPS.honey_jar = (g) => {
    el("path", { d: "M-3.2,-1 L3.2,-1 L3.6,0.6 L3.6,7.4 C3.6,8.6 -3.6,8.6 -3.6,7.4 L-3.6,0.6 Z", fill: "#e0a630", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-3.4,-3 L3.4,-3 L3.4,-0.8 L-3.4,-0.8 Z", fill: "#c9a24a", stroke: INK, "stroke-width": 0.7 }, g);
    el("path", { d: "M-2.2,1.6 L-2.2,6", stroke: "#f6d27a", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
  };
  PROPS.mic_gold = (g) => {
    el("path", { d: "M-3.4,-1.2 L6.4,-1.7 L6.4,1.7 L-3.4,1.2 Z", fill: "#d9aa3a", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M6.2,-2.2 L8,-2.2 L8,2.2 L6.2,2.2 Z", fill: "#a87a1e", stroke: INK, "stroke-width": 0.6 }, g);
    el("circle", { cx: 10.4, cy: 0, r: 3, fill: "#3a3d40", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M8.2,-1.6 L12.6,1.6 M8.2,1.6 L12.6,-1.6 M10.4,-3 L10.4,3", stroke: "#6e7378", "stroke-width": 0.45 }, g);
    el("path", { d: "M-2.6,-0.5 L5,-0.8", stroke: "#f6dc8a", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
  };
  PROPS.rake = (g) => {
    pole(g, "M-6,0 L44,0", "#b08a54", 3, 1.7);
    el("path", { d: "M43,-6.4 L45.4,-6.4 L45.4,6.4 L43,6.4 Z", fill: "#9aa3aa", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M45.4,-5.6 L48.4,-5.6 M45.4,-2.8 L48.4,-2.8 M45.4,0 L48.4,0 M45.4,2.8 L48.4,2.8 M45.4,5.6 L48.4,5.6", stroke: INK, "stroke-width": 1, "stroke-linecap": "round" }, g);
  };
  PROPS.laptop = (g) => {
    el("path", { d: "M0,0 L14,0 L17,-3 L3,-3 Z", fill: "#4a4f55", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M3,-3 L17,-3 L16,-13.4 L2,-13.4 Z", fill: "#3a3f45", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M4.2,-4.2 L15.8,-4.2 L15,-12.4 L3.2,-12.4 Z", fill: "#a6d8ee", class: "h2-screen" }, g);
    el("path", { d: "M5.4,-10.6 L9,-10.6 M5.4,-8.8 L12.4,-8.8 M5.4,-7 L10.6,-7", stroke: "#3c6f8a", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
    el("path", { d: "M13.4,-13.6 L16.6,-10.8", stroke: "#c9c3b0", "stroke-width": 1.6, "stroke-linecap": "butt" }, g);
  };
  PROPS.cable_jack = (g) => {
    el("path", { d: "M-1,0 C-6,4 -4,12 2,14 C8,16 6,24 0,26", fill: "none", stroke: "#1c1c1c", "stroke-width": 1.6, "stroke-linecap": "round" }, g);
    el("path", { d: "M-1.2,-1.1 L5,-1.1 L5,1.1 L-1.2,1.1 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M5,-0.55 L9,-0.55 L9.7,0 L9,0.55 L5,0.55 Z", fill: "#d9aa3a", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g);
  };
  PROPS.gloves = (g) => {
    for (const [dx, c] of [[-2.6, "#6b8f3a"], [2.2, "#7fa848"]]) el("path", { d: `M${dx - 2.4},0 L${dx + 2.4},0 L${dx + 2.6},6 C${dx + 3},7.4 ${dx + 2.6},9.6 ${dx + 1.6},9.4 L${dx + 1.4},7.6 L${dx + 0.8},10 L${dx},7.8 L${dx - 0.8},10 L${dx - 1.4},7.6 L${dx - 2.2},9.2 C${dx - 3},8 ${dx - 2.8},6 ${dx - 2.4},0 Z`, fill: c, stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g);
  };
  PROPS.marker = (g) => {
    el("path", { d: "M-1,-0.9 L6.4,-0.9 L8.6,0 L6.4,0.9 L-1,0.9 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
    el("path", { d: "M3.4,-0.9 L3.4,0.9", stroke: "#f4f4f0", "stroke-width": 0.7 }, g);
  };
  PROPS.pass_card = (g, o) => {
    el("path", { d: "M-6,-15 L6,-15 L6,-1 L-6,-1 Z", fill: "#fbfaf4", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-6,-15 L6,-15 L6,-13 L-6,-13 Z", fill: (o && o.band) || "#c8d6e2", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M-1.6,-14.4 L1.6,-14.4", stroke: INK, "stroke-width": 0.8, "stroke-linecap": "round" }, g);
    const lines = String((o && o.text) || "").split("\n").filter(Boolean);
    if (lines.length) {
      const tg = el("g", {}, g); g.__unmirror = tg;
      const mx =Math.max(...lines.map((l) => l.length)), fs = Math.min(3.4, 10.6 / (mx * 0.62), 10.6 / (lines.length * 1.15));
      const y0 = -7.6 - ((lines.length - 1) * fs * 1.15) / 2;
      lines.forEach((ln, i) => { const t = el("text", { x: 0, y: n2(y0 + i * fs * 1.15 + fs * 0.35), "font-family": "H2Hand, 'Segoe Print', cursive", "font-weight": 700, "font-size": n2(fs), fill: "#141414", "text-anchor": "middle" }, tg); t.textContent = ln; });
    }
  };
  // ---------------------------------------------------------------- H2-E012 (police officer, prison, 2026-10-24)
  // Body: belt_cuffs (silver handcuffs hanging at the belt on the near hip), fob_watch (a nurse's white fob watch pinned on the
  // left chest), glasses_cord (reading glasses hanging on a cord on the chest), cuff_wrist (one silver handcuff locked on a wrist,
  // the open second cuff dangling; `hand` 0|1). Props: pepper_spray (a small black canister, nozzle forward — add a mist `smoke`),
  // riot_shield (a tall clear riot shield held in front of the body, screen-up), drip_stand (a steel drip stand swung like a club,
  // the wheeled base at the far end), snooker_cue (a long cue carried upright like a staff, butt on the floor), book_bag (a canvas
  // bag of library books hanging), book_bag_held (the same hugged in both hands), noodle_stack (an armful of instant-noodle packs),
  // lantern (a hurricane lantern hanging: add a warm `glow` that follows the hand), spade, bat (a wooden club bat), biscuits (a
  // packet held up), bowl (an empty tin bowl).
  Object.assign(BODY, {
    belt_cuffs: {
      make: (F, a, g) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 1.7 }, g), col: el("path", { fill: "none", stroke: a.color || "#c9cfd4", "stroke-width": 0.8 }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const c = add(add(J.hip, mul(u, -1.6)), mul(perp, side ? 1.4 : 5.6));
        const r = 2.1, c1 = add(c, [-1.4, 2.2]), c2 = add(c, [1.8, 3.4]);
        const ring = (q) => `M${n2(q[0] - r)},${n2(q[1])} a${r},${r} 0 1,0 ${n2(2 * r)},0 a${r},${r} 0 1,0 ${n2(-2 * r)},0 Z`;
        const d = `${ring(c1)} ${ring(c2)} M${P(add(c1, [r * 0.7, 0.2]))} L${P(add(c2, [-r * 0.7, -0.2]))}`;
        o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
      },
      over: true,
    },
    fob_watch: {
      make: (F, a, g) => ({ clip: el("path", { fill: "none", stroke: INK, "stroke-width": 0.8, "stroke-linecap": "round" }, g), face: el("circle", { r: 2, fill: a.color || "#fbfaf4", stroke: INK, "stroke-width": 0.9 }, g), hands: el("path", { fill: "none", stroke: INK, "stroke-width": 0.5, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        if (J.view === "back") { o.clip.setAttribute("d", ""); o.face.setAttribute("opacity", 0); o.hands.setAttribute("d", ""); return; }
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const top = add(add(J.sh, mul(u, -2.4)), mul(perp, side ? 2.6 : 3.6)), c = add(top, mul(u, -3.4));
        o.clip.setAttribute("d", `M${P(top)} L${P(add(c, mul(u, 2)))}`);
        o.face.setAttribute("opacity", 1); o.face.setAttribute("cx", n2(c[0])); o.face.setAttribute("cy", n2(c[1]));
        o.hands.setAttribute("d", `M${P(c)} L${P(add(c, [0, -1.3]))} M${P(c)} L${P(add(c, [0.9, 0.3]))}`);
      },
      over: true,
    },
    glasses_cord: {
      make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: a.color || "#2b2b2b", "stroke-width": 0.8, "stroke-linecap": "round" }, g), gl: el("path", { fill: "#e9eef2", "fill-opacity": 0.55, stroke: INK, "stroke-width": 0.9 }, g) }),
      draw: (o, J) => {
        const n = J.neck;
        if (J.view === "back") { o.cord.setAttribute("d", `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.gl.setAttribute("d", ""); return; }
        const tip = add(J.sh, [J.view === "side" ? 2.6 : 0.4, 8.8]), L = add(tip, [-2, 0.4]), R = add(tip, [2, 0.4]), r = 1.7;
        o.cord.setAttribute("d", `M${P(add(n, [-3.8, 0.6]))} L${P(add(L, [-r, -0.6]))} M${P(add(n, [3.8, 0.6]))} L${P(add(R, [r, -0.6]))} M${P(add(L, [r, -0.3]))} L${P(add(R, [-r, -0.3]))}`);
        const ring = (q) => `M${n2(q[0] - r)},${n2(q[1])} a${r},${r * 0.85} 0 1,0 ${n2(2 * r)},0 a${r},${r * 0.85} 0 1,0 ${n2(-2 * r)},0 Z`;
        o.gl.setAttribute("d", ring(L) + " " + ring(R));
      },
      over: true,
    },
    cuff_wrist: {
      make: (F, a, g) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, g), col: el("path", { fill: "none", stroke: a.color || "#c9cfd4", "stroke-width": 0.75, "stroke-linecap": "round" }, g) }),
      draw: (o, J, a) => {
        const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], p = lerpP(e, h, 0.82);
        const dx = h[0] - e[0], dy = h[1] - e[1], l = Math.hypot(dx, dy) || 1, ax = [dx / l, dy / l], nx = [-ax[1], ax[0]];
        const a1 = add(p, mul(nx, 1.9)), a2 = add(p, mul(nx, -1.9));
        const hang = add(p, [0.4, 4.2]), q = add(hang, [0.6, 2.6]);
        const d = `M${P(a1)} Q${P(add(p, mul(ax, 1.6)))} ${P(a2)} Q${P(add(p, mul(ax, -1.6)))} ${P(a1)} M${P(add(p, [0, 1.4]))} L${P(hang)} M${P(add(q, [-2, -0.6]))} C${P(add(q, [-2.2, 2.4]))} ${P(add(q, [2.2, 2.4]))} ${P(add(q, [2, -0.4]))}`;
        o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
      },
      over: true,
    },
  });
  PROPS.pepper_spray = (g) => {
    el("path", { d: "M-2.8,-1.6 L5,-1.6 L5,1.6 L-2.8,1.6 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M0.6,-1.6 L2,-1.6 L2,1.6 L0.6,1.6 Z", fill: "#f2c81b" }, g);
    el("path", { d: "M5,-1.2 L6.8,-1.2 L6.8,1.2 L5,1.2 Z", fill: "#d33a2c", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M5.6,1.2 L6.4,1.2 L6.4,2.6 L5.6,2.6 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.4 }, g);
  };
  PROPS.riot_shield = (g) => {
    el("path", { d: "M-1,-36 L13,-34 L13,24 L-1,27 Z", fill: "#cfe4ee", "fill-opacity": 0.42, stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }, g);
    el("path", { d: "M1.4,-31 L10.6,-29.6 M1.4,-26 L4.6,-25.6", stroke: "#ffffff", "stroke-width": 1, "stroke-linecap": "round", opacity: 0.85 }, g);
    el("path", { d: "M-1,-1.6 L3,-1.6 L3,1.6 L-1,1.6 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.6 }, g);
  };
  PROPS.drip_stand = (g) => {
    pole(g, "M0,-10 L0,44", "#c9cfd4", 1.9, 1);
    el("path", { d: "M-3.6,-10 L3.6,-10 M-3.6,-10 C-5,-11.6 -4.6,-13 -3.2,-12.6 M3.6,-10 C5,-11.6 4.6,-13 3.2,-12.6", fill: "none", stroke: INK, "stroke-width": 1, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,44 L-6,48 M0,44 L6,48 M0,44 L0,49", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
    for (const [x, y] of [[-6.4, 48.6], [6.4, 48.6], [0, 50]]) el("circle", { cx: x, cy: y, r: 1.1, fill: "#2b2b2b", stroke: INK, "stroke-width": 0.5 }, g);
  };
  // H2-E018 v05 (teacher, 2026-11-06): the signature pair. safety_screen = the clear safety screen off the chemistry demo bench,
  // as wide as his chest, held up in front by a handle on its back (CARRY upright, like riot_shield but half the height, with a
  // dark weighted foot bar); lab_point = the steel rod of the tallest lab stand ground to a point, ≈ his arm span: along the
  // forearm, a short butt behind the fist, the long rod and its point beyond (arm forward = a thrust).
  PROPS.safety_screen = (g) => {
    el("path", { d: "M-1,-21 L15,-19.4 L15,9.4 L-1,11 Z", fill: "#d6eaf2", "fill-opacity": 0.4, stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1,8 L15,6.6 L15,9.4 L-1,11 Z", fill: "#2a2c30", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M1.6,-16.6 L12.4,-15.4 M1.6,-12 L5,-11.7", stroke: "#ffffff", "stroke-width": 1, "stroke-linecap": "round", opacity: 0.85 }, g);
    el("path", { d: "M-1,-1.8 L2.6,-1.8 L2.6,1.8 L-1,1.8 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.6 }, g);
  };
  PROPS.lab_point = (g) => {
    pole(g, "M0,-9 L0,50", "#9aa1a7", 1.9, 0.8);
    el("path", { d: "M-0.95,50 L0,56.5 L0.95,50 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
    el("path", { d: "M0.35,30 L0.35,49", stroke: "#ffffff", "stroke-width": 0.5, opacity: 0.7 }, g);
  };
  PROPS.snooker_cue = (g) => {
    el("path", { d: "M-1.6,46 L1.6,46 L0.6,-34 L-0.6,-34 Z", fill: "#c9a46a", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.6,46 L1.6,46 L1.3,22 L-1.3,22 Z", fill: "#3b2414", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M-0.6,-34 L0.6,-34 L0.6,-35.4 L-0.6,-35.4 Z", fill: "#3f78c2" }, g);
  };
  const bookBag = (g, y0) => {
    el("path", { d: `M-3.4,0.4 C-3.6,${n2(y0 - 2)} -6,${n2(y0 - 1)} -6,${n2(y0 + 1)} M3.4,0.4 C3.6,${n2(y0 - 2)} 6,${n2(y0 - 1)} 6,${n2(y0 + 1)}`, fill: "none", stroke: "#8f7f58", "stroke-width": 1.1, "stroke-linecap": "round" }, g);
    [["#7a2a2a", -5.4, 2.6], ["#2f5a8a", -1.8, 3.4], ["#3f7a4a", 1.6, 2.2]].forEach(([c, x, h]) => el("path", { d: `M${x},${n2(y0 + 1)} L${x + 3},${n2(y0 + 1)} L${x + 3},${n2(y0 + 1 - h)} L${x},${n2(y0 + 1 - h)} Z`, fill: c, stroke: INK, "stroke-width": 0.6 }, g));
    el("path", { d: `M-7,${n2(y0 + 1)} L7,${n2(y0 + 1)} L7.4,${n2(y0 + 14)} L-7.4,${n2(y0 + 14)} Z`, fill: "#d6c59b", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
  };
  PROPS.book_bag = (g) => bookBag(g, 5);
  PROPS.book_bag_held = (g) => bookBag(g, -7);
  PROPS.noodle_stack = (g) => {
    [["#f2a33a", -4], ["#e5532f", 0], ["#f2d23a", 4]].forEach(([c, y]) => el("path", { d: `M-9,${y - 2} L9,${y - 2} L9,${y + 2} L-9,${y + 2} Z`, fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g));
    el("path", { d: "M-6,-4 L6,-4 M-6,0 L6,0 M-6,4 L6,4", stroke: "#fbf3dc", "stroke-width": 0.6, "stroke-dasharray": "1.4 1.2" }, g);
  };
  PROPS.lantern = (g) => {
    el("path", { d: "M-3,1.6 C-3,-1.6 3,-1.6 3,1.6", fill: "none", stroke: INK, "stroke-width": 0.8 }, g);
    el("path", { d: "M-3.4,1.6 L3.4,1.6 L2.6,3.4 L-2.6,3.4 Z", fill: "#5a5f64", stroke: INK, "stroke-width": 0.7 }, g);
    el("path", { d: "M-2.6,3.4 C-4.6,5.6 -4.6,9.6 -2.6,11.4 L2.6,11.4 C4.6,9.6 4.6,5.6 2.6,3.4 Z", fill: "#ffd27a", stroke: INK, "stroke-width": 0.8 }, g);
    el("path", { d: "M0,6 L0,9.4", stroke: "#e2762a", "stroke-width": 1.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M-3.4,11.4 L3.4,11.4 L3.4,13 L-3.4,13 Z", fill: "#5a5f64", stroke: INK, "stroke-width": 0.7 }, g);
  };
  PROPS.spade = (g) => {
    pole(g, "M-4,0 L38,0", "#a07a48", 2.6, 1.5);
    el("path", { d: "M-4,-3 L-9,-3 L-9,3 L-4,3 M-9,-3 L-9,3", fill: "none", stroke: INK, "stroke-width": 1.2 }, g);
    el("path", { d: "M37,-4.6 L48,-4.2 C50,-3 50,3 48,4.2 L37,4.6 Z", fill: "#9aa3aa", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
  };
  PROPS.bat = (g) => {
    el("path", { d: "M-3,-1 L14,-1.4 L38,-2.8 C41,-2.8 41,2.8 38,2.8 L14,1.4 L-3,1 Z", fill: "#c49a5e", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.4,-1.6 L-3,-1.6 L-3,1.6 L-4.4,1.6 Z", fill: "#3b2414", stroke: INK, "stroke-width": 0.6 }, g);
  };
  PROPS.biscuits = (g) => {
    el("path", { d: "M-4.2,-11 L4.2,-11 L4.6,0 L-4.6,0 Z", fill: "#2f5fa8", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    for (const y of [-8.4, -5.4, -2.4]) el("circle", { cx: 0, cy: y, r: 1.6, fill: "#e8c98a", stroke: INK, "stroke-width": 0.5 }, g);
  };
  PROPS.bowl = (g) => {
    el("path", { d: "M-6,-1 L6,-1 C5.4,3.6 -5.4,3.6 -6,-1 Z", fill: "#b8bfc5", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.6,0 L4.6,0", stroke: "#e2e6e8", "stroke-width": 0.6 }, g);
  };
  SPECIES.pigeon = { bird: true, legU: 2.4, legL: 3.4, bl: 12, bh: 7.6, lw: 1, body: "#8e959e", headFill: "#6d7880", train: "#5e646b", wing: "#7b838c", wingFar: "#5e646b", neckLen: 4, neckW: 3.6, trainLen: 9, trainW: 0.55, stride: 6, crest: false, spots: false, facePatch: false };

  // ---------------------------------------------------------------- H2-E011 (train conductor, Ardmoor Central, 2026-10-24)
  // Hair: side_plait (women's set v2: one seamless outline — a smooth cap with a side parting and ONE long plait over the near
  // shoulder down to the chest; back view: the plait's root running over the shoulder), afro (a big round afro, soft bumpy edge).
  // Facewear: sideburns (bushy mutton chops ear → jaw, no moustache, no chin beard; drawn under the eyes/mouth like the beard).
  // Headwear: conductor_cap (flat-topped peaked railway cap: crown `color`, straight `band`, short glossy black `peak`).
  // Body: hoops (big silver hoop earrings, ride on the head), pocket_watch (silver watch on a chain looped from the coat front at
  // the waist; `lace: true` = on a black bootlace round the neck), dog_in_coat (a small brown terrier's head peeking out of the
  // coat front), shorts, shoulder_bag (commuter bag on a strap across the body). Props: signal_lamp (`light`), points_crank
  // (+ cycle `crank`, pose `carry_shoulder`), ladle, spray_can (`color`, `spray`), flare, track_maps, trolley (free floor prop,
  // pose `push_trolley`), crisps, bottle_water. Species terrier (+ animal pose / cycle `bark`).
  const braid = (A, B, P1, P2, P3, w0, w1, n, end) => {
    // a plait from its root A→B (two points ON the hair outline) along the cubic mid(A,B)→P1→P2→P3; returns the outline commands
    // from B (already the current point) down one edge, round the tip and back up the other edge to A, + the braid lines
    const P0 = lerpP(A, B, 0.5);
    const at = (u) => { const v = 1 - u; return [v * v * v * P0[0] + 3 * v * v * u * P1[0] + 3 * v * u * u * P2[0] + u * u * u * P3[0], v * v * v * P0[1] + 3 * v * v * u * P1[1] + 3 * v * u * u * P2[1] + u * u * u * P3[1]]; };
    const nrm = (u) => { const a = at(Math.max(0, u - 0.01)), b = at(Math.min(1, u + 0.01)), d = sub(b, a), l = Math.hypot(d[0], d[1]) || 1; return [-d[1] / l, d[0] / l]; };
    const wd = (u) => lerp(w0, w1, u), sB = Math.sign((B[0] - P0[0]) * nrm(0)[0] + (B[1] - P0[1]) * nrm(0)[1]) || 1;
    const ed = (u, s, k) => add(at(u), mul(nrm(u), s * wd(u) * k));
    let d = "", lines = "";
    for (let k = 0; k < n; k++) { const u1 = (k + 1) / n, um = (k + 0.5) / n; d += ` Q${P(ed(um, sB, 1.22))} ${P(ed(u1, sB, k === n - 1 && end !== "blunt" ? 0.55 : 0.8))}`; }
    if (end === "blunt") d += ` Q${P(add(at(1), mul(sub(at(1), at(0.94)), 0.9)))} ${P(ed(1, -sB, 0.8))}`;
    else {
      // a thin band and a little tuft at the tip
      const t0 = at(1), dir = sub(at(1), at(0.95)), dl = Math.hypot(dir[0], dir[1]) || 1, f = [dir[0] / dl, dir[1] / dl], nn = nrm(1), w = wd(1);
      const tp = (a, b) => P(add(add(t0, mul(f, a)), mul(nn, b * w)));
      d += ` L${tp(1.2, sB * 0.5)} L${tp(3.6, sB * 0.95)} L${tp(3, sB * 0.3)} L${tp(4.2, 0)} L${tp(3, -sB * 0.3)} L${tp(3.6, -sB * 0.95)} L${tp(1.2, -sB * 0.5)} L${P(ed(1, -sB, 0.55))}`;
      lines += ` M${tp(0.4, sB * 0.62)} L${tp(0.4, -sB * 0.62)} M${tp(1.2, sB * 0.5)} L${tp(1.2, -sB * 0.5)}`;
    }
    for (let k = n - 1; k >= 0; k--) { const u0 = k / n, um = (k + 0.5) / n; d += ` Q${P(ed(um, -sB, 1.22))} ${k === 0 ? P(A) : P(ed(u0, -sB, 0.8))}`; }
    // braid lines: a chevron at every pinch, pointing down the plait, and a short twist stroke inside each lobe
    for (let k = 1; k < n + (end === "blunt" ? 0 : 0); k++) { const u = k / n; lines += ` M${P(ed(u, sB, 0.8))} Q${P(add(at(u + 0.35 / n), mul(nrm(u), sB * wd(u) * 0.2)))} ${P(at(u + 0.42 / n))} Q${P(add(at(u + 0.35 / n), mul(nrm(u), -sB * wd(u) * 0.2)))} ${P(ed(u, -sB, 0.8))}`; }
    return { d, lines };
  };
  {
    const sd = braid([-9, 4.36], [-5.4, 1.2], [-6.6, 10.4], [0.4, 11.4], [4.8, 26], 2.4, 1.55, 6);
    const fr = braid([7.0, -0.4], [10.3, 2.2], [10.8, 8.4], [8.4, 12.4], [5.6, 26.6], 2.4, 1.55, 6);
    const bk = braid([-4.4, 8.98], [1.4, 9.9], [-1.4, 13.4], [-6.4, 12.6], [-10.2, 13.6], 2.7, 2.5, 2, "blunt");
    HAIR.side_plait = {
      side: "M-9.8,2 C-11.6,-6.6 -6,-12.6 0.6,-12.2 C6.6,-12 10.8,-8.6 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.4 -4.4,-2.6 C-4.8,-1.2 -5.1,0 -5.4,1.2" + sd.d + " A10,10 0 0,1 -9.8,2 Z",
      front: "M-9.8,1.6 C-11.8,-6.4 -6.6,-12.8 0,-12.8 C6.6,-12.8 11.8,-6.4 10.3,2.2" + fr.d + " C7.6,-4.4 4.6,-7.2 -1.2,-7.8 C-2.4,-8 -3,-8.8 -3.4,-9.8 C-3.8,-7.8 -5.4,-6.8 -6.8,-5.4 C-8.4,-3.6 -9.4,-1.4 -9.8,1.6 Z",
      back: "M-10,1 C-11,-8 -6,-12.8 0,-12.8 C6,-12.8 11,-8 10,1 A10,10 0 0,1 1.4,9.9" + bk.d + " A10,10 0 0,1 -10,1 Z",
      lines: {
        side: "M0.6,-12.2 C-3.4,-11 -6.4,-7.6 -7.8,-2.4 M4.6,-11.4 C1.4,-10.4 -1.4,-8.6 -2.8,-5.8" + sd.lines,
        front: "M-3.4,-9.8 L-3.6,-12.6 M-2.6,-9.2 C1,-10.4 5.6,-9.4 8.4,-5.6 M-1.4,-10.6 C2.6,-11.8 7.2,-10 9.6,-5.2" + fr.lines,
        back: "M0,-12.6 C-1,-6 -2.4,0 -1.6,8.8 M-6,-11 C-7.6,-5 -7.8,0 -6.6,5.4 M6,-11 C7.4,-5 7.6,0 6,6.4" + bk.lines,
      },
    };
  }
  // afro: a big round cloud of hair, one outline with a soft scalloped edge (≈ 1.5 × the head), the face left open
  {
    const sc = (cx, cy, rx, ry, a0, a1, n) => { let d = ""; for (let k = 1; k <= n; k++) { const a = (a0 + (a1 - a0) * (k / n)) * D2R, p = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], ch = (Math.abs(a1 - a0) * D2R / n) * (rx + ry) / 2; d += ` A${n2(ch * 0.62)},${n2(ch * 0.62)} 0 0,1 ${P(p)}`; } return d; };
    const pt = (cx, cy, rx, ry, a) => P([cx + rx * Math.cos(a * D2R), cy + ry * Math.sin(a * D2R)]);
    HAIR.afro = {
      side: `M-6.2,7.4 C-8.2,8.2 -10,7.8 ${pt(-4, -6.4, 15.4, 14.4, 120)}` + sc(-4, -6.4, 15.4, 14.4, 120, 352, 15) + " C11.8,-6.8 11.2,-4.6 9.8,-3.6 C7.8,-5.4 5,-5.8 2.6,-5.4 C0.4,-5 -1.8,-3.6 -2.6,-1.2 C-3.2,1 -3.6,3.4 -4.4,5.4 C-4.9,6.4 -5.4,7 -6.2,7.4 Z",
      front: `M-10.4,3.4 C-11.6,3.2 -12.8,2.4 ${pt(0, -6.4, 15.8, 14.4, 147)}` + sc(0, -6.4, 15.8, 14.4, 147, 393, 17) + " C12.8,2.4 11.6,3.2 10.4,3.4 C10.2,0 9.6,-3 8,-4.8 C4.6,-7.2 -4.6,-7.2 -8,-4.8 C-9.6,-3 -10.2,0 -10.4,3.4 Z",
      back: `M-10.4,6.4 C-12.4,5.6 -13.4,4 ${pt(0, -6.4, 15.8, 14.4, 140)}` + sc(0, -6.4, 15.8, 14.4, 140, 400, 18) + " C13.4,4 12.4,5.6 10.4,6.4 C6,9.4 -6,9.4 -10.4,6.4 Z",
      lines: {
        side: "M-12,-8 c1,-1.4 2.6,-1.2 3,0.2 M-6.4,-16 c1,-1.4 2.6,-1.2 3,0.2 M2.4,-14.6 c1,-1.4 2.6,-1.2 3,0.2 M-13.4,0 c1,-1.4 2.6,-1.2 3,0.2 M-8,-3.6 c1,-1.4 2.6,-1.2 3,0.2 M-1.4,-9.6 c1,-1.4 2.6,-1.2 3,0.2",
        front: "M-11,-10 c1,-1.4 2.6,-1.2 3,0.2 M-2.6,-16.6 c1,-1.4 2.6,-1.2 3,0.2 M7,-11.6 c1,-1.4 2.6,-1.2 3,0.2 M-13.2,-1.6 c1,-1.4 2.6,-1.2 3,0.2 M10.6,-2.6 c1,-1.4 2.6,-1.2 3,0.2 M2.6,-10.6 c1,-1.4 2.6,-1.2 3,0.2",
        back: "M-11,-10 c1,-1.4 2.6,-1.2 3,0.2 M-2.6,-16.6 c1,-1.4 2.6,-1.2 3,0.2 M7,-11.6 c1,-1.4 2.6,-1.2 3,0.2 M-13.2,-1.6 c1,-1.4 2.6,-1.2 3,0.2 M10.6,-2.6 c1,-1.4 2.6,-1.2 3,0.2 M-3,-4 c1,-1.4 2.6,-1.2 3,0.2 M4,2 c1,-1.4 2.6,-1.2 3,0.2",
      },
    };
  }
  // mutton-chop sideburns: from the temple down the cheek to the jaw line, tufted edges; never a moustache or a chin beard
  {
    // a chop = a smooth inner edge (top → bottom, Catmull-Rom) + a tufted outer edge (bottom → top, small outward arcs)
    const cr = (pts) => { let d = ""; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; d += ` C${P(add(p1, mul(sub(p2, p0), 1 / 6)))} ${P(sub(p2, mul(sub(p3, p1), 1 / 6)))} ${P(p2)}`; } return d; };
    const tuft = (pts, sw) => { let d = ""; for (let i = 1; i < pts.length; i++) { const ch = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); d += ` A${n2(ch * 0.6)},${n2(ch * 0.6)} 0 0,${sw} ${P(pts[i])}`; } return d; };
    const chop = (inner, outer, mir) => { const m = (q) => (mir ? [-q[0], q[1]] : q), I = inner.map(m), O = outer.map(m); return `M${P(I[0])}` + cr(I) + tuft([I[I.length - 1], ...O, I[0]], mir ? 0 : 1) + " Z"; };
    const fIn = [[-9.4, -2.2], [-8.2, 0.2], [-6.2, 2.8], [-4.4, 5.2], [-3.3, 7.2], [-3.4, 9.2]], fOut = [[-4.8, 10.8], [-6.8, 11.2], [-8.8, 10.2], [-10.6, 8.4], [-11.6, 6.2], [-11.8, 3.8], [-11.2, 1.4], [-10.4, -0.8]];
    const sIn = [[-2.6, -2.4], [-1.6, 0], [-0.2, 2.6], [1, 5.2], [1.7, 7.6], [1.8, 9.8]], sOut = [[0.2, 11.2], [-1.8, 11.6], [-3.8, 11.2], [-5.6, 10], [-6.8, 8.2], [-6.9, 6], [-6.2, 3.8], [-5.2, 1.6], [-4.2, -0.6]];
    FACEWEAR.sideburns = {
      side: chop(sIn, sOut, false),
      front: chop(fIn, fOut, false) + " " + chop(fIn, fOut, true),
      back: "M-9.9,-1.2 C-11.4,1 -12,4 -11.2,7 L-10.2,8.8 L-9.6,7.4 C-9.8,4.8 -9.8,2 -9.4,-0.6 Z M9.9,-1.2 C11.4,1 12,4 11.2,7 L10.2,8.8 L9.6,7.4 C9.8,4.8 9.8,2 9.4,-0.6 Z",
      under: true, fill: "#dcd9d0", patch: [0.5, 0.4],
    };
  }


  // conductor's cap: a flat crown a little wider than the head, a straight band (`band`), a short black glossy peak (`peak`)
  HEADWEAR.conductor_cap = {
    fill: "#6e1f2e",
    side: "M-10.8,-7 L-11.7,-13.4 C-11.8,-14.4 -11.1,-14.9 -10.1,-14.9 L10.6,-15.6 C11.8,-15.6 12.4,-15 12.2,-14 L11,-7.6 Z",
    front: "M-10.9,-7.2 L-12.3,-13.8 C-12.5,-15 -11.4,-15.6 0,-15.6 C11.4,-15.6 12.5,-15 12.3,-13.8 L10.9,-7.2 Z",
    back: "M-10.9,-7 L-12.3,-13.6 C-12.5,-14.8 -11.4,-15.4 0,-15.4 C11.4,-15.4 12.5,-14.8 12.3,-13.6 L10.9,-7 Z",
    band: { side: "M-10.7,-3.4 L10.5,-4 L11,-7.6 L-10.8,-7 Z", front: "M-10.9,-3.6 L10.9,-3.6 L10.9,-7.4 L-10.9,-7.4 Z", back: "M-10.9,-3.2 L10.9,-3.2 L10.9,-7.2 L-10.9,-7.2 Z" },
    peak: { side: "M9.4,-4.4 L15.4,-3.1 C15.8,-1.8 12.4,-1.3 9.3,-2.3 Z", front: "M-10,-3.8 C-5,-0.4 5,-0.4 10,-3.8 C5,-5 -5,-5 -10,-3.8 Z", back: "" },
    peakHi: { side: "M10.8,-3.5 L14,-2.8", front: "M-5.6,-2.4 C-2,-1.6 2,-1.6 5.6,-2.4", back: "" },
  };

  // the terrier's head (species terrier, dog_in_coat): local frame facing right, origin = the back of the skull
  const terrierHead = (h, col, dark, o) => {
    const ink = { stroke: INK, "stroke-width": (o && o.lw) || 1.1, "stroke-linejoin": "round" };
    el("path", { d: "M-2.6,-3 L-3.2,-7.6 L-0.8,-4 Z", fill: dark, ...ink }, h);
    const mouthIn = el("path", { d: "M2.4,0.8 L7.4,-0.8 L6.2,3.6 Z", fill: "#5a2b2b", stroke: INK, "stroke-width": 0.5, opacity: 0 }, h);
    const jaw = el("g", {}, h);
    el("path", { d: "M2.4,0.4 L6.8,-0.3 C7.2,0.8 6.6,1.5 5.8,1.7 L6.5,3.3 L5.4,2.6 L4.8,4.2 L4,2.8 L3.2,4 L2.8,2.5 C2.2,2.3 2.2,1.4 2.4,0.4 Z", fill: col, ...ink, "stroke-width": 0.9 }, jaw);
    el("path", { d: "M-3.4,0.8 C-4,-2.8 -2.2,-4.8 0.6,-4.8 C2.6,-4.8 3.4,-3.8 4,-2.9 L6.6,-2.4 C7.6,-2.2 7.8,-1 7.2,-0.3 L3.8,0.9 C1.4,2.2 -2.6,2.9 -3.4,0.8 Z", fill: col, ...ink }, h);
    el("path", { d: "M4,-2.7 C4.8,-2 5.8,-1.8 6.6,-2.2", fill: "none", stroke: dark, "stroke-width": 0.7, "stroke-linecap": "round" }, h);
    el("path", { d: "M-1.6,-3.9 L-1.1,-8.6 L1.7,-4.6 Z", fill: col, ...ink }, h);
    el("path", { d: "M-0.9,-5 L-0.8,-7.2 L0.5,-5.2 Z", fill: dark, stroke: "none" }, h);
    el("ellipse", { cx: 7.3, cy: -1.4, rx: 1.05, ry: 0.9, fill: INK }, h);
    el("path", { d: "M0.4,-3.6 L2.8,-3.2", fill: "none", stroke: INK, "stroke-width": 0.8, "stroke-linecap": "round" }, h);
    const eye = el("g", { transform: "translate(1.7,-2) scale(0.8)" }, h);
    const ew = el("circle", { r: 1.25, fill: "#f4f1e8", stroke: INK, "stroke-width": 0.5 }, eye), pupil = el("ellipse", { rx: 0.65, ry: 0.85, fill: INK }, eye);
    return { jaw, mouthIn, eye: { e: eye, p: pupil, w: ew } };
  };

  // the same dog seen face-on (front view of dog_in_coat)
  const terrierFace = (h, col, dark) => {
    const ink = { stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" };
    el("path", { d: "M-2.6,-3 L-4.2,-8.4 L-0.6,-4 Z M2.6,-3 L4.2,-8.4 L0.6,-4 Z", fill: col, ...ink }, h);
    el("path", { d: "M-2.6,-4.6 L-3.4,-7 L-1.6,-4.6 Z M2.6,-4.6 L3.4,-7 L1.6,-4.6 Z", fill: dark, stroke: "none" }, h);
    el("path", { d: "M-4.2,-0.6 C-4.4,-3.6 -2.4,-5 0,-5 C2.4,-5 4.4,-3.6 4.2,-0.6 C4,1.4 3.4,2.4 2.6,3 L2,4.4 L1.2,3.4 L0.4,4.8 L-0.4,3.4 L-1.2,4.4 L-2,3 C-3.4,2.4 -4,1.4 -4.2,-0.6 Z", fill: col, ...ink }, h);
    el("ellipse", { cx: -1.6, cy: -1.2, rx: 0.6, ry: 0.75, fill: INK }, h); el("ellipse", { cx: 1.6, cy: -1.2, rx: 0.6, ry: 0.75, fill: INK }, h);
    el("ellipse", { cx: 0, cy: 1.1, rx: 1.05, ry: 0.8, fill: INK }, h);
  };
  const jacketOf = (F) => ((F.spec.body || []).find((b) => b.type === "jacket" || b.type === "waistcoat" || b.type === "police_vest") || {}).color;
  Object.assign(BODY, {
    // big silver hoop earrings hanging from the visible ear (side: one, front/back: both). They ride on the head: drawn in the
    // head group (over hair and headwear) so they turn with it.
    hoops: {
      make: (F, a, g) => { const hg = el("g", {}, g), c = a.color || "#c9ccd1"; return { hg, rings: [0, 1].map(() => ({ ink: el("circle", { r: 3, fill: "none", stroke: INK, "stroke-width": 2.1 }, hg), col: el("circle", { r: 3, fill: "none", stroke: c, "stroke-width": 1.05 }, hg), hi: el("path", { fill: "none", stroke: "#f6f7f8", "stroke-width": 0.45, "stroke-linecap": "round" }, hg) })) }; },
      draw: (o, J, a, st, F) => {
        if (F && o.hg.parentNode !== F.head) F.head.appendChild(o.hg);
        const r = a.r || 2.7, side = J.view === "side", cs = side ? [[-2.6, 6.6 + r]] : [[-9.8, 4.2 + r], [9.8, 4.2 + r]];
        o.rings.forEach((q, i) => {
          const c = cs[i]; [q.ink, q.col].forEach((e) => { e.setAttribute("opacity", c ? 1 : 0); if (c) { e.setAttribute("cx", n2(c[0])); e.setAttribute("cy", n2(c[1])); e.setAttribute("r", n2(r)); } });
          q.hi.setAttribute("d", c ? `M${n2(c[0] - r * 0.72)},${n2(c[1] + r * 0.3)} A${n2(r)},${n2(r)} 0 0,0 ${n2(c[0] - r * 0.1)},${n2(c[1] + r * 0.99)}` : "");
        });
      },
      over: true,
    },
    // silver pocket watch: on a chain looped from a coat button to the watch hanging at the waist; lace: true = on a black
    // bootlace round the neck, the watch on the chest
    pocket_watch: {
      make: (F, a, g) => { const c = a.color || "#c9ccd1"; return { chInk: el("path", { fill: "none", stroke: INK, "stroke-width": 1.9, "stroke-linecap": "round" }, g), ch: el("path", { fill: "none", stroke: a.lace ? (a.laceColor || "#a07c52") : "#e2e5e8", "stroke-width": 1.05, "stroke-linecap": "round", "stroke-dasharray": a.lace ? "" : "1.1 0.45" }, g), bow: el("path", { fill: "none", stroke: INK, "stroke-width": 0.7 }, g), w: el("circle", { r: 2.3, fill: c, stroke: INK, "stroke-width": 0.9 }, g), dial: el("circle", { r: 1.55, fill: "#f6f4ec", stroke: "#8e959b", "stroke-width": 0.35 }, g), hands: el("path", { fill: "none", stroke: INK, "stroke-width": 0.45, "stroke-linecap": "round" }, g) }; },
      draw: (o, J, a) => {
        const hide = J.view === "back";
        [o.w, o.dial].forEach((e) => e.setAttribute("opacity", hide ? 0 : 1));
        if (hide) { const bd = a.lace ? `M${P(add(J.neck, [-4, 0.4]))} Q${P(add(J.neck, [0, -1.6]))} ${P(add(J.neck, [4, 0.4]))}` : ""; o.ch.setAttribute("d", bd); o.chInk.setAttribute("d", bd); o.bow.setAttribute("d", ""); o.hands.setAttribute("d", ""); return; }
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        let top, d;
        if (a.lace) { const n = J.neck; top = add(J.sh, [side ? 2.6 : 0.6, 10.4]); d = `M${P(add(n, [-3.6, 0.6]))} L${P(top)} L${P(add(n, [3.6, 0.6]))}`; }
        else {
          const A = add(lerpP(J.sh, J.hip, 0.5), mul(perp, side ? 4.6 : 1.4)), wx = add(lerpP(J.sh, J.hip, 0.86), mul(perp, side ? 6.4 : 3.6));
          top = wx; d = `M${P(A)} Q${P(add(lerpP(A, wx, 0.5), mul(perp, side ? -1.8 : -2.6)))} ${P(wx)}`;
        }
        o.ch.setAttribute("d", d); o.chInk.setAttribute("d", d);
        const c = [top[0], top[1] + 3.2];
        o.bow.setAttribute("d", `M${n2(c[0] - 0.5)},${n2(c[1] - 2.3)} L${n2(c[0] - 0.5)},${n2(c[1] - 3)} L${n2(c[0] + 0.5)},${n2(c[1] - 3)} L${n2(c[0] + 0.5)},${n2(c[1] - 2.3)} M${n2(c[0])},${n2(c[1] - 3)} L${n2(c[0])},${n2(c[1] - 3.3)}`);
        [o.w, o.dial].forEach((e) => { e.setAttribute("cx", n2(c[0])); e.setAttribute("cy", n2(c[1])); });
        o.hands.setAttribute("d", `M${P(c)} L${n2(c[0])},${n2(c[1] - 1.1)} M${P(c)} L${n2(c[0] + 0.8)},${n2(c[1] + 0.4)}`);
      },
      over: true,
    },
    // a small brown terrier's head peeking out of the coat front at chest height (a coat-coloured lapel over its neck)
    dog_in_coat: {
      make: (F, a, g) => {
        const col = a.color || "#8a5a33", dark = a.dark || "#5a3a22", coat = a.coat || jacketOf(F) || "#b08a5a";
        const side = el("g", {}, g), front = el("g", {}, g);
        const sh = el("g", {}, side), fh = el("g", {}, front);
        const hd = terrierHead(sh, col, dark, { lw: 1 }); terrierFace(fh, col, dark);
        const lap = el("path", { fill: coat, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
        return { side, front, sh, fh, hd, lap };
      },
      draw: (o, J, a, st) => {
        const v = J.view, u = J.up, perp = [-u[1], u[0]], rot = Math.atan2(u[0], -u[1]) / D2R, k = a.scale || 0.72;
        o.side.setAttribute("opacity", v === "side" ? 1 : 0); o.front.setAttribute("opacity", v === "front" ? 1 : 0);
        if (v === "back") { o.lap.setAttribute("d", ""); return; }
        const bl = blink("dogcoat", (st && st.t) || 0);
        o.hd.eye.p.setAttribute("ry", n2(0.85 * (1 - bl * 0.9)));
        if (v === "side") {
          const p = add(lerpP(J.sh, J.hip, 0.3), mul(perp, 4.4));
          o.sh.setAttribute("transform", `translate(${P(p)}) rotate(${n2(rot - 8)}) scale(${n2(k)})`);
          const q = add(lerpP(J.sh, J.hip, 0.42), mul(perp, 3.6));
          o.lap.setAttribute("d", `M${P(add(q, mul(u, 4.4)))} C${P(add(add(q, mul(u, 2.6)), mul(perp, 2.6)))} ${P(add(add(q, mul(u, -1.6)), mul(perp, 2.4)))} ${P(add(q, mul(u, -3.4)))} L${P(add(add(q, mul(u, -3.4)), mul(perp, -1.6)))} L${P(add(add(q, mul(u, 4.4)), mul(perp, -1.6)))} Z`);
        } else {
          const p = add(lerpP(J.sh, J.hip, 0.3), mul(perp, 1.4));
          o.fh.setAttribute("transform", `translate(${P(p)}) rotate(${n2(rot)}) scale(${n2(k * 0.95)})`);
          const q = add(lerpP(J.sh, J.hip, 0.3), mul(perp, 1.4)), w = 3.8, A = (x, y) => P(add(add(q, mul(perp, x)), mul(u, y)));
          o.lap.setAttribute("d", `M${A(-w, -2)} L${A(0, -4.4)} L${A(w, -2)} L${A(w + 0.6, -4.2)} L${A(0, -7)} L${A(-w - 0.6, -4.2)} Z`);
        }
      },
    },
    // shorts: both thighs covered to just above the knee (one solid colour)
    shorts: {
      make: (F, a, g) => { const c = a.color || "#3f6fa8"; return { legs: [thick(g, c, 6.6, 4.6), thick(g, c, 6.6, 4.6)] }; },
      draw: (o, J) => [0, 1].forEach((i) => setD(o.legs[i], `M${P(J.hip)} L${P(lerpP(J.hip, J.knee[i], 0.74))}`)),
    },
    // a commuter's shoulder bag: strap from the near shoulder across the body, a flat bag at the hip
    shoulder_bag: {
      make: (F, a, g) => ({ st: thick(g, a.color || "#2b2b2b", 2.4, 1.2), bag: el("path", { fill: a.color || "#2b2b2b", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g), flap: el("path", { fill: "none", stroke: a.flap || "#55595e", "stroke-width": 0.8 }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const A = add(J.sh, mul(perp, side ? -0.6 : back ? 4.2 : -4.2)), c = add(add(J.hip, mul(u, 1.6)), mul(perp, side ? -3.4 : back ? -7.2 : 7.2));
        const hw = side ? 4.4 : 2.6, hh = 3.4;
        setD(o.st, `M${P(A)} L${P(add(c, mul(u, hh)))}`);
        o.bag.setAttribute("d", quadAt(u, perp, c, hw, hh));
        o.flap.setAttribute("d", `M${P(add(add(c, mul(perp, -hw)), mul(u, hh - 2.2)))} L${P(add(add(c, mul(perp, hw)), mul(u, hh - 2.2)))}`);
      },
    },
  });

  // ---- props. Upright (screen-up, PROP_UPRIGHT: no cast `carry` needed): signal_lamp, flare, track_maps, crisps, bottle_water.
  // Along the forearm: points_crank, ladle (hangs straight down when the arm hangs). spray_can as before (+ color, spray).
  ["signal_lamp", "flare", "track_maps", "crisps", "bottle_water", "trolley"].forEach((k) => PROP_UPRIGHT.add(k));
  const LAMP = { white: "#fff4c8", red: "#ff3b2f", green: "#3be06a", off: "#8e959b" };
  PROPS.signal_lamp = (g, o) => {
    // a tall lamp box hanging from its top handle, the big round lens on its front face (seen 3/4: an oval facing +x)
    const lt = (o && o.light) || "white", c = LAMP[lt] || lt, on = lt !== "off", L0 = [3.4, 9.8];
    if (on) {
      if (!(o && o.beam === false)) { el("path", { d: `M${L0[0]},${L0[1] - 4.4} L${L0[0] + 30},${L0[1] - 12} L${L0[0] + 30},${L0[1] + 12} L${L0[0]},${L0[1] + 4.4} Z`, fill: c, opacity: 0.15 }, g); el("path", { d: `M${L0[0]},${L0[1] - 3.4} L${L0[0] + 17},${L0[1] - 6.6} L${L0[0] + 17},${L0[1] + 6.6} L${L0[0]},${L0[1] + 3.4} Z`, fill: c, opacity: 0.15 }, g); }
      for (const [r, op] of [[9.4, 0.15], [6.6, 0.22]]) el("ellipse", { cx: L0[0] + 0.6, cy: L0[1], rx: r * 0.8, ry: r, fill: c, opacity: op }, g);
    }
    const hd = "M-3.6,3.4 L-3.6,1.2 C-3.6,-0.1 -2.8,-0.6 -1.6,-0.6 L-0.4,-0.6 C0.8,-0.6 1.4,-0.1 1.4,1.2 L1.4,3.4";
    el("path", { d: hd, fill: "none", stroke: INK, "stroke-width": 2.9, "stroke-linecap": "butt", "stroke-linejoin": "round" }, g);
    el("path", { d: hd, fill: "none", stroke: "#4a5056", "stroke-width": 1.4, "stroke-linecap": "butt", "stroke-linejoin": "round" }, g);
    el("path", { d: "M-5,4.4 C-5,3.6 -4.4,3 -3.6,3 L1.4,3 C2.2,3 2.6,3.6 2.6,4.4 L2.6,16.8 C2.6,17.6 2,18 1.2,18 L-3.6,18 C-4.4,18 -5,17.6 -5,16.8 Z", fill: "#30353a", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-5,5.6 L2.6,5.6", stroke: "#1c1f22", "stroke-width": 0.9 }, g);
    el("path", { d: "M-3.6,7.2 L-3.6,16.4", stroke: "#5d646b", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
    el("ellipse", { cx: L0[0], cy: L0[1], rx: 2.9, ry: 4.6, fill: "#24282c", stroke: INK, "stroke-width": 1.1 }, g);
    el("ellipse", { cx: L0[0] + 0.3, cy: L0[1], rx: 2.1, ry: 3.6, fill: c, stroke: INK, "stroke-width": 0.65 }, g);
    if (on) el("ellipse", { cx: L0[0] + 0.4, cy: L0[1], rx: 1, ry: 1.8, fill: lt === "white" ? "#ffffff" : "#fff2e0", opacity: 0.75 }, g);
    el("path", { d: `M${L0[0] - 0.9},${L0[1] - 1.6} C${L0[0] - 0.8},${L0[1] - 2.6} ${L0[0] - 0.2},${L0[1] - 3.2} ${L0[0] + 0.4},${L0[1] - 3.3}`, fill: "none", stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: on ? 0.9 : 0.6 }, g);
  };


  // points crank (≈ 0.9 m steel bar): forearm frame like the pry bar — the cranked L handle behind the fist, the square socket at the
  // far end. With cycle `crank` it is drawn turning: rod from the crank axis down into the point machine ahead, the hands on the grip.
  PROPS.points_crank = (g, o) => {
    const steel = (o && o.color) || "#5d646b", club = el("g", {}, g), turn = el("g", {}, g);
    pole(club, "M0,-4.6 L0,40.4", steel, 3.2, 1.8);
    pole(club, "M0,-4.6 L0,-6.4 L7.4,-6.4 L7.4,-13.4", steel, 3.2, 1.8);
    el("path", { d: "M-2.3,40 L2.3,40 L2.3,45 L-2.3,45 Z", fill: "#4a5056", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, club);
    el("path", { d: "M-1.1,43.6 L1.1,43.6 L1.1,45 L-1.1,45 Z", fill: "#1c1f22" }, club);
    el("path", { d: "M0.55,-3 L0.55,38.6", stroke: "#9aa2a8", "stroke-width": 0.5, "stroke-linecap": "round" }, club);
    const rod = el("path", { fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, turn);
    const rodC = el("path", { fill: "none", stroke: steel, "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, turn);
    const box = el("path", { fill: "#4a5056", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, turn);
    const sock = el("path", { fill: "#3a3f44", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, turn);
    g.__place = (J) => {
      const K = J.crank;
      club.setAttribute("opacity", K ? 0 : 1); turn.setAttribute("opacity", K ? 1 : 0);
      if (!K) return false;
      g.setAttribute("transform", "");
      const { T, S, G } = K, dg = sub(G, T), gl = Math.hypot(dg[0], dg[1]) || 1, gn = [-dg[1] / gl, dg[0] / gl];
      const d = `M${P(S)} L${P(T)} L${P(G)} L${P(add(G, mul(gn, -6)))}`;
      rod.setAttribute("d", d); rodC.setAttribute("d", d);
      const ds = sub(S, T), sl = Math.hypot(ds[0], ds[1]) || 1, ax = [ds[0] / sl, ds[1] / sl], an = [-ax[1], ax[0]];
      const q = (c, a, b) => `M${P(add(add(c, mul(ax, -a)), mul(an, -b)))} L${P(add(add(c, mul(ax, -a)), mul(an, b)))} L${P(add(add(c, mul(ax, a)), mul(an, b)))} L${P(add(add(c, mul(ax, a)), mul(an, -b)))} Z`;
      box.setAttribute("d", q(add(S, mul(ax, -2.2)), 2.2, 2.3));
      sock.setAttribute("d", `M${n2(S[0] - 7)},${n2(S[1] + 0.4)} L${n2(S[0] + 6)},${n2(S[1] + 0.4)} L${n2(S[0] + 5)},${n2(S[1] - 3.4)} L${n2(S[0] - 6)},${n2(S[1] - 3.4)} Z`);
      return true;
    };
  };
  // chef's long steel ladle: forearm frame (handle along the forearm, the bowl at the far end; hangs bowl-down by the leg)
  // H2-E033 (2026-11-11): { type: "ladle", wood: true } = a wooden ladle (brown handle and bowl, no shine); default = steel
  PROPS.ladle = (g, o) => {
    const W = !!(o && o.wood), c1 = W ? "#a8743f" : "#b8bfc5", c2 = W ? "#9a6834" : "#aab2b8", c3 = W ? "#6e4a26" : "#6e767c", hi = W ? "#c99a62" : "#eef1f3";
    pole(g, "M0,-6.4 L0,27.6", c1, 2.5, 1.25);
    el("path", { d: "M0,-6.4 C0,-9.6 -3.4,-9.8 -3.6,-7.2", fill: "none", stroke: INK, "stroke-width": 2.5, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,-6.4 C0,-9.6 -3.4,-9.8 -3.6,-7.2", fill: "none", stroke: c1, "stroke-width": 1.25, "stroke-linecap": "round" }, g);
    el("path", { d: "M1.4,27 C-4.6,26.6 -6.6,30.6 -5.8,33 C-5,35.6 -1,36.4 1.4,35.6 Z", fill: c2, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("ellipse", { cx: 1.4, cy: 31.3, rx: 1.5, ry: 4.3, fill: c3, stroke: INK, "stroke-width": 0.8 }, g);
    el("path", { d: "M-3.8,29.6 C-4.6,31 -4.4,32.8 -3.2,34", fill: "none", stroke: hi, "stroke-width": 0.7, "stroke-linecap": "round" }, g);
    if (!W) el("path", { d: "M0.5,-4 L0.5,25", stroke: hi, "stroke-width": 0.5, "stroke-linecap": "round" }, g);
  };
  // aerosol can (same box as before): rounded body, domed shoulder, white actuator with the nozzle facing +x. color (default
  // orange); spray: true = a fine mist cone from the nozzle (forward, + = the facing side; hold it `upright`), moving with time
  PROPS.spray_can = (g, o) => {
    const c = (o && o.color) || "#f07d1a";
    if (o && o.spray) {
      const mist = el("g", {}, g);
      el("path", { d: "M1.4,-9.4 L17,-13.4 C18.6,-11.6 18.6,-6.8 17,-5 Z", fill: c, opacity: 0.2 }, mist);
      el("path", { d: "M1.4,-9.4 L11,-11.4 C12,-10.2 12,-8.2 11,-7.2 Z", fill: c, opacity: 0.25 }, mist);
      const dots = Array.from({ length: 16 }, (_, k) => el("circle", { r: 0.32 + (k % 3) * 0.12, fill: c, opacity: 0.8 }, mist));
      g.__tick = (t) => dots.forEach((e, k) => { const ph = ((t * 2.2 + k * 0.618) % 1 + 1) % 1, sp = ((k * 37) % 17) / 16 - 0.5; e.setAttribute("cx", n2(1.6 + ph * 16)); e.setAttribute("cy", n2(-9.3 + sp * ph * 8.2)); e.setAttribute("opacity", n2(0.85 * (1 - ph * 0.7))); });
      g.__tick(0);
    }
    el("path", { d: "M-1.4,-6.6 C-1.4,-7.6 -0.6,-8.2 0.4,-8.2 C1.4,-8.2 2.2,-7.6 2.2,-6.6 L2.2,0.4 C2.2,0.8 1.9,1 1.5,1 L-0.7,1 C-1.1,1 -1.4,0.8 -1.4,0.4 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.4,-6.2 L2.2,-6.2", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M-0.4,-8.2 L1.2,-8.2 L1.2,-9.6 L0.6,-9.6 L0.6,-9.2 L-0.4,-9.2 Z", fill: "#f4f4f0", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-0.6,-5 L-0.6,-0.4", stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.55 }, g);
  };
  // red railway hand flare: a short red tube with a burning head (flickers on the figure's clock when held; a free `prop`
  // shows it at rest). Add a red `glow` following the hand for its light.
  PROPS.flare = (g, o) => {
    el("path", { d: "M-1.3,-4.6 L1.3,-4.6 L1.3,6.6 C1.3,7.2 -1.3,7.2 -1.3,6.6 Z", fill: "#c8322a", stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.3,4.2 L1.3,4.2 L1.3,6.6 C1.3,7.2 -1.3,7.2 -1.3,6.6 Z", fill: "#2b2b2b", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M-0.5,-3.6 L-0.5,3.4", stroke: "#e86a5a", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    const fl = el("g", {}, g);
    const halo = el("circle", { cx: 0, cy: -8, r: 6.4, fill: "#ff5a2a", opacity: 0.25 }, fl);
    const outer = el("path", { fill: "#ff4a1f", stroke: "#c8321a", "stroke-width": 0.5, "stroke-linejoin": "round" }, fl);
    const mid = el("path", { fill: "#ffb02e" }, fl), core = el("path", { fill: "#fff6d8" }, fl);
    const sparks = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#ffd25a", "stroke-width": 0.5, "stroke-linecap": "round" }, fl));
    const flame = (h, w, y0) => `M${-w},${y0} C${-w},${n2(y0 - h * 0.45)} ${n2(-w * 0.2)},${n2(y0 - h * 0.6)} 0,${n2(y0 - h)} C${n2(w * 0.2)},${n2(y0 - h * 0.6)} ${w},${n2(y0 - h * 0.45)} ${w},${y0} C${w},${n2(y0 + 1.2)} ${-w},${n2(y0 + 1.2)} ${-w},${y0} Z`;
    g.__tick = (t) => {
      const f = 1 + 0.14 * Math.sin(t * 23) + 0.08 * Math.sin(t * 37 + 1);
      outer.setAttribute("d", flame(8.6 * f, 2.4, -4.4)); mid.setAttribute("d", flame(5.6 * f, 1.5, -4.6)); core.setAttribute("d", flame(3 * f, 0.8, -4.8));
      halo.setAttribute("r", n2(6.4 * (0.94 + 0.1 * Math.sin(t * 19))));
      sparks.forEach((e, k) => { const ph = ((t * 1.7 + k * 0.37) % 1 + 1) % 1, a = (-90 + ((k * 53) % 120) - 60) * D2R, r0 = 3 + ph * 7; const x = Math.cos(a) * r0, y = -7 + Math.sin(a) * r0 + ph * ph * 3; e.setAttribute("d", `M${n2(x)},${n2(y)} l${n2(Math.cos(a) * 0.9)},${n2(Math.sin(a) * 0.9)}`); e.setAttribute("opacity", n2(1 - ph)); });
    };
    g.__tick((o && o.t0) || 0.13);
  };
  // a fat sheaf of old folded track maps (yellowed paper, fold lines, a red line), held by its top edge (upright)
  PROPS.track_maps = (g) => {
    const sh = [["#e2d29c", -0.8, 1.2, -4], ["#ecdfae", 0.6, 0.6, 3], ["#e6d6a2", -0.4, 0, -1.5], ["#f1e6bd", 0, -0.6, 1.2]];
    sh.forEach(([c, dx, dy, r]) => { const s = el("g", { transform: `translate(${dx},${dy}) rotate(${r} 0 5)` }, g); el("path", { d: "M-7.4,-0.4 L7.2,-1 L7.6,10.4 L-7.2,11 Z", fill: c, stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, s); });
    el("path", { d: "M0,-1.2 L0.2,10.2 M-7.2,4.8 L7.4,4.4", stroke: "#b5a377", "stroke-width": 0.5 }, g);
    el("path", { d: "M-5.6,8.6 C-3,7 -1,8.4 1.6,6.6 C3.4,5.4 4.6,3 6,2", fill: "none", stroke: "#c8322a", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
    el("path", { d: "M-5.6,2.2 L-2,1.8 M2.2,2.6 L5.4,2.4 M-4.8,6.4 L-1.6,6.6", fill: "none", stroke: "#8a7d5c", "stroke-width": 0.45 }, g);
    el("path", { d: "M5.6,-0.8 L7.2,-1 L7.3,0.8 Z", fill: "#c9b680", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
  };
  // supermarket trolley: FREE floor prop (origin = the floor under its middle, side view, handle at the back = left, x −28,
  // y −57; `scale` = the figure size there / 100; `flip: true` = handle on the right). Pose push_trolley puts the hands on it
  // when the trolley origin is 50 units ahead of the pusher's feet (stage px: x = pusher x + face × 50 × s).
  let trolleyN = 0;
  PROPS.trolley = (g, o) => {
    const fr = (o && o.color) || "#9aa3aa", grip = (o && o.grip) || "#c8322a";
    for (const x of [-17, 19]) el("circle", { cx: x, cy: -2.6, r: 2.6, fill: "#3a3f44", stroke: INK, "stroke-width": 0.8 }, g);
    pole(g, "M-20,-6 L18,-6 M-21,-6 L-24,-50 M16,-6 L18,-31", fr, 2.4, 1.2);
    const B = "M-25,-51 L25,-51 L19,-30 L-21,-30 Z";
    const clipId = "h2trolley" + (++trolleyN);
    const cp = el("clipPath", { id: clipId }, el("defs", {}, g)); el("path", { d: B }, cp);
    el("path", { d: B, fill: "#c9d0d6", "fill-opacity": 0.28, stroke: "none" }, g);
    const mesh = el("g", { "clip-path": `url(#${clipId})` }, g);
    let m = ""; for (let x = -24; x <= 26; x += 3.4) m += `M${n2(x)},-52 L${n2(x - 3.2)},-29 `;
    el("path", { d: m + "M-25,-44 L25,-44 M-25,-37 L25,-37", fill: "none", stroke: "#8e979e", "stroke-width": 0.55 }, mesh);
    el("path", { d: B, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, g);
    el("path", { d: B, fill: "none", stroke: fr, "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
    pole(g, "M-24,-50 L-28,-57", fr, 2.4, 1.2);
    pole(g, "M-29.4,-57.2 L-26.6,-57.2", grip, 3.4, 2.2);
    for (const x of [-21, 17]) el("circle", { cx: x, cy: -2.6, r: 2.6, fill: "#2b2f33", stroke: INK, "stroke-width": 0.9 }, g);
    for (const x of [-21, 17]) el("circle", { cx: x, cy: -2.6, r: 0.8, fill: "#9aa3aa" }, g);
  };
  // a crinkly crisp packet held by its crimped top (solid colour, no print): color (default yellow)
  PROPS.crisps = (g, o) => {
    const c = (o && o.color) || "#f2c230";
    el("path", { d: "M-4.4,0.4 L-3.6,-0.6 L-2.8,0.4 L-2,-0.6 L-1.2,0.4 L-0.4,-0.6 L0.4,0.4 L1.2,-0.6 L2,0.4 L2.8,-0.6 L3.6,0.4 L4.4,-0.6 L4.6,1.6 C5.6,4 5.6,8 4.6,10.6 L4.4,12.6 L3.6,11.6 L2.8,12.6 L2,11.6 L1.2,12.6 L0.4,11.6 L-0.4,12.6 L-1.2,11.6 L-2,12.6 L-2.8,11.6 L-3.6,12.6 L-4.4,11.6 L-4.6,10.6 C-5.6,8 -5.6,4 -4.6,1.6 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.4,2 L4.4,2 M-4.4,10.2 L4.4,10.2", stroke: INK, "stroke-width": 0.5, opacity: 0.6 }, g);
    el("path", { d: "M-3.2,3.6 L-1.8,2.8 M-3.6,5.6 C-3.8,6.8 -3.6,8 -3.2,8.8 M2.6,8.6 L3.4,9.4", fill: "none", stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.75 }, g);
  };
  // a clear plastic bottle of water: ridges, a plain blue label band, blue cap; level 0..1 (default 0.85)
  PROPS.bottle_water = (g, o) => {
    const lv = Math.max(0, Math.min(1, (o && o.level) ?? 0.85)), top = -10.4, bot = 2.2, wy = bot - (bot - (top + 2.6)) * lv;
    el("path", { d: `M-2,${bot} L-2,-6.6 C-2,-8 -0.9,-8.6 -0.9,-9.6 L-0.9,${top} L0.9,${top} L0.9,-9.6 C0.9,-8.6 2,-8 2,-6.6 L2,${bot} C2,${bot + 0.6} -2,${bot + 0.6} -2,${bot} Z`, fill: "#e8f5fb", "fill-opacity": 0.6, stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g);
    if (lv > 0.02) el("path", { d: `M-1.65,${n2(wy)} L1.65,${n2(wy)} L1.65,${bot} C1.65,${bot + 0.3} -1.65,${bot + 0.3} -1.65,${bot} Z`, fill: "#8fcbe6", "fill-opacity": 0.85 }, g);
    el("path", { d: "M-2,-3.6 L2,-3.6 L2,-1 L-2,-1 Z", fill: "#3f86c8", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M-2,-5.2 L2,-5.2 M-2,0.6 L2,0.6", stroke: "#9fc6d8", "stroke-width": 0.45 }, g);
    el("path", { d: `M-1.1,${top - 1.3} L1.1,${top - 1.3} L1.1,${top} L-1.1,${top} Z`, fill: "#2f6fd0", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M-1.2,-6.6 L-1.2,1.4", stroke: "#ffffff", "stroke-width": 0.55, "stroke-linecap": "round", opacity: 0.8 }, g);
  };

  // ---- poses: carry_shoulder (a long bar resting on the near shoulder: prop { type: "points_crank" | "pry_bar", upright: true,
  // rot: 130 }), push_trolley (both hands on the trolley handle 50 units ahead), crank (cycle: both hands turning the points
  // crank over the point machine ahead; opts x, y = the crank axis in figure units (default 21, −33), r = handle radius (5),
  // sx = how far ahead of the axis the socket sits on the ground (9), stand: true = bent over standing (default crouched))
  Object.assign(POSE, {
    carry_shoulder: () => ({ lean: 3, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: -6, e: 10 }, { ik: [6.4, -66.6], elbow: "down" }] }),
    push_trolley: () => ({ lean: 12, legs: [{ a: 14, k: 6 }, { a: -16, k: 4 }], arms: [{ ik: [21.6, -57.4], elbow: "down" }, { ik: [22.4, -57], elbow: "down" }] }),
  });
  CYCLE.crank = (ph, o) => {
    o = o || {}; const th = ph * 2 * Math.PI, x = o.x ?? 21, y = o.y ?? -33, r = o.r ?? 5, stand = !!o.stand;
    const T = [x, y], G = [x + 0.55 * r * Math.cos(th), y + r * Math.sin(th)], S = [x + (o.sx ?? 9), 0];
    const sw = Math.sin(th);
    const base = stand ? { lean: 42 + 3 * sw, bob: 6, ht: 6, legs: [{ a: 16, k: 18 }, { a: -16, k: 8 }] } : { lean: 30 + 3 * sw, bob: 17 + 1.2 * sw, ht: 8, legs: [{ ik: [10, 0] }, { ik: [-6, 0] }] };
    return Object.assign(base, { arms: [{ ik: add(G, [-1, 0.6]), elbow: "down" }, { ik: G, elbow: "down" }], crank: { T, S, G } });
  };

  // ---- species terrier (Pip): a small wiry brown terrier ≈ 0.75 × the collie, darker saddle, pointy upright ears, short upright
  // tail, bearded muzzle; every collie pose / gait + bark (head up, mouth open; cycle bark = yapping)
  SPECIES.terrier = { legU: 6, legL: 6.4, bl: 17.5, bh: 8.8, lw: 1.8, body: "#8a5a33", head: "#8a5a33", saddle: "#5a3a22", neckLen: 5.4, neckW: 4.6, stride: 25, lieStretch: true, waist: -1, terrier: true };
  APOSE.bark = () => ({ legs: [{ a: 12, k: 0 }, { a: 6, k: 0 }, { a: -2, k: 0 }, { a: -8, k: 0 }], neck: 58, tilt: -3, tail: 0.7, beak: 1 });
  ANIMAL_CYCLE.bark = (ph) => { const p = APOSE.bark(), u = ((ph % 1) + 1) % 1; p.beak = u < 0.4 ? Math.sin((u / 0.4) * Math.PI) : 0.05; p.neck = 54 + 6 * p.beak; p.tilt = -3 - 3 * p.beak; return p; };

  // ---------------------------------------------------------------- H2-E013 (bus driver, Greystone High, 2026-10-24)
  // Hair: short_curls (women's set v2: ONE seamless outline of short tight curls hugging the head — a scalloped edge, a little
  // fuller on top, the face open), mullet (Dutch: short spiky top and sides, a long shaggy tail falling behind to the nape and
  // shoulders). Headwear: aviators (sunglasses PUSHED UP on top of the head: thin gold frame `color` + two dark teardrop lenses
  // `lens`, a white glint), hairnet (a fine translucent net with mesh lines and an elastic edge; its own cut over a top bun),
  // bike_helmet (rounded shell with vent cut-outs, a short visor, a thin chin strap), headband (across the forehead). Body:
  // stopwatch_cord (orange stopwatch on a dark cord on the chest), tow_hook (a heavy steel hook on a strap over the shoulder,
  // the hook at the back hip), clicker (a silver tally counter dangling from the near wrist on a loop), belt_bottle (a steel
  // bottle clipped at the hip). Props: stopwatch, clicker (held up), bus_mirror (big round crossview mirror: carried at the side
  // by the rim, `grip: "stalk"` = held by its stalk, a free `prop` = the stalk planted in the ground; `tape: true`),
  // bus_mirror_small (the inside rear-view mirror held up), mirror_bundle (a round bundle in grey cloth, string-tied),
  // steel_bottle, first_aid_box (green box with a white cross, by the handle: swung like a club), padlock_bunch (5 padlocks on a
  // cord: they jiggle when a free `prop` object has `rattle`), mop, bread_crate, oat_bag, bench (free floor prop, or carried in
  // both hands to ram), ladder (free prop: foot at the origin, `len`). Pose hatch_lean, cycle bang.
  {
    // scalloped arc along an ellipse (centre cx, cy; radii rx, ry) from angle a0 to a1 (deg, screen: 90 = down), n bumps
    const scal = (cx, cy, rx, ry, a0, a1, n, k) => { let d = ""; for (let i = 1; i <= n; i++) { const a = (a0 + (a1 - a0) * (i / n)) * D2R, p = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], ch = (Math.abs(a1 - a0) * D2R / n) * (rx + ry) / 2; d += ` A${n2(ch * (k || 0.6))},${n2(ch * (k || 0.6))} 0 0,1 ${P(p)}`; } return d; };
    const ept = (cx, cy, rx, ry, a) => [cx + rx * Math.cos(a * D2R), cy + ry * Math.sin(a * D2R)];
    const curl = (pts) => pts.map(([x, y]) => `M${n2(x)},${n2(y)} c0.9,-1.3 2.3,-1.1 2.7,0.2`).join(" ");
    {
      const s0 = ept(-0.6, -1.8, 11.4, 12, 125), f0 = ept(0, -2.4, 12, 11.8, 150), b0 = ept(0, -2, 12, 12.6, 140);
      HAIR.short_curls = {
        side: `M${P(s0)}` + scal(-0.6, -1.8, 11.4, 12, 125, 345, 16) + ` C8.6,-6.8 5.8,-7.4 3.2,-6.8 C0.6,-6.2 -1.6,-4.6 -2.8,-2.2 C-3.8,0 -4.2,2.8 -4.8,5.6 C-5.3,7.4 -6.2,8.3 ${P(s0)} Z`,
        front: `M${P(f0)}` + scal(0, -2.4, 12, 11.8, 150, 390, 17) + ` C10.6,0 9.8,-3.6 7.6,-5.4 C4.6,-7.2 -4.6,-7.2 -7.6,-5.4 C-9.8,-3.6 -10.6,0 ${P(f0)} Z`,
        back: `M${P(b0)}` + scal(0, -2, 12, 12.6, 140, 400, 17) + scal(0, 3.8, 12, 3.58, 40, 140, 6) + " Z",
        lines: {
          side: curl([[-8.4, -5.6], [-3.6, -10.6], [1.8, -10.8], [-8.8, 1], [-5, -6.6]]),
          front: curl([[-7.4, -9.4], [-1.4, -12], [4.4, -9.6], [-10.6, -3.4], [8.4, -4.4]]),
          back: curl([[-7.4, -9], [-1.4, -12], [4.4, -9.6], [-10, -2], [7.8, -2.4], [-3.6, 1.6], [2.2, -4.4]]),
        },
      };
    }
    // Dutch's mullet: the spiky crown and fringe are one outline over the head; the long shaggy tail is the `under` mass behind
    // the head and shoulders (side / front: wings either side of the neck; back view: one outline down to the shoulders)
    HAIR.mullet = {
      side: "M-9.07,4.2 C-11.6,1 -12.2,-4 -11.4,-7 L-12.6,-9.6 L-9.6,-10.2 L-10,-13.2 L-6.6,-12.4 L-5.6,-15.4 L-2.8,-13.2 L-0.8,-16 L1.2,-13.2 L4,-15.2 L4.6,-12.2 L7.8,-13 L7.4,-10.2 L10.6,-10 L9.4,-7.6 L11.6,-6 L9.8,-4.6 L10.6,-2.4 L8.2,-3.8 L6.6,-2.2 L5.6,-5 C3,-6.4 0,-6 -2.4,-4.4 C-4.4,-2.6 -5,0 -5.4,3.4 C-6.2,5.8 -7.6,6.6 -8.4,5.8 Z",
      front: "M-10.4,0 C-11.6,-6 -11.8,-9 -10.6,-10.4 L-12,-12.6 L-8.4,-12.4 L-7.6,-15.4 L-4.4,-13.4 L-2,-16.2 L0.4,-13.6 L3,-16 L4.6,-13.2 L8,-15 L8.2,-12 L11.6,-12.4 L10.6,-10 C11.8,-8 11.6,-4 10.4,0 L9,-3.4 L7.6,-4.2 L6,-2.6 L4.6,-5 L3,-3 L1.2,-5.6 L-0.6,-3.2 L-2.4,-5.4 L-4,-3 L-5.6,-5.2 L-7.2,-2.8 L-8.8,-4.4 Z",
      back: "M-10.6,-1 C-12.2,-5 -11.8,-9 -10.6,-10.4 L-12,-12.6 L-8.4,-12.4 L-7.6,-15.4 L-4.4,-13.4 L-2,-16.2 L0.4,-13.6 L3,-16 L4.6,-13.2 L8,-15 L8.2,-12 L11.6,-12.4 L10.6,-10 C11.8,-8 12.2,-5 10.6,-1 C11.6,3 12.6,8 12.4,12 L13.4,15 L11,14 L10.4,17 L8.2,14.6 L6.6,17.4 L5,14.6 L3,17.4 L1.4,14.8 L-0.6,17.6 L-2.2,14.6 L-4.2,17.2 L-5.6,14.4 L-7.6,17 L-8.6,14 L-11,15.2 L-10.6,12 C-11.8,9 -11.6,3 -10.6,-1 Z",
      under: {
        side: "M-7,-6 C-11.6,-5 -13.6,0 -13.4,6 L-14.6,10 L-12.6,9.2 L-13.4,13.6 L-11,11.6 L-10.8,15.8 L-8.8,12.8 L-7.6,16 L-6.4,12 L-4.6,14.2 L-4.6,9 C-4.4,4 -4.4,-1 -3.6,-5 Z",
        front: "M-8.6,-2 C-12,0 -13.6,5 -13.4,10 L-14.4,13 L-12.2,12 L-12,15.2 L-10,13 L-9,15.6 L-8,12.4 L-6.6,13.4 C-7.6,8 -7.6,3 -6.8,-1 Z M8.6,-2 C12,0 13.6,5 13.4,10 L14.4,13 L12.2,12 L12,15.2 L10,13 L9,15.6 L8,12.4 L6.6,13.4 C7.6,8 7.6,3 6.8,-1 Z",
        back: "",
      },
      lines: {
        side: "M-6.4,-9.4 L-5.2,-12.6 M-1.6,-10.2 L-0.6,-13.6 M3,-10 L4,-12.8 M7.2,-8.4 L8.6,-10.6",
        front: "M-6.6,-9.6 L-6.2,-12.8 M-1.6,-10.4 L-1.4,-13.8 M2.8,-10.4 L3.2,-13.6 M7,-9.6 L7.6,-12.4",
        back: "M-7.4,2 L-7.6,14 M-3.6,3 L-3.8,15 M0,3.4 L0,15.4 M3.6,3 L3.8,15 M7.4,2 L7.6,14",
      },
    };

    // ---- aviators pushed up on the head: an aviator teardrop lens (local: outer edge at +x, `mir` flips it), a frame ring
    // around each (the gold `color`, filled under the dark `lens` band), a double bridge and thin temple arms over the hair
    const lens = (cx, cy, w, h, rot, mir) => {
      const r = rot * D2R, m = mir ? -1 : 1, q = (x, y) => P(add([cx, cy], rotP([m * x * w, y * h], [0, 0], r)));
      return `M${q(-0.5, -0.36)} C${q(-0.15, -0.52)} ${q(0.3, -0.56)} ${q(0.5, -0.4)} C${q(0.62, -0.1)} ${q(0.42, 0.5)} ${q(0.06, 0.5)} C${q(-0.3, 0.5)} ${q(-0.56, 0.06)} ${q(-0.5, -0.36)} Z`;
    };
    const bar = (pts, w) => { let d = ""; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], v = sub(b, a), l = Math.hypot(v[0], v[1]) || 1, nn = mul([-v[1] / l, v[0] / l], w / 2); d += ` M${P(add(a, nn))} L${P(add(b, nn))} L${P(sub(b, nn))} L${P(sub(a, nn))} Z`; } return d; };
    const AV = {
      // side (owner 2026-10-26: "two stacked lenses read as a bow"): the far lens only a sliver behind, the near lens seen
      // obliquely (foreshortened, tilted back along the head), resting on the forehead above the hairline
      side: [[6.5, -8.2, 6.4, 3.0, 38, false]],
      front: [[4.3, -10.2, 6, 4.1, 4, false], [-4.3, -10.2, 6, 4.1, -4, true]],
      back: [[4.3, -11.2, 5.6, 1.8, 0, false], [-4.3, -11.2, 5.6, 1.8, 0, true]],
    };
    const avFrame = (v) => AV[v].map(([x, y, w, h, r, m]) => lens(x, y, w + 2.5, h + 2.3, r, m)).join(" ");
    const avLens = (v) => AV[v].map(([x, y, w, h, r, m]) => lens(x, y, w, h, r, m)).join(" ");
    HEADWEAR.aviators = {
      fill: "#c9a44a", fillRule: "nonzero", strokeW: 0.55, band: { side: avLens("side"), front: avLens("front"), back: avLens("back") }, bandKey: "lens", bandFill: "#2a3038", bandW: 0.45,
      side: avFrame("side") + bar([[3.8, -10.0], [-5.2, -6.2]], 1.1),
      front: avFrame("front") + bar([[-1.6, -11.6], [1.6, -11.6]], 0.9) + bar([[-1.3, -10.4], [1.3, -10.4]], 0.8) + bar([[7.4, -10.8], [9.2, -7.2], [10.1, -3.4]], 1.2) + bar([[-7.4, -10.8], [-9.2, -7.2], [-10.1, -3.4]], 1.2),
      back: avFrame("back") + bar([[8.8, -9.6], [10.1, -6], [10.4, -2.6]], 1.2) + bar([[-8.8, -9.6], [-10.1, -6], [-10.4, -2.6]], 1.2),
      peakHi: { side: "M5.4,-9.6 L7.2,-8.4", front: "M2.6,-11.4 L4.2,-11.8 M-6.1,-11.4 L-4.5,-11.8", back: "" }, hiColor: "#ffffff", hiW: 0.7,
    };

    // ---- hairnet: a light translucent net (`color`, fill-opacity 0.55) with a fine diamond mesh and an opaque elastic edge
    // (`band`, same colour). Default cut = a fitted cap over a bald / short-haired head; byHair.top_bun = over the bun.
    // mesh(test, box): diamond lines on a 1.6-unit lattice, only where both ends of a stroke lie inside the net (test(x, y))
    const mesh = (test, x0, x1, y0, y1) => { const st = 1.6; let d = ""; for (let i = 0; x0 + i * st <= x1; i++) for (let j = 0; y0 + j * st <= y1; j++) { if ((i + j) % 2) continue; const x = x0 + i * st, y = y0 + j * st; for (const dy of [st, -st]) if (test(x, y) && test(x + st, y + dy)) d += `M${n2(x)},${n2(y)} L${n2(x + st)},${n2(y + dy)} `; } return d.trim(); };
    const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
    const bowS = (x, xa, ya, xb, yb, bow) => { const u = Math.max(0, Math.min(1, (x - xa) / (xb - xa))); return lerp(ya, yb, u) - bow * Math.sin(Math.PI * u); };
    HEADWEAR.hairnet = {
      fill: "#e9e4da", opacity: 0.55, strokeW: 0.9, bandFill: "same", bandW: 0.6, lineColor: "#8f897c", lineW: 0.32, lineOpacity: 0.8,
      side: "M-10.6,0.2 C-11.4,-10.4 -4.2,-14.2 1,-13.8 C6.8,-13.4 11.4,-9.2 10.8,-2.6 C4,-4.6 -4,-3.8 -10.6,0.2 Z",
      front: "M-10.9,-1.2 C-11.4,-11.6 -5.4,-14.2 0,-14.2 C5.4,-14.2 11.4,-11.6 10.9,-1.2 C4.6,-3.4 -4.6,-3.4 -10.9,-1.2 Z",
      back: "M-11,2 C-11.6,-10.6 -5.4,-14.2 0,-14.2 C5.4,-14.2 11.6,-10.6 11,2 C5,3.6 -5,3.6 -11,2 Z",
      band: {
        side: "M-10.6,0.2 C-4,-3.8 4,-4.6 10.8,-2.6 L10.9,-1.4 C4,-3.4 -4,-2.6 -10.7,1.4 Z",
        front: "M-10.9,-1.2 C-4.6,-3.4 4.6,-3.4 10.9,-1.2 L10.9,0 C4.6,-2.2 -4.6,-2.2 -10.9,0 Z",
        back: "M-11,2 C-5,3.6 5,3.6 11,2 L11,3.2 C5,4.8 -5,4.8 -11,3.2 Z",
      },
      lines: {
        side: mesh((x, y) => inE(x, y, 0.1, -2.2, 10.4, 11.4) && y < bowS(x, -10.6, 0.2, 10.8, -2.6, 3.2) - 0.9, -11, 11, -14, 1),
        front: mesh((x, y) => inE(x, y, 0, -1.6, 10.6, 12.4) && y < bowS(x, -10.9, -1.2, 10.9, -1.2, 2.2) - 0.9, -11, 11, -14, 1),
        back: mesh((x, y) => inE(x, y, 0, -1.6, 10.7, 12.4) && y < bowS(x, -11, 2, 11, 2, -1.6) - 0.9, -11, 11, -14, 3),
      },
      byHair: {
        top_bun: {
          side: "M-10.4,1.2 C-11.8,-5.6 -9.4,-11 -4.9,-12.6 C-5.3,-16.2 -2.1,-18.6 1.5,-18.2 C5.3,-17.8 7.1,-14.7 6.1,-12.2 C9.5,-10.6 11.5,-7.4 11.2,-3.2 C6,-5.4 -4,-4.2 -10.4,1.2 Z",
          front: "M-9.9,1.6 C-11.6,-7 -7.8,-12.4 -3.9,-13.2 C-4.4,-16.6 -2.4,-18.6 0,-18.6 C2.4,-18.6 4.4,-16.6 3.9,-13.2 C7.8,-12.4 11.6,-7 9.9,1.6 C6,-3.6 -6,-3.6 -9.9,1.6 Z",
          back: "M-10.4,0.8 C-11.4,-7.6 -7.4,-12.4 -3.9,-13.2 C-4.4,-16.6 -2.4,-18.6 0,-18.6 C2.4,-18.6 4.4,-16.6 3.9,-13.2 C7.4,-12.4 11.4,-7.6 10.4,0.8 C5,2.8 -5,2.8 -10.4,0.8 Z",
          band: {
            side: "M-10.4,1.2 C-4,-4.2 6,-5.4 11.2,-3.2 L11.2,-2 C6,-4.2 -4,-3 -10.5,2.4 Z",
            front: "M-9.9,1.6 C-6,-3.6 6,-3.6 9.9,1.6 L9.9,2.8 C6,-2.4 -6,-2.4 -9.9,2.8 Z",
            back: "M-10.4,0.8 C-5,2.8 5,2.8 10.4,0.8 L10.4,2 C5,4 -5,4 -10.4,2 Z",
          },
          lines: {
            side: mesh((x, y) => (inE(x, y, 0.4, -3.4, 10.8, 10.6) || inE(x, y, 0.8, -14.8, 3.6, 3.2)) && y < bowS(x, -10.4, 1.2, 11.2, -3.2, 3.4) - 0.9, -11, 11, -18, 1),
            front: mesh((x, y) => (inE(x, y, 0, -3, 10, 10.4) || inE(x, y, 0, -15.4, 3.5, 3)) && y < bowS(x, -9.9, 1.6, 9.9, 1.6, 5.2) - 0.9, -11, 11, -18, 2),
            back: mesh((x, y) => (inE(x, y, 0, -3, 10.2, 10.6) || inE(x, y, 0, -15.4, 3.5, 3)) && y < bowS(x, -10.4, 0.8, 10.4, 0.8, -2) - 0.9, -11, 11, -18, 2),
          },
        },
      },
    };

    // ---- cycling helmet: a rounded black shell with vent slots CUT OUT (evenodd holes: the hair / head shows through), a short
    // visor (`peak`), a thin chin strap (`lines`), a grey shine (`peakHi`); hair shows under the back edge
    const slot = (a, b, w) => { const v = sub(b, a), l = Math.hypot(v[0], v[1]) || 1, nn = mul([-v[1] / l, v[0] / l], w / 2), r = n2(w / 2); return ` M${P(add(a, nn))} L${P(add(b, nn))} A${r},${r} 0 0,1 ${P(sub(b, nn))} L${P(sub(a, nn))} A${r},${r} 0 0,1 ${P(add(a, nn))} Z`; };
    const slots = (list, w) => list.map(([a, b]) => slot(a, b, w)).join("");
    HEADWEAR.bike_helmet = {
      fill: "#1d1d1f", strokeW: 1, peakFill: "#18181a", lineColor: "#26282b", lineW: 0.7, lineOpacity: 1, hiColor: "#6a7078", hiW: 0.9,
      side: "M-12,-3.4 C-13.4,-10.2 -8.4,-16 0,-16.2 C7.6,-16.4 12.2,-12 11.6,-6.6 L10.4,-5.6 C4,-7.4 -4,-6.6 -12,-3.4 Z" + slots([[[-10.2, -7.6], [-7.8, -11.4]], [[-4.8, -13.2], [-0.6, -13.8]], [[1.8, -13.6], [5.6, -12.4]], [[7.4, -11.4], [9.4, -8.8]]], 2.4),
      front: "M-12,-4 C-13,-12.2 -7,-16.8 0,-16.8 C7,-16.8 13,-12.2 12,-4 C6,-6 -6,-6 -12,-4 Z" + slots([[[0, -15.2], [0, -11.4]], [[-4.6, -14.8], [-5.8, -11]], [[4.6, -14.8], [5.8, -11]], [[-9.2, -12.2], [-10.4, -8.2]], [[9.2, -12.2], [10.4, -8.2]]], 2.4),
      back: "M-12.6,-1.6 C-13.6,-10.4 -7,-16.8 0,-16.8 C7,-16.8 13.6,-10.4 12.6,-1.6 C6,-3.4 -6,-3.4 -12.6,-1.6 Z" + slots([[[0, -15], [0, -7.6]], [[-4.6, -14.6], [-5.6, -7]], [[4.6, -14.6], [5.6, -7]], [[-9.4, -11.8], [-10.4, -5.2]], [[9.4, -11.8], [10.4, -5.2]]], 2.4),
      peak: { side: "M9.6,-6.2 C11.4,-6.4 13.8,-6 15.4,-4.8 C14.6,-3.8 12.2,-3.8 9.4,-4.6 Z", front: "M-9.2,-5.2 C-5,-2.8 5,-2.8 9.2,-5.2 C5,-6.4 -5,-6.4 -9.2,-5.2 Z", back: "" },
      lines: { side: "M-6.4,-4.4 C-6,0.6 -5,4.6 -2.8,7.6 C-0.8,9.4 1.4,10.1 3.4,10.1", front: "M-11.4,-4 C-10.6,1.6 -7.6,6.8 -3,9.8 M11.4,-4 C10.6,1.6 7.6,6.8 3,9.8 M-3,9.8 C-1,10.6 1,10.6 3,9.8", back: "M-11.6,-2 L-9.8,6.6 M11.6,-2 L9.8,6.6" },
      peakHi: { side: "M-5.4,-15.1 C-1.6,-15.7 2.6,-15.6 6.2,-14.6", front: "M-6.4,-15.6 C-3,-16.3 3,-16.3 6.4,-15.6", back: "M-6.4,-15.6 C-3,-16.3 3,-16.3 6.4,-15.6" },
    };
    HEADWEAR.headband = {
      fill: "#d23a3a",
      side: "M-10.6,-3.4 C-4,-6.8 4,-7.2 10.6,-5.2 L10.6,-2.4 C4,-4.4 -4,-4 -10.6,-0.6 Z",
      front: "M-10.6,-5.6 C-4,-7.6 4,-7.6 10.6,-5.6 L10.6,-2.8 C4,-4.8 -4,-4.8 -10.6,-2.8 Z",
      back: "M-10.8,-4.4 C-4,-2.8 4,-2.8 10.8,-4.4 L10.8,-1.4 C4,0.2 -4,0.2 -10.8,-1.4 Z",
    };
  }
  Object.assign(BODY, {
    // an orange stopwatch on a thin dark cord round the neck, resting on the chest: round case, crown button on top, white face,
    // one hand (back view: the cord over the nape)
    stopwatch_cord: {
      make: (F, a, g) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), cord: el("path", { fill: "none", stroke: a.cord || "#2e3236", "stroke-width": 0.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        crown: el("path", { fill: "#c9cfd4", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g), w: el("circle", { r: 2.6, fill: a.color || "#f07a1a", stroke: INK, "stroke-width": 0.9 }, g), dial: el("circle", { r: 1.65, fill: "#fbfaf4", stroke: INK, "stroke-width": 0.3 }, g), hand: el("path", { fill: "none", stroke: INK, "stroke-width": 0.45, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const n = J.neck;
        if (J.view === "back") { const d = `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`; o.ink.setAttribute("d", d); o.cord.setAttribute("d", d); [o.w, o.dial].forEach((e) => e.setAttribute("opacity", 0)); o.crown.setAttribute("d", ""); o.hand.setAttribute("d", ""); return; }
        const tip = add(J.sh, [J.view === "side" ? 2.8 : 0.4, 8.4]), c = add(tip, [0, 3.4]);
        const d = `M${P(add(n, [-3.6, 0.6]))} L${P(tip)} L${P(add(n, [3.6, 0.6]))}`;
        o.ink.setAttribute("d", d); o.cord.setAttribute("d", d);
        [o.w, o.dial].forEach((e) => { e.setAttribute("opacity", 1); e.setAttribute("cx", n2(c[0])); e.setAttribute("cy", n2(c[1])); });
        o.crown.setAttribute("d", `M${n2(c[0] - 0.7)},${n2(c[1] - 2.4)} L${n2(c[0] - 0.7)},${n2(c[1] - 3.5)} L${n2(c[0] + 0.7)},${n2(c[1] - 3.5)} L${n2(c[0] + 0.7)},${n2(c[1] - 2.4)} Z M${n2(c[0] + 1.6)},${n2(c[1] - 2)} L${n2(c[0] + 2.3)},${n2(c[1] - 2.7)} L${n2(c[0] + 2.7)},${n2(c[1] - 2.3)} L${n2(c[0] + 2)},${n2(c[1] - 1.6)} Z`);
        o.hand.setAttribute("d", `M${P(c)} L${n2(c[0] + 0.6)},${n2(c[1] - 1.25)}`);
      },
      over: true,
    },
    // a heavy steel tow hook hanging on a black strap (`color`) slung over the shoulder: side view the strap runs from the
    // shoulder down the back to the hook at the back hip; front / back views: across the chest / the back to the hip
    tow_hook: {
      make: (F, a, g) => ({ st: thick(g, a.color || "#2b2b2b", 3.2, 2), hk: thick(g, a.hook || "#8e959b", 3.4, 1.9), eye: el("circle", { r: 1.5, fill: "none", stroke: a.hook || "#8e959b", "stroke-width": 1 }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const A = add(J.sh, mul(perp, side ? 0.8 : back ? -4 : 4)), B = add(add(J.hip, mul(u, 1.4)), mul(perp, side ? -6.6 : back ? 6.4 : -6.4));
        setD(o.st, `M${P(A)} L${P(B)}`);
        o.eye.setAttribute("cx", n2(B[0])); o.eye.setAttribute("cy", n2(B[1]));
        const x = B[0], y = B[1], k = side ? -1 : 1; // the bowl opens toward the body in side view
        setD(o.hk, `M${n2(x)},${n2(y + 1.4)} L${n2(x)},${n2(y + 5.4)} C${n2(x)},${n2(y + 9.4)} ${n2(x + k * 5.4)},${n2(y + 9.4)} ${n2(x + k * 5.4)},${n2(y + 5.6)} L${n2(x + k * 4.2)},${n2(y + 4.2)}`);
      },
      over: true,
    },
    // a small silver tally counter (`color`) dangling from the near wrist on a loop (a.hand 0|1, default 1)
    clicker: {
      make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: "#3a3f44", "stroke-width": 0.55, "stroke-linecap": "round" }, g), b: el("circle", { r: 1.9, fill: a.color || "#c9cfd4", stroke: INK, "stroke-width": 0.7 }, g), win: el("path", { fill: "#3a3f44" }, g), btn: el("path", { fill: a.color || "#c9cfd4", stroke: INK, "stroke-width": 0.45 }, g) }),
      draw: (o, J, a) => {
        const i = a.hand ?? 1, w = lerpP(J.elbow[i], J.hand[i], 0.84), top = add(w, [0.3, 3.4]), c = add(w, [0.3, 5.6]);
        o.cord.setAttribute("d", `M${P(add(w, [-1.1, -0.2]))} Q${P(add(w, [0, 1.6]))} ${P(add(w, [1.1, -0.2]))} M${P(add(w, [0, 0.9]))} L${P(top)}`);
        o.b.setAttribute("cx", n2(c[0])); o.b.setAttribute("cy", n2(c[1]));
        o.win.setAttribute("d", `M${n2(c[0] - 1)},${n2(c[1] - 0.6)} L${n2(c[0] + 1)},${n2(c[1] - 0.6)} L${n2(c[0] + 1)},${n2(c[1] + 0.3)} L${n2(c[0] - 1)},${n2(c[1] + 0.3)} Z`);
        o.btn.setAttribute("d", `M${n2(c[0] - 0.45)},${n2(c[1] - 1.8)} L${n2(c[0] - 0.45)},${n2(c[1] - 2.7)} L${n2(c[0] + 0.45)},${n2(c[1] - 2.7)} L${n2(c[0] + 0.45)},${n2(c[1] - 1.8)} Z`);
      },
      over: true,
    },
    // a steel water bottle (`color`) clipped at the belt on the near hip by a small carabiner, hanging straight
    belt_bottle: {
      make: (F, a, g) => ({ clip: el("path", { fill: "none", stroke: "#5d646b", "stroke-width": 0.75, "stroke-linecap": "round" }, g), cap: el("path", { fill: "#3a3f44", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g), b: el("path", { fill: a.color || "#c9cfd4", stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g), hi: el("path", { fill: "none", stroke: "#f4f7f9", "stroke-width": 0.55, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const c = add(add(J.hip, mul(u, 1.4)), mul(perp, side ? -3.6 : back ? -6.8 : 6.8)), x = c[0], y = c[1];
        o.clip.setAttribute("d", `M${n2(x - 0.6)},${n2(y - 1)} C${n2(x - 1.4)},${n2(y + 0.4)} ${n2(x - 0.4)},${n2(y + 1.6)} ${n2(x)},${n2(y + 1.6)} C${n2(x + 0.8)},${n2(y + 1.2)} ${n2(x + 0.8)},${n2(y - 0.2)} ${n2(x + 0.3)},${n2(y - 1)}`);
        o.cap.setAttribute("d", `M${n2(x - 1.1)},${n2(y + 1.5)} L${n2(x + 1.1)},${n2(y + 1.5)} L${n2(x + 1.1)},${n2(y + 2.9)} L${n2(x - 1.1)},${n2(y + 2.9)} Z`);
        o.b.setAttribute("d", `M${n2(x - 1.7)},${n2(y + 3.8)} C${n2(x - 1.7)},${n2(y + 3.1)} ${n2(x - 1.1)},${n2(y + 2.8)} ${n2(x - 0.6)},${n2(y + 2.8)} L${n2(x + 0.6)},${n2(y + 2.8)} C${n2(x + 1.1)},${n2(y + 2.8)} ${n2(x + 1.7)},${n2(y + 3.1)} ${n2(x + 1.7)},${n2(y + 3.8)} L${n2(x + 1.7)},${n2(y + 10)} C${n2(x + 1.7)},${n2(y + 10.6)} ${n2(x + 1.3)},${n2(y + 10.9)} ${n2(x + 0.7)},${n2(y + 10.9)} L${n2(x - 0.7)},${n2(y + 10.9)} C${n2(x - 1.3)},${n2(y + 10.9)} ${n2(x - 1.7)},${n2(y + 10.6)} ${n2(x - 1.7)},${n2(y + 10)} Z`);
        o.hi.setAttribute("d", `M${n2(x - 0.9)},${n2(y + 4.2)} L${n2(x - 0.9)},${n2(y + 9.6)}`);
      },
      over: true,
    },
    // H2-E026 v04: a black security radio clipped at the belt on the near hip (short stubby antenna, a green LED), and
    // belt_blade = the broken POINT half of a sword pushed through the belt (jagged snapped end up, point down past the thigh)
    belt_radio: {
      make: (F, a, g) => ({ b: el("path", { fill: a.color || "#1e2124", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g), ant: el("path", { fill: "none", stroke: INK, "stroke-width": 1.1, "stroke-linecap": "round" }, g), led: el("circle", { r: 0.45, fill: "#59d36a" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const c = add(add(J.hip, mul(u, 1.2)), mul(perp, side ? 3.2 : back ? 6.6 : -6.6)), x = c[0], y = c[1];
        o.b.setAttribute("d", `M${n2(x - 1.6)},${n2(y - 2.6)} L${n2(x + 1.6)},${n2(y - 2.6)} L${n2(x + 1.6)},${n2(y + 3.4)} L${n2(x - 1.6)},${n2(y + 3.4)} Z`);
        o.ant.setAttribute("d", `M${n2(x + 0.9)},${n2(y - 2.6)} L${n2(x + 0.9)},${n2(y - 5.6)}`);
        o.led.setAttribute("cx", n2(x - 0.7)); o.led.setAttribute("cy", n2(y - 1.6));
      },
      over: true,
    },
    belt_blade: {
      make: (F, a, g) => ({ bl: el("path", { fill: "#cfd5da", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g), gd: el("path", { fill: "none", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g), gr: el("path", { fill: "none", stroke: "#6b4a2f", "stroke-width": 1.5, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const c = add(J.hip, mul(perp, side ? -2.6 : back ? 5.2 : -5.2)), d = [perp[0] * 0.28 - u[0], perp[1] * 0.28 - u[1]];
        const P = (k, s = 0) => [c[0] + d[0] * k + perp[0] * s, c[1] + d[1] * k + perp[1] * s], f = (p) => `${n2(p[0])},${n2(p[1])}`;
        // the POINT half: a jagged snapped end sticking up out of the belt, the blade running down past the thigh to its point
        o.gr.setAttribute("d", `M${f(P(-1.2, -1.6))} L${f(P(-1.2, 1.6))}`); // the belt it is pushed through
        o.gd.setAttribute("d", "");
        o.bl.setAttribute("d", `M${f(P(-3.4, -0.8))} L${f(P(-2.6, -0.2))} L${f(P(-3.6, 0.3))} L${f(P(-2.9, 0.8))} L${f(P(6.4, 0.8))} L${f(P(8.2, 0))} L${f(P(6.4, -0.8))} Z`);
      },
      over: true,
    },
  });

  // ---- props. Upright (PROP_UPRIGHT: screen-up without cast `carry`): stopwatch, clicker, bus_mirror, bus_mirror_small,
  // mirror_bundle, steel_bottle, padlock_bunch, bread_crate, oat_bag, bench. Along the forearm: first_aid_box (by its handle,
  // the box beyond the fist: hangs when the arm hangs, swings like a club), mop (handle through the fist, head on the far end).
  ["stopwatch", "clicker", "bus_mirror", "bus_mirror_small", "mirror_bundle", "steel_bottle", "padlock_bunch", "bread_crate", "oat_bag", "bench"].forEach((k) => PROP_UPRIGHT.add(k));
  PROPS.stopwatch = (g, o) => {
    const c = (o && o.color) || "#f07a1a";
    el("path", { d: "M-0.7,0.8 L-0.5,-1.6 M0.7,0.8 L0.5,-1.6", stroke: "#2e3236", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
    el("path", { d: "M-0.8,-9.7 L0.8,-9.7 L0.8,-8.1 L-0.8,-8.1 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
    el("path", { d: "M2.1,-7.9 L3,-8.8", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("circle", { cx: 0, cy: -4.8, r: 3.4, fill: c, stroke: INK, "stroke-width": 0.9 }, g);
    el("circle", { cx: 0, cy: -4.8, r: 2.4, fill: "#fbfaf4", stroke: INK, "stroke-width": 0.35 }, g);
    el("path", { d: "M0,-7 L0,-6.5 M2.2,-4.8 L1.7,-4.8 M0,-2.6 L0,-3.1 M-2.2,-4.8 L-1.7,-4.8", stroke: INK, "stroke-width": 0.35 }, g);
    el("path", { d: "M0,-4.8 L1,-6.5", stroke: "#c8322a", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    el("circle", { cx: 0, cy: -4.8, r: 0.35, fill: INK }, g);
  };
  PROPS.clicker = (g, o) => {
    const c = (o && o.color) || "#c9cfd4";
    el("circle", { cx: 0.3, cy: 0.6, r: 1.5, fill: "none", stroke: INK, "stroke-width": 1.5 }, g);
    el("circle", { cx: 0.3, cy: 0.6, r: 1.5, fill: "none", stroke: c, "stroke-width": 0.7 }, g);
    el("path", { d: "M-0.3,-7.1 L1.1,-7.1 L1.1,-5.6 L-0.3,-5.6 Z", fill: c, stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 0.4, cy: -3.4, r: 2.6, fill: c, stroke: INK, "stroke-width": 0.8 }, g);
    el("path", { d: "M-0.9,-4 L1.7,-4 L1.7,-2.9 L-0.9,-2.9 Z", fill: "#3a3f44" }, g);
    el("path", { d: "M-1.3,-4.6 C-1.3,-5.4 -0.6,-5.8 0,-5.9", fill: "none", stroke: "#ffffff", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
  };
  // the big round crossview mirror (≈ 0.45 m: r 13 units): dark back shell, black rubber rim, silvery convex face, a curved shine
  const mirrorDisc = (g, cx, cy, r) => {
    el("circle", { cx: n2(cx - r * 0.13), cy: n2(cy + r * 0.05), r: n2(r * 1.02), fill: "#2b2f33", stroke: INK, "stroke-width": n2(r * 0.09) }, g);
    el("circle", { cx: n2(cx), cy: n2(cy), r: n2(r), fill: "#1c1e21", stroke: INK, "stroke-width": n2(r * 0.08) }, g);
    el("circle", { cx: n2(cx), cy: n2(cy), r: n2(r * 0.84), fill: "#c4d0d7" }, g);
    el("circle", { cx: n2(cx + r * 0.12), cy: n2(cy - r * 0.1), r: n2(r * 0.62), fill: "#e4ecf0" }, g);
    const a0 = 200 * D2R, a1 = 252 * D2R, rr = r * 0.66;
    el("path", { d: `M${n2(cx + rr * Math.cos(a0))},${n2(cy + rr * Math.sin(a0))} A${n2(rr)},${n2(rr)} 0 0,1 ${n2(cx + rr * Math.cos(a1))},${n2(cy + rr * Math.sin(a1))}`, fill: "none", stroke: "#ffffff", "stroke-width": n2(r * 0.1), "stroke-linecap": "round" }, g);
  };
  const tapeBand = (g, a, b) => { const v = sub(b, a), l = Math.hypot(v[0], v[1]) || 1, nn = mul([-v[1] / l, v[0] / l], 2.1); el("path", { d: `M${P(add(a, nn))} L${P(add(b, nn))} L${P(sub(b, nn))} L${P(sub(a, nn))} Z`, fill: "#2f6fd0", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); };
  PROPS.bus_mirror = (g, o) => {
    const R = 13, stalk = (d) => pole(g, d, "#26292c", 3.6, 2.1), tape = o && o.tape;
    if (o && o.type === "prop") { // free object: the stalk planted in the ground (origin), the disc on top
      stalk("M0,0 L0,-20 C0,-23 1.6,-25 3.4,-26");
      if (tape) tapeBand(g, [0, -13], [0, -9]);
      mirrorDisc(g, 3.4, -38, R);
    } else if (o && o.grip === "stalk") { // held by the stalk in the fist, the disc beyond it along the forearm
      stalk("M0,-3 L0,10 C0,12.4 1.2,13.4 2.2,13.6");
      if (tape) tapeBand(g, [0, 3], [0, 7]);
      mirrorDisc(g, 2.2, 25.6, R);
    } else { // carried at the side, the hand on the top rim; the bracket arm sticks out of the back of the disc
      stalk("M-9,6 L-17,-1.6 L-19.6,-3.8");
      if (tape) tapeBand(g, [-11.6, 3.6], [-15, 0.4]);
      mirrorDisc(g, -4, 11.4, R);
      el("circle", { cx: 0, cy: 0, r: 1.8, fill: INK }, g);
    }
  };
  // the inside rear-view mirror (≈ 0.6 × 0.18 m): a wide black frame, silvery face, the mount stem on top; held up by its middle
  PROPS.bus_mirror_small = (g) => {
    el("path", { d: "M2,-13 L2,-15.6", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
    el("circle", { cx: 2, cy: -16.2, r: 1.2, fill: "#2b2f33", stroke: INK, "stroke-width": 0.6 }, g);
    el("rect", { x: -15, y: -13.2, width: 34, height: 10.6, rx: 2.6, fill: "#1c1e21", stroke: INK, "stroke-width": 0.9 }, g);
    el("rect", { x: -13.6, y: -11.8, width: 31.2, height: 7.8, rx: 1.8, fill: "#c4d0d7" }, g);
    el("path", { d: "M-9.4,-4.6 L-5.6,-11.2 M-6.6,-4.6 L-3.8,-9.4 M12,-4.6 L14.6,-9", fill: "none", stroke: "#ffffff", "stroke-width": 0.8, "stroke-linecap": "round", opacity: 0.85 }, g);
    el("circle", { cx: 0, cy: 0, r: 1.8, fill: INK }, g);
  };
  // a big round bundle (a mirror) wrapped in grey cloth, string-tied, the cloth gathered into a tuft where the hand holds it
  PROPS.mirror_bundle = (g) => {
    const cx = -2, cy = 14.4, r = 13.4;
    let d = ""; for (let k = 0; k <= 14; k++) { const a = (-75 + k * (330 / 14)) * D2R, rr = r * (1 + 0.04 * Math.sin(k * 2.3)), p = [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; d += (k ? " L" : "M") + P(p); }
    el("path", { d: d + " L-0.6,1.4 L-3.6,1.6 Z", fill: "#9ea3a6", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.8,1.6 C-6,4 -10.4,8 -12.6,13 M-1.4,1.8 C1,6 3.4,9 8.6,10.4 M-8,22.6 C-4,24.6 2,24.4 6.4,21.6 M-12.4,18.6 C-10,17.4 -7.6,17.6 -5.4,19", fill: "none", stroke: "#7d8286", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
    el("path", { d: `M${cx - r},${cy} C${cx - r * 0.4},${cy - 1.6} ${cx + r * 0.4},${cy - 1.6} ${cx + r},${cy} M${cx},${cy - r + 0.4} C${cx - 1.4},${cy - r * 0.3} ${cx - 1.4},${cy + r * 0.3} ${cx},${cy + r}`, fill: "none", stroke: "#e2d6a8", "stroke-width": 0.9 }, g);
    el("path", { d: "M-4.6,-1.6 L-2,1.4 L0.6,-1.8 L0,2.4 L-4.2,2.4 Z", fill: "#9ea3a6", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.2,2.6 L0,2.6", stroke: "#e2d6a8", "stroke-width": 1.2, "stroke-linecap": "round" }, g);
  };
  PROPS.steel_bottle = (g, o) => {
    const c = (o && o.color) || "#c9cfd4";
    el("circle", { cx: 0, cy: -9.6, r: 0.9, fill: "none", stroke: "#3a3f44", "stroke-width": 0.6 }, g);
    el("path", { d: "M-1,-8.8 L1,-8.8 L1,-7 L-1,-7 Z", fill: "#3a3f44", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M-1.9,-5.6 C-1.9,-6.4 -1.3,-6.9 -0.8,-7 L0.8,-7 C1.3,-6.9 1.9,-6.4 1.9,-5.6 L1.9,4.6 C1.9,5.4 1.4,5.8 0.6,5.8 L-0.6,5.8 C-1.4,5.8 -1.9,5.4 -1.9,4.6 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.1,-5 L-1.1,4", stroke: "#f4f7f9", "stroke-width": 0.55, "stroke-linecap": "round" }, g);
  };
  PROPS.first_aid_box = (g) => {
    pole(g, "M-2.8,2.6 L-2.8,0.6 C-2.8,-0.8 2.8,-0.8 2.8,0.6 L2.8,2.6", "#3a3f44", 1.7, 0.8);
    el("path", { d: "M-6.6,2.6 L6.6,2.6 C7.2,2.6 7.6,3 7.6,3.6 L7.6,12.2 C7.6,12.8 7.2,13.2 6.6,13.2 L-6.6,13.2 C-7.2,13.2 -7.6,12.8 -7.6,12.2 L-7.6,3.6 C-7.6,3 -7.2,2.6 -6.6,2.6 Z", fill: "#2f8a3a", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-7.6,5 L7.6,5", stroke: "#1f6328", "stroke-width": 0.7 }, g);
    el("path", { d: "M-1,6.2 L1,6.2 L1,8 L2.8,8 L2.8,10 L1,10 L1,11.8 L-1,11.8 L-1,10 L-2.8,10 L-2.8,8 L-1,8 Z", fill: "#fbfaf4" }, g);
  };
  // a bunch of padlocks tied on a cord (hangs from the hand or a door handle). g.__tick(t, amp) jiggles them (amp 0 = still)
  PROPS.padlock_bunch = (g) => {
    el("path", { d: "M0,0 L0,2.2", stroke: "#8f7f58", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
    el("circle", { cx: 0, cy: 3.4, r: 1.3, fill: "none", stroke: "#8e959b", "stroke-width": 0.8 }, g);
    const L = [[-3.4, 4.6, -18, 2.4], [3.4, 4.6, 16, 2.4], [-1.4, 4.8, -6, 5.2], [1.8, 4.8, 8, 4.4], [0.2, 5, 1, 1]];
    const locks = L.map(([hx, hy, r, s]) => { el("path", { d: `M0,3.6 L${hx},${n2(hy + s)}`, stroke: "#8f7f58", "stroke-width": 0.5 }, g); const sg = el("g", {}, g), ig = el("g", { transform: "scale(0.56) translate(-0.5,9.2)" }, sg); PROPS.padlock(ig); return { sg, hx, hy: hy + s, r }; });
    g.__tick = (t, amp) => locks.forEach((L2, k) => { const j = (amp || 0) * (11 * Math.sin(t * 31 + k * 1.7) + 6 * Math.sin(t * 47 + k * 0.9)); L2.sg.setAttribute("transform", `translate(${n2(L2.hx)},${n2(L2.hy)}) rotate(${n2(L2.r + j)})`); });
    g.__tickFree = true; g.__tick(0, 0);
  };
  // a long mop: aluminium handle through the fist (along the forearm), the blue socket and a cotton head on the far end
  PROPS.mop = (g) => {
    pole(g, "M0,-38 L0,29", "#c9cfd4", 2.7, 1.4);
    el("path", { d: "M-1.9,28 L1.9,28 L2.2,31.4 L-2.2,31.4 Z", fill: "#3a6fb0", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-2.2,31.4 C-6,33.4 -7.2,37.6 -6.6,41.4 L-4.8,39.8 L-3.8,42.6 L-2,40.2 L-0.6,43 L0.8,40.2 L2.2,42.8 L3.6,39.8 L5,42.2 L6.6,40.4 C7.2,36.6 5.8,33.4 2.2,31.4 Z", fill: "#e8e3d4", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-3.6,34 L-4.4,39.6 M-1,34 L-1.4,40.6 M1.6,34 L1.8,40.6 M4,34 L4.6,39.2", fill: "none", stroke: "#bdb6a3", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
  };
  // a plastic bread crate full of loaves, held in front in both hands (CARRY both)
  PROPS.bread_crate = (g, o) => {
    const c = (o && o.color) || "#c8452a";
    for (const [x, h] of [[-7, 5.4], [5.6, 5], [-0.6, 6.4]]) { el("path", { d: `M${x - 3.8},-1.4 C${x - 3.8},${-1.4 - h * 1.25} ${x + 3.8},${-1.4 - h * 1.25} ${x + 3.8},-1.4 Z`, fill: "#c98a42", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); el("path", { d: `M${x - 1.8},${n2(-1.6 - h * 0.62)} l1.2,-1.2 M${x + 0.4},${n2(-1.4 - h * 0.6)} l1.2,-1.2`, stroke: "#f0c787", "stroke-width": 0.6, "stroke-linecap": "round" }, g); }
    el("path", { d: "M-11,-2 L11,-2 L10.4,10 L-10.4,10 Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-10.7,3 L10.7,3 M-10.5,6.6 L10.5,6.6 M-5.2,3 L-5.1,10 M0,3 L0,10 M5.2,3 L5.1,10", fill: "none", stroke: shadeC(c, 0.7), "stroke-width": 0.8 }, g);
    el("path", { d: "M-9.2,-0.6 L-6,-0.6 L-6,1 L-9.2,1 Z M6,-0.6 L9.2,-0.6 L9.2,1 L6,1 Z", fill: "#3a2a24" }, g);
  };
  // a drawstring cloth bag of oats (hangs from the hand or a `rope` load: the tied neck at the origin)
  PROPS.oat_bag = (g) => {
    el("path", { d: "M-2.1,2.6 C-7.6,3.8 -8.2,12.6 -6.2,15.4 C-3,16.8 3,16.8 6.2,15.4 C8.2,12.6 7.6,3.8 2.1,2.6 Z", fill: "#e3d6ae", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.6,0.4 L1.6,0.4 L2.2,2.8 L-2.2,2.8 Z", fill: "#cdbd8c", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-2.2,1.8 C-4.6,1.4 -4.8,-0.4 -3,-0.8 M2.2,1.8 C4.2,2.6 4.6,4.6 3.4,5.4", fill: "none", stroke: "#8f7f58", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
    el("path", { d: "M-4.4,6.4 C-5.2,9 -5,12 -4,14 M1.4,5.4 C2.6,8 2.8,11 2.2,14.4", fill: "none", stroke: "#c4b588", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
  };
  // the changing-room bench: a free floor prop (origin = the floor under its middle, side view, 70 × 26 units: wooden seat on a
  // steel frame with a shoe rail) or held in both hands (CARRY: near end in the fists, the bench pointing forward — ram it)
  PROPS.bench = (g, o) => {
    const wood = (o && o.color) || "#c49a5c";
    if (o && o.type === "prop") {
      pole(g, "M-30,-22 L-30,-1 M30,-22 L30,-1 M-30,-8 L30,-8", "#4a5056", 2.6, 1.4);
      el("path", { d: "M-35,-27 L35,-27 L35,-22 L-35,-22 Z", fill: wood, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-34,-24.6 L34,-24.6", stroke: shadeC(wood, 0.72), "stroke-width": 0.6 }, g);
      for (const x of [-30, 30]) el("path", { d: `M${x - 2.4},0 L${x + 2.4},0`, stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
    } else {
      pole(g, "M-3,2.5 L-3,22 M57,2.5 L57,22 M-3,15 L57,15", "#4a5056", 2.6, 1.4);
      el("path", { d: "M-8,-2 L62,-2 L62,3 L-8,3 Z", fill: wood, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-7,0.6 L61,0.6", stroke: shadeC(wood, 0.72), "stroke-width": 0.6 }, g);
    }
  };
  // an aluminium ladder (free prop: origin = its foot, standing up `len` units — default 140 ≈ 2.4 m; `rot` leans it, 90 = lying)
  PROPS.ladder = (g, o) => {
    const len = (o && o.len) || 140, n = Math.max(2, Math.round(len / 16.6));
    let r = ""; for (let k = 1; k < n; k++) r += `M-7,${n2(-k * len / n)} L7,${n2(-k * len / n)} `;
    pole(g, r, "#c9cfd4", 2.4, 1.2);
    pole(g, `M-8,0 L-8,${-len} M8,0 L8,${-len}`, "#c9cfd4", 3.2, 1.8);
    el("path", { d: "M-10,0 L-6,0 M6,0 L10,0", stroke: "#2b2b2b", "stroke-width": 2.2, "stroke-linecap": "round" }, g);
  };
  // a tiny colour helper for the props above (darker / lighter shade of a #rrggbb)
  function shadeC(hex, k) { const v = parseInt(String(hex).replace("#", ""), 16), c = (x) => Math.max(0, Math.min(255, Math.round(x * k))).toString(16).padStart(2, "0"); return `#${c((v >> 16) & 255)}${c((v >> 8) & 255)}${c(v & 255)}`; }
  // ---- pose hatch_lean: half out of a roof hatch (the bus's `hatch_kneel` seat): kneeling inside, leaning forward over the
  // roof on the forearms; the legs are hidden by the body. Cycle bang: the dead hammering at a surface / a mirror (actor:
  // cycle: { name: "bang", rate: 1.6 }) — the crowd's `bang` behaviour as a cycle.
  Object.assign(POSE, {
    hatch_lean: () => ({ lean: 30, bob: 20, ht: 6, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ ik: [24, -31], elbow: "down" }, { ik: [28, -32], elbow: "down" }] }),
  });
  CYCLE.bang = (ph) => { const th = ph * 2 * Math.PI, p = POSE.z_bang(); p.lean = 10 + 3 * Math.max(0, Math.sin(th)); p.arms = [{ a: 100 + 16 * Math.sin(th), e: -30 + 10 * Math.sin(th) }, { a: 120 + 16 * Math.sin(th + 2.2), e: -40 + 10 * Math.sin(th + 2.2) }]; return p; };

  // ---- H2-E014 (surgeon, hospital, 2026-10-25)
  // Hair: long_straight (women's set v2: long, straight, glossy, a blunt hem just below the shoulders, a side parting; optional
  // white lock: hair { style, color, streak: "#f2f0ea" }), high_top (men's black high-top fade: faded sides, a tall flat-topped
  // block). Generic hair additions: a style's `streak` shapes (drawn only when the cast hair sets `streak`) and `gloss` sheen.
  // Body: chest_radio (a black two-way radio clipped high on the chest), mask_neck (a surgical mask hanging under the chin),
  // plaster (plaster-of-Paris casts: arms / legs / a hand splint; `soft` = wet and sagging). Props: umbrella (closed = a spear /
  // walking stick along the forearm; `open` = over the head), tv_camera (on the shoulder), doctor_bag, capsule (a pneumatic-tube
  // sample capsule with a phone inside), water_drum (by its handle or `back: true`), scope (a flexible endoscope, `len`),
  // salt_sachet, gloves_blue (a pair of blue nitrile gloves; `gloves` has fixed colours). Pose cam_shoulder.
  // Hand index (every view): arms[0] / hand 0 is drawn to screen-LEFT in front and back views, so with face 1 hand 0 is the
  // figure's RIGHT hand in front view and its LEFT hand in back view (face -1 mirrors both); in side view both arms are one
  // line with no near / far — hand 1 is the usual prop hand.
  {
    // a lock of hair: a filled ribbon along the cubic p0→p3 (control c1, c2), half-width w0 → w1, square ends
    const ribbon = (p0, c1, c2, p3, w0, w1, n) => {
      n = n || 14; const L1 = [], R1 = [];
      for (let k = 0; k <= n; k++) {
        const t = k / n, mt = 1 - t;
        const p = [0, 1].map((i) => mt * mt * mt * p0[i] + 3 * mt * mt * t * c1[i] + 3 * mt * t * t * c2[i] + t * t * t * p3[i]);
        const d = [0, 1].map((i) => 3 * mt * mt * (c1[i] - p0[i]) + 6 * mt * t * (c2[i] - c1[i]) + 3 * t * t * (p3[i] - c2[i]));
        const l = Math.hypot(d[0], d[1]) || 1, nn = [-d[1] / l, d[0] / l], w = lerp(w0, w1, t);
        L1.push(add(p, mul(nn, w))); R1.push(sub(p, mul(nn, w)));
      }
      return "M" + L1.map(P).join(" L") + " L" + R1.reverse().map(P).join(" L") + " Z";
    };
    // long, straight, glossy, blunt-cut just below the shoulders (y ≈ 16.6 head units; the shoulders sit ≈ 12.5 under the head
    // centre), side parting on the figure's right (front view x −3, back view x +3, the near side in side view)
    HAIR.long_straight = {
      side: "M-9.2,4 C-11.8,-4 -7.6,-12.8 0.6,-12.6 C7,-12.4 10.6,-8.8 10.1,-2.6 C9.2,-5 7,-6.6 3.6,-6.8 C0.8,-6.9 -1.6,-5.6 -2.8,-3 C-3.6,-1 -3.8,2 -4.2,5.4 C-4.4,7.2 -5,8 -6,8 A10,10 0 0,1 -9.2,4 Z",
      front: "M-9.8,3 C-12.6,-6 -7,-12.8 0,-12.8 C7,-12.8 12.6,-6 9.8,3 C9,-1 7.6,-3.6 5.4,-5 C2.4,-6.8 -2,-6.4 -4.6,-7.6 C-7.2,-6 -8.8,-2.4 -9.8,3 Z",
      back: "M-10,0 C-11,-8 -6,-12.8 0,-12.8 C6,-12.8 11,-8 10,0 A10,10 0 0,1 -10,0 Z",
      under: {
        side: "M-5,-1 C-10.8,-2.6 -12.8,2.6 -12.8,9 L-12.8,15.8 C-12.8,16.4 -12.4,16.7 -11.8,16.7 L-4.6,16.7 C-4,16.7 -3.7,16.3 -3.7,15.6 C-3.8,12 -3.6,8.4 -2.6,6 Z",
        front: "M-8.6,-2.4 C-12.2,0 -12.9,5.6 -12.8,10.4 L-12.7,15.9 C-12.7,16.4 -12.3,16.7 -11.8,16.7 L-7.6,16.7 C-7.1,16.7 -6.8,16.4 -6.8,15.8 C-6.9,10 -7.2,4 -7,-1.2 Z M8.6,-2.4 C12.2,0 12.9,5.6 12.8,10.4 L12.7,15.9 C12.7,16.4 12.3,16.7 11.8,16.7 L7.6,16.7 C7.1,16.7 6.8,16.4 6.8,15.8 C6.9,10 7.2,4 7,-1.2 Z",
        back: "M-10,-2 C-12.4,2.6 -12.8,9 -12.6,15.9 C-12.6,16.4 -12.2,16.7 -11.6,16.7 L11.6,16.7 C12.2,16.7 12.6,16.4 12.6,15.9 C12.8,9 12.4,2.6 10,-2 Z",
      },
      lines: {
        side: "M-2,-11.6 C-5.6,-9.6 -7.8,-5 -8.4,1.4 M3.6,-11.8 C0.6,-10.4 -1.4,-8 -2.2,-4.6",
        front: "M-3,-12.7 L-3.2,-10.6 M-2.2,-10.8 C1.6,-10 5.6,-8.4 8.2,-4.8 M-3.8,-10.4 C-6.6,-8.6 -8.6,-5 -9.4,0.6",
        back: "M3,-12.7 L3,-6 M-4,-11.6 C-7.4,-6 -8.4,-2 -8.4,4 M7.6,-9.6 C8.8,-6 9,-2 8.6,3",
      },
      gloss: {
        side: "M-6.8,-7.4 C-4.8,-10.2 -1.6,-11.4 1.6,-11.2",
        front: "M-8.4,-6.4 C-7,-9.4 -5.2,-11 -3.8,-11.6 M1,-11.4 C3.4,-11 5.6,-9.8 7.2,-8",
        back: "M-7.6,-7.4 C-5.4,-10.6 -2.6,-11.8 0.6,-11.8",
      },
      streak: {
        side: ribbon([1.2, -11.9], [5.6, -11.6], [8.8, -8.8], [9.3, -4.6], 0.55, 0.9),
        front: ribbon([-2.8, -11.9], [2.4, -11.4], [8.6, -8.4], [9.55, 1.2], 0.6, 0.5),
        back: ribbon([3, -12], [5.6, -10.4], [7.5, -4], [7.8, 11.4], 0.6, 1),
        under: {
          side: "",
          front: ribbon([9.6, -2], [10.2, 4], [10.2, 10], [10.15, 15.9], 0.6, 0.9),
          back: ribbon([7.76, 6], [7.86, 9], [8, 12], [8.1, 15.9], 1, 1.05),
        },
      },
    };
    // men's high-top fade: short faded sides hugging the head (the `gloss` hatching lightens them), a tall flat-topped block
    HAIR.high_top = {
      side: "M-10,1.2 C-10.8,-2.6 -10.8,-6 -9.6,-8.6 L-9.4,-15.11 C-9.4,-15.84 -8.6,-16.2 -7.4,-16.2 L6.8,-16.2 C8,-16.2 8.8,-15.84 8.8,-15.11 L8.8,-9.2 C9.6,-8.2 9.5,-6.2 9.1,-4.6 C7,-6 4.4,-6.6 1.6,-6.4 C-0.8,-6.1 -2.4,-4.8 -3,-2.6 L-3.4,0.8 C-5.2,1.9 -8,2.2 -10,1.2 Z",
      front: "M-10.2,-0.6 C-10.7,-4 -10.5,-6.6 -9.6,-8.6 L-9.4,-15.11 C-9.4,-15.84 -8.6,-16.2 -7.4,-16.2 L7.4,-16.2 C8.6,-16.2 9.4,-15.84 9.4,-15.11 L9.6,-8.6 C10.5,-6.6 10.7,-4 10.2,-0.6 L8.5,-3.8 L8,-6.6 L-8,-6.6 L-8.5,-3.8 Z",
      back: "M-9.6,4.6 C-10.8,0 -10.8,-5 -9.6,-8.6 L-9.4,-15.11 C-9.4,-15.84 -8.6,-16.2 -7.4,-16.2 L7.4,-16.2 C8.6,-16.2 9.4,-15.84 9.4,-15.11 L9.6,-8.6 C10.8,-5 10.8,0 9.6,4.6 C8.4,7.4 5,9.3 0,9.5 C-5,9.3 -8.4,7.4 -9.6,4.6 Z",
      lines: {
        side: "M-9.4,-8.96 C-4,-9.44 3,-9.44 8.6,-9.2 M-5.6,-15.84 L-5.6,-10.89 M-1.2,-15.96 L-1.2,-10.77 M3.4,-15.96 L3.4,-10.77",
        front: "M-9.4,-9.08 C-4,-9.57 4,-9.57 9.4,-9.08 M-4.6,-15.84 L-4.6,-10.77 M0,-15.96 L0,-10.65 M4.6,-15.84 L4.6,-10.77",
        back: "M-9.4,-8.96 C-4,-9.44 4,-9.44 9.4,-8.96 M-4.6,-15.84 L-4.6,-10.77 M0,-15.96 L0,-10.65 M4.6,-15.84 L4.6,-10.77",
      },
      gloss: {
        side: "M-8.6,-7.6 L-8.9,-5 M-7.2,-7.4 L-7.5,-4 M-5.8,-7.4 L-6,-3.4 M-4.4,-7.1 L-4.4,-4.2 M-8.6,-15.48 C-4,-15.72 3,-15.72 7.8,-15.48",
        front: "M-9.2,-7.6 L-9.4,-3.4 M-8,-5.6 L-8.2,-2.4 M9.2,-7.6 L9.4,-3.4 M8,-5.6 L8.2,-2.4 M-8.4,-15.48 C-3,-15.72 3,-15.72 8.4,-15.48",
        back: "M-9.2,-7.4 L-9.4,-3 M-7.6,-7.2 L-7.6,-4 M7.6,-7.2 L7.6,-4 M9.2,-7.4 L9.4,-3 M-8.4,-15.48 C-3,-15.72 3,-15.72 8.4,-15.48",
      },
    };

    // ---- plaster casts: a lumpy closed outline round the bone A→B (half-widths w0 → w1), rounded ends; `sag` pulls the middle
    // down the screen (wet plaster), wob = lumpiness. Returns { d, low } (low = the lowest outline point: where a drip hangs)
    const castShape = (A, B, w0, w1, wob, seed, sag, capA, capB) => {
      const v0 = sub(B, A), l = Math.hypot(v0[0], v0[1]) || 1, v = [v0[0] / l, v0[1] / l], nn = [-v[1], v[0]], N = 7, Lp = [], Rp = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N, c = add(lerpP(A, B, t), [0, sag * Math.sin(Math.PI * t)]);
        const w = lerp(w0, w1, t) + (k && k < N ? wob * Math.sin(k * 2.3 + seed) : 0), w2 = lerp(w0, w1, t) + (k && k < N ? wob * Math.sin(k * 1.7 + seed * 1.3 + 1) : 0);
        Lp.push(add(c, mul(nn, w))); Rp.push(sub(c, mul(nn, w2)));
      }
      const smooth2 = (pts) => { let d = ""; for (let i = 1; i < pts.length - 1; i++) d += ` Q${P(pts[i])} ${P(lerpP(pts[i], pts[i + 1], 0.5))}`; return d + ` L${P(pts[pts.length - 1])}`; };
      const tipB = add(add(B, mul(v, capB)), [0, sag * 0]), tipA = sub(A, mul(v, capA));
      const R = Rp.slice().reverse();
      const d = `M${P(Lp[0])}` + smooth2(Lp) + ` Q${P(add(tipB, mul(nn, w1 * 0.9)))} ${P(tipB)} Q${P(sub(tipB, mul(nn, w1 * 0.9)))} ${P(R[0])}` + smooth2(R) + ` Q${P(sub(tipA, mul(nn, w0 * 0.9)))} ${P(tipA)} Q${P(add(tipA, mul(nn, w0 * 0.9)))} ${P(Lp[0])} Z`;
      const all = Lp.concat(Rp).slice(), low = all.reduce((m, q) => (q[1] > m[1] ? q : m), all[0]);
      const wrap = (t, dt) => { const a = add(lerpP(A, B, t), [0, sag * Math.sin(Math.PI * t)]), b = add(lerpP(A, B, t + dt), [0, sag * Math.sin(Math.PI * (t + dt))]), w = lerp(w0, w1, t) * 0.92; return `M${P(add(a, mul(nn, w)))} Q${P(add(lerpP(a, b, 0.5), mul(v, 0.3)))} ${P(sub(b, mul(nn, w)))}`; };
      return { d, low, wrap };
    };
    Object.assign(BODY, {
      // a black two-way radio clipped high on the left chest, a stubby antenna up past the shoulder, a grey grille; hidden in back view
      chest_radio: {
        make: (F, a, g) => ({ ant: el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round" }, g), knob: el("circle", { r: 0.75, fill: INK }, g), box: el("path", { fill: a.color || "#1d1f22", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), gr: el("path", { fill: "none", stroke: "#8a9096", "stroke-width": 0.5, "stroke-linecap": "round" }, g), clip: el("path", { fill: "none", stroke: "#3a3f44", "stroke-width": 0.8, "stroke-linecap": "round" }, g) }),
        draw: (o, J) => {
          if (J.view === "back") { ["ant", "box", "gr", "clip"].forEach((k) => o[k].setAttribute("d", "")); o.knob.setAttribute("opacity", 0); return; }
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          const c = add(add(J.sh, mul(u, -6.4)), mul(perp, side ? 2.4 : 3.8));
          o.box.setAttribute("d", quadAt(u, perp, c, 1.75, 2.9));
          const a0 = add(add(c, mul(u, 2.9)), mul(perp, 0.85)), a1 = add(a0, mul(u, 7.6));
          o.ant.setAttribute("d", `M${P(a0)} L${P(a1)}`); o.knob.setAttribute("opacity", 1); o.knob.setAttribute("cx", n2(a1[0])); o.knob.setAttribute("cy", n2(a1[1]));
          const gl = (k) => `M${P(add(add(c, mul(u, k)), mul(perp, -1)))} L${P(add(add(c, mul(u, k)), mul(perp, 1)))}`;
          o.gr.setAttribute("d", `${gl(1.4)} ${gl(0.6)} ${gl(-0.2)}`);
          o.clip.setAttribute("d", `M${P(add(add(c, mul(u, 2.6)), mul(perp, -1)))} L${P(add(add(c, mul(u, 3.5)), mul(perp, -1)))}`);
        },
        over: true,
      },
      // a white surgical mask hanging round the neck under the chin: a pleated panel (2 thin pleat lines), ear loops up to the
      // sides of the head; hidden in back view. a = { type: "mask_neck", color? }
      mask_neck: {
        make: (F, a, g) => ({ loops: el("path", { fill: "none", stroke: "#c9d2d6", "stroke-width": 0.55, "stroke-linecap": "round" }, g), m: el("path", { fill: a.color || "#eef3f4", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), pl: el("path", { fill: "none", stroke: "#a9b6ba", "stroke-width": 0.45, "stroke-linecap": "round" }, g) }),
        draw: (o, J) => {
          if (J.view === "back") { ["loops", "m", "pl"].forEach((k) => o[k].setAttribute("d", "")); return; }
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          const c = add(add(J.neck, mul(u, -2.5)), mul(perp, side ? 2.4 : 0)), hw = side ? 2.7 : 4.5, hh = 2.5;
          const q = (x, y) => add(add(c, mul(perp, x)), mul(u, y));
          o.m.setAttribute("d", `M${P(q(-hw, hh))} Q${P(q(0, hh + 0.5))} ${P(q(hw, hh))} L${P(q(hw * 0.9, -hh))} Q${P(q(0, -hh - 0.9))} ${P(q(-hw * 0.9, -hh))} Z`);
          o.pl.setAttribute("d", `M${P(q(-hw * 0.92, 0.7))} Q${P(q(0, 1))} ${P(q(hw * 0.92, 0.7))} M${P(q(-hw * 0.9, -0.7))} Q${P(q(0, -0.5))} ${P(q(hw * 0.9, -0.7))}`);
          const hc = J.head.c;
          o.loops.setAttribute("d", side
            ? `M${P(q(-hw, hh * 0.6))} Q${P(add(J.neck, mul(perp, -6)))} ${P(add(hc, [-3, 6]))}`
            : `M${P(q(-hw, hh * 0.6))} Q${P(add(J.neck, mul(perp, -9.6)))} ${P(add(hc, mul(perp, -9.4)))} M${P(q(hw, hh * 0.6))} Q${P(add(J.neck, mul(perp, 9.6)))} ${P(add(hc, mul(perp, 9.4)))}`);
        },
        over: true,
      },
      // plaster-of-Paris casts, OVER the stick lines: a = { type: "plaster", arms: [0, 1] (forearm: just below the elbow → the
      // knuckles), legs: [0, 1] (shin: knee → ankle), hand: 0|1 (a hand-and-wrist splint, a white mitt, fingers straight),
      // soft: true (wet, sagging, greyer #d9d6cc, a drip), color (default #f4f2ea) }
      plaster: {
        make: (F, a, g) => {
          const col = a.color || (a.soft ? "#d9d6cc" : "#f4f2ea"), wl = a.soft ? "#b5b1a6" : "#cfcabd";
          const part = () => ({ b: el("path", { fill: col, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), w: el("path", { fill: "none", stroke: wl, "stroke-width": 0.5, "stroke-linecap": "round" }, g), drip: a.soft ? el("path", { fill: col, stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g) : null });
          return { arms: (a.arms || []).map((i) => ({ i, ...part() })), legs: (a.legs || []).map((i) => ({ i, ...part() })), hand: a.hand != null ? { i: a.hand, ...part() } : null };
        },
        draw: (o, J, a) => {
          const soft = !!a.soft, wob = soft ? 0.32 : 0.16, sag = soft ? 0.9 : 0;
          const put = (p, S, k) => {
            p.b.setAttribute("d", S.d);
            p.w.setAttribute("d", k === 2 ? S.wrap(0.5, 0.12) : `${S.wrap(0.3, 0.1)} ${S.wrap(0.66, 0.1)}`);
            if (p.drip) { const [x, y] = S.low; p.drip.setAttribute("d", `M${n2(x - 0.55)},${n2(y - 0.3)} C${n2(x - 0.55)},${n2(y + 1.4)} ${n2(x - 0.9)},${n2(y + 2.2)} ${n2(x)},${n2(y + 2.8)} C${n2(x + 0.9)},${n2(y + 2.2)} ${n2(x + 0.55)},${n2(y + 1.4)} ${n2(x + 0.55)},${n2(y - 0.3)} Z`); }
          };
          o.arms.forEach((p) => { const e = J.elbow[p.i], h = J.hand[p.i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1; put(p, castShape(lerpP(e, h, 0.14), add(h, mul(v, 1.3 / l)), 2.45, 2.15, wob, 3 + p.i, sag, 0.8, 1.4), 1); });
          o.legs.forEach((p) => put(p, castShape(lerpP(J.knee[p.i], J.foot[p.i], 0.07), lerpP(J.knee[p.i], J.foot[p.i], 0.97), 2.9, 2.45, wob, 7 + p.i, sag, 0.9, 0.9), 1));
          if (o.hand) { const p = o.hand, e = J.elbow[p.i], h = J.hand[p.i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1; put(p, castShape(lerpP(e, h, 0.7), add(h, mul(v, 4.2 / l)), 1.95, 2.25, wob * 0.7, 11 + p.i, sag * 0.5, 0.6, 1.8), 2); }
        },
        over: true,
      },
    });

    // ---- props
    ["doctor_bag", "capsule", "water_drum", "salt_sachet", "gloves_blue", "teapot", "jug"].forEach((k) => PROP_UPRIGHT.add(k));
    // `place(g, o, fn)`: a prop that positions itself (g.__place) — fn(J, cur) returns the transform; cur = the live prop object
    const place = (g, o, fn) => { g.__place = (J, st) => { const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {}; const t = fn(J, cur); if (t == null) return false; g.setAttribute("transform", t); return true; }; };
    // umbrella (≈ 1 m, `color` default magenta #c8237a). Closed (default): along the forearm — the hook handle behind the fist,
    // the furled canopy and the steel spike beyond it (arm hanging = a walking stick, its tip on the floor; arm forward = a spear,
    // tip forward). open: true = screen-up over the head from the raised hand: shaft, 8-rib dome, scalloped hem.
    PROPS.umbrella = (g, o) => {
      const c = (o && o.color) || "#c8237a", dk = shadeC(c, 0.7);
      if (!(o && o.open)) {
        pole(g, "M0,3 L0,-1.4 C0,-6 -5.6,-6.2 -5.8,-2.2", "#2e2420", 2.8, 1.5);
        pole(g, "M0,2 L0,40", "#2b2b2b", 1.7, 0.8);
        el("path", { d: "M-0.9,6.4 C-2.8,11 -3.3,17 -2.9,24 C-2.5,30 -1.4,34.6 -0.5,38.4 L0.5,38.4 C1.4,34.6 2.5,30 2.9,24 C3.3,17 2.8,11 0.9,6.4 Z", fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
        el("path", { d: "M-1.2,9 C-1.2,17 -0.6,28 0,36.6 M1.6,10.4 C1.8,16 1.6,24 0.9,30", fill: "none", stroke: dk, "stroke-width": 0.55, "stroke-linecap": "round" }, g);
        el("path", { d: "M-3,20.6 L3,20.6 L3,22.6 L-3,22.6 Z", fill: dk, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
        el("path", { d: "M-0.55,38.2 L0.55,38.2 L0.2,44.6 L-0.2,44.6 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
        return;
      }
      pole(g, "M0,6 L0,-38", "#2b2b2b", 1.7, 0.8);
      pole(g, "M0,2 L0,6.4 C0,10.4 -4.8,10.6 -5,7", "#2e2420", 2.8, 1.5);
      const hem = [[27, -20], [19.1, -18.1], [0, -17.3], [-19.1, -18.1], [-27, -20]];
      let d = "M-27,-20 C-25.4,-31 -13.4,-37.4 0,-37.4 C13.4,-37.4 25.4,-31 27,-20";
      for (let k = 1; k < hem.length; k++) { const a0 = hem[k - 1], a1 = hem[k], m = lerpP(a0, a1, 0.5); d += ` Q${n2(m[0])},${n2(m[1] - 3.4)} ${P(a1)}`; }
      el("path", { d: d + " Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M0,-37.4 Q11.6,-34 19.1,-18.1 M0,-37.4 L0,-17.3 M0,-37.4 Q-11.6,-34 -19.1,-18.1 M0,-37.4 Q20,-33 27,-20 M0,-37.4 Q-20,-33 -27,-20", fill: "none", stroke: dk, "stroke-width": 0.7, "stroke-linecap": "round" }, g);
      el("path", { d: "M-15,-31.4 C-10,-34.6 -4,-35.8 1,-35.8", fill: "none", stroke: "#ffffff", "stroke-width": 1, opacity: 0.28, "stroke-linecap": "round" }, g);
      for (const p of hem) el("circle", { cx: p[0], cy: p[1], r: 0.6, fill: "#2b2b2b" }, g);
      pole(g, "M0,-37.4 L0,-41.4", "#c9cfd4", 1.6, 0.8);
      place(g, o, (J, cur) => `translate(${P(J.hand[cur.hand ?? 1])}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`);
    };
    // a shoulder-mounted broadcast camera (plain dark grey, no text): it sits on the figure's RIGHT shoulder whatever the hand —
    // side view: the body along the shoulder behind the head, lens forward past the face; front view: lens to camera at screen-
    // left of the head; back view: the rear (battery) at screen-right. Put the hand on the lens with pose cam_shoulder.
    PROPS.tv_camera = (g, o) => {
      const body = "#4a4f55", dark = "#2e3236";
      const sideG = el("g", {}, g), frontG = el("g", {}, g), backG = el("g", {}, g);
      // side (origin = the shoulder, +x forward)
      el("path", { d: "M-20,-1.6 L-12,-1.6 L-12,0.4 L-20,0.4 Z", fill: dark, stroke: INK, "stroke-width": 0.7 }, sideG);
      pole(sideG, "M-15.6,-13.4 L-15.6,-17.4 L-2,-17.4 L-2,-13.4", dark, 2.4, 1.2);
      el("rect", { x: -21, y: -13.8, width: 31.6, height: 12.6, rx: 2.2, fill: body, stroke: INK, "stroke-width": 1 }, sideG);
      el("rect", { x: -24.4, y: -12.4, width: 3.8, height: 9.8, rx: 1, fill: dark, stroke: INK, "stroke-width": 0.8 }, sideG);
      el("path", { d: "M10.4,-11.4 L19.6,-11.4 L19.6,-3.6 L10.4,-3.6 Z", fill: dark, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, sideG);
      el("path", { d: "M19.6,-12.6 L23.6,-13.8 L23.6,-1.2 L19.6,-2.4 Z", fill: "#1c1e21", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, sideG);
      el("path", { d: "M12.4,-11.4 L12.4,-3.6 M15.2,-11.4 L15.2,-3.6", stroke: "#6a7078", "stroke-width": 0.6 }, sideG);
      el("path", { d: "M-19,-11.6 L8,-11.6", stroke: "#6a7078", "stroke-width": 0.6, "stroke-linecap": "round" }, sideG);
      // front (the lens towards us, at screen-left of the head)
      pole(frontG, "M-18,-13.4 L-18,-17.2 L-10,-17.2 L-10,-13.4", dark, 2.4, 1.2);
      el("rect", { x: -20, y: -13.8, width: 12.4, height: 12.4, rx: 2, fill: body, stroke: INK, "stroke-width": 1 }, frontG);
      el("circle", { cx: -13.8, cy: -7.6, r: 5.2, fill: "#1c1e21", stroke: INK, "stroke-width": 0.9 }, frontG);
      el("circle", { cx: -13.8, cy: -7.6, r: 3.4, fill: "#3d5a6e", stroke: INK, "stroke-width": 0.6 }, frontG);
      el("path", { d: "M-15.6,-9.4 Q-14.6,-10.4 -13.2,-10.4", fill: "none", stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.8, "stroke-linecap": "round" }, frontG);
      // back (the battery end, at screen-right)
      pole(backG, "M10,-13.4 L10,-17.2 L18,-17.2 L18,-13.4", dark, 2.4, 1.2);
      el("rect", { x: 7.6, y: -13.8, width: 12.4, height: 12.4, rx: 2, fill: body, stroke: INK, "stroke-width": 1 }, backG);
      el("rect", { x: 9.6, y: -12, width: 8.4, height: 8.8, rx: 1, fill: dark, stroke: INK, "stroke-width": 0.7 }, backG);
      place(g, o, (J, cur) => {
        sideG.setAttribute("opacity", J.view === "side" ? 1 : 0); frontG.setAttribute("opacity", J.view === "front" ? 1 : 0); backG.setAttribute("opacity", J.view === "back" ? 1 : 0);
        const ang = Math.atan2(J.up[0], -J.up[1]) / D2R;
        return `translate(${P(J.sh)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)})`;
      });
    };
    // a brown leather Gladstone doctor's bag (`color` #7a4a2a) hanging by its handle from the hand, brass clasp
    PROPS.doctor_bag = (g, o) => {
      const c = (o && o.color) || "#7a4a2a";
      pole(g, "M-3,4.2 L-3,1.4 C-3,-1.2 3,-1.2 3,1.4 L3,4.2", shadeC(c, 0.6), 2.2, 1.1);
      el("path", { d: "M-7.4,4 L7.4,4 C8.8,4 9.2,5 9.4,6.4 L10,14.6 C10.1,16 9.2,16.8 7.8,16.8 L-7.8,16.8 C-9.2,16.8 -10.1,16 -10,14.6 L-9.4,6.4 C-9.2,5 -8.8,4 -7.4,4 Z", fill: c, stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-9.2,6.6 L9.2,6.6", stroke: shadeC(c, 0.7), "stroke-width": 0.8 }, g);
      el("path", { d: "M-9.8,14.4 L9.8,14.4", stroke: shadeC(c, 0.75), "stroke-width": 0.6 }, g);
      el("path", { d: "M-7.6,8.4 L-7.9,13", stroke: shadeC(c, 1.35), "stroke-width": 0.8, "stroke-linecap": "round", opacity: 0.7 }, g);
      el("path", { d: "M-1.3,4.6 L1.3,4.6 L1.3,7.6 L-1.3,7.6 Z", fill: "#c9a24a", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g);
    };
    // a clear pneumatic-tube sample capsule held up by its lower cap: blue end caps, a phone inside
    PROPS.capsule = (g, o) => {
      const cap = (o && o.color) || "#2f6fd0";
      el("rect", { x: -2.5, y: -11.2, width: 5, height: 9.6, fill: "#e6f4f9", "fill-opacity": 0.55, stroke: INK, "stroke-width": 0.7 }, g);
      el("rect", { x: -1.55, y: -10.2, width: 3.1, height: 7.4, rx: 0.5, fill: "#1d2226", stroke: INK, "stroke-width": 0.4 }, g);
      el("rect", { x: -1.05, y: -9.6, width: 2.1, height: 6, rx: 0.3, fill: "#9fe3c9" }, g);
      el("path", { d: "M-1.95,-10.4 L-1.95,-2.6", stroke: "#ffffff", "stroke-width": 0.6, opacity: 0.85, "stroke-linecap": "round" }, g);
      el("rect", { x: -2.9, y: -1.8, width: 5.8, height: 3.4, rx: 0.8, fill: cap, stroke: INK, "stroke-width": 0.7 }, g);
      el("rect", { x: -2.9, y: -14, width: 5.8, height: 3, rx: 0.8, fill: cap, stroke: INK, "stroke-width": 0.7 }, g);
    };
    // a blue 25 L plastic water drum (`color` #2f6fd0) with a screw cap: carried by its top handle, or `back: true` = strapped
    // on the back (side view behind the back, back view over the back, front view only the straps; the hands stay free)
    PROPS.water_drum = (g, o) => {
      const c = (o && o.color) || "#2f6fd0", dk = shadeC(c, 0.72), lt = shadeC(c, 1.35);
      const drum = (gg, x0, y0) => {
        el("path", { d: `M${x0 - 3},${y0 + 0.2} L${x0 - 3},${y0 - 2.6} C${x0 - 3},${y0 - 4.2} ${x0 + 5},${y0 - 4.2} ${x0 + 5},${y0 - 2.6} L${x0 + 5},${y0 + 0.2}`, fill: "none", stroke: INK, "stroke-width": 2.8, "stroke-linecap": "round" }, gg);
        el("path", { d: `M${x0 - 3},${y0 + 0.2} L${x0 - 3},${y0 - 2.6} C${x0 - 3},${y0 - 4.2} ${x0 + 5},${y0 - 4.2} ${x0 + 5},${y0 - 2.6} L${x0 + 5},${y0 + 0.2}`, fill: "none", stroke: c, "stroke-width": 1.4, "stroke-linecap": "round" }, gg);
        el("rect", { x: x0 - 9.6, y: y0 - 2.4, width: 3.2, height: 2.6, rx: 0.5, fill: dk, stroke: INK, "stroke-width": 0.6 }, gg);
        el("rect", { x: x0 - 8.6, y: y0, width: 17.2, height: 24, rx: 2.6, fill: c, stroke: INK, "stroke-width": 1 }, gg);
        el("path", { d: `M${x0 - 8.6},${y0 + 8} L${x0 + 8.6},${y0 + 8} M${x0 - 8.6},${y0 + 17} L${x0 + 8.6},${y0 + 17}`, stroke: dk, "stroke-width": 0.7 }, gg);
        el("path", { d: `M${x0 - 6.4},${y0 + 2.6} L${x0 - 6.4},${y0 + 21.4}`, stroke: lt, "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0.8 }, gg);
      };
      if (!(o && o.back)) { drum(g, -1, 3.6); return; }
      const sideG = el("g", {}, g), backG = el("g", {}, g), frontG = el("g", {}, g);
      // drawn in the torso frame: origin = the shoulder point, y down the spine, x forward
      el("path", { d: "M1.6,-0.4 C-2,-1.6 -6,0 -8,4 M1.6,-0.4 C1,6 -2,12 -6,16", fill: "none", stroke: "#2b2f33", "stroke-width": 1.3, "stroke-linecap": "round" }, sideG);
      drum(sideG, -12.6, 4);
      el("path", { d: "M-4,0 L-4.4,10 M4,0 L4.4,10", fill: "none", stroke: "#2b2f33", "stroke-width": 1.4, "stroke-linecap": "round" }, frontG);
      drum(backG, 0, 4);
      el("path", { d: "M-4,0 L-4.4,4.6 M4,0 L4.4,4.6", fill: "none", stroke: "#2b2f33", "stroke-width": 1.4, "stroke-linecap": "round" }, backG);
      place(g, o, (J, cur) => {
        sideG.setAttribute("opacity", J.view === "side" ? 1 : 0); frontG.setAttribute("opacity", J.view === "front" ? 1 : 0); backG.setAttribute("opacity", J.view === "back" ? 1 : 0);
        const ang = Math.atan2(J.up[0], -J.up[1]) / D2R;
        return `translate(${P(J.sh)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)})`;
      });
    };
    // a flexible surgical endoscope along the forearm: black handpiece in the fist (eyepiece + control wheel behind it), a long
    // thin black cable beyond (`len`, default 34) ending in a small silver tip with a tiny light
    PROPS.scope = (g, o) => {
      const len = (o && o.len) || 34;
      const cab = `M0,4.8 C${n2(len * 0.3)},${n2(len * 0.3)} ${n2(len * 0.32)},${n2(len * 0.72)} 0,${n2(len)}`;
      el("path", { d: cab, fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g);
      el("path", { d: cab, fill: "none", stroke: "#4a5056", "stroke-width": 0.35, "stroke-linecap": "round" }, g);
      el("path", { d: `M-0.7,${n2(len - 0.2)} L0.7,${n2(len - 0.2)} L0.7,${n2(len + 2.6)} L-0.7,${n2(len + 2.6)} Z`, fill: "#c9cfd4", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g);
      el("circle", { cx: 0, cy: n2(len + 3.3), r: 1.9, fill: "#fff3a0", opacity: 0.45 }, g);
      el("circle", { cx: 0, cy: n2(len + 3), r: 0.75, fill: "#fffbe0", stroke: "#d9b84a", "stroke-width": 0.3 }, g);
      el("path", { d: "M-1.1,4.8 L1.1,4.8 L1.6,8 L-1.6,8 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.6,-4.6 L1.6,-4.6 L1.9,5 L-1.9,5 Z", fill: "#1c1c1e", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("rect", { x: -1.1, y: -7.2, width: 2.2, height: 2.8, rx: 0.5, fill: "#3a3f44", stroke: INK, "stroke-width": 0.5 }, g);
      el("circle", { cx: 2.6, cy: -2.6, r: 1.4, fill: "#3a3f44", stroke: INK, "stroke-width": 0.5 }, g);
    };
    // a tiny white paper sachet of salt, torn open at the top, held up between the fingers
    PROPS.salt_sachet = (g) => {
      el("path", { d: "M-1.6,-0.6 L1.6,-0.6 L1.6,-6.3 L1.2,-6.9 L0.7,-6.2 L0.1,-7.1 L-0.4,-6.3 L-1,-7 L-1.6,-6.3 Z", fill: "#fbfaf4", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.4,-1.7 L1.4,-1.7", stroke: "#b9b6ac", "stroke-width": 0.45, "stroke-dasharray": "0.5 0.4" }, g);
      for (const [x, y] of [[0.4, -7.9], [-0.5, -8.6], [0.9, -9.2]]) el("circle", { cx: x, cy: y, r: 0.28, fill: "#ffffff", stroke: "#9a978d", "stroke-width": 0.15 }, g);
    };
    // a pair of thin blue nitrile exam gloves hanging from the hand (`color`)
    PROPS.gloves_blue = (g, o) => {
      const c = (o && o.color) || "#3d7fd6";
      for (const [dx, k] of [[-2.6, 0.85], [2.2, 1]]) el("path", { d: `M${dx - 2.2},0 L${dx + 2.2},0 L${dx + 2.4},6 C${dx + 2.8},7.4 ${dx + 2.4},9.6 ${dx + 1.5},9.4 L${dx + 1.3},7.6 L${dx + 0.7},10.2 L${dx},7.8 L${dx - 0.7},10.2 L${dx - 1.3},7.6 L${dx - 2.1},9.2 C${dx - 2.8},8 ${dx - 2.6},6 ${dx - 2.2},0 Z`, fill: shadeC(c, k), stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    };
    // pose cam_shoulder (side view): the near hand up on the lens of a tv_camera, the other hanging
    Object.assign(POSE, {
      cam_shoulder: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { ik: [15.6, -81.4], elbow: "down" }] }),
    });
  }

  // H2-E015 (bodyguard, embassy, 2026-10-26). Face: scar (a short pale line through the eyebrow, Anton). Body: gloves_white
  // (white waiter's gloves on both hands). Props: tablet (a slim white tablet, screen lit, held flat or up), rolling_pin (a
  // long steel rolling pin, swung like a club), doc_folder (a brown leather document folder held at the side).
  FACEWEAR.scar = { side: "M3.2,-6.4 L5.6,-2.4", front: "M2.2,-6.4 L4.6,-2.4", back: "" };
  Object.assign(BODY, {
    gloves_white: {
      make: (F, a, g) => ({ h: [0, 1].map(() => el("circle", { r: a.r || 2.5, fill: a.color || "#f6f4ee", stroke: INK, "stroke-width": 0.9 }, g)) }), // H2-E023 (2026-10-31): `r` (sparring gloves ≈ 3.2)
      draw: (o, J) => { o.h.forEach((c, i) => { const h = J.hand[i]; c.setAttribute("cx", n2(h[0])); c.setAttribute("cy", n2(h[1])); }); },
      over: true,
    },
  });
  PROPS.tablet = (g, o) => {
    el("path", { d: "M-1,-1.2 L12.4,-1.2 L12.4,-19.4 L-1,-19.4 Z", fill: (o && o.color) || "#f4f4f0", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M0.4,-2.8 L11,-2.8 L11,-17.8 L0.4,-17.8 Z", fill: (o && o.off) ? "#2b3036" : "#a6d8ee", class: "h2-screen" }, g);
    if (!(o && o.off)) el("path", { d: "M2,-15.6 L7.4,-15.6 M2,-13.4 L9.4,-13.4 M2,-11.2 L8.2,-11.2 M2,-9 L9,-9", stroke: "#3c6f8a", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
  };
  PROPS.rolling_pin = (g) => {
    pole(g, "M-7,0 L-1,0", "#6b4a2f", 3.2, 1.9);
    el("path", { d: "M-1,-2.4 L30,-2.4 L30,2.4 L-1,2.4 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M1,-1 L28,-1", stroke: "#f2f4f6", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
    pole(g, "M30,0 L36,0", "#6b4a2f", 3.2, 1.9);
  };
  PROPS.doc_folder = (g, o) => {
    const c = (o && o.color) || "#6b3f22";
    el("path", { d: "M-1,0 L12,0 L12,-15 L-1,-15 Z", fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1,-7.5 L3,-7.5", stroke: "#2b1a0e", "stroke-width": 1, "stroke-linecap": "round" }, g);
  };

  // H2-E016 (lawyer): the mayor's gold chain of office (draped over both shoulders, a medallion at mid chest) — body item
  Object.assign(BODY, {
    chain_office: {
      make: (F, a, g) => ({ k: el("path", { fill: "none", stroke: INK, "stroke-width": 2.3, "stroke-linecap": "round" }, g), c: el("path", { fill: "none", stroke: a.color || "#e0b13a", "stroke-width": 1.3, "stroke-linecap": "round" }, g), l: el("path", { fill: "none", stroke: "#9a7420", "stroke-width": 1.3, "stroke-dasharray": "0.7 1", "stroke-linecap": "butt" }, g), d: el("circle", { r: 2.3, fill: a.color || "#e0b13a", stroke: INK, "stroke-width": 0.8 }, g), hi: el("path", { fill: "none", stroke: "#fbe7a6", "stroke-width": 0.5, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const A = (k, d) => add(add(J.sh, mul(perp, k)), mul(u, -d));
        let d, m;
        if (side) { m = A(3.6, 8.6); d = `M${P(A(-1.6, -0.4))} Q${P(A(4.6, 1.6))} ${P(m)}`; }
        else if (back) { d = `M${P(A(-4.8, 0.2))} Q${P(A(0, 2.6))} ${P(A(4.8, 0.2))}`; }
        else { m = A(0, 9.4); d = `M${P(A(-4.6, -0.2))} Q${P(A(-4.2, 9.4))} ${P(m)} Q${P(A(4.2, 9.4))} ${P(A(4.6, -0.2))}`; }
        [o.k, o.c, o.l].forEach((p) => p.setAttribute("d", d));
        if (!m) { o.d.setAttribute("opacity", 0); o.hi.setAttribute("d", ""); return; }
        const c = add(m, mul(u, -1.9));
        o.d.setAttribute("opacity", 1); o.d.setAttribute("cx", n2(c[0])); o.d.setAttribute("cy", n2(c[1]));
        o.hi.setAttribute("d", `M${P(add(c, [-1.2, -0.3]))} Q${P(add(c, [-1.1, -1.5]))} ${P(add(c, [0.2, -1.6]))}`);
      },
    },
  });
  // H2-E016 props: scuffed tan briefcase (hangs below the hand by its handle), wooden gavel, clipboard with a sheet,
  // steel U bike lock, brown leather ledger
  PROPS.briefcase = (g, o) => {
    const c = (o && o.color) || "#b07a45";
    el("path", { d: "M-2.4,1.4 L-2.4,-0.6 C-2.4,-1.8 2.4,-1.8 2.4,-0.6 L2.4,1.4", fill: "none", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M-7.4,1.4 L7.4,1.4 C8.4,1.4 8.8,1.9 8.8,2.8 L8.8,11 C8.8,11.9 8.3,12.3 7.4,12.3 L-7.4,12.3 C-8.3,12.3 -8.8,11.9 -8.8,11 L-8.8,2.8 C-8.8,1.9 -8.4,1.4 -7.4,1.4 Z", fill: o && o.open ? "#5a3d25" : c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-8.6,5 L8.6,5", stroke: "#7d532c", "stroke-width": 0.7 }, g);
    el("path", { d: "M-4.4,4.2 L-4.4,5.8 M4.4,4.2 L4.4,5.8", stroke: "#e0b13a", "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("path", { d: "M-6.4,9.6 L-3.2,10.6 M5,3 L6.8,3.4", stroke: "#d9a874", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
  };
  PROPS.gavel = (g) => {
    el("path", { d: "M-2,0 L10,0", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M-2,0 L10,0", stroke: "#8a5a32", "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("rect", { x: 8.6, y: -3.6, width: 5, height: 7.2, rx: 1.2, fill: "#7a4a26", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M9.6,-3.4 L9.6,3.4 M12.6,-3.4 L12.6,3.4", stroke: "#c48a52", "stroke-width": 0.6 }, g);
  };
  PROPS.clipboard = (g) => {
    el("rect", { x: -1, y: -12, width: 9.6, height: 12.6, rx: 0.6, fill: "#b8895a", stroke: INK, "stroke-width": 0.9 }, g);
    el("rect", { x: 0.2, y: -10.6, width: 7.2, height: 10, fill: "#f6f3ea", stroke: INK, "stroke-width": 0.5 }, g);
    el("rect", { x: 1.8, y: -12.8, width: 4, height: 2.2, rx: 0.5, fill: "#b8bfc5", stroke: INK, "stroke-width": 0.7 }, g);
    el("path", { d: "M1.2,-8.4 L6.4,-8.4 M1.2,-6.6 L5.6,-6.6 M1.2,-4.8 L6.2,-4.8 M1.2,-3 L4.8,-3", stroke: "#4a5560", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
  };
  PROPS.bike_lock = (g) => {
    el("path", { d: "M0,0 L0,-9 C0,-14 9,-14 9,-9 L9,0", fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,0 L0,-9 C0,-14 9,-14 9,-9 L9,0", fill: "none", stroke: "#c9cfd4", "stroke-width": 1.6, "stroke-linecap": "round" }, g);
    el("rect", { x: -2.2, y: -1.2, width: 13.4, height: 3.6, rx: 1.2, fill: "#23272b", stroke: INK, "stroke-width": 0.8 }, g);
  };
  ["briefcase", "clipboard", "bike_lock", "ledger"].forEach((k) => PROP_UPRIGHT.add(k));
  // H2-E016 v04 (2026-11-02): forearm frame (+y on along the forearm) — sledgehammer (≈0.9 m ash handle, steel head at the far
  // end), the civic mace (≈1.2 m silver-gilt staff, crowned head at the far end, a knop at the butt), a meat cleaver, Exhibit
  // Twelve (an iron wagon handbrake lever: round knob behind the fist, a forked eye at the far end, a blank manila exhibit tag);
  // screen-up: a yellow legal pad
  PROPS.sledgehammer = (g) => {
    el("path", { d: "M0,-6 L0,42", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,-6 L0,42", stroke: "#b88a55", "stroke-width": 1.8, "stroke-linecap": "round" }, g);
    el("path", { d: "M-6.2,38.4 L6.2,38.4 L6.6,47.6 L-6.6,47.6 Z", fill: "#5b6167", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-5.4,40 L5.4,40", stroke: "#8e959b", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
  };
  PROPS.mace = (g0) => {
    const g = el("g", { transform: "translate(0,-11) scale(0.86)" }, g0); // v04 check: ≈ 69 units (1.2 m), the fist a quarter up the staff (head clears the ground hanging)
    el("path", { d: "M0,-8 L0,56", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,-8 L0,56", stroke: "#d9b24a", "stroke-width": 2, "stroke-linecap": "round" }, g);
    [8, 22, 36].forEach((y) => el("ellipse", { cx: 0, cy: y, rx: 2.6, ry: 1.3, fill: "#e8c862", stroke: INK, "stroke-width": 0.6 }, g));
    el("circle", { cx: 0, cy: -9, r: 2.4, fill: "#e8c862", stroke: INK, "stroke-width": 0.7 }, g);
    el("path", { d: "M-5,55 C-6,60 -5,63 0,64 C5,63 6,60 5,55 Z", fill: "#e2c25a", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.6,64 L-5,69 L-2.2,66.4 L0,70 L2.2,66.4 L5,69 L4.6,64 Z", fill: "#d9b24a", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 0, cy: 71.2, r: 1.5, fill: "#c9ccd1", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M-3.4,58.6 L3.4,58.6", stroke: "#a8322e", "stroke-width": 1, "stroke-linecap": "round" }, g);
  };
  PROPS.cleaver = (g0, o) => {
    const g = o && o.e32fwd ? el("g", { transform: "scale(-1,1)" }, g0) : g0; // ---- H2-E032 engine pass 2 (2026-11-09): motion 10 = the edge on −x, the side that leads a chop (axe fix)
    el("path", { d: "M-1.2,-3.4 L1.2,-3.4 L1.2,6 L-1.2,6 Z", fill: "#5a3d25", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.6,5.6 L6.4,5.6 L6.4,19.4 C6.4,20.2 5.8,20.6 5,20.6 L-1.6,20.6 Z", fill: "#c3c8cc", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); // v04 check: blade ≈ 26 × 14 cm
    el("path", { d: "M5.2,6.6 L5.2,19.6", stroke: "#eef1f3", "stroke-width": 0.7 }, g);
    el("circle", { cx: 1, cy: 8.6, r: 0.9, fill: "#5a6066" }, g);
  };
  PROPS.brake_lever = (g, o) => {
    el("circle", { cx: 0, cy: -9.4, r: 3, fill: "#4a4f54", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M0,-7 L0,34", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,-7 L0,34", stroke: "#4a4f54", "stroke-width": 2, "stroke-linecap": "round" }, g);
    el("path", { d: "M-2.6,33 L-2.6,38.6 M2.6,33 L2.6,38.6 M-2.6,33 L2.6,33", fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, g);
    el("circle", { cx: 0, cy: 36.6, r: 1, fill: "none", stroke: INK, "stroke-width": 0.8 }, g);
    if (!(o && o.tag === false)) {
      el("path", { d: "M0.6,26 C2.4,27 3.4,28 3.6,29.4", fill: "none", stroke: "#8a6a3a", "stroke-width": 0.5 }, g);
      el("path", { d: "M2.6,29.4 L7.6,28.4 L8.6,33.2 L3.6,34.2 Z", fill: "#e8d9a8", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
    }
  };
  PROPS.legal_pad = (g0) => {
    const g = el("g", { transform: "scale(1.3)" }, g0); // v04 check: a legal pad ≈ 22 × 31 cm
    el("rect", { x: -1, y: -13, width: 9.6, height: 13.6, rx: 0.4, fill: "#f3e27a", stroke: INK, "stroke-width": 0.9 }, g);
    el("rect", { x: -1, y: -13, width: 9.6, height: 2, fill: "#a8322e", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M1,-13 L1,0.6", stroke: "#d9706a", "stroke-width": 0.4 }, g);
    el("path", { d: "M1.4,-9 L7.4,-9 M1.4,-7 L6.6,-7 M1.4,-5 L7.2,-5 M1.4,-3 L5.4,-3 M1.4,-1 L6.8,-1", stroke: "#7a8ea4", "stroke-width": 0.35, "stroke-linecap": "round" }, g);
  };
  PROP_UPRIGHT.add("legal_pad");
  // H2-E016 v04: hanging out of a cab doorway (the shunter's seat "door"): feet on the cab floor, the rear hand on the door's
  // grab rail, the body leaning out and forward along the engine, the head up, looking ahead down the line
  POSE.lean_cab = () => ({ lean: 30, ht: -16, legs: [{ a: 4, k: 2 }, { a: -16, k: 6 }], arms: [{ ik: [-14, -66], elbow: "down" }, { a: 58, e: 26 }] });
  PROPS.ledger = (g) => {
    el("rect", { x: -1, y: -7.4, width: 9.4, height: 8.2, rx: 0.6, fill: "#5e3a1e", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M0.4,-7.4 L0.4,0.8", stroke: "#3a220f", "stroke-width": 1 }, g);
    el("path", { d: "M8.4,-6.6 L8.4,0", stroke: "#efe6d0", "stroke-width": 0.8 }, g);
  };

  // ---------------------------------------------------------------- H2-E017 (streamer, mall, 2026-10-29)
  // Hair: twin_buns (women's set v2 style: one cap with a centre parting + two high round buns on top, one outline; side
  // view = the near bun with the far one peeking behind). Headwear: dino_hood (a onesie hood with three soft spikes along the
  // ridge, `color` = hood + spikes). Face: shades (mirrored sunglasses: two filled lenses hide the eyes, `color` = the mirror).
  // Body: chest_cam (an action camera on a black chest harness: straps from both shoulders to a small black camera at mid
  // chest, lens + red record dot; `off: true` hides the dot), chalk_bag (a small white climbing chalk pouch at the hip).
  // Props: gimbal (a phone clamped landscape on a black handheld gimbal: the hand grips the handle, the screen faces the
  // holder, red record dot; `off: true` = dark screen), paper_moth (a moth folded from a white till receipt, two wings).
  HAIR.twin_buns = {
    side: "M-9.8,2 C-11.6,-5.4 -8.8,-10.6 -5.6,-12 C-7.4,-14.2 -6.6,-17.2 -3.8,-17.4 C-2.4,-17.5 -1.2,-16.8 -0.6,-15.8 C0,-17.4 1.6,-18 3,-17.6 C5.6,-17 6.4,-14.2 5.2,-11.8 C8.8,-10.2 10.8,-7.4 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.4 -4.4,-2.6 C-5,-0.6 -6.4,1.6 -8.2,5.6 A10,10 0 0,1 -9.8,2 Z",
    front: "M-9.4,3.4 C-11.8,-6 -9.6,-11 -7,-12.2 C-9.4,-14.4 -8.4,-18.2 -5.4,-18 C-2.6,-17.8 -1.8,-15 -3,-13 C-1,-13.4 1,-13.4 3,-13 C1.8,-15 2.6,-17.8 5.4,-18 C8.4,-18.2 9.4,-14.4 7,-12.2 C9.6,-11 11.8,-6 9.4,3.4 C8.4,-2.4 6,-6.6 0,-7.2 C-6,-6.6 -8.4,-2.4 -9.4,3.4 Z",
    back: "M-10,0 C-11,-7.6 -9.6,-11 -7,-12.2 C-9.4,-14.4 -8.4,-18.2 -5.4,-18 C-2.6,-17.8 -1.8,-15 -3,-13 C-1,-13.4 1,-13.4 3,-13 C1.8,-15 2.6,-17.8 5.4,-18 C8.4,-18.2 9.4,-14.4 7,-12.2 C9.6,-11 11,-7.6 10,0 A10,10 0 0,1 -10,0 Z",
    lines: {
      side: "M-5.4,-13.4 C-3.8,-12.6 -1.8,-12.8 -0.6,-13.6 M0.8,-13.4 C2.4,-12.4 4,-12.6 5.2,-13 M1,-11.8 C-3,-10.8 -5.6,-8.6 -7.4,-5.4",
      front: "M-7.6,-14.6 C-6.4,-13.8 -4.6,-13.8 -3.4,-14.6 M3.4,-14.6 C4.6,-13.8 6.4,-13.8 7.6,-14.6 M0,-12.8 C-0.4,-10.6 -0.4,-8.8 0,-7.4",
      back: "M-7.6,-14.6 C-6.4,-13.8 -4.6,-13.8 -3.4,-14.6 M3.4,-14.6 C4.6,-13.8 6.4,-13.8 7.6,-14.6 M0,-13 L0,3",
    },
  };
  HEADWEAR.dino_hood = {
    side: HEADWEAR.hood.side + " M-3.6,-14.2 L-1.6,-18.6 L0.6,-14.2 Z M-9.6,-11.2 L-12,-15.2 L-6.6,-13.4 Z M-13.4,-6.6 L-17.4,-7.4 L-14.2,-2.8 Z",
    front: HEADWEAR.hood.front + " M-5.2,-13.6 L-3.4,-17.6 L-1.6,-14.4 Z M-1.8,-14.5 L0,-19.4 L1.8,-14.5 Z M1.6,-14.4 L3.4,-17.6 L5.2,-13.6 Z",
    back: HEADWEAR.hood.back + " M-5.2,-13.6 L-3.4,-17.6 L-1.6,-14.4 Z M-1.8,-14.5 L0,-19.4 L1.8,-14.5 Z M1.6,-14.4 L3.4,-17.6 L5.2,-13.6 Z",
    under: HEADWEAR.hood.under,
  };
  FACEWEAR.shades = {
    side: "M-0.6,-2.4 L4.2,-2.4 L4,0.4 C3.4,2 0.6,2 -0.2,0.6 Z M4.8,-2.4 L9.4,-2.4 L9.2,0.2 C8.8,1.8 6.2,1.8 5.4,0.6 Z M4.2,-2.2 L4.8,-2.2 M-0.6,-2 L-8,-2.4",
    front: "M-6.8,-2.6 L-0.9,-2.6 L-1.2,0.4 C-1.6,2.3 -5.6,2.4 -6.4,0.6 Z M0.9,-2.6 L6.8,-2.6 L6.4,0.6 C5.6,2.4 1.6,2.3 1.2,0.4 Z M-0.9,-2.2 L0.9,-2.2",
    back: "",
    fill: "#a9b8c4",
  };
  Object.assign(BODY, {
    chest_cam: {
      make: (F, a, g) => ({ s: el("path", { fill: "none", stroke: "#18181a", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), cam: el("rect", { width: 4.6, height: 3.8, rx: 0.7, fill: "#26292d", stroke: INK, "stroke-width": 0.8 }, g), lens: el("circle", { r: 1.25, fill: "#3d5a6e", stroke: INK, "stroke-width": 0.6 }, g), rec: el("circle", { r: 0.55, fill: "#ff3b2f" }, g), off: !!a.off }),
      draw: (o, J) => {
        const n = J.neck, side = J.view === "side", back = J.view === "back", p = add(J.sh, [side ? 2.4 : 0, 6.6]);
        if (back) { o.s.setAttribute("d", `M${P(add(n, [-3.8, 0.4]))} L${P(add(J.sh, [-1.4, 7]))} M${P(add(n, [3.8, 0.4]))} L${P(add(J.sh, [1.4, 7]))}`); [o.cam, o.lens, o.rec].forEach((e) => e.setAttribute("opacity", 0)); return; }
        o.s.setAttribute("d", side ? `M${P(add(n, [-1.6, 0.4]))} L${P(p)}` : `M${P(add(n, [-3.8, 0.6]))} L${P(p)} L${P(add(n, [3.8, 0.6]))}`);
        o.cam.setAttribute("opacity", 1); o.cam.setAttribute("x", n2(p[0] - 2.3)); o.cam.setAttribute("y", n2(p[1] - 1.9));
        const lc = add(p, side ? [1.6, 0] : [-0.5, 0.1]);
        o.lens.setAttribute("opacity", 1); o.lens.setAttribute("cx", n2(lc[0])); o.lens.setAttribute("cy", n2(lc[1]));
        o.rec.setAttribute("opacity", o.off ? 0 : 1); o.rec.setAttribute("cx", n2(p[0] + (side ? -1.2 : 1.4))); o.rec.setAttribute("cy", n2(p[1] - 1));
      },
      over: true,
    },
    chalk_bag: {
      make: (F, a, g) => ({ b: el("path", { fill: a.color || "#f4f2ec", stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g), r: el("path", { fill: "none", stroke: "#8a8f96", "stroke-width": 0.7, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const side = J.view === "side", back = J.view === "back", c = add(J.hip, side ? [-3.4, -0.6] : back ? [0, -0.8] : [3.2, -0.6]);
        o.b.setAttribute("d", `M${n2(c[0] - 2)},${n2(c[1] - 2)} L${n2(c[0] + 2)},${n2(c[1] - 2)} L${n2(c[0] + 2.3)},${n2(c[1] + 2.4)} C${n2(c[0] + 2.3)},${n2(c[1] + 3.6)} ${n2(c[0] - 2.3)},${n2(c[1] + 3.6)} ${n2(c[0] - 2.3)},${n2(c[1] + 2.4)} Z`);
        o.r.setAttribute("d", `M${n2(c[0] - 2.1)},${n2(c[1] - 1.1)} L${n2(c[0] + 2.1)},${n2(c[1] - 1.1)}`);
      },
      over: true,
    },
    // a tiny brass moth charm hanging beside a lanyard's cards (Rusk: wear it with lanyard_passes)
    moth_charm: {
      make: (F, a, g) => ({ m: el("path", { fill: a.color || "#d9b24a", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g) }),
      draw: (o, J) => {
        if (J.view === "back") { o.m.setAttribute("d", ""); return; }
        const c = add(J.sh, [J.view === "side" ? 0.6 : -2.4, 12.6]), x = c[0], y = c[1];
        o.m.setAttribute("d", `M${n2(x)},${n2(y)} L${n2(x - 2)},${n2(y - 1.3)} L${n2(x - 1.6)},${n2(y + 0.9)} Z M${n2(x)},${n2(y)} L${n2(x + 2)},${n2(y - 1.3)} L${n2(x + 1.6)},${n2(y + 0.9)} Z`);
      },
      over: true,
    },
  });
  PROPS.gimbal = (g, o) => {
    const off = o && o.off;
    el("rect", { x: -1.3, y: -7.6, width: 2.6, height: 9.4, rx: 1.1, fill: "#26292d", stroke: INK, "stroke-width": 0.85 }, g);
    el("circle", { cx: 0, cy: -5.2, r: 0.55, fill: "#8a8f96" }, g);
    el("rect", { x: -1.7, y: -10.6, width: 3.4, height: 3, rx: 0.9, fill: "#3a3e43", stroke: INK, "stroke-width": 0.8 }, g);
    el("path", { d: "M1.6,-9.2 L4.2,-9.2 L4.2,-12.4", fill: "none", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("path", { d: "M1.6,-9.2 L4.2,-9.2 L4.2,-12.4", fill: "none", stroke: "#3a3e43", "stroke-width": 0.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("rect", { x: -3.4, y: -16.4, width: 9.4, height: 4.6, rx: 0.9, fill: "#1d2226", stroke: INK, "stroke-width": 0.8 }, g);
    el("rect", { x: -2.7, y: -15.8, width: 8, height: 3.4, rx: 0.5, fill: off ? "#1a1d20" : "#cfe9f6", class: "h2-screen" }, g);
    if (!off) { el("rect", { x: -2.7, y: -15.8, width: 2.6, height: 3.4, fill: "#f3c6a8" }, g); el("circle", { cx: 4.4, cy: -15, r: 0.55, fill: "#ff3b2f" }, g); }
    el("rect", { x: 0.2, y: -17.2, width: 2.6, height: 1.2, rx: 0.4, fill: "#3a3e43", stroke: INK, "stroke-width": 0.6 }, g);
  };
  PROPS.paper_moth = (g, o) => {
    const c = (o && o.color) || "#f6f3ea";
    el("path", { d: "M0,0 L-6.4,-4.6 L-5.4,1.6 Z M0,0 L6.4,-4.6 L5.4,1.6 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M0,-1.6 L0,2.6", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("path", { d: "M-4.6,-2 L-1.6,-0.4 M4.6,-2 L1.6,-0.4", stroke: "#9aa0a6", "stroke-width": 0.4, "stroke-linecap": "round" }, g);
  };
  // a heavy laundry iron held by its handle (Moth swings it, Day 39): steel plate + white body + cord stub
  PROPS.iron = (g) => {
    el("path", { d: "M-1.6,0.8 L-1.6,-1.6 C-1.6,-3.4 6.6,-3.4 7.4,-1.6 L7.4,0.8", fill: "none", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
    el("path", { d: "M-4.4,0.8 L9.6,0.8 C10.6,0.8 11.4,2.6 11.6,4.4 L-4.4,4.4 Z", fill: "#e9ecef", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.8,4.4 L12,4.4 L12,5.8 L-4.8,5.8 Z", fill: "#b8bfc5", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4.4,2.4 C-6.4,2.4 -7.4,3.6 -8,5", fill: "none", stroke: "#2b2b2b", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
  };
  ["gimbal", "paper_moth", "iron"].forEach((k) => PROP_UPRIGHT.add(k));
  // H2-E017 v03 (streamer, Grand Arcade): body tool_belt (an electrician's belt slung low on the hips: a dark strap with a
  // pouch at each side, a screwdriver handle and pliers sticking up; `color` = the leather). Props: selfie_stick (a phone
  // on a long black extending stick, screen to the holder, red record dot; `off: true` = dark screen), light_sign (a fan's
  // light-up sign: a small board with a glowing pink rim and a heart, no letters; `off: true` = unlit), screwdriver
  // (yellow-handled flat screwdriver, follows the forearm).
  Object.assign(BODY, {
    tool_belt: {
      make: (F, a, g) => ({ s: el("path", { fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, g), c: el("path", { fill: "none", stroke: a.color || "#6b4a2f", "stroke-width": 1.1, "stroke-linecap": "round" }, g), p: el("path", { fill: a.color || "#6b4a2f", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), t: el("path", { fill: "none", stroke: "#e0b13a", "stroke-width": 1.2, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const side = J.view === "side", h = J.hip, w = side ? 3.2 : 5.6;
        const a = add(h, [-w, -1.6]), b = add(h, [w, -0.4]);
        const d = `M${P(a)} Q${P(add(h, [0, 0.6]))} ${P(b)}`;
        o.s.setAttribute("d", d); o.c.setAttribute("d", d);
        const pouch = (c) => `M${n2(c[0] - 1.6)},${n2(c[1])} L${n2(c[0] + 1.6)},${n2(c[1])} L${n2(c[0] + 1.4)},${n2(c[1] + 3.6)} L${n2(c[0] - 1.4)},${n2(c[1] + 3.6)} Z`;
        const pts = side ? [add(h, [-2.4, -0.6])] : [add(h, [-4.6, -1]), add(h, [4.4, 0])];
        o.p.setAttribute("d", pts.map(pouch).join(" "));
        o.t.setAttribute("d", pts.map((c) => `M${n2(c[0] - 0.5)},${n2(c[1])} L${n2(c[0] - 0.9)},${n2(c[1] - 2.2)}`).join(" "));
      },
      over: true,
    },
  });
  PROPS.selfie_stick = (g, o) => {
    const off = o && o.off;
    el("path", { d: "M0,1 L0,-26", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,1 L0,-26", stroke: "#3a3e43", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
    el("rect", { x: -1.2, y: -2, width: 2.4, height: 5, rx: 0.9, fill: "#26292d", stroke: INK, "stroke-width": 0.7 }, g);
    el("rect", { x: -3.4, y: -33.4, width: 6.8, height: 4.4, rx: 0.8, fill: "#1d2226", stroke: INK, "stroke-width": 0.8 }, g);
    el("rect", { x: -2.8, y: -32.9, width: 5.6, height: 3.4, rx: 0.5, fill: off ? "#1a1d20" : "#cfe9f6", class: "h2-screen" }, g);
    el("path", { d: "M0,-29 L0,-26", stroke: "#3a3e43", "stroke-width": 1.2 }, g);
    if (!off) el("circle", { cx: 2.2, cy: -32.2, r: 0.5, fill: "#ff3b2f" }, g);
  };
  PROPS.light_sign = (g, o) => {
    const off = o && o.off;
    el("path", { d: "M0,1 L0,-6", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
    if (!off) el("rect", { x: -9.6, y: -17.6, width: 19.2, height: 12.2, rx: 2, fill: "#ff5fb4", opacity: 0.35 }, g);
    el("rect", { x: -8, y: -16, width: 16, height: 9, rx: 1.4, fill: "#2b2238", stroke: off ? "#7a6f86" : "#ff7ac4", "stroke-width": 1.4 }, g);
    el("path", { d: "M0,-8.6 C-4.6,-11.4 -3.4,-14.8 0,-12.8 C3.4,-14.8 4.6,-11.4 0,-8.6 Z", fill: off ? "#7a6f86" : "#ffd23f", stroke: INK, "stroke-width": 0.5 }, g);
  };
  PROPS.screwdriver = (g) => {
    el("path", { d: "M3,0 L12,0", stroke: "#b8bfc5", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
    el("rect", { x: -3, y: -1.4, width: 6.4, height: 2.8, rx: 1.2, fill: "#e0b13a", stroke: INK, "stroke-width": 0.7 }, g);
  };
  ["selfie_stick", "light_sign"].forEach((k) => PROP_UPRIGHT.add(k));

  // ================================================================ COMBAT (H2-E021 soldier, 2026-10-30)
  // README 2026-10-29: every video now puts the dead down on screen (≥ 2 rescue kills + one job-based mass kill), cartoon-like,
  // no blood, no wounds. This block is the channel's weapon kit; stage.js adds the effects (gunfire, bullet_hit, the `down`
  // step, crowd `kill`, the armoured car's heavy machine gun). Guide: H2_SHOT_GUIDE "Combat".
  //
  // GUNS are drawn in their own frame: origin = the trigger hand on the pistol grip, +x = toward the muzzle, the bore line at
  // y = −3. Placed by J.aim (rig joints: a gun pose) or, without an aim, along the forearm (a rifle carried by the hand).
  // GUN[type] = { muzzle, eject (ejection port), len, kind } — stage.js reads them (muzzle flash, brass, tracers).
  const GUN = {
    carbine: { muzzle: [29.8, -3.3], eject: [4.2, -4.4], kind: "rifle" },
    marksman: { muzzle: [45.4, -3.3], eject: [4.2, -4.4], kind: "silenced" },
    shotgun: { muzzle: [33, -3.6], eject: [4, -4.6], kind: "shotgun" },
    pistol: { muzzle: [9.8, -3.8], eject: [3, -5.4], kind: "pistol" },
  };
  const GUN_HOLD = { ready: { h: [6.6, 11], aim: 32 }, port: { h: [6, 9.6], aim: -38 }, low: { h: [5, 16], aim: 58 } };
  const isGun = (type) => !!GUN[type];
  // the muzzle (and its angle) of the gun an actor holds, in figure units (stage.js turns it into stage px)
  function gunMuzzle(J, prop) {
    const type = typeof prop === "string" ? prop : prop && prop.type, G0 = GUN[type];
    if (!G0 || !J) return null;
    // H2-E032 A: a variant gun (`kind`: the revolver = GUN["pistol:revolver"]) and a suppressor (+ GUN[type].sup on the muzzle)
    const Gk = (prop && typeof prop === "object" && prop.kind && GUN[type + ":" + prop.kind]) || G0, sup = prop && typeof prop === "object" && prop.suppressor && Gk.sup ? Gk.sup : 0;
    const G = Gk === G0 && !sup ? G0 : { ...Gk, muzzle: [Gk.muzzle[0] + sup, Gk.muzzle[1]] };
    const i = (prop && prop.hand) ?? 1, h = J.hand[i], e = J.elbow[i];
    const ang = (J.aim != null && i === 1 ? J.aim : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R) + ((prop && prop.rot) || 0), r = ang * D2R, sc = (prop && prop.scale) || 1;
    const at = (q) => [h[0] + sc * (q[0] * Math.cos(r) - q[1] * Math.sin(r)), h[1] + sc * (q[0] * Math.sin(r) + q[1] * Math.cos(r))];
    return { p: at(G.muzzle), eject: at(G.eject), ang };
  }
  const gunPlace = (g) => (J, st) => {
    const pr = (st && st.prop) || {}, i = pr.hand ?? 1, h = J.hand[i], e = J.elbow[i];
    const ang = (J.aim != null && i === 1 ? J.aim : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R) + (pr.rot || 0);
    g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(pr.scale || 1)})`);
    if (g.__mag) g.__mag.setAttribute("opacity", J.magOut ? 0 : 1);
    if (g.__hmag) { // the magazine in the support hand during a reload (drawn in the gun frame, back-projected from the hand)
      if (!J.mag) g.__hmag.setAttribute("opacity", 0);
      else { const r = -ang * D2R, d = [J.hand[0][0] - h[0], J.hand[0][1] - h[1]], q = [d[0] * Math.cos(r) - d[1] * Math.sin(r), d[0] * Math.sin(r) + d[1] * Math.cos(r)]; g.__hmag.setAttribute("opacity", 1); g.__hmag.setAttribute("transform", `translate(${n2(q[0] - 6.6)},${n2(q[1] - 1.4)})`); }
    }
    if (J.shell || g.__shell) H2_E033F.shell(g, J, h, ang); // H2-E033 pass 2F hook: the shotgun shell being fed (created on first use)
    return true;
  };
  const gp = (g, d, fill, w, extra) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", ...(extra || {}) }, g);
  // M4-style carbine: collapsible stock, receiver, curved magazine, railed handguard, short barrel, compact red-dot sight
  PROPS.carbine = (g, o) => {
    const c = (o && o.color) || "#2b2e31", d = "#17191b", hi = "#4a4f55";
    gp(g, "M-11.6,-6 L-4.4,-5 L-3,-3.6 L-3,-2.2 L-4.6,-1.6 L-11.6,-0.4 C-12.4,-0.4 -12.4,-6 -11.6,-6 Z", c); // stock
    gp(g, "M-4.6,-3.6 L-2.6,-3.6", "none", 1.4, { stroke: d });
    gp(g, "M-3,-5.6 L9.4,-5.6 L9.4,-1 L-3,-1 Z", c); // receiver
    gp(g, "M-1.6,-1.2 L1.8,-1.2 L0.8,3.8 L-2.2,3.4 Z", d); // pistol grip
    gp(g, "M1.6,-1 C1.6,1.6 3.6,1.6 4.4,0.6", "none", 0.7); // trigger guard
    const mag = gp(g, "M4.6,-1 L8.6,-1 C9,1.8 9.8,4 10.8,5.6 L7.2,6.6 C6,4.8 5,2.4 4.6,-1 Z", d); g.__mag = mag; // magazine
    gp(g, "M9.4,-5.4 L21.6,-5.4 L21.6,-1.4 L9.4,-1.4 Z", c); // handguard
    gp(g, "M10.4,-4.4 L20.6,-4.4 M10.4,-2.4 L20.6,-2.4", "none", 0.45, { stroke: hi });
    gp(g, "M21.6,-3.9 L27.4,-3.9 L27.4,-2.7 L21.6,-2.7 Z", d, 0.6); // barrel
    gp(g, "M19.4,-5.4 L19.4,-7.4 L20.6,-7.4 L20.6,-5.4", "none", 0.7, { stroke: d }); // front sight post
    gp(g, "M27.2,-4.5 L29.8,-4.5 L29.8,-2.1 L27.2,-2.1 Z", d, 0.6); // muzzle device
    gp(g, "M1.4,-8.6 L7,-8.6 L7,-5.6 L1.4,-5.6 Z", d, 0.7); // red-dot sight
    el("circle", { cx: 6.6, cy: -7.1, r: 0.7, fill: "#c8322a" }, g);
    gp(g, "M-3,-5.6 L9.4,-5.6", "none", 0.5, { stroke: hi });
    g.__hmag = gp(g, "M0,0 L4,0 C4.4,2.8 5.2,5 6.2,6.6 L2.6,7.6 C1.4,5.8 0.4,3.4 0,0 Z", d, 0.8, { opacity: 0 });
    g.__place = gunPlace(g);
  };
  // the marksman's rifle (Sully): long, black, a fat silencer, a scope on top, a folded bipod under the handguard
  PROPS.marksman = (g, o) => {
    const c = (o && o.color) || "#232527", d = "#121314", hi = "#4a4f55";
    gp(g, "M-15,-7.2 L-6,-6.4 L-3,-5.4 L-3,-1.4 L-6,-1 L-15,0.4 C-15.8,0.2 -15.8,-7 -15,-7.2 Z", c); // stock with cheek riser
    gp(g, "M-13,-7 L-7,-6.4", "none", 1.2, { stroke: d });
    gp(g, "M-3,-5.6 L11,-5.6 L11,-1 L-3,-1 Z", c);
    gp(g, "M-1.6,-1.2 L1.8,-1.2 L0.8,3.8 L-2.2,3.4 Z", d);
    gp(g, "M1.6,-1 C1.6,1.6 3.6,1.6 4.4,0.6", "none", 0.7);
    const mag = gp(g, "M4.8,-1 L8.6,-1 L8.6,3.2 L4.8,3.2 Z", d); g.__mag = mag;
    gp(g, "M11,-5.2 L25,-5.2 L25,-1.6 L11,-1.6 Z", c); // handguard
    gp(g, "M14,-1.6 L22,0.2 M15,-1.6 L23,0.6", "none", 0.7, { stroke: d }); // folded bipod legs
    gp(g, "M25,-3.9 L33.6,-3.9 L33.6,-2.7 L25,-2.7 Z", d, 0.6); // barrel
    gp(g, "M33.4,-5.2 L45.4,-5.2 C45.9,-5.2 45.9,-1.4 45.4,-1.4 L33.4,-1.4 Z", d, 0.8); // the fat silencer
    gp(g, "M34.6,-4.4 L44.4,-4.4", "none", 0.45, { stroke: hi });
    gp(g, "M-1,-8.2 L1.6,-9.4 L10.6,-9.4 L13.4,-8.2 L13.4,-7 L-1,-7 Z", d, 0.7); // scope
    gp(g, "M2,-7 L2,-5.6 M9,-7 L9,-5.6", "none", 0.9, { stroke: d });
    el("path", { d: "M12.4,-9 L13,-7.2", stroke: "#8fb6d6", "stroke-width": 0.8 }, g); // lens glint
    g.__hmag = gp(g, "M0,0 L3.8,0 L3.8,4.2 L0,4.2 Z", d, 0.8, { opacity: 0 });
    g.__place = gunPlace(g);
  };
  // pump shotgun (the raider leader): brown wooden stock and pump, black receiver and barrel over a tube magazine
  PROPS.shotgun = (g, o) => {
    const w = (o && o.color) || "#7a4f2c", d = "#1c1d1f";
    gp(g, "M-13.6,-6.2 L-3,-4.8 L-1.2,-1 L-2,2.8 L-3.6,2.4 L-4,-0.6 L-13.6,0.6 C-14.4,0.4 -14.4,-6 -13.6,-6.2 Z", w); // stock + grip
    gp(g, "M-3,-5.8 L8,-5.8 L8,-0.8 L-3,-0.8 Z", d); // receiver
    gp(g, "M0.8,-0.8 C0.8,1.6 3,1.6 3.6,0.4", "none", 0.7);
    gp(g, "M8,-5.2 L32.6,-5.2 L32.6,-3.4 L8,-3.4 Z", d, 0.7); // barrel
    gp(g, "M8,-3.2 L28,-3.2 L28,-1.6 L8,-1.6 Z", "#2b2c2e", 0.6); // tube magazine
    g.__pump = [gp(g, "M12.6,-3.6 L21,-3.6 L21,-0.4 L12.6,-0.4 Z", w)]; // pump (H2-E029 CQB kit: g.__pump slides back on a rack)
    g.__pump.push(gp(g, "M14,-2.6 L19.6,-2.6 M14,-1.4 L19.6,-1.4", "none", 0.4, { stroke: "#4e3019" }));
    el("circle", { cx: 31.8, cy: -5.8, r: 0.6, fill: "#d9dcde", stroke: INK, "stroke-width": 0.4 }, g);
    g.__place = gunPlace(g);
  };
  // a black semi-automatic pistol (the looter): aimed along the forearm
  PROPS.pistol = (g, o) => {
    const c = (o && o.color) || "#1f2123";
    gp(g, "M-2.6,-5.6 L9.8,-5.6 L9.8,-2.6 L-2.6,-2.6 Z", c); // slide
    gp(g, "M-2.2,-2.6 L2.6,-2.6 L1.6,4 L-2.8,3.4 Z", "#2c2e30"); // grip
    gp(g, "M2.6,-2.6 C2.8,0 5,0 5.4,-2.4", "none", 0.7);
    gp(g, "M0,-5.6 L8,-5.6", "none", 0.45, { stroke: "#4a4f55" });
    g.__place = gunPlace(g);
  };
  // a black fixed-blade combat knife held point-forward (forearm frame: +y = on along the forearm, out of the fist)
  PROPS.combat_knife = (g, o) => {
    const c = (o && o.color) || "#3a3f44";
    el("path", { d: "M-1.3,-3.6 L1.3,-3.6 L1.5,1.2 L-1.5,1.2 Z", fill: "#1b1c1e", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); // handle
    el("path", { d: "M-2.6,1.2 L2.6,1.2 L2.6,2.4 L-2.6,2.4 Z", fill: "#2a2c2e", stroke: INK, "stroke-width": 0.6 }, g); // guard
    el("path", { d: "M-1.4,2.4 L1.6,2.4 L1.6,9 L0.2,12.6 L-1.4,10 Z", fill: c, stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g); // blade
    el("path", { d: "M0.9,3 L0.9,9.2", stroke: "#b9c0c7", "stroke-width": 0.5, "stroke-linecap": "round" }, g); // edge shine
  };
  // a spare rifle magazine (held, or lying) and an ammunition can for the heavy gun
  PROPS.magazine = (g) => { el("path", { d: "M-1.6,-2 L2,-2 C2.4,1 3,3 4,4.6 L0.8,5.6 C-0.2,3.8 -1,1.6 -1.6,-2 Z", fill: "#17191b", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); };
  PROPS.ammo_can = (g) => { el("rect", { x: -5, y: -1, width: 10, height: 7, rx: 0.8, fill: "#5b6340", stroke: INK, "stroke-width": 0.9 }, g); el("path", { d: "M-5,1 L5,1 M-2,-1 C-2,-3 2,-3 2,-1", fill: "none", stroke: INK, "stroke-width": 0.7 }, g); };
  // a port walkie-talkie (yellow + black, stubby antenna) and the lieutenant's radio handset (black, coiled cord)
  PROPS.walkie = (g, o) => {
    el("rect", { x: -1.9, y: -7, width: 4.4, height: 8, rx: 1, fill: (o && o.color) || "#f2c230", stroke: INK, "stroke-width": 0.8 }, g);
    el("rect", { x: -1.2, y: -6, width: 3, height: 2, fill: "#2a2e33" }, g);
    el("path", { d: "M1.4,-7 L1.4,-11", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("path", { d: "M-1.9,-2 L2.5,-2", stroke: "#2a2e33", "stroke-width": 1.4 }, g);
  };
  PROPS.handset = (g, o) => {
    el("path", { d: "M-1.6,-6.4 C-1.6,-7.6 2.6,-7.6 2.6,-6.4 L2.4,1 C2.4,2.2 -1.4,2.2 -1.4,1 Z", fill: "#1d1f21", stroke: INK, "stroke-width": 0.8 }, g);
    if (o && o.taped) el("path", { d: "M-1.6,-6 L2.6,-6 L2.6,-3.6 L-1.6,-3.6 Z", fill: "#c9c2a8", stroke: INK, "stroke-width": 0.5 }, g); // tape where the mic was
    else el("path", { d: "M-0.6,-6.2 L1.6,-6.2 L1.6,-4.4 L-0.6,-4.4 Z", fill: "#4a4f55" }, g);
    el("path", { d: "M0.4,1.8 c-2,1 2,2 0,3 c-2,1 2,2 0,3 c-2,1 2,2 0,3", fill: "none", stroke: "#1d1f21", "stroke-width": 0.8 }, g);
  };
  ["walkie", "handset", "ammo_can"].forEach((k) => PROP_UPRIGHT.add(k));

  // women's hair (H2-E021 Kaya): crop — a short choppy cut, tufted fringe and nape (unused by any other story)
  HAIR.crop = {
    side: "M-10.2,1.6 C-11.6,-6.8 -7.2,-12.8 0,-13.2 C5.4,-13.4 9.6,-11 11.2,-7 L9,-7.2 L10.2,-4.6 L7.4,-6 L6.6,-3.8 L4.6,-6.4 C2,-6.2 -0.4,-5 -2.4,-3 L-3.6,0.2 L-5.4,-1.4 L-6.6,2.6 L-8.2,0.8 Z",
    front: "M-10.2,1.4 C-11.6,-7.6 -6.4,-13.2 0,-13.2 C6.4,-13.2 11.6,-7.6 10.2,1.4 L8.8,-2.2 L7.6,-0.4 L6.4,-4.6 L4.2,-3.4 L2.6,-6 L0.4,-4.4 L-1.8,-6.2 L-3.6,-3.8 L-5.8,-5.2 L-7,-1.8 L-8.6,-3 Z",
    // back (H2-E016 v04 fix): covers the back of the head down to the nape — the old short zig-zag edge left the lower half of
    // the white head showing and read as a grin from behind
    back: "M-10.8,3 C-12,-9 -6,-13 0,-13 C6,-13 12,-9 10.8,3 C10.2,5.6 8.4,7 7,7.4 L5.6,6.2 L4,7.8 L2,6.6 L0,8.2 L-2,6.6 L-4,7.8 L-5.6,6.2 L-7,7.4 C-8.4,7 -10.2,5.6 -10.8,3 Z",
  };
  // a folded cloth (Kaya keeps the flies off the open tin)
  PROPS.cloth = (g, o) => { el("path", { d: "M-5,-1 L6,-1.6 L6.6,3 L-4.6,3.6 Z", fill: (o && o.color) || "#e9e2cc", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); el("path", { d: "M-4,1 L5.8,0.6", stroke: "#c9bfa4", "stroke-width": 0.6 }, g); };
  PROP_UPRIGHT.add("cloth");
  // headwear: olive combat helmet (dome, rim, chin strap), a soft green beret pulled to one side, the tank crew's padded helmet
  HEADWEAR.combat_helmet = {
    side: "M-11.4,-0.6 C-12.6,-10 -6.4,-15.6 0.6,-15.4 C7.6,-15.2 12.6,-10.4 11.8,-3.4 L13.2,-2.6 C13,-1.2 11.8,-0.8 10.4,-1.4 C5.6,-3.2 -4.4,-3 -11.4,-0.6 Z",
    front: "M-12.4,-1 C-13.4,-10.8 -7.2,-15.8 0,-15.8 C7.2,-15.8 13.4,-10.8 12.4,-1 C6.4,-3.4 -6.4,-3.4 -12.4,-1 Z",
    back: "M-12.4,1 C-13.4,-10.2 -7.2,-15.8 0,-15.8 C7.2,-15.8 13.4,-10.2 12.4,1 C6.4,-1.2 -6.4,-1.2 -12.4,1 Z",
    lines: { side: "M-7.4,-1.4 C-6.4,4 -1.4,8.4 3,9.2 M-9,-6.4 C-3,-8.4 5,-8.2 10.6,-5.6", front: "M-10.6,-1.4 C-9.8,4 -5,8.8 0,9.4 C5,8.8 9.8,4 10.6,-1.4 M-11.6,-6 C-4,-8.2 4,-8.2 11.6,-6", back: "M-11.6,-5 C-4,-7.2 4,-7.2 11.6,-5" },
    lineColor: "#2e3322", lineW: 0.7,
  };
  HEADWEAR.beret = {
    side: "M-10.8,-5.2 C-12,-10.8 -4.6,-14 2.6,-13.6 C8.8,-13.2 12.8,-11 12.2,-8.4 C10.6,-6.8 6.4,-6.4 2.4,-6.4 C-2.6,-6.4 -7,-5.6 -10.8,-3.6 Z",
    front: "M-10.6,-5.4 C-12.4,-10.6 -3,-14.8 5.4,-13.8 C12,-13 13.8,-9.6 11.4,-7.2 C4.6,-6.6 -3.6,-6 -10.6,-4.2 Z",
    back: "M-11,-4.6 C-12.6,-10.4 -3.4,-14.6 5,-13.8 C11.6,-13 13.4,-9.4 11.2,-6.8 C4.4,-6.2 -3.8,-5.6 -11,-3.4 Z",
  };
  HEADWEAR.tank_helmet = {
    side: "M-11.2,1.2 C-12.8,-9 -6.2,-14.8 0.6,-14.6 C7.2,-14.4 12,-9.6 11.2,-3.2 L9.6,-3.2 C9.2,-1 9.2,2 8.2,4.2 L4.6,4.2 C5.4,1.6 5.4,-1.6 4.6,-3.6 C-1,-4 -6.2,-2.4 -11.2,1.2 Z",
    front: "M-12.2,4.2 C-13.4,-9.4 -7,-15 0,-15 C7,-15 13.4,-9.4 12.2,4.2 L8.8,4.2 C9.4,0 9.4,-3.6 8.6,-5.4 C3,-6.6 -3,-6.6 -8.6,-5.4 C-9.4,-3.6 -9.4,0 -8.8,4.2 Z",
    back: "M-12.2,3.2 C-13.4,-9.4 -7,-15 0,-15 C7,-15 13.4,-9.4 12.2,3.2 C6,1.6 -6,1.6 -12.2,3.2 Z",
    lines: { side: "M-6,-13.2 C-8.4,-8.4 -9.6,-3.4 -10.4,1 M0,-14.6 C-1,-9 -1.4,-5.2 -1.6,-3.6 M6,-13.6 C6,-9.4 5.6,-6.2 5.2,-3.8", front: "M-6.6,-13.6 C-7.6,-9 -8,-6.6 -8.2,-5.6 M0,-15 L0,-6.4 M6.6,-13.6 C7.6,-9 8,-6.6 8.2,-5.6", back: "M-6.6,-13.6 C-7.6,-8 -8.4,-2 -8.8,2.4 M0,-15 L0,1.6 M6.6,-13.6 C7.6,-8 8.4,-2 8.8,2.4" },
    lineColor: "#4a4f55", lineW: 0.9,
  };

  // body: a gun slung across the back (`rifle_slung`: { gun: "carbine"|"marksman"|"shotgun" }, hidden while a gun is in hand),
  // a black knife in a sheath high on the chest (`knife_chest`: the handle disappears while the knife is held), the marksman's
  // shaggy hooded cape (`ghillie_cape`: { color, hood: true|false } — the hood itself is headwear "hood" in the same colour)
  BODY.rifle_slung = {
    behind: true,
    make: (F, a, g) => { const gg = el("g", {}, g); (PROPS[a.gun || "carbine"] || PROPS.carbine)(gg, { color: a.color }); return { g: gg, s: el("path", { fill: "none", stroke: "#2a2a24", "stroke-width": 0.9, "stroke-linecap": "round" }, g) }; },
    draw: (o, J, a, st, F) => {
      const held = F && F.prop && isGun(F.prop.type);
      if (held) { o.g.setAttribute("opacity", 0); o.s.setAttribute("d", ""); return; }
      o.g.setAttribute("opacity", 1);
      const u = J.up, perp = [-u[1], u[0]], front = J.view === "front", back = J.view === "back";
      const c = add(lerpP(J.sh, J.hip, 0.46), mul(perp, front || back ? 0 : -3.2));
      const tilt = Math.atan2(u[1], u[0]) / D2R + (a.where === "front" ? 210 : 150), sc = (a.gun === "marksman" ? 0.82 : 0.95);
      o.g.setAttribute("transform", `translate(${P(c)}) rotate(${n2(tilt)}) scale(${sc}) translate(-8,3)`);
      const s0 = add(J.sh, mul(perp, 1.6)), s1 = add(c, mul(u, -11));
      o.s.setAttribute("d", `M${P(s0)} L${P(add(c, mul(u, 9)))} M${P(s0)} L${P(s1)}`);
    },
  };
  BODY.knife_chest = {
    over: true,
    make: (F, a, g) => ({ sh: el("path", { fill: "#1b1c1e", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), hd: el("path", { fill: "#2a2c2e", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g) }),
    draw: (o, J, a, st, F) => {
      if (J.view === "back") { o.sh.setAttribute("d", ""); o.hd.setAttribute("d", ""); return; }
      const u = J.up, perp = [-u[1], u[0]], fr = J.view === "front";
      const c = add(lerpP(J.sh, J.hip, 0.24), mul(perp, fr ? -3.4 : 2.2));
      const q = (pts) => "M" + pts.map(([x, y]) => P(add(add(c, mul(perp, x)), mul(u, -y)))).join(" L") + " Z";
      o.sh.setAttribute("d", q([[-1.4, -1.6], [1.4, -1.6], [1.2, 6.4], [0, 7.6], [-1.2, 6.4]]));
      const inHand = F && F.prop && F.prop.type === "combat_knife";
      o.hd.setAttribute("d", inHand ? "" : q([[-1.2, -1.6], [1.2, -1.6], [1, -5.6], [-1, -5.6]]));
    },
  };
  BODY.ghillie_cape = {
    behind: true, // hangs behind the stick body: the arms and the body line stay readable over it
    make: (F, a, g) => ({ c: el("path", { fill: a.color || "#5d6b3a", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), tufts: el("path", { fill: "none", stroke: a.tuft || "#46512a", "stroke-width": 0.8, "stroke-linecap": "round" }, g) }),
    draw: (o, J, a) => {
      const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
      const n = J.neck, hp = J.hip, w0 = side ? 5 : 9, w1 = side ? 9 : 12.5;
      const at = (base, x, y) => add(add(base, mul(perp, x)), mul(u, y));
      const pts = [at(n, -w0, 1.4), at(n, side ? 1.2 : w0, 1.4)];
      // the cape hangs from the shoulders to below the hips, its hem cut into shaggy strips
      const hemL = side ? -w1 - 2 : -w1, hemR = side ? 0.6 : w1, hemY = -7;
      const N = 9; let d = `M${P(pts[0])} Q${P(at(n, 0, 3.2))} ${P(pts[1])} L${P(at(hp, hemR, 4))}`;
      for (let i = 0; i <= N; i++) { const x = lerp(hemR, hemL, i / N), y = hemY + (i % 2 ? 0 : -3.2) - (Math.sin(i * 2.1) * 1.2); d += ` L${P(at(hp, x, y))}`; }
      d += " Z";
      o.c.setAttribute("d", d);
      let tf = "";
      for (let i = 0; i < 7; i++) { const yy = lerp(-6, 22, i / 6), xx = side ? lerp(-w1 + 2, 2.4, (i * 0.37) % 1) : lerp(-w1 + 2, w1 - 2, (i * 0.37) % 1), p0 = at(hp, xx, yy); tf += ` M${P(p0)} l${P(mul(u, -2.6))}`; }
      o.tufts.setAttribute("d", tf);
    },
  };

  // poses — `aim` family (support hand lands on the gun), the gun held at the ready, butt strokes, knife work, hand signals,
  // the pin, the stamp, the fireman's carry and the body draped across the shoulders, the gunner at a mounted gun
  Object.assign(POSE, {
    aim: () => ({ lean: 6, ht: 6, legs: [{ a: 16, k: 10 }, { a: -18, k: 4 }], arms: [{ a: 60, e: -10 }, { ik: [10.5, -71], elbow: "down" }], aim: 0 }),
    aim_up: () => ({ lean: 0, ht: -10, legs: [{ a: 14, k: 8 }, { a: -16, k: 4 }], arms: [{ a: 60, e: -10 }, { ik: [9.4, -72], elbow: "down" }], aim: -16 }),
    aim_down: () => ({ lean: 14, ht: 14, legs: [{ a: 18, k: 14 }, { a: -18, k: 4 }], arms: [{ a: 60, e: -10 }, { ik: [13, -68], elbow: "down" }], aim: 20 }),
    // motion 13 (H2-E036 fix pass, 2026-11-16; guide fights-combat.md "aim_kneel"): the old pose read as a deep squat (both knees bent,
    // hip low between the feet). Now a proper kneeling firing stance: the rear knee ON the ground under the hip with its shin flat
    // behind, the front foot planted ahead with the thigh level and the shin upright, the torso upright (lean 4), the gun shouldered.
    aim_kneel: () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast;
      if (c && c.motion >= 13) return { lean: 4, ht: 6, bob: 23, legs: [{ ik: [21, 0], bend: "up" }, { ik: [-23, 0], bend: "down" }], arms: [{ a: 60, e: -10 }, { ik: [10.72, -47.79], elbow: "down" }], aim: 0 };
      return { lean: 8, ht: 6, bob: 20, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ a: 60, e: -10 }, { ik: [12.6, -50.6], elbow: "down" }], aim: 0 }; },
    // prone: lying on the belly facing forward (rot 90 about the feet: the head is forward), propped on the elbows
    aim_prone: () => ({ lean: -18, rot: 90, pivot: [0, 0], lift: 3, ht: -86, legs: [{ a: 3, k: 0 }, { a: -5, k: 2 }], arms: [{ a: 150, e: 10 }, { ik: [-4, -78], elbow: "fwd" }], aim: -90, elbow2: "fwd" }),
    hip_fire: () => ({ lean: 10, bob: 4, ht: 4, legs: [{ a: 22, k: 24 }, { a: -24, k: 8 }], arms: [{ a: 60, e: -10 }, { ik: [10, -53], elbow: "down" }], aim: -5 }),
    ready: () => ({ lean: 4, ht: 4, legs: [{ a: 8, k: 4 }, { a: -8, k: 2 }], arms: [{ a: 30, e: 20 }, { a: 20, e: 60 }], gunHold: "ready" }),
    // a reload: the old magazine out, the new one from the chest pouch, a slap and the charging handle (use cycle "reload")
    butt_wind: () => ({ lean: -6, ht: -2, legs: [{ a: 20, k: 10 }, { a: -22, k: 6 }], arms: [{ a: 60, e: -10 }, { ik: [2.4, -63], elbow: "down" }], aim: 214 }),
    butt_strike: () => ({ lean: 24, bob: 6, ht: 8, legs: [{ a: 34, k: 30 }, { a: -34, k: 2 }], arms: [{ a: 60, e: -10 }, { ik: [27, -71], elbow: "down" }], aim: 196 }),
    // the butt driven DOWN at a head on the ground (a downed one at your boots)
    butt_down: () => ({ lean: 30, bob: 12, ht: 16, legs: [{ a: 26, k: 30 }, { a: -24, k: 6 }], arms: [{ a: 60, e: -10 }, { ik: [20, -40], elbow: "down" }], aim: 250 }),
    knife_ready: () => ({ lean: 14, bob: 6, ht: 6, legs: [{ a: 22, k: 24 }, { a: -20, k: 10 }], arms: [{ ik: [21, -63], elbow: "down" }, { ik: [15.5, -53], elbow: "down" }] }),
    knife_thrust: () => ({ lean: 26, bob: 8, ht: 6, legs: [{ a: 38, k: 34 }, { a: -36, k: 2 }], arms: [{ ik: [23, -76], elbow: "down" }, { ik: [32, -62], elbow: "down" }] }),
    knife_high: () => ({ lean: 14, bob: 2, ht: -6, legs: [{ a: 22, k: 14 }, { a: -24, k: 4 }], arms: [{ ik: [22, -74], elbow: "down" }, { ik: [25, -82], elbow: "down" }] }),
    knife_low: () => ({ lean: 38, bob: 22, ht: 16, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-14, 0], bend: "down" }], arms: [{ ik: [26, -12], elbow: "back" }, { ik: [23, -7], elbow: "back" }] }),
    // hand signals (Kaya's: fist = stop, flat hand = get down, point = go — `point` is the existing pose)
    sig_fist: () => ({ lean: 2, ht: -2, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 8, e: 8 }, { a: 84, e: 94 }] }),
    sig_flat: () => ({ lean: 8, ht: 4, legs: [{ a: 8, k: 6 }, { a: -6, k: 2 }], arms: [{ a: 8, e: 8 }, { a: 64, e: 18 }] }),
    // pinning one down on the ground ahead (kneeling over it, both hands pressing), and the stamp (knee up → foot down)
    pin: () => ({ lean: 42, bob: 24, ht: 20, legs: [{ ik: [9, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ ik: [27, -6], elbow: "back" }, { ik: [22, -5], elbow: "back" }] }),
    stamp_up: () => ({ lean: -6, ht: 10, legs: [{ a: 44, k: 76 }, { a: -4, k: 2 }], arms: [{ a: -30, e: 20 }, { a: 40, e: 30 }] }),
    stamp: () => ({ lean: 10, ht: 14, legs: [{ a: 18, k: 6 }, { a: -6, k: 4 }], arms: [{ a: -20, e: 20 }, { a: 30, e: 30 }] }),
    // the fireman's carry: the carrier bent under the weight, one arm wrapped over the rider's legs in front, the other steadying
    fireman: () => ({ lean: 16, ht: 6, legs: [{ a: 12, k: 16 }, { a: -10, k: 10 }], arms: [{ ik: [9, -82], elbow: "down" }, { ik: [13, -77], elbow: "down" }] }),
    // the rider: horizontal across the shoulders, face down, head and arms hanging one side, legs bent down the other
    draped: () => ({ lean: 0, rot: 90, pivot: [0, -46], ht: 34, legs: [{ a: 8, k: -72 }, { a: 0, k: -82 }], arms: [{ a: 98, e: 8 }, { a: 86, e: 14 }] }),
    // standing in a vehicle hatch at a mounted gun: both hands forward on the spade grips (use grip: { obj } for the exact grips)
    gunner: () => ({ lean: 10, ht: 4, legs: [{ a: 4, k: 2 }, { a: -4, k: 2 }], arms: [{ ik: [15, -70], elbow: "down" }, { ik: [16, -66], elbow: "down" }] }),
    // shot / struck: the generic hit reactions for the `down` step (stage.js) — lying face up / face down
    lie_front: () => ({ lean: 0, rot: 90, pivot: [0, 0], lift: -2, ht: -70, legs: [{ a: 4, k: 6 }, { a: -6, k: 10 }], arms: [{ a: 150, e: 10 }, { a: 120, e: 30 }] }),
  });
  // reload cycle (ph 0..1 over ~1.6 s): mag out → hand to the chest pouch → new mag up → slap → charging handle → handguard
  CYCLE.reload = (ph) => {
    const p = ((ph % 1) + 1) % 1, base = { lean: 6, ht: 12, legs: [{ a: 10, k: 6 }, { a: -10, k: 3 }], gunHold: "ready", aim: 22, arms: [{ a: 20, e: 40 }, { a: 20, e: 60 }] };
    // support hand target in gun units (stays ON the gun) or a body point (off the gun): keys
    const K = [[0, [15, -2]], [0.14, [6.6, 1]], [0.26, null, [5, -55]], [0.44, null, [5, -55]], [0.6, [6.6, 1]], [0.72, [-1.6, -6.4]], [0.86, [15, -2]], [1, [15, -2]]];
    let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
    const A = K[i], B = K[i + 1], u = smooth(clamp01((p - A[0]) / (B[0] - A[0])));
    const out = { ...base, mag: p > 0.16 && p < 0.6, magOut: p > 0.14 && p < 0.6 };
    if (A[1] && B[1]) out.grip2 = [lerp(A[1][0], B[1][0], u), lerp(A[1][1], B[1][1], u)];
    else {
      // off the gun: target in figure units (the chest pouch); the gun-frame points convert via the ready hold
      const G = GUN_HOLD.ready, sh = [Math.sin(6 * D2R) * 27, -46 - Math.cos(6 * D2R) * 27], h1 = add(sh, G.h), ar = 22 * D2R;
      const toFig = (q) => [h1[0] + q[0] * Math.cos(ar) - q[1] * Math.sin(ar), h1[1] + q[0] * Math.sin(ar) + q[1] * Math.cos(ar)];
      const a = A[1] ? toFig(A[1]) : A[2], b = B[1] ? toFig(B[1]) : B[2];
      out.grip2 = false; out.arms = [{ ik: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], elbow: "down" }, base.arms[1]];
    }
    return out;
  };
  // belly crawl (dead ground): flat on the belly, head forward, elbows and knees working in turn (gait "low_crawl" in stage.js)
  CYCLE.low_crawl = (ph) => {
    const th = ph * 2 * Math.PI, s = Math.sin(th), c = Math.cos(th);
    return { lean: -6, rot: 90, pivot: [0, 0], lift: 3, ht: -88, legs: [{ a: 8 + 14 * Math.max(0, s), k: 30 * Math.max(0, s) }, { a: 8 + 14 * Math.max(0, -s), k: 30 * Math.max(0, -s) }],
      arms: [{ ik: [-4 + 3 * c, -88 - 6 * Math.max(0, -s)], elbow: "fwd" }, { ik: [-2 - 3 * c, -88 - 6 * Math.max(0, s)], elbow: "fwd" }] };
  };

  // ================================================================ H2-E022 (fighter pilot, Dunmarsh Air Base, 2026-10-30)
  // Hair long_braid (women's set v2: long black hair pulled back into ONE thick braid down the back to mid-back — Elin), headwear
  // flight_helmet (navy hard shell, gold visor down over the eyes or `up: true` on the brow; no oxygen mask), prop flight_helmet
  // (the same helmet carried by its chin edge / swung as a club), body boots_neck (a pair of black flight boots tied together
  // and slung round the neck), prop crossbow (a hunting crossbow held like a gun: aim poses, support hand under the fore-end, a
  // bolt shot = stage gunfire kind "bolt"). The small hand `mirror` prop already is a signal mirror (pair it with a `glint`).
  {
    // ---- long_braid: a sleek pulled-back cap (no fringe) + one thick braid. Side view: the braid hangs from the nape down behind
    // the neck and back (an `under` mass: behind the body line, turning with the head); back view: down the centre of the back,
    // part of the outline (over the back line); front view: the braid is hidden behind the head and neck.
    const sd = braid([-9.3, 2.4], [-4.9, 8.0], [-9.6, 12.6], [-9.2, 22.4], [-8.2, 33], 2.9, 2.05, 7);
    const bk = braid([-3.6, 9.33], [3.6, 9.33], [0.8, 14.8], [-0.6, 24], [0.2, 34.4], 3.0, 2.1, 7);
    HAIR.long_braid = {
      side: "M-9.8,2 C-11.6,-6.6 -6,-12.6 0.6,-12.2 C6.6,-12 10.8,-8.6 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.6 -4.6,-3 C-5.4,-0.6 -6.2,2.2 -7.4,6.2 A10,10 0 0,1 -9.8,2 Z",
      front: "M-9.8,2.4 C-11.8,-6.4 -6.6,-12.8 0,-12.8 C6.6,-12.8 11.8,-6.4 9.8,2.4 C9.4,-1.6 8.4,-4.8 6,-6.4 C3.6,-7.8 -3.6,-7.8 -6,-6.4 C-8.4,-4.8 -9.4,-1.6 -9.8,2.4 Z",
      back: "M-10,1 C-11,-8 -6,-12.8 0,-12.8 C6,-12.8 11,-8 10,1 A10,10 0 0,1 3.6,9.33" + bk.d + " A10,10 0 0,1 -10,1 Z",
      under: { side: `M${P([-4.9, 8.0])}` + sd.d + " Z", front: "", back: "" },
      lines: {
        side: "M0.6,-12.2 C-3.4,-11.2 -6.6,-8.4 -8.4,-3.4 M5,-11.6 C1.4,-10.8 -2,-8.8 -4,-5.6 M-1.6,-10 C-4.4,-8.4 -6.4,-5 -7.2,-1.4",
        front: "M-5.4,-11.6 C-3.6,-9.6 -1.6,-8.6 0,-8.4 M5.4,-11.6 C3.6,-9.6 1.6,-8.6 0,-8.4 M0,-12.8 L0,-8.4",
        back: "M0,-12.6 C-0.4,-6 -0.4,2 0,8.8 M-6.4,-10.6 C-5.2,-4 -3.4,3 -1.6,8.6 M6.4,-10.6 C5.2,-4 3.4,3 1.6,8.6" + bk.lines,
      },
      // the under braid's lines are drawn on the under mass (rig draws `lines` on the head only): bake them into a second path
      tip: { side: [-8.2, 36.6], back: [0.2, 38.2], front: [0, 26] },
    };
    HAIR.long_braid.underLines = { side: sd.lines };
  }
  {
    // ---- flight_helmet headwear: { type: "flight_helmet", color?: "#1f2f52" (shell), visor?: "#d9a838", up?: true }
    HEADWEAR.flight_helmet = {
      fill: "#1f2f52", strokeW: 1.3, bandKey: "visor", bandFill: "#d9a838", bandW: 1.1,
      side: "M-11.2,5 C-13.2,-6 -8,-15.4 0.4,-15.6 C7.6,-15.8 12.6,-11.4 12.4,-5.8 L11.6,-4.6 C8,-5.4 2.4,-5.2 -0.6,-4.2 C-2.2,-1 -2.4,3.4 -1,7.6 C-0.4,9.4 -1.6,10.6 -3.4,10.4 C-6.4,9.8 -9.6,7.8 -11.2,5 Z",
      front: "M-12.6,5.4 C-13.8,-8 -7.2,-16.2 0,-16.2 C7.2,-16.2 13.8,-8 12.6,5.4 L10.2,6.2 C10.6,1.6 10.2,-2.4 8.8,-4.6 C5,-6.4 -5,-6.4 -8.8,-4.6 C-10.2,-2.4 -10.6,1.6 -10.2,6.2 Z",
      back: "M-12.6,5.6 C-13.8,-8 -7.2,-16.2 0,-16.2 C7.2,-16.2 13.8,-8 12.6,5.6 C6.6,8.2 -6.6,8.2 -12.6,5.6 Z",
      // visor down over the eyes (gold, reflective)
      band: {
        side: "M-0.4,-5.2 C4,-6.4 9.6,-6.6 12.8,-5.6 C13.4,-3 12.8,0.6 11,2.2 C7.6,2.8 2.6,2.6 -1.2,1.6 C-1.8,-0.8 -1.4,-3.4 -0.4,-5.2 Z",
        front: "M-9.2,-5.4 C-4.6,-7.2 4.6,-7.2 9.2,-5.4 C10.2,-2.6 10,0.6 9,2.4 C4.6,3.6 -4.6,3.6 -9,2.4 C-10,0.6 -10.2,-2.6 -9.2,-5.4 Z",
        back: "",
      },
      // the visor cover ridge, the ear cup, the back seam (panel lines, not stripes)
      lines: {
        side: "M-3.6,-12.6 C2.4,-15.2 9,-13.6 11.4,-8.8 M-9.2,-1 C-7.8,-3.6 -4.2,-3.6 -3.8,0 C-3.6,3.4 -7.4,4.2 -9,1.8",
        front: "M-10.4,-11.6 C-5,-14.8 5,-14.8 10.4,-11.6 M0,-16 L0,-13.2",
        back: "M0,-16 L0,6.8 M-11.8,-6.4 C-4,-9 4,-9 11.8,-6.4",
      },
      lineColor: "#0c1428", lineW: 0.7, lineOpacity: 0.9,
      peakHi: { side: "M7.6,-4.2 L11.2,-3.4 M5.2,-2.6 L6.8,-2.3", front: "M3.2,-4.6 L6.6,-3.8 M-6.6,-3.6 L-5.2,-3.3", back: "M-6,-13 C-3,-14.6 2,-14.8 5,-13.6" }, hiColor: "#fff6d6", hiW: 0.8,
      opts: {
        up: {
          band: {
            side: "M-1.6,-12.4 C3.6,-15.6 10.2,-14.4 13,-9.6 C13.4,-8.2 13.2,-7 12.4,-6.2 C8.6,-8.8 3.4,-9.8 -1.2,-9 C-2,-10.2 -2.2,-11.4 -1.6,-12.4 Z",
            front: "M-9.8,-10.2 C-5,-12.4 5,-12.4 9.8,-10.2 L10.2,-6.8 C5,-8.8 -5,-8.8 -10.2,-6.8 Z",
            back: "",
          },
          peakHi: { side: "M4.4,-12.6 L8.6,-11.8", front: "M2.6,-10.8 L5.8,-10.4", back: "M-6,-13 C-3,-14.6 2,-14.8 5,-13.6" },
        },
      },
    };
    // ---- flight_helmet prop: the same helmet held by its chin edge, dome away from the fist (forearm frame: +y out of the fist).
    // The arm hanging = the helmet hangs at the side; swung (swing_wind → swing_through, or a `strike`) the hard dome leads.
    // { type: "flight_helmet", color?, visor?, up?: true (visor raised) }; smear tip ≈ 25.
    PROPS.flight_helmet = (g, o) => {
      const h = el("g", { transform: "rotate(180) translate(2,-9)" }, g), hw = HEADWEAR.flight_helmet, up = !!(o && o.up);
      el("path", { d: "M-1,7.6 C-0.4,9.4 -1.6,10.6 -3.4,10.4 C-6.4,9.8 -9.6,7.8 -11.2,5 L-8.6,4.4 C-6.8,7 -4.2,8.4 -2.2,8.2 Z", fill: "#14161c" }, h); // liner at the open edge
      el("path", { d: hw.side, fill: (o && o.color) || hw.fill, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, h);
      el("path", { d: hw.lines.side, fill: "none", stroke: hw.lineColor, "stroke-width": 0.7, opacity: 0.9, "stroke-linecap": "round" }, h);
      el("path", { d: "M-6,-12.8 C-2.4,-14.8 2.6,-14.8 6.6,-13", fill: "none", stroke: "#4a5a80", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0.8 }, h); // dome shine
      el("path", { d: (up ? hw.opts.up.band : hw.band).side, fill: (o && o.visor) || hw.bandFill, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, h);
      el("path", { d: (up ? hw.opts.up.peakHi : hw.peakHi).side, fill: "none", stroke: "#fff6d6", "stroke-width": 0.8, "stroke-linecap": "round" }, h);
    };
    // ---- boots_neck body item: a pair of black flight boots (no laces: look rule) tied together at the tops and slung round the
    // neck on their cord, hanging on the chest. { type: "boots_neck", color?: "#1e1f22", cord?: "#3a3a3a" }
    BODY.boots_neck = {
      over: true,
      make: (F, a, g) => ({
        ink: el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        cord: el("path", { fill: "none", stroke: a.cord || "#4a4a46", "stroke-width": 0.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        far: el("path", { fill: shadeC(a.color || "#1e1f22", 0.6), stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g),
        farSole: el("path", { fill: "#3c3c3e", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g),
        near: el("path", { fill: a.color || "#1e1f22", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g),
        sole: el("path", { fill: "#4e4e50", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g),
        hi: el("path", { fill: "none", stroke: "#6a6c70", "stroke-width": 0.55, "stroke-linecap": "round" }, g),
        knot: el("circle", { r: 0.9, fill: a.cord || "#4a4a46", stroke: INK, "stroke-width": 0.5 }, g),
      }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back", n = J.neck;
        const K = add(add(J.sh, mul(u, -6.4)), mul(perp, side ? 3.2 : 0));
        const at = (p, a, b) => add(add(p, mul(perp, a)), mul(u, -b)), path = (p, pts) => "M" + pts.map(([a, b]) => P(at(p, a, b))).join(" L") + " Z";
        if (back) {
          const d = `M${P(at(n, -4.2, -0.6))} Q${P(at(n, 0, 1.4))} ${P(at(n, 4.2, -0.6))}`;
          o.ink.setAttribute("d", d); o.cord.setAttribute("d", d);
          ["far", "farSole", "near", "sole", "hi"].forEach((k) => o[k].setAttribute("d", "")); o.knot.setAttribute("opacity", 0); return;
        }
        const nl = at(n, side ? -2.6 : -3.8, -0.8), nr = at(n, side ? 3.4 : 3.8, -0.8);
        const d = `M${P(nl)} L${P(K)} L${P(nr)}`;
        o.ink.setAttribute("d", d); o.cord.setAttribute("d", d);
        o.knot.setAttribute("opacity", 1); o.knot.setAttribute("cx", n2(K[0])); o.knot.setAttribute("cy", n2(K[1]));
        if (side) {
          // profile: shaft hanging from the knot, foot pointing forward; the far boot a little behind and higher
          const boot = [[-2.6, 0.6], [2.2, 0.6], [2.6, 9.6], [5.6, 10], [8.8, 11.2], [9.4, 13], [9.4, 13.6], [-3, 13.6], [-3.1, 6]];
          const sole = [[-3.1, 13.4], [9.5, 13.4], [9.5, 15], [-3.1, 15]];
          const Kf = at(K, -1.6, 1.4);
          o.far.setAttribute("d", path(Kf, boot)); o.farSole.setAttribute("d", path(Kf, sole));
          o.near.setAttribute("d", path(K, boot)); o.sole.setAttribute("d", path(K, sole));
          o.hi.setAttribute("d", `M${P(at(K, -1.8, 1.6))} L${P(at(K, 1.6, 1.6))} M${P(at(K, 3.4, 10.8))} C${P(at(K, 5.4, 11.2))} ${P(at(K, 7.4, 11.8))} ${P(at(K, 8.4, 12.8))}`);
        } else {
          // front: two shafts side by side, rounded toes at the bottom
          const bootL = [[-5.6, 0.6], [-0.6, 0.6], [-0.4, 9.6], [-0.2, 12.4], [-1.2, 14], [-3.2, 14.6], [-5.4, 14], [-6.2, 12.4], [-6, 9.6]];
          const bootR = bootL.map(([a, b]) => [-a, b]);
          const soleL = [[-6.3, 13.4], [-0.1, 13.4], [-0.6, 15.2], [-5.8, 15.2]], soleR = soleL.map(([a, b]) => [-a, b]);
          o.far.setAttribute("d", path(K, bootR)); o.farSole.setAttribute("d", path(K, soleR));
          o.near.setAttribute("d", path(K, bootL)); o.sole.setAttribute("d", path(K, soleL));
          o.hi.setAttribute("d", `M${P(at(K, -4.6, 1.6))} L${P(at(K, -1.4, 1.6))} M${P(at(K, 1.4, 1.6))} L${P(at(K, 4.6, 1.6))}`);
          o.far.setAttribute("fill", o.near.getAttribute("fill"));
        }
      },
    };
    // ---- crossbow (gun family: GUN.crossbow, kind "bolt"): black stock + pistol grip, flight rail, fore-end (the support hand's
    // place, grip2 [15, -2]), the bow limbs across the front (seen edge-on in side view: up and down from the riser), the string
    // drawn back to the latch with a bolt on the rail; `empty: true` = shot (no bolt, string forward). A small scope on top, a
    // foot stirrup at the front.
    // a club swung flat at head height (the helmet into a head): wind with swing_wind, contact on swing_high
    POSE.swing_high = () => ({ lean: 18, bob: 4, ht: 4, legs: [{ a: 28, k: 22 }, { a: -30, k: 4 }], arms: [{ ik: [30, -76], elbow: "down" }, { ik: [34, -79], elbow: "down" }] });
    GUN.crossbow = { muzzle: [26.4, -5.6], eject: [6, -5], kind: "bolt" };
    PROPS.crossbow = (g, o) => {
      const c = (o && o.color) || "#1d1f21", d = "#121314", hi = "#4a4f55", empty = !!(o && o.empty);
      gp(g, "M-15,-6.4 L-4,-5.4 L-1.6,-3.8 L-1.6,-1.2 L-4,-0.6 L-12,0.6 C-15.6,1.2 -16,-6 -15,-6.4 Z", c); // stock
      gp(g, "M-13.2,-5.4 L-5,-4.6", "none", 0.5, { stroke: hi });
      gp(g, "M-1.6,-1.2 L1.8,-1.2 L0.8,3.8 L-2.2,3.4 Z", d); // pistol grip
      gp(g, "M1.6,-1 C1.6,1.6 3.6,1.6 4.4,0.6", "none", 0.7); // trigger guard
      gp(g, "M-2,-5.6 L22.6,-5.4 L22.6,-2.4 L-2,-2.6 Z", "#2a2d30"); // the barrel / flight rail
      gp(g, "M0,-4 L21.4,-3.9", "none", 0.45, { stroke: hi });
      gp(g, "M8,-2.6 L18.6,-2.5 L18,-0.3 L9,-0.4 Z", c); // fore-end
      gp(g, "M10,-1.5 L17,-1.4", "none", 0.4, { stroke: hi });
      gp(g, "M1.6,-9 L11,-9 L11.6,-7.4 L1,-7.4 Z", d, 0.7); // scope
      gp(g, "M3.4,-7.4 L3.4,-5.6 M9,-7.4 L9,-5.6", "none", 0.9, { stroke: d });
      el("path", { d: "M10.6,-8.8 L11.2,-7.6", stroke: "#8fb6d6", "stroke-width": 0.7 }, g);
      gp(g, "M19.6,-7.4 L24,-7.4 L24,-0.4 L19.6,-0.4 Z", "#24272a"); // riser
      gp(g, "M24,-1 L27.4,-1 C28.8,-1 28.8,1.6 27.4,1.6 L24,1.6", "none", 0.9, { stroke: "#5b6166" }); // foot stirrup
      // limbs (prod), recurved, edge-on: black with a grey edge
      const limbs = "M22,-7.4 C21.6,-11 19.4,-14.2 17.2,-16 C16.6,-16.6 17.4,-17.4 18.2,-16.8 M22,-0.4 C21.6,3.2 19.4,6.4 17.2,8.2 C16.6,8.8 17.4,9.6 18.2,9";
      el("path", { d: limbs, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      el("path", { d: limbs, fill: "none", stroke: "#3a3e42", "stroke-width": 1.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      // the string: drawn back to the latch (loaded) or straight between the tips (shot); archery pass 2026-11-23: `span: 0..1` = being
      // cranked back (no bolt), `latched: true` = back on the latch with no bolt yet
      const span38 = o && o.span != null ? Math.max(0, Math.min(1, +o.span)) : o && o.latched ? 1 : null;
      const sx38 = span38 == null ? null : (17.6 + (5.6 - 17.6) * span38).toFixed(2), sy38 = span38 == null ? null : (-3.9 + (-4.2 + 3.9) * span38).toFixed(2);
      if (!(o && o.nostring)) el("path", { d: span38 != null ? `M17.6,-16.4 L${sx38},${sy38} L17.6,8.6` : empty ? "M17.6,-16.4 L17.6,8.6" : "M17.6,-16.4 L5.6,-4.2 L17.6,8.6", fill: "none", stroke: "#d9d4c4", "stroke-width": 0.55, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); // nostring: the stage draws it (spanned by hand)
      if (!empty && span38 == null) { // the bolt on the rail: black shaft, white vanes at the back, steel point past the riser
        el("path", { d: "M5.6,-6 L25.4,-6", stroke: "#2b2b2b", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
        gp(g, "M5.6,-6 L8.6,-6 L7.4,-7.8 L5.4,-7.6 Z", "#f2f2ee", 0.4);
        gp(g, "M25,-6.6 L27.4,-6 L25,-5.4 Z", "#c9ccd1", 0.4);
      }
      g.__place = gunPlace(g);
    };
  }

  // ================================================================ H2-E019 (CEO, Lumen Towers, 2026-10-30)
  // Hair: swept_crop (women's set v2 — Mara: a short cropped cut, a long side-swept fringe falling across one brow, a short
  // tapered nape), spiky (men's short hair standing up in sharp tufts — Jun), wispy (an old man's thinning hair: bald crown,
  // thin wispy tufts round the sides / back, three strands floating on top — Otto). Facewear: brows (thick bushy eyebrows,
  // `color` default white; they ride up / down with the expression and the gaze), earring (a small gold hoop on the visible
  // ear — both ears in front / back view; `color`), freckles (a few small dots on the cheeks; `color`). Headwear: bellhop_cap
  // (a small round flat-topped pillbox worn tilted, a darker band `band`, a thin chin strap). Body: secateurs_cord (red-handled
  // garden secateurs on a thin cord round the neck, resting on the chest; `color` = the handles, `cord`), hood_down (a hoodie's
  // hood bunched at the back of the neck; `color` — list it AFTER the `jacket` that makes the hoodie). Props: fountain_pen
  // (`glint`), award_block (`cracked`), cake (`slices`, `left`), pitchfork, sports_bag (`back`, `open`). Species: rat (a small
  // dark quadruped with a long thin tail, ≈ 1/6 of a figure long), rook (a black crow: heavy grey beak, pale bare face at its base).
  {
    // every "x,y" pair of an absolute path (M L C Q only) through f — rotated / mirrored copies of a drawn shape
    const mapD = (d, f) => d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (m, x, y) => { const q = f(+x, +y); return n2(q[0]) + "," + n2(q[1]); });
    const ring = (cx, cy, R, r) => `M${n2(cx - R)},${n2(cy)} a${n2(R)},${n2(R)} 0 1,0 ${n2(2 * R)},0 a${n2(R)},${n2(R)} 0 1,0 ${n2(-2 * R)},0 Z M${n2(cx - r)},${n2(cy)} a${n2(r)},${n2(r)} 0 1,1 ${n2(2 * r)},0 a${n2(r)},${n2(r)} 0 1,1 ${n2(-2 * r)},0 Z`;

    // ---- hair
    // swept_crop: one closed outline; side view = the fringe swoops forward off the crown and falls past the forehead to the
    // brow (tip in front of the face), the sides / back clipped close, the nape tapering to a point on the head circle; front
    // view = the fringe sweeps from a parting on the figure's left across the forehead and over the RIGHT brow (screen-left),
    // the other side cropped close; back view = a close cap tapering to a V at the nape.
    HAIR.swept_crop = {
      side: "M-9.6,2.8 C-11.4,-4 -8.8,-11 -2.4,-12.8 C3.4,-14.4 9.6,-12.6 12,-8.2 C13.2,-5.8 12.8,-3.2 11.2,-1.4 C10.8,-3 9.8,-4.1 8.4,-4.5 C6.2,-5.1 3.8,-4.8 2,-4.4 C0.4,-4 -0.8,-3 -1.4,-1.2 C-1.8,0.4 -2.2,1.6 -3.2,2.6 C-4.6,4 -6,5.4 -7.6,6.4 A10,10 0 0,1 -9.6,2.8 Z",
      front: "M9.7,1.6 C11.2,-6 7.8,-12.8 1,-13.2 C-5.2,-13.6 -10.8,-9.6 -11.6,-4 C-12.2,-0.6 -11.4,2 -10.2,3.4 C-9.6,0.6 -8.2,-1.6 -6.6,-2.8 C-4.6,-3.8 -1.8,-4.8 1,-6.6 C2.6,-7.6 3.8,-8.8 4.4,-9.6 C5.8,-8.2 7.6,-6.6 8.6,-4.4 C9.2,-2.8 9.5,-0.6 9.7,1.6 Z",
      back: "M-10.2,0.4 C-11.2,-7.8 -6,-12.8 0,-12.8 C6,-12.8 11.2,-7.8 10.2,0.4 C9.2,3 6.6,4.4 4.2,5.6 C2.6,6.4 1.2,7.6 0,8.8 C-1.2,7.6 -2.6,6.4 -4.2,5.6 C-6.6,4.4 -9.2,3 -10.2,0.4 Z",
      lines: {
        side: "M-5,-11.2 C0,-11.6 6,-10 10.4,-4.4 M-1.4,-8.4 C2.6,-8.8 6.6,-7.6 9.4,-4.8 M-7.6,-6.4 C-8.6,-3 -8.4,0.6 -7.4,4.4 M-4.6,-5.4 C-5,-2.4 -4.8,0.4 -4.2,2.6",
        front: "M3.6,-12.4 C-1.6,-11.8 -7,-8.2 -10.4,-2.4 M4.4,-9.6 C0.4,-9.4 -5.4,-6.6 -9.2,-1 M6.4,-11 C7.8,-8.6 8.8,-5.6 9.2,-2",
        back: "M0,-12.6 C-0.4,-6 -0.4,1 0,7.8 M-5.4,-11.4 C-7,-6 -6.8,-0.6 -4.4,4.6 M5.4,-11.4 C7,-6 6.8,-0.6 4.4,4.6",
      },
    };
    // spiky (men): a short cap whose top stands up in sharp tufts; a short jagged edge at the forehead
    const SPK = "L-12.6,-3.4 L-10.6,-5.6 L-13.4,-9.4 L-9,-9.8 L-10.4,-14.8 L-5.8,-12.6 L-5.4,-18.2 L-1.6,-13.8 L0.8,-19.4 L3,-13.8 L6.6,-18.4 L6.8,-12.8 L11.2,-15.4 L9.8,-10.2 L13.8,-9.8 L10.8,-6.2";
    HAIR.spiky = {
      side: "M-7.6,6.4 A10,10 0 0,1 -10.2,1.2 " + SPK + " C9.6,-6.6 8.2,-6.2 7.4,-5.2 C5.2,-6.2 2.4,-6 0.4,-5 C-1.4,-4 -2.4,-2 -2.6,0.4 C-3.6,2 -5.4,4.2 -7.6,6.4 Z",
      front: "M-9.6,2.4 L-12.4,-1.6 L-10.6,-4 L-13.6,-7.8 L-9.4,-9 L-11.2,-14 L-6,-12.6 L-5.4,-18.4 L-2,-13.8 L0,-19.6 L2,-13.8 L5.4,-18.4 L6,-12.6 L11.2,-14 L9.4,-9 L13.6,-7.8 L10.6,-4 L12.4,-1.6 L9.6,2.4 C9,-2 7.6,-5 5.2,-6.4 L3.4,-4.6 L2.4,-6.8 L0,-5 L-2.4,-6.8 L-3.4,-4.6 L-5.2,-6.4 C-7.6,-5 -9,-2 -9.6,2.4 Z",
      back: "M-10.6,2 L-12.8,-2 L-10.8,-4.2 L-13.6,-8 L-9.4,-9 L-11.2,-14 L-6,-12.6 L-5.4,-18.4 L-2,-13.8 L0,-19.6 L2,-13.8 L5.4,-18.4 L6,-12.6 L11.2,-14 L9.4,-9 L13.6,-8 L10.8,-4.2 L12.8,-2 L10.6,2 C9.6,5.8 5.6,8.4 0,8.8 C-5.6,8.4 -9.6,5.8 -10.6,2 Z",
      lines: {
        side: "M-3.4,-10.6 L-4.8,-15.2 M1,-11 L0.8,-16.4 M5,-10.4 L5.8,-15.2 M8.4,-8.6 L10.6,-12.4 M-7.4,-8.4 L-10,-11.6",
        front: "M-4,-11 L-5,-15.6 M0,-11.6 L0,-16.8 M4,-11 L5,-15.6 M-8,-8.6 L-9.6,-12 M8,-8.6 L9.6,-12",
        back: "M-4,-11 L-5,-15.6 M0,-11.6 L0,-16.8 M4,-11 L5,-15.6 M-8,-8.6 L-9.6,-12 M8,-8.6 L9.6,-12 M0,-6 L0,6",
      },
    };
    // wispy (old man): a bald crown; thin flyaway tufts in a horseshoe round the back / sides; three thin strands floating
    // off the top (narrow filled slivers so they read as hair in the hair colour, outlined like every style)
    // (white hair on the white head reads by its outline: the patches have ragged flyaway outer edges and wisps pointing in,
    // never a straight band; the floating strands are wide enough slivers that their fill shows inside the outline)
    const WS_TOP = " M-0.6,-9.8 C-1.6,-11.8 -0.8,-13.6 1.4,-14.2 C0.6,-12.8 0.4,-11.4 0.8,-9.8 Z";
    const WS_L = "M-8.2,-5.8 L-10.4,-8.4 L-10.6,-5.8 L-13.4,-6 L-11.4,-3.4 L-13.6,-1.6 L-11,-0.4 L-12.6,2.2 L-10,2 L-10.6,4.6 L-8.6,3.2 L-8.2,4.4 L-7.4,1.6 L-6.4,2.2 L-7,-0.6 L-6,-1 L-7.2,-3.2 Z";
    // tamed after the first cast book (owner look: thinning, not a mane): flyaway points pulled halfway in to the head circle
    const wsTame = (d) => mapD(d, (x, y) => { const r = Math.hypot(x, y); if (r <= 10) return [x, y]; const k = (10 + (r - 10) * 0.45) / r; return [x * k, y * k]; });
    HAIR.wispy = {
      side: wsTame("M-5.8,-8.2 L-8.6,-9.8 L-8.4,-6.8 L-11.6,-7.2 L-10.2,-4.4 L-13,-3.4 L-10.6,-1.4 L-12.8,0.8 L-10.2,1.6 L-11.4,4.2 L-8.8,3.8 L-8.4,6.2 L-6.6,5.2 L-5,6 L-4.4,3.6 L-2.2,3.8 L-3.4,1.6 L-1.4,0.6 L-3,-0.8 L-1.4,-2.4 L-3.4,-3 L-2.6,-5 L-4.2,-5.2 Z" + WS_TOP),
      front: wsTame(WS_L + " " + mapD(WS_L, (x, y) => [-x, y]) + WS_TOP),
      back: wsTame("M-9.4,-3.4 L-12.2,-4.6 L-11,-2.2 L-13.4,-0.8 L-10.8,0.6 L-12.2,3 L-9.4,3.2 L-9.8,5.8 L-7.4,5 L-6.4,7.6 L-4.4,6.4 L-2.6,8.6 L0,7.4 L2.6,8.6 L4.4,6.4 L6.4,7.6 L7.4,5 L9.8,5.8 L9.4,3.2 L12.2,3 L10.8,0.6 L13.4,-0.8 L11,-2.2 L12.2,-4.6 L9.4,-3.4 L7,-1.6 L7.6,0.6 L5,0.8 L5.2,3 L2.4,2.6 L1.2,4.4 L0,3 L-1.2,4.4 L-2.4,2.6 L-5.2,3 L-5,0.8 L-7.6,0.6 L-7,-1.6 Z" + WS_TOP),
      lines: { side: "M-9.6,-5.4 C-8.2,-3.6 -7,-1.4 -6.4,1.6 M-6.8,-6.4 C-5.6,-4.6 -4.8,-2.6 -4.6,-0.6", front: "M-11.4,-4 C-10,-2.4 -9.2,-0.6 -9,1.6 M11.4,-4 C10,-2.4 9.2,-0.6 9,1.6", back: "M-9.6,-1.4 C-8.6,0.6 -8.2,2.6 -8.2,4.6 M9.6,-1.4 C8.6,0.6 8.2,2.6 8.2,4.6 M-3.6,3.6 L-3.4,6.4 M3.6,3.6 L3.4,6.4" },
    };

    // ---- facewear
    // facewear hooks (generic, used here first): `strokeW` (outline width, 0 = none), `init(path, entry, F)` once after the
    // path is made, `frame(path, entry, F, view, ex, gz)` every frame after the eyes (ex = the expression, gz = the gaze)
    const BROW_L = "M-6.6,-3.2 C-7,-4.6 -6.2,-5.8 -4.8,-6 L-4.4,-6.8 L-3.4,-6.1 L-2.6,-6.9 L-2,-5.9 C-0.8,-5.6 -0.3,-4.6 -0.6,-3.6 C-1.8,-4.1 -3.2,-4.2 -4.4,-3.9 C-5.2,-3.7 -6,-3.5 -6.6,-3.2 Z";
    FACEWEAR.brows = {
      side: mapD(BROW_L, (x, y) => [x + 9.8, y]) + " " + mapD(BROW_L, (x, y) => [(x + 3.6) * 0.78 + 1.1, y + 0.1]),
      front: BROW_L + " " + mapD(BROW_L, (x, y) => [-x, y]),
      back: "",
      fill: "#f2f0ea", strokeW: 0.7,
      // the brows ride with the eyes: up for wide / surprised, down for a squint, a little with the gaze
      frame: (p, w, F, view, ex, gz) => {
        const e = ex.eyes || "dot", dy = { wide: -1.3, blank: -0.8, happy: -0.5, squint: 0.65, tired: 0.4, closed: 0.3 }[e] || 0;
        p.setAttribute("transform", `translate(${n2(gz[0] * 0.5)},${n2(dy + gz[1] * 0.3)})`);
      },
    };
    // earring: side view one hoop hanging from the lobe just behind the jaw line (behind a beard's sideburn), front / back two
    FACEWEAR.earring = { side: ring(-6.3, 5.6, 1.75, 1.05), front: ring(-9.5, 5.4, 1.65, 1) + " " + ring(9.5, 5.4, 1.65, 1), back: ring(-9.5, 5.4, 1.65, 1) + " " + ring(9.5, 5.4, 1.65, 1), fill: "#d4a017", strokeW: 0.5 };
    {
      const dots = (pts) => pts.map(([x, y, r]) => ell(x, y, r || 0.42, r || 0.42)).join(" ");
      FACEWEAR.freckles = {
        side: dots([[4.4, 2.5], [5.6, 3.3, 0.36], [6.8, 2.4], [7.8, 3.3, 0.36], [8.8, 2.4, 0.34], [5.9, 1.8, 0.32]]),
        front: dots([[-6.4, 2.2], [-5.2, 3, 0.36], [-4, 2.2], [-5.6, 1.4, 0.32], [6.4, 2.2], [5.2, 3, 0.36], [4, 2.2], [5.6, 1.4, 0.32], [-0.9, 1.2, 0.3], [0.9, 1.2, 0.3]]),
        back: "", fill: "#b8794a", strokeW: 0,
      };
    }

    // ---- headwear: the bellhop's pillbox — a short drum whose base is a chord of the head circle (both corners on the skull,
    // so it sits ON the head at any tilt), tipped forward in side view and to one side in front / back view
    {
      const W = 6, Hc = 5.4, CR = `M-${W},0 C-${W},0.6 ${W},0.6 ${W},0 L5.75,-4.7 C5.6,-${Hc + 0.2} -5.6,-${Hc + 0.2} -5.75,-4.7 Z`;
      const BAND = `M-${W},0 C-${W},0.6 ${W},0.6 ${W},0 L5.92,-1.6 C5,-1.05 -5,-1.05 -5.92,-1.6 Z`;
      const HI = "M-4.2,-3.6 C-3.4,-4.2 -1.6,-4.4 -0.2,-4.4";
      const put = (tilt) => { const a = tilt * D2R, c = [8 * Math.sin(a), -8 * Math.cos(a)]; return (d) => mapD(d, (x, y) => add(c, rotP([x, y], [0, 0], a))); };
      const S = put(11), Fr = put(-12), B = put(12);
      HEADWEAR.bellhop_cap = {
        side: S(CR), front: Fr(CR), back: B(CR), fill: "#d4a52a",
        band: { side: S(BAND), front: Fr(BAND), back: B(BAND) }, bandFill: "#8a6a12", bandW: 1,
        peakHi: { side: S(HI), front: Fr(HI), back: B(HI) }, hiColor: "#f7e39a", hiW: 0.7,
        // the thin elastic chin strap: from the cap's sides down the cheek(s) and round under the chin
        lines: { side: "M-0.4,-8 C-1.6,-3.4 -0.2,4.2 5.4,8.8", front: "M-7.4,-6 C-9.8,-1 -8.4,7.2 0,10.1 C8.4,7.2 9.6,-0.6 8.6,-3.6 C7.8,-5.6 6.2,-7.4 4.6,-8.6", back: "M-9.8,-1 C-10.2,1.4 -10,3.4 -9.4,4.8 M9.6,-3.2 C10.2,0 10,2.6 9.4,4.8" },
        lineColor: "#5a4410", lineW: 0.6, lineOpacity: 0.9,
      };
    }

    // ---- body
    Object.assign(BODY, {
      // red-handled garden secateurs on a thin cord round the neck, hanging blade-down on the chest (hidden in back view)
      secateurs_cord: {
        make: (F, a, g) => {
          const s = el("g", {}, g), c = a.color || "#c62828";
          el("circle", { cx: 0, cy: 0, r: 0.75, fill: "none", stroke: a.cord || "#2b2b2b", "stroke-width": 0.5 }, s);
          el("path", { d: "M-0.5,0.8 C-2.4,2.2 -2.6,4.6 -1.4,6.6 L0,6.8 C-1,4.8 -0.8,2.6 0.4,1.2 Z", fill: c, stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, s);
          el("path", { d: "M0.5,0.8 C2.2,2.2 2.4,4.6 1.4,6.6 L0,6.8 C1,4.8 0.9,2.6 -0.2,1.2 Z", fill: shadeOf(c, 0.82), stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, s);
          el("path", { d: "M-1,6.6 C-1.5,8.2 -0.9,9.7 0.4,10.8 C1.3,9.5 1.5,8 1.1,6.6 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, s);
          el("path", { d: "M0.1,7.4 L0.4,10.2", stroke: "#8e959b", "stroke-width": 0.3, "stroke-linecap": "round" }, s);
          el("circle", { cx: 0, cy: 6.7, r: 0.5, fill: "#e2e6e8", stroke: INK, "stroke-width": 0.3 }, s);
          return { cord: el("path", { fill: "none", stroke: a.cord || "#2b2b2b", "stroke-width": 0.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), s };
        },
        draw: (o, J) => {
          const n = J.neck, u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          if (J.view === "back") { o.cord.setAttribute("d", `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.s.setAttribute("opacity", 0); return; }
          const tip = add(lerpP(J.sh, J.hip, 0.2), mul(perp, side ? 2.8 : -0.6));
          o.cord.setAttribute("d", side ? `M${P(add(n, mul(perp, -1.6)))} L${P(tip)}` : `M${P(add(n, [-3.8, 0.6]))} L${P(tip)} L${P(add(n, [3.8, 0.6]))}`);
          o.s.setAttribute("opacity", 1);
          o.s.setAttribute("transform", `translate(${P(tip)}) rotate(${n2(Math.atan2(u[0], -u[1]) / D2R)}) scale(0.95)`);
        },
        over: true,
      },
      // a hoodie's hood bunched at the back of the neck: side view a soft lump behind the neck, front view two folds peeking
      // either side of the neck, back view the hood lying on the upper back (its opening a dark fold)
      hood_down: {
        make: (F, a, g) => { const c = a.color || "#f2f0ea"; return { h: el("path", { fill: c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), f: el("path", { fill: "none", stroke: shadeOf(c, 0.72), "stroke-width": 0.9, "stroke-linecap": "round" }, g) }; },
        draw: (o, J) => {
          const u = J.up, perp = [-u[1], u[0]], T = (x, y) => P(add(add(J.neck, mul(perp, x)), mul(u, -y)));
          if (J.view === "side") {
            o.h.setAttribute("d", `M${T(0.6, 0.4)} C${T(-1.6, -2.4)} ${T(-6.8, -2)} ${T(-8.6, 2.2)} C${T(-9.8, 6.2)} ${T(-7.6, 9.8)} ${T(-3.4, 9.6)} C${T(-1.6, 7.4)} ${T(-0.6, 4.4)} ${T(0.6, 0.4)} Z`);
            o.f.setAttribute("d", `M${T(-6.6, 1.6)} C${T(-7, 4.8)} ${T(-5.2, 7.4)} ${T(-3, 8)}`);
          } else if (J.view === "front") {
            o.h.setAttribute("d", `M${T(-2.2, 1)} C${T(-4.6, -1.8)} ${T(-8.8, -1)} ${T(-9.2, 2.4)} C${T(-7.8, 3.8)} ${T(-5, 3.4)} ${T(-2.4, 2.8)} Z M${T(2.2, 1)} C${T(4.6, -1.8)} ${T(8.8, -1)} ${T(9.2, 2.4)} C${T(7.8, 3.8)} ${T(5, 3.4)} ${T(2.4, 2.8)} Z`);
            o.f.setAttribute("d", `M${T(-4, 0.4)} C${T(-5.6, 0.6)} ${T(-7, 1.2)} ${T(-7.8, 2.2)} M${T(4, 0.4)} C${T(5.6, 0.6)} ${T(7, 1.2)} ${T(7.8, 2.2)}`);
          } else {
            o.h.setAttribute("d", `M${T(-6.6, -0.8)} C${T(-8, 4)} ${T(-6.6, 11.2)} ${T(0, 13.2)} C${T(6.6, 11.2)} ${T(8, 4)} ${T(6.6, -0.8)} C${T(3, 0.6)} ${T(-3, 0.6)} ${T(-6.6, -0.8)} Z`);
            o.f.setAttribute("d", `M${T(-4.4, 1.4)} C${T(-4.6, 6)} ${T(-2.4, 9.4)} ${T(0, 10)} C${T(2.4, 9.4)} ${T(4.6, 6)} ${T(4.4, 1.4)}`);
          }
        },
      },
    });

    // ---- props
    // fountain pen: slim silver body across the fist (+x), dark nib forward, a darker band and the cap clip. `glint: true` =
    // a sun flash on the barrel whenever the pen's on-screen angle sweeps through the sun angle `sun` (deg in the figure's
    // frame, default −40 = nib up and forward; turn it with a `propTo` step or let the arm swing it) — so it flashes every time
    // it turns; `glint: [t, …]` = a 0.45 s flash at those shot times. A big flash for a wide shot: the stage `glint` object
    // with `follow: "<actor>"` (H2-E019: it now rides an actor's hand).
    PROPS.fountain_pen = (g, o) => {
      el("path", { d: "M-4.4,-1 L5.4,-1 L6.7,-0.62 L6.7,0.62 L5.4,1 L-4.4,1 C-5.1,1 -5.1,-1 -4.4,-1 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("path", { d: "M0.7,-1 L1.5,-1 L1.5,1 L0.7,1 Z", fill: "#7d858c" }, g);
      el("path", { d: "M-3.8,-1.05 L-3.8,-1.8 L0.1,-1.8 L0.1,-1.2", fill: "none", stroke: "#8e959b", "stroke-width": 0.45, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-3.9,-0.42 L5.2,-0.42", stroke: "#ffffff", "stroke-width": 0.35, "stroke-linecap": "round", opacity: 0.85 }, g);
      el("path", { d: "M6.6,-0.6 L9.8,0 L6.6,0.6 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.4, "stroke-linejoin": "round" }, g);
      el("path", { d: "M7.2,0 L9.4,0", stroke: "#c9cfd4", "stroke-width": 0.2 }, g);
      const G = el("g", { opacity: 0 }, g);
      el("circle", { r: 4.2, fill: "#fffbe6", opacity: 0.45 }, G); el("circle", { r: 1.6, fill: "#ffffff", opacity: 0.8 }, G);
      el("path", { d: "M-6.4,0 L6.4,0 M0,-6.4 L0,6.4 M-2.3,-2.3 L2.3,2.3 M-2.3,2.3 L2.3,-2.3", stroke: "#ffffff", "stroke-width": 0.7, "stroke-linecap": "round" }, G);
      g.__place = (J, st) => {
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {}, gl = cur.glint;
        let k = 0;
        if (Array.isArray(gl)) { const t = (st && st.t) || 0; for (const t0 of gl) { const u = (t - t0) / 0.45; if (u >= 0 && u <= 1) k = Math.max(k, Math.sin(u * Math.PI)); } }
        else if (gl) {
          const i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], a = (cur.upright ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (cur.rot || 0);
          const d = ((((a - (cur.sun ?? -40)) % 360) + 540) % 360) - 180, v = Math.max(0, 1 - Math.abs(d) / 14); k = v * v * (3 - 2 * v);
        }
        G.setAttribute("opacity", n2(k)); G.setAttribute("transform", `translate(1.6,-0.4) scale(${n2(0.45 + 0.75 * k)})`);
        return false; // placed by the hand as usual
      };
    };
    // a clear glass award block (Developer of the Year) gripped by one end and swung like a club: pale blue-white glass, a bevel,
    // glassy highlights, a plain frosted plate inside (no letters). cracked: true = a crack straight through it.
    PROPS.award_block = (g, o) => {
      el("path", { d: "M-2.4,-3.5 L13.8,-3.5 L13.8,3.5 L-2.4,3.5 Z", fill: "#dcecf6", "fill-opacity": 0.85, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1,-2.1 L12.4,-2.1 L12.4,2.1 L-1,2.1 Z", fill: "none", stroke: "#9cc0d8", "stroke-width": 0.5 }, g);
      el("rect", { x: 6.2, y: -1.3, width: 5, height: 2.6, fill: "#b9d5e8", opacity: 0.8 }, g);
      el("path", { d: "M1.4,-2.8 L4.6,2.8 M5.2,-2.8 L6.8,-0.2 M12.6,-3 L13.2,-1.8", stroke: "#ffffff", "stroke-width": 0.75, "stroke-linecap": "round", opacity: 0.95 }, g);
      if (o && o.cracked) el("path", { d: "M8.4,-3.5 L7.3,-1.6 L8.9,-0.5 L7.4,0.9 L8.7,2.1 L7.9,3.5 M7.3,-1.6 L5.4,-2.5 M8.9,-0.5 L10.8,-1.5 M7.4,0.9 L5.6,1.8 M8.7,2.1 L10.4,2.9", fill: "none", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    };
    // a celebration cake on a silver board, seen a little from above (origin = the board's front centre; upright — set on a
    // table as a stage `prop` object, scale ≈ the figures' s). White icing, piped border, a plain square logo plate on top (NO
    // letters). slices: n = cut into n pieces (n ≥ 8: two rows), left: k = pieces still there (default n − n/3: some taken;
    // taken ones go from the right end, front row first — the board shows, the cut faces are sponge + cream).
    PROPS.cake = (g, o) => {
      const n = Math.max(1, Math.round((o && o.slices) || 1)), rows = n >= 8 ? 2 : 1, cols = Math.ceil(n / rows);
      const left = Math.max(0, Math.min(n, (o && o.left) ?? (n > 1 ? n - Math.max(1, Math.round(n / 3)) : n)));
      const Wd = 22, Hh = 6, DX = 2.6, DY = 3.6, ICE = "#fbf8f1", SIDE = "#ebe5d8", SPONGE = "#e6be74", CREAM = "#fbf1dc";
      const pt = (u, v, up) => [-Wd / 2 + Wd * u + DX * v, -DY * v - (up ? Hh : 0)];
      const poly = (pts) => "M" + pts.map(P).join(" L") + " Z";
      el("path", { d: poly([[-12.8, 1], [12.8, 1], [12.8 + DX * 1.3, 1 - DY * 1.3], [-12.8 + DX * 1.3, 1 - DY * 1.3]]), fill: "#cfd5da", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-12.8,1 L12.8,1 L12.8,1.8 L-12.8,1.8 Z", fill: "#aab2b8", stroke: INK, "stroke-width": 0.5 }, g);
      const have = new Set();
      const order = []; for (let c = cols - 1; c >= 0; c--) for (let r = 0; r < rows; r++) order.push([c, r]); // taken first: right end, front row first
      order.slice(n - left).forEach(([c, r]) => { if (c * rows + r < n) have.add(c + ":" + r); });
      const cut = (d, front) => { el("path", { d, fill: SPONGE, stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g); el("path", { d: front, fill: "none", stroke: CREAM, "stroke-width": 0.8 }, g); };
      for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) { // back row first, left → right (painter's order)
        if (!have.has(c + ":" + r)) continue;
        const u0 = c / cols, u1 = (c + 1) / cols, v0 = r / rows, v1 = (r + 1) / rows;
        // front face (icing on the cake's front, a cut face behind a taken piece)
        const fr = poly([pt(u0, v0), pt(u1, v0), pt(u1, v0, 1), pt(u0, v0, 1)]), mid = (u, v) => [pt(u, v)[0], pt(u, v)[1] - Hh * 0.5];
        if (r === 0) el("path", { d: fr, fill: ICE, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
        else cut(fr, `M${P(mid(u0, v0))} L${P(mid(u1, v0))}`);
        // right face (icing at the cake's right end, else a cut face — painted over by the next piece when it is there)
        const rf = poly([pt(u1, v0), pt(u1, v1), pt(u1, v1, 1), pt(u1, v0, 1)]);
        if (c === cols - 1) el("path", { d: rf, fill: SIDE, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
        else cut(rf, `M${P(mid(u1, v0))} L${P(mid(u1, v1))}`);
        el("path", { d: poly([pt(u0, v0, 1), pt(u1, v0, 1), pt(u1, v1, 1), pt(u0, v1, 1)]), fill: "#ffffff", stroke: INK, "stroke-width": n > 1 ? 0.45 : 0.6, "stroke-linejoin": "round" }, g);
        if (r === 0) { let d = ""; for (let x = pt(u0, 0)[0] + 0.9; x < pt(u1, 0)[0] - 0.4; x += 1.8) d += ell(x, -0.5, 0.62, 0.55) + ell(x, -Hh - 0.1, 0.55, 0.45); el("path", { d, fill: "#f3ead8", stroke: INK, "stroke-width": 0.25 }, g); }
      }
      if (left === n) { // the logo plate: a plain square, no letters
        const q = (u, v) => pt(u, v, 1);
        el("path", { d: poly([q(0.4, 0.22), q(0.6, 0.22), q(0.6, 0.78), q(0.4, 0.78)]), fill: "#d6e3ee", stroke: "#5b7f9e", "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
        el("path", { d: poly([q(0.43, 0.32), q(0.57, 0.32), q(0.57, 0.68), q(0.43, 0.68)]), fill: "none", stroke: "#8fb0c9", "stroke-width": 0.35 }, g);
      }
    };
    // pitchfork: carried upright like the crook / oar (foot on the floor): wooden pole, steel socket, three steel tines
    PROPS.pitchfork = (g) => {
      pole(g, "M0,45 L0,-31", "#9a6a3a", 3.1, 1.7);
      el("path", { d: "M-1.3,-30.6 L1.3,-30.6 L1.1,-34 L-1.1,-34 Z", fill: "#8e959b", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      pole(g, "M-6.2,-52 L-6.2,-39.4 C-6.2,-36 -3.6,-34 0,-34 C3.6,-34 6.2,-36 6.2,-39.4 L6.2,-52 M0,-34 L0,-53", "#b8bfc5", 3, 1.6);
    };
    // navy sports holdall (no print): hangs below the hand by its two handles; open: true = burst open — the mouth gaping
    // dark, gold watches spilling out of it (pair it with the stage `spill` object); back: true = carried on the back by its
    // straps (side view behind the back, back view over it lying across, front view only the straps; the hands stay free)
    PROPS.sports_bag = (g, o) => {
      const c = (o && o.color) || "#23345c", dk = shadeOf(c, 0.7), lt = shadeOf(c, 1.45);
      const bag = (gg, x0, y0, sx, sy, rot) => {
        const G = el("g", { transform: `translate(${x0},${y0}) rotate(${rot || 0}) scale(${sx || 1},${sy || 1})` }, gg);
        el("path", { d: "M-14.4,8 C-14.8,5.2 -12.2,4.6 -9,4.6 L9,4.6 C12.2,4.6 14.8,5.2 14.4,8 L14.8,16 C14.8,19 12.2,19.6 9,19.6 L-9,19.6 C-12.2,19.6 -14.8,19 -14.8,16 Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, G);
        el("path", { d: "M-12,5.4 C-14.6,8.6 -14.6,15.4 -12,18.8 M12,5.4 C14.6,8.6 14.6,15.4 12,18.8", fill: "none", stroke: dk, "stroke-width": 1.2 }, G);
        el("path", { d: "M-9.6,7.6 L9.6,7.6 M-14.6,13 L14.6,13", fill: "none", stroke: lt, "stroke-width": 0.6, opacity: 0.7 }, G);
        if (o && o.open) {
          el("path", { d: "M-9.4,6.6 C-4.4,2.4 4.4,2.4 9.4,6.6 C4.4,10.4 -4.4,10.4 -9.4,6.6 Z", fill: "#0f1626", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, G);
          for (const [x, y] of [[-4.6, 5.8], [-1, 4.8], [2.8, 5.6], [6, 6.6]]) { el("path", { d: `M${x - 1.6},${y + 0.6} L${x + 1.6},${y - 0.4}`, stroke: "#b8902a", "stroke-width": 0.9, "stroke-linecap": "round" }, G); el("circle", { cx: x, cy: y, r: 1.15, fill: "#e0b13a", stroke: INK, "stroke-width": 0.4 }, G); el("circle", { cx: x, cy: y, r: 0.55, fill: "#f6f0d8" }, G); }
        }
        return G;
      };
      if (!(o && o.back)) { pole(g, "M-5.4,5 C-5,3 -4,1.4 -1.8,0.6 M5.4,5 C5,3 4,1.4 1.8,0.6", c, 2.2, 1.1); bag(g, 0, 0); return; }
      const sideG = el("g", {}, g), backG = el("g", {}, g), frontG = el("g", {}, g);
      // drawn in the torso frame: origin = the shoulder point, y down the spine, x forward
      el("path", { d: "M1.6,-0.4 C-2,-1.6 -6,0 -8,4 M1.6,-0.4 C1,6 -2,12 -6,16", fill: "none", stroke: dk, "stroke-width": 1.4, "stroke-linecap": "round" }, sideG);
      bag(sideG, 1.4, 13.4, 0.82, 0.82, 90);
      el("path", { d: "M-4,0 L-4.4,10 M4,0 L4.4,10", fill: "none", stroke: dk, "stroke-width": 1.5, "stroke-linecap": "round" }, frontG);
      bag(backG, 0, -0.6, 0.8, 0.85);
      el("path", { d: "M-4,0 L-4.4,4.6 M4,0 L4.4,4.6", fill: "none", stroke: dk, "stroke-width": 1.5, "stroke-linecap": "round" }, backG);
      g.__place = (J, st) => {
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {};
        sideG.setAttribute("opacity", J.view === "side" ? 1 : 0); frontG.setAttribute("opacity", J.view === "front" ? 1 : 0); backG.setAttribute("opacity", J.view === "back" ? 1 : 0);
        g.setAttribute("transform", `translate(${P(J.sh)}) rotate(${n2(Math.atan2(J.up[0], -J.up[1]) / D2R)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
    ["cake", "pitchfork", "sports_bag"].forEach((k) => PROP_UPRIGHT.add(k));

    // ---- species
    // rat: a small dark quadruped (≈ 16 units nose to rump: a figure is 6–7 rats long), pointed snout, round pink-grey ear,
    // bead eye, whiskers, a long thin tail trailing in an S along the ground. Every quadruped pose / gait (graze = sniffing the
    // floor; run = the fast scurry). Animal crowds: `kind: "animal", who: "<cast id of a rat>"` (cast entry { kind: "animal",
    // species: "rat" }); give a scurrying pack a short go.dur — they cross a room in ≈ 1 s.
    SPECIES.rat = { legU: 2.6, legL: 2.8, bl: 11, bh: 5.8, lw: 1.2, body: "#3b3638", head: "#3b3638", neckLen: 2.4, neckW: 4.6, stride: 9, waist: -0.4, lieStretch: true, rat: true,
      head2: (F, h, col, eye) => {
        F.ears.push(el("path", { d: "M-1.8,-1.6 C-3.4,-3.8 -1.4,-5.4 0.2,-3.8 C0.6,-3 0.2,-2 -0.6,-1.4 Z", fill: "#8f7577", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, h));
        el("path", { d: "M-2.6,-1.6 C-1.2,-2.8 1.2,-2.6 2.8,-1.4 L5.6,0.2 C6.1,0.6 5.9,1.3 5.2,1.4 L1.8,1.9 C-0.4,2.3 -2.4,1.9 -2.9,0.5 C-3.1,-0.4 -3,-1.1 -2.6,-1.6 Z", fill: col, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, h);
        el("circle", { cx: 5.5, cy: 0.75, r: 0.55, fill: "#d98a92", stroke: INK, "stroke-width": 0.25 }, h);
        el("path", { d: "M4.6,0.8 L7.2,-0.2 M4.6,1 L7.4,1.2 M4.4,1.2 L6.8,2.4", fill: "none", stroke: "#c9c4bc", "stroke-width": 0.22, "stroke-linecap": "round" }, h);
        F.eye = eye(); F.eye.e.setAttribute("transform", "translate(1.8,-0.5) scale(0.5)");
      },
      // the tail: from the rump, dipping to the ground and trailing behind in a slow S (swishes with the time)
      tail2: (F, tb, tsw, t, gy) => {
        const L = 15, dn = Math.max(0, gy - tb[1] - 0.6), w = 1.6 * Math.sin(t * 3.1 + hash(F.id) % 7) + tsw * 3;
        const a = add(tb, [-3.4, dn * 0.7]), b = add(tb, [-L * 0.62, dn + w * 0.4]), e = add(tb, [-L, dn - 0.4 - w]);
        F.tail.setAttribute("d", `M${P(tb)} C${P(a)} ${P(add(a, [-2.2, 1]))} ${P(lerpP(a, b, 0.5))} S${P(add(b, [1.6, 1.2]))} ${P(e)}`); F.tailTip.setAttribute("d", "");
      } };
    // rook: a black crow like the pigeon but bigger and heavier: a long thick grey-black beak with the rook's pale bare face at
    // its base, a dark eye with a grey ring. Bird poses / cycles (stand peck perch flap call fly); a flock bursting off the
    // trees = a bird crowd with phases (perch → move with go.gait "fly", go.to high above, a short stagger).
    SPECIES.rook = { bird: true, legU: 3, legL: 4.4, bl: 15.5, bh: 9, lw: 1.2, body: "#1c1c21", headFill: "#1c1c21", train: "#131317", wing: "#26262d", wingFar: "#131317", neckLen: 4.6, neckW: 4.6, trainLen: 11, trainW: 0.62, stride: 7.5, crest: false, spots: false, facePatch: false,
      beak2: (F, h) => {
        F.beakLo.setAttribute("d", "M2.4,0.7 L7.6,1.3 L2.4,2.1 Z"); F.beakLo.setAttribute("fill", "#3a3a40");
        F.beakUp.setAttribute("d", "M2.3,-1.5 C4.6,-1.5 7,-0.4 8.4,0.7 L2.5,1.1 Z"); F.beakUp.setAttribute("fill", "#4a4a52");
        el("path", { d: "M1.7,-1.6 C3,-1.9 3.6,-0.6 3.4,0.6 C3.2,1.8 2.4,2.3 1.7,2 Z", fill: "#bdb8ad", stroke: INK, "stroke-width": 0.35 }, h);
        el("circle", { cx: 1, cy: -0.55, r: 1, fill: "#5a5a62" }, h); h.appendChild(F.eye.p); // a grey ring round the dark eye
      } };
  }

  // ---------------------------------------------------------------- MARTIAL ARTS (2026-10-31)
  // Key poses read off CMU motion capture (pipeline/h2/mocap_pose.py: karate 135_04/07/09/11, boxing 144_20 + 14_01, knee
  // 86_06) and tidied for a clear profile. Facing right; limb 0 = the LEAD side (front foot, front hand), limb 1 = the REAR
  // (power) side. A blow = `strike` with `wind` = the *_load pose and `pose` = the blow (stage.js); `hit.pose` = the
  // victim's reaction (hit_head / hit_gut). Guard / shuffle are the rest between blows.
  const HIKITE = { a: -38, e: 104 }; // the karate pull-back hand: fist at the hip
  const GUARD_ARMS = [{ a: 42, e: 104 }, { a: 28, e: 142 }]; // lead fist out at chin height, rear fist by the jaw
  const STANCE = [{ a: 32, k: 34 }, { a: -28, k: 4 }]; // boxer's stance: front knee soft, rear leg long
  const FRONT_STANCE = [{ a: 44, k: 48 }, { a: -36, k: 0 }]; // karate zenkutsu: deep front knee, rear leg locked
  Object.assign(POSE, {
    guard: () => ({ lean: 8, bob: 4, ht: 6, legs: STANCE, arms: GUARD_ARMS }),
    jab: () => ({ lean: 12, bob: 4, ht: 4, legs: [{ a: 34, k: 32 }, { a: -30, k: 2 }], arms: [{ a: 94, e: 4 }, { a: 28, e: 142 }] }), // fist at head height (reach-check 2026-10-31)
    cross: () => ({ lean: 18, bob: 5, ht: 4, legs: [{ a: 38, k: 30 }, { a: -30, k: 0 }], arms: [{ a: 34, e: 120 }, { a: 97, e: 4 }] }), // fist at head height (reach-check 2026-10-31)
    hook: () => ({ lean: 20, bob: 6, ht: 6, legs: [{ a: 40, k: 46 }, { a: -16, k: 40 }], arms: [{ a: -12, e: 126 }, { a: 94, e: 40 }] }),
    uppercut_load: () => ({ lean: 30, bob: 13, ht: 10, legs: [{ a: 52, k: 74 }, { a: -8, k: 44 }], arms: [{ a: 36, e: 118 }, { a: -6, e: 84 }] }),
    uppercut: () => ({ lean: 2, bob: 3, ht: -6, legs: [{ a: 30, k: 26 }, { a: -24, k: 2 }], arms: [{ a: 34, e: 120 }, { a: 52, e: 118 }] }),
    // oi-zuki: the step-through lunge punch, deep front stance, the other fist pulled to the hip
    lunge_punch: () => ({ lean: 4, bob: 9, ht: 2, legs: FRONT_STANCE, arms: [HIKITE, { a: 88, e: 2 }] }),
    elbow_strike: () => ({ lean: 20, bob: 5, ht: 4, legs: [{ a: 38, k: 30 }, { a: -30, k: 0 }], arms: [{ a: 20, e: 120 }, { a: 102, e: 168 }] }),
    palm_strike: () => ({ lean: 14, bob: 6, ht: 0, legs: [{ a: 38, k: 36 }, { a: -32, k: 0 }], arms: [{ a: 30, e: 110 }, { a: 72, e: 38 }] }),
    // kicks: *_load = the chamber (knee up, foot tucked) held a beat, then the snap
    front_kick_load: () => ({ lean: 6, bob: 2, ht: 4, legs: [{ a: 10, k: 16 }, { a: 104, k: 122 }], arms: GUARD_ARMS }),
    front_kick: () => ({ lean: -8, bob: 2, ht: 6, legs: [{ a: 6, k: 12 }, { a: 98, k: 6 }], arms: [{ a: 46, e: 96 }, { a: 22, e: 134 }] }),
    roundhouse_load: () => ({ lean: -4, bob: 2, ht: 4, legs: [{ a: 8, k: 12 }, { a: 92, k: 124 }], arms: [{ a: 60, e: 60 }, { a: 24, e: 136 }] }),
    roundhouse: () => ({ lean: -26, bob: 0, ht: 14, legs: [{ a: 4, k: 4 }, { a: 128, k: 2 }], arms: [{ a: 50, e: 70 }, { a: -12, e: 92 }] }), // the foot at head height (owner 2026-10-31: it struck the neck)
    side_kick_load: () => ({ lean: -20, bob: 2, ht: 12, legs: [{ a: 96, k: 126 }, { a: 10, k: 16 }], arms: [{ a: 62, e: 58 }, { a: 0, e: 112 }] }),
    side_kick: () => ({ lean: -40, bob: 0, ht: 22, legs: [{ a: 100, k: 0 }, { a: 6, k: 4 }], arms: [{ a: 72, e: 30 }, { a: 30, e: 100 }] }),
    // back kick: the target is BEHIND (face away from it): knee tucked, then the heel driven straight back, body tipped forward
    back_kick_load: () => ({ lean: 24, bob: 4, ht: 8, legs: [{ a: 8, k: 14 }, { a: 70, k: 130 }], arms: [{ a: 50, e: 90 }, { a: 30, e: 130 }] }),
    back_kick: () => ({ lean: 44, bob: 6, ht: -18, legs: [{ a: 12, k: 18 }, { a: -98, k: -4 }], arms: [{ a: 60, e: 70 }, { a: 20, e: 120 }] }),
    // knee: both hands clinch the head and pull it down onto the rising knee (use grip: { actor, at: "head", hand: "both" })
    knee_strike: () => ({ lean: -8, bob: 2, ht: 10, legs: [{ a: 2, k: 4 }, { a: 102, k: 138 }], arms: [{ a: 80, e: 22 }, { a: 76, e: 28 }] }),
    // low sweep: dropped on the rear leg, the lead leg scything along the floor (target falls "back")
    sweep_kick: () => ({ lean: 30, bob: 24, ht: 10, legs: [{ ik: [40, -1], bend: "up" }, { ik: [-4, 0], bend: "fwd" }], arms: [{ ik: [10, -2], elbow: "back" }, { a: 40, e: 90 }] }),
    // blocks (lead arm): age-uke rising block over the brow, soto-uke forearm across the chest, gedan-barai sweep over the knee
    block_high: () => ({ lean: 2, bob: 8, ht: -4, legs: FRONT_STANCE, arms: [{ a: 150, e: 78 }, HIKITE] }),
    block_mid: () => ({ lean: 6, bob: 8, ht: 2, legs: FRONT_STANCE, arms: [{ a: 58, e: 118 }, HIKITE] }),
    block_low: () => ({ lean: 8, bob: 9, ht: 8, legs: FRONT_STANCE, arms: [{ a: 30, e: 4 }, HIKITE] }),
    // a parry: the lead hand slaps an incoming arm aside, the rear fist cocked
    parry: () => ({ lean: 4, bob: 4, ht: 2, legs: STANCE, arms: [{ a: 70, e: 70 }, { a: 22, e: 138 }] }),
    // training / ceremony: horse stance seen front-on (fists at the hips), the fist-in-palm salute and the bow
    horse_stance: () => ({ view: "front", bob: 16, legs: [{ a: 42, k: 62 }, { a: 42, k: 62 }], arms: [{ a: 26, e: 118 }, { a: 26, e: 118 }] }),
    salute: () => ({ lean: 2, ht: 2, legs: [{ a: 2, k: 0 }, { a: -2, k: 0 }], arms: [{ ik: [11, -66], elbow: "down" }, { ik: [12, -64], elbow: "down" }] }),
    bow_salute: () => ({ lean: 38, ht: 20, legs: [{ a: 2, k: 0 }, { a: -2, k: 0 }], arms: [{ ik: [17, -60], elbow: "down" }, { ik: [18, -58], elbow: "down" }] }),
    // reactions for `hit.pose`: the head snapped back (arms flung), and the body folded over a blow to the middle
    hit_head: () => ({ lean: -22, bob: 4, ht: -24, legs: [{ a: 14, k: 20 }, { a: -16, k: 6 }], arms: [{ a: 60, e: 50 }, { a: 30, e: 70 }] }),
    hit_gut: () => ({ lean: 48, bob: 12, ht: 20, legs: [{ a: 30, k: 40 }, { a: -10, k: 30 }], arms: [{ a: 40, e: 60 }, { a: 30, e: 70 }] }),
  });
  // crowbar in the rear hand (prop { type: "pry_bar" }, hand 1; the bar runs on along the forearm, tip ≈ 33 units past the
  // fist): ready, the overhead chop and the flat swing (both land at head height), the low swing at the knees, the thrust
  Object.assign(POSE, {
    bar_ready: () => ({ lean: 8, bob: 4, ht: 6, legs: STANCE, arms: [{ a: 40, e: 100 }, { a: 30, e: 90 }] }),
    bar_chop_wind: () => ({ lean: -6, bob: 2, ht: -4, legs: [{ a: 26, k: 20 }, { a: -26, k: 6 }], arms: [{ a: 50, e: 80 }, { a: 168, e: 34 }] }),
    bar_chop: () => ({ lean: 24, bob: 8, ht: 10, legs: [{ a: 42, k: 44 }, { a: -34, k: 0 }], arms: [{ a: 30, e: 90 }, { a: 104, e: -6 }] }),
    bar_swing_wind: () => ({ lean: -10, bob: 4, ht: 0, legs: [{ a: 30, k: 30 }, { a: -24, k: 6 }], arms: [{ a: 60, e: 60 }, { a: -78, e: -30 }] }),
    bar_swing: () => ({ lean: 18, bob: 6, ht: 6, legs: [{ a: 40, k: 40 }, { a: -30, k: 2 }], arms: [{ a: 20, e: 60 }, { a: 98, e: 4 }] }),
    bar_low_wind: () => ({ lean: 4, bob: 4, ht: 4, legs: STANCE, arms: [{ a: 50, e: 80 }, { a: 150, e: 40 }] }),
    bar_low: () => ({ lean: 36, bob: 14, ht: 14, legs: [{ a: 50, k: 60 }, { a: -30, k: 6 }], arms: [{ a: 40, e: 60 }, { a: 60, e: -10 }] }),
    bar_thrust: () => ({ lean: 20, bob: 7, ht: 6, legs: FRONT_STANCE, arms: [{ a: 50, e: 60 }, { a: 82, e: -2 }] }),
  });
  // the boxer's shuffle: guard held, light steps (move with go: { gait: "walk", cycle: "shuffle" }); bounce = the same on the spot
  CYCLE.shuffle = (ph) => {
    const th = ph * 2 * Math.PI;
    return { lean: 8, bob: 4 + 1.6 * Math.abs(Math.sin(th)), ht: 6, legs: [{ a: 32 + 6 * Math.sin(th), k: 34 + 10 * Math.max(0, Math.sin(th)) }, { a: -28 + 6 * Math.sin(th), k: 4 + 12 * Math.max(0, -Math.sin(th)) }], arms: GUARD_ARMS };
  };
  CYCLE.bounce = (ph) => {
    const th = ph * 2 * Math.PI, b = Math.abs(Math.sin(th));
    return { lean: 8, bob: 5 - 2.2 * b, ht: 6, legs: [{ a: 32, k: 36 - 6 * b }, { a: -28, k: 6 - 3 * b }], arms: [{ a: 42 + 3 * Math.sin(th), e: 104 }, { a: 28, e: 142 - 4 * Math.sin(th) }] };
  };

  // ================================================================ H2-E023 (karate sensei, Okabe Dojo, 2026-10-31)
  // Body: gi (karate jacket: crossed lapels, wide sleeves to mid-forearm, hem at the upper thigh; `torn`), karate_belt (square
  // knot at the front + two tails, drawn over the garment and under the near sleeve; `edge` = worn tips), forearm_guards,
  // shin_guards (foam pads), splint (taped ruler on one hand, `hand` 0 default), tabard (cleaner's tabard, open sides), pill_tin
  // (small tin on a cord), wrist_tape (white tape wound round one wrist, `hand` 1 default). Props: staff (wooden bo, ≈ 1.8 m;
  // `broken` = the snapped hoe pole), wine_bottle (held by the neck), car_battery (two-handed), bike_lamp (red rear lamp, glows).
  // Hair: curly_bun (women's set v2 — Ines), soft_crop (women's set v2 — Agnes). EXPR kiai. Poses: sanchin_*, referee_*,
  // arm_lock, breakfall_1..3, lie_back_load / lie_back_kick, staff_*, hand_on_shoulder_walk; cycles sanchin, breakfall,
  // hand_on_shoulder_walk.
  {
    const strip = (a, b, w) => { const v = sub(b, a), l = Math.hypot(v[0], v[1]) || 1, nn = mul([-v[1] / l, v[0] / l], w / 2); return `M${P(add(a, nn))} L${P(add(b, nn))} L${P(sub(b, nn))} L${P(sub(a, nn))} Z`; };
    const GARMENTS = ["gi", "jacket"];
    Object.assign(BODY, {
      // karate gi jacket. a = { type: "gi", color? (#f3f1ea), torn?: true (near sleeve ripped off below the elbow, ragged hem) }
      gi: {
        make: (F, a, g) => {
          const fill = a.color || "#f3f1ea";
          const sl = () => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 8.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: fill, "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
          const back = sl();
          const torso = el("path", { fill, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g);
          const lap = el("path", { fill, stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g);
          const front = sl();
          const rag = el("path", { fill, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
          return { sleeves: [back, front], torso, lap, rag };
        },
        draw: (o, J, a) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back", torn = !!a.torn;
          const w1 = side ? 4.6 : 6.8, w2 = side ? 5.8 : 7.8;
          const top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, -7.5));
          const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
          const hem = torn ? ` L${P(add(add(bot, mul(perp, w2 * 0.45)), mul(u, 2.2)))} L${P(add(add(bot, mul(perp, w2 * 0.1)), mul(u, -0.6)))} L${P(add(add(bot, mul(perp, -w2 * 0.3)), mul(u, 2.8)))} L${P(add(add(bot, mul(perp, -w2 * 0.62)), mul(u, 0.4)))} L${P(add(bl, mul(u, 1.8)))}` : ` L${P(bl)}`;
          o.torso.setAttribute("d", `M${P(tl)} Q${P(add(top, mul(u, 1.4)))} ${P(tr)} L${P(br)}${hem} Z`);
          // lapels: the collar band crossing into a V (front), one diagonal over the chest (side), a band round the nape (back)
          const at = (k, s) => add(lerpP(top, bot, k), mul(perp, s * lerp(w1, w2, k)));
          if (back) o.lap.setAttribute("d", strip(add(top, mul(perp, -2.8)), add(top, mul(perp, 2.8)), 2));
          else if (side) o.lap.setAttribute("d", strip(add(add(J.neck, mul(u, -1.2)), mul(perp, 1.4)), at(0.55, 0.98), 2.5));
          else o.lap.setAttribute("d", `${strip(add(top, mul(perp, 3.2)), at(0.38, -0.2), 2.4)} ${strip(add(top, mul(perp, -3.2)), at(0.6, 0.86), 2.5)}`);
          [0, 1].forEach((i) => {
            const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75));
            const short = torn && i === 1, end = lerpP(J.elbow[i], J.hand[i], short ? 0.12 : 0.5);
            const d = `M${P(s0)} L${P(J.elbow[i])} L${P(end)}`;
            o.sleeves[i].ink.setAttribute("d", d); o.sleeves[i].col.setAttribute("d", d);
          });
          if (torn) { // the ripped sleeve end: a ragged flap hanging off it
            const e = J.elbow[1], E = lerpP(e, J.hand[1], 0.12), v = sub(E, e), l = Math.hypot(v[0], v[1]) || 1, dv = mul(v, 1 / l), nv = [-dv[1], dv[0]];
            const q = (x, y) => add(add(E, mul(dv, x)), mul(nv, y));
            o.rag.setAttribute("d", `M${P(q(-1, 3))} L${P(q(2.6, 2.2))} L${P(q(1.2, 0.8))} L${P(q(3.6, -0.4))} L${P(q(1, -1.4))} L${P(q(2.2, -2.8))} L${P(q(-1, -3))} Z`);
          } else o.rag.setAttribute("d", "");
        },
      },
      // karate belt round the waist: a = { type: "karate_belt", color? (#1b1b1d), edge?: "<colour>" (worn tips + edges) }.
      // Drawn over the gi / jacket / tunic torso but under the near sleeve (the arm passes in front of it).
      karate_belt: {
        make: (F, a, g) => {
          const c = a.color || "#1b1b1d";
          return { g, band: el("path", { fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), tails: el("path", { fill: c, stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g), tips: el("path", { fill: a.edge || "none", stroke: a.edge ? INK : "none", "stroke-width": 0.6, "stroke-linejoin": "round" }, g), knot: el("path", { fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), wear: el("path", { fill: "none", stroke: a.edge || "none", "stroke-width": 0.55, "stroke-linecap": "round", opacity: 0.9 }, g) };
        },
        draw: (o, J, a, st, F) => {
          if (!o.placed && F) { // tuck under the near sleeve of the garment it is tied over
            o.placed = true;
            const G = F.acc.find((x) => GARMENTS.includes(x.a.type) && x.o.sleeves);
            if (G) G.g.insertBefore(o.g, G.o.sleeves[1].ink);
          }
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
          const c = add(J.hip, mul(u, 3.6)), hw = side ? 6 : 8.1, hh = 1.55;
          o.band.setAttribute("d", quadAt(u, perp, c, hw, hh));
          const ex = (q, x, y) => add(add(q, mul(perp, x)), mul(u, y));
          if (o.wear) o.wear.setAttribute("d", a.edge ? `M${P(ex(c, -hw + 0.5, -hh + 0.3))} L${P(ex(c, -hw * 0.55, -hh + 0.3))} M${P(ex(c, hw * 0.35, hh - 0.3))} L${P(ex(c, hw - 0.5, hh - 0.3))}` : ""); // a little fraying, not a stripe
          if (back) { o.knot.setAttribute("d", ""); o.tails.setAttribute("d", ""); o.tips.setAttribute("d", ""); return; }
          const k = side ? ex(c, hw - 0.9, 0) : ex(c, 0.4, 0);
          const t1 = side ? [ex(k, 0.4, -1), ex(k, 2.8, -9.2)] : [ex(k, -0.9, -1), ex(k, -3.2, -9.4)];
          const t2 = side ? [ex(k, -0.6, -1), ex(k, 0.4, -8)] : [ex(k, 0.9, -1), ex(k, 3.4, -8.4)];
          o.tails.setAttribute("d", `${strip(t1[0], t1[1], 2.5)} ${strip(t2[0], t2[1], 2.5)}`);
          o.tips.setAttribute("d", a.edge ? `${strip(lerpP(t1[0], t1[1], 0.68), t1[1], 2.5)} ${strip(lerpP(t2[0], t2[1], 0.66), t2[1], 2.5)}` : "");
          o.knot.setAttribute("d", quadAt(u, perp, k, 1.45, 1.75));
        },
      },
      // foam sparring pads on both forearms: a = { type: "forearm_guards", color? }
      forearm_guards: {
        make: (F, a, g) => ({ p: [thick(g, a.color || "#232326", 5.4, 3.6), thick(g, a.color || "#232326", 5.4, 3.6)] }),
        draw: (o, J) => [0, 1].forEach((i) => setD(o.p[i], `M${P(lerpP(J.elbow[i], J.hand[i], 0.4))} L${P(lerpP(J.elbow[i], J.hand[i], 0.84))}`)),
        over: true,
      },
      // foam shin + instep pads on both legs: a = { type: "shin_guards", color? }
      shin_guards: {
        make: (F, a, g) => ({ p: [thick(g, a.color || "#232326", 5.6, 3.8), thick(g, a.color || "#232326", 5.6, 3.8)] }),
        draw: (o, J) => [0, 1].forEach((i) => setD(o.p[i], `M${P(lerpP(J.knee[i], J.foot[i], 0.14))} L${P(lerpP(J.knee[i], J.foot[i], 0.9))} L${P(lerpP(J.foot[i], J.toe[i], 0.62))}`)),
        over: true,
      },
      // a wooden ruler taped along the forearm into the hand: a = { type: "splint", hand?: 0 (default: the hand that does NOT hold props) }
      splint: {
        make: (F, a, g) => ({ r: el("path", { fill: "#e3c48c", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), t: el("path", { fill: "#f6f5f0", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g) }),
        draw: (o, J, a) => {
          const i = a.hand ?? 0, e = J.elbow[i], h = J.hand[i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1, d = mul(v, 1 / l);
          const A = lerpP(e, h, 0.28), B = add(h, mul(d, 3.4));
          o.r.setAttribute("d", strip(A, B, 2.3));
          o.t.setAttribute("d", [0.12, 0.5, 0.86].map((k) => { const c = lerpP(A, B, k); return strip(add(c, mul(d, -0.9)), add(c, mul(d, 0.9)), 3.7); }).join(" "));
        },
        over: true,
      },
      // cleaner's tabard: a front and a back panel joined over the shoulders, open at the sides: a = { type: "tabard", color? }
      tabard: {
        make: (F, a, g) => ({ p: el("path", { fill: a.color || "#b9a3d6", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g) }),
        draw: (o, J) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          const top = add(J.sh, mul(u, 1.4)), bot = add(J.hip, mul(u, -6));
          const q = (b, x, y) => add(add(b, mul(perp, x)), mul(u, y));
          if (side) { // front panel ahead of the body line, back panel behind it, the gap = the open side
            o.p.setAttribute("d", `M${P(q(top, 0.6, 0))} L${P(q(top, 4.4, -0.6))} L${P(q(bot, 5.4, 0))} L${P(q(bot, 0.9, 0))} Z M${P(q(top, -0.6, 0))} L${P(q(top, -4.4, -0.6))} L${P(q(bot, -5.2, 0))} L${P(q(bot, -0.9, 0))} Z M${P(q(top, -4.2, -0.3))} Q${P(q(top, 0, 1.6))} ${P(q(top, 4.2, -0.3))} L${P(q(top, 3.6, -1.6))} Q${P(q(top, 0, 0.2))} ${P(q(top, -3.6, -1.6))} Z`);
            return;
          }
          const w = 6.2, nk = J.view === "back" ? "" : ` L${P(q(top, -2.8, 0))} Q${P(q(top, 0, -4))} ${P(q(top, 2.8, 0))}`;
          o.p.setAttribute("d", `M${P(q(top, -w, 0))}${nk} L${P(q(top, w, 0))} L${P(q(bot, w + 0.6, 0))} L${P(q(bot, -w - 0.6, 0))} Z`);
        },
      },
      // a small round-cornered tin on a cord round the neck: a = { type: "pill_tin", color? (#c9cfd4), cord? }
      pill_tin: {
        make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: a.cord || "#3a3f44", "stroke-width": 0.8, "stroke-linecap": "round" }, g), tin: el("rect", { width: 3.8, height: 2.8, rx: 0.9, fill: a.color || "#c9cfd4", stroke: INK, "stroke-width": 0.8 }, g), lid: el("path", { fill: "none", stroke: "#8e959b", "stroke-width": 0.5 }, g) }),
        draw: (o, J) => {
          const n = J.neck, tip = add(J.sh, [J.view === "side" ? 2.6 : 0, 8.6]);
          if (J.view === "back") { o.cord.setAttribute("d", `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.tin.setAttribute("opacity", 0); o.lid.setAttribute("d", ""); return; }
          o.cord.setAttribute("d", `M${P(add(n, [-3.4, 0.6]))} L${P(tip)} L${P(add(n, [3.4, 0.6]))}`);
          o.tin.setAttribute("opacity", 1); o.tin.setAttribute("x", n2(tip[0] - 1.9)); o.tin.setAttribute("y", n2(tip[1] - 0.2));
          o.lid.setAttribute("d", `M${n2(tip[0] - 1.5)},${n2(tip[1] + 0.8)} L${n2(tip[0] + 1.5)},${n2(tip[1] + 0.8)}`);
        },
      },
      // white tape wound round one wrist (Kai's bite, hidden under it): a = { type: "wrist_tape", hand?: 1, color? }
      wrist_tape: {
        make: (F, a, g) => ({ t: el("path", { fill: a.color || "#fbfaf6", stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g), w: el("path", { fill: "none", stroke: "#9a9890", "stroke-width": 0.45, "stroke-linecap": "round" }, g) }),
        draw: (o, J, a) => {
          const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1, d = mul(v, 1 / l), nv = [-d[1], d[0]];
          const A = lerpP(e, h, 0.46), B = lerpP(e, h, 0.86);
          o.t.setAttribute("d", strip(A, B, 4.6));
          o.w.setAttribute("d", [0.3, 0.62].map((k) => { const c = lerpP(A, B, k); return `M${P(add(add(c, mul(nv, 2.2)), mul(d, -0.6)))} L${P(add(add(c, mul(nv, -2.2)), mul(d, 0.6)))}`; }).join(" "));
        },
        over: true,
      },
      // one jacket sleeve soaked dark (the bitten man at the gate; never red): list it after the jacket.
      // a = { type: "sleeve_stain", hand?: 1 (the near arm), color? (#4a2f2a) }
      sleeve_stain: {
        make: (F, a, g) => ({ s: thick(g, a.color || "#4a2f2a", 6.2, 4) }),
        draw: (o, J, a) => {
          const i = a.hand ?? 1, perp = [-J.up[1], J.up[0]], s0 = J.view === "side" ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * 4.8));
          setD(o.s, `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.78))}`);
        },
      },
    });

    // ---- props
    // wooden bo staff ≈ 1.8 m (100 units), hand 1. Held in the staff poses (staff_*: pose `aim` = the rear forearm, so the staff runs
    // on along it; the other hand lands ON the staff by `grip2`) it reaches 68 units past the fist and 32 behind it; in any other
    // pose it stands upright beside the body, foot on the floor (carried like a pole). o = { color? (#a8743e), broken?: true (the
    // snapped hoe pole, Day 39: weathered, 80 units, a splintered end) }
    // o.plate = "#hex" | true (H2-E018, 2026-11-06): a steel signpost — a flat plain sign plate (solid colour, thin white rim, no
    // text) on the business end; carried (non-staff poses) it stands plate UP, the bare foot of the post on the floor.
    PROPS.staff = (g, o) => {
      const br = o && o.broken, col = (o && o.color) || (br ? "#8f7350" : "#a8743e"), T = br ? 50 : 68, B = o && o.plate ? 46 : 32;
      const plt = o && o.plate ? (typeof o.plate === "string" ? o.plate : "#2f8a4c") : null;
      const S = el("g", {}, g);
      pole(S, `M0,${-B} L0,${T}`, col, 3.6, 2.2);
      el("path", { d: `M0.5,${-B + 3} L0.5,${T - 3}`, stroke: shadeOf(col, 1.25), "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.8 }, S);
      if (br) el("path", { d: `M-1.6,${T - 1} L-0.8,${T + 3.6} L0,${T + 0.6} L0.7,${T + 4.4} L1.6,${T - 0.6} Z`, fill: "#e8d2a6", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, S);
      if (plt) {
        el("rect", { x: -12, y: T - 21, width: 24, height: 22, rx: 1.2, fill: plt, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, S);
        el("rect", { x: -9.6, y: T - 18.6, width: 19.2, height: 17.2, rx: 0.8, fill: "none", stroke: "#f1f1e8", "stroke-width": 1.1 }, S);
      }
      g.__place = (J, st) => {
        const pr = (st && st.prop && typeof st.prop === "object" && st.prop.type === "staff" ? st.prop : o) || {}, i = pr.hand ?? 1, h = J.hand[i], e = J.elbow[i], sc = pr.scale || 1;
        if (J.aim != null && i === 1) { // a staff technique: along the forearm
          const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + (pr.rot || 0);
          g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(sc)})`); S.setAttribute("transform", "");
        } else { // carried: standing beside the body, the top leaning forward clear of the face (`tilt`, deg), the foot ≈ on the floor
          const tl = pr.tilt ?? 16, foot = -h[1] / Math.cos(tl * D2R) / sc;
          g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(tl + (pr.rot || 0))}) scale(${n2(sc)})`);
          S.setAttribute("transform", plt ? `rotate(180) translate(0,${n2(Math.max(21 - T, Math.min(B, B - foot)))})` : `translate(0,${n2(Math.min(0, foot - T))})`);
        }
        return true;
      };
    };
    // dark green wine bottle held by the neck (forearm frame: the body hangs on past the fist — swing it like a club)
    PROPS.wine_bottle = (g, o) => {
      const c = (o && o.color) || "#1f4a2a";
      el("path", { d: "M-0.9,-3.6 L0.9,-3.6 L1,6 C3.4,7.6 3.6,9 3.6,10.6 L3.6,24 C3.6,25.2 -3.6,25.2 -3.6,24 L-3.6,10.6 C-3.6,9 -3.4,7.6 -1,6 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.05,-3.6 L1.05,-3.6 L1.05,-1 L-1.05,-1 Z", fill: "#5a1f24", stroke: INK, "stroke-width": 0.5 }, g);
      el("path", { d: "M2.2,11.6 L2.2,22", stroke: "#6f9a74", "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.8 }, g);
    };
    // car battery: a black box, two terminals (red + / grey −) and a strap handle, carried in both hands (screen-up, CARRY both)
    PROPS.car_battery = (g) => {
      el("path", { d: "M-9.6,-0.6 C-6,-5.6 6,-5.6 9.6,-0.6", fill: "none", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
      el("path", { d: "M-10.4,0 L10.4,0 L10.4,12.6 L-10.4,12.6 Z", fill: "#202224", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-10.4,0 L10.4,0 L10.4,2 L-10.4,2 Z", fill: "#3a3d40", stroke: INK, "stroke-width": 0.6 }, g);
      el("path", { d: "M-7.4,0 L-7.4,-1.8 L-4.6,-1.8 L-4.6,0 Z", fill: "#c8102e", stroke: INK, "stroke-width": 0.6 }, g);
      el("path", { d: "M4.6,0 L4.6,-1.8 L7.4,-1.8 L7.4,0 Z", fill: "#8e959b", stroke: INK, "stroke-width": 0.6 }, g);
    };
    // a small red bike rear lamp held up, glowing (o.off = dark)
    PROPS.bike_lamp = (g, o) => {
      const on = !(o && o.off);
      if (on) { el("circle", { cx: 0, cy: -3.6, r: 9, fill: "#ff3b2f", opacity: 0.14 }, g); el("circle", { cx: 0, cy: -3.6, r: 5, fill: "#ff3b2f", opacity: 0.28 }, g); }
      el("path", { d: "M-1.8,-0.4 L1.8,-0.4 L1.8,-6.8 C1.8,-8 -1.8,-8 -1.8,-6.8 Z", fill: "#1c1d1f", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.1,-1.4 L1.1,-1.4 L1.1,-6.4 C1.1,-7.1 -1.1,-7.1 -1.1,-6.4 Z", fill: on ? "#ff4a3a" : "#7a2a26", stroke: "none" }, g);
      if (on) el("path", { d: "M-0.4,-5.8 L-0.4,-2.4", stroke: "#ffd0c8", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
    };
    PROP_UPRIGHT.add("car_battery"); PROP_UPRIGHT.add("bike_lamp"); // screen-up wherever they are held

    // ---- hair (women's set v2: ONE outline each)
    const scal = (cx, cy, rx, ry, a0, a1, n, k) => { let d = ""; for (let i = 1; i <= n; i++) { const a = (a0 + (a1 - a0) * (i / n)) * D2R, p = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], ch = (Math.abs(a1 - a0) * D2R / n) * (rx + ry) / 2; d += ` A${n2(ch * (k || 0.6))},${n2(ch * (k || 0.6))} 0 0,1 ${P(p)}`; } return d; };
    const ept = (E, a) => [E[0] + E[2] * Math.cos(a * D2R), E[1] + E[3] * Math.sin(a * D2R)];
    const curl = (pts) => pts.map(([x, y]) => `M${n2(x)},${n2(y)} c0.8,-1.2 2.1,-1 2.5,0.2`).join(" ");
    {
      // curly_bun (Ines): dark curly hair, scalloped all round the hairline, pulled up into a round curly bun high on the crown
      // (side: a little behind the top; front / back: centred), a loose curl at the temple
      // the bun joins the cap where the two outlines cross (found by sampling), so the outline stays ONE seamless shape
      const inE = (E, p) => ((p[0] - E[0]) / E[2]) ** 2 + ((p[1] - E[1]) / E[3]) ** 2 < 1;
      const join = (cap, bun) => {
        let a1 = 270, a2 = 270, b1 = 180, b2 = 360;
        for (let a = 180; a <= 270; a += 0.5) if (inE(bun, ept(cap, a))) { a1 = a; break; }
        for (let a = 360; a >= 270; a -= 0.5) if (inE(bun, ept(cap, a))) { a2 = a; break; }
        for (let b = 90; b <= 270; b += 0.5) if (!inE(cap, ept(bun, b))) { b1 = b; break; }
        for (let b = 450; b >= 270; b -= 0.5) if (!inE(cap, ept(bun, b))) { b2 = b; break; }
        return [a1, b1, b2, a2];
      };
      const sCap = [0, -0.4, 11.2, 11], sBun = [-2.6, -14.4, 6, 5.6], fCap = [0, -0.6, 11.3, 11.1], fBun = [0, -15.4, 6, 5.4];
      const [sa1, sb1, sb2, sa2] = join(sCap, sBun), [fa1, fb1, fb2, fa2] = join(fCap, fBun);
      const top = (cap, bun, a0, A1, B1, B2, A2, a3) => ` L${P(ept(cap, a0))}` + scal(...cap, a0, A1, Math.max(2, Math.round((A1 - a0) / 13))) + ` L${P(ept(bun, B1))}` + scal(...bun, B1, B2, 10) + ` L${P(ept(cap, A2))}` + scal(...cap, A2, a3, Math.max(2, Math.round((a3 - A2) / 13)));
      const sideD = "M-9.6,2.8" + top(sCap, sBun, 166, sa1, sb1, sb2, sa2, 344) +
        " C12.4,-1.6 11.6,1 10,0.2 C8.6,-4.4 5.2,-6.8 1.4,-6.6 C-1.8,-6.4 -3.8,-4.6 -4.6,-1.8 C-5.2,0.2 -6.6,2 -8.2,5.6 A10,10 0 0,1 -9.6,2.8 Z";
      const frontD = "M-9.8,3.4" + top(fCap, fBun, 166, fa1, fb1, fb2, fa2, 374) + " L9.8,3.4 C9,-1.6 6.4,-6.2 0,-6.6 C-6.4,-6.2 -9,-1.6 -9.8,3.4 Z";
      const backD = "M-10.4,1.6" + top(fCap, fBun, 166, fa1, fb1, fb2, fa2, 374) + " L10.4,1.6 C9.4,7.4 4.6,10.4 0,10.4 C-4.6,10.4 -9.4,7.4 -10.4,1.6 Z";
      HAIR.curly_bun = {
        side: sideD, front: frontD, back: backD,
        lines: {
          side: curl([[-6.2, -16], [-2.8, -18.4], [-4.6, -12.8], [-0.8, -13.6], [-7.6, -4.6], [-6.4, -9], [-1.6, -9.6], [3.4, -9.4]]) + ` M${P(ept(sBun, 140))} Q-3.2,-9.4 ${P(ept(sBun, 40))}`,
          front: curl([[-3.8, -17.4], [0.4, -18.8], [-1.8, -14], [-7.8, -3.6], [5.6, -4.4], [-5, -8.8], [2.4, -9.4]]) + ` M${P(ept(fBun, 140))} Q0,-10.8 ${P(ept(fBun, 40))}`,
          back: curl([[-3.8, -17.4], [0.4, -18.8], [-1.8, -14], [-7, -2], [4.4, -2.6], [-5.4, -7.4], [2, -8], [-1.6, 1.6]]) + ` M${P(ept(fBun, 140))} Q0,-10.8 ${P(ept(fBun, 40))}`,
        },
      };
    }
    {
      // soft_crop (Agnes): very short silver hair close to the head, soft rounded waves over the top, the front lifted and swept
      // back off the brow (no fringe), the ear and a tapered nape showing
      const sC = [0, -0.6, 10.9, 10.8], fC = [0, -0.6, 11, 10.9];
      HAIR.soft_crop = {
        side: `M-8.8,4.8 L${P(ept(sC, 160))}` + scal(...sC, 160, 318, 6, 0.8) + " C10.6,-6.8 9.4,-5.6 8.4,-6.2 C6,-7.2 3.4,-6.8 1.8,-5.4 C0.4,-4.2 -1.4,-3.4 -3,-3.6 C-4.6,-2 -5.8,1.4 -6.6,5.6 A10,10 0 0,1 -8.8,4.8 Z",
        front: `M-9.4,1.6 L${P(ept(fC, 168))}` + scal(...fC, 168, 372, 8, 0.8) + " L9.4,1.6 C8.6,-3 6.6,-6 3,-6.6 C0.4,-7.6 -4.2,-7.6 -6.6,-5.8 C-8.4,-4.2 -9,-1.6 -9.4,1.6 Z",
        back: `M-10.4,0.8 L${P(ept(fC, 168))}` + scal(...fC, 168, 372, 8, 0.8) + " L10.4,0.8 C9.6,6.8 4.8,10.3 0,10.3 C-4.8,10.3 -9.6,6.8 -10.4,0.8 Z",
        lines: {
          side: "M7.2,-8.4 C4.4,-10.8 0,-11 -3.4,-9.2 M5.2,-6.6 C2.6,-8.4 -0.6,-8.6 -3.6,-7 M-5.6,-6.4 C-6.8,-3.6 -7.2,-0.6 -7,2.2",
          front: "M3,-6.6 C2,-9.4 -1,-10.6 -4.4,-10 M3,-6.6 C5.4,-8.6 7.8,-8.2 8.6,-6 M-6.4,-6 C-7.4,-3.6 -8,-1.4 -8.2,0.8",
          back: "M-6,-8 C-2,-10.4 2,-10.4 6,-8 M-7.2,-3 C-2.4,-5.2 2.4,-5.2 7.2,-3 M-5.4,1.8 C-1.8,0.8 1.8,0.8 5.4,1.8",
        },
      };
    }

    // ---- face: the kiai shout (eyes screwed up, mouth wide open)
    EXPR.kiai = { eyes: "squint", mouth: "open", mouthK: 1.55, noBlink: true };

    // ---- poses (side view, facing right; limb 0 = lead, limb 1 = rear)
    const SAN_LEGS = [{ a: 14, k: 24 }, { a: -11, k: 16 }]; // sanchin dachi: short stance, knees bent and drawn in
    const SAN_MID = [{ a: 12, k: 24 }, { a: 4, k: 22 }]; // mid-step: the feet pass close, knees in
    const KAMAE = [{ a: 34, e: 104 }, { a: 22, e: 118 }]; // both forearms up, fists at shoulder height, elbows a fist from the ribs
    const HK = { a: -38, e: 104 }; // hikite: fist pulled back to the hip
    const STAFF_T = 68, STAFF_B = -32; // bo reach past / behind the rear fist (PROPS.staff)
    // a staff pose: the bo runs along the rear (prop) forearm — `aim` = that forearm, the other hand ON the staff at `along`
    // units (+ ahead of the rear fist, − behind it toward the back end); reachTip = the striking end (stage step-in, reach-check)
    const staffPose = (p, along, tip) => { const r = p.arms[1]; return Object.assign(p, { aim: 90 - (r.a + (r.e || 0)), grip2: [along, 0], elbow2: p.elbow2 || "down", reachTip: tip ?? STAFF_T }); };
    const mixP = (A, B, u) => {
      const L1 = (a, b) => a + (b - a) * u, num = (k) => L1(A[k] || 0, B[k] || 0);
      return { lean: num("lean"), bob: num("bob"), ht: num("ht"), rot: num("rot"), lift: num("lift"), pivot: A.pivot || B.pivot ? lerpP(A.pivot || [0, 0], B.pivot || [0, 0], u) : undefined,
        legs: [0, 1].map((i) => ({ a: L1(A.legs[i].a, B.legs[i].a), k: L1(A.legs[i].k || 0, B.legs[i].k || 0) })),
        arms: [0, 1].map((i) => ({ a: L1(A.arms[i].a, B.arms[i].a), e: L1(A.arms[i].e || 0, B.arms[i].e || 0) })) };
    };
    // keyframed loop through poses: keys = [[ph, pose], …] (ph 0..1, the last key at 1 = the first again for a loop)
    const keyed = (keys, ph) => {
      ph = ((ph % 1) + 1) % 1;
      for (let i = 1; i < keys.length; i++) if (ph <= keys[i][0]) { const [a, A] = keys[i - 1], [b, B] = keys[i]; return mixP(A, B, smooth((ph - a) / (b - a || 1))); }
      return mixP(keys[keys.length - 1][1], keys[keys.length - 1][1], 0);
    };
    Object.assign(POSE, {
      // Sanchin, the master's kata (the mystery's signature): ready in kamae, the short inward-knee step with both fists
      // chambered, the slow straight punch (other fist at the hip), the turn (seen front-on, arms in kamae)
      sanchin_ready: () => ({ lean: 0, bob: 5, ht: 2, legs: SAN_LEGS, arms: KAMAE }),
      sanchin_step: () => ({ lean: 0, bob: 6, ht: 2, legs: SAN_MID, arms: [HK, HK] }),
      sanchin_strike: () => ({ lean: 2, bob: 5, ht: 2, legs: SAN_LEGS, arms: [HK, { a: 84, e: 2 }] }),
      sanchin_turn: () => ({ view: "front", bob: 5, legs: [{ a: 3, k: -12 }, { a: 3, k: -12 }], arms: [{ a: 30, e: 136 }, { a: 30, e: 136 }] }),
      // the referee's "Matte!": the lead arm raised (ready), then chopped down flat between the fighters (stop)
      referee_ready: () => ({ lean: -2, legs: [{ a: 10, k: 4 }, { a: -10, k: 2 }], arms: [{ a: 150, e: 6 }, { a: -8, e: 12 }] }),
      referee_stop: () => ({ lean: 6, ht: 4, legs: [{ a: 14, k: 8 }, { a: -12, k: 2 }], arms: [{ a: 84, e: -6 }, { a: -10, e: 14 }] }),
      // arm lock: the lead forearm hooks over the other's arm, the rear hand clamps the wrist to the chest (+ grip on the arm)
      arm_lock: () => ({ lean: 14, bob: 4, ht: 6, legs: [{ a: 24, k: 22 }, { a: -24, k: 4 }], arms: [{ a: 70, e: 98 }, { a: 52, e: 74 }] }),
      // breakfall (zenpo kaiten ukemi): dive onto the lead arm, roll over the shoulder, come up slapping the floor
      breakfall_1: () => ({ lean: 62, bob: 24, ht: 26, legs: [{ a: 54, k: 122 }, { a: -50, k: 22 }], arms: [{ a: 22, e: 30 }, { a: 10, e: 44 }] }),
      breakfall_2: () => ({ lean: 128, bob: 12, ht: 30, legs: [{ a: 165, k: 140 }, { a: 150, k: 130 }], arms: [{ a: 30, e: 60 }, { a: 10, e: 80 }] }),
      breakfall_3: () => ({ lean: 10, bob: 23, ht: 2, legs: [{ a: 88, k: 88 }, { a: 0, k: 90 }], arms: [{ a: -42, e: 0 }, { a: 40, e: 50 }] }),
      // on his back, feet up between him and the attacker: knees pulled in (load), then a heel driven out low into the knees /
      // hips of one bending over him (kick; pt "knee"). Like lie_back the actor's x is the FEET end (the head lies ≈ 75 units
      // behind it): put the attacker's x ≈ 0–8 units past it, the kick reaches about the actor's own x.
      lie_back_load: () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: 10, legs: [{ a: 100, k: 66 }, { a: 86, k: 56 }], arms: [{ a: 84, e: 40 }, { a: 100, e: 30 }] }),
      lie_back_kick: () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: 10, legs: [{ a: 28, k: 0 }, { a: 92, k: 64 }], arms: [{ a: 84, e: 40 }, { a: 100, e: 30 }] }),
      // bo staff (prop staff in hand 1): ready (chudan, tip at chest height), the low sweep at the knees (wind: cocked back low),
      // the butt (back) end jabbed up into a face, the straight thrust, the overhead chop onto a head (wind: raised behind the head)
      staff_ready: () => staffPose({ lean: 8, bob: 6, ht: 4, legs: [{ a: 32, k: 32 }, { a: -28, k: 4 }], arms: [{ a: 30, e: 60 }, { a: -14, e: 112 }] }, 13),
      staff_sweep_wind: () => staffPose({ lean: -8, bob: 6, ht: -2, legs: [{ a: 26, k: 24 }, { a: -26, k: 10 }], arms: [{ a: 0, e: 0 }, { a: -40, e: -30 }] }, -12),
      staff_sweep: () => staffPose({ lean: 30, bob: 18, ht: 12, legs: [{ a: 50, k: 62 }, { a: -30, k: 6 }], arms: [{ a: 0, e: 0 }, { a: 36, e: 40 }] }, -12),
      staff_butt: () => staffPose({ lean: 14, bob: 5, ht: 4, legs: [{ a: 36, k: 30 }, { a: -30, k: 2 }], arms: [{ a: 0, e: 0 }, { a: 80, e: -120 }] }, 12, STAFF_B),
      staff_thrust: () => staffPose({ lean: 22, bob: 8, ht: 8, legs: FRONT_STANCE, arms: [{ a: 0, e: 0 }, { a: -6, e: 98 }] }, 13),
      staff_chop_wind: () => staffPose({ lean: -6, bob: 3, ht: 2, legs: [{ a: 26, k: 20 }, { a: -26, k: 6 }], arms: [{ a: 0, e: 0 }, { a: 230, e: -30 }] }, -12),
      staff_chop: () => staffPose({ lean: 10, bob: 6, ht: 6, legs: [{ a: 40, k: 40 }, { a: -32, k: 0 }], arms: [{ a: 0, e: 0 }, { a: 150, e: -60 }] }, -12),
      // single file in the dark: one hand on the shoulder of the person in front (keep them ≈ 28 units ahead)
      hand_on_shoulder_walk: () => ({ lean: 5, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 80, e: 2 }, { a: -6, e: 12 }] }),
    });
    // the kata at dawn, on the spot (rate ≈ 0.18–0.25: slow): step (fists to the hips) → slow punch → kamae, then the other side
    CYCLE.sanchin = (ph) => {
      const R = POSE.sanchin_ready(), S = POSE.sanchin_step(), sw = (p) => ({ ...p, legs: [p.legs[1], p.legs[0]], arms: [p.arms[1], p.arms[0]] });
      const K = POSE.sanchin_strike(), R2 = { ...R, legs: [R.legs[1], R.legs[0]] }, K2 = { ...sw(K), legs: [K.legs[1], K.legs[0]] };
      return keyed([[0, R], [0.1, S], [0.2, R], [0.36, K], [0.44, K], [0.5, R], [0.6, S], [0.7, R2], [0.86, K2], [0.92, K2], [0.96, S], [1, R]], ph);
    };
    // the breakfall as one move (rate ≈ 0.8 → one roll in 1.25 s; with go it travels forward): stand → dive → roll → slap → up
    CYCLE.breakfall = (ph) => keyed([[0, POSE.stand()], [0.2, POSE.breakfall_1()], [0.45, POSE.breakfall_2()], [0.7, POSE.breakfall_3()], [1, POSE.stand()]], Math.min(ph, 0.999));
    // walking in single file with the hand on the shoulder ahead (go: { gait: "walk", cycle: "hand_on_shoulder_walk" })
    CYCLE.hand_on_shoulder_walk = (ph, o) => { const w = CYCLE.walk(ph, o); w.arms = [{ a: 80, e: 2 }, w.arms[1]]; return w; };
  }

  // ================================================================ H2-E020 (intern, Corran Television Centre, 2026-10-31)
  // Hair: curly_puff (women's set v2 — Petra: dark curly hair pulled up tight and tied HIGH in one big round curly puff on the
  // crown — a pineapple puff; one seamless outline: the sleek pulled-back cap + the scalloped puff on top).
  {
    // scalloped arc along an ellipse (centre cx, cy; radii rx, ry) from angle a0 to a1 (deg, screen: 90 = down), n bumps
    const scal = (cx, cy, rx, ry, a0, a1, n, k) => { let d = ""; for (let i = 1; i <= n; i++) { const a = (a0 + (a1 - a0) * (i / n)) * D2R, p = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], ch = (Math.abs(a1 - a0) * D2R / n) * (rx + ry) / 2; d += ` A${n2(ch * (k || 0.6))},${n2(ch * (k || 0.6))} 0 0,1 ${P(p)}`; } return d; };
    const ept = (cx, cy, rx, ry, a) => [cx + rx * Math.cos(a * D2R), cy + ry * Math.sin(a * D2R)];
    const curl = (pts) => pts.map(([x, y]) => `M${n2(x)},${n2(y)} c0.9,-1.3 2.3,-1.1 2.7,0.2`).join(" ");
    // side: the puff sits a little behind the crown (centre −1.4, −17.4); front / back: centred over the head
    const sC = [-1.4, -17.4, 8, 7.4], fC = [0, -17.8, 8.6, 7.6];
    const s0 = ept(sC[0], sC[1], sC[2], sC[3], 128), s1 = ept(sC[0], sC[1], sC[2], sC[3], 412);
    const f0 = ept(fC[0], fC[1], fC[2], fC[3], 132), f1 = ept(fC[0], fC[1], fC[2], fC[3], 408);
    HAIR.curly_puff = {
      side: "M-9.8,2 C-11.4,-4.6 -9.4,-9.4 " + P(s0) + scal(sC[0], sC[1], sC[2], sC[3], 128, 412, 15) +
        ` C7.6,-10.6 10.8,-7.8 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.4 -4.4,-2.6 C-5,-0.6 -6.4,1.6 -8.2,5.6 A10,10 0 0,1 -9.8,2 Z`,
      front: "M-9.4,3.4 C-11.8,-4 -9.4,-9 " + P(f0) + scal(fC[0], fC[1], fC[2], fC[3], 132, 408, 16) +
        " C9.4,-9 11.8,-4 9.4,3.4 C8.4,-2.4 6,-6.6 0,-7.2 C-6,-6.6 -8.4,-2.4 -9.4,3.4 Z",
      back: "M-10,0 C-11,-5.6 -9.4,-9.6 " + P(f0) + scal(fC[0], fC[1], fC[2], fC[3], 132, 408, 16) +
        " C9.4,-9.6 11,-5.6 10,0 A10,10 0 0,1 -10,0 Z",
      lines: {
        // curls in the puff, the tie at its base, two strands of the cap combed up into it
        side: curl([[-6.4, -19.4], [-2.2, -22.4], [1.8, -19.4], [-4.6, -15.4], [0.4, -15]]) + ` M${P(add(s0, [0.8, -0.6]))} Q-1.2,-9.2 ${P(add(s1, [-0.8, -0.6]))} M6.6,-6.6 C4,-8.6 2,-9.6 0.6,-10.2 M-8,-3.4 C-7.8,-6.6 -6.8,-8.8 -5,-10.2`,
        front: curl([[-6, -20.4], [-1.4, -23.4], [3, -20.6], [-4, -16], [1.2, -16.4]]) + ` M${P(add(f0, [0.8, -0.6]))} Q0,-9.6 ${P(add(f1, [-0.8, -0.6]))} M-6.6,-5.4 C-5,-8 -3.6,-9.4 -2.2,-10.4 M6.6,-5.4 C5,-8 3.6,-9.4 2.2,-10.4`,
        back: curl([[-6, -20.4], [-1.4, -23.4], [3, -20.6], [-4, -16], [1.2, -16.4]]) + ` M${P(add(f0, [0.8, -0.6]))} Q0,-9.6 ${P(add(f1, [-0.8, -0.6]))} M0,4 L0,-9.6 M-6.6,2 C-6.6,-3 -5,-7.4 -3,-10 M6.6,2 C6.6,-3 5,-7.4 3,-10`,
      },
    };
  }
  // Body: tool_roll (Petra's bright orange canvas tool roll, rolled and strapped: `at: "back"` (default) = across the back on a
  // dark strap running diagonally over the chest, `at: "hip"` = hanging level at the back hip from a strap over the far
  // shoulder; `color`, `strap`), mittens (socks pulled over both hands — a soft mitt with a cuff up the wrist, one solid colour,
  // `color`). Headwear: scarf_ears (a scarf wrapped over the head and both ears, knotted under the chin; `color`).
  // Props: tool_roll (rolled, hanging level below the hand by its strap; `open: true` = unrolled flat on the floor with a
  // spanner, two screwdrivers and pliers in its slots — a free `prop`, origin = the floor; `open: "top"` = the same seen from
  // above, for a close-up), cable_reel (a drum of fat black power cable on a steel A-frame, carried by its top handle;
  // `shoulder: true` = on the near shoulder, the hand on the near flange — pose carry_shoulder; `floor: true` = origin at the
  // feet for a free prop; pair it with a stage `rope { style: "hose", w: 3 }` from the drum to a hand / point for the cable
  // paying out), granules_tub (a white plastic tub of cleaning granules on a wire handle, a blue scoop standing in it;
  // `scoop: false`), bin_bag (a black bin bag hanging by its knotted neck; `open: true` = held open by the gathered mouth,
  // dark inside; `fill` 0.2..1 = how full — may change from step to step), bread_loaf (a round crusty cob with three score
  // marks; `steam: true` = warm, wisps rising), peach_tin (a tin with a peach-orange label; `tin` now takes `color` for its
  // label), chair (a plastic canteen chair, `color`; held by the top of its back and swung like a club — swing_wind →
  // swing_through; a free `prop` with `stand: true` = standing on the floor, origin = the floor under its middle),
  // champagne_bucket (a silver ice bucket with ring handles, ice and a green bottle neck; `bottle: false`; origin = the rim's
  // middle, hangs below the hand / sits on a table with y = the table top − 13·scale), joystick (the robot-camera control: a
  // black box with a stick, a red button and a lead; origin = the box's bottom — held flat in the palm or a free `prop` on a
  // desk). Clipboard: `color` (default the old tan). Poses: hold_chest (a flat thing — the clipboard — clutched to the chest
  // with both forearms), megaphone_up (the hand raised to the mouth: give the megaphone `rot: 180` so the cone points
  // forward), z_reach_up (the dead reaching UP: arms raised high forward, head tipped back), z_front_up (the same, face-on).
  {
    const sh = shadeOf;
    const R2 = (x, y, w, h, r) => `M${n2(x + r)},${n2(y)} L${n2(x + w - r)},${n2(y)} Q${n2(x + w)},${n2(y)} ${n2(x + w)},${n2(y + r)} L${n2(x + w)},${n2(y + h - r)} Q${n2(x + w)},${n2(y + h)} ${n2(x + w - r)},${n2(y + h)} L${n2(x + r)},${n2(y + h)} Q${n2(x)},${n2(y + h)} ${n2(x)},${n2(y + h - r)} L${n2(x)},${n2(y + r)} Q${n2(x)},${n2(y)} ${n2(x + r)},${n2(y)} Z`;
    // a rolled tool roll centred at c, axis along unit vector ax, length Lr, radius r: body + darker end + two straps round it
    const rollD = (c, ax, Lr, r) => {
      const pp = [-ax[1], ax[0]], a = add(c, mul(ax, -Lr / 2)), b = add(c, mul(ax, Lr / 2));
      const body = `M${P(add(a, mul(pp, -r)))} L${P(add(b, mul(pp, -r)))} Q${P(add(add(b, mul(ax, r * 0.7)), mul(pp, 0)))} ${P(add(b, mul(pp, r)))} L${P(add(a, mul(pp, r)))} Q${P(add(a, mul(ax, -r * 0.7)))} ${P(add(a, mul(pp, -r)))} Z`;
      const end = ell(b[0], b[1], r * 0.42, r * 0.9);
      const st = [0.28, 0.72].map((u) => { const q = add(a, mul(ax, Lr * u)); return `M${P(add(q, mul(pp, -r - 0.3)))} L${P(add(q, mul(pp, r + 0.3)))}`; }).join(" ");
      return { body, end, st, b, pp };
    };
    Object.assign(BODY, {
      tool_roll: {
        make: (F, a, g) => {
          const c = a.color || "#f07a1a", sc = a.strap || "#2b2b2b";
          return { strapK: el("path", { fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), strap: el("path", { fill: "none", stroke: sc, "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
            roll: el("path", { fill: c, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g), end: el("path", { fill: sh(c, 0.72), stroke: INK, "stroke-width": 0.7 }, g),
            spiral: el("path", { fill: "none", stroke: sh(c, 0.5), "stroke-width": 0.5, "stroke-linecap": "round" }, g), ties: el("path", { fill: "none", stroke: sc, "stroke-width": 1.1 }, g), hi: el("path", { fill: "none", stroke: sh(c, 1.35), "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.8 }, g) };
        },
        draw: (o, J, a) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back", hip = a.at === "hip";
          const A = (k, d) => add(add(J.sh, mul(perp, k)), mul(u, -d)); // k across (side: + = forward), d down the spine from the shoulder
          let c, ax, Lr = 23, r = 3.1, strap, show = true;
          if (hip) {
            // hanging level behind the hip on a strap from the far shoulder
            if (side) { c = add(add(J.hip, mul(perp, -4.6)), mul(u, 2.2)); ax = perp; Lr = 13; strap = `M${P(A(-1.4, -0.6))} L${P(add(c, mul(perp, 1.2)))}`; }
            else if (back) { c = add(J.hip, mul(u, 2.6)); ax = perp; strap = `M${P(A(4.4, -0.2))} L${P(add(c, mul(perp, 5)))}`; }
            else { c = add(add(J.hip, mul(perp, -7.4)), mul(u, 1.6)); ax = u; Lr = 13; r = 2.7; strap = `M${P(A(4.4, -0.2))} L${P(add(J.hip, mul(perp, -3)))} L${P(add(c, mul(u, 5)))}`; }
          } else {
            // across the back, diagonal; the strap from the near shoulder across the chest to the far hip
            const dg = (deg) => { const t = deg * D2R; return add(mul(perp, Math.cos(t)), mul(u, Math.sin(t))); };
            if (side) { c = A(-4.4, 9); ax = dg(64); Lr = 17; strap = `M${P(A(-1.6, -0.8))} Q${P(A(3.8, 2))} ${P(A(3.2, 13))} L${P(add(J.hip, mul(perp, -1)))}`; }
            else if (back) { c = A(0, 10); ax = dg(-38); strap = `M${P(A(-5, -0.4))} L${P(A(-6.4, 4))} M${P(A(6.6, 22))} L${P(A(5.6, 26))}`; }
            else { show = false; strap = `M${P(A(4.6, -0.2))} L${P(A(-5.6, 27))}`; c = A(6.8, -1.2); ax = dg(-38); Lr = 7; }
          }
          o.strapK.setAttribute("d", strap); o.strap.setAttribute("d", strap);
          const q = rollD(c, ax, Lr, r);
          // front view (across the back): only the two ends peek out past the shoulder / hip
          const vis = show || J.view === "front";
          o.roll.setAttribute("d", vis ? q.body : ""); o.end.setAttribute("d", vis ? q.end : ""); o.ties.setAttribute("d", vis ? q.st : "");
          o.spiral.setAttribute("d", vis ? `M${P(q.b)} m${n2(-r * 0.15)},${n2(-r * 0.2)} a${n2(r * 0.2)},${n2(r * 0.4)} 0 1,1 ${n2(r * 0.3)},${n2(r * 0.4)}` : "");
          o.hi.setAttribute("d", vis ? `M${P(add(add(c, mul(ax, -Lr * 0.4)), mul(q.pp, -r * 0.5)))} L${P(add(add(c, mul(ax, Lr * 0.35)), mul(q.pp, -r * 0.5)))}` : "");
        },
        over: true,
      },
      mittens: {
        make: (F, a, g) => ({ m: [0, 1].map(() => el("path", { fill: a.color || "#8a8f96", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g)), c: [0, 1].map(() => el("path", { fill: "none", stroke: sh(a.color || "#8a8f96", 0.72), "stroke-width": 0.8 }, g)) }),
        draw: (o, J) => {
          [0, 1].forEach((i) => {
            const h = J.hand[i], e = J.elbow[i], L = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, d = [(h[0] - e[0]) / L, (h[1] - e[1]) / L], pp = [-d[1], d[0]];
            const tip = add(h, mul(d, 2.6)), base = add(h, mul(d, -4.4));
            o.m[i].setAttribute("d", `M${P(add(base, mul(pp, -1.7)))} L${P(add(add(h, mul(d, 0.4)), mul(pp, -2.5)))} Q${P(add(tip, mul(pp, -2.6)))} ${P(tip)} Q${P(add(tip, mul(pp, 2.6)))} ${P(add(add(h, mul(d, 0.4)), mul(pp, 2.5)))} L${P(add(base, mul(pp, 1.7)))} Z`);
            const cf = add(h, mul(d, -2.6));
            o.c[i].setAttribute("d", `M${P(add(cf, mul(pp, -2)))} L${P(add(cf, mul(pp, 2)))}`);
          });
        },
        over: true,
      },
    });
    HEADWEAR.scarf_ears = {
      side: "M-11.6,5.2 C-13.4,-6 -7,-13.4 0.6,-13 C6.6,-12.8 10.8,-9.6 11.4,-5.4 C8,-7.4 4.8,-7.8 2,-7.2 C-1.6,-6.2 -3.2,-2 -2.8,3 C-2.2,7.2 1.2,9.8 4.8,10.4 C2,12.6 -3.2,12.8 -6.4,11.2 C-9.2,9.8 -11,8 -11.6,5.2 Z M3.8,9.6 L7,10.6 L8.4,14.2 L5.6,13.2 L4,15.4 L2.6,11.6 Z",
      front: "M-12.6,4 C-14,-7 -7.4,-13.8 0,-13.8 C7.4,-13.8 14,-7 12.6,4 C11.6,8.4 7.4,11.6 0,12 C-7.4,11.6 -11.6,8.4 -12.6,4 Z M-8.4,1.8 C-8.8,-3.6 -5.6,-7.4 0,-7.6 C5.6,-7.4 8.8,-3.6 8.4,1.8 C8,6.6 4.6,9.2 0,9.4 C-4.6,9.2 -8,6.6 -8.4,1.8 Z M-2,11 L2,11 L3.8,15 L0,13.6 L-3.8,15 Z",
      back: "M-12.8,5 C-14,-7 -7.4,-13.8 0,-13.8 C7.4,-13.8 14,-7 12.8,5 C9,9.8 -9,9.8 -12.8,5 Z",
      fill: "#b8473a",
    };
    // ---- props
    PROPS.tool_roll = (g, o) => {
      const c = (o && o.color) || "#f07a1a", dk = sh(c, 0.72), sc = (o && o.strap) || "#2b2b2b";
      if (o && o.open) {
        // unrolled flat: a wide canvas sheet with slots, tools lying in them. "top" = seen from above; else on the floor (squashed)
        const top = o.open === "top", ky = top ? 1 : 0.34, G = el("g", { transform: `scale(1,${ky})` }, g), W = 34, Hh = 20;
        el("path", { d: R2(-W / 2, -Hh, W, Hh, 1.4), fill: c, stroke: INK, "stroke-width": top ? 1 : 1.6, "stroke-linejoin": "round" }, G);
        el("path", { d: R2(-W / 2, -Hh * 0.55, W, Hh * 0.55, 0.8), fill: dk, stroke: INK, "stroke-width": top ? 0.6 : 1 }, G); // the slot flap
        let sl = ""; for (let k = 1; k < 6; k++) { const x = -W / 2 + (W * k) / 6; sl += `M${n2(x)},${n2(-Hh * 0.55)} L${n2(x)},0 `; }
        el("path", { d: sl, stroke: sh(c, 0.5), "stroke-width": top ? 0.5 : 0.8 }, G);
        el("path", { d: `M${W / 2 - 0.4},-12 L${W / 2 + 5},-11 M${W / 2 - 0.4},-8 L${W / 2 + 4.4},-9.4`, stroke: sc, "stroke-width": 1.1, "stroke-linecap": "round", fill: "none" }, G);
        const steel = "#b8bfc5", tool = (d, fill) => el("path", { d, fill, stroke: INK, "stroke-width": top ? 0.6 : 0.9, "stroke-linejoin": "round" }, G);
        // spanner (open jaws), two screwdrivers (red / yellow handles), pliers — standing in the slots, tops above the flap
        tool("M-14.4,-2 L-12.6,-2 L-12.6,-14 C-11,-14.6 -10.8,-17.4 -12,-18.2 L-12.4,-16 L-13.6,-16 L-14,-18.2 C-15.2,-17.4 -15,-14.6 -14.4,-14 Z", steel);
        tool("M-7.8,-1.6 L-5.8,-1.6 L-5.8,-7 L-7.8,-7 Z", "#c8322a"); tool("M-7.2,-7 L-6.4,-7 L-6.4,-16.6 L-7.2,-16.6 Z", steel);
        tool("M-1.8,-1.6 L0.2,-1.6 L0.2,-7 L-1.8,-7 Z", "#e0b13a"); tool("M-1.2,-7 L-0.4,-7 L-0.4,-14.4 L-1.2,-14.4 Z", steel);
        tool("M4.4,-1.6 L5.6,-9 L6.2,-9 L5.4,-1.6 Z M7.8,-1.6 L6.6,-9 L7.2,-9 L8.8,-1.6 Z", "#3a6fb0"); tool("M5.4,-9 L6,-15.4 L6.8,-15.4 L7.4,-9 Z", steel);
        tool("M11.2,-2 L13.4,-2 L13.4,-12.6 L11.2,-12.6 Z", "#2b2f33"); tool("M11.7,-12.6 L12.9,-12.6 L12.6,-17.6 L12,-17.6 Z", steel);
        return;
      }
      // rolled: hanging level below the fist by the strap loop
      el("path", { d: "M-1.6,0 L-3.4,5.4 M1.6,0 L3.4,5.4", stroke: INK, "stroke-width": 1.7, "stroke-linecap": "round" }, g);
      el("path", { d: "M-1.6,0 L-3.4,5.4 M1.6,0 L3.4,5.4", stroke: sc, "stroke-width": 0.8, "stroke-linecap": "round" }, g);
      const q = rollD([0, 8.4], [1, 0], 22, 3.1);
      el("path", { d: q.body, fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: q.end, fill: dk, stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: q.st, stroke: sc, "stroke-width": 1.1 }, g);
      el("path", { d: "M-8,6.6 L7,6.6", stroke: sh(c, 1.35), "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.8 }, g);
    };
    // cable reel: drum Ø ≈ 0.4 m (radius 11 units) between two flanges, an A-frame and a top carry handle. Origin = the handle.
    PROPS.cable_reel = (g, o) => {
      const G = el("g", {}, g), R = 11, cy = 15;
      el("path", { d: `M-1,${cy} L-9,${cy + 15} M1,${cy} L9,${cy + 15} M-11,${cy + 15} L-7,${cy + 15} M7,${cy + 15} L11,${cy + 15}`, stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round", fill: "none" }, G);
      el("path", { d: `M-1,${cy} L-9,${cy + 15} M1,${cy} L9,${cy + 15} M-11,${cy + 15} L-7,${cy + 15} M7,${cy + 15} L11,${cy + 15}`, stroke: "#c9ced2", "stroke-width": 1.2, "stroke-linecap": "round", fill: "none" }, G);
      el("circle", { cx: 0, cy, r: R + 1.4, fill: "#e0b13a", stroke: INK, "stroke-width": 1 }, G); // the near flange (yellow steel)
      el("circle", { cx: 0, cy, r: R - 0.6, fill: "#1e1f22", stroke: INK, "stroke-width": 0.8 }, G); // the wound cable
      let coil = ""; for (let k = 0; k < 4; k++) { const rr = R - 2.2 - k * 1.9; coil += ell(0, cy, rr, rr); }
      el("path", { d: coil, fill: "none", stroke: "#3a3d42", "stroke-width": 0.6 }, G);
      el("circle", { cx: 0, cy, r: 2.4, fill: "#8e959b", stroke: INK, "stroke-width": 0.8 }, G);
      el("path", { d: `M${-R * 0.7},${cy - R * 0.7} L0,0 L${R * 0.7},${cy - R * 0.7}`, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "round", fill: "none" }, G); // handle frame
      el("path", { d: `M${-R * 0.7},${cy - R * 0.7} L0,0 L${R * 0.7},${cy - R * 0.7}`, stroke: "#c9ced2", "stroke-width": 1, "stroke-linejoin": "round", fill: "none" }, G);
      el("path", { d: "M-2.6,-0.6 L2.6,-0.6", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, G);
      el("path", { d: `M${R - 0.6},${cy + 2} C${R + 3},${cy + 4} ${R + 4},${cy + 10} ${R + 2},${cy + 14}`, stroke: INK, "stroke-width": 2.2, fill: "none", "stroke-linecap": "round" }, G); // the free end of the cable
      el("path", { d: `M${R + 0.8},${cy + 12.6} L${R + 3.4},${cy + 15.2} L${R + 1},${cy + 16.4} Z`, fill: "#e0b13a", stroke: INK, "stroke-width": 0.7 }, G); // its plug
      if (o && o.floor) G.setAttribute("transform", `translate(0,${-(cy + 15)})`);
      if (o && o.shoulder) {
        g.__place = (J) => {
          const u = J.up, perp = [-u[1], u[0]], c = add(add(J.sh, mul(u, 9)), mul(perp, -6));
          G.setAttribute("transform", `translate(${P(c)}) rotate(${n2(Math.atan2(u[0], -u[1]) / D2R)}) translate(0,${-cy}) scale(0.9)`);
          return true;
        };
      }
    };
    PROPS.granules_tub = (g, o) => {
      el("path", { d: "M-5.6,4.6 C-5.6,-1 5.6,-1 5.6,4.6", fill: "none", stroke: INK, "stroke-width": 0.9 }, g);
      if (!(o && o.scoop === false)) {
        el("path", { d: "M1.2,6 L6.8,-1.6", stroke: INK, "stroke-width": 1.9, "stroke-linecap": "round" }, g);
        el("path", { d: "M1.2,6 L6.8,-1.6", stroke: "#3f86d0", "stroke-width": 1, "stroke-linecap": "round" }, g);
      }
      el("path", { d: "M-6.2,4.6 L6.2,4.6 L5.6,15.4 C5.6,16 -5.6,16 -5.6,15.4 Z", fill: "#f4f4f0", stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-6,6.6 L6,6.6", stroke: "#cfd3d6", "stroke-width": 0.7 }, g);
      el("ellipse", { cx: 0, cy: 4.6, rx: 6.2, ry: 1.3, fill: "#e3ecf2", stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: "M-3.6,4.4 l0.6,-0.4 M-1.4,4.9 l0.5,-0.3 M1.6,4.2 l0.6,0.3 M3.4,4.8 l0.4,-0.4", stroke: "#7fb6e0", "stroke-width": 0.6, "stroke-linecap": "round" }, g); // blue granules
      el("path", { d: "M-4,8 L-3.5,14", stroke: "#ffffff", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0.9 }, g);
    };
    PROPS.bin_bag = (g, o) => {
      const body = el("path", { fill: "#1d1e21", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g), hi = el("path", { fill: "none", stroke: "#4a4d54", "stroke-width": 0.7, "stroke-linecap": "round" }, g), neck = el("path", { fill: "#1d1e21", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), mouth = el("path", { fill: "#08090a", stroke: INK, "stroke-width": 0.7 }, g);
      const shape = (f, open) => {
        const w = 6 + 5 * f, h = 16 + 14 * f, top = open ? 3 : 4.6;
        body.setAttribute("d", `M-1.6,${top} C${n2(-w * 0.6)},${n2(top + 2)} ${n2(-w)},${n2(top + h * 0.4)} ${n2(-w * 0.9)},${n2(top + h * 0.82)} C${n2(-w * 0.8)},${n2(top + h)} ${n2(w * 0.8)},${n2(top + h)} ${n2(w * 0.9)},${n2(top + h * 0.82)} C${n2(w)},${n2(top + h * 0.4)} ${n2(w * 0.6)},${n2(top + 2)} 1.6,${top} Z`);
        hi.setAttribute("d", `M${n2(-w * 0.55)},${n2(top + h * 0.3)} C${n2(-w * 0.7)},${n2(top + h * 0.5)} ${n2(-w * 0.6)},${n2(top + h * 0.7)} ${n2(-w * 0.45)},${n2(top + h * 0.8)} M${n2(w * 0.2)},${n2(top + h * 0.25)} L${n2(w * 0.1)},${n2(top + h * 0.55)}`);
        if (open) { neck.setAttribute("d", "M-4.6,0.4 L4.6,0.4 L2,3.4 L-2,3.4 Z"); mouth.setAttribute("d", ell(0, 0.4, 4.4, 1.2)); }
        else { neck.setAttribute("d", "M-1.6,4.8 L-1,0.6 L-3,-1.4 L-0.4,-0.8 L0,-2.4 L0.6,-0.8 L3,-1.2 L1,0.6 L1.6,4.8 Z"); mouth.setAttribute("d", ""); }
      };
      shape(o && o.fill != null ? o.fill : 0.7, o && o.open);
      g.__place = (J, st) => { const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {}; shape(cur.fill != null ? clamp01(cur.fill) : 0.7, cur.open); return false; };
    };
    PROPS.bread_loaf = (g, o) => {
      el("path", { d: "M-6.6,0 C-7,-6.4 -3.6,-9.6 0,-9.6 C3.6,-9.6 7,-6.4 6.6,0 C4,1 -4,1 -6.6,0 Z", fill: "#c88a3e", stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-3.4,-7.4 L-1.6,-4.4 M0,-8.6 L1.6,-5.2 M3.2,-7.2 L4.4,-4.2", stroke: "#f0d39a", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
      el("path", { d: "M-5,-2 C-3,-0.8 3,-0.8 5,-2", stroke: "#9a6328", "stroke-width": 0.6, fill: "none" }, g);
      if (o && o.steam) {
        const W = [0, 1, 2].map((k) => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0 }, g));
        g.__tick = g.__tickFree = (t) => W.forEach((p, k) => {
          const u = ((t || 0) * 0.55 + k / 3) % 1, x = -3 + k * 3, y = -10.4 - u * 9, sw = Math.sin(u * 6 + k) * 1.4;
          p.setAttribute("d", `M${n2(x)},${n2(y)} c${n2(sw)},-1.4 ${n2(-sw)},-2.6 ${n2(sw * 0.6)},-4`); p.setAttribute("opacity", n2(0.75 * Math.sin(u * Math.PI)));
        });
        g.__tick(0);
      }
    };
    const tin0 = PROPS.tin;
    PROPS.tin = (g, o) => { if (!(o && o.color)) return tin0(g, o); el("rect", { x: -2.2, y: -2.6, width: 4.4, height: 5.4, rx: 0.6, fill: "#b9bec2", stroke: INK, "stroke-width": 0.7 }, g); el("rect", { x: -2.2, y: -1.2, width: 4.4, height: 2.6, fill: o.color }, g); };
    PROPS.peach_tin = (g) => {
      el("rect", { x: -2.6, y: -3.2, width: 5.2, height: 6.4, rx: 0.6, fill: "#c4c9cd", stroke: INK, "stroke-width": 0.75 }, g);
      el("rect", { x: -2.6, y: -1.9, width: 5.2, height: 3.8, fill: "#f2a65a" }, g);
      el("circle", { cx: 0.2, cy: 0, r: 1.2, fill: "#e8743a", stroke: "#a8501f", "stroke-width": 0.3 }, g); // a plain peach picture, no letters
      el("path", { d: "M-2.6,-1.9 L2.6,-1.9 M-2.6,1.9 L2.6,1.9", stroke: INK, "stroke-width": 0.4 }, g);
    };
    // plastic canteen chair (seat 0.45 m = 26 units, back 0.85 m): drawn standing (origin = the floor under its middle, seat front to
    // +x); held = the same drawing hung from the top of its back (the chair hangs / swings along the forearm, legs outward)
    const chairDraw = (G, c) => {
      const leg = "#9aa1a7";
      const legs = "M-11,-25 L-12.6,0 M11.4,-25 L12.4,0 M-8.6,-25 L-9.4,0 M8.8,-25 L9.6,0";
      el("path", { d: legs, stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round", fill: "none" }, G);
      el("path", { d: legs, stroke: leg, "stroke-width": 1.1, "stroke-linecap": "round", fill: "none" }, G);
      el("path", { d: "M-12.4,-24.6 L12.6,-24.6 C13.6,-24.6 13.8,-26.6 12.6,-27 L-10.4,-27.6 L-13.2,-46.4 C-13.4,-47.8 -15.8,-48 -16,-46.4 L-14.2,-27.2 C-14,-25.6 -13.6,-24.6 -12.4,-24.6 Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, G);
      el("path", { d: "M-15.4,-40 L-12.6,-40.4 M-15,-36.6 L-12.2,-37", stroke: sh(c, 0.7), "stroke-width": 0.8 }, G); // the grip slot in the back
      el("path", { d: "M-10,-26 L11,-26", stroke: sh(c, 1.35), "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.8 }, G);
    };
    PROPS.chair = (g, o) => {
      const c = (o && o.color) || "#2f7fc0", G = el("g", {}, g);
      chairDraw(G, c);
      if (!(o && o.stand)) G.setAttribute("transform", "translate(14.6,47.2)"); // the back's top rail in the fist
    };
    PROPS.champagne_bucket = (g, o) => {
      if (!(o && o.bottle === false)) {
        el("path", { d: "M1.6,-1 L3.8,-9 C4.2,-10.2 5.8,-10 5.6,-8.6 L4,0", fill: "#2f5a35", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
        el("path", { d: "M3.6,-9.4 L5.8,-9 L5.9,-10.6 L3.9,-11 Z", fill: "#d4a52a", stroke: INK, "stroke-width": 0.6 }, g); // gold foil
      }
      el("path", { d: "M-7,0.6 L7,0.6 L5.6,12.4 C5.4,13.4 -5.4,13.4 -5.6,12.4 Z", fill: "#cfd5da", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("ellipse", { cx: 0, cy: 0.6, rx: 7, ry: 1.4, fill: "#e8eef2", stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: "M-4.6,0.3 l1.4,-1.2 l1.4,0.9 Z M-1,0.8 l1.2,-1 l1,1 Z M2.6,0.2 l1.4,-0.8 l0.6,1.2 Z", fill: "#eaf6fb", stroke: "#8fb3c4", "stroke-width": 0.4 }, g); // ice
      el("path", { d: "M-4.6,3 L-3.8,11.4", stroke: "#ffffff", "stroke-width": 1, "stroke-linecap": "round", opacity: 0.9 }, g);
      el("path", { d: "M-7.6,3.6 a1.6,1.6 0 1,0 0.01,0 M7.6,3.6 a1.6,1.6 0 1,1 -0.01,0", fill: "none", stroke: INK, "stroke-width": 0.8 }, g); // ring handles
      el("path", { d: "M-6.8,2.6 L6.8,2.6", stroke: "#8e959b", "stroke-width": 0.6 }, g);
    };
    PROPS.joystick = (g) => {
      el("path", { d: "M-7,0 L7,0 L6,-4.4 L-6,-4.4 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1,-4.4 L-0.6,-10 M-0.6,-10 L-0.6,-10", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
      el("circle", { cx: -0.6, cy: -11, r: 1.8, fill: "#1d1e21", stroke: INK, "stroke-width": 0.7 }, g);
      el("circle", { cx: 4, cy: -5, r: 1.1, fill: "#d93a2c", stroke: INK, "stroke-width": 0.5 }, g);
      el("path", { d: "M-4.4,-4.6 L-2.6,-4.6", stroke: "#8fd18f", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
      el("path", { d: "M-7,-1.4 C-10,-1 -11,1.6 -13,2.4", stroke: INK, "stroke-width": 0.9, fill: "none", "stroke-linecap": "round" }, g);
    };
    const clip0 = PROPS.clipboard;
    PROPS.clipboard = (g, o) => {
      clip0(g, o);
      if (o && o.color) { const b = g.firstChild; if (b && b.setAttribute) b.setAttribute("fill", o.color); }
    };
    // sofa (the Sponsors' Box): a plain dark leather three-seater seen side-on / three-quarter (≈ 2 m long, 0.85 m tall: 114 × 49
    // units), origin = the floor under its middle, seat front to +x side… the long side faces us. A free `prop` (scale = the
    // figures' s there; `go` slides it — shoved by an actor in pose push; `rot` a little = one end jammed against a door), `color`.
    PROPS.sofa = (g, o) => {
      const c = (o && o.color) || "#3a2a24", dk = sh(c, 0.68), lt = sh(c, 1.5);
      el("path", { d: "M-50,0 L-50,-4 M50,0 L50,-4 M-44,0 L-44,-4 M44,0 L44,-4", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round" }, g); // short legs
      el("path", { d: "M-54,-4 L54,-4 L55,-22 L-55,-22 Z", fill: dk, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, g); // base
      el("path", { d: "M-52,-26 C-52,-46 -48,-49 -40,-49 L40,-49 C48,-49 52,-46 52,-26 Z", fill: c, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, g); // back
      for (const x of [-45, -15, 15]) el("path", { d: `M${x + 1},-21 L${x + 29},-21 C${x + 31},-21 ${x + 31},-29 ${x + 29},-29 L${x + 1},-29 C${x - 1},-29 ${x - 1},-21 ${x + 1},-21 Z`, fill: c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g); // seat cushions
      for (const sx of [-1, 1]) el("path", { d: `M${sx * 46},-4 L${sx * 46},-32 C${sx * 46},-37 ${sx * 57},-37 ${sx * 57},-32 L${sx * 57},-4 Z`, fill: c, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, g); // arms
      el("path", { d: "M-44,-44 C-20,-46.4 20,-46.4 44,-44 M-56,-31 C-55,-33 -53,-34 -50,-34", fill: "none", stroke: lt, "stroke-width": 1, "stroke-linecap": "round", opacity: 0.7 }, g);
      el("path", { d: "M-17,-48 L-17,-30 M17,-48 L17,-30", stroke: dk, "stroke-width": 0.9 }, g); // the back's panel seams
    };
    ["tool_roll", "cable_reel", "granules_tub", "bin_bag", "bread_loaf", "peach_tin", "champagne_bucket", "joystick"].forEach((k) => PROP_UPRIGHT.add(k));
    // ---- poses
    Object.assign(POSE, {
      // a flat thing clutched to the chest: hand 1 under its foot at the belly, the other forearm across it
      hold_chest: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [8.4, -64], elbow: "down" }, { ik: [6.4, -56.6], elbow: "down" }] }),
      // a megaphone (rot 180) / a mic / a cupped hand at the mouth
      megaphone_up: () => ({ lean: -2, ht: -3, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 8, e: 10 }, { ik: [10.6, -82.6], elbow: "down" }] }),
      // the dead reaching UP (packed on the seating bank, at a high window): arms raised high forward, head tipped back
      z_reach_up: () => ({ lean: 4, ht: -30, legs: [{ a: 8, k: 4 }, { a: -6, k: 2 }], arms: [{ a: 150, e: -14 }, { a: 136, e: -18 }] }),
      z_front_up: () => ({ view: "front", ht: -20, legs: [{ a: 7, k: 0 }, { a: 6, k: 2 }], arms: [{ a: 152, e: -10 }, { a: 160, e: -14 }] }),
    });
  }

  let H2_E024 = null;
  // ================================================================ H2-E024 (hunter, Wyke Castle, 2026-11-01)
  // THE ARCHERY KIT. Bows are props held in the BOW hand = hand / arm 0 (the front arm, toward the target); the string comes back
  // to the DRAW hand = hand 1. A bow draws itself in the figure frame (g.__place) from the pose's `bow` field (J.bow, blended
  // between poses): { aim: deg (+ = down, the arrow line), draw: 0..1 (1 = string at the draw hand), arrow: true (nocked on the
  // string), hand: deg (an arrow held in the draw hand at that angle — pulled from the quiver), block: 0..1 (held crossways in
  // both hands: the bow's axis runs from hand 0 to hand 1), cant: deg }. Props: compound_bow (the hero's: black riser, short
  // limbs, two cams, cables, a sight; `broken_string: true` = the Day-30 snap), longbow (Ansel's six-foot yew war bow, two-tone
  // stave), fishing_bow (a cheap recurve with a spool reel under the grip; `arrow: "fish"` = the heavy barbed arrow with its line
  // from the reel to the tip). `arrow: "hero"|"ansel"|"fish"` picks the nocked arrow (defaults: compound/fishing hero, longbow
  // ansel). Body: quiver (count, fletch, long), bow_slung. Arrows on the stage: stage.js OBJ arrow, step shoot, stuck arrows.
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E024 archery)".
  {
    const nrm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const rot90 = (v) => [v[1], -v[0]]; // arrow direction d → the bow's axis a ("up" when d points forward)
    const dirOf = (deg) => [Math.cos(deg * D2R), Math.sin(deg * D2R)];
    const angOf = (v) => Math.atan2(v[1], v[0]) / D2R;
    // ---- arrows: hero = black carbon shaft, orange vanes, a grey broadhead; ansel = a long pale wooden shaft, long white goose
    // feathers, a square iron bodkin; fish = a heavy white fibreglass shaft, no vanes, a barbed point (the line ties at the tip)
    const ARROW = {
      hero: { L: 33, shaft: "#1b1b1d", w: 0.95, fletch: "#ff6a13", fl: 5.2, fh: 1.75, head: "broad", headC: "#8e959b" },
      ansel: { L: 41, shaft: "#d8bf86", w: 1.15, fletch: "#f7f5ee", fl: 8.6, fh: 2.15, head: "bodkin", headC: "#4b4e52", outline: true },
      fish: { L: 35, shaft: "#f1efe6", w: 1.25, fletch: null, head: "barb", headC: "#c9ccd1", outline: true },
    };
    // an arrow from its nock N along d (units; k = scale): path strings + its tip
    function arrowD(N, d, sty, k) {
      const A = ARROW[sty] || ARROW.hero; k = k || 1;
      const a = rot90(d), at = (u, v) => [N[0] + (d[0] * u + a[0] * v) * k, N[1] + (d[1] * u + a[1] * v) * k];
      const L = A.L, hl = A.head === "barb" ? 3.6 : 3.2;
      const shaft = `M${P(at(0, 0))} L${P(at(L - hl * 0.6, 0))}`;
      let fl = "";
      if (A.fletch) {
        const f0 = 1.2, f1 = f0 + A.fl, h = A.fh;
        const vane = (s) => `M${P(at(f0, 0.25 * s))} L${P(at(f1, 0.25 * s))} L${P(at(f1 - 1, h * 0.55 * s))} C${P(at(f1 - A.fl * 0.4, h * s))} ${P(at(f0 + 0.6, h * 1.05 * s))} ${P(at(f0 - 0.2, h * 0.8 * s))} Z`;
        fl = vane(1) + " " + vane(-1);
      }
      const hd = A.head === "broad" ? `M${P(at(L - 3.2, 1))} L${P(at(L, 0))} L${P(at(L - 3.2, -1))} L${P(at(L - 2.5, 0))} Z`
        : A.head === "bodkin" ? `M${P(at(L - 3.6, 0.75))} L${P(at(L, 0))} L${P(at(L - 3.6, -0.75))} Z`
        : `M${P(at(L - 3.6, 0.5))} L${P(at(L, 0))} L${P(at(L - 3.6, -0.5))} Z M${P(at(L - 2.3, 0.45))} L${P(at(L - 3.8, 1.7))} L${P(at(L - 3.2, 0.5))} M${P(at(L - 2.3, -0.45))} L${P(at(L - 3.8, -1.7))} L${P(at(L - 3.2, -0.5))}`;
      const nock = `M${P(at(-0.7, 0.6))} L${P(at(0.3, 0))} L${P(at(-0.7, -0.6))}`;
      return { shaft, fl, hd, nock, tip: at(L, 0), A };
    }
    function arrowEls(g, sty) {
      const A = ARROW[sty] || ARROW.hero, o = { sty };
      o.ink = A.outline ? el("path", { fill: "none", stroke: INK, "stroke-width": A.w + 0.75, "stroke-linecap": "round" }, g) : null;
      o.shaft = el("path", { fill: "none", stroke: A.shaft, "stroke-width": A.w, "stroke-linecap": "round" }, g);
      o.fl = el("path", { fill: A.fletch || "none", stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round" }, g);
      o.hd = el("path", { fill: A.headC, stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
      o.nk = el("path", { fill: "none", stroke: sty === "ansel" ? "#efe8d4" : INK, "stroke-width": 0.6, "stroke-linecap": "round" }, g);
      return o;
    }
    function setArrow(o, N, d, k, show) {
      const els = [o.ink, o.shaft, o.fl, o.hd, o.nk];
      if (!show) { els.forEach((e) => e && e.setAttribute("d", "")); return null; }
      const D = arrowD(N, d, o.sty, k);
      if (o.ink) o.ink.setAttribute("d", D.shaft); o.shaft.setAttribute("d", D.shaft); o.fl.setAttribute("d", D.fl); o.hd.setAttribute("d", D.hd); o.nk.setAttribute("d", D.nock);
      return D;
    }
    // ---- bows (units: a person = 100; compound ≈ 0.8 m axle to axle, longbow ≈ 1.8 m, bowfishing recurve ≈ 1.1 m)
    const BOWS = {
      compound_bow: { kind: "compound", half: 21, riser: 11, bend0: 4, bendD: 3.2, color: "#1d1e21", string: "#e4dfcf", arrow: "hero" },
      longbow: { kind: "long", half: 50, bend0: 2.4, bendD: 12, color: "#dcb56e", belly: "#8a4f2a", string: "#efe6cc", arrow: "ansel" },
      fishing_bow: { kind: "recurve", half: 30, riser: 9, bend0: 2.2, bendD: 7.5, color: "#22382a", string: "#ece8dc", arrow: "hero", reel: true },
    };
    const MAXDRAW = 27;
    const restOff = (K) => K.bend0 + (K.kind === "compound" ? 1.7 : 0.4); // the string's rest line behind the grip
    // where the bow is now: grip G (hand 0), arrow direction d, axis a, nock N, pull 0..1, tips T1 (top) / T2
    function bowGeo(J, prop) {
      const K = BOWS[prop.type] || BOWS.compound_bow, B = J && J.bow;
      if (!J) { const d = [1, 0], a = rot90(d), G = [0, 0], N = add(G, mul(d, -restOff(K))); return { K, G, d, a, N, rest: N, pull: 0, T1: add(add(G, mul(a, K.half)), mul(d, -K.bend0)), T2: add(add(G, mul(a, -K.half)), mul(d, -K.bend0)), arrow: !!prop.nocked, hand: null, Hd: N }; }
      const G = J.hand[0], Hd = J.hand[1];
      let d;
      if (B && B.aim != null) d = dirOf(B.aim + (B.cant || 0));
      else { const fa = angOf(sub(G, J.elbow[0])); d = dirOf((fa - 90) * 0.35); } // carried: hangs about upright, swinging a little with the arm
      const draw = B ? clamp01(B.draw || 0) : 0, block = B ? clamp01(B.block || 0) : 0;
      if (draw > 0.001) d = nrm(lerpP(d, nrm(sub(G, Hd)), smooth(draw)));
      if (block > 0.001) { const ax = nrm(sub(Hd, G)); let db = [-ax[1], ax[0]]; if (db[0] < 0) db = [-db[0], -db[1]]; d = nrm(lerpP(d, db, smooth(block))); }
      const a = rot90(d), rest = add(G, mul(d, -restOff(K)));
      let N = rest, pull = 0;
      if (draw > 0.001 && !(prop.broken_string || prop.broken)) {
        let tgt = Hd; const v = sub(tgt, G), L0 = Math.hypot(v[0], v[1]), mx = MAXDRAW + restOff(K);
        if (L0 > mx) tgt = add(G, mul(v, mx / L0));
        N = lerpP(rest, tgt, smooth(draw));
        pull = clamp01((-((N[0] - G[0]) * d[0] + (N[1] - G[1]) * d[1]) - restOff(K)) / MAXDRAW);
      }
      const bend = K.bend0 + K.bendD * pull;
      return { K, G, d, a, N, rest, pull, T1: add(add(G, mul(a, K.half)), mul(d, -bend)), T2: add(add(G, mul(a, -K.half)), mul(d, -bend)), arrow: B ? !!B.arrow : !!prop.nocked, hand: B && B.hand != null ? B.hand : null, Hd };
    }
    function bowProp(type) {
      return (g, o) => {
        o = o || {};
        const K = BOWS[type], c = o.color || K.color;
        const ink = (w) => el("path", { fill: "none", stroke: INK, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        const col = (cc, w) => el("path", { fill: "none", stroke: cc, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        const E = { arrows: {} };
        E.line = K.reel ? el("path", { fill: "none", stroke: "#f4f2ea", "stroke-width": 0.4, opacity: 0.95 }, g) : null;
        E.string = el("path", { fill: "none", stroke: K.string, "stroke-width": 0.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        E.halves = el("path", { fill: "none", stroke: K.string, "stroke-width": 0.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        if (K.kind === "long") {
          E.stave = el("path", { fill: K.belly, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
          E.back = el("path", { fill: c, stroke: "none" }, g);
          E.wrap = el("path", { fill: "#3a2418", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g);
          E.horn = el("path", { fill: "#efe6d0", stroke: INK, "stroke-width": 0.4 }, g);
        } else {
          if (K.kind === "compound") E.cable = el("path", { fill: "none", stroke: "#5e6267", "stroke-width": 0.45 }, g);
          E.limbI = ink(K.kind === "compound" ? 3.6 : 3.3); E.limbC = col(c, K.kind === "compound" ? 2.1 : 1.9);
          E.riserI = ink(4.6); E.riserC = col(c, 3.1);
          if (K.kind === "compound") {
            E.cams = [0, 1].map(() => el("circle", { r: 2.4, fill: "#383b40", stroke: INK, "stroke-width": 0.7 }, g));
            E.axles = [0, 1].map(() => el("circle", { r: 0.6, fill: "#a7adb3" }, g));
            E.stabI = ink(1.9); E.stabC = col("#2c2e32", 1.1);
            E.sight = el("path", { fill: "#2a2c30", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
            E.pin = el("circle", { r: 0.55, fill: "#7cf04a" }, g);
          }
          if (K.reel) { E.mount = ink(1.2); E.reel = el("circle", { r: 3.2, fill: "#2b2d30", stroke: INK, "stroke-width": 0.6 }, g); E.spool = el("circle", { r: 2, fill: "#ece9df", stroke: "#9aa1a6", "stroke-width": 0.5 }, g); E.hub = el("circle", { r: 0.6, fill: "#2b2d30" }, g); }
        }
        E.flash = el("path", { fill: "#fff6c8", stroke: "#f0b43a", "stroke-width": 0.5, "stroke-linejoin": "round", opacity: 0 }, g);
        // the string, the nocked arrow, the line and the snap flash live in a front group that the figure moves to its very end
        // (over the head: the string touches the face, the vanes show beside the cheek); setProp removes it with the prop
        E.front = el("g", {}, g); for (const e of [E.line, E.string, E.halves, E.flash]) if (e) E.front.appendChild(e); g.__front = E.front;
        const arrowOf = (sty) => E.arrows[sty] || (E.arrows[sty] = arrowEls(E.front, sty));
        const render = (Gm, st) => {
          const pr = (st && st.prop) || o, t = (st && st.t) || 0, broken = !!(pr.broken_string || pr.broken);
          const { G, d, a, N, T1, T2 } = Gm, at = (p, u, v) => add(add(p, mul(d, u)), mul(a, v));
          let S1 = T1, S2 = T2;
          if (K.kind === "long") {
            const Q = sub(mul(G, 2), lerpP(T1, T2, 0.5)), back = [], belly = [], mid = [];
            for (let i = 0; i <= 20; i++) {
              const u = i / 20, p = add(add(mul(T1, (1 - u) * (1 - u)), mul(Q, 2 * (1 - u) * u)), mul(T2, u * u));
              const tg = nrm(add(mul(sub(Q, T1), 2 * (1 - u)), mul(sub(T2, Q), 2 * u))), nb = [-tg[1], tg[0]], w = 0.75 + 1.75 * Math.pow(Math.sin(Math.PI * u), 0.7);
              back.push(add(p, mul(nb, -w))); belly.push(add(p, mul(nb, w))); mid.push(add(p, mul(nb, w * 0.15)));
            }
            E.stave.setAttribute("d", `M${back.map(P).join(" L")} L${belly.slice().reverse().map(P).join(" L")} Z`);
            E.back.setAttribute("d", `M${back.map(P).join(" L")} L${mid.slice().reverse().map(P).join(" L")} Z`);
            E.wrap.setAttribute("d", `M${P(back[9])} L${P(back[11])} L${P(belly[11])} L${P(belly[9])} Z`);
            E.horn.setAttribute("d", [T1, T2].map((p) => ell(p[0], p[1], 0.9, 0.9)).join(" "));
          } else if (K.kind === "compound") {
            const P1 = at(G, 2.4, K.riser), P2 = at(G, 2.4, -K.riser);
            const rd = `M${P(P1)} L${P(at(G, 0.2, 3.2))} L${P(at(G, -1.1, 0))} L${P(at(G, 0.2, -3.2))} L${P(P2)}`;
            E.riserI.setAttribute("d", rd); E.riserC.setAttribute("d", rd);
            const ld = `M${P(P1)} Q${P(add(lerpP(P1, T1, 0.5), mul(d, 1.1)))} ${P(T1)} M${P(P2)} Q${P(add(lerpP(P2, T2, 0.5), mul(d, 1.1)))} ${P(T2)}`;
            E.limbI.setAttribute("d", ld); E.limbC.setAttribute("d", ld);
            [T1, T2].forEach((p, i) => { E.cams[i].setAttribute("cx", n2(p[0])); E.cams[i].setAttribute("cy", n2(p[1])); E.axles[i].setAttribute("cx", n2(p[0])); E.axles[i].setAttribute("cy", n2(p[1])); });
            S1 = at(T1, -1.7, 0.4); S2 = at(T2, -1.7, -0.4);
            E.cable.setAttribute("d", `M${P(at(T1, 1, -0.6))} Q${P(at(G, -2.6, 0))} ${P(at(T2, 1, 0.6))} M${P(at(T1, 0.4, -1.2))} Q${P(at(G, -3.4, 0))} ${P(at(T2, 0.4, 1.2))}`);
            const sd = `M${P(at(G, 1.2, -2.2))} L${P(at(G, 9.2, -2.2))}`; E.stabI.setAttribute("d", sd); E.stabC.setAttribute("d", sd);
            E.sight.setAttribute("d", `M${P(at(G, 1.4, 3.2))} L${P(at(G, 5.6, 3.2))} L${P(at(G, 5.6, 6.6))} L${P(at(G, 4.2, 6.6))} L${P(at(G, 4.2, 4.2))} L${P(at(G, 1.4, 4.2))} Z`);
            const pp = at(G, 4.9, 5.4); E.pin.setAttribute("cx", n2(pp[0])); E.pin.setAttribute("cy", n2(pp[1]));
          } else {
            const R1 = at(G, 0.8, K.riser), R2 = at(G, 0.8, -K.riser);
            const rd = `M${P(R1)} Q${P(at(G, -1.6, 0))} ${P(R2)}`; E.riserI.setAttribute("d", rd); E.riserC.setAttribute("d", rd);
            const limb = (R, T, s) => { const span = K.half - K.riser, bend = -((T[0] - G[0]) * d[0] + (T[1] - G[1]) * d[1]); return `M${P(R)} C${P(at(R, -bend * 0.55 - 1.2, s * span * 0.45))} ${P(at(T, 3.4, -s * 3.2))} ${P(T)}`; };
            const ld = limb(R1, T1, 1) + " " + limb(R2, T2, -1); E.limbI.setAttribute("d", ld); E.limbC.setAttribute("d", ld);
          }
          // the reel bolted under the grip (bowfishing): exposed for the line (g.__geo.reel)
          let RP = null;
          if (K.reel) { RP = at(G, 3.4, -5.4); E.mount.setAttribute("d", `M${P(at(G, 0.4, -2.4))} L${P(RP)}`); for (const e of [E.reel, E.spool, E.hub]) { e.setAttribute("cx", n2(RP[0])); e.setAttribute("cy", n2(RP[1])); } }
          // the string: tip → nock → tip (straight at rest); broken (Day 30) = two loose halves flicking off the tips, then hanging
          const snapT = pr.snapAt != null ? t - pr.snapAt : 99;
          if (broken) {
            E.string.setAttribute("d", "");
            const hl = K.half * 0.9, from = snapT < 0.3 ? lerpP(Gm.Hd || N, N, 0) : null;
            const half = (S, s) => { const hang = add(S, [s * 1.5 + 1.2 * Math.sin(t * 2.6 + s), hl]); if (snapT < 0.32) { const u = smooth(snapT / 0.32), whip = Math.sin(u * Math.PI) * 6; const e = lerpP(from || N, hang, u); return `M${P(S)} Q${P(add(lerpP(S, e, 0.5), mul(d, -whip)))} ${P(e)}`; } return `M${P(S)} Q${P(add(lerpP(S, hang, 0.5), [s * 1.2, 0]))} ${P(hang)}`; };
            E.halves.setAttribute("d", half(S1, 1) + " " + half(S2, -1));
          } else { E.halves.setAttribute("d", ""); E.string.setAttribute("d", Gm.pull > 0.005 ? `M${P(S1)} L${P(N)} L${P(S2)}` : `M${P(S1)} L${P(S2)}`); }
          if (snapT >= 0 && snapT < 0.12) { const c0 = N, r = 2.4 + 6 * (snapT / 0.12); let fd = ""; for (let i = 0; i < 16; i++) { const th = (i / 16) * Math.PI * 2, rr = i % 2 ? r * 0.38 : r; fd += (i ? " L" : "M") + P(add(c0, [Math.cos(th) * rr, Math.sin(th) * rr])); } E.flash.setAttribute("d", fd + " Z"); E.flash.setAttribute("opacity", n2(1 - snapT / 0.12)); } else E.flash.setAttribute("opacity", 0);
          // the nocked arrow (on the string, over the shelf above the grip) and an arrow held in the draw hand
          const sty = pr.arrow || K.arrow;
          for (const k in E.arrows) if (k !== sty) { setArrow(E.arrows[k], [0, 0], [1, 0], 1, false); }
          const onStr = Gm.arrow && !broken && !pr.empty, shelf = at(G, 0, 0.9), ad = Math.hypot(shelf[0] - N[0], shelf[1] - N[1]) > 3 ? nrm(sub(shelf, N)) : d;
          const AD = setArrow(arrowOf(sty), N, ad, 1, onStr);
          if (Gm.hand != null && !broken) { const hs = pr.handArrow || sty; E.hA = E.hA && E.hA.sty === hs ? E.hA : (E.hA && setArrow(E.hA, [0, 0], [1, 0], 1, false), arrowEls(E.front, hs)); setArrow(E.hA, Gm.Hd, dirOf(Gm.hand), 1, true); }
          else if (E.hA) setArrow(E.hA, [0, 0], [1, 0], 1, false);
          if (E.line) E.line.setAttribute("d", RP && onStr && sty === "fish" ? `M${P(RP)} Q${P(add(lerpP(RP, AD.tip, 0.5), [0, 1.2]))} ${P(AD.tip)}` : "");
          g.__geo = { G, d, a, N, reel: RP, tip: AD ? AD.tip : add(G, mul(d, 8)), pull: Gm.pull };
        };
        render(bowGeo(null, o), { prop: o });
        g.__place = (J, st) => { g.setAttribute("transform", ""); const FG = g.parentNode && g.parentNode.parentNode; if (FG && E.front.parentNode !== FG) FG.appendChild(E.front); render(bowGeo(J, (st && st.prop) || o), st || {}); return true; };
      };
    }
    PROPS.compound_bow = bowProp("compound_bow");
    PROPS.longbow = bowProp("longbow");
    PROPS.fishing_bow = bowProp("fishing_bow");
    // a single arrow held in the fist (forearm frame: nock behind the fist, point on along the forearm); `style`, `note: true` =
    // a white paper wrapped round the shaft and tied (the note on the white arrow, Day 25). As a free prop: origin = its middle.
    PROPS.arrow = (g, o) => {
      const sty = (o && o.style) || "hero", A = ARROW[sty] || ARROW.hero, e = arrowEls(g, sty);
      setArrow(e, [0, -A.L * 0.3], [0, 1], 1, true);
      if (o && o.note) { el("path", { d: `M-1.7,${n2(A.L * 0.18)} L1.7,${n2(A.L * 0.18 - 0.4)} L1.7,${n2(A.L * 0.42)} L-1.7,${n2(A.L * 0.42 + 0.4)} Z`, fill: "#f4f1e6", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g); el("path", { d: `M-1.8,${n2(A.L * 0.3)} L1.8,${n2(A.L * 0.3 - 0.2)}`, stroke: "#8a6a3a", "stroke-width": 0.5 }, g); }
    };
    PROPS.arrow_note = (g, o) => PROPS.arrow(g, { ...(o || {}), style: (o && o.style) || "ansel", note: true });
    // ---- quiver (body): a back quiver (default) or a hip quiver with the arrows' nocks + fletching sticking out. { type: "quiver",
    // count? (6: arrows visible; 0 = empty), fletch? (orange; Ansel "#f7f5ee"), long?: true (long goose feathers, pale shafts),
    // color? (#2a2522), at?: "back"|"hip" }. A stage actor field `quiver: n` (+ steps { t, quiver: n }) overrides the count; a `shoot`
    // step that nocks takes one out.
    BODY.quiver = {
      behind: true,
      // two sets: behind the body (side / front views) and over it (back view: the quiver lies on the back, toward us)
      make: (F, a, g) => {
        const set = (gg) => ({ strap: el("path", { fill: "none", stroke: a.strap || "#3a2f26", "stroke-width": 0.9, "stroke-linecap": "round" }, gg), shafts: el("path", { fill: "none", stroke: a.long ? "#d8bf86" : "#1b1b1d", "stroke-width": a.long ? 0.9 : 0.75, "stroke-linecap": "round" }, gg), fl: el("path", { fill: a.fletch || (a.long ? "#f7f5ee" : "#ff6a13"), stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round" }, gg), tube: el("path", { fill: a.color || "#2a2522", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, gg), rim: el("path", { fill: "none", stroke: shadeC(a.color || "#2a2522", 1.8), "stroke-width": 0.6 }, gg) });
        return { A: set(g), B: set(el("g", {}, F.g)) };
      },
      draw: (oo, J, a, st, F) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back", front = J.view === "front";
        const o = back ? oo.B : oo.A, off = back ? oo.A : oo.B;
        for (const k of ["strap", "shafts", "fl", "tube", "rim"]) off[k].setAttribute("d", "");
        let n = a.count ?? 6;
        if (F && F._quiverKeys) for (const [tt, v] of F._quiverKeys) if ((st && st.t != null ? st.t : 0) >= tt) n = v;
        n = Math.max(0, Math.min(9, Math.round(n)));
        const hip = a.at === "hip";
        let top, bot;
        if (hip) { top = add(add(J.hip, mul(u, 5)), mul(perp, side ? -5 : back ? 6 : -6)); bot = add(add(J.hip, mul(u, -15)), mul(perp, side ? -8.5 : back ? 6.5 : -6.5)); }
        else if (side) { top = add(add(J.sh, mul(u, 0.4)), mul(perp, -8)); bot = add(top, add(mul(u, -20), mul(perp, 10))); } // tilted up-back: the arrows rise behind the head
        else if (back) { top = add(add(J.sh, mul(u, 3.4)), mul(perp, 6.4)); bot = add(add(J.hip, mul(u, 3.5)), mul(perp, -4)); } // on the back, over the right shoulder
        else { top = add(add(J.sh, mul(u, 1.4)), mul(perp, -8.2)); bot = add(top, add(mul(u, -14), mul(perp, 6))); } // front: only the fletching over the shoulder
        const ax = nrm(sub(top, bot)), nx = [-ax[1], ax[0]], w = a.long ? 3.0 : 2.7;
        const q = (p, s) => add(p, mul(nx, s * w));
        o.tube.setAttribute("d", front && !hip ? "" : `M${P(q(top, -1))} L${P(q(top, 1))} L${P(q(bot, 1.05))} Q${P(add(bot, mul(ax, -2.6)))} ${P(q(bot, -1.05))} Z`);
        o.rim.setAttribute("d", front && !hip ? "" : `M${P(q(top, -1))} L${P(q(top, 1))}`);
        // the arrows: a small fan of nocks out of the mouth, fletching on top (a back quiver's arrows rise over the shoulder)
        const out = a.long ? 17 : 12.5, flL = a.long ? 7.4 : 4.6, flH = a.long ? 1.8 : 1.5;
        let sd = "", fd = "";
        for (let i = 0; i < n; i++) {
          const s = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, base = add(top, mul(nx, s * w * 0.7)), dir = nrm(add(ax, mul(nx, s * 0.16))), tip = add(base, mul(dir, out + (i % 2) * 1.4));
          sd += `M${P(base)} L${P(tip)} `;
          const dn = [-dir[1], dir[0]], f0 = add(tip, mul(dir, -0.8)), f1 = add(tip, mul(dir, -0.8 - flL));
          fd += `M${P(f0)} L${P(add(f0, mul(dn, flH)))} L${P(add(f1, mul(dn, flH * 0.5)))} L${P(f1)} Z M${P(f0)} L${P(add(f0, mul(dn, -flH)))} L${P(add(f1, mul(dn, -flH * 0.5)))} L${P(f1)} Z `;
        }
        o.shafts.setAttribute("d", sd); o.fl.setAttribute("d", fd);
        const sh0 = add(J.sh, mul(perp, side ? 1.6 : back ? 4 : -4)), hp = add(add(J.hip, mul(u, 4)), mul(perp, side ? 2 : back ? -5 : 5));
        o.strap.setAttribute("d", hip ? `M${P(add(J.hip, mul(perp, side ? -3 : -6)))} L${P(add(J.hip, mul(perp, side ? 3 : 6)))}` : `M${P(sh0)} L${P(hp)}`);
      },
    };
    // a bow carried across the back (Ansel's longbow "on his back"): { type: "bow_slung", bow: "longbow"|"compound_bow"|"fishing_bow" }
    // — hidden while that bow is in hand
    BODY.bow_slung = {
      behind: true,
      make: (F, a, g) => { const gg = el("g", {}, g); PROPS[a.bow || "longbow"](gg, { color: a.color }); return { g: gg, s: el("path", { fill: "none", stroke: "#3a2f26", "stroke-width": 0.8, "stroke-linecap": "round" }, g) }; },
      draw: (o, J, a, st, F) => {
        const held = F && F.prop && F.prop.type === (a.bow || "longbow");
        if (held) { o.g.setAttribute("opacity", 0); o.s.setAttribute("d", ""); return; }
        o.g.setAttribute("opacity", 1);
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", c = add(lerpP(J.sh, J.hip, 0.3), mul(perp, side ? -4.4 : 0));
        const tilt = Math.atan2(u[1], u[0]) / D2R + 90 + (J.view === "back" ? -24 : 24);
        o.g.setAttribute("transform", `translate(${P(c)}) rotate(${n2(tilt)})`);
        o.s.setAttribute("d", `M${P(add(J.sh, mul(perp, side ? 1.4 : 3.6)))} L${P(add(add(J.hip, mul(u, 6)), mul(perp, side ? 1 : -4)))}`);
      },
    };
    // ---- poses. A pose builder reproduces joints()' shoulder / head so the draw hand lands on the jaw (the anchor) and the bow
    // hand sits at arm's length ON the arrow line through it (the T-form). `aim` (deg, + = down) = the arrow line.
    function poseHead(lean, ht, bob) {
      const a = lean * D2R, up = [Math.sin(a), -Math.cos(a)], hip = [0, -(L.thigh + L.shin) + (bob || 0)], neck = add(hip, mul(up, L.torso)), sh = add(hip, mul(up, L.torso - 3)), c = add(neck, mul(up, L.head * 0.95)), ang = lean * 0.5 + (ht || 0);
      return { sh, c, at: (q) => { const r = ang * D2R; return add(c, [q[0] * Math.cos(r) - q[1] * Math.sin(r), q[0] * Math.sin(r) + q[1] * Math.cos(r)]); } };
    }
    const STANCE_BOW = [{ a: 13, k: 3 }, { a: -12, k: 2 }];
    const KNEEL_LEGS = [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    const aimOf = (arg, def) => (typeof arg === "number" ? arg : arg && typeof arg.aim === "number" ? arg.aim : def);
    function drawPose(o) {
      const aim = o.aim ?? 0;
      const lean = o.lean ?? (aim > 0 ? Math.min(30, aim * 0.55) : Math.max(-14, aim * 0.3));
      const ht = o.ht ?? aim * 0.72 - lean * 0.5;
      const H = poseHead(lean, ht, o.bob || 0), A = H.at(o.anchor || [-2.6, 8.8]), d = dirOf(aim), R = o.reach || 28.3;
      const w = sub(A, H.sh), wd = w[0] * d[0] + w[1] * d[1], disc = wd * wd - (w[0] * w[0] + w[1] * w[1]) + R * R;
      const Ld = Math.max(12, -wd + Math.sqrt(Math.max(0, disc))), B = add(A, mul(d, Ld));
      const h1 = o.loose ? H.at([-12.5, 2.4]) : o.half ? lerpP(B, A, o.half) : A;
      return { lean, ht, bob: o.bob || 0, legs: o.legs || STANCE_BOW, arms: [{ ik: B, elbow: "down" }, { ik: h1, elbow: o.elbow1 || "back" }],
        bow: { aim: aim + (o.loose ? 5 : 0), draw: o.loose ? 0 : o.half || 1, arrow: !o.loose }, ...(o.air ? { air: true } : {}) };
    }
    const nockAt = (G, aim) => add(G, mul(dirOf(aim), -4));
    Object.assign(POSE, {
      // the bow held low at the side, string toward the body, no arrow
      bow_rest: () => ({ lean: 2, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ ik: [10, -49], elbow: "down" }, { a: -6, e: 12 }], bow: { aim: 0, draw: 0, arrow: false } }),
      // the hunter's ready position: arrow nocked, bow low in front canted forward-down, the draw fingers on the string
      bow_ready: () => { const G = [13, -55], aim = 34; return { lean: 6, ht: 6, legs: STANCE_BOW, arms: [{ ik: G, elbow: "down" }, { ik: nockAt(G, aim), elbow: "down" }], bow: { aim, draw: 0, arrow: true } }; },
      // reaching back over the shoulder to the quiver: an arrow comes out in the draw hand (bow held at the side)
      bow_nock: () => ({ lean: 3, ht: -4, legs: STANCE_BOW, arms: [{ ik: [12, -57], elbow: "down" }, { ik: [-14, -86], elbow: "back" }], bow: { aim: 14, draw: 0, arrow: false, hand: -118 } }),
      // the arrow on the string, bow up in front, ready to draw
      bow_set: (arg) => { const aim = aimOf(arg, 6) * 0.6, G = [19, -67]; return { lean: 4, ht: 4, legs: STANCE_BOW, arms: [{ ik: G, elbow: "down" }, { ik: nockAt(G, aim), elbow: "back" }], bow: { aim, draw: 0, arrow: true } }; },
      // full draw: bow arm straight, draw hand anchored at the jaw, string to the face, elbow high behind. arg = aim (deg)
      bow_draw: (arg) => drawPose({ aim: aimOf(arg, 0) }),
      bow_hold: (arg) => drawPose({ aim: aimOf(arg, 0) }),
      // the release: the string snaps back, the arrow is gone, the draw hand flies back past the ear, the bow arm stays up
      bow_loose: (arg) => drawPose({ aim: aimOf(arg, 0), loose: true }),
      bow_draw_down: (arg) => drawPose({ aim: aimOf(arg, 40) }),
      bow_loose_down: (arg) => drawPose({ aim: aimOf(arg, 40), loose: true }),
      bow_draw_up: (arg) => drawPose({ aim: aimOf(arg, -45) }),
      bow_loose_up: (arg) => drawPose({ aim: aimOf(arg, -45), loose: true }),
      bow_draw_kneel: (arg) => drawPose({ aim: aimOf(arg, 0), bob: 20, legs: KNEEL_LEGS, lean: Math.max(0, aimOf(arg, 0) * 0.5) }),
      bow_loose_kneel: (arg) => drawPose({ aim: aimOf(arg, 0), bob: 20, legs: KNEEL_LEGS, lean: Math.max(0, aimOf(arg, 0) * 0.5), loose: true }),
      bow_set_kneel: (arg) => { const p = POSE.bow_set(arg); return { ...p, bob: 20, legs: KNEEL_LEGS, lean: 6 }; },
      // trying the war bow: the string only halfway, arms shaking (add a step tremble: 0.5)
      bow_half_draw: (arg) => drawPose({ aim: aimOf(arg, -4), half: 0.5 }),
      // Ansel's English longbow draw: to the ear, the body leaned into it, a high clout angle
      longbow_draw: (arg) => drawPose({ aim: aimOf(arg, -35), anchor: [-1.4, 3.4], lean: 7, ht: aimOf(arg, -35) * 0.25 - 3.5, legs: [{ a: 17, k: 4 }, { a: -16, k: 2 }], reach: 28.8 }),
      longbow_loose: (arg) => drawPose({ aim: aimOf(arg, -35), anchor: [-1.4, 3.4], lean: 7, ht: aimOf(arg, -35) * 0.25 - 3.5, legs: [{ a: 17, k: 4 }, { a: -16, k: 2 }], reach: 28.8, loose: true }),
      // the bow held crossways in both hands as a bar against a lunging dead (grip in hand 0, hand 1 on the upper limb)
      bow_block: () => ({ lean: 12, bob: 4, ht: -6, legs: [{ a: 22, k: 22 }, { a: -28, k: 4 }], arms: [{ ik: [21, -63], elbow: "down" }, { ik: [18, -87], elbow: "down" }], bow: { block: 1, draw: 0, arrow: false } }),
      // on his back in the heather, holding one off with the bow (like lie_back the actor's x is the feet end, head ≈ 75 units back)
      bow_draw_back: () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: -10, legs: [{ a: 34, k: 62 }, { a: 8, k: 14 }], arms: [{ ik: [25, -62], elbow: "down" }, { ik: [23, -84], elbow: "down" }], bow: { block: 1, draw: 0, arrow: false } }),
      // the dead pinned to a field gate by arrows: face-on, slumped, head lolled, knees giving (give expr eyes_closed + `arrows`)
      z_pinned: () => ({ view: "front", bob: 6, ht: 24, legs: [{ a: 9, k: 18 }, { a: 4, k: 24 }], arms: [{ a: 16, e: 12 }, { a: 28, e: -4 }] }),
      // a tree seat 8 m up: sitting with the back to the trunk, legs hanging; the actor's y = the SEAT (offWalk + a fixed s)
      tree_sit: () => ({ lean: -5, bob: 46, ht: 6, air: true, legs: [{ a: 82, k: 88 }, { a: 76, k: 92 }], arms: [{ a: 34, e: 52 }, { a: 38, e: 46 }] }),
      // hanging on the harness tether a metre below a slipped seat (the actor's y = the harness point at the waist)
      harness_hang: () => ({ lean: 14, bob: 46, ht: 8, air: true, legs: [{ a: 14, k: 22 }, { a: -2, k: 12 }], arms: [{ a: 74, e: 26 }, { a: 66, e: 32 }] }),
      // Dora under the sloping rope, hanging from her apron looped over it (actor y = the ROPE line; prop apron_loop in hand)
      apron_slide: () => ({ lean: 0, bob: 106, ht: -14, air: true, legs: [{ a: 22, k: 32 }, { a: 8, k: 26 }], arms: [{ ik: [-1.6, 6], elbow: "back" }, { ik: [1.6, 6], elbow: "fwd" }] }),
      // leaning far out over a battlement, reaching down for a wrist (add grip: { actor, at: "hand1" })
      lean_out_grab: () => ({ lean: 58, bob: 6, ht: 20, legs: [{ a: 6, k: 4 }, { a: -16, k: 2 }], arms: [{ a: 36, e: 6 }, { a: 22, e: 2 }] }),
      // abseiling down a wall to the right: feet on the wall, body leaning back, hands on the rope (actor y = the HIP point)
      abseil: () => ({ lean: -48, bob: 46, ht: -10, air: true, legs: [{ a: 84, k: 10 }, { a: 72, k: 22 }], arms: [{ ik: [9, -25], elbow: "down" }, { ik: [-6, 5], elbow: "back" }] }),
    });
    // the dead on the gate etc. look dead: expr eyes_closed works on the zombie face
    // ---- cycles
    // nock → set → draw → hold → loose in one go (cycle: { name: "bow_shoot", rate (cycles/s, ≈ 0.4), aim, kneel?: true }); the
    // release comes at 0.84 of the cycle (t0 + 0.84 / rate) — put the stage `arrow` object there (loose: false on it)
    CYCLE.bow_shoot = (ph, o) => {
      o = o || {}; const p = ((ph % 1) + 1) % 1, aim = o.aim ?? 0, kn = !!o.kneel;
      const K = [[0, kn ? { ...POSE.bow_set_kneel(aim), bow: { aim: 10, draw: 0, arrow: false } } : POSE.bow_rest()], [0.22, POSE.bow_nock()], [0.42, kn ? POSE.bow_set_kneel(aim) : POSE.bow_set(aim)],
        [0.6, kn ? POSE.bow_draw_kneel(aim) : drawPose({ aim })], [0.84, kn ? POSE.bow_draw_kneel(aim) : drawPose({ aim })], [0.9, kn ? POSE.bow_loose_kneel(aim) : drawPose({ aim, loose: true })], [1, kn ? POSE.bow_loose_kneel(aim) : drawPose({ aim, loose: true })]];
      let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
      const A = K[i][1], B = K[i + 1][1], u = smooth(clamp01((p - K[i][0]) / (K[i + 1][0] - K[i][0] || 1)));
      const JA = joints(A), JB = joints(B), Jm = blendJ(JA, JB, u);
      return { lean: lerp(A.lean || 0, B.lean || 0, u), ht: lerp(A.ht || 0, B.ht || 0, u), bob: lerp(A.bob || 0, B.bob || 0, u), legs: (u < 0.5 ? A : B).legs,
        arms: [{ ik: Jm.hand[0], elbow: "down" }, { ik: Jm.hand[1], elbow: "back" }], bow: Jm.bow };
    };
    // hanging on the harness, swinging gently (rate ≈ 0.5)
    CYCLE.harness_hang = (ph) => { const th = ph * 2 * Math.PI, p = POSE.harness_hang(); return { ...p, rot: 4 * Math.sin(th), pivot: [-2, 0], lean: p.lean + 2 * Math.sin(th + 0.6) }; };
    // stalking low behind a field wall: a deep crouch walk (gait "stalk")
    CYCLE.stalk = (ph) => { const th = ph * 2 * Math.PI; return { lean: 34, bob: 19 - 1.2 * Math.abs(Math.cos(th)), ht: 14, legs: [0, Math.PI].map((off) => ({ a: 13 * Math.sin(th + off) + 24, k: 50 + 18 * Math.max(0, Math.sin(th + off + 1.3)) })), arms: [{ a: 46, e: 30 }, { a: 34, e: 44 }] }; };
    // walking backwards down a wall on the rope (go down with cycle "abseil")
    CYCLE.abseil = (ph) => { const th = ph * 2 * Math.PI, p = POSE.abseil(), k = Math.max(0, Math.sin(th)); return { ...p, legs: [{ a: 84 - 10 * k, k: 10 + 30 * k }, { a: 72 + 6 * k, k: 22 - 8 * k }], lean: p.lean + 4 * k }; };

    // ---- other props
    // a burning torch (wooden shaft, pitch-wrapped head, a live flame on the figure clock): carried upright; add a glow (follow)
    PROPS.fire_torch = (g, o) => {
      el("path", { d: "M-0.9,7 L0.9,7 L1.2,-12 L-1.2,-12 Z", fill: "#7a4f2c", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.9,-11.4 L1.9,-11.4 L1.6,-15.6 L-1.6,-15.6 Z", fill: "#3a2a1e", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      const f1 = el("path", { fill: "#ff8a1e", stroke: "#d2451a", "stroke-width": 0.5, "stroke-linejoin": "round" }, g), f2 = el("path", { fill: "#ffe27a" }, g);
      const flame = (t) => { const w = Math.sin(t * 13) * 0.9 + Math.sin(t * 21 + 1) * 0.5, h = 9 + 1.6 * Math.sin(t * 17); f1.setAttribute("d", `M-2.6,-15.2 C-3.6,-18 -1.6,-20 ${n2(-0.6 + w * 0.4)},${n2(-15.6 - h)} C${n2(1.4 + w)},${n2(-19.6)} 3.6,-17.6 2.6,-15.2 Z`); f2.setAttribute("d", `M-1.2,-15.4 C-1.6,-17 -0.6,-18.4 ${n2(w * 0.3)},${n2(-15.8 - h * 0.55)} C${n2(0.8 + w * 0.5)},-18 1.8,-16.8 1.2,-15.4 Z`); };
      flame(0); g.__tick = flame; g.__tickFree = true;
    };
    PROP_UPRIGHT.add("fire_torch");
    // an iron nail (scratching the days on the wall: pose write_board), an iron poker (along the forearm), a hank of rope
    // hanging from the hand (the flag rope), a roll of white tape, iron keys on a big ring (held), a folding picnic chair
    PROPS.nail = (g) => { el("path", { d: "M-0.5,-2 L0.5,-2 L0.4,6.6 L0,7.8 L-0.4,6.6 Z", fill: "#55595e", stroke: INK, "stroke-width": 0.35 }, g); el("path", { d: "M-1.4,-2.4 L1.4,-2.4", stroke: "#3b3e42", "stroke-width": 0.9 }, g); };
    PROPS.poker = (g) => { el("path", { d: "M0,-3 L0,30 M0,30 L1.6,32.6 M0,27 C2.6,27 3.4,29 2.4,30.6", fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round" }, g); el("path", { d: "M0,-3 L0,30", stroke: "#4a4d50", "stroke-width": 1.2, "stroke-linecap": "round" }, g); el("path", { d: "M-1.6,-4.6 C-1.6,-6.6 1.6,-6.6 1.6,-4.6 L1,-2 L-1,-2 Z", fill: "#55595e", stroke: INK, "stroke-width": 0.6 }, g); };
    PROPS.rope_hank = (g, o) => { const c = (o && o.color) || "#c8b07a"; for (let i = 0; i < 4; i++) el("path", { d: ell(0, 7 + i * 0.6, 4.6 - i * 0.3, 7.4), fill: "none", stroke: INK, "stroke-width": 1.9 }, g); for (let i = 0; i < 4; i++) el("path", { d: ell(0, 7 + i * 0.6, 4.6 - i * 0.3, 7.4), fill: "none", stroke: c, "stroke-width": 1.1 }, g); el("path", { d: "M-1.6,-0.4 L1.6,-0.4 L1.6,1.4 L-1.6,1.4 Z", fill: shadeC(c, 0.7), stroke: INK, "stroke-width": 0.5 }, g); };
    PROPS.tape_roll = (g) => { el("circle", { cx: 0, cy: 2.2, r: 2.4, fill: "#f4f2ea", stroke: INK, "stroke-width": 0.6 }, g); el("circle", { cx: 0, cy: 2.2, r: 1.1, fill: "#c9b48a", stroke: INK, "stroke-width": 0.4 }, g); };
    PROPS.iron_keys = (g) => { el("circle", { cx: 0, cy: 2.4, r: 2.8, fill: "none", stroke: INK, "stroke-width": 1.5 }, g); el("circle", { cx: 0, cy: 2.4, r: 2.8, fill: "none", stroke: "#5a5d60", "stroke-width": 0.7 }, g); [[-1.6, 1], [0.4, 0], [2, -1]].forEach(([x, s]) => { el("path", { d: `M${x},5 L${x + s * 0.8},12.6 M${x + s * 0.8},11 L${x + s * 0.8 + 1.8},11 M${x + s * 0.8},12.6 L${x + s * 0.8 + 1.8},12.6`, fill: "none", stroke: "#3c3e41", "stroke-width": 1, "stroke-linecap": "round" }, g); el("circle", { cx: x, cy: 5.2, r: 0.9, fill: "none", stroke: "#3c3e41", "stroke-width": 0.8 }, g); }); };
    PROPS.picnic_chair = (g, o) => { const c = (o && o.color) || "#2f6a3a"; el("path", { d: "M-6,8 L6,-4 M6,8 L-6,-4 M-7,-4 L7,-4", fill: "none", stroke: "#8e959b", "stroke-width": 1.1, "stroke-linecap": "round" }, g); el("path", { d: "M-6.4,-4 L6.4,-4 L5.4,0.6 L-5.4,0.6 Z M-6,-4 L-5.4,-12 L5.4,-12 L6,-4", fill: c, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); };
    // a barrel of arrows (Pell's stock): free floor prop, origin = the floor under it, ≈ 0.75 m; `count` arrows standing in it
    // (default 16, orange fletching; `fletch`), `empty: true`; `spill` on its side is not drawn — tip it with rot
    PROPS.arrow_barrel = (g, o) => {
      o = o || {}; const n = o.empty ? 0 : o.count ?? 16, wood = o.color || "#8a5a32";
      for (let i = 0; i < n; i++) { const x = -7 + (14 * (i + 0.5)) / n + Math.sin(i * 2.3) * 0.8, h = 14 + (i % 3) * 1.6, lean = (x / 7) * 2.4; el("path", { d: `M${n2(x)},-25 L${n2(x + lean)},${n2(-25 - h)}`, stroke: "#1b1b1d", "stroke-width": 0.75, "stroke-linecap": "round" }, g); const tx = x + lean, ty = -25 - h; el("path", { d: `M${n2(tx)},${n2(ty + 0.6)} L${n2(tx - 1.5)},${n2(ty + 1.2)} L${n2(tx - 1.2)},${n2(ty + 5.4)} L${n2(tx)},${n2(ty + 5)} L${n2(tx + 1.2)},${n2(ty + 5.4)} L${n2(tx + 1.5)},${n2(ty + 1.2)} Z`, fill: o.fletch || "#ff6a13", stroke: INK, "stroke-width": 0.3, "stroke-linejoin": "round" }, g); }
      el("path", { d: "M-9,0 C-10.6,-8 -10.6,-17 -9,-25 L9,-25 C10.6,-17 10.6,-8 9,0 Z", fill: wood, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-4.6,-25 C-5.2,-17 -5.2,-8 -4.6,0 M0,-25 L0,0 M4.6,-25 C5.2,-17 5.2,-8 4.6,0", fill: "none", stroke: shadeC(wood, 0.7), "stroke-width": 0.6 }, g);
      el("path", { d: "M-9.8,-20 C-3,-21 3,-21 9.8,-20 M-9.8,-5 C-3,-6 3,-6 9.8,-5", fill: "none", stroke: "#3c3e41", "stroke-width": 1.4 }, g);
      el("path", { d: ell(0, -25, 9, 1.6), fill: o.empty ? "#2a2018" : shadeC(wood, 0.55), stroke: INK, "stroke-width": 0.8 }, g);
    };
    // the stalker's kit: a bundle of climbing straps + a harness (held), a folded tree seat (held / free on a hook)
    PROPS.harness_bundle = (g) => { el("path", { d: "M0,0 C-4,4 -5,10 -2,14 C1,17 5,13 3,9 C1,5 -3,8 -2,12 M0,0 C3,5 5,9 4,15", fill: "none", stroke: INK, "stroke-width": 1.9, "stroke-linecap": "round" }, g); el("path", { d: "M0,0 C-4,4 -5,10 -2,14 C1,17 5,13 3,9 C1,5 -3,8 -2,12 M0,0 C3,5 5,9 4,15", fill: "none", stroke: "#2b2f2a", "stroke-width": 1, "stroke-linecap": "round" }, g); el("path", { d: "M-1.4,5.4 L1.4,5.4 L1.4,7.2 L-1.4,7.2 Z M2.6,11 L5,11 L5,12.6 L2.6,12.6 Z", fill: "#9aa1a6", stroke: INK, "stroke-width": 0.4 }, g); };
    PROPS.tree_seat_prop = (g) => { el("path", { d: "M-6,10 L6,10 L6,12 L-6,12 Z", fill: "#2e3230", stroke: INK, "stroke-width": 0.7 }, g); el("path", { d: "M-5,10 L-1,0 M5,10 L1,0 M-1,0 L1,0", fill: "none", stroke: "#55595e", "stroke-width": 0.9 }, g); };
    // Dora's apron taken off and looped over the rope: a white band from hand 0 up over the rope and down to hand 1 (figure frame)
    PROPS.apron_loop = (g, o) => {
      const c = (o && o.color) || "#f6f4ee", i = el("path", { fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), b = el("path", { fill: "none", stroke: c, "stroke-width": 2.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      const put = (h0, h1) => { const top = Math.min(h0[1], h1[1]) - 7.4, m = (h0[0] + h1[0]) / 2, d = `M${P(h0)} C${n2(h0[0] - 2.4)},${n2(top)} ${n2(m - 1)},${n2(top - 1.2)} ${n2(m)},${n2(top - 1.2)} C${n2(m + 1)},${n2(top - 1.2)} ${n2(h1[0] + 2.4)},${n2(top)} ${P(h1)}`; i.setAttribute("d", d); b.setAttribute("d", d); };
      put([-1.6, 6], [1.6, 6]);
      g.__place = (J) => { g.setAttribute("transform", ""); put(J.hand[0], J.hand[1]); return true; };
    };
    ["rope_hank", "tape_roll", "iron_keys", "harness_bundle", "tree_seat_prop"].forEach((k) => PROP_UPRIGHT.add(k));

    // ---- body items
    const thick2 = (g, c, wi, wc) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: c, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
    const setD2 = (o, d) => { o.ink.setAttribute("d", d); o.col.setAttribute("d", d); };
    // white tape round the draw-hand fingers (Day 27–30): { type: "finger_tape", hand?: 1 }
    BODY.finger_tape = {
      over: true,
      make: (F, a, g) => ({ t: el("path", { fill: a.color || "#f6f4ee", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g), l: el("path", { fill: "none", stroke: "#b9b4a6", "stroke-width": 0.4 }, g) }),
      draw: (o, J, a) => { const i = a.hand ?? 1, h = J.hand[i], e = J.elbow[i], f = nrm(sub(h, e)), n = [-f[1], f[0]], c = add(h, mul(f, 1.4)), q = (u, v) => P(add(add(c, mul(f, u)), mul(n, v))); o.t.setAttribute("d", `M${q(-1.6, -1.5)} L${q(1.8, -1.5)} Q${q(3, 0)} ${q(1.8, 1.5)} L${q(-1.6, 1.5)} Z`); o.l.setAttribute("d", `M${q(-0.2, -1.5)} L${q(-0.2, 1.5)} M${q(1.2, -1.5)} L${q(1.2, 1.5)}`); },
    };
    // a cloth wrap round a hand: { type: "hand_wrap", hand?: 1 | 0 | "both", color?, stain?: "#b0302a" (a red-stained patch: the
    // bleeding hand — cartoon, mild), drip?: true (a couple of small red drops falling from it, on the figure clock) }
    BODY.hand_wrap = {
      over: true,
      make: (F, a, g) => ({ w: [0, 1].map(() => el("path", { fill: a.color || "#efe9dc", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g)), s: [0, 1].map(() => el("path", { fill: a.stain || "none", stroke: "none" }, g)), d: [0, 1, 2, 3].map(() => el("path", { fill: a.stain || "#b0302a", stroke: "none", opacity: 0 }, g)) }),
      draw: (o, J, a, st) => {
        const hs = a.hand === "both" ? [0, 1] : [a.hand ?? 1], t = (st && st.t) || 0;
        [0, 1].forEach((k) => {
          const i = hs[k];
          if (i == null) { o.w[k].setAttribute("d", ""); o.s[k].setAttribute("d", ""); return; }
          const h = J.hand[i], e = J.elbow[i], f = nrm(sub(h, e)), n = [-f[1], f[0]], q = (u, v) => P(add(add(h, mul(f, u)), mul(n, v)));
          o.w[k].setAttribute("d", `M${q(-3.4, -1.9)} L${q(1.6, -2.3)} Q${q(3.4, 0)} ${q(1.6, 2.3)} L${q(-3.4, 1.9)} Z M${q(-1.6, -2.1)} L${q(-1.6, 2.1)}`);
          o.s[k].setAttribute("d", a.stain ? `M${q(0.4, -1.6)} Q${q(2.6, -0.4)} ${q(1.2, 1.8)} Q${q(-0.4, 0.6)} ${q(0.4, -1.6)} Z` : "");
        });
        o.d.forEach((p, j) => {
          if (!a.drip || !a.stain) { p.setAttribute("opacity", 0); return; }
          const i = hs[j % hs.length], h = J.hand[i], ph = (((t * 0.9 + j * 0.47) % 1) + 1) % 1, y = h[1] + 2.6 + ph * 13, x = h[0] + 0.6 + (j % 2) * 0.8;
          if (j >= 2 && hs.length < 2) { p.setAttribute("opacity", 0); return; }
          p.setAttribute("d", `M${n2(x)},${n2(y - 1.1)} C${n2(x + 0.6)},${n2(y - 0.2)} ${n2(x + 0.7)},${n2(y + 0.5)} ${n2(x)},${n2(y + 0.8)} C${n2(x - 0.7)},${n2(y + 0.5)} ${n2(x - 0.6)},${n2(y - 0.2)} ${n2(x)},${n2(y - 1.1)} Z`);
          p.setAttribute("opacity", n2(ph < 0.85 ? 0.95 : (1 - ph) / 0.15 * 0.95));
        });
      },
    };
    // Hugh's chain mail: a mid-grey mail shirt (a hauberk) to the upper thigh with long sleeves, a very fine ring texture (solid at a
    // distance), the red tunic's hem showing below it. { type: "chain_mail", color? (#8d939a), tunic? (#a8302a), broad?: true }
    BODY.chain_mail = {
      make: (F, a, g) => {
        const c = a.color || "#8d939a", id = "cm" + hash(F.id + ":mail").toString(36);
        const defs = el("defs", {}, g), pat = el("pattern", { id, patternUnits: "userSpaceOnUse", width: 1.7, height: 1.3 }, defs);
        el("path", { d: "M0.15,0.35 A0.7,0.55 0 0,0 1.55,0.35 M-0.7,1 A0.7,0.55 0 0,0 0.7,1 M1,1 A0.7,0.55 0 0,0 2.4,1", fill: "none", stroke: shadeC(c, 0.62), "stroke-width": 0.22 }, pat);
        const hem = el("path", { fill: a.tunic || "#a8302a", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), torso = el("path", { fill: c, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), tex = el("path", { fill: `url(#${id})`, stroke: "none", opacity: 0.85 }, g);
        return { hem, torso, tex, sleeves: [thick2(g, c, 6.6, 4.4), thick2(g, c, 6.6, 4.4)], sTex: [0, 1].map(() => el("path", { fill: "none", stroke: `url(#${id})`, "stroke-width": 4.2, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.85 }, g)) };
      },
      draw: (o, J, a) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", k = a.broad ? 1.12 : 1;
        const w1 = (side ? 4.6 : 7) * k, w2 = (side ? 5.2 : 7.4) * k, top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, -6));
        const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
        const td = `M${P(tl)} Q${P(add(top, mul(u, 1.4)))} ${P(tr)} L${P(br)} L${P(bl)} Z`;
        o.torso.setAttribute("d", td); o.tex.setAttribute("d", td);
        // the tunic hem below the mail, following the legs a little
        const s0 = lerpP(J.hip, J.knee[0], 0.62), s1 = lerpP(J.hip, J.knee[1], 0.62), mid = lerpP(s0, s1, 0.5), hw = Math.max(w2 + 0.8, Math.abs((s0[0] - s1[0]) * perp[0] + (s0[1] - s1[1]) * perp[1]) / 2 + 3.4);
        o.hem.setAttribute("d", `M${P(add(bot, mul(perp, -w2 + 0.4)))} L${P(add(bot, mul(perp, w2 - 0.4)))} L${P(add(mid, mul(perp, hw)))} L${P(add(mid, mul(perp, -hw)))} Z`);
        [0, 1].forEach((i) => { const s0q = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75)), d = `M${P(s0q)} L${P(lerpP(J.sh, J.elbow[i], 0.98))} L${P(lerpP(J.elbow[i], J.hand[i], 0.8))}`; setD2(o.sleeves[i], d); o.sTex[i].setAttribute("d", d); });
      },
    };
    // a falconer's long tan leather gauntlet on hand 0 (the bird hand) to mid-forearm: { type: "falconer_glove", hand?: 0, color? }
    BODY.falconer_glove = {
      over: true,
      make: (F, a, g) => ({ s: thick2(g, a.color || "#b98a52", 5.6, 4.2), cuff: el("path", { fill: a.color || "#b98a52", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), h: el("circle", { r: 2.5, fill: a.color || "#b98a52", stroke: INK, "stroke-width": 0.8 }, g) }),
      draw: (o, J, a) => { const i = a.hand ?? 0, h = J.hand[i], e = J.elbow[i], p0 = lerpP(e, h, 0.3), f = nrm(sub(h, e)), n = [-f[1], f[0]]; setD2(o.s, `M${P(p0)} L${P(h)}`); const q = (p, u, v) => P(add(add(p, mul(f, u)), mul(n, v))); o.cuff.setAttribute("d", `M${q(p0, -1.4, -3.4)} L${q(p0, 1.6, -2.6)} L${q(p0, 1.6, 2.6)} L${q(p0, -1.4, 3.4)} Z`); o.h.setAttribute("cx", n2(h[0])); o.h.setAttribute("cy", n2(h[1])); },
    };
    // a big old iron key ring on the belt (Bryony, the custodian): { type: "iron_keys", color? }
    BODY.iron_keys = {
      over: true,
      make: (F, a, g) => ({ r: el("circle", { r: 3.3, fill: "none", stroke: INK, "stroke-width": 1.6 }, g), r2: el("circle", { r: 3.3, fill: "none", stroke: a.color || "#5a5d60", "stroke-width": 0.7 }, g), k: el("path", { fill: "none", stroke: "#3c3e41", "stroke-width": 1.05, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", c = add(add(J.hip, mul(u, -2)), mul(perp, side ? 1.4 : 5.8));
        for (const e of [o.r, o.r2]) { e.setAttribute("cx", n2(c[0])); e.setAttribute("cy", n2(c[1])); }
        let d = "";
        [[-1.8, -0.5], [0.2, 0.1], [2, 0.6]].forEach(([x, s]) => { const a0 = add(c, [x, 3]), b0 = add(c, [x + s * 1.6, 11.4]); d += `M${P(add(a0, [0, -0.6]))} a0.9,0.9 0 1,0 0.01,0 M${P(a0)} L${P(b0)} M${P(add(b0, [0, -1.6]))} l1.6,0 M${P(b0)} l1.6,0 `; });
        o.k.setAttribute("d", d);
      },
    };
    // a wedding ring on a thin cord round the neck (Dora): { type: "ring_cord", color? (gold), cord? }
    BODY.ring_cord = {
      over: true,
      make: (F, a, g) => ({ c: el("path", { fill: "none", stroke: a.cord || "#4a3a2a", "stroke-width": 0.5 }, g), r: el("circle", { r: 1.2, fill: "none", stroke: a.color || "#d4a017", "stroke-width": 0.75 }, g) }),
      draw: (o, J) => { const n = J.neck; if (J.view === "back") { o.c.setAttribute("d", `M${P(add(n, [-3.6, 0.4]))} Q${P(add(n, [0, -1.4]))} ${P(add(n, [3.6, 0.4]))}`); o.r.setAttribute("opacity", 0); return; } const tip = add(J.sh, [J.view === "side" ? 2.4 : 0, 8.2]); o.c.setAttribute("d", `M${P(add(n, [-3.2, 0.6]))} L${P(tip)} L${P(add(n, [3.2, 0.6]))}`); o.r.setAttribute("opacity", 1); o.r.setAttribute("cx", n2(tip[0])); o.r.setAttribute("cy", n2(tip[1] + 1.2)); },
    };
    // a plump front (Dora): a round belly over the torso in the dress colour — list it BEFORE the apron (dress, belly, apron): a round
    // lilac middle with the white apron over it (side view: the bulge stays behind the apron front). { type: "belly", color, size? (1) }
    BODY.belly = {
      make: (F, a, g) => ({ b: el("path", { fill: a.color || "#f6f4ee", stroke: INK, "stroke-width": 1.2 }, g) }),
      draw: (o, J, a) => {
        if (J.view === "back") { o.b.setAttribute("d", ""); return; }
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", k = a.size || 1, c = add(lerpP(J.sh, J.hip, 0.62), mul(perp, side ? 1.2 : 0));
        const rx = (side ? 6.4 : 8.4) * k, ry = 9.4 * k, ang = Math.atan2(u[1], u[0]) / D2R + 90, r = ang * D2R, pt = (x, y) => P(add(c, [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]));
        o.b.setAttribute("d", `M${pt(-rx, 0)} A${n2(rx)},${n2(ry)} ${n2(ang)} 1,0 ${pt(rx, 0)} A${n2(rx)},${n2(ry)} ${n2(ang)} 1,0 ${pt(-rx, 0)} Z`);
      },
    };
    // the demo stalker's ghillie suit: shaggy strips over the whole body (torso, arms, legs) — standing it is a walking bush,
    // lying (lie_front) a heap of grass. { type: "ghillie_suit", color? (#6b7238), tuft? } + headwear ghillie_hood
    BODY.ghillie_suit = {
      over: true,
      make: (F, a, g) => { const c = a.color || "#6b7238"; return { m: thick2(g, c, 12.5, 10.6), t: el("path", { fill: "none", stroke: a.tuft || "#8d8f4c", "stroke-width": 1.1, "stroke-linecap": "round" }, g), t2: el("path", { fill: "none", stroke: shadeC(c, 0.72), "stroke-width": 1.1, "stroke-linecap": "round" }, g) }; },
      draw: (o, J) => {
        const segs = [[J.hip, J.neck], [J.sh, J.elbow[0]], [J.elbow[0], J.hand[0]], [J.sh, J.elbow[1]], [J.elbow[1], J.hand[1]], [J.hip, J.knee[0]], [J.knee[0], J.foot[0]], [J.hip, J.knee[1]], [J.knee[1], J.foot[1]]];
        setD2(o.m, `M${P(J.hip)} L${P(J.neck)} M${P(J.sh)} L${P(J.elbow[0])} L${P(lerpP(J.elbow[0], J.hand[0], 0.8))} M${P(J.sh)} L${P(J.elbow[1])} L${P(lerpP(J.elbow[1], J.hand[1], 0.8))} M${P(J.hip)} L${P(J.knee[0])} L${P(lerpP(J.knee[0], J.foot[0], 0.9))} M${P(J.hip)} L${P(J.knee[1])} L${P(lerpP(J.knee[1], J.foot[1], 0.9))}`);
        let d1 = "", d2 = "";
        segs.forEach(([p, q], si) => { const v = sub(q, p), Lq = Math.hypot(v[0], v[1]) || 1, f = [v[0] / Lq, v[1] / Lq], n = [-f[1], f[0]], m = Math.max(2, Math.round(Lq / 3.4)); for (let k = 0; k <= m; k++) { const c = lerpP(p, q, k / m), s = (k + si) % 2 ? 1 : -1, len = 3 + ((k * 7 + si * 3) % 5) * 0.5, b = add(c, mul(n, s * 4.4)), e = add(add(b, mul(n, s * len)), mul(f, 1.2 * Math.sin(k + si))); const seg2 = `M${P(b)} L${P(e)} `; if ((k + si) % 3) d1 += seg2; else d2 += seg2; } });
        o.t.setAttribute("d", d1); o.t2.setAttribute("d", d2);
      },
    };
    // a full-body safety harness (tree stand): shoulder straps, a waist belt and leg loops in one dark colour; the tether
    // itself is the stage object tree_seat. { type: "harness", color? (#2b2b2b) }
    BODY.harness = {
      over: true,
      make: (F, a, g) => ({ s: el("path", { fill: "none", stroke: a.color || "#262826", "stroke-width": 1.15, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), b: el("path", { fill: "#9aa1a6", stroke: INK, "stroke-width": 0.35 }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", w = side ? 3.4 : 5.6, c = lerpP(J.sh, J.hip, 0.42), wb = add(J.hip, mul(u, 3));
        const lk = (i) => lerpP(J.hip, J.knee[i], 0.28);
        let d = side ? `M${P(add(J.sh, mul(perp, 2.6)))} L${P(add(c, mul(perp, 3.6)))} L${P(add(wb, mul(perp, 4)))} M${P(add(J.sh, mul(perp, -2.2)))} L${P(add(wb, mul(perp, -4)))}` : `M${P(add(J.sh, mul(perp, -2.6)))} L${P(add(c, mul(perp, -1.2)))} L${P(add(wb, mul(perp, -w)))} M${P(add(J.sh, mul(perp, 2.6)))} L${P(add(c, mul(perp, 1.2)))} L${P(add(wb, mul(perp, w)))} M${P(add(c, mul(perp, -1.4)))} L${P(add(c, mul(perp, 1.4)))}`;
        d += ` M${P(add(wb, mul(perp, -w - 0.6)))} L${P(add(wb, mul(perp, w + 0.6)))}`;
        for (const i of [0, 1]) { const p = lk(i); d += ` M${P(add(p, [-2.6, -0.6]))} Q${P(add(p, [0, 2.2]))} ${P(add(p, [2.6, -0.6]))}`; }
        o.s.setAttribute("d", d);
        const bp = add(c, mul(perp, side ? 3.6 : 0)); o.b.setAttribute("d", `M${n2(bp[0] - 0.9)},${n2(bp[1] - 0.7)} l1.8,0 l0,1.4 l-1.8,0 Z`);
      },
    };
    // a gutted red-deer hind carried over the shoulders (Day 23): { type: "deer_shoulders", color? }
    BODY.deer_shoulders = {
      over: true,
      make: (F, a, g) => ({ legs: el("path", { fill: "none", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g), b: el("path", { fill: a.color || "#8a5232", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g), h: el("path", { fill: a.color || "#8a5232", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", c = add(add(J.sh, mul(u, 0.6)), mul(perp, side ? -1.5 : 0)), L2 = side ? 17 : 9;
        const q = (x, y) => P(add(add(c, mul(perp, x)), mul(u, y)));
        o.b.setAttribute("d", `M${q(-L2, -1)} C${q(-L2, 5.6)} ${q(L2, 5.6)} ${q(L2, 0)} C${q(L2, -6.2)} ${q(-L2, -6.2)} ${q(-L2, -1)} Z`);
        o.legs.setAttribute("d", side ? `M${q(L2 - 3, -1)} L${q(L2 - 1, -15)} M${q(L2 - 5, -1)} L${q(L2 - 4, -14)} M${q(-L2 + 3, -1)} L${q(-L2 + 2, -16)} M${q(-L2 + 5, -1)} L${q(-L2 + 5.6, -15)}` : `M${q(-6, -2)} L${q(-7, -14)} M${q(6, -2)} L${q(7, -14)}`);
        o.h.setAttribute("d", side ? `M${q(L2, -1)} C${q(L2 + 3.4, -2)} ${q(L2 + 4.4, -7)} ${q(L2 + 3.6, -10)} C${q(L2 + 2, -10.4)} ${q(L2 + 1.4, -7)} ${q(L2 - 1, -3)} Z` : "");
      },
    };
    // ---- headwear / facewear / hair
    // the ghillie hood: the plain hood + shaggy tufts (list the same colour as the suit)
    HEADWEAR.ghillie_hood = {
      side: HEADWEAR.hood.side + " M-4,-14 L-2.4,-18.4 L-0.6,-14.4 Z M-9.4,-11.4 L-12.6,-14.6 L-7,-13.6 Z M-13,-6.4 L-17,-7 L-13.8,-2.6 Z M2.8,-14 L5,-17.6 L5.6,-13 Z M-13.2,1 L-16.8,2.6 L-12.6,4.4 Z",
      front: HEADWEAR.hood.front + " M-5.4,-13.6 L-3.6,-17.8 L-1.6,-14.4 Z M-1.8,-14.6 L0,-19 L1.8,-14.6 Z M1.6,-14.4 L3.6,-17.8 L5.4,-13.6 Z M-11.6,-8 L-15.8,-9.4 L-13,-4.6 Z M11.6,-8 L15.8,-9.4 L13,-4.6 Z",
      back: HEADWEAR.hood.back + " M-5.4,-13.6 L-3.6,-17.8 L-1.6,-14.4 Z M-1.8,-14.6 L0,-19 L1.8,-14.6 Z M1.6,-14.4 L3.6,-17.8 L5.4,-13.6 Z M-12,-6 L-16,-7.4 L-13.2,-2.6 Z M12,-6 L16,-7.4 L13.2,-2.6 Z",
      under: HEADWEAR.hood.under,
    };
    // Pell's bushy grey walrus moustache (drooping over the mouth corners): { type: "walrus", color? }
    FACEWEAR.walrus = {
      side: "M-1.2,4.4 C-1,1.8 1.6,0.8 3.8,1.4 C6,0.8 9,1.2 10.8,2.4 C11.6,3.8 11,5.6 10,6.8 C9.6,5.4 8.6,4.8 7.4,5 C6,5.2 4.8,5.6 3.6,6.2 C2.2,7 0.4,7.4 -0.6,6.6 C-1.2,6 -1.4,5.2 -1.2,4.4 Z",
      front: "M-7,5.6 C-7,2.4 -4,1.2 -1.4,1.6 C-0.6,1.7 -0.2,2 0,2.3 C0.2,2 0.6,1.7 1.4,1.6 C4,1.2 7,2.4 7,5.6 C7,7.2 6.4,8.4 5.6,8.8 C5.4,7 4.6,6 3.2,5.8 C2,5.6 0.8,5.8 0,6.2 C-0.8,5.8 -2,5.6 -3.2,5.8 C-4.6,6 -5.4,7 -5.6,8.8 C-6.4,8.4 -7,7.2 -7,5.6 Z",
      back: "",
      under: true, fill: "#bdbdb8", patch: [0.9, 0.9], mouthDy: 1.4,
    };
    // a raider's face in the shadow of the hood (with headwear hood): a translucent dark shade over the upper face
    FACEWEAR.hood_shadow = {
      side: "M-4.6,-8 C0,-9.6 6,-9.2 10.6,-6 C11.2,-3 11,0 10,2.4 C6,1 1.6,1 -3.8,2.2 C-4.8,-1 -5,-4.6 -4.6,-8 Z",
      front: "M-8.8,-7.8 C-4,-9.8 4,-9.8 8.8,-7.8 C9.6,-4 9.6,-0.6 8.6,2.4 C4,1.2 -4,1.2 -8.6,2.4 C-9.6,-0.6 -9.6,-4 -8.8,-7.8 Z",
      back: "", fill: "rgba(16,16,20,0.42)", strokeW: 0,
    };
    // round glasses with a coloured frame (Bryony's red ones): { type: "round_glasses", color? (#c8322a) } — the frame in that
    // colour, a little thicker than the ink-only `glasses`, faint lens glints
    FACEWEAR.round_glasses = {
      side: "M-0.4,-0.4 a2.8,2.8 0 1,0 5.6,0 a2.8,2.8 0 1,0 -5.6,0 Z M5.6,-0.4 a2.5,2.8 0 1,0 5,0 a2.5,2.8 0 1,0 -5,0 Z M5.2,-0.8 L5.6,-0.8 M-0.4,-0.9 L-8,-1.8",
      front: "M-6.6,-0.5 a2.9,2.9 0 1,0 5.8,0 a2.9,2.9 0 1,0 -5.8,0 Z M0.8,-0.5 a2.9,2.9 0 1,0 5.8,0 a2.9,2.9 0 1,0 -5.8,0 Z M-0.8,-0.9 L0.8,-0.9",
      back: "",
      init: (p, w) => { p.setAttribute("stroke", w.color || "#c8322a"); p.setAttribute("stroke-width", 1.15); p.setAttribute("fill", "rgba(255,255,255,0.12)"); },
    };
    // women's set v2 (one outline each): blunt_bob (Bryony — black, chin-length, a straight blunt hem and a straight fringe across
    // the brow) and tight_curls (Dora — short silver tight curls close round the head, a scalloped edge)
    HAIR.blunt_bob = {
      side: "M-11.2,6.8 C-12.8,-5.6 -7,-12.6 0.4,-12.4 C6.6,-12.2 10.8,-8.6 10.6,-3.2 L3.4,-3.4 C1.2,-3.4 -1.4,-2.6 -2.6,-0.4 C-3.4,1.8 -3.4,4.4 -3,7 C-5.8,7.8 -9,7.8 -11.2,6.8 Z",
      front: "M-11.6,7.2 C-13,-6 -7,-12.8 0,-12.8 C7,-12.8 13,-6 11.6,7.2 C10.4,7.8 8.8,7.7 8,7 C8.4,2.4 8.2,-0.8 7.6,-3.2 L-7.6,-3.2 C-8.2,-0.8 -8.4,2.4 -8,7 C-8.8,7.7 -10.4,7.8 -11.6,7.2 Z",
      back: "M-11.8,7.3 C-13,-6 -7,-12.8 0,-12.8 C7,-12.8 13,-6 11.8,7.3 C7.6,8.1 -7.6,8.1 -11.8,7.3 Z",
      lines: {
        side: "M2,-11.8 C-2,-9.8 -4.8,-5 -6.6,2.4 M7,-10.8 C5,-8 4.2,-5.4 4,-3.6 M-3,-11 C-6,-7 -8,-1 -8.8,5.4",
        front: "M0,-12.6 C-0.4,-8 -0.2,-5.4 0,-3.4 M-4.6,-12 C-6.8,-8 -8.6,-2 -9.8,4.6 M4.6,-12 C6.8,-8 8.6,-2 9.8,4.6 M-3.4,-11 L-3,-3.4 M3.4,-11 L3,-3.4",
        back: "M0,-12.6 L0,7.4 M-5,-12 C-7.4,-6 -8.4,0 -8.6,7 M5,-12 C7.4,-6 8.4,0 8.6,7",
      },
    };
    // a scalloped outline: each segment of the polyline bulges outward as a small arc (r = curl size)
    const scallop = (pts, r) => "M" + P(pts[0]) + pts.slice(1).map((p) => ` A${r},${r} 0 0,1 ${P(p)}`).join("") + " Z";
    HAIR.tight_curls = {
      side: scallop([[-9.02, 2.95], [-10.53, 0.32], [-10.9, -2.69], [-10.34, -5.89], [-8.84, -8.52], [-6.58, -10.59], [-3.76, -11.9], [-0.75, -12.28], [2.26, -11.9], [5.08, -10.78], [7.52, -8.9], [9.21, -6.45], [9.96, -3.82], [7.52, -5.14], [5.08, -5.51], [2.82, -4.95], [0.56, -4.38], [-1.5, -2.88], [-2.63, -0.44], [-3.2, 2.01], [-6.02, 3.89]], 1.6),
      front: scallop([[-9.59, 1.26], [-10.72, -1.75], [-10.72, -4.76], [-9.4, -7.58], [-7.14, -10.02], [-4.32, -11.72], [-1.32, -12.47], [1.69, -12.47], [4.7, -11.53], [7.33, -9.84], [9.4, -7.39], [10.72, -4.57], [10.72, -1.56], [9.59, 1.26], [8.08, -1.94], [5.83, -4.38], [3.01, -5.14], [0, -5.32], [-3.01, -5.14], [-5.83, -4.38], [-8.08, -1.94]], 1.6),
      back: scallop([[-9.96, 3.32], [-10.9, 0.13], [-10.9, -3.26], [-9.78, -6.26], [-7.71, -9.08], [-4.89, -11.15], [-1.69, -12.28], [1.69, -12.28], [4.89, -11.15], [7.71, -9.08], [9.78, -6.26], [10.9, -3.26], [10.9, 0.13], [9.96, 3.32], [7.33, 5.2], [3.95, 6.14], [0, 6.52], [-3.95, 6.14], [-7.33, 5.2]], 1.6),
      lines: {
        side: "M-6.4,-8.6 a0.9,0.9 0 1,1 0.2,1.4 M-2,-10.4 a0.9,0.9 0 1,1 0.2,1.4 M3,-9.8 a0.9,0.9 0 1,1 0.2,1.4 M-8.6,-4 a0.9,0.9 0 1,1 0.2,1.4 M-5.2,-5.6 a0.9,0.9 0 1,1 0.2,1.4 M6.4,-8 a0.9,0.9 0 1,1 0.2,1.4",
        front: "M-6.4,-9 a0.9,0.9 0 1,1 0.2,1.4 M-1.6,-11 a0.9,0.9 0 1,1 0.2,1.4 M3.6,-9.6 a0.9,0.9 0 1,1 0.2,1.4 M-9,-4.4 a0.9,0.9 0 1,1 0.2,1.4 M7.8,-5 a0.9,0.9 0 1,1 0.2,1.4",
        back: "M-6.4,-8.6 a0.9,0.9 0 1,1 0.2,1.4 M-1.4,-10.6 a0.9,0.9 0 1,1 0.2,1.4 M4,-9 a0.9,0.9 0 1,1 0.2,1.4 M-8,-2.6 a0.9,0.9 0 1,1 0.2,1.4 M6,-2.2 a0.9,0.9 0 1,1 0.2,1.4 M-2,2 a0.9,0.9 0 1,1 0.2,1.4 M2.6,1.4 a0.9,0.9 0 1,1 0.2,1.4",
      },
    };
    // men: low_ponytail (Jago — black hair slicked back, tied low at the nape, the tail to the shoulders) and long_plait (Ansel —
    // the long_braid outline: hair pulled back into one long plait down the back; men's name so the women's registry skips it)
    HAIR.low_ponytail = {
      side: "M-10.2,1.2 C-11.4,-8.6 -5,-12.8 0.8,-12.4 C6.2,-12.2 10.4,-9 10.4,-4.4 C7.4,-7.2 3.4,-8 -0.2,-7.6 C-3.6,-7.2 -6.6,-4.4 -7.6,-0.6 C-8,1 -8.8,2.4 -9.4,3 A10,10 0 0,1 -10.2,1.2 Z",
      front: "M-10.2,-0.4 C-11,-9.6 -5,-12.8 0,-12.8 C5,-12.8 11,-9.6 10.2,-0.4 C9,-5.6 5,-7.6 0,-7.6 C-5,-7.6 -9,-5.6 -10.2,-0.4 Z",
      back: "M-10.6,1.4 C-11.6,-9 -5,-12.8 0,-12.8 C5,-12.8 11.6,-9 10.6,1.4 C7.6,4.2 3.6,4.8 0,4.8 C-3.6,4.8 -7.6,4.2 -10.6,1.4 Z",
      under: { side: "M-9.6,0.4 C-11.8,2.4 -12.4,7 -11.6,12.6 C-11.2,14.8 -9.4,15.2 -9,13 C-9.4,8 -8.8,4.2 -7.4,2.2 Z", front: "", back: "M-2,3.6 C-2.6,7 -2.4,11 -1,14.6 C-0.4,15.6 0.4,15.6 1,14.6 C2.4,11 2.6,7 2,3.6 Z" },
      lines: { side: "M1,-12 C-3.6,-11 -7,-8 -8.8,-2.6 M5.6,-11.4 C1.4,-10.4 -2,-8.6 -4,-5.4", front: "M0,-12.8 L0,-7.8 M-5,-12 C-3.6,-9.6 -2,-8.2 -0.6,-7.8", back: "M0,-12.6 L0,4 M-5.6,-11.4 C-4.6,-5 -2.4,1 -0.8,4 M5.6,-11.4 C4.6,-5 2.4,1 0.8,4" },
    };
    HAIR.long_plait = { ...HAIR.long_braid };

    // ---- species: hawk (a Harris hawk: dark brown, chestnut wings), falcon (slate back, dark hood, pale cheek), eagle_owl (big,
    // tawny, round face disc, ear tufts, orange eyes) — bird poses / cycles (perch / stand on a glove: stage step perch; thrown
    // into the sky: go { gait: "fly" }); deer_hind (a red-deer hind, no antlers: stand graze alert look_back + gaits walk trot
    // run; pose fall → lie_dead = down in the bracken); spaniel (a liver-and-white springer: every dog pose / gait, floppy ears)
    SPECIES.hawk = { bird: true, legU: 3.6, legL: 5, bl: 18.5, bh: 11.5, lw: 1.3, body: "#5a3a24", headFill: "#4e3220", train: "#3a2618", wing: "#8a5230", wingFar: "#4a2e1c", neckLen: 4.6, neckW: 5.6, trainLen: 14, trainW: 0.8, stride: 8, crest: false, spots: false, facePatch: false,
      beak2: (F, h) => { F.beakUp.setAttribute("d", "M2.3,-1.4 C4.4,-1.6 5.8,-0.4 5.4,1.6 L4.6,0.6 L2.5,1 Z"); F.beakUp.setAttribute("fill", "#2d2e30"); F.beakLo.setAttribute("d", "M2.4,0.8 L4.4,0.9 L2.4,1.7 Z"); F.beakLo.setAttribute("fill", "#2d2e30"); el("path", { d: "M2,-1.6 L3.1,-1.7 L3.2,0.6 L2.2,0.8 Z", fill: "#f0c23a", stroke: "none" }, h); el("circle", { cx: 1, cy: -0.55, r: 1.05, fill: "#d9a43a" }, h); h.appendChild(F.eye.p); } };
    SPECIES.falcon = { bird: true, legU: 3.2, legL: 4.6, bl: 16, bh: 10.4, lw: 1.2, body: "#d9d2c0", headFill: "#3c4654", train: "#4f5a6b", wing: "#59667a", wingFar: "#3f4a5a", neckLen: 4, neckW: 5.2, trainLen: 12, trainW: 0.7, stride: 7.5, crest: false, spots: false, facePatch: false,
      beak2: (F, h) => { F.beakUp.setAttribute("d", "M2.3,-1.3 C4.2,-1.5 5.4,-0.4 5,1.4 L4.3,0.6 L2.5,1 Z"); F.beakUp.setAttribute("fill", "#2d2e30"); F.beakLo.setAttribute("d", "M2.4,0.8 L4.2,0.9 L2.4,1.6 Z"); F.beakLo.setAttribute("fill", "#2d2e30"); el("path", { d: "M-0.6,0.6 C0.4,0.4 1.8,0.8 2.2,2.4 C1,3 -0.2,2.6 -0.6,0.6 Z", fill: "#f2eee2", stroke: "none" }, h); el("circle", { cx: 1, cy: -0.55, r: 1.05, fill: "#f0c23a" }, h); h.appendChild(F.eye.p); } };
    SPECIES.eagle_owl = { bird: true, legU: 3.6, legL: 4.2, bl: 20, bh: 17, lw: 1.6, body: "#a8763e", headFill: "#a8763e", train: "#7a5228", wing: "#8a5e30", wingFar: "#6a4622", neckLen: 2.6, neckW: 9, trainLen: 9, trainW: 0.9, stride: 8, crest: false, spots: false, facePatch: false,
      beak2: (F, h) => { F.beakUp.setAttribute("d", "M3.4,0.6 C4.6,0.8 5,2 4.2,3 L3.2,2 Z"); F.beakUp.setAttribute("fill", "#2d2e30"); F.beakLo.setAttribute("d", ""); el("path", { d: "M-4.2,-2 C-5.6,-4.4 -4.4,-7.6 -3.4,-8.4 C-2.8,-6.6 -1.8,-5.2 -0.8,-4.4 Z M2.6,-4.6 C3.4,-6.2 3.6,-8.4 3,-9.4 C4.8,-8.6 6,-6.2 5.4,-3.6 Z", fill: "#5a3a20", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, h); el("path", { d: ell(1.4, 0.2, 5.6, 4.8), fill: "#a8763e", stroke: INK, "stroke-width": 0.9 }, h); el("path", { d: ell(2.4, 0.4, 3.8, 3.6), fill: "#d8b07a", stroke: "none" }, h); el("circle", { cx: 2.2, cy: -0.4, r: 1.5, fill: "#f08a1a", stroke: INK, "stroke-width": 0.35 }, h); el("circle", { cx: 4.6, cy: -0.2, r: 1.3, fill: "#f08a1a", stroke: INK, "stroke-width": 0.35 }, h); F.eye.p.setAttribute("cx", 2.3); h.appendChild(F.eye.p); el("ellipse", { cx: 4.7, cy: -0.2, rx: 0.55, ry: 0.65, fill: INK }, h); h.appendChild(F.beakUp); } };
    // the red-deer hind: long legs, a long neck, big ears, a pale rump patch, a short tail
    SPECIES.deer_hind = { legU: 20, legL: 22, bl: 50, bh: 19, lw: 2.4, body: "#8a5232", head: "#8a5232", neckLen: 21, neckW: 7.4, stride: 60, waist: -1.4,
      head2: (F, h, col, eye) => {
        const g = el("g", { transform: "scale(1.55)" }, h);
        F.ears.push(el("path", { d: "M-2.2,-2.6 C-4.6,-6.4 -4.2,-9.6 -2.4,-10.4 C-1,-8.6 -0.6,-5.6 -0.8,-2.8 Z", fill: col, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g));
        el("path", { d: "M-3.6,-1.6 C-3.4,-4.4 -0.6,-5 1.6,-4.2 C4,-3.2 7,-0.8 9,1.2 C9.8,2.2 9.2,3.4 8,3.4 L4,3.6 C1.2,3.6 -2.6,2.8 -3.6,0.8 Z", fill: col, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
        el("path", { d: "M7.6,1.2 C8.6,1.4 9.2,2.2 8.6,3 L7.4,3.2 Z", fill: "#2a2220" }, g);
        el("path", { d: "M0.4,-4.4 C-0.6,-7 0.4,-9 1.6,-9.6 C2.2,-7.8 2,-5.6 1.4,-4 Z", fill: shadeC(col, 0.85), stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
        F.eye = eye(); g.appendChild(F.eye.e); F.eye.e.setAttribute("transform", "translate(1.8,-1.4) scale(0.7)");
      },
      tail2: (F, tb) => {
        if (!F._rump) { F._rump = el("path", { fill: "#eadfc6", stroke: "none" }, null); F.g.insertBefore(F._rump, F.nearLegs[0]); }
        F._rump.setAttribute("d", ell(tb[0] + 2.4, tb[1] + 4.4, 3.2, 5.2));
        F.tail.setAttribute("d", `M${P(tb)} L${P(add(tb, [-1.8, 4.2]))}`); F.tailTip.setAttribute("d", "");
      } };
    // a springer spaniel: white with a liver saddle and head, long floppy ears, a short docked tail
    SPECIES.spaniel = { legU: 7.6, legL: 8, bl: 25, bh: 11, lw: 2.1, body: "#f2eee4", head: "#6b3a22", saddle: "#6b3a22", neckLen: 7.6, neckW: 5.6, stride: 32, waist: -1.4,
      head2: (F, h, col, eye) => {
        el("path", { d: "M-4.2,0.4 C-4.8,-3.6 -2,-5.4 1.2,-5 C3.6,-4.6 5,-3.2 6.2,-1.8 L9.6,-0.6 C10.4,0.2 10,1.6 8.8,1.6 L3.6,2.4 C0.6,3.2 -3.4,3.4 -4.2,0.4 Z", fill: col, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, h);
        el("path", { d: "M5.2,-1.4 L9.2,-0.4 C9.8,0.2 9.6,1.2 8.8,1.3 L5,1.8 Z", fill: "#f2eee4", stroke: "none" }, h);
        el("circle", { cx: 9.7, cy: 0.1, r: 0.9, fill: INK }, h);
        F.ears.push(el("path", { d: "M-1.6,-3.6 C-4.4,-3.6 -5.4,-0.2 -4.8,3.6 C-4.4,5.8 -2.4,6 -1.6,4.2 C-1,2 -0.6,-0.8 -1.6,-3.6 Z", fill: col, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, h));
        F.eye = eye(); F.eye.e.setAttribute("transform", "translate(1.8,-2) scale(0.95)");
      },
      tail2: (F, tb, tsw, t) => { const w = 2.4 * Math.sin(t * 9 + hash(F.id) % 5); F.tail.setAttribute("d", `M${P(tb)} L${P(add(tb, [-4.2, -2.4 + w]))}`); F.tailTip.setAttribute("d", ""); } };
    // H2-E033 (2026-11-11): Vale's black Labrador — the spaniel's build a size up, solid black, shorter ears high on the head,
    // a thick "otter" tail that tapers and wags low (no docked stub); muzzle a touch longer. species: "labrador", `color` = coat.
    SPECIES.labrador = { ...SPECIES.spaniel, legU: 8.2, legL: 8.8, bl: 27, bh: 11.6, lw: 2.3, body: "#1f1d1c", head: "#1f1d1c", saddle: "#1f1d1c", neckLen: 7.8, neckW: 6, stride: 34,
      head2: (F, h, col, eye) => {
        el("path", { d: "M-4.4,0.6 C-5,-3.6 -2,-5.6 1.4,-5.2 C3.8,-4.8 5.2,-3.4 6.6,-2 L10.4,-0.8 C11.2,0 10.8,1.8 9.6,1.8 L3.8,2.6 C0.6,3.4 -3.6,3.6 -4.4,0.6 Z", fill: col, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, h);
        el("circle", { cx: 10.5, cy: -0.1, r: 1, fill: "#0c0b0b" }, h);
        F.ears.push(el("path", { d: "M-1.4,-4 C-3.8,-4.2 -4.8,-1.6 -4.4,1.4 C-4.1,3 -2.6,3.2 -1.9,2 C-1.2,0.4 -0.6,-1.8 -1.4,-4 Z", fill: shadeC(col, 1.6), stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, h));
        F.eye = eye(); F.eye.e.setAttribute("transform", "translate(2,-2) scale(0.95)");
      },
      tail2: (F, tb, tsw, t) => {
        const w = 2.8 * Math.sin(t * 8 + hash(F.id) % 5), tip = add(tb, [-7.4, 2.2 + w]), mid = add(tb, [-3.8, -0.6 + w * 0.4]);
        F.tail.setAttribute("d", `M${P(tb)} Q${P(mid)} ${P(tip)}`); F.tail.setAttribute("stroke-width", 2.6); F.tailTip.setAttribute("d", "");
      } };
    // generic animal poses: fall (legs buckling under, head dropping) and lie_dead (on its side in the bracken: legs out stiff,
    // head flat, eye shut)
    APOSE.fall = () => ({ legs: [{ a: 34, k: 86 }, { a: 22, k: 74 }, { a: -12, k: -44 }, { a: -18, k: -52 }], neck: 4, tilt: 9, tail: -0.3 });
    APOSE.lie_dead = () => ({ legs: [{ a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }], neck: -4, lie: true, dead: true });
    H2_E024 = { ARROW, BOWS, bowGeo, arrowD, arrowEls, setArrow, drawPose, dirOf, angOf, nrm };
  }

  const H2_E025 = {};