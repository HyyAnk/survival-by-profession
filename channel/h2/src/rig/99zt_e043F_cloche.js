  // ================================================================ H2-E043 ENGINE PASS F · covered food tray (2026-12-04, no motion level: opt-in option)
  // guide/cast-items.md "H2-E043 pass F — covered food tray". A food_tray without `cover` draws exactly as before (the original drawing).
  //   PROP food_tray { cover?: true, lift?: t, color? ("#c9ced2" steel) } — a domed steel cloche over the plate (a knob on top, a rim, a
  //     highlight). lift: t = at shot time t the cloche tips up off the tray on its far rim (0.45 s) and stays open, the food shows.
  {
    const nF = (v) => (Math.round(v * 100) / 100).toString();
    const tray0 = PROPS.food_tray;
    if (!tray0) throw new Error("H2 rig: E043F needs PROPS.food_tray");
    PROPS.food_tray = (g, o) => {
      if (!o || !o.cover) return tray0(g, o);
      const food = el("g", {}, g); tray0(food, o);
      const col = o.color || "#c9ced2";
      const pivot = el("g", {}, g), dome = el("g", {}, pivot);
      el("path", { d: "M-11,-1 C-11,-8.6 -6,-10.4 0,-10.4 C6,-10.4 11,-8.6 11,-1 Z", fill: col, stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, dome);
      el("path", { d: "M-7.6,-3 C-7.8,-6.4 -5.4,-8.6 -2.2,-9.1", fill: "none", stroke: "#f1f3f4", "stroke-width": 1, "stroke-linecap": "round" }, dome);
      el("path", { d: "M-11.6,-1 L11.6,-1 L11.6,0.3 L-11.6,0.3 Z", fill: "#a9b0b5", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, dome);
      el("path", { d: "M-1.6,-10.3 C-1.6,-12.6 1.6,-12.6 1.6,-10.3 Z", fill: "#a9b0b5", stroke: INK, "stroke-width": 0.65, "stroke-linejoin": "round" }, dome);
      const L = typeof o.lift === "number" ? o.lift : null;
      const set = (u) => { // u 0 = on the tray, 1 = tipped open on the far (+x) rim
        food.setAttribute("opacity", u > 0.05 ? 1 : 0);
        pivot.setAttribute("transform", u <= 0 ? "" : `translate(11.6,0.3) rotate(${nF(78 * u)}) translate(-11.6,-0.3) translate(0,${nF(-2.2 * Math.sin(Math.PI * u))})`);
      };
      set(0);
      if (L != null) g.__tick = (t) => { const k = Math.max(0, Math.min(1, (t - L) / 0.45)); set(k * k * (3 - 2 * k)); };
    };
  }
