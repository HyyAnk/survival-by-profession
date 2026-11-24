  // ================================================================ H2-E039 ENGINE PASS B — ACT 2 + THE SCRAPYARD (rig side, 2026-11-23)
  // Arms Dealer × Zombie, Parts 6–10. Additive: new prop / pose / cycle names only — a shot that names none of them draws as before
  // (no motion level). Stage side: src/stage/99r_e039_scrapyard.js. Guides: guide/set-pieces.md "H2-E039 pass B" (stacks, cabin,
  // cage, crane drop, small Act 2 objects), guide/cast-items.md "H2-E039 pass B items" (these props / poses / steps).
  //  1. PROP cloth_funnel { color? (#3f6fb5: Eli's blue hoodie) } — a hoodie folded into a cone, held mouth-up in the fist (Day 33 strain).
  //  2. POSES (facing right): tie_kneel / tie_kneel2 (kneeling over a man lying face down, both hands at his wrists: the two halves of the
  //     knot work) · lie_front_tied (face down, the hands tied behind the back) · boost_low (crouched at a ladder's foot, the hands cupped
  //     together at knee height for a child's foot) → boost_high (straightened, the cupped hands up at the chest: the child lifted to the
  //     rungs) · boost_step (a child: one foot up in the hands, both hands reaching up for a rung) · catch_one_hand (one arm shot up high
  //     gripping, the other on the ladder rail) · aim1_long (a long gun fired ONE-HANDED from the hip, the stock clamped under the forearm,
  //     the other arm hanging) · check_chamber (a long gun tipped up across the body, the head bent over the port: checking it by feel)
  //     · choke_hold (from behind: the near arm round a man's neck, the other hand pressing his head forward) · lever_sit (seated, both hands
  //     forward on two control levers: a crane cab) · offer (one arm out at chest height, handing something over) · coat_over_arm (a
  //     forearm level at the waist, a coat folded over it) · raise_hand_back / raise_hand_back_l (seen from BEHIND, walking away: one
  //     hand raised, the other down) · reach_wall (one hand up flat on a wall at head height: turning a calendar to the wall) ·
  //     strain_pour (kneeling, a bottle tipped high in hand 1 over a cloth funnel held low in hand 0) · sit_fire (sat on the ground by a
  //     small fire, forearms on the knees).
  {
    const ink39b = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.75, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);

    // ---------------------------------------------------------------- 1. PROP cloth_funnel
    if (PROPS.cloth_funnel) throw new Error("H2 rig: E039 prop name taken: cloth_funnel");
    PROPS.cloth_funnel = (g, o) => {
      o = o || {};
      const c = o.color || "#3f6fb5", G = el("g", {}, g);
      ink39b(G, "M-5.6,-6.2 C-4.8,-7.4 4.8,-7.4 5.6,-6.2 L1.1,1.6 C0.6,2.2 -0.6,2.2 -1.1,1.6 Z", c, 0.7); // the cone of cloth
      ink39b(G, "M-5.6,-6.2 C-4.6,-5 4.6,-5 5.6,-6.2", shadeOf(c, 0.62), 0.55); // the open mouth (darker inside)
      el("path", { d: "M-3.2,-4.4 C-2.2,-2.6 -1.6,-0.8 -0.9,0.8", fill: "none", stroke: shadeOf(c, 1.3), "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.8 }, G); // a fold
      el("path", { d: "M0,2 L0,3.6", fill: "none", stroke: "#bcd9e6", "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.9 }, G); // a drip from the tip
    };
    PROP_UPRIGHT.add("cloth_funnel");

    // ---------------------------------------------------------------- 2. POSES
    const ST39b = () => [{ a: 6, k: 2 }, { a: -5, k: 1 }];
    const KN39b = () => [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    const P39b = {
      tie_kneel: () => ({ lean: 34, bob: 21, ht: 18, legs: KN39b(), arms: [{ ik: [24, -12], elbow: "down" }, { ik: [27, -10], elbow: "down" }] }),
      tie_kneel2: () => ({ lean: 36, bob: 21, ht: 20, legs: KN39b(), arms: [{ ik: [27, -10], elbow: "down" }, { ik: [23, -13], elbow: "down" }] }),
      lie_front_tied: () => ({ lean: 0, rot: 90, pivot: [0, 0], lift: -2, ht: -70, legs: [{ a: 4, k: 6 }, { a: -6, k: 10 }], arms: [{ ik: [-5, -49], elbow: "down" }, { ik: [-4, -50], elbow: "down" }] }),
      boost_low: () => ({ lean: 16, bob: 18, ht: 10, legs: [{ ik: [9, 0] }, { ik: [-7, 0] }], arms: [{ ik: [15, -27], elbow: "down" }, { ik: [16, -28], elbow: "down" }] }),
      boost_high: () => ({ lean: -2, bob: 2, ht: -6, legs: [{ a: 10, k: 6 }, { a: -8, k: 2 }], arms: [{ ik: [13, -76], elbow: "down" }, { ik: [14, -78], elbow: "down" }] }),
      boost_step: () => ({ lean: -4, bob: -6, ht: -16, legs: [{ ik: [7, -20], bend: "fwd" }, { a: -4, k: 4 }], arms: [{ ik: [6, -104] }, { ik: [8, -108] }] }),
      catch_one_hand: () => ({ lean: -10, ht: -18, legs: [{ a: 12, k: 6 }, { a: -10, k: 2 }], arms: [{ ik: [14, -72], elbow: "down" }, { ik: [9, -110] }] }),
      aim1_long: () => ({ lean: 9, bob: 4, ht: 6, legs: [{ a: 22, k: 22 }, { a: -22, k: 8 }], arms: [{ a: 4, e: 6 }, { ik: [12, -57], elbow: "down" }], aim: -4 }),
      check_chamber: () => ({ lean: 12, ht: 26, legs: ST39b(), arms: [{ ik: [17, -62], elbow: "down" }, { ik: [8, -58], elbow: "down" }], aim: -34 }),
      choke_hold: () => ({ lean: -6, ht: 10, legs: [{ ik: [14, 0] }, { ik: [-16, 0] }], arms: [{ ik: [21, -84] }, { ik: [17, -70], elbow: "down" }] }),
      lever_sit: () => ({ lean: 6, bob: 20, legs: [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }], arms: [{ ik: [17, -50], elbow: "down" }, { ik: [19, -49], elbow: "down" }] }),
      offer: () => ({ lean: 4, ht: 4, legs: [{ a: 10, k: 4 }, { a: -8, k: 2 }], arms: [{ a: 8, e: 10 }, { ik: [25, -64], elbow: "down" }] }),
      coat_over_arm: () => ({ lean: 0, legs: ST39b(), arms: [{ ik: [13, -55], elbow: "down" }, { a: 6, e: 8 }] }),
      raise_hand_back: () => ({ view: "back", lean: 0, legs: [{ a: 4, k: 2 }, { a: 3, k: 2 }], arms: [{ a: 6, e: 4 }, { a: 152, e: -8 }] }),
      raise_hand_back_l: () => ({ view: "back", lean: 0, legs: [{ a: 4, k: 2 }, { a: 3, k: 2 }], arms: [{ a: 152, e: -8 }, { a: 6, e: 4 }] }),
      reach_wall: () => ({ lean: -2, ht: -6, legs: ST39b(), arms: [{ a: 6, e: 10 }, { ik: [17, -96] }] }),
      strain_pour: () => ({ lean: 14, bob: 21, ht: 12, legs: KN39b(), arms: [{ ik: [21, -26], elbow: "down" }, { ik: [20, -50], elbow: "down" }] }),
      sit_fire: () => ({ lean: 14, bob: 34, ht: 10, legs: [{ ik: [20, -2], bend: "up" }, { ik: [17, -2], bend: "up" }], arms: [{ ik: [22, -30], elbow: "down" }, { ik: [24, -31], elbow: "down" }] }),
    };
    for (const k in P39b) { if (POSE[k]) throw new Error("H2 rig: E039 pass B pose name taken: " + k); POSE[k] = P39b[k]; }
    window.H2.E039B = { POSES: Object.keys(P39b) };
  }
  // ---- H2-E039 engine pass B END (rig)
