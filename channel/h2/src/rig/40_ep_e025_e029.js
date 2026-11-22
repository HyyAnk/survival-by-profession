  // ---------------------------------------------------------------- H2-E025 (tank commander, Brennock Yard → Varne, 2026-11-02)
  // Hair: side_shave (women's set v2 — Isla: short black hair, one side clipped to stubble, the long top swept over to the other
  // side and down to the cheek; give the cast hair `streak` (a dark grey) to paint the clipped side as stubble), flat_top (men's:
  // the high_top block cut lower and squarer — Doyle's blond flat-top). Body: evac_tag (a white paper evacuation tag on a string
  // round the neck, hanging straight down whatever the lean; `stamp: true | colour` = the green checkpoint stamp the Brennock dead
  // do NOT have), cassock (the priest's long black robe to the ankles, long sleeves, a small white collar tab; `collar: false`),
  // padded_jacket (a puffy jacket with a high padded collar, one solid colour, no seams drawn). Props: firing_box (the bridge
  // demolition firing device: a small green box, a T plunger on top `plunger` 0 = up … 1 = pushed home, a red ready lamp
  // `lamp: true`, a cable hanging from its foot `cable` (units, default 34; false = none); screen-up — in both hands with cast
  // carry { firing_box: { upright: true, arm: [16, -58], both: true } }), belt_box (an olive machine-gun ammunition box, lid open:
  // empty by default, `full: true` = a brass belt over the lip), signal_lamp `morse` (text "TWO TWO ALIVE" or dots/dashes
  // "- .-- --- / ...": the lamp blinks it on the figure clock from `t0` (s), `unit` s per dot (0.2), loops after a pause unless
  // `loop: false`; also as a free `prop` object). Poses sledge_* (the sledgehammer in both hands: prop sledgehammer in hand 1,
  // the other fist ON the handle by grip2): sledge_ready (port, head up), sledge_rest (head on the ground, leaning on the shaft),
  // sledge_wind (raised overhead) → sledge_chop (contact at head height ahead), sledge_swing_wind (drawn back flat) → sledge_chop,
  // sledge_lift (raised to the shoulder, head up) → sledge_smash (down onto a lock / a hasp at waist height, or the ground).
  {
    const mapE = (d, f) => d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (m, x, y) => { const q = f(+x, +y); return n2(q[0]) + "," + n2(q[1]); });
    HAIR.side_shave = {
      // side view: only the long top is outlined; the clipped side is the streak = flat stubble shading INSIDE the head outline
      side: "M-8.4,-6.1 C-9.6,-10.6 -5.4,-14.2 0.4,-14 C6,-13.8 10.2,-11 11,-6.6 C11.6,-4.8 11.4,-3.2 10.6,-2.2 C10,-4 8.6,-5.6 6.4,-6.6 C3,-7.8 -2,-8.2 -5.8,-7.4 C-7,-7.1 -7.9,-6.6 -8.4,-6.1 Z",
      front: "M-9.8,-2 A10.4,10.4 0 0,1 -5.2,-9 C-4.4,-12.6 -0.6,-14.4 3.4,-13.8 C8.4,-13 12,-9.4 12,-4.4 C12.2,-0.4 11.6,2.6 10.6,4.6 C9.8,2.4 9.4,-0.6 8.6,-2.8 C7,-5.6 3.4,-6.4 -0.6,-6 C-2.6,-5.8 -4.2,-6.6 -5.2,-7.8 C-6.6,-6.6 -8,-4.8 -8.6,-2.6 Z",
      back: "M-10.8,3 C-12.2,-4 -10.8,-11 -4.4,-13.6 C-0.6,-15 3.6,-13.6 5.2,-9 A10.4,10.4 0 0,1 10.2,2 C9.4,5.8 5.6,8.8 0.6,9.2 C-4.8,9.2 -9.4,6.6 -10.8,3 Z",
      // the clipped side (drawn only when the cast hair sets `streak`: the stubble colour)
      streak: {
        side: "M6,-6.9 C3,-7.9 -2,-8.1 -5.8,-7.3 C-7,-7 -7.7,-5.6 -8.02,-4.09 A9,9 0 0,0 -8.46,3.08 C-7.6,2.2 -6.8,1 -6.2,-0.2 C-5,-2.2 -3.6,-3.4 -1.6,-4.1 C1,-5 3.6,-5.9 6,-6.9 Z",
        front: "M-5.2,-9 A10.4,10.4 0 0,0 -9.8,-2 L-8.6,-2.6 C-8,-4.8 -6.6,-6.6 -5.2,-7.8 Z",
        back: "M5.2,-9 A10.4,10.4 0 0,1 10.2,2 C9.4,5.8 7.6,7.6 5.2,8.6 C4.2,5 3.8,1 3.6,-2.4 C3.6,-5 4.2,-7.4 5.2,-9 Z",
      },
      lines: {
        side: "M6.4,-6.6 C3,-7.8 -2,-8.2 -5.8,-7.4 C-7,-7.1 -7.9,-6.6 -8.4,-6.1 M-6,-10.4 C-2,-12.4 4,-12.4 8.6,-8.8 M-2.6,-8.8 C1,-10.4 5.6,-9.8 9.4,-6",
        front: "M-5.2,-7.8 C-4.6,-10 -2.4,-12.4 1.4,-12.8 M-1.6,-6.4 C2,-8.8 7,-9 10.4,-5.4 M3,-6.6 C6.4,-7.8 9.4,-5.8 10.8,-1.4",
        back: "M5.2,-9 C4.2,-7.4 3.6,-5 3.6,-2.4 C3.8,1 4.2,5 5.2,8.6 M-2,-13.4 C-6.4,-10 -8.6,-4 -8.2,3 M1.4,-13.6 C-1,-9 -2,-3 -1.6,4.6",
      },
    };
    // men's flat-top: the high_top block pressed down (a square, flat crown just above the head) with the same faded sides
    if (HAIR.high_top) {
      // the block pressed to ≈ 2.5 units above the crown; no band line or bristle grid (they read as a hat): only the short
      // white fade strokes on the clipped sides
      const ft = (d) => mapE(d, (x, y) => [x, y < -9 ? -9 + (y + 9) * 0.5 : y]);
      const per = (o) => ({ side: ft(o.side), front: ft(o.front), back: ft(o.back) });
      const fade = (d) => ft(d.split(/ M-8.[46],-15.48/)[0]);
      const G = HAIR.high_top.gloss;
      HAIR.flat_top = { ...per(HAIR.high_top), gloss: { side: fade(G.side), front: fade(G.front), back: fade(G.back) } };
    }

    // a white paper evacuation tag on a string round the neck (the Brennock dead): it hangs straight down from the chest whatever
    // the lean (a hunched zombie's tag dangles in front of it). { type: "evac_tag", color? (#f6f3ea), string?, stamp?: true | "#3f9a4a" }
    BODY.evac_tag = {
      over: true,
      make: (F, a, g) => ({
        s: el("path", { fill: "none", stroke: a.string || "#d9d3c2", "stroke-width": 0.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        sI: el("path", { fill: "none", stroke: INK, "stroke-width": 0.25, "stroke-linecap": "round", opacity: 0.6 }, g),
        tag: el("path", { fill: a.color || "#f6f3ea", stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g),
        hole: el("circle", { r: 0.5, fill: "#cfc8b4", stroke: INK, "stroke-width": 0.35 }, g),
        ln: el("path", { fill: "none", stroke: "#aaa595", "stroke-width": 0.5, "stroke-linecap": "round" }, g),
        st: a.stamp ? el("circle", { r: 1.35, fill: "none", stroke: a.stamp === true ? "#3f9a4a" : a.stamp, "stroke-width": 0.7 }, g) : null,
      }),
      draw: (o, J) => {
        const n = J.neck, side = J.view === "side", parts = [o.tag, o.hole, o.ln, o.st, o.sI];
        if (J.view === "back") { o.s.setAttribute("d", `M${P(add(n, [-3.6, 0.4]))} Q${P(add(n, [0, -1.4]))} ${P(add(n, [3.6, 0.4]))}`); parts.forEach((e) => e && e.setAttribute("opacity", 0)); return; }
        parts.forEach((e) => e && e.setAttribute("opacity", e === o.sI ? 0.6 : 1));
        const tip = add(J.sh, [side ? 3.2 : 0.4, 7.4]), d = `M${P(add(n, [side ? -2.4 : -3.4, 0.6]))} L${P(tip)} L${P(add(n, [side ? 3 : 3.4, 0.6]))}`;
        o.s.setAttribute("d", d); o.sI.setAttribute("d", "");
        const w = side ? 2.1 : 3, h = 6.2, x = tip[0], y = tip[1] - 0.6;
        o.tag.setAttribute("d", `M${n2(x - w * 0.55)},${n2(y)} L${n2(x + w * 0.55)},${n2(y)} L${n2(x + w)},${n2(y + 1.3)} L${n2(x + w)},${n2(y + h)} L${n2(x - w)},${n2(y + h)} L${n2(x - w)},${n2(y + 1.3)} Z`);
        o.hole.setAttribute("cx", n2(x)); o.hole.setAttribute("cy", n2(y + 1.1));
        o.ln.setAttribute("d", `M${n2(x - w + 0.8)},${n2(y + 2.9)} L${n2(x + w - 0.8)},${n2(y + 2.9)} M${n2(x - w + 0.8)},${n2(y + 4.2)} L${n2(x + w * 0.2)},${n2(y + 4.2)}`);
        if (o.st) { o.st.setAttribute("cx", n2(x + w * 0.4)); o.st.setAttribute("cy", n2(y + 4.7)); }
      },
    };

    // the priest's cassock: a long robe from the shoulders to the ankles (the hem follows the legs), long sleeves, a small white
    // collar tab at the throat. { type: "cassock", color? (#1c1c1f), collar?: "#f4f2ec" | false }
    BODY.cassock = {
      make: (F, a, g) => {
        const c = a.color || "#1c1c1f";
        const sl = () => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: c, "stroke-width": 4.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
        const back = sl(), robe = el("path", { fill: c, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), front = sl();
        const col = a.collar === false ? null : el("path", { fill: a.collar || "#f4f2ec", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g);
        return { sleeves: [back, front], robe, col };
      },
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const w1 = side ? 4.4 : 6.4, wh = side ? 5 : 6.6, top = add(J.sh, mul(u, 1.6)), hip = add(J.hip, mul(u, 2));
        const s0 = lerpP(J.knee[0], J.foot[0], 0.8), s1 = lerpP(J.knee[1], J.foot[1], 0.8), mid = lerpP(s0, s1, 0.5);
        const spread = Math.abs((s0[0] - s1[0]) * perp[0] + (s0[1] - s1[1]) * perp[1]) / 2, hw = Math.max(spread + 3.6, side ? 6.6 : 8.2);
        o.robe.setAttribute("d", `M${P(add(top, mul(perp, -w1)))} Q${P(add(top, mul(u, 1.4)))} ${P(add(top, mul(perp, w1)))} L${P(add(hip, mul(perp, wh)))} L${P(add(mid, mul(perp, hw)))} Q${P(add(mid, mul(u, -1.2)))} ${P(add(mid, mul(perp, -hw)))} L${P(add(hip, mul(perp, -wh)))} Z`);
        [0, 1].forEach((i) => {
          const s0a = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75));
          const d = `M${P(s0a)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.8))}`;
          o.sleeves[i].ink.setAttribute("d", d); o.sleeves[i].col.setAttribute("d", d);
        });
        if (o.col) {
          if (J.view === "back") { o.col.setAttribute("d", ""); return; }
          const c = add(add(J.neck, mul(u, -1.9)), mul(perp, side ? 2.4 : 0));
          o.col.setAttribute("d", quadAt(u, perp, c, side ? 0.75 : 1.15, 0.85));
        }
      },
    };

    // a padded (quilted) jacket: a puffy torso that bulges at the sides, thick sleeves, a high padded collar round the neck.
    // One solid colour (look rule 5.9: no seams, no zips drawn). { type: "padded_jacket", color? (#2f4a6a) }
    BODY.padded_jacket = {
      make: (F, a, g) => {
        const fill = a.color || "#2f4a6a";
        const sl = () => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 7.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: fill, "stroke-width": 5.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
        const back = sl(), torso = el("path", { fill, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), front = sl();
        const collar = el("path", { fill, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
        return { sleeves: [back, front], torso, collar };
      },
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const w1 = side ? 5.2 : 7.6, w2 = side ? 5.2 : 7.2, top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, 0.2)), mid = lerpP(top, bot, 0.52), bw = side ? 7.4 : 9.8;
        o.torso.setAttribute("d", `M${P(add(top, mul(perp, -w1)))} Q${P(add(top, mul(u, 1.8)))} ${P(add(top, mul(perp, w1)))} Q${P(add(mid, mul(perp, bw)))} ${P(add(bot, mul(perp, w2)))} Q${P(add(bot, mul(u, -1.4)))} ${P(add(bot, mul(perp, -w2)))} Q${P(add(mid, mul(perp, -bw)))} ${P(add(top, mul(perp, -w1)))} Z`);
        [0, 1].forEach((i) => {
          const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.7));
          const d = `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.8))}`;
          o.sleeves[i].ink.setAttribute("d", d); o.sleeves[i].col.setAttribute("d", d);
        });
        const c = add(J.neck, mul(u, -1.4)), cw = side ? 3.8 : 5.4;
        o.collar.setAttribute("d", `M${P(add(c, mul(perp, -cw)))} Q${P(add(c, mul(u, 2.6)))} ${P(add(c, mul(perp, cw)))} Q${P(add(c, mul(u, -2.4)))} ${P(add(c, mul(perp, -cw)))} Z`);
      },
    };

    // ---- props
    // the demolition firing box: green box, T plunger on top (`plunger` 0 up … 1 home), red ready lamp (`lamp`), cable from its foot
    // 2026-11-03: `plunger` may be keys [[t, 0..1]] (shot time), `push: t` drives it home over the 0.14 s before t (then the lamp
    // turns green), `lamp: true | [[t0, t1], …]`; as a FREE stage prop (`{ type: "prop", prop: "firing_box", x, y, scale }`) the
    // origin is the box's foot on the ground, the cable lies along the ground (`cable` = its length, units; − = to the right) and
    // the ink thins at a big `scale` (a close shot reads like the stage `firing_box` object, not a cartoon blob).
    PROPS.firing_box = (g, o) => {
      o = o || {};
      const free = o.type === "prop", lw = free ? Math.max(0.45, Math.min(1, 8 / (o.scale || 3))) : 1, W = (v) => n2(v * lw);
      const body = o.color || "#4f6a3a", cl = o.cable === false ? 0 : typeof o.cable === "number" ? o.cable : free ? 30 : 34;
      if (free) g = el("g", { transform: "translate(0,-5.8)" }, g);
      if (cl) {
        const d = free ? (() => { const L = Math.abs(cl), sg = cl < 0 ? 1 : -1; return `M${n2(sg * 3.4)},5 C${n2(sg * 4.4)},6.6 ${n2(sg * 7)},5.9 ${n2(sg * 12)},5.9 L${n2(sg * (6 + L))},5.9`; })()
          : `M-3.4,5 C-4.6,${n2(5 + cl * 0.3)} -0.6,${n2(cl * 0.5)} -2.8,${n2(cl * 0.75)} C-4.4,${n2(cl * 0.92)} -7,${n2(cl)} -10,${n2(cl + 1.2)}`;
        el("path", { d, fill: "none", stroke: INK, "stroke-width": W(1.5), "stroke-linecap": "round" }, g);
        el("path", { d, fill: "none", stroke: "#3a3d33", "stroke-width": W(0.7), "stroke-linecap": "round" }, g);
      }
      const rod = el("path", { fill: "none", stroke: INK, "stroke-width": W(2), "stroke-linecap": "butt" }, g);
      const rodC = el("path", { fill: "none", stroke: "#9aa1a6", "stroke-width": W(0.9), "stroke-linecap": "butt" }, g);
      const tee = el("path", { fill: "#2a2d30", stroke: INK, "stroke-width": W(0.8), "stroke-linejoin": "round" }, g);
      el("path", { d: "M-5.8,-2.4 C-5.8,-3.3 -5.2,-3.8 -4.3,-3.8 L4.3,-3.8 C5.2,-3.8 5.8,-3.3 5.8,-2.4 L5.8,4.4 C5.8,5.3 5.2,5.8 4.3,5.8 L-4.3,5.8 C-5.2,5.8 -5.8,5.3 -5.8,4.4 Z", fill: body, stroke: INK, "stroke-width": W(1), "stroke-linejoin": "round" }, g);
      el("path", { d: "M-5.8,-1.5 L5.8,-1.5", stroke: shadeOf(body, 0.68), "stroke-width": W(0.8) }, g);
      el("path", { d: "M-4.4,-3 L4.4,-3", stroke: shadeOf(body, 1.4), "stroke-width": W(0.6), "stroke-linecap": "round" }, g);
      el("ellipse", { cx: 0, cy: -3.8, rx: 1.9, ry: 0.55, fill: "#1e2124", stroke: INK, "stroke-width": W(0.4) }, g); // the plunger's collar
      el("rect", { x: -4.2, y: 0.4, width: 4.6, height: 3.6, rx: 0.4, fill: shadeOf(body, 0.82), stroke: INK, "stroke-width": W(0.45) }, g);
      const halo = el("circle", { cx: 3.4, cy: 1.8, r: 2.4, fill: "#ff3b2f", opacity: 0 }, g);
      const lamp = el("circle", { cx: 3.4, cy: 1.8, r: 1.05, fill: "#5a1f1c", stroke: INK, "stroke-width": W(0.5) }, g);
      const shape = (p, lit) => {
        const top = -4.6 - 6.2 * (1 - clamp01(+p || 0));
        rod.setAttribute("d", `M0,-3.8 L0,${n2(top)}`); rodC.setAttribute("d", `M0,-3.8 L0,${n2(top)}`);
        tee.setAttribute("d", `M-4.2,${n2(top - 1.5)} L4.2,${n2(top - 1.5)} C4.9,${n2(top - 1.5)} 4.9,${n2(top + 0.1)} 4.2,${n2(top + 0.1)} L-4.2,${n2(top + 0.1)} C-4.9,${n2(top + 0.1)} -4.9,${n2(top - 1.5)} -4.2,${n2(top - 1.5)} Z`);
        const c = lit === "fired" ? "#5aff7a" : lit ? "#ff3b2f" : "#5a1f1c";
        lamp.setAttribute("fill", c); halo.setAttribute("fill", c); halo.setAttribute("opacity", lit ? 0.32 : 0);
      };
      // plunger / lamp now on the shot clock (keys, push time, lamp ranges)
      const kv = (k, t) => { if (!Array.isArray(k)) return +k || 0; if (!k.length) return 0; let v = k[0][1]; for (let i = 0; i < k.length; i++) if (t >= k[i][0]) { const nx = k[i + 1]; v = nx && t < nx[0] ? k[i][1] + (nx[1] - k[i][1]) * ((u) => u * u * (3 - 2 * u))((t - k[i][0]) / (nx[0] - k[i][0])) : k[i][1]; } return t < k[0][0] ? k[0][1] : v; };
      const now = (c, t) => {
        const pushed = c.push != null && t >= c.push;
        const p = c.plunger != null ? kv(c.plunger, t) : c.push != null ? Math.pow(clamp01((t - (c.push - 0.14)) / 0.14), 1.6) : 0;
        const lit = pushed ? "fired" : Array.isArray(c.lamp) ? c.lamp.some((r) => Array.isArray(r) && t >= r[0] && t < r[1]) : !!c.lamp;
        shape(p, lit);
      };
      let cur = o;
      now(o, 0);
      g.__place = (J, st) => { if (st && st.prop && typeof st.prop === "object" && st.prop.type === "firing_box") cur = st.prop; return false; };
      g.__tick = (t) => now(cur, t || 0); g.__tickFree = true;
      if (free) g.parentNode.__tick = g.__tick, g.parentNode.__tickFree = true;
    };
    // the machine-gun ammunition box (Rhys's empty belt box): olive steel, lid hinged open at the back, carried by its handle
    PROPS.belt_box = (g, o) => {
      const c = (o && o.color) || "#5b6340";
      el("path", { d: "M-5.2,-1 L-6.8,-7.6 L-5.6,-8 L-3.8,-1.2 Z", fill: shadeOf(c, 0.86), stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      if (o && o.full) {
        const d = "M-2.6,-1.4 C1,-2.6 4.6,-2.2 5.6,0.4 C6.4,2.4 6.4,5 6,7.6";
        el("path", { d, fill: "none", stroke: INK, "stroke-width": 2.9, "stroke-linecap": "butt" }, g);
        el("path", { d, fill: "none", stroke: "#d4a63a", "stroke-width": 2, "stroke-dasharray": "0.95 0.55" }, g);
      }
      el("rect", { x: -5, y: -1, width: 10, height: 7, rx: 0.8, fill: c, stroke: INK, "stroke-width": 0.9 }, g);
      el("path", { d: "M-4.3,-0.6 L4.3,-0.6", stroke: "#1e2018", "stroke-width": 1 }, g);
      el("path", { d: "M-5,1.6 L5,1.6", stroke: shadeOf(c, 0.7), "stroke-width": 0.6 }, g);
      el("path", { d: "M-2,-1 C-2,-3 2,-3 2,-1", fill: "none", stroke: INK, "stroke-width": 0.8 }, g);
    };
    ["firing_box", "belt_box"].forEach((k) => PROP_UPRIGHT.add(k));
    // H2-E025 v03.1 (2026-11-03): the loader's 120 mm round — tank_shell { breech?: [x, y] (figure units from the feet, facing right:
    // the chamber mouth he pushes it into; draws the breech ring there and hides the shell past it), ram?: t (s, shot clock: the round
    // slides on into the chamber over the 0.25 s before t and is gone), color? (case brass), tip? (projectile olive) }. A long brass
    // case + an olive HE projectile with a yellow band. It lies along the line between the two hands (base just behind hand 1, nose
    // past hand 0, kept within ±35° of level): poses shell_lift (from a low rack) · shell_hold (cradled at the chest) · shell_push
    // (arms out, shoving it home) · shell_ram (the rear fist rams it, the other hand clear).
    let SH25 = 0;
    PROPS.tank_shell = (g, o) => {
      const id = "tsh" + ++SH25, brass = (o && o.color) || "#d9a63a", ol = (o && o.tip) || "#5f6b45";
      const sg = el("g", {}, g), cp = el("clipPath", { id }, el("defs", {}, g)), clip = el("rect", { x: -6, y: -12, width: 80, height: 24 }, cp), body = el("g", { "clip-path": `url(#${id})` }, sg);
      const L = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 0.7, "stroke-linejoin": "round" }, body);
      L("M2,-3.9 L34,-3.9 L37,-3.4 L37,3.4 L34,3.9 L2,3.9 Z", brass);
      el("path", { d: "M4,-2.3 L33,-2.3", stroke: "#f4d98a", "stroke-width": 0.9, "stroke-linecap": "round" }, body);
      el("path", { d: "M4,2.4 L33,2.4", stroke: shadeOf(brass, 0.78), "stroke-width": 0.8, "stroke-linecap": "round" }, body);
      L("M0,-4.4 L2.2,-4.4 L2.2,4.4 L0,4.4 Z", shadeOf(brass, 0.72));
      L("M37,-3.4 L46,-3.4 C51,-3.2 54.5,-1.6 56,0 C54.5,1.6 51,3.2 46,3.4 L37,3.4 Z", ol);
      L("M39.2,-3.4 L41.8,-3.4 L41.8,3.4 L39.2,3.4 Z", "#e8c23a", 0.5);
      L("M53.4,-0.9 L56,0 L53.4,0.9 Z", "#2e2a24", 0.4);
      el("path", { d: "M43,-2 C48,-2 51.6,-1.2 53.6,-0.3", fill: "none", stroke: shadeOf(ol, 1.35), "stroke-width": 0.6, "stroke-linecap": "round" }, body);
      const br = el("g", { opacity: 0 }, g);
      // the breech ring seen from the side: a heavy steel block (breech block on top), the chamber mouth on the loader's side
      el("path", { d: "M2,-6 L40,-6 L40,6 L2,6 Z", fill: "#3e4348", stroke: INK, "stroke-width": 0.9 }, br);
      el("path", { d: "M-8,-16 L10,-16 L12,-12 L12,15 L-8,15 Z", fill: "#59606a", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, br);
      el("path", { d: "M-6,-21 L8,-21 L8,-16 L-6,-16 Z", fill: "#454b52", stroke: INK, "stroke-width": 0.9 }, br);
      el("path", { d: "M-6,-13 L9,-13 M-6,12 L10,12", stroke: "#7d858e", "stroke-width": 0.7, "stroke-linecap": "round" }, br);
      el("path", { d: "M-8,-5 L-5,-5 L-5,5 L-8,5 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.6 }, br);
      el("ellipse", { cx: -8, cy: 0, rx: 1.5, ry: 4.4, fill: "#0e0f10", stroke: INK, "stroke-width": 0.6 }, br);
      let cur = o || {};
      g.__place = (J, st) => {
        if (st && st.prop && typeof st.prop === "object" && st.prop.type === "tank_shell") cur = st.prop;
        g.setAttribute("transform", "");
        const h1 = J.hand[1], h0 = J.hand[0]; let ax = [h0[0] - h1[0], h0[1] - h1[1]];
        let a = Math.hypot(ax[0], ax[1]) > 3 ? Math.atan2(ax[1], ax[0]) : 0; a = Math.max(-35 * D2R, Math.min(35 * D2R, a)); ax = [Math.cos(a), Math.sin(a)];
        const t = (st && st.t) || 0, rm = cur.ram != null ? clamp01((t - (cur.ram - 0.25)) / 0.25) : 0, gone = cur.ram != null && t >= cur.ram;
        const slide = 58 * rm * rm, base = [h1[0] - ax[0] * (10 - slide), h1[1] - ax[1] * (10 - slide)];
        sg.setAttribute("transform", `translate(${n2(base[0])},${n2(base[1])}) rotate(${n2(a / D2R)})`); sg.setAttribute("opacity", gone ? 0 : 1);
        if (Array.isArray(cur.breech)) {
          const b = cur.breech, dB = (b[0] - base[0]) * ax[0] + (b[1] - base[1]) * ax[1];
          clip.setAttribute("x", -6); clip.setAttribute("width", n2(Math.max(0, dB + 6)));
          br.setAttribute("opacity", 1); br.setAttribute("transform", `translate(${n2(b[0] + 8)},${n2(b[1])})`);
        } else { clip.setAttribute("width", 80); br.setAttribute("opacity", 0); }
        return true;
      };
    };
    Object.assign(POSE, {
      shell_lift: () => ({ lean: 30, ht: 10, bob: 8, legs: [{ a: 30, k: 40 }, { a: -10, k: 30 }], arms: [{ ik: [34, -36], elbow: "down" }, { ik: [18, -34], elbow: "down" }] }),
      shell_hold: () => ({ lean: 4, ht: 2, legs: [{ a: 8, k: 4 }, { a: -6, k: 4 }], arms: [{ ik: [25, -57], elbow: "down" }, { ik: [9, -60], elbow: "down" }] }),
      shell_push: () => ({ lean: 14, ht: 0, legs: [{ a: 22, k: 12 }, { a: -18, k: 4 }], arms: [{ ik: [43, -63], elbow: "down" }, { ik: [28, -64], elbow: "down" }] }),
      shell_ram: () => ({ lean: 16, ht: 0, legs: [{ a: 24, k: 12 }, { a: -18, k: 4 }], arms: [{ ik: [12, -64], elbow: "down" }, { ik: [44, -66], elbow: "down" }] }),
    });

    // Morse on the hand signal lamp (Doyle's lamp on the silo, Ashby's light in the signal tower)
    const MORSE = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----." };
    const morseSeq = (msg) => {
      const s = String(msg || "").trim(), raw = /^[.\-\s/]+$/.test(s);
      const words = raw ? s.split("/").map((w) => w.trim().split(/\s+/).filter(Boolean)) : s.toUpperCase().replace(/[^A-Z0-9 ]/g, " ").split(/\s+/).filter(Boolean).map((w) => [...w].map((ch) => MORSE[ch]).filter(Boolean));
      const seq = [];
      words.forEach((wd, wi) => { if (wi) seq.push([0, 7]); wd.forEach((lt, li) => { if (li) seq.push([0, 3]); [...lt].forEach((sym, si) => { if (si) seq.push([0, 1]); seq.push([1, sym === "-" ? 3 : 1]); }); }); });
      return seq;
    };
    const morseMemo = {};
    // is the light on at time t? (t0 = start, unit = s per dot, loop = repeat after a 10-unit pause)
    const morseOn = (t, t0, msg, unit, loop) => {
      const seq = morseMemo[msg] || (morseMemo[msg] = morseSeq(msg)), u = unit || 0.2, total = seq.reduce((a, q) => a + q[1], 0) + 10;
      let c = (t - (t0 || 0)) / u; if (c < 0 || !seq.length) return false;
      if (loop !== false) c %= total;
      for (const [on, k] of seq) { if (c < k) return !!on; c -= k; }
      return false;
    };
    const SIGNAL_LAMP0 = PROPS.signal_lamp;
    PROPS.signal_lamp = (g, o) => {
      o = o || {};
      // always two layers (lit / dark) so a later step can switch `light` or start `morse` without a redraw
      const gOn = el("g", {}, g), gOff = el("g", {}, g);
      SIGNAL_LAMP0(gOn, { ...o, light: o.light && o.light !== "off" ? o.light : "white" }); SIGNAL_LAMP0(gOff, { ...o, light: "off" });
      let cur = o;
      g.__place = (J, st) => { if (st && st.prop && typeof st.prop === "object" && st.prop.type === "signal_lamp") cur = st.prop; return false; };
      g.__tick = (t) => { const on = cur.morse ? morseOn(t, cur.t0, cur.morse, cur.unit, cur.loop) : cur.light !== "off"; gOn.setAttribute("opacity", on ? 1 : 0); gOff.setAttribute("opacity", on ? 0 : 1); };
      g.__tickFree = true; g.__tick(0);
    };
    H2_E025.morseOn = morseOn; H2_E025.morseSeq = morseSeq;

    // ---- sledgehammer poses (prop sledgehammer in hand 1; its handle runs on along that forearm, the head ≈ 43 units past the
    // fist). aim = the forearm's screen angle, grip2 = the other fist on the handle just below (toward the butt).
    const sl = (p, tip) => { const r = p.arms[1]; return Object.assign(p, { aim: 90 - (r.a + (r.e || 0)), grip2: [-5, 0], elbow2: "down", reachTip: tip }); };
    Object.assign(POSE, {
      sledge_ready: () => sl({ lean: 6, bob: 3, ht: 4, legs: [{ a: 16, k: 10 }, { a: -14, k: 4 }], arms: [{ a: 20, e: 60 }, { a: 40, e: 90 }] }),
      sledge_rest: () => sl({ lean: 6, bob: 1, ht: 6, legs: [{ a: 8, k: 2 }, { a: -8, k: 1 }], arms: [{ a: 16, e: 0 }, { a: 22, e: 0 }] }),
      sledge_wind: () => sl({ lean: -8, bob: 3, ht: -6, legs: [{ a: 26, k: 18 }, { a: -26, k: 6 }], arms: [{ a: 150, e: 40 }, { a: 165, e: 40 }] }),
      sledge_swing_wind: () => sl({ lean: -10, bob: 5, ht: 0, legs: [{ a: 30, k: 30 }, { a: -24, k: 8 }], arms: [{ a: -40, e: -40 }, { a: -60, e: -40 }] }),
      sledge_chop: () => sl({ lean: 22, bob: 8, ht: 10, legs: [{ a: 40, k: 42 }, { a: -34, k: 2 }], arms: [{ a: 90, e: 0 }, { a: 100, e: -8 }] }, 44),
      sledge_lift: () => sl({ lean: 2, bob: 4, ht: -2, legs: [{ a: 20, k: 14 }, { a: -20, k: 4 }], arms: [{ a: 60, e: 80 }, { a: 80, e: 92 }] }),
      sledge_smash: () => sl({ lean: 34, bob: 14, ht: 14, legs: [{ a: 46, k: 58 }, { a: -30, k: 8 }], arms: [{ a: 60, e: -6 }, { a: 70, e: -10 }] }, 44),
    });
  }

  // ---------------------------------------------------------------- H2-E026 cast (sculptor, Kingsford Exhibition Centre, 2026-11-03)
  // Headwear: moto_helmet (Jack / the Knight: a glossy black full-face motorcycle helmet, bigger than the head; `visor` = the visor
  // colour (dark smoke #2c3542), visor DOWN by default = the face is hidden completely; `up: true` = the visor raised onto the brow,
  // the face shows through the opening, the chin bar stays). Body: fencing_jacket (Anna: a plain white fencing jacket with a high
  // stand collar; `hem: "torn"` = the hem cut short and ragged — her strips became your bandage), fencing_mask (a small black mesh
  // fencing mask clipped to the belt, hanging at the hip), arm_guard (Jack's brown leather stage-fight bracer on ONE forearm, hand 1 by
  // default = his LEFT in front view; `torn: true` = bitten open to the pale lining, a flap hanging), camera_strap (Nick: a small black
  // camera hanging on a strap round the neck; `camera: false` = only the strap, the camera is in his hand), shoulder_cloth (Pete's
  // white tea towel folded over one shoulder, `hand` = which shoulder), boxing_robe (Ray: the cassock cut in gold, no collar tab,
  // a tied belt + a tone-on-tone shawl lapel), wrist_plaster (a small skin-coloured sticking plaster across one wrist). Any `jacket`,
  // `padded_jacket` or `fencing_jacket` takes `torn: { hand, at }` (or a list) = that sleeve cut / torn off at `at` along the sleeve
  // (0 shoulder … 0.5 elbow … 1 cuff) with a ragged edge; the bare stick arm shows below. Props: moto_helmet (the helmet held by its
  // chin edge, dome away from the fist; free on the floor: `rot: 180` sits it dome-up, origin = the chin edge), video_cam (Nick's
  // small black handheld camera, screen-up, lens forward: pose hold_phone), mic_hand (Lucy's black handheld mic, silver grille;
  // same hold as mic_gold). Guide: H2_SHOT_GUIDE "Cast items (H2-E026)".
  {
    const sk = (a, b, w) => { const v = sub(b, a), l = Math.hypot(v[0], v[1]) || 1, nn = mul([-v[1] / l, v[0] / l], w / 2); return `M${P(add(a, nn))} L${P(add(b, nn))} L${P(sub(b, nn))} L${P(sub(a, nn))} Z`; };
    // ---- full-face motorcycle helmet
    const MH_SIDE = "M-12.4,5.8 C-13.8,-5.6 -7.4,-14.4 0.6,-14.4 C8,-14.4 13.4,-9.4 13.4,-1.6 C13.4,3.6 12.2,8 9.4,10.4 C5,11.4 -2,11 -6.2,10.4 C-9.2,9.8 -11.4,8.4 -12.4,5.8 Z";
    const MH_FRONT = "M-12.8,6.6 C-14.2,-6.4 -7.8,-15 0,-15 C7.8,-15 14.2,-6.4 12.8,6.6 C11.8,10.4 7,12 0,12 C-7,12 -11.8,10.4 -12.8,6.6 Z";
    const MH_BACK = "M-13,7 C-14.2,-6.4 -7.8,-15 0,-15 C7.8,-15 14.2,-6.4 13,7 C7.4,10.4 -7.4,10.4 -13,7 Z";
    HEADWEAR.moto_helmet = {
      fill: "#18191c", strokeW: 1.4, bandKey: "visor", bandFill: "#2c3542", bandW: 1.1,
      side: MH_SIDE, front: MH_FRONT, back: MH_BACK,
      // the visor DOWN: a dark smoked window over the whole face (eyes hidden)
      band: {
        side: "M-0.4,-7 C4.4,-8.2 10.4,-7.6 13.2,-5 C13.8,-2 13.6,1.2 12.8,3 C8.6,3.8 3.4,3.6 -0.4,2.8 C-1.2,-0.4 -1.2,-4 -0.4,-7 Z",
        front: "M-9.6,-7.2 C-4.4,-9 4.4,-9 9.6,-7.2 C10.6,-3.4 10.4,0.6 9.6,2.8 C4.4,4.2 -4.4,4.2 -9.6,2.8 C-10.4,0.6 -10.6,-3.4 -9.6,-7.2 Z",
        back: "",
      },
      // gloss: a glint on the visor and one on the shell (no stripes, no panel lines)
      peakHi: { side: "M3.4,-6 L9.8,-5.2 M-6.6,-11.4 C-3.8,-13 -0.2,-13.6 3,-13.2", front: "M-6.4,-6.8 L-1.6,-7.6 M-5.6,-12.6 C-2.6,-14 2.6,-14 5.6,-12.6", back: "M-5.6,-12.6 C-2.6,-14 2.6,-14 5.6,-12.6" },
      hiColor: "#a7b0bd", hiW: 0.85,
      opts: {
        // visor UP: the face opening cut out of the shell (evenodd) — eyes and mouth show; the visor sits raised on the brow
        up: {
          side: MH_SIDE + " M0.2,-5.8 C4.4,-6.8 9.8,-6.4 12.6,-4.4 C13.2,-0.6 12.8,3.4 11.6,6.4 C8,7.8 3.4,7.8 0.4,6.6 C-0.8,3 -0.8,-2.2 0.2,-5.8 Z",
          front: MH_FRONT + " M-8.6,-6.4 C-4,-8 4,-8 8.6,-6.4 C9.6,-2.4 9.4,3.2 8.2,7.2 C4,8.6 -4,8.6 -8.2,7.2 C-9.4,3.2 -9.6,-2.4 -8.6,-6.4 Z",
          band: {
            side: "M-0.6,-12.8 C4.4,-15.4 10.8,-14 13.2,-9.6 C13.6,-8.2 13.4,-7 12.6,-6.2 C8.8,-8.4 3.8,-9.2 -0.6,-8.8 C-1.2,-10 -1.2,-11.6 -0.6,-12.8 Z",
            front: "M-10,-12.4 C-4.8,-14.4 4.8,-14.4 10,-12.4 L10.4,-8.6 C5,-10.2 -5,-10.2 -10.4,-8.6 Z",
            back: "",
          },
          peakHi: { side: "M3,-12.6 L8.6,-11.8", front: "M-6,-12 L-1.8,-12.6", back: "M-5.6,-12.6 C-2.6,-14 2.6,-14 5.6,-12.6" },
        },
      },
    };
    // ---- the same helmet in a hand (held by the chin edge, dome away from the fist) or free on the floor (rot 180 = dome up)
    PROPS.moto_helmet = (g, o) => {
      const up = !!(o && o.up), hw = HEADWEAR.moto_helmet, h = el("g", { transform: "rotate(180) translate(-0.5,-10.8)" }, g);
      el("path", { d: up ? hw.opts.up.side : hw.side, fill: (o && o.color) || hw.fill, stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round", "fill-rule": "evenodd" }, h);
      if (up) el("path", { d: "M0.2,-5.8 C4.4,-6.8 9.8,-6.4 12.6,-4.4 C13.2,-0.6 12.8,3.4 11.6,6.4 C8,7.8 3.4,7.8 0.4,6.6 C-0.8,3 -0.8,-2.2 0.2,-5.8 Z", fill: "#3a3d44", stroke: "none" }, h); // the dark padded inside
      el("path", { d: (up ? hw.opts.up.band : hw.band).side, fill: (o && o.visor) || hw.bandFill, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, h);
      el("path", { d: (up ? hw.opts.up.peakHi : hw.peakHi).side, fill: "none", stroke: hw.hiColor, "stroke-width": 0.85, "stroke-linecap": "round" }, h);
    };

    // ---- torn sleeves for jacket / padded_jacket / fencing_jacket: a = { …, torn: { hand?: 1, at?: 0.6 } | [ … ] }
    const tornList = (a) => (!a.torn ? [] : Array.isArray(a.torn) ? a.torn : [a.torn === true ? {} : a.torn]);
    const tearSleeves = (o, J, a) => {
      tornList(a).forEach((t, k) => {
        const i = t.hand ?? 1, at = Math.max(0.05, Math.min(1, t.at ?? 0.6)), sl = o.sleeves && o.sleeves[i], R = o.rags && o.rags[k];
        if (!sl || !R) return;
        const nums = (sl.ink.getAttribute("d") || "").match(/-?\d*\.?\d+/g);
        if (!nums || nums.length < 6) return;
        const p = [[+nums[0], +nums[1]], [+nums[2], +nums[3]], [+nums[4], +nums[5]]];
        const a0 = at <= 0.5 ? p[0] : p[1], end = at <= 0.5 ? lerpP(p[0], p[1], at / 0.5) : lerpP(p[1], p[2], (at - 0.5) / 0.5);
        const d = at <= 0.5 ? `M${P(p[0])} L${P(end)}` : `M${P(p[0])} L${P(p[1])} L${P(end)}`;
        [sl.ink, sl.col].forEach((e) => { e.setAttribute("d", d); e.setAttribute("stroke-linecap", "butt"); });
        const v = sub(end, a0), l = Math.hypot(v[0], v[1]) || 1, dir = mul(v, 1 / l), n = [-dir[1], dir[0]];
        const w = (+sl.ink.getAttribute("stroke-width") || 6.2) / 2, wc = (+sl.col.getAttribute("stroke-width") || 4) / 2;
        // ragged edge: four teeth hanging past the cut
        const teeth = [[1, 0.1], [0.55, 1.9], [0.15, 0.5], [-0.3, 2.2], [-0.7, 0.4], [-1, 0.9]];
        const pts = teeth.map(([s, f]) => add(add(end, mul(n, s * wc)), mul(dir, f)));
        R.f.setAttribute("fill", sl.col.getAttribute("stroke"));
        R.f.setAttribute("d", `M${P(add(end, mul(n, wc)))} ${pts.map((q) => `L${P(q)}`).join(" ")} L${P(add(add(end, mul(n, -wc)), mul(dir, -0.4)))} L${P(add(add(end, mul(n, wc)), mul(dir, -0.4)))} Z`);
        const ink = teeth.map(([s, f]) => add(add(end, mul(n, s * w)), mul(dir, f + (Math.abs(s) > 0.9 ? 0 : 0.35))));
        R.e.setAttribute("d", `M${P(add(end, mul(n, w)))} ${ink.map((q) => `L${P(q)}`).join(" ")} L${P(add(end, mul(n, -w)))}`);
      });
    };
    const withTears = (def) => {
      const m0 = def.make, d0 = def.draw;
      def.make = (F, a, g) => { const o = m0(F, a, g); o.rags = tornList(a).map(() => ({ f: el("path", { stroke: "none" }, g), e: el("path", { fill: "none", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round", "stroke-linecap": "round" }, g) })); return o; };
      def.draw = (o, J, a, ...rest) => { d0(o, J, a, ...rest); if (a && a.torn) tearSleeves(o, J, a); }; // st / F pass through (motion 3)
    };
    withTears(BODY.jacket);
    if (BODY.padded_jacket) withTears(BODY.padded_jacket);

    // ---- Anna's white fencing jacket: the jacket + a high stand collar; `hem: "torn"` = cut short with a ragged hem
    BODY.fencing_jacket = {
      make: (F, a, g) => {
        const a2 = Object.assign({}, a, { color: a.color || "#f7f6f1", length: "jacket" }), o = BODY.jacket.make(F, a2, g);
        o.collar = el("path", { fill: a2.color, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
        o.a2 = a2;
        return o;
      },
      draw: (o, J, a) => {
        BODY.jacket.draw(o, J, o.a2);
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        if (a.hem === "torn") { // the torso stops higher with a ragged hem (strips cut off for a bandage)
          const w1 = side ? 4.2 : 6.4, w2 = side ? 4.2 : 6.1, top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, 5.4));
          const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1));
          const zz = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k, j) => add(add(bot, mul(perp, w2 - 2 * w2 * k)), mul(u, j % 2 ? -2.6 : 0.4)));
          o.torso.setAttribute("d", `M${P(tl)} Q${P(add(top, mul(u, 1.4)))} ${P(tr)} ${zz.map((q) => `L${P(q)}`).join(" ")} Z`);
        }
        // stand collar round the neck
        const nk = sub(J.neck, J.sh), hh = Math.max(1.6, Math.hypot(nk[0], nk[1]) * 0.42), c = add(lerpP(J.sh, J.neck, 0.42), mul(u, 0));
        o.collar.setAttribute("d", J.view === "back" ? quadAt(u, perp, c, 3.6, hh) : side ? quadAt(u, perp, add(c, mul(perp, 0.4)), 2.5, hh) : quadAt(u, perp, c, 3.4, hh));
      },
    };
    // (fencing_jacket tears through the wrapped jacket it draws)

    // ---- a small black mesh fencing mask clipped to the belt, hanging at the hip: { type: "fencing_mask", color? (#1b1b1d) }
    BODY.fencing_mask = {
      over: true,
      make: (F, a, g) => ({
        clip: el("path", { fill: "none", stroke: INK, "stroke-width": 0.9, "stroke-linecap": "round" }, g),
        m: el("path", { fill: a.color || "#1b1b1d", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g),
        mesh: el("path", { fill: "#3b3f45", stroke: "none" }, g),
        ml: el("path", { fill: "none", stroke: "#6b7178", "stroke-width": 0.32, "stroke-linecap": "round" }, g),
      }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const belt = add(J.hip, mul(u, 2.4)), off = side ? -0.6 : back ? 7.4 : -7.4;
        const top = add(belt, mul(perp, off)), c = add(top, [0, 6.6]); // hangs straight down from the clip
        o.clip.setAttribute("d", `M${P(top)} L${P(add(c, [0, -5]))}`);
        const rx = side ? 3.6 : 4.2, ry = 5.2;
        o.m.setAttribute("d", `${ell(c[0], c[1], rx, ry)} M${n2(c[0] - rx * 0.8)},${n2(c[1] + ry * 0.55)} Q${n2(c[0])},${n2(c[1] + ry + 2)} ${n2(c[0] + rx * 0.8)},${n2(c[1] + ry * 0.55)} Z`);
        o.mesh.setAttribute("d", ell(c[0], c[1] - 0.3, rx * 0.66, ry * 0.66));
        const mx = rx * 0.6, my = ry * 0.6;
        o.ml.setAttribute("d", [-0.5, 0, 0.5].map((k) => `M${n2(c[0] - mx * Math.sqrt(1 - k * k))},${n2(c[1] - 0.3 + k * my)} L${n2(c[0] + mx * Math.sqrt(1 - k * k))},${n2(c[1] - 0.3 + k * my)}`).join(" ") + " " + [-0.5, 0, 0.5].map((k) => `M${n2(c[0] + k * mx)},${n2(c[1] - 0.3 - my * Math.sqrt(1 - k * k))} L${n2(c[0] + k * mx)},${n2(c[1] - 0.3 + my * Math.sqrt(1 - k * k))}`).join(" "));
      },
    };

    // ---- Jack's leather stage-fight arm guard on one forearm: { type: "arm_guard", hand?: 1, color? (#7a4a28), torn?: true,
    // lining? (#d9c39a) } — torn = the outer half bitten open to the pale lining, a leather flap hanging off
    BODY.arm_guard = {
      over: true,
      make: (F, a, g) => ({
        g1: thick(g, a.color || "#7a4a28", 5.6, 3.8),
        g2: thick(g, a.torn ? a.lining || "#d9c39a" : a.color || "#7a4a28", a.torn ? 4.8 : 5.6, a.torn ? 3 : 3.8),
        flap: el("path", { fill: a.color || "#7a4a28", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g),
      }),
      draw: (o, J, a) => {
        const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], A = lerpP(e, h, 0.3), M = lerpP(e, h, a.torn ? 0.56 : 0.6), B = lerpP(e, h, 0.86);
        setD(o.g1, `M${P(A)} L${P(M)}`); setD(o.g2, `M${P(M)} L${P(B)}`);
        if (!a.torn) { o.flap.setAttribute("d", ""); return; }
        const v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1, d = mul(v, 1 / l), dn = [0, 1];
        const r0 = add(M, mul(dn, 1.6)), r1 = add(add(M, mul(d, 3)), mul(dn, 1.6));
        o.flap.setAttribute("d", `M${P(r0)} L${P(r1)} L${P(add(add(r1, mul(d, -0.6)), [0.4, 4.2]))} L${P(add(add(r0, mul(d, 1.2)), [0, 3.4]))} L${P(add(r0, [-0.4, 2.2]))} Z`);
      },
    };

    // ---- Nick's camera on a strap: { type: "camera_strap", color? (#1b1c1f), strap? (#2a2b2e), camera?: false }
    BODY.camera_strap = {
      over: true,
      make: (F, a, g) => ({
        s: el("path", { fill: "none", stroke: a.strap || "#2a2b2e", "stroke-width": 0.85, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        b: a.camera === false ? null : el("path", { fill: a.color || "#1b1c1f", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g),
        lens: a.camera === false ? null : el("circle", { r: 1.25, fill: "#3e444c", stroke: INK, "stroke-width": 0.6 }, g),
        gl: a.camera === false ? null : el("path", { fill: "none", stroke: "#9aa3ad", "stroke-width": 0.4, "stroke-linecap": "round" }, g),
      }),
      draw: (o, J, a) => {
        const n = J.neck, side = J.view === "side", back = J.view === "back", cam = [o.b, o.lens, o.gl];
        if (back) { o.s.setAttribute("d", `M${P(add(n, [-3.8, 0.4]))} Q${P(add(n, [0, -1.4]))} ${P(add(n, [3.8, 0.4]))}`); cam.forEach((x) => x && x.setAttribute("opacity", 0)); return; }
        cam.forEach((x) => x && x.setAttribute("opacity", 1));
        const tip = add(J.sh, [side ? 2.8 : 0.4, a.camera === false ? 9 : 11]);
        o.s.setAttribute("d", `M${P(add(n, [side ? -2.4 : -3.6, 0.6]))} L${P(add(tip, [side ? -1.6 : -2.4, 0]))} ${a.camera === false ? `Q${P(add(tip, [0, 1.6]))} ` : "L"}${P(add(tip, [side ? 1.6 : 2.4, 0]))} L${P(add(n, [side ? 3 : 3.6, 0.6]))}`);
        if (!o.b) return;
        const w = side ? 2.6 : 3.4, x = tip[0], y = tip[1];
        o.b.setAttribute("d", `M${n2(x - w)},${n2(y)} L${n2(x + w)},${n2(y)} L${n2(x + w)},${n2(y + 3.8)} L${n2(x - w)},${n2(y + 3.8)} Z M${n2(x - w + 0.6)},${n2(y)} L${n2(x - w + 1)},${n2(y - 0.9)} L${n2(x - w + 2.4)},${n2(y - 0.9)} L${n2(x - w + 2.6)},${n2(y)} Z`);
        const lc = side ? [x + w + 0.7, y + 1.9] : [x, y + 1.9];
        o.lens.setAttribute("cx", n2(lc[0])); o.lens.setAttribute("cy", n2(lc[1])); o.lens.setAttribute("r", side ? 1.1 : 1.3);
        o.gl.setAttribute("d", `M${n2(lc[0] - 0.5)},${n2(lc[1] - 0.5)} L${n2(lc[0] + 0.1)},${n2(lc[1] - 0.8)}`);
      },
    };
    // ---- Nick's handheld camera (screen-up, lens forward; pose hold_phone): { type: "video_cam", color? }
    PROPS.video_cam = (g, o) => {
      const c = (o && o.color) || "#1b1c1f";
      el("path", { d: "M-3.4,-5.6 L4.2,-5.6 L4.2,0.6 L-3.4,0.6 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); // body
      el("path", { d: "M4.2,-4.8 L7.8,-5.4 L7.8,-0.2 L4.2,-0.6 Z", fill: "#2a2d32", stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g); // lens barrel
      el("path", { d: "M7.8,-5.6 L8.6,-5.6 L8.6,0 L7.8,0 Z", fill: "#3e444c", stroke: INK, "stroke-width": 0.6 }, g); // lens front
      el("path", { d: "M-2.6,-5.6 L-2.6,-7.2 L2.6,-7.2 L2.6,-5.6", fill: "none", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); // top handle
      el("path", { d: "M-4.8,-5 L-3.4,-5 L-3.4,-1.6 L-4.8,-1.6 Z", fill: "#2a2d32", stroke: INK, "stroke-width": 0.6 }, g); // viewfinder
      el("circle", { cx: 2.6, cy: -4.4, r: 0.45, fill: "#d8322a" }, g); // the record light
      el("path", { d: "M8.2,-4.6 L8.2,-3.4", stroke: "#9aa3ad", "stroke-width": 0.4, "stroke-linecap": "round" }, g);
    };
    PROP_UPRIGHT.add("video_cam");
    // ---- Lucy's handheld mic (as mic_gold: black handle, silver grille): { type: "mic_hand", color? }
    PROPS.mic_hand = (g, o) => {
      el("path", { d: "M-3.4,-1.2 L6.4,-1.7 L6.4,1.7 L-3.4,1.2 Z", fill: (o && o.color) || "#232427", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M6.2,-2.2 L8,-2.2 L8,2.2 L6.2,2.2 Z", fill: "#5a5e64", stroke: INK, "stroke-width": 0.6 }, g);
      el("circle", { cx: 10.4, cy: 0, r: 3, fill: "#b9bec4", stroke: INK, "stroke-width": 0.9 }, g);
      el("path", { d: "M8.2,-1.6 L12.6,1.6 M8.2,1.6 L12.6,-1.6 M10.4,-3 L10.4,3", stroke: "#7c8288", "stroke-width": 0.45 }, g);
    };

    // ---- Pete's tea towel folded over one shoulder: { type: "shoulder_cloth", hand?: 1 (which shoulder in front / back view), color? }
    BODY.shoulder_cloth = {
      over: true,
      make: (F, a, g) => ({ c: el("path", { fill: a.color || "#f6f4ee", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), f: el("path", { fill: "none", stroke: "#c9c6bc", "stroke-width": 0.45, "stroke-linecap": "round" }, g) }),
      draw: (o, J, a) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", i = a.hand ?? 1;
        if (side) { // over the shoulder: a longer end down the chest, a shorter one down the back
          const s = add(J.sh, mul(u, 1.2)), fr = add(s, mul(perp, 2.4)), bk = add(s, mul(perp, -2.2));
          o.c.setAttribute("d", `${sk(add(fr, mul(u, 0.6)), add(add(fr, mul(u, -12)), mul(perp, 0.8)), 4.4)} ${sk(add(bk, mul(u, 0.6)), add(add(bk, mul(u, -8.4)), mul(perp, -0.6)), 4)} M${P(add(bk, mul(u, 0.4)))} Q${P(add(s, mul(u, 2.8)))} ${P(add(fr, mul(u, 0.4)))} L${P(add(fr, mul(u, -1)))} Q${P(add(s, mul(u, 1)))} ${P(add(bk, mul(u, -1)))} Z`);
          o.f.setAttribute("d", `M${P(add(add(fr, mul(u, -10.6)), mul(perp, -0.9)))} L${P(add(add(fr, mul(u, -10.6)), mul(perp, 1.9)))}`);
          return;
        }
        const sgn = (i === 0 ? -1 : 1) * (J.view === "back" ? -1 : 1), s = add(add(J.sh, mul(perp, sgn * 4.6)), mul(u, 1.4));
        o.c.setAttribute("d", `${sk(add(s, mul(u, 0.6)), add(s, mul(u, -12.4)), 4.8)} M${P(add(s, mul(perp, -1.8)))} Q${P(add(s, mul(u, 2.2)))} ${P(add(s, mul(perp, 1.8)))} Z`);
        o.f.setAttribute("d", `M${P(add(add(s, mul(u, -11)), mul(perp, -2)))} L${P(add(add(s, mul(u, -11)), mul(perp, 2)))}`);
      },
    };

    // ---- Ray's gold boxing robe: the cassock without the collar tab + a tied belt + a tone-on-tone shawl lapel.
    // { type: "boxing_robe", color? (#d4a531), belt? (a shade darker) }
    BODY.boxing_robe = {
      make: (F, a, g) => {
        const c = a.color || "#d4a531", a2 = { type: "cassock", color: c, collar: false }, o = BODY.cassock.make(F, a2, g);
        o.lap = el("path", { fill: "none", stroke: shadeOf(c, 0.72), "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        o.belt = el("path", { fill: a.belt || shadeOf(c, 0.82), stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
        o.a2 = a2;
        return o;
      },
      draw: (o, J) => {
        BODY.cassock.draw(o, J, o.a2);
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const w = lerpP(J.hip, J.sh, 0.16), bw = side ? 5 : 7;
        if (back) { o.lap.setAttribute("d", ""); o.belt.setAttribute("d", quadAt(u, perp, w, bw, 1)); return; }
        o.lap.setAttribute("d", side ? `M${P(add(add(J.sh, mul(u, 0.6)), mul(perp, 2.2)))} Q${P(add(lerpP(J.sh, w, 0.5), mul(perp, 4.6)))} ${P(add(w, mul(perp, 4.4)))}`
          : `M${P(add(J.sh, mul(perp, -3.6)))} L${P(add(w, mul(perp, -0.4)))} M${P(add(J.sh, mul(perp, 3.6)))} L${P(add(w, mul(perp, 0.4)))}`);
        const k = add(w, mul(perp, side ? 3.8 : 0.6)), t1 = add(add(k, mul(u, -7)), mul(perp, side ? 1.4 : -1.2)), t2 = add(add(k, mul(u, -5.6)), mul(perp, side ? -0.6 : 1.4));
        o.belt.setAttribute("d", `${quadAt(u, perp, w, bw, 1)} ${sk(k, t1, 1.7)} ${sk(k, t2, 1.7)} ${quadAt(u, perp, k, 1.3, 1.4)}`);
      },
    };

    // ---- a small sticking plaster across one wrist: { type: "wrist_plaster", hand?: 0, color? (#e2b98f) }
    BODY.wrist_plaster = {
      over: true,
      make: (F, a, g) => ({ p: el("path", { fill: a.color || "#e2b98f", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g) }),
      draw: (o, J, a) => { const i = a.hand ?? 0, e = J.elbow[i], h = J.hand[i]; o.p.setAttribute("d", sk(lerpP(e, h, 0.74), lerpP(e, h, 0.9), 3.8)); },
    };
  }

  // ================================================================ H2-E026 sword kit (sculptor, Kingsford, 2026-11-03)
  // Prop `sword` — a steel long sword ≈ 1.1 m (61 units): blade 47, a cross guard 13 wide, a leather grip 10, a round pommel.
  // Drawing origin = the GUARD, +y = toward the point (free prop / stage object: rot 0 = point DOWN, hilt up). Held: the fist sits
  // on the grip 3 units below the guard. Options: style "stone" (his: bright steel, dark-brown grip) | "first" (Jack's: the same
  // shape, darker grip; tape: true = black tape round the blade by the guard; cracked: true = a hairline by the guard) | "replica"
  // (the merch blade: dull flat grey, thin guard); notched: true (a saw-tooth edge); bent: deg (folded at the middle: + = the far
  // half turns the way + aim turns, − the other way); broken: true (hilt + a 14-unit stump); out 0..1 (blade out of the sheath);
  // len (blade length factor: foreshortening); hand / lefty / carry (wrist angle in non-sword poses, −45). NEVER blood.
  // Sword poses carry `sword: { aim (deg, figure frame: 0 = level forward, + = down, 180 = back), hand?: 1 (the arm that holds it
  // as authored), grip2?: −5.5 (the other fist on the grip, units along the blade from the main fist; − = toward the pommel; an
  // [along, across] pair; false = one hand), out?, bend?, len?, elbow2? }` + `reachTip` (units from the fist to the striking point:
  // sweet spot 38, point 50, pommel −9.5). Pose flag `lefty: true` = a left-handed FRONT / BACK pose (the arms swap; a side view is
  // drawn the same, one body line). Body `sheath`, prop `sheath`, prop `blade_piece`. Guide: H2_SHOT_GUIDE "Engine pass (H2-E026
  // sword kit)". Stage side: steps draw_sword / sheathe / blade_snap, strike `clash`, objects clash / blade_piece / sword_free.
  const SWB = 47, SWG = 3, SW_TIP = SWG + SWB;
  // a sword held in a pose without a `sword` field: side view = on along the forearm turned `carry` deg at the wrist (point
  // forward-down), kept off the floor; front / back = hanging down and a little out from the hand
  function swCarryAng(J, i, carry) {
    if (J.view !== "side") return 90 + (i === 0 ? 16 : -16);
    const h = J.hand[i], e = J.elbow[i];
    let a = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R + (carry ?? -45);
    const lim = (-1 - h[1]) / SW_TIP;
    if (lim < 1 && Math.sin(a * D2R) > lim) { const s = Math.asin(Math.max(-1, lim)) / D2R; a = Math.cos(a * D2R) >= 0 ? s : 180 - s; }
    return a;
  }
  function swordJoints(J, p) {
    if (p.lefty) J.lefty = true;
    const S = p.sword;
    if (!S) return;
    // a lefty front / back pose is the mirror image: the other arm (swapped in joints) and the blade angle mirrored (180 − aim)
    const side = J.view === "side", mir = !!p.lefty && !side, h0 = S.hand ?? 1, hi = mir ? 1 - h0 : h0, si = 1 - hi, aim = (mir ? 180 - (S.aim ?? 0) : S.aim ?? 0) + (p.rot || 0);
    J.sw = { aim, hand: hi, out: S.out ?? 1, bend: S.bend || 0, len: S.len ?? 1, w: 1 };
    const g2 = S.grip2 === undefined ? -5.5 : S.grip2;
    if (g2 !== false && g2 != null) {
      const g = typeof g2 === "number" ? [g2, 0] : mir ? [g2[0], -g2[1]] : g2, ar = aim * D2R, h = J.hand[hi];
      const T = [h[0] + g[0] * Math.cos(ar) - g[1] * Math.sin(ar), h[1] + g[0] * Math.sin(ar) + g[1] * Math.cos(ar)];
      const [e, hh] = ik(J.sh, T, L.upper, L.lower, side ? S.elbow2 || "down" : si === 0 ? "left" : "right");
      J.elbow[si] = e; J.hand[si] = hh;
    }
  }
  // a pose blend with a sword pose on one side: the blade turns from the carry angle to the pose's aim (no flip mid-blend)
  function swordBlend(A, B, J, u) {
    if ((u < 0.5 ? A : B).lefty) J.lefty = true;
    if (!A.sw && !B.sw) return;
    const cz = (X, i) => ({ aim: swCarryAng(X, i), hand: i, out: 1, bend: 0, len: 1, w: 0 });
    const a = A.sw || cz(A, B.sw.hand), b = B.sw || cz(B, A.sw.hand);
    let a0 = a.aim, a1 = b.aim; while (a1 - a0 > 180) a1 -= 360; while (a0 - a1 > 180) a1 += 360;
    J.sw = { aim: lerp(a0, a1, u), hand: u < 0.5 ? a.hand : b.hand, out: lerp(a.out, b.out, u), bend: lerp(a.bend, b.bend, u), len: lerp(a.len, b.len, u), w: lerp(a.w, b.w, u) };
  }
  // the striking point of a held tool `rt` units from the fist: along a sword's blade (J.sw), else on along the prop forearm
  // (hand 1: staff, crowbar, sledgehammer — the old rule, unchanged). Used by the strike step-in, the swing smear, reach-check.
  function toolTip(J, rt) {
    if (J.sw) { const h = J.hand[J.sw.hand], a = J.sw.aim * D2R; return [h[0] + Math.cos(a) * rt, h[1] + Math.sin(a) * rt]; }
    const h = J.hand[1], e = J.elbow[1], l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1;
    return [h[0] + ((h[0] - e[0]) / l) * rt, h[1] + ((h[1] - e[1]) / l) * rt];
  }
  const H2_E026SW = { SWB, SWG, SW_TIP, toolTip, swCarryAng };
  {
    const SWS = {
      stone: { blade: "#e4e9ed", fuller: "#a3adb6", hi: "#ffffff", guard: "#79828a", grip: "#3e2817", wrap: "#1f140b", pommel: "#8b939b", gw: 6.6, gt: 0.95, pr: 1.9, w0: 1.5 },
      first: { blade: "#dce2e7", fuller: "#9aa5ae", hi: "#ffffff", guard: "#717a82", grip: "#24170d", wrap: "#0f0904", pommel: "#838b93", gw: 6.6, gt: 0.95, pr: 1.9, w0: 1.5 },
      replica: { blade: "#a9adb0", fuller: null, hi: null, guard: "#8e9295", grip: "#38383a", wrap: "#242426", pommel: "#9b9fa2", gw: 5.1, gt: 0.6, pr: 1.5, w0: 1.3 },
    };
    const polyl = (pts) => "M" + pts.map(P).join(" L");
    // the sword drawn into g (origin = the guard, +y = the point). k = live { out, bend, len } from the pose (J.sw).
    // o.piece = only the broken-off blade (from the snap to the point), for blade_piece.
    function swordShape(g, o, k) {
      o = o || {}; k = k || {};
      const S = SWS[o.style] || SWS.stone, len = k.len ?? o.len ?? 1, BL = SWB * len, piece = !!o.piece;
      const broken = !!o.broken && !piece, bend = (k.bend || 0) + (+o.bent || 0), out = broken || piece ? 1 : clamp01(k.out ?? o.out ?? 1);
      const y0 = piece ? 14 * len : 0, end = broken ? Math.min(BL, 14 * len) : BL, vis = Math.min(end, BL * out), yf = BL * 0.5, TZ = 5.5 * len;
      const wAt = (y) => { const w = S.w0 * (1 - (0.2 * y) / BL); return y > BL - TZ ? w * Math.max(0, (BL - y) / TZ) : w; };
      const bp = (x, y) => { if (!bend || y <= yf - 3) return [x, y]; const th = bend * smooth(clamp01((y - (yf - 3)) / 6)) * D2R, dy = y - yf, c = Math.cos(th), s = Math.sin(th); return [x * c - dy * s, yf + x * s + dy * c]; };
      if (vis - y0 > 0.5) {
        const n = Math.max(2, Math.ceil((vis - y0) / 2.5)), Lp = [], Rp = [];
        for (let i = 0; i <= n; i++) {
          const y = y0 + ((vis - y0) * i) / n, w = wAt(y);
          Lp.push(bp(o.notched && i % 2 && y > 6 && y < BL - 8 ? -w + 0.85 : -w, y)); Rp.push(bp(w, y));
        }
        const jag = (y, w, sg) => [bp(-w * 0.35, y + sg * 1.8), bp(w * 0.15, y - sg * 0.6), bp(w * 0.55, y + sg * 1.2)];
        let pts = [...Lp];
        if (broken && vis >= end - 0.01) pts.push(...jag(end, wAt(end), 1));
        pts.push(...Rp.reverse());
        if (piece) pts.push(...jag(y0, wAt(y0), -1).reverse());
        el("path", { d: polyl(pts) + " Z", fill: S.blade, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
        const line = (x, ya, yb) => { const q = []; for (let y = ya; y < yb; y += 2.5) q.push(bp(x, y)); q.push(bp(x, yb)); return polyl(q); };
        if (S.fuller) { const ya = Math.max(2, y0 + 1.5), yb = Math.min(vis - 1, BL * 0.72); if (yb > ya + 1) el("path", { d: line(0, ya, yb), fill: "none", stroke: S.fuller, "stroke-width": 0.55, "stroke-linecap": "round" }, g); }
        if (S.hi) { const ya = Math.max(3, y0 + 2), yb = Math.min(vis - 1, BL - 7); if (yb > ya + 1) el("path", { d: line(S.w0 * 0.62, ya, yb), fill: "none", stroke: S.hi, "stroke-width": 0.45, "stroke-linecap": "round", opacity: 0.85 }, g); }
        if (o.cracked && !piece) el("path", { d: `M${P([-S.w0 + 0.1, 2.6])} L${P([-0.3, 3.7])} L${P([0.35, 4.5])} L${P([-0.2, 5.7])}`, fill: "none", stroke: "#3b4044", "stroke-width": 0.35, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        if (o.tape && !piece && vis > 1.5) {
          const yb = Math.min(vis, 7.6), w = S.w0 + 0.35;
          el("path", { d: `M${-w},1 L${w},1 L${w},${n2(yb)} L${-w},${n2(yb)} Z`, fill: "#17171a", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
          el("path", { d: `M${-w},2.7 L${w},3.7 M${-w},4.9 L${w},5.9`, fill: "none", stroke: "#4a4a4e", "stroke-width": 0.35, "stroke-linecap": "round" }, g);
        }
        // H2-E026: crackline: true = the crack runs on out of the tape's edge — a dark hairline with a bright lit edge across the
        // blade just past the tape, and a small star glint on it that pulses (g.__glint, ticked by the held sword)
        if (o.crackline && !piece && vis > 12) {
          const y0c = o.tape ? 7.6 : 2.6, cpts = [[-S.w0 + 0.05, y0c + 0.2], [-0.45, y0c + 1.6], [0.35, y0c + 2.9], [-0.15, y0c + 4.3], [S.w0 * 0.5, y0c + 6.2], [S.w0 * 0.2, y0c + 7.4]].map((q) => bp(q[0], q[1]));
          el("path", { d: polyl(cpts), fill: "none", stroke: "#111214", "stroke-width": 0.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
          el("path", { d: polyl(cpts.map((q) => [q[0] + 0.38, q[1] - 0.22])), fill: "none", stroke: "#fff6c8", "stroke-width": 0.42, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
          const c = bp(-0.45, y0c + 1.6), R = 4.4, r = 0.65, gl = el("path", { d: `M${n2(c[0])},${n2(c[1] - R)} L${n2(c[0] + r)},${n2(c[1] - r)} L${n2(c[0] + R)},${n2(c[1])} L${n2(c[0] + r)},${n2(c[1] + r)} L${n2(c[0])},${n2(c[1] + R)} L${n2(c[0] - r)},${n2(c[1] + r)} L${n2(c[0] - R)},${n2(c[1])} L${n2(c[0] - r)},${n2(c[1] - r)} Z`, fill: "#fffbe6", stroke: "#f2c14e", "stroke-width": 0.2, opacity: 0.9 }, g);
          g.__glint = { el: gl, c };
        }
      }
      if (piece) return;
      const gw = S.gw, gt = S.gt;
      el("path", { d: "M-1.15,-0.4 L1.15,-0.4 L1.15,-10.4 L-1.15,-10.4 Z", fill: S.grip, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.15,-2.5 L1.15,-3.5 M-1.15,-4.9 L1.15,-5.9 M-1.15,-7.3 L1.15,-8.3", fill: "none", stroke: S.wrap, "stroke-width": 0.4, "stroke-linecap": "round" }, g);
      el("circle", { cx: 0, cy: n2(-10.4 - S.pr * 0.8), r: S.pr, fill: S.pommel, stroke: INK, "stroke-width": 0.6 }, g);
      el("path", { d: `M${-gw},${-gt} L${gw},${-gt} L${gw},${gt} L${-gw},${gt} Z`, fill: S.guard, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      for (const x of [-gw, gw]) el("circle", { cx: x, cy: 0, r: n2(gt * 1.35), fill: S.guard, stroke: INK, "stroke-width": 0.55 }, g);
    }
    H2_E026SW.swordShape = swordShape;
    // held: the guard 3 units past the fist along the blade angle (J.sw.aim in a sword pose; else the carry angle); redrawn only when
    // a drawing option or a live value (out / bend / len from the pose) changes
    PROPS.sword = (g, o) => {
      const inner = el("g", {}, g);
      let sig = null;
      const build = (cur, k) => {
        const s = [cur.style, !!cur.tape, !!cur.cracked, !!cur.notched, +cur.bent || 0, !!cur.broken, Math.round((k.out ?? cur.out ?? 1) * 40), Math.round(k.bend || 0), Math.round((k.len ?? cur.len ?? 1) * 40)].join("|") + (cur.crackline ? "|cl" : "");
        if (s === sig) return; sig = s;
        while (inner.firstChild) inner.removeChild(inner.firstChild);
        inner.__glint = null;
        swordShape(inner, cur, k);
      };
      build(o || {}, {});
      // H2-E026: the crackline glint pulses (a short bright flare every ≈ 1.1 s)
      g.__tick = (t) => { const G = inner.__glint; if (!G) return; const ph = (t % 1.1) / 1.1, k = ph < 0.35 ? Math.sin((ph / 0.35) * Math.PI) : 0; G.el.setAttribute("opacity", n2(0.55 + 0.45 * k)); G.el.setAttribute("transform", `translate(${n2(G.c[0])},${n2(G.c[1])}) scale(${n2(0.7 + 0.6 * k)}) translate(${n2(-G.c[0])},${n2(-G.c[1])})`); };
      g.__place = (J, st) => {
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop.type === "sword" ? st.prop : o) || {}, W = J.sw;
        let i, ang;
        if (W) { i = W.hand; ang = W.aim; }
        else { const L0 = !!(J.lefty || cur.lefty); i = cur.hand ?? (J.view === "front" ? (L0 ? 1 : 0) : J.view === "back" ? (L0 ? 0 : 1) : 1); ang = swCarryAng(J, i, cur.carry); }
        ang += cur.rot || 0;
        build(cur, W ? { out: W.out, bend: W.bend, len: W.len } : {});
        const h = J.hand[i], a = ang * D2R, gp = [h[0] + Math.cos(a) * SWG, h[1] + Math.sin(a) * SWG];
        g.setAttribute("transform", `translate(${P(gp)}) rotate(${n2(ang - 90)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
    // the broken-off blade of the First (from the snap ≈ 14 units past the guard to the point), origin = its middle, +y = the point
    PROPS.blade_piece = (g, o) => { const q = el("g", { transform: `translate(0,${n2(-(14 + SWB) / 2)})` }, g); swordShape(q, { ...(o || {}), style: (o && o.style) || "first", piece: true }, {}); };

    // ---- the brown leather scabbard. Shape origin = the mouth, +y = toward the chape. mode "ends" = only the mouth (front view)
    // (front view: the middle is behind the body). full = the hilt sits in the mouth.
    const SHC = { leather: "#6e4428", dark: "#3b2414", hi: "#9a6a44", strap: "#4a2d19" };
    function sheathShape(g, o, full, mode) {
      const SL = o.len || 46, c = o.color || SHC.leather, w = (y) => 2.1 - (0.65 * y) / SL;
      const part = (ya, yb) => {
        const tipEnd = yb >= SL - 0.01;
        const d = tipEnd ? `M${n2(-w(ya))},${n2(ya)} L${n2(w(ya))},${n2(ya)} L${n2(w(SL - 2.2))},${n2(SL - 2.2)} Q0,${n2(SL + 1.4)} ${n2(-w(SL - 2.2))},${n2(SL - 2.2)} Z` : `M${n2(-w(ya))},${n2(ya)} L${n2(w(ya))},${n2(ya)} L${n2(w(yb))},${n2(yb)} L${n2(-w(yb))},${n2(yb)} Z`;
        el("path", { d, fill: c, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
        if (yb - ya > 6) el("path", { d: `M${n2(w(ya) * 0.45)},${n2(ya + 3)} L${n2(w(yb) * 0.45)},${n2(Math.min(yb, SL - 5) - 1)}`, fill: "none", stroke: SHC.hi, "stroke-width": 0.45, "stroke-linecap": "round", opacity: 0.8 }, g);
        if (tipEnd) el("path", { d: `M${n2(-w(SL - 5))},${n2(SL - 5)} L${n2(w(SL - 5))},${n2(SL - 5)} L${n2(w(SL - 2.2))},${n2(SL - 2.2)} Q0,${n2(SL + 1.4)} ${n2(-w(SL - 2.2))},${n2(SL - 2.2)} Z`, fill: SHC.dark, stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g);
        if (ya === 0) el("path", { d: `M${n2(-w(0) - 0.15)},0 L${n2(w(0) + 0.15)},0 L${n2(w(2.6) + 0.15)},2.6 L${n2(-w(2.6) - 0.15)},2.6 Z`, fill: SHC.dark, stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g);
      };
      if (mode === "ends") part(0, 9); else part(0, SL); // front view: only the mouth over the shoulder (the rest is behind the body)
      if (full) swordShape(el("g", {}, g), { style: o.style || "stone", tape: o.tape }, { out: 0 });
      else el("path", { d: ell(0, 0.1, w(0) - 0.35, 0.55), fill: "#1a0f08" }, g);
    }
    // free prop: the scabbard on a table / in the demo case (empty unless `empty: false`; style = the hilt in it)
    PROPS.sheath = (g, o) => sheathShape(g, o || {}, !!o && o.empty === false, "all");
    // the side-view sheath on a body J: mouth behind the shoulder, the top leaning back 22° (the grip and pommel stand clear behind the head)
    const sheathSide = (J) => { const u = J.up, pp = [-u[1], u[0]], M = add(add(J.sh, mul(u, 1.5)), mul(pp, -10)), c = Math.cos(22 * D2R), s = Math.sin(22 * D2R); return { M, d: add(mul(u, -c), mul(pp, s)) }; };
    // body `sheath` { side?: "right" (hilt over the right shoulder) | "left" (Day 57+), empty?: true | false (default: empty while the
    // actor holds a non-replica sword), style?: "stone" | "first" (the hilt), color?, strap? }. Side view: the scabbard behind the
    // back, foreshortened, the hilt up behind the head, a strap over the shoulder. Front view: the hilt over that shoulder, the chape
    // past the other hip, a strap across the chest. Back view: the whole scabbard across the back.
    BODY.sheath = {
      behind: true,
      make: (F, a, g) => { const front = el("g", {}, F.g), sc = el("g", {}, g); return { g, sc, front, strap: el("path", { fill: "none", stroke: a.strap || SHC.strap, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, front), sig: null }; },
      draw: (o, J, a, st, F) => {
        const view = J.view, u = J.up, pp = [-u[1], u[0]], sR = a.side === "left" ? -1 : 1;
        const pr = F && F.prop, held = !!(pr && pr.type === "sword" && (pr.style || "stone") !== "replica");
        const full = a.empty === true ? false : a.empty === false ? true : !held;
        let M, d, mode = "all", SL = 46, strap = "";
        const c38 = Math.cos(38 * D2R), s38 = Math.sin(38 * D2R);
        if (view === "front") {
          M = add(add(J.sh, mul(pp, -6.6 * sR)), mul(u, 1.2)); d = add(mul(u, -c38), mul(pp, s38 * sR)); mode = "ends";
          strap = `M${P(add(J.sh, mul(pp, -4.6 * sR)))} L${P(add(add(J.hip, mul(pp, 5.6 * sR)), mul(u, 3)))}`;
        } else if (view === "back") {
          M = add(add(J.sh, mul(pp, 6.6 * sR)), mul(u, 1.2)); d = add(mul(u, -c38), mul(pp, -s38 * sR));
        } else {
          ({ M, d } = sheathSide(J)); SL = 34;
          strap = `M${P(add(M, mul(d, 2.5)))} Q${P(add(add(J.sh, mul(u, 4)), mul(pp, -1.5)))} ${P(add(add(J.sh, mul(u, -7.5)), mul(pp, 3.2)))}`;
        }
        const sig = [view, full, a.style, a.tape, mode, SL].join("|");
        if (sig !== o.sig) {
          o.sig = sig;
          while (o.sc.firstChild) o.sc.removeChild(o.sc.firstChild);
          sheathShape(o.sc, { ...a, len: SL }, full, mode);
          (view === "back" ? o.front : o.g).appendChild(o.sc);
        }
        o.sc.setAttribute("transform", `translate(${P(M)}) rotate(${n2(Math.atan2(d[1], d[0]) / D2R - 90)})`);
        o.strap.setAttribute("d", strap);
      },
    };

    // ---- poses (side view facing right unless named _front; limb 0 = lead, the sword in hand 1)
    // a hand target → the arm's { a, e } on this pose's own shoulder (so jolts / recoils carry the hands with the body)
    const armTo = (p, i, T, elbow) => {
      const J0 = joints({ ...p, arms: undefined, sword: undefined, lefty: undefined }), side = (p.view || "side") === "side", sg = side ? 1 : i === 0 ? -1 : 1;
      const [e, h] = ik(J0.sh, T, L.upper, L.lower, elbow || (side ? "down" : i === 0 ? "left" : "right"));
      const a = Math.atan2(e[0] - J0.sh[0], e[1] - J0.sh[1]) / D2R, f = Math.atan2(h[0] - e[0], h[1] - e[1]) / D2R;
      return { a: sg * a, e: sg * (f - a) };
    };
    // a sword pose: main fist at T (figure units), blade at `aim`; o = { hand (1), one (one-handed: grip2 false), grip2, free (the
    // other arm when one-handed), elbow, elbow2, out, bend, len, tip (reachTip; default 38 = the sweet spot; null = none) }
    const SWP = (p, T, aim, o) => {
      o = o || {};
      const hand = o.hand ?? 1, arms = [];
      arms[hand] = armTo(p, hand, T, o.elbow);
      arms[1 - hand] = o.free || { a: 10, e: 20 };
      const out = { ...p, arms, sword: { aim, hand, grip2: o.one ? false : o.grip2 ?? -5.5, out: o.out ?? 1, bend: o.bend || 0, len: o.len ?? 1, elbow2: o.elbow2 } };
      const tip = o.tip === undefined ? 38 : o.tip;
      if (tip != null) out.reachTip = tip;
      return out;
    };
    const legs = (f, r, k) => [{ ik: [f, 0] }, { ik: [r, 0], ...(k || {}) }];
    const STANCE = legs(14, -16), LUNGE = legs(24, -24), EASY = [{ a: 6, k: 2 }, { a: -5, k: 1 }];
    const sheathAt = (p) => { const G = sheathSide(joints({ ...p, arms: undefined })); return { grip: sub(G.M, mul(G.d, SWG)), aim: Math.atan2(G.d[1], G.d[0]) / D2R }; };
    H2_E026SW.sheathSide = sheathSide;
    H2_E026SW.SWP = SWP; H2_E026SW.LUNGE = LUNGE; // H2-SP01 engine pass C: the sword-pose builder for the airborne cuts (rig block "H2-SP01 engine pass C")
    const SWORD_POSES = {
      // guard: two hands at the belly, the point at eye height toward the target
      sword_ready: () => SWP({ lean: 6, bob: 4, ht: 4, legs: STANCE }, [13, -60], -40, { tip: SW_TIP }),
      // wind-up: raised over the right shoulder, the blade back behind the head
      sword_high: () => SWP({ lean: -6, bob: 4, ht: -4, legs: STANCE }, [-3, -95], 160, { elbow: "fwd", elbow2: "fwd" }),
      // the diagonal cut, contact: arms out at neck height, the blade slanting down into the neck / shoulder (pt "head" = the kill)
      sword_cut_down: () => SWP({ lean: 18, bob: 8, ht: 10, legs: LUNGE }, [22, -88], 20),
      // its follow-through: low across the front, the point near the floor
      sword_cut_follow: () => SWP({ lean: 26, bob: 10, ht: 14, legs: LUNGE }, [16, -48], 70, { tip: SW_TIP }),
      // fight matrix (2026-11-07): the follow-through cut stopped low — the point at a head just over the floor (one coming up)
      sword_cut_low: () => SWP({ lean: 26, bob: 10, ht: 14, legs: LUNGE }, [16, -48], 40, { tip: SW_TIP }),
      // the flat neck cut: wind = blade cocked back level over the rear shoulder, contact = level at neck height
      sword_side_wind: () => SWP({ lean: -4, bob: 4, legs: STANCE }, [-2, -80], 182),
      sword_cut_side: () => SWP({ lean: 14, bob: 8, ht: 6, legs: LUNGE }, [26, -72], -8),
      // the thrust: drawn back at the hip, then the point in under the chin
      sword_thrust_wind: () => SWP({ lean: -2, bob: 5, legs: STANCE }, [2, -68], -2, { tip: SW_TIP }),
      sword_thrust: () => SWP({ lean: 22, bob: 8, ht: 6, legs: LUNGE }, [30, -64], -14, { tip: SW_TIP }),
      // parries: blade up in front ("edge to flat"), blade level over the head
      sword_parry: () => SWP({ lean: 4, bob: 5, ht: -2, legs: STANCE }, [16, -76], -78, { tip: null }),
      sword_parry_high: () => SWP({ lean: 2, bob: 5, ht: -8, legs: STANCE }, [8, -96], -4, { tip: null, elbow: "fwd" }),
      // resting: one hand, the point down by the front foot
      sword_low: () => SWP({ lean: 2, bob: 1, ht: 6, legs: EASY }, [9, -50], 68, { one: true, free: { a: -6, e: 10 }, tip: SW_TIP }),
      // the draw from the back (step draw_sword runs them): hand on the hilt over the shoulder (blade still in, out 0) → the arm
      // high and back, the blade sliding up out of the scabbard (out 0.7) → over the head, point up and back (out 1) → the guard
      sword_draw: () => { const p = { lean: 4, bob: 2, ht: -6, legs: EASY }, G = sheathAt(p); return SWP(p, G.grip, G.aim, { one: true, free: { a: -6, e: 12 }, elbow: "up", out: 0, tip: null }); },
      sword_draw_out: () => { const p = { lean: -4, bob: 2, ht: -10, legs: EASY }; return SWP(p, [-9, -98], sheathAt(p).aim, { one: true, free: { a: -6, e: 12 }, elbow: "fwd", out: 0.7, tip: null }); },
      sword_draw_over: () => SWP({ lean: -2, bob: 3, ht: -6, legs: STANCE }, [5, -97], -120, { one: true, free: { a: 10, e: 30 }, elbow: "fwd", tip: null }),
      // the salute: blade up before the face (helmet), up to the sky, then pointed at someone (arg = aim, default 38 = down)
      sword_salute_face: () => SWP({ lean: 0, ht: -2, legs: [{ a: 4, k: 2 }, { a: -4, k: 1 }] }, [14, -79], -93, { one: true, free: { a: -4, e: 6 }, tip: null }),
      sword_salute_sky: () => SWP({ lean: -4, ht: -16, legs: [{ a: 4, k: 2 }, { a: -4, k: 1 }] }, [5, -98], -84, { one: true, free: { a: -4, e: 6 }, elbow: "fwd", tip: null }),
      sword_salute_point: (arg) => SWP({ lean: 6, ht: 8, legs: [{ a: 8, k: 2 }, { a: -6, k: 1 }] }, [23, -66], arg ?? 38, { one: true, free: { a: -4, e: 6 }, tip: SW_TIP }),
      // raised high overhead in one hand (the Knight on the steps; "you raise your sword")
      sword_raise_high: () => SWP({ lean: -3, ht: -10, legs: [{ a: 10, k: 4 }, { a: -10, k: 2 }] }, [7, -99], -86, { one: true, free: { a: -10, e: 10 }, elbow: "fwd", tip: null }),
      // the Stone: both hands on the hilt at waist height, leaning back (the guard at [17, −48], blade straight down) → pulled out
      // (hands over the head, the point clears a 48-unit stone)
      sword_pull: () => SWP({ lean: -14, bob: 6, ht: 8, legs: legs(16, -20) }, [17, -51], 90, { tip: null }),
      sword_pull_out: () => SWP({ lean: -6, bob: 2, ht: -8, legs: legs(14, -16) }, [15, -93], 90, { elbow: "fwd", tip: null }),
      // the pommel strike (the shackle triggers): raised blade-up, then driven down pommel first (reachTip −9.5 = the pommel)
      sword_pommel_wind: () => SWP({ lean: -6, bob: 4, ht: 8, legs: STANCE }, [9, -95], -92, { elbow: "fwd", tip: -9.5 }),
      sword_pommel_strike: () => SWP({ lean: 24, bob: 12, ht: 16, legs: legs(20, -18) }, [20, -50], -80, { tip: -9.5 }),
      // standing over one lying on its back, the point at the throat (arg = aim, default 66)
      sword_at_throat: (arg) => SWP({ lean: 12, bob: 2, ht: 22, legs: legs(10, -10) }, [16, -56], arg ?? 66, { one: true, free: { a: -20, e: 10 }, tip: SW_TIP }),
      // sitting (chair height), the sword across the knees, the other hand on the flat of the blade (looking at the notches)
      sword_on_knees: () => SWP({ lean: 14, bob: 20, ht: 20, legs: [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }] }, [4, -29], 2, { grip2: 14, tip: null }),
      // folding a replica: crouched, one foot on the blade's middle, both hands pull the hilt up (bend from −30 to −65)
      sword_bend_start: () => SWP({ lean: 40, bob: 26, ht: 20, legs: [{ ik: [29, -3] }, { ik: [-14, 0] }] }, [6, -16], 30, { bend: -30, tip: null }),
      sword_bend: () => SWP({ lean: 40, bob: 26, ht: 20, legs: [{ ik: [29, -3] }, { ik: [-14, 0] }] }, [17.8, -27], 65, { bend: -65, tip: null }),
      // front views (the sword in hand 0 = the figure's RIGHT hand; `_l` / lefty = hand 1, its left)
      sword_ready_front: () => SWP({ view: "front", legs: [{ a: 10, k: 8 }, { a: 10, k: 8 }] }, [-4, -58], -120, { hand: 0, len: 0.85, tip: null }),
      sword_low_front: () => SWP({ view: "front", legs: [{ a: 4, k: 0 }, { a: 4, k: 0 }] }, [-12, -48], 104, { hand: 0, one: true, free: { a: 6, e: 4 }, len: 0.95, tip: null }),
      sword_raise_high_front: () => SWP({ view: "front", ht: -8, legs: [{ a: 6, k: 0 }, { a: 6, k: 0 }] }, [-9, -99], -96, { hand: 0, one: true, free: { a: 10, e: 6 }, tip: null }),
    };
    // sawing at a cable with the edge (both hands, the blade pressed down-forward, pushed and drawn along its length); rate ≈ 1.6
    CYCLE.sword_saw = (ph) => { const a = 18 * D2R, k = 7 * Math.sin(ph * 2 * Math.PI); return SWP({ lean: 20, bob: 8, ht: 18, legs: legs(14, -14) }, [12 + Math.cos(a) * k, -58 + Math.sin(a) * k], 18, { tip: SW_TIP }); };
    SWORD_POSES.sword_saw = () => CYCLE.sword_saw(0);
    Object.assign(POSE, SWORD_POSES);
    // `<pose>_l`: the same pose left-handed (front views: the sword in the other hand; side views look the same)
    for (const k of Object.keys(SWORD_POSES)) POSE[k + "_l"] = (arg) => ({ ...SWORD_POSES[k](arg), lefty: true });
    CYCLE.sword_saw_l = (ph) => ({ ...CYCLE.sword_saw(ph), lefty: true });
    H2_E026SW.POSES = Object.keys(SWORD_POSES);
  }

  // ===== H2-E029 CQB kit ===== (assassin × zombie, the Silver Crown, 2026-11-06 — engine pass A, close quarters)
  // Two hands, two things: `prop2` = what hand 0 holds (drawn by cqbSetProp2 / cqbPlace2 from draw(); the stage passes it in
  // F.cqbSt). Per-hand blade angles: pose field `cqb: { blade: [rel0, rel1] (deg from the forearm), hand (the striking hand),
  // look (head turned back), club (deg: a long gun swung by the barrel), pump }` → joints() copies it to J.cqb (cqbJoints),
  // blendJ blends it (cqbBlend). Knives: combat_knife `short` / `reverse` / `color`; body `knife_sheaths`, `holster`. Poses:
  // twin knives, pistol one / two hands, heave, pulled, the club, the drag walk; cycle `shotgun_pump`. H2.toolTip(J, rt, hand)
  // = the striking point of EITHER hand (a knife along its blade, the club along the gun). Old shots: no field here is set, so
  // every old frame draws the same. Stage side: stage.js "H2-E029 CQB kit". Guide: pipeline/h2/guide/close-quarters.md.
  const CQB_K = { tip: 12.6, short: 0.75, rev: 96, color: "#17181b" };
  // the knife point's distance from the fist (rig units): long 12.6, short ≈ 10
  function cqbKnifeLen(o) { return o && o.short ? +(2.4 + 10.2 * CQB_K.short).toFixed(2) : CQB_K.tip; }
  // pose.cqb → J.cqb (bw = the weight of a pose's own blade angle: 1 in a CQB pose, blended toward 0 into any other pose)
  function cqbJoints(p) {
    const C = p.cqb, o = { hand: C.hand, look: C.look, rev: C.rev };
    if (C.blade) { o.blade = [C.blade[0] ?? null, C.blade[1] ?? null]; o.bw = o.blade.map((v) => (v == null ? 0 : 1)); }
    if (C.club != null) { o.club = C.club + (p.rot || 0); o.clubHand = C.clubHand ?? 1; o.cw = 1; }
    if (C.pump != null) o.pump = C.pump;
    if (C.nz != null) o.nz = C.nz; // motion 32: the fire extinguisher's nozzle held in the free hand (0..1)
    return o;
  }
  function cqbBlend(a, b, u) {
    a = a || {}; b = b || {};
    const o = { hand: u < 0.5 ? a.hand ?? b.hand : b.hand ?? a.hand, look: u < 0.5 ? a.look : b.look, rev: u < 0.5 ? a.rev : b.rev };
    if (a.blade || b.blade) {
      o.blade = [0, 1].map((i) => { const va = a.blade ? a.blade[i] : null, vb = b.blade ? b.blade[i] : null; if (va == null) return vb; if (vb == null) return va; let d = vb - va; while (d > 180) d -= 360; while (d < -180) d += 360; return va + d * u; });
      o.bw = [0, 1].map((i) => lerp(a.bw ? a.bw[i] : 0, b.bw ? b.bw[i] : 0, u));
    }
    if (a.club != null || b.club != null) {
      o.cw = lerp(a.club != null ? a.cw ?? 1 : 0, b.club != null ? b.cw ?? 1 : 0, u); o.clubHand = b.clubHand ?? a.clubHand;
      if (a.club != null && b.club != null) { let d = b.club - a.club; while (d > 180) d -= 360; while (d < -180) d += 360; o.club = a.club + d * u; } else o.club = a.club ?? b.club;
    }
    if (a.pump != null || b.pump != null) o.pump = lerp(a.pump || 0, b.pump || 0, u);
    if (a.nz != null || b.nz != null) o.nz = lerp(a.nz || 0, b.nz || 0, u); // motion 32
    return o;
  }
  // the striking point of a held tool `rt` units out: the club (a long gun held by the barrel) along the gun, a sword along its
  // blade (old rule), a knife along its blade (the pose's per-hand angle), else on along the forearm of `hand` (old rule: hand 1)
  function cqbToolTip(J, rt, hand) {
    const C = J && J.cqb;
    if (!C && hand == null) return toolTip(J, rt);
    if (C && C.club != null && (C.cw ?? 1) >= 0.5 && (hand == null || hand === (C.clubHand ?? 1))) { const h = J.hand[C.clubHand ?? 1], a = C.club * D2R; return [h[0] + Math.cos(a) * rt, h[1] + Math.sin(a) * rt]; }
    if (J.sw && (hand == null || hand === J.sw.hand)) return toolTip(J, rt);
    const i = hand ?? (C && C.hand) ?? 1, h = J.hand[i], e = J.elbow[i];
    let a = Math.atan2(h[1] - e[1], h[0] - e[0]);
    if (C && C.blade && C.blade[i] != null) a += C.blade[i] * (C.bw ? C.bw[i] : 1) * D2R;
    return [h[0] + Math.cos(a) * rt, h[1] + Math.sin(a) * rt];
  }
  // hand 0's prop: its own group just before the head (created the first time a figure takes one: old figures are unchanged)
  function cqbSetProp2(F, prop) {
    if (typeof prop === "string") prop = { type: prop };
    if (prop && !PROPS[prop.type]) throw new Error("H2: unknown prop2 " + prop.type);
    const sig = prop ? JSON.stringify(prop, (k, v) => (k === "hand" || k === "rot" || k === "scale" ? undefined : v)) : null;
    if (F.prop2 && prop && F.prop2.sig === sig) { Object.assign(F.prop2, prop, { hand: 0, sig, g: F.prop2.g }); return; }
    if (!prop && !F.prop2) return;
    if (!F.prop2G) { F.prop2G = el("g", {}); F.g.insertBefore(F.prop2G, F.head); }
    while (F.prop2G.firstChild) F.prop2G.removeChild(F.prop2G.firstChild);
    F.prop2 = prop ? { ...prop, hand: 0, sig, g: el("g", {}, F.prop2G) } : null;
    if (F.prop2) PROPS[prop.type](F.prop2.g, { ...prop, hand: 0 });
  }
  function cqbPlace2(F, J, st) {
    const pr = F.prop2;
    if (!(pr.g.__place && pr.g.__place(J, { ...st, prop: pr }, pr))) {
      const h = J.hand[0], e = J.elbow[0];
      const ang = ((pr.upright ?? PROP_UPRIGHT.has(pr.type)) ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (pr.rot || 0);
      pr.g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(pr.scale || 1)})`);
    }
    if (pr.g.__tick) pr.g.__tick(st.t || 0);
  }
  // the head turned back over the shoulder (step `lookBack: true | tilt deg`, or a pose's cqb.look): the head drawing mirrored
  // about its own centre — the face looks behind while the body faces on; tilt + = looking down behind
  function cqbLookBack(J, st, F) { const v = st.lookBack ?? (F && F.cqbSt && F.cqbSt.lookBack) ?? (J.cqb && J.cqb.look); return v ? v : null; }
  function cqbHeadT(J, v) { return `translate(${P(J.head.c)}) rotate(${n2(-(typeof v === "number" ? v : 0))}) scale(-1,1)`; }
  const H2_E029CQB = { K: CQB_K, knifeLen: cqbKnifeLen };
  {
    // ---- knives: combat_knife `short: true` (≈ 0.75 of the blade), `reverse: true` (icepick grip: the blade out of the little-finger
    // side, ≈ 96° from the forearm), `color` (the assassin's near-black #17181b). A CQB pose may set each hand's blade angle itself
    // (J.cqb.blade): then the knife lies at that angle whatever its grip; else the old placement (along the forearm).
    const knife0 = PROPS.combat_knife;
    // the CQB knife (any of the new options short / reverse / halo): a touch bolder, a bright steel edge, and a pale rim round a
    // dark knife so a black blade still reads over a dark sleeve, a black glove or a night plate (halo: false = none)
    const lum = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return 0.5; const v = parseInt(m[1], 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255; };
    const knifeCQB = (g, o) => {
      const c = o.color || "#3a3f44", k = o.short ? CQB_K.short : 1, T = 2.4 + 10.2 * k;
      const handle = "M-1.4,-3.8 L1.4,-3.8 L1.6,1.2 L-1.6,1.2 Z", guard = "M-2.6,1.2 L2.6,1.2 L2.6,2.4 L-2.6,2.4 Z";
      const blade = `M-1.55,2.4 L1.8,2.4 L1.8,${n2(2.4 + 6.7 * k)} L0.15,${n2(T)} L-1.55,${n2(2.4 + 7.8 * k)} Z`;
      if (o.halo !== false && lum(c) < 0.35) el("path", { d: `${handle} ${guard} ${blade}`, fill: "none", stroke: typeof o.halo === "string" ? o.halo : "#efe9da", "stroke-width": 2.6, "stroke-linejoin": "round", opacity: 0.9 }, g);
      el("path", { d: handle, fill: "#1b1c1e", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: guard, fill: "#2a2c2e", stroke: INK, "stroke-width": 0.6 }, g);
      el("path", { d: blade, fill: c, stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g);
      el("path", { d: `M1.05,3.1 L1.05,${n2(2.4 + 6.5 * k)} L0.2,${n2(T - 1)}`, fill: "none", stroke: "#e3e8ec", "stroke-width": 0.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    };
    PROPS.combat_knife = (g, o) => {
      if (o && (o.short || o.reverse || o.halo)) knifeCQB(g, o); else knife0(g, o);
      g.__place = (J, st, pr) => {
        const cur = pr || o || {}, i = cur.hand ?? 1, C = J.cqb, d0 = cur.reverse ? CQB_K.rev : 0;
        // the pose's blade angle wins (a hook pose turns any knife into the icepick grip), except that a reverse-grip knife keeps its
        // own grip in a pose written for the forward grip (cqb.rev marks the hands whose angle is a reverse-grip one)
        const w = C && C.bw && C.blade && C.blade[i] != null && !(cur.reverse && !(C.rev && C.rev[i])) ? C.bw[i] : 0;
        if (!w && !d0) return false; // the old placement: along the forearm
        const rel = lerp(d0, w ? C.blade[i] : d0, w), h = J.hand[i], e = J.elbow[i];
        const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + rel + (cur.rot || 0);
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
    // ---- long guns: the pump slides (J.cqb.pump, rig units back), and a gun swung as a CLUB (J.cqb.club: both hands on the barrel
    // end, the stock out along the club angle) — wraps the gun's own placement
    const clubWrap = (type) => {
      const make0 = PROPS[type];
      PROPS[type] = (g, o) => {
        make0(g, o);
        const place0 = g.__place;
        g.__place = (J, st, pr) => {
          const C = J.cqb, cur = pr || (st && st.prop) || o || {}, i = cur.hand ?? 1;
          if (C && C.club != null && (C.cw ?? 1) >= 0.5 && i === (C.clubHand ?? 1)) {
            const h = J.hand[i], m = GUN[type].muzzle;
            g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(C.club + 180)}) scale(${n2(cur.scale || 1)}) translate(${n2(-(m[0] - 4))},${n2(-m[1])})`);
            return true;
          }
          const r = place0 ? place0(J, st, pr) : false;
          if (g.__pump) { const k = C && C.pump ? C.pump : 0; if (k || g.__pumpOn) { g.__pump.forEach((e) => (k ? e.setAttribute("transform", `translate(${n2(-k)},0)`) : e.removeAttribute("transform"))); g.__pumpOn = !!k; } }
          return r;
        };
      };
    };
    ["shotgun", "carbine", "marksman"].forEach(clubWrap);
    // pistol `halo: true | "<colour>"`: a pale rim round the black pistol (the assassin's gun over a dark sleeve; draw_pistol sets it)
    const pistol0 = PROPS.pistol;
    PROPS.pistol = (g, o) => {
      if (o && o.halo) el("path", { d: "M-2.6,-5.6 L9.8,-5.6 L9.8,-2.6 L2.6,-2.6 L1.6,4 L-2.8,3.4 L-2.4,-2.6 L-2.6,-2.6 Z", fill: "none", stroke: typeof o.halo === "string" ? o.halo : "#efe9da", "stroke-width": 2.4, "stroke-linejoin": "round", opacity: 0.85 }, g);
      pistol0(g, o);
    };

    // ---- body knife_sheaths { color? (#17181b), short?, reverse? (passed to the drawn knives) }: two black sheaths crossed at the
    // small of the back, a handle toward each hand; a handle is gone while that hand holds a combat_knife (hand 1 = prop, hand 0 =
    // prop2). Side view: a small X behind the lower back; back view: the X across the back, handles out to each hip; front: hidden.
    // cqbSheathGeo(J) → per hand { sheath, handle (path d), grip (the fist on the handle), ang (the blade into the sheath, deg) }
    const QP = (B, pp, dn) => (q) => add(add(B, mul(pp, q[0])), mul(dn, q[1]));
    function cqbSheathGeo(J) {
      if (J.view === "front") return null;
      const u = J.up, pp = [-u[1], u[0]], dn = mul(u, -1), back = J.view === "back";
      const B = back ? lerpP(J.sh, J.hip, 0.82) : add(lerpP(J.sh, J.hip, 0.8), mul(pp, -1.6)), Q = QP(B, pp, dn);
      const ends = back ? [[[-5.6, -1.8], [6.6, 2.8]], [[5.6, -1.8], [-6.6, 2.8]]] : [[[-1.4, 2.6], [-11.4, -3.2]], [[-1.4, -2.8], [-11.4, 3]]];
      return ends.map(([m, t]) => {
        const M = Q(m), T = Q(t), L0 = Math.hypot(T[0] - M[0], T[1] - M[1]) || 1, d = [(T[0] - M[0]) / L0, (T[1] - M[1]) / L0], n = [-d[1], d[0]];
        const at = (s, w) => add(M, add(mul(d, s), mul(n, w)));
        const sheath = `M${P(at(0, -1.25))} L${P(at(0, 1.25))} L${P(at(L0 - 1.2, 0.75))} Q${P(at(L0 + 0.6, 0))} ${P(at(L0 - 1.2, -0.75))} Z`;
        const handle = `M${P(at(-0.4, -1))} L${P(at(-0.4, 1))} L${P(at(-4.6, 0.9))} L${P(at(-4.6, -0.9))} Z`;
        return { sheath, handle, grip: at(-2.4, 0), ang: Math.atan2(d[1], d[0]) / D2R };
      });
    }
    H2_E029CQB.sheathGeo = cqbSheathGeo;
    BODY.knife_sheaths = {
      behind: true,
      // side view: behind the body line; back view: over the garment (list knife_sheaths after the jacket)
      make: (F, a, g) => { const c = a.color || CQB_K.color, front = el("g", {}, F.g), sc = el("g", {}, g), mk = (fill, w) => el("path", { fill, stroke: INK, "stroke-width": w, "stroke-linejoin": "round" }, sc); return { g, front, sc, sh: [mk(c, 0.6), mk(c, 0.6)], hd: [mk("#2e3033", 0.55), mk("#2e3033", 0.55)] }; },
      draw: (o, J, a, st, F) => {
        const G = cqbSheathGeo(J), held = [!!(F && F.prop2 && F.prop2.type === "combat_knife"), !!(F && F.prop && F.prop.type === "combat_knife")];
        const host = J.view === "back" ? o.front : o.g; if (o.sc.parentNode !== host) host.appendChild(o.sc);
        for (const i of [0, 1]) { o.sh[i].setAttribute("d", G ? G[i].sheath : ""); o.hd[i].setAttribute("d", G && !held[i] ? G[i].handle : ""); }
      },
    };
    // ---- body holster { side?: "right", color? (#17181b) }: a black holster on the hip with the pistol grip showing; empty while a
    // hand holds a pistol. Side view: on the near hip, the grip up and back; front: the figure's right hip = screen left (face 1).
    function cqbHolsterGeo(J, a) {
      const u = J.up, pp = [-u[1], u[0]], dn = mul(u, -1), sR = a && a.side === "left" ? -1 : 1, v = J.view;
      const M = v === "front" ? add(add(J.hip, mul(pp, -7.2 * sR)), mul(u, 2.6)) : v === "back" ? add(add(J.hip, mul(pp, 7.2 * sR)), mul(u, 2.6)) : add(add(J.hip, mul(u, 2.6)), mul(pp, -1.4));
      const Q = QP(M, pp, dn), poly = (pts) => "M" + pts.map((q) => P(Q(q))).join(" L") + " Z", side = v !== "front" && v !== "back";
      return side
        ? { pouch: poly([[-2.1, 0], [2.2, 0], [1.9, 9.4], [-0.6, 10.6], [-1.7, 9.2]]), clip: poly([[-2.5, -0.6], [2.6, -0.6], [2.6, 1.2], [-2.5, 1.2]]), grip: poly([[-1.6, 0.2], [1.5, 0.2], [0.2, -4.6], [-2.9, -5.3]]), hand: Q([-0.9, -2.8]) }
        : { pouch: poly([[-1.7, 0], [1.7, 0], [1.4, 8.4], [-1.4, 8.4]]), clip: poly([[-2, -0.6], [2, -0.6], [2, 1], [-2, 1]]), grip: poly([[-1.2, 0.2], [1.2, 0.2], [1, -4], [-1.4, -4.2]]), hand: Q([0, -2.4]) };
    }
    H2_E029CQB.holsterGeo = cqbHolsterGeo;
    BODY.holster = {
      over: true,
      make: (F, a, g) => { const c = a.color || CQB_K.color; return { grip: el("path", { fill: "#2c2e30", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g), pouch: el("path", { fill: c, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g), clip: el("path", { fill: c, stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g) }; },
      draw: (o, J, a, st, F) => {
        const G = cqbHolsterGeo(J, a), held = !!(F && ((F.prop && F.prop.type === "pistol") || (F.prop2 && F.prop2.type === "pistol")));
        o.pouch.setAttribute("d", G.pouch); o.clip.setAttribute("d", G.clip); o.grip.setAttribute("d", held ? "" : G.grip);
      },
    };

    // ---- poses (side view facing right; limb 0 = the LEAD hand (front foot side), limb 1 = the REAR hand; both shoulders are the
    // same point in profile, so a `_l` / `_r` pair differs in which hand (and knife) strikes)
    const armTo = (p, i, T, elbow) => {
      const J0 = joints({ ...p, arms: undefined, cqb: undefined }), side = (p.view || "side") === "side", sg = side ? 1 : i === 0 ? -1 : 1;
      const [e, h] = ik(J0.sh, T, L.upper, L.lower, elbow || (side ? "down" : i === 0 ? "left" : "right"));
      const a = Math.atan2(e[0] - J0.sh[0], e[1] - J0.sh[1]) / D2R, f = Math.atan2(h[0] - e[0], h[1] - e[1]) / D2R;
      return { a: sg * a, e: sg * (f - a) };
    };
    // an arm along a gun angle (aim: deg, 0 = level forward, + = down, 180 = back; the elbow sags `bend` deg below the line)
    const aimArm = (aim, bend) => { const s = Math.cos(aim * D2R) >= 0 ? 1 : -1, e = (bend ?? 8) * s; return { a: 90 - aim - e, e }; };
    // a CQB pose: p = the body (lean, bob, ht, legs, view); arms[i] = { T: [x, y] fist (IK), elbow? } | { aim, bend? } | { a, e }
    // | null (a loose default), each + blade (the knife's direction, deg like aim) when that hand's knife must point somewhere;
    // o = { hand (the striking hand), tip (reachTip: the blade point = 12.6), look (head turned back), club, gunFree }
    const DEF = [{ a: 18, e: 40 }, { a: 8, e: 44 }];
    const QPose = (p, arms, o) => {
      o = o || {};
      const A = arms.map((x, i) => (!x ? DEF[i] : x.T ? armTo(p, i, x.T, x.elbow) : x.aim != null ? aimArm(x.aim, x.bend) : { a: x.a, e: x.e }));
      const out = { ...p, arms: A }, J = joints(out);
      const fa = (i) => Math.atan2(J.hand[i][1] - J.elbow[i][1], J.hand[i][0] - J.elbow[i][0]) / D2R;
      const blade = arms.map((x, i) => { if (!x || x.blade == null) return null; let d = x.blade - fa(i); while (d > 180) d -= 360; while (d < -180) d += 360; return +d.toFixed(2); });
      out.cqb = { blade, hand: o.hand, look: o.look, rev: o.rev };
      if (o.club != null) { out.cqb.club = o.club; out.cqb.clubHand = 1; }
      if (o.tip != null) out.reachTip = o.tip;
      if (o.gunFree) out.gunFree = true;
      return out;
    };
    const legs = (f, r, k) => [{ ik: [f, 0] }, { ik: [r, 0], ...(k || {}) }];
    const STN = legs(15, -17), LNG = legs(26, -24), WIDE = legs(19, -20), EASY = [{ a: 6, k: 2 }, { a: -5, k: 1 }];
    const KT = CQB_K.tip;
    // the twin-knife guard and the two-hand blows, written for the LEAD hand (`_l` = hand 0); `_r` = the same blow with the rear
    // hand (arms and blade angles swapped). L = [arm of the striking hand, arm of the other hand]
    const BLOWS = {
      // straight stab at head height (temple / eye): the kill. Wind = the striking fist drawn back to the chest
      blade_thrust_wind: [{ lean: 6, bob: 8, ht: 2, legs: STN }, { T: [7, -63], blade: -12 }, { T: [17, -67], blade: -55 }, { tip: KT }],
      blade_thrust: [{ lean: 20, bob: 9, ht: 4, legs: LNG }, { T: [30, -81.5], blade: -20 }, { T: [11, -59], blade: -50 }, { tip: KT }], // the point at the eye line (head centre ±2 on contact)
      // reverse-grip hammer stab round into the side of the head: the fist raised high and back, the blade out of the little-finger
      // side → driven down-forward into the temple
      blade_hook_wind: [{ lean: -4, bob: 7, ht: -6, legs: STN }, { T: [-4, -98], elbow: "fwd", blade: -28 }, { T: [17, -64], blade: -50 }, { tip: KT, rev: true }],
      blade_hook: [{ lean: 20, bob: 7, ht: 9, legs: legs(23, -22) }, { T: [24.5, -88.5], elbow: "fwd", blade: 24 }, { T: [9, -60], blade: -45 }, { tip: KT, rev: true }], // into the temple
      // upward under the chin, very close: the fist low at the belt → driven up
      blade_up_wind: [{ lean: 8, bob: 10, ht: 4, legs: STN }, { T: [10, -50], blade: -40 }, { T: [17, -68], blade: -55 }, { tip: KT }],
      blade_up: [{ lean: 12, bob: 8, ht: 2, legs: WIDE }, { T: [22, -67], blade: -72 }, { T: [9, -60], blade: -40 }, { tip: KT }],
      // flat backhand cut at head height: the fist across to the rear shoulder, the blade back → swept out level
      blade_slash_wind: [{ lean: 2, bob: 7, ht: 0, legs: STN }, { T: [-7, -69], elbow: "fwd", blade: 172 }, { T: [14, -62], blade: -50 }, { tip: KT }],
      blade_slash: [{ lean: 16, bob: 8, ht: 4, legs: LNG }, { T: [28, -84], blade: -10 }, { T: [8, -60], blade: -40 }, { tip: KT }], // across the eyes
      // down at one on the ground / crawling / climbing at your feet
      blade_low_wind: [{ lean: 24, bob: 16, ht: 12, legs: [{ ik: [16, 0] }, { ik: [-18, 0] }] }, { T: [16, -62], blade: 40 }, { T: [12, -48], blade: -20 }, { tip: KT }],
      blade_low: [{ lean: 44, bob: 27, ht: 18, legs: [{ ik: [15, 0], bend: "fwd" }, { ik: [-17, 0], bend: "fwd" }] }, { T: [31, -14], elbow: "back", blade: 74 }, { T: [17, -26], elbow: "back", blade: 30 }, { tip: KT }],
    };
    const twin = {};
    for (const [k, [p, sA, oA, o]] of Object.entries(BLOWS)) {
      const isWind = k.endsWith("_wind"), base = isWind ? k.slice(0, -5) : k;
      twin[`${base}_l${isWind ? "_wind" : ""}`] = () => QPose(p, [sA, oA], { ...o, hand: 0, rev: o.rev ? [true, false] : undefined });
      twin[`${base}_r${isWind ? "_wind" : ""}`] = () => QPose(p, [oA, sA], { ...o, hand: 1, rev: o.rev ? [false, true] : undefined });
    }
    Object.assign(twin, {
      // low fighting stance: lead blade forward at chest height, rear blade raised by the cheek
      twin_guard: () => QPose({ lean: 14, bob: 7, ht: 2, legs: STN }, [{ T: [21, -61], blade: -18 }, { T: [15, -68], blade: -58 }]),
      // front view: both blades out low and wide (hand 0 = screen left)
      twin_guard_front: () => QPose({ view: "front", bob: 7, legs: [{ a: 15, k: 18 }, { a: 15, k: 18 }] }, [{ T: [-17, -49], blade: -128 }, { T: [17, -49], blade: -52 }]),
      // the lead forearm braced across a zombie's throat / chest at arm's length, its blade in it (pair with grip: { actor, at:
      // "neck", hand: 0 }); the rear arm free (an `arm1` pistol layer, a stab)
      blade_brace_l: () => QPose({ lean: 16, bob: 7, ht: 4, legs: legs(22, -21) }, [{ T: [24, -73], blade: -22 }, { T: [9, -57], blade: 30 }], { hand: 0 }),
      blade_brace_r: () => QPose({ lean: 16, bob: 7, ht: 4, legs: legs(22, -21) }, [{ T: [9, -57], blade: 30 }, { T: [24, -73], blade: -22 }], { hand: 1 }),
      // both forearms crossed high, catching a lunger at the neck (the blades make an X over the fists)
      blade_cross: () => QPose({ lean: 8, bob: 6, ht: -4, legs: legs(16, -18) }, [{ T: [21, -83], blade: -62 }, { T: [19, -86], elbow: "fwd", blade: -122 }], { tip: KT, hand: 0 }),
      // mid-turn between targets on both sides (front view, both blades out wide and up at shoulder height): a mirror-symmetric shape,
      // so the facing flip in the middle of the turn shows no arm swap (~0.15 s between a blow one way and the next)
      twin_turn: () => QPose({ view: "front", bob: 9, legs: [{ a: 15, k: 18 }, { a: 15, k: 18 }] }, [{ T: [-19, -64], blade: -112 }, { T: [19, -64], blade: -68 }]),
      // the held "blades high and low" beat (front view, not mirror-symmetric: never across a facing flip)
      twin_turn_wide: () => QPose({ view: "front", bob: 9, ht: -2, legs: [{ a: 17, k: 20 }, { a: 11, k: 12 }] }, [{ T: [-21, -86], blade: -146 }, { T: [21, -45], blade: 34 }]),
    });
    // both hands behind at the sheath handles (the knives appear there: step draw_knives)
    twin.knife_draw_both = () => {
      const p = { lean: 9, bob: 3, ht: 3, legs: EASY }, G = cqbSheathGeo(joints({ ...p, arms: undefined }));
      return QPose(p, [{ T: G[0].grip, elbow: "down", blade: G[0].ang }, { T: G[1].grip, elbow: "down", blade: G[1].ang }]);
    };
    // the hand at the holster grip (step draw_pistol / holster_pistol run it as an arm layer)
    twin.holster_reach = () => { const p = { lean: 6, bob: 2, ht: 4, legs: EASY }, G = cqbHolsterGeo(joints({ ...p, arms: undefined }), {}); return QPose(p, [{ a: 20, e: 40 }, { T: G.hand, elbow: "back" }]); };
    // pistol in one hand (the arm straight along the gun; arg = aim, deg: 0 level, + down, 180 back), the other arm free
    twin.pistol_aim = (arg) => QPose({ lean: 4, bob: 2, ht: 2, legs: legs(11, -13) }, [{ a: 22, e: 46 }, { aim: arg ?? 0 }]);
    // torso forward, the arm back over the shoulder, the head turned back (arg aim, default 182 = back, a touch up)
    twin.pistol_aim_back = (arg) => QPose({ lean: 8, bob: 4, ht: 2, legs: legs(14, -14) }, [{ T: [19, -62], blade: -18 }, { aim: arg ?? 182 }], { look: true });
    // bent arm, the muzzle at arm's length under a chin (arg aim, default −32)
    twin.pistol_point_blank = (arg) => QPose({ lean: 10, bob: 3, ht: 4, legs: legs(14, -14) }, [{ a: 30, e: 40 }, { aim: arg ?? -32, bend: 62 }]);
    // ready, the muzzle down; the empty click (the wrist jerked up a touch)
    twin.pistol_low = () => QPose({ lean: 4, bob: 1, ht: 4, legs: EASY }, [{ T: [19, -63], blade: -18 }, { aim: 58, bend: 14 }]);
    twin.pistol_click = (arg) => QPose({ lean: 3, bob: 2, ht: 0, legs: legs(11, -13) }, [{ a: 22, e: 46 }, { aim: (arg ?? 0) - 9, bend: 12 }]);
    // both hands, shooter's stance (only while hand 0 is empty): the support hand cupped under the trigger hand
    twin.pistol_aim2 = (arg) => { const p = { lean: 6, bob: 3, ht: 3, legs: legs(13, -14) }, b = QPose(p, [null, { aim: arg ?? 0 }]), J = joints(b), h = J.hand[1], a = (arg ?? 0) * D2R; return QPose(p, [{ T: [h[0] - 2.2 * Math.cos(a) - 1.6 * Math.sin(a), h[1] - 2.2 * Math.sin(a) + 1.6 * Math.cos(a)] }, { aim: arg ?? 0 }]); };
    // throwing a body over a rail: arms thrown up and forward (step throw_over); a victim dragged by a grip: leaning back away from
    // it, heels skidding, both hands clawing at the gripping arm
    twin.heave = () => QPose({ lean: -4, bob: 2, ht: -12, legs: legs(15, -11) }, [{ T: [15, -96], elbow: "fwd" }, { T: [12, -98], elbow: "fwd" }]);
    twin.pulled = () => QPose({ lean: -22, bob: 5, ht: 8, legs: [{ ik: [25, 0] }, { ik: [7, 0] }] }, [{ T: [15, -65] }, { T: [17, -60] }]);
    // a long gun swung like a club / bat: both hands on the barrel end, the stock out (reachTip 40 = by the butt; shotgun / carbine)
    twin.gun_club_wind = () => QPose({ lean: -6, bob: 5, ht: -4, legs: legs(14, -19) }, [{ T: [-2, -88], elbow: "fwd" }, { T: [-4, -91], elbow: "fwd" }], { club: -128, gunFree: true, tip: 40, hand: 1 });
    twin.gun_club = () => QPose({ lean: 20, bob: 7, ht: 6, legs: legs(26, -22) }, [{ T: [16, -77] }, { T: [20, -78] }], { club: -8, gunFree: true, tip: 40, hand: 1 });
    // fight variety (motion 8): the club swung DOWN onto the head from above (an overhead chop with the gun, the barrel's end
    // landing level with the club's) and swung UP from the hip (a rising swing) — same reach and height as gun_club
    twin.gun_club_down = () => QPose({ lean: 24, bob: 8, ht: 10, legs: legs(26, -22) }, [{ T: [14, -90] }, { T: [18, -92] }], { club: 14, gunFree: true, tip: 40, hand: 1 });
    twin.gun_club_down_wind = () => QPose({ lean: -10, bob: 4, ht: -8, legs: legs(14, -19) }, [{ T: [0, -96], elbow: "fwd" }, { T: [-2, -99], elbow: "fwd" }], { club: -100, gunFree: true, tip: 40, hand: 1 });
    twin.gun_club_up = () => QPose({ lean: 16, bob: 8, ht: 2, legs: legs(26, -22) }, [{ T: [20, -66] }, { T: [24, -68] }], { club: -26, gunFree: true, tip: 40, hand: 1 });
    twin.gun_club_up_wind = () => QPose({ lean: 6, bob: 10, ht: 4, legs: legs(14, -19) }, [{ T: [-6, -50] }, { T: [-4, -52] }], { club: 150, gunFree: true, tip: 40, hand: 1 });
    // the end shapes of a body tumbling / falling (stage tumble / fall_off): tucked, then straight (lie_back without its turn)
    twin.cqb_ball = () => ({ lean: 34, bob: 22, ht: 20, legs: [{ a: 104, k: 128 }, { a: 90, k: 118 }], arms: [{ a: 74, e: 72 }, { a: 56, e: 84 }] });
    twin.cqb_flat = () => ({ lean: 0, legs: [{ a: 2, k: 0 }, { a: -2, k: 0 }], arms: [{ a: 10, e: 4 }, { a: -10, e: 4 }] });
    // prone with the scoped rifle resting on a low rail / kerb ahead: the chest propped higher than aim_prone, the handguard ≈ 100 units
    // ahead of the feet and ≈ 10 units up (put the rail top there: x + face·100·s, y − 9·s), the support hand on it
    twin.aim_prone_rail = () => ({ ...POSE.aim_prone(), lean: -34, ht: -80, arms: [{ a: 150, e: 10 }, { ik: [-6, -80], elbow: "fwd" }] });
    Object.assign(POSE, twin);
    // the short-knife twin of every blade blow (reachTip ≈ 10): the stage swaps a blow to it when the striking hand's knife is short
    for (const k of Object.keys(twin)) { const f = twin[k]; if (f().reachTip === KT && !k.endsWith("_wind")) POSE[k + "__short"] = (arg) => ({ ...f(arg), reachTip: cqbKnifeLen({ short: true }) }); }
    // walking backward while dragging (go cycle; the hands are on the body by the stage `grip`): the walk legs played backward
    CYCLE.cqb_drag = (ph) => { const w = CYCLE.walk(-ph, { swing: 16, knee: 22 }), d = POSE.drag_back(); return { ...d, bob: d.bob + w.bob, legs: w.legs }; };
    // racking a shotgun (rate ≈ 1 / 0.35 s; c.base = the gun pose it starts and ends in): the support hand slides the fore-end
    // back 5 units and forward again
    CYCLE.shotgun_pump = (ph, c) => {
      const k = Math.sin(clamp01(ph) * Math.PI), b = poseOf0((c && c.base) || "aim"), g2 = Array.isArray(b.grip2) ? b.grip2 : [15, -2];
      return { ...b, grip2: [g2[0] - 5 * k, g2[1]], cqb: { ...(b.cqb || {}), pump: 5 * k } };
    };
    const poseOf0 = (n) => (typeof n === "object" && n ? (n.base ? { ...(POSE[n.base] ? POSE[n.base](n.aim) : {}), ...(typeof n.aim === "number" ? { aim: n.aim } : {}) } : n) : POSE[n] ? POSE[n]() : POSE.aim());
    H2_E029CQB.POSES = Object.keys(twin);
    H2_E029CQB.cqbPose = QPose;
  }

  // ---------------------------------------------------------------- H2-E027 cast items (F1 driver, Elmport Motor Hall, 2026-11-03)
  // ── H2-E027 cast items ──  (guide: H2_SHOT_GUIDE "Cast items (H2-E027)")
  // Hair: dutch_plait (women's set v2 — Nina: hair pulled back into ONE raised plait that runs over the crown from the brow to the
  // nape — a ridge of braid lobes on the head outline — and hangs on as one thick plait down the back to the waist), long_dreads
  // (men's: long locks hanging to the shoulders — the courier, under his bike helmet), comb_over (men's: a thin sheet of hair combed
  // over the dome from a low side parting + a fringe round the back — the first buyer). Headwear: race_helmet (a gold full-face
  // racing helmet, a narrow dark visor at the eyes, a small rear spoiler; `up: true` = the visor raised onto the brow, the eyes show
  // through the port), headset (Leo: a black band over the head, one ear cup, a boom mic to the mouth). Body: race_suit (one-piece
  // racing suit: sleeves to the wrist, legs to the ankle, a small stand collar; one solid colour, no patches), trousers (plain
  // full-length trousers), laser_strap (Nina's orange laser measure on a strap across the body, hanging at the hip; `laser: false` =
  // only the strap, the measure is in her hand), flag_belt (Hugo's green flag rolled on its short pole, tucked in the belt at the
  // back of the hip), bow_tie `loose: true` (an untied bow tie: two ribbon ends hanging from the collar). Props: race_helmet (held by
  // the chin edge, dome away from the fist — swung / rammed / held up; `up`; `hold: "arm"` = carried under the arm against the hip,
  // upright, visor forward: pose helmet_carry), laser_measure (along the forearm, lens at the far end; `on: true` = a red dot at the
  // lens; beam origin for stage objects = H2.toolTip(J, H2.LASER.tip)), gas_lance (steel wand from the gas rig, hose trailing back),
  // green_flag (short pole + green cloth near the tip, the cloth ripples on the figure clock; `furl: true` = rolled on the pole),
  // water_crate (a blue crate of six water bottles, both hands), bar_box (an open cardboard box of energy bars, both hands),
  // wing_mirror (a car wing mirror twisted off by its stalk; mirror face class h2-mirror), tweezers, wheelchair (free floor prop,
  // origin = the floor under the seat front, facing right; sit an actor with sit_chair at x −1). Poses: drive / drive_brace (seated,
  // both hands on a wheel ahead of the chest), helmet_carry, laser_aim, lance_aim, push_car, shake_hand, rail_lean, rail_hang,
  // drag_back, sit_bucket, mirror_up, flag_low; cycles chain_pull (hand over hand down a hanging chain), winch (turning a wall
  // winch wheel at chest height), flag_wave (the flag overhead, side to side).
  const H2_E027 = { LASER: { tip: 6.8 } };
  {
    const lobes = (cx, cy, r, a0, a1, n, kr) => { let d = ""; for (let k = 1; k <= n; k++) { const a = (a0 + (a1 - a0) * (k / n)) * D2R, p = [cx + r * Math.cos(a), cy + r * Math.sin(a)], ch = (Math.abs(a1 - a0) * D2R / n) * r; d += ` A${n2(ch * (kr || 0.6))},${n2(ch * (kr || 0.6))} 0 0,1 ${P(p)}`; } return d; };
    const onC = (cx, cy, r, a) => [cx + r * Math.cos(a * D2R), cy + r * Math.sin(a * D2R)];
    const chev = (cx, cy, r, a0, a1, n, k) => { let d = ""; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n), p = onC(cx, cy, r, a), q = onC(cx, cy, r - (k || 2.2), a); d += ` M${P(p)} L${P(q)}`; } return d; };
    // ---- dutch_plait: the crown ridge (side: lobes along the top of the head outline, 170° → 318°) + one long thick plait
    {
      const sd = braid([-9.4, 2.2], [-5.0, 8.0], [-9.8, 13], [-9.2, 25], [-7.6, 40], 3.3, 2.25, 8);
      const bk = braid([-3.6, 9.33], [3.6, 9.33], [0.8, 15.4], [-0.8, 27], [0.2, 40.6], 3.4, 2.3, 8);
      const RC = [0, -0.6], RR = 12.3, A0 = 198, A1 = 316, NL = 6;
      const start = onC(RC[0], RC[1], RR, A0), end = onC(RC[0], RC[1], RR, A1), inA = (a) => P(onC(RC[0], RC[1], RR - 2.7, a));
      HAIR.dutch_plait = {
        side: `M-9.8,2 C-11.2,0.6 -11.9,-2 ${P(start)}` + lobes(RC[0], RC[1], RR, A0, A1, NL, 1.05) + ` C${P(add(end, [1.6, 1.6]))} 10.9,-5.6 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.6 -4.6,-3 C-5.4,-0.6 -6.2,2.2 -7.4,6.2 A10,10 0 0,1 -9.8,2 Z`,
        front: "M-9.8,2.4 C-11.8,-6.4 -7.6,-12.4 -3.3,-12.9 C-3.3,-14.4 -1.8,-15.2 0,-15.2 C1.8,-15.2 3.3,-14.4 3.3,-12.9 C7.6,-12.4 11.8,-6.4 9.8,2.4 C9.4,-1.6 8.4,-4.8 6,-6.4 C4.6,-7.2 3.2,-7.6 2.2,-7.7 L0,-8.6 L-2.2,-7.7 C-3.2,-7.6 -4.6,-7.2 -6,-6.4 C-8.4,-4.8 -9.4,-1.6 -9.8,2.4 Z",
        back: "M-10,1 C-11,-8 -7,-12.4 -3.3,-12.9 C-3.3,-14.4 -1.8,-15.2 0,-15.2 C1.8,-15.2 3.3,-14.4 3.3,-12.9 C7,-12.4 11,-8 10,1 A10,10 0 0,1 3.6,9.33" + bk.d + " A10,10 0 0,1 -10,1 Z",
        under: { side: `M${P([-5.0, 8.0])}` + sd.d + " Z", front: "", back: "" },
        lines: {
          side: chev(RC[0], RC[1], RR, A0 + (A1 - A0) / NL, A1 - (A1 - A0) / NL, NL - 2, 2.7) + ` M${inA(A0 + 2)} A${RR - 2.7},${RR - 2.7} 0 0,1 ${inA(A1 - 4)}` + " M5,-11.4 C1.4,-10.6 -2,-8.8 -4,-5.6 M8.6,-8.4 C4.6,-9.2 0.4,-8.4 -2.4,-6.4",
          front: "M-2.8,-8.2 L-3.2,-13 M2.8,-8.2 L3.2,-13 M-2.6,-9.6 L0,-11.2 L2.6,-9.6 M-2.8,-11.8 L0,-13.4 L2.8,-11.8 M-6.4,-10.4 C-4.6,-9 -3.6,-8.4 -2.8,-8.2 M6.4,-10.4 C4.6,-9 3.6,-8.4 2.8,-8.2",
          back: "M-2.8,8.8 L-3.2,-13 M2.8,8.8 L3.2,-13 M-2.6,-11.4 L0,-9.8 L2.6,-11.4 M-2.8,-7 L0,-5.4 L2.8,-7 M-2.8,-2.6 L0,-1 L2.8,-2.6 M-2.8,1.8 L0,3.4 L2.8,1.8 M-2.8,6 L0,7.6 L2.8,6 M-6.6,-10 C-5.4,-4 -4.4,2 -3.4,8.2 M6.6,-10 C5.4,-4 4.4,2 3.4,8.2" + bk.lines,
        },
        tip: { side: [-7.4, 44], back: [0.2, 44.6], front: [0, 26] },
      };
      HAIR.dutch_plait.underLines = { side: sd.lines };
    }
    // ---- long_dreads: a scalloped cap (lock ends at the hairline) + locks hanging to the shoulders (under mass: separate
    // capsules, each outlined — they read as single dreads below a helmet)
    {
      const cap = (a, b, w) => { const v = sub(b, a), l = Math.hypot(v[0], v[1]) || 1, nn = mul([-v[1] / l, v[0] / l], w / 2), r = n2(w / 2); return ` M${P(add(a, nn))} L${P(add(b, nn))} A${r},${r} 0 0,1 ${P(sub(b, nn))} L${P(sub(a, nn))} A${r},${r} 0 0,1 ${P(add(a, nn))} Z`; };
      const many = (list, w) => list.map(([a, b]) => cap(a, b, w)).join("");
      HAIR.long_dreads = {
        side: HAIR.dreads_up.side.split(" M")[0],
        front: HAIR.dreads_up.front.split(" M")[0],
        back: "M-10.6,2.4 C-11.6,-9 -5.6,-12.4 0,-12.4 C5.6,-12.4 11.6,-9 10.6,2.4 C6.6,4 -6.6,4 -10.6,2.4 Z",
        under: {
          side: many([[[-9.6, -2], [-13.4, 19]], [[-8.4, 1], [-11, 22.6]], [[-6.6, 3.6], [-8.4, 21]], [[-10.4, -5.4], [-15.2, 13.6]], [[-4.6, 5.2], [-5.6, 17.4]]], 3),
          front: many([[[-8.6, -3], [-11.6, 17.4]], [[-10.2, -5.6], [-13.8, 13.4]], [[-7, 0], [-9, 19.6]], [[8.6, -3], [11.6, 17.4]], [[10.2, -5.6], [13.8, 13.4]], [[7, 0], [9, 19.6]]], 3),
          back: many([[[-8.6, -2], [-12.6, 19]], [[-5.4, 0], [-6.8, 22.4]], [[-1.8, 1], [-2, 23.4]], [[1.8, 1], [2, 23.4]], [[5.4, 0], [6.8, 22.4]], [[8.6, -2], [12.6, 19]]], 3.2),
        },
        lines: HAIR.dreads_up.lines ? { side: "M-6,-8 L-5.4,-11 M-2,-9 L-1.6,-11.8 M2,-9.2 L2.2,-11.8 M6,-8 L6.2,-10.8", front: "M-6,-8 L-5.6,-11 M-2,-9 L-1.8,-11.8 M2,-9 L1.8,-11.8 M6,-8 L5.6,-11", back: "M-7,0 L-6,-10 M-3.4,1 L-2.6,-11 M0,1.4 L0,-11.6 M3.4,1 L2.6,-11 M7,0 L6,-10" } : undefined,
      };
    }
    // ---- comb_over: the fringe round the back (side: behind the ear) + a thin sheet combed over the dome from a low parting
    HAIR.comb_over = {
      side: "M-10,0.2 C-11,-2.6 -10.8,-5.4 -9.6,-7.2 C-7.6,-6.2 -6.2,-3.8 -5.8,-1 C-5.4,1.8 -5.8,4.4 -7,6.6 A10,10 0 0,1 -10,0.2 Z M-6.8,-7.2 C-4.2,-11.6 2,-12.6 7.8,-8.6 C8.6,-8 8.8,-7.2 8.4,-6.6 C3.8,-9.2 -2.2,-9.4 -6.8,-7.2 Z",
      front: "M-9.4,-4.4 C-8.6,-10.4 -3,-12.2 2,-11.8 C6.4,-11.4 9.6,-9 9.8,-6.2 C6,-8.6 1.6,-9.6 -3.4,-8.6 C-6,-8 -8,-6.6 -9.4,-4.4 Z M-10.2,-3.2 C-11.6,-0.6 -11.4,2.4 -10,4.8 C-9,2.6 -8.6,0 -8.8,-2.4 Z M10.2,-3.2 C11.6,-0.6 11.4,2.4 10,4.8 C9,2.6 8.6,0 8.8,-2.4 Z",
      back: "M-10.2,-1 C-10.6,3 -8,7.6 0,8.4 C8,7.6 10.6,3 10.2,-1 C8.6,1.6 5,3.4 0,3.6 C-5,3.4 -8.6,1.6 -10.2,-1 Z M-8.8,-6.4 C-6,-11.6 4,-12.6 9.4,-7 C5,-9.4 -3,-9.6 -8.8,-6.4 Z",
      lines: { side: "M-5.4,-8.4 C-1.6,-10.6 3,-10.8 7,-8.4 M-3.6,-9.6 C-0.4,-11.4 3.6,-11.2 6.6,-9.4 M-6,-7.9 C-2.6,-9.6 2,-10 7.6,-7.6 M-8.6,-3.8 C-8.2,-1.6 -8.2,1 -8.8,3", front: "M-7.6,-7.4 C-4,-10.4 2.6,-11 7.6,-8.4 M-8.4,-5.8 C-5,-8.8 2,-9.8 8.8,-7.4 M-6,-9.8 C-2.4,-11.4 3,-11.2 6.8,-9.6", back: "M-6,3.6 C-3,5.6 3,5.6 6,3.6 M-7,-8.2 C-3,-10.6 4,-10.8 8,-8.2" },
    };
    // ---- the gold racing helmet: { type: "race_helmet", color?: gold, visor?: dark smoke, up?: true }
    const RH_SIDE = "M-12.2,6.4 C-13.8,-5.2 -7.8,-14.6 0.4,-14.6 C8.2,-14.6 13.6,-9.6 13.8,-2.4 C14,1.6 13.4,5.4 11.6,8.6 C10.8,10.2 9,11 7,11.2 C2.6,11.6 -3.4,11.4 -7.2,10.6 C-9.8,10 -11.6,8.6 -12.2,6.4 Z";
    const RH_FRONT = "M-13,6.2 C-14.4,-6.6 -8,-15.2 0,-15.2 C8,-15.2 14.4,-6.6 13,6.2 C12.2,10 7.6,12.2 0,12.2 C-7.6,12.2 -12.2,10 -13,6.2 Z";
    const RH_BACK = "M-13.2,6.6 C-14.4,-6.6 -8,-15.2 0,-15.2 C8,-15.2 14.4,-6.6 13.2,6.6 C7.6,10.2 -7.6,10.2 -13.2,6.6 Z";
    const RH_PORT_S = " M0.6,-5.6 C4.6,-6.4 10,-6 13,-4.8 C13.4,-2.6 13.3,-0.4 12.9,1.2 C9.4,2 4.8,2 0.8,1.2 C0.1,-1 0.1,-3.4 0.6,-5.6 Z";
    const RH_PORT_F = " M-8.8,-5.4 C-4.4,-6.6 4.4,-6.6 8.8,-5.4 C9.3,-3 9.3,-0.4 8.8,1.4 C4.4,2.4 -4.4,2.4 -8.8,1.4 C-9.3,-0.4 -9.3,-3 -8.8,-5.4 Z";
    HEADWEAR.race_helmet = {
      fill: "#d9a91e", strokeW: 1.4, bandKey: "visor", bandFill: "#1f262e", bandW: 1.1, peakFill: "#a87c10",
      side: RH_SIDE, front: RH_FRONT, back: RH_BACK,
      band: {
        side: "M0.2,-6.2 C4.6,-7 10.4,-6.6 13.6,-5.2 C14.1,-2.8 14,-0.4 13.5,1.4 C9.8,2.2 4.6,2.2 0.4,1.4 C-0.4,-1 -0.4,-3.8 0.2,-6.2 Z",
        front: "M-9.4,-6 C-4.6,-7.4 4.6,-7.4 9.4,-6 C10,-3.4 10,-0.6 9.4,1.6 C4.6,2.8 -4.6,2.8 -9.4,1.6 C-10,-0.6 -10,-3.4 -9.4,-6 Z",
        back: "",
      },
      // the small rear spoiler (darker gold)
      peak: { side: "M-5.4,-13.9 L-10.6,-10.4 L-12.5,-11.8 L-7.6,-15.3 Z", front: "M-4.2,-14.9 L4.2,-14.9 L3.4,-16.6 L-3.4,-16.6 Z", back: "M-5.8,-14.6 L5.8,-14.6 L4.8,-16.8 L-4.8,-16.8 Z" },
      // gloss: a glint on the visor and two on the gold shell
      peakHi: { side: "M3.6,-5 L9.6,-4.6 M-5.6,-12 C-2.6,-13.6 1.4,-13.8 4.8,-12.8 M-10.6,1.6 C-10.8,-1.2 -10.4,-3.6 -9.4,-5.6", front: "M-6.6,-5.4 L-2,-5.9 M-6,-12.8 C-2.6,-14 2.6,-14 6,-12.8", back: "M-6,-12.8 C-2.6,-14 2.6,-14 6,-12.8" },
      hiColor: "#fff1b8", hiW: 0.9,
      opts: {
        up: {
          side: RH_SIDE + RH_PORT_S,
          front: RH_FRONT + RH_PORT_F,
          band: {
            side: "M0.4,-12.8 C4.8,-14.4 10.6,-13.4 13.4,-10.8 C13.9,-9.4 13.9,-8 13.4,-7 C10,-8.6 5,-9 0.4,-8.6 C-0.2,-10 -0.2,-11.6 0.4,-12.8 Z",
            front: "M-10,-12.8 C-4.8,-14.6 4.8,-14.6 10,-12.8 L10.4,-9.2 C5,-10.6 -5,-10.6 -10.4,-9.2 Z",
            back: "",
          },
          peakHi: { side: "M3.2,-12.4 L8.8,-11.6 M-10.6,1.6 C-10.8,-1.2 -10.4,-3.6 -9.4,-5.6", front: "M-6,-12.4 L-1.8,-13", back: "M-6,-12.8 C-2.6,-14 2.6,-14 6,-12.8" },
        },
      },
    };
    // ---- Leo's headset: band over the head + one ear cup + a boom mic (nonzero: the parts overlap)
    HEADWEAR.headset = {
      fill: "#1d1e21", strokeW: 1, fillRule: "nonzero",
      side: "M-4.4,-1.6 C-4.6,-5.6 -3.8,-8.8 -2.6,-10.6 L-1,-10.2 C-2.2,-8.6 -2.8,-5.4 -2.6,-1.6 Z M-6.2,0.6 a2.6,3.2 0 1,0 5.2,0 a2.6,3.2 0 1,0 -5.2,0 Z M-1.8,2.6 C0.8,6 4,7 6.8,6.2 L7,7.4 C3.8,8.4 0.4,7.4 -2.8,3.6 Z M6.4,6.8 a1.4,1.4 0 1,0 2.8,0 a1.4,1.4 0 1,0 -2.8,0 Z",
      front: "M-10.6,-1.4 C-12.4,-8 -7.6,-12.8 0,-12.8 C7.6,-12.8 12.4,-8 10.6,-1.4 L9.2,-1.6 C10.6,-7 6.8,-11.2 0,-11.2 C-6.8,-11.2 -10.6,-7 -9.2,-1.6 Z M-12.6,0.8 a2.4,3.4 0 1,0 4.8,0 a2.4,3.4 0 1,0 -4.8,0 Z M7.8,0.8 a2.4,3.4 0 1,0 4.8,0 a2.4,3.4 0 1,0 -4.8,0 Z M-9.6,3.4 C-8,6.4 -5,7.6 -2,7.4 L-2,8.6 C-5.6,8.8 -8.8,7.2 -10.6,4 Z M-2.6,8 a1.3,1.3 0 1,0 2.6,0 a1.3,1.3 0 1,0 -2.6,0 Z",
      back: "M-10.6,-1.4 C-12.4,-8 -7.6,-12.8 0,-12.8 C7.6,-12.8 12.4,-8 10.6,-1.4 L9.2,-1.6 C10.6,-7 6.8,-11.2 0,-11.2 C-6.8,-11.2 -10.6,-7 -9.2,-1.6 Z M-12.6,0.8 a2.4,3.4 0 1,0 4.8,0 a2.4,3.4 0 1,0 -4.8,0 Z M7.8,0.8 a2.4,3.4 0 1,0 4.8,0 a2.4,3.4 0 1,0 -4.8,0 Z",
    };

    // ---- body items
    Object.assign(BODY, {
      // one-piece racing suit: { type: "race_suit", color?: "#f4f3ee" } — legs to the ankle, sleeves to the wrist, a stand collar
      race_suit: {
        make: (F, a, g) => {
          const c = a.color || "#f4f3ee";
          const legs = [thick(g, c, 6.6, 4.4), thick(g, c, 6.6, 4.4)], back = thick(g, c, 6.2, 4);
          const torso = el("path", { fill: c, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g);
          const front = thick(g, c, 6.2, 4), collar = el("path", { fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
          return { legs, sleeves: [back, front], torso, collar };
        },
        draw: (o, J) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          [0, 1].forEach((i) => setD(o.legs[i], `M${P(J.hip)} L${P(J.knee[i])} L${P(lerpP(J.knee[i], J.foot[i], 0.93))}`));
          const w1 = side ? 4.2 : 6.4, w2 = side ? 4.4 : 6.2, top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, -1.4));
          o.torso.setAttribute("d", `M${P(add(top, mul(perp, -w1)))} Q${P(add(top, mul(u, 1.4)))} ${P(add(top, mul(perp, w1)))} L${P(add(bot, mul(perp, w2)))} Q${P(add(bot, mul(u, -1.2)))} ${P(add(bot, mul(perp, -w2)))} Z`);
          [0, 1].forEach((i) => { const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75)); setD(o.sleeves[i], `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.86))}`); });
          o.collar.setAttribute("d", J.view === "back" ? quadAt(u, perp, add(J.sh, mul(u, 2.4)), 3.4, 1.3) : quadAt(u, perp, add(add(J.sh, mul(u, 2.5)), mul(perp, side ? 0.8 : 0)), side ? 2.6 : 3.2, 1.4));
        },
      },
      // plain full-length trousers: { type: "trousers", color }
      trousers: {
        make: (F, a, g) => ({ legs: [thick(g, a.color || "#e6dcc0", 6.4, 4.2), thick(g, a.color || "#e6dcc0", 6.4, 4.2)] }),
        draw: (o, J) => { [0, 1].forEach((i) => setD(o.legs[i], `M${P(J.hip)} L${P(J.knee[i])} L${P(lerpP(J.knee[i], J.foot[i], 0.94))}`)); },
      },
      // Nina's laser measure on a strap across the body (far shoulder → near hip): { type: "laser_strap", color?, laser?: false }
      laser_strap: {
        make: (F, a, g) => ({ st: thick(g, "#2b2d31", 2, 1.1), dev: el("path", { fill: a.color || "#f07d1a", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), win: el("path", { fill: "#22262b", stroke: "none" }, g) }),
        draw: (o, J, a) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
          const A = add(add(J.sh, mul(u, 1.2)), mul(perp, side ? -1.4 : -4.6)), B = add(add(J.hip, mul(u, 4)), mul(perp, side ? 3.4 : 5.6));
          setD(o.st, `M${P(A)} Q${P(add(lerpP(A, B, 0.5), mul(perp, side ? 1 : 0)))} ${P(B)}`);
          const on = a.laser !== false && !back, c = add(B, mul(u, -3.2));
          o.dev.setAttribute("d", on ? quadAt(u, perp, c, 2.1, 3.3) : "");
          o.win.setAttribute("d", on ? quadAt(u, perp, add(c, mul(u, 1.4)), 1.2, 0.9) : "");
        },
        over: true,
      },
      // Hugo's green flag rolled on its short pole, tucked in the belt behind the near hip: { type: "flag_belt", color?, pole? }
      flag_belt: {
        make: (F, a, g) => ({ p: thick(g, a.pole || "#2b2b2b", 2.4, 1.2), f: thick(g, a.color || "#2f9e44", 5, 3.4) }),
        draw: (o, J) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          const b = add(add(J.hip, mul(u, -4)), mul(perp, side ? -3.4 : 6)), t = add(add(J.hip, mul(u, 21)), mul(perp, side ? -9.2 : 9.8));
          setD(o.p, `M${P(b)} L${P(t)}`);
          setD(o.f, `M${P(lerpP(b, t, 0.3))} L${P(lerpP(b, t, 0.8))}`);
        },
        over: true,
      },
    });
    // ---- walrus_big (Hugo): a big bushy walrus moustache — a thick mass over the upper lip drooping past both mouth corners,
    // a ragged lower edge (tufts) and hair strands; the talking mouth shows under its fringe. { type: "walrus_big", color? }
    FACEWEAR.walrus_big = {
      side: "M0.4,3.2 C1.8,1.6 4.6,1.2 6.8,1.6 C8.4,1.9 9.6,2.6 9.8,3.8 C10,5.6 9.2,7.4 8.2,9.2 L7.6,8.2 L7,9.6 L6.2,8 L5.4,9.2 L4.8,7.6 C3.6,7.4 2.6,7.6 1.8,8.2 L1.2,9.6 L0.6,8.2 L-0.2,9 C-0.6,7 -0.4,4.6 0.4,3.2 Z",
      front: "M-7.8,4.8 C-7.6,2.2 -4.6,1.2 -1.8,1.6 L0,2.4 L1.8,1.6 C4.6,1.2 7.6,2.2 7.8,4.8 C8,6.8 7.6,8.8 6.8,10.6 L6,9.2 L5.4,10.8 L4.6,8.6 C3.2,7.6 1.6,7.4 0,7.6 C-1.6,7.4 -3.2,7.6 -4.6,8.6 L-5.4,10.8 L-6,9.2 L-6.8,10.6 C-7.6,8.8 -8,6.8 -7.8,4.8 Z",
      back: "",
      strands: { side: "M2,3 C2.6,4.6 2.8,6 2.6,7.4 M4.4,2.6 C5,4.2 5.2,5.6 5.2,7.2 M6.8,2.6 C7.4,4.2 7.6,6 7.2,8 M8.6,3.2 C9,4.6 8.8,6.4 8.2,8.2", front: "M-5.6,3.4 C-5.4,5.2 -5.6,7.4 -6,9 M-3.4,2.8 C-3,4.6 -3.2,6 -3.6,7.6 M-1.2,3 C-1,4 -1,5.4 -1.2,6.6 M1.2,3 C1,4 1,5.4 1.2,6.6 M3.4,2.8 C3,4.6 3.2,6 3.6,7.6 M5.6,3.4 C5.4,5.2 5.6,7.4 6,9", back: "" },
      under: true, fill: "#f2f0ea", patch: [1.1, 1.2], mouthDy: 2.6,
      init: (p, w) => { const s2 = el("path", { fill: "none", stroke: w.strand || "#8f8c84", "stroke-width": 0.55, "stroke-linecap": "round", opacity: 0.9 }); p.parentNode.insertBefore(s2, p.nextSibling); p.__strands = s2; },
      frame: (p, w, F, view) => { if (p.__strands && p.__view !== view) { p.__strands.setAttribute("d", FACEWEAR.walrus_big.strands[view] || ""); p.__view = view; } },
    };
    // bow_tie `shirt: colour` (a tuxedo): a small white shirt front (a V under the tie) so a black tie reads on a black jacket
    {
      const bm = BODY.bow_tie.make;
      BODY.bow_tie.make = (F, a, g) => { const sh = a.shirt ? el("path", { fill: a.shirt === true ? "#f2f0ea" : a.shirt, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g) : null; const o = bm(F, a, g); o.sh = sh; return o; };
    }
    // bow_tie `loose: true`: the untied tie — two ribbon ends hanging from the collar (front: one each side; side: one)
    {
      const bt = BODY.bow_tie.draw;
      BODY.bow_tie.draw = (o, J, a, st, F) => {
        if (o.sh) { const c0 = add(J.neck, J.view === "side" ? [1.6, 1] : [0, 1]), w = J.view === "side" ? 1.6 : 2.8; o.sh.setAttribute("d", J.view === "back" ? "" : J.view === "side" ? `M${P([c0[0] - 2.2, c0[1]])} L${P([c0[0] + 2.8, c0[1]])} L${P([c0[0] + 2.2, c0[1] + 9])} Z` : `M${P([c0[0] - w, c0[1]])} L${P([c0[0] + w, c0[1]])} L${P([c0[0], c0[1] + 9])} Z`); }
        if (!a.loose) return bt(o, J, a, st, F);
        if (J.view === "back") { o.b.setAttribute("d", ""); return; }
        const c = add(J.neck, J.view === "side" ? [1.6, 1.4] : [0, 1.6]);
        const rib = (dx, ex) => `M${P([c[0] + dx - 0.7, c[1]])} L${P([c[0] + dx + ex - 0.6, c[1] + 6.4])} L${P([c[0] + dx + ex + 0.8, c[1] + 6])} L${P([c[0] + dx + 0.7, c[1]])} Z`;
        o.b.setAttribute("d", J.view === "side" ? rib(-1, -0.4) : rib(-1.4, -1.6) + " " + rib(1.4, 1.6));
      };
    }

    // ---- props
    const gp = (g, d, fill, w, extra) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 0.9, "stroke-linejoin": "round", ...(extra || {}) }, g);
    // the race helmet in a hand (by the chin edge, dome away) or, hold "arm", under the arm against the hip (upright, visor forward)
    const helmetSide = (h, o, up) => {
      const hw = HEADWEAR.race_helmet, col = (o && o.color) || hw.fill;
      // H2-E027 v03: `open: true` = the open-face helmet (opts.open: big face opening, thin brow band, no visor)
      const op = o && o.open && hw.opts && hw.opts.open;
      if (op) {
        gp(h, op.side, col, 1.4, { "fill-rule": "evenodd" });
        gp(h, op.side.slice(op.side.lastIndexOf(" M") + 1), "#3a3d44", 0); // the dark padded inside of the opening
        gp(h, op.band.side, (o && o.visor) || hw.bandFill, 1.1);
        gp(h, hw.peak.side, hw.peakFill, 1);
        el("path", { d: op.peakHi.side, fill: "none", stroke: hw.hiColor, "stroke-width": 0.9, "stroke-linecap": "round" }, h);
        return;
      }
      gp(h, up ? RH_SIDE + RH_PORT_S : RH_SIDE, col, 1.4, { "fill-rule": "evenodd" });
      if (up) gp(h, RH_PORT_S.trim(), "#3a3d44", 0); // the dark padded inside
      gp(h, (up ? hw.opts.up.band : hw.band).side, (o && o.visor) || hw.bandFill, 1.1);
      gp(h, hw.peak.side, hw.peakFill, 1);
      el("path", { d: (up ? hw.opts.up.peakHi : hw.peakHi).side, fill: "none", stroke: hw.hiColor, "stroke-width": 0.9, "stroke-linecap": "round" }, h);
    };
    PROPS.race_helmet = (g, o) => {
      o = o || {};
      const up = !!o.up;
      if (o.hold === "arm") {
        const hs = el("g", {}, g), hf = el("g", {}, g), hw = HEADWEAR.race_helmet;
        helmetSide(el("g", { transform: "translate(-1,1)" }, hs), o, up);
        const opF = o.open && hw.opts && hw.opts.open;
        if (opF) { gp(hf, opF.front, o.color || hw.fill, 1.4, { "fill-rule": "evenodd" }); gp(hf, opF.front.slice(opF.front.lastIndexOf(" M") + 1), "#3a3d44", 0); gp(hf, opF.band.front, o.visor || hw.bandFill, 1.1); }
        else { gp(hf, RH_FRONT, o.color || hw.fill, 1.4); gp(hf, hw.band.front, o.visor || hw.bandFill, 1.1); }
        g.__place = (J) => {
          const i = o.hand ?? 1, e = J.elbow[i], h = J.hand[i], front = J.view !== "side";
          const c = front ? add(h, [0, 3]) : add(lerpP(e, h, 0.3), [0, 6.6]);
          g.setAttribute("transform", `translate(${P(c)}) scale(${n2(o.scale || 0.9)})`);
          hs.setAttribute("opacity", front ? 0 : 1); hf.setAttribute("opacity", front ? 1 : 0);
          return true;
        };
        return;
      }
      helmetSide(el("g", { transform: "rotate(180) translate(-0.8,-11.2)" }, g), o, up);
    };
    PROPS.laser_measure = (g, o) => {
      gp(g, "M-2.1,-2.2 L2.1,-2.2 C2.6,-2.2 2.8,-1.8 2.8,-1.2 L2.8,5.6 C2.8,6.2 2.4,6.6 1.9,6.6 L-1.9,6.6 C-2.4,6.6 -2.8,6.2 -2.8,5.6 L-2.8,-1.2 C-2.8,-1.8 -2.6,-2.2 -2.1,-2.2 Z", (o && o.color) || "#f07d1a", 0.9);
      gp(g, "M-1.6,0.2 L1.6,0.2 L1.6,3 L-1.6,3 Z", "#22262b", 0);
      el("path", { d: "M-1.2,0.9 L0.8,0.9", stroke: "#7fe08a", "stroke-width": 0.5 }, g);
      gp(g, "M-1.4,5.6 L1.4,5.6 L1.4,6.9 L-1.4,6.9 Z", "#1b1d20", 0.6);
      el("path", { d: "M-1.6,-2.2 C-3.4,-4.6 -2.6,-7.4 -0.4,-7.6", fill: "none", stroke: "#2b2d31", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
      if (o && o.on) el("circle", { cx: 0, cy: 6.9, r: 0.9, fill: "#ff3b2f" }, g);
    };
    PROPS.gas_lance = (g) => {
      el("path", { d: "M0,-2 C0.4,-8 -4,-11 -3.4,-17 C-3,-21 -6,-24 -9,-26", fill: "none", stroke: INK, "stroke-width": 2.8, "stroke-linecap": "round" }, g);
      el("path", { d: "M0,-2 C0.4,-8 -4,-11 -3.4,-17 C-3,-21 -6,-24 -9,-26", fill: "none", stroke: "#2f3338", "stroke-width": 1.6, "stroke-linecap": "round" }, g);
      pole(g, "M0,5 L0,33", "#b9c0c6", 2.6, 1.3);
      gp(g, "M-1.5,-2.2 L1.5,-2.2 L1.6,5.4 L-1.6,5.4 Z", "#1f2226", 0.8);
      gp(g, "M1.4,1 L3.6,2.4 L3.2,3.4 L1.4,2.6 Z", "#c8322a", 0.6);
      gp(g, "M-1.3,33 L1.3,33 L1.7,36.6 L-1.7,36.6 Z", "#c9a44a", 0.8);
    };
    PROPS.green_flag = (g, o) => {
      o = o || {};
      pole(g, "M0,-4 L0,27.4", o.pole || "#3a3a3a", 2.4, 1.2);
      const col = o.color || "#2f9e44";
      if (o.furl) { el("path", { d: "M0,13 L0,26", fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round" }, g); el("path", { d: "M0,13 L0,26", fill: "none", stroke: col, "stroke-width": 3.4, "stroke-linecap": "round" }, g); return; }
      const cl = gp(g, "", col, 0.9), sh = el("path", { fill: "none", stroke: "#1f6e2e", "stroke-width": 0.6, opacity: 0.8 }, g);
      const set = (t) => {
        const w1 = Math.sin(t * 8.4) * 1.6, w2 = Math.sin(t * 8.4 + 1.6) * 1.8;
        cl.setAttribute("d", `M0.6,12 L0.6,26.4 C4.4,${n2(26.8 + w1)} 9.6,${n2(25.6 - w1)} 15.6,${n2(26.4 + w2)} L15.6,${n2(12.4 + w2)} C9.6,${n2(11.4 - w1)} 4.4,${n2(12.6 + w1)} 0.6,12 Z`);
        sh.setAttribute("d", `M6.4,${n2(13 + w1 * 0.4)} C7.4,${n2(17.6 - w1)} 6.6,${n2(21.4 + w1)} 7.6,${n2(25.8 - w1 * 0.4)} M11.4,${n2(12.6 + w2 * 0.6)} C12.2,${n2(17 + w1)} 11.6,${n2(21 - w1)} 12.4,${n2(25.8 + w2 * 0.6)}`);
      };
      set(0); g.__tick = set;
    };
    PROPS.water_crate = (g, o) => { // `color` (H2-E030 engine pass F) = the crate's colour (default blue #4f7fa8)
      const c = o && o.color;
      for (let k = 0; k < 3; k++) { const x = -6 + k * 6; gp(g, `M${x - 2.2},-1.6 L${x - 2.2},-6 C${x - 2.2},-7.4 ${x - 1},-8 ${x - 0.8},-8.6 L${x + 0.8},-8.6 C${x + 1},-8 ${x + 2.2},-7.4 ${x + 2.2},-6 L${x + 2.2},-1.6 Z`, "#cfe6f2", 0.7); gp(g, `M${x - 0.9},-8.6 L${x + 0.9},-8.6 L${x + 0.9},-9.8 L${x - 0.9},-9.8 Z`, "#2f6fd0", 0.5); }
      gp(g, "M-9.6,-2.4 L9.6,-2.4 L9,8.6 L-9,8.6 Z", c || "#4f7fa8", 1);
      el("path", { d: "M-9.4,1 L9.4,1 M-3.2,-2.4 L-3.1,8.6 M3.2,-2.4 L3.1,8.6", stroke: c ? crateShade(c, 0.7) : "#33597e", "stroke-width": 0.8 }, g);
    };
    PROPS.bar_box = (g) => {
      for (const [x, c] of [[-5, "#c8322a"], [-1.4, "#e0b13a"], [2.2, "#b9c0c6"], [5.4, "#c8322a"]]) gp(g, `M${x - 1.4},-1 L${x - 1.1},-5.4 L${x + 1.3},-5.2 L${x + 1.4},-1 Z`, c, 0.6);
      gp(g, "M-8.6,-1.6 L8.6,-1.6 L8.6,8.4 L-8.6,8.4 Z", "#b8925e", 1);
      gp(g, "M-8.6,-1.6 L-11.6,-4.6 L-10.4,-5.4 L-7.6,-2.6 Z M8.6,-1.6 L11.6,-4.6 L10.4,-5.4 L7.6,-2.6 Z", "#a07c4c", 0.8);
      el("path", { d: "M-8.6,2.6 L8.6,2.6", stroke: "#8a6a3e", "stroke-width": 0.7 }, g);
    };
    PROPS.wing_mirror = (g) => {
      pole(g, "M0,-1 L0,4.6", "#2b2b2b", 2.8, 1.5);
      gp(g, "M-5.4,4 L5.6,4 C7,4 7.6,5 7.6,6.6 L7.2,12.4 C7,13.6 6.2,14.2 5,14.2 L-4.4,14.2 C-6,14.2 -6.8,13.2 -6.8,11.8 L-6.8,6.4 C-6.8,5 -6.4,4 -5.4,4 Z", "#1f2226", 1);
      el("path", { d: "M-5.2,5.6 L5.6,5.6 C6.2,5.6 6.2,6.4 6.1,7 L5.7,12 C5.6,12.6 5.2,12.8 4.6,12.8 L-4.2,12.8 C-5,12.8 -5.4,12.4 -5.4,11.6 L-5.4,6.4 C-5.4,5.9 -5.4,5.6 -5.2,5.6 Z", fill: "#d9eef7", stroke: INK, "stroke-width": 0.6, class: "h2-mirror" }, g);
      el("path", { d: "M-3.6,7 L-0.6,11", stroke: "#ffffff", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
    };
    PROPS.tweezers = (g) => { el("path", { d: "M-0.4,-0.6 L-1.1,6 M0.4,-0.6 L1.1,6", fill: "none", stroke: "#3a3d42", "stroke-width": 1.4, "stroke-linecap": "round" }, g); el("path", { d: "M-0.4,-0.6 L-1.1,6 M0.4,-0.6 L1.1,6", fill: "none", stroke: "#d4d8dc", "stroke-width": 0.6, "stroke-linecap": "round" }, g); };
    // wheelchair (free floor prop; origin = the floor below the front of the seat, facing right; seat top at y −24)
    PROPS.wheelchair = (g) => {
      pole(g, "M-12,-24 L-14.4,-48 L-19,-48", "#8f979e", 2.4, 1.2);
      gp(g, "M-12,-26 L10,-26 L10,-23 L-12,-23 Z", "#2b2f33", 0.9);
      gp(g, "M-12.4,-26 L-14,-44 L-11,-44 L-9.6,-26 Z", "#2b2f33", 0.9);
      pole(g, "M-6,-33 L8,-33 L8,-26 M8,-23 L12,-6 L17,-6 M-11,-23 L10,-23", "#8f979e", 2.2, 1.1);
      el("circle", { cx: -6, cy: -11, r: 11, fill: "none", stroke: INK, "stroke-width": 2.6 }, g);
      el("circle", { cx: -6, cy: -11, r: 11, fill: "none", stroke: "#5a6168", "stroke-width": 1.3 }, g);
      el("circle", { cx: -6, cy: -11, r: 8.6, fill: "none", stroke: "#9aa3aa", "stroke-width": 0.8 }, g);
      el("path", { d: "M-6,-19.6 L-6,-2.4 M-14.6,-11 L2.6,-11 M-12,-17 L0,-5 M0,-17 L-12,-5", stroke: "#9aa3aa", "stroke-width": 0.5 }, g);
      el("circle", { cx: -6, cy: -11, r: 1.4, fill: "#5a6168", stroke: INK, "stroke-width": 0.6 }, g);
      el("circle", { cx: 12.6, cy: -2.6, r: 2.6, fill: "#2b2f33", stroke: INK, "stroke-width": 0.8 }, g);
    };
    PROP_UPRIGHT.add("wheelchair");

    // ---- poses (side view facing right; ik targets in figure units, feet at 0)
    const EASY = [{ a: 5, k: 2 }, { a: -4, k: 1 }];
    Object.assign(POSE, {
      // seated in a car, both hands on the wheel ahead of the chest (legs forward to the pedals); brace = arms locked, leaning back
      drive: () => ({ lean: -10, bob: 24, legs: [{ ik: [32, -12], bend: "up" }, { ik: [30, -13], bend: "up" }], arms: [{ ik: [14, -50], elbow: "down" }, { ik: [16, -52], elbow: "down" }] }),
      drive_brace: () => ({ lean: -18, bob: 24, ht: -6, legs: [{ ik: [34, -10], bend: "up" }, { ik: [33, -11], bend: "up" }], arms: [{ ik: [17, -49], elbow: "down" }, { ik: [19, -51], elbow: "down" }] }),
      // the helmet under the arm (prop { type: "race_helmet", hold: "arm" }): forearm across the hip, the hand at the front
      helmet_carry: () => ({ lean: 1, legs: EASY, arms: [{ a: -6, e: 10 }, { ik: [9.6, -51], elbow: "down" }] }),
      // the laser measure held out at arm's length, eye height (the other hand steadies at the chest)
      laser_aim: () => ({ lean: 3, legs: [{ a: 9, k: 3 }, { a: -7, k: 1 }], arms: [{ ik: [10, -66], elbow: "down" }, { a: 88, e: 0 }] }),
      // the gas lance aimed at chest height (both hands on the grip, the wand level ahead)
      lance_aim: () => ({ lean: 6, legs: [{ a: 14, k: 8 }, { a: -14, k: 2 }], arms: [{ ik: [14, -63], elbow: "down" }, { a: 72, e: 16 }] }),
      // pushing a car from behind: low and long, both hands on the boot at ~0.55 of the figure height
      push_car: () => ({ lean: 34, bob: 4, legs: [{ a: 26, k: 30 }, { a: -40, k: 4 }], arms: [{ ik: [37, -52], elbow: "down" }, { ik: [38, -54], elbow: "down" }] }),
      // the handshake (two figures facing each other ≈ 34 units apart: the hands meet at x 17)
      shake_hand: () => ({ lean: 4, legs: [{ a: 8, k: 3 }, { a: -6, k: 1 }], arms: [{ a: -6, e: 10 }, { ik: [17, -58], elbow: "down" }] }),
      // outside the banister: leaning back away from the rail, both hands gripping it at chest height ahead
      rail_lean: () => ({ lean: -12, legs: [{ a: 6, k: 6 }, { a: -2, k: 3 }], arms: [{ ik: [14, -66], elbow: "down" }, { ik: [15, -68], elbow: "down" }] }),
      // hanging from a rail overhead, legs dangling (slipping down the outside of a banister)
      rail_hang: () => ({ lean: 4, legs: [{ a: 12, k: 26 }, { a: -2, k: 16 }], arms: [{ ik: [7, -103], elbow: "down" }, { ik: [10, -102], elbow: "down" }] }),
      // dragging someone backwards (walking back, hands low ahead under their arms / on the collar)
      drag_back: () => ({ lean: -20, bob: 10, legs: [{ a: 28, k: 30 }, { a: -14, k: 22 }], arms: [{ ik: [18, -42], elbow: "down" }, { ik: [20, -44], elbow: "down" }] }),
      // sitting on the floor, the near leg out straight (the ankle in a bucket at x ≈ 40), propped on the hands behind
      sit_bucket: () => ({ lean: -8, bob: 41, legs: [{ ik: [30, -1], bend: "up" }, { ik: [40, 0] }], arms: [{ a: -28, e: -4 }, { a: -20, e: -6 }] }),
      // the wing mirror held up high ahead (tilted into the sun)
      mirror_up: () => ({ lean: -3, ht: -8, legs: EASY, arms: [{ a: -6, e: 10 }, { ik: [15, -99], elbow: "down" }] }),
      // the green flag lowered, held low ahead (the end of a race / a truce)
      flag_low: () => ({ lean: 2, legs: EASY, arms: [{ a: -6, e: 10 }, { ik: [15, -48], elbow: "down" }] }),
    });
    // hand over hand down a hanging chain 10 units ahead (pulling a shutter down); rate ≈ 0.8
    CYCLE.chain_pull = (ph) => { const s = Math.sin(ph * 2 * Math.PI); return { lean: -4 + 3 * Math.abs(s), bob: 3 + 2 * Math.abs(s), legs: [{ a: 12, k: 8 }, { a: -12, k: 4 }], arms: [{ ik: [10, -86 + 15 * s], elbow: "down" }, { ik: [11, -86 - 15 * s], elbow: "down" }] }; };
    // turning a wall winch wheel at chest height (axis at x, y = 20, −64, handle radius r 6); rate ≈ 0.7
    CYCLE.winch = (ph, o) => { o = o || {}; const th = ph * 2 * Math.PI, T = [o.x ?? 20, o.y ?? -64], r = o.r ?? 6, G = [T[0] + 0.5 * r * Math.cos(th), T[1] + r * Math.sin(th)], sw = Math.sin(th); return { lean: 8 + 3 * sw, bob: 3, legs: [{ a: 14, k: 8 }, { a: -14, k: 3 }], arms: [{ ik: add(G, [-1, 0.8]), elbow: "down" }, { ik: G, elbow: "down" }] }; };
    // the flag held overhead, swept side to side (prop green_flag in hand 1); rate ≈ 1.2
    CYCLE.flag_wave = (ph) => { const s = Math.sin(ph * 2 * Math.PI); return { lean: -2, ht: -6, legs: EASY, arms: [{ a: -6, e: 12 }, { ik: [4 + 9 * s, -100 + 2 * Math.abs(s)], elbow: "down" }] }; };
  }

  // ---------------------------------------------------------------- H2-E026 fixes (2026-11-04): slump_over pose, clap cycle
  // slump_over: a body draped dead over a hip-high object ahead (the Stone): feet on the floor behind, the hips against its edge,
  // the torso lying forward across the top (≈ 42 units up, 0–30 units ahead), the head hanging face-down, both arms dangling limp
  // down its front. slump_over_kneel: the same on both knees over a lower top (≈ 30 units up). Mix them ({ base: "slump_over",
  // lean: 105 }) to fit the top's slope.
  POSE.slump_over = () => ({ lean: 97, bob: 8, ht: 46, legs: [{ ik: [-9, 0], bend: "fwd" }, { ik: [-19, 0], bend: "fwd" }], arms: [{ a: 5, e: 3 }, { a: -7, e: 5 }] });
  POSE.slump_over_kneel = () => ({ lean: 70, bob: 23, ht: 38, legs: [{ ik: [-15, 0], bend: "down" }, { ik: [-18, 0], bend: "down" }], arms: [{ a: 6, e: 3 }, { a: -4, e: 5 }] });
  // clap (one cycle = one clap; rate ≈ 3): the hands meet in front of the chest and spring apart; `{ view: "front" }` for an
  // audience facing the camera; head tipped back a little (laughing). Crowds: `cycle: "clap"` (stage.js gives each member its own
  // phase and rate)
  CYCLE.clap = (ph, o) => {
    const p = ((ph % 1) + 1) % 1, op = Math.pow(Math.abs(Math.sin(Math.PI * p)), 0.75);
    // front: in front of the chest (draw with freeArm: "both" so the arms sit over a garment; crowds do)
    if (o && o.view === "front") return { view: "front", ht: -3 + 1.5 * op, legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ ik: [-(1.3 + 8.5 * op), -62 - 2 * op] }, { ik: [1.3 + 8.5 * op, -62 - 2 * op] }] };
    return { lean: 1, ht: -4 + 1.5 * op, bob: 0.4 * op, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [13 - 2.5 * op, -60 + 1.5 * op], elbow: "down" }, { ik: [14.2 + 8 * op, -62 - 4 * op], elbow: "down" }] };
  };

  // ---------------------------------------------------------------- H2-E027 fixes (2026-11-04): earplug, push / support walks, two bags
  // prop earplug (a small orange foam ear plug pinched in the fingers, ≈ 4 units: give `scale` 1.6–2 in a close shot).
  // cycles: push_walk (walking while pushing a car ahead: low lean, both arms straight to the boot), push_walk_back (the same from
  // behind, the car going away up-screen, both hands on its tail at ≈ 0.6 of the height), support_walk (walking with arm 0 round the waist of
  // someone limping beside you — hand behind, at the hip), limp_supported (the limp with arm 0 over the helper's shoulders: hand
  // forward-up at the shoulder line; `o.reach` = how far ahead the helper's far shoulder is, default 16). Use go: { gait: "walk" |
  // "limp", cycle: "<name>" } so the stride follows the distance.
  PROPS.earplug = (g) => {
    el("path", { d: "M-1.6,-2.4 C-0.4,-3 1.2,-3 2.2,-2.2 L2.4,2 C1.4,3 -0.6,3 -1.8,2.2 Z", fill: "#f08a24", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-0.8,-1.4 L1.4,-1.5", stroke: "#ffc27a", "stroke-width": 0.5, "stroke-linecap": "round", fill: "none" }, g);
  };
  PROP_UPRIGHT.add("earplug");
  CYCLE.push_walk = (ph, o) => {
    o = o || {}; const th = ph * 2 * Math.PI, w = CYCLE.walk(ph, { swing: 24, knee: 30 });
    if (o.view === "back") return { view: "back", ht: 6 + 1.2 * Math.abs(Math.sin(th)), bob: w.bob, legs: w.legs, arms: [{ ik: [-12, -60 + 1.2 * Math.sin(th)] }, { ik: [12, -60 - 1.2 * Math.sin(th)] }] };
    return { lean: 30, bob: 3 + w.bob, legs: w.legs.map((l) => ({ a: l.a - 6, k: l.k + 8 })), arms: [{ ik: [37, -52 + Math.sin(th)], elbow: "down" }, { ik: [38, -54 - Math.sin(th)], elbow: "down" }] };
  };
  CYCLE.push_walk_back = (ph) => CYCLE.push_walk(ph, { view: "back" });
  CYCLE.support_walk = (ph, o) => { const w = CYCLE.walk(ph, Object.assign({ arm: 10 }, o)); w.lean = 7; w.arms = [{ ik: [-12, -44], elbow: "down" }, w.arms[1]]; return w; };
  // the same pair from behind, walking away up a path: support_walk_back (arm 0 = screen-left round her waist, arm 1 free / the
  // bag) beside limp_supported_back (arm 1 = screen-right across his shoulders) — put her on the screen-left, ≈ 22 units apart
  CYCLE.support_walk_back = (ph) => { const w = CYCLE.walk(ph, { arm: 6 }); return { view: "back", bob: w.bob, legs: w.legs, arms: [{ ik: [-18, -46] }, { a: 10 + 3 * Math.sin(ph * 2 * Math.PI), e: -4 }] }; };
  CYCLE.limp_supported_back = (ph) => { const w = CYCLE.limp(ph); return { view: "back", sway: w.sway, bob: w.bob, ht: w.ht, legs: w.legs, arms: [{ a: 14 + 4 * Math.max(0, Math.sin(ph * 2 * Math.PI)), e: -4 }, { ik: [26, -72] }] }; };
  CYCLE.limp_supported = (ph, o) => { o = o || {}; const w = CYCLE.limp(ph, o); w.arms = [{ ik: [o.reach ?? 14, -72 + 2 * Math.sin(ph * 2 * Math.PI)], elbow: "up" }, w.arms[1]]; return w; };
  // sports_bag `both: true` = two holdalls: one strapped on the back (as `back`) + a second one (`color2`, default oxblood) hanging
  // from the hand (`hand`, default 1) — "you carry both bags"
  {
    const bag0 = PROPS.sports_bag;
    PROPS.sports_bag = (g, o) => {
      if (!(o && o.both)) return bag0(g, o);
      const T = el("g", {}, g), H = el("g", {}, g);
      bag0(T, Object.assign({}, o, { back: true, both: false }));
      bag0(H, Object.assign({}, o, { back: false, both: false, color: o.color2 || "#6b2a33" }));
      // H2-E027 (2026-11-05): `helmet: true` = the race helmet in the OTHER hand ("you take your helmet and the bags")
      const Hm = o.helmet && PROPS.race_helmet ? el("g", {}, g) : null;
      if (Hm) PROPS.race_helmet(Hm, {});
      const placeT = T.__place;
      g.__place = (J, st) => {
        g.setAttribute("transform", "");
        if (placeT) { placeT.call(T, J, st); }
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {}, i = cur.hand ?? 1, h = J.hand[i];
        H.setAttribute("transform", `translate(${P(h)}) scale(${n2(cur.scale || 1)})`);
        if (Hm) Hm.setAttribute("transform", `translate(${P(J.hand[1 - i])})`);
        return true;
      };
    };
  }

  // H2-E027 (2026-11-05): peanut_butter = a squat jar of tan peanut butter with a red lid and a plain cream label (no text)
  PROPS.peanut_butter = (g) => {
    el("path", { d: "M-4.2,-0.6 L4.2,-0.6 L4.4,-7.4 C4.4,-8.4 -4.4,-8.4 -4.4,-7.4 Z", fill: "#c48a4c", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("rect", { x: -4.3, y: -6, width: 8.6, height: 3.4, fill: "#f1e6cc" }, g);
    el("rect", { x: -3.9, y: -10, width: 7.8, height: 2.4, rx: 0.6, fill: "#c8402e", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M-3,-7.2 L-2.8,-1.4", stroke: "#e7bd8a", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.8 }, g);
  };

  // ---------------------------------------------------------------- H2-E027 v03 rally cast items (2026-11-06)
  // ── H2-E027 rally cast items ──  (guide: guide/cast-items.md "Cast items (H2-E027 v03 rally)")
  // HAIR mohawk (the van lad): a narrow crest of tufts along the top midline, bare sides (the head shows).
  // race_helmet `open: true` (you): an OPEN-FACE helmet — no chin bar, the whole face shows through a big front opening;
  // a thin dark brow band instead of the visor.
  {
    HAIR.mohawk = {
      side: "M7.4,-6.8 L5.4,-13.6 L3.4,-11 L1.6,-17.6 L-0.6,-11.6 L-2.8,-17.4 L-4.6,-11 L-7.2,-15.8 L-8,-9.6 L-10.6,-11.4 L-9.8,-5.4 L-8.4,-5.4 A10,10 0 0,1 7.4,-6.8 Z",
      front: "M-2.6,-9.6 L-3.4,-14 L-1.6,-12.6 L-1.2,-18.4 L0,-14.2 L1.2,-18.4 L1.6,-12.6 L3.4,-14 L2.6,-9.6 C1.6,-9.9 -1.6,-9.9 -2.6,-9.6 Z",
      back: "M-2.6,-9.6 L-3.4,-14 L-1.6,-12.6 L-1.2,-18.4 L0,-14.2 L1.2,-18.4 L1.6,-12.6 L3.4,-14 L2.6,-9.6 C1.6,-9.9 -1.6,-9.9 -2.6,-9.6 Z",
      lines: { side: "M-0.8,-12 L-1.2,-15.6 M-4.4,-11.6 L-6,-14.4 M2.4,-11 L3.2,-14", front: "M0,-11 L0,-16", back: "M0,-11 L0,-16" },
    };
    const hw = HEADWEAR.race_helmet;
    if (hw) {
      const SIDE = "M-12.2,6.4 C-13.8,-5.2 -7.8,-14.6 0.4,-14.6 C8.2,-14.6 13.6,-9.6 13.8,-2.4 C14,1.6 13.4,5.4 11.6,8.6 C10.8,10.2 9,11 7,11.2 C2.6,11.6 -3.4,11.4 -7.2,10.6 C-9.8,10 -11.6,8.6 -12.2,6.4 Z";
      const FRONT = "M-13,6.2 C-14.4,-6.6 -8,-15.2 0,-15.2 C8,-15.2 14.4,-6.6 13,6.2 C12.2,10 7.6,12.2 0,12.2 C-7.6,12.2 -12.2,10 -13,6.2 Z";
      // the face opening: from the brow down past the chin, open at the front (side) / the whole face (front)
      const HOLE_S = " M-0.6,-6.4 C3.6,-7.8 9.4,-7.6 13.9,-5.6 C14.6,-1 14.4,4.4 12.6,8.8 C9.8,11.6 4.4,11.8 0.4,10.6 C-1.6,6.4 -1.8,-1.4 -0.6,-6.4 Z";
      const HOLE_F = " M-9.6,-6.8 C-5,-8.6 5,-8.6 9.6,-6.8 C10.6,-1.6 10.4,4.6 8.4,9 C5,11.4 -5,11.4 -8.4,9 C-10.4,4.6 -10.6,-1.6 -9.6,-6.8 Z";
      hw.opts = Object.assign(hw.opts || {}, {
        open: {
          side: SIDE + HOLE_S, front: FRONT + HOLE_F,
          band: {
            side: "M-0.6,-6.4 C3.6,-7.8 9.4,-7.6 13.9,-5.6 L13.6,-7.8 C9.4,-9.8 3.6,-10 -0.4,-8.6 Z",
            front: "M-9.6,-6.8 C-5,-8.6 5,-8.6 9.6,-6.8 L9.4,-9 C5,-10.8 -5,-10.8 -9.4,-9 Z",
            back: "",
          },
          peakHi: { side: "M-5.6,-12 C-2.6,-13.6 1.4,-13.8 4.8,-12.8 M-10.6,1.6 C-10.8,-1.2 -10.4,-3.6 -9.4,-5.6", front: "M-6,-12.8 C-2.6,-14 2.6,-14 6,-12.8", back: "M-6,-12.8 C-2.6,-14 2.6,-14 6,-12.8" },
        },
      });
    }
  }

  // ---------------------------------------------------------------- H2-E027 v03 rally props (2026-11-06)
  // ── H2-E027 v03 rally props ──  (guide: guide/cast-items.md "Props (H2-E027 v03 rally)"). Additive, new names only.
  // Props (hand 1 default): wheel_brace (four-armed steel cross, tip 32 past the fist: swung with the bar_* / swing poses),
  // wheel_brace_l (plain L brace, tip 26), prompt_book ({ open? }: the thick black ring binder), launch_key (red key on a black
  // cord hanging from the fist), spyglass ({ closed? }: the keeper's brass hand telescope, held level forward). Body:
  // launch_key (the same key hanging from the WRIST: `hand` 0|1, so the hand stays free). Pose: spyglass_eye.
  {
    const bar2 = (g, d, col, wi, wc) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: col, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); };
    // ---- wheel_brace: forearm frame (+y on along the forearm). One arm in the fist, the hub 15 units on, the cross arms ±16 across,
    // the far arm to 32 (the striking end); a socket on each free end. { color? (#8e959b) }
    PROPS.wheel_brace = (g, o) => {
      const c = (o && o.color) || "#8e959b", dk = shadeOf(c, 0.72);
      bar2(g, "M0,-3 L0,32 M-16,15 L16,15", c, 4.4, 2.5);
      for (const [x, y, w, h] of [[-2.4, 29.6, 4.8, 4.6], [-18.6, 12.6, 4.6, 4.8], [14, 12.6, 4.6, 4.8]]) el("rect", { x, y, width: w, height: h, rx: 0.8, fill: dk, stroke: INK, "stroke-width": 0.8 }, g);
      el("circle", { cx: 0, cy: 15, r: 2.4, fill: c, stroke: INK, "stroke-width": 0.8 }, g);
      el("path", { d: "M0.55,1 L0.55,12.4 M0.55,17.6 L0.55,28.8 M-13.6,14.45 L-2.6,14.45 M2.6,14.45 L13.4,14.45", stroke: "#dde2e5", "stroke-width": 0.5, "stroke-linecap": "round", fill: "none" }, g);
    };
    // ---- wheel_brace_l: forearm frame. A plain steel bar from a flat lever end behind the fist to 26 units on, bent into a short
    // socket leg across the forearm. { color? (#7f868c) }
    PROPS.wheel_brace_l = (g, o) => {
      const c = (o && o.color) || "#7f868c", dk = shadeOf(c, 0.72);
      bar2(g, "M0,-5 L0,25 C0,26.6 -0.8,27 -2.4,27 L-8,27", c, 4, 2.2);
      el("rect", { x: -12.4, y: 24.6, width: 4.8, height: 4.8, rx: 0.8, fill: dk, stroke: INK, "stroke-width": 0.8 }, g);
      el("path", { d: "M-1.2,-5 L-0.6,-7.6 L1.4,-7.6 L1.2,-5 Z", fill: c, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M0.5,-3 L0.5,23.6", stroke: "#d2d7da", "stroke-width": 0.5, "stroke-linecap": "round", fill: "none" }, g);
    };
    // ---- prompt_book: screen-up. Closed = the binder upright, the hand at its bottom corner by the spine (hold_chest / carry at the
    // side / walk): black covers, a ribbed spine with three ring bumps, white pages bulging out of the top and the open edge.
    // `open: true` = held open in front (hold_phone / both hands): two black covers, two white page blocks with grey writing lines,
    // the rings down the middle. { open?, color? (#1b1c1e) }
    PROPS.prompt_book = (g, o) => {
      const c = (o && o.color) || "#1b1c1e";
      if (o && o.open) {
        el("path", { d: "M0,0.6 L-15,-1.4 L-14.4,-16 L0,-14.2 L14.4,-16 L15,-1.4 Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
        for (const sg of [-1, 1]) {
          el("path", { d: `M${sg * 0.8},-0.8 L${sg * 13.4},-2.4 L${sg * 13},-14.6 L${sg * 0.8},-13.2 Z`, fill: "#f6f4ee", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
          let d = ""; for (let k = 0; k < 6; k++) { const y = -11.4 + k * 1.75; d += `M${sg * 2.6},${(y + 0.15 * sg * 0).toFixed(2)} L${sg * (k % 3 === 2 ? 8.6 : 11.4)},${(y - 0.2).toFixed(2)} `; }
          el("path", { d, stroke: "#8a9097", "stroke-width": 0.45, "stroke-linecap": "round", fill: "none" }, g);
          el("path", { d: `M${sg * 13.4},-2.4 L${sg * 14.2},-2.9 L${sg * 13.8},-15 L${sg * 13},-14.6`, fill: "none", stroke: "#d9d6cc", "stroke-width": 0.6 }, g);
        }
        for (const y of [-11.6, -7.6, -3.6]) el("circle", { cx: 0, cy: y, r: 1, fill: "none", stroke: "#9aa1a7", "stroke-width": 0.6 }, g);
        return;
      }
      el("path", { d: "M1.6,-15.2 L10.4,-15.8 L11.4,-15 L12.4,-15.6 L12.6,-2 L13.4,-1.2 L12.4,0 L1.6,0 Z", fill: "#f6f4ee", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M3,-15.4 L4.6,-16.6 L6.4,-15.6 M7.6,-15.6 L9,-16.8 L9.8,-15.8", fill: "none", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-2.2,0.6 L11.6,0.6 L11.6,-14.6 L-2.2,-14.6 Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-2.2,0.6 L1.2,0.6 L1.2,-14.6 L-2.2,-14.6 Z", fill: shadeOf(c === "#1b1c1e" ? "#3a3c40" : c, 0.9), stroke: INK, "stroke-width": 0.8 }, g);
      for (const y of [-11.6, -7, -2.4]) el("path", { d: `M-2.2,${y - 1.2} C-3.4,${y - 1} -3.4,${y + 1} -2.2,${y + 1.2}`, fill: "none", stroke: "#6a6e73", "stroke-width": 0.7 }, g);
      el("path", { d: "M3.6,-13 L10,-13", stroke: "#3a3d41", "stroke-width": 0.6, fill: "none" }, g);
    };
    // ---- launch_key: screen-up, hanging from the fist: the cord looped round the fingers, a red key head with a grey blade at its end.
    // { color? (#c8231c), cord? (#141414) }
    PROPS.launch_key = (g, o) => {
      const c = (o && o.color) || "#c8231c", cd = (o && o.cord) || "#141414";
      el("path", { d: "M-1.4,0.4 C-1.6,-1.8 1.8,-1.8 1.6,0.4 L0.6,7.4", fill: "none", stroke: cd, "stroke-width": 0.9, "stroke-linecap": "round" }, g);
      el("path", { d: "M-1.8,7.6 L3,7.6 C3.8,7.6 4.2,8 4.2,8.8 L4.2,11.6 C4.2,12.4 3.8,12.8 3,12.8 L-1.8,12.8 C-2.6,12.8 -3,12.4 -3,11.6 L-3,8.8 C-3,8 -2.6,7.6 -1.8,7.6 Z", fill: c, stroke: INK, "stroke-width": 0.8 }, g);
      el("path", { d: "M-0.2,12.8 L1.4,12.8 L1.4,17.4 L0.7,18 L-0.2,17.4 L-0.2,16.4 L0.4,16 L-0.2,15.4 Z", fill: "#b9bec2", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("circle", { cx: 0.6, cy: 9.2, r: 0.7, fill: "#141414" }, g);
    };
    PROP_UPRIGHT.add("prompt_book"); PROP_UPRIGHT.add("launch_key"); PROP_UPRIGHT.add("spyglass");
    // ---- spyglass: screen-up, origin = the eyepiece hand (hand 1). Extended: three brass draw tubes forward along +x (≈ 27 units,
    // ≈ 0.5 m), the eyepiece just behind the fist, a darker ring at each joint, a lens glint at the front. `closed: true` = the
    // tubes pushed in (11 units: carried, under the arm). { closed?, color? (#c9a24a) }
    PROPS.spyglass = (g, o) => {
      const c = (o && o.color) || "#c9a24a", dk = shadeOf(c, 0.7), cl = !!(o && o.closed);
      const segs = cl ? [[-2, 1.2, 1.5], [1.2, 11, 2.5]] : [[-3, 3.2, 1.4], [3.2, 12, 1.9], [12, 24.4, 2.5]];
      for (const [x0, x1, r] of segs) el("path", { d: `M${x0},${-r} L${x1},${-r} L${x1},${r} L${x0},${r} Z`, fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      for (const [x0, x1, r] of segs) el("path", { d: `M${x1 - 1},${-r} L${x1},${-r} L${x1},${r} L${x1 - 1},${r} Z`, fill: dk, stroke: "none" }, g);
      const [, xe, re] = segs[segs.length - 1];
      el("path", { d: `M${xe},${-re - 0.4} L${xe + 1.4},${-re - 0.4} L${xe + 1.4},${re + 0.4} L${xe},${re + 0.4} Z`, fill: dk, stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: `M${xe + 1.1},${-re + 0.6} L${xe + 1.1},${re - 0.8}`, stroke: "#dff2fb", "stroke-width": 0.6, "stroke-linecap": "round", fill: "none" }, g);
      el("path", { d: `M${segs[0][0] + 0.6},${-segs[0][2] + 0.5} L${xe - 1.4},${-re + 0.6}`, stroke: "#f4e3a8", "stroke-width": 0.5, "stroke-linecap": "round", fill: "none" }, g);
    };
    // ---- spyglass_eye: the spyglass at the eye — hand 1 on the eyepiece by the face, hand 0 under the main tube, level forward.
    POSE.spyglass_eye = () => ({ lean: 2, legs: [{ a: 7, k: 3 }, { a: -6, k: 1 }], arms: [{ ik: [24, -84.6], elbow: "down" }, { ik: [12.2, -85.6], elbow: "down" }] });
    // ---- body launch_key: the red key hanging from the wrist on its black cord (`hand` 0|1, default 1). { type: "launch_key",
    // hand?, color?, cord? } — the cord loops round the wrist, the key hangs straight down a little below the hand.
    BODY.launch_key = {
      over: true,
      make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: a.cord || "#141414", "stroke-width": 0.9, "stroke-linecap": "round" }, g), head: el("path", { fill: a.color || "#c8231c", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), blade: el("path", { fill: "#b9bec2", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g) }),
      draw: (o, J, a) => {
        const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], p = lerpP(e, h, 0.8), dx = h[0] - e[0], dy = h[1] - e[1], l = Math.hypot(dx, dy) || 1, ax = [dx / l, dy / l], nx = [-ax[1], ax[0]];
        const a1 = add(p, mul(nx, 1.8)), a2 = add(p, mul(nx, -1.8)), low = a1[1] > a2[1] ? a1 : a2, k = add(low, [0.3, 6.4]);
        o.cord.setAttribute("d", `M${P(a1)} Q${P(add(p, mul(ax, 1.5)))} ${P(a2)} Q${P(add(p, mul(ax, -1.5)))} ${P(a1)} M${P(low)} L${P(k)}`);
        const [x, y] = k;
        o.head.setAttribute("d", `M${n2(x - 2.2)},${n2(y)} L${n2(x + 2.2)},${n2(y)} L${n2(x + 2.4)},${n2(y + 4.4)} L${n2(x - 2.4)},${n2(y + 4.4)} Z`);
        o.blade.setAttribute("d", `M${n2(x - 0.7)},${n2(y + 4.4)} L${n2(x + 0.8)},${n2(y + 4.4)} L${n2(x + 0.8)},${n2(y + 8.4)} L${n2(x)},${n2(y + 9)} L${n2(x - 0.7)},${n2(y + 8.4)} Z`);
      },
    };
  }

  // ---------------------------------------------------------------- H2-E028 cast items (crane operator, 2026-11-05)
  // ── H2-E028 cast items ──  (guide: guide/cast-items.md "Cast items (H2-E028)")
  // Hair: fringe_pixie (women's set v2 — Lily: very short cropped back and sides close to the head, a piecey choppy top and a LONG
  // side-swept fringe falling diagonally across the brow to the cheekbone on one side, beside the eye, never over it). Body:
  // arm_sling (Danny: a pale triangular sling holding one forearm bent across the chest, strap round the neck — it PINS that arm
  // whatever the pose / cycle gives: `lockArm`), camera_strap `lens: "long"` (Lily: a black camera with a long white telephoto lens
  // hanging on the strap, lens down). Prop: photo_cam (the same camera held up — lens forward, level; origin = the grip hand).
  // Pose: cam_eye (the camera at the eye: hand 1 on the grip, hand 0 under the lens).
  {
    const tufts = (r0, r1, a0, a1, n) => { let d = ""; for (let k = 0; k <= 2 * n; k++) { const a = (a0 + (a1 - a0) * (k / (2 * n))) * D2R, r = k % 2 ? r1 : r0; d += ` L${n2(r * Math.cos(a))},${n2(r * Math.sin(a))}`; } return d; };
    // ---- fringe_pixie: one outline per view. Front: the fringe parts high on the screen-right and falls to the screen-left cheekbone
    // in two pointed pieces, its inner edge outside the eye (also the wide eye); the screen-right side clipped close. Side: the fringe
    // swoops forward off the crown and hangs in front of the brow to the cheek, ahead of the eye. Back: a close cap, a piecey nape,
    // one tip of the fringe peeking past the head on the screen-right.
    HAIR.fringe_pixie = {
      side: "M-7.8,6.2 C-9.4,4.8 -10.6,2.4 -10.7,-1.2 C-10.7,-2.2 -10.5,-3 -10.24,-3.73" + tufts(10.9, 11.9, -160, -40, 5) + " C10.6,-6.4 12.6,-4.6 12.6,-2.2 C12.6,-0.4 12.2,1.4 11.6,2.8 L11.2,3.8 L10.7,1.8 L9.9,2.6 C9.9,0.4 9.8,-2.2 9,-3.8 C7.6,-5.2 4.8,-5.6 2.2,-5.2 C-0.2,-4.8 -2.2,-3.6 -3,-1.2 C-3.6,0.8 -3.8,2.4 -4.6,3.6 C-5.6,4.8 -6.6,5.6 -7.8,6.2 Z",
      front: "M10.2,-0.8 C10.6,-2.4 10.4,-4.2 9.44,-5.45" + tufts(10.9, 11.9, -30, -150, 5) + " C-10.6,-4 -11.4,-1.4 -11.6,0.6 C-11.7,1.6 -11.6,2.2 -11.6,2.2 C-11.4,4 -10.4,5.6 -8.8,6.8 L-8,4.8 L-6.8,5.2 C-6.4,2.6 -6.4,0 -6.2,-2.6 C-5.4,-4.6 -2.4,-5.4 0.6,-6.4 C3.2,-7.2 5.4,-8.4 6.8,-9.6 C8.2,-8.2 9.4,-5.8 9.8,-3.2 Z",
      back: "M-10.6,2.8 C-11,0 -10.8,-3 -9.44,-5.45" + tufts(10.9, 11.9, -150, -30, 5) + " C10.8,-3.6 11.4,-2.2 11.4,-1.2 C11.6,-0.6 12.2,2.4 11.6,4.8 L10.4,6.4 L10.2,4.6 C8.6,6.2 6.8,7 5.6,7 L4.2,8.2 L3,7.2 L1.4,8.6 L0,7.6 L-1.4,8.6 L-3,7.2 L-4.2,8.2 L-5.6,7 C-7.8,6.4 -9.8,5 -10.6,2.8 Z",
      lines: {
        side: "M3,-9.4 C6.6,-8.8 9.6,-6.8 11.2,-3.2 M1.2,-8.2 C5,-8.2 8.6,-6.6 10.6,-2.4 M-6.4,-6.6 C-7.4,-3.6 -7.6,-0.4 -7,3",
        front: "M5.4,-9.4 C1.4,-9 -5,-7.4 -9.2,2.6 M3,-10.4 C-1.6,-9.6 -6.8,-6.6 -10.2,1 M-1.4,-8.6 C-4.4,-7.8 -7,-5.8 -8.2,-0.6 M8.6,-6.4 C9.2,-5 9.6,-3.6 9.8,-2",
        back: "M0,-10.6 C-0.2,-6 -0.2,0 0,6.6 M-5.4,-10.6 C-7,-6 -7.2,-1 -5.8,5 M5.4,-10.6 C7,-6 7.2,-1 5.8,5",
      },
    };

    // ---- Danny's arm sling: { type: "arm_sling", hand?: 1, color? (#f2efe6), strap? (the cloth colour) }
    // lockArm: the elbow at the side under the shoulder, the forearm across the chest (≈ 90°), the hand near the opposite chest.
    // Side view: the forearm seen end-on (a short stub forward). The cloth wraps the forearm, its point at the elbow; the strap runs
    // from the wrist end up to the neck (front / side); back view: only the strap round the back of the neck.
    BODY.arm_sling = {
      over: true,
      lockArm: (J, a) => {
        const i = a.hand ?? 1, u = J.up, dn = mul(u, -1), perp = [-u[1], u[0]];
        if (J.view === "side") { const e = add(add(J.sh, mul(dn, 13.2)), mul(perp, -0.4)); J.elbow[i] = e; J.hand[i] = add(add(e, mul(perp, 7.4)), mul(u, 2.6)); return; }
        const sg = i === 0 ? -1 : 1;
        J.elbow[i] = add(add(J.sh, mul(perp, sg * 6.2)), mul(dn, 12.6));
        J.hand[i] = J.view === "back" ? add(add(J.elbow[i], mul(perp, -sg * 2.6)), mul(u, 1.2)) : add(add(J.sh, mul(perp, -sg * 3.4)), mul(dn, 9.2)); // back: the forearm goes out of sight in front of the body
      },
      make: (F, a, g) => {
        const c = a.color || "#f2efe6";
        return { st: thick(g, a.strap || c, 2.3, 1.1), c: el("path", { fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), f: el("path", { fill: "none", stroke: shadeOf(c, 0.8), "stroke-width": 0.55, "stroke-linecap": "round" }, g) };
      },
      draw: (o, J, a) => {
        const i = a.hand ?? 1, u = J.up, perp = [-u[1], u[0]], side = J.view === "side", n = J.neck;
        if (J.view === "back") { setD(o.st, `M${P(add(add(n, mul(perp, -4)), mul(u, -2.2)))} Q${P(add(n, mul(u, 0.6)))} ${P(add(add(n, mul(perp, 4)), mul(u, -2.2)))}`); o.c.setAttribute("d", ""); o.f.setAttribute("d", ""); return; }
        const E = J.elbow[i], H = J.hand[i], v = sub(H, E), l = Math.hypot(v[0], v[1]) || 1, d = mul(v, 1 / l);
        let nn = [-d[1], d[0]]; if (nn[0] * -u[0] + nn[1] * -u[1] < 0) nn = mul(nn, -1); // the cloth's belly hangs down (away from the head)
        const Hc = lerpP(E, H, side ? 0.7 : 0.8), w = side ? 1.5 : 1.9;
        const A = add(add(E, mul(d, -1.4)), mul(nn, -w)), B = add(Hc, mul(nn, -w)), C = add(Hc, mul(nn, w + 1.2)), D = add(lerpP(E, Hc, 0.35), mul(nn, w + (side ? 2.4 : 3.2))), X = add(add(E, mul(d, -2.4)), mul(nn, 1.4));
        o.c.setAttribute("d", `M${P(A)} L${P(B)} L${P(C)} Q${P(add(lerpP(Hc, D, 0.5), mul(nn, 0.8)))} ${P(D)} L${P(X)} Z`);
        o.f.setAttribute("d", `M${P(add(lerpP(A, B, 0.45), mul(nn, 0.6)))} L${P(add(X, mul(d, 1.4)))}`);
        if (side) { setD(o.st, `M${P(add(B, mul(d, -0.6)))} L${P(add(add(n, mul(perp, 1.4)), mul(u, -0.4)))}`); return; }
        const sg = i === 0 ? -1 : 1;
        setD(o.st, `M${P(add(B, mul(d, -0.8)))} L${P(add(add(n, mul(perp, -sg * 3.2)), mul(u, -0.6)))} M${P(add(A, mul(d, 0.6)))} L${P(add(add(n, mul(perp, sg * 3.2)), mul(u, -0.6)))}`);
      },
    };

    // ---- camera_strap `lens: "long"` (+ `lensColor?`): the same strap and black body, a long white telephoto lens hanging down from
    // it (a little forward in side view), a black band near the front, a dark front ring. Default camera_strap is unchanged.
    const cs0 = BODY.camera_strap;
    BODY.camera_strap = {
      over: true,
      make: (F, a, g) => {
        const o = cs0.make(F, a, g);
        if (a.lens === "long" && a.camera !== false) { o.tl = el("path", { fill: a.lensColor || "#f2f0ea", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); o.tb = el("path", { fill: "#1b1c1f", stroke: "none" }, g); o.tf = el("path", { fill: "#2a2d32", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); }
        return o;
      },
      draw: (o, J, a, st, F) => {
        cs0.draw(o, J, a, st, F);
        if (!o.tl) return;
        const back = J.view === "back", side = J.view === "side";
        [o.tl, o.tb, o.tf].forEach((x) => x.setAttribute("opacity", back ? 0 : 1));
        if (back) return;
        o.lens.setAttribute("opacity", 0); o.gl.setAttribute("d", "");
        const tip = add(J.sh, [side ? 2.8 : 0.4, 11]), top = [tip[0] + (side ? 0.6 : 0), tip[1] + 3.2];
        const dir = side ? [0.22, 0.975] : [0, 1], len = 11, q = (t, w) => { const c = add(top, mul(dir, len * t)), nn = [-dir[1], dir[0]]; return [add(c, mul(nn, w)), add(c, mul(nn, -w))]; };
        const band = (t0, t1, w0, w1) => { const [a0, b0] = q(t0, w0), [a1, b1] = q(t1, w1); return `M${P(a0)} L${P(a1)} L${P(b1)} L${P(b0)} Z`; };
        o.tl.setAttribute("d", band(0, 0.94, 1.6, 2.0));
        o.tb.setAttribute("d", band(0.66, 0.76, 1.85, 1.9));
        o.tf.setAttribute("d", band(0.92, 1, 2.05, 2.05));
      },
    };

    // ---- photo_cam: the camera held up — black body (grip at the origin = the hand), viewfinder hump on top-back, a long white
    // telephoto lens forward along +x, a black band near the front and a dark front ring. { type: "photo_cam", color?, lensColor? }
    PROPS.photo_cam = (g, o) => {
      const c = (o && o.color) || "#1b1c1f", lc = (o && o.lensColor) || "#f2f0ea";
      el("path", { d: "M-3.6,-3.6 L2.6,-3.6 L2.6,2.4 L-3.6,2.4 Z M-2.4,-3.6 L-1.8,-5.2 L1,-5.2 L1.6,-3.6 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); // body + finder hump
      el("path", { d: "M2.6,-2.8 L17.2,-3.3 L17.2,1.3 L2.6,0.8 Z", fill: lc, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); // the lens
      el("path", { d: "M2.6,-2.8 L3.6,-2.84 L3.6,0.84 L2.6,0.8 Z", fill: "#1b1c1f", stroke: "none" }, g); // mount ring
      el("path", { d: "M12,-3.12 L13.6,-3.18 L13.6,1.18 L12,1.12 Z", fill: "#1b1c1f", stroke: "none" }, g); // the black band
      el("path", { d: "M17.2,-3.5 L18.2,-3.5 L18.2,1.5 L17.2,1.5 Z", fill: "#2a2d32", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); // front ring
      el("path", { d: "M5,-2.2 L11,-2.4", stroke: "#ffffff", "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.8 }, g); // gloss
    };
    PROP_UPRIGHT.add("photo_cam");
    // ---- cam_eye: the photo_cam at the eye (hand 1 on the grip by the face, hand 0 under the lens; the lens level forward)
    POSE.cam_eye = () => ({ lean: 2, legs: [{ a: 7, k: 3 }, { a: -6, k: 1 }], arms: [{ ik: [21.6, -81.6], elbow: "down" }, { ik: [12.6, -83.4], elbow: "down" }] });
  }

  // ---------------------------------------------------------------- H2-E028 fix pass (agent Y, 2026-11-05) — additive only
  // Body `sleeve_char { hand?: 1, color? (#211e1c), skin? (#d4594a) }`: the forearm's sleeve burnt black from the elbow to the
  // cuff (ragged, ash-grey scorched edge, a torn burn hole showing red skin). List it after the garment.
  // Poses: lie_back_legs_up (on the back, knees bent, calves level ≈ 22 units up — resting on a crate; like lie_back the actor's x
  // is the FEET end, the head ≈ 70 units behind), sit_reach_down (seated, turned, leaning far over the seat side, one hand down at
  // the floor panel by the feet — key `hands` to the exact switch), sit_reach_turn (the same, the hand twisted: the turn).
  {
    BODY.sleeve_char = {
      over: true,
      make: (F, a, g) => ({
        s: thick(g, a.color || "#211e1c", 6.8, 4.8),
        r: el("path", { fill: "none", stroke: "#6b6660", "stroke-width": 0.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        k: el("path", { fill: a.skin || "#d4594a", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g),
      }),
      draw: (o, J, a) => {
        const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1, d = mul(v, 1 / l), nv = [-d[1], d[0]];
        const A = lerpP(e, h, 0.02), B = lerpP(e, h, 0.84);
        setD(o.s, `M${P(A)} L${P(B)}`);
        // ragged cuff: a zigzag of burnt threads past the cuff + a scorched grey line along the upper edge
        let z = ""; [-2.2, -1.1, 0, 1.1, 2.2].forEach((k, j) => { const b = add(B, mul(nv, k)); z += `M${P(b)} L${P(add(b, mul(d, j % 2 ? 1.1 : 2)))} `; });
        o.r.setAttribute("d", `${z}M${P(add(lerpP(e, h, 0.12), mul(nv, 2.2)))} L${P(add(lerpP(e, h, 0.7), mul(nv, 2.3)))}`);
        const c = lerpP(e, h, 0.48), q = (t, w) => P(add(add(c, mul(d, t)), mul(nv, w)));
        o.k.setAttribute("d", `M${q(-3.4, 0.2)} L${q(-1.6, 1.5)} L${q(0.4, 1.1)} L${q(2.6, 1.6)} L${q(3.6, -0.2)} L${q(1.2, -1.3)} L${q(-1.2, -1.0)} Z`);
      },
    };
    // Body `palm_cut { hand?: 1, color? (#8a2a1e) }`: an open cut across the palm — the hand drawn as a pale palm with a red-brown
    // slash and one drip (reads at medium / close size; never gory).
    BODY.palm_cut = {
      over: true,
      make: (F, a, g) => ({ p: el("circle", { r: 3.2, fill: "#f4efe6", stroke: INK, "stroke-width": 0.9 }, g), c: el("path", { fill: "none", stroke: a.color || "#8a2a1e", "stroke-width": 1.2, "stroke-linecap": "round" }, g) }),
      draw: (o, J, a) => {
        const h = J.hand[a.hand ?? 1];
        o.p.setAttribute("cx", n2(h[0])); o.p.setAttribute("cy", n2(h[1]));
        // H2-E030 engine pass D: `fresh: true` (or `drip: false`) = a fresh cut: one thin dark-red line across the palm, no drip
        if (a.fresh || a.drip === false) { o.c.setAttribute("stroke-width", 0.75); o.c.setAttribute("stroke", a.color || "#6e1612"); o.c.setAttribute("d", `M${n2(h[0] - 1.9)},${n2(h[1] - 0.9)} Q${n2(h[0])},${n2(h[1] + 0.35)} ${n2(h[0] + 1.9)},${n2(h[1] + 0.8)}`); return; }
        o.c.setAttribute("d", `M${n2(h[0] - 1.7)},${n2(h[1] - 1)} L${n2(h[0] + 1.7)},${n2(h[1] + 0.9)} M${n2(h[0] + 0.4)},${n2(h[1] + 0.3)} L${n2(h[0] + 0.5)},${n2(h[1] + 3.6)}`);
      },
    };
    POSE.lie_back_legs_up = () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, legs: [{ a: 58, k: 58 }, { a: 52, k: 52 }], arms: [{ a: 12, e: 6 }, { a: -8, e: 6 }] });
    POSE.sit_reach_down = () => ({ lean: 76, bob: 26, ht: 10, legs: [{ ik: [7, 0], bend: "up" }, { ik: [5, 0], bend: "up" }], arms: [{ a: 40, e: 30 }, { ik: [22, -2], elbow: "down" }] });
    POSE.sit_reach_turn = () => ({ lean: 79, bob: 27, ht: 13, legs: [{ ik: [7, 0], bend: "up" }, { ik: [5, 0], bend: "up" }], arms: [{ a: 44, e: 34 }, { ik: [22, -1], elbow: "down" }] });
    // Props for a cab switch turn (stage `prop` objects drawn exactly over the painted ones; key `go: { to: same, spin: 90 }`):
    // isolator_knob (a red battery-isolator T-knob on its square plate, origin = the spindle; bar vertical at rot 0),
    // ignition_key (a silver key hanging from its slot, origin = the slot, the blade down at rot 0).
    PROPS.isolator_knob = (g, o) => {
      const c = (o && o.color) || "#c8372a";
      el("circle", { r: 3.4, fill: shadeOf(c, 0.75), stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: "M-1.3,-4.4 C-1.3,-5.2 1.3,-5.2 1.3,-4.4 L1.3,4.4 C1.3,5.2 -1.3,5.2 -1.3,4.4 Z", fill: c, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M0,-3.6 L0,-1.4", stroke: "#f6e7d8", "stroke-width": 0.55, "stroke-linecap": "round" }, g);
    };
    PROPS.ignition_key = (g, o) => {
      const c = (o && o.color) || "#c3c8cc";
      el("circle", { r: 1.5, fill: "#2a2d30", stroke: INK, "stroke-width": 0.5 }, g);
      el("path", { d: "M-1.6,1 C-1.6,-0.2 1.6,-0.2 1.6,1 L1.6,3.4 C1.6,4.4 -1.6,4.4 -1.6,3.4 Z M-0.55,4.2 L0.55,4.2 L0.55,10 L-0.2,10.6 L-0.55,10 L-0.55,9.2 L0.2,8.6 L-0.55,8 Z", fill: c, stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g);
    };
  }

  // ===== H2-E029 cast items ===== (assassin × zombie, 2026-11-06, engine agent B). Guide: pipeline/h2/guide/cast-items.md
  // "Cast items (H2-E029)" (items, hair) + guide/set-pieces.md "H2-E029" (rope / water / charge poses). All additive: only cast
  // entries that name the new options change. Items: jacket `collar: "roll"`, beard `style: "goatee"`, shades `rim`, body robe,
  // body chain_ankle (the cuff), hair fringe_bob + low_bun (women's set v2), prop charge; poses rope_drop (+ _front / _back),
  // rope_brake, rope_tuck, rope_kick, slide_send, dive, swim_under (+ cycle), tread (+ cycle), z_climb_side / z_climb_back
  // (+ cycles), z_slip.
  {
    // ---- jacket `collar: "roll"`: a roll-neck sweater — a thick rolled band round the neck in the jacket colour, one fold line
    { const m0 = BODY.jacket.make, d0 = BODY.jacket.draw;
      BODY.jacket.make = (F, a, g) => { const o = m0(F, a, g); if (a && a.collar === "roll") { const c = a.color || "#c49a5c"; o.roll29 = el("path", { fill: c, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g); o.rollLn29 = el("path", { fill: "none", stroke: shadeOf(c, 0.6), "stroke-width": 0.75, "stroke-linecap": "round" }, g); } return o; };
      BODY.jacket.draw = (o, J, a, ...rest) => {
        d0(o, J, a, ...rest); // st / F pass through (motion 3 coat hem)
        if (!o.roll29) return;
        const u = J.up, pp = [-u[1], u[0]], side = J.view === "side", w = side ? 3.9 : 5.6, hh = 2.1, c = add(lerpP(J.sh, J.neck, 0.45), mul(u, 0.9));
        const at = (x, y) => add(add(c, mul(pp, x)), mul(u, y));
        o.roll29.setAttribute("d", `M${P(at(-w, hh))} Q${P(at(0, hh + 1.1))} ${P(at(w, hh))} Q${P(at(w + 1.1, 0))} ${P(at(w, -hh))} Q${P(at(0, -hh - 1.2))} ${P(at(-w, -hh))} Q${P(at(-w - 1.1, 0))} ${P(at(-w, hh))} Z`);
        o.rollLn29.setAttribute("d", `M${P(at(-w + 0.6, -0.2))} Q${P(at(0, 0.5))} ${P(at(w - 0.6, -0.2))}`);
      };
    }
    // ---- beard `style: "goatee"`: a moustache joined round the mouth to a pointed chin beard (bald doorman: grey #9a9a9a)
    { const GOATEE = {
        side: "M1.6,3.6 C3,2.5 5.8,2.3 8.5,2.9 C9.4,3.2 9.6,4.1 9.1,4.8 C8.9,6.6 8.4,8.4 7.3,10 C6.3,11.4 5.2,12.6 4.1,13.5 C3.4,12.4 2.8,11 2.6,9.6 C2.4,8.4 2.6,7.4 3.2,6.9 C4.6,7 6,6.8 7,6.4 C7.2,5.6 7,5 6.4,4.8 C5,4.6 3.2,4.6 1.6,3.6 Z",
        front: "M-4.8,4.3 C-3.6,2.8 -1.3,2.7 0,3.3 C1.3,2.7 3.6,2.8 4.8,4.3 C5,5.1 4.6,5.7 3.9,5.9 C3.9,7.7 3.3,9.7 1.9,11.3 C1.3,12.1 0.7,12.9 0,13.7 C-0.7,12.9 -1.3,12.1 -1.9,11.3 C-3.3,9.7 -3.9,7.7 -3.9,5.9 C-4.6,5.7 -5,5.1 -4.8,4.3 Z",
        back: "" };
      const fr0 = FACEWEAR.beard.frame;
      FACEWEAR.beard.frame = (p, w, F, view, ex, gz) => { if (fr0) fr0(p, w, F, view, ex, gz); if (w.style === "goatee" && p.__gv29 !== view) { p.setAttribute("d", GOATEE[view] || ""); p.__gv29 = view; } };
      // setView re-writes the full beard path on a view change: forget the cached view so the next frame puts the goatee back
    }
    // ---- shades `rim: "#c9a24a"`: the lens outline + the temple arm in that colour (gold-rimmed sunglasses)
    { const in0 = FACEWEAR.shades.init; FACEWEAR.shades.init = (p, w, F) => { if (in0) in0(p, w, F); if (w.rim) { p.setAttribute("stroke", w.rim); p.setAttribute("stroke-width", 1.2); } }; }
    // ---- body robe: a long white silk dressing gown — the boxing robe's cut (long, sleeves, wrap lapel) with a tied sash
    //   { type: "robe", color? (#f4f2ec), sash? (a shade darker) }
    BODY.robe = {
      make: (F, a, g) => BODY.boxing_robe.make(F, Object.assign({}, a, { color: a.color || "#f4f2ec", belt: a.sash || a.belt || shadeOf(a.color || "#f4f2ec", 0.86) }), g),
      draw: (o, J, a) => BODY.boxing_robe.draw(o, J, a),
    };
    // ---- body chain_ankle: a steel cuff round one ankle (the chain itself = stage object chain_ankle from the cuff to the ring);
    //   { type: "chain_ankle", foot?: 0 | 1 (0 = the near leg), color?, tail?: n (a few loose links hanging from the cuff) }
    BODY.chain_ankle = {
      over: true,
      make: (F, a, g) => ({ c: el("path", { fill: a.color || "#8f969c", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g), l: el("path", { fill: "none", stroke: INK, "stroke-width": 0.75, "stroke-linecap": "round" }, g) }),
      draw: (o, J, a) => {
        const i = a.foot ?? 0, k = J.knee[i], f = J.foot[i], d = sub(f, k), L0 = Math.hypot(d[0], d[1]) || 1, u = [d[0] / L0, d[1] / L0], n = [-u[1], u[0]], c = add(f, mul(u, -2.2));
        const q = (x, y) => add(add(c, mul(u, x)), mul(n, y));
        o.c.setAttribute("d", `M${P(q(-1.3, -2.3))} L${P(q(1.3, -2.3))} Q${P(q(1.7, 0))} ${P(q(1.3, 2.3))} L${P(q(-1.3, 2.3))} Q${P(q(-1.7, 0))} ${P(q(-1.3, -2.3))} Z`);
        let dd = `M${P(q(-0.2, -1.6))} L${P(q(-0.2, 1.6))}`;
        for (let j = 0; j < (a.tail || 0); j++) { const y0 = c[1] + 1.6 + j * 1.9, x0 = c[0] + 0.4 * Math.sin(j * 1.7); dd += j % 2 ? ` M${n2(x0)},${n2(y0 - 0.8)} L${n2(x0)},${n2(y0 + 0.8)}` : ` M${n2(x0 - 0.6)},${n2(y0)} a0.6,0.95 0 1,0 1.2,0 a0.6,0.95 0 1,0 -1.2,0`; }
        o.l.setAttribute("d", dd);
      },
    };
    // ---- bandage_arm `wrap: true`: a wider bandage with an ink edge and wrap lines (reads over a white sleeve: the Duke's robe)
    { const m0 = BODY.bandage_arm.make, d0 = BODY.bandage_arm.draw;
      BODY.bandage_arm.make = (F, a, g) => { const o = m0(F, a, g); if (a && a.wrap) { o.b.setAttribute("stroke-width", 5.4); o.w29 = el("path", { fill: "none", stroke: INK, "stroke-width": 0.7, "stroke-linecap": "round" }, g); } return o; };
      BODY.bandage_arm.draw = (o, J, a) => { d0(o, J, a); if (!o.w29) return; const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], p1 = lerpP(e, h, 0.3), p2 = lerpP(e, h, 0.72), d = sub(p2, p1), L0 = Math.hypot(d[0], d[1]) || 1, u = [d[0] / L0, d[1] / L0], nn = [-u[1] * 2.8, u[0] * 2.8]; let w = `M${P(add(p1, nn))} L${P(add(p2, nn))} M${P(sub(p1, nn))} L${P(sub(p2, nn))}`; for (const k of [0.22, 0.5, 0.78]) { const q = lerpP(p1, p2, k); w += ` M${P(add(sub(q, nn), mul(u, -0.9)))} L${P(add(add(q, nn), mul(u, 0.9)))}`; } o.w29.setAttribute("d", w); };
    }
    // ---- hair (women's set v2, ONE outline each)
    // fringe_bob (Jade): a sharp jaw-length bob — dead-straight blunt fringe just above the eyes, straight vertical curtains,
    // a crisp level hem at the jaw (y 9.2), square corners everywhere; a gloss band on the crown. Side: the straight fringe at the
    // front, the curtain edge straight down behind the eye, a straight hem, no flips.
    HAIR.fringe_bob = {
      side: "M-0.8,9.2 L-11.7,9.2 L-11.9,3.6 C-12.7,-4.6 -8.4,-12.4 0.2,-12.6 C6.8,-12.6 11.4,-8.6 11.1,-3.4 L11,-1.9 L-0.8,-1.9 Z",
      front: "M-11.9,9.2 L-11.9,0.4 C-12.9,-7.8 -7,-12.8 0,-12.8 C7,-12.8 12.9,-7.8 11.9,0.4 L11.9,9.2 L7.7,9.2 L7.7,-1.9 L-7.7,-1.9 L-7.7,9.2 Z",
      back: "M-11.9,9.2 L-11.9,0.4 C-12.9,-7.8 -7,-12.8 0,-12.8 C7,-12.8 12.9,-7.8 11.9,0.4 L11.9,9.2 Z",
      lines: {
        side: "M8.6,-1.9 L8.6,-4.4 M6,-1.9 L6,-4.6 M3.4,-1.9 L3.4,-4.6 M-4.2,9.2 L-4.2,2.4 M-7.4,9.2 L-7.4,1.4 M-10,9.2 L-10,3.2",
        front: "M-4.8,-1.9 L-4.8,-4.6 M-1.6,-1.9 L-1.6,-4.8 M1.6,-1.9 L1.6,-4.8 M4.8,-1.9 L4.8,-4.6 M-10,9.2 L-10,2.6 M10,9.2 L10,2.6",
        back: "M0,-12.6 L0,9.2 M-5.6,-11.6 L-5.6,9.2 M5.6,-11.6 L5.6,9.2",
      },
      gloss: { side: "M-6.4,-8.6 C-3.4,-10.4 2,-10.6 5.4,-9", front: "M-6.6,-8.8 C-3,-10.6 3,-10.6 6.6,-8.8", back: "M-6.6,-8.8 C-3,-10.6 3,-10.6 6.6,-8.8" },
    };
    // low_bun (the croupier): hair pulled back smooth from the brow into a neat round bun LOW at the nape (side: behind the neck,
    // below the crown line); `streak: "<colour>"` on the cast hair = thin lighter streaks swept back into it (grey-streaked:
    // { style: "low_bun", color: "#4a4744", streak: "#b9b6b0" }).
    HAIR.low_bun = {
      side: "M8.6,-5.4 C9.2,-9.4 5.6,-12.2 0.4,-12.2 C-5.8,-12.2 -10.6,-8.4 -11,-2.4 C-13.4,-1.6 -15.6,1.4 -15.4,4.6 C-15.2,8 -12.6,10 -9.8,9.6 C-8.2,9.4 -7,8.4 -6.6,7 C-5.2,4.4 -3.6,1.8 -3,-0.8 C-2.4,-3 0.2,-4.8 3.4,-5.2 C5.4,-5.4 7.2,-5.2 8.6,-5.4 Z",
      front: "M-10.4,1.2 C-11.4,-8 -6.4,-12.6 0,-12.6 C6.4,-12.6 11.4,-8 10.4,1.2 C9.6,-2.6 8,-5.4 5.4,-6.6 C3.4,-7.4 1.2,-7 0,-6.4 C-1.2,-7 -3.4,-7.4 -5.4,-6.6 C-8,-5.4 -9.6,-2.6 -10.4,1.2 Z",
      back: "M-10.2,1 C-11.2,-8 -6,-12.8 0,-12.8 C6,-12.8 11.2,-8 10.2,1 C9.2,3.6 6.8,4.4 4.2,3.6 C5.8,4.8 5.6,9.4 2.6,10.6 C1,11.2 -1,11.2 -2.6,10.6 C-5.6,9.4 -5.8,4.8 -4.2,3.6 C-6.8,4.4 -9.2,3.6 -10.2,1 Z",
      lines: {
        side: "M7.4,-7.4 C3,-10.2 -4.4,-9.6 -9.4,-4.6 M5.4,-5.6 C0.6,-8 -5.8,-6.6 -10,-1.8 M-12.6,1.8 C-11.6,4 -12,6.8 -13.6,8 M-13.8,3 C-13,5.2 -11.4,6.6 -9.4,6.8",
        front: "M0,-12.4 C-0.2,-10 -0.2,-8.2 0,-6.6 M-4.6,-11.6 C-6.6,-9.4 -8.6,-5.4 -9.4,-1.4 M4.6,-11.6 C6.6,-9.4 8.6,-5.4 9.4,-1.4",
        back: "M-8,-8.6 C-5.6,-4.4 -3.4,0 -1.6,3.8 M8,-8.6 C5.6,-4.4 3.4,0 1.6,3.8 M0,-12.4 L0,3.6 M-3.6,6 C-1.6,8.4 1.6,8.4 3.6,6 M-2.8,4.6 C-1,3.6 1,3.6 2.8,4.6",
      },
      streak: {
        side: "M7,-8.6 C2.4,-11 -4.6,-10.6 -9.4,-5.8 C-4.8,-9.2 1.6,-9.6 7,-8.6 Z M6.2,-6.6 C1.6,-8.6 -4.6,-7.8 -9.8,-3 C-5,-6.6 1,-7.4 6.2,-6.6 Z M-13.4,2.6 C-12.4,4.6 -12.8,7 -14.2,7.8 C-13.4,6.6 -13.2,4.4 -13.4,2.6 Z",
        front: "M-3,-12.2 C-5.6,-10 -7.6,-6.6 -8.4,-2.6 C-7,-6.4 -5.2,-9.6 -3,-12.2 Z M4.4,-12 C6.6,-9.8 8.2,-6.4 8.8,-2.8 C7.6,-6.2 6.2,-9.4 4.4,-12 Z",
        back: "M-6.6,-10.2 C-4.6,-5.6 -3,-1.2 -1.4,3.4 C-3.4,-0.8 -5.2,-5.2 -6.6,-10.2 Z M6.6,-10.2 C4.6,-5.6 3,-1.2 1.4,3.4 C3.4,-0.8 5.2,-5.2 6.6,-10.2 Z M-2.6,8.6 C-0.8,9.6 0.8,9.6 2.6,8.6 C0.8,10.2 -0.8,10.2 -2.6,8.6 Z",
      },
    };
    // ---- prop charge: a small black block the size of a phone (held flat across the fingers), one tiny red light, no text;
    //   { type: "charge", light?: false (dark), blink?: true (the light pulses once a second) }
    PROPS.charge = (g, o) => {
      el("path", { d: "M-2.6,-3.4 L5,-3.4 Q5.8,-3.4 5.8,-2.6 L5.8,0.4 Q5.8,1.2 5,1.2 L-2.6,1.2 Q-3.4,1.2 -3.4,0.4 L-3.4,-2.6 Q-3.4,-3.4 -2.6,-3.4 Z", fill: "#1b1c1f", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-2.2,-2.6 L4.6,-2.6", stroke: "#4a4e55", "stroke-width": 0.55, "stroke-linecap": "round" }, g);
      const off = o && o.light === false, halo = el("circle", { cx: 4, cy: -1.1, r: 1.5, fill: "#ff3a2a", opacity: off ? 0 : 0.32 }, g), led = el("circle", { cx: 4, cy: -1.1, r: 0.6, fill: off ? "#4a1512" : "#ff2a1e" }, g);
      if (!off && o && o.blink) g.__tick = (t) => { const k = (t % 1) < 0.5 ? 1 : 0.25; led.setAttribute("opacity", k); halo.setAttribute("opacity", n2(0.32 * k)); };
    };
    // ---- poses: the rope (B1). Side view faces the rope; the actor's y = the feet as always, but a rope_drop rider is placed by
    // its HIP (46 units above the feet; bob 0 in every rope pose). Hand 0 = the guide hand high on the rope, hand 1 = the brake hand
    // behind the hip; the rope object threads guide hand → descender (front of the hip) → brake hand → the tail.
    POSE.rope_drop = () => ({ lean: -4, ht: 10, air: true, legs: [{ a: 24, k: 36 }, { a: 10, k: 22 }], arms: [{ ik: [4, -100], elbow: "fwd" }, { ik: [-7, -46], elbow: "back" }] });
    POSE.rope_drop_front = () => ({ view: "front", ht: 8, air: true, legs: [{ a: 7, k: 16 }, { a: 7, k: 16 }], arms: [{ ik: [-1.5, -101] }, { ik: [8.5, -45] }] });
    POSE.rope_drop_back = () => ({ view: "back", ht: 6, air: true, legs: [{ a: 7, k: 16 }, { a: 7, k: 16 }], arms: [{ ik: [-1.5, -101] }, { ik: [8.5, -45] }] });
    POSE.rope_brake = () => ({ lean: -14, ht: 6, air: true, legs: [{ a: 52, k: 44 }, { a: 40, k: 34 }], arms: [{ ik: [6, -98], elbow: "fwd" }, { ik: [-10, -44], elbow: "back" }] });
    POSE.rope_tuck = () => ({ lean: -10, ht: 0, air: true, legs: [{ a: 96, k: 126 }, { a: 88, k: 118 }], arms: [{ ik: [5, -99], elbow: "fwd" }, { ik: [-8, -46], elbow: "back" }] });
    POSE.rope_kick = () => ({ lean: -34, ht: -8, air: true, legs: [{ a: 90, k: 2 }, { a: 84, k: 6 }], arms: [{ ik: [-6, -94], elbow: "fwd" }, { ik: [-16, -46], elbow: "back" }] });
    // sliding the charge across the carpet: crouched low, the hand swept forward along the floor (release the prop here)
    POSE.slide_send = () => ({ lean: 50, bob: 22, ht: 6, legs: [{ ik: [12, 0] }, { ik: [-14, 0], bend: "down" }], arms: [{ a: -34, e: 24 }, { ik: [31, -15], elbow: "down" }] });
    // ---- poses: water (B2). swim_under / dive are drawn lying along the swim (rot about the hip) and LIFTED so the actor's y =
    // the hip line (not the feet): place a swimmer by its body line, fixed `s`, offWalk. tread: upright, the water at the neck
    // (sink ≈ 0.86, edge "water").
    CYCLE.swim_under = (ph) => {
      const th = ph * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th), arm = 94 + 64 * c, elb = 64 * Math.max(0, s) * (1 - Math.max(0, c));
      return { lean: 0, rot: 90, pivot: [0, -46], lift: -46, ht: -80, air: true, legs: [{ a: 4 + 16 * (1 - c), k: 52 * (1 - c) }, { a: 2 + 13 * (1 - c), k: 46 * (1 - c) }], arms: [{ a: arm + 5, e: elb }, { a: arm - 5, e: elb * 0.9 }] };
    };
    POSE.swim_under = () => CYCLE.swim_under(0);
    POSE.dive = () => ({ ...CYCLE.swim_under(0), rot: 122, ht: -60 });
    CYCLE.tread = (ph) => {
      const th = ph * 2 * Math.PI, s = Math.sin(th), c = Math.cos(th);
      return { lean: 4, ht: -6, air: true, lift: 1.6 * Math.sin(2 * th), legs: [{ a: 28 + 22 * s, k: 52 + 30 * c }, { a: 28 - 22 * s, k: 52 - 30 * c }], arms: [{ a: 76 + 16 * s, e: 24 + 16 * c }, { a: 72 - 16 * s, e: 28 - 16 * c }] };
    };
    POSE.tread = () => CYCLE.tread(0.25);
    // the dead clawing up a vertical side to the right (a half-sunk bus seen end-on): arms over the edge, knees scrabbling
    CYCLE.z_climb_side = (ph) => { const th = ph * 2 * Math.PI, s = Math.sin(th); return { lean: 14, ht: -14, air: true, legs: [{ a: 62 + 22 * s, k: 86 + 24 * s }, { a: 44 - 22 * s, k: 66 - 24 * s }], arms: [{ a: 160 + 12 * s, e: -14 }, { a: 150 - 12 * s, e: -8 }] }; };
    POSE.z_climb_side = () => CYCLE.z_climb_side(0.25);
    // seen from behind, clawing up the side facing you (bus side): arms up alternately slapping the roof edge, legs kicking
    CYCLE.z_climb_back = (ph) => { const th = ph * 2 * Math.PI, s = Math.sin(th); return { view: "back", ht: -10, air: true, legs: [{ a: 10 + 14 * Math.max(0, s), k: 30 * Math.max(0, s) }, { a: 10 + 14 * Math.max(0, -s), k: 30 * Math.max(0, -s) }], arms: [{ a: 158 + 16 * s, e: -24 }, { a: 158 - 16 * s, e: -24 }] }; };
    POSE.z_climb_back = () => CYCLE.z_climb_back(0.25);
    // knocked off a side, falling back into the water: arms flung up, leaning back
    POSE.z_slip = () => ({ lean: -30, ht: -14, air: true, legs: [{ a: 42, k: 18 }, { a: 22, k: 40 }], arms: [{ a: 162, e: 10 }, { a: 132, e: 22 }] });
  }
  // ===== H2-E029 cast items END =====
