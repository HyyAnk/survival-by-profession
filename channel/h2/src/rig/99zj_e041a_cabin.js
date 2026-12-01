  // ================================================================ H2-E041 ENGINE PASS A (rig) — the cabin (2026-12-01, no motion level)
  // Guide: pipeline/h2/guide/aircraft.md "H2-E041 items — the cabin (engine pass A)". Additive: new pose / cycle / prop / body names + three
  // fight-matrix WEAPON entries; a shot that names none of them draws exactly as before.
  //  POSES (side view, facing right)
  //   brace_seat        seated, folded forward onto the knees, both hands over the back of the head (the brace position)
  //   brace_seat_fwd    seated, the head down on the seat in front, both hands on that seat back
  //   sit_belt_grip     seated upright, both hands clamped on the armrests (turbulence)
  //   sleep_seat        asleep in a seat: reclined, head lolled, hands in the lap (+ expr "sleeping")
  //   sick_bag          seated, bent over a paper bag held at the mouth in hand 1 (prop `sick_bag`); standing: { legs: "stand", arms: "sick_bag" }
  //   handset_talk      standing, the interphone handset at the mouth in hand 1 (prop `handset`), the other hand flat on the wall panel
  //   vest_over_head    both arms up, pulling the life vest down over the head (then step `wear: "lifejacket"`)
  //   vest_tie          both hands at the waist, tying the tapes
  //   cart_stamp_up → cart_stamp   the heel raised, then stamped down on a meal cart's brake pedal (written by step `brake_cart`)
  //   cart_pinned       squeezed upright between two carts, elbows tight, head thrown back (step `pinned`)
  //   seat_grab         a wide stance, hand 1 clamped on a seat back, the other arm out for balance (a turbulence stagger)
  //   thrown_up         airborne, limbs flung (step `thrown`) · ceiling_flat  spread flat against the ceiling
  //   cpr_up / cpr_down kneeling over a body on the floor, arms locked straight, the heels of the hands on its chest (cycle `cpr`)
  //   defib_pads        kneeling, both hands pressing the pads on the chest · defib_clear  kneeling back, both palms up and off
  //   crawl_grab        flat on the belly, both arms out ahead closing on a pair of ankles (step `crawl_sweep`)
  //   crawl_axe_wind → crawl_axe   up on the knees from the crawl over a body on the floor, the axe up — then down (the finisher)
  //   pull_down_reach → pull_down  crouched under the smoke, one arm up taking a standing person's belt / wrist — then hauling down
  //   supine_bar_block  on the back, a haft held across in both hands and shoved up under a jaw (prop rot 90: the handle across)
  //   ext_shield        the extinguisher's steel body up across the face and throat in both hands, braced back (teeth on steel)
  //  CYCLES  cpr (rate ≈ 1.8 /s), seat_sway (a seated body riding the bumps; the turbulence block drives it by itself)
  //  PROPS
  //   crash_axe { color? ("#e9b91e" the yellow insulated handle), lying? } — the cabin's crash axe: a short steel head (edge on −x, the
  //     side that leads a chop; a pick behind), a 38-cm yellow handle with black grip bands. WEAPON crash_axe = bar, 22 (pose "auto" works).
  //   pike_pole { color? ("#c8382e" red fibreglass) } / knife_pole { color? ("#b9925e" a broom handle), blade? } — two-hand thrusting poles
  //     in the `pole` family (as boat_hook: 150 past the rear fist): the pike pole's steel point + hook; a kitchen knife lashed to a pole
  //     with tape. `fend` / `pin` / `pole_hold_off` / strike pose "auto" work on both.
  //   sick_bag (a white paper bag, folded top) · defib_case { open? } (the yellow case by its handle) · life_vest (the folded yellow
  //     vest held up for the drill) · paper_cup_lid is pass C's.
  //  BODY
  //   lap_belt { color? ("#3d4650") } — a seat belt across the lap (drawn when the figure sits; hidden standing unless `always`)
  //   (the life vest itself = the existing `lifejacket { color: "#f2c21a" }` + `body_off` / step `wear`)
  {
    const taken = ["brace_seat", "brace_seat_fwd", "sit_belt_grip", "sleep_seat", "sick_bag", "handset_talk", "vest_over_head", "vest_tie", "cart_stamp_up", "cart_stamp", "cart_pinned", "seat_grab", "thrown_up", "ceiling_flat", "cpr_up", "cpr_down", "defib_pads", "defib_clear", "crawl_grab", "crawl_axe_wind", "crawl_axe", "pull_down_reach", "pull_down", "supine_bar_block", "ext_shield"].filter((k) => POSE[k]);
    if (taken.length) throw new Error("H2 rig: E041 pass A pose name taken: " + taken.join(", "));
    for (const k of ["crash_axe", "pike_pole", "knife_pole", "sick_bag", "defib_case", "life_vest"]) if (PROPS[k]) throw new Error("H2 rig: E041 pass A prop name taken: " + k);
    if (BODY.lap_belt) throw new Error("H2 rig: E041 pass A body name taken: lap_belt");
    const SIT = () => [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }];
    const KNEEL2 = () => [{ ik: [-18, 0], bend: "down" }, { ik: [-22, 0], bend: "down" }]; // both knees on the floor, the shins back
    Object.assign(POSE, {
      brace_seat: () => ({ lean: 64, bob: 20, ht: 26, legs: SIT(), arms: [{ a: 156, e: 112 }, { a: 146, e: 122 }] }),
      brace_seat_fwd: () => ({ lean: 44, bob: 20, ht: 24, legs: SIT(), arms: [{ a: 108, e: 26 }, { a: 100, e: 34 }] }),
      sit_belt_grip: () => ({ lean: -4, bob: 20, ht: -4, legs: SIT(), arms: [{ ik: [9, -33], elbow: "back" }, { ik: [12, -34], elbow: "back" }] }),
      sleep_seat: () => ({ lean: -12, bob: 20, ht: 20, legs: [{ ik: [24, 0], bend: "up" }, { ik: [21, 0], bend: "up" }], arms: [{ a: 26, e: 58 }, { a: 30, e: 50 }] }),
      sick_bag: () => ({ lean: 38, bob: 20, ht: 16, legs: SIT(), arms: [{ a: 60, e: 118 }, { a: 52, e: 128 }] }),
      handset_talk: () => ({ lean: 3, ht: 6, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [15, -62], elbow: "down" }, { a: 34, e: 136 }] }),
      vest_over_head: () => ({ lean: -2, ht: 10, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 162, e: 64 }, { a: 154, e: 72 }] }),
      vest_tie: () => ({ lean: 6, ht: 14, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 12, e: 74 }, { a: 18, e: 68 }] }),
      cart_stamp_up: () => ({ lean: 2, legs: [{ a: 48, k: 78 }, { a: -5, k: 2 }], arms: [{ a: -20, e: 14 }, { a: 40, e: 30 }] }),
      cart_stamp: () => ({ lean: 9, bob: 2, legs: [{ ik: [15, -2.5] }, { a: -8, k: 4 }], arms: [{ a: -28, e: 10 }, { a: 28, e: 20 }] }),
      cart_pinned: () => ({ lean: -6, ht: -16, legs: [{ a: 3, k: 4 }, { a: -2, k: 3 }], arms: [{ a: 40, e: 140 }, { a: 62, e: 118 }] }),
      seat_grab: () => ({ lean: 14, bob: 6, ht: 4, legs: [{ ik: [20, 0] }, { ik: [-22, 0] }], arms: [{ a: -46, e: -8 }, { ik: [22, -54], elbow: "down" }] }),
      thrown_up: () => ({ lean: -14, ht: -16, legs: [{ a: 34, k: 30 }, { a: -30, k: 44 }], arms: [{ a: 158, e: -12 }, { a: 118, e: 18 }] }),
      ceiling_flat: () => ({ lean: -4, ht: -22, legs: [{ a: 14, k: 8 }, { a: -22, k: 16 }], arms: [{ a: 172, e: -8 }, { a: 146, e: 14 }] }),
      cpr_up: () => ({ lean: 58, bob: 20, ht: 8, legs: KNEEL2(), arms: [{ ik: [30, -9], elbow: "down" }, { ik: [31, -8], elbow: "down" }] }),
      cpr_down: () => ({ lean: 70, bob: 23, ht: 12, legs: KNEEL2(), arms: [{ ik: [30, -4.5], elbow: "down" }, { ik: [31, -3.5], elbow: "down" }] }),
      defib_pads: () => ({ lean: 64, bob: 21, ht: 10, legs: KNEEL2(), arms: [{ ik: [24, -6], elbow: "down" }, { ik: [36, -5], elbow: "down" }] }),
      defib_clear: () => ({ lean: 8, bob: 21, ht: -2, legs: KNEEL2(), arms: [{ a: 118, e: 20 }, { a: 100, e: 34 }] }),
      crawl_grab: () => ({ lean: -8, rot: 90, pivot: [0, 0], lift: 3, ht: -84, legs: [{ a: 10, k: 12 }, { a: 4, k: 26 }], arms: [{ ik: [-9, -108], elbow: "fwd" }, { ik: [-5, -106], elbow: "fwd" }] }),
      crawl_axe_wind: () => ({ lean: 12, bob: 20, ht: -6, legs: KNEEL2(), arms: [{ a: 150, e: 40 }, { a: 168, e: 62 }] }),
      crawl_axe: () => ({ lean: 62, bob: 22, ht: 14, legs: KNEEL2(), arms: [{ ik: [26, -12], elbow: "down" }, { ik: [30, -8], elbow: "down" }], reachTip: 22 }),
      pull_down_reach: () => ({ lean: 12, bob: 26, ht: -18, legs: [{ ik: [12, 0] }, { ik: [-9, 0] }], arms: [{ a: 20, e: 30 }, { a: 128, e: 6 }] }),
      pull_down: () => ({ lean: 30, bob: 34, ht: 4, legs: [{ ik: [13, 0] }, { ik: [-8, 0] }], arms: [{ a: 30, e: 40 }, { a: 52, e: 60 }] }),
      supine_bar_block: () => ({ lean: 18, rot: -90, pivot: [0, 0], lift: -2, ht: 10, legs: [{ a: 62, k: 84 }, { a: 50, k: 70 }], arms: [{ a: 70, e: 24 }, { a: 84, e: 22 }] }),
      ext_shield: () => ({ lean: -10, bob: 4, ht: -8, legs: [{ ik: [14, 0] }, { ik: [-20, 0] }], arms: [{ ik: [15, -66], elbow: "down" }, { ik: [15, -86], elbow: "down" }] }),
    });
    // ---- cycles
    const TAU41 = 2 * Math.PI;
    if (CYCLE.cpr || CYCLE.seat_sway) throw new Error("H2 rig: E041 pass A cycle name taken");
    // compressions: two per phase unit would read as a blur — one press per phase (rate ≈ 1.8 = 108 a minute), a sharp push, a slower release
    CYCLE.cpr = (ph) => {
      const u = ph - Math.floor(ph), k = u < 0.32 ? Math.sin((u / 0.32) * Math.PI * 0.5) : Math.cos(((u - 0.32) / 0.68) * Math.PI * 0.5);
      const A = POSE.cpr_up(), B = POSE.cpr_down(), L = (a, b) => a + (b - a) * k;
      return { lean: L(A.lean, B.lean), bob: L(A.bob, B.bob), ht: L(A.ht, B.ht), legs: KNEEL2(), arms: [0, 1].map((i) => ({ ik: [L(A.arms[i].ik[0], B.arms[i].ik[0]), L(A.arms[i].ik[1], B.arms[i].ik[1])], elbow: "down" })), _press: k };
    };
    CYCLE.seat_sway = (ph) => { const s = Math.sin(TAU41 * ph), c = Math.sin(TAU41 * ph * 2.3 + 1); return { lean: -4 + 5 * s + 2 * c, bob: 20 - 1.4 * Math.max(0, c), ht: -4 - 6 * s, legs: SIT(), arms: [{ ik: [9 + 0.6 * s, -33], elbow: "back" }, { ik: [12 + 0.6 * s, -34], elbow: "back" }] }; };

    // ---- props
    const ln41 = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const ink41 = (g, d, fill, w) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    const flat41 = (g, o, dx) => (o && o.lying ? el("g", { transform: `translate(${dx},-1.6) scale(1,0.5) rotate(-90)` }, g) : g);
    PROPS.crash_axe = (g, o) => {
      o = o || {}; const G = flat41(g, o, -10), col = o.color || "#e9b91e";
      ink41(G, "M-1.25,-4 L1.25,-4 L1.45,18.6 L-1.45,18.6 Z", col, 0.75); // the insulated handle
      ink41(G, "M-1.3,-4 L1.3,-4 L1.3,-1.4 L-1.3,-1.4 Z", "#22262a", 0.6); ln41(G, "M-1.3,2.2 L1.3,2.2 M-1.3,5 L1.3,5", "#22262a", 0.7); // the butt cap + two grip bands
      ink41(G, "M1.5,15.2 L1.5,21.4 L6.4,18.9 C6.9,18.5 6.9,18 6.4,17.7 Z", "#7f878d", 0.75); // the pick behind the handle
      ink41(G, "M1.5,14.6 L-5.2,13.4 C-7.6,15.6 -7.6,20.6 -5.2,22.8 L1.5,21.8 Z", "#a3abb2", 0.85); // the head, its edge on −x
      ln41(G, "M-5.9,14.4 C-7.2,16.2 -7.2,20 -5.9,21.8", "#eef1f3", 0.9); // the bright edge
      ink41(G, "M-1.5,14.8 L1.5,14.8 L1.5,21.6 L-1.5,21.6 Z", "#6b737a", 0.6); // the eye
    };
    PROPS.sick_bag = (g, o) => {
      const col = (o && o.color) || "#f1efe8";
      ink41(g, "M-3.6,-8.6 L3.6,-8.6 L4.2,1.6 L-4.2,1.6 Z", col, 0.8); ln41(g, "M-3.7,-6.6 L3.7,-6.6", "#b9b6aa", 0.6); ln41(g, "M-2,-2.6 L2,-2.6 M-2,-0.8 L1,-0.8", "#c9c6ba", 0.5);
    };
    PROPS.defib_case = (g, o) => {
      const col = (o && o.color) || "#f0c21c";
      ln41(g, "M-3,0.4 C-3,-2.6 3,-2.6 3,0.4", INK, 1.5); ln41(g, "M-3,0.4 C-3,-2.6 3,-2.6 3,0.4", "#2a2e33", 0.7); // the handle (in the fist)
      ink41(g, "M-7.6,0.6 L7.6,0.6 C8.4,0.6 8.8,1 8.8,1.8 L8.8,11.4 C8.8,12.2 8.4,12.6 7.6,12.6 L-7.6,12.6 C-8.4,12.6 -8.8,12.2 -8.8,11.4 L-8.8,1.8 C-8.8,1 -8.4,0.6 -7.6,0.6 Z", col, 0.9);
      ink41(g, "M-2.6,4.2 L2.6,4.2 L2.6,9.4 L-2.6,9.4 Z", "#f6f4ee", 0.5); ln41(g, "M-1.2,7.8 L-0.2,6 L0.4,7.4 L1.4,5.4", "#d0302a", 0.7); // the white panel + a red pulse mark (no text)
      ln41(g, "M-8.8,3.6 L8.8,3.6", "#b89012", 0.5);
    };
    PROPS.life_vest = (g, o) => {
      const col = (o && o.color) || "#f2c21a";
      ink41(g, "M-5.4,-9.6 L5.4,-9.6 L6,1.8 L-6,1.8 Z", col, 0.85); ink41(g, "M-2.2,-9.6 C-2.2,-6 2.2,-6 2.2,-9.6 Z", "#f6f4ee", 0.6); // folded, the neck hole at the top
      ln41(g, "M0,-6.8 L0,1.8", "#b88f10", 0.6); ink41(g, "M3,-0.6 L4.6,-0.6 L4.6,3.8 L3,3.8 Z", "#d0302a", 0.5); // the red inflation tab
    };
    for (const k of ["sick_bag", "defib_case", "life_vest"]) PROP_UPRIGHT.add(k);
    if (typeof PROP_HANG !== "undefined") PROP_HANG.add("defib_case");
    // two thrusting poles in the pole family (the boat_hook's geometry and placement: the lead end 150 past the rear fist, the butt 14 behind)
    const PT41 = 150, PB41 = -14, PC41 = (PT41 + PB41) / 2;
    const mkPole41 = (name, defCol, head) => {
      PROPS[name] = (g, o) => {
        const col = (o && o.color) || defCol, R = el("g", {}, g), S = el("g", {}, R);
        pole(S, `M0,${PB41} L0,${PT41 - 4}`, col, 3.2, 1.8);
        el("path", { d: `M0.5,${PB41 + 4} L0.5,${PT41 - 8}`, stroke: shadeOf(col, 1.35), "stroke-width": 0.45, "stroke-linecap": "round", opacity: 0.8 }, S);
        pole(S, `M0,${PB41} L0,${PB41 + 3}`, "#3b3f44", 3.6, 2.2);
        head(S, o || {});
        g.__place = (J, st, pr) => {
          const cur = (st && st.prop && typeof st.prop === "object" && st.prop.type === name ? st.prop : pr || o) || {}, i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], sc = cur.scale || 1;
          let tr, k = 0;
          if (J.aim != null && i === 1) { const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + (cur.rot || 0); tr = `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(sc)}) translate(0,${n2(J.pslide || 0)})`; }
          else {
            const mode = J.pcarry || cur.carry || "upright";
            if (mode === "shoulder") { const q = add(J.sh, [1, -3.5]); tr = `translate(${P(q)}) rotate(${n2(-78 + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(56 - PT41)})`; }
            else if (mode === "trail") { const back = PT41 - PB41 - 22, th = Math.asin(Math.max(0, Math.min(0.9, -h[1] / back))) / D2R; tr = `translate(${P(h)}) rotate(${n2(-th - 90 + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(22 - PT41)})`; }
            else { k = 1; const tl = cur.tilt ?? 6, foot = -h[1] / Math.cos(tl * D2R) / sc; tr = `translate(${P(h)}) rotate(${n2(tl + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(Math.min(0, foot - PT41))})`; }
          }
          g.setAttribute("transform", tr);
          S.setAttribute("transform", k ? `translate(0,${PC41}) scale(1,-1) translate(0,${-PC41})` : "");
          return true;
        };
      };
      if (H2_MATRIX && H2_MATRIX.WEAPON && !Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, name)) H2_MATRIX.WEAPON[name] = { fam: "pole", len: PT41 };
    };
    mkPole41("pike_pole", "#c8382e", (S) => {
      const st0 = "#8a9299";
      pole(S, `M0,${PT41 - 6} L0,${PT41}`, "#6d757c", 3.8, 2.4);
      const sp = `M0,${PT41} L0,${PT41 + 10}`; ln41(S, sp, INK, 2.6); ln41(S, sp, st0, 1.2);
      ink41(S, `M-0.9,${PT41 + 9} L0,${PT41 + 12.4} L0.9,${PT41 + 9} Z`, st0, 0.5);
      const hk = `M0,${PT41 + 1} C5,${PT41 + 1.4} 7.4,${PT41 + 3.6} 7.2,${PT41 + 6.6} L5,${PT41 + 9.6}`; ln41(S, hk, INK, 2.7); ln41(S, hk, st0, 1.3);
    });
    mkPole41("knife_pole", "#b9925e", (S, o) => {
      // the lashing (grey tape wound over the last hand's width of the pole and the knife's handle), then the blade on past the end
      for (let k = 0; k < 5; k++) { const y = PT41 - 13 + k * 2.6; ln41(S, `M-2,${y} L2,${y + 1.2}`, INK, 2.3); ln41(S, `M-2,${y} L2,${y + 1.2}`, "#aeb4b9", 1.3); }
      ink41(S, `M-1.1,${PT41 - 2} L1.1,${PT41 - 2} L1.1,${PT41 + 1.6} L-1.1,${PT41 + 1.6} Z`, "#2a2e33", 0.5);
      ink41(S, `M-1.5,${PT41 + 1.6} L1.5,${PT41 + 1.6} L1.3,${PT41 + 13} L0,${PT41 + 17} L-1.3,${PT41 + 13} Z`, o.blade || "#c9d0d6", 0.7);
      ln41(S, `M-0.6,${PT41 + 3} L-0.6,${PT41 + 12.6}`, "#f4f6f7", 0.5);
    });
    if (H2_MATRIX && H2_MATRIX.WEAPON && !Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, "crash_axe")) H2_MATRIX.WEAPON.crash_axe = { fam: "bar", len: 22 };

    // ---- body: the lap belt (seated only, unless `always`)
    BODY.lap_belt = {
      make: (F, a, g) => ({ s: el("path", { fill: "none", stroke: INK, "stroke-width": 3.3, "stroke-linecap": "round" }, g), c: el("path", { fill: "none", stroke: a.color || "#3d4650", "stroke-width": 2, "stroke-linecap": "round" }, g), b: el("path", { fill: "#c9d0d6", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g) }),
      draw: (o, J, a) => {
        const off = () => { o.s.setAttribute("d", ""); o.c.setAttribute("d", ""); o.b.setAttribute("d", ""); };
        if (!J.hip || !J.knee) return off();
        const kn = J.knee[0], hp = J.hip, th = [kn[0] - hp[0], kn[1] - hp[1]], tl = Math.hypot(th[0], th[1]) || 1;
        const seated = Math.abs(th[0]) > Math.abs(th[1]) * 1.1 && J.rot == null; // the thigh lies level: he sits
        if (!seated && !a.always) return off();
        if (J.view !== "side") { const u = J.up || [0, -1], perp = [-u[1], u[0]], l = add(add(hp, mul(perp, -6.4)), mul(u, 1.6)), r = add(add(hp, mul(perp, 6.4)), mul(u, 1.6)), d = `M${P(l)} L${P(r)}`; o.s.setAttribute("d", d); o.c.setAttribute("d", d); const m = add(hp, mul(u, 1.6)); o.b.setAttribute("d", `M${P(add(m, [-1.5, -1.3]))} L${P(add(m, [1.5, -1.3]))} L${P(add(m, [1.5, 1.3]))} L${P(add(m, [-1.5, 1.3]))} Z`); return; }
        const d1 = [th[0] / tl, th[1] / tl], up = [d1[1], -d1[0]], sg = up[1] > 0 ? -1 : 1; // `up` = off the thigh, away from the seat
        const A = add(add(hp, mul(d1, -2.4)), mul(up, -2.6 * sg)), B = add(add(hp, mul(d1, tl * 0.3)), mul(up, 2.5 * sg)), d = `M${P(A)} L${P(B)}`;
        o.s.setAttribute("d", d); o.c.setAttribute("d", d);
        const m = lerpP(A, B, 0.78); o.b.setAttribute("d", `M${P(add(m, [-1.4, -1.2]))} L${P(add(m, [1.4, -1.2]))} L${P(add(m, [1.4, 1.2]))} L${P(add(m, [-1.4, 1.2]))} Z`);
      },
    };
  }
  // ---- H2-E041 engine pass A (rig) END
