  // ================================================================ H2-E037 ENGINE PASS A — store props (2026-11-29, no motion level) — guide/cast-items.md "H2-E037 items"
  // Additive: new prop names + two new fight-matrix WEAPON entries; a shot that names none of them draws as before.
  //  PROP buster_bar { color? (#7d8389 steel), grip? (#1d1e20), lying? } — THE PALLET BUSTER: a long steel bar (≈ 1.5 m) with a black rubber grip
  //     at the fist end and a forked iron head at 44 past the fist — a crossbar with two hooked claws (the claws on −x: the side that leads
  //     a chop). WEAPON buster_bar = sledge, 46: two-hand chops / downward smashes like the splitting axe (named …_bar so every weapon list
  //     knows it as a hand weapon).
  //  PROP conduit_staff { color? (#a9b0b6 galvanised), lying? } — a length of steel conduit used as a staff (Boyd's drills): a thin pale tube,
  //     32 behind the fist, 68 ahead, a cut ring at each end. WEAPON conduit_staff = staff, 68.
  //  PROP car_jack { color? (#c8322a), open? (0..1: how far the scissor is wound up) } — a scissor car jack carried by its base (a tool, not
  //     a weapon: no WEAPON entry).
  {
    if (PROPS.buster_bar || PROPS.conduit_staff || PROPS.car_jack) throw new Error("H2 rig: E037 pass A prop name taken");
    const ln = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const ink = (g, d, fill, w) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    const flat = (g, o, dx) => (o && o.lying ? el("g", { transform: `translate(${dx},-1.6) scale(1,0.5) rotate(-90)` }, g) : g);
    PROPS.buster_bar = (g, o) => {
      o = o || {}; const G = flat(g, o, -22), st = o.color || "#7d8389";
      ln(G, "M0,-8 L0,43", INK, 3.4); ln(G, "M0,-8 L0,43", st, 2); ln(G, "M0.6,6 L0.6,41", "#c4c9cd", 0.45, { opacity: 0.8 }); // the bar + a highlight
      ln(G, "M0,-8 L0,5", INK, 4.2); ln(G, "M0,-8 L0,5", o.grip || "#1d1e20", 2.8); // the rubber grip
      ink(G, "M-1.4,41 L1.4,41 L1.6,45 L-1.6,45 Z", "#4f555b", 0.7); // the collar
      ink(G, "M-6.6,44.2 L4.4,44.2 L4.4,46.8 L-6.6,46.8 Z", "#3e4348", 0.8); // the crossbar
      ink(G, "M-6.6,44.4 C-10.4,43.6 -12,40.8 -11.6,37.6 L-10,38 C-10.2,40.4 -8.8,42 -6.4,42.6 Z", "#3e4348", 0.7); // the two claws, hooked back
      ink(G, "M-6.6,46.6 C-10.6,47.8 -12.4,50.6 -12,53.4 L-10.4,53.2 C-10.6,50.8 -9,49 -6.4,48.6 Z", "#3e4348", 0.7);
      ln(G, "M-11.2,38.2 L-10.6,40.2 M-11.6,53 L-11,51", "#a9b0b6", 0.5);
    };
    PROPS.conduit_staff = (g, o) => {
      o = o || {}; const G = flat(g, o, 0), col = o.color || "#a9b0b6";
      ln(G, "M0,-32 L0,68", INK, 3); ln(G, "M0,-32 L0,68", col, 1.7); ln(G, "M0.45,-29 L0.45,65", "#e6ebee", 0.4, { opacity: 0.85 });
      for (const y of [-31.4, 67.4]) ink(G, `M-1.6,${y - 0.8} L1.6,${y - 0.8} L1.6,${y + 0.8} L-1.6,${y + 0.8} Z`, "#7d858c", 0.5);
    };
    PROPS.car_jack = (g, o) => {
      o = o || {}; const col = o.color || "#c8322a", op = Math.max(0, Math.min(1, o.open ?? 0.2)), h = 4 + op * 7, w = 9 - op * 3;
      ink(g, "M-10,6 L10,6 L8,3.6 L-8,3.6 Z", "#3a3e42", 0.7); // the base plate (in the fist)
      ink(g, `M-${w},${3.6 - h / 2} L0,3.6 L${w},${3.6 - h / 2} L0,${3.6 - h} Z`, "none", 1.6); ln(g, `M-${w},${3.6 - h / 2} L0,3.6 L${w},${3.6 - h / 2} L0,${3.6 - h} Z`, col, 0.9);
      ink(g, `M-3,${3.6 - h - 1.2} L3,${3.6 - h - 1.2} L3,${3.6 - h} L-3,${3.6 - h} Z`, "#3a3e42", 0.6); // the saddle
      ln(g, `M${-w - 4},${3.6 - h / 2} L${w + 1},${3.6 - h / 2}`, "#5a6168", 0.8); // the screw
    };
    PROP_UPRIGHT.add("car_jack");
    const M = H2_MATRIX;
    if (M && M.WEAPON) {
      const add = (k, v) => { if (!Object.getOwnPropertyDescriptor(M.WEAPON, k)) M.WEAPON[k] = v; };
      add("buster_bar", { fam: "sledge", len: 46 });
      add("conduit_staff", { fam: "staff", len: 68 });
    }
  }
