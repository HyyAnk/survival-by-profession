  // ================================================================ H2-E045 ENGINE PASS F · rig (2026-12-06, no new motion level: the fixes are ON only on a
  // figure the stage marks `F.m55` — an actor / crowd member of a shot at motion ≥ 55 (stage hook `e045f_m55`); every older shot draws as before)
  // Guide: cast-items.md "H2-E045 pass F — packs on the lying, leather holster".
  //   1. BACKPACK ON A LYING BODY (look3 39:55 / 42:44 / 45:51: a grey / purple box floating beside the dead): a body that tilts past ~40° with
  //      its back toward the ground slides the pack under itself (thinner and closer as it tilts; gone flat on the back); lying face down the
  //      pack rides flush on the back. At m55 the pack is soft-cornered (a bag, not a sharp code box) standing too.
  //   2. LEATHER HOLSTER (look3 48:25: the black hip holster on the black cassock read as a pocket — look rule): a loadout `pistol` slot with no
  //      `color` of its own draws its pouch in tan leather (#7a5434) with a darker belt loop, so the grip + pouch read as a holster on any garment.
  //   3. POSE ride_hip45 (the child on the hip at m55, see below).
  {
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const bp0 = BODY.backpack;
    if (bp0 && !bp0._e45f) {
      BODY.backpack = {
        ...bp0, _e45f: true,
        draw: (o, J, a, st, F) => {
          const u = J.up;
          if (!F || !F.m55 || J.view === "front") return bp0.draw(o, J, a, st, F);
          const perp = [-u[1], u[0]], side = J.view === "side", back = mul(perp, -1);
          const c = add(lerpP(J.sh, J.hip, 0.36), mul(u, -((st && st.sec && st.sec.bob) || 0))), tilt = clamp((0.77 - Math.abs(u[1])) / 0.37, 0, 1); // 0 = upright-ish … 1 = flat
          // a soft-cornered pack (rounded, a bag — never a sharp code box); same place and size as the old box
          const quad = (cc, hw, hh) => { const r = Math.min(2.4, hw * 0.45, hh * 0.45), Q = (x, y) => add(add(cc, mul(perp, x)), mul(u, y)); return `M${P(Q(-hw + r, hh))} L${P(Q(hw - r, hh))} Q${P(Q(hw, hh))} ${P(Q(hw, hh - r))} L${P(Q(hw, -hh + r))} Q${P(Q(hw, -hh))} ${P(Q(hw - r, -hh))} L${P(Q(-hw + r, -hh))} Q${P(Q(-hw, -hh))} ${P(Q(-hw, -hh + r))} L${P(Q(-hw, hh - r))} Q${P(Q(-hw, hh))} ${P(Q(-hw + r, hh))} Z`; };
          if (tilt <= 0) { o.st.setAttribute("d", ""); o.box.setAttribute("d", side ? quad(add(c, mul(perp, -9.4)), 4.6, 7.4) : quad(c, 7, 7.6)); return; }
          o.st.setAttribute("d", "");
          if (!side) { o.box.setAttribute("d", tilt > 0.5 ? "" : quad(c, 7 * (1 - tilt), 7.6)); return; } // back / 3-4 view lying: the pack is under the body
          if (back[1] > 0.2) { // the back faces the ground: the pack goes under the body
            const k = 1 - tilt; if (k < 0.08) { o.box.setAttribute("d", ""); return; }
            o.box.setAttribute("d", quad(add(c, mul(perp, -(4.8 + 4.6 * k))), 4.6 * k, 7.4)); return;
          }
          o.box.setAttribute("d", quad(add(c, mul(perp, -(9.4 - 3.2 * tilt))), 4.6 - 1.2 * tilt, 7.4)); // face down: flush on the back
        },
      };
    }
    // 3. CHILD ON THE HIP (look3 29:56, Bea on Imogen: the near shin folded back under a forward thigh read as a pink zig-zag): pose
    //    `ride_hip45` — astride her hip seen side-on, the front leg's thigh forward-down round her belly, the back leg's thigh back round her
    //    back, both shins hanging down (a clean "A" round her waist). The stage's hip carry uses it at motion ≥ 55 (`ride_hip` below).
    if (!POSE.ride_hip45) POSE.ride_hip45 = () => ({ lean: -2, ht: -6, legs: [{ a: 52, k: 66 }, { a: -38, k: -50 }], arms: [{ a: 6, e: 64 }, { a: 150, e: 40 }] });
    const lo0 = BODY.loadout;
    if (lo0 && !lo0._e45f) {
      BODY.loadout = {
        ...lo0, _e45f: true,
        draw: (o, J, a, st, F) => {
          const r = lo0.draw(o, J, a, st, F);
          if (F && F.m55 && o.E) for (const E of o.E) {
            const p = E.p; if (!p || !p.pouch || E.s.color || p._e45f === p.pouch) continue;
            p.pouch.setAttribute("fill", "#7a5434"); if (p.clip) { p.clip.setAttribute("stroke", "#3e2a19"); p.clip.setAttribute("stroke-width", 1); }
            p._e45f = p.pouch;
          }
          return r;
        },
      };
    }
  }
