  // ---- H2-E018 v13 items (2026-11-23, owner: "everyone on a long survival road ends up with a weapon"). Additive: new names only.
  //  · PROP retort_stand { color? (#6f767c steel rod), base? (#2c3034 cast iron), carry?: true } — a lab retort stand: a plain steel
  //    rod (≈ 40) screwed into a heavy flat cast-iron base plate (≈ 19 long, seen edge-on as a thick slab, the rod near one end), a
  //    boss-head clamp left on the rod. Swung "iron end up" in two hands like the H2-E030 coat_stand: the SAME hand-tool frame
  //    (+y = toward the base, the base's far face = STAND_TIP 31 past the striking fist, the other hand 8 behind it), so it takes
  //    every `stand` family pose (stand_swing / _hi / ram / low / ground) and the fight matrix (H2.MATRIX.WEAPON.retort_stand).
  //    `carry: true` = carried upright at mid-rod by one hand (actor prop `upright: true`, pose stand_carry), base low.
  //  · BODY gauntlets { color? (#1c1e21) } — black elbow-length chemical gauntlets on both arms: a thick rubber sleeve from just
  //    below the elbow to the hand, a rolled cuff at the top and a rounded rubber hand (covers the fist); one solid colour (H2 look rule: no stripes).
  //    Guide: pipeline/h2/guide/cast-items.md "H2-E018 v13".
  {
    const STAND_TIP = 31;
    PROPS.retort_stand = (g, o) => {
      const c = (o && o.color) || "#6f767c", b = (o && o.base) || "#4b5157", T = STAND_TIP, k = el("g", {}, g);
      // the rod: from the top (−9) down into the base plate, near its end (the plate runs to the −x side)
      pole(k, `M0,-9.4 L0,${T - 2.4}`, c, 2.6, 1.35);
      el("path", { d: `M0.35,-7.4 L0.35,${T - 4}`, stroke: "#d4d9dd", "stroke-width": 0.42, "stroke-linecap": "round", opacity: 0.85 }, k);
      // 2026-11-24 (owner on E018: "the two students' weapons look odd" — edge-on, the base read as a hammer head / a mop): the two
      // things that say "lab retort stand" at a glance — the RETORT RING on its arm near the top, and a flat base PLATE seen a little
      // from above (its top face shows) with the rod screwed into one end.
      // the retort ring: a boss head on the rod, a short arm out to the −x side, the open ring seen almost edge-on
      el("path", { d: "M-1.9,-6.2 L1.9,-6.2 L1.9,-3.2 L-1.9,-3.2 Z", fill: "#8d9399", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, k);
      el("path", { d: "M1.9,-4.7 L3.8,-4.7", stroke: INK, "stroke-width": 1.1, "stroke-linecap": "round" }, k);
      el("circle", { cx: 4.1, cy: -4.7, r: 0.8, fill: "#8d9399", stroke: INK, "stroke-width": 0.55 }, k);
      el("path", { d: "M-1.9,-4.7 L-4.4,-4.7", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round" }, k);
      el("path", { d: "M-1.9,-4.7 L-4.4,-4.7", stroke: c, "stroke-width": 0.6, "stroke-linecap": "round" }, k);
      el("ellipse", { cx: -8.6, cy: -4.7, rx: 4.3, ry: 1.45, fill: "none", stroke: INK, "stroke-width": 1.6 }, k);
      el("ellipse", { cx: -8.6, cy: -4.7, rx: 4.3, ry: 1.45, fill: "none", stroke: c, "stroke-width": 0.65 }, k);
      // a second boss-head clamp lower down (the small block + thumbscrew)
      el("path", { d: "M-1.7,6.2 L1.7,6.2 L1.7,8.8 L-1.7,8.8 Z", fill: "#8d9399", stroke: INK, "stroke-width": 0.65, "stroke-linejoin": "round" }, k);
      el("path", { d: "M1.7,7.5 L3.6,7.5", stroke: INK, "stroke-width": 1, "stroke-linecap": "round" }, k);
      // the cast-iron base plate: a flat plate 19 long, its top face seen a little from above (lighter), its front edge 2.8 thick,
      // the rod's foot (a screw boss) near its +x end
      el("path", { d: `M-14.2,${T - 2.6} L5.2,${T - 2.6} L7.4,${T - 5.4} L-12,${T - 5.4} Z`, fill: "#6d747b", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, k);
      el("path", { d: `M-14.2,${T - 2.6} L5.2,${T - 2.6} L5.2,${T + 0.4} L-14.2,${T + 0.4} Z`, fill: b, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, k);
      el("path", { d: `M7.4,${T - 5.4} L7.4,${T - 2.4} L5.2,${T + 0.4} L5.2,${T - 2.6} Z`, fill: shadeOf(b, 0.8), stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, k);
      el("path", { d: `M-12.6,${T - 3.6} L5.6,${T - 3.6}`, stroke: "#9aa1a7", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.9 }, k);
      el("ellipse", { cx: 0.6, cy: T - 4.1, rx: 2, ry: 0.9, fill: "#5b6167", stroke: INK, "stroke-width": 0.7 }, k);
      g.__place = (J, st, pr) => {
        const cur = pr || o || {};
        if (!cur.carry) return false;
        const i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], up = cur.upright ?? true;
        const ang = (up ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (cur.rot || 0);
        // 2026-11-24: carried by the TOP of the rod (fist just under the ring), the heavy base hanging near the ankle — before, the
        // fist held mid-rod and the plate floated at mid-shin
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)}) translate(0,${up ? 1.5 : -13})`);
        return true;
      };
    };
    if (H2_MATRIX) H2_MATRIX.WEAPON.retort_stand = { fam: "stand", len: STAND_TIP };

    Object.assign(BODY, {
      gauntlets: {
        make: (F, a, g) => {
          const col = a.color || "#1c1e21";
          return {
            s: [0, 1].map(() => thick(g, col, 6.4, 4.6)),
            cuff: [0, 1].map(() => thick(g, col, 7.4, 5.6)),
            h: [0, 1].map(() => el("circle", { r: 2.85, fill: col, stroke: INK, "stroke-width": 0.95 }, g)),
          };
        },
        draw: (o, J) => [0, 1].forEach((i) => {
          const e = J.elbow[i], h = J.hand[i];
          setD(o.s[i], `M${P(lerpP(e, h, 0.1))} L${P(lerpP(e, h, 0.95))}`);
          setD(o.cuff[i], `M${P(lerpP(e, h, 0.06))} L${P(lerpP(e, h, 0.15))}`);
          o.h[i].setAttribute("cx", n2(h[0])); o.h[i].setAttribute("cy", n2(h[1]));
        }),
        over: true,
      },
    });
  }
  // ---- H2-E018 v13 items END (rig)
