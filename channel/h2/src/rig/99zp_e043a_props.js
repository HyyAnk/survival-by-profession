  // ================================================================ H2-E043 ENGINE PASS A · rig items (2026-12-04, no motion level: new names / keys)
  // guide/cast-items.md "H2-E043 pass A — sailor kit". Shots / cast without these names draw exactly as before.
  //   BODY binoculars_strap { color? ("#1d1f22"), strap? ("#2a2b2e") } — binoculars hanging on the chest from a neck strap (Iris, every shot):
  //     side view one barrel in profile (eyepiece up, objective down), front view the two barrels; hidden while a hand holds `binoculars`.
  //   PROP marlinspike { color? ("#b9c0c6" polished steel), lanyard? ("#c8b07a" | false), reverse?, lying? } — a sailor's steel marlinspike: a smooth
  //     cone from a rounded butt (lanyard eye) to a point; a melee weapon of the `spike` family (fight matrix WEAPON.marlinspike = { fam: "spike",
  //     len: 14 }, the podger's reach and blows: spike_thrust / spike_hook / spike_up …).
  //   PROP paint_stick { color? ("#f4f3ee") } — a solid paint marker held like a pen (the writing tool `paint_stick` draws it at the tip and lays a
  //     thick white stroke: white crosses on doors).
  //   FACEWEAR hood_shadow `face: "hidden"` — the shadow fills the whole face opening (no eyes, no mouth, no skin colour showing).
  //   PROP walking_stick `color` — the stick in that colour (steel "#9aa3ab"), a dark rubber ferrule; without `color` drawn as before.
  {
    const nA = (v) => (Math.round(v * 100) / 100).toString();
    // ---- binoculars on a chest strap
    if (BODY.binoculars_strap) throw new Error("H2 rig: E043A body name taken: binoculars_strap");
    BODY.binoculars_strap = {
      over: true,
      make: (F, a, g) => ({
        s: el("path", { fill: "none", stroke: a.strap || "#2a2b2e", "stroke-width": 0.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        b: el("path", { fill: a.color || "#1d1f22", stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g),
        hi: el("path", { fill: "none", stroke: "#6b7178", "stroke-width": 0.4, "stroke-linecap": "round" }, g),
      }),
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "binoculars") || (F.prop2 && F.prop2.type === "binoculars"));
        const n = J.neck, side = J.view === "side", back = J.view === "back";
        if (held || back) { o.b.setAttribute("opacity", 0); o.hi.setAttribute("opacity", 0); o.s.setAttribute("d", back && !held ? `M${P(add(n, [-3.8, 0.4]))} Q${P(add(n, [0, -1.4]))} ${P(add(n, [3.8, 0.4]))}` : ""); return; }
        o.b.setAttribute("opacity", 1); o.hi.setAttribute("opacity", 1);
        const c = add(J.sh, [side ? 2.6 : 0, 10.5]);
        o.s.setAttribute("d", `M${P(add(n, [side ? -2.4 : -3.6, 0.6]))} L${P(add(c, [side ? -1.6 : -2.6, -2.6]))} M${P(add(n, [side ? 3 : 3.6, 0.6]))} L${P(add(c, [side ? 1.8 : 2.6, -2.6]))}`);
        const x = c[0], y = c[1];
        if (side) { // one barrel in profile: the eyepiece (narrow, up) and the objective (wider, down), the hinge bar
          o.b.setAttribute("d", `M${nA(x - 1)},${nA(y - 3.4)} L${nA(x + 1)},${nA(y - 3.4)} L${nA(x + 1.3)},${nA(y - 1.6)} L${nA(x + 1.9)},${nA(y - 1.2)} L${nA(x + 2)},${nA(y + 3.6)} L${nA(x - 2)},${nA(y + 3.6)} L${nA(x - 1.9)},${nA(y - 1.2)} L${nA(x - 1.3)},${nA(y - 1.6)} Z`);
          o.hi.setAttribute("d", `M${nA(x + 1.2)},${nA(y - 0.6)} L${nA(x + 1.3)},${nA(y + 2.8)}`);
        } else { // the two barrels side by side + the bridge
          const B = (cx) => `M${nA(cx - 1.6)},${nA(y - 3.2)} L${nA(cx + 1.6)},${nA(y - 3.2)} L${nA(cx + 1.9)},${nA(y + 3.6)} L${nA(cx - 1.9)},${nA(y + 3.6)} Z`;
          o.b.setAttribute("d", `${B(x - 2.2)} ${B(x + 2.2)} M${nA(x - 0.6)},${nA(y - 1.4)} L${nA(x + 0.6)},${nA(y - 1.4)} L${nA(x + 0.6)},${nA(y + 0.6)} L${nA(x - 0.6)},${nA(y + 0.6)} Z`);
          o.hi.setAttribute("d", `M${nA(x - 3.2)},${nA(y - 2.4)} L${nA(x - 3.3)},${nA(y + 2.6)} M${nA(x + 1.2)},${nA(y - 2.4)} L${nA(x + 1.1)},${nA(y + 2.6)}`);
        }
      },
    };

    // ---- the marlinspike (spike family) — hand-tool frame like the podger: +y = on along the forearm, the point at y = MS_TIP
    const MS_TIP = 14;
    const msShape = (g, o) => {
      const c = (o && o.color) || "#b9c0c6", T = MS_TIP;
      const body = `M-1.7,-5.2 C-1.9,-6.9 -1,-7.8 0,-7.8 C1,-7.8 1.9,-6.9 1.7,-5.2 L1.55,1.5 C1.3,6 0.7,10.5 0.12,${nA(T - 0.3)} L0,${T} L-0.12,${nA(T - 0.3)} C-0.7,10.5 -1.3,6 -1.55,1.5 Z`;
      el("path", { d: body, fill: INK, stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }, g);
      el("path", { d: body, fill: c }, g);
      el("circle", { cx: 0, cy: -6.1, r: 0.75, fill: "#2a2d31" }, g); // the lanyard eye
      if (!o || o.lanyard !== false) el("path", { d: "M0,-6.1 C-2.2,-7.6 -3.6,-5.4 -3.2,-2.4 C-3,-0.6 -2.2,0.6 -1.4,1.2", fill: "none", stroke: (o && o.lanyard) || "#c8b07a", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
      el("path", { d: "M0.65,-4.6 L0.6,1.2 C0.5,5 0.32,8.4 0.14,11", fill: "none", stroke: "#f1f4f6", "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.9 }, g);
    };
    if (PROPS.marlinspike) throw new Error("H2 rig: E043A prop name taken: marlinspike");
    PROPS.marlinspike = (g, o) => {
      if (o && o.lying) { el("ellipse", { cx: 0.4, cy: -0.4, rx: 13, ry: 1.4, fill: "#000", opacity: 0.18 }, g); msShape(el("g", { transform: "translate(-3,-1.9) rotate(-90)" }, g), o); return; }
      msShape(g, o);
      g.__place = (J, st, pr) => { // in a CQB pose (J.cqb.blade) it lies at that pose's blade angle, as the podger
        const cur = pr || o || {}, i = cur.hand ?? 1, C = J.cqb, d0 = cur.reverse ? 96 : 0;
        const w = C && C.bw && C.blade && C.blade[i] != null ? C.bw[i] : 0;
        if (!w && !d0) return false;
        const rel = lerp(d0, w ? C.blade[i] : d0, w), h = J.hand[i], e = J.elbow[i];
        g.setAttribute("transform", `translate(${P(h)}) rotate(${nA(Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + rel + (cur.rot || 0))}) scale(${nA(cur.scale || 1)})`);
        return true;
      };
    };
    if (H2_MATRIX && H2_MATRIX.WEAPON && !H2_MATRIX.WEAPON.marlinspike) H2_MATRIX.WEAPON.marlinspike = { fam: "spike", len: MS_TIP };

    // ---- the paint stick (held like a pen; the writing tool draws its own at the tip)
    if (PROPS.paint_stick) throw new Error("H2 rig: E043A prop name taken: paint_stick");
    PROPS.paint_stick = (g, o) => {
      const c = (o && o.color) || "#f4f3ee";
      el("path", { d: "M-1.05,-3 L1.05,-3 L1.05,5.4 L-1.05,5.4 Z", fill: "#7d8388", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.05,5.4 L1.05,5.4 L1.05,7.6 C0.6,8.4 -0.6,8.4 -1.05,7.6 Z", fill: c, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.05,-0.4 L1.05,-0.4 M-1.05,3 L1.05,3", stroke: INK, "stroke-width": 0.3 }, g);
    };

    // ---- the hood's shadow hiding the whole face (`face: "hidden"`)
    if (FACEWEAR.hood_shadow) {
      const HID = {
        side: "M-5.2,-9.2 C1,-11.4 8.2,-10.8 11.4,-6 C12.6,-1 12.2,4.2 9.8,8.8 C5,10.8 -1,10.6 -5.2,9 C-6.6,3 -6.6,-3.2 -5.2,-9.2 Z",
        front: "M-9.8,-9 C-4,-11.2 4,-11.2 9.8,-9 C11,-3 10.8,3 9.4,8.4 C4.6,10.8 -4.6,10.8 -9.4,8.4 C-10.8,3 -11,-3 -9.8,-9 Z",
        back: "",
      };
      const fr0 = FACEWEAR.hood_shadow.frame;
      FACEWEAR.hood_shadow.frame = (p, w, F, view, ex, gz) => {
        if (fr0) fr0(p, w, F, view, ex, gz);
        if (!w || (w.face !== "hidden" && w.hidden !== true)) return;
        p.setAttribute("d", HID[view] ?? HID.side); p.setAttribute("fill", w.color || "rgba(12,12,15,0.96)");
      };
    }

    // ---- walking_stick `color` (steel)
    if (PROPS.walking_stick) {
      const ws0 = PROPS.walking_stick;
      PROPS.walking_stick = (g, o) => {
        if (!o || !o.color) return ws0(g, o);
        pole(g, "M2,45 L2,-1 C2,-5.4 -4,-5.6 -4.4,-1.6", o.color, 3.1, 1.7);
        el("path", { d: "M0.8,43 L3.2,43 L3.4,46 L0.6,46 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.5 }, g);
        el("path", { d: "M2.5,40 L2.5,3", fill: "none", stroke: "#eef1f3", "stroke-width": 0.4, "stroke-linecap": "round", opacity: 0.7 }, g);
      };
    }
  }
