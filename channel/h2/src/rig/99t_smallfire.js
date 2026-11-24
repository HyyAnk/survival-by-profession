  // ================================================================ SMALL FIRE / COOKING PASS 2026-11-24 — rig side (stage side: src/stage/99t_smallfire.js)
  // Guide: pipeline/h2/guide/small-fires.md. NEW names only (no existing prop / pose / cycle drawing changes, no motion level): a shot that
  // names none of them draws as before. Facing right, feet at 0, figure units (100 = the figure). Hand 0 = the near / support hand, hand 1 =
  // the working hand. The fire / the flame of a match / a lighter / the steam are STAGE drawings (they change over time); these are the
  // hand-held things and the body.
  //  · props: kettle (camp kettle with a spout and a bail handle; `cloth: true` = a cloth round the handle), ferro_rod (rod + striker),
  //    flint_steel (a flint + a C-shaped striker), poke_stick (a long thin stick, forearm frame), firewood (one split stick, forearm frame),
  //    wood_armful (an armful of sticks across the chest), tinder (a little nest of dry grass), rag_torch (a stick with a rag wound round its
  //    head; its flame is a stage carry_fire), spoon (a long wooden spoon, forearm frame), mug_tin (an enamel camp mug), match_box (closed
  //    matchbox held flat; the lit match is drawn by the stage), water_bottle_sf (a plastic bottle for dousing / pouring)
  //  · poses: lay_fire (kneeling, both hands low on the fire's base), match_strike (standing, the match drawn across the box at the chest),
  //    match_kneel (kneeling, the lit match cupped low at the base), lighter_kneel (kneeling, the lighter held low at the base, the other hand
  //    cupping), ferro_up / ferro_down (kneeling over the tinder, the striker drawn down the rod), blow_fire (on hands and knees, the face
  //    low at the base), fan_fire (kneeling, hand 1 fanning — cycle `fan_fire`), feed_fire (crouched, hand 1 setting a stick on the fire),
  //    poke_fire (crouched, a stick driven into the fire low ahead), douse_pour (bent over, a pot / bucket tipped out low ahead with both
  //    hands), scoop_dirt / throw_dirt (crouched scooping, then flinging dirt ahead), smother_fire (kneeling, a blanket pressed down on the
  //    fire ahead), blow_candle (bent toward a flame at chest height ahead, lips pursed), stir_pot (crouched, a spoon in a pot low ahead —
  //    cycle `stir_pot`), roast_sit (sat on the ground, a stick held out over the fire), roast_crouch, hold_out (an arm out at shoulder
  //    height, something held away from the body: a burning letter), light_held (hand 0 holds a flame up to the far corner of
  //    what hand 1 holds out), warm_hands (sat / kneeling, both palms out to the fire), carry_wood
  //    (an armful of sticks at the chest), pot_lift (crouched, a pot / kettle lifted off the fire by its handle), cup_drink (a mug at the lips)
  //  · cycles: fan_fire, stir_pot, ferro (the striker scraping down the rod, 3 strokes a second at rate 1), stomp_fire (stamping the embers)
  {
    if (PROPS.kettle || POSE.lay_fire) throw new Error("H2 rig: small-fire name taken (kettle / lay_fire)");
    const SF = {};
    // ---- props
    // kettle: { color? ("#8b949a" aluminium; "#3b4a44" enamel), cloth?: true (a cloth wrapped round the bail where the hand holds it) } — held by the
    //   bail at the hand, the body below it; spout forward. ~11 wide, 9 tall. POUR spout ≈ (10.6, 4.6) (the stage adds POUR.kettle).
    PROPS.kettle = (g, o) => {
      const c = (o && o.color) || "#8b949a", sh = c === "#8b949a" ? "#c3cace" : "#ffffff";
      el("path", { d: "M-4.6,6.2 C-6.2,2.2 -3,-0.2 0,0 C3,-0.2 6.2,2.2 4.6,6.2", fill: "none", stroke: INK, "stroke-width": 0.9 }, g); // the bail (over the hand at 0,0)
      el("path", { d: "M5.6,9.2 C7.8,8.8 9.2,6.6 10.8,4.4 L11.6,4.9 C10.4,7.6 9,10.4 6.2,11.6 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); // spout
      el("path", { d: "M-5.4,6.4 L5.4,6.4 C6.6,8.6 6.8,12.6 5.6,14.6 L-5.6,14.6 C-6.8,12.6 -6.6,8.6 -5.4,6.4 Z", fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-3.6,6.4 C-3.6,5 3.6,5 3.6,6.4 Z", fill: c, stroke: INK, "stroke-width": 0.7 }, g); // lid
      el("path", { d: "M-0.7,5.4 L-0.7,4.6 L0.7,4.6 L0.7,5.4", fill: "none", stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: "M-3.8,8 C-4.4,10 -4.2,12 -3.6,13.4", fill: "none", stroke: sh, "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.8 }, g);
      if (o && o.cloth) el("path", { d: "M-2.6,-0.4 C-1,-2.2 1.6,-2.2 2.8,-0.6 L2.2,1.6 C1,0.4 -1,0.4 -2,1.8 Z", fill: o.clothColor || "#c94a3a", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
    };
    PROP_UPRIGHT.add("kettle"); PROP_HANG.add("kettle");
    // ferro_rod: the rod upright in the fist (its tip down at the tinder in ferro poses: forearm frame) — rod ≈ 9 long, a black handle
    PROPS.ferro_rod = (g) => {
      el("path", { d: "M-1.3,-3 L1.3,-3 L1.3,3 L-1.3,3 Z", fill: "#2b2b2b", stroke: INK, "stroke-width": 0.6 }, g);
      el("path", { d: "M0,3 L0,11", stroke: "#6c6f72", "stroke-width": 1.5, "stroke-linecap": "round" }, g);
      el("path", { d: "M0,3.6 L0,10.4", stroke: "#a7aaad", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    };
    // flint_steel: a grey flint stone in the fist and a C-shaped steel striker over it
    PROPS.flint_steel = (g) => {
      el("path", { d: "M-2.4,-1 L1.8,-2.6 L3,0.6 L-0.4,2.6 L-2.8,1.4 Z", fill: "#8d8f8a", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1,-3.6 C-4,-3.6 -4,0.4 -1,0.4 L3,0.4", fill: "none", stroke: "#3d4144", "stroke-width": 1.1, "stroke-linecap": "round" }, g);
    };
    // poke_stick: a long thin stick, forearm frame (along the forearm, past the fist): tip ≈ 34 out; `burnt` tip charred dark
    PROPS.poke_stick = (g, o) => {
      el("path", { d: "M-3,0 L34,0", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, g);
      el("path", { d: "M-3,0 L34,0", stroke: "#8a6a44", "stroke-width": 1.1, "stroke-linecap": "round" }, g);
      el("path", { d: "M29,0 L34,0", stroke: (o && o.burnt === false) ? "#8a6a44" : "#2a1d14", "stroke-width": 1.3, "stroke-linecap": "round" }, g);
      el("path", { d: "M12,0 L15,-2.4 M22,0 L24.6,2", stroke: "#8a6a44", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
    };
    // firewood: one split stick in the fist, forearm frame (≈ 22 long)
    PROPS.firewood = (g, o) => {
      const c = (o && o.color) || "#7b5a38";
      el("path", { d: "M-4,-1.8 L18,-2.2 L19,0 L18,2 L-4,1.8 L-5,0 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1,0 L15,-0.4", stroke: "#5a4028", "stroke-width": 0.5 }, g);
      el("ellipse", { cx: 18.6, cy: 0, rx: 0.9, ry: 2, fill: "#c9a676", stroke: INK, "stroke-width": 0.5 }, g);
    };
    // wood_armful: sticks held across the chest (upright frame: the bundle lies across, ≈ 26 long, from x −13 to +13 about the hand)
    PROPS.wood_armful = (g) => {
      [[-1.2, "#7b5a38"], [0.8, "#6a4c30"], [2.6, "#8a6844"], [-3, "#6a4c30"], [4.2, "#7b5a38"]].forEach(([y, c], i) => {
        const a = (i - 2) * 1.5, x0 = -13 + (i % 2) * 1.6, x1 = 13 - (i % 3);
        el("path", { d: `M${x0},${n2(y - 1.2 + a * 0.1)} L${x1},${n2(y - 1.2 - a * 0.1)} L${x1},${n2(y + 1.2 - a * 0.1)} L${x0},${n2(y + 1.2 + a * 0.1)} Z`, fill: c, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      });
    };
    PROP_UPRIGHT.add("wood_armful");
    // tinder: a small nest of dry grass in the cupped hand
    PROPS.tinder = (g) => {
      el("path", { d: "M-4,0.6 C-4,-2.6 4,-2.6 4,0.6 C2.4,2 -2.4,2 -4,0.6 Z", fill: "#d8c37a", stroke: "#8a7a3a", "stroke-width": 0.6 }, g);
      el("path", { d: "M-3,-0.6 C-1,-2.4 1,-1 3,-2 M-2.4,0.4 C0,-1.4 1.6,0.4 3.2,-0.6", fill: "none", stroke: "#a8913f", "stroke-width": 0.4 }, g);
    };
    PROP_UPRIGHT.add("tinder");
    // rag_torch: a stick with a rag wound round its head (forearm frame: head ≈ 24 out); its fire = a stage carry_fire at (SF.TORCH_TIP)
    PROPS.rag_torch = (g, o) => {
      el("path", { d: "M-4,0 L22,0", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, g);
      el("path", { d: "M-4,0 L22,0", stroke: "#8a6a44", "stroke-width": 1.4, "stroke-linecap": "round" }, g);
      el("path", { d: "M18,-2.6 L27,-2.4 C28.4,-2.2 28.4,2.2 27,2.4 L18,2.6 Z", fill: (o && o.burnt) ? "#2a2420" : (o && o.color) || "#d9cdb2", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M20,-2.5 L19.4,2.5 M23,-2.4 L22.4,2.4 M25.6,-2.3 L25,2.3", stroke: "#8f8470", "stroke-width": 0.5 }, g);
    };
    SF.TORCH_TIP = 25; // units along the forearm frame from the fist to the rag's middle
    // spoon: a long wooden spoon, forearm frame (bowl ≈ 18 out)
    PROPS.spoon = (g) => {
      el("path", { d: "M-2,0 L15,0", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round" }, g);
      el("path", { d: "M-2,0 L15,0", stroke: "#b08a5a", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
      el("ellipse", { cx: 18, cy: 0, rx: 3.2, ry: 1.9, fill: "#b08a5a", stroke: INK, "stroke-width": 0.7 }, g);
    };
    // mug_tin: an enamel camp mug held by its handle (handle at the hand, body forward); `steam` is a stage overlay
    PROPS.mug_tin = (g, o) => {
      const c = (o && o.color) || "#f1efe8";
      el("path", { d: "M1.4,-2.4 L8.6,-2.4 L8.4,4.2 C8.4,5 1.6,5 1.6,4.2 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M1.4,-2.4 L8.6,-2.4", stroke: "#2f4a6a", "stroke-width": 0.9 }, g);
      el("path", { d: "M1.5,-1 C-1.4,-1 -1.4,3 1.6,3", fill: "none", stroke: INK, "stroke-width": 1.4 }, g);
    };
    PROP_UPRIGHT.add("mug_tin");
    // match_box: a closed matchbox held flat in the fist (the struck match = stage `__match_sf`)
    PROPS.match_box = (g) => {
      el("path", { d: "M-3.4,-1.6 L3.4,-1.6 L3.4,1.6 L-3.4,1.6 Z", fill: "#e6c44a", stroke: INK, "stroke-width": 0.6 }, g);
      el("path", { d: "M-3.4,-1.6 L3.4,-1.6 L3.4,-0.9 L-3.4,-0.9 Z", fill: "#6b3a22" }, g);
      el("path", { d: "M-1.6,-0.2 L1.6,-0.2 L1.6,0.9 L-1.6,0.9 Z", fill: "#c8322a" }, g);
    };
    PROP_UPRIGHT.add("match_box");
    // water_bottle_sf: a clear plastic bottle, held by its body (cap up); POUR spout ≈ (0, −10.6)
    PROPS.water_bottle_sf = (g) => {
      el("path", { d: "M-2.4,-6.6 C-2.4,-8 -1,-8.6 -1,-9.4 L-1,-10.4 L1,-10.4 L1,-9.4 C1,-8.6 2.4,-8 2.4,-6.6 L2.4,5 C2.4,5.8 -2.4,5.8 -2.4,5 Z", fill: "#cfe8f2", "fill-opacity": 0.85, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.2,-11.4 L1.2,-11.4 L1.2,-10.2 L-1.2,-10.2 Z", fill: "#3a78b8", stroke: INK, "stroke-width": 0.5 }, g);
      el("path", { d: "M-2,-1 L2,-1 L2,4.6 L-2,4.6 Z", fill: "#8fcbe6", opacity: 0.8 }, g);
    };
    PROP_UPRIGHT.add("water_bottle_sf");

    // ---- poses (kneel = KN; the hands' ik points are absolute: feet at 0, up = −)
    const KN = () => [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    const CR = () => [{ ik: [10, 0] }, { ik: [-7, 0] }];
    const SIT = () => [{ ik: [26, -2], bend: "up" }, { ik: [22, -2], bend: "up" }];
    Object.assign(POSE, {
      lay_fire: () => ({ lean: 48, bob: 22, ht: 14, legs: KN(), arms: [{ ik: [25, -7], elbow: "down" }, { ik: [28, -9], elbow: "down" }] }),
      match_strike: () => ({ lean: 4, ht: 10, legs: [{ a: 6, k: 2 }, { a: -6, k: 1 }], arms: [{ ik: [14, -62], elbow: "down" }, { ik: [22, -65], elbow: "down" }] }),
      match_kneel: () => ({ lean: 46, bob: 22, ht: 12, legs: KN(), arms: [{ ik: [25, -12], elbow: "down" }, { ik: [27, -10], elbow: "down" }] }),
      lighter_kneel: () => ({ lean: 46, bob: 22, ht: 12, legs: KN(), arms: [{ ik: [26, -13], elbow: "down" }, { ik: [27, -9], elbow: "down" }] }),
      ferro_up: () => ({ lean: 50, bob: 22, ht: 14, legs: KN(), arms: [{ ik: [26, -16], elbow: "down" }, { ik: [24, -20], elbow: "down" }] }),
      ferro_down: () => ({ lean: 52, bob: 22, ht: 14, legs: KN(), arms: [{ ik: [26, -16], elbow: "down" }, { ik: [28, -8], elbow: "down" }] }),
      blow_fire: () => ({ lean: 74, bob: 30, ht: 6, legs: KN(), arms: [{ ik: [20, -1], elbow: "up" }, { ik: [16, -1], elbow: "up" }] }),
      fan_fire: () => SF.fan(0),
      feed_fire: () => ({ lean: 34, bob: 16, ht: 12, legs: CR(), arms: [{ ik: [16, -26], elbow: "down" }, { ik: [30, -14], elbow: "down" }] }),
      poke_fire: () => ({ lean: 28, bob: 16, ht: 14, legs: CR(), arms: [{ ik: [14, -28], elbow: "down" }, { ik: [20, -30], elbow: "down" }] }),
      douse_pour: () => ({ lean: 36, bob: 6, ht: 18, legs: [{ a: 18, k: 16 }, { a: -14, k: 6 }], arms: [{ ik: [26, -40], elbow: "down" }, { ik: [24, -50], elbow: "down" }] }),
      scoop_dirt: () => ({ lean: 50, bob: 18, ht: 12, legs: CR(), arms: [{ ik: [22, -2], elbow: "down" }, { ik: [25, -2], elbow: "down" }] }),
      throw_dirt: () => ({ lean: 22, bob: 12, ht: 6, legs: CR(), arms: [{ ik: [30, -34], elbow: "down" }, { ik: [32, -30], elbow: "down" }] }),
      smother_fire: () => ({ lean: 58, bob: 22, ht: 12, legs: KN(), arms: [{ ik: [30, -6], elbow: "down" }, { ik: [34, -5], elbow: "down" }] }),
      blow_candle: () => ({ lean: 26, bob: 6, ht: 14, legs: [{ a: 12, k: 10 }, { a: -10, k: 4 }], arms: [{ a: 14, e: 30 }, { a: -4, e: 14 }] }),
      stir_pot: () => SF.stir(0),
      roast_sit: () => ({ lean: 10, bob: 38, ht: 4, legs: SIT(), arms: [{ ik: [24, -36], elbow: "down" }, { ik: [30, -40], elbow: "down" }] }),
      roast_crouch: () => ({ lean: 20, bob: 16, ht: 4, legs: CR(), arms: [{ ik: [20, -34], elbow: "down" }, { ik: [28, -40], elbow: "down" }] }),
      hold_out: () => ({ lean: -2, ht: 0, legs: [{ a: 6, k: 2 }, { a: -6, k: 1 }], arms: [{ a: 10, e: 10 }, { ik: [36, -66], elbow: "down" }] }),
      warm_hands: () => ({ lean: 14, bob: 38, ht: 6, legs: SIT(), arms: [{ ik: [30, -40], elbow: "down" }, { ik: [32, -43], elbow: "down" }] }),
      warm_kneel: () => ({ lean: 18, bob: 22, ht: 4, legs: KN(), arms: [{ ik: [28, -42], elbow: "down" }, { ik: [30, -45], elbow: "down" }] }),
      carry_wood: () => ({ lean: -4, ht: -2, legs: [{ a: 6, k: 2 }, { a: -6, k: 1 }], arms: [{ ik: [14, -56], elbow: "down" }, { ik: [16, -58], elbow: "down" }] }),
      pot_lift: () => ({ lean: 30, bob: 14, ht: 10, legs: CR(), arms: [{ ik: [14, -26], elbow: "down" }, { ik: [24, -34], elbow: "down" }] }),
      cup_drink: () => ({ lean: -4, ht: -10, legs: [{ a: 6, k: 2 }, { a: -6, k: 1 }], arms: [{ a: 8, e: 10 }, { ik: [12, -80], elbow: "down" }] }),
      light_held: () => ({ lean: -2, ht: 4, legs: [{ a: 6, k: 2 }, { a: -6, k: 1 }], arms: [{ ik: [33, -52], elbow: "down" }, { ik: [36, -66], elbow: "down" }] }), // the near hand holds a flame up to the far corner of what hand 1 holds out
      cup_hold: () => ({ lean: 2, ht: 6, legs: [{ a: 6, k: 2 }, { a: -6, k: 1 }], arms: [{ ik: [14, -58], elbow: "down" }, { ik: [15, -60], elbow: "down" }] }),
    });
    // ---- cycles (ph 0..1)
    SF.fan = (ph) => { const s = Math.sin(ph * 2 * Math.PI); return { lean: 40, bob: 22, ht: 12, legs: KN(), arms: [{ ik: [22, -10], elbow: "down" }, { ik: [24 + 4 * s, -24 + 6 * s], elbow: "down" }] }; };
    SF.stir = (ph) => { const a = ph * 2 * Math.PI; return { lean: 30, bob: 16, ht: 14, legs: CR(), arms: [{ ik: [18, -22], elbow: "down" }, { ik: [24 + 3 * Math.cos(a), -27 + 1.2 * Math.sin(a)], elbow: "down" }] }; };
    SF.ferro = (ph) => { const u = (ph * 3) % 1, k = u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65; const A = POSE.ferro_up(), B = POSE.ferro_down(); return { ...A, lean: lerp(A.lean, B.lean, k), arms: [A.arms[0], { ik: lerpP(A.arms[1].ik, B.arms[1].ik, k), elbow: "down" }] }; };
    // stomp: two stamps a cycle (rate 1 = 2 a second), the heel lands at ph 0.5 / 1.0 — knee driven high, a slow lift, a fast stamp down, the body
    // dropping into it and the arms thrown out for balance
    SF.stomp = (ph) => { const u = (ph * 2) % 1, w = (Math.floor(ph * 2) + 1) % 2, up = u < 0.1 ? 0 : u < 0.62 ? Math.sin(((u - 0.1) / 0.52) * Math.PI / 2) : u < 0.8 ? 1 : Math.cos(((u - 0.8) / 0.2) * Math.PI / 2), slam = u < 0.12 ? 1 - u / 0.12 : 0;
      const L = [{ a: 8, k: 6 + 10 * slam }, { a: -8, k: 4 + 10 * slam }]; L[w] = { a: 40 * up, k: 78 * up }; return { lean: 14 + 6 * slam, bob: 4 * slam, ht: 18 - 8 * up, legs: L, arms: [{ a: 34 + 16 * up, e: 40 }, { a: -24 - 14 * up, e: 36 }] }; };
    Object.assign(CYCLE, { fan_fire: SF.fan, stir_pot: SF.stir, ferro: SF.ferro, stomp_fire: SF.stomp });
    // where the hands meet the work (stage reads these): the lit end of a match / lighter flame above the fist in each pose family
    SF.FLAME_ABOVE = { match: 7.2, lighter: 5.4 };
    SF.POSES = ["lay_fire", "match_strike", "match_kneel", "lighter_kneel", "ferro_up", "ferro_down", "blow_fire", "fan_fire", "feed_fire", "poke_fire", "douse_pour", "scoop_dirt", "throw_dirt", "smother_fire", "blow_candle", "stir_pot", "roast_sit", "roast_crouch", "hold_out", "warm_hands", "warm_kneel", "carry_wood", "pot_lift", "cup_drink", "cup_hold", "light_held"];
    SF.PROPS = ["kettle", "ferro_rod", "flint_steel", "poke_stick", "firewood", "wood_armful", "tinder", "rag_torch", "spoon", "mug_tin", "match_box", "water_bottle_sf"];
    window.H2.SF = SF;
  }
  // ---- small fire / cooking pass END (rig)
