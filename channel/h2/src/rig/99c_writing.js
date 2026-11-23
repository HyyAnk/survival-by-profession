
  // ================================================================ WRITING + SIGNS (2026-11-23, text pass) — rig side: poses only (any level, new names).
  // Stage side: src/stage/99l_writing.js (OBJ writing / sign, word.quad). Guide: pipeline/h2/guide/writing-text.md.
  //  · write_desk      standing, bent over a desk / counter / car bonnet, the writing hand forward-down, the other flat on the surface
  //  · write_sit_desk  seated at a desk (sit_chair legs), leaning in, the writing hand on the page, the other holding it flat
  //  · write_low       crouched writing low on a wall / door / the floor (chalk on a door, a mark on the road)
  //  · write_wall      standing square to a wall, the writing arm up and forward (marker / spray / brush at head height)
  //  · hold_sign       a card held up in front of the chest with both hands by its lower edge (OBJ sign sets the hands itself)
  //  · hold_sign_high  the card held up over the head with both hands
  // The writing hand of the write_* poses is a rest place only: OBJ writing's `writer` puts that hand on the tool every frame.
  {
    for (const k of ["write_desk", "write_sit_desk", "write_low", "write_wall", "hold_sign", "hold_sign_high"]) if (POSE[k]) throw new Error("H2 rig: writing pose name taken: " + k);
    POSE.write_desk = () => ({ lean: 24, ht: 10, legs: [{ a: 12, k: 6 }, { a: -10, k: 2 }], arms: [{ ik: [24, -50], elbow: "down" }, { ik: [27, -44], elbow: "down" }] });
    POSE.write_sit_desk = () => ({ lean: 14, bob: 20, ht: 10, legs: [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }], arms: [{ ik: [21, -40], elbow: "down" }, { ik: [25, -38], elbow: "down" }] });
    POSE.write_low = () => ({ lean: 18, bob: 18, ht: 4, legs: [{ ik: [9, 0] }, { ik: [-6, 0] }], arms: [{ ik: [13, -24], elbow: "down" }, { ik: [24, -40], elbow: "down" }] });
    POSE.write_wall = () => ({ lean: 3, ht: -4, legs: [{ a: 6, k: 3 }, { a: -6, k: 1 }], arms: [{ a: 10, e: 14 }, { ik: [24, -86], elbow: "down" }] });
    POSE.hold_sign = () => ({ lean: 1, ht: -2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [6, -60], elbow: "down" }, { ik: [22, -60], elbow: "down" }] });
    POSE.hold_sign_high = () => ({ lean: -2, ht: -10, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ ik: [-2, -98], elbow: "down" }, { ik: [12, -98], elbow: "down" }] });
  }
  // ---- writing + signs END (rig)
