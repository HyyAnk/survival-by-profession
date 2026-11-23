
  // ================================================================ KIT PROPS (debt pass 3, 2026-11-23 — backlog "missing props", E018 v05)
  //  · PROP bowling_ball { color? (#1f2a44) } — a heavy ball held in one hand under the fingers (≈ 22 cm): three finger holes, a glossy
  //    highlight; screen-up (held, thrown with the throw poses, or a free prop on the floor).
  //  · PROP fire_bell { color? (#c8102e), brass? (#d4a93a) } — the round fire-alarm bell: a red domed gong on a wall plate, the striker
  //    under it; screen-up (a free prop on a wall: `{ type: "prop", prop: "fire_bell", x, y, scale }`; `ring: [[t0, t1]]` shakes it).
  {
    const ink = (g, d, fill, w) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    if (PROPS.bowling_ball || PROPS.fire_bell) throw new Error("H2 rig: kit prop name taken");
    PROPS.bowling_ball = (g, o) => {
      const c = (o && o.color) || "#1f2a44";
      el("circle", { cx: 0, cy: 6.2, r: 6.2, fill: c, stroke: INK, "stroke-width": 1 }, g);
      el("path", { d: "M-3.6,2.6 C-2.2,0.9 -0.2,0.4 1.6,0.9", fill: "none", stroke: "#ffffff", "stroke-width": 0.8, "stroke-linecap": "round", opacity: 0.55 }, g);
      for (const [x, y] of [[-1.6, 3.6], [1.4, 3.4], [0, 6.4]]) el("circle", { cx: x, cy: y, r: 0.85, fill: "#0b0e16", stroke: "none" }, g);
    };
    PROPS.fire_bell = (g, o) => {
      const c = (o && o.color) || "#c8102e", b = (o && o.brass) || "#d4a93a";
      ink(g, "M-2.2,-1.4 L2.2,-1.4 L2.2,1.4 L-2.2,1.4 Z", "#5b6167", 0.6); // the wall plate behind the hub
      ink(g, "M-9,6.4 C-9,-3.4 9,-3.4 9,6.4 C9,7.6 -9,7.6 -9,6.4 Z", c, 1.1); // the dome
      el("path", { d: "M-6.4,1.4 C-4.8,-1.4 -1.6,-2.2 0.8,-2", fill: "none", stroke: "#ffffff", "stroke-width": 0.8, "stroke-linecap": "round", opacity: 0.45 }, g);
      el("circle", { cx: 0, cy: 0.2, r: 1.5, fill: b, stroke: INK, "stroke-width": 0.6 }, g); // the hub
      ink(g, "M0,7.2 L0,9.6", null, 0.8); el("circle", { cx: 0, cy: 10.4, r: 1.1, fill: b, stroke: INK, "stroke-width": 0.5 }, g); // the striker
    };
    ["bowling_ball", "fire_bell"].forEach((k) => PROP_UPRIGHT.add(k));
    // the trigger finger (backlog "no visible trigger finger on a long gun in aim poses", E020): the index finger along the trigger guard of
    // a carbine / marksman / shotgun (the gun frame's origin = the trigger hand); `finger: false` on the prop = none
    for (const k of ["carbine", "marksman", "shotgun"]) {
      const g0 = PROPS[k]; if (!g0) continue;
      PROPS[k] = (g, o) => { const r = g0(g, o); if (!(o && o.finger === false)) el("path", { d: "M0.4,-0.9 C1.4,-1.2 2.4,-0.9 3,-0.2", fill: "none", stroke: INK, "stroke-width": 1.15, "stroke-linecap": "round" }, g); return r; };
    }
  }
