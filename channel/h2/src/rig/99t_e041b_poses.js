  // ---- H2-E041 engine pass B (2026-12-01) — rig side (stage: src/stage/99t_e041b_*.js). Guide aircraft.md "H2-E041 items (pass B)".
  // New names only:
  //  · poses `evac_jump` (out of the door onto an escape slide: arms crossed on the chest, legs together thrown forward), `evac_slide`
  //    (sitting on the slide, legs straight ahead, leaning back a little, arms crossed — the stage turns it to the slope), `evac_carry` (the
  //    same with both arms wrapped round someone held on the lap), `evac_lap` (the small one held: curled, knees up), `evac_limp` (a body
  //    sliding back down loose, arms trailing), `rope_let_go` (hands open off a rope, falling away backward), `sill_haul` (leaning out over a
  //    window sill, both arms down to a rope / a collar);
  //  · cycles / poses `z_claw_up` (the dead clawing up a soft slide on hands and knees — the stage turns it to the slope), `palms_burn`
  //    (both palms held out and shaken: rope burn), `rope_haul_up` (at a sill, hauling a rope up hand over hand, rocking back).
  {
    const w41 = (u) => ((u % 1) + 1) % 1, TAU = 2 * Math.PI;
    const C41 = {
      z_claw_up: (ph) => { const u = w41(ph), s = Math.sin(u * TAU), c = Math.cos(u * TAU); return { lean: 62, bob: 24, ht: -38, air: true, legs: [{ a: 48 + 24 * s, k: 78 + 18 * Math.max(0, s) }, { a: 48 - 24 * s, k: 78 + 18 * Math.max(0, -s) }], arms: [{ a: 156 + 20 * c, e: -8 - 14 * Math.max(0, c) }, { a: 150 - 20 * c, e: -8 - 14 * Math.max(0, -c) }] }; },
      palms_burn: (ph) => { const u = w41(ph), s = Math.sin(u * TAU * 2); return { lean: 10, bob: 3, ht: 14, legs: [{ a: 8, k: 8 }, { a: -8, k: 6 }], arms: [{ a: 62 + 7 * s, e: 34 - 10 * s }, { a: 50 - 7 * s, e: 40 + 10 * s }] }; },
      rope_haul_up: (ph) => { const u = w41(ph), s = Math.sin(u * TAU), c = Math.cos(u * TAU); return { lean: 16 - 12 * Math.max(0, s), bob: 2 + 2 * Math.max(0, s), ht: 8, legs: [{ ik: [12, 0], bend: "fwd" }, { ik: [-14, 0], bend: "fwd" }], arms: [{ ik: [20, -44 - 9 * s], elbow: "down" }, { ik: [22, -40 + 9 * s], elbow: "down" }] }; },
    };
    const K41 = {
      z_claw_up: () => C41.z_claw_up(0.2),
      palms_burn: () => C41.palms_burn(0.1),
      rope_haul_up: () => C41.rope_haul_up(0.1),
      evac_jump: () => ({ lean: -8, bob: 4, ht: 4, air: true, legs: [{ a: 62, k: 22 }, { a: 50, k: 30 }], arms: [{ a: 48, e: 118 }, { a: 40, e: 124 }] }),
      evac_slide: () => ({ lean: -24, bob: 45, ht: 8, air: true, legs: [{ ik: [42, -4] }, { ik: [38, -3], bend: "up" }], arms: [{ a: 44, e: 122 }, { a: 36, e: 128 }] }),
      evac_carry: () => ({ lean: -20, bob: 45, ht: 10, air: true, legs: [{ ik: [42, -4] }, { ik: [38, -3], bend: "up" }], arms: [{ ik: [16, -24], elbow: "down" }, { ik: [18, -30], elbow: "down" }] }),
      evac_lap: () => ({ lean: -6, bob: 40, ht: 6, air: true, legs: [{ ik: [22, -8], bend: "up" }, { ik: [18, -6], bend: "up" }], arms: [{ a: 60, e: 80 }, { a: 50, e: 86 }] }),
      evac_limp: () => ({ lean: -72, bob: 44, ht: -24, air: true, legs: [{ a: 80, k: 12 }, { a: 66, k: 26 }], arms: [{ a: 196, e: -10 }, { a: 178, e: -24 }] }),
      rope_let_go: () => ({ lean: -24, bob: 0, ht: -22, air: true, legs: [{ a: 22, k: 34 }, { a: -8, k: 16 }], arms: [{ a: 150, e: -24 }, { a: 132, e: -30 }] }),
      sill_haul: () => ({ lean: 58, bob: 10, ht: 20, legs: [{ ik: [-6, 0], bend: "fwd" }, { ik: [-20, 0], bend: "fwd" }], arms: [{ ik: [34, -22], elbow: "down" }, { ik: [38, -16], elbow: "down" }] }),
    };
    for (const k in C41) { if (CYCLE[k]) throw new Error("H2 rig: cycle name taken: " + k); CYCLE[k] = C41[k]; }
    for (const k in K41) { if (POSE[k]) throw new Error("H2 rig: pose name taken: " + k); POSE[k] = K41[k]; }
  }
