  // ================================================================ BARRICADE PASS 2026-11-23 (motion 45) — rig side (stage side: src/stage/99o_barricade45.js)
  // Guide: pipeline/h2/guide/barricades.md. New pose names only (no existing pose / cycle / prop changes) — a shot that names none of
  // them draws as before. Facing right, feet at 0, figure units (100 = the figure). Hand 0 = the near / support hand, hand 1 = the tool hand.
  //  · brace_shoulder45 — the shoulder driven into a door / a barricade in front of him, forearms flat on it, legs driven back
  //  · brace_back45 — his BACK against the door behind him (face = away from it), heels dug in ahead, palms flat on the door at the hips
  //  · brace_low45 — slid down, sitting against the door behind him, knees up, palms on the floor (after a hit drives him down)
  //  · push_hold45 — leaning into a heavy piece of furniture in front of him (hands at its side; the stage's push grip puts them ON it)
  //  · wedge45 — crouched, jamming a chair under a door handle ahead of him (both hands low on the chair)
  //  · hold_board45 — a board held up flat against a window / door ahead with both hands (head height)
  //  · hammer_up45 → hammer_hit45 — hand 0 holds the board (the stage's board grip), hand 1 swings the hammer: up behind the head → on the nail
  //  · pulled45 — grabbed by the WRIST through a gap ahead: the held arm 0 stretched out to it, leaning back, heels skidding, hand 1 clawing at the grip
  //  · pulled_back45 — grabbed by the COLLAR / the backpack from a gap BEHIND him: lurching forward away from it, both arms flailing ahead
  //  · help_pull45 — an ally behind the grabbed one, both hands on him (the stage's grip), leaning back hard, heels dug in
  //  · arm_chop45_wind → arm_chop45 — a one-hand tool raised high, chopped down onto an arm reaching out of a gap ≈ 32 ahead at waist height
  //  · arm_stab45 — a short blade driven straight into an arm at chest height ≈ 30 ahead (a knife, a screwdriver)
  //  · arm_bash45_wind → arm_bash45 — a two-hand tool (bar, axe, bat) swung down onto the arms at the gap
  {
    if (POSE.brace_shoulder45) throw new Error("H2 rig: motion-45 pose name taken: brace_shoulder45");
    Object.assign(POSE, {
      brace_shoulder45: () => ({ lean: 24, bob: 9, ht: 8, legs: [{ a: 26, k: 30 }, { a: -40, k: 6 }], arms: [{ ik: [19, -70], elbow: "down" }, { ik: [18, -60], elbow: "down" }] }),
      brace_back45: () => ({ lean: -12, bob: 9, ht: -6, legs: [{ a: 34, k: 26 }, { a: 22, k: 30 }], arms: [{ ik: [-11, -46], elbow: "up" }, { ik: [-12, -54], elbow: "up" }] }),
      brace_low45: () => ({ lean: -10, bob: 40, ht: -8, legs: [{ a: 72, k: 118 }, { a: 64, k: 104 }], arms: [{ ik: [-10, -4], elbow: "up" }, { ik: [-6, -6], elbow: "up" }] }),
      push_hold45: () => ({ lean: 30, bob: 10, ht: 6, legs: [{ a: 32, k: 34 }, { a: -42, k: 6 }], arms: [{ ik: [26, -56], elbow: "down" }, { ik: [25, -62], elbow: "down" }] }),
      wedge45: () => ({ lean: 30, bob: 24, ht: 10, legs: [{ a: 52, k: 86 }, { a: -24, k: 46 }], arms: [{ ik: [26, -42], elbow: "down" }, { ik: [24, -36], elbow: "down" }] }),
      hold_board45: () => ({ lean: 4, bob: 2, ht: -4, legs: [{ a: 12, k: 6 }, { a: -10, k: 2 }], arms: [{ ik: [20, -86], elbow: "down" }, { ik: [21, -78], elbow: "down" }] }),
      hammer_up45: () => ({ lean: -2, bob: 2, ht: -4, legs: [{ a: 12, k: 6 }, { a: -10, k: 2 }], arms: [{ ik: [21, -84], elbow: "down" }, { a: 160, e: 96 }] }),
      hammer_hit45: () => ({ lean: 6, bob: 3, ht: 0, legs: [{ a: 14, k: 8 }, { a: -10, k: 2 }], arms: [{ ik: [21, -84], elbow: "down" }, { ik: [20, -74], elbow: "down" }] }),
      pulled45: () => ({ lean: -20, bob: 6, ht: -8, legs: [{ a: 30, k: 6 }, { a: -24, k: 30 }], arms: [{ ik: [28, -64], elbow: "down" }, { ik: [20, -62], elbow: "down" }] }),
      pulled_back45: () => ({ lean: 24, bob: 6, ht: 10, legs: [{ a: 34, k: 34 }, { a: -30, k: 12 }], arms: [{ a: 72, e: 26 }, { a: 112, e: 34 }] }),
      help_pull45: () => ({ lean: -24, bob: 8, ht: -6, legs: [{ a: 24, k: 8 }, { a: -34, k: 30 }], arms: [{ ik: [20, -56], elbow: "down" }, { ik: [21, -60], elbow: "down" }] }),
      arm_chop45_wind: () => ({ lean: -6, bob: 3, ht: -2, legs: [{ a: 16, k: 12 }, { a: -20, k: 6 }], arms: [{ a: 48, e: 30 }, { a: 168, e: 44 }] }),
      arm_chop45: () => ({ lean: 18, bob: 8, ht: 6, legs: [{ a: 30, k: 26 }, { a: -26, k: 4 }], arms: [{ a: 30, e: 34 }, { ik: [29, -50], elbow: "down" }] }),
      arm_stab45: () => ({ lean: 14, bob: 4, ht: 2, legs: [{ a: 28, k: 18 }, { a: -24, k: 4 }], arms: [{ a: 36, e: 40 }, { ik: [29, -62], elbow: "down" }] }),
      arm_bash45_wind: () => ({ lean: -8, bob: 3, ht: -4, legs: [{ a: 16, k: 12 }, { a: -20, k: 6 }], arms: [{ a: 166, e: 30 }, { a: 172, e: 24 }] }),
      arm_bash45: () => ({ lean: 22, bob: 10, ht: 8, legs: [{ a: 32, k: 30 }, { a: -26, k: 4 }], arms: [{ ik: [24, -50], elbow: "down" }, { ik: [26, -52], elbow: "down" }] }),
    });
    // the hammer swing: hand 1's tool is the hammer (PROPS.hammer), its head ≈ 9 past the fist; the board hand stays on the board
    window.H2.B45R = { POSES: ["brace_shoulder45", "brace_back45", "brace_low45", "push_hold45", "wedge45", "hold_board45", "hammer_up45", "hammer_hit45", "pulled45", "pulled_back45", "help_pull45", "arm_chop45_wind", "arm_chop45", "arm_stab45", "arm_bash45_wind", "arm_bash45"] };
  }
  // ---- barricade pass (motion 45) END (rig)
