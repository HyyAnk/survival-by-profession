  // ================================================================ H2-E045 ENGINE PASS H · rig items (2026-12-07, no motion level: new names)
  // guide/cast-items.md "H2-E045 pass H". Shots / cast without these names draw exactly as before.
  //   PROP bandage_roll { color? ("#f6f4ee"), tail?: true | len (a loose end hanging from the roll, units, 5), left? (0.35..1, how much
  //     is left on the roll: 1 = a full roll), upright?: false } — a small white roll of bandage held screen-up in the fist, its spiral end
  //     face toward the camera. Free floor prop: `{ type: "prop", prop: "bandage_roll", x, y, scale }`. Hands over with `give` (motion 22).
  //   POSE show_up45 — a small thing lifted to eye level in front of the face, the elbow down ("she shows the roll").
  {
    if (PROPS.bandage_roll) throw new Error("H2 rig: E045H prop name taken: bandage_roll");
    if (POSE.show_up45) throw new Error("H2 rig: E045H pose name taken: show_up45");
    PROPS.bandage_roll = (g, o) => {
      o = o || {}; const c = o.color || "#f6f4ee", k = Math.max(0.35, Math.min(1, o.left ?? 1)), R = 2.3 * (0.55 + 0.45 * k), W = 4.6;
      const ink = { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" };
      // the roll lies across the fist: a short cylinder seen a little from its end (side band + the round end face on the near side)
      const y0 = -0.4 - R; // the roll's axis sits on top of the fist
      if (o.tail) { const L = typeof o.tail === "number" ? o.tail : 5; el("path", { d: `M${-W / 2 + 0.6},${y0 + R * 0.6} Q${-W / 2 - 0.4},${y0 + R + L * 0.5} ${-W / 2 + 0.9},${y0 + R + L} L${-W / 2 + 2.4},${y0 + R + L - 0.3} Q${-W / 2 + 1.2},${y0 + R + L * 0.45} ${-W / 2 + 2},${y0 + R * 0.7} Z`, fill: c, ...ink, "stroke-width": 0.45 }, g); }
      el("path", { d: `M${-W / 2},${y0 - R} L${W / 2 - 1},${y0 - R} L${W / 2 - 1},${y0 + R} L${-W / 2},${y0 + R} Q${-W / 2 - 1},${y0} ${-W / 2},${y0 - R} Z`, fill: c, ...ink, "stroke-width": 0.6 }, g);
      el("path", { d: `M${-W / 2 + 1.3},${y0 - R + 0.5} L${-W / 2 + 1.3},${y0 + R - 0.5}`, fill: "none", stroke: "#cfcabd", "stroke-width": 0.35 }, g); // a wrap edge
      el("ellipse", { cx: W / 2 - 1, cy: y0, rx: R * 0.62, ry: R, fill: c, ...ink, "stroke-width": 0.6 }, g);
      el("ellipse", { cx: W / 2 - 1, cy: y0, rx: R * 0.22, ry: R * 0.36, fill: "#d8d3c6", stroke: INK, "stroke-width": 0.35 }, g); // the core hole
    };
    PROP_UPRIGHT.add("bandage_roll");
    POSE.show_up45 = () => ({ lean: 0, ht: 0, legs: [{ a: 6, k: 3 }, { a: -5, k: 2 }], arms: [{ a: 8, e: 12 }, { ik: [20, -80], elbow: "down" }] });
  }
