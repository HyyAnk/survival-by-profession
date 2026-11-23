  // ================================================================ KIT GAPS 2026-11-23 (engine debt pass 4, rig side; stage side: src/stage/99l_kit_gaps41.js)
  //  · poses `glasses_reach` (the near hand at the glasses' hinge by the eye, the arm drawn over the head) and `glasses_hold` (the near hand
  //    low in front of the chest, the glasses in it) — the arm-1 layers of the steps `glasses_off` / `glasses_on` (guide/cast-items.md
  //    "Kit gaps 2026-11-23"); usable as plain poses or `arm1` layers too.
  //  · pose `carry_two` — both arms hanging straight down by the sides (a can / bucket / bag in each hand); the pair carry
  //    (`prop: { type, pair: true }`) holds the arms this way through every walk.
  {
    const headAt42 = (p, mx, my) => { const J = joints(p), a = J.head.ang * D2R; return [J.head.c[0] + mx * Math.cos(a) - my * Math.sin(a), J.head.c[1] + mx * Math.sin(a) + my * Math.cos(a)]; };
    const K42 = {
      glasses_reach: () => { const p = { lean: 1, ht: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: 20, e: 120 }] }, m = headAt42(p, 1.2, -0.8); return { ...p, arms: [p.arms[0], { ik: [m[0] + 0.6, m[1] + 1.0], elbow: "down" }], armFront: 1 }; },
      glasses_hold: () => ({ lean: 2, ht: 3, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { ik: [13, -50], elbow: "down" }] }),
      carry_two: () => ({ lean: -1, ht: 1, legs: [{ a: 4, k: 4 }, { a: -4, k: 4 }], arms: [{ a: -3, e: 3 }, { a: 4, e: 3 }] }),
    };
    for (const k in K42) { if (POSE[k]) throw new Error("H2 rig: pose name taken: " + k); POSE[k] = K42[k]; }
  }
