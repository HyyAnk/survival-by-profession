  // ================================================================ H2-E043 ENGINE PASS C · rig items (2026-12-05, no motion level: new names only)
  // guide/cast-items.md "H2-E043 pass C — small items". Shots / cast without these names draw exactly as before.
  //   PROP shells_palm { n? (1: shotgun shells lying in the open palm, 0–8), color? ("#b8262b") } — screen-up; the count step `count_shells`
  //     (stage) raises n one shell at a time.
  //   PROP count_fingers { n (0–5: fingers up; 0 = a fist) } — screen-up; the counting hand of the `count` step (stage).
  //   PROP hand_flares { n? (1–3 red hand flares in the fist), lit?: t | true | false (the first one struck at shot time t: a flash, then the
  //     red flame, sparks and rising pink smoke), smoke?: true, color? ("#c8322a") } — screen-up. Add a `glow` with `follow` for its light.
  //   PROP ring_box { open?: t | true | false (the lid flips up at t), color? ("#6d1530" velvet), ring?: true, glint?: [[t0, t1]] } — a small
  //     velvet ring box held up in the palm; open = a gold ring in the cream slot.
  //   PROP ring { color? ("#e2b93b"), stone?: true, glint?: [[t0, t1]] } — a gold ring worn on that hand (drawn round the fist, a small
  //     stone, a star glint inside `glint`); BODY ring { hand? (0), color?, stone?, glint? } = the same ring on a cast variant.
  //   FACEWEAR face_rag { color? ("#8b8f7c") } — a cloth tied over the nose and mouth: the lower face covered (the mouth hidden), a knot and
  //     two tails at the back of the head.
  //   POSES shell_thumb43 (the gun held low across the waist, the lead hand cupped under the loading port, head down), shell_look43 (the lead
  //     hand palm-up at the chest, the gun at the hip, looking down into the palm), hang_strap43 (hanging: both arms straight up holding a strap,
  //     legs loose), carry2_43 (an arm round a shoulder on each side: both arms out and up — the hurt one in a two-man carry; the stage puts the
  //     hands on the helpers' shoulders).
  {
    const nC = (v) => (Math.round(v * 100) / 100).toString();
    for (const k of ["shells_palm", "count_fingers", "hand_flares", "ring_box", "ring"]) if (PROPS[k]) throw new Error("H2 rig: E043C prop name taken: " + k);
    if (FACEWEAR.face_rag) throw new Error("H2 rig: E043C facewear name taken: face_rag");
    if (BODY.ring) throw new Error("H2 rig: E043C body name taken: ring");
    const inR = (L, t) => Array.isArray(L) && L.some((r) => Array.isArray(r) && t >= r[0] && t < (r[1] ?? 1e9));
    const star = (c, r) => `M${nC(c[0])},${nC(c[1] - r)} L${nC(c[0] + r * 0.22)},${nC(c[1] - r * 0.22)} L${nC(c[0] + r)},${nC(c[1])} L${nC(c[0] + r * 0.22)},${nC(c[1] + r * 0.22)} L${nC(c[0])},${nC(c[1] + r)} L${nC(c[0] - r * 0.22)},${nC(c[1] + r * 0.22)} L${nC(c[0] - r)},${nC(c[1])} L${nC(c[0] - r * 0.22)},${nC(c[1] - r * 0.22)} Z`;

    // ---- shotgun shells in the open palm
    const shell = (g, x, y, a, col) => {
      const s = el("g", { transform: `translate(${nC(x)},${nC(y)}) rotate(${nC(a)})` }, g);
      el("path", { d: "M-2.1,-0.72 L1.2,-0.72 L1.2,0.72 L-2.1,0.72 C-2.5,0.72 -2.5,-0.72 -2.1,-0.72 Z", fill: col, stroke: INK, "stroke-width": 0.42, "stroke-linejoin": "round" }, s);
      el("path", { d: "M1.2,-0.8 L2.3,-0.8 L2.3,0.8 L1.2,0.8 Z", fill: "#d8b040", stroke: INK, "stroke-width": 0.42, "stroke-linejoin": "round" }, s);
    };
    PROPS.shells_palm = (g, o) => {
      const n = Math.max(0, Math.min(8, Math.round(o.n ?? 1))), col = o.color || "#b8262b";
      el("path", { d: "M-3.4,0.9 C-1.6,1.9 1.6,1.9 3.6,0.7", fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round" }, g); // the cupped palm
      const spots = [[-0.6, -0.15, -6], [0.9, -0.2, 8], [-1.4, -1.2, 14], [0.4, -1.35, -10], [1.6, -1.25, 4], [-0.4, -2.35, -4], [1.1, -2.4, 12], [0.2, -3.3, -8]];
      for (let i = 0; i < n; i++) shell(g, spots[i][0], spots[i][1], spots[i][2], col);
    };
    PROP_UPRIGHT.add("shells_palm");

    // ---- a counting hand: n fingers up
    PROPS.count_fingers = (g, o) => {
      const n = Math.max(0, Math.min(5, Math.round(o.n ?? 1)));
      el("circle", { cx: 0, cy: 0, r: 1.55, fill: INK }, g); // the fist
      const F = [[-1.3, -3.6], [-0.45, -4.3], [0.45, -4.3], [1.3, -3.7], [2.6, -1.9]]; // index, middle, ring, little, thumb (side)
      const order = n === 5 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3].slice(0, n);
      for (const i of order) { const b = i === 4 ? [1.1, -0.4] : [F[i][0] * 0.55, -0.9]; el("path", { d: `M${nC(b[0])},${nC(b[1])} L${nC(F[i][0])},${nC(F[i][1])}`, stroke: INK, "stroke-width": 0.95, "stroke-linecap": "round" }, g); }
    };
    PROP_UPRIGHT.add("count_fingers");

    // ---- red hand flares: n in the fist, the first one struck at `lit`
    PROPS.hand_flares = (g, o) => {
      const n = Math.max(1, Math.min(3, Math.round(o.n ?? 1))), col = o.color || "#c8322a";
      const xs = n === 1 ? [0] : n === 2 ? [-0.9, 0.9] : [-1.7, 0, 1.7];
      const caps = [];
      xs.forEach((x, i) => {
        const tg = el("g", { transform: `translate(${nC(x)},0) rotate(${nC(i === 0 ? 0 : (i - (n - 1) / 2) * 4)})` }, g);
        el("path", { d: "M-0.8,-5.6 L0.8,-5.6 L0.8,6.2 C0.8,6.7 -0.8,6.7 -0.8,6.2 Z", fill: col, stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, tg);
        el("path", { d: "M-0.3,-4.6 L-0.3,3.6", stroke: "#e87a6a", "stroke-width": 0.35, "stroke-linecap": "round" }, tg);
        caps.push(el("path", { d: "M-0.95,-5.6 L0.95,-5.6 L0.95,-7.2 L-0.95,-7.2 Z", fill: "#2b2b2b", stroke: INK, "stroke-width": 0.45 }, tg));
      });
      const x0 = xs[0], fl = el("g", { opacity: 0 }, g);
      const halo = el("circle", { cx: x0, cy: -8.5, r: 7, fill: "#ff3b22", opacity: 0.3 }, fl);
      const outer = el("path", { fill: "#ff3b1f", stroke: "#b3201a", "stroke-width": 0.4, "stroke-linejoin": "round" }, fl), mid = el("path", { fill: "#ff9a3a" }, fl), core = el("path", { fill: "#fff3e0" }, fl);
      const sparks = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#ffd25a", "stroke-width": 0.45, "stroke-linecap": "round" }, fl));
      const smoke = o.smoke === false ? [] : Array.from({ length: 6 }, () => el("circle", { fill: "#e7b8b2", opacity: 0 }, g));
      const flash = el("circle", { cx: x0, cy: -7, r: 0, fill: "#fff1c9", opacity: 0 }, g);
      const flame = (h, w, y0) => `M${nC(x0 - w)},${nC(y0)} C${nC(x0 - w)},${nC(y0 - h * 0.45)} ${nC(x0 - w * 0.2)},${nC(y0 - h * 0.6)} ${nC(x0)},${nC(y0 - h)} C${nC(x0 + w * 0.2)},${nC(y0 - h * 0.6)} ${nC(x0 + w)},${nC(y0 - h * 0.45)} ${nC(x0 + w)},${nC(y0)} C${nC(x0 + w)},${nC(y0 + 1)} ${nC(x0 - w)},${nC(y0 + 1)} ${nC(x0 - w)},${nC(y0)} Z`;
      const L = o.lit === true ? -1e9 : typeof o.lit === "number" ? o.lit : null;
      g.__tick = (t) => {
        const on = L != null && t >= L, a = on ? t - L : -1;
        caps[0].setAttribute("opacity", on ? 0 : 1);
        fl.setAttribute("opacity", on ? Math.min(1, a / 0.08) : 0);
        if (on) {
          const f = 1 + 0.16 * Math.sin(t * 23) + 0.09 * Math.sin(t * 37 + 1);
          outer.setAttribute("d", flame(8.8 * f, 2.3, -5.4)); mid.setAttribute("d", flame(5.8 * f, 1.45, -5.6)); core.setAttribute("d", flame(3 * f, 0.75, -5.8));
          halo.setAttribute("r", nC(7 * (0.92 + 0.12 * Math.sin(t * 19))));
          sparks.forEach((e, k) => { const ph = ((t * 1.9 + k * 0.37) % 1 + 1) % 1, an = (-90 + ((k * 53) % 120) - 60) * D2R, r0 = 3 + ph * 8; e.setAttribute("d", `M${nC(x0 + Math.cos(an) * r0)},${nC(-8 + Math.sin(an) * r0 + ph * ph * 3)} l${nC(Math.cos(an) * 0.9)},${nC(Math.sin(an) * 0.9)}`); });
          smoke.forEach((e, k) => { const ph = ((a * 0.55 + k / smoke.length) % 1 + 1) % 1, grow = Math.min(1, a / 1.2); e.setAttribute("cx", nC(x0 + Math.sin(ph * 5 + k) * 2.2 + ph * 4)); e.setAttribute("cy", nC(-11 - ph * 30)); e.setAttribute("r", nC(1.8 + ph * 6)); e.setAttribute("opacity", nC(0.5 * (1 - ph) * grow)); });
        } else smoke.forEach((e) => e.setAttribute("opacity", 0));
        const fa = on ? a : -1; if (fa >= 0 && fa < 0.25) { flash.setAttribute("r", nC(4 + 26 * fa)); flash.setAttribute("opacity", nC(0.85 * (1 - fa / 0.25))); } else flash.setAttribute("opacity", 0);
      };
      g.__tick(-1e9);
    };
    PROP_UPRIGHT.add("hand_flares");

    // ---- a gold ring (worn: round the fist; in the box: upright in the slot)
    const ringArt = (g, o, at, sc) => {
      const col = o.color || "#e2b93b", c = at, G = el("g", {}, g);
      el("ellipse", { cx: nC(c[0]), cy: nC(c[1]), rx: nC(1.5 * sc), ry: nC(0.75 * sc), fill: "none", stroke: INK, "stroke-width": nC(0.95 * sc) }, G);
      el("ellipse", { cx: nC(c[0]), cy: nC(c[1]), rx: nC(1.5 * sc), ry: nC(0.75 * sc), fill: "none", stroke: col, "stroke-width": nC(0.55 * sc) }, G);
      if (o.stone !== false) el("path", { d: `M${nC(c[0] - 0.65 * sc)},${nC(c[1] - 0.7 * sc)} L${nC(c[0])},${nC(c[1] - 1.5 * sc)} L${nC(c[0] + 0.65 * sc)},${nC(c[1] - 0.7 * sc)} L${nC(c[0])},${nC(c[1] - 0.15 * sc)} Z`, fill: "#eef6fb", stroke: INK, "stroke-width": nC(0.35 * sc), "stroke-linejoin": "round" }, G);
      const gl = el("path", { d: star([c[0] + 1.1 * sc, c[1] - 1.7 * sc], 1.9 * sc), fill: "#fffbe8", opacity: 0 }, G);
      return { G, gl };
    };
    const glintOp = (o, t) => { if (!inR(o.glint, t)) return 0; const r = o.glint.find((q) => t >= q[0] && t < (q[1] ?? 1e9)), ph = ((t - r[0]) * 1.6) % 1; return Math.max(0, Math.sin(ph * Math.PI)) * 0.95; };
    PROPS.ring = (g, o) => {
      const R = ringArt(g, o, [0, -0.2], 1);
      g.__tick = (t) => { const k = glintOp(o, t); R.gl.setAttribute("opacity", nC(k)); R.gl.setAttribute("transform", `rotate(${nC(t * 40)} ${nC(1.1)} ${nC(-1.9)})`); };
      g.__tick(-1e9);
    };
    PROP_UPRIGHT.add("ring");
    BODY.ring = {
      over: true,
      make: (F, a, g) => { const G = el("g", {}, g); return { G, R: ringArt(G, a, [0, 0], 1) }; },
      draw: (o, J, a, st, F) => {
        const i = a.hand === 1 ? 1 : 0, h = J.hand[i]; o.G.setAttribute("transform", `translate(${nC(h[0])},${nC(h[1] - 0.2)})`);
        o.G.setAttribute("opacity", J.view === "back" ? 0 : 1);
        const k = glintOp(a, (st && st.t) || 0); o.R.gl.setAttribute("opacity", nC(k));
      },
    };

    // ---- the velvet ring box
    PROPS.ring_box = (g, o) => {
      const col = o.color || "#6d1530", dark = "#3e0a1b";
      el("path", { d: "M-3.3,-2.6 L3.3,-2.6 L3.3,0.9 C3.3,1.4 2.9,1.6 2.4,1.6 L-2.4,1.6 C-2.9,1.6 -3.3,1.4 -3.3,0.9 Z", fill: col, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      const inside = el("g", { opacity: 0 }, g);
      el("path", { d: "M-2.7,-2.6 L2.7,-2.6 L2.5,-1.4 L-2.5,-1.4 Z", fill: "#f1e6cf", stroke: INK, "stroke-width": 0.35 }, inside);
      if (o.ring !== false) ringArt(inside, { color: o.color2 || "#e2b93b" }, [0, -2.7], 0.9);
      const gl = el("path", { d: star([1.2, -4.6], 1.8), fill: "#fffbe8", opacity: 0 }, inside);
      const lid = el("g", {}, g);
      el("path", { d: "M-3.5,-2.6 L3.5,-2.6 L3.5,-4.2 C3.5,-4.9 3,-5.2 2.4,-5.2 L-2.4,-5.2 C-3,-5.2 -3.5,-4.9 -3.5,-4.2 Z", fill: col, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, lid);
      el("path", { d: "M-3.5,-2.75 L3.5,-2.75", stroke: dark, "stroke-width": 0.4 }, lid);
      const O = o.open === true ? -1e9 : typeof o.open === "number" ? o.open : null;
      g.__tick = (t) => {
        const u = O == null ? 0 : Math.max(0, Math.min(1, (t - O) / 0.3)), e = u * u * (3 - 2 * u);
        lid.setAttribute("transform", `rotate(${nC(-112 * e)} -3.5 -2.6)`); inside.setAttribute("opacity", e > 0.05 ? 1 : 0);
        const k = e > 0.9 ? (o.glint ? glintOp(o, t) : Math.max(0, Math.sin(((t - (O ?? 0)) * 1.4) % 1 * Math.PI)) * 0.9) : 0; gl.setAttribute("opacity", nC(k));
      };
      g.__tick(-1e9);
    };
    PROP_UPRIGHT.add("ring_box");

    // ---- a rag tied over the nose and mouth
    FACEWEAR.face_rag = {
      side: "M10.9,0.4 C11.6,3.6 11.4,7.4 9.6,10.6 C7.2,13.4 3,13.2 -0.6,11.2 C-3.4,9.4 -6.4,5.6 -9.6,2.4 C-9.9,1.4 -9.6,0.4 -9,0.1 C-3,-0.6 4.6,-0.6 10.9,0.4 Z M-9.4,0.9 C-11,0.3 -12.4,0.9 -12.2,2.2 C-12,3.4 -10.4,3.6 -9.4,2.8 Z M-11.8,2.6 L-14.6,6.4 L-13.2,7 L-11,3.4 Z M-11.2,3.2 L-12.4,7.8 L-11,8 L-10.2,3.6 Z",
      front: "M-10.3,0.6 C-6,-0.4 6,-0.4 10.3,0.6 C10.3,4 9.4,7.4 7.2,9.8 C5,12 2.6,13.6 0,14.2 C-2.6,13.6 -5,12 -7.2,9.8 C-9.4,7.4 -10.3,4 -10.3,0.6 Z",
      back: "M-10.2,0.6 C-6,1.6 6,1.6 10.2,0.6 L10,3.4 C6,4.6 -6,4.6 -10,3.4 Z M-1.6,2 C-1.4,0.8 1.4,0.8 1.6,2 C1.6,3.4 -1.6,3.4 -1.6,2 Z M-0.6,3.2 L-2.2,8 L-0.9,8.2 L0.2,3.4 Z M0.6,3.2 L2.4,7.4 L1.2,7.8 L-0.1,3.4 Z",
      fill: "#8b8f7c",
    };

    // ---- poses
    if (POSE.shell_thumb43 || POSE.shell_look43 || POSE.hang_strap43 || POSE.carry2_43) throw new Error("H2 rig: E043C pose name taken");
    Object.assign(POSE, {
      shell_thumb43: () => ({ lean: 8, ht: 24, legs: [{ a: 6, k: 3 }, { a: -5, k: 2 }], arms: [{ ik: [17, -49], elbow: "down" }, { ik: [9, -53], elbow: "down" }], aim: 8 }),
      shell_look43: () => ({ lean: 6, ht: 30, legs: [{ a: 6, k: 3 }, { a: -5, k: 2 }], arms: [{ ik: [16, -64], elbow: "down" }, { ik: [3, -44], elbow: "down" }], aim: 40 }),
      hang_strap43: () => ({ lean: -3, ht: -10, legs: [{ a: 8, k: 12 }, { a: -6, k: 20 }], arms: [{ ik: [3, -111] }, { ik: [6, -109] }] }),
      carry2_43: () => ({ lean: 2, ht: -2, legs: [{ a: 6, k: 6 }, { a: -10, k: 30 }], arms: [{ ik: [4, -66], elbow: "down" }, { ik: [-4, -66], elbow: "down" }] }),
    });
  }
