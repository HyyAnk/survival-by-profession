  // ================================================================ H2-E039 ENGINE PASS A — THE PRISON KIT, ACT 1 (rig side, 2026-11-23)
  // Arms Dealer × Zombie (Black Ridge State Penitentiary). Additive: new prop / prop option / pose / cycle / expression names only — a
  // shot that names none of them draws as before (no motion level). Stage side: src/stage/99o_e039_humvee.js + 99p_e039_prison.js.
  // Guides: guide/vehicles.md "H2-E039 items" (humvee), guide/set-pieces.md "H2-E039 items" (fence wire, generator, tear gas, ducts,
  // prison bits), guide/cast-items.md "H2-E039 items" (these props / poses).
  //  1. PROP gas_canister { color? (#8f969c), pin?: false (ring pulled), lever?: false (the spoon flew), centered?: true (a free rolling
  //     prop: origin = the can's middle), hiss?: true (a thin white jet from the top: the gas going) } — the grey tear-gas canister:
  //     a short steel cylinder, a dark band, the fuse head with its spoon down the side and the ring pin. Upright in the fist.
  //  2. PROP torch { mouth: true } — the plain torch held crosswise in the teeth (Eli in the duct): drawn at the mouth along the face's
  //     forward line, whatever the hands do (both hands free). Any other torch draws as before.
  //  3. POSES (facing right): pull_pin_a (the canister in both hands at the chest) → pull_pin (hand 0 yanks the ring out to the side) ·
  //     lever_up (both hands high on a lever / switch handle) → lever_down (thrown down, the weight in it) · tap_up (arm 1 cocked up
  //     and forward at a pipe / duct overhead) → tap_hit (the knock) · tap_low_up → tap_low (a knock on a low pipe / the floor ahead) ·
  //     hang_grip (hanging by both hands from an edge overhead, legs loose) · eyes_shut_hold (hunched, both palms pressed over the eyes,
  //     side view) · face_up (sat on the floor leaning back on a hand, the face turned up: someone rinsing your eyes) · pour_over (bent over a
  //     face, hand 1 high with the bottle, hand 0 low) · slap_away (hand 0 swiping someone's hands off their face) · feed_up (both hands
  //     up at roof height, lifting a box: a belt fed to a roof gun).
  //  4. CYCLES: eye_rub (hunched, both hands grinding at the eyes; rate ≈ 2) · cough (bent forward, a fist at the mouth, the body jerking;
  //     rate ≈ 1.4) · gag (on the knees, head down, retching coughs; rate ≈ 1.1).
  //  5. EXPR gassed (eyes screwed shut, tears, mouth open in a grimace) · squint_hurt (eyes half shut and wet, no tears running).
  {
    const ink39 = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.75, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const ln39 = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const n39 = (v) => (Math.round(v * 100) / 100).toString();

    // ---------------------------------------------------------------- 1. PROP gas_canister
    if (PROPS.gas_canister) throw new Error("H2 rig: E039 prop name taken: gas_canister");
    PROPS.gas_canister = (g, o) => {
      o = o || {};
      const c = o.color || "#8f969c", G = el("g", { transform: (o.centered ? "translate(0,3.6) " : "") + "scale(1.25)" }, g);
      ink39(G, "M-2.2,-6.6 L2.2,-6.6 L2.3,-0.4 C2.3,0.3 1.8,0.6 1.2,0.6 L-1.2,0.6 C-1.8,0.6 -2.3,0.3 -2.3,-0.4 Z", c, 0.75); // the can
      el("path", { d: "M-2.25,-3.1 L2.25,-3.1 L2.25,-2.2 L-2.25,-2.2 Z", fill: "#41464b" }, G); // a dark band (no text)
      ln39(G, "M-1.3,-6 L-1.3,-0.4", shadeOf(c, 1.35), 0.5, { opacity: 0.85 }); // sheen
      ink39(G, "M-1.1,-6.6 L1.1,-6.6 L1.2,-8.2 L-1.2,-8.2 Z", "#6c7378", 0.55); // the fuse head
      if (o.lever !== false) ln39(G, "M1.1,-8 L2.6,-7.8 C3.1,-6.2 3.1,-3.8 2.7,-2.2", "#b9bfc4", 0.7); // the spoon
      if (o.pin !== false) el("circle", { cx: -2.1, cy: -8.1, r: 1.15, fill: "none", stroke: "#c9ced3", "stroke-width": 0.5 }, G); // the ring
      if (o.hiss) { const h = ln39(G, "M0,-8.4 C-0.6,-10.6 0.8,-12.2 -0.2,-14.6", "#f2f4f5", 1.4, { opacity: 0.8 }); g.__tick = (t) => h.setAttribute("d", `M0,-8.4 C${n39(-0.8 + 0.6 * Math.sin(t * 31))},-10.6 ${n39(0.9 * Math.sin(t * 23))},-12.4 ${n39(-0.3 + 0.7 * Math.sin(t * 17))},-15`); }
    };
    PROP_UPRIGHT.add("gas_canister");

    // ---------------------------------------------------------------- 2. torch { mouth: true }
    {
      const torchPrev = PROPS.torch;
      PROPS.torch = (g, o) => {
        if (!(o && o.mouth)) return torchPrev(g, o);
        const G = el("g", {}, g);
        ink39(G, "M-1.6,-1.15 L5.6,-1.15 L5.6,1.15 L-1.6,1.15 Z", o.color || "#3b3f44", 0.6);
        ink39(G, "M5.4,-1.5 L7.2,-1.5 L7.2,1.5 L5.4,1.5 Z", "#2a2d31", 0.55);
        el("path", { d: "M7.15,-1.2 L7.7,-1.2 L7.7,1.2 L7.15,1.2 Z", fill: o.on === false ? "#9aa3aa" : "#fff2a6" }, G);
        // at the mouth: the head's frame (the mouth ≈ 4 in front of and 5 below the head centre), pointing the way the face looks
        g.__place = (J, st, pr) => {
          if (!(pr ? pr.mouth : o.mouth)) return false;
          const a = (J.head.ang || 0) * D2R, c = J.head.c, mx = 4.6, my = 5.2, view = J.view || "side";
          if (view !== "side") { g.setAttribute("transform", `translate(${P([c[0], c[1] + 5.6])}) rotate(${view === "front" ? 90 : -90}) scale(0.6)`); return true; }
          const p = [c[0] + mx * Math.cos(a) - my * Math.sin(a), c[1] + mx * Math.sin(a) + my * Math.cos(a)];
          g.setAttribute("transform", `translate(${P(p)}) rotate(${n39(J.head.ang || 0)})`);
          return true;
        };
      };
    }

    // ---------------------------------------------------------------- 3. POSES
    const ST39 = () => [{ a: 6, k: 2 }, { a: -5, k: 1 }];
    const KN39 = () => [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    const P39 = {
      pull_pin_a: () => ({ lean: 6, ht: 10, legs: ST39(), arms: [{ ik: [14, -60], elbow: "down" }, { ik: [13, -58], elbow: "down" }] }),
      pull_pin: () => ({ lean: 2, ht: 8, legs: [{ a: 10, k: 4 }, { a: -8, k: 2 }], arms: [{ ik: [31, -66], elbow: "down" }, { ik: [12, -58], elbow: "down" }] }),
      lever_up: () => ({ lean: 4, ht: -8, legs: [{ a: 12, k: 6 }, { a: -10, k: 2 }], arms: [{ ik: [20, -104] }, { ik: [22, -102] }] }),
      lever_down: () => ({ lean: 24, bob: 12, ht: 6, legs: [{ a: 30, k: 36 }, { a: -24, k: 8 }], arms: [{ ik: [26, -62], elbow: "down" }, { ik: [28, -60], elbow: "down" }] }),
      tap_up: () => ({ lean: -2, ht: -14, legs: ST39(), arms: [{ a: 8, e: 12 }, { a: 128, e: 74 }] }),
      tap_hit: () => ({ lean: 2, ht: -12, legs: ST39(), arms: [{ a: 8, e: 12 }, { a: 142, e: 16 }] }),
      tap_low_up: () => ({ lean: 30, bob: 8, ht: 14, legs: [{ a: 22, k: 22 }, { a: -16, k: 8 }], arms: [{ a: 30, e: 20 }, { a: 96, e: 70 }] }),
      tap_low: () => ({ lean: 32, bob: 8, ht: 16, legs: [{ a: 22, k: 22 }, { a: -16, k: 8 }], arms: [{ a: 30, e: 20 }, { a: 64, e: 4 }] }),
      hang_grip: () => ({ lean: 0, ht: -16, legs: [{ a: 5, k: 12 }, { a: -6, k: 20 }], arms: [{ a: 174, e: 4 }, { a: 184, e: 2 }] }),
      eyes_shut_hold: () => ({ lean: 18, bob: 2, ht: 24, legs: [{ a: 8, k: 6 }, { a: -8, k: 4 }], arms: [{ ik: [10, -83] }, { ik: [12, -82] }] }),
      face_up: () => ({ lean: -18, bob: 41, ht: -40, legs: [{ ik: [36, -1], bend: "up" }, { ik: [30, -1], bend: "up" }], arms: [{ a: -26, e: -6 }, { a: 18, e: 34 }] }), // sat on the floor, leaning back on a hand, the face turned up
      pour_over: () => ({ lean: 16, bob: 4, ht: 16, legs: [{ a: 16, k: 12 }, { a: -12, k: 4 }], arms: [{ a: 44, e: 20 }, { ik: [26, -80], elbow: "down" }] }),
      slap_away: () => ({ lean: 14, bob: 4, ht: 12, legs: [{ a: 16, k: 12 }, { a: -12, k: 4 }], arms: [{ a: 74, e: -18 }, { ik: [26, -80], elbow: "down" }] }),
      feed_up: () => ({ lean: 2, ht: -18, legs: [{ a: 10, k: 4 }, { a: -10, k: 2 }], arms: [{ ik: [16, -112] }, { ik: [19, -110] }] }),
    };
    for (const k in P39) { if (POSE[k]) throw new Error("H2 rig: E039 pose name taken: " + k); POSE[k] = P39[k]; }

    // ---------------------------------------------------------------- 4. CYCLES
    const TAU39 = Math.PI * 2, w39 = (ph) => ((ph % 1) + 1) % 1;
    const C39 = {
      eye_rub: (ph) => { const p = TAU39 * w39(ph), r = 1.6; return { lean: 18 + 2 * Math.sin(p), bob: 2, ht: 24 + 2 * Math.sin(2 * p), legs: [{ a: 8, k: 6 }, { a: -8, k: 4 }], arms: [{ ik: [9 + r * Math.cos(p), -83 + r * 0.6 * Math.sin(p)] }, { ik: [12 - r * Math.cos(p), -82 - r * 0.6 * Math.sin(p)] }] }; },
      cough: (ph) => { const u = w39(ph), j = Math.max(0, 1 - Math.abs(u - 0.12) / 0.1) + 0.7 * Math.max(0, 1 - Math.abs(u - 0.42) / 0.1); return { lean: 20 + 16 * j, bob: 3 + 3 * j, ht: 18 + 10 * j, legs: [{ a: 10, k: 10 + 6 * j }, { a: -8, k: 6 }], arms: [{ ik: [10, -78 + 6 * j] }, { a: 30, e: 40 }] }; },
      gag: (ph) => { const u = w39(ph), j = Math.max(0, 1 - Math.abs(u - 0.2) / 0.14); return { lean: 52 + 14 * j, bob: 20, ht: 26 + 10 * j, legs: KN39(), arms: [{ ik: [24, -6], elbow: "down" }, { ik: [20, -8 - 3 * j], elbow: "down" }] }; },
    };
    for (const k in C39) { if (CYCLE[k]) throw new Error("H2 rig: E039 cycle name taken: " + k); CYCLE[k] = C39[k]; }

    // ---------------------------------------------------------------- 5. EXPR
    if (EXPR.gassed || EXPR.squint_hurt) throw new Error("H2 rig: E039 expression name taken");
    EXPR.gassed = { eyes: "closed", tear: 1, mouth: "open", mouthK: 0.8, noBlink: true };
    EXPR.squint_hurt = { eyes: "squint", tear: 0.4, noBlink: true };
    window.H2.E039 = { POSES: Object.keys(P39), CYCLES: Object.keys(C39) };
  }
  // ---- H2-E039 engine pass A END (rig)
