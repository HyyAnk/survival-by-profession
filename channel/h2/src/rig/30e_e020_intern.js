  // ================================================================ H2-E020 (intern, Corran Television Centre, 2026-10-31)
  // Hair: curly_puff (women's set v2 — Petra: dark curly hair pulled up tight and tied HIGH in one big round curly puff on the
  // crown — a pineapple puff; one seamless outline: the sleek pulled-back cap + the scalloped puff on top).
  {
    // scalloped arc along an ellipse (centre cx, cy; radii rx, ry) from angle a0 to a1 (deg, screen: 90 = down), n bumps
    const scal = (cx, cy, rx, ry, a0, a1, n, k) => { let d = ""; for (let i = 1; i <= n; i++) { const a = (a0 + (a1 - a0) * (i / n)) * D2R, p = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], ch = (Math.abs(a1 - a0) * D2R / n) * (rx + ry) / 2; d += ` A${n2(ch * (k || 0.6))},${n2(ch * (k || 0.6))} 0 0,1 ${P(p)}`; } return d; };
    const ept = (cx, cy, rx, ry, a) => [cx + rx * Math.cos(a * D2R), cy + ry * Math.sin(a * D2R)];
    const curl = (pts) => pts.map(([x, y]) => `M${n2(x)},${n2(y)} c0.9,-1.3 2.3,-1.1 2.7,0.2`).join(" ");
    // side: the puff sits a little behind the crown (centre −1.4, −17.4); front / back: centred over the head
    const sC = [-1.4, -17.4, 8, 7.4], fC = [0, -17.8, 8.6, 7.6];
    const s0 = ept(sC[0], sC[1], sC[2], sC[3], 128), s1 = ept(sC[0], sC[1], sC[2], sC[3], 412);
    const f0 = ept(fC[0], fC[1], fC[2], fC[3], 132), f1 = ept(fC[0], fC[1], fC[2], fC[3], 408);
    HAIR.curly_puff = {
      side: "M-9.8,2 C-11.4,-4.6 -9.4,-9.4 " + P(s0) + scal(sC[0], sC[1], sC[2], sC[3], 128, 412, 15) +
        ` C7.6,-10.6 10.8,-7.8 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.4 -4.4,-2.6 C-5,-0.6 -6.4,1.6 -8.2,5.6 A10,10 0 0,1 -9.8,2 Z`,
      front: "M-9.4,3.4 C-11.8,-4 -9.4,-9 " + P(f0) + scal(fC[0], fC[1], fC[2], fC[3], 132, 408, 16) +
        " C9.4,-9 11.8,-4 9.4,3.4 C8.4,-2.4 6,-6.6 0,-7.2 C-6,-6.6 -8.4,-2.4 -9.4,3.4 Z",
      back: "M-10,0 C-11,-5.6 -9.4,-9.6 " + P(f0) + scal(fC[0], fC[1], fC[2], fC[3], 132, 408, 16) +
        " C9.4,-9.6 11,-5.6 10,0 A10,10 0 0,1 -10,0 Z",
      lines: {
        // curls in the puff, the tie at its base, two strands of the cap combed up into it
        side: curl([[-6.4, -19.4], [-2.2, -22.4], [1.8, -19.4], [-4.6, -15.4], [0.4, -15]]) + ` M${P(add(s0, [0.8, -0.6]))} Q-1.2,-9.2 ${P(add(s1, [-0.8, -0.6]))} M6.6,-6.6 C4,-8.6 2,-9.6 0.6,-10.2 M-8,-3.4 C-7.8,-6.6 -6.8,-8.8 -5,-10.2`,
        front: curl([[-6, -20.4], [-1.4, -23.4], [3, -20.6], [-4, -16], [1.2, -16.4]]) + ` M${P(add(f0, [0.8, -0.6]))} Q0,-9.6 ${P(add(f1, [-0.8, -0.6]))} M-6.6,-5.4 C-5,-8 -3.6,-9.4 -2.2,-10.4 M6.6,-5.4 C5,-8 3.6,-9.4 2.2,-10.4`,
        back: curl([[-6, -20.4], [-1.4, -23.4], [3, -20.6], [-4, -16], [1.2, -16.4]]) + ` M${P(add(f0, [0.8, -0.6]))} Q0,-9.6 ${P(add(f1, [-0.8, -0.6]))} M0,4 L0,-9.6 M-6.6,2 C-6.6,-3 -5,-7.4 -3,-10 M6.6,2 C6.6,-3 5,-7.4 3,-10`,
      },
    };
  }
  // Body: tool_roll (Petra's bright orange canvas tool roll, rolled and strapped: `at: "back"` (default) = across the back on a
  // dark strap running diagonally over the chest, `at: "hip"` = hanging level at the back hip from a strap over the far
  // shoulder; `color`, `strap`), mittens (socks pulled over both hands — a soft mitt with a cuff up the wrist, one solid colour,
  // `color`). Headwear: scarf_ears (a scarf wrapped over the head and both ears, knotted under the chin; `color`).
  // Props: tool_roll (rolled, hanging level below the hand by its strap; `open: true` = unrolled flat on the floor with a
  // spanner, two screwdrivers and pliers in its slots — a free `prop`, origin = the floor; `open: "top"` = the same seen from
  // above, for a close-up), cable_reel (a drum of fat black power cable on a steel A-frame, carried by its top handle;
  // `shoulder: true` = on the near shoulder, the hand on the near flange — pose carry_shoulder; `floor: true` = origin at the
  // feet for a free prop; pair it with a stage `rope { style: "hose", w: 3 }` from the drum to a hand / point for the cable
  // paying out), granules_tub (a white plastic tub of cleaning granules on a wire handle, a blue scoop standing in it;
  // `scoop: false`), bin_bag (a black bin bag hanging by its knotted neck; `open: true` = held open by the gathered mouth,
  // dark inside; `fill` 0.2..1 = how full — may change from step to step), bread_loaf (a round crusty cob with three score
  // marks; `steam: true` = warm, wisps rising), peach_tin (a tin with a peach-orange label; `tin` now takes `color` for its
  // label), chair (a plastic canteen chair, `color`; held by the top of its back and swung like a club — swing_wind →
  // swing_through; a free `prop` with `stand: true` = standing on the floor, origin = the floor under its middle),
  // champagne_bucket (a silver ice bucket with ring handles, ice and a green bottle neck; `bottle: false`; origin = the rim's
  // middle, hangs below the hand / sits on a table with y = the table top − 13·scale), joystick (the robot-camera control: a
  // black box with a stick, a red button and a lead; origin = the box's bottom — held flat in the palm or a free `prop` on a
  // desk). Clipboard: `color` (default the old tan). Poses: hold_chest (a flat thing — the clipboard — clutched to the chest
  // with both forearms), megaphone_up (the hand raised to the mouth: give the megaphone `rot: 180` so the cone points
  // forward), z_reach_up (the dead reaching UP: arms raised high forward, head tipped back), z_front_up (the same, face-on).
  {
    const sh = shadeOf;
    const R2 = (x, y, w, h, r) => `M${n2(x + r)},${n2(y)} L${n2(x + w - r)},${n2(y)} Q${n2(x + w)},${n2(y)} ${n2(x + w)},${n2(y + r)} L${n2(x + w)},${n2(y + h - r)} Q${n2(x + w)},${n2(y + h)} ${n2(x + w - r)},${n2(y + h)} L${n2(x + r)},${n2(y + h)} Q${n2(x)},${n2(y + h)} ${n2(x)},${n2(y + h - r)} L${n2(x)},${n2(y + r)} Q${n2(x)},${n2(y)} ${n2(x + r)},${n2(y)} Z`;
    // a rolled tool roll centred at c, axis along unit vector ax, length Lr, radius r: body + darker end + two straps round it
    const rollD = (c, ax, Lr, r) => {
      const pp = [-ax[1], ax[0]], a = add(c, mul(ax, -Lr / 2)), b = add(c, mul(ax, Lr / 2));
      const body = `M${P(add(a, mul(pp, -r)))} L${P(add(b, mul(pp, -r)))} Q${P(add(add(b, mul(ax, r * 0.7)), mul(pp, 0)))} ${P(add(b, mul(pp, r)))} L${P(add(a, mul(pp, r)))} Q${P(add(a, mul(ax, -r * 0.7)))} ${P(add(a, mul(pp, -r)))} Z`;
      const end = ell(b[0], b[1], r * 0.42, r * 0.9);
      const st = [0.28, 0.72].map((u) => { const q = add(a, mul(ax, Lr * u)); return `M${P(add(q, mul(pp, -r - 0.3)))} L${P(add(q, mul(pp, r + 0.3)))}`; }).join(" ");
      return { body, end, st, b, pp };
    };
    Object.assign(BODY, {
      tool_roll: {
        make: (F, a, g) => {
          const c = a.color || "#f07a1a", sc = a.strap || "#2b2b2b";
          return { strapK: el("path", { fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), strap: el("path", { fill: "none", stroke: sc, "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
            roll: el("path", { fill: c, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g), end: el("path", { fill: sh(c, 0.72), stroke: INK, "stroke-width": 0.7 }, g),
            spiral: el("path", { fill: "none", stroke: sh(c, 0.5), "stroke-width": 0.5, "stroke-linecap": "round" }, g), ties: el("path", { fill: "none", stroke: sc, "stroke-width": 1.1 }, g), hi: el("path", { fill: "none", stroke: sh(c, 1.35), "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.8 }, g) };
        },
        draw: (o, J, a) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back", hip = a.at === "hip";
          const A = (k, d) => add(add(J.sh, mul(perp, k)), mul(u, -d)); // k across (side: + = forward), d down the spine from the shoulder
          let c, ax, Lr = 23, r = 3.1, strap, show = true;
          if (hip) {
            // hanging level behind the hip on a strap from the far shoulder
            if (side) { c = add(add(J.hip, mul(perp, -4.6)), mul(u, 2.2)); ax = perp; Lr = 13; strap = `M${P(A(-1.4, -0.6))} L${P(add(c, mul(perp, 1.2)))}`; }
            else if (back) { c = add(J.hip, mul(u, 2.6)); ax = perp; strap = `M${P(A(4.4, -0.2))} L${P(add(c, mul(perp, 5)))}`; }
            else { c = add(add(J.hip, mul(perp, -7.4)), mul(u, 1.6)); ax = u; Lr = 13; r = 2.7; strap = `M${P(A(4.4, -0.2))} L${P(add(J.hip, mul(perp, -3)))} L${P(add(c, mul(u, 5)))}`; }
          } else {
            // across the back, diagonal; the strap from the near shoulder across the chest to the far hip
            const dg = (deg) => { const t = deg * D2R; return add(mul(perp, Math.cos(t)), mul(u, Math.sin(t))); };
            if (side) { c = A(-4.4, 9); ax = dg(64); Lr = 17; strap = `M${P(A(-1.6, -0.8))} Q${P(A(3.8, 2))} ${P(A(3.2, 13))} L${P(add(J.hip, mul(perp, -1)))}`; }
            else if (back) { c = A(0, 10); ax = dg(-38); strap = `M${P(A(-5, -0.4))} L${P(A(-6.4, 4))} M${P(A(6.6, 22))} L${P(A(5.6, 26))}`; }
            else { show = false; strap = `M${P(A(4.6, -0.2))} L${P(A(-5.6, 27))}`; c = A(6.8, -1.2); ax = dg(-38); Lr = 7; }
          }
          o.strapK.setAttribute("d", strap); o.strap.setAttribute("d", strap);
          const q = rollD(c, ax, Lr, r);
          // front view (across the back): only the two ends peek out past the shoulder / hip
          const vis = show || J.view === "front";
          o.roll.setAttribute("d", vis ? q.body : ""); o.end.setAttribute("d", vis ? q.end : ""); o.ties.setAttribute("d", vis ? q.st : "");
          o.spiral.setAttribute("d", vis ? `M${P(q.b)} m${n2(-r * 0.15)},${n2(-r * 0.2)} a${n2(r * 0.2)},${n2(r * 0.4)} 0 1,1 ${n2(r * 0.3)},${n2(r * 0.4)}` : "");
          o.hi.setAttribute("d", vis ? `M${P(add(add(c, mul(ax, -Lr * 0.4)), mul(q.pp, -r * 0.5)))} L${P(add(add(c, mul(ax, Lr * 0.35)), mul(q.pp, -r * 0.5)))}` : "");
        },
        over: true,
      },
      mittens: {
        make: (F, a, g) => ({ m: [0, 1].map(() => el("path", { fill: a.color || "#8a8f96", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g)), c: [0, 1].map(() => el("path", { fill: "none", stroke: sh(a.color || "#8a8f96", 0.72), "stroke-width": 0.8 }, g)) }),
        draw: (o, J) => {
          [0, 1].forEach((i) => {
            const h = J.hand[i], e = J.elbow[i], L = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, d = [(h[0] - e[0]) / L, (h[1] - e[1]) / L], pp = [-d[1], d[0]];
            const tip = add(h, mul(d, 2.6)), base = add(h, mul(d, -4.4));
            o.m[i].setAttribute("d", `M${P(add(base, mul(pp, -1.7)))} L${P(add(add(h, mul(d, 0.4)), mul(pp, -2.5)))} Q${P(add(tip, mul(pp, -2.6)))} ${P(tip)} Q${P(add(tip, mul(pp, 2.6)))} ${P(add(add(h, mul(d, 0.4)), mul(pp, 2.5)))} L${P(add(base, mul(pp, 1.7)))} Z`);
            const cf = add(h, mul(d, -2.6));
            o.c[i].setAttribute("d", `M${P(add(cf, mul(pp, -2)))} L${P(add(cf, mul(pp, 2)))}`);
          });
        },
        over: true,
      },
    });
    HEADWEAR.scarf_ears = {
      side: "M-11.6,5.2 C-13.4,-6 -7,-13.4 0.6,-13 C6.6,-12.8 10.8,-9.6 11.4,-5.4 C8,-7.4 4.8,-7.8 2,-7.2 C-1.6,-6.2 -3.2,-2 -2.8,3 C-2.2,7.2 1.2,9.8 4.8,10.4 C2,12.6 -3.2,12.8 -6.4,11.2 C-9.2,9.8 -11,8 -11.6,5.2 Z M3.8,9.6 L7,10.6 L8.4,14.2 L5.6,13.2 L4,15.4 L2.6,11.6 Z",
      front: "M-12.6,4 C-14,-7 -7.4,-13.8 0,-13.8 C7.4,-13.8 14,-7 12.6,4 C11.6,8.4 7.4,11.6 0,12 C-7.4,11.6 -11.6,8.4 -12.6,4 Z M-8.4,1.8 C-8.8,-3.6 -5.6,-7.4 0,-7.6 C5.6,-7.4 8.8,-3.6 8.4,1.8 C8,6.6 4.6,9.2 0,9.4 C-4.6,9.2 -8,6.6 -8.4,1.8 Z M-2,11 L2,11 L3.8,15 L0,13.6 L-3.8,15 Z",
      back: "M-12.8,5 C-14,-7 -7.4,-13.8 0,-13.8 C7.4,-13.8 14,-7 12.8,5 C9,9.8 -9,9.8 -12.8,5 Z",
      fill: "#b8473a",
    };
    // ---- props
    PROPS.tool_roll = (g, o) => {
      const c = (o && o.color) || "#f07a1a", dk = sh(c, 0.72), sc = (o && o.strap) || "#2b2b2b";
      if (o && o.open) {
        // unrolled flat: a wide canvas sheet with slots, tools lying in them. "top" = seen from above; else on the floor (squashed)
        const top = o.open === "top", ky = top ? 1 : 0.34, G = el("g", { transform: `scale(1,${ky})` }, g), W = 34, Hh = 20;
        el("path", { d: R2(-W / 2, -Hh, W, Hh, 1.4), fill: c, stroke: INK, "stroke-width": top ? 1 : 1.6, "stroke-linejoin": "round" }, G);
        el("path", { d: R2(-W / 2, -Hh * 0.55, W, Hh * 0.55, 0.8), fill: dk, stroke: INK, "stroke-width": top ? 0.6 : 1 }, G); // the slot flap
        let sl = ""; for (let k = 1; k < 6; k++) { const x = -W / 2 + (W * k) / 6; sl += `M${n2(x)},${n2(-Hh * 0.55)} L${n2(x)},0 `; }
        el("path", { d: sl, stroke: sh(c, 0.5), "stroke-width": top ? 0.5 : 0.8 }, G);
        el("path", { d: `M${W / 2 - 0.4},-12 L${W / 2 + 5},-11 M${W / 2 - 0.4},-8 L${W / 2 + 4.4},-9.4`, stroke: sc, "stroke-width": 1.1, "stroke-linecap": "round", fill: "none" }, G);
        const steel = "#b8bfc5", tool = (d, fill) => el("path", { d, fill, stroke: INK, "stroke-width": top ? 0.6 : 0.9, "stroke-linejoin": "round" }, G);
        // spanner (open jaws), two screwdrivers (red / yellow handles), pliers — standing in the slots, tops above the flap
        tool("M-14.4,-2 L-12.6,-2 L-12.6,-14 C-11,-14.6 -10.8,-17.4 -12,-18.2 L-12.4,-16 L-13.6,-16 L-14,-18.2 C-15.2,-17.4 -15,-14.6 -14.4,-14 Z", steel);
        tool("M-7.8,-1.6 L-5.8,-1.6 L-5.8,-7 L-7.8,-7 Z", "#c8322a"); tool("M-7.2,-7 L-6.4,-7 L-6.4,-16.6 L-7.2,-16.6 Z", steel);
        tool("M-1.8,-1.6 L0.2,-1.6 L0.2,-7 L-1.8,-7 Z", "#e0b13a"); tool("M-1.2,-7 L-0.4,-7 L-0.4,-14.4 L-1.2,-14.4 Z", steel);
        tool("M4.4,-1.6 L5.6,-9 L6.2,-9 L5.4,-1.6 Z M7.8,-1.6 L6.6,-9 L7.2,-9 L8.8,-1.6 Z", "#3a6fb0"); tool("M5.4,-9 L6,-15.4 L6.8,-15.4 L7.4,-9 Z", steel);
        tool("M11.2,-2 L13.4,-2 L13.4,-12.6 L11.2,-12.6 Z", "#2b2f33"); tool("M11.7,-12.6 L12.9,-12.6 L12.6,-17.6 L12,-17.6 Z", steel);
        return;
      }
      // rolled: hanging level below the fist by the strap loop
      el("path", { d: "M-1.6,0 L-3.4,5.4 M1.6,0 L3.4,5.4", stroke: INK, "stroke-width": 1.7, "stroke-linecap": "round" }, g);
      el("path", { d: "M-1.6,0 L-3.4,5.4 M1.6,0 L3.4,5.4", stroke: sc, "stroke-width": 0.8, "stroke-linecap": "round" }, g);
      const q = rollD([0, 8.4], [1, 0], 22, 3.1);
      el("path", { d: q.body, fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: q.end, fill: dk, stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: q.st, stroke: sc, "stroke-width": 1.1 }, g);
      el("path", { d: "M-8,6.6 L7,6.6", stroke: sh(c, 1.35), "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.8 }, g);
    };
    // cable reel: drum Ø ≈ 0.4 m (radius 11 units) between two flanges, an A-frame and a top carry handle. Origin = the handle.
    PROPS.cable_reel = (g, o) => {
      const G = el("g", {}, g), R = 11, cy = 15;
      el("path", { d: `M-1,${cy} L-9,${cy + 15} M1,${cy} L9,${cy + 15} M-11,${cy + 15} L-7,${cy + 15} M7,${cy + 15} L11,${cy + 15}`, stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round", fill: "none" }, G);
      el("path", { d: `M-1,${cy} L-9,${cy + 15} M1,${cy} L9,${cy + 15} M-11,${cy + 15} L-7,${cy + 15} M7,${cy + 15} L11,${cy + 15}`, stroke: "#c9ced2", "stroke-width": 1.2, "stroke-linecap": "round", fill: "none" }, G);
      el("circle", { cx: 0, cy, r: R + 1.4, fill: "#e0b13a", stroke: INK, "stroke-width": 1 }, G); // the near flange (yellow steel)
      el("circle", { cx: 0, cy, r: R - 0.6, fill: "#1e1f22", stroke: INK, "stroke-width": 0.8 }, G); // the wound cable
      let coil = ""; for (let k = 0; k < 4; k++) { const rr = R - 2.2 - k * 1.9; coil += ell(0, cy, rr, rr); }
      el("path", { d: coil, fill: "none", stroke: "#3a3d42", "stroke-width": 0.6 }, G);
      el("circle", { cx: 0, cy, r: 2.4, fill: "#8e959b", stroke: INK, "stroke-width": 0.8 }, G);
      el("path", { d: `M${-R * 0.7},${cy - R * 0.7} L0,0 L${R * 0.7},${cy - R * 0.7}`, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "round", fill: "none" }, G); // handle frame
      el("path", { d: `M${-R * 0.7},${cy - R * 0.7} L0,0 L${R * 0.7},${cy - R * 0.7}`, stroke: "#c9ced2", "stroke-width": 1, "stroke-linejoin": "round", fill: "none" }, G);
      el("path", { d: "M-2.6,-0.6 L2.6,-0.6", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, G);
      el("path", { d: `M${R - 0.6},${cy + 2} C${R + 3},${cy + 4} ${R + 4},${cy + 10} ${R + 2},${cy + 14}`, stroke: INK, "stroke-width": 2.2, fill: "none", "stroke-linecap": "round" }, G); // the free end of the cable
      el("path", { d: `M${R + 0.8},${cy + 12.6} L${R + 3.4},${cy + 15.2} L${R + 1},${cy + 16.4} Z`, fill: "#e0b13a", stroke: INK, "stroke-width": 0.7 }, G); // its plug
      if (o && o.floor) G.setAttribute("transform", `translate(0,${-(cy + 15)})`);
      if (o && o.shoulder) {
        g.__place = (J) => {
          const u = J.up, perp = [-u[1], u[0]], c = add(add(J.sh, mul(u, 9)), mul(perp, -6));
          G.setAttribute("transform", `translate(${P(c)}) rotate(${n2(Math.atan2(u[0], -u[1]) / D2R)}) translate(0,${-cy}) scale(0.9)`);
          return true;
        };
      }
    };
    PROPS.granules_tub = (g, o) => {
      el("path", { d: "M-5.6,4.6 C-5.6,-1 5.6,-1 5.6,4.6", fill: "none", stroke: INK, "stroke-width": 0.9 }, g);
      if (!(o && o.scoop === false)) {
        el("path", { d: "M1.2,6 L6.8,-1.6", stroke: INK, "stroke-width": 1.9, "stroke-linecap": "round" }, g);
        el("path", { d: "M1.2,6 L6.8,-1.6", stroke: "#3f86d0", "stroke-width": 1, "stroke-linecap": "round" }, g);
      }
      el("path", { d: "M-6.2,4.6 L6.2,4.6 L5.6,15.4 C5.6,16 -5.6,16 -5.6,15.4 Z", fill: "#f4f4f0", stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-6,6.6 L6,6.6", stroke: "#cfd3d6", "stroke-width": 0.7 }, g);
      el("ellipse", { cx: 0, cy: 4.6, rx: 6.2, ry: 1.3, fill: "#e3ecf2", stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: "M-3.6,4.4 l0.6,-0.4 M-1.4,4.9 l0.5,-0.3 M1.6,4.2 l0.6,0.3 M3.4,4.8 l0.4,-0.4", stroke: "#7fb6e0", "stroke-width": 0.6, "stroke-linecap": "round" }, g); // blue granules
      el("path", { d: "M-4,8 L-3.5,14", stroke: "#ffffff", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0.9 }, g);
    };
    PROPS.bin_bag = (g, o) => {
      const body = el("path", { fill: "#1d1e21", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g), hi = el("path", { fill: "none", stroke: "#4a4d54", "stroke-width": 0.7, "stroke-linecap": "round" }, g), neck = el("path", { fill: "#1d1e21", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), mouth = el("path", { fill: "#08090a", stroke: INK, "stroke-width": 0.7 }, g);
      const shape = (f, open) => {
        const w = 6 + 5 * f, h = 16 + 14 * f, top = open ? 3 : 4.6;
        body.setAttribute("d", `M-1.6,${top} C${n2(-w * 0.6)},${n2(top + 2)} ${n2(-w)},${n2(top + h * 0.4)} ${n2(-w * 0.9)},${n2(top + h * 0.82)} C${n2(-w * 0.8)},${n2(top + h)} ${n2(w * 0.8)},${n2(top + h)} ${n2(w * 0.9)},${n2(top + h * 0.82)} C${n2(w)},${n2(top + h * 0.4)} ${n2(w * 0.6)},${n2(top + 2)} 1.6,${top} Z`);
        hi.setAttribute("d", `M${n2(-w * 0.55)},${n2(top + h * 0.3)} C${n2(-w * 0.7)},${n2(top + h * 0.5)} ${n2(-w * 0.6)},${n2(top + h * 0.7)} ${n2(-w * 0.45)},${n2(top + h * 0.8)} M${n2(w * 0.2)},${n2(top + h * 0.25)} L${n2(w * 0.1)},${n2(top + h * 0.55)}`);
        if (open) { neck.setAttribute("d", "M-4.6,0.4 L4.6,0.4 L2,3.4 L-2,3.4 Z"); mouth.setAttribute("d", ell(0, 0.4, 4.4, 1.2)); }
        else { neck.setAttribute("d", "M-1.6,4.8 L-1,0.6 L-3,-1.4 L-0.4,-0.8 L0,-2.4 L0.6,-0.8 L3,-1.2 L1,0.6 L1.6,4.8 Z"); mouth.setAttribute("d", ""); }
      };
      shape(o && o.fill != null ? o.fill : 0.7, o && o.open);
      g.__place = (J, st) => { const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {}; shape(cur.fill != null ? clamp01(cur.fill) : 0.7, cur.open); return false; };
    };
    PROPS.bread_loaf = (g, o) => {
      el("path", { d: "M-6.6,0 C-7,-6.4 -3.6,-9.6 0,-9.6 C3.6,-9.6 7,-6.4 6.6,0 C4,1 -4,1 -6.6,0 Z", fill: "#c88a3e", stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-3.4,-7.4 L-1.6,-4.4 M0,-8.6 L1.6,-5.2 M3.2,-7.2 L4.4,-4.2", stroke: "#f0d39a", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
      el("path", { d: "M-5,-2 C-3,-0.8 3,-0.8 5,-2", stroke: "#9a6328", "stroke-width": 0.6, fill: "none" }, g);
      if (o && o.steam) {
        const W = [0, 1, 2].map((k) => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0 }, g));
        g.__tick = g.__tickFree = (t) => W.forEach((p, k) => {
          const u = ((t || 0) * 0.55 + k / 3) % 1, x = -3 + k * 3, y = -10.4 - u * 9, sw = Math.sin(u * 6 + k) * 1.4;
          p.setAttribute("d", `M${n2(x)},${n2(y)} c${n2(sw)},-1.4 ${n2(-sw)},-2.6 ${n2(sw * 0.6)},-4`); p.setAttribute("opacity", n2(0.75 * Math.sin(u * Math.PI)));
        });
        g.__tick(0);
      }
    };
    const tin0 = PROPS.tin;
    PROPS.tin = (g, o) => { if (!(o && o.color)) return tin0(g, o); el("rect", { x: -2.2, y: -2.6, width: 4.4, height: 5.4, rx: 0.6, fill: "#b9bec2", stroke: INK, "stroke-width": 0.7 }, g); el("rect", { x: -2.2, y: -1.2, width: 4.4, height: 2.6, fill: o.color }, g); };
    PROPS.peach_tin = (g) => {
      el("rect", { x: -2.6, y: -3.2, width: 5.2, height: 6.4, rx: 0.6, fill: "#c4c9cd", stroke: INK, "stroke-width": 0.75 }, g);
      el("rect", { x: -2.6, y: -1.9, width: 5.2, height: 3.8, fill: "#f2a65a" }, g);
      el("circle", { cx: 0.2, cy: 0, r: 1.2, fill: "#e8743a", stroke: "#a8501f", "stroke-width": 0.3 }, g); // a plain peach picture, no letters
      el("path", { d: "M-2.6,-1.9 L2.6,-1.9 M-2.6,1.9 L2.6,1.9", stroke: INK, "stroke-width": 0.4 }, g);
    };
    // plastic canteen chair (seat 0.45 m = 26 units, back 0.85 m): drawn standing (origin = the floor under its middle, seat front to
    // +x); held = the same drawing hung from the top of its back (the chair hangs / swings along the forearm, legs outward)
    const chairDraw = (G, c) => {
      const leg = "#9aa1a7";
      const legs = "M-11,-25 L-12.6,0 M11.4,-25 L12.4,0 M-8.6,-25 L-9.4,0 M8.8,-25 L9.6,0";
      el("path", { d: legs, stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round", fill: "none" }, G);
      el("path", { d: legs, stroke: leg, "stroke-width": 1.1, "stroke-linecap": "round", fill: "none" }, G);
      el("path", { d: "M-12.4,-24.6 L12.6,-24.6 C13.6,-24.6 13.8,-26.6 12.6,-27 L-10.4,-27.6 L-13.2,-46.4 C-13.4,-47.8 -15.8,-48 -16,-46.4 L-14.2,-27.2 C-14,-25.6 -13.6,-24.6 -12.4,-24.6 Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, G);
      el("path", { d: "M-15.4,-40 L-12.6,-40.4 M-15,-36.6 L-12.2,-37", stroke: sh(c, 0.7), "stroke-width": 0.8 }, G); // the grip slot in the back
      el("path", { d: "M-10,-26 L11,-26", stroke: sh(c, 1.35), "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.8 }, G);
    };
    PROPS.chair = (g, o) => {
      const c = (o && o.color) || "#2f7fc0", G = el("g", {}, g);
      chairDraw(G, c);
      if (!(o && o.stand)) G.setAttribute("transform", "translate(14.6,47.2)"); // the back's top rail in the fist
    };
    PROPS.champagne_bucket = (g, o) => {
      if (!(o && o.bottle === false)) {
        el("path", { d: "M1.6,-1 L3.8,-9 C4.2,-10.2 5.8,-10 5.6,-8.6 L4,0", fill: "#2f5a35", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
        el("path", { d: "M3.6,-9.4 L5.8,-9 L5.9,-10.6 L3.9,-11 Z", fill: "#d4a52a", stroke: INK, "stroke-width": 0.6 }, g); // gold foil
      }
      el("path", { d: "M-7,0.6 L7,0.6 L5.6,12.4 C5.4,13.4 -5.4,13.4 -5.6,12.4 Z", fill: "#cfd5da", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("ellipse", { cx: 0, cy: 0.6, rx: 7, ry: 1.4, fill: "#e8eef2", stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: "M-4.6,0.3 l1.4,-1.2 l1.4,0.9 Z M-1,0.8 l1.2,-1 l1,1 Z M2.6,0.2 l1.4,-0.8 l0.6,1.2 Z", fill: "#eaf6fb", stroke: "#8fb3c4", "stroke-width": 0.4 }, g); // ice
      el("path", { d: "M-4.6,3 L-3.8,11.4", stroke: "#ffffff", "stroke-width": 1, "stroke-linecap": "round", opacity: 0.9 }, g);
      el("path", { d: "M-7.6,3.6 a1.6,1.6 0 1,0 0.01,0 M7.6,3.6 a1.6,1.6 0 1,1 -0.01,0", fill: "none", stroke: INK, "stroke-width": 0.8 }, g); // ring handles
      el("path", { d: "M-6.8,2.6 L6.8,2.6", stroke: "#8e959b", "stroke-width": 0.6 }, g);
    };
    PROPS.joystick = (g) => {
      el("path", { d: "M-7,0 L7,0 L6,-4.4 L-6,-4.4 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1,-4.4 L-0.6,-10 M-0.6,-10 L-0.6,-10", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
      el("circle", { cx: -0.6, cy: -11, r: 1.8, fill: "#1d1e21", stroke: INK, "stroke-width": 0.7 }, g);
      el("circle", { cx: 4, cy: -5, r: 1.1, fill: "#d93a2c", stroke: INK, "stroke-width": 0.5 }, g);
      el("path", { d: "M-4.4,-4.6 L-2.6,-4.6", stroke: "#8fd18f", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
      el("path", { d: "M-7,-1.4 C-10,-1 -11,1.6 -13,2.4", stroke: INK, "stroke-width": 0.9, fill: "none", "stroke-linecap": "round" }, g);
    };
    const clip0 = PROPS.clipboard;
    PROPS.clipboard = (g, o) => {
      clip0(g, o);
      if (o && o.color) { const b = g.firstChild; if (b && b.setAttribute) b.setAttribute("fill", o.color); }
    };
    // sofa (the Sponsors' Box): a plain dark leather three-seater seen side-on / three-quarter (≈ 2 m long, 0.85 m tall: 114 × 49
    // units), origin = the floor under its middle, seat front to +x side… the long side faces us. A free `prop` (scale = the
    // figures' s there; `go` slides it — shoved by an actor in pose push; `rot` a little = one end jammed against a door), `color`.
    PROPS.sofa = (g, o) => {
      const c = (o && o.color) || "#3a2a24", dk = sh(c, 0.68), lt = sh(c, 1.5);
      el("path", { d: "M-50,0 L-50,-4 M50,0 L50,-4 M-44,0 L-44,-4 M44,0 L44,-4", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round" }, g); // short legs
      el("path", { d: "M-54,-4 L54,-4 L55,-22 L-55,-22 Z", fill: dk, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, g); // base
      el("path", { d: "M-52,-26 C-52,-46 -48,-49 -40,-49 L40,-49 C48,-49 52,-46 52,-26 Z", fill: c, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, g); // back
      for (const x of [-45, -15, 15]) el("path", { d: `M${x + 1},-21 L${x + 29},-21 C${x + 31},-21 ${x + 31},-29 ${x + 29},-29 L${x + 1},-29 C${x - 1},-29 ${x - 1},-21 ${x + 1},-21 Z`, fill: c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g); // seat cushions
      for (const sx of [-1, 1]) el("path", { d: `M${sx * 46},-4 L${sx * 46},-32 C${sx * 46},-37 ${sx * 57},-37 ${sx * 57},-32 L${sx * 57},-4 Z`, fill: c, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, g); // arms
      el("path", { d: "M-44,-44 C-20,-46.4 20,-46.4 44,-44 M-56,-31 C-55,-33 -53,-34 -50,-34", fill: "none", stroke: lt, "stroke-width": 1, "stroke-linecap": "round", opacity: 0.7 }, g);
      el("path", { d: "M-17,-48 L-17,-30 M17,-48 L17,-30", stroke: dk, "stroke-width": 0.9 }, g); // the back's panel seams
    };
    ["tool_roll", "cable_reel", "granules_tub", "bin_bag", "bread_loaf", "peach_tin", "champagne_bucket", "joystick"].forEach((k) => PROP_UPRIGHT.add(k));
    // ---- poses
    Object.assign(POSE, {
      // a flat thing clutched to the chest: hand 1 under its foot at the belly, the other forearm across it
      hold_chest: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [8.4, -64], elbow: "down" }, { ik: [6.4, -56.6], elbow: "down" }] }),
      // a megaphone (rot 180) / a mic / a cupped hand at the mouth
      megaphone_up: () => ({ lean: -2, ht: -3, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 8, e: 10 }, { ik: [10.6, -82.6], elbow: "down" }] }),
      // the dead reaching UP (packed on the seating bank, at a high window): arms raised high forward, head tipped back
      z_reach_up: () => ({ lean: 4, ht: -30, legs: [{ a: 8, k: 4 }, { a: -6, k: 2 }], arms: [{ a: 150, e: -14 }, { a: 136, e: -18 }] }),
      z_front_up: () => ({ view: "front", ht: -20, legs: [{ a: 7, k: 0 }, { a: 6, k: 2 }], arms: [{ a: 152, e: -10 }, { a: 160, e: -14 }] }),
    });
  }

  let H2_E024 = null;