  // ================================================================ H2-E037 ENGINE PASS B — rig side (stage side: src/stage/99z_e037b_*.js), 2026-11-29
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E037 pass B items". NEW names only (no existing prop / pose drawing changes, no motion level).
  //  · props: cable_coil (a coil of thick black grounding cable with two heavy copper clamps hanging from it; held by the coil, screen-up),
  //    ground_clamp (one heavy copper clamp on a short cable tail — the end being clamped onto a bar)
  //  · poses: knock_up (knuckles raised beside the head, ready to rap a door), knock_hit (the fist on the door at head height),
  //    bucket_ctrl (standing in a bucket: both hands forward on the control levers at the rim), clamp_up (both hands up over the head,
  //    fixing a clamp onto a bar), coil_carry (the coil over the shoulder: hand 1 up at the shoulder holding it)
  {
    if (PROPS.cable_coil || POSE.knock_up) throw new Error("H2 rig: E037B name taken (cable_coil / knock_up)");
    const CU = "#b8742f", CUd = "#7d4a1c";
    const clampD = (g, x, y, k) => {
      el("path", { d: `M${x - 2.6 * k},${y} l${1.6 * k},${-3.2 * k} l${2.4 * k},0 l${1.2 * k},${2.2 * k} l${-1.2 * k},${3.4 * k} l${-2.6 * k},0 Z`, fill: CU, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: `M${x - 1.2 * k},${y - 1.4 * k} l${2 * k},0`, stroke: CUd, "stroke-width": 0.6 }, g);
      el("circle", { cx: x + 0.4 * k, cy: y + 1.6 * k, r: 0.8 * k, fill: "#d9d4c8", stroke: INK, "stroke-width": 0.4 }, g);
    };
    // cable_coil: { color? ("#1b1c1e"), clamps? (2) } — ~13 wide, 20 tall below the hand
    PROPS.cable_coil = (g, o) => {
      const c = (o && o.color) || "#1b1c1e";
      for (let i = 0; i < 4; i++) el("ellipse", { cx: 0.4 * i - 0.6, cy: 9 + i * 0.7, rx: 6.4 - i * 0.25, ry: 8.6 - i * 0.2, fill: "none", stroke: INK, "stroke-width": 3.4 }, g);
      for (let i = 0; i < 4; i++) el("ellipse", { cx: 0.4 * i - 0.6, cy: 9 + i * 0.7, rx: 6.4 - i * 0.25, ry: 8.6 - i * 0.2, fill: "none", stroke: c, "stroke-width": 2 }, g);
      el("path", { d: "M-3.4,15 C-5,19 -4.6,21 -4.4,23", fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, g);
      el("path", { d: "M-3.4,15 C-5,19 -4.6,21 -4.4,23", fill: "none", stroke: c, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
      el("path", { d: "M3.8,16 C5.8,20 5.4,23 5.6,25.4", fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, g);
      el("path", { d: "M3.8,16 C5.8,20 5.4,23 5.6,25.4", fill: "none", stroke: c, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
      if (!o || o.clamps !== 0) { clampD(g, -4.4, 25, 1); clampD(g, 5.6, 27.4, 1); }
      el("path", { d: "M-2,0.4 L2,0.4 L2,2.4 L-2,2.4 Z", fill: "#3a2f22", stroke: INK, "stroke-width": 0.6 }, g); // the hand's wrap
    };
    // ground_clamp: the clamp end of one cable (in the working hand, jaws forward), a short tail back down
    PROPS.ground_clamp = (g, o) => {
      const c = (o && o.color) || "#1b1c1e";
      el("path", { d: "M0,1 C-2,6 -4,9 -3,14", fill: "none", stroke: INK, "stroke-width": 2.8, "stroke-linecap": "round" }, g);
      el("path", { d: "M0,1 C-2,6 -4,9 -3,14", fill: "none", stroke: c, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
      clampD(g, 1.6, -1.2, 1.15);
    };
    PROP_UPRIGHT.add("cable_coil");
    // ---- poses (facing right, feet at 0; hand 1 = the working / far hand)
    POSE.knock_up = () => ({ lean: 2, legs: [{ a: 8, k: 3 }, { a: -6, k: 2 }], arms: [{ a: 8, e: 14 }, { ik: [15, -84], elbow: "down" }] });
    POSE.knock_hit = () => ({ lean: 5, legs: [{ a: 9, k: 4 }, { a: -7, k: 2 }], arms: [{ a: 10, e: 14 }, { ik: [27, -82], elbow: "down" }] });
    POSE.bucket_ctrl = () => ({ lean: 6, legs: [{ a: 4, k: 2 }, { a: -3, k: 1 }], arms: [{ ik: [17, -56], elbow: "down" }, { ik: [20, -57], elbow: "down" }] });
    POSE.clamp_up = () => ({ lean: -6, legs: [{ a: 8, k: 2 }, { a: -8, k: 1 }], arms: [{ ik: [12, -112], elbow: "down" }, { ik: [17, -114], elbow: "down" }] });
    POSE.coil_carry = () => ({ lean: 4, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 10 }, { ik: [2, -70], elbow: "down" }] });
  }
  // ---- H2-E037 engine pass B (rig) END
