  // ================================================================ H2-E041 engine pass B (rig, motion 54, 2026-12-02): seated front / back view
  // Review E041 (sh_s5_021_1 · 43:38, sh_s5_023 · 43:54): a seated figure drawn `view: "back"` kept the SIDE-view seated legs (the
  // thighs splayed sideways — a frog), the lap belt was drawn across the back, and the low_bun back hair carried two arcs at the bun
  // that read as a mouth. On only while an m54 shot renders (window.H2.M54now, set by stage/99zo_e041B_seat.js); guide
  // pipeline/h2/guide/everyday-acting.md "Seated front / back view (motion 54)".
  //   · H2_SEAT54.conv(p) (called by joints() for a pose with view front / back and bob ≥ 10): a SEATED side pose (both legs `ik` with the
  //     foot forward on the floor: sit_chair, sit_belt_grip, sleep_seat, brace_seat …) gets depth legs — the thighs run into the depth
  //     (toward the camera in front view, away in back view, `ik3`), the shins down to the floor, knees a little apart; arms whose hand
  //     rests in the lap (an `ik` hand within 14 units of the hip, forward) put the hands in the lap in depth (`ik3`). Other arms as written.
  //   · BODY.lap_belt: hidden in back view (behind the body / seat back), drawn across the lap in front view on a converted seated pose.
  //   · HAIR.low_bun lines.back: the bun's wrap as an off-centre swirl instead of the smile / frown arcs.
  {
    const on54 = () => !!(window.H2 && window.H2.M54now && window.H2.M54now());
    const seatedLegs54 = (p) => Array.isArray(p.legs) && p.legs.length === 2 && p.legs.every((lg) => lg && Array.isArray(lg.ik) && lg.ik[0] >= 8 && Math.abs(lg.ik[1]) <= 6);
    H2_SEAT54 = {
      on: on54,
      conv(p) {
        if (!seatedLegs54(p)) return p;
        const hipY = -(L.thigh + L.shin) + (p.bob || 0);
        // the thighs into the depth, knees a little apart (they read as a seat, not short standing legs), the shins down to the floor
        const legs = [-1, 1].map((o, i) => ({ ik3: [o * 6.2, 0, 17 - i], pole: [o * 0.6, -0.7, 0.5] }));
        let arms = p.arms;
        if (p.aim == null && !p.gunHold && !p.bow && !p.sword && !p.cqb) { // each hand where the side pose puts it: same height, forward = into the depth
          const Js = joints({ ...p, view: "side", rot: undefined, seat54: 1 });
          arms = [0, 1].map((i) => {
            const o = i === 0 ? -1 : 1, h = Js.hand[i], low = h[1] >= hipY - 14;
            return { ik3: [o * (low ? 5 : 8), h[1], Math.max(3, h[0])], pole: [o * 0.7, 0.6, -0.4] };
          });
        }
        return { ...p, legs, arms, seat54: 1 };
      },
    };
    if (BODY.lap_belt && !BODY.lap_belt.__b54) {
      const d0 = BODY.lap_belt.draw;
      BODY.lap_belt = { ...BODY.lap_belt, __b54: 1, draw(o, J, a) {
        if (J && J.view === "back" && on54()) { o.s.setAttribute("d", ""); o.c.setAttribute("d", ""); o.b.setAttribute("d", ""); return; }
        return d0(o, J, J && J.seat54 && J.view === "front" && !(a && a.always) ? { ...a, always: true } : a);
      } };
    }
    if (HAIR.low_bun && HAIR.low_bun.lines && !HAIR.low_bun.__b54) {
      const L0 = HAIR.low_bun.lines, OLD = L0.back;
      const NEW = "M-8,-8.6 C-5.6,-4.4 -3.4,0 -1.6,3.8 M8,-8.6 C5.6,-4.4 3.4,0 1.6,3.8 M0,-12.4 L0,3.6 M-2.8,5.2 C-0.6,3.9 2.7,4.9 2.5,7.3 C2.3,9.1 -0.2,9.8 -1.7,8.7";
      HAIR.low_bun = { ...HAIR.low_bun, __b54: 1, lines: Object.defineProperty({ ...L0 }, "back", { get: () => (on54() ? NEW : OLD), enumerable: true }) };
    }
  }
