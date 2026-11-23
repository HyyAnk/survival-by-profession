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
      // a boss-head clamp left on the rod (a small block + its thumbscrew)
      el("path", { d: "M-1.9,1.2 L1.9,1.2 L1.9,4.4 L-1.9,4.4 Z", fill: "#8d9399", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, k);
      el("path", { d: "M1.9,2.8 L4.1,2.8", stroke: INK, "stroke-width": 1.1, "stroke-linecap": "round" }, k);
      el("circle", { cx: 4.4, cy: 2.8, r: 0.85, fill: "#8d9399", stroke: INK, "stroke-width": 0.55 }, k);
      // the cast-iron base plate edge-on: a heavy slab 18 long × 4.6 thick, the rod's foot near its +x end; chamfered top edge, a
      // lighter top face so it reads on a dark plate
      el("path", { d: `M-13.6,${T - 4.2} L4,${T - 4.2} L5,${T - 3.2} L5,${T + 0.4} L-14.4,${T + 0.4} L-14.4,${T - 3.4} Z`, fill: b, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, k);
      el("path", { d: `M-13,${T - 3.3} L4.1,${T - 3.3}`, stroke: "#8a9197", "stroke-width": 0.8, "stroke-linecap": "round", opacity: 0.95 }, k);
      el("path", { d: `M-1.5,${T - 4.2} L-1.5,${T - 5.6} L1.5,${T - 5.6} L1.5,${T - 4.2}`, fill: "#5b6167", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, k);
      g.__place = (J, st, pr) => {
        const cur = pr || o || {};
        if (!cur.carry) return false;
        const i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], up = cur.upright ?? true;
        const ang = (up ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (cur.rot || 0);
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)}) translate(0,-13)`);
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
