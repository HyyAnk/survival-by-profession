  // ---- H2-E040 engine pass B (2026-11-25) — rig side (stage: src/stage/99y_e040b_*.js). Guide water.md / boats.md "H2-E040 items (pass B)".
  // New names only:
  //  · cycle / pose `wheel_wind` — standing braced at a big hand wheel, feet apart, the body pumping into each pull (the stage's `wind_wheel`
  //    step lays both hands on the rim; alone the hands work in front of the chest).
  //  · cycle / pose `swim_push` — a swimmer pushing a float ahead of him: AT the surface (y = the water line, like `swim`), both arms forward
  //    on the float, head up, a flutter kick (the stage cuts it at its own y: added to H2.WATER43.SURF).
  //  · cycle / pose `rope_wade` — hand over hand along a rope at chest height while wading (feet on the bottom): the stage's `rope_walk` step
  //    puts the hands ON the rope; alone they reach up and forward in turn.
  //  · poses `rope_hang_ankle` (on a rope, one boot yanked down: the body jolted off the wall, arms up the rope), `pulled_down` (falling off a
  //    rope / a wall backward, arms flung up), `ladder_back` (on a rope ladder seen from behind: hands up the side ropes, a foot on a rung),
  //    `float_sit` (sitting on a float, knees up, hands on it), `float_hold` (in the water at a float's end, both forearms over it).
  {
    const w40 = (u) => ((u % 1) + 1) % 1;
    const C40 = {
      wheel_wind: (ph) => {
        const s = Math.sin(w40(ph) * 2 * Math.PI), c = Math.cos(w40(ph) * 2 * Math.PI);
        return { lean: 12 + 9 * s, bob: 4 + 3 * Math.max(0, s), ht: 2 - 4 * s, legs: [{ ik: [14, 0], bend: "fwd" }, { ik: [-18, 0], bend: "fwd" }],
          arms: [{ ik: [22 + 4 * c, -62 - 8 * s], elbow: "down" }, { ik: [24 - 4 * c, -70 + 8 * s], elbow: "down" }] };
      },
      swim_push: (ph) => {
        const u = w40(ph), kk = Math.sin(u * 6 * Math.PI), br = Math.sin(u * 2 * Math.PI);
        return { rot: 66, pivot: [0, -46], lift: -54, air: true, sw43: "push", ht: -40 - 6 * br,
          legs: [{ a: 4 + 12 * kk, k: 14 + 10 * Math.max(0, kk) }, { a: 4 - 12 * kk, k: 14 + 10 * Math.max(0, -kk) }],
          arms: [{ a: 168 + 4 * br, e: -16 }, { a: 160 - 4 * br, e: -20 }] };
      },
      rope_wade: (ph) => {
        const u = w40(ph), s = Math.sin(u * 2 * Math.PI), c = Math.cos(u * 2 * Math.PI);
        return { lean: 8, bob: 1.5 * Math.abs(s), ht: -4, legs: [{ a: 10 * s, k: 10 + 8 * Math.max(0, s) }, { a: -10 * s, k: 10 + 8 * Math.max(0, -s) }],
          arms: [{ ik: [20 + 8 * c, -64 - 4 * s], elbow: "down" }, { ik: [20 - 8 * c, -64 + 4 * s], elbow: "down" }] };
      },
    };
    const K40 = {
      wheel_wind: () => C40.wheel_wind(0.25),
      swim_push: () => C40.swim_push(0.2),
      rope_wade: () => C40.rope_wade(0),
      // on a rope (side view, the wall to the right), the near boot yanked down from below: body pulled off the wall, arms up the rope
      rope_hang_ankle: () => ({ lean: -14, bob: 0, ht: -20, air: true, legs: [{ a: -6, k: 4 }, { a: 34, k: 48 }], arms: [{ a: 172, e: -8 }, { a: 166, e: -14 }] }),
      // falling backward off a rope / a wall: arms flung up, legs kicking
      pulled_down: () => ({ lean: -30, bob: 0, ht: -26, air: true, legs: [{ a: 26, k: 40 }, { a: -10, k: 18 }], arms: [{ a: 160, e: -30 }, { a: 128, e: -20 }] }),
      // on a rope ladder from behind: hands up the side ropes, one foot on a rung, the other lifting
      ladder_back: () => ({ view: "back", lean: 0, bob: 0, ht: -10, air: true, legs: [{ ik: [-7, -6] }, { ik: [7, -18] }], arms: [{ ik: [-11, -78] }, { ik: [11, -88] }] }),
      // sitting on a float on the water: knees up, both hands on it at the sides
      float_sit: () => ({ lean: 6, bob: 30, ht: -6, legs: [{ ik: [22, -4], bend: "up" }, { ik: [18, -2], bend: "up" }], arms: [{ ik: [-6, -30], elbow: "back" }, { ik: [10, -30], elbow: "down" }] }),
      // in the water at a float's end, both forearms over it (y = the water line; the stage cuts it)
      float_hold: () => ({ rot: 30, pivot: [0, -46], lift: -56, air: true, sw43: "float", ht: -30, legs: [{ a: 20, k: 30 }, { a: -6, k: 20 }], arms: [{ a: 120, e: 60 }, { a: 112, e: 66 }] }),
    };
    for (const k in C40) { if (CYCLE[k]) throw new Error("H2 rig: cycle name taken: " + k); CYCLE[k] = C40[k]; }
    for (const k in K40) { if (POSE[k]) throw new Error("H2 rig: pose name taken: " + k); POSE[k] = K40[k]; }
    if (window.H2 && window.H2.WATER43) { window.H2.WATER43.SURF.add("swim_push"); window.H2.WATER43.SURF.add("float_hold"); window.H2.WATER43.STROKE.swim_push = "crawl"; }
  }
