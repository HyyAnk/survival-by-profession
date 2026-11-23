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
