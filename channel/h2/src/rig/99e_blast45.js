  // ================================================================ BLAST / FIRE / SMOKE PASS 2026-11-23 (motion 45) — rig side (stage side:
  // src/stage/99o_blast45.js). Guide: pipeline/h2/guide/blasts-smoke.md. New names only (no existing prop / pose / cycle changes):
  //  · props `molotov` (a glass bottle with a rag stuffed in the neck; held upright in the fist; the lit rag's flame is a stage `carry_fire`)
  //    and `smoke_can` (a smoke grenade: a short canister with a cap and a pull ring).
  //  · poses `blast_air` (thrown back by a blast: arched back, arms and legs flung toward it), `blast_air_fwd` (thrown forward, face down),
  //    `blast_kneel` (knocked onto one knee, the near forearm over the head), `shield_face` (flinch: the forearm up across the face, leaning
  //    away), `shield_duck` (back to the bang: hunched, both arms over the head), `molotov_hold` (the bottle held at the chest),
  //    `molotov_light` (the free hand holding a lighter to the rag), `smoke_crouch` (crouched low, the near hand over the mouth and nose),
  //    `smoke_cover` (standing, the near hand over the mouth and nose, head down) and the cycle / pose `cough` (bent over coughing).
  {
    const rr45 = (x0, y0, x1, y1, r) => `M${n2(x0 + r)},${n2(y0)} L${n2(x1 - r)},${n2(y0)} Q${n2(x1)},${n2(y0)} ${n2(x1)},${n2(y0 + r)} L${n2(x1)},${n2(y1 - r)} Q${n2(x1)},${n2(y1)} ${n2(x1 - r)},${n2(y1)} L${n2(x0 + r)},${n2(y1)} Q${n2(x0)},${n2(y1)} ${n2(x0)},${n2(y1 - r)} L${n2(x0)},${n2(y0 + r)} Q${n2(x0)},${n2(y0)} ${n2(x0 + r)},${n2(y0)} Z`;
    const mouth45 = (p, mx, my) => { const J = joints(p), a = J.head.ang * D2R; return [J.head.c[0] + mx * Math.cos(a) - my * Math.sin(a), J.head.c[1] + mx * Math.sin(a) + my * Math.cos(a)]; };
    // ---- props
    // molotov: { color? ("#5f7f4a" green glass; "#8a5a2a" brown), rag? ("#e9dfc8"), fill? (0.55: fuel level), centered?: true (origin = the
    //   bottle's middle: a free `prop` object flying — spin turns it about its middle) } — about 14 units tall, the grip at the waist
    PROPS.molotov = (g, o) => {
      const c = (o && o.color) || "#5f7f4a", G = el("g", { transform: o && o.centered ? "translate(0,4)" : "" }, g), lv = (o && o.fill) ?? 0.55;
      const body = "M-2.6,4.6 L-2.6,-3.2 C-2.6,-4.6 -1.2,-5.2 -1.1,-6.4 L-1.1,-9.6 L1.1,-9.6 L1.1,-6.4 C1.2,-5.2 2.6,-4.6 2.6,-3.2 L2.6,4.6 Z";
      el("path", { d: body, fill: c, opacity: 0.88, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, G);
      el("path", { d: `M-2.25,4.25 L-2.25,${n2(4.25 - 8 * lv)} L2.25,${n2(4.25 - 8 * lv)} L2.25,4.25 Z`, fill: "#c98a2e", opacity: 0.75 }, G); // the fuel
      el("path", { d: "M-1.6,-3 L-1.6,3.4", stroke: "#ffffff", "stroke-width": 0.5, opacity: 0.55, "stroke-linecap": "round" }, G); // glint
      const rg = (o && o.rag) || "#e9dfc8";
      el("path", { d: "M-1.3,-9.4 C-1.6,-11 -0.9,-12.6 0.2,-13.2 C1.2,-12.6 1.6,-11 1.3,-9.4 Z", fill: rg, stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, G);
      el("path", { d: "M1.1,-9.6 C2.4,-9.2 2.8,-7.6 2.4,-6.2", fill: "none", stroke: rg, "stroke-width": 0.9, "stroke-linecap": "round" }, G); // the hanging tail
    };
    PROP_UPRIGHT.add("molotov");
    // smoke_can: { color? ("#6f7a5a"), band? ("#e9e4d6"), cap? ("#3b3d3f"), pin?: false } — about 9 units tall
    PROPS.smoke_can = (g, o) => {
      const c = (o && o.color) || "#6f7a5a", G = el("g", { transform: o && o.centered ? "translate(0,3)" : "" }, g);
      el("path", { d: rr45(-2.2, -6, 2.2, 3.4, 0.5), fill: c, stroke: INK, "stroke-width": 0.7 }, G);
      el("path", { d: "M-2.2,-2.6 L2.2,-2.6 L2.2,-1.4 L-2.2,-1.4 Z", fill: (o && o.band) || "#e9e4d6" }, G);
      el("path", { d: rr45(-1.6, -7.6, 1.6, -6, 0.3), fill: (o && o.cap) || "#3b3d3f", stroke: INK, "stroke-width": 0.55 }, G);
      if (!(o && o.pin === false)) el("circle", { cx: -2.2, cy: -7.4, r: 1, fill: "none", stroke: "#b7bcc2", "stroke-width": 0.5 }, G);
    };
    PROP_UPRIGHT.add("smoke_can");

    // ---- poses (side view facing right; hand 0 = the lead hand, hand 1 = the rear / prop hand)
    const P45 = {
      // thrown BACK by a blast in front of it: the body arched back, the head thrown back, arms and legs flung forward toward the blast
      blast_air: () => ({ lean: -34, ht: -26, air: true, legs: [{ a: 58, k: 34 }, { a: 30, k: 48 }], arms: [{ a: 128, e: 26 }, { a: 104, e: 34 }] }),
      // thrown FORWARD by a blast behind it: pitched forward, arms out ahead, legs trailing
      blast_air_fwd: () => ({ lean: 40, ht: 14, air: true, legs: [{ a: -26, k: 40 }, { a: -46, k: 26 }], arms: [{ a: 150, e: 12 }, { a: 128, e: 22 }] }),
      // knocked onto one knee by the blast, the near forearm over the head, the other hand on the floor
      blast_kneel: () => ({ lean: 26, bob: 22, ht: 18, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ ik: [20, 0], elbow: "down" }, { a: 160, e: 104 }] }),
      // flinch from a bang ahead: leaning away, chin down, the near forearm up across the face, the other hand up by the chest
      shield_face: () => ({ lean: -10, bob: 6, ht: 16, legs: [{ a: 16, k: 18 }, { a: -14, k: 14 }], arms: [{ a: 62, e: 96 }, { a: 128, e: 112 }] }),
      // a bang behind: hunched over, knees bent, both arms over the head
      shield_duck: () => ({ lean: 30, bob: 14, ht: 24, legs: [{ a: 22, k: 34 }, { a: -10, k: 30 }], arms: [{ a: 172, e: 118 }, { a: 160, e: 124 }] }),
      // the bottle held up at the chest (hand 1), the free hand loose
      molotov_hold: () => ({ lean: 2, ht: 2, legs: [{ a: 6, k: 2 }, { a: -6, k: 1 }], arms: [{ a: 14, e: 14 }, { ik: [12, -62], elbow: "down" }] }),
      // the free hand (hand 0) holds a lighter to the rag at the bottle's neck (the bottle in hand 1, the rag ≈ 13 units over the fist)
      molotov_light: () => ({ lean: 6, ht: 10, legs: [{ a: 6, k: 2 }, { a: -6, k: 1 }], arms: [{ ik: [15, -73], elbow: "down" }, { ik: [12, -60], elbow: "down" }] }),
      // throwing a smoke grenade / a molotov underhand-low is the grenade kit's grenade_roll; overhand = grenade_throw_wind → grenade_throw
    };
    // the hand over the mouth and nose (smoke): computed from the head like hand_over_mouth
    P45.smoke_cover = () => { const p = { lean: 12, ht: 18, legs: [{ a: 7, k: 6 }, { a: -6, k: 4 }], arms: [{ a: 12, e: 18 }, { a: 20, e: 120 }] }, m = mouth45(p, 3.6, 4.6); return { ...p, arms: [p.arms[0], { ik: [m[0] + 1.2, m[1] + 0.6], elbow: "down" }], armFront: 1 }; };
    P45.smoke_crouch = () => { const p = { lean: 30, bob: 22, ht: 16, legs: [{ ik: [10, 0] }, { ik: [-8, 0] }], arms: [{ ik: [18, -18], elbow: "down" }, { a: 20, e: 120 }] }, m = mouth45(p, 3.6, 4.6); return { ...p, arms: [p.arms[0], { ik: [m[0] + 1.2, m[1] + 0.6], elbow: "down" }], armFront: 1 }; };
    // cough: bent over, the near fist at the mouth, the other hand on the knee; the cycle jerks the chest forward twice a second
    const cough45 = (ph) => {
      const u = ((ph % 1) + 1) % 1, k = Math.max(Math.sin(u * 2 * Math.PI) * (u < 0.5 ? 1 : 0.7), 0), j = k * k;
      const p = { lean: 26 + 12 * j, bob: 6 + 3 * j, ht: 20 + 10 * j, legs: [{ a: 12, k: 14 + 4 * j }, { a: -8, k: 10 + 3 * j }], arms: [{ ik: [14, -34], elbow: "down" }, { a: 20, e: 120 }] };
      const m = mouth45(p, 4, 5.2);
      return { ...p, arms: [p.arms[0], { ik: [m[0] + 1.6, m[1] + 1.2], elbow: "down" }], armFront: 1 };
    };
    P45.cough = () => cough45(0.25);
    for (const k in P45) { if (POSE[k]) throw new Error("H2 rig: pose name taken: " + k); POSE[k] = P45[k]; }
    // the cycle is cough_bent (merge 2026-11-24): CYCLE.cough = the H2-E039 standing cough (rig 99e_e039_prison.js), kept as it was
    if (CYCLE.cough_bent) throw new Error("H2 rig: cycle name taken: cough_bent");
    CYCLE.cough_bent = cough45;
    // where the rag sits over the fist (figure units, upright prop) — the stage puts the lit flame there
    window.H2.BLAST45 = { RAG: [0.2, -13.2], CAN: [0, -7.6] };
  }
