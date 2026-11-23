
  // ================================================================ MOTION 40 — RIOT KIT + SPLITTING AXE (2026-11-23, owner: "Bổ sung engine dùi
  // cui, khiên chống bạo động và rìu bổ củi"; first user H2-E039 arms dealer: the armoury's riot batons + shields Day 1-30, a farmhouse
  // splitting axe Day 35-60). Rig side. Guide: pipeline/h2/guide/riot-axe.md. Stage side: src/stage/99k_riot_axe40.js.
  // Additive: new prop names, new prop options, new pose names, two new WEAPON entries — a shot that names none of them draws as before.
  //  1. PROP riot_baton { color? (#18191b), lying? } — the black straight riot baton (≈ 45 cm): ribbed rubber grip at the fist, a
  //     lanyard knob behind it, a plain black shaft on along the forearm, a rounded tip 24 past the fist. WEAPON riot_baton = bar, 24 (the short-tool rules).
  //  2. PROP riot_shield new options: `rim: "<colour>"` (the clear shield with a black edge band, E039's armoury shields), `lying: true`
  //     (flat on the floor, as a free `prop` object or dropped). Both keep the shield UPRIGHT at the hand (its own __place).
  //  3. PROP splitting_axe { color? (#b9874e hickory), head? (#4d545a), lying? } — the long-handled splitting axe (≈ 80 cm): a slightly
  //     curved haft with a swelled knob at the fist end, a heavy wedge head at 36-47 past the fist, the edge on −x (the side that LEADS
  //     a chop in the forearm frame, like the motion-10 fire axe), the flat poll on +x. WEAPON splitting_axe = sledge, 44: two-hand
  //     heavy blows (sledge_chop / high / mid / smash, floor sledge_ground_smash), never a thrust.
  //  4. POSES (facing right; hand 0 = the shield, hand 1 = the baton): shield_guard · shield_brace · shield_take (the shield punched
  //     into a body: a `body` blow) · shield_rim_wind → shield_rim (the baton chopped down over the shield's top edge) · shield_poke
  //     (the baton's end driven straight over the rim / through bars) · baton_2h_wind → baton_2h (two hands on the grip, overhead,
  //     down onto the head — "two hands, the head") · baton_poke_wind → baton_poke (one-hand straight jab: through the bars) ·
  //     axe_split_wind → axe_split (both hands at the haft's end, overhead, straight down onto a log on the block) → axe_split_low (through it, the head bitten into the stump) · axe_rest (the
  //     axe head down on the block, both hands on the knob, leaning on it).
  {
    const ink40 = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const ln40 = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const n40 = (v) => (Math.round(v * 100) / 100).toString();

    // ---------------------------------------------------------------- 1. PROP riot_baton
    if (PROPS.riot_baton) throw new Error("H2 rig: motion-40 prop name taken: riot_baton");
    PROPS.riot_baton = (g, o) => {
      o = o || {};
      const c = o.color || "#18191b", G = o.lying ? el("g", { transform: "translate(-12,-1.5) rotate(-90)" }, g) : g;
      ln40(G, "M0,7 L0,23.4", INK, 3); ln40(G, "M0,7 L0,23.4", c === "#18191b" ? "#2a2c30" : c, 1.7); // the shaft
      ln40(G, "M0.45,9 L0.45,22", "#6d737a", 0.35); // its sheen
      el("circle", { cx: 0, cy: 23.8, r: 1.35, fill: c === "#18191b" ? "#2a2c30" : c, stroke: INK, "stroke-width": 0.6 }, G); // the tip
      ink40(G, "M-1.55,-3.4 L1.55,-3.4 L1.45,7.6 L-1.45,7.6 Z", "#101113", 0.65); // the ribbed rubber grip
      ln40(G, "M-1.2,-0.8 L1.2,-0.8 M-1.2,1.6 L1.2,1.6 M-1.2,4 L1.2,4", "#3a3d42", 0.35);
      el("circle", { cx: 0, cy: -4.5, r: 1.55, fill: "#101113", stroke: INK, "stroke-width": 0.6 }, G); // the lanyard knob
    };

    // ---------------------------------------------------------------- 2. riot_shield { rim, lying }
    {
      const rsPrev = PROPS.riot_shield;
      const OUT = "M-1,-36 L13,-34 L13,24 L-1,27 Z";
      PROPS.riot_shield = (g, o) => {
        if (!(o && (o.rim || o.lying))) return rsPrev(g, o);
        const G = el("g", {}, g);
        if (o.lying) {
          // flat on the floor (side view): a thin slab ≈ 63 long, its near edge a touch lower; origin = the floor under its middle
          const c = o.color || "#cfe4ee", op = o.color ? 1 : 0.5;
          ink40(G, "M-31.5,-2.2 L31.5,-2.6 L32,0 L-32,0 Z", c, 1.2, { "fill-opacity": op });
          if (o.rim) ln40(G, "M-31,-1.9 L31,-2.3", o.rim, 1.1);
          ink40(G, "M-3,-3.6 L3,-3.8 L3,-2.4 L-3,-2.2 Z", "#2b2b2b", 0.5); // the back handle
          return;
        }
        rsPrev(G, { ...o, rim: undefined });
        ln40(G, "M0.35,-34.5 L11.65,-32.85 L11.65,23 L0.35,25.55 Z", o.rim, 1.7, { opacity: 0.95 }); // the black edge band
        ln40(G, OUT, INK, 0.7);
        g.__place = (J, st, pr) => { const i = (pr && pr.hand) ?? 1, h = J.hand[i]; g.setAttribute("transform", `translate(${P(h)}) rotate(${n40((pr && pr.rot) || 0)}) scale(${n40((pr && pr.scale) || 1)})`); return true; };
      };
    }

    // ---------------------------------------------------------------- 3. PROP splitting_axe
    if (PROPS.splitting_axe) throw new Error("H2 rig: motion-40 prop name taken: splitting_axe");
    PROPS.splitting_axe = (g, o) => {
      o = o || {};
      const hc = o.color || "#b9874e", sc = o.head || "#4d545a";
      const G = o.lying ? el("g", { transform: "translate(-20,-1.6) scale(1,0.5) rotate(-90)" }, g) : g;
      ln40(G, "M0.2,-5 C0.9,9 -0.5,24 0.1,43", INK, 3.4); ln40(G, "M0.2,-5 C0.9,9 -0.5,24 0.1,43", hc, 2); // the hickory haft
      ln40(G, "M0.75,0 C1.2,10 0.4,22 0.75,34", "#e0b87e", 0.45, { opacity: 0.8 }); // its grain
      el("ellipse", { cx: 0.2, cy: -4.6, rx: 1.9, ry: 1.6, fill: hc, stroke: INK, "stroke-width": 0.7 }, G); // the swelled knob
      // the wedge head: edge on −x (leads the chop), flat poll on +x
      ink40(G, "M4.6,37.4 L4.6,44.8 L1.8,45.6 L-5.4,47.8 C-8.8,46.8 -10.6,43.6 -10.8,41 C-10.6,38.4 -8.8,35.2 -5.4,34.2 L1.8,36.6 Z", sc, 1);
      ln40(G, "M-10,36.8 C-11.1,39.4 -11.1,42.6 -10,45.2", "#d9dee2", 1.1); // the bright bevel
      ln40(G, "M-4.6,35.6 L-2.4,41 L-4.6,46.4", "#2c3136", 0.5); // the wedge's cheek
      ln40(G, "M4.6,37.4 L4.6,44.8", "#7d858c", 0.6); // the poll's face
    };

    // ---------------------------------------------------------------- 4. POSES
    // two hands on one tool (the sledge rule): the "gun" axis along hand 1's forearm, the support hand `back` units behind the fist
    const two40 = (p, tip, back = 5) => { const r = p.arms[1]; return Object.assign(p, { aim: 90 - (r.a + (r.e || 0)), grip2: [-back, 0], elbow2: "down", reachTip: tip }); };
    const G0 = () => ({ ik: [15, -52], elbow: "down" }); // the shield arm in guard: the shield from the eyes (its window) to the knee
    const RP = {
      shield_guard: () => ({ lean: 6, bob: 5, ht: 4, legs: [{ a: 18, k: 16 }, { a: -20, k: 6 }], arms: [G0(), { a: 150, e: 50 }] }), // the baton cocked high behind
      shield_brace: () => ({ lean: 20, bob: 12, ht: 8, legs: [{ a: 34, k: 40 }, { a: -36, k: 4 }], arms: [{ ik: [19, -50], elbow: "down" }, { a: 64, e: 86 }] }), // the shoulder in it, legs driven
      shield_take: () => ({ lean: 14, bob: 8, ht: 6, legs: [{ a: 30, k: 30 }, { a: -30, k: 2 }], arms: [{ ik: [26, -54], elbow: "down" }, { a: 118, e: 70 }] }), // punched into the body
      shield_rim_wind: () => ({ lean: -4, bob: 4, ht: 0, legs: [{ a: 18, k: 14 }, { a: -22, k: 6 }], arms: [G0(), { a: 178, e: 12 }] }), // the baton high over his head
      shield_rim: () => ({ lean: 14, bob: 6, ht: 4, legs: [{ a: 34, k: 28 }, { a: -28, k: 2 }], arms: [{ ik: [17, -48], elbow: "down" }, { a: 154, e: -58 }] }), // the fist just over the rim, the tip down into the face ≈ [55, −84]
      shield_poke: () => ({ lean: 16, bob: 6, ht: 4, legs: [{ a: 36, k: 30 }, { a: -30, k: 0 }], arms: [{ ik: [18, -50], elbow: "down" }, { a: 140, e: -38 }] }), // the end level over the rim ≈ [58, −86]
      baton_2h_wind: () => two40({ lean: -8, bob: 3, ht: -2, legs: [{ a: 20, k: 14 }, { a: -22, k: 4 }], arms: [{ a: 160, e: 34 }, { a: 168, e: 26 }] }, 24, 4),
      baton_2h: () => two40({ lean: 22, bob: 8, ht: 6, legs: [{ a: 38, k: 34 }, { a: -30, k: 2 }], arms: [{ a: 104, e: -10 }, { a: 110, e: -18 }] }, 24, 4),
      baton_poke_wind: () => ({ lean: -6, bob: 5, ht: 0, legs: [{ a: 20, k: 16 }, { a: -24, k: 6 }], arms: [{ a: 40, e: 96 }, { a: -36, e: 126 }] }), // the fist back by the ribs, the baton level
      baton_poke: () => ({ lean: 16, bob: 6, ht: 4, legs: [{ a: 36, k: 30 }, { a: -30, k: 0 }], arms: [{ a: 40, e: 96 }, { a: 96, e: -2 }] }),
      axe_split_wind: () => two40({ lean: -8, bob: 2, ht: -4, legs: [{ a: 16, k: 10 }, { a: -16, k: 4 }], arms: [{ a: 170, e: 28 }, { a: 174, e: 22 }] }, 44),
      axe_split: () => two40({ lean: 18, bob: 10, ht: 12, legs: [{ a: 22, k: 40 }, { a: -22, k: 30 }], arms: [{ a: 100, e: -38 }, { a: 104, e: -40 }] }, 44), // the head ≈ [75, −40]: the log top on a chopping block
      axe_split_low: () => two40({ lean: 22, bob: 14, ht: 14, legs: [{ a: 24, k: 46 }, { a: -24, k: 36 }], arms: [{ a: 74, e: -16 }, { a: 78, e: -18 }] }, 44), // through the log: the head bitten into the stump top ≈ [75, −25]
      axe_rest: () => two40({ lean: 14, bob: 4, ht: 2, legs: [{ a: 12, k: 8 }, { a: -14, k: 4 }], arms: [{ a: 40, e: 30 }, { a: 44, e: 26 }] }, 44, 3),
    };
    for (const k in RP) { if (POSE[k]) throw new Error("H2 rig: motion-40 pose name taken: " + k); POSE[k] = RP[k]; }

    // ---------------------------------------------------------------- 5. the fight matrix (additive entries)
    const M = H2_MATRIX;
    if (M && M.WEAPON) {
      const add = (k, v) => { if (!Object.getOwnPropertyDescriptor(M.WEAPON, k)) M.WEAPON[k] = v; };
      add("riot_baton", { fam: "bar", len: 24 }); // 24 (like the tele baton): a short tool — no low sweep at a crouching head (28 picked swing_low there and fell short)
      add("splitting_axe", { fam: "sledge", len: 44 });
      for (const [pz, f] of [["shield_rim", "bar"], ["shield_poke", "bar"], ["baton_2h", "bar"], ["baton_poke", "bar"], ["shield_take", "body"], ["axe_split", "sledge"]]) if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = f;
      // the KIND of each new blow (blowKind reads every VARIANTS table: the kill's fall follows it). `riot40` is a kinds table only — no
      // WEAPON names it, so the variety engine never draws from it (riot_baton varies inside `bar`, splitting_axe inside `sledge`)
      if (M.VARIANTS && !M.VARIANTS.riot40) M.VARIANTS.riot40 = [["shield_rim", "shield_rim_wind", "down"], ["baton_2h", "baton_2h_wind", "down"], ["baton_poke", "baton_poke_wind", "thrust"], ["shield_poke", "shield_rim_wind", "thrust"], ["shield_take", "shield_brace", "thrust"], ["axe_split", "axe_split_wind", "down"]];
    }
    // ---------------------------------------------------------------- 6. BODY axe_back { tool?: "splitting_axe" (default) | "fire_axe", color?, head? }
    // (2026-11-23 debt pass: "splitting axe on your back", E039 Day 57 — the motion-21 back slots draw guns only) a long axe slung across the
    // back on a strap, the head up behind the shoulder, the haft down to the far hip; hidden while that tool is in either hand (draw it,
    // drop it: the body item stays). Add it in cast.json `body` or with the motion-15 step `body_add` / `body_off`.
    if (BODY.axe_back) throw new Error("H2 rig: motion-40 body item taken: axe_back");
    BODY.axe_back = {
      behind: true,
      make: (F, a, g) => {
        const ty = a.tool === "fire_axe" ? "fire_axe" : "splitting_axe", gg = el("g", {}, g);
        PROPS[ty](gg, ty === "fire_axe" ? { e32fwd: true } : { color: a.color, head: a.head });
        return { g: gg, ty, s: el("path", { fill: "none", stroke: "#3a2c20", "stroke-width": 0.9, "stroke-linecap": "round" }, g) };
      },
      draw: (o, J, a, st, F) => {
        const held = F && [F.prop, F.prop2].some((p) => p && (typeof p === "string" ? p : p.type) === o.ty);
        if (held) { o.g.setAttribute("opacity", 0); o.s.setAttribute("d", ""); return; }
        o.g.setAttribute("opacity", 1);
        const u = J.up, perp = [-u[1], u[0]], side = !J.view || J.view === "side";
        const c = add(lerpP(J.sh, J.hip, 0.5), mul(perp, side ? -3.4 : 0));
        const upA = Math.atan2(u[1], u[0]) / D2R, dirA = upA + (side ? -22 : J.view === "front" ? 28 : -28); // +y of the drawing = up and back
        o.g.setAttribute("transform", `translate(${P(c)}) rotate(${n40(dirA - 90)}) translate(0,-19)`);
        const s0 = add(J.sh, mul(perp, 1.2)), s1 = add(c, mul(u, -12));
        o.s.setAttribute("d", `M${P(s0)} L${P(s1)}`);
      },
    };
    window.H2.RIOT40 = { POSES: Object.keys(RP), SHIELD_OWN: /^shield_|^robot_shield/, GUARD_IK: [15, -52] };
  }
  // ---- motion 40 END (rig)
