  // ================================================================ WEATHER PASS 2026-11-24 — rig side (stage side: src/stage/99x_weather.js)
  // Guide: pipeline/h2/guide/weather.md. NEW names only (no existing prop / pose drawing changes, no motion level): a shot without
  // `stage.weather` draws exactly as before. The wind on the figures (lean, stagger, the forearm over the face, hair / coat / scarf
  // streaming) is a stage joints hook + the motion-3 secondary motion; the rig only adds the props the wind breaks.
  //  · props: umbrella_inv (an open umbrella blown inside out: the canopy turned up into a tulip, ribs bent, one panel torn loose and
  //    flapping — `color` as the umbrella, `rot` / `scale`; the stage swaps `umbrella { open: true }` → `umbrella_inv` on a gust),
  //    paper_sheet (one loose sheet held up in a hand — a map / a note; the stage tears it away as an object).
  {
    const placeWx = (g, o, fn) => { g.__place = (J, st) => { const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {}; const tr = fn(J, cur); if (tr == null) return false; g.setAttribute("transform", tr); return true; }; };
    if (!PROPS.umbrella_inv) PROPS.umbrella_inv = (g, o) => {
      const c = (o && o.color) || "#c8237a", dk = shadeC(c, 0.7), ph = ((o && o.flap) || 0);
      pole(g, "M0,6 L0,-38", "#2b2b2b", 1.7, 0.8);
      pole(g, "M0,2 L0,6.4 C0,10.4 -4.8,10.6 -5,7", "#2e2420", 2.8, 1.5);
      // the canopy turned up: a tulip opening to the sky from the top notch, the hem ragged
      el("path", { d: "M0,-37 C-7,-44 -17,-50 -25,-66 Q-18,-62.5 -12,-66.5 Q-6,-62.8 0,-66 Q6,-62.8 12,-66.5 Q18,-62.5 25,-66 C17,-50 7,-44 0,-37 Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M0,-37 Q-13,-49 -25,-66 M0,-37 Q-6,-52 -12,-66.5 M0,-37 L0,-66 M0,-37 Q6,-52 12,-66.5 M0,-37 Q13,-49 25,-66", fill: "none", stroke: dk, "stroke-width": 0.75, "stroke-linecap": "round" }, g);
      // bent ribs poking out past the hem
      el("path", { d: "M-25,-66 L-28.5,-70.5 M25,-66 L29.5,-69 M-12,-66.5 L-13.2,-71.6 M12,-66.5 L14.4,-71", fill: "none", stroke: "#2b2b2b", "stroke-width": 1, "stroke-linecap": "round" }, g);
      // one panel torn loose, flapping off the downwind side
      const fl = el("path", { d: "M12,-66.5 Q20,-74 30,-73 Q24,-70 25,-66 Z", fill: shadeC(c, 0.85), stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round", transform: `rotate(${n2(-8 + 10 * ph)} 12 -66.5)` }, g);
      fl.__wxFlap = true;
      pole(g, "M0,-37 L0,-34", "#c9cfd4", 1.6, 0.8);
      placeWx(g, o, (J, cur) => `translate(${P(J.hand[cur.hand ?? 1])}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`);
    };
    if (!PROPS.paper_sheet) PROPS.paper_sheet = (g, o) => {
      const c = (o && o.color) || "#efe6cf";
      el("path", { d: "M-1,-2 L11,-5 L13.5,9 L1.5,12 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      if (o && o.map) el("path", { d: "M3,1 L6,3.5 L9,0.5 M4.5,7 L10.5,5.5", fill: "none", stroke: "#c8102e", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
      else el("path", { d: "M3,1.5 L10,0 M3.5,4.5 L10.5,3 M4,7.5 L9,6.4", fill: "none", stroke: "#a39b8a", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    };
    const WX = window.H2.WX || (window.H2.WX = {});
    WX.PROPS = ["umbrella_inv", "paper_sheet"];
  }
  // ---- weather pass END (rig)
