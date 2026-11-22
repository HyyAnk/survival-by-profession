  // ---- motion 32 (2026-11-22, owner: "how to spray, how to hold it as a weapon — make it believable"): the FIRE EXTINGUISHER KIT.
  // Guide: pipeline/h2/guide/extinguisher.md. Stage side: src/stage/99_motion_32_extinguisher.js.
  //  · PROP fire_extinguisher `grip: "auto"` (the stage writes it at motion ≥ 32 when a shot holds one without a grip): the hand that
  //    holds it (hand 1 by default) is ALWAYS on the carry handle, and the pose decides the rest —
  //      carry      no cqb field: the bottle hangs upright under the fist, the hose clipped down its side (swings with the walk);
  //      spray      pose cqb.nz = 1: the free hand holds the nozzle — the hose runs from the valve head to that hand, the nozzle
  //                 (powder) or the black horn (CO2: `band: "#17191b"` / `horn: true`) points along its forearm; the blast
  //                 (`ext_blast`) leaves from that nozzle tip (g.__nz);
  //      ram        pose cqb.club (deg) + clubHand 1: held in BOTH hands like a battering ram, the base leading along the club angle
  //                 (the handle hand at the back, the free hand under the cylinder) — the striking point is the base rim, 19.6 out.
  //    The three blend (cqb.cw / cqb.nz are blended by the rig), so a guard → spray → blow move never pops. Old grips (none = the club
  //    along the forearm, `hang: true`) are unchanged.
  //  · POSES ext_* (ram family + spray + pin), the matrix family `ext` (WEAPON.fire_extinguisher at motion ≥ 32 only: below it a
  //    `pose: "auto"` strike with an extinguisher stays what it was).
  {
    const EXT_LEN = 19.6; // carry handle → base rim (rig units): the reach of every ram blow
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const M32 = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 32) || (H2_MATRIX && H2_MATRIX._shot32)); };
    const rot = (v, deg) => { const a = deg * D2R, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
    const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const angDiff = (a, b) => { let d = b - a; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };

    // ---------------------------------------------------------------- POSES (facing right; hand 1 = the carry handle, hand 0 = free)
    // club = the bottle's axis (deg, from the handle toward the base); the free hand sits ≈ 11.5 along it, 2.5 under the cylinder.
    const sup = (h, club, along = 11.5, side = 2.5) => { const a = club * D2R; return [h[0] + Math.cos(a) * along - Math.sin(a) * side, h[1] + Math.sin(a) * along + Math.cos(a) * side]; };
    const ram = (o) => {
      const h = o.h, c = o.club;
      return { lean: o.lean ?? 0, bob: o.bob ?? 0, ht: o.ht ?? 0, legs: o.legs || [{ ik: [20, 0] }, { ik: [-20, 0] }],
        arms: [{ ik: o.h0 || sup(h, c, o.along, o.side), elbow: "down" }, { ik: h, elbow: o.elbow1 || "down" }], cqb: { club: c, clubHand: 1 }, reachTip: EXT_LEN };
    };
    const XP = {
      // ready: the bottle across the chest, base forward, elbows in
      ext_guard: () => ram({ h: [6, -63], club: 8, lean: 4, bob: 2, legs: [{ ik: [16, 0] }, { ik: [-18, 0] }] }),
      // RAM (thrust): pulled back to the ribs … driven straight out, the base into the face
      ext_ram_wind: () => ram({ h: [-2, -64], club: 2, lean: -8, bob: 4, legs: [{ ik: [18, 0] }, { ik: [-22, 0] }] }),
      ext_ram: () => ram({ h: [28, -72], club: -4, lean: 24, bob: 8, along: 10.5, legs: [{ ik: [32, 0] }, { ik: [-26, 0] }] }),
      // SMASH (down): lifted overhead, base to the sky … brought down onto the top of the head
      // (club −108: the blend to ext_smash's 58 turns FORWARD over the top — a wind past −122 would swing the base down behind him)
      ext_overhead: () => ram({ h: [5, -98], club: -108, lean: -8, bob: 0, ht: 2, along: 3.5, side: -2, legs: [{ ik: [16, 0] }, { ik: [-20, 0] }] }), // both fists high on the head end
      ext_smash: () => ram({ h: [24, -88], club: 58, lean: 24, bob: 6, legs: [{ ik: [30, 0] }, { ik: [-24, 0] }] }),
      // HOOK (side): cocked back over the rear shoulder … swung round, the base leading across
      ext_hook_wind: () => ram({ h: [-4, -80], club: 196, lean: -10, bob: 4, legs: [{ ik: [20, 0] }, { ik: [-22, 0] }], side: -2.5 }),
      ext_hook: () => ram({ h: [27, -76], club: -12, lean: 24, bob: 8, along: 8.5, legs: [{ ik: [30, 0] }, { ik: [-26, 0] }], side: -2.5 }),
      // UPPER (up): low by the hips, base forward-down … swung up under the jaw
      ext_low_wind: () => ram({ h: [4, -50], club: 32, lean: 8, bob: 10, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }] }),
      ext_upper: () => ram({ h: [25, -64], club: -62, lean: 12, bob: 6, legs: [{ ik: [28, 0] }, { ik: [-22, 0] }] }),
      // LOW ram: a crawler / kneeling head
      ext_ram_low: () => ram({ h: [22, -40], club: 16, lean: 34, bob: 16, legs: [{ ik: [30, 0] }, { ik: [-24, 0] }] }),
      // DROP (the floor): lifted upright, base down … slammed down onto a head on the floor
      ext_lift: () => ram({ h: [22, -86], club: 92, lean: 6, bob: 0, legs: [{ ik: [18, 0] }, { ik: [-18, 0] }] }),
      ext_drop: () => ram({ h: [24, -34], club: 90, lean: 46, bob: 18, legs: [{ ik: [26, 0] }, { ik: [-22, 0] }] }),
      // SPRAY: bottle hanging from the handle hand by the hip, the nozzle in the free hand aimed along its forearm
      ext_pin: () => ({ lean: 2, bob: 2, legs: [{ ik: [12, 0] }, { ik: [-12, 0] }], arms: [{ ik: [14, -60], elbow: "down" }, { ik: [10, -58], elbow: "down" }], cqb: { nz: 0 } }),
      ext_pin_out: () => ({ lean: 0, bob: 2, legs: [{ ik: [12, 0] }, { ik: [-12, 0] }], arms: [{ ik: [-6, -62], elbow: "down" }, { ik: [10, -58], elbow: "down" }], cqb: { nz: 0 } }),
      ext_spray: () => ({ lean: 6, bob: 4, legs: [{ ik: [22, 0] }, { ik: [-20, 0] }], arms: [{ a: 58, e: 30 }, { a: 22, e: 8 }], cqb: { nz: 1 } }), // the forearm level: the jet straight ahead
      ext_spray_high: () => ({ lean: 4, bob: 2, legs: [{ ik: [22, 0] }, { ik: [-20, 0] }], arms: [{ a: 76, e: 34 }, { a: 22, e: 8 }], cqb: { nz: 1 } }), // ≈ 20° up: into the faces
      ext_spray_low: () => ({ lean: 16, bob: 10, legs: [{ ik: [24, 0] }, { ik: [-20, 0] }], arms: [{ a: 36, e: 16 }, { a: 26, e: 10 }], cqb: { nz: 1 } }), // ≈ 38° down: the base of a fire, the legs
    };
    for (const k in XP) { if (POSE[k]) throw new Error("H2 rig: motion-32 pose name taken: " + k); POSE[k] = XP[k]; }

    // ---------------------------------------------------------------- PROP fire_extinguisher { grip: "auto" | "ram" | "spray" | "carry" }
    const fe2 = PROPS.fire_extinguisher;
    PROPS.fire_extinguisher = (g, o) => {
      if (!(o && o.grip)) return fe2(g, o);
      const c = o.color || "#c8102e", horn = o.horn ?? (o.band === "#17191b" || o.kind === "co2");
      const G = el("g", {}, g); // the bottle, upright under the fist (the handle at the origin, the base at y ≈ 19.4)
      const hose = el("path", { fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g); // drawn over the bottle
      const N = el("g", {}, g); // the nozzle / horn, along +x from the hose end
      ink(G, "M-3.2,0.6 L3.6,0.6 L3.2,-1.4 L-2.6,-1.4 Z", "#2b2f33", 0.6); // carry handle + squeeze lever
      ink(G, "M-1.6,0.6 L1.6,0.6 L1.8,3.6 L-1.8,3.6 Z", "#3b3f44", 0.6); // valve head
      el("circle", { cx: 2.9, cy: 2.4, r: 1.2, fill: "#f4f4f0", stroke: INK, "stroke-width": 0.45 }, G); // gauge
      el("path", { d: "M2.9,2.4 L3.5,1.8", stroke: "#c8102e", "stroke-width": 0.35 }, G);
      ink(G, "M-3.6,5.2 C-3.6,3.6 3.6,3.6 3.6,5.2 L3.6,18.6 C3.6,19.6 -3.6,19.6 -3.6,18.6 Z", c, 0.9); // cylinder
      el("path", { d: "M-2.4,6 L-2.4,17.6", stroke: shadeOf(c, 1.45), "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.7 }, G);
      el("path", { d: "M-3.6,9.6 L3.6,9.6 L3.6,12.6 L-3.6,12.6 Z", fill: o.band || "#f4f4f0", stroke: "none", opacity: o.band ? 1 : 0.85 }, G);
      const NL = horn ? 5.4 : 2.8; // nozzle length past the hose end
      if (horn) ink(N, "M0,-0.7 L1.4,-0.8 L5.4,-2.2 L5.4,2.2 L1.4,0.8 L0,0.7 Z", "#17191b", 0.6);
      else ink(N, "M0,-0.75 L2.8,-0.6 L2.8,0.6 L0,0.75 Z", "#2b2f33", 0.6);
      const S0 = [-1.4, 2.2], CLIP = [-3.9, 15.4];
      g.__place = (J, st, pr) => {
        const cur = pr || o, h = cur.hand ?? 1, f = 1 - h, H = J.hand[h], sc = cur.scale || 1, C = J.cqb || {};
        const grip = cur.grip || "auto";
        // the ram weight: the pose's club (held by this hand), or `grip: "ram"` along the hands
        let cw = C.club != null && (C.clubHand ?? 1) === h ? C.cw ?? 1 : 0, club = C.club;
        if (grip === "ram" && cw < 1) { const d = [J.hand[f][0] - H[0], J.hand[f][1] - H[1]]; club = cw > 0 ? club : Math.atan2(d[1], d[0]) / D2R; cw = 1; }
        if (grip === "carry" || grip === "spray") cw = 0;
        let nz = grip === "spray" ? 1 : grip === "carry" || grip === "ram" ? 0 : C.nz || 0;
        nz *= 1 - cw;
        // carry: upright + the walk's pendulum swing; ram: the bottle's +y on the club angle
        const sw = st && st.sec && cur.swing !== false ? Math.max(-14, Math.min(14, J.view === "side" ? 0.6 * ((st.sec.s || 0) + 1.3 * (st.sec.b || 0)) : 0.4 * (st.sec.w || 0))) : 0;
        const r0 = (cur.rot || 0) + sw * (1 - nz) * (1 - cw), r1 = (club ?? 90) - 90, R = r0 + angDiff(r0, r1) * cw;
        g.setAttribute("transform", `translate(${P(H)}) rotate(${n2(R)}) scale(${n2(sc)})`);
        // the nozzle: clipped down the bottle's side (pointing down) … in the free hand along its forearm
        const toL = (p) => { const v = rot([p[0] - H[0], p[1] - H[1]], -R); return [v[0] / sc, v[1] / sc]; };
        const fa = unit([J.hand[f][0] - J.elbow[f][0], J.hand[f][1] - J.elbow[f][1]]), faL = rot(fa, -R);
        const E = lerpP(CLIP, toL(J.hand[f]), nz), dN = unit(lerpP([0, 1], faL, nz));
        const c1 = [S0[0] - 4.2, S0[1] + 3.4], c2 = [E[0] - dN[0] * 5, E[1] - dN[1] * 5];
        hose.setAttribute("d", `M${P(S0)} C${P(c1)} ${P(c2)} ${P(E)}`);
        N.setAttribute("transform", `translate(${P(E)}) rotate(${n2(Math.atan2(dN[1], dN[0]) / D2R)})`);
        const tipL = [E[0] + dN[0] * NL, E[1] + dN[1] * NL], tw = rot([tipL[0] * sc, tipL[1] * sc], R);
        g.__nz = { p: [H[0] + tw[0], H[1] + tw[1]], d: rot(dN, R), w: nz, cw };
        return true;
      };
    };

    // ---------------------------------------------------------------- the fight matrix: family `ext` (motion ≥ 32)
    const M = H2_MATRIX;
    if (M && M.WEAPON && !Object.getOwnPropertyDescriptor(M.WEAPON, "fire_extinguisher")) {
      const W = Object.freeze({ fam: "ext", len: EXT_LEN });
      Object.defineProperty(M.WEAPON, "fire_extinguisher", { get: () => (M32() ? W : undefined), enumerable: false, configurable: true });
      // [pose, wind, floor?] high → low → the floor (pickBlow takes the one whose base meets the head)
      M.BLOWS.ext = [["ext_smash", "ext_overhead"], ["ext_ram", "ext_ram_wind"], ["ext_upper", "ext_low_wind"], ["ext_hook", "ext_hook_wind"], ["ext_ram_low", "ext_ram_wind"], ["ext_drop", "ext_lift", 1]];
      M.VARIANTS.ext = [["ext_ram", "ext_ram_wind", "thrust"], ["ext_smash", "ext_overhead", "down"], ["ext_hook", "ext_hook_wind", "side"], ["ext_upper", "ext_low_wind", "up"], ["ext_ram_low", "ext_ram_wind", "thrust"]];
      M.FLEN.ext = EXT_LEN;
      for (const [pz] of M.VARIANTS.ext) if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "ext";
    }
    // the blow of the ext family for a written blow's KIND (the stage maps an old bar / bat blow held with an extinguisher)
    const EXT_BY_KIND = { thrust: ["ext_ram", "ext_ram_wind"], down: ["ext_smash", "ext_overhead"], side: ["ext_hook", "ext_hook_wind"], back: ["ext_hook", "ext_hook_wind"], up: ["ext_upper", "ext_low_wind"], floor: ["ext_drop", "ext_lift"], low: ["ext_ram_low", "ext_ram_wind"] };
    window.H2.EXT32 = { LEN: EXT_LEN, BY_KIND: EXT_BY_KIND, POSES: Object.keys(XP), M32 };
  }
  // ---- motion 32 END (rig)
