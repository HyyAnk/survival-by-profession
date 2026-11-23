  // ================================================================ WATER PASS 2026-11-23 (motion 43) — rig side (stage side: src/stage/99n_water43.js)
  // Guide: pipeline/h2/guide/water.md. New names only (no existing pose / cycle changes):
  //  · cycles `swim` (front crawl) and `swim_breast` (breaststroke) + poses of the same name: lying along the SURFACE, face down, drawn
  //    so the actor's y = the WATER LINE (the hip just under it, the back awash, the head and the recovering arm above). The stage cuts
  //    a swimmer at its own y by itself (99n: any actor whose pose / cycle is one of SURF43) — no sink keys, no `wade` needed.
  //  · cycle / pose `tow` — the rescuer's side stroke, head up, the near arm reaching back to the towed body (the stage's `tow` step
  //    grips it), the far arm sculling, a scissor kick; pose `towed` — on the back, face up, limp (the stage mirrors it so the head
  //    leads); poses `float_face` (a body floating face down, arms and legs hanging), `float_back` (face up, arms out), `z_float`
  //    (the dead face down, arms reaching forward). All of them: y = the water line.
  //  · poses `cl_reach`, `cl_heave`, `cl_knee` — the parts of a climb out (the stage's `climb_out` step places the hands on the lip
  //    itself; these are the fallbacks drawn as plain poses).
  {
    const R43 = D2R;
    const wrap43 = (u) => ((u % 1) + 1) % 1;
    const bump43 = (u, c, w) => { let d = Math.abs(u - c); d = Math.min(d, 1 - d); return d < w ? 0.5 + 0.5 * Math.cos((d / w) * Math.PI) : 0; };
    // a crawl arm: pull under the water (a 180 → 0 through 90 = straight down into the water), then the recovery over the back
    // (a 0 → −180 through −90 = straight up out of the water) with a high, bent elbow
    const crawlArm43 = (u) => {
      const a = 180 - 360 * u;
      if (a >= 0) return { a, e: 18 * Math.sin(a * R43) };
      const k = Math.sin(-a * R43);
      return { a, e: 78 * k };
    };
    const K43 = {};
    const C43 = {
      // front crawl: rot 80 about the hip (head end a little up); `lift` −52 puts the hip 6 units UNDER the water line (y = 0): the body
      // and legs under, the head half out, the recovering arm over the water
      swim: (ph) => {
        const u = wrap43(ph), br = bump43(u, 0.62, 0.16), kk = Math.sin(u * 6 * Math.PI);
        return {
          rot: 80 - 3 * br, pivot: [0, -46], lift: -52, air: true, sw43: "crawl",
          ht: -52 - 46 * br,
          legs: [{ a: 6 + 9 * kk, k: 12 + 8 * Math.max(0, kk) }, { a: 6 - 9 * kk, k: 12 + 8 * Math.max(0, -kk) }],
          arms: [crawlArm43(wrap43(u + 0.5)), crawlArm43(u)],
        };
      },
      // breaststroke: glide (arms out front) → out-sweep → in-sweep with the head up for the breath → arms shoot forward; frog kick
      swim_breast: (ph) => {
        const u = wrap43(ph), br = smooth(seg(u, 0.42, 0.6)) * (1 - smooth(seg(u, 0.74, 0.92)));
        let a, e;
        if (u < 0.3) { a = 174; e = 0; }
        else if (u < 0.55) { const v = smooth((u - 0.3) / 0.25); a = lerp(174, 112, v); e = lerp(0, 46, v); }
        else if (u < 0.7) { const v = smooth((u - 0.55) / 0.15); a = lerp(112, 44, v); e = lerp(46, 118, v); }
        else { const v = smooth((u - 0.7) / 0.3); a = lerp(44, 174, v); e = lerp(118, 0, v); }
        let la, lk; // the kick: legs straight (glide) → heels drawn up → kicked out and together
        if (u < 0.5) { la = 4; lk = 6; }
        else if (u < 0.72) { const v = smooth((u - 0.5) / 0.22); la = lerp(4, 46, v); lk = lerp(6, 104, v); }
        else { const v = smooth((u - 0.72) / 0.22 > 1 ? 1 : (u - 0.72) / 0.22); la = lerp(46, 4, v); lk = lerp(104, 6, v); }
        return {
          rot: 76 - 10 * br, pivot: [0, -46], lift: -53, air: true, sw43: "breast",
          ht: -66 + 22 * br,
          legs: [{ a: la + 3, k: lk }, { a: la - 3, k: lk * 0.94 }],
          arms: [{ a: a + 4, e }, { a: a - 4, e: e * 0.94 }],
        };
      },
      // the rescuer's side stroke: body inclined (rot 64), head up and forward, arm 0 back to the towed body (gripped by the stage),
      // arm 1 sculling under the water, a scissor kick
      tow: (ph) => {
        const u = wrap43(ph), s = Math.sin(u * 2 * Math.PI), c = Math.cos(u * 2 * Math.PI);
        return {
          rot: 62, pivot: [0, -46], lift: -58, air: true, sw43: "tow",
          ht: -50 + 4 * s,
          legs: [{ a: 18 + 24 * s, k: 34 + 26 * Math.max(0, s) }, { a: -8 - 20 * s, k: 18 + 20 * Math.max(0, -s) }],
          arms: [{ a: -18, e: 30 }, { a: 120 - 46 * c, e: 40 + 30 * s }],
        };
      },
    };
    // poses (held): y = the water line
    K43.swim = () => C43.swim(0.25);
    K43.swim_breast = () => C43.swim_breast(0.1);
    K43.tow = () => C43.tow(0.25);
    // on the back, face up, limp (rot −82: the head end a little up); the stage mirrors it (face) so the head leads toward the rescuer
    K43.towed = () => ({ rot: -80, pivot: [0, -46], lift: -49, air: true, sw43: "towed", ht: 8, legs: [{ a: 6, k: 10 }, { a: -2, k: 6 }], arms: [{ a: -100, e: 20 }, { a: -70, e: 24 }] });
    // (lift: the hip goes −46 − lift units down: −49 = 3 under the water line)
    // a body floating face down: the back awash, the head down in the water, arms and legs hanging toward the bottom
    K43.float_face = () => ({ rot: 90, pivot: [0, -46], lift: -46.5, air: true, sw43: "float", ht: 40, legs: [{ a: 30, k: 32 }, { a: 18, k: 22 }], arms: [{ a: 76, e: 26 }, { a: 96, e: 16 }] });
    // face up, arms out to the sides
    K43.float_back = () => ({ rot: -88, pivot: [0, -46], lift: -47, air: true, sw43: "float", ht: 4, legs: [{ a: 8, k: 8 }, { a: 2, k: 4 }], arms: [{ a: -112, e: 22 }, { a: -68, e: 26 }] });
    // the dead floating face down, arms reaching on ahead of the head (they still grab as they drift)
    K43.z_float = () => ({ rot: 90, pivot: [0, -46], lift: -46, air: true, sw43: "float", ht: 30, legs: [{ a: 22, k: 30 }, { a: 10, k: 20 }], arms: [{ a: 178, e: -6 }, { a: 168, e: 4 }] });
    // climb out (fallbacks; the stage's climb_out step places the hands on the lip): arms up on the lip / heaving / a knee over
    K43.cl_reach = () => ({ lean: 4, ht: -16, air: true, legs: [{ a: 8, k: 12 }, { a: -4, k: 16 }], arms: [{ a: 170, e: -8 }, { a: 162, e: -12 }] });
    K43.cl_heave = () => ({ lean: 18, ht: 4, air: true, legs: [{ a: 10, k: 30 }, { a: -10, k: 20 }], arms: [{ ik: [14, -58], elbow: "back" }, { ik: [20, -58], elbow: "back" }] });
    K43.cl_knee = () => ({ lean: 30, ht: 8, legs: [{ ik: [18, -30], bend: "fwd" }, { a: -10, k: 14 }], arms: [{ ik: [22, -30], elbow: "back" }, { ik: [28, -30], elbow: "back" }] });
    for (const k in C43) { if (CYCLE[k]) throw new Error("H2 rig: cycle name taken: " + k); CYCLE[k] = C43[k]; }
    for (const k in K43) { if (POSE[k]) throw new Error("H2 rig: pose name taken: " + k); POSE[k] = K43[k]; }
    // the stage reads which names put a figure AT the surface (its y = the water line) and what each does
    window.H2.WATER43 = { SURF: new Set(["swim", "swim_breast", "tow", "towed", "float_face", "float_back", "z_float"]), STROKE: { swim: "crawl", swim_breast: "breast", tow: "tow" } };
  }
