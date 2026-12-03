  // ================================================================ H2-E041 ENGINE PASS C (rig, motion 54 pass, 2026-12-02)
  // Props / carries / poses — guide/cast-items.md "H2-E041 pass C — inhaler, radio talk, standing brace, child on the hip (motion 54)".
  // Additive: new prop / pose names only (a shot that names none of them draws exactly as before). The stage side (steps `puff`,
  // `radio_talk`, the standing `brace` at motion ≥ 54, `lift { carry: "hip" }`) is in stage/99zo_e041C_steps.js + 92_motion_19_23.js.
  //  PROP inhaler { color? ("#2f6fb0" the plastic body), cap?: true (the mouthpiece capped), bag?: true (sealed in a clear bag),
  //    lying?: true (on its side, as on a seat) } — an L-shaped asthma puffer, drawn UPRIGHT in the figure frame: the hand round the body,
  //    the silver canister on top, the mouthpiece at the bottom pointing BACK toward the face (−x), so a hand at the mouth puts it in.
  //  POSES (side view, facing right; the prop hand = hand 1)
  //    inhaler_puff   the puffer at the lips, head tipped back a little, the other hand loose (step `puff` writes it)
  //    inhaler_hold   the puffer held up in front of the chest, looked at (inhaler_hold0: in hand 0, e.g. `prop2: { type: "inhaler" }`)
  //    radio_talk     a walkie-talkie keyed at the mouth in hand 1 (antenna up), elbow down, the other hand free (step `radio_talk`)
  //    radio_talk0    the same with the radio in hand 0 (`prop: { type: "walkie", hand: 0 }`)
  //    radio_listen   the radio held up by the cheek, head tilted to it, listening
  //    brace          STANDING ready stance: feet wide, knees bent, weight forward, both hands up in front (the waiting fighter)
  //    hip_carry      standing, the hip cocked out under a child, leaning back a little: hand 0 under the child, hand 1 on its back
  //    hip_reach / hip_heave   bending at the knees + waist for a small child / straightening up with it (written by `lift` hip)
  //    hip_lower      bending to set a child down on its feet (written by `set_down` of a hip carry)
  //    ride_hip       the child on the hip: sitting astride, the near leg forward round the belly, the far leg back, one arm up
  {
    const NEW_P = ["inhaler_puff", "inhaler_hold", "inhaler_hold0", "radio_talk", "radio_talk0", "radio_listen", "brace", "hip_carry", "hip_reach", "hip_heave", "hip_lower", "ride_hip"].filter((k) => POSE[k]);
    if (NEW_P.length) throw new Error("H2 rig: E041 pass C pose name taken: " + NEW_P.join(", "));
    if (PROPS.inhaler) throw new Error("H2 rig: E041 pass C prop name taken: inhaler");
    PROPS.inhaler = (g, o) => {
      const col = (o && o.color) || "#2f6fb0", G = o && o.lying ? el("g", { transform: "rotate(-90)" }, g) : g;
      if (o && o.bag) { // a sealed clear bag round it (heat-sealed top edge, no zip)
        el("path", { d: "M-7.4,-11.2 L4.6,-11.2 L4.6,4.4 L-7.4,4.4 Z", fill: "#e3ecf0", "fill-opacity": 0.42, stroke: "#7d8b93", "stroke-width": 0.6, "stroke-linejoin": "round" }, G);
        el("path", { d: "M-7.4,-9.8 L4.6,-9.8", stroke: "#9aa7ad", "stroke-width": 0.9 }, G);
      }
      el("path", { d: "M-1.15,-5.4 L-1.15,-8.2 Q-1.15,-9 0,-9 Q1.15,-9 1.15,-8.2 L1.15,-5.4 Z", fill: "#c9ced2", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, G); // the canister
      el("path", { d: "M-1.7,-5.6 L1.7,-5.6 L1.7,1.8 Q1.7,2.4 1.1,2.4 L-4.8,2.4 Q-5.3,2.4 -5.3,1.9 L-5.3,-0.6 L-1.7,-0.6 Z", fill: col, stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, G); // body + mouthpiece
      el("path", { d: "M-0.9,-4.6 L-0.9,-1.4", stroke: "#ffffff", "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.55 }, G); // shine
      if (o && o.cap) el("path", { d: "M-5.9,-1 L-3.6,-1 L-3.6,2.8 L-5.9,2.8 Z", fill: "#1f3d63", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, G);
    };
    PROP_UPRIGHT.add("inhaler");
    Object.assign(POSE, {
      inhaler_puff: () => ({ lean: -4, ht: -8, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 10, e: 14 }, { ik: [14.5, -79], elbow: "down" }] }),
      inhaler_hold0: () => ({ lean: 6, ht: 12, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [15, -62], elbow: "down" }, { a: -6, e: 10 }] }),
      inhaler_hold: () => ({ lean: 6, ht: 12, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 10 }, { ik: [15, -62], elbow: "down" }] }),
      radio_talk: () => ({ lean: 2, ht: 4, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 12, e: 16 }, { ik: [14.5, -75], elbow: "down" }] }),
      radio_talk0: () => ({ lean: 2, ht: 4, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ ik: [14.5, -75], elbow: "down" }, { a: -8, e: 16 }] }),
      radio_listen: () => ({ lean: 2, ht: 14, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 10, e: 14 }, { ik: [10, -78], elbow: "down" }] }),
      brace: () => ({ lean: 12, bob: 8, ht: 4, legs: [{ ik: [17, 0] }, { ik: [-16, 0] }], arms: [{ ik: [21, -60], elbow: "down" }, { ik: [17, -67], elbow: "down" }] }),
      hip_carry: () => ({ lean: -5, hipX: 2, ht: -4, legs: [{ a: 6, k: 3 }, { a: -7, k: 2 }], arms: [{ ik: [7, -50], elbow: "back" }, { ik: [9, -61], elbow: "down" }] }),
      hip_reach: () => ({ lean: 38, bob: 16, ht: 10, legs: [{ ik: [12, 0] }, { ik: [-12, 0] }], arms: [{ ik: [24, -28], elbow: "down" }, { ik: [27, -30], elbow: "down" }] }),
      hip_heave: () => ({ lean: 14, bob: 8, ht: 2, legs: [{ ik: [10, 0] }, { ik: [-10, 0] }], arms: [{ ik: [14, -46], elbow: "down" }, { ik: [17, -54], elbow: "down" }] }),
      hip_lower: () => ({ lean: 30, bob: 14, ht: 8, legs: [{ ik: [12, 0] }, { ik: [-12, 0] }], arms: [{ ik: [20, -32], elbow: "down" }, { ik: [23, -36], elbow: "down" }] }),
      ride_hip: () => ({ lean: -2, ht: -6, legs: [{ a: 72, k: 122 }, { a: -46, k: -96 }], arms: [{ a: 6, e: 64 }, { a: 150, e: 40 }] }),
    });
  }
