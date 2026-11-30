  // ================================================================ H2-E037 fix F — the hatchet's cutting edge (2026-11-30, no motion level)
  // Owner (E037, Day 31 fight): "the hatchet's blade in your hand looks reversed". PROP hatchet (motion 21) drew its head with the edge on
  // +x — in the forearm frame that is the side facing the HOLDER (see PROPS.fire_axe, e32fwd: the edge that LEADS a forward / downward chop
  // is −x, the poll toward the holder +x). Same head, mirrored across the handle: the edge now leads every chop, the flat poll sits behind
  // the handle. Only E037 uses the hatchet (2026-11-30), so no motion level gates it.
  {
    PROPS.hatchet = (g, o) => {
      el("path", { d: "M-1.1,-2.6 L1.1,-2.6 L1.3,15.6 L-1.3,15.6 Z", fill: (o && o.color) || "#6b4a2f", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); // the handle
      el("path", { d: "M1.8,11.6 L1.8,17.6 L3.2,17.3 L3.2,11.9 Z", fill: "#7f878d", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); // the poll (behind the handle)
      el("path", { d: "M1.8,11.6 L-5.4,10.2 C-7.4,12.2 -7.4,17 -5.4,19 L1.8,17.6 Z", fill: "#9aa3aa", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); // the head, edge on −x
      el("path", { d: "M-5.9,11 C-7,12.8 -7,16.4 -5.9,18.2", fill: "none", stroke: "#e4e8ea", "stroke-width": 0.9, "stroke-linecap": "round" }, g); // the bright edge
    };
  }
