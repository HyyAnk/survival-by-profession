  // ================================================================ H2-E041 ENGINE PASS C — Carrick Hill (rig, 2026-12-01, no motion level)
  // Guide: pipeline/h2/guide/aircraft.md "H2-E041 items (pass C)". Stage side: src/stage/99t_e041c_*.js. New names only — a shot that names
  // none of them draws exactly as before.
  //  PROP marshal_wand { lit? (true), color? ("#ff8a1e"), halo? (1), pair?: true (motion-42 `prop.pair`: one in each fist) } — the ramp
  //     agent's lit marshalling wand: a short black grip and a long orange cone that glows (a soft halo). It runs on along the forearm, so
  //     the arm IS the signal.
  //  PROP paper_cup { color? ("#f4f1ea"), sleeve? ("#b98a5a"; null = none), lid? ("#2b2d30"; null = open), steam?: true } — a paper cup
  //     with a lid (the tea, the coffee), held upright like `mug_tin`.
  //  PROP envelope { color?, lying?: true } — one sealed envelope (held by its edge; `lying` = flat on a desk).
  //  PROP stapler { color? ("#30343a") } — a desk stapler (upright). PROP envelope_stapler — the envelope lying under the stapler (a free
  //     `prop` on a desk: Ruth's letter; the writing itself = a `loupe` / an insert).
  //  PROP raw_palms { color?, wet? } — a palm rubbed raw with two blisters (`prop` + `prop2`: both hands; the Day 55 hands under the pour).
  //  POSES marshal_stop (front view: both wands crossed over the head — STOP) · marshal_stop_side (the same in profile) · marshal_come
  //     (front view: both wands pointing down and to his +x side — "there: come here") · marshal_come_side · marshal_push_side (profile:
  //     both wands low and forward — the push-back's start) · calm_hands (profile: hands open and low, palms out — talking a gun down) ·
  //     calm_hands_front · step_test (profile: a foot out on the next tread, the weight still back, a hand out to the rail) · palms_out
  //     (profile: both forearms out, palms up — held under a stream of water) · palms_out_kneel · palms_look (looking at his own raw palms).
  //  CYCLES marshal_come (both forearms beckoning up from the elbows: "move ahead") · marshal_push (PUSH BACK: both wands low, swept
  //     forward and up to shoulder height again and again; opts.view "front" = the front-view sweep) · marshal_wave (one wand overhead
  //     side to side: "I see you") · z_stair (the dead going up a stair: knees lifted high, arms out — the stage's `board_stream`).
  {
    for (const k of ["marshal_wand", "paper_cup", "envelope", "stapler", "envelope_stapler", "raw_palms"]) if (PROPS[k]) throw new Error("H2 rig: E041 pass C prop name taken: " + k);
    const ln = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const ink = (g, d, fill, w) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    PROPS.marshal_wand = (g, o) => {
      o = o || {}; const c = o.color || "#ff8a1e", lit = o.lit !== false, r = 8.5 * (o.halo ?? 1);
      if (lit) { // the glow: three soft shells along the cone
        el("ellipse", { cx: 14, cy: 0, rx: 15 + r, ry: r, fill: c, opacity: 0.1 }, g);
        el("ellipse", { cx: 14, cy: 0, rx: 13 + r * 0.55, ry: r * 0.6, fill: c, opacity: 0.16 }, g);
        el("ellipse", { cx: 14, cy: 0, rx: 12, ry: r * 0.34, fill: "#ffd08a", opacity: 0.22 }, g);
      }
      ink(g, "M-2.6,-1.5 L4.6,-1.5 L4.6,1.5 L-2.6,1.5 C-3.6,1.5 -3.6,-1.5 -2.6,-1.5 Z", "#1d1e20", 0.6); // the grip
      ink(g, "M4.6,-2 L6,-2 L6,2 L4.6,2 Z", "#3a3e42", 0.5); // the collar
      ink(g, "M6,-1.9 L24.4,-1.25 C25.8,-1.2 25.8,1.2 24.4,1.25 L6,1.9 Z", lit ? c : shadeOf(c, 0.62), 0.6); // the cone
      if (lit) { ln(g, "M7.4,0 L23.6,0", "#fff0c8", 1.1, { opacity: 0.9 }); ln(g, "M7,-1 L23,-0.7", "#ffc070", 0.5, { opacity: 0.7 }); }
      else ln(g, "M7.4,-0.6 L22,-0.4", "#f0b98a", 0.4, { opacity: 0.6 });
      ln(g, "M10,-1.75 L10,1.75 M14,-1.6 L14,1.6 M18,-1.45 L18,1.45", shadeOf(c, 0.7), 0.35, { opacity: lit ? 0.5 : 0.8 }); // the cone's ribs
    };
    PROPS.paper_cup = (g, o) => {
      o = o || {}; const c = o.color || "#f4f1ea", sl = o.sleeve === undefined ? "#b98a5a" : o.sleeve, lid = o.lid === undefined ? "#2b2d30" : o.lid;
      ink(g, "M1.6,-5.4 L8.4,-5.4 L7.4,4.4 C7.4,5 2.6,5 2.6,4.4 Z", c, 0.75);
      if (sl) ink(g, "M2,-2.6 L8,-2.6 L7.6,1.8 L2.4,1.8 Z", sl, 0.5);
      if (lid) { ink(g, "M1,-5.2 L9,-5.2 L8.6,-6.6 L1.4,-6.6 Z", lid, 0.6); ink(g, "M2.6,-6.6 L7.4,-6.6 L7,-7.5 L3,-7.5 Z", lid, 0.5); }
      else el("ellipse", { cx: 5, cy: -5.4, rx: 3.4, ry: 0.9, fill: "#5a3d28", stroke: INK, "stroke-width": 0.5 }, g);
      if (o.steam) ln(g, "M4,-8.6 C2.6,-10.4 5.4,-11.6 4,-13.6 M6.2,-8.4 C5,-10 7.4,-11.4 6.2,-13", "#eef1f2", 0.7, { opacity: 0.6 });
    };
    PROP_UPRIGHT.add("paper_cup");
    const envD = (g, c) => { ink(g, "M-1,-7 L10.6,-7 L10.6,0.6 L-1,0.6 Z", c, 0.7); ln(g, "M-1,-7 L4.8,-2.6 L10.6,-7", INK, 0.55); };
    PROPS.envelope = (g, o) => {
      o = o || {}; const c = o.color || "#f3ecd8";
      if (o.lying) { const G = el("g", { transform: "translate(0,-0.6) skewX(-32) scale(1,0.42)" }, g); envD(G, c); return; }
      envD(g, c);
    };
    PROP_UPRIGHT.add("envelope");
    const staplerD = (g, c) => {
      ink(g, "M-6,0 L7,0 L7,-1.3 L-6,-1.3 Z", "#3b3f44", 0.6); // the base
      ink(g, "M-6,-1.3 L-4.6,-4.4 L5.6,-3.5 C7.6,-3.3 7.6,-2 6.2,-1.9 L-3.6,-1.5 Z", c, 0.7); // the arm
      ln(g, "M-3.4,-3.6 L4.8,-2.9", shadeOf(c, 1.5), 0.45, { opacity: 0.8 });
      ink(g, "M-6.3,-1.2 L-5.2,-4.5 L-4.2,-4.3 L-5.2,-1.2 Z", "#8d949a", 0.4); // the hinge
    };
    PROPS.stapler = (g, o) => staplerD(g, (o && o.color) || "#30343a");
    PROP_UPRIGHT.add("stapler");
    // PROP raw_palms { color? ("#e0786a"), wet?: true } — a palm rubbed raw (the hands that held the tow bar / the rope): a pink-red patch
    //   over the fist with two pale blisters; `prop` + `prop2` = both hands. `wet` = a glint of water on it (held under a pour).
    PROPS.raw_palms = (g, o) => {
      o = o || {}; const c = o.color || "#e0786a";
      el("ellipse", { cx: 0.6, cy: 0.2, rx: 4.2, ry: 3.3, fill: c, stroke: INK, "stroke-width": 0.55, opacity: 0.95 }, g);
      el("ellipse", { cx: 1.2, cy: 0.5, rx: 2.6, ry: 1.8, fill: shadeOf(c, 0.82), opacity: 0.7 }, g);
      el("circle", { cx: -0.9, cy: -1.0, r: 0.95, fill: "#fbe6d6", stroke: INK, "stroke-width": 0.3 }, g);
      el("circle", { cx: 2.0, cy: 1.2, r: 0.75, fill: "#fbe6d6", stroke: INK, "stroke-width": 0.3 }, g);
      if (o.wet) ln(g, "M-1.8,-2.2 C-0.6,-2.9 1.6,-2.9 2.8,-2.2", "#e9f6ff", 0.6, { opacity: 0.85 });
    };
    PROPS.envelope_stapler = (g, o) => {
      o = o || {};
      const G = el("g", { transform: "translate(-6,0) skewX(-32) scale(1.25,0.5)" }, g); envD(G, o.color || "#f3ecd8");
      const T = el("g", { transform: "translate(1.4,-1.5) scale(0.82)" }, g); staplerD(T, o.stapler || "#30343a");
    };
    PROP_UPRIGHT.add("envelope_stapler");

    const w41 = (u) => ((u % 1) + 1) % 1, TAU41 = 2 * Math.PI;
    const FR = () => [{ a: 7, k: 0 }, { a: 7, k: 0 }], SD = () => [{ a: 6, k: 2 }, { a: -6, k: 1 }];
    const C41 = {
      // "move ahead": upper arms out level, the forearms beckon up and back from the elbows
      marshal_come: (ph, opts) => {
        const s = 0.5 - 0.5 * Math.cos(TAU41 * w41(ph)), front = !opts || opts.view !== "side";
        return front ? { view: "front", ht: -2, legs: FR(), arms: [{ a: 84, e: 6 + 104 * s }, { a: 84, e: 6 + 104 * s }] }
          : { lean: 2, ht: -2, legs: SD(), arms: [{ a: 74, e: 6 + 96 * s }, { a: 86, e: 2 + 96 * s }] };
      },
      // PUSH BACK: both wands down, swept forward and up to shoulder height, again and again
      marshal_push: (ph, opts) => {
        const s = 0.5 - 0.5 * Math.cos(TAU41 * w41(ph)), front = opts && opts.view === "front";
        return front ? { view: "front", ht: 2, legs: FR(), arms: [{ a: 16 + 52 * s, e: -4 - 10 * s }, { a: 16 + 52 * s, e: -4 - 10 * s }] }
          : { lean: 3 + 3 * s, ht: 2 - 3 * s, legs: SD(), arms: [{ a: 14 + 70 * s, e: 4 + 8 * s }, { a: 22 + 70 * s, e: 2 + 8 * s }] };
      },
      // "I see you": one wand overhead, side to side
      marshal_wave: (ph) => { const s = Math.sin(TAU41 * w41(ph)); return { view: "front", ht: -4, legs: FR(), arms: [{ a: 12, e: -4 }, { a: 158 + 16 * s, e: 14 + 22 * s }] }; },
      // the dead climbing a stair: the knees come up high in turn, the body pitched forward, both arms reaching
      z_stair: (ph) => {
        const u = w41(ph), s = Math.sin(TAU41 * u), c = Math.cos(TAU41 * u), up = Math.max(0, s), up2 = Math.max(0, -s);
        return { lean: 20 + 4 * c, bob: 2.5 * Math.abs(c), ht: 10 + 5 * s, legs: [{ a: 12 + 46 * up - 14 * up2, k: 8 + 62 * up }, { a: 12 + 46 * up2 - 14 * up, k: 8 + 62 * up2 }],
          arms: [{ a: 74 + 8 * s, e: -10 }, { a: 66 - 8 * s, e: -14 }] };
      },
    };
    const K41 = {
      marshal_stop: () => ({ view: "front", ht: -4, legs: FR(), arms: [{ a: 150, e: 54 }, { a: 150, e: 54 }] }),
      marshal_stop_side: () => ({ lean: -2, ht: -4, legs: SD(), arms: [{ a: 160, e: 34 }, { a: 196, e: -34 }] }),
      marshal_come: () => ({ view: "front", ht: 4, sway: 3, legs: FR(), arms: [{ a: -34, e: -22 }, { a: 58, e: -6 }] }),
      marshal_come_side: () => ({ lean: 5, ht: 6, legs: SD(), arms: [{ a: 46, e: 4 }, { a: 58, e: 2 }] }),
      marshal_push_side: () => C41.marshal_push(0, { view: "side" }),
      calm_hands: () => ({ lean: 3, ht: 2, legs: [{ a: 8, k: 4 }, { a: -8, k: 3 }], arms: [{ a: 34, e: 40 }, { a: 44, e: 34 }] }),
      calm_hands_front: () => ({ view: "front", ht: 2, legs: FR(), arms: [{ a: 30, e: -6 }, { a: 30, e: -6 }] }),
      step_test: () => ({ lean: -5, bob: 1, ht: 12, legs: [{ a: 44, k: 38 }, { a: -6, k: 8 }], arms: [{ a: 62, e: 20 }, { a: -12, e: 22 }] }),
      palms_out: () => ({ lean: 6, ht: 12, legs: SD(), arms: [{ a: 44, e: 58 }, { a: 54, e: 50 }] }),
      palms_out_kneel: () => ({ lean: 8, bob: 22, ht: 12, legs: [{ a: 62, k: 104 }, { a: 4, k: 96 }], arms: [{ a: 44, e: 58 }, { a: 54, e: 50 }] }),
      palms_look: () => ({ lean: 9, ht: 22, legs: SD(), arms: [{ a: 36, e: 96 }, { a: 46, e: 88 }] }),
    };
    for (const k in C41) { if (CYCLE[k]) throw new Error("H2 rig: cycle name taken: " + k); CYCLE[k] = C41[k]; }
    for (const k in K41) { if (POSE[k]) throw new Error("H2 rig: pose name taken: " + k); POSE[k] = K41[k]; }
  }
